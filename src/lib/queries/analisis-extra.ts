import { query } from "@/lib/db"
import { KD_POLI_IGD } from "@/lib/kd-poli"
import type {
  AnalisisFilter,
  CountRow,
  DateRange,
  KunjunganRangeRow,
  UmurGenderRow,
} from "@/lib/analisis"

/** CASE yang memetakan kolom tanggal ke index rentang (null kalau di luar semua rentang). */
function rangeCase(col: string, ranges: DateRange[]) {
  return {
    sql: `case ${ranges.map((_, i) => `when ${col} between ? and ? then ${i}`).join(" ")} end`,
    params: ranges.flat(),
  }
}

/** Batas luar semua rentang, dipakai di WHERE supaya index tanggal tetap terpakai. */
function outerBounds(ranges: DateRange[]) {
  const starts = ranges.map((r) => r[0]).sort()
  const ends = ranges.map((r) => r[1]).sort()
  return [starts[0], ends[ends.length - 1]]
}

/** Filter poli/dokter by nama (sesuai pilihan di UI) lewat reg_periksa. */
function scopeSql(f: AnalisisFilter) {
  let sql = ""
  const params: string[] = []
  if (f.poli) {
    sql +=
      " and reg_periksa.kd_poli in (select kd_poli from poliklinik where nm_poli = ?)"
    params.push(f.poli)
  }
  if (f.dokter) {
    sql +=
      " and reg_periksa.kd_dokter in (select kd_dokter from dokter where nm_dokter = ?)"
    params.push(f.dokter)
  }
  return { sql, params }
}

/** Kunjungan per jenis kelamin per rentang. kode = 'L' | 'P' | '-'. */
export async function genderPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  return query<CountRow>(
    `select ${c.sql} as idx, coalesce(pasien.jk, '-') as kode, coalesce(pasien.jk, '-') as nama, count(*) as jumlah
     from reg_periksa
     inner join pasien on reg_periksa.no_rkm_medis = pasien.no_rkm_medis
     where (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     group by idx, kode, nama
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), ...s.params]
  )
}

/** Diagnosa utama (prioritas=1) per rentang. Ranap mengecualikan baris 'Pindah Kamar' seperti dashboard. */
export async function diagnosaPerRange(
  jenis: "Ralan" | "Ranap",
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const ranapJoin =
    jenis === "Ranap"
      ? "inner join kamar_inap on reg_periksa.no_rawat = kamar_inap.no_rawat and kamar_inap.stts_pulang <> 'Pindah Kamar'"
      : ""
  return query<CountRow>(
    `select ${c.sql} as idx, penyakit.kd_penyakit as kode, penyakit.nm_penyakit as nama,
       count(distinct reg_periksa.no_rawat) as jumlah
     from reg_periksa
     ${ranapJoin}
     inner join diagnosa_pasien on reg_periksa.no_rawat = diagnosa_pasien.no_rawat and diagnosa_pasien.prioritas = 1
     inner join penyakit on diagnosa_pasien.kd_penyakit = penyakit.kd_penyakit
     where reg_periksa.status_lanjut = ?
       and diagnosa_pasien.status = ?
       and reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     group by idx, kode, nama
     having idx is not null`,
    [...c.params, jenis, jenis, ...outerBounds(ranges), ...s.params]
  )
}

/** Obat keluar per rentang, satuan = jumlah item. sumber "resep" = resep dokter (ikut filter poli/dokter),
 * "jual" = jual bebas (tidak terikat poli/dokter, jadi kosong kalau filter poli/dokter diisi). */
export async function obatPerRange(
  sumber: "resep" | "jual",
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const bounds = outerBounds(ranges)
  if (sumber === "resep") {
    const c = rangeCase("detail_pemberian_obat.tgl_perawatan", ranges)
    const s = scopeSql(f)
    return query<CountRow>(
      `select x.idx, databarang.kode_brng as kode, databarang.nama_brng as nama, sum(x.jml) as jumlah
       from (
         select ${c.sql} as idx, detail_pemberian_obat.kode_brng, detail_pemberian_obat.jml
         from detail_pemberian_obat
         inner join reg_periksa on detail_pemberian_obat.no_rawat = reg_periksa.no_rawat
         where detail_pemberian_obat.tgl_perawatan between ? and ? ${s.sql}
       ) x
       inner join databarang on x.kode_brng = databarang.kode_brng
       where x.idx is not null
       group by x.idx, kode, nama`,
      [...c.params, ...bounds, ...s.params]
    )
  }
  if (f.poli || f.dokter) return []
  const c = rangeCase("penjualan.tgl_jual", ranges)
  return query<CountRow>(
    `select x.idx, databarang.kode_brng as kode, databarang.nama_brng as nama, sum(x.jml) as jumlah
     from (
       select ${c.sql} as idx, detailjual.kode_brng, detailjual.jumlah as jml
       from penjualan
       inner join detailjual on penjualan.nota_jual = detailjual.nota_jual
       where penjualan.jns_jual = 'Jual Bebas'
         and penjualan.tgl_jual between ? and ?
     ) x
     inner join databarang on x.kode_brng = databarang.kode_brng
     where x.idx is not null
     group by x.idx, kode, nama`,
    [...c.params, ...bounds]
  )
}

/** Item obat per kategori farmasi (Poliklinik/IGD/RInap/Langsung) per rentang, logika sama dgn dashboard. */
export async function farmasiPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const cResep = rangeCase("detail_pemberian_obat.tgl_perawatan", ranges)
  const cJual = rangeCase("penjualan.tgl_jual", ranges)
  const s = scopeSql(f)
  const bounds = outerBounds(ranges)
  const igd = KD_POLI_IGD.map(() => "?").join(",")
  const withJual = !f.poli && !f.dokter
  return query<CountRow>(
    `select idx, kode, kode as nama, sum(jml) as jumlah
     from (
       select ${cResep.sql} as idx,
         case
           when detail_pemberian_obat.status = 'Ranap' then 'RInap'
           when reg_periksa.kd_poli in (${igd}) then 'IGD'
           else 'Poliklinik'
         end as kode,
         detail_pemberian_obat.jml
       from detail_pemberian_obat
       inner join reg_periksa on detail_pemberian_obat.no_rawat = reg_periksa.no_rawat
       where detail_pemberian_obat.tgl_perawatan between ? and ? ${s.sql}
       ${
         withJual
           ? `union all
       select ${cJual.sql}, 'Langsung', detailjual.jumlah
       from penjualan
       inner join detailjual on penjualan.nota_jual = detailjual.nota_jual
       where penjualan.jns_jual = 'Jual Bebas'
         and penjualan.tgl_jual between ? and ?`
           : ""
       }
     ) x
     where idx is not null
     group by idx, kode`,
    [
      ...cResep.params,
      ...KD_POLI_IGD,
      ...bounds,
      ...s.params,
      ...(withJual ? [...cJual.params, ...bounds] : []),
    ]
  )
}

/** Kunjungan per rentang x poli x dokter x cara bayar, sesuai format Excel analisis. Semua status_lanjut, kecuali batal. */
export async function kunjunganPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<KunjunganRangeRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<KunjunganRangeRow>(
    `select ${c.sql} as idx, poliklinik.nm_poli, dokter.nm_dokter,
       case when reg_periksa.kd_pj = 'BPJ' then 'BPJS' else 'UMUM' end as bayar,
       count(*) as jumlah
     from reg_periksa
     inner join poliklinik on reg_periksa.kd_poli = poliklinik.kd_poli
     inner join dokter on reg_periksa.kd_dokter = dokter.kd_dokter
     where (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     group by idx, reg_periksa.kd_poli, poliklinik.nm_poli, reg_periksa.kd_dokter, dokter.nm_dokter, bayar
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), ...s.params]
  )
  return rows.map((r) => ({
    ...r,
    idx: Number(r.idx),
    jumlah: Number(r.jumlah),
  }))
}

/** Pasangan poli-dokter yang pernah punya kunjungan sejak `start`, untuk isi dropdown filter. */
export async function poliDokterOptions(
  start: string
): Promise<{ nm_poli: string; nm_dokter: string }[]> {
  return query(
    `select distinct poliklinik.nm_poli, dokter.nm_dokter
     from reg_periksa
     inner join poliklinik on reg_periksa.kd_poli = poliklinik.kd_poli
     inner join dokter on reg_periksa.kd_dokter = dokter.kd_dokter
     where reg_periksa.tgl_registrasi >= ?
     order by poliklinik.nm_poli, dokter.nm_dokter`,
    [start]
  )
}

/** Kunjungan per kelompok umur x jenis kelamin, total semua rentang.
 * Umur dari reg_periksa.umurdaftar + sttsumur (Bl/Hr dihitung 0 th). Umur > 120 th = data salah input. */
export async function umurGenderPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<UmurGenderRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<UmurGenderRow>(
    `select kelompok, jk, count(*) as jumlah
     from (
       select ${c.sql} as idx,
         coalesce(pasien.jk, '-') as jk,
         case
           when reg_periksa.sttsumur in ('Bl', 'Hr') or reg_periksa.umurdaftar <= 5 then '0–5 th'
           when reg_periksa.umurdaftar <= 11 then '6–11 th'
           when reg_periksa.umurdaftar <= 25 then '12–25 th'
           when reg_periksa.umurdaftar <= 45 then '26–45 th'
           when reg_periksa.umurdaftar <= 55 then '46–55 th'
           when reg_periksa.umurdaftar <= 65 then '56–65 th'
           when reg_periksa.umurdaftar <= 120 then '> 65 th'
           else 'Tidak valid'
         end as kelompok
       from reg_periksa
       inner join pasien on reg_periksa.no_rkm_medis = pasien.no_rkm_medis
       where (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
         and reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     ) x
     where idx is not null
     group by kelompok, jk`,
    [...c.params, ...outerBounds(ranges), ...s.params]
  )
  return rows.map((r) => ({ ...r, jumlah: Number(r.jumlah) }))
}

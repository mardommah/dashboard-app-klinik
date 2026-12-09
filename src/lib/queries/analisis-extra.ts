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
  // Analisis hanya hitung kunjungan selesai: sudah diperiksa & sudah bayar.
  let sql = f.semuaStatus
    ? ""
    : " and reg_periksa.stts = 'Sudah' and reg_periksa.status_bayar = 'Sudah Bayar'"
  const params: string[] = []
  // Sama dengan pembagian BPJS/UMUM di kunjunganPerRange: selain 'BPJ' dihitung Umum.
  if (f.bayar === "BPJS") sql += " and reg_periksa.kd_pj = 'BPJ'"
  if (f.bayar === "UMUM") sql += " and reg_periksa.kd_pj <> 'BPJ'"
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

/** Kunjungan rawat jalan per jenis kelamin per rentang. kode = 'L' | 'P' | '-'. */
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
       and reg_periksa.status_lanjut = 'Ralan'
       and reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     group by idx, kode, nama
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), ...s.params]
  )
}

/** Kunjungan rawat jalan per kecamatan domisili pasien (pasien.kd_kec) per rentang. */
export async function kecamatanPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<CountRow>(
    `select ${c.sql} as idx, coalesce(kecamatan.nm_kec, '-') as kode,
       coalesce(kecamatan.nm_kec, '-') as nama, count(*) as jumlah
     from reg_periksa
     inner join pasien on reg_periksa.no_rkm_medis = pasien.no_rkm_medis
     left join kecamatan on pasien.kd_kec = kecamatan.kd_kec
     where reg_periksa.tgl_registrasi between ? and ? ${s.sql}
       and reg_periksa.status_lanjut = 'Ralan'
     group by idx, kode, nama
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), ...s.params]
  )
  return rows.map((r) => {
    const nama = normalKecamatan(r.nama)
    // kode = nama tanpa spasi, supaya "BIRING KANAYA" & "BIRINGKANAYA" jadi satu
    return { ...r, kode: nama.replace(/ /g, ""), nama, jumlah: Number(r.jumlah) }
  })
}

/** Kunjungan rawat jalan per poli x kecamatan domisili pasien, dijumlah atas semua rentang. */
export async function poliKecamatanPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<{ poli: string; kecamatan: string; jumlah: number }[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<{ poli: string; kecamatan: string; jumlah: number }>(
    `select poliklinik.nm_poli as poli, coalesce(kecamatan.nm_kec, '-') as kecamatan, count(*) as jumlah
     from reg_periksa
     inner join pasien on reg_periksa.no_rkm_medis = pasien.no_rkm_medis
     inner join poliklinik on reg_periksa.kd_poli = poliklinik.kd_poli
     left join kecamatan on pasien.kd_kec = kecamatan.kd_kec
     where reg_periksa.tgl_registrasi between ? and ? ${s.sql}
       and reg_periksa.status_lanjut = 'Ralan'
       and ${c.sql} is not null
     group by poli, kecamatan`,
    [...outerBounds(ranges), ...s.params, ...c.params]
  )
  // Gabung ejaan kecamatan yang beda (lihat kecamatanPerRange).
  const map = new Map<string, { poli: string; kecamatan: string; jumlah: number }>()
  for (const r of rows) {
    const kecamatan = normalKecamatan(r.kecamatan)
    const key = `${r.poli}|${kecamatan.replace(/ /g, "")}`
    const cur = map.get(key) ?? { poli: r.poli, kecamatan, jumlah: 0 }
    cur.jumlah += Number(r.jumlah)
    map.set(key, cur)
  }
  return [...map.values()]
}

/** Kunjungan rawat jalan per kabupaten/kota domisili pasien (pasien.kd_kab) per rentang, nama dirapikan. */
export async function kabupatenPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<CountRow>(
    `select ${c.sql} as idx, coalesce(kabupaten.nm_kab, '-') as kode,
       coalesce(kabupaten.nm_kab, '-') as nama, count(*) as jumlah
     from reg_periksa
     inner join pasien on reg_periksa.no_rkm_medis = pasien.no_rkm_medis
     left join kabupaten on pasien.kd_kab = kabupaten.kd_kab
     where reg_periksa.tgl_registrasi between ? and ? ${s.sql}
       and reg_periksa.status_lanjut = 'Ralan'
     group by idx, kode, nama
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), ...s.params]
  )
  return rows.map((r) => {
    const nama = normalKabupaten(r.nama)
    return { ...r, kode: nama.replace(/ /g, ""), nama, jumlah: Number(r.jumlah) }
  })
}

// Nama resmi panjang -> nama yg umum dipakai, supaya varian penulisan tergabung.
const KAB_ALIAS: Record<string, string> = {
  "PANGKAJENE DAN KEPULAUAN": "PANGKEP",
  "PANGKAJENE KEPULAUAN": "PANGKEP",
}

/** "KAB. MAROS", "Kabupaten Maros", "KOTA MAKASSAR" -> "MAROS", "MAKASSAR". */
export function normalKabupaten(nama: string): string {
  const n = normalKecamatan(nama)
    .replace(/^(KABUPATEN|KAB|KOTA|KOTAMADYA)\b ?/, "")
    .trim()
  return KAB_ALIAS[n] ?? (n || "-")
}

/** Rapikan nama kecamatan hasil input bebas: "- Mandai", "0MANDAI", " mandai" -> "MANDAI".
 * shortcut: salah ketik (TURIAKLE vs TURIKALE) tidak digabung; perlu tabel alias kalau mengganggu. */
export function normalKecamatan(nama: string): string {
  const n = nama
    .toUpperCase()
    .replace(/[^A-Z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  return n || "-"
}

/** Faskes perujuk dari SEP BPJS (bridging_sep.nmppkrujukan) per rentang; nama dari BPJS, tidak diketik manual. */
export async function perujukPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<CountRow>(
    `select ${c.sql} as idx, upper(trim(bridging_sep.nmppkrujukan)) as kode,
       upper(trim(bridging_sep.nmppkrujukan)) as nama,
       count(distinct reg_periksa.no_rawat) as jumlah
     from reg_periksa
     inner join bridging_sep on reg_periksa.no_rawat = bridging_sep.no_rawat
     where reg_periksa.tgl_registrasi between ? and ? ${s.sql}
       and coalesce(trim(bridging_sep.nmppkrujukan), '') not in ('', '-')
       and bridging_sep.kdppkrujukan <> ?
     group by idx, kode, nama
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), KD_PPK_KLINIK, ...s.params]
  )
  return rows.map((r) => ({ ...r, jumlah: Number(r.jumlah) }))
}

/** Kode PPK BPJS Klinik Syamsinar; SEP dgn perujuk = kode ini adalah SEP terbitan klinik sendiri. */
const KD_PPK_KLINIK = "0327S001"

/** SEP dgn perujuk klinik sendiri, dikelompokkan per jenis. */
export async function sepKlinikPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<CountRow>(
    `select ${c.sql} as idx, kode, kode as nama, count(distinct reg_periksa.no_rawat) as jumlah
     from (
       select reg_periksa.no_rawat, reg_periksa.tgl_registrasi,
         case
           when bridging_sep.jnspelayanan = '1' then 'Rawat inap'
           when bridging_sep.asal_rujukan like '1%' then 'Janggal: asal rujukan Faskes 1'
           when bridging_sep.tujuankunjungan = '2' then 'Konsul antar poli'
           else 'Kontrol rawat jalan'
         end as kode
       from reg_periksa
       inner join bridging_sep on reg_periksa.no_rawat = bridging_sep.no_rawat
       where reg_periksa.tgl_registrasi between ? and ? ${s.sql}
         and bridging_sep.kdppkrujukan = ?
     ) reg_periksa
     group by idx, kode
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), ...s.params, KD_PPK_KLINIK]
  )
  return rows.map((r) => ({ ...r, jumlah: Number(r.jumlah) }))
}

/** Semua SEP BPJS per poli tempat pasien didaftarkan (reg_periksa.kd_poli). */
export async function sepPoliPerRange(
  ranges: DateRange[],
  f: AnalisisFilter
): Promise<CountRow[]> {
  const c = rangeCase("reg_periksa.tgl_registrasi", ranges)
  const s = scopeSql(f)
  const rows = await query<CountRow>(
    `select ${c.sql} as idx, poliklinik.kd_poli as kode, poliklinik.nm_poli as nama,
       count(distinct bridging_sep.no_sep) as jumlah
     from reg_periksa
     inner join bridging_sep on reg_periksa.no_rawat = bridging_sep.no_rawat
     inner join poliklinik on reg_periksa.kd_poli = poliklinik.kd_poli
     where reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     group by idx, kode, nama
     having idx is not null`,
    [...c.params, ...outerBounds(ranges), ...s.params]
  )
  return rows.map((r) => ({ ...r, jumlah: Number(r.jumlah) }))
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
  f: AnalisisFilter,
  status: "Ralan" | "Ranap" = "Ralan" // hanya untuk resep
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
           and detail_pemberian_obat.status = ?
       ) x
       inner join databarang on x.kode_brng = databarang.kode_brng
       where x.idx is not null
       group by x.idx, kode, nama`,
      [...c.params, ...bounds, ...s.params, status]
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

/** Kunjungan per rentang x poli x dokter x cara bayar, sesuai format Excel analisis. Per status_lanjut (default Ralan, sama seperti laporan rawat jalan Khanza), kecuali batal. */
export async function kunjunganPerRange(
  ranges: DateRange[],
  f: AnalisisFilter,
  statusLanjut: "Ralan" | "Ranap" = "Ralan"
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
     where reg_periksa.status_lanjut = ?
       and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     group by idx, reg_periksa.kd_poli, poliklinik.nm_poli, reg_periksa.kd_dokter, dokter.nm_dokter, bayar
     having idx is not null`,
    [...c.params, statusLanjut, ...outerBounds(ranges), ...s.params]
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
  f: AnalisisFilter,
  statusLanjut?: "Ralan" | "Ranap" // kosong = semua (dipakai dashboard)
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
         ${statusLanjut ? "and reg_periksa.status_lanjut = ?" : ""}
         and reg_periksa.tgl_registrasi between ? and ? ${s.sql}
     ) x
     where idx is not null
     group by kelompok, jk`,
    [...c.params, ...(statusLanjut ? [statusLanjut] : []), ...outerBounds(ranges), ...s.params]
  )
  return rows.map((r) => ({ ...r, jumlah: Number(r.jumlah) }))
}

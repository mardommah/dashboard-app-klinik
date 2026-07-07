import { query } from "@/lib/db"
import { today } from "@/lib/date-range"
import {
  CARA_BAYAR_CASE_SQL,
  KD_POLI_HOMECARE,
  KD_POLI_IGD,
  KD_POLI_LAB,
  KD_POLI_POLIKLINIK,
  KD_POLI_VAKSIN,
} from "@/lib/kd-poli"
import type { CaraBayarKey } from "@/lib/kd-poli"

export interface CaraBayarBreakdown {
  kategori_bayar: CaraBayarKey
  jumlah: number
}

export interface BaruLamaBreakdown {
  status: "Baru" | "Lama"
  jumlah: number
}

export interface DataHarian {
  ranap: { total: number; breakdown: CaraBayarBreakdown[] }
  igd: { total: number; breakdown: BaruLamaBreakdown[] }
  poliklinik: { total: number; breakdown: CaraBayarBreakdown[] }
  operasi: { total: number; breakdown: CaraBayarBreakdown[] }
  laboratorium: { total: number; breakdown: CaraBayarBreakdown[] }
  homecare: { total: number; breakdown: CaraBayarBreakdown[] }
  vaksin: { total: number; breakdown: CaraBayarBreakdown[] }
}

async function ranapHariIni(tgl: string) {
  return query<CaraBayarBreakdown>(
    `select
       ${CARA_BAYAR_CASE_SQL} as kategori_bayar,
       count(*) as jumlah
     from (
       select distinct reg_periksa.no_rawat, reg_periksa.kd_pj
       from reg_periksa
       inner join kamar_inap on reg_periksa.no_rawat = kamar_inap.no_rawat
       where reg_periksa.status_lanjut = 'Ranap'
         and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
         and kamar_inap.stts_pulang <> 'Pindah Kamar'
         and reg_periksa.tgl_registrasi = ?
     ) reg_periksa
     inner join penjab on reg_periksa.kd_pj = penjab.kd_pj
     group by kategori_bayar`,
    [tgl],
  )
}

async function igdHariIni(tgl: string) {
  const placeholders = KD_POLI_IGD.map(() => "?").join(",")
  return query<{ status: "Baru" | "Lama"; jumlah: number }>(
    `select reg_periksa.stts_daftar as status, count(*) as jumlah
     from reg_periksa
     where reg_periksa.status_lanjut = 'Ralan'
       and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.kd_poli in (${placeholders})
       and reg_periksa.tgl_registrasi = ?
     group by reg_periksa.stts_daftar`,
    [...KD_POLI_IGD, tgl],
  )
}

async function poliklinikHariIni(tgl: string) {
  const placeholders = KD_POLI_POLIKLINIK.map(() => "?").join(",")
  return query<CaraBayarBreakdown>(
    `select
       ${CARA_BAYAR_CASE_SQL} as kategori_bayar,
       count(*) as jumlah
     from reg_periksa
     inner join penjab on reg_periksa.kd_pj = penjab.kd_pj
     where reg_periksa.status_lanjut = 'Ralan'
       and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.kd_poli in (${placeholders})
       and reg_periksa.tgl_registrasi = ?
     group by kategori_bayar`,
    [...KD_POLI_POLIKLINIK, tgl],
  )
}

async function operasiHariIni(tgl: string) {
  return query<CaraBayarBreakdown>(
    `select
       ${CARA_BAYAR_CASE_SQL} as kategori_bayar,
       count(*) as jumlah
     from operasi
     inner join reg_periksa on operasi.no_rawat = reg_periksa.no_rawat
     inner join penjab on reg_periksa.kd_pj = penjab.kd_pj
     inner join paket_operasi on paket_operasi.kode_paket = operasi.kode_paket
     where paket_operasi.kategori = 'Operasi'
       and operasi.tgl_operasi between ? and ?
     group by kategori_bayar`,
    [`${tgl} 00:00:00`, `${tgl} 23:59:59`],
  )
}

/** kd_poli Laboratorium/Homecare/Vaksin sengaja TIDAK digabung ke Poliklinik atau satu sama lain
 * (lihat dokumentasi/rekap-harian-igd-poliklinik-operasi-ranap.md) — masing-masing tile sendiri. */
async function kdPoliCaraBayarHariIni(kdPoli: readonly string[], tgl: string) {
  const placeholders = kdPoli.map(() => "?").join(",")
  return query<CaraBayarBreakdown>(
    `select
       ${CARA_BAYAR_CASE_SQL} as kategori_bayar,
       count(*) as jumlah
     from reg_periksa
     inner join penjab on reg_periksa.kd_pj = penjab.kd_pj
     where reg_periksa.status_lanjut = 'Ralan'
       and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.kd_poli in (${placeholders})
       and reg_periksa.tgl_registrasi = ?
     group by kategori_bayar`,
    [...kdPoli, tgl],
  )
}

function sumJumlah(rows: { jumlah: number }[]) {
  return rows.reduce((acc, r) => acc + Number(r.jumlah), 0)
}

/** Snapshot "hari ini" (bukan 7 hari) utk card Data Harian, sesuai layout referensi. */
export async function dataHarian(): Promise<DataHarian> {
  const tgl = today()
  const [ranap, igd, poliklinik, operasi, laboratorium, homecare, vaksin] = await Promise.all([
    ranapHariIni(tgl),
    igdHariIni(tgl),
    poliklinikHariIni(tgl),
    operasiHariIni(tgl),
    kdPoliCaraBayarHariIni(KD_POLI_LAB, tgl),
    kdPoliCaraBayarHariIni(KD_POLI_HOMECARE, tgl),
    kdPoliCaraBayarHariIni(KD_POLI_VAKSIN, tgl),
  ])
  return {
    ranap: { total: sumJumlah(ranap), breakdown: ranap },
    igd: { total: sumJumlah(igd), breakdown: igd },
    poliklinik: { total: sumJumlah(poliklinik), breakdown: poliklinik },
    operasi: { total: sumJumlah(operasi), breakdown: operasi },
    laboratorium: { total: sumJumlah(laboratorium), breakdown: laboratorium },
    homecare: { total: sumJumlah(homecare), breakdown: homecare },
    vaksin: { total: sumJumlah(vaksin), breakdown: vaksin },
  }
}

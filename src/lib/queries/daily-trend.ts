import { query } from "@/lib/db"
import { last7Days } from "@/lib/date-range"
import { CARA_BAYAR_CASE_SQL, KD_POLI_POLIKLINIK } from "@/lib/kd-poli"
import type { DailyCaraBayarRow } from "@/lib/pivot-daily-series"

export type { DailyCaraBayarRow }

/** Kunjungan Poliklinik harian x cara bayar, 7 hari terakhir.
 * Sumber: dokumentasi/rekap-harian-igd-poliklinik-operasi-ranap.md bag.2 (filter kategori_unit='POLIKLINIK'). */
export async function dailyPoliklinikByCaraBayar(): Promise<DailyCaraBayarRow[]> {
  const { start, end } = last7Days()
  const placeholders = KD_POLI_POLIKLINIK.map(() => "?").join(",")
  return query<DailyCaraBayarRow>(
    `select
       reg_periksa.tgl_registrasi as tanggal,
       ${CARA_BAYAR_CASE_SQL} as kategori_bayar,
       count(*) as jumlah_kunjungan
     from reg_periksa
     inner join penjab on reg_periksa.kd_pj = penjab.kd_pj
     where reg_periksa.status_lanjut = 'Ralan'
       and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.kd_poli in (${placeholders})
       and reg_periksa.tgl_registrasi between ? and ?
     group by tanggal, kategori_bayar
     order by tanggal, kategori_bayar`,
    [...KD_POLI_POLIKLINIK, start, end],
  )
}

/** Kunjungan Rawat Inap harian x cara bayar (basis tgl masuk), 7 hari terakhir.
 * Sumber: dokumentasi/rekap-harian-igd-poliklinik-operasi-ranap.md bag.4. */
export async function dailyRanapByCaraBayar(): Promise<DailyCaraBayarRow[]> {
  const { start, end } = last7Days()
  return query<DailyCaraBayarRow>(
    `select
       tanggal,
       ${CARA_BAYAR_CASE_SQL} as kategori_bayar,
       count(*) as jumlah_kunjungan
     from (
       select distinct reg_periksa.no_rawat, reg_periksa.tgl_registrasi as tanggal, reg_periksa.kd_pj
       from reg_periksa
       inner join kamar_inap on reg_periksa.no_rawat = kamar_inap.no_rawat
       where reg_periksa.status_lanjut = 'Ranap'
         and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
         and kamar_inap.stts_pulang <> 'Pindah Kamar'
         and reg_periksa.tgl_registrasi between ? and ?
     ) reg_periksa
     inner join penjab on reg_periksa.kd_pj = penjab.kd_pj
     group by tanggal, kategori_bayar
     order by tanggal, kategori_bayar`,
    [start, end],
  )
}

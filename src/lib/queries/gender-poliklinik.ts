import { query } from "@/lib/db"
import { last7Days } from "@/lib/date-range"
import { KD_POLI_POLIKLINIK } from "@/lib/kd-poli"

export interface GenderRow {
  jenis_kelamin: "L" | "P" | "-"
  jumlah: number
}

/** Pasien Poliklinik per jenis kelamin, 7 hari terakhir.
 * Pola dari dokumentasi/rekap-kunjungan-rajal-cara-bayar.md bag.5, dipersempit ke kd_poli Poliklinik saja. */
export async function genderPoliklinik(): Promise<GenderRow[]> {
  const { start, end } = last7Days()
  const placeholders = KD_POLI_POLIKLINIK.map(() => "?").join(",")
  return query<GenderRow>(
    `select
       coalesce(pasien.jk, '-') as jenis_kelamin,
       count(*) as jumlah
     from reg_periksa
     inner join pasien on reg_periksa.no_rkm_medis = pasien.no_rkm_medis
     where reg_periksa.status_lanjut = 'Ralan'
       and (reg_periksa.stts <> 'Batal' or reg_periksa.stts is null)
       and reg_periksa.kd_poli in (${placeholders})
       and reg_periksa.tgl_registrasi between ? and ?
     group by jenis_kelamin
     order by jenis_kelamin`,
    [...KD_POLI_POLIKLINIK, start, end],
  )
}

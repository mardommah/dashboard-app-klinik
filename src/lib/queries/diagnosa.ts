import { query } from "@/lib/db"
import { last7Days } from "@/lib/date-range"

export interface DiagnosaRow {
  kd_penyakit: string
  nm_penyakit: string
  jumlah_kunjungan: number
}

/** Top 10 diagnosa Rawat Jalan 7 hari terakhir (prioritas=1 = diagnosa utama, konsisten dgn cara app menghitung).
 * Sumber: dokumentasi/rekap-kunjungan-rajal-cara-bayar.md bag.6. */
export async function topDiagnosaRajal(limit = 10): Promise<DiagnosaRow[]> {
  const { start, end } = last7Days()
  return query<DiagnosaRow>(
    `select
       penyakit.kd_penyakit, penyakit.nm_penyakit,
       count(*) as jumlah_kunjungan
     from reg_periksa
     inner join diagnosa_pasien on reg_periksa.no_rawat = diagnosa_pasien.no_rawat
     inner join penyakit on diagnosa_pasien.kd_penyakit = penyakit.kd_penyakit
     where reg_periksa.status_lanjut = 'Ralan'
       and diagnosa_pasien.status = 'Ralan'
       and diagnosa_pasien.prioritas = 1
       and reg_periksa.tgl_registrasi between ? and ?
     group by penyakit.kd_penyakit, penyakit.nm_penyakit
     order by jumlah_kunjungan desc
     limit ?`,
    [start, end, limit],
  )
}

/** Top 10 diagnosa Rawat Inap 7 hari terakhir.
 * Sumber: dokumentasi/rekap-kunjungan-ranap-cara-bayar.md bag.8. */
export async function topDiagnosaRanap(limit = 10): Promise<DiagnosaRow[]> {
  const { start, end } = last7Days()
  return query<DiagnosaRow>(
    `select
       penyakit.kd_penyakit, penyakit.nm_penyakit,
       count(*) as jumlah_kunjungan
     from reg_periksa
     inner join kamar_inap on reg_periksa.no_rawat = kamar_inap.no_rawat
     inner join diagnosa_pasien on reg_periksa.no_rawat = diagnosa_pasien.no_rawat and diagnosa_pasien.prioritas = 1
     inner join penyakit on diagnosa_pasien.kd_penyakit = penyakit.kd_penyakit
     where reg_periksa.status_lanjut = 'Ranap'
       and diagnosa_pasien.status = 'Ranap'
       and kamar_inap.stts_pulang <> 'Pindah Kamar'
       and reg_periksa.tgl_registrasi between ? and ?
     group by penyakit.kd_penyakit, penyakit.nm_penyakit
     order by jumlah_kunjungan desc
     limit ?`,
    [start, end, limit],
  )
}

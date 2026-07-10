// Fase 0 audit — pemakaian modul DB live 6 bulan terakhir (aggregate only)
import mysql from "mysql2/promise"

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,
})

async function q(label: string, sql: string) {
  try {
    const [rows] = await conn.query(sql)
    console.log(`\n=== ${label} ===`)
    console.table(rows)
  } catch (e: any) {
    console.log(`\n=== ${label} === ERROR: ${e.message}`)
  }
}

const SINCE = "DATE_SUB(CURDATE(), INTERVAL 6 MONTH)"

await q("Kunjungan per poli (6 bln)", `
  SELECT r.kd_poli, p.nm_poli, COUNT(*) jml,
         MIN(r.tgl_registrasi) pertama, MAX(r.tgl_registrasi) terakhir
  FROM reg_periksa r LEFT JOIN poliklinik p ON p.kd_poli = r.kd_poli
  WHERE r.tgl_registrasi >= ${SINCE} AND IFNULL(r.stts,'') <> 'Batal'
  GROUP BY r.kd_poli, p.nm_poli ORDER BY jml DESC`)

await q("Kunjungan per penjab/cara bayar (6 bln)", `
  SELECT r.kd_pj, pj.png_jawab, COUNT(*) jml
  FROM reg_periksa r LEFT JOIN penjab pj ON pj.kd_pj = r.kd_pj
  WHERE r.tgl_registrasi >= ${SINCE} AND IFNULL(r.stts,'') <> 'Batal'
  GROUP BY r.kd_pj, pj.png_jawab ORDER BY jml DESC`)

await q("Rawat inap (6 bln)", `
  SELECT COUNT(*) jml, MIN(tgl_masuk) pertama, MAX(tgl_masuk) terakhir FROM kamar_inap
  WHERE tgl_masuk >= ${SINCE}`)

await q("Resep obat (6 bln)", `
  SELECT COUNT(*) jml FROM resep_obat WHERE tgl_peresepan >= ${SINCE}`)

await q("Pemberian obat / penjualan (6 bln)", `
  SELECT COUNT(*) jml FROM detail_pemberian_obat WHERE tgl_perawatan >= ${SINCE}`)

await q("Periksa lab (6 bln)", `
  SELECT COUNT(*) jml FROM periksa_lab WHERE tgl_periksa >= ${SINCE}`)

await q("Rujukan keluar (6 bln)", `
  SELECT COUNT(*) jml FROM rujuk WHERE tgl_rujuk >= ${SINCE}`)

await q("Nota kasir ralan (6 bln)", `
  SELECT COUNT(*) jml FROM nota_jalan WHERE tanggal >= ${SINCE}`)

await q("Billing (6 bln)", `
  SELECT COUNT(*) jml FROM billing WHERE tgl_byr >= ${SINCE}`)

await q("Tindakan ralan dr (6 bln)", `
  SELECT COUNT(*) jml FROM rawat_jl_dr WHERE tgl_perawatan >= ${SINCE}`)

await q("Tindakan ralan pr (6 bln)", `
  SELECT COUNT(*) jml FROM rawat_jl_pr WHERE tgl_perawatan >= ${SINCE}`)

await q("Tindakan ralan drpr (6 bln)", `
  SELECT COUNT(*) jml FROM rawat_jl_drpr WHERE tgl_perawatan >= ${SINCE}`)

await q("Pemeriksaan ralan / SOAP (6 bln)", `
  SELECT COUNT(*) jml FROM pemeriksaan_ralan WHERE tgl_perawatan >= ${SINCE}`)

await q("Diagnosa (6 bln, via reg)", `
  SELECT COUNT(*) jml FROM diagnosa_pasien d
  JOIN reg_periksa r ON r.no_rawat = d.no_rawat
  WHERE r.tgl_registrasi >= ${SINCE}`)

await q("Master aktif", `
  SELECT (SELECT COUNT(*) FROM pasien) pasien,
         (SELECT COUNT(*) FROM dokter WHERE status='1') dokter_aktif,
         (SELECT COUNT(*) FROM pegawai) pegawai,
         (SELECT COUNT(*) FROM poliklinik WHERE status='1') poli_aktif,
         (SELECT COUNT(*) FROM databarang WHERE status='1') obat_aktif,
         (SELECT COUNT(*) FROM kamar) kamar,
         (SELECT COUNT(*) FROM bangsal) bangsal`)

await conn.end()

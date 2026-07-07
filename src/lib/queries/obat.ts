import { query } from "@/lib/db"
import { last7Days } from "@/lib/date-range"
import { KD_POLI_IGD } from "@/lib/kd-poli"

export interface FarmasiKategori {
  kategori: "Poliklinik" | "IGD" | "RInap" | "Langsung"
  jumlah_item: number
}

/** Rekap peresepan obat per kategori (Poliklinik/IGD/R.Inap/Langsung), 7 hari terakhir.
 * 2 jalur data terpisah (lihat dokumentasi/rekap-peresepan-obat.md bag.1):
 *  - resep dokter (Ranap/Ralan/IGD) → detail_pemberian_obat, dibedakan via reg_periksa.kd_poli utk IGD.
 *  - beli langsung/OTC → penjualan+detailjual, TIDAK terikat no_rawat sama sekali. */
export async function farmasiPerKategori(): Promise<FarmasiKategori[]> {
  const { start, end } = last7Days()
  const igdPlaceholders = KD_POLI_IGD.map(() => "?").join(",")

  const rows = await query<{ kategori: FarmasiKategori["kategori"]; jumlah_item: number | null }>(
    `select 'RInap' as kategori, sum(detail_pemberian_obat.jml) as jumlah_item
     from detail_pemberian_obat
     inner join reg_periksa on detail_pemberian_obat.no_rawat = reg_periksa.no_rawat
     where detail_pemberian_obat.status = 'Ranap'
       and detail_pemberian_obat.tgl_perawatan between ? and ?

     union all

     select 'Poliklinik' as kategori, sum(detail_pemberian_obat.jml)
     from detail_pemberian_obat
     inner join reg_periksa on detail_pemberian_obat.no_rawat = reg_periksa.no_rawat
     where detail_pemberian_obat.status = 'Ralan'
       and reg_periksa.kd_poli not in (${igdPlaceholders})
       and detail_pemberian_obat.tgl_perawatan between ? and ?

     union all

     select 'IGD' as kategori, sum(detail_pemberian_obat.jml)
     from detail_pemberian_obat
     inner join reg_periksa on detail_pemberian_obat.no_rawat = reg_periksa.no_rawat
     where detail_pemberian_obat.status = 'Ralan'
       and reg_periksa.kd_poli in (${igdPlaceholders})
       and detail_pemberian_obat.tgl_perawatan between ? and ?

     union all

     select 'Langsung' as kategori, sum(detailjual.jumlah)
     from penjualan
     inner join detailjual on penjualan.nota_jual = detailjual.nota_jual
     where penjualan.jns_jual = 'Jual Bebas'
       and penjualan.tgl_jual between ? and ?`,
    [start, end, ...KD_POLI_IGD, start, end, ...KD_POLI_IGD, start, end, start, end],
  )

  return rows.map((r) => ({ kategori: r.kategori, jumlah_item: Number(r.jumlah_item ?? 0) }))
}

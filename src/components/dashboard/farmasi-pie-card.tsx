import { DonutCard } from "@/components/dashboard/donut-card"
import type { FarmasiKategori } from "@/lib/queries/obat"

// Farmasi per unit: skala navy (DESIGN.md §2.2)
const KATEGORI: Record<
  FarmasiKategori["kategori"],
  { label: string; color: string }
> = {
  Poliklinik: { label: "Poliklinik", color: "var(--seq-2)" },
  IGD: { label: "IGD", color: "var(--seq-3)" },
  RInap: { label: "Rawat inap", color: "var(--seq-4)" },
  Langsung: { label: "Penjualan bebas", color: "#C9D0DF" },
}

export function FarmasiPieCard({ data }: { data: FarmasiKategori[] }) {
  return (
    <DonutCard
      title="Resep farmasi per unit"
      subtitle="7 hari terakhir"
      unit="item obat"
      slices={data.map((d) => ({
        key: d.kategori,
        ...KATEGORI[d.kategori],
        value: Number(d.jumlah_item),
      }))}
    />
  )
}

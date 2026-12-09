import { DonutCard } from "@/components/dashboard/donut-card"
import type { GenderRow } from "@/lib/queries/gender-poliklinik"

const GENDER: Record<
  GenderRow["jenis_kelamin"],
  { label: string; color: string }
> = {
  L: { label: "Laki-laki", color: "var(--chart-gender-l)" },
  P: { label: "Perempuan", color: "var(--chart-gender-p)" },
  "-": { label: "Tidak diketahui", color: "var(--chart-gender-unknown)" },
}

export function GenderPieCard({ data }: { data: GenderRow[] }) {
  return (
    <DonutCard
      title="Pasien poliklinik per gender"
      subtitle="7 hari terakhir"
      unit="pasien"
      slices={data.map((d) => ({
        key: d.jenis_kelamin,
        ...GENDER[d.jenis_kelamin],
        value: Number(d.jumlah),
      }))}
    />
  )
}

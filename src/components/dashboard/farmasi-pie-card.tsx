import { useState } from "react"
import { Pill } from "lucide-react"
import { Cell, Pie, PieChart } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { ToggleLegend } from "@/components/dashboard/toggle-legend"
import { pieCenter, pieLabel, pieLook } from "@/components/pie-parts"
import type { FarmasiKategori } from "@/lib/queries/obat"

const KATEGORI_LABEL: Record<FarmasiKategori["kategori"], string> = {
  Poliklinik: "Poliklinik",
  IGD: "IGD",
  RInap: "R.Inap",
  Langsung: "Langsung",
}

// Warna global (bukan `--color-X` yg cuma di-set ChartStyle di dalam scope ChartContainer) —
// dipakai jg oleh ToggleLegend yg render di luar ChartContainer.
const KATEGORI_COLOR: Record<FarmasiKategori["kategori"], string> = {
  Poliklinik: "var(--chart-bpjs)",
  IGD: "var(--chart-umum)",
  RInap: "var(--chart-inhealth)",
  Langsung: "var(--chart-asuransi-lain)",
}

const chartConfig: ChartConfig = {
  Poliklinik: { label: "Poliklinik", color: KATEGORI_COLOR.Poliklinik },
  IGD: { label: "IGD", color: KATEGORI_COLOR.IGD },
  RInap: { label: "R.Inap", color: KATEGORI_COLOR.RInap },
  Langsung: { label: "Langsung", color: KATEGORI_COLOR.Langsung },
}

export function FarmasiPieCard({ data }: { data: FarmasiKategori[] }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const total = data.reduce((acc, d) => acc + d.jumlah_item, 0)
  const visibleData = data.filter((d) => !hidden.has(d.kategori))
  const visibleTotal = visibleData.reduce((acc, d) => acc + d.jumlah_item, 0)

  function toggle(key: string) {
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Pill className="size-4" />
          Farmasi
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Total Resep (7 Hari): {total.toLocaleString("id-ID")}
        </p>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square h-64"
        >
          <PieChart>
            <ChartTooltip
              content={<ChartTooltipContent nameKey="kategori" hideLabel />}
            />
            <Pie
              data={visibleData}
              dataKey="jumlah_item"
              nameKey="kategori"
              {...pieLook}
              innerRadius="42%"
              outerRadius="62%"
              label={pieLabel(visibleTotal)}
            >
              {visibleData.map((entry) => (
                <Cell
                  key={entry.kategori}
                  fill={`var(--color-${entry.kategori})`}
                />
              ))}
              {pieCenter(visibleTotal, "item")}
            </Pie>
          </PieChart>
        </ChartContainer>
        <ToggleLegend
          items={data.map((d) => ({
            key: d.kategori,
            label: KATEGORI_LABEL[d.kategori],
            colorVar: KATEGORI_COLOR[d.kategori],
          }))}
          hidden={hidden}
          onToggle={toggle}
        />
      </CardContent>
    </Card>
  )
}

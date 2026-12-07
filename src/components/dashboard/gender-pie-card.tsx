import { useState } from "react"
import { Users } from "lucide-react"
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
import type { GenderRow } from "@/lib/queries/gender-poliklinik"

const GENDER_LABEL: Record<GenderRow["jenis_kelamin"], string> = {
  L: "Laki-Laki",
  P: "Perempuan",
  "-": "Tidak Diketahui",
}

// Warna global (bukan `--color-X` yg cuma di-set ChartStyle di dalam scope ChartContainer) —
// dipakai jg oleh ToggleLegend yg render di luar ChartContainer.
const GENDER_COLOR: Record<GenderRow["jenis_kelamin"], string> = {
  L: "var(--chart-gender-l)",
  P: "var(--chart-gender-p)",
  "-": "var(--chart-gender-unknown)",
}

const chartConfig: ChartConfig = {
  L: { label: GENDER_LABEL.L, color: GENDER_COLOR.L },
  P: { label: GENDER_LABEL.P, color: GENDER_COLOR.P },
  "-": { label: GENDER_LABEL["-"], color: GENDER_COLOR["-"] },
}

export function GenderPieCard({ data }: { data: GenderRow[] }) {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const total = data.reduce((acc, d) => acc + d.jumlah, 0)
  const visibleData = data.filter((d) => !hidden.has(d.jenis_kelamin))
  const visibleTotal = visibleData.reduce((acc, d) => acc + d.jumlah, 0)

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
          <Users className="size-4" />
          Pasien Poliklinik
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Total (7 Hari): {total.toLocaleString("id-ID")}
        </p>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square h-64"
        >
          <PieChart>
            <ChartTooltip
              content={
                <ChartTooltipContent nameKey="jenis_kelamin" hideLabel />
              }
            />
            <Pie
              data={visibleData}
              dataKey="jumlah"
              nameKey="jenis_kelamin"
              {...pieLook}
              innerRadius="42%"
              outerRadius="62%"
              label={pieLabel(visibleTotal)}
            >
              {visibleData.map((entry) => (
                <Cell
                  key={entry.jenis_kelamin}
                  fill={`var(--color-${entry.jenis_kelamin})`}
                />
              ))}
              {pieCenter(visibleTotal, "pasien")}
            </Pie>
          </PieChart>
        </ChartContainer>
        <ToggleLegend
          items={data.map((d) => ({
            key: d.jenis_kelamin,
            label: GENDER_LABEL[d.jenis_kelamin],
            colorVar: GENDER_COLOR[d.jenis_kelamin],
          }))}
          hidden={hidden}
          onToggle={toggle}
        />
      </CardContent>
    </Card>
  )
}

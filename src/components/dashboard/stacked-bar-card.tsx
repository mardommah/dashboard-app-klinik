import { useState } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ChartTooltipContent
  
} from "@/components/ui/chart"
import type {ChartConfig} from "@/components/ui/chart";
import { ToggleLegend } from "@/components/dashboard/toggle-legend"
import { formatShortDate } from "@/lib/date-range"
import { CARA_BAYAR_LABEL  } from "@/lib/kd-poli"
import type {CaraBayarKey} from "@/lib/kd-poli";
import type { DailySeriesPoint } from "@/lib/pivot-daily-series"

const chartConfig: ChartConfig = {
  BPJS: { label: CARA_BAYAR_LABEL.BPJS, color: "var(--chart-bpjs)" },
  UMUM: { label: CARA_BAYAR_LABEL.UMUM, color: "var(--chart-umum)" },
  INHEALTH: { label: CARA_BAYAR_LABEL.INHEALTH, color: "var(--chart-inhealth)" },
  ASURANSI_LAIN: { label: CARA_BAYAR_LABEL.ASURANSI_LAIN, color: "var(--chart-asuransi-lain)" },
}

const BAR_ORDER: { key: CaraBayarKey; radius: [number, number, number, number] | number }[] = [
  { key: "BPJS", radius: 0 },
  { key: "UMUM", radius: 0 },
  { key: "INHEALTH", radius: 0 },
  { key: "ASURANSI_LAIN", radius: [4, 4, 0, 0] },
]

const LEGEND_ITEMS = BAR_ORDER.map(({ key }) => ({
  key,
  label: CARA_BAYAR_LABEL[key],
  colorVar: chartConfig[key].color ?? "",
}))

export function StackedBarCard({
  title,
  icon,
  data,
}: {
  title: string
  icon?: React.ReactNode
  data: DailySeriesPoint[]
}) {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const hasData = data.some((d) => d.BPJS + d.UMUM + d.INHEALTH + d.ASURANSI_LAIN > 0)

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
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!hasData && (
          <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
            Tidak ada kunjungan pada 7 hari terakhir
          </div>
        )}
        <ChartContainer
          config={chartConfig}
          className={hasData ? "aspect-auto h-64 w-full" : "hidden"}
        >
          <BarChart data={data} barGap={2}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="tanggal"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={formatShortDate}
            />
            <ChartTooltip
              content={<ChartTooltipContent labelFormatter={(v) => formatShortDate(String(v))} />}
            />
            <ChartLegend content={<ToggleLegend items={LEGEND_ITEMS} hidden={hidden} onToggle={toggle} />} />
            {BAR_ORDER.map(({ key, radius }) => (
              <Bar
                key={key}
                dataKey={key}
                stackId="a"
                fill={`var(--color-${key})`}
                radius={radius}
                hide={hidden.has(key)}
              >
                <LabelList
                  dataKey={key}
                  position="center"
                  fontSize={10}
                  fill="white"
                  formatter={(value) => (Number(value) > 0 ? Number(value).toLocaleString("id-ID") : "")}
                />
              </Bar>
            ))}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

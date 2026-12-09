import { useState } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { ToggleLegend } from "@/components/dashboard/toggle-legend"
import { Segmented } from "@/components/analisis/form-controls"
import { formatShortDate } from "@/lib/date-range"
import { CARA_BAYAR_LABEL } from "@/lib/kd-poli"
import type { CaraBayarKey } from "@/lib/kd-poli"
import type { DailySeriesPoint } from "@/lib/pivot-daily-series"

const chartConfig: ChartConfig = {
  BPJS: { label: CARA_BAYAR_LABEL.BPJS, color: "var(--chart-bpjs)" },
  UMUM: { label: CARA_BAYAR_LABEL.UMUM, color: "var(--chart-umum)" },
  INHEALTH: {
    label: CARA_BAYAR_LABEL.INHEALTH,
    color: "var(--chart-inhealth)",
  },
  ASURANSI_LAIN: {
    label: CARA_BAYAR_LABEL.ASURANSI_LAIN,
    color: "var(--chart-asuransi-lain)",
  },
}

const BAR_ORDER: {
  key: CaraBayarKey
  radius: [number, number, number, number] | number
}[] = [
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

/** Kunjungan harian per penjamin (DESIGN.md §5.1): satu kartu, tab per layanan, legend + total di atas plot. */
export function StackedBarCard({
  tabs,
}: {
  tabs: { key: string; label: string; data: DailySeriesPoint[] }[]
}) {
  const [tab, setTab] = useState(tabs[0].key)
  const data = (tabs.find((t) => t.key === tab) ?? tabs[0]).data
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const hasData = data.some(
    (d) => d.BPJS + d.UMUM + d.INHEALTH + d.ASURANSI_LAIN > 0
  )

  function toggle(key: string) {
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle className="text-[15px] font-bold">
            Kunjungan harian per penjamin
          </CardTitle>
          <p className="text-xs text-muted-foreground">7 hari terakhir</p>
        </div>
        <Segmented
          value={tab}
          onChange={setTab}
          options={tabs.map((t) => ({ value: t.key, label: t.label }))}
        />
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <ToggleLegend
          items={LEGEND_ITEMS.map((it) => ({
            ...it,
            label: `${it.label} ${data
              .reduce((a, d) => a + d[it.key], 0)
              .toLocaleString("id-ID")}`,
          }))}
          hidden={hidden}
          onToggle={toggle}
        />
        {!hasData && (
          <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
            Tidak ada kunjungan pada 7 hari terakhir
          </div>
        )}
        <ChartContainer
          config={chartConfig}
          className={hasData ? "aspect-auto h-72 w-full" : "hidden"}
        >
          <BarChart data={data} barGap={2}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="tanggal"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={formatShortDate}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(v) => formatShortDate(String(v))}
                />
              }
            />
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
                  formatter={(value) =>
                    Number(value) > 0
                      ? Number(value).toLocaleString("id-ID")
                      : ""
                  }
                />
              </Bar>
            ))}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

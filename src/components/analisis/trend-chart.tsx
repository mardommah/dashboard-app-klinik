import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ChartConfig } from "@/components/ui/chart"
import type { Cell } from "@/lib/analisis"
import type { ChartType } from "@/components/analisis/chart-controls"
import {
  ChartTypeToggle,
  TrendToggle,
} from "@/components/analisis/chart-controls"
import { SeriesChart } from "@/components/analisis/series-chart"
import { InsightBox } from "@/components/analisis/insight-box"
import { ToggleLegend } from "@/components/dashboard/toggle-legend"
import { useHiddenSeries } from "@/components/analisis/use-hidden-series"
import { ChartDialog } from "@/components/analisis/chart-dialog"

const chartConfig: ChartConfig = {
  BPJS: { label: "BPJS", color: "var(--chart-bpjs)" },
  UMUM: { label: "Umum", color: "var(--chart-umum)" },
}

const KEYS = ["BPJS", "UMUM"] as const
const LEGEND = [
  { key: "BPJS", label: "BPJS", colorVar: "var(--chart-bpjs)" },
  { key: "UMUM", label: "Umum", colorVar: "var(--chart-umum)" },
]

/** Tren BPJS/UMUM per kolom (bulan/kuartal/semester/tahun). */
export function TrendChart({
  title,
  description,
  columns,
  cells,
  insight,
  lastPartial = false,
}: {
  title: string
  description: string
  columns: string[]
  cells: Cell[]
  insight?: string[]
  lastPartial?: boolean // kolom terakhir belum lengkap, tidak ikut hitung tren
}) {
  const [type, setType] = useState<ChartType>("bar")
  const [showTrend, setShowTrend] = useState(false)
  const { hidden, toggle } = useHiddenSeries()
  const keys = KEYS.filter((k) => !hidden.has(k))
  const legend = (
    <ToggleLegend
      items={LEGEND}
      hidden={hidden}
      onToggle={(k) => toggle(k, [...KEYS])}
    />
  )
  const data = columns.map((label, i) => ({
    label,
    ...cells[i],
    total: keys.reduce((a, k) => a + cells[i][k], 0),
  }))
  const controls = (
    <>
      <TrendToggle
        on={showTrend}
        onChange={setShowTrend}
        disabled={type === "pie"}
      />
      <ChartTypeToggle
        value={type}
        onChange={setType}
        types={["bar", "line", "area", "pie"]}
      />
    </>
  )
  return (
    <Card data-export-chart={title}>
      <CardHeader className="flex items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <div className="flex items-center gap-1.5">
          {controls}
          <ChartDialog
            controls={controls}
            title={title}
            render={(cls) => (
              <>
                {legend}
                <SeriesChart
                  type={type}
                  trend={showTrend}
                  trendFitCount={
                    lastPartial ? columns.length - 1 : columns.length
                  }
                  config={chartConfig}
                  keys={keys}
                  hideLegend
                  data={data}
                  className={cls}
                  showTotal
                  showYAxis
                />
              </>
            )}
            footer={<InsightBox lines={insight} />}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {legend}
        <SeriesChart
          type={type}
          trend={showTrend}
          trendFitCount={lastPartial ? columns.length - 1 : columns.length}
          config={chartConfig}
          keys={keys}
          hideLegend
          data={data}
          className="aspect-auto h-72 w-full"
          showTotal
          showYAxis
        />
        <InsightBox lines={insight} />
      </CardContent>
    </Card>
  )
}

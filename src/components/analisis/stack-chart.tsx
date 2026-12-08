import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ChartConfig } from "@/components/ui/chart"
import type { TopItem } from "@/lib/analisis"
import { fmt, pct, fmtPct } from "@/components/analisis/format"
import type { ChartType } from "@/components/analisis/chart-controls"
import {
  ChartTypeToggle,
  TrendToggle,
} from "@/components/analisis/chart-controls"
import { SeriesChart } from "@/components/analisis/series-chart"
import { InsightBox } from "@/components/analisis/insight-box"
import { ChartDialog } from "@/components/analisis/chart-dialog"

export interface Series {
  key: string
  label: string
  color: string
}

/** Diagram generik per kolom; dipakai gender & farmasi. */
export function StackChart({
  title,
  columns,
  series,
  items,
  insight,
  lastPartial = false,
  extra,
  headerExtra,
}: {
  title: string
  columns: string[]
  series: Series[]
  items: TopItem[]
  insight?: string[]
  lastPartial?: boolean // kolom terakhir belum lengkap, tidak ikut hitung tren
  extra?: React.ReactNode // mis. tombol data lengkap, di atas insight
  headerExtra?: React.ReactNode // tombol tambahan di header, mis. ganti ke tampilan daftar
}) {
  const [type, setType] = useState<ChartType>("bar")
  const [showTrend, setShowTrend] = useState(false)
  const config: ChartConfig = Object.fromEntries(
    series.map((s) => [s.key, { label: s.label, color: s.color }])
  )
  const data = columns.map((label, i) => ({
    label,
    ...Object.fromEntries(
      series.map((s) => [
        s.key,
        items.find((it) => it.kode === s.key)?.counts[i] ?? 0,
      ])
    ),
  }))
  const totals = series.map((s) => ({
    ...s,
    total: items.find((it) => it.kode === s.key)?.total ?? 0,
  }))
  const grand = totals.reduce((a, t) => a + t.total, 0)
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
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex items-center gap-1.5">
          {headerExtra}
          {controls}
          <ChartDialog
            controls={controls}
            title={title}
            render={(cls) => (
              <SeriesChart
                type={type}
                trend={showTrend}
                trendFitCount={
                  lastPartial ? columns.length - 1 : columns.length
                }
                config={config}
                keys={series.map((s) => s.key)}
                data={data}
                className={cls}
                showYAxis
              />
            )}
            footer={<InsightBox lines={insight} />}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-4">
          {totals.map((t) => (
            <div key={t.key} className="flex flex-col">
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <span
                  className="size-2 rounded-full"
                  style={{ background: t.color }}
                />
                {t.label}
              </span>
              <span className="font-semibold tabular-nums">
                {fmt(t.total)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {fmtPct(pct(t.total, grand))}
                </span>
              </span>
            </div>
          ))}
        </div>
        <SeriesChart
          type={type}
          trend={showTrend}
          trendFitCount={lastPartial ? columns.length - 1 : columns.length}
          config={config}
          keys={series.map((s) => s.key)}
          data={data}
          className="aspect-auto h-48 w-full"
        />
        {extra}
        <InsightBox lines={insight} />
      </CardContent>
    </Card>
  )
}

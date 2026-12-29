import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ChartConfig } from "@/components/ui/chart"
import type { TopItem } from "@/lib/analisis"
import { cn } from "@/lib/utils"
import { fmt, pct, fmtPct } from "@/components/analisis/format"
import type { ChartType } from "@/components/analisis/chart-controls"
import {
  ChartTypeToggle,
  TrendToggle,
} from "@/components/analisis/chart-controls"
import { SeriesChart } from "@/components/analisis/series-chart"
import { InsightBox } from "@/components/analisis/insight-box"
import { useHiddenSeries } from "@/components/analisis/use-hidden-series"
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
  const { hidden, toggle, showAll } = useHiddenSeries()
  const allKeys = series.map((s) => s.key)
  const keys = allKeys.filter((k) => !hidden.has(k))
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
  // Persen dihitung dari seri yang tampil, sama dengan donat.
  const grand = totals.reduce(
    (a, t) => (hidden.has(t.key) ? a : a + t.total),
    0
  )
  // Satu legenda berisi nama + nilai, dipakai di kartu & popup. Klik = sembunyikan/tampilkan.
  const valueLegend = (
    <div className="flex flex-col items-start gap-1">
      <ul className="grid w-full grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
        {totals.map((t) => {
          const isHidden = hidden.has(t.key)
          return (
            <li key={t.key} className="min-w-0">
              <button
                type="button"
                aria-pressed={!isHidden}
                title={`${t.label}: klik untuk ${isHidden ? "tampilkan" : "sembunyikan"}`}
                onClick={() => toggle(t.key, allKeys)}
                // Penanda untuk chart-capture.ts: yang disembunyikan tidak ikut legenda laporan.
                data-slot={isHidden ? undefined : "chart-legend-item"}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-1.5 rounded text-left hover:bg-muted",
                  isHidden && "text-muted-foreground/60 line-through"
                )}
              >
                <span
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{
                    background: isHidden ? "var(--border)" : t.color,
                  }}
                />
                <span className="min-w-0 flex-1 truncate">{t.label}</span>
                <span className="font-semibold tabular-nums">
                  {fmt(t.total)}
                </span>
                <span className="w-12 text-right text-muted-foreground tabular-nums">
                  {isHidden ? "" : fmtPct(pct(t.total, grand))}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {hidden.size > 0 && (
        <button
          type="button"
          onClick={showAll}
          className="text-xs font-medium text-primary hover:underline"
        >
          Tampilkan semua
        </button>
      )}
    </div>
  )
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
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex items-center gap-1.5">
          {headerExtra}
          {controls}
          <ChartDialog
            controls={controls}
            title={title}
            render={(cls) => (
              <>
                {valueLegend}
                <SeriesChart
                  type={type}
                  trend={showTrend}
                  trendFitCount={
                    lastPartial ? columns.length - 1 : columns.length
                  }
                  config={config}
                  keys={keys}
                  data={data}
                  className={cls}
                  showYAxis
                  hideLegend
                />
              </>
            )}
            footer={<InsightBox lines={insight} />}
          />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {valueLegend}
        <SeriesChart
          type={type}
          trend={showTrend}
          trendFitCount={lastPartial ? columns.length - 1 : columns.length}
          config={config}
          keys={keys}
          data={data}
          className={
            series.length > 4
              ? "aspect-auto h-96 w-full"
              : "aspect-auto h-72 w-full"
          }
          hideLegend
        />
        {extra}
        <InsightBox lines={insight} />
      </CardContent>
    </Card>
  )
}

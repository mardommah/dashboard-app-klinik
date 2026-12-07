import { Line } from "recharts"
import type { ChartConfig } from "@/components/ui/chart"
import { linearTrend } from "@/lib/analisis"
import { fmt } from "@/components/analisis/format"

const LABEL_GAP = 12 // jarak vertikal minimal antar label (px)

const MAX_LABELED_POINTS = 16 // lebih dari ini, label ditampilkan berselang

/** Label nilai untuk garis/area yang saling menghindar: kalau label seri lain di titik yang sama
 * terlalu dekat, label digeser ke atas (atau ke bawah kalau mentok di atas). Dibuat ulang tiap render. */
export function makeLabelResolver(pointCount: number) {
  const step = Math.ceil(pointCount / MAX_LABELED_POINTS)
  // index titik -> (seri -> posisi y label & titik)
  const placed = new Map<
    number,
    Map<string, { label: number; point: number }>
  >()

  return (seriesKey: string) =>
    function ValueLabel(props: {
      x?: number | string
      y?: number | string
      value?: unknown
      index?: number
    }) {
      const x = Number(props.x)
      const y = Number(props.y)
      const value = Number(props.value)
      const index = props.index ?? 0
      if (!Number.isFinite(x) || !Number.isFinite(y) || !(value > 0))
        return null
      if (index % step !== 0 && index !== pointCount - 1) return null

      const atPoint =
        placed.get(index) ?? new Map<string, { label: number; point: number }>()
      placed.set(index, atPoint)
      const others = [...atPoint.entries()]
        .filter(([k]) => k !== seriesKey)
        .map(([, v]) => v)
      const clash = (cy: number) =>
        others.some((o) => Math.abs(o.label - cy) < LABEL_GAP)

      const MAX_SHIFT = 6
      let labelY = y - 8
      // Bentrok dgn label seri lain & titik ini lebih rendah: label ke bawah titik, bukan ditumpuk ke atas.
      const goDown = clash(labelY) && others.some((o) => o.point < y)
      if (!goDown)
        for (let i = 0; i < MAX_SHIFT && clash(labelY); i++) labelY -= LABEL_GAP
      if (goDown || labelY < 10) {
        // Mentok di atas area diagram (atau titik lebih rendah): taruh di bawah titik.
        labelY = y + 16
        for (let i = 0; i < MAX_SHIFT && clash(labelY); i++) labelY += LABEL_GAP
      }
      atPoint.set(seriesKey, { label: labelY, point: y })

      return (
        <text
          x={x}
          y={labelY}
          textAnchor="middle"
          fontSize={10}
          className="fill-foreground"
          stroke="var(--card)"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {fmt(value)}
        </text>
      )
    }
}

interface TrendSeries {
  dataKey: string // kolom data garis tren, mis. "trend" atau "trend_BPJS"
  label: string
  color: string
  values: number[]
}

/** Hitung garis tren: `key: null` = tren atas total semua `keys`, selain itu tren satu seri. */
export function trendLines(
  data: Record<string, string | number>[],
  targets: { key: string | null; label: React.ReactNode }[],
  keys: string[],
  fitCount?: number
): TrendSeries[] {
  return targets.flatMap(({ key, label }) => {
    const values = linearTrend(
      data.map((d) =>
        key
          ? Number(d[key] ?? 0)
          : keys.reduce((a, k) => a + Number(d[k] ?? 0), 0)
      ),
      fitCount
    )
    if (!values) return []
    return [
      {
        dataKey: key ? `trend_${key}` : "trend",
        label: key
          ? `Tren ${typeof label === "string" ? label : key}`
          : "Garis tren (total)",
        color: key ? `var(--color-${key})` : "var(--muted-foreground)",
        values,
      },
    ]
  })
}

export function withTrend<T extends Record<string, unknown>>(
  data: T[],
  series: TrendSeries[]
) {
  return data.map((d, i) => ({
    ...d,
    ...Object.fromEntries(
      series.map((t) => [t.dataKey, Math.round(t.values[i])])
    ),
  }))
}

export function trendConfig(series: TrendSeries[]): ChartConfig {
  return Object.fromEntries(
    series.map((t) => [t.dataKey, { label: t.label, color: t.color }])
  )
}

export function renderTrendLines(series: TrendSeries[]) {
  return series.map((t) => (
    <Line
      key={t.dataKey}
      dataKey={t.dataKey}
      type="linear"
      stroke={t.color}
      strokeWidth={1.5}
      strokeOpacity={0.8}
      strokeDasharray="6 4"
      dot={false}
      activeDot={false}
      isAnimationActive={false}
    />
  ))
}

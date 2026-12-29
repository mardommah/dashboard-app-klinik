import { ZIndexLayer, useXAxisScale, useYAxisScale } from "recharts"
import { fmt } from "@/components/analisis/format"
import { spreadLabels } from "@/lib/spread-labels"

const GAP = 11 // jarak vertikal minimal antar angka (px)
const MIN_COLUMN = 30 // lebar minimal per kolom (px); lebih sempit, angka ditampilkan berselang

/** Angka semua seri langsung di diagram, untuk seri banyak. Garis: di kanan titik, warna seri,
 * digeser supaya tidak bertumpuk. Batang/area: di tengah lapisan, dilewati kalau lapisan terlalu tipis. */
export function PointValues({
  data,
  keys,
  stacked,
}: {
  data: Record<string, string | number>[]
  keys: string[]
  stacked: boolean
}) {
  const xScale = useXAxisScale()
  const yScale = useYAxisScale()
  if (!xScale || !yScale) return null
  const xs = data.map((d) => xScale(d.label, { position: "middle" }) ?? 0)
  const bottom = yScale(0) ?? 0
  const step =
    xs.length > 1 ? Math.max(1, Math.ceil(MIN_COLUMN / (xs[1] - xs[0]))) : 1

  return (
    <ZIndexLayer zIndex={2000}>
      <g pointerEvents="none">
        {data.flatMap((d, i) => {
          if (i % step !== 0) return []
          let base = 0
          const labels = keys.flatMap((key) => {
            const value = Number(d[key] ?? 0)
            const from = yScale(base) ?? 0
            const to = yScale(base + value) ?? 0
            if (stacked) base += value
            if (value <= 0 || (stacked && from - to < GAP - 1)) return []
            return [{ key, value, y: stacked ? (from + to) / 2 : to }]
          })
          const ys = stacked
            ? labels.map((l) => l.y)
            : spreadLabels(
                labels.map((l) => l.y),
                GAP,
                bottom - GAP / 2
              )
          return labels.map((l, n) => (
            <text
              key={`${i}-${l.key}`}
              x={stacked ? xs[i] : xs[i] + 6}
              y={ys[n]}
              dy="0.35em"
              textAnchor={stacked ? "middle" : "start"}
              fontSize={10}
              fontWeight={600}
              fill={
                stacked
                  ? "var(--foreground)"
                  : `color-mix(in oklab, var(--color-${l.key}) 70%, var(--foreground))`
              }
              stroke="var(--card)"
              strokeWidth={3}
              paintOrder="stroke"
            >
              {fmt(l.value)}
            </text>
          ))
        })}
      </g>
    </ZIndexLayer>
  )
}

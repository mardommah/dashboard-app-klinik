import { Label } from "recharts"
import { fmt, fmtPct, pct } from "@/components/analisis/format"

/** Gaya donat bersama: celah antar irisan, sudut membulat, garis penunjuk label. Spread ke <Pie>. */
export const pieLook = {
  innerRadius: "50%",
  outerRadius: "72%",
  paddingAngle: 2,
  cornerRadius: 4,
  stroke: "var(--card)",
  strokeWidth: 2,
  labelLine: false, // garis penunjuk digambar sendiri oleh pieLabel (ikut posisi label yg digeser)
} as const

/** Label di luar irisan. Default: persen saja (kartu kecil, nama sudah ada di legenda).
 * `nameOf`: tambah nama + jumlah. Irisan < `minShare` tanpa label supaya tidak bertumpuk. */
export function pieLabel(
  grand: number,
  {
    nameOf,
    minShare = 0.05,
    showValue = false,
  }: {
    nameOf?: (payload: any) => string
    minShare?: number
    showValue?: boolean // jumlah + persen, tanpa nama
  } = {}
) {
  const gap = nameOf ? 28 : 14 // tinggi satu label (px)
  // index irisan -> posisi label; keyed by index supaya render ulang (hover) tidak menggeser lagi
  const placed = new Map<number, { right: boolean; y: number }>()
  return function PieLabel(p: unknown) {
    const { cx, cy, midAngle, outerRadius, value, payload, index } = p as {
      cx: number
      cy: number
      midAngle: number
      outerRadius: number
      value: number
      payload: unknown
      index: number
    }
    if (!value || !grand || value / grand < minShare) return null
    const rad = (-midAngle * Math.PI) / 180
    const r = outerRadius + (nameOf ? 22 : 14)
    const right = Math.cos(rad) >= 0
    const x = cx + r * Math.cos(rad)
    let y = cy + r * Math.sin(rad)
    // geser turun sampai tidak bertumpuk dgn label irisan sebelumnya di sisi yang sama
    const before = [...placed.entries()]
      .filter(([i, v]) => i < index && v.right === right)
      .map(([, v]) => v.y)
    for (let n = 0; n < 20 && before.some((o) => Math.abs(o - y) < gap); n++)
      y += gap / 2
    placed.set(index, { right, y })
    const name = nameOf?.(payload)
    const ex = cx + (outerRadius + 2) * Math.cos(rad)
    const ey = cy + (outerRadius + 2) * Math.sin(rad)
    const tx = x + (right ? -3 : 3)
    return (
      <g>
        <polyline
          points={`${ex},${ey} ${tx},${y}`}
          fill="none"
          stroke="var(--border)"
        />
        <text x={x} y={y} textAnchor={right ? "start" : "end"} fontSize={11}>
          {name && (
            <tspan x={x} dy="-0.3em" className="fill-foreground font-medium">
              {name}
            </tspan>
          )}
          <tspan
            x={x}
            dy={name ? "1.2em" : "0.35em"}
            className="fill-muted-foreground"
          >
            {name || showValue
              ? `${fmt(value)} · ${fmtPct(pct(value, grand))}`
              : fmtPct(pct(value, grand))}
          </tspan>
        </text>
      </g>
    )
  }
}

/** Total di tengah donat. Taruh sebagai anak <Pie>. */
export function pieCenter(total: number, caption: string) {
  return (
    <Label
      position="center"
      content={({ viewBox }) => {
        // Anak <Pie> menerima kotak area diagram, bukan titik pusat donat.
        const box = viewBox as {
          x: number
          y: number
          width: number
          height: number
        }
        const cx = box.x + box.width / 2
        const cy = box.y + box.height / 2
        return (
          <text x={cx} y={cy} textAnchor="middle">
            <tspan
              x={cx}
              dy="-0.2em"
              className="fill-foreground text-lg font-bold"
            >
              {fmt(total)}
            </tspan>
            <tspan x={cx} dy="1.4em" className="fill-muted-foreground text-xs">
              {caption}
            </tspan>
          </text>
        )
      }}
    />
  )
}

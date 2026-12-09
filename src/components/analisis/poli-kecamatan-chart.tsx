import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { fmt } from "@/components/analisis/format"

// 5 kecamatan: skala navy (sekuensial, urut terbanyak); Lainnya abu muda supaya tidak mendominasi.
const COLORS = ["var(--seq-1)", "var(--seq-2)", "var(--seq-3)", "var(--seq-4)", "var(--seq-5)"]

/** Asal kecamatan pasien per poli: bar bertumpuk, 5 kecamatan teratas (semua poli) + Lainnya. */
export function PoliKecamatanChart({
  rows,
}: {
  rows: { poli: string; kecamatan: string; jumlah: number }[]
}) {
  const perKec = new Map<string, number>()
  for (const r of rows) perKec.set(r.kecamatan, (perKec.get(r.kecamatan) ?? 0) + r.jumlah)
  const top = [...perKec].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k)

  // key s0..s5: nama kecamatan bisa berisi spasi, tidak valid utk nama CSS var warna.
  const config: ChartConfig = Object.fromEntries(
    top.map((k, i) => [`s${i}`, { label: k, color: COLORS[i] }])
  )
  config.s5 = { label: "Lainnya", color: "#C4CCDD" }

  const byPoli = new Map<string, Record<string, number | string>>()
  for (const r of rows) {
    const d = byPoli.get(r.poli) ?? { poli: r.poli, total: 0 }
    const i = top.indexOf(r.kecamatan)
    const key = i < 0 ? "s5" : `s${i}`
    d[key] = Number(d[key] ?? 0) + r.jumlah
    d.total = Number(d.total) + r.jumlah
    byPoli.set(r.poli, d)
  }
  const data = [...byPoli.values()].sort((a, b) => Number(b.total) - Number(a.total))
  const keys = Object.keys(config)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[15px] font-bold">Asal Kecamatan Pasien per Poli · Rawat Jalan</CardTitle>
        <CardDescription>5 kecamatan terbanyak, sisanya digabung "Lainnya"</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada data.</p>
        ) : (
          <ChartContainer
            config={config}
            className="w-full"
            style={{ height: Math.max(160, data.length * 30 + 70) }}
          >
            <BarChart data={data} layout="vertical" margin={{ left: 4, right: 48 }} barCategoryGap={6}>
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(v: number) => fmt(v)} />
              <YAxis
                type="category"
                dataKey="poli"
                tickLine={false}
                axisLine={false}
                width={170}
                fontSize={11}
                interval={0}
                // Satu baris; nama panjang dipotong, nama lengkap ada di tooltip.
                tickFormatter={(v: string) => (v.length > 26 ? `${v.slice(0, 25)}…` : v)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend verticalAlign="top" content={<ChartLegendContent className="pb-3" />} />
              {keys.map((k, i) => (
                <Bar
                  key={k}
                  dataKey={k}
                  stackId="a"
                  fill={`var(--color-${k})`}
                  radius={i === keys.length - 1 ? [0, 3, 3, 0] : 0}
                >
                  {i === keys.length - 1 && (
                    <LabelList
                      dataKey="total"
                      position="right"
                      fontSize={11}
                      className="fill-foreground font-semibold"
                      formatter={(v) => fmt(Number(v))}
                    />
                  )}
                </Bar>
              ))}
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}

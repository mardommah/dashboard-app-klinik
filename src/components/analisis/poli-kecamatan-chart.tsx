import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { poliKecamatanMatrix } from "@/lib/analisis"
import type { PoliKecamatanRow } from "@/lib/analisis"
import { ToggleLegend } from "@/components/dashboard/toggle-legend"
import { useHiddenSeries } from "@/components/analisis/use-hidden-series"
import { fmt } from "@/components/analisis/format"

// 5 kecamatan: skala navy (sekuensial, urut terbanyak); Lainnya abu muda supaya tidak mendominasi.
const COLORS = ["var(--seq-1)", "var(--seq-2)", "var(--seq-3)", "var(--seq-4)", "var(--seq-5)"]

/** Asal kecamatan pasien per poli: bar bertumpuk, 5 kecamatan teratas (semua poli) + Lainnya. */
export function PoliKecamatanChart({
  rows,
}: {
  rows: PoliKecamatanRow[]
}) {
  const { top, rows: perPoli } = poliKecamatanMatrix(rows, COLORS.length)

  // key s0..s5: nama kecamatan bisa berisi spasi, tidak valid utk nama CSS var warna.
  const config: ChartConfig = Object.fromEntries(
    top.map((k, i) => [`s${i}`, { label: k, color: COLORS[i] }])
  )
  config.s5 = { label: "Lainnya", color: "#C4CCDD" }

  const allKeys = Object.keys(config)
  const { hidden, toggle } = useHiddenSeries()
  const keys = allKeys.filter((k) => !hidden.has(k))

  const data = perPoli.map(({ poli, counts }) => ({
    poli,
    // Total hanya dari kecamatan yang ditampilkan.
    total: counts.reduce(
      (a, n, i) => (hidden.has(i < top.length ? `s${i}` : "s5") ? a : a + n),
      0
    ),
    ...Object.fromEntries(
      counts.map((n, i) => [i < top.length ? `s${i}` : "s5", n])
    ),
  }))

  return (
    <Card data-export-chart="Asal Kecamatan Pasien per Poli · Rawat Jalan">
      <CardHeader>
        <CardTitle className="text-[15px] font-bold">Asal Kecamatan Pasien per Poli · Rawat Jalan</CardTitle>
        <CardDescription>5 kecamatan terbanyak, sisanya digabung "Lainnya"</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {data.length > 0 && (
          <ToggleLegend
            items={allKeys.map((k) => ({
              key: k,
              label: String(config[k].label),
              colorVar: config[k].color ?? "",
            }))}
            hidden={hidden}
            onToggle={(k) => toggle(k, allKeys)}
          />
        )}
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada data.</p>
        ) : (
          <ChartContainer
            config={config}
            className="w-full"
            style={{ height: Math.max(160, data.length * 30 + 40) }}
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
              {keys.map((k, i) => (
                <Bar
                  key={k}
                  dataKey={k}
                  stackId="a"
                  fill={`var(--color-${k})`}
                  radius={i === keys.length - 1 ? [0, 3, 3, 0] : 0}
                >
                  <LabelList
                    dataKey={k}
                    content={({ x, y, width, height, value }) => {
                      const text = fmt(Number(value))
                      // Potongan terlalu sempit untuk angkanya: cukup lewat tooltip.
                      if (!Number(value) || Number(width) < text.length * 6 + 4)
                        return null
                      return (
                        <text
                          x={Number(x) + Number(width) / 2}
                          y={Number(y) + Number(height) / 2}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={10}
                          fill={allKeys.indexOf(k) < 3 ? "#ffffff" : "#1e3470"}
                        >
                          {text}
                        </text>
                      )
                    }}
                  />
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

import { useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell as PieCell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { umurPerGender } from "@/lib/analisis"
import type { UmurGenderRow } from "@/lib/analisis"
import { cn } from "@/lib/utils"
import { fmt, pct, fmtPct } from "@/components/analisis/format"
import type { ChartType } from "@/components/analisis/chart-controls"
import {
  ChartTypeToggle,
  TrendToggle,
} from "@/components/analisis/chart-controls"
import { InsightBox } from "@/components/analisis/insight-box"
import { pieCenter, pieLabel, pieLook } from "@/components/pie-parts"
import { ToggleLegend } from "@/components/dashboard/toggle-legend"
import { useHiddenSeries } from "@/components/analisis/use-hidden-series"
import { ChartDialog } from "@/components/analisis/chart-dialog"
import {
  makeLabelResolver,
  trendLines,
  withTrend,
  trendConfig,
  renderTrendLines,
} from "@/components/analisis/trend-lines"

const umurConfig: ChartConfig = {
  L: { label: "Laki-laki", color: "var(--chart-gender-l)" },
  P: { label: "Perempuan", color: "var(--chart-gender-p)" },
}

/** Kunjungan per kelompok umur, dipisah laki-laki & perempuan. */
export function AgeGenderChart({
  title = "Pasien per Kelompok Umur & Gender",
  rows,
  insight,
}: {
  title?: string
  rows: UmurGenderRow[]
  insight?: string[]
}) {
  const [type, setType] = useState<ChartType>("bar")
  const [showTrend, setShowTrend] = useState(false)
  const { groups: data, invalid } = umurPerGender(rows)
  const grand = data.reduce((a, d) => a + d.L + d.P, 0)
  const top = data.reduce(
    (best, d) => (d.L + d.P > best.L + best.P ? d : best),
    data[0]
  )

  // Donat: irisan = kelompok umur; jenis lain: seri = L & P.
  const legendItems =
    type === "pie"
      ? data.map((d, i) => ({
          key: d.kelompok,
          label: d.kelompok,
          colorVar: AGE_COLORS[i % AGE_COLORS.length],
        }))
      : [
          { key: "L", label: "Laki-laki", colorVar: "var(--chart-gender-l)" },
          { key: "P", label: "Perempuan", colorVar: "var(--chart-gender-p)" },
        ]
  const { hidden, toggle } = useHiddenSeries()
  const legend = (
    <ToggleLegend
      items={legendItems}
      hidden={hidden}
      onToggle={(k) =>
        toggle(
          k,
          legendItems.map((i) => i.key)
        )
      }
    />
  )

  const controls = (
    <>
      <TrendToggle
        on={showTrend}
        onChange={setShowTrend}
        disabled={type === "pie" || type === "pyramid"}
      />
      <ChartTypeToggle
        value={type}
        onChange={setType}
        types={["bar", "pyramid", "line", "pie"]}
      />
    </>
  )
  return (
    <Card data-export-chart={title}>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex items-center gap-1.5">
          {controls}
          <ChartDialog
            controls={controls}
            title={title}
            render={(cls) => (
              <>
                {legend}
                <AgeChart
                  hidden={hidden}
                  type={type}
                  data={data}
                  showTrend={showTrend && type !== "pie" && type !== "pyramid"}
                  className={cls}
                />
              </>
            )}
            footer={<InsightBox lines={insight} />}
          />
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          {legend}
          <AgeChart
            hidden={hidden}
            type={type}
            data={data}
            showTrend={showTrend && type !== "pie" && type !== "pyramid"}
          />
        </div>
        <table className="h-fit w-full text-xs">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-1.5">Umur</th>
              <th className="py-1.5 text-right">L</th>
              <th className="py-1.5 text-right">P</th>
              <th className="py-1.5 text-right">Total</th>
              <th className="py-1.5 text-right">%</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr
                key={d.kelompok}
                className={cn(
                  "border-b",
                  d === top && grand > 0 && "font-semibold"
                )}
              >
                <td className="py-1.5">{d.kelompok}</td>
                <td className="py-1.5 text-right tabular-nums">{fmt(d.L)}</td>
                <td className="py-1.5 text-right tabular-nums">{fmt(d.P)}</td>
                <td className="py-1.5 text-right tabular-nums">
                  {fmt(d.L + d.P)}
                </td>
                <td className="py-1.5 text-right text-muted-foreground tabular-nums">
                  {fmtPct(pct(d.L + d.P, grand))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {invalid > 0 && (
          <p className="text-xs text-muted-foreground lg:col-span-2">
            {fmt(invalid)} kunjungan tidak dihitung karena umur di SIMRS tidak
            wajar (&gt; 120 th).
          </p>
        )}
        <InsightBox lines={insight} className="lg:col-span-2" />
      </CardContent>
    </Card>
  )
}

const AGE_COLORS = [
  "var(--chart-bpjs)",
  "var(--chart-umum)",
  "var(--chart-inhealth)",
  "var(--chart-gender-p)",
  "var(--chart-lab)",
  "var(--chart-homecare)",
  "var(--chart-vaksin)",
]

/** Diagram umur x gender: batang (L & P berdampingan), piramida, garis, atau donat per kelompok umur. */
function AgeChart({
  type,
  data,
  hidden,
  showTrend,
  className = "aspect-auto h-72 w-full",
}: {
  type: ChartType
  data: { kelompok: string; L: number; P: number }[]
  hidden: Set<string> // "L"/"P", atau nama kelompok umur untuk donat
  showTrend: boolean
  className?: string
}) {
  const keys = (["L", "P"] as const).filter((k) => !hidden.has(k))
  if (type === "pie") {
    const pieData = data
      .map((d, i) => ({
        key: `g${i}`,
        kelompok: d.kelompok,
        value: d.L + d.P,
        color: AGE_COLORS[i % AGE_COLORS.length],
      }))
      .filter((d) => !hidden.has(d.kelompok))
    const grand = pieData.reduce((a, d) => a + d.value, 0)
    const config: ChartConfig = Object.fromEntries(
      pieData.map((d) => [d.key, { label: d.kelompok, color: d.color }])
    )
    return (
      <ChartContainer config={config} className={className}>
        <PieChart>
          <ChartTooltip
            content={<ChartTooltipContent nameKey="key" hideLabel />}
          />
          <Pie
            data={pieData}
            dataKey="value"
            nameKey="key"
            {...pieLook}
            label={pieLabel(grand, {
              nameOf: (d) => d.kelompok,
              minShare: 0.03,
            })}
          >
            {pieData.map((d) => (
              <PieCell key={d.key} fill={`var(--color-${d.key})`} />
            ))}
            {pieCenter(grand, "kunjungan")}
          </Pie>
        </PieChart>
      </ChartContainer>
    )
  }

  if (type === "pyramid") {
    // L digambar negatif (ke kiri); label & tooltip tetap angka positif.
    const pyramid = data.map((d) => ({ kelompok: d.kelompok, L: -d.L, P: d.P }))
    return (
      <ChartContainer config={umurConfig} className={className}>
        <BarChart
          data={pyramid}
          layout="vertical"
          stackOffset="sign"
          barCategoryGap={4}
          margin={{ left: 30, right: 30 }}
        >
          <CartesianGrid horizontal={false} strokeDasharray="3 3" />
          <YAxis
            dataKey="kelompok"
            type="category"
            tickLine={false}
            axisLine={false}
            width={70}
          />
          <XAxis type="number" hide />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name) => (
                  <div className="flex w-full items-center justify-between gap-4">
                    <span className="text-muted-foreground">
                      {name === "L" ? "Laki-laki" : "Perempuan"}
                    </span>
                    <span className="font-mono font-medium tabular-nums">
                      {fmt(Math.abs(Number(value)))}
                    </span>
                  </div>
                )}
              />
            }
          />
          {keys.map((k) => (
            <Bar
              key={k}
              dataKey={k}
              stackId="a"
              fill={`var(--color-${k})`}
              radius={k === "L" ? [4, 0, 0, 4] : [0, 4, 4, 0]}
            >
              <LabelList
                dataKey={k}
                // bar L bernilai negatif: posisi bawaan recharts salah, hitung ujung bar sendiri
                content={({ x, y, width, height, value }) => {
                  const v = Math.abs(Number(value))
                  if (!v) return null
                  const [bx, bw, by, bh] = [x, width, y, height].map(Number)
                  const left = Math.min(bx, bx + bw)
                  const right = Math.max(bx, bx + bw)
                  return (
                    <text
                      x={k === "L" ? left - 4 : right + 4}
                      y={by + bh / 2}
                      textAnchor={k === "L" ? "end" : "start"}
                      dominantBaseline="central"
                      fontSize={11}
                      className="fill-foreground"
                    >
                      {fmt(v)}
                    </text>
                  )
                }}
              />
            </Bar>
          ))}
        </BarChart>
      </ChartContainer>
    )
  }

  // L dan P tidak ditumpuk, jadi garis tren dihitung per jenis kelamin.
  const trendSeries = showTrend
    ? trendLines(
        data,
        keys.map((k) => ({ key: k, label: umurConfig[k].label })),
        keys
      )
    : []
  const labelFor = makeLabelResolver(data.length)
  const chartData = withTrend(data, trendSeries)
  const config: ChartConfig = { ...umurConfig, ...trendConfig(trendSeries) }

  return (
    <ChartContainer config={config} className={className}>
      <ComposedChart data={chartData} margin={{ top: 16, left: 4, right: 12 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="kelompok"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          fontSize={11}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={40}
          tickFormatter={(v: number) => fmt(v)}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        {keys.map((k) =>
          type === "line" ? (
            <Line
              key={k}
              dataKey={k}
              type="monotone"
              stroke={`var(--color-${k})`}
              strokeWidth={2}
              dot={{ r: 3 }}
            >
              <LabelList dataKey={k} content={labelFor(k)} />
            </Line>
          ) : (
            <Bar
              key={k}
              dataKey={k}
              fill={`var(--color-${k})`}
              radius={[4, 4, 0, 0]}
            >
              <LabelList
                dataKey={k}
                position="top"
                fontSize={10}
                className="fill-foreground"
                formatter={(v) => (Number(v) > 0 ? fmt(Number(v)) : "")}
              />
            </Bar>
          )
        )}
        {renderTrendLines(trendSeries)}
      </ComposedChart>
    </ChartContainer>
  )
}

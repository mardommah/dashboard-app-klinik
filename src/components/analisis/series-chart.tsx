import { pieCenter, pieLabel, pieLook } from "@/components/pie-parts"
import {
  Area,
  Bar,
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
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { fmt } from "@/components/analisis/format"
import type { ChartType } from "@/components/analisis/chart-controls"
import { PointValues } from "@/components/analisis/point-values"
import {
  trendLines,
  withTrend,
  trendConfig,
  renderTrendLines,
} from "@/components/analisis/trend-lines"

/** Satu diagram, beberapa bentuk: batang/area bertumpuk, garis per seri, atau donat (total per seri). */
export function SeriesChart({
  type,
  config,
  keys,
  data,
  className,
  showTotal,
  showYAxis,
  trend,
  trendFitCount,
  hideLegend,
}: {
  type: ChartType
  config: ChartConfig
  keys: string[]
  data: Record<string, string | number>[]
  className: string
  showTotal?: boolean // label total di atas batang
  showYAxis?: boolean
  trend?: boolean // tampilkan garis tren linear atas total semua seri
  trendFitCount?: number // jumlah titik awal yang dipakai menghitung tren (kolom berjalan dikecualikan)
  hideLegend?: boolean // legenda sudah digambar pemanggil
}) {
  if (type === "pie") {
    const totals = keys.map((k) => ({
      key: k,
      value: data.reduce((a, d) => a + Number(d[k] ?? 0), 0),
    }))
    const grand = totals.reduce((a, t) => a + t.value, 0)
    return (
      <ChartContainer config={config} className={className}>
        <PieChart>
          <ChartTooltip
            content={<ChartTooltipContent nameKey="key" hideLabel />}
          />
          <Pie
            data={totals}
            dataKey="value"
            nameKey="key"
            {...pieLook}
            label={pieLabel(grand, { showValue: true, minShare: 0.02 })}
          >
            {totals.map((t) => (
              <PieCell key={t.key} fill={`var(--color-${t.key})`} />
            ))}
            {pieCenter(grand, "total")}
          </Pie>
          {!hideLegend && (
            <ChartLegend content={<ChartLegendContent nameKey="key" />} />
          )}
        </PieChart>
      </ChartContainer>
    )
  }

  // Diagram bertumpuk (batang/area): satu tren atas total. Garis (tidak ditumpuk): tren per seri,
  // supaya garis tren sejajar dengan seri yang diwakilinya.
  const trendSeries = trend
    ? trendLines(
        data,
        type === "line"
          ? keys.map((k) => ({ key: k, label: config[k].label }))
          : [{ key: null, label: undefined }],
        keys,
        trendFitCount
      )
    : []
  const chartData = withTrend(data, trendSeries)
  const cartesianConfig: ChartConfig = {
    ...config,
    ...trendConfig(trendSeries),
  }

  const axes = (
    <>
      <CartesianGrid vertical={false} strokeDasharray="3 3" />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
      {showYAxis && (
        <YAxis
          tickLine={false}
          axisLine={false}
          width={40}
          tickFormatter={(v: number) => fmt(v)}
        />
      )}
      <ChartTooltip content={<ChartTooltipContent />} />
      {!hideLegend && <ChartLegend content={<ChartLegendContent />} />}
    </>
  )

  return (
    <ChartContainer config={cartesianConfig} className={className}>
      <ComposedChart
        data={chartData}
        margin={{
          top: showTotal && type === "bar" ? 20 : 12,
          left: showYAxis || type === "bar" ? 4 : 16, // ruang label sumbu X pertama
          right: type === "line" ? 32 : 12, // ruang angka titik terakhir
        }}
      >
        {axes}
        {keys.map((k, i) =>
          type === "line" ? (
            <Line
              key={k}
              dataKey={k}
              type="monotone"
              stroke={`var(--color-${k})`}
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          ) : type === "area" ? (
            <Area
              key={k}
              dataKey={k}
              type="monotone"
              stackId="a"
              stroke={`var(--color-${k})`}
              fill={`var(--color-${k})`}
              fillOpacity={0.35}
            />
          ) : (
            <Bar
              key={k}
              dataKey={k}
              stackId="a"
              fill={`var(--color-${k})`}
              radius={i === keys.length - 1 ? [4, 4, 0, 0] : 0}
            >
              {showTotal && i === keys.length - 1 && (
                <LabelList
                  dataKey="total"
                  position="top"
                  fontSize={11}
                  className="fill-foreground"
                  formatter={(v) => (Number(v) > 0 ? fmt(Number(v)) : "")}
                />
              )}
            </Bar>
          )
        )}
        {renderTrendLines(trendSeries)}
        <PointValues data={data} keys={keys} stacked={type !== "line"} />
      </ComposedChart>
    </ChartContainer>
  )
}

import { createContext, useContext, useRef, useState } from "react"
import {
  Area,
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
import {
  ChevronDown,
  Lightbulb,
  List,
  Maximize2,
  TrendingDown,
  TrendingUp,
  X,
  ChartArea,
  ChartBarStacked,
  ChartColumnStacked,
  ChartLine,
  ChartPie,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { KELOMPOK_UMUR, linearTrend, totalOf } from "@/lib/analisis"
import type {
  Cell,
  PivotLine,
  PivotTable,
  TopItem,
  UmurGenderRow,
} from "@/lib/analisis"
import { cn } from "@/lib/utils"

const fmt = (n: number) => Math.round(n).toLocaleString("id-ID")
const pct = (part: number, whole: number) =>
  whole === 0 ? 0 : (part / whole) * 100
const fmtPct = (n: number) =>
  `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`

const chartConfig: ChartConfig = {
  BPJS: { label: "BPJS", color: "var(--chart-bpjs)" },
  UMUM: { label: "Umum", color: "var(--chart-umum)" },
}

export function KpiTile({
  label,
  value,
  hint,
  change,
  accent,
}: {
  label: string
  value: string
  hint?: string
  change?: number | null
  accent?: string
}) {
  return (
    <Card size="sm" className="gap-1 px-4">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {accent && (
          <span
            className="size-2 rounded-full"
            style={{ background: accent }}
          />
        )}
        {label}
      </div>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {change != null && <ChangeBadge value={change} />}
        {hint}
      </div>
    </Card>
  )
}

export function ChangeBadge({ value }: { value: number }) {
  const up = value >= 0
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium tabular-nums",
        up
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-red-500/10 text-red-700 dark:text-red-400"
      )}
    >
      <Icon className="size-3" />
      {up ? "+" : ""}
      {fmtPct(value)}
    </span>
  )
}

export type ChartType = "bar" | "line" | "area" | "pie" | "pyramid"

const CHART_TYPES: Record<
  ChartType,
  { label: string; icon: typeof ChartLine }
> = {
  bar: { label: "Batang", icon: ChartColumnStacked },
  line: { label: "Garis", icon: ChartLine },
  area: { label: "Area", icon: ChartArea },
  pie: { label: "Donat (porsi total)", icon: ChartPie },
  pyramid: { label: "Piramida (L kiri, P kanan)", icon: ChartBarStacked },
}

/** Tombol ikon kecil di header kartu untuk ganti jenis diagram. */
function ChartTypeToggle({
  value,
  onChange,
  types,
}: {
  value: ChartType
  onChange: (t: ChartType) => void
  types: ChartType[]
}) {
  return (
    <div
      className="flex rounded-md border p-0.5"
      role="radiogroup"
      aria-label="Jenis diagram"
    >
      {types.map((t) => {
        const { label, icon: Icon } = CHART_TYPES[t]
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={value === t}
            aria-label={label}
            title={label}
            onClick={() => onChange(t)}
            className={cn(
              "rounded p-1 text-muted-foreground hover:text-foreground",
              value === t && "bg-muted text-foreground"
            )}
          >
            <Icon className="size-3.5" />
          </button>
        )
      })}
    </div>
  )
}

function TrendToggle({
  on,
  onChange,
  disabled,
}: {
  on: boolean
  onChange: (v: boolean) => void
  disabled: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      title={
        disabled
          ? "Garis tren tidak tersedia untuk diagram donat"
          : "Tampilkan garis tren"
      }
      className={cn(
        "flex h-7 items-center gap-1 rounded-md border px-2 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40",
        on && !disabled && "border-primary/40 bg-primary/10 text-foreground"
      )}
    >
      <TrendingUp className="size-3.5" />
      Garis tren
    </button>
  )
}

/** Satu diagram, beberapa bentuk: batang/area bertumpuk, garis per seri, atau donat (total per seri). */
function SeriesChart({
  type,
  config,
  keys,
  data,
  className,
  showTotal,
  showYAxis,
  trend,
  trendFitCount,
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
            innerRadius="50%"
            outerRadius="80%"
            paddingAngle={1}
            label={({ value }) =>
              grand ? fmtPct(pct(Number(value), grand)) : ""
            }
            labelLine={false}
          >
            {totals.map((t) => (
              <PieCell key={t.key} fill={`var(--color-${t.key})`} />
            ))}
          </Pie>
          <ChartLegend content={<ChartLegendContent nameKey="key" />} />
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

  const labelFor = makeLabelResolver(data.length)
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
      <ChartLegend content={<ChartLegendContent />} />
    </>
  )

  return (
    <ChartContainer config={cartesianConfig} className={className}>
      <ComposedChart
        data={chartData}
        margin={{
          top: showTotal && type === "bar" ? 20 : 12,
          left: 4,
          right: 12,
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
            >
              <LabelList dataKey={k} content={labelFor(k)} />
            </Line>
          ) : type === "area" ? (
            <Area
              key={k}
              dataKey={k}
              type="monotone"
              stackId="a"
              stroke={`var(--color-${k})`}
              fill={`var(--color-${k})`}
              fillOpacity={0.35}
            >
              <LabelList dataKey={k} content={labelFor(k)} />
            </Area>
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
      </ComposedChart>
    </ChartContainer>
  )
}

/** Tren BPJS/UMUM per kolom (bulan/kuartal/semester/tahun). */
export function TrendChart({
  title,
  columns,
  cells,
  insight,
  lastPartial = false,
}: {
  title: string
  columns: string[]
  cells: Cell[]
  insight?: string[]
  lastPartial?: boolean // kolom terakhir belum lengkap, tidak ikut hitung tren
}) {
  const [type, setType] = useState<ChartType>("bar")
  const [showTrend, setShowTrend] = useState(false)
  const data = columns.map((label, i) => ({
    label,
    ...cells[i],
    total: totalOf(cells[i]),
  }))
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex items-center gap-1.5">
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
          <ChartDialog
            title={title}
            render={(cls) => (
              <SeriesChart
                type={type}
                trend={showTrend}
                trendFitCount={
                  lastPartial ? columns.length - 1 : columns.length
                }
                config={chartConfig}
                keys={["BPJS", "UMUM"]}
                data={data}
                className={cls}
                showTotal
                showYAxis
              />
            )}
            footer={<InsightBox lines={insight} />}
          />
        </div>
      </CardHeader>
      <CardContent>
        <SeriesChart
          type={type}
          trend={showTrend}
          trendFitCount={lastPartial ? columns.length - 1 : columns.length}
          config={chartConfig}
          keys={["BPJS", "UMUM"]}
          data={data}
          className="aspect-auto h-72 w-full"
          showTotal
          showYAxis
        />
        <InsightBox lines={insight} className="mt-3" />
      </CardContent>
    </Card>
  )
}

function SplitBar({ total, max }: { total: Cell; max: number }) {
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        style={{
          width: `${pct(total.BPJS, max)}%`,
          background: "var(--chart-bpjs)",
        }}
      />
      <div
        style={{
          width: `${pct(total.UMUM, max)}%`,
          background: "var(--chart-umum)",
        }}
      />
    </div>
  )
}

function RankRow({
  line,
  grand,
  max,
  sub,
}: {
  line: PivotLine
  grand: number
  max: number
  sub?: boolean
}) {
  const t = totalOf(line.total)
  return (
    <div
      className="grid w-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)_5.5rem] items-center gap-3"
      title={`BPJS ${fmt(line.total.BPJS)} · Umum ${fmt(line.total.UMUM)}`}
    >
      <span
        className={cn(
          "truncate text-left",
          sub ? "text-muted-foreground" : "font-medium"
        )}
      >
        {line.label}
      </span>
      <SplitBar total={line.total} max={max} />
      <span className="text-right tabular-nums">
        <span className="font-semibold">{fmt(t)}</span>
        <span className="ml-1 text-xs text-muted-foreground">
          {fmtPct(pct(t, grand))}
        </span>
      </span>
    </div>
  )
}

/** Poli diurutkan dari kunjungan terbanyak; klik untuk lihat rincian per dokter. */
export function PoliRanking({
  table,
  className,
  insight,
}: {
  table: PivotTable
  className?: string
  insight?: string[]
}) {
  const [open, setOpen] = useState<string | null>(null)
  const grand = totalOf(table.grandTotal.total)
  const groups = [...table.groups].sort(
    (a, b) => totalOf(b.total) - totalOf(a.total)
  )
  const max = Math.max(1, ...groups.map((g) => totalOf(g.total)))

  return (
    <Card className={cn("min-h-0", className)}>
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-base">Kunjungan per Poli</CardTitle>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-(--chart-bpjs)" /> BPJS
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-(--chart-umum)" /> Umum
          </span>
        </div>
      </CardHeader>
      {insight && insight.length > 0 && (
        <InsightBox lines={insight} className="mx-4" />
      )}
      <CardContent className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {groups.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Belum ada data kunjungan untuk periode ini.
          </p>
        )}
        {groups.map((g) => {
          const isOpen = open === g.label
          const dokter = [...g.dokter].sort(
            (a, b) => totalOf(b.total) - totalOf(a.total)
          )
          const dokterMax = Math.max(1, ...dokter.map((d) => totalOf(d.total)))
          return (
            <div key={g.label} className="border-b last:border-b-0">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : g.label)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-1.5 rounded-md py-1.5 text-sm hover:bg-muted/40"
              >
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform",
                    !isOpen && "-rotate-90"
                  )}
                />
                <RankRow line={g} grand={grand} max={max} />
              </button>
              {isOpen && (
                <div className="mb-2 ml-5 flex flex-col gap-1.5 border-l pl-3 text-sm">
                  <p className="text-xs text-muted-foreground">
                    BPJS {fmt(g.total.BPJS)} · Umum {fmt(g.total.UMUM)}
                  </p>
                  {dokter.map((d) => (
                    <RankRow
                      key={d.label}
                      line={d}
                      grand={totalOf(g.total)}
                      max={dokterMax}
                      sub
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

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
}: {
  title: string
  columns: string[]
  series: Series[]
  items: TopItem[]
  insight?: string[]
  lastPartial?: boolean // kolom terakhir belum lengkap, tidak ikut hitung tren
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
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <div className="flex items-center gap-1.5">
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
          <ChartDialog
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
        <InsightBox lines={insight} />
      </CardContent>
    </Card>
  )
}

/** Daftar top-N (diagnosa/obat). Lebih dari satu kolom: angka per kolom muncul kecil di bawah nama. */
export function TopListCard({
  title,
  items,
  columns,
  unit,
  color,
  insight,
}: {
  title: string
  items: TopItem[]
  columns: string[]
  unit: string
  color: string
  insight?: string[]
}) {
  const top = items.slice(0, 10)
  const max = Math.max(1, ...top.map((i) => i.total))
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        {items.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Tidak ada data.
          </p>
        )}
        {top.map((it, rank) => (
          <div key={it.kode} className="flex flex-col gap-1 text-sm">
            <div className="flex items-baseline gap-2">
              <span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">
                {rank + 1}.
              </span>
              <span
                className="min-w-0 flex-1 truncate"
                title={`${it.kode} · ${it.nama}`}
              >
                {it.nama}
              </span>
              <span className="font-semibold tabular-nums">
                {fmt(it.total)}
              </span>
            </div>
            <div className="ml-7 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct(it.total, max)}%`, background: color }}
              />
            </div>
            {columns.length > 1 && columns.length <= 6 && (
              <div className="ml-7 flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
                {columns.map((c, i) => (
                  <span key={c}>
                    {c}: {fmt(it.counts[i])}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">Satuan: {unit}</p>
          {items.length > 0 && (
            <FullListDialog
              title={title}
              items={items}
              columns={columns}
              unit={unit}
            />
          )}
        </div>
        <InsightBox lines={insight} />
      </CardContent>
    </Card>
  )
}

/** Tombol + dialog berisi seluruh daftar (bukan hanya 10 teratas), dengan pencarian. */
function FullListDialog({
  title,
  items,
  columns,
  unit,
}: {
  title: string
  items: TopItem[]
  columns: string[]
  unit: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState("")
  const grand = items.reduce((a, i) => a + i.total, 0)
  const needle = q.trim().toLowerCase()
  const shown = items
    .map((it, i) => ({ it, rank: i + 1 }))
    .filter(
      ({ it }) =>
        !needle || `${it.kode} ${it.nama}`.toLowerCase().includes(needle)
    )
  const showColumns = columns.length > 1

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium hover:bg-muted"
      >
        <List className="size-3.5" />
        Lihat data lengkap ({fmt(items.length)})
      </button>
      <dialog
        ref={ref}
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto w-[min(64rem,95vw)] rounded-xl bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/40"
      >
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <div>
              <h2 className="font-semibold">
                {title.replace(/^Top 10 /, "")} · Data Lengkap
              </h2>
              <p className="text-xs text-muted-foreground">
                {fmt(items.length)} item · total {fmt(grand)} {unit}
              </p>
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Tutup"
              className="rounded-md p-1 hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="px-4 pt-3">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari kode atau nama..."
              className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>
          <div className="overflow-auto px-4 pb-4">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Kode</th>
                  <th className="py-2 pr-2">Nama</th>
                  {showColumns &&
                    columns.map((c) => (
                      <th
                        key={c}
                        className="py-2 pr-2 text-right whitespace-nowrap"
                      >
                        {c}
                      </th>
                    ))}
                  <th className="py-2 pr-2 text-right">Total</th>
                  <th className="py-2 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ it, rank }) => (
                  <tr key={it.kode} className="border-b last:border-b-0">
                    <td className="py-1.5 pr-2 text-muted-foreground tabular-nums">
                      {rank}
                    </td>
                    <td className="py-1.5 pr-2 whitespace-nowrap">{it.kode}</td>
                    <td className="py-1.5 pr-2">{it.nama}</td>
                    {showColumns &&
                      it.counts.map((n, i) => (
                        <td
                          key={columns[i]}
                          className="py-1.5 pr-2 text-right tabular-nums"
                        >
                          {fmt(n)}
                        </td>
                      ))}
                    <td className="py-1.5 pr-2 text-right font-semibold tabular-nums">
                      {fmt(it.total)}
                    </td>
                    <td className="py-1.5 text-right text-muted-foreground tabular-nums">
                      {fmtPct(pct(it.total, grand))}
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr>
                    <td
                      colSpan={columns.length + 5}
                      className="py-6 text-center text-muted-foreground"
                    >
                      Tidak ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </dialog>
    </>
  )
}

const umurConfig: ChartConfig = {
  L: { label: "Laki-laki", color: "var(--chart-gender-l)" },
  P: { label: "Perempuan", color: "var(--chart-gender-p)" },
}

/** Kunjungan per kelompok umur, dipisah laki-laki & perempuan. */
export function AgeGenderChart({
  rows,
  insight,
}: {
  rows: UmurGenderRow[]
  insight?: string[]
}) {
  const [type, setType] = useState<ChartType>("bar")
  const [showTrend, setShowTrend] = useState(false)
  const sum = (kelompok: string, jk: string) =>
    rows
      .filter((r) => r.kelompok === kelompok && r.jk === jk)
      .reduce((a, r) => a + r.jumlah, 0)
  const data = KELOMPOK_UMUR.map((k) => ({
    kelompok: k,
    L: sum(k, "L"),
    P: sum(k, "P"),
  }))
  const grand = data.reduce((a, d) => a + d.L + d.P, 0)
  const invalid = rows
    .filter((r) => r.kelompok === "Tidak valid")
    .reduce((a, r) => a + r.jumlah, 0)
  const top = data.reduce(
    (best, d) => (d.L + d.P > best.L + best.P ? d : best),
    data[0]
  )

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle className="text-base">
          Pasien per Kelompok Umur & Gender
        </CardTitle>
        <div className="flex items-center gap-1.5">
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
          <ChartDialog
            title="Pasien per Kelompok Umur & Gender"
            render={(cls) => (
              <AgeChart
                type={type}
                data={data}
                showTrend={showTrend && type !== "pie" && type !== "pyramid"}
                className={cls}
              />
            )}
            footer={<InsightBox lines={insight} />}
          />
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <AgeChart
          type={type}
          data={data}
          showTrend={showTrend && type !== "pie" && type !== "pyramid"}
        />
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

/** Kotak "Ringkasan" berisi brief otomatis di bawah diagram. */
/** Konteks filter (poli/dokter + periode) yang tampil di semua kotak ringkasan. */
export const InsightContext = createContext("")

export function InsightBox({
  lines,
  className,
}: {
  lines?: string[]
  className?: string
}) {
  const context = useContext(InsightContext)
  if (!lines || lines.length === 0) return null
  return (
    <div
      className={cn(
        "flex gap-2 rounded-lg bg-primary/5 p-3 text-xs leading-relaxed text-muted-foreground ring-1 ring-primary/10",
        className
      )}
    >
      <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
      <div>
        <span className="font-semibold text-foreground">
          Ringkasan{context && ` (${context})`}:{" "}
        </span>
        {lines.join(" ")}
      </div>
    </div>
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
  showTrend,
  className = "aspect-auto h-72 w-full",
}: {
  type: ChartType
  data: { kelompok: string; L: number; P: number }[]
  showTrend: boolean
  className?: string
}) {
  if (type === "pie") {
    const pieData = data.map((d, i) => ({
      key: `g${i}`,
      kelompok: d.kelompok,
      value: d.L + d.P,
    }))
    const grand = pieData.reduce((a, d) => a + d.value, 0)
    const config: ChartConfig = Object.fromEntries(
      pieData.map((d, i) => [
        d.key,
        { label: d.kelompok, color: AGE_COLORS[i % AGE_COLORS.length] },
      ])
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
            innerRadius="45%"
            outerRadius="75%"
            paddingAngle={1}
            label={({ value }) =>
              grand && Number(value) / grand >= 0.03
                ? fmtPct(pct(Number(value), grand))
                : ""
            }
            labelLine={false}
          >
            {pieData.map((d) => (
              <PieCell key={d.key} fill={`var(--color-${d.key})`} />
            ))}
          </Pie>
          <ChartLegend content={<ChartLegendContent nameKey="key" />} />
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
          <ChartLegend content={<ChartLegendContent />} />
          {(["L", "P"] as const).map((k) => (
            <Bar
              key={k}
              dataKey={k}
              stackId="a"
              fill={`var(--color-${k})`}
              radius={k === "L" ? [4, 0, 0, 4] : [0, 4, 4, 0]}
            >
              <LabelList
                dataKey={k}
                position={k === "L" ? "left" : "right"}
                fontSize={11}
                className="fill-foreground"
                formatter={(v) =>
                  Number(v) !== 0 ? fmt(Math.abs(Number(v))) : ""
                }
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
        [
          { key: "L", label: "Laki-laki" },
          { key: "P", label: "Perempuan" },
        ],
        ["L", "P"]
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
        <ChartLegend content={<ChartLegendContent />} />
        {(["L", "P"] as const).map((k) =>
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

/** Tombol perbesar + popup berisi diagram ukuran besar. `render` menerima class tinggi diagram. */
export function ChartDialog({
  title,
  render,
  footer,
}: {
  title: string
  render: (className: string) => React.ReactNode
  footer?: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Diagram baru dirender saat popup terbuka supaya ukurannya terbaca benar.
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true)
          ref.current?.showModal()
        }}
        aria-label="Perbesar diagram"
        title="Perbesar diagram"
        className="rounded-md border p-1 text-muted-foreground hover:text-foreground"
      >
        <Maximize2 className="size-3.5" />
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto w-[min(90rem,96vw)] rounded-xl bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="font-semibold">{title}</h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Tutup"
            className="rounded-md p-1 hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-col gap-3 p-4">
          {open && render("aspect-auto h-[70vh] w-full")}
          {open && footer}
        </div>
      </dialog>
    </>
  )
}

const LABEL_GAP = 12 // jarak vertikal minimal antar label (px)
const MAX_LABELED_POINTS = 16 // lebih dari ini, label ditampilkan berselang

/** Label nilai untuk garis/area yang saling menghindar: kalau label seri lain di titik yang sama
 * terlalu dekat, label digeser ke atas (atau ke bawah kalau mentok di atas). Dibuat ulang tiap render. */
function makeLabelResolver(pointCount: number) {
  const step = Math.ceil(pointCount / MAX_LABELED_POINTS)
  // index titik -> (seri -> posisi y label)
  const placed = new Map<number, Map<string, number>>()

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

      const atPoint = placed.get(index) ?? new Map<string, number>()
      placed.set(index, atPoint)
      const others = [...atPoint.entries()]
        .filter(([k]) => k !== seriesKey)
        .map(([, v]) => v)
      const clash = (cy: number) =>
        others.some((o) => Math.abs(o - cy) < LABEL_GAP)

      let labelY = y - 8
      for (let i = 0; i < others.length && clash(labelY); i++)
        labelY -= LABEL_GAP
      if (labelY < 10) {
        // Mentok di atas area diagram: taruh di bawah titik.
        labelY = y + 16
        for (let i = 0; i < others.length && clash(labelY); i++)
          labelY += LABEL_GAP
      }
      atPoint.set(seriesKey, labelY)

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
function trendLines(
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

function withTrend<T extends Record<string, unknown>>(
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

function trendConfig(series: TrendSeries[]): ChartConfig {
  return Object.fromEntries(
    series.map((t) => [t.dataKey, { label: t.label, color: t.color }])
  )
}

function renderTrendLines(series: TrendSeries[]) {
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

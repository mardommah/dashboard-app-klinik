import { useEffect, useState } from "react"
import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from "@tanstack/react-router"
import { AlertTriangle, ChevronDown, Download, LogOut } from "lucide-react"
import { getCurrentUser, logout } from "@/lib/auth"
import { getAnalisisOptions, getAnalisisRange } from "@/lib/analisis-data"
import {
  ANALISIS_START_DATE,
  fullColumnLabel,
  GRANULARITY_LABEL,
  formatTanggal,
  horizontalColumns,
  monthEnd,
  monthStart,
  pctChange,
  periodNames,
  pivotKunjungan,
  shiftYears,
  tahunList,
  toIsoDate,
  totalOf,
  vertikalRanges,
} from "@/lib/analisis"
import type {
  Cell,
  DateRange,
  Granularity,
  PivotLine,
  PivotTable,
} from "@/lib/analisis"
import {
  AgeGenderChart,
  InsightContext,
  KpiTile,
  PoliRanking,
  StackChart,
  TopListCard,
  TrendChart,
} from "@/components/analisis/analisis-widgets"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { downloadExcel, pivotToExcelHtml } from "@/lib/export-excel"
import { SearchSelect } from "@/components/analisis/search-select"
import {
  ageInsight,
  poliInsight,
  seriesInsight,
  topListInsight,
  trendInsight,
} from "@/lib/insight"
import { ThemeToggle } from "@/components/theme-toggle"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/analisis")({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: "/login" })
    return { user }
  },
  loader: () => getAnalisisOptions(),
  component: AnalisisPage,
  errorComponent: () => (
    <div className="mx-auto flex max-w-[1400px] flex-col items-center gap-2 p-10 text-center">
      <AlertTriangle className="size-8 text-destructive" />
      <p className="font-medium">Gagal mengambil data analisis.</p>
    </div>
  ),
})

type Mode = "horizontal" | "vertikal"

interface RangeInput {
  ranges: DateRange[]
  poli: string
  dokter: string
  extras: boolean
}

type RangeResult = Awaited<ReturnType<typeof getAnalisisRange>>
type ExtraData = NonNullable<RangeResult["extra"]>

const GENDER_SERIES = [
  { key: "L", label: "Laki-laki", color: "var(--chart-gender-l)" },
  { key: "P", label: "Perempuan", color: "var(--chart-gender-p)" },
]

const FARMASI_SERIES = [
  { key: "Poliklinik", label: "Poliklinik", color: "var(--chart-bpjs)" },
  { key: "IGD", label: "IGD", color: "var(--chart-umum)" },
  { key: "RInap", label: "R.Inap", color: "var(--chart-inhealth)" },
  { key: "Langsung", label: "Langsung", color: "var(--chart-asuransi-lain)" },
]

const GENDER_LABEL = Object.fromEntries(
  GENDER_SERIES.map((x) => [x.key, x.label])
)
const FARMASI_LABEL = Object.fromEntries(
  FARMASI_SERIES.map((x) => [x.key, x.label])
)

// Semua kontrol filter setinggi h-9 supaya sejajar dalam satu baris.
const selectClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm"

/** Ambil data server tiap kali input berubah; hasil lama dibuang kalau input sudah ganti. */
type ViewMeta = Omit<ContentProps, "table" | "extra" | "previousTotal">

/** Ambil data utama + pembanding sekaligus. Selama filter baru dimuat, tampilan lama tetap
 * ditampilkan (redup) supaya transisi halus, lalu diganti utuh begitu data baru siap. */
function useAnalisisView(
  input: RangeInput,
  compareInput: RangeInput | null,
  meta: ViewMeta
) {
  const key = JSON.stringify([input, compareInput])
  const [view, setView] = useState<{ key: string; props: ContentProps } | null>(
    null
  )
  const [errorKey, setErrorKey] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    Promise.all([
      getAnalisisRange({ data: input }),
      compareInput ? getAnalisisRange({ data: compareInput }) : null,
    ])
      .then(([main, compare]) => {
        if (!active) return
        const n = meta.columns.length
        setView({
          key,
          props: {
            ...meta,
            table: pivotKunjungan(main.kunjungan, n),
            extra: main.extra,
            previousTotal: compare
              ? pivotKunjungan(compare.kunjungan, n).grandTotal.total
              : null,
          },
        })
      })
      .catch(() => active && setErrorKey(key))
    return () => {
      active = false
    }
  }, [key]) // key mewakili input; meta diturunkan dari state yang sama
  return {
    view: view?.props ?? null,
    viewKey: view?.key ?? "",
    loading: view?.key !== key && errorKey !== key,
    error: errorKey === key,
  }
}

function Skeleton({
  className,
  style,
}: {
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <div
      className={cn("skeleton-shimmer rounded-md", className)}
      style={style}
    />
  )
}

function SkeletonCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-xl p-4 ring-1 ring-foreground/10",
        className
      )}
    >
      {children}
    </div>
  )
}

const BAR_HEIGHTS = [70, 55, 48, 62, 58, 85, 80, 56, 64, 68, 63, 30]

/** Kerangka halaman (bentuk mengikuti kartu asli) selama data pertama dimuat. */
function AnalisisSkeleton({ error }: { error: boolean }) {
  return (
    <div
      className="relative flex flex-col gap-4"
      aria-busy={!error}
      aria-live="polite"
    >
      {error && (
        <p
          role="alert"
          className="absolute inset-x-0 top-10 z-10 mx-auto w-fit rounded-full bg-card px-3 py-1.5 text-sm text-destructive shadow-md ring-1 ring-foreground/10"
        >
          Gagal memuat data. Ubah filter untuk mencoba lagi.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonCard key={i} className="gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-32" />
          </SkeletonCard>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="flex flex-col gap-4 xl:col-span-3">
          <SkeletonCard>
            <Skeleton className="h-4 w-56" />
            <div className="flex h-64 items-end gap-3">
              {BAR_HEIGHTS.map((h, i) => (
                <Skeleton
                  key={i}
                  className="flex-1 rounded-b-none"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </SkeletonCard>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1].map((i) => (
              <SkeletonCard key={i}>
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-40 w-full" />
              </SkeletonCard>
            ))}
          </div>
        </div>
        <SkeletonCard className="xl:col-span-2">
          <Skeleton className="h-4 w-36" />
          {Array.from({ length: 12 }, (_, i) => (
            <div
              key={i}
              className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_4rem] items-center gap-3"
            >
              <Skeleton className="h-3.5" />
              <Skeleton
                className="h-2 rounded-full"
                style={{ width: `${95 - i * 7}%` }}
              />
              <Skeleton className="h-3.5" />
            </div>
          ))}
        </SkeletonCard>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i}>
            <Skeleton className="h-4 w-48" />
            {Array.from({ length: 6 }, (_, j) => (
              <div key={j} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton
                  className="h-1.5 rounded-full"
                  style={{ width: `${90 - j * 12}%` }}
                />
              </div>
            ))}
          </SkeletonCard>
        ))}
      </div>
    </div>
  )
}

function Field({
  label,
  children,
  className,
  asDiv,
}: {
  label: string
  children: React.ReactNode
  className?: string
  asDiv?: boolean // pakai <div> kalau isinya punya tombol/input sendiri
}) {
  const Tag = asDiv ? "div" : "label"
  return (
    <Tag
      className={cn(
        "flex flex-col gap-1 text-xs font-medium text-muted-foreground",
        className
      )}
    >
      {label}
      {children}
    </Tag>
  )
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="flex h-9 overflow-hidden rounded-md border" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "px-3 text-sm",
            value === o.value && "bg-primary text-primary-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function AnalisisPage() {
  const options = Route.useLoaderData()
  const { user } = Route.useRouteContext()
  const router = useRouter()
  const now = new Date()
  const curYear = now.getFullYear()
  const curMonth = now.getMonth() + 1
  const todayIso = toIsoDate(now)
  const years = tahunList(curYear)

  const [mode, setMode] = useState<Mode>("horizontal")
  const [granularity, setGranularity] = useState<Granularity>("bulan")
  const [from, setFrom] = useState(monthStart(curYear, 1))
  const [to, setTo] = useState(todayIso)
  const [rangeUnit, setRangeUnit] = useState<"tanggal" | "bulan" | "tahun">(
    "bulan"
  )
  const [periode, setPeriode] = useState(curMonth - 1) // index dalam setahun, ikut granularity
  const [poli, setPoli] = useState("")
  const [dokter, setDokter] = useState("")

  const poliOptions = [...new Set(options.map((o) => o.nm_poli))]
  const dokterOptions = [
    ...new Set(
      options.filter((o) => !poli || o.nm_poli === poli).map((o) => o.nm_dokter)
    ),
  ].sort()

  function changeGranularity(g: Granularity) {
    setGranularity(g)
    setPeriode(0)
  }

  const presets: { label: string; range: DateRange }[] = [
    { label: "Bulan ini", range: [monthStart(curYear, curMonth), todayIso] },
    {
      label: "3 bln terakhir",
      range: [toIsoDate(new Date(curYear, curMonth - 3, 1)), todayIso],
    },
    {
      label: "6 bln terakhir",
      range: [toIsoDate(new Date(curYear, curMonth - 6, 1)), todayIso],
    },
    ...years.map((y): { label: string; range: DateRange } => ({
      label: String(y),
      range: [monthStart(y, 1), y === curYear ? todayIso : monthEnd(y, 12)],
    })),
  ]

  // Rentang selalu from <= to walau input diisi terbalik.
  const [start, end] = [from, to].sort()
  const isHorizontal = mode === "horizontal"
  const { columns, ranges } = isHorizontal
    ? horizontalColumns(start, end, granularity)
    : {
        columns: years.map(String),
        ranges: vertikalRanges(granularity, periode, years),
      }
  // Pembanding horizontal: rentang yang sama mundur 1 tahun (hanya kalau masih dalam data).
  const compareRanges = isHorizontal ? shiftYears(ranges, -1) : null
  const canCompare =
    !!compareRanges && compareRanges[0][0] >= ANALISIS_START_DATE

  const { view, viewKey, loading, error } = useAnalisisView(
    { ranges, poli, dokter, extras: true },
    canCompare ? { ranges: compareRanges, poli, dokter, extras: false } : null,
    {
      mode,
      lastPartial: ranges[ranges.length - 1][1] >= todayIso,
      columns,
      periodLabel: isHorizontal
        ? `${formatTanggal(start)} s.d. ${formatTanggal(end)}`
        : `${periodNames(granularity)[periode]} ${years[years.length - 1]}`,
      scope: [poli, dokter].filter(Boolean).join(" · ") || "Semua poli",
      chartTitle: isHorizontal
        ? `Tren Kunjungan ${GRANULARITY_LABEL[granularity]}, ${formatTanggal(start)} s.d. ${formatTanggal(end)}`
        : `${periodNames(granularity)[periode]}, ${years[0]} s.d. ${years[years.length - 1]}`,
      compareLabel: isHorizontal
        ? "vs periode sama tahun lalu"
        : `vs ${years[years.length - 2] ?? ""}`,
    }
  )

  async function onLogout() {
    await logout()
    await router.invalidate()
    await router.navigate({ to: "/" })
  }

  const presetActive = (r: DateRange) => r[0] === start && r[1] === end

  return (
    <div className="flex w-full flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-primary to-primary/70 px-6 py-4 text-primary-foreground">
        <div className="text-lg font-semibold">Analisis Kunjungan Klinik</div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/" className="underline-offset-4 hover:underline">
            Dashboard
          </Link>
          <span className="opacity-90">{user}</span>
          <ThemeToggle />
          <button
            onClick={onLogout}
            className="flex items-center gap-1 hover:underline"
          >
            <LogOut className="size-4" />
            Keluar
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <Field label="Analisis">
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: "horizontal", label: "Horizontal" },
                { value: "vertikal", label: "Vertikal" },
              ]}
            />
          </Field>
          <Field label="Per">
            <Segmented
              value={granularity}
              onChange={changeGranularity}
              options={(Object.keys(GRANULARITY_LABEL) as Granularity[]).map(
                (g) => ({
                  value: g,
                  label: GRANULARITY_LABEL[g],
                })
              )}
            />
          </Field>
          {isHorizontal ? (
            <Field label="Rentang" asDiv>
              <div className="flex items-center gap-2">
                <Segmented
                  value={rangeUnit}
                  onChange={setRangeUnit}
                  options={[
                    { value: "tanggal", label: "Tanggal" },
                    { value: "bulan", label: "Bulan" },
                    { value: "tahun", label: "Tahun" },
                  ]}
                />
                {rangeUnit === "tanggal" ? (
                  <>
                    <input
                      type="date"
                      aria-label="Dari tanggal"
                      className={selectClass}
                      min={ANALISIS_START_DATE}
                      max={todayIso}
                      value={from}
                      onChange={(e) =>
                        e.target.value && setFrom(e.target.value)
                      }
                    />
                    <span className="text-muted-foreground">s.d.</span>
                    <input
                      type="date"
                      aria-label="Sampai tanggal"
                      className={selectClass}
                      min={ANALISIS_START_DATE}
                      max={todayIso}
                      value={to}
                      onChange={(e) => e.target.value && setTo(e.target.value)}
                    />
                  </>
                ) : rangeUnit === "bulan" ? (
                  <>
                    <input
                      type="month"
                      aria-label="Dari bulan"
                      className={selectClass}
                      min={ANALISIS_START_DATE.slice(0, 7)}
                      max={todayIso.slice(0, 7)}
                      value={from.slice(0, 7)}
                      onChange={(e) =>
                        e.target.value && setFrom(`${e.target.value}-01`)
                      }
                    />
                    <span className="text-muted-foreground">s.d.</span>
                    <input
                      type="month"
                      aria-label="Sampai bulan"
                      className={selectClass}
                      min={ANALISIS_START_DATE.slice(0, 7)}
                      max={todayIso.slice(0, 7)}
                      value={to.slice(0, 7)}
                      onChange={(e) => {
                        if (!e.target.value) return
                        const [y, m] = e.target.value.split("-").map(Number)
                        const last = monthEnd(y, m)
                        setTo(last > todayIso ? todayIso : last) // bulan berjalan: sampai hari ini
                      }}
                    />
                  </>
                ) : (
                  <>
                    <select
                      aria-label="Dari tahun"
                      className={selectClass}
                      value={from.slice(0, 4)}
                      onChange={(e) => setFrom(`${e.target.value}-01-01`)}
                    >
                      {years.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                    <span className="text-muted-foreground">s.d.</span>
                    <select
                      aria-label="Sampai tahun"
                      className={selectClass}
                      value={to.slice(0, 4)}
                      onChange={(e) => {
                        const y = Number(e.target.value)
                        setTo(y === curYear ? todayIso : monthEnd(y, 12)) // tahun berjalan: sampai hari ini
                      }}
                    >
                      {years.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </>
                )}
              </div>
            </Field>
          ) : (
            <Field label="Periode">
              <select
                className={selectClass}
                value={periode}
                onChange={(e) => setPeriode(Number(e.target.value))}
              >
                {periodNames(granularity).map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Poli" className="min-w-48 flex-1" asDiv>
            <SearchSelect
              ariaLabel="Filter poli"
              value={poli}
              options={poliOptions}
              allLabel="Semua poli"
              placeholder="Cari poli..."
              onChange={(v) => {
                setPoli(v)
                setDokter("")
              }}
            />
          </Field>
          <Field label="Dokter" className="min-w-48 flex-1" asDiv>
            <SearchSelect
              ariaLabel="Filter dokter"
              value={dokter}
              options={dokterOptions}
              allLabel="Semua dokter"
              placeholder="Cari dokter..."
              onChange={setDokter}
            />
          </Field>
        </div>
        {isHorizontal && (
          <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              Pilih cepat:
            </span>
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setFrom(p.range[0])
                  setTo(p.range[1])
                }}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs hover:bg-muted",
                  presetActive(p.range) &&
                    "border-primary bg-primary text-primary-foreground hover:bg-primary"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {view && !loading && !error ? (
        // key baru tiap data baru supaya animasi fade-in berjalan lagi
        <div
          key={viewKey}
          className="flex animate-in flex-col gap-4 duration-500 fade-in"
        >
          <AnalisisContent {...view} />
        </div>
      ) : (
        <AnalisisSkeleton error={error} />
      )}
    </div>
  )
}

interface ContentProps {
  mode: Mode
  lastPartial: boolean // kolom terakhir = periode berjalan (belum lengkap)
  columns: string[]
  table: PivotTable
  extra: ExtraData | null
  previousTotal: Cell | null
  periodLabel: string
  scope: string
  chartTitle: string
  compareLabel: string
}

function AnalisisContent({
  mode,
  lastPartial,
  columns,
  table,
  extra,
  previousTotal,
  periodLabel,
  scope,
  chartTitle,
  compareLabel,
}: ContentProps) {
  // Horizontal: total rentang vs rentang tahun lalu. Vertikal: tahun terakhir vs tahun sebelumnya.
  const cells = table.grandTotal.cells
  const current =
    mode === "horizontal" ? table.grandTotal.total : cells[cells.length - 1]
  const previous =
    mode === "horizontal" ? previousTotal : (cells.at(-2) ?? null)
  const change = (k: (c: Cell) => number) =>
    previous ? pctChange(k(current), k(previous)) : null
  const currentTotal = totalOf(current)
  const share = (n: number) =>
    `${(currentTotal ? (n / currentTotal) * 100 : 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dari total`
  const peakIndex = cells.reduce(
    (best, c, i, all) => (totalOf(c) > totalOf(all[best]) ? i : best),
    0
  )
  const peakTotal = cells.length ? totalOf(cells[peakIndex]) : 0

  const insightContext = `${scope} · ${periodLabel}`
  return (
    <InsightContext.Provider value={insightContext}>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiTile
          label={`Total Kunjungan · ${scope}`}
          value={currentTotal.toLocaleString("id-ID")}
          change={change(totalOf)}
          hint={previous ? `${periodLabel}, ${compareLabel}` : periodLabel}
        />
        <KpiTile
          label="BPJS"
          accent="var(--chart-bpjs)"
          value={current.BPJS.toLocaleString("id-ID")}
          change={change((c) => c.BPJS)}
          hint={share(current.BPJS)}
        />
        <KpiTile
          label="Umum"
          accent="var(--chart-umum)"
          value={current.UMUM.toLocaleString("id-ID")}
          change={change((c) => c.UMUM)}
          hint={share(current.UMUM)}
        />
        <KpiTile
          label="Periode Tertinggi"
          value={peakTotal > 0 ? fullColumnLabel(columns[peakIndex]) : "-"}
          hint={
            peakTotal > 0
              ? `${peakTotal.toLocaleString("id-ID")} kunjungan`
              : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="flex flex-col gap-4 xl:col-span-3">
          <TrendChart
            lastPartial={lastPartial}
            title={chartTitle}
            columns={columns}
            cells={cells}
            insight={trendInsight(columns, cells, lastPartial)}
          />
          {extra && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <StackChart
                lastPartial={lastPartial}
                title="Kunjungan per Gender"
                columns={columns}
                series={GENDER_SERIES}
                items={extra.gender}
                insight={seriesInsight(extra.gender, GENDER_LABEL, "kunjungan")}
              />
              <StackChart
                lastPartial={lastPartial}
                title="Farmasi per Kategori (item obat)"
                columns={columns}
                series={FARMASI_SERIES}
                items={extra.farmasi}
                insight={seriesInsight(
                  extra.farmasi,
                  FARMASI_LABEL,
                  "item obat"
                )}
              />
            </div>
          )}
        </div>
        {/* Tinggi kolom kanan dikunci = kolom kiri (xl), daftar poli di-scroll di dalam kartu. */}
        <div className="relative min-h-96 xl:col-span-2">
          <PoliRanking
            table={table}
            insight={poliInsight(table)}
            className="max-h-[36rem] xl:absolute xl:inset-0 xl:max-h-none"
          />
        </div>
      </div>

      {extra && (
        <>
          <AgeGenderChart
            rows={extra.umurGender}
            insight={ageInsight(extra.umurGender)}
          />
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
            <TopListCard
              title="Top 10 Diagnosa Rawat Jalan"
              items={extra.diagnosaRajal}
              insight={topListInsight(extra.diagnosaRajal, "pasien")}
              columns={columns}
              unit="pasien (diagnosa utama)"
              color="var(--chart-bpjs)"
            />
            <TopListCard
              title="Top 10 Diagnosa Rawat Inap"
              items={extra.diagnosaRanap}
              insight={topListInsight(extra.diagnosaRanap, "pasien")}
              columns={columns}
              unit="pasien (diagnosa utama)"
              color="var(--chart-inhealth)"
            />
            <TopListCard
              title="Top 10 Obat Keluar"
              items={extra.obat}
              insight={topListInsight(extra.obat, "item")}
              columns={columns}
              unit="item obat (resep + jual bebas)"
              color="var(--chart-umum)"
            />
          </div>
        </>
      )}

      <details className="group rounded-xl ring-1 ring-foreground/10">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-medium">
          <ChevronDown className="size-4 -rotate-90 transition-transform group-open:rotate-0" />
          Tabel lengkap (format Excel)
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault() // jangan ikut buka/tutup <details>
              const title = `ANALISIS ${mode.toUpperCase()} KUNJUNGAN KLINIK UTAMA SYAMSINAR MAROS`
              const html = pivotToExcelHtml(
                table,
                columns.map((c) => c.toUpperCase()),
                title,
                `${periodLabel} · ${scope}`
              )
              const slug = `${mode}-${periodLabel}-${scope}`.replace(
                /[^\w-]+/g,
                "_"
              )
              downloadExcel(html, `analisis-kunjungan-${slug}.xls`)
            }}
            className="ml-auto flex h-8 items-center gap-1.5 rounded-md border bg-background px-3 text-xs font-medium hover:bg-muted"
          >
            <Download className="size-3.5" />
            Unduh Excel
          </button>
        </summary>
        <div className="px-4 pb-4">
          <PivotView
            table={table}
            columns={columns.map((c) => c.toUpperCase())}
          />
        </div>
      </details>
    </InsightContext.Provider>
  )
}

function PivotView({
  table,
  columns,
}: {
  table: PivotTable
  columns: string[]
}) {
  if (table.groups.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada data kunjungan untuk periode ini.
      </p>
    )
  }
  const allColumns = [...columns, "TOTAL"]
  return (
    <Table className="text-xs">
      <TableHeader>
        <TableRow>
          <TableHead rowSpan={2} className="sticky left-0 bg-card">
            NAMA POLI
          </TableHead>
          {allColumns.map((c) => (
            <TableHead key={c} colSpan={2} className="border-l text-center">
              {c}
            </TableHead>
          ))}
          <TableHead rowSpan={2} className="border-l text-right">
            TOTAL SELURUHNYA
          </TableHead>
        </TableRow>
        <TableRow>
          {allColumns.flatMap((c) => [
            <TableHead key={`${c}-b`} className="border-l text-right">
              BPJS
            </TableHead>,
            <TableHead key={`${c}-u`} className="text-right">
              UMUM
            </TableHead>,
          ])}
        </TableRow>
      </TableHeader>
      <TableBody>
        {table.groups.flatMap((g) => [
          <PivotRow
            key={g.label}
            line={g}
            className="bg-muted/50 font-semibold"
          />,
          ...g.dokter.map((d) => (
            <PivotRow key={`${g.label}/${d.label}`} line={d} indent />
          )),
        ])}
      </TableBody>
      <TableFooter>
        <PivotRow line={table.grandTotal} className="font-semibold" />
      </TableFooter>
    </Table>
  )
}

function PivotRow({
  line,
  indent,
  className,
}: {
  line: PivotLine
  indent?: boolean
  className?: string
}) {
  return (
    <TableRow className={className}>
      <TableCell
        className={cn(
          "sticky left-0 bg-inherit",
          indent && "pl-6 text-muted-foreground"
        )}
      >
        {line.label}
      </TableCell>
      {[...line.cells, line.total].flatMap((c, i) => [
        <TableCell key={`${i}-b`} className="border-l text-right tabular-nums">
          {c.BPJS}
        </TableCell>,
        <TableCell key={`${i}-u`} className="text-right tabular-nums">
          {c.UMUM}
        </TableCell>,
      ])}
      <TableCell className="border-l text-right font-semibold tabular-nums">
        {line.total.BPJS + line.total.UMUM}
      </TableCell>
    </TableRow>
  )
}

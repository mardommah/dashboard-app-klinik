import { useState } from "react"
import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from "@tanstack/react-router"
import { AlertTriangle, LayoutDashboard, LogOut, UserRound } from "lucide-react"
import { getCurrentUser, logout } from "@/lib/auth"
import { getAnalisisOptions } from "@/lib/analisis-data"
import {
  ANALISIS_START_DATE,
  GRANULARITY_LABEL,
  formatTanggal,
  horizontalColumns,
  monthEnd,
  monthStart,
  periodNames,
  shiftYears,
  tahunList,
  toIsoDate,
  vertikalRanges,
} from "@/lib/analisis"
import type { DateRange, Granularity } from "@/lib/analisis"
import { SearchSelect } from "@/components/analisis/search-select"
import { ThemeToggle } from "@/components/theme-toggle"
import { cn } from "@/lib/utils"
import type { Mode } from "@/components/analisis/analisis-content"
import {
  selectClass,
  Field,
  Segmented,
} from "@/components/analisis/form-controls"
import { useAnalisisView } from "@/components/analisis/use-analisis-view"
import { AnalisisSkeleton } from "@/components/analisis/analisis-skeleton"
import { AnalisisContent } from "@/components/analisis/analisis-content"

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
  const [bayar, setBayar] = useState("")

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
    { ranges, poli, dokter, bayar, extras: true },
    canCompare ? { ranges: compareRanges, poli, dokter, bayar, extras: false } : null,
    {
      mode,
      lastPartial: ranges[ranges.length - 1][1] >= todayIso,
      columns,
      periodLabel: isHorizontal
        ? `${formatTanggal(start)} s.d. ${formatTanggal(end)}`
        : `${periodNames(granularity)[periode]} ${years[years.length - 1]}`,
      scope: [poli, dokter, bayar && (bayar === "BPJS" ? "BPJS" : "Umum")].filter(Boolean).join(" · ") || "Semua poli",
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
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-md bg-white/15 px-3 py-1.5 font-medium ring-1 ring-white/25 transition-colors hover:bg-white/25"
          >
            <LayoutDashboard className="size-4" />
            Dashboard
          </Link>
          <span className="flex items-center gap-1.5 px-2 opacity-90">
            <UserRound className="size-4" />
            {user}
          </span>
          <ThemeToggle className="ring-1 ring-white/25" />
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 rounded-md bg-white/15 px-3 py-1.5 font-medium ring-1 ring-white/25 transition-colors hover:bg-white/25"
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
            <Field label="Rentang" className="order-last" asDiv>
              <div className="flex flex-wrap items-center gap-2">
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
          {/* poli & dokter mengisi sisa baris pertama; rentang + pilih cepat turun ke baris kedua */}
          <div className="grid w-full grid-cols-1 gap-x-4 gap-y-3 sm:w-auto sm:min-w-[28rem] sm:flex-1 sm:grid-cols-[1fr_1fr_auto]">
            <Field label="Poli" asDiv>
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
            <Field label="Dokter" asDiv>
              <SearchSelect
                ariaLabel="Filter dokter"
                value={dokter}
                options={dokterOptions}
                allLabel="Semua dokter"
                placeholder="Cari dokter..."
                onChange={setDokter}
              />
            </Field>
            <Field label="Cara Bayar">
              <select
                className={selectClass}
                value={bayar}
                onChange={(e) => setBayar(e.target.value)}
              >
                <option value="">BPJS &amp; Umum</option>
                <option value="BPJS">BPJS</option>
                <option value="UMUM">Umum</option>
              </select>
            </Field>
          </div>
          {isHorizontal && (
            <div className="order-last flex min-h-9 flex-wrap items-center gap-1.5 sm:border-l sm:pl-4">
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

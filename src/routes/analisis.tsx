import { useState } from "react"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { AlertTriangle } from "lucide-react"
import { getCurrentUser } from "@/lib/auth"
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
import { AppShell, PageHeader } from "@/components/app-shell"
import { cn } from "@/lib/utils"
import {
  selectClass,
  Field,
  ModeSwitch,
  Segmented,
} from "@/components/analisis/form-controls"
import { ExportButtons } from "@/components/analisis/export-buttons"
import { buildReport } from "@/lib/report"
import { useAnalisisView } from "@/components/analisis/use-analisis-view"
import { AnalisisSkeleton } from "@/components/analisis/analisis-skeleton"
import { AnalisisContent, TOPIK } from "@/components/analisis/analisis-content"
import type { Mode, Topik } from "@/components/analisis/analisis-content"

export const Route = createFileRoute("/analisis")({
  validateSearch: (search: Record<string, unknown>): { topik?: Topik } =>
    typeof search.topik === "string" && search.topik in TOPIK
      ? { topik: search.topik as Topik }
      : {},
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
  const topik = Route.useSearch().topik ?? "kunjungan"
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

  const scopeLabel =
    [poli, dokter, bayar && (bayar === "BPJS" ? "BPJS" : "Umum")]
      .filter(Boolean)
      .join(" · ") || "Semua poli"

  const { view, viewKey, loading, error } = useAnalisisView(
    { ranges, poli, dokter, bayar, extras: true },
    canCompare
      ? { ranges: compareRanges, poli, dokter, bayar, extras: false }
      : null,
    {
      mode,
      lastPartial: ranges[ranges.length - 1][1] >= todayIso,
      columns,
      periodLabel: isHorizontal
        ? `${formatTanggal(start)} s.d. ${formatTanggal(end)}`
        : `${periodNames(granularity)[periode]} ${years[years.length - 1]}`,
      scope: scopeLabel,
      chartTitle: isHorizontal
        ? `Tren Kunjungan ${GRANULARITY_LABEL[granularity]}, ${formatTanggal(start)} s.d. ${formatTanggal(end)}`
        : `${periodNames(granularity)[periode]}, ${years[0]} s.d. ${years[years.length - 1]}`,
      compareLabel: isHorizontal
        ? "vs periode sama tahun lalu"
        : `vs ${years[years.length - 2] ?? ""}`,
    }
  )

  const title = `Analisis ${TOPIK[topik]}`
  const subtitle = `${scopeLabel} · ${isHorizontal ? `${formatTanggal(start)} s.d. ${formatTanggal(end)}` : `${periodNames(granularity)[periode]}, ${years[0]} s.d. ${years[years.length - 1]}`}`
  const readyView = !loading && !error ? view : null

  const presetActive = (r: DateRange) => r[0] === start && r[1] === end

  return (
    <AppShell user={user}>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <ExportButtons
            getReport={
              readyView &&
              (() => buildReport({ ...readyView, topik }, title, subtitle))
            }
          />
        }
      />

      <div className="rounded-lg border bg-card">
        <div className="flex flex-col gap-4 p-5">
          <ModeSwitch value={mode} onChange={setMode} />
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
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
                        onChange={(e) =>
                          e.target.value && setTo(e.target.value)
                        }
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
          </div>
          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-[1fr_1fr_12rem]">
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
        </div>
        <div className="flex flex-wrap items-center gap-1.5 rounded-b-lg border-t bg-muted/60 px-5 py-3">
          {isHorizontal ? (
            <>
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
                    "rounded-full border bg-card px-3 py-1 text-xs font-medium hover:bg-muted",
                    presetActive(p.range) &&
                      "border-primary bg-primary text-primary-foreground hover:bg-primary"
                  )}
                >
                  {p.label}
                </button>
              ))}
              {canCompare && (
                <span className="ml-auto text-xs text-muted-foreground">
                  Dibanding: periode sama tahun lalu
                </span>
              )}
            </>
          ) : (
            <>
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Membandingkan:
              </span>
              {years.map((y) => (
                <span
                  key={y}
                  className="rounded-full border bg-card px-3 py-1 text-xs font-medium"
                >
                  {periodNames(granularity)[periode]} {y}
                </span>
              ))}
              {years.length > 1 && (
                <span className="ml-auto text-xs text-muted-foreground">
                  KPI: {periodNames(granularity)[periode]}{" "}
                  {years[years.length - 1]} vs{" "}
                  {periodNames(granularity)[periode]} {years[years.length - 2]}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {readyView ? (
        // key baru tiap data baru supaya animasi fade-in berjalan lagi
        <div
          key={viewKey}
          className="flex animate-in flex-col gap-4 duration-500 fade-in"
        >
          <AnalisisContent {...readyView} topik={topik} />
        </div>
      ) : (
        <AnalisisSkeleton error={error} />
      )}
    </AppShell>
  )
}

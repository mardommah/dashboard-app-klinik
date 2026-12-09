import { useEffect, useRef, useState } from "react"
import { ChartColumn, ChevronDown, Download, List } from "lucide-react"
import type { getAnalisisRange } from "@/lib/analisis-data"
import { fullColumnLabel, pctChange, totalOf } from "@/lib/analisis"
import type { Cell, PivotLine, PivotTable } from "@/lib/analisis"
import { AgeGenderChart } from "@/components/analisis/age-gender-chart"
import {
  AnalysisSummary,
  InsightContext,
} from "@/components/analisis/insight-box"
import { KpiStrip, KpiTile } from "@/components/analisis/kpi-tile"
import { PoliRanking } from "@/components/analisis/poli-ranking"
import { StackChart } from "@/components/analisis/stack-chart"
import { KecamatanMap } from "@/components/analisis/kecamatan-map"
import {
  FullListDialog,
  TopListCard,
} from "@/components/analisis/top-list-card"
import type { TopItem } from "@/lib/analisis"
import { TrendChart } from "@/components/analisis/trend-chart"
import { PoliKecamatanChart } from "@/components/analisis/poli-kecamatan-chart"
import {
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { downloadExcel, pivotToExcelHtml } from "@/lib/export-excel"
import {
  ageInsight,
  changeInsight,
  poliInsight,
  seriesInsight,
  topListInsight,
  trendInsight,
  pivotSummary,
} from "@/lib/insight"
import { cn } from "@/lib/utils"

export type Mode = "horizontal" | "vertikal"

export const TOPIK = {
  kunjungan: "Kunjungan",
  demografi: "Demografi",
  wilayah: "Wilayah",
  bpjs: "BPJS & Rujukan",
  farmasi: "Farmasi",
} as const
export type Topik = keyof typeof TOPIK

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

export interface ContentProps {
  mode: Mode
  lastPartial: boolean // kolom terakhir = periode berjalan (belum lengkap)
  columns: string[]
  table: PivotTable
  ranapTable: PivotTable
  extra: ExtraData | null
  previousTotal: Cell | null
  previousRanapTotal: Cell | null
  periodLabel: string
  scope: string
  chartTitle: string
  compareLabel: string
  topik: Topik
}

export function AnalisisContent({
  mode,
  lastPartial,
  columns,
  table,
  ranapTable,
  extra,
  previousTotal,
  previousRanapTotal,
  periodLabel,
  scope,
  chartTitle,
  compareLabel,
  topik,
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
  // Rawat inap: sama seperti rawat jalan, horizontal = total rentang, vertikal = tahun terakhir.
  const ranapCells = ranapTable.grandTotal.cells
  const ranapNow = totalOf(
    mode === "horizontal"
      ? ranapTable.grandTotal.total
      : ranapCells[ranapCells.length - 1]
  )
  const ranapPrev =
    mode === "horizontal" ? previousRanapTotal : (ranapCells.at(-2) ?? null)
  const ranapChange = ranapPrev ? pctChange(ranapNow, totalOf(ranapPrev)) : null
  const hint = previous ? `${periodLabel}, ${compareLabel}` : periodLabel
  const share = (n: number) =>
    `${(currentTotal ? (n / currentTotal) * 100 : 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dari rawat jalan`
  const peakIndex = cells.reduce(
    (best, c, i, all) => (totalOf(c) > totalOf(all[best]) ? i : best),
    0
  )
  const peakTotal = cells.length ? totalOf(cells[peakIndex]) : 0

  const insightContext = `${scope} · ${periodLabel}`
  return (
    <InsightContext.Provider value={insightContext}>
      <KpiStrip className="grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiTile
          label={`Total Kunjungan · ${scope}`}
          value={(currentTotal + ranapNow).toLocaleString("id-ID")}
          change={
            previous && ranapPrev
              ? pctChange(
                  currentTotal + ranapNow,
                  totalOf(previous) + totalOf(ranapPrev)
                )
              : null
          }
          hint={hint}
        />
        <KpiTile
          label="Rawat Jalan"
          value={currentTotal.toLocaleString("id-ID")}
          change={change(totalOf)}
          hint={hint}
        />
        <KpiTile
          label="Rawat Inap"
          value={ranapNow.toLocaleString("id-ID")}
          change={ranapChange}
          hint={hint}
        />
        <KpiTile
          label="BPJS · Rawat Jalan"
          accent="var(--chart-bpjs)"
          value={current.BPJS.toLocaleString("id-ID")}
          change={change((c) => c.BPJS)}
          hint={share(current.BPJS)}
        />
        <KpiTile
          label="Umum · Rawat Jalan"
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
      </KpiStrip>

      {topik === "kunjungan" && (
        <>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <TrendChart
              lastPartial={lastPartial}
              title={`${chartTitle} · Rawat Jalan`}
              description="Pasien rawat jalan, sudah periksa & sudah bayar"
              columns={columns}
              cells={cells}
              insight={trendInsight(columns, cells, lastPartial)}
            />
            <TrendChart
              lastPartial={lastPartial}
              title={`${chartTitle} · Rawat Inap`}
              description="Pasien rawat inap, sudah periksa & sudah bayar"
              columns={columns}
              cells={ranapTable.grandTotal.cells}
              insight={trendInsight(
                columns,
                ranapTable.grandTotal.cells,
                lastPartial
              )}
            />
          </div>
          <PoliRanking
            table={table}
            insight={[
              ...poliInsight(table),
              ...changeInsight(
                table.groups.map((g) => ({
                  nama: g.label,
                  counts: g.cells.map(totalOf),
                })),
                columns,
                lastPartial,
                "kunjungan"
              ),
            ]}
            className="max-h-[36rem]"
          />
          {extra && (
            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
              <TopListCard
                title="Top 10 Diagnosa Rawat Jalan"
                items={extra.diagnosaRajal}
                insight={[
                  ...topListInsight(extra.diagnosaRajal, "pasien"),
                  ...changeInsight(
                    extra.diagnosaRajal,
                    columns,
                    lastPartial,
                    "pasien"
                  ),
                ]}
                columns={columns}
                unit="pasien (diagnosa utama)"
                color="var(--chart-bpjs)"
              />
              <TopListCard
                title="Top 10 Diagnosa Rawat Inap"
                items={extra.diagnosaRanap}
                insight={[
                  ...topListInsight(extra.diagnosaRanap, "pasien"),
                  ...changeInsight(
                    extra.diagnosaRanap,
                    columns,
                    lastPartial,
                    "pasien"
                  ),
                ]}
                columns={columns}
                unit="pasien (diagnosa utama)"
                color="var(--chart-inhealth)"
              />
            </div>
          )}
          <div className="flex flex-col">
            <PivotView
              table={table}
              columns={columns.map((c) => c.toUpperCase())}
              title={`Kunjungan per Poli & Dokter · ${periodLabel}`}
              actions={
                <button
                  type="button"
                  onClick={() => {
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
                  className="flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Download className="size-3.5" />
                  Unduh Excel
                </button>
              }
            />
            <AnalysisSummary
              items={pivotSummary(table, columns, lastPartial)}
              note={`Dihitung otomatis dari tabel · ikut filter (${scope})`}
              className="rounded-t-none"
            />
          </div>
        </>
      )}
      {topik === "demografi" && extra && (
        <>
          <StackChart
            lastPartial={lastPartial}
            title="Kunjungan per Gender · Rawat Jalan"
            columns={columns}
            series={GENDER_SERIES}
            items={extra.gender}
            insight={[
              ...seriesInsight(extra.gender, GENDER_LABEL, "kunjungan"),
              ...changeInsight(
                extra.gender.map((i) => ({
                  ...i,
                  nama: GENDER_LABEL[i.kode] ?? i.nama,
                })),
                columns,
                lastPartial,
                "kunjungan"
              ),
            ]}
          />
          <div className="grid grid-cols-1 items-start gap-4">
            <AgeGenderChart
              title="Pasien per Kelompok Umur & Gender · Rawat Jalan"
              rows={extra.umurGender}
              insight={ageInsight(extra.umurGender)}
            />
            <AgeGenderChart
              title="Pasien per Kelompok Umur & Gender · Rawat Inap"
              rows={extra.umurGenderRanap}
              insight={ageInsight(extra.umurGenderRanap)}
            />
          </div>
        </>
      )}
      {topik === "wilayah" && extra && (
        <>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <KecamatanMap
              kabupaten={extra.kabupaten}
              items={extra.kecamatan}
              color="var(--chart-bpjs)"
            />
            <TopItemsChart
              title="Kunjungan per Kecamatan · Rawat Jalan"
              items={extra.kecamatan}
              insight={[
                ...topListInsight(extra.kecamatan, "kunjungan"),
                ...changeInsight(
                  extra.kecamatan,
                  columns,
                  lastPartial,
                  "kunjungan"
                ),
              ]}
              columns={columns}
              unit="kunjungan (domisili pasien)"
              lastPartial={lastPartial}
            />
          </div>
          <PoliKecamatanChart rows={extra.poliKecamatan} />
        </>
      )}
      {topik === "bpjs" && extra && (
        <>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <TopItemsChart
              title="Top Faskes Perujuk (SEP BPJS)"
              items={extra.perujuk}
              insight={[
                ...topListInsight(extra.perujuk, "kunjungan"),
                ...changeInsight(
                  extra.perujuk,
                  columns,
                  lastPartial,
                  "kunjungan"
                ),
              ]}
              columns={columns}
              unit="kunjungan dengan SEP"
              lastPartial={lastPartial}
            />
            <TopItemsChart
              title="SEP Terbit dari Klinik Sendiri"
              items={extra.sepKlinik}
              insight={[
                ...topListInsight(extra.sepKlinik, "SEP"),
                ...changeInsight(extra.sepKlinik, columns, lastPartial, "SEP"),
              ]}
              columns={columns}
              unit="SEP"
              lastPartial={lastPartial}
            />
          </div>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <TopItemsChart
              title="SEP Terbit per Poli"
              items={extra.sepPoli}
              insight={[
                ...topListInsight(extra.sepPoli, "SEP"),
                ...changeInsight(extra.sepPoli, columns, lastPartial, "SEP"),
              ]}
              columns={columns}
              unit="SEP"
              lastPartial={lastPartial}
            />
          </div>
        </>
      )}
      {topik === "farmasi" && extra && (
        <>
          <StackChart
            lastPartial={lastPartial}
            title="Farmasi per Kategori (item obat)"
            columns={columns}
            series={FARMASI_SERIES}
            items={extra.farmasi}
            insight={[
              ...seriesInsight(extra.farmasi, FARMASI_LABEL, "item obat"),
              ...changeInsight(
                extra.farmasi.map((i) => ({
                  ...i,
                  nama: FARMASI_LABEL[i.kode] ?? i.nama,
                })),
                columns,
                lastPartial,
                "item obat"
              ),
            ]}
          />
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <TopListCard
              title="Top 10 Obat Resep · Rawat Jalan"
              items={extra.obatResep}
              insight={[
                ...topListInsight(extra.obatResep, "item"),
                ...changeInsight(extra.obatResep, columns, lastPartial, "item"),
              ]}
              columns={columns}
              unit="item obat (resep dokter)"
              color="var(--chart-umum)"
            />
            <TopListCard
              title="Top 10 Obat Resep · Rawat Inap"
              items={extra.obatResepRanap}
              insight={[
                ...topListInsight(extra.obatResepRanap, "item"),
                ...changeInsight(
                  extra.obatResepRanap,
                  columns,
                  lastPartial,
                  "item"
                ),
              ]}
              columns={columns}
              unit="item obat (resep dokter)"
              color="var(--chart-inhealth)"
            />
            <TopListCard
              title="Top 10 Obat Jual Bebas"
              items={extra.obatJual}
              insight={[
                ...topListInsight(extra.obatJual, "item"),
                ...changeInsight(extra.obatJual, columns, lastPartial, "item"),
              ]}
              columns={columns}
              unit={
                scope === "Semua poli"
                  ? "item obat (jual bebas)"
                  : "item obat (jual bebas, tidak terikat poli/dokter)"
              }
              color="var(--chart-asuransi-lain)"
            />
          </div>
        </>
      )}
    </InsightContext.Provider>
  )
}

function PivotView({
  table,
  columns,
  title,
  actions,
}: {
  table: PivotTable
  columns: string[]
  title: string
  actions: React.ReactNode
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const toggle = (label: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (!next.delete(label)) next.add(label)
      return next
    })
  if (table.groups.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada data kunjungan untuk periode ini.
      </p>
    )
  }
  const allColumns = [...columns, "TOTAL"]
  const allClosed = collapsed.size === table.groups.length
  return (
    <section className="flex flex-col gap-4 rounded-t-lg border border-b-0 bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <h2 className="text-[15px] font-bold">{title}</h2>
          <p className="text-xs text-muted-foreground">
            Klik nama poli untuk buka/tutup daftar dokter
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setCollapsed(
              allClosed ? new Set() : new Set(table.groups.map((g) => g.label))
            )
          }
          className="flex h-8 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium hover:bg-muted"
        >
          <ChevronDown
            className={allClosed ? "size-3.5 -rotate-90" : "size-3.5"}
          />
          {allClosed ? "Buka semua" : "Tutup semua"}
        </button>
        {actions}
      </div>
      <TopScrollTable>
        <TableHeader className="sticky top-0 z-20 bg-muted shadow-[0_1px_0_var(--border)] [&_th]:h-9 [&_th]:text-[10px] [&_th]:font-bold [&_th]:tracking-[0.6px] [&_th]:text-muted-foreground">
          <TableRow>
            <TableHead
              rowSpan={2}
              className="sticky left-0 z-30 min-w-48 bg-muted"
            >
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
              <TableHead
                key={`${c}-b`}
                className="border-l text-right text-[var(--chart-bpjs)]"
              >
                BPJS
              </TableHead>,
              <TableHead
                key={`${c}-u`}
                className="text-right text-[var(--chart-umum)]"
              >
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
              open={!collapsed.has(g.label)}
              onToggle={() => toggle(g.label)}
              className="bg-[#F6F7FA] font-semibold hover:bg-[#F6F7FA] has-aria-expanded:bg-[#F6F7FA] dark:bg-muted dark:hover:bg-muted [&>td:first-child]:border-l-2 [&>td:first-child]:border-l-primary"
            />,
            ...(collapsed.has(g.label) ? [] : g.dokter).map((d) => (
              <PivotRow
                key={`${g.label}/${d.label}`}
                line={d}
                indent
                className="bg-card text-muted-foreground hover:bg-accent"
              />
            )),
          ])}
        </TableBody>
        <TableFooter className="sticky bottom-0 z-20 shadow-[0_-1px_0_var(--border)]">
          <PivotRow
            line={table.grandTotal}
            className="bg-brand-dark font-bold text-white hover:bg-brand-dark"
          />
        </TableFooter>
      </TopScrollTable>
    </section>
  )
}

/** Tabel dalam kotak scroll (header sticky) + scrollbar horizontal di atas, disinkronkan dengan kotak bawah. */
function TopScrollTable({ children }: { children: React.ReactNode }) {
  const topRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const [width, setWidth] = useState(0)
  const skip = useRef<HTMLDivElement | null>(null) // abaikan event scroll pantulan dari sync

  useEffect(() => {
    const t = tableRef.current
    if (!t) return
    const ro = new ResizeObserver(() => setWidth(t.scrollWidth))
    ro.observe(t)
    return () => ro.disconnect()
  }, [])

  const sync = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (!from || !to) return
    if (skip.current === from) {
      skip.current = null
      return
    }
    // scrollLeft bisa pecahan (zoom/DPI), toleransi 1px supaya tidak saling memantul
    if (Math.abs(to.scrollLeft - from.scrollLeft) < 1) return
    skip.current = to
    to.scrollLeft = from.scrollLeft
  }

  return (
    <>
      <div
        ref={topRef}
        onScroll={() => sync(topRef.current, boxRef.current)}
        className="overflow-x-auto overflow-y-hidden"
        aria-hidden
      >
        <div style={{ width, height: 1 }} />
      </div>
      <div
        ref={boxRef}
        onScroll={() => sync(boxRef.current, topRef.current)}
        className="max-h-[70vh] [scrollbar-width:thin] overflow-auto rounded-lg border"
      >
        <table
          ref={tableRef}
          className="w-full caption-bottom border-separate border-spacing-0 text-xs [&_td]:border-b [&_th]:border-b"
        >
          {children}
        </table>
      </div>
    </>
  )
}

function PivotRow({
  line,
  indent,
  className,
  open,
  onToggle,
}: {
  line: PivotLine
  indent?: boolean
  className?: string
  open?: boolean
  onToggle?: () => void
}) {
  return (
    <TableRow className={className}>
      <TableCell
        className={cn(
          "sticky left-0 z-10 bg-inherit shadow-[1px_0_0_var(--border)]",
          indent && "pl-8 text-muted-foreground"
        )}
      >
        {onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className="flex items-center gap-1.5 text-left"
          >
            <ChevronDown
              className={cn(
                "size-3.5 shrink-0 transition-transform",
                !open && "-rotate-90"
              )}
            />
            {line.label}
          </button>
        ) : (
          line.label
        )}
      </TableCell>
      {[...line.cells, line.total].flatMap((c, i) => [
        <TableCell key={`${i}-b`} className="border-l text-right tabular-nums">
          {c.BPJS}
        </TableCell>,
        <TableCell key={`${i}-u`} className="text-right tabular-nums">
          {c.UMUM}
        </TableCell>,
      ])}
      <TableCell className="border-l bg-muted/40 text-right font-semibold tabular-nums">
        {line.total.BPJS + line.total.UMUM}
      </TableCell>
    </TableRow>
  )
}

// Warna 5 item teratas + "Lainnya" utk diagram top-N.
const TOP_COLORS = [
  "var(--chart-bpjs)",
  "var(--chart-inhealth)",
  "var(--chart-asuransi-lain)",
  "var(--chart-lab)",
  "var(--chart-homecare)",
]

/** Daftar top-N (tampilan awal) atau diagram (5 teratas + Lainnya, bisa ganti jenis & perbesar). */
function TopItemsChart({
  title,
  items,
  insight,
  columns,
  unit,
  lastPartial,
}: {
  title: string
  items: TopItem[]
  insight: string[]
  columns: string[]
  unit: string
  lastPartial: boolean
}) {
  const top = items.slice(0, 5)
  const rest = items.slice(5)
  // key s0..s5: nama asli bisa berisi spasi/titik, tidak valid utk nama CSS var warna.
  const series = top.map((it, i) => ({
    key: `s${i}`,
    label: it.nama,
    color: TOP_COLORS[i],
  }))
  const chartItems: TopItem[] = top.map((it, i) => ({ ...it, kode: `s${i}` }))
  if (rest.length) {
    series.push({
      key: "s5",
      label: "Lainnya",
      color: "var(--muted-foreground)",
    })
    chartItems.push({
      kode: "s5",
      nama: "Lainnya",
      counts: columns.map((_, c) =>
        rest.reduce((a, it) => a + (it.counts[c] ?? 0), 0)
      ),
      total: rest.reduce((a, it) => a + it.total, 0),
    })
  }
  const [asList, setAsList] = useState(true)
  const toggle = (
    <button
      type="button"
      onClick={() => setAsList(!asList)}
      title={asList ? "Tampilkan sebagai diagram" : "Tampilkan sebagai daftar"}
      aria-label={
        asList ? "Tampilkan sebagai diagram" : "Tampilkan sebagai daftar"
      }
      className="flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 text-xs whitespace-nowrap text-muted-foreground hover:text-foreground"
    >
      {asList ? (
        <ChartColumn className="size-3.5" />
      ) : (
        <List className="size-3.5" />
      )}
      {asList ? "Diagram" : "Daftar"}
    </button>
  )
  if (asList) {
    return (
      <TopListCard
        title={title}
        items={items}
        insight={insight}
        columns={columns}
        unit={unit}
        color="var(--chart-bpjs)"
        headerExtra={toggle}
      />
    )
  }
  return (
    <StackChart
      headerExtra={toggle}
      title={title}
      columns={columns}
      series={series}
      items={chartItems}
      insight={insight}
      lastPartial={lastPartial}
      extra={
        items.length > 0 && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Satuan: {unit}</p>
            <FullListDialog
              title={title}
              items={items}
              columns={columns}
              unit={unit}
            />
          </div>
        )
      }
    />
  )
}

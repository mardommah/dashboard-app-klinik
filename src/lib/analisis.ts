export const ANALISIS_START_YEAR = 2023
export const ANALISIS_START_DATE = `${ANALISIS_START_YEAR}-01-01`

export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const

/** Kunjungan per kolom (idx = index rentang tanggal) x poli x dokter x cara bayar (BPJS vs selain BPJS = UMUM). */
export interface KunjunganRangeRow {
  idx: number
  nm_poli: string
  nm_dokter: string
  bayar: "BPJS" | "UMUM"
  jumlah: number
}

export interface Cell {
  BPJS: number
  UMUM: number
}

export interface PivotLine {
  label: string
  cells: Cell[] // satu per kolom
  total: Cell
}

export interface PivotGroup extends PivotLine {
  dokter: PivotLine[]
}

export interface PivotTable {
  groups: PivotGroup[]
  grandTotal: PivotLine
}

const emptyCells = (n: number): Cell[] =>
  Array.from({ length: n }, () => ({ BPJS: 0, UMUM: 0 }))

function sumCells(cells: Cell[]): Cell {
  return cells.reduce(
    (acc, c) => ({ BPJS: acc.BPJS + c.BPJS, UMUM: acc.UMUM + c.UMUM }),
    {
      BPJS: 0,
      UMUM: 0,
    }
  )
}

/** Pivot baris mentah jadi tabel poli > dokter, satu kolom per rentang. */
export function pivotKunjungan(
  rows: KunjunganRangeRow[],
  columnCount: number
): PivotTable {
  const poliMap = new Map<string, Map<string, Cell[]>>()
  for (const r of rows) {
    const dokterMap = poliMap.get(r.nm_poli) ?? new Map<string, Cell[]>()
    poliMap.set(r.nm_poli, dokterMap)
    const cells = dokterMap.get(r.nm_dokter) ?? emptyCells(columnCount)
    dokterMap.set(r.nm_dokter, cells)
    cells[r.idx][r.bayar] += Number(r.jumlah)
  }

  const groups: PivotGroup[] = [...poliMap.entries()]
    .map(([poli, dokterMap]) => {
      const dokter = [...dokterMap.entries()]
        .map(([nama, cells]) => ({
          label: nama,
          cells,
          total: sumCells(cells),
        }))
        .sort((a, b) => a.label.localeCompare(b.label))
      const cells = emptyCells(columnCount).map((_, i) =>
        sumCells(dokter.map((d) => d.cells[i]))
      )
      return { label: poli, cells, total: sumCells(cells), dokter }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  const cells = emptyCells(columnCount).map((_, i) =>
    sumCells(groups.map((g) => g.cells[i]))
  )
  return {
    groups,
    grandTotal: { label: "TOTAL", cells, total: sumCells(cells) },
  }
}

export type Granularity = "bulan" | "kuartal" | "semester" | "tahun"

export const GRANULARITY_LABEL: Record<Granularity, string> = {
  bulan: "Bulanan",
  kuartal: "Kuartal",
  semester: "Semester",
  tahun: "Tahunan",
}

const BUCKET_SIZE: Record<Granularity, number> = {
  bulan: 1,
  kuartal: 3,
  semester: 6,
  tahun: 12,
}

/** [awal, akhir] tanggal ISO (yyyy-mm-dd), inklusif. */
export type DateRange = [string, string]

const pad = (n: number) => String(n).padStart(2, "0")

/** Tanggal lokal ke ISO yyyy-mm-dd (tanpa geser zona waktu). */
export const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const monthStart = (tahun: number, bulan: number) =>
  `${tahun}-${pad(bulan)}-01`

export const monthEnd = (tahun: number, bulan: number) =>
  `${tahun}-${pad(bulan)}-${pad(new Date(Date.UTC(tahun, bulan, 0)).getUTCDate())}`

/** Format ISO ke "5 Jan 2026". */
export function formatTanggal(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return `${d} ${NAMA_BULAN[m - 1].slice(0, 3)} ${y}`
}

/** Nama periode dalam setahun, index 0-based. Contoh: kuartal 0 = "Kuartal 1 (Jan–Mar)". */
export function periodNames(g: Granularity): string[] {
  const size = BUCKET_SIZE[g]
  if (g === "bulan") return [...NAMA_BULAN]
  if (g === "tahun") return ["Setahun penuh (Jan–Des)"]
  return Array.from({ length: 12 / size }, (_, i) => {
    const range = `${NAMA_BULAN[i * size].slice(0, 3)}–${NAMA_BULAN[i * size + size - 1].slice(0, 3)}`
    return `${g === "kuartal" ? "Kuartal" : "Semester"} ${i + 1} (${range})`
  })
}

function bucketLabel(g: Granularity, bucket: number, withYear: boolean) {
  const perYear = 12 / BUCKET_SIZE[g]
  const tahun = Math.floor(bucket / perYear)
  if (g === "tahun") return String(tahun)
  const i = bucket % perYear
  const name =
    g === "bulan"
      ? NAMA_BULAN[i].slice(0, 3)
      : `${g === "kuartal" ? "Q" : "S"}${i + 1}`
  return withYear ? `${name} ${tahun}` : name
}

/** Horizontal: rentang tanggal bebas [from, to] dipecah per bulan/kuartal/semester kalender.
 * Kolom pertama & terakhir dipotong ke tanggal from/to. */
export function horizontalColumns(
  from: string,
  to: string,
  g: Granularity
): { columns: string[]; ranges: DateRange[] } {
  const size = BUCKET_SIZE[g]
  const perYear = 12 / size
  const bucketOf = (iso: string) => {
    const [y, m] = iso.split("-").map(Number)
    return y * perYear + Math.floor((m - 1) / size)
  }
  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  const columns: string[] = []
  const ranges: DateRange[] = []
  for (let b = bucketOf(from); b <= bucketOf(to); b++) {
    const tahun = Math.floor(b / perYear)
    const startMonth = (b % perYear) * size + 1
    const start = monthStart(tahun, startMonth)
    const end = monthEnd(tahun, startMonth + size - 1)
    columns.push(bucketLabel(g, b, !sameYear))
    ranges.push([start < from ? from : start, end > to ? to : end])
  }
  return { columns, ranges }
}

/** Vertikal: periode yang sama (bulan/kuartal/semester ke-`periode`, 0-based) di tiap tahun. */
export function vertikalRanges(
  g: Granularity,
  periode: number,
  years: number[]
): DateRange[] {
  const size = BUCKET_SIZE[g]
  return years.map((y) => [
    monthStart(y, periode * size + 1),
    monthEnd(y, periode * size + size),
  ])
}

/** Geser rentang N tahun (29 Feb jadi 28 Feb di tahun non-kabisat). */
export function shiftYears(ranges: DateRange[], years: number): DateRange[] {
  const shift = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number)
    const lastDay = Number(monthEnd(y + years, m).slice(8))
    return `${y + years}-${pad(m)}-${pad(Math.min(d, lastDay))}`
  }
  return ranges.map(([a, b]) => [shift(a), shift(b)])
}

/** Kelompok umur (Kemenkes) saat daftar, urut muda ke tua. */
export const KELOMPOK_UMUR = [
  "0–5 th",
  "6–11 th",
  "12–25 th",
  "26–45 th",
  "46–55 th",
  "56–65 th",
  "> 65 th",
] as const

export interface UmurGenderRow {
  kelompok: string // salah satu KELOMPOK_UMUR, atau "Tidak valid" (umur > 120 th di data SIMRS)
  jk: string // L | P | -
  jumlah: number
}

export interface AnalisisFilter {
  poli?: string
  dokter?: string
  bayar?: string // "BPJS" | "UMUM" | "" (semua)
  semuaStatus?: boolean // true = jangan saring stts/status_bayar (dipakai dashboard)
}

export interface CountRow {
  idx: number // index kolom/rentang
  kode: string
  nama: string
  jumlah: number
}

export interface TopItem {
  kode: string
  nama: string
  counts: number[] // per kolom
  total: number
}

/** Gabung baris per kolom jadi item, urut total terbesar, ambil `limit` teratas. */
export function topN(
  rows: CountRow[],
  columnCount: number,
  limit = 10
): TopItem[] {
  const map = new Map<string, TopItem>()
  for (const r of rows) {
    const item = map.get(r.kode) ?? {
      kode: r.kode,
      nama: r.nama,
      counts: Array<number>(columnCount).fill(0),
      total: 0,
    }
    map.set(r.kode, item)
    item.counts[r.idx] += Number(r.jumlah)
    item.total += Number(r.jumlah)
  }
  return [...map.values()].sort((a, b) => b.total - a.total).slice(0, limit)
}

export const totalOf = (c: Cell) => c.BPJS + c.UMUM

/** Persen perubahan; null kalau pembanding nol (tidak bisa dihitung). */
export function pctChange(current: number, previous: number): number | null {
  return previous === 0 ? null : ((current - previous) / previous) * 100
}

export function tahunList(currentYear: number): number[] {
  return Array.from(
    { length: currentYear - ANALISIS_START_YEAR + 1 },
    (_, i) => ANALISIS_START_YEAR + i
  )
}

/** Garis tren linear (least squares) atas `values`, dihitung dari `fitCount` titik pertama
 * lalu diteruskan ke semua titik. Null kalau titik kurang dari 2. */
export function linearTrend(
  values: number[],
  fitCount = values.length
): number[] | null {
  const n = Math.min(fitCount, values.length)
  if (n < 2) return null
  const xMean = (n - 1) / 2
  const yMean = values.slice(0, n).reduce((a, v) => a + v, 0) / n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - yMean)
    den += (i - xMean) ** 2
  }
  const slope = num / den
  return values.map((_, i) => Math.max(0, yMean + slope * (i - xMean)))
}

/** Label kolom singkat ke bentuk panjang: "Jun 2026" -> "Juni 2026", "Q1" -> "Kuartal 1", "S2 2025" -> "Semester 2 2025". */
export function fullColumnLabel(label: string): string {
  const [head, ...rest] = label.split(" ")
  const month = NAMA_BULAN.find((b) => b.slice(0, 3) === head)
  const q = /^([QS])(\d)$/.exec(head)
  const full =
    month ?? (q ? `${q[1] === "Q" ? "Kuartal" : "Semester"} ${q[2]}` : head)
  return [full, ...rest].join(" ")
}

export const GENDER_LABEL: Record<string, string> = {
  L: "Laki-laki",
  P: "Perempuan",
}

export const FARMASI_LABEL: Record<string, string> = {
  Poliklinik: "Poliklinik",
  IGD: "IGD",
  RInap: "R.Inap",
  Langsung: "Langsung",
}

/** Angka KPI + pembandingnya. Horizontal: total rentang vs rentang tahun lalu.
 * Vertikal: tahun terakhir vs tahun sebelumnya. Dipakai kartu KPI & laporan unduhan. */
export function kpiTotals({
  mode,
  table,
  ranapTable,
  previousTotal,
  previousRanapTotal,
}: {
  mode: "horizontal" | "vertikal"
  table: PivotTable
  ranapTable: PivotTable
  previousTotal: Cell | null
  previousRanapTotal: Cell | null
}) {
  const pick = (t: PivotTable, previous: Cell | null) => {
    const { cells, total } = t.grandTotal
    return mode === "horizontal"
      ? { current: total, previous }
      : { current: cells[cells.length - 1], previous: cells.at(-2) ?? null }
  }
  return {
    rajal: pick(table, previousTotal),
    ranap: pick(ranapTable, previousRanapTotal),
  }
}

/** Jumlah L & P per kelompok umur; umur tidak wajar dihitung terpisah. */
export function umurPerGender(rows: UmurGenderRow[]) {
  const sum = (kelompok: string, jk?: string) =>
    rows
      .filter((r) => r.kelompok === kelompok && (!jk || r.jk === jk))
      .reduce((a, r) => a + r.jumlah, 0)
  return {
    groups: KELOMPOK_UMUR.map((k) => ({
      kelompok: k,
      L: sum(k, "L"),
      P: sum(k, "P"),
    })),
    invalid: sum("Tidak valid"),
  }
}

export interface PoliKecamatanRow {
  poli: string
  kecamatan: string
  jumlah: number
}

/** Poli x kecamatan: `limit` kecamatan terbanyak, sisanya jadi satu kolom terakhir (Lainnya). */
export function poliKecamatanMatrix(rows: PoliKecamatanRow[], limit = 5) {
  const perKec = new Map<string, number>()
  for (const r of rows)
    perKec.set(r.kecamatan, (perKec.get(r.kecamatan) ?? 0) + r.jumlah)
  const top = [...perKec]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([k]) => k)

  const byPoli = new Map<
    string,
    { poli: string; counts: number[]; total: number }
  >()
  for (const r of rows) {
    const d = byPoli.get(r.poli) ?? {
      poli: r.poli,
      counts: Array<number>(top.length + 1).fill(0),
      total: 0,
    }
    byPoli.set(r.poli, d)
    const i = top.indexOf(r.kecamatan)
    d.counts[i < 0 ? top.length : i] += r.jumlah
    d.total += r.jumlah
  }
  return { top, rows: [...byPoli.values()].sort((a, b) => b.total - a.total) }
}

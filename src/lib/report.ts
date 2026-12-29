import {
  FARMASI_LABEL,
  GENDER_LABEL,
  kpiTotals,
  pctChange,
  poliKecamatanMatrix,
  totalOf,
  umurPerGender,
} from "@/lib/analisis"
import type {
  Cell,
  PivotLine,
  PivotTable,
  TopItem,
  UmurGenderRow,
} from "@/lib/analisis"
import type { ContentProps } from "@/components/analisis/analisis-content"

// Isi laporan unduhan, tidak terikat format. Dirender oleh export-excel.ts & export-pdf.ts.

export interface ReportColumn {
  label: string
  sub?: string[] // sub-kolom, mis. BPJS/UMUM
  percent?: boolean // nilai berupa pecahan (0,25 = 25%)
}

export interface ReportRow {
  labels: (string | number)[] // sejajar dgn ReportTable.labels
  values: (number | null)[][] // satu array per kolom, sepanjang `sub` (atau 1); null = tidak ada data
  kind?: "group" | "detail" | "total"
}

export interface ReportTable {
  sheet: string // nama sheet Excel: unik, maks 31 karakter, tanpa []:*?/\
  title: string
  note?: string
  labels: string[] // kolom teks di kiri
  columns: ReportColumn[]
  rows: ReportRow[]
}

/** Diagram yang sedang tampil di halaman, dari chart-capture.ts. */
export interface ReportChart {
  title: string
  png: ArrayBuffer
  width: number // ukuran di layar (px); gambarnya 2x lebih rapat
  height: number
}

export interface Report {
  title: string
  subtitle: string
  filename: string // tanpa ekstensi
  tables: ReportTable[]
  charts?: ReportChart[]
}

const ratio = (part: number, whole: number) => (whole === 0 ? 0 : part / whole)

const partialNote = (v: ContentProps) =>
  v.lastPartial
    ? `Kolom ${v.columns[v.columns.length - 1]} masih berjalan (data belum lengkap).`
    : undefined

const joinNotes = (...notes: (string | undefined)[]) =>
  notes.filter(Boolean).join(" ") || undefined

function kpiTable(v: ContentProps): ReportTable {
  const { rajal, ranap } = kpiTotals(v)
  const row = (
    label: string,
    now: number,
    before: number | null
  ): ReportRow => {
    const change = before === null ? null : pctChange(now, before)
    return {
      labels: [label],
      values: [[now], [before], [change === null ? null : change / 100]],
    }
  }
  const line = (label: string, x: typeof rajal, get: (c: Cell) => number) =>
    row(label, get(x.current), x.previous && get(x.previous))
  return {
    sheet: "Ringkasan",
    title: "Ringkasan Kunjungan",
    note: `${v.periodLabel}, ${v.compareLabel}`,
    labels: ["Indikator"],
    columns: [
      { label: "Jumlah" },
      { label: "Pembanding" },
      { label: "Perubahan", percent: true },
    ],
    rows: [
      row(
        "Total Kunjungan",
        totalOf(rajal.current) + totalOf(ranap.current),
        rajal.previous && ranap.previous
          ? totalOf(rajal.previous) + totalOf(ranap.previous)
          : null
      ),
      line("Rawat Jalan", rajal, totalOf),
      line("Rawat Inap", ranap, totalOf),
      line("BPJS · Rawat Jalan", rajal, (c) => c.BPJS),
      line("Umum · Rawat Jalan", rajal, (c) => c.UMUM),
    ],
  }
}

function trendTable(
  v: ContentProps,
  sheet: string,
  title: string,
  total: PivotLine
): ReportTable {
  const values = (c: Cell) => [[c.BPJS], [c.UMUM], [totalOf(c)]]
  return {
    sheet,
    title,
    note: v.lastPartial
      ? `Periode ${v.columns[v.columns.length - 1]} masih berjalan (data belum lengkap).`
      : undefined,
    labels: ["Periode"],
    columns: [{ label: "BPJS" }, { label: "Umum" }, { label: "Total" }],
    rows: [
      ...total.cells.map((c, i) => ({
        labels: [v.columns[i]],
        values: values(c),
      })),
      { labels: ["TOTAL"], values: values(total.total), kind: "total" },
    ],
  }
}

/** Kunjungan per poli > dokter, tiap periode dipecah BPJS/UMUM. */
export function pivotReportTable(
  table: PivotTable,
  columns: string[],
  note?: string
): ReportTable {
  const sub = ["BPJS", "UMUM"]
  const row = (line: PivotLine, kind: ReportRow["kind"]): ReportRow => ({
    labels: [line.label],
    values: [
      ...[...line.cells, line.total].map((c) => [c.BPJS, c.UMUM]),
      [totalOf(line.total)],
    ],
    kind,
  })
  return {
    sheet: "Poli & Dokter",
    title: "Kunjungan per Poli & Dokter · Rawat Jalan",
    note,
    labels: ["Nama Poli"],
    columns: [
      ...[...columns, "TOTAL"].map((label) => ({ label, sub })),
      { label: "TOTAL SELURUHNYA" },
    ],
    rows: table.groups.length
      ? [
          ...table.groups.flatMap((g) => [
            row(g, "group"),
            ...g.dokter.map((d) => row(d, "detail")),
          ]),
          row(table.grandTotal, "total"),
        ]
      : [],
  }
}

/** Daftar item (diagnosa, obat, kecamatan, ...) per periode + total & porsi. */
function listTable(
  v: ContentProps,
  sheet: string,
  title: string,
  items: TopItem[],
  unit: string,
  {
    kode = false,
    names,
  }: { kode?: boolean; names?: Record<string, string> } = {}
): ReportTable {
  const grand = items.reduce((a, i) => a + i.total, 0)
  return {
    sheet,
    title,
    note: joinNotes(`Satuan: ${unit}.`, partialNote(v)),
    labels: ["No", ...(kode ? ["Kode"] : []), "Nama"],
    columns: [
      ...v.columns.map((label) => ({ label })),
      { label: "Total" },
      { label: "%", percent: true },
    ],
    rows: items.length
      ? [
          ...items.map((it, i) => ({
            labels: [
              i + 1,
              ...(kode ? [it.kode] : []),
              names?.[it.kode] ?? it.nama,
            ],
            values: [
              ...it.counts.map((n) => [n]),
              [it.total],
              [ratio(it.total, grand)],
            ],
          })),
          {
            labels: ["", ...(kode ? [""] : []), "TOTAL"],
            values: [
              ...v.columns.map((_, c) => [
                items.reduce((a, it) => a + it.counts[c], 0),
              ]),
              [grand],
              [ratio(grand, grand)],
            ],
            kind: "total",
          },
        ]
      : [],
  }
}

function umurTable(
  sheet: string,
  title: string,
  rows: UmurGenderRow[]
): ReportTable {
  const { groups, invalid } = umurPerGender(rows)
  const L = groups.reduce((a, g) => a + g.L, 0)
  const P = groups.reduce((a, g) => a + g.P, 0)
  const values = (l: number, p: number) => [
    [l],
    [p],
    [l + p],
    [ratio(l + p, L + P)],
  ]
  return {
    sheet,
    title,
    note:
      invalid > 0
        ? `${invalid.toLocaleString("id-ID")} kunjungan tidak dihitung karena umur di SIMRS tidak wajar (> 120 th).`
        : undefined,
    labels: ["Kelompok Umur"],
    columns: [
      { label: GENDER_LABEL.L },
      { label: GENDER_LABEL.P },
      { label: "Total" },
      { label: "%", percent: true },
    ],
    rows: [
      ...groups.map((g) => ({
        labels: [g.kelompok],
        values: values(g.L, g.P),
      })),
      { labels: ["TOTAL"], values: values(L, P), kind: "total" },
    ],
  }
}

function poliKecamatanTable(
  rows: Parameters<typeof poliKecamatanMatrix>[0]
): ReportTable {
  const m = poliKecamatanMatrix(rows)
  return {
    sheet: "Kecamatan per Poli",
    title: "Asal Kecamatan Pasien per Poli · Rawat Jalan",
    note: '5 kecamatan terbanyak, sisanya digabung "Lainnya".',
    labels: ["Nama Poli"],
    columns: [...m.top, "Lainnya", "Total"].map((label) => ({ label })),
    rows: m.rows.length
      ? [
          ...m.rows.map((r) => ({
            labels: [r.poli],
            values: [...r.counts, r.total].map((n) => [n]),
          })),
          {
            labels: ["TOTAL"],
            values: [
              ...[...m.top, "Lainnya"].map((_, i) => [
                m.rows.reduce((a, r) => a + r.counts[i], 0),
              ]),
              [m.rows.reduce((a, r) => a + r.total, 0)],
            ],
            kind: "total",
          },
        ]
      : [],
  }
}

function topikTables(v: ContentProps): ReportTable[] {
  const { extra } = v
  if (v.topik === "kunjungan") {
    return [
      trendTable(
        v,
        "Tren Rawat Jalan",
        "Tren Kunjungan · Rawat Jalan",
        v.table.grandTotal
      ),
      trendTable(
        v,
        "Tren Rawat Inap",
        "Tren Kunjungan · Rawat Inap",
        v.ranapTable.grandTotal
      ),
      pivotReportTable(v.table, v.columns, partialNote(v)),
      ...(extra
        ? [
            listTable(
              v,
              "Diagnosa Rawat Jalan",
              "Diagnosa Rawat Jalan",
              extra.diagnosaRajal,
              "pasien (diagnosa utama)",
              { kode: true }
            ),
            listTable(
              v,
              "Diagnosa Rawat Inap",
              "Diagnosa Rawat Inap",
              extra.diagnosaRanap,
              "pasien (diagnosa utama)",
              { kode: true }
            ),
          ]
        : []),
    ]
  }
  if (!extra) return []
  switch (v.topik) {
    case "demografi":
      return [
        listTable(
          v,
          "Gender",
          "Kunjungan per Gender · Rawat Jalan",
          extra.gender,
          "kunjungan",
          { names: GENDER_LABEL }
        ),
        umurTable(
          "Umur Rawat Jalan",
          "Pasien per Kelompok Umur & Gender · Rawat Jalan",
          extra.umurGender
        ),
        umurTable(
          "Umur Rawat Inap",
          "Pasien per Kelompok Umur & Gender · Rawat Inap",
          extra.umurGenderRanap
        ),
      ]
    case "wilayah":
      return [
        listTable(
          v,
          "Kecamatan",
          "Kunjungan per Kecamatan · Rawat Jalan",
          extra.kecamatan,
          "kunjungan (domisili pasien)"
        ),
        listTable(
          v,
          "Kabupaten-Kota",
          "Kunjungan per Kabupaten/Kota · Rawat Jalan",
          extra.kabupaten,
          "kunjungan (domisili pasien)"
        ),
        poliKecamatanTable(extra.poliKecamatan),
      ]
    case "bpjs":
      return [
        listTable(
          v,
          "Faskes Perujuk",
          "Faskes Perujuk (SEP BPJS)",
          extra.perujuk,
          "kunjungan dengan SEP"
        ),
        listTable(
          v,
          "SEP Klinik Sendiri",
          "SEP Terbit dari Klinik Sendiri",
          extra.sepKlinik,
          "SEP"
        ),
        listTable(
          v,
          "SEP per Poli",
          "SEP Terbit per Poli",
          extra.sepPoli,
          "SEP"
        ),
      ]
    case "farmasi":
      return [
        listTable(
          v,
          "Kategori",
          "Farmasi per Kategori",
          extra.farmasi,
          "item obat",
          { names: FARMASI_LABEL }
        ),
        listTable(
          v,
          "Obat Resep Rawat Jalan",
          "Obat Resep · Rawat Jalan",
          extra.obatResep,
          "item obat (resep dokter)",
          { kode: true }
        ),
        listTable(
          v,
          "Obat Resep Rawat Inap",
          "Obat Resep · Rawat Inap",
          extra.obatResepRanap,
          "item obat (resep dokter)",
          { kode: true }
        ),
        listTable(
          v,
          "Obat Jual Bebas",
          "Obat Jual Bebas",
          extra.obatJual,
          v.scope === "Semua poli"
            ? "item obat (jual bebas)"
            : "item obat (jual bebas, tidak terikat poli/dokter)",
          { kode: true }
        ),
      ]
  }
}

/** Laporan satu menu analisis: ringkasan KPI + semua data yang tampil di halaman. */
export function buildReport(
  v: ContentProps,
  title: string,
  subtitle: string
): Report {
  const slug = `${v.topik}-${v.mode}-${v.periodLabel}-${v.scope}`
    .replace(/[^\w-]+/g, "_")
    .slice(0, 120)
  return {
    title,
    subtitle,
    filename: `analisis-${slug}`,
    tables: [kpiTable(v), ...topikTables(v)],
  }
}

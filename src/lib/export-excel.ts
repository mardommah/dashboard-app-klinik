import type { Cell, CellObject, Row } from "write-excel-file/browser"
import type { Report, ReportChart, ReportRow, ReportTable } from "@/lib/report"

// Font ditulis eksplisit: tanpa ini sel tebal memakai font lain dari sel biasa.
export const EXCEL_OPTIONS = { fontFamily: "Calibri", fontSize: 11 }

const BORDER = { borderStyle: "thin", borderColor: "#D5DAE5" } as const
type Style = Omit<CellObject, "value" | "type">
const HEAD: Style = {
  ...BORDER,
  fontWeight: "bold",
  align: "center",
  alignVertical: "center",
  backgroundColor: "#E5E7EB",
  wrap: true,
}
const ROW_STYLE: Record<NonNullable<ReportRow["kind"]>, Style> = {
  group: { fontWeight: "bold", backgroundColor: "#F3F4F6" },
  detail: {},
  total: { fontWeight: "bold", backgroundColor: "#E5E7EB" },
}

function headerRows(t: ReportTable): Row[] {
  const twoRows = t.columns.some((c) => c.sub)
  const rowSpan = twoRows ? 2 : 1
  const top: Row = t.labels.map((value) => ({ ...HEAD, value, rowSpan }))
  const bottom: Row = t.labels.map(() => null)
  for (const c of t.columns) {
    if (c.sub) {
      top.push({ ...HEAD, value: c.label, columnSpan: c.sub.length })
      top.push(...c.sub.slice(1).map(() => null)) // sel yang tertutup columnSpan
      bottom.push(...c.sub.map((value) => ({ ...HEAD, value })))
    } else {
      top.push({ ...HEAD, value: c.label, rowSpan })
      bottom.push(null)
    }
  }
  return twoRows ? [top, bottom] : [top]
}

function bodyRow(t: ReportTable, row: ReportRow): Row {
  const style = { ...BORDER, ...(row.kind && ROW_STYLE[row.kind]) }
  const label = (value: string | number): Cell =>
    typeof value === "number"
      ? { ...style, value }
      : {
          ...style,
          value,
          type: String,
          ...(row.kind === "detail" && { align: "left", indent: 2 }),
        }
  return [
    ...row.labels.map(label),
    ...row.values.flatMap((group, i) =>
      group.map((value): Cell =>
        value === null
          ? { ...style, value: "-", align: "right" }
          : {
              ...style,
              value,
              format: t.columns[i].percent ? "0.0%" : "#,##0",
            }
      )
    ),
  ]
}

// Tinggi baris sheet Diagram ditulis eksplisit: bawaan tiap aplikasi beda, gambar bisa menutupi judul.
const ROW_PX = 20
const ROW_PT = 15

/** Sheet berisi semua diagram, disusun ke bawah dengan judul di atas masing-masing. */
export function chartSheet(charts: ReportChart[]) {
  const data: Row[] = []
  const images = charts.map((c) => {
    data.push([{ value: c.title, fontWeight: "bold", height: ROW_PT }])
    const image = {
      content: c.png,
      contentType: "image/png",
      width: c.width,
      height: c.height,
      dpi: 96,
      anchor: { row: data.length + 1, column: 1 },
      title: c.title,
    }
    const rows = Math.ceil(c.height / ROW_PX) + 2
    for (let i = 0; i < rows; i++) data.push([{ value: "", height: ROW_PT }])
    return image
  })
  return {
    sheet: "Diagram",
    data,
    images,
    columns: [{ width: 60 }],
    stickyRowsCount: 0,
    orientation: "landscape" as const,
  }
}

/** Satu sheet per tabel (plus sheet Diagram setelah sheet pertama): judul, keterangan, header (beku saat digulir), lalu data. */
export function toSheets(report: Report) {
  const sheets = report.tables.map((t) => {
    const intro: Row[] = [
      [{ value: t.title, fontWeight: "bold", fontSize: 14 }],
      [`${report.title} · ${report.subtitle}`],
      [t.note ?? null],
    ]
    const head = headerRows(t)
    const body = t.rows.length
      ? t.rows.map((r) => bodyRow(t, r))
      : [["Tidak ada data."]]
    return {
      sheet: t.sheet,
      data: [...intro, ...head, ...body],
      columns: [
        ...t.labels.map((l) => ({
          width: l === "No" ? 6 : l === "Kode" ? 14 : 42,
        })),
        ...t.columns.flatMap((c) =>
          (c.sub ?? [c.label]).map(() => ({ width: 13 }))
        ),
      ],
      stickyRowsCount: intro.length + head.length,
      orientation: "landscape" as const,
    }
  })
  return report.charts?.length
    ? [sheets[0], chartSheet(report.charts), ...sheets.slice(1)]
    : sheets
}

/** Unduh laporan sebagai .xlsx. Library dimuat saat tombol diklik supaya bundle halaman tetap kecil. */
export async function downloadExcel(report: Report) {
  const { default: writeXlsxFile } = await import("write-excel-file/browser")
  await writeXlsxFile(toSheets(report), EXCEL_OPTIONS).toFile(
    `${report.filename}.xlsx`
  )
}

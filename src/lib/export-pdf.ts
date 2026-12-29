import type { CellDef, RowInput } from "jspdf-autotable"
import { fmt, fmtPct } from "@/components/analisis/format"
import type { Report, ReportRow, ReportTable } from "@/lib/report"

export const PDF_MAX_ROWS = 50 // daftar panjang (obat, diagnosa) dipotong; data lengkap ada di Excel
const MAX_VALUE_COLUMNS = 14 // muat di A4 landscape

const CHART_MM = 0.205 // mm per px layar: dua kartu setengah lebar muat berdampingan

const NAVY: [number, number, number] = [27, 42, 78]
const MUTED: [number, number, number] = [100, 110, 130]
const ROW_STYLE: Record<NonNullable<ReportRow["kind"]>, CellDef["styles"]> = {
  group: { fontStyle: "bold", fillColor: [243, 244, 246] },
  detail: {},
  total: { fontStyle: "bold", fillColor: [229, 231, 235] },
}

/** Daftar bernomor dipotong ke PDF_MAX_ROWS baris; baris TOTAL tetap menghitung semua item. */
export function limitRows(t: ReportTable): ReportTable {
  const items = t.rows.filter((r) => r.kind !== "total")
  if (t.labels[0] !== "No" || items.length <= PDF_MAX_ROWS) return t
  return {
    ...t,
    note: [
      t.note,
      `Ditampilkan ${PDF_MAX_ROWS} teratas dari ${fmt(items.length)} item; TOTAL mencakup semua item. Data lengkap ada di unduhan Excel.`,
    ]
      .filter(Boolean)
      .join(" "),
    rows: [
      ...items.slice(0, PDF_MAX_ROWS),
      ...t.rows.filter((r) => r.kind === "total"),
    ],
  }
}

/** Tabel lebar dipecah per kelompok kolom; kolom label diulang di tiap bagian. */
export function splitColumns(t: ReportTable): ReportTable[] {
  const parts: [number, number][] = []
  let start = 0
  let width = 0
  t.columns.forEach((c, i) => {
    const w = c.sub?.length ?? 1
    if (width + w > MAX_VALUE_COLUMNS) {
      parts.push([start, i])
      start = i
      width = 0
    }
    width += w
  })
  parts.push([start, t.columns.length])
  return parts.map(([a, b], i) => ({
    ...t,
    title: parts.length > 1 ? `${t.title} (${i + 1}/${parts.length})` : t.title,
    columns: t.columns.slice(a, b),
    rows: t.rows.map((r) => ({ ...r, values: r.values.slice(a, b) })),
  }))
}

function headRows(t: ReportTable): RowInput[] {
  const twoRows = t.columns.some((c) => c.sub)
  const rowSpan = twoRows ? 2 : 1
  const top: CellDef[] = [
    ...t.labels.map((content) => ({
      content,
      rowSpan,
      styles: { halign: "left" as const },
    })),
    ...t.columns.map((c) =>
      c.sub
        ? {
            content: c.label,
            colSpan: c.sub.length,
            styles: { halign: "center" as const },
          }
        : { content: c.label, rowSpan }
    ),
  ]
  return twoRows ? [top, t.columns.flatMap((c) => c.sub ?? [])] : [top]
}

function bodyRow(t: ReportTable, row: ReportRow): CellDef[] {
  const styles = row.kind && ROW_STYLE[row.kind]
  return [
    ...row.labels.map((v) => ({
      content: String(v),
      styles: {
        ...styles,
        halign: "left" as const,
        ...(row.kind === "detail" && {
          cellPadding: { top: 1.2, right: 1.5, bottom: 1.2, left: 5 },
        }),
      },
    })),
    ...row.values.flatMap((group, i) =>
      group.map((v) => ({
        content:
          v === null ? "-" : t.columns[i].percent ? fmtPct(v * 100) : fmt(v),
        styles,
      }))
    ),
  ]
}

/** Susun dokumen PDF A4 landscape. */
export async function toPdf(report: Report, printedAt = new Date()) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ])
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
  const margin = 12
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const textWidth = pageWidth - margin * 2
  // Tulis teks (dibungkus sesuai lebar halaman), kembalikan posisi y berikutnya.
  const write = (text: string, y: number, size: number, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size)
    const lines = doc.splitTextToSize(text, textWidth) as string[]
    doc.text(lines, margin, y)
    return y + lines.length * size * 0.42
  }

  doc.setTextColor(...NAVY)
  let y = write("Klinik Utama Syamsinar Maros", 15, 9, true)
  y = write(report.title, y + 3, 16, true)
  doc.setTextColor(...MUTED)
  y = write(report.subtitle, y, 9) + 5

  // Diagram mengalir kiri ke kanan, pindah baris/halaman kalau tidak muat.
  let x = margin
  let rowBottom = y
  for (const c of report.charts ?? []) {
    const scale = Math.min(
      CHART_MM,
      textWidth / c.width,
      (pageHeight - margin * 2 - 20) / c.height
    )
    const [w, h] = [c.width * scale, c.height * scale]
    if (x > margin && x + w > pageWidth - margin + 0.5) {
      x = margin
      y = rowBottom
    }
    if (y + h + 4 > pageHeight - 14) {
      doc.addPage()
      x = margin
      y = margin + 5
      rowBottom = y
    }
    doc
      .setFont("helvetica", "bold")
      .setFontSize(10)
      .setTextColor(...NAVY)
    doc.text((doc.splitTextToSize(c.title, w) as string[])[0], x, y)
    doc.addImage(
      new Uint8Array(c.png),
      "PNG",
      x,
      y + 2,
      w,
      h,
      undefined,
      "FAST"
    )
    x += w + 6
    rowBottom = Math.max(rowBottom, y + h + 10)
  }
  y = rowBottom

  for (const t of report.tables.map(limitRows).flatMap(splitColumns)) {
    // Judul jangan terpisah dari tabelnya di ujung halaman.
    if (y > pageHeight - 45) {
      doc.addPage()
      y = margin + 5
    }
    doc.setTextColor(...NAVY)
    y = write(t.title, y, 11, true)
    if (t.note) {
      doc.setTextColor(...MUTED)
      y = write(t.note, y, 8)
    }
    if (t.rows.length === 0) {
      doc.setTextColor(...MUTED)
      y = write("Tidak ada data.", y + 1, 9) + 6
      continue
    }
    autoTable(doc, {
      startY: y - 1,
      margin: { left: margin, right: margin, top: margin, bottom: 14 },
      head: headRows(t),
      body: t.rows.map((r) => bodyRow(t, r)),
      theme: "grid",
      rowPageBreak: "avoid",
      styles: {
        font: "helvetica",
        fontSize: 7.5,
        cellPadding: 1.2,
        halign: "right",
        lineColor: [213, 218, 229],
        lineWidth: 0.1,
        textColor: [21, 26, 38],
      },
      headStyles: {
        fillColor: NAVY,
        textColor: 255,
        fontStyle: "bold",
        valign: "middle",
      },
      didDrawPage: ({ cursor }) => {
        if (cursor) y = cursor.y
      },
    })
    y += 10
  }

  const printed = `Dicetak ${printedAt.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}`
  const pages = doc.getNumberOfPages()
  doc
    .setFont("helvetica", "normal")
    .setFontSize(8)
    .setTextColor(...MUTED)
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    doc.text(printed, margin, pageHeight - 7)
    doc.text(`Halaman ${p} dari ${pages}`, pageWidth - margin, pageHeight - 7, {
      align: "right",
    })
  }
  return doc
}

/** Unduh laporan sebagai .pdf. */
export async function downloadPdf(report: Report) {
  const doc = await toPdf(report)
  doc.save(`${report.filename}.pdf`)
}

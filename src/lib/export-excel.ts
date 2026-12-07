import type { PivotLine, PivotTable } from "@/lib/analisis"

const esc = (v: string | number) =>
  String(v).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c
  )

function row(line: PivotLine, style = "") {
  const cells = [...line.cells, line.total]
    .flatMap((c) => [c.BPJS, c.UMUM])
    .map((n) => `<td style="${style}">${n}</td>`)
    .join("")
  return `<tr><td style="${style}">${esc(line.label)}</td>${cells}<td style="font-weight:bold;${style}">${
    line.total.BPJS + line.total.UMUM
  }</td></tr>`
}

/** Tabel pivot ke HTML yang dibuka Excel sbg spreadsheet (header bertingkat via colspan/rowspan).
 * shortcut: format .xls berbasis HTML, Excel menampilkan peringatan format saat dibuka. Ganti ke .xlsx asli (exceljs) kalau dependency boleh ditambah. */
export function pivotToExcelHtml(
  table: PivotTable,
  columns: string[],
  title: string,
  subtitle: string
): string {
  const allColumns = [...columns, "TOTAL"]
  const span = allColumns.length * 2 + 2
  const th =
    'style="background:#e5e7eb;font-weight:bold;text-align:center;border:1px solid #999"'
  const group = "background:#f3f4f6;font-weight:bold"
  const body = table.groups
    .flatMap((g) => [
      row(g, group),
      ...g.dokter.map((d) => row({ ...d, label: `    ${d.label}` })),
    ])
    .join("")
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>
<table border="1">
<tr><td colspan="${span}" style="font-weight:bold;font-size:14pt">${esc(title)}</td></tr>
<tr><td colspan="${span}">${esc(subtitle)}</td></tr>
<tr><th rowspan="2" ${th}>NAMA POLI</th>${allColumns.map((c) => `<th colspan="2" ${th}>${esc(c)}</th>`).join("")}<th rowspan="2" ${th}>TOTAL SELURUHNYA</th></tr>
<tr>${allColumns.map(() => `<th ${th}>BPJS</th><th ${th}>UMUM</th>`).join("")}</tr>
${body}
${row(table.grandTotal, "background:#e5e7eb;font-weight:bold")}
</table></body></html>`
}

export function downloadExcel(html: string, filename: string) {
  const url = URL.createObjectURL(
    new Blob(["﻿", html], { type: "application/vnd.ms-excel" })
  )
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

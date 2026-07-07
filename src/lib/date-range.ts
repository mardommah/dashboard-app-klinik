function toSqlDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Rolling 7-day window: today-6 .. today (inclusive). */
export function last7Days(): { start: string; end: string } {
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - 6)
  return { start: toSqlDate(start), end: toSqlDate(end) }
}

export function today(): string {
  return toSqlDate(new Date())
}

/** Semua tanggal dlm rentang 7 hari terakhir, urut, format ISO (yyyy-mm-dd). Dipakai utk isi bar chart yg tanggalnya nol kunjungan (biar tetap muncul, bukan hilang). */
export function last7DaysList(): string[] {
  const { start } = last7Days()
  const startDate = new Date(start)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startDate)
    d.setDate(d.getDate() + i)
    return toSqlDate(d)
  })
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" })
}

import { describe, expect, it } from "vitest"
import { dashboardSummary, pivotSummary } from "@/lib/insight"
import type { PivotTable } from "@/lib/analisis"

const line = (label: string, a: number, b: number) => ({
  label,
  cells: [
    { BPJS: a, UMUM: 0 },
    { BPJS: b, UMUM: 0 },
  ],
  total: { BPJS: a + b, UMUM: 0 },
})

describe("pivotSummary", () => {
  it("menandai tren turun sebagai peringatan", () => {
    const anak = { ...line("Anak", 10, 5), dokter: [] }
    const gigi = { ...line("Gigi", 10, 4), dokter: [] }
    const table: PivotTable = {
      groups: [anak, gigi],
      grandTotal: line("TOTAL", 20, 9),
    }
    const s = pivotSummary(table, ["Jan", "Feb"], false)
    expect(s.map((x) => x.label)).toEqual([
      "Tren",
      "Poli terbesar",
      "Naik / turun",
      "Cara bayar",
    ])
    expect(s[2].warn).toBe(true)
    expect(s[3].lines[0]).toMatch(/^BPJS 100%/)
  })
})

describe("dashboardSummary", () => {
  it("memisah tren dan penjamin", () => {
    const days = [
      { label: "1 Mei", BPJS: 10, lain: 10 },
      { label: "2 Mei", BPJS: 5, lain: 5 },
      { label: "3 Mei", BPJS: 1, lain: 0 },
    ]
    const s = dashboardSummary(days, [{ nama: "Hipertensi", total: 9 }], [])
    expect(s.map((x) => x.label)).toEqual([
      "Tren harian",
      "Penjamin",
      "Diagnosa",
    ])
    expect(s[0].warn).toBe(true)
    expect(s[1].lines[0]).toContain("non-BPJS")
  })
})

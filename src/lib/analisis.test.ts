import { describe, expect, it, vi } from "vitest"
import {
  formatTanggal,
  horizontalColumns,
  monthEnd,
  pctChange,
  periodNames,
  pivotKunjungan,
  shiftYears,
  tahunList,
  topN,
  vertikalRanges,
} from "@/lib/analisis"
import type { KunjunganRangeRow } from "@/lib/analisis"
import { hashPassword, verifyCredentials } from "@/lib/password"
import { clearFailures, isLocked, recordFailure } from "@/lib/session"

describe("rentang tanggal", () => {
  it("bulanan, rentang custom dipotong di kolom awal & akhir", () => {
    const { columns, ranges } = horizontalColumns(
      "2026-01-15",
      "2026-03-10",
      "bulan"
    )
    expect(columns).toEqual(["Jan", "Feb", "Mar"])
    expect(ranges).toEqual([
      ["2026-01-15", "2026-01-31"],
      ["2026-02-01", "2026-02-28"],
      ["2026-03-01", "2026-03-10"],
    ])
  })

  it("kuartal & semester, lintas tahun diberi label tahun", () => {
    expect(
      horizontalColumns("2025-11-01", "2026-02-15", "kuartal").columns
    ).toEqual(["Q4 2025", "Q1 2026"])
    expect(
      horizontalColumns("2026-01-01", "2026-12-31", "semester").ranges
    ).toEqual([
      ["2026-01-01", "2026-06-30"],
      ["2026-07-01", "2026-12-31"],
    ])
  })

  it("tahunan: satu kolom per tahun, dipotong ke rentang", () => {
    expect(horizontalColumns("2024-03-01", "2026-02-10", "tahun")).toEqual({
      columns: ["2024", "2025", "2026"],
      ranges: [
        ["2024-03-01", "2024-12-31"],
        ["2025-01-01", "2025-12-31"],
        ["2026-01-01", "2026-02-10"],
      ],
    })
    expect(vertikalRanges("tahun", 0, [2025])).toEqual([
      ["2025-01-01", "2025-12-31"],
    ])
  })

  it("vertikal: periode sama tiap tahun", () => {
    expect(vertikalRanges("kuartal", 1, [2024, 2025])).toEqual([
      ["2024-04-01", "2024-06-30"],
      ["2025-04-01", "2025-06-30"],
    ])
  })

  it("shiftYears & kabisat", () => {
    expect(shiftYears([["2024-02-29", "2024-03-05"]], -1)).toEqual([
      ["2023-02-28", "2023-03-05"],
    ])
    expect(monthEnd(2024, 2)).toBe("2024-02-29")
    expect(formatTanggal("2026-01-05")).toBe("5 Jan 2026")
  })
})

describe("pivot & helper", () => {
  const rows: KunjunganRangeRow[] = [
    {
      idx: 0,
      nm_poli: "POLI ANAK",
      nm_dokter: "dr. A",
      bayar: "UMUM",
      jumlah: 5,
    },
    {
      idx: 0,
      nm_poli: "POLI ANAK",
      nm_dokter: "dr. B",
      bayar: "BPJS",
      jumlah: 3,
    },
    { idx: 1, nm_poli: "LAB", nm_dokter: "dr. C", bayar: "UMUM", jumlah: 7 },
  ]

  it("pivot poli > dokter", () => {
    const t = pivotKunjungan(rows, 2)
    expect(t.groups.map((g) => g.label)).toEqual(["LAB", "POLI ANAK"])
    expect(t.groups[1].dokter).toHaveLength(2)
    expect(t.grandTotal.cells).toEqual([
      { BPJS: 3, UMUM: 5 },
      { BPJS: 0, UMUM: 7 },
    ])
  })

  it("topN gabung per kolom & urut total", () => {
    const top = topN(
      [
        { idx: 0, kode: "A", nama: "a", jumlah: 2 },
        { idx: 1, kode: "A", nama: "a", jumlah: 3 },
        { idx: 0, kode: "B", nama: "b", jumlah: 9 },
        { idx: 1, kode: "C", nama: "c", jumlah: 1 },
      ],
      2,
      2
    )
    expect(top.map((t) => [t.kode, t.total])).toEqual([
      ["B", 9],
      ["A", 5],
    ])
    expect(top[1].counts).toEqual([2, 3])
  })

  it("nama periode, pctChange, tahunList", () => {
    expect(periodNames("kuartal")[0]).toBe("Kuartal 1 (Jan–Mar)")
    expect(pctChange(15, 10)).toBe(50)
    expect(pctChange(5, 0)).toBeNull()
    expect(tahunList(2026)).toEqual([2023, 2024, 2025, 2026])
  })
})

describe("password", () => {
  it("verifikasi hash scrypt", async () => {
    const users = `admin:${hashPassword("rahasia")},lain:${hashPassword("x")}`
    expect(await verifyCredentials("admin", "rahasia", users)).toBe(true)
    expect(await verifyCredentials("admin", "salah", users)).toBe(false)
    expect(await verifyCredentials("lain", "rahasia", users)).toBe(false)
    expect(await verifyCredentials("tidakada", "rahasia", users)).toBe(false)
    expect(await verifyCredentials("admin", "rahasia", "")).toBe(false)
  })
})

describe("rate limit login", () => {
  it("kunci username setelah 5 gagal, buka lagi setelah 15 menit", () => {
    vi.useFakeTimers()
    for (let i = 0; i < 4; i++) recordFailure("u1")
    expect(isLocked("u1")).toBe(false)
    recordFailure("u1")
    expect(isLocked("u1")).toBe(true)
    vi.advanceTimersByTime(15 * 60 * 1000 + 1)
    expect(isLocked("u1")).toBe(false)
    vi.useRealTimers()
  })

  it("spam key acak tidak menghapus lock aktif", () => {
    for (let i = 0; i < 5; i++) recordFailure("user:target")
    expect(isLocked("user:target")).toBe(true)
    for (let i = 0; i < 10_001; i++) recordFailure(`user:junk${i}`)
    expect(isLocked("user:target")).toBe(true)
    clearFailures("user:target")
  })

  it("kunci IP setelah 20 gagal", () => {
    for (let i = 0; i < 19; i++) recordFailure("ip:1.2.3.4")
    expect(isLocked("ip:1.2.3.4")).toBe(false)
    recordFailure("ip:1.2.3.4")
    expect(isLocked("ip:1.2.3.4")).toBe(true)
    clearFailures("ip:1.2.3.4")
    expect(isLocked("ip:1.2.3.4")).toBe(false)
  })
})

describe("export excel", () => {
  it("header bertingkat, total & escape HTML", async () => {
    const { pivotToExcelHtml } = await import("@/lib/export-excel")
    const t = pivotKunjungan(
      [
        {
          idx: 0,
          nm_poli: "POLI <A&B>",
          nm_dokter: "dr. X",
          bayar: "BPJS",
          jumlah: 4,
        },
      ],
      2
    )
    const html = pivotToExcelHtml(t, ["JAN", "FEB"], "Judul", "Sub")
    expect(html).toContain('<th colspan="2"')
    expect(html).toContain("POLI &lt;A&amp;B&gt;")
    expect(html).toContain("TOTAL SELURUHNYA")
    expect(html.match(/<th [^>]*>BPJS<\/th>/g)).toHaveLength(3)
  })
})

describe("insight", () => {
  it("trend: abaikan kolom berjalan & sebut dominasi", async () => {
    const { trendInsight } = await import("@/lib/insight")
    const lines = trendInsight(
      ["Jan", "Feb", "Mar"],
      [
        { BPJS: 60, UMUM: 40 },
        { BPJS: 100, UMUM: 50 },
        { BPJS: 5, UMUM: 0 },
      ],
      true
    )
    expect(lines[0]).toBe("Tertinggi di Feb (150), terendah di Jan (100).")
    expect(lines[1]).toBe("Feb dibanding Jan: naik 50%.")
    expect(lines.at(-1)).toContain("Mar masih berjalan")
  })

  it("top list & kosong", async () => {
    const { topListInsight, trendInsight } = await import("@/lib/insight")
    expect(
      topListInsight(
        [{ kode: "A", nama: "Flu", counts: [3], total: 3 }],
        "pasien"
      )[0]
    ).toBe("Terbanyak: Flu (3 pasien, 100%).")
    expect(trendInsight(["Jan"], [{ BPJS: 0, UMUM: 0 }], false)).toEqual([
      "Belum ada kunjungan pada periode ini.",
    ])
  })
})

describe("insight ikut filter", () => {
  it("filter 1 poli: ranking dokter, bukan 'paling ramai 100%'", async () => {
    const { poliInsight } = await import("@/lib/insight")
    const t = pivotKunjungan(
      [
        {
          idx: 0,
          nm_poli: "POLI ANAK",
          nm_dokter: "dr. A",
          bayar: "UMUM",
          jumlah: 6,
        },
        {
          idx: 0,
          nm_poli: "POLI ANAK",
          nm_dokter: "dr. B",
          bayar: "BPJS",
          jumlah: 4,
        },
      ],
      1
    )
    expect(poliInsight(t)).toEqual([
      "POLI ANAK: 10 kunjungan dari 2 dokter, BPJS 40%.",
      "Dokter terbanyak dr. A: 6 (60%).",
    ])
  })

  it("filter 1 dokter", async () => {
    const { poliInsight } = await import("@/lib/insight")
    const t = pivotKunjungan(
      [{ idx: 0, nm_poli: "P", nm_dokter: "dr. A", bayar: "BPJS", jumlah: 3 }],
      1
    )
    expect(poliInsight(t)).toEqual(["dr. A: 3 kunjungan, BPJS 100%."])
  })
})

describe("linearTrend", () => {
  it("garis lurus sempurna & abaikan titik terakhir", async () => {
    const { linearTrend } = await import("@/lib/analisis")
    expect(linearTrend([10, 20, 30])).toEqual([10, 20, 30])
    expect(linearTrend([10, 20, 30, 1], 3)).toEqual([10, 20, 30, 40])
    expect(linearTrend([5])).toBeNull()
  })
})

describe("fullColumnLabel", () => {
  it("nama bulan/kuartal/semester lengkap", async () => {
    const { fullColumnLabel } = await import("@/lib/analisis")
    expect(fullColumnLabel("Jun")).toBe("Juni")
    expect(fullColumnLabel("Des 2025")).toBe("Desember 2025")
    expect(fullColumnLabel("Q1")).toBe("Kuartal 1")
    expect(fullColumnLabel("S2 2025")).toBe("Semester 2 2025")
    expect(fullColumnLabel("2024")).toBe("2024")
  })
})

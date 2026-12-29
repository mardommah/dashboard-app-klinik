import { describe, expect, it } from "vitest"
import { pivotKunjungan } from "@/lib/analisis"
import type { TopItem } from "@/lib/analisis"
import { chartSheet, toSheets } from "@/lib/export-excel"
import { PDF_MAX_ROWS, limitRows, splitColumns, toPdf } from "@/lib/export-pdf"
import { buildReport } from "@/lib/report"
import type {
  ContentProps,
  Topik,
} from "@/components/analisis/analisis-content"

const item = (kode: string, counts: number[]): TopItem => ({
  kode,
  nama: `Nama ${kode}`,
  counts,
  total: counts.reduce((a, n) => a + n, 0),
})

function view(topik: Topik, n = 2): ContentProps {
  const counts = Array.from({ length: n }, (_, i) => i + 1)
  const list = [item("A", counts), item("B", counts)]
  const long = Array.from({ length: 80 }, (_, i) => item(`X${i}`, counts))
  const rows = counts.flatMap((_, idx) => [
    {
      idx,
      nm_poli: "Poli Anak",
      nm_dokter: "dr. X",
      bayar: "BPJS" as const,
      jumlah: 4,
    },
    {
      idx,
      nm_poli: "Poli Anak",
      nm_dokter: "dr. X",
      bayar: "UMUM" as const,
      jumlah: 1,
    },
  ])
  const umur = [
    { kelompok: "0–5 th", jk: "L", jumlah: 3 },
    { kelompok: "0–5 th", jk: "P", jumlah: 1 },
    { kelompok: "Tidak valid", jk: "L", jumlah: 9 },
  ]
  return {
    topik,
    mode: "horizontal",
    lastPartial: true,
    columns: counts.map((c) => `P${c}`),
    table: pivotKunjungan(rows, n),
    ranapTable: pivotKunjungan([], n),
    previousTotal: { BPJS: 4, UMUM: 0 },
    previousRanapTotal: { BPJS: 0, UMUM: 0 },
    periodLabel: "1 Jan 2026 s.d. 28 Feb 2026",
    scope: "Semua poli",
    chartTitle: "",
    compareLabel: "vs periode sama tahun lalu",
    extra: {
      gender: [item("L", counts), item("P", counts)],
      umurGender: umur,
      umurGenderRanap: [],
      diagnosaRajal: long,
      diagnosaRanap: [],
      obatResep: long,
      obatResepRanap: list,
      obatJual: list,
      farmasi: [item("RInap", counts)],
      kecamatan: list,
      perujuk: list,
      sepKlinik: list,
      sepPoli: list,
      kabupaten: list,
      poliKecamatan: ["A", "B", "C", "D", "E", "F", "G"].map((k, i) => ({
        poli: "Poli Anak",
        kecamatan: k,
        jumlah: 10 - i,
      })),
    },
  }
}

const TOPIKS: Topik[] = ["kunjungan", "demografi", "wilayah", "bpjs", "farmasi"]
const report = (topik: Topik, n?: number) =>
  buildReport(view(topik, n), "Analisis", "Semua poli")
const table = (topik: Topik, sheet: string, n?: number) =>
  report(topik, n).tables.find((t) => t.sheet === sheet)!

describe("laporan unduhan", () => {
  it.each(TOPIKS)("%s: bentuk tabel konsisten & nama sheet sah", (topik) => {
    const { tables } = report(topik)
    expect(tables.length).toBeGreaterThan(2)
    expect(new Set(tables.map((t) => t.sheet)).size).toBe(tables.length)
    for (const t of tables) {
      expect(t.sheet).toMatch(/^[^[\]:*?/\\]{1,31}$/)
      for (const r of t.rows) {
        expect(r.labels).toHaveLength(t.labels.length)
        expect(r.values.map((v) => v.length)).toEqual(
          t.columns.map((c) => c.sub?.length ?? 1)
        )
      }
    }
  })

  it("KPI: perubahan dihitung, pembanding nol jadi kosong", () => {
    const rows = table("kunjungan", "Ringkasan").rows
    expect(rows[1].values).toEqual([[10], [4], [1.5]])
    expect(rows[2].values).toEqual([[0], [0], [null]])
  })

  it("umur tidak valid tidak ikut total, tapi disebut di catatan", () => {
    const t = table("demografi", "Umur Rawat Jalan")
    expect(t.rows.at(-1)?.values).toEqual([[3], [1], [4], [1]])
    expect(t.note).toContain("9 kunjungan")
  })

  it("kecamatan di luar 5 besar digabung ke Lainnya", () => {
    const t = table("wilayah", "Kecamatan per Poli")
    expect(t.columns.map((c) => c.label)).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "Lainnya",
      "Total",
    ])
    expect(t.rows[0].values.slice(-2)).toEqual([[9], [49]])
  })
})

describe("export excel", () => {
  it("semua baris sama lebar & file xlsx terbentuk", async () => {
    const { default: write } = await import("write-excel-file/universal")
    for (const topik of TOPIKS) {
      const sheets = toSheets(report(topik))
      for (const s of sheets) {
        for (const r of s.data.slice(3).filter((x) => x.length > 1))
          expect(r).toHaveLength(s.columns.length)
      }
      const blob = await write(sheets).toBlob()
      const head = new Uint8Array(await blob.arrayBuffer()).slice(0, 2)
      expect([...head]).toEqual([0x50, 0x4b]) // "PK": arsip zip
    }
  })
})

describe("export pdf", () => {
  it("kolom banyak dipecah tanpa ada yang hilang", () => {
    const t = table("kunjungan", "Poli & Dokter", 24)
    const parts = splitColumns(t)
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.flatMap((p) => p.columns)).toEqual(t.columns)
    expect(parts.flatMap((p) => p.rows[0].values)).toEqual(t.rows[0].values)
  })

  it("daftar panjang dipotong dengan keterangan, TOTAL tetap semua item", () => {
    const t = table("farmasi", "Obat Resep Rawat Jalan")
    const cut = limitRows(t)
    expect(cut.rows).toHaveLength(PDF_MAX_ROWS + 1)
    expect(cut.rows.at(-1)).toEqual(t.rows.at(-1))
    expect(cut.note).toContain("50 teratas dari 80 item")
  })

  it.each(TOPIKS)("%s: PDF terbentuk", async (topik) => {
    const doc = await toPdf(report(topik, 12))
    expect(doc.output().startsWith("%PDF-")).toBe(true)
  })
})

describe("diagram di laporan", () => {
  // PNG 1x1
  const png = Uint8Array.from(
    atob(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    ),
    (c) => c.charCodeAt(0)
  ).buffer
  const charts = [
    { title: "A", png, width: 640, height: 500 },
    { title: "B", png, width: 640, height: 500 },
    { title: "C", png, width: 1300, height: 400 },
  ]

  it("Excel: sheet Diagram berisi semua gambar, tidak bertumpuk", async () => {
    const sheets = toSheets({ ...report("bpjs"), charts })
    expect(sheets[1].sheet).toBe("Diagram")
    const { images } = chartSheet(charts)
    expect(images).toHaveLength(3)
    images.slice(1).forEach((img, i) => {
      const before = images[i]
      expect(img.anchor.row).toBeGreaterThan(
        before.anchor.row + before.height / 20
      )
    })
    const { default: write } = await import("write-excel-file/universal")
    const blob = await write(sheets).toBlob()
    expect(new TextDecoder().decode(await blob.arrayBuffer())).toContain(
      "xl/media/"
    )
  })

  it("PDF: tiap diagram jadi gambar", async () => {
    const out = (await toPdf({ ...report("bpjs"), charts })).output()
    expect(out).toContain("/Subtype /Image")
  })
})

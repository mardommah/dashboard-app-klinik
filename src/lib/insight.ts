import { KELOMPOK_UMUR, totalOf } from "@/lib/analisis"
import type { Cell, PivotTable, TopItem, UmurGenderRow } from "@/lib/analisis"

// Brief otomatis berbasis aturan (bukan AI): kalimat singkat dari angka yang sudah tampil di diagram.

const fmt = (n: number) => Math.round(n).toLocaleString("id-ID")
const pct = (part: number, whole: number) =>
  whole === 0 ? 0 : (part / whole) * 100
const fmtPct = (n: number) =>
  `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`

function changeText(from: number, to: number): string {
  if (from === 0) return "tidak bisa dibandingkan (awal periode nol)"
  const c = ((to - from) / from) * 100
  if (Math.abs(c) < 1) return "relatif stabil"
  return `${c > 0 ? "naik" : "turun"} ${fmtPct(Math.abs(c))}`
}

/** Naik/turun antara kolom pertama & kolom lengkap terakhir: total + item yg paling naik/turun.
 * Kolom berjalan (`lastPartial`) diabaikan supaya tidak terbaca "turun" padahal belum selesai. */
export function changeInsight(
  items: { nama: string; counts: number[] }[],
  columns: string[],
  lastPartial: boolean,
  unit: string
): string[] {
  const n =
    lastPartial && columns.length > 1 ? columns.length - 1 : columns.length
  if (n < 2 || items.length === 0) return []
  const a = 0
  const b = n - 1
  const sum = (i: number) => items.reduce((t, it) => t + (it.counts[i] ?? 0), 0)
  const lines = [
    `Total ${columns[b]} dibanding ${columns[a]}: ${changeText(sum(a), sum(b))} (${fmt(sum(a))} → ${fmt(sum(b))} ${unit}).`,
  ]
  const diff = (it: (typeof items)[number]) =>
    (it.counts[b] ?? 0) - (it.counts[a] ?? 0)
  const up = items.reduce((x, it) => (diff(it) > diff(x) ? it : x))
  const down = items.reduce((x, it) => (diff(it) < diff(x) ? it : x))
  const detail = (it: (typeof items)[number]) =>
    `${it.nama} (${fmt(it.counts[a] ?? 0)} → ${fmt(it.counts[b] ?? 0)}, ${diff(it) > 0 ? "+" : "−"}${fmt(Math.abs(diff(it)))})`
  if (diff(up) > 0) lines.push(`Naik paling besar: ${detail(up)}.`)
  if (diff(down) < 0) lines.push(`Turun paling besar: ${detail(down)}.`)
  return lines
}

/** Tren kunjungan BPJS/Umum per kolom. `lastPartial`: kolom terakhir belum lengkap (periode berjalan). */
export function trendInsight(
  columns: string[],
  cells: Cell[],
  lastPartial: boolean
): string[] {
  const total = cells.reduce((a, c) => a + totalOf(c), 0)
  if (total === 0) return ["Belum ada kunjungan pada periode ini."]
  const lines: string[] = []
  // Kolom berjalan tidak dipakai untuk puncak/terendah/perbandingan supaya tidak menyesatkan.
  const n = lastPartial && cells.length > 1 ? cells.length - 1 : cells.length
  const idx = Array.from({ length: n }, (_, i) => i)
  if (n > 1) {
    const hi = idx.reduce(
      (b, i) => (totalOf(cells[i]) > totalOf(cells[b]) ? i : b),
      0
    )
    const lo = idx.reduce(
      (b, i) => (totalOf(cells[i]) < totalOf(cells[b]) ? i : b),
      0
    )
    lines.push(
      `Tertinggi di ${columns[hi]} (${fmt(totalOf(cells[hi]))}), terendah di ${columns[lo]} (${fmt(totalOf(cells[lo]))}).`
    )
    lines.push(
      `${columns[n - 1]} dibanding ${columns[0]}: ${changeText(totalOf(cells[0]), totalOf(cells[n - 1]))}.`
    )
  }
  const bpjs = cells.reduce((a, c) => a + c.BPJS, 0)
  const share = pct(bpjs, total)
  lines.push(
    `BPJS ${fmtPct(share)} dan Umum ${fmtPct(100 - share)} dari ${fmt(total)} kunjungan; ${
      share >= 50 ? "pasien BPJS" : "pasien Umum"
    } mendominasi.`
  )
  if (lastPartial && cells.length > 1) {
    lines.push(
      `${columns[cells.length - 1]} masih berjalan, belum ikut dibandingkan.`
    )
  }
  return lines
}

export function poliInsight(table: PivotTable): string[] {
  const grand = totalOf(table.grandTotal.total)
  if (grand === 0 || table.groups.length === 0) return []
  // Filter 1 poli: bandingkan dokternya. Filter 1 dokter: cukup ringkas porsi BPJS/Umum.
  if (table.groups.length === 1) {
    const poli = table.groups[0]
    const dokter = [...poli.dokter].sort(
      (a, b) => totalOf(b.total) - totalOf(a.total)
    )
    const bpjs = fmtPct(pct(poli.total.BPJS, grand))
    if (dokter.length <= 1) {
      return [
        `${dokter[0]?.label ?? poli.label}: ${fmt(grand)} kunjungan, BPJS ${bpjs}.`,
      ]
    }
    const top = dokter[0]
    return [
      `${poli.label}: ${fmt(grand)} kunjungan dari ${dokter.length} dokter, BPJS ${bpjs}.`,
      `Dokter terbanyak ${top.label}: ${fmt(totalOf(top.total))} (${fmtPct(pct(totalOf(top.total), grand))}).`,
    ]
  }
  const sorted = [...table.groups].sort(
    (a, b) => totalOf(b.total) - totalOf(a.total)
  )
  const top = sorted[0]
  const lines = [
    `${top.label} paling ramai: ${fmt(totalOf(top.total))} kunjungan (${fmtPct(pct(totalOf(top.total), grand))}).`,
  ]
  if (sorted.length > 3) {
    const top3 = sorted.slice(0, 3).reduce((a, g) => a + totalOf(g.total), 0)
    lines.push(
      `3 poli teratas menyumbang ${fmtPct(pct(top3, grand))} dari ${sorted.length} poli.`
    )
  }
  // Poli besar (>= 5% kunjungan) dengan porsi BPJS paling tinggi & paling rendah.
  const big = sorted.filter((g) => totalOf(g.total) >= grand * 0.05)
  if (big.length > 1) {
    const share = (g: (typeof big)[number]) =>
      pct(g.total.BPJS, totalOf(g.total))
    const mostBpjs = big.reduce((b, g) => (share(g) > share(b) ? g : b))
    const mostUmum = big.reduce((b, g) => (share(g) < share(b) ? g : b))
    if (mostBpjs !== mostUmum) {
      lines.push(
        `Porsi BPJS tertinggi di ${mostBpjs.label} (${fmtPct(share(mostBpjs))}), pasien Umum terbanyak di ${mostUmum.label} (${fmtPct(100 - share(mostUmum))}).`
      )
    }
  }
  return lines
}

/** Gender / farmasi: porsi tiap seri dan seri terbesar. */
export function seriesInsight(
  items: TopItem[],
  labels: Record<string, string>,
  unit: string
): string[] {
  const grand = items.reduce((a, i) => a + i.total, 0)
  if (grand === 0) return []
  const sorted = [...items]
    .filter((i) => labels[i.kode])
    .sort((a, b) => b.total - a.total)
  const first = sorted.at(0)
  const second = sorted.at(1)
  if (!first) return []
  const lines = [
    `${labels[first.kode]} terbesar: ${fmt(first.total)} ${unit} (${fmtPct(pct(first.total, grand))}).`,
  ]
  if (second && second.total > 0) {
    lines.push(
      `Rasio ${labels[first.kode]} : ${labels[second.kode]} = ${(first.total / second.total).toLocaleString("id-ID", { maximumFractionDigits: 1 })} : 1.`
    )
  }
  return lines
}

export function ageInsight(rows: UmurGenderRow[]): string[] {
  const sum = (k: string, jk?: string) =>
    rows
      .filter((r) => r.kelompok === k && (!jk || r.jk === jk))
      .reduce((a, r) => a + r.jumlah, 0)
  const groups = KELOMPOK_UMUR.map((k) => ({
    k,
    total: sum(k),
    L: sum(k, "L"),
    P: sum(k, "P"),
  }))
  const grand = groups.reduce((a, g) => a + g.total, 0)
  if (grand === 0) return []
  const top = groups.reduce((b, g) => (g.total > b.total ? g : b))
  const lines = [
    `Kelompok umur terbanyak ${top.k}: ${fmt(top.total)} kunjungan (${fmtPct(pct(top.total, grand))}), didominasi ${
      top.P >= top.L ? "perempuan" : "laki-laki"
    } (${fmtPct(pct(Math.max(top.P, top.L), top.total))}).`,
  ]
  const anak = groups.slice(0, 2).reduce((a, g) => a + g.total, 0)
  const lansia = groups.slice(-2).reduce((a, g) => a + g.total, 0)
  lines.push(
    `Anak (0–11 th) ${fmtPct(pct(anak, grand))}, usia > 55 th ${fmtPct(pct(lansia, grand))}.`
  )
  return lines
}

/** Top list diagnosa/obat. `items` = daftar lengkap (bukan hanya 10). */
export function topListInsight(items: TopItem[], unit: string): string[] {
  const grand = items.reduce((a, i) => a + i.total, 0)
  if (grand === 0) return []
  const top10 = items.slice(0, 10).reduce((a, i) => a + i.total, 0)
  const lines = [
    `Terbanyak: ${items[0].nama} (${fmt(items[0].total)} ${unit}, ${fmtPct(pct(items[0].total, grand))}).`,
  ]
  if (items.length > 10) {
    lines.push(
      `10 teratas mencakup ${fmtPct(pct(top10, grand))} dari ${fmt(items.length)} item.`
    )
  }
  return lines
}

export interface SummaryItem {
  label: string
  lines: string[]
  warn?: boolean // tampil merah (tren turun)
}

/** 4 insight "Hasil analisis singkat" di bawah tabel pivot (DESIGN.md §7), dihitung dari tabel yang tampil. */
export function pivotSummary(
  table: PivotTable,
  columns: string[],
  lastPartial: boolean
): SummaryItem[] {
  const trend = trendInsight(columns, table.grandTotal.cells, lastPartial)
  const poli = poliInsight(table)
  const change = changeInsight(
    table.groups.map((g) => ({ nama: g.label, counts: g.cells.map(totalOf) })),
    columns,
    lastPartial,
    "kunjungan"
  )
  const isBayar = (l: string) =>
    l.startsWith("BPJS ") || l.startsWith("Porsi BPJS")
  return [
    { label: "Tren", lines: trend.filter((l) => !isBayar(l)) },
    { label: "Poli terbesar", lines: poli.filter((l) => !isBayar(l)) },
    {
      label: "Naik / turun",
      lines: change,
      warn: change[0]?.includes(": turun"),
    },
    { label: "Cara bayar", lines: [...trend, ...poli].filter(isBayar) },
  ].filter((s) => s.lines.length > 0)
}

/** 4 insight dashboard (DESIGN.md §7): Tren harian · Penjamin · Diagnosa · Profil pasien.
 * `days`: kunjungan rawat jalan per hari (hari terakhir = hari ini, masih berjalan). */
export function dashboardSummary(
  days: { label: string; BPJS: number; lain: number }[],
  diagnosa: { nama: string; total: number }[],
  umurGender: UmurGenderRow[]
): SummaryItem[] {
  const trend = trendInsight(
    days.map((d) => d.label),
    days.map((d) => ({ BPJS: d.BPJS, UMUM: d.lain })),
    true
  ).map((l) => l.replace(/Umum (\d)/, "non-BPJS $1"))
  const isBayar = (l: string) => l.startsWith("BPJS ")
  const change = trend.find((l) => l.includes(" dibanding "))
  return [
    {
      label: "Tren harian",
      lines: trend.filter((l) => !isBayar(l)),
      warn: change?.includes(": turun"),
    },
    { label: "Penjamin", lines: trend.filter(isBayar) },
    {
      label: "Diagnosa",
      lines: topListInsight(
        diagnosa.map((d) => ({
          kode: d.nama,
          nama: d.nama,
          counts: [],
          total: d.total,
        })),
        "pasien"
      ).slice(0, 1),
    },
    { label: "Profil pasien", lines: ageInsight(umurGender) },
  ].filter((s) => s.lines.length > 0)
}

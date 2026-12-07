export const fmt = (n: number) => Math.round(n).toLocaleString("id-ID")

export const pct = (part: number, whole: number) =>
  whole === 0 ? 0 : (part / whole) * 100

export const fmtPct = (n: number) =>
  `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`

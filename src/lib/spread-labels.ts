/** Geser posisi label sesedikit mungkin supaya jarak antar label >= `gap` dan tidak lewat `max`.
 * Urutan hasil sama dengan urutan masukan. */
export function spreadLabels(ys: number[], gap: number, max: number) {
  const order = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b])
  // Label yang bentrok digabung jadi satu kelompok, dipusatkan di rata-rata posisi aslinya.
  const groups: { start: number; items: number[] }[] = []
  const place = (items: number[]) => {
    const mean = items.reduce((a, i) => a + ys[i], 0) / items.length
    const span = (items.length - 1) * gap
    return { start: Math.min(mean - span / 2, max - span), items }
  }
  for (const i of order) {
    let group = place([i])
    for (;;) {
      const prev = groups.at(-1)
      if (!prev || prev.start + prev.items.length * gap <= group.start) break
      groups.pop()
      group = place([...prev.items, ...group.items])
    }
    groups.push(group)
  }
  const out = [...ys]
  for (const g of groups)
    g.items.forEach((i, n) => {
      out[i] = g.start + n * gap
    })
  return out
}

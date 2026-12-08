import { useRef, useState } from "react"
import { List, X } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { TopItem } from "@/lib/analisis"
import { fmt, pct, fmtPct } from "@/components/analisis/format"
import { InsightBox } from "@/components/analisis/insight-box"

/** Daftar top-N (diagnosa/obat). Lebih dari satu kolom: angka per kolom muncul kecil di bawah nama. */
export function TopListCard({
  title,
  items,
  columns,
  unit,
  color,
  insight,
  headerExtra,
}: {
  title: string
  items: TopItem[]
  columns: string[]
  unit: string
  color: string
  insight?: string[]
  headerExtra?: React.ReactNode // tombol tambahan di header, mis. ganti ke tampilan diagram
}) {
  const top = items.slice(0, 10)
  const max = Math.max(1, ...top.map((i) => i.total))
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {headerExtra}
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        {items.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Tidak ada data.
          </p>
        )}
        {top.map((it, rank) => (
          <div key={it.kode} className="flex flex-col gap-1 text-sm">
            <div className="flex items-baseline gap-2">
              <span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">
                {rank + 1}.
              </span>
              <span
                className="min-w-0 flex-1 truncate"
                title={`${it.kode} · ${it.nama}`}
              >
                {it.nama}
              </span>
              <span className="font-semibold tabular-nums">
                {fmt(it.total)}
              </span>
            </div>
            <div className="ml-7 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct(it.total, max)}%`, background: color }}
              />
            </div>
            {columns.length > 1 && columns.length <= 6 && (
              <div className="ml-7 flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
                {columns.map((c, i) => (
                  <span key={c}>
                    {c}: {fmt(it.counts[i])}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">Satuan: {unit}</p>
          {items.length > 0 && (
            <FullListDialog
              title={title}
              items={items}
              columns={columns}
              unit={unit}
            />
          )}
        </div>
        <InsightBox lines={insight} />
      </CardContent>
    </Card>
  )
}

/** Tombol + dialog berisi seluruh daftar (bukan hanya 10 teratas), dengan pencarian. */
export function FullListDialog({
  title,
  items,
  columns,
  unit,
}: {
  title: string
  items: TopItem[]
  columns: string[]
  unit: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState("")
  const grand = items.reduce((a, i) => a + i.total, 0)
  const needle = q.trim().toLowerCase()
  const shown = items
    .map((it, i) => ({ it, rank: i + 1 }))
    .filter(
      ({ it }) =>
        !needle || `${it.kode} ${it.nama}`.toLowerCase().includes(needle)
    )
  const showColumns = columns.length > 1

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium hover:bg-muted"
      >
        <List className="size-3.5" />
        Lihat data lengkap ({fmt(items.length)})
      </button>
      <dialog
        ref={ref}
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto w-[min(64rem,95vw)] rounded-xl bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/40"
      >
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <div>
              <h2 className="font-semibold">
                {title.replace(/^Top 10 /, "")} · Data Lengkap
              </h2>
              <p className="text-xs text-muted-foreground">
                {fmt(items.length)} item · total {fmt(grand)} {unit}
              </p>
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Tutup"
              className="rounded-md p-1 hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="px-4 pt-3">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari kode atau nama..."
              className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>
          <div className="overflow-auto px-4 pb-4">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Kode</th>
                  <th className="py-2 pr-2">Nama</th>
                  {showColumns &&
                    columns.map((c) => (
                      <th
                        key={c}
                        className="py-2 pr-2 text-right whitespace-nowrap"
                      >
                        {c}
                      </th>
                    ))}
                  <th className="py-2 pr-2 text-right">Total</th>
                  <th className="py-2 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ it, rank }) => (
                  <tr key={it.kode} className="border-b last:border-b-0">
                    <td className="py-1.5 pr-2 text-muted-foreground tabular-nums">
                      {rank}
                    </td>
                    <td className="py-1.5 pr-2 whitespace-nowrap">{it.kode}</td>
                    <td className="py-1.5 pr-2">{it.nama}</td>
                    {showColumns &&
                      it.counts.map((n, i) => (
                        <td
                          key={columns[i]}
                          className="py-1.5 pr-2 text-right tabular-nums"
                        >
                          {fmt(n)}
                        </td>
                      ))}
                    <td className="py-1.5 pr-2 text-right font-semibold tabular-nums">
                      {fmt(it.total)}
                    </td>
                    <td className="py-1.5 text-right text-muted-foreground tabular-nums">
                      {fmtPct(pct(it.total, grand))}
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr>
                    <td
                      colSpan={columns.length + 5}
                      className="py-6 text-center text-muted-foreground"
                    >
                      Tidak ditemukan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </dialog>
    </>
  )
}

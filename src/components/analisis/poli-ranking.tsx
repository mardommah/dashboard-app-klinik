import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { totalOf } from "@/lib/analisis"
import type { Cell, PivotLine, PivotTable } from "@/lib/analisis"
import { cn } from "@/lib/utils"
import { fmt, pct, fmtPct } from "@/components/analisis/format"
import { InsightBox } from "@/components/analisis/insight-box"

function SplitBar({ total, max }: { total: Cell; max: number }) {
  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        style={{
          width: `${pct(total.BPJS, max)}%`,
          background: "var(--chart-bpjs)",
        }}
      />
      <div
        style={{
          width: `${pct(total.UMUM, max)}%`,
          background: "var(--chart-umum)",
        }}
      />
    </div>
  )
}

function RankRow({
  line,
  grand,
  max,
  sub,
}: {
  line: PivotLine
  grand: number
  max: number
  sub?: boolean
}) {
  const t = totalOf(line.total)
  return (
    <div
      className="grid w-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)_5.5rem] items-center gap-3"
      title={`BPJS ${fmt(line.total.BPJS)} · Umum ${fmt(line.total.UMUM)}`}
    >
      <span
        className={cn(
          "truncate text-left",
          sub ? "text-muted-foreground" : "font-medium"
        )}
      >
        {line.label}
      </span>
      <div className="flex flex-col gap-0.5">
        <SplitBar total={line.total} max={max} />
        <span className="flex gap-2 text-[11px] leading-none text-muted-foreground tabular-nums">
          <span>
            <span className="font-medium text-(--chart-bpjs)">BPJS</span>{" "}
            {fmt(line.total.BPJS)}
          </span>
          <span>
            <span className="font-medium text-(--chart-umum)">Umum</span>{" "}
            {fmt(line.total.UMUM)}
          </span>
        </span>
      </div>
      <span className="text-right tabular-nums">
        <span className="font-semibold">{fmt(t)}</span>
        <span className="ml-1 text-xs text-muted-foreground">
          {fmtPct(pct(t, grand))}
        </span>
      </span>
    </div>
  )
}

/** Poli diurutkan dari kunjungan terbanyak; klik untuk lihat rincian per dokter. */
export function PoliRanking({
  table,
  className,
  insight,
}: {
  table: PivotTable
  className?: string
  insight?: string[]
}) {
  const [open, setOpen] = useState<string | null>(null)
  const grand = totalOf(table.grandTotal.total)
  const groups = [...table.groups].sort(
    (a, b) => totalOf(b.total) - totalOf(a.total)
  )
  const max = Math.max(1, ...groups.map((g) => totalOf(g.total)))

  return (
    <Card className={cn("min-h-0", className)}>
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-base">Kunjungan per Poli</CardTitle>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-(--chart-bpjs)" /> BPJS
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-(--chart-umum)" /> Umum
          </span>
        </div>
      </CardHeader>
      {insight && insight.length > 0 && (
        <InsightBox lines={insight} className="mx-4" />
      )}
      <CardContent className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {groups.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Belum ada data kunjungan untuk periode ini.
          </p>
        )}
        {groups.map((g) => {
          const isOpen = open === g.label
          const dokter = [...g.dokter].sort(
            (a, b) => totalOf(b.total) - totalOf(a.total)
          )
          const dokterMax = Math.max(1, ...dokter.map((d) => totalOf(d.total)))
          return (
            <div key={g.label} className="border-b last:border-b-0">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : g.label)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-1.5 rounded-md py-1.5 text-sm hover:bg-muted/40"
              >
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform",
                    !isOpen && "-rotate-90"
                  )}
                />
                <RankRow line={g} grand={grand} max={max} />
              </button>
              {isOpen && (
                <div className="mb-2 ml-5 flex flex-col gap-1.5 border-l pl-3 text-sm">
                  {dokter.map((d) => (
                    <RankRow
                      key={d.label}
                      line={d}
                      grand={totalOf(g.total)}
                      max={dokterMax}
                      sub
                    />
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

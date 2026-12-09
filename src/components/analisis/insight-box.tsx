import { createContext, useContext } from "react"
import { AlertTriangle, Lightbulb, Sparkles } from "lucide-react"
import type { SummaryItem } from "@/lib/insight"
import { cn } from "@/lib/utils"

/** Kotak "Ringkasan" berisi brief otomatis di bawah diagram. */
/** Konteks filter (poli/dokter + periode) yang tampil di semua kotak ringkasan. */
export const InsightContext = createContext("")

export function InsightBox({
  lines,
  className,
}: {
  lines?: string[]
  className?: string
}) {
  const context = useContext(InsightContext)
  if (!lines || lines.length === 0) return null
  return (
    <div
      className={cn(
        "flex gap-2 rounded-md bg-brand-soft p-3 text-xs leading-relaxed text-brand-dark dark:text-foreground",
        className
      )}
    >
      <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-primary" />
      <div>
        <span className="font-semibold">
          Ringkasan{context && ` (${context})`}:{" "}
        </span>
        {lines.join(" ")}
      </div>
    </div>
  )
}

/** Panel "Hasil analisis singkat" (DESIGN.md §7): maksimal 4 kartu insight. */
export function AnalysisSummary({
  items,
  note,
  className,
}: {
  items: SummaryItem[]
  note?: string
  className?: string
}) {
  if (items.length === 0) return null
  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-lg border bg-[#F7F8FC] p-5 dark:bg-card",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex size-[26px] items-center justify-center rounded-md bg-primary text-white">
          <Sparkles className="size-3.5" />
        </span>
        <h2 className="text-sm font-bold">Hasil analisis singkat</h2>
        {note && (
          <span className="ml-auto text-[11px] text-muted-foreground">
            {note}
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((it) => (
          <div
            key={it.label}
            className="flex flex-col gap-1.5 rounded-[10px] border bg-card p-3.5"
          >
            <span
              className={cn(
                "flex items-center gap-1.5 text-[10px] font-bold tracking-[0.6px] uppercase",
                it.warn ? "text-down" : "text-primary"
              )}
            >
              {it.warn && <AlertTriangle className="size-3" />}
              {it.label}
            </span>
            <p className="text-xs leading-normal">{it.lines.join(" ")}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

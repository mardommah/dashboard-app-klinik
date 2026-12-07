import { createContext, useContext } from "react"
import { Lightbulb } from "lucide-react"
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
        "flex gap-2 rounded-lg bg-primary/5 p-3 text-xs leading-relaxed text-muted-foreground ring-1 ring-primary/10",
        className
      )}
    >
      <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
      <div>
        <span className="font-semibold text-foreground">
          Ringkasan{context && ` (${context})`}:{" "}
        </span>
        {lines.join(" ")}
      </div>
    </div>
  )
}

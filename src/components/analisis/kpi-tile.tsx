import { TrendingDown, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { fmtPct } from "@/components/analisis/format"

/** Satu kartu berisi sel KPI, dipisah garis 1px (DESIGN.md §4 KpiStrip). */
export function KpiStrip({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "grid gap-px overflow-hidden rounded-lg border bg-border",
        className
      )}
    >
      {children}
    </div>
  )
}

export function KpiTile({
  label,
  value,
  hint,
  change,
  accent,
}: {
  label: string
  value: string
  hint?: string
  change?: number | null
  accent?: string
}) {
  return (
    <div className="flex flex-col gap-1.5 bg-card px-5 py-4">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {accent && (
          <span
            className="size-2 rounded-full"
            style={{ background: accent }}
          />
        )}
        {label}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-2xl font-bold tracking-[-0.4px] tabular-nums">
          {value}
        </span>
        {change != null && <ChangeBadge value={change} />}
      </div>
      {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  )
}

export function ChangeBadge({ value }: { value: number }) {
  const up = value >= 0
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium tabular-nums",
        up ? "bg-up/10 text-up" : "bg-down/10 text-down"
      )}
    >
      <Icon className="size-3" />
      {up ? "+" : ""}
      {fmtPct(value).replace("-", "−")}
    </span>
  )
}

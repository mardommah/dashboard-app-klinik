import { TrendingDown, TrendingUp } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { fmtPct } from "@/components/analisis/format"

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
    <Card size="sm" className="gap-1 px-4">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {accent && (
          <span
            className="size-2 rounded-full"
            style={{ background: accent }}
          />
        )}
        {label}
      </div>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {change != null && <ChangeBadge value={change} />}
        {hint}
      </div>
    </Card>
  )
}

export function ChangeBadge({ value }: { value: number }) {
  const up = value >= 0
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium tabular-nums",
        up
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-red-500/10 text-red-700 dark:text-red-400"
      )}
    >
      <Icon className="size-3" />
      {up ? "+" : ""}
      {fmtPct(value)}
    </span>
  )
}

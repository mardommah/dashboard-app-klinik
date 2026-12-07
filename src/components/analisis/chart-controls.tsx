import {
  TrendingUp,
  ChartArea,
  ChartBarStacked,
  ChartColumnStacked,
  ChartLine,
  ChartPie,
} from "lucide-react"
import { cn } from "@/lib/utils"

export type ChartType = "bar" | "line" | "area" | "pie" | "pyramid"

const CHART_TYPES: Record<
  ChartType,
  { label: string; icon: typeof ChartLine }
> = {
  bar: { label: "Batang", icon: ChartColumnStacked },
  line: { label: "Garis", icon: ChartLine },
  area: { label: "Area", icon: ChartArea },
  pie: { label: "Donat (porsi total)", icon: ChartPie },
  pyramid: { label: "Piramida (L kiri, P kanan)", icon: ChartBarStacked },
}

/** Tombol ikon kecil di header kartu untuk ganti jenis diagram. */
export function ChartTypeToggle({
  value,
  onChange,
  types,
}: {
  value: ChartType
  onChange: (t: ChartType) => void
  types: ChartType[]
}) {
  return (
    <div
      className="flex rounded-md border p-0.5"
      role="radiogroup"
      aria-label="Jenis diagram"
    >
      {types.map((t) => {
        const { label, icon: Icon } = CHART_TYPES[t]
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={value === t}
            aria-label={label}
            title={label}
            onClick={() => onChange(t)}
            className={cn(
              "rounded p-1 text-muted-foreground hover:text-foreground",
              value === t && "bg-muted text-foreground"
            )}
          >
            <Icon className="size-3.5" />
          </button>
        )
      })}
    </div>
  )
}

export function TrendToggle({
  on,
  onChange,
  disabled,
}: {
  on: boolean
  onChange: (v: boolean) => void
  disabled: boolean
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      title={
        disabled
          ? "Garis tren tidak tersedia untuk diagram donat"
          : "Tampilkan garis tren"
      }
      className={cn(
        "flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40",
        on && !disabled && "border-primary/40 bg-primary/10 text-foreground"
      )}
    >
      <TrendingUp className="size-3.5" />
      Garis tren
    </button>
  )
}

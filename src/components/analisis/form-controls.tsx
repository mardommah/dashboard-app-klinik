import { ArrowLeftRight, ArrowUpDown } from "lucide-react"
import { cn } from "@/lib/utils"

// Semua kontrol filter setinggi h-9 supaya sejajar dalam satu baris.
export const selectClass =
  "h-9 rounded-md border border-input bg-card px-2 text-sm"

export function Field({
  label,
  children,
  className,
  asDiv,
}: {
  label: string
  children: React.ReactNode
  className?: string
  asDiv?: boolean // pakai <div> kalau isinya punya tombol/input sendiri
}) {
  const Tag = asDiv ? "div" : "label"
  return (
    <Tag
      className={cn(
        "flex flex-col gap-1 text-xs font-medium text-muted-foreground",
        className
      )}
    >
      {label}
      {children}
    </Tag>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div
      className="flex h-9 gap-0.5 rounded-md bg-muted p-[3px]"
      role="tablist"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-[6px] px-3 text-sm font-medium text-muted-foreground",
            value === o.value &&
              "bg-card text-foreground shadow-[0_1px_2px_#151a2614]"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

const MODES = [
  {
    value: "horizontal",
    label: "Horizontal",
    desc: "Tren dari periode ke periode dalam satu rentang",
    icon: ArrowLeftRight,
  },
  {
    value: "vertikal",
    label: "Vertikal",
    desc: "Periode yang sama dibandingkan antar tahun",
    icon: ArrowUpDown,
  },
] as const

/** Dua kartu radio pemilih mode analisis (DESIGN.md §4 ModeSwitch). */
export function ModeSwitch<T extends "horizontal" | "vertikal">({
  value,
  onChange,
}: {
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Mode analisis"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {MODES.map(({ value: v, label, desc, icon: Icon }) => {
        const active = value === v
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(v as T)}
            className={cn(
              "flex items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted",
              active &&
                "border-[1.5px] border-primary bg-brand-soft hover:bg-brand-soft"
            )}
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground",
                active && "bg-primary text-primary-foreground"
              )}
            >
              <Icon className="size-4" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-muted-foreground">
                {desc}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

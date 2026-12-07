import { cn } from "@/lib/utils"

// Semua kontrol filter setinggi h-9 supaya sejajar dalam satu baris.
export const selectClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm"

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
    <div className="flex h-9 overflow-hidden rounded-md border" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "px-3 text-sm",
            value === o.value && "bg-primary text-primary-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

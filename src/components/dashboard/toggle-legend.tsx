export interface ToggleLegendItem {
  key: string
  label: string
  colorVar: string
}

/** Legend yg bisa diklik utk show/hide series di chart (dipakai bareng recharts `hide` prop / filter data). */
export function ToggleLegend({
  items,
  hidden,
  onToggle,
}: {
  items: ToggleLegendItem[]
  hidden: Set<string>
  onToggle: (key: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-3 text-xs">
      {items.map(({ key, label, colorVar }) => {
        const isHidden = hidden.has(key)
        return (
          <button
            key={key}
            type="button"
            onClick={() => onToggle(key)}
            className={`flex cursor-pointer items-center gap-1.5 ${isHidden ? "text-muted-foreground/50 line-through" : "text-foreground"}`}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-[2px]"
              style={{ backgroundColor: isHidden ? "var(--muted-foreground)" : colorVar }}
            />
            {label}
          </button>
        )
      })}
    </div>
  )
}

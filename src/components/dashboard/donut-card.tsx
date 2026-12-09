import { useState } from "react"
import { Cell, Pie, PieChart } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"

export interface DonutSlice {
  key: string
  label: string
  color: string
  value: number
}

/** Donut + rincian (DESIGN.md §6): innerRadius 68%, total di tengah, baris rincian bisa diklik untuk sembunyi/tampil. */
export function DonutCard({
  title,
  subtitle,
  unit,
  slices,
}: {
  title: string
  subtitle: string
  unit: string
  slices: DonutSlice[]
}) {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const visible = slices.filter((s) => !hidden.has(s.key) && s.value > 0)
  const total = visible.reduce((a, s) => a + s.value, 0)
  const grand = slices.reduce((a, s) => a + s.value, 0)
  const config: ChartConfig = Object.fromEntries(
    slices.map((s) => [s.key, { label: s.label, color: s.color }])
  )

  function toggle(key: string) {
    setHidden((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-[15px] font-bold">{title}</CardTitle>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="relative mx-auto aspect-square w-full max-w-[200px]">
          <ChartContainer config={config} className="aspect-square w-full">
            <PieChart>
              <ChartTooltip
                content={<ChartTooltipContent nameKey="key" hideLabel />}
              />
              <Pie
                data={visible}
                dataKey="value"
                nameKey="key"
                innerRadius="68%"
                outerRadius="100%"
                paddingAngle={2}
                cornerRadius={3}
                stroke="var(--card)"
                strokeWidth={2}
                isAnimationActive={false}
              >
                {visible.map((s) => (
                  <Cell key={s.key} fill={s.color} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold tracking-[-0.4px] tabular-nums">
              {total.toLocaleString("id-ID")}
            </span>
            <span className="text-[11px] text-muted-foreground">{unit}</span>
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-1">
          {slices.map((s) => {
            const off = hidden.has(s.key)
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggle(s.key)}
                aria-pressed={!off}
                className={cn(
                  "flex items-center gap-2 rounded-md px-1.5 py-1 text-[13px] hover:bg-muted",
                  off && "text-muted-foreground line-through opacity-60"
                )}
              >
                <span
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ background: s.color }}
                />
                <span className="flex-1 text-left">{s.label}</span>
                <span className="font-semibold tabular-nums">
                  {s.value.toLocaleString("id-ID")}
                </span>
                <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                  {grand ? `${Math.round((s.value / grand) * 100)}%` : "0%"}
                </span>
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

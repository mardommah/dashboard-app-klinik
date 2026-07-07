import { CalendarClock, LayoutDashboard } from "lucide-react"

export function DashboardHeader({ generatedAt }: { generatedAt: string }) {
  const formatted = new Date(generatedAt).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-primary to-primary/70 px-6 py-4 text-primary-foreground">
      <div className="flex items-center gap-2 text-lg font-semibold">
        <LayoutDashboard className="size-5" />
        Dashboard Rekap Pasien
      </div>
      <div className="flex items-center gap-1.5 text-sm opacity-90">
        <CalendarClock className="size-4" />
        Update: {formatted}
      </div>
    </div>
  )
}

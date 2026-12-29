import { useState } from "react"
import { FileSpreadsheet, FileText, LoaderCircle } from "lucide-react"
import { captureCharts } from "@/lib/chart-capture"
import { downloadExcel } from "@/lib/export-excel"
import { downloadPdf } from "@/lib/export-pdf"
import type { Report } from "@/lib/report"
import { cn } from "@/lib/utils"

const FORMATS = [
  {
    key: "pdf",
    label: "Unduh PDF",
    icon: FileText,
    download: downloadPdf,
    className: "border bg-card hover:bg-muted",
  },
  {
    key: "excel",
    label: "Unduh Excel",
    icon: FileSpreadsheet,
    download: downloadExcel,
    className: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
] as const

/** Tombol unduh laporan halaman ini. `getReport` null = data belum siap, tombol nonaktif. */
export function ExportButtons({
  getReport,
}: {
  getReport: (() => Report) | null
}) {
  const [busy, setBusy] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  async function run(format: (typeof FORMATS)[number]) {
    if (!getReport) return
    setBusy(format.key)
    setFailed(false)
    try {
      const report = getReport()
      await format.download({ ...report, charts: await captureCharts() })
    } catch (e) {
      console.error("Gagal membuat file unduhan", e)
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      {failed && (
        <span role="alert" className="text-xs text-destructive">
          Gagal membuat file. Coba lagi.
        </span>
      )}
      {FORMATS.map((f) => {
        const Icon = busy === f.key ? LoaderCircle : f.icon
        return (
          <button
            key={f.key}
            type="button"
            disabled={!getReport || busy !== null}
            onClick={() => run(f)}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50",
              f.className
            )}
          >
            <Icon className={cn("size-4", busy === f.key && "animate-spin")} />
            {f.label}
          </button>
        )
      })}
    </>
  )
}

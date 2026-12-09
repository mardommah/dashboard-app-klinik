import {
  Ambulance,
  Bed,
  FlaskConical,
  Home,
  Scissors,
  Stethoscope,
  Syringe,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CARA_BAYAR_LABEL } from "@/lib/kd-poli"
import type {
  BaruLamaBreakdown,
  CaraBayarBreakdown,
  DataHarian,
} from "@/lib/queries/data-harian"

function detail(rows: (CaraBayarBreakdown | BaruLamaBreakdown)[]) {
  return rows
    .filter((r) => Number(r.jumlah) > 0)
    .map(
      (r) =>
        `${"status" in r ? r.status : CARA_BAYAR_LABEL[r.kategori_bayar]} ${Number(r.jumlah).toLocaleString("id-ID")}`
    )
    .join(" · ")
}

/** Panel "Hari ini" (DESIGN.md §5.1): daftar layanan, ikon dalam kotak, angka rata kanan. */
export function DataHarianCard({ data }: { data: DataHarian }) {
  const rows = [
    { icon: Stethoscope, label: "Poliklinik", ...data.poliklinik },
    { icon: Ambulance, label: "IGD", ...data.igd },
    { icon: Bed, label: "Rawat inap masuk", ...data.ranap },
    { icon: FlaskConical, label: "Laboratorium", ...data.laboratorium },
    { icon: Scissors, label: "Operasi", ...data.operasi },
    { icon: Syringe, label: "Vaksin", ...data.vaksin },
    { icon: Home, label: "Homecare", ...data.homecare },
  ]
  const tanggal = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="text-[15px] font-bold">Hari ini</CardTitle>
          <p className="text-xs text-muted-foreground">{tanggal}</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
          <span className="size-1.5 rounded-full bg-primary" />
          Live
        </span>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {rows.map(({ icon: Icon, label, total, breakdown }) => (
          <div key={label} className="flex items-center gap-3 py-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand-soft text-primary">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[13px] font-semibold">{label}</div>
              <div className="truncate text-[11px] text-muted-foreground">
                {detail(breakdown) || "—"}
              </div>
            </div>
            <span className="text-lg font-bold tabular-nums">
              {total.toLocaleString("id-ID")}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

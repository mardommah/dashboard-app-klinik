import { createFileRoute } from "@tanstack/react-router"
import { AlertTriangle, Stethoscope, Bed } from "lucide-react"
import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { StackedBarCard } from "@/components/dashboard/stacked-bar-card"
import { DataHarianCard } from "@/components/dashboard/data-harian-card"
import { DiagnosaTable } from "@/components/dashboard/diagnosa-table"
import { FarmasiPieCard } from "@/components/dashboard/farmasi-pie-card"
import { GenderPieCard } from "@/components/dashboard/gender-pie-card"
import { AgeGenderChart } from "@/components/analisis/age-gender-chart"
import { ageInsight } from "@/lib/insight"
import { getDashboardData } from "@/lib/dashboard-data"
import { pivotDailySeries } from "@/lib/pivot-daily-series"

export const Route = createFileRoute("/")({
  loader: () => getDashboardData(),
  component: DashboardPage,
  errorComponent: DashboardError,
})

function DashboardError() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col items-center gap-2 p-10 text-center">
      <AlertTriangle className="size-8 text-destructive" />
      <p className="font-medium">Gagal mengambil data dashboard.</p>
      <p className="text-sm text-muted-foreground">
        Cek koneksi ke database `sik` (kredensial di `.env`) lalu muat ulang halaman.
      </p>
    </div>
  )
}

function DashboardPage() {
  const data = Route.useLoaderData()

  return (
    <div className="flex w-full flex-col gap-4 p-4">
      <DashboardHeader generatedAt={data.generatedAt} />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
        <StackedBarCard
          title="Pasien Poliklinik"
          icon={<Stethoscope className="size-4" />}
          data={pivotDailySeries(data.poliklinikTrend)}
        />
        <StackedBarCard
          title="Pasien Rawat Inap"
          icon={<Bed className="size-4" />}
          data={pivotDailySeries(data.ranapTrend)}
        />
        <DataHarianCard data={data.harian} />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DiagnosaTable
          title="Diagnosa Rawat Jalan"
          icon={<Stethoscope className="size-4" />}
          data={data.diagnosaRajal}
        />
        <DiagnosaTable
          title="Diagnosa Rawat Inap"
          icon={<Bed className="size-4" />}
          data={data.diagnosaRanap}
        />
        <GenderPieCard data={data.gender} />
        <FarmasiPieCard data={data.farmasi} />
      </div>

      <AgeGenderChart rows={data.umurGender} insight={ageInsight(data.umurGender)} />
    </div>
  )
}

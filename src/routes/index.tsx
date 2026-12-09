import { createFileRoute } from "@tanstack/react-router"
import { AlertTriangle } from "lucide-react"
import { AppShell, PageHeader } from "@/components/app-shell"
import { getCurrentUser } from "@/lib/auth"
import { StackedBarCard } from "@/components/dashboard/stacked-bar-card"
import { DataHarianCard } from "@/components/dashboard/data-harian-card"
import { DiagnosaCard } from "@/components/dashboard/diagnosa-table"
import { AnalysisSummary } from "@/components/analisis/insight-box"
import { FarmasiPieCard } from "@/components/dashboard/farmasi-pie-card"
import { GenderPieCard } from "@/components/dashboard/gender-pie-card"
import { AgeGenderChart } from "@/components/analisis/age-gender-chart"
import { ageInsight, dashboardSummary } from "@/lib/insight"
import { getDashboardData } from "@/lib/dashboard-data"
import { pivotDailySeries } from "@/lib/pivot-daily-series"

export const Route = createFileRoute("/")({
  beforeLoad: async () => ({ user: await getCurrentUser() }),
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
        Cek koneksi ke database `sik` (kredensial di `.env`) lalu muat ulang
        halaman.
      </p>
    </div>
  )
}

function DashboardPage() {
  const data = Route.useLoaderData()
  const { user } = Route.useRouteContext()
  const updated = new Date(data.generatedAt).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <AppShell user={user}>
      <PageHeader
        title="Dashboard Rekap Pasien"
        subtitle={`Diperbarui ${updated}`}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <StackedBarCard
            tabs={[
              {
                key: "poli",
                label: "Poliklinik",
                data: pivotDailySeries(data.poliklinikTrend),
              },
              {
                key: "ranap",
                label: "Rawat Inap",
                data: pivotDailySeries(data.ranapTrend),
              },
            ]}
          />
        </div>
        <DataHarianCard data={data.harian} />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <DiagnosaCard rajal={data.diagnosaRajal} ranap={data.diagnosaRanap} />
        <GenderPieCard data={data.gender} />
        <FarmasiPieCard data={data.farmasi} />
      </div>

      <AgeGenderChart
        rows={data.umurGender}
        insight={ageInsight(data.umurGender)}
      />

      <AnalysisSummary
        items={dashboardSummary(
          pivotDailySeries(data.poliklinikTrend).map((d) => ({
            label: new Date(d.tanggal).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
            }),
            BPJS: d.BPJS,
            lain: d.UMUM + d.INHEALTH + d.ASURANSI_LAIN,
          })),
          data.diagnosaRajal.map((d) => ({
            nama: d.nm_penyakit,
            total: Number(d.jumlah_kunjungan),
          })),
          data.umurGender
        )}
        note="7 hari terakhir · rawat jalan · dihitung dari data di halaman ini"
      />
    </AppShell>
  )
}

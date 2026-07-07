import { createServerFn } from "@tanstack/react-start"
import { cached } from "@/lib/cache"
import { dailyPoliklinikByCaraBayar, dailyRanapByCaraBayar } from "@/lib/queries/daily-trend"
import { dataHarian } from "@/lib/queries/data-harian"
import { topDiagnosaRajal, topDiagnosaRanap } from "@/lib/queries/diagnosa"
import { farmasiPerKategori } from "@/lib/queries/obat"
import { genderPoliklinik } from "@/lib/queries/gender-poliklinik"

async function loadDashboardData() {
  const [poliklinikTrend, ranapTrend, harian, diagnosaRajal, diagnosaRanap, farmasi, gender] =
    await Promise.all([
      dailyPoliklinikByCaraBayar(),
      dailyRanapByCaraBayar(),
      dataHarian(),
      topDiagnosaRajal(),
      topDiagnosaRanap(),
      farmasiPerKategori(),
      genderPoliklinik(),
    ])

  return {
    generatedAt: new Date().toISOString(),
    poliklinikTrend,
    ranapTrend,
    harian,
    diagnosaRajal,
    diagnosaRanap,
    farmasi,
    gender,
  }
}

export const getDashboardData = createServerFn({ method: "GET" }).handler(() =>
  cached("dashboard-data", loadDashboardData),
)

export type DashboardData = Awaited<ReturnType<typeof loadDashboardData>>

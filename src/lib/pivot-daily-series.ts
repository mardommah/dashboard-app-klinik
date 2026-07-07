import { last7DaysList } from "@/lib/date-range"
import { CARA_BAYAR_KEYS  } from "@/lib/kd-poli"
import type {CaraBayarKey} from "@/lib/kd-poli";

export interface DailyCaraBayarRow {
  tanggal: string
  kategori_bayar: CaraBayarKey
  jumlah_kunjungan: number
}

export type DailySeriesPoint = { tanggal: string } & Record<CaraBayarKey, number>

/** Pivot hasil query (1 baris per tanggal x kategori) jadi 1 baris per tanggal dgn semua kategori sbg kolom, termasuk tanggal/kategori yg nol (biar chart tetap tampilkan semua 7 hari).
 * Pure/client-safe — sengaja dipisah dari lib/queries/daily-trend.ts (yg import mysql2) spy komponen client tidak ikut nge-bundle DB driver. */
export function pivotDailySeries(rows: DailyCaraBayarRow[]): DailySeriesPoint[] {
  const byDate = new Map<string, DailySeriesPoint>()
  for (const tanggal of last7DaysList()) {
    byDate.set(tanggal, {
      tanggal,
      BPJS: 0,
      UMUM: 0,
      INHEALTH: 0,
      ASURANSI_LAIN: 0,
    })
  }
  for (const row of rows) {
    const point = byDate.get(row.tanggal)
    if (point && CARA_BAYAR_KEYS.includes(row.kategori_bayar)) {
      point[row.kategori_bayar] = Number(row.jumlah_kunjungan)
    }
  }
  return Array.from(byDate.values())
}

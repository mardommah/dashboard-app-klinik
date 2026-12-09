import { createServerFn } from "@tanstack/react-start"
import { cached } from "@/lib/cache"
import { ANALISIS_START_DATE, topN } from "@/lib/analisis"
import type { DateRange } from "@/lib/analisis"
import {
  diagnosaPerRange,
  farmasiPerRange,
  genderPerRange,
  kabupatenPerRange,
  kecamatanPerRange,
  poliKecamatanPerRange,
  kunjunganPerRange,
  obatPerRange,
  perujukPerRange,
  poliDokterOptions,
  sepKlinikPerRange,
  sepPoliPerRange,
  umurGenderPerRange,
} from "@/lib/queries/analisis-extra"
import { requireUser } from "@/lib/session"

/** Isi dropdown poli/dokter. */
export const getAnalisisOptions = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireUser() // cek login dulu, sebelum data (termasuk cache) dikembalikan
    return cached("analisis-options", () =>
      poliDokterOptions(ANALISIS_START_DATE)
    )
  }
)

// Daftar lengkap utk tombol "Lihat data lengkap"; dibatasi supaya respons tidak membengkak.
const FULL_LIST_LIMIT = 1000
const MAX_RANGES = 120 // 10 tahun bulanan
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function isValidDate(v: unknown): v is string {
  if (typeof v !== "string" || !ISO_DATE.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}

/** Data analisis per kolom rentang tanggal. `extras: false` hanya mengambil kunjungan (dipakai utk pembanding tahun lalu). */
export const getAnalisisRange = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => {
    const d = (data ?? {}) as {
      ranges?: unknown
      poli?: unknown
      dokter?: unknown
      bayar?: unknown
      extras?: unknown
    }
    const ranges = d.ranges
    if (
      !Array.isArray(ranges) ||
      ranges.length === 0 ||
      ranges.length > MAX_RANGES ||
      !ranges.every(
        (r): r is DateRange =>
          Array.isArray(r) &&
          r.length === 2 &&
          r.every(isValidDate) &&
          r[0] <= r[1]
      )
    ) {
      throw new Error("Rentang tidak valid")
    }
    const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 100) : "")
    return {
      ranges,
      poli: str(d.poli),
      dokter: str(d.dokter),
      bayar: d.bayar === "BPJS" || d.bayar === "UMUM" ? d.bayar : "",
      extras: d.extras === true,
    }
  })
  .handler(async ({ data }) => {
    await requireUser()
    // shortcut: key cache per kombinasi filter, entri kedaluwarsa tapi tidak dihapus dari Map. Ganti ke LRU kalau memori naik.
    return cached(`analisis-range:${JSON.stringify(data)}`, async () => {
      const n = data.ranges.length
      if (!data.extras) {
        const [kunjungan, ranap] = await Promise.all([
          kunjunganPerRange(data.ranges, data),
          kunjunganPerRange(data.ranges, data, "Ranap"),
        ])
        return { kunjungan, ranap, extra: null }
      }
      const [
        kunjungan,
        kunjunganRanap,
        gender,
        umur,
        umurRanap,
        rajal,
        ranap,
        obatResep,
        obatResepRanap,
        obatJual,
        farmasi,
        kecamatan,
        perujuk,
        sepKlinik,
        sepPoli,
        kabupaten,
        poliKecamatan,
      ] = await Promise.all([
        kunjunganPerRange(data.ranges, data),
        kunjunganPerRange(data.ranges, data, "Ranap"),
        genderPerRange(data.ranges, data),
        umurGenderPerRange(data.ranges, data, "Ralan"),
        umurGenderPerRange(data.ranges, data, "Ranap"),
        diagnosaPerRange("Ralan", data.ranges, data),
        diagnosaPerRange("Ranap", data.ranges, data),
        obatPerRange("resep", data.ranges, data),
        obatPerRange("resep", data.ranges, data, "Ranap"),
        obatPerRange("jual", data.ranges, data),
        farmasiPerRange(data.ranges, data),
        kecamatanPerRange(data.ranges, data),
        perujukPerRange(data.ranges, data),
        sepKlinikPerRange(data.ranges, data),
        sepPoliPerRange(data.ranges, data),
        kabupatenPerRange(data.ranges, data),
        poliKecamatanPerRange(data.ranges, data),
      ])
      return {
        kunjungan,
        ranap: kunjunganRanap,
        extra: {
          gender: topN(gender, n, 3),
          umurGender: umur,
          umurGenderRanap: umurRanap,
          diagnosaRajal: topN(rajal, n, FULL_LIST_LIMIT),
          diagnosaRanap: topN(ranap, n, FULL_LIST_LIMIT),
          obatResep: topN(obatResep, n, FULL_LIST_LIMIT),
          obatResepRanap: topN(obatResepRanap, n, FULL_LIST_LIMIT),
          obatJual: topN(obatJual, n, FULL_LIST_LIMIT),
          farmasi: topN(farmasi, n, 4),
          kecamatan: topN(kecamatan, n, FULL_LIST_LIMIT),
          perujuk: topN(perujuk, n, FULL_LIST_LIMIT),
          sepKlinik: topN(sepKlinik, n, 4),
          sepPoli: topN(sepPoli, n, FULL_LIST_LIMIT),
          kabupaten: topN(kabupaten, n, FULL_LIST_LIMIT),
          poliKecamatan,
        },
      }
    })
  })

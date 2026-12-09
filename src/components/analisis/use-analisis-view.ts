import { useEffect, useState } from "react"
import { getAnalisisRange } from "@/lib/analisis-data"
import { pivotKunjungan } from "@/lib/analisis"
import type { DateRange } from "@/lib/analisis"
import type { ContentProps } from "@/components/analisis/analisis-content"

interface RangeInput {
  ranges: DateRange[]
  poli: string
  dokter: string
  bayar: string
  extras: boolean
}

/** Ambil data server tiap kali input berubah; hasil lama dibuang kalau input sudah ganti. */
type ViewMeta = Omit<ContentProps, "table" | "ranapTable" | "extra" | "previousTotal" | "previousRanapTotal" | "topik">

/** Ambil data utama + pembanding sekaligus. Selama filter baru dimuat, tampilan lama tetap
 * ditampilkan (redup) supaya transisi halus, lalu diganti utuh begitu data baru siap. */
export function useAnalisisView(
  input: RangeInput,
  compareInput: RangeInput | null,
  meta: ViewMeta
) {
  const key = JSON.stringify([input, compareInput])
  const [view, setView] = useState<{ key: string; props: Omit<ContentProps, "topik"> } | null>(
    null
  )
  const [errorKey, setErrorKey] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    Promise.all([
      getAnalisisRange({ data: input }),
      compareInput ? getAnalisisRange({ data: compareInput }) : null,
    ])
      .then(([main, compare]) => {
        if (!active) return
        const n = meta.columns.length
        setView({
          key,
          props: {
            ...meta,
            table: pivotKunjungan(main.kunjungan, n),
            ranapTable: pivotKunjungan(main.ranap, n),
            extra: main.extra,
            previousTotal: compare
              ? pivotKunjungan(compare.kunjungan, n).grandTotal.total
              : null,
            previousRanapTotal: compare
              ? pivotKunjungan(compare.ranap, n).grandTotal.total
              : null,
          },
        })
      })
      .catch(() => active && setErrorKey(key))
    return () => {
      active = false
    }
  }, [key]) // key mewakili input; meta diturunkan dari state yang sama
  return {
    view: view?.props ?? null,
    viewKey: view?.key ?? "",
    loading: view?.key !== key && errorKey !== key,
    error: errorKey === key,
  }
}

import { beforeEach, describe, expect, it, vi } from "vitest"
import type { AnalisisFilter, DateRange } from "@/lib/analisis"
import { query } from "@/lib/db"
import * as q from "@/lib/queries/analisis-extra"

vi.mock("@/lib/db", () => ({ query: vi.fn(() => Promise.resolve([])) }))

const ranges: DateRange[] = [
  ["2026-01-01", "2026-01-31"],
  ["2026-02-01", "2026-02-28"],
]
const filter: AnalisisFilter = { poli: "POLI X", dokter: "DR X", bayar: "BPJS" }

const QUERIES = {
  gender: () => q.genderPerRange(ranges, filter),
  kecamatan: () => q.kecamatanPerRange(ranges, filter),
  poliKecamatan: () => q.poliKecamatanPerRange(ranges, filter),
  kabupaten: () => q.kabupatenPerRange(ranges, filter),
  perujuk: () => q.perujukPerRange(ranges, filter),
  sepKlinik: () => q.sepKlinikPerRange(ranges, filter),
  sepPoli: () => q.sepPoliPerRange(ranges, filter),
  diagnosa: () => q.diagnosaPerRange("Ralan", ranges, filter),
  obat: () => q.obatPerRange("resep", ranges, filter),
  farmasi: () => q.farmasiPerRange(ranges, filter),
  kunjungan: () => q.kunjunganPerRange(ranges, filter),
  umur: () => q.umurGenderPerRange(ranges, filter, "Ralan"),
}

/** SQL yang dikirim, tiap `?` diisi parameternya sesuai urutan. */
function sentSql() {
  const [sql, params = []] = vi.mocked(query).mock.calls[0]
  expect(sql.split("?").length - 1).toBe(params.length)
  let i = 0
  return sql.replace(/\?/g, () => `'${String(params[i++])}'`)
}

beforeEach(() => vi.mocked(query).mockClear())

describe("filter poli & dokter", () => {
  it.each(Object.entries(QUERIES))(
    "%s: parameter jatuh di tempat yang benar",
    async (_, run) => {
      await run()
      const sql = sentSql()
      expect(sql).toContain("nm_poli = 'POLI X'")
      expect(sql).toContain("nm_dokter = 'DR X'")
      expect(sql).toMatch(/between '2026-01-01' and '2026-02-28'/)
    }
  )

  it("perujuk mengecualikan klinik sendiri", async () => {
    await QUERIES.perujuk()
    expect(sentSql()).toContain("kdppkrujukan <> '0327S001'")
  })
})

// Mapping kd_poli sesuai konfirmasi user di dokumentasi/rekap-harian-igd-poliklinik-operasi-ranap.md
export const KD_POLI_IGD = ["U0014", "UGDK"] as const
export const KD_POLI_POLIKLINIK = ["PA", "THT", "PM", "PO", "PD", "PG", "PU"] as const
// Laboratorium/Homecare/Vaksin — kd_poli terpisah, sengaja TIDAK digabung ke Poliklinik ATAU satu sama lain
// (lihat dokumentasi/rekap-harian-igd-poliklinik-operasi-ranap.md) — masing-masing tile sendiri di Data Harian.
export const KD_POLI_LAB = ["LB"] as const
// HM + U0020 sama-sama "Homecare" (beda kode krn 2 layanan homecare terdaftar terpisah di kd_poli).
export const KD_POLI_HOMECARE = ["HM", "U0020"] as const
export const KD_POLI_VAKSIN = ["VAK"] as const

// Key tanpa spasi (dipakai sbg dataKey recharts) — label tampilan di-map terpisah di UI.
export const CARA_BAYAR_KEYS = ["BPJS", "UMUM", "INHEALTH", "ASURANSI_LAIN"] as const
export type CaraBayarKey = (typeof CARA_BAYAR_KEYS)[number]

export const CARA_BAYAR_LABEL: Record<CaraBayarKey, string> = {
  BPJS: "BPJS",
  UMUM: "Umum",
  INHEALTH: "Inhealth",
  ASURANSI_LAIN: "Asuransi Lain",
}

export const CARA_BAYAR_CASE_SQL = `
  case
    when penjab.kd_pj = 'BPJ' then 'BPJS'
    when penjab.kd_pj = 'A17' then 'UMUM'
    when penjab.kd_pj = 'A22' then 'INHEALTH'
    else 'ASURANSI_LAIN'
  end
`

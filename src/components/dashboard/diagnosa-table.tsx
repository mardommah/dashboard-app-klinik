import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Segmented } from "@/components/analisis/form-controls"
import type { DiagnosaRow } from "@/lib/queries/diagnosa"

/** Diagnosa terbanyak, tab R.Jalan / R.Inap, ditampilkan sebagai RankList (DESIGN.md §4). */
export function DiagnosaCard({
  rajal,
  ranap,
}: {
  rajal: DiagnosaRow[]
  ranap: DiagnosaRow[]
}) {
  const [tab, setTab] = useState<"rajal" | "ranap">("rajal")
  const data = tab === "rajal" ? rajal : ranap
  const max = Math.max(1, ...data.map((r) => Number(r.jumlah_kunjungan)))

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="text-[15px] font-bold">
            Diagnosa terbanyak
          </CardTitle>
          <p className="text-xs text-muted-foreground">7 hari terakhir</p>
        </div>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "rajal", label: "R. Jalan" },
            { value: "ranap", label: "R. Inap" },
          ]}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {data.length === 0 && (
          <p className="text-sm text-muted-foreground">Belum ada data.</p>
        )}
        {data.map((row) => (
          <div key={row.kd_penyakit} className="flex flex-col gap-1.5">
            <div className="flex items-start gap-2 text-[13px] font-medium">
              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {row.kd_penyakit}
              </span>
              <span className="flex-1 break-words">{row.nm_penyakit}</span>
              <span className="font-bold tabular-nums">
                {Number(row.jumlah_kunjungan).toLocaleString("id-ID")}
              </span>
            </div>
            <div className="h-[5px] overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${(Number(row.jumlah_kunjungan) / max) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

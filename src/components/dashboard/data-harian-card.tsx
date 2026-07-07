import { Bed, CalendarClock, FlaskConical, Home, Scissors, Stethoscope, Syringe } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CARA_BAYAR_LABEL } from "@/lib/kd-poli"
import type { DataHarian } from "@/lib/queries/data-harian"

const TILE_STYLE = {
  ranap: "bg-[color-mix(in_oklch,var(--chart-bpjs)_12%,var(--card))]",
  igd: "bg-[color-mix(in_oklch,var(--chart-umum)_12%,var(--card))]",
  poliklinik: "bg-[color-mix(in_oklch,var(--chart-inhealth)_12%,var(--card))]",
  operasi: "bg-[color-mix(in_oklch,var(--chart-gender-p)_12%,var(--card))]",
  laboratorium: "bg-[color-mix(in_oklch,var(--chart-lab)_12%,var(--card))]",
  homecare: "bg-[color-mix(in_oklch,var(--chart-homecare)_12%,var(--card))]",
  vaksin: "bg-[color-mix(in_oklch,var(--chart-vaksin)_12%,var(--card))]",
} as const

function Tile({
  className,
  icon,
  title,
  total,
  children,
}: {
  className: string
  icon: React.ReactNode
  title: string
  total: number
  children: React.ReactNode
}) {
  return (
    <div className={`flex flex-col gap-2 rounded-lg p-4 ${className}`}>
      <div className="flex items-center gap-2 text-sm font-medium">
        {icon}
        {title}: {total.toLocaleString("id-ID")}
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

export function DataHarianCard({ data }: { data: DataHarian }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarClock className="size-4" />
          Data Harian
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Tile className={TILE_STYLE.ranap} icon={<Bed className="size-4" />} title="Rawat Inap" total={data.ranap.total}>
          {data.ranap.breakdown.map((b) => (
            <Badge key={b.kategori_bayar} variant="secondary">
              {CARA_BAYAR_LABEL[b.kategori_bayar]} {b.jumlah}
            </Badge>
          ))}
        </Tile>

        <Tile className={TILE_STYLE.igd} icon={<Stethoscope className="size-4" />} title="IGD" total={data.igd.total}>
          {data.igd.breakdown.map((b) => (
            <Badge key={b.status} variant="secondary">
              {b.status} {b.jumlah}
            </Badge>
          ))}
        </Tile>

        <Tile
          className={TILE_STYLE.poliklinik}
          icon={<Stethoscope className="size-4" />}
          title="Poliklinik"
          total={data.poliklinik.total}
        >
          {data.poliklinik.breakdown.map((b) => (
            <Badge key={b.kategori_bayar} variant="secondary">
              {CARA_BAYAR_LABEL[b.kategori_bayar]} {b.jumlah}
            </Badge>
          ))}
        </Tile>

        <Tile className={TILE_STYLE.operasi} icon={<Scissors className="size-4" />} title="Operasi" total={data.operasi.total}>
          {data.operasi.breakdown.map((b) => (
            <Badge key={b.kategori_bayar} variant="secondary">
              {CARA_BAYAR_LABEL[b.kategori_bayar]} {b.jumlah}
            </Badge>
          ))}
        </Tile>

        <Tile
          className={TILE_STYLE.laboratorium}
          icon={<FlaskConical className="size-4" />}
          title="Laboratorium"
          total={data.laboratorium.total}
        >
          {data.laboratorium.breakdown.map((b) => (
            <Badge key={b.kategori_bayar} variant="secondary">
              {CARA_BAYAR_LABEL[b.kategori_bayar]} {b.jumlah}
            </Badge>
          ))}
        </Tile>

        <Tile
          className={TILE_STYLE.homecare}
          icon={<Home className="size-4" />}
          title="Homecare"
          total={data.homecare.total}
        >
          {data.homecare.breakdown.map((b) => (
            <Badge key={b.kategori_bayar} variant="secondary">
              {CARA_BAYAR_LABEL[b.kategori_bayar]} {b.jumlah}
            </Badge>
          ))}
        </Tile>

        <Tile
          className={TILE_STYLE.vaksin}
          icon={<Syringe className="size-4" />}
          title="Vaksin"
          total={data.vaksin.total}
        >
          {data.vaksin.breakdown.map((b) => (
            <Badge key={b.kategori_bayar} variant="secondary">
              {CARA_BAYAR_LABEL[b.kategori_bayar]} {b.jumlah}
            </Badge>
          ))}
        </Tile>
      </CardContent>
    </Card>
  )
}

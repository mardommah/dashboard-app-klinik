import { useState } from "react"
import { geoMercator, geoPath } from "d3-geo"
import type { FeatureCollection, MultiPolygon } from "geojson"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { TopItem } from "@/lib/analisis"
import { fmt, pct, fmtPct } from "@/components/analisis/format"
import { ChartDialog } from "@/components/analisis/chart-dialog"
import geo from "@/lib/maros-kecamatan.geo.json"

// Batas kecamatan Kab. Maros dari OpenStreetMap (© OpenStreetMap contributors, ODbL).
const maros = geo as FeatureCollection<MultiPolygon, { nama: string }>
const W = 400
const H = 420
const path = geoPath(geoMercator().fitSize([W, H], maros))
const shapes = maros.features.map((f) => ({
  nama: f.properties.nama,
  kode: f.properties.nama.replace(/ /g, ""), // sama dgn kode dari kecamatanPerRange
  d: path(f) ?? "",
  center: path.centroid(f),
}))

/** Peta sebaran kunjungan per kecamatan di Kab. Maros, plus 5 besar kabupaten/kota asal pasien luar Maros. */
export function KecamatanMap({
  items,
  kabupaten,
  color,
}: {
  items: TopItem[]
  kabupaten: TopItem[] // per kabupaten/kota domisili, utk daftar asal luar Maros
  color: string
}) {
  const total = new Map(items.map((i) => [i.kode, i.total]))
  const max = Math.max(1, ...shapes.map((s) => total.get(s.kode) ?? 0))
  const grand = items.reduce((a, i) => a + i.total, 0)
  const kosong = total.get("-") ?? 0
  // Luar Maros dihitung dari kabupaten domisili (lebih andal dari nama kecamatan yg banyak salah ketik).
  const luarKab = kabupaten.filter((k) => k.kode !== "MAROS" && k.kode !== "-")
  const luar = luarKab.reduce((a, k) => a + k.total, 0)
  const top5 = luarKab.slice(0, 5)

  // Kecamatan yg di-hover/fokus + posisi tooltip (px, relatif ke pembungkus peta).
  const [hover, setHover] = useState<{
    kode: string
    x: number
    y: number
  } | null>(null)
  const hovered = hover && shapes.find((s) => s.kode === hover.kode)
  const rank = (kode: string) =>
    1 +
    shapes.filter((s) => (total.get(s.kode) ?? 0) > (total.get(kode) ?? 0))
      .length

  const map = (className: string) => (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg
        data-export-svg
        viewBox={`0 0 ${W} ${H}`}
        className={className}
        role="img"
        aria-label="Peta jumlah kunjungan per kecamatan di Kabupaten Maros"
      >
        {/* Yg di-hover digambar terakhir supaya garis tepinya tidak tertutup tetangga. */}
        {[...shapes]
          .sort(
            (a, b) =>
              Number(a.kode === hover?.kode) - Number(b.kode === hover?.kode)
          )
          .map((s) => {
            const n = total.get(s.kode) ?? 0
            const on = s.kode === hover?.kode
            return (
              <path
                key={s.kode}
                d={s.d}
                fill={n ? seqColor(n / max) : "var(--muted)"}
                stroke={on ? "var(--foreground)" : "var(--background)"}
                strokeWidth={on ? 2.5 : 1.5}
                className="cursor-pointer transition-[stroke-width] outline-none hover:brightness-110 focus-visible:brightness-110"
                tabIndex={0}
                aria-label={`${s.nama}: ${fmt(n)} kunjungan`}
                onMouseMove={(e) => {
                  const box =
                    e.currentTarget.ownerSVGElement!.parentElement!.getBoundingClientRect()
                  setHover({
                    kode: s.kode,
                    x: e.clientX - box.left,
                    y: e.clientY - box.top,
                  })
                }}
                onFocus={() => setHover({ kode: s.kode, x: 0, y: 0 })}
                onBlur={() => setHover(null)}
              />
            )
          })}
        {shapes.map((s) => (
          <text
            key={s.kode}
            x={s.center[0]}
            y={s.center[1]}
            textAnchor="middle"
            // 3 tingkat gelap: teks putih; 2 tingkat terang: teks navy
            fill={(total.get(s.kode) ?? 0) / max >= 0.4 ? "#ffffff" : "#1e3470"}
            className="pointer-events-none text-[9px] font-medium"
          >
            {s.nama}
            <tspan x={s.center[0]} dy="1.1em" className="font-bold">
              {fmt(total.get(s.kode) ?? 0)}
            </tspan>
          </text>
        ))}
      </svg>
      {hovered &&
        (() => {
          const n = total.get(hovered.kode) ?? 0
          return (
            <div
              className="pointer-events-none absolute z-10 min-w-40 rounded-lg border bg-background px-3 py-2 text-xs shadow-lg"
              style={{ left: hover.x + 12, top: hover.y + 12 }}
            >
              <div className="mb-1 font-semibold">{hovered.nama}</div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Kunjungan</span>
                <b className="tabular-nums">{fmt(n)}</b>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Porsi</span>
                <span className="tabular-nums">{fmtPct(pct(n, grand))}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Peringkat</span>
                <span className="tabular-nums">
                  {rank(hovered.kode)} dari {shapes.length}
                </span>
              </div>
            </div>
          )
        })()}
    </div>
  )

  return (
    <Card data-export-chart="Peta Kunjungan Kab. Maros · Rawat Jalan">
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle className="text-base">
          Peta Kunjungan Kab. Maros · Rawat Jalan
        </CardTitle>
        <ChartDialog
          title="Peta Kunjungan Kab. Maros · Rawat Jalan"
          render={() => map("mx-auto h-[75vh] w-auto")}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {map("mx-auto w-full max-w-md")}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Sedikit</span>
          <span className="flex h-2 flex-1 overflow-hidden rounded-full">
            {[5, 4, 3, 2, 1].map((i) => (
              <span
                key={i}
                className="flex-1"
                style={{ background: `var(--seq-${i})` }}
              />
            ))}
          </span>
          <span>Banyak ({fmt(max)})</span>
        </div>
        <div className="flex flex-col gap-1.5 rounded-lg border p-3 text-sm">
          <div className="flex justify-between gap-2">
            <span className="font-medium">Pasien luar Kab. Maros</span>
            <b className="tabular-nums">
              {fmt(luar)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {fmtPct(pct(luar, grand))}
              </span>
            </b>
          </div>
          {top5.map((k) => (
            <div key={k.kode} className="flex items-center gap-2 text-xs">
              <span className="w-28 shrink-0 truncate" title={k.nama}>
                {k.nama}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${pct(k.total, top5[0].total)}%`,
                    background: color,
                  }}
                />
              </span>
              <span className="w-12 text-right tabular-nums">
                {fmt(k.total)}
              </span>
            </div>
          ))}
          {luarKab.length > 5 && (
            <p className="text-xs text-muted-foreground">
              + {fmt(luarKab.length - 5)} kabupaten/kota lain
            </p>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Tanpa kecamatan tercatat:{" "}
          <b className="tabular-nums">{fmt(kosong)}</b>
        </p>
        <p className="text-[10px] text-muted-foreground">
          Batas wilayah © OpenStreetMap contributors
        </p>
      </CardContent>
    </Card>
  )
}

/** Skala sekuensial navy 5 tingkat (DESIGN.md §2.2): rasio 0..1 ke --seq-5 (terang) .. --seq-1 (gelap). */
function seqColor(ratio: number) {
  return `var(--seq-${5 - Math.min(4, Math.floor(ratio * 5))})`
}

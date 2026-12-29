import type { ReportChart } from "@/lib/report"

// Ubah diagram yang sedang tampil (sesuai jenis yang dipilih) jadi PNG untuk laporan.
// Kartu ditandai `data-export-chart="<judul>"`; item legenda `data-slot="chart-legend-item"`.

const SCALE = 2 // kerapatan piksel, supaya tajam saat dicetak
const FONT = '"Plus Jakarta Sans", Arial, sans-serif'
const LEGEND_ROW = 18
const SVG = "svg[data-export-svg], .recharts-wrapper > svg.recharts-surface"

// Gaya dari class/CSS var tidak ikut saat SVG jadi gambar, jadi ditulis langsung ke tiap elemen.
const STYLE_PROPS = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "opacity",
  "font-size",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "paint-order",
  "visibility",
  "display",
]

interface Snapshot {
  title: string
  width: number
  height: number
  svg: string
  legend: { color: string; text: string }[]
}

const cards = () => [
  ...document.querySelectorAll<HTMLElement>("[data-export-chart]"),
]

/** Tunggu animasi diagram selesai: isi SVG sama di dua pemeriksaan berturut-turut (maks ±3 detik). */
async function settled() {
  const read = () =>
    cards()
      .map((c) => c.querySelector(SVG)?.outerHTML ?? "")
      .join("")
  let before = read()
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 200))
    const now = read()
    if (now === before) return
    before = now
  }
}

function snapshot(card: HTMLElement): Snapshot | null {
  const svg = card.querySelector<SVGSVGElement>(SVG)
  if (!svg) return null // mis. sedang tampil sebagai daftar
  const { width, height } = svg.getBoundingClientRect()
  if (!width || !height) return null

  const clone = svg.cloneNode(true) as SVGSVGElement
  const copies = clone.querySelectorAll<SVGElement>("*")
  svg.querySelectorAll("*").forEach((el, i) => {
    const style = getComputedStyle(el)
    for (const p of STYLE_PROPS)
      copies[i].style.setProperty(p, style.getPropertyValue(p))
  })
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  clone.setAttribute("width", String(width))
  clone.setAttribute("height", String(height))
  clone.removeAttribute("class")
  clone.style.cssText = `width:${width}px;height:${height}px;font-family:${FONT};font-size:${getComputedStyle(svg).fontSize}`

  return {
    title: card.dataset.exportChart ?? "",
    width,
    height,
    svg: new XMLSerializer().serializeToString(clone),
    legend: [...card.querySelectorAll('[data-slot="chart-legend-item"]')].map(
      (item) => {
        const [swatch, ...texts] = item.children
        return {
          color: getComputedStyle(swatch).backgroundColor,
          text: texts.length
            ? texts.map((t) => t.textContent.trim()).join("  ")
            : item.textContent.trim(),
        }
      }
    ),
  }
}

/** Selalu mode terang: laporan dicetak di kertas putih. Sinkron, jadi layar tidak sempat berkedip. */
function snapshotLight() {
  const root = document.documentElement
  const dark = root.classList.contains("dark")
  if (dark) root.classList.remove("dark")
  try {
    return cards()
      .map(snapshot)
      .filter((s) => s !== null)
  } finally {
    if (dark) root.classList.add("dark")
  }
}

async function render(s: Snapshot): Promise<ReportChart> {
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.svg)}`
  await img.decode()

  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas tidak tersedia")
  const font = `11px ${FONT}`
  ctx.font = font

  // Legenda dalam kolom sama lebar, sebanyak yang muat.
  const widest = Math.max(
    0,
    ...s.legend.map((l) => ctx.measureText(l.text).width)
  )
  const perRow = Math.max(1, Math.floor(s.width / (widest + 32)))
  const legendHeight = s.legend.length
    ? Math.ceil(s.legend.length / perRow) * LEGEND_ROW + 8
    : 0
  const height = Math.ceil(s.height + legendHeight)
  const width = Math.ceil(s.width)
  canvas.width = width * SCALE
  canvas.height = height * SCALE
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, width, height)
  ctx.font = font
  ctx.textBaseline = "middle"
  s.legend.forEach((l, i) => {
    const x = (i % perRow) * (width / perRow)
    const y = Math.floor(i / perRow) * LEGEND_ROW + LEGEND_ROW / 2
    ctx.fillStyle = l.color
    ctx.fillRect(x, y - 5, 10, 10)
    ctx.fillStyle = "#151a26"
    ctx.fillText(l.text, x + 15, y)
  })
  ctx.drawImage(img, 0, legendHeight, s.width, s.height)

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r))
  if (!blob) throw new Error("Diagram gagal diubah jadi gambar")
  return { title: s.title, width, height, png: await blob.arrayBuffer() }
}

/** Semua diagram di halaman, urut sesuai tampilan. */
export async function captureCharts(): Promise<ReportChart[]> {
  if (cards().length === 0) return []
  await settled()
  return Promise.all(snapshotLight().map(render))
}

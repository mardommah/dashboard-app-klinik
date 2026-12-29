// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { StackChart } from "@/components/analisis/stack-chart"

const NAMES = ["MANDAI", "LAU", "Lainnya"]

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
})
afterEach(cleanup)

const item = (name: string) =>
  screen.getByRole("button", { name: new RegExp(name) })
const shown = () =>
  NAMES.filter((n) => item(n).getAttribute("aria-pressed") === "true")

describe("klik legenda", () => {
  it("sembunyikan, tampilkan semua, dan minimal satu tetap tampil", () => {
    render(
      <StackChart
        title="T"
        columns={["Jan"]}
        series={NAMES.map((label, i) => ({
          key: `s${i}`,
          label,
          color: "red",
        }))}
        items={NAMES.map((nama, i) => ({
          kode: `s${i}`,
          nama,
          counts: [50],
          total: 50,
        }))}
      />
    )
    fireEvent.click(item("Lainnya"))
    expect(shown()).toEqual(["MANDAI", "LAU"])
    expect(item("MANDAI").textContent).toContain("50%") // porsi dari yang tampil
    // legenda laporan (chart-capture) hanya berisi yang tampil
    expect(
      document.querySelectorAll('[data-slot="chart-legend-item"]')
    ).toHaveLength(2)
    fireEvent.click(item("LAU"))
    fireEvent.click(item("MANDAI"))
    expect(shown()).toEqual(["MANDAI"])
    fireEvent.click(screen.getByText("Tampilkan semua"))
    expect(shown()).toEqual(NAMES)
  })
})

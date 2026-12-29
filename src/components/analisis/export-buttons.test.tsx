// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ExportButtons } from "@/components/analisis/export-buttons"
import { downloadExcel } from "@/lib/export-excel"
import { downloadPdf } from "@/lib/export-pdf"

vi.mock("@/lib/export-excel", () => ({ downloadExcel: vi.fn() }))
vi.mock("@/lib/export-pdf", () => ({ downloadPdf: vi.fn() }))

const report = { title: "T", subtitle: "S", filename: "f", tables: [] }
const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>("button", { name })

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe("tombol unduh", () => {
  it("nonaktif selama data belum siap", () => {
    render(<ExportButtons getReport={null} />)
    expect(button("Unduh PDF").disabled).toBe(true)
    expect(button("Unduh Excel").disabled).toBe(true)
  })

  it("tiap tombol mengunduh formatnya sendiri", async () => {
    render(<ExportButtons getReport={() => report} />)
    fireEvent.click(button("Unduh PDF"))
    await vi.waitFor(() => expect(button("Unduh Excel").disabled).toBe(false))
    expect(downloadPdf).toHaveBeenCalledWith({ ...report, charts: [] })
    expect(downloadExcel).not.toHaveBeenCalled()
    fireEvent.click(button("Unduh Excel"))
    await vi.waitFor(() => expect(downloadExcel).toHaveBeenCalledWith({ ...report, charts: [] }))
  })

  it("gagal: pesan tampil & tombol aktif lagi", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(downloadPdf).mockRejectedValueOnce(new Error("x"))
    render(<ExportButtons getReport={() => report} />)
    fireEvent.click(button("Unduh PDF"))
    expect((await screen.findByRole("alert")).textContent).toContain("Gagal")
    expect(button("Unduh PDF").disabled).toBe(false)
  })
})

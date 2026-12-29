import { describe, expect, it } from "vitest"
import { spreadLabels } from "@/lib/spread-labels"

describe("spreadLabels", () => {
  it("tidak menggeser label yang sudah renggang", () => {
    expect(spreadLabels([80, 10, 40], 11, 100)).toEqual([80, 10, 40])
  })

  it("memisahkan label rapat, urutan atas-bawah tetap", () => {
    const ys = [50, 52, 51, 95, 96, 96, 10]
    const out = spreadLabels(ys, 11, 100)
    const sorted = [...out].sort((a, b) => a - b)
    sorted.slice(1).forEach((y, i) => {
      expect(y - sorted[i]).toBeGreaterThanOrEqual(11 - 1e-9)
    })
    expect(Math.max(...out)).toBeLessThanOrEqual(100)
    expect(out[0]).toBeLessThan(out[2])
    expect(out[2]).toBeLessThan(out[1])
  })
})

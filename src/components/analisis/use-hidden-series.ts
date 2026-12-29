import { useState } from "react"

/** Seri yang disembunyikan lewat klik legenda. Minimal satu dari `keys` selalu tampil. */
export function useHiddenSeries() {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const toggle = (key: string, keys: string[]) =>
    setHidden((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      return keys.every((k) => next.has(k)) ? prev : next
    })
  return { hidden, toggle, showAll: () => setHidden(new Set()) }
}

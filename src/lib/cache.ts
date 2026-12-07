const TTL_MS = 15 * 60 * 1000 // 15 menit — disamain ama interval cron refresh di start.js

interface Entry<T> {
  value: T
  expiresAt: number
}

const MAX_ENTRIES = 500 // batas memori: tiap kombinasi filter analisis jadi 1 entri
const store = new Map<string, Entry<unknown>>()
const inFlight = new Map<string, Promise<unknown>>()

/** Cache in-memory TTL 1 jam, single-flight (concurrent miss cuma trigger 1x compute). */
export async function cached<T>(key: string, compute: () => Promise<T>): Promise<T> {
  const hit = store.get(key)
  if (hit && hit.expiresAt > Date.now()) return hit.value as T

  const pending = inFlight.get(key)
  if (pending) return pending as Promise<T>

  const promise = compute()
    .then((value) => {
      store.delete(key) // set ulang supaya urutan Map = urutan insert terbaru
      store.set(key, { value, expiresAt: Date.now() + TTL_MS })
      if (store.size > MAX_ENTRIES) evict()
      inFlight.delete(key)
      return value
    })
    .catch((err) => {
      inFlight.delete(key)
      throw err
    })

  inFlight.set(key, promise)
  return promise
}

/** Buang entri kedaluwarsa; kalau masih penuh, buang yang paling lama di-insert. */
function evict() {
  const now = Date.now()
  for (const [k, e] of store) if (e.expiresAt <= now) store.delete(k)
  for (const k of store.keys()) {
    if (store.size <= MAX_ENTRIES) break
    store.delete(k)
  }
}

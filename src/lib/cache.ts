const TTL_MS = 15 * 60 * 1000 // 15 menit — disamain ama interval cron refresh di start.js

interface Entry<T> {
  value: T
  expiresAt: number
}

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
      store.set(key, { value, expiresAt: Date.now() + TTL_MS })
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

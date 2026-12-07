import { createServerFn } from "@tanstack/react-start"
import { getRequestIP } from "@tanstack/react-start/server"
import {
  appSession,
  clearFailures,
  isLocked,
  recordFailure,
  verifyCredentials,
} from "@/lib/session"

export const getCurrentUser = createServerFn({ method: "GET" }).handler(async () => {
  const session = await appSession()
  return session.data.username ?? null
})

export const login = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => {
    const d = (data ?? {}) as { username?: unknown; password?: unknown }
    if (typeof d.username !== "string" || typeof d.password !== "string") {
      throw new Error("Input tidak valid")
    }
    return { username: d.username.trim().slice(0, 64), password: d.password.slice(0, 256) }
  })
  .handler(async ({ data }) => {
    // shortcut: xForwardedFor dipercaya; aman hanya kalau app di belakang reverse proxy yang menimpa header ini.
    const ipKey = `ip:${getRequestIP({ xForwardedFor: true }) ?? "unknown"}`
    // Prefix "user:" memisahkan namespace, supaya username "ip:x.x.x.x" tidak bisa mengunci IP orang lain.
    const userKey = `user:${data.username}`
    if (isLocked(ipKey) || isLocked(userKey)) {
      return { ok: false as const, error: "Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi." }
    }
    if (!(await verifyCredentials(data.username, data.password))) {
      recordFailure(userKey)
      recordFailure(ipKey)
      return { ok: false as const, error: "Username atau password salah." }
    }
    clearFailures(userKey)
    const session = await appSession()
    await session.update({ username: data.username })
    return { ok: true as const }
  })

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  const session = await appSession()
  await session.clear()
})

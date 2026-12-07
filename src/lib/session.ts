import { useSession } from "@tanstack/react-start/server"

export { verifyCredentials } from "@/lib/password"

interface SessionData {
  username?: string
}

const SESSION_MAX_AGE_SEC = 8 * 60 * 60 // 8 jam, kira-kira 1 shift kerja

function sessionConfig() {
  const password = process.env.SESSION_SECRET
  if (!password || password.length < 32) {
    throw new Error("SESSION_SECRET wajib diisi di .env (minimal 32 karakter)")
  }
  return {
    password,
    name: "klinik-session",
    maxAge: SESSION_MAX_AGE_SEC,
    sessionHeader: false as const,
    cookie: {
      path: "/",
      httpOnly: true,
      sameSite: "lax" as const,
      // Cookie `secure` hanya terkirim lewat HTTPS. Set SESSION_COOKIE_SECURE=false kalau app diakses via http:// di LAN.
      secure: process.env.SESSION_COOKIE_SECURE !== "false",
    },
  }
}

export function appSession() {
  return useSession<SessionData>(sessionConfig())
}

/** Lempar error kalau belum login. Wajib dipanggil di setiap server fn yang datanya butuh login. */
export async function requireUser(): Promise<string> {
  const session = await appSession()
  if (!session.data.username) throw new Error("Unauthorized")
  return session.data.username
}

const MAX_FAILURES = 5 // per username
// Per IP lebih longgar: staf klinik bisa berbagi satu IP (NAT/LAN).
const MAX_FAILURES_PER_IP = 20
const LOCK_MS = 15 * 60 * 1000
const MAX_ENTRIES = 10_000 // batas memori kalau penyerang spam username acak
// shortcut: lockout in-memory, hilang saat restart & tidak dibagi antar proses. Pindah ke Redis/DB kalau app di-scale >1 proses.
const failures = new Map<string, { count: number; lockedUntil: number; firstAt: number }>()

function maxFor(key: string) {
  return key.startsWith("ip:") ? MAX_FAILURES_PER_IP : MAX_FAILURES
}

export function isLocked(key: string): boolean {
  const f = failures.get(key)
  return !!f && f.lockedUntil > Date.now()
}

export function recordFailure(key: string): void {
  const now = Date.now()
  let f = failures.get(key)
  // Hitungan gagal di-reset kalau sudah lewat 1 jendela LOCK_MS.
  if (!f || (f.lockedUntil <= now && now - f.firstAt > LOCK_MS)) {
    f = { count: 0, lockedUntil: 0, firstAt: now }
  }
  f.count += 1
  if (f.count >= maxFor(key)) {
    f.lockedUntil = now + LOCK_MS
    f.count = 0
    f.firstAt = now
  }
  failures.delete(key)
  failures.set(key, f)
  if (failures.size > MAX_ENTRIES) evictOne(now)
}

/** Buang entri tertua yang TIDAK sedang terkunci, supaya spam username acak tidak bisa menghapus lock aktif. */
function evictOne(now: number) {
  for (const [k, e] of failures) {
    if (e.lockedUntil <= now) {
      failures.delete(k)
      return
    }
  }
  // shortcut: kalau semua 10k entri terkunci, lock tertua tetap dibuang. Pindah ke Redis/DB kalau ini jadi masalah.
  const oldest = failures.keys().next().value
  if (oldest !== undefined) failures.delete(oldest)
}

export function clearFailures(key: string): void {
  failures.delete(key)
}

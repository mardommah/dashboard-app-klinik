import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"

const HASH_BYTES = 64

/** Format satu entri hash: `<saltHex>:<hashHex>` (scrypt, 64 byte). */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex")
  return `${salt}:${scryptSync(password, salt, HASH_BYTES).toString("hex")}`
}

const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>
// Dipakai saat username tidak ada, supaya waktu respons sama (tidak bocor username mana yang valid).
const DUMMY_SALT = randomBytes(16).toString("hex")

/** AUTH_USERS format: `user1:saltHex:hashHex,user2:saltHex:hashHex` (buat via `bun scripts/hash-password.ts`). */
export async function verifyCredentials(
  username: string,
  password: string,
  authUsers = process.env.AUTH_USERS ?? "",
): Promise<boolean> {
  for (const entry of authUsers.split(",")) {
    const [user, salt, hash] = entry.trim().split(":")
    if (!user || !salt || !hash || user !== username) continue
    const expected = Buffer.from(hash, "hex")
    if (expected.length !== HASH_BYTES) return false
    // Async: scrypt jalan di threadpool, tidak menahan request lain.
    return timingSafeEqual(await scryptAsync(password, salt, HASH_BYTES), expected)
  }
  await scryptAsync(password, DUMMY_SALT, HASH_BYTES)
  return false
}

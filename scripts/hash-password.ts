// Pakai: bun scripts/hash-password.ts <username> <password>
// Output: satu entri AUTH_USERS. Gabung beberapa user dengan koma.
import { hashPassword } from "../src/lib/password"

const [username, password] = process.argv.slice(2)
if (!username || !password || username.includes(":") || username.includes(",")) {
  console.error("Pakai: bun scripts/hash-password.ts <username> <password>  (username tanpa ':' atau ',')")
  process.exit(1)
}
console.log(`${username}:${hashPassword(password)}`)

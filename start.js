import { join } from "node:path"
import handler from "./dist/server/server.js"

const clientDir = join(import.meta.dir, "dist/client")

const port = Number(process.env.PORT) || 3000

Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url)
    if (url.pathname !== "/") {
      const file = Bun.file(join(clientDir, url.pathname))
      if (await file.exists()) return new Response(file)
    }
    return handler.fetch(req)
  },
})

console.log(`dashboard-app listening on :${port}`)

const REFRESH_INTERVAL_MS = 15 * 60 * 1000

async function refreshCache() {
  try {
    const res = await handler.fetch(new Request("http://localhost/"))
    await res.text() // drain body biar SSR + cache-set beneran kelar
    console.log(`[cron] cache refreshed at ${new Date().toISOString()}`)
  } catch (err) {
    console.error("[cron] cache refresh failed:", err)
  }
}

setInterval(refreshCache, REFRESH_INTERVAL_MS)
refreshCache() // warm langsung pas boot, gak nunggu 15 menit pertama

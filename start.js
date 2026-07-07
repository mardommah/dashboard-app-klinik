import { join } from "node:path"

const clientDir = join(import.meta.dir, "dist/client")
const { default: handler } = await import("./dist/server/server.js")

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

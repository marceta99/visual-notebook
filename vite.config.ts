import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { BOARD_KEY } from './src/boardKey.ts'

// Dev-only store for whiteboard state: GET/PUT /__board/<key> <-> src/boards/<key>/board.json, key = project or project/feature.
// The file is never imported by the app, so writing it does not trigger a reload.
function boardStore(): Plugin {
  return {
    name: 'board-store',
    configureServer(server) {
      // Live sync: tell open pages when board.json is changed by someone else (e.g. `npm run board:note`).
      // Our own PUT writes are recognised by content and skipped.
      const lastWritten = new Map<string, string>()
      const onFile = (path: string) => {
        const m = path.replace(/\\/g, '/').match(/\/src\/boards\/(.+)\/board\.json$/)
        if (!m || !BOARD_KEY.test(m[1])) return
        try {
          if (readFileSync(path, 'utf8') === lastWritten.get(m[1])) return
        } catch {
          return
        }
        server.ws.send({ type: 'custom', event: 'board:changed', data: { key: m[1] } })
      }
      server.watcher.on('change', onFile).on('add', onFile)

      server.middlewares.use('/__board', (req, res) => {
        const key = (req.url ?? '').split('?')[0].slice(1)
        const dir = join(server.config.root, 'src/boards', key)
        if (!BOARD_KEY.test(key) || !existsSync(dir)) {
          res.statusCode = 404
          return res.end()
        }
        const file = join(dir, 'board.json')
        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json')
          return res.end(existsSync(file) ? readFileSync(file) : 'null')
        }
        if (req.method === 'PUT') {
          const chunks: Buffer[] = []
          req.on('data', (c) => chunks.push(c))
          req.on('end', () => {
            try {
              const data = JSON.parse(Buffer.concat(chunks).toString())
              const text = JSON.stringify(data, null, 1) + '\n'
              lastWritten.set(key, text)
              writeFileSync(file, text)
              res.statusCode = 204
            } catch {
              res.statusCode = 400
            }
            res.end()
          })
          return
        }
        res.statusCode = 405
        res.end()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), boardStore()],
  server: { port: 5000, strictPort: true },
})

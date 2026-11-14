import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Dev-only store for whiteboard state: GET/PUT /__board/<slug> <-> src/boards/<slug>/board.json.
// The file is never imported by the app, so writing it does not trigger a reload.
function boardStore(): Plugin {
  return {
    name: 'board-store',
    configureServer(server) {
      server.middlewares.use('/__board', (req, res) => {
        const slug = (req.url ?? '').split('?')[0].slice(1)
        const dir = join(server.config.root, 'src/boards', slug)
        if (!/^[a-z0-9-]+$/.test(slug) || !existsSync(dir)) {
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
              writeFileSync(file, JSON.stringify(data, null, 1) + '\n')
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

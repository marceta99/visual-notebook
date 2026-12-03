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

// Dev-only: PUT /__doc/<key>/<doc> overwrites an existing src/boards/<key>/docs/<doc>.md (edited on the doc card).
// ponytail: last write wins; if an agent edits the same file meanwhile, one of the edits is lost.
function docStore(): Plugin {
  return {
    name: 'doc-store',
    configureServer(server) {
      server.middlewares.use('/__doc', (req, res) => {
        const parts = (req.url ?? '').split('?')[0].slice(1).split('/')
        const doc = parts.pop() ?? ''
        const key = parts.join('/')
        const file = join(server.config.root, 'src/boards', key, 'docs', doc + '.md')
        if (req.method !== 'PUT') {
          res.statusCode = 405
          return res.end()
        }
        if (!BOARD_KEY.test(key) || !/^[\w-]+$/.test(doc) || !existsSync(file)) {
          res.statusCode = 404
          return res.end()
        }
        const chunks: Buffer[] = []
        req.on('data', (c) => chunks.push(c))
        req.on('end', () => {
          writeFileSync(file, Buffer.concat(chunks))
          res.statusCode = 204
          res.end()
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), boardStore(), docStore()],
  server: { port: 5000, strictPort: true },
})

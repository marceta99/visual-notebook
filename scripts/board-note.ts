// Append a violet note to a board: node scripts/board-note.ts <key> "text" [--near <shapeId>]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { toRichText } from '@tldraw/tlschema'
import { getIndexAbove } from '@tldraw/utils'
import { absPos, shapeSize, type Snapshot } from './board-read.ts'

const args = process.argv.slice(2)
const nearAt = args.indexOf('--near')
const near = nearAt >= 0 ? args.splice(nearAt, 2)[1] : undefined
const [key, text] = args
if (!key || !/^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(key) || !text) {
  console.error('usage: node scripts/board-note.ts <project[/feature]> "text" [--near <shapeId>]')
  process.exit(1)
}
const file = join(import.meta.dirname, '..', 'src/boards', key, 'board.json')
const snap: Snapshot | null = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
if (!snap) {
  console.error(`No board.json for ${key}. Open http://localhost:5000/${key} once first, then retry.`)
  process.exit(1)
}

const pageId = Object.keys(snap.store).find((id) => id.startsWith('page:')) ?? 'page:page'
const onPage = Object.values(snap.store).filter((r) => r.typeName === 'shape' && r.parentId === pageId)
const maxIndex = onPage.map((s) => s.index as string).sort((a, b) => (a < b ? -1 : 1)).at(-1)

let x = 0
let y = 0
const target = near ? snap.store[near.startsWith('shape:') ? near : `shape:${near}`] : undefined
if (near && !target) {
  console.error(`No shape ${near} on ${key}`)
  process.exit(1)
}
if (target) {
  const p = absPos(snap, target)
  x = p.x + shapeSize(target).w + 40
  y = p.y
} else if (onPage.length) {
  x = Math.max(...onPage.map((s) => absPos(snap, s).x + shapeSize(s).w)) + 40
  y = Math.min(...onPage.map((s) => absPos(snap, s).y))
}

const id = `shape:agent-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
snap.store[id] = {
  x: Math.round(x),
  y: Math.round(y),
  rotation: 0,
  isLocked: false,
  opacity: 1,
  meta: {},
  id,
  type: 'note',
  props: {
    color: 'violet',
    labelColor: 'black',
    size: 'm',
    font: 'draw',
    fontSizeAdjustment: 1,
    align: 'middle',
    verticalAlign: 'middle',
    growY: 0,
    url: '',
    richText: toRichText(text),
    scale: 1,
    textLastEditedBy: null,
  },
  parentId: pageId,
  index: maxIndex ? getIndexAbove(maxIndex) : 'a1',
  typeName: 'shape',
}
writeFileSync(file, JSON.stringify(snap, null, 1) + '\n')
console.log(`Added violet note ${id.slice(6)} at ${Math.round(x)},${Math.round(y)} on ${key}`)

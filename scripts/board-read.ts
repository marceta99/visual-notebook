// Compact plain-text dump of a board for agents: node scripts/board-read.ts <key>
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/* eslint-disable @typescript-eslint/no-explicit-any */
type Rec = Record<string, any>
export type Snapshot = { store: Record<string, Rec> }

/** Plain text of a tldraw richText (ProseMirror doc): paragraphs/hard breaks become newlines. */
export function richTextToString(node: any): string {
  if (!node) return ''
  if (node.type === 'text') return node.text ?? ''
  if (node.type === 'hardBreak') return '\n'
  const inner = (node.content ?? []).map(richTextToString)
  return node.type === 'doc' || node.type === 'bulletList' || node.type === 'orderedList' ? inner.join('\n') : inner.join('')
}

const clean = (s: string) => s.replace(/\s*\n\s*/g, ' / ').trim()
const shapes = (snap: Snapshot) => Object.values(snap.store).filter((r) => r.typeName === 'shape')

/** Label of a shape: its text, frame name, or the scene/doc file it shows. */
export function shapeLabel(s: Rec): string {
  const p = s.props ?? {}
  if (s.type === 'scene') return p.scene
  if (s.type === 'doc') return `${p.doc}.md`
  if (s.type === 'frame') return p.name ?? ''
  return clean(richTextToString(p.richText))
}

/** Absolute position (parent offsets summed; rotation ignored). */
export function absPos(snap: Snapshot, s: Rec): { x: number; y: number } {
  let x = s.x ?? 0
  let y = s.y ?? 0
  for (let p = snap.store[s.parentId]; p?.typeName === 'shape'; p = snap.store[p.parentId]) {
    x += p.x ?? 0
    y += p.y ?? 0
  }
  return { x, y }
}

/** Width and height; notes are 200 wide, text and arrows count as 0 when unknown. */
export const shapeSize = (s: Rec) => ({
  w: s.props?.w ?? (s.type === 'note' ? 200 : 0),
  h: s.props?.h ?? (s.type === 'note' ? 200 + (s.props?.growY ?? 0) : 0),
})

const r = Math.round

export function describeBoard(snap: Snapshot, docs: string[] = [], key = ''): string[] {
  const all = shapes(snap)
  const arrows = all.filter((s) => s.type === 'arrow')
  const frames = all.filter((s) => s.type === 'frame')
  const frameOf = (s: Rec) => {
    for (let p = snap.store[s.parentId]; p?.typeName === 'shape'; p = snap.store[p.parentId]) if (p.type === 'frame') return p.id
    return null
  }
  const name = (id: string) => (snap.store[id] ? shapeLabel(snap.store[id]) || `${snap.store[id].type} ${id.slice(6)}` : '?')
  const line = (s: Rec) => {
    const { x, y } = absPos(snap, s)
    const col = s.type === 'note' || s.type === 'geo' ? `[${s.props.color}]` : ''
    const geo = s.type === 'geo' ? `:${s.props.geo}` : ''
    const label = shapeLabel(s)
    return `  ${s.type}${geo}${col}${label ? ` "${label}"` : ''} @${r(x)},${r(y)} ${s.id.slice(6)}`
  }
  const sorted = (xs: Rec[]) => xs.sort((a, b) => absPos(snap, a).y - absPos(snap, b).y || absPos(snap, a).x - absPos(snap, b).x)
  const rest = all.filter((s) => s.type !== 'arrow' && s.type !== 'frame' && s.type !== 'draw' && s.type !== 'highlight')
  const out = [`board ${key}`.trim()]

  for (const f of frames) {
    const { x, y } = absPos(snap, f)
    out.push(`frame "${f.props.name}" @${r(x)},${r(y)} ${r(f.props.w)}x${r(f.props.h)} ${f.id.slice(6)}`)
    out.push(...sorted(rest.filter((s) => frameOf(s) === f.id)).map(line))
  }
  const loose = sorted(rest.filter((s) => frameOf(s) === null))
  if (loose.length) out.push(frames.length ? 'outside frames' : 'shapes', ...loose.map(line))

  if (arrows.length) {
    out.push('arrows')
    for (const a of arrows) {
      const end = (t: string) => {
        const b = Object.values(snap.store).find((x) => x.typeName === 'binding' && x.fromId === a.id && x.props?.terminal === t)
        return b ? name(b.toId) : '(free)'
      }
      const text = shapeLabel(a)
      out.push(`  ${end('start')} -> ${end('end')}${text ? ` "${text}"` : ''}`)
    }
  }
  if (docs.length) out.push(`docs: ${docs.join(', ')}`)
  return out
}

if (import.meta.main) {
  const key = process.argv[2]
  if (!key || !/^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(key)) {
    console.error('usage: node scripts/board-read.ts <project[/feature]>')
    process.exit(1)
  }
  const dir = join(import.meta.dirname, '..', 'src/boards', key)
  if (!existsSync(dir)) {
    console.error(`No board folder ${dir}`)
    process.exit(1)
  }
  const file = join(dir, 'board.json')
  const snap: Snapshot | null = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
  const docsDir = join(dir, 'docs')
  const docs = existsSync(docsDir) ? readdirSync(docsDir).filter((f) => f.endsWith('.md')) : []
  if (!snap) console.log(`board ${key}\n(no board.json yet: open the page once)${docs.length ? `\ndocs: ${docs.join(', ')}` : ''}`)
  else console.log(describeBoard(snap, docs, key).join('\n'))
}

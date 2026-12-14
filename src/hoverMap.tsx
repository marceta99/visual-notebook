import { createContext, useContext, useState, type ReactNode } from 'react'
import { Arrow, type Point } from './diagram'
import { palette } from './kit'

// SVG map with hover examples: a static map of cards (title, tech, one sentence) in coloured zones.
// Hovering a card grows it and shows an example of its output. Example: examples/hover-map.

export type Kind = 'data' | 'search' | 'answer' | 'eval' | 'infra' | 'user'

export const KIND: Record<Kind, { color: string; bg: string; label: string }> = {
  data: { color: '#0f766e', bg: '#f0fdfa', label: 'Data / indexing' },
  search: { color: '#2563eb', bg: '#eff6ff', label: 'Retrieval' },
  answer: { color: '#7c3aed', bg: '#f5f3ff', label: 'Generation' },
  eval: { color: '#b45309', bg: '#fffbeb', label: 'Evaluation' },
  infra: { color: '#475569', bg: '#f8fafc', label: 'Infrastructure' },
  user: { color: '#be185d', bg: '#fdf2f8', label: 'User' },
}

export const W = 260 // node width
export const H = 150 // node height
export const col = (i: number) => 40 + i * 300 // x of column i: 40, 340, 640, …

/** Split text into lines of at most `max` characters (on spaces). */
const wrap = (text: string, max: number) =>
  text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1]
    if (last !== undefined && (last + ' ' + word).length <= max) lines[lines.length - 1] = last + ' ' + word
    else lines.push(word)
    return lines
  }, [])

/** What a node shows on hover: an example of its output and one sentence on what that output is. */
export type Example = { out: string[]; what: string }

type NodeProps = {
  x: number
  y: number
  kind: Kind
  title: string
  tech: string
  desc: string
  m?: string // short badge, e.g. "M6" or "2.1"
  w?: number
  h?: number
  ex?: Example
}

// The hovered node is drawn again, expanded, after everything else, so it sits on top of its neighbours.
const HoverCtx = createContext<(n: NodeProps | null) => void>(() => {})

/** Wrap a diagram's content: nodes with `ex` expand on hover. `width`/`height` keep the card inside the drawing. */
export function Hover({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const [hovered, setHovered] = useState<NodeProps | null>(null)
  return (
    <HoverCtx.Provider value={setHovered}>
      {children}
      {hovered && <Expanded n={hovered} width={width} height={height} />}
    </HoverCtx.Provider>
  )
}

function Header({ x, y, w, kind, title, tech, m }: { x: number; y: number; w: number; kind: Kind; title: string; tech: string; m?: string }) {
  const k = KIND[kind]
  return (
    <g>
      <rect x={x} y={y} width={w} height={6} rx={3} fill={k.color} />
      <text x={x + 16} y={y + 32} fontSize={16} fontWeight={700} fill={palette.text}>{title}</text>
      {m && (
        <g>
          <rect x={x + w - 50} y={y + 16} width={38} height={22} rx={11} fill={k.bg} stroke={k.color} strokeWidth={1} />
          <text x={x + w - 31} y={y + 31} fontSize={12} fontWeight={700} fill={k.color} textAnchor="middle">{m}</text>
        </g>
      )}
      <text x={x + 16} y={y + 53} fontSize={12} fontWeight={600} fill={k.color}>{tech}</text>
    </g>
  )
}

/** A pipeline part: title, the tech that does it, and one sentence on what it does. */
export function Node(props: NodeProps) {
  const { x, y, kind, title, tech, desc, m, w = W, h = H, ex } = props
  const k = KIND[kind]
  const setHovered = useContext(HoverCtx)
  return (
    <g
      style={ex ? { pointerEvents: 'all', cursor: 'help' } : undefined}
      onMouseEnter={ex ? () => setHovered(props) : undefined}
      onMouseLeave={ex ? () => setHovered(null) : undefined}
    >
      <rect x={x} y={y} width={w} height={h} rx={12} fill={palette.node} stroke={k.color} strokeWidth={1.8} />
      <Header x={x} y={y} w={w} kind={kind} title={title} tech={tech} m={m} />
      {wrap(desc, Math.floor((w - 30) / 6.9)).map((line, i) => (
        <text key={i} x={x + 16} y={y + 78 + i * 17} fontSize={13} fill={palette.dim}>{line}</text>
      ))}
      {ex && <circle cx={x + w - 16} cy={y + h - 16} r={4} fill={k.color} opacity={0.5} />}
    </g>
  )
}

const EW = 400 // expanded card width
const MONO = 'ui-monospace, SFMono-Regular, Consolas, monospace'

/** The hovered node, grown in place: header, example output in a code panel, and what it is. */
function Expanded({ n, width, height }: { n: NodeProps; width: number; height: number }) {
  const ex = n.ex!
  const k = KIND[n.kind]
  const w = Math.max(EW, n.w ?? W, Math.max(...ex.out.map((l) => l.length)) * 7.7 + 52) // monospace ≈ 7.6 px/char
  const what = wrap(ex.what, Math.floor((w - 32) / 6.9))
  const codeH = ex.out.length * 19 + 20
  const h = 66 + 22 + codeH + 14 + what.length * 18 + 14
  // grow right and down from the node; flip when that would leave the drawing
  const x = Math.min(n.x, width - 20 - w)
  const y = n.y + h > height - 10 ? n.y + (n.h ?? H) - h : n.y
  const codeY = y + 66 + 22
  return (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x + 3} y={y + 5} width={w} height={h} rx={14} fill="#0f172a" opacity={0.08} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill={palette.node} stroke={k.color} strokeWidth={2.2} />
      <Header x={x} y={y} w={w} kind={n.kind} title={n.title} tech={n.tech} m={n.m} />
      <text x={x + 16} y={y + 80} fontSize={11} fontWeight={800} fill={k.color} letterSpacing={1}>EXAMPLE OUTPUT</text>
      <rect x={x + 12} y={codeY} width={w - 24} height={codeH} rx={8} fill={k.bg} stroke={k.color} strokeOpacity={0.25} />
      {ex.out.map((line, i) => (
        <text key={i} x={x + 24} y={codeY + 24 + i * 19} fontSize={12.5} fontFamily={MONO} fill={palette.text} style={{ whiteSpace: 'pre' }}>
          {line}
        </text>
      ))}
      {what.map((line, i) => (
        <text key={i} x={x + 16} y={codeY + codeH + 26 + i * 18} fontSize={13.5} fill={palette.text}>{line}</text>
      ))}
    </g>
  )
}

/** A dashed area that groups the nodes of one phase. */
export function Zone({ x, y, w, h, kind, title, sub }: { x: number; y: number; w: number; h: number; kind: Kind; title: string; sub: string }) {
  const k = KIND[kind]
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={18} fill={k.bg} stroke={k.color} strokeWidth={1.2} strokeDasharray="8 6" opacity={0.9} />
      <text x={x + 18} y={y + 24} fontSize={15} fontWeight={800} fill={k.color} letterSpacing={0.5}>{title.toUpperCase()}</text>
      <text x={x + 18 + title.length * 10.5 + 12} y={y + 24} fontSize={13} fill={palette.dim}>{sub}</text>
    </g>
  )
}

/** An arrow with an optional short label on a white chip. */
export function Flow({ points, label, at, dashed, color }: { points: Point[]; label?: string; at?: Point; dashed?: boolean; color?: string }) {
  const [lx, ly] = at ?? [(points[0][0] + points[points.length - 1][0]) / 2, (points[0][1] + points[points.length - 1][1]) / 2]
  return (
    <g>
      {color ? (
        <polyline points={points.map((p) => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={1.8} strokeDasharray={dashed ? '6 5' : undefined} markerEnd="url(#diagram-arrow)" />
      ) : (
        <Arrow points={points} dashed={dashed} />
      )}
      {label && (
        <g>
          <rect x={lx - label.length * 3.4 - 6} y={ly - 11} width={label.length * 6.8 + 12} height={20} rx={10} fill="#ffffff" stroke={palette.link} />
          <text x={lx} y={ly + 4} fontSize={11.5} fontWeight={600} fill={palette.dim} textAnchor="middle">{label}</text>
        </g>
      )}
    </g>
  )
}

export function Title({ children, sub }: { children: ReactNode; sub: string }) {
  return (
    <g>
      <text x={40} y={40} fontSize={26} fontWeight={800} fill={palette.text}>{children}</text>
      <text x={40} y={64} fontSize={14} fill={palette.dim}>{sub}</text>
    </g>
  )
}

/** Colour legend. `labels` renames a colour when the default name does not fit the subject. */
export function Legend({ kinds, x, y, labels }: { kinds: Kind[]; x: number; y: number; labels?: Partial<Record<Kind, string>> }) {
  return (
    <g>
      {kinds.map((kind, i) => (
        <g key={kind}>
          <rect x={x + i * 150} y={y - 11} width={14} height={14} rx={3} fill={KIND[kind].color} />
          <text x={x + i * 150 + 20} y={y + 1} fontSize={13} fill={palette.dim}>{labels?.[kind] ?? KIND[kind].label}</text>
        </g>
      ))}
    </g>
  )
}

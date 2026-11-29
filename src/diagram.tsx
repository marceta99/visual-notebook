// Building blocks for 2D diagram scenes (a scene file that exports `diagram = true`).
// Plain SVG in the default dark look. A diagram may ignore these and draw any SVG / HTML.
import type { ReactNode } from 'react'
import { palette } from './kit'

export type Point = [number, number]

/** The SVG root. `width` x `height` is the drawing's own coordinate space; it scales to fit. */
export function Diagram({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" style={{ display: 'block', background: palette.bg }}>
      <defs>
        <marker id="diagram-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M1 1L9 5L1 9z" fill="context-stroke" />
        </marker>
      </defs>
      {children}
    </svg>
  )
}

/** A rounded box with a title and an optional second line. Glows when active. */
export function Box({ x, y, w = 260, h = 64, title, text, active = false }: {
  x: number
  y: number
  w?: number
  h?: number
  title: string
  text?: string
  active?: boolean
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={palette.node} stroke={active ? palette.active : palette.edge} strokeWidth={active ? 3 : 1.5} />
      <text x={x + w / 2} y={y + (text ? h / 2 - 9 : h / 2)} textAnchor="middle" dominantBaseline="central" fontSize={17} fontWeight={600} fill={active ? palette.active : palette.text}>
        {title}
      </text>
      {text && (
        <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" dominantBaseline="central" fontSize={14} fill={palette.dim}>
          {text}
        </text>
      )}
    </g>
  )
}

/** An arrow through the given points. */
export function Arrow({ points, active = false, dashed = false }: { points: Point[]; active?: boolean; dashed?: boolean }) {
  return (
    <polyline
      points={points.map((p) => p.join(',')).join(' ')}
      fill="none"
      stroke={active ? palette.active : palette.edge}
      strokeWidth={active ? 3 : 1.5}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd="url(#diagram-arrow)"
    />
  )
}

/** Free-standing text. */
export function Note({ x, y, text, color = palette.dim }: { x: number; y: number; text: string; color?: string }) {
  return (
    <text x={x} y={y} fontSize={14} fontWeight={600} fill={color}>
      {text}
    </text>
  )
}

// React Flow for 2D architecture / flow scenes (a scene file that exports `diagram = true`).
// The scene decides which nodes/edges are active per step. Pan/zoom only while `interactive`.
import {
  Background,
  BaseEdge,
  getBezierPath,
  Handle,
  Position,
  ReactFlow,
  useInternalNode,
  useNodesInitialized,
  useReactFlow,
  useViewportStore,
  type Edge,
  type EdgeProps,
  type InternalNode,
  type Node,
  NodeChangeset,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './icons'
import { palette } from './kit'

export type { Edge, Node }
export type IconNodeData = { icon: string; title: string; lines?: string[]; active?: boolean }

/** Icon + title + optional text lines. Glows when `data.active`. Handles on all four sides: l/r/t/b. */
export function IconNode({ data }: NodeProps<Node<IconNodeData>>) {
  const hidden = { opacity: 0 }
  return (
    <div className={`flow-node${data.active ? ' active' : ''}`}>
      <Handle id="l" type="target" position={Position.Left} style={hidden} />
      <Handle id="r" type="source" position={Position.Right} style={hidden} />
      <Handle id="t" type="target" position={Position.Top} style={hidden} />
      <Handle id="b" type="source" position={Position.Bottom} style={hidden} />
      <Icon name={data.icon} size={34} color={palette.text} />
      <strong>{data.title}</strong>
      {data.lines?.map((l) => <span key={l}>{l}</span>)}
    </div>
  )
}

const nodeTypes = { icon: IconNode }

// React Flow measures handles with getBoundingClientRect, which includes tldraw's zoom transform,
// so its edges land in the wrong place once the board is zoomed. This edge computes the anchor from
// the node's unscaled box (offsetWidth/Height) and the handle side instead.
const sides = { l: Position.Left, r: Position.Right, t: Position.Top, b: Position.Bottom }
type Side = keyof typeof sides
function anchor(n: InternalNode, side: Side) {
  const { x, y } = n.internals.positionAbsolute
  const w = n.measured.width ?? 0
  const h = n.measured.height ?? 0
  if (side === 'l') return { x, y: y + h / 2 }
  if (side === 'r') return { x: x + w, y: y + h / 2 }
  if (side === 't') return { x: x + w / 2, y }
  return { x: x + w / 2, y: y + h }
}
function SideEdge({ source, target, sourceHandleId, targetHandleId, style, markerEnd }: EdgeProps) {
  const s = useInternalNode(source)
  const t = useInternalNode(target)
  if (!s || !t) return null
  const from = (sourceHandleId ?? 'r') as Side
  const to = (targetHandleId ?? 'l') as Side
  const a = anchor(s, from)
  const b = anchor(t, to)
  const [path] = getBezierPath({
    sourceX: a.x,
    sourceY: a.y,
    sourcePosition: sides[from],
    targetX: b.x,
    targetY: b.y,
    targetPosition: sides[to],
  })
  return <BaseEdge path={path} style={style} markerEnd={markerEnd} />
}
const edgeTypes = { side: SideEdge }

/** Build an icon node. */
export const iconNode = (id: string, x: number, y: number, data: IconNodeData): Node<IconNodeData> => ({
  id,
  type: 'icon',
  position: { x, y },
  data,
})

/** Build an edge (handles default to right -> left). Lit and animated when `active`. */
export const flowEdge = (
  source: string,
  target: string,
  active = false,
  handles: { from?: string; to?: string } = {},
): Edge => ({
  id: `${source}-${target}`,
  type: 'side',
  source,
  target,
  sourceHandle: handles.from ?? 'r',
  targetHandle: handles.to ?? 'l',
  animated: active,
  style: { stroke: active ? palette.active : palette.edge, strokeWidth: active ? 3 : 1.5 },
  markerEnd: { type: 'arrowclosed' as never, color: active ? palette.active : palette.edge },
})

// The `fitView` prop can run before the container is measured (it then fits into 500x500), so fit
// again once the nodes are measured and whenever the card is resized.
const fitOptions = { padding: '8%' as const }
function FitOnResize() {
  const { fitView } = useReactFlow()
  const width = useViewportStore((s) => s.width)
  const height = useViewportStore((s) => s.height)
  const ready = useNodesInitialized()
  useEffect(() => {
    if (ready) void fitView(fitOptions)
  }, [ready, width, height, fitView])
  return null
}

type XY = { x: number; y: number }

/**
 * Nodes keep their measured size between renders (scenes rebuild `nodes` every step), and while
 * they can be dragged (the scene card lets node drags through without edit mode). Dragged positions are remembered per diagram in localStorage.
 * ponytail: localStorage is per browser and not in the boards git repo; move to board.json if layouts must travel.
 */
export function Flow({ nodes, edges, interactive = false }: { nodes: Node[]; edges: Edge[]; interactive?: boolean }) {
  const key = `flow-layout:${location.pathname}:${nodes.map((n) => n.id).join(',')}`
  const saved = useRef<Record<string, XY>>(JSON.parse(localStorage.getItem(key) ?? '{}'))
  const [local, setLocal] = useState<Node[]>([])
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ start: XY; scale: number } | null>(null)

  useEffect(() => {
    setLocal((prev) =>
      nodes.map((n) => {
        const p = prev.find((x) => x.id === n.id)
        return { ...n, position: saved.current[n.id] ?? n.position, measured: p?.measured }
      }),
    )
  }, [nodes])

  const onNodesChange = (changes: NodeChangeset) => {
    const fixed = changes.toArray().map((c) => {
      if (c.type !== 'position' || !c.position || !drag.current) return c
      // tldraw zooms the card with a CSS transform that React Flow doesn't know about, so the node
      // would move `scale` times faster than the mouse. Undo that relative to where the drag started.
      const { start, scale } = drag.current
      const position = { x: start.x + (c.position.x - start.x) / scale, y: start.y + (c.position.y - start.y) / scale }
      saved.current[c.id] = position
      return { ...c, position }
    })
    setLocal((ns) => new NodeChangeset(fixed).applyTo(ns))
  }

  return (
    <div ref={box} className="flow" style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={local}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStart={(_, n) => {
          const el = box.current!
          drag.current = { start: { ...n.position }, scale: el.getBoundingClientRect().width / el.offsetWidth || 1 }
        }}
        onNodeDragStop={() => {
          drag.current = null
          localStorage.setItem(key, JSON.stringify(saved.current))
        }}
        minZoom={0.1}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={interactive}
        zoomOnScroll={interactive}
        zoomOnPinch={interactive}
        zoomOnDoubleClick={false}
        preventScrolling={interactive}
        proOptions={{ hideAttribution: true }}
      >
        <Background color={palette.link} gap={20} />
        <FitOnResize />
      </ReactFlow>
    </div>
  )
}

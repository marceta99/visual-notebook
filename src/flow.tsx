// React Flow for 2D architecture / flow scenes (a scene file that exports `diagram = true`).
// The scene decides which nodes/edges are active per step. Pan/zoom only while `interactive`.
import { Background, Handle, Position, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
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
  source,
  target,
  sourceHandle: handles.from ?? 'r',
  targetHandle: handles.to ?? 'l',
  animated: active,
  style: { stroke: active ? palette.active : palette.edge, strokeWidth: active ? 3 : 1.5 },
  markerEnd: { type: 'arrowclosed' as never, color: active ? palette.active : palette.edge },
})

export function Flow({ nodes, edges, interactive = false }: { nodes: Node[]; edges: Edge[]; interactive?: boolean }) {
  return (
    <div className="flow" style={{ width: '100%', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        nodesDraggable={false}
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
      </ReactFlow>
    </div>
  )
}

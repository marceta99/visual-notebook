import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { BaseBoxShapeUtil, HTMLContainer, T, useIsEditing, type TLShape } from 'tldraw'
import { boards } from './boards'

type DocShapeProps = { w: number; h: number; board: string; doc: string }

declare module 'tldraw' {
  interface TLGlobalShapePropsMap {
    doc: DocShapeProps
  }
}

type DocShape = TLShape<'doc'>

/** A markdown file (src/boards/<key>/docs/<doc>.md) as a read-only card. Double-click to scroll its text. */
export class DocShapeUtil extends BaseBoxShapeUtil<DocShape> {
  static override type = 'doc' as const
  static override props = { w: T.number, h: T.number, board: T.string, doc: T.string }

  override getDefaultProps(): DocShapeProps {
    return { w: 560, h: 640, board: '', doc: '' }
  }
  override canEdit() {
    return true
  }
  override canScroll() {
    return true // wheel scrolls the text while editing
  }
  override getIndicatorPath(shape: DocShape) {
    const path = new Path2D()
    path.rect(0, 0, shape.props.w, shape.props.h)
    return path
  }
  override component(shape: DocShape) {
    return (
      <HTMLContainer>
        <DocCard shape={shape} />
      </HTMLContainer>
    )
  }
}

function DocCard({ shape }: { shape: DocShape }) {
  const editing = useIsEditing(shape.id)
  const doc = boards[shape.props.board]?.docs.find((d) => d.id === shape.props.doc)
  return (
    <div className="doc" data-interactive={editing}>
      <div className="doc-bar">{shape.props.doc}.md</div>
      {doc ? (
        <div className="doc-body" onPointerDown={editing ? (e) => e.stopPropagation() : undefined}>
          <Markdown remarkPlugins={[remarkGfm]}>{doc.text}</Markdown>
        </div>
      ) : (
        <div className="doc-body doc-missing">Doc “{shape.props.doc}.md” no longer exists. Delete this shape.</div>
      )}
    </div>
  )
}

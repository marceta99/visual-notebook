import { useEffect, useState } from 'react'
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

/** A markdown file (src/boards/<key>/docs/<doc>.md) as a card. Double-click to scroll, select and copy its text, or edit it. */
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

/** Writes the markdown file through the dev server (vite.config.ts); hot reload then shows the new text. */
function saveDoc(board: string, doc: string, text: string) {
  return fetch(`/__doc/${board}/${doc}`, { method: 'PUT', body: text })
}

function DocCard({ shape }: { shape: DocShape }) {
  const editing = useIsEditing(shape.id)
  const { board, doc: id } = shape.props
  const doc = boards[board]?.docs.find((d) => d.id === id)
  const [draft, setDraft] = useState<string | null>(null) // raw markdown while the text is being edited
  const stop = editing ? (e: { stopPropagation(): void }) => e.stopPropagation() : undefined

  const save = async () => {
    if (draft !== null && draft !== doc?.text) await saveDoc(board, id, draft)
    setDraft(null)
  }
  // Clicking away from the card ends editing: keep what was typed.
  useEffect(() => {
    if (!editing && draft !== null) void save()
  }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="doc" data-interactive={editing}>
      <div className="doc-bar" onPointerDown={stop}>
        <span>{id}.md</span>
        {editing && doc && (
          draft === null ? (
            <button onClick={() => setDraft(doc.text)}>Edit</button>
          ) : (
            <span>
              <button onClick={() => setDraft(null)}>Cancel</button>
              <button className="primary" onClick={() => void save()}>Save</button>
            </span>
          )
        )}
      </div>
      {!doc ? (
        <div className="doc-body doc-missing">Doc “{id}.md” no longer exists. Delete this shape.</div>
      ) : draft !== null ? (
        <textarea
          className="doc-edit"
          value={draft}
          autoFocus
          spellCheck={false}
          onChange={(e) => setDraft(e.target.value)}
          onPointerDown={stop}
          onKeyDown={(e) => {
            e.stopPropagation() // keep tldraw shortcuts out of the text
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
              e.preventDefault()
              void save()
            }
          }}
        />
      ) : (
        <div className="doc-body" onPointerDown={stop}>
          <Markdown remarkPlugins={[remarkGfm]}>{doc.text}</Markdown>
        </div>
      )}
    </div>
  )
}

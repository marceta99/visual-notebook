import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { createShapeId, FrameShapeUtil, getSnapshot, NoteShapeUtil, Tldraw, useEditor, useValue, type Editor, type TLStoreSnapshot } from 'tldraw'
import { boards, featuresOf, type Board } from './boards'
import { keyToId } from './boardKey'
import { DocShapeUtil } from './DocShape'
import { liveSync } from './liveSync'
import { SceneShapeUtil } from './SceneShape'

// Frames: colour picker on, white by default (tldraw's own default is black).
class WhiteFrameShapeUtil extends FrameShapeUtil {
  override getDefaultProps() {
    return { ...super.getDefaultProps(), color: 'white' as const }
  }
}
// Stickies resize like in Miro (scales the note and its text).
const shapeUtils = [
  SceneShapeUtil,
  DocShapeUtil,
  WhiteFrameShapeUtil.configure({ showColors: true }),
  NoteShapeUtil.configure({ resizeMode: 'scale' }),
]

/** Miro-like square grid, always visible (tldraw's own grid only shows in grid mode, which also snaps). */
function MiroGrid() {
  const editor = useEditor()
  const { x, y, z } = useValue('camera', () => editor.getCamera(), [editor])
  let s = 40 * z // 40 world units per square, kept between 20 and 80 screen px
  while (s < 20) s *= 4
  while (s > 80) s /= 4
  const ox = (((x * z) % s) + s) % s
  const oy = (((y * z) % s) + s) % s
  return (
    <svg className="miro-grid" aria-hidden="true">
      <defs>
        <pattern id="miro-grid" width={s} height={s} x={ox} y={oy} patternUnits="userSpaceOnUse">
          <path d={`M ${s} 0 L 0 0 0 ${s}`} fill="none" stroke="#e1e1e1" strokeWidth={1} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#miro-grid)" />
    </svg>
  )
}

export default function BoardPage() {
  const { project = '', feature } = useParams()
  const slug = feature ? `${project}/${feature}` : project
  const board = boards[slug]
  // undefined = still loading, null = no board.json yet
  const [saved, setSaved] = useState<TLStoreSnapshot | null>()

  useEffect(() => {
    setSaved(undefined)
    if (!board) return
    fetch(`/__board/${slug}`)
      .then((r) => r.json())
      .then(setSaved)
  }, [slug, board])

  if (!board) {
    return (
      <main className="library">
        <h1>No board “{slug}”</h1>
        <Link to="/">← Projects</Link>
      </main>
    )
  }
  if (saved === undefined) return null

  return (
    <div className="board">
      <div className="board-main">
        <Tldraw
          key={slug}
          shapeUtils={shapeUtils}
          snapshot={saved ?? undefined}
          components={{ SharePanel: () => <BoardHeader board={board} />, Background: MiroGrid }}
          onMount={(editor) => mount(editor, board)}
        />
      </div>
      {!feature && <FeatureList project={board.key} />}
    </div>
  )
}

function BoardHeader({ board }: { board: Board }) {
  return (
    <div className="board-header">
      <Link to="/">Projects</Link>
      {board.key.includes('/') && (
        <>
          / <Link to={`/${board.project}`}>{boards[board.project]?.title ?? board.project}</Link>
        </>
      )}
      / <strong>{board.title}</strong>
    </div>
  )
}

function FeatureList({ project }: { project: string }) {
  const features = featuresOf(project)
  return (
    <aside className="feature-list">
      <h2>Features</h2>
      {features.length === 0 && <p>No features yet.</p>}
      {features.map((f) => (
        <Link key={f.key} to={`/${f.key}`} className="feature">
          <strong>{f.title}</strong>
          <span>{f.description}</span>
          <small>{f.created}</small>
        </Link>
      ))}
    </aside>
  )
}

function mount(editor: Editor, board: Board) {
  // Autosave: every document change lands in src/boards/<key>/board.json.
  let timer: ReturnType<typeof setTimeout>
  const stop = editor.store.listen(
    () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        fetch(`/__board/${board.key}`, { method: 'PUT', body: JSON.stringify(getSnapshot(editor.store).document) })
      }, 500)
    },
    { scope: 'document' },
  )

  // Scene files that are not on the board yet get dropped to the right of everything else.
  for (const scene of board.scenes) {
    const id = createShapeId(`${keyToId(board.key)}-${scene.id}`)
    if (editor.getShape(id)) continue
    const bounds = editor.getCurrentPageBounds()
    editor.createShape({
      id,
      type: 'scene',
      x: bounds ? bounds.maxX + 60 : 0,
      y: bounds ? bounds.minY : 0,
      props: { board: board.key, scene: scene.id },
    })
  }
  // Same for docs/*.md files. A deleted file leaves a placeholder card that says so.
  for (const doc of board.docs) {
    const id = createShapeId(`${keyToId(board.key)}-doc-${doc.id}`)
    if (editor.getShape(id)) continue
    const bounds = editor.getCurrentPageBounds()
    editor.createShape({
      id,
      type: 'doc',
      x: bounds ? bounds.maxX + 60 : 0,
      y: bounds ? bounds.minY : 0,
      props: { board: board.key, doc: doc.id },
    })
  }
  editor.zoomToFit()
  const stopSync = liveSync(editor, board.key)

  return () => {
    stopSync()
    stop()
    clearTimeout(timer)
  }
}

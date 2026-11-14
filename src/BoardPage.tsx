import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { createShapeId, getSnapshot, Tldraw, type Editor, type TLStoreSnapshot } from 'tldraw'
import { boards, type Board } from './boards'
import { SceneShapeUtil } from './SceneShape'

const shapeUtils = [SceneShapeUtil]

export default function BoardPage() {
  const { slug = '' } = useParams()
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
        <Link to="/">← Learning Library</Link>
      </main>
    )
  }
  if (saved === undefined) return null

  return (
    <div className="board">
      <Tldraw
        key={slug}
        shapeUtils={shapeUtils}
        snapshot={saved ?? undefined}
        components={{ SharePanel: () => <BoardHeader board={board} /> }}
        onMount={(editor) => mount(editor, board)}
      />
    </div>
  )
}

function BoardHeader({ board }: { board: Board }) {
  return (
    <div className="board-header">
      <Link to="/">← Library</Link>
      <strong>{board.title}</strong>
    </div>
  )
}

function mount(editor: Editor, board: Board) {
  // Autosave: every document change lands in src/boards/<slug>/board.json.
  let timer: ReturnType<typeof setTimeout>
  const stop = editor.store.listen(
    () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        fetch(`/__board/${board.slug}`, { method: 'PUT', body: JSON.stringify(getSnapshot(editor.store).document) })
      }, 500)
    },
    { scope: 'document' },
  )

  // Scene files that are not on the board yet get dropped to the right of everything else.
  for (const scene of board.scenes) {
    const id = createShapeId(`${board.slug}-${scene.id}`)
    if (editor.getShape(id)) continue
    const bounds = editor.getCurrentPageBounds()
    editor.createShape({
      id,
      type: 'scene',
      x: bounds ? bounds.maxX + 60 : 0,
      y: bounds ? bounds.minY : 0,
      props: { board: board.slug, scene: scene.id },
    })
  }
  editor.zoomToFit()

  return () => {
    stop()
    clearTimeout(timer)
  }
}

import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { BaseBoxShapeUtil, HTMLContainer, T, useEditor, useIsEditing, useValue, type TLShape } from 'tldraw'
import { boards, type SceneModule } from './boards'
import { palette } from './kit'

type SceneShapeProps = { w: number; h: number; board: string; scene: string }

declare module 'tldraw' {
  interface TLGlobalShapePropsMap {
    scene: SceneShapeProps
  }
}

type SceneShape = TLShape<'scene'>

/** A 3D scene as a whiteboard element: move/resize it like any shape, double-click to orbit. */
export class SceneShapeUtil extends BaseBoxShapeUtil<SceneShape> {
  static override type = 'scene' as const
  static override props = { w: T.number, h: T.number, board: T.string, scene: T.string }

  override getDefaultProps(): SceneShapeProps {
    return { w: 720, h: 520, board: '', scene: '' }
  }
  override canEdit() {
    return true
  }
  override canScroll() {
    return true // wheel zooms the 3D camera while editing
  }
  override getIndicatorPath(shape: SceneShape) {
    const path = new Path2D()
    path.rect(0, 0, shape.props.w, shape.props.h)
    return path
  }
  override component(shape: SceneShape) {
    const scene = boards[shape.props.board]?.scenes.find((s) => s.id === shape.props.scene)
    return (
      <HTMLContainer>
        {scene ? (
          <ScenePlayer shape={shape} scene={scene} />
        ) : (
          <div className="scene scene-missing">Scene “{shape.props.scene}” no longer exists. Delete this shape.</div>
        )}
      </HTMLContainer>
    )
  }
}

function ScenePlayer({ shape, scene }: { shape: SceneShape; scene: SceneModule }) {
  const editor = useEditor()
  // The canvas is drawn at its unscaled size and tldraw zooms it with a CSS transform, so render
  // at (screen dpr x board zoom) to stay sharp. Rounded to 0.5 so zooming doesn't re-render every frame.
  // ponytail: capped at 3, raise if very high zoom still looks soft (costs GPU on boards with many scenes).
  const zoom = useValue('zoom', () => editor.getZoomLevel(), [editor])
  const dpr = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio * zoom * 2) / 2))
  const editing = useIsEditing(shape.id)
  const root = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  const { steps = [], default: Scene } = scene
  const last = steps.length - 1
  const current = Math.max(0, Math.min(step, last)) // steps may shrink on hot reload
  const interactive = editing || fullscreen

  useEffect(() => {
    if (!playing) return
    const id = setTimeout(
      () => (current < last ? setStep(current + 1) : setPlaying(false)),
      (steps[current]?.seconds ?? 4) * 1000,
    )
    return () => clearTimeout(id)
  }, [playing, current, last, steps])

  useEffect(() => {
    const el = root.current!
    const onChange = () => setFullscreen(document.fullscreenElement === el)
    el.addEventListener('fullscreenchange', onChange)
    return () => el.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Keeps tldraw from treating the event as a board drag/select.
  const handled = (e: React.SyntheticEvent) => editor.markEventAsHandled(e)
  const go = (n: number) => {
    setPlaying(false)
    setStep(Math.min(Math.max(n, 0), last))
  }

  return (
    <div ref={root} className="scene" data-interactive={interactive}>
      <div className="scene-bar">
        <strong>{scene.title}</strong>
        <span className="scene-hint">
          {scene.diagram ? '' : interactive ? 'drag to orbit · scroll to zoom · Esc to exit' : 'double-click to orbit'}
        </span>
        <button
          onPointerDown={handled}
          onClick={() => (fullscreen ? document.exitFullscreen() : root.current!.requestFullscreen())}
          title="Fullscreen"
        >
          ⛶
        </button>
      </div>
      {/* Nodes of a React Flow diagram drag without entering edit mode; elsewhere the card moves. */}
      <div
        className="scene-canvas"
        onPointerDown={(e) => {
          if (interactive || (e.target as Element).closest('.react-flow__node')) handled(e)
        }}
      >
        {/* offsetSize: measure the unscaled box, because tldraw zooms shapes with a CSS transform */}
        {scene.diagram ? (
          <Scene step={current} interactive={interactive} />
        ) : (
          <Canvas resize={{ offsetSize: true }} camera={{ position: scene.camera ?? [0, 2, 13], fov: 45 }} dpr={dpr}>
            <color attach="background" args={[palette.bg]} />
            <ambientLight intensity={1.2} />
            <directionalLight position={[5, 8, 6]} intensity={1.5} />
            <OrbitControls enabled={interactive} makeDefault />
            <Scene step={current} />
          </Canvas>
        )}
      </div>
      {steps.length > 0 && <div className="scene-bar scene-controls">
        <button onPointerDown={handled} onClick={() => go(current - 1)} disabled={current === 0} title="Previous step">◀</button>
        <button
          onPointerDown={handled}
          onClick={() => {
            if (!playing && current === last) setStep(0)
            setPlaying(!playing)
          }}
          title={playing ? 'Pause' : 'Play'}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <button onPointerDown={handled} onClick={() => go(current + 1)} disabled={current === last} title="Next step">▶▶</button>
        <span className="scene-count">{current + 1}/{steps.length}</span>
        <p>
          <strong>{steps[current]?.title}</strong> {steps[current]?.text}
        </p>
      </div>}
    </div>
  )
}

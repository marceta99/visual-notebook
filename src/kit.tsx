// Shared building blocks for scenes. This is the DEFAULT look (light, schematic, Miro-like white card).
// A scene may ignore any of it and draw whatever it wants with three.js / drei.
import { Clone, Edges, Line, Sparkles, Trail, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { pointOnPath, type Vec3 } from './path'

export type { Vec3 }
export type Step = { title: string; text: string; seconds?: number }
export type SceneProps = { step: number; interactive?: boolean }

export const palette = {
  bg: '#ffffff',
  node: '#ffffff',
  edge: '#94a3b8',
  link: '#cbd5e1',
  accent: '#2563eb',
  active: '#f59e0b',
  ok: '#10b981',
  warn: '#ef4444',
  text: '#1e293b',
  dim: '#64748b',
}

/** Text that always faces the camera. Drawn on a canvas, so no font files or network. */
export function Label({ text, position, size = 0.28, color = palette.text }: {
  text: string
  position?: Vec3
  size?: number
  color?: string
}) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const font = '600 96px system-ui, sans-serif' // 2x resolution so labels stay sharp when zoomed
    ctx.font = font
    canvas.width = Math.ceil(ctx.measureText(text).width) + 32
    canvas.height = 128
    ctx.font = font // resizing the canvas resets the context
    ctx.fillStyle = color
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 16, 68)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return { texture, aspect: canvas.width / canvas.height }
  }, [text, color])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <sprite position={position} scale={[size * aspect, size, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  )
}

/** A box or cylinder with a title above it and optional text lines on it. Glows when active. */
export function Node({
  position = [0, 0, 0],
  size = [2.4, 1.2, 0.6],
  shape = 'box',
  label,
  lines = [],
  activeLine,
  active = false,
  color = palette.node,
}: {
  position?: Vec3
  size?: Vec3
  shape?: 'box' | 'cylinder'
  label?: string
  lines?: string[]
  activeLine?: number
  active?: boolean
  color?: string
}) {
  const [w, h, d] = size
  const lineH = 0.3
  return (
    <group position={position}>
      <mesh>
        {shape === 'box' ? <boxGeometry args={size} /> : <cylinderGeometry args={[w / 2, w / 2, h, 32]} />}
        <meshStandardMaterial
          color={color}
          emissive={active ? palette.active : '#000000'}
          emissiveIntensity={active ? 0.35 : 0}
          transparent
          opacity={0.92}
        />
        <Edges color={active ? palette.active : palette.edge} />
      </mesh>
      {label && <Label text={label} position={[0, h / 2 + 0.28, 0]} color={active ? palette.active : palette.dim} />}
      {lines.map((line, i) => (
        <Label
          key={i}
          text={line}
          size={0.24}
          position={[0, ((lines.length - 1) / 2 - i) * lineH, d / 2 + 0.02]}
          color={i === activeLine ? palette.active : palette.text}
        />
      ))}
    </group>
  )
}

/** A line between two points. */
export function Link({ from, to, active = false, color }: { from: Vec3; to: Vec3; active?: boolean; color?: string }) {
  return <Line points={[from, to]} color={color ?? (active ? palette.accent : palette.link)} lineWidth={active ? 3 : 1.5} />
}

/**
 * A glowing dot that travels along a path while active, then repeats.
 * `trail` (length in frames, e.g. 8) draws a comet tail, `sparkle` adds particles around the dot.
 */
export function Packet({ path, active = true, seconds = 1.5, color = palette.active, trail, sparkle = false }: {
  path: Vec3[]
  active?: boolean
  seconds?: number
  color?: string
  trail?: number
  sparkle?: boolean
}) {
  const ref = useRef<THREE.Mesh>(null)
  const t = useRef(0)
  useEffect(() => {
    t.current = 0
  }, [active])
  useFrame((_, dt) => {
    const mesh = ref.current
    if (!mesh) return
    mesh.visible = active
    if (!active) return
    t.current = (t.current + dt / seconds) % 1.4 // rests at the end for 0.4 of a lap
    mesh.position.set(...pointOnPath(path, t.current))
  })
  const dot = (
    <mesh ref={ref} visible={false}>
      <sphereGeometry args={[0.16, 16, 16]} />
      {/* HDR colour (x3) so only packets cross the bloom threshold, never the white background */}
      <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(3)} toneMapped={false} />
      {sparkle && <Sparkles count={12} scale={0.9} size={3} speed={0.4} color={color} />}
    </mesh>
  )
  return trail ? (
    <Trail width={1.2} length={trail} color={color} attenuation={(w) => w * w}>
      {dot}
    </Trail>
  ) : (
    dot
  )
}

/**
 * Opt-in bloom: put `<Glow />` anywhere inside a scene and only bright things (active nodes,
 * packets, emissive materials) glow. Raise `threshold` to glow less, `intensity` to glow more.
 */
export function Glow({ intensity = 1.2, threshold = 1 }: { intensity?: number; threshold?: number }) {
  return (
    <EffectComposer>
      <Bloom mipmapBlur intensity={intensity} luminanceThreshold={threshold} luminanceSmoothing={0.2} />
    </EffectComposer>
  )
}

class ModelBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    console.warn(`Model "/models/${this.props.name}.glb" could not be loaded; showing nothing.`)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function LoadedModel({ name }: { name: string }) {
  const { scene } = useGLTF(`/models/${name}.glb`)
  return <Clone object={scene} />
}

/** A 3D model from public/models/<name>.glb (see LICENSE.md there). Missing file renders nothing. */
export function Model({ name, position, rotation, scale = 1 }: {
  name: string
  position?: Vec3
  rotation?: Vec3
  scale?: number | Vec3
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <ModelBoundary name={name}>
        <Suspense fallback={null}>
          <LoadedModel name={name} />
        </Suspense>
      </ModelBoundary>
    </group>
  )
}

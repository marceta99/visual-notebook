// Shared building blocks for scenes. This is the DEFAULT look (dark, schematic).
// A scene may ignore any of it and draw whatever it wants with three.js / drei.
import { Edges, Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pointOnPath, type Vec3 } from './path'

export type { Vec3 }
export type Step = { title: string; text: string; seconds?: number }
export type SceneProps = { step: number }

export const palette = {
  bg: '#0b1020',
  node: '#1f2a48',
  edge: '#4a5c94',
  link: '#3b4a78',
  accent: '#4cc9f0',
  active: '#ffd166',
  ok: '#06d6a0',
  warn: '#ef476f',
  text: '#e6ebff',
  dim: '#8a94b8',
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
    const font = '600 48px system-ui, sans-serif'
    ctx.font = font
    canvas.width = Math.ceil(ctx.measureText(text).width) + 16
    canvas.height = 64
    ctx.font = font // resizing the canvas resets the context
    ctx.fillStyle = color
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 8, 34)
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

/** A glowing dot that travels along a path while active, then repeats. */
export function Packet({ path, active = true, seconds = 1.5, color = palette.active }: {
  path: Vec3[]
  active?: boolean
  seconds?: number
  color?: string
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
  return (
    <mesh ref={ref} visible={false}>
      <sphereGeometry args={[0.16, 16, 16]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  )
}

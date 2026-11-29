// Offline Iconify: only the bundled sets below exist, nothing is ever fetched.
// Names look like 'logos:postgresql', 'lucide:database', 'mdi:cog'.
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { addCollection, Icon as IconifyIcon } from '@iconify/react/offline'
import { getIconData, iconToSVG, iconToHTML, replaceIDs } from '@iconify/utils'
import logos from '@iconify-json/logos/icons.json'
import lucide from '@iconify-json/lucide/icons.json'
import mdi from '@iconify-json/mdi/icons.json'
import type { Vec3 } from './path'

for (const set of [logos, lucide, mdi]) addCollection(set)
const sets: Record<string, typeof logos> = { logos, lucide, mdi } as never

/** 2D icon for SVG / HTML diagram scenes. `color` only affects icons that use currentColor. */
export function Icon({ name, size = 24, color }: { name: string; size?: number; color?: string }) {
  return <IconifyIcon icon={name} width={size} height={size} color={color} />
}

/** Camera-facing icon inside a r3f Canvas. */
export function IconSprite({ name, position, size = 1, color = '#e6edf3' }: {
  name: string
  position?: Vec3
  size?: number
  color?: string
}) {
  const texture = useMemo(() => {
    const [prefix, icon] = name.split(':')
    const data = sets[prefix] && getIconData(sets[prefix], icon)
    if (!data) {
      console.warn(`IconSprite: unknown icon "${name}"`)
      return null
    }
    const r = iconToSVG(data, { height: 256 })
    const svg = iconToHTML(replaceIDs(r.body), r.attributes).replaceAll('currentColor', color)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const img = new Image()
    img.onload = () => {
      const w = Number(r.attributes.width), h = Number(r.attributes.height)
      const s = Math.min(256 / w, 256 / h) // fit, keep aspect, centre
      canvas.getContext('2d')!.drawImage(img, (256 - w * s) / 2, (256 - h * s) / 2, w * s, h * s)
      texture.needsUpdate = true
    }
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    return texture
  }, [name, color])
  useEffect(() => () => texture?.dispose(), [texture])
  if (!texture) return null
  return (
    <sprite position={position} scale={[size, size, 1]} renderOrder={10}>
      <spriteMaterial map={texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  )
}

import type { ComponentType } from 'react'
import type { SceneProps, Step, Vec3 } from './kit'

export type BoardMeta = { title: string; area: string; description: string }

export type SceneModule = {
  default: ComponentType<SceneProps>
  title: string
  steps: Step[]
  camera?: Vec3
}

export type Board = BoardMeta & { slug: string; scenes: (SceneModule & { id: string })[] }

// Folder = route. Everything under src/boards/<slug>/ is discovered automatically.
const metas = import.meta.glob<{ default: BoardMeta }>('./boards/*/meta.ts', { eager: true })
const scenes = import.meta.glob<SceneModule>('./boards/*/scenes/*.tsx', { eager: true })

export const boards: Record<string, Board> = {}

for (const [path, mod] of Object.entries(metas)) {
  const slug = path.split('/')[2]
  boards[slug] = { ...mod.default, slug, scenes: [] }
}
for (const path of Object.keys(scenes).sort()) {
  const [, , slug, , file] = path.split('/')
  boards[slug]?.scenes.push({ ...scenes[path], id: file.replace(/\.tsx$/, '') })
}

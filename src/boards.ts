import type { ComponentType } from 'react'
import type { SceneProps, Step, Vec3 } from './kit'

/** `featureOrder: 'title'` lists features by title (1., 2., … 10.) instead of newest first. */
export type ProjectMeta = { title: string; description: string; featureOrder?: 'title' }
export type FeatureMeta = ProjectMeta & { created: string }

export type SceneModule = {
  default: ComponentType<SceneProps>
  title: string
  steps?: Step[] // omit for a static diagram: no step player
  camera?: Vec3
  /** true = a 2D diagram (SVG / HTML) instead of a 3D scene. Same step player, no <Canvas>. */
  diagram?: boolean
}

/** `key` is `project` or `project/feature`. `created` only exists on features. */
export type Board = ProjectMeta & { key: string; project: string; created?: string; scenes: (SceneModule & { id: string })[]; docs: { id: string; text: string }[] }

// Folder = route. src/boards/<project>/meta.ts is a project, src/boards/<project>/<feature>/meta.ts a feature.
// Reserved folder names inside a board: scenes, docs, models (they never hold a meta.ts).
const projectMetas = import.meta.glob<{ default: ProjectMeta }>('./boards/*/meta.ts', { eager: true })
const featureMetas = import.meta.glob<{ default: FeatureMeta }>('./boards/*/*/meta.ts', { eager: true })
const projectScenes = import.meta.glob<SceneModule>('./boards/*/scenes/*.tsx', { eager: true })
const featureScenes = import.meta.glob<SceneModule>('./boards/*/*/scenes/*.tsx', { eager: true })
const projectDocs = import.meta.glob<string>('./boards/*/docs/*.md', { query: '?raw', import: 'default', eager: true })
const featureDocs = import.meta.glob<string>('./boards/*/*/docs/*.md', { query: '?raw', import: 'default', eager: true })

export const boards: Record<string, Board> = {}

for (const [path, mod] of Object.entries(projectMetas)) {
  const project = path.split('/')[2]
  boards[project] = { ...mod.default, key: project, project, scenes: [], docs: [] }
}
for (const [path, mod] of Object.entries(featureMetas)) {
  const [, , project, feature] = path.split('/')
  const key = `${project}/${feature}`
  boards[key] = { ...mod.default, key, project, scenes: [], docs: [] }
}
for (const scenes of [projectScenes, featureScenes]) {
  for (const path of Object.keys(scenes).sort()) {
    const parts = path.split('/') // ['.', 'boards', project, (feature,) 'scenes', file]
    const file = parts.pop()!
    const key = parts.slice(2, -1).join('/')
    boards[key]?.scenes.push({ ...scenes[path], id: file.replace(/\.tsx$/, '') })
  }
}
for (const docs of [projectDocs, featureDocs]) {
  for (const path of Object.keys(docs).sort()) {
    const parts = path.split('/') // ['.', 'boards', project, (feature,) 'docs', file]
    const file = parts.pop()!
    const key = parts.slice(2, -1).join('/')
    boards[key]?.docs.push({ id: file.replace(/\.md$/, ''), text: docs[path] })
  }
}

export const projects = () => Object.values(boards).filter((b) => !b.key.includes('/'))
export const featuresOf = (project: string) =>
  Object.values(boards)
    .filter((b) => b.project === project && b.key !== project)
    .sort((a, b) =>
      boards[project]?.featureOrder === 'title'
        ? a.title.localeCompare(b.title, undefined, { numeric: true })
        : (b.created ?? '').localeCompare(a.created ?? '') || a.title.localeCompare(b.title),
    )

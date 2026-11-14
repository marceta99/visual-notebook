# 3D Learning

Local platform for learning with 3D animations on a whiteboard. Vite + React + TypeScript, react-three-fiber + drei, tldraw. No backend, no database. Run with `npm run dev`, open http://localhost:5000.

The user asks an agent (you) for a visualisation, you write it as code, the browser hot-reloads, and you iterate together until it shows what they want to see.

## How it fits together

- **Folder = route.** `src/boards/<slug>/` is the page `/<slug>`. It appears in the Learning Library (`/`) automatically. Nothing to register.
- **One board = one whiteboard page** (tldraw) that holds one or more 3D scenes plus the user's own stickies, text and arrows.
- **There is no Save button.** Scenes are files. The whiteboard state autosaves to `src/boards/<slug>/board.json`.

```
src/boards/<slug>/
  meta.ts          title, area, description (shown in the Library)
  board.json       whiteboard state. Written by the app. Never edit or create it by hand.
  scenes/
    1-<name>.tsx   one 3D scene per file, ordered by filename
```

## Creating a board

1. Pick a short kebab-case slug from the topic (`api-gateway-flow`). Lowercase letters, digits and dashes only.
2. Write `meta.ts`:
   ```ts
   export default { title: 'API gateway flow', area: 'System Design', description: 'One sentence.' }
   ```
   Reuse an existing `area` when one fits (see the other `meta.ts` files).
3. Write one or more scene files. Each new scene is placed on the board automatically, to the right of what is already there. The user moves and resizes it.
4. Tell the user the URL: `http://localhost:5000/<slug>`.

To compare two things (clustered vs non-clustered), make two scenes on one board, not one crowded scene.

## Writing a scene

A scene file exports:

```tsx
import { Link, Node, Packet, type SceneProps, type Step } from '../../../kit'

export const title = 'Shown in the scene header'
export const steps: Step[] = [
  { title: 'Short name.', text: 'One or two sentences on what happens and why.', seconds: 4 },
]
export const camera = [0, 2, 13] // optional, this is the default

export default function Scene({ step }: SceneProps) {
  return <>{/* react-three-fiber elements, driven by `step` (0-based) */}</>
}
```

- **Steps are the point.** Every scene is a walkthrough the user can play, pause and step through. Each step changes something visible: what is highlighted, where a packet travels. Write the `text` to teach, including the why.
- The scene renders inside a `<Canvas>` that already has a dark background, lights and orbit controls. Do not add your own `<Canvas>` or `<OrbitControls>`.
- Labels and step text are in English.
- Keep the content technically correct. If a detail differs between systems (PostgreSQL vs InnoDB vs SQL Server), say which one in the step text.

## Default style and the kit

`src/kit.tsx` is the default look: dark and schematic, simple shapes, text labels, glowing packets on lines.

- `Node`: box or cylinder with a `label` above and `lines` of text on it. `active` makes it glow, `activeLine` highlights one line.
- `Link`: line between two points, `active` to highlight.
- `Packet`: dot that travels along a `path` of points while `active`.
- `Label`: free-standing text that faces the camera.
- `palette`: the default colours.

Use the kit unless the user asks for something else. **The style is per board and the user decides.** If they ask for a different look (colours, realistic models, charts, particles, anything), build it with plain three.js / drei inside that scene and ignore the kit. To change the background, add `<color attach="background" args={['#fff']} />` in the scene. Only change `kit.tsx` itself when the user wants the default to change for all boards.

## Rules

- Do not touch `board.json`. It holds the user's notes.
- Renaming or deleting a scene file leaves a "no longer exists" placeholder on the board. Tell the user to delete it there.
- Platform code (`src/*.tsx`, `vite.config.ts`) changes only when the user asks for a platform feature.
- Checks: `npm run typecheck` and `npm test`.

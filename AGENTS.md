# Visual Notebook

Guide for AI agents (Claude Code, Codex, ...) working in this repo. `CLAUDE.md` only imports this file.

A personal Miro-style workspace on a whiteboard (tldraw). Each board can hold 3D animations, 2D diagrams, data charts, markdown plans, stickies, text, shapes and frames. Vite + React + TypeScript, react-three-fiber + drei, tldraw. No backend.

## What it is for

- **Learning.** The user asks you to explain a concept (a DB index, a model, a protocol), and you draw it as a step-by-step visual they can play and revisit.
- **Project memory.** For each project and each feature or effort, keep the implementation plan, diagrams of how the parts talk to each other, brainstorm notes and the reasons behind decisions. Months later the user can open `/<project>/<feature>` and see what was planned, what was built and why.
- **Discussion with you.** The user names a board ("the album feature in project X"). You read it with `npm run board:read <key>`, then explain, discuss, or improve the diagrams, and add violet stickies with `board:note`.

The loop: the user asks for a visual or a note, you write it as files, the browser hot-reloads, and you iterate together.

**From another project.** The user's global skill `/marceta-visual-notebook` (`~/.claude/skills/marceta-visual-notebook/SKILL.md`) lets an agent running in any other folder add a board here: it reads this file, reads the source project's code, and writes the board into `src/boards/<project>/<feature>`. When you change the board layout or workflow rules here, check that the skill still matches.

## First run on a new machine

```
npm install
npm run setup   # creates src/boards (own git repo) and copies the example boards into it
npm run dev     # http://localhost:5000
```

`setup` is safe to run again, because it never overwrites existing boards. The platform repo carries the code and a committed `examples/` folder. The user's boards live only on that machine, in `src/boards/` (see below).

## How it fits together

- **Projects and features.** `src/boards/<project>/` is a project board at `/<project>`. `src/boards/<project>/<feature>/` is a feature board at `/<project>/<feature>`. The project page is a whiteboard of its own (overview, high-level architecture), with a side panel that lists its features newest first. `/` lists the projects. There is nothing to register.
- **Learning topics** go under the `learning` project (`/learning/db-index-lookup`).
- **Board content is not in the platform's git.** `src/boards/` is gitignored and is its own nested git repo, holding the user's notes, plans and history. Never commit board files to the platform repo. Commit inside `src/boards/` only when the user asks (`git -C src/boards ...`).
- **There is no Save button.** Scenes and docs are files. The whiteboard state autosaves to `board.json`.

```
src/boards/<project>/
  meta.ts               { title, description, featureOrder? }  ('title' = list features 1., 2., … instead of newest first)
  board.json            project whiteboard state, written by the app
  scenes/  docs/        same as a feature (optional)
  <feature>/
    meta.ts             { title, description, created: 'YYYY-MM-DD' }
    board.json          whiteboard state, written by the app
    scenes/1-<name>.tsx one scene or diagram per file, ordered by filename
    docs/<name>.md      markdown cards (plan.md, decisions, notes)
    models/             board-specific .glb models (optional)
```

The folder names `scenes`, `docs` and `models` are reserved, so they cannot be feature names. A key is lowercase letters, digits and dashes (`src/boardKey.ts`).

## Creating a project or feature

1. Pick kebab-case names. Reuse an existing project when one fits (see `src/boards/*/meta.ts`).
2. A new project gets a `meta.ts` with `{ title, description }`. A new feature gets a `meta.ts` with `{ title, description, created }`, where `created` is today's date.
3. Add scenes and/or docs. Each new scene or doc is placed on the board automatically, to the right of what is there. The user moves and resizes it.
4. Tell the user the URL, e.g. `http://localhost:5000/<project>/<feature>`.

To compare two things, make two scenes on one board, not one crowded scene.

## Docs (markdown cards)

Every `docs/*.md` file shows up on the board as a rendered markdown card (GFM: tables, checklists), and it hot-reloads. This is where implementation plans go (`/marceta-plan` output goes to `docs/plan.md` or `docs/plan-<domain>.md` of the feature, not the platform root), along with decision records and notes. Keep plans updated as work lands, so the board later shows what was planned and what was done.

## Choosing a visual style

The user picks the style per request. When they do not say, ask before writing, and recommend the simplest one that teaches the point (usually Plain 2D). Use 3D only when the user asks for it.

| Style | Use | Library |
|---|---|---|
| Plain 2D | sequence, ER, gantt, timeline, simple flowchart | Mermaid (`src/mermaid.tsx`) |
| Plain 2D with Custom Claude SVG | drawings no library does: data structures (B-tree), memory/disk pages, custom layouts | `src/diagram.tsx` (`Diagram`, `Box`, `Arrow`, `Note`); example: `src/boards/databases/indexes/scenes/` |
| SVG map with hover examples | a whole system or process on one static map: a card per part with one sentence, hover shows an example of its output | `src/hoverMap.tsx` (`Hover`, `Node`, `Zone`, `Flow`, `Title`, `Legend`); example: `examples/hover-map` |
| 2D with icons | architecture, request paths, service maps | React Flow (`src/flow.tsx`) + Iconify |
| Data chart | bar / line / pie, before vs after | Recharts (import directly) |
| 3D with icons | animated flows, packets moving between nodes | kit + `IconSprite` |
| 3D with models | when the user wants it vivid / realistic | kit + `Model` + `Glow` |

Working examples of every style are in `examples/` (committed; read them before writing a new scene). `npm run setup` copies them to `src/boards/examples/` so they show at http://localhost:5000/examples. When you improve an example, update both copies.

## Writing a scene (3D)

```tsx
import { Link, Node, Packet, type SceneProps, type Step } from '../../../../kit'

export const title = 'Shown in the scene header'
export const steps: Step[] = [
  { title: 'Short name.', text: 'One or two sentences on what happens and why.', seconds: 4 },
]
export const camera = [0, 2, 13] // optional, this is the default

export default function Scene({ step }: SceneProps) {
  return <>{/* react-three-fiber elements, driven by `step` (0-based) */}</>
}
```

Imports are `../../../../` from a feature scene and `../../../` from a project scene.

- **Steps are the point.** Every scene is a walkthrough the user can play, pause and step through. Each step changes something visible: what is highlighted, or where a packet travels. Write the `text` to teach, including the why.
- The scene renders inside a `<Canvas>` that already has a white background, lights and orbit controls. Do not add your own `<Canvas>` or `<OrbitControls>`.
- Labels and step text are in English.
- Keep the content technically correct. If a detail differs between systems (PostgreSQL vs InnoDB vs SQL Server), say which one in the step text.

## Writing a diagram (2D)

A scene file that exports `diagram = true` renders HTML/SVG instead of three.js. It uses the same step player and has no camera. **Static diagram:** leave out `steps` and the card shows only the picture, with no player. Ask the user whether they want a static picture or a step walkthrough; static is the default for "how is X wired". Example of a static React Flow diagram: `src/boards/idea-generator/nightly-flow` (when present). `SceneProps` also gives `interactive` (true after the user double-clicks the card, or in fullscreen). Pass it to React Flow so the diagram only pans and zooms then.

- **React Flow:** `<Flow nodes edges interactive={interactive} />`, built with `iconNode(id, x, y, { icon, title, lines?, active? })` and `flowEdge(from, to, active)`. Active edges animate. The user can drag nodes (no double-click needed); positions are remembered per diagram in the browser's localStorage. Mermaid lays nodes out itself, so prefer React Flow when the user wants to arrange nodes by hand. Example: `examples/icons-2d`.
- **Mermaid:** `<Mermaid code={codeForStep(step)} />`, where the scene builds the Mermaid code per step and highlights through `classDef`/`class` or a `rect` in sequence diagrams. Example: `examples/plain-2d`.
- **Recharts:** import from `recharts`, set `isAnimationActive={false}`, and use the `palette` colours. Example: `examples/data-chart`.
- **Custom SVG:** `src/diagram.tsx` has `Diagram` (the SVG root, scales to fit), `Box`, `Arrow` and `Note`.
- **SVG map with hover examples:** `src/hoverMap.tsx`, always static. Put everything inside `<Diagram>` and `<Hover>` with the same `width`/`height`. Place cards with `col(i)` and one `y` per row, draw `Zone`s first, then `Flow`s, then `Node`s. `kind` picks the colour (rename it in the legend with `labels`), `desc` is one short sentence (about 4 lines fit), `m` is a short badge. Give each `Node` an `ex`: `out` is a real-looking example of what the part produces (3 to 6 short lines) and `what` is one sentence that explains it. Say in the subtitle when values are illustrative. Keep `Flow` labels off the cards (`at`). Example: `examples/hover-map`.

## Icons

`src/icons.tsx` uses Iconify, offline, with the sets `logos` (tech brands: `logos:postgresql`, `logos:redis`, `logos:kafka-icon`, AWS services), `lucide` (generic: `lucide:database`, `lucide:server`, `lucide:user`, `lucide:lock`) and `mdi` (fallback). Use `<Icon name size color />` in 2D and `<IconSprite name position size color />` in 3D. An unknown name logs a warning and renders nothing. Look up names in `node_modules/@iconify-json/<set>/icons.json`.

## Default 3D style and the kit

`src/kit.tsx` is the default look: Miro-like white cards on a light grey grid canvas, schematic shapes, text labels, glowing packets on lines.

- `Node`: box or cylinder with a `label` above and `lines` of text on it. `active` makes it glow, and `activeLine` highlights one line.
- `Link`: line between two points, with `active` to highlight.
- `Packet`: dot that travels along a `path` of points while `active`. It also takes an optional `trail` and sparkles.
- `Label`: free-standing text that faces the camera.
- `Glow`: opt-in bloom. Put `<Glow />` inside a scene, and only active and bright things glow.
- `Model`: `<Model name="server" position scale rotation />` loads `public/models/<name>.glb`. `public/models/LICENSE.md` lists what is available.
- `palette`: the default colours.

**The style is per board, and the user decides.** For a different look, build it with plain three.js / drei inside that scene. Only change `kit.tsx` when the user wants the default to change for all boards.

**Models:** only CC0 assets. If a scene needs a model that is not in `public/models`, ask the user before downloading it (name, source, size). Board-specific models go in that board's `models/` folder.

## Reading and writing the whiteboard (agent)

- `npm run board:read <key>` prints the board as compact text: frames, stickies, text, shapes, arrows, scene and doc cards. Use it instead of reading `board.json`, which is large and wastes tokens.
- `npm run board:note <key> "text" [--near <shapeId>]` adds a violet sticky, the agent's colour. An open page shows it live, and a closed page shows it on the next open.
- Never edit `board.json` by hand, because it holds the user's notes. `board:note` is the only way to write to it.

## Rules

- Renaming or deleting a scene or doc file leaves a "no longer exists" placeholder on the board. Tell the user to delete it there.
- Platform code (`src/*.tsx`, `scripts/`, `vite.config.ts`) changes only when the user asks for a platform feature.
- Save tokens: read boards with `board:read`, make small edits rather than rewrites, and look at screenshots only when layout matters.
- Checks: `npm run typecheck` and `npm test`.

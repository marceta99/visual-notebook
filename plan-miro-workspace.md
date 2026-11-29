# Plan: Miro-style project workspace

## Overview

Turn the 3D Learning platform into a personal Miro-style workspace. It holds projects, and each project holds features. A board can carry 3D scenes, rich 2D diagrams, data charts, markdown plans, stickies and frames.
Board content moves out of the platform's git into its own nested repo. That way the platform can be cloned at work with an empty library, and the notes and plans keep their own history.
The agent can read a whole board cheaply and add violet stickies live. It can also build visuals in any style the user asks for: 3D with models, 3D with icons, 2D with icons, or plain 2D.

## Milestones

| Milestone | One-sentence explanation |
|---|---|
| 1. Projects and git split | `src/boards/<project>/<feature>/` structure, project boards with a feature list, gitignored boards in their own nested git repo, existing boards migrated to `learning/`. |
| 2. Whiteboard defaults | Frames are white by default with a colour picker. Violet is reserved for agent stickies. |
| 3. Markdown doc cards | `docs/*.md` in a board folder shows up as a rendered, scrollable card that hot-reloads. |
| 4. Icons (Iconify, offline) | `<Icon name="logos:postgresql" />` for 2D and an icon billboard for 3D, from bundled Iconify sets. |
| 5. Rich 2D: React Flow, Mermaid, Recharts | Diagram scenes can use React Flow (architecture/flow with icon nodes), Mermaid (sequence/ER/gantt/timeline) and Recharts (bar/line/pie), all driven by `step`. |
| 6. Rich 3D: glow, effects, models | Opt-in bloom, particle/trail packets, and `<Model name="server" />` from a starter pack of CC0 low-poly models. |
| 7. Agent read/write of boards | `npm run board:read` dumps a board as plain text. `npm run board:note` adds a violet sticky, and an open page picks it up live. |
| 8. Docs | Rewrite `CLAUDE.md` for the new structure, libraries, styles and agent scripts. |

---

## Milestone: 1. Projects and git split

### Changes

Routes become `/:project` (the project board plus a side panel listing its features by `created` date) and `/:project/:feature`. `/` lists project cards. `src/boards/` is gitignored and initialised as its own git repo, and the two existing boards move to `src/boards/learning/` without losing their notes.

### Commits (in order)

- `Support project/feature board structure`
  - `boards.ts` globs `./boards/*/meta.ts` (projects) and `./boards/*/*/meta.ts` (features). A board key is `project` or `project/feature`. Routing, the `/__board/<key>` store and the scene-shape `board` prop accept the two-level key.
- `Add project board page with feature list`
  - `/:project` renders the project's own tldraw board with a side panel of its features (title, description, `created`, link). `/` shows project cards.
- `Gitignore boards and move them to a nested repo`
  - Adds `src/boards/` to `.gitignore`, runs `git rm -r --cached src/boards`, and runs `git init` inside `src/boards/` with a first commit there.
- `Migrate existing boards under learning/`
  - Moves `db-index-lookup` and `bag-of-words-spam` to `learning/<name>/`, adds `learning/meta.ts`, and rewrites the `board` prop and shape ids in their `board.json` with a one-off script, so scenes do not show up as "no longer exists".

### Notes

- Feature folders are the subfolders that contain a `meta.ts`. The names `scenes`, `docs` and `models` are reserved inside a board folder.
- Project `meta.ts`: `{ title, description }`. Feature `meta.ts`: `{ title, description, created: 'YYYY-MM-DD' }`. `area` is dropped, because the project replaces it.
- Shape ids today are `createShapeId(`${slug}-${sceneId}`)` in `BoardPage.tsx` `mount()`. With a slash in the key, use `key.replace('/', '__')` in the id and keep the migration consistent with that.
- The store regex in `vite.config.ts` must become `^[a-z0-9-]+(/[a-z0-9-]+)?$` and must still block `..`. Keep the existence check on the directory.
- The migration is the one allowed exception to "never edit board.json". The user approved it. Back up both files first.
- The platform's own commits must never include anything under `src/boards/`.

### Goal Metrics

- `git status` in the platform root shows no `src/boards` files, and `git -C src/boards log` shows the first commit.
- `/learning/db-index-lookup` opens with all the old stickies and both scenes in place, with no placeholders.
- `/learning` shows the project board and a feature list with both boards.
- A fresh clone plus `npm run dev` shows an empty library with no errors.
- Unit test `boardKey.test.ts`: parses `project` and `project/feature`, and rejects `../x`, `A/b` and `a/b/c`.

---

## Milestone: 2. Whiteboard defaults

### Changes

Frames get a white fill by default, and the colour stays changeable from the style panel. Violet is documented as the agent's sticky colour.

### Commits (in order)

- `Default frames to white with colour support`
  - Configure tldraw's frame shape (`FrameShapeUtil.configure({ showColors: true })` or the equivalent in tldraw 5) and set the default frame colour to white.

### Notes

- Check the tldraw 5 API in `node_modules/tldraw` before coding. The option name may differ between versions.
- Stickies, text, shapes, arrows and draw already work, so there is nothing to build for them.

### Goal Metrics

- Manual check: a new frame is white, a colour change persists after a reload, and old frames still render.

---

## Milestone: 3. Markdown doc cards

### Changes

Each `src/boards/<key>/docs/*.md` file becomes a `doc` shape, placed automatically like scenes are, that renders GitHub-flavoured markdown with scrolling. Editing the file hot-reloads the card.

### Commits (in order)

- `Add markdown doc shape`
  - New `DocShape.tsx` (a box shape, read-only render, scroll while editing) using `react-markdown` and `remark-gfm` for tables and checklists. `boards.ts` globs `docs/*.md?raw`.
- `Auto-place doc cards on the board`
  - `mount()` places missing doc shapes the same way as scenes, and shows a "no longer exists" placeholder for deleted files.

### Notes

- Plans written with `/marceta-plan` for a feature go in `docs/plan.md` (or `docs/plan-<domain>.md`).
- Style the markdown for the dark card. Code blocks only need a monospace font, no syntax highlighter (YAGNI).

### Goal Metrics

- Manual check: put a `plan.md` with a table and a checklist in a board, and a card appears. Edit the file, and the card updates without a page reload.
- Manual check: wheel scrolling inside the card scrolls the text and does not zoom the board.

---

## Milestone: 4. Icons (Iconify, offline)

### Changes

Bundle Iconify sets so they work offline. Export `Icon` (2D) and `IconSprite` (3D billboard texture built from the icon's SVG) from a new `src/icons.tsx`.

### Commits (in order)

- `Add offline Iconify icons for 2D and 3D`
  - Adds `@iconify/react`, `@iconify/utils` and `@iconify-json/{logos,lucide,mdi}`, and registers them with `addCollection`. `IconSprite` turns `iconToSVG` output into a `CanvasTexture` on a sprite.

### Notes

- Default Iconify fetches icons from an API, so it must be offline only: register the collections and never let it fall back to the network.
- Set coverage: `logos` covers tech brands (Postgres, Redis, Kafka, AWS services), `lucide` covers generic icons (database, server, user, lock), and `mdi` is a fallback. Add more sets only when needed.
- Bundle size: import only these JSON sets.

### Goal Metrics

- Manual check: with the network off in devtools, both a 2D icon and a 3D icon render.
- `npm run typecheck` passes.

---

## Milestone: 5. Rich 2D: React Flow, Mermaid, Recharts

### Changes

Add three libraries and small wrappers so a `diagram = true` scene can use any of them with `step`. Keep `diagram.tsx` for custom SVG.

### Commits (in order)

- `Add React Flow diagrams with icon nodes`
  - `src/flow.tsx`: a `Flow` wrapper (fit view, dark theme, read-only unless the scene is interactive) and an `IconNode` (icon, title, lines, `active` glow). Edges get `animated` on the active step.
- `Add Mermaid diagrams`
  - `src/mermaid.tsx`: `<Mermaid code={...} />` renders asynchronously to SVG with a dark theme and can highlight nodes per step through `classDef`.
- `Add Recharts data charts`
  - Adds `recharts` and an example of the dark chart look in `CLAUDE.md`. No wrapper unless repetition shows up.
- `Add example boards for each visual style`
  - An `examples` project in the nested boards repo, with one feature per style: plain 2D, 2D with icons, 3D with icons, 3D with models.

### Notes

- React Flow inside a tldraw shape: pointer and wheel conflicts. Reuse `ScenePlayer`'s `interactive` gate (double-click) and `editor.markEventAsHandled`. tldraw's CSS zoom transform can break React Flow measurement, so check this the same way `offsetSize` was needed for the Canvas.
- Mermaid is large. Load it lazily with `import('mermaid')` so boards without it stay fast.
- The `marceta-diagram` / diagram-design templates (`C:/Users/mihai/OneDrive/Desktop/Projects/diagram-design/`) are the visual reference for colours and spacing, not code to copy in.

### Goal Metrics

- Manual check: in each example board, play the steps and see the highlights change. Double-click a React Flow card to pan it, and press Esc to return to board control.
- No console errors on any example board.
- `npm run typecheck` passes.

---

## Milestone: 6. Rich 3D: glow, effects, models

### Changes

Add opt-in kit pieces: `<Glow />` (bloom), packets with a `Trail` and `Sparkles`, and `<Model name="..." />` loading `public/models/<name>.glb`. Download a starter pack of CC0 low-poly models, committed with the platform.

### Commits (in order)

- `Add bloom and richer packets to the kit`
  - Adds `@react-three/postprocessing`. `<Glow />` is placed inside a scene (opt-in, so the per-board style rule holds), and `Packet` gets an optional `trail`.
- `Add Model component and starter model pack`
  - `useGLTF('/models/<name>.glb')` with `Suspense`, plus about 10–15 CC0 models (server, rack, database, laptop, phone, cloud, router, user, queue, lock) with a `public/models/LICENSE.md` listing their sources.

### Notes

- **Ask the user before downloading.** Give the file names, source (e.g. Kenney or Poly Pizza, CC0 only) and total size. Later, if a scene needs a model that is missing, ask before downloading it.
- Models are platform assets (`public/models`, committed). Board-specific models go in `src/boards/<key>/models/` (in the nested repo).
- Keep the total model size small (< 10 MB). Prefer `.glb` with embedded textures.

### Goal Metrics

- Manual check: the "3D with models" example shows the models lit, and the glow only appears on active nodes.
- Manual check: three 3D scenes on one board still orbit smoothly.

---

## Milestone: 7. Agent read/write of boards

### Changes

Add `scripts/board-read.ts` (stickies, text, frames, arrows and docs of a board as compact plain text, so the agent does not read the full tldraw JSON) and `scripts/board-note.ts` (adds a violet sticky record to `board.json`). The dev server watches `board.json` and pushes external changes to the open page, which merges them without losing the user's edits.

### Commits (in order)

- `Add board-read script for agents`
  - `npm run board:read <key>` prints each element grouped by frame, with its position. This is the cheap way for the agent to read a board.
- `Add board-note script and live sync`
  - `npm run board:note <key> "text" [--near <shapeId>]` writes a violet note record. A Vite watcher sends a `board:changed` event over `server.ws` (skipping its own PUT echoes), and the page applies it with `editor.store.mergeRemoteChanges`.

### Notes

- Copy the note record's shape from an existing note in `board.json` (tldraw 5 uses `richText`, an index, `meta` and so on). Do not guess the schema.
- Race: the page autosaves 500 ms after a change. The server keeps the last content it wrote and ignores watcher events that match it. The client merges by record id, so an agent note added while the user types survives.
- When the page is closed, the script just writes the file, and the note shows up on the next open.

### Goal Metrics

- Unit test `board-read.test.ts`: a small fixture snapshot gives the expected text lines.
- Manual check: with the page open, run `board:note`, and a violet sticky appears within about 1 s. Keep editing, reload, and both edits are kept.

---

## Milestone: 8. Docs

### Changes

Rewrite `CLAUDE.md`: the project/feature structure, the nested boards repo, doc cards, the four visual styles and which library each uses, icon names, the model rules (ask before downloading), the agent scripts, and token-saving tips.

### Commits (in order)

- `Document workspace structure, styles and agent scripts`
  - Updates `CLAUDE.md` so a fresh agent can create a project, a feature, a plan, a diagram or a 3D scene with no other context.

### Notes

- Token tip for the agent: read boards with `board:read`, not raw JSON, and iterate with small edits, not rewrites.

### Goal Metrics

- A fresh session can create `/examples/test` with a React Flow diagram and a `plan.md` from `CLAUDE.md` alone.

---

## Additional Notes

- Checks: `npm run typecheck` (TypeScript 7) and `npm test` (`node --test`). Add new test files to the `test` script.
- Platform code changes are allowed in this plan, because the user asked for a platform feature.
- tldraw needs no license key in dev (`npm run dev` on localhost), which is how this tool is used.
- Commit messages carry no `Co-Authored-By` trailer (the user's global rule).
- Risks: React Flow and Mermaid inside tldraw's transformed shapes (measurement and pointer events), and races between live sync and autosave. Prototype both early in their milestones.
- Order: milestone 1 first, because everything depends on board keys. Milestones 2–4 are independent. 5 and 6 depend on 4 (icons). 7 depends on 1. 8 comes last.

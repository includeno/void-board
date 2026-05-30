# Version Log

Current version: `0.0.22`

## 0.0.22 - 2026-05-30

Scope: remove the top-left descriptive subtitle from the Web header and move
the visible Web version from the top-right chrome into the bottom of the
Options settings panel.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.22`.
- Browser smoke confirms the header subtitle is absent, the top-right version
  badge is gone, and the Options panel shows the version at the bottom.

## 0.0.21 - 2026-05-30

Scope: simplify the Preview chrome by hiding editor command groups and
application action buttons while keeping the centered Design/Preview switch
available for returning to edit mode.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.21`.
- Browser smoke confirms Preview hides the history, edit, tools, check, file,
  version, theme, and settings controls while retaining the Design/Preview
  switch and full-canvas view.

## 0.0.20 - 2026-05-30

Scope: fix the day-mode color leak in the Web inspector and workspace chrome
by moving hard-coded dark control, card, custom block, code, and minimap
surfaces onto shared chrome variables with day-mode equivalents.

Changed files:

- `../.gitignore`
- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.20`.
- Browser smoke confirms day mode no longer leaves inspector search inputs,
  custom block controls, geometry fields, color inputs, workspace gutters, or
  the minimap on dark chrome colors.

## 0.0.19 - 2026-05-30

Scope: remove the default sample annotation text node and add icon-only
top-right application controls with a day/night chrome toggle immediately to
the left of the settings button. The settings button opens the existing Options
panel without changing canvas styling.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/components/toolbar.tsx`
- `src/data/sample.ts`
- `src/lib/dom.ts`
- `src/store/app-store.ts`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.19`.
- Browser smoke confirms the sample annotation is absent, the rightmost
  topbar control is settings, the adjacent icon toggles day/night chrome modes,
  settings opens Options, and no relevant console errors occur.

## 0.0.18 - 2026-05-30

Scope: make Preview use the exact same canvas, grid, node, text, and edge
visual styling as Design while keeping the Preview workspace read-only and
fit-to-view. This removes the dark Preview-only canvas theme introduced in the
previous chrome pass.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.18`.
- Browser smoke confirms Design and Preview share the same white grid canvas
  and node/edge styling, Preview remains read-only, and no relevant console
  errors occur.

## 0.0.17 - 2026-05-30

Scope: replace scroll-based canvas navigation with a shared pan/zoom viewport
for both Design and Preview, fit the current diagram into the visible canvas by
default, add right-button canvas panning, add Command/Ctrl-wheel zooming, hide
canvas scrollbars, and make Preview strictly read-only for node and edge
editing.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/App.tsx`
- `src/components/canvas.tsx`
- `src/components/edges/edge-view.tsx`
- `src/components/nodes/node-view.tsx`
- `src/components/toolbar.tsx`
- `src/lib/dom.ts`
- `src/store/app-store.ts`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.17`.
- Browser smoke confirms Design and Preview use the same fit-to-view canvas,
  canvas scrollbars are hidden, right-button panning and Command-wheel zooming
  work, Preview node dragging is blocked, and no relevant console errors occur.

## 0.0.16 - 2026-05-30

Scope: correct the Web chrome sizing by moving workspace state into compact
Design/Preview tabs, shrinking Select/Connect/Fit back into tool icons, adding
a Preview layout that hides side panels, renders diagrams as a scaled dark
presentation view, and reduces the minimap default size.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/components/canvas.tsx`
- `src/components/toolbar.tsx`
- `src/lib/dom.ts`
- `src/store/app-store.ts`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.16`.
- Browser smoke confirms the compact toolbar, Design/Preview tabs, Preview
  layout, dark scaled preview rendering, hidden preview scrollbars, smaller
  minimap, and no relevant console errors.

## 0.0.15 - 2026-05-30

Scope: improve the Web chrome controls by replacing the flat top toolbar with
clear grouped command buttons, adding a file actions menu panel, and restyling
buttons, tabs, and menu panels with the darker reference treatment while
leaving canvas and diagram behavior unchanged.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.15`.
- Browser smoke on `http://127.0.0.1:8789/?v=0.0.15-final` confirms the
  grouped toolbar, file menu, version badge, sample canvas rendering, and no
  relevant console errors.

## 0.0.14 - 2026-05-30

Scope: add a bundled example catalog with more than 20 architecture design
snapshots across simple, medium, complex, and enterprise complexity levels,
and expose the catalog through CLI and MCP automation paths.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `examples/README.md`
- `examples/blueprints.ts`
- `examples/catalog.ts`
- `examples/designs/*.topoboard.json`
- `scripts/generate-examples.ts`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.14`.
- Tests validate the full example catalog, export every bundled example through
  the CLI path, and exercise MCP list/get plus draw.io conversion for the
  enterprise SaaS example.
- Browser smoke on `http://127.0.0.1:8789/?v=0.0.14` confirms the Web version
  badge shows `0.0.14`, 4 sample nodes and 2 sample edges render, and no
  relevant console errors appear.

## 0.0.13 - 2026-05-30

Scope: rename the product to TopoBoard, move the implementation workspace to
`app/`, and remove legacy project keywords from active code, docs, packaging,
CLI, MCP, and deployment surfaces.

Changed files:

- `../README.md`
- `../.gitignore`
- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/topoboard_prd.md`
- `docs/version.md`
- `examples/basic.topoboard.json`
- `coolify.yaml`
- `deployment.conf`
- `tools/convert_docx_to_md.py`
- `src/App.tsx`
- `src/data/sample.ts`
- `src/format/core.ts`
- `src/format/drawio.ts`
- `src/format/pen-inspect.ts`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.13`.
- Browser smoke on `http://127.0.0.1:8789/?v=0.0.13` confirms the Web version
  badge shows `0.0.13`, 4 sample nodes and 2 sample edges render, and no
  relevant console errors appear.

## 0.0.12 - 2026-05-30

Scope: make the project-local Skill content generic by removing project-specific
keywords from the Skill body.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `.codex/skills/dev-workflow/SKILL.md`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun run cli version` prints `0.0.12`.
- Browser smoke on `http://127.0.0.1:8788/?v=0.0.12` confirmed the Web
  version badge shows `0.0.12` and the sample canvas renders.

## 0.0.11 - 2026-05-30

Scope: rename the project-local Skill to a short generic name.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `.codex/skills/dev-workflow/SKILL.md`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun ./bin/topoboard.ts version` prints `0.0.11`.
- Browser smoke on `http://127.0.0.1:8788/?v=0.0.11` confirmed the Web
  version badge shows `0.0.11` and the sample canvas renders.

## 0.0.10 - 2026-05-30

Scope: add the project-local development workflow as a Codex Skill and enforce
95%+ source coverage for the test gate.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `.codex/skills/dev-workflow/SKILL.md`
- `scripts/check-coverage.ts`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes and reports source coverage at 98.82% lines and
  98.44% functions, above the 95% gate.
- `bun run build` emits the production `dist/` bundle.
- `bun ./bin/topoboard.ts version` prints `0.0.10`.
- Browser smoke on `http://127.0.0.1:8788/?v=0.0.10` confirmed the Web
  version badge shows `0.0.10` and the sample canvas renders.

## 0.0.9 - 2026-05-30

Scope: simplify custom block creation so common use only requires a name while
keeping full customization behind Advanced details.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/components/inspector.tsx`
- `src/components/sidebar.tsx`
- `src/index.css`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes unit, CLI, and MCP checks.
- `bun run build` emits the production `dist/` bundle.
- `bun ./bin/topoboard.ts version` prints `0.0.9`.
- Browser smoke on `http://127.0.0.1:8788/?v=0.0.9-fixed` confirmed Sidebar and
  Inspector custom block forms show one visible text input plus an Advanced
  section, and creating a block from only a name still derives id, subtitle,
  fill, and stroke defaults.

## 0.0.8 - 2026-05-30

Scope: make the Inspector type, block, fill, and stroke controls fully
customizable instead of limited to fixed presets.

Changed files:

- `README.md`
- `package.json`
- `index.html`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `docs/version.md`
- `src/blocks/registry.ts`
- `src/components/edges/edge-view.tsx`
- `src/components/inspector.tsx`
- `src/components/nodes/node-view.tsx`
- `src/components/sidebar.tsx`
- `src/format/core.ts`
- `src/format/drawio.ts`
- `src/index.css`
- `src/store/app-store.ts`
- `tests/run-tests.ts`

Verification:

- `bun run test` passes unit, CLI, and MCP checks.
- `bun run build` emits the production `dist/` bundle.
- `bun ./bin/topoboard.ts version` prints `0.0.8`.
- Browser smoke on `http://127.0.0.1:8788/?v=0.0.8-final` confirmed Sidebar
  custom blocks expose custom id/fill/stroke text inputs, and a selected
  node can use custom type `partner-provider`, create and apply custom block
  `partner-provider`, persist custom fill `hsl(210 80% 92%)`, persist custom
  stroke `rgb(10 20 30)`, and show the created block in the picker.

## 0.0.7 - 2026-05-30

Scope: align the Web source tree, file suffixes, build, and deployment layout
with `reference-app`.

Changed files:

- `.gitignore`
- `README.md`
- `package.json`
- `.dockerignore`
- `Dockerfile`
- `Taskfile.yaml`
- `coolify.yaml`
- `deployment.conf`
- `nginx.conf`
- `index.html`
- `public/favicon.ico`
- `public/.gitkeep`
- `tsconfig.json`
- `src/main.tsx`
- `src/App.tsx`
- `src/index.css`
- `src/blocks/icons.tsx`
- `src/blocks/registry.ts`
- `src/components/canvas.tsx`
- `src/components/edges/edge-view.tsx`
- `src/components/nodes/node-view.tsx`
- `src/components/inspector.tsx`
- `src/components/sidebar.tsx`
- `src/components/toolbar.tsx`
- `src/store/app-store.ts`
- `src/lib/dom.ts`
- `src/lib/files.ts`
- `src/lib/template.ts`
- `src/format/core.ts`
- `src/format/drawio.ts`
- `src/format/pen-inspect.ts`
- `src/data/sample.ts`
- `bin/topoboard.ts`
- `mcp/server.ts`
- `scripts/build-web.ts`
- `scripts/dev.ts`
- `scripts/serve-web.ts`
- `tests/run-tests.ts`
- deleted legacy `.js` source entrypoints under `apps/web/`, `src/`,
  `bin/`, `mcp/`, `scripts/`, and `tests/`.

Verification:

- `bun run test` passes unit, CLI, and MCP checks.
- `bun run build` emits the production `dist/` bundle.
- `bun ./bin/topoboard.ts version` prints `0.0.7`.
- `npm run dev` builds and serves the workbench at
  `http://127.0.0.1:8788/` because `8787` was already occupied.
- Browser smoke on `http://127.0.0.1:8788/?v=0.0.7` confirmed title
  `TopoBoard Workbench`, version `0.0.7`, 8 rendered nodes, 2 rendered
  edges, searchable block cards, no native block select, custom block panel,
  and `/favicon.ico` returning HTTP `200`.

## 0.0.6 - 2026-05-30

Scope: restructure the Web editor into a component-oriented architecture.

Changed files:

- `README.md`
- `package.json`
- `apps/web/index.html`
- `apps/web/main.js`
- `apps/web/components/sidebar.js`
- `apps/web/components/canvas.js`
- `apps/web/components/inspector.js`
- `apps/web/components/toolbar.js`
- `apps/web/state/store.js`
- `apps/web/lib/dom.js`
- `apps/web/lib/files.js`
- `apps/web/lib/icons.js`
- `apps/web/lib/template.js`
- `apps/web/app.js`
- `bin/topoboard.js`
- `mcp/server.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- Removed the monolithic `apps/web/app.js` and replaced it with a small
  bootstrap entry plus focused component/state/lib modules.
- Ran syntax checks for `main.js`, `components/sidebar.js`,
  `components/canvas.js`, and `components/inspector.js`.
- Browser smoke confirmed the page loads from `/apps/web/main.js`, keeps the
  registry-driven Inspector, and still persists custom blocks.
- Project version displays are synchronized to `0.0.6`.
- `npm run test` passes after the architecture split.

## 0.0.5 - 2026-05-30

Scope: make the Web block palette and inspector extensible through a shared
registry model.

Changed files:

- `README.md`
- `package.json`
- `apps/web/index.html`
- `apps/web/app.js`
- `apps/web/styles.css`
- `bin/topoboard.js`
- `mcp/server.js`
- `src/registry.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- Left palette and right inspector now resolve blocks from one shared registry.
- Inspector no longer uses the native block dropdown; it uses searchable block
  cards that include custom blocks.
- Palette can create custom blocks and stores them in `snapshot.customBlocks`.
- Project version displays are synchronized to `0.0.5`.
- Browser smoke confirmed no native Inspector block select remains and custom
  blocks appear in both sidebar and Inspector picker.
- `npm run test` covers registry custom-block resolution.

## 0.0.4 - 2026-05-30

Scope: MCP stdio server for agent and automation integration.

Changed files:

- `README.md`
- `package.json`
- `apps/web/index.html`
- `bin/topoboard.js`
- `mcp/server.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- MCP `initialize` responds with server metadata and tool capability.
- MCP `tools/list` exposes TopoBoard validation, draw.io conversion, `.pen`
  inspection, experimental `.pen` conversion, and report generation tools.
- MCP `tools/call` validates the sample snapshot successfully.
- Web and CLI version displays are synchronized to `0.0.4`.
- `npm run test` exercises unit, CLI, and MCP checks.

## 0.0.3 - 2026-05-30

Scope: CLI entrypoint for validation, draw.io conversion, and `.pen`
inspection.

Changed files:

- `README.md`
- `package.json`
- `bin/topoboard.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- CLI validates `examples/basic.topoboard.json`.
- CLI exports TopoBoard JSON to uncompressed `.drawio`.
- CLI imports the generated `.drawio` back to TopoBoard JSON.
- CLI inspects JSON-like `.pen` samples and returns structured detection.
- `npm run test` exercises the CLI and shared conversion modules.

## 0.0.2 - 2026-05-30

Scope: web editor workbench and shared browser conversion core.

Changed files:

- `.gitignore`
- `README.md`
- `package.json`
- `apps/web/index.html`
- `apps/web/styles.css`
- `apps/web/app.js`
- `examples/basic.topoboard.json`
- `scripts/serve-web.js`
- `src/core.js`
- `src/drawio.js`
- `src/pen-inspect.js`
- `src/sample.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- Added local unit checks for snapshot validation, TopoBoard to draw.io export,
  draw.io round-trip import, and `.pen` JSON inspection.
- Web editor verification covers blocks, layers, options, inspector, JSON,
  report, draw.io export/import, and `.pen` inspection surfaces.
- Browser smoke checked desktop three-column layout, mobile single-column
  layout, node creation, connect mode, selected-edge inspector, and console
  errors.

## Versioning Rules

- The project uses `0.0.x` patch releases while the implementation is in MVP
  build-out.
- Every completed feature must update this file and be committed separately.
- Each entry must include date, scope, changed files, and verification status.
- A version may not be marked released until the related command or browser
  surface has at least one local verification step.

## 0.0.1 - 2026-05-30

Scope: project skeleton and PRD conversion.

Changed files:

- `README.md`
- `package.json`
- `docs/topoboard_prd.md`
- `docs/version.md`
- `tools/convert_docx_to_md.py`

Verification:

- Converted `../topoboard_prd.docx` into Markdown with
  `tools/convert_docx_to_md.py`.
- Reviewed generated headings, tables, lists, and code blocks manually.

Notes:

- The original DOCX remains ignored by the repository.
- Web, CLI, and MCP entrypoints are reserved but not implemented in this
  release.

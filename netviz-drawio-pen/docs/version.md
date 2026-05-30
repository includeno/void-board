# Version Log

Current version: `0.0.6`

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
- `bin/netviz-format.js`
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
- `bin/netviz-format.js`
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
- `bin/netviz-format.js`
- `mcp/server.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- MCP `initialize` responds with server metadata and tool capability.
- MCP `tools/list` exposes Netviz validation, draw.io conversion, `.pen`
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
- `bin/netviz-format.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- CLI validates `examples/basic.netviz.json`.
- CLI exports Netviz JSON to uncompressed `.drawio`.
- CLI imports the generated `.drawio` back to Netviz JSON.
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
- `examples/basic.netviz.json`
- `scripts/serve-web.js`
- `src/core.js`
- `src/drawio.js`
- `src/pen-inspect.js`
- `src/sample.js`
- `tests/run-tests.js`
- `docs/version.md`

Verification:

- Added local unit checks for snapshot validation, Netviz to draw.io export,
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
- `docs/netviz_drawio_pen_prd.md`
- `docs/version.md`
- `tools/convert_docx_to_md.py`

Verification:

- Converted `../netviz_drawio_pen_prd.docx` into Markdown with
  `tools/convert_docx_to_md.py`.
- Reviewed generated headings, tables, lists, and code blocks manually.

Notes:

- The original DOCX remains ignored by the repository.
- Web, CLI, and MCP entrypoints are reserved but not implemented in this
  release.

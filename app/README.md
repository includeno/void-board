# TopoBoard

TopoBoard is a small implementation workspace for the PRD in
`docs/topoboard_prd.md`.

It keeps TopoBoard snapshot JSON as the source of truth and exposes the same
conversion primitives through a browser page, a CLI, and an MCP server.

## Version

Current release: `0.0.21`

Version history and release rules are tracked in `docs/version.md`.

## Entrypoints

- Web app: `index.html`, `src/main.tsx`, `src/App.tsx`
- CLI: `bin/topoboard.ts`
- MCP server: `mcp/server.ts`
- Production image: `Dockerfile` with Nginx on port `8080`

## Web

Run the local web workbench:

```bash
bun run dev
```

Open the printed localhost URL to validate TopoBoard JSON, preview topology,
export `.drawio`, import uncompressed `.drawio`, and inspect `.pen` files.

Blocks are resolved through `src/blocks/registry.ts`, so the sidebar palette,
inspector picker, node renderer, and custom block persistence all share the
same extensible block model.

The Inspector supports arbitrary node type strings, custom block id/label/
subtitle/color definitions, and free-form CSS color values. Custom blocks only
need a name by default; ID, subtitle, and colors stay available under
Advanced.

Build and preview the production bundle:

```bash
bun run build
bun run preview
```

## Web Architecture

The browser app mirrors the `reference-app` layout with root-level TS/TSX
source folders. Source code defaults to `.ts` and `.tsx`; only the generated
browser bundle in `dist/` is JavaScript.

- `src/main.tsx`: browser bootstrap.
- `src/App.tsx`: app-level command orchestration.
- `src/components/`: canvas, sidebar, inspector, toolbar, node, and edge views.
- `src/blocks/`: block registry and icon rendering.
- `src/store/`: selection, undo/redo, and mutation helpers.
- `src/format/`: TopoBoard, draw.io, and `.pen` conversion primitives.
- `src/lib/`: DOM helpers, downloads, and escaping utilities.
- `src/data/`: sample TopoBoard snapshot data.

## CLI

```bash
bun ./bin/topoboard.ts validate ./examples/basic.topoboard.json
bun ./bin/topoboard.ts export ./examples/basic.topoboard.json --format drawio -o ./out/basic.drawio
bun ./bin/topoboard.ts import ./out/basic.drawio -o ./out/basic.topoboard.json
bun ./bin/topoboard.ts inspect ./samples/basic.pen
bun ./bin/topoboard.ts examples --json
bun ./bin/topoboard.ts example large-saas-platform -o ./out/large-saas-platform.topoboard.json
```

The bundled `examples/` catalog contains more than 20 diagrams across simple,
medium, complex, and enterprise levels. The release test gate validates and
exports every bundled example through the CLI path, and exercises list/get
access through MCP.

## MCP

Start the stdio MCP server:

```bash
bun run mcp
```

Tools exposed by `mcp/server.ts`:

- `validate_topoboard_snapshot`
- `convert_topoboard_to_drawio`
- `convert_drawio_to_topoboard`
- `list_topoboard_examples`
- `get_topoboard_example`
- `inspect_pen_file`
- `convert_pen_to_topoboard`
- `generate_conversion_report`

## Deployment

The deployment files follow the `reference-app` pattern:

- `Dockerfile`: Bun build stage plus `nginxinc/nginx-unprivileged`.
- `nginx.conf`: static SPA serving with security headers.
- `coolify.yaml`: Coolify service declaration.
- `Taskfile.yaml` and `deployment.conf`: optional deployment-pipeline bridge.

## Development

The project-local workflow skill lives at
`.codex/skills/dev-workflow/SKILL.md`.

`bun run test` is the required gate for releases. It runs the local checks with
Bun coverage and fails unless both `src/` line coverage and function coverage
are at least 95%.

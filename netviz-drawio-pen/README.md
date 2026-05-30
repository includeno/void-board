# Netviz Drawio Pen

Netviz Drawio Pen is a small implementation workspace for the PRD in
`docs/netviz_drawio_pen_prd.md`.

It keeps Netviz snapshot JSON as the source of truth and exposes the same
conversion primitives through a browser page, a CLI, and an MCP server.

## Version

Current release: `0.0.10`

Version history and release rules are tracked in `docs/version.md`.

## Entrypoints

- Web app: `index.html`, `src/main.tsx`, `src/App.tsx`
- CLI: `bin/netviz-format.ts`
- MCP server: `mcp/server.ts`
- Production image: `Dockerfile` with Nginx on port `8080`

## Web

Run the local web workbench:

```bash
bun run dev
```

Open the printed localhost URL to validate Netviz JSON, preview topology,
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

The browser app mirrors the `netviz-master` layout with root-level TS/TSX
source folders. Source code defaults to `.ts` and `.tsx`; only the generated
browser bundle in `dist/` is JavaScript.

- `src/main.tsx`: browser bootstrap.
- `src/App.tsx`: app-level command orchestration.
- `src/components/`: canvas, sidebar, inspector, toolbar, node, and edge views.
- `src/blocks/`: block registry and icon rendering.
- `src/store/`: selection, undo/redo, and mutation helpers.
- `src/format/`: Netviz, draw.io, and `.pen` conversion primitives.
- `src/lib/`: DOM helpers, downloads, and escaping utilities.
- `src/data/`: sample Netviz snapshot data.

## CLI

```bash
bun ./bin/netviz-format.ts validate ./examples/basic.netviz.json
bun ./bin/netviz-format.ts export ./examples/basic.netviz.json --format drawio -o ./out/basic.drawio
bun ./bin/netviz-format.ts import ./out/basic.drawio -o ./out/basic.netviz.json
bun ./bin/netviz-format.ts inspect ./samples/basic.pen
```

## MCP

Start the stdio MCP server:

```bash
bun run mcp
```

Tools exposed by `mcp/server.ts`:

- `validate_netviz_snapshot`
- `convert_netviz_to_drawio`
- `convert_drawio_to_netviz`
- `inspect_pen_file`
- `convert_pen_to_netviz`
- `generate_conversion_report`

## Deployment

The deployment files follow the `netviz-master` pattern:

- `Dockerfile`: Bun build stage plus `nginxinc/nginx-unprivileged`.
- `nginx.conf`: static SPA serving with security headers.
- `coolify.yaml`: Coolify service declaration.
- `Taskfile.yaml` and `deployment.conf`: optional deployment-pipeline bridge.

## Development

The project-local workflow skill lives at
`.codex/skills/netviz-drawio-pen-dev-workflow/SKILL.md`.

`bun run test` is the required gate for releases. It runs the local checks with
Bun coverage and fails unless both `src/` line coverage and function coverage
are at least 95%.

# Netviz Drawio Pen

Netviz Drawio Pen is a small implementation workspace for the PRD in
`docs/netviz_drawio_pen_prd.md`.

It keeps Netviz snapshot JSON as the source of truth and exposes the same
conversion primitives through a browser page, a CLI, and an MCP server.

## Version

Current release: `0.0.6`

Version history and release rules are tracked in `docs/version.md`.

## Planned Entrypoints

- Web page: `apps/web/index.html`
- CLI: `bin/netviz-format.js`
- MCP server: `mcp/server.js`

## Web

Run the local web workbench:

```bash
npm run dev
```

Open the printed localhost URL to validate Netviz JSON, preview topology,
export `.drawio`, import uncompressed `.drawio`, and inspect `.pen` files.

Blocks are resolved through `src/registry.js`, so the sidebar palette,
inspector picker, canvas rendering, and custom block persistence all share the
same block model.

## Web Architecture

The browser app mirrors the `netviz-master` shape with separate folders for
components, state, and shared helpers:

- `apps/web/main.js`: bootstrap and app-level command orchestration.
- `apps/web/components/`: sidebar, canvas, inspector, and toolbar wiring.
- `apps/web/state/`: snapshot selection, undo/redo, mutation helpers.
- `apps/web/lib/`: DOM helpers, downloads, icons, and escaping utilities.

## CLI

```bash
node ./bin/netviz-format.js validate ./examples/basic.netviz.json
node ./bin/netviz-format.js export ./examples/basic.netviz.json --format drawio -o ./out/basic.drawio
node ./bin/netviz-format.js import ./out/basic.drawio -o ./out/basic.netviz.json
node ./bin/netviz-format.js inspect ./samples/basic.pen
```

## MCP

Start the stdio MCP server:

```bash
npm run mcp
```

Tools exposed by `mcp/server.js`:

- `validate_netviz_snapshot`
- `convert_netviz_to_drawio`
- `convert_drawio_to_netviz`
- `inspect_pen_file`
- `convert_pen_to_netviz`
- `generate_conversion_report`

# Netviz Drawio Pen

Netviz Drawio Pen is a small implementation workspace for the PRD in
`docs/netviz_drawio_pen_prd.md`.

It keeps Netviz snapshot JSON as the source of truth and exposes the same
conversion primitives through a browser page, a CLI, and an MCP server.

## Version

Current release: `0.0.3`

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

## CLI

```bash
node ./bin/netviz-format.js validate ./examples/basic.netviz.json
node ./bin/netviz-format.js export ./examples/basic.netviz.json --format drawio -o ./out/basic.drawio
node ./bin/netviz-format.js import ./out/basic.drawio -o ./out/basic.netviz.json
node ./bin/netviz-format.js inspect ./samples/basic.pen
```

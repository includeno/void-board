---
name: netviz-drawio-pen-dev-workflow
description: Use for development work inside netviz-drawio-pen, especially Web/CLI/MCP changes, versioned releases, local verification, and the required 95%+ coverage gate.
---

# Netviz Drawio Pen Development Workflow

Use this skill when changing `netviz-drawio-pen`.

## Workflow

1. Start by checking `git status --short`, then inspect the smallest relevant
   files with `rg`, `sed`, or `git diff`.
2. Keep source code in TypeScript/TSX by default. Do not add new source `.js`
   files; generated browser output in `dist/` is the exception.
3. Match the `netviz-master` style: root `src/`, component folders, format
   modules, Bun build scripts, Docker/Nginx/Coolify packaging.
4. Keep edits scoped to the requested feature. Do not rewrite unrelated files
   or undo user changes.
5. Bump the patch version for each completed feature and update all visible
   version surfaces:
   - `package.json`
   - `index.html`
   - `bin/netviz-format.ts`
   - `mcp/server.ts`
   - `tests/run-tests.ts`
   - `README.md`
   - `docs/version.md`
6. Add a top entry to `docs/version.md` with date, scope, changed files, and
   verification. This file is the release ledger and must stay strict.
7. Commit each completed feature separately with a message that includes the
   release version.

## Verification

Before committing, run:

```bash
bun run test
bun run build
bun ./bin/netviz-format.ts version
```

`bun run test` is the required coverage gate. It runs Bun coverage and fails
unless both source line coverage and source function coverage are at least 95%.
Do not mark a version complete if this command fails.

For Web-visible changes, also smoke test the local page in a browser after a
fresh build. Confirm the version badge, the changed UI path, and that the page
has no relevant console errors.

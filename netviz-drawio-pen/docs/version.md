# Version Log

Current version: `0.0.1`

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

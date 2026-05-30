from __future__ import annotations

import re
import sys
from pathlib import Path

from docx import Document


def clean(value: str) -> str:
    return " ".join(value.replace("\u00a0", " ").split())


def escape_table_cell(value: str) -> str:
    return clean(value).replace("|", "\\|")


def iter_blocks(doc: Document):
    for block in doc.element.body:
        tag = block.tag.rsplit("}", 1)[-1]
        if tag == "p":
            for paragraph in doc.paragraphs:
                if paragraph._p is block:
                    yield ("paragraph", paragraph)
                    break
        elif tag == "tbl":
            for table in doc.tables:
                if table._tbl is block:
                    yield ("table", table)
                    break


def table_to_markdown(table) -> list[str]:
    rows: list[list[str]] = []
    for row in table.rows:
        rows.append([escape_table_cell(cell.text) for cell in row.cells])
    if not rows:
        return []

    width = max(len(row) for row in rows)
    normalized = [row + [""] * (width - len(row)) for row in rows]
    lines = [
        "| " + " | ".join(normalized[0]) + " |",
        "| " + " | ".join(["---"] * width) + " |",
    ]
    for row in normalized[1:]:
        lines.append("| " + " | ".join(row) + " |")
    return lines


def paragraph_to_markdown(paragraph) -> str | None:
    text = clean(paragraph.text)
    if not text:
        return None

    style = paragraph.style.name if paragraph.style is not None else ""
    if style == "Heading 1":
        return f"## {text}"
    if style == "Heading 2":
        return f"### {text}"
    if style == "Heading 3":
        return f"#### {text}"
    if style.startswith("List Bullet"):
        return f"- {text}"
    if style.startswith("List Number"):
        return f"1. {text}"

    command_like = (
        text.startswith("topoboard ")
        or text.startswith("type ")
        or text.startswith("External File")
        or text.startswith("TopoBoardSnapshot")
        or bool(re.match(r"^[a-z][a-zA-Z0-9_]+\\(.*\\) =>", text))
    )
    if command_like:
        return f"```text\n{text}\n```"

    return text


def convert(source: Path) -> str:
    doc = Document(source)
    lines: list[str] = []
    first_paragraph = True

    for kind, block in iter_blocks(doc):
        if kind == "paragraph":
            rendered = paragraph_to_markdown(block)
            if rendered is None:
                continue
            if first_paragraph:
                lines.append(f"# {rendered}")
                first_paragraph = False
            else:
                lines.append(rendered)
            lines.append("")
        elif kind == "table":
            lines.extend(table_to_markdown(block))
            lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def main() -> int:
    if len(sys.argv) != 3:
        print("Usage: convert_docx_to_md.py SOURCE.docx OUTPUT.md", file=sys.stderr)
        return 2

    source = Path(sys.argv[1])
    output = Path(sys.argv[2])
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(convert(source), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

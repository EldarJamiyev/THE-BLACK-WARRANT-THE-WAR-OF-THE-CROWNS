#!/usr/bin/env python3
"""Convert DOCX to Markdown while checking that source Word text is retained."""
from __future__ import annotations
import argparse, hashlib, json, re, sys, zipfile
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS = {"w": W}
TEXT_TAGS = {f"{{{W}}}t", f"{{{W}}}delText", f"{{{W}}}instrText"}
TOKEN = re.compile(r"[^\W_]+(?:['’][^\W_]+)?", re.UNICODE)
def q(name): return f"{{{W}}}{name}"
def text_of(node):
    out = []
    for el in node.iter():
        if el.tag in TEXT_TAGS: out.append(el.text or "")
        elif el.tag == q("tab"): out.append("\t")
        elif el.tag in (q("br"), q("cr")): out.append("\n")
    return "".join(out)
def render_paragraph(p):
    value = text_of(p)
    if not value.strip(): return ""
    style = p.find("./w:pPr/w:pStyle", NS)
    name = style.get(q("val"), "") if style is not None else ""
    if name.lower().startswith("title"): return "# " + value.strip()
    if name.lower().startswith("subtitle"): return "## " + value.strip()
    heading = re.search(r"heading\s*([1-6])", name, re.I)
    if heading: return "#" * int(heading.group(1)) + " " + value.strip()
    num = p.find("./w:pPr/w:numPr", NS)
    if num is not None:
        level = num.find("./w:ilvl", NS)
        depth = int(level.get(q("val"), "0")) if level is not None else 0
        return "  " * depth + "- " + value.strip()
    return value.rstrip()
def render_cell(cell):
    values = [text_of(p).strip() for p in cell.findall(".//w:p", NS)]
    return "<br>".join(v for v in values if v).replace("|", r"\|")
def render_table(table):
    rows = []
    for tr in table.findall("./w:tr", NS):
        cells = [render_cell(tc) for tc in tr.findall("./w:tc", NS)]
        if cells: rows.append(cells)
    if not rows: return ""
    width = max(len(r) for r in rows)
    rows = [r + [""] * (width-len(r)) for r in rows]
    lines = ["| " + " | ".join(rows[0]) + " |", "| " + " | ".join(["---"]*width) + " |"]
    lines += ["| " + " | ".join(r) + " |" for r in rows[1:]]
    return "\n".join(lines)
def blocks(parent):
    result = []
    for child in list(parent):
        if child.tag == q("p"):
            value = render_paragraph(child)
            if value: result.append(value)
        elif child.tag == q("tbl"):
            value = render_table(child)
            if value: result.append(value)
    return result
def tokens(value): return Counter(TOKEN.findall(value))
def convert(source, output):
    with zipfile.ZipFile(source) as zf:
        names = set(zf.namelist())
        doc = ET.fromstring(zf.read("word/document.xml"))
        body = doc.find("./w:body", NS)
        if body is None: raise ValueError("DOCX has no document body")
        parts = ["# " + source.stem.replace("_", " "), ""] + blocks(body)
        included = {"word/document.xml"}
        for filename, title in [("word/footnotes.xml","Footnotes"),("word/endnotes.xml","Endnotes"),("word/comments.xml","Comments and annotations")]:
            if filename in names:
                section = blocks(ET.fromstring(zf.read(filename)))
                if section: parts += ["", "## " + title, ""] + section
                included.add(filename)
        for filename in sorted(n for n in names if re.fullmatch(r"word/(header|footer)\d+\.xml", n)):
            section = blocks(ET.fromstring(zf.read(filename)))
            if section:
                label = "Header" if "/header" in filename else "Footer"
                parts += ["", f"## {label}: {filename}", ""] + section
            included.add(filename)
        xml_names = sorted(n for n in names if n.endswith(".xml") and not n.startswith("docProps/"))
        extras = []
        for filename in xml_names:
            if filename in included: continue
            try: root = ET.fromstring(zf.read(filename))
            except ET.ParseError: continue
            value = text_of(root).strip()
            if value: extras.append((filename, value))
        if extras:
            parts += ["", "## Additional embedded document text", ""]
            for filename, value in extras: parts += [f"### {filename}", "", value, ""]
        media = sorted(n for n in names if n.startswith("word/media/") and not n.endswith("/"))
        if media:
            parts += ["", "## Embedded media inventory", ""]
            parts += [f"- {Path(n).name} (original package path: {n})" for n in media]
        source_strings = []
        for filename in xml_names:
            try:
                root = ET.fromstring(zf.read(filename))
                paragraphs = [text_of(p) for p in root.iter(q("p"))]
                source_strings.append("\n".join(paragraphs) if paragraphs else text_of(root))
            except ET.ParseError: pass
        source_text = "\n".join(source_strings)
        markdown = "\n\n".join(parts).rstrip() + "\n"
        missing = tokens(source_text) - tokens(markdown)
        if missing: raise RuntimeError("Text-preservation check failed: " + repr(dict(missing.most_common(30))))
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(markdown, encoding="utf-8", newline="\n")
        counts = tokens(source_text)
        return {"source":str(source),"output":str(output),"source_sha256":hashlib.sha256(source.read_bytes()).hexdigest(),"source_bytes":source.stat().st_size,"markdown_bytes":output.stat().st_size,"source_word_tokens":sum(counts.values()),"markdown_word_tokens":sum(tokens(markdown).values()),"unique_source_tokens":len(counts),"text_preservation":"PASS","embedded_media_count":len(media)}
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    report = convert(args.input, args.output)
    encoded = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(encoded, encoding="utf-8")
    print(encoded, end="")
if __name__ == "__main__":
    try: main()
    except Exception as exc:
        print("DOCX conversion failed: " + str(exc), file=sys.stderr)
        raise

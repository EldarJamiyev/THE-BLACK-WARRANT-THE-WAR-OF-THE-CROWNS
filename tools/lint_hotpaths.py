"""
tools/lint_hotpaths.py — Deterministic Godot 4 GDScript Hot-Path Allocation & Basis Hygiene Linter.

Scans all .gd scripts under black_warrant_godot/ (excluding addons/ and tests/) and flags:
  1. Heap allocations / tree lookups / dynamic loads inside _process() or _physics_process():
     .new(), .instantiate(), get_node(), get_node_or_null(), load(), ResourceLoader.load(), add_child()
  2. Un-orthonormalized Basis.slerp() calls (risk of scaling shear / determinant drift).

Exits 0 if zero violations; exits 1 with exact file:line JSON + summary table if any violations exist.
"""
import os
import re
import sys
import json

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "black_warrant_godot"))
EXCLUDE_DIRS = {"addons", "tests", ".godot"}

HOT_FUNC_RE = re.compile(r"^func\s+(_process|_physics_process)\s*\(")
ANY_FUNC_RE = re.compile(r"^(?:static\s+)?func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(")
CALL_RE = re.compile(r"\b([A-Za-z_][A-Za-z0-9_]*)\s*\(")

HOT_PATTERNS = [
    ("HOT_ALLOC_NEW", re.compile(r"\.new\s*\(")),
    ("HOT_INSTANTIATE", re.compile(r"\.instantiate\s*\(")),
    ("HOT_GET_NODE", re.compile(r"\bget_node(_or_null)?\s*\(")),
    ("HOT_LOAD", re.compile(r"\b(ResourceLoader\.)?load\s*\(")),
    ("HOT_ADD_CHILD", re.compile(r"\badd_child\s*\(")),
]

SLERP_RE = re.compile(r"\bbasis\.slerp\s*\(")


def strip_comment(line: str) -> str:
    in_str = False
    quote_ch = ""
    for i, ch in enumerate(line):
        if in_str:
            if ch == quote_ch and (i == 0 or line[i - 1] != "\\"):
                in_str = False
        else:
            if ch in ('"', "'"):
                in_str = True
                quote_ch = ch
            elif ch == "#":
                return line[:i]
    return line


def lint_file(filepath: str, rel_path: str) -> list:
    violations = []
    with open(filepath, "r", encoding="utf-8", errors="replace") as f:
        lines = f.readlines()

    # Pass 1: map every function's line body and collect 1-hop helper calls from _process/_physics_process
    funcs = {}
    cur_fn = None
    for idx, raw in enumerate(lines, start=1):
        code = strip_comment(raw).rstrip("\r\n")
        stripped = code.strip()
        if not stripped:
            continue
        is_top_level = not raw.startswith((" ", "\t"))
        if is_top_level:
            m_fn = ANY_FUNC_RE.match(stripped)
            if m_fn:
                cur_fn = m_fn.group(1)
                funcs[cur_fn] = []
                continue
            elif stripped.startswith(("class ", "signal ", "var ", "const ", "enum ")):
                cur_fn = None
        if cur_fn is not None:
            funcs[cur_fn].append((idx, code, stripped))

    hot_funcs = set()
    for root_fn in ("_process", "_physics_process"):
        if root_fn in funcs:
            hot_funcs.add(root_fn)
            for _, code, _ in funcs[root_fn]:
                for m_call in CALL_RE.finditer(code):
                    callee = m_call.group(1)
                    if callee in funcs and callee not in ("_ready", "_enter_tree", "_exit_tree"):
                        hot_funcs.add(callee)

    # Pass 2: check direct + 1-hop hot functions for heap allocations/lookups, and all lines for Basis.slerp
    for fn_name, body in funcs.items():
        is_hot = fn_name in hot_funcs
        for idx, code, stripped in body:
            if is_hot:
                for rule, pat in HOT_PATTERNS:
                    if pat.search(code):
                        label = fn_name if fn_name in ("_process", "_physics_process") else f"{fn_name} (called from tick)"
                        violations.append({
                            "file": rel_path,
                            "line": idx,
                            "func": label,
                            "rule": rule,
                            "snippet": stripped[:120],
                        })
            if SLERP_RE.search(code) and "orthonormalized" not in code:
                violations.append({
                    "file": rel_path,
                    "line": idx,
                    "func": fn_name,
                    "rule": "UNORTHONORMALIZED_BASIS_SLERP",
                    "snippet": stripped[:120],
                })
    return violations


def main():
    all_violations = []
    files_scanned = 0
    for dirpath, dirnames, filenames in os.walk(ROOT_DIR):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for fn in sorted(filenames):
            if not fn.endswith(".gd"):
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, os.path.join(ROOT_DIR, "..")).replace("\\", "/")
            files_scanned += 1
            all_violations.extend(lint_file(full, rel))

    by_rule = {}
    for v in all_violations:
        by_rule[v["rule"]] = by_rule.get(v["rule"], 0) + 1

    out = {
        "tool": "lint_hotpaths.py",
        "files_scanned": files_scanned,
        "total_violations": len(all_violations),
        "by_rule": by_rule,
        "violations": all_violations,
    }
    print(json.dumps(out, indent=2))
    sys.exit(0 if len(all_violations) == 0 else 1)


if __name__ == "__main__":
    main()

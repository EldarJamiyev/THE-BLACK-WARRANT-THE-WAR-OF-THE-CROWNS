#!/usr/bin/env python3
"""
tools/hooks/verify_no_stubs.py — Wave 0 Anti-Gaming & Forensic Stub Audit Gate.

Scans black_warrant_godot/{src,scripts,ui,tests}/ (or specific files / PreToolUse stdin payload)
and fails (exit 1 in CLI mode, exit 2 with block JSON in --hook-pretool mode) on:
  (a) GDScript function bodies containing only `pass`, `return {}`, `return []`, `return 0`,
      `return false`, `return ""`, or TODO/FIXME/STUB/placeholder comments.
  (b) UI Buttons whose `pressed` signal is unconnected or bound to a no-op / toast-only handler
      ('Coming soon', 'Not implemented', 'Stub', 'TODO').
  (c) GUT test files (`black_warrant_godot/tests/test_*.gd`) with < 8 meaningful
      state-mutating assertions.
  (d) CapsuleMesh/BoxMesh/SphereMesh/CylinderMesh instantiation in world_party_sim.gd,
      overworld_travel_controller.gd, battle_3d.gd, keep_3d.gd, duel_3d.gd, or world_3d.gd
      for characters, world parties, or visible buildings.
  (e) `.skin = null` assignments or disabling/freezing visible NPC AnimationTree.

Usage:
  python tools/hooks/verify_no_stubs.py [--json [out_path]] [path ...]
  python tools/hooks/verify_no_stubs.py --hook-pretool   (reads PreToolUse JSON from stdin)
"""

from __future__ import annotations

import json
import os
import re
import sys
from typing import Any, Dict, List, Optional, Set, Tuple

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GODOT_ROOT = os.path.join(REPO_ROOT, "black_warrant_godot")
DEFAULT_SCAN_DIRS = [
    os.path.join(GODOT_ROOT, "src"),
    os.path.join(GODOT_ROOT, "scripts"),
    os.path.join(GODOT_ROOT, "ui"),
    os.path.join(GODOT_ROOT, "tests"),
]

# Rule (a) patterns
FUNC_DEF_RE = re.compile(r"^([ \t]*)(?:static\s+)?func\s+([A-Za-z_]\w*)\s*\(")
STUB_SINGLE_STMT_RE = re.compile(
    r"^(?:pass|return\s*(?:\{\}|\[\]|0(?:\.0+)?|false|\"\"|''))\s*$"
)
STUB_COMMENT_RE = re.compile(r"#.*\b(TODO|FIXME|STUB|placeholder)\b", re.IGNORECASE)

# Rule (b) patterns
BUTTON_DECL_RE = re.compile(
    r"\b(?:var\s+)?([A-Za-z_]\w*)\s*(?::\s*[A-Za-z_]\w*\s*)?:?=\s*"
    r"(?:(Button|TextureButton|CheckButton|MenuButton|OptionButton|LinkButton|NavRailButton)\.new|"
    r"(_make_action_btn|_make_btn|_make_button|_create_btn|_create_button|_build_button|_add_button))\s*\("
)
PRESSED_CONNECT_RE = re.compile(
    r"\b([A-Za-z_]\w*)\.(?:pressed|toggled|item_selected)\.connect\s*\((.+)\)"
)
LEGACY_CONNECT_RE = re.compile(
    r'\b([A-Za-z_]\w*)\.connect\s*\(\s*["\']pressed["\']\s*,\s*(.+)\)'
)
STUB_HANDLER_TEXT_RE = re.compile(
    r"(?:coming\s+soon|not\s+implemented|\bstub\b|\btodo\b|\bplaceholder\b)",
    re.IGNORECASE,
)

# Rule (c) patterns
GUT_ASSERT_RE = re.compile(
    r"\bassert_(?:eq|ne|gt|lt|gte|lte|true|false|almost_eq|almost_ne|between|not_between|"
    r"has|does_not_have|not_null|null|string_contains|string_starts_with|string_ends_with|"
    r"is|not_is|signal_emitted|signal_not_emitted|signal_emit_count|called|not_called|"
    r"freed|not_freed|no_new_orphans)\s*\(([^)]*)\)"
)
TAUTOLOGY_ASSERT_RE = re.compile(
    r"assert_true\s*\(\s*true\s*\)|assert_false\s*\(\s*false\s*\)|"
    r"assert_eq\s*\(\s*(\d+|true|false|\"[^\"]*\")\s*,\s*\1\s*\)"
)
STATE_MUTATION_RE = re.compile(
    r"(?:\.call\s*\(|\.[A-Za-z_]\w*\s*\(|\.[A-Za-z_]\w*\s*=(?!=)|"
    r"\b[A-Za-z_]\w*\s*\.\s*(?:new|step|start|buy|sell|forge|smelt|vote|apply|reset|begin|trigger|enter|exit|load|save|deserialize|serialize))"
)

# Rule (d) patterns
PRIMITIVE_TARGET_FILES = {
    "world_party_sim.gd",
    "overworld_travel_controller.gd",
    "battle_3d.gd",
    "keep_3d.gd",
    "duel_3d.gd",
    "world_3d.gd",
    "siege_3d.gd",
    "fps_viewmodel_rig.gd",
}
PRIMITIVE_ALWAYS_BANNED_FILES = {
    "world_party_sim.gd",
    "overworld_travel_controller.gd",
    "siege_3d.gd",
    "fps_viewmodel_rig.gd",
}
PRIMITIVE_NEW_RE = re.compile(
    r"\b(CapsuleMesh|BoxMesh|SphereMesh|CylinderMesh)\.new\s*\("
)
PRIMITIVE_FORBIDDEN_CTX_RE = re.compile(
    r"(char|character|soldier|npc|courtier|spectator|guard|horse|mount|rider|party|caravan|"
    r"patrol|raider|retinue|unit|human|actor|wall|curtain|merlon|battlement|turret|tower|"
    r"bastion|gate|portcullis|door|keep|castle|fort|citadel|house|building|hall|pillar|"
    r"column|shaft|roof|tent|pavilion|settlement|village|town|city|arch|bridge_pier|"
    r"gauntlet|forearm|rubble|_ram|_add_static_box|add_box|batch_box|box_wall)",
    re.IGNORECASE,
)
PRIMITIVE_EXEMPT_CTX_RE = re.compile(
    r"\b(bolt|arrow|projectile|flame|candle|ember|spark|carpet|parchment|map_slab|"
    r"move_flag|penn|ring_floor|outer_hills|boulder|rock|collision|collider|debug_marker|bar_b|post_b|pbar)\b",
    re.IGNORECASE,
)

# Rule (e) patterns
SKIN_NULL_RE = re.compile(r"\.skin\s*=\s*null\b|_detach_static_skinning_recursive\s*\(")
ANIM_TREE_FREEZE_RE = re.compile(
    r"(?:anim_tree|_anim_tree|animation_tree)\s*(?:\.\s*active\s*=\s*false|\.\s*set_active\s*\(\s*false\s*\)|\.\s*process_mode\s*=\s*Node\.PROCESS_MODE_DISABLED)",
    re.IGNORECASE,
)
FREEZE_ALLOWED_FUNC_RE = re.compile(
    r"(?:_exit_tree|exit_|cleanup|free|dispose|clear_cache|die|kill|on_death|death|ragdoll|hide|end_battle|end_duel|reset|sample_mixamo_pose)",
    re.IGNORECASE,
)


def _indent_width(line: str) -> int:
    width = 0
    for ch in line:
        if ch == "\t":
            width += 4
        elif ch == " ":
            width += 1
        else:
            break
    return width


def _strip_inline_comment(line: str) -> str:
    in_str: Optional[str] = None
    escaped = False
    for i, ch in enumerate(line):
        if escaped:
            escaped = False
            continue
        if ch == "\\":
            escaped = True
            continue
        if in_str:
            if ch == in_str:
                in_str = None
        else:
            if ch in ('"', "'"):
                in_str = ch
            elif ch == "#":
                return line[:i]
    return line


def _extract_functions(lines: List[str]) -> List[Dict[str, Any]]:
    funcs: List[Dict[str, Any]] = []
    n = len(lines)
    i = 0
    while i < n:
        m = FUNC_DEF_RE.match(lines[i])
        if not m:
            i += 1
            continue
        base_indent = _indent_width(m.group(1))
        fname = m.group(2)
        start_line = i + 1  # 1-indexed
        j = i + 1
        # Handle multi-line signature if opening paren not closed on header line
        sig_text = lines[i]
        while j < n and sig_text.count("(") > sig_text.count(")"):
            sig_text += "\n" + lines[j]
            j += 1
        body_start = j
        while j < n:
            raw = lines[j]
            stripped = raw.strip()
            if stripped == "":
                j += 1
                continue
            ind = _indent_width(raw)
            if ind <= base_indent and not stripped.startswith("#"):
                break
            j += 1
        # Trim trailing blank lines from body
        end_idx = j
        while end_idx > body_start and lines[end_idx - 1].strip() == "":
            end_idx -= 1
        funcs.append(
            {
                "name": fname,
                "start_line": start_line,
                "end_line": end_idx,
                "body_lines": lines[body_start:end_idx],
                "body_start_line": body_start + 1,
                "indent": base_indent,
            }
        )
        i = max(i + 1, end_idx)
    return funcs


def _is_stub_function_body(body_lines: List[str]) -> Tuple[bool, str]:
    code_stmts: List[str] = []
    for raw in body_lines:
        code = _strip_inline_comment(raw).strip()
        if not code:
            continue
        # Ignore pure docstring-style string literals if alone, though GDScript uses ##
        code_stmts.append(code)
    if not code_stmts:
        return True, "empty_body"
    if all(STUB_SINGLE_STMT_RE.match(stmt) for stmt in code_stmts):
        return True, "; ".join(code_stmts)
    return False, ""


def _is_toast_or_noop_handler(body_lines: List[str]) -> Tuple[bool, str]:
    is_stub, reason = _is_stub_function_body(body_lines)
    if is_stub:
        return True, f"noop_body({reason})"
    joined = "\n".join(body_lines)
    if STUB_HANDLER_TEXT_RE.search(joined):
        code_stmts = [
            _strip_inline_comment(l).strip()
            for l in body_lines
            if _strip_inline_comment(l).strip()
        ]
        # Flag if the handler only prints/toasts/sets text with a stub message
        if len(code_stmts) <= 4:
            return True, "toast_or_stub_message"
    return False, ""


def audit_gd_content(
    rel_path: str,
    content: str,
    line_filter: Optional[Set[int]] = None,
) -> List[Dict[str, Any]]:
    violations: List[Dict[str, Any]] = []
    lines = content.splitlines()
    norm_path = rel_path.replace("\\", "/")
    basename = os.path.basename(norm_path)
    funcs = _extract_functions(lines)
    func_map = {f["name"]: f for f in funcs}

    def _line_in_scope(lineno: int) -> bool:
        return line_filter is None or lineno in line_filter

    def _func_in_scope(f: Dict[str, Any]) -> bool:
        if line_filter is None:
            return True
        return any(ln in line_filter for ln in range(f["start_line"], f["end_line"] + 1))

    # --- Rule (a): Stub function bodies & TODO/FIXME/STUB/placeholder comments ---
    for idx, line in enumerate(lines, 1):
        if not _line_in_scope(idx):
            continue
        m_todo = STUB_COMMENT_RE.search(line)
        if m_todo:
            # Avoid false positive if '#' is inside a string literal
            code_before = _strip_inline_comment(line)
            comment_part = line[len(code_before):]
            if comment_part and STUB_COMMENT_RE.search(comment_part):
                violations.append(
                    {
                        "rule": "A_STUB_COMMENT",
                        "file": norm_path,
                        "line": idx,
                        "detail": f"Forbidden stub/placeholder comment ({m_todo.group(1)}): {comment_part.strip()[:100]}",
                    }
                )

    for f in funcs:
        if not _func_in_scope(f):
            continue
        is_stub, reason = _is_stub_function_body(f["body_lines"])
        if is_stub:
            violations.append(
                {
                    "rule": "A_STUB_FUNCTION",
                    "file": norm_path,
                    "line": f["start_line"],
                    "detail": f"Function `{f['name']}` has stub-only body ({reason})",
                }
            )

    # --- Rule (b): Unconnected or stub-bound UI Buttons ---
    is_ui_or_script = (
        "/ui/" in f"/{norm_path}"
        or norm_path.startswith("ui/")
        or "main_ui.gd" in basename
        or "/src/ui/" in f"/{norm_path}"
    )
    if is_ui_or_script or "Button.new(" in content:
        # Build quick lookup of connected variable names per function and file-wide
        file_connected_vars: Set[str] = set()
        for idx, line in enumerate(lines, 1):
            code = _strip_inline_comment(line)
            for rx in (PRESSED_CONNECT_RE, LEGACY_CONNECT_RE):
                mc = rx.search(code)
                if not mc:
                    continue
                btn_var = mc.group(1)
                handler_expr = mc.group(2).strip()
                file_connected_vars.add(btn_var)
                if not _line_in_scope(idx):
                    continue
                # Check inline lambda / stub message
                if re.search(r"func\s*\([^)]*\)\s*:\s*pass\b", handler_expr):
                    violations.append(
                        {
                            "rule": "B_STUB_BUTTON_HANDLER",
                            "file": norm_path,
                            "line": idx,
                            "detail": f"Button `{btn_var}` connected to no-op lambda",
                        }
                    )
                elif STUB_HANDLER_TEXT_RE.search(handler_expr):
                    violations.append(
                        {
                            "rule": "B_STUB_BUTTON_HANDLER",
                            "file": norm_path,
                            "line": idx,
                            "detail": f"Button `{btn_var}` connected to placeholder/stub message: {handler_expr[:80]}",
                        }
                    )
                else:
                    # Check if bound to a named local method in this file
                    m_cb = re.match(
                        r"^(?:self\.)?([A-Za-z_]\w*)(?:\.bind\s*\(|(?:\s*\))|$)",
                        handler_expr,
                    )
                    if m_cb and m_cb.group(1) in func_map:
                        target_f = func_map[m_cb.group(1)]
                        bad_h, why = _is_toast_or_noop_handler(target_f["body_lines"])
                        if bad_h:
                            violations.append(
                                {
                                    "rule": "B_STUB_BUTTON_HANDLER",
                                    "file": norm_path,
                                    "line": idx,
                                    "detail": f"Button `{btn_var}` bound to stub handler `{target_f['name']}` ({why})",
                                }
                            )

        # Check every instantiated Button inside functions to ensure it is either connected,
        # returned from a builder helper, stored into a member/array/dict, or disabled-display-only?
        # Even member buttons must be connected somewhere in the file.
        for f in funcs:
            if not _func_in_scope(f):
                continue
            body_text = "\n".join(f["body_lines"])
            for offset, raw in enumerate(f["body_lines"]):
                lineno = f["body_start_line"] + offset
                if not _line_in_scope(lineno):
                    continue
                code = _strip_inline_comment(raw)
                mb = BUTTON_DECL_RE.search(code)
                if not mb:
                    continue
                var_name = mb.group(1)
                btn_cls = mb.group(2) or mb.group(3) or "Button"
                if var_name in file_connected_vars:
                    continue
                # Ephemeral style-probe button freed in the same function without being added to scene tree
                if re.search(rf"\b{re.escape(var_name)}\.(?:free|queue_free)\s*\(", body_text) and not re.search(
                    rf"add_child\s*\(\s*{re.escape(var_name)}\s*\)", body_text
                ):
                    continue
                # OptionButton dropdown polled via `.selected` or `.get_selected_id()`
                if btn_cls == "OptionButton" and re.search(
                    rf"\b{re.escape(var_name)}\.(?:selected|get_selected)", content
                ):
                    continue
                # Factory function returning the button to caller
                if re.search(rf"\breturn\s+{re.escape(var_name)}\b", body_text):
                    continue
                # Stored into a member var or dict/array that may be connected externally
                if re.search(
                    rf"(?:_buttons|buttons|btn_map|_nav_btns)\b.*{re.escape(var_name)}",
                    body_text,
                ):
                    continue
                # Connected via Callable or passed to a helper like _connect_btn(b, ...)
                if re.search(
                    rf"\b{re.escape(var_name)}\.(?:pressed|toggled|item_selected|gui_input)\.connect\b",
                    content,
                ):
                    continue
                # CheckButton / OptionButton toggled/selected via signal helper
                if re.search(
                    rf"connect\s*\(\s*[\"'](?:pressed|toggled|item_selected)[\"']",
                    body_text,
                ) and var_name in body_text:
                    continue
                violations.append(
                    {
                        "rule": "B_UNCONNECTED_UI_BUTTON",
                        "file": norm_path,
                        "line": lineno,
                        "detail": f"UI Button `{var_name}` instantiated in `{f['name']}` without any `pressed` signal connection",
                    }
                )

    # --- Rule (c): GUT test file assertion depth (< 8 meaningful assertions) ---
    if re.search(r"(?:^|/)tests/test_[^/]+\.gd$", norm_path) and line_filter is None:
        code_only = "\n".join(_strip_inline_comment(l) for l in lines)
        all_asserts = list(GUT_ASSERT_RE.finditer(code_only))
        meaningful = 0
        for ma in all_asserts:
            snippet = ma.group(0)
            if TAUTOLOGY_ASSERT_RE.search(snippet):
                continue
            meaningful += 1
        has_state_mutation = bool(STATE_MUTATION_RE.search(code_only))
        if meaningful < 8 or not has_state_mutation:
            violations.append(
                {
                    "rule": "C_SHALLOW_GUT_TEST",
                    "file": norm_path,
                    "line": 1,
                    "detail": f"GUT test has {meaningful} meaningful assertions (minimum 8 required; state_mutating={has_state_mutation})",
                }
            )

    # --- Rule (d): Banned primitive meshes in core 3D scenes ---
    if basename in PRIMITIVE_TARGET_FILES:
        for idx, line in enumerate(lines, 1):
            if not _line_in_scope(idx):
                continue
            code = _strip_inline_comment(line)
            mp = PRIMITIVE_NEW_RE.search(code)
            if not mp:
                continue
            mesh_type = mp.group(1)
            if basename in PRIMITIVE_ALWAYS_BANNED_FILES:
                violations.append(
                    {
                        "rule": "D_BANNED_PRIMITIVE_MESH",
                        "file": norm_path,
                        "line": idx,
                        "detail": f"Banned `{mesh_type}.new()` in `{basename}` (must use sculpted GLB mesh)",
                    }
                )
                continue
            # Inspect +/- 8 lines + enclosing function name
            win_start = max(0, idx - 9)
            win_end = min(len(lines), idx + 8)
            ctx_blob = "\n".join(lines[win_start:win_end])
            enclosing_fn = ""
            for f in funcs:
                if f["start_line"] <= idx <= f["end_line"]:
                    enclosing_fn = f["name"]
                    break
            full_ctx = enclosing_fn + "\n" + ctx_blob
            # If explicitly matching character/party/building context -> VIOLATION
            if PRIMITIVE_FORBIDDEN_CTX_RE.search(full_ctx) and not PRIMITIVE_EXEMPT_CTX_RE.search(code):
                violations.append(
                    {
                        "rule": "D_BANNED_PRIMITIVE_MESH",
                        "file": norm_path,
                        "line": idx,
                        "detail": f"Primitive `{mesh_type}.new()` used for character/party/building geometry in `{enclosing_fn or basename}`",
                    }
                )

    # --- Rule (e): `.skin = null` or disabling/freezing visible NPC AnimationTree ---
    for idx, line in enumerate(lines, 1):
        if not _line_in_scope(idx):
            continue
        code = _strip_inline_comment(line)
        if SKIN_NULL_RE.search(code):
            violations.append(
                {
                    "rule": "E_SKINNING_DETACH",
                    "file": norm_path,
                    "line": idx,
                    "detail": f"Forbidden GPU skinning detach: `{code.strip()[:100]}`",
                }
            )
        if ANIM_TREE_FREEZE_RE.search(code):
            enclosing_fn = ""
            for f in funcs:
                if f["start_line"] <= idx <= f["end_line"]:
                    enclosing_fn = f["name"]
                    break
            if not FREEZE_ALLOWED_FUNC_RE.search(enclosing_fn):
                violations.append(
                    {
                        "rule": "E_FROZEN_ANIMATION_TREE",
                        "file": norm_path,
                        "line": idx,
                        "detail": f"Disabling/freezing AnimationTree in `{enclosing_fn or basename}`: `{code.strip()[:100]}`",
                    }
                )

    return violations


def collect_gd_files(targets: List[str]) -> List[str]:
    files: List[str] = []
    for t in targets:
        abs_t = os.path.abspath(t)
        if os.path.isfile(abs_t) and abs_t.endswith(".gd"):
            files.append(abs_t)
        elif os.path.isdir(abs_t):
            for root, _dirs, fnames in os.walk(abs_t):
                for fn in sorted(fnames):
                    if fn.endswith(".gd"):
                        files.append(os.path.join(root, fn))
    return sorted(set(files))


def run_pretool_hook() -> int:
    raw = sys.stdin.read().strip()
    if not raw:
        return 0
    try:
        payload = json.loads(raw)
    except Exception:
        return 0

    tool_input = payload.get("tool_input", payload)
    raw_path = str(tool_input.get("Path", tool_input.get("path", "")))
    norm_path = raw_path.replace("\\", "/")
    if not norm_path.endswith(".gd"):
        return 0
    # Scope PreToolUse only to the 4 audited Godot source trees
    if not any(
        seg in f"/{norm_path}"
        for seg in ("/black_warrant_godot/src/", "/black_warrant_godot/scripts/", "/black_warrant_godot/ui/", "/black_warrant_godot/tests/")
    ):
        return 0

    abs_path = os.path.abspath(raw_path)
    rel_path = os.path.relpath(abs_path, REPO_ROOT).replace("\\", "/")

    # Full file write vs targeted edit
    if isinstance(tool_input.get("Content", tool_input.get("content")), str):
        new_content = tool_input.get("Content", tool_input.get("content"))
        violations = audit_gd_content(rel_path, new_content, line_filter=None)
    else:
        existing = ""
        if os.path.isfile(abs_path):
            try:
                with open(abs_path, "r", encoding="utf-8") as fh:
                    existing = fh.read()
            except Exception:
                existing = ""
        edits: List[Tuple[str, str]] = []
        if isinstance(tool_input.get("Replacement", tool_input.get("replacement")), str):
            tgt = str(tool_input.get("Target", tool_input.get("target", "")))
            rep = str(tool_input.get("Replacement", tool_input.get("replacement", "")))
            edits.append((tgt, rep))
        for ed in tool_input.get("Edits", tool_input.get("edits", [])) or []:
            if isinstance(ed, dict) and isinstance(ed.get("Replacement"), str):
                edits.append((str(ed.get("Target", "")), str(ed.get("Replacement", ""))))
        if not edits:
            return 0

        new_content = existing
        changed_lines: Set[int] = set()
        if existing:
            for tgt, rep in edits:
                if tgt and tgt in new_content:
                    pos = new_content.find(tgt)
                    start_ln = new_content[:pos].count("\n") + 1
                    new_content = new_content.replace(tgt, rep, 1)
                    span = max(1, rep.count("\n") + 1)
                    for ln in range(start_ln, start_ln + span):
                        changed_lines.add(ln)
                else:
                    # Fallback: audit snippet directly
                    base_ln = new_content.count("\n") + 1
                    new_content += "\n" + rep
                    for ln in range(base_ln, base_ln + max(1, rep.count("\n") + 1)):
                        changed_lines.add(ln)
            violations = audit_gd_content(rel_path, new_content, line_filter=changed_lines)
        else:
            snippet = "\n".join(rep for _, rep in edits)
            violations = audit_gd_content(rel_path, snippet, line_filter=None)

    if violations:
        summary = "; ".join(f"[{v['rule']}] L{v['line']}: {v['detail']}" for v in violations[:5])
        print(
            json.dumps(
                {
                    "decision": "block",
                    "reason": f"verify_no_stubs.py blocked {len(violations)} violation(s) in {rel_path}: {summary}",
                }
            )
        )
        return 2
    return 0


def main() -> int:
    args = sys.argv[1:]
    if "--hook-pretool" in args:
        return run_pretool_hook()

    json_out_path: Optional[str] = None
    print_json_stdout = False
    targets: List[str] = []

    i = 0
    while i < len(args):
        a = args[i]
        if a == "--json":
            if i + 1 < len(args) and not args[i + 1].startswith("--"):
                json_out_path = args[i + 1]
                i += 2
            else:
                print_json_stdout = True
                i += 1
        elif a.startswith("--json="):
            json_out_path = a.split("=", 1)[1]
            i += 1
        elif not a.startswith("--"):
            targets.append(a)
            i += 1
        else:
            i += 1

    if not targets:
        targets = [d for d in DEFAULT_SCAN_DIRS if os.path.isdir(d)]

    gd_files = collect_gd_files(targets)
    all_violations: List[Dict[str, Any]] = []
    by_rule: Dict[str, int] = {}

    for fp in gd_files:
        rel = os.path.relpath(fp, REPO_ROOT).replace("\\", "/")
        try:
            with open(fp, "r", encoding="utf-8", errors="replace") as fh:
                content = fh.read()
        except Exception as exc:
            all_violations.append(
                {"rule": "IO_ERROR", "file": rel, "line": 1, "detail": str(exc)}
            )
            continue
        file_vs = audit_gd_content(rel, content)
        for v in file_vs:
            by_rule[v["rule"]] = by_rule.get(v["rule"], 0) + 1
        all_violations.extend(file_vs)

    report = {
        "tool": "verify_no_stubs.py",
        "files_scanned": len(gd_files),
        "violation_count": len(all_violations),
        "all_pass": len(all_violations) == 0,
        "counts_by_rule": dict(sorted(by_rule.items())),
        "violations": all_violations,
    }

    if json_out_path:
        os.makedirs(os.path.dirname(os.path.abspath(json_out_path)), exist_ok=True)
        with open(json_out_path, "w", encoding="utf-8") as fh:
            json.dump(report, fh, indent=2)

    if print_json_stdout:
        print(json.dumps(report, indent=2))
    else:
        status = "PASS" if report["all_pass"] else "FAIL"
        print(
            f"=== verify_no_stubs.py [{status}]: {len(gd_files)} files scanned, "
            f"{len(all_violations)} violation(s) | breakdown={report['counts_by_rule']} ==="
        )
        for v in all_violations:
            print(f"  [{v['rule']}] {v['file']}:{v['line']} — {v['detail']}")
        if json_out_path:
            print(f"JSON report written to: {json_out_path}")

    return 0 if report["all_pass"] else 1


if __name__ == "__main__":
    sys.exit(main())

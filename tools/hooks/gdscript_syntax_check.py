#!/usr/bin/env python3
"""
tools/hooks/gdscript_syntax_check.py — PostToolUse Fast GDScript 2.0 Parse Gate.
Runs `godot --headless --check-only --script <file>` on modified .gd files under black_warrant_godot/.
"""
import json
import os
import subprocess
import sys

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GODOT_PROJECT = os.path.join(REPO_ROOT, "black_warrant_godot")

GODOT_CANDIDATES = [
    r"C:\Users\eldar\Downloads\Godot_v4.8\Godot_v4.8-stable_win64_console.exe",
    os.path.expandvars(r"%USERPROFILE%\Downloads\Godot_v4.8\Godot_v4.8-stable_win64_console.exe"),
    "godot",
]


def find_godot():
    for c in GODOT_CANDIDATES:
        if os.path.isfile(c):
            return c
    return None


def main():
    raw = sys.stdin.read().strip()
    if not raw:
        sys.exit(0)
    try:
        payload = json.loads(raw)
    except Exception:
        sys.exit(0)

    tool_input = payload.get("tool_input", payload)
    path = str(tool_input.get("Path", tool_input.get("path", "")))
    if not path.endswith(".gd"):
        sys.exit(0)

    abs_path = os.path.abspath(path)
    if not abs_path.startswith(os.path.abspath(GODOT_PROJECT)):
        sys.exit(0)

    godot_bin = find_godot()
    if not godot_bin:
        sys.exit(0)

    rel_res = "res://" + os.path.relpath(abs_path, GODOT_PROJECT).replace("\\", "/")
    proc = subprocess.run(
        [godot_bin, "--headless", "--path", GODOT_PROJECT, "--check-only", "--script", rel_res],
        capture_output=True,
        text=True,
        timeout=25,
    )
    if proc.returncode != 0:
        err = (proc.stderr or proc.stdout or "GDScript syntax check failed").strip()
        print(json.dumps({"decision": "continue", "reason": f"GDScript syntax check failed for {rel_res}:\n{err[:1200]}"}))
        sys.exit(2)
    sys.exit(0)


if __name__ == "__main__":
    main()

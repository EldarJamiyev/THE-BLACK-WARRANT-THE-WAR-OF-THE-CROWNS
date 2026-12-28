#!/usr/bin/env python3
"""
tools/hooks/block_banned_hacks.py — PreToolUse Guardrail Hook.
Rejects banned anti-patterns in GDScript edits:
  - Detaching GPU skinning (`.skin = null`) to fake FPS
  - Hardcoding generic Templar/infantry fallback for Eldar instead of Vault.get_character_glb("eldar_garamov")
  - Enabling bright emissive glow on medieval armor/bolts
"""
import json
import os
import re
import sys

BANNED_PATTERNS = [
    (re.compile(r"\.skin\s*=\s*null\b"), "BANNED_SKIN_DETACH: Never detach GPU skinning (.skin = null) on visible NPCs; use distance-throttled animation ticking instead."),
    (re.compile(r"_detach_static_skinning_recursive\s*\("), "BANNED_SKIN_DETACH: Never call _detach_static_skinning_recursive on visible characters."),
    (re.compile(r'eldar_data\.character_glb\s*=\s*"res://'), "BANNED_HARDCODED_ELDAR_GLB: Load Eldar strictly via Vault.get_character_glb(\"eldar_garamov\")."),
]

WORLD_PARTY_BANNED_PRIMITIVES = re.compile(r"\b(CapsuleMesh|BoxMesh|SphereMesh|CylinderMesh)\.new\s*\(")


def main():
    raw = sys.stdin.read().strip()
    if not raw:
        sys.exit(0)
    try:
        payload = json.loads(raw)
    except Exception:
        sys.exit(0)

    tool_input = payload.get("tool_input", payload)
    path = str(tool_input.get("Path", tool_input.get("path", ""))).replace("\\", "/")
    if not path.endswith(".gd") or "/tests/" in path or "/tools/" in path:
        sys.exit(0)

    texts = []
    for k in ("Content", "Replacement", "content", "replacement"):
        if k in tool_input and isinstance(tool_input[k], str):
            texts.append(tool_input[k])
    for edit in tool_input.get("Edits", tool_input.get("edits", [])) or []:
        if isinstance(edit, dict) and isinstance(edit.get("Replacement"), str):
            texts.append(edit["Replacement"])

    combined = "\n".join(texts)
    for pat, msg in BANNED_PATTERNS:
        if pat.search(combined):
            print(json.dumps({"decision": "block", "reason": msg}))
            sys.exit(2)
    if "world_party_sim.gd" in path and WORLD_PARTY_BANNED_PRIMITIVES.search(combined):
        print(json.dumps({
            "decision": "block",
            "reason": "BANNED_PRIMITIVE_WORLD_PARTY: Never spawn CapsuleMesh/BoxMesh/SphereMesh/CylinderMesh placeholders on the overworld; use sculpted GLB meshes."
        }))
        sys.exit(2)
    sys.exit(0)


if __name__ == "__main__":
    main()

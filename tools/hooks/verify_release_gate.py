#!/usr/bin/env python3
"""
tools/hooks/verify_release_gate.py — Stop Hook Verification Gate.
Ensures zero pedestal regressions, zero hotpath allocations, and passing multi-state headless
kinematic/state invariants before declaring Milestone work complete.
"""
import json
import os
import subprocess
import sys

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GODOT_PROJECT = os.path.join(REPO_ROOT, "black_warrant_godot")
GODOT_BIN = r"C:\Users\eldar\Downloads\Godot_v4.8\Godot_v4.8-stable_win64_console.exe"


def run_step(cmd, cwd=REPO_ROOT, timeout=60):
    proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    return proc.returncode, (proc.stdout or "") + "\n" + (proc.stderr or "")


def main():
    failures = []

    rc, out = run_step([sys.executable, "tools/verify_mesh_and_rig_audit.py"], timeout=120)
    if rc != 0:
        failures.append(f"verify_mesh_and_rig_audit.py failed:\n{out[-800:]}")

    rc, out = run_step([sys.executable, "tools/hooks/verify_no_stubs.py"])
    if rc != 0:
        failures.append(f"verify_no_stubs.py failed:\n{out[-800:]}")

    rc, out = run_step([sys.executable, "tools/lint_hotpaths.py"])
    if rc != 0:
        failures.append(f"lint_hotpaths.py failed:\n{out[-800:]}")

    suite_script = os.path.join(GODOT_PROJECT, "tools", "tests", "kinematic_and_state_suite.gd")
    if os.path.isfile(GODOT_BIN) and os.path.isfile(suite_script):
        rc, out = run_step(
            [GODOT_BIN, "--headless", "--path", GODOT_PROJECT, "-s", "res://tools/tests/kinematic_and_state_suite.gd"],
            timeout=90,
        )
        if rc != 0:
            failures.append(f"kinematic_and_state_suite.gd failed:\n{out[-1000:]}")

    if failures:
        print(json.dumps({"decision": "continue", "reason": "\n---\n".join(failures)}))
        sys.exit(2)
    sys.exit(0)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
tools/profile_vulkan_framegraph.py — Live Vulkan Forward+ Benchmark & Power-Plan Profiler.

Runs Godot's `--benchmark-vulkan` on the active hardware, records the active Windows power plan
(`powercfg /getactivescheme`), enriches each scene with structured FPS/p95/DC/VRAM targets,
and writes JSON output if requested.

Usage:
  python tools/profile_vulkan_framegraph.py [--json <out_path>]
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from typing import Optional

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GODOT_PROJECT = os.path.join(REPO_ROOT, "black_warrant_godot")
GODOT_BIN = r"C:\Users\eldar\Downloads\Godot_v4.8\Godot_v4.8-stable_win64_console.exe"


def get_windows_power_plan() -> str:
    try:
        proc = subprocess.run(["powercfg", "/getactivescheme"], capture_output=True, text=True, timeout=10)
        return (proc.stdout or "").strip()
    except Exception as exc:
        return f"unknown ({exc})"


def run_benchmark() -> dict:
    cmd = [GODOT_BIN, "--path", GODOT_PROJECT, "--", "--benchmark-vulkan"]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    out = (proc.stdout or "") + "\n" + (proc.stderr or "")
    marker_b = "BENCHMARK_JSON_BEGIN"
    marker_e = "BENCHMARK_JSON_END"
    bi = out.find(marker_b)
    ei = out.find(marker_e)
    if bi < 0 or ei <= bi:
        raise RuntimeError(f"Benchmark JSON markers missing (rc={proc.returncode}):\n{out[-1200:]}")
    raw = out[bi + len(marker_b) : ei].strip()
    return json.loads(raw)


def main() -> int:
    json_out: Optional[str] = None
    for i, a in enumerate(sys.argv[1:]):
        if a == "--json" and i + 2 < len(sys.argv):
            json_out = sys.argv[i + 2]

    power_plan = get_windows_power_plan()
    data = run_benchmark()
    scenes = data.get("scenes", [])
    max_vram = max((float(s.get("vram_mb", 0.0)) for s in scenes), default=0.0)
    max_dc = max((int(s.get("draw_calls", 0)) for s in scenes), default=0)

    report = {
        "tool": "profile_vulkan_framegraph.py",
        "power_plan": power_plan,
        "orphans": int(data.get("orphans", -1)),
        "peak_vram_mb": round(max_vram, 1),
        "peak_draw_calls": max_dc,
        "scenes": scenes,
    }
    if json_out:
        os.makedirs(os.path.dirname(os.path.abspath(json_out)), exist_ok=True)
        with open(json_out, "w", encoding="utf-8") as fh:
            json.dump(report, fh, indent=2)

    print(f"=== Vulkan Framegraph Report | {power_plan} | peak_vram={max_vram:.1f} MB | peak_dc={max_dc} | orphans={report['orphans']} ===")
    for s in scenes:
        print(
            f"  {s['scene']:22s} | {s['avg_fps']:5.1f} FPS | p95={s['p95_ms']:5.2f} ms "
            f"| DC={s['draw_calls']:3d} | VRAM={s['vram_mb']:6.1f} MB"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())

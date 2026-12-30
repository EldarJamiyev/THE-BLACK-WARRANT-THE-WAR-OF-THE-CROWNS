#!/usr/bin/env python3
"""
tools/audit_vram_textures.py — Texture VRAM Budget & Compression Auditor/Fixer.

Scans black_warrant_godot/assets_3d/ and black_warrant_godot/assets/models/ for every
imported texture (.png/.jpg/.jpeg/.webp) and inspects its .import sidecar for:
  - Uncompressed / Lossless mode (compress/mode != 2 VRAM Compressed)
  - Missing mipmaps (mipmaps/generate=false)
  - Oversized dimensions (process/size_limit == 0 or > 2048px, or image W/H > 2048px)

Use `--fix` to update ONLY `.import` sidecars (NEVER mutates canonical .glb or source art!)
to `compress/mode=2`, `mipmaps/generate=true`, `process/size_limit=2048`.

Usage:
  python tools/audit_vram_textures.py [--fix] [--json <out_path>]
"""

from __future__ import annotations

import json
import os
import re
import struct
import sys
from typing import Dict, List, Optional, Tuple

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SCAN_ROOTS = [
    os.path.join(REPO_ROOT, "black_warrant_godot", "assets_3d"),
    os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models"),
]
TEX_EXTS = (".png", ".jpg", ".jpeg", ".webp")
SIZE_LIMIT_HERO = 2048
SIZE_LIMIT_ENV = 1024
SIZE_LIMIT_PROP = 512


def target_size_limit(rel_path: str) -> int:
    rp = rel_path.replace("\\", "/").lower()
    # Small/distant props, weapons, overworld party figurines, settlements -> 512px (4x VRAM win, crisp under FSR)
    if (
        "/assets/models/weapons/" in f"/{rp}"
        or "/assets/models/props/" in f"/{rp}"
        or "/assets_3d/props/" in f"/{rp}"
        or "/assets_3d/parties/" in f"/{rp}"
        or "/assets_3d/settlements/" in f"/{rp}"
        or "/assets_3d/keep/" in f"/{rp}"
        or "/assets_3d/duel/" in f"/{rp}"
    ):
        return SIZE_LIMIT_PROP
    if "/assets_3d/" in f"/{rp}":
        return SIZE_LIMIT_ENV
    return SIZE_LIMIT_HERO


def get_image_size(path: str) -> Tuple[int, int]:
    """Zero-dependency PNG/JPEG dimension reader."""
    ext = os.path.splitext(path)[1].lower()
    try:
        with open(path, "rb") as f:
            head = f.read(64)
            if ext == ".png" and len(head) >= 24 and head[:8] == b"\x89PNG\r\n\x1a\n":
                return struct.unpack(">II", head[16:24])
            if ext in (".jpg", ".jpeg") and head[:2] == b"\xff\xd8":
                f.seek(2)
                while True:
                    b = f.read(1)
                    if not b:
                        break
                    if b != b"\xff":
                        continue
                    m = f.read(1)
                    while m == b"\xff":
                        m = f.read(1)
                    if not m:
                        break
                    marker = m[0]
                    if marker in (0xC0, 0xC1, 0xC2):
                        seg = f.read(7)
                        if len(seg) == 7:
                            h, w = struct.unpack(">HH", seg[3:7])
                            return w, h
                        break
                    if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
                        continue
                    ln_b = f.read(2)
                    if len(ln_b) < 2:
                        break
                    seg_len = struct.unpack(">H", ln_b)[0]
                    f.seek(max(0, seg_len - 2), 1)
    except Exception:
        pass
    return 0, 0


def parse_import_params(txt: str) -> Dict[str, str]:
    params: Dict[str, str] = {}
    in_params = False
    for line in txt.splitlines():
        s = line.strip()
        if s == "[params]":
            in_params = True
            continue
        if s.startswith("[") and s != "[params]":
            in_params = False
            continue
        if in_params and "=" in s:
            k, v = s.split("=", 1)
            params[k.strip()] = v.strip()
    return params


def patch_import_text(txt: str, is_vat_pos: bool, size_limit: int = SIZE_LIMIT_HERO) -> Tuple[str, bool]:
    # VAT position delta textures require lossless + nearest + NO mipmaps for exact vertex reconstruction!
    if is_vat_pos:
        return txt, False
    changed = False
    updates = {
        "compress/mode": "2",
        "mipmaps/generate": "true",
        "process/size_limit": str(size_limit),
    }
    lines = txt.splitlines()
    out_lines: List[str] = []
    in_params = False
    seen = set()
    for line in lines:
        s = line.strip()
        if s == "[params]":
            in_params = True
            out_lines.append(line)
            continue
        if s.startswith("[") and s != "[params]":
            if in_params:
                for uk, uv in updates.items():
                    if uk not in seen:
                        out_lines.append(f"{uk}={uv}")
                        changed = True
            in_params = False
            out_lines.append(line)
            continue
        if in_params and "=" in s:
            k, v = s.split("=", 1)
            ks = k.strip()
            vs = v.strip()
            if ks in updates:
                seen.add(ks)
                if vs != updates[ks]:
                    out_lines.append(f"{ks}={updates[ks]}")
                    changed = True
                    continue
        out_lines.append(line)
    if in_params:
        for uk, uv in updates.items():
            if uk not in seen:
                out_lines.append(f"{uk}={uv}")
                changed = True
    return "\n".join(out_lines) + "\n", changed


def main() -> int:
    do_fix = "--fix" in sys.argv
    json_out: Optional[str] = None
    for i, a in enumerate(sys.argv[1:]):
        if a == "--json" and i + 2 < len(sys.argv):
            json_out = sys.argv[i + 2]

    total = 0
    uncompressed = 0
    no_mipmaps = 0
    oversized = 0
    fixed_files = 0
    est_raw_mb = 0.0
    est_bc7_mb = 0.0
    offenders: List[Dict[str, object]] = []

    for root_dir in SCAN_ROOTS:
        if not os.path.isdir(root_dir):
            continue
        for cur_root, _dirs, files in os.walk(root_dir):
            for fn in sorted(files):
                if not fn.lower().endswith(TEX_EXTS):
                    continue
                tex_path = os.path.join(cur_root, fn)
                imp_path = tex_path + ".import"
                if not os.path.isfile(imp_path):
                    continue
                total += 1
                is_vat_pos = "_vat_pos" in fn.lower()
                rel = os.path.relpath(tex_path, REPO_ROOT).replace("\\", "/")
                w, h = get_image_size(tex_path)
                txt = open(imp_path, "r", encoding="utf-8", errors="replace").read()
                p = parse_import_params(txt)

                c_mode = p.get("compress/mode", "0")
                mips = p.get("mipmaps/generate", "false")
                lim = int(p.get("process/size_limit", "0") or "0")
                target_lim = target_size_limit(rel)

                if w > 0 and h > 0:
                    eff_w = min(w, target_lim)
                    eff_h = min(h, target_lim)
                    # 4 bytes/px RGBA vs 1 byte/px BC7 * 1.33 mipmap overhead
                    raw_mb = (w * h * 4.0) / 1048576.0
                    bc7_mb = (eff_w * eff_h * 1.0 * 1.33) / 1048576.0
                    est_raw_mb += raw_mb
                    est_bc7_mb += bc7_mb

                issues: List[str] = []
                if not is_vat_pos:
                    if c_mode != "2":
                        uncompressed += 1
                        issues.append(f"compress/mode={c_mode}")
                    if mips != "true":
                        no_mipmaps += 1
                        issues.append(f"mipmaps/generate={mips}")
                    if lim == 0 or lim > target_lim:
                        oversized += 1
                        issues.append(f"size_limit={lim} -> {target_lim} ({w}x{h})")

                if issues:
                    offenders.append({"file": rel, "size": f"{w}x{h}", "issues": issues})
                    if do_fix:
                        new_txt, changed = patch_import_text(txt, is_vat_pos, target_lim)
                        if changed:
                            with open(imp_path, "w", encoding="utf-8") as fh:
                                fh.write(new_txt)
                            fixed_files += 1

    report = {
        "tool": "audit_vram_textures.py",
        "textures_scanned": total,
        "uncompressed_before": uncompressed,
        "missing_mipmaps_before": no_mipmaps,
        "oversized_or_unlimited_before": oversized,
        "fixed_import_files": fixed_files,
        "est_rgba_uncompressed_mb": round(est_raw_mb, 1),
        "est_bc7_capped_mb": round(est_bc7_mb, 1),
        "est_savings_mb": round(max(0.0, est_raw_mb - est_bc7_mb), 1),
        "top_offenders": offenders[:25],
    }
    if json_out:
        os.makedirs(os.path.dirname(os.path.abspath(json_out)), exist_ok=True)
        with open(json_out, "w", encoding="utf-8") as fh:
            json.dump(report, fh, indent=2)
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

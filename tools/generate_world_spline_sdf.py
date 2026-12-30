#!/usr/bin/env python3
"""
Generate smooth Catmull-Rom spline SDF map for The Black Warrant overworld.
Reads the 190 corridors from black_warrant_godot/data/locations.json and bakes
a 4096x2048 RGB PNG (bilinear upsampled from 1024x512 chamfer SDF) at
black_warrant_godot/assets/textures/world_spline_sdf.png:
  R = normalized distance to nearest Catmull-Rom road centerline (0 = centerline, 255 = >=18px away)
  G = smooth road surface mask (255 = paved road center, 0 = outside shoulder)
  B = settlement hub proximity mask (255 = hub center, 0 = >=12px away)
Zero external dependencies (pure Python 3 stdlib).
"""

from __future__ import annotations

import argparse
import json
import math
import os
import struct
import zlib
from pathlib import Path

BASE_W = 1024
BASE_H = 512
OUT_W = 4096
OUT_H = 2048
MAX_DIST_PX = 18.0


def catmull_rom(p0: tuple[float, float], p1: tuple[float, float], p2: tuple[float, float], p3: tuple[float, float], t: float) -> tuple[float, float]:
    t2 = t * t
    t3 = t2 * t
    x = 0.5 * (
        (2.0 * p1[0])
        + (-p0[0] + p2[0]) * t
        + (2.0 * p0[0] - 5.0 * p1[0] + 4.0 * p2[0] - p3[0]) * t2
        + (-p0[0] + 3.0 * p1[0] - 3.0 * p2[0] + p3[0]) * t3
    )
    y = 0.5 * (
        (2.0 * p1[1])
        + (-p0[1] + p2[1]) * t
        + (2.0 * p0[1] - 5.0 * p1[1] + 4.0 * p2[1] - p3[1]) * t2
        + (-p0[1] + 3.0 * p1[1] - 3.0 * p2[1] + p3[1]) * t3
    )
    return (x, y)


def pick_tangent_neighbor(
    node_id: str,
    other_id: str,
    adj: dict[str, list[str]],
    coords: dict[str, tuple[float, float]],
) -> tuple[float, float]:
    p_cur = coords[node_id]
    p_oth = coords[other_id]
    vx = p_oth[0] - p_cur[0]
    vy = p_oth[1] - p_cur[1]
    vlen = math.hypot(vx, vy)
    if vlen < 1e-6:
        return p_cur
    ux, uy = vx / vlen, vy / vlen

    best_pt: tuple[float, float] | None = None
    best_dot = -2.0
    for nb in adj.get(node_id, []):
        if nb == other_id or nb not in coords:
            continue
        p_nb = coords[nb]
        dx = p_cur[0] - p_nb[0]
        dy = p_cur[1] - p_nb[1]
        dlen = math.hypot(dx, dy)
        if dlen < 1e-6:
            continue
        dot = (dx / dlen) * ux + (dy / dlen) * uy
        if dot > best_dot:
            best_dot = dot
            best_pt = p_nb

    if best_pt is not None and best_dot > 0.15:
        return best_pt
    return (p_cur[0] - vx, p_cur[1] - vy)


def write_png_rgb(path: Path, width: int, height: int, rgb_rows: list[bytes]) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    raw = b"".join(b"\x00" + row for row in rgb_rows)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    idat = zlib.compress(raw, level=6)
    png_bytes = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png_bytes)


def compute_chamfer_sdf(seed_mask: bytearray, w: int, h: int, max_dist: float) -> list[float]:
    inf = 1e6
    dist = [0.0 if seed_mask[i] else inf for i in range(w * h)]
    d1 = 1.0
    d2 = 1.41421356

    # Forward pass
    for y in range(h):
        row = y * w
        prev = (y - 1) * w if y > 0 else -1
        for x in range(w):
            idx = row + x
            v = dist[idx]
            if v == 0.0:
                continue
            if x > 0:
                c = dist[idx - 1] + d1
                if c < v:
                    v = c
            if prev >= 0:
                c = dist[prev + x] + d1
                if c < v:
                    v = c
                if x > 0:
                    c = dist[prev + x - 1] + d2
                    if c < v:
                        v = c
                if x + 1 < w:
                    c = dist[prev + x + 1] + d2
                    if c < v:
                        v = c
            dist[idx] = v

    # Backward pass
    for y in range(h - 1, -1, -1):
        row = y * w
        nxt = (y + 1) * w if y + 1 < h else -1
        for x in range(w - 1, -1, -1):
            idx = row + x
            v = dist[idx]
            if v == 0.0:
                continue
            if x + 1 < w:
                c = dist[idx + 1] + d1
                if c < v:
                    v = c
            if nxt >= 0:
                c = dist[nxt + x] + d1
                if c < v:
                    v = c
                if x > 0:
                    c = dist[nxt + x - 1] + d2
                    if c < v:
                        v = c
                if x + 1 < w:
                    c = dist[nxt + x + 1] + d2
                    if c < v:
                        v = c
            if v > max_dist:
                v = max_dist
            dist[idx] = v

    return dist


def main() -> None:
    parser = argparse.ArgumentParser(description="Bake 4096x2048 Catmull-Rom corridor SDF PNG.")
    parser.add_argument("--width", type=int, default=OUT_W)
    parser.add_argument("--height", type=int, default=OUT_H)
    args = parser.parse_args()
    out_w = max(512, int(args.width))
    out_h = max(256, int(args.height))

    repo_root = Path(__file__).resolve().parent.parent
    loc_path = repo_root / "black_warrant_godot" / "data" / "locations.json"
    out_path = repo_root / "black_warrant_godot" / "assets" / "textures" / "world_spline_sdf.png"

    data = json.loads(loc_path.read_text(encoding="utf-8"))
    settlements = data.get("settlements", [])
    routes = data.get("routes", [])

    coords: dict[str, tuple[float, float]] = {}
    for s in settlements:
        sid = str(s.get("id", ""))
        if not sid:
            continue
        nx = float(s.get("nx", 0.5))
        ny = float(s.get("ny", 0.5))
        coords[sid] = (nx * (BASE_W - 1), ny * (BASE_H - 1))

    adj: dict[str, list[str]] = {}
    for r in routes:
        a = str(r.get("from", ""))
        b = str(r.get("to", ""))
        if a in coords and b in coords:
            adj.setdefault(a, []).append(b)
            adj.setdefault(b, []).append(a)

    road_seed = bytearray(BASE_W * BASE_H)
    hub_seed = bytearray(BASE_W * BASE_H)

    for sid, (hx, hy) in coords.items():
        ix = max(0, min(BASE_W - 1, int(round(hx))))
        iy = max(0, min(BASE_H - 1, int(round(hy))))
        hub_seed[iy * BASE_W + ix] = 1

    # Rasterize smooth Catmull-Rom splines for every corridor
    for r in routes:
        a = str(r.get("from", ""))
        b = str(r.get("to", ""))
        if a not in coords or b not in coords:
            continue
        p1 = coords[a]
        p2 = coords[b]
        p0 = pick_tangent_neighbor(a, b, adj, coords)
        p3 = pick_tangent_neighbor(b, a, adj, coords)
        seg_len = math.hypot(p2[0] - p1[0], p2[1] - p1[1])
        steps = max(16, int(seg_len * 3.0))
        prev_x, prev_y = p1
        for i in range(1, steps + 1):
            t = i / float(steps)
            cx, cy = catmull_rom(p0, p1, p2, p3, t)
            # Supercover/Bresenham sub-step
            sub = max(1, int(math.ceil(math.hypot(cx - prev_x, cy - prev_y) * 2.0)))
            for j in range(sub + 1):
                st = j / float(sub)
                sx = prev_x + (cx - prev_x) * st
                sy = prev_y + (cy - prev_y) * st
                ix = max(0, min(BASE_W - 1, int(round(sx))))
                iy = max(0, min(BASE_H - 1, int(round(sy))))
                road_seed[iy * BASE_W + ix] = 1
            prev_x, prev_y = cx, cy

    road_dist = compute_chamfer_sdf(road_seed, BASE_W, BASE_H, MAX_DIST_PX)
    hub_dist = compute_chamfer_sdf(hub_seed, BASE_W, BASE_H, 12.0)

    # Bilinear upsample 1024x512 -> out_w x out_h RGB PNG (default 4096x2048)
    rgb_rows: list[bytes] = []
    inv_max = 1.0 / MAX_DIST_PX
    inv_hub = 1.0 / 12.0
    scale_x = float(BASE_W - 1) / float(max(1, out_w - 1))
    scale_y = float(BASE_H - 1) / float(max(1, out_h - 1))
    for y in range(out_h):
        fy = y * scale_y
        y0 = int(fy)
        y1 = min(BASE_H - 1, y0 + 1)
        ty = fy - y0
        row0 = y0 * BASE_W
        row1 = y1 * BASE_W
        row_bytes = bytearray(out_w * 3)
        for x in range(out_w):
            fx = x * scale_x
            x0 = int(fx)
            x1 = min(BASE_W - 1, x0 + 1)
            tx = fx - x0

            d00 = road_dist[row0 + x0]
            d10 = road_dist[row0 + x1]
            d01 = road_dist[row1 + x0]
            d11 = road_dist[row1 + x1]
            rd = (d00 * (1.0 - tx) + d10 * tx) * (1.0 - ty) + (d01 * (1.0 - tx) + d11 * tx) * ty

            h00 = hub_dist[row0 + x0]
            h10 = hub_dist[row0 + x1]
            h01 = hub_dist[row1 + x0]
            h11 = hub_dist[row1 + x1]
            hd = (h00 * (1.0 - tx) + h10 * tx) * (1.0 - ty) + (h01 * (1.0 - tx) + h11 * tx) * ty

            r_norm = min(1.0, max(0.0, rd * inv_max))
            # Smoothstep road mask (centerline <= 1.5px, feather out to 5.5px)
            t_road = min(1.0, max(0.0, (5.5 - rd) / (5.5 - 1.5)))
            road_mask = t_road * t_road * (3.0 - 2.0 * t_road)
            hub_mask = 1.0 - min(1.0, max(0.0, hd * inv_hub))

            off = x * 3
            row_bytes[off] = int(round(r_norm * 255.0))
            row_bytes[off + 1] = int(round(road_mask * 255.0))
            row_bytes[off + 2] = int(round(hub_mask * 255.0))
        rgb_rows.append(bytes(row_bytes))

    write_png_rgb(out_path, out_w, out_h, rgb_rows)
    print(f"Generated {out_path} ({out_w}x{out_h}, {out_path.stat().st_size} bytes, {len(routes)} corridors)")


if __name__ == "__main__":
    main()

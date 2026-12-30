#!/usr/bin/env python3
"""
tools/verify_mesh_and_rig_audit.py — Zero-Dependency Pure-Python glTF 2.0 Character Audit Gate.

Inspects all 30 character GLBs in black_warrant_godot/assets/models/characters/ without
requiring Pillow, NumPy, or launching Blender, verifying:
  1. Floor Pedestal / Plinth / Stray Geometry Detection:
     - Computes foot-slice (0.00m <= y <= 0.10m in glTF +Y up) XY bounding radius r_foot.
     - Detects loose mesh islands lying strictly below y <= 0.18m with wide horizontal footprint.
     - Asserts zero stray Mat_Circle / Icosphere / Plane pedestal nodes, meshes, or materials.
     - Enforces tight ground-pivot tolerance: min_y in [-0.015, +0.015].
  2. 28-Bone Combat Rig Hierarchy & Weight Hygiene:
     - Verifies exact 28-bone combat rig presence and parent-child kinematic ancestry
       (pelvis -> spine -> chest -> head, shoulders -> arms -> hands -> weapon_socket_r/l,
       pelvis -> thighs -> shins -> feet) for combat humanoids.
     - Verifies zero NaN vertex weights and normalized weight sums in [0.98, 1.02].
  3. glTF Texture Binding & 256x256 Lit Orthographic Preview Albedo Audit:
     - Asserts baseColorTexture index != null with valid embedded image buffer on every
       primary body/armor material.
     - Decodes embedded PNG baseColorTextures in pure Python (zlib) and rasterizes a
       256x256 Z-buffered orthographic preview (both unlit albedo & directional lit preview).
     - Asserts non-background RGB albedo_std_dev >= 0.035 (catches untextured white-clay
       regressions such as char_harlan_wycliffe.glb or flat-color textures).
  4. Material Emissive & PBR Calibration Diagnostics:
     - Reports any material with emissiveFactor > [0.05, 0.05, 0.05] or emissiveTexture.
     - Reports dark metallic materials (metallic > 0.75 with roughness < 0.28 or linear luma < 0.06).

Usage:
  python tools/verify_mesh_and_rig_audit.py [--strict] [--json [out_path]] [glb_path ...]

Exit codes:
  0 = All hard gates pass
  1 = One or more hard gate violations found
"""

from __future__ import annotations

import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import zlib
from collections import defaultdict, deque
from typing import Dict, List, Optional, Tuple

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CHAR_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models", "characters")
WEAPON_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models", "weapons")
MOUNT_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets_3d", "mounts")
SIEGE_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets_3d", "siege")

QUADRUPED_FILES = {"char_vargan_wolf.glb"}
REQUIRED_COMBAT_BONES = {
    "pelvis", "spine", "chest", "head",
    "upper_arm.L", "lower_arm.L", "hand.L",
    "upper_arm.R", "lower_arm.R", "hand.R",
    "thigh.L", "shin.L", "foot.L",
    "thigh.R", "shin.R", "foot.R",
    "weapon_socket_r", "weapon_socket_l",
}
REQUIRED_BONE_ANCESTORS: List[Tuple[str, Tuple[str, ...]]] = [
    ("spine", ("pelvis",)),
    ("chest", ("spine", "pelvis")),
    ("head", ("neck", "chest", "spine")),
    ("upper_arm.L", ("shoulder.L", "clavicle.L", "chest")),
    ("lower_arm.L", ("upper_arm.L",)),
    ("hand.L", ("lower_arm.L",)),
    ("weapon_socket_l", ("hand.L",)),
    ("upper_arm.R", ("shoulder.R", "clavicle.R", "chest")),
    ("lower_arm.R", ("upper_arm.R",)),
    ("hand.R", ("lower_arm.R",)),
    ("weapon_socket_r", ("hand.R",)),
    ("thigh.L", ("pelvis",)),
    ("shin.L", ("thigh.L",)),
    ("foot.L", ("shin.L",)),
    ("thigh.R", ("pelvis",)),
    ("shin.R", ("thigh.R",)),
    ("foot.R", ("shin.R",)),
]
EXPECTED_COMBAT_BONE_COUNT = 28
MIN_ALBEDO_STD_DEV = 0.035
GROUND_PIVOT_TOL_M = 0.015

# Small anatomical inner-mouth/eye micro-materials allowed without a baseColorTexture
NON_PRIMARY_MAT_NAMES = {
    "teeth", "mouth", "tongue", "teeth__nor2_tga", "eyelash", "cornea",
}
STRAY_PEDESTAL_NAME_RE = re.compile(
    r"(?:^|[\s._-])(mat_circle|icosphere|plane|pedestal|plinth|diorama_base|floor_disc)(?:$|[\s._\d-])",
    re.IGNORECASE,
)

COMPONENT_FMT = {
    5120: ("b", 1),  # BYTE
    5121: ("B", 1),  # UNSIGNED_BYTE
    5122: ("h", 2),  # SHORT
    5123: ("H", 2),  # UNSIGNED_SHORT
    5125: ("I", 4),  # UNSIGNED_INT
    5126: ("f", 4),  # FLOAT
}
TYPE_COUNTS = {
    "SCALAR": 1,
    "VEC2": 2,
    "VEC3": 3,
    "VEC4": 4,
    "MAT2": 4,
    "MAT3": 9,
    "MAT4": 16,
}


def load_glb(path: str):
    with open(path, "rb") as f:
        data = f.read()
    if len(data) < 20 or data[:4] != b"glTF":
        raise ValueError(f"Not a valid GLB file: {path}")
    _version, _length = struct.unpack_from("<II", data, 4)
    offset = 12
    gltf_json = None
    bin_chunk = b""
    while offset + 8 <= len(data):
        chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
        offset += 8
        chunk_data = data[offset : offset + chunk_len]
        offset += chunk_len
        if chunk_type == 0x4E4F534A:  # JSON
            gltf_json = json.loads(chunk_data.decode("utf-8"))
        elif chunk_type == 0x004E4942:  # BIN
            bin_chunk = chunk_data
    if gltf_json is None:
        raise ValueError(f"Missing JSON chunk in {path}")
    return gltf_json, bin_chunk


def read_accessor(gltf: dict, bin_chunk: bytes, acc_idx: int):
    acc = gltf["accessors"][acc_idx]
    bv = gltf["bufferViews"][acc["bufferView"]]
    comp_type = acc["componentType"]
    fmt_char, comp_size = COMPONENT_FMT[comp_type]
    n_comps = TYPE_COUNTS[acc["type"]]
    count = acc["count"]
    byte_offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = bv.get("byteStride", comp_size * n_comps)
    normalized = acc.get("normalized", False)
    norm_div = 1.0
    if normalized:
        if comp_type == 5121:
            norm_div = 255.0
        elif comp_type == 5123:
            norm_div = 65535.0
        elif comp_type == 5120:
            norm_div = 127.0
        elif comp_type == 5122:
            norm_div = 32767.0
    elem_fmt = "<" + fmt_char * n_comps
    out = []
    for i in range(count):
        pos = byte_offset + i * stride
        vals = struct.unpack_from(elem_fmt, bin_chunk, pos)
        if normalized:
            vals = tuple(v / norm_div for v in vals)
        out.append(vals[0] if n_comps == 1 else vals)
    return out


def mat4_mul(a, b):
    res = [0.0] * 16
    for col in range(4):
        for row in range(4):
            res[col * 4 + row] = (
                a[0 * 4 + row] * b[col * 4 + 0]
                + a[1 * 4 + row] * b[col * 4 + 1]
                + a[2 * 4 + row] * b[col * 4 + 2]
                + a[3 * 4 + row] * b[col * 4 + 3]
            )
    return res


def node_local_matrix(node: dict):
    if "matrix" in node:
        return list(node["matrix"])
    tx, ty, tz = node.get("translation", [0.0, 0.0, 0.0])
    qx, qy, qz, qw = node.get("rotation", [0.0, 0.0, 0.0, 1.0])
    sx, sy, sz = node.get("scale", [1.0, 1.0, 1.0])
    xx, yy, zz = qx * qx, qy * qy, qz * qz
    xy, xz, yz = qx * qy, qx * qz, qy * qz
    wx, wy, wz = qw * qx, qw * qy, qw * qz
    return [
        (1.0 - 2.0 * (yy + zz)) * sx, (2.0 * (xy + wz)) * sx, (2.0 * (xz - wy)) * sx, 0.0,
        (2.0 * (xy - wz)) * sy, (1.0 - 2.0 * (xx + zz)) * sy, (2.0 * (yz + wx)) * sy, 0.0,
        (2.0 * (xz + wy)) * sz, (2.0 * (yz - wx)) * sz, (1.0 - 2.0 * (xx + yy)) * sz, 0.0,
        tx, ty, tz, 1.0,
    ]


def transform_point(m, p):
    x, y, z = p
    return (
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
    )


def compute_node_world_matrices(gltf: dict):
    nodes = gltf.get("nodes", [])
    parents = {}
    for idx, n in enumerate(nodes):
        for ch in n.get("children", []):
            parents[ch] = idx
    cache = {}

    def get_world(i):
        if i in cache:
            return cache[i]
        loc = node_local_matrix(nodes[i])
        if i in parents:
            w = mat4_mul(get_world(parents[i]), loc)
        else:
            w = loc
        cache[i] = w
        return w

    for idx in range(len(nodes)):
        get_world(idx)
    return cache, parents


def _paeth(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa = abs(p - a)
    pb = abs(p - b)
    pc = abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    if pb <= pc:
        return b
    return c


def decode_png_downsampled(raw: bytes, max_dim: int = 128) -> Optional[Tuple[int, int, bytearray]]:
    """Pure-Python PNG decoder returning a compact RGB bytearray (<= max_dim per side)."""
    if len(raw) < 24 or raw[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    pos = 8
    width = height = bit_depth = color_type = interlace = 0
    palette = b""
    idat_parts = []
    while pos + 8 <= len(raw):
        clen, ctype = struct.unpack_from(">I4s", raw, pos)
        pos += 8
        cdata = raw[pos : pos + clen]
        pos += clen + 4
        if ctype == b"IHDR":
            width, height, bit_depth, color_type, _comp, _filt, interlace = struct.unpack(">IIBBBBB", cdata)
        elif ctype == b"PLTE":
            palette = cdata
        elif ctype == b"IDAT":
            idat_parts.append(cdata)
        elif ctype == b"IEND":
            break
    if width <= 0 or height <= 0 or interlace != 0 or bit_depth not in (8, 16):
        return None
    ch_map = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}
    n_ch = ch_map.get(color_type)
    if n_ch is None:
        return None
    bpp = n_ch * (2 if bit_depth == 16 else 1)
    stride = width * bpp
    try:
        decomp = zlib.decompress(b"".join(idat_parts))
    except Exception:
        return None
    expected = height * (1 + stride)
    if len(decomp) < expected:
        return None

    step_x = max(1, (width + max_dim - 1) // max_dim)
    step_y = max(1, (height + max_dim - 1) // max_dim)
    out_w = (width + step_x - 1) // step_x
    out_h = (height + step_y - 1) // step_y
    out_rgb = bytearray(out_w * out_h * 3)

    prev = bytearray(stride)
    cur = bytearray(stride)
    src_off = 0
    out_row = 0
    bytes_per_sample = 2 if bit_depth == 16 else 1

    for y in range(height):
        ftype = decomp[src_off]
        src_off += 1
        row_slice = decomp[src_off : src_off + stride]
        src_off += stride
        if ftype == 0:
            cur[:] = row_slice
        elif ftype == 1:
            for i in range(bpp):
                cur[i] = row_slice[i]
            for i in range(bpp, stride):
                cur[i] = (row_slice[i] + cur[i - bpp]) & 0xFF
        elif ftype == 2:
            for i in range(stride):
                cur[i] = (row_slice[i] + prev[i]) & 0xFF
        elif ftype == 3:
            for i in range(bpp):
                cur[i] = (row_slice[i] + (prev[i] >> 1)) & 0xFF
            for i in range(bpp, stride):
                cur[i] = (row_slice[i] + ((cur[i - bpp] + prev[i]) >> 1)) & 0xFF
        elif ftype == 4:
            for i in range(bpp):
                cur[i] = (row_slice[i] + _paeth(0, prev[i], 0)) & 0xFF
            for i in range(bpp, stride):
                cur[i] = (row_slice[i] + _paeth(cur[i - bpp], prev[i], prev[i - bpp])) & 0xFF
        else:
            cur[:] = row_slice

        if y % step_y == 0 and out_row < out_h:
            dst_base = out_row * out_w * 3
            ox = 0
            for x in range(0, width, step_x):
                px = x * bpp
                if color_type in (2, 6):
                    r = cur[px]
                    g = cur[px + bytes_per_sample]
                    b = cur[px + 2 * bytes_per_sample]
                elif color_type in (0, 4):
                    r = g = b = cur[px]
                elif color_type == 3 and palette:
                    pi = cur[px] * 3
                    r = palette[pi] if pi + 2 < len(palette) else 128
                    g = palette[pi + 1] if pi + 2 < len(palette) else 128
                    b = palette[pi + 2] if pi + 2 < len(palette) else 128
                else:
                    r = g = b = 255
                di = dst_base + ox * 3
                out_rgb[di] = r
                out_rgb[di + 1] = g
                out_rgb[di + 2] = b
                ox += 1
            out_row += 1
        prev, cur = cur, prev

    return out_w, out_h, out_rgb


def _huff_build(bits_counts: bytes, symbols: bytes) -> Dict[Tuple[int, int], int]:
    table: Dict[Tuple[int, int], int] = {}
    code = 0
    idx = 0
    for length in range(1, 17):
        cnt = bits_counts[length - 1]
        for _ in range(cnt):
            table[(length, code)] = symbols[idx]
            idx += 1
            code += 1
        code <<= 1
    return table


_FFMPEG_BIN = shutil.which("ffmpeg")
_JPEG_CACHE: Dict[Tuple[int, bytes, bytes], Optional[Tuple[int, int, bytearray]]] = {}


def _decode_jpeg_via_ffmpeg(raw: bytes) -> Optional[Tuple[int, int, bytearray]]:
    if not _FFMPEG_BIN:
        return None
    ck = (len(raw), raw[:32], raw[-32:])
    if ck in _JPEG_CACHE:
        return _JPEG_CACHE[ck]
    res: Optional[Tuple[int, int, bytearray]] = None
    try:
        proc = subprocess.run(
            [_FFMPEG_BIN, "-loglevel", "error", "-threads", "1", "-f", "image2pipe", "-i", "pipe:0",
             "-vf", "scale=64:64", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"],
            input=raw,
            capture_output=True,
            timeout=5,
        )
        if proc.returncode == 0 and len(proc.stdout) == 64 * 64 * 3:
            res = (64, 64, bytearray(proc.stdout))
    except Exception:
        res = None
    _JPEG_CACHE[ck] = res
    return res


def decode_jpeg_dc_rgb(raw: bytes) -> Optional[Tuple[int, int, bytearray]]:
    """Fast JPEG RGB decoder: uses ffmpeg 128x128 pipe when available, with bounded pure-Python SOF0 fallback."""
    if len(raw) < 32 or raw[:2] != b"\xff\xd8":
        return None
    ff_res = _decode_jpeg_via_ffmpeg(raw)
    if ff_res is not None:
        return ff_res
    pos = 2
    n = len(raw)
    dqt: Dict[int, int] = {}
    dc_huff: Dict[int, Dict[Tuple[int, int], int]] = {}
    ac_huff: Dict[int, Dict[Tuple[int, int], int]] = {}
    width = height = 0
    comps = []
    scan_comp_huff = {}
    ecs_start = -1

    while pos + 4 <= n:
        if raw[pos] != 0xFF:
            pos += 1
            continue
        while pos < n and raw[pos] == 0xFF:
            pos += 1
        if pos >= n:
            break
        marker = raw[pos]
        pos += 1
        if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
            continue
        if pos + 2 > n:
            break
        seg_len = struct.unpack_from(">H", raw, pos)[0]
        if seg_len < 2 or pos + seg_len > n:
            break
        seg = raw[pos + 2 : pos + seg_len]
        pos += seg_len
        if marker == 0xDB:  # DQT
            sp = 0
            while sp < len(seg):
                pq_tq = seg[sp]; sp += 1
                prec = (pq_tq >> 4) & 0xF; tq = pq_tq & 0xF
                if prec == 0 and sp + 64 <= len(seg):
                    dqt[tq] = seg[sp]; sp += 64
                elif prec == 1 and sp + 128 <= len(seg):
                    dqt[tq] = struct.unpack_from(">H", seg, sp)[0]; sp += 128
                else:
                    break
        elif marker == 0xC4:  # DHT
            sp = 0
            while sp + 17 <= len(seg):
                tc_th = seg[sp]; sp += 1
                tc = (tc_th >> 4) & 0xF; th = tc_th & 0xF
                counts = seg[sp : sp + 16]; sp += 16
                total = sum(counts)
                syms = seg[sp : sp + total]; sp += total
                if tc == 0:
                    dc_huff[th] = _huff_build(counts, syms)
                else:
                    ac_huff[th] = _huff_build(counts, syms)
        elif marker == 0xC0:  # SOF0 baseline
            height, width, nf = struct.unpack_from(">HHB", seg, 1)
            comps = []
            for ci in range(nf):
                cid, hv, tq = struct.unpack_from("BBB", seg, 6 + ci * 3)
                comps.append((cid, hv >> 4, hv & 0xF, tq))
        elif marker == 0xDA:  # SOS
            ns = seg[0]
            for si in range(ns):
                cid, td_ta = struct.unpack_from("BB", seg, 1 + si * 2)
                scan_comp_huff[cid] = (td_ta >> 4, td_ta & 0xF)
            ecs_start = pos
            break

    if ecs_start < 0 or width <= 0 or height <= 0 or not comps:
        return None
    max_h = max(1, max(c[1] for c in comps))
    max_v = max(1, max(c[2] for c in comps))
    mcu_w = (width + max_h * 8 - 1) // (max_h * 8)
    mcu_h = (height + max_v * 8 - 1) // (max_v * 8)
    if mcu_w <= 0 or mcu_h <= 0 or mcu_w * mcu_h > 16384:
        return None
    # Strip byte-stuffing (0xFF 0x00 -> 0xFF) up to EOI/marker
    ecs = bytearray()
    i = ecs_start
    while i < n:
        b = raw[i]
        if b == 0xFF:
            if i + 1 < n and raw[i + 1] == 0x00:
                ecs.append(0xFF); i += 2; continue
            if i + 1 < n and (0xD0 <= raw[i + 1] <= 0xD7):
                i += 2; continue
            break
        ecs.append(b); i += 1

    bit_buf = 0
    bit_cnt = 0
    byte_pos = 0
    ecs_len = len(ecs)

    def read_bits(k: int) -> int:
        nonlocal bit_buf, bit_cnt, byte_pos
        while bit_cnt < k:
            bit_buf = (bit_buf << 8) | (ecs[byte_pos] if byte_pos < ecs_len else 0)
            byte_pos += 1
            bit_cnt += 8
        bit_cnt -= k
        val = (bit_buf >> bit_cnt) & ((1 << k) - 1)
        return val

    def decode_huff(ht: Dict[Tuple[int, int], int]) -> int:
        code = 0
        for length in range(1, 17):
            code = (code << 1) | read_bits(1)
            sym = ht.get((length, code))
            if sym is not None:
                return sym
        return 0

    def extend(val: int, bits: int) -> int:
        if bits == 0:
            return 0
        if val < (1 << (bits - 1)):
            return val - ((1 << bits) - 1)
        return val

    out_rgb = bytearray(mcu_w * mcu_h * 3)
    dc_pred = [0] * len(comps)
    for my in range(mcu_h):
        for mx in range(mcu_w):
            comp_vals = [128.0, 128.0, 128.0]
            for ci, (cid, h_sf, v_sf, tq) in enumerate(comps):
                td, ta = scan_comp_huff.get(cid, (0, 0))
                ht_dc = dc_huff.get(td, {})
                ht_ac = ac_huff.get(ta, {})
                q0 = dqt.get(tq, 16)
                acc_dc = 0.0
                n_blk = h_sf * v_sf
                for _ in range(n_blk):
                    s = decode_huff(ht_dc)
                    diff = extend(read_bits(s), s)
                    dc_pred[ci] += diff
                    acc_dc += dc_pred[ci] * q0 * 0.125 + 128.0
                    k = 1
                    while k < 64:
                        rs = decode_huff(ht_ac)
                        if rs == 0:
                            break
                        r = rs >> 4; sz = rs & 0xF
                        if sz == 0:
                            k += 16 if r == 15 else 64
                        else:
                            read_bits(sz)
                            k += r + 1
                if ci < 3:
                    comp_vals[ci] = acc_dc / max(1, n_blk)
            if len(comps) == 1:
                r = g = b = int(max(0, min(255, comp_vals[0])))
            else:
                yv, cb, cr = comp_vals[0], comp_vals[1] - 128.0, comp_vals[2] - 128.0
                r = int(max(0, min(255, yv + 1.402 * cr)))
                g = int(max(0, min(255, yv - 0.344136 * cb - 0.714136 * cr)))
                b = int(max(0, min(255, yv + 1.772 * cb)))
            di = (my * mcu_w + mx) * 3
            out_rgb[di] = r; out_rgb[di + 1] = g; out_rgb[di + 2] = b
        if byte_pos > ecs_len + 8:
            break
    return mcu_w, mcu_h, out_rgb


def render_ortho_256_albedo_metrics(
    prim_batches: List[dict],
    min_x: float,
    max_x: float,
    min_y: float,
    max_y: float,
    decoded_images: Dict[int, Tuple[int, int, bytearray]],
) -> dict:
    """
    Rasterizes a 256x256 front-facing orthographic Z-buffered preview across all primitives.
    Computes:
      - albedo_std_dev: RGB standard deviation across non-background pixels (unlit sampled albedo)
      - lit_std_dev: RGB standard deviation across non-background directional-lit preview pixels
      - coverage_pct: non-background silhouette coverage of the 256x256 viewport
    """
    W = 256
    H = 256
    size_n = W * H
    zbuf = [-1e9] * size_n
    alb_r = [0.0] * size_n
    alb_g = [0.0] * size_n
    alb_b = [0.0] * size_n
    lit_r = [0.0] * size_n
    lit_g = [0.0] * size_n
    lit_b = [0.0] * size_n

    span_x = max(0.05, max_x - min_x)
    span_y = max(0.05, max_y - min_y)
    scale = (230.0) / max(span_x, span_y)
    cx = 0.5 * (min_x + max_x)
    cy = 0.5 * (min_y + max_y)
    inv_255 = 1.0 / 255.0

    # Key directional light from front-top-right (normalized)
    lx, ly, lz = 0.36, 0.52, 0.774

    def _sample_tex(tex_data, u: float, v: float, bcf):
        if tex_data is None:
            return bcf[0], bcf[1], bcf[2]
        tw, th, buf = tex_data
        uu = u - math.floor(u)
        vv = v - math.floor(v)
        tx = min(tw - 1, max(0, int(uu * tw)))
        ty = min(th - 1, max(0, int(vv * th)))
        idx3 = (ty * tw + tx) * 3
        return (
            buf[idx3] * inv_255 * bcf[0],
            buf[idx3 + 1] * inv_255 * bcf[1],
            buf[idx3 + 2] * inv_255 * bcf[2],
        )

    for batch in prim_batches:
        pos = batch["pos"]
        uvs = batch["uv"]
        idxs = batch["indices"]
        bcf = batch["base_color_factor"]
        img_idx = batch["img_idx"]
        tex_data = decoded_images.get(img_idx) if img_idx is not None else None
        has_uv = uvs is not None and len(uvs) == len(pos)

        for t in range(0, len(idxs) - 2, 3):
            i0, i1, i2 = idxs[t], idxs[t + 1], idxs[t + 2]
            p0 = pos[i0]
            p1 = pos[i1]
            p2 = pos[i2]

            # Face normal for simple directional Lambertian lit preview
            e1x, e1y, e1z = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
            e2x, e2y, e2z = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
            nx = e1y * e2z - e1z * e2y
            ny = e1z * e2x - e1x * e2z
            nz = e1x * e2y - e1y * e2x
            nlen = math.sqrt(nx * nx + ny * ny + nz * nz)
            if nlen > 1e-8:
                ndotl = abs((nx * lx + ny * ly + nz * lz) / nlen)
            else:
                ndotl = 0.65
            shade = 0.35 + 0.65 * ndotl

            sx0 = (p0[0] - cx) * scale + 128.0
            sy0 = 128.0 - (p0[1] - cy) * scale
            sx1 = (p1[0] - cx) * scale + 128.0
            sy1 = 128.0 - (p1[1] - cy) * scale
            sx2 = (p2[0] - cx) * scale + 128.0
            sy2 = 128.0 - (p2[1] - cy) * scale

            bx0 = max(0, int(min(sx0, sx1, sx2)))
            bx1 = min(W - 1, int(max(sx0, sx1, sx2)))
            by0 = max(0, int(min(sy0, sy1, sy2)))
            by1 = min(H - 1, int(max(sy0, sy1, sy2)))
            if bx0 > bx1 or by0 > by1:
                continue

            # Fast path for sub-pixel or 1x1 triangles (majority of high-poly meshes)
            if bx0 == bx1 and by0 == by1:
                zc = (p0[2] + p1[2] + p2[2]) * 0.3333333
                pidx = by0 * W + bx0
                if zc > zbuf[pidx]:
                    zbuf[pidx] = zc
                    if has_uv:
                        u0, v0 = uvs[i0]
                        u1, v1 = uvs[i1]
                        u2, v2 = uvs[i2]
                        r, g, b = _sample_tex(tex_data, (u0 + u1 + u2) * 0.3333333, (v0 + v1 + v2) * 0.3333333, bcf)
                    else:
                        r, g, b = bcf[0], bcf[1], bcf[2]
                    alb_r[pidx], alb_g[pidx], alb_b[pidx] = r, g, b
                    lit_r[pidx], lit_g[pidx], lit_b[pidx] = r * shade, g * shade, b * shade
                continue

            denom = (sy1 - sy2) * (sx0 - sx2) + (sx2 - sx1) * (sy0 - sy2)
            if abs(denom) < 1e-6:
                continue
            inv_denom = 1.0 / denom
            u0, v0 = uvs[i0] if has_uv else (0.0, 0.0)
            u1, v1 = uvs[i1] if has_uv else (0.0, 0.0)
            u2, v2 = uvs[i2] if has_uv else (0.0, 0.0)
            z0, z1, z2 = p0[2], p1[2], p2[2]

            for py in range(by0, by1 + 1):
                pyc = py + 0.5
                row_off = py * W
                for px in range(bx0, bx1 + 1):
                    pxc = px + 0.5
                    w0 = ((sy1 - sy2) * (pxc - sx2) + (sx2 - sx1) * (pyc - sy2)) * inv_denom
                    if w0 < -1e-4:
                        continue
                    w1 = ((sy2 - sy0) * (pxc - sx2) + (sx0 - sx2) * (pyc - sy2)) * inv_denom
                    if w1 < -1e-4:
                        continue
                    w2 = 1.0 - w0 - w1
                    if w2 < -1e-4:
                        continue
                    zp = w0 * z0 + w1 * z1 + w2 * z2
                    pidx = row_off + px
                    if zp > zbuf[pidx]:
                        zbuf[pidx] = zp
                        if has_uv:
                            r, g, b = _sample_tex(tex_data, w0 * u0 + w1 * u1 + w2 * u2, w0 * v0 + w1 * v1 + w2 * v2, bcf)
                        else:
                            r, g, b = bcf[0], bcf[1], bcf[2]
                        alb_r[pidx], alb_g[pidx], alb_b[pidx] = r, g, b
                        lit_r[pidx], lit_g[pidx], lit_b[pidx] = r * shade, g * shade, b * shade

    # Compute RGB standard deviation over all non-background foreground pixels
    fg_n = 0
    sr = sg = sb = 0.0
    sr2 = sg2 = sb2 = 0.0
    lr = lg = lb = 0.0
    lr2 = lg2 = lb2 = 0.0
    for i in range(size_n):
        if zbuf[i] <= -1e8:
            continue
        fg_n += 1
        r, g, b = alb_r[i], alb_g[i], alb_b[i]
        sr += r; sg += g; sb += b
        sr2 += r * r; sg2 += g * g; sb2 += b * b
        r2, g2, b2 = lit_r[i], lit_g[i], lit_b[i]
        lr += r2; lg += g2; lb += b2
        lr2 += r2 * r2; lg2 += g2 * g2; lb2 += b2 * b2

    if fg_n < 16:
        return {"fg_pixels": fg_n, "coverage_pct": 0.0, "albedo_std_dev": 0.0, "lit_std_dev": 0.0}

    inv_n = 1.0 / fg_n
    var_r = max(0.0, sr2 * inv_n - (sr * inv_n) ** 2)
    var_g = max(0.0, sg2 * inv_n - (sg * inv_n) ** 2)
    var_b = max(0.0, sb2 * inv_n - (sb * inv_n) ** 2)
    albedo_std = math.sqrt((var_r + var_g + var_b) / 3.0)

    lvar_r = max(0.0, lr2 * inv_n - (lr * inv_n) ** 2)
    lvar_g = max(0.0, lg2 * inv_n - (lg * inv_n) ** 2)
    lvar_b = max(0.0, lb2 * inv_n - (lb * inv_n) ** 2)
    lit_std = math.sqrt((lvar_r + lvar_g + lvar_b) / 3.0)

    return {
        "fg_pixels": fg_n,
        "coverage_pct": round(100.0 * fg_n / size_n, 2),
        "albedo_std_dev": round(albedo_std, 4),
        "lit_std_dev": round(lit_std, 4),
        "albedo_mean_rgb": [round(sr * inv_n, 3), round(sg * inv_n, 3), round(sb * inv_n, 3)],
    }


def find_loose_islands(positions, indices):
    n = len(positions)
    if n == 0 or not indices:
        return []
    pos_to_canon = {}
    v_to_canon = [0] * n
    for i, (x, y, z) in enumerate(positions):
        key = (round(x * 1000.0), round(y * 1000.0), round(z * 1000.0))
        c = pos_to_canon.get(key)
        if c is None:
            c = len(pos_to_canon)
            pos_to_canon[key] = c
        v_to_canon[i] = c

    adj = defaultdict(set)
    for t in range(0, len(indices) - 2, 3):
        a = v_to_canon[indices[t]]
        b = v_to_canon[indices[t + 1]]
        c = v_to_canon[indices[t + 2]]
        adj[a].add(b); adj[a].add(c)
        adj[b].add(a); adj[b].add(c)
        adj[c].add(a); adj[c].add(b)

    canon_to_verts = defaultdict(list)
    for i, c in enumerate(v_to_canon):
        canon_to_verts[c].append(i)

    visited = set()
    islands = []
    for c_start in range(len(pos_to_canon)):
        if c_start in visited:
            continue
        q = deque([c_start])
        visited.add(c_start)
        comp_verts = []
        while q:
            u = q.popleft()
            comp_verts.extend(canon_to_verts[u])
            for nb in adj.get(u, ()):
                if nb not in visited:
                    visited.add(nb)
                    q.append(nb)
        if comp_verts:
            xs = [positions[i][0] for i in comp_verts]
            ys = [positions[i][1] for i in comp_verts]
            zs = [positions[i][2] for i in comp_verts]
            islands.append({
                "verts": len(comp_verts),
                "min_xyz": [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)],
                "max_xyz": [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)],
                "span_x": round(max(xs) - min(xs), 4),
                "span_y": round(max(ys) - min(ys), 4),
                "span_z": round(max(zs) - min(zs), 4),
            })
    islands.sort(key=lambda d: d["verts"], reverse=True)
    return islands


def audit_character_glb(glb_path: str, strict_materials: bool = False) -> dict:
    fname = os.path.basename(glb_path)
    norm_path = glb_path.replace("\\", "/").lower()
    is_weapon = fname.startswith("wpn_") or "/assets/models/weapons/" in norm_path
    is_mount = "/assets_3d/mounts/" in norm_path or fname.startswith("mount_")
    is_siege = "/assets_3d/siege/" in norm_path or fname.startswith("siege_")
    is_quadruped = (fname in QUADRUPED_FILES) or is_mount
    gltf, bin_chunk = load_glb(glb_path)
    world_mats, node_parents = compute_node_world_matrices(gltf)
    nodes = gltf.get("nodes", [])
    meshes = gltf.get("meshes", [])
    skins = gltf.get("skins", [])
    materials = gltf.get("materials", [])
    textures = gltf.get("textures", [])
    images = gltf.get("images", [])
    buffer_views = gltf.get("bufferViews", [])

    # Collect bones and node-index lookup for hierarchy checks
    bone_names = set()
    bone_name_to_node = {}
    for sk in skins:
        for j in sk.get("joints", []):
            if j < len(nodes):
                bname = nodes[j].get("name", "")
                bone_names.add(bname)
                bone_name_to_node[bname] = j

    # Stray pedestal / Mat_Circle / Icosphere / Plane node/mesh/material scan
    stray_pedestal_names = []
    for n in nodes:
        nm = n.get("name", "")
        if STRAY_PEDESTAL_NAME_RE.search(nm):
            stray_pedestal_names.append(f"node:{nm}")
    for m in meshes:
        nm = m.get("name", "")
        if STRAY_PEDESTAL_NAME_RE.search(nm):
            stray_pedestal_names.append(f"mesh:{nm}")
    for m in materials:
        nm = m.get("name", "")
        if STRAY_PEDESTAL_NAME_RE.search(nm):
            stray_pedestal_names.append(f"mat:{nm}")

    # Resolve material -> (img_idx, baseColorFactor) and decode referenced baseColorTexture PNGs
    mat_bct_img: Dict[int, Optional[int]] = {}
    mat_bcf: Dict[int, List[float]] = {}
    referenced_img_indices = set()
    for m_i, m in enumerate(materials):
        pbr = m.get("pbrMetallicRoughness", {})
        bc = pbr.get("baseColorFactor", [1.0, 1.0, 1.0, 1.0])
        mat_bcf[m_i] = [float(bc[0]), float(bc[1]), float(bc[2])]
        bct = pbr.get("baseColorTexture")
        img_idx = None
        if isinstance(bct, dict) and bct.get("index") is not None:
            t_idx = bct["index"]
            if 0 <= t_idx < len(textures):
                src = textures[t_idx].get("source")
                if src is not None and 0 <= src < len(images):
                    img_idx = src
                    referenced_img_indices.add(src)
        mat_bct_img[m_i] = img_idx

    decoded_images: Dict[int, Tuple[int, int, bytearray]] = {}
    for img_idx in referenced_img_indices:
        im = images[img_idx]
        bv_idx = im.get("bufferView")
        if bv_idx is not None and 0 <= bv_idx < len(buffer_views):
            bv = buffer_views[bv_idx]
            boff = bv.get("byteOffset", 0)
            blen = bv.get("byteLength", 0)
            raw_img = bin_chunk[boff : boff + blen]
            if im.get("mimeType") == "image/png" or raw_img[:8] == b"\x89PNG\r\n\x1a\n":
                dec = decode_png_downsampled(raw_img, max_dim=128)
                if dec is not None:
                    decoded_images[img_idx] = dec
            elif im.get("mimeType") == "image/jpeg" or raw_img[:2] == b"\xff\xd8":
                dec = decode_jpeg_dc_rgb(raw_img)
                if dec is not None:
                    decoded_images[img_idx] = dec

    all_positions = []
    all_indices = []
    prim_batches = []
    nan_weights = 0
    bad_weight_sums = 0
    total_weighted_verts = 0

    for n_idx, n in enumerate(nodes):
        if "mesh" not in n:
            continue
        m_idx = n["mesh"]
        wmat = world_mats[n_idx]
        mesh = meshes[m_idx]
        for prim in mesh.get("primitives", []):
            attrs = prim.get("attributes", {})
            if "POSITION" not in attrs:
                continue
            base_v = len(all_positions)
            raw_pos = read_accessor(gltf, bin_chunk, attrs["POSITION"])
            xformed_pos = [transform_point(wmat, p) for p in raw_pos]
            all_positions.extend(xformed_pos)
            if "indices" in prim:
                raw_idx = read_accessor(gltf, bin_chunk, prim["indices"])
                all_indices.extend(base_v + i for i in raw_idx)
                local_idx = list(raw_idx)
            else:
                local_idx = list(range(len(raw_pos)))
                all_indices.extend(base_v + i for i in local_idx)

            uvs = read_accessor(gltf, bin_chunk, attrs["TEXCOORD_0"]) if "TEXCOORD_0" in attrs else None
            mat_idx = prim.get("material", -1)
            prim_batches.append({
                "pos": xformed_pos,
                "uv": uvs,
                "indices": local_idx,
                "base_color_factor": mat_bcf.get(mat_idx, [1.0, 1.0, 1.0]),
                "img_idx": mat_bct_img.get(mat_idx),
            })

            if "WEIGHTS_0" in attrs:
                weights = read_accessor(gltf, bin_chunk, attrs["WEIGHTS_0"])
                total_weighted_verts += len(weights)
                for w in weights:
                    if any(math.isnan(v) or math.isinf(v) for v in w):
                        nan_weights += 1
                    else:
                        s = sum(w)
                        if s < 0.98 or s > 1.02:
                            bad_weight_sums += 1

    violations = []
    warnings = []

    if not all_positions:
        violations.append("EMPTY_MESH")
        return {"file": fname, "pass": False, "violations": violations, "warnings": warnings, "metrics": {}}

    xs = [p[0] for p in all_positions]
    ys = [p[1] for p in all_positions]
    zs = [p[2] for p in all_positions]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    height = max(0.001, max_y - min_y)

    # Foot-slice analysis (0.00m .. 0.10m above sole min_y)
    foot_pts = [p for p in all_positions if (p[1] - min_y) <= 0.10]
    ankle_pts = [p for p in all_positions if 0.14 <= (p[1] - min_y) <= 0.28]

    def xz_radius_and_span(pts):
        if not pts:
            return 0.0, 0.0, 0.0
        px = [p[0] for p in pts]
        pz = [p[2] for p in pts]
        cx_ = 0.5 * (min(px) + max(px))
        cz_ = 0.5 * (min(pz) + max(pz))
        max_r = max(math.hypot(p[0] - cx_, p[2] - cz_) for p in pts)
        return max_r, max(px) - min(px), max(pz) - min(pz)

    r_foot, foot_sx, foot_sz = xz_radius_and_span(foot_pts)
    r_ankle, ankle_sx, ankle_sz = xz_radius_and_span(ankle_pts)

    # Loose island pedestal check
    islands = find_loose_islands(all_positions, all_indices)
    pedestal_islands = []
    for isl in islands:
        isl_min_rel_y = isl["min_xyz"][1] - min_y
        isl_max_rel_y = isl["max_xyz"][1] - min_y
        isl_span_xz = max(isl["span_x"], isl["span_z"])
        isl_min_xz = min(isl["span_x"], isl["span_z"])
        if (
            isl_min_rel_y <= 0.03
            and isl_max_rel_y <= 0.16
            and isl_span_xz >= 0.60
            and isl_min_xz >= 0.45
            and isl["verts"] >= 30
        ):
            pedestal_islands.append(isl)

    if stray_pedestal_names:
        violations.append(f"STRAY_PEDESTAL_OBJECT_OR_MATERIAL: {stray_pedestal_names}")

    if not is_quadruped and not is_weapon and not is_siege:
        if pedestal_islands:
            violations.append(
                f"LOOSE_PEDESTAL_ISLAND: {len(pedestal_islands)} low-Z floor plinth(s) span_xz={max(i['span_x'] for i in pedestal_islands):.3f}x{max(i['span_z'] for i in pedestal_islands):.3f}m"
            )
        foot_to_ankle_ratio = r_foot / max(0.12, r_ankle)
        if (r_foot > 0.46 and foot_to_ankle_ratio > 1.45) or r_foot > 0.90:
            violations.append(
                f"FUSED_FLOOR_PEDESTAL: r_foot={r_foot:.3f}m (span={foot_sx:.3f}x{foot_sz:.3f}m, r_ankle={r_ankle:.3f}m, ratio={foot_to_ankle_ratio:.2f})"
            )

    # Tightened ground-pivot check for characters/mounts: soles/hooves must sit in [-0.015, +0.015]
    if not is_weapon and not is_siege and (min_y < -GROUND_PIVOT_TOL_M or min_y > GROUND_PIVOT_TOL_M):
        violations.append(
            f"BAD_GROUND_PIVOT: min_y={min_y:+.4f}m (expected [{-GROUND_PIVOT_TOL_M:+.3f}, {GROUND_PIVOT_TOL_M:+.3f}])"
        )
    elif is_siege and (min_y < -0.05 or min_y > 0.05):
        violations.append(f"BAD_SIEGE_GROUND_PIVOT: min_y={min_y:+.4f}m (expected [-0.050, +0.050])")

    # 28-bone combat rig hierarchy & weights checks (enforced on ALL humanoids; zero silent statue exemptions!)
    broken_hierarchy = []
    if not is_quadruped and not is_weapon and not is_siege:
        missing_bones = sorted(REQUIRED_COMBAT_BONES - bone_names)
        if missing_bones:
            violations.append(f"MISSING_BONES: {missing_bones}")
        if len(bone_names) != EXPECTED_COMBAT_BONE_COUNT:
            violations.append(
                f"COMBAT_RIG_BONE_COUNT_MISMATCH: bones={len(bone_names)} (expected {EXPECTED_COMBAT_BONE_COUNT})"
            )
        # Verify parent-child bone ancestry
        for child_b, valid_ancestors in REQUIRED_BONE_ANCESTORS:
            if child_b not in bone_name_to_node:
                continue
            cur_idx = bone_name_to_node[child_b]
            anc_names = set()
            hop = 0
            while cur_idx in node_parents and hop < 12:
                cur_idx = node_parents[cur_idx]
                anc_names.add(nodes[cur_idx].get("name", ""))
                hop += 1
            if not any(va in anc_names for va in valid_ancestors):
                broken_hierarchy.append(f"{child_b}->expected({ '/'.join(valid_ancestors) })")
        if broken_hierarchy:
            violations.append(f"BROKEN_28BONE_HIERARCHY: {broken_hierarchy}")

    if nan_weights > 0:
        violations.append(f"NAN_VERTEX_WEIGHTS: {nan_weights}")
    if bad_weight_sums > max(5, int(total_weighted_verts * 0.005)):
        violations.append(f"UNNORMALIZED_WEIGHTS: {bad_weight_sums}/{total_weighted_verts}")

    # Material texture binding checks (baseColorTexture != null on every primary body/armor material)
    emissive_mats = []
    dark_glossy_mats = []
    missing_bct_mats = []
    textured_mat_count = 0
    for m_i, m in enumerate(materials):
        mname = m.get("name", f"mat_{m_i}")
        ef = m.get("emissiveFactor", [0.0, 0.0, 0.0])
        has_etex = "emissiveTexture" in m
        if has_etex or any(v > 0.05 for v in ef):
            emissive_mats.append({"name": mname, "emissiveFactor": ef, "hasEmissiveTex": has_etex})
        pbr = m.get("pbrMetallicRoughness", {})
        bc = pbr.get("baseColorFactor", [1.0, 1.0, 1.0, 1.0])
        met = pbr.get("metallicFactor", 1.0)
        rgh = pbr.get("roughnessFactor", 1.0)
        luma = 0.2126 * bc[0] + 0.7152 * bc[1] + 0.0722 * bc[2]
        bct = pbr.get("baseColorTexture")
        if isinstance(bct, dict) and bct.get("index") is not None:
            t_idx = bct["index"]
            if 0 <= t_idx < len(textures):
                src_idx = textures[t_idx].get("source")
                if src_idx is not None and 0 <= src_idx < len(images):
                    im = images[src_idx]
                    bv_idx = im.get("bufferView")
                    has_bytes = (
                        bv_idx is not None
                        and 0 <= bv_idx < len(buffer_views)
                        and buffer_views[bv_idx].get("byteLength", 0) > 0
                    )
                    if not has_bytes:
                        missing_bct_mats.append(f"{mname}(empty_bufferView)")
                    else:
                        textured_mat_count += 1
                    im_mime = im.get("mimeType", "")
                    if im_mime == "image/webp":
                        violations.append(f"UNSUPPORTED_WEBP_TEXTURE: mat={mname} img={src_idx}")
                else:
                    missing_bct_mats.append(f"{mname}(broken_source)")
            else:
                missing_bct_mats.append(f"{mname}(bad_tex_idx)")
        else:
            if mname.lower() not in NON_PRIMARY_MAT_NAMES:
                missing_bct_mats.append(f"{mname}(null_baseColorTexture)")
        if (met > 0.75 and rgh < 0.28) or (met > 0.75 and luma < 0.06):
            dark_glossy_mats.append({"name": mname, "metallic": met, "roughness": rgh, "luma": round(luma, 4)})

    if missing_bct_mats:
        violations.append(f"MISSING_PRIMARY_BASE_COLOR_TEXTURE: {missing_bct_mats}")
    if len(materials) > 0 and textured_mat_count == 0:
        violations.append(f"ZERO_TEXTURED_MATERIALS: 0/{len(materials)} materials have valid baseColorTexture")

    # 256x256 orthographic lit/albedo preview check
    # Characters/mounts/siege require >= 0.035; single-material PBR steel/leather weapons/parts require >= 0.018
    # (while still catching bright untextured white-clay regressions with mean_luma > 0.72 and std < 0.035).
    ortho = render_ortho_256_albedo_metrics(
        prim_batches, min_x, max_x, min_y, max_y, decoded_images
    )
    mean_rgb = ortho.get("albedo_mean_rgb", [0.0, 0.0, 0.0])
    mean_luma = 0.2126 * mean_rgb[0] + 0.7152 * mean_rgb[1] + 0.0722 * mean_rgb[2] if len(mean_rgb) == 3 else 0.0
    min_req_sd = 0.018 if (is_weapon and textured_mat_count > 0 and mean_luma <= 0.72) else MIN_ALBEDO_STD_DEV
    if ortho["albedo_std_dev"] < min_req_sd:
        violations.append(
            f"LOW_ALBEDO_STD_DEV_WHITE_CLAY: albedo_std_dev={ortho['albedo_std_dev']:.4f} < {min_req_sd:.3f} (mean_rgb={mean_rgb}, lit_std={ortho['lit_std_dev']:.4f})"
        )

    if emissive_mats:
        msg = f"EMISSIVE_MATERIAL_IN_GLB: {emissive_mats}"
        if strict_materials:
            violations.append(msg)
        else:
            warnings.append(msg)
    if dark_glossy_mats:
        warnings.append(f"DARK_GLOSSY_METAL_IN_GLB: {dark_glossy_mats}")

    return {
        "file": fname,
        "pass": len(violations) == 0,
        "violations": violations,
        "warnings": warnings,
        "metrics": {
            "verts": len(all_positions),
            "tris": len(all_indices) // 3,
            "bones": len(bone_names),
            "height_m": round(height, 3),
            "min_y_m": round(min_y, 4),
            "r_foot_m": round(r_foot, 4),
            "foot_span_xz_m": [round(foot_sx, 3), round(foot_sz, 3)],
            "r_ankle_m": round(r_ankle, 4),
            "loose_islands": len(islands),
            "pedestal_islands": len(pedestal_islands),
            "textured_materials": textured_mat_count,
            "total_materials": len(materials),
            "albedo_std_dev": ortho["albedo_std_dev"],
            "lit_std_dev": ortho["lit_std_dev"],
            "ortho_coverage_pct": ortho["coverage_pct"],
            "emissive_materials": len(emissive_mats),
            "dark_glossy_materials": len(dark_glossy_mats),
        },
    }


def main():
    args = sys.argv[1:]
    strict_mat = "--strict" in args
    json_out_path = None
    as_json_stdout = False
    paths = []

    i = 0
    while i < len(args):
        a = args[i]
        if a == "--json":
            if i + 1 < len(args) and not args[i + 1].startswith("--"):
                json_out_path = args[i + 1]
                i += 2
            else:
                as_json_stdout = True
                i += 1
        elif a.startswith("--json="):
            json_out_path = a.split("=", 1)[1]
            i += 1
        elif not a.startswith("--"):
            paths.append(a)
            i += 1
        else:
            i += 1

    if not paths:
        for scan_dir in (CHAR_DIR, WEAPON_DIR, MOUNT_DIR, SIEGE_DIR):
            if os.path.isdir(scan_dir):
                paths.extend(
                    os.path.join(scan_dir, f)
                    for f in sorted(os.listdir(scan_dir))
                    if f.lower().endswith(".glb")
                )

    results = [audit_character_glb(p, strict_materials=strict_mat) for p in paths]
    passed = sum(1 for r in results if r["pass"])
    failed = len(results) - passed
    summary = {
        "tool": "verify_mesh_and_rig_audit.py",
        "total": len(results),
        "passed": passed,
        "failed": failed,
        "all_pass": failed == 0,
        "results": results,
    }

    if json_out_path:
        os.makedirs(os.path.dirname(os.path.abspath(json_out_path)), exist_ok=True)
        with open(json_out_path, "w", encoding="utf-8") as fh:
            json.dump(summary, fh, indent=2)

    if as_json_stdout:
        print(json.dumps(summary, indent=2))
    else:
        print(f"=== verify_mesh_and_rig_audit.py: {passed}/{len(results)} PASS, {failed} FAIL ===")
        for r in results:
            m = r["metrics"]
            status = "PASS" if r["pass"] else "FAIL"
            print(
                f"[{status}] {r['file']:34s} | h={m.get('height_m', 0.0):.2f}m | min_y={m.get('min_y_m', 0.0):+.4f}m "
                f"| bones={m.get('bones', 0):2d} | tex={m.get('textured_materials', 0)}/{m.get('total_materials', 0)} "
                f"| alb_sd={m.get('albedo_std_dev', 0.0):.4f} | lit_sd={m.get('lit_std_dev', 0.0):.4f}"
            )
            for v in r["violations"]:
                print(f"       VIOLATION: {v}")
            for w in r["warnings"]:
                print(f"       WARN:      {w}")
    sys.exit(0 if failed == 0 else 1)


if __name__ == "__main__":
    main()

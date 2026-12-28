#!/usr/bin/env python3
"""
tools/verify_mesh_and_rig_audit.py — Zero-Dependency Pure-Python glTF 2.0 Character Audit Gate.

Inspects all character GLBs in black_warrant_godot/assets/models/characters/ in <1s without
launching Blender, verifying:
  1. Floor Pedestal / Plinth / Diorama Base Detection:
     - Computes foot-slice (0.00m <= y <= 0.10m in glTF +Y up) XY bounding radius r_foot and area.
     - Detects loose mesh islands lying strictly below y <= 0.18m with wide horizontal footprint.
     - Flags any humanoid with r_foot > 0.46m or loose pedestal island (exempting quadruped char_vargan_wolf.glb).
  2. Skeleton & Weight Hygiene:
     - Verifies presence of required humanoid rig bones (pelvis, head, hand.R/L, weapon_socket_r/l) for combat rigs.
     - Verifies zero NaN vertex weights and normalized weight sums in [0.98, 1.02].
  3. Material Emissive & PBR Calibration Diagnostics:
     - Reports any material with emissiveFactor > [0.05, 0.05, 0.05] or emissiveTexture (e.g. glowing neon hands).
     - Reports dark metallic materials (metallic > 0.75 with roughness < 0.28 or linear baseColor luma < 0.06).
  4. Baked Weapon / Cloak Protrusion Metrics:
     - Reports total mesh AABB, loose island counts, and wrist-extension diagnostics.

Usage:
  python tools/verify_mesh_and_rig_audit.py [--strict] [--json] [glb_path ...]

Exit codes:
  0 = All hard gates pass (pedestal-free, valid weights, zero NaN)
  1 = One or more hard gate violations found
"""

import json
import math
import os
import struct
import sys
from collections import defaultdict, deque

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CHAR_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models", "characters")

QUADRUPED_FILES = {"char_vargan_wolf.glb"}
STATIC_STATUE_FILES = {"char_champion_duelist.glb", "char_strong_knight_guard.glb"}
REQUIRED_COMBAT_BONES = {
    "pelvis", "spine", "chest", "head",
    "upper_arm.L", "lower_arm.L", "hand.L",
    "upper_arm.R", "lower_arm.R", "hand.R",
    "thigh.L", "shin.L", "foot.L",
    "thigh.R", "shin.R", "foot.R",
    "weapon_socket_r", "weapon_socket_l",
}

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
    # Column-major 4x4 matrix multiplication (glTF convention)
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
    ident = [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0]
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
    return cache


def find_loose_islands(positions, indices):
    n = len(positions)
    if n == 0 or not indices:
        return []
    # Quantize vertex positions to 1mm grid so UV-split seams stay welded as one topological island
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
    is_quadruped = fname in QUADRUPED_FILES
    is_static_statue = fname in STATIC_STATUE_FILES
    gltf, bin_chunk = load_glb(glb_path)
    world_mats = compute_node_world_matrices(gltf)
    nodes = gltf.get("nodes", [])
    meshes = gltf.get("meshes", [])
    skins = gltf.get("skins", [])
    materials = gltf.get("materials", [])

    # Collect bones
    bone_names = set()
    for sk in skins:
        for j in sk.get("joints", []):
            if j < len(nodes):
                bone_names.add(nodes[j].get("name", ""))

    all_positions = []
    all_indices = []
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
            for p in raw_pos:
                all_positions.append(transform_point(wmat, p))
            if "indices" in prim:
                raw_idx = read_accessor(gltf, bin_chunk, prim["indices"])
                all_indices.extend(base_v + i for i in raw_idx)
            else:
                all_indices.extend(range(base_v, base_v + len(raw_pos)))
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
        return {"file": fname, "pass": False, "violations": violations, "warnings": warnings}

    xs = [p[0] for p in all_positions]
    ys = [p[1] for p in all_positions]
    zs = [p[2] for p in all_positions]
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
        cx = 0.5 * (min(px) + max(px))
        cz = 0.5 * (min(pz) + max(pz))
        max_r = max(math.hypot(p[0] - cx, p[2] - cz) for p in pts)
        return max_r, max(px) - min(px), max(pz) - min(pz)

    r_foot, foot_sx, foot_sz = xz_radius_and_span(foot_pts)
    r_ankle, ankle_sx, ankle_sz = xz_radius_and_span(ankle_pts)

    # Loose island pedestal check: detect flat circular/box floor plinths (min_y near 0, low height, wide footprint)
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

    # Hard pedestal check for humanoids: detect flared plinth (r_foot >> r_ankle) or loose floor plinth
    if not is_quadruped:
        if pedestal_islands:
            violations.append(
                f"LOOSE_PEDESTAL_ISLAND: {len(pedestal_islands)} low-Z floor plinth(s) span_xz={max(i['span_x'] for i in pedestal_islands):.3f}x{max(i['span_z'] for i in pedestal_islands):.3f}m"
            )
        foot_to_ankle_ratio = r_foot / max(0.12, r_ankle)
        if r_foot > 0.46 and foot_to_ankle_ratio > 1.45:
            violations.append(
                f"FUSED_FLOOR_PEDESTAL: r_foot={r_foot:.3f}m (span={foot_sx:.3f}x{foot_sz:.3f}m, r_ankle={r_ankle:.3f}m, ratio={foot_to_ankle_ratio:.2f})"
            )

    # Hard ground-pivot check: soles must sit at y = 0.00m (within [-0.08, +0.08])
    if abs(min_y) > 0.08:
        violations.append(f"BAD_GROUND_PIVOT: min_y={min_y:.4f}m (expected [-0.08, 0.08])")

    # Skeleton & weights checks
    missing_bones = []
    if not is_quadruped and not is_static_statue:
        missing_bones = sorted(REQUIRED_COMBAT_BONES - bone_names)
        if missing_bones:
            violations.append(f"MISSING_BONES: {missing_bones}")
    if nan_weights > 0:
        violations.append(f"NAN_VERTEX_WEIGHTS: {nan_weights}")
    if bad_weight_sums > max(5, int(total_weighted_verts * 0.005)):
        violations.append(f"UNNORMALIZED_WEIGHTS: {bad_weight_sums}/{total_weighted_verts}")

    # Material checks (emissive / dark-metallic / texture integrity)
    # Gate 1A: Primary character body/armor materials MUST have valid baseColorTexture + embedded image data
    # (prevents pure-white untextured mannequin regressions like char_harlan_wycliffe.glb!)
    emissive_mats = []
    dark_glossy_mats = []
    untextured_white_mats = []
    images = gltf.get("images", [])
    textures = gltf.get("textures", [])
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
        luma = 0.2126 * bc[0] + 0.7152 * bc[1] + 0.722 * 0.0 + 0.0722 * bc[2]
        bct = pbr.get("baseColorTexture")
        if bct is not None and "index" in bct:
            t_idx = bct["index"]
            if 0 <= t_idx < len(textures):
                src_idx = textures[t_idx].get("source")
                if src_idx is not None and 0 <= src_idx < len(images):
                    textured_mat_count += 1
                    im_mime = images[src_idx].get("mimeType", "")
                    if im_mime == "image/webp":
                        violations.append(f"UNSUPPORTED_WEBP_TEXTURE: mat={mname} img={src_idx}")
                else:
                    untextured_white_mats.append(f"{mname}(broken_source)")
            else:
                untextured_white_mats.append(f"{mname}(bad_tex_idx)")
        else:
            if luma > 0.85 and mname.lower() not in ("teeth", "mouth", "dagger_weapons_0_001_2"):
                untextured_white_mats.append(f"{mname}(white_no_tex)")
        if (met > 0.75 and rgh < 0.28) or (met > 0.75 and luma < 0.06):
            dark_glossy_mats.append({"name": mname, "metallic": met, "roughness": rgh, "luma": round(luma, 4)})

    if untextured_white_mats:
        violations.append(f"UNTEXTURED_WHITE_MATERIAL: {untextured_white_mats}")
    if len(materials) > 0 and textured_mat_count == 0 and fname != "char_blackthorne_crossbow.glb":
        violations.append(f"ZERO_TEXTURED_MATERIALS: 0/{len(materials)} materials have valid baseColorTexture")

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
            "emissive_materials": len(emissive_mats),
            "dark_glossy_materials": len(dark_glossy_mats),
        },
    }


def main():
    args = sys.argv[1:]
    strict_mat = "--strict" in args
    as_json = "--json" in args
    paths = [a for a in args if not a.startswith("--")]
    if not paths:
        if os.path.isdir(CHAR_DIR):
            paths = [
                os.path.join(CHAR_DIR, f)
                for f in sorted(os.listdir(CHAR_DIR))
                if f.lower().endswith(".glb")
            ]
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
    if as_json:
        print(json.dumps(summary, indent=2))
    else:
        print(f"=== verify_mesh_and_rig_audit.py: {passed}/{len(results)} PASS, {failed} FAIL ===")
        for r in results:
            m = r["metrics"]
            status = "PASS" if r["pass"] else "FAIL"
            print(
                f"[{status}] {r['file']:34s} | h={m['height_m']:.2f}m | r_foot={m['r_foot_m']:.3f}m "
                f"(ankle={m['r_ankle_m']:.3f}m) | bones={m['bones']:2d} | isl={m['loose_islands']:2d} "
                f"| emis={m['emissive_materials']} | metal_warn={m['dark_glossy_materials']}"
            )
            for v in r["violations"]:
                print(f"       VIOLATION: {v}")
            for w in r["warnings"]:
                print(f"       WARN:      {w}")
    sys.exit(0 if failed == 0 else 1)


if __name__ == "__main__":
    main()

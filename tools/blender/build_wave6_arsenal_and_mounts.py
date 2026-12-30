#!/usr/bin/env python3
"""
tools/blender/build_wave6_arsenal_and_mounts.py
Sequential Blender 5.3 Wave 6 Asset Pipeline:
  - 11 sculpted PBR combat weapons & shields -> black_warrant_godot/assets/models/weapons/*.glb
  - 12 modular smithing socket GLBs          -> black_warrant_godot/assets/models/weapons/*.glb
  -  3 culturally distinct rigged mounts     -> black_warrant_godot/assets_3d/mounts/*.glb
       (derived from CC-BY-4.0 mortuus_destrier.glb by naminoff + CC0 Poly Haven PBR)
  -  3 sculpted PBR siege engines            -> black_warrant_godot/assets_3d/siege/*.glb

Strict Contract:
  - METRIC unit system (scale_length = 1.0)
  - Weapons/Parts: origin (0,0,0) at grip/socket, blade/barrel along -Y (Godot -Z)
  - Mounts/Siege:  grounded at min Z = 0.0 (glTF min Y = 0.0), facing -Y (Godot -Z)
  - Export: uncompressed +Y Up GLB, export_draco_mesh_compression_enable=False,
            export_image_format='JPEG', <= 1024px textures (from CC0 Poly Haven PBR maps)
  - Mounts: 25-bone quadruped armature, <= 4 normalized weights/vertex,
            5 NLA gait actions: idle, walk, trot, canter, gallop.

Run strictly as a SINGLE sequential Blender 5.3 process:
  "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" --background --python tools/blender/build_wave6_arsenal_and_mounts.py -- --pbr-dir ../_ref/pbr
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[2]
WEAPONS_OUT = REPO_ROOT / "black_warrant_godot" / "assets" / "models" / "weapons"
MOUNTS_OUT = REPO_ROOT / "black_warrant_godot" / "assets_3d" / "mounts"
SIEGE_OUT = REPO_ROOT / "black_warrant_godot" / "assets_3d" / "siege"
DESTRIER_SRC = MOUNTS_OUT / "mortuus_destrier.glb"


def parse_args() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--pbr-dir", type=str, default=str(REPO_ROOT.parent / "_ref" / "pbr"))
    p.add_argument("--only", type=str, default="all", help="all,weapons,parts,mounts,siege")
    p.add_argument("--report", type=str, default=str(REPO_ROOT / "scratch" / "wave6_blender_report.json"))
    return p.parse_args(argv)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.fps = 30


# ---------------------------------------------------------------------------
# CC0 Poly Haven PBR Material Library
# ---------------------------------------------------------------------------
_TEX_CACHE: Dict[str, bpy.types.Image] = {}


def _load_image(path: Path, colorspace: str) -> Optional[bpy.types.Image]:
    if not path.exists():
        return None
    key = f"{path.resolve()}::{colorspace}"
    if key in _TEX_CACHE:
        try:
            _ = _TEX_CACHE[key].name
            return _TEX_CACHE[key]
        except ReferenceError:
            pass
    img = bpy.data.images.load(str(path), check_existing=False)
    img.colorspace_settings.name = colorspace
    _TEX_CACHE[key] = img
    return img


def make_pbr_mat(
    name: str,
    pbr_dir: Path,
    slot: str,
    tint: Tuple[float, float, float] = (1.0, 1.0, 1.0),
    metallic: float = 0.0,
    rough_mult: float = 1.0,
    uv_scale: float = 1.0,
    normal_strength: float = 0.85,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (650, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (300, 0)
    bsdf.inputs["Metallic"].default_value = metallic
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-800, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-600, 0)
    mapping.inputs["Scale"].default_value = (uv_scale, uv_scale, uv_scale)
    nt.links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])

    slot_dir = pbr_dir / slot
    albedo_path = slot_dir / "albedo.jpg"
    rough_path = slot_dir / "rough.jpg"
    normal_path = slot_dir / "normal.jpg"

    # Base color (multiply CC0 scanned texture with subtle culture tint)
    img_col = _load_image(albedo_path, "sRGB")
    if col_ok := (img_col is not None):
        tex_col = nt.nodes.new("ShaderNodeTexImage")
        tex_col.location = (-320, 260)
        tex_col.image = img_col
        nt.links.new(mapping.outputs["Vector"], tex_col.inputs["Vector"])
        nt.links.new(tex_col.outputs["Color"], bsdf.inputs["Base Color"])
        # Use Blender's glTF baseColorFactor cleanly via base color node when tint is present? No, leave raw rich CC0 albedo texture directly so JPEG stays tiny!
    else:
        bsdf.inputs["Base Color"].default_value = (tint[0] * 0.5, tint[1] * 0.5, tint[2] * 0.5, 1.0)

    # Roughness
    img_r = _load_image(rough_path, "Non-Color")
    if img_r is not None:
        tex_r = nt.nodes.new("ShaderNodeTexImage")
        tex_r.location = (-320, -20)
        tex_r.image = img_r
        nt.links.new(mapping.outputs["Vector"], tex_r.inputs["Vector"])
        # Ensure baseColorTexture exports directly as compact JPEG
        if abs(rough_mult - 1.0) > 0.02:
            bsdf.inputs["Roughness"].default_value = max(0.18, min(0.95, 0.58 * rough_mult))
        nt.links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])
    else:
        bsdf.inputs["Roughness"].default_value = max(0.15, min(0.95, 0.55 * rough_mult))

    # Normal map
    img_n = _load_image(normal_path, "Non-Color")
    if img_n is not None:
        tex_n = nt.nodes.new("ShaderNodeTexImage")
        tex_n.location = (-320, -300)
        tex_n.image = img_n
        nt.links.new(mapping.outputs["Vector"], tex_n.inputs["Vector"])
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.location = (40, -300)
        nmap.inputs["Strength"].default_value = normal_strength
        nt.links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def build_material_palette(pbr_dir: Path) -> Dict[str, bpy.types.Material]:
    _TEX_CACHE.clear()
    # Pick best available slots safely
    has_brushed = (pbr_dir / "brushed_steel" / "albedo.jpg").exists()
    has_crimson = (pbr_dir / "crimson_leather" / "albedo.jpg").exists()
    has_wool = (pbr_dir / "wool" / "albedo.jpg").exists()
    has_rough_wood = (pbr_dir / "rough_wood" / "albedo.jpg").exists()

    return {
        "steel": make_pbr_mat(
            "M_Steel_Bright", pbr_dir,
            "brushed_steel" if has_brushed else "steel",
            tint=(0.95, 0.97, 1.0), metallic=0.86, rough_mult=0.62, uv_scale=2.2, normal_strength=0.6,
        ),
        "steel_dark": make_pbr_mat(
            "M_Steel_Forged", pbr_dir,
            "steel", tint=(0.68, 0.70, 0.74), metallic=0.82, rough_mult=0.78, uv_scale=2.4, normal_strength=0.8,
        ),
        "iron": make_pbr_mat(
            "M_Iron_Wrought", pbr_dir,
            "iron", tint=(0.48, 0.46, 0.44), metallic=0.78, rough_mult=0.88, uv_scale=2.0, normal_strength=0.95,
        ),
        "brass": make_pbr_mat(
            "M_Brass_Antique", pbr_dir,
            "brushed_steel" if has_brushed else "steel",
            tint=(1.0, 0.77, 0.34), metallic=0.88, rough_mult=0.68, uv_scale=2.5, normal_strength=0.55,
        ),
        "dark_wood": make_pbr_mat(
            "M_Oak_Dark", pbr_dir,
            "dark_wood", tint=(0.82, 0.72, 0.62), metallic=0.0, rough_mult=0.95, uv_scale=1.8, normal_strength=0.85,
        ),
        "ash_wood": make_pbr_mat(
            "M_Ash_Haft", pbr_dir,
            "ash_wood", tint=(0.96, 0.88, 0.76), metallic=0.0, rough_mult=0.90, uv_scale=2.2, normal_strength=0.75,
        ),
        "planks": make_pbr_mat(
            "M_Timber_Planks", pbr_dir,
            "planks", tint=(0.85, 0.78, 0.68), metallic=0.0, rough_mult=1.0, uv_scale=1.2, normal_strength=0.95,
        ),
        "rough_timber": make_pbr_mat(
            "M_Siege_Timber", pbr_dir,
            "rough_wood" if has_rough_wood else "dark_wood",
            tint=(0.76, 0.66, 0.56), metallic=0.0, rough_mult=1.05, uv_scale=1.5, normal_strength=1.0,
        ),
        "leather": make_pbr_mat(
            "M_Leather_Brown", pbr_dir,
            "leather", tint=(0.88, 0.72, 0.58), metallic=0.0, rough_mult=0.88, uv_scale=3.0, normal_strength=0.85,
        ),
        "leather_dark": make_pbr_mat(
            "M_Leather_Dark", pbr_dir,
            "leather", tint=(0.42, 0.34, 0.28), metallic=0.0, rough_mult=0.92, uv_scale=3.2, normal_strength=0.9,
        ),
        "crimson": make_pbr_mat(
            "M_Crimson_Caparison", pbr_dir,
            "wool" if has_wool else "leather",
            tint=(0.76, 0.22, 0.20), metallic=0.0, rough_mult=0.95, uv_scale=2.4, normal_strength=0.78,
        ),
        "wool_dark": make_pbr_mat(
            "M_Wool_BlackBanner", pbr_dir,
            "wool" if has_wool else "linen",
            tint=(0.30, 0.31, 0.34), metallic=0.0, rough_mult=1.05, uv_scale=3.5, normal_strength=0.8,
        ),
        "wool_slate": make_pbr_mat(
            "M_Wool_Steppe", pbr_dir,
            "wool" if has_wool else "linen",
            tint=(0.68, 0.56, 0.36), metallic=0.0, rough_mult=1.05, uv_scale=3.2, normal_strength=0.8,
        ),
        "linen": make_pbr_mat(
            "M_Linen_Hemp", pbr_dir,
            "linen", tint=(0.90, 0.84, 0.72), metallic=0.0, rough_mult=1.08, uv_scale=2.8, normal_strength=0.85,
        ),
        "stone_ballast": make_pbr_mat(
            "M_Ballast_IronStone", pbr_dir,
            "iron", tint=(0.56, 0.55, 0.52), metallic=0.15, rough_mult=1.1, uv_scale=2.5, normal_strength=1.0,
        ),
    }


# ---------------------------------------------------------------------------
# Geometry & UV Helpers
# ---------------------------------------------------------------------------
def finish_mesh(bm: bmesh.types.BMesh, name: str, mat: bpy.types.Material, smooth: bool = False, uv_scale: float = 1.0) -> bpy.types.Object:
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv_layer = bm.loops.layers.uv.verify()
    # Triplanar box UV projection in object metric space for crisp, distortion-free PBR tiling
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x, co.y
            elif ax >= ay:
                u, v = co.y, co.z
            else:
                u, v = co.x, co.z
            loop[uv_layer].uv = (u * uv_scale + 0.5, v * uv_scale + 0.5)

    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for poly in me.polygons:
            poly.use_smooth = True
    me.materials.append(mat)
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    return obj


def add_loft(
    bm: bmesh.types.BMesh,
    sections: List[List[Tuple[float, float, float]]],
    closed_loop: bool = True,
    cap_start: bool = True,
    cap_end: bool = True,
) -> None:
    rings: List[List[bmesh.types.BMVert]] = []
    for sec in sections:
        ring = [bm.verts.new(Vector(p)) for p in sec]
        rings.append(ring)
    n = len(rings[0])
    for ri in range(len(rings) - 1):
        r0, r1 = rings[ri], rings[ri + 1]
        count = n if closed_loop else n - 1
        for i in range(count):
            j = (i + 1) % n
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    if cap_start and closed_loop and n >= 3:
        bm.faces.new(list(reversed(rings[0])))
    if cap_end and closed_loop and n >= 3:
        bm.faces.new(rings[-1])


def ring_pts_y(y: float, rx: float, rz: float, segs: int = 12, x_off: float = 0.0, z_off: float = 0.0) -> List[Tuple[float, float, float]]:
    pts = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        pts.append((x_off + math.cos(a) * rx, y, z_off + math.sin(a) * rz))
    return pts


def diamond_pts_y(y: float, half_w: float, half_t: float, x_off: float = 0.0, z_off: float = 0.0, fuller: float = 0.0) -> List[Tuple[float, float, float]]:
    if fuller > 0.0:
        fw = half_w * 0.28
        ft = half_t * (1.0 - fuller)
        return [
            (x_off, y, z_off + half_w),
            (x_off + half_t, y, z_off + fw),
            (x_off + ft, y, z_off),
            (x_off + half_t, y, z_off - fw),
            (x_off, y, z_off - half_w),
            (x_off - half_t, y, z_off - fw),
            (x_off - ft, y, z_off),
            (x_off - half_t, y, z_off + fw),
        ]
    return [
        (x_off, y, z_off + half_w),
        (x_off + half_t, y, z_off),
        (x_off, y, z_off - half_w),
        (x_off - half_t, y, z_off),
    ]


def add_cylinder_between(bm: bmesh.types.BMesh, p0: Vector, p1: Vector, r0: float, r1: float, segs: int = 10, cap: bool = True) -> None:
    vec = p1 - p0
    length = vec.length
    if length < 1e-5:
        return
    z_axis = vec.normalized()
    up = Vector((0, 0, 1)) if abs(z_axis.z) < 0.92 else Vector((1, 0, 0))
    x_axis = up.cross(z_axis).normalized()
    y_axis = z_axis.cross(x_axis).normalized()
    ring0 = []
    ring1 = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        ca, sa = math.cos(a), math.sin(a)
        dir_v = x_axis * ca + y_axis * sa
        ring0.append(bm.verts.new(p0 + dir_v * r0))
        ring1.append(bm.verts.new(p1 + dir_v * r1))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i]))
    if cap:
        bm.faces.new(list(reversed(ring0)))
        bm.faces.new(ring1)


def add_box(bm: bmesh.types.BMesh, center: Tuple[float, float, float], size: Tuple[float, float, float], rot_deg: Tuple[float, float, float] = (0, 0, 0), bevel: float = 0.0) -> None:
    mat = Matrix.Translation(Vector(center)) @ Euler([math.radians(a) for a in rot_deg], "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=mat)
    if bevel > 0.0:
        verts = res["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)


def add_prism_beam(bm: bmesh.types.BMesh, p0: Vector, p1: Vector, w: float, h: float) -> None:
    vec = p1 - p0
    if vec.length < 1e-5:
        return
    z_axis = vec.normalized()
    up = Vector((0, 0, 1)) if abs(z_axis.z) < 0.92 else Vector((1, 0, 0))
    x_axis = up.cross(z_axis).normalized()
    y_axis = z_axis.cross(x_axis).normalized()
    hw, hh = w * 0.5, h * 0.5
    corners = [(-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)]
    r0 = [bm.verts.new(p0 + x_axis * cx + y_axis * cy) for cx, cy in corners]
    r1 = [bm.verts.new(p1 + x_axis * cx + y_axis * cy) for cx, cy in corners]
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    bm.faces.new(list(reversed(r0)))
    bm.faces.new(r1)


def add_uv_sphere(bm: bmesh.types.BMesh, center: Tuple[float, float, float], radii: Tuple[float, float, float], segs: int = 12, rings: int = 8) -> None:
    mat = Matrix.Translation(Vector(center)) @ Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0, matrix=mat)


def add_rivets_along_arc(bm: bmesh.types.BMesh, pts: List[Vector], radius: float = 0.008) -> None:
    for p in pts:
        add_uv_sphere(bm, (p.x, p.y, p.z), (radius, radius, radius), segs=6, rings=4)


def join_and_export(objs: List[bpy.types.Object], out_path: Path, ground_z0: bool = False) -> Dict:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    merged = bpy.context.view_layer.objects.active
    merged.name = out_path.stem
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    if ground_z0:
        min_z = min(v.co.z for v in merged.data.vertices)
        if abs(min_z) > 1e-5:
            for v in merged.data.vertices:
                v.co.z -= min_z
            merged.data.update()

    # Compute metrics
    xs = [v.co.x for v in merged.data.vertices]
    ys = [v.co.y for v in merged.data.vertices]
    zs = [v.co.z for v in merged.data.vertices]
    tri_count = sum(max(0, len(p.vertices) - 2) for p in merged.data.polygons)

    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_draco_mesh_compression_enable=False,
    )
    return {
        "file": out_path.name,
        "bytes": out_path.stat().st_size,
        "verts": len(merged.data.vertices),
        "tris": tri_count,
        "materials": len(merged.data.materials),
        "bbox_blender_min": [round(min(xs), 4), round(min(ys), 4), round(min(zs), 4)],
        "bbox_blender_max": [round(max(xs), 4), round(max(ys), 4), round(max(zs), 4)],
    }


# ---------------------------------------------------------------------------
# A. 11 Sculpted PBR Combat Weapons & Shields (grip at 0,0,0, forward along -Y)
# ---------------------------------------------------------------------------
def build_warbow(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # Laminated recurve stave curving back toward +Y from grip at (0,0,0), limbs extending +/-Z
    bm_wood = bmesh.new()
    secs = []
    n_steps = 25
    for i in range(n_steps):
        t = (i / (n_steps - 1)) * 2.0 - 1.0  # -1..1
        z = t * 0.84
        # Classic recurve bow curve: handle near y=0, belly curves +Y, tips reflex forward -Y
        y = 0.24 * (t ** 2) - 0.14 * (max(0.0, abs(t) - 0.68) / 0.32) ** 1.6
        rx = 0.020 * (1.0 - 0.58 * abs(t))
        ry = 0.017 * (1.0 - 0.52 * abs(t))
        pts = []
        for s in range(10):
            a = 2.0 * math.pi * s / 10
            # Flatter belly face facing -Y
            sy = ry * math.sin(a) * (0.72 if math.sin(a) < 0 else 1.15)
            pts.append((rx * math.cos(a), y + sy, z))
        secs.append(pts)
    add_loft(bm_wood, secs, closed_loop=True)
    objs.append(finish_mesh(bm_wood, "BowStave", mats["ash_wood"], smooth=True, uv_scale=2.8))

    # Leather riser grip at (0,0,0)
    bm_grip = bmesh.new()
    g_secs = []
    for i in range(9):
        t = (i / 8.0) * 2.0 - 1.0
        z = t * 0.105
        r = 0.022 + 0.002 * math.cos(t * math.pi * 6)
        g_secs.append([(r * math.cos(a), r * 0.88 * math.sin(a), z) for a in [2 * math.pi * k / 12 for k in range(12)]])
    add_loft(bm_grip, g_secs)
    objs.append(finish_mesh(bm_grip, "BowGrip", mats["leather"], smooth=True, uv_scale=6.0))

    # Brass reinforcement bands & horn nocks
    bm_brass = bmesh.new()
    for z_pos in (-0.11, 0.11, -0.58, 0.58):
        t = z_pos / 0.84
        y_pos = 0.24 * (t ** 2) - 0.14 * (max(0.0, abs(t) - 0.68) / 0.32) ** 1.6
        add_box(bm_brass, (0.0, y_pos, z_pos), (0.036 * (1 - 0.45 * abs(t)), 0.030 * (1 - 0.42 * abs(t)), 0.016), bevel=0.002)
    for sign in (-1.0, 1.0):
        add_cylinder_between(bm_brass, Vector((0, 0.10, sign * 0.82)), Vector((0, 0.085, sign * 0.88)), 0.009, 0.004, segs=8)
    objs.append(finish_mesh(bm_brass, "BowBrass", mats["brass"], smooth=True, uv_scale=4.0))

    # Braided bowstring between nocks
    bm_str = bmesh.new()
    add_cylinder_between(bm_str, Vector((0, 0.105, -0.84)), Vector((0, 0.105, 0.84)), 0.0028, 0.0028, segs=6)
    objs.append(finish_mesh(bm_str, "BowString", mats["linen"], smooth=False, uv_scale=5.0))
    return objs


def build_arrow_quiver(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    bm_l = bmesh.new()
    # Quiver body extending from (0,0,0) center backward/down slightly, mouth pointing -Y
    secs = [
        ring_pts_y(-0.28, 0.078, 0.056, segs=16),
        ring_pts_y(-0.22, 0.072, 0.052, segs=16),
        ring_pts_y(0.0, 0.064, 0.048, segs=16),
        ring_pts_y(0.24, 0.052, 0.040, segs=16),
        ring_pts_y(0.30, 0.046, 0.036, segs=16),
    ]
    add_loft(bm_l, secs)
    objs.append(finish_mesh(bm_l, "QuiverBody", mats["leather"], smooth=True, uv_scale=3.2))

    # Embossed dark leather rim & straps
    bm_trim = bmesh.new()
    add_loft(bm_trim, [ring_pts_y(-0.295, 0.084, 0.062, 16), ring_pts_y(-0.255, 0.082, 0.060, 16)])
    add_loft(bm_trim, [ring_pts_y(0.24, 0.058, 0.046, 16), ring_pts_y(0.31, 0.052, 0.042, 16)])
    add_box(bm_trim, (0.0, -0.02, 0.058), (0.022, 0.36, 0.012), bevel=0.002)
    objs.append(finish_mesh(bm_trim, "QuiverTrim", mats["leather_dark"], smooth=True, uv_scale=4.0))

    # Brass rings
    bm_b = bmesh.new()
    for yp in (-0.18, 0.16):
        add_box(bm_b, (0.0, yp, 0.064), (0.030, 0.014, 0.016), bevel=0.002)
    objs.append(finish_mesh(bm_b, "QuiverBrass", mats["brass"], smooth=True, uv_scale=5.0))

    # 7 arrows inside with shafts + broadheads + split fletching
    bm_shaft = bmesh.new()
    bm_fletch = bmesh.new()
    bm_head = bmesh.new()
    offsets = [(0, 0), (-0.032, 0.014), (0.032, 0.012), (-0.024, -0.022), (0.026, -0.020), (-0.046, -0.004), (0.044, -0.006)]
    for idx, (ox, oz) in enumerate(offsets):
        y_top = -0.52 - (idx % 3) * 0.025
        add_cylinder_between(bm_shaft, Vector((ox, 0.22, oz)), Vector((ox * 1.15, y_top, oz * 1.15)), 0.0042, 0.0042, segs=6)
        # Fletching vanes near tail (-Y opening)
        for v_ang in (0.0, 2.094, 4.188):
            vx, vz = math.cos(v_ang), math.sin(v_ang)
            v0 = bm_fletch.verts.new(Vector((ox * 1.12, y_top + 0.025, oz * 1.12)))
            v1 = bm_fletch.verts.new(Vector((ox * 1.12 + vx * 0.014, y_top + 0.045, oz * 1.12 + vz * 0.014)))
            v2 = bm_fletch.verts.new(Vector((ox * 1.12 + vx * 0.011, y_top + 0.125, oz * 1.12 + vz * 0.011)))
            v3 = bm_fletch.verts.new(Vector((ox * 1.12, y_top + 0.132, oz * 1.12)))
            bm_fletch.faces.new((v0, v1, v2, v3))
        # Hint of steel head collar visible inside
        add_cylinder_between(bm_head, Vector((ox * 1.15, y_top - 0.002, oz * 1.15)), Vector((ox * 1.15, y_top + 0.012, oz * 1.15)), 0.005, 0.005, segs=6)
    objs.append(finish_mesh(bm_shaft, "QuiverArrows", mats["ash_wood"], smooth=False, uv_scale=4.0))
    objs.append(finish_mesh(bm_fletch, "QuiverFletch", mats["linen"], smooth=False, uv_scale=6.0))
    objs.append(finish_mesh(bm_head, "QuiverNocks", mats["steel_dark"], smooth=False, uv_scale=5.0))
    return objs


def build_cavalry_lance(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # Fluted ash shaft: butt at +0.62, tip at -2.35 (3.0m total!)
    bm_wood = bmesh.new()
    secs = [
        ring_pts_y(0.62, 0.022, 0.022, 12),
        ring_pts_y(0.18, 0.030, 0.030, 12),
        ring_pts_y(-0.14, 0.025, 0.025, 12),
        ring_pts_y(-0.22, 0.034, 0.034, 12),
        ring_pts_y(-1.25, 0.024, 0.024, 12),
        ring_pts_y(-2.12, 0.015, 0.015, 12),
    ]
    add_loft(bm_wood, secs)
    objs.append(finish_mesh(bm_wood, "LanceShaft", mats["ash_wood"], smooth=True, uv_scale=1.6))

    # Leather grip at (0,0,0)
    bm_grip = bmesh.new()
    add_loft(bm_grip, [ring_pts_y(0.14, 0.029, 0.029, 14), ring_pts_y(-0.14, 0.028, 0.028, 14)])
    objs.append(finish_mesh(bm_grip, "LanceGrip", mats["leather"], smooth=True, uv_scale=6.0))

    # Conical steel vamplate handguard + diamond lance head + butt ferrule
    bm_steel = bmesh.new()
    add_loft(bm_steel, [
        ring_pts_y(-0.15, 0.028, 0.028, 16),
        ring_pts_y(-0.18, 0.095, 0.095, 16),
        ring_pts_y(-0.28, 0.038, 0.038, 16),
        ring_pts_y(-0.34, 0.032, 0.032, 16),
    ])
    # Lance socket + diamond blade tip
    add_loft(bm_steel, [
        ring_pts_y(-2.06, 0.017, 0.017, 10),
        ring_pts_y(-2.14, 0.019, 0.019, 10),
    ])
    add_loft(bm_steel, [
        diamond_pts_y(-2.14, 0.024, 0.016),
        diamond_pts_y(-2.22, 0.028, 0.017),
        diamond_pts_y(-2.46, 0.002, 0.002),
    ])
    objs.append(finish_mesh(bm_steel, "LanceSteel", mats["steel"], smooth=False, uv_scale=3.0))

    bm_brass = bmesh.new()
    add_loft(bm_brass, [ring_pts_y(0.62, 0.024, 0.024, 12), ring_pts_y(0.56, 0.026, 0.026, 12)])
    add_loft(bm_brass, [ring_pts_y(-0.145, 0.033, 0.033, 16), ring_pts_y(-0.16, 0.035, 0.035, 16)])
    objs.append(finish_mesh(bm_brass, "LanceBrass", mats["brass"], smooth=True, uv_scale=4.0))

    # Small swallowtail dark pennant fluttering slightly back from socket
    bm_pen = bmesh.new()
    v = [
        bm_pen.verts.new(Vector((0.0, -2.02, -0.018))),
        bm_pen.verts.new(Vector((0.0, -1.96, -0.018))),
        bm_pen.verts.new(Vector((0.018, -1.70, -0.085))),
        bm_pen.verts.new(Vector((0.005, -1.80, -0.14))),
        bm_pen.verts.new(Vector((0.018, -1.62, -0.19))),
        bm_pen.verts.new(Vector((-0.010, -1.82, -0.17))),
    ]
    bm_pen.faces.new((v[0], v[1], v[2], v[3]))
    bm_pen.faces.new((v[0], v[3], v[5]))
    bm_pen.faces.new((v[2], v[3], v[4]))
    bmesh.ops.solidify(bm_pen, geom=list(bm_pen.faces), thickness=0.004)
    objs.append(finish_mesh(bm_pen, "LancePennon", mats["wool_dark"], smooth=True, uv_scale=4.0))
    return objs


def build_warhammer(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # 0.78m ash haft (pommel +0.20, head at -0.52)
    bm_w = bmesh.new()
    add_loft(bm_w, [
        ring_pts_y(0.18, 0.016, 0.020, 12),
        ring_pts_y(-0.14, 0.015, 0.019, 12),
        ring_pts_y(-0.56, 0.019, 0.024, 12),
    ])
    objs.append(finish_mesh(bm_w, "HammerHaft", mats["dark_wood"], smooth=True, uv_scale=3.0))

    bm_l = bmesh.new()
    add_loft(bm_l, [ring_pts_y(0.12, 0.019, 0.023, 12), ring_pts_y(-0.11, 0.018, 0.022, 12)])
    objs.append(finish_mesh(bm_l, "HammerGrip", mats["leather"], smooth=True, uv_scale=6.0))

    # Iron langets + toothed hammer poll + curved armor-piercing beak + top diamond spike
    bm_s = bmesh.new()
    add_box(bm_s, (0.0, -0.52, 0.0), (0.044, 0.056, 0.068), bevel=0.004)
    # Langet straps down shaft sides
    add_box(bm_s, (0.021, -0.34, 0.0), (0.005, 0.34, 0.016), bevel=0.001)
    add_box(bm_s, (-0.021, -0.34, 0.0), (0.005, 0.34, 0.016), bevel=0.001)
    # Hammer head facing +Z with 4 pyramid prongs
    add_box(bm_s, (0.0, -0.52, 0.056), (0.042, 0.042, 0.050), bevel=0.003)
    for sx in (-0.013, 0.013):
        for sy in (-0.013, 0.013):
            add_cylinder_between(bm_s, Vector((sx, -0.52 + sy, 0.078)), Vector((sx * 1.15, -0.52 + sy * 1.15, 0.098)), 0.008, 0.0015, segs=4)
    # Curved armor-piercing fluke facing -Z
    beak_secs = [
        [(0.016, -0.50, -0.028), (-0.016, -0.50, -0.028), (-0.014, -0.542, -0.028), (0.014, -0.542, -0.028)],
        [(0.012, -0.49, -0.075), (-0.012, -0.49, -0.075), (-0.010, -0.522, -0.075), (0.010, -0.522, -0.075)],
        [(0.003, -0.455, -0.145), (-0.003, -0.455, -0.145), (-0.002, -0.468, -0.145), (0.002, -0.468, -0.145)],
    ]
    add_loft(bm_s, beak_secs)
    # Top thrusting diamond spike along -Y
    add_loft(bm_s, [diamond_pts_y(-0.548, 0.015, 0.015), diamond_pts_y(-0.62, 0.010, 0.010), diamond_pts_y(-0.70, 0.0015, 0.0015)])
    objs.append(finish_mesh(bm_s, "HammerHead", mats["steel_dark"], smooth=False, uv_scale=4.0))

    bm_b = bmesh.new()
    add_uv_sphere(bm_b, (0.0, 0.195, 0.0), (0.024, 0.026, 0.028), segs=10, rings=8)
    for yr in (-0.20, -0.32, -0.44):
        add_uv_sphere(bm_b, (0.025, yr, 0.0), (0.005, 0.005, 0.005), 6, 4)
        add_uv_sphere(bm_b, (-0.025, yr, 0.0), (0.005, 0.005, 0.005), 6, 4)
    objs.append(finish_mesh(bm_b, "HammerBrass", mats["brass"], smooth=True, uv_scale=5.0))
    return objs


def build_poleaxe(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # 1.92m sturdy ash shaft (butt +0.58, head -1.16)
    bm_w = bmesh.new()
    add_loft(bm_w, [
        ring_pts_y(0.58, 0.018, 0.022, 8),
        ring_pts_y(0.0, 0.019, 0.023, 8),
        ring_pts_y(-1.18, 0.021, 0.026, 8),
    ])
    objs.append(finish_mesh(bm_w, "PoleaxeShaft", mats["ash_wood"], smooth=False, uv_scale=1.8))

    bm_l = bmesh.new()
    add_loft(bm_l, [ring_pts_y(0.14, 0.022, 0.026, 12), ring_pts_y(-0.14, 0.022, 0.026, 12)])
    objs.append(finish_mesh(bm_l, "PoleaxeGrip", mats["leather"], smooth=True, uv_scale=6.0))

    bm_s = bmesh.new()
    # Socket + long steel langets
    add_box(bm_s, (0.0, -1.08, 0.0), (0.044, 0.19, 0.056), bevel=0.004)
    for sx in (-0.022, 0.022):
        add_box(bm_s, (sx, -0.78, 0.0), (0.005, 0.56, 0.018), bevel=0.001)
    # Bearded curved axe blade (+Z side)
    axe_secs = [
        [(-0.010, -1.02, 0.026), (0.010, -1.02, 0.026), (0.010, -1.15, 0.026), (-0.010, -1.15, 0.026)],
        [(-0.008, -0.98, 0.095), (0.008, -0.98, 0.095), (0.008, -1.18, 0.095), (-0.008, -1.18, 0.095)],
        [(-0.002, -0.94, 0.185), (0.002, -0.94, 0.185), (0.002, -1.21, 0.185), (-0.002, -1.21, 0.185)],
    ]
    add_loft(bm_s, axe_secs)
    # Fluted hammer poll (-Z side)
    add_box(bm_s, (0.0, -1.08, -0.068), (0.036, 0.042, 0.082), bevel=0.003)
    for sz in (-0.112,):
        for sx in (-0.011, 0.011):
            for sy in (-0.012, 0.012):
                add_cylinder_between(bm_s, Vector((sx, -1.08 + sy, sz + 0.005)), Vector((sx, -1.08 + sy, sz - 0.018)), 0.006, 0.0015, segs=4)
    # Long top thrusting spike
    add_loft(bm_s, [diamond_pts_y(-1.175, 0.019, 0.015), diamond_pts_y(-1.32, 0.012, 0.009), diamond_pts_y(-1.52, 0.0015, 0.0015)])
    # Rondel guard ring beneath head + iron butt spike
    add_loft(bm_s, [ring_pts_y(-0.88, 0.046, 0.046, 14), ring_pts_y(-0.895, 0.048, 0.048, 14)])
    add_cylinder_between(bm_s, Vector((0, 0.56, 0)), Vector((0, 0.68, 0)), 0.020, 0.002, segs=8)
    objs.append(finish_mesh(bm_s, "PoleaxeSteel", mats["steel"], smooth=False, uv_scale=3.2))
    return objs


def build_northern_battleaxe(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # Gently S-curved 1.12m ash haft
    bm_w = bmesh.new()
    secs = []
    for i in range(13):
        t = i / 12.0
        y = 0.24 - t * 1.12
        z_curve = 0.032 * math.sin(t * math.pi * 1.35)
        rx = 0.015 + 0.004 * t
        rz = 0.021 + 0.006 * t
        secs.append(ring_pts_y(y, rx, rz, 12, z_off=z_curve))
    add_loft(bm_w, secs)
    objs.append(finish_mesh(bm_w, "BattleaxeHaft", mats["dark_wood"], smooth=True, uv_scale=2.2))

    bm_l = bmesh.new()
    add_loft(bm_l, [ring_pts_y(0.14, 0.020, 0.026, 12, z_off=0.012), ring_pts_y(-0.14, 0.020, 0.026, 12, z_off=0.031)])
    objs.append(finish_mesh(bm_l, "BattleaxeGrip", mats["leather"], smooth=True, uv_scale=6.0))

    # Sweeping bearded Dane-style blade
    bm_s = bmesh.new()
    add_box(bm_s, (0.0, -0.80, -0.026), (0.038, 0.11, 0.056), bevel=0.004)
    blade_secs = [
        [(-0.011, -0.75, 0.00), (0.011, -0.75, 0.00), (0.011, -0.85, 0.00), (-0.011, -0.85, 0.00)],
        [(-0.008, -0.70, 0.09), (0.008, -0.70, 0.09), (0.008, -0.89, 0.09), (-0.008, -0.89, 0.09)],
        [(-0.004, -0.63, 0.18), (0.004, -0.63, 0.18), (0.004, -0.94, 0.18), (-0.004, -0.94, 0.18)],
        [(-0.001, -0.58, 0.245), (0.001, -0.58, 0.245), (0.001, -0.975, 0.245), (-0.001, -0.975, 0.245)],
    ]
    add_loft(bm_s, blade_secs)
    # Rear poll spur
    add_box(bm_s, (0.0, -0.80, -0.072), (0.028, 0.044, 0.042), bevel=0.003)
    objs.append(finish_mesh(bm_s, "BattleaxeBlade", mats["steel"], smooth=False, uv_scale=3.5))

    bm_b = bmesh.new()
    add_loft(bm_b, [ring_pts_y(0.24, 0.020, 0.027, 12), ring_pts_y(0.28, 0.024, 0.032, 12)])
    add_loft(bm_b, [ring_pts_y(-0.68, 0.024, 0.030, 12, z_off=-0.01), ring_pts_y(-0.71, 0.025, 0.031, 12, z_off=-0.015)])
    objs.append(finish_mesh(bm_b, "BattleaxeBrass", mats["brass"], smooth=True, uv_scale=4.5))
    return objs


def build_steppe_sabre(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # Curved single-edged blade along -Y curving gently toward +Z
    bm_b = bmesh.new()
    secs = []
    n_seg = 18
    for i in range(n_seg):
        t = i / (n_seg - 1)
        y = -0.055 - t * 0.84
        z_curve = 0.078 * (t ** 1.85)
        width = 0.036 * (1.0 - 0.18 * t)
        if t > 0.72:
            width *= max(0.06, 1.0 - ((t - 0.72) / 0.28) ** 1.35)
        spine_t = 0.0065 * (1.0 - 0.45 * t)
        # Single-edged wedge profile: thick spine (-Z), sharp edge (+Z)
        secs.append([
            (0.0, y, z_curve + width * 0.55),
            (spine_t, y, z_curve - width * 0.15),
            (spine_t * 0.75, y, z_curve - width * 0.45),
            (-spine_t * 0.75, y, z_curve - width * 0.45),
            (-spine_t, y, z_curve - width * 0.15),
        ])
    add_loft(bm_b, secs)
    objs.append(finish_mesh(bm_b, "SabreBlade", mats["steel"], smooth=False, uv_scale=3.8))

    # Downward-swept brass crossguard
    bm_g = bmesh.new()
    g_secs = [
        ring_pts_y(-0.048, 0.013, 0.009, 8, z_off=0.072),
        ring_pts_y(-0.055, 0.016, 0.016, 8, z_off=0.0),
        ring_pts_y(-0.048, 0.013, 0.009, 8, z_off=-0.072),
    ]
    add_loft(bm_g, g_secs)
    add_box(bm_g, (0.0, -0.055, 0.0), (0.028, 0.022, 0.048), bevel=0.004)
    # Angled brass pommel cap
    add_box(bm_g, (0.0, 0.135, -0.018), (0.026, 0.042, 0.036), rot_deg=(18, 0, 0), bevel=0.005)
    objs.append(finish_mesh(bm_g, "SabreBrass", mats["brass"], smooth=True, uv_scale=5.0))

    # Slightly canted leather grip
    bm_l = bmesh.new()
    add_loft(bm_l, [
        ring_pts_y(0.125, 0.013, 0.017, 12, z_off=-0.016),
        ring_pts_y(0.04, 0.014, 0.018, 12, z_off=-0.004),
        ring_pts_y(-0.045, 0.014, 0.018, 12, z_off=0.0),
    ])
    objs.append(finish_mesh(bm_l, "SabreGrip", mats["leather_dark"], smooth=True, uv_scale=6.0))
    return objs


def build_rondel_dagger(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # Stout armor-piercing diamond blade
    bm_s = bmesh.new()
    add_loft(bm_s, [
        diamond_pts_y(-0.068, 0.019, 0.009),
        diamond_pts_y(-0.22, 0.013, 0.007),
        diamond_pts_y(-0.37, 0.0015, 0.0015),
    ])
    # Twin circular rondel guard & pommel discs
    add_loft(bm_s, [ring_pts_y(-0.056, 0.038, 0.038, 18), ring_pts_y(-0.068, 0.036, 0.036, 18)])
    add_loft(bm_s, [ring_pts_y(0.066, 0.032, 0.032, 18), ring_pts_y(0.078, 0.030, 0.030, 18)])
    add_uv_sphere(bm_s, (0.0, 0.088, 0.0), (0.010, 0.011, 0.010), 8, 6)
    objs.append(finish_mesh(bm_s, "RondelSteel", mats["steel"], smooth=False, uv_scale=4.5))

    bm_l = bmesh.new()
    add_loft(bm_l, [ring_pts_y(0.066, 0.013, 0.013, 14), ring_pts_y(0.0, 0.015, 0.015, 14), ring_pts_y(-0.056, 0.013, 0.013, 14)])
    objs.append(finish_mesh(bm_l, "RondelGrip", mats["leather"], smooth=True, uv_scale=7.0))

    bm_b = bmesh.new()
    add_loft(bm_b, [ring_pts_y(-0.052, 0.016, 0.016, 14), ring_pts_y(-0.058, 0.017, 0.017, 14)])
    add_loft(bm_b, [ring_pts_y(0.060, 0.016, 0.016, 14), ring_pts_y(0.066, 0.017, 0.017, 14)])
    objs.append(finish_mesh(bm_b, "RondelBrass", mats["brass"], smooth=True, uv_scale=6.0))
    return objs


def build_heater_shield(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # Curved heater shield facing -Y (front), hand grip at (0,0,0) on +Y back side
    w_top = 0.27
    h_top = 0.34
    h_bot = -0.39
    curve = 0.095
    rows = 10
    cols = 11
    bm_face = bmesh.new()
    grid_f = []
    grid_b = []
    thick = 0.022
    for r in range(rows):
        v = r / (rows - 1)  # 0=bottom point, 1=top straight edge
        z = h_bot + v * (h_top - h_bot)
        half_w = w_top * (0.12 + 0.88 * math.sin(min(1.0, v * 1.12) * math.pi * 0.5)) if v < 0.72 else w_top
        if v < 0.04:
            half_w = 0.03
        rf = []
        rb = []
        for c in range(cols):
            u = (c / (cols - 1)) * 2.0 - 1.0
            x = u * half_w
            y = -0.055 - curve * (1.0 - u * u)
            rf.append(bm_face.verts.new(Vector((x, y, z))))
            rb.append(bm_face.verts.new(Vector((x, y + thick, z))))
        grid_f.append(rf)
        grid_b.append(rb)
    for r in range(rows - 1):
        for c in range(cols - 1):
            bm_face.faces.new((grid_f[r][c], grid_f[r][c + 1], grid_f[r + 1][c + 1], grid_f[r + 1][c]))
            bm_face.faces.new((grid_b[r][c + 1], grid_b[r][c], grid_b[r + 1][c], grid_b[r + 1][c + 1]))
    # Close perimeter
    for c in range(cols - 1):
        bm_face.faces.new((grid_f[0][c + 1], grid_f[0][c], grid_b[0][c], grid_b[0][c + 1]))
        bm_face.faces.new((grid_f[-1][c], grid_f[-1][c + 1], grid_b[-1][c + 1], grid_b[-1][c]))
    for r in range(rows - 1):
        bm_face.faces.new((grid_f[r][0], grid_f[r + 1][0], grid_b[r + 1][0], grid_b[r][0]))
        bm_face.faces.new((grid_f[r + 1][-1], grid_f[r][-1], grid_b[r][-1], grid_b[r + 1][-1]))
    # Copy perimeter vertex coordinates before finish_mesh frees bmesh
    edge_left = [grid_f[r][0].co.copy() for r in range(rows)]
    edge_right = [grid_f[r][-1].co.copy() for r in range(rows)]
    edge_top = [grid_f[-1][c].co.copy() for c in range(cols)]
    objs.append(finish_mesh(bm_face, "HeaterBody", mats["crimson"], smooth=True, uv_scale=2.2))

    # Iron rim binding + central crest bar
    bm_iron = bmesh.new()
    for r in range(rows - 1):
        for edge_arr in (edge_left, edge_right):
            p0 = edge_arr[r]
            p1 = edge_arr[r + 1]
            add_cylinder_between(bm_iron, p0 + Vector((0, 0.008, 0)), p1 + Vector((0, 0.008, 0)), 0.014, 0.014, segs=6)
    for c in range(cols - 1):
        add_cylinder_between(bm_iron, edge_top[c] + Vector((0, 0.008, 0)), edge_top[c + 1] + Vector((0, 0.008, 0)), 0.014, 0.014, segs=6)
    add_box(bm_iron, (0.0, -0.155, 0.04), (0.055, 0.018, 0.44), bevel=0.003)
    add_box(bm_iron, (0.0, -0.155, 0.11), (0.34, 0.018, 0.048), bevel=0.003)
    objs.append(finish_mesh(bm_iron, "HeaterIron", mats["iron"], smooth=False, uv_scale=3.0))

    # Brass rivets + rear leather handle grip at (0,0,0)
    bm_b = bmesh.new()
    rivets = [edge_left[r] + Vector((0.015, -0.006, 0)) for r in range(1, rows - 1, 2)]
    rivets += [edge_right[r] + Vector((-0.015, -0.006, 0)) for r in range(1, rows - 1, 2)]
    rivets += [edge_top[c] + Vector((0, -0.006, -0.015)) for c in range(1, cols - 1, 2)]
    add_rivets_along_arc(bm_b, rivets, 0.009)
    objs.append(finish_mesh(bm_b, "HeaterBrass", mats["brass"], smooth=True, uv_scale=5.0))

    bm_grip = bmesh.new()
    add_box(bm_grip, (0.0, 0.0, 0.0), (0.032, 0.028, 0.16), bevel=0.004)
    add_box(bm_grip, (0.0, -0.065, -0.07), (0.030, 0.12, 0.026), bevel=0.003)
    add_box(bm_grip, (0.0, -0.065, 0.07), (0.030, 0.12, 0.026), bevel=0.003)
    objs.append(finish_mesh(bm_grip, "HeaterStrap", mats["leather_dark"], smooth=True, uv_scale=5.0))
    return objs


def build_skeld_round_shield(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    radius = 0.39
    segs = 28
    # Slightly dished round planked shield facing -Y
    bm_w = bmesh.new()
    bmesh.ops.create_cone(
        bm_w, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=0.024,
        matrix=Matrix.Translation(Vector((0.0, -0.065, 0.0))) @ Euler((math.radians(90), 0, 0)).to_matrix().to_4x4(),
    )
    objs.append(finish_mesh(bm_w, "RoundShieldWood", mats["planks"], smooth=False, uv_scale=2.0))

    # Iron rim ring & forged hemispherical umbo boss
    bm_i = bmesh.new()
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + 1) / segs
        p0 = Vector((math.cos(a0) * radius, -0.065, math.sin(a0) * radius))
        p1 = Vector((math.cos(a1) * radius, -0.065, math.sin(a1) * radius))
        add_cylinder_between(bm_i, p0, p1, 0.017, 0.017, segs=6)
    add_uv_sphere(bm_i, (0.0, -0.095, 0.0), (0.092, 0.088, 0.092), segs=18, rings=10)
    # Flange collar around boss
    add_loft(bm_i, [ring_pts_y(-0.078, 0.118, 0.118, 18), ring_pts_y(-0.084, 0.112, 0.112, 18)])
    objs.append(finish_mesh(bm_i, "RoundShieldIron", mats["steel_dark"], smooth=True, uv_scale=3.0))

    bm_b = bmesh.new()
    pts = [Vector((math.cos(2 * math.pi * i / 12) * (radius - 0.025), -0.080, math.sin(2 * math.pi * i / 12) * (radius - 0.025))) for i in range(12)]
    pts += [Vector((math.cos(2 * math.pi * i / 8) * 0.105, -0.086, math.sin(2 * math.pi * i / 8) * 0.105)) for i in range(8)]
    add_rivets_along_arc(bm_b, pts, 0.008)
    objs.append(finish_mesh(bm_b, "RoundShieldBrass", mats["brass"], smooth=True, uv_scale=5.0))

    # Rear horizontal ash grip brace centered at (0,0,0)
    bm_g = bmesh.new()
    add_box(bm_g, (0.0, -0.042, 0.0), (0.64, 0.024, 0.042), bevel=0.004)
    add_box(bm_g, (0.0, 0.0, 0.0), (0.14, 0.028, 0.032), bevel=0.004)
    objs.append(finish_mesh(bm_g, "RoundShieldGrip", mats["leather"], smooth=True, uv_scale=4.0))
    return objs


def build_tower_pavise(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    # Tall crossbowman pavise: 0.62m wide x 1.18m tall with vertical central gutter ridge
    rows = 9
    cols = 9
    bm_w = bmesh.new()
    gf, gb = [], []
    for r in range(rows):
        v = r / (rows - 1)
        z = -0.58 + v * 1.18
        hw = 0.29 + 0.03 * (1.0 - abs(v - 0.5))
        if v > 0.85:
            hw *= 0.86
        rf, rb = [], []
        for c in range(cols):
            u = (c / (cols - 1)) * 2.0 - 1.0
            x = u * hw
            # Pronounced central ridge pointing -Y
            ridge = -0.085 * math.exp(-((u * 2.4) ** 2))
            curve = -0.055 * (1.0 - u * u)
            y = -0.04 + curve + ridge
            rf.append(bm_w.verts.new(Vector((x, y, z))))
            rb.append(bm_w.verts.new(Vector((x, y + 0.030, z))))
        gf.append(rf)
        gb.append(rb)
    for r in range(rows - 1):
        for c in range(cols - 1):
            bm_w.faces.new((gf[r][c], gf[r][c + 1], gf[r + 1][c + 1], gf[r + 1][c]))
            bm_w.faces.new((gb[r][c + 1], gb[r][c], gb[r + 1][c], gb[r + 1][c + 1]))
    for c in range(cols - 1):
        bm_w.faces.new((gf[0][c + 1], gf[0][c], gb[0][c], gb[0][c + 1]))
        bm_w.faces.new((gf[-1][c], gf[-1][c + 1], gb[-1][c + 1], gb[-1][c]))
    for r in range(rows - 1):
        bm_w.faces.new((gf[r][0], gf[r + 1][0], gb[r + 1][0], gb[r][0]))
        bm_w.faces.new((gf[r + 1][-1], gf[r][-1], gb[r][-1], gb[r + 1][-1]))
    objs.append(finish_mesh(bm_w, "PaviseWood", mats["rough_timber"], smooth=False, uv_scale=1.6))

    # Iron bands, central spine strip, ground spikes
    bm_i = bmesh.new()
    for zp in (-0.42, 0.0, 0.42):
        add_box(bm_i, (0.0, -0.105, zp), (0.56, 0.018, 0.038), bevel=0.002)
    add_box(bm_i, (0.0, -0.175, 0.0), (0.044, 0.022, 1.12), bevel=0.003)
    for sx in (-0.18, 0.18):
        add_cylinder_between(bm_i, Vector((sx, -0.06, -0.56)), Vector((sx, -0.06, -0.72)), 0.015, 0.002, segs=6)
    objs.append(finish_mesh(bm_i, "PaviseIron", mats["iron"], smooth=False, uv_scale=2.5))

    # Rear leather carrying straps & grip at (0,0,0)
    bm_g = bmesh.new()
    add_box(bm_g, (0.0, 0.0, 0.0), (0.04, 0.028, 0.18), bevel=0.004)
    add_box(bm_g, (0.0, -0.06, 0.18), (0.04, 0.10, 0.028), bevel=0.003)
    add_box(bm_g, (0.0, -0.06, -0.18), (0.04, 0.10, 0.028), bevel=0.003)
    objs.append(finish_mesh(bm_g, "PaviseStraps", mats["leather_dark"], smooth=True, uv_scale=4.5))
    return objs


# ---------------------------------------------------------------------------
# B. 12 Modular Smithing Socket GLBs (origin 0,0,0 at socket, forward -Y)
# ---------------------------------------------------------------------------
def build_part_blade(variant: str, mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    bm = bmesh.new()
    if variant == "long":
        add_loft(bm, [
            diamond_pts_y(0.0, 0.026, 0.009, fuller=0.35),
            diamond_pts_y(-0.32, 0.023, 0.008, fuller=0.35),
            diamond_pts_y(-0.68, 0.018, 0.006, fuller=0.25),
            diamond_pts_y(-0.88, 0.012, 0.005, fuller=0.05),
            diamond_pts_y(-0.98, 0.0015, 0.0015, fuller=0.02),
        ])
    elif variant == "broad":
        add_loft(bm, [
            diamond_pts_y(0.0, 0.038, 0.010, fuller=0.45),
            diamond_pts_y(-0.28, 0.035, 0.009, fuller=0.45),
            diamond_pts_y(-0.60, 0.028, 0.007, fuller=0.30),
            diamond_pts_y(-0.80, 0.016, 0.005, fuller=0.05),
            diamond_pts_y(-0.88, 0.0015, 0.0015, fuller=0.02),
        ])
    else:  # leaf
        add_loft(bm, [
            diamond_pts_y(0.0, 0.022, 0.008, fuller=0.05),
            diamond_pts_y(-0.18, 0.018, 0.007, fuller=0.08),
            diamond_pts_y(-0.46, 0.036, 0.009, fuller=0.35),
            diamond_pts_y(-0.66, 0.024, 0.007, fuller=0.08),
            diamond_pts_y(-0.78, 0.0015, 0.0015, fuller=0.02),
        ])
    return [finish_mesh(bm, f"Blade_{variant}", mats["steel"], smooth=False, uv_scale=3.8)]


def build_part_guard(variant: str, mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    bm = bmesh.new()
    if variant == "cross":
        add_box(bm, (0.0, 0.0, 0.0), (0.028, 0.026, 0.22), bevel=0.004)
        add_uv_sphere(bm, (0.0, 0.0, 0.115), (0.014, 0.014, 0.018), 8, 6)
        add_uv_sphere(bm, (0.0, 0.0, -0.115), (0.014, 0.014, 0.018), 8, 6)
        objs.append(finish_mesh(bm, "GuardCross", mats["steel_dark"], smooth=False, uv_scale=4.0))
    elif variant == "ring":
        add_box(bm, (0.0, 0.0, 0.0), (0.026, 0.024, 0.20), bevel=0.004)
        # Side knuckle rings on +/-X
        for sx in (-1.0, 1.0):
            segs = 14
            for i in range(segs):
                a0 = 2.0 * math.pi * i / segs
                a1 = 2.0 * math.pi * (i + 1) / segs
                p0 = Vector((sx * (0.016 + 0.028 * math.sin(a0)), -0.012, 0.036 * math.cos(a0)))
                p1 = Vector((sx * (0.016 + 0.028 * math.sin(a1)), -0.012, 0.036 * math.cos(a1)))
                add_cylinder_between(bm, p0, p1, 0.006, 0.006, segs=6)
        objs.append(finish_mesh(bm, "GuardRing", mats["steel_dark"], smooth=True, uv_scale=4.5))
    else:  # winged
        secs = [
            ring_pts_y(-0.048, 0.010, 0.008, 8, z_off=0.125),
            ring_pts_y(-0.018, 0.013, 0.014, 8, z_off=0.065),
            ring_pts_y(0.0, 0.018, 0.028, 8, z_off=0.0),
            ring_pts_y(-0.018, 0.013, 0.014, 8, z_off=-0.065),
            ring_pts_y(-0.048, 0.010, 0.008, 8, z_off=-0.125),
        ]
        add_loft(bm, secs)
        objs.append(finish_mesh(bm, "GuardWinged", mats["brass"], smooth=True, uv_scale=4.0))
    return objs


def build_part_grip(variant: str, mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    bm = bmesh.new()
    secs = []
    for i in range(13):
        t = i / 12.0
        y = 0.09 - t * 0.18
        swell = 1.0 + 0.14 * math.sin(t * math.pi)
        if variant == "leather":
            swell += 0.08 * math.cos(t * math.pi * 8)
            mat_key = "leather"
        elif variant == "iron":
            swell += 0.05 * math.cos(t * math.pi * 10)
            mat_key = "iron"
        else:
            mat_key = "ash_wood"
        secs.append(ring_pts_y(y, 0.014 * swell, 0.019 * swell, 14))
    add_loft(bm, secs)
    objs = [finish_mesh(bm, f"Grip_{variant}", mats[mat_key], smooth=True, uv_scale=6.0)]
    bm_f = bmesh.new()
    add_loft(bm_f, [ring_pts_y(0.092, 0.016, 0.021, 14), ring_pts_y(0.078, 0.016, 0.021, 14)])
    add_loft(bm_f, [ring_pts_y(-0.078, 0.016, 0.021, 14), ring_pts_y(-0.092, 0.016, 0.021, 14)])
    objs.append(finish_mesh(bm_f, f"GripFerrule_{variant}", mats["brass"], smooth=True, uv_scale=5.0))
    return objs


def build_part_pommel(variant: str, mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    bm = bmesh.new()
    if variant == "wheel":
        bmesh.ops.create_cone(
            bm, cap_ends=True, segments=20, radius1=0.032, radius2=0.032, depth=0.022,
            matrix=Matrix.Translation(Vector((0.0, 0.026, 0.0))) @ Euler((0, math.radians(90), 0)).to_matrix().to_4x4(),
        )
        add_uv_sphere(bm, (0.0, 0.026, 0.0), (0.019, 0.016, 0.016), 12, 8)
        mat = mats["steel_dark"]
    elif variant == "scent":
        add_loft(bm, [
            ring_pts_y(0.0, 0.013, 0.013, 8),
            ring_pts_y(0.028, 0.026, 0.026, 8),
            ring_pts_y(0.056, 0.020, 0.020, 8),
            ring_pts_y(0.072, 0.006, 0.006, 8),
        ])
        mat = mats["steel"]
    else:  # hawk
        add_loft(bm, [
            ring_pts_y(0.0, 0.015, 0.017, 10, z_off=0.0),
            ring_pts_y(0.028, 0.018, 0.024, 10, z_off=-0.006),
            ring_pts_y(0.054, 0.014, 0.020, 10, z_off=-0.022),
            ring_pts_y(0.068, 0.005, 0.008, 10, z_off=-0.042),
        ])
        mat = mats["brass"]
    return [finish_mesh(bm, f"Pommel_{variant}", mat, smooth=True, uv_scale=4.5)]


# ---------------------------------------------------------------------------
# C. 3 Culturally Distinct Rigged Quadruped Mounts (derived from CC-BY-4.0 destrier)
# ---------------------------------------------------------------------------
def build_quadruped_armature(name: str, scale_xyz: Tuple[float, float, float]) -> bpy.types.Object:
    sx, sy, sz = scale_xyz
    arm_data = bpy.data.armatures.new(name + "_ArmData")
    arm_obj = bpy.data.objects.new(name + "_Armature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    # Forward is -Y, Up is +Z (matching mortuus_destrier.glb bounds: X +-0.31, Y +-1.10, Z 0..1.95)
    def eb(bname: str, head: Tuple[float, float, float], tail: Tuple[float, float, float], parent: Optional[str] = None):
        b = arm_data.edit_bones.new(bname)
        b.head = Vector((head[0] * sx, head[1] * sy, head[2] * sz))
        b.tail = Vector((tail[0] * sx, tail[1] * sy, tail[2] * sz))
        b.use_deform = True
        if parent:
            b.parent = arm_data.edit_bones[parent]
        return b

    eb("root", (0, 0, 0), (0, -0.25, 0))
    eb("pelvis", (0, 0.36, 1.24), (0, 0.08, 1.22), "root")
    eb("spine_mid", (0, 0.08, 1.22), (0, -0.24, 1.26), "pelvis")
    eb("chest", (0, -0.24, 1.26), (0, -0.46, 1.32), "spine_mid")
    eb("neck_1", (0, -0.46, 1.32), (0, -0.68, 1.56), "chest")
    eb("neck_2", (0, -0.68, 1.56), (0, -0.86, 1.72), "neck_1")
    eb("head", (0, -0.86, 1.72), (0, -1.08, 1.54), "neck_2")

    eb("tail_1", (0, 0.62, 1.28), (0, 0.86, 1.06), "pelvis")
    eb("tail_2", (0, 0.86, 1.06), (0, 1.02, 0.72), "tail_1")

    # Forelegs
    for side, x in (("L", 0.16), ("R", -0.16)):
        eb(f"shoulder_f.{side}", (x, -0.34, 1.20), (x, -0.42, 0.94), "chest")
        eb(f"upper_f.{side}", (x, -0.42, 0.94), (x, -0.44, 0.56), f"shoulder_f.{side}")
        eb(f"lower_f.{side}", (x, -0.44, 0.56), (x, -0.45, 0.16), f"upper_f.{side}")
        eb(f"hoof_f.{side}", (x, -0.45, 0.16), (x, -0.50, 0.02), f"lower_f.{side}")

    # Hindlegs
    for side, x in (("L", 0.17), ("R", -0.17)):
        eb(f"hip_b.{side}", (x, 0.42, 1.22), (x, 0.50, 0.90), "pelvis")
        eb(f"upper_b.{side}", (x, 0.50, 0.90), (x, 0.58, 0.54), f"hip_b.{side}")
        eb(f"lower_b.{side}", (x, 0.58, 0.54), (x, 0.54, 0.16), f"upper_b.{side}")
        eb(f"hoof_b.{side}", (x, 0.54, 0.16), (x, 0.49, 0.02), f"lower_b.{side}")

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def assign_quadruped_weights(mesh_obj: bpy.types.Object, arm_obj: bpy.types.Object) -> None:
    """Fast, exact nearest-bone inverse-distance skinning capped at 4 normalized weights/vertex."""
    bones = [b for b in arm_obj.data.bones if b.name != "root"]
    vgroups = {b.name: mesh_obj.vertex_groups.new(name=b.name) for b in bones}

    # Precompute bone segment endpoints in world/mesh space
    segs = []
    for b in bones:
        a = arm_obj.matrix_world @ b.head_local
        c = arm_obj.matrix_world @ b.tail_local
        segs.append((b.name, a, c))

    mw = mesh_obj.matrix_world
    for v in mesh_obj.data.vertices:
        p = mw @ v.co
        dists = []
        for bname, a, c in segs:
            ab = c - a
            len_sq = ab.length_squared
            t = 0.0 if len_sq < 1e-8 else max(0.0, min(1.0, (p - a).dot(ab) / len_sq))
            proj = a + ab * t
            d = (p - proj).length
            # Penalize matching legs across X midline so left/right legs don't bleed
            if bname.endswith(".L") and p.x < -0.02:
                d += 0.65
            elif bname.endswith(".R") and p.x > 0.02:
                d += 0.65
            dists.append((d, bname))
        dists.sort(key=lambda x: x[0])
        top4 = dists[:4]
        raw_w = [(bn, 1.0 / ((d + 0.055) ** 2.6)) for d, bn in top4]
        total = sum(w for _, w in raw_w)
        if total > 0:
            for bn, w in raw_w:
                nw = w / total
                if nw > 0.005:
                    vgroups[bn].add([v.index], nw, "REPLACE")

    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    mesh_obj.parent = arm_obj


def bake_quadruped_gaits(arm_obj: bpy.types.Object) -> List[str]:
    """Creates 5 clean looping NLA actions: idle, walk, trot, canter, gallop."""
    if arm_obj.animation_data is None:
        arm_obj.animation_data_create()
    pbs = arm_obj.pose.bones
    for pb in pbs:
        pb.rotation_mode = "XYZ"

    def reset_pose():
        for pb in pbs:
            pb.location = (0, 0, 0)
            pb.rotation_euler = (0, 0, 0)

    def key_all(frame: int):
        for pb in pbs:
            pb.keyframe_insert(data_path="rotation_euler", frame=frame)
            if pb.name in ("pelvis",):
                pb.keyframe_insert(data_path="location", frame=frame)

    def make_clip(clip_name: str, frames: int, phase_fn):
        act = bpy.data.actions.new(name=clip_name)
        arm_obj.animation_data.action = act
        for f in range(frames + 1):
            t = (f / frames) * 2.0 * math.pi
            reset_pose()
            phase_fn(t)
            key_all(f)
        act.use_fake_user = True
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        strip = track.strips.new(clip_name, 0, act)
        strip.action_frame_end = frames
        track.mute = False
        arm_obj.animation_data.action = None
        return clip_name

    def gait_leg(name_prefix: str, side: str, phase: float, amp_u: float, amp_l: float):
        s = math.sin(phase)
        c = math.cos(phase)
        p_u = pbs.get(f"upper_{name_prefix}.{side}")
        p_l = pbs.get(f"lower_{name_prefix}.{side}")
        p_h = pbs.get(f"hoof_{name_prefix}.{side}")
        if p_u:
            p_u.rotation_euler.x = amp_u * s
        if p_l:
            p_l.rotation_euler.x = -amp_l * max(0.0, c)
        if p_h:
            p_h.rotation_euler.x = 0.25 * amp_l * max(0.0, c)

    def clip_idle(t):
        pbs["neck_1"].rotation_euler.x = 0.04 * math.sin(t)
        pbs["head"].rotation_euler.x = -0.05 * math.sin(t)
        pbs["head"].rotation_euler.z = 0.03 * math.sin(t * 0.5)
        pbs["tail_1"].rotation_euler.z = 0.14 * math.sin(t)
        pbs["tail_2"].rotation_euler.z = 0.18 * math.sin(t - 0.5)
        pbs["pelvis"].location.z = 0.008 * math.sin(t * 2.0)

    def clip_walk(t):
        gait_leg("f", "L", t, 0.32, 0.36)
        gait_leg("b", "R", t + 0.6, 0.28, 0.30)
        gait_leg("f", "R", t + math.pi, 0.32, 0.36)
        gait_leg("b", "L", t + math.pi + 0.6, 0.28, 0.30)
        pbs["pelvis"].location.z = 0.018 * math.sin(t * 2.0)
        pbs["neck_1"].rotation_euler.x = 0.06 * math.sin(t * 2.0)
        pbs["tail_1"].rotation_euler.z = 0.12 * math.sin(t)

    def clip_trot(t):
        gait_leg("f", "L", t, 0.48, 0.52)
        gait_leg("b", "R", t, 0.44, 0.46)
        gait_leg("f", "R", t + math.pi, 0.48, 0.52)
        gait_leg("b", "L", t + math.pi, 0.44, 0.46)
        pbs["pelvis"].location.z = 0.045 * abs(math.sin(t))
        pbs["spine_mid"].rotation_euler.x = 0.04 * math.sin(t * 2.0)
        pbs["neck_1"].rotation_euler.x = 0.08 * math.sin(t * 2.0)
        pbs["tail_1"].rotation_euler.x = 0.18 + 0.08 * math.sin(t * 2.0)

    def clip_canter(t):
        gait_leg("b", "L", t, 0.56, 0.58)
        gait_leg("b", "R", t + 0.45, 0.56, 0.58)
        gait_leg("f", "L", t + 0.55, 0.62, 0.62)
        gait_leg("f", "R", t + 1.05, 0.64, 0.64)
        pbs["pelvis"].location.z = 0.075 * math.sin(t)
        pbs["pelvis"].rotation_euler.x = 0.08 * math.cos(t)
        pbs["spine_mid"].rotation_euler.x = 0.09 * math.sin(t)
        pbs["neck_1"].rotation_euler.x = 0.12 * math.sin(t + 0.4)
        pbs["tail_1"].rotation_euler.x = 0.28 + 0.10 * math.sin(t)

    def clip_gallop(t):
        gait_leg("b", "L", t, 0.72, 0.72)
        gait_leg("b", "R", t + 0.30, 0.72, 0.72)
        gait_leg("f", "L", t + math.pi * 0.78, 0.78, 0.78)
        gait_leg("f", "R", t + math.pi * 0.94, 0.80, 0.80)
        pbs["pelvis"].location.z = 0.10 * math.sin(t)
        pbs["pelvis"].rotation_euler.x = 0.13 * math.cos(t)
        pbs["spine_mid"].rotation_euler.x = 0.15 * math.sin(t)
        pbs["chest"].rotation_euler.x = -0.10 * math.sin(t)
        pbs["neck_1"].rotation_euler.x = 0.16 * math.sin(t + 0.3)
        pbs["tail_1"].rotation_euler.x = 0.44 + 0.12 * math.sin(t * 2.0)

    return [
        make_clip("idle", 60, clip_idle),
        make_clip("walk", 36, clip_walk),
        make_clip("trot", 24, clip_trot),
        make_clip("canter", 20, clip_canter),
        make_clip("gallop", 16, clip_gallop),
    ]


def build_cultural_mount(variant: str, pbr_dir: Path) -> Dict:
    clear_scene()
    mats = build_material_palette(pbr_dir)

    if not DESTRIER_SRC.exists():
        raise FileNotFoundError(f"Missing base CC-BY-4.0 horse source: {DESTRIER_SRC}")

    bpy.ops.import_scene.gltf(filepath=str(DESTRIER_SRC))
    imported_meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    base = imported_meshes[0]

    # Cultural proportions & tint adjustments (preserving existing CC-BY-4.0 textures!)
    if variant == "steppe_courser":
        scale_xyz = (0.94, 0.98, 1.02)
        coat_tint = (0.96, 0.78, 0.56)
        barding_mat = mats["wool_slate"]
    elif variant == "imperial_charger":
        scale_xyz = (1.07, 1.04, 1.03)
        coat_tint = (0.62, 0.58, 0.56)
        barding_mat = mats["crimson"]
    else:  # caravan_sumpter
        scale_xyz = (1.13, 0.97, 0.94)
        coat_tint = (0.92, 0.88, 0.82)
        barding_mat = mats["linen"]

    base.scale = scale_xyz
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Tint existing materials slightly so each mount has distinct coat/armor identity while preserving scanned detail
    for slot in base.material_slots:
        mt = slot.material
        if not mt or not mt.use_nodes:
            continue
        nt = mt.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        if bsdf.inputs["Base Color"].is_linked:
            src_sock = bsdf.inputs["Base Color"].links[0].from_socket
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 0.55 if variant != "imperial_charger" else 0.65
            tint_c = barding_mat.node_tree.nodes.get("Principled BSDF")
            if slot.name in ("07___Default", "09___Default") and variant == "steppe_courser":
                mix.inputs["B"].default_value = (0.85, 0.68, 0.42, 1.0)
            elif slot.name in ("07___Default", "09___Default") and variant == "imperial_charger":
                mix.inputs["B"].default_value = (0.76, 0.28, 0.26, 1.0)
            elif slot.name in ("07___Default", "09___Default") and variant == "caravan_sumpter":
                mix.inputs["B"].default_value = (0.72, 0.64, 0.52, 1.0)
            else:
                mix.inputs["B"].default_value = (coat_tint[0], coat_tint[1], coat_tint[2], 1.0)
            nt.links.new(src_sock, mix.inputs["A"])
            nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

    # Add sculpted cultural tack, caparison, crests, saddlebags, or caravan packs
    extras: List[bpy.types.Object] = []
    sx, sy, sz = scale_xyz
    if variant == "steppe_courser":
        # Twin bow-case & quiver saddlebags + high arched steppe cantle + brass bridle boss
        bm_q = bmesh.new()
        add_box(bm_q, (0.31 * sx, 0.16 * sy, 1.24 * sz), (0.09, 0.36, 0.22), rot_deg=(0, 8, -14), bevel=0.015)
        add_box(bm_q, (-0.31 * sx, 0.16 * sy, 1.24 * sz), (0.09, 0.36, 0.22), rot_deg=(0, -8, 14), bevel=0.015)
        add_box(bm_q, (0.0, 0.32 * sy, 1.44 * sz), (0.28, 0.05, 0.14), rot_deg=(-22, 0, 0), bevel=0.012)
        extras.append(finish_mesh(bm_q, "SteppeTack", mats["leather"], smooth=True, uv_scale=3.0))
        bm_b = bmesh.new()
        add_uv_sphere(bm_b, (0.0, -1.03 * sy, 1.66 * sz), (0.04, 0.035, 0.05), 10, 8)
        for sd in (-1, 1):
            add_uv_sphere(bm_b, (sd * 0.24 * sx, -0.44 * sy, 1.38 * sz), (0.035, 0.035, 0.035), 8, 6)
        extras.append(finish_mesh(bm_b, "SteppeBrass", mats["brass"], smooth=True, uv_scale=4.0))
    elif variant == "imperial_charger":
        # Heavy fluted steel chanfron crest + broad crimson caparison skirts + gold trim
        bm_c = bmesh.new()
        for sd in (-1, 1):
            add_box(bm_c, (sd * 0.31 * sx, 0.08 * sy, 1.00 * sz), (0.035, 0.96 * sy, 0.48 * sz), rot_deg=(0, sd * -10, 0), bevel=0.01)
            add_box(bm_c, (sd * 0.25 * sx, -0.48 * sy, 1.06 * sz), (0.03, 0.34, 0.36), rot_deg=(0, sd * -16, sd * 24), bevel=0.01)
        extras.append(finish_mesh(bm_c, "ImperialCaparison", mats["crimson"], smooth=True, uv_scale=2.0))
        bm_s = bmesh.new()
        add_box(bm_s, (0.0, -0.96 * sy, 1.72 * sz), (0.14, 0.26, 0.22), rot_deg=(36, 0, 0), bevel=0.014)
        add_cylinder_between(bm_s, Vector((0, -0.88 * sy, 1.84 * sz)), Vector((0, -0.92 * sy, 2.02 * sz)), 0.025, 0.008, segs=8)
        extras.append(finish_mesh(bm_s, "ImperialChanfron", mats["steel"], smooth=True, uv_scale=3.0))
        bm_g = bmesh.new()
        for sd in (-1, 1):
            add_box(bm_g, (sd * 0.328 * sx, 0.08 * sy, 0.78 * sz), (0.018, 0.98 * sy, 0.045), bevel=0.004)
        extras.append(finish_mesh(bm_g, "ImperialTrim", mats["brass"], smooth=True, uv_scale=4.0))
    else:  # caravan_sumpter
        # Timber pack-saddle frame, twin canvas/oilcloth pannier crates, bedroll, side water cask, rope lashings
        bm_p = bmesh.new()
        add_box(bm_p, (0.34 * sx, 0.06 * sy, 1.24 * sz), (0.24, 0.56, 0.34), rot_deg=(0, 12, 0), bevel=0.012)
        add_box(bm_p, (-0.34 * sx, 0.06 * sy, 1.24 * sz), (0.24, 0.56, 0.34), rot_deg=(0, -12, 0), bevel=0.012)
        extras.append(finish_mesh(bm_p, "SumpterPanniers", mats["planks"], smooth=False, uv_scale=1.8))
        bm_r = bmesh.new()
        add_cylinder_between(bm_r, Vector((-0.36 * sx, 0.32 * sy, 1.48 * sz)), Vector((0.36 * sx, 0.32 * sy, 1.48 * sz)), 0.13, 0.13, segs=12)
        add_box(bm_r, (0.0, 0.05 * sy, 1.50 * sz), (0.62, 0.44, 0.16), bevel=0.04)
        extras.append(finish_mesh(bm_r, "SumpterRolls", mats["linen"], smooth=True, uv_scale=2.5))
        bm_c = bmesh.new()
        add_cylinder_between(bm_c, Vector((0.36 * sx, -0.22 * sy, 1.12 * sz)), Vector((0.36 * sx, -0.44 * sy, 1.12 * sz)), 0.10, 0.095, segs=12)
        extras.append(finish_mesh(bm_c, "SumpterCask", mats["dark_wood"], smooth=True, uv_scale=3.0))

    # Join base horse + cultural gear into one mesh
    bpy.ops.object.select_all(action="DESELECT")
    base.select_set(True)
    for ex in extras:
        ex.select_set(True)
    bpy.context.view_layer.objects.active = base
    if extras:
        bpy.ops.object.join()
    horse = bpy.context.view_layer.objects.active
    horse.name = f"mount_{variant}_mesh"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Strict ground alignment: min_z == 0.0
    min_z = min(v.co.z for v in horse.data.vertices)
    if abs(min_z) > 1e-5:
        for v in horse.data.vertices:
            v.co.z -= min_z
        horse.data.update()

    # Rig with 25-bone quadruped armature + 5 baked NLA gaits
    arm = build_quadruped_armature(f"mount_{variant}", scale_xyz)
    assign_quadruped_weights(horse, arm)
    clips = bake_quadruped_gaits(arm)

    # Metrics & Export
    zs = [v.co.z for v in horse.data.vertices]
    tri_count = sum(max(0, len(p.vertices) - 2) for p in horse.data.polygons)
    out_path = MOUNTS_OUT / f"mount_{variant}.glb"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    horse.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_all_influences=False,
        export_animations=True,
        export_nla_strips=True,
        export_image_format="JPEG",
        export_draco_mesh_compression_enable=False,
    )
    return {
        "file": out_path.name,
        "bytes": out_path.stat().st_size,
        "verts": len(horse.data.vertices),
        "tris": tri_count,
        "materials": len(horse.data.materials),
        "bones": len(arm.data.bones),
        "animations": clips,
        "min_z_blender": round(min(zs), 4),
        "max_z_blender": round(max(zs), 4),
    }


# ---------------------------------------------------------------------------
# D. 3 Sculpted PBR Siege Engines (grounded min_z == 0.0)
# ---------------------------------------------------------------------------
def build_trebuchet(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    bm_t = bmesh.new()
    # Base skids (along Y) + cross sleepers
    for sx in (-1.35, 1.35):
        add_box(bm_t, (sx, 0.0, 0.16), (0.30, 5.2, 0.30), bevel=0.02)
        # Tall A-frame uprights
        add_prism_beam(bm_t, Vector((sx, -2.0, 0.25)), Vector((sx * 0.62, 0.0, 4.15)), 0.24, 0.24)
        add_prism_beam(bm_t, Vector((sx, 2.0, 0.25)), Vector((sx * 0.62, 0.0, 4.15)), 0.24, 0.24)
        add_prism_beam(bm_t, Vector((sx, 0.0, 0.25)), Vector((sx * 0.62, 0.0, 4.15)), 0.22, 0.22)
        add_prism_beam(bm_t, Vector((sx, -1.25, 1.7)), Vector((sx, 1.25, 1.7)), 0.20, 0.20)
    for sy in (-2.2, 0.0, 2.2):
        add_box(bm_t, (0.0, sy, 0.14), (3.0, 0.26, 0.24), bevel=0.02)
    # Trough bed along center
    add_box(bm_t, (0.0, 0.5, 0.32), (0.78, 4.2, 0.12), bevel=0.015)
    # Long tapered throwing arm angled cocked backward (+Y low, -Y high with counterweight)
    add_prism_beam(bm_t, Vector((0.0, -1.65, 4.65)), Vector((0.0, 3.35, 1.35)), 0.22, 0.28)
    objs.append(finish_mesh(bm_t, "TrebTimber", mats["rough_timber"], smooth=False, uv_scale=0.65))

    # Swinging counterweight hopper packed with stone ballast
    bm_p = bmesh.new()
    add_box(bm_p, (0.0, -1.55, 2.85), (1.35, 1.25, 1.42), bevel=0.03)
    objs.append(finish_mesh(bm_p, "TrebCounterweight", mats["planks"], smooth=False, uv_scale=0.8))

    bm_i = bmesh.new()
    # Main iron axle + hangers + bandings
    add_cylinder_between(bm_i, Vector((-1.15, 0.0, 4.12)), Vector((1.15, 0.0, 4.12)), 0.095, 0.095, segs=12)
    for sx in (-0.56, 0.56):
        add_cylinder_between(bm_i, Vector((sx, -1.55, 4.55)), Vector((sx, -1.55, 3.55)), 0.045, 0.045, segs=8)
    for hz in (2.30, 2.85, 3.40):
        add_box(bm_i, (0.0, -1.55, hz), (1.40, 1.30, 0.08), bevel=0.01)
    objs.append(finish_mesh(bm_i, "TrebIron", mats["iron"], smooth=False, uv_scale=1.5))

    bm_r = bmesh.new()
    add_cylinder_between(bm_r, Vector((0.0, 3.32, 1.35)), Vector((0.0, 2.60, 0.45)), 0.03, 0.03, segs=6)
    add_uv_sphere(bm_r, (0.0, 2.55, 0.46), (0.28, 0.34, 0.20), 10, 8)
    objs.append(finish_mesh(bm_r, "TrebSling", mats["linen"], smooth=True, uv_scale=2.0))
    return objs


def build_battering_ram(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    bm_t = bmesh.new()
    # Heavy wheeled carriage frame (4.6m long x 2.2m wide)
    for sx in (-1.05, 1.05):
        add_box(bm_t, (sx, 0.0, 0.52), (0.22, 4.2, 0.24), bevel=0.02)
        for sy in (-1.75, 0.0, 1.75):
            add_prism_beam(bm_t, Vector((sx, sy, 0.60)), Vector((sx, sy, 2.15)), 0.18, 0.18)
        # Gable roof rafters
        for sy in (-1.75, 0.0, 1.75):
            add_prism_beam(bm_t, Vector((sx, sy, 2.15)), Vector((0.0, sy, 3.05)), 0.16, 0.16)
    add_box(bm_t, (0.0, 0.0, 3.05), (0.20, 4.6, 0.20), bevel=0.02)
    # Suspended heavy oak ram log
    add_cylinder_between(bm_t, Vector((0.0, -2.55, 1.25)), Vector((0.0, 2.05, 1.25)), 0.26, 0.29, segs=14)
    objs.append(finish_mesh(bm_t, "RamTimber", mats["rough_timber"], smooth=False, uv_scale=0.7))

    # Gabled plank penthouse roof
    bm_p = bmesh.new()
    for sd in (-1.0, 1.0):
        add_box(bm_p, (sd * 0.62, 0.0, 2.64), (1.38, 4.7, 0.12), rot_deg=(0, sd * 41, 0), bevel=0.01)
    objs.append(finish_mesh(bm_p, "RamRoof", mats["planks"], smooth=False, uv_scale=0.75))

    # Iron-shod ram head, chains, and 4 banded wheels
    bm_i = bmesh.new()
    add_cylinder_between(bm_i, Vector((0.0, -2.92, 1.25)), Vector((0.0, -2.42, 1.25)), 0.30, 0.30, segs=10)
    add_box(bm_i, (0.0, -2.95, 1.25), (0.50, 0.18, 0.50), bevel=0.03)
    for sy in (-1.0, 1.0):
        add_cylinder_between(bm_i, Vector((0.0, sy, 2.95)), Vector((0.0, sy, 1.48)), 0.028, 0.028, segs=6)
    for sx in (-1.22, 1.22):
        for sy in (-1.45, 1.45):
            add_cylinder_between(bm_i, Vector((sx - 0.11, sy, 0.48)), Vector((sx + 0.11, sy, 0.48)), 0.48, 0.48, segs=18)
    objs.append(finish_mesh(bm_i, "RamIron", mats["iron"], smooth=True, uv_scale=1.2))
    return objs


def build_siege_tower(mats: Dict[str, bpy.types.Material]) -> List[bpy.types.Object]:
    objs = []
    bm_t = bmesh.new()
    # 9.2m tall, 3-tier heavy timber tower on base 4.2m x 4.2m tapering slightly to 3.4m x 3.4m
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for cx, cy in corners:
        add_prism_beam(bm_t, Vector((cx * 1.95, cy * 1.95, 0.65)), Vector((cx * 1.55, cy * 1.55, 8.8)), 0.24, 0.24)
    # Tier cross beams & diagonal bracing
    tier_zs = (0.72, 3.2, 5.7, 8.0)
    for z in tier_zs:
        t = (z - 0.65) / (8.8 - 0.65)
        hw = 1.95 + (1.55 - 1.95) * t
        for cx in (-1, 1):
            add_box(bm_t, (cx * hw, 0.0, z), (0.20, hw * 2.1, 0.22), bevel=0.015)
        for cy in (-1, 1):
            add_box(bm_t, (0.0, cy * hw, z), (hw * 2.1, 0.20, 0.22), bevel=0.015)
    # X-bracing on left/right sides
    for i in range(len(tier_zs) - 1):
        z0, z1 = tier_zs[i], tier_zs[i + 1]
        hw0 = 1.95 + (1.55 - 1.95) * ((z0 - 0.65) / 8.15)
        hw1 = 1.95 + (1.55 - 1.95) * ((z1 - 0.65) / 8.15)
        for cx in (-1, 1):
            add_prism_beam(bm_t, Vector((cx * hw0, -hw0, z0)), Vector((cx * hw1, hw1, z1)), 0.14, 0.14)
            add_prism_beam(bm_t, Vector((cx * hw0, hw0, z0)), Vector((cx * hw1, -hw1, z1)), 0.14, 0.14)
    objs.append(finish_mesh(bm_t, "TowerFrame", mats["rough_timber"], smooth=False, uv_scale=0.5))

    # Planked floors, protective front/side cladding, parapet merlons & raised boarding ramp
    bm_p = bmesh.new()
    for z in (0.85, 3.35, 5.85, 8.15):
        hw = 1.92 + (1.52 - 1.92) * ((z - 0.65) / 8.15)
        add_box(bm_p, (0.0, 0.0, z), (hw * 2.0, hw * 2.0, 0.12), bevel=0.01)
    # Protective front armor face (-Y) + upper side skirts
    add_box(bm_p, (0.0, -1.78, 4.4), (3.55, 0.12, 7.2), rot_deg=(-2.8, 0, 0), bevel=0.015)
    for cx in (-1, 1):
        add_box(bm_p, (cx * 1.72, 0.0, 6.2), (0.12, 3.25, 4.4), bevel=0.015)
    # Battlement firing parapet along top
    for mx in (-1.2, 0.0, 1.2):
        add_box(bm_p, (mx, -1.58, 8.92), (0.72, 0.16, 0.85), bevel=0.015)
        add_box(bm_p, (mx, 1.58, 8.92), (0.72, 0.16, 0.85), bevel=0.015)
    # Hinged front boarding drawbridge ramp tilted slightly forward
    add_box(bm_p, (0.0, -2.02, 7.15), (2.25, 0.12, 2.7), rot_deg=(12, 0, 0), bevel=0.02)
    objs.append(finish_mesh(bm_p, "TowerCladding", mats["planks"], smooth=False, uv_scale=0.55))

    # Iron rollers & ramp chains
    bm_i = bmesh.new()
    for sx in (-2.05, 2.05):
        for sy in (-1.65, 1.65):
            add_cylinder_between(bm_i, Vector((sx - 0.18, sy, 0.56)), Vector((sx + 0.18, sy, 0.56)), 0.56, 0.56, segs=18)
    for sx in (-1.05, 1.05):
        add_cylinder_between(bm_i, Vector((sx, -1.62, 8.65)), Vector((sx, -2.26, 6.10)), 0.03, 0.03, segs=6)
    objs.append(finish_mesh(bm_i, "TowerIron", mats["iron"], smooth=True, uv_scale=1.1))
    return objs


def main() -> None:
    args = parse_args()
    pbr_dir = Path(args.pbr_dir)
    only_set = {x.strip().lower() for x in args.only.split(",")}
    do_all = "all" in only_set

    report = {"weapons": [], "parts": [], "mounts": [], "siege": [], "pbr_dir": str(pbr_dir)}

    if do_all or "weapons" in only_set:
        weapon_builders = [
            ("wpn_northern_warbow", build_warbow),
            ("wpn_arrow_quiver", build_arrow_quiver),
            ("wpn_cavalry_lance", build_cavalry_lance),
            ("wpn_warhammer", build_warhammer),
            ("wpn_poleaxe", build_poleaxe),
            ("wpn_northern_battleaxe", build_northern_battleaxe),
            ("wpn_steppe_sabre", build_steppe_sabre),
            ("wpn_rondel_dagger", build_rondel_dagger),
            ("wpn_heater_shield", build_heater_shield),
            ("wpn_skeld_round_shield", build_skeld_round_shield),
            ("wpn_tower_pavise", build_tower_pavise),
        ]
        for wid, fn in weapon_builders:
            clear_scene()
            mats = build_material_palette(pbr_dir)
            objs = fn(mats)
            info = join_and_export(objs, WEAPONS_OUT / f"{wid}.glb", ground_z0=False)
            report["weapons"].append(info)
            print(f"[WEAPON OK] {info['file']:30s} verts={info['verts']:5d} tris={info['tris']:5d} bytes={info['bytes']:7d}")

    if do_all or "parts" in only_set:
        part_specs = [
            ("wpn_part_blade_long", lambda m: build_part_blade("long", m)),
            ("wpn_part_blade_broad", lambda m: build_part_blade("broad", m)),
            ("wpn_part_blade_leaf", lambda m: build_part_blade("leaf", m)),
            ("wpn_part_guard_cross", lambda m: build_part_guard("cross", m)),
            ("wpn_part_guard_ring", lambda m: build_part_guard("ring", m)),
            ("wpn_part_guard_winged", lambda m: build_part_guard("winged", m)),
            ("wpn_part_grip_leather", lambda m: build_part_grip("leather", m)),
            ("wpn_part_grip_iron", lambda m: build_part_grip("iron", m)),
            ("wpn_part_grip_ash", lambda m: build_part_grip("ash", m)),
            ("wpn_part_pommel_wheel", lambda m: build_part_pommel("wheel", m)),
            ("wpn_part_pommel_scent", lambda m: build_part_pommel("scent", m)),
            ("wpn_part_pommel_hawk", lambda m: build_part_pommel("hawk", m)),
        ]
        for pid, fn in part_specs:
            clear_scene()
            mats = build_material_palette(pbr_dir)
            objs = fn(mats)
            info = join_and_export(objs, WEAPONS_OUT / f"{pid}.glb", ground_z0=False)
            report["parts"].append(info)
            print(f"[PART OK]   {info['file']:30s} verts={info['verts']:5d} tris={info['tris']:5d} bytes={info['bytes']:7d}")

    if do_all or "mounts" in only_set:
        for variant in ("steppe_courser", "imperial_charger", "caravan_sumpter"):
            info = build_cultural_mount(variant, pbr_dir)
            report["mounts"].append(info)
            print(f"[MOUNT OK]  {info['file']:30s} verts={info['verts']:5d} bones={info['bones']:2d} anims={info['animations']} min_z={info['min_z_blender']} bytes={info['bytes']:7d}")

    if do_all or "siege" in only_set:
        siege_builders = [
            ("siege_trebuchet", build_trebuchet),
            ("siege_battering_ram", build_battering_ram),
            ("siege_tower", build_siege_tower),
        ]
        for sid, fn in siege_builders:
            clear_scene()
            mats = build_material_palette(pbr_dir)
            objs = fn(mats)
            info = join_and_export(objs, SIEGE_OUT / f"{sid}.glb", ground_z0=True)
            report["siege"].append(info)
            print(f"[SIEGE OK]  {info['file']:30s} verts={info['verts']:5d} tris={info['tris']:5d} min_z={info['bbox_blender_min'][2]} bytes={info['bytes']:7d}")

    rpt_path = Path(args.report)
    rpt_path.parent.mkdir(parents=True, exist_ok=True)
    rpt_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"WAVE 6 BLENDER REPORT SAVED: {rpt_path}")


if __name__ == "__main__":
    main()

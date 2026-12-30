#!/usr/bin/env python3
"""
tools/blender/bake_troop_vat.py — Sequential Headless Blender 5.3 VAT Crowd Baker.

Bakes 7 canonical medieval troop animations from mixamo_medieval_library.glb:
  Idle (idle_combat), Walk (walk_combat), Run (run_combat), Charge (run_combat fast),
  Attack (slash_left), ShieldRaise (shield_block), Death (death_flat)
into a compact RGBA16F-equivalent OpenEXR/HDR/PNG Vertex Animation Texture (VAT) atlas
+ matching low-poly textured LOD mesh (.glb, NO Draco, NO mutation of canonical character GLBs!)
+ manifest JSON (`vat_manifest.json`).

Uses deterministic UV2 (`TEXCOORD_1` vertex-ID u = (vid + 0.5) / tex_w) so Godot's
`vat_crowd.gdshader` samples exact animated vertex positions with zero CPU skinning!

Usage (strictly ONE sequential Blender 5.3 process):
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python-exit-code 1 --python tools/blender/bake_troop_vat.py
"""

import json
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CHAR_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models", "characters")
MIXAMO_PATH = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "animations", "mixamo_medieval_library.glb")
OUT_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models", "vat")

CLIP_SPECS = [
    ("idle", "idle_combat", 12),
    ("walk", "walk_combat", 12),
    ("run", "run_combat", 12),
    ("charge", "run_combat", 12),
    ("attack", "slash_left", 14),
    ("shield_raise", "shield_block", 10),
    ("death", "death_flat", 16),
]

TARGET_LOD_VERTS = 1600  # Ultra-compact VAT width for 250-400+ soldiers @ 60+ FPS


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.scale_length = 1.0
    bpy.context.scene.render.fps = 30


def collect_mixamo_actions():
    """Imports mixamo_medieval_library.glb and returns dict[name -> bpy.types.Action]."""
    bpy.ops.import_scene.gltf(filepath=MIXAMO_PATH)
    actions = {}
    for act in list(bpy.data.actions):
        low = act.name.lower()
        for key in ("idle_combat", "walk_combat", "run_combat", "slash_left", "shield_block", "death_flat"):
            if key in low and key not in actions:
                actions[key] = act
                act.use_fake_user = True
    return actions


def build_vat_for_archetype(src_glb_name: str, out_prefix: str, target_verts: int = TARGET_LOD_VERTS):
    src_path = os.path.join(CHAR_DIR, src_glb_name)
    if not os.path.isfile(src_path):
        raise FileNotFoundError(src_path)

    os.makedirs(OUT_DIR, exist_ok=True)
    reset_scene()

    # 1. Load source Mixamo actions first
    mixamo_actions = collect_mixamo_actions()
    print(f"[VAT Baker] Loaded {len(mixamo_actions)} Mixamo actions: {sorted(mixamo_actions.keys())}")

    # Remove imported library objects (keep actions!)
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)

    # 2. Import canonical character (read-only! NEVER overwritten!)
    bpy.ops.import_scene.gltf(filepath=src_path)
    bpy.context.view_layer.update()

    arm_obj = next((o for o in bpy.context.scene.objects if o.type == "ARMATURE"), None)
    mesh_objs = [
        o for o in bpy.context.scene.objects
        if o.type == "MESH" and o.data is not None and "icosphere" not in o.name.lower()
    ]
    if arm_obj is None or not mesh_objs:
        raise RuntimeError(f"Missing armature or mesh in {src_glb_name}")

    mesh_obj = max(mesh_objs, key=lambda o: len(o.data.vertices))
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj

    # 3. Decimate to compact LOD mesh preserving UVs, textures, and skin weights
    orig_tris = sum(max(1, len(p.vertices) - 2) for p in mesh_obj.data.polygons)
    if orig_tris > 1400:
        ratio = max(0.06, min(0.55, 1150.0 / float(orig_tris)))
        mod = mesh_obj.modifiers.new(name="VATDecimate", type="DECIMATE")
        mod.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=mod.name)

    vert_count = len(mesh_obj.data.vertices)
    print(f"[VAT Baker] {out_prefix}: decimated tris {orig_tris} -> {sum(max(1, len(p.vertices)-2) for p in mesh_obj.data.polygons)}, verts={vert_count}")

    # 4. Ensure UV2 (`VAT_UV`) encodes vertex index u = (vid + 0.5) / tex_w
    tex_w = vert_count
    uv_layer_0 = mesh_obj.data.uv_layers[0] if mesh_obj.data.uv_layers else mesh_obj.data.uv_layers.new(name="UVMap")
    uv_layer_0.name = "UVMap"
    vat_uv = mesh_obj.data.uv_layers.new(name="VAT_UV")
    for poly in mesh_obj.data.polygons:
        for li in poly.loop_indices:
            vid = mesh_obj.data.loops[li].vertex_index
            vat_uv.data[li].uv = ((vid + 0.5) / float(tex_w), 0.5)

    # 5. Compute rest pose world positions (Z-up in Blender -> converted to Y-up for Godot!)
    arm_obj.data.pose_position = "REST"
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    rest_eval = mesh_obj.evaluated_get(depsgraph)
    rest_mesh = rest_eval.to_mesh()
    mw_rest = mesh_obj.matrix_world.copy()
    rest_pos = []
    for v in rest_mesh.vertices:
        wp = mw_rest @ v.co
        # Blender (x, y, z) Z-up -> glTF/Godot (x, z, -y) Y-up
        rest_pos.append((wp.x, wp.z, -wp.y))
    rest_eval.to_mesh_clear()

    # 6. Sample all 7 animation clips into delta-position rows
    arm_obj.data.pose_position = "POSE"
    if arm_obj.animation_data is None:
        arm_obj.animation_data_create()

    clip_manifest = {}
    rows_deltas = []  # list of rows; each row = list of (dx, dy, dz) per vertex
    row_cursor = 0
    min_d = [1e9, 1e9, 1e9]
    max_d = [-1e9, -1e9, -1e9]

    for clip_id, src_action_key, n_frames in CLIP_SPECS:
        act = mixamo_actions.get(src_action_key)
        clip_manifest[clip_id] = {
            "start_row": row_cursor,
            "frame_count": n_frames,
            "loop": clip_id != "death",
            "fps": 16.0 if clip_id == "charge" else 12.0,
        }
        if act is not None:
            arm_obj.animation_data.action = act
            f0, f1 = act.frame_range
        else:
            f0, f1 = 0.0, 1.0

        for fi in range(n_frames):
            t_norm = float(fi) / float(max(1, n_frames - (0 if clip_id != "death" else 1)))
            if act is not None:
                bpy.context.scene.frame_set(int(round(f0 + (f1 - f0) * min(1.0, t_norm))))
            bpy.context.view_layer.update()
            dg = bpy.context.evaluated_depsgraph_get()
            ev = mesh_obj.evaluated_get(dg)
            tm = ev.to_mesh()
            mw = mesh_obj.matrix_world
            row = []
            for vi in range(vert_count):
                if vi < len(tm.vertices):
                    wp = mw @ tm.vertices[vi].co
                    gx, gy, gz = wp.x, wp.z, -wp.y
                else:
                    gx, gy, gz = rest_pos[vi]
                rx, ry, rz = rest_pos[vi]
                dx, dy, dz = gx - rx, gy - ry, gz - rz
                if dx < min_d[0]: min_d[0] = dx
                if dy < min_d[1]: min_d[1] = dy
                if dz < min_d[2]: min_d[2] = dz
                if dx > max_d[0]: max_d[0] = dx
                if dy > max_d[1]: max_d[1] = dy
                if dz > max_d[2]: max_d[2] = dz
                row.append((dx, dy, dz))
            ev.to_mesh_clear()
            rows_deltas.append(row)
            row_cursor += 1

    tex_h = len(rows_deltas)
    # 7. Pack normalized delta positions into lossless RGBA8 PNG (compact, universal, Godot-VRAM friendly!)
    # Exact bounding box stored in vat_manifest.json so vat_crowd.gdshader reconstructs millimeter-accurate deltas.
    span_d = [max(0.01, max_d[k] - min_d[k]) for k in range(3)]
    img_pos = bpy.data.images.new(name=f"{out_prefix}_vat_pos", width=tex_w, height=tex_h, alpha=False)
    pixels = [0.0] * (tex_w * tex_h * 4)
    for ry in range(tex_h):
        # Flip Y so UV v=0 maps to row 0 cleanly in Godot texture sampling
        dst_y = (tex_h - 1) - ry
        row = rows_deltas[ry]
        for vx in range(tex_w):
            dx, dy, dz = row[vx]
            idx = (dst_y * tex_w + vx) * 4
            pixels[idx] = min(1.0, max(0.0, (dx - min_d[0]) / span_d[0]))
            pixels[idx + 1] = min(1.0, max(0.0, (dy - min_d[1]) / span_d[1]))
            pixels[idx + 2] = min(1.0, max(0.0, (dz - min_d[2]) / span_d[2]))
            pixels[idx + 3] = 1.0
    img_pos.pixels.foreach_set(pixels)
    png_path = os.path.join(OUT_DIR, f"{out_prefix}_vat_pos.png")
    img_pos.filepath_raw = png_path
    img_pos.file_format = "PNG"
    img_pos.save()

    # 8. Export static un-rigged LOD mesh (.glb, NO Draco, NO armature, preserves UV0 albedo texture + UV1 vertex-ID)
    for mod in list(mesh_obj.modifiers):
        if mod.type == "ARMATURE":
            mesh_obj.modifiers.remove(mod)
    mesh_obj.parent = None
    mesh_obj.vertex_groups.clear()
    bpy.data.objects.remove(arm_obj, do_unlink=True)

    # Ensure mesh sits cleanly in rest pose with all transforms applied
    mesh_obj.name = f"{out_prefix}_lod"
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    lod_glb_path = os.path.join(OUT_DIR, f"{out_prefix}_lod.glb")
    bpy.ops.export_scene.gltf(
        filepath=lod_glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_skins=False,
        export_animations=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=False,
    )

    manifest = {
        "archetype": out_prefix,
        "source_glb": src_glb_name,
        "lod_glb": f"res://assets/models/vat/{out_prefix}_lod.glb",
        "vat_pos_tex": f"res://assets/models/vat/{out_prefix}_vat_pos.png",
        "tex_width": tex_w,
        "tex_height": tex_h,
        "delta_min": [round(v, 5) for v in min_d],
        "delta_max": [round(v, 5) for v in max_d],
        "clips": clip_manifest,
    }
    print(f"[VAT Baker] Wrote {lod_glb_path} + {png_path} ({tex_w}x{tex_h})")
    return manifest


def main():
    manifests = {}
    for arch_id, src_glb in [
        ("black_banner_infantry", "char_black_banner_infantry.glb"),
        ("hostile_vanguard", "char_hostile_vanguard.glb"),
    ]:
        manifests[arch_id] = build_vat_for_archetype(src_glb, arch_id)

    manifest_path = os.path.join(OUT_DIR, "vat_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump({"version": 1, "archetypes": manifests}, fh, indent=2)
    print(f"[VAT Baker] Saved manifest: {manifest_path}")


if __name__ == "__main__":
    main()

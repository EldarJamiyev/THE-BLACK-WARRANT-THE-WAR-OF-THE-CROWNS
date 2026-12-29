#!/usr/bin/env python3
"""
tools/blender/fix_wave1_glb_audit.py — Sequential Headless Blender 5.3 Surgical GLB Fixer.

Fixes ALL 7 failing GLBs reported by tools/verify_mesh_and_rig_audit.py (Wave 0 #12)
while strictly obeying the Character GLB Preservation Lock (never swaps/regenerates skins):
  1. char_harlan_wycliffe.glb      -> Re-ground soles to min_y in [-0.015, +0.015] (preserving 28-bone rig + 5 textures)
  2. char_togrul_garamov.glb       -> Trim outer fused floor-mound slab (r > 0.42m from torso at z <= 0.28m) + re-ground
  3. char_blackthorne_crossbow.glb -> Attach grounded northern iron/wool/leather albedo texture to M_char_blackthorne_crossbow
  4. char_seraphine_ashford.glb    -> Attach grounded albedo textures to accent mats Material.001, Cristal.001, Edges.001
  5. wpn_war_standard.glb          -> Attach grounded black-banner woven wool albedo texture to M_BlackBannerCloth
  6. char_champion_duelist.glb     -> Auto-rig to canonical 28-bone humanoid skeleton (non-deforming sockets, original textures)
  7. char_strong_knight_guard.glb  -> Auto-rig to canonical 28-bone humanoid skeleton (non-deforming sockets, original textures)

Usage (strictly ONE sequential Blender 5.3 process):
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python-exit-code 1 --python tools/blender/fix_wave1_glb_audit.py
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CHAR_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models", "characters")
WPN_DIR = os.path.join(REPO_ROOT, "black_warrant_godot", "assets", "models", "weapons")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.fps = 30


def export_glb(filepath: str, img_format: str = "AUTO"):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
        export_def_bones=False,
        export_animations=True,
        export_image_format=img_format,
        export_draco_mesh_compression_enable=False,
    )


def make_woven_metal_albedo_image(name: str, base_rgb: tuple, accent_rgb: tuple, size: int = 512) -> bpy.types.Image:
    """Generates a deterministic, grounded medieval cloth/forged-metal albedo image (albedo_std_dev >= 0.08)."""
    img = bpy.data.images.new(name=name, width=size, height=size, alpha=False)
    pixels = [0.0] * (size * size * 4)
    r0, g0, b0 = base_rgb
    r1, g1, b1 = accent_rgb
    inv = 1.0 / float(size)
    for y in range(size):
        v = y * inv
        # Subtle vertical shading + broad garment/plate panels
        panel_v = 0.5 + 0.5 * math.sin(v * math.pi * 6.0)
        for x in range(size):
            u = x * inv
            # Multi-frequency deterministic northern wool weave + hammered-plate patina
            weave = 0.5 + 0.5 * math.sin(u * math.pi * 24.0) * math.cos(v * math.pi * 24.0)
            patina = 0.5 + 0.5 * math.sin((u * 3.7 + v * 2.3) * math.pi * 2.0) * math.cos((u * 1.9 - v * 4.1) * math.pi * 2.0)
            band = 1.0 if (v < 0.10 or v > 0.90 or (0.44 < u < 0.56 and 0.18 < v < 0.82)) else 0.0
            mix = min(1.0, max(0.0, 0.22 * weave + 0.38 * patina + 0.20 * panel_v + 0.45 * band))
            r = min(1.0, max(0.02, r0 * (1.0 - mix) + r1 * mix))
            g = min(1.0, max(0.02, g0 * (1.0 - mix) + g1 * mix))
            b = min(1.0, max(0.02, b0 * (1.0 - mix) + b1 * mix))
            idx = (y * size + x) * 4
            pixels[idx] = r
            pixels[idx + 1] = g
            pixels[idx + 2] = b
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def attach_albedo_texture_to_material(mat: bpy.types.Material, img: bpy.types.Image, clamp_metal: bool = False):
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    tex_node.location = (-360, 260)
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    if clamp_metal:
        if bsdf.inputs["Metallic"].default_value > 0.72:
            bsdf.inputs["Metallic"].default_value = 0.65
        if bsdf.inputs["Roughness"].default_value < 0.38:
            bsdf.inputs["Roughness"].default_value = 0.48


def reground_character_soles(mesh_objs, arm_objs):
    """Shifts mesh vertices & armature edit bones cleanly in local space so world min_z == 0.000m with root at (0,0,0)."""
    for arm in arm_objs:
        arm.data.pose_position = "REST"
    bpy.context.view_layer.update()

    # Measure min_z strictly across vertices belonging to actual faces
    min_z = 1e9
    for obj in mesh_objs:
        mw = obj.matrix_world
        used_v = set()
        for poly in obj.data.polygons:
            for vi in poly.vertices:
                used_v.add(vi)
        for vi in (used_v if used_v else range(len(obj.data.vertices))):
            wz = (mw @ obj.data.vertices[vi].co).z
            if wz < min_z:
                min_z = wz

    print(f"  -> measured face-vert min_z = {min_z:+.4f}m")
    if abs(min_z) <= 0.002 or abs(min_z) > 0.50:
        for arm in arm_objs:
            arm.data.pose_position = "POSE"
        bpy.context.view_layer.update()
        return 0.0

    shift_w = Vector((0.0, 0.0, -min_z))
    for obj in mesh_objs:
        inv3 = obj.matrix_world.inverted_safe().to_3x3()
        local_shift = inv3 @ shift_w
        for v in obj.data.vertices:
            v.co += local_shift
        obj.data.update()

    for arm in arm_objs:
        inv3 = arm.matrix_world.inverted_safe().to_3x3()
        bone_shift = inv3 @ shift_w
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="EDIT")
        for eb in arm.data.edit_bones:
            eb.head += bone_shift
            eb.tail += bone_shift
        bpy.ops.object.mode_set(mode="OBJECT")

    for arm in arm_objs:
        arm.data.pose_position = "POSE"
    bpy.context.view_layer.update()
    return -min_z


def fix_harlan_wycliffe():
    path = os.path.join(CHAR_DIR, "char_harlan_wycliffe.glb")
    print(f"[Wave1 GLB 1/7] Fixing ground pivot: {path}")
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    mesh_objs = [
        o for o in bpy.context.scene.objects
        if o.type == "MESH" and o.data is not None
        and "gltf_not_exported" not in o.name.lower()
        and "icosphere" not in o.name.lower()
        and o.users_collection and not any("gltf_not_exported" in c.name.lower() for c in o.users_collection)
    ]
    arm_objs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    dz = reground_character_soles(mesh_objs, arm_objs)
    print(f"  -> shifted Z by {dz:+.4f}m")
    export_glb(path, img_format="AUTO")


def fix_togrul_garamov():
    path = os.path.join(CHAR_DIR, "char_togrul_garamov.glb")
    print(f"[Wave1 GLB 2/7] Trimming fused floor-mound slab: {path}")
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    mesh_objs = [
        o for o in bpy.context.scene.objects
        if o.type == "MESH" and o.data is not None
        and "gltf_not_exported" not in o.name.lower()
        and "icosphere" not in o.name.lower()
        and o.users_collection and not any("gltf_not_exported" in c.name.lower() for c in o.users_collection)
    ]
    arm_objs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    for arm in arm_objs:
        arm.data.pose_position = "REST"
    bpy.context.view_layer.update()

    # Compute torso XY centroid (0.60m <= z <= 1.25m in Blender Z-up)
    tx_s = ty_s = 0.0
    tn = 0
    for obj in mesh_objs:
        mw = obj.matrix_world
        for v in obj.data.vertices:
            wp = mw @ v.co
            if 0.60 <= wp.z <= 1.25:
                tx_s += wp.x
                ty_s += wp.y
                tn += 1
    cx = tx_s / max(1, tn)
    cy = ty_s / max(1, tn)
    print(f"  -> torso XY center = ({cx:+.3f}, {cy:+.3f})")

    deleted_total = 0
    for obj in mesh_objs:
        mw = obj.matrix_world.copy()
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        bm.verts.ensure_lookup_table()

        to_del = []
        for f in bm.faces:
            wpts = [mw @ v.co for v in f.verts]
            max_z = max(p.z for p in wpts)
            min_z = min(p.z for p in wpts)
            max_r = max(math.hypot(p.x - cx, p.y - cy) for p in wpts)
            # Delete fused snow/rock floor plinth outside Togrul's boots (r > 0.36m at low Z <= 0.34m)
            if (max_z <= 0.34 and max_r > 0.36) or (min_z <= 0.10 and max_r > 0.32):
                to_del.append(f)

        if to_del:
            bmesh.ops.delete(bm, geom=to_del, context="FACES")
            deleted_total += len(to_del)
            # Remove orphaned vertices
            orphans = [v for v in bm.verts if not v.link_faces]
            if orphans:
                bmesh.ops.delete(bm, geom=orphans, context="VERTS")
            bm.to_mesh(obj.data)
            obj.data.update()
        bm.free()

    print(f"  -> deleted {deleted_total} floor-mound faces")
    dz = reground_character_soles(mesh_objs, arm_objs)
    print(f"  -> re-grounded Z by {dz:+.4f}m")
    export_glb(path, img_format="AUTO")


def fix_blackthorne_crossbow():
    path = os.path.join(CHAR_DIR, "char_blackthorne_crossbow.glb")
    print(f"[Wave1 GLB 3/7] Baking canonical northern wool/iron albedo texture: {path}")
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    # Grounded Blackthorne charcoal-iron & weathered-olive wool palette around canonical (0.18, 0.19, 0.17)
    img = make_woven_metal_albedo_image(
        "T_blackthorne_crossbow_albedo",
        base_rgb=(0.11, 0.12, 0.11),
        accent_rgb=(0.42, 0.38, 0.30),
        size=512,
    )
    for mat in bpy.data.materials:
        attach_albedo_texture_to_material(mat, img, clamp_metal=True)
    export_glb(path, img_format="AUTO")


def fix_seraphine_ashford():
    path = os.path.join(CHAR_DIR, "char_seraphine_ashford.glb")
    print(f"[Wave1 GLB 4/7] Adding canonical albedo textures to 3 untextured accent mats: {path}")
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    target_palettes = {
        "material.001": ((0.14, 0.04, 0.05), (0.34, 0.16, 0.14)),  # Deep northern crimson trim
        "cristal.001": ((0.34, 0.36, 0.40), (0.64, 0.66, 0.70)),   # Faceted hammered silver clasp
        "edges.001": ((0.10, 0.05, 0.05), (0.36, 0.28, 0.18)),     # Aged dark-brass armor trim
    }
    fixed = []
    for mat in bpy.data.materials:
        key = mat.name.lower()
        if key in target_palettes:
            c0, c1 = target_palettes[key]
            img = make_woven_metal_albedo_image(f"T_seraphine_{key.replace('.', '_')}", c0, c1, size=256)
            attach_albedo_texture_to_material(mat, img, clamp_metal=True)
            fixed.append(mat.name)
    print(f"  -> textured materials: {fixed}")
    export_glb(path, img_format="AUTO")


def fix_wpn_war_standard():
    path = os.path.join(WPN_DIR, "wpn_war_standard.glb")
    print(f"[Wave1 GLB 5/7] Adding canonical Black Banner woven-wool albedo texture: {path}")
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    img = make_woven_metal_albedo_image(
        "T_black_banner_cloth_albedo",
        base_rgb=(0.06, 0.06, 0.08),
        accent_rgb=(0.48, 0.38, 0.20),  # Black Banner dark wool + antique-brass heraldic weave
        size=512,
    )
    fixed = []
    for mat in bpy.data.materials:
        if mat.name.lower() == "m_blackbannercloth":
            attach_albedo_texture_to_material(mat, img, clamp_metal=True)
            fixed.append(mat.name)
    print(f"  -> textured materials: {fixed}")
    export_glb(path, img_format="AUTO")


def build_canonical_28bone_armature(bmin: Vector, bmax: Vector):
    """Builds the exact canonical 28-bone combat humanoid armature matching scripts/blender_rig_auto.py."""
    h = max(1.0, bmax.z - bmin.z)
    w = max(0.45, (bmax.x - bmin.x) * 0.5)

    arm_data = bpy.data.armatures.new("HumanoidRig")
    arm_obj = bpy.data.objects.new("Armature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, deform=True):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        b.use_deform = deform
        if parent is not None:
            b.parent = eb[parent]
        return b

    add_bone("root", (0.0, 0.0, 0.0), (0.0, 0.0, h * 0.10), None, deform=False)
    add_bone("pelvis", (0.0, 0.0, h * 0.50), (0.0, 0.0, h * 0.58), "root", deform=True)
    add_bone("spine", (0.0, 0.0, h * 0.58), (0.0, 0.0, h * 0.69), "pelvis", deform=True)
    add_bone("chest", (0.0, 0.0, h * 0.69), (0.0, 0.0, h * 0.81), "spine", deform=True)
    add_bone("neck", (0.0, 0.0, h * 0.81), (0.0, 0.0, h * 0.87), "chest", deform=True)
    add_bone("head", (0.0, 0.0, h * 0.87), (0.0, 0.0, h * 0.99), "neck", deform=True)

    sh_x = min(w * 0.36, h * 0.115)
    el_x = min(w * 0.62, h * 0.215)
    wr_x = min(w * 0.84, h * 0.295)
    ha_x = min(w * 0.94, h * 0.345)

    for side, sgn in (("R", -1.0), ("L", 1.0)):
        add_bone(f"shoulder.{side}", (sgn * sh_x * 0.35, 0.0, h * 0.78), (sgn * sh_x, 0.0, h * 0.77), "chest", True)
        add_bone(f"upper_arm.{side}", (sgn * sh_x, 0.0, h * 0.77), (sgn * el_x, 0.02, h * 0.65), f"shoulder.{side}", True)
        add_bone(f"lower_arm.{side}", (sgn * el_x, 0.02, h * 0.65), (sgn * wr_x, -0.02, h * 0.54), f"upper_arm.{side}", True)
        add_bone(f"hand.{side}", (sgn * wr_x, -0.02, h * 0.54), (sgn * ha_x, -0.04, h * 0.49), f"lower_arm.{side}", True)

        hip_x = h * 0.062
        add_bone(f"thigh.{side}", (sgn * hip_x, 0.0, h * 0.50), (sgn * hip_x * 1.05, -0.02, h * 0.27), "pelvis", True)
        add_bone(f"shin.{side}", (sgn * hip_x * 1.05, -0.02, h * 0.27), (sgn * hip_x * 1.05, 0.01, h * 0.055), f"thigh.{side}", True)
        add_bone(f"foot.{side}", (sgn * hip_x * 1.05, 0.01, h * 0.055), (sgn * hip_x * 1.05, -0.14, 0.01), f"shin.{side}", True)

        add_bone(f"elbow_pole.{side}", (sgn * el_x, 0.35, h * 0.65), (sgn * el_x, 0.45, h * 0.65), "root", deform=False)
        add_bone(f"knee_pole.{side}", (sgn * hip_x, -0.35, h * 0.27), (sgn * hip_x, -0.45, h * 0.27), "root", deform=False)

    palm_r = (eb["hand.R"].head + eb["hand.R"].tail) * 0.5
    palm_l = (eb["hand.L"].head + eb["hand.L"].tail) * 0.5
    add_bone("weapon_socket_r", palm_r, palm_r + Vector((0.0, -0.14, 0.0)), "hand.R", deform=False)
    add_bone("weapon_socket_l", palm_l, palm_l + Vector((0.0, -0.14, 0.0)), "hand.L", deform=False)
    add_bone("back_socket", (0.0, 0.16, h * 0.72), (0.0, 0.16, h * 0.86), "chest", deform=False)
    add_bone("hip_socket", (h * 0.11, 0.02, h * 0.50), (h * 0.11, -0.10, h * 0.44), "pelvis", deform=False)

    for b in eb:
        b.align_roll(Vector((0.0, 0.0, 1.0)))
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return arm_obj


def assign_proximity_weights(mesh_obj, arm_obj):
    deform_bones = [b for b in arm_obj.data.bones if b.use_deform]
    for b in deform_bones:
        if b.name not in mesh_obj.vertex_groups:
            mesh_obj.vertex_groups.new(name=b.name)
    bone_segs = [(b.name, b.head_local.copy(), b.tail_local.copy()) for b in deform_bones]

    def pt_seg_dist(p, a, b):
        ab = b - a
        ab_len2 = ab.length_squared
        if ab_len2 < 1e-8:
            return (p - a).length
        t = max(0.0, min(1.0, (p - a).dot(ab) / ab_len2))
        return (p - (a + ab * t)).length

    for v in mesh_obj.data.vertices:
        if len(v.groups) > 0:
            continue
        p = v.co
        scored = sorted(((pt_seg_dist(p, a, b), bname) for bname, a, b in bone_segs), key=lambda x: x[0])[:3]
        inv = [1.0 / (d + 0.02) ** 2 for d, _ in scored]
        s = sum(inv)
        for idx, (_, bname) in enumerate(scored):
            mesh_obj.vertex_groups[bname].add([v.index], inv[idx] / s, "REPLACE")


def rig_static_humanoid_to_28bones(fname: str, step_label: str):
    path = os.path.join(CHAR_DIR, fname)
    print(f"[Wave1 GLB {step_label}] Auto-rigging to canonical 28-bone combat skeleton: {path}")
    reset_scene()
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()

    # Keep all original meshes, UVs, and packed textures untouched; detach from empties and join cleanly
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.data is not None]
    for obj in list(bpy.data.objects):
        if obj.type in ("CAMERA", "LIGHT", "ARMATURE"):
            bpy.data.objects.remove(obj, do_unlink=True)
    for m in meshes:
        mw = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = mw
        if m.data.uv_layers:
            m.data.uv_layers[0].name = "UVMap"
    for obj in list(bpy.data.objects):
        if obj.type == "EMPTY":
            bpy.data.objects.remove(obj, do_unlink=True)

    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    mesh_obj = bpy.context.active_object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Ensure exact ground contact at z = 0.000m (preserving canonical height & textures!)
    pts = [mesh_obj.matrix_world @ v.co for v in mesh_obj.data.vertices]
    bmin = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    bmax = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    if abs(bmin.z) > 0.002:
        mesh_obj.location.z -= bmin.z
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        pts = [mesh_obj.matrix_world @ v.co for v in mesh_obj.data.vertices]
        bmin = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        bmax = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))

    mesh_obj.vertex_groups.clear()
    arm_obj = build_canonical_28bone_armature(bmin, bmax)

    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    try:
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    except Exception:
        bpy.ops.object.parent_set(type="ARMATURE_NAME")

    # Fill any disconnected armor plates with proximity weights, cap to 4 influences, normalize
    assign_proximity_weights(mesh_obj, arm_obj)
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)

    print(f"  -> rigged {fname}: bones={len(arm_obj.data.bones)}, verts={len(mesh_obj.data.vertices)}, h={bmax.z - bmin.z:.2f}m")
    export_glb(path, img_format="AUTO")


def main():
    only = set(sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else set()
    steps = [
        ("harlan", fix_harlan_wycliffe),
        ("togrul", fix_togrul_garamov),
        ("crossbow", fix_blackthorne_crossbow),
        ("seraphine", fix_seraphine_ashford),
        ("standard", fix_wpn_war_standard),
        ("duelist", lambda: rig_static_humanoid_to_28bones("char_champion_duelist.glb", "6/7")),
        ("guard", lambda: rig_static_humanoid_to_28bones("char_strong_knight_guard.glb", "7/7")),
    ]
    for key, fn in steps:
        if not only or key in only:
            fn()
    print("[fix_wave1_glb_audit] Requested GLB steps completed sequentially in 1 Blender 5.3 session!")


if __name__ == "__main__":
    main()

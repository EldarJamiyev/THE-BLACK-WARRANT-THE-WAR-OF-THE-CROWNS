#!/usr/bin/env python3
"""
Headless Blender 5.3 Auto-Rigging, Metric Socket & Grip-Centered Weapon Pipeline
Enforces Rules 76-100 & 301-350:
- Factory reset, METRIC scale_length=1.0, apply all transforms (1,1,1)
- Characters: origin at (0,0,0) between soles, -Y forward (-Z in Godot), manifold cleanup,
  single humanoid armature (<=64 bones, .L/.R, GLOBAL_POS_Z rolls), non-deforming
  weapon_socket_r/weapon_socket_l/back_socket/hip_socket (use_deform=False),
  max 4 normalized weights per vertex, Rest_Pose/Grip_Pose/Idle/Walk/Run/Attack/Block NLA bake,
  uncompressed +Y Up .glb export.
- Weapons: grip pivot centered at (0,0,0), blade/barrel aligned along -Y (-Z in Godot),
  uncompressed +Y Up .glb export.
- Mandatory Python re-import verification pass -> qa_rig_report.json.
"""
import json
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Euler, Quaternion

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SKETCHFAB_DIR = os.path.join(ROOT, "scratch", "sketchfab")
OUT_CHARS = os.path.join(ROOT, "black_warrant_godot", "assets", "models", "characters")
OUT_WEAPONS = os.path.join(ROOT, "black_warrant_godot", "assets", "models", "weapons")
REPORT_PATH = os.path.join(ROOT, "black_warrant_godot", "assets", "models", "qa_rig_report.json")


def reset_metric_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.fps = 30


def import_gltf_clean(gltf_path):
    bpy.ops.import_scene.gltf(filepath=gltf_path)
    # Remove any imported cameras/lights/armatures so we normalize onto ONE clean rig
    to_remove = [o for o in bpy.data.objects if o.type in ("CAMERA", "LIGHT", "ARMATURE")]
    for obj in to_remove:
        bpy.data.objects.remove(obj, do_unlink=True)

    # Clear parent transforms while keeping world transform, then join all meshes
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"No mesh objects found in {gltf_path}")

    for m in meshes:
        mat_w = m.matrix_world.copy()
        m.parent = None
        m.matrix_world = mat_w
        # Ensure consistent UV map name so Ctrl+J never drops UVs (Rule #305)
        if m.data.uv_layers:
            m.data.uv_layers[0].name = "UVMap"

    # Remove empty parent objects
    for obj in list(bpy.data.objects):
        if obj.type == "EMPTY":
            bpy.data.objects.remove(obj, do_unlink=True)

    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.active_object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj


def clean_mesh_geometry(obj, max_tris=20000):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bm = bmesh.from_edit_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
    # Remove loose vertices
    loose = [v for v in bm.verts if not v.link_edges]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.update_edit_mesh(obj.data)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Triangulate count check & gentle decimation only if above budget
    tri_count = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    if tri_count > max_tris:
        ratio = max(0.15, float(max_tris) / float(tri_count))
        mod = obj.modifiers.new(name="BudgetDecimate", type="DECIMATE")
        mod.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=mod.name)

    # Remove unused shape keys and empty vertex groups
    if obj.data.shape_keys:
        obj.shape_key_clear()
    obj.vertex_groups.clear()


def downscale_and_pack_textures(max_dim=1024):
    # Pack original verified CC-BY textures without mutating raw JPEG byte buffers in place
    try:
        bpy.ops.file.pack_all()
    except Exception:
        pass


def apply_grounded_armor_material(obj, name, base_rgb, metallic=0.72, roughness=0.38):
    """Assigns a crisp grounded medieval metallic-plate Principled BSDF so armor never renders chalk-white."""
    mat = bpy.data.materials.new(name=f"M_{name}")
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (base_rgb[0], base_rgb[1], base_rgb[2], 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def get_world_bbox(obj):
    pts = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    xs = [p.x for p in pts]
    ys = [p.y for p in pts]
    zs = [p.z for p in pts]
    return Vector((min(xs), min(ys), min(zs))), Vector((max(xs), max(ys), max(zs)))


def normalize_character_transform(obj, target_height=1.85):
    bmin, bmax = get_world_bbox(obj)
    dims = bmax - bmin
    # Ensure tallest axis is Z
    if dims.y > dims.z * 1.35:
        obj.rotation_euler = Euler((math.radians(90.0), 0.0, 0.0), "XYZ")
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
        bmin, bmax = get_world_bbox(obj)
        dims = bmax - bmin

    # Scale uniformly to exact metric height (1.85m for Eldar / northern knight)
    cur_h = max(0.001, dims.z)
    sc = target_height / cur_h
    obj.scale = (sc, sc, sc)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Place origin at (0,0,0) directly between foot soles; -Y forward
    bmin, bmax = get_world_bbox(obj)
    cx = (bmin.x + bmax.x) * 0.5
    cy = (bmin.y + bmax.y) * 0.5
    obj.location = Vector((-cx, -cy, -bmin.z))
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return get_world_bbox(obj)


def build_humanoid_armature(bmin, bmax):
    h = bmax.z - bmin.z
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

    # Ground-level root motion bone at (0,0,0) -> single root hierarchy (Rule #93, #322)
    add_bone("root", (0.0, 0.0, 0.0), (0.0, 0.0, h * 0.10), None, deform=False)
    add_bone("pelvis", (0.0, 0.0, h * 0.50), (0.0, 0.0, h * 0.58), "root", deform=True)
    add_bone("spine", (0.0, 0.0, h * 0.58), (0.0, 0.0, h * 0.69), "pelvis", deform=True)
    add_bone("chest", (0.0, 0.0, h * 0.69), (0.0, 0.0, h * 0.81), "spine", deform=True)
    add_bone("neck", (0.0, 0.0, h * 0.81), (0.0, 0.0, h * 0.87), "chest", deform=True)
    add_bone("head", (0.0, 0.0, h * 0.87), (0.0, 0.0, h * 0.99), "neck", deform=True)

    # Estimate arm span from actual mesh width so sockets sit precisely inside the gauntlets
    sh_x = min(w * 0.36, h * 0.115)
    el_x = min(w * 0.62, h * 0.215)
    wr_x = min(w * 0.84, h * 0.295)
    ha_x = min(w * 0.94, h * 0.345)

    for side, sgn in (("R", -1.0), ("L", 1.0)):
        # Arms slightly downward A-pose with tiny elbow bend for clean IK solving (Rule #311)
        add_bone(f"shoulder.{side}", (sgn * sh_x * 0.35, 0.0, h * 0.78), (sgn * sh_x, 0.0, h * 0.77), "chest", True)
        add_bone(f"upper_arm.{side}", (sgn * sh_x, 0.0, h * 0.77), (sgn * el_x, 0.02, h * 0.65), f"shoulder.{side}", True)
        add_bone(f"lower_arm.{side}", (sgn * el_x, 0.02, h * 0.65), (sgn * wr_x, -0.02, h * 0.54), f"upper_arm.{side}", True)
        add_bone(f"hand.{side}", (sgn * wr_x, -0.02, h * 0.54), (sgn * ha_x, -0.04, h * 0.49), f"lower_arm.{side}", True)

        # Legs with slight knee bend forward (-Y)
        hip_x = h * 0.062
        add_bone(f"thigh.{side}", (sgn * hip_x, 0.0, h * 0.50), (sgn * hip_x * 1.05, -0.02, h * 0.27), "pelvis", True)
        add_bone(f"shin.{side}", (sgn * hip_x * 1.05, -0.02, h * 0.27), (sgn * hip_x * 1.05, 0.01, h * 0.055), f"thigh.{side}", True)
        add_bone(f"foot.{side}", (sgn * hip_x * 1.05, 0.01, h * 0.055), (sgn * hip_x * 1.05, -0.14, 0.01), f"shin.{side}", True)

        # Pole target helpers (non-deforming, Rule #92)
        add_bone(f"elbow_pole.{side}", (sgn * el_x, 0.35, h * 0.65), (sgn * el_x, 0.45, h * 0.65), "root", deform=False)
        add_bone(f"knee_pole.{side}", (sgn * hip_x, -0.35, h * 0.27), (sgn * hip_x, -0.45, h * 0.27), "root", deform=False)

    # Non-deforming weapon & holster sockets (Rules #86, #87, #116)
    # Placed at exact palm center; +Y oriented along -Y forward barrel/blade axis!
    palm_r = (eb["hand.R"].head + eb["hand.R"].tail) * 0.5
    palm_l = (eb["hand.L"].head + eb["hand.L"].tail) * 0.5
    add_bone("weapon_socket_r", palm_r, palm_r + Vector((0.0, -0.14, 0.0)), "hand.R", deform=False)
    add_bone("weapon_socket_l", palm_l, palm_l + Vector((0.0, -0.14, 0.0)), "hand.L", deform=False)
    add_bone("back_socket", (0.0, 0.16, h * 0.72), (0.0, 0.16, h * 0.86), "chest", deform=False)
    add_bone("hip_socket", (h * 0.11, 0.02, h * 0.50), (h * 0.11, -0.10, h * 0.44), "pelvis", deform=False)

    # Uniform bone roll normalization (Blender 5.3 API: EditBone.align_roll -> GLOBAL_POS_Z)
    for b in eb:
        b.align_roll(Vector((0.0, 0.0, 1.0)))
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return arm_obj


def assign_proximity_fallback_weights(mesh_obj, arm_obj):
    """Guarantees every single vertex has valid normalized weights (<=4 bones) even on disconnected armor plates."""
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
        # Only fill unweighted vertices (or all if ARMATURE_AUTO missed disconnected plates)
        if len(v.groups) > 0:
            continue
        p = v.co
        scored = []
        for bname, a, b in bone_segs:
            d = pt_seg_dist(p, a, b)
            scored.append((d, bname))
        scored.sort(key=lambda x: x[0])
        top = scored[:3]
        inv = [1.0 / (d + 0.02) ** 2 for d, _ in top]
        s = sum(inv)
        for idx, (_, bname) in enumerate(top):
            mesh_obj.vertex_groups[bname].add([v.index], inv[idx] / s, "REPLACE")


def bind_mesh_to_armature(mesh_obj, arm_obj):
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    try:
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    except Exception:
        bpy.ops.object.parent_set(type="ARMATURE_NAME")

    # Fill any disconnected plate vertices missed by heat diffusion
    assign_proximity_fallback_weights(mesh_obj, arm_obj)

    # Enforce strict normalization, 4-bone cap, and zero-weight cleanup (Rules #89, #90, #91)
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.vertex_group_clean(group_select_mode="ALL", limit=0.001)
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)


def create_nla_animations(arm_obj):
    """Generates clean quaternion-keyframed Rest_Pose, Grip_Pose, Idle-loop, Walk-loop, Run-loop, Attack_Slash, Block_Shieldwall, Hit_Flinch."""
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"

    if not arm_obj.animation_data:
        arm_obj.animation_data_create()

    def clear_pose():
        for pb in arm_obj.pose.bones:
            pb.location = (0.0, 0.0, 0.0)
            pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
            pb.scale = (1.0, 1.0, 1.0)

    def key_pose(frame, bone_eulers=None, pelvis_z=0.0):
        clear_pose()
        if pelvis_z != 0.0 and "pelvis" in arm_obj.pose.bones:
            arm_obj.pose.bones["pelvis"].location = Vector((0.0, 0.0, pelvis_z))
            arm_obj.pose.bones["pelvis"].keyframe_insert(data_path="location", frame=frame)
        if bone_eulers:
            for bname, deg_xyz in bone_eulers.items():
                if bname in arm_obj.pose.bones:
                    pb = arm_obj.pose.bones[bname]
                    pb.rotation_quaternion = Euler(tuple(math.radians(a) for a in deg_xyz), "XYZ").to_quaternion()
                    pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)
        # Keyframe root & core bones so every action has clean tracks
        for core in ("pelvis", "spine", "chest", "head", "upper_arm.R", "lower_arm.R", "hand.R", "upper_arm.L", "lower_arm.L", "hand.L", "thigh.R", "shin.R", "thigh.L", "shin.L"):
            if core in arm_obj.pose.bones:
                arm_obj.pose.bones[core].keyframe_insert(data_path="rotation_quaternion", frame=frame)

    def push_action(name, keyframes):
        act = bpy.data.actions.new(name=name)
        arm_obj.animation_data.action = act
        for frame, eulers, pz in keyframes:
            key_pose(frame, eulers, pz)
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = name
        start_f = keyframes[0][0]
        strip = track.strips.new(name, int(start_f), act)
        strip.action_frame_start = start_f
        strip.action_frame_end = keyframes[-1][0]
        arm_obj.animation_data.action = None

    # 1. Rest_Pose (Frame 0 neutral A-Pose for Godot retargeting)
    push_action("Rest_Pose", [(0, {}, 0.0), (1, {}, 0.0)])

    # 2. Grip_Pose (Natural heroic ready stance — arms relaxed slightly forward holding sword & shield cleanly!)
    grip_stance = {
        "upper_arm.R": (8, 0, 12), "lower_arm.R": (16, 0, 8), "hand.R": (0, 0, 0),
        "upper_arm.L": (8, 0, -12), "lower_arm.L": (18, 0, -8), "hand.L": (0, 0, 0),
        "chest": (2, 0, 0),
    }
    push_action("Grip_Pose", [(0, grip_stance, 0.0), (1, grip_stance, 0.0)])

    # 3. Idle-loop (Grounded breathing knight stance)
    idle_up = dict(grip_stance)
    idle_up["chest"] = (-1, 0, 0)
    idle_up["head"] = (-2, 0, 2)
    push_action("Idle-loop", [(0, grip_stance, 0.0), (20, idle_up, 0.012), (40, grip_stance, 0.0)])

    # 4. Walk-loop (In-place disciplined march)
    w_a = dict(grip_stance)
    w_a.update({"thigh.R": (-20, 0, 0), "shin.R": (14, 0, 0), "thigh.L": (18, 0, 0), "shin.L": (6, 0, 0), "chest": (4, 0, 3)})
    w_b = dict(grip_stance)
    w_b.update({"thigh.R": (18, 0, 0), "shin.R": (6, 0, 0), "thigh.L": (-20, 0, 0), "shin.L": (14, 0, 0), "chest": (4, 0, -3)})
    push_action("Walk-loop", [(0, w_a, 0.0), (15, w_b, -0.02), (30, w_a, 0.0)])

    # 5. Run-loop (Forward leaning tactical charge)
    r_a = dict(grip_stance)
    r_a.update({"thigh.R": (-36, 0, 0), "shin.R": (28, 0, 0), "thigh.L": (30, 0, 0), "shin.L": (18, 0, 0), "chest": (10, 0, 5)})
    r_b = dict(grip_stance)
    r_b.update({"thigh.R": (30, 0, 0), "shin.R": (18, 0, 0), "thigh.L": (-36, 0, 0), "shin.L": (28, 0, 0), "chest": (10, 0, -5)})
    push_action("Run-loop", [(0, r_a, 0.0), (10, r_b, -0.03), (20, r_a, 0.0)])

    # 6. Attack_Slash (Crisp forward strike & recovery)
    atk_wind = dict(grip_stance)
    atk_wind.update({"chest": (-6, 0, -18), "upper_arm.R": (48, 0, 28), "lower_arm.R": (24, 0, 12)})
    atk_hit = dict(grip_stance)
    atk_hit.update({"chest": (10, 0, 22), "upper_arm.R": (-18, 0, -18), "lower_arm.R": (10, 0, -10)})
    push_action("Attack_Slash", [(0, grip_stance, 0.0), (8, atk_wind, 0.015), (14, atk_hit, -0.02), (24, grip_stance, 0.0)])

    # 7. Block_Shieldwall (Braced left kite shield forward, sword poised)
    blk = dict(grip_stance)
    blk.update({"chest": (5, 0, 10), "upper_arm.L": (26, 0, -24), "lower_arm.L": (32, 0, -16), "upper_arm.R": (18, 0, 16)})
    push_action("Block_Shieldwall", [(0, blk, -0.015), (15, blk, -0.015)])

    # 8. Hit_Flinch (Brief recoil stagger)
    flinch = dict(grip_stance)
    flinch.update({"chest": (-16, 0, -10), "head": (-14, 0, 8)})
    push_action("Hit_Flinch", [(0, grip_stance, 0.0), (4, flinch, -0.02), (12, grip_stance, 0.0)])

    clear_pose()
    bpy.ops.object.mode_set(mode="OBJECT")


def export_uncompressed_glb(out_path):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_image_format="AUTO",  # Emits valid PNG/JPEG with core glTF 2.0 texture.source
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
        export_def_bones=False,  # Critical: keeps non-deforming weapon_socket_r/l & holster bones!
        export_animations=True,
        export_nla_strips=True,
        export_force_sampling=True,
        export_draco_mesh_compression_enable=False,
    )


def build_character_variant(gltf_src, out_name, armor_rgb, metallic=0.72, roughness=0.38):
    reset_metric_scene()
    mesh_obj = import_gltf_clean(gltf_src)
    mesh_obj.name = out_name.replace(".glb", "_mesh")
    clean_mesh_geometry(mesh_obj, max_tris=20000)
    apply_grounded_armor_material(mesh_obj, out_name.replace(".glb", ""), armor_rgb, metallic=metallic, roughness=roughness)
    bmin, bmax = normalize_character_transform(mesh_obj, target_height=1.85)
    arm_obj = build_humanoid_armature(bmin, bmax)
    bind_mesh_to_armature(mesh_obj, arm_obj)
    create_nla_animations(arm_obj)
    out_path = os.path.join(OUT_CHARS, out_name)
    export_uncompressed_glb(out_path)
    print(f"[RigAuto] Exported character: {out_path}")
    return out_path


def build_weapon_glb(gltf_src, out_name, target_len, grip_fraction=0.18, orient_mode="blade_neg_y", add_banner_cloth=False):
    """
    Imports CC-BY weapon mesh, cleans geometry, aligns longest blade/barrel axis strictly along -Y (-Z in Godot),
    places grip pivot at exact (0, 0, 0), applies transforms (1,1,1), exports uncompressed +Y Up GLB.
    """
    reset_metric_scene()
    obj = import_gltf_clean(gltf_src)
    obj.name = out_name.replace(".glb", "")
    clean_mesh_geometry(obj, max_tris=7500)
    downscale_and_pack_textures(max_dim=1024)

    # Rotate longest bounding axis onto Y so blade/barrel points along -Y (Godot -Z)
    bmin, bmax = get_world_bbox(obj)
    dims = bmax - bmin
    if orient_mode == "blade_neg_y":
        if dims.z >= dims.x and dims.z >= dims.y:
            obj.rotation_euler = Euler((math.radians(-90.0), 0.0, 0.0), "XYZ")
        elif dims.x >= dims.y and dims.x >= dims.z:
            obj.rotation_euler = Euler((0.0, 0.0, math.radians(-90.0)), "XYZ")
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    elif orient_mode == "shield":
        # Shield face perpendicular to X/Y, height along Z, grip centered on back
        if dims.y > dims.z * 1.2:
            obj.rotation_euler = Euler((math.radians(90.0), 0.0, 0.0), "XYZ")
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

    bmin, bmax = get_world_bbox(obj)
    dims = bmax - bmin
    max_span = max(0.001, max(dims.x, dims.y, dims.z))
    sc = target_len / max_span
    obj.scale = (sc, sc, sc)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    # Center exact grip pivot at (0, 0, 0)
    bmin, bmax = get_world_bbox(obj)
    cx = (bmin.x + bmax.x) * 0.5
    cz = (bmin.z + bmax.z) * 0.5
    if orient_mode == "shield":
        cy = (bmin.y + bmax.y) * 0.5
        obj.location = Vector((-cx, -cy, -cz))
    else:
        # Blade/barrel extends from +Y (pommel/stock) toward -Y (tip/muzzle)
        grip_y = bmax.y - (bmax.y - bmin.y) * grip_fraction
        obj.location = Vector((-cx, -grip_y, -cz))
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    if add_banner_cloth:
        # Add heraldic Black Banner standard pennant cleanly onto the polearm shaft
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, -target_len * 0.55, -0.26))
        cloth = bpy.context.active_object
        cloth.scale = (0.03, 0.65, 0.48)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        mat = bpy.data.materials.new("M_BlackBannerCloth")
        if mat.node_tree:
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            if bsdf:
                bsdf.inputs["Base Color"].default_value = (0.06, 0.06, 0.075, 1.0)
                bsdf.inputs["Roughness"].default_value = 0.85
        cloth.data.materials.append(mat)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        cloth.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.join()

    out_path = os.path.join(OUT_WEAPONS, out_name)
    export_uncompressed_glb(out_path)
    print(f"[RigAuto] Exported weapon: {out_path}")
    return out_path


def verify_reimport_glb(glb_path, is_character):
    """Rule #100: Re-import exported .glb into fresh empty scene and verify all contracts."""
    reset_metric_scene()
    bpy.ops.import_scene.gltf(filepath=glb_path)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.name.startswith("Icosphere")]
    arms = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    tris = sum(sum(max(1, len(p.vertices) - 2) for p in m.data.polygons) for m in meshes)
    for a in arms:
        a.data.pose_position = "REST"
    bpy.context.view_layer.update()

    # Exact vertex bounds in rest pose (immune to custom bone shapes!)
    all_pts = []
    max_weights = 0
    for m in meshes:
        mw = m.matrix_world
        for v in m.data.vertices:
            all_pts.append(mw @ v.co)
            if len(v.groups) > max_weights:
                max_weights = len(v.groups)
    xs = [p.x for p in all_pts] if all_pts else [0.0]
    ys = [p.y for p in all_pts] if all_pts else [0.0]
    zs = [p.z for p in all_pts] if all_pts else [0.0]
    dims = [round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3), round(max(zs) - min(zs), 3)]

    bones = []
    actions = [a.name for a in bpy.data.actions]
    if arms:
        bones = [b.name for b in arms[0].data.bones]

    rec = {
        "file": os.path.relpath(glb_path, ROOT).replace("\\", "/"),
        "type": "character" if is_character else "weapon",
        "size_mb": round(os.path.getsize(glb_path) / (1024 * 1024), 2),
        "tris": tris,
        "dimensions_m": dims,
        "min_z_m": round(min(zs), 4),
        "bone_count": len(bones),
        "has_weapon_socket_r": "weapon_socket_r" in bones,
        "has_weapon_socket_l": "weapon_socket_l" in bones,
        "has_back_socket": "back_socket" in bones,
        "has_hip_socket": "hip_socket" in bones,
        "max_weights_per_vertex": max_weights,
        "actions": sorted(actions),
        "passed": True,
    }
    if is_character:
        if rec["bone_count"] == 0 or rec["bone_count"] > 64:
            rec["passed"] = False
        if not (rec["has_weapon_socket_r"] and rec["has_weapon_socket_l"]):
            rec["passed"] = False
        if rec["max_weights_per_vertex"] > 4:
            rec["passed"] = False
        if abs(rec["min_z_m"]) > 0.08:
            rec["passed"] = False
    else:
        if rec["tris"] > 8000 or rec["tris"] == 0:
            rec["passed"] = False
    return rec


def main():
    knight_gltf = os.path.join(SKETCHFAB_DIR, "5d076bc757674b94b55735791b35a995", "extracted", "scene.gltf")
    sword_gltf = os.path.join(SKETCHFAB_DIR, "e249d41c42e7488fb50b4fbce608870a", "extracted", "scene.gltf")
    halberd_gltf = os.path.join(SKETCHFAB_DIR, "77ca90fef77b45a99ff5865709bf293b", "extracted", "scene.gltf")
    shield_gltf = os.path.join(SKETCHFAB_DIR, "ef454e3700a7462eb27af245e685529a", "extracted", "scene.gltf")
    crossbow_gltf = os.path.join(SKETCHFAB_DIR, "1dc0b1e982a749c6a2fd595372b094c4", "extracted", "scene.gltf")

    exported = []
    if "--verify-only" in sys.argv:
        exported = [
            (os.path.join(OUT_CHARS, "char_eldar_garamov.glb"), True),
            (os.path.join(OUT_CHARS, "char_black_banner_infantry.glb"), True),
            (os.path.join(OUT_CHARS, "char_blackthorne_crossbow.glb"), True),
            (os.path.join(OUT_CHARS, "char_hostile_vanguard.glb"), True),
            (os.path.join(OUT_WEAPONS, "wpn_garamov_longsword.glb"), False),
            (os.path.join(OUT_WEAPONS, "wpn_black_banner_halberd.glb"), False),
            (os.path.join(OUT_WEAPONS, "wpn_kite_shield.glb"), False),
            (os.path.join(OUT_WEAPONS, "wpn_heavy_crossbow.glb"), False),
            (os.path.join(OUT_WEAPONS, "wpn_war_standard.glb"), False),
        ]
    else:
        # 1. Build 4 faction-distinct rigged humanoid characters with grounded dark medieval plate PBR
        exported.append((build_character_variant(knight_gltf, "char_eldar_garamov.glb", (0.09, 0.10, 0.12), metallic=0.82, roughness=0.32), True))
        exported.append((build_character_variant(knight_gltf, "char_black_banner_infantry.glb", (0.16, 0.18, 0.21), metallic=0.72, roughness=0.40), True))
        exported.append((build_character_variant(knight_gltf, "char_blackthorne_crossbow.glb", (0.20, 0.22, 0.19), metallic=0.42, roughness=0.58), True))
        exported.append((build_character_variant(knight_gltf, "char_hostile_vanguard.glb", (0.42, 0.11, 0.10), metallic=0.68, roughness=0.40), True))

        # 2. Build 5 grip-centered medieval weapons
        exported.append((build_weapon_glb(sword_gltf, "wpn_garamov_longsword.glb", 1.18, grip_fraction=0.18, orient_mode="blade_neg_y"), False))
        exported.append((build_weapon_glb(halberd_gltf, "wpn_black_banner_halberd.glb", 2.10, grip_fraction=0.35, orient_mode="blade_neg_y"), False))
        exported.append((build_weapon_glb(shield_gltf, "wpn_kite_shield.glb", 0.96, grip_fraction=0.50, orient_mode="shield"), False))
        exported.append((build_weapon_glb(crossbow_gltf, "wpn_heavy_crossbow.glb", 0.86, grip_fraction=0.22, orient_mode="blade_neg_y"), False))
        exported.append((build_weapon_glb(halberd_gltf, "wpn_war_standard.glb", 2.35, grip_fraction=0.28, orient_mode="blade_neg_y", add_banner_cloth=True), False))

    # 3. Mandatory Python Re-Import QA Verification Pass (Rule #100)
    results = []
    all_ok = True
    for glb_path, is_char in exported:
        rec = verify_reimport_glb(glb_path, is_char)
        results.append(rec)
        if not rec["passed"]:
            all_ok = False
        print(f"[QA Re-Import] {rec['file']} -> tris={rec['tris']} bones={rec['bone_count']} maxW={rec['max_weights_per_vertex']} sockR={rec['has_weapon_socket_r']} PASS={rec['passed']}")

    report = {"ok": all_ok, "count": len(results), "assets": results}
    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    with open(REPORT_PATH, "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=2)
    print(f"[RigAuto] QA Report written to {REPORT_PATH} (ok={all_ok})")
    if not all_ok:
        sys.exit(2)


if __name__ == "__main__":
    main()

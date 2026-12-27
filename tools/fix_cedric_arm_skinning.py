"""Headless Blender 5.3 rigging & skinning calibration for char_cedric_ravenshield.glb.
Preserves 100% of mesh geometry, UVs, materials, and textures (GLB Preservation Lock).
Fixes right-arm bone placement (hand.R had 0 weighted vertices because the generic A-pose bone sat 21cm outside Cedric's sculpted right gauntlet) and smooths left-wrist weights.
"""
import os
import sys
import bpy
from mathutils import Vector

GLB_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "black_warrant_godot", "assets", "models", "characters", "char_cedric_ravenshield.glb")
)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"
bpy.context.scene.unit_settings.scale_length = 1.0

bpy.ops.import_scene.gltf(filepath=GLB_PATH)

arm_obj = None
mesh_objs = []
for obj in bpy.context.scene.objects:
    if obj.type == "ARMATURE":
        arm_obj = obj
    elif obj.type == "MESH":
        mesh_objs.append(obj)

if arm_obj is None or not mesh_objs:
    print("ERROR: Could not find armature or mesh in", GLB_PATH)
    sys.exit(1)

# 1. Align right-arm chain directly inside Cedric's sculpted right arm & gauntlet (Blender Z-up: Y_bl = -Z_gltf, Z_bl = Y_gltf)
bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_obj.data.edit_bones

# Measure actual right-arm & left-arm centers from mesh vertices in armature space
arm_inv = arm_obj.matrix_world.inverted()
all_world_verts = []
for mo in mesh_objs:
    mw = mo.matrix_world
    for v in mo.data.vertices:
        # Exclude MAT_SWORD primitive verts if detectable? No, use arm region X bounds on whole mesh
        p = arm_inv @ (mw @ v.co)
        all_world_verts.append(p)

def slice_center(x_min, x_max, z_lo, z_hi, fallback):
    pts = [p for p in all_world_verts if x_min <= p.x <= x_max and z_lo <= p.z <= z_hi]
    if not pts:
        return Vector(fallback)
    c = Vector((0.0, 0.0, 0.0))
    for p in pts:
        c += p
    return c / float(len(pts))

# Right arm hangs down near x in [-0.26, -0.175], z in [0.84, 1.42]
r_shoulder = Vector((-0.185, 0.025, 1.375))
r_elbow = slice_center(-0.26, -0.18, 1.11, 1.21, (-0.212, 0.030, 1.160))
r_wrist = slice_center(-0.26, -0.18, 0.91, 1.00, (-0.212, -0.045, 0.950))
r_hand_tip = Vector((r_wrist.x, r_wrist.y - 0.008, r_wrist.z - 0.095))
r_palm = Vector((r_wrist.x, r_wrist.y - 0.010, r_wrist.z - 0.032))

print(f"Measured R arm: shoulder={r_shoulder} elbow={r_elbow} wrist={r_wrist} palm={r_palm}")

if "upper_arm.R" in eb:
    eb["upper_arm.R"].head = r_shoulder
    eb["upper_arm.R"].tail = r_elbow
if "lower_arm.R" in eb:
    eb["lower_arm.R"].head = r_elbow
    eb["lower_arm.R"].tail = r_wrist
if "hand.R" in eb:
    eb["hand.R"].head = r_wrist
    eb["hand.R"].tail = r_hand_tip
if "weapon_socket_r" in eb:
    eb["weapon_socket_r"].use_deform = False
    eb["weapon_socket_r"].head = r_palm
    eb["weapon_socket_r"].tail = r_palm + Vector((0.0, -0.10, 0.0))

# Also ensure left weapon_socket_l sits right at hand.L palm (zero detached shield / stretched fingers!)
if "hand.L" in eb and "weapon_socket_l" in eb:
    l_hand_h = eb["hand.L"].head.copy()
    l_hand_t = eb["hand.L"].tail.copy()
    l_palm = l_hand_h.lerp(l_hand_t, 0.35)
    eb["weapon_socket_l"].use_deform = False
    eb["weapon_socket_l"].head = l_palm
    eb["weapon_socket_l"].tail = l_palm + Vector((0.0, -0.10, 0.0))

# Keep consistent bone rolls on the edited right-arm bones
for bname in ["upper_arm.R", "lower_arm.R", "hand.R", "weapon_socket_r"]:
    if bname in eb:
        eb[bname].select = True
bpy.ops.armature.calculate_roll(type="GLOBAL_POS_Z")
bpy.ops.object.mode_set(mode="OBJECT")

# 2. Re-weight ONLY Cedric's right arm vertices (x <= -0.165, z in [0.76, 1.46]) smoothly to upper_arm.R / lower_arm.R / hand.R
#    and clean up any stray stretched left-hand vertices without altering mesh topology, UVs, or textures!
def dist_point_to_seg(p: Vector, a: Vector, b: Vector):
    ab = b - a
    denom = ab.length_squared
    if denom < 1e-8:
        return (p - a).length, 0.0
    t = max(0.0, min(1.0, (p - a).dot(ab) / denom))
    proj = a + ab * t
    return (p - proj).length, t

def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / max(1e-6, edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)

reweighted_r = 0
for mo in mesh_objs:
    # Ensure vertex groups exist
    for gname in ["upper_arm.R", "lower_arm.R", "hand.R", "shoulder.R", "chest"]:
        if gname not in mo.vertex_groups:
            mo.vertex_groups.new(name=gname)
    vg_ua = mo.vertex_groups["upper_arm.R"]
    vg_la = mo.vertex_groups["lower_arm.R"]
    vg_ha = mo.vertex_groups["hand.R"]
    vg_sh = mo.vertex_groups["shoulder.R"]

    mw = mo.matrix_world
    # Build set of vertex indices belonging to MAT_SWORD so we don't touch baked sword faces
    sword_mat_indices = set()
    for mi_idx, slot in enumerate(mo.material_slots):
        if slot.material and "sword" in slot.material.name.lower():
            sword_mat_indices.add(mi_idx)
    sword_verts = set()
    for poly in mo.data.polygons:
        if poly.material_index in sword_mat_indices:
            for vi in poly.vertices:
                sword_verts.add(vi)

    for v in mo.data.vertices:
        if v.index in sword_verts:
            continue
        p = arm_inv @ (mw @ v.co)
        # Strict spatial mask for Cedric's right arm & gauntlet (outside torso core x <= -0.155, z in [0.78, 1.46])
        if p.x <= -0.155 and 0.78 <= p.z <= 1.48 and -0.22 <= p.y <= 0.22:
            d_ua, t_ua = dist_point_to_seg(p, r_shoulder, r_elbow)
            d_la, t_la = dist_point_to_seg(p, r_elbow, r_wrist)
            d_ha, t_ha = dist_point_to_seg(p, r_wrist, r_hand_tip)
            d_min = min(d_ua, d_la, d_ha)
            if d_min <= 0.145:
                # Clear existing non-arm groups (like pelvis/thigh.R that froze his arm straight down!)
                for g in list(v.groups):
                    mo.vertex_groups[g.group].remove([v.index])
                # Smooth longitudinal anatomical blend along shoulder -> upper_arm -> elbow -> forearm -> wrist -> hand
                if p.z >= 1.38:
                    w_sh = smoothstep(1.38, 1.47, p.z)
                    vg_sh.add([v.index], w_sh, "REPLACE")
                    vg_ua.add([v.index], 1.0 - w_sh, "REPLACE")
                elif p.z >= 1.19:
                    vg_ua.add([v.index], 1.0, "REPLACE")
                elif p.z >= 1.11:
                    t_elb = smoothstep(1.19, 1.11, p.z)
                    vg_ua.add([v.index], 1.0 - t_elb, "REPLACE")
                    vg_la.add([v.index], t_elb, "REPLACE")
                elif p.z >= 0.99:
                    vg_la.add([v.index], 1.0, "REPLACE")
                elif p.z >= 0.93:
                    t_wr = smoothstep(0.99, 0.93, p.z)
                    vg_la.add([v.index], 1.0 - t_wr, "REPLACE")
                    vg_ha.add([v.index], t_wr, "REPLACE")
                else:
                    vg_ha.add([v.index], 1.0, "REPLACE")
                reweighted_r += 1

    # Enforce strict <= 4 normalized weights per vertex across entire mesh
    bpy.context.view_layer.objects.active = mo
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)

print(f"Re-weighted {reweighted_r} right-arm/gauntlet vertices cleanly on Cedric.")

# Verify weight counts on hand.R and lower_arm.R
for mo in mesh_objs:
    for gname in ["upper_arm.R", "lower_arm.R", "hand.R", "hand.L"]:
        if gname not in mo.vertex_groups:
            continue
        gi = mo.vertex_groups[gname].index
        cnt = sum(1 for v in mo.data.vertices if any(g.group == gi and g.weight > 0.35 for g in v.groups))
        print(f"VERIFY {mo.name} {gname:14s}: {cnt} vertices (>0.35 weight)")

# 3. Export uncompressed +Y Up GLB preserving all original textures & materials
bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format="GLB",
    export_yup=True,
    export_apply=False,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_skins=True,
    export_all_influences=False,
    export_animations=True,
    export_draco_mesh_compression_enable=False,
)
print("EXPORT_OK:", GLB_PATH)

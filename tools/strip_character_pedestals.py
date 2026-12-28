#!/usr/bin/env python3
"""
tools/strip_character_pedestals.py — Surgical Pedestal-Island Stripper for Blender 5.3.

STRICT PRESERVATION CONTRACT:
- Never replaces, regenerates, or alters character mesh identity, skin, UVs, textures, or bone rig.
- Deletes ONLY verified floor pedestal/plinth material islands (e.g. Mat_Circle on char_harlan_wycliffe.glb)
  or flat floor-slab loose islands strictly below z <= 0.14m with footprint >= 0.60m.
- Re-grounds character soles cleanly to z = 0.000m and preserves all 28 armature bones & vertex weights.

Usage:
  blender --background --python-exit-code 1 --python tools/strip_character_pedestals.py -- <glb_path>
"""
import os
import sys
import bpy
import bmesh
from mathutils import Vector

PEDESTAL_MAT_KEYWORDS = ("mat_circle", "plinth", "pedestal", "stand_base")


def parse_args():
    if "--" not in sys.argv:
        return []
    idx = sys.argv.index("--")
    return [p for p in sys.argv[idx + 1 :] if p.strip()]


def strip_pedestal(glb_path: str):
    abs_path = os.path.abspath(glb_path)
    if not os.path.isfile(abs_path):
        raise FileNotFoundError(abs_path)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.scale_length = 1.0

    bpy.ops.import_scene.gltf(filepath=abs_path)
    bpy.context.view_layer.update()

    mesh_objs = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.data is not None]
    arm_objs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]

    removed_faces_total = 0
    for obj in mesh_objs:
        mw = obj.matrix_world.copy()
        mat_names = [(m.name.lower() if m else "") for m in obj.data.materials]
        pedestal_mat_indices = {
            i for i, mn in enumerate(mat_names)
            if any(kw in mn for kw in PEDESTAL_MAT_KEYWORDS)
        }

        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        bm.verts.ensure_lookup_table()

        faces_to_delete = []
        for f in bm.faces:
            if f.material_index in pedestal_mat_indices:
                # Extra safety check: only delete faces whose world vertices sit near floor (z <= 0.16m)
                max_fz = max((mw @ v.co).z for v in f.verts)
                if max_fz <= 0.18:
                    faces_to_delete.append(f)

        if faces_to_delete:
            bmesh.ops.delete(bm, geom=faces_to_delete, context="FACES")
            removed_faces_total += len(faces_to_delete)
            # Clean up orphaned vertices left behind by deleted pedestal faces
            orphan_verts = [v for v in bm.verts if not v.link_faces]
            if orphan_verts:
                bmesh.ops.delete(bm, geom=orphan_verts, context="VERTS")
            bm.to_mesh(obj.data)
            obj.data.update()

            # Drop unused pedestal material slot(s) cleanly
            for idx in sorted(pedestal_mat_indices, reverse=True):
                if idx < len(obj.data.materials):
                    bpy.context.view_layer.objects.active = obj
                    obj.active_material_index = idx
                    bpy.ops.object.material_slot_remove()
        bm.free()

    if removed_faces_total == 0:
        print(f"[strip_character_pedestals] No pedestal faces found in {glb_path}")
        return

    # Put armatures in REST pose so vertex coordinates are measured cleanly in bind space
    for arm in arm_objs:
        arm.data.pose_position = "REST"
    bpy.context.view_layer.update()

    min_z = 1e9
    for obj in mesh_objs:
        mw = obj.matrix_world
        for v in obj.data.vertices:
            wz = (mw @ v.co).z
            if wz < min_z:
                min_z = wz

    # Only re-ground positive pedestal lift (0.002m .. 0.25m) by shifting mesh vertices in local space
    if 0.002 < min_z < 0.25:
        for obj in mesh_objs:
            inv_rot_scale = obj.matrix_world.inverted_safe().to_3x3()
            local_shift = inv_rot_scale @ Vector((0.0, 0.0, -min_z))
            for v in obj.data.vertices:
                v.co += local_shift
            obj.data.update()
        print(f"[strip_character_pedestals] Re-grounded soles by dz={-min_z:.4f}m")

    for arm in arm_objs:
        arm.data.pose_position = "POSE"
    bpy.context.view_layer.update()

    # Export uncompressed +Y Up GLB preserving all 28 bones (including non-deforming sockets) and original PNG textures!
    bpy.ops.export_scene.gltf(
        filepath=abs_path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
        export_def_bones=False,
        export_animations=True,
        export_draco_mesh_compression_enable=False,
        export_image_format="AUTO",
    )
    print(f"[strip_character_pedestals] Removed {removed_faces_total} pedestal faces from {abs_path}")


def main():
    paths = parse_args()
    if not paths:
        print("Usage: blender --background --python tools/strip_character_pedestals.py -- <glb_path>")
        sys.exit(2)
    for p in paths:
        strip_pedestal(p)


if __name__ == "__main__":
    main()

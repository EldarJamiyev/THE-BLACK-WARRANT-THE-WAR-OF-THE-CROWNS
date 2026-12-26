import os
import sys
import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "black_warrant_godot", "assets_3d", "parties"))
FILES = [
    "mounted_eldar_mortuus.glb",
    "party_caravan.glb",
    "party_warband.glb",
]

MAT_OVERRIDES = {
    "MortuusBlackCoat": ((0.045, 0.045, 0.052, 1.0), 0.05, 0.84),
    "EscortCoat": ((0.11, 0.085, 0.068, 1.0), 0.05, 0.85),
    "SlateSteelBarding": ((0.14, 0.16, 0.19, 1.0), 0.42, 0.56),
    "EldarBlackenedPlate": ((0.11, 0.12, 0.15, 1.0), 0.48, 0.50),
    "SaddleLeather": ((0.16, 0.10, 0.065, 1.0), 0.04, 0.80),
    "BlackBannerCrimson": ((0.40, 0.075, 0.09, 1.0), 0.02, 0.88),
    "GaramovBrass": ((0.68, 0.53, 0.22, 1.0), 0.65, 0.38),
}

for fname in FILES:
    path = os.path.join(ROOT, fname)
    if not os.path.exists(path):
        print(f"MISSING: {path}", file=sys.stderr)
        sys.exit(1)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        print(f"NO MESHES in {fname}", file=sys.stderr)
        sys.exit(1)

    # Darken glaring metallic barding/coats to grounded matte slate-steel & ebony
    for mat in bpy.data.materials:
        base_name = mat.name.split(".")[0]
        if base_name in MAT_OVERRIDES and mat.use_nodes:
            col, met, rgh = MAT_OVERRIDES[base_name]
            for node in mat.node_tree.nodes:
                if node.type == "BSDF_PRINCIPLED":
                    node.inputs["Base Color"].default_value = col
                    node.inputs["Metallic"].default_value = met
                    node.inputs["Roughness"].default_value = rgh

    # Join all primitive parts into 1 single multi-material mesh (cuts 20-70 draw calls -> 1!)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if len(meshes) > 1:
        bpy.ops.object.join()

    joined = bpy.context.view_layer.objects.active
    joined.name = os.path.splitext(fname)[0]
    # Remove any non-mesh empties so scene is 1 clean node
    for o in list(bpy.context.scene.objects):
        if o != joined:
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"OPTIMIZED {fname}: {len(meshes)} meshes -> 1 mesh ({os.path.getsize(path)} bytes)")

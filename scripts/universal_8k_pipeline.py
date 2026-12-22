"""
The Black Warrant — Hardened Universal Blender 5.3 8K Sanitize, Dual-UV Bake & QA Pipeline
===========================================================================================
Usage (STRICTLY ONE SEQUENTIAL BLENDER PROCESS AT A TIME):
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/universal_8k_pipeline.py -- \
    --input scratch/raw_3d/blackthorne.glb \
    --output assets/models_3d/blackthorne-keep.glb \
    --master-dir assets/studio_8k_master/blackthorne-keep \
    --type architecture --res 8192 --web-res 4096 --target-height 14.0 \
    --qa-sheet scratch/qa_blackthorne_keep.png \
    --qa-json assets/studio_8k_master/blackthorne-keep/qa_report.json \
    --register-id blackthorne_keep --require-pass

Fixes all 7 production failure modes on Blender 5.3.0 + 31.4 GB Intel Arc:
  1. Atomic sequential lockfile (.blender-8k.lock) prevents parallel Blender RAM crashes.
  2. Dual-UV non-destructive baking preserves incoming AI textures while baking clean 8K maps.
  3. Blender 5.3 API compliance: use_clamp_overlap=True, safe node_tree checks, Non-Color maps.
  4. Smart poly-budget gate: never explodes dense AI meshes with Subsurf; auto-decimates cleanly.
  5. Multi-material 5-map PBR baking (Albedo, Roughness, Metallic, Normal, AO) + glTF Occlusion.
  6. Dual-tier output: 8192x8192 master archive (local) + 4K/2K WebP + Draco L6 runtime GLB (<=20MB).
  7. Strict --require-pass numeric + 4-angle AgX + wireframe QA contact sheet (exit code 3 on fail).
"""

import argparse
import gc
import json
import math
import os
import sys
import time
import bpy
import numpy as np
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
LOCK_FILE = os.path.join(REPO_ROOT, ".blender-8k.lock")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "models_3d", "manifest.json")

POLY_BUDGETS = {
    "architecture": 65000,
    "hero": 45000,
    "interior": 55000,
    "character": 40000,
    "foliage": 18000,
}

DEFAULT_HEIGHTS = {
    "architecture": 14.0,
    "hero": 2.4,
    "interior": 6.0,
    "character": 1.85,
    "foliage": 5.0,
}


def _is_pid_alive(pid):
    if not isinstance(pid, int) or pid <= 0:
        return False
    if os.name == "nt":
        try:
            import ctypes
            PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
            handle = ctypes.windll.kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
            if not handle:
                return False
            try:
                exit_code = ctypes.c_ulong()
                if ctypes.windll.kernel32.GetExitCodeProcess(handle, ctypes.byref(exit_code)):
                    return exit_code.value == 259  # STILL_ACTIVE
                return True
            finally:
                ctypes.windll.kernel32.CloseHandle(handle)
        except Exception:
            return True
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def _read_lock_pid():
    try:
        with open(LOCK_FILE, "r", encoding="utf-8") as f:
            txt = f.read()
        for tok in txt.split():
            if tok.startswith("pid="):
                return int(tok.split("=", 1)[1])
    except Exception:
        pass
    return None


def acquire_sequential_lock(timeout_sec=1800):
    """Enforce strictly ONE Blender 5.3 8K pipeline process at a time on 32 GB RAM (PID-liveness verified)."""
    start = time.time()
    while True:
        try:
            fd = os.open(LOCK_FILE, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            os.write(fd, f"pid={os.getpid()} started={time.time()}\n".encode("utf-8"))
            os.close(fd)
            return
        except FileExistsError:
            try:
                owner_pid = _read_lock_pid()
                age = time.time() - os.path.getmtime(LOCK_FILE)
                if (owner_pid is not None and not _is_pid_alive(owner_pid)) or age > 2700:
                    os.remove(LOCK_FILE)
                    continue
            except OSError:
                pass
            if time.time() - start > timeout_sec:
                raise RuntimeError("Timed out waiting for sequential .blender-8k.lock")
            time.sleep(2.0)


def release_sequential_lock():
    try:
        if os.path.exists(LOCK_FILE):
            owner_pid = _read_lock_pid()
            if owner_pid is None or owner_pid == os.getpid():
                os.remove(LOCK_FILE)
    except OSError:
        pass


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True, help="Raw GLB/GLTF/OBJ/FBX input path")
    p.add_argument("--output", required=True, help="Web-ready Draco GLB output path")
    p.add_argument("--master-dir", default="", help="Directory for 8K master maps & master GLB")
    p.add_argument("--type", choices=list(POLY_BUDGETS.keys()), default="hero")
    p.add_argument("--res", type=int, default=8192, help="Master bake resolution (default 8192)")
    p.add_argument("--web-res", type=int, default=0, help="Runtime GLB texture resolution (auto: 4096 hero / 2048 foliage)")
    p.add_argument("--samples", type=int, default=16, help="Cycles CPU bake samples")
    p.add_argument("--target-height", type=float, default=0.0, help="Real-world target Z height in meters")
    p.add_argument("--preserve-parts", action="store_true", help="Keep separate sub-parts instead of joining")
    p.add_argument("--pick-mesh", default="", help="Keep only the single imported mesh object matching this name")
    p.add_argument("--qa-sheet", default="", help="Output path for 4-angle + wireframe QA contact sheet PNG")
    p.add_argument("--qa-json", default="", help="Output path for numeric qa_report.json")
    p.add_argument("--register-id", default="", help="Register verified model ID in assets/models_3d/manifest.json")
    p.add_argument("--source-provider", default="local-blender-procedural", help="Provenance label for manifest")
    p.add_argument("--source-url", default="", help="Source model or material URL")
    p.add_argument("--source-uid", default="", help="Source model UID, such as a Sketchfab UID")
    p.add_argument("--source-license", default="", help="Source license identifier")
    p.add_argument("--source-author", default="", help="Source author for attribution")
    p.add_argument("--source-materials", default="", help="Comma-separated material asset IDs used by the model")
    p.add_argument("--reuse-master-maps", action="store_true", help="Reuse existing 8K PNG maps in --master-dir/textures_8k if present")
    p.add_argument("--export-master-glb", action="store_true", help="Also export the 8K master GLB (memory-intensive; off by default)")
    p.add_argument("--require-pass", action="store_true", help="Exit code 3 if any QA check fails")
    return p.parse_args(argv)


def import_model(filepath):
    ext = os.path.splitext(filepath)[1].lower()
    if ext == ".blend":
        bpy.ops.wm.open_mainfile(filepath=filepath)
    elif ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=filepath)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=filepath)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=filepath)
    else:
        raise ValueError(f"Unsupported input format: {ext}")
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and len(o.data.vertices) > 0]
    if not meshes:
        raise RuntimeError("No valid mesh objects found in imported file")
    return meshes


def normalize_scale_and_ground(meshes, target_height):
    bpy.context.view_layer.update()
    all_pts = []
    for o in meshes:
        for corner in o.bound_box:
            all_pts.append(o.matrix_world @ Vector(corner))
    min_x = min(v.x for v in all_pts)
    max_x = max(v.x for v in all_pts)
    min_y = min(v.y for v in all_pts)
    max_y = max(v.y for v in all_pts)
    min_z = min(v.z for v in all_pts)
    max_z = max(v.z for v in all_pts)
    cur_h = max(0.0001, max_z - min_z)
    scale_f = target_height / cur_h
    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5

    # Unparent cleanly while keeping world transforms, then center & ground at Z = 0
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")

    for o in meshes:
        o.location = (o.location - Vector((cx, cy, min_z))) * scale_f
        o.scale = o.scale * scale_f

    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def sanitize_and_budget(obj, asset_type):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.mesh.delete_loose()
    bpy.ops.object.mode_set(mode="OBJECT")

    poly_count = len(obj.data.polygons)
    cap = POLY_BUDGETS[asset_type]

    # Only add Bevel / Subsurf on low-poly blockouts (< 15k tris), NEVER on dense AI meshes!
    if poly_count < 15000:
        if asset_type == "architecture":
            bev = obj.modifiers.new(name="SafeBevel", type="BEVEL")
            bev.width = 0.008
            bev.segments = 2
            bev.use_clamp_overlap = True  # Blender 5.3 API!
            bev.limit_method = "ANGLE"
            bpy.ops.object.modifier_apply(modifier=bev.name)
        elif asset_type in ("hero", "character"):
            sub = obj.modifiers.new(name="SafeSubdiv", type="SUBSURF")
            sub.levels = 1
            sub.render_levels = 1
            bpy.ops.object.modifier_apply(modifier=sub.name)
    elif poly_count > cap:
        ratio = max(0.005, min(0.98, cap / float(poly_count)))
        dec = obj.modifiers.new(name="BudgetDecimate", type="DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = ratio
        dec.use_collapse_triangulate = False
        bpy.ops.object.modifier_apply(modifier=dec.name)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.delete_loose()
        bpy.ops.object.mode_set(mode="OBJECT")

    obj.data.validate(verbose=False)

    # Preserve crisp masonry corners on dense (>=15k tri) architecture meshes
    if asset_type == "architecture" and len(obj.data.polygons) >= 15000:
        es = obj.modifiers.new(name="PreserveSharpEdges", type="EDGE_SPLIT")
        es.use_edge_angle = True
        es.split_angle = math.radians(42.0)
        bpy.ops.object.modifier_apply(modifier=es.name)

    # Smooth shading safely
    for p in obj.data.polygons:
        p.use_smooth = True


def prepare_dual_uv(obj, asset_type):
    """
    CRITICAL FIX: Preserve incoming UV (active_render=True) so Cycles reads source AI textures,
    while unwrapping a NEW second UV map ('UVMap_8K_Bake', active=True) as the bake destination!
    """
    mesh = obj.data
    had_source_uv = len(mesh.uv_layers) > 0
    if had_source_uv:
        mesh.uv_layers[0].active_render = True
        bake_uv = mesh.uv_layers.new(name="UVMap_8K_Bake")
    else:
        bake_uv = mesh.uv_layers.new(name="UVMap_8K_Bake")
        bake_uv.active_render = True
    mesh.uv_layers.active = bake_uv
    bake_uv_name = str(bake_uv.name)  # Capture string BEFORE Edit-Mode mesh reallocation!

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    margin = 0.0015 if asset_type == "foliage" else 0.003
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=margin, correct_aspect=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    return bake_uv_name, had_source_uv


def setup_cycles_bake(res, samples):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.render.use_persistent_data = False
    if hasattr(scene.cycles, "texture_limit_render"):
        try:
            scene.render.use_simplify = True
            scene.cycles.texture_limit_render = "4096"
        except Exception:
            pass
    scene.view_settings.view_transform = "AgX"
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_pass_color = True
    scene.render.bake.margin = 16 if res >= 8192 else 8


def _get_or_init_materials(obj):
    mats = [m for m in obj.data.materials if m is not None]
    if not mats:
        m = bpy.data.materials.new(name=f"{obj.name}_Mat")
        if hasattr(m, "use_nodes") and not m.node_tree:
            m.use_nodes = True
        obj.data.materials.append(m)
        mats = [m]
    for m in mats:
        if not m.node_tree and hasattr(m, "use_nodes"):
            m.use_nodes = True
    return mats


def _has_emissive_material(mats):
    for mat in mats:
        if not mat.node_tree:
            continue
        for node in mat.node_tree.nodes:
            if node.type != "BSDF_PRINCIPLED":
                continue
            strength = node.inputs.get("Emission Strength")
            color = node.inputs.get("Emission Color") or node.inputs.get("Emission")
            if strength and float(strength.default_value) > 0.001 and color and (color.is_linked or max(color.default_value[:3]) > 0.001):
                return True
    return False


def _bake_single_pass(obj, mats, img_name, bake_type, res, out_dir, colorspace="sRGB", is_float=False, samples=1, denoise=False):
    t_pass = time.time()
    scene = bpy.context.scene
    scene.cycles.samples = samples
    scene.cycles.use_denoising = denoise
    img = bpy.data.images.new(img_name, width=res, height=res, alpha=False, float_buffer=is_float)
    img.colorspace_settings.name = colorspace
    temp_nodes = []
    for m in mats:
        nt = m.node_tree
        if not nt:
            continue
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img
        for n in nt.nodes:
            n.select = False
        tn.select = True
        nt.nodes.active = tn
        temp_nodes.append((nt, tn))

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type=bake_type)

    filepath = os.path.abspath(os.path.join(out_dir, f"{img_name}.png"))
    img.filepath_raw = filepath
    img.file_format = "PNG"
    img.save(filepath=filepath)
    if not os.path.exists(filepath):
        img.save_render(filepath)

    for nt, tn in temp_nodes:
        nt.nodes.remove(tn)
    print(f"[8k-bake] {img_name} ({bake_type} @ {res}px, {samples}spp) -> {os.path.getsize(filepath)}B in {time.time() - t_pass:.1f}s", flush=True)
    return img, filepath


def _bake_metallic_via_emit(obj, mats, img_name, res, out_dir):
    """Temporarily routes each material's Principled Metallic socket to Emission to bake true Metallic."""
    saved_links = []
    temp_emits = []
    for m in mats:
        nt = m.node_tree
        if not nt:
            continue
        out_n = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not out_n or not bsdf:
            continue
        surf_in = out_n.inputs["Surface"]
        prev_from = surf_in.links[0].from_socket if surf_in.is_linked else None
        saved_links.append((nt, surf_in, prev_from))

        emit = nt.nodes.new("ShaderNodeEmission")
        met_in = bsdf.inputs.get("Metallic")
        if met_in and met_in.is_linked:
            nt.links.new(met_in.links[0].from_socket, emit.inputs["Color"])
        else:
            val = float(met_in.default_value) if met_in else 0.0
            emit.inputs["Color"].default_value = (val, val, val, 1.0)
        nt.links.new(emit.outputs["Emission"], surf_in)
        temp_emits.append((nt, emit))

    img, filepath = _bake_single_pass(obj, mats, img_name, "EMIT", res, out_dir, colorspace="Non-Color", is_float=False)

    for nt, emit in temp_emits:
        nt.nodes.remove(emit)
    for nt, surf_in, prev_from in saved_links:
        if prev_from:
            nt.links.new(prev_from, surf_in)
    return img, filepath


def _bake_albedo_via_emit(obj, mats, img_name, res, out_dir):
    """Bake only the Principled base color so unlit/imported materials keep their texture."""
    saved_links = []
    temp_emits = []
    for mat in mats:
        nt = mat.node_tree
        if not nt:
            continue
        output = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not output or not bsdf:
            continue
        surface = output.inputs["Surface"]
        previous = surface.links[0].from_socket if surface.is_linked else None
        saved_links.append((nt, surface, previous))
        emit = nt.nodes.new("ShaderNodeEmission")
        base = bsdf.inputs.get("Base Color")
        if base and base.is_linked:
            nt.links.new(base.links[0].from_socket, emit.inputs["Color"])
        elif base:
            emit.inputs["Color"].default_value = base.default_value
        nt.links.new(emit.outputs["Emission"], surface)
        temp_emits.append((nt, emit))
    img, filepath = _bake_single_pass(obj, mats, img_name, "EMIT", res, out_dir, colorspace="sRGB", is_float=False)
    for nt, emit in temp_emits:
        nt.nodes.remove(emit)
    for nt, surface, previous in saved_links:
        if previous:
            nt.links.new(previous, surface)
    return img, filepath


def _release_baked_image(img):
    if img and img.name in bpy.data.images:
        bpy.data.images.remove(img, do_unlink=True)
    gc.collect()


def bake_8k_master_maps(obj, master_tex_dir, asset_name, res, ao_samples=4, keep_in_memory=False):
    os.makedirs(master_tex_dir, exist_ok=True)
    mats = _get_or_init_materials(obj)
    maps = {}
    paths = {}

    def _record(key, img, path):
        paths[key] = path
        if keep_in_memory:
            maps[key] = img
        else:
            _release_baked_image(img)

    # Deterministic surface passes: 1 spp + no denoiser = razor-sharp & 25x faster at 8192x8192!
    # Release each 8K pixel buffer immediately after saving to disk to stay safely within 32 GB RAM.
    _record("albedo", *_bake_albedo_via_emit(obj, mats, f"{asset_name}_albedo_{res}", res, master_tex_dir))
    _record("roughness", *_bake_single_pass(obj, mats, f"{asset_name}_roughness_{res}", "ROUGHNESS", res, master_tex_dir, "Non-Color", False, samples=1, denoise=False))
    _record("metallic", *_bake_metallic_via_emit(obj, mats, f"{asset_name}_metallic_{res}", res, master_tex_dir))
    if _has_emissive_material(mats):
        _record("emissive", *_bake_single_pass(obj, mats, f"{asset_name}_emissive_{res}", "EMIT", res, master_tex_dir, "sRGB", False, samples=1, denoise=False))
    _record("normal", *_bake_single_pass(obj, mats, f"{asset_name}_normal_{res}", "NORMAL", res, master_tex_dir, "Non-Color", False, samples=1, denoise=False))
    # Monte Carlo Ambient Occlusion: bake crisp denoised AO then release immediately
    ao_res = min(res, 2048)
    _record("ao", *_bake_single_pass(obj, mats, f"{asset_name}_ao_{res}", "AO", ao_res, master_tex_dir, "Non-Color", False, samples=max(4, ao_samples), denoise=True))
    return maps, paths


def finalize_uv_and_rebuild_material(obj, bake_uv_name, maps, mat_name):
    mesh = obj.data
    for uv in list(mesh.uv_layers):
        if uv.name != bake_uv_name:
            mesh.uv_layers.remove(uv)
    mesh.uv_layers[bake_uv_name].active = True
    mesh.uv_layers[bake_uv_name].active_render = True

    mat = bpy.data.materials.new(name=mat_name)
    if not mat.node_tree and hasattr(mat, "use_nodes"):
        mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    out_n.location = (520, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (200, 0)
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])

    # Albedo multiplied softly with AO for grounded stone/armor crevices
    tex_alb = nt.nodes.new("ShaderNodeTexImage")
    tex_alb.image = maps["albedo"]
    tex_alb.location = (-360, 260)

    tex_ao = nt.nodes.new("ShaderNodeTexImage")
    tex_ao.image = maps["ao"]
    tex_ao.image.colorspace_settings.name = "Non-Color"
    tex_ao.location = (-360, 40)

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs[0].default_value = 0.35
    mix_ao.location = (-60, 220)
    nt.links.new(tex_alb.outputs["Color"], mix_ao.inputs[6])
    nt.links.new(tex_ao.outputs["Color"], mix_ao.inputs[7])
    nt.links.new(mix_ao.outputs[2], bsdf.inputs["Base Color"])

    # Wire standard glTF Material Output node group so glTF exporter embeds genuine occlusionTexture
    gltf_group_name = "glTF Material Output"
    gltf_group = bpy.data.node_groups.get(gltf_group_name)
    if gltf_group is None:
        gltf_group = bpy.data.node_groups.new(gltf_group_name, "ShaderNodeTree")
        if hasattr(gltf_group, "interface"):
            gltf_group.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    gltf_node = nt.nodes.new("ShaderNodeGroup")
    gltf_node.node_tree = gltf_group
    gltf_node.location = (200, 320)
    if "Occlusion" in gltf_node.inputs:
        nt.links.new(tex_ao.outputs["Color"], gltf_node.inputs["Occlusion"])

    # Roughness
    tex_rgh = nt.nodes.new("ShaderNodeTexImage")
    tex_rgh.image = maps["roughness"]
    tex_rgh.image.colorspace_settings.name = "Non-Color"
    tex_rgh.location = (-360, -180)
    nt.links.new(tex_rgh.outputs["Color"], bsdf.inputs["Roughness"])

    # Metallic
    tex_met = nt.nodes.new("ShaderNodeTexImage")
    tex_met.image = maps["metallic"]
    tex_met.image.colorspace_settings.name = "Non-Color"
    tex_met.location = (-360, -400)
    nt.links.new(tex_met.outputs["Color"], bsdf.inputs["Metallic"])

    # Emissive (glowing Great Hall lancets & watch braziers!)
    if "emissive" in maps:
        tex_emi = nt.nodes.new("ShaderNodeTexImage")
        tex_emi.image = maps["emissive"]
        tex_emi.location = (-360, -520)
        if "Emission Color" in bsdf.inputs:
            nt.links.new(tex_emi.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = 1.65

    # Normal
    tex_nrm = nt.nodes.new("ShaderNodeTexImage")
    tex_nrm.image = maps["normal"]
    tex_nrm.image.colorspace_settings.name = "Non-Color"
    tex_nrm.location = (-360, -640)
    nrm_map = nt.nodes.new("ShaderNodeNormalMap")
    nrm_map.location = (-60, -640)
    nt.links.new(tex_nrm.outputs["Color"], nrm_map.inputs["Color"])
    nt.links.new(nrm_map.outputs["Normal"], bsdf.inputs["Normal"])

    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return mat


def create_web_resized_maps(master_paths, web_res):
    web_maps = {}
    for k, p in master_paths.items():
        img = bpy.data.images.load(p, check_existing=False)
        img.colorspace_settings.name = "sRGB" if k in ("albedo", "emissive") else "Non-Color"
        if img.size[0] != web_res or img.size[1] != web_res:
            img.scale(web_res, web_res)
        img.pack()
        web_maps[k] = img
    return web_maps


def normalize_master_map_dimensions(master_paths, master_res):
    """Upscale the lower-memory AO bake into the required master-map dimensions."""
    ao_path = master_paths.get("ao")
    if not ao_path or not os.path.isfile(ao_path):
        raise RuntimeError("Missing master AO map")
    image = bpy.data.images.load(ao_path, check_existing=False)
    width, height = (int(v) for v in image.size)
    if (width, height) != (master_res, master_res):
        image.scale(master_res, master_res)
        image.filepath_raw = ao_path
        image.file_format = "PNG"
        image.save()
        print(f"[8k-bake] Normalized AO master map {width}x{height} -> {master_res}x{master_res}", flush=True)
    bpy.data.images.remove(image, do_unlink=True)


def compute_albedo_stddev(img_path):
    """Load saved albedo PNG from absolute path & sample via C-buffer foreach_get (0.08s at 8K!)."""
    abs_p = os.path.abspath(img_path)
    if not os.path.exists(abs_p):
        return 0.0
    img = bpy.data.images.load(abs_p, check_existing=False)
    try:
        w, h = img.size
        if w == 0 or h == 0:
            return 0.0
        buf = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(buf)
        rgba = buf.reshape((-1, 4))
        # Use an odd/co-prime stride (never a multiple of power-of-2 width 8192!)
        # so sampling sweeps diagonally across all columns & rows.
        step = max(1, (rgba.shape[0] // 8192) + 17)
        if step % 2 == 0:
            step += 1
        samp = rgba[::step]
        lum = 0.2126 * samp[:, 0] + 0.7152 * samp[:, 1] + 0.0722 * samp[:, 2]
        return float(np.std(lum))
    finally:
        bpy.data.images.remove(img)


def render_4angle_qa_sheet(obj, qa_sheet_path):
    """Renders 4-angle Cycles AgX contact sheet (Front, 3/4, Back, Top) for mandatory visual QA."""
    if not qa_sheet_path:
        return
    os.makedirs(os.path.dirname(os.path.abspath(qa_sheet_path)), exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.render.film_transparent = False

    # Dark studio world
    world = bpy.data.worlds.new("QA_World")
    scene.world = world
    nt = world.node_tree
    bg = next((n for n in nt.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.055, 0.08, 1.0)
        bg.inputs["Strength"].default_value = 0.9

    # NW Key Sun + cool fill
    sun_d = bpy.data.lights.new("QA_Key", type="SUN")
    sun_d.energy = 3.2
    sun_o = bpy.data.objects.new("QA_Key", sun_d)
    sun_o.rotation_euler = (math.radians(52), 0, math.radians(-35))
    scene.collection.objects.link(sun_o)

    rim_d = bpy.data.lights.new("QA_Rim", type="SUN")
    rim_d.energy = 1.4
    rim_d.color = (0.72, 0.84, 1.0)
    rim_o = bpy.data.objects.new("QA_Rim", rim_d)
    rim_o.rotation_euler = (math.radians(65), 0, math.radians(145))
    scene.collection.objects.link(rim_o)

    cam_d = bpy.data.cameras.new("QA_Cam")
    cam_d.lens = 45
    cam_o = bpy.data.objects.new("QA_Cam", cam_d)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    bbox = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    center = sum(bbox, Vector((0, 0, 0))) / 8.0
    radius = max(0.5, max((v - center).length for v in bbox))
    dist = radius * 2.75

    views = [
        ("front", Vector((0, -dist, radius * 0.35))),
        ("three_quarter", Vector((dist * 0.72, -dist * 0.72, radius * 0.55))),
        ("back", Vector((0, dist, radius * 0.38))),
        ("top", Vector((0, -dist * 0.35, dist * 0.92))),
    ]
    tile_w, tile_h = 512, 512
    scene.render.resolution_x = tile_w
    scene.render.resolution_y = tile_h
    scene.render.image_settings.file_format = "PNG"

    tmp_dir = os.path.dirname(os.path.abspath(qa_sheet_path))
    tile_imgs = []
    for tag, offset in views:
        cam_o.location = center + offset
        direction = (center - cam_o.location).normalized()
        cam_o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        tpath = os.path.join(tmp_dir, f"_qa_tile_{tag}.png")
        scene.render.filepath = tpath
        wire_mod = None
        wire_mat = None
        if tag == "top" and len(obj.data.polygons) <= 35000:
            try:
                wire_mat = bpy.data.materials.new("_QA_WireOverlay")
                if hasattr(wire_mat, "use_nodes") and not wire_mat.node_tree:
                    wire_mat.use_nodes = True
                wbsdf = next((n for n in wire_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
                if wbsdf:
                    wbsdf.inputs["Base Color"].default_value = (0.88, 0.72, 0.36, 1.0)
                    if "Emission Color" in wbsdf.inputs:
                        wbsdf.inputs["Emission Color"].default_value = (0.88, 0.72, 0.36, 1.0)
                        wbsdf.inputs["Emission Strength"].default_value = 0.85
                obj.data.materials.append(wire_mat)
                wire_mod = obj.modifiers.new("_QA_Wire", "WIREFRAME")
                wire_mod.thickness = max(0.001, min(0.008, radius * 0.002))
                wire_mod.use_even_offset = False
                wire_mod.use_replace = False
                wire_mod.material_offset = max(1, len(obj.data.materials) - 1)
            except Exception:
                wire_mod = None
        bpy.ops.render.render(write_still=True)
        if wire_mod is not None:
            try:
                obj.modifiers.remove(wire_mod)
            except Exception:
                pass
        if wire_mat is not None:
            try:
                if len(obj.data.materials) > 1:
                    obj.data.materials.pop(index=len(obj.data.materials) - 1)
                bpy.data.materials.remove(wire_mat, do_unlink=True)
            except Exception:
                pass
        tile_imgs.append(tpath)

    # Assemble 2x2 contact sheet using fast numpy foreach_get/foreach_set (0.02s!)
    sheet_w, sheet_h = tile_w * 2, tile_h * 2
    sheet = bpy.data.images.new("QA_Sheet", width=sheet_w, height=sheet_h, alpha=False)
    canvas = np.full((sheet_h, sheet_w, 4), 0.05, dtype=np.float32)
    canvas[:, :, 3] = 1.0
    positions = [(0, tile_h), (tile_w, tile_h), (0, 0), (tile_w, 0)]
    for tpath, (ox, oy) in zip(tile_imgs, positions):
        ti = bpy.data.images.load(tpath, check_existing=False)
        tbuf = np.empty(tile_w * tile_h * 4, dtype=np.float32)
        ti.pixels.foreach_get(tbuf)
        canvas[oy:oy + tile_h, ox:ox + tile_w, :] = tbuf.reshape((tile_h, tile_w, 4))
        bpy.data.images.remove(ti)
        try:
            os.remove(tpath)
        except OSError:
            pass
    sheet.pixels.foreach_set(canvas.ravel())
    sheet.filepath_raw = os.path.abspath(qa_sheet_path)
    sheet.file_format = "PNG"
    sheet.save()
    bpy.data.images.remove(sheet)


def update_manifest(register_id, rel_output, qa_report, provider, source_url="", source_license="", source_author="", source_uid="", source_materials=""):
    os.makedirs(os.path.dirname(MANIFEST_PATH), exist_ok=True)
    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = {"schemaVersion": 1, "pipeline": "universal_8k_pipeline.py", "models": {}}

    record = {
        "id": register_id,
        "path": rel_output.replace("\\", "/"),
        "type": qa_report["assetType"],
        "sourceProvider": provider,
        "masterBakeRes": qa_report["masterBakeRes"],
        "webTextureRes": qa_report["webTextureRes"],
        "vertices": qa_report["vertices"],
        "triangles": qa_report["triangles"],
        "hasUvs": qa_report["uvLayers"] > 0,
        "nanVertices": qa_report["nanVertices"],
        "albedoStdDev": round(qa_report["albedoStdDev"], 4),
        "groundedDeltaZ": round(qa_report["groundedDeltaZ"], 4),
        "fileSizeMB": round(qa_report["fileSizeMB"], 3),
        "qaPass": qa_report["pass"],
        "qaSheet": qa_report.get("qaSheet", ""),
    }
    if source_url:
        record["sourceUrl"] = source_url
    if source_license:
        record["sourceLicense"] = source_license
    if source_author:
        record["sourceAuthor"] = source_author
    if source_uid:
        record["sourceUid"] = source_uid
    if source_materials:
        record["sourceMaterials"] = [x.strip() for x in source_materials.split(",") if x.strip()]
    data.setdefault("models", {})[register_id] = record
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def main():
    args = parse_args()
    acquire_sequential_lock()
    try:
        t0 = time.time()
        clear_scene()
        meshes = import_model(args.input)
        if args.pick_mesh:
            picked = [m for m in meshes if m.name == args.pick_mesh]
            if not picked:
                picked = [m for m in meshes if args.pick_mesh.lower() in m.name.lower()]
            if not picked:
                raise RuntimeError(f"--pick-mesh '{args.pick_mesh}' did not match any mesh: {[m.name for m in meshes]}")
            for m in list(meshes):
                if m not in picked:
                    bpy.data.objects.remove(m, do_unlink=True)
            meshes = picked
        target_h = args.target_height if args.target_height > 0 else DEFAULT_HEIGHTS[args.type]
        normalize_scale_and_ground(meshes, target_h)

        # Join into unified hero mesh unless --preserve-parts is explicitly requested
        bpy.ops.object.select_all(action="DESELECT")
        for m in meshes:
            m.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        if len(meshes) > 1 and not args.preserve_parts:
            bpy.ops.object.join()
            export_meshes = [bpy.context.view_layer.objects.active]
        else:
            export_meshes = list(meshes)
        hero = export_meshes[0]
        asset_base_name = args.register_id or os.path.splitext(os.path.basename(args.output))[0]
        if len(export_meshes) == 1:
            hero.name = asset_base_name

        setup_cycles_bake(args.res, args.samples)
        master_dir = os.path.abspath(args.master_dir) if args.master_dir else os.path.join(REPO_ROOT, "assets", "studio_8k_master", asset_base_name)
        master_tex_dir = os.path.join(master_dir, "textures_8k")
        web_res = args.web_res if args.web_res > 0 else (2048 if args.type == "foliage" else 4096)

        albedo_stds = []
        for idx, part in enumerate(export_meshes):
            part_tag = asset_base_name if len(export_meshes) == 1 else f"{asset_base_name}_{idx}_{part.name}"
            sanitize_and_budget(part, args.type)
            bake_uv_name, _ = prepare_dual_uv(part, args.type)
            materials = _get_or_init_materials(part)
            expected_keys = ["albedo", "roughness", "metallic", "normal", "ao"]
            if _has_emissive_material(materials):
                expected_keys.insert(3, "emissive")
            reused = False
            if args.reuse_master_maps and all(os.path.exists(os.path.join(master_tex_dir, f"{part_tag}_{k}_{args.res}.png")) for k in expected_keys):
                master_maps, master_paths = {}, {}
                for k in expected_keys:
                    p = os.path.join(master_tex_dir, f"{part_tag}_{k}_{args.res}.png")
                    im = bpy.data.images.load(p, check_existing=False)
                    im.colorspace_settings.name = "sRGB" if k in ("albedo", "emissive") else "Non-Color"
                    master_maps[k], master_paths[k] = im, p
                reused = True
                print(f"[8k-bake] Reused existing 8K master maps from {master_tex_dir} ({part_tag})", flush=True)
            if not reused:
                master_maps, master_paths = bake_8k_master_maps(
                    part,
                    master_tex_dir,
                    part_tag,
                    args.res,
                    ao_samples=min(8, max(4, args.samples)),
                    keep_in_memory=bool(args.export_master_glb and len(export_meshes) == 1),
                )
            albedo_stds.append(compute_albedo_stddev(master_paths["albedo"]))

            # Release source high-res textures before web map resize/export to keep peak RAM low
            for mat in list(part.data.materials):
                if mat and mat.node_tree:
                    for n in list(mat.node_tree.nodes):
                        if n.type == "TEX_IMAGE" and n.image and n.image not in master_maps.values():
                            src_img = n.image
                            n.image = None
                            if src_img.users == 0 and src_img.name in bpy.data.images:
                                bpy.data.images.remove(src_img, do_unlink=True)
            gc.collect()

            # Keep the 8K master maps as the local master archive. A monolithic 8K-textured
            # GLB makes Blender's glTF exporter allocate another 1 GiB image buffer per map.
            if args.export_master_glb and len(export_meshes) == 1:
                finalize_uv_and_rebuild_material(part, bake_uv_name, master_maps, f"{part_tag}_8K_Master")
                master_glb = os.path.join(master_dir, f"{part_tag}_master_{args.res}.glb")
                bpy.ops.object.select_all(action="DESELECT")
                part.select_set(True)
                bpy.ops.export_scene.gltf(
                    filepath=master_glb,
                    export_format="GLB",
                    use_selection=True,
                    export_image_format="AUTO",
                    export_draco_mesh_compression_enable=True,
                    export_draco_mesh_compression_level=6,
                )

            # Release the full-resolution pixel buffers before creating the smaller runtime textures.
            for master_img in list(master_maps.values()):
                if master_img and master_img.name in bpy.data.images:
                    bpy.data.images.remove(master_img, do_unlink=True)
            master_maps.clear()

            normalize_master_map_dimensions(master_paths, args.res)

            # Build web-ready runtime material from exact 8K master PNGs (4096px hero / 2048px foliage)
            web_maps = create_web_resized_maps(master_paths, web_res)
            finalize_uv_and_rebuild_material(part, bake_uv_name, web_maps, f"{part_tag}_Web_{web_res}")

        albedo_std = float(sum(albedo_stds) / max(1, len(albedo_stds)))

        abs_out = os.path.abspath(args.output)
        os.makedirs(os.path.dirname(abs_out), exist_ok=True)
        output_root, output_ext = os.path.splitext(abs_out)
        candidate_out = f"{output_root}.candidate{output_ext or '.glb'}"
        if os.path.exists(candidate_out):
            os.remove(candidate_out)
        bpy.ops.object.select_all(action="DESELECT")
        for part in export_meshes:
            part.select_set(True)
        bpy.context.view_layer.objects.active = export_meshes[0]
        bpy.ops.export_scene.gltf(
            filepath=candidate_out,
            export_format="GLB",
            use_selection=True,
            export_image_format="WEBP",
            export_image_quality=88,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
        )

        # Automated Numeric QA Checks across ALL exported meshes
        nan_verts = sum(
            1
            for part in export_meshes
            for v in part.data.vertices
            if (v.co.x != v.co.x or v.co.y != v.co.y or v.co.z != v.co.z)
        )
        bbox = [part.matrix_world @ Vector(c) for part in export_meshes for c in part.bound_box]
        min_z = min(v.z for v in bbox) if bbox else 0.0
        verts = sum(len(part.data.vertices) for part in export_meshes)
        tris = sum(max(1, len(p.vertices) - 2) for part in export_meshes for p in part.data.polygons)
        uv_layers = min(len(part.data.uv_layers) for part in export_meshes) if export_meshes else 0
        file_mb = os.path.getsize(candidate_out) / (1024 * 1024)

        failures = []
        if verts <= 0 or tris <= 0:
            failures.append("Empty mesh generated")
        if uv_layers <= 0:
            failures.append("Missing UV layer")
        if nan_verts > 0:
            failures.append(f"NaN vertices detected: {nan_verts}")
        if albedo_std <= 0.008:
            failures.append(f"Blank/solid albedo bake detected (stddev={albedo_std:.5f})")
        if abs(min_z) > 0.06:
            failures.append(f"Mesh not grounded at Z=0 (min_z={min_z:.4f})")
        if file_mb > 20.0:
            failures.append(f"Runtime GLB exceeds 20 MB GitHub budget ({file_mb:.2f} MB)")

        if args.qa_sheet:
            render_4angle_qa_sheet(hero, args.qa_sheet)

        qa_report = {
            "asset": hero.name,
            "assetType": args.type,
            "masterBakeRes": args.res,
            "webTextureRes": web_res,
            "vertices": verts,
            "triangles": tris,
            "uvLayers": uv_layers,
            "nanVertices": nan_verts,
            "albedoStdDev": albedo_std,
            "groundedDeltaZ": abs(min_z),
            "fileSizeMB": file_mb,
            "durationSec": round(time.time() - t0, 1),
            "qaSheet": args.qa_sheet,
            "pass": len(failures) == 0,
            "failures": failures,
        }

        qa_json_path = args.qa_json or os.path.join(master_dir, "qa_report.json")
        os.makedirs(os.path.dirname(os.path.abspath(qa_json_path)), exist_ok=True)
        with open(qa_json_path, "w", encoding="utf-8") as f:
            json.dump(qa_report, f, indent=2)

        if qa_report["pass"]:
            os.replace(candidate_out, abs_out)
            if args.register_id:
                rel_out = os.path.relpath(abs_out, REPO_ROOT)
                update_manifest(args.register_id, rel_out, qa_report, args.source_provider, args.source_url, args.source_license, args.source_author, args.source_uid, args.source_materials)
        elif os.path.exists(candidate_out):
            os.remove(candidate_out)

        print(json.dumps(qa_report, indent=2))
        clear_scene()

        if args.require_pass and not qa_report["pass"]:
            sys.exit(3)
    finally:
        release_sequential_lock()


if __name__ == "__main__":
    main()

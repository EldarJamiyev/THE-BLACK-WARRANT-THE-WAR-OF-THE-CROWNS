"""
High-Craft Studio Raw 3D Base-Mesh Generator (Blender 5.3)
Used for architectural & highland props when cloud AI-3D keys lack active billing credits,
producing rich multi-material raw GLBs ready for sequential `scripts/universal_8k_pipeline.py --res 8192`.
"""

import math
import os
import random
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))
import blender_studio_lib as lib

OUT_DIR = os.path.join(REPO_ROOT, "scratch", "raw_3d")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)


def make_pine_needle_mat():
    m = bpy.data.materials.new("BlackPineNeedles")
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    # Mix deep northern spruce green with frosted tip accents
    c_mix = lib.mix_rgba(nt, noise.outputs["Fac"], (0.045, 0.095, 0.068, 1.0), (0.14, 0.22, 0.17, 1.0))
    # Add subtle alpine snow dusting on upward normals
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Normal"], sep.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.58
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.72, 0.72, 0.72, 1)
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    final_col = lib.mix_rgba(nt, ramp.outputs["Color"], c_mix, (0.76, 0.81, 0.87, 1.0))
    nt.links.new(final_col, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.82
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def make_frost_heather_mat():
    m = bpy.data.materials.new("FrostHeather")
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 24.0
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    col = lib.mix_rgba(nt, noise.outputs["Fac"], (0.19, 0.11, 0.24, 1.0), (0.44, 0.28, 0.46, 1.0))
    nt.links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.78
    return m


def make_alpine_rock_mat():
    cc0 = lib.make_cc0_box_pbr_mat(
        "AlpineBasaltCrag_CC0",
        "cliff_rock",
        tex_scale=1.35,
        tint_col=(0.30, 0.32, 0.38, 1.0),
        tint_mix=0.58,
        rough_min=0.72,
        rough_max=0.96,
        normal_strength=0.62,
    )
    if cc0 is not None:
        return cc0
    m = bpy.data.materials.new("AlpineBasaltCrag")
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 6.5
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
    rock = lib.mix_rgba(nt, vor.outputs["Distance"], (0.045, 0.052, 0.065, 1.0), (0.14, 0.15, 0.175, 1.0))
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Normal"], sep.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.62
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (0.82, 0.82, 0.82, 1)
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    col = lib.mix_rgba(nt, ramp.outputs["Color"], rock, (0.72, 0.77, 0.84, 1.0))
    nt.links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.84
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.48
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def add_mesh(name, bm, mat):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def export_all_glb(filename):
    os.makedirs(OUT_DIR, exist_ok=True)
    out = os.path.join(OUT_DIR, filename)
    blend_out = os.path.splitext(out)[0] + ".blend"
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    if os.environ.get("BW_EXPORT_RAW_GLB") != "1":
        print(f"RAW_BLEND_READY: {blend_out} (full-resolution source maps retained)")
        return
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True)
    print(f"RAW_EXPORTED: {blend_out} + {out}")


def build_blackthorne_keep_raw():
    clear_scene()
    mat_basalt = lib.make_weathered_stone_mat("KeepBasalt", (0.075, 0.08, 0.095, 1), (0.19, 0.195, 0.21, 1))
    mat_obsidian = lib.make_dark_basalt_mat()
    mat_slate = lib.make_slate_roof_mat("KeepSlate", (0.045, 0.055, 0.075, 1), (0.12, 0.14, 0.17, 1))
    mat_crag = make_alpine_rock_mat()
    mat_iron = lib.make_forged_iron_mat()
    mat_gold = lib.make_forged_gold_mat()
    mat_ember = lib.make_ember_glow_mat()

    # 1. Sculpted Jagged Alpine Crag Base (high subdivision noise displacement)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
    rng = random.Random(101)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        v.co.x = x * 6.8 + math.sin(y * 3.1) * 0.45 + rng.uniform(-0.14, 0.14)
        v.co.y = y * 5.8 + math.cos(x * 2.8) * 0.4 + rng.uniform(-0.14, 0.14)
        if z > 0.22:
            v.co.z = 1.65 + (z - 0.22) * 0.22
        else:
            v.co.z = (z + 1.0) * 1.35 + rng.uniform(-0.12, 0.12)
    crag = add_mesh("AlpineCragBase", bm, mat_crag)
    lib.apply_geometric_displacement(crag, "cliff_rock", strength=0.12, subdivisions=1)

    # 2. Curtain Walls + Battlement Merlons + Buttresses
    bm = bmesh.new()
    # South, North, West, East curtain slabs
    walls = [
        (0, -3.2, 2.75, 6.2, 0.72, 2.5),
        (0, 3.0, 2.75, 6.2, 0.72, 2.5),
        (-3.2, -0.1, 2.75, 0.72, 6.0, 2.5),
        (3.2, -0.1, 2.75, 0.72, 6.0, 2.5),
    ]
    for wx, wy, wz, sx, sy, sz in walls:
        r = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=r["verts"])
        bmesh.ops.translate(bm, vec=(wx, wy, wz), verts=r["verts"])
    # Merlons along all 4 parapets
    for i in range(-5, 6):
        if abs(i) <= 1:
            continue
        for wy in (-3.45, 3.25):
            r = bmesh.ops.create_cube(bm, size=1.0)
            bmesh.ops.scale(bm, vec=(0.38, 0.28, 0.48), verts=r["verts"])
            bmesh.ops.translate(bm, vec=(i * 0.56, wy, 4.22), verts=r["verts"])
    for j in range(-4, 5):
        for wx in (-3.45, 3.45):
            r = bmesh.ops.create_cube(bm, size=1.0)
            bmesh.ops.scale(bm, vec=(0.28, 0.38, 0.48), verts=r["verts"])
            bmesh.ops.translate(bm, vec=(wx, j * 0.62, 4.22), verts=r["verts"])
    # Exterior vertical buttresses
    for bx in (-2.4, -1.2, 1.2, 2.4):
        r = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(0.35, 0.55, 2.2), verts=r["verts"])
        bmesh.ops.translate(bm, vec=(bx, -3.65, 2.55), verts=r["verts"])
    # Stone approach causeway ramp
    r = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(1.9, 2.6, 1.3), verts=r["verts"])
    bmesh.ops.translate(bm, vec=(0, -4.6, 1.45), verts=r["verts"])
    add_mesh("CurtainWalls", bm, mat_basalt)

    # 3. Four Corner Drum Towers + Twin Gatehouse Towers + Central Obsidian Donjon
    bm_stone = bmesh.new()
    bm_roof = bmesh.new()
    towers = [
        (-3.2, -3.2, 1.05, 4.2, 2.3),
        (3.2, -3.2, 1.05, 4.2, 2.3),
        (-3.2, 3.0, 1.12, 4.6, 2.5),
        (3.2, 3.0, 1.12, 4.6, 2.5),
        (-1.05, -3.45, 0.85, 4.7, 2.2),  # Gatehouse W
        (1.05, -3.45, 0.85, 4.7, 2.2),   # Gatehouse E
    ]
    for tx, ty, rad, th, rh in towers:
        r = bmesh.ops.create_cone(bm_stone, cap_ends=True, cap_tris=False, segments=20, radius1=rad * 1.08, radius2=rad, depth=th)
        bmesh.ops.translate(bm_stone, vec=(tx, ty, 1.55 + th * 0.5), verts=r["verts"])
        # Machicolation corbel ring
        c = bmesh.ops.create_cone(bm_stone, cap_ends=True, cap_tris=False, segments=20, radius1=rad * 1.02, radius2=rad * 1.16, depth=0.42)
        bmesh.ops.translate(bm_stone, vec=(tx, ty, 1.55 + th), verts=c["verts"])
        # Steep Gothic conical slate roof
        rf = bmesh.ops.create_cone(bm_roof, cap_ends=True, cap_tris=False, segments=20, radius1=rad * 1.24, radius2=0.04, depth=rh)
        bmesh.ops.translate(bm_roof, vec=(tx, ty, 1.55 + th + 0.15 + rh * 0.5), verts=rf["verts"])
    # Great Hall Main Body + Gable Roof
    gh = bmesh.ops.create_cube(bm_stone, size=1.0)
    bmesh.ops.scale(bm_stone, vec=(3.9, 3.6, 4.5), verts=gh["verts"])
    bmesh.ops.translate(bm_stone, vec=(0, -0.2, 3.85), verts=gh["verts"])
    # Gable prism roof
    gr = bmesh.ops.create_cone(bm_roof, cap_ends=True, cap_tris=False, segments=4, radius1=3.05, radius2=0.08, depth=2.8)
    bmesh.ops.rotate(bm_roof, matrix=Matrix.Rotation(math.radians(45), 3, "Z"), verts=gr["verts"])
    bmesh.ops.scale(bm_roof, vec=(0.95, 0.92, 1.0), verts=gr["verts"])
    bmesh.ops.translate(bm_roof, vec=(0, -0.2, 7.45), verts=gr["verts"])
    add_mesh("TowersAndHall", bm_stone, mat_basalt)

    # Central Soaring Obsidian Donjon Spire
    bm_obs = bmesh.new()
    dk = bmesh.ops.create_cone(bm_obs, cap_ends=True, cap_tris=False, segments=12, radius1=1.45, radius2=1.22, depth=7.8)
    bmesh.ops.translate(bm_obs, vec=(0, 1.2, 5.45), verts=dk["verts"])
    cor = bmesh.ops.create_cone(bm_obs, cap_ends=True, cap_tris=False, segments=12, radius1=1.25, radius2=1.46, depth=0.5)
    bmesh.ops.translate(bm_obs, vec=(0, 1.2, 9.35), verts=cor["verts"])
    add_mesh("ObsidianDonjon", bm_obs, mat_obsidian)

    sp = bmesh.ops.create_cone(bm_roof, cap_ends=True, cap_tris=False, segments=16, radius1=1.54, radius2=0.05, depth=3.6)
    bmesh.ops.translate(bm_roof, vec=(0, 1.2, 11.3), verts=sp["verts"])
    add_mesh("SlateRoofs", bm_roof, mat_slate)

    # 4. Iron Portcullis, Watch Braziers & Lit Lancet Windows
    bm_iron = bmesh.new()
    bm_ember = bmesh.new()
    # Portcullis bars
    for px in (-0.36, -0.18, 0.0, 0.18, 0.36):
        bar = bmesh.ops.create_cube(bm_iron, size=1.0)
        bmesh.ops.scale(bm_iron, vec=(0.06, 0.08, 1.45), verts=bar["verts"])
        bmesh.ops.translate(bm_iron, vec=(px, -3.65, 2.35), verts=bar["verts"])
    # Watch braziers on gatehouse & flanking parapets
    for bx, by, bz in [(-1.05, -4.35, 3.7), (1.05, -4.35, 3.7), (0, -3.55, 4.45), (-3.2, -4.15, 5.8), (3.2, -4.15, 5.8)]:
        bowl = bmesh.ops.create_cone(bm_iron, cap_ends=True, cap_tris=False, segments=12, radius1=0.14, radius2=0.28, depth=0.26)
        bmesh.ops.translate(bm_iron, vec=(bx, by, bz), verts=bowl["verts"])
        coal = bmesh.ops.create_icosphere(bm_ember, subdivisions=2, radius=0.19)
        bmesh.ops.translate(bm_ember, vec=(bx, by, bz + 0.14), verts=coal["verts"])
    # Glowing Great Hall triple Gothic lancets + donjon watch windows
    for lx in (-0.78, 0.0, 0.78):
        lw = bmesh.ops.create_cube(bm_ember, size=1.0)
        bmesh.ops.scale(bm_ember, vec=(0.34, 0.14, 1.45), verts=lw["verts"])
        bmesh.ops.translate(bm_ember, vec=(lx, -2.04, 4.7), verts=lw["verts"])
    for ang in (0, 90, 180, 270):
        rad = math.radians(ang)
        dw = bmesh.ops.create_cube(bm_ember, size=1.0)
        bmesh.ops.scale(bm_ember, vec=(0.32, 0.32, 0.95), verts=dw["verts"])
        bmesh.ops.translate(bm_ember, vec=(math.sin(rad) * 1.24, 1.2 - math.cos(rad) * 1.24, 8.2), verts=dw["verts"])
    add_mesh("IronPortcullisAndBraziers", bm_iron, mat_iron)
    add_mesh("LitLancetsAndEmbers", bm_ember, mat_ember)

    # 5. Gold-Trimmed Black Banner Standards
    bm_gold = bmesh.new()
    for sx in (-1.05, 1.05):
        pole = bmesh.ops.create_cone(bm_gold, cap_ends=True, cap_tris=False, segments=8, radius1=0.04, radius2=0.03, depth=1.6)
        bmesh.ops.translate(bm_gold, vec=(sx, -3.45, 9.1), verts=pole["verts"])
    add_mesh("BannerFinials", bm_gold, mat_gold)

    export_all_glb("blackthorne-keep-raw.glb")


def build_widows_notch_raw():
    clear_scene()
    mat_stone = lib.make_weathered_stone_mat("NotchStone", (0.09, 0.095, 0.105, 1), (0.24, 0.23, 0.22, 1))
    mat_crag = make_alpine_rock_mat()
    mat_iron = lib.make_forged_iron_mat()

    rng = random.Random(202)
    # Twin Gorge Crag Buttresses
    bm_crag = bmesh.new()
    for side in (-1, 1):
        r = bmesh.ops.create_icosphere(bm_crag, subdivisions=3, radius=1.0)
        for v in r["verts"]:
            v.co.x = v.co.x * 2.4 + side * 3.8 + rng.uniform(-0.12, 0.12)
            v.co.y = v.co.y * 2.1 + rng.uniform(-0.12, 0.12)
            v.co.z = (v.co.z + 1.0) * 1.65 + rng.uniform(-0.08, 0.08)
    crags = add_mesh("GorgeCrags", bm_crag, mat_crag)
    lib.apply_geometric_displacement(crags, "cliff_rock", strength=0.16, subdivisions=1)

    # Broken Viaduct Piers & Shattered Arch Cantilevers + Fallen Masonry
    bm_st = bmesh.new()
    for side, h_pier in [(-1, 4.6), (1, 4.1)]:
        p = bmesh.ops.create_cube(bm_st, size=1.0)
        bmesh.ops.scale(bm_st, vec=(2.3, 2.2, h_pier), verts=p["verts"])
        bmesh.ops.translate(bm_st, vec=(side * 3.4, 0, h_pier * 0.5 + 1.2), verts=p["verts"])
        # Cantilever broken arch segment
        arm = bmesh.ops.create_cube(bm_st, size=1.0)
        bmesh.ops.scale(bm_st, vec=(2.5, 1.85, 0.75), verts=arm["verts"])
        bmesh.ops.rotate(bm_st, matrix=Matrix.Rotation(math.radians(side * 16), 3, "Y"), verts=arm["verts"])
        bmesh.ops.translate(bm_st, vec=(side * 1.7, 0, h_pier + 0.5), verts=arm["verts"])
    # Shattered seal-tower wall stub on west pier
    stub = bmesh.ops.create_cube(bm_st, size=1.0)
    bmesh.ops.scale(bm_st, vec=(0.7, 1.9, 2.6), verts=stub["verts"])
    bmesh.ops.translate(bm_st, vec=(-3.9, 0, 7.0), verts=stub["verts"])
    # Fallen masonry rubble stones at gorge floor
    for rx, ry, rz, rs in [(-0.9, 0.3, 0.45, 0.72), (0.6, -0.4, 0.38, 0.65), (0.1, 0.6, 0.3, 0.55), (-1.4, -0.5, 0.52, 0.8), (1.3, 0.2, 0.42, 0.68)]:
        blk = bmesh.ops.create_cube(bm_st, size=rs)
        bmesh.ops.rotate(bm_st, matrix=Matrix.Rotation(rng.uniform(0, 3.14), 3, "Z"), verts=blk["verts"])
        bmesh.ops.rotate(bm_st, matrix=Matrix.Rotation(rng.uniform(-0.4, 0.4), 3, "X"), verts=blk["verts"])
        bmesh.ops.translate(bm_st, vec=(rx, ry, rz), verts=blk["verts"])
    add_mesh("ShatteredViaduct", bm_st, mat_stone)

    # Condemned Iron Seal-Gate Bars on West Pier
    bm_ir = bmesh.new()
    for iy in (-0.55, -0.25, 0.05, 0.35, 0.65):
        bar = bmesh.ops.create_cube(bm_ir, size=1.0)
        bmesh.ops.scale(bm_ir, vec=(0.12, 0.08, 2.2), verts=bar["verts"])
        bmesh.ops.translate(bm_ir, vec=(-3.3, iy, 6.8), verts=bar["verts"])
    add_mesh("CondemnedIronGate", bm_ir, mat_iron)

    export_all_glb("widows-notch-raw.glb")


def build_black_pine_raw():
    clear_scene()
    mat_bark = lib.make_timber_mat()
    mat_needles = make_pine_needle_mat()
    rng = random.Random(303)

    # Slightly wind-bent tapering bark trunk
    bm_tr = bmesh.new()
    for i in range(6):
        z0 = i * 0.78
        r1 = 0.26 * (1.0 - i * 0.13)
        r2 = 0.26 * (1.0 - (i + 1) * 0.13)
        seg = bmesh.ops.create_cone(bm_tr, cap_ends=True, cap_tris=False, segments=10, radius1=max(0.04, r1), radius2=max(0.03, r2), depth=0.84)
        bmesh.ops.translate(bm_tr, vec=(math.sin(i * 0.35) * 0.14, 0, z0 + 0.4), verts=seg["verts"])
    add_mesh("PineTrunk", bm_tr, mat_bark)

    # 8 radial drooping bough tiers (dense tapered needle fans)
    bm_nd = bmesh.new()
    for tier in range(8):
        z = 1.05 + tier * 0.54
        rad_tier = 1.85 * (1.0 - tier * 0.105)
        n_boughs = max(5, 10 - tier // 2)
        for b in range(n_boughs):
            ang = (b / n_boughs) * math.pi * 2.0 + tier * 0.48 + rng.uniform(-0.15, 0.15)
            fan = bmesh.ops.create_cone(bm_nd, cap_ends=True, cap_tris=False, segments=6, radius1=rad_tier * 0.34, radius2=0.05, depth=rad_tier)
            bmesh.ops.scale(bm_nd, vec=(1.0, 0.42, 1.0), verts=fan["verts"])
            bmesh.ops.rotate(bm_nd, matrix=Matrix.Rotation(math.radians(74 + tier * 2), 3, "Y"), verts=fan["verts"])
            bmesh.ops.rotate(bm_nd, matrix=Matrix.Rotation(ang, 3, "Z"), verts=fan["verts"])
            bmesh.ops.translate(bm_nd, vec=(math.cos(ang) * rad_tier * 0.42 + 0.08, math.sin(ang) * rad_tier * 0.42, z), verts=fan["verts"])
    # Crown spire tuft
    top = bmesh.ops.create_cone(bm_nd, cap_ends=True, cap_tris=False, segments=8, radius1=0.38, radius2=0.04, depth=0.95)
    bmesh.ops.translate(bm_nd, vec=(0.12, 0, 5.45), verts=top["verts"])
    add_mesh("PineNeedles", bm_nd, mat_needles)

    export_all_glb("black-pine-raw.glb")


def build_basalt_pillar_raw():
    clear_scene()
    mat_stone = lib.make_weathered_stone_mat("PillarBasalt", (0.08, 0.085, 0.1, 1), (0.21, 0.215, 0.23, 1))
    mat_iron = lib.make_forged_iron_mat()
    mat_gold = lib.make_forged_gold_mat()

    bm_st = bmesh.new()
    # Stepped plinth
    for w, h, z in [(1.45, 0.35, 0.175), (1.15, 0.3, 0.5)]:
        c = bmesh.ops.create_cube(bm_st, size=1.0)
        bmesh.ops.scale(bm_st, vec=(w, w, h), verts=c["verts"])
        bmesh.ops.translate(bm_st, vec=(0, 0, z), verts=c["verts"])
    # Octagonal tapering obelisk shaft + pyramidal cap
    sh = bmesh.ops.create_cone(bm_st, cap_ends=True, cap_tris=False, segments=8, radius1=0.46, radius2=0.32, depth=2.7)
    bmesh.ops.translate(bm_st, vec=(0, 0, 2.0), verts=sh["verts"])
    cap = bmesh.ops.create_cone(bm_st, cap_ends=True, cap_tris=False, segments=8, radius1=0.33, radius2=0.04, depth=0.65)
    bmesh.ops.translate(bm_st, vec=(0, 0, 3.65), verts=cap["verts"])
    add_mesh("BoundaryObelisk", bm_st, mat_stone)

    # Forged Iron Collar Band + Crest Plaque
    bm_ir = bmesh.new()
    band = bmesh.ops.create_cone(bm_ir, cap_ends=True, cap_tris=False, segments=8, radius1=0.43, radius2=0.42, depth=0.18)
    bmesh.ops.translate(bm_ir, vec=(0, 0, 1.55), verts=band["verts"])
    plaque = bmesh.ops.create_cube(bm_ir, size=1.0)
    bmesh.ops.scale(bm_ir, vec=(0.38, 0.08, 0.56), verts=plaque["verts"])
    bmesh.ops.translate(bm_ir, vec=(0, -0.37, 2.38), verts=plaque["verts"])
    add_mesh("IronCollarAndPlaque", bm_ir, mat_iron)

    bm_g = bmesh.new()
    crest = bmesh.ops.create_cone(bm_g, cap_ends=True, cap_tris=False, segments=6, radius1=0.12, radius2=0.04, depth=0.06)
    bmesh.ops.rotate(bm_g, matrix=Matrix.Rotation(math.radians(90), 3, "X"), verts=crest["verts"])
    bmesh.ops.translate(bm_g, vec=(0, -0.43, 2.38), verts=crest["verts"])
    add_mesh("GaramovCrestSeal", bm_g, mat_gold)

    export_all_glb("basalt-pillar-raw.glb")


def build_frontier_cairn_raw():
    clear_scene()
    mat_stone = lib.make_weathered_stone_mat("CairnStone", (0.10, 0.105, 0.11, 1), (0.26, 0.25, 0.23, 1))
    mat_crag = make_alpine_rock_mat()
    rng = random.Random(404)

    bm = bmesh.new()
    layers = [
        (0.0, 0.25, 1.45, 1.25, 0.42),
        (0.08, 0.62, 1.15, 1.05, 0.36),
        (-0.06, 0.94, 0.88, 0.82, 0.32),
        (0.04, 1.22, 0.64, 0.58, 0.28),
        (-0.02, 1.46, 0.42, 0.38, 0.24),
        (0.0, 1.66, 0.24, 0.22, 0.20),
    ]
    for ox, cz, sx, sy, sz in layers:
        r = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.55)
        for v in r["verts"]:
            v.co.x = v.co.x * sx + ox + rng.uniform(-0.04, 0.04)
            v.co.y = v.co.y * sy + rng.uniform(-0.04, 0.04)
            v.co.z = v.co.z * sz + cz + rng.uniform(-0.02, 0.02)
    add_mesh("CairnStack", bm, mat_stone)

    bm_s = bmesh.new()
    for ax, ay, sc in [(-0.78, -0.42, 0.42), (0.72, -0.35, 0.38), (0.35, 0.68, 0.45), (-0.52, 0.58, 0.35)]:
        r = bmesh.ops.create_icosphere(bm_s, subdivisions=2, radius=sc)
        bmesh.ops.scale(bm_s, vec=(1.2, 0.95, 0.65), verts=r["verts"])
        bmesh.ops.translate(bm_s, vec=(ax, ay, sc * 0.45), verts=r["verts"])
    add_mesh("BaseStones", bm_s, mat_crag)

    export_all_glb("frontier-cairn-raw.glb")


def build_watch_brazier_heather_raw():
    clear_scene()
    mat_iron = lib.make_forged_iron_mat()
    mat_ember = lib.make_ember_glow_mat()
    mat_heather = make_frost_heather_mat()
    mat_crag = make_alpine_rock_mat()
    rng = random.Random(505)

    # Forged iron tripod & hammered fire bowl
    bm_ir = bmesh.new()
    for i in range(3):
        ang = (i / 3.0) * math.pi * 2.0
        leg = bmesh.ops.create_cone(bm_ir, cap_ends=True, cap_tris=False, segments=8, radius1=0.055, radius2=0.045, depth=1.65)
        bmesh.ops.rotate(bm_ir, matrix=Matrix.Rotation(math.radians(15), 3, "Y"), verts=leg["verts"])
        bmesh.ops.rotate(bm_ir, matrix=Matrix.Rotation(ang, 3, "Z"), verts=leg["verts"])
        bmesh.ops.translate(bm_ir, vec=(math.cos(ang) * 0.24, math.sin(ang) * 0.24, 0.8), verts=leg["verts"])
    bowl = bmesh.ops.create_cone(bm_ir, cap_ends=True, cap_tris=False, segments=16, radius1=0.22, radius2=0.52, depth=0.42)
    bmesh.ops.translate(bm_ir, vec=(0, 0, 1.68), verts=bowl["verts"])
    add_mesh("IronTripodBrazier", bm_ir, mat_iron)

    # Glowing Ember Core
    bm_em = bmesh.new()
    for cx, cy, cz, cr in [(0, 0, 1.88, 0.28), (0.14, 0.08, 1.92, 0.16), (-0.12, -0.1, 1.91, 0.17)]:
        c = bmesh.ops.create_icosphere(bm_em, subdivisions=2, radius=cr)
        bmesh.ops.scale(bm_em, vec=(1.1, 1.1, 0.65), verts=c["verts"])
        bmesh.ops.translate(bm_em, vec=(cx, cy, cz), verts=c["verts"])
    add_mesh("BrazierEmbers", bm_em, mat_ember)

    # Basalt hearth base stones + 36 curved frosted violet heather sprigs
    bm_rk = bmesh.new()
    for i in range(5):
        ang = (i / 5.0) * math.pi * 2.0
        s = bmesh.ops.create_icosphere(bm_rk, subdivisions=2, radius=0.24)
        bmesh.ops.scale(bm_rk, vec=(1.2, 0.9, 0.55), verts=s["verts"])
        bmesh.ops.translate(bm_rk, vec=(math.cos(ang) * 0.42, math.sin(ang) * 0.42, 0.12), verts=s["verts"])
    add_mesh("BrazierBaseRocks", bm_rk, mat_crag)

    bm_ht = bmesh.new()
    for i in range(36):
        ang = (i / 36.0) * math.pi * 2.0 + rng.uniform(-0.1, 0.1)
        dist = 0.28 + rng.uniform(0.0, 0.45)
        h_len = 0.34 + rng.uniform(0.0, 0.32)
        sp = bmesh.ops.create_cone(bm_ht, cap_ends=True, cap_tris=False, segments=6, radius1=0.045, radius2=0.015, depth=h_len)
        bmesh.ops.rotate(bm_ht, matrix=Matrix.Rotation(math.radians(rng.uniform(12, 34)), 3, "Y"), verts=sp["verts"])
        bmesh.ops.rotate(bm_ht, matrix=Matrix.Rotation(ang, 3, "Z"), verts=sp["verts"])
        bmesh.ops.translate(bm_ht, vec=(math.cos(ang) * dist, math.sin(ang) * dist, h_len * 0.45), verts=sp["verts"])
    add_mesh("FrostHeatherTufts", bm_ht, mat_heather)

    export_all_glb("watch-brazier-heather-raw.glb")


if __name__ == "__main__":
    from universal_8k_pipeline import acquire_sequential_lock, release_sequential_lock
    acquire_sequential_lock()
    try:
        build_blackthorne_keep_raw()
        build_widows_notch_raw()
        build_black_pine_raw()
        build_basalt_pillar_raw()
        build_frontier_cairn_raw()
        build_watch_brazier_heather_raw()
        clear_scene()
        print("ALL_6_RAW_GLBS_READY")
    finally:
        release_sequential_lock()

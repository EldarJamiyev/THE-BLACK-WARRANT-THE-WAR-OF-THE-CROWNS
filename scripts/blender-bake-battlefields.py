"""
Offline Blender 5.3 Studio Baker for The Black Warrant Pure-2D Tactical Battlefields (1600x1000).
Follows .agents/skills/blender-studio/SKILL.md:
  - Procedural Voronoi/Noise/AO PBR materials & slope-driven cliffs
  - 25+ sub-mesh beveled architecture (Blackfen Stone Bridge + Twin Towers, Walled Siege Curtain + Breaches)
  - AgX lighting, NW 26-deg key sun, cool SE sky fill, 1600x1000 top-down orthographic render
  - Generates 4 WebP plates in assets/battlefields/ + scratch/preview_battlefields.png for inspection

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/blender-bake-battlefields.py
"""

import os
import sys
import math
import time
import numpy as np
import bpy
import bmesh
from mathutils import Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from blender_studio_lib import (
    clear_scene,
    mix_rgba,
    setup_agx_studio,
    add_nw_terrain_lights,
    apply_bevel,
    make_weathered_stone_mat,
    make_dark_basalt_mat,
    make_slate_roof_mat,
    make_timber_mat,
    make_ember_glow_mat,
    make_forged_iron_mat,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
SCRATCH_DIR = os.environ.get('BW_SCRATCH_DIR', r'C:\Users\eldar\.gemini\antigravity\brain\96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3\scratch')
OUT_DIR = os.path.join(ROOT_DIR, 'assets', 'battlefields')
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)

BATTLE_W_PX, BATTLE_H_PX = 1600, 1000
SPAN_X, SPAN_Y = 16.0, 10.0


def add_box(bm, loc, size, rot_z=0.0):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    for v in ret['verts']:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
        if rot_z:
            x, y = v.co.x, v.co.y
            c, s = math.cos(rot_z), math.sin(rot_z)
            v.co.x = x * c - y * s
            v.co.y = x * s + y * c
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def add_cyl(bm, loc, r1, r2, depth, segs=12):
    ret = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=max(0.03, r1), radius2=max(0.03, r2), depth=depth
    )
    for v in ret['verts']:
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def create_ground_mesh(name, height_fn, water_fn=None, gw=320, gh=200):
    xs = np.linspace(-SPAN_X * 0.5, SPAN_X * 0.5, gw, dtype=np.float32)
    ys = np.linspace(SPAN_Y * 0.5, -SPAN_Y * 0.5, gh, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)
    gz = height_fn(gx, gy).astype(np.float32)

    verts = np.stack([gx, gy, gz], axis=-1).reshape(-1, 3)
    idx_grid = np.arange(gw * gh, dtype=np.int32).reshape(gh, gw)
    v0 = idx_grid[:-1, :-1].ravel()
    v1 = idx_grid[:-1, 1:].ravel()
    v2 = idx_grid[1:, 1:].ravel()
    v3 = idx_grid[1:, :-1].ravel()
    quads = np.stack([v0, v3, v2, v1], axis=-1).astype(np.int32)
    n_quads = len(quads)

    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(verts))
    mesh.vertices.foreach_set('co', verts.ravel())
    mesh.loops.add(n_quads * 4)
    mesh.loops.foreach_set('vertex_index', quads.ravel())
    mesh.polygons.add(n_quads)
    mesh.polygons.foreach_set('loop_start', np.arange(0, n_quads * 4, 4, dtype=np.int32))
    mesh.polygons.foreach_set('loop_total', np.full(n_quads, 4, dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth', np.ones(n_quads, dtype=bool))

    uv_layer = mesh.uv_layers.new(name='UVMap')
    u_coords = ((verts[:, 0] / SPAN_X) + 0.5).astype(np.float32)
    v_coords = ((verts[:, 1] / SPAN_Y) + 0.5).astype(np.float32)
    lv = quads.ravel()
    uvs = np.stack([u_coords[lv], v_coords[lv]], axis=-1).ravel()
    uv_layer.data.foreach_set('uv', uvs)
    mesh.update()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def make_battle_terrain_mat(name, low_col, mid_col, cliff_col, snow_top=False, mud_band=False, water_band=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.22
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tc = nodes.new('ShaderNodeTexCoord')
    geom = nodes.new('ShaderNodeNewGeometry')
    sep_pos = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geom.outputs['Position'], sep_pos.inputs['Vector'])
    sep_nrm = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geom.outputs['Normal'], sep_nrm.inputs['Vector'])

    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 4.2
    noise.inputs['Detail'].default_value = 11.0
    noise.inputs['Roughness'].default_value = 0.68
    links.new(tc.outputs['Object'], noise.inputs['Vector'])

    fine = nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 26.0
    fine.inputs['Detail'].default_value = 10.0
    links.new(tc.outputs['Object'], fine.inputs['Vector'])

    vor = nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 9.0
    links.new(tc.outputs['Object'], vor.inputs['Vector'])

    # Blend turf/road base with macro patches
    base_col = mix_rgba(nt, noise.outputs['Fac'], low_col, mid_col)

    # Steep cliff exposure via Normal.Z < 0.88
    cliff_ramp = nodes.new('ShaderNodeValToRGB')
    cliff_ramp.color_ramp.elements[0].position = 0.62
    cliff_ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    cliff_ramp.color_ramp.elements[1].position = 0.90
    cliff_ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    links.new(sep_nrm.outputs['Z'], cliff_ramp.inputs['Fac'])

    with_cliffs = mix_rgba(nt, cliff_ramp.outputs['Color'], base_col, cliff_col)

    cur = with_cliffs
    if snow_top:
        snow_map = nodes.new('ShaderNodeMapRange')
        snow_map.inputs['From Min'].default_value = 0.82
        snow_map.inputs['From Max'].default_value = 1.65
        snow_map.inputs['To Min'].default_value = 0.0
        snow_map.inputs['To Max'].default_value = 0.86
        links.new(sep_pos.outputs['Z'], snow_map.inputs['Value'])
        cur = mix_rgba(nt, snow_map.outputs['Result'], cur, (0.82, 0.86, 0.92, 1.0))

    if mud_band:
        mud_map = nodes.new('ShaderNodeMapRange')
        mud_map.inputs['From Min'].default_value = 0.02
        mud_map.inputs['From Max'].default_value = -0.14
        mud_map.inputs['To Min'].default_value = 0.0
        mud_map.inputs['To Max'].default_value = 0.85
        links.new(sep_pos.outputs['Z'], mud_map.inputs['Value'])
        cur = mix_rgba(nt, mud_map.outputs['Result'], cur, (0.14, 0.11, 0.08, 1.0))

    if water_band:
        wat_map = nodes.new('ShaderNodeMapRange')
        wat_map.inputs['From Min'].default_value = -0.16
        wat_map.inputs['From Max'].default_value = -0.30
        wat_map.inputs['To Min'].default_value = 0.0
        wat_map.inputs['To Max'].default_value = 0.96
        links.new(sep_pos.outputs['Z'], wat_map.inputs['Value'])
        cur = mix_rgba(nt, wat_map.outputs['Result'], cur, (0.055, 0.145, 0.185, 1.0))

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.45
    links.new(cur, ao.inputs['Color'])
    final_col = mix_rgba(nt, ao.outputs['AO'], (0.03, 0.035, 0.04, 1.0), ao.outputs['Color'])
    links.new(final_col, bsdf.inputs['Base Color'])

    # Roughness (matte terrain, shiny if sunken water)
    if water_band:
        r_map = nodes.new('ShaderNodeMapRange')
        r_map.inputs['From Min'].default_value = -0.15
        r_map.inputs['From Max'].default_value = -0.32
        r_map.inputs['To Min'].default_value = 0.84
        r_map.inputs['To Max'].default_value = 0.18
        links.new(sep_pos.outputs['Z'], r_map.inputs['Value'])
        links.new(r_map.outputs['Result'], bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Roughness'].default_value = 0.86

    # Multi-scale bump
    comb = nodes.new('ShaderNodeMath')
    comb.operation = 'ADD'
    links.new(vor.outputs['Distance'], comb.inputs[0])
    links.new(fine.outputs['Fac'], comb.inputs[1])

    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.36
    bump.inputs['Distance'].default_value = 0.045
    links.new(comb.outputs['Value'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def make_foliage_mat():
    return make_weathered_stone_mat(
        'WoodlandCanopyPBR',
        dark_col=(0.045, 0.095, 0.048, 1.0),
        light_col=(0.135, 0.225, 0.095, 1.0),
        scale=8.5,
        bump_strength=0.45
    )


def add_top_cam():
    scene = bpy.context.scene
    scene.render.resolution_x = BATTLE_W_PX
    scene.render.resolution_y = BATTLE_H_PX
    cam_data = bpy.data.cameras.new('BattleOrthoCam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = SPAN_X
    cam_obj = bpy.data.objects.new('BattleOrthoCam', cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 9.0)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam_obj


def add_scree_boulders(positions, mat):
    bm = bmesh.new()
    for (bx, by, bz, r) in positions:
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        for i, v in enumerate(ret['verts']):
            v.co.x *= 1.15
            v.co.y *= 0.85
            v.co.z *= 0.65
            v.co.x += bx
            v.co.y += by
            v.co.z += bz
    mesh = bpy.data.meshes.new('ScreeBoulders')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new('ScreeBoulders', mesh)
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def bake_frostgate_pass():
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=False, fmt='WEBP', quality=90, contrast_look=True)
    add_nw_terrain_lights()
    add_top_cam()

    def height_fn(x, y):
        # Gorge narrowing cleanly at middle pass (y near 0 clear road, steep north/south crags)
        pinch = 1.65 + 1.35 * np.exp(-(x ** 2) / 14.0)
        dy = np.abs(y)
        ridge_Edge = 1.0 / (1.0 + np.exp(-(dy - (4.85 - pinch)) * 2.4))
        crag = 0.28 * np.sin(x * 1.4 + y * 0.9) * np.cos(x * 0.7 - y * 1.6)
        ruts = -0.045 * np.exp(-((dy - 0.55) ** 2) / 0.14) - 0.045 * np.exp(-((dy + 0.55) ** 2) / 0.14)
        return ridge_Edge * (1.85 + crag) + (1.0 - ridge_Edge) * (0.06 + 0.03 * np.sin(x * 2.1) + ruts)

    ground = create_ground_mesh('FrostgateTerrain', height_fn)
    mat = make_battle_terrain_mat(
        'FrostgateMat',
        low_col=(0.17, 0.17, 0.18, 1.0),
        mid_col=(0.25, 0.24, 0.23, 1.0),
        cliff_col=(0.11, 0.12, 0.14, 1.0),
        snow_top=True
    )
    ground.data.materials.append(mat)

    stone = make_weathered_stone_mat()
    iron = make_forged_iron_mat()
    ember = make_ember_glow_mat()

    boulders = []
    for i in range(44):
        ang = i * 2.399
        bx = -6.8 + (i / 44.0) * 13.6
        by = (1.75 + (i % 4) * 0.48) * (1.0 if i % 2 == 0 else -1.0)
        boulders.append((bx, by, 0.24, 0.12 + (i % 3) * 0.07))
    add_scree_boulders(boulders, stone)

    # Stone signal braziers & ruined guard milestones flanking pass entrance
    bm_st, bm_ir, bm_em = bmesh.new(), bmesh.new(), bmesh.new()
    for bx, by in [(-2.6, 1.55), (2.6, 1.55), (-2.6, -1.55), (2.6, -1.55)]:
        add_box(bm_st, (bx, by, 0.12), (0.48, 0.48, 0.24))
        add_cyl(bm_ir, (bx, by, 0.34), 0.16, 0.22, 0.22, segs=8)
        add_cyl(bm_em, (bx, by, 0.44), 0.12, 0.06, 0.14, segs=8)
    for name, bm, m in [('BeaconsStone', bm_st, stone), ('BeaconsIron', bm_ir, iron), ('BeaconsEmber', bm_em, ember)]:
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new(name, mesh)
        o.data.materials.append(m)
        bpy.context.collection.objects.link(o)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'frostgate-pass.webp')
    bpy.ops.render.render(write_still=True)


def bake_blackfen_bridge():
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=False, fmt='WEBP', quality=90, contrast_look=True)
    add_nw_terrain_lights()
    add_top_cam()

    def height_fn(x, y):
        # Meandering north-south river channel centered around x = 0.25*sin(y*0.6)
        rx = x - 0.28 * np.sin(y * 0.55)
        river = np.exp(-(rx ** 2) / 1.15) * (-0.52)
        causeway = np.exp(-(y ** 2) / 1.65) * 0.22
        north_south_bog = -0.14 * np.exp(-((np.abs(y) - 3.6) ** 2) / 1.8)
        undul = 0.05 * np.sin(x * 0.9) * np.cos(y * 1.1)
        return np.maximum(-0.48, river + causeway + north_south_bog + undul)

    ground = create_ground_mesh('BlackfenTerrain', height_fn)
    mat = make_battle_terrain_mat(
        'BlackfenMat',
        low_col=(0.11, 0.15, 0.10, 1.0),
        mid_col=(0.18, 0.20, 0.13, 1.0),
        cliff_col=(0.14, 0.13, 0.11, 1.0),
        mud_band=True,
        water_band=True
    )
    ground.data.materials.append(mat)

    stone = make_weathered_stone_mat()
    basalt = make_dark_basalt_mat()
    slate = make_slate_roof_mat()
    ember = make_ember_glow_mat()

    bm_st, bm_ba, bm_rf, bm_em = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    # Multi-arch flagstone causeway bridge spanning center river (-1.6..+1.6)
    add_box(bm_ba, (-1.1, 0, 0.04), (0.45, 2.2, 0.36))
    add_box(bm_ba, (1.1, 0, 0.04), (0.45, 2.2, 0.36))
    add_box(bm_st, (0, 0, 0.24), (2.5, 2.05, 0.18))
    add_box(bm_st, (0, -0.94, 0.38), (2.45, 0.16, 0.18))
    add_box(bm_st, (0, 0.94, 0.38), (2.45, 0.16, 0.18))
    for mx in np.linspace(-1.05, 1.05, 7):
        add_box(bm_st, (mx, -0.94, 0.52), (0.18, 0.18, 0.12))
        add_box(bm_st, (mx, 0.94, 0.52), (0.18, 0.18, 0.12))

    # Twin Basalt Watchtowers guarding West bank (canon Card #4/#5 Blackfen)
    for ty in (-1.28, 1.28):
        add_cyl(bm_ba, (-1.15, ty, 0.42), 0.38, 0.34, 0.65, segs=8)
        add_cyl(bm_st, (-1.15, ty, 0.78), 0.41, 0.41, 0.10, segs=8)
        add_cyl(bm_rf, (-1.15, ty, 0.98), 0.36, 0.03, 0.34, segs=8)
        add_box(bm_em, (-0.75, ty * 0.85, 0.58), (0.08, 0.08, 0.08))

    for name, bm, m in [('BridgeStone', bm_st, stone), ('BridgeBasalt', bm_ba, basalt), ('BridgeRoof', bm_rf, slate), ('BridgeEmber', bm_em, ember)]:
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new(name, mesh)
        o.data.materials.append(m)
        bpy.context.collection.objects.link(o)
        if name != 'BridgeEmber':
            apply_bevel(o, width=0.012, segments=2)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'blackfen-bridge.webp')
    bpy.ops.render.render(write_still=True)


def bake_valedorn_field():
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=False, fmt='WEBP', quality=90, contrast_look=True)
    add_nw_terrain_lights()
    add_top_cam()

    def height_fn(x, y):
        road = -0.05 * np.exp(-((y - 0.35 * np.sin(x * 0.45)) ** 2) / 0.55)
        hills = 0.24 * np.sin(x * 0.35 + 0.5) * np.cos(y * 0.45) + 0.12 * np.cos(x * 0.8 - y * 0.6)
        return road + hills

    ground = create_ground_mesh('ValedornTerrain', height_fn)
    mat = make_battle_terrain_mat(
        'ValedornMat',
        low_col=(0.12, 0.17, 0.09, 1.0),
        mid_col=(0.24, 0.22, 0.13, 1.0),
        cliff_col=(0.18, 0.16, 0.12, 1.0)
    )
    ground.data.materials.append(mat)

    stone = make_weathered_stone_mat()
    foliage = make_foliage_mat()
    timber = make_timber_mat()

    # Low stone field walls & woodland copses matching buildBattleTerrain forest tiles (cols 14..17, r 4..7 & c 22..25, r 17..20)
    bm_tr, bm_fo = bmesh.new(), bmesh.new()
    copses = [(-1.8, 2.75), (-2.2, 2.3), (-1.4, 2.45), (1.6, -2.55), (2.1, -2.25), (1.3, -2.15)]
    for cx, cy in copses:
        for k in range(5):
            ang = k * 1.25
            tx = cx + math.cos(ang) * 0.28
            ty = cy + math.sin(ang) * 0.28
            add_cyl(bm_tr, (tx, ty, 0.25), 0.05, 0.035, 0.48, segs=6)
            ret = bmesh.ops.create_icosphere(bm_fo, subdivisions=2, radius=0.34 + (k % 2) * 0.08)
            for v in ret['verts']:
                v.co.z *= 0.72
                v.co.x += tx
                v.co.y += ty
                v.co.z += 0.54
    for name, bm, m in [('CopseTrunks', bm_tr, timber), ('CopseCanopies', bm_fo, foliage)]:
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new(name, mesh)
        o.data.materials.append(m)
        bpy.context.collection.objects.link(o)

    # Scattered field boulders & broken farm wall
    bm_w = bmesh.new()
    for sx in (-4.8, -4.1, -3.4, 3.6, 4.3, 5.0):
        add_box(bm_w, (sx, 1.9 if sx < 0 else -1.9, 0.16), (0.62, 0.14, 0.18), rot_z=0.08)
    mesh = bpy.data.meshes.new('FieldWalls')
    bm_w.to_mesh(mesh)
    bm_w.free()
    wo = bpy.data.objects.new('FieldWalls', mesh)
    wo.data.materials.append(stone)
    bpy.context.collection.objects.link(wo)
    apply_bevel(wo, width=0.015, segments=2)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'valedorn-field.webp')
    bpy.ops.render.render(write_still=True)


def bake_walled_siege():
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=False, fmt='WEBP', quality=90, contrast_look=True)
    add_nw_terrain_lights()
    add_top_cam()

    def height_fn(x, y):
        # Muddy sapper trench west of wall (x around 0.9) + churned siege approach
        trench = -0.22 * np.exp(-((x - 0.85) ** 2) / 0.16) * (np.abs(y) < 3.4)
        crater = -0.09 * np.exp(-((x + 1.8) ** 2 + (y - 1.5) ** 2) / 0.8) - 0.08 * np.exp(-((x + 2.4) ** 2 + (y + 1.6) ** 2) / 0.9)
        slope = 0.04 * np.sin(x * 0.7) * np.cos(y * 0.8)
        return trench + crater + slope

    ground = create_ground_mesh('SiegeTerrain', height_fn)
    mat = make_battle_terrain_mat(
        'SiegeGroundMat',
        low_col=(0.14, 0.15, 0.11, 1.0),
        mid_col=(0.20, 0.17, 0.13, 1.0),
        cliff_col=(0.14, 0.12, 0.10, 1.0),
        mud_band=True
    )
    ground.data.materials.append(mat)

    stone = make_weathered_stone_mat()
    basalt = make_dark_basalt_mat()
    timber = make_timber_mat()

    bm_st, bm_ba, bm_ti = bmesh.new(), bmesh.new(), bmesh.new()
    # Curtain wall aligned with col 24 (x = 960/1600 -> +1.6 BU in Blender [-8..+8])
    wall_x = 1.6
    # Three unbroken wall stretches (world y top +5..+2.2, +1.0..-1.0, -2.2..-5.0) with breaches around +1.6 and -1.6
    for y0, y1 in [(2.25, 5.0), (-1.0, 1.0), (-5.0, -2.25)]:
        cy = (y0 + y1) * 0.5
        hlen = y1 - y0
        add_box(bm_ba, (wall_x, cy, 0.34), (0.66, hlen, 0.68))
        add_box(bm_st, (wall_x, cy, 0.72), (0.58, hlen, 0.14))
        for my in np.linspace(y0 + 0.18, y1 - 0.18, max(3, int(hlen / 0.35))):
            add_box(bm_st, (wall_x - 0.24, my, 0.86), (0.14, 0.18, 0.14))
            add_box(bm_st, (wall_x + 0.24, my, 0.86), (0.14, 0.18, 0.14))

    # Bastion flank towers along wall
    for ty in (4.3, 0.0, -4.3):
        add_cyl(bm_ba, (wall_x, ty, 0.48), 0.52, 0.48, 0.96, segs=8)
        add_cyl(bm_st, (wall_x, ty, 1.02), 0.54, 0.54, 0.12, segs=8)

    # Siege timber fascines / gabions & sapper trench props at x = 0.85
    for py in np.linspace(-3.0, 3.0, 12):
        add_cyl(bm_ti, (0.52, py, 0.14), 0.09, 0.09, 0.28, segs=8)

    for name, bm, m in [('SiegeStone', bm_st, stone), ('SiegeBasalt', bm_ba, basalt), ('SiegeTimber', bm_ti, timber)]:
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new(name, mesh)
        o.data.materials.append(m)
        bpy.context.collection.objects.link(o)
        apply_bevel(o, width=0.012, segments=2)

    # Rubble masonry debris in the two breaches (y = +1.6 and y = -1.6)
    rubble = []
    for by in (1.6, -1.6):
        for k in range(18):
            rubble.append((wall_x + ((k % 5) - 2) * 0.22, by + ((k % 4) - 1.5) * 0.26, 0.14, 0.11 + (k % 3) * 0.05))
    add_scree_boulders(rubble, stone)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'walled-siege.webp')
    bpy.ops.render.render(write_still=True)


def stitch_battle_preview():
    files = ['frostgate-pass.webp', 'blackfen-bridge.webp', 'valedorn-field.webp', 'walled-siege.webp']
    cw, ch = 800, 500
    sheet = np.zeros((ch * 2, cw * 2, 4), dtype=np.float32)
    for idx, fname in enumerate(files):
        p = os.path.join(OUT_DIR, fname)
        if not os.path.exists(p):
            continue
        img = bpy.data.images.load(p, check_existing=False)
        arr = np.array(img.pixels[:], dtype=np.float32).reshape((BATTLE_H_PX, BATTLE_W_PX, 4))
        ds = arr.reshape(ch, 2, cw, 2, 4).mean(axis=(1, 3))
        row_top = idx // 2
        col = idx % 2
        y0 = (1 - row_top) * ch
        x0 = col * cw
        sheet[y0:y0 + ch, x0:x0 + cw, :] = ds
        bpy.data.images.remove(img)

    out = bpy.data.images.new('BattlePreview', width=cw * 2, height=ch * 2, alpha=True)
    out.pixels.foreach_set(sheet.ravel())
    out.filepath_raw = os.path.join(SCRATCH_DIR, 'preview_battlefields.png')
    out.file_format = 'PNG'
    out.save()
    bpy.data.images.remove(out)


def main():
    t0 = time.time()
    bake_frostgate_pass()
    bake_blackfen_bridge()
    bake_valedorn_field()
    bake_walled_siege()
    stitch_battle_preview()
    print(f'Baked all 4 Pure-2D 1600x1000 Blender PBR battlefields in {time.time() - t0:.1f}s.')


if __name__ == '__main__':
    main()

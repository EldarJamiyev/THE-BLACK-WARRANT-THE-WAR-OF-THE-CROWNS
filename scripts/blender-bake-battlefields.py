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
    _find_pbr_map,
    make_weathered_stone_mat,
    make_dark_basalt_mat,
    make_slate_roof_mat,
    make_timber_mat,
    make_ember_glow_mat,
    make_forged_iron_mat,
    make_forged_gold_mat,
    make_banner_cloth_mat,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
SCRATCH_DIR = os.environ.get('BW_SCRATCH_DIR', r'C:\Users\eldar\.gemini\antigravity\brain\96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3\scratch')
OUT_DIR = os.path.join(ROOT_DIR, 'assets', 'battlefields')
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)

BATTLE_W_PX, BATTLE_H_PX = 2048, 1280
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


def _sample_role_triplanar(nt, mapping_vec, role, tint_col=None, tint_mix=0.35, fallback_a=(0.14, 0.16, 0.11, 1.0), fallback_b=(0.22, 0.21, 0.14, 1.0)):
    """Load CC0 Poly Haven albedo + roughness + normal maps from pbr_cache if available, else procedural."""
    nodes = nt.nodes
    links = nt.links
    diff_path = _find_pbr_map(role, 'diff')
    if not diff_path:
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 7.5
        noise.inputs['Detail'].default_value = 10.0
        links.new(mapping_vec, noise.inputs['Vector'])
        col = mix_rgba(nt, noise.outputs['Fac'], fallback_a, fallback_b)
        return col, None, None

    td = nodes.new('ShaderNodeTexImage')
    td.image = bpy.data.images.load(diff_path, check_existing=True)
    td.image.colorspace_settings.name = 'sRGB'
    td.projection = 'BOX'
    td.projection_blend = 0.30
    td.extension = 'REPEAT'
    links.new(mapping_vec, td.inputs['Vector'])
    col = td.outputs['Color']
    if tint_col is not None:
        col = mix_rgba(nt, tint_mix, col, tint_col, blend_type='MULTIPLY')

    nor_path = _find_pbr_map(role, 'nor_gl')
    rough_path = _find_pbr_map(role, 'rough')
    tr_out = None
    if rough_path:
        tr = nodes.new('ShaderNodeTexImage')
        tr.image = bpy.data.images.load(rough_path, check_existing=True)
        tr.image.colorspace_settings.name = 'Non-Color'
        tr.projection = 'BOX'
        tr.projection_blend = 0.30
        links.new(mapping_vec, tr.inputs['Vector'])
        tr_out = tr.outputs['Color']
    tn_out = None
    if nor_path:
        tn = nodes.new('ShaderNodeTexImage')
        tn.image = bpy.data.images.load(nor_path, check_existing=True)
        tn.image.colorspace_settings.name = 'Non-Color'
        tn.projection = 'BOX'
        tn.projection_blend = 0.30
        links.new(mapping_vec, tn.inputs['Vector'])
        tn_out = tn.outputs['Color']
    return col, tr_out, tn_out


def make_battle_terrain_mat(
    name, low_col, mid_col, cliff_col,
    snow_top=False, mud_band=False, water_band=False,
    ground_role='meadow_grass', cliff_role='cliff_rock', mud_role='marsh_mud', tex_scale=0.65
):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.30
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tc = nodes.new('ShaderNodeTexCoord')
    mp = nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (tex_scale, tex_scale, tex_scale)
    links.new(tc.outputs['Object'], mp.inputs['Vector'])

    geom = nodes.new('ShaderNodeNewGeometry')
    sep_pos = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geom.outputs['Position'], sep_pos.inputs['Vector'])
    sep_nrm = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geom.outputs['Normal'], sep_nrm.inputs['Vector'])

    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1.65
    noise.inputs['Detail'].default_value = 11.0
    noise.inputs['Roughness'].default_value = 0.68
    links.new(tc.outputs['Object'], noise.inputs['Vector'])

    fine = nodes.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 18.0
    fine.inputs['Detail'].default_value = 10.0
    links.new(tc.outputs['Object'], fine.inputs['Vector'])

    # Sample CC0 ground albedo/normal/rough + CC0 cliff rock albedo/normal
    g_col, g_rough, g_nor = _sample_role_triplanar(
        nt, mp.outputs['Vector'], ground_role, tint_col=mid_col, tint_mix=0.22,
        fallback_a=low_col, fallback_b=mid_col
    )
    c_col, _, c_nor = _sample_role_triplanar(
        nt, mp.outputs['Vector'], cliff_role, tint_col=cliff_col, tint_mix=0.28,
        fallback_a=cliff_col, fallback_b=(cliff_col[0] * 1.25, cliff_col[1] * 1.25, cliff_col[2] * 1.25, 1.0)
    )

    macro_tint = mix_rgba(nt, noise.outputs['Fac'], (0.86, 0.85, 0.82, 1.0), (1.06, 1.04, 1.00, 1.0))
    base_col = mix_rgba(nt, 1.0, g_col, macro_tint, blend_type='MULTIPLY')

    # Steep cliff exposure via Normal.Z
    cliff_ramp = nodes.new('ShaderNodeValToRGB')
    cliff_ramp.color_ramp.elements[0].position = 0.64
    cliff_ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    cliff_ramp.color_ramp.elements[1].position = 0.90
    cliff_ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    links.new(sep_nrm.outputs['Z'], cliff_ramp.inputs['Fac'])

    cur = mix_rgba(nt, cliff_ramp.outputs['Color'], base_col, c_col)

    if snow_top:
        s_col, _, _ = _sample_role_triplanar(
            nt, mp.outputs['Vector'], 'snow_crust', tint_col=(0.90, 0.94, 0.99, 1.0), tint_mix=0.18,
            fallback_a=(0.76, 0.82, 0.88, 1.0), fallback_b=(0.92, 0.95, 0.98, 1.0)
        )
        snow_map = nodes.new('ShaderNodeMapRange')
        snow_map.inputs['From Min'].default_value = 0.72
        snow_map.inputs['From Max'].default_value = 1.55
        snow_map.inputs['To Min'].default_value = 0.0
        snow_map.inputs['To Max'].default_value = 0.88
        links.new(sep_pos.outputs['Z'], snow_map.inputs['Value'])
        cur = mix_rgba(nt, snow_map.outputs['Result'], cur, s_col)

    if mud_band:
        m_col, _, _ = _sample_role_triplanar(
            nt, mp.outputs['Vector'], mud_role, tint_col=(0.48, 0.44, 0.38, 1.0), tint_mix=0.22,
            fallback_a=(0.14, 0.11, 0.08, 1.0), fallback_b=(0.20, 0.16, 0.11, 1.0)
        )
        mud_map = nodes.new('ShaderNodeMapRange')
        mud_map.inputs['From Min'].default_value = 0.04
        mud_map.inputs['From Max'].default_value = -0.14
        mud_map.inputs['To Min'].default_value = 0.0
        mud_map.inputs['To Max'].default_value = 0.88
        links.new(sep_pos.outputs['Z'], mud_map.inputs['Value'])
        cur = mix_rgba(nt, mud_map.outputs['Result'], cur, m_col)

    if water_band:
        wat_map = nodes.new('ShaderNodeMapRange')
        wat_map.inputs['From Min'].default_value = -0.15
        wat_map.inputs['From Max'].default_value = -0.30
        wat_map.inputs['To Min'].default_value = 0.0
        wat_map.inputs['To Max'].default_value = 0.97
        links.new(sep_pos.outputs['Z'], wat_map.inputs['Value'])
        ripple_col = mix_rgba(nt, fine.outputs['Fac'], (0.045, 0.125, 0.165, 1.0), (0.075, 0.195, 0.235, 1.0))
        cur = mix_rgba(nt, wat_map.outputs['Result'], cur, ripple_col)

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.55
    links.new(cur, ao.inputs['Color'])
    final_col = mix_rgba(nt, ao.outputs['AO'], (0.025, 0.028, 0.032, 1.0), ao.outputs['Color'])
    links.new(final_col, bsdf.inputs['Base Color'])

    # Roughness: wet specular reflection on river water, PBR roughness on dry ground
    if water_band:
        r_map = nodes.new('ShaderNodeMapRange')
        r_map.inputs['From Min'].default_value = -0.14
        r_map.inputs['From Max'].default_value = -0.30
        r_map.inputs['To Min'].default_value = 0.84
        r_map.inputs['To Max'].default_value = 0.08
        links.new(sep_pos.outputs['Z'], r_map.inputs['Value'])
        links.new(r_map.outputs['Result'], bsdf.inputs['Roughness'])
    elif g_rough is not None:
        r_map = nodes.new('ShaderNodeMapRange')
        r_map.inputs['To Min'].default_value = 0.62
        r_map.inputs['To Max'].default_value = 0.92
        links.new(g_rough, r_map.inputs['Value'])
        links.new(r_map.outputs['Result'], bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Roughness'].default_value = 0.84

    # Normal chain: CC0 ground/cliff normal map -> wave/micro bump
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.24
    bump.inputs['Distance'].default_value = 0.035
    links.new(fine.outputs['Fac'], bump.inputs['Height'])
    if g_nor is not None:
        nor_col = mix_rgba(nt, cliff_ramp.outputs['Color'], g_nor, c_nor if c_nor is not None else g_nor)
        nmap = nodes.new('ShaderNodeNormalMap')
        nmap.inputs['Strength'].default_value = 0.65
        links.new(nor_col, nmap.inputs['Color'])
        links.new(nmap.outputs['Normal'], bump.inputs['Normal'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def make_foliage_mat():
    mat = make_weathered_stone_mat(
        'WoodlandCanopyPBR',
        dark_col=(0.045, 0.105, 0.045, 1.0),
        light_col=(0.155, 0.255, 0.095, 1.0),
        scale=10.5,
        bump_strength=0.48
    )
    return mat


def add_jagged_boulders(positions, mat):
    bm = bmesh.new()
    for idx, (bx, by, bz, r) in enumerate(positions):
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
        for v in ret['verts']:
            # Deterministic crag facets so boulders read as fractured alpine granite rather than spheres
            warp = 1.0 + 0.26 * math.sin(v.co.x * 9.0 + idx) * math.cos(v.co.y * 8.0 - idx * 0.7)
            v.co.x *= 1.18 * warp
            v.co.y *= 0.86 * warp
            v.co.z *= 0.68 * warp
            v.co.x += bx
            v.co.y += by
            v.co.z += bz
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new('ScreeBoulders')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new('ScreeBoulders', mesh)
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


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
    return add_jagged_boulders(positions, mat)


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
        low_col=(0.30, 0.30, 0.31, 1.0),
        mid_col=(0.42, 0.40, 0.38, 1.0),
        cliff_col=(0.24, 0.25, 0.28, 1.0),
        snow_top=True,
        ground_role='cobblestone',
        cliff_role='cliff_rock',
        tex_scale=0.68
    )
    ground.data.materials.append(mat)

    stone = make_weathered_stone_mat()
    iron = make_forged_iron_mat()
    timber = make_timber_mat()
    ember = make_ember_glow_mat()

    boulders = []
    for i in range(56):
        bx = -7.0 + (i / 56.0) * 14.0
        by = (1.68 + (i % 5) * 0.44) * (1.0 if i % 2 == 0 else -1.0)
        boulders.append((bx, by, 0.24, 0.14 + (i % 4) * 0.06))
    add_scree_boulders(boulders, stone)

    # Stone signal braziers, milestone cairns & timber cheval-de-frise spikes flanking pass
    bm_st, bm_ir, bm_ti, bm_em = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    for bx, by in [(-2.6, 1.55), (2.6, 1.55), (-2.6, -1.55), (2.6, -1.55)]:
        add_box(bm_st, (bx, by, 0.12), (0.52, 0.52, 0.24))
        add_cyl(bm_ir, (bx, by, 0.34), 0.17, 0.23, 0.24, segs=8)
        add_cyl(bm_em, (bx, by, 0.44), 0.12, 0.06, 0.14, segs=8)
    for tx in (-4.4, 4.4):
        for sy in (-1.52, 1.52):
            add_box(bm_ti, (tx, sy, 0.14), (0.92, 0.10, 0.10))
            for k in (-0.32, 0.0, 0.32):
                add_cyl(bm_ti, (tx + k, sy, 0.22), 0.04, 0.03, 0.42, segs=6)
    for name, bm, m in [('BeaconsStone', bm_st, stone), ('BeaconsIron', bm_ir, iron), ('PassSpikes', bm_ti, timber), ('BeaconsEmber', bm_em, ember)]:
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
        low_col=(0.38, 0.46, 0.32, 1.0),
        mid_col=(0.48, 0.50, 0.36, 1.0),
        cliff_col=(0.34, 0.30, 0.24, 1.0),
        mud_band=True,
        water_band=True,
        ground_role='meadow_grass',
        cliff_role='marsh_mud',
        mud_role='marsh_mud',
        tex_scale=0.62
    )
    ground.data.materials.append(mat)

    stone = make_weathered_stone_mat()
    basalt = make_dark_basalt_mat()
    slate = make_slate_roof_mat()
    ember = make_ember_glow_mat()
    foliage = make_foliage_mat()

    bm_st, bm_ba, bm_rf, bm_em, bm_rd = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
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
        add_cyl(bm_ba, (-1.15, ty, 0.42), 0.38, 0.34, 0.65, segs=10)
        add_cyl(bm_st, (-1.15, ty, 0.78), 0.41, 0.41, 0.10, segs=10)
        add_cyl(bm_rf, (-1.15, ty, 0.98), 0.36, 0.03, 0.34, segs=10)
        add_box(bm_em, (-0.75, ty * 0.85, 0.58), (0.08, 0.08, 0.08))

    # Wetland reeds & bog tussocks along banks
    for k in range(28):
        ry = -4.5 + (k / 27.0) * 9.0
        if abs(ry) < 1.5:
            continue
        side = -1.25 if k % 2 == 0 else 1.25
        rx = side + 0.28 * math.sin(ry * 0.55) + 0.22 * math.cos(k * 1.7)
        for s in range(3):
            add_cyl(bm_rd, (rx + s * 0.08, ry + (s - 1) * 0.07, 0.18), 0.035, 0.025, 0.34, segs=5)

    for name, bm, m in [('BridgeStone', bm_st, stone), ('BridgeBasalt', bm_ba, basalt), ('BridgeRoof', bm_rf, slate), ('BridgeEmber', bm_em, ember), ('FenReeds', bm_rd, foliage)]:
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
        low_col=(0.44, 0.52, 0.34, 1.0),
        mid_col=(0.56, 0.50, 0.36, 1.0),
        cliff_col=(0.38, 0.34, 0.28, 1.0),
        ground_role='meadow_grass',
        cliff_role='cliff_rock',
        tex_scale=0.60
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
        low_col=(0.40, 0.38, 0.32, 1.0),
        mid_col=(0.48, 0.42, 0.34, 1.0),
        cliff_col=(0.30, 0.27, 0.23, 1.0),
        mud_band=True,
        ground_role='forest_floor',
        cliff_role='cliff_rock',
        mud_role='marsh_mud',
        tex_scale=0.62
    )
    ground.data.materials.append(mat)

    stone = make_weathered_stone_mat()
    basalt = make_dark_basalt_mat()
    timber = make_timber_mat()
    obsidian_cloth = make_weathered_stone_mat(
        'BlackBannerPavilionCloth',
        dark_col=(0.022, 0.025, 0.032, 1.0),
        light_col=(0.055, 0.062, 0.075, 1.0),
        scale=12.0,
        bump_strength=0.22
    )
    iron = make_forged_iron_mat()
    gold = make_forged_gold_mat()
    ember = make_ember_glow_mat()

    bm_st, bm_ba, bm_ti, bm_pv, bm_ir, bm_gd, bm_em = (
        bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    )
    # Curtain wall aligned with col 24 (x = 960/1600 -> +1.6 BU in Blender [-8..+8])
    wall_x = 1.6
    # Three unbroken wall stretches (world y top +5..+2.2, +1.0..-1.0, -2.2..-5.0) with multi-stone breaches around +1.6 and -1.6
    for y0, y1 in [(2.25, 5.0), (-1.0, 1.0), (-5.0, -2.25)]:
        cy = (y0 + y1) * 0.5
        hlen = y1 - y0
        add_box(bm_ba, (wall_x, cy, 0.34), (0.66, hlen, 0.68))
        add_box(bm_st, (wall_x, cy, 0.72), (0.58, hlen, 0.14))
        for my in np.linspace(y0 + 0.18, y1 - 0.18, max(3, int(hlen / 0.35))):
            add_box(bm_st, (wall_x - 0.24, my, 0.86), (0.14, 0.18, 0.14))
            add_box(bm_st, (wall_x + 0.24, my, 0.86), (0.14, 0.18, 0.14))

    # Bastion flank towers along wall with iron-ringed corner braziers
    for ty in (4.3, 0.0, -4.3):
        add_cyl(bm_ba, (wall_x, ty, 0.48), 0.52, 0.48, 0.96, segs=12)
        add_cyl(bm_st, (wall_x, ty, 1.02), 0.54, 0.54, 0.12, segs=12)
        add_cyl(bm_ir, (wall_x - 0.30, ty, 1.14), 0.10, 0.14, 0.16, segs=8)
        add_cyl(bm_em, (wall_x - 0.30, ty, 1.24), 0.08, 0.04, 0.10, segs=8)

    # Sapper gabion wickerwork trench parapets (x = 0.52) & angled timber siege mantlets (x = -0.35)
    for py in np.linspace(-3.2, 3.2, 18):
        add_cyl(bm_ti, (0.52, py, 0.16), 0.10, 0.10, 0.32, segs=10)
        add_cyl(bm_st, (0.52, py, 0.28), 0.07, 0.07, 0.08, segs=8)
    for py in (-2.4, -1.2, 0.0, 1.2, 2.4):
        # Heavy oak siege mantlet shield & rear A-frame braces
        add_box(bm_ti, (-0.35, py, 0.28), (0.12, 0.86, 0.54), rot_z=0.05 if py >= 0 else -0.05)
        add_box(bm_ir, (-0.28, py, 0.28), (0.04, 0.84, 0.08), rot_z=0.05 if py >= 0 else -0.05)
        add_box(bm_ti, (-0.56, py - 0.26, 0.16), (0.38, 0.08, 0.08))
        add_box(bm_ti, (-0.56, py + 0.26, 0.16), (0.38, 0.08, 0.08))

    # Obsidian-and-Gold Black Banner Command Pavilions (rectangular pitched-ridge war tents, zero pink cones!)
    for px, py, pw, pl in [(-6.15, -3.25, 1.18, 1.56), (-6.15, 3.25, 1.05, 1.38), (-5.35, 0.0, 0.92, 1.22)]:
        # Main obsidian canvas walls + pitched roof ridge
        add_box(bm_pv, (px, py, 0.22), (pw, pl, 0.42))
        add_box(bm_pv, (px, py, 0.48), (pw * 0.72, pl * 0.96, 0.20))
        add_box(bm_pv, (px, py, 0.62), (pw * 0.36, pl * 0.92, 0.14))
        # Burnished gold ridge bar & twin mast finials
        add_box(bm_gd, (px, py, 0.72), (0.09, pl * 0.98, 0.06))
        for fy in (-pl * 0.44, pl * 0.44):
            add_cyl(bm_gd, (px, py + fy, 0.86), 0.035, 0.025, 0.28, segs=8)
        # Corner timber guy-stakes & iron watch braziers
        for sx in (-pw * 0.62, pw * 0.62):
            for sy in (-pl * 0.56, pl * 0.56):
                add_cyl(bm_ti, (px + sx, py + sy, 0.12), 0.035, 0.025, 0.24, segs=6)
        add_cyl(bm_ir, (px + pw * 0.78, py, 0.14), 0.12, 0.16, 0.22, segs=8)
        add_cyl(bm_em, (px + pw * 0.78, py, 0.26), 0.09, 0.05, 0.12, segs=8)

    for name, bm, m in [
        ('SiegeStone', bm_st, stone), ('SiegeBasalt', bm_ba, basalt),
        ('SiegeTimber', bm_ti, timber), ('SiegePavilions', bm_pv, obsidian_cloth),
        ('SiegeIron', bm_ir, iron), ('SiegeFinials', bm_gd, gold), ('SiegeFires', bm_em, ember),
    ]:
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        o = bpy.data.objects.new(name, mesh)
        o.data.materials.append(m)
        bpy.context.collection.objects.link(o)
        if 'Fires' not in name:
            apply_bevel(o, width=0.009, segments=2)

    # Multi-stone shattered masonry breaches (y = +1.6 and y = -1.6) with fractured merlons & rubble apron
    rubble = []
    for by in (1.6, -1.6):
        for k in range(28):
            rubble.append((wall_x + ((k % 7) - 3) * 0.20, by + ((k % 5) - 2) * 0.24, 0.14 + (k % 2) * 0.05, 0.10 + (k % 4) * 0.045))
    add_scree_boulders(rubble, stone)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'walled-siege.webp')
    bpy.ops.render.render(write_still=True)


def stitch_battle_preview():
    files = ['frostgate-pass.webp', 'blackfen-bridge.webp', 'valedorn-field.webp', 'walled-siege.webp']
    cw, ch = BATTLE_W_PX // 2, BATTLE_H_PX // 2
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
    out.filepath_raw = os.path.join(SCRATCH_DIR, 'preview_battlefields_v5_2k.png')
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
    print(f'Baked all 4 Pure-2D {BATTLE_W_PX}x{BATTLE_H_PX} Blender PBR battlefields in {time.time() - t0:.1f}s.')


if __name__ == '__main__':
    main()

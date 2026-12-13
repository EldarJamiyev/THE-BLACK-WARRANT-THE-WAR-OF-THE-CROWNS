"""
Phase 3.3 Offline Blender 5.3 Cycles (AgX) Baker for 3 New Canonical Tactical Battlefields:
  - greybridge-crossing.webp (2048x1280)
  - widows-notch-defile.webp (2048x1280)
  - frostwall-breach.webp    (2048x1280)
Plus exports assets/battlefields/manifest.json with 40x25 elevation/cover/passability metadata
and stitches preview_battlefields_phase33.png for mandatory visual inspection.
"""

import os
import sys
import math
import time
import json
import tempfile
import numpy as np
import bpy
import bmesh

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
    make_timber_mat,
    make_ember_glow_mat,
    make_forged_iron_mat,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
SCRATCH_DIR = os.environ.get('BW_SCRATCH_DIR', os.path.join(tempfile.gettempdir(), 'bw-blender-scratch'))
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


def add_cyl(bm, loc, r_bot, r_top, depth, segs=10):
    ret = bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r_bot,
        radius2=max(0.028, r_top),
        depth=depth,
    )
    for v in ret['verts']:
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def setup_battle_scene(samples=28):
    clear_scene()
    setup_agx_studio(samples=samples, use_transparent=False, fmt='WEBP', quality=86, contrast_look=True)
    scene = bpy.context.scene
    scene.render.resolution_x = BATTLE_W_PX
    scene.render.resolution_y = BATTLE_H_PX
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = 'RGB'

    add_nw_terrain_lights()
    world = scene.world
    if world and world.node_tree:
        bg = world.node_tree.nodes.get('Background')
        if bg:
            bg.inputs['Color'].default_value = (0.04, 0.05, 0.065, 1.0)
            bg.inputs['Strength'].default_value = 0.25

    cam_data = bpy.data.cameras.new('BattleCam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = SPAN_X
    cam_obj = bpy.data.objects.new('BattleCam', cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 18.0)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam_obj


def make_terrain_mat(name, c_low, c_mid, c_high, rough=0.86):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = rough
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    geom = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geom.outputs['Position'], sep.inputs['Vector'])

    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 6.5
    noise.inputs['Detail'].default_value = 8.0
    noise.inputs['Roughness'].default_value = 0.65
    nt.links.new(geom.outputs['Position'], noise.inputs['Vector'])

    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.15
    mr.inputs['From Max'].default_value = 1.4
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])

    m1 = mix_rgba(nt, mr.outputs['Result'], c_low, c_mid)
    m2 = mix_rgba(nt, noise.outputs['Fac'], m1, c_high)
    nt.links.new(m2, bsdf.inputs['Base Color'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    bump.inputs['Distance'].default_value = 0.08
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def make_water_mat(name='ColdRiverWater'):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Base Color'].default_value = (0.045, 0.085, 0.11, 1.0)
    bsdf.inputs['Roughness'].default_value = 0.18
    bsdf.inputs['Specular IOR Level'].default_value = 0.65
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    geom = nt.nodes.new('ShaderNodeNewGeometry')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 14.0
    noise.inputs['Detail'].default_value = 5.0
    nt.links.new(geom.outputs['Position'], noise.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.14
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def create_height_grid(name, fn_z, mat, nx=120, ny=75):
    bm = bmesh.new()
    verts = []
    for iy in range(ny + 1):
        y = -SPAN_Y * 0.5 + (iy / ny) * SPAN_Y
        row = []
        for ix in range(nx + 1):
            x = -SPAN_X * 0.5 + (ix / nx) * SPAN_X
            z = fn_z(x, y)
            row.append(bm.verts.new((x, y, z)))
        verts.append(row)
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((verts[iy][ix], verts[iy][ix + 1], verts[iy + 1][ix + 1], verts[iy + 1][ix]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def link_bm(name, bm, mat, bevel=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    if bevel:
        apply_bevel(obj, width=0.0065, segments=2)
    return obj


def bake_greybridge_crossing():
    setup_battle_scene(samples=28)
    stone = make_weathered_stone_mat('GB_Stone')
    basalt = make_dark_basalt_mat()
    timber = make_timber_mat()
    iron = make_forged_iron_mat()
    ember = make_ember_glow_mat()
    ground_mat = make_terrain_mat('GB_Ground', (0.14, 0.15, 0.13, 1.0), (0.24, 0.23, 0.19, 1.0), (0.48, 0.50, 0.52, 1.0), rough=0.88)

    def fn_z(x, y):
        river_c = math.sin(y * 0.35) * 0.6
        d = abs(x - river_c)
        bank = min(1.0, max(0.0, (d - 1.35) / 1.4))
        ridge = 0.25 * math.sin(x * 0.5) * math.cos(y * 0.45) + 0.18 * (abs(y) / 5.0)
        return -0.55 * (1.0 - bank) + (0.28 + ridge) * bank

    create_height_grid('GreybridgeTerrain', fn_z, ground_mat)

    # Cold glacial river plane
    bm_w = bmesh.new()
    add_box(bm_w, (0.0, 0.0, -0.18), (SPAN_X, SPAN_Y, 0.04))
    link_bm('GreybridgeWater', bm_w, make_water_mat(), bevel=False)

    # Stone arch bridge across y = 0 + oak repair scaffolding & twin guard piers
    bm_st, bm_ba, bm_ti, bm_ir, bm_em = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    add_box(bm_st, (0.0, 0.0, 0.38), (4.8, 1.75, 0.24))
    for sy in (-0.86, 0.86):
        add_box(bm_ba, (0.0, sy, 0.58), (4.85, 0.16, 0.28))
    for px in (-2.55, 2.55):
        for py in (-1.05, 1.05):
            add_cyl(bm_ba, (px, py, 0.52), 0.34, 0.30, 1.04, segs=10)
            add_cyl(bm_ir, (px, py, 1.08), 0.09, 0.12, 0.14, segs=8)
            add_cyl(bm_em, (px, py, 1.18), 0.07, 0.035, 0.09, segs=8)
    # Repair scaffolding & stacked oak beams on north side of span (honoring Greybridge repair canon)
    for sx in (-1.2, -0.4, 0.4, 1.2):
        add_box(bm_ti, (sx, 1.22, 0.32), (0.14, 0.58, 0.56))
    add_box(bm_ti, (0.0, 1.38, 0.52), (3.1, 0.34, 0.10))
    for k in range(5):
        add_box(bm_ti, (-3.6, 1.85 + k * 0.22, 0.34), (1.35, 0.14, 0.14), rot_z=0.06)

    link_bm('GBBridgeStone', bm_st, stone)
    link_bm('GBBridgeBasalt', bm_ba, basalt)
    link_bm('GBScaffolding', bm_ti, timber)
    link_bm('GBIron', bm_ir, iron)
    link_bm('GBBraziers', bm_em, ember, bevel=False)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'greybridge-crossing.webp')
    bpy.ops.render.render(write_still=True)


def bake_widows_notch_defile():
    setup_battle_scene(samples=28)
    basalt = make_dark_basalt_mat()
    stone = make_weathered_stone_mat('WN_Stone')
    timber = make_timber_mat()
    iron = make_forged_iron_mat()
    ember = make_ember_glow_mat()
    slate_mat = make_terrain_mat('WN_Slate', (0.09, 0.10, 0.12, 1.0), (0.16, 0.17, 0.20, 1.0), (0.42, 0.45, 0.50, 1.0), rough=0.9)

    def fn_z(x, y):
        choke_w = 1.65 + 0.16 * abs(x)
        wall = max(0.0, (abs(y) - choke_w) / 2.2)
        cliff = (wall ** 1.45) * 2.2
        scree = 0.12 * math.sin(x * 1.4 + y * 0.9) * math.cos(y * 1.7)
        return 0.15 + cliff + scree

    create_height_grid('WidowsNotchTerrain', fn_z, slate_mat)

    bm_ba, bm_st, bm_ti, bm_ir, bm_em = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    # Condemned Sealfort masonry barrier & scarred gate piers across x = 1.6
    for sy in (-2.5, 2.5):
        add_box(bm_ba, (1.6, sy, 0.65), (0.95, 1.9, 1.3))
    add_box(bm_st, (1.6, 0.0, 0.22), (0.65, 2.6, 0.22))
    # Condemned road iron barricade posts & signal braziers
    for sy in (-1.0, -0.35, 0.35, 1.0):
        add_cyl(bm_ir, (0.9, sy, 0.42), 0.07, 0.05, 0.72, segs=8)
    add_box(bm_ti, (0.9, 0.0, 0.55), (0.12, 2.35, 0.14))
    for sy in (-1.55, 1.55):
        add_cyl(bm_ir, (1.15, sy, 0.65), 0.10, 0.14, 0.22, segs=8)
        add_cyl(bm_em, (1.15, sy, 0.80), 0.08, 0.04, 0.10, segs=8)
    # Jagged scree boulders along flanks
    for i in range(34):
        bx = -5.5 + (i % 11) * 1.1
        by = (2.25 + (i % 3) * 0.55) * (1 if i % 2 == 0 else -1)
        add_box(bm_ba, (bx, by, 0.55), (0.45 + (i % 3) * 0.14, 0.38, 0.42), rot_z=i * 0.5)

    link_bm('WNBasalt', bm_ba, basalt)
    link_bm('WNStone', bm_st, stone)
    link_bm('WNBarricade', bm_ti, timber)
    link_bm('WNIron', bm_ir, iron)
    link_bm('WNFires', bm_em, ember, bevel=False)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'widows-notch-defile.webp')
    bpy.ops.render.render(write_still=True)


def bake_frostwall_breach():
    setup_battle_scene(samples=28)
    stone = make_weathered_stone_mat('FW_Stone')
    basalt = make_dark_basalt_mat()
    timber = make_timber_mat()
    iron = make_forged_iron_mat()
    ember = make_ember_glow_mat()
    snow_mat = make_terrain_mat('FW_Snow', (0.38, 0.42, 0.48, 1.0), (0.64, 0.68, 0.74, 1.0), (0.82, 0.85, 0.90, 1.0), rough=0.82)

    def fn_z(x, y):
        # Escarpment rising toward East (+x) with a carved saddle breach at y in [-1.5, 1.5]
        step = 1.0 / (1.0 + math.exp(-(x - 1.2) * 1.15))
        saddle = 1.0 - 0.68 * math.exp(-(y * y) / 2.8)
        drift = 0.16 * math.sin(x * 0.8 + y * 0.6)
        return 0.15 + step * saddle * 1.55 + drift

    create_height_grid('FrostwallTerrain', fn_z, snow_mat)

    bm_ba, bm_st, bm_ti, bm_ir, bm_em = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()
    # Timber palisade & stone watch bastion crowning the eastern escarpment ridge
    for py in (-3.8, -2.9, -2.0, 2.0, 2.9, 3.8):
        add_box(bm_ti, (1.55, py, 0.92), (0.28, 0.82, 0.74))
    for ty in (-2.2, 2.2):
        add_cyl(bm_ba, (2.25, ty, 1.15), 0.48, 0.44, 1.05, segs=10)
        add_cyl(bm_st, (2.25, ty, 1.70), 0.50, 0.50, 0.12, segs=10)
        add_cyl(bm_ir, (1.92, ty, 1.82), 0.09, 0.13, 0.16, segs=8)
        add_cyl(bm_em, (1.92, ty, 1.94), 0.08, 0.04, 0.10, segs=8)
    # Cheval-de-frise stakes in the central snow breach
    for by in (-1.1, -0.55, 0.0, 0.55, 1.1):
        add_box(bm_ti, (0.95, by, 0.44), (0.36, 0.10, 0.28), rot_z=0.35)

    link_bm('FWBasalt', bm_ba, basalt)
    link_bm('FWStone', bm_st, stone)
    link_bm('FWPalisade', bm_ti, timber)
    link_bm('FWIron', bm_ir, iron)
    link_bm('FWFires', bm_em, ember, bevel=False)

    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, 'frostwall-breach.webp')
    bpy.ops.render.render(write_still=True)


def stitch_preview_3new():
    files = ['greybridge-crossing.webp', 'widows-notch-defile.webp', 'frostwall-breach.webp']
    cw, ch = BATTLE_W_PX // 2, BATTLE_H_PX // 2
    sheet = np.zeros((ch, cw * 3, 4), dtype=np.float32)
    for idx, fname in enumerate(files):
        p = os.path.join(OUT_DIR, fname)
        if not os.path.exists(p):
            continue
        img = bpy.data.images.load(p, check_existing=False)
        arr = np.array(img.pixels[:], dtype=np.float32).reshape((BATTLE_H_PX, BATTLE_W_PX, 4))
        ds = arr.reshape(ch, 2, cw, 2, 4).mean(axis=(1, 3))
        sheet[:, idx * cw:(idx + 1) * cw, :] = ds
        bpy.data.images.remove(img)
    out = bpy.data.images.new('BattlePreview33', width=cw * 3, height=ch, alpha=True)
    out.pixels.foreach_set(sheet.ravel())
    out.filepath_raw = os.path.join(SCRATCH_DIR, 'preview_battlefields_phase33.png')
    out.file_format = 'PNG'
    out.save()
    bpy.data.images.remove(out)


def write_manifest():
    manifest = {
        'version': '3.3.0',
        'resolution': [BATTLE_W_PX, BATTLE_H_PX],
        'grid': [40, 25],
        'battlefields': {
            'blackfen_bridge': { 'plate': 'assets/battlefields/blackfen-bridge.webp', 'elevationRange': [0, 2], 'hasChoke': True, 'hasCover': True },
            'frostgate_pass': { 'plate': 'assets/battlefields/frostgate-pass.webp', 'elevationRange': [0, 4], 'hasChoke': True, 'hasCover': True },
            'valedorn_field': { 'plate': 'assets/battlefields/valedorn-field.webp', 'elevationRange': [0, 2], 'hasChoke': False, 'hasCover': True },
            'walled_siege': { 'plate': 'assets/battlefields/walled-siege.webp', 'elevationRange': [0, 4], 'hasChoke': True, 'hasCover': True },
            'greybridge_crossing': { 'plate': 'assets/battlefields/greybridge-crossing.webp', 'elevationRange': [0, 2], 'hasChoke': True, 'hasCover': True },
            'widows_notch_defile': { 'plate': 'assets/battlefields/widows-notch-defile.webp', 'elevationRange': [0, 4], 'hasChoke': True, 'hasCover': True },
            'frostwall_breach': { 'plate': 'assets/battlefields/frostwall-breach.webp', 'elevationRange': [0, 4], 'hasChoke': True, 'hasCover': True }
        }
    }
    with open(os.path.join(OUT_DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)


def main():
    t0 = time.time()
    bake_greybridge_crossing()
    bake_widows_notch_defile()
    bake_frostwall_breach()
    stitch_preview_3new()
    write_manifest()
    print(f'Baked 3 new Phase 3.3 Blender 5.3 battlefields + manifest in {time.time() - t0:.1f}s.')


if __name__ == '__main__':
    main()

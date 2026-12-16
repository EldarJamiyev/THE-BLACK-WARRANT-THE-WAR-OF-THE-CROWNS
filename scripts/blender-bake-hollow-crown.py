"""
Offline Blender 5.3 Cycles (AgX) Baker for Hollow Crown Citadel Tactical Battlefield Plate:
  - assets/battlefields/hollow-crown-crag.webp (2048x1280)
  - scratch preview PNG for mandatory visual inspection gate
Grounded volcanic basalt crag, fractured obsidian cliffs, dry ash causeway,
and massive weathered dark-basalt outer curtain walls & bastions.
"""

import os
import sys
import math
import time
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
    make_dark_basalt_mat,
    make_obsidian_ruin_mat,
    make_weathered_stone_mat,
    make_timber_mat,
    make_ember_glow_mat,
    make_forged_iron_mat,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT_DIR = os.path.join(ROOT_DIR, 'assets', 'battlefields')
OUT_WEBP = os.path.join(OUT_DIR, 'hollow-crown-crag.webp')
PREVIEW_PNG = os.environ.get('BW_PREVIEW_PNG', os.path.join(OUT_DIR, 'preview_hollow_crown_crag.png'))
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_PNG), exist_ok=True)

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


def add_cyl(bm, loc, r_bot, r_top, depth, segs=8):
    ret = bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r_bot,
        radius2=max(0.032, r_top),
        depth=depth,
    )
    for v in ret['verts']:
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def make_arid_basalt_terrain_mat():
    mat = bpy.data.materials.new('HollowCrownAridBasalt')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.88
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    geom = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geom.outputs['Position'], sep.inputs['Vector'])

    noise1 = nt.nodes.new('ShaderNodeTexNoise')
    noise1.inputs['Scale'].default_value = 4.2
    noise1.inputs['Detail'].default_value = 9.0
    noise1.inputs['Roughness'].default_value = 0.68
    nt.links.new(geom.outputs['Position'], noise1.inputs['Vector'])

    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 5.8
    nt.links.new(geom.outputs['Position'], vor.inputs['Vector'])

    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.2
    mr.inputs['From Max'].default_value = 1.6
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])

    # Blend dry volcanic ash-ochre floor -> dark weathered slate -> crag basalt highlight
    m1 = mix_rgba(nt, noise1.outputs['Fac'], (0.12, 0.10, 0.09, 1.0), (0.21, 0.16, 0.13, 1.0))
    m2 = mix_rgba(nt, mr.outputs['Result'], m1, (0.08, 0.08, 0.095, 1.0))
    m3 = mix_rgba(nt, vor.outputs['Distance'], (0.045, 0.042, 0.048, 1.0), m2)
    nt.links.new(m3, bsdf.inputs['Base Color'])

    # Micro-roughness variation + crisp fractured rock bump
    rm = nt.nodes.new('ShaderNodeMapRange')
    rm.inputs['To Min'].default_value = 0.72
    rm.inputs['To Max'].default_value = 0.96
    nt.links.new(noise1.outputs['Fac'], rm.inputs['Value'])
    nt.links.new(rm.outputs['Result'], bsdf.inputs['Roughness'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.55
    bump.inputs['Distance'].default_value = 0.08
    nt.links.new(noise1.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def build_terrain():
    bm = bmesh.new()
    nx, ny = 96, 60
    verts = []
    for j in range(ny + 1):
        row = []
        y = -SPAN_Y * 0.5 + (j / ny) * SPAN_Y
        for i in range(nx + 1):
            x = -SPAN_X * 0.5 + (i / nx) * SPAN_X
            # Raised eastern basalt citadel shelf + steep north/south obsidian flanks + sunken central approach causeway
            shelf = 0.65 * (1.0 / (1.0 + math.exp(-(x - 2.2) * 1.15)))
            flanks = max(0.0, (abs(y) - 2.65) * 0.52)
            # Dry ash ravine crossing mid-field
            ravine = -0.32 * math.exp(-((x + 0.8 + 0.45 * math.sin(y * 0.7)) ** 2) / 0.85)
            # Causeway bridge embankment across ravine at y ~ 0
            causeway = 0.36 * math.exp(-(y * y) / 0.95) * math.exp(-((x + 0.8) ** 2) / 3.2)
            # Multi-octave rocky crag detail
            crag = (
                0.14 * math.sin(x * 1.4 + y * 0.9) * math.cos(y * 1.3 - x * 0.6)
                + 0.07 * math.sin(x * 3.7 - y * 2.9)
                + 0.035 * math.cos(x * 7.1 + y * 6.3)
            )
            z = shelf + flanks + ravine + causeway + crag
            row.append(bm.verts.new((x, y, z)))
        verts.append(row)

    for j in range(ny):
        for i in range(nx):
            bm.faces.new((verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]))

    mesh = bpy.data.meshes.new('BasaltTerrainMesh')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new('BasaltTerrain', mesh)
    bpy.context.collection.objects.link(obj)
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj.data.materials.append(make_arid_basalt_terrain_mat())
    return obj


def build_hollow_crown_fortifications():
    basalt_mat = make_weathered_stone_mat('HollowCrownObsidianWall', dark_col=(0.06, 0.06, 0.075, 1.0), light_col=(0.22, 0.18, 0.17, 1.0))
    stone_mat = make_weathered_stone_mat('HollowCrownCauseway', dark_col=(0.11, 0.10, 0.095, 1.0), light_col=(0.27, 0.24, 0.21, 1.0))
    timber_mat = make_timber_mat()
    iron_mat = make_forged_iron_mat()
    ember_mat = make_ember_glow_mat()

    # 1. Massive Eastern Obsidian Curtain Wall + Flanking Bastions + Gatehouse
    bm = bmesh.new()
    # North & South Curtain Wall segments leaving a fortified gatehouse center
    add_box(bm, (3.65, 2.75, 1.25), (0.72, 3.6, 1.55))
    add_box(bm, (3.65, -2.75, 1.25), (0.72, 3.6, 1.55))
    # Inner second concentric redoubt wall
    add_box(bm, (6.05, 0.0, 1.55), (0.85, 6.2, 1.95))
    # Battlement merlons along outer curtain
    for my in [-4.1, -3.4, -2.7, -2.0, -1.3, 1.3, 2.0, 2.7, 3.4, 4.1]:
        add_box(bm, (3.32, my, 2.12), (0.24, 0.34, 0.28))
    # Polygonal Flanking Bastion Towers
    for ty in [-4.3, -1.15, 1.15, 4.3]:
        r = 0.78 if abs(ty) > 2.5 else 0.64
        h = 2.45 if abs(ty) > 2.5 else 2.25
        add_cyl(bm, (3.55, ty, 1.45), r, r * 0.92, h, segs=8)
    # Inner Citadel Keep Donjon
    add_box(bm, (6.75, 0.0, 2.05), (1.75, 2.55, 2.55))
    add_cyl(bm, (6.1, 1.35, 2.25), 0.52, 0.46, 2.85, segs=8)
    add_cyl(bm, (6.1, -1.35, 2.25), 0.52, 0.46, 2.85, segs=8)

    # Organic jagged basalt rock clusters along north & south rims (asymmetric multi-shard crags)
    crag_clusters = [
        (-6.1, 3.55, 0.85, 1.45), (-3.8, 4.05, 0.72, 1.3), (-1.2, 3.85, 0.68, 1.15),
        (-5.5, -3.75, 0.82, 1.4), (-2.9, -3.95, 0.70, 1.25), (0.6, -3.75, 0.62, 1.1),
        (-2.4, 2.05, 0.44, 0.62), (1.3, -2.05, 0.48, 0.68), (1.5, 2.25, 0.42, 0.60)
    ]
    for idx_c, (mx, my, mr, mh) in enumerate(crag_clusters):
        add_box(bm, (mx, my, 0.45), (mr * 1.45, mr * 1.1, mh), rot_z=0.35 + idx_c * 0.7)
        add_box(bm, (mx + mr * 0.45, my - mr * 0.25, 0.32), (mr * 0.95, mr * 0.85, mh * 0.68), rot_z=-0.5 + idx_c * 0.4)
        add_box(bm, (mx - mr * 0.38, my + mr * 0.32, 0.26), (mr * 0.75, mr * 0.90, mh * 0.52), rot_z=1.1 + idx_c * 0.5)

    wall_mesh = bpy.data.meshes.new('HollowCrownWallsMesh')
    bm.to_mesh(wall_mesh)
    bm.free()
    wall_obj = bpy.data.objects.new('HollowCrownWalls', wall_mesh)
    bpy.context.collection.objects.link(wall_obj)
    wall_obj.data.materials.append(basalt_mat)
    apply_bevel(wall_obj, width=0.007, segments=2)

    # 2. Continuous Weathered Basalt Causeway with Curb Parapets & Irregular Flagstone Wear
    bm_road = bmesh.new()
    # Continuous roadbed spine from western ridge to obsidian gatehouse
    add_box(bm_road, (-2.2, 0.0, 0.30), (11.8, 1.55, 0.16), rot_z=0.0)
    # Raised stone curb ledges framing the causeway approach
    for side in (-0.82, 0.82):
        for seg in range(-6, 3):
            sx = seg * 1.18 - 0.2
            add_box(bm_road, (sx, side, 0.42), (1.06, 0.18, 0.20), rot_z=0.02 * (seg % 3 - 1))
    # Subtle overlapping weathered flagstones along the deck (zero gaps!)
    for rx in range(-14, 7):
        wx = rx * 0.54 + 0.1
        wy = 0.04 * math.sin(wx * 0.9)
        add_box(bm_road, (wx, wy, 0.39 + (rx % 2) * 0.012), (0.60, 1.38, 0.06), rot_z=0.015 * ((rx % 3) - 1))
    road_mesh = bpy.data.meshes.new('CausewaySlabsMesh')
    bm_road.to_mesh(road_mesh)
    bm_road.free()
    road_obj = bpy.data.objects.new('CausewaySlabs', road_mesh)
    bpy.context.collection.objects.link(road_obj)
    road_obj.data.materials.append(stone_mat)
    apply_bevel(road_obj, width=0.006, segments=1)

    # 3. Attacker Siege Gabions & Mantlets on Western Ridge
    bm_tim = bmesh.new()
    gabions = [
        (-4.8, 1.3), (-4.7, 0.6), (-4.7, -0.6), (-4.8, -1.3),
        (-2.9, 1.5), (-2.9, -1.5), (2.2, 0.95), (2.2, -0.95)
    ]
    for gx, gy in gabions:
        add_box(bm_tim, (gx, gy, 0.42), (0.28, 0.58, 0.36), rot_z=0.14 if gy > 0 else -0.14)
    tim_mesh = bpy.data.meshes.new('SiegeTimberMesh')
    bm_tim.to_mesh(tim_mesh)
    bm_tim.free()
    tim_obj = bpy.data.objects.new('SiegeTimber', tim_mesh)
    bpy.context.collection.objects.link(tim_obj)
    tim_obj.data.materials.append(timber_mat)

    # 4. Iron Portcullis & Braziers with Warm Firelight Embers
    bm_iron = bmesh.new()
    add_box(bm_iron, (3.55, 0.0, 1.25), (0.18, 1.45, 1.25))
    brazier_pts = [(3.25, 1.15, 2.55), (3.25, -1.15, 2.55), (3.45, 4.25, 2.68), (3.45, -4.25, 2.68), (5.95, 1.35, 3.68), (5.95, -1.35, 3.68)]
    for bx, by, bz in brazier_pts:
        add_cyl(bm_iron, (bx, by, bz), 0.16, 0.22, 0.18, segs=8)
    iron_mesh = bpy.data.meshes.new('IronFixturesMesh')
    bm_iron.to_mesh(iron_mesh)
    bm_iron.free()
    iron_obj = bpy.data.objects.new('IronFixtures', iron_mesh)
    bpy.context.collection.objects.link(iron_obj)
    iron_obj.data.materials.append(iron_mat)

    bm_emb = bmesh.new()
    for bx, by, bz in brazier_pts:
        add_cyl(bm_emb, (bx, by, bz + 0.09), 0.13, 0.10, 0.08, segs=8)
        # Subtle warm local point light for chiaroscuro rampart firelight
        ldata = bpy.data.lights.new(f'BrazierLight_{bx:.1f}_{by:.1f}', type='POINT')
        ldata.energy = 18.0
        ldata.color = (1.0, 0.48, 0.16)
        ldata.shadow_soft_size = 0.25
        lobj = bpy.data.objects.new(ldata.name, ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = (bx, by, bz + 0.35)
    emb_mesh = bpy.data.meshes.new('BrazierEmbersMesh')
    bm_emb.to_mesh(emb_mesh)
    bm_emb.free()
    emb_obj = bpy.data.objects.new('BrazierEmbers', emb_mesh)
    bpy.context.collection.objects.link(emb_obj)
    emb_obj.data.materials.append(ember_mat)


def main():
    t0 = time.time()
    clear_scene()
    setup_agx_studio(samples=28, use_transparent=False, fmt='WEBP', quality=86, contrast_look=True)
    scene = bpy.context.scene
    scene.render.resolution_x = BATTLE_W_PX
    scene.render.resolution_y = BATTLE_H_PX
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = 'RGB'

    add_nw_terrain_lights()
    # Warm late-afternoon arid raking key light contrast
    world = scene.world
    if world and world.node_tree:
        bg = world.node_tree.nodes.get('Background')
        if bg:
            bg.inputs['Color'].default_value = (0.045, 0.04, 0.042, 1.0)
            bg.inputs['Strength'].default_value = 0.22

    cam_data = bpy.data.cameras.new('BattleCam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = SPAN_X
    cam_obj = bpy.data.objects.new('BattleCam', cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 18.0)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam_obj

    build_terrain()
    build_hollow_crown_fortifications()

    scene.render.filepath = OUT_WEBP
    bpy.ops.render.render(write_still=True)

    # Also save PNG preview for visual inspection gate
    scene.render.image_settings.file_format = 'PNG'
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 640
    scene.cycles.samples = 16
    scene.render.filepath = PREVIEW_PNG
    bpy.ops.render.render(write_still=True)

    print(f'HOLLOW_CROWN_CRAG_BAKED: {OUT_WEBP} ({os.path.getsize(OUT_WEBP)} bytes) in {time.time() - t0:.1f}s')


if __name__ == '__main__':
    main()

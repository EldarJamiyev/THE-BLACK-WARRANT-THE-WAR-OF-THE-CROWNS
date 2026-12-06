"""
Headless Blender 5.3 Studio Baker for The Black Warrant: The War of the Crowns (Pure-2D Assets).
Generates:
  1) 4x2 = 8 tiled 4096x2048 (1024x1024 per tile) physical relief WebP plates (relief-color-r*-c*.webp)
  2) 4x2 = 8 tiled 4096x2048 clay AO + cast-shadow plates (relief-shade-r*-c*.webp)
  3) 12 orthographic 3/4 isometric 256x256 architectural miniature PNG sprites (assets/sprites/architectural/*.png)

Run:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python scripts/blender-bake-world.py
"""

import os
import sys
import math
import time
import json
import numpy as np
import bpy
import bmesh
from mathutils import Euler, Vector

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DEM_PATH = os.environ.get('BW_DEM_PATH', r'C:\Users\eldar\.gemini\antigravity\brain\96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3\scratch\world-dem-2048x1024.f32')
MASK_PATH = os.environ.get('BW_MASK_PATH', r'C:\Users\eldar\.gemini\antigravity\brain\96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3\scratch\world-masks-2048x1024.rgba')
PLATES_DIR = os.path.join(ROOT_DIR, 'assets', 'map-plates')
SPRITES_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'architectural')

os.makedirs(PLATES_DIR, exist_ok=True)
os.makedirs(SPRITES_DIR, exist_ok=True)

DEM_W, DEM_H = 2048, 1024
WORLD_BU_W, WORLD_BU_H = 16.0, 8.0
TILES_X, TILES_Y = 4, 2
TILE_PX = 1024


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=16, use_transparent=False, format_type='WEBP', quality=88):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.cycles.transparent_max_bounces = 4
    scene.render.film_transparent = use_transparent
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = format_type
    if format_type == 'WEBP':
        scene.render.image_settings.quality = quality
    elif format_type == 'PNG':
        scene.render.image_settings.color_mode = 'RGBA'
        scene.render.image_settings.compression = 15
    scene.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in scene.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    scene.view_settings.look = 'None'


def add_nw_studio_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new('StudioWorld')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    if bg:
        bg.inputs['Color'].default_value = (0.19, 0.22, 0.28, 1.0)
        bg.inputs['Strength'].default_value = 0.85

    # Low-angle NW Key Sun (315 deg azimuth, 27 deg altitude) for dramatic alpine shadows
    sun_data = bpy.data.lights.new('NW_Sun', type='SUN')
    sun_data.energy = 3.8
    sun_data.angle = math.radians(2.8)
    sun_data.color = (1.0, 0.94, 0.83)
    sun_obj = bpy.data.objects.new('NW_Sun', sun_data)
    scene.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = Euler((math.radians(63), 0.0, math.radians(-135)), 'XYZ')

    # Soft cool SE sky fill to keep shadowed mountain valleys readable, never crushed pitch black
    fill_data = bpy.data.lights.new('SE_SkyFill', type='SUN')
    fill_data.energy = 0.65
    fill_data.angle = math.radians(35)
    fill_data.color = (0.62, 0.74, 0.92)
    fill_obj = bpy.data.objects.new('SE_SkyFill', fill_data)
    scene.collection.objects.link(fill_obj)
    fill_obj.rotation_euler = Euler((math.radians(48), 0.0, math.radians(45)), 'XYZ')


def build_dem_images():
    dem = np.fromfile(DEM_PATH, dtype=np.float32).reshape((DEM_H, DEM_W))
    masks = np.fromfile(MASK_PATH, dtype=np.uint8).reshape((DEM_H, DEM_W, 4))

    # Build Blender image textures directly from buffers for pixel-accurate shading
    # Note: Blender images run bottom-to-top vertically, so flipud cleanly!
    dem_flipped = np.flipud(dem)
    masks_flipped = np.flipud(masks)

    # Encode height into RGB image (R=land height 0..1, G=ocean depth 0..1, B=moisture, A=river valley)
    tex_rgba = np.zeros((DEM_H, DEM_W, 4), dtype=np.float32)
    tex_rgba[:, :, 0] = np.clip(dem_flipped, 0.0, 1.0)
    tex_rgba[:, :, 1] = np.clip(-dem_flipped, 0.0, 1.0)
    tex_rgba[:, :, 2] = masks_flipped[:, :, 0].astype(np.float32) / 255.0
    tex_rgba[:, :, 3] = masks_flipped[:, :, 1].astype(np.float32) / 255.0

    # Also build biome map (R=terrainId/255, G=moisture, B=river, A=1)
    biome_rgba = np.zeros((DEM_H, DEM_W, 4), dtype=np.float32)
    biome_rgba[:, :, 0] = masks_flipped[:, :, 2].astype(np.float32) / 10.0
    biome_rgba[:, :, 1] = masks_flipped[:, :, 0].astype(np.float32) / 255.0
    biome_rgba[:, :, 2] = masks_flipped[:, :, 1].astype(np.float32) / 255.0
    biome_rgba[:, :, 3] = 1.0

    img_dem = bpy.data.images.new('BW_DEM_Data', width=DEM_W, height=DEM_H, alpha=True, float_buffer=False)
    img_dem.pixels.foreach_set(tex_rgba.ravel())
    img_dem.pack()

    img_biome = bpy.data.images.new('BW_Biome_Data', width=DEM_W, height=DEM_H, alpha=True, float_buffer=False)
    img_biome.pixels.foreach_set(biome_rgba.ravel())
    img_biome.pack()

    return dem, masks, img_dem, img_biome


def build_terrain_mesh(dem, masks):
    # Downsample 2048x1024 to 1024x512 crisp displaced mesh (524,288 vertices) for fast physical shadows
    gw, gh = 1024, 512
    # Vectorized 2x2 average from 2048x1024
    dem_ds = dem.reshape(gh, 2, gw, 2).mean(axis=(1, 3))
    river_ds = masks[:, :, 1].astype(np.float32).reshape(gh, 2, gw, 2).mean(axis=(1, 3)) / 255.0

    xs = np.linspace(-WORLD_BU_W * 0.5, WORLD_BU_W * 0.5, gw, dtype=np.float32)
    # In Blender image space, y=0 pixel of DEM corresponds to +WORLD_BU_H*0.5 (north up)
    ys = np.linspace(WORLD_BU_H * 0.5, -WORLD_BU_H * 0.5, gh, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)

    # Relief Z exaggeration sculpted for crisp grazing shadows without vertical wall stretching
    gz = np.where(dem_ds >= 0.0, 0.03 + np.power(np.clip(dem_ds, 0.0, 1.0), 1.08) * 0.52, dem_ds * 0.14)
    # Deepen coastal rim slightly for clean shoreline cliff/shelf step
    shore_step = np.where((dem_ds >= 0.0) & (dem_ds < 0.03), 0.015, 0.0)
    gz = gz + shore_step - river_ds * 0.028

    verts = np.stack([gx, gy, gz], axis=-1).reshape(-1, 3).astype(np.float32)

    # Quad indices
    idx_grid = np.arange(gw * gh, dtype=np.int32).reshape(gh, gw)
    v0 = idx_grid[:-1, :-1].ravel()
    v1 = idx_grid[:-1, 1:].ravel()
    v2 = idx_grid[1:, 1:].ravel()
    v3 = idx_grid[1:, :-1].ravel()
    # Flip winding so normals face +Z
    quads = np.stack([v0, v3, v2, v1], axis=-1).astype(np.int32)
    n_quads = len(quads)

    mesh = bpy.data.meshes.new('SevenEmpiresRelief')
    mesh.vertices.add(len(verts))
    mesh.vertices.foreach_set('co', verts.ravel())

    mesh.loops.add(n_quads * 4)
    mesh.loops.foreach_set('vertex_index', quads.ravel())

    mesh.polygons.add(n_quads)
    mesh.polygons.foreach_set('loop_start', np.arange(0, n_quads * 4, 4, dtype=np.int32))
    mesh.polygons.foreach_set('loop_total', np.full(n_quads, 4, dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth', np.ones(n_quads, dtype=bool))

    # Add exact planar UV coordinates [0..1] matching DEM orientation (north at v=1)
    uv_layer = mesh.uv_layers.new(name='UVMap')
    u_coords = ((verts[:, 0] / WORLD_BU_W) + 0.5).astype(np.float32)
    v_coords = ((verts[:, 1] / WORLD_BU_H) + 0.5).astype(np.float32)
    loop_verts = quads.ravel()
    uvs = np.stack([u_coords[loop_verts], v_coords[loop_verts]], axis=-1).ravel()
    uv_layer.data.foreach_set('uv', uvs)

    mesh.update()
    obj = bpy.data.objects.new('SevenEmpiresRelief', mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_relief_color_material(img_dem, img_biome):
    """PBR dark-prestige physical terrain material inspired by CK3 / Bannerlord."""
    mat = bpy.data.materials.new('ReliefColorMat')
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.86
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.16
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tex_coord = nodes.new('ShaderNodeTexCoord')

    # Sample DEM RGBA (R=landH, G=oceanD, B=moisture, A=river)
    dem_node = nodes.new('ShaderNodeTexImage')
    dem_node.image = img_dem
    dem_node.interpolation = 'Cubic'
    dem_node.extension = 'EXTEND'
    links.new(tex_coord.outputs['UV'], dem_node.inputs['Vector'])

    sep_dem = nodes.new('ShaderNodeSeparateColor')
    links.new(dem_node.outputs['Color'], sep_dem.inputs['Color'])

    biome_node = nodes.new('ShaderNodeTexImage')
    biome_node.image = img_biome
    biome_node.interpolation = 'Linear'
    biome_node.extension = 'EXTEND'
    links.new(tex_coord.outputs['UV'], biome_node.inputs['Vector'])

    sep_bio = nodes.new('ShaderNodeSeparateColor')
    links.new(biome_node.outputs['Color'], sep_bio.inputs['Color'])

    # Fine geological micro-noise for craggy slate/forest grain at L3-L4 zoom
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 95.0
    noise.inputs['Detail'].default_value = 10.0
    noise.inputs['Roughness'].default_value = 0.65
    links.new(tex_coord.outputs['Object'], noise.inputs['Vector'])

    # Ocean bathymetric ramp from ocean depth (G channel)
    ramp_sea = nodes.new('ShaderNodeValToRGB')
    ramp_sea.color_ramp.elements[0].position = 0.0
    ramp_sea.color_ramp.elements[0].color = (0.09, 0.21, 0.26, 1.0)  # Coastal shallows teal-slate
    e1 = ramp_sea.color_ramp.elements.new(0.14)
    e1.color = (0.045, 0.11, 0.15, 1.0)  # Shelf
    ramp_sea.color_ramp.elements[-1].position = 0.45
    ramp_sea.color_ramp.elements[-1].color = (0.018, 0.045, 0.072, 1.0)  # Deep abyssal navy
    links.new(sep_dem.outputs['Green'], ramp_sea.inputs['Fac'])

    # Land elevation color ramp (lowland meadow/marsh -> warm ochre highland -> granite -> alpine snow)
    ramp_land = nodes.new('ShaderNodeValToRGB')
    ramp_land.color_ramp.elements[0].position = 0.0
    ramp_land.color_ramp.elements[0].color = (0.28, 0.24, 0.16, 1.0)  # Coastal shingle/gold shore
    e_low = ramp_land.color_ramp.elements.new(0.06)
    e_low.color = (0.14, 0.20, 0.12, 1.0)  # Fertile olive/marsh lowland
    e_mid = ramp_land.color_ramp.elements.new(0.32)
    e_mid.color = (0.24, 0.21, 0.15, 1.0)  # Upland moor & steppe ochre
    e_rock = ramp_land.color_ramp.elements.new(0.54)
    e_rock.color = (0.28, 0.27, 0.29, 1.0)  # Alpine basalt/granite slate
    ramp_land.color_ramp.elements[-1].position = 0.72
    ramp_land.color_ramp.elements[-1].color = (0.86, 0.89, 0.94, 1.0)  # Snow peaks
    links.new(sep_dem.outputs['Red'], ramp_land.inputs['Fac'])

    # Darken lush canopy / moist forest regions cleanly
    mix_forest = nodes.new('ShaderNodeMix')
    mix_forest.data_type = 'RGBA'
    mix_forest.inputs['B'].default_value = (0.07, 0.14, 0.08, 1.0)
    links.new(sep_bio.outputs['Green'], mix_forest.inputs['Factor'])
    links.new(ramp_land.outputs['Color'], mix_forest.inputs['A'])

    # Slightly desaturate moisture contribution when high altitude
    ramp_moist_mask = nodes.new('ShaderNodeMath')
    ramp_moist_mask.operation = 'MULTIPLY'
    links.new(sep_bio.outputs['Green'], ramp_moist_mask.inputs[0])
    ramp_moist_mask.inputs[1].default_value = 0.48
    links.new(ramp_moist_mask.outputs['Value'], mix_forest.inputs['Factor'])

    # Unused helper removed; tint dry eastern steppe/ashen plains warm golden amber
    dry_steppe = nodes.new('ShaderNodeMath')
    dry_steppe.operation = 'SUBTRACT'
    dry_steppe.inputs[0].default_value = 0.72
    links.new(sep_bio.outputs['Green'], dry_steppe.inputs[1])
    dry_clamp = nodes.new('ShaderNodeClamp')
    links.new(dry_steppe.outputs['Value'], dry_clamp.inputs['Value'])

    mix_steppe = nodes.new('ShaderNodeMix')
    mix_steppe.data_type = 'RGBA'
    mix_steppe.inputs['B'].default_value = (0.36, 0.27, 0.14, 1.0)
    links.new(dry_clamp.outputs['Result'], mix_steppe.inputs['Factor'])
    links.new(mix_forest.outputs['Result'], mix_steppe.inputs['A'])

    # Combine gentle AO valley darkening
    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.22
    links.new(mix_steppe.outputs['Result'], ao.inputs['Color'])

    # Mask Land vs Sea using oceanD < 0.002
    is_sea = nodes.new('ShaderNodeMath')
    is_sea.operation = 'GREATER_THAN'
    is_sea.inputs[1].default_value = 0.001
    links.new(sep_dem.outputs['Green'], is_sea.inputs[0])

    mix_land_sea = nodes.new('ShaderNodeMix')
    mix_land_sea.data_type = 'RGBA'
    links.new(is_sea.outputs['Value'], mix_land_sea.inputs['Factor'])
    links.new(ao.outputs['Color'], mix_land_sea.inputs['A'])
    links.new(ramp_sea.outputs['Color'], mix_land_sea.inputs['B'])

    # Incise sapphire rivers cleanly inside valleys (image alpha channel holds riverFactor)
    mix_river = nodes.new('ShaderNodeMix')
    mix_river.data_type = 'RGBA'
    mix_river.inputs['B'].default_value = (0.12, 0.34, 0.44, 1.0)
    links.new(dem_node.outputs['Alpha'], mix_river.inputs['Factor'])
    links.new(mix_land_sea.outputs['Result'], mix_river.inputs['A'])

    # Micro geological detail bump (turns mountains razor sharp at 4K)
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.28
    bump.inputs['Distance'].default_value = 0.04
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])

    # Subtle glossy water reflection on sea/rivers while land stays matte
    mix_rough = nodes.new('ShaderNodeMath')
    mix_rough.operation = 'SUBTRACT'
    mix_rough.inputs[0].default_value = 0.88
    mul_water = nodes.new('ShaderNodeMath')
    mul_water.operation = 'MULTIPLY'
    links.new(is_sea.outputs['Value'], mul_water.inputs[0])
    mul_water.inputs[1].default_value = 0.56
    links.new(mul_water.outputs['Value'], mix_rough.inputs[1])
    links.new(mix_rough.outputs['Value'], bsdf.inputs['Roughness'])

    links.new(mix_river.outputs['Result'], bsdf.inputs['Base Color'])
    return mat


def build_relief_shade_material():
    """Neutral bright-clay AO + cast-shadow material so any game lens multiplies crisp 4K Blender mountains."""
    mat = bpy.data.materials.new('ReliefShadeMat')
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.92
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.05

    tex_coord = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 95.0
    noise.inputs['Detail'].default_value = 10.0
    links.new(tex_coord.outputs['Object'], noise.inputs['Vector'])

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.24
    ao.inputs['Color'].default_value = (0.94, 0.93, 0.90, 1.0)

    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.25
    bump.inputs['Distance'].default_value = 0.04
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    links.new(ao.outputs['Color'], bsdf.inputs['Base Color'])
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def render_4x2_plates(terrain_obj, mat_color, mat_shade):
    scene = bpy.context.scene
    scene.render.resolution_x = TILE_PX
    scene.render.resolution_y = TILE_PX

    cam_data = bpy.data.cameras.new('OrthoMapCam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = WORLD_BU_W / TILES_X  # 4.0 x 4.0 BU per tile
    cam_obj = bpy.data.objects.new('OrthoMapCam', cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam_obj

    tile_w = WORLD_BU_W / TILES_X
    tile_h = WORLD_BU_H / TILES_Y

    for pass_name, mat in [('relief-color', mat_color), ('relief-shade', mat_shade)]:
        terrain_obj.data.materials.clear()
        terrain_obj.data.materials.append(mat)
        for row in range(TILES_Y):
            for col in range(TILES_X):
                cx = -WORLD_BU_W * 0.5 + (col + 0.5) * tile_w
                cy = WORLD_BU_H * 0.5 - (row + 0.5) * tile_h
                cam_obj.location = (cx, cy, 6.0)
                out_path = os.path.join(PLATES_DIR, f'{pass_name}-r{row}-c{col}.webp')
                scene.render.filepath = out_path
                bpy.ops.render.render(write_still=True)


def make_mat(name, color, rough=0.72, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metallic
    return m


def add_box(bm, loc, size, rot_z=0.0):
    start_idx = len(bm.verts)
    bmesh.ops.create_cube(bm, size=1.0)
    bm.verts.ensure_lookup_table()
    for v in bm.verts[start_idx:]:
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


def add_cyl(bm, loc, radius_bottom, radius_top, height, segs=12):
    start_idx = len(bm.verts)
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=radius_bottom, radius2=radius_top, depth=height
    )
    bm.verts.ensure_lookup_table()
    for v in bm.verts[start_idx:]:
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def build_sprite_object(kind, stone_mat, roof_mat, gold_mat, banner_mat):
    bm_stone = bmesh.new()
    bm_roof = bmesh.new()
    bm_gold = bmesh.new()
    bm_banner = bmesh.new()

    # Plinth base for anchors
    if kind in ('blackthorne-keep', 'imperial-capital', 'fortress-crossing', 'walled-city', 'steppe-ordu', 'harbor-port'):
        add_box(bm_stone, (0, 0, 0.08), (1.75, 1.75, 0.16))

    if kind == 'blackthorne-keep':
        # Bastion keep + 4 corner towers + gilded banner spire
        add_box(bm_stone, (0, 0, 0.45), (0.92, 0.92, 0.65))
        add_box(bm_roof, (0, 0, 0.84), (0.98, 0.98, 0.12))
        add_box(bm_stone, (0, 0, 1.08), (0.52, 0.52, 0.42))
        add_cyl(bm_roof, (0, 0, 1.46), 0.36, 0.02, 0.38, 4)
        for sx in (-0.64, 0.64):
            for sy in (-0.64, 0.64):
                add_cyl(bm_stone, (sx, sy, 0.56), 0.19, 0.17, 0.85, 8)
                add_cyl(bm_roof, (sx, sy, 1.12), 0.22, 0.01, 0.32, 8)
        add_box(bm_gold, (0, 0, 1.85), (0.04, 0.04, 0.55))
        add_box(bm_banner, (0.22, 0, 1.96), (0.42, 0.04, 0.22))
    elif kind == 'imperial-capital':
        add_box(bm_stone, (0, 0, 0.40), (1.35, 1.25, 0.54))
        add_cyl(bm_stone, (0, 0, 0.92), 0.46, 0.44, 0.55, 16)
        add_cyl(bm_gold, (0, 0, 1.32), 0.45, 0.05, 0.34, 16)
        for sx in (-0.65, 0.65):
            for sy in (-0.60, 0.60):
                add_cyl(bm_stone, (sx, sy, 0.54), 0.18, 0.16, 0.78, 8)
                add_cyl(bm_roof, (sx, sy, 1.08), 0.21, 0.01, 0.36, 8)
        add_box(bm_banner, (0.26, 0, 1.68), (0.42, 0.04, 0.20))
    elif kind == 'fortress-crossing':
        add_box(bm_stone, (-0.52, 0, 0.56), (0.46, 0.62, 0.85))
        add_box(bm_stone, (0.52, 0, 0.56), (0.46, 0.62, 0.85))
        add_box(bm_stone, (0, 0, 0.72), (0.72, 0.38, 0.36))
        add_cyl(bm_roof, (-0.52, 0, 1.16), 0.28, 0.01, 0.38, 6)
        add_cyl(bm_roof, (0.52, 0, 1.16), 0.28, 0.01, 0.38, 6)
        add_box(bm_gold, (0, 0, 1.02), (0.65, 0.42, 0.08))
    elif kind == 'walled-city':
        add_box(bm_stone, (0, 0, 0.36), (1.35, 1.35, 0.44))
        add_box(bm_stone, (-0.28, -0.15, 0.62), (0.45, 0.50, 0.42))
        add_box(bm_roof, (-0.28, -0.15, 0.92), (0.50, 0.55, 0.22), 0.1)
        add_cyl(bm_stone, (0.30, 0.22, 0.74), 0.16, 0.14, 0.68, 8)
        add_cyl(bm_roof, (0.30, 0.22, 1.22), 0.19, 0.01, 0.34, 8)
    elif kind == 'stone-bridge':
        add_box(bm_stone, (0, 0, 0.26), (1.85, 0.55, 0.32))
        add_box(bm_stone, (-0.65, 0, 0.56), (0.34, 0.65, 0.56))
        add_box(bm_stone, (0.65, 0, 0.56), (0.34, 0.65, 0.56))
        add_cyl(bm_roof, (-0.65, 0, 0.96), 0.22, 0.01, 0.26, 4)
        add_cyl(bm_roof, (0.65, 0, 0.96), 0.22, 0.01, 0.26, 4)
    elif kind == 'harbor-port':
        add_box(bm_stone, (-0.2, -0.2, 0.28), (1.45, 0.45, 0.28))
        add_cyl(bm_stone, (-0.52, 0.15, 0.74), 0.24, 0.16, 1.15, 12)
        add_cyl(bm_gold, (-0.52, 0.15, 1.38), 0.20, 0.18, 0.18, 12)
        add_cyl(bm_roof, (-0.52, 0.15, 1.56), 0.24, 0.01, 0.24, 12)
        add_box(bm_roof, (0.38, 0.22, 0.45), (0.56, 0.42, 0.36))
    elif kind == 'steppe-ordu':
        add_cyl(bm_banner, (0, 0, 0.46), 0.68, 0.62, 0.58, 16)
        add_cyl(bm_gold, (0, 0, 0.90), 0.65, 0.04, 0.36, 16)
        for ang in range(4):
            a = ang * math.pi * 0.5 + 0.4
            add_cyl(bm_stone, (math.cos(a) * 0.65, math.sin(a) * 0.65, 0.32), 0.26, 0.24, 0.38, 12)
            add_cyl(bm_roof, (math.cos(a) * 0.65, math.sin(a) * 0.65, 0.62), 0.28, 0.02, 0.22, 12)
    elif kind == 'ancient-ruin':
        for i, h in enumerate([1.25, 0.95, 1.12, 0.78, 1.05]):
            a = i * (math.pi * 2 / 5)
            add_box(bm_stone, (math.cos(a) * 0.55, math.sin(a) * 0.55, h * 0.45), (0.24, 0.20, h), a)
        add_box(bm_gold, (0, 0, 0.20), (0.45, 0.45, 0.24), 0.6)
    elif kind == 'watchtower':
        add_cyl(bm_stone, (0, 0, 0.66), 0.36, 0.28, 1.32, 8)
        add_box(bm_stone, (0, 0, 1.38), (0.64, 0.64, 0.20))
        add_cyl(bm_gold, (0, 0, 1.58), 0.22, 0.26, 0.18, 8)
    elif kind == 'boundary-pillar':
        add_box(bm_stone, (0, 0, 0.14), (0.58, 0.58, 0.28))
        add_cyl(bm_stone, (0, 0, 0.85), 0.22, 0.14, 1.25, 4)
        add_box(bm_gold, (0, 0, 1.15), (0.34, 0.34, 0.12))
    elif kind == 'army-banner':
        add_box(bm_gold, (-0.12, 0, 0.95), (0.09, 0.09, 1.85))
        add_box(bm_banner, (0.36, 0, 1.32), (0.86, 0.08, 0.72))
        add_cyl(bm_gold, (-0.12, 0, 1.94), 0.14, 0.01, 0.24, 4)
    elif kind == 'courier-rider':
        add_cyl(bm_gold, (0, 0, 0.36), 0.64, 0.64, 0.18, 24)
        add_cyl(bm_banner, (0, 0, 0.50), 0.48, 0.48, 0.14, 24)

    objs = []
    for name, bm, mat in [('Stone', bm_stone, stone_mat), ('Roof', bm_roof, roof_mat), ('Gold', bm_gold, gold_mat), ('Banner', bm_banner, banner_mat)]:
        if len(bm.verts) > 0:
            mesh = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(mesh)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', mesh)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            objs.append(o)
        else:
            bm.free()
    return objs


def render_architectural_sprites():
    clear_scene()
    setup_cycles(samples=24, use_transparent=True, format_type='PNG')
    add_nw_studio_lights()

    stone_mat = make_mat('DarkBasaltStone', (0.36, 0.35, 0.33), rough=0.78)
    roof_mat = make_mat('SlateRoof', (0.16, 0.20, 0.25), rough=0.58)
    gold_mat = make_mat('BurnishedGold', (0.82, 0.65, 0.30), rough=0.32, metallic=0.88)
    banner_mat = make_mat('CrimsonBanner', (0.58, 0.14, 0.16), rough=0.65)

    # Invisible ground shadow catcher so buildings anchor naturally into map terrain
    bpy.ops.mesh.primitive_plane_add(size=8.0, location=(0, 0, 0))
    ground = bpy.context.active_object
    ground.is_shadow_catcher = True

    scene = bpy.context.scene
    scene.render.resolution_x = 256
    scene.render.resolution_y = 256

    cam_data = bpy.data.cameras.new('SpriteOrthoCam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 2.65
    cam_obj = bpy.data.objects.new('SpriteOrthoCam', cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -3.8, 4.4)
    direction = Vector((0.0, 0.0, 0.45)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam_obj

    kinds = [
        'blackthorne-keep', 'imperial-capital', 'fortress-crossing', 'walled-city',
        'stone-bridge', 'harbor-port', 'steppe-ordu', 'ancient-ruin',
        'watchtower', 'boundary-pillar', 'army-banner', 'courier-rider'
    ]
    for kind in kinds:
        parts = build_sprite_object(kind, stone_mat, roof_mat, gold_mat, banner_mat)
        scene.render.filepath = os.path.join(SPRITES_DIR, f'{kind}.png')
        bpy.ops.render.render(write_still=True)
        for o in parts:
            bpy.data.objects.remove(o, do_unlink=True)


def main():
    t0 = time.time()
    print('=== Phase 2A: Loading DEM & building terrain relief mesh ===')
    clear_scene()
    setup_cycles(samples=16, use_transparent=False, format_type='WEBP', quality=90)
    add_nw_studio_lights()
    dem, masks, img_dem, img_biome = build_dem_images()
    terrain_obj = build_terrain_mesh(dem, masks)
    mat_color = build_relief_color_material(img_dem, img_biome)
    mat_shade = build_relief_shade_material()
    print(f'Mesh + materials ready in {time.time() - t0:.1f}s. Rendering 16 tiles (4K color + 4K shade)...')
    t1 = time.time()
    render_4x2_plates(terrain_obj, mat_color, mat_shade)
    print(f'4K relief plates done in {time.time() - t1:.1f}s.')

    print('=== Phase 2B: Rendering 12 Blender architectural sprites ===')
    t2 = time.time()
    render_architectural_sprites()
    print(f'12 architectural sprites done in {time.time() - t2:.1f}s. TOTAL={time.time() - t0:.1f}s')


if __name__ == '__main__':
    main()

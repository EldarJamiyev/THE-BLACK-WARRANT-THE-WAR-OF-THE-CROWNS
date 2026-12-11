"""
Headless Blender 5.3 Studio Baker v2 for The Black Warrant: The War of the Crowns (Pure-2D Assets).
Generates:
  1) 4x2 = 8 tiled 4096x2048 (1024x1024 per tile) physical relief WebP plates (relief-color-r*-c*.webp)
  2) 4x2 = 8 tiled 4096x2048 clay AO + cast-shadow plates (relief-shade-r*-c*.webp)
  3) 12 isometric 40/45 deg 256x256 architectural miniature PNG sprites (assets/sprites/architectural/*.png):
       - Hybrid 3 hero landmarks (.glb imported from scratch/blender-cache/ when available)
       - 9 rich 25-40 sub-mesh procedural PBR kitbashed miniatures with Bevel modifiers
  4) Visual inspection PNG sheets in scratch/ (preview_world_relief.png, preview_world_shade.png, _preview_sheet.png)

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/blender-bake-world.py -- --terrain-only
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/blender-bake-world.py -- --sprites-only
"""

import os
import sys
import math
import time
import numpy as np
import bpy
import bmesh
from mathutils import Euler, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from blender_studio_lib import (
    clear_scene,
    mix_rgba,
    load_non_color_image,
    setup_agx_studio,
    add_nw_terrain_lights,
    add_three_point_sprite_lights,
    add_shadow_catcher_plane,
    add_isometric_sprite_camera,
    apply_bevel,
    make_weathered_stone_mat,
    make_dark_basalt_mat,
    make_obsidian_ruin_mat,
    make_slate_roof_mat,
    make_forged_gold_mat,
    make_forged_iron_mat,
    make_timber_mat,
    make_banner_cloth_mat,
    make_ember_glow_mat,
    normalize_and_ground_objects,
    stitch_4x2_plates_preview,
    build_sprite_contact_sheet,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
SCRATCH_DIR = os.environ.get('BW_SCRATCH_DIR', r'C:\Users\eldar\.gemini\antigravity\brain\96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3\scratch')
DEM_PATH = os.environ.get('BW_DEM_PATH', os.path.join(SCRATCH_DIR, 'world-dem-2048x1024.f32'))
MASK_PATH = os.environ.get('BW_MASK_PATH', os.path.join(SCRATCH_DIR, 'world-masks-2048x1024.rgba'))
TRIPO_CACHE_DIR = os.environ.get('BW_TRIPO_CACHE', os.path.join(SCRATCH_DIR, 'blender-cache'))
PLATES_DIR = os.path.join(ROOT_DIR, 'assets', 'map-plates')
SPRITES_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'architectural')

os.makedirs(SCRATCH_DIR, exist_ok=True)
os.makedirs(PLATES_DIR, exist_ok=True)
os.makedirs(SPRITES_DIR, exist_ok=True)

DEM_W, DEM_H = 2048, 1024
WORLD_BU_W, WORLD_BU_H = 16.0, 8.0
TILES_X, TILES_Y = 4, 2
TILE_PX = 1024

ALL_SPRITE_KINDS = [
    'blackthorne-keep', 'imperial-capital', 'ancient-ruin', 'fortress-crossing',
    'walled-city', 'stone-bridge', 'harbor-port', 'steppe-ordu',
    'watchtower', 'boundary-pillar', 'army-banner', 'courier-rider',
    'river-port', 'coastal-fortress', 'alpine-pass-fort',
    'walled-citadel-sprawl', 'estate-village'
]


def build_dem_images():
    dem = np.fromfile(DEM_PATH, dtype=np.float32).reshape((DEM_H, DEM_W))
    masks = np.fromfile(MASK_PATH, dtype=np.uint8).reshape((DEM_H, DEM_W, 4))

    # Blender images run bottom-to-top vertically, so flipud cleanly!
    dem_flipped = np.flipud(dem)
    masks_flipped = np.flipud(masks)

    # R=landH (0..1), G=oceanD (0..1), B=moisture (0..1), A=riverFactor (0..1)
    tex_rgba = np.zeros((DEM_H, DEM_W, 4), dtype=np.float32)
    tex_rgba[:, :, 0] = np.clip(dem_flipped, 0.0, 1.0)
    tex_rgba[:, :, 1] = np.clip(-dem_flipped, 0.0, 1.0)
    tex_rgba[:, :, 2] = masks_flipped[:, :, 0].astype(np.float32) / 255.0
    tex_rgba[:, :, 3] = masks_flipped[:, :, 1].astype(np.float32) / 255.0

    # R=terrain/steppeDryness (0..1), G=moisture (0..1), B=steppeDryness (0..1), A=forestCanopy (0..1)
    biome_rgba = np.zeros((DEM_H, DEM_W, 4), dtype=np.float32)
    biome_rgba[:, :, 0] = masks_flipped[:, :, 2].astype(np.float32) / 255.0
    biome_rgba[:, :, 1] = masks_flipped[:, :, 0].astype(np.float32) / 255.0
    biome_rgba[:, :, 2] = masks_flipped[:, :, 2].astype(np.float32) / 255.0
    biome_rgba[:, :, 3] = masks_flipped[:, :, 3].astype(np.float32) / 255.0

    img_dem = load_non_color_image('BW_DEM_Data', tex_rgba, float_buffer=False)
    img_biome = load_non_color_image('BW_Biome_Data', biome_rgba, float_buffer=False)
    return dem, masks, img_dem, img_biome


def build_terrain_mesh(dem, masks):
    gw, gh = 1024, 512
    dem_ds = dem.reshape(gh, 2, gw, 2).mean(axis=(1, 3))
    river_ds = masks[:, :, 1].astype(np.float32).reshape(gh, 2, gw, 2).mean(axis=(1, 3)) / 255.0

    xs = np.linspace(-WORLD_BU_W * 0.5, WORLD_BU_W * 0.5, gw, dtype=np.float32)
    ys = np.linspace(WORLD_BU_H * 0.5, -WORLD_BU_H * 0.5, gh, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)

    # Strong sculpted CK3 alpine Z relief (0.012 BU coast -> 0.72 BU alpine snow crests)
    land_z = 0.010 + 0.022 * np.tanh(np.maximum(0.0, dem_ds) * 26.0) + np.power(np.clip(dem_ds, 0.0, 1.0), 1.12) * 0.72
    sea_z = dem_ds * 0.14
    gz = np.where(dem_ds >= 0.0, land_z, sea_z) - river_ds * 0.024

    verts = np.stack([gx, gy, gz], axis=-1).reshape(-1, 3).astype(np.float32)

    idx_grid = np.arange(gw * gh, dtype=np.int32).reshape(gh, gw)
    v0 = idx_grid[:-1, :-1].ravel()
    v1 = idx_grid[:-1, 1:].ravel()
    v2 = idx_grid[1:, 1:].ravel()
    v3 = idx_grid[1:, :-1].ravel()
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
    """PBR Dark-Prestige physical cartography material with slope-based basalt cliff rock."""
    mat = bpy.data.materials.new('ReliefColorMat')
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.16
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tex_coord = nodes.new('ShaderNodeTexCoord')
    geom = nodes.new('ShaderNodeNewGeometry')
    sep_norm = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geom.outputs['Normal'], sep_norm.inputs['Vector'])

    # Sample Non-Color DEM RGBA (R=landH, G=oceanD, B=moisture, A=riverFactor)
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

    # Multi-scale geological rock strata + forest/meadow micro-detail
    macro_noise = nodes.new('ShaderNodeTexNoise')
    macro_noise.inputs['Scale'].default_value = 18.0
    macro_noise.inputs['Detail'].default_value = 9.0
    macro_noise.inputs['Roughness'].default_value = 0.62
    macro_noise.inputs['Distortion'].default_value = 0.55
    links.new(tex_coord.outputs['Object'], macro_noise.inputs['Vector'])

    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 68.0
    noise.inputs['Detail'].default_value = 12.0
    noise.inputs['Roughness'].default_value = 0.68
    links.new(tex_coord.outputs['Object'], noise.inputs['Vector'])

    crag_vor = nodes.new('ShaderNodeTexVoronoi')
    crag_vor.feature = 'DISTANCE_TO_EDGE'
    crag_vor.inputs['Scale'].default_value = 34.0
    crag_vor.inputs['Randomness'].default_value = 0.85
    links.new(tex_coord.outputs['Object'], crag_vor.inputs['Vector'])

    canopy_noise = nodes.new('ShaderNodeTexNoise')
    canopy_noise.inputs['Scale'].default_value = 140.0
    canopy_noise.inputs['Detail'].default_value = 10.0
    canopy_noise.inputs['Roughness'].default_value = 0.72
    links.new(tex_coord.outputs['Object'], canopy_noise.inputs['Vector'])

    wave_sea = nodes.new('ShaderNodeTexNoise')
    wave_sea.inputs['Scale'].default_value = 42.0
    wave_sea.inputs['Detail'].default_value = 5.0
    links.new(tex_coord.outputs['Object'], wave_sea.inputs['Vector'])

    # 1. Ocean Bathymetric Ramp (coastal turquoise shallows -> shelf -> deep abyssal navy)
    ramp_sea = nodes.new('ShaderNodeValToRGB')
    ramp_sea.color_ramp.elements[0].position = 0.0
    ramp_sea.color_ramp.elements[0].color = (0.068, 0.178, 0.218, 1.0)
    e_shelf = ramp_sea.color_ramp.elements.new(0.11)
    e_shelf.color = (0.032, 0.092, 0.132, 1.0)
    e_mid_sea = ramp_sea.color_ramp.elements.new(0.28)
    e_mid_sea.color = (0.018, 0.054, 0.088, 1.0)
    ramp_sea.color_ramp.elements[-1].position = 0.55
    ramp_sea.color_ramp.elements[-1].color = (0.010, 0.032, 0.056, 1.0)
    links.new(sep_dem.outputs['Green'], ramp_sea.inputs['Fac'])

    # 2. Land Hypsometric Ramp
    ramp_land = nodes.new('ShaderNodeValToRGB')
    ramp_land.color_ramp.elements[0].position = 0.0
    ramp_land.color_ramp.elements[0].color = (0.25, 0.21, 0.14, 1.0)   # Coastal shingle
    e_low = ramp_land.color_ramp.elements.new(0.05)
    e_low.color = (0.11, 0.18, 0.10, 1.0)                              # Rich olive lowlands
    e_mid = ramp_land.color_ramp.elements.new(0.28)
    e_mid.color = (0.21, 0.18, 0.12, 1.0)                              # Upland heather/meadow
    e_rock = ramp_land.color_ramp.elements.new(0.50)
    e_rock.color = (0.24, 0.23, 0.25, 1.0)                             # Alpine granite ridge
    e_high = ramp_land.color_ramp.elements.new(0.66)
    e_high.color = (0.58, 0.59, 0.62, 1.0)                             # Scree transition
    ramp_land.color_ramp.elements[-1].position = 0.76
    ramp_land.color_ramp.elements[-1].color = (0.86, 0.89, 0.94, 1.0)  # Glacial snow crown
    links.new(sep_dem.outputs['Red'], ramp_land.inputs['Fac'])

    # 3. Forest Canopy (deep Thornwald & Garam evergreen emerald driven by biome Alpha mask)
    col_forest = mix_rgba(nt, biome_node.outputs['Alpha'], ramp_land.outputs['Color'], (0.042, 0.118, 0.058, 1.0))

    # 4. Dry Eastern Steppe & Volcanic Ashen Ochre driven by smooth steppeDryness mask (no seam!)
    col_steppe = mix_rgba(nt, sep_bio.outputs['Red'], col_forest, (0.31, 0.22, 0.11, 1.0))

    # 4b. Macro terrain & forest/scrubland albedo mottling (breaks flat planes into organic CK3 biome washes)
    mottle_ramp = nodes.new('ShaderNodeValToRGB')
    mottle_ramp.color_ramp.elements[0].position = 0.26
    mottle_ramp.color_ramp.elements[0].color = (0.045, 0.088, 0.048, 1.0)
    mottle_ramp.color_ramp.elements[1].position = 0.74
    mottle_ramp.color_ramp.elements[1].color = (0.25, 0.20, 0.12, 1.0)
    links.new(macro_noise.outputs['Fac'], mottle_ramp.inputs['Fac'])
    col_mottled = mix_rgba(nt, 0.36, col_steppe, mottle_ramp.outputs['Color'])

    # 5. Slope-Based Cliff Exposure (steep Normal.Z < 0.90 reveals craggy dark basalt stone)
    cliff_ramp = nodes.new('ShaderNodeValToRGB')
    cliff_ramp.color_ramp.elements[0].position = 0.70
    cliff_ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)   # Steep cliff -> 100% basalt
    cliff_ramp.color_ramp.elements[1].position = 0.93
    cliff_ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)   # Gentle slope -> 0%
    links.new(sep_norm.outputs['Z'], cliff_ramp.inputs['Fac'])

    col_with_cliffs = mix_rgba(nt, cliff_ramp.outputs['Color'], col_mottled, (0.14, 0.14, 0.15, 1.0))

    # Re-apply pure glacial snow crown strictly above elev > 0.68 so snow sits crisply on highest peaks
    snow_mask = nodes.new('ShaderNodeMapRange')
    snow_mask.inputs['From Min'].default_value = 0.66
    snow_mask.inputs['From Max'].default_value = 0.84
    snow_mask.inputs['To Min'].default_value = 0.0
    snow_mask.inputs['To Max'].default_value = 0.92
    links.new(sep_dem.outputs['Red'], snow_mask.inputs['Value'])
    col_snow = mix_rgba(nt, snow_mask.outputs['Result'], col_with_cliffs, (0.86, 0.89, 0.94, 1.0))

    # 6. Ambient Occlusion Valley Darkening
    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.28
    links.new(col_snow, ao.inputs['Color'])

    ao_shadowed = mix_rgba(nt, ao.outputs['AO'], (0.04, 0.045, 0.05, 1.0), ao.outputs['Color'])

    # 7. Crisp Sea Mask (oceanD > 0.001)
    is_sea = nodes.new('ShaderNodeMath')
    is_sea.operation = 'GREATER_THAN'
    is_sea.inputs[1].default_value = 0.001
    links.new(sep_dem.outputs['Green'], is_sea.inputs[0])

    col_land_sea = mix_rgba(nt, is_sea.outputs['Value'], ao_shadowed, ramp_sea.outputs['Color'])

    # 8. Incised Sapphire River Channels inside valleys
    col_final = mix_rgba(nt, dem_node.outputs['Alpha'], col_land_sea, (0.085, 0.255, 0.345, 1.0))
    links.new(col_final, bsdf.inputs['Base Color'])

    # 9. Water Roughness (glossy water vs matte rock/forest) & Micro-Bump
    water_mask = nodes.new('ShaderNodeMath')
    water_mask.operation = 'MAXIMUM'
    links.new(is_sea.outputs['Value'], water_mask.inputs[0])
    links.new(dem_node.outputs['Alpha'], water_mask.inputs[1])

    rough_map = nodes.new('ShaderNodeMapRange')
    rough_map.inputs['To Min'].default_value = 0.88
    rough_map.inputs['To Max'].default_value = 0.28
    links.new(water_mask.outputs['Value'], rough_map.inputs['Value'])
    links.new(rough_map.outputs['Result'], bsdf.inputs['Roughness'])

    # Land layered geological rock strata + forest grain micro-bump vs gentle ocean wave ripple
    crag_mix = nodes.new('ShaderNodeMath')
    crag_mix.operation = 'MULTIPLY'
    links.new(crag_vor.outputs['Distance'], crag_mix.inputs[0])
    links.new(noise.outputs['Fac'], crag_mix.inputs[1])

    bump_sum = nodes.new('ShaderNodeMath')
    bump_sum.operation = 'ADD'
    links.new(crag_mix.outputs['Value'], bump_sum.inputs[0])
    links.new(canopy_noise.outputs['Fac'], bump_sum.inputs[1])

    bump_land = nodes.new('ShaderNodeBump')
    bump_land.inputs['Strength'].default_value = 0.42
    bump_land.inputs['Distance'].default_value = 0.055
    links.new(bump_sum.outputs['Value'], bump_land.inputs['Height'])

    bump_sea = nodes.new('ShaderNodeBump')
    bump_sea.inputs['Strength'].default_value = 0.06
    bump_sea.inputs['Distance'].default_value = 0.02
    links.new(wave_sea.outputs['Fac'], bump_sea.inputs['Height'])

    norm_final = mix_rgba(nt, is_sea.outputs['Value'], bump_land.outputs['Normal'], bump_sea.outputs['Normal'])
    # ShaderNodeMix RGBA works component-wise cleanly on normal vector channels too!
    links.new(norm_final, bsdf.inputs['Normal'])
    return mat


def build_relief_shade_material():
    """Neutral bright-clay AO + NW cast-shadow material for Parchment Atlas compositing."""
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
        bsdf.inputs['Specular IOR Level'].default_value = 0.04

    tex_coord = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 115.0
    noise.inputs['Detail'].default_value = 10.0
    links.new(tex_coord.outputs['Object'], noise.inputs['Vector'])

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.25
    ao.inputs['Color'].default_value = (0.95, 0.93, 0.89, 1.0)

    ao_col = mix_rgba(nt, ao.outputs['AO'], (0.36, 0.33, 0.29, 1.0), ao.outputs['Color'])

    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.28
    bump.inputs['Distance'].default_value = 0.035
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    links.new(ao_col, bsdf.inputs['Base Color'])
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def render_4x2_plates(terrain_obj, mat_color, mat_shade):
    scene = bpy.context.scene
    scene.render.resolution_x = TILE_PX
    scene.render.resolution_y = TILE_PX

    cam_data = bpy.data.cameras.new('OrthoMapCam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = WORLD_BU_W / TILES_X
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


# ==============================================================================
# 25+ Sub-Mesh Architectural Kitbashing Primitives
# ==============================================================================
def add_box(bm, loc, size, rot_z=0.0, rot_y=0.0):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    for v in ret['verts']:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
        if rot_y:
            x, z = v.co.x, v.co.z
            cy, sy = math.cos(rot_y), math.sin(rot_y)
            v.co.x = x * cy + z * sy
            v.co.z = -x * sy + z * cy
        if rot_z:
            x, y = v.co.x, v.co.y
            cz, sz = math.cos(rot_z), math.sin(rot_z)
            v.co.x = x * cz - y * sz
            v.co.y = x * sz + y * cz
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def add_cyl(bm, loc, r_bot, r_top, height, segs=12, rot_x=0.0, rot_z=0.0):
    # Guard apex radius >= 0.025 so Bevel modifier never explodes zero-area tip triangles
    safe_top = max(0.028, r_top) if r_top > 0 else 0.028
    ret = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=max(0.028, r_bot), radius2=safe_top, depth=height
    )
    for v in ret['verts']:
        if rot_x:
            y, z = v.co.y, v.co.z
            cx, sx = math.cos(rot_x), math.sin(rot_x)
            v.co.y = y * cx - z * sx
            v.co.z = y * sx + z * cx
        if rot_z:
            x, y = v.co.x, v.co.y
            cz, sz = math.cos(rot_z), math.sin(rot_z)
            v.co.x = x * cz - y * sz
            v.co.y = x * sz + y * cz
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def add_crenellations_rect(bm, cx, cy, z_base, w, d, merlon_w=0.09, merlon_h=0.09, thick=0.08, step=0.18):
    """Add individual merlons around a rectangular battlement parapet."""
    x = -w * 0.5 + merlon_w * 0.5
    while x <= w * 0.5 - merlon_w * 0.4:
        add_box(bm, (cx + x, cy - d * 0.5, z_base + merlon_h * 0.5), (merlon_w, thick, merlon_h))
        add_box(bm, (cx + x, cy + d * 0.5, z_base + merlon_h * 0.5), (merlon_w, thick, merlon_h))
        x += step
    y = -d * 0.5 + step * 0.8
    while y <= d * 0.5 - step * 0.8:
        add_box(bm, (cx - w * 0.5, cy + y, z_base + merlon_h * 0.5), (thick, merlon_w, merlon_h))
        add_box(bm, (cx + w * 0.5, cy + y, z_base + merlon_h * 0.5), (thick, merlon_w, merlon_h))
        y += step


def add_crenellations_ring(bm, cx, cy, z_base, radius, count=8, merlon_sz=0.065, merlon_h=0.085):
    for i in range(count):
        ang = (i / count) * math.pi * 2.0
        add_box(bm, (cx + math.cos(ang) * radius, cy + math.sin(ang) * radius, z_base + merlon_h * 0.5), (merlon_sz, merlon_sz * 0.8, merlon_h), rot_z=ang)


def add_smooth_dome(bm, cx, cy, z_base, radius, height, u_segs=28, v_segs=10):
    """Build a smooth-shaded domed cupola/cathedral dome (no 12-sided faceted cone)."""
    ring_verts = []
    for iv in range(v_segs):
        phi = (iv / float(v_segs)) * (math.pi * 0.5)
        r = radius * math.cos(phi)
        z = z_base + height * math.sin(phi)
        row = []
        for iu in range(u_segs):
            th = (iu / float(u_segs)) * (math.pi * 2.0)
            row.append(bm.verts.new((cx + math.cos(th) * r, cy + math.sin(th) * r, z)))
        ring_verts.append(row)
    top_v = bm.verts.new((cx, cy, z_base + height))
    bot_c = bm.verts.new((cx, cy, z_base))
    for iv in range(v_segs - 1):
        for iu in range(u_segs):
            nu = (iu + 1) % u_segs
            f = bm.faces.new((ring_verts[iv][iu], ring_verts[iv][nu], ring_verts[iv + 1][nu], ring_verts[iv + 1][iu]))
            f.smooth = True
    for iu in range(u_segs):
        nu = (iu + 1) % u_segs
        f_top = bm.faces.new((ring_verts[-1][iu], ring_verts[-1][nu], top_v))
        f_top.smooth = True
        bm.faces.new((ring_verts[0][nu], ring_verts[0][iu], bot_c))


def add_fluttering_banner(bm, x0, y0, z_mid, length=0.38, height=0.17, thick=0.016, segs=10):
    """Build a continuous curved sinusoidal wind-rippled pennant ribbon with swallowtail tip."""
    cols = []
    for i in range(segs + 1):
        t = i / float(segs)
        h_half = 0.5 * height * (1.0 - 0.42 * t)
        x = x0 + t * length
        wave_y = y0 + math.sin(t * math.pi * 2.1) * 0.042 * (0.25 + 0.75 * t)
        ht = thick * 0.5
        v0 = bm.verts.new((x, wave_y - ht, z_mid - h_half))
        v1 = bm.verts.new((x, wave_y + ht, z_mid - h_half))
        v2 = bm.verts.new((x, wave_y + ht, z_mid + h_half))
        v3 = bm.verts.new((x, wave_y - ht, z_mid + h_half))
        cols.append((v0, v1, v2, v3))
    for i in range(segs):
        a, b = cols[i], cols[i + 1]
        for k in range(4):
            nk = (k + 1) % 4
            bm.faces.new((a[k], b[k], b[nk], a[nk]))
    bm.faces.new((cols[0][3], cols[0][2], cols[0][1], cols[0][0]))
    bm.faces.new((cols[-1][0], cols[-1][1], cols[-1][2], cols[-1][3]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def add_buttresses_rect(bm, cx, cy, z_base, w, d, h):
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(bm, (cx + sx * (w * 0.5 + 0.03), cy + sy * (d * 0.5 + 0.03), z_base + h * 0.5), (0.09, 0.09, h))


def build_procedural_sprite(kind, mats):
    bm_stone = bmesh.new()
    bm_basalt = bmesh.new()
    bm_roof = bmesh.new()
    bm_gold = bmesh.new()
    bm_iron = bmesh.new()
    bm_timber = bmesh.new()
    bm_banner = bmesh.new()
    bm_obsidian = bmesh.new()
    bm_ember = bmesh.new()

    if kind == 'blackthorne-keep':
        # Stepped basalt foundation plinth + glacis apron (4 parts)
        add_box(bm_basalt, (0, 0, 0.07), (1.82, 1.82, 0.14))
        add_box(bm_basalt, (0, 0, 0.18), (1.56, 1.56, 0.10))
        add_box(bm_stone, (0, 0, 0.25), (1.42, 1.42, 0.08))
        # Curtain wall enclosure (4 walls + 4 buttresses + gatehouse)
        add_box(bm_stone, (0, -0.58, 0.42), (1.18, 0.16, 0.34))
        add_box(bm_stone, (0, 0.58, 0.42), (1.18, 0.16, 0.34))
        add_box(bm_stone, (-0.58, 0, 0.42), (0.16, 1.02, 0.34))
        add_box(bm_stone, (0.58, 0, 0.42), (0.16, 1.02, 0.34))
        # Central Donjon Keep with buttresses + machicolations + merlons + slate roof (14+ parts)
        add_box(bm_stone, (0, 0.04, 0.68), (0.74, 0.74, 0.78))
        add_buttresses_rect(bm_basalt, 0, 0.04, 0.26, 0.74, 0.74, 0.58)
        add_box(bm_basalt, (0, 0.04, 1.08), (0.84, 0.84, 0.08))
        add_crenellations_rect(bm_stone, 0, 0.04, 1.12, 0.78, 0.78, step=0.20)
        add_box(bm_stone, (0, 0.04, 1.28), (0.48, 0.48, 0.34))
        add_cyl(bm_roof, (0, 0.04, 1.62), 0.39, 0.03, 0.38, segs=4, rot_z=math.pi * 0.25)
        add_box(bm_gold, (0, 0.04, 1.92), (0.04, 0.04, 0.42))
        add_fluttering_banner(bm_banner, 0.02, 0.04, 2.02, length=0.40, height=0.18)
        # Warm glowing arrow-slit hearth windows
        for wx, wy, wz in [(-0.18, -0.34, 0.72), (0.18, -0.34, 0.72), (0.0, -0.34, 0.94), (-0.39, 0.04, 0.76)]:
            add_box(bm_ember, (wx, wy, wz), (0.045, 0.045, 0.09))
        # 4 corner bastion towers + roofs + finials (12 parts)
        for sx in (-0.60, 0.60):
            for sy in (-0.56, 0.60):
                add_cyl(bm_basalt, (sx, sy, 0.56), 0.20, 0.17, 0.68, segs=12)
                add_cyl(bm_stone, (sx, sy, 0.92), 0.21, 0.21, 0.08, segs=12)
                add_cyl(bm_roof, (sx, sy, 1.12), 0.23, 0.03, 0.32, segs=12)
        # Gatehouse portcullis ribs & twin gate braziers
        add_box(bm_basalt, (0, -0.66, 0.44), (0.36, 0.12, 0.38))
        add_box(bm_ember, (-0.16, -0.73, 0.48), (0.05, 0.05, 0.06))
        add_box(bm_ember, (0.16, -0.73, 0.48), (0.05, 0.05, 0.06))
        for bx in (-0.08, 0.0, 0.08):
            add_box(bm_iron, (bx, -0.71, 0.38), (0.025, 0.025, 0.24))

    elif kind == 'imperial-capital':
        # Concentric Valedorn tiered plinth + marble citadel (32+ parts)
        add_box(bm_stone, (0, 0, 0.07), (1.88, 1.88, 0.14))
        add_box(bm_basalt, (0, 0, 0.18), (1.68, 1.68, 0.10))
        add_box(bm_stone, (0, 0, 0.40), (1.42, 1.32, 0.42))
        add_crenellations_rect(bm_stone, 0, 0, 0.61, 1.36, 1.26, step=0.22)
        add_box(bm_stone, (0, 0.05, 0.78), (0.76, 0.72, 0.48))
        add_cyl(bm_stone, (0, 0.05, 1.08), 0.38, 0.36, 0.32, segs=24)
        add_smooth_dome(bm_gold, 0, 0.05, 1.22, 0.36, 0.33, u_segs=28, v_segs=10)
        add_cyl(bm_gold, (0, 0.05, 1.56), 0.035, 0.028, 0.20, segs=10)
        for wx, wy, wz in [(-0.22, -0.32, 0.78), (0.22, -0.32, 0.78), (-0.40, 0.05, 0.80)]:
            add_box(bm_ember, (wx, wy, wz), (0.045, 0.045, 0.10))
        for sx in (-0.68, 0.68):
            for sy in (-0.62, 0.62):
                add_cyl(bm_stone, (sx, sy, 0.56), 0.19, 0.16, 0.74, segs=14)
                add_cyl(bm_roof, (sx, sy, 1.08), 0.21, 0.03, 0.34, segs=14)
                add_cyl(bm_gold, (sx, sy, 1.27), 0.03, 0.028, 0.10, segs=8)
        # Wing townhouses with terracotta/slate roofs
        for tx, ty, tw in [(-0.42, -0.35, 0.28), (0.42, -0.35, 0.28), (-0.42, 0.40, 0.26), (0.42, 0.40, 0.26)]:
            add_box(bm_stone, (tx, ty, 0.68), (tw, 0.24, 0.24))
            add_box(bm_roof, (tx, ty, 0.84), (tw + 0.04, 0.28, 0.10))
        add_box(bm_gold, (0.20, 0.05, 1.62), (0.03, 0.03, 0.28))
        add_fluttering_banner(bm_banner, 0.22, 0.05, 1.68, length=0.34, height=0.16)

    elif kind == 'ancient-ruin':
        add_box(bm_basalt, (0, 0, 0.07), (1.84, 1.84, 0.14))
        add_box(bm_obsidian, (0, 0, 0.18), (1.46, 1.46, 0.10))
        # Broken jagged obsidian ring spires
        for i in range(7):
            ang = i * (math.pi * 2.0 / 7.0) + 0.25
            r = 0.58
            h = 0.72 + (i % 3) * 0.28
            add_box(bm_obsidian, (math.cos(ang) * r, math.sin(ang) * r, 0.22 + h * 0.5), (0.19, 0.17, h), rot_z=ang, rot_y=(0.12 if i % 2 else -0.09))
            add_cyl(bm_basalt, (math.cos(ang) * r, math.sin(ang) * r, 0.22 + h + 0.08), 0.12, 0.02, 0.22, segs=4, rot_z=ang)
        # Central shattered crown monolith + recessed bronze rune core
        add_cyl(bm_obsidian, (0, 0, 0.44), 0.34, 0.26, 0.52, segs=6)
        add_cyl(bm_gold, (0, 0, 0.72), 0.14, 0.08, 0.09, segs=6)
        add_box(bm_iron, (0, -0.52, 0.52), (0.58, 0.12, 0.12))

    elif kind == 'fortress-crossing':
        # Twin fortified gatehouse towers + machicolated bridge wall + iron portcullis (30+ parts)
        add_box(bm_basalt, (0, 0, 0.07), (1.86, 1.48, 0.14))
        add_box(bm_stone, (0, 0, 0.18), (1.68, 1.24, 0.10))
        for sx in (-0.52, 0.52):
            add_cyl(bm_basalt, (sx, 0, 0.62), 0.32, 0.28, 0.84, segs=8)
            add_cyl(bm_stone, (sx, 0, 1.06), 0.35, 0.35, 0.10, segs=8)
            add_crenellations_ring(bm_stone, sx, 0, 1.11, 0.31, count=8)
            add_cyl(bm_roof, (sx, 0, 1.28), 0.32, 0.01, 0.38, segs=8)
            add_cyl(bm_gold, (sx, 0, 1.50), 0.035, 0.01, 0.12, segs=6)
        # Connecting vaulted gatehouse arch & timber hoarding gallery
        add_box(bm_stone, (0, 0, 0.78), (0.72, 0.38, 0.32))
        add_box(bm_timber, (0, -0.22, 0.86), (0.68, 0.09, 0.20))
        add_crenellations_rect(bm_stone, 0, 0, 0.94, 0.68, 0.36, step=0.16)
        # Portcullis iron grill bars
        for bx in (-0.16, -0.08, 0.0, 0.08, 0.16):
            add_box(bm_iron, (bx, -0.18, 0.42), (0.03, 0.03, 0.38))
        add_box(bm_iron, (0, -0.18, 0.42), (0.38, 0.03, 0.03))
        add_box(bm_iron, (0, -0.18, 0.54), (0.38, 0.03, 0.03))
        # War banner
        add_box(bm_gold, (0, 0.08, 1.16), (0.03, 0.03, 0.46))
        add_fluttering_banner(bm_banner, 0.02, 0.08, 1.28, length=0.36, height=0.17)

    elif kind == 'walled-city':
        # Polygonal curtain walls + 6 bastions + town halls + bell spire (34+ parts)
        add_box(bm_basalt, (0, 0, 0.07), (1.84, 1.84, 0.14))
        add_box(bm_stone, (0, 0, 0.17), (1.66, 1.66, 0.08))
        for sx in (-0.70, 0.0, 0.70):
            for sy in (-0.70, 0.70):
                add_cyl(bm_basalt, (sx, sy, 0.40), 0.15, 0.13, 0.44, segs=8)
                add_cyl(bm_roof, (sx, sy, 0.68), 0.17, 0.01, 0.20, segs=8)
        add_box(bm_stone, (0, -0.70, 0.36), (1.36, 0.12, 0.32))
        add_box(bm_stone, (0, 0.70, 0.36), (1.36, 0.12, 0.32))
        add_box(bm_stone, (-0.70, 0, 0.36), (0.12, 1.36, 0.32))
        add_box(bm_stone, (0.70, 0, 0.36), (0.12, 1.36, 0.32))
        # Guildhall + bell tower + 5 dense medieval town houses
        add_box(bm_stone, (-0.18, 0.12, 0.50), (0.58, 0.48, 0.56))
        add_box(bm_roof, (-0.18, 0.12, 0.86), (0.64, 0.54, 0.20), rot_z=0.04)
        add_cyl(bm_stone, (0.28, 0.28, 0.72), 0.14, 0.12, 0.94, segs=6)
        add_cyl(bm_gold, (0.28, 0.28, 1.28), 0.15, 0.01, 0.32, segs=6)
        for tx, ty, sx, sy, h, ang in [
            (-0.34, -0.32, 0.34, 0.26, 0.32, 0.1),
            (0.24, -0.28, 0.38, 0.28, 0.36, -0.08),
            (0.32, 0.04, 0.28, 0.30, 0.28, 0.12),
            (-0.42, 0.40, 0.32, 0.24, 0.30, -0.12),
            (0.02, -0.38, 0.24, 0.22, 0.26, 0.0)
        ]:
            add_box(bm_timber, (tx, ty, 0.21 + h * 0.5), (sx, sy, h), rot_z=ang)
            add_box(bm_roof, (tx, ty, 0.21 + h + 0.07), (sx + 0.04, sy + 0.04, 0.14), rot_z=ang)

    elif kind == 'stone-bridge':
        # Viaduct masonry arches + cutwater piers + cobbled parapets + twin towers (28+ parts)
        add_box(bm_basalt, (-0.68, 0, 0.16), (0.34, 0.74, 0.32))
        add_box(bm_basalt, (0.0, 0, 0.16), (0.28, 0.66, 0.32))
        add_box(bm_basalt, (0.68, 0, 0.16), (0.34, 0.74, 0.32))
        add_box(bm_stone, (0, 0, 0.36), (1.88, 0.56, 0.14))
        add_box(bm_stone, (0, -0.25, 0.48), (1.86, 0.07, 0.12))
        add_box(bm_stone, (0, 0.25, 0.48), (1.86, 0.07, 0.12))
        add_crenellations_rect(bm_stone, 0, 0, 0.54, 1.76, 0.50, merlon_w=0.08, merlon_h=0.07, thick=0.06, step=0.22)
        for sx in (-0.68, 0.68):
            add_box(bm_stone, (sx, 0, 0.72), (0.36, 0.64, 0.62))
            add_box(bm_basalt, (sx, 0, 1.04), (0.40, 0.68, 0.07))
            add_cyl(bm_roof, (sx, 0, 1.24), 0.28, 0.01, 0.34, segs=4, rot_z=math.pi * 0.25)
            add_box(bm_iron, (sx, -0.34, 0.62), (0.06, 0.06, 0.12))
            add_box(bm_ember, (sx, -0.34, 0.70), (0.04, 0.04, 0.06))

    elif kind == 'harbor-port':
        # Directional coastal harbor: stone breakwater quay at -X, long timber pier & moored caravel jutting +X seaward
        add_box(bm_basalt, (-0.36, 0.0, 0.10), (1.06, 1.38, 0.20))
        add_box(bm_stone, (-0.36, 0.0, 0.22), (0.98, 1.26, 0.08))
        # Breakwater arm & cobblestone cargo wharf
        add_box(bm_stone, (0.28, -0.34, 0.14), (1.18, 0.34, 0.22))
        add_box(bm_stone, (-0.18, 0.42, 0.18), (0.68, 0.36, 0.18))
        # Long timber jetty jutting +X into water
        add_box(bm_timber, (0.48, 0.04, 0.18), (0.94, 0.28, 0.06))
        for px_pil in (0.14, 0.38, 0.62, 0.86):
            add_cyl(bm_timber, (px_pil, -0.09, 0.12), 0.032, 0.032, 0.24, segs=6)
            add_cyl(bm_timber, (px_pil, 0.17, 0.12), 0.032, 0.032, 0.24, segs=6)
        # Lighthouse tower + lantern cage + glowing beacon + cupola
        add_cyl(bm_basalt, (-0.56, -0.36, 0.34), 0.26, 0.22, 0.28, segs=12)
        add_cyl(bm_stone, (-0.56, -0.36, 0.80), 0.21, 0.15, 0.72, segs=12)
        add_cyl(bm_gold, (-0.56, -0.36, 1.20), 0.19, 0.19, 0.07, segs=12)
        add_cyl(bm_ember, (-0.56, -0.36, 1.32), 0.12, 0.12, 0.16, segs=10)
        add_cyl(bm_roof, (-0.56, -0.36, 1.50), 0.22, 0.01, 0.24, segs=12)
        # Pivoting crane + customs warehouse on landward side (-X)
        add_box(bm_timber, (-0.12, -0.14, 0.50), (0.065, 0.065, 0.52))
        add_box(bm_timber, (0.04, -0.14, 0.72), (0.42, 0.055, 0.055), rot_y=-0.34)
        add_box(bm_stone, (-0.42, 0.28, 0.40), (0.56, 0.42, 0.34))
        add_box(bm_roof, (-0.42, 0.28, 0.62), (0.62, 0.48, 0.15))
        # Moored sea-galley alongside the +X pier with twin masts & banner sail
        add_box(bm_timber, (0.52, 0.36, 0.14), (0.76, 0.22, 0.16))
        add_cyl(bm_timber, (0.52, 0.36, 0.54), 0.03, 0.024, 0.68, segs=8)
        add_fluttering_banner(bm_banner, 0.52, 0.36, 0.62, length=0.38, height=0.28, thick=0.018, segs=6)

    elif kind == 'river-port':
        # Ordel/Valedorn inland river-barge quay: stone canal embankment + flat-bottomed river barge + customs granary + crane (26+ parts)
        add_box(bm_basalt, (-0.14, 0.0, 0.09), (1.58, 1.12, 0.18))
        add_box(bm_stone, (-0.14, 0.0, 0.20), (1.50, 1.04, 0.08))
        for wx_bol in (-0.70, -0.25, 0.20, 0.52):
            add_cyl(bm_iron, (wx_bol, 0.46, 0.29), 0.035, 0.04, 0.10, segs=8)
        # Timber river-landing deck & cargo sacks/barrels
        add_box(bm_timber, (0.04, 0.36, 0.22), (1.16, 0.26, 0.05))
        add_box(bm_stone, (-0.36, -0.20, 0.44), (0.74, 0.48, 0.42))
        add_box(bm_roof, (-0.36, -0.20, 0.72), (0.80, 0.54, 0.18))
        add_box(bm_timber, (0.32, -0.18, 0.38), (0.42, 0.36, 0.30))
        add_box(bm_roof, (0.32, -0.18, 0.58), (0.46, 0.40, 0.14))
        add_box(bm_gold, (-0.36, -0.45, 0.38), (0.16, 0.04, 0.22))
        # Pivot crane & flat river barge with slatted grain crates
        add_box(bm_timber, (0.04, 0.14, 0.50), (0.06, 0.06, 0.52))
        add_box(bm_timber, (0.18, 0.14, 0.72), (0.40, 0.05, 0.05), rot_y=-0.30)
        add_box(bm_timber, (0.16, 0.62, 0.11), (0.94, 0.28, 0.10))
        add_box(bm_timber, (0.04, 0.62, 0.20), (0.44, 0.20, 0.12))
        add_fluttering_banner(bm_banner, 0.52, 0.62, 0.44, length=0.28, height=0.14)
        add_box(bm_iron, (0.52, 0.62, 0.30), (0.03, 0.03, 0.44))

    elif kind == 'coastal-fortress':
        # Battered basalt sea-cliff citadel + heavy curtain wall + iron boom tower + sea-beacon (28+ parts)
        add_cyl(bm_basalt, (0, 0, 0.12), 0.96, 0.86, 0.24, segs=8)
        add_box(bm_basalt, (0, 0, 0.30), (1.38, 1.38, 0.16))
        add_box(bm_stone, (0, 0, 0.52), (1.16, 1.16, 0.34))
        add_crenellations_rect(bm_stone, 0, 0, 0.72, 1.12, 1.12, step=0.22)
        for sx in (-0.54, 0.54):
            for sy in (-0.54, 0.54):
                add_cyl(bm_basalt, (sx, sy, 0.56), 0.20, 0.17, 0.52, segs=10)
                add_cyl(bm_roof, (sx, sy, 0.90), 0.22, 0.02, 0.22, segs=10)
        # Tall lighthouse keep + blazing brazier + heraldic pennant
        add_cyl(bm_stone, (0.04, 0.04, 0.96), 0.32, 0.25, 0.72, segs=10)
        add_cyl(bm_obsidian, (0.04, 0.04, 1.35), 0.27, 0.28, 0.10, segs=10)
        add_cyl(bm_ember, (0.04, 0.04, 1.46), 0.13, 0.06, 0.16, segs=8)
        add_box(bm_gold, (-0.36, 0.04, 1.08), (0.03, 0.03, 0.46))
        add_fluttering_banner(bm_banner, -0.34, 0.04, 1.20, length=0.34, height=0.16)

    elif kind == 'alpine-pass-fort':
        # High crag stone shoulders flanking narrow defile arch + iron portcullis + beacon watchtower (28+ parts)
        add_box(bm_basalt, (-0.56, 0, 0.22), (0.68, 1.24, 0.44))
        add_box(bm_basalt, (0.56, 0, 0.22), (0.68, 1.24, 0.44))
        add_box(bm_obsidian, (0, 0, 0.08), (1.68, 1.06, 0.16))
        for sx in (-0.46, 0.46):
            add_cyl(bm_stone, (sx, -0.06, 0.76), 0.26, 0.22, 0.74, segs=8)
            add_cyl(bm_roof, (sx, -0.06, 1.24), 0.28, 0.02, 0.30, segs=8)
            add_cyl(bm_gold, (sx, -0.06, 1.43), 0.03, 0.01, 0.12, segs=6)
        add_box(bm_stone, (0, 0, 0.76), (0.76, 0.36, 0.28))
        add_crenellations_rect(bm_stone, 0, 0, 0.92, 0.72, 0.34, step=0.16)
        add_box(bm_timber, (0, -0.18, 0.80), (0.70, 0.10, 0.18))
        for bx in (-0.12, -0.04, 0.04, 0.12):
            add_box(bm_iron, (bx, -0.16, 0.38), (0.028, 0.028, 0.40))
        add_cyl(bm_obsidian, (0, 0.24, 0.98), 0.14, 0.16, 0.14, segs=8)
        add_cyl(bm_ember, (0, 0.24, 1.08), 0.09, 0.04, 0.12, segs=8)
        add_fluttering_banner(bm_banner, -0.44, -0.06, 1.38, length=0.30, height=0.15)

    elif kind == 'walled-citadel-sprawl':
        # EU5 medieval city metropolis: polygonal curtain ring + outer burgh houses + nave + spire (38+ parts)
        add_box(bm_basalt, (0, 0, 0.06), (2.10, 2.10, 0.12))
        add_box(bm_stone, (0, 0, 0.14), (1.58, 1.58, 0.08))
        for sx in (-0.64, 0.0, 0.64):
            for sy in (-0.64, 0.64):
                add_cyl(bm_stone, (sx, sy, 0.38), 0.14, 0.12, 0.42, segs=8)
                add_cyl(bm_roof, (sx, sy, 0.66), 0.16, 0.015, 0.20, segs=8)
        add_box(bm_stone, (0, -0.64, 0.34), (1.26, 0.10, 0.30))
        add_box(bm_stone, (0, 0.64, 0.34), (1.26, 0.10, 0.30))
        add_box(bm_stone, (-0.64, 0, 0.34), (0.10, 1.26, 0.30))
        add_box(bm_stone, (0.64, 0, 0.34), (0.10, 1.26, 0.30))
        # High guildhall & cathedral spire
        add_box(bm_stone, (-0.06, 0.08, 0.48), (0.58, 0.42, 0.56))
        add_box(bm_roof, (-0.06, 0.08, 0.84), (0.64, 0.48, 0.20))
        add_cyl(bm_stone, (0.28, -0.18, 0.72), 0.14, 0.11, 0.96, segs=8)
        add_cyl(bm_gold, (0.28, -0.18, 1.32), 0.14, 0.01, 0.34, segs=8)
        # Extramural burgher quarter roofs surrounding walls
        for bx, by, bw, bh, ang in [
            (-0.88, -0.44, 0.24, 0.18, 0.18), (-0.88, 0.24, 0.26, 0.20, -0.12),
            (0.88, -0.36, 0.24, 0.18, -0.22), (0.86, 0.38, 0.22, 0.22, 0.15),
            (-0.42, -0.88, 0.26, 0.18, 0.06), (0.36, -0.88, 0.24, 0.18, -0.08),
            (-0.28, 0.88, 0.24, 0.18, -0.14), (0.44, 0.86, 0.24, 0.18, 0.20)
        ]:
            add_box(bm_timber, (bx, by, 0.18), (bw, bh, 0.20), rot_z=ang)
            add_box(bm_roof, (bx, by, 0.32), (bw + 0.03, bh + 0.03, 0.11), rot_z=ang)
        add_fluttering_banner(bm_banner, 0.06, 0.08, 1.12, length=0.32, height=0.16)

    elif kind == 'estate-village':
        # Rural manor hall + chapel bellcote + 4 timber cottages + well + granary loft (25+ parts)
        add_box(bm_basalt, (0, 0, 0.05), (1.62, 1.48, 0.10))
        add_box(bm_stone, (-0.12, 0.18, 0.28), (0.58, 0.38, 0.34))
        add_box(bm_roof, (-0.12, 0.18, 0.52), (0.64, 0.44, 0.18))
        add_cyl(bm_stone, (0.32, 0.28, 0.44), 0.12, 0.10, 0.62, segs=6)
        add_cyl(bm_roof, (0.32, 0.28, 0.82), 0.14, 0.01, 0.22, segs=6)
        for vx, vy, vw, vh, ang in [
            (-0.48, -0.28, 0.34, 0.24, 0.22),
            (0.08, -0.34, 0.36, 0.24, -0.14),
            (0.46, -0.18, 0.28, 0.26, 0.35),
            (-0.46, 0.36, 0.28, 0.22, -0.25)
        ]:
            add_box(bm_timber, (vx, vy, 0.18), (vw, vh, 0.20), rot_z=ang)
            add_box(bm_roof, (vx, vy, 0.32), (vw + 0.04, vh + 0.04, 0.12), rot_z=ang)
        add_cyl(bm_stone, (-0.08, -0.06, 0.14), 0.10, 0.10, 0.14, segs=10)
        add_box(bm_roof, (-0.08, -0.06, 0.28), (0.18, 0.18, 0.08))

    elif kind == 'steppe-ordu':
        # Raised stone terrace + monumental golden-domed Khagan ger + 4 clan yurts + carved arch (27+ parts)
        add_cyl(bm_basalt, (0, 0, 0.09), 0.94, 0.88, 0.18, segs=16)
        add_cyl(bm_stone, (0, 0, 0.22), 0.84, 0.82, 0.10, segs=16)
        add_cyl(bm_banner, (0, 0, 0.54), 0.54, 0.50, 0.54, segs=16)
        add_cyl(bm_gold, (0, 0, 0.84), 0.55, 0.52, 0.08, segs=16)
        add_cyl(bm_gold, (0, 0, 1.06), 0.52, 0.04, 0.40, segs=16)
        add_cyl(bm_gold, (0, 0, 1.38), 0.04, 0.01, 0.28, segs=8)
        for i in range(4):
            ang = i * math.pi * 0.5 + 0.45
            ux, uy = math.cos(ang) * 0.64, math.sin(ang) * 0.64
            add_cyl(bm_stone, (ux, uy, 0.38), 0.22, 0.20, 0.26, segs=12)
            add_cyl(bm_roof, (ux, uy, 0.60), 0.25, 0.02, 0.22, segs=12)
            add_cyl(bm_gold, (ux, uy, 0.74), 0.03, 0.01, 0.08, segs=6)
        # Carved timber ceremonial gateway arch & twin tug standards
        add_box(bm_timber, (-0.18, -0.78, 0.44), (0.07, 0.07, 0.46))
        add_box(bm_timber, (0.18, -0.78, 0.44), (0.07, 0.07, 0.46))
        add_box(bm_gold, (0, -0.78, 0.68), (0.48, 0.09, 0.08))
        add_box(bm_banner, (-0.52, -0.52, 0.72), (0.04, 0.04, 0.86))
        add_box(bm_banner, (0.52, -0.52, 0.72), (0.04, 0.04, 0.86))

    elif kind == 'watchtower':
        # Battered basalt plinth + tall octagonal stone shaft + buttresses + hoarding + blazing beacon (28+ parts)
        add_box(bm_basalt, (0, 0, 0.08), (1.18, 1.18, 0.16))
        add_box(bm_basalt, (0, 0, 0.21), (0.94, 0.94, 0.12))
        add_cyl(bm_stone, (0, 0, 0.74), 0.36, 0.29, 0.98, segs=8)
        for i in range(4):
            ang = i * math.pi * 0.5 + math.pi * 0.25
            add_box(bm_basalt, (math.cos(ang) * 0.35, math.sin(ang) * 0.35, 0.52), (0.12, 0.12, 0.56), rot_z=ang)
        # Darkened obsidian parapet deck & charcoal fire-basket (prevents metallic white glare)
        add_box(bm_timber, (0, 0, 1.24), (0.72, 0.72, 0.16))
        add_box(bm_obsidian, (0, 0, 1.36), (0.76, 0.76, 0.12))
        add_crenellations_rect(bm_stone, 0, 0, 1.42, 0.70, 0.70, merlon_w=0.10, merlon_h=0.10, step=0.22)
        add_cyl(bm_obsidian, (0, 0, 1.50), 0.19, 0.23, 0.14, segs=8)
        add_cyl(bm_ember, (0, 0, 1.60), 0.11, 0.05, 0.14, segs=8)
        # Side wooden barracks hut
        add_box(bm_timber, (0.44, -0.22, 0.36), (0.34, 0.42, 0.24))
        add_box(bm_roof, (0.44, -0.22, 0.53), (0.38, 0.46, 0.12))

    elif kind == 'boundary-pillar':
        # Stepped Garamov survey pillar P-001..P-121 with bronze bands, rune plaque & lantern finial (25+ parts)
        add_box(bm_basalt, (0, 0, 0.08), (1.06, 1.06, 0.16))
        add_box(bm_stone, (0, 0, 0.22), (0.78, 0.78, 0.12))
        add_cyl(bm_basalt, (0, 0, 0.82), 0.26, 0.18, 1.08, segs=4, rot_z=math.pi * 0.25)
        for z_band, r_b in [(0.52, 0.25), (0.86, 0.22), (1.18, 0.20)]:
            add_box(bm_gold, (0, 0, z_band), (r_b * 1.55, r_b * 1.55, 0.06))
        add_box(bm_gold, (0, -0.18, 0.82), (0.20, 0.04, 0.36))
        add_cyl(bm_iron, (0, 0, 1.46), 0.14, 0.16, 0.20, segs=6)
        add_cyl(bm_ember, (0, 0, 1.46), 0.08, 0.08, 0.14, segs=6)
        add_cyl(bm_gold, (0, 0, 1.64), 0.18, 0.01, 0.18, segs=6)
        for sx in (-0.44, 0.44):
            for sy in (-0.44, 0.44):
                add_cyl(bm_stone, (sx, sy, 0.20), 0.11, 0.06, 0.22, segs=5)

    elif kind == 'army-banner':
        # Dark slate stone plinth + iron spear-pike + brass cross-bar + continuous curved heraldic war-banner + shield rack
        add_cyl(bm_basalt, (0, 0, 0.08), 0.74, 0.66, 0.16, segs=16)
        add_cyl(bm_obsidian, (0, 0, 0.19), 0.56, 0.54, 0.07, segs=16)
        add_cyl(bm_iron, (-0.22, 0, 1.04), 0.055, 0.045, 1.72, segs=8)
        add_cyl(bm_gold, (-0.22, 0, 1.98), 0.10, 0.028, 0.24, segs=4, rot_z=math.pi * 0.25)
        add_box(bm_gold, (0.20, 0, 1.68), (0.90, 0.06, 0.06))
        add_cyl(bm_gold, (0.66, 0, 1.68), 0.05, 0.05, 0.10, segs=8, rot_x=math.pi * 0.5)
        # Continuous undulating heraldic cloth war-standard + gold fringe trim
        add_fluttering_banner(bm_banner, -0.18, 0.0, 1.24, length=0.84, height=0.86, thick=0.036, segs=12)
        add_box(bm_gold, (0.22, 0.0, 0.80), (0.80, 0.05, 0.05))
        # Resting shield & crossed halberds at plinth base
        add_box(bm_obsidian, (0.30, -0.24, 0.38), (0.28, 0.06, 0.42), rot_z=0.35)
        add_box(bm_gold, (0.30, -0.26, 0.38), (0.14, 0.07, 0.16), rot_z=0.35)
        add_box(bm_iron, (-0.42, -0.24, 0.42), (0.04, 0.04, 0.58), rot_y=0.35)

    elif kind == 'courier-rider':
        # Dark slate stone plinth + sculpted galloping courier warhorse + cloaked rider + crimson saddlecloth + writ scroll
        add_cyl(bm_basalt, (0, 0, 0.08), 0.66, 0.60, 0.16, segs=16)
        add_cyl(bm_stone, (0, 0, 0.18), 0.52, 0.50, 0.06, segs=16)
        # Warhorse barrel torso, barding blanket, arched neck & head facing +X
        add_box(bm_timber, (0.0, 0.0, 0.56), (0.64, 0.24, 0.24))
        add_box(bm_banner, (-0.02, 0.0, 0.58), (0.34, 0.27, 0.22))
        add_box(bm_timber, (0.34, 0.0, 0.74), (0.18, 0.14, 0.30), rot_y=-0.42)
        add_box(bm_timber, (0.48, 0.0, 0.86), (0.20, 0.11, 0.12), rot_y=0.32)
        # Four galloping legs
        for lx, ly, ang in [(0.26, -0.09, -0.45), (0.24, 0.09, 0.28), (-0.26, -0.09, 0.42), (-0.28, 0.09, -0.25)]:
            add_box(bm_timber, (lx, ly, 0.34), (0.065, 0.065, 0.32), rot_y=ang)
        # Cloaked Black Banner dispatch rider + gold helm + fluttering cloak + strapped brass scroll tube
        add_box(bm_obsidian, (-0.02, 0.0, 0.84), (0.18, 0.20, 0.30))
        add_cyl(bm_gold, (0.0, 0.0, 1.06), 0.085, 0.075, 0.16, segs=10)
        add_fluttering_banner(bm_banner, -0.38, 0.0, 0.84, length=0.34, height=0.22, thick=0.025, segs=6)
        add_cyl(bm_gold, (-0.16, -0.14, 0.74), 0.045, 0.045, 0.32, segs=8, rot_x=0.6)

    objs = []
    buckets = [
        ('Stone', bm_stone, mats['stone']),
        ('Basalt', bm_basalt, mats['basalt']),
        ('Roof', bm_roof, mats['roof']),
        ('Gold', bm_gold, mats['gold']),
        ('Iron', bm_iron, mats['iron']),
        ('Timber', bm_timber, mats['timber']),
        ('Banner', bm_banner, mats['banner']),
        ('Obsidian', bm_obsidian, mats['obsidian']),
        ('Ember', bm_ember, mats['ember']),
    ]
    for name, bm, mat in buckets:
        if len(bm.verts) > 0:
            mesh = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(mesh)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', mesh)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            if name not in ('Ember', 'Iron'):
                apply_bevel(o, width=0.007, segments=2)
            objs.append(o)
        else:
            bm.free()
    return objs


def load_or_build_sprite(kind, mats):
    glb_path = os.path.join(TRIPO_CACHE_DIR, f'{kind}.glb')
    if kind in ('blackthorne-keep', 'imperial-capital', 'ancient-ruin') and os.path.exists(glb_path) and os.path.getsize(glb_path) > 15000:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=glb_path)
        imported = [o for o in bpy.data.objects if o not in before]
        if any(o.type == 'MESH' for o in imported):
            print(f'  -> Loaded Tripo hero landmark .glb for {kind} ({len(imported)} nodes)')
            return normalize_and_ground_objects(imported, target_extent=1.82)
        for o in imported:
            bpy.data.objects.remove(o, do_unlink=True)
    print(f'  -> Built 25+ sub-mesh beveled PBR kitbash for {kind}')
    return build_procedural_sprite(kind, mats)


def render_architectural_sprites(samples=48):
    clear_scene()
    setup_agx_studio(samples=samples, use_transparent=True, fmt='PNG', contrast_look=True)
    add_three_point_sprite_lights()
    add_shadow_catcher_plane(size=10.0)
    add_isometric_sprite_camera(ortho_scale=3.05, pitch_deg=40.0, yaw_deg=45.0, target_z=0.56)

    mats = {
        'stone': make_weathered_stone_mat(),
        'basalt': make_dark_basalt_mat(),
        'obsidian': make_obsidian_ruin_mat(),
        'roof': make_slate_roof_mat(),
        'gold': make_forged_gold_mat(),
        'iron': make_forged_iron_mat(),
        'timber': make_timber_mat(),
        'banner': make_banner_cloth_mat(),
        'ember': make_ember_glow_mat(),
    }

    scene = bpy.context.scene
    scene.render.resolution_x = 384
    scene.render.resolution_y = 384

    for kind in ALL_SPRITE_KINDS:
        parts = load_or_build_sprite(kind, mats)
        scene.render.filepath = os.path.join(SPRITES_DIR, f'{kind}.png')
        bpy.ops.render.render(write_still=True)
        for o in parts:
            if o.name in bpy.data.objects:
                bpy.data.objects.remove(o, do_unlink=True)

    sheet_path = os.path.join(SCRATCH_DIR, '_preview_sheet_v4.png')
    build_sprite_contact_sheet(SPRITES_DIR, ALL_SPRITE_KINDS, sheet_path, cell_px=256)
    print(f'Saved sprite contact sheet -> {sheet_path}')


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    terrain_only = '--terrain-only' in args
    sprites_only = '--sprites-only' in args
    run_terrain = not sprites_only
    run_sprites = not terrain_only

    t0 = time.time()
    if run_terrain:
        print('=== Phase 2: Baking 4K Blender Cycles PBR Terrain Plates ===')
        clear_scene()
        setup_agx_studio(samples=12, use_transparent=False, fmt='WEBP', quality=90, contrast_look=True)
        add_nw_terrain_lights()
        dem, masks, img_dem, img_biome = build_dem_images()
        terrain_obj = build_terrain_mesh(dem, masks)
        mat_color = build_relief_color_material(img_dem, img_biome)
        mat_shade = build_relief_shade_material()
        render_4x2_plates(terrain_obj, mat_color, mat_shade)
        stitch_4x2_plates_preview(PLATES_DIR, 'relief-color', os.path.join(SCRATCH_DIR, 'preview_world_relief.png'))
        stitch_4x2_plates_preview(PLATES_DIR, 'relief-shade', os.path.join(SCRATCH_DIR, 'preview_world_shade.png'))
        print(f'4K terrain bake + inspection PNGs finished in {time.time() - t0:.1f}s.')

    if run_sprites:
        t1 = time.time()
        print('=== Phase 3: Baking 12 CC0 PBR Architectural Sprites ===')
        render_architectural_sprites(samples=48)
        print(f'12 architectural sprites + _preview_sheet_v3.png finished in {time.time() - t1:.1f}s.')


if __name__ == '__main__':
    main()

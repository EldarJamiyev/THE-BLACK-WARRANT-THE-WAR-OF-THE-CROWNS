"""
Headless Blender 5.3 8K HD World Relief Baker (scripts/blender-bake-hd-world.py)

Upgrades the continental relief map using:
  - 4096x2048 sculpted DEM + erosion/biome masks -> 2048x1024 displaced relief mesh (4x polygons)
  - Real CC0 Poly Haven PBR photogrammetry textures (aerial_rocks_02, aerial_grass_rock,
    forrest_ground_01, aerial_mud_1, coast_sand_01, snow_02) blended with slope + altitude + AO
  - Renders BOTH:
      * 4x2 (4096x2048) Tier-A overview plates: assets/map-plates/relief-color-r{0..1}-c{0..3}.webp & relief-shade
      * 8x4 (8192x4096) Tier-B HD zoom plates:  assets/map-plates/hd/relief-color-r{0..3}-c{0..7}.webp
  - Exports preview_world_hd.png in scratch/ for mandatory visual inspection.

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/blender-bake-hd-world.py
"""

import os
import sys
import math
import time
import tempfile
import numpy as np
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from blender_studio_lib import (
    clear_scene,
    mix_rgba,
    load_non_color_image,
    setup_agx_studio,
    add_nw_terrain_lights,
    stitch_4x2_plates_preview,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
REPO_PBR_CACHE = os.environ.get('BW_PBR_CACHE', os.path.join(ROOT_DIR, 'scratch', 'pbr-cache'))
SCRATCH_DIR = os.environ.get('BW_SCRATCH_DIR', os.path.join(tempfile.gettempdir(), 'bw-blender-scratch'))
DEM_PATH = os.environ.get('BW_DEM_4K', os.path.join(SCRATCH_DIR, 'world-dem-4096x2048.f32'))
MASK_PATH = os.environ.get('BW_MASK_4K', os.path.join(SCRATCH_DIR, 'world-masks-4096x2048.rgba'))
COAST_PATH = os.environ.get('BW_COAST_4K', os.path.join(SCRATCH_DIR, 'world-coast-4096x2048.u8'))
PBR_TEX_DIR = os.path.join(REPO_PBR_CACHE, 'textures')
PBR_ALT_DIR = os.path.join(SCRATCH_DIR, 'pbr-cache', 'textures')
PBR_LEGACY_DIR = os.path.join(SCRATCH_DIR, 'pbr_cache')
PLATES_DIR = os.path.join(ROOT_DIR, 'assets', 'map-plates')
HD_PLATES_DIR = os.path.join(PLATES_DIR, 'hd')

os.makedirs(PLATES_DIR, exist_ok=True)
os.makedirs(HD_PLATES_DIR, exist_ok=True)

DEM_W, DEM_H = 4096, 2048
WORLD_BU_W, WORLD_BU_H = 16.0, 8.0
TILE_PX = 1024


def load_pbr_tex(asset_id, kind='diffuse', colorspace='sRGB'):
    alt_names = [kind]
    if kind == 'diffuse':
        alt_names.append('diff')
    elif kind == 'normal':
        alt_names.append('nor_gl')
    for base_dir in (REPO_PBR_CACHE, PBR_TEX_DIR, PBR_ALT_DIR, PBR_LEGACY_DIR):
        for nm in alt_names:
            for ext in ('.jpg', '.png'):
                p = os.path.join(base_dir, asset_id, f'{nm}{ext}')
                if os.path.exists(p):
                    im = bpy.data.images.load(p, check_existing=True)
                    im.colorspace_settings.name = colorspace
                    return im
    return None


def sample_tiled_pbr(nt, tc_node, asset_id, scale_xy=(36.0, 18.0)):
    diff = load_pbr_tex(asset_id, 'diffuse', 'sRGB')
    norm = load_pbr_tex(asset_id, 'normal', 'Non-Color')
    if not diff:
        return None, None

    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale_xy[0], scale_xy[1], 1.0)
    nt.links.new(tc_node.outputs['UV'], mp.inputs['Vector'])

    td = nt.nodes.new('ShaderNodeTexImage')
    td.image = diff
    td.extension = 'REPEAT'
    nt.links.new(mp.outputs['Vector'], td.inputs['Vector'])

    nmap = None
    if norm:
        tn = nt.nodes.new('ShaderNodeTexImage')
        tn.image = norm
        tn.extension = 'REPEAT'
        nt.links.new(mp.outputs['Vector'], tn.inputs['Vector'])
        nmap = nt.nodes.new('ShaderNodeNormalMap')
        nmap.inputs['Strength'].default_value = 0.55
        nt.links.new(tn.outputs['Color'], nmap.inputs['Color'])

    return td.outputs['Color'], (nmap.outputs['Normal'] if nmap else None)


def build_dem_images():
    dem = np.fromfile(DEM_PATH, dtype=np.float32).reshape((DEM_H, DEM_W))
    masks = np.fromfile(MASK_PATH, dtype=np.uint8).reshape((DEM_H, DEM_W, 4))

    dem_flipped = np.flipud(dem)
    masks_flipped = np.flipud(masks)

    tex_rgba = np.zeros((DEM_H, DEM_W, 4), dtype=np.float32)
    tex_rgba[:, :, 0] = np.clip(dem_flipped, 0.0, 1.0)
    tex_rgba[:, :, 1] = np.clip(-dem_flipped, 0.0, 1.0)
    tex_rgba[:, :, 2] = masks_flipped[:, :, 0].astype(np.float32) / 255.0
    tex_rgba[:, :, 3] = masks_flipped[:, :, 1].astype(np.float32) / 255.0

    coast_norm = np.ones((DEM_H, DEM_W), dtype=np.float32) * 0.5
    if os.path.exists(COAST_PATH):
        coast_raw = np.fromfile(COAST_PATH, dtype=np.uint8).reshape((DEM_H, DEM_W))
        coast_norm = np.flipud(coast_raw).astype(np.float32) / 255.0
        # Blend exact Euclidean sea-shore distance into Green ocean shelf channel so shallow bays glow EU5 turquoise!
        ocean_dist = np.where(dem_flipped < 0.0, np.clip((128.0 / 255.0 - coast_norm) * 2.0, 0.0, 1.0), 0.0)
        tex_rgba[:, :, 1] = np.where(dem_flipped < 0.0, ocean_dist * 0.65 + np.clip(-dem_flipped, 0.0, 1.0) * 0.35, 0.0)

    biome_rgba = np.zeros((DEM_H, DEM_W, 4), dtype=np.float32)
    biome_rgba[:, :, 0] = masks_flipped[:, :, 2].astype(np.float32) / 255.0
    biome_rgba[:, :, 1] = coast_norm
    biome_rgba[:, :, 2] = masks_flipped[:, :, 2].astype(np.float32) / 255.0
    biome_rgba[:, :, 3] = masks_flipped[:, :, 3].astype(np.float32) / 255.0

    img_dem = load_non_color_image('BW_DEM_4K', tex_rgba, float_buffer=False)
    img_biome = load_non_color_image('BW_Biome_4K', biome_rgba, float_buffer=False)
    return dem, masks, img_dem, img_biome


def _smooth_2d(arr, passes=3):
    cur = arr.copy()
    for _ in range(passes):
        p = np.pad(cur, ((1, 1), (1, 1)), mode='edge')
        cur = (
            p[1:-1, 1:-1] * 0.4 +
            (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) * 0.15
        )
    return cur


def build_hd_terrain_mesh(dem, masks):
    # 2048x1024 geometry = 4x resolution over v2 mesh, smoothed riverbeds eliminating black cliff-wall gouges
    gw, gh = 2048, 1024
    dem_ds = dem.reshape(gh, 2, gw, 2).mean(axis=(1, 3))
    # Thermal spike damping on steep inland discontinuities while keeping jagged mountain ridges intact
    dem_smooth = _smooth_2d(dem_ds, passes=1)
    dem_ds = np.where(dem_ds >= 0.0, dem_ds * 0.72 + dem_smooth * 0.28, dem_ds)

    river_ds = masks[:, :, 1].astype(np.float32).reshape(gh, 2, gw, 2).mean(axis=(1, 3)) / 255.0
    # Preserve crisp Catmull-Rom meander channels (v5 export-world-dem.mjs) with 2 gentle bank-feathering passes
    river_soft = _smooth_2d(river_ds, passes=2)

    xs = np.linspace(-WORLD_BU_W * 0.5, WORLD_BU_W * 0.5, gw, dtype=np.float32)
    ys = np.linspace(WORLD_BU_H * 0.5, -WORLD_BU_H * 0.5, gh, dtype=np.float32)
    gx, gy = np.meshgrid(xs, ys)

    land_z = 0.012 + 0.024 * np.tanh(np.maximum(0.0, dem_ds) * 24.0) + np.power(np.clip(dem_ds, 0.0, 1.0), 1.12) * 0.74
    sea_z = dem_ds * 0.14
    gz = np.where(dem_ds >= 0.0, land_z - river_soft * 0.0052, sea_z)

    verts = np.stack([gx, gy, gz], axis=-1).reshape(-1, 3).astype(np.float32)

    idx_grid = np.arange(gw * gh, dtype=np.int32).reshape(gh, gw)
    v0 = idx_grid[:-1, :-1].ravel()
    v1 = idx_grid[:-1, 1:].ravel()
    v2 = idx_grid[1:, 1:].ravel()
    v3 = idx_grid[1:, :-1].ravel()
    quads = np.stack([v0, v3, v2, v1], axis=-1).astype(np.int32)
    n_quads = len(quads)

    mesh = bpy.data.meshes.new('SevenEmpiresReliefHD')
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
    obj = bpy.data.objects.new('SevenEmpiresReliefHD', mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build_hd_relief_material(img_dem, img_biome):
    mat = bpy.data.materials.new('ReliefHDColorMat')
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

    tc = nodes.new('ShaderNodeTexCoord')
    geom = nodes.new('ShaderNodeNewGeometry')
    sep_norm = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geom.outputs['Normal'], sep_norm.inputs['Vector'])

    dem_node = nodes.new('ShaderNodeTexImage')
    dem_node.image = img_dem
    dem_node.interpolation = 'Cubic'
    dem_node.extension = 'EXTEND'
    links.new(tc.outputs['UV'], dem_node.inputs['Vector'])

    sep_dem = nodes.new('ShaderNodeSeparateColor')
    links.new(dem_node.outputs['Color'], sep_dem.inputs['Color'])

    biome_node = nodes.new('ShaderNodeTexImage')
    biome_node.image = img_biome
    biome_node.interpolation = 'Linear'
    biome_node.extension = 'EXTEND'
    links.new(tc.outputs['UV'], biome_node.inputs['Vector'])

    sep_bio = nodes.new('ShaderNodeSeparateColor')
    links.new(biome_node.outputs['Color'], sep_bio.inputs['Color'])

    # Sample CC0 Poly Haven photogrammetry textures across pbr-cache & pbr_cache
    c_meadow, _ = sample_tiled_pbr(nt, tc, 'meadow_grass', (54.0, 27.0))
    if not c_meadow:
        c_meadow, _ = sample_tiled_pbr(nt, tc, 'aerial_grass_rock', (48.0, 24.0))
    c_forest, _ = sample_tiled_pbr(nt, tc, 'forest_floor', (58.0, 29.0))
    if not c_forest:
        c_forest, _ = sample_tiled_pbr(nt, tc, 'forrest_ground_01', (56.0, 28.0))
    c_rock, n_rock = sample_tiled_pbr(nt, tc, 'cliff_rock', (48.0, 24.0))
    if not c_rock:
        c_rock, n_rock = sample_tiled_pbr(nt, tc, 'aerial_rocks_02', (44.0, 22.0))
    c_steppe, _ = sample_tiled_pbr(nt, tc, 'coast_sand_01', (42.0, 21.0))
    c_snow, _ = sample_tiled_pbr(nt, tc, 'snow_crust', (56.0, 28.0))
    if not c_snow:
        c_snow, _ = sample_tiled_pbr(nt, tc, 'snow_02', (52.0, 26.0))

    # EU5 x CK3 Bathymetric Turquoise-Cerulean Ocean Ramp (surf foam -> turquoise shallows -> cerulean shelf -> deep abyss)
    ramp_sea = nodes.new('ShaderNodeValToRGB')
    ramp_sea.color_ramp.elements[0].position = 0.0
    ramp_sea.color_ramp.elements[0].color = (0.28, 0.56, 0.58, 1.0)       # Luminous coastal surf crest
    e_lagoon = ramp_sea.color_ramp.elements.new(0.032)
    e_lagoon.color = (0.095, 0.285, 0.325, 1.0)                            # EU5 Turquoise coastal shelf
    e_shelf = ramp_sea.color_ramp.elements.new(0.14)
    e_shelf.color = (0.042, 0.148, 0.205, 1.0)                             # Cerulean continental shelf
    e_mid_sea = ramp_sea.color_ramp.elements.new(0.36)
    e_mid_sea.color = (0.018, 0.072, 0.125, 1.0)                           # Mid sea sapphire
    ramp_sea.color_ramp.elements[-1].position = 0.72
    ramp_sea.color_ramp.elements[-1].color = (0.009, 0.034, 0.068, 1.0)    # Abyssal deep blue-slate
    links.new(sep_dem.outputs['Green'], ramp_sea.inputs['Fac'])

    # Crisp sunlit EU5 coastline beach/cliff edge & fertile valley meadow tones
    ramp_land = nodes.new('ShaderNodeValToRGB')
    ramp_land.color_ramp.elements[0].position = 0.0
    ramp_land.color_ramp.elements[0].color = (0.36, 0.31, 0.22, 1.0)       # Pale sunlit beach / coastal shingle
    e_low = ramp_land.color_ramp.elements.new(0.04)
    e_low.color = (0.145, 0.235, 0.115, 1.0)                               # Vivid EU5/CK3 olive valley pasture
    e_mid = ramp_land.color_ramp.elements.new(0.28)
    e_mid.color = (0.215, 0.225, 0.135, 1.0)                               # Rolling upland greens & heather
    e_rock = ramp_land.color_ramp.elements.new(0.50)
    e_rock.color = (0.25, 0.24, 0.25, 1.0)                                 # Alpine granite massif
    e_high = ramp_land.color_ramp.elements.new(0.64)
    e_high.color = (0.64, 0.65, 0.68, 1.0)                                 # High alpine frost scree
    ramp_land.color_ramp.elements[-1].position = 0.75
    ramp_land.color_ramp.elements[-1].color = (0.90, 0.93, 0.97, 1.0)      # Glacial alpine snow crown
    links.new(sep_dem.outputs['Red'], ramp_land.inputs['Fac'])

    # Blend CC0 meadow detail into hypsometric lowlands + subtle patchwork valley farmlands
    base_land = ramp_land.outputs['Color']
    if c_meadow:
        base_land = mix_rgba(nt, 0.38, base_land, c_meadow, blend_type='SOFT_LIGHT')

    patch_vor = nodes.new('ShaderNodeTexVoronoi')
    patch_vor.feature = 'F1'
    patch_vor.inputs['Scale'].default_value = 92.0
    patch_vor.inputs['Randomness'].default_value = 0.52
    links.new(tc.outputs['UV'], patch_vor.inputs['Vector'])

    patch_ramp = nodes.new('ShaderNodeValToRGB')
    patch_ramp.color_ramp.elements[0].position = 0.0
    patch_ramp.color_ramp.elements[0].color = (0.18, 0.25, 0.12, 1.0)
    patch_ramp.color_ramp.elements[1].position = 1.0
    patch_ramp.color_ramp.elements[1].color = (0.29, 0.27, 0.15, 1.0)
    links.new(patch_vor.outputs['Color'], patch_ramp.inputs['Fac'])

    # Mask farmland patchwork to low fertile plains away from steppe/forests
    alt_crop = nodes.new('ShaderNodeMapRange')
    alt_crop.inputs['From Min'].default_value = 0.18
    alt_crop.inputs['From Max'].default_value = 0.32
    alt_crop.inputs['To Min'].default_value = 0.32
    alt_crop.inputs['To Max'].default_value = 0.0
    links.new(sep_dem.outputs['Red'], alt_crop.inputs['Value'])
    base_land = mix_rgba(nt, alt_crop.outputs['Result'], base_land, patch_ramp.outputs['Color'])

    forest_col = (0.042, 0.118, 0.058, 1.0)
    if c_forest:
        forest_col = mix_rgba(nt, 0.55, forest_col, c_forest)
    col_forest = mix_rgba(nt, biome_node.outputs['Alpha'], base_land, forest_col)

    steppe_col = (0.31, 0.22, 0.11, 1.0)
    if c_steppe:
        steppe_col = mix_rgba(nt, 0.45, steppe_col, c_steppe)
    col_steppe = mix_rgba(nt, sep_bio.outputs['Red'], col_forest, steppe_col)

    # Steep cliffs expose real CC0 photogrammetry rock
    cliff_ramp = nodes.new('ShaderNodeValToRGB')
    cliff_ramp.color_ramp.elements[0].position = 0.72
    cliff_ramp.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    cliff_ramp.color_ramp.elements[1].position = 0.93
    cliff_ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    links.new(sep_norm.outputs['Z'], cliff_ramp.inputs['Fac'])

    rock_target = c_rock if c_rock else (0.14, 0.14, 0.15, 1.0)
    if c_rock:
        rock_target = mix_rgba(nt, 0.45, (0.13, 0.13, 0.14, 1.0), c_rock)
    col_cliffs = mix_rgba(nt, cliff_ramp.outputs['Color'], col_steppe, rock_target)

    snow_mask = nodes.new('ShaderNodeMapRange')
    snow_mask.inputs['From Min'].default_value = 0.66
    snow_mask.inputs['From Max'].default_value = 0.84
    snow_mask.inputs['To Min'].default_value = 0.0
    snow_mask.inputs['To Max'].default_value = 0.92
    links.new(sep_dem.outputs['Red'], snow_mask.inputs['Value'])
    snow_target = mix_rgba(nt, 0.35, (0.86, 0.89, 0.94, 1.0), c_snow) if c_snow else (0.86, 0.89, 0.94, 1.0)
    col_snow = mix_rgba(nt, snow_mask.outputs['Result'], col_cliffs, snow_target)

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 4
    ao.inputs['Distance'].default_value = 0.25
    links.new(col_snow, ao.inputs['Color'])
    ao_shadowed = mix_rgba(nt, ao.outputs['AO'], (0.04, 0.045, 0.05, 1.0), ao.outputs['Color'])

    is_sea = nodes.new('ShaderNodeMath')
    is_sea.operation = 'GREATER_THAN'
    is_sea.inputs[1].default_value = 0.001
    links.new(sep_dem.outputs['Green'], is_sea.inputs[0])
    col_land_sea = mix_rgba(nt, is_sea.outputs['Value'], ao_shadowed, ramp_sea.outputs['Color'])

    col_final = mix_rgba(nt, dem_node.outputs['Alpha'], col_land_sea, (0.125, 0.365, 0.465, 1.0))
    links.new(col_final, bsdf.inputs['Base Color'])

    water_mask = nodes.new('ShaderNodeMath')
    water_mask.operation = 'MAXIMUM'
    links.new(is_sea.outputs['Value'], water_mask.inputs[0])
    links.new(dem_node.outputs['Alpha'], water_mask.inputs[1])
    rough_map = nodes.new('ShaderNodeMapRange')
    rough_map.inputs['To Min'].default_value = 0.88
    rough_map.inputs['To Max'].default_value = 0.28
    links.new(water_mask.outputs['Value'], rough_map.inputs['Value'])
    links.new(rough_map.outputs['Result'], bsdf.inputs['Roughness'])

    # Micro rock + wave bump
    wave_sea = nodes.new('ShaderNodeTexNoise')
    wave_sea.inputs['Scale'].default_value = 64.0
    wave_sea.inputs['Detail'].default_value = 6.0
    links.new(tc.outputs['Object'], wave_sea.inputs['Vector'])

    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 96.0
    noise.inputs['Detail'].default_value = 12.0
    links.new(tc.outputs['Object'], noise.inputs['Vector'])

    bump_land = nodes.new('ShaderNodeBump')
    bump_land.inputs['Strength'].default_value = 0.38
    bump_land.inputs['Distance'].default_value = 0.045
    links.new(noise.outputs['Fac'], bump_land.inputs['Height'])
    if n_rock:
        links.new(n_rock, bump_land.inputs['Normal'])

    bump_sea = nodes.new('ShaderNodeBump')
    bump_sea.inputs['Strength'].default_value = 0.06
    bump_sea.inputs['Distance'].default_value = 0.02
    links.new(wave_sea.outputs['Fac'], bump_sea.inputs['Height'])

    norm_final = mix_rgba(nt, is_sea.outputs['Value'], bump_land.outputs['Normal'], bump_sea.outputs['Normal'])
    links.new(norm_final, bsdf.inputs['Normal'])
    return mat


def render_tile_grid(terrain_obj, mat, out_dir, prefix, cols, rows):
    scene = bpy.context.scene
    scene.render.resolution_x = TILE_PX
    scene.render.resolution_y = TILE_PX

    cam_data = bpy.data.cameras.new(f'OrthoCam_{cols}x{rows}')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = WORLD_BU_W / cols
    cam_obj = bpy.data.objects.new(f'OrthoCam_{cols}x{rows}', cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam_obj

    terrain_obj.data.materials.clear()
    terrain_obj.data.materials.append(mat)

    tile_w = WORLD_BU_W / cols
    tile_h = WORLD_BU_H / rows
    for r in range(rows):
        for c in range(cols):
            cx = -WORLD_BU_W * 0.5 + (c + 0.5) * tile_w
            cy = WORLD_BU_H * 0.5 - (r + 0.5) * tile_h
            cam_obj.location = (cx, cy, 6.0)
            scene.render.filepath = os.path.join(out_dir, f'{prefix}-r{r}-c{c}.webp')
            bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)


def derive_4x2_overview_from_8x4(hd_dir, plates_dir, prefix='relief-color', tile_px=1024):
    """Synthesize 4x2 (4096x2048) Tier-A overview WebPs by cleanly downsampling 8x4 (8192x4096) HD tiles in <1s."""
    scene = bpy.context.scene
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.quality = 90
    half = tile_px // 2
    for orow in range(2):
        for ocol in range(4):
            canvas = np.zeros((tile_px, tile_px, 4), dtype=np.float32)
            for dr in range(2):
                for dc in range(2):
                    hr = orow * 2 + dr
                    hc = ocol * 2 + dc
                    p = os.path.join(hd_dir, f'{prefix}-r{hr}-c{hc}.webp')
                    if not os.path.exists(p):
                        continue
                    im = bpy.data.images.load(p, check_existing=False)
                    arr = np.array(im.pixels[:], dtype=np.float32).reshape((tile_px, tile_px, 4))
                    ds = arr.reshape(half, 2, half, 2, 4).mean(axis=(1, 3))
                    # Top dr=0 sits at upper half (index half..tile_px in Blender bottom-to-top buffer)
                    y0 = (1 - dr) * half
                    x0 = dc * half
                    canvas[y0:y0 + half, x0:x0 + half, :] = ds
                    bpy.data.images.remove(im)
            out_path = os.path.join(plates_dir, f'{prefix}-r{orow}-c{ocol}.webp')
            out_im = bpy.data.images.new(f'Ov_{orow}_{ocol}', width=tile_px, height=tile_px, alpha=True)
            out_im.pixels.foreach_set(canvas.ravel())
            out_im.filepath_raw = out_path
            out_im.file_format = 'WEBP'
            out_im.save()
            bpy.data.images.remove(out_im)


def build_shade_mat():
    mat = bpy.data.materials.new('ReliefHDShadeMat')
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
    tc = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 125.0
    noise.inputs['Detail'].default_value = 8.0
    links.new(tc.outputs['Object'], noise.inputs['Vector'])
    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 4
    ao.inputs['Distance'].default_value = 0.24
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


if __name__ == '__main__':
    from universal_8k_pipeline import acquire_sequential_lock, release_sequential_lock
    acquire_sequential_lock()
    try:
        t0 = time.time()
        clear_scene()
        setup_agx_studio(samples=5, use_transparent=False, fmt='WEBP', quality=88, contrast_look=True)
        add_nw_terrain_lights()
        dem, masks, img_dem, img_biome = build_dem_images()
        terrain_obj = build_hd_terrain_mesh(dem, masks)
        mat_color = build_hd_relief_material(img_dem, img_biome)
        mat_shade = build_shade_mat()

        print('Rendering 8K (8x4 = 32 tiles) HD zoom relief plates...')
        render_tile_grid(terrain_obj, mat_color, HD_PLATES_DIR, 'relief-color', cols=8, rows=4)
        print('Deriving 4K (4x2) overview color plates from 8K tiles...')
        derive_4x2_overview_from_8x4(HD_PLATES_DIR, PLATES_DIR, 'relief-color', TILE_PX)

        print('Rendering 4K (4x2) Parchment shade relief plates...')
        bpy.context.scene.cycles.samples = 4
        render_tile_grid(terrain_obj, mat_shade, PLATES_DIR, 'relief-shade', cols=4, rows=2)

        stitch_4x2_plates_preview(PLATES_DIR, 'relief-color', os.path.join(SCRATCH_DIR, 'preview_world_hd.png'))
        print(f'Completed 8K + 4K terrain plate pyramid in {time.time() - t0:.1f}s!')
    finally:
        release_sequential_lock()

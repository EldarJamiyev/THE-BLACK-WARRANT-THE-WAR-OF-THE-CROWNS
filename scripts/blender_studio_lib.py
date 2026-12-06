"""
Reusable Blender 5.3 Studio Helper Library for The Black Warrant (Pure-2D Offline Baker).
Implements procedural PBR shaders, Blender 5.3 RGBA ShaderNodeMix guards, Non-Color DEM loaders,
AgX 3-point NW studio lighting, 40/45 deg isometric camera rig, Bevel modifier helper,
.glb normalization/grounding, and preview contact-sheet PNG stitching.
"""

import os
import math
import numpy as np
import bpy
from mathutils import Euler, Vector


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mix_rgba(nt, fac, col_a, col_b, blend_type='MIX', clamp_result=True):
    """
    Blender 5.3 ShaderNodeMix RGBA safe helper.
    In Blender 5.3, indexing mix.inputs['A']/['B'] resolves to Float sockets instead of Color sockets.
    Explicitly bind inputs[0] (Factor), inputs[6] (A Color), inputs[7] (B Color), outputs[2] (Result Color).
    """
    node = nt.nodes.new('ShaderNodeMix')
    node.data_type = 'RGBA'
    node.blend_type = blend_type
    node.clamp_result = clamp_result

    if isinstance(fac, (int, float)):
        node.inputs[0].default_value = float(fac)
    elif fac is not None:
        nt.links.new(fac, node.inputs[0])

    if isinstance(col_a, (tuple, list)):
        node.inputs[6].default_value = tuple(col_a) if len(col_a) == 4 else (*col_a, 1.0)
    elif col_a is not None:
        nt.links.new(col_a, node.inputs[6])

    if isinstance(col_b, (tuple, list)):
        node.inputs[7].default_value = tuple(col_b) if len(col_b) == 4 else (*col_b, 1.0)
    elif col_b is not None:
        nt.links.new(col_b, node.inputs[7])

    return node.outputs[2]


def load_non_color_image(name, rgba_array_float32, float_buffer=False):
    """Create a packed Blender image from (H, W, 4) float32 array in Non-Color linear space."""
    h, w, _ = rgba_array_float32.shape
    img = bpy.data.images.new(name, width=w, height=h, alpha=True, float_buffer=float_buffer)
    img.colorspace_settings.name = 'Non-Color'
    img.pixels.foreach_set(np.asarray(rgba_array_float32, dtype=np.float32).ravel())
    img.pack()
    return img


def setup_agx_studio(samples=24, use_transparent=False, fmt='WEBP', quality=90, contrast_look=True):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.015
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transparent_max_bounces = 6
    scene.render.film_transparent = use_transparent
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = fmt
    if fmt == 'WEBP':
        scene.render.image_settings.quality = quality
    elif fmt == 'PNG':
        scene.render.image_settings.color_mode = 'RGBA'
        scene.render.image_settings.compression = 15

    view_items = [i.identifier for i in scene.view_settings.bl_rna.properties['view_transform'].enum_items]
    scene.view_settings.view_transform = 'AgX' if 'AgX' in view_items else 'Standard'

    look_items = [i.identifier for i in scene.view_settings.bl_rna.properties['look'].enum_items]
    if contrast_look and 'AgX - Medium High Contrast' in look_items:
        scene.view_settings.look = 'AgX - Medium High Contrast'
    elif contrast_look and 'Medium High Contrast' in look_items:
        scene.view_settings.look = 'Medium High Contrast'
    else:
        scene.view_settings.look = 'None'
    scene.view_settings.exposure = 0.15


def add_nw_terrain_lights():
    """NW Key Sun (26 deg elevation, 315 deg azimuth) + cool SE sky fill for cartographic relief."""
    scene = bpy.context.scene
    world = bpy.data.worlds.new('TerrainStudioWorld')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    if bg:
        bg.inputs['Color'].default_value = (0.14, 0.18, 0.24, 1.0)
        bg.inputs['Strength'].default_value = 0.72

    # Key Sun from NW (azimuth 315 deg -> rays point SE, zenith angle 64 deg = 26 deg elevation)
    sun_data = bpy.data.lights.new('NW_KeySun', type='SUN')
    sun_data.energy = 4.2
    sun_data.angle = math.radians(2.2)
    sun_data.color = (1.0, 0.93, 0.80)
    sun_obj = bpy.data.objects.new('NW_KeySun', sun_data)
    scene.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = Euler((math.radians(64), 0.0, math.radians(-135)), 'XYZ')

    # Soft cool SE sky fill so shadowed alpine slopes hold crisp readable slate detail
    fill_data = bpy.data.lights.new('SE_SkyFill', type='SUN')
    fill_data.energy = 0.78
    fill_data.angle = math.radians(38)
    fill_data.color = (0.58, 0.72, 0.94)
    fill_obj = bpy.data.objects.new('SE_SkyFill', fill_data)
    scene.collection.objects.link(fill_obj)
    fill_obj.rotation_euler = Euler((math.radians(46), 0.0, math.radians(45)), 'XYZ')


def add_three_point_sprite_lights():
    """3-point studio lighting (NW warm key sun + cool opposite fill AREA + warm rim light)."""
    scene = bpy.context.scene
    world = bpy.data.worlds.new('SpriteStudioWorld')
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    if bg:
        bg.inputs['Color'].default_value = (0.20, 0.23, 0.28, 1.0)
        bg.inputs['Strength'].default_value = 0.70

    # Key sun: 26 deg elevation, 315 deg NW azimuth
    key_data = bpy.data.lights.new('Sprite_KeySun', type='SUN')
    key_data.energy = 3.8
    key_data.angle = math.radians(4.0)
    key_data.color = (1.0, 0.94, 0.84)
    key_obj = bpy.data.objects.new('Sprite_KeySun', key_data)
    scene.collection.objects.link(key_obj)
    key_obj.rotation_euler = Euler((math.radians(64), 0.0, math.radians(-135)), 'XYZ')

    # Cool sky-blue fill area light from opposite SE side
    fill_data = bpy.data.lights.new('Sprite_CoolFill', type='AREA')
    fill_data.energy = 95.0
    fill_data.size = 5.0
    fill_data.color = (0.64, 0.78, 1.0)
    fill_obj = bpy.data.objects.new('Sprite_CoolFill', fill_data)
    scene.collection.objects.link(fill_obj)
    fill_obj.location = (3.4, 2.2, 3.2)
    fill_obj.rotation_euler = (Vector((0, 0, 0.45)) - fill_obj.location).to_track_quat('-Z', 'Y').to_euler()

    # Subtle warm rim backlight to silhouette turrets/roofs cleanly at 256x256
    rim_data = bpy.data.lights.new('Sprite_WarmRim', type='AREA')
    rim_data.energy = 115.0
    rim_data.size = 4.2
    rim_data.color = (1.0, 0.84, 0.62)
    rim_obj = bpy.data.objects.new('Sprite_WarmRim', rim_data)
    scene.collection.objects.link(rim_obj)
    rim_obj.location = (-2.6, 3.8, 2.4)
    rim_obj.rotation_euler = (Vector((0, 0, 0.55)) - rim_obj.location).to_track_quat('-Z', 'Y').to_euler()


def add_shadow_catcher_plane(size=10.0):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0.0, 0.0, 0.0))
    ground = bpy.context.active_object
    ground.name = 'ShadowCatcherGround'
    ground.is_shadow_catcher = True
    return ground


def add_isometric_sprite_camera(ortho_scale=2.75, pitch_deg=40.0, yaw_deg=45.0, target_z=0.52):
    """40 deg pitch, 45 deg yaw tilted isometric orthographic camera (CK3 / Civ6 style)."""
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new('SpriteIsometricCam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho_scale
    cam_obj = bpy.data.objects.new('SpriteIsometricCam', cam_data)
    scene.collection.objects.link(cam_obj)

    dist = 6.5
    pitch = math.radians(pitch_deg)
    yaw = math.radians(yaw_deg)
    cx = dist * math.cos(pitch) * math.sin(yaw)
    cy = -dist * math.cos(pitch) * math.cos(yaw)
    cz = target_z + dist * math.sin(pitch)
    cam_obj.location = (cx, cy, cz)
    direction = Vector((0.0, 0.0, target_z)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam_obj
    return cam_obj


def apply_bevel(obj, width=0.0075, segments=2):
    mod = obj.modifiers.new(name='StudioBevel', type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(32.0)
    mod.use_clamp_overlap = True
    mod.harden_normals = False
    return mod


def make_weathered_stone_mat(name='WeatheredStone', dark_col=(0.16, 0.15, 0.14, 1.0), light_col=(0.54, 0.50, 0.44, 1.0), scale=12.0, bump_strength=0.35):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Metallic'].default_value = 0.0
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.25
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tc = nodes.new('ShaderNodeTexCoord')

    vor = nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = scale
    vor.inputs['Randomness'].default_value = 0.82
    links.new(tc.outputs['Object'], vor.inputs['Vector'])

    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale * 1.4
    noise.inputs['Detail'].default_value = 8.0
    noise.inputs['Roughness'].default_value = 0.65
    links.new(tc.outputs['Object'], noise.inputs['Vector'])

    # Combine mortar edge cracks with weathered stone noise
    comb = nodes.new('ShaderNodeMath')
    comb.operation = 'MULTIPLY'
    links.new(vor.outputs['Distance'], comb.inputs[0])
    links.new(noise.outputs['Fac'], comb.inputs[1])

    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.03
    ramp.color_ramp.elements[0].color = dark_col
    ramp.color_ramp.elements[1].position = 0.34
    ramp.color_ramp.elements[1].color = light_col
    links.new(comb.outputs['Value'], ramp.inputs['Fac'])

    # Crevice darkening with Ambient Occlusion
    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.28
    links.new(ramp.outputs['Color'], ao.inputs['Color'])

    ao_dark = mix_rgba(nt, ao.outputs['AO'], (dark_col[0] * 0.55, dark_col[1] * 0.55, dark_col[2] * 0.58, 1.0), ao.outputs['Color'])
    links.new(ao_dark, bsdf.inputs['Base Color'])

    # Roughness variation (0.68..0.92)
    rough_ramp = nodes.new('ShaderNodeMapRange')
    rough_ramp.inputs['From Min'].default_value = 0.25
    rough_ramp.inputs['From Max'].default_value = 0.75
    rough_ramp.inputs['To Min'].default_value = 0.68
    rough_ramp.inputs['To Max'].default_value = 0.92
    links.new(noise.outputs['Fac'], rough_ramp.inputs['Value'])
    links.new(rough_ramp.outputs['Result'], bsdf.inputs['Roughness'])

    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = bump_strength
    bump.inputs['Distance'].default_value = 0.025
    links.new(comb.outputs['Value'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def make_dark_basalt_mat():
    return make_weathered_stone_mat(
        'DarkBasaltPBR',
        dark_col=(0.08, 0.09, 0.10, 1.0),
        light_col=(0.28, 0.29, 0.31, 1.0),
        scale=14.0,
        bump_strength=0.38
    )


def make_obsidian_ruin_mat():
    return make_weathered_stone_mat(
        'ObsidianRuinPBR',
        dark_col=(0.04, 0.04, 0.07, 1.0),
        light_col=(0.21, 0.19, 0.28, 1.0),
        scale=11.0,
        bump_strength=0.42
    )


def make_slate_roof_mat(name='SlateRoofPBR', dark_col=(0.09, 0.13, 0.18, 1.0), light_col=(0.20, 0.27, 0.35, 1.0)):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tc = nodes.new('ShaderNodeTexCoord')
    brick = nodes.new('ShaderNodeTexBrick')
    brick.inputs['Scale'].default_value = 18.0
    brick.inputs['Mortar Size'].default_value = 0.04
    brick.inputs['Color1'].default_value = dark_col
    brick.inputs['Color2'].default_value = light_col
    brick.inputs['Mortar'].default_value = (0.04, 0.06, 0.08, 1.0)
    links.new(tc.outputs['Object'], brick.inputs['Vector'])

    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 20.0
    noise.inputs['Detail'].default_value = 6.0
    links.new(tc.outputs['Object'], noise.inputs['Vector'])

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.22
    links.new(brick.outputs['Color'], ao.inputs['Color'])

    col_final = mix_rgba(nt, 0.25, ao.outputs['Color'], (0.14, 0.19, 0.24, 1.0))
    links.new(col_final, bsdf.inputs['Base Color'])

    r_map = nodes.new('ShaderNodeMapRange')
    r_map.inputs['To Min'].default_value = 0.42
    r_map.inputs['To Max'].default_value = 0.68
    links.new(noise.outputs['Fac'], r_map.inputs['Value'])
    links.new(r_map.outputs['Result'], bsdf.inputs['Roughness'])

    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.30
    bump.inputs['Distance'].default_value = 0.02
    links.new(brick.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def make_forged_metal_mat(name='ForgedGoldPBR', col_a=(0.56, 0.38, 0.12, 1.0), col_b=(0.94, 0.76, 0.34, 1.0), rough_min=0.25, rough_max=0.48):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Metallic'].default_value = 0.94
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tc = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 24.0
    noise.inputs['Detail'].default_value = 7.0
    noise.inputs['Roughness'].default_value = 0.6
    links.new(tc.outputs['Object'], noise.inputs['Vector'])

    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.32
    ramp.color_ramp.elements[0].color = col_a
    ramp.color_ramp.elements[1].position = 0.72
    ramp.color_ramp.elements[1].color = col_b
    links.new(noise.outputs['Fac'], ramp.inputs['Fac'])

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.18
    links.new(ramp.outputs['Color'], ao.inputs['Color'])
    links.new(ao.outputs['Color'], bsdf.inputs['Base Color'])

    r_map = nodes.new('ShaderNodeMapRange')
    r_map.inputs['From Min'].default_value = 0.25
    r_map.inputs['From Max'].default_value = 0.75
    r_map.inputs['To Min'].default_value = rough_min
    r_map.inputs['To Max'].default_value = rough_max
    links.new(noise.outputs['Fac'], r_map.inputs['Value'])
    links.new(r_map.outputs['Result'], bsdf.inputs['Roughness'])

    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.18
    bump.inputs['Distance'].default_value = 0.015
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def make_forged_gold_mat():
    return make_forged_metal_mat('ForgedGoldPBR', (0.58, 0.39, 0.13, 1.0), (0.95, 0.77, 0.35, 1.0), 0.24, 0.44)


def make_forged_iron_mat():
    return make_forged_metal_mat('ForgedIronPBR', (0.14, 0.15, 0.17, 1.0), (0.34, 0.36, 0.40, 1.0), 0.32, 0.54)


def make_timber_mat():
    return make_weathered_stone_mat(
        'CharredTimberPBR',
        dark_col=(0.11, 0.07, 0.04, 1.0),
        light_col=(0.28, 0.18, 0.11, 1.0),
        scale=16.0,
        bump_strength=0.28
    )


def make_banner_cloth_mat(name='CrimsonBannerPBR', base_col=(0.56, 0.11, 0.13, 1.0), hi_col=(0.76, 0.20, 0.18, 1.0)):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    if 'Sheen Weight' in bsdf.inputs:
        bsdf.inputs['Sheen Weight'].default_value = 0.45
    links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    tc = nodes.new('ShaderNodeTexCoord')
    wave = nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.inputs['Scale'].default_value = 32.0
    wave.inputs['Distortion'].default_value = 2.4
    links.new(tc.outputs['Object'], wave.inputs['Vector'])

    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = base_col
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = hi_col
    links.new(wave.outputs['Fac'], ramp.inputs['Fac'])

    ao = nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 6
    ao.inputs['Distance'].default_value = 0.16
    links.new(ramp.outputs['Color'], ao.inputs['Color'])
    links.new(ao.outputs['Color'], bsdf.inputs['Base Color'])

    bsdf.inputs['Roughness'].default_value = 0.74
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.16
    bump.inputs['Distance'].default_value = 0.012
    links.new(wave.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def make_ember_glow_mat():
    mat = bpy.data.materials.new('BeaconEmberPBR')
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (1.0, 0.38, 0.06, 1.0)
    bsdf.inputs['Roughness'].default_value = 0.55
    if 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.36, 0.05, 1.0)
        bsdf.inputs['Emission Strength'].default_value = 2.2
    return mat


def normalize_and_ground_objects(objs, target_extent=1.68):
    """
    Center imported or kitbashed mesh objects in X/Y, scale uniformly to target_extent,
    and sit lowest Z strictly on z=0.0 so contact shadows anchor cleanly on the shadow catcher.
    """
    mesh_objs = [o for o in objs if o.type == 'MESH' and len(o.data.vertices) > 0]
    if not mesh_objs:
        return mesh_objs

    bpy.context.view_layer.update()
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for o in mesh_objs:
        mw = o.matrix_world
        for c in o.bound_box:
            wc = mw @ Vector(c)
            min_v.x = min(min_v.x, wc.x)
            min_v.y = min(min_v.y, wc.y)
            min_v.z = min(min_v.z, wc.z)
            max_v.x = max(max_v.x, wc.x)
            max_v.y = max(max_v.y, wc.y)
            max_v.z = max(max_v.z, wc.z)

    span_x = max(1e-4, max_v.x - min_v.x)
    span_y = max(1e-4, max_v.y - min_v.y)
    span_z = max(1e-4, max_v.z - min_v.z)
    scale = target_extent / max(span_x, span_y, span_z)

    cx = (min_v.x + max_v.x) * 0.5
    cy = (min_v.y + max_v.y) * 0.5
    base_z = min_v.z

    # Reparent top-level imported nodes or transform mesh objects cleanly without double scaling
    root = bpy.data.objects.new('NormalizedRoot', None)
    bpy.context.collection.objects.link(root)
    top_objs = [o for o in objs if o.parent is None]
    for o in top_objs:
        o.parent = root
    root.location = (-cx * scale, -cy * scale, -base_z * scale)
    root.scale = (scale, scale, scale)
    bpy.context.view_layer.update()
    return top_objs + [root]


def stitch_4x2_plates_preview(plates_dir, prefix, out_png_path, tile_size=1024):
    """Stitch 4x2 WebP tiles into a single downsampled (2048x1024) PNG preview sheet via bpy + numpy."""
    out_w, out_h = tile_size * 2, tile_size
    half = tile_size // 2
    canvas = np.zeros((out_h, out_w, 4), dtype=np.float32)

    for r in range(2):
        for c in range(4):
            p = os.path.join(plates_dir, f'{prefix}-r{r}-c{c}.webp')
            if not os.path.exists(p):
                continue
            img = bpy.data.images.load(p, check_existing=False)
            w, h = img.size[0], img.size[1]
            arr = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
            # Downsample 2x2 cleanly to 512x512 while preserving bottom-to-top Blender image coordinates
            ds = arr.reshape(half, 2, half, 2, 4).mean(axis=(1, 3))
            # Row 0 is TOP in world (higher V in Blender stitched image!)
            y0 = (1 - r) * half
            x0 = c * half
            canvas[y0:y0 + half, x0:x0 + half, :] = ds
            bpy.data.images.remove(img)

    out_img = bpy.data.images.new('PreviewWorldStitch', width=out_w, height=out_h, alpha=True)
    out_img.pixels.foreach_set(canvas.ravel())
    out_img.filepath_raw = out_png_path
    out_img.file_format = 'PNG'
    out_img.save()
    bpy.data.images.remove(out_img)


def build_sprite_contact_sheet(sprites_dir, kinds, out_png_path, cell_px=256):
    """Build a 4x3 PNG contact sheet of rendered 256x256 sprites over dark prestige map slate."""
    cols, rows = 4, 3
    sheet_w, sheet_h = cols * cell_px, rows * cell_px
    sheet = np.zeros((sheet_h, sheet_w, 4), dtype=np.float32)
    # Dark slate studio background so light highlights & dark contact shadows both inspect cleanly
    sheet[:, :, 0] = 0.085
    sheet[:, :, 1] = 0.105
    sheet[:, :, 2] = 0.130
    sheet[:, :, 3] = 1.0

    # Subtle 2px divider grid
    for gx in range(1, cols):
        sheet[:, gx * cell_px - 1:gx * cell_px + 1, :3] = 0.22
    for gy in range(1, rows):
        sheet[gy * cell_px - 1:gy * cell_px + 1, :, :3] = 0.22

    for idx, kind in enumerate(kinds[:cols * rows]):
        p = os.path.join(sprites_dir, f'{kind}.png')
        if not os.path.exists(p):
            continue
        img = bpy.data.images.load(p, check_existing=False)
        w, h = img.size[0], img.size[1]
        arr = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
        row_top = idx // cols
        col = idx % cols
        # In Blender bottom-to-top pixels, visual top row is row_top=0 -> bottom slice index (rows-1-row_top)
        y0 = (rows - 1 - row_top) * cell_px
        x0 = col * cell_px
        alpha = arr[:, :, 3:4]
        bg = sheet[y0:y0 + h, x0:x0 + w, :3]
        sheet[y0:y0 + h, x0:x0 + w, :3] = arr[:, :, :3] * alpha + bg * (1.0 - alpha)
        bpy.data.images.remove(img)

    out_img = bpy.data.images.new('SpritePreviewSheet', width=sheet_w, height=sheet_h, alpha=True)
    out_img.pixels.foreach_set(sheet.ravel())
    out_img.filepath_raw = out_png_path
    out_img.file_format = 'PNG'
    out_img.save()
    bpy.data.images.remove(out_img)

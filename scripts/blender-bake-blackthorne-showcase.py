"""
Stage 2 & 4 Offline Blender 5.3 Cycles (AgX) Studio Baker for The Black Warrant Showcase:
  - Builds a watertight, multi-part Blackthorne Keep 3D architectural model with separately named parts:
      CurtainWalls, ObsidianDonjon, GatehousePortcullis, GreatHallLancets,
      WatchBraziers, BlackBannerStandards, SlateRoofs, AlpineCragBase
  - Bakes Pure-2D RGBA static assets (ZERO runtime GLB/WebGL):
      1. assets/showcase/blackthorne-turntable-24.webp  (2400x1600, 6x4 = 24 angles, 360 deg RGBA)
      2. assets/showcase/blackthorne-hero-lit.webp      (1280x800, illuminated braziers & lancets RGBA)
      3. assets/showcase/blackthorne-hero-unlit.webp    (1280x800, cold moonlit unlit state RGBA)
      4. assets/showcase/great-hall-cockpit-frame.png   (1600x900, transparent lancet panes RGBA)
      5. assets/showcase/widows-notch-ruin.webp         (1024x768, shattered basalt bridge ruin RGBA)
  - Stitches visual-inspection preview contact sheet for mandatory review gate.
"""

import os
import sys
import math
import time
import tempfile
import bpy
import bmesh
import numpy as np

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from blender_studio_lib import (
    clear_scene,
    mix_rgba,
    setup_agx_studio,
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
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT_DIR = os.path.join(ROOT_DIR, 'assets', 'showcase')
os.makedirs(OUT_DIR, exist_ok=True)
PREVIEW_PATH = os.environ.get(
    'BW_SHOWCASE_PREVIEW',
    os.path.join(tempfile.gettempdir(), 'preview_blackthorne_turntable.png')
)
os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)


def add_box(bm, loc, size, rot_z=0.0, rot_x=0.0, rot_y=0.0):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    cx, sx = math.cos(rot_x), math.sin(rot_x)
    cy, sy = math.cos(rot_y), math.sin(rot_y)
    cz, sz = math.cos(rot_z), math.sin(rot_z)
    for v in ret['verts']:
        x = v.co.x * size[0]
        y = v.co.y * size[1]
        z = v.co.z * size[2]
        if rot_x:
            y, z = y * cx - z * sx, y * sx + z * cx
        if rot_y:
            x, z = x * cy + z * sy, -x * sy + z * cy
        if rot_z:
            x, y = x * cz - y * sz, x * sz + y * cz
        v.co.x = x + loc[0]
        v.co.y = y + loc[1]
        v.co.z = z + loc[2]


def add_cyl(bm, loc, r_bot, r_top, depth, segs=10):
    ret = bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r_bot,
        radius2=max(0.03, r_top),
        depth=depth,
    )
    for v in ret['verts']:
        v.co.x += loc[0]
        v.co.y += loc[1]
        v.co.z += loc[2]


def add_gable_roof(bm, loc, width, length, height, rot_z=0.0):
    hw, hl = width * 0.5, length * 0.5
    pts = [
        (-hw, -hl, 0.0), (hw, -hl, 0.0), (hw, hl, 0.0), (-hw, hl, 0.0),
        (0.0, -hl, height), (0.0, hl, height)
    ]
    cz, sz = math.cos(rot_z), math.sin(rot_z)
    vs = []
    for px, py, pz in pts:
        rx = px * cz - py * sz + loc[0]
        ry = px * sz + py * cz + loc[1]
        rz = pz + loc[2]
        vs.append(bm.verts.new((rx, ry, rz)))
    bm.faces.new((vs[0], vs[1], vs[4]))
    bm.faces.new((vs[2], vs[3], vs[5]))
    bm.faces.new((vs[0], vs[4], vs[5], vs[3]))
    bm.faces.new((vs[1], vs[2], vs[5], vs[4]))
    bm.faces.new((vs[0], vs[3], vs[2], vs[1]))


def make_obj(name, bm, mat, bevel_w=0.007):
    mesh = bpy.data.meshes.new(name + 'Mesh')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if bevel_w > 0:
        apply_bevel(obj, width=bevel_w, segments=2)
    return obj


def make_lancet_glass_mat(lit=True):
    mat = bpy.data.materials.new('GreatHallLancetMat')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Base Color'].default_value = (0.95, 0.56, 0.18, 1.0) if lit else (0.08, 0.12, 0.18, 1.0)
    bsdf.inputs['Roughness'].default_value = 0.22
    if 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = (1.0, 0.54, 0.16, 1.0) if lit else (0.02, 0.04, 0.07, 1.0)
        bsdf.inputs['Emission Strength'].default_value = 5.5 if lit else 0.15
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def make_alpine_rock_mat():
    mat = bpy.data.materials.new('AlpineBasaltCragMat')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    geom = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geom.outputs['Normal'], sep.inputs['Vector'])

    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 7.5
    noise.inputs['Detail'].default_value = 8.0
    nt.links.new(geom.outputs['Position'], noise.inputs['Vector'])

    # Upward faces collect frost/snow dust, cliff sides stay dark weathered basalt
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.62
    mr.inputs['From Max'].default_value = 0.94
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])

    rock = mix_rgba(nt, noise.outputs['Fac'], (0.055, 0.06, 0.072, 1.0), (0.14, 0.145, 0.16, 1.0))
    snow_mix = mix_rgba(nt, mr.outputs['Result'], rock, (0.64, 0.69, 0.76, 1.0))
    nt.links.new(snow_mix, bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.84

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.45
    bump.inputs['Distance'].default_value = 0.06
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def build_blackthorne_keep():
    basalt_mat = make_dark_basalt_mat()
    stone_mat = make_weathered_stone_mat('BlackthorneKeepStone', dark_col=(0.07, 0.075, 0.085, 1.0), light_col=(0.24, 0.23, 0.22, 1.0))
    roof_mat = make_slate_roof_mat('BlackthorneSlateRoof', dark_col=(0.06, 0.085, 0.12, 1.0), light_col=(0.30, 0.35, 0.42, 1.0))
    iron_mat = make_forged_iron_mat()
    gold_mat = make_forged_gold_mat()
    banner_mat = make_banner_cloth_mat('BlackBannerCloth', base_col=(0.06, 0.06, 0.075, 1.0), hi_col=(0.22, 0.18, 0.10, 1.0))
    lancet_mat = make_lancet_glass_mat(lit=True)
    ember_mat = make_ember_glow_mat()
    rock_mat = make_alpine_rock_mat()

    # 1. AlpineCragBase (watertight perched granite/basalt outcrop)
    bm_crag = bmesh.new()
    add_cyl(bm_crag, (0.0, 0.15, -0.58), 3.35, 2.75, 1.25, segs=12)
    add_box(bm_crag, (0.0, 0.65, -0.42), (3.4, 2.1, 1.35), rot_z=0.14)
    add_box(bm_crag, (-1.85, -0.4, -0.70), (1.8, 1.6, 0.95), rot_z=-0.38)
    add_box(bm_crag, (1.95, 0.25, -0.68), (1.7, 1.7, 1.05), rot_z=0.44)
    # Stone approach ramp at South Gatehouse (-Y)
    add_box(bm_crag, (0.0, -2.55, -0.35), (1.15, 1.55, 0.55), rot_x=0.22)
    make_obj('AlpineCragBase', bm_crag, rock_mat, bevel_w=0.007)

    # 2. CurtainWalls (outer polygonal basalt defensive ring + corner bastions + battlements)
    bm_wall = bmesh.new()
    # South curtain flanking gatehouse, North sheer stern wall, West & East flanks
    add_box(bm_wall, (-1.28, -1.75, 0.45), (1.55, 0.42, 1.15))
    add_box(bm_wall, (1.28, -1.75, 0.45), (1.55, 0.42, 1.15))
    add_box(bm_wall, (0.0, 1.85, 0.68), (3.95, 0.48, 1.62))  # Tall North Cliff stern wall
    add_box(bm_wall, (-1.95, 0.05, 0.55), (0.44, 3.65, 1.35))  # West rampart
    add_box(bm_wall, (1.95, 0.05, 0.55), (0.44, 3.65, 1.35))   # East Exchange flank (distinct buttresses)
    # East Exchange stepped stone buttresses (asymmetric vs West!)
    for by in (-1.0, 0.0, 1.0):
        add_box(bm_wall, (2.25, by, 0.35), (0.32, 0.38, 1.05))
    # West steep watch-gallery overhang
    add_box(bm_wall, (-2.22, 0.35, 0.85), (0.28, 1.45, 0.55))
    # Corner octagonal towers
    corners = [(-1.95, -1.75, 1.65), (1.95, -1.75, 1.65), (-1.95, 1.85, 2.05), (1.95, 1.85, 2.05)]
    for cx, cy, ch in corners:
        add_cyl(bm_wall, (cx, cy, ch * 0.42), 0.52, 0.46, ch, segs=8)
    # Battlement merlons
    for mx in (-1.45, -1.0, 1.0, 1.45):
        add_box(bm_wall, (mx, -1.92, 1.12), (0.24, 0.16, 0.24))
    for my in (-1.1, -0.5, 0.1, 0.7, 1.3):
        add_box(bm_wall, (-2.12, my, 1.30), (0.16, 0.26, 0.24))
        add_box(bm_wall, (2.12, my, 1.30), (0.16, 0.26, 0.24))
    make_obj('CurtainWalls', bm_wall, basalt_mat, bevel_w=0.007)

    # 3. ObsidianDonjon (central soaring Great Hall + Sovereign Keep + North Watch-Spire)
    bm_keep = bmesh.new()
    # Main Great Hall & Donjon body
    add_box(bm_keep, (0.0, 0.25, 1.25), (2.15, 1.75, 2.55))
    # North stern watch-spire rising above the keep
    add_cyl(bm_keep, (0.0, 1.18, 2.15), 0.58, 0.50, 3.65, segs=8)
    # South twin Gatehouse towers framing the portcullis arch
    add_cyl(bm_keep, (-0.58, -1.85, 0.92), 0.44, 0.40, 1.95, segs=8)
    add_cyl(bm_keep, (0.58, -1.85, 0.92), 0.44, 0.40, 1.95, segs=8)
    add_box(bm_keep, (0.0, -1.85, 1.32), (1.15, 0.52, 0.78))  # Gatehouse bridge & machicolation
    # Inner courtyard hall wing on East flank
    add_box(bm_keep, (1.18, -0.35, 0.78), (0.95, 1.35, 1.45))
    make_obj('ObsidianDonjon', bm_keep, stone_mat, bevel_w=0.007)

    # 4. SlateRoofs (pitched alpine dark-slate roofs dusted with snow)
    bm_roof = bmesh.new()
    add_gable_roof(bm_roof, (0.0, 0.25, 2.52), 2.32, 1.92, 1.05, rot_z=0.0)
    add_gable_roof(bm_roof, (1.18, -0.35, 1.50), 1.08, 1.48, 0.56, rot_z=0.0)
    # Conical octagonal spire caps
    add_cyl(bm_roof, (0.0, 1.18, 4.45), 0.62, 0.04, 1.12, segs=8)
    for cx, cy, ch in corners:
        add_cyl(bm_roof, (cx, cy, ch * 0.92 + 0.34), 0.56, 0.04, 0.72, segs=8)
    add_cyl(bm_roof, (-0.58, -1.85, 2.18), 0.46, 0.04, 0.60, segs=8)
    add_cyl(bm_roof, (0.58, -1.85, 2.18), 0.46, 0.04, 0.60, segs=8)
    make_obj('SlateRoofs', bm_roof, roof_mat, bevel_w=0.006)

    # 5. GreatHallLancets (tall Gothic lancet windows glowing warm amber on South, East, West & Spire)
    bm_win = bmesh.new()
    # Triple South Great Hall Lancets (matching Cockpit Interior view!)
    for wx, wh in ((-0.52, 0.92), (0.0, 1.12), (0.52, 0.92)):
        add_box(bm_win, (wx, -0.64, 1.82), (0.24, 0.08, wh))
    # East & West hall lancets
    for wy in (-0.15, 0.45):
        add_box(bm_win, (-1.09, wy, 1.80), (0.08, 0.22, 0.76))
        add_box(bm_win, (1.09, wy, 1.80), (0.08, 0.22, 0.76))
    # North watch-spire lantern slits
    for angle in (0.0, math.pi * 0.5, math.pi, math.pi * 1.5):
        add_box(bm_win, (math.sin(angle) * 0.53, 1.18 + math.cos(angle) * 0.53, 3.45), (0.14, 0.14, 0.42))
    lancet_obj = make_obj('GreatHallLancets', bm_win, lancet_mat, bevel_w=0.0)

    # 6. GatehousePortcullis & Iron Fixtures
    bm_iron = bmesh.new()
    add_box(bm_iron, (0.0, -1.88, 0.45), (0.72, 0.14, 0.95))
    # Iron brazier bowls at gatehouse, battlements & north spire
    brazier_pts = [
        (-0.88, -2.05, 1.05), (0.88, -2.05, 1.05),
        (-1.95, -1.75, 1.56), (1.95, -1.75, 1.56),
        (-1.95, 1.85, 1.92), (1.95, 1.85, 1.92),
        (0.0, 1.18, 3.85), (0.0, -1.85, 1.78)
    ]
    for bx, by, bz in brazier_pts:
        add_cyl(bm_iron, (bx, by, bz), 0.11, 0.15, 0.16, segs=8)
    make_obj('GatehousePortcullis', bm_iron, iron_mat, bevel_w=0.004)

    # 7. WatchBraziers (glowing fire bowls + warm point lights toggled for lit/unlit passes)
    bm_emb = bmesh.new()
    brazier_lights = []
    for idx_b, (bx, by, bz) in enumerate(brazier_pts):
        add_cyl(bm_emb, (bx, by, bz + 0.08), 0.10, 0.06, 0.09, segs=8)
        ld = bpy.data.lights.new(f'KeepBrazierLight_{idx_b}', type='POINT')
        ld.energy = 28.0 if idx_b < 2 or idx_b == 6 else 18.0
        ld.color = (1.0, 0.52, 0.18)
        ld.shadow_soft_size = 0.22
        lo = bpy.data.objects.new(ld.name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = (bx, by, bz + 0.28)
        brazier_lights.append(lo)
    # Warm interior Great Hall spill light
    hl = bpy.data.lights.new('GreatHallSpill', type='POINT')
    hl.energy = 42.0
    hl.color = (1.0, 0.56, 0.22)
    hl.shadow_soft_size = 0.45
    hlo = bpy.data.objects.new(hl.name, hl)
    bpy.context.collection.objects.link(hlo)
    hlo.location = (0.0, -0.95, 1.82)
    brazier_lights.append(hlo)
    brazier_obj = make_obj('WatchBraziers', bm_emb, ember_mat, bevel_w=0.0)

    # 8. BlackBannerStandards (gold-trimmed obsidian banners flying from spire & gatehouse)
    bm_ban = bmesh.new()
    bm_pole = bmesh.new()
    for px, py, pz, bw in ((0.0, 1.18, 5.05, 0.42), (-0.58, -1.85, 2.58, 0.28), (0.58, -1.85, 2.58, 0.28)):
        add_cyl(bm_pole, (px, py, pz + 0.28), 0.032, 0.03, 0.85, segs=6)
        add_box(bm_ban, (px + bw * 0.5, py, pz + 0.45), (bw, 0.03, 0.46), rot_z=0.14)
    make_obj('BlackBannerPoles', bm_pole, gold_mat, bevel_w=0.0)
    make_obj('BlackBannerStandards', bm_ban, banner_mat, bevel_w=0.0)

    return lancet_obj, brazier_obj, brazier_lights


def setup_keep_lights():
    # Crisp cold alpine twilight NW key light + cool blue sky rim fill
    sun_d = bpy.data.lights.new('AlpineKeySun', type='SUN')
    sun_d.energy = 2.85
    sun_d.color = (0.76, 0.84, 0.98)
    sun_d.angle = math.radians(3.5)
    sun_o = bpy.data.objects.new('AlpineKeySun', sun_d)
    bpy.context.collection.objects.link(sun_o)
    sun_o.rotation_euler = (math.radians(58), math.radians(12), math.radians(-38))

    rim_d = bpy.data.lights.new('AlpineRimSun', type='SUN')
    rim_d.energy = 1.15
    rim_d.color = (0.52, 0.68, 0.94)
    rim_o = bpy.data.objects.new('AlpineRimSun', rim_d)
    bpy.context.collection.objects.link(rim_o)
    rim_o.rotation_euler = (math.radians(42), math.radians(-18), math.radians(148))

    world = bpy.context.scene.world
    if world and world.node_tree:
        bg = world.node_tree.nodes.get('Background')
        if bg:
            bg.inputs['Color'].default_value = (0.045, 0.06, 0.09, 1.0)
            bg.inputs['Strength'].default_value = 0.42
    return sun_o, rim_o


def aim_camera(cam_obj, loc, target=(0.0, 0.0, 1.25)):
    cam_obj.location = loc
    dx = target[0] - loc[0]
    dy = target[1] - loc[1]
    dz = target[2] - loc[2]
    dist_xy = math.hypot(dx, dy)
    pitch = math.atan2(dz, dist_xy) + math.pi * 0.5
    yaw = math.atan2(dy, dx) - math.pi * 0.5
    cam_obj.rotation_euler = (pitch, 0.0, yaw)


def load_rgba_array(filepath):
    img = bpy.data.images.load(filepath, check_existing=False)
    w, h = img.size[0], img.size[1]
    arr = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    bpy.data.images.remove(img)
    return arr


def save_rgba_array(arr, filepath, fmt='WEBP', quality=86):
    h, w, _ = arr.shape
    img = bpy.data.images.new('OutSheet', width=w, height=h, alpha=True)
    img.pixels.foreach_set(arr.ravel())
    img.filepath_raw = filepath
    img.file_format = fmt
    scene = bpy.context.scene
    scene.render.image_settings.file_format = fmt
    scene.render.image_settings.color_mode = 'RGBA'
    if fmt == 'WEBP':
        scene.render.image_settings.quality = quality
    img.save_render(filepath=filepath, scene=scene)
    bpy.data.images.remove(img)


def render_blackthorne_assets():
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=True, fmt='PNG', quality=90, contrast_look=True)
    scene = bpy.context.scene
    scene.render.film_transparent = True

    lancet_obj, brazier_obj, brazier_lights = build_blackthorne_keep()
    sun_o, rim_o = setup_keep_lights()

    cam_d = bpy.data.cameras.new('ShowcaseCam')
    cam_d.lens = 48.0
    cam_o = bpy.data.objects.new('ShowcaseCam', cam_d)
    bpy.context.collection.objects.link(cam_o)
    scene.camera = cam_o

    # 1. Bake Hero LIT plate (1280x800, 3/4 South-West iconic silhouette)
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 800
    scene.cycles.samples = 28
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 88
    aim_camera(cam_o, (-6.2, -7.8, 4.35), (0.0, 0.15, 1.35))
    lit_path = os.path.join(OUT_DIR, 'blackthorne-hero-lit.webp')
    scene.render.filepath = lit_path
    bpy.ops.render.render(write_still=True)

    # 2. Bake Hero UNLIT dark frost-pool plate (same exact camera, braziers & hearth extinguished!)
    unlit_mat = make_lancet_glass_mat(lit=False)
    orig_lancet_mat = lancet_obj.data.materials[0]
    lancet_obj.data.materials[0] = unlit_mat
    brazier_obj.hide_render = True
    saved_energies = [l.data.energy for l in brazier_lights]
    for l in brazier_lights:
        l.data.energy = 0.0
    sun_o.data.energy = 1.15
    rim_o.data.energy = 0.85
    unlit_path = os.path.join(OUT_DIR, 'blackthorne-hero-unlit.webp')
    scene.render.filepath = unlit_path
    bpy.ops.render.render(write_still=True)

    # Restore lit state for 24-angle 360-degree turntable atlas
    lancet_obj.data.materials[0] = orig_lancet_mat
    brazier_obj.hide_render = False
    for l, en in zip(brazier_lights, saved_energies):
        l.data.energy = en
    sun_o.data.energy = 2.85
    rim_o.data.energy = 1.15

    # 3. Render 24-angle 360-degree studio turntable (400x400 per frame -> 2400x1600 6x4 sheet!)
    cols, rows = 6, 4
    fw, fh = 400, 400
    sheet = np.zeros((rows * fh, cols * fw, 4), dtype=np.float32)
    scene.render.resolution_x = fw
    scene.render.resolution_y = fh
    scene.cycles.samples = 16
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'

    tmp_frame = os.path.join(tempfile.gettempdir(), 'bw_tt_frame.png')
    radius = 9.4
    cam_z = 4.25
    for idx in range(24):
        # Start at West profile (-X), orbit counter-clockwise through South Front (-Y), East (+X), North Rear (+Y)
        theta = -math.pi + (idx / 24.0) * (2.0 * math.pi)
        cx = math.cos(theta) * radius
        cy = math.sin(theta) * radius
        aim_camera(cam_o, (cx, cy, cam_z), (0.0, 0.1, 1.35))
        scene.render.filepath = tmp_frame
        bpy.ops.render.render(write_still=True)
        frame = load_rgba_array(tmp_frame)
        r = idx // cols
        c = idx % cols
        # Place row 0 at top of final image (Blender pixel array origin is bottom-left)
        y0 = (rows - 1 - r) * fh
        sheet[y0:y0 + fh, c * fw:(c + 1) * fw, :] = frame

    tt_path = os.path.join(OUT_DIR, 'blackthorne-turntable-24.webp')
    save_rgba_array(sheet, tt_path, fmt='WEBP', quality=86)
    return sheet


def render_great_hall_cockpit_frame():
    """
    Build the seated Sovereign Great Hall War-Table Cockpit frame with TRUE transparent
    Gothic lancet windows so live exterior Canvas2D ocean/highlands render cleanly through the glass!
    """
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=True, fmt='PNG', quality=95, contrast_look=True)
    scene = bpy.context.scene
    scene.render.film_transparent = True
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'

    stone_mat = make_weathered_stone_mat('HallBasaltStone', dark_col=(0.06, 0.06, 0.07, 1.0), light_col=(0.18, 0.16, 0.15, 1.0))
    oak_mat = make_timber_mat()
    brass_mat = make_forged_gold_mat()
    iron_mat = make_forged_iron_mat()
    ember_mat = make_ember_glow_mat()

    # 1. Surrounding Stone Wall with 3 wide OPEN Gothic Lancet Window Cutouts (true alpha holes!)
    bm_wall = bmesh.new()
    # Left & right outer stone walls framing the viewport
    add_box(bm_wall, (-3.75, 2.2, 0.8), (1.85, 0.65, 4.6))
    add_box(bm_wall, (3.75, 2.2, 0.8), (1.85, 0.65, 4.6))
    # Upper vaulted stone lintel & lower sill wall
    add_box(bm_wall, (0.0, 2.2, 2.65), (9.2, 0.65, 1.35))
    add_box(bm_wall, (0.0, 2.2, -1.35), (9.2, 0.72, 1.35))
    # Two slim sculpted Gothic stone mullions dividing the triple lancet (leaving huge clear sightline!)
    add_box(bm_wall, (-1.18, 2.2, 0.7), (0.20, 0.42, 3.05))
    add_box(bm_wall, (1.18, 2.2, 0.7), (0.20, 0.42, 3.05))
    # Gothic pointed arch spandrel wedges at top of each lancet
    for ax in (-2.0, 0.0, 2.0):
        add_box(bm_wall, (ax - 0.58, 2.2, 1.88), (0.68, 0.46, 0.52), rot_y=0.45)
        add_box(bm_wall, (ax + 0.58, 2.2, 1.88), (0.68, 0.46, 0.52), rot_y=-0.45)
    # Stone window sill ledge
    add_box(bm_wall, (0.0, 2.05, -0.62), (5.8, 0.55, 0.16))
    make_obj('GreatHallStoneArch', bm_wall, stone_mat, bevel_w=0.007)

    # 2. Carved Dark-Oak Sovereign War-Table Desk across lower foreground
    bm_desk = bmesh.new()
    add_box(bm_desk, (0.0, 0.55, -0.98), (5.4, 1.45, 0.24))
    add_box(bm_desk, (0.0, 1.15, -0.82), (5.2, 0.24, 0.16))  # Raised beveled map lip
    # Recessed angled instrument console pods on left, center, and right
    add_box(bm_desk, (-1.28, 0.65, -0.80), (0.92, 0.58, 0.16), rot_x=-0.32)
    add_box(bm_desk, (0.0, 0.68, -0.80), (0.86, 0.56, 0.16), rot_x=-0.32)
    add_box(bm_desk, (1.28, 0.65, -0.80), (0.92, 0.58, 0.16), rot_x=-0.32)
    make_obj('SovereignWarTableOak', bm_desk, oak_mat, bevel_w=0.007)

    # 3. Hammered Brass Instrument Bezels & Trims (functional dials overlay right inside these rings!)
    bm_brass = bmesh.new()
    for bx in (-1.28, 0.0, 1.28):
        add_cyl(bm_brass, (bx, 0.66, -0.71), 0.25, 0.23, 0.05, segs=24)
    # Decorative brass corner plates on table edge
    add_box(bm_brass, (-2.15, 0.35, -0.85), (0.36, 0.18, 0.04))
    add_box(bm_brass, (2.15, 0.35, -0.85), (0.36, 0.18, 0.04))
    make_obj('WarTableBrassTrim', bm_brass, brass_mat, bevel_w=0.004)

    # 4. Iron Wall Sconces & Warm Candlelight Flames framing left & right piers
    bm_iron = bmesh.new()
    bm_flame = bmesh.new()
    for sx in (-2.72, 2.72):
        add_box(bm_iron, (sx, 1.85, 0.52), (0.14, 0.24, 0.45))
        add_cyl(bm_iron, (sx, 1.70, 0.72), 0.08, 0.11, 0.14, segs=8)
        add_cyl(bm_flame, (sx, 1.70, 0.84), 0.06, 0.03, 0.12, segs=8)
        ld = bpy.data.lights.new(f'HallSconce_{sx}', type='POINT')
        ld.energy = 32.0
        ld.color = (1.0, 0.56, 0.22)
        ld.shadow_soft_size = 0.25
        lo = bpy.data.objects.new(ld.name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = (sx * 0.9, 1.45, 0.85)
    # Warm overhead hearth/chandelier fill illuminating the oak War-Table
    hl = bpy.data.lights.new('TableWarmLight', type='AREA')
    hl.energy = 48.0
    hl.size = 2.4
    hl.color = (1.0, 0.68, 0.38)
    hlo = bpy.data.objects.new('TableWarmLight', hl)
    bpy.context.collection.objects.link(hlo)
    hlo.location = (0.0, -0.25, 1.35)
    hlo.rotation_euler = (math.radians(42), 0.0, 0.0)
    # Subtle cold alpine blue rim light from outside the lancet windows
    bl = bpy.data.lights.new('WindowBlueRim', type='AREA')
    bl.energy = 26.0
    bl.size = 3.6
    bl.color = (0.56, 0.74, 0.98)
    blo = bpy.data.objects.new('WindowBlueRim', bl)
    bpy.context.collection.objects.link(blo)
    blo.location = (0.0, 2.85, 0.65)
    blo.rotation_euler = (math.radians(-92), 0.0, 0.0)

    make_obj('HallIronSconces', bm_iron, iron_mat, bevel_w=0.004)
    make_obj('HallSconceFlames', bm_flame, ember_mat, bevel_w=0.0)

    cam_d = bpy.data.cameras.new('CockpitCam')
    cam_d.lens = 26.0
    cam_o = bpy.data.objects.new('CockpitCam', cam_d)
    bpy.context.collection.objects.link(cam_o)
    cam_o.location = (0.0, -1.65, 0.16)
    cam_o.rotation_euler = (math.radians(85.5), 0.0, 0.0)
    scene.camera = cam_o

    out_png = os.path.join(OUT_DIR, 'great-hall-cockpit-frame.png')
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    return out_png


def render_widows_notch_ruin():
    """
    Stage 4 Landmark: The Condemned Shattered Bridge & Seal-Gate Ruin of Widow's Notch.
    Exposed masonry ribs, collapsed bridge deck, broken basalt piers, iron seal-gate, alpine snowdrift.
    """
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=True, fmt='WEBP', quality=88, contrast_look=True)
    scene = bpy.context.scene
    scene.render.film_transparent = True
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 768

    ruin_mat = make_obsidian_ruin_mat()
    stone_mat = make_weathered_stone_mat('WidowNotchStone', dark_col=(0.08, 0.085, 0.095, 1.0), light_col=(0.26, 0.25, 0.23, 1.0))
    iron_mat = make_forged_iron_mat()
    timber_mat = make_timber_mat()

    bm = bmesh.new()
    # Two massive shattered basalt bridge piers leaning at dramatic angles
    add_box(bm, (-2.05, 0.1, 0.35), (1.35, 1.25, 2.35), rot_z=0.14, rot_y=0.08)
    add_box(bm, (2.15, -0.15, 0.25), (1.42, 1.30, 2.15), rot_z=-0.18, rot_y=-0.11)
    # Collapsed fractured deck slabs dipping into central chasm
    add_box(bm, (-0.95, 0.05, 1.15), (1.45, 1.05, 0.26), rot_y=0.34, rot_z=0.08)
    add_box(bm, (1.05, -0.05, 0.92), (1.35, 1.02, 0.24), rot_y=-0.42, rot_z=-0.06)
    # Exposed masonry arch ribs sticking out of the torn gap
    for ry in (-0.38, 0.0, 0.38):
        add_box(bm, (-0.35, ry, 0.72), (0.62, 0.14, 0.18), rot_y=0.52)
        add_box(bm, (0.45, ry, 0.58), (0.58, 0.14, 0.18), rot_y=-0.58)
    # Broken watch-gate arch on West abutment + scattered rubble blocks
    add_box(bm, (-2.05, -0.45, 1.85), (0.45, 0.42, 1.35), rot_y=0.09)
    add_box(bm, (-2.05, 0.55, 1.65), (0.45, 0.42, 1.05), rot_y=-0.06)
    for rx, ry, rs in ((-0.2, 0.4, 0.38), (0.35, -0.35, 0.34), (-0.75, -0.55, 0.42), (0.95, 0.52, 0.36)):
        add_box(bm, (rx, ry, -0.52), (rs, rs * 0.85, rs * 0.7), rot_z=rx * 1.4, rot_x=ry)
    make_obj('WidowsNotchMasonry', bm, stone_mat, bevel_w=0.007)

    # Torn jagged obsidian crags holding the abutments
    bm_crag = bmesh.new()
    add_cyl(bm_crag, (-2.35, 0.15, -0.65), 1.45, 1.05, 1.15, segs=7)
    add_cyl(bm_crag, (2.45, -0.2, -0.72), 1.50, 1.10, 1.05, segs=7)
    make_obj('WidowsNotchCrags', bm_crag, ruin_mat, bevel_w=0.007)

    # Condemned Iron Seal-Gate bars & broken barricade beams
    bm_iron = bmesh.new()
    for ib in (-0.3, -0.1, 0.1, 0.3):
        add_cyl(bm_iron, (-1.82, ib, 1.52), 0.035, 0.032, 1.05, segs=6)
    add_box(bm_iron, (-1.82, 0.0, 1.45), (0.08, 0.92, 0.09), rot_x=0.18)
    make_obj('WidowsNotchIronSeal', bm_iron, iron_mat, bevel_w=0.003)

    bm_tim = bmesh.new()
    add_box(bm_tim, (-1.55, 0.12, 1.25), (0.14, 1.15, 0.14), rot_z=0.25, rot_x=0.14)
    add_box(bm_tim, (1.55, -0.18, 1.08), (0.14, 1.05, 0.14), rot_z=-0.32, rot_y=0.22)
    make_obj('WidowsNotchTimber', bm_tim, timber_mat, bevel_w=0.004)

    setup_keep_lights()
    cam_d = bpy.data.cameras.new('RuinCam')
    cam_d.lens = 44.0
    cam_o = bpy.data.objects.new('RuinCam', cam_d)
    bpy.context.collection.objects.link(cam_o)
    aim_camera(cam_o, (-2.2, -7.2, 2.85), (0.0, 0.0, 0.65))
    scene.camera = cam_o

    out_webp = os.path.join(OUT_DIR, 'widows-notch-ruin.webp')
    scene.render.filepath = out_webp
    bpy.ops.render.render(write_still=True)
    return out_webp


def main():
    t0 = time.time()
    tt_sheet = render_blackthorne_assets()
    cockpit_png = render_great_hall_cockpit_frame()
    ruin_webp = render_widows_notch_ruin()

    # Build a 1200x800 visual inspection contact sheet (Turntable sample + Great Hall frame + Widow's Notch ruin)
    preview = np.zeros((800, 1200, 4), dtype=np.float32)
    # Dark charcoal backdrop for visual review
    preview[:, :, 0] = 0.07
    preview[:, :, 1] = 0.08
    preview[:, :, 2] = 0.10
    preview[:, :, 3] = 1.0

    # Top row: 3 turntable angles (West idx 0, Front idx 6, Rear idx 18) at 400x400 each
    for slot, idx in enumerate((0, 6, 18)):
        r = idx // 6
        c = idx % 6
        y0 = (3 - r) * 400
        tile = tt_sheet[y0:y0 + 400, c * 400:(c + 1) * 400, :]
        alpha = tile[:, :, 3:4]
        preview[400:800, slot * 400:(slot + 1) * 400, :3] = (
            tile[:, :, :3] * alpha + preview[400:800, slot * 400:(slot + 1) * 400, :3] * (1.0 - alpha)
        )

    # Bottom-left: Great Hall Cockpit frame (downsampled to 600x337)
    ck = load_rgba_array(cockpit_png)
    ck_s = ck[::3, ::3, :][:300, :533, :]
    a_ck = ck_s[:, :, 3:4]
    preview[50:50 + ck_s.shape[0], 30:30 + ck_s.shape[1], :3] = (
        ck_s[:, :, :3] * a_ck + np.array([0.12, 0.24, 0.42]) * (1.0 - a_ck)
    )

    # Bottom-right: Widow's Notch ruin (downsampled to 512x384)
    rn = load_rgba_array(ruin_webp)
    rn_s = rn[::2, ::2, :][:384, :512, :]
    a_rn = rn_s[:, :, 3:4]
    preview[8:8 + rn_s.shape[0], 640:640 + rn_s.shape[1], :3] = (
        rn_s[:, :, :3] * a_rn + preview[8:8 + rn_s.shape[0], 640:640 + rn_s.shape[1], :3] * (1.0 - a_rn)
    )

    save_rgba_array(preview, PREVIEW_PATH, fmt='PNG')
    print(f'BLACKTHORNE_SHOWCASE_BAKED in {time.time() - t0:.1f}s -> {OUT_DIR} & {PREVIEW_PATH}')


if __name__ == '__main__':
    main()

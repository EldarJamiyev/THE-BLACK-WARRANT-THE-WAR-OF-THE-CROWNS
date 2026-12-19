"""
Stage 5 Offline Blender 5.3 Cycles (AgX) Baker for 4 Northern Highland Frontier Props:
  1. assets/sprites/props/frontier/black-pine-bough.webp        (512x512 RGBA)
  2. assets/sprites/props/frontier/basalt-boundary-pillar.webp  (512x512 RGBA)
  3. assets/sprites/props/frontier/frontier-cairn-cluster.webp  (512x512 RGBA)
  4. assets/sprites/props/frontier/watch-brazier-heather.webp   (512x512 RGBA)
Plus visual-inspection contact sheet for mandatory review gate.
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
    make_dark_basalt_mat,
    make_weathered_stone_mat,
    make_timber_mat,
    make_forged_iron_mat,
    make_ember_glow_mat,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
OUT_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'props', 'frontier')
os.makedirs(OUT_DIR, exist_ok=True)
PREVIEW_PATH = os.environ.get(
    'BW_PROPS_PREVIEW',
    os.path.join(tempfile.gettempdir(), 'preview_frontier_props.png')
)
os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)


def add_box(bm, loc, size, rot_z=0.0, rot_x=0.0, rot_y=0.0):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    cx, sx = math.cos(rot_x), math.sin(rot_x)
    cy, sy = math.cos(rot_y), math.sin(rot_y)
    cz, sz = math.cos(rot_z), math.sin(rot_z)
    for v in ret['verts']:
        x, y, z = v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]
        if rot_x:
            y, z = y * cx - z * sx, y * sx + z * cx
        if rot_y:
            x, z = x * cy + z * sy, -x * sy + z * cy
        if rot_z:
            x, y = x * cz - y * sz, x * sz + y * cz
        v.co.x, v.co.y, v.co.z = x + loc[0], y + loc[1], z + loc[2]


def add_cyl(bm, loc, r_bot, r_top, depth, segs=9, tilt_x=0.0, tilt_y=0.0):
    ret = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r_bot, radius2=max(0.028, r_top), depth=depth
    )
    cx, sx = math.cos(tilt_x), math.sin(tilt_x)
    cy, sy = math.cos(tilt_y), math.sin(tilt_y)
    for v in ret['verts']:
        x, y, z = v.co.x, v.co.y, v.co.z
        if tilt_x:
            y, z = y * cx - z * sx, y * sx + z * cx
        if tilt_y:
            x, z = x * cy + z * sy, -x * sy + z * cy
        v.co.x, v.co.y, v.co.z = x + loc[0], y + loc[1], z + loc[2]


def make_obj(name, bm, mat, bevel_w=0.006):
    mesh = bpy.data.meshes.new(name + 'Mesh')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if bevel_w > 0:
        apply_bevel(obj, width=bevel_w, segments=2)
    return obj


def make_foliage_mat(name, c_dark, c_hi, snow_dust=0.25):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.78
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

    geom = nt.nodes.new('ShaderNodeNewGeometry')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geom.outputs['Normal'], sep.inputs['Vector'])

    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 11.0
    noise.inputs['Detail'].default_value = 7.0
    nt.links.new(geom.outputs['Position'], noise.inputs['Vector'])

    base = mix_rgba(nt, noise.outputs['Fac'], c_dark, c_hi)
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.65
    mr.inputs['From Max'].default_value = 0.96
    mr.inputs['To Max'].default_value = snow_dust
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    final_c = mix_rgba(nt, mr.outputs['Result'], base, (0.70, 0.76, 0.84, 1.0))
    nt.links.new(final_c, bsdf.inputs['Base Color'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.42
    bump.inputs['Distance'].default_value = 0.04
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def setup_prop_stage(cam_loc=(0.0, -4.6, 1.85), target=(0.0, 0.0, 0.85)):
    clear_scene()
    setup_agx_studio(samples=22, use_transparent=True, fmt='WEBP', quality=88, contrast_look=True)
    scene = bpy.context.scene
    scene.render.film_transparent = True
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512

    sun_d = bpy.data.lights.new('PropKey', type='SUN')
    sun_d.energy = 3.1
    sun_d.color = (0.86, 0.90, 0.98)
    sun_o = bpy.data.objects.new('PropKey', sun_d)
    bpy.context.collection.objects.link(sun_o)
    sun_o.rotation_euler = (math.radians(52), math.radians(15), math.radians(-35))

    fill_d = bpy.data.lights.new('PropFill', type='SUN')
    fill_d.energy = 1.2
    fill_d.color = (0.58, 0.72, 0.95)
    fill_o = bpy.data.objects.new('PropFill', fill_d)
    bpy.context.collection.objects.link(fill_o)
    fill_o.rotation_euler = (math.radians(40), math.radians(-12), math.radians(140))

    cam_d = bpy.data.cameras.new('PropCam')
    cam_d.lens = 50.0
    cam_o = bpy.data.objects.new('PropCam', cam_d)
    bpy.context.collection.objects.link(cam_o)
    cam_o.location = cam_loc
    dx, dy, dz = target[0] - cam_loc[0], target[1] - cam_loc[1], target[2] - cam_loc[2]
    cam_o.rotation_euler = (math.atan2(dz, math.hypot(dx, dy)) + math.pi * 0.5, 0.0, math.atan2(dy, dx) - math.pi * 0.5)
    scene.camera = cam_o
    return scene


def bake_black_pine():
    scene = setup_prop_stage(cam_loc=(0.2, -4.8, 1.95), target=(0.0, 0.0, 1.05))
    bark_mat = make_timber_mat()
    pine_mat = make_foliage_mat('NorthernBlackPine', (0.04, 0.09, 0.06, 1.0), (0.14, 0.24, 0.14, 1.0), snow_dust=0.32)

    bm_t = bmesh.new()
    add_cyl(bm_t, (0.0, 0.0, 0.55), 0.16, 0.07, 1.25, segs=8, tilt_y=0.14)
    add_cyl(bm_t, (0.14, 0.0, 1.45), 0.08, 0.035, 1.05, segs=7, tilt_y=0.22)
    make_obj('PineTrunk', bm_t, bark_mat, bevel_w=0.004)

    bm_f = bmesh.new()
    # Layered jagged pine branch clusters (14 radial bough fronds per tier for organic alpine silhouette)
    tiers = [
        (0.06, 0.0, 0.65, 0.96, 0.44),
        (0.11, 0.02, 0.96, 0.84, 0.42),
        (0.17, -0.02, 1.28, 0.72, 0.38),
        (0.23, 0.02, 1.58, 0.56, 0.35),
        (0.29, 0.0, 1.86, 0.38, 0.34),
        (0.34, 0.0, 2.10, 0.20, 0.28),
    ]
    for tidx, (fx, fy, fz, fr, fh) in enumerate(tiers):
        add_cyl(bm_f, (fx, fy, fz), fr * 0.72, 0.04, fh, segs=9, tilt_y=0.16)
        n_boughs = 7 if tidx < 4 else 5
        for bi in range(n_boughs):
            ang = (bi / n_boughs) * 2.0 * math.pi + tidx * 0.45
            bx = fx + math.cos(ang) * fr * 0.46
            by = fy + math.sin(ang) * fr * 0.46
            add_box(bm_f, (bx, by, fz - 0.06), (fr * 0.66, fr * 0.26, fh * 0.26), rot_z=ang, rot_y=0.28 + 0.08 * (bi % 2))
    make_obj('PineBoughs', bm_f, pine_mat, bevel_w=0.005)

    p = os.path.join(OUT_DIR, 'black-pine-bough.webp')
    scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
    return p


def bake_boundary_pillar():
    scene = setup_prop_stage(cam_loc=(0.8, -4.2, 1.65), target=(0.0, 0.0, 0.95))
    basalt_mat = make_dark_basalt_mat()
    iron_mat = make_forged_iron_mat()

    bm = bmesh.new()
    # Stepped plinth base seated into ground
    add_box(bm, (0.0, 0.0, 0.16), (0.96, 0.96, 0.34))
    add_box(bm, (0.0, 0.0, 0.38), (0.76, 0.76, 0.18))
    # Tapered octagonal House Garamov 565 km survey obelisk
    add_cyl(bm, (0.0, 0.0, 1.18), 0.34, 0.22, 1.52, segs=8)
    add_cyl(bm, (0.0, 0.0, 2.08), 0.24, 0.04, 0.34, segs=8)
    make_obj('BasaltBoundaryPillar', bm, basalt_mat, bevel_w=0.007)

    bm_ir = bmesh.new()
    add_box(bm_ir, (0.0, -0.27, 1.35), (0.28, 0.06, 0.36))
    add_cyl(bm_ir, (0.0, 0.0, 0.82), 0.32, 0.32, 0.08, segs=8)
    make_obj('PillarIronBand', bm_ir, iron_mat, bevel_w=0.003)

    p = os.path.join(OUT_DIR, 'basalt-boundary-pillar.webp')
    scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
    return p


def bake_frontier_cairn():
    scene = setup_prop_stage(cam_loc=(0.5, -3.8, 1.50), target=(0.0, 0.0, 0.62))
    stone_mat = make_weathered_stone_mat('CairnSlateStone', dark_col=(0.11, 0.12, 0.135, 1.0), light_col=(0.38, 0.37, 0.35, 1.0))

    bm = bmesh.new()
    # Organic stacked dry-stone cairn stones (387 canon frontier cairns)
    stones = [
        (0.0, 0.0, 0.14, (0.98, 0.86, 0.28), 0.12),
        (-0.34, 0.18, 0.12, (0.48, 0.42, 0.24), -0.45),
        (0.38, -0.15, 0.12, (0.44, 0.48, 0.22), 0.62),
        (0.04, -0.02, 0.38, (0.76, 0.68, 0.24), -0.24),
        (-0.04, 0.03, 0.59, (0.58, 0.54, 0.21), 0.38),
        (0.02, -0.01, 0.78, (0.44, 0.40, 0.18), -0.52),
        (0.0, 0.02, 0.94, (0.30, 0.28, 0.16), 0.18),
        (0.0, 0.0, 1.08, (0.20, 0.18, 0.14), 0.75),
    ]
    for sx, sy, sz, dim, rz in stones:
        add_box(bm, (sx, sy, sz), dim, rot_z=rz)
    make_obj('FrontierCairn', bm, stone_mat, bevel_w=0.007)

    p = os.path.join(OUT_DIR, 'frontier-cairn-cluster.webp')
    scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
    return p


def bake_watch_brazier_heather():
    scene = setup_prop_stage(cam_loc=(0.4, -4.1, 1.65), target=(0.0, 0.0, 0.78))
    iron_mat = make_forged_iron_mat()
    ember_mat = make_ember_glow_mat()
    heather_mat = make_foliage_mat('HighlandFrostHeather', (0.18, 0.11, 0.20, 1.0), (0.38, 0.22, 0.34, 1.0), snow_dust=0.18)

    bm_ir = bmesh.new()
    # Tripod iron watch brazier
    for a in (0.0, 2.094, 4.188):
        add_cyl(bm_ir, (math.cos(a) * 0.22, math.sin(a) * 0.22, 0.55), 0.055, 0.045, 1.15, segs=6, tilt_y=-math.cos(a) * 0.18, tilt_x=math.sin(a) * 0.18)
    add_cyl(bm_ir, (0.0, 0.0, 1.12), 0.24, 0.36, 0.28, segs=8)
    make_obj('WatchBrazierStand', bm_ir, iron_mat, bevel_w=0.004)

    bm_em = bmesh.new()
    add_cyl(bm_em, (0.0, 0.0, 1.28), 0.26, 0.14, 0.18, segs=8)
    make_obj('WatchBrazierCoals', bm_em, ember_mat, bevel_w=0.0)

    ld = bpy.data.lights.new('BrazierGlow', type='POINT')
    ld.energy = 26.0
    ld.color = (1.0, 0.50, 0.16)
    ld.shadow_soft_size = 0.20
    lo = bpy.data.objects.new('BrazierGlow', ld)
    bpy.context.collection.objects.link(lo)
    lo.location = (0.0, -0.15, 1.55)

    # Dense organic highland frost-heather sprig clusters seated around the iron tripod base
    bm_h = bmesh.new()
    heather_centers = [(-0.46, 0.10), (0.44, -0.08), (-0.26, -0.32), (0.28, 0.30), (-0.12, 0.38)]
    for hidx, (hx, hy) in enumerate(heather_centers):
        for si in range(7):
            ang = (si / 7.0) * 2.0 * math.pi + hidx * 0.7
            dist = 0.06 + (si % 3) * 0.055
            sx = hx + math.cos(ang) * dist
            sy = hy + math.sin(ang) * dist
            sh = 0.24 + (si % 3) * 0.09
            add_cyl(bm_h, (sx, sy, sh * 0.48), 0.045, 0.028, sh, segs=5, tilt_x=math.sin(ang) * 0.38, tilt_y=-math.cos(ang) * 0.38)
    make_obj('FrostHeatherTufts', bm_h, heather_mat, bevel_w=0.0)

    p = os.path.join(OUT_DIR, 'watch-brazier-heather.webp')
    scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
    return p


def load_rgba(p):
    img = bpy.data.images.load(p, check_existing=False)
    w, h = img.size[0], img.size[1]
    arr = np.array(img.pixels[:], dtype=np.float32).reshape((h, w, 4))
    bpy.data.images.remove(img)
    return arr


def main():
    t0 = time.time()
    paths = [
        bake_black_pine(),
        bake_boundary_pillar(),
        bake_frontier_cairn(),
        bake_watch_brazier_heather(),
    ]
    # 1024x256 4-up contact sheet on charcoal background
    sheet = np.zeros((256, 1024, 4), dtype=np.float32)
    sheet[:, :, :3] = np.array([0.08, 0.09, 0.11])
    sheet[:, :, 3] = 1.0
    for idx, fp in enumerate(paths):
        arr = load_rgba(fp)[::2, ::2, :]
        a = arr[:, :, 3:4]
        sheet[:, idx * 256:(idx + 1) * 256, :3] = arr[:, :, :3] * a + sheet[:, idx * 256:(idx + 1) * 256, :3] * (1.0 - a)

    out_img = bpy.data.images.new('PropsPreview', width=1024, height=256, alpha=True)
    out_img.pixels.foreach_set(sheet.ravel())
    scene = bpy.context.scene
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    out_img.save_render(filepath=PREVIEW_PATH, scene=scene)
    bpy.data.images.remove(out_img)
    print(f'FRONTIER_PROPS_BAKED in {time.time() - t0:.1f}s -> {OUT_DIR} & {PREVIEW_PATH}')


if __name__ == '__main__':
    main()

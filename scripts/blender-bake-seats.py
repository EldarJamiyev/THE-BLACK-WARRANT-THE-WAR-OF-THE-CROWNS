"""
Phase 3.4 Offline Blender 5.3 Cycles (AgX) Baker for all 13 Named Major Seat Isometric Miniatures:
  1. blackthorne-keep       (Ancestral basalt citadel & twin stair towers)
  2. frostgate-citadel      (Layered mountain gatehouse & signal bastion)
  3. valedorn-city          (Lion Square domed palace & terraced crownlands ramparts)
  4. rimegard               (Northern granite direwolf fortress & timber snow-roofs)
  5. aurevannis             (Ashen imperial stepped basilica, copper-slate spires & triumphal wall)
  6. ordu-tengir            (Steppe imperial circular yurt-pavilion complex & banner standards)
  7. falcrest               (Avarran high-pass stone bastion & terraced mountain walls)
  8. tiravel                (Ordel river-delta canal citadel, sluice-gates & arched bridges)
  9. krakens-reach          (Skeld maritime sea-fortress, iron lighthouse & breakwater pier)
 10. thornhall              (Thornwald timber-and-stone woodland great hall & oak palisade)
 11. silvercross            (Veyrmark neutral vault-citadel, copper dome & bridge toll-house)
 12. lumenhold              (Church of First Light cathedral-citadel, bell-tower & cloister)
 13. hollow-crown-citadel   (Ancient scarred obsidian-slate remnant citadel & broken crown towers)

Outputs 256x256 RGBA WebP miniatures into assets/sprites/seats/ + manifest.json + contact sheet.
Strictly obeys .agents/skills/blender-studio/SKILL.md (AgX, OIDN, safe bevel <= 0.0075, shadow catcher).
"""

import os
import sys
import math
import time
import json
import tempfile
import bpy
import bmesh

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from blender_studio_lib import (
    clear_scene,
    setup_agx_studio,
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
    build_sprite_contact_sheet,
)

ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, '..'))
SCRATCH_DIR = os.environ.get('BW_SCRATCH_DIR', os.path.join(tempfile.gettempdir(), 'bw-blender-scratch'))
SEATS_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'seats')
os.makedirs(SEATS_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)

SEAT_SPECS = [
    ('blackthorne-keep',     'blackthorne_keep',     'basalt',   'slate',  (0.10, 0.12, 0.16, 1.0), 'citadel'),
    ('frostgate-citadel',    'frostgate',            'basalt',   'slate',  (0.14, 0.18, 0.24, 1.0), 'gatehouse'),
    ('valedorn-city',        'valedorn_city',        'stone',    'crimson',(0.58, 0.12, 0.14, 1.0), 'royal_city'),
    ('rimegard',             'rimegard',             'stone',    'slate',  (0.18, 0.28, 0.42, 1.0), 'nordic_keep'),
    ('aurevannis',           'aurevannis',           'stone',    'gold',   (0.62, 0.24, 0.12, 1.0), 'imperial_dome'),
    ('ordu-tengir',          'ordu_tengir',          'timber',   'gold',   (0.68, 0.48, 0.16, 1.0), 'steppe_ordu'),
    ('falcrest',             'falcrest',             'basalt',   'slate',  (0.32, 0.36, 0.44, 1.0), 'mountain_fort'),
    ('tiravel',              'tiravel',              'stone',    'slate',  (0.16, 0.40, 0.48, 1.0), 'river_citadel'),
    ('krakens-reach',        'krakens_reach',        'basalt',   'slate',  (0.14, 0.26, 0.34, 1.0), 'sea_lighthouse'),
    ('thornhall',            'thornhall',            'timber',   'slate',  (0.18, 0.36, 0.18, 1.0), 'woodland_hall'),
    ('silvercross',          'silvercross',          'stone',    'gold',   (0.55, 0.58, 0.64, 1.0), 'vault_citadel'),
    ('lumenhold',            'lumenhold',            'stone',    'gold',   (0.76, 0.64, 0.26, 1.0), 'cathedral'),
    ('hollow-crown-citadel', 'hollow_crown_citadel', 'obsidian', 'slate',  (0.28, 0.16, 0.32, 1.0), 'ruined_crown'),
]


WINTER_SEAT_SLUGS = {
    'blackthorne-keep',
    'frostgate-citadel',
    'rimegard',
    'falcrest',
    'hollow-crown-citadel',
}


def make_snow_cap_mat(name='SnowCap'):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Base Color'].default_value = (0.86, 0.90, 0.95, 1.0)
    bsdf.inputs['Roughness'].default_value = 0.62
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = 0.18
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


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


def add_cyl(bm, loc, r_bot, r_top, depth, segs=12):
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


def link_bm(name, bm, mat, bevel=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    if bevel:
        apply_bevel(obj, width=0.006, segments=2)
    return obj


def build_seat_geometry(slug, primary_kind, roof_kind, banner_col, archetype, winter=False):
    stone = make_weathered_stone_mat(f'{slug}_Stone')
    basalt = make_dark_basalt_mat()
    obsidian = make_obsidian_ruin_mat()
    slate = make_slate_roof_mat(f'{slug}_Roof')
    timber = make_timber_mat()
    gold = make_forged_gold_mat()
    iron = make_forged_iron_mat()
    ember = make_ember_glow_mat()
    banner = make_banner_cloth_mat(f'{slug}_Banner', base_col=banner_col, hi_col=tuple(min(1.0, c * 1.25) for c in banner_col[:3]) + (1.0,))

    main_mat = {'stone': stone, 'basalt': basalt, 'obsidian': obsidian, 'timber': timber}[primary_kind]
    roof_mat = make_snow_cap_mat(f'{slug}_SnowRoof') if winter else {'slate': slate, 'gold': gold, 'crimson': banner}[roof_kind]

    bm_m, bm_r, bm_t, bm_a, bm_b, bm_e = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()

    # Ground plinth / stepped foundation
    add_box(bm_m, (0, 0, 0.08), (1.75, 1.75, 0.16))

    if archetype == 'citadel':
        add_box(bm_m, (0, 0, 0.42), (1.35, 1.35, 0.56))
        add_box(bm_m, (0, 0, 0.85), (0.68, 0.68, 0.72))
        add_cyl(bm_r, (0, 0, 1.36), 0.46, 0.04, 0.34, segs=4)
        for sx in (-0.64, 0.64):
            for sy in (-0.64, 0.64):
                add_cyl(bm_m, (sx, sy, 0.62), 0.22, 0.20, 0.92, segs=10)
                add_cyl(bm_r, (sx, sy, 1.18), 0.25, 0.04, 0.24, segs=10)
    elif archetype == 'gatehouse':
        add_box(bm_m, (-0.52, 0, 0.55), (0.52, 1.45, 0.92))
        add_box(bm_m, (0.52, 0, 0.55), (0.52, 1.45, 0.92))
        add_box(bm_m, (0, 0, 0.88), (1.56, 0.65, 0.32))
        add_box(bm_t, (0, -0.34, 0.36), (0.52, 0.10, 0.54))
        for sx in (-0.52, 0.52):
            add_cyl(bm_r, (sx, 0, 1.14), 0.30, 0.04, 0.26, segs=8)
    elif archetype == 'royal_city':
        add_box(bm_m, (0, 0, 0.34), (1.52, 1.52, 0.44))
        add_box(bm_m, (0, 0, 0.72), (0.88, 0.88, 0.48))
        add_cyl(bm_r, (0, 0, 1.14), 0.42, 0.18, 0.36, segs=14)
        add_cyl(bm_a, (0, 0, 1.38), 0.12, 0.035, 0.18, segs=10)
        for sx in (-0.70, 0.70):
            for sy in (-0.70, 0.70):
                add_box(bm_m, (sx, sy, 0.54), (0.28, 0.28, 0.72))
    elif archetype == 'nordic_keep':
        add_box(bm_m, (0, 0, 0.44), (1.38, 1.25, 0.62))
        add_box(bm_t, (0, 0, 0.86), (0.92, 0.68, 0.38))
        add_cyl(bm_r, (0, 0, 1.18), 0.56, 0.04, 0.32, segs=4)
        for sx in (-0.62, 0.62):
            add_cyl(bm_m, (sx, -0.55, 0.60), 0.22, 0.19, 0.88, segs=8)
            add_cyl(bm_r, (sx, -0.55, 1.14), 0.25, 0.04, 0.22, segs=8)
    elif archetype == 'imperial_dome':
        add_box(bm_m, (0, 0, 0.32), (1.58, 1.58, 0.40))
        add_cyl(bm_m, (0, 0, 0.72), 0.64, 0.60, 0.56, segs=16)
        add_cyl(bm_r, (0, 0, 1.16), 0.58, 0.14, 0.38, segs=16)
        for ang in range(4):
            a = ang * math.pi * 0.5 + math.pi * 0.25
            add_cyl(bm_m, (math.cos(a) * 0.76, math.sin(a) * 0.76, 0.72), 0.14, 0.12, 1.05, segs=10)
            add_cyl(bm_r, (math.cos(a) * 0.76, math.sin(a) * 0.76, 1.34), 0.16, 0.035, 0.22, segs=10)
    elif archetype == 'steppe_ordu':
        add_cyl(bm_b, (0, 0, 0.42), 0.64, 0.60, 0.48, segs=16)
        add_cyl(bm_r, (0, 0, 0.78), 0.66, 0.12, 0.30, segs=16)
        for ang in range(5):
            a = ang * (2 * math.pi / 5)
            add_cyl(bm_t, (math.cos(a) * 0.74, math.sin(a) * 0.74, 0.28), 0.24, 0.22, 0.28, segs=12)
            add_cyl(bm_b, (math.cos(a) * 0.74, math.sin(a) * 0.74, 0.48), 0.26, 0.06, 0.16, segs=12)
    elif archetype == 'mountain_fort':
        add_box(bm_m, (0, 0, 0.38), (1.42, 1.30, 0.54))
        add_box(bm_m, (0.15, 0.15, 0.78), (0.82, 0.72, 0.54))
        add_cyl(bm_m, (-0.52, -0.45, 0.74), 0.28, 0.24, 1.12, segs=10)
        add_cyl(bm_r, (-0.52, -0.45, 1.40), 0.30, 0.04, 0.24, segs=10)
    elif archetype == 'river_citadel':
        add_box(bm_m, (0, 0, 0.36), (1.48, 1.15, 0.48))
        add_box(bm_m, (-0.42, 0, 0.74), (0.50, 0.76, 0.56))
        add_box(bm_m, (0.42, 0, 0.66), (0.50, 0.76, 0.42))
        add_box(bm_t, (0, 0, 0.54), (0.52, 0.42, 0.14))
        add_cyl(bm_r, (-0.42, 0, 1.16), 0.34, 0.04, 0.28, segs=4)
    elif archetype == 'sea_lighthouse':
        add_box(bm_m, (-0.25, 0, 0.36), (1.15, 1.25, 0.48))
        add_cyl(bm_m, (0.42, -0.30, 0.80), 0.26, 0.18, 1.28, segs=12)
        add_cyl(bm_e, (0.42, -0.30, 1.50), 0.15, 0.15, 0.16, segs=10)
        add_cyl(bm_r, (0.42, -0.30, 1.66), 0.20, 0.04, 0.18, segs=10)
        add_box(bm_t, (0.48, 0.42, 0.22), (0.68, 0.36, 0.18))
    elif archetype == 'woodland_hall':
        add_box(bm_t, (0, 0, 0.42), (1.46, 0.86, 0.56))
        add_box(bm_r, (0, 0, 0.82), (1.52, 0.62, 0.30))
        add_box(bm_r, (0, 0, 1.02), (1.52, 0.30, 0.18))
        for sx in (-0.72, 0.72):
            for sy in (-0.64, 0.64):
                add_cyl(bm_t, (sx, sy, 0.44), 0.12, 0.10, 0.64, segs=8)
    elif archetype == 'vault_citadel':
        add_box(bm_m, (0, 0, 0.42), (1.36, 1.36, 0.58))
        add_cyl(bm_m, (0, 0, 0.82), 0.52, 0.50, 0.42, segs=14)
        add_cyl(bm_r, (0, 0, 1.14), 0.52, 0.16, 0.26, segs=14)
        for sx in (-0.58, 0.58):
            add_box(bm_a, (sx, -0.58, 0.52), (0.24, 0.24, 0.72))
    elif archetype == 'cathedral':
        add_box(bm_m, (0, 0, 0.44), (1.48, 0.86, 0.64))
        add_box(bm_m, (0, 0, 0.44), (0.76, 1.38, 0.64))
        add_cyl(bm_m, (0, 0, 0.94), 0.28, 0.24, 0.82, segs=8)
        add_cyl(bm_r, (0, 0, 1.48), 0.30, 0.04, 0.36, segs=8)
    else:  # ruined_crown
        add_cyl(bm_m, (0, 0, 0.42), 0.76, 0.72, 0.64, segs=12)
        for ang, h in [(0.0, 1.18), (1.2, 0.86), (2.4, 1.24), (3.6, 0.72), (4.8, 1.05)]:
            add_box(bm_m, (math.cos(ang) * 0.62, math.sin(ang) * 0.62, h * 0.5), (0.24, 0.24, h), rot_z=ang)

    # Banner mast + hearth ember signal brazier
    add_cyl(bm_a, (0.0, -0.78, 0.72), 0.032, 0.032, 1.15, segs=6)
    add_box(bm_b, (0.18, -0.78, 1.12), (0.34, 0.04, 0.22))
    add_cyl(bm_e, (-0.42, -0.76, 0.26), 0.07, 0.04, 0.10, segs=8)

    objs = [
        link_bm(f'{slug}_Main', bm_m, main_mat),
        link_bm(f'{slug}_Roof', bm_r, roof_mat),
        link_bm(f'{slug}_Timber', bm_t, timber),
        link_bm(f'{slug}_Metal', bm_a, gold if roof_kind == 'gold' else iron),
        link_bm(f'{slug}_Banner', bm_b, banner, bevel=False),
        link_bm(f'{slug}_Ember', bm_e, ember, bevel=False),
    ]
    if winter:
        bm_snow = bmesh.new()
        add_box(bm_snow, (0, 0, 0.155), (1.94, 1.94, 0.04))
        add_box(bm_snow, (0.35, -0.58, 0.19), (0.55, 0.42, 0.05))
        add_box(bm_snow, (-0.48, 0.46, 0.19), (0.62, 0.46, 0.05))
        objs.append(link_bm(f'{slug}_SnowDrift', bm_snow, make_snow_cap_mat(f'{slug}_SnowDriftMat'), bevel=False))
    return objs


def main():
    t0 = time.time()
    manifest = {'version': '4.5.0', 'resolutionPx': 512, 'format': 'webp', 'seats': {}, 'winterSeats': {}}
    rendered_slugs = []

    for slug, seat_id, primary_kind, roof_kind, banner_col, archetype in SEAT_SPECS:
        for is_winter in ([False, True] if slug in WINTER_SEAT_SLUGS else [False]):
            clear_scene()
            setup_agx_studio(samples=24, use_transparent=True, fmt='WEBP', quality=90, contrast_look=True)
            scene = bpy.context.scene
            scene.render.resolution_x = 512
            scene.render.resolution_y = 512
            scene.render.resolution_percentage = 100
            scene.render.image_settings.file_format = 'WEBP'
            scene.render.image_settings.quality = 90
            scene.render.image_settings.color_mode = 'RGBA'

            add_three_point_sprite_lights()
            add_shadow_catcher_plane(size=8.0)
            add_isometric_sprite_camera(ortho_scale=2.55, pitch_deg=38.0, yaw_deg=45.0, target_z=0.58)

            out_slug = f'{slug}-winter' if is_winter else slug
            objs = build_seat_geometry(out_slug, primary_kind, roof_kind, banner_col, archetype, winter=is_winter)
            normalize_and_ground_objects(objs, target_extent=1.68)

            out_webp = os.path.join(SEATS_DIR, f'{out_slug}.webp')
            scene.render.filepath = out_webp
            bpy.ops.render.render(write_still=True)

            if is_winter:
                manifest['winterSeats'][seat_id] = {
                    'id': seat_id,
                    'slug': out_slug,
                    'sprite': f'assets/sprites/seats/{out_slug}.webp',
                    'resolutionPx': 512,
                    'archetype': archetype
                }
            else:
                manifest['seats'][seat_id] = {
                    'id': seat_id,
                    'slug': slug,
                    'sprite': f'assets/sprites/seats/{slug}.webp',
                    'legacyPng': f'assets/sprites/seats/{slug}.png',
                    'resolutionPx': 512,
                    'archetype': archetype
                }
            rendered_slugs.append(out_slug)

    with open(os.path.join(SEATS_DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)

    contact_path = os.path.join(SCRATCH_DIR, 'preview_512_seats_winter_contact.png')
    build_sprite_contact_sheet(SEATS_DIR, rendered_slugs, contact_path, cell_px=256)
    print(f'Baked all {len(rendered_slugs)} 512px WebP Blender 5.3 seats (13 base + 5 winter) in {time.time() - t0:.1f}s -> {contact_path}')


if __name__ == '__main__':
    main()

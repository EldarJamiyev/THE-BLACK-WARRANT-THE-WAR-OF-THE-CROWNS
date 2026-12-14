"""
Generation II Offline Blender 5.3 Cycles (AgX) Baker for 4 Iconic Regional Landmark Miniatures:
  1. greybridge-arch       (Glacial-river twin-arch stone bridge & oak watch bastion)
  2. ironvein-redoubt      (Dark-iron mining redoubt, timber hoist headframe & foundry stacks)
  3. goldmere-granary      (Fortified river grain-weighhouse, silo domes & timber barge quay)
  4. widows-notch-sealfort (Condemned black-slate cliff sealfort & scarred iron portcullis)

Outputs 512x512 RGBA WebP miniatures into assets/sprites/seats/landmarks/ + contact sheet.
Strictly obeys .agents/skills/blender-studio/SKILL.md (AgX, OIDN, safe bevel <= 0.0075, shadow catcher).
"""

import os
import sys
import math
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
OUT_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'seats', 'landmarks')
SCRATCH_DIR = os.environ.get(
    'BW_SCRATCH_DIR',
    r'C:\Users\eldar\.gemini\antigravity\brain\6ffab12f-0e6b-462a-b9b1-fd00cad77595\scratch'
)
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)


def add_box(name, size, loc, mat, bevel_w=0.006):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(mat)
    if bevel_w > 0:
        apply_bevel(obj, width=min(0.0072, bevel_w), segments=2)
    return obj


def add_cyl(name, radius, depth, loc, mat, verts=16, bevel_w=0.005):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    if bevel_w > 0:
        apply_bevel(obj, width=min(0.007, bevel_w), segments=2)
    return obj


def add_cone_roof(name, r1, depth, loc, mat, verts=12):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=0.032, depth=depth, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def build_greybridge_arch(mats):
    objs = []
    # Stone bridge deck & twin piers
    objs.append(add_box('Deck', (1.75, 0.48, 0.16), (0.0, 0.0, 0.42), mats['stone']))
    for px in (-0.65, 0.0, 0.65):
        objs.append(add_box(f'Pier_{px}', (0.26, 0.56, 0.44), (px, 0.0, 0.22), mats['basalt']))
    # Parapets
    objs.append(add_box('ParapetN', (1.72, 0.07, 0.16), (0.0, 0.21, 0.56), mats['stone']))
    objs.append(add_box('ParapetS', (1.72, 0.07, 0.16), (0.0, -0.21, 0.56), mats['stone']))
    # Watch Bastion on east abutment
    objs.append(add_box('Bastion', (0.52, 0.58, 0.78), (0.68, 0.0, 0.72), mats['basalt']))
    objs.append(add_cone_roof('BastionRoof', 0.42, 0.34, (0.68, 0.0, 1.28), mats['slate'], verts=4))
    # Oak repair scaffolding on west span
    objs.append(add_box('TimberScaffold', (0.44, 0.62, 0.08), (-0.52, 0.0, 0.52), mats['timber']))
    objs.append(add_cyl('BannerPole', 0.02, 0.52, (0.68, 0.26, 1.32), mats['iron'], verts=8, bevel_w=0))
    objs.append(add_box('BannerCloth', (0.02, 0.22, 0.28), (0.68, 0.38, 1.42), mats['banner_dark'], bevel_w=0))
    return objs


def build_ironvein_redoubt(mats):
    objs = []
    # Stepped dark-iron foundry keep
    objs.append(add_box('Plinth', (1.52, 1.24, 0.22), (0.0, 0.0, 0.11), mats['basalt']))
    objs.append(add_box('RedoubtHall', (0.94, 0.76, 0.66), (-0.18, 0.08, 0.54), mats['basalt']))
    objs.append(add_cone_roof('HallRoof', 0.68, 0.34, (-0.18, 0.08, 1.04), mats['slate'], verts=4))
    # Twin smelting chimneys with warm ember glow at top
    for i, cx in enumerate((0.46, 0.64)):
        objs.append(add_cyl(f'Smelter_{i}', 0.11, 0.96, (cx, -0.16, 0.68), mats['iron'], verts=12))
        objs.append(add_cyl(f'Ember_{i}', 0.06, 0.06, (cx, -0.16, 1.16), mats['ember'], verts=10, bevel_w=0))
    # Timber mine hoist headframe
    for sx in (-0.42, -0.18):
        objs.append(add_box(f'HoistLeg_{sx}', (0.07, 0.07, 0.84), (sx, -0.38, 0.62), mats['timber']))
    objs.append(add_box('HoistBeam', (0.38, 0.12, 0.09), (-0.30, -0.38, 1.04), mats['timber']))
    objs.append(add_cyl('HoistWheel', 0.13, 0.05, (-0.30, -0.38, 0.95), mats['iron'], verts=16))
    return objs


def build_goldmere_granary(mats):
    objs = []
    # River stone quay & weighbridge courtyard
    objs.append(add_box('QuayBase', (1.68, 1.32, 0.20), (0.0, 0.0, 0.10), mats['stone']))
    # Three vaulted cylindrical grain silos with golden-brass caps
    for i, sx in enumerate((-0.44, 0.0, 0.44)):
        objs.append(add_cyl(f'Silo_{i}', 0.24, 0.76, (sx, 0.16, 0.56), mats['stone'], verts=18))
        objs.append(add_cone_roof(f'SiloRoof_{i}', 0.27, 0.28, (sx, 0.16, 1.08), mats['gold'], verts=18))
    # Weighhouse hall & timber loading pier
    objs.append(add_box('Weighhouse', (0.72, 0.44, 0.46), (-0.28, -0.34, 0.42), mats['stone']))
    objs.append(add_box('WeighRoof', (0.76, 0.48, 0.16), (-0.28, -0.34, 0.72), mats['slate']))
    objs.append(add_box('TimberPier', (0.58, 0.34, 0.10), (0.46, -0.44, 0.22), mats['timber']))
    objs.append(add_cyl('GoldPole', 0.022, 1.12, (0.0, 0.42, 0.72), mats['iron'], verts=8, bevel_w=0))
    objs.append(add_box('GoldBanner', (0.02, 0.22, 0.28), (0.0, 0.54, 1.14), mats['banner_gold'], bevel_w=0))
    return objs


def build_widows_notch_sealfort(mats):
    objs = []
    # Twin black-slate gorge cliffs framing a condemned sealed portcullis
    objs.append(add_box('CliffW', (0.56, 1.18, 1.12), (-0.58, 0.0, 0.56), mats['obsidian']))
    objs.append(add_box('CliffE', (0.56, 1.18, 1.24), (0.58, 0.0, 0.62), mats['obsidian']))
    objs.append(add_box('SealWall', (0.72, 0.36, 0.82), (0.0, 0.02, 0.41), mats['basalt']))
    objs.append(add_box('Portcullis', (0.36, 0.08, 0.44), (0.0, -0.17, 0.28), mats['iron']))
    # Watchtower crest & signal brazier
    objs.append(add_box('WatchCrest', (0.42, 0.42, 0.48), (0.58, -0.12, 1.38), mats['basalt']))
    objs.append(add_cyl('Brazier', 0.11, 0.12, (0.58, -0.12, 1.66), mats['iron'], verts=12))
    objs.append(add_cyl('Flame', 0.07, 0.08, (0.58, -0.12, 1.74), mats['ember'], verts=10, bevel_w=0))
    return objs


def build_grimwater_mill(mats):
    objs = []
    objs.append(add_box('MillBase', (1.58, 1.18, 0.18), (0.0, 0.0, 0.09), mats['stone']))
    objs.append(add_box('MillHall', (0.86, 0.72, 0.62), (-0.18, 0.08, 0.48), mats['stone']))
    objs.append(add_cone_roof('MillRoof', 0.64, 0.34, (-0.18, 0.08, 0.96), mats['slate'], verts=4))
    # Timber waterwheel & millrace sluice
    objs.append(add_cyl('Waterwheel', 0.32, 0.14, (0.42, -0.06, 0.42), mats['timber'], verts=16))
    objs.append(add_box('SluiceBox', (0.56, 0.24, 0.14), (0.42, -0.34, 0.22), mats['timber']))
    objs.append(add_cyl('MillSilo', 0.20, 0.56, (-0.54, -0.30, 0.44), mats['stone'], verts=14))
    objs.append(add_cone_roof('MillSiloCap', 0.23, 0.22, (-0.54, -0.30, 0.82), mats['slate'], verts=14))
    return objs


def build_rimewatch_fort(mats):
    objs = []
    objs.append(add_box('RidgeBase', (1.46, 1.32, 0.28), (0.0, 0.0, 0.14), mats['basalt']))
    objs.append(add_box('KeepWall', (1.08, 0.96, 0.44), (0.0, 0.0, 0.48), mats['basalt']))
    objs.append(add_box('SignalTower', (0.46, 0.46, 1.14), (0.14, 0.14, 0.86), mats['stone']))
    objs.append(add_cyl('BeaconBowl', 0.14, 0.12, (0.14, 0.14, 1.48), mats['iron'], verts=12))
    objs.append(add_cyl('BeaconFlame', 0.09, 0.10, (0.14, 0.14, 1.56), mats['ember'], verts=10, bevel_w=0))
    objs.append(add_cone_roof('GateCap', 0.32, 0.26, (-0.32, -0.28, 0.84), mats['slate'], verts=4))
    return objs


def build_blackfen_towers(mats):
    objs = []
    objs.append(add_box('Causeway', (1.76, 0.46, 0.16), (0.0, 0.0, 0.28), mats['stone']))
    objs.append(add_box('ArchPierW', (0.28, 0.52, 0.28), (-0.54, 0.0, 0.14), mats['basalt']))
    objs.append(add_box('ArchPierE', (0.28, 0.52, 0.28), (0.54, 0.0, 0.14), mats['basalt']))
    # Twin Basalt Watchtowers flanking Blackfen Bridge
    for tx in (-0.42, 0.42):
        objs.append(add_box(f'Tower_{tx}', (0.38, 0.44, 0.98), (tx, 0.24, 0.68), mats['basalt']))
        objs.append(add_cone_roof(f'TowerRoof_{tx}', 0.30, 0.28, (tx, 0.24, 1.30), mats['slate'], verts=4))
    objs.append(add_cyl('MarshLantern', 0.08, 0.10, (0.0, 0.18, 0.46), mats['ember'], verts=8, bevel_w=0))
    return objs


def build_ashen_stair_fort(mats):
    objs = []
    # Stepped eastern pass terraces rising left-to-right
    objs.append(add_box('Step1', (0.58, 1.18, 0.26), (-0.54, 0.0, 0.13), mats['basalt']))
    objs.append(add_box('Step2', (0.58, 1.12, 0.52), (0.0, 0.0, 0.26), mats['basalt']))
    objs.append(add_box('Step3', (0.58, 1.06, 0.78), (0.54, 0.0, 0.39), mats['basalt']))
    objs.append(add_box('Gatehouse', (0.48, 0.56, 0.68), (0.54, 0.0, 1.10), mats['stone']))
    objs.append(add_cone_roof('GateRoof', 0.38, 0.30, (0.54, 0.0, 1.58), mats['slate'], verts=4))
    objs.append(add_box('IronGate', (0.08, 0.28, 0.36), (0.28, 0.0, 0.96), mats['iron']))
    return objs


LANDMARKS = [
    ('greybridge-arch', 'greybridge', build_greybridge_arch),
    ('ironvein-redoubt', 'ironvein', build_ironvein_redoubt),
    ('goldmere-granary', 'goldmere', build_goldmere_granary),
    ('widows-notch-sealfort', 'widows_notch', build_widows_notch_sealfort),
    ('grimwater-mill', 'grimwater', build_grimwater_mill),
    ('rimewatch-fort', 'rimewatch_fort', build_rimewatch_fort),
    ('blackfen-towers', 'blackfen', build_blackfen_towers),
    ('ashen-stair-fort', 'ashen_stair', build_ashen_stair_fort),
]


def render_landmark(slug, settlement_id, builder_fn):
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

    mats = {
        'stone': make_weathered_stone_mat('Stone'),
        'basalt': make_dark_basalt_mat(),
        'obsidian': make_obsidian_ruin_mat(),
        'slate': make_slate_roof_mat('Slate'),
        'gold': make_forged_gold_mat(),
        'iron': make_forged_iron_mat(),
        'timber': make_timber_mat(),
        'ember': make_ember_glow_mat(),
        'banner_dark': make_banner_cloth_mat('BannerDark', (0.12, 0.14, 0.19, 1.0), (0.24, 0.28, 0.36, 1.0)),
        'banner_gold': make_banner_cloth_mat('BannerGold', (0.74, 0.56, 0.18, 1.0), (0.90, 0.74, 0.32, 1.0)),
    }

    objs = builder_fn(mats)
    normalize_and_ground_objects(objs, target_extent=1.68)

    webp_path = os.path.join(OUT_DIR, f'{slug}.webp')
    scene.render.filepath = webp_path
    bpy.ops.render.render(write_still=True)

    return {
        'slug': slug,
        'settlementId': settlement_id,
        'path': f'assets/sprites/seats/landmarks/{slug}.webp',
    }


def main():
    results = []
    slugs = []
    for slug, sid, fn in LANDMARKS:
        info = render_landmark(slug, sid, fn)
        results.append(info)
        slugs.append(slug)
        print(f'[BLENDER 5.3] Baked {info["path"]}')

    manifest = {
        'version': 2,
        'resolutionPx': 512,
        'format': 'webp',
        'generator': 'Blender 5.3 Cycles AgX (scripts/blender-bake-landmarks-gen2.py)',
        'landmarks': results,
    }
    with open(os.path.join(OUT_DIR, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)

    sheet_path = os.path.join(SCRATCH_DIR, 'preview_landmarks_gen2.png')
    try:
        build_sprite_contact_sheet(OUT_DIR, slugs, sheet_path, cell_px=256)
        print(f'[BLENDER 5.3] Contact sheet saved: {sheet_path}')
    except Exception as exc:
        print(f'[BLENDER 5.3] Contact sheet fallback note: {exc}')


if __name__ == '__main__':
    main()

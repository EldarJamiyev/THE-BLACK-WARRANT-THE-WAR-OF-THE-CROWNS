"""
Headless Blender 5.3 Props & Logistics Sprite Baker (scripts/blender-bake-props.py)

Uses Blender 5.3 Cycles + AgX + OpenImageDenoise + 40/45 deg isometric studio camera +
downloaded CC0 Poly Haven glTF models (`boulder_01`, `fir_sapling`, `pine_sapling_medium`) +
procedural PBR kitbashing to bake 11 ultra-detailed 256x256 RGBA PNG map prop sprites
into `assets/sprites/props/`:
  - pine-dense, pine-snow, oak-forest
  - alpine-crag, marsh-reeds, farmland-plots
  - hamlet-village, mine-camp
  - trade-wagon, merchant-ship, river-barge

Usage:
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --python scripts/blender-bake-props.py
"""

import os
import sys
import math
import time
import bpy
import bmesh
from mathutils import Euler, Vector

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
    make_cc0_box_pbr_mat,
    make_weathered_stone_mat,
    make_dark_basalt_mat,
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
SCRATCH_DIR = os.environ.get('BW_SCRATCH_DIR', r'C:\Users\eldar\.gemini\antigravity\brain\96ff49a2-a4d1-4945-a2a9-d9de2ea46ac3\scratch')
PBR_MODELS_DIR = os.path.join(SCRATCH_DIR, 'pbr-cache', 'models')
PROPS_DIR = os.path.join(ROOT_DIR, 'assets', 'sprites', 'props')
os.makedirs(PROPS_DIR, exist_ok=True)

PROP_KINDS = [
    'pine-dense',
    'pine-snow',
    'oak-forest',
    'alpine-crag',
    'marsh-reeds',
    'farmland-plots',
    'hamlet-village',
    'mine-camp',
    'trade-wagon',
    'merchant-ship',
    'river-barge',
]


def add_box(bm, loc, size, rot_z=0.0, rot_y=0.0, rot_x=0.0):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    for v in ret['verts']:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
        if rot_x:
            y, z = v.co.y, v.co.z
            cx, sx = math.cos(rot_x), math.sin(rot_x)
            v.co.y = y * cx - z * sx
            v.co.z = y * sx + z * cx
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


def add_ico(bm, loc, scale=(0.2, 0.2, 0.2), subdiv=1):
    ret = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    for v in ret['verts']:
        v.co.x = v.co.x * scale[0] + loc[0]
        v.co.y = v.co.y * scale[1] + loc[1]
        v.co.z = v.co.z * scale[2] + loc[2]


def add_gable_roof(bm, loc, size, rot_z=0.0):
    """Pitched triangular gable roof prism (ridge along local X)."""
    lx, ly, lz = size[0] * 0.5, size[1] * 0.5, size[2]
    pts = [
        Vector((-lx, -ly, 0.0)), Vector((lx, -ly, 0.0)),
        Vector((lx, ly, 0.0)), Vector((-lx, ly, 0.0)),
        Vector((-lx, 0.0, lz)), Vector((lx, 0.0, lz)),
    ]
    cz, sz = math.cos(rot_z), math.sin(rot_z)
    verts = []
    for p in pts:
        rx = p.x * cz - p.y * sz + loc[0]
        ry = p.x * sz + p.y * cz + loc[1]
        rz = p.z + loc[2]
        verts.append(bm.verts.new((rx, ry, rz)))
    bm.faces.new((verts[0], verts[1], verts[5], verts[4]))
    bm.faces.new((verts[2], verts[3], verts[4], verts[5]))
    bm.faces.new((verts[3], verts[0], verts[4]))
    bm.faces.new((verts[1], verts[2], verts[5]))
    bm.faces.new((verts[3], verts[2], verts[1], verts[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def add_boat_hull(bm, length=1.18, beam=0.40, depth=0.22, z0=0.04):
    """Tapered Viking/medieval ship hull with curved prow and stern."""
    rings = [
        (-length * 0.52, 0.04, depth * 0.45, depth * 0.72),
        (-length * 0.34, beam * 0.44, 0.0, depth * 0.92),
        (0.0,            beam * 0.54, 0.0, depth),
        (length * 0.32,  beam * 0.42, 0.0, depth * 0.95),
        (length * 0.56,  0.03, depth * 0.50, depth * 1.15),
    ]
    ring_verts = []
    for x, hw, zb, zt in rings:
        v0 = bm.verts.new((x, -hw, z0 + zt))
        v1 = bm.verts.new((x, -hw * 0.62, z0 + zb))
        v2 = bm.verts.new((x, hw * 0.62, z0 + zb))
        v3 = bm.verts.new((x, hw, z0 + zt))
        ring_verts.append((v0, v1, v2, v3))
    for i in range(len(ring_verts) - 1):
        a = ring_verts[i]
        b = ring_verts[i + 1]
        for k in range(3):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
        bm.faces.new((a[3], a[0], b[0], b[3]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def import_cc0_model(model_id, offset=(0, 0, 0), scale=1.0, rot_z=0.0):
    gltf_path = os.path.join(PBR_MODELS_DIR, model_id, f'{model_id}.gltf')
    if not os.path.exists(gltf_path):
        return []
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=gltf_path)
    imported = [o for o in bpy.data.objects if o not in before]
    for o in imported:
        if o.parent is None:
            o.location = (o.location.x + offset[0], o.location.y + offset[1], o.location.z + offset[2])
            o.scale = (o.scale.x * scale, o.scale.y * scale, o.scale.z * scale)
            o.rotation_euler = Euler((o.rotation_euler.x, o.rotation_euler.y, o.rotation_euler.z + rot_z), 'XYZ')
    bpy.context.view_layer.update()
    return imported


def make_foliage_mat(name, dark_col, light_col, scale=14.0):
    mat = make_weathered_stone_mat(name, dark_col=dark_col, light_col=light_col, scale=scale, bump_strength=0.42)
    return mat


def build_prop(kind, mats):
    objs = []
    if kind in ('pine-dense', 'pine-snow'):
        is_snow = kind == 'pine-snow'
        # Try importing CC0 fir_sapling cluster + stylized stacked boreal pine canopies
        bm_needle = bmesh.new()
        bm_trunk = bmesh.new()
        bm_snow = bmesh.new()
        spots = [
            (0.0, 0.0, 1.15), (-0.42, -0.22, 0.92), (0.44, -0.18, 0.88),
            (-0.22, 0.42, 0.95), (0.30, 0.38, 0.82), (-0.50, 0.18, 0.74), (0.05, -0.48, 0.78)
        ]
        for i, (tx, ty, sc) in enumerate(spots):
            add_cyl(bm_trunk, (tx, ty, 0.20 * sc), 0.065 * sc, 0.035 * sc, 0.42 * sc, segs=8)
            for tier, (z0, r0, h0) in enumerate([(0.38, 0.34, 0.38), (0.64, 0.27, 0.34), (0.88, 0.19, 0.30)]):
                add_cyl(bm_needle, (tx, ty, z0 * sc), r0 * sc, 0.032, h0 * sc, segs=9, rot_z=i * 0.4 + tier * 0.5)
                if is_snow and tier >= 1:
                    add_cyl(bm_snow, (tx, ty, (z0 + 0.08) * sc), (r0 * 0.78) * sc, 0.030, (h0 * 0.55) * sc, segs=9, rot_z=i * 0.4)
        for name, bm, mat in [
            ('Trunk', bm_trunk, mats['timber']),
            ('Needle', bm_needle, mats['pine']),
            ('Snow', bm_snow, mats['snow']),
        ]:
            if len(bm.verts) > 0:
                m = bpy.data.meshes.new(f'{kind}_{name}')
                bm.to_mesh(m)
                bm.free()
                o = bpy.data.objects.new(f'{kind}_{name}', m)
                o.data.materials.append(mat)
                bpy.context.collection.objects.link(o)
                apply_bevel(o, width=0.006, segments=1)
                objs.append(o)
            else:
                bm.free()
        return normalize_and_ground_objects(objs, target_extent=1.68)

    elif kind == 'oak-forest':
        bm_trunk = bmesh.new()
        bm_leaf = bmesh.new()
        for tx, ty, sc, rot in [(0, 0, 1.05, 0.2), (-0.42, -0.18, 0.85, 1.4), (0.40, -0.22, 0.82, 2.3), (0.14, 0.38, 0.88, 0.9), (-0.28, 0.34, 0.78, 3.1)]:
            add_cyl(bm_trunk, (tx, ty, 0.25 * sc), 0.075 * sc, 0.045 * sc, 0.52 * sc, segs=8)
            add_ico(bm_leaf, (tx, ty, 0.62 * sc), scale=(0.34 * sc, 0.32 * sc, 0.26 * sc), subdiv=2)
            add_ico(bm_leaf, (tx + 0.14 * sc, ty - 0.10 * sc, 0.54 * sc), scale=(0.24 * sc, 0.22 * sc, 0.20 * sc), subdiv=1)
            add_ico(bm_leaf, (tx - 0.13 * sc, ty + 0.11 * sc, 0.56 * sc), scale=(0.24 * sc, 0.23 * sc, 0.19 * sc), subdiv=1)
        for name, bm, mat in [('Trunk', bm_trunk, mats['timber']), ('Leaf', bm_leaf, mats['oak'])]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            objs.append(o)
        return normalize_and_ground_objects(objs, target_extent=1.66)

    elif kind == 'alpine-crag':
        imp = []
        for off, sc, rz in [((0, 0, 0), 1.0, 0.2), ((-0.55, 0.25, 0), 0.62, 1.8), ((0.52, -0.20, 0), 0.58, 3.4)]:
            imp.extend(import_cc0_model('boulder_01', offset=off, scale=sc, rot_z=rz))
        if imp:
            return normalize_and_ground_objects(imp, target_extent=1.65)
        bm_rock = bmesh.new()
        add_ico(bm_rock, (0, 0, 0.42), (0.62, 0.52, 0.48), subdiv=2)
        m = bpy.data.meshes.new(f'{kind}_Rock')
        bm_rock.to_mesh(m)
        bm_rock.free()
        o = bpy.data.objects.new(f'{kind}_Rock', m)
        o.data.materials.append(mats['basalt'])
        bpy.context.collection.objects.link(o)
        return normalize_and_ground_objects([o], target_extent=1.60)

    elif kind == 'marsh-reeds':
        bm_mud = bmesh.new()
        bm_reed = bmesh.new()
        bm_timber = bmesh.new()
        bm_ember = bmesh.new()
        add_cyl(bm_mud, (0, 0, 0.06), 0.84, 0.72, 0.12, segs=12)
        add_cyl(bm_mud, (-0.36, 0.24, 0.08), 0.42, 0.34, 0.14, segs=10)
        # Sunken wooden boardwalk planks + bog lantern
        for i in range(5):
            add_box(bm_timber, (-0.32 + i * 0.17, -0.20 + math.sin(i) * 0.03, 0.14), (0.13, 0.34, 0.045), rot_z=0.14)
        add_cyl(bm_timber, (0.36, 0.18, 0.36), 0.035, 0.030, 0.62, segs=6)
        add_box(bm_timber, (0.30, 0.18, 0.64), (0.20, 0.04, 0.04))
        add_box(bm_ember, (0.22, 0.18, 0.54), (0.09, 0.09, 0.12))
        for rx, ry, h, rz in [(-0.46, 0.22, 0.42, 0.2), (-0.38, 0.32, 0.48, -0.2), (0.48, -0.22, 0.38, 0.3), (0.14, 0.42, 0.44, -0.15), (-0.18, -0.44, 0.36, 0.25)]:
            add_cyl(bm_reed, (rx, ry, h * 0.5 + 0.06), 0.035, 0.028, h, segs=5, rot_x=rz * 0.4)
        for name, bm, mat in [('Mud', bm_mud, mats['earth']), ('Reed', bm_reed, mats['oak']), ('Timber', bm_timber, mats['timber']), ('Lantern', bm_ember, mats['ember'])]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            objs.append(o)
        return normalize_and_ground_objects(objs, target_extent=1.60)

    elif kind == 'farmland-plots':
        bm_earth = bmesh.new()
        bm_crop = bmesh.new()
        bm_stone = bmesh.new()
        bm_roof = bmesh.new()
        add_box(bm_earth, (0, 0, 0.03), (1.42, 1.24, 0.06))
        for r in range(5):
            add_box(bm_crop, (-0.22, -0.40 + r * 0.20, 0.09), (0.82, 0.11, 0.055))
        add_box(bm_stone, (0.44, 0.28, 0.20), (0.34, 0.28, 0.26))
        add_gable_roof(bm_roof, (0.44, 0.28, 0.33), (0.40, 0.34, 0.18))
        add_cyl(bm_stone, (-0.44, -0.34, 0.22), 0.16, 0.15, 0.32, segs=12)
        add_cyl(bm_roof, (-0.44, -0.34, 0.46), 0.19, 0.03, 0.22, segs=12)
        for name, bm, mat in [('Earth', bm_earth, mats['earth']), ('Crop', bm_crop, mats['wheat']), ('Stone', bm_stone, mats['stone']), ('Roof', bm_roof, mats['roof'])]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            apply_bevel(o, width=0.006, segments=1)
            objs.append(o)
        return normalize_and_ground_objects(objs, target_extent=1.64)

    elif kind == 'hamlet-village':
        bm_earth = bmesh.new()
        bm_stone = bmesh.new()
        bm_timber = bmesh.new()
        bm_roof = bmesh.new()
        bm_wheat = bmesh.new()
        # Irregular cobble green yard (replaces geometric octagon disc & bright orange block)
        for ox, oy, rx in [(-0.22, 0.14, 0.44), (0.24, 0.12, 0.42), (0.0, -0.22, 0.46)]:
            add_cyl(bm_earth, (ox, oy, 0.015), rx, rx * 0.94, 0.03, segs=12)
        for hx, hy, sx, sy, rz in [
            (-0.36, 0.22, 0.44, 0.30, 0.16),
            (0.32, 0.24, 0.38, 0.28, -0.26),
            (-0.14, -0.34, 0.48, 0.32, 0.06),
            (0.38, -0.20, 0.28, 0.24, 0.34),
        ]:
            add_box(bm_stone, (hx, hy, 0.08), (sx + 0.04, sy + 0.04, 0.08), rot_z=rz)
            add_box(bm_timber, (hx, hy, 0.19), (sx, sy, 0.18), rot_z=rz)
            add_gable_roof(bm_roof, (hx, hy, 0.28), (sx + 0.09, sy + 0.09, 0.20), rot_z=rz)
            # Stone chimney
            add_box(bm_stone, (hx + sx * 0.22, hy, 0.34), (0.08, 0.08, 0.22), rot_z=rz)
        # Village stone draw-well & wheat cart in square
        add_cyl(bm_stone, (0.04, 0.02, 0.09), 0.12, 0.11, 0.12, segs=10)
        add_gable_roof(bm_roof, (0.04, 0.02, 0.22), (0.18, 0.16, 0.09))
        add_cyl(bm_wheat, (-0.36, -0.10, 0.09), 0.12, 0.04, 0.12, segs=8)
        for name, bm, mat in [
            ('Yard', bm_earth, mats['earth']), ('Stone', bm_stone, mats['stone']),
            ('Timber', bm_timber, mats['timber']), ('Roof', bm_roof, mats['roof']), ('Hay', bm_wheat, mats['wheat']),
        ]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            apply_bevel(o, width=0.005, segments=1)
            objs.append(o)
        return normalize_and_ground_objects(objs, target_extent=1.62)

    elif kind == 'mine-camp':
        imp = import_cc0_model('boulder_01', offset=(0.14, 0.22, 0.0), scale=0.82, rot_z=0.5)
        bm_timber = bmesh.new()
        bm_iron = bmesh.new()
        bm_ember = bmesh.new()
        add_box(bm_timber, (-0.18, -0.26, 0.24), (0.07, 0.07, 0.40))
        add_box(bm_timber, (0.18, -0.26, 0.24), (0.07, 0.07, 0.40))
        add_box(bm_timber, (0.0, -0.26, 0.46), (0.46, 0.09, 0.07))
        add_box(bm_timber, (-0.18, -0.44, 0.04), (0.48, 0.04, 0.03), rot_z=0.2)
        add_box(bm_iron, (-0.42, -0.46, 0.14), (0.24, 0.16, 0.14), rot_z=0.2)
        add_cyl(bm_ember, (0.36, -0.34, 0.12), 0.10, 0.05, 0.14, segs=8)
        for name, bm, mat in [('Timber', bm_timber, mats['timber']), ('Iron', bm_iron, mats['dark_iron']), ('Forge', bm_ember, mats['ember'])]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            apply_bevel(o, width=0.005, segments=1)
            objs.append(o)
        return normalize_and_ground_objects(objs + imp, target_extent=1.62)

    elif kind == 'trade-wagon':
        bm_timber = bmesh.new()
        bm_canvas = bmesh.new()
        bm_iron = bmesh.new()
        # Covered merchant wain facing +X
        add_box(bm_timber, (0.0, 0.0, 0.26), (0.88, 0.46, 0.18))
        add_cyl(bm_canvas, (0.0, 0.0, 0.46), 0.26, 0.26, 0.84, segs=12, rot_x=math.pi * 0.5, rot_z=math.pi * 0.5)
        for wx in (-0.30, 0.28):
            for wy in (-0.28, 0.28):
                add_cyl(bm_iron, (wx, wy, 0.16), 0.15, 0.15, 0.05, segs=12, rot_x=math.pi * 0.5)
        # Draft yoke & barrels
        add_box(bm_timber, (0.58, 0.0, 0.18), (0.36, 0.06, 0.05))
        add_cyl(bm_timber, (0.48, 0.14, 0.22), 0.11, 0.11, 0.26, segs=8, rot_x=math.pi * 0.5)
        for name, bm, mat in [('Timber', bm_timber, mats['timber']), ('Canvas', bm_canvas, mats['canvas']), ('Iron', bm_iron, mats['dark_iron'])]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            apply_bevel(o, width=0.005, segments=1)
            objs.append(o)
        return normalize_and_ground_objects(objs, target_extent=1.52)

    elif kind == 'merchant-ship':
        bm_timber = bmesh.new()
        bm_sail = bmesh.new()
        bm_gold = bmesh.new()
        add_boat_hull(bm_timber, length=1.22, beam=0.44, depth=0.24, z0=0.04)
        add_box(bm_timber, (-0.34, 0.0, 0.32), (0.28, 0.30, 0.14))
        add_cyl(bm_timber, (0.04, 0.0, 0.68), 0.035, 0.028, 0.94, segs=8)
        add_box(bm_timber, (0.08, 0.0, 0.98), (0.04, 0.66, 0.04))
        add_box(bm_sail, (0.14, 0.0, 0.72), (0.04, 0.58, 0.50), rot_y=0.16)
        add_box(bm_gold, (0.14, 0.0, 1.18), (0.26, 0.04, 0.07))
        for name, bm, mat in [('Hull', bm_timber, mats['timber']), ('Sail', bm_sail, mats['banner']), ('Gold', bm_gold, mats['gold'])]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            apply_bevel(o, width=0.005, segments=1)
            objs.append(o)
        return normalize_and_ground_objects(objs, target_extent=1.62)

    elif kind == 'river-barge':
        bm_timber = bmesh.new()
        bm_cargo = bmesh.new()
        bm_canvas = bmesh.new()
        add_boat_hull(bm_timber, length=1.24, beam=0.38, depth=0.16, z0=0.04)
        add_box(bm_timber, (-0.38, 0.0, 0.24), (0.22, 0.24, 0.14))
        for bx in (-0.08, 0.14, 0.34):
            add_cyl(bm_cargo, (bx, -0.05, 0.24), 0.08, 0.08, 0.16, segs=10)
            add_box(bm_canvas, (bx, 0.08, 0.23), (0.16, 0.12, 0.12))
        for name, bm, mat in [('Hull', bm_timber, mats['timber']), ('Cargo', bm_cargo, mats['cargo_wood']), ('Sack', bm_canvas, mats['canvas'])]:
            m = bpy.data.meshes.new(f'{kind}_{name}')
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(f'{kind}_{name}', m)
            o.data.materials.append(mat)
            bpy.context.collection.objects.link(o)
            apply_bevel(o, width=0.005, segments=1)
            objs.append(o)
        return normalize_and_ground_objects(objs, target_extent=1.52)

    return objs


def main():
    t0 = time.time()
    clear_scene()
    setup_agx_studio(samples=24, use_transparent=True, fmt='PNG', contrast_look=True)
    add_three_point_sprite_lights()
    add_shadow_catcher_plane(size=10.0)
    add_isometric_sprite_camera(ortho_scale=2.92, pitch_deg=40.0, yaw_deg=45.0, target_z=0.50)

    mats = {
        'stone': make_weathered_stone_mat(),
        'basalt': make_dark_basalt_mat(),
        'roof': make_slate_roof_mat(),
        'gold': make_forged_gold_mat(),
        'iron': make_forged_iron_mat(),
        'dark_iron': make_cc0_box_pbr_mat('DarkMineIronCC0', 'cliff_rock', tex_scale=2.6, tint_col=(0.24, 0.25, 0.28, 1.0), tint_mix=0.65, rough_min=0.45, rough_max=0.68)
            or make_dark_basalt_mat(),
        'cargo_wood': make_cc0_box_pbr_mat('CargoGoldOakCC0', 'rough_timber', tex_scale=2.2, tint_col=(0.68, 0.56, 0.28, 1.0), tint_mix=0.42)
            or make_timber_mat(),
        'timber': make_timber_mat(),
        'banner': make_banner_cloth_mat(),
        'ember': make_ember_glow_mat(),
        'pine': make_cc0_box_pbr_mat('PineNeedleCC0', 'meadow_grass', tex_scale=2.4, tint_col=(0.45, 0.62, 0.42, 1.0), tint_mix=0.42)
            or make_foliage_mat('PineNeedlePBR', (0.04, 0.11, 0.05, 1.0), (0.11, 0.24, 0.10, 1.0), scale=22.0),
        'oak': make_cc0_box_pbr_mat('OakCanopyCC0', 'forest_floor', tex_scale=2.2, tint_col=(0.56, 0.72, 0.44, 1.0), tint_mix=0.45)
            or make_foliage_mat('OakCanopyPBR', (0.06, 0.14, 0.05, 1.0), (0.16, 0.28, 0.11, 1.0), scale=16.0),
        'snow': make_cc0_box_pbr_mat('SnowCapCC0', 'snow_crust', tex_scale=2.2, tint_col=(0.94, 0.96, 1.0, 1.0), tint_mix=0.16)
            or make_foliage_mat('SnowCapPBR', (0.68, 0.74, 0.80, 1.0), (0.94, 0.96, 1.0, 1.0), scale=14.0),
        'earth': make_cc0_box_pbr_mat('BogEarthCC0', 'marsh_mud', tex_scale=2.0, tint_col=(0.58, 0.52, 0.42, 1.0), tint_mix=0.32)
            or make_weathered_stone_mat('BogEarthPBR', dark_col=(0.10, 0.08, 0.06, 1.0), light_col=(0.24, 0.20, 0.14, 1.0), scale=14.0, bump_strength=0.35),
        'wheat': make_weathered_stone_mat('CropWheatPBR', dark_col=(0.26, 0.24, 0.10, 1.0), light_col=(0.56, 0.46, 0.18, 1.0), scale=26.0, bump_strength=0.30),
        'canvas': make_banner_cloth_mat('CanvasPBR', base_col=(0.48, 0.43, 0.34, 1.0), hi_col=(0.68, 0.62, 0.50, 1.0)),
    }

    scene = bpy.context.scene
    scene.render.resolution_x = 256
    scene.render.resolution_y = 256

    for kind in PROP_KINDS:
        parts = build_prop(kind, mats)
        scene.render.filepath = os.path.join(PROPS_DIR, f'{kind}.png')
        bpy.ops.render.render(write_still=True)
        for o in parts:
            if o.name in bpy.data.objects:
                bpy.data.objects.remove(o, do_unlink=True)
        # Clear any imported child meshes too
        for o in list(bpy.data.objects):
            if o.type in ('MESH', 'EMPTY') and o.name not in ('ShadowCatcherGround', 'SpriteIsometricCam'):
                bpy.data.objects.remove(o, do_unlink=True)
        print(f'Rendered prop sprite: {kind}.png')

    sheet_path = os.path.join(SCRATCH_DIR, 'preview_props_v3.png')
    build_sprite_contact_sheet(PROPS_DIR, PROP_KINDS, sheet_path, cell_px=256)
    print(f'Baked 11 prop sprites + contact sheet in {time.time() - t0:.1f}s -> {sheet_path}')


if __name__ == '__main__':
    main()

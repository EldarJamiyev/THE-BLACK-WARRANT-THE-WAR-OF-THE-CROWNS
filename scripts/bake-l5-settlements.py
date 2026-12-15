"""
Offline Blender 5.3 Cycles AgX Pure-2D Architectural Plate Baker
Generates static 1280x800 Pure-2D top-down settlement grounds for L5 Living Settlement Mode:
  - assets/plates/l5/blackthorne_keep_l5.png
  - assets/plates/l5/frostgate_l5.png
Zero 3D runtime assets are ever exported; only static 2D PNG plates.
"""

import os
import math
import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "plates", "l5")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_rgba, roughness=0.78, metallic=0.05, emission_rgba=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = base_rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_rgba and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = emission_rgba
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(name, cx, cy, cz, sx, sy, sz, mat, rot_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, cy, cz))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sy, sz)
    obj.rotation_euler = (0.0, 0.0, rot_z)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, cx, cy, cz, radius, depth, mat, verts=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=(cx, cy, cz))
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_torch(name, x, y, z, glow_mat, energy=140.0):
    add_cyl(name + "_brazier", x, y, z, 0.16, 0.25, glow_mat, verts=12)
    ldata = bpy.data.lights.new(name=name + "_pt", type="POINT")
    ldata.energy = energy
    ldata.color = (1.0, 0.66, 0.30)
    ldata.shadow_soft_size = 0.45
    lobj = bpy.data.objects.new(name=name + "_light", object_data=ldata)
    lobj.location = (x, y, z + 0.55)
    bpy.context.collection.objects.link(lobj)


def setup_ortho_render(out_path, sun_rgba, sun_energy, world_rgba):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 800
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = out_path
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass

    world = bpy.data.worlds.new("L5World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = world_rgba
    bg.inputs["Strength"].default_value = 0.55

    # Orthographic top-down camera covering X in [-6.4, 6.4], Y in [-4.0, 4.0] (12.8 x 8.0 BU -> 1280x800 px)
    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 12.8
    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    cam_obj.location = (0.0, 0.0, 14.0)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # Directional NW 315° medieval dawn key light
    sun_data = bpy.data.lights.new("DawnSun", type="SUN")
    sun_data.energy = sun_energy
    sun_data.color = sun_rgba
    sun_data.angle = math.radians(6.0)
    sun_obj = bpy.data.objects.new("DawnSun", sun_data)
    sun_obj.rotation_euler = (math.radians(38.0), math.radians(-18.0), math.radians(35.0))
    bpy.context.collection.objects.link(sun_obj)


def px_to_bu(px, py):
    # Maps logical 1280x800 (top-left origin) -> Blender X [-6.4..6.4], Y [4.0..-4.0]
    return ((px - 640.0) / 100.0, (400.0 - py) / 100.0)


def bake_blackthorne_keep():
    clear_scene()
    out_path = os.path.join(OUT_DIR, "blackthorne_keep_l5.png")
    setup_ortho_render(out_path, (1.0, 0.85, 0.68), 2.8, (0.08, 0.09, 0.11, 1.0))

    mat_ground = make_mat("GroundBasalt", (0.14, 0.13, 0.11, 1.0), roughness=0.92)
    mat_cobble = make_mat("CobbleYard", (0.20, 0.18, 0.15, 1.0), roughness=0.86)
    mat_wall = make_mat("BasaltWall", (0.23, 0.21, 0.19, 1.0), roughness=0.80)
    mat_slate = make_mat("SlateRoof", (0.12, 0.14, 0.17, 1.0), roughness=0.68, metallic=0.12)
    mat_timber = make_mat("OakTimber", (0.28, 0.19, 0.11, 1.0), roughness=0.76)
    mat_garden = make_mat("GardenTurf", (0.11, 0.21, 0.12, 1.0), roughness=0.92)
    mat_rose = make_mat("RoseBeds", (0.45, 0.10, 0.12, 1.0), roughness=0.75)
    mat_brass = make_mat("BrassTrim", (0.58, 0.44, 0.20, 1.0), roughness=0.38, metallic=0.75)
    mat_flame = make_mat("TorchFlame", (1.0, 0.55, 0.18, 1.0), roughness=0.4, emission_rgba=(1.0, 0.58, 0.18, 1.0), emission_strength=9.0)

    # Outer ground + raised inner bailey
    add_box("BaseEarth", 0, 0, -0.25, 14.0, 9.0, 0.5, mat_ground)
    add_box("InnerBailey", 0, -0.1, 0.01, 11.4, 6.8, 0.04, mat_cobble)
    add_cyl("CentralCompass", 0.0, -0.15, 0.04, 1.15, 0.05, mat_wall, verts=32)
    add_cyl("CentralSeal", 0.0, -0.15, 0.07, 0.35, 0.04, mat_brass, verts=24)

    # Perimeter curtain walls & corner watchtowers
    add_box("WallN", 0, 3.65, 0.55, 12.2, 0.42, 1.1, mat_wall)
    add_box("WallS_L", -3.9, -3.65, 0.55, 4.4, 0.42, 1.1, mat_wall)
    add_box("WallS_R", 3.9, -3.65, 0.55, 4.4, 0.42, 1.1, mat_wall)
    add_box("WallW", -6.0, 0, 0.55, 0.42, 7.6, 1.1, mat_wall)
    add_box("WallE", 6.0, 0, 0.55, 0.42, 7.6, 1.1, mat_wall)
    for tx, ty in [(-6.0, 3.65), (6.0, 3.65), (-6.0, -3.65), (6.0, -3.65)]:
        add_cyl(f"Tower_{tx}_{ty}", tx, ty, 0.85, 0.58, 1.7, mat_wall, verts=16)
        add_cyl(f"TowerCap_{tx}_{ty}", tx, ty, 1.72, 0.48, 0.15, mat_slate, verts=16)

    # 1. Great Hall & Sovereign Steps (640, 175) -> (0, 2.25)
    gx, gy = px_to_bu(640, 175)
    add_box("GreatHallBody", gx, gy + 0.1, 0.55, 3.4, 1.35, 1.1, mat_wall)
    add_box("GreatHallRoof", gx, gy + 0.1, 1.22, 3.55, 1.45, 0.28, mat_slate)
    add_box("GreatHallRidge", gx, gy + 0.1, 1.40, 3.4, 0.16, 0.12, mat_brass)
    add_box("SovereignSteps", gx, gy - 0.72, 0.12, 1.6, 0.36, 0.24, mat_wall)

    # 2. Aliya's Rose Conservatory (215, 290)
    rx, ry = px_to_bu(215, 290)
    add_box("RoseTurf", rx, ry, 0.06, 2.3, 1.7, 0.08, mat_garden)
    for ox, oy in [(-0.65, 0.4), (0.65, 0.4), (-0.65, -0.4), (0.65, -0.4)]:
        add_box(f"RoseBed_{ox}_{oy}", rx + ox, ry + oy, 0.14, 0.75, 0.42, 0.14, mat_rose)
    add_cyl("GardenFountain", rx, ry, 0.16, 0.28, 0.22, mat_wall, verts=16)

    # 3. Black Banner Drill Square (1030, 315)
    bx, by = px_to_bu(1030, 315)
    add_box("BarracksHall", bx + 0.55, by + 0.45, 0.45, 1.5, 0.85, 0.9, mat_wall)
    add_box("BarracksRoof", bx + 0.55, by + 0.45, 0.98, 1.62, 0.95, 0.22, mat_slate)
    add_box("DrillPaving", bx - 0.15, by - 0.15, 0.04, 2.4, 1.8, 0.05, mat_cobble)

    # 4. Winter Granary & Vaults (245, 585)
    grx, gry = px_to_bu(245, 585)
    add_box("GranaryVault1", grx - 0.55, gry, 0.45, 1.1, 1.25, 0.9, mat_timber)
    add_box("GranaryVault2", grx + 0.65, gry, 0.45, 1.0, 1.25, 0.9, mat_timber)
    add_box("GranaryRoof1", grx - 0.55, gry, 0.98, 1.2, 1.35, 0.2, mat_slate)
    add_box("GranaryRoof2", grx + 0.65, gry, 0.98, 1.1, 1.35, 0.2, mat_slate)

    # 5. Armoury & Fief Forge (1020, 605)
    sx, sy = px_to_bu(1020, 605)
    add_box("SmithyHall", sx, sy, 0.42, 2.2, 1.25, 0.84, mat_wall)
    add_box("SmithyRoof", sx, sy, 0.92, 2.32, 1.35, 0.2, mat_timber)
    add_torch("ForgeHearth", sx - 0.85, sy + 0.35, 0.35, mat_flame, energy=210.0)

    # 6. Blackthorne Gatehouse (640, 710)
    gtx, gty = px_to_bu(640, 710)
    add_box("GateTowerL", gtx - 1.15, gty, 0.72, 0.9, 0.95, 1.44, mat_wall)
    add_box("GateTowerR", gtx + 1.15, gty, 0.72, 0.9, 0.95, 1.44, mat_wall)
    add_box("GateBridge", gtx, gty, 1.18, 1.6, 0.72, 0.45, mat_wall)
    add_box("GateRoad", gtx, gty - 0.1, 0.03, 1.35, 1.25, 0.04, mat_ground)

    # Atmospheric courtyard braziers
    for px, py in [(520, 260), (760, 260), (480, 660), (800, 660), (890, 315), (370, 520)]:
        tx, ty = px_to_bu(px, py)
        add_torch(f"Brazier_{px}_{py}", tx, ty, 0.18, mat_flame, energy=115.0)

    bpy.ops.render.render(write_still=True)


def bake_frostgate():
    clear_scene()
    out_path = os.path.join(OUT_DIR, "frostgate_l5.png")
    setup_ortho_render(out_path, (0.85, 0.92, 1.0), 3.0, (0.12, 0.15, 0.19, 1.0))

    mat_snow = make_mat("PassSnow", (0.52, 0.58, 0.64, 1.0), roughness=0.90)
    mat_cobble = make_mat("FrostCobble", (0.22, 0.25, 0.28, 1.0), roughness=0.84)
    mat_wall = make_mat("FrostGranite", (0.26, 0.29, 0.33, 1.0), roughness=0.78)
    mat_slate = make_mat("IceSlate", (0.14, 0.18, 0.23, 1.0), roughness=0.62, metallic=0.14)
    mat_timber = make_mat("PineTimber", (0.28, 0.20, 0.13, 1.0), roughness=0.78)
    mat_flame = make_mat("FrostBrazier", (1.0, 0.58, 0.22, 1.0), roughness=0.4, emission_rgba=(1.0, 0.58, 0.22, 1.0), emission_strength=9.5)

    add_box("PassGround", 0, 0, -0.25, 14.0, 9.0, 0.5, mat_snow)
    add_box("FortYard", 0, 0, 0.02, 10.6, 6.8, 0.05, mat_cobble)

    # Steep alpine gorge cliffs flanking west & east
    add_box("CliffW", -6.15, 0, 1.1, 1.1, 8.6, 2.2, mat_wall)
    add_box("CliffE", 6.15, 0, 1.1, 1.1, 8.6, 2.2, mat_wall)

    # 1. Warden's Pass Keep (640, 170)
    cx, cy = px_to_bu(640, 170)
    add_box("PassKeep", cx, cy, 0.65, 3.1, 1.3, 1.3, mat_wall)
    add_box("PassKeepRoof", cx, cy, 1.40, 3.2, 1.4, 0.26, mat_slate)

    # 2. Goldmere Grain Exchange Yard (245, 410)
    ex, ey = px_to_bu(245, 410)
    add_box("ExchangeDeck", ex, ey, 0.06, 2.7, 2.0, 0.08, mat_cobble)
    add_box("CustomsHouse", ex - 0.7, ey + 0.55, 0.42, 1.15, 0.85, 0.84, mat_timber)
    add_box("CustomsRoof", ex - 0.7, ey + 0.55, 0.92, 1.25, 0.95, 0.2, mat_slate)

    # 3. Closed-Frontier Ramparts (1035, 380)
    rx, ry = px_to_bu(1035, 380)
    add_box("RampartWall", rx + 0.5, ry, 0.75, 1.1, 2.2, 1.5, mat_wall)
    add_box("WatchTower", rx + 0.5, ry + 0.9, 1.1, 0.95, 0.95, 2.2, mat_wall)

    # 4. Courier Stables (265, 660)
    stx, sty = px_to_bu(265, 660)
    add_box("Stables", stx, sty, 0.38, 2.3, 1.05, 0.76, mat_timber)
    add_box("StablesRoof", stx, sty, 0.82, 2.42, 1.18, 0.18, mat_slate)

    # 5. South Pass Writ Checkpoint (640, 705)
    sgx, sgy = px_to_bu(640, 705)
    add_box("SouthGateL", sgx - 1.2, sgy, 0.78, 1.0, 1.05, 1.56, mat_wall)
    add_box("SouthGateR", sgx + 1.2, sgy, 0.78, 1.0, 1.05, 1.56, mat_wall)
    add_box("SouthArch", sgx, sgy, 1.28, 1.6, 0.8, 0.46, mat_wall)

    for px, py in [(520, 260), (760, 260), (480, 660), (800, 660), (360, 410), (920, 380)]:
        tx, ty = px_to_bu(px, py)
        add_torch(f"FrostTorch_{px}_{py}", tx, ty, 0.18, mat_flame, energy=125.0)

    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    bake_blackthorne_keep()
    bake_frostgate()
    print("L5_PLATES_BAKED_OK")

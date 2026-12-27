"""
tools/verify_glb_math.py — Deterministic Pre-Godot Blender 5.3 3D Math, Manifold, Normal Flux & Pivot Gate.

Usage:
  blender --background --python-exit-code 1 --python tools/verify_glb_math.py -- <glb_path_1> [glb_path_2 ...]

Exits 0 ONLY when every supplied GLB passes all geometric, normal-flux, vertex-bounds, and material invariants.
Exits 1 with structured JSON diagnostics whenever ANY defect is detected.
"""
import sys
import os
import json
import math
import bpy
import bmesh
from mathutils import Vector

ARCH_KEYWORDS = ("keep", "tower", "castle", "fort", "bridge", "harbor", "capital", "cathedral", "citadel", "wall", "hall", "hamlet")
ORGANIC_KEYWORDS = ("mortuus", "horse", "mount", "char_", "wolf", "knight", "soldier", "courtier", "rider")
HARBOR_KEYWORDS = ("harbor", "dock", "port")
OPAQUE_KEYWORDS = ("stone", "brick", "rock", "wall", "keep", "tower", "castle", "armor", "iron", "steel", "metal", "wood", "oak", "timber", "roof", "plinth")


def parse_cli_paths():
    if "--" not in sys.argv:
        return []
    idx = sys.argv.index("--")
    return [p for p in sys.argv[idx + 1:] if p.strip()]


def classify_asset(path_lower: str) -> str:
    if any(k in path_lower for k in HARBOR_KEYWORDS):
        return "harbor"
    if any(k in path_lower for k in ORGANIC_KEYWORDS):
        return "organic"
    if any(k in path_lower for k in ARCH_KEYWORDS):
        return "architecture"
    return "prop"


def audit_glb(glb_path: str) -> dict:
    abs_path = os.path.abspath(glb_path)
    report = {
        "file": glb_path,
        "exists": os.path.exists(abs_path),
        "category": classify_asset(glb_path.lower()),
        "pass": False,
        "violations": [],
        "metrics": {},
    }
    if not report["exists"]:
        report["violations"].append(f"MISSING_FILE: {abs_path}")
        return report

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = "METRIC"
    bpy.context.scene.unit_settings.scale_length = 1.0

    bpy.ops.import_scene.gltf(filepath=abs_path)
    bpy.context.view_layer.update()

    mesh_objs = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.data is not None]
    if not mesh_objs:
        report["violations"].append("NO_MESH_OBJECTS")
        return report

    total_verts = 0
    total_tris = 0
    total_edges = 0
    open_boundary_edges = 0
    non_manifold_edges = 0
    bad_det_objects = []
    non_unit_scale_objects = []
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    flux_sum = 0.0
    total_area = 0.0
    vertical_wall_hole_edges = 0
    z_bins_area = [0.0] * 10
    z_bins_hole_edges = [0] * 10
    all_world_verts = []
    mat_audit = []
    transparent_opaque_mats = []
    missing_tex_mats = []
    untextured_mats = []

    # First pass: compute global world bounds across all applied vertex positions
    for obj in mesh_objs:
        mw = obj.matrix_world.copy()
        det = mw.determinant()
        if det <= 0.0001:
            bad_det_objects.append({"name": obj.name, "det": round(det, 5)})
        sc = obj.scale
        if any(abs(c - 1.0) > 0.02 for c in (sc.x, sc.y, sc.z)):
            non_unit_scale_objects.append({"name": obj.name, "scale": [round(sc.x, 4), round(sc.y, 4), round(sc.z, 4)]})
        for v in obj.data.vertices:
            wp = mw @ v.co
            all_world_verts.append(wp)
            min_v.x = min(min_v.x, wp.x)
            min_v.y = min(min_v.y, wp.y)
            min_v.z = min(min_v.z, wp.z)
            max_v.x = max(max_v.x, wp.x)
            max_v.y = max(max_v.y, wp.y)
            max_v.z = max(max_v.z, wp.z)

    if not all_world_verts:
        report["violations"].append("EMPTY_VERTEX_BUFFER")
        return report

    centroid = (min_v + max_v) * 0.5
    size = max_v - min_v
    height = max(0.0001, size.z)

    # Second pass: bmesh topology, open boundary loops, wall holes, Gauss outward normal flux
    for obj in mesh_objs:
        mw = obj.matrix_world.copy()
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.transform(bm, matrix=mw, verts=bm.verts)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.verts.ensure_lookup_table()
        bm.edges.ensure_lookup_table()
        bm.faces.ensure_lookup_table()

        total_verts += len(bm.verts)
        total_tris += len(bm.faces)
        total_edges += len(bm.edges)

        for e in bm.edges:
            lfc = len(e.link_faces)
            if lfc == 1:
                open_boundary_edges += 1
                ez = 0.5 * (e.verts[0].co.z + e.verts[1].co.z)
                rel_z = (ez - min_v.z) / height
                b_idx = max(0, min(9, int(rel_z * 10)))
                z_bins_hole_edges[b_idx] += 1
                # Boundary edges strictly above base (10%..92% height) indicate gaping wall/roof holes!
                if 0.10 < rel_z < 0.92:
                    vertical_wall_hole_edges += 1
            elif lfc != 2:
                non_manifold_edges += 1

        for f in bm.faces:
            area = f.calc_area()
            total_area += area
            fc = f.calc_center_median()
            flux_sum += (fc - centroid).dot(f.normal) * area
            rel_z = (fc.z - min_v.z) / height
            b_idx = max(0, min(9, int(rel_z * 10)))
            z_bins_area[b_idx] += area

        bm.free()

        # Material hygiene audit
        for m in obj.data.materials:
            if m is None:
                continue
            blend_mode = getattr(m, "blend_method", "OPAQUE")
            has_tex = False
            missing_img = False
            alpha_link = False
            if m.use_nodes and m.node_tree:
                for n in m.node_tree.nodes:
                    if n.type == "TEX_IMAGE":
                        has_tex = True
                        img = n.image
                        if img is None or img.size[0] == 0 or img.size[1] == 0:
                            missing_img = True
                    elif n.type == "BSDF_PRINCIPLED":
                        a_in = n.inputs.get("Alpha")
                        if a_in is not None:
                            if a_in.is_linked or (a_in.default_value < 0.99):
                                alpha_link = True
            mname_low = m.name.lower()
            is_opaque_role = (
                report["category"] in ("architecture", "harbor")
                or any(k in mname_low for k in OPAQUE_KEYWORDS)
            )
            if is_opaque_role and (blend_mode == "BLEND" or alpha_link):
                transparent_opaque_mats.append({"name": m.name, "blend_method": blend_mode, "alpha_linked": alpha_link})
            if missing_img:
                missing_tex_mats.append(m.name)
            if not has_tex:
                untextured_mats.append(m.name)
            mat_audit.append({
                "name": m.name,
                "blend_method": blend_mode,
                "has_texture": has_tex,
                "missing_image": missing_img,
                "alpha_linked": alpha_link,
            })

    # Detect internal horizontal voids / floating-floor gaps (e.g., Jenga wall gaps or stilt air gaps)
    # Count empty or ultra-sparse vertical slices between 15% and 85% height
    avg_bin_area = (total_area / 10.0) if total_area > 0 else 0.0
    sparse_mid_slices = [i for i in range(1, 9) if avg_bin_area > 0 and z_bins_area[i] < avg_bin_area * 0.12]

    # Detect stilt / floating base footprint: compare bottom 15% slice area vs mid/upper deck area
    bottom_area_ratio = (z_bins_area[0] + z_bins_area[1]) / max(0.0001, total_area)
    # Check vertex Z distribution above vs below origin (z = 0)
    verts_below_zero = sum(1 for v in all_world_verts if v.z < -0.05)
    verts_above_zero = sum(1 for v in all_world_verts if v.z >= -0.05)
    below_zero_frac = verts_below_zero / max(1, len(all_world_verts))

    open_edge_ratio = open_boundary_edges / max(1, total_edges)
    wall_hole_ratio = vertical_wall_hole_edges / max(1, total_edges)
    horiz_span = max(size.x, size.y)
    aspect_h_to_w = size.z / max(0.0001, horiz_span)

    # Organic boxiness check: inspect face normal axis alignment (boxes/primitives have >65% axis-aligned faces)
    axis_aligned_area = 0.0
    if report["category"] == "organic":
        for obj in mesh_objs:
            mw = obj.matrix_world.copy()
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bmesh.ops.transform(bm, matrix=mw, verts=bm.verts)
            for f in bm.faces:
                n = f.normal
                if max(abs(n.x), abs(n.y), abs(n.z)) > 0.96:
                    axis_aligned_area += f.calc_area()
            bm.free()
    box_axis_ratio = axis_aligned_area / max(0.0001, total_area) if report["category"] == "organic" else 0.0

    report["metrics"] = {
        "mesh_objects": len(mesh_objs),
        "vertices": total_verts,
        "triangles": total_tris,
        "edges": total_edges,
        "open_boundary_edges": open_boundary_edges,
        "open_edge_ratio": round(open_edge_ratio, 4),
        "vertical_wall_hole_edges": vertical_wall_hole_edges,
        "wall_hole_ratio": round(wall_hole_ratio, 4),
        "non_manifold_edges": non_manifold_edges,
        "gauss_outward_flux": round(flux_sum, 4),
        "vertex_min_xyz": [round(min_v.x, 4), round(min_v.y, 4), round(min_v.z, 4)],
        "vertex_max_xyz": [round(max_v.x, 4), round(max_v.y, 4), round(max_v.z, 4)],
        "aabb_size_xyz": [round(size.x, 4), round(size.y, 4), round(size.z, 4)],
        "aspect_height_to_width": round(aspect_h_to_w, 3),
        "below_zero_vertex_fraction": round(below_zero_frac, 4),
        "bottom_slice_area_ratio": round(bottom_area_ratio, 4),
        "sparse_mid_slices": sparse_mid_slices,
        "organic_box_axis_ratio": round(box_axis_ratio, 4),
        "material_count": len(mat_audit),
        "untextured_materials": untextured_mats,
        "transparent_opaque_materials": transparent_opaque_mats,
        "missing_texture_materials": missing_tex_mats,
        "bad_determinant_objects": bad_det_objects,
        "non_unit_scale_objects": non_unit_scale_objects,
    }

    # --- ENFORCE HARD DETERMINISTIC INVARIANTS ---
    if bad_det_objects:
        report["violations"].append(f"NEGATIVE_OR_ZERO_DETERMINANT: {bad_det_objects}")
    if non_unit_scale_objects:
        report["violations"].append(f"UNAPPLIED_SCALE: {non_unit_scale_objects}")
    if flux_sum <= 0.0:
        report["violations"].append(f"INVERTED_GAUSS_FLUX: flux={round(flux_sum, 4)} <= 0 (inside-out normals)")
    if transparent_opaque_mats:
        report["violations"].append(f"TRANSPARENT_OPAQUE_MATERIAL: {transparent_opaque_mats}")
    if missing_tex_mats:
        report["violations"].append(f"MISSING_PACKED_TEXTURES: {missing_tex_mats}")
    if len(mat_audit) == 0:
        report["violations"].append("NO_MATERIALS")
    if len(untextured_mats) == len(mat_audit) and len(mat_audit) > 0:
        report["violations"].append(f"ZERO_PBR_TEXTURES: all {len(mat_audit)} materials are untextured flat colors ({untextured_mats})")

    if report["category"] == "architecture":
        if vertical_wall_hole_edges > 24 or wall_hole_ratio > 0.015:
            report["violations"].append(
                f"ARCHITECTURAL_WALL_HOLES: vertical_wall_hole_edges={vertical_wall_hole_edges} (ratio={round(wall_hole_ratio, 4)} > 0.015)"
            )
        if non_manifold_edges > 16:
            report["violations"].append(f"NON_MANIFOLD_ARCHITECTURE: non_manifold_edges={non_manifold_edges}")
        if sparse_mid_slices:
            report["violations"].append(f"HORIZONTAL_GAP_SLICES: sparse_mid_slices={sparse_mid_slices}")
        if min_v.z > 0.12:
            report["violations"].append(f"FLOATING_ABOVE_ORIGIN: vertex_min_z={round(min_v.z, 4)}m > 0.12m")

    if report["category"] == "harbor":
        if min_v.z < -0.50 and bottom_area_ratio < 0.18:
            report["violations"].append(
                f"STILTED_HARBOR_OFFSET: vertex_min_z={round(min_v.z, 4)}m with thin stilt base ratio={round(bottom_area_ratio, 4)} < 0.18 (docks float on stilts if lifted by -min_z!)"
            )
        if min_v.z > 0.15:
            report["violations"].append(f"FLOATING_HARBOR_BASE: vertex_min_z={round(min_v.z, 4)}m > 0.15m")
        if vertical_wall_hole_edges > 40:
            report["violations"].append(f"HARBOR_OPEN_HOLES: vertical_wall_hole_edges={vertical_wall_hole_edges}")

    if report["category"] == "organic":
        if min_v.z > 0.08 or min_v.z < -0.15:
            report["violations"].append(f"BAD_GROUND_PIVOT: vertex_min_z={round(min_v.z, 4)}m (expected [-0.15, 0.08])")
        if box_axis_ratio > 0.35:
            report["violations"].append(
                f"PROCEDURAL_BOX_ANATOMY: {round(box_axis_ratio * 100, 1)}% of surface area is axis-aligned flat box planes (threshold <= 35%)"
            )
        if total_tris < 1200:
            report["violations"].append(f"LOW_DETAIL_PRIMITIVE_HERO: triangles={total_tris} < 1200 (fails sculpted hero art bar)")

    report["pass"] = len(report["violations"]) == 0
    return report


def main():
    paths = parse_cli_paths()
    if not paths:
        print(json.dumps({"error": "No GLB paths provided after --"}))
        sys.exit(2)

    results = [audit_glb(p) for p in paths]
    all_pass = all(r["pass"] for r in results)
    summary = {
        "tool": "verify_glb_math.py",
        "total": len(results),
        "passed": sum(1 for r in results if r["pass"]),
        "failed": sum(1 for r in results if not r["pass"]),
        "all_pass": all_pass,
        "results": results,
    }
    print("GLB_MATH_JSON_BEGIN")
    print(json.dumps(summary, indent=2))
    print("GLB_MATH_JSON_END")
    sys.exit(0 if all_pass else 1)


if __name__ == "__main__":
    main()

class_name VATCrowdRenderer
extends Node3D
## VATCrowdRenderer — Wave 8 6-Culture Multi-Archetype Baked-VAT Crowd Engine (350-500+ soldiers @ 60+ FPS).
## Renders up to 6 distinct cultural archetypes via 1 MultiMeshInstance3D draw call each (<= 6 DC total!),
## driven by Blender-baked VAT atlases (`res://assets/models/vat/` + `vat_crowd.gdshader`) with
## 7 animation clips, cultural PBR armor/roughness profiles, < 35.0m Skeleton3D handoff API,
## and an O(1) dirty-tracked 2D Spatial Hash Grid.

const NEAR_RIG_RADIUS_M: float = 35.0
const CELL_SIZE_M: float = 3.0
const VAT_MANIFEST_PATH: String = "res://assets/models/vat/vat_manifest.json"
const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")

const ARCHETYPE_IDS: Array[String] = [
	"black_banner_infantry",
	"black_banner_crossbow",
	"ashen_legionary",
	"steppe_horse_archer",
	"skeld_huscarl",
	"northern_levy"
]

enum AnimClip { IDLE = 0, WALK = 1, RUN = 2, CHARGE = 3, ATTACK = 4, SHIELD_RAISE = 5, DEATH = 6 }

var units: Array[Dictionary] = []
var _spatial_grid: Dictionary = {}
var _arch_mmis: Dictionary = {}
var _arch_indices: Dictionary = {}
var _arch_scales: Dictionary = {}
var _vat_manifest: Dictionary = {}
var _mesh_cache: Dictionary = {}
var _observer_pos: Vector3 = Vector3(0.0, 4.0, 28.0)
var _active_vat_count: int = 0
var _using_baked_vat: bool = false
var _step_tick: int = 0
var _dirty_grid: bool = true
var _dirty_mm: bool = true


func _ready() -> void:
	_load_vat_manifest()
	_build_crowd_multimeshes()


func _exit_tree() -> void:
	_SkeletonLOD.set_vat_troop_count(0)


func is_using_baked_vat() -> bool:
	return _using_baked_vat


func get_active_vat_count() -> int:
	return _active_vat_count


func get_archetype_ids() -> Array[String]:
	return ARCHETYPE_IDS.duplicate()


func get_archetype_draw_call_count() -> int:
	var dc: int = 0
	for aid: String in ARCHETYPE_IDS:
		var mmi: MultiMeshInstance3D = _arch_mmis.get(aid) as MultiMeshInstance3D
		if mmi != null and mmi.multimesh != null and mmi.multimesh.instance_count > 0:
			dc += 1
	return dc


func get_archetype_counts() -> Dictionary:
	var out: Dictionary = {}
	for aid: String in ARCHETYPE_IDS:
		var idxs: Array = _arch_indices.get(aid, []) as Array
		out[aid] = idxs.size()
	return out


func _load_vat_manifest() -> void:
	_vat_manifest.clear()
	if not FileAccess.file_exists(VAT_MANIFEST_PATH):
		return
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(VAT_MANIFEST_PATH))
	if parsed is Dictionary:
		_vat_manifest = (parsed as Dictionary).get("archetypes", {}) as Dictionary


func _extract_lod_mesh_and_albedo(glb_path: String) -> Dictionary:
	if _mesh_cache.has(glb_path):
		return _mesh_cache[glb_path] as Dictionary
	var out: Dictionary = {"mesh": null, "albedo": null}
	var inst: Node3D = WeaponSocketRig.load_glb_instance(glb_path)
	if inst == null:
		return out
	var stack: Array[Node] = [inst]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is MeshInstance3D and (cur as MeshInstance3D).mesh != null:
			var mi: MeshInstance3D = cur as MeshInstance3D
			if out["mesh"] == null:
				out["mesh"] = mi.mesh.duplicate() as Mesh
			if out["albedo"] == null and mi.mesh.get_surface_count() > 0:
				var mat: Material = mi.get_active_material(0)
				if mat is BaseMaterial3D and (mat as BaseMaterial3D).albedo_texture != null:
					out["albedo"] = (mat as BaseMaterial3D).albedo_texture
		for ch: Node in cur.get_children():
			stack.append(ch)
	inst.free()
	_mesh_cache[glb_path] = out
	return out


func _build_archetype_material(arch_key: String, fallback_albedo: Texture2D) -> ShaderMaterial:
	var mat: ShaderMaterial = ShaderMaterial.new()
	mat.shader = ResourceLoader.load("res://shaders/vat_crowd.gdshader") as Shader
	if fallback_albedo != null:
		mat.set_shader_parameter("albedo_tex", fallback_albedo)
		mat.set_shader_parameter("has_albedo_tex", true)
	var arch_v: Variant = _vat_manifest.get(arch_key, null)
	if arch_v is Dictionary:
		var arch: Dictionary = arch_v as Dictionary
		var vat_path: String = str(arch.get("vat_pos_tex", ""))
		if not vat_path.is_empty() and ResourceLoader.exists(vat_path):
			var vat_tex: Texture2D = ResourceLoader.load(vat_path) as Texture2D
			if vat_tex != null:
				mat.set_shader_parameter("vat_pos_tex", vat_tex)
				mat.set_shader_parameter("has_vat_tex", true)
				_using_baked_vat = true
		var dmin: Array = arch.get("delta_min", [-0.6, -1.2, -0.6]) as Array
		var dmax: Array = arch.get("delta_max", [0.6, 1.2, 0.6]) as Array
		if dmin.size() == 3 and dmax.size() == 3:
			mat.set_shader_parameter("vat_delta_min", Vector3(float(dmin[0]), float(dmin[1]), float(dmin[2])))
			mat.set_shader_parameter("vat_delta_max", Vector3(float(dmax[0]), float(dmax[1]), float(dmax[2])))
		mat.set_shader_parameter("vat_tex_height", float(arch.get("tex_height", 88)))
		var bc: Array = arch.get("base_color", [0.28, 0.29, 0.31]) as Array
		var tc: Array = arch.get("trim_color", [0.42, 0.34, 0.24]) as Array
		if bc.size() == 3:
			mat.set_shader_parameter("culture_base_tint", Vector3(float(bc[0]), float(bc[1]), float(bc[2])))
		if tc.size() == 3:
			mat.set_shader_parameter("culture_trim_tint", Vector3(float(tc[0]), float(tc[1]), float(tc[2])))
		mat.set_shader_parameter("culture_roughness_bias", float(arch.get("roughness_bias", 0.0)))
		mat.set_shader_parameter("culture_metallic_bias", float(arch.get("metallic_bias", 0.0)))
		var clips: Dictionary = arch.get("clips", {}) as Dictionary
		var cmap: Dictionary = {
			"idle": "clip_idle", "walk": "clip_walk", "run": "clip_run",
			"charge": "clip_charge", "attack": "clip_attack",
			"shield_raise": "clip_shield", "death": "clip_death"
		}
		for ck: String in cmap.keys():
			if clips.has(ck):
				var cd: Dictionary = clips[ck] as Dictionary
				mat.set_shader_parameter(str(cmap[ck]), Vector2(float(cd.get("start_row", 0)), float(cd.get("frame_count", 12))))
	return mat


func _build_crowd_multimeshes() -> void:
	_arch_mmis.clear()
	_arch_indices.clear()
	_arch_scales.clear()
	for aid: String in ARCHETYPE_IDS:
		var arch: Dictionary = _vat_manifest.get(aid, {}) as Dictionary
		var fallback: String = (
			"res://assets/models/characters/char_black_banner_infantry.glb"
			if aid.begins_with("black_banner") or aid == "northern_levy"
			else "res://assets/models/characters/char_hostile_vanguard.glb"
		)
		var glb_path: String = str(arch.get("lod_glb", fallback))
		if not ResourceLoader.exists(glb_path):
			glb_path = fallback
		var extracted: Dictionary = _extract_lod_mesh_and_albedo(glb_path)
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.use_custom_data = true
		if extracted["mesh"] != null:
			mm.mesh = extracted["mesh"] as Mesh
		var mmi := MultiMeshInstance3D.new()
		mmi.name = "VAT_%s_MMI" % aid
		mmi.multimesh = mm
		mmi.material_override = _build_archetype_material(aid, extracted["albedo"] as Texture2D)
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mmi)
		_arch_mmis[aid] = mmi
		_arch_indices[aid] = []
		var sp: Array = arch.get("scale_profile", [1.0, 1.0, 1.0]) as Array
		_arch_scales[aid] = Vector3(float(sp[0]), float(sp[1]), float(sp[2])) if sp.size() == 3 else Vector3.ONE


func set_observer_position(obs_pos: Vector3) -> void:
	_observer_pos = obs_pos


func _reset_buffers() -> void:
	units.clear()
	for aid: String in ARCHETYPE_IDS:
		(_arch_indices[aid] as Array).clear()


func _append_unit(aid: String, is_friendly: bool, group_id: int, pos: Vector3, yaw: float, clip_id: int, rng: RandomNumberGenerator, col: Color) -> void:
	var idx: int = units.size()
	var sc_p: Vector3 = _arch_scales.get(aid, Vector3.ONE) as Vector3
	var sy_jit: float = rng.randf_range(0.95, 1.06)
	units.append({
		"id": idx,
		"archetype": aid,
		"friendly": is_friendly,
		"group": group_id,
		"pos": pos,
		"yaw": yaw,
		"hp": 110.0 if is_friendly else 96.0,
		"dead": false,
		"clip": clip_id,
		"phase": rng.randf(),
		"speed": rng.randf_range(8.2, 11.4),
		"scale_x": sc_p.x,
		"scale_y": sc_p.y * sy_jit,
		"scale_z": sc_p.z,
		"flash": 0.0,
		"color": col
	})
	(_arch_indices[aid] as Array).append(idx)


func _commit_multimesh_sizes() -> void:
	for aid: String in ARCHETYPE_IDS:
		var mmi: MultiMeshInstance3D = _arch_mmis.get(aid) as MultiMeshInstance3D
		if mmi != null and mmi.multimesh != null:
			mmi.multimesh.instance_count = (_arch_indices[aid] as Array).size()
	rebuild_spatial_grid()
	_dirty_grid = false
	_dirty_mm = false
	sync_multimeshes()


func spawn_multi_culture_crowd(counts_by_arch: Dictionary, height_sampler: Callable = Callable()) -> void:
	_reset_buffers()
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026800
	var seq: int = 0
	for aid: String in ARCHETYPE_IDS:
		var cnt: int = maxi(0, int(counts_by_arch.get(aid, 0)))
		var arch: Dictionary = _vat_manifest.get(aid, {}) as Dictionary
		var is_f: bool = bool(arch.get("friendly_default", aid.begins_with("black_banner")))
		var bc: Array = arch.get("base_color", [0.3, 0.3, 0.3]) as Array
		var base_col := Color(float(bc[0]), float(bc[1]), float(bc[2])) if bc.size() == 3 else Color(0.3, 0.3, 0.3)
		for i: int in range(cnt):
			var slot: Vector3 = FormationController.compute_slot_offset("shieldwall" if is_f else "line", i, cnt, 1.55)
			var lane_x: float = ((seq % 3) - 1) * 14.0
			var pos := Vector3(slot.x + lane_x * 0.45, 0.0, (20.0 + slot.z) if is_f else (-22.0 - slot.z))
			if height_sampler.is_valid():
				pos.y = float(height_sampler.call(pos.x, pos.z))
			var clip_id: int = (AnimClip.SHIELD_RAISE if (i % 3 == 0) else AnimClip.IDLE) if is_f else (AnimClip.WALK if (i % 2 == 0) else AnimClip.IDLE)
			var jit := Color(clampf(base_col.r + rng.randf_range(-0.04, 0.04), 0.10, 0.72), clampf(base_col.g + rng.randf_range(-0.04, 0.04), 0.10, 0.72), clampf(base_col.b + rng.randf_range(-0.04, 0.04), 0.10, 0.72))
			_append_unit(aid, is_f, 1 if (i % 4 != 3) else 2, pos, 0.0 if is_f else PI, clip_id, rng, jit)
		seq += 1
	_commit_multimesh_sizes()


func spawn_large_battle_crowd(friendly_count: int, enemy_count: int, enemy_culture: String = "ashen", height_sampler: Callable = Callable()) -> void:
	_reset_buffers()
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026300
	var f_pal: Array[Color] = [Color(0.24, 0.27, 0.32), Color(0.30, 0.26, 0.22), Color(0.26, 0.30, 0.23), Color(0.20, 0.24, 0.28)]
	var e_pal: Array[Color] = _palette_for_culture(enemy_culture)
	var e_primary: String = "ashen_legionary"
	if enemy_culture == "eastern_steppe":
		e_primary = "steppe_horse_archer"
	elif enemy_culture == "skeld":
		e_primary = "skeld_huscarl"
	elif enemy_culture == "thornwald":
		e_primary = "northern_levy"

	for i: int in range(friendly_count):
		var slot: Vector3 = FormationController.compute_slot_offset("shieldwall", i, friendly_count, 1.55)
		var pos := Vector3(slot.x, 0.0, 20.0 + slot.z)
		if height_sampler.is_valid():
			pos.y = float(height_sampler.call(pos.x, pos.z))
		var aid_f: String = "black_banner_crossbow" if (i % 4 == 3) else ("northern_levy" if (i % 5 == 4) else "black_banner_infantry")
		_append_unit(aid_f, true, 1 if (i % 4 != 3) else 2, pos, 0.0, AnimClip.SHIELD_RAISE if (i % 3 == 0) else AnimClip.IDLE, rng, f_pal[i % f_pal.size()])

	for j: int in range(enemy_count):
		var slot_e: Vector3 = FormationController.compute_slot_offset("line", j, enemy_count, 1.55)
		var pos_e := Vector3(slot_e.x, 0.0, -22.0 - slot_e.z)
		if height_sampler.is_valid():
			pos_e.y = float(height_sampler.call(pos_e.x, pos_e.z))
		var aid_e: String = "steppe_horse_archer" if (j % 5 == 4 and enemy_culture != "skeld") else ("skeld_huscarl" if (j % 5 == 3) else e_primary)
		_append_unit(aid_e, false, 1 if (j % 4 != 3) else 2, pos_e, PI, AnimClip.WALK if (j % 2 == 0) else AnimClip.IDLE, rng, e_pal[j % e_pal.size()])
	_commit_multimesh_sizes()


func _palette_for_culture(culture_id: String) -> Array[Color]:
	match culture_id:
		"eastern_steppe":
			return [Color(0.50, 0.38, 0.22), Color(0.42, 0.32, 0.20), Color(0.46, 0.26, 0.18), Color(0.36, 0.32, 0.24)]
		"skeld":
			return [Color(0.26, 0.34, 0.40), Color(0.34, 0.38, 0.34), Color(0.40, 0.34, 0.26), Color(0.24, 0.30, 0.36)]
		"thornwald":
			return [Color(0.22, 0.34, 0.22), Color(0.30, 0.36, 0.20), Color(0.34, 0.28, 0.20), Color(0.20, 0.28, 0.22)]
		_:
			return [Color(0.42, 0.22, 0.18), Color(0.34, 0.25, 0.21), Color(0.38, 0.34, 0.30), Color(0.44, 0.26, 0.19)]


func _cell_key(pos: Vector3) -> Vector2i:
	return Vector2i(int(floorf(pos.x / CELL_SIZE_M)), int(floorf(pos.z / CELL_SIZE_M)))


func rebuild_spatial_grid() -> void:
	_spatial_grid.clear()
	for i: int in range(units.size()):
		var u: Dictionary = units[i]
		if bool(u["dead"]):
			continue
		var ck: Vector2i = _cell_key(u["pos"] as Vector3)
		if not _spatial_grid.has(ck):
			_spatial_grid[ck] = []
		(_spatial_grid[ck] as Array).append(i)


func query_nearby_units(center: Vector3, radius_m: float) -> Array[int]:
	var out: Array[int] = []
	var r_cells: int = maxi(1, int(ceilf(radius_m / CELL_SIZE_M)))
	var c0: Vector2i = _cell_key(center)
	var r_sq: float = radius_m * radius_m
	for dz: int in range(-r_cells, r_cells + 1):
		for dx: int in range(-r_cells, r_cells + 1):
			var ck := Vector2i(c0.x + dx, c0.y + dz)
			if not _spatial_grid.has(ck):
				continue
			for idx_v: Variant in (_spatial_grid[ck] as Array):
				var idx: int = int(idx_v)
				if (units[idx]["pos"] as Vector3).distance_squared_to(center) <= r_sq:
					out.append(idx)
	return out


func get_neighbor_ids(pos: Vector3, radius_m: float) -> Array[int]:
	return query_nearby_units(pos, radius_m)


func get_near_rig_candidates(max_count: int = 24) -> Array[int]:
	var near_ids: Array[int] = query_nearby_units(_observer_pos, NEAR_RIG_RADIUS_M)
	near_ids.sort_custom(func(a: int, b: int) -> bool:
		return (units[a]["pos"] as Vector3).distance_squared_to(_observer_pos) < (units[b]["pos"] as Vector3).distance_squared_to(_observer_pos)
	)
	if near_ids.size() > max_count:
		near_ids.resize(max_count)
	return near_ids


func set_unit_clip(unit_id: int, clip_id: int) -> void:
	if unit_id < 0 or unit_id >= units.size():
		return
	var u: Dictionary = units[unit_id]
	u["clip"] = clampi(clip_id, 0, AnimClip.DEATH)
	if clip_id == AnimClip.DEATH:
		u["dead"] = true
		u["hp"] = 0.0
	units[unit_id] = u
	_dirty_mm = true


func apply_unit_damage(unit_id: int, dmg: float) -> bool:
	if unit_id < 0 or unit_id >= units.size():
		return false
	var u: Dictionary = units[unit_id]
	if bool(u["dead"]):
		return false
	var hp_now: float = maxf(0.0, float(u["hp"]) - maxf(0.0, dmg))
	u["hp"] = hp_now
	u["flash"] = 1.0
	if hp_now <= 0.0:
		u["dead"] = true
		u["clip"] = AnimClip.DEATH
		u["phase"] = 0.0
		_dirty_grid = true
	units[unit_id] = u
	_dirty_mm = true
	return true


func step_crowd(delta: float, height_sampler: Callable = Callable()) -> void:
	if units.is_empty():
		return
	_step_tick += 1
	var moved_any: bool = false
	for i: int in range(units.size()):
		var u: Dictionary = units[i]
		var fl: float = float(u.get("flash", 0.0))
		if fl > 0.0:
			u["flash"] = maxf(0.0, fl - delta * 6.0)
			moved_any = true
		if bool(u["dead"]):
			var ph: float = float(u["phase"])
			if ph < 0.99:
				u["phase"] = minf(0.99, ph + delta * 1.1)
				moved_any = true
			units[i] = u
			continue
		var pos: Vector3 = u["pos"] as Vector3
		var target_z: float = -2.0 if bool(u["friendly"]) else 2.0
		var dz: float = target_z - pos.z
		if absf(dz) > 1.8:
			pos.z += signf(dz) * minf(absf(dz), 3.1 * delta)
			u["clip"] = AnimClip.CHARGE if absf(dz) > 16.0 else AnimClip.WALK
			if height_sampler.is_valid():
				pos.y = float(height_sampler.call(pos.x, pos.z))
			u["pos"] = pos
			moved_any = true
		elif int(u.get("clip", AnimClip.IDLE)) != AnimClip.ATTACK:
			u["clip"] = AnimClip.ATTACK
			moved_any = true
		units[i] = u
	if moved_any:
		_dirty_grid = true
		_dirty_mm = true
	if _dirty_grid and ((_step_tick % 2) == 0 or _spatial_grid.is_empty()):
		rebuild_spatial_grid()
		_dirty_grid = false
	if _dirty_mm:
		sync_multimeshes()
		_dirty_mm = false


func _sync_batch(mmi: MultiMeshInstance3D, indices: Array) -> int:
	if mmi == null or mmi.multimesh == null:
		return 0
	var mm: MultiMesh = mmi.multimesh
	var vis_cnt: int = 0
	for bi: int in range(indices.size()):
		var u: Dictionary = units[int(indices[bi])]
		var pos: Vector3 = u["pos"] as Vector3
		var b: Basis = Basis(Vector3.UP, float(u["yaw"])).scaled(Vector3(float(u.get("scale_x", 1.0)), float(u.get("scale_y", 1.0)), float(u.get("scale_z", 1.0))))
		mm.set_instance_transform(bi, Transform3D(b, pos))
		mm.set_instance_color(bi, u["color"] as Color)
		mm.set_instance_custom_data(bi, Color(float(u["phase"]), float(u.get("clip", AnimClip.IDLE)), float(u["speed"]), float(u.get("flash", 0.0))))
		if pos.distance_to(_observer_pos) >= NEAR_RIG_RADIUS_M:
			vis_cnt += 1
	return vis_cnt


func sync_multimeshes() -> void:
	var vat_total: int = 0
	for aid: String in ARCHETYPE_IDS:
		vat_total += _sync_batch(_arch_mmis.get(aid) as MultiMeshInstance3D, _arch_indices.get(aid, []) as Array)
	_active_vat_count = vat_total
	_SkeletonLOD.set_vat_troop_count(_active_vat_count)


func get_alive_counts() -> Dictionary:
	var f_a: int = 0
	var e_a: int = 0
	for u: Dictionary in units:
		if not bool(u["dead"]):
			if bool(u["friendly"]):
				f_a += 1
			else:
				e_a += 1
	return {"friendly": f_a, "enemy": e_a, "total": f_a + e_a, "vat_active": _active_vat_count}

class_name VATCrowdRenderer
extends Node3D
## VATCrowdRenderer — Distance-Tiered 250-400+ Soldier 60+ FPS Baked-VAT Crowd Engine.
## Near units (< 35.0m) use full 28-bone Skeleton3D rigs; distant crowd ranks (>= 35.0m) render
## via 2 GPU-instanced MultiMeshInstance3D batches driven by Blender-baked Vertex Animation Textures
## (`res://assets/models/vat/` + `vat_crowd.gdshader`) with INSTANCE_CUSTOM clip selection
## (Idle/Walk/Run/Charge/Attack/ShieldRaise/Death), cultural PBR gear tinting, and an O(1) 2D
## Spatial Hash Grid for neighbor/arrow/melee queries.

const NEAR_RIG_RADIUS_M: float = 35.0
const CELL_SIZE_M: float = 3.0
const VAT_MANIFEST_PATH: String = "res://assets/models/vat/vat_manifest.json"
const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")

enum AnimClip {
	IDLE = 0,
	WALK = 1,
	RUN = 2,
	CHARGE = 3,
	ATTACK = 4,
	SHIELD_RAISE = 5,
	DEATH = 6
}

var units: Array[Dictionary] = []
var _spatial_grid: Dictionary = {}
var _friendly_mmi: MultiMeshInstance3D = null
var _enemy_mmi: MultiMeshInstance3D = null
var _friendly_indices: Array[int] = []
var _enemy_indices: Array[int] = []
var _vat_manifest: Dictionary = {}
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


func _load_vat_manifest() -> void:
	_vat_manifest.clear()
	if not FileAccess.file_exists(VAT_MANIFEST_PATH):
		return
	var txt: String = FileAccess.get_file_as_string(VAT_MANIFEST_PATH)
	var parsed: Variant = JSON.parse_string(txt)
	if parsed is Dictionary:
		_vat_manifest = (parsed as Dictionary).get("archetypes", {}) as Dictionary


func _extract_lod_mesh_and_albedo(glb_path: String) -> Dictionary:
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
	return out


func _build_archetype_material(arch_key: String, fallback_albedo: Texture2D) -> ShaderMaterial:
	var mat: ShaderMaterial = ShaderMaterial.new()
	var sh: Shader = ResourceLoader.load("res://shaders/vat_crowd.gdshader") as Shader
	mat.shader = sh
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


func _create_archetype_mmi(node_name: String, arch_key: String, fallback_glb: String) -> MultiMeshInstance3D:
	var arch: Dictionary = _vat_manifest.get(arch_key, {}) as Dictionary
	var glb_path: String = str(arch.get("lod_glb", fallback_glb))
	if not ResourceLoader.exists(glb_path):
		glb_path = fallback_glb
	var extracted: Dictionary = _extract_lod_mesh_and_albedo(glb_path)
	var mesh_res: Mesh = extracted["mesh"] as Mesh
	var albedo_tex: Texture2D = extracted["albedo"] as Texture2D
	var mat: ShaderMaterial = _build_archetype_material(arch_key, albedo_tex)

	var mm: MultiMesh = MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.use_custom_data = true
	if mesh_res != null:
		mm.mesh = mesh_res
	var mmi: MultiMeshInstance3D = MultiMeshInstance3D.new()
	mmi.name = node_name
	mmi.multimesh = mm
	mmi.material_override = mat
	mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(mmi)
	return mmi


func _build_crowd_multimeshes() -> void:
	_friendly_mmi = _create_archetype_mmi(
		"FriendlyVATCrowdMMI",
		"black_banner_infantry",
		"res://assets/models/characters/char_black_banner_infantry.glb"
	)
	_enemy_mmi = _create_archetype_mmi(
		"EnemyVATCrowdMMI",
		"hostile_vanguard",
		"res://assets/models/characters/char_hostile_vanguard.glb"
	)


func set_observer_position(obs_pos: Vector3) -> void:
	_observer_pos = obs_pos


func spawn_large_battle_crowd(friendly_count: int, enemy_count: int, enemy_culture: String = "ashen", height_sampler: Callable = Callable()) -> void:
	units.clear()
	_friendly_indices.clear()
	_enemy_indices.clear()
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 2026300

	var friendly_palette: Array[Color] = [
		Color(0.24, 0.27, 0.32), Color(0.30, 0.26, 0.22), Color(0.34, 0.30, 0.25), Color(0.20, 0.24, 0.28)
	]
	var enemy_palette: Array[Color] = _palette_for_culture(enemy_culture)

	for i: int in range(friendly_count):
		var slot: Vector3 = FormationController.compute_slot_offset("shieldwall", i, friendly_count, 1.55)
		var pos: Vector3 = Vector3(slot.x, 0.0, 20.0 + slot.z)
		if height_sampler.is_valid():
			pos.y = float(height_sampler.call(pos.x, pos.z))
		var idx: int = units.size()
		units.append({
			"id": idx,
			"friendly": true,
			"group": 1 if (i % 4 != 3) else 2,
			"pos": pos,
			"yaw": 0.0,
			"hp": 110.0,
			"dead": false,
			"clip": AnimClip.SHIELD_RAISE if (i % 3 == 0) else AnimClip.IDLE,
			"phase": rng.randf(),
			"speed": rng.randf_range(8.5, 11.5),
			"scale_y": rng.randf_range(0.95, 1.06),
			"flash": 0.0,
			"color": friendly_palette[i % friendly_palette.size()]
		})
		_friendly_indices.append(idx)

	for j: int in range(enemy_count):
		var slot_e: Vector3 = FormationController.compute_slot_offset("line", j, enemy_count, 1.55)
		var pos_e: Vector3 = Vector3(slot_e.x, 0.0, -22.0 - slot_e.z)
		if height_sampler.is_valid():
			pos_e.y = float(height_sampler.call(pos_e.x, pos_e.z))
		var idx_e: int = units.size()
		units.append({
			"id": idx_e,
			"friendly": false,
			"group": 1 if (j % 4 != 3) else 2,
			"pos": pos_e,
			"yaw": PI,
			"hp": 96.0,
			"dead": false,
			"clip": AnimClip.WALK if (j % 2 == 0) else AnimClip.IDLE,
			"phase": rng.randf(),
			"speed": rng.randf_range(8.0, 11.0),
			"scale_y": rng.randf_range(0.94, 1.07),
			"flash": 0.0,
			"color": enemy_palette[j % enemy_palette.size()]
		})
		_enemy_indices.append(idx_e)

	if _friendly_mmi != null and _friendly_mmi.multimesh != null:
		_friendly_mmi.multimesh.instance_count = _friendly_indices.size()
	if _enemy_mmi != null and _enemy_mmi.multimesh != null:
		_enemy_mmi.multimesh.instance_count = _enemy_indices.size()
	rebuild_spatial_grid()
	sync_multimeshes()


func _palette_for_culture(culture_id: String) -> Array[Color]:
	match culture_id:
		"eastern_steppe":
			return [Color(0.56, 0.42, 0.24), Color(0.44, 0.34, 0.20), Color(0.52, 0.26, 0.18), Color(0.36, 0.32, 0.24)]
		"skeld":
			return [Color(0.28, 0.36, 0.42), Color(0.34, 0.38, 0.34), Color(0.42, 0.34, 0.26), Color(0.24, 0.30, 0.36)]
		"thornwald":
			return [Color(0.22, 0.34, 0.22), Color(0.30, 0.36, 0.20), Color(0.34, 0.28, 0.20), Color(0.20, 0.28, 0.22)]
		_:
			return [Color(0.44, 0.22, 0.18), Color(0.34, 0.25, 0.21), Color(0.38, 0.34, 0.30), Color(0.46, 0.26, 0.19)]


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
			var ck: Vector2i = Vector2i(c0.x + dx, c0.y + dz)
			if not _spatial_grid.has(ck):
				continue
			for idx_v: Variant in (_spatial_grid[ck] as Array):
				var idx: int = int(idx_v)
				var upos: Vector3 = units[idx]["pos"] as Vector3
				if upos.distance_squared_to(center) <= r_sq:
					out.append(idx)
	return out


func get_neighbor_ids(pos: Vector3, radius_m: float) -> Array[int]:
	return query_nearby_units(pos, radius_m)


func set_unit_clip(unit_id: int, clip_id: int) -> void:
	if unit_id < 0 or unit_id >= units.size():
		return
	var u: Dictionary = units[unit_id]
	u["clip"] = clampi(clip_id, 0, AnimClip.DEATH)
	if clip_id == AnimClip.DEATH:
		u["dead"] = true
		u["hp"] = 0.0
	units[unit_id] = u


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
	units[unit_id] = u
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
				units[i] = u
				moved_any = true
			continue
		var pos: Vector3 = u["pos"] as Vector3
		var is_f: bool = bool(u["friendly"])
		var target_z: float = -2.0 if is_f else 2.0
		var dz: float = target_z - pos.z
		if absf(dz) > 1.8:
			pos.z += signf(dz) * minf(absf(dz), 3.1 * delta)
			u["clip"] = AnimClip.CHARGE if absf(dz) > 16.0 else AnimClip.WALK
			if height_sampler.is_valid():
				pos.y = float(height_sampler.call(pos.x, pos.z))
			u["pos"] = pos
			moved_any = true
		else:
			if int(u.get("clip", AnimClip.IDLE)) != AnimClip.ATTACK:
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


func _sync_batch(mmi: MultiMeshInstance3D, indices: Array[int]) -> int:
	if mmi == null or mmi.multimesh == null:
		return 0
	var mm: MultiMesh = mmi.multimesh
	var vis_cnt: int = 0
	for bi: int in range(indices.size()):
		var u: Dictionary = units[indices[bi]]
		var pos: Vector3 = u["pos"] as Vector3
		var sy: float = float(u.get("scale_y", 1.0))
		var b: Basis = Basis(Vector3.UP, float(u["yaw"])).scaled(Vector3(1.0, sy, 1.0))
		mm.set_instance_transform(bi, Transform3D(b, pos))
		mm.set_instance_color(bi, u["color"] as Color)
		mm.set_instance_custom_data(
			bi,
			Color(float(u["phase"]), float(u.get("clip", AnimClip.IDLE)), float(u["speed"]), float(u.get("flash", 0.0)))
		)
		if pos.distance_to(_observer_pos) >= NEAR_RIG_RADIUS_M:
			vis_cnt += 1
	return vis_cnt


func sync_multimeshes() -> void:
	var vat_total: int = 0
	vat_total += _sync_batch(_friendly_mmi, _friendly_indices)
	vat_total += _sync_batch(_enemy_mmi, _enemy_indices)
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

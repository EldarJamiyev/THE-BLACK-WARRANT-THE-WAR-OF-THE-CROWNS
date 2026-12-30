class_name HideoutRaid3D
extends Node3D
## HideoutRaid3D — Nighttime 8-Man Tactical Squad Outlaw Camp Infiltration (Zero Primitive Meshes).
## Procedural ArrayMesh palisades, pitched canvas tents, campfire embers, stealth -> assault -> boss duel
## progression culminating in outlaw camp clearance & loot recovery.

signal scene_completed(result: Dictionary)
signal raid_phase_changed(phase: String, squad_alive: int, enemies_alive: int)

const MAX_SQUAD_SIZE: int = 8

var settlement_id: String = "widows_notch"
var biome: String = "alpine_forest"
var active: bool = false
var raid_active: bool = false
var current_phase: String = "idle" # idle -> infiltration -> camp_assault -> boss_duel -> complete
var squad_members: Array[Dictionary] = []
var squad_alive: int = 0
var enemies_alive: int = 0
var boss_hp: float = 120.0
var stealth_alert: float = 0.0
var last_victory: bool = false

var _built: bool = false
var _camera: Camera3D = null
var _fire_particles: GPUParticles3D = null
var _ground_mat: StandardMaterial3D = null
var _wood_mat: StandardMaterial3D = null
var _canvas_mat: StandardMaterial3D = null
var _campaign_state: Node = null

func _ready() -> void:
	_cache_autoloads()
	if not _built:
		_build_camp_geometry()
	visible = false

func _cache_autoloads() -> void:
	if is_inside_tree() and _campaign_state == null:
		_campaign_state = get_tree().root.get_node_or_null("CampaignState")

func setup_for_settlement(p_settlement_id: String, p_biome: String = "alpine_forest") -> void:
	settlement_id = p_settlement_id if not p_settlement_id.is_empty() else "widows_notch"
	biome = p_biome.to_lower() if not p_biome.is_empty() else "alpine_forest"
	_cache_autoloads()
	if not _built:
		_build_camp_geometry()
	_apply_biome_palette()

func start_hideout_raid(squad_size: int = MAX_SQUAD_SIZE) -> Dictionary:
	var n: int = clampi(squad_size, 1, MAX_SQUAD_SIZE)
	active = true
	visible = true
	raid_active = true
	current_phase = "infiltration"
	stealth_alert = 0.0
	last_victory = false
	enemies_alive = 10
	boss_hp = 120.0
	squad_members.clear()
	for i: int in range(n):
		squad_members.append({
			"slot": i,
			"role": "Scout" if i < 2 else ("Shieldman" if i < 6 else "Arbalest"),
			"hp": 100.0,
			"alive": true,
		})
	squad_alive = n
	if _fire_particles != null:
		_fire_particles.emitting = true
	if _camera != null:
		_camera.make_current()
	raid_phase_changed.emit(current_phase, squad_alive, enemies_alive)
	return {
		"active": true,
		"phase": current_phase,
		"squad_alive": squad_alive,
		"enemies_alive": enemies_alive,
	}

func advance_raid_phase(tactic: String = "flank") -> Dictionary:
	if not raid_active:
		return { "ok": false, "active": false, "phase": current_phase }
	var tac: String = tactic.strip_edges().to_lower()
	match current_phase:
		"infiltration":
			var silent: bool = (tac == "stealth" or tac == "flank")
			stealth_alert = 0.25 if silent else 0.90
			var ambush_kills: int = 4 if silent else 2
			enemies_alive = maxi(1, enemies_alive - ambush_kills)
			if not silent:
				_apply_squad_casualty(1)
			current_phase = "camp_assault"
		"camp_assault":
			var heavy: bool = (tac == "volley" or tac == "shieldwall")
			enemies_alive = 1 # Remaining camp leader
			if not heavy:
				_apply_squad_casualty(1)
			current_phase = "boss_duel"
		"boss_duel":
			var win: bool = squad_alive > 0 and (tac != "retreat")
			boss_hp = 0.0 if win else 65.0
			return resolve_raid_outcome(win)
	raid_phase_changed.emit(current_phase, squad_alive, enemies_alive)
	return {
		"ok": true,
		"active": true,
		"phase": current_phase,
		"squad_alive": squad_alive,
		"enemies_alive": enemies_alive,
		"stealth_alert": stealth_alert,
	}

func resolve_raid_outcome(victory: bool) -> Dictionary:
	_cache_autoloads()
	raid_active = false
	active = false
	visible = false
	current_phase = "complete"
	last_victory = victory
	if _fire_particles != null:
		_fire_particles.emitting = false
	var loot_sm: int = (280 + squad_alive * 22) if victory else 0
	var renown_gain: int = 18 if victory else 0
	if _campaign_state != null and loot_sm > 0:
		_campaign_state.set("treasury_sm", int(_campaign_state.get("treasury_sm")) + loot_sm)
	var res: Dictionary = {
		"ok": true,
		"scene": "hideout_raid_3d",
		"settlement_id": settlement_id,
		"victory": victory,
		"squad_alive": squad_alive,
		"loot_sm": loot_sm,
		"renown_gain": renown_gain,
	}
	raid_phase_changed.emit(current_phase, squad_alive, 0 if victory else enemies_alive)
	scene_completed.emit(res)
	return res

func _apply_squad_casualty(count: int) -> void:
	var rem: int = count
	for m: Dictionary in squad_members:
		if rem <= 0:
			break
		if bool(m.get("alive", true)):
			m["alive"] = false
			m["hp"] = 0.0
			squad_alive = maxi(0, squad_alive - 1)
			rem -= 1

func _build_camp_geometry() -> void:
	_built = true
	_ground_mat = StandardMaterial3D.new()
	_ground_mat.albedo_color = Color(0.11, 0.13, 0.10)
	_ground_mat.roughness = 0.94
	_wood_mat = StandardMaterial3D.new()
	_wood_mat.albedo_color = Color(0.22, 0.15, 0.09)
	_wood_mat.roughness = 0.88
	_canvas_mat = StandardMaterial3D.new()
	_canvas_mat.albedo_color = Color(0.36, 0.31, 0.25)
	_canvas_mat.roughness = 0.92

	var g_st := SurfaceTool.new()
	g_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_append_slab(g_st, Vector3(0.0, -0.1, -6.0), Vector3(26.0, 0.2, 26.0))
	var g_mi := MeshInstance3D.new()
	g_mi.name = "HideoutGroundArrayMesh"
	g_mi.mesh = g_st.commit()
	g_mi.material_override = _ground_mat
	add_child(g_mi)

	# Timber palisade stakes encircling outlaw camp
	var p_st := SurfaceTool.new()
	p_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i: int in range(18):
		var ang: float = lerpf(-PI * 0.85, -PI * 0.15, float(i) / 17.0)
		var px: float = cos(ang) * 9.5
		var pz: float = sin(ang) * 9.5 - 3.0
		_append_slab(p_st, Vector3(px, 1.35, pz), Vector3(0.75, 2.7, 0.35))
	var p_mi := MeshInstance3D.new()
	p_mi.name = "HideoutPalisadeArrayMesh"
	p_mi.mesh = p_st.commit()
	p_mi.material_override = _wood_mat
	add_child(p_mi)

	# Pitched triangular outlaw canvas tents (A-frame ArrayMesh)
	var t_st := SurfaceTool.new()
	t_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for tp: Vector3 in [Vector3(-4.2, 0.0, -7.2), Vector3(4.0, 0.0, -8.0), Vector3(0.2, 0.0, -10.8)]:
		_append_tent_prism(t_st, tp, 2.4, 2.1, 3.0)
	var t_mi := MeshInstance3D.new()
	t_mi.name = "HideoutTentsArrayMesh"
	t_mi.mesh = t_st.commit()
	t_mi.material_override = _canvas_mat
	add_child(t_mi)

	var camp_light := OmniLight3D.new()
	camp_light.light_color = Color(1.0, 0.54, 0.18)
	camp_light.light_energy = 3.4
	camp_light.omni_range = 16.0
	camp_light.position = Vector3(0.0, 1.4, -6.5)
	add_child(camp_light)

	_fire_particles = GPUParticles3D.new()
	_fire_particles.name = "HideoutCampfireFX"
	_fire_particles.position = Vector3(0.0, 0.35, -6.5)
	_fire_particles.amount = 20
	_fire_particles.lifetime = 0.85
	_fire_particles.emitting = false
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0.0, 1.0, 0.0)
	pm.spread = 18.0
	pm.initial_velocity_min = 0.6
	pm.initial_velocity_max = 1.4
	pm.gravity = Vector3(0.0, 0.15, 0.0)
	_fire_particles.process_material = pm
	var fq := QuadMesh.new()
	fq.size = Vector2(0.16, 0.28)
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color(1.0, 0.54, 0.14, 0.80)
	fmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	fmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	fq.material = fmat
	_fire_particles.draw_pass_1 = fq
	add_child(_fire_particles)

	_camera = Camera3D.new()
	_camera.fov = 52.0
	_camera.look_at_from_position(Vector3(0.0, 3.2, 4.0), Vector3(0.0, 1.0, -7.2), Vector3.UP)
	add_child(_camera)

func _apply_biome_palette() -> void:
	if _ground_mat == null or _canvas_mat == null:
		return
	if biome.contains("snow") or biome.contains("nordic"):
		_ground_mat.albedo_color = Color(0.28, 0.32, 0.38)
		_canvas_mat.albedo_color = Color(0.32, 0.31, 0.33)
	elif biome.contains("steppe"):
		_ground_mat.albedo_color = Color(0.28, 0.23, 0.16)
		_canvas_mat.albedo_color = Color(0.46, 0.36, 0.24)
	else:
		_ground_mat.albedo_color = Color(0.11, 0.13, 0.10)
		_canvas_mat.albedo_color = Color(0.36, 0.31, 0.25)

func _append_tent_prism(st: SurfaceTool, base: Vector3, width: float, height: float, length: float) -> void:
	var hw: float = width * 0.5; var hl: float = length * 0.5
	var fl: Vector3 = base + Vector3(-hw, 0.0, hl); var fr: Vector3 = base + Vector3(hw, 0.0, hl)
	var bl: Vector3 = base + Vector3(-hw, 0.0, -hl); var br: Vector3 = base + Vector3(hw, 0.0, -hl)
	var ft: Vector3 = base + Vector3(0.0, height, hl); var bt: Vector3 = base + Vector3(0.0, height, -hl)
	var n_l: Vector3 = Vector3(-height, hw, 0.0).normalized()
	var n_r: Vector3 = Vector3(height, hw, 0.0).normalized()
	st.set_normal(n_l); st.add_vertex(fl); st.add_vertex(ft); st.add_vertex(bt)
	st.set_normal(n_l); st.add_vertex(fl); st.add_vertex(bt); st.add_vertex(bl)
	st.set_normal(n_r); st.add_vertex(fr); st.add_vertex(br); st.add_vertex(bt)
	st.set_normal(n_r); st.add_vertex(fr); st.add_vertex(bt); st.add_vertex(ft)
	st.set_normal(Vector3.FORWARD); st.add_vertex(bl); st.add_vertex(bt); st.add_vertex(br)

func _append_slab(st: SurfaceTool, center: Vector3, sz: Vector3) -> void:
	var hx: float = sz.x * 0.5; var hy: float = sz.y * 0.5; var hz: float = sz.z * 0.5
	var faces: Array = [
		[Vector3.UP, Vector3(-hx,hy,-hz), Vector3(hx,hy,-hz), Vector3(hx,hy,hz), Vector3(-hx,hy,hz)],
		[Vector3.BACK, Vector3(-hx,-hy,hz), Vector3(-hx,hy,hz), Vector3(hx,hy,hz), Vector3(hx,-hy,hz)],
		[Vector3.FORWARD, Vector3(hx,-hy,-hz), Vector3(hx,hy,-hz), Vector3(-hx,hy,-hz), Vector3(-hx,-hy,-hz)],
		[Vector3.RIGHT, Vector3(hx,-hy,hz), Vector3(hx,hy,hz), Vector3(hx,hy,-hz), Vector3(hx,-hy,-hz)],
		[Vector3.LEFT, Vector3(-hx,-hy,-hz), Vector3(-hx,hy,-hz), Vector3(-hx,hy,hz), Vector3(-hx,-hy,hz)],
	]
	for f_v: Variant in faces:
		var f: Array = f_v as Array
		var n: Vector3 = f[0] as Vector3
		var p0: Vector3 = center + (f[1] as Vector3); var p1: Vector3 = center + (f[2] as Vector3)
		var p2: Vector3 = center + (f[3] as Vector3); var p3: Vector3 = center + (f[4] as Vector3)
		st.set_normal(n); st.add_vertex(p0); st.add_vertex(p1); st.add_vertex(p2)
		st.set_normal(n); st.add_vertex(p0); st.add_vertex(p2); st.add_vertex(p3)

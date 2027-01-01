class_name KeepLivingCourt
extends Node
## KeepLivingCourt — Living Blackthorne Keep Sovereign Court Director.
## Drives Dawn/Noon/Dusk/Candlelit-Night lighting, noise-modulated firelight, paired conversational NPC routines,
## SkeletonLODManager observer updates, Vargan quadruped companion, War Table dive, and OTS parley framing.

const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")

enum VarganState { RESTING, ALERT_STANDING, GREETING_TROT, HEEL_FOLLOW }

var _keep_env: Environment = null
var _dawn_fill: DirectionalLight3D = null
var _window_spots: Array[SpotLight3D] = []
var _window_shaft_mats: Array[StandardMaterial3D] = []
var _hearth_light: OmniLight3D = null
var _brazier_lights: Array[OmniLight3D] = []
var _chandelier_lights: Array[OmniLight3D] = []
var _probes: Array[ReflectionProbe] = []
var _fire_noise: FastNoiseLite = null
var _time_override_hour: float = -1.0

var _npcs_by_id: Dictionary = {}
var _brazier_positions: Array[Vector3] = []

var _vargan_root: Node3D = null
var _vargan_solid: StaticBody3D = null
var _vargan_interact: KeepInteractable = null
var _vargan_home: Vector3 = Vector3(-3.95, 0.0, -4.45)
var _vargan_mats: Array[ShaderMaterial] = []
var _vargan_state: VarganState = VarganState.RESTING
var _vargan_heel_enabled: bool = false
var _vargan_pet_timer: float = 0.0
var _vargan_trot_phase: float = 0.0
var _vargan_rest_blend: float = 1.0
var _vargan_trot_blend: float = 0.0
var _vargan_ear_timer: float = 0.0

var _cine_cam: Camera3D = null
var _dive_active: bool = false
var _dive_t: float = 0.0
var _dive_start_xf: Transform3D = Transform3D.IDENTITY
var _dive_end_xf: Transform3D = Transform3D.IDENTITY
var _parley_active: bool = false
var _parley_t: float = 0.0
var _parley_start_xf: Transform3D = Transform3D.IDENTITY
var _parley_end_xf: Transform3D = Transform3D.IDENTITY
var _campaign_state: Node = null
var _events_bus: Node = null
var _audio_mgr: Node = null
var _lod_mgr: Node = null
var _lod_rebalance_accum: float = 0.0

func _init() -> void:
	_fire_noise = FastNoiseLite.new(); _fire_noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	_fire_noise.frequency = 1.8; _fire_noise.fractal_octaves = 2

func _ready() -> void:
	_cache_autoloads()
	if _SkeletonLOD.active_instance == null:
		_lod_mgr = _SkeletonLOD.new(); _lod_mgr.name = "SkeletonLODManager"; add_child(_lod_mgr)

func _cache_autoloads() -> void:
	if not is_inside_tree(): return
	var r: Node = get_tree().root
	if _campaign_state == null: _campaign_state = r.get_node_or_null("CampaignState")
	if _events_bus == null: _events_bus = r.get_node_or_null("Events")
	if _audio_mgr == null: _audio_mgr = r.get_node_or_null("AudioManager")

func setup_camera(parent_node: Node3D, keep_env: Environment) -> void:
	_keep_env = keep_env
	_cine_cam = Camera3D.new(); _cine_cam.name = "KeepCinematicCamera3D"
	_cine_cam.fov = 42.0; _cine_cam.far = 220.0; _cine_cam.environment = keep_env
	parent_node.add_child(_cine_cam)

func bind_lighting(
	env: Environment, dawn_fill: DirectionalLight3D, window_spots: Array[SpotLight3D],
	window_shaft_mats: Array[StandardMaterial3D], hearth_light: OmniLight3D,
	brazier_lights: Array[OmniLight3D], chandelier_lights: Array[OmniLight3D],
	probes: Array[ReflectionProbe]
) -> void:
	_keep_env = env
	_dawn_fill = dawn_fill
	_window_spots = window_spots
	_window_shaft_mats = window_shaft_mats
	_hearth_light = hearth_light
	_brazier_lights = brazier_lights
	_chandelier_lights = chandelier_lights
	_probes = probes
	if _cine_cam != null:
		_cine_cam.environment = env

func set_time_override(hour: float) -> void:
	_time_override_hour = hour

func configure_court_routines(npcs: Array, brazier_positions: Array[Vector3]) -> void:
	_npcs_by_id.clear()
	_brazier_positions = brazier_positions.duplicate()
	for n_var: Variant in npcs:
		var npc: Node3D = n_var as Node3D
		if npc != null and is_instance_valid(npc):
			var cid: String = str(npc.get("character_id"))
			_npcs_by_id[cid] = npc
			var rig_v: Object = npc.get("rig") as Object
			if rig_v != null:
				var skel_v: Skeleton3D = rig_v.get("skeleton") as Skeleton3D
				if skel_v != null:
					_try_register_skeleton_lod(skel_v, npc)

	_pair_npcs("alistair_penrose", "odran_voss", &"grain_ledgers")
	_pair_npcs("cedric_ravenshield", "kael_draven", &"border_maps")
	_pair_npcs("mistress_elowen", "serella_garamov", &"hearth_counsel")
	_pair_npcs("gunay_garamov", "togrul_garamov", &"frostgate_memory")
	_pair_npcs("banu_garamov", "damir_garamov", &"frontier_safety")
	_pair_npcs("zarifa_garamov", "nargiz_garamov", &"winter_contracts")
	_pair_npcs("nargiz_garamov", "shabnam_garamov", &"medical_relief")
	var hadrik: Node3D = _npcs_by_id.get("hadrik_stonehand") as Node3D
	if hadrik != null and hadrik.has_method("set_activity_routine"):
		hadrik.call("set_activity_routine", &"armory_inspect", Vector3(6.05, 1.05, -0.78))

func _pair_npcs(id_a: String, id_b: String, routine_tag: StringName) -> void:
	var a: Node3D = _npcs_by_id.get(id_a) as Node3D
	var b: Node3D = _npcs_by_id.get(id_b) as Node3D
	if a != null and b != null:
		if a.has_method("set_conversation_partner"): a.call("set_conversation_partner", b, routine_tag, 0.0)
		if b.has_method("set_conversation_partner"): b.call("set_conversation_partner", a, routine_tag, PI * 0.85)

func verify_npc_brazier_clearance(min_clearance: float = 1.5) -> Dictionary:
	var min_found: float = 999.0
	var worst_id: String = ""
	var violations: Array[String] = []
	for cid: Variant in _npcs_by_id.keys():
		var npc: Node3D = _npcs_by_id[cid] as Node3D
		if npc == null or not is_instance_valid(npc):
			continue
		for bp: Vector3 in _brazier_positions:
			var d: float = Vector2(npc.position.x - bp.x, npc.position.z - bp.z).length()
			if d < min_found:
				min_found = d
				worst_id = str(cid)
			if d < min_clearance:
				violations.append("%s:%.2fm" % [str(cid), d])
	return { "ok": violations.is_empty(), "min_clearance_m": snappedf(min_found, 0.01), "worst_npc": worst_id, "violations": violations }

func bind_vargan(wolf_root: Node3D, wolf_solid: StaticBody3D, wolf_interact: KeepInteractable, home_pos: Vector3) -> void:
	_vargan_root = wolf_root
	_vargan_solid = wolf_solid
	_vargan_interact = wolf_interact
	_vargan_home = home_pos
	_vargan_mats.clear()
	var sh: Shader = load("res://shaders/vargan_quadruped.gdshader") as Shader
	if sh == null or _vargan_root == null:
		return
	var stack: Array[Node] = [_vargan_root]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is MeshInstance3D:
			var mi: MeshInstance3D = cur as MeshInstance3D
			if mi.mesh != null:
				for si: int in range(mi.mesh.get_surface_count()):
					var orig: Material = mi.get_active_material(si)
					var sm := ShaderMaterial.new()
					sm.shader = sh
					if orig is BaseMaterial3D:
						var bm: BaseMaterial3D = orig as BaseMaterial3D
						if bm.albedo_texture != null:
							sm.set_shader_parameter("albedo_tex", bm.albedo_texture)
							sm.set_shader_parameter("has_albedo_tex", true)
						sm.set_shader_parameter("tint_color", Color(0.50, 0.48, 0.47, 1.0))
						sm.set_shader_parameter("roughness_val", maxf(bm.roughness, 0.76))
					mi.set_surface_override_material(si, sm)
					_vargan_mats.append(sm)
		for ch: Node in cur.get_children():
			stack.append(ch)

func on_vargan_interact() -> void:
	_cache_autoloads()
	_vargan_pet_timer = 2.4
	_vargan_heel_enabled = not _vargan_heel_enabled
	if _vargan_heel_enabled:
		_vargan_state = VarganState.HEEL_FOLLOW
		if _campaign_state != null:
			_campaign_state.call("add_chronicle", "Eldar rests a gauntleted hand on Vargan's scarred brow and gives the low heel whistle; the highland wolf falls in beside his left boot.")
	else:
		_vargan_state = VarganState.ALERT_STANDING
		if _campaign_state != null:
			_campaign_state.call("add_chronicle", "Vargan leans warmly against Eldar's knee with a low rumble before padding back toward his hearth rug.")
	if _audio_mgr != null:
		_audio_mgr.call("play_sfx", "war-horn")

func begin_war_table_dive(eldar: Node3D, table_center: Vector3) -> void:
	_cache_autoloads()
	var uargs: PackedStringArray = OS.get_cmdline_user_args()
	var is_auto: bool = DisplayServer.get_name() == "headless" or uargs.has("--smoke-test") or uargs.has("--capture-qa")
	var cam: Camera3D = eldar.get("camera") as Camera3D if eldar != null else null
	if is_auto or _cine_cam == null or eldar == null or cam == null:
		if _events_bus != null: _events_bus.emit_signal("keep_mode_requested", false)
		return
	if _dive_active: return
	end_parley_framing(eldar)
	_dive_active = true; _dive_t = 0.0
	eldar.set("active_control", false)
	_dive_start_xf = cam.global_transform
	var end_pos: Vector3 = table_center + Vector3(0.0, 2.05, 0.42)
	var end_b: Basis = Transform3D(Basis.IDENTITY, end_pos).looking_at(table_center + Vector3(0.0, 1.08, 0.0), Vector3.UP).basis.orthonormalized()
	_dive_end_xf = Transform3D(end_b, end_pos)
	_cine_cam.fov = cam.fov; _cine_cam.global_transform = _dive_start_xf; _cine_cam.make_current()
	if _audio_mgr != null: _audio_mgr.call("play_sfx", "parchment-unfold")

func frame_parley_npc(character_id: String, eldar: Node3D) -> void:
	var cam: Camera3D = eldar.get("camera") as Camera3D if eldar != null else null
	if _cine_cam == null or eldar == null or cam == null or _dive_active:
		return
	var npc: Node3D = _npcs_by_id.get(character_id) as Node3D
	if npc == null or not is_instance_valid(npc):
		return
	_parley_active = true
	_parley_t = 0.0
	_parley_start_xf = cam.global_transform
	var e_pos: Vector3 = eldar.global_position
	var n_pos: Vector3 = npc.global_position
	var to_npc: Vector3 = n_pos - e_pos
	to_npc.y = 0.0
	var fwd: Vector3 = to_npc.normalized() if to_npc.length_squared() > 0.001 else Vector3.FORWARD
	var right: Vector3 = Vector3.UP.cross(fwd).normalized()
	var cam_pos: Vector3 = e_pos + Vector3(0.0, 1.62, 0.0) - fwd * 1.15 + right * 0.68
	var focus_pt: Vector3 = n_pos + Vector3(0.0, 1.46, 0.0) - right * 0.14
	var end_b: Basis = Transform3D(Basis.IDENTITY, cam_pos).looking_at(focus_pt, Vector3.UP).basis.orthonormalized()
	_parley_end_xf = Transform3D(end_b, cam_pos)
	_cine_cam.fov = 38.0
	_cine_cam.global_transform = _parley_start_xf
	_cine_cam.make_current()

func end_parley_framing(eldar: Node3D) -> void:
	_parley_active = false
	var cam: Camera3D = eldar.get("camera") as Camera3D if (eldar != null and is_instance_valid(eldar)) else null
	if not _dive_active and cam != null: cam.make_current()

func reset_on_exit(eldar: Node3D) -> void:
	_dive_active = false; _dive_t = 0.0; _parley_active = false; _vargan_heel_enabled = false
	var cam: Camera3D = eldar.get("camera") as Camera3D if (eldar != null and is_instance_valid(eldar)) else null
	if cam != null: cam.make_current()

func step_living_court(delta: float, eldar: Node3D) -> void:
	var t: float = Time.get_ticks_msec() * 0.001
	_step_time_of_day_and_firelight(delta, t)
	_step_vargan(delta, t, eldar)
	_step_cinematic_cameras(delta)
	_lod_rebalance_accum += delta
	if _lod_rebalance_accum >= 0.15:
		_lod_rebalance_accum = 0.0
		var obs_pos: Vector3 = eldar.global_position if (eldar != null and is_instance_valid(eldar)) else Vector3.ZERO
		_SkeletonLOD.update_all_rigs_for_observer(obs_pos)

func _step_time_of_day_and_firelight(delta: float, t: float) -> void:
	var cs_hr: float = float(_campaign_state.get("hour_of_day")) if _campaign_state != null else 6.0
	var hr: float = _time_override_hour if _time_override_hour >= 0.0 else cs_hr
	var damp: float = 1.0 - exp(-delta * 2.5)
	var key_col := Color(0.76, 0.84, 0.96)
	var key_e: float = 0.62
	var spot_col := Color(0.62, 0.78, 1.0)
	var spot_e: float = 3.6
	var shaft_col := Color(0.64, 0.80, 0.98, 0.88)
	var fire_mult: float = 1.0
	var probe_e: float = 0.88
	var amb_col := Color(0.18, 0.21, 0.26)

	if hr >= 10.0 and hr < 16.0:
		key_col = Color(0.90, 0.93, 0.98); key_e = 0.86; spot_col = Color(0.88, 0.93, 1.0); spot_e = 4.5
		shaft_col = Color(0.88, 0.92, 0.98, 0.96); fire_mult = 0.82; probe_e = 0.98; amb_col = Color(0.24, 0.27, 0.32)
	elif hr >= 16.0 and hr < 20.0:
		key_col = Color(0.96, 0.70, 0.48); key_e = 0.56; spot_col = Color(1.0, 0.66, 0.38); spot_e = 3.4
		shaft_col = Color(1.0, 0.68, 0.40, 0.92); fire_mult = 1.18; probe_e = 0.86; amb_col = Color(0.21, 0.17, 0.16)
	elif hr >= 20.0 or hr < 5.0:
		key_col = Color(0.36, 0.46, 0.68); key_e = 0.28; spot_col = Color(0.34, 0.48, 0.76); spot_e = 1.65
		shaft_col = Color(0.38, 0.52, 0.78, 0.52); fire_mult = 1.38; probe_e = 0.76; amb_col = Color(0.14, 0.14, 0.18)

	if _dawn_fill != null and is_instance_valid(_dawn_fill):
		_dawn_fill.light_color = _dawn_fill.light_color.lerp(key_col, damp)
		_dawn_fill.light_energy = lerpf(_dawn_fill.light_energy, key_e, damp)
	for sp: SpotLight3D in _window_spots:
		if is_instance_valid(sp):
			sp.light_color = sp.light_color.lerp(spot_col, damp)
			sp.light_energy = lerpf(sp.light_energy, spot_e, damp)
	for smat: StandardMaterial3D in _window_shaft_mats:
		if is_instance_valid(smat):
			smat.albedo_color = smat.albedo_color.lerp(shaft_col, damp)
	if _keep_env != null:
		_keep_env.ambient_light_color = _keep_env.ambient_light_color.lerp(amb_col, damp)
	for pr: ReflectionProbe in _probes:
		if is_instance_valid(pr):
			pr.ambient_color_energy = lerpf(pr.ambient_color_energy, probe_e, damp)

	var n_h: float = _fire_noise.get_noise_2d(t * 2.6, 0.5) if _fire_noise != null else sin(t * 7.2) * 0.5
	if _hearth_light != null and is_instance_valid(_hearth_light):
		_hearth_light.light_energy = (4.15 + n_h * 0.72) * fire_mult
	for i: int in range(_brazier_lights.size()):
		var bl: OmniLight3D = _brazier_lights[i]
		if is_instance_valid(bl):
			bl.light_energy = (1.32 + (_fire_noise.get_noise_2d(t * 2.9, float(i) * 4.3 + 11.0) if _fire_noise != null else 0.0) * 0.26) * fire_mult
	for j: int in range(_chandelier_lights.size()):
		var cl: OmniLight3D = _chandelier_lights[j]
		if is_instance_valid(cl):
			cl.light_energy = (1.68 + (_fire_noise.get_noise_2d(t * 2.1, float(j) * 7.1 + 31.0) if _fire_noise != null else 0.0) * 0.22) * fire_mult

func _step_vargan(delta: float, t: float, eldar: Node3D) -> void:
	if _vargan_root == null or not is_instance_valid(_vargan_root):
		return
	_vargan_pet_timer = maxf(0.0, _vargan_pet_timer - delta)
	_vargan_ear_timer = maxf(0.0, _vargan_ear_timer - delta)
	if _vargan_ear_timer <= 0.0 and sin(t * 0.85) > 0.92:
		_vargan_ear_timer = 0.65

	var target_pos: Vector3 = _vargan_home
	var eldar_pos: Vector3 = eldar.global_position if (eldar != null and is_instance_valid(eldar)) else (_vargan_home + Vector3(0.0, 0.0, 12.0))
	var dist_e: float = Vector2(eldar_pos.x - _vargan_root.position.x, eldar_pos.z - _vargan_root.position.z).length()
	var e_home: float = Vector2(eldar_pos.x - _vargan_home.x, eldar_pos.z - _vargan_home.z).length()

	if _vargan_heel_enabled and eldar != null and is_instance_valid(eldar):
		_vargan_state = VarganState.HEEL_FOLLOW
		var erig: Node3D = eldar.get("rig") as Node3D
		var b: Basis = erig.global_transform.basis if erig != null else eldar.global_transform.basis
		var flank: Vector3 = -b.x * 1.15 - b.z * 0.65
		target_pos = Vector3(clampf(eldar_pos.x + flank.x, -8.5, 8.5), 0.0, clampf(eldar_pos.z + flank.z, -11.5, 11.5))
	elif e_home < 4.8:
		_vargan_state = VarganState.GREETING_TROT
		var tw: Vector3 = eldar_pos - _vargan_home
		tw.y = 0.0
		var step_d: float = minf(2.0, maxf(0.0, tw.length() - 1.50))
		target_pos = _vargan_home + (tw.normalized() * step_d if tw.length_squared() > 0.001 else Vector3.ZERO)
	elif e_home < 6.4 or _vargan_pet_timer > 0.0:
		_vargan_state = VarganState.ALERT_STANDING
	else:
		_vargan_state = VarganState.RESTING

	var to_tgt: Vector3 = target_pos - _vargan_root.position
	to_tgt.y = 0.0
	var tgt_dist: float = to_tgt.length()
	var is_moving: bool = tgt_dist > 0.14
	if is_moving:
		var spd: float = 2.35 if _vargan_state == VarganState.HEEL_FOLLOW else 1.85
		_vargan_root.position += to_tgt.normalized() * minf(tgt_dist, spd * delta)
		_vargan_trot_phase += delta * spd * 5.2

	var look_dir: Vector3 = to_tgt if is_moving else (eldar_pos - _vargan_root.position)
	look_dir.y = 0.0
	var desired_yaw: float = deg_to_rad(32.0)
	if (is_moving or dist_e < 6.2 or _vargan_pet_timer > 0.0) and look_dir.length_squared() > 0.001:
		desired_yaw = atan2(look_dir.x, look_dir.z)
	_vargan_root.rotation.y = lerp_angle(_vargan_root.rotation.y, desired_yaw, 1.0 - exp(-delta * 5.5))

	_vargan_rest_blend = lerpf(_vargan_rest_blend, 1.0 if (_vargan_state == VarganState.RESTING and not is_moving) else 0.0, 1.0 - exp(-delta * 4.2))
	_vargan_trot_blend = lerpf(_vargan_trot_blend, 1.0 if is_moving else 0.0, 1.0 - exp(-delta * 8.0))
	var wag_val: float = 1.0 if _vargan_pet_timer > 0.0 else (0.72 if (_vargan_state == VarganState.GREETING_TROT or _vargan_state == VarganState.HEEL_FOLLOW) else (0.32 if _vargan_state == VarganState.ALERT_STANDING else 0.10))
	var head_lyaw: float = clampf(wrapf(atan2(eldar_pos.x - _vargan_root.position.x, eldar_pos.z - _vargan_root.position.z) - _vargan_root.rotation.y, -PI, PI), -0.55, 0.55) if dist_e < 6.5 else 0.0
	var ear_val: float = 1.0 if (_vargan_ear_timer > 0.0 or _vargan_pet_timer > 0.0 or _vargan_state == VarganState.ALERT_STANDING) else 0.15

	for sm: ShaderMaterial in _vargan_mats:
		if is_instance_valid(sm):
			sm.set_shader_parameter("breath_phase", t * 2.15); sm.set_shader_parameter("trot_phase", _vargan_trot_phase)
			sm.set_shader_parameter("trot_blend", _vargan_trot_blend); sm.set_shader_parameter("tail_wag", wag_val)
			sm.set_shader_parameter("ear_twitch", ear_val); sm.set_shader_parameter("rest_blend", _vargan_rest_blend)
			sm.set_shader_parameter("head_yaw", head_lyaw)
	if _vargan_solid != null and is_instance_valid(_vargan_solid): _vargan_solid.position = _vargan_root.position + Vector3(0.0, 0.55, 0.0)
	if _vargan_interact != null and is_instance_valid(_vargan_interact): _vargan_interact.position = _vargan_root.position + Vector3(0.0, 0.65, 0.0)

func _step_cinematic_cameras(delta: float) -> void:
	if _cine_cam == null or not is_instance_valid(_cine_cam):
		return
	if _dive_active:
		_dive_t = minf(1.0, _dive_t + delta / 0.62)
		var e: float = _dive_t * _dive_t * (3.0 - 2.0 * _dive_t)
		var q0: Quaternion = _dive_start_xf.basis.orthonormalized().get_rotation_quaternion()
		var q1: Quaternion = _dive_end_xf.basis.orthonormalized().get_rotation_quaternion()
		_cine_cam.global_transform = Transform3D(Basis(q0.slerp(q1, e)).orthonormalized(), _dive_start_xf.origin.lerp(_dive_end_xf.origin, e))
		_cine_cam.fov = lerpf(50.0, 34.0, e)
		if _dive_t >= 1.0:
			_dive_active = false
			if _events_bus != null:
				_events_bus.emit_signal("keep_mode_requested", false)
	elif _parley_active:
		_parley_t = minf(1.0, _parley_t + delta / 0.42)
		var pe: float = 1.0 - pow(1.0 - _parley_t, 3.0)
		var pq0: Quaternion = _parley_start_xf.basis.orthonormalized().get_rotation_quaternion()
		var pq1: Quaternion = _parley_end_xf.basis.orthonormalized().get_rotation_quaternion()
		_cine_cam.global_transform = Transform3D(Basis(pq0.slerp(pq1, pe)).orthonormalized(), _parley_start_xf.origin.lerp(_parley_end_xf.origin, pe))

func refresh_skeleton_lod_now(eldar: Node3D) -> void:
	if _lod_mgr != null and is_instance_valid(_lod_mgr) and _lod_mgr.has_method("set_observer") and eldar != null:
		_lod_mgr.call("set_observer", eldar)
	var obs_pos: Vector3 = eldar.global_position if (eldar != null and is_instance_valid(eldar)) else Vector3.ZERO
	_SkeletonLOD.update_all_rigs_for_observer(obs_pos)

func _try_register_skeleton_lod(_skel: Skeleton3D, owner_node: Node3D) -> void:
	if owner_node == null or not is_instance_valid(owner_node):
		return
	var rig_obj: Node3D = owner_node.get("rig") as Node3D
	if rig_obj != null:
		_SkeletonLOD.register_rig(rig_obj)
		_SkeletonLOD.attach_shadow_proxy_to_rig(rig_obj)

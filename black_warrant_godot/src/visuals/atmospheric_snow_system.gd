class_name AtmosphericSnowSystem
extends Node3D
## AtmosphericSnowSystem — Pillar #9: 3-Layer Camera-Tracked Snowfall & Winter Breath Vapor.
## Layers: (1) Near bokeh flakes (<0.8m camera alpha fade), (2) Mid torchlit swirl, (3) Ground spindrift.
## Zero allocations per frame, strict orphan-free shutdown, driven by WeatherSeasonDirector & particle tier.

var _snow_layers: Array[GPUParticles3D] = []
var _layer_base_amounts: Array[int] = [48, 110, 72]
var _breath_fx: GPUParticles3D = null
var _tier_ratio: float = 0.75
var _active_season: String = "autumn"
var _wind_strength: float = 1.0
var _initialized: bool = false
var _last_cam_pos: Vector3 = Vector3.ZERO
var _breath_target: Node3D = null
var _soft_flake_tex: GradientTexture2D = null

func _ready() -> void:
	name = "AtmosphericSnowSystem"
	_ensure_layers()
	configure_for_season(_active_season, _wind_strength)

func _ensure_layers() -> void:
	if _initialized:
		return
	_initialized = true
	_soft_flake_tex = _build_soft_disc_tex()
	var specs: Array[Dictionary] = [
		{ "name": "NearBokehSnow", "amount": 48, "lifetime": 2.6, "box": Vector3(8.0, 4.5, 8.0), "size": 0.095, "vel_y": -1.35, "fade_min": 0.8, "fade_max": 1.65, "alpha": 0.62, "color": Color(0.92, 0.96, 1.0, 0.62) },
		{ "name": "MidSwirlSnow", "amount": 110, "lifetime": 4.2, "box": Vector3(26.0, 12.0, 26.0), "size": 0.068, "vel_y": -1.85, "fade_min": 0.4, "fade_max": 1.0, "alpha": 0.76, "color": Color(0.88, 0.93, 1.0, 0.76) },
		{ "name": "GroundSpindrift", "amount": 72, "lifetime": 2.4, "box": Vector3(22.0, 0.7, 22.0), "size": 0.145, "vel_y": -0.22, "fade_min": 0.3, "fade_max": 0.9, "alpha": 0.34, "color": Color(0.84, 0.90, 0.98, 0.34) },
	]
	_snow_layers.clear()
	_layer_base_amounts.clear()
	for spec: Dictionary in specs:
		var gp := _make_layer(spec)
		add_child(gp)
		_snow_layers.append(gp)
		_layer_base_amounts.append(int(spec["amount"]))
	_breath_fx = _make_breath_emitter()
	add_child(_breath_fx)

func _build_soft_disc_tex() -> GradientTexture2D:
	var grad := Gradient.new()
	grad.colors = PackedColorArray([Color(1.0, 1.0, 1.0, 1.0), Color(0.92, 0.96, 1.0, 0.55), Color(0.90, 0.94, 1.0, 0.0)])
	grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	var gt := GradientTexture2D.new()
	gt.gradient = grad
	gt.width = 32
	gt.height = 32
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.5)
	gt.fill_to = Vector2(0.5, 0.0)
	return gt

func _make_layer(spec: Dictionary) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.name = str(spec["name"])
	gp.amount = int(spec["amount"])
	gp.lifetime = float(spec["lifetime"])
	gp.preprocess = 0.0
	gp.local_coords = false
	gp.emitting = false
	gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = spec["box"] as Vector3
	pm.direction = Vector3(0.45, -1.0, 0.18).normalized()
	pm.spread = 22.0
	pm.initial_velocity_min = 0.6
	pm.initial_velocity_max = 1.6
	pm.gravity = Vector3(0.75, float(spec["vel_y"]), 0.25)
	pm.turbulence_enabled = true
	pm.turbulence_noise_strength = 1.4
	pm.turbulence_noise_scale = 2.6
	pm.damping_min = 0.2
	pm.damping_max = 0.5
	gp.process_material = pm
	var q := QuadMesh.new()
	var sz: float = float(spec["size"])
	q.size = Vector2(sz, sz)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = spec["color"] as Color
	mat.albedo_texture = _soft_flake_tex
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	mat.no_depth_test = false
	mat.distance_fade_mode = BaseMaterial3D.DISTANCE_FADE_PIXEL_ALPHA
	mat.distance_fade_min_distance = float(spec["fade_min"])
	mat.distance_fade_max_distance = float(spec["fade_max"])
	q.material = mat
	gp.draw_pass_1 = q
	return gp

func _make_breath_emitter() -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.name = "WinterColdBreathFX"
	gp.amount = 10
	gp.lifetime = 1.15
	gp.local_coords = false
	gp.emitting = false
	gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pm.emission_sphere_radius = 0.04
	pm.direction = Vector3(0.0, 0.25, -1.0).normalized()
	pm.spread = 20.0
	pm.initial_velocity_min = 0.28
	pm.initial_velocity_max = 0.55
	pm.gravity = Vector3(0.0, 0.14, 0.0)
	pm.scale_min = 0.65
	pm.scale_max = 1.45
	gp.process_material = pm
	var q := QuadMesh.new()
	q.size = Vector2(0.14, 0.14)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.84, 0.90, 0.96, 0.24)
	mat.albedo_texture = _soft_flake_tex
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	q.material = mat
	gp.draw_pass_1 = q
	return gp

func bind_breath_target(target: Node3D) -> void:
	_breath_target = target

func configure_for_season(season: String, wind_strength: float = 1.0) -> void:
	_ensure_layers()
	_active_season = season.strip_edges().to_lower()
	_wind_strength = clampf(wind_strength, 0.0, 3.0)
	var is_winter: bool = _active_season.contains("winter")
	var is_autumn_drift: bool = _active_season.contains("autumn")
	var active_snow: bool = is_winter or (is_autumn_drift and _wind_strength >= 1.2)
	var mult: float = 1.0 if is_winter else (0.32 if active_snow else 0.0)
	for i: int in range(_snow_layers.size()):
		var gp: GPUParticles3D = _snow_layers[i]
		if not is_instance_valid(gp):
			continue
		var pm: ParticleProcessMaterial = gp.process_material as ParticleProcessMaterial
		if pm != null:
			var wy: float = -1.35 if i == 0 else (-1.85 if i == 1 else -0.22)
			var wx: float = (0.75 if i < 2 else 2.2) * _wind_strength
			pm.gravity = Vector3(wx, wy, 0.25 * _wind_strength)
			pm.turbulence_noise_strength = (1.1 + 0.65 * _wind_strength) if i < 2 else (1.8 + 0.9 * _wind_strength)
		gp.amount_ratio = clampf(_tier_ratio * mult, 0.0, 1.0)
		gp.emitting = active_snow and (_tier_ratio > 0.05)
	if _breath_fx != null and is_instance_valid(_breath_fx):
		_breath_fx.emitting = is_winter and (_breath_target != null) and (_tier_ratio > 0.1)

func set_tier_ratio(ratio: float) -> void:
	_tier_ratio = clampf(ratio, 0.0, 1.0)
	configure_for_season(_active_season, _wind_strength)

func get_layer_count() -> int:
	return _snow_layers.size()

func get_active_season() -> String:
	return _active_season

func get_tier_ratio() -> float:
	return _tier_ratio

func _process(_delta: float) -> void:
	if not _initialized or not is_inside_tree():
		return
	var vp: Viewport = get_viewport()
	if vp != null:
		var cam: Camera3D = vp.get_camera_3d()
		if cam != null and is_instance_valid(cam):
			var cpos: Vector3 = cam.global_position
			if cpos.distance_squared_to(_last_cam_pos) > 0.04:
				_last_cam_pos = cpos
				if _snow_layers.size() >= 3:
					_snow_layers[0].global_position = cpos + Vector3(0.0, 1.2, 0.0)
					_snow_layers[1].global_position = cpos + Vector3(0.0, 4.5, 0.0)
					_snow_layers[2].global_position = Vector3(cpos.x, maxf(0.25, cpos.y - 2.1), cpos.z)
	if _breath_fx != null and _breath_fx.emitting and _breath_target != null and is_instance_valid(_breath_target):
		_breath_fx.global_position = _breath_target.global_position + Vector3(0.0, 1.56, 0.0) - _breath_target.global_transform.basis.z * 0.22

func shutdown() -> void:
	for gp: GPUParticles3D in _snow_layers:
		if is_instance_valid(gp):
			gp.emitting = false
			if gp.get_parent() != null and gp.get_parent().is_inside_tree():
				gp.get_parent().remove_child(gp)
			gp.free()
	_snow_layers.clear()
	if _breath_fx != null and is_instance_valid(_breath_fx):
		_breath_fx.emitting = false
		if _breath_fx.get_parent() != null and _breath_fx.get_parent().is_inside_tree():
			_breath_fx.get_parent().remove_child(_breath_fx)
		_breath_fx.free()
	_breath_fx = null
	_breath_target = null
	_initialized = false

func _exit_tree() -> void:
	_snow_layers.clear()
	_breath_fx = null
	_breath_target = null
	_initialized = false

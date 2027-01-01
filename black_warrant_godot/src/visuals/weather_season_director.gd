class_name WeatherSeasonDirector
extends Node
## WeatherSeasonDirector — 4-Season Atmospheric, Lighting & Material Weather System.
## Driven by CampaignState calendar (Late Autumn mist, Winter snow + snow-cap + cold breath,
## Spring rain + wet-armor/puddle roughness *= 0.62, Summer golden-hour warmth) with AgX split-toning.

enum SeasonId { LATE_AUTUMN, WINTER, SPRING, SUMMER }

const HDRI_PATHS: Dictionary = {
	"nordic_dawn": "res://assets/hdri/nordic_dawn.hdr",
	"nordic_overcast_winter": "res://assets/hdri/nordic_overcast_winter.hdr",
	"northern_dusk_amber": "res://assets/hdri/northern_dusk_amber.hdr",
	"clear_highland_noon": "res://assets/hdri/clear_highland_noon.hdr",
}

static func get_hdri_paths() -> Dictionary:
	return HDRI_PATHS.duplicate()

static func get_hdri_path_for_state(season_id: int, hour_of_day: float) -> String:
	if season_id == SeasonId.WINTER:
		return str(HDRI_PATHS["nordic_overcast_winter"])
	if hour_of_day >= 16.5 and hour_of_day <= 20.5:
		return str(HDRI_PATHS["northern_dusk_amber"])
	if hour_of_day >= 9.5 and hour_of_day < 16.5:
		return str(HDRI_PATHS["clear_highland_noon"])
	return str(HDRI_PATHS["nordic_dawn"])

static func configure_sky_ibl(env: Environment, season_id: int = SeasonId.LATE_AUTUMN, hour_of_day: float = 6.0, energy: float = 0.85) -> PanoramaSkyMaterial:
	if env == null:
		return null
	var hdri_path: String = get_hdri_path_for_state(season_id, hour_of_day)
	var tex: Texture2D = ResourceLoader.load(hdri_path) as Texture2D if ResourceLoader.exists(hdri_path) else null
	if tex == null:
		return null
	var pano := PanoramaSkyMaterial.new()
	pano.panorama = tex
	pano.energy_multiplier = energy
	var sky := Sky.new()
	sky.sky_material = pano
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	return pano

static func apply_soft_shadow_settings(light: DirectionalLight3D, soft_shadow_mode: int = 1) -> void:
	if light == null:
		return
	var m: int = clampi(soft_shadow_mode, 0, 3)
	var angular_deg: float = 1.6 if m == 0 else (2.0 if m == 1 else (2.2 if m == 2 else 2.4))
	var blur_val: float = 1.45 if m == 0 else (1.60 if m == 1 else (1.72 if m == 2 else 1.80))
	light.light_angular_distance = angular_deg
	light.shadow_blur = blur_val
	light.shadow_normal_bias = 1.8

var current_season: SeasonId = SeasonId.LATE_AUTUMN
var snow_accumulation: float = 0.08
var wetness_amount: float = 0.16
var _season_override: String = ""

var _env: Environment = null
var _sun: DirectionalLight3D = null
var _sky_mat: ProceduralSkyMaterial = null
var _anchor: Node3D = null
var _terrain_mat: ShaderMaterial = null
var _autumn_mist: GPUParticles3D = null
var _winter_snow: GPUParticles3D = null
var _spring_rain: GPUParticles3D = null
var _breath_emitters: Array[GPUParticles3D] = []
var _overlay_mat: ShaderMaterial = null
var _overlay_meshes: Array[MeshInstance3D] = []
var _overlay_active: bool = false
var _shader_mats: Array[ShaderMaterial] = []
var _std_mats: Array[Dictionary] = []
var _soft_radial_tex: GradientTexture2D = null
var _campaign_state: Node = null
var _initialized: bool = false

func _ready() -> void:
	_cache_autoloads()

func _cache_autoloads() -> void:
	if _campaign_state == null and is_inside_tree():
		_campaign_state = get_tree().root.get_node_or_null("CampaignState")

static func configure_agx_environment(env: Environment, is_interior: bool = false) -> void:
	if env == null:
		return
	var tone_consts: PackedStringArray = ClassDB.class_get_enum_constants("Environment", "ToneMapper")
	env.tonemap_mode = Environment.TONE_MAPPER_AGX if tone_consts.has("TONE_MAPPER_AGX") else Environment.TONE_MAPPER_ACES
	env.tonemap_white = 6.5
	env.tonemap_exposure = 1.05 if is_interior else 1.02

	# Northern split-toning 1D LUT: cool slate shadows, balanced mids, warm amber torchlight/sun highlights
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.28, 0.60, 1.0])
	grad.colors = PackedColorArray([
		Color(0.0, 0.016, 0.038), Color(0.270, 0.292, 0.328), Color(0.620, 0.605, 0.578), Color(1.0, 0.958, 0.882)
	]) if is_interior else PackedColorArray([
		Color(0.0, 0.014, 0.034), Color(0.275, 0.298, 0.332), Color(0.612, 0.602, 0.585), Color(1.0, 0.968, 0.905)
	])
	var lut := GradientTexture1D.new()
	lut.gradient = grad
	lut.width = 256
	env.adjustment_enabled = true
	env.adjustment_brightness = 1.0
	env.adjustment_contrast = 1.04 if is_interior else 1.03
	env.adjustment_saturation = 1.04 if is_interior else 1.02
	env.adjustment_color_correction = lut
	env.glow_enabled = false
	env.glow_hdr_threshold = 1.22
	env.glow_intensity = 0.22 if is_interior else 0.20
	env.glow_bloom = 0.06

func setup(
	env: Environment,
	sun: DirectionalLight3D,
	sky_mat: ProceduralSkyMaterial,
	emitter_anchor: Node3D,
	terrain_mat: ShaderMaterial = null,
	existing_snow: GPUParticles3D = null
) -> void:
	_env = env
	_sun = sun
	_sky_mat = sky_mat
	_anchor = emitter_anchor
	_terrain_mat = terrain_mat
	_winter_snow = existing_snow
	if _terrain_mat != null and not _shader_mats.has(_terrain_mat):
		_shader_mats.append(_terrain_mat)

	var ov_sh: Shader = load("res://shaders/weather_surface_overlay.gdshader") as Shader
	if ov_sh != null:
		_overlay_mat = ShaderMaterial.new()
		_overlay_mat.shader = ov_sh
		_shader_mats.append(_overlay_mat)

	if _anchor != null:
		_autumn_mist = _build_weather_emitter(
			"AutumnDriftingMist3D", Vector3(0.0, 3.2, 0.0), 14, 8.0, Vector3(22.0, 1.4, 22.0),
			Vector3(0.85, 0.03, 0.22), 16.0, 0.55, 1.15, Vector3.ZERO, 1.2, 2.2,
			Vector2(2.0, 0.65), Color(0.72, 0.79, 0.88, 0.085), BaseMaterial3D.BILLBOARD_FIXED_Y, true
		)
		_anchor.add_child(_autumn_mist)
		_spring_rain = _build_weather_emitter(
			"SpringRain3D", Vector3(0.0, 15.0, 0.0), 260, 1.55, Vector3(20.0, 1.0, 20.0),
			Vector3(0.16, -1.0, 0.08), 3.0, 12.5, 16.5, Vector3(0.2, -9.0, 0.1), 0.85, 1.20,
			Vector2(0.018, 0.44), Color(0.76, 0.85, 0.94, 0.34), BaseMaterial3D.BILLBOARD_FIXED_Y, false
		)
		_anchor.add_child(_spring_rain)
		if _winter_snow == null:
			_winter_snow = _build_weather_emitter(
				"WinterSnowfall3D", Vector3(0.0, 14.0, 0.0), 240, 5.2, Vector3(22.0, 1.0, 22.0),
				Vector3(0.25, -1.0, 0.15), 14.0, 2.4, 4.2, Vector3(0.4, -0.8, 0.2), 0.025, 0.052,
				Vector2(0.055, 0.055), Color(0.92, 0.95, 1.0, 0.85), BaseMaterial3D.BILLBOARD_ENABLED, false
			)
			_anchor.add_child(_winter_snow)

	_initialized = true
	_cache_autoloads()
	current_season = resolve_current_season()
	_push_material_weather()

func set_season_override(season_name: String) -> void:
	_season_override = season_name.strip_edges()
	current_season = resolve_current_season()

func resolve_current_season() -> SeasonId:
	var cs_season: String = str(_campaign_state.get("season")) if _campaign_state != null else "Late Autumn"
	var cs_winter: bool = bool(_campaign_state.get("is_winter")) if _campaign_state != null else false
	var cs_day: int = int(_campaign_state.get("campaign_day")) if _campaign_state != null else 1
	var raw: String = _season_override if not _season_override.is_empty() else cs_season
	var low: String = raw.to_lower()
	if low.contains("winter") or low.contains("blackfrost") or low.contains("frost"):
		return SeasonId.WINTER
	if low.contains("spring") or low.contains("thaw"):
		return SeasonId.SPRING
	if low.contains("summer") or low.contains("solstice"):
		return SeasonId.SUMMER
	if low.contains("autumn") or low.contains("fall"):
		return SeasonId.LATE_AUTUMN
	if cs_winter:
		return SeasonId.WINTER
	var day_mod: int = posmod(cs_day - 1, 365)
	if day_mod < 45:
		return SeasonId.LATE_AUTUMN
	if day_mod < 150:
		return SeasonId.WINTER
	return SeasonId.SPRING if day_mod < 245 else SeasonId.SUMMER

func register_shader_material(mat: ShaderMaterial) -> void:
	if mat != null and not _shader_mats.has(mat):
		_shader_mats.append(mat)

func register_exterior_meshes(root_node: Node, apply_roof_overlay: bool = true) -> void:
	if root_node == null:
		return
	var stack: Array[Node] = [root_node]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is MeshInstance3D:
			var mi: MeshInstance3D = cur as MeshInstance3D
			if mi.mesh != null:
				if apply_roof_overlay and _overlay_mat != null and not _overlay_meshes.has(mi):
					_overlay_meshes.append(mi)
				for si: int in range(mi.mesh.get_surface_count()):
					var m: Material = mi.get_active_material(si)
					if m is ShaderMaterial:
						register_shader_material(m as ShaderMaterial)
					elif m is StandardMaterial3D:
						var sm: StandardMaterial3D = m as StandardMaterial3D
						if sm.transparency == BaseMaterial3D.TRANSPARENCY_DISABLED:
							_track_standard_material(sm)
		for ch: Node in cur.get_children():
			stack.append(ch)

func _track_standard_material(sm: StandardMaterial3D) -> void:
	for rec: Dictionary in _std_mats:
		if rec["mat"] == sm:
			return
	_std_mats.append({ "mat": sm, "base_rough": sm.roughness })

func attach_cold_breath_emitter(anchor: Node3D, local_offset: Vector3 = Vector3(0.0, 1.56, 0.24)) -> GPUParticles3D:
	if anchor == null:
		return null
	var gp := GPUParticles3D.new()
	gp.name = "ColdBreathVapor3D"
	gp.position = local_offset
	gp.amount = 10
	gp.lifetime = 1.45
	gp.emitting = false
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pm.emission_sphere_radius = 0.035
	pm.direction = Vector3(0.0, 0.28, 0.92)
	pm.spread = 18.0
	pm.initial_velocity_min = 0.24
	pm.initial_velocity_max = 0.48
	pm.gravity = Vector3(0.0, 0.22, 0.0)
	pm.damping_min = 0.6
	pm.damping_max = 1.1
	pm.scale_min = 0.14
	pm.scale_max = 0.34
	var cgrad := Gradient.new()
	cgrad.offsets = PackedFloat32Array([0.0, 0.28, 1.0])
	cgrad.colors = PackedColorArray([Color(0.86, 0.92, 0.98, 0.0), Color(0.88, 0.94, 1.0, 0.24), Color(0.90, 0.95, 1.0, 0.0)])
	var cramp := GradientTexture1D.new()
	cramp.gradient = cgrad
	pm.color_ramp = cramp
	gp.process_material = pm

	var q := QuadMesh.new()
	q.size = Vector2(0.32, 0.32)
	var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = _get_soft_radial_tex()
	qmat.vertex_color_use_as_albedo = true
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	qmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qmat
	gp.draw_pass_1 = q
	anchor.add_child(gp)
	_breath_emitters.append(gp)
	return gp

func set_particle_ratio(ratio: float) -> void:
	var r: float = clampf(ratio, 0.25, 1.0)
	for gp: GPUParticles3D in [_autumn_mist, _winter_snow, _spring_rain]:
		if gp != null and is_instance_valid(gp):
			gp.amount_ratio = r

func set_all_emitting(enabled: bool) -> void:
	if not enabled:
		for gp: GPUParticles3D in [_autumn_mist, _winter_snow, _spring_rain]:
			if gp != null and is_instance_valid(gp):
				gp.emitting = false
		for b: GPUParticles3D in _breath_emitters:
			if is_instance_valid(b):
				b.emitting = false

func update_weather(delta: float, cam_dist: float, cam_target_z: float, is_active: bool) -> void:
	if not _initialized:
		return
	if not is_active:
		set_all_emitting(false)
		return

	current_season = resolve_current_season()
	var damp: float = 1.0 - exp(-delta * 2.2)
	var hr: float = float(_campaign_state.get("hour_of_day")) if _campaign_state != null else 6.0
	var cs_wblend: float = float(_campaign_state.get("winter_blend")) if _campaign_state != null else 0.34
	var cs_is_w: bool = bool(_campaign_state.get("is_winter")) if _campaign_state != null else false
	var day_f: float = clampf(sin(clampf((hr - 4.0) / 16.0, 0.0, 1.0) * PI), 0.14, 1.0)
	var dusk_f: float = clampf(1.0 - absf(hr - 18.0) / 4.0, 0.0, 1.0)

	var tgt_snow: float = 0.0
	var tgt_wet: float = 0.0
	var sun_col: Color = Color(1.0, 0.86, 0.66)
	var sun_e: float = 1.55
	var amb_col: Color = Color(0.24, 0.31, 0.42)
	var fog_col: Color = Color(0.50, 0.58, 0.68)
	var fog_dens: float = 0.0020
	var vfog_dens: float = 0.0052

	match current_season:
		SeasonId.LATE_AUTUMN:
			tgt_snow = clampf(cs_wblend * 0.35, 0.04, 0.22)
			tgt_wet = 0.20
			sun_col = Color(0.58, 0.68, 0.86).lerp(Color(1.0, 0.86, 0.66), day_f).lerp(Color(1.0, 0.64, 0.38), dusk_f * 0.65)
			sun_e = lerpf(0.72, 1.62, day_f)
			amb_col = Color(0.23, 0.30, 0.42); fog_col = Color(0.49, 0.56, 0.66)
			fog_dens = 0.0023; vfog_dens = 0.0062
		SeasonId.WINTER:
			tgt_snow = clampf(maxf(0.68, cs_wblend), 0.68, 0.96)
			tgt_wet = 0.06
			sun_col = Color(0.54, 0.68, 0.92).lerp(Color(0.86, 0.92, 1.0), day_f).lerp(Color(0.92, 0.66, 0.52), dusk_f * 0.45)
			sun_e = lerpf(0.62, 1.38, day_f)
			amb_col = Color(0.26, 0.34, 0.48); fog_col = Color(0.60, 0.68, 0.78)
			fog_dens = 0.0028; vfog_dens = 0.0074
		SeasonId.SPRING:
			tgt_snow = 0.04
			tgt_wet = 0.92
			sun_col = Color(0.52, 0.62, 0.76).lerp(Color(0.84, 0.89, 0.94), day_f).lerp(Color(0.88, 0.68, 0.52), dusk_f * 0.40)
			sun_e = lerpf(0.58, 1.24, day_f)
			amb_col = Color(0.22, 0.29, 0.36); fog_col = Color(0.42, 0.49, 0.56)
			fog_dens = 0.0027; vfog_dens = 0.0068
		SeasonId.SUMMER:
			tgt_snow = 0.0
			tgt_wet = 0.0
			sun_col = Color(0.72, 0.76, 0.88).lerp(Color(1.0, 0.91, 0.72), day_f).lerp(Color(1.0, 0.68, 0.36), dusk_f * 0.72)
			sun_e = lerpf(0.86, 1.88, day_f)
			amb_col = Color(0.27, 0.33, 0.40); fog_col = Color(0.62, 0.66, 0.70)
			fog_dens = 0.0014; vfog_dens = 0.0036

	snow_accumulation = lerpf(snow_accumulation, tgt_snow, damp)
	wetness_amount = lerpf(wetness_amount, tgt_wet, damp)

	if _sun != null and is_instance_valid(_sun):
		_sun.light_color = _sun.light_color.lerp(sun_col, damp)
		_sun.light_energy = lerpf(_sun.light_energy, sun_e, damp)
	if _env != null:
		_env.ambient_light_color = _env.ambient_light_color.lerp(amb_col, damp)
		_env.fog_light_color = _env.fog_light_color.lerp(fog_col, damp)
		_env.fog_density = lerpf(_env.fog_density, fog_dens, damp)
		if _env.volumetric_fog_enabled:
			_env.volumetric_fog_density = lerpf(_env.volumetric_fog_density, vfog_dens, damp)
			_env.volumetric_fog_albedo = _env.volumetric_fog_albedo.lerp(fog_col.lightened(0.10), damp)
	if _sky_mat != null:
		_sky_mat.sky_horizon_color = _sky_mat.sky_horizon_color.lerp(fog_col.lightened(0.12), damp)

	var near_cam: bool = cam_dist < 42.0
	if _autumn_mist != null and is_instance_valid(_autumn_mist):
		_autumn_mist.emitting = (cam_dist < 36.0) and (current_season == SeasonId.LATE_AUTUMN)
	if _winter_snow != null and is_instance_valid(_winter_snow):
		var north_snow: bool = (cam_target_z < 12.0 and current_season == SeasonId.LATE_AUTUMN and cs_is_w)
		_winter_snow.emitting = near_cam and (current_season == SeasonId.WINTER or north_snow)
	if _spring_rain != null and is_instance_valid(_spring_rain):
		_spring_rain.emitting = near_cam and (current_season == SeasonId.SPRING)

	var cold_breath_on: bool = (current_season == SeasonId.WINTER) or (current_season == SeasonId.LATE_AUTUMN and hr <= 7.0)
	for b: GPUParticles3D in _breath_emitters:
		if is_instance_valid(b):
			b.emitting = cold_breath_on and b.is_visible_in_tree()

	_push_material_weather()

func _push_material_weather() -> void:
	var cs_wb: float = float(_campaign_state.get("winter_blend")) if _campaign_state != null else 0.34
	var want_ov: bool = (snow_accumulation > 0.18) or (wetness_amount > 0.30)
	if want_ov != _overlay_active and _overlay_mat != null:
		_overlay_active = want_ov
		for mi: MeshInstance3D in _overlay_meshes:
			if is_instance_valid(mi):
				mi.material_overlay = _overlay_mat if want_ov else null
	for smat: ShaderMaterial in _shader_mats:
		if is_instance_valid(smat):
			smat.set_shader_parameter("snow_accumulation", snow_accumulation)
			smat.set_shader_parameter("wetness_amount", wetness_amount)
			if smat == _terrain_mat:
				smat.set_shader_parameter("winter_amount", maxf(cs_wb, snow_accumulation))
	var rough_mult: float = lerpf(1.0, 0.62, wetness_amount)
	for rec: Dictionary in _std_mats:
		var m: StandardMaterial3D = rec["mat"] as StandardMaterial3D
		if is_instance_valid(m):
			m.roughness = clampf(float(rec["base_rough"]) * rough_mult, 0.14, 0.96)

func _get_soft_radial_tex() -> GradientTexture2D:
	if _soft_radial_tex != null:
		return _soft_radial_tex
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	grad.colors = PackedColorArray([Color(0.92, 0.95, 1.0, 0.75), Color(0.84, 0.90, 0.96, 0.28), Color(0.80, 0.86, 0.94, 0.0)])
	_soft_radial_tex = GradientTexture2D.new()
	_soft_radial_tex.gradient = grad
	_soft_radial_tex.fill = GradientTexture2D.FILL_RADIAL
	_soft_radial_tex.fill_from = Vector2(0.5, 0.5)
	_soft_radial_tex.fill_to = Vector2(0.5, 0.0)
	_soft_radial_tex.width = 32
	_soft_radial_tex.height = 32
	return _soft_radial_tex

func _build_weather_emitter(
	node_name: String, pos: Vector3, amt: int, life: float, box_ext: Vector3,
	dir: Vector3, spread_deg: float, v_min: float, v_max: float, grav: Vector3,
	s_min: float, s_max: float, quad_sz: Vector2, tint: Color,
	bb_mode: BaseMaterial3D.BillboardMode, fade_ramp: bool
) -> GPUParticles3D:
	var gp := GPUParticles3D.new(); gp.name = node_name; gp.position = pos
	gp.amount = amt; gp.lifetime = life; gp.emitting = false
	var pm := ParticleProcessMaterial.new(); pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = box_ext; pm.direction = dir; pm.spread = spread_deg
	pm.initial_velocity_min = v_min; pm.initial_velocity_max = v_max; pm.gravity = grav
	pm.scale_min = s_min; pm.scale_max = s_max
	if fade_ramp:
		var cgrad := Gradient.new(); cgrad.offsets = PackedFloat32Array([0.0, 0.30, 0.72, 1.0])
		cgrad.colors = PackedColorArray([Color(tint.r, tint.g, tint.b, 0.0), tint, Color(tint.r, tint.g, tint.b, tint.a * 0.75), Color(tint.r, tint.g, tint.b, 0.0)])
		var cramp := GradientTexture1D.new(); cramp.gradient = cgrad; pm.color_ramp = cramp
	gp.process_material = pm
	var q := QuadMesh.new(); q.size = quad_sz; var qmat := StandardMaterial3D.new()
	qmat.albedo_texture = _get_soft_radial_tex(); qmat.vertex_color_use_as_albedo = fade_ramp
	if not fade_ramp:
		qmat.albedo_color = tint
	qmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; qmat.billboard_mode = bb_mode
	qmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; qmat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	q.material = qmat; gp.draw_pass_1 = q
	return gp

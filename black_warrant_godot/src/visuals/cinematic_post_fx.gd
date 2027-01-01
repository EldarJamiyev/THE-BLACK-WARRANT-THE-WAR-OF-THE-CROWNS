class_name CinematicPostFX
extends CanvasLayer
## CinematicPostFX — Single-Pass Fullscreen Filmic Grade, Vignette, Grain, Halation & Combat Blur (Pillars #11 & #12).
## Runs on CanvasLayer(-1) strictly BELOW default layer-0 UI & HUDs (so minimap/text stay 100% razor-sharp), with 0 ms idle bypass.

const GradeBank := preload("res://src/visuals/filmic_color_grade.gd")
const SHADER_PATH: String = "res://shaders/cinematic_post_fx.gdshader"

var _grade: RefCounted = GradeBank.new()
var _rect: ColorRect = null
var _mat: ShaderMaterial = null
var _grade_mode: int = 0 # 0=Northern Film, 1=High Contrast, 2=Neutral
var _motion_blur_mode: int = 1 # 0=Off, 1=Subtle, 2=Cinematic
var _velocity_mps: float = 0.0
var _melee_blur: float = 0.0
var _melee_dir: Vector2 = Vector2(1.0, 0.0)
var _time_sec: float = 0.0

func _init() -> void:
	layer = -1

func _ready() -> void:
	add_to_group("cinematic_post_fx")
	_ensure_overlay()
	apply_from_settings()
	_sync_shader_params()

func _ensure_overlay() -> void:
	if _rect != null and is_instance_valid(_rect):
		return
	_rect = ColorRect.new()
	_rect.name = "CinematicPostFXQuad"
	_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_rect.color = Color.WHITE
	if ResourceLoader.exists(SHADER_PATH):
		var sh: Shader = ResourceLoader.load(SHADER_PATH) as Shader
		if sh != null:
			_mat = ShaderMaterial.new()
			_mat.shader = sh
			_rect.material = _mat
	add_child(_rect)
	_bind_lut_textures()

func _bind_lut_textures() -> void:
	if _mat == null:
		return
	var prev_n: String = str(_grade.call("get_previous_preset_name"))
	var act_n: String = str(_grade.call("get_active_preset_name"))
	var tex_a: ImageTexture3D = _grade.call("get_lut_texture", prev_n) as ImageTexture3D
	var tex_b: ImageTexture3D = _grade.call("get_lut_texture", act_n) as ImageTexture3D
	if tex_a != null:
		_mat.set_shader_parameter("lut_a", tex_a)
	if tex_b != null:
		_mat.set_shader_parameter("lut_b", tex_b)

func _compute_radial_blur() -> float:
	if _motion_blur_mode <= 0:
		return 0.0
	var mode_scale: float = 1.0 if _motion_blur_mode == 1 else 1.65
	if _velocity_mps <= 7.5:
		return 0.0
	if _velocity_mps >= 9.5:
		return clampf((0.42 + (_velocity_mps - 9.5) * 0.08) * mode_scale, 0.0, 1.0)
	var t: float = (_velocity_mps - 7.5) / 2.0
	return clampf(t * 0.42 * mode_scale, 0.0, 1.0)

func _sync_shader_params() -> void:
	var rad_b: float = _compute_radial_blur()
	var mel_b: float = _melee_blur if _motion_blur_mode > 0 else 0.0
	var bypassed: bool = is_idle_bypassed()
	if _rect != null and is_instance_valid(_rect):
		_rect.visible = not bypassed
	if _mat == null or bypassed:
		return
	var mod: Dictionary = GradeBank.get_grade_modifier(_grade_mode)
	_mat.set_shader_parameter("lut_blend", float(_grade.call("get_blend_factor")))
	_mat.set_shader_parameter("lut_strength", float(mod.get("lut_strength", 0.85)))
	_mat.set_shader_parameter("grade_contrast", float(mod.get("contrast", 1.0)))
	_mat.set_shader_parameter("grade_saturation", float(mod.get("saturation", 1.0)))
	_mat.set_shader_parameter("vignette_strength", float(mod.get("vignette", 0.16)))
	_mat.set_shader_parameter("grain_strength", float(mod.get("grain", 0.018)))
	_mat.set_shader_parameter("halation_strength", 0.08 if _grade_mode != 2 else 0.0)
	_mat.set_shader_parameter("radial_blur_strength", rad_b)
	_mat.set_shader_parameter("melee_blur_strength", mel_b)
	_mat.set_shader_parameter("melee_blur_dir", _melee_dir)
	_mat.set_shader_parameter("time_sec", _time_sec)

func _process(delta: float) -> void:
	_time_sec += delta
	_grade.call("step_blend", delta)
	if _melee_blur > 0.0:
		_melee_blur = maxf(0.0, _melee_blur - delta * 3.8)
	_sync_shader_params()

func set_scene_preset(preset_name: String, instant: bool = false) -> void:
	_ensure_overlay()
	_grade.call("blend_to", preset_name, 0.0 if instant else 0.6)
	_bind_lut_textures()
	_sync_shader_params()

func set_color_grade_preset(mode: int) -> void:
	_grade_mode = clampi(mode, 0, 2)
	_sync_shader_params()

func set_motion_blur_mode(mode: int) -> void:
	_motion_blur_mode = clampi(mode, 0, 2)
	if _motion_blur_mode == 0:
		_melee_blur = 0.0
	_sync_shader_params()

func set_velocity_mps(mps: float) -> void:
	_velocity_mps = maxf(0.0, mps)
	_sync_shader_params()

func trigger_melee_blur(strength: float = 0.65, dir: Vector2 = Vector2(1.0, 0.0)) -> void:
	if _motion_blur_mode <= 0:
		return
	var mode_scale: float = 0.72 if _motion_blur_mode == 1 else 1.0
	_melee_blur = clampf(maxf(_melee_blur, strength * mode_scale), 0.0, 1.0)
	_melee_dir = dir.normalized() if dir.length_squared() > 0.0001 else Vector2(1.0, 0.0)
	_sync_shader_params()

func get_active_preset_name() -> String:
	return str(_grade.call("get_active_preset_name"))

func get_current_blur_strength() -> float:
	if _motion_blur_mode <= 0:
		return 0.0
	return clampf(maxf(_compute_radial_blur(), _melee_blur), 0.0, 1.0)

func is_idle_bypassed() -> bool:
	var has_blur: bool = (_motion_blur_mode > 0) and (_velocity_mps > 7.5 or _melee_blur > 0.001)
	var has_grade: bool = _grade_mode != 2
	return (not has_grade) and (not has_blur)

func apply_from_settings() -> void:
	_grade_mode = clampi(GameSettings.color_grade_preset, 0, 2)
	_motion_blur_mode = clampi(GameSettings.motion_blur_mode, 0, 2)
	if _motion_blur_mode == 0:
		_melee_blur = 0.0
	_sync_shader_params()

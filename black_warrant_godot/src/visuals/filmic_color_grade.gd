class_name FilmicColorGrade
extends RefCounted
## FilmicColorGrade — Procedural 32x32x32 3D Filmic LUT Bank (Pillar #12).
## Five grounded northern medieval looks cached in <= 1 MB VRAM total with smooth blending.

const LUT_SIZE: int = 32
const PRESET_ORDER: Array[String] = [
	"NorthernWinterFilm",
	"KeepHearthAmber",
	"GreybridgeStorm",
	"SteppeGoldenDusk",
	"SiegeEmber"
]

var _lut_cache: Dictionary = {}
var _active_preset: String = "NorthernWinterFilm"
var _prev_preset: String = "NorthernWinterFilm"
var _blend_factor: float = 1.0
var _blend_duration: float = 0.6

static func get_lut_names() -> PackedStringArray:
	return PackedStringArray(PRESET_ORDER)

static func _normalize_preset_name(preset_name: String) -> String:
	for k: String in PRESET_ORDER:
		if k.to_lower() == preset_name.to_lower():
			return k
	return "NorthernWinterFilm"

static func _preset_curve(preset_name: String) -> Dictionary:
	match preset_name:
		"KeepHearthAmber":
			return {
				"shadow_tint": Vector3(0.030, 0.014, 0.004),
				"mid_tint": Vector3(1.06, 0.99, 0.89),
				"high_tint": Vector3(1.05, 0.97, 0.86),
				"contrast": 1.12,
				"saturation": 1.04
			}
		"GreybridgeStorm":
			return {
				"shadow_tint": Vector3(0.002, 0.018, 0.038),
				"mid_tint": Vector3(0.93, 0.98, 1.04),
				"high_tint": Vector3(0.95, 0.99, 1.03),
				"contrast": 1.14,
				"saturation": 0.92
			}
		"SteppeGoldenDusk":
			return {
				"shadow_tint": Vector3(0.022, 0.016, 0.026),
				"mid_tint": Vector3(1.08, 0.98, 0.86),
				"high_tint": Vector3(1.06, 0.96, 0.82),
				"contrast": 1.10,
				"saturation": 1.06
			}
		"SiegeEmber":
			return {
				"shadow_tint": Vector3(0.024, 0.010, 0.010),
				"mid_tint": Vector3(1.07, 0.94, 0.86),
				"high_tint": Vector3(1.09, 0.92, 0.80),
				"contrast": 1.16,
				"saturation": 1.05
			}
		_:
			# NorthernWinterFilm: cool slate shadows, crisp frost highlights, subtle skin warmth.
			return {
				"shadow_tint": Vector3(0.004, 0.016, 0.034),
				"mid_tint": Vector3(0.97, 0.99, 1.03),
				"high_tint": Vector3(1.01, 1.01, 1.02),
				"contrast": 1.10,
				"saturation": 0.96
			}

static func _filmic_shoulder(v: float) -> float:
	var c: float = maxf(0.0, v)
	return clampf((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0)

static func _eval_lut_rgb(r: float, g: float, b: float, cfg: Dictionary) -> Color:
	var shadow_t: Vector3 = cfg["shadow_tint"] as Vector3
	var mid_t: Vector3 = cfg["mid_tint"] as Vector3
	var high_t: Vector3 = cfg["high_tint"] as Vector3
	var contrast: float = float(cfg["contrast"])
	var sat: float = float(cfg["saturation"])

	var col := Vector3(r, g, b)
	# Filmic S-curve contrast around middle grey (0.45).
	col.x = clampf((col.x - 0.45) * contrast + 0.45, 0.0, 1.0)
	col.y = clampf((col.y - 0.45) * contrast + 0.45, 0.0, 1.0)
	col.z = clampf((col.z - 0.45) * contrast + 0.45, 0.0, 1.0)

	var luma: float = dot_luma(col)
	var sh_w: float = pow(clampf(1.0 - luma, 0.0, 1.0), 1.8)
	var hi_w: float = pow(clampf(luma, 0.0, 1.0), 1.5)
	var md_w: float = clampf(1.0 - absf(luma - 0.5) * 2.0, 0.0, 1.0)

	col += shadow_t * sh_w
	col = col * (Vector3.ONE.lerp(mid_t, md_w * 0.55))
	col = col * (Vector3.ONE.lerp(high_t, hi_w * 0.45))

	# Gentle saturation shaping preserving neutral northern stone/snow.
	var luma_after: float = dot_luma(col)
	col = Vector3(luma_after, luma_after, luma_after).lerp(col, sat)

	# Blend subtle filmic shoulder so darks stay legible and snow retains detail.
	col.x = lerpf(clampf(col.x, 0.0, 1.0), _filmic_shoulder(col.x * 1.12), 0.25)
	col.y = lerpf(clampf(col.y, 0.0, 1.0), _filmic_shoulder(col.y * 1.12), 0.25)
	col.z = lerpf(clampf(col.z, 0.0, 1.0), _filmic_shoulder(col.z * 1.12), 0.25)
	return Color(col.x, col.y, col.z, 1.0)

static func dot_luma(v: Vector3) -> float:
	return v.x * 0.2126 + v.y * 0.7152 + v.z * 0.0722

static func _build_lut_texture(preset_name: String) -> ImageTexture3D:
	var cfg: Dictionary = _preset_curve(preset_name)
	var slices: Array[Image] = []
	var inv: float = 1.0 / float(LUT_SIZE - 1)
	for bz: int in range(LUT_SIZE):
		var b_val: float = float(bz) * inv
		var data := PackedByteArray()
		data.resize(LUT_SIZE * LUT_SIZE * 4)
		var off: int = 0
		for gy: int in range(LUT_SIZE):
			var g_val: float = float(gy) * inv
			for rx: int in range(LUT_SIZE):
				var r_val: float = float(rx) * inv
				var c: Color = _eval_lut_rgb(r_val, g_val, b_val, cfg)
				data[off] = int(roundf(clampf(c.r, 0.0, 1.0) * 255.0))
				data[off + 1] = int(roundf(clampf(c.g, 0.0, 1.0) * 255.0))
				data[off + 2] = int(roundf(clampf(c.b, 0.0, 1.0) * 255.0))
				data[off + 3] = 255
				off += 4
		slices.append(Image.create_from_data(LUT_SIZE, LUT_SIZE, false, Image.FORMAT_RGBA8, data))
	var tex := ImageTexture3D.new()
	tex.create(Image.FORMAT_RGBA8, LUT_SIZE, LUT_SIZE, LUT_SIZE, false, slices)
	return tex

func get_lut_texture(preset_name: String) -> ImageTexture3D:
	var key: String = _normalize_preset_name(preset_name)
	if not _lut_cache.has(key):
		_lut_cache[key] = _build_lut_texture(key)
	return _lut_cache[key] as ImageTexture3D

func blend_to(preset_name: String, duration: float = 0.6) -> void:
	var target: String = _normalize_preset_name(preset_name)
	if target == _active_preset and _blend_factor >= 1.0:
		return
	_prev_preset = _active_preset
	_active_preset = target
	_blend_duration = maxf(0.0, duration)
	_blend_factor = 1.0 if _blend_duration <= 0.001 else 0.0
	get_lut_texture(_prev_preset)
	get_lut_texture(_active_preset)

func step_blend(delta: float) -> void:
	if _blend_factor >= 1.0:
		return
	var dt: float = maxf(0.0, delta)
	if _blend_duration <= 0.001:
		_blend_factor = 1.0
	else:
		_blend_factor = clampf(_blend_factor + dt / _blend_duration, 0.0, 1.0)

func get_active_preset_name() -> String:
	return _active_preset

func get_previous_preset_name() -> String:
	return _prev_preset

func get_blend_factor() -> float:
	return _blend_factor

func get_blended_lut_weights() -> Dictionary:
	var weights: Dictionary = {}
	if _blend_factor >= 0.999 or _prev_preset == _active_preset:
		weights[_active_preset] = 1.0
	else:
		weights[_prev_preset] = 1.0 - _blend_factor
		weights[_active_preset] = _blend_factor
	return weights

static func get_grade_modifier(grade_mode: int) -> Dictionary:
	match clampi(grade_mode, 0, 2):
		1:
			return {"lut_strength": 1.0, "contrast": 1.14, "saturation": 1.04, "vignette": 0.22, "grain": 0.022}
		2:
			return {"lut_strength": 0.0, "contrast": 1.0, "saturation": 1.0, "vignette": 0.0, "grain": 0.0}
		_:
			return {"lut_strength": 0.85, "contrast": 1.0, "saturation": 1.0, "vignette": 0.16, "grain": 0.018}

func get_estimated_vram_bytes() -> int:
	return _lut_cache.size() * LUT_SIZE * LUT_SIZE * LUT_SIZE * 4

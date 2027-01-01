class_name GameSettings
extends RefCounted
## GameSettings — Crash-safe ConfigFile persistence for graphics, audio, accessibility & controls (Rules #200, #221, #224).

const CFG_PATH: String = "user://settings.cfg"
const SETTINGS_VERSION: int = 2

static var vsync_enabled: bool = true
static var display_mode: int = 1 # 0=Windowed, 1=Borderless Fullscreen, 2=Exclusive Fullscreen
static var resolution_preset: int = 0 # 0=Native, 1=1920x1080, 2=1600x900, 3=1366x768
static var graphics_preset: int = 0 # 0=Auto (Adaptive), 1=Low, 2=Medium, 3=High, 4=Ultra
static var upscaler_mode: int = 1 # 0=FSR 2.2 Temporal, 1=FSR 1.0 Spatial, 2=Bilinear, 3=Native
static var adaptive_scaling_enabled: bool = true # Live Dynamic Resolution Scaling (DRS)
static var target_fps: int = 60 # 30, 60, 90, 120, 0=Uncapped
static var fog_quality: int = 0 # 0=Low, 1=Medium, 2=High
static var camera_sensitivity: float = 1.0
static var fps_cap: int = 120
static var resolution_scale: float = 0.67
static var shadow_quality: int = 1 # 0=Low (1024px), 1=Medium (2048px 3-split), 2=High (4096px)
static var water_reflections: int = 1 # 0=Sky-Only, 1=Planar Low 0.35x 2-frame, 2=Planar High 0.50x 60Hz
static var soft_shadow_mode: int = 1 # 0=Low, 1=Soft Medium 16-tap PCF, 2=PCSS High, 3=PCSS Ultra
static var ao_mode: int = 0 # 0=Contact AO Only, 1=Contact + Half-Res SSAO, 2=Contact + Full SSAO
static var volumetric_mode: int = 1 # 0=Off, 1=Light Shafts, 2=Shafts + FogVolume
static var motion_blur_mode: int = 1 # 0=Off, 1=Subtle, 2=Cinematic
static var color_grade_preset: int = 0 # 0=Northern Film, 1=High Contrast, 2=Neutral
static var master_vol: float = 0.85
static var music_vol: float = 0.65
static var sfx_vol: float = 0.85
static var voice_vol: float = 0.90
static var camera_shake_scale: float = 0.85
static var subtitles_enabled: bool = true
static var toggle_crouch: bool = true
static var show_telemetry: bool = false:
	set(v):
		if show_telemetry == v:
			return
		show_telemetry = v
		telemetry_enabled = v
static var telemetry_enabled: bool = false:
	set(v):
		if telemetry_enabled == v:
			return
		telemetry_enabled = v
		show_telemetry = v

static func _is_automated_cli() -> bool:
	if DisplayServer.get_name() == "headless":
		return true
	var uargs: PackedStringArray = OS.get_cmdline_user_args()
	if (
		uargs.has("--smoke-test")
		or uargs.has("--capture-qa")
		or uargs.has("--qa-isolation")
		or uargs.has("--benchmark-vulkan")
	):
		return true
	for a: String in OS.get_cmdline_args():
		if a.contains("gut_cmdln.gd"):
			return true
	return false

static func apply_preset(preset_idx: int) -> Dictionary:
	## Bidirectionally syncs graphics preset, upscaler, shadows, fog, VSync, and DRS scale.
	graphics_preset = clampi(preset_idx, 0, 4)
	var eff_tier: int = AdaptiveGraphics.detected_tier if graphics_preset == 0 else graphics_preset
	var prof: Dictionary = AdaptiveGraphics.get_profile_for_tier(eff_tier)
	upscaler_mode = clampi(int(prof.get("default_upscaler", 1)), 0, 3)
	shadow_quality = clampi(int(prof.get("shadow_tier", 1)), 0, 2)
	fog_quality = clampi(int(prof.get("fog_tier", 1)), 0, 2)
	water_reflections = clampi(int(prof.get("water_reflections", 1)), 0, 2)
	soft_shadow_mode = clampi(int(prof.get("soft_shadow_mode", 1)), 0, 3)
	ao_mode = clampi(int(prof.get("ao_mode", 0)), 0, 2)
	volumetric_mode = clampi(int(prof.get("volumetric_mode", 1)), 0, 2)
	motion_blur_mode = clampi(int(prof.get("motion_blur_mode", 1)), 0, 2)
	color_grade_preset = clampi(int(prof.get("color_grade_preset", 0)), 0, 2)
	resolution_scale = clampf(float(prof.get("base_scale", 0.72)), 0.50, 1.00)
	adaptive_scaling_enabled = (graphics_preset == 0) or (eff_tier <= AdaptiveGraphics.TIER_HIGH)
	vsync_enabled = true
	apply_settings()
	save_settings()
	return {
		"graphics_preset": graphics_preset,
		"effective_tier": eff_tier,
		"upscaler_mode": upscaler_mode,
		"shadow_quality": shadow_quality,
		"fog_quality": fog_quality,
		"water_reflections": water_reflections,
		"soft_shadow_mode": soft_shadow_mode,
		"ao_mode": ao_mode,
		"volumetric_mode": volumetric_mode,
		"motion_blur_mode": motion_blur_mode,
		"color_grade_preset": color_grade_preset,
		"vsync_enabled": vsync_enabled,
		"adaptive_scaling_enabled": adaptive_scaling_enabled,
		"resolution_scale": resolution_scale
	}

static func load_settings() -> void:
	# QA isolation: never allow local user://settings.cfg overrides to taint headless/automated QA runs
	if _is_automated_cli():
		apply_settings()
		return
	var cfg := ConfigFile.new()
	if cfg.load(CFG_PATH) == OK:
		var ver: int = int(cfg.get_value("meta", "version", 1))
		vsync_enabled = bool(cfg.get_value("video", "vsync", true))
		display_mode = clampi(int(cfg.get_value("video", "display_mode", 1)), 0, 2)
		resolution_preset = clampi(int(cfg.get_value("video", "resolution_preset", 0)), 0, 3)
		graphics_preset = clampi(int(cfg.get_value("video", "graphics_preset", 0)), 0, 4)
		upscaler_mode = clampi(int(cfg.get_value("video", "upscaler_mode", 0)), 0, 3)
		adaptive_scaling_enabled = bool(cfg.get_value("video", "adaptive_scaling", true))
		# One-time migration from legacy v1 settings that defaulted integrated/laptop GPUs to Ultra (4)
		if ver < SETTINGS_VERSION and graphics_preset == 4:
			var hw_tier: int = AdaptiveGraphics.classify_hardware_tier(
				RenderingServer.get_video_adapter_name(),
				RenderingServer.get_video_adapter_vendor(),
				OS.get_processor_count()
			)
			if hw_tier <= AdaptiveGraphics.TIER_MEDIUM:
				graphics_preset = 0 # Auto (Adaptive -> Medium + FSR 2.2 + live DRS)
				upscaler_mode = 0
				adaptive_scaling_enabled = true
				save_settings()
		target_fps = clampi(int(cfg.get_value("video", "target_fps", 60)), 0, 240)
		fog_quality = clampi(int(cfg.get_value("video", "fog_quality", 0)), 0, 2)
		camera_sensitivity = clampf(float(cfg.get_value("access", "camera_sensitivity", 1.0)), 0.5, 2.0)
		fps_cap = int(cfg.get_value("video", "fps_cap", 120))
		resolution_scale = clampf(float(cfg.get_value("video", "resolution_scale", 0.67)), 0.5, 1.0)
		shadow_quality = clampi(int(cfg.get_value("video", "shadow_quality", 1)), 0, 2)
		water_reflections = clampi(int(cfg.get_value("video", "water_reflections", 1)), 0, 2)
		soft_shadow_mode = clampi(int(cfg.get_value("video", "soft_shadow_mode", 1)), 0, 3)
		ao_mode = clampi(int(cfg.get_value("video", "ao_mode", 0)), 0, 2)
		volumetric_mode = clampi(int(cfg.get_value("video", "volumetric_mode", 1)), 0, 2)
		motion_blur_mode = clampi(int(cfg.get_value("video", "motion_blur_mode", 1)), 0, 2)
		color_grade_preset = clampi(int(cfg.get_value("video", "color_grade_preset", 0)), 0, 2)
		master_vol = clampf(float(cfg.get_value("audio", "master", 0.85)), 0.0, 1.0)
		music_vol = clampf(float(cfg.get_value("audio", "music", 0.65)), 0.0, 1.0)
		sfx_vol = clampf(float(cfg.get_value("audio", "sfx", 0.85)), 0.0, 1.0)
		voice_vol = clampf(float(cfg.get_value("audio", "voice", 0.90)), 0.0, 1.0)
		camera_shake_scale = clampf(float(cfg.get_value("access", "camera_shake", 0.85)), 0.0, 1.0)
		subtitles_enabled = bool(cfg.get_value("access", "subtitles", true))
		toggle_crouch = bool(cfg.get_value("access", "toggle_crouch", true))
		var saved_tel: bool = bool(cfg.get_value("access", "show_telemetry", cfg.get_value("access", "telemetry_enabled", false)))
		show_telemetry = saved_tel
		telemetry_enabled = saved_tel
	apply_settings()

static func save_settings() -> void:
	if _is_automated_cli():
		return
	var cfg := ConfigFile.new()
	cfg.set_value("meta", "version", SETTINGS_VERSION)
	cfg.set_value("video", "vsync", vsync_enabled)
	cfg.set_value("video", "display_mode", display_mode)
	cfg.set_value("video", "resolution_preset", resolution_preset)
	cfg.set_value("video", "graphics_preset", graphics_preset)
	cfg.set_value("video", "upscaler_mode", upscaler_mode)
	cfg.set_value("video", "adaptive_scaling", adaptive_scaling_enabled)
	cfg.set_value("video", "target_fps", target_fps)
	cfg.set_value("video", "fog_quality", fog_quality)
	cfg.set_value("access", "camera_sensitivity", camera_sensitivity)
	cfg.set_value("video", "fps_cap", fps_cap)
	cfg.set_value("video", "resolution_scale", resolution_scale)
	cfg.set_value("video", "shadow_quality", shadow_quality)
	cfg.set_value("video", "water_reflections", water_reflections)
	cfg.set_value("video", "soft_shadow_mode", soft_shadow_mode)
	cfg.set_value("video", "ao_mode", ao_mode)
	cfg.set_value("video", "volumetric_mode", volumetric_mode)
	cfg.set_value("video", "motion_blur_mode", motion_blur_mode)
	cfg.set_value("video", "color_grade_preset", color_grade_preset)
	cfg.set_value("audio", "master", master_vol)
	cfg.set_value("audio", "music", music_vol)
	cfg.set_value("audio", "sfx", sfx_vol)
	cfg.set_value("audio", "voice", voice_vol)
	cfg.set_value("access", "camera_shake", camera_shake_scale)
	cfg.set_value("access", "subtitles", subtitles_enabled)
	cfg.set_value("access", "toggle_crouch", toggle_crouch)
	cfg.set_value("access", "show_telemetry", show_telemetry)
	cfg.set_value("access", "telemetry_enabled", telemetry_enabled)
	cfg.save(CFG_PATH)

static func apply_settings() -> void:
	DisplayServer.window_set_vsync_mode(
		DisplayServer.VSYNC_ENABLED if vsync_enabled else DisplayServer.VSYNC_DISABLED
	)
	if not _is_automated_cli():
		match display_mode:
			0:
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
				var sizes: Array[Vector2i] = [Vector2i(1600, 900), Vector2i(1920, 1080), Vector2i(1600, 900), Vector2i(1366, 768)]
				DisplayServer.window_set_size(sizes[clampi(resolution_preset, 0, sizes.size() - 1)])
			1:
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
			2:
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN)
	# Respect user's fps_cap (120 default); target_fps guides AdaptiveGraphics DRS minimum floor without artificial 60 Hz stutter
	Engine.max_fps = fps_cap if fps_cap > 0 else 0
	_set_bus_linear("Master", master_vol)
	_set_bus_linear("Music", music_vol)
	_set_bus_linear("SFX", sfx_vol)
	_set_bus_linear("Voice", voice_vol)
	if AdaptiveGraphics.active_instance != null and is_instance_valid(AdaptiveGraphics.active_instance):
		AdaptiveGraphics.active_instance.apply_active_profile()

static func _set_bus_linear(bus_name: String, vol: float) -> void:
	var idx: int = AudioServer.get_bus_index(bus_name)
	if idx == -1:
		return
	AudioServer.set_bus_mute(idx, vol <= 0.001)
	if vol > 0.001:
		AudioServer.set_bus_volume_db(idx, linear_to_db(vol))

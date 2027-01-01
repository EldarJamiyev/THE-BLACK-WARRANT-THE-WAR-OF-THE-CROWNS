class_name AdaptiveGraphics
extends Node
## AdaptiveGraphics — Intelligent Hardware-Adaptive Scaling & Dynamic Resolution Governor (Godot 4.8 Forward+).
## Automatically classifies any PC's GPU + CPU into Low/Medium/High/Ultra tiers, configures AMD FSR 2.2 / FSR 1.0,
## shadows, SSAO/SSIL, volumetric fog, DoF, mesh LOD threshold, and particle budgets without compromising visual art
## direction (ACES Filmic + HDRI + PBR preserved across all tiers) or gameplay features.

const TIER_LOW: int = 1
const TIER_MEDIUM: int = 2
const TIER_HIGH: int = 3
const TIER_ULTRA: int = 4
const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")

const TIER_NAMES: Array[String] = ["Auto", "Low", "Medium", "High", "Ultra"]
const UPSCALER_NAMES: Array[String] = ["FSR 2.2", "FSR 1.0", "Bilinear", "Native"]

static var active_instance: AdaptiveGraphics = null
static var detected_gpu_name: String = "Unknown GPU"
static var detected_tier: int = TIER_MEDIUM
static var effective_tier: int = TIER_MEDIUM
static var current_scale: float = 1.0
static var active_upscaler_label: String = "Native"
static var ema_frame_ms: float = 16.6
static var emergency_relief_stage: int = 0 # 0=None, 1=SSIL off, 2=VolFog off, 3=SSAO off

var _world_3d: Node3D = null
var _battle_3d: Node3D = null
var _keep_3d: Node3D = null
var _over_budget_time: float = 0.0
var _under_budget_time: float = 0.0
var _emergency_time: float = 0.0
var _warmup_time: float = 2.0
var _automated_run: bool = false

## Pure deterministic GPU/CPU tier classifier (also unit-tested in GUT across low/mid/high/ultra adapters)
static func classify_hardware_tier(adapter_name: String, adapter_vendor: String, cpu_cores: int) -> int:
	var gpu: String = (adapter_name + " " + adapter_vendor).to_lower()
	var tier: int = TIER_MEDIUM

	# Software renderers, budget integrated GPUs, and legacy cards -> Low (smooth 60 FPS via FSR + light shadows)
	var low_tokens: PackedStringArray = PackedStringArray([
		"llvmpipe", "swiftshader", "microsoft basic",
		"intel(r) uhd", "intel uhd", "intel(r) hd", "intel hd", "hd graphics", "uhd graphics",
		"iris xe", "iris plus", "iris graphics",
		"vega 3", "vega 6", "vega 7", "vega 8", "vega 10", "vega 11",
		"gt 710", "gt 730", "gt 1030", "mx110", "mx130", "mx150", "mx230", "mx250", "mx330", "mx350", "mx450",
		"gtx 650", "gtx 660", "gtx 750", "gtx 950", "gtx 960", "rx 550", "rx 560", "r5 ", "r7 "
	])
	# Enthusiast GPUs -> Ultra
	var ultra_tokens: PackedStringArray = PackedStringArray([
		"rtx 3090", "rtx 4080", "rtx 4090", "rtx 5070", "rtx 5080", "rtx 5090",
		"rx 6900", "rx 6950", "rx 7900", "rx 9070"
	])
	# High-tier dedicated GPUs -> High
	var high_tokens: PackedStringArray = PackedStringArray([
		"rtx 2080", "rtx 3060 ti", "rtx 3070", "rtx 3080", "rtx 4060 ti", "rtx 4070", "rtx 5060",
		"rx 6700", "rx 6750", "rx 6800", "rx 7700", "rx 7800", "arc a750", "arc a770", "arc b580"
	])
	# Midrange dedicated & modern high-bandwidth iGPUs -> Medium
	var mid_tokens: PackedStringArray = PackedStringArray([
		"gtx 1050", "gtx 1060", "gtx 1070", "gtx 1080", "gtx 1650", "gtx 1660",
		"rtx 2050", "rtx 2060", "rtx 2070", "rtx 3050", "rtx 3060", "rtx 4050", "rtx 4060",
		"rx 570", "rx 580", "rx 590", "rx 5500", "rx 5600", "rx 5700", "rx 6500", "rx 6600", "rx 7600",
		"intel(r) arc", "intel arc", "arc(tm)", "radeon 680m", "radeon 780m", "radeon 880m", "radeon 890m",
		"apple m1", "apple m2", "apple m3", "apple m4"
	])

	var matched: bool = false
	for tok: String in ultra_tokens:
		if gpu.contains(tok):
			tier = TIER_ULTRA
			matched = true
			break
	if not matched:
		for tok: String in high_tokens:
			if gpu.contains(tok):
				tier = TIER_HIGH
				matched = true
				break
	if not matched:
		for tok: String in mid_tokens:
			if gpu.contains(tok):
				tier = TIER_MEDIUM
				matched = true
				break
	if not matched:
		for tok: String in low_tokens:
			if gpu.contains(tok):
				tier = TIER_LOW
				matched = true
				break
	if not matched and gpu.contains("amd radeon(tm) graphics"):
		tier = TIER_LOW

	# Step down 1 tier on constrained <= 4-thread CPUs so simulation + draw calls stay smooth
	if cpu_cores > 0 and cpu_cores <= 4 and tier > TIER_MEDIUM:
		tier -= 1

	return clampi(tier, TIER_LOW, TIER_ULTRA)

## Returns canonical profile dictionary for a concrete tier (1=Low .. 4=Ultra)
static func get_profile_for_tier(tier: int) -> Dictionary:
	var t: int = clampi(tier, TIER_LOW, TIER_ULTRA)
	match t:
		TIER_LOW:
			return {
				"tier": TIER_LOW,
				"base_scale": 0.67,
				"min_scale": 0.55,
				"max_scale": 0.85,
				"default_upscaler": 1, # FSR 1.0 (zero temporal overhead on low-end GPUs)
				"msaa": Viewport.MSAA_DISABLED,
				"fxaa": Viewport.SCREEN_SPACE_AA_FXAA,
				"mesh_lod": 2.2,
				"dir_shadow_size": 1024,
				"dir_shadow_splits": 2,
				"pos_shadow_size": 1024,
				"soft_shadow_q": RenderingServer.SHADOW_QUALITY_SOFT_LOW,
				"ssao": false,
				"ssao_q": RenderingServer.ENV_SSAO_QUALITY_VERY_LOW,
				"ssil": false,
				"ssil_q": RenderingServer.ENV_SSIL_QUALITY_VERY_LOW,
				"glow": false,
				"vol_fog": false,
				"vol_fog_scale": 0.0,
				"dof": false,
				"particle_ratio": 0.40,
				"shadow_tier": 0,
				"fog_tier": 0,
				"water_reflections": 0,
				"soft_shadow_mode": 0,
				"ao_mode": 0,
				"volumetric_mode": 0,
				"motion_blur_mode": 0,
				"color_grade_preset": 0,
				"sss_q": RenderingServer.SUB_SURFACE_SCATTERING_QUALITY_LOW
			}
		TIER_MEDIUM:
			return {
				"tier": TIER_MEDIUM,
				"base_scale": 0.58, # Crisp FSR 1.0 @ 1670x1044 -> 2880x1800 on Intel Arc 3K (>= 60 FPS across all 7 scenes!)
				"min_scale": 0.50,
				"max_scale": 0.85,
				"default_upscaler": 1, # FSR 1.0 + RCAS (crisp 60+ FPS on Intel Arc 3K)
				"msaa": Viewport.MSAA_DISABLED,
				"fxaa": Viewport.SCREEN_SPACE_AA_DISABLED,
				"mesh_lod": 2.2,
				"dir_shadow_size": 2048,
				"dir_shadow_splits": 2, # 2-split 2048px shadow atlas (33% fewer shadow-pass DCs vs 3-split)
				"pos_shadow_size": 1024,
				"soft_shadow_q": RenderingServer.SHADOW_QUALITY_SOFT_LOW,
				"ssao": false,
				"ssao_q": RenderingServer.ENV_SSAO_QUALITY_VERY_LOW,
				"ssil": false,
				"ssil_q": RenderingServer.ENV_SSIL_QUALITY_VERY_LOW,
				"glow": false,
				"vol_fog": false,
				"vol_fog_scale": 0.0,
				"dof": false,
				"particle_ratio": 0.55,
				"shadow_tier": 1,
				"fog_tier": 0,
				"water_reflections": 1,
				"soft_shadow_mode": 1,
				"ao_mode": 0,
				"volumetric_mode": 1,
				"motion_blur_mode": 1,
				"color_grade_preset": 0,
				"sss_q": RenderingServer.SUB_SURFACE_SCATTERING_QUALITY_LOW
			}
		TIER_HIGH:
			return {
				"tier": TIER_HIGH,
				"base_scale": 0.85,
				"min_scale": 0.65,
				"max_scale": 1.00,
				"default_upscaler": 0, # FSR 2.2 Temporal on dedicated High GPUs
				"msaa": Viewport.MSAA_DISABLED,
				"fxaa": Viewport.SCREEN_SPACE_AA_FXAA,
				"mesh_lod": 1.0,
				"dir_shadow_size": 2048,
				"dir_shadow_splits": 3,
				"pos_shadow_size": 1024,
				"soft_shadow_q": RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM,
				"ssao": true,
				"ssao_q": RenderingServer.ENV_SSAO_QUALITY_LOW,
				"ssil": false,
				"ssil_q": RenderingServer.ENV_SSIL_QUALITY_LOW,
				"glow": true,
				"vol_fog": false,
				"vol_fog_scale": 0.0,
				"dof": true,
				"particle_ratio": 1.0,
				"shadow_tier": 2,
				"fog_tier": 1,
				"water_reflections": 2,
				"soft_shadow_mode": 2,
				"ao_mode": 1,
				"volumetric_mode": 2,
				"motion_blur_mode": 1,
				"color_grade_preset": 0,
				"sss_q": RenderingServer.SUB_SURFACE_SCATTERING_QUALITY_MEDIUM
			}
		_:
			return {
				"tier": TIER_ULTRA,
				"base_scale": 1.00,
				"min_scale": 0.67,
				"max_scale": 1.00,
				"default_upscaler": 3, # Native 100% + 4x MSAA (DRS can still rescue down to 67% if enabled)
				"msaa": Viewport.MSAA_4X,
				"fxaa": Viewport.SCREEN_SPACE_AA_FXAA,
				"mesh_lod": 0.7,
				"dir_shadow_size": 4096,
				"dir_shadow_splits": 4,
				"pos_shadow_size": 4096,
				"soft_shadow_q": RenderingServer.SHADOW_QUALITY_SOFT_HIGH,
				"ssao": true,
				"ssao_q": RenderingServer.ENV_SSAO_QUALITY_HIGH,
				"ssil": true,
				"ssil_q": RenderingServer.ENV_SSIL_QUALITY_MEDIUM,
				"glow": true,
				"vol_fog": true,
				"vol_fog_scale": 1.25,
				"dof": true,
				"particle_ratio": 1.0,
				"shadow_tier": 2,
				"fog_tier": 2,
				"water_reflections": 2,
				"soft_shadow_mode": 3,
				"ao_mode": 2,
				"volumetric_mode": 2,
				"motion_blur_mode": 1,
				"color_grade_preset": 0,
				"sss_q": RenderingServer.SUB_SURFACE_SCATTERING_QUALITY_HIGH
			}

## Pure DRS step evaluator (unit-tested for hysteresis & bounds stability)
static func evaluate_drs_step(
	cur_scale: float,
	smoothed_ms: float,
	target_fps: int,
	min_scale: float,
	max_scale: float,
	over_s: float,
	under_s: float,
	dt: float
) -> Dictionary:
	var eff_fps: float = float(maxi(30, target_fps))
	var budget_ms: float = 1000.0 / eff_fps
	var next_scale: float = clampf(cur_scale, min_scale, max_scale)
	var next_over: float = over_s
	var next_under: float = under_s
	var changed: bool = false

	if smoothed_ms > budget_ms * 1.15:
		next_over += dt
		next_under = 0.0
		var severe: bool = smoothed_ms > budget_ms * 1.45
		var trigger_s: float = 0.9 if severe else 1.5
		if next_over >= trigger_s:
			next_over = 0.0
			var step_down: float = 0.10 if severe else 0.05
			var stepped: float = maxf(min_scale, snappedf(next_scale - step_down, 0.05))
			if not is_equal_approx(stepped, next_scale):
				next_scale = stepped
				changed = true
	elif smoothed_ms < budget_ms * 0.82:
		next_under += dt
		next_over = 0.0
		if next_under >= 3.5:
			next_under = 0.0
			var stepped_up: float = minf(max_scale, snappedf(next_scale + 0.05, 0.05))
			if not is_equal_approx(stepped_up, next_scale):
				next_scale = stepped_up
				changed = true
	else:
		next_over = maxf(0.0, next_over - dt * 0.5)
		next_under = maxf(0.0, next_under - dt * 0.5)

	return {
		"scale": next_scale,
		"over_s": next_over,
		"under_s": next_under,
		"changed": changed
	}

func bind_scenes(world_node: Node3D, battle_node: Node3D, keep_node: Node3D) -> void:
	_world_3d = world_node
	_battle_3d = battle_node
	_keep_3d = keep_node

func _ready() -> void:
	active_instance = self
	_automated_run = GameSettings._is_automated_cli()
	var adapter: String = RenderingServer.get_video_adapter_name()
	var vendor: String = RenderingServer.get_video_adapter_vendor()
	detected_gpu_name = adapter if not adapter.is_empty() else "Generic Vulkan GPU"
	detected_tier = classify_hardware_tier(adapter, vendor, OS.get_processor_count())
	var ev_node: Node = get_tree().root.get_node_or_null("Events") if get_tree() != null else null
	if ev_node != null and ev_node.has_signal("settings_changed"):
		ev_node.connect("settings_changed", apply_active_profile)
	call_deferred("apply_active_profile")

func _exit_tree() -> void:
	if active_instance == self:
		active_instance = null

func apply_active_profile() -> void:
	emergency_relief_stage = 0
	_over_budget_time = 0.0
	_under_budget_time = 0.0
	_emergency_time = 0.0

	var preset: int = clampi(GameSettings.graphics_preset, 0, 4)
	effective_tier = detected_tier if preset == 0 else preset
	var prof: Dictionary = get_profile_for_tier(effective_tier).duplicate(true)
	var vp_sz: Vector2i = get_viewport().size if get_viewport() != null else Vector2i(1920, 1080)

	# Keep GameSettings dropdown state synced with the resolved Auto tier on boot (prevents stale High 4096px shadows)
	if preset == 0:
		GameSettings.shadow_quality = clampi(int(prof.get("shadow_tier", 1)), 0, 2)
		GameSettings.fog_quality = clampi(int(prof.get("fog_tier", 0)), 0, 2)
		GameSettings.upscaler_mode = clampi(int(prof.get("default_upscaler", 1)), 0, 3)
		GameSettings.water_reflections = clampi(int(prof.get("water_reflections", 1)), 0, 2)
		GameSettings.soft_shadow_mode = clampi(int(prof.get("soft_shadow_mode", 1)), 0, 3)
		GameSettings.ao_mode = clampi(int(prof.get("ao_mode", 0)), 0, 2)
		GameSettings.volumetric_mode = clampi(int(prof.get("volumetric_mode", 1)), 0, 2)
		GameSettings.motion_blur_mode = clampi(int(prof.get("motion_blur_mode", 1)), 0, 2)
		GameSettings.color_grade_preset = clampi(int(prof.get("color_grade_preset", 0)), 0, 2)

	# Protect HiDPI integrated GPUs (e.g. 2880x1800 Intel Arc) from bandwidth-crushing 4x MSAA / raymarched SSIL / VolFog / Glow / DoF
	if not _automated_run and detected_tier <= TIER_MEDIUM and vp_sz.x >= 2560 and effective_tier >= TIER_HIGH:
		prof["msaa"] = Viewport.MSAA_DISABLED
		prof["default_upscaler"] = 1 # Crisp FSR 1.0 + RCAS
		prof["dir_shadow_size"] = 2048
		prof["dir_shadow_splits"] = 3
		prof["pos_shadow_size"] = 1024
		prof["soft_shadow_q"] = RenderingServer.SHADOW_QUALITY_SOFT_LOW
		prof["ssao"] = false
		prof["ssil"] = false
		prof["glow"] = false
		prof["dof"] = false
		prof["vol_fog"] = false
		prof["vol_fog_scale"] = 0.0
		prof["shadow_tier"] = 1

	# Always use balanced FSR scale (0.67 on Intel Arc 2880x1800); keep native 1.0 only during headless/smoke-test
	if DisplayServer.get_name() == "headless":
		current_scale = clampf(float(prof["base_scale"]), float(prof["min_scale"]), float(prof["max_scale"]))
	else:
		current_scale = clampf(float(prof["base_scale"]), float(prof["min_scale"]), float(prof["max_scale"]))
		# HiDPI-aware pixel budget: on 2.8K-4K screens (>=2560px), keep balanced FSR render scale at 0.67 for 60+ FPS
		if vp_sz.x >= 2560 and (effective_tier <= TIER_MEDIUM or detected_tier <= TIER_MEDIUM) and GameSettings.adaptive_scaling_enabled:
			current_scale = minf(current_scale, 0.67)
		if GameSettings.upscaler_mode == 3 and not GameSettings.adaptive_scaling_enabled:
			current_scale = clampf(GameSettings.resolution_scale, 0.5, 1.0)
	GameSettings.resolution_scale = current_scale

	_apply_viewport_and_server(prof)
	_apply_to_scenes(prof)

func _resolve_upscaler_mode(prof: Dictionary) -> int:
	# On Low/Medium tiers or HiDPI iGPUs, route default upscaler (0) to crisp FSR 1.0 + RCAS to avoid
	# heavy 12-pass 5MP FSR 2.2 temporal compute overhead while preserving razor-sharp output!
	var vp_sz: Vector2i = get_viewport().size if get_viewport() != null else Vector2i(1920, 1080)
	if GameSettings.upscaler_mode == 0:
		if GameSettings.graphics_preset == 0 or effective_tier <= TIER_LOW or (vp_sz.x >= 2560 and (effective_tier <= TIER_MEDIUM or detected_tier <= TIER_MEDIUM)):
			return int(prof["default_upscaler"])
	return clampi(GameSettings.upscaler_mode, 0, 3)

func _apply_viewport_and_server(prof: Dictionary) -> void:
	var vp: Viewport = get_viewport()
	if vp == null:
		return
	var up_mode: int = _resolve_upscaler_mode(prof)
	var use_scale: float = current_scale
	if up_mode == 3 and not GameSettings.adaptive_scaling_enabled:
		use_scale = 1.0

	# Safe FSR 2.2 capability probe: fall back cleanly to FSR 1.0 if no Vulkan RenderingDevice is active
	var fsr2_supported: bool = RenderingServer.get_rendering_device() != null
	if up_mode == 0 and not fsr2_supported:
		up_mode = 1

	match up_mode:
		0:
			vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR2
			vp.fsr_sharpness = 0.25
			active_upscaler_label = "FSR 2.2"
		1:
			vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR
			vp.fsr_sharpness = 0.25
			active_upscaler_label = "FSR 1.0"
		2:
			vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
			active_upscaler_label = "Bilinear"
		_:
			vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_BILINEAR
			active_upscaler_label = "Native"

	vp.scaling_3d_scale = clampf(use_scale, 0.50, 1.00)

	# FSR 2.2 supplies its own temporal AA; disable MSAA while FSR 2.2 is active to avoid Vulkan warnings & wasted bandwidth
	if up_mode == 0:
		vp.msaa_3d = Viewport.MSAA_DISABLED
		vp.screen_space_aa = Viewport.SCREEN_SPACE_AA_DISABLED
	else:
		vp.msaa_3d = int(prof["msaa"]) as Viewport.MSAA
		vp.screen_space_aa = int(prof["fxaa"]) as Viewport.ScreenSpaceAA

	vp.mesh_lod_threshold = float(prof["mesh_lod"])
	vp.positional_shadow_atlas_size = int(prof["pos_shadow_size"])

	# Avoid headless RenderingServer shadow/SSAO calls when running without a 3D renderer
	if DisplayServer.get_name() == "headless":
		return

	var dir_sz: int = int(prof["dir_shadow_size"])
	var soft_q: RenderingServer.ShadowQuality = int(prof["soft_shadow_q"]) as RenderingServer.ShadowQuality
	if GameSettings.graphics_preset != 0:
		var sm_lut: Array[RenderingServer.ShadowQuality] = [
			RenderingServer.SHADOW_QUALITY_SOFT_LOW,
			RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM,
			RenderingServer.SHADOW_QUALITY_SOFT_HIGH,
			RenderingServer.SHADOW_QUALITY_SOFT_ULTRA
		]
		soft_q = sm_lut[clampi(GameSettings.soft_shadow_mode, 0, 3)]
	RenderingServer.directional_shadow_atlas_set_size(dir_sz, true)
	RenderingServer.directional_soft_shadow_filter_set_quality(soft_q)
	RenderingServer.positional_soft_shadow_filter_set_quality(soft_q)

	var ao_tier: int = int(prof.get("ao_mode", 0)) if GameSettings.graphics_preset == 0 else GameSettings.ao_mode
	var ssao_half: bool = ao_tier < 2
	var ssao_q: RenderingServer.EnvironmentSSAOQuality = int(prof["ssao_q"]) as RenderingServer.EnvironmentSSAOQuality
	var ssil_q: RenderingServer.EnvironmentSSILQuality = int(prof["ssil_q"]) as RenderingServer.EnvironmentSSILQuality
	RenderingServer.environment_set_ssao_quality(ssao_q, ssao_half, 0.5, 2, 50.0, 260.0)
	RenderingServer.environment_set_ssil_quality(ssil_q, effective_tier <= TIER_HIGH, 0.5, 4, 50.0, 260.0)
	RenderingServer.environment_set_volumetric_fog_filter_active(effective_tier >= TIER_HIGH)
	var sss_q: RenderingServer.SubSurfaceScatteringQuality = int(prof.get("sss_q", RenderingServer.SUB_SURFACE_SCATTERING_QUALITY_LOW)) as RenderingServer.SubSurfaceScatteringQuality
	RenderingServer.sub_surface_scattering_set_quality(sss_q)

func _apply_to_scenes(prof: Dictionary) -> void:
	var eff_prof: Dictionary = prof.duplicate()
	if emergency_relief_stage >= 1:
		eff_prof["ssil"] = false
	if emergency_relief_stage >= 2:
		eff_prof["vol_fog"] = false
	if emergency_relief_stage >= 3:
		eff_prof["ssao"] = false

	# Respect explicit user fog override when using non-Auto presets
	if GameSettings.graphics_preset != 0:
		if GameSettings.fog_quality == 0:
			eff_prof["vol_fog"] = false
			eff_prof["vol_fog_scale"] = 0.0
		elif GameSettings.fog_quality == 2:
			eff_prof["vol_fog"] = true
			eff_prof["vol_fog_scale"] = maxf(1.0, float(eff_prof["vol_fog_scale"]))

	if is_instance_valid(_world_3d) and _world_3d.has_method("apply_graphics_profile"):
		_world_3d.call("apply_graphics_profile", eff_prof)
	if is_instance_valid(_battle_3d) and _battle_3d.has_method("apply_graphics_profile"):
		_battle_3d.call("apply_graphics_profile", eff_prof)
	if is_instance_valid(_keep_3d) and _keep_3d.has_method("apply_graphics_profile"):
		_keep_3d.call("apply_graphics_profile", eff_prof)
	if get_tree() != null:
		for grp: String in ["cinematic_post_fx", "volumetric_beam_director"]:
			for node: Node in get_tree().get_nodes_in_group(grp):
				if is_instance_valid(node) and node.has_method("apply_from_settings"):
					node.call("apply_from_settings")

func _physics_process(delta: float) -> void:
	var vp: Viewport = get_viewport()
	var _keep_obs: Camera3D = vp.get_camera_3d() if vp != null else null
	if _keep_obs != null and is_instance_valid(_keep_obs):
		_SkeletonLOD.update_all_rigs_for_observer(_keep_obs.global_position, delta)


func _process(delta: float) -> void:
	if _automated_run or DisplayServer.get_name() == "headless":
		return
	var dt_ms: float = clampf(delta * 1000.0, 1.0, 200.0)
	ema_frame_ms = lerpf(ema_frame_ms, dt_ms, 0.08)

	if _warmup_time > 0.0:
		_warmup_time -= delta
		return
	if not GameSettings.adaptive_scaling_enabled:
		return

	var prof: Dictionary = get_profile_for_tier(effective_tier)
	var min_sc: float = float(prof["min_scale"])
	var max_sc: float = float(prof["max_scale"])
	var target_fps: int = GameSettings.target_fps if GameSettings.target_fps > 0 else 60
	var drs: Dictionary = evaluate_drs_step(
		current_scale, ema_frame_ms, target_fps, min_sc, max_sc,
		_over_budget_time, _under_budget_time, delta
	)
	_over_budget_time = float(drs["over_s"])
	_under_budget_time = float(drs["under_s"])

	if bool(drs["changed"]):
		_apply_drs_scale(float(drs["scale"]))

	# Stage-2 Emergency Post-Process Relief if already at minimum resolution scale and still heavily over budget
	var budget_ms: float = 1000.0 / float(maxi(30, target_fps))
	if current_scale <= min_sc + 0.005 and ema_frame_ms > budget_ms * 1.25:
		_emergency_time += delta
		if _emergency_time >= 2.2 and emergency_relief_stage < 3:
			_emergency_time = 0.0
			emergency_relief_stage += 1
			_apply_to_scenes(prof)
	elif emergency_relief_stage > 0 and current_scale >= max_sc - 0.05 and ema_frame_ms < budget_ms * 0.78:
		_emergency_time += delta
		if _emergency_time >= 5.0:
			_emergency_time = 0.0
			emergency_relief_stage -= 1
			_apply_to_scenes(prof)
	else:
		_emergency_time = maxf(0.0, _emergency_time - delta * 0.5)

func _apply_drs_scale(new_scale: float) -> void:
	current_scale = clampf(new_scale, 0.50, 1.00)
	var vp: Viewport = get_viewport()
	if vp != null:
		if current_scale < 0.99 and vp.scaling_3d_mode == Viewport.SCALING_3D_MODE_BILINEAR and GameSettings.upscaler_mode == 3:
			vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR2
			vp.fsr_sharpness = 0.25
			vp.msaa_3d = Viewport.MSAA_DISABLED
			active_upscaler_label = "FSR 2.2"
		vp.scaling_3d_scale = current_scale

func verify_drs_response_for_sim_ms(sim_ema_ms: float, total_sec: float = 2.0) -> float:
	## Deterministic smoke-test hook proving live DRS actively lowers viewport.scaling_3d_scale < 1.0 when over budget.
	var prev_scale: float = current_scale
	var prev_ema: float = ema_frame_ms
	var prev_over: float = _over_budget_time
	var prev_under: float = _under_budget_time
	var prof: Dictionary = get_profile_for_tier(effective_tier)
	var min_sc: float = float(prof["min_scale"])
	var max_sc: float = float(prof["max_scale"])
	var target_fps: int = GameSettings.target_fps if GameSettings.target_fps > 0 else 60
	var sim_scale: float = 1.0
	var sim_over: float = 0.0
	var sim_under: float = 0.0
	var steps: int = maxi(1, int(roundf(total_sec / 0.1)))
	for _i: int in range(steps):
		var drs: Dictionary = evaluate_drs_step(sim_scale, sim_ema_ms, target_fps, min_sc, max_sc, sim_over, sim_under, 0.1)
		sim_scale = float(drs["scale"])
		sim_over = float(drs["over_s"])
		sim_under = float(drs["under_s"])
		if bool(drs["changed"]):
			_apply_drs_scale(sim_scale)
	var observed_vp_scale: float = get_viewport().scaling_3d_scale if get_viewport() != null else sim_scale
	# Restore pre-test state cleanly so QA captures stay crisp
	_over_budget_time = prev_over
	_under_budget_time = prev_under
	ema_frame_ms = prev_ema
	_apply_drs_scale(prev_scale)
	return observed_vp_scale

static func get_summary_badge() -> String:
	var t_idx: int = clampi(effective_tier, TIER_LOW, TIER_ULTRA)
	var t_name: String = TIER_NAMES[t_idx]
	var mode_tag: String = "Auto->%s" % t_name if GameSettings.graphics_preset == 0 else t_name
	var pct: int = int(roundf(current_scale * 100.0))
	var relief: String = "" if emergency_relief_stage == 0 else " · Relief L%d" % emergency_relief_stage
	return "%s · %s %d%%%s" % [mode_tag, active_upscaler_label, pct, relief]

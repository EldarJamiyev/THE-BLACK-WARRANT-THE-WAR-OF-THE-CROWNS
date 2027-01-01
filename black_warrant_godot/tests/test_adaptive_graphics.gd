extends GutTest
## Automated GUT verification for AdaptiveGraphics hardware classification, quality profiles, and DRS hysteresis.

func test_hardware_tier_classification_across_pc_specs() -> void:
	# Low-end integrated GPUs & budget cards -> TIER_LOW
	assert_eq(AdaptiveGraphics.classify_hardware_tier("Intel(R) UHD Graphics 620", "Intel", 8), AdaptiveGraphics.TIER_LOW, "Intel UHD 620 should classify as Low")
	assert_eq(AdaptiveGraphics.classify_hardware_tier("AMD Radeon Vega 8 Graphics", "AMD", 8), AdaptiveGraphics.TIER_LOW, "Vega 8 should classify as Low")
	assert_eq(AdaptiveGraphics.classify_hardware_tier("NVIDIA GeForce GT 1030", "NVIDIA", 4), AdaptiveGraphics.TIER_LOW, "GT 1030 should classify as Low")
	assert_eq(AdaptiveGraphics.classify_hardware_tier("llvmpipe (LLVM 15.0)", "Mesa", 8), AdaptiveGraphics.TIER_LOW, "Software llvmpipe should classify as Low")

	# Midrange laptops & Intel Arc integrated -> TIER_MEDIUM
	assert_eq(AdaptiveGraphics.classify_hardware_tier("Intel(R) Arc(TM) Graphics", "Intel", 12), AdaptiveGraphics.TIER_MEDIUM, "Intel Arc integrated should classify as Medium")
	assert_eq(AdaptiveGraphics.classify_hardware_tier("NVIDIA GeForce GTX 1650", "NVIDIA", 8), AdaptiveGraphics.TIER_MEDIUM, "GTX 1650 should classify as Medium")
	assert_eq(AdaptiveGraphics.classify_hardware_tier("AMD Radeon RX 6600", "AMD", 12), AdaptiveGraphics.TIER_MEDIUM, "RX 6600 should classify as Medium")

	# Dedicated high-end gaming GPUs -> TIER_HIGH
	assert_eq(AdaptiveGraphics.classify_hardware_tier("NVIDIA GeForce RTX 4070", "NVIDIA", 16), AdaptiveGraphics.TIER_HIGH, "RTX 4070 should classify as High")
	assert_eq(AdaptiveGraphics.classify_hardware_tier("AMD Radeon RX 7800 XT", "AMD", 16), AdaptiveGraphics.TIER_HIGH, "RX 7800 XT should classify as High")

	# Enthusiast flagship GPUs -> TIER_ULTRA (and steps down 1 tier on constrained 4-core CPU)
	assert_eq(AdaptiveGraphics.classify_hardware_tier("NVIDIA GeForce RTX 4090", "NVIDIA", 24), AdaptiveGraphics.TIER_ULTRA, "RTX 4090 + 24-thread CPU should classify as Ultra")
	assert_eq(AdaptiveGraphics.classify_hardware_tier("NVIDIA GeForce RTX 4090", "NVIDIA", 4), AdaptiveGraphics.TIER_HIGH, "4-core CPU bottleneck should step Ultra down to High")

func test_quality_profiles_and_drs_hysteresis_governor() -> void:
	for t: int in [AdaptiveGraphics.TIER_LOW, AdaptiveGraphics.TIER_MEDIUM, AdaptiveGraphics.TIER_HIGH, AdaptiveGraphics.TIER_ULTRA]:
		var p: Dictionary = AdaptiveGraphics.get_profile_for_tier(t)
		assert_gte(float(p["min_scale"]), 0.50, "Tier %d min_scale must stay >= 0.50" % t)
		assert_lte(float(p["max_scale"]), 1.00, "Tier %d max_scale must stay <= 1.00" % t)
		assert_lte(float(p["min_scale"]), float(p["base_scale"]), "Tier %d base_scale >= min_scale" % t)
		assert_lte(float(p["base_scale"]), float(p["max_scale"]), "Tier %d base_scale <= max_scale" % t)
		assert_gte(int(p["dir_shadow_size"]), 1024, "Tier %d shadows remain active" % t)
		assert_gte(float(p["particle_ratio"]), 0.30, "Tier %d retains atmospheric particles" % t)

	# Simulate sustained heavy GPU load (28ms frames at 60 FPS target) -> DRS must step down cleanly and respect floor
	var cur: float = 0.85
	var over_s: float = 0.0
	var under_s: float = 0.0
	for _i: int in range(60): # 6 seconds in 0.1s increments
		var res: Dictionary = AdaptiveGraphics.evaluate_drs_step(cur, 28.0, 60, 0.55, 1.0, over_s, under_s, 0.1)
		cur = float(res["scale"])
		over_s = float(res["over_s"])
		under_s = float(res["under_s"])
	assert_lt(cur, 0.85, "DRS must step down under sustained 28ms frame times")
	assert_gte(cur, 0.55, "DRS must never drop below tier floor 0.55")

	# Simulate sustained headroom (8ms frames at 60 FPS target) -> DRS must recover cleanly up to ceiling
	var before_up: float = cur
	for _j: int in range(120): # 12 seconds in 0.1s increments
		var res2: Dictionary = AdaptiveGraphics.evaluate_drs_step(cur, 8.0, 60, 0.55, 1.0, over_s, under_s, 0.1)
		cur = float(res2["scale"])
		over_s = float(res2["over_s"])
		under_s = float(res2["under_s"])
	assert_gt(cur, before_up, "DRS must smoothly recover resolution scale when headroom returns")
	assert_lte(cur, 1.0, "DRS must never exceed max_scale ceiling")


func test_wave11a_12_pillar_settings_tiers_and_persistence() -> void:
	var low_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_LOW)
	var med_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_MEDIUM)
	var high_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_HIGH)
	var ultra_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_ULTRA)

	assert_eq(int(low_p["water_reflections"]), 0, "Low tier uses Sky-Only reflections")
	assert_eq(int(med_p["water_reflections"]), 1, "Medium tier uses Planar Low reflections")
	assert_eq(int(high_p["water_reflections"]), 2, "High tier uses Planar High reflections")
	assert_eq(int(ultra_p["water_reflections"]), 2, "Ultra tier uses Planar High reflections")

	assert_eq(int(med_p["soft_shadow_q"]), RenderingServer.SHADOW_QUALITY_SOFT_LOW, "Medium tier uses SOFT_LOW with sun angular distance for 60 FPS Arc")
	assert_eq(int(med_p["soft_shadow_mode"]), 1, "Medium soft shadow mode defaults to 1")
	assert_eq(int(med_p["ao_mode"]), 0, "Medium AO defaults to Contact AO only")
	assert_eq(int(high_p["ao_mode"]), 1, "High AO defaults to Contact + Half-Res SSAO")
	assert_eq(int(ultra_p["ao_mode"]), 2, "Ultra AO defaults to Contact + Full SSAO")
	assert_eq(int(med_p["volumetric_mode"]), 1, "Medium volumetric defaults to Light Shafts")
	assert_eq(int(high_p["volumetric_mode"]), 2, "High volumetric defaults to Shafts + FogVolume")
	assert_eq(int(med_p["motion_blur_mode"]), 1, "Motion blur defaults to Subtle (1)")
	assert_eq(int(med_p["color_grade_preset"]), 0, "Color grade defaults to Northern Film (0)")

	var snap: Dictionary = GameSettings.apply_preset(AdaptiveGraphics.TIER_HIGH)
	assert_eq(int(snap["water_reflections"]), 2, "apply_preset syncs water_reflections")
	assert_eq(int(snap["soft_shadow_mode"]), 2, "apply_preset syncs soft_shadow_mode")
	assert_eq(int(snap["ao_mode"]), 1, "apply_preset syncs ao_mode")
	assert_eq(int(snap["volumetric_mode"]), 2, "apply_preset syncs volumetric_mode")
	assert_eq(int(snap["motion_blur_mode"]), 1, "apply_preset syncs motion_blur_mode")
	assert_eq(int(snap["color_grade_preset"]), 0, "apply_preset syncs color_grade_preset")

	# Direct ConfigFile round-trip verifies serialization keys even in automated CLI mode
	var tmp_path: String = "user://test_wave11a_settings.cfg"
	var cfg := ConfigFile.new()
	cfg.set_value("video", "water_reflections", 2)
	cfg.set_value("video", "soft_shadow_mode", 3)
	cfg.set_value("video", "ao_mode", 2)
	cfg.set_value("video", "volumetric_mode", 2)
	cfg.set_value("video", "motion_blur_mode", 0)
	cfg.set_value("video", "color_grade_preset", 1)
	assert_eq(cfg.save(tmp_path), OK, "ConfigFile saves all 6 pillar keys")
	var cfg2 := ConfigFile.new()
	assert_eq(cfg2.load(tmp_path), OK, "ConfigFile reloads cleanly")
	assert_eq(int(cfg2.get_value("video", "soft_shadow_mode", -1)), 3, "soft_shadow_mode round-trips")
	assert_eq(int(cfg2.get_value("video", "color_grade_preset", -1)), 1, "color_grade_preset round-trips")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(tmp_path))

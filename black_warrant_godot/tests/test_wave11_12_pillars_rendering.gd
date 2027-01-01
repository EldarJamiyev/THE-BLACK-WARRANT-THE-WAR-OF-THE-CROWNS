extends GutTest
## Automated GUT suite for Wave 11 12-Pillar Rendering, 6 Settings controls, and retired asset cleanup.


func test_settings_screen_exposes_all_six_wave11_controls_and_syncs() -> void:
	var prev_preset: int = GameSettings.graphics_preset
	var scr := SettingsScreen.new()
	add_child(scr)
	await get_tree().process_frame

	# Verify Low tier syncs all 6 Wave 11 controls bidirectionally
	scr.apply_preset(AdaptiveGraphics.TIER_LOW)
	var low_st: Dictionary = scr.get_dropdown_states()
	assert_eq(int(low_st.get("water_reflections", -1)), 0, "Low preset syncs Water Reflections to Sky-Only (0)")
	assert_eq(int(low_st.get("soft_shadows", -1)), 0, "Low preset syncs Soft Shadows to Low PCF (0)")
	assert_eq(int(low_st.get("ambient_occlusion", -1)), 0, "Low preset syncs AO to Contact Only (0)")
	assert_eq(int(low_st.get("volumetric_light", -1)), 0, "Low preset syncs Volumetric Light to Off (0)")
	assert_eq(int(low_st.get("motion_blur", -1)), 0, "Low preset syncs Motion Blur to Off (0)")
	assert_eq(int(low_st.get("color_grade", -1)), 0, "Low preset syncs Color Grade to Northern Film (0)")

	# Verify Medium (Auto Arc target) keeps Contact AO only, Planar Low water, Light Shafts & Subtle blur
	scr.apply_preset(AdaptiveGraphics.TIER_MEDIUM)
	var med_st: Dictionary = scr.get_dropdown_states()
	assert_eq(int(med_st.get("water_reflections", -1)), 1, "Medium preset enables Planar Low water (1)")
	assert_eq(int(med_st.get("soft_shadows", -1)), 1, "Medium preset sets Soft Shadows to Soft Medium (1)")
	assert_eq(int(med_st.get("ambient_occlusion", -1)), 0, "Medium preset keeps SSAO off (Contact AO only)")
	assert_eq(int(med_st.get("volumetric_light", -1)), 1, "Medium preset enables Light Shafts (1)")
	assert_eq(int(med_st.get("motion_blur", -1)), 1, "Medium preset enables Subtle Motion Blur (1)")

	# Verify Ultra syncs full SSAO, Planar High water, Shafts + FogVolume, and PCSS Ultra
	scr.apply_preset(AdaptiveGraphics.TIER_ULTRA)
	var ult_st: Dictionary = scr.get_dropdown_states()
	assert_eq(int(ult_st.get("water_reflections", -1)), 2, "Ultra preset enables Planar High water (2)")
	assert_eq(int(ult_st.get("soft_shadows", -1)), 3, "Ultra preset enables PCSS Ultra (3)")
	assert_eq(int(ult_st.get("ambient_occlusion", -1)), 2, "Ultra preset enables Contact + Full SSAO (2)")
	assert_eq(int(ult_st.get("volumetric_light", -1)), 2, "Ultra preset enables Shafts + FogVolume (2)")

	# External mutation -> sync_controls_from_settings reflects immediately
	GameSettings.color_grade_preset = 2
	GameSettings.motion_blur_mode = 2
	GameSettings.water_reflections = 0
	scr.sync_controls_from_settings(false)
	var ext_st: Dictionary = scr.get_dropdown_states()
	assert_eq(int(ext_st.get("color_grade", -1)), 2, "External color grade change syncs to dropdown")
	assert_eq(int(ext_st.get("motion_blur", -1)), 2, "External motion blur change syncs to dropdown")
	assert_eq(int(ext_st.get("water_reflections", -1)), 0, "External water reflections change syncs to dropdown")

	# Direct dropdown selection mutates GameSettings
	var opt_cg: OptionButton = scr.get("_opt_color_grade") as OptionButton
	assert_not_null(opt_cg, "Color Grade OptionButton must be created")
	opt_cg.item_selected.emit(1)
	assert_eq(GameSettings.color_grade_preset, 1, "Color Grade dropdown writes GameSettings")

	# Restore clean baseline and tear down
	scr.apply_preset(prev_preset)
	remove_child(scr)
	scr.free()
	await get_tree().process_frame


func test_adaptive_graphics_tier_budget_and_retired_cleanup() -> void:
	var med_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_MEDIUM)
	var high_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_HIGH)
	var ultra_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_ULTRA)
	assert_false(bool(med_p["ssao"]), "TIER_MEDIUM disables screen-space SSAO (analytic contact AO stays on)")
	assert_eq(int(med_p["soft_shadow_q"]), RenderingServer.SHADOW_QUALITY_SOFT_LOW, "TIER_MEDIUM uses SOFT_LOW")
	assert_eq(int(high_p["soft_shadow_q"]), RenderingServer.SHADOW_QUALITY_SOFT_MEDIUM, "TIER_HIGH uses SOFT_MEDIUM")
	assert_eq(int(ultra_p["soft_shadow_q"]), RenderingServer.SHADOW_QUALITY_SOFT_HIGH, "TIER_ULTRA uses SOFT_HIGH")
	assert_true(bool(high_p["ssao"]), "TIER_HIGH enables half-res SSAO")
	assert_true(bool(ultra_p["ssao"]), "TIER_ULTRA enables full-res SSAO")

	# All 4 CC0 HDRI skies remain present
	for hdr_path: String in [
		"res://assets/hdri/nordic_dawn.hdr",
		"res://assets/hdri/nordic_overcast_winter.hdr",
		"res://assets/hdri/northern_dusk_amber.hdr",
		"res://assets/hdri/clear_highland_noon.hdr"
	]:
		assert_true(ResourceLoader.exists(hdr_path), "HDRI sky must exist: " + hdr_path)

	# Retired files must stay deleted
	assert_false(FileAccess.file_exists("res://src/resources/troop_tree_data.gd"), "Retired troop_tree_data.gd must stay deleted")
	assert_false(FileAccess.file_exists("res://addons/ziva_agent/ziva_agent.gdextension"), "Retired ziva_agent must stay deleted")


func test_wave11_rendering_modules_and_zero_orphans() -> void:
	# Pillar #7: PlanarWaterReflection orthonormal reflection math + attach/shutdown
	var pwr_scr: GDScript = load("res://src/visuals/planar_water_reflection.gd") as GDScript
	assert_not_null(pwr_scr, "PlanarWaterReflection script loads")
	var cam_xf := Transform3D(Basis.from_euler(Vector3(-0.35, 0.4, 0.0)), Vector3(2.0, 5.0, 8.0))
	var refl_xf: Transform3D = pwr_scr.call("compute_mirror_transform", cam_xf, 1.0) as Transform3D
	assert_almost_eq(refl_xf.origin.y, -3.0, 0.01, "Mirror Y reflects across water_y=1.0")
	assert_almost_eq(refl_xf.basis.determinant(), 1.0, 0.01, "Mirror transform stays right-handed det=+1")

	var host := Node3D.new()
	add_child(host)
	var dummy_cam := Camera3D.new()
	host.add_child(dummy_cam)
	var wmat := ShaderMaterial.new()
	var pwr_node: Node3D = pwr_scr.call("attach_to_water", host, wmat, 1.0, dummy_cam) as Node3D
	assert_not_null(pwr_node, "attach_to_water returns PlanarWaterReflection node")
	pwr_node.call("set_quality_mode", 0)
	pwr_node.call("shutdown")
	pwr_node.free()

	# Pillar #2b: TrackStampPool 64-Decal ring pool
	var tsp_scr: GDScript = load("res://src/visuals/track_stamp_pool.gd") as GDScript
	assert_not_null(tsp_scr, "TrackStampPool script loads")
	var tsp: Node3D = tsp_scr.new() as Node3D
	host.add_child(tsp)
	var pool_sz: int = int(tsp.get("POOL_SIZE")) if tsp.get("POOL_SIZE") != null else 0
	assert_gte(pool_sz, 64, "TrackStampPool allocates >= 64 decals")
	tsp.call("clear_all")
	remove_child(host)
	host.free()

	# Verify peer Wave 11C modules cleanly whenever present in merged tree
	if ResourceLoader.exists("res://src/visuals/atmospheric_snow_system.gd"):
		var snow_scr: GDScript = load("res://src/visuals/atmospheric_snow_system.gd") as GDScript
		var snow_n: Node3D = snow_scr.new() as Node3D
		add_child(snow_n)
		snow_n.call("configure_for_season", "winter", 1.2)
		assert_eq(int(snow_n.call("get_layer_count")), 3, "AtmosphericSnowSystem has 3 layers")
		snow_n.call("shutdown")
		remove_child(snow_n)
		snow_n.free()

	if ResourceLoader.exists("res://src/visuals/volumetric_beam_director.gd"):
		var vbd_scr: GDScript = load("res://src/visuals/volumetric_beam_director.gd") as GDScript
		var vbd_n: Node3D = vbd_scr.new() as Node3D
		add_child(vbd_n)
		vbd_n.call("add_window_beam", Transform3D.IDENTITY, Color(1.0, 0.9, 0.7), 8.0, 1.2)
		vbd_n.call("add_lantern_cone", Transform3D.IDENTITY, Color(1.0, 0.7, 0.3), 4.0, 0.9)
		assert_eq(int(vbd_n.call("get_beam_count")), 2, "VolumetricBeamDirector tracks beams")
		vbd_n.call("set_volumetric_mode", 0)
		vbd_n.call("shutdown")
		remove_child(vbd_n)
		vbd_n.free()

	if ResourceLoader.exists("res://src/visuals/filmic_color_grade.gd"):
		var lut_scr: GDScript = load("res://src/visuals/filmic_color_grade.gd") as GDScript
		var lut_o: Object = lut_scr.new()
		var names: PackedStringArray = lut_o.call("get_lut_names") as PackedStringArray
		assert_eq(names.size(), 5, "FilmicColorGrade defines 5 procedural 3D LUTs")
		assert_not_null(lut_o.call("get_lut_texture", "NorthernWinterFilm"), "NorthernWinterFilm LUT builds cleanly")

	if ResourceLoader.exists("res://src/visuals/cinematic_post_fx.gd"):
		var pfx_scr: GDScript = load("res://src/visuals/cinematic_post_fx.gd") as GDScript
		var pfx: CanvasLayer = pfx_scr.new() as CanvasLayer
		add_child(pfx)
		assert_lt(pfx.layer, 90, "CinematicPostFX sits strictly below immune HUD layers (>= 90)")
		pfx.call("set_scene_preset", "KeepHearthAmber", true)
		assert_eq(str(pfx.call("get_active_preset_name")), "KeepHearthAmber", "set_scene_preset updates active LUT")
		pfx.call("set_motion_blur_mode", 1)
		pfx.call("set_velocity_mps", 10.5)
		assert_gt(float(pfx.call("get_current_blur_strength")), 0.0, "Gallop >9.5m/s triggers radial blur")
		pfx.call("set_velocity_mps", 0.0)
		remove_child(pfx)
		pfx.free()

	await get_tree().process_frame

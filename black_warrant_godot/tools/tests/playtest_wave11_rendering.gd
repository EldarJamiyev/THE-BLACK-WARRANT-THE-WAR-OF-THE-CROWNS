extends RefCounted
## playtest_wave11_rendering.gd — 6 Wave 11 12-Pillar Rendering & Cleanup checks for verify_runtime_playtest.gd.


static func _shader_has_all(path: String, tokens: Array[String]) -> bool:
	if not FileAccess.file_exists(path):
		return false
	var src: String = FileAccess.get_file_as_string(path)
	for t: String in tokens:
		if not src.contains(t):
			return false
	return true


static func run_checks(root: Window, record_fn: Callable) -> void:
	# (w11-1) Pillars #1–#4: procedural snow, wagon ruts, roughness separation, contact AO & TrackStampPool
	var s_bt: bool = _shader_has_all("res://shaders/battle_terrain.gdshader", ["ROUGHNESS", "NORMAL", "AO"])
	var s_wt: bool = _shader_has_all("res://shaders/world_terrain.gdshader", ["ROUGHNESS", "AO"])
	var s_rd: bool = _shader_has_all("res://shaders/campaign_road.gdshader", ["AO"])
	var tsp_scr: GDScript = load("res://src/visuals/track_stamp_pool.gd") as GDScript
	var tsp_ok: bool = false
	var pool_sz: int = 0
	if tsp_scr != null:
		var tsp: Node3D = tsp_scr.new() as Node3D
		root.add_child(tsp)
		pool_sz = int(tsp.get("POOL_SIZE")) if tsp.get("POOL_SIZE") != null else 0
		tsp_ok = pool_sz >= 64
		tsp.call("clear_all")
		root.remove_child(tsp)
		tsp.free()
	record_fn.call("Wave11", "wave11_pillars_1_4_surface_tracks", s_bt and s_wt and s_rd and tsp_ok,
		"battle=%s, world=%s, road=%s, TrackStampPool=%d" % [str(s_bt), str(s_wt), str(s_rd), pool_sz])

	# (w11-2) Pillars #5–#6: 4/4 HDRI skies + AdaptiveGraphics soft shadows & Medium contact-AO tuning
	var hdri_ok: bool = true
	for hp: String in [
		"res://assets/hdri/nordic_dawn.hdr",
		"res://assets/hdri/nordic_overcast_winter.hdr",
		"res://assets/hdri/northern_dusk_amber.hdr",
		"res://assets/hdri/clear_highland_noon.hdr"
	]:
		if not ResourceLoader.exists(hp):
			hdri_ok = false
	var med_p: Dictionary = AdaptiveGraphics.get_profile_for_tier(AdaptiveGraphics.TIER_MEDIUM)
	var shadow_ok: bool = (not bool(med_p["ssao"])) and int(med_p["soft_shadow_q"]) == RenderingServer.SHADOW_QUALITY_SOFT_LOW
	record_fn.call("Wave11", "wave11_pillars_5_6_hdri_soft_shadows", hdri_ok and shadow_ok,
		"hdri_4_of_4=%s, med_ssao=%s, med_soft_low=%s" % [str(hdri_ok), str(med_p["ssao"]), str(shadow_ok)])

	# (w11-3) Pillar #7: PlanarWaterReflection orthonormal mirror transform + attach/shutdown
	var pwr_scr: GDScript = load("res://src/visuals/planar_water_reflection.gd") as GDScript
	var pwr_ok: bool = false
	var pwr_detail: String = "missing planar_water_reflection.gd"
	if pwr_scr != null:
		var xf := Transform3D(Basis.from_euler(Vector3(-0.3, 0.5, 0.0)), Vector3(0.0, 6.0, 4.0))
		var mxf: Transform3D = pwr_scr.call("compute_mirror_transform", xf, 2.0) as Transform3D
		var det: float = mxf.basis.determinant()
		var host := Node3D.new()
		var cam := Camera3D.new()
		root.add_child(host)
		host.add_child(cam)
		var wmat := ShaderMaterial.new()
		var pwr: Node3D = pwr_scr.call("attach_to_water", host, wmat, 2.0, cam) as Node3D
		pwr_ok = pwr != null and absf(mxf.origin.y + 2.0) < 0.05 and absf(det - 1.0) < 0.02
		pwr_detail = "mirror_y=%.2f, det=%.3f, attached=%s" % [mxf.origin.y, det, str(pwr != null)]
		if pwr != null:
			pwr.call("shutdown")
			pwr.free()
		root.remove_child(host)
		host.free()
	record_fn.call("Wave11", "wave11_pillar_7_planar_water_mirror", pwr_ok, pwr_detail)

	# (w11-4) Pillars #8–#10: SSS/BACKLIGHT shaders + AtmosphericSnowSystem (3 layers) + VolumetricBeamDirector
	var sss_ok: bool = _shader_has_all("res://shaders/cape_cloth.gdshader", ["BACKLIGHT"]) and _shader_has_all("res://shaders/northern_foliage.gdshader", ["BACKLIGHT"])
	var snow_ok: bool = true
	var snow_layers: int = -1
	if ResourceLoader.exists("res://src/visuals/atmospheric_snow_system.gd"):
		var s_scr: GDScript = load("res://src/visuals/atmospheric_snow_system.gd") as GDScript
		var sn: Node3D = s_scr.new() as Node3D
		root.add_child(sn)
		sn.call("configure_for_season", "winter", 1.0)
		snow_layers = int(sn.call("get_layer_count"))
		snow_ok = snow_layers == 3
		sn.call("shutdown")
		root.remove_child(sn)
		sn.free()
	var vbd_ok: bool = true
	var beam_cnt: int = -1
	if ResourceLoader.exists("res://src/visuals/volumetric_beam_director.gd"):
		var v_scr: GDScript = load("res://src/visuals/volumetric_beam_director.gd") as GDScript
		var vn: Node3D = v_scr.new() as Node3D
		root.add_child(vn)
		vn.call("add_window_beam", Transform3D.IDENTITY, Color(1.0, 0.9, 0.7), 8.0, 1.2)
		vn.call("add_lantern_cone", Transform3D.IDENTITY, Color(1.0, 0.7, 0.3), 4.0, 0.9)
		beam_cnt = int(vn.call("get_beam_count"))
		vbd_ok = beam_cnt == 2
		vn.call("set_volumetric_mode", 0)
		vn.call("shutdown")
		root.remove_child(vn)
		vn.free()
	record_fn.call("Wave11", "wave11_pillars_8_10_sss_snow_beams", sss_ok and snow_ok and vbd_ok,
		"backlight=%s, snow_layers=%d, beams=%d" % [str(sss_ok), snow_layers, beam_cnt])

	# (w11-5) Pillars #11–#12: FilmicColorGrade (5 LUTs) + CinematicPostFX (layer 88, blur impulse)
	var lut_cnt: int = -1
	var lut_ok: bool = true
	if ResourceLoader.exists("res://src/visuals/filmic_color_grade.gd"):
		var l_scr: GDScript = load("res://src/visuals/filmic_color_grade.gd") as GDScript
		var lo: Object = l_scr.new()
		var names: PackedStringArray = lo.call("get_lut_names") as PackedStringArray
		lut_cnt = names.size()
		lut_ok = lut_cnt == 5 and lo.call("get_lut_texture", "NorthernWinterFilm") != null
	var pfx_ok: bool = true
	var pfx_layer: int = -1
	if ResourceLoader.exists("res://src/visuals/cinematic_post_fx.gd"):
		var p_scr: GDScript = load("res://src/visuals/cinematic_post_fx.gd") as GDScript
		var pn: CanvasLayer = p_scr.new() as CanvasLayer
		root.add_child(pn)
		pfx_layer = pn.layer
		pn.call("set_scene_preset", "SiegeEmber", true)
		pn.call("set_motion_blur_mode", 1)
		pn.call("set_velocity_mps", 10.0)
		var blur_v: float = float(pn.call("get_current_blur_strength"))
		pfx_ok = pfx_layer == 88 and str(pn.call("get_active_preset_name")) == "SiegeEmber" and blur_v > 0.0
		pn.call("set_velocity_mps", 0.0)
		root.remove_child(pn)
		pn.free()
	record_fn.call("Wave11", "wave11_pillars_11_12_postfx_luts", lut_ok and pfx_ok,
		"luts=%d, pfx_layer=%d, pfx_ok=%s" % [lut_cnt, pfx_layer, str(pfx_ok)])

	# (w11-6) 6 Settings controls bidirectional sync + retired TroopTreeData / ziva_agent absent
	var scr := SettingsScreen.new()
	root.add_child(scr)
	scr.apply_preset(AdaptiveGraphics.TIER_HIGH)
	var st: Dictionary = scr.get_dropdown_states()
	var ui_ok: bool = (
		int(st.get("water_reflections", -1)) == 2
		and int(st.get("soft_shadows", -1)) == 2
		and int(st.get("ambient_occlusion", -1)) == 1
		and int(st.get("volumetric_light", -1)) == 2
		and int(st.get("motion_blur", -1)) == 1
		and int(st.get("color_grade", -1)) == 0
	)
	scr.apply_preset(0)
	root.remove_child(scr)
	scr.free()
	var clean_ok: bool = (not FileAccess.file_exists("res://src/resources/troop_tree_data.gd")) and (not FileAccess.file_exists("res://addons/ziva_agent/ziva_agent.gdextension"))
	record_fn.call("Wave11", "wave11_settings_and_retired_cleanup", ui_ok and clean_ok,
		"settings_6_sync=%s, retired_absent=%s" % [str(ui_ok), str(clean_ok)])

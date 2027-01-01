extends GutTest
## test_wave11b_surfaces_water_hdri.gd — Wave 11B Verification Suite for Rendering Pillars #1-#8:
## 4-HDRI PanoramaSkyMaterial IBL, Soft Shadows, PlanarWaterReflection Orthonormal Mirror Math,
## Zero hint_depth_texture Stalls, and Procedural Snow/Rut/Roughness/AO/SSS Shader Presence.

const _WeatherDirectorScript := preload("res://src/visuals/weather_season_director.gd")
const _PlanarWaterScript := preload("res://src/visuals/planar_water_reflection.gd")


func test_4_hdri_sky_ibl_and_soft_shadows() -> void:
	var paths: Dictionary = _WeatherDirectorScript.get_hdri_paths()
	assert_eq(paths.size(), 4, "Must register all 4 canonical CC0 Poly Haven 2K HDRIs")
	for key: Variant in paths.keys():
		var rp: String = str(paths[key])
		assert_true(FileAccess.file_exists(ProjectSettings.globalize_path(rp)), "HDRI missing: %s" % rp)

	var p_winter: String = _WeatherDirectorScript.get_hdri_path_for_state(_WeatherDirectorScript.SeasonId.WINTER, 12.0)
	var p_dusk: String = _WeatherDirectorScript.get_hdri_path_for_state(_WeatherDirectorScript.SeasonId.LATE_AUTUMN, 18.0)
	var p_noon: String = _WeatherDirectorScript.get_hdri_path_for_state(_WeatherDirectorScript.SeasonId.SUMMER, 12.0)
	var p_dawn: String = _WeatherDirectorScript.get_hdri_path_for_state(_WeatherDirectorScript.SeasonId.LATE_AUTUMN, 6.0)
	assert_true(p_winter.ends_with("nordic_overcast_winter.hdr"), "Winter selects overcast HDRI")
	assert_true(p_dusk.ends_with("northern_dusk_amber.hdr"), "Dusk selects amber HDRI")
	assert_true(p_noon.ends_with("clear_highland_noon.hdr"), "Midday selects highland noon HDRI")
	assert_true(p_dawn.ends_with("nordic_dawn.hdr"), "Dawn selects nordic_dawn HDRI")

	var sun := DirectionalLight3D.new()
	add_child_autofree(sun)
	_WeatherDirectorScript.apply_soft_shadow_settings(sun, 1)
	assert_between(sun.light_angular_distance, 1.6, 2.4, "Angular distance in physically grounded 1.6-2.4 deg range")
	assert_between(sun.shadow_blur, 1.45, 1.80, "Shadow blur in physically grounded 1.45-1.80 range")
	assert_almost_eq(sun.shadow_normal_bias, 1.8, 0.01, "Shadow normal bias set to 1.8")
	assert_no_new_orphans()


func test_planar_water_mirror_math_and_lifecycle() -> void:
	var src_xf := Transform3D(Basis(Vector3.UP, 0.45).rotated(Vector3.RIGHT, -0.35), Vector3(4.0, 5.0, 12.0))
	var water_y: float = 1.5
	var m_xf: Transform3D = _PlanarWaterScript.compute_mirror_transform(src_xf, water_y)
	assert_almost_eq(m_xf.origin.x, 4.0, 0.001, "Mirror X preserved")
	assert_almost_eq(m_xf.origin.y, -2.0, 0.001, "Mirror Y reflected across y=1.5 plane")
	assert_almost_eq(m_xf.origin.z, 12.0, 0.001, "Mirror Z preserved")
	assert_almost_eq(m_xf.basis.determinant(), 1.0, 0.002, "Mirror Basis stays right-handed orthonormal (det == +1)")

	var holder := Node3D.new()
	add_child_autofree(holder)
	var cam := Camera3D.new()
	holder.add_child(cam)
	cam.global_transform = src_xf
	var wmat := ShaderMaterial.new()
	wmat.shader = load("res://shaders/gorge_river.gdshader") as Shader
	var pw: Node3D = _PlanarWaterScript.attach_to_water(holder, wmat, water_y, cam)
	assert_not_null(pw, "PlanarWaterReflection attaches cleanly")
	pw.call("set_quality_mode", 2)
	assert_eq(int(pw.call("get_quality_mode")), 2, "High mode accepted")
	pw.call("set_quality_mode", 0)
	assert_eq(int(pw.call("get_quality_mode")), 0, "Off mode accepted")
	pw.call("shutdown")
	assert_no_new_orphans()


func test_all_10_upgraded_shaders_pillars_and_no_depth_stall() -> void:
	var checks: Dictionary = {
		"res://shaders/battle_terrain.gdshader": ["sastrugi", "rut_l", "sparkle", "AO =", "SSS_STRENGTH", "BACKLIGHT"],
		"res://shaders/world_terrain.gdshader": ["sastrugi", "black_ice_mask", "contact_ao", "SSS_STRENGTH", "BACKLIGHT"],
		"res://shaders/campaign_road.gdshader": ["rut_l", "hoof_dimple", "AO ="],
		"res://shaders/weather_surface_overlay.gdshader": ["glint", "SSS_STRENGTH", "BACKLIGHT"],
		"res://shaders/northern_foliage.gdshader": ["SSS_STRENGTH", "BACKLIGHT"],
		"res://shaders/cape_cloth.gdshader": ["SSS_STRENGTH", "BACKLIGHT", "AO ="],
		"res://shaders/war_table_parchment.gdshader": ["SSS_STRENGTH", "BACKLIGHT"],
		"res://shaders/keep_floor.gdshader": ["contact_ao", "AO ="],
		"res://shaders/gorge_river.gdshader": ["planar_refl_tex", "use_planar_reflection", "fresnel"],
		"res://shaders/ocean_water.gdshader": ["planar_refl_tex", "use_planar_reflection", "fresnel"],
	}
	for spath: Variant in checks.keys():
		var abs_p: String = ProjectSettings.globalize_path(str(spath))
		assert_true(FileAccess.file_exists(abs_p), "Shader missing: %s" % str(spath))
		var f: FileAccess = FileAccess.open(abs_p, FileAccess.READ)
		var txt: String = f.get_as_text()
		f.close()
		assert_false(txt.contains("hint_depth_texture"), "Shader must avoid hint_depth_texture copy stall: %s" % str(spath))
		for token: String in (checks[spath] as Array):
			assert_true(txt.contains(token), "Shader %s missing pillar token '%s'" % [str(spath), token])
	assert_no_new_orphans()

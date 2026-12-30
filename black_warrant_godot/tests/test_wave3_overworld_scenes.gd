extends GutTest
## test_wave3_overworld_scenes.gd — Wave 3 Verification Suite for 4096x2048 Spline SDF,
## Terrain-Hugging Travel, 4-Pass Label Repulsion, Tavern3D, AlleySkirmish3D & HideoutRaid3D.

const _TravelScript := preload("res://src/overworld/overworld_travel_controller.gd")
const _MarkersScript := preload("res://src/overworld/settlement_markers.gd")
const _TavernScript := preload("res://src/scenes/tavern_3d.gd")
const _AlleyScript := preload("res://src/scenes/alley_skirmish_3d.gd")
const _HideoutScript := preload("res://src/scenes/hideout_raid_3d.gd")


func _count_banned_primitives(node: Node) -> int:
	var c: int = 0
	if node is MeshInstance3D:
		var m: Mesh = (node as MeshInstance3D).mesh
		if m is BoxMesh or m is CylinderMesh or m is SphereMesh or m is CapsuleMesh:
			c += 1
	for ch: Node in node.get_children():
		c += _count_banned_primitives(ch)
	return c


func test_spline_sdf_4096x2048_and_travel_speed_slope_rules() -> void:
	var sdf_abs: String = ProjectSettings.globalize_path("res://assets/textures/world_spline_sdf.png")
	assert_true(FileAccess.file_exists(sdf_abs), "world_spline_sdf.png must exist")
	var img: Image = Image.load_from_file(sdf_abs)
	assert_not_null(img, "world_spline_sdf.png must decode cleanly")
	assert_eq(img.get_width(), 4096, "Spline SDF width must be 4096")
	assert_eq(img.get_height(), 2048, "Spline SDF height must be 2048")

	# Real speed decoupled from time-scale: 0 km/h paused, 4.2..7.5 km/h active
	var sp_paused: float = _TravelScript.compute_real_march_speed_kmh("Road", true, true, 0.5, 0.1, 0.0)
	var sp_road_cav: float = _TravelScript.compute_real_march_speed_kmh("Road", true, false, 0.85, 0.05, 0.0)
	var sp_mtn_wound: float = _TravelScript.compute_real_march_speed_kmh("Mountain · Snow", false, false, 0.0, 0.9, 0.5)
	assert_eq(sp_paused, 0.0, "Paused travel speed must be exactly 0.0 km/h")
	assert_between(sp_road_cav, 4.2, 7.5, "Fast cavalry road march stays inside 4.2–7.5 km/h")
	assert_between(sp_mtn_wound, 4.2, 7.5, "Slow mountain wounded march clamps to >= 4.2 km/h")
	assert_gt(sp_road_cav, sp_mtn_wound, "Cavalry on road outpaces overloaded mountain column")

	# 0.75m polyline sampling & <= 28-deg cliff clamping
	var travel: Node3D = _TravelScript.new()
	add_child_autofree(travel)
	var positions: Dictionary = {
		"a": Vector3(-10.0, 1.0, 0.0),
		"b": Vector3(10.0, 1.0, 0.0),
	}
	var steep_sampler := func(u: float, _v: float) -> float:
		return 14.0 if (u > 0.49 and u < 0.52) else 1.0
	var no_ocean := func(_wp: Vector3) -> bool: return false
	travel.call("setup", positions, steep_sampler, no_ocean)
	var poly: Array = travel.call("sample_road_polyline", "a", "b", 0.75) as Array
	assert_gte(poly.size(), 26, "0.75m road polyline must sample >= 26 points across 20m")
	for i: int in range(1, poly.size()):
		var p0: Vector3 = poly[i - 1] as Vector3
		var p1: Vector3 = poly[i] as Vector3
		var hd: float = maxf(0.01, Vector2(p1.x - p0.x, p1.z - p0.z).length())
		var slope_deg: float = rad_to_deg(atan(absf(p1.y - p0.y) / hd))
		assert_lte(slope_deg, 28.5, "Travel spline must clamp vertical jumps to <= 28°")
	assert_no_new_orphans()


func test_settlement_markers_4_pass_aabb_repulsion() -> void:
	var cands: Array[Dictionary] = [
		{ "sid": "blackthorne_keep", "rect": Rect2(400, 300, 120, 24), "priority": 100 },
		{ "sid": "frostgate", "rect": Rect2(405, 304, 110, 24), "priority": 80 },
		{ "sid": "greybridge", "rect": Rect2(410, 308, 110, 24), "priority": 60 },
	]
	var overlaps: int = _MarkersScript.run_label_repulsion_pass(cands, Vector2(1920, 1080), 4)
	assert_eq(overlaps, 0, "4-pass AABB repulsion must eliminate stacked settlement label overlaps")


func test_tavern_3d_companion_mercs_ransom_and_board_game() -> void:
	var saved_gold: int = CampaignState.treasury_sm
	var saved_troops: int = CampaignState.black_banner_active
	CampaignState.treasury_sm = 2000
	var tavern: Node3D = _TavernScript.new()
	add_child_autofree(tavern)
	tavern.call("setup_for_settlement", "blackthorne_keep", "nordic_snow")
	assert_eq(_count_banned_primitives(tavern), 0, "Tavern3D must contain zero banned primitive meshes")

	var comps: Array = tavern.get("hireable_companions") as Array
	assert_eq(comps.size(), 3, "Tavern3D offers 3 hireable companions")
	var cid: String = str((comps[0] as Dictionary)["id"])
	var hres: Dictionary = tavern.call("hire_companion", cid) as Dictionary
	assert_true(bool(hres.get("ok", false)), "Hiring companion succeeds with sufficient silver")

	var mres: Dictionary = tavern.call("hire_mercenary_squad", "merc_spears", 4) as Dictionary
	assert_true(bool(mres.get("ok", false)), "Hiring mercenary squad succeeds")
	assert_eq(CampaignState.black_banner_active, saved_troops + 4, "Mercenaries join active force")

	var rres: Dictionary = tavern.call("ransom_prisoner", "prisoner_raider_01") as Dictionary
	assert_true(bool(rres.get("ok", false)), "Ransoming prisoner awards silver")
	assert_eq(int(rres.get("silver_received", 0)), 95, "Ransom pays canonical 95 SM")

	tavern.call("start_board_game", 50)
	var mv: Dictionary = tavern.call("play_board_move", 0) as Dictionary
	assert_true(bool(mv.get("ok", false)), "Board game move executes cleanly")
	assert_eq(int((mv["cells"] as Array)[0]), 1, "Player stone placed at slot 0")
	assert_eq(int((mv["cells"] as Array)[4]), 2, "AI replies by claiming center slot 4")

	CampaignState.treasury_sm = saved_gold
	CampaignState.black_banner_active = saved_troops
	assert_no_new_orphans()


func test_alley_skirmish_and_hideout_raid_3d_flows() -> void:
	var saved_gold: int = CampaignState.treasury_sm
	CampaignState.treasury_sm = 1000

	var alley: Node3D = _AlleyScript.new()
	add_child_autofree(alley)
	alley.call("setup_for_settlement", "greybridge", "nordic_stone")
	assert_eq(_count_banned_primitives(alley), 0, "AlleySkirmish3D must contain zero banned primitive meshes")
	var start_a: Dictionary = alley.call("start_alley_brawl", 1) as Dictionary
	assert_true(bool(start_a.get("active", false)), "Alley brawl activates cleanly")
	for step_i: int in range(6):
		if not bool(alley.get("brawl_active")):
			break
		alley.call("step_brawl_round", (step_i + 1) % 4)
	assert_true(bool(alley.get("last_victory")), "Alley brawl completes in victory with matching dir bonuses")
	var boss_res: Dictionary = alley.call("install_alley_boss", "tavian_rusk") as Dictionary
	assert_true(bool(boss_res.get("ok", false)), "Installing alley boss succeeds after clearing alley")
	assert_gt(int(boss_res.get("daily_income_sm", 0)), 0, "Installed alley boss generates daily income")

	var hideout: Node3D = _HideoutScript.new()
	add_child_autofree(hideout)
	hideout.call("setup_for_settlement", "widows_notch", "alpine_forest")
	assert_eq(_count_banned_primitives(hideout), 0, "HideoutRaid3D must contain zero banned primitive meshes")
	var h_start: Dictionary = hideout.call("start_hideout_raid", 8) as Dictionary
	assert_eq(int(h_start.get("squad_alive", 0)), 8, "Hideout raid deploys 8-man tactical squad")
	var p1: Dictionary = hideout.call("advance_raid_phase", "stealth") as Dictionary
	assert_eq(str(p1.get("phase", "")), "camp_assault", "Infiltration advances to camp_assault")
	var p2: Dictionary = hideout.call("advance_raid_phase", "volley") as Dictionary
	assert_eq(str(p2.get("phase", "")), "boss_duel", "Camp assault advances to boss_duel")
	var p3: Dictionary = hideout.call("advance_raid_phase", "flank") as Dictionary
	assert_true(bool(p3.get("victory", false)), "Boss duel resolves hideout raid victory")
	assert_gt(int(p3.get("loot_sm", 0)), 0, "Hideout victory awards loot silver")

	CampaignState.treasury_sm = saved_gold
	assert_no_new_orphans()

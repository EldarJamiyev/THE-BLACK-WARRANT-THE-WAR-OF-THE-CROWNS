extends GutTest
## test_wave7_settlements_phantom.gd — Wave 7 Verification Suite for Live Walkable 3D Settlements
## (Tavern3D, AlleySkirmish3D, HideoutRaid3D, MarketSquare3D, FrostgateOuterHall3D) & PhantomCameraDirector.

const _TavernScript := preload("res://src/scenes/tavern_3d.gd")
const _AlleyScript := preload("res://src/scenes/alley_skirmish_3d.gd")
const _HideoutScript := preload("res://src/scenes/hideout_raid_3d.gd")
const _MarketScript := preload("res://src/scenes/market_square_3d.gd")
const _FrostgateScript := preload("res://src/scenes/frostgate_outer_hall_3d.gd")
const _PhantomCamScript := preload("res://src/visuals/phantom_camera_director.gd")


func _count_banned_primitives(node: Node) -> int:
	var c: int = 0
	if node is MeshInstance3D:
		var m: Mesh = (node as MeshInstance3D).mesh
		if m is BoxMesh or m is CylinderMesh or m is SphereMesh or m is CapsuleMesh:
			c += 1
	for ch: Node in node.get_children():
		c += _count_banned_primitives(ch)
	return c


func test_walkable_tavern_alley_hideout_upgrades() -> void:
	for entry: Array in [
		[_TavernScript, "blackthorne_keep", "nordic_snow", true],
		[_AlleyScript, "greybridge", "nordic_stone", false],
		[_HideoutScript, "widows_notch", "alpine_forest", false],
	]:
		var scn: Node3D = (entry[0] as Script).new() as Node3D
		add_child_autofree(scn)
		scn.call("setup_for_settlement", str(entry[1]), str(entry[2]))
		assert_eq(_count_banned_primitives(scn), 0, "Zero banned primitive meshes allowed")
		assert_not_null(scn.get("eldar"), "Scene must host live walkable EldarController")
		assert_gte(int(scn.call("get_npc_count")), 2, "Scene must populate >= 2 rigged NPCs")
		assert_gte(int(scn.call("get_interactable_count")), 2, "Scene must expose >= 2 [E] interactables")
		var exited: Array[bool] = [false]
		scn.connect("exit_requested", func(_r: String) -> void: exited[0] = true)
		scn.call("enter_scene")
		assert_eq(AudioManager.interior_reverb_active, bool(entry[3]), "Ambience KeepReverb matches interior/exterior")
		scn.call("exit_scene", "test")
		assert_true(exited[0], "exit_scene must emit exit_requested")
	AudioManager.set_interior_mode(false)
	assert_no_new_orphans()


func test_market_square_and_frostgate_outer_hall_3d() -> void:
	var market: Node3D = _MarketScript.new()
	add_child_autofree(market)
	market.call("setup_for_settlement", "greybridge", "steppe_dry")
	assert_eq(_count_banned_primitives(market), 0, "MarketSquare3D must use zero banned primitives")
	assert_not_null(market.get("eldar"), "MarketSquare3D hosts live EldarController")
	assert_gte(int(market.call("get_interactable_count")), 4, "MarketSquare3D has Trade/Smithy/Board/Exit interactables")
	market.call("enter_scene")
	assert_false(AudioManager.interior_reverb_active, "MarketSquare3D stays outdoor without KeepReverb")
	assert_true(bool(market.call("trigger_interactable", "trade")), "Trade interactable fires")
	assert_true(bool(market.call("trigger_interactable", "smithy")), "Smithy interactable fires")
	assert_true(bool(market.call("trigger_interactable", "board")), "Town board interactable fires")
	var m_done: Array[bool] = [false]
	market.connect("scene_completed", func(_res: Dictionary) -> void: m_done[0] = true)
	market.call("trigger_interactable", "exit")
	assert_true(m_done[0], "MarketSquare3D exit emits scene_completed")

	var hall: Node3D = _FrostgateScript.new()
	add_child_autofree(hall)
	hall.call("setup_for_settlement", "frostgate", "nordic_snow")
	assert_eq(_count_banned_primitives(hall), 0, "FrostgateOuterHall3D must use zero banned primitives")
	assert_not_null(hall.get("eldar"), "FrostgateOuterHall3D hosts live EldarController")
	assert_gte(int(hall.call("get_interactable_count")), 3, "FrostgateOuterHall3D has Record/Parley/Exit interactables")
	hall.call("enter_scene")
	assert_true(AudioManager.interior_reverb_active, "FrostgateOuterHall3D engages KeepReverb")
	assert_true(bool(hall.call("trigger_interactable", "inspect_record")), "Inspect Record fires")
	assert_true(bool(hall.call("trigger_interactable", "parley")), "Parley fires")
	var h_done: Array[bool] = [false]
	hall.connect("scene_completed", func(_res: Dictionary) -> void: h_done[0] = true)
	hall.call("trigger_interactable", "exit")
	assert_true(h_done[0], "FrostgateOuterHall3D exit emits scene_completed")
	AudioManager.set_interior_mode(false)
	assert_no_new_orphans()


func test_phantom_camera_director_framing_dive_and_punch() -> void:
	var host := Node3D.new()
	add_child_autofree(host)
	var cam := Camera3D.new()
	cam.fov = 50.0
	host.add_child(cam)
	var pcd: Node3D = _PhantomCamScript.new()
	add_child_autofree(pcd)
	var addon_ok: bool = bool(pcd.call("setup", host, cam))
	assert_true(addon_ok, "addons/phantom_camera must be detected")

	assert_true(bool(pcd.call("frame_dialogue_ots", Vector3(0, 0, -3), Vector3(0, 0, 0), 0.4)), "Dialogue OTS activates")
	assert_eq(str(pcd.call("get_active_mode")), "dialogue_ots", "Mode updates to dialogue_ots")

	assert_true(bool(pcd.call("dive_war_table", Vector3(0, 0, -2.2), 0.7)), "War Table dive activates")
	assert_eq(str(pcd.call("get_active_mode")), "war_table_dive", "Mode updates to war_table_dive")

	assert_true(bool(pcd.call("trigger_impact_punch", Vector3(0, 1.4, -2), 1.0, -6.0)), "Impact punch activates")
	assert_lt(float(pcd.call("get_current_fov_offset")), -1.0, "FOV punches inward on impact")
	assert_gt(float(pcd.call("get_current_dolly_offset")), 0.05, "Micro-dolly offset active on impact")
	pcd.call("step_punch", 0.30)
	assert_eq(str(pcd.call("get_active_mode")), "gameplay", "Punch decays cleanly back to gameplay")
	assert_almost_eq(cam.fov, 50.0, 0.05, "Camera FOV restores cleanly to baseline")

	pcd.call("shutdown")
	assert_no_new_orphans()

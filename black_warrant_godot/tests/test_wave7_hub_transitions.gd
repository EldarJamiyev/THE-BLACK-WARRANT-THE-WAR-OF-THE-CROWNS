extends GutTest
## Wave 7 GUT Verification — Hub Transitions, 12 Real Modular Smithing GLBs & SettlementHubModals.

const _Smithy := preload("res://ui/screens/smithy_3d_screen.gd")

func test_all_twelve_modular_smithing_glbs_exist_and_load() -> void:
	var paths: Array[String] = _Smithy.get_all_modular_glb_paths()
	assert_eq(paths.size(), 12, "Smithy3DScreen must expose all 12 Wave 6 modular socket GLBs.")
	for p: String in paths:
		assert_true(ResourceLoader.exists(p), "Modular GLB missing: %s" % p)
		var res: Resource = ResourceLoader.load(p)
		assert_not_null(res, "Modular GLB failed to load via ResourceLoader: %s" % p)
	assert_eq(_Smithy.resolve_part_glb_path("bld_longsword"), "res://assets/models/weapons/wpn_part_blade_long.glb")
	assert_eq(_Smithy.resolve_part_glb_path("grd_sovereign"), "res://assets/models/weapons/wpn_part_guard_winged.glb")
	assert_eq(_Smithy.resolve_part_glb_path("grp_leather_cord"), "res://assets/models/weapons/wpn_part_grip_leather.glb")
	assert_eq(_Smithy.resolve_part_glb_path("pml_garamov_wolf"), "res://assets/models/weapons/wpn_part_pommel_hawk.glb")

func test_smithy_3d_screen_builds_four_modular_sockets_zero_orphans() -> void:
	var smithy: Smithy3DScreen = _Smithy.new() as Smithy3DScreen
	add_child_autofree(smithy)
	await wait_frames(1)
	assert_eq(smithy.get_turntable_socket_count(), 4, "Turntable must mount Blade, Guard, Grip, and Pommel sockets.")
	var short_s: Dictionary = SmithingSystem.compute_weapon_stats("bld_arming", "grd_iron_cross", "grp_oak_wrap", "pml_wheel", 0.90, 35)
	var long_s: Dictionary = SmithingSystem.compute_weapon_stats("bld_greatsword", "grd_sovereign", "grp_bastard_wire", "pml_garamov_wolf", 1.15, 35)
	assert_gt(float(long_s["reach_m"]), float(short_s["reach_m"]), "Longer modular assembly must increase reach.")
	assert_gt(float(long_s["cut_damage"]), float(short_s["cut_damage"]), "Higher-tier modular blade must increase cut damage.")

func test_settlement_hub_modals_wire_all_live_scene_launchers() -> void:
	var launched: Array = []
	var closed: Array = [0]
	var on_close: Callable = func() -> void: closed[0] = int(closed[0]) + 1
	var on_duel: Callable = func(_s: Dictionary) -> void: launched.append("duel")
	var on_siege: Callable = func(_sid: String) -> void: launched.append("siege")
	var on_keep: Callable = func() -> void: launched.append("keep")
	var on_scene: Callable = func(kind: String, sid: String) -> void: launched.append("%s:%s" % [kind, sid])

	var hub_actions: Array[String] = ["market", "smithy", "tavern", "alleyway", "hideout", "siege", "outer_hall", "recruit", "council", "dynasty"]
	for act: String in hub_actions:
		var ctrl: Control = SettlementHubModals.build_hub_sheet("blackthorne_keep", act, on_close, on_duel, on_siege, on_keep, on_scene)
		assert_not_null(ctrl, "Hub sheet must build cleanly for action '%s'." % act)
		ctrl.free()

	var tav_ctrl: Control = SettlementHubModals.build_hub_sheet("blackthorne_keep", "tavern", on_close, on_duel, on_siege, on_keep, on_scene)
	var enter_btn: Button = _find_button_with_text(tav_ctrl, "Enter Walkable 3D Tavern")
	assert_not_null(enter_btn, "Tavern hub must expose 'Enter Walkable 3D Tavern' CTA.")
	enter_btn.emit_signal("pressed")
	assert_true(launched.has("tavern_3d:blackthorne_keep"), "Pressing Tavern CTA must trigger tavern_3d launch callback.")
	assert_eq(int(closed[0]), 1, "Launching 3D Tavern must close hub modal first.")
	tav_ctrl.free()

func test_main_ui_exposes_all_wave7_launchers_and_zero_orphans() -> void:
	var main_src: String = FileAccess.get_file_as_string("res://scripts/main_ui.gd")
	for fn_name: String in [
		"func _launch_tavern_3d(",
		"func _launch_alley_skirmish_3d(",
		"func _launch_hideout_raid_3d(",
		"func _launch_market_square_3d(",
		"func _launch_frostgate_hall_3d(",
		"func _launch_siege_defense_3d(",
		"func _exit_overlay_scene_3d(",
		"siege_result_ready"
	]:
		assert_true(main_src.contains(fn_name), "MainUI missing Wave 7 wiring: %s" % fn_name)
	assert_no_new_orphans("Wave 7 hub transitions & Smithy3D checks must leave zero orphans.")

func _find_button_with_text(root_node: Node, target_text: String) -> Button:
	if root_node is Button and (root_node as Button).text == target_text:
		return root_node as Button
	for ch: Node in root_node.get_children():
		var hit: Button = _find_button_with_text(ch, target_text)
		if hit != null:
			return hit
	return null

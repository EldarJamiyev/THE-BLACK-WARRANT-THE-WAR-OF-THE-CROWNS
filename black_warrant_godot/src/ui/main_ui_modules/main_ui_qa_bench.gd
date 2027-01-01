extends RefCounted
## MainUIQABench — Extracted `--capture-qa` screenshot capture & `--benchmark-vulkan` harness.

static func run_qa_captures(ui: Control) -> void:
	var tree: SceneTree = ui.get_tree()
	var out_dir: String = Vault.resolve_repo_asset("scratch/godot_qa")
	DirAccess.make_dir_recursive_absolute(out_dir)

	await tree.create_timer(0.9).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("01_title_3d.png"))
	print("[QA] Saved 01_title_3d.png")

	ui._enter_campaign()
	ui.world_3d.focus_settlement("blackthorne_keep", true)
	ui.world_3d.target_cam_dist = 24.0
	ui.world_3d.cam_dist = 24.0
	await tree.create_timer(0.7).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("02_campaign_map_3d.png"))
	print("[QA] Saved 02_campaign_map_3d.png")

	if ui.world_3d.has_method("capture_travel_motion_frame"):
		for m_idx: int in range(1, 6):
			var frac: float = float(m_idx - 1) / 4.0
			ui.world_3d.capture_travel_motion_frame(frac)
			await tree.process_frame
			await tree.process_frame
			var m_name: String = "motion_%02d.png" % m_idx
			ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join(m_name))
			print("[QA] Saved %s (frac=%.2f)" % [m_name, frac])

	ui.settlement_inspector.inspect_settlement("blackthorne_keep")
	ui.world_3d.set_lens("parchment")
	ui.campaign_hud.set_active_lens("parchment")
	await tree.create_timer(0.5).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("03_parchment_settlement_3d.png"))
	print("[QA] Saved 03_parchment_settlement_3d.png")

	ui.settlement_inspector.select_tab_for_qa("infra")
	ui._open_keep_fortification_dossier(false)
	await tree.create_timer(0.4).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("03b_keep_fortification_dossier_docked.png"))
	print("[QA] Saved 03b_keep_fortification_dossier_docked.png")
	ui._on_keep_dossier_expansion_requested(true)
	await tree.create_timer(0.4).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("03c_keep_fortification_dossier_fullscreen.png"))
	print("[QA] Saved 03c_keep_fortification_dossier_fullscreen.png")
	ui._close_modal()

	ui.world_3d.set_lens("terrain")
	ui.campaign_hud.set_active_lens("terrain")
	ui.settlement_inspector.visible = false
	ui._open_court_screen("aliya_jamiyeva")
	await tree.create_timer(0.5).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("04_court_parley.png"))
	print("[QA] Saved 04_court_parley.png")

	ui._launch_battle("Hostile Pass Vanguard")
	await tree.create_timer(0.8).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("05_tactical_battle_3d.png"))
	print("[QA] Saved 05_tactical_battle_3d.png")

	await tree.create_timer(3.2).timeout
	var uw_cnt: int = ui.battle_3d.count_underwater_soldiers()
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("05b_battle_mid_combat.png"))
	print("[QA] Saved 05b_battle_mid_combat.png (underwater=%d)" % uw_cnt)

	ui.battle_3d.focus_socket_qa_camera()
	await tree.create_timer(0.4).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("06_socket_grip_closeup.png"))
	print("[QA] Saved 06_socket_grip_closeup.png")

	ui._set_keep_mode(true)
	await tree.create_timer(0.6).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("07_walkable_keep_3d.png"))
	print("[QA] Saved 07_walkable_keep_3d.png")

	var side_cam := Camera3D.new()
	side_cam.fov = 44.0
	ui.keep_3d.add_child(side_cam)
	var ep_k: Vector3 = ui.keep_3d.eldar.global_position
	side_cam.look_at_from_position(ep_k + Vector3(-2.45, 1.18, 0.35), ep_k + Vector3(0.0, 0.96, 0.0), Vector3.UP)
	side_cam.make_current()
	await tree.create_timer(0.35).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("07b_keep_side_profile.png"))
	print("[QA] Saved 07b_keep_side_profile.png")
	ui.keep_3d.eldar.camera.make_current()
	side_cam.queue_free()

	ui._set_keep_mode(false)
	ui._open_domain_screen(false)
	await tree.create_timer(0.4).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("08_domain_deep_reach.png"))
	print("[QA] Saved 08_domain_deep_reach.png")

	ui._open_settings_screen()
	await tree.create_timer(0.4).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("09_settings_sovereign.png"))
	print("[QA] Saved 09_settings_sovereign.png")

	if not Vault.characters.is_empty():
		ui._open_dossier_book_screen(Vault.characters[0] as Dictionary)
		await tree.create_timer(0.4).timeout
		ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("10_dossier_book.png"))
		print("[QA] Saved 10_dossier_book.png")

	ui._close_modal()
	ui.settlement_inspector.inspect_settlement("frostgate")
	ui.settlement_inspector.select_tab_for_qa("economy")
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	DisplayServer.window_set_size(Vector2i(1366, 768))
	await tree.create_timer(0.5).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("11_campaign_768p.png"))
	print("[QA] Saved 11_campaign_768p.png")

	DisplayServer.window_set_size(Vector2i(1600, 900))
	ui.settlement_inspector.visible = false
	ui._launch_duel({"opponent_name": "Marshal Cedric Ravenshield", "is_spar": true, "party_id": "", "opponent_hp": 140.0})
	ui.duel_3d.eldar.position = Vector3(0.0, 0.05, 2.8)
	ui.duel_3d.opp_root.position = Vector3(0.0, 0.0, -2.0)
	ui.duel_3d.eldar.combat_state.selected_dir = DirectionalCombatState.AttackDir.RIGHT
	await tree.create_timer(0.55).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("12_duel_1v1_tps.png"))
	print("[QA] Saved 12_duel_1v1_tps.png")

	var cam360 := Camera3D.new()
	cam360.fov = 68.0
	cam360.far = 260.0
	ui.duel_3d.add_child(cam360)
	cam360.make_current()
	for ang_deg: int in [0, 45, 90, 135, 180, 225, 270, 315]:
		var rad: float = deg_to_rad(float(ang_deg))
		cam360.look_at_from_position(Vector3(0.0, 1.7, 0.0), Vector3(sin(rad) * 16.0, 1.7, -cos(rad) * 16.0), Vector3.UP)
		await tree.process_frame
		await tree.process_frame
		ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("duel_360_%03d.png" % ang_deg))
	ui.duel_3d.eldar.camera.make_current()
	cam360.queue_free()
	print("[QA] Saved 8x duel_360_000..315.png horizon enclosure frames")

	ui.duel_3d.eldar.set_first_person_mode(true)
	ui.duel_3d.eldar.combat_state.selected_dir = DirectionalCombatState.AttackDir.RIGHT
	await tree.create_timer(0.35).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("13_duel_1v1_fps.png"))
	print("[QA] Saved 13_duel_1v1_fps.png")
	ui._exit_duel()

	ui._launch_battle("Ordo-Tengir Steppe Outriders", "eastern_steppe_plain")
	ui.battle_3d.set_hero_direct_mode(true)
	ui.battle_3d.player_eldar.global_position = ui.battle_3d.mortuus.global_position + Vector3(-1.0, 0.0, 0.0)
	ui.battle_3d.toggle_mount_mortuus()
	ui.battle_3d.mortuus.current_gait = MountController3D.Gait.GALLOP
	ui.battle_3d.mortuus.current_speed = 12.6
	ui.battle_3d.mortuus.toggle_couched_lance()
	ui.battle_3d.issue_move_to_flag(Vector3(-3.0, 0.0, 4.0), 1)
	await tree.create_timer(0.45).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("14_battle_mounted_steppe.png"))
	print("[QA] Saved 14_battle_mounted_steppe.png")

	ui._exit_battle()
	await tree.process_frame
	ui._launch_battle("Northern Border Raiders", "alpine_forest_road")
	ui.battle_3d.set_hero_direct_mode(true)
	ui.battle_3d.player_eldar.select_combat_loadout(2)
	ui.battle_3d.player_eldar.set_first_person_mode(true)
	ui.battle_3d.player_eldar.ranged_ctrl.begin_aim()
	await tree.create_timer(0.45).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("15_battle_forest_crossbow_fps.png"))
	print("[QA] Saved 15_battle_forest_crossbow_fps.png")

	ui._exit_battle()
	await tree.process_frame
	ui._open_party_screen()
	await tree.create_timer(0.40).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("16_party_troop_tree.png"))
	print("[QA] Saved 16_party_troop_tree.png")
	ui._close_modal()

	ui._open_party_encounter_modal({"id": "qa_raiders", "name": "Northern Border Raiders", "kind": "raider", "hostile": true, "strength": 18}, true)
	await tree.create_timer(0.30).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("17_road_encounter_modal.png"))
	print("[QA] Saved 17_road_encounter_modal.png")
	ui._close_modal()

	ui._on_battle_finished(true, "Northern Border Raiders", 2, 10, "Grand Duke Eldar Garamov")
	await tree.create_timer(0.30).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("18_battle_aftermath_modal.png"))
	print("[QA] Saved 18_battle_aftermath_modal.png")
	ui._close_modal()

	ui._on_duel_finished(true, {"opponent_name": "Marshal Cedric Ravenshield", "is_spar": true, "is_rematch": false, "party_id": "", "hits_landed": 5, "perfect_parries": 2, "guard_breaks": 1, "damage_dealt": 140})
	await tree.create_timer(0.30).timeout
	ui.get_viewport().get_texture().get_image().save_png(out_dir.path_join("19_duel_aftermath_modal.png"))
	print("[QA] Saved 19_duel_aftermath_modal.png")
	ui._close_modal()
	tree.quit()

static func sample_scene_benchmark(ui: Control, label: String, sample_frames: int = 60) -> Dictionary:
	var tree: SceneTree = ui.get_tree()
	var frame_times: Array[float] = []
	var dc_max: int = 0
	for _i: int in range(20):
		await tree.process_frame
	for _i: int in range(sample_frames):
		var t0: int = Time.get_ticks_usec()
		await tree.process_frame
		var dt_ms: float = float(Time.get_ticks_usec() - t0) / 1000.0
		frame_times.append(dt_ms)
		dc_max = maxi(dc_max, int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)))
	frame_times.sort()
	var sum_ms: float = 0.0
	for ft: float in frame_times:
		sum_ms += ft
	var avg_ms: float = sum_ms / float(maxi(1, frame_times.size()))
	var p95_idx: int = clampi(int(ceil(float(frame_times.size()) * 0.95)) - 1, 0, frame_times.size() - 1)
	var p95_ms: float = frame_times[p95_idx]
	var avg_fps: float = 1000.0 / maxf(avg_ms, 0.01)
	var vram_mb: float = Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / (1024.0 * 1024.0)
	return {
		"scene": label,
		"avg_fps": snappedf(avg_fps, 0.1),
		"p95_ms": snappedf(p95_ms, 0.02),
		"draw_calls": dc_max,
		"vram_mb": snappedf(vram_mb, 0.1)
	}

static func run_vulkan_benchmark(ui: Control) -> void:
	var tree: SceneTree = ui.get_tree()
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	if ui.adaptive_graphics != null:
		ui.adaptive_graphics.apply_active_profile()
	var vp: Viewport = ui.get_viewport()
	if vp != null:
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR
		vp.scaling_3d_scale = minf(vp.scaling_3d_scale, 0.67)
	var results: Array[Dictionary] = []
	results.append(await sample_scene_benchmark(ui, "Title"))

	ui._enter_campaign()
	ui.world_3d.focus_settlement("blackthorne_keep", true)
	results.append(await sample_scene_benchmark(ui, "World3D"))

	ui._set_keep_mode(true)
	results.append(await sample_scene_benchmark(ui, "Keep3D"))
	ui._set_keep_mode(false)

	ui._launch_duel({"opponent_name": "Marshal Cedric Ravenshield", "is_spar": true, "party_id": "", "opponent_hp": 140.0})
	results.append(await sample_scene_benchmark(ui, "Duel3D"))
	ui._exit_duel()

	ui._launch_battle("Hostile Pass Vanguard", "greybridge_arch")
	results.append(await sample_scene_benchmark(ui, "Battle3D Greybridge"))
	ui._exit_battle()
	await tree.process_frame

	ui._launch_battle("Northern Border Raiders", "alpine_forest_road")
	results.append(await sample_scene_benchmark(ui, "Battle3D Forest"))
	ui._exit_battle()
	await tree.process_frame

	ui._launch_battle("Ordo-Tengir Steppe Outriders", "eastern_steppe_plain")
	results.append(await sample_scene_benchmark(ui, "Battle3D Steppe"))
	ui._exit_battle()

	var payload: Dictionary = {
		"scenes": results,
		"orphans": int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
	}
	print("BENCHMARK_JSON_BEGIN")
	print(JSON.stringify(payload))
	print("BENCHMARK_JSON_END")
	tree.quit(0)

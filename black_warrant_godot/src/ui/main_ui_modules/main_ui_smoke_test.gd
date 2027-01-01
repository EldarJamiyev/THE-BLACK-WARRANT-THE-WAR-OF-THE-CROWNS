extends RefCounted
## MainUISmokeTest — Extracted automated `--smoke-test` live Vulkan verification runner.

static func run(ui: Control) -> void:
	var failed: bool = false
	var tree: SceneTree = ui.get_tree()
	await tree.create_timer(0.5).timeout
	ui._enter_campaign()
	await tree.create_timer(0.3).timeout

	var vp_size: Vector2 = ui.get_viewport().get_visible_rect().size
	ui.telemetry_overlay.visible = true
	ui.toast.show_message("Black Banner marching toward Greybridge.", 1.6)
	await tree.process_frame
	var toast_txt: String = ui.toast.get_displayed_text()
	var toast_vis_now: bool = ui.toast.visible
	var toast_center_rect: Rect2 = ui.toast.get_global_rect().grow(-8.0)
	var toast_overlapped_by: String = ""
	for sib: Node in ui.get_children():
		if sib == ui.toast or sib == ui.labels_layer or sib == ui.damage_numbers or sib == ui._fade_veil or not (sib is Control):
			continue
		var sc: Control = sib as Control
		if not sc.is_visible_in_tree():
			continue
		if sc == ui.campaign_hud or sc == ui.keep_hud or sc == ui.battle_hud or sc == ui.modal_backdrop:
			continue
		if sc.get_global_rect().intersects(toast_center_rect):
			toast_overlapped_by = sc.name
			break
	ui.telemetry_overlay.visible = false
	await tree.create_timer(1.85).timeout
	var toast_dismissed: bool = not ui.toast.visible
	var kraken_ok: bool = ui.world_3d.verify_krakens_reach_harbor()
	var trans_settle: int = ui.world_3d.count_transparent_settlement_materials()
	var ag_badge: String = AdaptiveGraphics.get_summary_badge()
	var arc_tier: int = AdaptiveGraphics.classify_hardware_tier("Intel(R) Arc(TM) Graphics", "Intel", 12)
	var drs_sim_scale: float = ui.adaptive_graphics.verify_drs_response_for_sim_ms(32.0, 2.0)
	var lod_ok: bool = ui.world_3d.has_three_lod_mounted_party()
	var ai_party_cnt: int = CampaignState.party_manager.parties.size() if CampaignState.party_manager != null else 0
	CampaignState.set_speed(0)
	var ai_before_prog: float = float(CampaignState.party_manager.parties[0].get("progress", 0.0)) if ai_party_cnt > 0 else 0.0
	await tree.create_timer(0.25).timeout
	var ai_after_prog: float = float(CampaignState.party_manager.parties[0].get("progress", 0.0)) if ai_party_cnt > 0 else 0.0
	var ai_paused_delta: float = absf(ai_after_prog - ai_before_prog)
	var p_before: Vector3 = ui.world_3d.army_node.position
	CampaignState.command_march_to("greybridge")
	var unpaused_spd: int = CampaignState.speed
	await tree.create_timer(0.95).timeout
	var p_after: Vector3 = ui.world_3d.army_node.position
	var rode_dist: float = p_before.distance_to(p_after)
	var m_prog: float = CampaignState.march_progress
	CampaignState.speed = 0
	CampaignState.march_target_id = ""
	CampaignState.march_progress = 0.0
	CampaignState.active_march_path.clear()
	CampaignState.player_location_id = "blackthorne_keep"
	ui.settlement_inspector.inspect_settlement("frostgate")
	ui.telemetry_overlay.visible = true
	await tree.process_frame
	var fg_close_rect: Rect2 = ui.settlement_inspector.get_close_button_rect()
	var fg_close_ok: bool = fg_close_rect.size.x > 10.0 and fg_close_rect.end.x <= vp_size.x - 4.0
	var all_tabs_ok: bool = true
	for tid: String in ["overview", "garrison", "economy", "infra"]:
		ui.settlement_inspector.select_tab_for_qa(tid)
		if ui.settlement_inspector.get_primary_action_text().strip_edges().is_empty():
			all_tabs_ok = false
	var tel_rect: Rect2 = ui.telemetry_overlay.get_global_rect()
	var tel_overlaps_dock: bool = tel_rect.intersects(ui.campaign_hud.get_quick_jump_rect())
	var tel_overlaps_insp: bool = tel_rect.intersects(ui.settlement_inspector.get_global_rect())
	ui.telemetry_overlay.visible = false
	ui.settlement_inspector.visible = false
	await tree.process_frame
	var world_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var alpine_solid: bool = ui.world_3d.verify_alpine_keep_solid()
	var route_cnt: int = ui.world_3d.get_active_route_mesh_count()
	print("[SMOKE] World3D DC: %d | AlpineSolid: %s | Routes: %d | Trans: %d | KrakenHarbor: %s | Toast(len=%d,vis=%s,hid=%s,overlap='%s') | FrostgateInsp(Xok=%s,tabsOk=%s) | AG: %s (ArcTier=%d, DRS@32ms=%.2f) | TelOverlap(dock=%s,insp=%s) | PausedAI=%.4f | UnpauseSpd=%d | Rode: %.2fm (prog=%.2f)" % [
		world_dc, str(alpine_solid), route_cnt, trans_settle, str(kraken_ok), toast_txt.length(), str(toast_vis_now), str(toast_dismissed), toast_overlapped_by, str(fg_close_ok), str(all_tabs_ok), ag_badge, arc_tier, drs_sim_scale, str(tel_overlaps_dock), str(tel_overlaps_insp), ai_paused_delta, unpaused_spd, rode_dist, m_prog
	])
	if trans_settle > 0 or not alpine_solid or route_cnt > 1 or not kraken_ok or toast_txt.length() <= 5 or not toast_vis_now or not toast_dismissed or not toast_overlapped_by.is_empty() or not fg_close_ok or not all_tabs_ok or world_dc >= 400 or arc_tier != AdaptiveGraphics.TIER_MEDIUM or drs_sim_scale >= 1.0 or tel_overlaps_dock or tel_overlaps_insp or not lod_ok or ai_party_cnt < 15 or ai_paused_delta > 0.0001 or unpaused_spd < 1 or rode_dist < 2.0:
		push_error("[SMOKE] FAIL: Milestone 2A.5 World3D/Alpine/Toast/Inspector/Kraken/DRS/DrawCalls(<400)/Pause/Ride/Telemetry check failed!")
		failed = true

	ui._open_party_encounter_modal({"id": "smoke_raider", "name": "Northern Border Raiders", "kind": "raider", "hostile": true, "strength": 54}, true)
	await tree.process_frame
	var enc_battle_ok: bool = false
	var enc_biome_forest: bool = false
	if ui._active_encounter_fight_btn != null and is_instance_valid(ui._active_encounter_fight_btn):
		ui._active_encounter_fight_btn.emit_signal("pressed")
		await tree.process_frame
		enc_battle_ok = ui.battle_3d.visible and ui.battle_hud.visible and not ui.modal_backdrop.visible
		enc_biome_forest = (ui.battle_3d.active_biome == "alpine_forest_road")
	print("[SMOKE] Road Encounter -> Engage in 3D Battle OK: %s | Biome: '%s' (ForestOK=%s)" % [str(enc_battle_ok), ui.battle_3d.active_biome, str(enc_biome_forest)])
	if not enc_battle_ok or not enc_biome_forest:
		push_error("[SMOKE] FAIL: Road Encounter did not launch Battle3D in alpine_forest_road!")
		failed = true
	if ui.battle_3d.visible:
		ui._exit_battle()
		await tree.process_frame

	ui._open_domain_screen(true)
	await tree.create_timer(0.15).timeout
	var elector_title: String = ""
	if is_instance_valid(ui._active_domain_screen):
		ui._active_domain_screen.select_elector("Arch-Prelate Solon Vane")
		elector_title = ui._active_domain_screen.get_active_elector_dossier_title()
	var elector_ok: bool = elector_title.to_upper().contains("SOLON VANE")
	print("[SMOKE] Foreign Crowns Elector click -> '%s' | OK: %s" % [elector_title, str(elector_ok)])
	if not elector_ok:
		push_error("[SMOKE] FAIL: Clicking Arch-Prelate Solon Vane did not update Elector Dossier!")
		failed = true
	ui._close_modal()

	var t0: int = Time.get_ticks_msec()
	ui._open_court_screen("korvin_varga")
	var court_ms: int = Time.get_ticks_msec() - t0
	await tree.process_frame
	var korvin_sel: String = ui._active_court_screen.get_selected_character_name() if is_instance_valid(ui._active_court_screen) else ""
	var topic_chips: int = ui._active_court_screen.get_topic_chip_count() if is_instance_valid(ui._active_court_screen) else 0
	var topic_vis: bool = ui._active_court_screen.is_topic_bar_visible_in_tree() if is_instance_valid(ui._active_court_screen) else false
	var topic_rect: Rect2 = ui._active_court_screen.get_topic_bar_rect() if is_instance_valid(ui._active_court_screen) else Rect2()
	var topic_onscreen_ok: bool = topic_vis and topic_rect.size.y >= 28.0 and topic_rect.position.y >= 0.0 and topic_rect.end.y <= vp_size.y
	var korvin_ok: bool = korvin_sel.to_lower().contains("korvin varga")
	var ex_before: int = ui._active_court_screen.get_parley_exchange_count() if is_instance_valid(ui._active_court_screen) else -1
	if is_instance_valid(ui._active_court_screen):
		ui._active_court_screen.trigger_topic_chip(0)
	var ex_after: int = ui._active_court_screen.get_parley_exchange_count() if is_instance_valid(ui._active_court_screen) else -1
	var chip_delta: int = ex_after - ex_before
	var aliya_dict: Dictionary = {}
	for cv: Variant in Vault.characters:
		var cd: Dictionary = cv as Dictionary
		if str(cd.get("id", "")) == "aliya_jamiyeva":
			aliya_dict = cd
			break
	var rep_grain: String = CampaignState.generate_offline_parley_reply(aliya_dict, "Report winter grain", "winter_grain")
	var rep_deep: String = CampaignState.generate_offline_parley_reply(aliya_dict, "Report Deep Reach", "deep_reach")
	var rep_hi: String = CampaignState.generate_offline_parley_reply(aliya_dict, "hi", "")
	var rep_hey: String = CampaignState.generate_offline_parley_reply(aliya_dict, "hey", "")
	var rep_gib: String = CampaignState.generate_offline_parley_reply(aliya_dict, "weqe", "")
	var parley_ok: bool = (rep_grain != rep_deep) and (rep_hi != rep_grain) and (rep_hi != rep_gib) and (rep_hey != rep_gib) and (not rep_grain.contains("Evelyn Harwell")) and (not rep_grain.contains("[Archive")) and (not rep_grain.contains("Trust "))
	print("[SMOKE] Royal Court open: %d ms | Korvin: '%s' (%s) | Chips: %d (vis=%s,h=%.0f,onscreen=%s) | ChipDelta: %d | Parley clean: %s" % [court_ms, korvin_sel, str(korvin_ok), topic_chips, str(topic_vis), topic_rect.size.y, str(topic_onscreen_ok), chip_delta, str(parley_ok)])
	if court_ms > 500 or not korvin_ok or topic_chips < 3 or not topic_onscreen_ok or chip_delta != 1 or not parley_ok:
		failed = true
	ui._close_modal()

	failed = await _run_keep_duel_battle_checks(ui, tree, failed)
	var orphans: int = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
	var eldar_honour: int = int(Vault.characters[0].get("stats", {}).get("honour", 0))
	print("[SMOKE] Orphan Nodes: %d | Eldar Canon: %d/100" % [orphans, eldar_honour])
	if orphans > 0 or eldar_honour != 99:
		failed = true
	print("[SMOKE] RESULT: %s" % ("PASS" if not failed else "FAIL"))
	tree.quit(1 if failed else 0)

static func _run_keep_duel_battle_checks(ui: Control, tree: SceneTree, failed: bool) -> bool:
	ui._set_keep_mode(true)
	await tree.create_timer(0.45).timeout
	if ui.labels_layer.visible or ui.world_3d.visible or ui.world_3d.process_mode != Node.PROCESS_MODE_DISABLED:
		push_error("[SMOKE] FAIL: labels_layer or World3D remained active inside Keep!")
		failed = true
	ui.keep_3d.eldar.rig.update_locomotion_blend(0.65)
	if ui.keep_3d.eldar.rig._anim_tree != null and ui.keep_3d.eldar.rig._anim_tree.active:
		ui.keep_3d.eldar.rig._anim_tree.advance(0.05)
	var leg_q0: Quaternion = ui.keep_3d.eldar.rig.get_leg_bone_rotation("thigh.L")
	if ui.keep_3d.eldar.rig._anim_tree != null and ui.keep_3d.eldar.rig._anim_tree.active:
		ui.keep_3d.eldar.rig._anim_tree.advance(0.28)
	elif ui.keep_3d.eldar.rig.anim_player != null:
		ui.keep_3d.eldar.rig.anim_player.advance(0.28)
	await tree.process_frame
	var leg_q1: Quaternion = ui.keep_3d.eldar.rig.get_leg_bone_rotation("thigh.L")
	var walk_leg_rad: float = leg_q0.angle_to(leg_q1)
	var eldar_walk_arm_deg: float = ui.keep_3d.eldar.rig.get_upper_arm_angle_from_vertical_deg()
	var throne_clip: bool = ui.keep_3d.does_eldar_intersect_throne_chair()
	var furn_blocks: bool = ui.keep_3d.verify_furniture_blocks_eldar()
	var aliya_e_res: Dictionary = ui.keep_3d.verify_keep_locked_e_target_aliya()
	var aliya_e_ok: bool = bool(aliya_e_res.get("ok", false))
	var max_harbor_y_err: float = ui.world_3d.get_max_coastal_harbor_y_error()
	ui.keep_3d.eldar.rig.update_locomotion_blend(0.0)
	var keep_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var vargan_vol: float = ui.keep_3d.get_vargan_aabb_volume()
	var max_arm_deg: float = ui.keep_3d.get_courtier_max_arm_angle_deg()
	var has_stands: bool = ui.keep_3d.has_any_circular_base_stands()
	var eldar_interact: bool = ui.keep_3d.has_eldar_in_interactables()
	var keep_grip: float = ui.keep_3d.eldar.rig.measure_hand_to_weapon_distance("right")
	var keep_grip_l: float = ui.keep_3d.eldar.rig.measure_hand_to_weapon_distance("left")
	print("[SMOKE] Keep3D DC: %d | WalkLegRad: %.3f | WalkArmDeg: %.1f | ThroneClip: %s | FurnBlocks: %s | Aliya[E]OK: %s ('%s') | HarborYErr: %.2fm | Vargan vol: %.4f m3 | CourtArmDeg: %.1f | Stands: %s | EldarInteract: %s | Grip R: %.5f L: %.5f" % [keep_dc, walk_leg_rad, eldar_walk_arm_deg, str(throne_clip), str(furn_blocks), str(aliya_e_ok), str(aliya_e_res.get("opened_id", "")), max_harbor_y_err, vargan_vol, max_arm_deg, str(has_stands), str(eldar_interact), keep_grip, keep_grip_l])
	if keep_dc >= 320 or walk_leg_rad <= 0.01 or eldar_walk_arm_deg >= 25.0 or throne_clip or not furn_blocks or not aliya_e_ok or max_harbor_y_err >= 0.60 or vargan_vol <= 0.05 or max_arm_deg >= 35.0 or has_stands or eldar_interact or keep_grip >= 0.05 or keep_grip_l >= 0.05:
		push_error("[SMOKE] FAIL: Keep3D DC/WalkLeg/WalkArm/ThroneClip/FurnBlocks/Aliya[E]/HarborY/rig/vargan/stand/interact check failed!")
		failed = true

	ui._launch_duel({"opponent_name": "Marshal Cedric Ravenshield", "is_spar": true, "party_id": "", "opponent_hp": 140.0})
	await tree.create_timer(0.35).timeout
	var duel_rig_chk: Dictionary = ui.duel_3d.verify_combat_weapon_and_cape_integrity()
	var duel_rig_ok: bool = bool(duel_rig_chk.get("ok", false))
	var duel_braziers_lit: bool = ui.duel_3d.are_all_braziers_lit()
	var duel_shield_dot: float = ui.duel_3d.verify_blocking_shield_forward_dot()
	var duel_cone_pines: int = ui.duel_3d.count_cone_pine_meshes()
	ui.duel_3d.eldar.combat_state.end_block()
	var duel_strike_ok: bool = ui.duel_3d.trigger_qa_player_strike()
	var duel_parry_out: String = ui.duel_3d.trigger_qa_ai_strike_into_player_block()
	ui.duel_3d.eldar.set_first_person_mode(true)
	await tree.process_frame
	var duel_fps_vm_ok: bool = ui.duel_3d.is_fps_viewmodel_visible()
	var duel_head_culled: bool = ui.duel_3d.eldar.rig._head_hidden
	var duel_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var gold_pre: int = CampaignState.treasury_sm
	ui._on_duel_finished(true, {"opponent_name": "Test Warlord", "is_spar": false, "is_rematch": true, "party_id": "smoke_raider", "hits_landed": 5, "perfect_parries": 1, "guard_breaks": 0, "damage_dealt": 160})
	var rematch_gold_delta: int = CampaignState.treasury_sm - gold_pre
	ui._close_modal()
	var test_gold_btn := Button.new()
	UITokens.apply_gold_cta_style(test_gold_btn)
	var gold_ink: Color = test_gold_btn.get_theme_color("font_color")
	var gold_ink_luma: float = gold_ink.r * 0.299 + gold_ink.g * 0.587 + gold_ink.b * 0.114
	test_gold_btn.free()
	print("[SMOKE] Duel3D DC: %d | LitBraziers: %s | GoldInkLuma: %.3f | RigOK: %s (R=%.3fm,L=%.3fm,Blade=%.2f,ShV=%.2f,OppShV=%.2f,Cape=%.2fm) | ShieldDot: %.2f | ConePines: %d | RematchGoldDelta: %d | StrikeOK: %s | ParryOutcome: '%s' | FPSViewmodelVis: %s | HeadCulled: %s" % [duel_dc, str(duel_braziers_lit), gold_ink_luma, str(duel_rig_ok), float(duel_rig_chk.get("hand_r_dist", 9.0)), float(duel_rig_chk.get("hand_l_dist", 9.0)), float(duel_rig_chk.get("blade_dot", 0.0)), float(duel_rig_chk.get("eldar_sh_vert", 0.0)), float(duel_rig_chk.get("opp_sh_vert", 0.0)), float(duel_rig_chk.get("cape_ext", 9.0)), duel_shield_dot, duel_cone_pines, rematch_gold_delta, str(duel_strike_ok), duel_parry_out, str(duel_fps_vm_ok), str(duel_head_culled)])
	if duel_dc >= 500 or not duel_braziers_lit or gold_ink_luma >= 0.20 or not duel_rig_ok or duel_shield_dot > -0.75 or duel_cone_pines > 0 or rematch_gold_delta != 0 or not duel_strike_ok or duel_parry_out != "perfect_parry" or not duel_fps_vm_ok or not duel_head_culled:
		push_error("[SMOKE] FAIL: Milestone 2B Duel3D braziers/gold-ink/rig/shield/pines/rematch/strike/parry/FPS viewmodel/DC check failed!")
		failed = true
	ui._exit_duel()
	await tree.process_frame

	ui._set_keep_mode(false)
	ui._launch_battle("Smoke Test Vanguard", "greybridge_arch")
	var battle_braziers_lit: bool = ui.battle_3d.are_all_braziers_lit()
	var hill_err: float = ui.battle_3d.verify_hillside_terrain_grounding()
	var xbow_arm_deg: float = ui.battle_3d.get_max_crossbow_arm_angle_deg()
	var ridge_pbr_ok: bool = ui.battle_3d.is_horizon_ridge_textured_pbr()
	ui.battle_3d.issue_order("charge")
	ui.battle_hud.set_active_order("charge")
	await tree.create_timer(4.0).timeout
	ui.telemetry_overlay.visible = true
	await tree.process_frame
	var tel_overlaps_dispatch: bool = ui.telemetry_overlay.get_global_rect().intersects(ui.battle_hud.get_field_dispatch_rect())
	ui.telemetry_overlay.visible = false
	var stranded_south: int = ui.battle_3d.count_stranded_south_infantry()
	var underwater: int = ui.battle_3d.count_underwater_soldiers()
	var battle_grip: float = ui.battle_3d.get_max_socket_grip_error()
	var corpse_float: float = ui.battle_3d.get_max_corpse_float_error()
	var hero_pass_ok: bool = ui.battle_3d.verify_hero_passthrough_to_bridge_crest()
	var hero_swing_ok: bool = ui.battle_3d.trigger_qa_hero_swing_on_bridge()
	ui.battle_3d.set_hero_direct_mode(false)
	await tree.process_frame
	var draw_calls: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	print("[SMOKE] Battle t=4.0s LitBraziers: %s | HillErr: %.4fm | XbowArmDeg: %.1f | RidgePBR: %s | HeroPassOK: %s | Charge strandedSouth(z>4.5): %d | underwater: %d | HeroSwingOK: %s | max grip: %.5f m | corpse float: %.4f m | Draw Calls: %d | TelDispatchOverlap: %s | FontFile OK: %s" % [str(battle_braziers_lit), hill_err, xbow_arm_deg, str(ridge_pbr_ok), str(hero_pass_ok), stranded_south, underwater, str(hero_swing_ok), battle_grip, corpse_float, draw_calls, str(tel_overlaps_dispatch), str(UITokens.font_display() is FontFile)])
	if not battle_braziers_lit or hill_err >= 0.08 or xbow_arm_deg >= 40.0 or not ridge_pbr_ok or not hero_pass_ok or stranded_south > 0 or underwater > 0 or not hero_swing_ok or battle_grip >= 0.05 or corpse_float > 0.15 or draw_calls >= 750 or tel_overlaps_dispatch:
		failed = true

	ui._exit_battle()
	await tree.process_frame
	ui._launch_battle("Ordo-Tengir Steppe Outriders", "eastern_steppe_plain")
	await tree.create_timer(0.25).timeout
	var m2b_chk: Dictionary = ui.battle_3d.verify_mounted_and_crossbow_qa()
	ui.battle_3d.issue_move_to_flag(Vector3(4.0, 0.0, 6.0), 1)
	var flag_ok: bool = ui.battle_3d.group_anchors.has(1) and (ui.battle_3d.group_anchors[1] as Vector3).distance_to(Vector3(4.0, 0.02, 6.0)) < 0.5
	var steppe_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var party_up_ok: bool = CampaignState.promote_troop("black_banner_footman", "black_banner_halberdier", 1)
	var save_ver: int = int(CampaignState.serialize_state().get("save_version", 0))
	var save_v4_ok: bool = save_ver == CampaignState.SAVE_VERSION and save_ver >= 4
	print("[SMOKE] M2B Steppe DC: %d | Mount/Lance/BoltOK: %s | FlagOK: %s | PartyUpOK: %s | SaveV%d: %s" % [steppe_dc, str(m2b_chk.get("ok", false)), str(flag_ok), str(party_up_ok), save_ver, str(save_v4_ok)])
	if steppe_dc >= 750 or not bool(m2b_chk.get("ok", false)) or not flag_ok or not party_up_ok or not save_v4_ok:
		push_error("[SMOKE] FAIL: Milestone 2B Steppe/Mount/Lance/Crossbow/Flag/Party check failed!")
		failed = true

	ui.battle_3d.current_order = "charge"
	ui.battle_hud.set_active_order("charge")
	Events.unit_killed.emit("Smoke Test Vanguard", false, Vector3.ZERO)
	ui._exit_battle()
	await tree.create_timer(0.15).timeout
	ui._launch_battle("Second Battle Leak Check")
	await tree.create_timer(0.25).timeout
	var b2_events: int = ui.battle_hud.get_dispatch_event_count()
	var b2_order: String = ui.battle_3d.current_order
	print("[SMOKE] Battle #2 reset check -> dispatch count: %d | active order: '%s'" % [b2_events, b2_order])
	if b2_events != 0 or b2_order != "shieldwall":
		push_error("[SMOKE] FAIL: State leaked from Battle #1 into Battle #2!")
		failed = true
	ui._exit_battle()
	await tree.create_timer(0.25).timeout
	return failed

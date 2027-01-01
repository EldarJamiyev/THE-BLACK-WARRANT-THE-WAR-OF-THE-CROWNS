extends RefCounted
## MainUIOutcomes — Duel and Field Battle aftermath ledger modals & invariant checks.

static func on_duel_finished(ui: Control, victory: bool, stats: Dictionary) -> void:
	if ui.damage_numbers != null:
		ui.damage_numbers.clear_all()
	var is_spar: bool = bool(stats.get("is_spar", false))
	var is_rematch: bool = bool(stats.get("is_rematch", false))
	var pid: String = str(stats.get("party_id", ""))
	var opp_name: String = str(stats.get("opponent_name", "Challenger"))
	var awarded_gold: int = 0
	if not is_spar and not is_rematch and victory and not pid.is_empty() and not (ui._duel_claimed_party_ids as Dictionary).has(pid):
		ui._duel_claimed_party_ids[pid] = true
		if CampaignState.party_manager != null:
			CampaignState.party_manager.remove_party(pid)
		CampaignState.treasury_sm += 350
		awarded_gold = 350
		CampaignState.add_chronicle("Eldar Garamov defeated %s in single combat; the hostile column routed with zero Black Banner casualties (+350 SM)." % opp_name)
		CampaignState.state_changed.emit()

	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 12)
	sheet.add_child(vb)

	var v_lbl := Label.new()
	v_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v_lbl.text = "HONOR DUEL VICTORY" if victory else "DEFEATED IN THE RING"
	UITokens.style_display_label(v_lbl, 22, UITokens.INK_DARK if victory else UITokens.WAX_CRIMSON)
	vb.add_child(v_lbl)

	var stat_txt := Label.new()
	stat_txt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stat_txt.text = "Opponent: %s\nHits Landed: %d  ·  Perfect Parries: %d  ·  Guard Breaks: %d  ·  Damage Dealt: %d" % [
		opp_name, int(stats.get("hits_landed", 0)), int(stats.get("perfect_parries", 0)),
		int(stats.get("guard_breaks", 0)), int(stats.get("damage_dealt", 0))
	]
	UITokens.style_mono_label(stat_txt, 13, UITokens.INK_DARK)
	vb.add_child(stat_txt)

	var spoil_lbl := Label.new()
	spoil_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	spoil_lbl.text = (
		"Training Spar Complete · Zero Black Banner Casualties" if is_spar else
		("Honor Rematch Complete · 0 Additional Spoils (Warband Already Routed)" if is_rematch else
		("Hostile Warband Routed · Zero Casualties · +%d SM Spoils" % awarded_gold if victory else "Eldar Regroups with His Escort · 0 SM Spoils"))
	)
	UITokens.style_serif_label(spoil_lbl, 14, UITokens.INK_DARK, true)
	vb.add_child(spoil_lbl)

	var b_hb := HBoxContainer.new()
	b_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	b_hb.add_theme_constant_override("separation", 12)
	vb.add_child(b_hb)

	var b_rematch := Button.new()
	b_rematch.text = "Rematch (Spar)"
	b_rematch.custom_minimum_size = Vector2(160, 42)
	b_rematch.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_rematch.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	b_rematch.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_rematch.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_rematch.pressed.connect(func() -> void:
		ui._close_modal()
		var rematch_spec: Dictionary = (ui._last_duel_spec as Dictionary).duplicate(true)
		rematch_spec["is_rematch"] = true
		ui._launch_duel(rematch_spec)
	)
	b_hb.add_child(b_rematch)

	var b_ret := Button.new()
	b_ret.text = "Return to Great Hall" if bool(ui._duel_return_to_keep) else "Return to Campaign Map"
	b_ret.custom_minimum_size = Vector2(256, 44)
	UITokens.apply_gold_cta_style(b_ret, true)
	b_ret.add_theme_font_size_override("font_size", 15)
	b_ret.pressed.connect(func() -> void:
		ui._close_modal()
		ui._exit_duel()
	)
	b_hb.add_child(b_ret)

	ui._open_modal("1v1 HONOR DUEL · AFTERMATH", "BLACKTHORNE RING · SINGLE COMBAT LEDGER", sheet, true)

static func on_battle_finished(ui: Control, victory: bool, enemy_name: String, f_loss: int, e_loss: int, mvp_name: String = "Black Banner Vanguard") -> void:
	if ui.damage_numbers != null:
		ui.damage_numbers.clear_all()
	var active_pid: String = str(ui._active_battle_party_id)
	if victory and not active_pid.is_empty():
		if CampaignState.party_manager != null:
			CampaignState.party_manager.remove_party(active_pid)
		if ui.world_3d != null and ui.world_3d.has_method("get_world_party_sim"):
			var wsim: Node = ui.world_3d.get_world_party_sim()
			if wsim != null and wsim.has_method("remove_party_by_id"):
				wsim.remove_party_by_id(active_pid)
			elif wsim != null and wsim.has_method("remove_party"):
				wsim.remove_party(active_pid)
			elif wsim != null and "parties" in wsim:
				var plist: Array = wsim.get("parties") as Array
				for idx: int in range(plist.size() - 1, -1, -1):
					var pd: Dictionary = plist[idx] as Dictionary
					if str(pd.get("id", "")) == active_pid:
						plist.remove_at(idx)
	ui._active_battle_party_id = ""
	CampaignState.apply_battle_outcome(victory, enemy_name, f_loss, e_loss)
	CampaignState.hour_of_day = (CampaignState.hour_of_day + 2) % 24
	if CampaignState.hour_of_day < 2:
		CampaignState.campaign_day += 1
	CampaignState.state_changed.emit()

	var f_dep: int = maxi(1, ui.battle_3d.last_battle_deployed_f) if ui.battle_3d != null else 11
	var f_killed_v: int = clampi(f_loss, 0, f_dep)
	var f_rem: int = f_dep - f_killed_v
	var f_wounded_v: int = clampi(ui.battle_3d.last_battle_wounded_f if ui.battle_3d != null else 0, 0, f_rem)
	var e_dep: int = maxi(e_loss, ui.battle_3d.last_battle_deployed_e if ui.battle_3d != null else 10)
	assert(f_killed_v == f_dep - f_rem and f_killed_v <= f_dep)

	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 16)
	sheet.add_child(vb)

	var hdr_hb := HBoxContainer.new()
	hdr_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hdr_hb.add_theme_constant_override("separation", 14)
	vb.add_child(hdr_hb)
	var crest := TextureRect.new()
	crest.texture = UITokens.icon("garamov_crest")
	crest.custom_minimum_size = Vector2(44, 50)
	crest.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hdr_hb.add_child(crest)
	var verdict := Label.new()
	verdict.text = "FIELD VICTORY AT GREYBRIDGE CROSSING" if victory else "TACTICAL WITHDRAWAL TO BLACKTHORNE"
	UITokens.style_display_label(verdict, 23, UITokens.INK_DARK)
	hdr_hb.add_child(verdict)

	var forces_hb := HBoxContainer.new()
	forces_hb.add_theme_constant_override("separation", 14)
	vb.add_child(forces_hb)
	for fcard_spec: Array in [
		["THE BLACK BANNER", "Eldar Garamov · South Arch", "Deployed: %d Sworn Vanguard  ·  Remaining: %d\nKilled: %d  ·  Wounded: %d\nActive Host: %d / %d" % [f_dep, f_rem, f_killed_v, f_wounded_v, CampaignState.black_banner_active, CampaignState.black_banner_sworn], UITokens.BRASS_BRIGHT],
		[enemy_name.to_upper(), "Northern Assault Column", "Deployed: %d Hostile Vanguard\nRouted / Fallen: %d men\nStatus: %s" % [e_dep, e_loss, "BROKEN" if victory else "CONTESTED"], Color(0.92, 0.54, 0.50)]
	]:
		var fc := PanelContainer.new()
		fc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		fc.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
		forces_hb.add_child(fc)
		var fvb := VBoxContainer.new()
		fvb.add_theme_constant_override("separation", 6)
		fc.add_child(fvb)
		var ft := Label.new()
		ft.text = str(fcard_spec[0])
		UITokens.style_display_label(ft, 15, fcard_spec[3] as Color)
		fvb.add_child(ft)
		var fs := Label.new()
		fs.text = str(fcard_spec[1])
		UITokens.style_ui_label(fs, 12, Color("#C8B79A"))
		fvb.add_child(fs)
		var fb := Label.new()
		fb.text = str(fcard_spec[2])
		UITokens.style_mono_label(fb, 13, Color("#E8DFCE"))
		fvb.add_child(fb)

	var spoils_card := PanelContainer.new()
	spoils_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	vb.add_child(spoils_card)
	var sp_d: Dictionary = CampaignState.last_battle_spoils
	var slbl := Label.new()
	slbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	slbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	slbl.text = ("Spoils: +%d SM  ·  +%d Troop XP (%d Ready in [P] Party)  ·  %d Prisoners Captured  ·  MVP: %s" % [int(sp_d.get("loot_sm", 1500)), int(sp_d.get("xp_gained", 240)), int(sp_d.get("ready_upgrade", 2)), int(sp_d.get("prisoners", 2)), mvp_name] if victory else "Vanguard Regroups at Blackthorne Keep  ·  0 SM Spoils  ·  Chronicle Updated (%s)" % CampaignState.get_date_label())
	UITokens.style_serif_label(slbl, 14, UITokens.INK_DARK)
	spoils_card.add_child(slbl)

	var btn_return := Button.new()
	btn_return.text = "Return to Campaign Map"
	btn_return.custom_minimum_size = Vector2(320, 46)
	btn_return.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	UITokens.apply_gold_cta_style(btn_return, true)
	btn_return.add_theme_font_size_override("font_size", 15)
	btn_return.pressed.connect(func() -> void:
		ui._close_modal()
		ui._exit_battle()
	)
	vb.add_child(btn_return)

	ui._open_modal("BATTLE AFTERMATH · VICTORY" if victory else "BATTLE AFTERMATH · WITHDRAWAL", "GREYBRIDGE CROSSING · FIELD CASUALTY & SPOILS LEDGER", sheet, true)

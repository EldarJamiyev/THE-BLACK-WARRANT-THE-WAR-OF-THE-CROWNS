extends RefCounted
## MainUIModals — Road Encounter, Frontier Dispatch, Halvar Reckoning Archive & Cedric Marshal modals.

static func open_party_encounter_modal(ui: Control, party: Dictionary, force_open: bool = false) -> void:
	if not force_open and (not ui.campaign_hud.visible or ui.modal_backdrop.visible or bool(ui._automated_run)):
		return
	ui._active_encounter_fight_btn = null
	CampaignState.set_speed(0)
	var pid: String = str(party.get("id", ""))
	var pname: String = str(party.get("name", "Traveling Party"))
	var kind: String = str(party.get("kind", "patrol"))
	var faction: String = str(party.get("faction", kind))
	var disposition: String = str(party.get("disposition", "neutral"))
	var enc_biome_override: String = str(party.get("biome_id", ""))
	var hostile: bool = bool(party.get("is_hostile", party.get("hostile", false)))
	var strength: int = int(party.get("strength", 40))

	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 14)
	sheet.add_child(vb)

	var title_l := Label.new()
	title_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_l.text = ("%s · HOSTILE INTERCEPT" % pname.to_upper()) if hostile else ("%s · ROAD PARLEY" % pname.to_upper())
	UITokens.style_display_label(title_l, 19, UITokens.WAX_CRIMSON if hostile else UITokens.INK_DARK)
	vb.add_child(title_l)

	var desc := Label.new()
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD
	desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc.text = (
		"Eldar Garamov reins Mortuus to a halt as %s (%d armed men) blocks the surveyed road ahead. The Black Banner awaits your order." % [pname, strength]
		if hostile else
		"Eldar Garamov's outriders hail %s (%d men · %s · %s) along the northern highway. Choose how the Black Banner responds." % [pname, strength, faction.capitalize(), disposition.capitalize()]
	)
	UITokens.style_serif_label(desc, 15, UITokens.INK_DARK)
	vb.add_child(desc)

	var btn_hb := HBoxContainer.new()
	btn_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hb.add_theme_constant_override("separation", 10)
	vb.add_child(btn_hb)

	if hostile:
		var b_fight := Button.new()
		ui._active_encounter_fight_btn = b_fight
		b_fight.text = "Engage in 3D Battle"
		b_fight.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
		b_fight.focus_mode = Control.FOCUS_NONE
		b_fight.custom_minimum_size = Vector2(168, 42)
		b_fight.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		b_fight.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
		b_fight.add_theme_stylebox_override("pressed", UITokens.make_crimson_button_style())
		b_fight.add_theme_color_override("font_color", Color("#FFF8EA"))
		b_fight.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		b_fight.add_theme_color_override("font_pressed_color", Color("#FFF8EA"))
		b_fight.pressed.connect(func() -> void:
			if CampaignState.party_manager != null:
				CampaignState.party_manager.set_party_cooldown(pid, 24.0)
			ui._active_battle_party_id = pid
			ui._active_encounter_fight_btn = null
			ui._close_modal()
			var enc_biome: String = enc_biome_override if not enc_biome_override.is_empty() else ui.battle_3d.resolve_biome_for_encounter(pname, CampaignState.player_location_id, true)
			ui._launch_battle(pname, enc_biome)
		)
		btn_hb.add_child(b_fight)

		var b_duel := Button.new()
		b_duel.text = "1v1 Honor Duel"
		b_duel.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
		b_duel.focus_mode = Control.FOCUS_NONE
		b_duel.custom_minimum_size = Vector2(146, 42)
		b_duel.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_BRIGHT, 2))
		b_duel.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.24, 0.19, 0.14, 0.98), UITokens.BRASS_BRIGHT, 2))
		b_duel.add_theme_color_override("font_color", Color("#FFF6E0"))
		b_duel.add_theme_color_override("font_hover_color", UITokens.BRASS_BRIGHT)
		b_duel.pressed.connect(func() -> void:
			ui._active_encounter_fight_btn = null
			ui._close_modal()
			ui._launch_duel({
				"opponent_name": "%s Warlord" % pname,
				"is_spar": false,
				"party_id": pid,
				"opponent_hp": 160.0
			})
		)
		btn_hb.add_child(b_duel)

		var b_yield := Button.new()
		b_yield.text = "Demand Surrender"
		b_yield.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
		b_yield.custom_minimum_size = Vector2(158, 42)
		UITokens.apply_gold_cta_style(b_yield)
		b_yield.pressed.connect(func() -> void:
			CampaignState.resolve_world_encounter(pid, "parley_yield")
			ui._close_modal()
		)
		btn_hb.add_child(b_yield)
	else:
		var b_trade := Button.new()
		b_trade.text = "Escort & Acquire Grain (+120 t · 450 SM)" if kind == "caravan" else "Escort & Inspect Column"
		b_trade.custom_minimum_size = Vector2(250, 42)
		UITokens.apply_gold_cta_style(b_trade)
		b_trade.pressed.connect(func() -> void:
			CampaignState.resolve_world_encounter(pid, "escort_trade")
			ui._close_modal()
		)
		btn_hb.add_child(b_trade)

		var b_intel := Button.new()
		b_intel.text = "Gather Road Intelligence"
		b_intel.custom_minimum_size = Vector2(198, 42)
		b_intel.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
		b_intel.add_theme_color_override("font_color", Color("#F5ECD8"))
		b_intel.pressed.connect(func() -> void:
			CampaignState.resolve_world_encounter(pid, "intel")
			ui._close_modal()
		)
		btn_hb.add_child(b_intel)

	var b_ride := Button.new()
	b_ride.text = "Break Contact & Ride On" if hostile else "Bid Safe Passage"
	b_ride.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	b_ride.focus_mode = Control.FOCUS_NONE
	b_ride.custom_minimum_size = Vector2(204, 42)
	b_ride.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	b_ride.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.22, 0.175, 0.135, 0.98), UITokens.BRASS_BRIGHT, 1))
	b_ride.add_theme_stylebox_override("pressed", UITokens.make_button_style(Color(0.15, 0.12, 0.09, 1.0), UITokens.BRASS, 1))
	b_ride.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_ride.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_ride.add_theme_color_override("font_pressed_color", Color("#FFF8EA"))
	b_ride.add_theme_color_override("font_focus_color", Color("#FFF8EA"))
	b_ride.add_theme_color_override("font_hover_pressed_color", Color("#FFFFFF"))
	b_ride.pressed.connect(func() -> void:
		CampaignState.resolve_world_encounter(pid, "evade")
		ui._close_modal()
	)
	btn_hb.add_child(b_ride)

	ui._open_modal("ROAD ENCOUNTER · LIVING WORLD", "%s · %s" % [pname.to_upper(), CampaignState.get_date_label().to_upper()], sheet, true)

static func open_dispatch_modal(ui: Control, dispatch: Dictionary) -> void:
	if not ui.campaign_hud.visible:
		return
	var sheet := PanelContainer.new()
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 18)
	sheet.add_child(vb)

	var seal := TextureRect.new()
	seal.texture = UITokens.icon("wax_seal")
	seal.custom_minimum_size = Vector2(54, 54)
	seal.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	seal.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	vb.add_child(seal)

	var body := Label.new()
	body.text = str(dispatch.get("body", ""))
	body.autowrap_mode = TextServer.AUTOWRAP_WORD
	body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_serif_label(body, 18, UITokens.INK_DARK)
	vb.add_child(body)

	var choices: Array = dispatch.get("choices", []) as Array
	for idx: int in range(choices.size()):
		var ch: Dictionary = choices[idx] as Dictionary
		var btn := Button.new()
		btn.text = str(ch.get("label", "Seal Decree"))
		btn.custom_minimum_size = Vector2(520, 46)
		btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		var required_sm: int = int(ch.get("required_sm", 0))
		var required_grain: int = int(ch.get("required_grain", 0))
		var required_evidence: int = int(ch.get("required_evidence", 0))
		var current_evidence: int = int(CampaignState.halvar_reckoning.get("evidence_fragments", 0))
		btn.disabled = CampaignState.treasury_sm < required_sm or CampaignState.winter_grain_t < required_grain or current_evidence < required_evidence
		if btn.disabled:
			btn.tooltip_text = "Insufficient resources or verified evidence for this choice."
		UITokens.apply_dilemma_button_style(btn, idx == 0)
		btn.add_theme_font_size_override("font_size", 15)
		btn.pressed.connect(func() -> void:
			CampaignState.resolve_dispatch_choice(ch)
			ui._close_modal()
		)
		vb.add_child(btn)
	ui._open_modal(str(dispatch.get("title", "FRONTIER DISPATCH")), str(dispatch.get("subtitle", "SEALED BY THE BLACK WARRANT")), sheet, true)

static func open_halvar_reckoning_screen(ui: Control) -> void:
	var reckoning: Dictionary = CampaignState.halvar_reckoning
	var sheet := PanelContainer.new()
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 12)
	sheet.add_child(root)

	var hero_row := HBoxContainer.new()
	hero_row.add_theme_constant_override("separation", 18)
	root.add_child(hero_row)
	var portrait_frame := PanelContainer.new()
	portrait_frame.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	hero_row.add_child(portrait_frame)
	var portrait := TextureRect.new()
	portrait.texture = Vault.load_art_texture("assets/art/characters/Halvar Garamov, The Ash-Reaver, Paternal Uncle of Eldar Garamov, Former Frost-Vanguard Scout-Captain, and Outlaw Commander of The Unpardoned..png")
	portrait.custom_minimum_size = Vector2(132, 176)
	portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	portrait_frame.add_child(portrait)

	var identity := VBoxContainer.new()
	identity.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_theme_constant_override("separation", 7)
	hero_row.add_child(identity)
	var name_label := Label.new()
	name_label.text = "HALVAR GARAMOV · THE ASH-REAVER"
	UITokens.style_display_label(name_label, 24, UITokens.INK_DARK)
	identity.add_child(name_label)
	var stage: int = int(reckoning.get("stage", 0))
	var started: bool = bool(reckoning.get("started", false))
	var status_label := Label.new()
	if started and stage < 7:
		status_label.text = "PRE-OPENING STORY ARCHIVE · CLOSED AT CAMPAIGN DAY 1"
	elif stage >= 7:
		status_label.text = "PRE-OPENING STORY ARCHIVE · OUTCOME DEPENDS ON ESTABLISHED CANON"
	else:
		status_label.text = "PRE-OPENING STORY ARCHIVE · UNRESOLVED BRANCHES REMAIN UNRESOLVED"
	UITokens.style_serif_label(status_label, 13, UITokens.PROMO_AMBER, true)
	identity.add_child(status_label)
	var overview := Label.new()
	overview.text = "The Ice-and-Blood Reckoning is pre-Campaign Day 1 story material. Halvar and the fifteen-person Unpardoned remain independent outside the surveyed Domain; Eldar's assistance is covert, voluntary and never a command over his uncle. No authored dispatch follows Aldric's death."
	overview.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(overview, 15, UITokens.INK_MUTED)
	identity.add_child(overview)
	var next_event := Label.new()
	if stage < 7 and started:
		next_event.text = "TIMELINE: Seven movements before Campaign Day 1; exact historical dates remain unassigned."
	elif stage < 7:
		next_event.text = "TIMELINE: Seven movements before Campaign Day 1; no post-opening dispatch."
	else:
		next_event.text = "BRANCH RECORD: %s · HISTORICAL CHOICE ONLY" % str(reckoning.get("path", "unresolved")).replace("_", " ").to_upper()
	UITokens.style_serif_label(next_event, 13, UITokens.INK_DARK, true)
	identity.add_child(next_event)

	var divider := ColorRect.new()
	divider.color = UITokens.BRASS_MUTED
	divider.custom_minimum_size = Vector2(0, 1)
	root.add_child(divider)
	var metrics := GridContainer.new()
	metrics.columns = 3
	metrics.add_theme_constant_override("h_separation", 8)
	metrics.add_theme_constant_override("v_separation", 8)
	root.add_child(metrics)
	for metric: Variant in [
		["TRAIL QUALITY", str(reckoning.get("trail_quality", 0)) + " / 10"],
		["EVIDENCE", str(reckoning.get("evidence_fragments", 0)) + " fragments"],
		["SOURCE EXPOSURE", str(reckoning.get("source_exposure", 0)) + " / 10"],
		["PATRON PRESSURE", str(reckoning.get("patron_pressure", 0)) + " / 10"],
		["WITNESS SAFETY", str(reckoning.get("witness_safety", 0)) + " / 10"],
		["ROVAN TENSION", str(reckoning.get("rovan_tension", 0)) + " / 5"]
	]:
		var pair: Array = metric as Array
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		metrics.add_child(card)
		var card_vb := VBoxContainer.new()
		card_vb.add_theme_constant_override("separation", 4)
		card.add_child(card_vb)
		var metric_label := Label.new()
		metric_label.text = str(pair[0])
		UITokens.style_serif_label(metric_label, 10, UITokens.INK_MUTED, true)
		card_vb.add_child(metric_label)
		var metric_value := Label.new()
		metric_value.text = str(pair[1])
		UITokens.style_serif_label(metric_value, 17, UITokens.INK_DARK)
		card_vb.add_child(metric_value)

	var status_panel := PanelContainer.new()
	status_panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	root.add_child(status_panel)
	var status_vb := VBoxContainer.new()
	status_vb.add_theme_constant_override("separation", 5)
	status_panel.add_child(status_vb)
	for line_txt: String in [
		"HALVAR: %s · TREATMENT %s" % ["WOUNDED" if bool(reckoning.get("halvar_wounded", false)) else "NO NEW WOUND RECORDED", str(reckoning.get("halvar_treatment", "untreated")).replace("_", " ").to_upper()],
		"BASTIAN HARROW: %s · %s" % ["ALIVE" if bool(reckoning.get("harrow_alive", true)) else "DEAD", str(reckoning.get("harrow_condition", "uninjured")).replace("_", " ").to_upper()],
		"BITTERGLASS WARDEN: %s · IDENTITY UNDISCLOSED" % str(reckoning.get("warden_status", "concealed")).replace("_", " ").to_upper(),
		"THE UNPARDONED: %d FIT · %d WOUNDED · %d SEPARATED · %d DEAD (15 TOTAL)" % [int(reckoning.get("band_fit", 15)), int(reckoning.get("band_wounded", 0)), int(reckoning.get("band_separated", 0)), int(reckoning.get("band_dead", 0))]
	]:
		var sl := Label.new()
		sl.text = line_txt
		sl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(sl, 13, UITokens.INK_DARK, true)
		status_vb.add_child(sl)
	var boundary_label := Label.new()
	boundary_label.text = "BOUNDARY: WOLFHAVEN — RIMEGARD · NO DOMAIN ENTRY · NO OFFICIAL FORCE COUNT"
	UITokens.style_serif_label(boundary_label, 11, UITokens.INK_MUTED, true)
	status_vb.add_child(boundary_label)

	var history_title := Label.new()
	history_title.text = "SEALED CHRONICLE · DECISIONS REMEMBERED"
	UITokens.style_serif_label(history_title, 14, UITokens.INK_DARK, true)
	root.add_child(history_title)
	var history: Array = reckoning.get("resolved_events", []) as Array
	if history.is_empty():
		var empty_label := Label.new()
		empty_label.text = "The authored branches remain conditional. No post-opening report or dispatch occurs; the playable campaign begins at this boundary."
		empty_label.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(empty_label, 13, UITokens.INK_MUTED)
		root.add_child(empty_label)
	else:
		for event_v: Variant in history:
			if typeof(event_v) != TYPE_DICTIONARY:
				continue
			var event: Dictionary = event_v as Dictionary
			var event_line := Label.new()
			event_line.text = "PRE-OPENING · %s · %s" % [CampaignState.get_halvar_reckoning_stage_name(int(event.get("stage", 0))).to_upper(), str(event.get("choice", "")).replace("_", " ").to_upper()]
			event_line.autowrap_mode = TextServer.AUTOWRAP_WORD
			UITokens.style_serif_label(event_line, 11, UITokens.INK_MUTED)
			root.add_child(event_line)
	ui._open_modal("THE ICE-AND-BLOOD RECKONING", "HALVAR GARAMOV · THE UNPARDONED · WOLFHAVEN–RIMEGARD", sheet)

static func open_cedric_choice_modal(ui: Control) -> void:
	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 14)
	sheet.add_child(vb)

	var tl := Label.new()
	tl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tl.text = "MARSHAL CEDRIC RAVENSHIELD"
	UITokens.style_display_label(tl, 20, UITokens.INK_DARK)
	vb.add_child(tl)

	var desc := Label.new()
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD
	desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc.text = "\"My Lord Duke — shall we review the Black Banner ledgers in council, or step into the courtyard ring to test steel with blunted edges?\""
	UITokens.style_serif_label(desc, 15, UITokens.INK_DARK, true)
	vb.add_child(desc)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 12)
	vb.add_child(hb)

	var b_spar := Button.new()
	b_spar.text = "Challenge to 1v1 Honor Spar"
	b_spar.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	b_spar.custom_minimum_size = Vector2(240, 44)
	b_spar.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_spar.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_spar.pressed.connect(func() -> void:
		ui._close_modal()
		ui._launch_duel({
			"opponent_id": "cedric_ravenshield",
			"opponent_name": "Marshal Cedric Ravenshield",
			"opponent_glb": Vault.get_character_glb("cedric_ravenshield"),
			"is_spar": true,
			"party_id": "",
			"opponent_hp": 140.0
		})
	)
	hb.add_child(b_spar)

	var b_parley := Button.new()
	b_parley.text = "Hold Council Parley"
	b_parley.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	b_parley.custom_minimum_size = Vector2(190, 44)
	UITokens.apply_gold_cta_style(b_parley)
	b_parley.pressed.connect(func() -> void:
		ui._close_modal()
		ui._open_court_screen("cedric_ravenshield")
	)
	hb.add_child(b_parley)

	ui._open_modal("BLACKTHORNE MARSHAL · AUDIENCE OR SPAR", "ZERO CASUALTIES · COURTYARD HONOR RING", sheet, true)

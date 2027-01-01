extends RefCounted
## DomainOverviewBuilder — Renders Garamov Domain overview, 5-stratum Deep Reach, Watch Stations & Academy.

static func build(panel: VBoxContainer, content_box: VBoxContainer) -> void:
	var stats_hb := HBoxContainer.new()
	stats_hb.add_theme_constant_override("separation", 12)
	content_box.add_child(stats_hb)

	for t: Variant in [
		["war_table", "GARAMOV REALM", "18,240 km²"],
		["atlas", "CLOSED FRONTIER", "565 km · 31 Watch"],
		["supply", "WINTER GRAIN", "%s t" % UITokens.format_int(CampaignState.winter_grain_t)],
		["treasury", "TREASURY", "%s SM" % UITokens.format_int(CampaignState.treasury_sm)]
	]:
		var a: Array = t as Array
		var card := PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
		stats_hb.add_child(card)
		var sb := StatBlock.new()
		card.add_child(sb)
		sb.configure(str(a[0]), str(a[1]), str(a[2]), false)

	var vellum := PanelContainer.new()
	vellum.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	content_box.add_child(vellum)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	vellum.add_child(vb)

	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE DEEP REACH · FIVE ENGINEERING STRATA", "LAWFUL WRIT OF ELDAR GARAMOV & KORVIN VARGA · ZERO DOMAIN SURFACE ENTRANCES", true)

	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 16)
	vb.add_child(split)

	var left_vb := VBoxContainer.new()
	left_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_vb.size_flags_stretch_ratio = 1.12
	left_vb.add_theme_constant_override("separation", 7)
	split.add_child(left_vb)

	var names: Array[String] = [
		"Stratum I — Upper Stone Galleries",
		"Stratum II — Cistern & Drainage Conduits",
		"Stratum III — Ironvein Ore Veins",
		"Stratum IV — Deep Geothermal Vaults",
		"Stratum V — Sealed Northern Approaches (Widow's Notch Closed)"
	]
	var romans: Array[String] = ["I", "II", "III", "IV", "V"]
	for i: int in range(names.size()):
		var pct_val: int = int(CampaignState.deep_reach_survey_pct[i])
		var row_card := PanelContainer.new()
		row_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		left_vb.add_child(row_card)

		var rhb := HBoxContainer.new()
		rhb.add_theme_constant_override("separation", 12)
		row_card.add_child(rhb)

		var med := TextureRect.new()
		med.texture = UITokens.icon("roman_%d" % (i + 1))
		med.custom_minimum_size = Vector2(38, 38)
		med.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		med.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var rlbl := Label.new()
		rlbl.text = romans[i]
		rlbl.set_anchors_preset(Control.PRESET_FULL_RECT)
		rlbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		rlbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		UITokens.style_display_label(rlbl, 14, UITokens.BRASS_BRIGHT)
		med.add_child(rlbl)
		rhb.add_child(med)

		var mid_vb := VBoxContainer.new()
		mid_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		mid_vb.add_theme_constant_override("separation", 3)
		rhb.add_child(mid_vb)

		var l := Label.new()
		l.text = names[i]
		UITokens.style_serif_label(l, 14, UITokens.INK_DARK)
		mid_vb.add_child(l)

		var bar_hb := HBoxContainer.new()
		bar_hb.add_theme_constant_override("separation", 8)
		mid_vb.add_child(bar_hb)
		bar_hb.add_child(UITokens.make_brass_progress_bar(float(pct_val)))

		var pct_lbl := Label.new()
		pct_lbl.text = "%d%%" % pct_val
		pct_lbl.custom_minimum_size = Vector2(40, 0)
		UITokens.style_mono_label(pct_lbl, 13, UITokens.INK_DARK)
		bar_hb.add_child(pct_lbl)

		var b := Button.new()
		b.text = "Survey (600 SM)"
		b.custom_minimum_size = Vector2(126, 32)
		b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
		b.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
		b.add_theme_color_override("font_color", Color("#F5ECD8"))
		b.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		var idx_cap: int = i
		b.pressed.connect(func() -> void:
			CampaignState.fund_deep_reach_survey(idx_cap)
			panel.show_domain()
		)
		rhb.add_child(b)

	var right_vb := VBoxContainer.new()
	right_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_vb.size_flags_stretch_ratio = 0.92
	right_vb.add_theme_constant_override("separation", 8)
	split.add_child(right_vb)

	var cut_frame := PanelContainer.new()
	cut_frame.custom_minimum_size = Vector2(0, 175)
	cut_frame.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cut_frame.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	right_vb.add_child(cut_frame)

	var cut_tex := TextureRect.new()
	cut_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	cut_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var cut_res: String = "res://assets/ui/deep_reach_cutaway.png"
	if ResourceLoader.exists(cut_res):
		cut_tex.texture = ResourceLoader.load(cut_res) as Texture2D
	else:
		var abs_p: String = ProjectSettings.globalize_path(cut_res)
		if FileAccess.file_exists(abs_p):
			var im := Image.new()
			if im.load(abs_p) == OK:
				cut_tex.texture = ImageTexture.create_from_image(im)
	cut_frame.add_child(cut_tex)

	var inst_hb := HBoxContainer.new()
	inst_hb.size_flags_vertical = Control.SIZE_SHRINK_END
	inst_hb.custom_minimum_size = Vector2(0, 92)
	inst_hb.add_theme_constant_override("separation", 8)
	right_vb.add_child(inst_hb)

	var watch_ready: int = int(CampaignState.get("watch_station_readiness")) if CampaignState.get("watch_station_readiness") != null else 92
	var watch_card := PanelContainer.new()
	watch_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	watch_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	inst_hb.add_child(watch_card)
	var wv := VBoxContainer.new()
	wv.add_theme_constant_override("separation", 4)
	watch_card.add_child(wv)
	var wl := Label.new()
	wl.text = "31 WATCH STATIONS · %d%%" % watch_ready
	UITokens.style_ui_label(wl, 11, UITokens.INK_DARK)
	wv.add_child(wl)
	wv.add_child(UITokens.make_brass_progress_bar(float(watch_ready)))
	var wb := Button.new()
	wb.text = "Reinforce Watch (650 SM)"
	wb.add_theme_font_size_override("font_size", 12)
	wb.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	wb.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
	wb.add_theme_color_override("font_color", Color("#FFF8EA"))
	wb.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	wb.pressed.connect(func() -> void:
		if CampaignState.has_method("reinforce_watch_stations"):
			CampaignState.call("reinforce_watch_stations")
		panel.show_domain()
	)
	wv.add_child(wb)

	var acad_lvl: int = int(CampaignState.get("academy_training_level")) if CampaignState.get("academy_training_level") != null else 1
	var acad_card := PanelContainer.new()
	acad_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	acad_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	inst_hb.add_child(acad_card)
	var av := VBoxContainer.new()
	av.add_theme_constant_override("separation", 4)
	acad_card.add_child(av)
	var al := Label.new()
	al.text = "BLACKTHORNE ACADEMY · TIER %d" % acad_lvl
	UITokens.style_ui_label(al, 11, UITokens.INK_DARK)
	av.add_child(al)
	var asub := Label.new()
	asub.text = "Master Edran Thalen"
	UITokens.style_serif_label(asub, 11, Color("#3A2E24"), true)
	av.add_child(asub)
	var ab := Button.new()
	ab.text = "Officer Drill (550 SM)"
	ab.add_theme_font_size_override("font_size", 12)
	ab.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	ab.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
	ab.add_theme_color_override("font_color", Color("#FFF8EA"))
	ab.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	ab.pressed.connect(func() -> void:
		if CampaignState.has_method("commission_academy_drill"):
			CampaignState.call("commission_academy_drill")
		panel.show_domain()
	)
	av.add_child(ab)

	var sep_rule := ColorRect.new()
	sep_rule.color = UITokens.BRASS_MUTED
	sep_rule.custom_minimum_size = Vector2(0, 1)
	vb.add_child(sep_rule)

	var foot := HBoxContainer.new()
	foot.custom_minimum_size = Vector2(0, 42)
	foot.size_flags_vertical = Control.SIZE_SHRINK_END
	foot.add_theme_constant_override("separation", 10)
	vb.add_child(foot)

	var s_ic := TextureRect.new()
	s_ic.texture = UITokens.icon("supply")
	s_ic.modulate = UITokens.INK_DARK
	s_ic.custom_minimum_size = Vector2(20, 20)
	s_ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	s_ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	foot.add_child(s_ic)

	var sup_lbl := Label.new()
	sup_lbl.text = "SUPPLY STATUS: OPERATIONAL · GOLDMERE SUPPLY ROUTE SECURED"
	sup_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sup_lbl.clip_text = true
	sup_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	UITokens.style_ui_label(sup_lbl, 12, UITokens.INK_DARK)
	foot.add_child(sup_lbl)

	var b_council := Button.new()
	b_council.text = "Kingdom Council (20 Laws)"
	UITokens.apply_dilemma_button_style(b_council, false)
	b_council.pressed.connect(func() -> void:
		panel._clear()
		content_box.add_child(KingdomCouncilUI.new())
	)
	foot.add_child(b_council)

	var b_dynasty := Button.new()
	b_dynasty.text = "House Dynasty"
	UITokens.apply_dilemma_button_style(b_dynasty, false)
	b_dynasty.pressed.connect(func() -> void:
		panel._clear()
		content_box.add_child(DynastyTreeUI.new())
	)
	foot.add_child(b_dynasty)

	var b_grain := Button.new()
	b_grain.text = "  Procure Goldmere Grain Convoy (+320 t · 1,200 SM)"
	b_grain.icon = UITokens.icon("supply")
	b_grain.add_theme_font_size_override("font_size", 13)
	b_grain.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_grain.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	b_grain.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_grain.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_grain.pressed.connect(func() -> void:
		CampaignState.procure_winter_grain()
		panel.show_domain()
	)
	foot.add_child(b_grain)

class_name DomainCrownsPanel
extends VBoxContainer
## DomainCrownsPanel — Crafted Royal Ledger matching domain.jpeg:
## Top: 4 Dark-Slate Metric Cards | Bottom: Aged Vellum Sheet with Octagonal Roman Medallions (I-V),
## Hammered-Brass Progress Bars, Sepia Architectural Deep Reach Cutaway & Grain Convoy Footer.

var _content_box: VBoxContainer

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)
	_content_box = VBoxContainer.new()
	_content_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_box.add_theme_constant_override("separation", 14)
	add_child(_content_box)

func show_domain() -> void:
	_clear()
	# Top 4 Dark-Slate Brass-Bordered Metric Cards
	var stats_hb := HBoxContainer.new()
	stats_hb.add_theme_constant_override("separation", 12)
	_content_box.add_child(stats_hb)

	var tiles: Array = [
		["war_table", "GARAMOV REALM", "18,240 km²"],
		["atlas", "CLOSED FRONTIER", "565 km · 31 Watch"],
		["supply", "WINTER GRAIN", "%s t" % UITokens.format_int(CampaignState.winter_grain_t)],
		["treasury", "TREASURY", "%s SM" % UITokens.format_int(CampaignState.treasury_sm)]
	]
	for t: Variant in tiles:
		var a: Array = t as Array
		var card := PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
		stats_hb.add_child(card)
		var sb := StatBlock.new()
		card.add_child(sb)
		sb.configure(str(a[0]), str(a[1]), str(a[2]), false)

	# Full-Width Aged Vellum Sheet (matching domain.jpeg)
	var vellum := PanelContainer.new()
	vellum.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	_content_box.add_child(vellum)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	vellum.add_child(vb)

	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE DEEP REACH · FIVE ENGINEERING STRATA", "LAWFUL WRIT OF ELDAR GARAMOV & KORVIN VARGA · ZERO DOMAIN SURFACE ENTRANCES", true)

	# 2-Column Body: Left = 5 Stratum Cards | Right = Engraved Architectural Cutaway
	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 18)
	vb.add_child(split)

	var left_vb := VBoxContainer.new()
	left_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_vb.size_flags_stretch_ratio = 1.12
	left_vb.add_theme_constant_override("separation", 8)
	split.add_child(left_vb)

	var names: Array[String] = [
		"Stratum I — Upper Stone Galleries",
		"Stratum II — Cistern & Drainage Conduits",
		"Stratum III — Ironvein Ore Veins",
		"Stratum IV — Deep Geothermal Vaults",
		"Stratum V — Sealed Northern Approaches (Widow's Notch Closed)"
	]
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
		med.custom_minimum_size = Vector2(40, 40)
		med.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		med.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var romans: Array[String] = ["I", "II", "III", "IV", "V"]
		var rlbl := Label.new()
		rlbl.text = romans[i]
		rlbl.set_anchors_preset(Control.PRESET_FULL_RECT)
		rlbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		rlbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		UITokens.style_display_label(rlbl, 15, UITokens.BRASS_BRIGHT)
		med.add_child(rlbl)
		rhb.add_child(med)

		var mid_vb := VBoxContainer.new()
		mid_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		mid_vb.add_theme_constant_override("separation", 4)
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
		b.custom_minimum_size = Vector2(126, 34)
		var idx_cap: int = i
		b.pressed.connect(func() -> void:
			CampaignState.fund_deep_reach_survey(idx_cap)
			show_domain()
		)
		rhb.add_child(b)

	# Right Column: Brass-Framed Deep Reach Architectural Ink Cutaway
	var cut_frame := PanelContainer.new()
	cut_frame.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cut_frame.size_flags_stretch_ratio = 0.92
	cut_frame.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	split.add_child(cut_frame)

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

	# Bottom Supply Status + Wax Crimson Grain Convoy CTA
	var foot := HBoxContainer.new()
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
	UITokens.style_ui_label(sup_lbl, 12, UITokens.INK_MUTED)
	foot.add_child(sup_lbl)

	var b_grain := Button.new()
	b_grain.text = "  Procure Goldmere Grain Convoy (+320 t · 1,200 SM)"
	b_grain.icon = UITokens.icon("supply")
	b_grain.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_grain.pressed.connect(func() -> void:
		CampaignState.procure_winter_grain()
		show_domain()
	)
	foot.add_child(b_grain)

func show_crowns() -> void:
	_clear()
	var vellum := PanelContainer.new()
	vellum.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	_content_box.add_child(vellum)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	vellum.add_child(vb)

	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE SEVEN ELECTORS OF VALEDORN", "PLEDGED: %d / %d  ·  4 REQUIRED FOR LAWFUL HIGH THRONE ASCENSION" % [CampaignState.electors_pledged, CampaignState.electors_total], true)

	for eid_v: Variant in CampaignState.elector_standings.keys():
		var eid: String = str(eid_v)
		var rec: Dictionary = CampaignState.elector_standings[eid] as Dictionary
		var pledged: bool = bool(rec.get("pledged", false))
		var standing: int = int(rec.get("standing", 50))
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		vb.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)
		card.add_child(row)

		var l := Label.new()
		l.text = str(rec.get("name", eid))
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITokens.style_serif_label(l, 16, UITokens.INK_DARK)
		row.add_child(l)

		var bar: ProgressBar = UITokens.make_brass_progress_bar(float(standing))
		bar.custom_minimum_size = Vector2(180, 10)
		bar.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(bar)

		var st_lbl := Label.new()
		st_lbl.text = "%d/100 · %s" % [standing, "PLEDGED" if pledged else "UNDECIDED"]
		st_lbl.custom_minimum_size = Vector2(170, 0)
		UITokens.style_mono_label(st_lbl, 13, UITokens.STATUS_READY if pledged else UITokens.WAX_CRIMSON)
		row.add_child(st_lbl)

		if not pledged:
			var b := Button.new()
			b.text = "Dispatch Envoy (800 SM)"
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			b.pressed.connect(func() -> void:
				CampaignState.dispatch_elector_envoy(eid)
				show_crowns()
			)
			row.add_child(b)

func _clear() -> void:
	for c: Node in _content_box.get_children():
		c.queue_free()

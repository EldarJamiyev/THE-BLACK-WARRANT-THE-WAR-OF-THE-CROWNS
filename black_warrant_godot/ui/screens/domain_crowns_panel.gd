class_name DomainCrownsPanel
extends VBoxContainer

signal open_character_requested(character_id: String)
## DomainCrownsPanel — Crafted Royal Ledger matching domain.jpeg + Full 13-Polity Diplomacy Hall:
## Domain: 4 Dark-Slate Metric Cards, Aged Vellum 5-Stratum Deep Reach with Roman Medallions (I-V),
## Sepia Cutaway, 31 Watch Stations & Blackthorne Academy (Master Edran Thalen), Grain Convoy Footer.
## Crowns: 2-Tab Hall — Seven Electors (4/7 High Throne Mandate) + All 13 Polities & Treaties.

var _content_box: VBoxContainer
var _crowns_tab: String = "electors"
var _selected_elector_id: String = ""
var _elector_row_buttons: Dictionary = {}
var _elector_detail_title: Label = null
var _elector_detail_mods: Label = null
var _elector_detail_preview: Label = null
var _elector_detail_profile: Label = null
var _elector_profile_button: Button = null
var _elector_profile_character_id: String = ""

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
	vb.add_theme_constant_override("separation", 10)
	vellum.add_child(vb)

	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE DEEP REACH · FIVE ENGINEERING STRATA", "LAWFUL WRIT OF ELDAR GARAMOV & KORVIN VARGA · ZERO DOMAIN SURFACE ENTRANCES", true)

	# 2-Column Body: Left = 5 Stratum Cards | Right = Architectural Cutaway + Watch & Academy Strip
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
			show_domain()
		)
		rhb.add_child(b)

	# Right Column: Brass-Framed Cutaway + Northern Watch & Blackthorne Academy Institutions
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

	# Compact Northern Institutions Strip strictly bounded below cutaway (zero overlap at 1080p & 768p!)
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
		show_domain()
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
		show_domain()
	)
	av.add_child(ab)

	# Bottom Supply Status + Wax Crimson Grain Convoy CTA (pinned cleanly at bottom with separation rule)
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
		_clear()
		_content_box.add_child(KingdomCouncilUI.new())
	)
	foot.add_child(b_council)

	var b_dynasty := Button.new()
	b_dynasty.text = "House Dynasty"
	UITokens.apply_dilemma_button_style(b_dynasty, false)
	b_dynasty.pressed.connect(func() -> void:
		_clear()
		_content_box.add_child(DynastyTreeUI.new())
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
	vb.add_theme_constant_override("separation", 10)
	vellum.add_child(vb)

	# Top Sub-Tab Strip: Seven Electors vs All 13 Polities & Treaties
	var tab_hb := HBoxContainer.new()
	tab_hb.add_theme_constant_override("separation", 8)
	vb.add_child(tab_hb)
	for spec: Array in [
		["Seven Electors (%d / %d Pledged)" % [CampaignState.electors_pledged, CampaignState.electors_total], "electors"],
		["All 13 Polities & Treaties", "polities"],
		["Cultures & Faiths", "almanac"]
	]:
		var tb := Button.new()
		tb.text = str(spec[0])
		tb.custom_minimum_size = Vector2(260, 34)
		var tid: String = str(spec[1])
		if tid == _crowns_tab:
			tb.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			tb.add_theme_color_override("font_color", UITokens.IVORY)
		else:
			tb.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			tb.add_theme_color_override("font_color", UITokens.INK_DARK)
		tb.pressed.connect(func() -> void:
			_crowns_tab = tid
			show_crowns()
		)
		tab_hb.add_child(tb)

	if _crowns_tab == "electors":
		_build_electors_view(vb)
	elif _crowns_tab == "polities":
		_build_polities_treaties_view(vb)
	else:
		_build_realm_almanac_view(vb)

func _build_electors_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE SEVEN ELECTORS OF VALEDORN", "PLEDGED: %d / %d  ·  4 REQUIRED FOR LAWFUL HIGH THRONE ASCENSION" % [CampaignState.electors_pledged, CampaignState.electors_total], true)

	_elector_row_buttons.clear()
	var keys: Array = CampaignState.elector_standings.keys()
	if (_selected_elector_id.is_empty() or not CampaignState.elector_standings.has(_selected_elector_id)) and not keys.is_empty():
		_selected_elector_id = str(keys[0])

	var list_scroll := ScrollContainer.new()
	list_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	list_scroll.size_flags_stretch_ratio = 1.45
	vb.add_child(list_scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 6)
	list_scroll.add_child(list_vb)

	for eid_v: Variant in keys:
		var eid: String = str(eid_v)
		var rec: Dictionary = CampaignState.elector_standings[eid] as Dictionary
		var pledged: bool = bool(rec.get("pledged", false))
		var standing: int = int(rec.get("standing", 50))
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		card.add_child(row)

		var sel_btn := Button.new()
		sel_btn.text = str(rec.get("name", eid))
		sel_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		sel_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		sel_btn.add_theme_font_override("font", UITokens.font_serif())
		sel_btn.add_theme_font_size_override("font_size", 15)
		var eid_cap: String = eid
		sel_btn.pressed.connect(func() -> void: select_elector(eid_cap))
		row.add_child(sel_btn)
		_elector_row_buttons[eid] = sel_btn

		var bar: ProgressBar = UITokens.make_brass_progress_bar(float(standing))
		bar.custom_minimum_size = Vector2(150, 10)
		bar.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(bar)

		var st_lbl := Label.new()
		st_lbl.text = "%d/100 · %s" % [standing, "PLEDGED" if pledged else "UNDECIDED"]
		st_lbl.custom_minimum_size = Vector2(162, 0)
		UITokens.style_mono_label(st_lbl, 13, UITokens.STATUS_READY_VELLUM if pledged else UITokens.WAX_CRIMSON)
		row.add_child(st_lbl)

		if not pledged:
			var b := Button.new()
			b.text = "Dispatch Envoy (800 SM)"
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			b.pressed.connect(func() -> void:
				_selected_elector_id = eid_cap
				CampaignState.dispatch_elector_envoy(eid_cap)
				show_crowns()
			)
			row.add_child(b)

	# Live-Updating Elector Dossier Pane (updates in-place whenever any Elector row is clicked!)
	var detail := PanelContainer.new()
	detail.custom_minimum_size = Vector2(0, 162)
	detail.size_flags_vertical = Control.SIZE_SHRINK_END
	detail.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	vb.add_child(detail)

	var dhb := HBoxContainer.new()
	dhb.add_theme_constant_override("separation", 16)
	detail.add_child(dhb)

	var crest := TextureRect.new()
	crest.texture = UITokens.icon("garamov_crest")
	crest.custom_minimum_size = Vector2(54, 62)
	crest.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	crest.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	dhb.add_child(crest)

	var dvb := VBoxContainer.new()
	dvb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dvb.add_theme_constant_override("separation", 5)
	dhb.add_child(dvb)

	_elector_detail_title = Label.new()
	UITokens.style_display_label(_elector_detail_title, 15, UITokens.BRASS_BRIGHT)
	dvb.add_child(_elector_detail_title)

	_elector_detail_mods = Label.new()
	_elector_detail_mods.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_elector_detail_mods, 13, Color("#E8DFCE"))
	dvb.add_child(_elector_detail_mods)

	_elector_detail_preview = Label.new()
	_elector_detail_preview.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_elector_detail_preview, 12, Color("#D8C7A6"), true)
	dvb.add_child(_elector_detail_preview)

	_elector_detail_profile = Label.new()
	_elector_detail_profile.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_elector_detail_profile, 12, Color("#E8DFCE"))
	dvb.add_child(_elector_detail_profile)

	_elector_profile_button = Button.new()
	_elector_profile_button.text = "Open full character dossier"
	_elector_profile_button.custom_minimum_size = Vector2(0, 28)
	_elector_profile_button.pressed.connect(_open_selected_elector_profile)
	dvb.add_child(_elector_profile_button)

	select_elector(_selected_elector_id)

func select_elector(eid: String) -> void:
	if not CampaignState.elector_standings.has(eid):
		# Also allow matching by display name substring (e.g. "Arch-Prelate Julian Vane")
		for k_v: Variant in CampaignState.elector_standings.keys():
			var k: String = str(k_v)
			var r: Dictionary = CampaignState.elector_standings[k] as Dictionary
			if str(r.get("name", "")).to_lower().contains(eid.to_lower()):
				eid = k
				break
	if not CampaignState.elector_standings.has(eid):
		return
	_selected_elector_id = eid
	for k: String in _elector_row_buttons.keys():
		var sb: Button = _elector_row_buttons[k] as Button
		if not is_instance_valid(sb):
			continue
		if k == eid:
			sb.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			sb.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 2))
			sb.add_theme_color_override("font_color", Color("#FFF8E8"))
			sb.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		else:
			sb.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			sb.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.24, 0.18, 0.14, 0.94), UITokens.BRASS_BRIGHT, 1))
			sb.add_theme_color_override("font_color", UITokens.INK_DARK)
			sb.add_theme_color_override("font_hover_color", Color("#FFF8E8"))
	var srec: Dictionary = CampaignState.elector_standings[eid] as Dictionary
	var sname: String = str(srec.get("name", eid))
	var sstand: int = int(srec.get("standing", 50))
	var spledged: bool = bool(srec.get("pledged", false))
	if _elector_detail_title != null:
		_elector_detail_title.text = "ELECTOR DOSSIER · %s (%d/100)" % [sname.to_upper(), sstand]
	if _elector_detail_mods != null:
		var recorded_positions: Dictionary = {
			"garamov_domain":"House Garamov holds the Domain's sovereign seat and one recorded Elector pledge.",
			"valedorn":"Queen Isolde is the incumbent claimant; the High Throne remains contested after King Aldric III's death.",
			"garam":"King Rovan III rules from Rimegard and holds an Elector voice. His recorded concern is keeping winter trade passages open for Garam's furs and timber.",
			"veyrmark":"Veyrmark is an autonomous principality with its own seat at Silvercross and an Elector's role under the old compact.",
			"lumenhold":"Arch-Prelate Solon Vane represents Lumenhold's religious authority. A separate personal voting condition is not established in this dossier.",
			"marcher":"Voivode Dragomir governs the flood-prone River Marches, where crossings and contested routes affect regional security.",
			"goldmere":"Countess Elsbeth holds an Elector seat and oversees critical winter river-grain barges."
		}
		_elector_detail_mods.text = "RECORDED POSITION & INTERESTS\n%s\n\nThe displayed standing is the live campaign value. Where a personal condition is not documented, none is inferred." % str(recorded_positions.get(eid, "No separate public position is indexed for this Elector."))
	if _elector_detail_preview != null:
		var next_stand: int = mini(100, sstand + 14)
		_elector_detail_preview.text = "Diplomatic Envoy Preview (800 SM): Raises standing to %d/100%s" % [
			next_stand,
			" — SEALS ELECTOR PLEDGE (75+ threshold reached!)" if (not spledged and next_stand >= 75) else (" — Pledge already sealed." if spledged else " (requires 75/100 for formal High Throne pledge).")
		]
	var character_ids: Dictionary = {
		"garamov_domain":"eldar_garamov",
		"valedorn":"isolde_valemont",
		"garam":"rovan_iii",
		"veyrmark":"othmar_veyrmark",
		"lumenhold":"arch_prelate_solon",
		"marcher":"dragomir_vukovic",
		"goldmere":"elsbeth_goldmere"
	}
	_elector_profile_character_id = str(character_ids.get(eid, ""))
	var person: Dictionary = Vault.characters_by_id.get(_elector_profile_character_id, {}) as Dictionary
	if _elector_detail_profile != null:
		_elector_detail_profile.text = str(person.get("summary", "No linked character biography is indexed for this Elector.")) if not person.is_empty() else "No linked character profile is indexed for this Elector."
	if _elector_profile_button != null:
		_elector_profile_button.visible = not person.is_empty()

func _open_selected_elector_profile() -> void:
	if not _elector_profile_character_id.is_empty():
		open_character_requested.emit(_elector_profile_character_id)

func get_active_elector_dossier_title() -> String:
	return _elector_detail_title.text if _elector_detail_title != null else ""

func _build_polities_treaties_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THIRTEEN POLITIES OF THE REALM", "LIVE DIPLOMATIC RELATIONS, WINTER GRAIN COMPACTS & TRADE WRITS", true)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 6)
	scroll.add_child(list_vb)

	var rel_map: Dictionary = {}
	var rel_v: Variant = CampaignState.get("polity_relations")
	if typeof(rel_v) == TYPE_DICTIONARY:
		rel_map = rel_v as Dictionary

	for pv: Variant in Vault.polities:
		var pol: Dictionary = pv as Dictionary
		var pid: String = str(pol.get("id", ""))
		var pname: String = str(pol.get("name", pid))
		var pcol: Color = Vault.get_polity_color(pid)
		var rdata: Dictionary = rel_map.get(pid, { "standing": 100 if pid == "garamov_domain" else 12, "treaties": [], "stance": "Sovereign" if pid == "garamov_domain" else "Watchful" }) as Dictionary
		var standing: int = int(rdata.get("standing", 10))
		var treaties: Array = rdata.get("treaties", []) as Array
		var stance: String = str(rdata.get("stance", "Watchful"))

		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		card.add_child(row)

		var swatch := ColorRect.new()
		swatch.color = pcol
		swatch.custom_minimum_size = Vector2(10, 34)
		row.add_child(swatch)

		var info_vb := VBoxContainer.new()
		info_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info_vb.add_theme_constant_override("separation", 1)
		row.add_child(info_vb)

		var l_nm := Label.new()
		l_nm.text = pname
		UITokens.style_serif_label(l_nm, 15, UITokens.INK_DARK)
		info_vb.add_child(l_nm)

		var tr_txt: String = "No active treaties" if treaties.is_empty() else ("Treaties: " + ", ".join(treaties))
		var l_sub := Label.new()
		l_sub.text = "Standing %+d · %s" % [standing, tr_txt]
		UITokens.style_ui_label(l_sub, 11, Color("#4A3F35"))
		info_vb.add_child(l_sub)

		# Color-coded Diplomatic Status Pill (Allied / Neutral / Rival / Treaty Active)
		var pill := PanelContainer.new()
		var pill_col: Color = Color(0.16, 0.34, 0.20, 0.95) if (standing >= 35 or not treaties.is_empty()) else (Color(0.46, 0.14, 0.14, 0.95) if standing < -10 else Color(0.24, 0.22, 0.18, 0.95))
		pill.add_theme_stylebox_override("panel", UITokens.make_button_style(pill_col, UITokens.BRASS, 1))
		var plbl := Label.new()
		plbl.text = ("TREATY ACTIVE" if not treaties.is_empty() else stance.to_upper())
		UITokens.style_mono_label(plbl, 10, UITokens.IVORY)
		pill.add_child(plbl)
		row.add_child(pill)

		if pid != "garamov_domain":
			var treaty_options: Array = [
				["Trade Writ · 600 SM", "trade_writ"],
				["Winter Grain · 750 SM", "grain_compact"],
				["Non-Aggression · 500 SM", "non_aggression"],
				["Elector Pact · 1,400 SM", "elector_pact"]
			]
			for tspec: Array in treaty_options:
				var tkey: String = str(tspec[1])
				if tkey == "elector_pact" and not CampaignState.elector_standings.has(pid):
					continue
				var has_t: bool = treaties.has(tkey)
				var check: Dictionary = CampaignState.strategy_engine.can_negotiate_treaty(pid, tkey, rel_map, CampaignState.treasury_sm)
				var can_offer: bool = bool(check.get("ok", false))
				var tb := Button.new()
				tb.text = "Signed" if has_t else (str(tspec[0]) if can_offer else "Unavailable")
				tb.disabled = has_t or not can_offer
				tb.tooltip_text = "Already sealed." if has_t else str(check.get("reason", "Diplomatic terms not met."))
				tb.custom_minimum_size = Vector2(126, 32)
				tb.add_theme_font_size_override("font_size", 11)
				if has_t:
					tb.add_theme_stylebox_override("disabled", UITokens.make_button_style(Color(0.16, 0.28, 0.18, 0.90), UITokens.BRASS_MUTED, 1))
					tb.add_theme_color_override("font_disabled_color", Color("#D8E6D4"))
				elif can_offer:
					tb.add_theme_stylebox_override("normal", UITokens.make_button_style(Color(0.16, 0.14, 0.12, 0.98), UITokens.BRASS, 1))
					tb.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
					tb.add_theme_color_override("font_color", UITokens.IVORY)
					tb.pressed.connect(func() -> void:
						if CampaignState.has_method("negotiate_treaty"):
							CampaignState.call("negotiate_treaty", pid, tkey)
						show_crowns()
					)
				row.add_child(tb)


func _build_realm_almanac_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE REALM ALMANAC", "SEVEN LIVING EMPIRES · DISTINCT CROWNS, CULTURES & RECORDED FAITH INSTITUTIONS", true)

	var intro := Label.new()
	intro.text = "Source-bounded entries. An unrecorded realm-wide faith or custom is marked as unspecified, never treated as proof that local practice does not exist. Valedorn is a kingdom; the Garamov Domain is a protected jurisdiction inside Garam."
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(intro, 12, UITokens.INK_DARK, true)
	vb.add_child(intro)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 8)
	scroll.add_child(list_vb)

	for realm_v: Variant in Vault.realm_almanac:
		if typeof(realm_v) != TYPE_DICTIONARY:
			continue
		var realm: Dictionary = realm_v as Dictionary
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)

		var body := VBoxContainer.new()
		body.add_theme_constant_override("separation", 4)
		card.add_child(body)

		var title_lbl := Label.new()
		title_lbl.text = str(realm.get("name", "Uncatalogued Realm"))
		title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_display_label(title_lbl, 16, UITokens.INK_DARK)
		body.add_child(title_lbl)

		var status_lbl := Label.new()
		status_lbl.text = "%s  ·  CAPITAL / SEAT: %s" % [
			str(realm.get("politicalStatus", "Status not recorded")),
			str(realm.get("capital", "Not recorded"))
		]
		status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(status_lbl, 10, UITokens.INK_MUTED)
		body.add_child(status_lbl)

		var geography_lbl := Label.new()
		geography_lbl.text = "REGIONAL CHARACTER\n%s" % str(realm.get("regionalCharacter", "No summary recorded."))
		geography_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(geography_lbl, 12, UITokens.INK_DARK)
		body.add_child(geography_lbl)

		var customs_lbl := Label.new()
		customs_lbl.text = "CIVIC LIFE & CUSTOM\n%s" % str(realm.get("civicCustoms", "No summary recorded."))
		customs_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(customs_lbl, 12, UITokens.INK_DARK)
		body.add_child(customs_lbl)

		var faith_lbl := Label.new()
		faith_lbl.text = "FAITH & RELIGIOUS INSTITUTIONS\n%s" % str(realm.get("faithInstitutions", "No institution is recorded."))
		faith_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(faith_lbl, 12, UITokens.INK_DARK, true)
		body.add_child(faith_lbl)

		var sources: Array = realm.get("sources", []) as Array
		var source_lbl := Label.new()
		source_lbl.text = "SOURCES · " + " · ".join(sources)
		source_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(source_lbl, 9, UITokens.INK_MUTED)
		body.add_child(source_lbl)

func _clear() -> void:
	for c: Node in _content_box.get_children():
		c.queue_free()

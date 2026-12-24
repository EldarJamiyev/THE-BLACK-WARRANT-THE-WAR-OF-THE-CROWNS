class_name DomainCrownsPanel
extends VBoxContainer
## DomainCrownsPanel — Clean Royal Ledger for The Domain (Granaries & 5-Stratum Deep Reach) and Foreign Crowns (Seven Electors).

var _content_box: VBoxContainer

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)
	_content_box = VBoxContainer.new()
	_content_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_box.add_theme_constant_override("separation", 12)
	add_child(_content_box)

func show_domain() -> void:
	_clear()
	var stats_hb := HBoxContainer.new()
	stats_hb.add_theme_constant_override("separation", 10)
	_content_box.add_child(stats_hb)

	var tiles: Array = [
		["atlas", "SURVEYED REALM", "18,240 km²"],
		["war_table", "CLOSED FRONTIER", "565 km · 31 Watch"],
		["supply", "WINTER VAULTS", "%s t" % UITokens.format_int(CampaignState.winter_grain_t)],
		["treasury", "TREASURY", "%s SM" % UITokens.format_int(CampaignState.treasury_sm)]
	]
	for t: Variant in tiles:
		var a: Array = t as Array
		var sb := StatBlock.new()
		stats_hb.add_child(sb)
		sb.configure(str(a[0]), str(a[1]), str(a[2]), false)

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

	var names: Array[String] = [
		"Stratum I — Upper Stone Galleries",
		"Stratum II — Cistern & Drainage Conduits",
		"Stratum III — Ironvein Ore Veins",
		"Stratum IV — Deep Geothermal Vaults",
		"Stratum V — Sealed Northern Approaches (Widow's Notch Closed)"
	]
	for i: int in range(names.size()):
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		vb.add_child(row)
		var l := Label.new()
		l.text = names[i]
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITokens.style_serif_label(l, 15, UITokens.INK_DARK)
		row.add_child(l)
		var pct := Label.new()
		pct.text = "%d%%" % int(CampaignState.deep_reach_survey_pct[i])
		pct.custom_minimum_size = Vector2(56, 0)
		UITokens.style_mono_label(pct, 15, UITokens.INK_DARK)
		row.add_child(pct)
		var b := Button.new()
		b.text = "Survey (600 SM)"
		var idx_cap: int = i
		b.pressed.connect(func() -> void:
			CampaignState.fund_deep_reach_survey(idx_cap)
			show_domain()
		)
		row.add_child(b)

	var foot := HBoxContainer.new()
	foot.add_theme_constant_override("separation", 12)
	vb.add_child(foot)
	var b_grain := Button.new()
	b_grain.text = "Procure Goldmere Grain Convoy (+320 t · 1,200 SM)"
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
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)
		vb.add_child(row)

		var l := Label.new()
		l.text = str(rec.get("name", eid))
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITokens.style_serif_label(l, 16, UITokens.INK_DARK)
		row.add_child(l)

		var st_lbl := Label.new()
		st_lbl.text = "%d / 100   %s" % [int(rec.get("standing", 50)), "PLEDGED" if pledged else "UNDECIDED"]
		st_lbl.custom_minimum_size = Vector2(180, 0)
		UITokens.style_mono_label(st_lbl, 14, UITokens.WAX_CRIMSON if not pledged else UITokens.STATUS_READY)
		row.add_child(st_lbl)

		if not pledged:
			var b := Button.new()
			b.text = "Dispatch Sealed Envoy (800 SM)"
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			b.pressed.connect(func() -> void:
				CampaignState.dispatch_elector_envoy(eid)
				show_crowns()
			)
			row.add_child(b)

func _clear() -> void:
	for c: Node in _content_box.get_children():
		c.queue_free()

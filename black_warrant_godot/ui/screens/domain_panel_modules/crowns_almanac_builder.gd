extends RefCounted
## CrownsAlmanacBuilder — 13-Polity Diplomacy/Treaties view & Realm Almanac Cultures/Faiths view.

const _Registers := preload("res://ui/screens/domain_panel_modules/atlas_registers_builder.gd")

static func build_polities_treaties_view(panel: VBoxContainer, vb: VBoxContainer) -> void:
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
		var rdata: Dictionary = rel_map.get(pid, {"standing": 100 if pid == "garamov_domain" else 12, "treaties": [], "stance": "Sovereign" if pid == "garamov_domain" else "Watchful"}) as Dictionary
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

		var pill := PanelContainer.new()
		var pill_col: Color = Color(0.16, 0.34, 0.20, 0.95) if (standing >= 35 or not treaties.is_empty()) else (Color(0.46, 0.14, 0.14, 0.95) if standing < -10 else Color(0.24, 0.22, 0.18, 0.95))
		pill.add_theme_stylebox_override("panel", UITokens.make_button_style(pill_col, UITokens.BRASS, 1))
		var plbl := Label.new()
		plbl.text = ("TREATY ACTIVE" if not treaties.is_empty() else stance.to_upper())
		UITokens.style_mono_label(plbl, 10, UITokens.IVORY)
		pill.add_child(plbl)
		row.add_child(pill)

		if pid != "garamov_domain":
			for tspec: Array in [
				["Trade Writ · 600 SM", "trade_writ"],
				["Winter Grain · 750 SM", "grain_compact"],
				["Non-Aggression · 500 SM", "non_aggression"],
				["Elector Pact · 1,400 SM", "elector_pact"]
			]:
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
						panel.show_crowns()
					)
				row.add_child(tb)

static func build_realm_almanac_view(vb: VBoxContainer) -> void:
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

		var capital_name: String = str(realm.get("capital", "")).strip_edges()
		var preview_settlement: Dictionary = {}
		if not capital_name.is_empty():
			for settlement_v: Variant in Vault.settlements:
				if typeof(settlement_v) != TYPE_DICTIONARY:
					continue
				var sc: Dictionary = settlement_v as Dictionary
				if str(sc.get("name", "")).strip_edges().to_lower() == capital_name.to_lower():
					preview_settlement = sc
					break
		var preview_art_path: String = str(preview_settlement.get("artPath", "")).strip_edges()
		var preview_resource_path: String = "res://" + preview_art_path if not preview_art_path.is_empty() else ""
		if not preview_resource_path.is_empty() and ResourceLoader.exists(preview_resource_path):
			var preview_image := TextureRect.new()
			preview_image.texture = load(preview_resource_path) as Texture2D
			preview_image.custom_minimum_size = Vector2(0, 156)
			preview_image.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			preview_image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			preview_image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			preview_image.mouse_filter = Control.MOUSE_FILTER_IGNORE
			body.add_child(preview_image)

		var status_lbl := Label.new()
		status_lbl.text = "%s  ·  CAPITAL / SEAT: %s" % [str(realm.get("politicalStatus", "Status not recorded")), str(realm.get("capital", "Not recorded"))]
		status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(status_lbl, 10, UITokens.INK_MUTED)
		body.add_child(status_lbl)

		_Registers.add_atlas_detail(body, "REGIONAL CHARACTER", str(realm.get("regionalCharacter", "No summary recorded.")))
		_Registers.add_atlas_detail(body, "CIVIC LIFE & CUSTOM", str(realm.get("civicCustoms", "No summary recorded.")))
		_Registers.add_atlas_detail(body, "FAITH & RELIGIOUS INSTITUTIONS", str(realm.get("faithInstitutions", "No institution is recorded.")))
		var source_lbl := Label.new()
		source_lbl.text = "SOURCES · " + " · ".join(realm.get("sources", []) as Array)
		source_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(source_lbl, 9, UITokens.INK_MUTED)
		body.add_child(source_lbl)

		var cultural: Dictionary = find_civilization_realm(str(realm.get("id", "")))
		if not cultural.is_empty():
			_Registers.add_atlas_detail(body, "LANGUAGE & SCRIPT", str(cultural.get("language", "")))
			_Registers.add_atlas_detail(body, "RITES, BURIAL & MEMORY", str(cultural.get("rites", "")))
			_Registers.add_atlas_detail(body, "LAW, HOUSEHOLD & INHERITANCE", str(cultural.get("lawAndKinship", "")))
			_Registers.add_atlas_detail(body, "HISTORICAL PRESSURES", str(cultural.get("historicalTensions", "")))

		var gp: Dictionary = find_governance_profile(str(realm.get("id", "")))
		if not gp.is_empty():
			var ruler: Dictionary = Vault.characters_by_id.get(str(gp.get("rulerId", "")), {}) as Dictionary
			_Registers.add_atlas_detail(body, "RULER & AUTHORITY", "%s · %s\n%s" % [str(ruler.get("name", "Unconfirmed ruler")), str(ruler.get("title", "Office not established")), str(gp.get("authorityForm", "Authority not established."))])
			_Registers.add_atlas_detail(body, "LEGITIMACY & METHODS OF RULE", str(gp.get("legitimacyBasis", "")) + "\n" + _Registers.format_items(gp.get("methods", []) as Array))
			_Registers.add_atlas_detail(body, "STRENGTHS & STRUCTURAL VULNERABILITIES", "Strengths: " + _Registers.format_items(gp.get("strengths", []) as Array) + "\nLimits: " + _Registers.format_items(gp.get("vulnerabilities", []) as Array))
			var lens_lines: Array = []
			for lens_v: Variant in gp.get("constituencyLenses", []) as Array:
				if lens_v is Dictionary:
					var lens: Dictionary = lens_v as Dictionary
					lens_lines.append("%s — %s" % [str(lens.get("group", "Constituency")), str(lens.get("pressure", ""))])
			_Registers.add_atlas_detail(body, "CONSTITUENCY LENSES · NOT A UNIVERSAL OPINION", _Registers.format_items(lens_lines))
			_Registers.add_atlas_detail(body, "GOVERNANCE LIMIT", str(gp.get("abuseBoundary", "")))
			_Registers.add_atlas_detail(body, "EXISTING GAMEPLAY CONNECTION", str(gp.get("gameplayImplications", "")))
			var cur_rel: Dictionary = CampaignState.polity_relations.get(str(realm.get("id", "")), {}) as Dictionary
			if not cur_rel.is_empty():
				var live_tr: Array = cur_rel.get("treaties", []) as Array
				_Registers.add_atlas_detail(body, "CURRENT POLITY RELATION · LIVE CAMPAIGN STATE", "Standing: %d · %s\nTreaties: %s" % [int(cur_rel.get("standing", 0)), str(cur_rel.get("stance", "Unrecorded")), "No treaty recorded." if live_tr.is_empty() else _Registers.format_items(live_tr)])

	_Registers.append_atlas_registers(list_vb)

static func find_governance_profile(polity_id: String) -> Dictionary:
	var governance: Dictionary = Vault.civilization_atlas.get("governanceAndSocialControl", {}) as Dictionary
	for profile_v: Variant in governance.get("profiles", []) as Array:
		if profile_v is Dictionary and str((profile_v as Dictionary).get("polityId", "")) == polity_id:
			return profile_v as Dictionary
	return {}

static func find_civilization_realm(realm_id: String) -> Dictionary:
	for realm_v: Variant in Vault.civilization_atlas.get("realms", []) as Array:
		if typeof(realm_v) == TYPE_DICTIONARY and str((realm_v as Dictionary).get("id", "")) == realm_id:
			return realm_v as Dictionary
	return {}

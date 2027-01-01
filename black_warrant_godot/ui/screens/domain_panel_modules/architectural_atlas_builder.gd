extends RefCounted
## ArchitecturalAtlasBuilder — Read-only architectural & landmark register builder.

const _Registers := preload("res://ui/screens/domain_panel_modules/atlas_registers_builder.gd")
const _LandmarkCtx := preload("res://ui/screens/domain_panel_modules/landmark_context_helper.gd")

static func build(vb: VBoxContainer, locate_signal: Signal) -> void:
	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	var entries: Array = atlas.get("entries", []) as Array
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE ARCHITECTURAL & STRATEGIC ATLAS", "%d EXISTING SETTLEMENTS, LANDMARKS & HISTORICAL SUBSITES · READ-ONLY CANON REGISTER" % entries.size(), true)

	var intro := Label.new()
	intro.text = "Architecture is recorded through its materials, historical layers, maintenance burden, jurisdiction and dependencies. Named precincts are descriptive subareas unless an existing settlement record says otherwise. Selecting a mapped site focuses the existing strategic atlas; no coordinates or routes are created here."
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(intro, 12, UITokens.INK_DARK, true)
	vb.add_child(intro)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)
	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 9)
	scroll.add_child(list_vb)

	for entry_v: Variant in entries:
		if typeof(entry_v) != TYPE_DICTIONARY:
			continue
		var entry: Dictionary = entry_v as Dictionary
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)
		var body := VBoxContainer.new()
		body.add_theme_constant_override("separation", 5)
		card.add_child(body)

		var title_lbl := Label.new()
		title_lbl.text = str(entry.get("name", "Uncatalogued Structure"))
		title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_display_label(title_lbl, 17, UITokens.INK_DARK)
		body.add_child(title_lbl)

		var profile_sid: String = str(entry.get("settlementId", ""))
		var preview_s: Dictionary = {}
		if not profile_sid.is_empty():
			preview_s = Vault.settlements_by_id.get(profile_sid, {}) as Dictionary
		else:
			for lv: Variant in entry.get("linkedSettlementIds", []) as Array:
				var lp: Dictionary = Vault.settlements_by_id.get(str(lv), {}) as Dictionary
				if not lp.is_empty():
					preview_s = lp
					break
		var art_p: String = str(preview_s.get("artPath", "")).strip_edges()
		var res_p: String = "res://" + art_p if not art_p.is_empty() else ""
		if not res_p.is_empty() and ResourceLoader.exists(res_p):
			var pimg := TextureRect.new()
			pimg.texture = load(res_p) as Texture2D
			pimg.custom_minimum_size = Vector2(0, 156)
			pimg.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			pimg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			pimg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			pimg.mouse_filter = Control.MOUSE_FILTER_IGNORE
			body.add_child(pimg)

		var status_lbl := Label.new()
		var status_detail: String = "HISTORICAL / NETWORK SUBSITE" if profile_sid.is_empty() else ("EXISTING SETTLEMENT · " + profile_sid.to_upper())
		status_lbl.text = "%s  ·  %s" % [str(entry.get("classification", "architectural reference")).replace("_", " ").to_upper(), status_detail]
		status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(status_lbl, 9, UITokens.INK_MUTED)
		body.add_child(status_lbl)

		var live_lines: PackedStringArray = PackedStringArray()
		if not profile_sid.is_empty():
			var ls: Dictionary = Vault.settlements_by_id.get(profile_sid, {}) as Dictionary
			if not ls.is_empty():
				live_lines.append("Population: %s · Registered garrison: %s · Polity: %s" % [UITokens.format_int(int(ls.get("population", 0))), UITokens.format_int(int(ls.get("garrison", 0))), Vault.get_polity_name(str(ls.get("polityId", "")))])
		else:
			for lv2: Variant in entry.get("linkedSettlementIds", []) as Array:
				var ls2: Dictionary = Vault.settlements_by_id.get(str(lv2), {}) as Dictionary
				if not ls2.is_empty():
					live_lines.append("%s · %s residents · %s garrison" % [str(ls2.get("name", lv2)), UITokens.format_int(int(ls2.get("population", 0))), UITokens.format_int(int(ls2.get("garrison", 0)))])
		if not live_lines.is_empty():
			_Registers.add_atlas_detail(body, "EXISTING SETTLEMENT REGISTER · READ-ONLY", "\n".join(live_lines))

		var ctx: String = _LandmarkCtx.format_landmark_campaign_context(entry)
		if not ctx.is_empty():
			_Registers.add_atlas_detail(body, "LIVE CAMPAIGN CONTEXT · READ-ONLY", ctx)
		_Registers.add_atlas_detail(body, "ARCHITECTURAL IDENTITY", str(entry.get("architecturalThesis", "")))
		_Registers.add_atlas_detail(body, "VISUAL LANGUAGE", str(entry.get("visualIdentity", "")))
		_Registers.add_atlas_detail(body, "HISTORICAL LAYERS", _Registers.format_items(entry.get("historicalLayers", []) as Array))
		_Registers.add_atlas_detail(body, "LANDMARKS & STRUCTURES", _Registers.format_items(entry.get("architecture", []) as Array))
		var districts: Array = entry.get("districts", []) as Array
		if not districts.is_empty():
			_Registers.add_atlas_detail(body, "PRECINCTS · NOT NEW SETTLEMENTS", _Registers.format_items(districts))
		_Registers.add_atlas_detail(body, "INSTITUTIONS & RESPONSIBILITY", _Registers.format_items(entry.get("institutions", []) as Array))
		_Registers.add_atlas_detail(body, "STRATEGIC DEPENDENCIES", _Registers.format_items(entry.get("strategicDependencies", []) as Array))
		_Registers.add_atlas_detail(body, "EXISTING GAMEPLAY CONNECTIONS", _Registers.format_items(entry.get("gameplayConnections", []) as Array))
		_Registers.add_atlas_detail(body, "PHYSICAL & POLITICAL LIMITS", _Registers.format_items(entry.get("physicalAndPoliticalLimits", []) as Array))
		var lp_prog: Dictionary = entry.get("landmarkProgram", {}) as Dictionary
		if not lp_prog.is_empty():
			_add_landmark_program(body, lp_prog)

		var button_ids: Array[String] = []
		if not profile_sid.is_empty() and Vault.settlements_by_id.has(profile_sid):
			button_ids.append(profile_sid)
		else:
			for linked_v: Variant in entry.get("linkedSettlementIds", []) as Array:
				var lid: String = str(linked_v)
				if Vault.settlements_by_id.has(lid) and not button_ids.has(lid):
					button_ids.append(lid)
		for target_id: String in button_ids:
			var focus_id: String = target_id
			var target: Dictionary = Vault.settlements_by_id.get(focus_id, {}) as Dictionary
			var focus_btn := Button.new()
			focus_btn.text = "LOCATE · %s" % str(target.get("name", focus_id)).to_upper()
			focus_btn.custom_minimum_size = Vector2(0, 34)
			focus_btn.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			focus_btn.add_theme_color_override("font_color", UITokens.INK_DARK)
			focus_btn.pressed.connect(func() -> void: locate_signal.emit(focus_id))
			body.add_child(focus_btn)
		_Registers.add_atlas_detail(body, "CANON SOURCES", _Registers.format_items(entry.get("sourceReferences", []) as Array))

	if entries.is_empty():
		var empty := Label.new()
		empty.text = "No architectural records are loaded. Existing settlement data remains unchanged."
		empty.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(empty, 12, UITokens.INK_MUTED)
		list_vb.add_child(empty)
	_LandmarkCtx.add_northern_archipelago_card(list_vb, locate_signal)

static func _format_landmark_campaign_context(entry: Dictionary) -> String:
	return _LandmarkCtx.format_landmark_campaign_context(entry)

static func _add_landmark_program(parent: VBoxContainer, program: Dictionary) -> void:
	var charter := PanelContainer.new()
	charter.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	parent.add_child(charter)
	var cb := VBoxContainer.new()
	cb.add_theme_constant_override("separation", 5)
	charter.add_child(cb)
	var eyebrow := Label.new()
	eyebrow.text = "LANDMARK DEVELOPMENT CHARTER · DESIGN INTENT"
	eyebrow.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(eyebrow, 9, UITokens.INK_MUTED)
	cb.add_child(eyebrow)
	var sig := Label.new()
	sig.text = str(program.get("signatureVisual", "Signature visual not recorded."))
	sig.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(sig, 13, UITokens.INK_DARK)
	cb.add_child(sig)
	_Registers.add_atlas_detail(cb, "HISTORICAL MEANING", str(program.get("historicalMeaning", "")))
	var decisions: Dictionary = program.get("designDecisions", {}) as Dictionary
	for dk: String in ["ADD", "DEEPEN", "ADAPT", "REJECT"]:
		var items: Array = decisions.get(dk, []) as Array
		if not items.is_empty():
			_Registers.add_atlas_detail(cb, dk + " · DEVELOPMENT DECISION", _Registers.format_items(items))
	_Registers.add_atlas_detail(cb, "EXISTING LIVE GAMEPLAY CONNECTIONS", _Registers.format_items(program.get("existingGameplayHooks", []) as Array))
	_Registers.add_atlas_detail(cb, "CANON GUARDRAILS", _Registers.format_items(program.get("canonGuardrails", []) as Array))
	var frontier: Dictionary = program.get("frontierResearch", {}) as Dictionary
	if not frontier.is_empty():
		_Registers.add_atlas_detail(cb, "NORTHERN FRONTIER · UNVERIFIED RESEARCH ONLY", "%s\nContact: %s\nEcology: %s" % [str(frontier.get("geographicBoundary", "")), str(frontier.get("contactStatus", "")), str(frontier.get("ecologicalStatus", ""))])
		_Registers.add_atlas_detail(cb, "EVIDENCE GATES", _Registers.format_items(frontier.get("evidenceGates", []) as Array))
		_Registers.add_atlas_detail(cb, "ECOLOGICAL INSPIRATION · NOT A CONFIRMED SPECIES REGISTER", _Registers.format_items(frontier.get("inspirationGroups", []) as Array))
	var boundary := Label.new()
	boundary.text = str(program.get("implementationBoundary", "Design reference only."))
	boundary.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(boundary, 9, UITokens.INK_MUTED)
	cb.add_child(boundary)

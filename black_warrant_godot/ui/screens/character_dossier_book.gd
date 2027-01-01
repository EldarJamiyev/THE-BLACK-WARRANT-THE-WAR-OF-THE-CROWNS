class_name CharacterDossierBook
extends HBoxContainer
## CharacterDossierBook — Illuminated 2-Page Open Book Character Dossier:
## Left Page: Dark-Oak Portrait Plaque, Crimson Ribbon "I. Biography & Personality", Sworn Companions / Canonical Standing, Footer CTAs.
## Right Page: Live Trust & Loyalty Standing, Crimson Ribbon "III. Secrets & Intelligence (Epistemic Separation)", Chronicle & Story-Card Mentions, Historical Milestones.

signal back_requested()
signal locate_on_atlas_requested(settlement_id: String)
signal open_character_requested(character_id: String)

func populate(ch: Dictionary) -> void:
	for c: Node in get_children():
		c.queue_free()
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)

	var cid: String = str(ch.get("id", ""))
	var is_eldar: bool = cid == "eldar_garamov"
	var cname: String = str(ch.get("name", "Sovereign Figure"))
	var role_raw: String = str(ch.get("role", "house_officer"))
	var role_label: String = role_raw.replace("_", " ").capitalize()
	var ctitle: String = str(ch.get("title", role_label))
	if ctitle.is_empty():
		ctitle = role_label
	var pol_id: String = str(ch.get("polityId", ""))
	var pol_name: String = Vault.get_polity_name(pol_id)
	var loc_id: String = str(ch.get("locationId", "")).strip_edges()
	var location_label: String = str(ch.get("locationLabel", "")).strip_edges()
	var seat_dict: Dictionary = Vault.settlements_by_id.get(loc_id, {}) as Dictionary if not loc_id.is_empty() else {}
	var seat_name: String = str(seat_dict.get("name", location_label if not location_label.is_empty() else "Location Not Recorded"))
	if loc_id.is_empty() and not location_label.is_empty():
		pol_name = "Unmapped frontier · no polity registered"
	var matching_cards: Array = _find_character_archive_cards(ch)

	# =========================================================================
	# LEFT ILLUMINATED VELLUM PAGE
	# =========================================================================
	var left_page := PanelContainer.new()
	left_page.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_page.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_page.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(left_page)

	var left_root := VBoxContainer.new()
	left_root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_root.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_root.add_theme_constant_override("separation", 10)
	left_page.add_child(left_root)

	var left_scroll := ScrollContainer.new()
	left_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	left_root.add_child(left_scroll)

	var lv := VBoxContainer.new()
	lv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	lv.add_theme_constant_override("separation", 10)
	left_scroll.add_child(lv)

	# Dark-Oak Header Plaque (Portrait + Name + Seat + 5 Badges)
	var plaque := PanelContainer.new()
	plaque.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	lv.add_child(plaque)

	var phb := HBoxContainer.new()
	phb.add_theme_constant_override("separation", 12)
	plaque.add_child(phb)

	var p_frame := PanelContainer.new()
	p_frame.custom_minimum_size = Vector2(114, 140)
	p_frame.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	p_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
	var p_tex := TextureRect.new()
	p_tex.texture = Vault.load_art_texture(str(ch.get("artPath", "")))
	p_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	p_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	p_frame.add_child(p_tex)
	phb.add_child(p_frame)

	var pinfo := VBoxContainer.new()
	pinfo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pinfo.alignment = BoxContainer.ALIGNMENT_CENTER
	pinfo.add_theme_constant_override("separation", 4)
	phb.add_child(pinfo)

	var l_loc := Label.new()
	var age_value: Variant = ch.get("age", null)
	l_loc.text = "%s · %s" % [pol_name, seat_name]
	if typeof(age_value) == TYPE_INT and int(age_value) > 0:
		l_loc.text += " · AGE %d" % int(age_value)
	l_loc.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(l_loc, 12, UITokens.BRASS)
	pinfo.add_child(l_loc)

	var l_nm := Label.new()
	l_nm.text = cname.to_upper()
	l_nm.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(l_nm, 24, UITokens.IVORY)
	pinfo.add_child(l_nm)

	var l_tt := Label.new()
	l_tt.text = ctitle
	l_tt.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(l_tt, 13, UITokens.IVORY_MUTED, true)
	pinfo.add_child(l_tt)

	var badge_hb := HBoxContainer.new()
	badge_hb.add_theme_constant_override("separation", 6)
	pinfo.add_child(badge_hb)
	for ic_n: String in ["host", "realm", "war_table", "keep", "court"]:
		var bp := PanelContainer.new()
		bp.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 1))
		bp.custom_minimum_size = Vector2(32, 32)
		var bi := TextureRect.new()
		bi.texture = UITokens.icon(ic_n)
		bi.custom_minimum_size = Vector2(18, 18)
		bi.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bi.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		bp.add_child(bi)
		badge_hb.add_child(bp)

	# Crimson Ribbon I: Biography & Personality
	lv.add_child(_make_crimson_ribbon("I. Biography & Personality"))

	var bio := Label.new()
	bio.autowrap_mode = TextServer.AUTOWRAP_WORD
	bio.text = _compose_canonical_biography(ch, cname, ctitle, role_label, pol_name, seat_name)
	UITokens.style_serif_label(bio, 14, UITokens.INK_DARK)
	lv.add_child(bio)

	var full_bio: String = str(ch.get("biography", "")).strip_edges()
	if not full_bio.is_empty() and full_bio != bio.text:
		var full_panel := PanelContainer.new()
		full_panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var full_vb := VBoxContainer.new()
		full_vb.add_theme_constant_override("separation", 6)
		full_panel.add_child(full_vb)
		var full_btn := Button.new()
		full_btn.text = "Read the complete biographical record"
		full_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		full_btn.add_theme_font_size_override("font_size", 12)
		full_vb.add_child(full_btn)
		var full_lbl := Label.new()
		full_lbl.text = full_bio
		full_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		full_lbl.visible = false
		UITokens.style_serif_label(full_lbl, 13, UITokens.INK_DARK)
		full_vb.add_child(full_lbl)
		full_btn.pressed.connect(func() -> void:
			full_lbl.visible = not full_lbl.visible
			full_btn.text = "Hide complete biographical record" if full_lbl.visible else "Read the complete biographical record"
		)
		lv.add_child(full_panel)
	elif str(ch.get("biographyStatus", "")) == "identity-and-office-only":
		var note := Label.new()
		note.text = "Longer verified life-history material is not yet indexed in this gameplay dossier. No unverified biography has been substituted."
		note.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(note, 12, UITokens.INK_MUTED, true)
		lv.add_child(note)
	if str(ch.get("biographyStatus", "")) == "authored-development":
		var note := Label.new()
		note.text = "AUTHORED CHARACTER DEVELOPMENT · This profile develops present motives, voice and playable behaviour from the recorded office. It does not claim an undocumented past."
		note.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(note, 12, UITokens.INK_MUTED, true)
		lv.add_child(note)

	# Public-safe character bearings: current mandate and priorities, never private motives.
	var narrative_profile: Dictionary = Vault.get_character_narrative_profile(cid)
	if not narrative_profile.is_empty():
		var bearings_panel := PanelContainer.new()
		bearings_panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		lv.add_child(bearings_panel)
		var bearings_vb := VBoxContainer.new()
		bearings_vb.add_theme_constant_override("separation", 7)
		bearings_panel.add_child(bearings_vb)
		bearings_vb.add_child(_make_crimson_ribbon("Character Bearings · Public Role & Priorities"))
		var bearings_note := Label.new()
		bearings_note.text = "A public-facing account of this person's remit and current priorities. It does not disclose private knowledge, hidden motives or unchosen outcomes."
		bearings_note.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(bearings_note, 11, UITokens.INK_MUTED, true)
		bearings_vb.add_child(bearings_note)
		for bearing_spec_v: Variant in [
			["PUBLIC MANDATE", "publicMandate"],
			["INDEPENDENT PRIORITY", "independentPriority"],
			["VISIBLE PRESSURE", "visiblePressure"],
			["DECISION APPROACH", "decisionApproach"]
		]:
			var bearing_spec: Array = bearing_spec_v as Array
			var bearing_value: String = str(narrative_profile.get(str(bearing_spec[1]), "")).strip_edges()
			if bearing_value.is_empty():
				continue
			var bearing_row := VBoxContainer.new()
			bearing_row.add_theme_constant_override("separation", 2)
			bearings_vb.add_child(bearing_row)
			var bearing_label := Label.new()
			bearing_label.text = str(bearing_spec[0])
			UITokens.style_mono_label(bearing_label, 9, UITokens.BRASS)
			bearing_row.add_child(bearing_label)
			var bearing_text := Label.new()
			bearing_text.text = bearing_value
			bearing_text.autowrap_mode = TextServer.AUTOWRAP_WORD
			UITokens.style_serif_label(bearing_text, 12, UITokens.INK_DARK)
			bearing_row.add_child(bearing_text)


	var historical_biography: Dictionary = Vault.get_historical_biography(cid)
	if not historical_biography.is_empty():
		lv.add_child(_make_crimson_ribbon("II. Historical Biography & Past Stories"))
		var historical_lbl := Label.new()
		historical_lbl.text = str(historical_biography.get("publicBiography", "")).strip_edges()
		historical_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(historical_lbl, 13, UITokens.INK_DARK)
		lv.add_child(historical_lbl)
		var boundary_lbl := Label.new()
		boundary_lbl.text = "RETROSPECTIVE RECORD · %s · PUBLIC-SAFE SUMMARY. Private authorial motives and unresolved evidence are not treated as starting character knowledge." % str(historical_biography.get("archiveRecordId", "ARCHIVE REFERENCE"))
		boundary_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(boundary_lbl, 9, UITokens.INK_MUTED)
		lv.add_child(boundary_lbl)

	# Canonical Quote Plaque (when present on character record)
	var quote_txt: String = str(ch.get("quote", "")).strip_edges()
	if not quote_txt.is_empty():
		var q_panel := PanelContainer.new()
		q_panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var q_lbl := Label.new()
		q_lbl.text = "\"%s\"" % quote_txt
		q_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(q_lbl, 13, UITokens.INK_MUTED, true)
		q_panel.add_child(q_lbl)
		lv.add_child(q_panel)

	# Traits & Office Chips (authentic traits if populated, plus canonical office/polity/seat tags)
	var traits_raw: Variant = ch.get("traits", [])
	var traits_arr: Array = traits_raw as Array if typeof(traits_raw) == TYPE_ARRAY else []
	var tag_flow := HFlowContainer.new()
	tag_flow.add_theme_constant_override("h_separation", 6)
	tag_flow.add_theme_constant_override("v_separation", 6)
	lv.add_child(tag_flow)
	tag_flow.add_child(_make_vellum_tag("ROLE: %s" % role_label.to_upper()))
	tag_flow.add_child(_make_vellum_tag("POLITY: %s" % pol_name.to_upper()))
	tag_flow.add_child(_make_vellum_tag("SEAT: %s" % seat_name.to_upper()))
	if bool(ch.get("atBlackthorneDay1", false)):
		tag_flow.add_child(_make_vellum_tag("AT BLACKTHORNE · DAY 1"))
	for tr_v: Variant in traits_arr:
		var tr_str: String = str(tr_v).strip_edges()
		if not tr_str.is_empty():
			tag_flow.add_child(_make_vellum_tag(tr_str.to_upper()))

	# Office and expertise are displayed separately from personality claims.
	var specialisms: Array = ch.get("specialisms", []) as Array
	if not specialisms.is_empty():
		lv.add_child(_make_crimson_ribbon("Office & Specialisms"))
		var spec_flow := HFlowContainer.new()
		spec_flow.add_theme_constant_override("h_separation", 6)
		spec_flow.add_theme_constant_override("v_separation", 6)
		lv.add_child(spec_flow)
		for item: Variant in specialisms:
			spec_flow.add_child(_make_vellum_tag(str(item).to_upper()))

	# Seven-attribute evidence assessment shared with the Royal Court.
	lv.add_child(_make_dossier_stat_assessment(ch))

	# Sworn Companions / Canonical House Standing Strip
	var comp_hdr := Label.new()
	comp_hdr.text = "Sworn War-Mount & Hound Companion" if is_eldar else "Sworn Seat & Recorded Standing"
	UITokens.style_display_label(comp_hdr, 14, UITokens.INK_DARK)
	lv.add_child(comp_hdr)

	var comp_hb := HBoxContainer.new()
	comp_hb.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	comp_hb.add_theme_constant_override("separation", 10)
	lv.add_child(comp_hb)
	if is_eldar:
		comp_hb.add_child(_make_companion_card("Mortuus", "Destrier Warhorse · Imperial Charger", "Towering black northern destrier barded in cold slate steel; trained to endure lance impacts and winter mountain passes.", "res://assets/ui/companion_mortuus.jpg"))
		comp_hb.add_child(_make_companion_card("Vargan", "Northern Wolf · Scarred Alpine Hound", "Battle-scarred black highland wolf bound solely to Eldar Garamov; shadows Blackthorne frontier patrols.", "res://assets/ui/companion_vargan.jpg"))
	else:
		var seat_sum: String = str(seat_dict.get("summary", "")).strip_edges()
		if loc_id.is_empty() and not location_label.is_empty():
			seat_sum = "%s. Campaign-discovery figure; no surveyed settlement, registered polity or Day-1 court presence is asserted." % location_label
		elif seat_sum.is_empty():
			seat_sum = "Surveyed seat of %s under %s on Campaign Day 1 · Dawn Watch." % [seat_name, pol_name]
		else:
			seat_sum = _truncate_clean(seat_sum, 145)
		var stats_line: String = _summarize_top_stats(ch)
		comp_hb.add_child(_make_companion_card(seat_name, pol_name, seat_sum, ""))
		var profile_caption: String = "Peak-Human Canon" if is_eldar else "Provisional Role Profile · Editorial Estimate"
		comp_hb.add_child(_make_companion_card(role_label, profile_caption, stats_line, ""))
		var family_companions: Array = Vault.get_family_companions(cid)
		if not family_companions.is_empty():
			var animal_hdr := Label.new()
			animal_hdr.text = "HOUSEHOLD ANIMAL COMPANION & CARE"
			UITokens.style_display_label(animal_hdr, 13, UITokens.INK_DARK)
			lv.add_child(animal_hdr)
			var animal_hb := HBoxContainer.new()
			animal_hb.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
			animal_hb.add_theme_constant_override("separation", 10)
			lv.add_child(animal_hb)
			for companion_v: Variant in family_companions:
				if typeof(companion_v) != TYPE_DICTIONARY:
					continue
				var companion: Dictionary = companion_v as Dictionary
				animal_hb.add_child(_make_companion_card(
					str(companion.get("name", "Animal Companion")),
					str(companion.get("species", "Domestic animal")) + " · " + str(companion.get("role", "Companion")),
					str(companion.get("description", "")) + "\nCARE: " + str(companion.get("care", "")),
					str(companion.get("imagePath", ""))
				))

	# Left Page Footer Bar (Pinned cleanly below scroll area)
	var footer_hb := HBoxContainer.new()
	footer_hb.add_theme_constant_override("separation", 10)
	left_root.add_child(footer_hb)

	var b_back := Button.new()
	b_back.text = "Return to Previous Record"
	b_back.custom_minimum_size = Vector2(180, 36)
	b_back.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b_back.pressed.connect(func() -> void: back_requested.emit())
	footer_hb.add_child(b_back)

	var b_locate := Button.new()
	b_locate.text = "Locate on Atlas" if not loc_id.is_empty() else "Location Not Recorded"
	b_locate.disabled = loc_id.is_empty()
	b_locate.custom_minimum_size = Vector2(168, 36)
	b_locate.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.apply_gold_cta_style(b_locate)
	var target_loc_id: String = loc_id
	b_locate.pressed.connect(func() -> void: locate_on_atlas_requested.emit(target_loc_id))
	footer_hb.add_child(b_locate)

	# =========================================================================
	# RIGHT ILLUMINATED VELLUM PAGE
	# =========================================================================
	var right_page := PanelContainer.new()
	right_page.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_page.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_page.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(right_page)

	var right_scroll := ScrollContainer.new()
	right_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	right_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_ALWAYS
	right_page.add_child(right_scroll)

	var rv := VBoxContainer.new()
	rv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rv.add_theme_constant_override("separation", 10)
	right_scroll.add_child(rv)

	# Live Trust & Loyalty Standing Bar
	var trust_val: int = _resolve_character_trust(ch, cid, is_eldar)
	var trust_tier: String = _trust_tier_label(trust_val, is_eldar)
	var trust_card := PanelContainer.new()
	trust_card.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	rv.add_child(trust_card)

	var tvb := VBoxContainer.new()
	tvb.add_theme_constant_override("separation", 6)
	trust_card.add_child(tvb)

	var thb := HBoxContainer.new()
	thb.add_theme_constant_override("separation", 8)
	tvb.add_child(thb)

	var t_lbl := Label.new()
	t_lbl.text = "TRUST & LOYALTY STANDING · %s" % trust_tier.to_upper()
	t_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_display_label(t_lbl, 13, UITokens.BRASS_BRIGHT)
	thb.add_child(t_lbl)

	var t_num := Label.new()
	t_num.text = "%d / 100" % trust_val
	UITokens.style_mono_label(t_num, 14, UITokens.IVORY)
	thb.add_child(t_num)

	var trust_bar: ProgressBar = UITokens.make_brass_progress_bar(float(trust_val))
	trust_bar.custom_minimum_size = Vector2(140, 12)
	tvb.add_child(trust_bar)

	# Seven directed relationship axes remain independent and can differ by direction.
	var relationship_panel := PanelContainer.new()
	relationship_panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	rv.add_child(relationship_panel)
	var relationship_vb := VBoxContainer.new()
	relationship_vb.add_theme_constant_override("separation", 6)
	relationship_panel.add_child(relationship_vb)
	var relationship_hdr := Label.new()
	relationship_hdr.text = "DIRECTED RELATIONSHIP PROFILE"
	UITokens.style_display_label(relationship_hdr, 14, UITokens.INK_DARK)
	relationship_vb.add_child(relationship_hdr)
	var relationship_note := Label.new()
	relationship_note.text = "Each direction is independent. UNRATED means no numeric baseline or recorded event exists for that axis."
	relationship_note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(relationship_note, 11, UITokens.INK_MUTED, true)
	relationship_vb.add_child(relationship_note)
	var direction_hb := HBoxContainer.new()
	direction_hb.add_theme_constant_override("separation", 8)
	relationship_vb.add_child(direction_hb)
	direction_hb.add_child(_make_relationship_direction_card("ELDAR → %s" % cname.to_upper(), "eldar_garamov", cid))
	direction_hb.add_child(_make_relationship_direction_card("%s → ELDAR" % cname.to_upper(), cid, "eldar_garamov"))

	# Dark-Slate Epistemic Panel with Crimson Ribbon II + Wax Seal
	var epi_panel := PanelContainer.new()
	epi_panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	rv.add_child(epi_panel)

	var ev := VBoxContainer.new()
	ev.add_theme_constant_override("separation", 8)
	epi_panel.add_child(ev)

	ev.add_child(_make_crimson_ribbon("II. Secrets & Intelligence (Epistemic Separation)"))

	var epi_sub := Label.new()
	epi_sub.text = "Strictly distinguishes verified knowledge from subjective convictions and unconfirmed rumors."
	epi_sub.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(epi_sub, 12, UITokens.IVORY_MUTED, true)
	ev.add_child(epi_sub)

	var epi_data: Dictionary = _resolve_epistemic_data(ch, cid, is_eldar, pol_name, seat_name)
	var facts_txt: String = str(epi_data.get("facts", ""))
	var beliefs_txt: String = str(epi_data.get("beliefs", ""))
	var rumors_txt: String = str(epi_data.get("rumors", ""))

	var fact_hb := HBoxContainer.new()
	fact_hb.add_theme_constant_override("separation", 10)
	ev.add_child(fact_hb)
	var seal := TextureRect.new()
	seal.texture = UITokens.icon("wax_seal")
	seal.custom_minimum_size = Vector2(30, 30)
	seal.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	seal.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	seal.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	fact_hb.add_child(seal)
	var fact_lbl := Label.new()
	fact_lbl.text = "ESTABLISHED FACTS (VERIFIED RECORD)\n%s" % facts_txt
	fact_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	fact_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_ui_label(fact_lbl, 13, Color("#F2EBDC"))
	fact_hb.add_child(fact_lbl)

	ev.add_child(_make_epistemic_row("CHARACTER BELIEFS", beliefs_txt))
	ev.add_child(_make_epistemic_row("UNCONFIRMED RUMORS", rumors_txt))

	# Chronicle & Story-Card Mentions (from linked Royal Archive records + Live Campaign Chronicle)
	var men_hdr := Label.new()
	men_hdr.text = "Chronicle & Story-Card Mentions"
	UITokens.style_display_label(men_hdr, 14, UITokens.INK_DARK)
	rv.add_child(men_hdr)

	var chronicle_hits: Array = _find_chronicle_mentions(cname)
	if matching_cards.is_empty() and chronicle_hits.is_empty():
		var empty_m := PanelContainer.new()
		empty_m.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var em_lbl := Label.new()
		em_lbl.text = "No separate Royal Archive Story Card or live Campaign Chronicle mention recorded yet for %s on %s." % [cname, CampaignState.get_date_label()]
		em_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(em_lbl, 12, UITokens.INK_MUTED, true)
		empty_m.add_child(em_lbl)
		rv.add_child(empty_m)
	else:
		for ch_entry_v: Variant in chronicle_hits:
			var ch_card := PanelContainer.new()
			ch_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
			var ch_lbl := Label.new()
			ch_lbl.text = "CHRONICLE · %s" % str(ch_entry_v)
			ch_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
			UITokens.style_ui_label(ch_lbl, 12, UITokens.INK_DARK)
			ch_card.add_child(ch_lbl)
			rv.add_child(ch_card)
		for card_v: Variant in matching_cards:
			var card: Dictionary = card_v as Dictionary
			rv.add_child(_make_story_mention_card(card))

	# Relationships are navigable and always point to registered character IDs.
	var relationships: Array = ch.get("relationships", []) as Array
	if not relationships.is_empty():
		var rel_hdr := Label.new()
		rel_hdr.text = "Relationships & Institutional Connections"
		UITokens.style_display_label(rel_hdr, 14, UITokens.INK_DARK)
		rv.add_child(rel_hdr)
		for relation_v: Variant in relationships:
			if typeof(relation_v) != TYPE_DICTIONARY:
				continue
			var relation: Dictionary = relation_v as Dictionary
			var target_id: String = str(relation.get("targetId", ""))
			var target_id_cap: String = target_id
			var target: Dictionary = Vault.characters_by_id.get(target_id, {}) as Dictionary
			var rel_row := PanelContainer.new()
			rel_row.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
			var rel_hb := HBoxContainer.new()
			rel_hb.add_theme_constant_override("separation", 8)
			rel_row.add_child(rel_hb)
			var rel_text := Label.new()
			rel_text.text = "%s — %s" % [str(target.get("name", target_id.replace("_", " ").capitalize())), str(relation.get("description", "Recorded connection"))]
			rel_text.autowrap_mode = TextServer.AUTOWRAP_WORD
			rel_text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			UITokens.style_serif_label(rel_text, 12, UITokens.INK_DARK)
			rel_hb.add_child(rel_text)
			if not target.is_empty():
				var rel_btn := Button.new()
				rel_btn.text = "Open"
				rel_btn.custom_minimum_size = Vector2(62, 28)
				rel_btn.pressed.connect(func() -> void: open_character_requested.emit(target_id_cap))
				rel_hb.add_child(rel_btn)
			rv.add_child(rel_row)

	# Traumas, Scars & Historical Milestones
	var sc_hdr := Label.new()
	sc_hdr.text = "Historical Milestones & Scars"
	UITokens.style_display_label(sc_hdr, 14, UITokens.INK_DARK)
	rv.add_child(sc_hdr)

	var milestones: Array = _build_milestones(ch, is_eldar, cname, ctitle, role_label, pol_name, seat_name)
	if milestones.is_empty():
		var no_milestones := Label.new()
		no_milestones.text = "No separately verified life-history milestones are currently indexed for this character. Consult the linked archive references for the records that are available."
		no_milestones.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(no_milestones, 12, UITokens.INK_MUTED, true)
		rv.add_child(no_milestones)
	for m: Variant in milestones:
		var a: Array = m as Array
		var mcard := PanelContainer.new()
		mcard.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
		var mhb := HBoxContainer.new()
		mhb.add_theme_constant_override("separation", 10)
		mcard.add_child(mhb)
		var tag := Label.new()
		tag.text = str(a[0])
		tag.custom_minimum_size = Vector2(28, 0)
		tag.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		UITokens.style_display_label(tag, 14, UITokens.BRASS_BRIGHT)
		mhb.add_child(tag)
		var desc := Label.new()
		desc.text = "%s — %s" % [str(a[1]), str(a[2])]
		desc.autowrap_mode = TextServer.AUTOWRAP_WORD
		desc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITokens.style_ui_label(desc, 12, UITokens.IVORY)
		mhb.add_child(desc)
		rv.add_child(mcard)

func _make_relationship_direction_card(title_text: String, source_id: String, target_id: String) -> PanelContainer:
	var card := PanelContainer.new()
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	card.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 4)
	card.add_child(body)
	var title_lbl := Label.new()
	title_lbl.text = title_text
	title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(title_lbl, 10, UITokens.BRASS_BRIGHT)
	body.add_child(title_lbl)
	var axes: Array = [
		["Trust", "trust"],
		["Standing", "standing"],
		["Deterrence", "deterrence"],
		["Respect", "respect"],
		["Loyalty", "loyalty"],
		["Affection", "affection"],
		["Resentment", "resentment"]
	]
	for axis_v: Variant in axes:
		var axis_row: Array = axis_v as Array
		var key: String = str(axis_row[1])
		var value: int = int(CampaignState.get_relationship_axis_value(source_id, target_id, key))
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 5)
		body.add_child(row)
		var name_lbl := Label.new()
		name_lbl.text = str(axis_row[0])
		name_lbl.custom_minimum_size = Vector2(76, 0)
		UITokens.style_ui_label(name_lbl, 10, UITokens.IVORY)
		row.add_child(name_lbl)
		var value_lbl := Label.new()
		value_lbl.text = "UNRATED" if value < 0 else "%d/100" % value
		value_lbl.custom_minimum_size = Vector2(62, 0)
		value_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		UITokens.style_mono_label(value_lbl, 10, UITokens.IVORY_MUTED)
		row.add_child(value_lbl)
		var bar: ProgressBar = UITokens.make_brass_progress_bar(float(maxi(0, value)))
		bar.custom_minimum_size = Vector2(0, 7)
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bar.show_percentage = false
		bar.visible = value >= 0
		row.add_child(bar)
	return card


func _resolve_character_trust(ch: Dictionary, cid: String, is_eldar: bool) -> int:
	if is_eldar:
		return 100
	if CampaignState.has_method("get_character_trust"):
		var raw: Variant = CampaignState.call("get_character_trust", cid)
		if typeof(raw) == TYPE_INT or typeof(raw) == TYPE_FLOAT:
			return clampi(int(raw), 0, 100)
	var pol_id: String = str(ch.get("polityId", ""))
	if pol_id == "garamov_domain":
		return 82 if bool(ch.get("atBlackthorneDay1", false)) else 74
	if pol_id == "valedorn":
		return 56
	if pol_id == "hollow_crown":
		return 25
	return 50

func _trust_tier_label(val: int, is_eldar: bool) -> String:
	if is_eldar:
		return "Sovereign Authority"
	if val >= 85:
		return "Unshakable Oath"
	if val >= 70:
		return "Steadfast"
	if val >= 55:
		return "Cordial"
	if val >= 40:
		return "Guarded"
	return "Wary"

func _resolve_epistemic_data(ch: Dictionary, cid: String, is_eldar: bool, pol_name: String, seat_name: String) -> Dictionary:
	var fallback_facts: String = "No individually attributed facts are recorded in this character's intelligence ledger."
	var fallback_beliefs: String = "No personal belief is individually attributed to this character in the current record."
	var fallback_rumors: String = "No unconfirmed rumor is individually attributed to this character in the current record."

	# Do not substitute generic world knowledge for a character-specific knowledge record.
	if CampaignState.has_method("get_character_epistemic") and CampaignState.epistemic_ledger.has(cid):
		var raw_epi: Variant = CampaignState.call("get_character_epistemic", cid)
		if typeof(raw_epi) == TYPE_DICTIONARY:
			var epi_d: Dictionary = raw_epi as Dictionary
			var f_str: String = _join_epistemic_field(epi_d.get("facts", null))
			var b_str: String = _join_epistemic_field(epi_d.get("beliefs", null))
			var r_str: String = _join_epistemic_field(epi_d.get("rumors", null))
			return {
				"facts": f_str if not f_str.is_empty() else fallback_facts,
				"beliefs": b_str if not b_str.is_empty() else fallback_beliefs,
				"rumors": r_str if not r_str.is_empty() else fallback_rumors
			}
	return {
		"facts": fallback_facts,
		"beliefs": fallback_beliefs,
		"rumors": fallback_rumors
	}

func _join_epistemic_field(val: Variant) -> String:
	if typeof(val) == TYPE_STRING:
		return str(val).strip_edges()
	if typeof(val) == TYPE_ARRAY:
		var arr: Array = val as Array
		var parts: PackedStringArray = PackedStringArray()
		for item: Variant in arr:
			var s: String = str(item).strip_edges()
			if not s.is_empty():
				parts.append(s)
		return " · ".join(parts)
	return ""

func _find_character_archive_cards(ch: Dictionary) -> Array:
	var ids_raw: Array = ch.get("archiveRecordIds", []) as Array
	var id_strs: Dictionary = {}
	for iv: Variant in ids_raw:
		id_strs[str(iv)] = true
	var primary_str: String = str(ch.get("primaryArchiveRecordId", "")) if ch.get("primaryArchiveRecordId", null) != null else ""
	var found: Array = []
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		var card_id_str: String = str(card.get("id", ""))
		if (not primary_str.is_empty() and card_id_str == primary_str) or id_strs.has(card_id_str):
			if str(card.get("visibility", "public")) == "confidential" and not CampaignState.has_cassian_inquiry_access():
				continue
			found.append(card)
	return found

func _compose_canonical_biography(ch: Dictionary, cname: String, ctitle: String, role_label: String, pol_name: String, seat_name: String) -> String:
	var direct_summary: String = str(ch.get("summary", "")).strip_edges()
	if not direct_summary.is_empty():
		return direct_summary
	var direct_bio: String = str(ch.get("bio", "")).strip_edges()
	if not direct_bio.is_empty():
		return _truncate_clean(direct_bio, 245)
	var presence: String = "Present at Blackthorne Keep on Campaign Day 1 Dawn Watch." if bool(ch.get("atBlackthorneDay1", false)) else "Recorded at %s under %s on Campaign Day 1 Dawn Watch." % [seat_name, pol_name]
	return "%s is recorded as %s within %s. %s No longer verified biography is displayed in place of missing history." % [cname, ctitle, pol_name, presence]

func _strip_canon_tags(raw: String) -> String:
	var txt: String = raw.strip_edges()
	var cut_idx: int = txt.find("[PEAK PRESENCE:")
	if cut_idx > 0:
		txt = txt.substr(0, cut_idx).strip_edges()
	var rule_idx: int = txt.find("GLOBAL WORLD RULE:")
	if rule_idx > 0:
		txt = txt.substr(0, rule_idx).strip_edges()
	return txt.replace("\n\n", " ").replace("\n", " ").strip_edges()

func _truncate_clean(txt: String, max_len: int) -> String:
	if txt.length() <= max_len:
		return txt
	var slice: String = txt.substr(0, max_len)
	var last_dot: int = slice.rfind(".")
	if last_dot >= int(max_len * 0.55):
		return slice.substr(0, last_dot + 1)
	var last_space: int = slice.rfind(" ")
	if last_space > 20:
		return slice.substr(0, last_space) + "..."
	return slice + "..."

func _make_dossier_stat_assessment(ch: Dictionary) -> Control:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 7)
	panel.add_child(root)

	root.add_child(_make_crimson_ribbon("II. Recorded Aptitudes & Evidence"))
	var intro := Label.new()
	intro.text = "Full-roster reassessment: every one of the %d registered characters has eight separately reviewed editorial scores. Each card defines the attribute, cites this character's biography or bounded office evidence, explains why it supports the score, and states confidence. These are not canon abilities or campaign-simulation inputs." % Vault.characters.size()
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(intro, 11, UITokens.INK_MUTED, true)
	root.add_child(intro)

	var stats: Dictionary = ch.get("dossierStats", ch.get("stats", {})) as Dictionary
	var rationales: Dictionary = ch.get("dossierStatsRationales", {}) as Dictionary
	var definitions: Array = [
		["HONOUR", "honour"], ["COMMAND", "command"], ["MARTIAL", "martial"], ["INTELLIGENCE", "intelligence"],
		["DIPLOMACY", "diplomacy"], ["INTRIGUE", "intrigue"],
		["STEWARDSHIP", "stewardship"], ["RESOLVE", "resolve"]
	]
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	root.add_child(grid)

	for pair_v: Variant in definitions:
		var pair: Array = pair_v as Array
		var key: String = str(pair[1])
		var score: int = int(stats.get(key, 50))
		var item := PanelContainer.new()
		item.custom_minimum_size = Vector2(0, 164)
		item.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
		grid.add_child(item)

		var item_root := VBoxContainer.new()
		item_root.add_theme_constant_override("separation", 4)
		item.add_child(item_root)

		var header := HBoxContainer.new()
		header.add_theme_constant_override("separation", 6)
		item_root.add_child(header)

		var name_lbl := Label.new()
		name_lbl.text = str(pair[0])
		name_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITokens.style_display_label(name_lbl, 12, UITokens.INK_DARK)
		header.add_child(name_lbl)

		var value_lbl := Label.new()
		value_lbl.text = "%d / 100" % score
		UITokens.style_mono_label(value_lbl, 12, UITokens.INK_DARK)
		header.add_child(value_lbl)

		var reason_lbl := Label.new()
		reason_lbl.text = str(rationales.get(key, "No individual evidence note is recorded for this aptitude."))
		reason_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		reason_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		reason_lbl.custom_minimum_size = Vector2(0, 112)
		UITokens.style_serif_label(reason_lbl, 10, UITokens.INK_MUTED, true)
		item_root.add_child(reason_lbl)

	return panel


func _summarize_top_stats(ch: Dictionary) -> String:
	var st_raw: Variant = ch.get("dossierStats", ch.get("stats", {}))
	var st: Dictionary = st_raw as Dictionary if typeof(st_raw) == TYPE_DICTIONARY else {}
	return "Honour %d · Command %d · Martial %d · Intelligence %d · Diplomacy %d · Intrigue %d · Stewardship %d · Resolve %d" % [
		int(st.get("honour", 65)), int(st.get("command", 65)), int(st.get("martial", 65)), int(st.get("intelligence", 65)),
		int(st.get("diplomacy", 65)), int(st.get("intrigue", 65)),
		int(st.get("stewardship", 65)), int(st.get("resolve", 65))
	]

func _find_chronicle_mentions(cname: String) -> Array:
	var hits: Array = []
	var q: String = cname.to_lower()
	if q.length() < 4:
		return hits
	for entry_v: Variant in CampaignState.chronicle:
		var line: String = str(entry_v)
		if line.to_lower().contains(q):
			hits.append(line)
			if hits.size() >= 2:
				break
	return hits

func _build_milestones(ch: Dictionary, is_eldar: bool, cname: String, ctitle: String, role_label: String, pol_name: String, seat_name: String) -> Array:
	if is_eldar:
		return [
			["I", "Frostgate Betrayal (Age 15)", "Truce-flag execution of Roderan at Frostgate Outer Hall; the event is part of Eldar's established history."],
			["II", "Restoration of Blackthorne (Age 20)", "Eldar restored the ancestral citadel and established the base of House Garamov's renewed authority."],
			["III", "Founding of the Black Banner (Age 21)", "Eldar founded the sworn military brotherhood; 200 central cadre are active at Campaign Day 1."],
			["IV", "Second Garamov Compact (Age 25)", "Formal compact recognition established Eldar's restored sovereign office."],
			["V", "Marriage to Aliya (Age 31)", "Aliya became Grand Duchess by marriage while retaining her name and independent judgement."]
		]
	var out: Array = []
	var raw: Variant = ch.get("milestones", [])
	if typeof(raw) != TYPE_ARRAY:
		return out
	var index: int = 0
	for milestone_v: Variant in raw:
		if typeof(milestone_v) == TYPE_DICTIONARY:
			var m: Dictionary = milestone_v as Dictionary
			index += 1
			out.append([_roman_numeral(index), str(m.get("period", "Recorded")), "%s — %s" % [str(m.get("title", "Milestone")), str(m.get("detail", ""))]])
		elif typeof(milestone_v) == TYPE_ARRAY:
			out.append(milestone_v)
	return out

func _roman_numeral(value: int) -> String:
	var numerals: Array = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]
	var remaining: int = value
	var result: String = ""
	for pair_v: Variant in numerals:
		var pair: Array = pair_v as Array
		while remaining >= int(pair[0]):
			result += str(pair[1])
			remaining -= int(pair[0])
	return result

func _make_story_mention_card(card: Dictionary) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 4)
	p.add_child(vb)

	var title_txt: String = str(card.get("title", "Royal Archive Record"))
	var type_txt: String = str(card.get("type", "Archive")).to_upper()
	var full_txt: String = _strip_canon_tags(str(card.get("entry", "")))
	var short_txt: String = _truncate_clean(full_txt, 175)

	var top_hb := HBoxContainer.new()
	top_hb.add_theme_constant_override("separation", 6)
	vb.add_child(top_hb)

	var title_lbl := Label.new()
	title_lbl.text = "%s · %s" % [title_txt, type_txt]
	title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_ui_label(title_lbl, 12, UITokens.INK_DARK)
	top_hb.add_child(title_lbl)

	var body_lbl := Label.new()
	body_lbl.text = short_txt
	body_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(body_lbl, 12, UITokens.INK_MUTED)
	vb.add_child(body_lbl)

	if full_txt.length() > short_txt.length() + 10:
		var toggle_btn := Button.new()
		toggle_btn.text = "Read Excerpt"
		toggle_btn.custom_minimum_size = Vector2(96, 24)
		toggle_btn.add_theme_font_size_override("font_size", 11)
		toggle_btn.set_meta("expanded", false)
		toggle_btn.pressed.connect(func() -> void:
			if not is_instance_valid(body_lbl) or not is_instance_valid(toggle_btn):
				return
			var exp_now: bool = not bool(toggle_btn.get_meta("expanded"))
			toggle_btn.set_meta("expanded", exp_now)
			body_lbl.text = full_txt if exp_now else short_txt
			toggle_btn.text = "Collapse" if exp_now else "Read Excerpt"
		)
		top_hb.add_child(toggle_btn)
	return p

func _make_vellum_tag(txt: String) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	var l := Label.new()
	l.text = txt
	UITokens.style_mono_label(l, 10, UITokens.INK_DARK)
	p.add_child(l)
	return p

func _make_crimson_ribbon(txt: String) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", UITokens.make_crimson_ribbon_style())
	var l := Label.new()
	l.text = txt
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_display_label(l, 15, UITokens.IVORY)
	p.add_child(l)
	return p

func _make_companion_card(title_text: String, sub: String, body: String, img_path: String = "") -> PanelContainer:
	var p := PanelContainer.new()
	p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	p.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 10)
	p.add_child(hb)

	if not img_path.is_empty():
		var tex: Texture2D = null
		if ResourceLoader.exists(img_path):
			tex = ResourceLoader.load(img_path) as Texture2D
		if tex == null:
			var abs_p: String = ProjectSettings.globalize_path(img_path)
			if FileAccess.file_exists(abs_p):
				var im: Image = Image.load_from_file(abs_p)
				if im != null and not im.is_empty():
					tex = ImageTexture.create_from_image(im)
		if tex != null:
			var pf := PanelContainer.new()
			pf.custom_minimum_size = Vector2(92, 112)
			pf.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
			pf.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
			var tr := TextureRect.new()
			tr.texture = tex
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			pf.add_child(tr)
			hb.add_child(pf)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 4)
	hb.add_child(vb)
	var t := Label.new()
	t.text = title_text
	t.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(t, 14, UITokens.BRASS_BRIGHT)
	vb.add_child(t)
	var s := Label.new()
	s.text = sub
	s.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(s, 11, UITokens.BRASS)
	vb.add_child(s)
	var b := Label.new()
	b.text = body
	b.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(b, 13, Color("#E8DFCE"))
	vb.add_child(b)
	return p

func _make_epistemic_row(hdr: String, body: String) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 3)
	p.add_child(vb)
	var h := Label.new()
	h.text = hdr
	UITokens.style_ui_label(h, 11, UITokens.BRASS_BRIGHT)
	vb.add_child(h)
	var b := Label.new()
	b.text = body
	b.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(b, 13, Color("#E8DFCE"), true)
	vb.add_child(b)
	return p

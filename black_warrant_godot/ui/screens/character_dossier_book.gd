class_name CharacterDossierBook
extends HBoxContainer
## CharacterDossierBook — Illuminated 2-Page Open Book Character Dossier matching Gemini_Generated_Image_937608ad48de27f3.jpeg:
## Left Page: Dark-Oak Portrait Plaque, Crimson Ribbon "I. Biography & Personality", Sworn War-Mount & Hound Companions.
## Right Page: Crimson Ribbon "II. Secrets & Intelligence (Epistemic Separation)" + Wax Seal + Historical Scars & Milestones.

signal back_to_court_requested()

func populate(ch: Dictionary) -> void:
	for c: Node in get_children():
		c.queue_free()
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)

	var is_eldar: bool = str(ch.get("id", "")) == "eldar_garamov"
	var cname: String = str(ch.get("name", "Sovereign Figure"))
	var ctitle: String = str(ch.get("title", ch.get("role", "")))
	var pol_name: String = Vault.get_polity_name(str(ch.get("polityId", "")))

	# LEFT ILLUMINATED VELLUM PAGE
	var left_page := PanelContainer.new()
	left_page.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_page.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_page.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(left_page)

	var lv := VBoxContainer.new()
	lv.add_theme_constant_override("separation", 12)
	left_page.add_child(lv)

	# Dark-Oak Header Plaque (Portrait + Name + 5 Badges)
	var plaque := PanelContainer.new()
	plaque.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	lv.add_child(plaque)

	var phb := HBoxContainer.new()
	phb.add_theme_constant_override("separation", 14)
	plaque.add_child(phb)

	var p_frame := PanelContainer.new()
	p_frame.custom_minimum_size = Vector2(126, 152)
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
	pinfo.add_theme_constant_override("separation", 5)
	phb.add_child(pinfo)

	var l_loc := Label.new()
	l_loc.text = "%s · %s" % [pol_name, "Blackthorne Keep" if is_eldar else "Surveyed Seat"]
	UITokens.style_ui_label(l_loc, 12, UITokens.BRASS)
	pinfo.add_child(l_loc)

	var l_nm := Label.new()
	l_nm.text = cname.to_upper()
	UITokens.style_display_label(l_nm, 26, UITokens.IVORY)
	pinfo.add_child(l_nm)

	var l_tt := Label.new()
	l_tt.text = ctitle
	UITokens.style_serif_label(l_tt, 13, UITokens.IVORY_MUTED, true)
	pinfo.add_child(l_tt)

	var badge_hb := HBoxContainer.new()
	badge_hb.add_theme_constant_override("separation", 6)
	pinfo.add_child(badge_hb)
	for ic_n: String in ["host", "realm", "war_table", "keep", "court"]:
		var bp := PanelContainer.new()
		bp.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 1))
		bp.custom_minimum_size = Vector2(34, 34)
		var bi := TextureRect.new()
		bi.texture = UITokens.icon(ic_n)
		bi.custom_minimum_size = Vector2(20, 20)
		bi.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bi.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		bp.add_child(bi)
		badge_hb.add_child(bp)

	# Crimson Ribbon I: Biography & Personality
	lv.add_child(_make_crimson_ribbon("I. Biography & Personality"))

	var bio := Label.new()
	bio.autowrap_mode = TextServer.AUTOWRAP_WORD
	if is_eldar:
		bio.text = "Eldar Garamov is the stern, unyielding sovereign of Blackthorne Keep and Grand Duke of the Garamov Domain (100/100 peak-human across Honour, Command, Martial, Diplomacy, and Resolve). Born to the cold northern marches, he restored Blackthorne at twenty, founded the Black Banner at twenty-one, and won formal compact recognition at twenty-five; Day 1 opens at age thirty-two."
	else:
		var s: String = str(ch.get("summary", ch.get("quote", "Sworn noble officer recorded in the Great Survey Archive of Blackthorne Keep.")))
		bio.text = s if not s.is_empty() else "Sworn noble figure of the Seven Empires recorded in the Great Survey Archive of Blackthorne Keep."
	UITokens.style_serif_label(bio, 14, UITokens.INK_DARK)
	lv.add_child(bio)

	# Sworn Companions / Retinue Strip
	var comp_hdr := Label.new()
	comp_hdr.text = "Sworn War-Mount & Hound Companion" if is_eldar else "Sworn House Standing & Allegiance"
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
		comp_hb.add_child(_make_companion_card("Primary Seat", pol_name, "Recorded under the Great Survey Archive on Campaign Day 1 · Dawn Watch.", ""))
		comp_hb.add_child(_make_companion_card("Oath & Protocol", "Second Garamov Compact", "Strictly bound by feudal writ, winter supply law, and attested frontier records.", ""))

	var b_back := Button.new()
	b_back.text = "Return to Royal Court"
	b_back.custom_minimum_size = Vector2(200, 36)
	b_back.pressed.connect(func() -> void: back_to_court_requested.emit())
	lv.add_child(b_back)

	# RIGHT ILLUMINATED VELLUM PAGE
	var right_page := PanelContainer.new()
	right_page.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_page.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_page.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(right_page)

	var rv := VBoxContainer.new()
	rv.add_theme_constant_override("separation", 12)
	right_page.add_child(rv)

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

	var fact_hb := HBoxContainer.new()
	fact_hb.add_theme_constant_override("separation", 10)
	ev.add_child(fact_hb)
	var seal := TextureRect.new()
	seal.texture = UITokens.icon("wax_seal")
	seal.custom_minimum_size = Vector2(32, 32)
	seal.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	seal.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	fact_hb.add_child(seal)
	var fact_lbl := Label.new()
	fact_lbl.text = "ESTABLISHED FACTS (90% CONFIDENCE)\nCampaign Day 1 Dawn Watch at Blackthorne Keep: the 565 km closed frontier holds; no courier from Valedorn has reached Frostgate."
	fact_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	fact_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_ui_label(fact_lbl, 12, UITokens.IVORY)
	fact_hb.add_child(fact_lbl)

	ev.add_child(_make_epistemic_row("CHARACTER BELIEFS", "No unverified subjective convictions logged."))
	ev.add_child(_make_epistemic_row("UNCONFIRMED RUMORS", "No active rumors recorded on Day 1 Dawn Watch."))

	# Traumas, Scars & Historical Milestones
	var sc_hdr := Label.new()
	sc_hdr.text = "Historical Milestones & Scars"
	UITokens.style_display_label(sc_hdr, 15, UITokens.INK_DARK)
	rv.add_child(sc_hdr)

	var milestones: Array = [
		["I", "Frostgate Betrayal (Age 15)", "Truce-flag execution of Roderan at Frostgate Outer Hall; forged iron resolve."],
		["II", "Restoration of Blackthorne (Age 20)", "Rebuilt ancestral citadel from Graveglass Quarry stone and Slate Widow roofing."],
		["III", "Founding of the Black Banner (Age 21)", "Swore 1,000 disciplined northern soldiers (200 central cadre on active watch)."]
	]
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
				var im := Image.load_from_file(abs_p)
				if im != null and not im.is_empty():
					tex = ImageTexture.create_from_image(im)
		if tex != null:
			var pf := PanelContainer.new()
			pf.custom_minimum_size = Vector2(102, 124)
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
	UITokens.style_display_label(t, 15, UITokens.BRASS_BRIGHT)
	vb.add_child(t)
	var s := Label.new()
	s.text = sub
	UITokens.style_ui_label(s, 11, UITokens.BRASS)
	vb.add_child(s)
	var b := Label.new()
	b.text = body
	b.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(b, 12, UITokens.IVORY_MUTED)
	vb.add_child(b)
	return p

func _make_epistemic_row(hdr: String, body: String) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 2)
	p.add_child(vb)
	var h := Label.new()
	h.text = hdr
	UITokens.style_ui_label(h, 11, UITokens.BRASS)
	vb.add_child(h)
	var b := Label.new()
	b.text = body
	UITokens.style_serif_label(b, 12, UITokens.IVORY_MUTED, true)
	vb.add_child(b)
	return p

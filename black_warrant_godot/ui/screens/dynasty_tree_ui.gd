class_name DynastyTreeUI
extends VBoxContainer
## DynastyTreeUI — Multi-Generational House Lineage, Courtship/Marriage, Childbirth/Education Traits,
## Permadeath Toggle, Fallen Ancestors Ledger, and Seamless Heir Succession.

var _lbl_head: Label = null
var _lbl_spouse: Label = null
var _children_box: VBoxContainer = null
var _ancestors_box: VBoxContainer = null
var _tog_perm: SovereignToggle = null

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 10)

	var head_card := PanelContainer.new()
	head_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	add_child(head_card)
	var hhb := HBoxContainer.new()
	hhb.add_theme_constant_override("separation", 12)
	head_card.add_child(hhb)
	_lbl_head = Label.new()
	_lbl_head.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_display_label(_lbl_head, 15, UITokens.BRASS_BRIGHT)
	hhb.add_child(_lbl_head)
	var pl := Label.new()
	pl.text = "Permadeath:"
	UITokens.style_ui_label(pl, 12, UITokens.IVORY)
	hhb.add_child(pl)
	_tog_perm = SovereignToggle.new()
	hhb.add_child(_tog_perm)
	_tog_perm.set_state(CampaignState.dynasty_mgr.permadeath_enabled)
	_tog_perm.state_toggled.connect(func(on: bool) -> void:
		CampaignState.dynasty_mgr.set_permadeath_enabled(on)
		refresh()
	)

	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 14)
	add_child(split)

	var left_sheet := PanelContainer.new()
	left_sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_sheet.size_flags_stretch_ratio = 1.25
	left_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	split.add_child(left_sheet)
	var lvb := VBoxContainer.new()
	lvb.add_theme_constant_override("separation", 8)
	left_sheet.add_child(lvb)
	var lhdr := SectionHeader.new()
	lvb.add_child(lhdr)
	lhdr.configure("HOUSE LINEAGE & HEIRS", "365-DAY CALENDAR AGING · EDUCATION MILESTONES · SUCCESSION", true)
	_lbl_spouse = Label.new()
	_lbl_spouse.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_spouse, 13, UITokens.INK_DARK)
	lvb.add_child(_lbl_spouse)

	var act_hb := HBoxContainer.new()
	act_hb.add_theme_constant_override("separation", 8)
	var b_marry := Button.new()
	b_marry.text = "Seal Marriage (Aliya)"
	UITokens.apply_dilemma_button_style(b_marry, true)
	b_marry.pressed.connect(func() -> void:
		CampaignState.dynasty_mgr.seal_marriage("aliya_jamiyeva", "Lady Aliya Jamiyeva", "governor")
		CampaignState.state_changed.emit()
		refresh()
	)
	act_hb.add_child(b_marry)
	var b_heir := Button.new()
	b_heir.text = "Record Heir Birth"
	UITokens.apply_gold_cta_style(b_heir)
	b_heir.pressed.connect(func() -> void:
		var idx: int = CampaignState.dynasty_mgr.children.size() + 1
		CampaignState.dynasty_mgr.record_childbirth("Garamov Heir %d" % idx)
		refresh()
	)
	act_hb.add_child(b_heir)
	lvb.add_child(act_hb)

	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	lvb.add_child(sc)
	_children_box = VBoxContainer.new()
	_children_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_children_box.add_theme_constant_override("separation", 6)
	sc.add_child(_children_box)

	var right_sheet := PanelContainer.new()
	right_sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_sheet.size_flags_stretch_ratio = 0.85
	right_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	split.add_child(right_sheet)
	var rvb := VBoxContainer.new()
	rvb.add_theme_constant_override("separation", 8)
	right_sheet.add_child(rvb)
	var rhdr := SectionHeader.new()
	rvb.add_child(rhdr)
	rhdr.configure("FALLEN ANCESTORS", "SOVEREIGN MEMORIAL ROLL", true)
	_ancestors_box = VBoxContainer.new()
	_ancestors_box.add_theme_constant_override("separation", 5)
	rvb.add_child(_ancestors_box)

	refresh()

func refresh() -> void:
	var dyn: DynastyManager = CampaignState.dynasty_mgr
	_lbl_head.text = "%s · Age %d · Generation %d · %s" % [
		dyn.clan_head_name.to_upper(), dyn.clan_head_age, dyn.generation_number,
		"LIVING" if dyn.clan_head_alive else "FALLEN"
	]
	if dyn.spouse_id.is_empty():
		_lbl_spouse.text = "Unmarried · Eligible noble courtships open."
	else:
		_lbl_spouse.text = "Spouse: %s (Role: %s)" % [dyn.spouse_name, dyn.spouse_role.capitalize()]

	for c: Node in _children_box.get_children():
		c.queue_free()
	if dyn.children.is_empty():
		var e := Label.new()
		e.text = "No heirs recorded yet. Seal marriage or record a birth to prepare succession."
		UITokens.style_serif_label(e, 12, UITokens.INK_MUTED, true)
		_children_box.add_child(e)
	for ch: Dictionary in dyn.children:
		var cid: String = str(ch["id"])
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 6)
		card.add_child(row)
		var l := Label.new()
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var traits_arr: Array = ch.get("traits", []) as Array
		l.text = "%s · Age %d · Traits: %s" % [str(ch["name"]), int(ch["age"]), ", ".join(traits_arr)]
		UITokens.style_ui_label(l, 12, UITokens.INK_DARK)
		row.add_child(l)
		var cap_cid: String = cid
		var b_ed := Button.new()
		b_ed.text = "Educate"
		UITokens.apply_dilemma_button_style(b_ed, false)
		b_ed.pressed.connect(func() -> void:
			dyn.apply_education_milestone(cap_cid, "Tactical Discipline")
			refresh()
		)
		row.add_child(b_ed)
		if int(ch["age"]) >= 16:
			var b_suc := Button.new()
			b_suc.text = "Crown Heir"
			UITokens.apply_gold_cta_style(b_suc)
			b_suc.pressed.connect(func() -> void:
				dyn.transfer_clan_leadership(cap_cid)
				CampaignState.state_changed.emit()
				refresh()
			)
			row.add_child(b_suc)
		_children_box.add_child(card)

	for a: Node in _ancestors_box.get_children():
		a.queue_free()
	if dyn.fallen_ancestors.is_empty():
		var ae := Label.new()
		ae.text = "No fallen heads recorded in this chronicle."
		UITokens.style_serif_label(ae, 12, UITokens.INK_MUTED, true)
		_ancestors_box.add_child(ae)
	for anc: Dictionary in dyn.fallen_ancestors:
		var al := Label.new()
		al.text = "Gen %d · %s (Aged %d)" % [int(anc.get("generation", 1)), str(anc.get("name", "")), int(anc.get("age_at_passing", 0))]
		UITokens.style_serif_label(al, 12, UITokens.INK_DARK)
		_ancestors_box.add_child(al)

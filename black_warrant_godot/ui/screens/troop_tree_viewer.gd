class_name TroopTreeViewer
extends VBoxContainer
## TroopTreeViewer — 8-Culture x 6-Tier Branching Troop Tree Inspector with 3D SubViewport preview
## and relation-gated settlement notable recruitment slots.

signal closed()

var _culture_id: String = "garam"
var _settlement_id: String = "blackthorne_keep"
var _relation_score: int = 55
var _tree_box: VBoxContainer = null
var _recruit_box: VBoxContainer = null
var _lbl_selected: Label = null
var _lbl_status: Label = null
var _preview_root: Node3D = null
var _preview_cam: Camera3D = null
var _culture_buttons: Dictionary = {}

func setup(initial_culture: String = "garam", settlement_id: String = "blackthorne_keep", relation: int = 55) -> void:
	_culture_id = initial_culture if TroopTreeDB.CULTURE_IDS.has(initial_culture) else "garam"
	_settlement_id = settlement_id
	_relation_score = relation
	if _tree_box != null:
		refresh()

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 10)

	var top_hb := HBoxContainer.new()
	top_hb.add_theme_constant_override("separation", 6)
	add_child(top_hb)
	for cid: String in TroopTreeDB.CULTURE_IDS:
		var btn := Button.new()
		btn.text = cid.replace("_", " ").capitalize()
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.add_theme_font_size_override("font_size", 11)
		var cap_cid: String = cid
		btn.pressed.connect(func() -> void:
			_culture_id = cap_cid
			refresh()
		)
		top_hb.add_child(btn)
		_culture_buttons[cid] = btn

	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 14)
	add_child(split)

	var left_sheet := PanelContainer.new()
	left_sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_sheet.size_flags_stretch_ratio = 1.45
	left_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	split.add_child(left_sheet)

	var lvb := VBoxContainer.new()
	lvb.add_theme_constant_override("separation", 6)
	left_sheet.add_child(lvb)
	var hdr := SectionHeader.new()
	lvb.add_child(hdr)
	hdr.configure("8-CULTURE BRANCHING TROOP TREES", "TIERS I–VI · XP & WARHORSE PROMOTION GATES", true)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	lvb.add_child(scroll)
	_tree_box = VBoxContainer.new()
	_tree_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_tree_box.add_theme_constant_override("separation", 5)
	scroll.add_child(_tree_box)

	var right_vb := VBoxContainer.new()
	right_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_vb.size_flags_stretch_ratio = 0.95
	right_vb.add_theme_constant_override("separation", 10)
	split.add_child(right_vb)

	var preview_card := PanelContainer.new()
	preview_card.custom_minimum_size = Vector2(260, 210)
	preview_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	right_vb.add_child(preview_card)
	var pvb := VBoxContainer.new()
	pvb.add_theme_constant_override("separation", 6)
	preview_card.add_child(pvb)

	var sv_cont := SubViewportContainer.new()
	sv_cont.stretch = true
	sv_cont.custom_minimum_size = Vector2(240, 148)
	sv_cont.size_flags_vertical = Control.SIZE_EXPAND_FILL
	pvb.add_child(sv_cont)
	var sv := SubViewport.new()
	sv.size = Vector2i(320, 200)
	sv.own_world_3d = true
	sv.render_target_update_mode = SubViewport.UPDATE_WHEN_VISIBLE
	sv_cont.add_child(sv)
	_preview_root = Node3D.new()
	sv.add_child(_preview_root)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-35.0, 25.0, 0.0)
	sun.light_energy = 1.4
	_preview_root.add_child(sun)
	_preview_cam = Camera3D.new()
	_preview_cam.position = Vector3(0.0, 1.35, 3.0)
	_preview_cam.look_at_from_position(Vector3(0.0, 1.35, 3.0), Vector3(0.0, 0.95, 0.0), Vector3.UP)
	_preview_root.add_child(_preview_cam)

	_lbl_selected = Label.new()
	_lbl_selected.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_lbl_selected, 12, UITokens.IVORY)
	pvb.add_child(_lbl_selected)

	var rec_sheet := PanelContainer.new()
	rec_sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rec_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	right_vb.add_child(rec_sheet)
	var rvb := VBoxContainer.new()
	rvb.add_theme_constant_override("separation", 6)
	rec_sheet.add_child(rvb)
	var rhdr := Label.new()
	rhdr.text = "LOCAL NOTABLE RECRUITMENT"
	UITokens.style_display_label(rhdr, 13, UITokens.INK_DARK)
	rvb.add_child(rhdr)
	_lbl_status = Label.new()
	UITokens.style_serif_label(_lbl_status, 12, UITokens.INK_MUTED, true)
	rvb.add_child(_lbl_status)
	_recruit_box = VBoxContainer.new()
	_recruit_box.add_theme_constant_override("separation", 5)
	rvb.add_child(_recruit_box)

	refresh()

func refresh() -> void:
	for k_v: Variant in _culture_buttons.keys():
		var k: String = str(k_v)
		var b: Button = _culture_buttons[k] as Button
		if k == _culture_id:
			UITokens.apply_dilemma_button_style(b, true)
		else:
			UITokens.apply_dilemma_button_style(b, false)

	for c: Node in _tree_box.get_children():
		c.queue_free()
	var tree: Array[Dictionary] = TroopTreeDB.get_culture_tree(_culture_id)
	for td: Dictionary in tree:
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var hb := HBoxContainer.new()
		hb.add_theme_constant_override("separation", 8)
		card.add_child(hb)
		var vb := VBoxContainer.new()
		vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		hb.add_child(vb)
		var nm := Label.new()
		nm.text = "T%d · %s" % [int(td["tier"]), str(td["name"])]
		UITokens.style_display_label(nm, 12, UITokens.INK_DARK)
		vb.add_child(nm)
		var horse_tag: String = " · Warhorse Req." if bool(td["needs_warhorse"]) else ""
		var meta := Label.new()
		meta.text = "%s · %d SM/day · XP %d · Power %d%s" % [
			str(td["role"]).capitalize(), int(td["wage"]), int(td["xp_required"]), int(td["power"]), horse_tag
		]
		UITokens.style_serif_label(meta, 11, UITokens.INK_MUTED, true)
		vb.add_child(meta)
		var b_prev := Button.new()
		b_prev.text = "Inspect"
		b_prev.custom_minimum_size = Vector2(78, 30)
		UITokens.apply_dilemma_button_style(b_prev, false)
		var cap_td: Dictionary = td.duplicate(true)
		b_prev.pressed.connect(func() -> void: _show_troop_preview(cap_td))
		hb.add_child(b_prev)
		_tree_box.add_child(card)
	if not tree.is_empty():
		_show_troop_preview(tree[0])

	for rc: Node in _recruit_box.get_children():
		rc.queue_free()
	var prosp: float = 60.0
	if CampaignState.economy_sim != null and CampaignState.economy_sim.markets.has(_settlement_id):
		prosp = float((CampaignState.economy_sim.markets[_settlement_id] as Dictionary).get("prosperity", 60.0))
	var slots: Array[Dictionary] = TroopTreeDB.compute_notable_recruit_slots(_culture_id, _relation_score, prosp)
	_lbl_status.text = "Relation %+d · %d slots unlocked · Treasury: %s SM" % [_relation_score, slots.size(), UITokens.format_int(CampaignState.treasury_sm)]
	for sl: Dictionary in slots:
		var r_hb := HBoxContainer.new()
		r_hb.add_theme_constant_override("separation", 6)
		var rl := Label.new()
		rl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		rl.text = "T%d %s (×%d · %d SM)" % [int(sl["tier"]), str(sl["name"]), int(sl["available"]), int(sl["cost_sm"])]
		UITokens.style_ui_label(rl, 12, UITokens.INK_DARK)
		r_hb.add_child(rl)
		var b_rec := Button.new()
		b_rec.text = "Recruit"
		b_rec.custom_minimum_size = Vector2(78, 28)
		UITokens.apply_gold_cta_style(b_rec)
		var cap_sl: Dictionary = sl.duplicate(true)
		b_rec.pressed.connect(func() -> void:
			var cost: int = int(cap_sl["cost_sm"])
			if CampaignState.treasury_sm >= cost:
				CampaignState.treasury_sm -= cost
				CampaignState.black_banner_active += 1
				CampaignState.party_troops.append({"id": str(cap_sl["troop_id"]), "count": 1, "xp": 0, "ready_upgrade": 0})
				CampaignState.state_changed.emit()
				_lbl_status.text = "Recruited 1x %s (-%d SM)." % [str(cap_sl["name"]), cost]
		)
		r_hb.add_child(b_rec)
		_recruit_box.add_child(r_hb)

func _show_troop_preview(td: Dictionary) -> void:
	var ups: Array = td.get("upgrades", []) as Array
	var up_names: PackedStringArray = PackedStringArray()
	for u_v: Variant in ups:
		up_names.append(str(TroopTreeDB.get_troop(str(u_v)).get("name", str(u_v))))
	_lbl_selected.text = "%s (T%d %s)\nPromotes to: %s" % [
		str(td["name"]), int(td["tier"]), str(td["role"]).capitalize(),
		", ".join(up_names) if not up_names.is_empty() else "Apex Tier"
	]
	if _preview_root == null or DisplayServer.get_name() == "headless":
		return
	var old_m: Node = _preview_root.get_node_or_null("PreviewActor")
	if old_m != null:
		old_m.queue_free()
	var glb_path: String = "res://assets/models/characters/char_black_banner_infantry.glb"
	if str(td["role"]) == "ranged":
		glb_path = "res://assets/models/characters/char_blackthorne_crossbow.glb"
	elif int(td["tier"]) >= 5:
		glb_path = "res://assets/models/characters/char_strong_knight_guard.glb"
	var inst: Node3D = WeaponSocketRig.load_glb_instance(glb_path)
	if inst != null:
		inst.name = "PreviewActor"
		_preview_root.add_child(inst)

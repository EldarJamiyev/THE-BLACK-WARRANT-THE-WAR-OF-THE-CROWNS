class_name Smithy3DScreen
extends VBoxContainer
## Smithy3DScreen — Interactive 3D Turntable Weapon Smithy assembling Blade/Crossguard/Grip/Pommel,
## length slider, smelting looted gear, forging custom blades, and equipping onto Eldar's WeaponMount.

var _opt_blade: OptionButton = null
var _opt_guard: OptionButton = null
var _opt_grip: OptionButton = null
var _opt_pommel: OptionButton = null
var _len_slider: HSlider = null
var _name_input: LineEdit = null
var _lbl_stats: Label = null
var _lbl_materials: Label = null
var _forged_box: VBoxContainer = null
var _turntable: Node3D = null

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 10)

	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 14)
	add_child(split)

	# LEFT: 3D Turntable SubViewport + Live Stat Preview
	var left_card := PanelContainer.new()
	left_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_card.size_flags_stretch_ratio = 1.15
	left_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	split.add_child(left_card)
	var lvb := VBoxContainer.new()
	lvb.add_theme_constant_override("separation", 8)
	left_card.add_child(lvb)

	var hdr := Label.new()
	hdr.text = "BLACKTHORNE FORGE · 3D TURNTABLE"
	UITokens.style_display_label(hdr, 14, UITokens.BRASS_BRIGHT)
	lvb.add_child(hdr)

	var sv_cont := SubViewportContainer.new()
	sv_cont.stretch = true
	sv_cont.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sv_cont.custom_minimum_size = Vector2(280, 190)
	lvb.add_child(sv_cont)
	var sv := SubViewport.new()
	sv.size = Vector2i(420, 260)
	sv.own_world_3d = true
	sv.render_target_update_mode = SubViewport.UPDATE_WHEN_VISIBLE
	sv_cont.add_child(sv)
	var root_3d := Node3D.new()
	sv.add_child(root_3d)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-28.0, 32.0, 0.0)
	sun.light_energy = 1.65
	root_3d.add_child(sun)
	var cam := Camera3D.new()
	cam.look_at_from_position(Vector3(0.0, 0.25, 1.85), Vector3(0.0, 0.05, 0.0), Vector3.UP)
	root_3d.add_child(cam)
	_turntable = Node3D.new()
	root_3d.add_child(_turntable)

	_lbl_stats = Label.new()
	_lbl_stats.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(_lbl_stats, 12, UITokens.IVORY)
	lvb.add_child(_lbl_stats)

	_lbl_materials = Label.new()
	_lbl_materials.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_lbl_materials, 12, Color("#E8D9B8"))
	lvb.add_child(_lbl_materials)

	# RIGHT: Modular Part Selectors + Actions + Forged Inventory
	var right_sheet := PanelContainer.new()
	right_sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_sheet.size_flags_stretch_ratio = 1.15
	right_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	split.add_child(right_sheet)
	var rvb := VBoxContainer.new()
	rvb.add_theme_constant_override("separation", 7)
	right_sheet.add_child(rvb)

	_name_input = LineEdit.new()
	_name_input.placeholder_text = "Name custom forged blade..."
	_name_input.text = "Garamov Winterfang"
	rvb.add_child(_name_input)

	_opt_blade = _add_part_picker(rvb, "Blade", SmithingSystem.BLADES)
	_opt_guard = _add_part_picker(rvb, "Crossguard", SmithingSystem.GUARDS)
	_opt_grip = _add_part_picker(rvb, "Grip", SmithingSystem.GRIPS)
	_opt_pommel = _add_part_picker(rvb, "Pommel", SmithingSystem.POMMELS)

	var len_hb := HBoxContainer.new()
	len_hb.add_theme_constant_override("separation", 8)
	var len_l := Label.new()
	len_l.text = "Blade Scale:"
	UITokens.style_ui_label(len_l, 12, UITokens.INK_DARK)
	len_hb.add_child(len_l)
	_len_slider = HSlider.new()
	_len_slider.min_value = 0.85
	_len_slider.max_value = 1.20
	_len_slider.step = 0.01
	_len_slider.value = 1.0
	_len_slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_len_slider.value_changed.connect(func(_v: float) -> void: _refresh_preview())
	len_hb.add_child(_len_slider)
	rvb.add_child(len_hb)

	var act_hb := HBoxContainer.new()
	act_hb.add_theme_constant_override("separation", 8)
	var b_forge := Button.new()
	b_forge.text = "Forge Blade"
	b_forge.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.apply_gold_cta_style(b_forge)
	b_forge.pressed.connect(_on_forge_pressed)
	act_hb.add_child(b_forge)

	var b_smelt := Button.new()
	b_smelt.text = "Smelt Arms (+Steel)"
	UITokens.apply_dilemma_button_style(b_smelt, true)
	b_smelt.pressed.connect(func() -> void:
		CampaignState.smithing_sys.smelt_looted_weapon(2)
		_refresh_preview()
	)
	act_hb.add_child(b_smelt)

	var b_char := Button.new()
	b_char.text = "Refine Charcoal"
	UITokens.apply_dilemma_button_style(b_char, false)
	b_char.pressed.connect(func() -> void:
		CampaignState.smithing_sys.refine_charcoal(2)
		_refresh_preview()
	)
	act_hb.add_child(b_char)
	rvb.add_child(act_hb)

	var inv_lbl := Label.new()
	inv_lbl.text = "FORGED ARMORY (EQUIP TO LIVE COMBAT)"
	UITokens.style_display_label(inv_lbl, 12, UITokens.INK_DARK)
	rvb.add_child(inv_lbl)
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rvb.add_child(sc)
	_forged_box = VBoxContainer.new()
	_forged_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_forged_box.add_theme_constant_override("separation", 4)
	sc.add_child(_forged_box)

	_refresh_preview()

func _add_part_picker(parent: VBoxContainer, label_txt: String, parts: Array[Dictionary]) -> OptionButton:
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 8)
	var l := Label.new()
	l.text = label_txt
	l.custom_minimum_size = Vector2(82, 0)
	UITokens.style_ui_label(l, 12, UITokens.INK_DARK)
	hb.add_child(l)
	var opt := OptionButton.new()
	opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for p: Dictionary in parts:
		opt.add_item("%s (T%d)" % [str(p["name"]), int(p["tier"])])
		opt.set_item_metadata(opt.item_count - 1, str(p["id"]))
	opt.item_selected.connect(func(_i: int) -> void: _refresh_preview())
	hb.add_child(opt)
	parent.add_child(hb)
	return opt

func _process(delta: float) -> void:
	if visible and _turntable != null and is_instance_valid(_turntable):
		_turntable.rotate_y(delta * 0.55)

func _on_forge_pressed() -> void:
	var smith: SmithingSystem = CampaignState.smithing_sys
	var bid: String = str(_opt_blade.get_item_metadata(_opt_blade.selected))
	var gid: String = str(_opt_guard.get_item_metadata(_opt_guard.selected))
	var rid: String = str(_opt_grip.get_item_metadata(_opt_grip.selected))
	var pid: String = str(_opt_pommel.get_item_metadata(_opt_pommel.selected))
	var fr: Dictionary = smith.forge_custom_weapon(_name_input.text, bid, gid, rid, pid, float(_len_slider.value))
	if bool(fr.get("ok", false)):
		var w: Dictionary = fr["weapon"] as Dictionary
		CampaignState.add_chronicle("Forged masterwork blade '%s' at Blackthorne Forge." % str(w["name"]))
		CampaignState.state_changed.emit()
	_refresh_preview()

func _refresh_preview() -> void:
	var smith: SmithingSystem = CampaignState.smithing_sys
	var bid: String = str(_opt_blade.get_item_metadata(_opt_blade.selected))
	var gid: String = str(_opt_guard.get_item_metadata(_opt_guard.selected))
	var rid: String = str(_opt_grip.get_item_metadata(_opt_grip.selected))
	var pid: String = str(_opt_pommel.get_item_metadata(_opt_pommel.selected))
	var sc: float = float(_len_slider.value)
	var st: Dictionary = SmithingSystem.compute_weapon_stats(bid, gid, rid, pid, sc, smith.smithing_skill)
	_lbl_stats.text = "Reach %.2fm · Mass %.2fkg · Speed %.2f · Cut %.0f · Thrust %.0f · Value %d SM" % [
		float(st["reach_m"]), float(st["mass_kg"]), float(st["swing_speed"]),
		float(st["cut_damage"]), float(st["thrust_damage"]), int(st["value_sm"])
	]
	_lbl_materials.text = "Skill %d · Stamina %.0f%% · Steel %d · Iron %d · Charcoal %d · Wood %d" % [
		smith.smithing_skill, smith.smithing_stamina,
		int(smith.materials.get("blackthorne_steel", 0)),
		int(smith.materials.get("wrought_iron", 0)),
		int(smith.materials.get("charcoal", 0)),
		int(smith.materials.get("hardwood", 0))
	]
	_rebuild_turntable_mesh(sc)
	for c: Node in _forged_box.get_children():
		c.queue_free()
	for w: Dictionary in smith.forged_weapons:
		var wid: String = str(w["id"])
		var ws: Dictionary = w["stats"] as Dictionary
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 6)
		var l := Label.new()
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var eq_tag: String = " [EQUIPPED]" if smith.equipped_forged_id == wid else ""
		l.text = "%s%s (%.2fm · %.0f cut)" % [str(w["name"]), eq_tag, float(ws["reach_m"]), float(ws["cut_damage"])]
		UITokens.style_ui_label(l, 12, UITokens.INK_DARK)
		row.add_child(l)
		var b_eq := Button.new()
		b_eq.text = "Equipped" if smith.equipped_forged_id == wid else "Equip"
		b_eq.disabled = (smith.equipped_forged_id == wid)
		b_eq.custom_minimum_size = Vector2(88, 28)
		UITokens.apply_gold_cta_style(b_eq)
		var cap_wid: String = wid
		b_eq.pressed.connect(func() -> void:
			CampaignState.equip_forged_weapon(cap_wid)
			_refresh_preview()
		)
		row.add_child(b_eq)
		_forged_box.add_child(row)

func _rebuild_turntable_mesh(length_scale: float) -> void:
	if _turntable == null or DisplayServer.get_name() == "headless":
		return
	for c: Node in _turntable.get_children():
		c.queue_free()
	var inst: Node3D = WeaponSocketRig.load_glb_instance("res://assets/models/weapons/wpn_garamov_longsword.glb")
	if inst != null:
		inst.scale = Vector3(1.0, length_scale, 1.0)
		_turntable.add_child(inst)

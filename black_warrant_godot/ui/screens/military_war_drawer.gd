class_name MilitaryWarDrawer
extends PanelContainer
## Military & War Preparation Drawer — Dual Force Ledger (Black Banner vs Domain Security), Levies, Knights, Men-at-Arms & Declare War.

const _UITokens := preload("res://ui/theme/ui_tokens.gd")

signal raise_armies_requested()
signal disband_armies_requested()
signal declare_war_requested(target_polity: String, cb_id: String)
signal recruit_maa_requested(regiment_type: String)
signal close_requested()

const MAA_TYPES: Array[Dictionary] = [
	{"id": "footmen", "name": "Armored Footmen", "cost_sm": 120, "size": 50, "maint": 6},
	{"id": "crossbowmen", "name": "Crossbowmen", "cost_sm": 140, "size": 40, "maint": 7},
	{"id": "heavy_lancers", "name": "Heavy Lancers", "cost_sm": 210, "size": 30, "maint": 11},
	{"id": "horse_archers", "name": "Steppe Archers", "cost_sm": 165, "size": 40, "maint": 8},
	{"id": "pikemen", "name": "Causeway Pikemen", "cost_sm": 135, "size": 50, "maint": 6},
	{"id": "siege_engines", "name": "Siege Engines", "cost_sm": 240, "size": 10, "maint": 14}
]

var _raised: bool = false
var _maa_counts: Dictionary = {"footmen": 1, "crossbowmen": 1, "heavy_lancers": 1, "pikemen": 1}
var _banner_lbl: Label
var _security_lbl: Label
var _status_lbl: Label
var _maa_grid: GridContainer
var _target_opt: OptionButton
var _cb_opt: OptionButton
var _maint_lbl: Label

func _init() -> void:
	name = "MilitaryWarDrawer"
	custom_minimum_size = Vector2(440, 520)
	_build_ui()

func _style(bg: Color, border: Color, bw: int = 1, pad: int = 8) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_content_margin_all(pad)
	sb.set_corner_radius_all(3)
	return sb

func _build_ui() -> void:
	add_theme_stylebox_override("panel", _style(_UITokens.IRON_OAK, _UITokens.BRASS_MUTED, 2, 10))
	var root: VBoxContainer = VBoxContainer.new()
	root.add_theme_constant_override("separation", 8)
	add_child(root)

	var hdr: HBoxContainer = HBoxContainer.new()
	var title: Label = Label.new()
	title.text = "MILITARY & WAR"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_override("font", _UITokens.font_display_tracked())
	title.add_theme_font_size_override("font_size", 18)
	title.add_theme_color_override("font_color", _UITokens.BRASS_BRIGHT)
	hdr.add_child(title)
	var close_btn: Button = Button.new()
	close_btn.text = "Close"
	close_btn.pressed.connect(func() -> void: close_requested.emit())
	hdr.add_child(close_btn)
	root.add_child(hdr)

	# Raise / Disband Controls
	var top_btns: HBoxContainer = HBoxContainer.new()
	top_btns.add_theme_constant_override("separation", 6)
	var btn_raise: Button = Button.new()
	btn_raise.text = "Raise All Armies"
	btn_raise.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_raise.add_theme_stylebox_override("normal", _style(_UITokens.WAX_CRIMSON, _UITokens.BRASS, 1, 6))
	btn_raise.add_theme_color_override("font_color", _UITokens.DILEMMA_INK)
	btn_raise.pressed.connect(func() -> void:
		_raised = true
		raise_armies_requested.emit()
		refresh()
	)
	var btn_disband: Button = Button.new()
	btn_disband.text = "Disband All"
	btn_disband.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_disband.add_theme_stylebox_override("normal", _style(_UITokens.NORTHERN_SLATE, _UITokens.BRASS_MUTED, 1, 6))
	btn_disband.add_theme_color_override("font_color", _UITokens.IVORY)
	btn_disband.pressed.connect(func() -> void:
		_raised = false
		disband_armies_requested.emit()
		refresh()
	)
	top_btns.add_child(btn_raise)
	top_btns.add_child(btn_disband)
	root.add_child(top_btns)

	# Separate Dual Force Ledger (Black Banner vs Domain Security)
	var ledger_row: HBoxContainer = HBoxContainer.new()
	ledger_row.add_theme_constant_override("separation", 8)
	var banner_card: PanelContainer = PanelContainer.new()
	banner_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	banner_card.add_theme_stylebox_override("panel", _style(_UITokens.BLACK_IRON, _UITokens.BRASS_MUTED, 1, 8))
	_banner_lbl = Label.new()
	_banner_lbl.add_theme_color_override("font_color", _UITokens.IVORY)
	_banner_lbl.add_theme_font_size_override("font_size", 12)
	banner_card.add_child(_banner_lbl)
	var sec_card: PanelContainer = PanelContainer.new()
	sec_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sec_card.add_theme_stylebox_override("panel", _style(_UITokens.BLACK_IRON, _UITokens.BRASS_MUTED, 1, 8))
	_security_lbl = Label.new()
	_security_lbl.add_theme_color_override("font_color", _UITokens.IVORY)
	_security_lbl.add_theme_font_size_override("font_size", 12)
	sec_card.add_child(_security_lbl)
	ledger_row.add_child(banner_card)
	ledger_row.add_child(sec_card)
	root.add_child(ledger_row)

	_status_lbl = Label.new()
	_status_lbl.add_theme_color_override("font_color", _UITokens.IVORY_MUTED)
	_status_lbl.add_theme_font_size_override("font_size", 11)
	root.add_child(_status_lbl)

	# Men-at-Arms Scrollable Regiment Grid
	var maa_hdr: Label = Label.new()
	maa_hdr.text = "MEN-AT-ARMS REGIMENTS"
	maa_hdr.add_theme_color_override("font_color", _UITokens.BRASS)
	maa_hdr.add_theme_font_size_override("font_size", 12)
	root.add_child(maa_hdr)

	var scroll: ScrollContainer = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_maa_grid = GridContainer.new()
	_maa_grid.columns = 2
	_maa_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_maa_grid.add_theme_constant_override("h_separation", 6)
	_maa_grid.add_theme_constant_override("v_separation", 6)
	scroll.add_child(_maa_grid)
	root.add_child(scroll)

	# War Goal / Casus Belli Footer
	var goal_row: HBoxContainer = HBoxContainer.new()
	goal_row.add_theme_constant_override("separation", 6)
	_target_opt = OptionButton.new()
	_target_opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for tname: String in ["Ashen Border March", "Greybridge Crossing", "Valedorn Claim", "Frontier Raiders"]:
		_target_opt.add_item(tname)
	_cb_opt = OptionButton.new()
	_cb_opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for cbname: String in ["Conquest", "Pressed Claim", "De Jure", "Subjugation"]:
		_cb_opt.add_item(cbname)
	goal_row.add_child(_target_opt)
	goal_row.add_child(_cb_opt)
	root.add_child(goal_row)

	_maint_lbl = Label.new()
	_maint_lbl.add_theme_color_override("font_color", _UITokens.IVORY_MUTED)
	_maint_lbl.add_theme_font_size_override("font_size", 11)
	root.add_child(_maint_lbl)

	var btn_war: Button = Button.new()
	btn_war.text = "Declare War (Opens Confirmation)"
	btn_war.custom_minimum_size = Vector2(0, 34)
	btn_war.add_theme_stylebox_override("normal", _style(_UITokens.WAX_CRIMSON, _UITokens.BRASS_BRIGHT, 1, 6))
	btn_war.add_theme_color_override("font_color", _UITokens.DILEMMA_INK)
	btn_war.pressed.connect(func() -> void:
		declare_war_requested.emit(_target_opt.get_item_text(_target_opt.selected), _cb_opt.get_item_text(_cb_opt.selected))
	)
	root.add_child(btn_war)
	refresh()

func refresh() -> void:
	var active_bb: int = 200
	var total_bb: int = 1000
	var grain: int = 1900
	if is_inside_tree() and has_node("/root/CampaignState"):
		var cs: Node = get_node("/root/CampaignState")
		if cs.get("black_banner_active") != null:
			active_bb = int(cs.get("black_banner_active"))
		if cs.get("winter_grain_t") != null:
			grain = int(cs.get("winter_grain_t"))
	_banner_lbl.text = "BLACK BANNER\n%d / %d active" % [active_bb, total_bb]
	_security_lbl.text = "DOMAIN SECURITY\n700 territorial"
	_status_lbl.text = "Status: %s  ·  Rally: Blackthorne Keep  ·  Grain: %d t" % ["RAISED" if _raised else "GARRISONED", grain]
	for c: Node in _maa_grid.get_children():
		_maa_grid.remove_child(c)
		c.queue_free()
	var total_maint: int = 0
	for spec: Dictionary in MAA_TYPES:
		var rid: String = str(spec["id"])
		var cnt: int = int(_maa_counts.get(rid, 0))
		total_maint += cnt * int(spec["maint"])
		var card: PanelContainer = PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.add_theme_stylebox_override("panel", _style(_UITokens.NORTHERN_SLATE, _UITokens.BRASS_MUTED, 1, 6))
		var v: VBoxContainer = VBoxContainer.new()
		var nl: Label = Label.new()
		nl.text = "%s\n%d men  ·  x%d" % [str(spec["name"]), cnt * int(spec["size"]), cnt]
		nl.add_theme_font_size_override("font_size", 11)
		nl.add_theme_color_override("font_color", _UITokens.IVORY)
		v.add_child(nl)
		var b: Button = Button.new()
		b.text = "+ Muster (-%d SM)" % int(spec["cost_sm"])
		b.add_theme_font_size_override("font_size", 10)
		b.pressed.connect(func() -> void:
			_maa_counts[rid] = int(_maa_counts.get(rid, 0)) + 1
			recruit_maa_requested.emit(rid)
			refresh()
		)
		v.add_child(b)
		card.add_child(v)
		_maa_grid.add_child(card)
	_maint_lbl.text = "Est. Monthly Maintenance: %d SM  ·  Winter Attrition Guard: Active" % total_maint

func is_raised() -> bool:
	return _raised

func get_regiment_count(rid: String) -> int:
	return int(_maa_counts.get(rid, 0))

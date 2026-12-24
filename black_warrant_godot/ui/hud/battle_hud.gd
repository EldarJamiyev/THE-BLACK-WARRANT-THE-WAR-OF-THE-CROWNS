class_name BattleHUD
extends Control
## BattleHUD — Distinct Command Identity for Real-Time 3D Tactical Battles (Top Force Bars,
## Compact Left Vanguard Card, Bottom Order Bar with Wax Crimson Active State, Right 3-Line Event Feed).

signal order_issued(order_id: String)
signal exit_requested()

var _lbl_title: Label
var _lbl_friendly: Label
var _lbl_enemy: Label
var _bar_friendly: ProgressBar
var _bar_enemy: ProgressBar
var _lbl_order_badge: Label
var _lbl_vanguard_info: Label
var _lbl_events: Label
var _order_buttons: Dictionary = {}
var _event_lines: Array[String] = []

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	_build_top_force_bar()
	_build_left_vanguard_card()
	_build_bottom_orders()
	_build_right_event_feed()
	set_active_order("shieldwall")
	Events.unit_killed.connect(_on_unit_killed)

func _build_top_force_bar() -> void:
	var panel := PanelContainer.new()
	panel.anchor_left = 0.5
	panel.anchor_right = 0.5
	panel.offset_left = -380
	panel.offset_right = 380
	panel.offset_top = 14
	panel.offset_bottom = 82
	panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	panel.add_child(vb)

	_lbl_title = Label.new()
	_lbl_title.text = "GREYBRIDGE CROSSING — HOLD THE STONE ARCH"
	_lbl_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_display_label(_lbl_title, 15, UITokens.BRASS_BRIGHT)
	vb.add_child(_lbl_title)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	vb.add_child(row)

	_lbl_friendly = Label.new()
	UITokens.style_mono_label(_lbl_friendly, 12, UITokens.IVORY)
	row.add_child(_lbl_friendly)

	_bar_friendly = _make_force_bar(UITokens.BRASS)
	row.add_child(_bar_friendly)

	_bar_enemy = _make_force_bar(UITokens.WAX_CRIMSON_HOV)
	row.add_child(_bar_enemy)

	_lbl_enemy = Label.new()
	UITokens.style_mono_label(_lbl_enemy, 12, Color(0.92, 0.62, 0.58))
	row.add_child(_lbl_enemy)

func _make_force_bar(fill_col: Color) -> ProgressBar:
	var pb := ProgressBar.new()
	pb.show_percentage = false
	pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pb.custom_minimum_size = Vector2(120, 12)
	pb.max_value = 100.0
	pb.value = 100.0
	var bg := StyleBoxFlat.new()
	bg.bg_color = UITokens.BLACK_IRON
	bg.border_color = UITokens.BRASS_MUTED
	bg.set_border_width_all(1)
	var fg := StyleBoxFlat.new()
	fg.bg_color = fill_col
	pb.add_theme_stylebox_override("background", bg)
	pb.add_theme_stylebox_override("fill", fg)
	return pb

func _build_left_vanguard_card() -> void:
	var panel := PanelContainer.new()
	panel.offset_left = 18
	panel.offset_top = 98
	panel.offset_right = 248
	panel.offset_bottom = 198
	panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 4)
	panel.add_child(vb)

	var hdr := Label.new()
	hdr.text = "THE BLACK BANNER"
	UITokens.style_display_label(hdr, 13, UITokens.BRASS_BRIGHT)
	vb.add_child(hdr)

	_lbl_vanguard_info = Label.new()
	_lbl_vanguard_info.text = "Eldar Garamov · Vanguard & Arbalests"
	UITokens.style_ui_label(_lbl_vanguard_info, 12, UITokens.IVORY_MUTED)
	vb.add_child(_lbl_vanguard_info)

	_lbl_order_badge = Label.new()
	UITokens.style_mono_label(_lbl_order_badge, 12, UITokens.BRASS_BRIGHT)
	vb.add_child(_lbl_order_badge)

func _build_right_event_feed() -> void:
	var panel := PanelContainer.new()
	panel.anchor_left = 1.0
	panel.anchor_right = 1.0
	panel.offset_left = -286
	panel.offset_right = -18
	panel.offset_top = 98
	panel.offset_bottom = 192
	panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 4)
	panel.add_child(vb)

	var hdr := Label.new()
	hdr.text = "FIELD DISPATCH"
	UITokens.style_display_label(hdr, 12, UITokens.BRASS)
	vb.add_child(hdr)

	_lbl_events = Label.new()
	_lbl_events.text = "Shieldwall formed on southern arch."
	_lbl_events.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_events, 12, UITokens.IVORY_MUTED, true)
	vb.add_child(_lbl_events)

func _build_bottom_orders() -> void:
	var bar := PanelContainer.new()
	bar.anchor_left = 0.5
	bar.anchor_top = 1.0
	bar.anchor_right = 0.5
	bar.anchor_bottom = 1.0
	bar.offset_left = -580
	bar.offset_right = 580
	bar.offset_top = -70
	bar.offset_bottom = -16
	bar.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(bar)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 6)
	bar.add_child(hb)

	for ord: Array in [["F1 Hold", "hold"], ["F2 Shieldwall", "shieldwall"], ["F3 Charge", "charge"], ["F4 Volley", "volley"]]:
		var b := Button.new()
		b.text = str(ord[0])
		b.custom_minimum_size = Vector2(102, 36)
		var oid: String = str(ord[1])
		b.pressed.connect(func() -> void:
			set_active_order(oid)
			order_issued.emit(oid)
		)
		hb.add_child(b)
		_order_buttons[oid] = b

	for spec: Array in [["[R] Rally", "rally"], ["[T] Brace", "brace"], ["[G] Fire", "fire_volley"], ["[V] Lead", "hero_mode"]]:
		var ab := Button.new()
		ab.text = str(spec[0])
		ab.custom_minimum_size = Vector2(94, 36)
		ab.add_theme_stylebox_override("normal", UITokens.make_brass_primary_style())
		ab.add_theme_font_override("font", UITokens.font_display())
		ab.add_theme_font_size_override("font_size", 12)
		var aid: String = str(spec[1])
		ab.pressed.connect(func() -> void: order_issued.emit(aid))
		hb.add_child(ab)

	var b_slow := Button.new()
	b_slow.text = "Slow-Mo"
	b_slow.custom_minimum_size = Vector2(88, 36)
	b_slow.pressed.connect(func() -> void: order_issued.emit("slow_mo"))
	hb.add_child(b_slow)

	var b_ret := Button.new()
	b_ret.text = "Return"
	b_ret.custom_minimum_size = Vector2(84, 36)
	b_ret.pressed.connect(func() -> void: exit_requested.emit())
	hb.add_child(b_ret)

func set_active_order(oid: String) -> void:
	if _lbl_order_badge != null:
		_lbl_order_badge.text = "ACTIVE ORDER: %s" % oid.to_upper()
	for k: String in _order_buttons.keys():
		var b: Button = _order_buttons[k] as Button
		if k == oid:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))

func update_forces(f_alive: int, f_hp: float, f_max: float, e_alive: int, e_hp: float, e_max: float, enemy_name: String) -> void:
	if _lbl_friendly == null:
		return
	_lbl_friendly.text = "BANNER %d" % f_alive
	_lbl_enemy.text = "%s %d" % [enemy_name.substr(0, 14).to_upper(), e_alive]
	_bar_friendly.value = clampf((f_hp / maxf(1.0, f_max)) * 100.0, 0.0, 100.0)
	_bar_enemy.value = clampf((e_hp / maxf(1.0, e_max)) * 100.0, 0.0, 100.0)

func _on_unit_killed(uname: String, friendly: bool, _pos: Vector3) -> void:
	if not visible:
		return
	var msg: String = ("%s fell." % uname) if friendly else ("%s routed." % uname)
	_event_lines.push_front(msg)
	if _event_lines.size() > 3:
		_event_lines.resize(3)
	if _lbl_events != null:
		_lbl_events.text = "\n".join(_event_lines)

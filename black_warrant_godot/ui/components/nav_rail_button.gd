class_name NavRailButton
extends Button
## NavRailButton — Sleek 76px Vertical Sovereign Rail Button (Antique-Brass SVG Icon + 1-Word Label + Wax Crimson Active State).

var _icon_rect: TextureRect
var _lbl: Label
var _active_bar: ColorRect
var _is_active: bool = false

func _ready() -> void:
	custom_minimum_size = Vector2(74, 62)
	text = ""
	focus_mode = Control.FOCUS_NONE
	mouse_exited.connect(_clear_stuck_tooltip)
	pressed.connect(_clear_stuck_tooltip)
	visibility_changed.connect(_clear_stuck_tooltip)

	var vb := VBoxContainer.new()
	vb.set_anchors_preset(Control.PRESET_FULL_RECT)
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 3)
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(vb)

	_icon_rect = TextureRect.new()
	_icon_rect.custom_minimum_size = Vector2(24, 24)
	_icon_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_icon_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_icon_rect.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_icon_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_child(_icon_rect)

	_lbl = Label.new()
	_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	UITokens.style_ui_label(_lbl, 11, UITokens.IVORY)
	vb.add_child(_lbl)

	_active_bar = ColorRect.new()
	_active_bar.color = UITokens.BRASS_BRIGHT
	_active_bar.anchor_bottom = 1.0
	_active_bar.offset_right = 3
	_active_bar.visible = false
	_active_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_active_bar)

	_apply_visual()

var _stored_tip: String = ""

func configure(icon_name: String, label_text: String, tip: String = "") -> void:
	if _icon_rect != null:
		_icon_rect.texture = UITokens.icon(icon_name)
	if _lbl != null:
		_lbl.text = label_text
	_stored_tip = tip
	# Only expose tooltip while mouse is actively inside button so Windows fullscreen tooltips NEVER freeze mid-screen
	tooltip_text = ""
	if not mouse_entered.is_connected(_on_hover_enter):
		mouse_entered.connect(_on_hover_enter)

func _on_hover_enter() -> void:
	tooltip_text = _stored_tip

func _clear_stuck_tooltip() -> void:
	tooltip_text = ""
	release_focus()

func set_active(active_state: bool) -> void:
	_is_active = active_state
	_apply_visual()

func _apply_visual() -> void:
	if _active_bar != null:
		_active_bar.visible = _is_active
	if _is_active:
		add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
		if _lbl != null:
			_lbl.add_theme_color_override("font_color", Color("#FFF8EB"))
	else:
		add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, Color(0.56, 0.45, 0.28, 0.72), 1))
		add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.20, 0.16, 0.125, 0.98), UITokens.BRASS_BRIGHT, 1))
		if _lbl != null:
			_lbl.add_theme_color_override("font_color", Color("#EDE2CD"))

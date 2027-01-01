class_name SystemStateViews
extends Control
## SystemStateViews — Renders loading (animated compass ring), empty (explanation
## + Reset Filters & Return to Map), and error (diagnostic code + Retry & Safe View).

signal reset_filters_requested()
signal retry_requested()
signal return_safe_requested()

var _mode: String = ""
var _scrim: ColorRect
var _card: PanelContainer
var _ring: Control
var _title_lbl: Label
var _detail_lbl: Label
var _code_lbl: Label
var _btn_reset: Button
var _btn_retry: Button
var _btn_safe: Button

class _CompassRing extends Control:
	var angle: float = 0.0

	func _init() -> void:
		custom_minimum_size = Vector2(48, 48)

	func _draw() -> void:
		var c: Vector2 = size * 0.5
		var r: float = 18.0
		draw_arc(c, r, 0.0, TAU, 32, UITokens.BRASS_MUTED, 2.0, true)
		draw_arc(c, r, angle, angle + PI * 0.75, 24, UITokens.BRASS_BRIGHT, 3.5, true)

func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	_build_ui()

func _make_style(bg: Color, border: Color) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(8)
	sb.set_content_margin_all(20)
	return sb

func _build_ui() -> void:
	_scrim = ColorRect.new()
	_scrim.color = Color(0.04, 0.035, 0.03, 0.72)
	_scrim.set_anchors_preset(Control.PRESET_FULL_RECT)
	_scrim.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_scrim)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	_scrim.add_child(center)

	_card = PanelContainer.new()
	_card.custom_minimum_size = Vector2(420, 0)
	_card.add_theme_stylebox_override("panel", _make_style(UITokens.IRON_OAK, UITokens.BRASS_MUTED))
	center.add_child(_card)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	_card.add_child(v)

	var ring_wrap := CenterContainer.new()
	v.add_child(ring_wrap)
	_ring = _CompassRing.new()
	ring_wrap.add_child(_ring)

	_title_lbl = Label.new()
	_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title_lbl.add_theme_font_size_override("font_size", 18)
	_title_lbl.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	v.add_child(_title_lbl)

	_code_lbl = Label.new()
	_code_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_code_lbl.add_theme_font_size_override("font_size", 12)
	_code_lbl.add_theme_color_override("font_color", UITokens.ALERT_CORAL)
	v.add_child(_code_lbl)

	_detail_lbl = Label.new()
	_detail_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_detail_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_detail_lbl.add_theme_font_size_override("font_size", 13)
	_detail_lbl.add_theme_color_override("font_color", UITokens.IVORY)
	v.add_child(_detail_lbl)

	var btns := HBoxContainer.new()
	btns.alignment = BoxContainer.ALIGNMENT_CENTER
	btns.add_theme_constant_override("separation", 10)
	v.add_child(btns)

	_btn_reset = Button.new()
	_btn_reset.text = "Reset Filters"
	_btn_reset.pressed.connect(func() -> void: reset_filters_requested.emit())
	btns.add_child(_btn_reset)

	_btn_retry = Button.new()
	_btn_retry.text = "Retry Action"
	_btn_retry.pressed.connect(func() -> void: retry_requested.emit())
	btns.add_child(_btn_retry)

	_btn_safe = Button.new()
	_btn_safe.text = "Return to Map"
	_btn_safe.pressed.connect(func() -> void: return_safe_requested.emit())
	btns.add_child(_btn_safe)

func _process(delta: float) -> void:
	if _mode == "loading" and visible:
		var r: _CompassRing = _ring as _CompassRing
		r.angle = fmod(r.angle + delta * 3.2, TAU)
		r.queue_redraw()

func show_loading(msg: String) -> void:
	_mode = "loading"
	visible = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	_ring.visible = true
	_code_lbl.visible = false
	_title_lbl.text = "Consulting the Chronicle..."
	_detail_lbl.text = msg
	_btn_reset.visible = false
	_btn_retry.visible = false
	_btn_safe.visible = false

func show_empty(title: String, detail: String) -> void:
	_mode = "empty"
	visible = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	_ring.visible = false
	_code_lbl.visible = false
	_title_lbl.text = title
	_detail_lbl.text = detail
	_btn_reset.visible = true
	_btn_retry.visible = false
	_btn_safe.text = "Return to Map"
	_btn_safe.visible = true

func show_error(code: String, detail: String) -> void:
	_mode = "error"
	visible = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	_ring.visible = false
	_code_lbl.visible = true
	_code_lbl.text = "CODE: %s" % code
	_title_lbl.text = "Action Could Not Complete"
	_detail_lbl.text = detail
	_btn_reset.visible = false
	_btn_retry.visible = true
	_btn_safe.text = "Return to Safe View"
	_btn_safe.visible = true

func hide_all() -> void:
	_mode = ""
	visible = false
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func get_active_mode() -> String:
	return _mode

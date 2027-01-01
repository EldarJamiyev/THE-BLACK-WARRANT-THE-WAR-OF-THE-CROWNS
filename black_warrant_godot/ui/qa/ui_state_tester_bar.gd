class_name UIStateTesterBar
extends PanelContainer
## UIStateTesterBar — Toggleable [F9] QA bar with 11 live UI state buttons and active-state badge.

const _UITokens := preload("res://ui/theme/ui_tokens.gd")
const STATES: Array[String] = [
	"realm",
	"character",
	"council",
	"scheme",
	"dynasty",
	"event",
	"war",
	"confirm",
	"loading",
	"empty",
	"error"
]

signal state_requested(state_id: String)

var _active_state: String = "realm"
var _badge_label: Label
var _state_buttons: Dictionary = {}

func _init() -> void:
	visible = false
	_build_ui()

func _build_ui() -> void:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = _UITokens.TELEMETRY_BG
	sb.border_color = _UITokens.BRASS
	sb.set_border_width_all(1)
	sb.set_content_margin_all(6)
	sb.set_corner_radius_all(3)
	add_theme_stylebox_override("panel", sb)

	var row: HBoxContainer = HBoxContainer.new()
	row.add_theme_constant_override("separation", 4)
	add_child(row)

	var tag: Label = Label.new()
	tag.text = "[F9] UI:"
	tag.add_theme_color_override("font_color", _UITokens.BRASS_BRIGHT)
	row.add_child(tag)

	_badge_label = Label.new()
	_badge_label.text = _active_state.to_upper()
	_badge_label.add_theme_color_override("font_color", _UITokens.STATUS_READY)
	_badge_label.custom_minimum_size = Vector2(82, 0)
	row.add_child(_badge_label)

	for sid: String in STATES:
		var btn: Button = Button.new()
		btn.text = sid.capitalize()
		btn.add_theme_color_override("font_color", _UITokens.IVORY)
		var cap_sid: String = sid
		btn.pressed.connect(func() -> void:
			set_active_state(cap_sid)
			state_requested.emit(cap_sid)
		)
		row.add_child(btn)
		_state_buttons[sid] = btn

	_refresh_highlight()

func set_active_state(state_id: String) -> void:
	if not STATES.has(state_id):
		return
	_active_state = state_id
	_badge_label.text = state_id.to_upper()
	_refresh_highlight()

func toggle_bar() -> bool:
	visible = not visible
	return visible

func get_state_button_count() -> int:
	return _state_buttons.size()

func _refresh_highlight() -> void:
	for sid_v: Variant in _state_buttons.keys():
		var sid: String = str(sid_v)
		var btn: Button = _state_buttons[sid] as Button
		var sb: StyleBoxFlat = StyleBoxFlat.new()
		if sid == _active_state:
			sb.bg_color = _UITokens.WAX_CRIMSON
			sb.border_color = _UITokens.BRASS_BRIGHT
		else:
			sb.bg_color = _UITokens.BLACK_IRON
			sb.border_color = _UITokens.BRASS_MUTED
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(2)
		sb.content_margin_left = 6
		sb.content_margin_right = 6
		sb.content_margin_top = 3
		sb.content_margin_bottom = 3
		btn.add_theme_stylebox_override("normal", sb)

class_name SovereignToggle
extends Button
## SovereignToggle — Custom Wax-Crimson & Hammered-Brass Pill Toggle Switch matching settings.jpeg.

signal state_toggled(is_on: bool)

var _knob: TextureRect
var _pending_state: bool = false

func _ready() -> void:
	toggle_mode = true
	text = ""
	custom_minimum_size = Vector2(54, 28)
	size_flags_vertical = Control.SIZE_SHRINK_CENTER

	_knob = TextureRect.new()
	_knob.texture = UITokens.icon("slider_knob")
	_knob.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_knob.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_knob.custom_minimum_size = Vector2(22, 22)
	_knob.size = Vector2(22, 22)
	_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_knob)

	toggled.connect(_on_toggled)
	set_pressed_no_signal(_pending_state)
	_refresh_visual()

func set_state(on: bool) -> void:
	_pending_state = on
	if is_inside_tree():
		set_pressed_no_signal(on)
		_refresh_visual()

func _on_toggled(on: bool) -> void:
	_refresh_visual()
	state_toggled.emit(on)

func _refresh_visual() -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = UITokens.WAX_CRIMSON if button_pressed else Color(0.11, 0.13, 0.16, 1.0)
	sb.border_color = UITokens.BRASS_BRIGHT if button_pressed else UITokens.BRASS_MUTED
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(14)
	add_theme_stylebox_override("normal", sb)
	add_theme_stylebox_override("hover", sb)
	add_theme_stylebox_override("pressed", sb)
	if _knob != null:
		_knob.position = Vector2(29.0 if button_pressed else 3.0, 3.0)

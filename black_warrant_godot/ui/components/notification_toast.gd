class_name NotificationToast
extends PanelContainer
## NotificationToast — Restrained Oak-Brass-Crimson Chronicle Notification Banner (Auto-Fades Cleanly).

var _lbl: Label
var _timer: float = 0.0

func _ready() -> void:
	visible = false
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_TOP_WIDE)
	offset_left = 420
	offset_right = -420
	offset_top = 80
	offset_bottom = 122
	add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 10)
	add_child(hb)

	var ic := TextureRect.new()
	ic.texture = UITokens.icon("chronicle")
	ic.custom_minimum_size = Vector2(20, 20)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hb.add_child(ic)

	_lbl = Label.new()
	UITokens.style_serif_label(_lbl, 14, UITokens.IVORY, true)
	hb.add_child(_lbl)

func show_message(msg: String, duration: float = 3.6) -> void:
	if _lbl == null:
		return
	_lbl.text = msg
	_timer = duration
	modulate.a = 1.0
	visible = true

func _process(delta: float) -> void:
	if not visible:
		return
	_timer -= delta
	if _timer <= 0.0:
		visible = false
	elif _timer < 0.6:
		modulate.a = clampf(_timer / 0.6, 0.0, 1.0)

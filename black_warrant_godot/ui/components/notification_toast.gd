class_name NotificationToast
extends PanelContainer
## NotificationToast — Restrained Oak-Brass-Crimson Chronicle Notification Banner (Auto-Fades Cleanly).

var _lbl: Label
var _fade_tween: Tween = null
var _elapsed: float = 0.0
var _duration: float = 3.5

func _ready() -> void:
	visible = false
	z_index = 95
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_TOP_WIDE)
	anchor_left = 0.5
	anchor_right = 0.5
	anchor_top = 0.0
	anchor_bottom = 0.0
	offset_left = -330
	offset_right = 330
	offset_top = 122
	offset_bottom = 160
	add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hb.add_theme_constant_override("separation", 10)
	add_child(hb)

	var ic := TextureRect.new()
	ic.texture = UITokens.icon("chronicle")
	ic.custom_minimum_size = Vector2(18, 18)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hb.add_child(ic)

	_lbl = Label.new()
	_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_lbl.custom_minimum_size = Vector2(260, 0)
	_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl.clip_text = true
	_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	UITokens.style_serif_label(_lbl, 14, UITokens.IVORY, true)
	hb.add_child(_lbl)

func show_message(msg: String, duration: float = 3.5) -> void:
	if _lbl == null:
		return
	var clean_msg: String = msg.strip_edges()
	if clean_msg.length() < 2:
		return
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
	_lbl.text = clean_msg
	_duration = clampf(duration, 1.5, 3.5)
	_elapsed = 0.0
	modulate.a = 1.0
	visible = true
	_fade_tween = create_tween()
	_fade_tween.tween_interval(maxf(0.4, _duration - 0.55))
	_fade_tween.tween_property(self, "modulate:a", 0.0, 0.55).set_trans(Tween.TRANS_SINE)
	_fade_tween.tween_callback(func() -> void: visible = false)

func get_displayed_text() -> String:
	return _lbl.text if _lbl != null else ""

func dismiss_immediately() -> void:
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
	visible = false
	modulate.a = 0.0
	_elapsed = 0.0

func _process(delta: float) -> void:
	if not visible:
		return
	# Hard failsafe so a toast can NEVER stay stuck on screen > 3.6s even across scene transitions
	_elapsed += delta
	if _elapsed >= _duration + 0.10:
		dismiss_immediately()

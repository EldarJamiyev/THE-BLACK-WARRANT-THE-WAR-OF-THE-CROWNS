class_name ResourceChip
extends PanelContainer
## ResourceChip — Crafted Dark-Oak & Brass Sovereign Metric Chip (SVG Icon + Uppercase Label + JetBrains Mono Value).

var _icon_rect: TextureRect
var _lbl_caption: Label
var _lbl_value: Label

func _ready() -> void:
	add_theme_stylebox_override("panel", UITokens.make_chip_style())
	custom_minimum_size = Vector2(142, 46)
	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 9)
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	add_child(hb)

	_icon_rect = TextureRect.new()
	_icon_rect.custom_minimum_size = Vector2(24, 24)
	_icon_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_icon_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hb.add_child(_icon_rect)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 0)
	vb.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	hb.add_child(vb)

	_lbl_caption = Label.new()
	UITokens.style_ui_label(_lbl_caption, 11, UITokens.IVORY_MUTED)
	vb.add_child(_lbl_caption)

	_lbl_value = Label.new()
	UITokens.style_mono_label(_lbl_value, 15, UITokens.IVORY)
	vb.add_child(_lbl_value)

func configure(icon_name: String, caption: String, value_text: String) -> void:
	if _icon_rect == null:
		return
	_icon_rect.texture = UITokens.icon(icon_name)
	_lbl_caption.text = caption
	_lbl_value.text = value_text

func set_value(value_text: String, accent_col: Color = UITokens.IVORY) -> void:
	if _lbl_value != null:
		_lbl_value.text = value_text
		_lbl_value.add_theme_color_override("font_color", accent_col)

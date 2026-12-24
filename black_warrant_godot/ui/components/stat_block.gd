class_name StatBlock
extends PanelContainer
## StatBlock — Compact Vellum or Dark-Oak Metric Tile (SVG Icon + Label + JetBrains Mono Value).

var _icon_rect: TextureRect
var _lbl_title: Label
var _lbl_val: Label

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 3)
	add_child(vb)

	_icon_rect = TextureRect.new()
	_icon_rect.custom_minimum_size = Vector2(22, 22)
	_icon_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_icon_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_icon_rect.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	vb.add_child(_icon_rect)

	_lbl_title = Label.new()
	_lbl_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(_lbl_title)

	_lbl_val = Label.new()
	_lbl_val.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(_lbl_val)

func configure(icon_name: String, title_text: String, val_text: String, on_vellum: bool = true) -> void:
	if _lbl_title == null:
		return
	add_theme_stylebox_override("panel", UITokens.make_vellum_well_style() if on_vellum else UITokens.make_chip_style())
	_icon_rect.texture = UITokens.icon(icon_name)
	_icon_rect.modulate = UITokens.INK_DARK if on_vellum else UITokens.BRASS_BRIGHT
	_lbl_title.text = title_text
	_lbl_val.text = val_text
	UITokens.style_ui_label(_lbl_title, 11, UITokens.INK_MUTED if on_vellum else UITokens.IVORY_MUTED)
	UITokens.style_mono_label(_lbl_val, 15, UITokens.INK_DARK if on_vellum else UITokens.IVORY)

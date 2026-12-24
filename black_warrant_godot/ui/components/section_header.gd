class_name SectionHeader
extends VBoxContainer
## SectionHeader — Cinzel Display Title + Optional Subtitle + Antique-Brass Hairline Divider.

var _lbl_title: Label
var _lbl_sub: Label

func _ready() -> void:
	add_theme_constant_override("separation", 3)
	_lbl_title = Label.new()
	UITokens.style_display_label(_lbl_title, 22, UITokens.BRASS_BRIGHT)
	add_child(_lbl_title)

	_lbl_sub = Label.new()
	UITokens.style_ui_label(_lbl_sub, 12, UITokens.IVORY_MUTED)
	add_child(_lbl_sub)

	var line := ColorRect.new()
	line.color = UITokens.BRASS_MUTED
	line.custom_minimum_size = Vector2(0, 1)
	add_child(line)

func configure(title_text: String, sub_text: String = "", on_vellum: bool = false) -> void:
	if _lbl_title == null:
		return
	_lbl_title.text = title_text
	_lbl_sub.text = sub_text
	_lbl_sub.visible = not sub_text.is_empty()
	if on_vellum:
		_lbl_title.add_theme_color_override("font_color", UITokens.INK_DARK)
		_lbl_sub.add_theme_color_override("font_color", UITokens.INK_MUTED)
	else:
		_lbl_title.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
		_lbl_sub.add_theme_color_override("font_color", UITokens.IVORY_MUTED)

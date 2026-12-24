class_name KeepHUD
extends Control
## KeepHUD — Minimalist Heraldic Banner & Interaction Prompt for Walkable 3D Blackthorne Keep Great Hall.

signal return_to_atlas_requested()

var _interact_panel: PanelContainer
var _lbl_interact: Label

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false

	var top := PanelContainer.new()
	top.anchor_left = 0.5
	top.anchor_right = 0.5
	top.offset_left = -360
	top.offset_right = 360
	top.offset_top = 14
	top.offset_bottom = 66
	top.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(top)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 14)
	top.add_child(hb)

	var ic := TextureRect.new()
	ic.texture = UITokens.icon("keep")
	ic.custom_minimum_size = Vector2(24, 24)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hb.add_child(ic)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 0)
	hb.add_child(vb)

	var t1 := Label.new()
	t1.text = "BLACKTHORNE KEEP · GREAT HALL"
	UITokens.style_display_label(t1, 14, UITokens.BRASS_BRIGHT)
	vb.add_child(t1)

	var t2 := Label.new()
	t2.text = "WASD Move · Right-Drag Orbit · [E] Parley / Armory · [F] Inspect Weapon"
	UITokens.style_ui_label(t2, 11, UITokens.IVORY_MUTED)
	vb.add_child(t2)

	var b_ret := Button.new()
	b_ret.text = "War Table [K]"
	b_ret.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_ret.pressed.connect(func() -> void: return_to_atlas_requested.emit())
	hb.add_child(b_ret)

	_interact_panel = PanelContainer.new()
	_interact_panel.anchor_left = 0.5
	_interact_panel.anchor_right = 0.5
	_interact_panel.anchor_top = 0.82
	_interact_panel.anchor_bottom = 0.82
	_interact_panel.offset_left = -190
	_interact_panel.offset_right = 190
	_interact_panel.offset_top = -22
	_interact_panel.offset_bottom = 22
	_interact_panel.visible = false
	_interact_panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(_interact_panel)

	_lbl_interact = Label.new()
	_lbl_interact.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_ui_label(_lbl_interact, 14, UITokens.BRASS_BRIGHT)
	_interact_panel.add_child(_lbl_interact)

func set_interact_prompt(prompt_text: String, vis: bool) -> void:
	if _interact_panel != null:
		_lbl_interact.text = prompt_text
		_interact_panel.visible = vis and visible

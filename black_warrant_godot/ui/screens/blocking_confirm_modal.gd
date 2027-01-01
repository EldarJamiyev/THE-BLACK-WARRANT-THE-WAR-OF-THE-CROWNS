class_name BlockingConfirmModal
extends ColorRect
## BlockingConfirmModal — Full-screen dimmed blocking confirmation scrim.
## Cancel-first button order with automatic grab_focus() on Cancel to prevent
## accidental clicks on irreversible actions (war declarations, decrees, ruler death).

signal confirmed(action_id: String, payload: Dictionary)
signal cancelled(action_id: String)

var _action_id: String = ""
var _payload: Dictionary = {}
var _is_blocking: bool = false

var _card: PanelContainer
var _title_lbl: Label
var _body_lbl: Label
var _pills_row: HBoxContainer
var _cancel_btn: Button
var _confirm_btn: Button

func _init() -> void:
	color = Color(0.03, 0.025, 0.02, 0.78)
	mouse_filter = Control.MOUSE_FILTER_STOP
	set_anchors_preset(Control.PRESET_FULL_RECT)
	visible = false
	_build_ui()

func _make_style(bg: Color, border: Color, bw: int = 2) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_corner_radius_all(8)
	sb.set_content_margin_all(20)
	return sb

func _build_ui() -> void:
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(center)

	_card = PanelContainer.new()
	_card.custom_minimum_size = Vector2(460, 0)
	_card.add_theme_stylebox_override("panel", _make_style(UITokens.IRON_OAK, UITokens.BRASS, 2))
	center.add_child(_card)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	_card.add_child(v)

	_title_lbl = Label.new()
	_title_lbl.add_theme_font_size_override("font_size", 20)
	_title_lbl.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(_title_lbl)

	_body_lbl = Label.new()
	_body_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body_lbl.add_theme_font_size_override("font_size", 14)
	_body_lbl.add_theme_color_override("font_color", UITokens.IVORY)
	v.add_child(_body_lbl)

	_pills_row = HBoxContainer.new()
	_pills_row.alignment = BoxContainer.ALIGNMENT_CENTER
	_pills_row.add_theme_constant_override("separation", 8)
	v.add_child(_pills_row)

	var btn_row := HBoxContainer.new()
	btn_row.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_row.add_theme_constant_override("separation", 16)
	v.add_child(btn_row)

	## Cancel-first button order (safety invariant).
	_cancel_btn = Button.new()
	_cancel_btn.text = "Cancel"
	_cancel_btn.custom_minimum_size = Vector2(140, 38)
	_cancel_btn.pressed.connect(_on_cancel_pressed)
	btn_row.add_child(_cancel_btn)

	_confirm_btn = Button.new()
	_confirm_btn.text = "Confirm"
	_confirm_btn.custom_minimum_size = Vector2(160, 38)
	_confirm_btn.add_theme_stylebox_override("normal", _make_style(UITokens.WAX_CRIMSON, UITokens.BRASS_BRIGHT, 1))
	_confirm_btn.add_theme_color_override("font_color", UITokens.DILEMMA_INK)
	_confirm_btn.pressed.connect(_on_confirm_pressed)
	btn_row.add_child(_confirm_btn)

func _populate_pills(deltas: Dictionary) -> void:
	for c: Node in _pills_row.get_children():
		c.queue_free()
	var keys: Array[String] = ["sm", "grain", "loyalty", "tyranny", "prestige"]
	var labels: Dictionary = {"sm": "SM", "grain": "Grain", "loyalty": "Loyalty", "tyranny": "Tyranny", "prestige": "Prestige"}
	for k: String in keys:
		if not deltas.has(k):
			continue
		var val: int = int(deltas[k])
		var pill := PanelContainer.new()
		var positive: bool = (val >= 0 and k != "tyranny") or (val <= 0 and k == "tyranny")
		var border_col: Color = UITokens.STATUS_READY if positive else UITokens.ALERT_CORAL
		var sb := _make_style(UITokens.BLACK_IRON, border_col, 1)
		sb.set_content_margin_all(6)
		pill.add_theme_stylebox_override("panel", sb)
		var lbl := Label.new()
		lbl.text = "%s %+d" % [str(labels[k]), val]
		lbl.add_theme_font_size_override("font_size", 12)
		lbl.add_theme_color_override("font_color", border_col)
		pill.add_child(lbl)
		_pills_row.add_child(pill)

func open_confirm(spec: Dictionary) -> void:
	_action_id = str(spec.get("action_id", "confirm_action"))
	_payload = (spec.get("payload", {}) as Dictionary).duplicate(true)
	_title_lbl.text = str(spec.get("title", "Confirm Sovereign Decree"))
	_body_lbl.text = str(spec.get("body", "This decision carries lasting consequences for the realm."))
	_cancel_btn.text = str(spec.get("cancel_label", "Cancel"))
	_cancel_btn.visible = true
	_confirm_btn.text = str(spec.get("confirm_label", "Confirm"))
	_populate_pills(spec.get("deltas", {}) as Dictionary)
	_is_blocking = true
	visible = true
	_cancel_btn.grab_focus()

func open_ruler_death(dead_name: String, heir_name: String, summary: String) -> void:
	_action_id = "ruler_death"
	_payload = {"dead_name": dead_name, "heir_name": heir_name}
	_title_lbl.text = "Passing of %s" % dead_name
	_body_lbl.text = summary
	_cancel_btn.text = "Pause & Review"
	_cancel_btn.visible = true
	_confirm_btn.text = "Continue as %s" % heir_name
	_populate_pills({})
	_is_blocking = true
	visible = true
	_cancel_btn.grab_focus()

func close_modal() -> void:
	_is_blocking = false
	visible = false

func get_cancel_button() -> Button:
	return _cancel_btn

func is_blocking() -> bool:
	return _is_blocking

func _on_cancel_pressed() -> void:
	var aid: String = _action_id
	close_modal()
	cancelled.emit(aid)

func _on_confirm_pressed() -> void:
	var aid: String = _action_id
	var pl: Dictionary = _payload.duplicate(true)
	close_modal()
	confirmed.emit(aid, pl)

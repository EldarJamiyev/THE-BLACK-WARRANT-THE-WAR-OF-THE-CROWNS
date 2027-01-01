class_name AlertMedallionsBar
extends HBoxContainer
## AlertMedallionsBar — Diamond-framed notification medallions (left-click routes, right-click dismisses until next day).

const _UITokens := preload("res://ui/theme/ui_tokens.gd")

signal alert_clicked(target_tab: String, target_id: String)

var _alerts: Array[Dictionary] = []
var _dismissed_ids: Dictionary = {}

func _init() -> void:
	add_theme_constant_override("separation", 6)
	alignment = BoxContainer.ALIGNMENT_CENTER

func set_alerts(alerts: Array[Dictionary]) -> void:
	_alerts.clear()
	for a: Dictionary in alerts:
		_alerts.append(a.duplicate(true))
	_rebuild_medallions()

func dismiss_alert(alert_id: String) -> void:
	if alert_id.is_empty():
		return
	_dismissed_ids[alert_id] = true
	_rebuild_medallions()

func reset_dismissed() -> void:
	_dismissed_ids.clear()
	_rebuild_medallions()

func get_visible_count() -> int:
	var count: int = 0
	for a: Dictionary in _alerts:
		var aid: String = str(a.get("id", ""))
		if not _dismissed_ids.has(aid):
			count += 1
	return count

func _rebuild_medallions() -> void:
	for child: Node in get_children():
		remove_child(child)
		child.free()

	for a: Dictionary in _alerts:
		var aid: String = str(a.get("id", ""))
		if _dismissed_ids.has(aid):
			continue
		var severity: String = str(a.get("severity", "info"))
		var label_text: String = str(a.get("short", a.get("label", "!")))
		if label_text.length() > 22:
			label_text = label_text.substr(0, 22)
		var target_tab: String = str(a.get("target_tab", "realm"))
		var target_id: String = str(a.get("target_id", aid))
		var tooltip_str: String = str(a.get("label", aid))

		var btn: Button = Button.new()
		btn.text = "◆ " + label_text
		btn.tooltip_text = "%s\n(Left-click: open · Right-click: dismiss)" % tooltip_str
		btn.add_theme_color_override("font_color", _UITokens.IVORY)
		btn.add_theme_stylebox_override("normal", _make_medallion_style(severity, false))
		btn.add_theme_stylebox_override("hover", _make_medallion_style(severity, true))
		btn.add_theme_stylebox_override("pressed", _make_medallion_style(severity, true))
		btn.custom_minimum_size = Vector2(56, 28)

		var cap_tab: String = target_tab
		var cap_tid: String = target_id
		var cap_aid: String = aid
		btn.pressed.connect(func() -> void: alert_clicked.emit(cap_tab, cap_tid))
		btn.gui_input.connect(func(ev: InputEvent) -> void:
			if ev is InputEventMouseButton:
				var mb: InputEventMouseButton = ev as InputEventMouseButton
				if mb.pressed and mb.button_index == MOUSE_BUTTON_RIGHT:
					dismiss_alert(cap_aid)
		)
		add_child(btn)

func _make_medallion_style(severity: String, hovered: bool) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	match severity:
		"critical", "danger", "war":
			sb.bg_color = _UITokens.WAX_CRIMSON_HOV if hovered else _UITokens.WAX_CRIMSON
			sb.border_color = _UITokens.BRASS_BRIGHT
		"warn", "warning":
			sb.bg_color = _UITokens.DILEMMA_BG_DARK
			sb.border_color = _UITokens.BRASS_BRIGHT if hovered else _UITokens.BRASS
		"positive", "ready", "ok":
			sb.bg_color = Color(0.11, 0.24, 0.14, 0.96)
			sb.border_color = _UITokens.STATUS_READY
		_:
			sb.bg_color = _UITokens.NORTHERN_SLATE if hovered else _UITokens.BLACK_IRON
			sb.border_color = _UITokens.BRASS_BRIGHT if hovered else _UITokens.BRASS_MUTED
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 8
	sb.content_margin_right = 8
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	return sb

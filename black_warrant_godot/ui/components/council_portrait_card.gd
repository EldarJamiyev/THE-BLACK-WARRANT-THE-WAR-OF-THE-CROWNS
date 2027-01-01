class_name CouncilPortraitCard
extends PanelContainer
## CouncilPortraitCard — Framed councilor card with portrait or painted heraldic
## monogram fallback, custom _draw() circular gold task progress ring, skill badge,
## loyalty pill, 3 clickable task buttons, inspect & swap controls.

signal inspect_requested(char_id: String)
signal task_assigned(seat_id: String, task_id: String)
signal swap_requested(seat_id: String)

var _seat_id: String = ""
var _char_id: String = ""
var _active_task: String = ""
var _progress: float = 0.0
var _portrait_tex: Texture2D = null
var _monogram: String = "?"
var _tasks: Array[Dictionary] = []

var _avatar: Control
var _name_lbl: Label
var _seat_lbl: Label
var _skill_lbl: Label
var _loyalty_lbl: Label
var _task_row: HBoxContainer
var _inspect_btn: Button
var _swap_btn: Button

class _RingAvatar extends Control:
	var tex: Texture2D = null
	var monogram: String = "?"
	var progress: float = 0.0

	func _init() -> void:
		custom_minimum_size = Vector2(56, 56)

	func _draw() -> void:
		var c: Vector2 = size * 0.5
		var r: float = minf(size.x, size.y) * 0.44
		draw_circle(c, r, UITokens.IRON_OAK_DARK)
		if tex != null:
			var rect := Rect2(c - Vector2(r - 3, r - 3), Vector2((r - 3) * 2.0, (r - 3) * 2.0))
			draw_texture_rect(tex, rect, false)
		else:
			var font: Font = UITokens.font_display()
			if font != null:
				draw_string(font, Vector2(0.0, c.y + 7.0), monogram, HORIZONTAL_ALIGNMENT_CENTER, size.x, 18, UITokens.BRASS_BRIGHT)
		draw_arc(c, r, 0.0, TAU, 40, UITokens.BRASS_MUTED, 2.0, true)
		if progress > 0.001:
			draw_arc(c, r, -PI * 0.5, -PI * 0.5 + TAU * clampf(progress, 0.0, 1.0), 40, UITokens.BRASS_BRIGHT, 3.5, true)

func _init() -> void:
	_build_ui()

func _make_style(bg: Color, border: Color, bw: int = 1, rad: int = 6) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_corner_radius_all(rad)
	sb.set_content_margin_all(8)
	return sb

func _build_ui() -> void:
	custom_minimum_size = Vector2(210, 148)
	add_theme_stylebox_override("panel", _make_style(UITokens.IRON_OAK, UITokens.BRASS_MUTED, 1, 6))
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 5)
	add_child(root)

	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 8)
	root.add_child(top)

	_avatar = _RingAvatar.new()
	top.add_child(_avatar)

	var meta := VBoxContainer.new()
	meta.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	meta.add_theme_constant_override("separation", 2)
	top.add_child(meta)

	_seat_lbl = Label.new()
	_seat_lbl.add_theme_font_size_override("font_size", 11)
	_seat_lbl.add_theme_color_override("font_color", UITokens.BRASS)
	meta.add_child(_seat_lbl)

	_name_lbl = Label.new()
	_name_lbl.add_theme_font_size_override("font_size", 13)
	_name_lbl.add_theme_color_override("font_color", UITokens.IVORY)
	_name_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	meta.add_child(_name_lbl)

	var pills := HBoxContainer.new()
	pills.add_theme_constant_override("separation", 6)
	meta.add_child(pills)

	_skill_lbl = Label.new()
	_skill_lbl.add_theme_font_size_override("font_size", 11)
	_skill_lbl.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	pills.add_child(_skill_lbl)

	_loyalty_lbl = Label.new()
	_loyalty_lbl.add_theme_font_size_override("font_size", 11)
	pills.add_child(_loyalty_lbl)

	_task_row = HBoxContainer.new()
	_task_row.add_theme_constant_override("separation", 4)
	root.add_child(_task_row)

	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 6)
	root.add_child(actions)

	_inspect_btn = Button.new()
	_inspect_btn.text = "Inspect"
	_inspect_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_inspect_btn.add_theme_font_size_override("font_size", 11)
	_inspect_btn.pressed.connect(func() -> void: inspect_requested.emit(_char_id))
	actions.add_child(_inspect_btn)

	_swap_btn = Button.new()
	_swap_btn.text = "Swap"
	_swap_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_swap_btn.add_theme_font_size_override("font_size", 11)
	_swap_btn.pressed.connect(func() -> void: swap_requested.emit(_seat_id))
	actions.add_child(_swap_btn)

func setup(data: Dictionary) -> void:
	_seat_id = str(data.get("seat_id", ""))
	_char_id = str(data.get("char_id", ""))
	_active_task = str(data.get("active_task", ""))
	_progress = clampf(float(data.get("progress", 0.0)), 0.0, 1.0)
	var cname: String = str(data.get("name", _char_id.replace("_", " ").capitalize()))
	_seat_lbl.text = str(data.get("seat_label", _seat_id.capitalize()))
	_name_lbl.text = cname
	_skill_lbl.text = "SKL %d" % int(data.get("skill", 0))
	var loy: int = int(data.get("loyalty", 0))
	_loyalty_lbl.text = "%+d" % loy
	_loyalty_lbl.add_theme_color_override("font_color", UITokens.STATUS_READY if loy >= 0 else UITokens.ALERT_CORAL)
	_monogram = cname.substr(0, 2).to_upper() if not cname.is_empty() else "?"
	_portrait_tex = data.get("portrait", null) as Texture2D
	var av: _RingAvatar = _avatar as _RingAvatar
	av.tex = _portrait_tex
	av.monogram = _monogram
	av.progress = _progress
	av.queue_redraw()
	_rebuild_tasks(data.get("tasks", []) as Array)

func _rebuild_tasks(tasks_in: Array) -> void:
	for c: Node in _task_row.get_children():
		c.queue_free()
	_tasks.clear()
	var count: int = 0
	for t_var: Variant in tasks_in:
		if not (t_var is Dictionary) or count >= 3:
			continue
		var td: Dictionary = t_var as Dictionary
		_tasks.append(td)
		var tid: String = str(td.get("id", ""))
		var btn := Button.new()
		btn.text = str(td.get("label", tid.capitalize()))
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.add_theme_font_size_override("font_size", 10)
		btn.toggle_mode = true
		btn.button_pressed = (tid == _active_task)
		btn.pressed.connect(func() -> void:
			_active_task = tid
			task_assigned.emit(_seat_id, tid)
			_rebuild_tasks(_tasks)
		)
		_task_row.add_child(btn)
		count += 1

func set_progress(p: float) -> void:
	_progress = clampf(p, 0.0, 1.0)
	var av: _RingAvatar = _avatar as _RingAvatar
	av.progress = _progress
	av.queue_redraw()

func get_active_task() -> String:
	return _active_task

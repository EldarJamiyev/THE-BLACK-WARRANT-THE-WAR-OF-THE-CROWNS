class_name NestedTooltip
extends PanelContainer
## NestedTooltip — Lockable stacked concept tooltip panel (slate/ivory/brass, WCAG >= 4.5:1).

const BG_COLOR: Color = Color(0.08, 0.09, 0.11, 0.96)
const BORDER_COLOR: Color = Color(0.76, 0.62, 0.34, 0.95)
const TITLE_COLOR: Color = Color(0.95, 0.87, 0.65, 1.0)
const BODY_COLOR: Color = Color(0.93, 0.92, 0.88, 1.0)

var _stack: Array[Dictionary] = []
var _locked: bool = false
var _title_label: Label
var _body_label: Label
var _depth_label: Label
var _lock_btn: Button
var _back_btn: Button

func _init() -> void:
	_build_ui()

func _build_ui() -> void:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = BG_COLOR
	sb.border_color = BORDER_COLOR
	sb.set_border_width_all(1)
	sb.set_content_margin_all(10)
	sb.set_corner_radius_all(4)
	add_theme_stylebox_override("panel", sb)

	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	add_child(vb)

	var header: HBoxContainer = HBoxContainer.new()
	vb.add_child(header)

	_title_label = Label.new()
	_title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_title_label.add_theme_color_override("font_color", TITLE_COLOR)
	header.add_child(_title_label)

	_depth_label = Label.new()
	_depth_label.add_theme_color_override("font_color", BORDER_COLOR)
	header.add_child(_depth_label)

	_back_btn = Button.new()
	_back_btn.text = "Back"
	_back_btn.pressed.connect(func() -> void: pop_nested())
	header.add_child(_back_btn)

	_lock_btn = Button.new()
	_lock_btn.text = "Pin"
	_lock_btn.pressed.connect(func() -> void: toggle_lock())
	header.add_child(_lock_btn)

	_body_label = Label.new()
	_body_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body_label.add_theme_color_override("font_color", BODY_COLOR)
	vb.add_child(_body_label)

	_refresh_view()

func show_concept(title: String, body: String, links: Dictionary = {}) -> void:
	_stack.clear()
	_stack.append({
		"key": "root",
		"title": title,
		"body": body,
		"links": links.duplicate(true)
	})
	visible = true
	_refresh_view()

func push_nested(concept_key: String, title: String, body: String) -> void:
	_stack.append({
		"key": concept_key,
		"title": title,
		"body": body,
		"links": {}
	})
	visible = true
	_refresh_view()

func pop_nested() -> bool:
	if _stack.size() <= 1:
		return false
	_stack.pop_back()
	_refresh_view()
	return true

func toggle_lock() -> bool:
	_locked = not _locked
	_refresh_view()
	return _locked

func is_locked() -> bool:
	return _locked

func get_depth() -> int:
	return _stack.size()

func clear_stack() -> void:
	_stack.clear()
	_locked = false
	_refresh_view()

func _refresh_view() -> void:
	if _stack.is_empty():
		_title_label.text = "Concept"
		_body_label.text = ""
		_depth_label.text = "0"
		_back_btn.disabled = true
	else:
		var top: Dictionary = _stack[_stack.size() - 1]
		_title_label.text = str(top.get("title", ""))
		_body_label.text = str(top.get("body", ""))
		_depth_label.text = "[%d]" % _stack.size()
		_back_btn.disabled = _stack.size() <= 1
	_lock_btn.text = "Pinned" if _locked else "Pin"

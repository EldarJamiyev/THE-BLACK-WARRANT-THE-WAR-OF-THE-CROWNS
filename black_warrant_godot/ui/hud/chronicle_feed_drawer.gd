class_name ChronicleFeedDrawer
extends PanelContainer
## ChronicleFeedDrawer — Collapsible right-hand live Chronicle feed with bounded ScrollContainer.

const _UITokens := preload("res://ui/theme/ui_tokens.gd")
const MAX_RENDERED_ENTRIES: int = 80

var _is_open: bool = false
var _entries: Array[String] = []
var _toggle_btn: Button
var _scroll: ScrollContainer
var _list_box: VBoxContainer
var _count_label: Label

func _init() -> void:
	_build_ui()

func _build_ui() -> void:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = _UITokens.IRON_OAK
	sb.border_color = _UITokens.BRASS_MUTED
	sb.set_border_width_all(1)
	sb.set_content_margin_all(8)
	sb.set_corner_radius_all(3)
	add_theme_stylebox_override("panel", sb)

	var root: VBoxContainer = VBoxContainer.new()
	root.add_theme_constant_override("separation", 6)
	add_child(root)

	var header: HBoxContainer = HBoxContainer.new()
	header.add_theme_constant_override("separation", 6)
	root.add_child(header)

	_toggle_btn = Button.new()
	_toggle_btn.text = "Chronicle ▸"
	_toggle_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_toggle_btn.add_theme_color_override("font_color", _UITokens.IVORY)
	_toggle_btn.pressed.connect(func() -> void: toggle_open())
	header.add_child(_toggle_btn)

	_count_label = Label.new()
	_count_label.text = "0"
	_count_label.add_theme_color_override("font_color", _UITokens.BRASS)
	header.add_child(_count_label)

	_scroll = ScrollContainer.new()
	_scroll.custom_minimum_size = Vector2(280, 220)
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_scroll.visible = _is_open
	root.add_child(_scroll)

	_list_box = VBoxContainer.new()
	_list_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_box.add_theme_constant_override("separation", 4)
	_scroll.add_child(_list_box)

func set_entries(entries: Array) -> void:
	_entries.clear()
	var start_idx: int = maxi(0, entries.size() - MAX_RENDERED_ENTRIES)
	for i: int in range(entries.size() - 1, start_idx - 1, -1):
		_entries.append(str(entries[i]))
	_count_label.text = str(entries.size())
	_rebuild_list()

func toggle_open() -> bool:
	set_open(not _is_open)
	return _is_open

func set_open(opened: bool) -> void:
	_is_open = opened
	_scroll.visible = _is_open
	_toggle_btn.text = "Chronicle ▾" if _is_open else "Chronicle ▸"

func is_open() -> bool:
	return _is_open

func _rebuild_list() -> void:
	for child: Node in _list_box.get_children():
		_list_box.remove_child(child)
		child.free()

	if _entries.is_empty():
		var empty_lbl: Label = Label.new()
		empty_lbl.text = "No chronicle dispatches recorded yet."
		empty_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		empty_lbl.add_theme_color_override("font_color", _UITokens.IVORY_MUTED)
		_list_box.add_child(empty_lbl)
		return

	for line: String in _entries:
		var lbl: Label = Label.new()
		lbl.text = "• " + line
		lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		lbl.add_theme_color_override("font_color", _UITokens.IVORY)
		_list_box.add_child(lbl)

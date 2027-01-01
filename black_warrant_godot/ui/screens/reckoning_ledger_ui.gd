class_name ReckoningLedgerUI
extends PanelContainer
## 3-Column Epistemic Separation Board: Verified Facts (emerald), Attributed Testimonies (amber), Unverified Rumours (slate).

signal verify_in_scheme(topic: String)
signal open_archive_requested(query: String)
signal close_requested()

var _filter: String = "all"
var _counts: Dictionary = {"facts": 0, "testimonies": 0, "rumours": 0}
var _cols: Dictionary = {}
var _empty_box: VBoxContainer = null
var _columns_row: HBoxContainer = null
var _filter_btns: Dictionary = {}

func _init() -> void:
	name = "ReckoningLedgerUI"
	custom_minimum_size = Vector2(760, 460)
	_build_ui()

func _build_ui() -> void:
	add_theme_stylebox_override("panel", _box_style(UITokens.IRON_OAK, UITokens.BRASS_MUTED, 1))
	var root_v: VBoxContainer = VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 10)
	add_child(root_v)

	# Header
	var hdr: HBoxContainer = HBoxContainer.new()
	var title: Label = Label.new()
	title.text = "RECKONING LEDGER — EPISTEMIC BOARD"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_override("font", UITokens.font_display_tracked())
	title.add_theme_font_size_override("font_size", 17)
	title.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	hdr.add_child(title)
	var close_btn: Button = Button.new()
	close_btn.text = "Close"
	close_btn.pressed.connect(func() -> void: close_requested.emit())
	hdr.add_child(close_btn)
	root_v.add_child(hdr)

	# Filter pills
	var pills: HBoxContainer = HBoxContainer.new()
	pills.add_theme_constant_override("separation", 6)
	for spec: Dictionary in [
		{"id": "all", "label": "All"},
		{"id": "facts", "label": "Facts"},
		{"id": "testimonies", "label": "Testimonies"},
		{"id": "rumours", "label": "Rumours"}
	]:
		var fid: String = str(spec["id"])
		var b: Button = Button.new()
		b.text = str(spec["label"])
		b.toggle_mode = true
		b.button_pressed = (fid == "all")
		b.pressed.connect(func() -> void: set_filter(fid))
		pills.add_child(b)
		_filter_btns[fid] = b
	root_v.add_child(pills)

	# 3 Columns
	_columns_row = HBoxContainer.new()
	_columns_row.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_columns_row.add_theme_constant_override("separation", 8)
	for col_spec: Dictionary in [
		{"id": "facts", "title": "VERIFIED FACTS", "accent": Color(0.32, 0.72, 0.44)},
		{"id": "testimonies", "title": "ATTRIBUTED TESTIMONIES", "accent": Color(0.84, 0.62, 0.24)},
		{"id": "rumours", "title": "UNVERIFIED RUMOURS", "accent": Color(0.54, 0.60, 0.66)}
	]:
		var cid: String = str(col_spec["id"])
		var accent: Color = col_spec["accent"] as Color
		var col_panel: PanelContainer = PanelContainer.new()
		col_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		col_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
		col_panel.add_theme_stylebox_override("panel", _box_style(UITokens.IRON_OAK_DARK, accent, 1))
		var cv: VBoxContainer = VBoxContainer.new()
		var ct: Label = Label.new()
		ct.text = str(col_spec["title"])
		ct.add_theme_font_size_override("font_size", 12)
		ct.add_theme_color_override("font_color", accent)
		cv.add_child(ct)
		var sc: ScrollContainer = ScrollContainer.new()
		sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
		var list_v: VBoxContainer = VBoxContainer.new()
		list_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		list_v.add_theme_constant_override("separation", 6)
		sc.add_child(list_v)
		cv.add_child(sc)
		col_panel.add_child(cv)
		_columns_row.add_child(col_panel)
		_cols[cid] = {"panel": col_panel, "list": list_v, "accent": accent}
	root_v.add_child(_columns_row)

	# Empty state
	_empty_box = VBoxContainer.new()
	_empty_box.visible = false
	_empty_box.alignment = BoxContainer.ALIGNMENT_CENTER
	var em_lbl: Label = Label.new()
	em_lbl.text = "No matching entries in this epistemic filter."
	em_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	em_lbl.add_theme_color_override("font_color", UITokens.IVORY_MUTED)
	_empty_box.add_child(em_lbl)
	var reset_btn: Button = Button.new()
	reset_btn.text = "Reset Filters"
	reset_btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	reset_btn.pressed.connect(func() -> void: set_filter("all"))
	_empty_box.add_child(reset_btn)
	root_v.add_child(_empty_box)

	refresh()

func set_filter(bucket: String) -> void:
	_filter = bucket if bucket in ["all", "facts", "testimonies", "rumours"] else "all"
	for fid_v: Variant in _filter_btns.keys():
		var b: Button = _filter_btns[fid_v] as Button
		b.button_pressed = (str(fid_v) == _filter)
	refresh()

func refresh() -> void:
	var buckets: Dictionary = _read_epistemic_buckets()
	_counts = {
		"facts": (buckets["facts"] as Array).size(),
		"testimonies": (buckets["testimonies"] as Array).size(),
		"rumours": (buckets["rumours"] as Array).size()
	}

	var total_shown: int = 0
	for cid: String in ["facts", "testimonies", "rumours"]:
		var col: Dictionary = _cols[cid] as Dictionary
		var panel: PanelContainer = col["panel"] as PanelContainer
		var list_v: VBoxContainer = col["list"] as VBoxContainer
		for ch: Node in list_v.get_children():
			list_v.remove_child(ch)
			ch.queue_free()
		var show_col: bool = (_filter == "all" or _filter == cid)
		panel.visible = show_col
		if not show_col:
			continue
		var items: Array = buckets[cid] as Array
		for item_v: Variant in items:
			var topic: String = str(item_v)
			if topic.is_empty():
				continue
			total_shown += 1
			list_v.add_child(_build_entry_card(cid, topic))

	_columns_row.visible = (total_shown > 0)
	_empty_box.visible = (total_shown == 0)

func _build_entry_card(bucket: String, topic: String) -> PanelContainer:
	var card: PanelContainer = PanelContainer.new()
	card.add_theme_stylebox_override("panel", _box_style(UITokens.NORTHERN_SLATE, UITokens.BRASS_MUTED, 1))
	var v: VBoxContainer = VBoxContainer.new()
	var lbl: Label = Label.new()
	lbl.text = topic
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl.add_theme_font_size_override("font_size", 12)
	lbl.add_theme_color_override("font_color", UITokens.IVORY)
	v.add_child(lbl)
	var row: HBoxContainer = HBoxContainer.new()
	if bucket != "facts":
		var b_ver: Button = Button.new()
		b_ver.text = "Assign Spymaster to Verify"
		b_ver.pressed.connect(func() -> void: verify_in_scheme.emit(topic))
		row.add_child(b_ver)
	var b_arc: Button = Button.new()
	b_arc.text = "Cross-Link to Archive"
	b_arc.pressed.connect(func() -> void: open_archive_requested.emit(topic))
	row.add_child(b_arc)
	v.add_child(row)
	card.add_child(v)
	return card

func _read_epistemic_buckets() -> Dictionary:
	var facts: Array[String] = []
	var testimonies: Array[String] = []
	var rumours: Array[String] = []
	if is_inside_tree() and has_node("/root/CampaignState"):
		var cs: Node = get_node("/root/CampaignState")
		var ledger_v: Variant = cs.get("epistemic_ledger")
		if ledger_v is Dictionary:
			var ledger: Dictionary = ledger_v as Dictionary
			for char_v: Variant in ledger.keys():
				var rec: Variant = ledger[char_v]
				if not (rec is Dictionary):
					continue
				var rd: Dictionary = rec as Dictionary
				for f_v: Variant in (rd.get("facts", []) as Array):
					facts.append("%s: %s" % [str(char_v), str(f_v)])
				for t_v: Variant in (rd.get("testimonies", []) as Array):
					testimonies.append("%s: %s" % [str(char_v), str(t_v)])
				for r_v: Variant in (rd.get("rumours", []) as Array):
					rumours.append("%s: %s" % [str(char_v), str(r_v)])
	return {"facts": facts, "testimonies": testimonies, "rumours": rumours}

func get_column_counts() -> Dictionary:
	return _counts.duplicate()

static func _box_style(bg: Color, border: Color, bw: int) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_content_margin_all(8)
	sb.set_corner_radius_all(3)
	return sb

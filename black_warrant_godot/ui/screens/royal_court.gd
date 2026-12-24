class_name RoyalCourtScreen
extends HBoxContainer
## RoyalCourtScreen — Aristocratic 3-Column Sovereign Court matching dossiers.jpeg:
## Left: Wax-Crimson Active Roster Cards | Center: 3:4 Portrait + Eagle Crest + 2-Page Book Dossier CTA
## Right: Watermarked Aged Vellum Standing & Candlelit Parley Chamber.

signal dossier_book_requested(character: Dictionary)

var _search: LineEdit
var _list_vb: VBoxContainer
var _portrait_rect: TextureRect
var _lbl_name: Label
var _lbl_title: Label
var _lbl_polity: Label
var _stats_hb: HBoxContainer
var _parley_log: RichTextLabel
var _parley_input: LineEdit
var _active_char: Dictionary = {}
var _row_buttons: Dictionary = {}

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 18)
	_build_columns()
	_populate_list("")
	if not Vault.characters.is_empty():
		select_character(Vault.characters[0] as Dictionary)

func _build_columns() -> void:
	# 1. Left Column (282px): Search + Framed Portrait-Thumbnail Cards
	var col_l := VBoxContainer.new()
	col_l.custom_minimum_size = Vector2(282, 0)
	col_l.add_theme_constant_override("separation", 8)
	add_child(col_l)

	_search = LineEdit.new()
	_search.placeholder_text = "Search 127 persons..."
	_search.text_changed.connect(_populate_list)
	col_l.add_child(_search)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_l.add_child(scroll)

	_list_vb = VBoxContainer.new()
	_list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_vb.add_theme_constant_override("separation", 6)
	scroll.add_child(_list_vb)

	# 2. Center Column (316px): Ornate 3:4 Portrait + Cinzel Title + Dossier Book Button + Eagle Crest
	var col_c := VBoxContainer.new()
	col_c.custom_minimum_size = Vector2(316, 0)
	col_c.add_theme_constant_override("separation", 10)
	add_child(col_c)

	var p_frame := PanelContainer.new()
	p_frame.custom_minimum_size = Vector2(316, 392)
	p_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
	col_c.add_child(p_frame)

	_portrait_rect = TextureRect.new()
	_portrait_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_portrait_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	p_frame.add_child(_portrait_rect)

	_lbl_name = Label.new()
	_lbl_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_display_label(_lbl_name, 24, UITokens.BRASS_BRIGHT)
	col_c.add_child(_lbl_name)

	_lbl_title = Label.new()
	_lbl_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_title.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_title, 13, UITokens.IVORY_MUTED, true)
	col_c.add_child(_lbl_title)

	_lbl_polity = Label.new()
	_lbl_polity.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_ui_label(_lbl_polity, 11, UITokens.BRASS)
	col_c.add_child(_lbl_polity)

	var btn_dossier := Button.new()
	btn_dossier.text = "Read Dossier Summary"
	btn_dossier.custom_minimum_size = Vector2(0, 38)
	btn_dossier.pressed.connect(func() -> void:
		if not _active_char.is_empty():
			dossier_book_requested.emit(_active_char)
	)
	col_c.add_child(btn_dossier)

	var crest_wm := TextureRect.new()
	crest_wm.texture = UITokens.icon("eagle_watermark")
	crest_wm.custom_minimum_size = Vector2(110, 110)
	crest_wm.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest_wm.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	crest_wm.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	crest_wm.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_c.add_child(crest_wm)

	# 3. Right Column (Expand): Watermarked Aged Vellum Parley Chamber
	var col_r := PanelContainer.new()
	col_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_r.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_r.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(col_r)

	var overlay_root := Control.new()
	overlay_root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	overlay_root.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_r.add_child(overlay_root)

	# Subtle Double-Headed Eagle Watermark centered behind Parley text (matching dossiers.jpeg)
	var wm := TextureRect.new()
	wm.texture = UITokens.icon("eagle_watermark")
	wm.set_anchors_preset(Control.PRESET_CENTER)
	wm.offset_left = -125
	wm.offset_right = 125
	wm.offset_top = -65
	wm.offset_bottom = 185
	wm.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	wm.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	wm.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay_root.add_child(wm)

	var rv := VBoxContainer.new()
	rv.set_anchors_preset(Control.PRESET_FULL_RECT)
	rv.add_theme_constant_override("separation", 12)
	overlay_root.add_child(rv)

	var hdr := SectionHeader.new()
	rv.add_child(hdr)
	hdr.configure("SOVEREIGN STANDING & PARLEY", "CANDLELIT AUDIENCE CHAMBER", true)

	_stats_hb = HBoxContainer.new()
	_stats_hb.add_theme_constant_override("separation", 8)
	rv.add_child(_stats_hb)

	_parley_log = RichTextLabel.new()
	_parley_log.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_parley_log.bbcode_enabled = false
	_parley_log.add_theme_font_override("normal_font", UITokens.font_serif())
	_parley_log.add_theme_font_size_override("normal_font_size", 15)
	_parley_log.add_theme_color_override("default_color", UITokens.INK_DARK)
	rv.add_child(_parley_log)

	# 1-Click Canonical Quick-Parley Topic Chips above input
	var topic_hb := HBoxContainer.new()
	topic_hb.add_theme_constant_override("separation", 6)
	rv.add_child(topic_hb)
	for topic: Array in [
		["Winter Grain", "Report our winter grain reserves and convoy security."],
		["High Throne", "Where stand the Seven Electors of Valedorn?"],
		["Deep Reach", "Report on Korvin Varga and the five Deep Reach strata."],
		["Black Banner", "Assess readiness of the Black Banner and 31 watch stations."]
	]:
		var tb := Button.new()
		tb.text = str(topic[0])
		tb.add_theme_font_size_override("font_size", 11)
		tb.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
		tb.add_theme_color_override("font_color", UITokens.INK_DARK)
		var q_line: String = str(topic[1])
		tb.pressed.connect(func() -> void:
			_parley_input.text = q_line
			_send_parley()
		)
		topic_hb.add_child(tb)

	var inp_hb := HBoxContainer.new()
	inp_hb.add_theme_constant_override("separation", 8)
	rv.add_child(inp_hb)

	_parley_input = LineEdit.new()
	_parley_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_parley_input.placeholder_text = "Speak as Grand Duke Eldar Garamov..."
	_parley_input.text_submitted.connect(func(_t: String) -> void: _send_parley())
	inp_hb.add_child(_parley_input)

	var b_say := Button.new()
	b_say.text = "Speak"
	b_say.custom_minimum_size = Vector2(96, 38)
	b_say.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_say.pressed.connect(_send_parley)
	inp_hb.add_child(b_say)

func _populate_list(query: String) -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()
	_row_buttons.clear()
	var q: String = query.strip_edges().to_lower()
	var shown: int = 0
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		var cid: String = str(ch.get("id", ""))
		var cname: String = str(ch.get("name", ""))
		var role: String = str(ch.get("role", "")).replace("_", " ").capitalize()
		if not q.is_empty() and not cname.to_lower().contains(q) and not role.to_lower().contains(q):
			continue
		var row_btn := Button.new()
		row_btn.custom_minimum_size = Vector2(0, 50)
		row_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		row_btn.text = "  %s\n  %s" % [cname, role]
		row_btn.add_theme_font_size_override("font_size", 12)
		var tex: Texture2D = Vault.load_art_texture(str(ch.get("artPath", "")))
		if tex != null:
			row_btn.icon = tex
			row_btn.expand_icon = true
		row_btn.pressed.connect(func() -> void: select_character(ch))
		_list_vb.add_child(row_btn)
		_row_buttons[cid] = row_btn
		shown += 1
		if shown >= 32:
			break
	_refresh_active_row_highlight()

func _refresh_active_row_highlight() -> void:
	var active_id: String = str(_active_char.get("id", ""))
	for cid: String in _row_buttons.keys():
		var b: Button = _row_buttons[cid] as Button
		if cid == active_id:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_slate_card_style())

func select_character(ch: Dictionary) -> void:
	_active_char = ch
	_refresh_active_row_highlight()

	var cname: String = str(ch.get("name", ""))
	_lbl_name.text = cname.to_upper()
	_lbl_title.text = str(ch.get("title", ch.get("role", "")))
	_lbl_polity.text = Vault.get_polity_name(str(ch.get("polityId", ""))).to_upper()
	_portrait_rect.texture = Vault.load_art_texture(str(ch.get("artPath", "")))

	for old: Node in _stats_hb.get_children():
		old.queue_free()
	var st: Dictionary = ch.get("stats", {}) as Dictionary
	var stat_defs: Array = [
		["HONOUR", int(st.get("honour", 75)), "court"],
		["COMMAND", int(st.get("command", 75)), "war_table"],
		["MARTIAL", int(st.get("martial", 75)), "host"],
		["DIPLOMACY", int(st.get("diplomacy", 75)), "diplomacy"],
		["RESOLVE", int(st.get("resolve", 75)), "realm"]
	]
	for sd: Variant in stat_defs:
		var arr: Array = sd as Array
		var sb := StatBlock.new()
		_stats_hb.add_child(sb)
		sb.configure(str(arr[2]), str(arr[0]), "%d/100" % int(arr[1]), true)

	var intro: String = CampaignState.generate_offline_parley_reply(ch, "")
	_parley_log.text = "Audience Opened — %s\n\n%s" % [cname, intro]

func select_by_id(char_id: String) -> void:
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		if str(ch.get("id", "")) == char_id:
			select_character(ch)
			return

func _send_parley() -> void:
	var txt: String = _parley_input.text.strip_edges()
	if txt.is_empty() or _active_char.is_empty():
		return
	_parley_input.text = ""
	var reply: String = CampaignState.generate_offline_parley_reply(_active_char, txt)
	_parley_log.text += "\n\nEldar Garamov: \"%s\"\n%s" % [txt, reply]
	AudioManager.play_sfx("parchment-unfold")

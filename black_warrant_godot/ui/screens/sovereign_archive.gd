class_name SovereignArchiveScreen
extends HBoxContainer
## SovereignArchiveScreen — Scholarly 2-Column Royal Institution (The Grand Archive & Sovereign Chronicle).
## Left: Search + Category Filter Pills + Title Index | Right: Calm Aged Vellum Source Serif 4 Reading Folio.

var _search: LineEdit
var _list_vb: VBoxContainer
var _cat_buttons: Dictionary = {}
var _active_cat: String = "all"
var _lbl_folio_title: Label
var _lbl_folio_meta: Label
var _lbl_folio_body: RichTextLabel
var _showing_chronicle: bool = false

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 18)
	_build_layout()
	_select_category("all")

func _build_layout() -> void:
	# Left Column (360px): Search + Category Filter Pills + Clean Index
	var col_l := VBoxContainer.new()
	col_l.custom_minimum_size = Vector2(360, 0)
	col_l.add_theme_constant_override("separation", 8)
	add_child(col_l)

	_search = LineEdit.new()
	_search.placeholder_text = "Search 1,025 Story Cards (Aurevannis, Deep Reach...)"
	_search.text_changed.connect(func(_q: String) -> void: _refresh_list())
	col_l.add_child(_search)

	var cats_grid := HFlowContainer.new()
	cats_grid.add_theme_constant_override("h_separation", 6)
	cats_grid.add_theme_constant_override("v_separation", 6)
	col_l.add_child(cats_grid)

	for spec: Array in [["All", "all"], ["Characters", "character"], ["Locations", "location"], ["Factions", "faction"], ["Lore", "lore"], ["Chronicle", "chronicle"]]:
		var b := Button.new()
		b.text = str(spec[0])
		b.add_theme_font_size_override("font_size", 12)
		var cid: String = str(spec[1])
		b.pressed.connect(func() -> void: _select_category(cid))
		cats_grid.add_child(b)
		_cat_buttons[cid] = b

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_l.add_child(scroll)

	_list_vb = VBoxContainer.new()
	_list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_vb.add_theme_constant_override("separation", 5)
	scroll.add_child(_list_vb)

	# Right Column: Calm Aged Vellum Scholarly Folio
	var folio := PanelContainer.new()
	folio.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	folio.size_flags_vertical = Control.SIZE_EXPAND_FILL
	folio.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(folio)

	var fv := VBoxContainer.new()
	fv.add_theme_constant_override("separation", 10)
	folio.add_child(fv)

	_lbl_folio_title = Label.new()
	_lbl_folio_title.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(_lbl_folio_title, 26, UITokens.INK_DARK)
	fv.add_child(_lbl_folio_title)

	_lbl_folio_meta = Label.new()
	UITokens.style_ui_label(_lbl_folio_meta, 12, UITokens.INK_MUTED)
	fv.add_child(_lbl_folio_meta)

	var rule := ColorRect.new()
	rule.color = UITokens.BRASS
	rule.custom_minimum_size = Vector2(0, 1)
	fv.add_child(rule)

	_lbl_folio_body = RichTextLabel.new()
	_lbl_folio_body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_lbl_folio_body.add_theme_font_override("normal_font", UITokens.font_serif())
	_lbl_folio_body.add_theme_font_size_override("normal_font_size", 16)
	_lbl_folio_body.add_theme_color_override("default_color", UITokens.INK_DARK)
	fv.add_child(_lbl_folio_body)

func _select_category(cid: String) -> void:
	_active_cat = cid
	_showing_chronicle = (cid == "chronicle")
	for k: String in _cat_buttons.keys():
		var b: Button = _cat_buttons[k] as Button
		if k == cid:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	_refresh_list()

func _refresh_list() -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()

	if _showing_chronicle:
		_lbl_folio_title.text = "THE SOVEREIGN CHRONICLE"
		_lbl_folio_meta.text = "LIVE CAMPAIGN ANNALS · %s" % CampaignState.get_date_label().to_upper()
		_lbl_folio_body.text = "\n\n".join(CampaignState.chronicle)
		for entry: Variant in CampaignState.chronicle:
			var b := Button.new()
			b.text = str(entry).substr(0, 48)
			b.alignment = HORIZONTAL_ALIGNMENT_LEFT
			b.add_theme_font_size_override("font_size", 12)
			_list_vb.add_child(b)
		return

	var q: String = _search.text.strip_edges().to_lower()
	var results: Array = Vault.search_story_cards(q, 60)
	var first_card: Dictionary = {}
	var shown: int = 0
	for card_v: Variant in results:
		var card: Dictionary = card_v as Dictionary
		var ctype: String = str(card.get("type", "lore")).to_lower()
		if _active_cat != "all" and not ctype.contains(_active_cat):
			continue
		if first_card.is_empty():
			first_card = card
		var b := Button.new()
		b.text = "%s" % str(card.get("title", "Untitled Record"))
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.add_theme_font_size_override("font_size", 13)
		b.pressed.connect(func() -> void: _show_card(card))
		_list_vb.add_child(b)
		shown += 1
		if shown >= 28:
			break

	if not first_card.is_empty():
		_show_card(first_card)
	else:
		_lbl_folio_title.text = "NO MATCHING RECORDS"
		_lbl_folio_meta.text = "GRAND ARCHIVE SEARCH"
		_lbl_folio_body.text = "Refine your search term or choose another category above."

func _show_card(card: Dictionary) -> void:
	_lbl_folio_title.text = str(card.get("title", "")).to_upper()
	_lbl_folio_meta.text = "RECORD CLASS: %s  ·  BLACKTHORNE ROYAL ARCHIVE" % str(card.get("type", "Lore")).to_upper()
	_lbl_folio_body.text = str(card.get("entry", ""))

class_name SovereignArchiveScreen
extends HBoxContainer
## SovereignArchiveScreen — Scholarly 2-Column Royal Institution (The Grand Archive & Realm Almanac):
## Full 1,025-Card Pagination, Clickable Cross-Reference Links, 13-Polity Almanac, and Chronicle Export (.md).

signal locate_settlement_requested(settlement_id: String)
signal open_character_requested(character_id: String)

const PAGE_SIZE: int = 24

var _search: LineEdit
var _list_vb: VBoxContainer
var _cat_buttons: Dictionary = {}
var _active_cat: String = "all"
var _page_idx: int = 0
var _filtered_cards: Array = []
var _lbl_page: Label
var _btn_prev: Button
var _btn_next: Button
var _btn_export: Button
var _art_frame: PanelContainer
var _art_rect: TextureRect
var _lbl_folio_title: Label
var _lbl_folio_meta: Label
var _lbl_folio_body: RichTextLabel

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 18)
	_build_layout()
	_select_category("all")

func _build_layout() -> void:
	# Left Column (370px): Search + Category Filter Pills + Paginated Index
	var col_l := VBoxContainer.new()
	col_l.custom_minimum_size = Vector2(370, 0)
	col_l.add_theme_constant_override("separation", 8)
	add_child(col_l)

	_search = LineEdit.new()
	_search.placeholder_text = "Search 1,025 Story Cards (Aurevannis, Deep Reach...)"
	_search.text_changed.connect(func(_q: String) -> void:
		_page_idx = 0
		_refresh_list()
	)
	col_l.add_child(_search)

	var cats_grid := HFlowContainer.new()
	cats_grid.add_theme_constant_override("h_separation", 6)
	cats_grid.add_theme_constant_override("v_separation", 6)
	col_l.add_child(cats_grid)

	for spec: Array in [
		["All", "all"], ["Characters", "character"], ["Locations", "location"],
		["Factions", "faction"], ["13 Polities", "polities"], ["Lore", "lore"], ["Chronicle", "chronicle"]
	]:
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

	# Pagination Footer (browses all 1,025 Story Cards cleanly!)
	var pag_hb := HBoxContainer.new()
	pag_hb.add_theme_constant_override("separation", 6)
	col_l.add_child(pag_hb)

	_btn_prev = Button.new()
	_btn_prev.text = "Prev"
	_btn_prev.custom_minimum_size = Vector2(68, 32)
	_btn_prev.pressed.connect(func() -> void:
		_page_idx = maxi(0, _page_idx - 1)
		_render_page()
	)
	pag_hb.add_child(_btn_prev)

	_lbl_page = Label.new()
	_lbl_page.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_lbl_page.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_mono_label(_lbl_page, 12, UITokens.IVORY_MUTED)
	pag_hb.add_child(_lbl_page)

	_btn_next = Button.new()
	_btn_next.text = "Next"
	_btn_next.custom_minimum_size = Vector2(68, 32)
	_btn_next.pressed.connect(func() -> void:
		_page_idx += 1
		_render_page()
	)
	pag_hb.add_child(_btn_next)

	# Right Column: Calm Aged Vellum Scholarly Folio
	var folio := PanelContainer.new()
	folio.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	folio.size_flags_vertical = Control.SIZE_EXPAND_FILL
	folio.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(folio)

	var fv := VBoxContainer.new()
	fv.add_theme_constant_override("separation", 10)
	folio.add_child(fv)

	var hdr_hb := HBoxContainer.new()
	hdr_hb.add_theme_constant_override("separation", 10)
	fv.add_child(hdr_hb)

	var title_vb := VBoxContainer.new()
	title_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hdr_hb.add_child(title_vb)

	_lbl_folio_title = Label.new()
	_lbl_folio_title.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(_lbl_folio_title, 25, UITokens.INK_DARK)
	title_vb.add_child(_lbl_folio_title)

	_lbl_folio_meta = Label.new()
	UITokens.style_ui_label(_lbl_folio_meta, 12, UITokens.INK_MUTED)
	title_vb.add_child(_lbl_folio_meta)

	_btn_export = Button.new()
	_btn_export.text = "Export Chronicle (.md)"
	_btn_export.visible = false
	_btn_export.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	_btn_export.pressed.connect(_export_chronicle_md)
	hdr_hb.add_child(_btn_export)

	var rule := ColorRect.new()
	rule.color = UITokens.BRASS
	rule.custom_minimum_size = Vector2(0, 1)
	fv.add_child(rule)

	_art_frame = PanelContainer.new()
	_art_frame.custom_minimum_size = Vector2(0, 180)
	_art_frame.visible = false
	_art_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
	_art_rect = TextureRect.new()
	_art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_art_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_art_frame.add_child(_art_rect)
	fv.add_child(_art_frame)

	_lbl_folio_body = RichTextLabel.new()
	_lbl_folio_body.bbcode_enabled = true
	_lbl_folio_body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_lbl_folio_body.add_theme_font_override("normal_font", UITokens.font_serif())
	_lbl_folio_body.add_theme_font_size_override("normal_font_size", 16)
	_lbl_folio_body.add_theme_color_override("default_color", UITokens.INK_DARK)
	_lbl_folio_body.meta_clicked.connect(_on_folio_link_clicked)
	fv.add_child(_lbl_folio_body)

func _on_folio_link_clicked(meta: Variant) -> void:
	var m: String = str(meta)
	if m.begins_with("seat:"):
		locate_settlement_requested.emit(m.substr(5))
	elif m.begins_with("char:"):
		open_character_requested.emit(m.substr(5))

func _select_category(cid: String) -> void:
	_active_cat = cid
	_page_idx = 0
	for k: String in _cat_buttons.keys():
		var b: Button = _cat_buttons[k] as Button
		if k == cid:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	_refresh_list()

func _refresh_list() -> void:
	_btn_export.visible = (_active_cat == "chronicle")
	_art_frame.visible = false
	if _active_cat == "chronicle":
		for c: Node in _list_vb.get_children(): c.queue_free()
		_lbl_page.text = "%d Entries" % CampaignState.chronicle.size()
		_btn_prev.disabled = true
		_btn_next.disabled = true
		_lbl_folio_title.text = "THE SOVEREIGN CHRONICLE"
		_lbl_folio_meta.text = "LIVE CAMPAIGN ANNALS · %s" % CampaignState.get_date_label().to_upper()
		_lbl_folio_body.text = "\n\n".join(CampaignState.chronicle)
		for entry: Variant in CampaignState.chronicle:
			var b := Button.new()
			b.text = str(entry).substr(0, 48)
			b.clip_text = true
			b.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
			b.alignment = HORIZONTAL_ALIGNMENT_LEFT
			b.add_theme_font_size_override("font_size", 12)
			_list_vb.add_child(b)
		return

	if _active_cat == "polities":
		for c: Node in _list_vb.get_children(): c.queue_free()
		_lbl_page.text = "%d Realms" % Vault.polities.size()
		_btn_prev.disabled = true
		_btn_next.disabled = true
		for pv: Variant in Vault.polities:
			var pol: Dictionary = pv as Dictionary
			var b := Button.new()
			b.text = str(pol.get("name", ""))
			b.alignment = HORIZONTAL_ALIGNMENT_LEFT
			b.add_theme_font_size_override("font_size", 13)
			b.pressed.connect(func() -> void: _show_polity(pol))
			_list_vb.add_child(b)
		if not Vault.polities.is_empty():
			_show_polity(Vault.polities[0] as Dictionary)
		return

	var q: String = _search.text.strip_edges().to_lower()
	_filtered_cards.clear()
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		var ctype: String = str(card.get("type", "lore")).to_lower()
		if _active_cat != "all" and not ctype.contains(_active_cat):
			continue
		if not q.is_empty():
			var hay: String = (str(card.get("title", "")) + " " + str(card.get("keys", "")) + " " + str(card.get("entry", ""))).to_lower()
			if not hay.contains(q):
				continue
		_filtered_cards.append(card)
	_render_page()

func _render_page() -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()
	var total: int = _filtered_cards.size()
	var max_page: int = maxi(0, int((total - 1) / PAGE_SIZE))
	_page_idx = clampi(_page_idx, 0, max_page)
	_btn_prev.disabled = (_page_idx <= 0)
	_btn_next.disabled = (_page_idx >= max_page)
	_lbl_page.text = "Page %d / %d (%d)" % [_page_idx + 1, max_page + 1, total]

	var start_i: int = _page_idx * PAGE_SIZE
	var end_i: int = mini(total, start_i + PAGE_SIZE)
	for i: int in range(start_i, end_i):
		var card: Dictionary = _filtered_cards[i] as Dictionary
		var b := Button.new()
		b.text = str(card.get("title", "Untitled Record"))
		b.clip_text = true
		b.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.add_theme_font_size_override("font_size", 13)
		b.pressed.connect(func() -> void: _show_card(card))
		_list_vb.add_child(b)

	if start_i < end_i:
		_show_card(_filtered_cards[start_i] as Dictionary)
	else:
		_art_frame.visible = false
		_lbl_folio_title.text = "NO MATCHING RECORDS"
		_lbl_folio_meta.text = "GRAND ARCHIVE SEARCH"
		_lbl_folio_body.text = "Refine your search term or choose another category above."

func _show_polity(pol: Dictionary) -> void:
	var pid: String = str(pol.get("id", ""))
	var seats: Array[String] = []
	var cap_name: String = "Surveyed Seat"
	for sv: Variant in Vault.settlements:
		var s: Dictionary = sv as Dictionary
		if str(s.get("polityId", "")) == pid:
			seats.append(str(s.get("name", "")))
			if bool(s.get("isCapital", false)):
				cap_name = str(s.get("name", cap_name))
	_art_frame.visible = false
	_lbl_folio_title.text = str(pol.get("name", pid)).to_upper()
	_lbl_folio_meta.text = "CAPITAL: %s  ·  %d SURVEYED SETTLEMENTS" % [cap_name.to_upper(), seats.size()]
	var desc: String = str(pol.get("description", pol.get("summary", "Sovereign polity recorded in the Great Survey of the Seven Empires.")))
	_lbl_folio_body.text = "%s\n\nMajor Holdings:\n%s" % [desc, ", ".join(seats.slice(0, 18))]

func _show_card(card: Dictionary) -> void:
	var title_s: String = str(card.get("title", ""))
	var ctype: String = str(card.get("type", "Lore"))
	var ckeys: String = str(card.get("keys", "")).strip_edges()
	var entry_raw: String = str(card.get("entry", "")).strip_edges()
	_lbl_folio_title.text = title_s.to_upper()
	_lbl_folio_meta.text = "CLASS: %s  ·  ERA: LATE AUTUMN · DAY %d  ·  CANON TIER: GREAT SURVEY RECORD" % [ctype.to_upper(), CampaignState.campaign_day]

	# Match canonical artwork & related entity context so short cards read like complete illuminated codex entries
	var art_path: String = ""
	var related_lines: Array[String] = []
	var low_t: String = title_s.to_lower()
	for cv: Variant in Vault.characters:
		var ch: Dictionary = cv as Dictionary
		var cn: String = str(ch.get("name", ""))
		var cid: String = str(ch.get("id", ""))
		if not cn.is_empty() and (low_t.contains(cn.to_lower()) or entry_raw.to_lower().contains(cn.to_lower())):
			if art_path.is_empty() and not str(ch.get("artPath", "")).is_empty():
				art_path = str(ch.get("artPath", ""))
			related_lines.append("Personage: [color=#6e1b1e][url=char:%s][u]%s[/u][/url][/color] — %s (%s)" % [cid, cn, str(ch.get("title", ch.get("role", "Officer"))), Vault.get_polity_name(str(ch.get("polityId", "")))])
			if related_lines.size() >= 2:
				break
	for sv: Variant in Vault.settlements:
		var s: Dictionary = sv as Dictionary
		var sn: String = str(s.get("name", ""))
		var sid: String = str(s.get("id", ""))
		if not sn.is_empty() and (low_t.contains(sn.to_lower()) or entry_raw.to_lower().contains(sn.to_lower())):
			if art_path.is_empty() and not str(s.get("artPath", "")).is_empty():
				art_path = str(s.get("artPath", ""))
			related_lines.append("Holding: [color=#6e1b1e][url=seat:%s][u]%s[/u][/url][/color] (%s · Pop. %s)" % [sid, sn, Vault.get_polity_name(str(s.get("polityId", ""))), UITokens.format_int(int(s.get("population", 0)))])
			if related_lines.size() >= 5:
				break
	if not ckeys.is_empty():
		related_lines.append("Archive Index Keys: %s" % ckeys)

	var footer_block: String = ""
	if not related_lines.is_empty():
		footer_block = "\n\n[b]CROSS-REFERENCED GREAT SURVEY LEDGER (CLICK TO INSPECT)[/b]\n• " + "\n• ".join(related_lines)
	_lbl_folio_body.text = "%s%s\n\n[i]Authenticated under the Black Warrant Seal · House Garamov Royal Archive, Blackthorne Keep.[/i]" % [entry_raw.replace("[", "(").replace("]", ")"), footer_block]

	if not art_path.is_empty():
		_art_rect.texture = Vault.load_art_texture(art_path)
		_art_frame.visible = true
	else:
		_art_frame.visible = false

func _export_chronicle_md() -> void:
	var f := FileAccess.open("user://sovereign_chronicle_export.md", FileAccess.WRITE)
	if f == null:
		return
	f.store_line("# The Black Warrant — Sovereign Chronicle Export\n")
	f.store_line("*%s*\n" % CampaignState.get_date_label())
	for entry: Variant in CampaignState.chronicle:
		f.store_line("- %s" % str(entry))
	f.close()
	CampaignState.add_chronicle("Exported Sovereign Chronicle to user://sovereign_chronicle_export.md")
	AudioManager.play_sfx("wax-seal")

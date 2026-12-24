class_name SovereignArchiveScreen
extends HBoxContainer
## SovereignArchiveScreen — Scholarly 2-Column Royal Institution (The Grand Archive, 13-Polity Almanac & Sovereign Chronicle).
## Left: Search + 7 Category Filter Pills (All/Characters/Locations/Factions/Lore/13 Polities/Chronicle) + Paginated Index
## Right: Calm Aged Vellum Source Serif 4 Reading Folio with Framed Canonical Artwork & Chronicle (.md) Export.

const PAGE_SIZE: int = 30
const CHRONICLE_EXPORT_PATH: String = "user://sovereign_chronicle_export.md"

const POLITY_FALLBACK_LORE: Dictionary = {
	"garamov_domain": "Sovereign northern mountain jurisdiction of 18,240 km² and 31,600 residents governed by Grand Duke Eldar Garamov from Blackthorne Keep under the ancient Garamov Compact. Protected by a 565.0 km legally closed frontier (121 survey pillars, 387 cairns, 31 watch stations) and the 1,000-strong Black Banner.",
	"garam": "Northern imperial realm seated at Rimegard under King Rovan III. Surrounds the Garamov Domain geographically, yet holds no lawful vassalage or routine entry right across Eldar Garamov's closed frontier under the Compact.",
	"valedorn": "High Capital and central Crownlands of the Seven Empires, seat of the vacant Lion Throne following King Aldric III's death. Lawful High Sovereignty requires formal recognition by at least four of the Seven Electors.",
	"ashen": "Southern imperial power governed by Emperor Darius Varkhan from its capital at Aurevannis along the Ashen Southern Supply Road. Strictly distinct from Vhalzareth's ancient Hollow Crown Citadel.",
	"steppe": "Great cavalry empire of the eastern grasslands ruled by Great Khan Arslan Temur from Ordu-Tengir, commanding mobile horse-archers and vast seasonal migration corridors.",
	"avarran": "Highland imperial realm seated at Falcrest under Empress Yseld Avarenne, guarding the Avarran Passchain and disciplined alpine strongholds.",
	"ordel": "Prosperous riverine empire governed by Empress Talia Ordel from Tiravel, anchored by the great Ordel Sluice-Gates and inland barge commerce.",
	"skeld": "Seafaring northern maritime empire ruled by Sea-Empress Ysra Hald from Kraken's Reach, protected by the Sea-Wall and deep-water naval squadrons.",
	"thornwald": "Forested imperial realm governed by Empress Maelin Thornhart from Thornhall, renowned for deep woodland defenses, charcoal works, and disciplined frontier infantry.",
	"veyrmark": "Mountainous northern principality centered at Silvercross under Grand Duke Othmar, holding an influential voice in continental diplomacy and mountain silver trade.",
	"lumenhold": "Ecclesiastical realm seated at Lumenhold under Pontiff-King Aurelian IX, wielding doctrinal legitimacy and literate diplomatic networks across the Seven Empires.",
	"marcher": "Confederated frontier defense pact anchored at Thornwall Keep under Lord Paramount Cedric Ashbourne, bound by mutual border treaties and fortified marcher garrisons.",
	"hollow_crown": "Ancient, remote stronghold of Vhalzareth and the Severed Legions — strictly separate in lineage, geography, and record from Darius Varkhan's modern Ashen Empire at Aurevannis."
}

var _search: LineEdit
var _list_scroll: ScrollContainer
var _list_vb: VBoxContainer
var _cat_buttons: Dictionary = {}
var _active_cat: String = "all"

var _pagination_bar: HBoxContainer
var _btn_prev_page: Button
var _btn_next_page: Button
var _lbl_page_status: Label
var _filtered_cards: Array = []
var _current_page: int = 0

var _folio_art_frame: PanelContainer
var _folio_art_rect: TextureRect
var _folio_art_caption: Label
var _lbl_folio_title: Label
var _lbl_folio_meta: Label
var _btn_export_chronicle: Button
var _lbl_export_status: Label
var _lbl_folio_body: RichTextLabel
var _showing_chronicle: bool = false
var _showing_polities: bool = false

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 18)
	_build_layout()
	_select_category("all")

func _build_layout() -> void:
	# Left Column (356px): Search + Category Filter Pills + Scroll Index + Pagination Bar
	var col_l := VBoxContainer.new()
	col_l.custom_minimum_size = Vector2(356, 0)
	col_l.add_theme_constant_override("separation", 8)
	add_child(col_l)

	_search = LineEdit.new()
	_search.placeholder_text = "Search 1,025 Story Cards (Aurevannis, Deep Reach...)"
	_search.text_changed.connect(func(_q: String) -> void:
		_current_page = 0
		_refresh_list()
	)
	col_l.add_child(_search)

	var cats_grid := HFlowContainer.new()
	cats_grid.add_theme_constant_override("h_separation", 6)
	cats_grid.add_theme_constant_override("v_separation", 6)
	col_l.add_child(cats_grid)

	for spec: Array in [
		["All", "all"],
		["Characters", "character"],
		["Locations", "location"],
		["Factions", "faction"],
		["Lore", "lore"],
		["13 Polities", "polities"],
		["Chronicle", "chronicle"]
	]:
		var b := Button.new()
		b.text = str(spec[0])
		b.add_theme_font_size_override("font_size", 12)
		var cid: String = str(spec[1])
		b.pressed.connect(func() -> void: _select_category(cid))
		cats_grid.add_child(b)
		_cat_buttons[cid] = b

	_list_scroll = ScrollContainer.new()
	_list_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_list_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col_l.add_child(_list_scroll)

	_list_vb = VBoxContainer.new()
	_list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_vb.add_theme_constant_override("separation", 5)
	_list_scroll.add_child(_list_vb)

	# Pagination Bar (Prev | Showing X-Y of Z | Next)
	_pagination_bar = HBoxContainer.new()
	_pagination_bar.add_theme_constant_override("separation", 6)
	col_l.add_child(_pagination_bar)

	_btn_prev_page = Button.new()
	_btn_prev_page.text = "Prev"
	_btn_prev_page.custom_minimum_size = Vector2(62, 30)
	_btn_prev_page.add_theme_font_size_override("font_size", 11)
	_btn_prev_page.pressed.connect(func() -> void:
		if _current_page > 0:
			_current_page -= 1
			_render_story_card_page()
	)
	_pagination_bar.add_child(_btn_prev_page)

	_lbl_page_status = Label.new()
	_lbl_page_status.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_lbl_page_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_mono_label(_lbl_page_status, 11, UITokens.IVORY_MUTED)
	_pagination_bar.add_child(_lbl_page_status)

	_btn_next_page = Button.new()
	_btn_next_page.text = "Next"
	_btn_next_page.custom_minimum_size = Vector2(62, 30)
	_btn_next_page.add_theme_font_size_override("font_size", 11)
	_btn_next_page.pressed.connect(func() -> void:
		var total_pages: int = maxi(1, int(ceil(float(_filtered_cards.size()) / float(PAGE_SIZE))))
		if _current_page < total_pages - 1:
			_current_page += 1
			_render_story_card_page()
	)
	_pagination_bar.add_child(_btn_next_page)

	# Right Column: Calm Aged Vellum Scholarly Folio
	var folio := PanelContainer.new()
	folio.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	folio.size_flags_vertical = Control.SIZE_EXPAND_FILL
	folio.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(folio)

	var fv := VBoxContainer.new()
	fv.add_theme_constant_override("separation", 9)
	folio.add_child(fv)

	# Framed Canonical Oil Artwork Banner (shown when Story Card or Polity matches canonical art)
	_folio_art_frame = PanelContainer.new()
	_folio_art_frame.visible = false
	_folio_art_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
	fv.add_child(_folio_art_frame)

	var art_vb := VBoxContainer.new()
	art_vb.add_theme_constant_override("separation", 4)
	_folio_art_frame.add_child(art_vb)

	_folio_art_rect = TextureRect.new()
	_folio_art_rect.custom_minimum_size = Vector2(0, 152)
	_folio_art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_folio_art_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	art_vb.add_child(_folio_art_rect)

	_folio_art_caption = Label.new()
	_folio_art_caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_ui_label(_folio_art_caption, 11, UITokens.BRASS_BRIGHT)
	art_vb.add_child(_folio_art_caption)

	# Folio Header Row (Title + Optional Export Chronicle Button)
	var title_hb := HBoxContainer.new()
	title_hb.add_theme_constant_override("separation", 10)
	fv.add_child(title_hb)

	_lbl_folio_title = Label.new()
	_lbl_folio_title.autowrap_mode = TextServer.AUTOWRAP_WORD
	_lbl_folio_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_display_label(_lbl_folio_title, 24, UITokens.INK_DARK)
	title_hb.add_child(_lbl_folio_title)

	_btn_export_chronicle = Button.new()
	_btn_export_chronicle.text = "Export Chronicle (.md)"
	_btn_export_chronicle.custom_minimum_size = Vector2(182, 34)
	_btn_export_chronicle.visible = false
	_btn_export_chronicle.add_theme_stylebox_override("normal", UITokens.make_brass_primary_style())
	_btn_export_chronicle.pressed.connect(_export_chronicle_markdown)
	title_hb.add_child(_btn_export_chronicle)

	_lbl_folio_meta = Label.new()
	_lbl_folio_meta.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_lbl_folio_meta, 12, UITokens.INK_MUTED)
	fv.add_child(_lbl_folio_meta)

	_lbl_export_status = Label.new()
	_lbl_export_status.visible = false
	_lbl_export_status.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(_lbl_export_status, 11, UITokens.WAX_CRIMSON)
	fv.add_child(_lbl_export_status)

	var rule := ColorRect.new()
	rule.color = UITokens.BRASS
	rule.custom_minimum_size = Vector2(0, 1)
	fv.add_child(rule)

	_lbl_folio_body = RichTextLabel.new()
	_lbl_folio_body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_lbl_folio_body.add_theme_font_override("normal_font", UITokens.font_serif())
	_lbl_folio_body.add_theme_font_size_override("normal_font_size", 15)
	_lbl_folio_body.add_theme_color_override("default_color", UITokens.INK_DARK)
	fv.add_child(_lbl_folio_body)

func _select_category(cid: String) -> void:
	_active_cat = cid
	_current_page = 0
	_showing_chronicle = (cid == "chronicle")
	_showing_polities = (cid == "polities")
	_lbl_export_status.visible = false
	for k: String in _cat_buttons.keys():
		var b: Button = _cat_buttons[k] as Button
		if k == cid:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	_refresh_list()

func _refresh_list() -> void:
	_btn_export_chronicle.visible = _showing_chronicle
	_pagination_bar.visible = not _showing_chronicle and not _showing_polities

	if _showing_chronicle:
		_render_chronicle_view()
		return
	if _showing_polities:
		_render_polities_almanac()
		return

	var q: String = _search.text.strip_edges().to_lower()
	_filtered_cards.clear()
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if not _matches_category(card, _active_cat):
			continue
		if not q.is_empty():
			var hay: String = ("%s %s %s %s" % [
				str(card.get("title", "")),
				str(card.get("keys", "")),
				str(card.get("type", "")),
				str(card.get("entry", ""))
			]).to_lower()
			if not hay.contains(q):
				continue
		_filtered_cards.append(card)

	_render_story_card_page()

func _matches_category(card: Dictionary, cat: String) -> bool:
	if cat == "all":
		return true
	var ctype: String = str(card.get("type", "lore")).to_lower()
	match cat:
		"character":
			return ctype.contains("character") or ctype.contains("champion") or ctype.contains("relationship")
		"location":
			return (
				ctype.contains("location") or ctype.contains("survey") or ctype.contains("watch")
				or ctype.contains("village") or ctype.contains("hamlet") or ctype.contains("fortress")
				or ctype.contains("road") or ctype.contains("mine") or ctype.contains("mountain")
				or ctype.contains("boundary") or ctype.contains("estate") or ctype.contains("domain")
				or ctype.contains("atlas") or ctype.contains("cairn") or ctype.contains("infrastructure")
			)
		"faction":
			return (
				ctype.contains("faction") or ctype.contains("polity") or ctype.contains("political")
				or ctype.contains("brotherhood") or ctype.contains("elector") or ctype.contains("military")
				or ctype.contains("house") or ctype.contains("institution")
			)
		"lore":
			return (
				ctype.contains("lore") or ctype.contains("history") or ctype.contains("canon")
				or ctype.contains("legal") or ctype.contains("rule") or ctype.contains("thread")
				or ctype.contains("foundational") or ctype.contains("constitutional") or ctype.contains("narrative")
			)
		_:
			return ctype.contains(cat)

func _render_story_card_page() -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()

	var total: int = _filtered_cards.size()
	var total_pages: int = maxi(1, int(ceil(float(total) / float(PAGE_SIZE))))
	_current_page = clampi(_current_page, 0, total_pages - 1)
	var start_idx: int = _current_page * PAGE_SIZE
	var end_idx: int = mini(total, start_idx + PAGE_SIZE)

	_btn_prev_page.disabled = _current_page <= 0
	_btn_next_page.disabled = _current_page >= total_pages - 1
	if total == 0:
		_lbl_page_status.text = "Showing 0 of 0 matching records"
	else:
		_lbl_page_status.text = "Showing %d-%d of %s (%d/%d)" % [
			start_idx + 1,
			end_idx,
			UITokens.format_int(total),
			_current_page + 1,
			total_pages
		]

	var first_card: Dictionary = {}
	for i: int in range(start_idx, end_idx):
		var card: Dictionary = _filtered_cards[i] as Dictionary
		if first_card.is_empty():
			first_card = card
		var b := Button.new()
		b.text = str(card.get("title", "Untitled Record"))
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.clip_text = true
		b.add_theme_font_size_override("font_size", 12)
		b.pressed.connect(func() -> void: _show_card(card))
		_list_vb.add_child(b)

	_list_scroll.scroll_vertical = 0

	if not first_card.is_empty():
		_show_card(first_card)
	else:
		_set_folio_art("", "")
		_lbl_folio_title.text = "NO MATCHING RECORDS"
		_lbl_folio_meta.text = "GRAND ARCHIVE SEARCH"
		_lbl_folio_body.text = "Refine your search term or choose another category above."

func _render_polities_almanac() -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()

	var q: String = _search.text.strip_edges().to_lower()
	var first_polity: Dictionary = {}
	for p_v: Variant in Vault.polities:
		var pol: Dictionary = p_v as Dictionary
		var pid: String = str(pol.get("id", ""))
		var pname: String = str(pol.get("name", pid))
		var cap_id: String = str(pol.get("capitalId", ""))
		var cap_name: String = _resolve_capital_name(pid, cap_id)
		var set_cnt: int = _count_polity_settlements(pid)
		if not q.is_empty():
			var hay: String = ("%s %s %s" % [pname, cap_name, pid]).to_lower()
			if not hay.contains(q):
				continue
		if first_polity.is_empty():
			first_polity = pol

		var row := Button.new()
		row.custom_minimum_size = Vector2(0, 48)
		row.alignment = HORIZONTAL_ALIGNMENT_LEFT
		row.text = "  %s\n  Capital: %s · %d Settlements" % [pname, cap_name, set_cnt]
		row.add_theme_font_size_override("font_size", 12)
		var pol_col: Color = Vault.get_polity_color(pid)
		var row_sb: StyleBoxFlat = UITokens.make_slate_card_style()
		row_sb.border_width_left = 5
		row_sb.border_color = pol_col
		row.add_theme_stylebox_override("normal", row_sb)
		row.pressed.connect(func() -> void: _show_polity(pol))
		_list_vb.add_child(row)

	_list_scroll.scroll_vertical = 0
	if not first_polity.is_empty():
		_show_polity(first_polity)
	else:
		_set_folio_art("", "")
		_lbl_folio_title.text = "NO MATCHING POLITIES"
		_lbl_folio_meta.text = "13 CANONICAL POLITIES ALMANAC"
		_lbl_folio_body.text = "Clear or refine your search query to inspect all 13 canonical polities."

func _show_polity(pol: Dictionary) -> void:
	var pid: String = str(pol.get("id", ""))
	var pname: String = str(pol.get("name", pid))
	var cap_id: String = str(pol.get("capitalId", ""))
	var cap_name: String = _resolve_capital_name(pid, cap_id)
	var cap_dict: Dictionary = Vault.settlements_by_id.get(cap_id, {}) as Dictionary
	var ruler_id: String = str(pol.get("rulerId", ""))
	var ruler_dict: Dictionary = Vault.characters_by_id.get(ruler_id, {}) as Dictionary
	var ruler_name: String = str(ruler_dict.get("name", ruler_id.replace("_", " ").capitalize()))
	var set_cnt: int = _count_polity_settlements(pid)
	var hex_seal: String = str(pol.get("color", "#b49354")).to_upper()

	var cap_art: String = str(cap_dict.get("artPath", ""))
	if not cap_art.is_empty():
		_set_folio_art(cap_art, "%s · Capital Seat of %s" % [cap_name, pname])
	else:
		var ruler_art: String = str(ruler_dict.get("artPath", ""))
		_set_folio_art(ruler_art, "%s · %s" % [ruler_name, pname])

	_lbl_folio_title.text = pname.to_upper()
	_lbl_folio_meta.text = "CAPITAL: %s  ·  SOVEREIGN: %s  ·  SETTLEMENTS: %d  ·  SEAL: %s" % [
		cap_name.to_upper(),
		ruler_name.to_upper(),
		set_cnt,
		hex_seal
	]

	var lore_summary: String = str(pol.get("summary", "")).strip_edges()
	if lore_summary.is_empty():
		lore_summary = str(POLITY_FALLBACK_LORE.get(pid, "Sovereign polity recorded in the Great Survey Archive of Blackthorne Keep."))

	var cap_summary: String = str(cap_dict.get("summary", "")).strip_edges()
	var seat_names: PackedStringArray = PackedStringArray()
	for s_v: Variant in Vault.settlements:
		var s: Dictionary = s_v as Dictionary
		if str(s.get("polityId", "")) == pid:
			seat_names.append(str(s.get("name", "")))
			if seat_names.size() >= 10:
				break

	var body_parts: PackedStringArray = PackedStringArray()
	body_parts.append(lore_summary)
	if not cap_summary.is_empty():
		body_parts.append("Capital Seat — %s: %s" % [cap_name, cap_summary])
	if not seat_names.is_empty():
		body_parts.append("Surveyed Holdings (%d total): %s" % [set_cnt, ", ".join(seat_names)])
	_lbl_folio_body.text = "\n\n".join(body_parts)

func _resolve_capital_name(polity_id: String, capital_id: String) -> String:
	if polity_id == "ashen":
		return "Aurevannis"
	var cap_dict: Dictionary = Vault.settlements_by_id.get(capital_id, {}) as Dictionary
	if not cap_dict.is_empty():
		return str(cap_dict.get("name", capital_id.replace("_", " ").capitalize()))
	return capital_id.replace("_", " ").capitalize()

func _count_polity_settlements(polity_id: String) -> int:
	var cnt: int = 0
	for s_v: Variant in Vault.settlements:
		var s: Dictionary = s_v as Dictionary
		if str(s.get("polityId", "")) == polity_id:
			cnt += 1
	return cnt

func _render_chronicle_view() -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()
	_set_folio_art("", "")
	_lbl_folio_title.text = "THE SOVEREIGN CHRONICLE"
	_lbl_folio_meta.text = "LIVE CAMPAIGN ANNALS · %s · %d ENTRIES" % [
		CampaignState.get_date_label().to_upper(),
		CampaignState.chronicle.size()
	]
	_lbl_folio_body.text = "\n\n".join(CampaignState.chronicle)
	var q: String = _search.text.strip_edges().to_lower()
	for entry_v: Variant in CampaignState.chronicle:
		var line: String = str(entry_v)
		if not q.is_empty() and not line.to_lower().contains(q):
			continue
		var b := Button.new()
		b.text = line.substr(0, 52)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.clip_text = true
		b.add_theme_font_size_override("font_size", 12)
		var captured_line: String = line
		b.pressed.connect(func() -> void:
			_lbl_folio_body.text = "%s\n\n---\n\n%s" % [captured_line, "\n\n".join(CampaignState.chronicle)]
		)
		_list_vb.add_child(b)
	_list_scroll.scroll_vertical = 0

func _export_chronicle_markdown() -> void:
	var lines: PackedStringArray = PackedStringArray()
	lines.append("# The Sovereign Chronicle — House Garamov")
	lines.append("")
	lines.append("- **Date:** %s" % CampaignState.get_date_label())
	lines.append("- **Treasury:** %s SM" % UITokens.format_int(CampaignState.treasury_sm))
	lines.append("- **Winter Grain Reserves:** %s t" % UITokens.format_int(CampaignState.winter_grain_t))
	lines.append("- **Black Banner Muster:** %d / %d sworn" % [CampaignState.black_banner_active, CampaignState.black_banner_sworn])
	lines.append("- **High Throne Electors:** %d / %d pledged (%d required)" % [CampaignState.electors_pledged, CampaignState.electors_total, CampaignState.electors_required])
	lines.append("")
	lines.append("## Campaign Annals")
	lines.append("")
	for entry_v: Variant in CampaignState.chronicle:
		lines.append("- %s" % str(entry_v))

	var f: FileAccess = FileAccess.open(CHRONICLE_EXPORT_PATH, FileAccess.WRITE)
	if f == null:
		_lbl_export_status.text = "Export failed (error %d): %s" % [FileAccess.get_open_error(), CHRONICLE_EXPORT_PATH]
		_lbl_export_status.visible = true
		return
	f.store_string("\n".join(lines) + "\n")
	f.close()

	CampaignState.add_chronicle("Sovereign Chronicle exported to %s." % CHRONICLE_EXPORT_PATH)
	_lbl_export_status.text = "Exported Chronicle (.md) to %s" % CHRONICLE_EXPORT_PATH
	_lbl_export_status.visible = true
	_render_chronicle_view()
	AudioManager.play_sfx("wax-seal")

func _show_card(card: Dictionary) -> void:
	var title_str: String = str(card.get("title", ""))
	var keys_str: String = str(card.get("keys", ""))
	_lbl_folio_title.text = title_str.to_upper()
	_lbl_folio_meta.text = "RECORD CLASS: %s  ·  BLACKTHORNE ROYAL ARCHIVE" % str(card.get("type", "Lore")).to_upper()
	_lbl_folio_body.text = str(card.get("entry", ""))

	var art_match: Dictionary = _find_matching_canonical_art(title_str, keys_str)
	_set_folio_art(str(art_match.get("art_path", "")), str(art_match.get("caption", "")))

func _find_matching_canonical_art(card_title: String, card_keys: String) -> Dictionary:
	var t_low: String = card_title.to_lower()
	var hay_low: String = ("%s %s" % [card_title, card_keys]).to_lower()
	var best_path: String = ""
	var best_caption: String = ""
	var best_score: int = 0

	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		var cname: String = str(ch.get("name", "")).strip_edges()
		var art_p: String = str(ch.get("artPath", "")).strip_edges()
		if cname.length() < 5 or art_p.is_empty():
			continue
		var cname_low: String = cname.to_lower()
		var score: int = 0
		if t_low.begins_with(cname_low):
			score = cname_low.length() + 40
		elif t_low.contains(cname_low):
			score = cname_low.length() + 20
		elif hay_low.contains(cname_low):
			score = cname_low.length()
		if score > best_score and _art_file_exists(art_p):
			best_score = score
			best_path = art_p
			best_caption = "%s · %s" % [cname, Vault.get_polity_name(str(ch.get("polityId", "")))]

	for s_v: Variant in Vault.settlements:
		var s: Dictionary = s_v as Dictionary
		var sname: String = str(s.get("name", "")).strip_edges()
		var art_p: String = str(s.get("artPath", "")).strip_edges()
		if sname.length() < 5 or art_p.is_empty():
			continue
		var sname_low: String = sname.to_lower()
		var score: int = 0
		if t_low.begins_with(sname_low):
			score = sname_low.length() + 35
		elif t_low.contains(sname_low):
			score = sname_low.length() + 18
		if score > best_score and _art_file_exists(art_p):
			best_score = score
			best_path = art_p
			best_caption = "%s · %s" % [sname, Vault.get_polity_name(str(s.get("polityId", "")))]

	return {
		"art_path": best_path,
		"caption": best_caption
	}

func _art_file_exists(rel_path: String) -> bool:
	var abs_p: String = Vault.resolve_repo_asset(rel_path)
	if FileAccess.file_exists(abs_p) and not abs_p.to_lower().ends_with(".svg"):
		return true
	if abs_p.ends_with(".svg"):
		var alt: String = abs_p.substr(0, abs_p.length() - 4) + ".webp"
		return FileAccess.file_exists(alt)
	return false

func _set_folio_art(rel_path: String, caption: String) -> void:
	if rel_path.is_empty() or not _art_file_exists(rel_path):
		_folio_art_frame.visible = false
		_folio_art_rect.texture = null
		return
	var tex: Texture2D = Vault.load_art_texture(rel_path)
	if tex == null:
		_folio_art_frame.visible = false
		return
	_folio_art_rect.texture = tex
	_folio_art_caption.text = caption.to_upper()
	_folio_art_frame.visible = true

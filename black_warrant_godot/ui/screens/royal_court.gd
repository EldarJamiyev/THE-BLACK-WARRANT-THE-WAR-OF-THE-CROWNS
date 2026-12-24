class_name RoyalCourtScreen
extends HBoxContainer
## RoyalCourtScreen — Aristocratic 3-Column Sovereign Court:
## Left: Search + Polity Filter Strip (All/Garamov/Valedorn/Foreign) + Full 127-Person Scroll Roster
## Center: Responsive 3:4 Portrait + Title + Home Seat + Live Trust/Standing Badge + 2-Page Dossier CTA
## Right: Watermarked Aged Vellum Standing, Quick-Parley Chips, Sovereign Audience Actions & Candlelit Parley Chamber.

signal dossier_book_requested(character: Dictionary)

var _search: LineEdit
var _roster_scroll: ScrollContainer
var _list_vb: VBoxContainer
var _lbl_roster_count: Label
var _filter_buttons: Dictionary = {}
var _active_polity_filter: String = "all"

var _portrait_rect: TextureRect
var _lbl_name: Label
var _lbl_title: Label
var _lbl_polity: Label
var _lbl_seat: Label
var _lbl_trust_val: Label
var _trust_bar: ProgressBar

var _stats_hb: HBoxContainer
var _parley_log: RichTextLabel
var _parley_input: LineEdit
var _active_char: Dictionary = {}
var _row_buttons: Dictionary = {}
var _row_art_paths: Dictionary = {}
var _row_loaded: Dictionary = {}
var _local_trust_fallback: Dictionary = {}

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 16)
	_build_columns()
	_select_polity_filter("all")
	if not Vault.characters.is_empty():
		select_character(Vault.characters[0] as Dictionary)

func _build_columns() -> void:
	# 1. Left Column (282px): Search + Polity Filter Strip + Full 127-Person Scroll Roster
	var col_l := VBoxContainer.new()
	col_l.custom_minimum_size = Vector2(282, 0)
	col_l.add_theme_constant_override("separation", 8)
	add_child(col_l)

	_search = LineEdit.new()
	_search.placeholder_text = "Search 127 persons..."
	_search.text_changed.connect(func(_q: String) -> void: _populate_list())
	col_l.add_child(_search)

	# Polity Filter Strip: All | Garamov | Valedorn | Foreign
	var filter_hb := HBoxContainer.new()
	filter_hb.add_theme_constant_override("separation", 4)
	col_l.add_child(filter_hb)
	for spec: Array in [
		["All", "all"],
		["Garamov", "garamov"],
		["Valedorn", "valedorn"],
		["Foreign", "foreign"]
	]:
		var fb := Button.new()
		fb.text = str(spec[0])
		fb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		fb.add_theme_font_size_override("font_size", 11)
		var fid: String = str(spec[1])
		fb.pressed.connect(func() -> void: _select_polity_filter(fid))
		filter_hb.add_child(fb)
		_filter_buttons[fid] = fb

	_lbl_roster_count = Label.new()
	UITokens.style_mono_label(_lbl_roster_count, 11, UITokens.IVORY_MUTED)
	col_l.add_child(_lbl_roster_count)

	_roster_scroll = ScrollContainer.new()
	_roster_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_roster_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col_l.add_child(_roster_scroll)
	var vbar: VScrollBar = _roster_scroll.get_v_scroll_bar()
	if vbar != null:
		vbar.value_changed.connect(func(_val: float) -> void: _load_visible_row_thumbnails())

	_list_vb = VBoxContainer.new()
	_list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_vb.add_theme_constant_override("separation", 6)
	_roster_scroll.add_child(_list_vb)

	# 2. Center Column (302px): Responsive 3:4 Portrait + Title + Seat + Trust Badge + Dossier CTA + Crest
	var col_c := VBoxContainer.new()
	col_c.custom_minimum_size = Vector2(302, 0)
	col_c.add_theme_constant_override("separation", 7)
	add_child(col_c)

	var p_frame := PanelContainer.new()
	p_frame.custom_minimum_size = Vector2(260, 210)
	p_frame.size_flags_vertical = Control.SIZE_EXPAND_FILL
	p_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
	col_c.add_child(p_frame)

	_portrait_rect = TextureRect.new()
	_portrait_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_portrait_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	p_frame.add_child(_portrait_rect)

	_lbl_name = Label.new()
	_lbl_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_name.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(_lbl_name, 22, UITokens.BRASS_BRIGHT)
	col_c.add_child(_lbl_name)

	_lbl_title = Label.new()
	_lbl_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_title.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_title, 12, UITokens.IVORY_MUTED, true)
	col_c.add_child(_lbl_title)

	_lbl_polity = Label.new()
	_lbl_polity.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_ui_label(_lbl_polity, 11, UITokens.BRASS)
	col_c.add_child(_lbl_polity)

	_lbl_seat = Label.new()
	_lbl_seat.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_ui_label(_lbl_seat, 11, UITokens.IVORY_MUTED)
	col_c.add_child(_lbl_seat)

	# Live Trust / Standing Badge Card
	var trust_panel := PanelContainer.new()
	trust_panel.add_theme_stylebox_override("panel", UITokens.make_chip_style())
	col_c.add_child(trust_panel)

	var trust_vb := VBoxContainer.new()
	trust_vb.add_theme_constant_override("separation", 4)
	trust_panel.add_child(trust_vb)

	_lbl_trust_val = Label.new()
	_lbl_trust_val.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_mono_label(_lbl_trust_val, 11, UITokens.BRASS_BRIGHT)
	trust_vb.add_child(_lbl_trust_val)

	_trust_bar = UITokens.make_brass_progress_bar(60.0)
	_trust_bar.custom_minimum_size = Vector2(120, 8)
	trust_vb.add_child(_trust_bar)

	var btn_dossier := Button.new()
	btn_dossier.text = "Read Dossier Summary"
	btn_dossier.custom_minimum_size = Vector2(0, 36)
	btn_dossier.pressed.connect(func() -> void:
		if not _active_char.is_empty():
			dossier_book_requested.emit(_active_char)
	)
	col_c.add_child(btn_dossier)

	var crest_wm := TextureRect.new()
	crest_wm.texture = UITokens.icon("eagle_watermark")
	crest_wm.custom_minimum_size = Vector2(56, 56)
	crest_wm.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest_wm.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	crest_wm.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	crest_wm.size_flags_vertical = Control.SIZE_SHRINK_END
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

	# Subtle Double-Headed Eagle Watermark centered behind Parley text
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
	rv.add_theme_constant_override("separation", 10)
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
	_parley_log.scroll_following = true
	_parley_log.add_theme_font_override("normal_font", UITokens.font_serif())
	_parley_log.add_theme_font_size_override("normal_font_size", 15)
	_parley_log.add_theme_color_override("default_color", UITokens.INK_DARK)
	rv.add_child(_parley_log)

	# Quick-Parley Topic Chips + Sovereign Audience Actions (Responsive HFlow)
	var actions_flow := HFlowContainer.new()
	actions_flow.add_theme_constant_override("h_separation", 6)
	actions_flow.add_theme_constant_override("v_separation", 6)
	rv.add_child(actions_flow)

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
		actions_flow.add_child(tb)

	# Interactive Sovereign Audience Action 1: Grant Royal Favor (-250 SM · +10 Trust)
	var btn_favor := Button.new()
	btn_favor.text = "Grant Royal Favor (-250 SM · +10 Trust)"
	btn_favor.add_theme_font_size_override("font_size", 11)
	btn_favor.add_theme_stylebox_override("normal", UITokens.make_brass_primary_style())
	btn_favor.add_theme_color_override("font_color", UITokens.IVORY)
	btn_favor.pressed.connect(_on_grant_royal_favor)
	actions_flow.add_child(btn_favor)

	# Interactive Sovereign Audience Action 2: Share Frontier Brief (+4 Trust)
	var btn_brief := Button.new()
	btn_brief.text = "Share Frontier Brief (+4 Trust)"
	btn_brief.add_theme_font_size_override("font_size", 11)
	btn_brief.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK, UITokens.BRASS, 1))
	btn_brief.add_theme_color_override("font_color", UITokens.IVORY)
	btn_brief.pressed.connect(_on_share_frontier_brief)
	actions_flow.add_child(btn_brief)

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

func _select_polity_filter(fid: String) -> void:
	_active_polity_filter = fid
	for k: String in _filter_buttons.keys():
		var b: Button = _filter_buttons[k] as Button
		if k == fid:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	_populate_list()

func _matches_polity_filter(polity_id: String) -> bool:
	match _active_polity_filter:
		"garamov":
			return polity_id == "garamov_domain"
		"valedorn":
			return polity_id == "valedorn"
		"foreign":
			return polity_id != "garamov_domain" and polity_id != "valedorn"
		_:
			return true

func _populate_list() -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()
	_row_buttons.clear()
	_row_art_paths.clear()
	_row_loaded.clear()

	var q: String = _search.text.strip_edges().to_lower()
	var placeholder_icon: Texture2D = UITokens.icon("characters")
	var shown: int = 0
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		var cid: String = str(ch.get("id", ""))
		var cname: String = str(ch.get("name", ""))
		var pol_id: String = str(ch.get("polityId", ""))
		if not _matches_polity_filter(pol_id):
			continue
		var role: String = str(ch.get("role", "")).replace("_", " ").capitalize()
		var pol_name: String = Vault.get_polity_name(pol_id)
		if not q.is_empty():
			var hay: String = ("%s %s %s" % [cname, role, pol_name]).to_lower()
			if not hay.contains(q):
				continue
		var row_btn := Button.new()
		row_btn.custom_minimum_size = Vector2(0, 50)
		row_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		row_btn.text = "  %s\n  %s" % [cname, role]
		row_btn.add_theme_font_size_override("font_size", 12)
		row_btn.icon = placeholder_icon
		row_btn.expand_icon = true
		var art_p: String = str(ch.get("artPath", ""))
		_row_art_paths[cid] = art_p
		_row_loaded[cid] = false
		row_btn.pressed.connect(func() -> void: select_character(ch))
		_list_vb.add_child(row_btn)
		_row_buttons[cid] = row_btn
		shown += 1
		if shown >= 127:
			break

	_lbl_roster_count.text = "Showing %d of %d canonical persons" % [shown, Vault.characters.size()]
	_roster_scroll.scroll_vertical = 0
	_refresh_active_row_highlight()
	call_deferred("_load_visible_row_thumbnails")

func _load_visible_row_thumbnails() -> void:
	if not is_instance_valid(_roster_scroll) or not is_instance_valid(_list_vb):
		return
	var scroll_y: float = float(_roster_scroll.scroll_vertical)
	var view_h: float = maxf(480.0, _roster_scroll.size.y)
	var row_stride: float = 56.0
	var min_idx: int = maxi(0, int(floor(scroll_y / row_stride)) - 4)
	var max_idx: int = int(ceil((scroll_y + view_h) / row_stride)) + 6
	var children: Array[Node] = _list_vb.get_children()
	var upper: int = mini(children.size() - 1, max_idx)
	var idx: int = 0
	for cid: String in _row_buttons.keys():
		if idx >= min_idx and idx <= upper:
			if not bool(_row_loaded.get(cid, false)):
				var b: Button = _row_buttons[cid] as Button
				var art_p: String = str(_row_art_paths.get(cid, ""))
				if is_instance_valid(b) and not art_p.is_empty():
					var tex: Texture2D = Vault.load_art_texture(art_p)
					if tex != null:
						b.icon = tex
				_row_loaded[cid] = true
		idx += 1

func _refresh_active_row_highlight() -> void:
	var active_id: String = str(_active_char.get("id", ""))
	for cid: String in _row_buttons.keys():
		var b: Button = _row_buttons[cid] as Button
		if not is_instance_valid(b):
			continue
		if cid == active_id:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_slate_card_style())

func select_character(ch: Dictionary) -> void:
	_active_char = ch
	_refresh_active_row_highlight()

	var cname: String = str(ch.get("name", ""))
	var loc_id: String = str(ch.get("locationId", "blackthorne_keep")).strip_edges()
	if loc_id.is_empty():
		loc_id = "blackthorne_keep"
	var seat_d: Dictionary = Vault.settlements_by_id.get(loc_id, {}) as Dictionary
	var seat_name: String = str(seat_d.get("name", loc_id.replace("_", " ").capitalize()))

	_lbl_name.text = cname.to_upper()
	_lbl_title.text = str(ch.get("title", ch.get("role", "")))
	_lbl_polity.text = Vault.get_polity_name(str(ch.get("polityId", ""))).to_upper()
	_lbl_seat.text = "Home Seat: %s" % seat_name
	_portrait_rect.texture = Vault.load_art_texture(str(ch.get("artPath", "")))
	_refresh_trust_badge()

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

func _get_character_trust(ch: Dictionary) -> int:
	var cid: String = str(ch.get("id", ""))
	if cid == "eldar_garamov":
		return 100
	if CampaignState.has_method("get_character_trust"):
		var raw: Variant = CampaignState.call("get_character_trust", cid)
		if typeof(raw) == TYPE_INT or typeof(raw) == TYPE_FLOAT:
			return clampi(int(raw), 0, 100)
	if _local_trust_fallback.has(cid):
		return clampi(int(_local_trust_fallback[cid]), 0, 100)
	var pol_id: String = str(ch.get("polityId", ""))
	if pol_id == "garamov_domain":
		return 82 if bool(ch.get("atBlackthorneDay1", false)) else 74
	if pol_id == "valedorn":
		return 56
	if pol_id == "hollow_crown":
		return 25
	return 50

func _apply_trust_delta(ch: Dictionary, delta: int) -> int:
	var cid: String = str(ch.get("id", ""))
	if CampaignState.has_method("adjust_character_trust"):
		CampaignState.call("adjust_character_trust", cid, delta)
	else:
		var cur: int = _get_character_trust(ch)
		_local_trust_fallback[cid] = clampi(cur + delta, 0, 100)
	var updated: int = _get_character_trust(ch)
	_refresh_trust_badge()
	return updated

func _refresh_trust_badge() -> void:
	if _active_char.is_empty():
		return
	var is_eldar: bool = str(_active_char.get("id", "")) == "eldar_garamov"
	var tval: int = _get_character_trust(_active_char)
	var tier: String = "Sovereign" if is_eldar else ("Unshakable" if tval >= 85 else ("Steadfast" if tval >= 70 else ("Cordial" if tval >= 55 else ("Guarded" if tval >= 40 else "Wary"))))
	_lbl_trust_val.text = "STANDING: %s · %d/100" % [tier.to_upper(), tval]
	_trust_bar.value = float(tval)

func _on_grant_royal_favor() -> void:
	if _active_char.is_empty():
		return
	var cid: String = str(_active_char.get("id", ""))
	var cname: String = str(_active_char.get("name", "Councilor"))
	var pol_name: String = Vault.get_polity_name(str(_active_char.get("polityId", "")))
	if cid == "eldar_garamov":
		_parley_log.text += "\n\n[Royal Treasury] Grand Duke Eldar Garamov commands the treasury directly; bestow royal favors upon officers, councillors, or foreign envoys."
		return
	if CampaignState.treasury_sm < 250:
		_parley_log.text += "\n\n[Royal Treasury] Insufficient silver marks (%s SM available; 250 SM required to seal a Royal Favor)." % UITokens.format_int(CampaignState.treasury_sm)
		return
	CampaignState.treasury_sm -= 250
	var new_trust: int = _apply_trust_delta(_active_char, 10)
	CampaignState.add_chronicle("Royal Favor sealed for %s (%s): -250 SM, standing raised to %d/100." % [cname, pol_name, new_trust])
	CampaignState.state_changed.emit()
	_parley_log.text += "\n\n[Sovereign Decree — Royal Favor · -250 SM]\n%s accepts the stamped Garamov silver writ with measured gravity: \"Your Sovereign Highness honors my house by deed and ledger alike. Word of Blackthorne's keeping will not be forgotten.\" (Standing: %d/100)" % [cname, new_trust]
	AudioManager.play_sfx("wax-seal")

func _on_share_frontier_brief() -> void:
	if _active_char.is_empty():
		return
	var cid: String = str(_active_char.get("id", ""))
	var cname: String = str(_active_char.get("name", "Councilor"))
	var pol_id: String = str(_active_char.get("polityId", ""))
	if cid == "eldar_garamov":
		_parley_log.text += "\n\n[Great Survey Ledger] Grand Duke Eldar Garamov already holds the master 565 km frontier survey at Blackthorne Keep; share frontier briefs with councillors or foreign envoys."
		return
	var new_trust: int = _apply_trust_delta(_active_char, 4)
	CampaignState.add_chronicle("Shared audited frontier watch brief with %s (standing now %d/100)." % [cname, new_trust])
	CampaignState.state_changed.emit()
	var reaction: String = ""
	if pol_id == "garamov_domain":
		reaction = "%s reviews the 31 watch-station tallies and winter grain margins: \"Clear accounts keep the 565-kilometer frontier steady, Your Sovereign Highness. Our posts will hold to the letter of the survey.\"" % cname
	else:
		reaction = "%s studies the sealed northern pass summary with sober respect: \"Few courts share verified numbers instead of boasts. Your Sovereign Highness speaks with the discipline of Blackthorne Keep.\"" % cname
	_parley_log.text += "\n\n[Sovereign Decree — Frontier Brief · +4 Trust]\n%s (Standing: %d/100)" % [reaction, new_trust]
	AudioManager.play_sfx("parchment-unfold")

func _send_parley() -> void:
	var txt: String = _parley_input.text.strip_edges()
	if txt.is_empty() or _active_char.is_empty():
		return
	_parley_input.text = ""
	var reply: String = CampaignState.generate_offline_parley_reply(_active_char, txt)
	_parley_log.text += "\n\nEldar Garamov: \"%s\"\n%s" % [txt, reply]
	AudioManager.play_sfx("parchment-unfold")

class_name RoyalCourtScreen
extends HBoxContainer
## RoyalCourtScreen — Aristocratic 3-Column Sovereign Court matching dossiers.jpeg:
## Left: Faction Filter Pills + Full Canonical Searchable Roster (with Ellipsis Clamping)
## Center: Gold-Framed 3:4 Portrait + Status Pill + Eagle Crest + 2-Page Dossier Book CTA
## Right: Tactile Watermarked Aged Vellum Parley Chamber + Traits/Loyalty/Hooks Grid (Zero Dead Space!).

class TrustStandingRing extends Control:
	var standing: float = 0.0

	func set_standing(value: int) -> void:
		standing = clampf(float(value) / 100.0, 0.0, 1.0)
		queue_redraw()

	func _draw() -> void:
		var centre: Vector2 = size * 0.5
		var radius: float = minf(size.x, size.y) * 0.5 - 4.0
		if radius <= 0.0:
			return
		draw_arc(centre, radius, 0.0, TAU, 40, Color(0.10, 0.09, 0.07, 0.92), 4.0, true)
		if standing > 0.0:
			draw_arc(centre, radius, -PI * 0.5, -PI * 0.5 + TAU * standing, 40, Color("#C5A059"), 4.0, true)

signal dossier_book_requested(character: Dictionary)

var _search: LineEdit
var _list_vb: VBoxContainer
var _filter_buttons: Dictionary = {}
var _active_filter: String = "all"
var _portrait_rect: TextureRect
var _trust_ring: Control
var _lbl_name: Label
var _lbl_title: Label
var _lbl_polity: Label
var _lbl_status: Label
var _stats_hb: GridContainer
var _stats_explain_btn: Button
var _stats_explain_box: PanelContainer
var _stats_explain_lbl: Label
var _parley_log: RichTextLabel
var _traits_box: PanelContainer
var _lbl_traits: Label
var _lbl_loyalty: Label
var _parley_input: LineEdit
var _active_char: Dictionary = {}
var _row_buttons: Dictionary = {}
var _pending_icon_queue: Array[Dictionary] = []
var _roster_scroll: ScrollContainer = null
var initial_focus_id: String = ""
var _style_row_normal: StyleBoxFlat = null
var _style_row_selected: StyleBoxFlat = null
var _highlighted_cid: String = ""
var _btn_dossier: Button = null
var _btn_spar: Button = null
var _topic_buttons: Array[Button] = []
var _topic_bar: HFlowContainer = null
var _input_bar: HBoxContainer = null
var _btn_favor: Button = null
var _parley_exchange_count: int = 0
var _last_parley_msec: int = -1
var _last_parley_sig: String = ""

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 18)
	_style_row_normal = UITokens.make_slate_card_style()
	_style_row_selected = UITokens.make_crimson_button_style()
	_build_columns()
	_select_filter("all")
	if not initial_focus_id.is_empty():
		select_by_id(initial_focus_id)
	elif not Vault.characters.is_empty():
		select_character(Vault.characters[0] as Dictionary)

func _build_columns() -> void:
	# 1. Left Column (292px): Faction Filter Pills + Search + Canonical Roster
	var col_l := VBoxContainer.new()
	col_l.custom_minimum_size = Vector2(292, 0)
	col_l.add_theme_constant_override("separation", 7)
	add_child(col_l)

	var filt_hb := HBoxContainer.new()
	filt_hb.add_theme_constant_override("separation", 4)
	col_l.add_child(filt_hb)
	for fspec: Array in [["All", "all"], ["Family", "garamov_family"], ["Garamov", "garamov_domain"], ["Valedorn", "valedorn"], ["Foreign", "foreign"]]:
		var fb := Button.new()
		fb.text = str(fspec[0])
		fb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		fb.add_theme_font_size_override("font_size", 12)
		var fid: String = str(fspec[1])
		fb.pressed.connect(func() -> void: _select_filter(fid))
		filt_hb.add_child(fb)
		_filter_buttons[fid] = fb

	_search = LineEdit.new()
	_search.placeholder_text = "Search canonical persons..."
	_search.text_changed.connect(_populate_list)
	col_l.add_child(_search)

	_roster_scroll = ScrollContainer.new()
	_roster_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_l.add_child(_roster_scroll)

	_list_vb = VBoxContainer.new()
	_list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_list_vb.add_theme_constant_override("separation", 6)
	_roster_scroll.add_child(_list_vb)

	# 2. Center Column (316px): Gold-Framed 3:4 Portrait + Live Status + Dossier Book CTA + Eagle Crest
	var col_c := VBoxContainer.new()
	col_c.custom_minimum_size = Vector2(316, 0)
	col_c.add_theme_constant_override("separation", 8)
	add_child(col_c)

	var p_frame := PanelContainer.new()
	p_frame.custom_minimum_size = Vector2(316, 376)
	var pf_sb := UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS_BRIGHT, 2)
	pf_sb.shadow_color = Color(0.83, 0.68, 0.22, 0.24)
	pf_sb.shadow_size = 10
	p_frame.add_theme_stylebox_override("panel", pf_sb)
	col_c.add_child(p_frame)

	_portrait_rect = TextureRect.new()
	_portrait_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_portrait_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	p_frame.add_child(_portrait_rect)
	# A small live trust ring keeps the portrait drawer's standing readout visible
	# at a glance. The numeric value remains adjacent for keyboard and screen-reader use.
	_trust_ring = TrustStandingRing.new()
	_trust_ring.name = "TrustStandingRing"
	_trust_ring.custom_minimum_size = Vector2(48, 48)
	_trust_ring.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	_trust_ring.offset_left = -58
	_trust_ring.offset_top = -58
	_trust_ring.offset_right = -8
	_trust_ring.offset_bottom = -8
	_trust_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_trust_ring.tooltip_text = "Recorded campaign trust. Editorial aptitudes are not campaign statistics."
	p_frame.add_child(_trust_ring)

	_lbl_name = Label.new()
	_lbl_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_display_label(_lbl_name, 23, UITokens.BRASS_BRIGHT)
	col_c.add_child(_lbl_name)

	_lbl_title = Label.new()
	_lbl_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_title.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_title, 13, UITokens.IVORY, true)
	col_c.add_child(_lbl_title)

	_lbl_polity = Label.new()
	_lbl_polity.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_ui_label(_lbl_polity, 12, UITokens.BRASS)
	col_c.add_child(_lbl_polity)

	_lbl_status = Label.new()
	_lbl_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_mono_label(_lbl_status, 12, UITokens.STATUS_READY)
	col_c.add_child(_lbl_status)

	_btn_dossier = Button.new()
	_btn_dossier.text = "Open Illuminated 2-Page Dossier"
	_btn_dossier.custom_minimum_size = Vector2(0, 40)
	UITokens.apply_gold_cta_style(_btn_dossier)
	_btn_dossier.add_theme_font_size_override("font_size", 14)
	_btn_dossier.pressed.connect(func() -> void:
		if not _active_char.is_empty():
			dossier_book_requested.emit(_active_char)
	)
	col_c.add_child(_btn_dossier)

	_btn_spar = Button.new()
	_btn_spar.text = "Challenge to 1v1 Honor Spar"
	_btn_spar.custom_minimum_size = Vector2(0, 38)
	_btn_spar.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	_btn_spar.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
	_btn_spar.add_theme_color_override("font_color", Color("#FFF8EA"))
	_btn_spar.add_theme_color_override("font_hover_color", Color("#FFFDF5"))
	_btn_spar.add_theme_font_size_override("font_size", 13)
	_btn_spar.visible = false
	_btn_spar.pressed.connect(func() -> void:
		if _active_char.is_empty():
			return
		var scid: String = str(_active_char.get("id", ""))
		var scname: String = str(_active_char.get("name", "Challenger"))
		var sglb: String = Vault.get_character_glb(scid)
		if not sglb.is_empty():
			Events.duel_requested.emit({
				"opponent_id": scid,
				"opponent_name": scname,
				"opponent_glb": sglb,
				"is_spar": true,
				"party_id": "",
				"opponent_hp": 150.0
			})
	)
	col_c.add_child(_btn_spar)

	var crest_wm := TextureRect.new()
	crest_wm.texture = UITokens.icon("eagle_watermark")
	crest_wm.custom_minimum_size = Vector2(96, 96)
	crest_wm.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest_wm.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	crest_wm.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	crest_wm.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_c.add_child(crest_wm)

	# 3. Right Column (Expand): Watermarked Aged Vellum Parley Chamber + Lower Traits/Standing Grid
	var col_r := PanelContainer.new()
	col_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	col_r.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_r.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(col_r)

	var overlay_root := Control.new()
	overlay_root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	overlay_root.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col_r.add_child(overlay_root)

	overlay_root.add_child(UITokens.make_grain_overlay(0.045))

	var wm := TextureRect.new()
	wm.texture = UITokens.icon("eagle_watermark")
	wm.set_anchors_preset(Control.PRESET_CENTER)
	wm.offset_left = -120
	wm.offset_right = 120
	wm.offset_top = -80
	wm.offset_bottom = 160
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

	var stats_note := Label.new()
	stats_note.text = "EVIDENCE-CALIBRATED EDITORIAL APTITUDE · NOT CANON ABILITY, TRUST, OR A CAMPAIGN ATTRIBUTE"
	stats_note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(stats_note, 10, UITokens.INK_MUTED)
	rv.add_child(stats_note)

	_stats_hb = GridContainer.new()
	_stats_hb.columns = 4
	_stats_hb.add_theme_constant_override("h_separation", 8)
	_stats_hb.add_theme_constant_override("v_separation", 8)
	rv.add_child(_stats_hb)

	_stats_explain_btn = Button.new()
	_stats_explain_btn.text = "WHY THESE EIGHT RATINGS?"
	_stats_explain_btn.toggle_mode = true
	_stats_explain_btn.custom_minimum_size = Vector2(0, 30)
	_stats_explain_btn.toggled.connect(_set_stats_explanation_visible)
	rv.add_child(_stats_explain_btn)

	_stats_explain_box = PanelContainer.new()
	_stats_explain_box.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	_stats_explain_box.custom_minimum_size = Vector2(0, 188)
	_stats_explain_box.visible = false
	rv.add_child(_stats_explain_box)
	var stats_explain_scroll := ScrollContainer.new()
	stats_explain_scroll.custom_minimum_size = Vector2(0, 176)
	stats_explain_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	stats_explain_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	_stats_explain_box.add_child(stats_explain_scroll)
	_stats_explain_lbl = Label.new()
	_stats_explain_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	_stats_explain_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_stats_explain_lbl.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_stats_explain_lbl.custom_minimum_size = Vector2(0, 0)
	UITokens.style_serif_label(_stats_explain_lbl, 11, UITokens.INK_DARK)
	stats_explain_scroll.add_child(_stats_explain_lbl)

	_parley_log = RichTextLabel.new()
	_parley_log.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_parley_log.bbcode_enabled = false
	_parley_log.scroll_active = true
	_parley_log.scroll_following = true
	_parley_log.add_theme_font_override("normal_font", UITokens.font_serif())
	_parley_log.add_theme_font_size_override("normal_font_size", 15)
	_parley_log.add_theme_color_override("default_color", UITokens.INK_DARK)
	rv.add_child(_parley_log)

	# Structured Lower-Right Dossier Grid: Personal Traits, House Loyalty & Active Hooks (Zero Empty Whitespace — Fix #83!)
	_traits_box = PanelContainer.new()
	_traits_box.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	rv.add_child(_traits_box)

	var thb := HBoxContainer.new()
	thb.add_theme_constant_override("separation", 16)
	_traits_box.add_child(thb)

	var tv_l := VBoxContainer.new()
	tv_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tv_l.add_theme_constant_override("separation", 3)
	thb.add_child(tv_l)
	var th_l := Label.new()
	th_l.text = "OFFICE & SPECIALISMS"
	UITokens.style_display_label(th_l, 12, UITokens.INK_DARK)
	tv_l.add_child(th_l)
	_lbl_traits = Label.new()
	_lbl_traits.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_traits, 13, UITokens.INK_DARK)
	tv_l.add_child(_lbl_traits)

	var tv_r := VBoxContainer.new()
	tv_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tv_r.add_theme_constant_override("separation", 3)
	thb.add_child(tv_r)
	var th_r := Label.new()
	th_r.text = "HOUSE LOYALTY & ACTIVE HOOKS"
	UITokens.style_display_label(th_r, 12, UITokens.INK_DARK)
	tv_r.add_child(th_r)
	_lbl_loyalty = Label.new()
	_lbl_loyalty.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_lbl_loyalty, 13, UITokens.INK_DARK)
	tv_r.add_child(_lbl_loyalty)

	# 1-Click Canonical Quick-Parley Topic Chips with High-Contrast Dark-Oak & Hammered-Brass Styling
	_topic_bar = HFlowContainer.new()
	_topic_bar.custom_minimum_size = Vector2(0, 38)
	_topic_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_topic_bar.add_theme_constant_override("h_separation", 8)
	_topic_bar.add_theme_constant_override("v_separation", 6)
	rv.add_child(_topic_bar)
	for topic: Array in [
		["Winter Grain", "Report our winter grain reserves and convoy security.", "winter_grain"],
		["High Throne", "Where stand the Seven Electors of Valedorn?", "high_throne"],
		["Deep Reach", "Report on Korvin Varga and the five Deep Reach strata.", "deep_reach"],
		["Black Banner", "Assess readiness of the Black Banner and 31 watch stations.", "black_banner"],
		["Office", "State your exact responsibility and what you cannot authorize.", "jurisdiction"],
		["Household", "Discuss protocol, literary companionship and the practical work behind a reception.", "household_story"],
		["Academy", "Discuss instruction, examination and Darian's supervised lessons.", "academy_lesson"]
	]:
		var tb := Button.new()
		tb.text = str(topic[0])
		tb.focus_mode = Control.FOCUS_ALL
		tb.custom_minimum_size = Vector2(108, 34)
		tb.add_theme_font_size_override("font_size", 13)
		tb.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
		tb.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.24, 0.19, 0.14, 0.98), UITokens.BRASS_BRIGHT, 1))
		tb.add_theme_stylebox_override("pressed", UITokens.make_crimson_button_style())
		tb.add_theme_color_override("font_color", Color("#FFF6E0"))
		tb.add_theme_color_override("font_hover_color", UITokens.BRASS_BRIGHT)
		tb.add_theme_color_override("font_pressed_color", Color("#FFFFFF"))
		var q_line: String = str(topic[1])
		var t_key: String = str(topic[2])
		tb.tooltip_text = "Discuss %s with the selected courtier. Press Enter to send." % str(topic[0])
		tb.pressed.connect(func() -> void:
			_send_parley_line(q_line, t_key)
		)
		_topic_bar.add_child(tb)
		_topic_buttons.append(tb)

	_btn_favor = Button.new()
	_btn_favor.text = "Royal Favor (-250 SM)"
	_btn_favor.focus_mode = Control.FOCUS_ALL
	_btn_favor.custom_minimum_size = Vector2(158, 34)
	_btn_favor.add_theme_font_size_override("font_size", 13)
	_btn_favor.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	_btn_favor.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	_btn_favor.add_theme_color_override("font_color", Color("#FFF8EA"))
	_btn_favor.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	_btn_favor.pressed.connect(_grant_royal_favor)
	_topic_bar.add_child(_btn_favor)

	_input_bar = HBoxContainer.new()
	_input_bar.add_theme_constant_override("separation", 8)
	rv.add_child(_input_bar)

	_parley_input = LineEdit.new()
	_parley_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_parley_input.placeholder_text = "Speak as Grand Duke Eldar Garamov..."
	_parley_input.text_submitted.connect(func(_t: String) -> void: _send_parley())
	_input_bar.add_child(_parley_input)

	var b_say := Button.new()
	b_say.text = "Speak"
	b_say.focus_mode = Control.FOCUS_ALL
	b_say.custom_minimum_size = Vector2(96, 40)
	b_say.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_say.pressed.connect(_send_parley)
	_input_bar.add_child(b_say)

func _select_filter(fid: String) -> void:
	_active_filter = fid
	for k: String in _filter_buttons.keys():
		var b: Button = _filter_buttons[k] as Button
		if k == fid:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_MUTED, 1))
	_populate_list(_search.text if _search != null else "")

func _populate_list(query: String) -> void:
	for c: Node in _list_vb.get_children():
		c.queue_free()
	_row_buttons.clear()
	_pending_icon_queue.clear()
	var q: String = query.strip_edges().to_lower()
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		if bool(ch.get("hiddenUntilEvidence", false)) and not bool(CampaignState.six_character_cycle.get("warden_identity_known", false)):
			continue
		var cid: String = str(ch.get("id", ""))
		var cname: String = str(ch.get("name", ""))
		var pid: String = str(ch.get("polityId", ""))
		var role: String = str(ch.get("role", "")).replace("_", " ").capitalize()
		if _active_filter == "garamov_family" and str(ch.get("familyId", "")) != "roderan_elira_children":
			continue
		elif _active_filter == "garamov_domain" and pid != "garamov_domain":
			continue
		elif _active_filter == "valedorn" and pid != "valedorn":
			continue
		elif _active_filter == "foreign" and (pid == "garamov_domain" or pid == "valedorn"):
			continue
		if not q.is_empty() and not cname.to_lower().contains(q) and not role.to_lower().contains(q):
			continue
		var row_btn := Button.new()
		row_btn.custom_minimum_size = Vector2(0, 52)
		row_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		row_btn.clip_text = true
		row_btn.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		row_btn.text = "  %s\n  %s" % [cname, role]
		row_btn.add_theme_font_size_override("font_size", 13)
		row_btn.add_theme_stylebox_override("normal", _style_row_normal)
		row_btn.expand_icon = true
		row_btn.pressed.connect(func() -> void: select_character(ch))
		_list_vb.add_child(row_btn)
		_row_buttons[cid] = row_btn
		var art_p: String = str(ch.get("artPath", ""))
		if not art_p.is_empty():
			# Instant cached lookup if already loaded; otherwise lazy-load incrementally across frames (< 50 ms modal open!)
			if Vault._texture_cache.has(art_p):
				row_btn.icon = Vault._texture_cache[art_p] as Texture2D
			else:
				_pending_icon_queue.append({ "btn": row_btn, "path": art_p })
	_refresh_active_row_highlight()

func _process(_delta: float) -> void:
	# Hydrate up to 2 portrait thumbnails per frame so opening Royal Court never freezes the main thread
	if _pending_icon_queue.is_empty():
		return
	var budget: int = mini(2, _pending_icon_queue.size())
	for _i: int in range(budget):
		var item: Dictionary = _pending_icon_queue.pop_front() as Dictionary
		var btn_v: Variant = item.get("btn")
		if btn_v is Button and is_instance_valid(btn_v):
			var tex: Texture2D = Vault.load_art_texture(str(item.get("path", "")))
			if tex != null:
				(btn_v as Button).icon = tex

func _refresh_active_row_highlight() -> void:
	var active_id: String = str(_active_char.get("id", ""))
	if not _highlighted_cid.is_empty() and _row_buttons.has(_highlighted_cid):
		var prev_b: Button = _row_buttons[_highlighted_cid] as Button
		if is_instance_valid(prev_b):
			prev_b.add_theme_stylebox_override("normal", _style_row_normal)
	if not active_id.is_empty() and _row_buttons.has(active_id):
		var cur_b: Button = _row_buttons[active_id] as Button
		if is_instance_valid(cur_b):
			cur_b.add_theme_stylebox_override("normal", _style_row_selected)
	_highlighted_cid = active_id

func select_character(ch: Dictionary) -> void:
	if bool(ch.get("hiddenUntilEvidence", false)) and not bool(CampaignState.six_character_cycle.get("warden_identity_known", false)):
		return
	_active_char = ch
	_refresh_active_row_highlight()

	var cid: String = str(ch.get("id", ""))
	var cname: String = str(ch.get("name", ""))
	var loc_id: String = str(ch.get("locationId", "")).strip_edges()
	var loc_rec: Dictionary = Vault.settlements_by_id.get(loc_id, {}) as Dictionary if not loc_id.is_empty() else {}
	var loc_name: String = str(loc_rec.get("name", "Location Not Recorded"))
	var trust_val: int = int(CampaignState.call("get_character_trust", cid)) if CampaignState.has_method("get_character_trust") else (100 if cid == "eldar_garamov" else 72)

	_lbl_name.text = cname.to_upper()
	_lbl_title.text = str(ch.get("title", ch.get("role", "")))
	_lbl_polity.text = "%s · %s" % [Vault.get_polity_name(str(ch.get("polityId", ""))).to_upper(), loc_name.to_upper()]
	_lbl_status.text = "● AT %s  ·  TRUST %d/100" % [loc_name.to_upper(), trust_val]
	if _trust_ring != null:
		(_trust_ring as TrustStandingRing).set_standing(trust_val)
	_portrait_rect.texture = Vault.load_art_texture(str(ch.get("artPath", "")))

	for old: Node in _stats_hb.get_children():
		old.queue_free()
	var st: Dictionary = ch.get("dossierStats", ch.get("stats", {})) as Dictionary
	var rationales: Dictionary = ch.get("dossierStatsRationales", {}) as Dictionary
	var stat_defs: Array = [
		["HONOUR", int(st.get("honour", 50)), "court", "honour"],
		["COMMAND", int(st.get("command", 50)), "war_table", "command"],
		["MARTIAL", int(st.get("martial", 50)), "host", "martial"],
		["INTELLIGENCE", int(st.get("intelligence", 50)), "atlas", "intelligence"],
		["DIPLOMACY", int(st.get("diplomacy", 50)), "diplomacy", "diplomacy"],
		["INTRIGUE", int(st.get("intrigue", 50)), "chronicle", "intrigue"],
		["STEWARDSHIP", int(st.get("stewardship", 50)), "treasury", "stewardship"],
		["RESOLVE", int(st.get("resolve", 50)), "realm", "resolve"]
	]
	for sd: Variant in stat_defs:
		var arr: Array = sd as Array
		var stat_key: String = str(arr[3])
		var sb := StatBlock.new()
		_stats_hb.add_child(sb)
		sb.configure(str(arr[2]), str(arr[0]), "%d/100" % int(arr[1]), true)
		sb.tooltip_text = str(rationales.get(stat_key, "No individual evidence note is recorded for this aptitude."))
	_stats_explain_lbl.text = _build_stats_explanation_text(ch)
	_stats_explain_btn.button_pressed = false
	_set_stats_explanation_visible(false)

	# Populate Lower-Right Traits & Loyalty/Hooks Grid (Zero Dead Whitespace!)
	if cid == "eldar_garamov":
		_lbl_traits.text = "Peak-Human Sovereign (99/100) · Oath-Keeper · Master of the 565 km Frontier · Restorer of Blackthorne Keep"
		_lbl_loyalty.text = "Sworn Loyalty: 100/100 · Companions: Mortuus (Destrier) & Vargan (Wolf) · Formal Electoral Recognitions: %d/7" % CampaignState.electors_pledged
	else:
		var specialisms: Array = ch.get("specialisms", []) as Array
		_lbl_traits.text = " · ".join(specialisms) if not specialisms.is_empty() else str(ch.get("title", ch.get("role", "Recorded office")))
		_lbl_loyalty.text = "Campaign trust: %d/100 · Current seat: %s · Office: %s" % [trust_val, loc_name, str(ch.get("title", "Recorded office"))]

	var is_self: bool = (cid == "eldar_garamov")
	if _btn_spar != null:
		_btn_spar.visible = Vault.is_duelable_character(cid)
	if _topic_bar != null:
		_topic_bar.visible = not is_self
	if _input_bar != null:
		_input_bar.visible = not is_self
	_parley_exchange_count = 0
	var intro: String = CampaignState.generate_offline_parley_reply(ch, "")
	if is_self:
		_parley_log.text = "Sovereign Command Ledger — Grand Duke Eldar Garamov\n\n%s\n\n• Active Central Cadre: %d / %d Sworn Black Banner\n• Frontier Readiness: %d%% across 31 Watch Stations (565 km)\n• High Throne Formal Recognitions: %d / %d (4 Required by Law)\n• Treasury & Winter Stores: %s SM · %s t Grain\n• Select any councilor, Elector, or envoy in the roster to hold Candlelit Parley." % [
			intro, CampaignState.black_banner_active, CampaignState.black_banner_sworn,
			CampaignState.watch_station_readiness, CampaignState.electors_pledged, CampaignState.electors_total,
			UITokens.format_int(CampaignState.treasury_sm), UITokens.format_int(CampaignState.winter_grain_t)
		]
	else:
		_parley_log.text = "Audience Opened — %s\n\n%s" % [cname, intro]

func _build_stats_explanation_text(ch: Dictionary) -> String:
	var st: Dictionary = ch.get("dossierStats", ch.get("stats", {})) as Dictionary
	var rationales: Dictionary = ch.get("dossierStatsRationales", {}) as Dictionary
	var rows: Array[String] = []
	for pair: Array in [
		["HONOUR", "honour"], ["COMMAND", "command"], ["MARTIAL", "martial"],
		["INTELLIGENCE", "intelligence"], ["DIPLOMACY", "diplomacy"], ["INTRIGUE", "intrigue"],
		["STEWARDSHIP", "stewardship"], ["RESOLVE", "resolve"]
	]:
		var key: String = str(pair[1])
		rows.append("%s · %d/100\n%s" % [str(pair[0]), int(st.get(key, 50)), str(rationales.get(key, "No individual evidence note is recorded."))])
	return "FULL-ROSTER REASSESSMENT · 134 CHARACTERS · EIGHT ATTRIBUTES. These editorial ratings are not campaign-simulation inputs. Each entry defines the measure, cites this character's record, explains the score, and states its confidence limit.\n\n" + "\n\n".join(rows)


func _set_stats_explanation_visible(expanded: bool) -> void:
	if _stats_explain_box != null:
		_stats_explain_box.visible = expanded
	if _stats_explain_btn != null:
		_stats_explain_btn.text = "HIDE SCORE EXPLANATIONS" if expanded else "WHY THESE EIGHT RATINGS?"


func _grant_royal_favor() -> void:
	if _active_char.is_empty():
		return
	var cid: String = str(_active_char.get("id", ""))
	var cname: String = str(_active_char.get("name", ""))
	var trust_before: int = int(CampaignState.call("get_character_trust", cid)) if CampaignState.has_method("get_character_trust") else 50
	if trust_before >= 100:
		_parley_log.text += "\n\n%s already stands at the maximum recorded trust; no favor is required." % cname
		return
	if CampaignState.treasury_sm < 250:
		return
	CampaignState.treasury_sm -= 250
	if CampaignState.has_method("adjust_character_trust"):
		CampaignState.call("adjust_character_trust", cid, 10, "Royal Favor bestowed by Grand Duke Eldar Garamov")
	CampaignState.state_changed.emit()
	var trust_after: int = int(CampaignState.call("get_character_trust", cid)) if CampaignState.has_method("get_character_trust") else mini(100, trust_before + 10)
	var trust_gain: int = maxi(0, trust_after - trust_before)
	_parley_log.text += "\n\n[Royal Seal Affixed — 250 SM]\n%s receives Royal Favor; recorded trust changes by %+d (now %d/100)." % [cname, trust_gain, trust_after]
	AudioManager.play_sfx("wax-seal")
	select_character(_active_char)

func select_by_id(char_id: String) -> void:
	var target_id: String = char_id.strip_edges().to_lower()
	if target_id.is_empty():
		return
	# Ensure full roster filter is active if requested person is outside current filter
	if _active_filter != "all":
		_select_filter("all")
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		if str(ch.get("id", "")).to_lower() == target_id or str(ch.get("name", "")).to_lower() == target_id.replace("_", " "):
			select_character(ch)
			_scroll_roster_to(str(ch.get("id", "")))
			return
func _scroll_roster_to(cid: String) -> void:
	if _roster_scroll == null or not _row_buttons.has(cid):
		return
	var btn: Button = _row_buttons[cid] as Button
	if is_instance_valid(btn):
		_roster_scroll.call_deferred("ensure_control_visible", btn)

func get_selected_character_name() -> String:
	return str(_active_char.get("name", ""))

func get_topic_chip_count() -> int:
	return _topic_buttons.size()

func get_topic_bar_rect() -> Rect2:
	return _topic_bar.get_global_rect() if _topic_bar != null else Rect2()

func is_topic_bar_visible_in_tree() -> bool:
	return _topic_bar != null and _topic_bar.is_visible_in_tree()

func get_parley_exchange_count() -> int:
	return _parley_exchange_count

func trigger_topic_chip(idx: int) -> void:
	if idx >= 0 and idx < _topic_buttons.size() and is_instance_valid(_topic_buttons[idx]):
		_topic_buttons[idx].emit_signal("pressed")

func _scroll_parley_to_bottom() -> void:
	if _parley_log == null:
		return
	var vbar: VScrollBar = _parley_log.get_v_scroll_bar()
	if vbar != null:
		vbar.value = vbar.max_value
	_parley_log.scroll_to_line(maxi(0, _parley_log.get_line_count() - 1))

func _send_parley() -> void:
	var txt: String = _parley_input.text.strip_edges()
	if txt.is_empty() or _active_char.is_empty():
		return
	_parley_input.text = ""
	_send_parley_line(txt, "")

func _send_parley_line(txt: String, topic_key: String) -> void:
	if txt.is_empty() or _active_char.is_empty():
		return
	# Strict duplicate-event guard: prevents any single click/focus bounce from double-posting!
	var now_ms: int = Time.get_ticks_msec()
	var sig: String = "%s|%s|%s" % [str(_active_char.get("id", "")), topic_key, txt]
	if sig == _last_parley_sig and (now_ms - _last_parley_msec) < 120:
		return
	_last_parley_sig = sig
	_last_parley_msec = now_ms
	_parley_exchange_count += 1
	var reply: String = CampaignState.generate_offline_parley_reply(_active_char, txt, topic_key)
	_parley_log.text += "\n\nEldar Garamov: \"%s\"\n%s" % [txt, reply]
	call_deferred("_scroll_parley_to_bottom")
	AudioManager.play_sfx("parchment-unfold")

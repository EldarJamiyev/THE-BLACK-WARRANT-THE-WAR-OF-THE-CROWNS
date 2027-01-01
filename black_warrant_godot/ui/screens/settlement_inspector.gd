class_name SettlementInspector
extends PanelContainer
## SettlementInspector — Collapsible 390px Aged Vellum Holding Dossier matching northern-sovereign-godot-hud-v1.jpg.
## Features Cinzel heading, crimson close seal, framed oil artwork, Overview/Garrison/Economy/Infra tabs,
## 3 StatBlocks, A* March Route Preview, and clickable Present Notables brass pills for direct Candlelit Parley.

signal march_requested(settlement_id: String)
signal battle_requested(enemy_name: String)
signal court_requested()
signal parley_character_requested(character_id: String)
signal settlement_hub_action_requested(settlement_id: String, action_id: String)
signal closed()
signal fortification_dossier_requested()

var _current_id: String = ""
var _current_rec: Dictionary = {}
var _active_tab: String = "overview"

var _lbl_name: Label
var _lbl_sub: Label
var _art_rect: TextureRect
var _tab_buttons: Dictionary = {}
var _stat_a: StatBlock
var _stat_b: StatBlock
var _stat_c: StatBlock
var _lbl_route: Label
var _lbl_summary: Label
var _notables_box: VBoxContainer
var _notables_pills_hb: HBoxContainer
var _btn_march: Button
var _btn_close: Button
var _btn_keep_dossier: Button

func _ready() -> void:
	visible = false
	custom_minimum_size = Vector2(390, 0)
	anchor_left = 1.0
	anchor_right = 1.0
	anchor_top = 0.0
	anchor_bottom = 0.0
	offset_left = -408
	offset_right = -18
	offset_top = 82
	offset_bottom = 636
	add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb: VBoxContainer = VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 7)
	add_child(vb)

	# Header Row: Cinzel Holding Name + Crimson Wax Close Seal
	var top: HBoxContainer = HBoxContainer.new()
	top.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_theme_constant_override("separation", 8)
	vb.add_child(top)

	var title_vb: VBoxContainer = VBoxContainer.new()
	title_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_vb.add_theme_constant_override("separation", 1)
	top.add_child(title_vb)

	_lbl_name = Label.new()
	_lbl_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_lbl_name.clip_text = true
	_lbl_name.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	UITokens.style_display_label(_lbl_name, 18, UITokens.INK_DARK)
	title_vb.add_child(_lbl_name)

	_lbl_sub = Label.new()
	_lbl_sub.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_lbl_sub.clip_text = true
	_lbl_sub.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	UITokens.style_ui_label(_lbl_sub, 11, UITokens.INK_MUTED)
	title_vb.add_child(_lbl_sub)

	var btn_x: Button = Button.new()
	_btn_close = btn_x
	btn_x.text = "X"
	btn_x.custom_minimum_size = Vector2(30, 30)
	btn_x.size_flags_horizontal = Control.SIZE_SHRINK_END
	btn_x.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	btn_x.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	btn_x.add_theme_color_override("font_color", Color("#FFF8EA"))
	btn_x.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	btn_x.pressed.connect(func() -> void:
		visible = false
		closed.emit()
	)
	top.add_child(btn_x)

	# Brass-Framed Oil Artwork
	var art_frame: PanelContainer = PanelContainer.new()
	art_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
	art_frame.custom_minimum_size = Vector2(0, 144)
	vb.add_child(art_frame)

	_art_rect = TextureRect.new()
	_art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_art_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	art_frame.add_child(_art_rect)

	# 4-Tab Strip matching ui.jpeg (Overview | Garrison | Economy | Infrastructure)
	var tabs_hb: HBoxContainer = HBoxContainer.new()
	tabs_hb.add_theme_constant_override("separation", 5)
	vb.add_child(tabs_hb)
	for tab_spec: Array in [["Overview", "overview"], ["Garrison", "garrison"], ["Economy", "economy"], ["Infra", "infra"]]:
		var tb: Button = Button.new()
		tb.text = str(tab_spec[0])
		tb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tb.add_theme_font_size_override("font_size", 12)
		var tid: String = str(tab_spec[1])
		tb.pressed.connect(func() -> void: _select_tab(tid))
		tabs_hb.add_child(tb)
		_tab_buttons[tid] = tb

	# 3 Recessed Vellum StatBlocks
	var stats_hb: HBoxContainer = HBoxContainer.new()
	stats_hb.add_theme_constant_override("separation", 8)
	vb.add_child(stats_hb)

	_stat_a = StatBlock.new()
	_stat_b = StatBlock.new()
	_stat_c = StatBlock.new()
	stats_hb.add_child(_stat_a)
	stats_hb.add_child(_stat_b)
	stats_hb.add_child(_stat_c)

	# Compact A* March Route Preview Line (Overview tab)
	_lbl_route = Label.new()
	_lbl_route.visible = false
	_lbl_route.clip_text = true
	_lbl_route.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	UITokens.style_mono_label(_lbl_route, 11, UITokens.INK_MUTED)
	vb.add_child(_lbl_route)

	# Concise 2-3 Line Source Serif 4 Summary
	_lbl_summary = Label.new()
	_lbl_summary.autowrap_mode = TextServer.AUTOWRAP_WORD
	_lbl_summary.size_flags_vertical = Control.SIZE_EXPAND_FILL
	UITokens.style_serif_label(_lbl_summary, 13, UITokens.INK_DARK)
	vb.add_child(_lbl_summary)

	# Present Notables Brass Pills Strip (Overview tab, right above action bar)
	_notables_box = VBoxContainer.new()
	_notables_box.visible = false
	_notables_box.add_theme_constant_override("separation", 4)
	vb.add_child(_notables_box)

	var not_hdr_hb: HBoxContainer = HBoxContainer.new()
	not_hdr_hb.add_theme_constant_override("separation", 5)
	_notables_box.add_child(not_hdr_hb)

	var not_ic: TextureRect = TextureRect.new()
	not_ic.texture = UITokens.icon("court")
	not_ic.modulate = UITokens.INK_MUTED
	not_ic.custom_minimum_size = Vector2(13, 13)
	not_ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	not_ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	not_hdr_hb.add_child(not_ic)

	var not_lbl: Label = Label.new()
	not_lbl.text = "PRESENT NOTABLES · PARLEY"
	UITokens.style_ui_label(not_lbl, 10, UITokens.INK_MUTED)
	not_hdr_hb.add_child(not_lbl)

	_notables_pills_hb = HBoxContainer.new()
	_notables_pills_hb.add_theme_constant_override("separation", 6)
	_notables_box.add_child(_notables_pills_hb)

	# 1 Primary Action + 2 Quiet Secondary Actions
	var act_hb: HBoxContainer = HBoxContainer.new()
	act_hb.add_theme_constant_override("separation", 8)
	vb.add_child(act_hb)

	_btn_march = Button.new()
	_btn_march.text = "March Banner"
	_btn_march.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_btn_march.clip_text = true
	_btn_march.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_btn_march.add_theme_font_size_override("font_size", 13)
	_btn_march.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	_btn_march.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	_btn_march.add_theme_stylebox_override("pressed", UITokens.make_crimson_button_style())
	_btn_march.add_theme_color_override("font_color", Color("#FFF8EA"))
	_btn_march.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	_btn_march.add_theme_color_override("font_pressed_color", Color("#FFF8EA"))
	_btn_march.pressed.connect(_on_primary_action_pressed)
	act_hb.add_child(_btn_march)

	var b_bat: Button = Button.new()
	b_bat.text = "3D Battle"
	b_bat.pressed.connect(func() -> void:
		battle_requested.emit("%s Garrison" % str(_current_rec.get("name", "Frontier")))
	)
	act_hb.add_child(b_bat)

	var b_crt: Button = Button.new()
	b_crt.text = "Court"
	b_crt.pressed.connect(func() -> void: court_requested.emit())
	act_hb.add_child(b_crt)

	# Unified Living Settlement Hub Actions (available on ALL 120 settlements — 10 full actions!)
	var hub_grid := GridContainer.new()
	hub_grid.columns = 5
	hub_grid.add_theme_constant_override("h_separation", 4)
	hub_grid.add_theme_constant_override("v_separation", 4)
	vb.add_child(hub_grid)
	for hub_spec: Array in [
		["Market", "market"],
		["Tavern", "tavern"],
		["Smithy", "smithy"],
		["Arena", "tournament"],
		["Alley", "alleyway"],
		["Hideout", "hideout"],
		["Recruit", "recruit"],
		["Council", "fief"],
		["Dynasty", "dynasty"],
		["Besiege", "siege"]
	]:
		var hb_btn := Button.new()
		hb_btn.text = str(hub_spec[0])
		hb_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		hb_btn.add_theme_font_size_override("font_size", 11)
		UITokens.apply_dilemma_button_style(hb_btn, str(hub_spec[1]) == "siege")
		var act_id: String = str(hub_spec[1])
		hb_btn.pressed.connect(func() -> void:
			if not _current_id.is_empty():
				settlement_hub_action_requested.emit(_current_id, act_id)
		)
		hub_grid.add_child(hb_btn)

	_btn_keep_dossier = Button.new()
	_btn_keep_dossier.name = "KeepFortificationDossierButton"
	_btn_keep_dossier.text = "Keep Dossier"
	_btn_keep_dossier.tooltip_text = "Open the live Blackthorne Keep fortification and construction ledger."
	_btn_keep_dossier.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_btn_keep_dossier.visible = false
	UITokens.apply_dilemma_button_style(_btn_keep_dossier, false)
	_btn_keep_dossier.pressed.connect(func() -> void: fortification_dossier_requested.emit())
	hub_grid.add_child(_btn_keep_dossier)

func inspect_settlement(settlement_id: String) -> void:
	if not Vault.settlements_by_id.has(settlement_id):
		return
	_current_id = settlement_id
	_current_rec = Vault.settlements_by_id[settlement_id] as Dictionary
	if _btn_keep_dossier != null:
		_btn_keep_dossier.visible = _current_id == "blackthorne_keep"
	_lbl_name.text = str(_current_rec.get("name", settlement_id)).to_upper()
	var pol_name: String = Vault.get_polity_name(str(_current_rec.get("polityId", "")))
	var terr: String = str(_current_rec.get("terrain", "highland")).replace("_", " ").capitalize()
	_lbl_sub.text = "%s  ·  %s" % [pol_name.to_upper(), terr.to_upper()]

	var tex: Texture2D = Vault.load_art_texture(str(_current_rec.get("artPath", "")))
	if tex != null:
		_art_rect.texture = tex

	_select_tab("overview")
	visible = true

func _on_primary_action_pressed() -> void:
	if _current_id.is_empty():
		return
	match _active_tab:
		"overview":
			march_requested.emit(_current_id)
		"garrison":
			CampaignState.levy_banner_cadre(str(_current_rec.get("name", _current_id)))
			_select_tab("garrison")
		"economy":
			CampaignState.procure_winter_grain()
			_select_tab("economy")
		"infra":
			CampaignState.fortify_settlement(_current_id)
			_select_tab("infra")

func _select_tab(tab_id: String) -> void:
	_active_tab = tab_id
	for k: String in _tab_buttons.keys():
		var b: Button = _tab_buttons[k] as Button
		if k == tab_id:
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			b.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
			b.add_theme_color_override("font_color", UITokens.IVORY)
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			b.add_theme_color_override("font_color", UITokens.INK_DARK)

	var pop: int = int(_current_rec.get("population", 1200))
	var gar: int = int(_current_rec.get("garrison", 80))
	var is_dom: bool = bool(_current_rec.get("isDomainInterior", false)) or _current_id == "blackthorne_keep"
	_lbl_route.visible = false
	_notables_box.visible = false

	match tab_id:
		"overview":
			_btn_march.text = "March Banner"
			_stat_a.configure("host", "GARRISON", UITokens.format_int(gar), true)
			_stat_b.configure("characters", "POPULATION", UITokens.format_int(pop), true)
			_stat_c.configure("supply", "STORES", "Operational" if is_dom else "Regional", true)
			var route_txt: String = _format_route_preview(_current_id)
			_lbl_route.text = route_txt
			_lbl_route.visible = not route_txt.is_empty()
			var raw_sum: String = str(_current_rec.get("summary", "Strategic northern holding guarding winter roads and frontier passes."))
			_lbl_summary.text = raw_sum.substr(0, 148) + ("..." if raw_sum.length() > 148 else "")
			_populate_present_notables(_current_id)
		"garrison":
			_btn_march.text = "Levy +30 (700 SM)"
			_stat_a.configure("war_table", "WALLS", "Tier III" if _current_id == "blackthorne_keep" else "Fortified", true)
			_stat_b.configure("host", "WATCH", "%d Men" % gar, true)
			_stat_c.configure("keep", "ACTIVE HOST", "%d / 1,000" % CampaignState.black_banner_active, true)
			_lbl_summary.text = "Defensive ramparts and watch braziers monitor the surrounding approaches. Muster sworn veterans to reinforce the Black Banner."
		"economy":
			_btn_march.text = "Grain (+320 t)"
			_stat_a.configure("treasury", "TAX YIELD", "+%d SM" % int(max(45, pop / 35)), true)
			_stat_b.configure("supply", "WINTER GRAIN", "%d t" % (CampaignState.winter_grain_t if _current_id == "blackthorne_keep" else int(max(80, pop / 12))), true)
			_stat_c.configure("atlas", "CORRIDOR", "Surveyed" if is_dom else "Open", true)
			_lbl_summary.text = "Toll ledgers, timber yards, and winter granaries supply regional convoys. Procure Goldmere grain before Blackfrost seals the passes."
		"infra":
			_btn_march.text = "Fortify (900 SM)"
			_stat_a.configure("keep", "CITADEL", "Tier III" if _current_id == "blackthorne_keep" else "Tier I", true)
			_stat_b.configure("chronicle", "GARRISON", "%d Men" % gar, true)
			_stat_c.configure("war_table", "ROADS", "Paved Pass" if is_dom else "Dirt Track", true)
			_lbl_summary.text = "Graveglass Quarry masonry, Slate Widow roofing, winter cisterns, and watch-beacon relays anchor regional logistics."

func select_tab_for_qa(tab_id: String) -> void:
	_select_tab(tab_id)

func get_close_button_rect() -> Rect2:
	return _btn_close.get_global_rect() if _btn_close != null else Rect2()

func get_primary_action_text() -> String:
	return _btn_march.text if _btn_march != null else ""

func _format_route_preview(settlement_id: String) -> String:
	if not CampaignState.has_method("get_route_preview"):
		return ""
	var res: Variant = CampaignState.call("get_route_preview", settlement_id)
	if typeof(res) == TYPE_STRING:
		return str(res).strip_edges()
	if typeof(res) == TYPE_DICTIONARY:
		var d: Dictionary = res as Dictionary
		if d.has("reachable") and not bool(d.get("reachable", true)):
			return "Route: Unsurveyed / Blocked Frontier Pass"
		var hops: int = int(d.get("hops", 0))
		if hops <= 0 and d.has("path") and typeof(d["path"]) == TYPE_ARRAY:
			var path_arr: Array = d["path"] as Array
			hops = maxi(0, path_arr.size() - 1)
		var km_val: float = float(d.get("distance_km", d.get("km", d.get("distance", 0.0))))
		if hops == 0 and int(round(km_val)) == 0 and settlement_id == CampaignState.player_location_id:
			return "Route: 0 hops · 0 km (Banner Stationed Here)"
		return "Route: %d %s · %s km" % [hops, "hop" if hops == 1 else "hops", UITokens.format_int(int(round(km_val)))]
	return ""

func _populate_present_notables(settlement_id: String) -> void:
	for c: Node in _notables_pills_hb.get_children():
		c.queue_free()
	var chars: Array = Vault.get_characters_at(settlement_id)
	if chars.is_empty():
		_notables_box.visible = false
		return

	var picks: Array = []
	for ch_v: Variant in chars:
		var ch: Dictionary = ch_v as Dictionary
		if str(ch.get("id", "")) == "eldar_garamov" and chars.size() > 1:
			continue
		picks.append(ch)
		if picks.size() >= 3:
			break
	if picks.is_empty():
		picks.append(chars[0])

	var pill_norm: StyleBoxFlat = UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1)
	pill_norm.set_corner_radius_all(12)
	pill_norm.content_margin_left = 8
	pill_norm.content_margin_right = 8
	pill_norm.content_margin_top = 4
	pill_norm.content_margin_bottom = 4

	var pill_hov: StyleBoxFlat = UITokens.make_button_style(UITokens.WAX_CRIMSON, UITokens.BRASS_BRIGHT, 1)
	pill_hov.set_corner_radius_all(12)
	pill_hov.content_margin_left = 8
	pill_hov.content_margin_right = 8
	pill_hov.content_margin_top = 4
	pill_hov.content_margin_bottom = 4

	for ch_v: Variant in picks:
		var ch: Dictionary = ch_v as Dictionary
		var cid: String = str(ch.get("id", ""))
		var cname: String = str(ch.get("name", cid))
		var crole: String = str(ch.get("title", ch.get("role", "")))

		var pill: Button = Button.new()
		pill.text = cname
		pill.tooltip_text = "%s — %s (Click to Parley)" % [cname, crole] if not crole.is_empty() else "%s (Click to Parley)" % cname
		pill.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		pill.clip_text = true
		pill.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		pill.custom_minimum_size = Vector2(0, 26)
		pill.add_theme_font_size_override("font_size", 11)
		pill.add_theme_stylebox_override("normal", pill_norm)
		pill.add_theme_stylebox_override("hover", pill_hov)
		pill.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
		pill.add_theme_color_override("font_hover_color", UITokens.IVORY)
		var cid_cap: String = cid
		pill.pressed.connect(func() -> void:
			parley_character_requested.emit(cid_cap)
		)
		_notables_pills_hb.add_child(pill)

	_notables_box.visible = true

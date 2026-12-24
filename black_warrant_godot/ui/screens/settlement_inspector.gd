class_name SettlementInspector
extends PanelContainer
## SettlementInspector — Collapsible 390px Aged Vellum Holding Dossier matching northern-sovereign-godot-hud-v1.jpg.
## Features Cinzel heading, crimson close seal, framed oil artwork, Overview/Garrison/Economy tabs & 3 StatBlocks.

signal march_requested(settlement_id: String)
signal battle_requested(enemy_name: String)
signal court_requested()
signal closed()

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
var _lbl_summary: Label
var _btn_march: Button

func _ready() -> void:
	visible = false
	anchor_left = 1.0
	anchor_right = 1.0
	anchor_top = 0.0
	anchor_bottom = 0.0
	offset_left = -408
	offset_right = -18
	offset_top = 82
	offset_bottom = 618
	add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	add_child(vb)

	# Header Row: Cinzel Holding Name + Crimson Wax Close Seal
	var top := HBoxContainer.new()
	vb.add_child(top)

	var title_vb := VBoxContainer.new()
	title_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_vb.add_theme_constant_override("separation", 1)
	top.add_child(title_vb)

	_lbl_name = Label.new()
	UITokens.style_display_label(_lbl_name, 20, UITokens.INK_DARK)
	title_vb.add_child(_lbl_name)

	_lbl_sub = Label.new()
	UITokens.style_ui_label(_lbl_sub, 11, UITokens.INK_MUTED)
	title_vb.add_child(_lbl_sub)

	var btn_x := Button.new()
	btn_x.text = "X"
	btn_x.custom_minimum_size = Vector2(30, 30)
	btn_x.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	btn_x.pressed.connect(func() -> void:
		visible = false
		closed.emit()
	)
	top.add_child(btn_x)

	# Brass-Framed Oil Artwork
	var art_frame := PanelContainer.new()
	art_frame.add_theme_stylebox_override("panel", UITokens.make_button_style(UITokens.BLACK_IRON, UITokens.BRASS, 2))
	art_frame.custom_minimum_size = Vector2(0, 174)
	vb.add_child(art_frame)

	_art_rect = TextureRect.new()
	_art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_art_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	art_frame.add_child(_art_rect)

	# 4-Tab Strip matching ui.jpeg (Overview | Garrison | Economy | Infrastructure)
	var tabs_hb := HBoxContainer.new()
	tabs_hb.add_theme_constant_override("separation", 5)
	vb.add_child(tabs_hb)
	for tab_spec: Array in [["Overview", "overview"], ["Garrison", "garrison"], ["Economy", "economy"], ["Infra", "infra"]]:
		var tb := Button.new()
		tb.text = str(tab_spec[0])
		tb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tb.add_theme_font_size_override("font_size", 12)
		var tid: String = str(tab_spec[1])
		tb.pressed.connect(func() -> void: _select_tab(tid))
		tabs_hb.add_child(tb)
		_tab_buttons[tid] = tb

	# 3 Recessed Vellum StatBlocks
	var stats_hb := HBoxContainer.new()
	stats_hb.add_theme_constant_override("separation", 8)
	vb.add_child(stats_hb)

	_stat_a = StatBlock.new()
	_stat_b = StatBlock.new()
	_stat_c = StatBlock.new()
	stats_hb.add_child(_stat_a)
	stats_hb.add_child(_stat_b)
	stats_hb.add_child(_stat_c)

	# Concise 2-3 Line Source Serif 4 Summary
	_lbl_summary = Label.new()
	_lbl_summary.autowrap_mode = TextServer.AUTOWRAP_WORD
	_lbl_summary.size_flags_vertical = Control.SIZE_EXPAND_FILL
	UITokens.style_serif_label(_lbl_summary, 14, UITokens.INK_DARK)
	vb.add_child(_lbl_summary)

	# 1 Primary Action + 2 Quiet Secondary Actions
	var act_hb := HBoxContainer.new()
	act_hb.add_theme_constant_override("separation", 8)
	vb.add_child(act_hb)

	_btn_march = Button.new()
	_btn_march.text = "March Banner"
	_btn_march.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_btn_march.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	_btn_march.pressed.connect(_on_primary_action_pressed)
	act_hb.add_child(_btn_march)

	var b_bat := Button.new()
	b_bat.text = "3D Battle"
	b_bat.pressed.connect(func() -> void:
		battle_requested.emit("%s Garrison" % str(_current_rec.get("name", "Frontier")))
	)
	act_hb.add_child(b_bat)

	var b_crt := Button.new()
	b_crt.text = "Court"
	b_crt.pressed.connect(func() -> void: court_requested.emit())
	act_hb.add_child(b_crt)

func inspect_settlement(settlement_id: String) -> void:
	if not Vault.settlements_by_id.has(settlement_id):
		return
	_current_id = settlement_id
	_current_rec = Vault.settlements_by_id[settlement_id] as Dictionary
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
			b.add_theme_color_override("font_color", UITokens.IVORY)
		else:
			b.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			b.add_theme_color_override("font_color", UITokens.INK_DARK)

	var pop: int = int(_current_rec.get("population", 1200))
	var gar: int = int(_current_rec.get("garrison", 80))
	var is_dom: bool = bool(_current_rec.get("isDomainInterior", false)) or _current_id == "blackthorne_keep"
	match tab_id:
		"overview":
			_btn_march.text = "March Banner"
			_stat_a.configure("host", "GARRISON", UITokens.format_int(gar), true)
			_stat_b.configure("characters", "POPULATION", UITokens.format_int(pop), true)
			_stat_c.configure("supply", "STORES", "Operational" if is_dom else "Regional", true)
			var raw_sum: String = str(_current_rec.get("summary", "Strategic northern holding guarding winter roads and frontier passes."))
			_lbl_summary.text = raw_sum.substr(0, 170) + ("..." if raw_sum.length() > 170 else "")
		"garrison":
			_btn_march.text = "Levy +30 Cadre (700 SM)"
			_stat_a.configure("war_table", "WALLS", "Tier III" if _current_id == "blackthorne_keep" else "Fortified", true)
			_stat_b.configure("host", "WATCH", "%d Men" % gar, true)
			_stat_c.configure("keep", "ACTIVE HOST", "%d / 1,000" % CampaignState.black_banner_active, true)
			_lbl_summary.text = "Defensive ramparts and watch braziers monitor the surrounding approaches. Muster sworn veterans to reinforce the Black Banner."
		"economy":
			_btn_march.text = "Grain Convoy (+320 t)"
			_stat_a.configure("treasury", "TAX YIELD", "+%d SM" % int(max(45, pop / 35)), true)
			_stat_b.configure("supply", "WINTER GRAIN", "%d t" % (CampaignState.winter_grain_t if _current_id == "blackthorne_keep" else int(max(80, pop / 12))), true)
			_stat_c.configure("atlas", "CORRIDOR", "Surveyed" if is_dom else "Open", true)
			_lbl_summary.text = "Toll ledgers, timber yards, and winter granaries supply regional convoys. Procure Goldmere grain before Blackfrost seals the passes."
		"infra":
			_btn_march.text = "Fortify Watch (900 SM)"
			_stat_a.configure("keep", "CITADEL", "Tier III" if _current_id == "blackthorne_keep" else "Tier I", true)
			_stat_b.configure("chronicle", "GARRISON", "%d Men" % gar, true)
			_stat_c.configure("war_table", "ROADS", "Paved Pass" if is_dom else "Dirt Track", true)
			_lbl_summary.text = "Graveglass Quarry masonry, Slate Widow roofing, winter cisterns, and watch-beacon relays anchor regional logistics."

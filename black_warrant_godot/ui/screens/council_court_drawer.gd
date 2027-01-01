class_name CouncilCourtDrawer
extends PanelContainer
## Towering right-side Council & Court Portrait Drawer: Eldar Garamov hero card + 2x3 councilor grid.

signal inspect_character(char_id: String)
signal dossier_book_requested(char_id: String)
signal task_changed(seat_id: String, task_id: String)
signal close_requested()

const CARD_SCRIPT_PATH: String = "res://ui/components/council_portrait_card.gd"
const SEATS: Array[Dictionary] = [
	{"seat_id": "chancellor", "label": "Chancellor", "default_id": "odran_voss", "default_name": "Odran Voss", "stat_key": "diplomacy", "tasks": ["diplomacy", "integrate_title", "foreign_affairs"]},
	{"seat_id": "steward", "label": "Steward", "default_id": "aliya_jamiyeva", "default_name": "Aliya Garamov", "stat_key": "stewardship", "tasks": ["collect_taxes", "increase_development", "audit_ledgers"]},
	{"seat_id": "marshal", "label": "Marshal", "default_id": "korvin_varga", "default_name": "Korvin Varga", "stat_key": "martial", "tasks": ["increase_control", "train_commanders", "fortify_march"]},
	{"seat_id": "spymaster", "label": "Spymaster", "default_id": "serella_garamov", "default_name": "Serella Garamov", "stat_key": "intrigue", "tasks": ["find_secrets", "disrupt_schemes", "verify_rumour"]},
	{"seat_id": "archivist", "label": "Archivist", "default_id": "edran_thalen", "default_name": "Edran Thalen", "stat_key": "resolve", "tasks": ["chronicle", "convert_faith", "fabricate_claim"]},
	{"seat_id": "defender", "label": "Champion", "default_id": "togrul_garamov", "default_name": "Toğrul Garamov", "stat_key": "command", "tasks": ["patrol_frontier", "guard_keep", "escort_retinue"]}
]

var _hero_id: String = "eldar_garamov"
var _hero_stats_lbl: Label = null
var _hero_portrait: TextureRect = null
var _hero_monogram: Label = null
var _grid: GridContainer = null
var _cards: Dictionary = {}
var _active_swap_seat: String = ""
var _swap_popup: PopupMenu = null
var _seat_roster: Dictionary = {}

func _init() -> void:
	name = "CouncilCourtDrawer"
	custom_minimum_size = Vector2(460, 560)
	_build_ui()

func _build_ui() -> void:
	add_theme_stylebox_override("panel", _panel_style(UITokens.IRON_OAK, UITokens.BRASS_MUTED, 1))
	var root_v: VBoxContainer = VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 10)
	add_child(root_v)

	# Header
	var hdr: HBoxContainer = HBoxContainer.new()
	var title: Label = Label.new()
	title.text = "COUNCIL & COURT"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_override("font", UITokens.font_display_tracked())
	title.add_theme_font_size_override("font_size", 18)
	title.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	hdr.add_child(title)
	var close_btn: Button = Button.new()
	close_btn.text = "Close"
	close_btn.pressed.connect(func() -> void: close_requested.emit())
	hdr.add_child(close_btn)
	root_v.add_child(hdr)

	# Hero card: Lord Eldar Garamov
	var hero_panel: PanelContainer = PanelContainer.new()
	hero_panel.add_theme_stylebox_override("panel", _panel_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	var hero_h: HBoxContainer = HBoxContainer.new()
	hero_h.add_theme_constant_override("separation", 12)
	hero_panel.add_child(hero_h)

	var p_frame: PanelContainer = PanelContainer.new()
	p_frame.custom_minimum_size = Vector2(72, 72)
	p_frame.add_theme_stylebox_override("panel", _panel_style(UITokens.NORTHERN_SLATE, UITokens.BRASS, 2))
	_hero_portrait = TextureRect.new()
	_hero_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_hero_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	_hero_portrait.custom_minimum_size = Vector2(68, 68)
	_hero_monogram = Label.new()
	_hero_monogram.text = "EG"
	_hero_monogram.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hero_monogram.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_hero_monogram.add_theme_font_override("font", UITokens.font_display())
	_hero_monogram.add_theme_font_size_override("font_size", 24)
	_hero_monogram.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	p_frame.add_child(_hero_portrait)
	p_frame.add_child(_hero_monogram)
	hero_h.add_child(p_frame)

	var hero_v: VBoxContainer = VBoxContainer.new()
	hero_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var hero_name: Label = Label.new()
	hero_name.text = "Lord Eldar Garamov"
	hero_name.add_theme_font_override("font", UITokens.font_display())
	hero_name.add_theme_font_size_override("font_size", 16)
	hero_name.add_theme_color_override("font_color", UITokens.IVORY)
	hero_v.add_child(hero_name)
	var hero_sub: Label = Label.new()
	hero_sub.text = "Sovereign of Blackthorne Keep · 99/100"
	hero_sub.add_theme_font_size_override("font_size", 12)
	hero_sub.add_theme_color_override("font_color", UITokens.IVORY_MUTED)
	hero_v.add_child(hero_sub)
	_hero_stats_lbl = Label.new()
	_hero_stats_lbl.text = "Prestige: 420 · Crown Authority: II · Electors: 4/7"
	_hero_stats_lbl.add_theme_font_size_override("font_size", 12)
	_hero_stats_lbl.add_theme_color_override("font_color", UITokens.BRASS)
	hero_v.add_child(_hero_stats_lbl)
	var hero_btns: HBoxContainer = HBoxContainer.new()
	var dossier_btn: Button = Button.new()
	dossier_btn.text = "Open Full Dossier Book"
	dossier_btn.pressed.connect(func() -> void: dossier_book_requested.emit(_hero_id))
	hero_btns.add_child(dossier_btn)
	var inspect_btn: Button = Button.new()
	inspect_btn.text = "Inspect"
	inspect_btn.pressed.connect(func() -> void: inspect_character.emit(_hero_id))
	hero_btns.add_child(inspect_btn)
	hero_v.add_child(hero_btns)
	hero_h.add_child(hero_v)
	root_v.add_child(hero_panel)

	# 2x3 Council Grid
	var scroll: ScrollContainer = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_grid = GridContainer.new()
	_grid.columns = 2
	_grid.add_theme_constant_override("h_separation", 8)
	_grid.add_theme_constant_override("v_separation", 8)
	_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(_grid)
	root_v.add_child(scroll)

	# Swap popup
	_swap_popup = PopupMenu.new()
	_swap_popup.id_pressed.connect(_on_swap_candidate_picked)
	add_child(_swap_popup)

	_build_council_cards()
	refresh_from_state()

func _build_council_cards() -> void:
	for c: Node in _grid.get_children():
		_grid.remove_child(c)
		c.queue_free()
	_cards.clear()

	var card_scr: GDScript = load(CARD_SCRIPT_PATH) as GDScript if ResourceLoader.exists(CARD_SCRIPT_PATH) else null
	for seat: Dictionary in SEATS:
		var sid: String = str(seat["seat_id"])
		var cid: String = str(_seat_roster.get(sid, seat["default_id"]))
		var cname: String = str(seat["default_name"])
		var tex: Texture2D = _lookup_portrait(cid)
		var card_data: Dictionary = {
			"seat_id": sid,
			"seat_label": str(seat["label"]),
			"char_id": cid,
			"name": cname,
			"char_name": cname,
			"portrait": tex,
			"skill": _lookup_skill(cid, str(seat.get("stat_key", "diplomacy"))),
			"loyalty": _lookup_loyalty(cid),
			"tasks": seat["tasks"],
			"active_task": str((seat["tasks"] as Array)[0]),
			"progress": 0.45
		}
		if card_scr != null:
			var card: Control = card_scr.new() as Control
			card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			if card.has_method("setup"):
				card.call("setup", card_data)
			if card.has_signal("inspect_requested"):
				card.connect("inspect_requested", Callable(self, "_on_card_inspect"))
			if card.has_signal("task_assigned"):
				card.connect("task_assigned", Callable(self, "_on_card_task"))
			if card.has_signal("swap_requested"):
				card.connect("swap_requested", Callable(self, "_on_card_swap"))
			_grid.add_child(card)
			_cards[sid] = card
		else:
			var fallback: PanelContainer = _build_fallback_card(card_data)
			_grid.add_child(fallback)
			_cards[sid] = fallback

func _build_fallback_card(data: Dictionary) -> PanelContainer:
	var p: PanelContainer = PanelContainer.new()
	p.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	p.custom_minimum_size = Vector2(205, 130)
	p.add_theme_stylebox_override("panel", _panel_style(UITokens.NORTHERN_SLATE, UITokens.BRASS_MUTED, 1))
	var v: VBoxContainer = VBoxContainer.new()
	var seat_l: Label = Label.new()
	seat_l.text = str(data.get("seat_label", "")).to_upper()
	seat_l.add_theme_font_size_override("font_size", 11)
	seat_l.add_theme_color_override("font_color", UITokens.BRASS)
	v.add_child(seat_l)
	var name_l: Label = Label.new()
	name_l.text = str(data.get("char_name", ""))
	name_l.add_theme_font_size_override("font_size", 13)
	name_l.add_theme_color_override("font_color", UITokens.IVORY)
	v.add_child(name_l)
	var sid: String = str(data.get("seat_id", ""))
	var cid: String = str(data.get("char_id", ""))
	var row: HBoxContainer = HBoxContainer.new()
	var b_ins: Button = Button.new()
	b_ins.text = "Inspect"
	b_ins.pressed.connect(func() -> void: inspect_character.emit(cid))
	row.add_child(b_ins)
	var b_swp: Button = Button.new()
	b_swp.text = "Swap"
	b_swp.pressed.connect(func() -> void: _on_card_swap(sid))
	row.add_child(b_swp)
	v.add_child(row)
	p.add_child(v)
	return p

func _on_card_inspect(char_id: String) -> void:
	inspect_character.emit(char_id)

func _on_card_task(seat_id: String, task_id: String) -> void:
	var card: Variant = _cards.get(seat_id, null)
	if card is Control and (card as Control).has_method("set_progress"):
		(card as Control).call("set_progress", 0.15)
	task_changed.emit(seat_id, task_id)

func _on_card_swap(seat_id: String) -> void:
	_active_swap_seat = seat_id
	_swap_popup.clear()
	var idx: int = 0
	for s: Dictionary in SEATS:
		_swap_popup.add_item("%s (%s)" % [str(s["default_name"]), str(s["label"])], idx)
		_swap_popup.set_item_metadata(idx, str(s["default_id"]))
		idx += 1
	_swap_popup.popup_centered(Vector2i(260, 220))

func _on_swap_candidate_picked(item_id: int) -> void:
	if _active_swap_seat.is_empty():
		return
	var new_char_id: String = str(_swap_popup.get_item_metadata(item_id))
	_seat_roster[_active_swap_seat] = new_char_id
	_build_council_cards()

func _lookup_portrait(char_id: String) -> Texture2D:
	if not is_inside_tree() or not has_node("/root/Vault"):
		return null
	var v: Node = get_node("/root/Vault")
	if v == null:
		return null
	var cby: Variant = v.get("characters_by_id")
	if not (cby is Dictionary) or not (cby as Dictionary).has(char_id):
		return null
	var rec: Dictionary = (cby as Dictionary)[char_id] as Dictionary
	var art_path: String = str(rec.get("artPath", ""))
	if art_path.is_empty():
		return null
	if v.has_method("load_art_texture"):
		return v.call("load_art_texture", art_path) as Texture2D
	if v.has_method("load_texture"):
		return v.call("load_texture", art_path) as Texture2D
	return null

func _lookup_skill(char_id: String, stat_key: String) -> int:
	if not is_inside_tree() or not has_node("/root/Vault"):
		return 14
	var v: Node = get_node("/root/Vault")
	var cby: Variant = v.get("characters_by_id") if v != null else null
	if cby is Dictionary and (cby as Dictionary).has(char_id):
		var stats: Variant = ((cby as Dictionary)[char_id] as Dictionary).get("stats", {})
		if stats is Dictionary:
			return maxi(8, int(round(float((stats as Dictionary).get(stat_key, 68)) / 4.2)))
	return 14

func _lookup_loyalty(char_id: String) -> int:
	if is_inside_tree() and has_node("/root/CampaignState"):
		var cs: Node = get_node("/root/CampaignState")
		var ct: Variant = cs.get("character_trust")
		if ct is Dictionary and (ct as Dictionary).has(char_id):
			return int((ct as Dictionary)[char_id]) - 50
	return 24

func refresh_from_state() -> void:
	_build_council_cards()
	var hero_tex: Texture2D = _lookup_portrait(_hero_id)
	if hero_tex != null:
		_hero_portrait.texture = hero_tex
		_hero_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		_hero_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		_hero_monogram.visible = false
	else:
		_hero_monogram.visible = true
	if _hero_stats_lbl != null:
		var electors_p: int = 4
		var electors_t: int = 7
		if is_inside_tree() and has_node("/root/CampaignState"):
			var cs: Node = get_node("/root/CampaignState")
			if cs.get("electors_pledged") != null:
				electors_p = int(cs.get("electors_pledged"))
			if cs.get("electors_total") != null:
				electors_t = int(cs.get("electors_total"))
		_hero_stats_lbl.text = "Prestige: 420 · Authority: II · Electors: %d/%d" % [electors_p, electors_t]

func get_councilor_count() -> int:
	return _cards.size()

func get_hero_id() -> String:
	return _hero_id

static func _panel_style(bg: Color, border: Color, bw: int) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_content_margin_all(10)
	sb.set_corner_radius_all(3)
	return sb

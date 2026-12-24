extends Control
## MainUI — Ultra-Clean Minimalist AAA HUD, Live-3D Title Screen, Museum-Scale Court/Parley & Codex.
## Strictly leaves 85% of the screen to the living 3D Vulkan world (zero admin-panel clutter!).

@onready var world_3d: Node3D = $"../World3D"
@onready var battle_3d: Node3D = $"../Battle3D"
@onready var keep_3d: Node3D = $"../Keep3D"

var labels_layer: Control
var title_overlay: Control
var campaign_hud: Control
var battle_hud: Control
var keep_hud: Control
var interact_prompt: PanelContainer
var lbl_interact: Label
var telemetry_overlay: TelemetryOverlay
var dev_console: DevConsole
var damage_numbers: DamageNumbersLayer
var settlement_card: PanelContainer
var modal_backdrop: ColorRect
var modal_container: PanelContainer

var lbl_date: Label
var lbl_treasury: Label
var lbl_grain: Label
var lbl_banner: Label
var lbl_electors: Label
var lbl_track: Label
var lbl_battle_status: Label
var btn_mute: Button
var speed_buttons: Array[Button] = []

var _active_parley_char: Dictionary = {}
var _parley_log: RichTextLabel = null
var _parley_input: LineEdit = null

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_apply_artisan_theme()

	labels_layer = Control.new()
	labels_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	labels_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(labels_layer)
	world_3d.bind_labels_layer(labels_layer)

	_build_title_overlay()
	_build_campaign_hud()
	_build_settlement_card()
	_build_battle_hud()
	_build_keep_hud()
	_build_modal_shell()

	damage_numbers = DamageNumbersLayer.new()
	add_child(damage_numbers)
	telemetry_overlay = TelemetryOverlay.new()
	add_child(telemetry_overlay)
	dev_console = DevConsole.new()
	add_child(dev_console)

	world_3d.settlement_clicked.connect(_on_settlement_clicked)
	world_3d.settlement_right_clicked.connect(_on_settlement_right_clicked)
	battle_3d.battle_finished.connect(_on_battle_finished)
	CampaignState.state_changed.connect(_refresh_hud)
	AudioManager.track_changed.connect(_on_track_changed)
	Events.interact_prompt_changed.connect(_on_interact_prompt_changed)
	Events.parley_requested.connect(func(_cid: String) -> void: _open_court_modal())
	Events.keep_mode_requested.connect(_set_keep_mode)
	Events.battle_requested.connect(func(ename: String) -> void: _launch_battle(ename))

	_refresh_hud()
	AudioManager.play_mood("title")

	# Automated visual QA screenshot capture (`-- --capture-qa`) & invariant smoke test (`-- --smoke-test`)
	if OS.get_cmdline_user_args().has("--smoke-test"):
		_run_automated_smoke_test()
	elif OS.get_cmdline_user_args().has("--capture-qa"):
		_run_automated_qa_captures()

func _apply_artisan_theme() -> void:
	var th := Theme.new()
	var serif := SystemFont.new()
	serif.font_names = PackedStringArray(["Cinzel", "Georgia", "Palatino Linotype", "Times New Roman"])
	th.default_font = serif
	th.default_font_size = 15

	var btn_norm := StyleBoxFlat.new()
	btn_norm.bg_color = Color(0.11, 0.085, 0.065, 0.92)
	btn_norm.border_color = Color(0.68, 0.54, 0.28, 0.78)
	btn_norm.set_border_width_all(1)
	btn_norm.set_corner_radius_all(4)
	btn_norm.content_margin_left = 14
	btn_norm.content_margin_right = 14
	btn_norm.content_margin_top = 8
	btn_norm.content_margin_bottom = 8

	var btn_hov := btn_norm.duplicate()
	btn_hov.bg_color = Color(0.18, 0.14, 0.10, 0.96)
	btn_hov.border_color = Color(0.92, 0.78, 0.46, 0.95)

	th.set_stylebox("normal", "Button", btn_norm)
	th.set_stylebox("hover", "Button", btn_hov)
	th.set_stylebox("pressed", "Button", btn_hov)
	th.set_color("font_color", "Button", Color(0.95, 0.91, 0.82))
	th.set_color("font_hover_color", "Button", Color(1.0, 0.94, 0.74))
	theme = th

func _make_oak_panel_style(border_gold: bool = true) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.09, 0.072, 0.056, 0.93)
	sb.border_color = Color(0.78, 0.62, 0.34, 0.85) if border_gold else Color(0.45, 0.36, 0.22, 0.65)
	sb.set_border_width_all(2 if border_gold else 1)
	sb.set_corner_radius_all(6)
	sb.shadow_color = Color(0.0, 0.0, 0.0, 0.55)
	sb.shadow_size = 12
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 12
	sb.content_margin_bottom = 12
	return sb

func _make_vellum_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.93, 0.89, 0.79, 0.98)
	sb.border_color = Color(0.68, 0.54, 0.28, 0.95)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(5)
	sb.content_margin_left = 18
	sb.content_margin_right = 18
	sb.content_margin_top = 14
	sb.content_margin_bottom = 14
	return sb

func _build_title_overlay() -> void:
	title_overlay = Control.new()
	title_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(title_overlay)

	# Smooth horizontal oak-black gradient scrim fading seamlessly into live 3D Blackthorne Keep
	var left_grad := TextureRect.new()
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.56, 1.0])
	grad.colors = PackedColorArray([
		Color(0.035, 0.03, 0.025, 0.88),
		Color(0.035, 0.03, 0.025, 0.62),
		Color(0.035, 0.03, 0.025, 0.0)
	])
	var gtex := GradientTexture2D.new()
	gtex.gradient = grad
	gtex.fill = GradientTexture2D.FILL_LINEAR
	gtex.fill_from = Vector2(0.0, 0.5)
	gtex.fill_to = Vector2(1.0, 0.5)
	gtex.width = 256
	gtex.height = 4
	left_grad.texture = gtex
	left_grad.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	left_grad.stretch_mode = TextureRect.STRETCH_SCALE
	left_grad.anchor_right = 0.48
	left_grad.anchor_bottom = 1.0
	title_overlay.add_child(left_grad)

	var vbox := VBoxContainer.new()
	vbox.position = Vector2(72, 180)
	vbox.custom_minimum_size = Vector2(440, 560)
	vbox.add_theme_constant_override("separation", 18)
	title_overlay.add_child(vbox)

	var kicker := Label.new()
	kicker.text = "HOUSE GARAMOV · THE VALEDORN CHRONICLE"
	kicker.add_theme_font_size_override("font_size", 13)
	kicker.add_theme_color_override("font_color", Color(0.84, 0.69, 0.38))
	vbox.add_child(kicker)

	var h1 := Label.new()
	h1.text = "THE BLACK\nWARRANT"
	h1.add_theme_font_size_override("font_size", 56)
	h1.add_theme_color_override("font_color", Color(0.97, 0.92, 0.80))
	vbox.add_child(h1)

	var sub := Label.new()
	sub.text = "THE WAR OF THE CROWNS"
	sub.add_theme_font_size_override("font_size", 20)
	sub.add_theme_color_override("font_color", Color(0.86, 0.71, 0.40))
	vbox.add_child(sub)

	var plaque := Label.new()
	plaque.text = "King Aldric III is dead. The High Throne is vacant.\nCommand Eldar Garamov & the Black Banner in 3D."
	plaque.autowrap_mode = TextServer.AUTOWRAP_WORD
	plaque.add_theme_font_size_override("font_size", 15)
	plaque.add_theme_color_override("font_color", Color(0.80, 0.76, 0.68))
	vbox.add_child(plaque)

	var spacer := Control.new()
	spacer.custom_minimum_size = Vector2(0, 20)
	vbox.add_child(spacer)

	var btn_start := Button.new()
	btn_start.text = "Begin Day 1 Campaign"
	btn_start.custom_minimum_size = Vector2(340, 54)
	var gold_sb := _make_oak_panel_style(true)
	gold_sb.bg_color = Color(0.56, 0.40, 0.16, 0.96)
	gold_sb.border_color = Color(0.98, 0.86, 0.56, 1.0)
	btn_start.add_theme_stylebox_override("normal", gold_sb)
	btn_start.add_theme_font_size_override("font_size", 19)
	btn_start.pressed.connect(_enter_campaign)
	vbox.add_child(btn_start)

	var btn_cont := Button.new()
	btn_cont.text = "Continue Saved Chronicle"
	btn_cont.custom_minimum_size = Vector2(340, 48)
	btn_cont.disabled = not CampaignState.has_save()
	btn_cont.pressed.connect(func():
		if CampaignState.load_campaign():
			_enter_campaign()
	)
	vbox.add_child(btn_cont)

	var btn_codex := Button.new()
	btn_codex.text = "Sovereign Codex (1,025 Cards · 127 Characters)"
	btn_codex.custom_minimum_size = Vector2(340, 48)
	btn_codex.pressed.connect(func(): _open_codex_modal())
	vbox.add_child(btn_codex)

	var btn_quit := Button.new()
	btn_quit.text = "Exit to Desktop"
	btn_quit.custom_minimum_size = Vector2(340, 44)
	btn_quit.pressed.connect(func(): get_tree().quit())
	vbox.add_child(btn_quit)

func _enter_campaign() -> void:
	title_overlay.visible = false
	campaign_hud.visible = true
	world_3d.title_orbit_mode = false
	world_3d.focus_settlement(CampaignState.player_location_id, false)
	AudioManager.play_sfx("wax-seal")
	AudioManager.play_mood("campaign")

func _build_campaign_hud() -> void:
	campaign_hud = Control.new()
	campaign_hud.set_anchors_preset(Control.PRESET_FULL_RECT)
	campaign_hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	campaign_hud.visible = false
	add_child(campaign_hud)

	# 1. Slim Top Carved-Oak Sovereign Resource Bar
	var top_bar := PanelContainer.new()
	top_bar.anchor_right = 1.0
	top_bar.custom_minimum_size = Vector2(0, 54)
	var top_sb := _make_oak_panel_style(true)
	top_sb.set_corner_radius_all(0)
	top_bar.add_theme_stylebox_override("panel", top_sb)
	campaign_hud.add_child(top_bar)

	var thbox := HBoxContainer.new()
	thbox.add_theme_constant_override("separation", 22)
	top_bar.add_child(thbox)

	var crest := Label.new()
	crest.text = "♜ HOUSE GARAMOV"
	crest.add_theme_font_size_override("font_size", 16)
	crest.add_theme_color_override("font_color", Color(0.94, 0.80, 0.48))
	thbox.add_child(crest)

	lbl_treasury = Label.new()
	lbl_grain = Label.new()
	lbl_banner = Label.new()
	lbl_electors = Label.new()
	lbl_date = Label.new()
	for l in [lbl_treasury, lbl_grain, lbl_banner, lbl_electors, lbl_date]:
		l.add_theme_font_size_override("font_size", 14)
		l.add_theme_color_override("font_color", Color(0.95, 0.91, 0.82))
		thbox.add_child(l)

	var push_r := Control.new()
	push_r.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	thbox.add_child(push_r)

	for s_idx in range(4):
		var sb_btn := Button.new()
		sb_btn.text = "❚❚" if s_idx == 0 else ("%d×" % s_idx)
		sb_btn.pressed.connect(func(): CampaignState.set_speed(s_idx))
		thbox.add_child(sb_btn)
		speed_buttons.append(sb_btn)

	lbl_track = Label.new()
	lbl_track.text = "♪ Dawn Watch"
	lbl_track.add_theme_font_size_override("font_size", 12)
	lbl_track.add_theme_color_override("font_color", Color(0.84, 0.72, 0.48))
	thbox.add_child(lbl_track)

	var btn_next_song := Button.new()
	btn_next_song.text = "⏭"
	btn_next_song.tooltip_text = "Next Track (40-Track Soundtrack)"
	btn_next_song.pressed.connect(func(): AudioManager.play_next_track())
	thbox.add_child(btn_next_song)

	btn_mute = Button.new()
	btn_mute.text = "♪"
	btn_mute.pressed.connect(func():
		var m := AudioManager.toggle_mute()
		btn_mute.text = "✕" if m else "♪"
	)
	thbox.add_child(btn_mute)

	# 2. ONLY 5 Clean Left-Edge Statecraft Buttons (leaving 85%+ of 3D world open!)
	var left_rail := VBoxContainer.new()
	left_rail.position = Vector2(18, 92)
	left_rail.add_theme_constant_override("separation", 10)
	campaign_hud.add_child(left_rail)

	var nav_items := [
		["♛ Court & Parley", func(): _open_court_modal()],
		["🏰 Walk Blackthorne [K]", func(): _set_keep_mode(true)],
		["♜ Realm & Deep Reach", func(): _open_realm_modal()],
		["⚔ 3D Battle Drill", func(): _launch_battle("Hostile Frontier Column")],
		["⚖ Seven Electors", func(): _open_electors_modal()],
		["❖ Codex (1,025)", func(): _open_codex_modal()],
		["⚙ Settings", func(): _open_settings_modal()]
	]
	for item in nav_items:
		var b := Button.new()
		b.text = item[0]
		b.custom_minimum_size = Vector2(190, 44)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.pressed.connect(item[1])
		left_rail.add_child(b)

	# 3. Compact Bottom-Right 3D Lens & Utility Strip
	var bot_panel := PanelContainer.new()
	bot_panel.anchor_left = 1.0
	bot_panel.anchor_top = 1.0
	bot_panel.anchor_right = 1.0
	bot_panel.anchor_bottom = 1.0
	bot_panel.offset_left = -640
	bot_panel.offset_top = -62
	bot_panel.offset_right = -18
	bot_panel.offset_bottom = -16
	bot_panel.add_theme_stylebox_override("panel", _make_oak_panel_style(false))
	campaign_hud.add_child(bot_panel)

	var bh := HBoxContainer.new()
	bh.add_theme_constant_override("separation", 8)
	bot_panel.add_child(bh)
	for lens in [["Terrain", "terrain"], ["Political", "political"], ["Parchment", "parchment"], ["Winter", "winter"]]:
		var lb := Button.new()
		lb.text = lens[0]
		lb.pressed.connect(func(): world_3d.set_lens(lens[1]))
		bh.add_child(lb)

	var b_home := Button.new()
	b_home.text = "Blackthorne"
	b_home.pressed.connect(func(): world_3d.focus_settlement("blackthorne_keep", false))
	bh.add_child(b_home)

	var b_save := Button.new()
	b_save.text = "Save"
	b_save.pressed.connect(func(): CampaignState.save_campaign())
	bh.add_child(b_save)

func _build_settlement_card() -> void:
	settlement_card = PanelContainer.new()
	settlement_card.anchor_left = 1.0
	settlement_card.anchor_right = 1.0
	settlement_card.offset_left = -380
	settlement_card.offset_top = 74
	settlement_card.offset_right = -18
	settlement_card.offset_bottom = 520
	settlement_card.add_theme_stylebox_override("panel", _make_vellum_style())
	settlement_card.visible = false
	campaign_hud.add_child(settlement_card)

func _on_settlement_clicked(sid: String) -> void:
	CampaignState.selected_settlement_id = sid
	world_3d.focus_settlement(sid, false)
	_show_settlement_card(sid)

func _on_settlement_right_clicked(sid: String) -> void:
	CampaignState.command_march_to(sid)

func _show_settlement_card(sid: String) -> void:
	var s: Dictionary = Vault.settlements_by_id.get(sid, {})
	if s.is_empty():
		return
	for ch in settlement_card.get_children():
		ch.queue_free()

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	settlement_card.add_child(vb)

	var head := HBoxContainer.new()
	vb.add_child(head)
	var title := Label.new()
	title.text = str(s.get("name", sid)).to_upper()
	title.add_theme_font_size_override("font_size", 18)
	title.add_theme_color_override("font_color", Color(0.12, 0.08, 0.05))
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(title)

	var close_b := Button.new()
	close_b.text = "✕"
	close_b.pressed.connect(func(): settlement_card.visible = false)
	head.add_child(close_b)

	# Full-width oil-painted settlement artwork from assets/art/
	var art_rect := TextureRect.new()
	art_rect.texture = Vault.load_art_texture(str(s.get("artPath", "")))
	art_rect.custom_minimum_size = Vector2(320, 155)
	art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	vb.add_child(art_rect)

	var pol: Dictionary = Vault.polities_by_id.get(str(s.get("polityId", "")), {})
	var meta := Label.new()
	meta.text = "%s  ·  Pop: %d  ·  Garrison: %d\nTerrain: %s" % [
		str(pol.get("name", "Realm")), int(s.get("population", 0)), int(s.get("garrison", 0)), str(s.get("terrain", "highland"))
	]
	meta.add_theme_font_size_override("font_size", 13)
	meta.add_theme_color_override("font_color", Color(0.28, 0.21, 0.14))
	vb.add_child(meta)

	var desc := Label.new()
	desc.text = str(s.get("summary", "Surveyed settlement along the continental trade and courier corridors.")).substr(0, 210)
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD
	desc.add_theme_font_size_override("font_size", 13)
	desc.add_theme_color_override("font_color", Color(0.14, 0.10, 0.07))
	vb.add_child(desc)

	var acts := HBoxContainer.new()
	acts.add_theme_constant_override("separation", 8)
	vb.add_child(acts)

	var b_march := Button.new()
	b_march.text = "March Banner Here"
	b_march.pressed.connect(func(): CampaignState.command_march_to(sid))
	acts.add_child(b_march)

	var b_battle := Button.new()
	b_battle.text = "3D Battle"
	b_battle.pressed.connect(func(): _launch_battle("%s Garrison Force" % str(s.get("name", sid))))
	acts.add_child(b_battle)

	var b_court := Button.new()
	b_court.text = "Court"
	b_court.pressed.connect(func(): _open_court_modal(sid))
	acts.add_child(b_court)

	settlement_card.visible = true

func _build_battle_hud() -> void:
	battle_hud = Control.new()
	battle_hud.set_anchors_preset(Control.PRESET_FULL_RECT)
	battle_hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	battle_hud.visible = false
	add_child(battle_hud)

	var top := PanelContainer.new()
	top.anchor_left = 0.2
	top.anchor_right = 0.8
	top.offset_top = 18
	top.offset_bottom = 66
	top.add_theme_stylebox_override("panel", _make_oak_panel_style(true))
	battle_hud.add_child(top)

	lbl_battle_status = Label.new()
	lbl_battle_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_battle_status.add_theme_font_size_override("font_size", 16)
	lbl_battle_status.add_theme_color_override("font_color", Color(0.96, 0.88, 0.68))
	top.add_child(lbl_battle_status)

	var bot := PanelContainer.new()
	bot.anchor_left = 0.25
	bot.anchor_right = 0.75
	bot.anchor_top = 1.0
	bot.anchor_bottom = 1.0
	bot.offset_top = -78
	bot.offset_bottom = -20
	bot.add_theme_stylebox_override("panel", _make_oak_panel_style(true))
	battle_hud.add_child(bot)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 12)
	bot.add_child(hb)

	for o in [["F1 Hold", "hold"], ["F2 Shieldwall", "shieldwall"], ["F3 Charge!", "charge"], ["F4 Crossbow Volley", "volley"]]:
		var b := Button.new()
		b.text = o[0]
		b.pressed.connect(func(): battle_3d.issue_order(o[1]))
		hb.add_child(b)

	var b_ret := Button.new()
	b_ret.text = "Return to Map"
	b_ret.pressed.connect(func(): _exit_battle())
	hb.add_child(b_ret)

func _launch_battle(enemy_name: String) -> void:
	_close_modal()
	settlement_card.visible = false
	campaign_hud.visible = false
	world_3d.visible = false
	labels_layer.visible = false
	battle_hud.visible = true
	battle_3d.start_battle(enemy_name)

func _on_battle_finished(victory: bool, enemy_name: String, f_loss: int, e_loss: int) -> void:
	CampaignState.apply_battle_outcome(victory, enemy_name, f_loss, e_loss)
	_exit_battle()

func _exit_battle() -> void:
	battle_3d.end_battle_and_hide()
	battle_hud.visible = false
	world_3d.visible = true
	labels_layer.visible = true
	world_3d.camera.make_current()
	campaign_hud.visible = true
	AudioManager.play_mood("campaign")

func _build_modal_shell() -> void:
	modal_backdrop = ColorRect.new()
	modal_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_backdrop.color = Color(0.02, 0.02, 0.03, 0.76)
	modal_backdrop.visible = false
	add_child(modal_backdrop)

	modal_container = PanelContainer.new()
	modal_container.anchor_left = 0.08
	modal_container.anchor_top = 0.07
	modal_container.anchor_right = 0.92
	modal_container.anchor_bottom = 0.93
	modal_container.add_theme_stylebox_override("panel", _make_oak_panel_style(true))
	modal_backdrop.add_child(modal_container)

func _open_modal_root(title_text: String) -> VBoxContainer:
	for c in modal_container.get_children():
		c.queue_free()
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 12)
	modal_container.add_child(root)

	var top := HBoxContainer.new()
	root.add_child(top)
	var t := Label.new()
	t.text = title_text
	t.add_theme_font_size_override("font_size", 24)
	t.add_theme_color_override("font_color", Color(0.95, 0.82, 0.50))
	t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(t)

	var xbtn := Button.new()
	xbtn.text = "Close [Esc]"
	xbtn.pressed.connect(_close_modal)
	top.add_child(xbtn)

	modal_backdrop.visible = true
	AudioManager.play_sfx("parchment-unfold")
	return root

func _close_modal() -> void:
	modal_backdrop.visible = false

func _open_court_modal(filter_settlement: String = "") -> void:
	var root := _open_modal_root("SOVEREIGN COURT, CHARACTERS & PARLEY (%d CANONICAL FIGURES)" % Vault.characters.size())
	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 16)
	root.add_child(split)

	# Left: Searchable Oil-Portrait Gallery
	var left_vb := VBoxContainer.new()
	left_vb.custom_minimum_size = Vector2(420, 0)
	left_vb.add_theme_constant_override("separation", 8)
	split.add_child(left_vb)

	var search := LineEdit.new()
	search.placeholder_text = "Search all 127 characters (Eldar, Aliya, Vane, Korvin, Electors...)"
	left_vb.add_child(search)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_vb.add_child(scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 6)
	scroll.add_child(list_vb)

	# Right: Museum-Scale Portrait, Peak-Human Dossier & Interactive Parley
	var right_panel := PanelContainer.new()
	right_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_panel.add_theme_stylebox_override("panel", _make_vellum_style())
	split.add_child(right_panel)

	var render_dossier := func(ch: Dictionary):
		_active_parley_char = ch
		for c in right_panel.get_children():
			c.queue_free()
		var rv := VBoxContainer.new()
		rv.add_theme_constant_override("separation", 12)
		right_panel.add_child(rv)

		var hero := HBoxContainer.new()
		hero.add_theme_constant_override("separation", 18)
		rv.add_child(hero)

		var portrait_frame := PanelContainer.new()
		portrait_frame.add_theme_stylebox_override("panel", _make_oak_panel_style(true))
		hero.add_child(portrait_frame)

		var portrait := TextureRect.new()
		portrait.texture = Vault.load_art_texture(str(ch.get("artPath", "")))
		portrait.custom_minimum_size = Vector2(220, 260)
		portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		portrait_frame.add_child(portrait)

		var info := VBoxContainer.new()
		info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info.add_theme_constant_override("separation", 6)
		hero.add_child(info)

		var nm := Label.new()
		nm.text = str(ch.get("name", ""))
		nm.add_theme_font_size_override("font_size", 26)
		nm.add_theme_color_override("font_color", Color(0.11, 0.07, 0.04))
		info.add_child(nm)

		var ttl := Label.new()
		ttl.text = str(ch.get("title", ch.get("role", "")))
		ttl.autowrap_mode = TextServer.AUTOWRAP_WORD
		ttl.add_theme_font_size_override("font_size", 14)
		ttl.add_theme_color_override("font_color", Color(0.45, 0.28, 0.12))
		info.add_child(ttl)

		var st: Dictionary = ch.get("stats", {})
		var stat_lbl := Label.new()
		stat_lbl.text = "Honour %d/100 · Command %d/100 · Martial %d/100 · Diplomacy %d/100 · Resolve %d/100" % [
			int(st.get("honour", 70)), int(st.get("command", 68)), int(st.get("martial", 65)), int(st.get("diplomacy", 66)), int(st.get("resolve", 70))
		]
		stat_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		stat_lbl.add_theme_font_size_override("font_size", 13)
		stat_lbl.add_theme_color_override("font_color", Color(0.18, 0.12, 0.08))
		info.add_child(stat_lbl)

		var bio := Label.new()
		bio.text = str(ch.get("summary", ""))
		bio.autowrap_mode = TextServer.AUTOWRAP_WORD
		bio.add_theme_font_size_override("font_size", 14)
		bio.add_theme_color_override("font_color", Color(0.16, 0.11, 0.07))
		info.add_child(bio)

		_parley_log = RichTextLabel.new()
		_parley_log.size_flags_vertical = Control.SIZE_EXPAND_FILL
		_parley_log.bbcode_enabled = true
		_parley_log.add_theme_color_override("default_color", Color(0.12, 0.08, 0.05))
		_parley_log.text = "[b]Candlelit Parley — %s[/b]\n%s\n" % [
			str(ch.get("name", "")),
			CampaignState.generate_offline_parley_reply(ch, "greet")
		]
		rv.add_child(_parley_log)

		var ph := HBoxContainer.new()
		ph.add_theme_constant_override("separation", 8)
		rv.add_child(ph)

		_parley_input = LineEdit.new()
		_parley_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_parley_input.placeholder_text = "Speak as Grand Duke Eldar Garamov (ask about grain, electors, Deep Reach, war)..."
		ph.add_child(_parley_input)

		var send_b := Button.new()
		send_b.text = "Speak"
		var do_speak := func():
			var msg := _parley_input.text.strip_edges()
			if msg.is_empty():
				return
			_parley_input.text = ""
			_parley_log.append_text("\n[b]Eldar Garamov:[/b] %s\n" % msg)
			_parley_log.append_text("%s\n" % CampaignState.generate_offline_parley_reply(_active_parley_char, msg))
		send_b.pressed.connect(do_speak)
		_parley_input.text_submitted.connect(func(_t): do_speak.call())
		ph.add_child(send_b)

	var populate_list := func(q: String):
		for c in list_vb.get_children():
			c.queue_free()
		var ql := q.strip_edges().to_lower()
		var shown := 0
		for ch in Vault.characters:
			if not filter_settlement.is_empty() and str(ch.get("locationId", "")) != filter_settlement and not (filter_settlement == "blackthorne_keep" and bool(ch.get("atBlackthorneDay1", false))):
				continue
			var hay := (str(ch.get("name", "")) + " " + str(ch.get("title", "")) + " " + str(ch.get("role", ""))).to_lower()
			if not ql.is_empty() and not hay.contains(ql):
				continue
			var b := Button.new()
			b.text = "%s — %s" % [str(ch.get("name", "")), str(ch.get("role", "")).capitalize()]
			b.alignment = HORIZONTAL_ALIGNMENT_LEFT
			b.custom_minimum_size = Vector2(0, 38)
			b.pressed.connect(func(): render_dossier.call(ch))
			list_vb.add_child(b)
			shown += 1
			if shown >= 60:
				break

	search.text_changed.connect(populate_list)
	populate_list.call("")
	if not Vault.characters.is_empty():
		render_dossier.call(Vault.characters[0])

func _open_realm_modal() -> void:
	var root := _open_modal_root("GARAMOV DOMAIN (18,240 km² · 565 km FRONTIER) & LAWFUL DEEP REACH")
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(scroll)
	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 12)
	scroll.add_child(vb)

	var dom_lbl := Label.new()
	dom_lbl.text = "Surveyed Territory: 18,240 km² · 565 km Closed Frontier · 121 Boundary Pillars · 387 Cairns · 31 Watch Stations · 31,600 Residents\nBlack Banner: %d Active / %d Sworn  |  Domain Wardens: %d  |  Winter Grain: %d tonnes" % [
		CampaignState.black_banner_active, CampaignState.black_banner_sworn, CampaignState.domain_wardens, CampaignState.winter_grain_t
	]
	dom_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	vb.add_child(dom_lbl)

	var b_grain := Button.new()
	b_grain.text = "Procure Goldmere Winter Grain (+320 t for 1,200 SM)"
	b_grain.custom_minimum_size = Vector2(420, 44)
	b_grain.pressed.connect(func():
		CampaignState.procure_winter_grain()
		_open_realm_modal()
	)
	vb.add_child(b_grain)

	var dr_head := Label.new()
	dr_head.text = "\nTHE DEEP REACH — LAWFUL SUBSURFACE ENGINEERING SERVICE (KORVIN VARGA)\nZero registered entrances inside surveyed Domain · Widow's Notch sealed"
	dr_head.add_theme_color_override("font_color", Color(0.92, 0.78, 0.44))
	vb.add_child(dr_head)

	for i in range(5):
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		vb.add_child(row)
		var l := Label.new()
		l.text = "Stratum %d — Mapped Survey: %d%%" % [i + 1, int(CampaignState.deep_reach_survey_pct[i])]
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(l)
		var sb := Button.new()
		sb.text = "Fund Survey (+8% / 600 SM)"
		var idx := i
		sb.pressed.connect(func():
			CampaignState.fund_deep_reach_survey(idx)
			_open_realm_modal()
		)
		row.add_child(sb)

	var ch_head := Label.new()
	ch_head.text = "\nRECENT SOVEREIGN CHRONICLE"
	ch_head.add_theme_color_override("font_color", Color(0.92, 0.78, 0.44))
	vb.add_child(ch_head)
	for entry in CampaignState.chronicle.slice(0, 8):
		var cl := Label.new()
		cl.text = "• " + str(entry)
		cl.autowrap_mode = TextServer.AUTOWRAP_WORD
		vb.add_child(cl)

func _open_electors_modal() -> void:
	var root := _open_modal_root("HIGH THRONE OF VALEDORN — SEVEN ELECTORS (%d / 7 PLEDGED · 4 REQUIRED)" % CampaignState.electors_pledged)
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	root.add_child(vb)
	for eid in CampaignState.elector_standings.keys():
		var rec: Dictionary = CampaignState.elector_standings[eid]
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 16)
		vb.add_child(row)
		var lbl := Label.new()
		lbl.text = "%s — Standing: %d/100  [%s]" % [str(rec["name"]), int(rec["standing"]), "PLEDGED" if bool(rec["pledged"]) else "UNDECIDED"]
		lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lbl.add_theme_color_override("font_color", Color(0.96, 0.84, 0.48) if bool(rec["pledged"]) else Color(0.90, 0.87, 0.80))
		row.add_child(lbl)
		if not bool(rec["pledged"]):
			var b := Button.new()
			b.text = "Dispatch Sealed Envoy (800 SM)"
			var id_cap := str(eid)
			b.pressed.connect(func():
				CampaignState.dispatch_elector_envoy(id_cap)
				_open_electors_modal()
			)
			row.add_child(b)

func _open_codex_modal() -> void:
	var root := _open_modal_root("SOVEREIGN ARCHIVE & STORY CARDS (%d CANONICAL CARDS)" % Vault.story_cards.size())
	var search := LineEdit.new()
	search.placeholder_text = "Search all 1,025 Story Cards (Eldar, Aurevannis, Valedorn, Red Thaw, Black Banner, Deep Reach...)"
	root.add_child(search)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 10)
	scroll.add_child(list_vb)

	var populate := func(q: String):
		for c in list_vb.get_children():
			c.queue_free()
		for card in Vault.search_story_cards(q, 24):
			var p := PanelContainer.new()
			p.add_theme_stylebox_override("panel", _make_vellum_style())
			var cv := VBoxContainer.new()
			p.add_child(cv)
			var ct := Label.new()
			ct.text = "%s  [%s]" % [str(card.get("title", "")), str(card.get("type", "Lore"))]
			ct.add_theme_font_size_override("font_size", 16)
			ct.add_theme_color_override("font_color", Color(0.12, 0.08, 0.05))
			cv.add_child(ct)
			var ce := Label.new()
			ce.text = str(card.get("entry", "")).substr(0, 420)
			ce.autowrap_mode = TextServer.AUTOWRAP_WORD
			ce.add_theme_font_size_override("font_size", 13)
			ce.add_theme_color_override("font_color", Color(0.18, 0.13, 0.09))
			cv.add_child(ce)
			list_vb.add_child(p)

	search.text_changed.connect(populate)
	populate.call("")

func _refresh_hud() -> void:
	if lbl_date == null:
		return
	lbl_treasury.text = "Treasury: %d SM" % CampaignState.treasury_sm
	lbl_grain.text = "Grain: %d t" % CampaignState.winter_grain_t
	lbl_banner.text = "Banner: %d/%d" % [CampaignState.black_banner_active, CampaignState.black_banner_sworn]
	lbl_electors.text = "Electors: %d/7" % CampaignState.electors_pledged
	lbl_date.text = CampaignState.get_date_label()
	for i in range(speed_buttons.size()):
		speed_buttons[i].modulate = Color(1.0, 0.88, 0.56) if i == CampaignState.speed else Color(0.8, 0.8, 0.8)

func _on_track_changed(title: String, _mood: String) -> void:
	if lbl_track != null:
		lbl_track.text = "♪ " + title.substr(0, 26)

func _process(_delta: float) -> void:
	if battle_hud.visible:
		lbl_battle_status.text = battle_3d.get_summary_text()

func _build_keep_hud() -> void:
	keep_hud = Control.new()
	keep_hud.set_anchors_preset(Control.PRESET_FULL_RECT)
	keep_hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	keep_hud.visible = false
	add_child(keep_hud)

	var top_bar := PanelContainer.new()
	top_bar.anchor_left = 0.5
	top_bar.anchor_right = 0.5
	top_bar.offset_left = -360
	top_bar.offset_right = 360
	top_bar.offset_top = 14
	top_bar.offset_bottom = 62
	top_bar.add_theme_stylebox_override("panel", _make_oak_panel_style(true))
	keep_hud.add_child(top_bar)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 14)
	top_bar.add_child(hb)

	var lbl_k := Label.new()
	lbl_k.text = "BLACKTHORNE KEEP GREAT HALL  ·  WASD Move · Right-Drag Orbit · [E] Parley / Armory · [F] Inspect"
	lbl_k.add_theme_font_size_override("font_size", 13)
	lbl_k.add_theme_color_override("font_color", Color(0.95, 0.90, 0.78))
	hb.add_child(lbl_k)

	var b_ret := Button.new()
	b_ret.text = "Return to 3D Atlas [K]"
	b_ret.pressed.connect(func() -> void: _set_keep_mode(false))
	hb.add_child(b_ret)

	interact_prompt = PanelContainer.new()
	interact_prompt.anchor_left = 0.5
	interact_prompt.anchor_right = 0.5
	interact_prompt.anchor_top = 0.80
	interact_prompt.anchor_bottom = 0.80
	interact_prompt.offset_left = -180
	interact_prompt.offset_right = 180
	interact_prompt.offset_top = -22
	interact_prompt.offset_bottom = 22
	interact_prompt.visible = false
	interact_prompt.add_theme_stylebox_override("panel", _make_oak_panel_style(true))
	keep_hud.add_child(interact_prompt)

	lbl_interact = Label.new()
	lbl_interact.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_interact.add_theme_color_override("font_color", Color(0.98, 0.86, 0.48))
	interact_prompt.add_child(lbl_interact)

func _on_interact_prompt_changed(prompt_text: String, vis: bool) -> void:
	if interact_prompt == null:
		return
	lbl_interact.text = prompt_text
	interact_prompt.visible = vis and keep_hud.visible

func _set_keep_mode(active_keep: bool) -> void:
	if damage_numbers != null:
		damage_numbers.clear_all()
	if active_keep:
		_close_modal()
		settlement_card.visible = false
		title_overlay.visible = false
		campaign_hud.visible = false
		battle_hud.visible = false
		battle_3d.visible = false
		battle_3d.active = false
		world_3d.visible = false
		keep_hud.visible = true
		keep_3d.enter_keep()
	else:
		keep_3d.exit_keep()
		keep_hud.visible = false
		world_3d.visible = true
		world_3d.camera.make_current()
		campaign_hud.visible = true
		AudioManager.play_mood("campaign")

func _open_settings_modal() -> void:
	var root := _open_modal_root("SOVEREIGN ENGINE SETTINGS (GODOT 4.8 VULKAN FORWARD+)")
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 14)
	root.add_child(vb)

	var chk_vsync := CheckButton.new()
	chk_vsync.text = "VSync (Lock Frame Pacing)"
	chk_vsync.button_pressed = GameSettings.vsync_enabled
	chk_vsync.toggled.connect(func(v: bool) -> void:
		GameSettings.vsync_enabled = v
		GameSettings.apply_settings()
	)
	vb.add_child(chk_vsync)

	var chk_crouch := CheckButton.new()
	chk_crouch.text = "Accessibility: Toggle Crouch (Off = Hold Ctrl)"
	chk_crouch.button_pressed = GameSettings.toggle_crouch
	chk_crouch.toggled.connect(func(v: bool) -> void:
		GameSettings.toggle_crouch = v
	)
	vb.add_child(chk_crouch)

	var chk_tel := CheckButton.new()
	chk_tel.text = "Show Performance Telemetry Overlay (FPS, Draw Calls, Orphans)"
	chk_tel.button_pressed = telemetry_overlay.visible
	chk_tel.toggled.connect(func(v: bool) -> void:
		Events.telemetry_toggled.emit(v)
	)
	vb.add_child(chk_tel)

	var h_mus := HBoxContainer.new()
	var l_mus := Label.new()
	l_mus.text = "Music Bus Volume:"
	l_mus.custom_minimum_size = Vector2(220, 0)
	h_mus.add_child(l_mus)
	var sl_mus := HSlider.new()
	sl_mus.min_value = 0.0
	sl_mus.max_value = 1.0
	sl_mus.step = 0.05
	sl_mus.value = GameSettings.music_vol
	sl_mus.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sl_mus.value_changed.connect(func(val: float) -> void:
		GameSettings.music_vol = val
		GameSettings.apply_settings()
	)
	h_mus.add_child(sl_mus)
	vb.add_child(h_mus)

	var h_sfx := HBoxContainer.new()
	var l_sfx := Label.new()
	l_sfx.text = "SFX Bus Volume:"
	l_sfx.custom_minimum_size = Vector2(220, 0)
	h_sfx.add_child(l_sfx)
	var sl_sfx := HSlider.new()
	sl_sfx.min_value = 0.0
	sl_sfx.max_value = 1.0
	sl_sfx.step = 0.05
	sl_sfx.value = GameSettings.sfx_vol
	sl_sfx.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sl_sfx.value_changed.connect(func(val: float) -> void:
		GameSettings.sfx_vol = val
		GameSettings.apply_settings()
	)
	h_sfx.add_child(sl_sfx)
	vb.add_child(h_sfx)

	var b_save_cfg := Button.new()
	b_save_cfg.text = "Save Settings to user://settings.cfg"
	b_save_cfg.pressed.connect(func() -> void:
		GameSettings.save_settings()
		_close_modal()
	)
	vb.add_child(b_save_cfg)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed:
		if event.keycode == KEY_QUOTELEFT:
			Events.dev_console_toggled.emit(not dev_console.visible)
			return
		if event.keycode == KEY_F12:
			Events.telemetry_toggled.emit(not telemetry_overlay.visible)
			return
		if event.keycode == KEY_ESCAPE:
			if dev_console.visible:
				Events.dev_console_toggled.emit(false)
			elif modal_backdrop.visible:
				_close_modal()
			elif keep_hud.visible:
				_set_keep_mode(false)
			elif battle_hud.visible:
				_exit_battle()
			elif settlement_card.visible:
				settlement_card.visible = false
		elif event.keycode == KEY_K and (campaign_hud.visible or keep_hud.visible) and not modal_backdrop.visible:
			_set_keep_mode(not keep_hud.visible)
		elif event.keycode == KEY_HOME and campaign_hud.visible:
			world_3d.focus_settlement("blackthorne_keep", false)
		elif event.keycode == KEY_F5 and campaign_hud.visible:
			CampaignState.save_campaign()
		elif event.keycode == KEY_SPACE and campaign_hud.visible:
			CampaignState.set_speed(0 if CampaignState.speed > 0 else 1)

func _run_automated_smoke_test() -> void:
	## Rule #225: Boots menu -> campaign -> walkable Keep -> rigged Battle -> asserts <0.05m grip, 0 orphans, <1500 draw calls!
	var failed: bool = false
	await get_tree().create_timer(0.6).timeout
	_enter_campaign()
	await get_tree().create_timer(0.4).timeout
	_set_keep_mode(true)
	await get_tree().create_timer(0.5).timeout
	var keep_grip: float = keep_3d.eldar.rig.measure_hand_to_weapon_distance("right")
	print("[SMOKE] Keep Eldar right-hand grip distance: %.5f m" % keep_grip)
	if keep_grip >= 0.05:
		push_error("[SMOKE] FAIL: Keep grip distance %.4f >= 0.05m" % keep_grip)
		failed = true

	_set_keep_mode(false)
	_launch_battle("Smoke Test Vanguard")
	await get_tree().create_timer(0.8).timeout
	var battle_grip: float = battle_3d.get_max_socket_grip_error()
	var draw_calls: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	print("[SMOKE] Battle max hand-to-weapon grip distance: %.5f m | Draw Calls: %d" % [battle_grip, draw_calls])
	if battle_grip >= 0.05:
		push_error("[SMOKE] FAIL: Battle max grip distance %.4f >= 0.05m" % battle_grip)
		failed = true
	if draw_calls >= 1500:
		push_error("[SMOKE] FAIL: Draw calls %d >= 1500" % draw_calls)
		failed = true

	_exit_battle()
	await get_tree().create_timer(0.3).timeout
	WeaponSocketRig.clear_template_cache()
	var orphans: int = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
	print("[SMOKE] Orphan Nodes: %d | Eldar Canon: %d/100" % [orphans, int(Vault.characters[0].get("stats", {}).get("honour", 0))])
	if orphans > 0:
		push_error("[SMOKE] FAIL: Orphan node count %d > 0" % orphans)
		failed = true
	print("[SMOKE] RESULT: %s" % ("PASS" if not failed else "FAIL"))
	get_tree().quit(1 if failed else 0)

func _run_automated_qa_captures() -> void:
	var out_dir := Vault.resolve_repo_asset("scratch/godot_qa")
	DirAccess.make_dir_recursive_absolute(out_dir)

	await get_tree().create_timer(1.0).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("01_title_3d.png"))
	print("[QA] Saved 01_title_3d.png")

	_enter_campaign()
	world_3d.focus_settlement("blackthorne_keep", true)
	world_3d.target_cam_dist = 24.0
	world_3d.cam_dist = 24.0
	await get_tree().create_timer(0.7).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("02_campaign_map_3d.png"))
	print("[QA] Saved 02_campaign_map_3d.png")

	_show_settlement_card("blackthorne_keep")
	world_3d.set_lens("parchment")
	await get_tree().create_timer(0.5).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("03_parchment_settlement_3d.png"))
	print("[QA] Saved 03_parchment_settlement_3d.png")

	world_3d.set_lens("terrain")
	_open_court_modal()
	await get_tree().create_timer(0.5).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("04_court_parley.png"))
	print("[QA] Saved 04_court_parley.png")

	_launch_battle("Hostile Pass Vanguard")
	await get_tree().create_timer(0.9).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("05_tactical_battle_3d.png"))
	print("[QA] Saved 05_tactical_battle_3d.png")

	# 06: Close-up Eldar Garamov Hand-to-Weapon BoneAttachment3D Socket QA (<0.05m!)
	battle_3d.focus_socket_qa_camera()
	await get_tree().create_timer(0.4).timeout
	var max_grip_err: float = battle_3d.get_max_socket_grip_error()
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("06_socket_grip_closeup.png"))
	print("[QA] Saved 06_socket_grip_closeup.png (max_grip_dist=%.5f m)" % max_grip_err)

	# 07: Walkable 3D Blackthorne Keep Great Hall (3rd-Person Eldar + Court NPCs)
	_set_keep_mode(true)
	await get_tree().create_timer(0.7).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("07_walkable_keep_3d.png"))
	print("[QA] Saved 07_walkable_keep_3d.png")

	# 08: Settings Modal + Live Telemetry Overlay
	Events.telemetry_toggled.emit(true)
	_open_settings_modal()
	await get_tree().create_timer(0.4).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("08_settings_telemetry.png"))
	print("[QA] Saved 08_settings_telemetry.png")

	WeaponSocketRig.clear_template_cache()
	get_tree().quit()

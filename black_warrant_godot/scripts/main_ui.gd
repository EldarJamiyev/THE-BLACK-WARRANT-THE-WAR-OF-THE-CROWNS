extends Control
## MainUI — Modular Sovereign Screen & Signal Coordinator (< 680 lines).
## Delegates modals, outcomes, smoke test & QA benchmark cleanly to res://src/ui/main_ui_modules/.

const TITLE_SCN: PackedScene = preload("res://ui/screens/title_screen.tscn")
const CAMPAIGN_HUD_SCN: PackedScene = preload("res://ui/hud/campaign_hud.tscn")
const INSPECTOR_SCN: PackedScene = preload("res://ui/screens/settlement_inspector.tscn")
const BATTLE_HUD_SCN: PackedScene = preload("res://ui/hud/battle_hud.tscn")
const KEEP_HUD_SCN: PackedScene = preload("res://ui/hud/keep_hud.tscn")
const TOAST_SCN: PackedScene = preload("res://ui/components/notification_toast.tscn")
const COURT_SCN: PackedScene = preload("res://ui/screens/royal_court.tscn")
const ARCHIVE_SCN: PackedScene = preload("res://ui/screens/sovereign_archive.tscn")
const DOMAIN_SCN: PackedScene = preload("res://ui/screens/domain_crowns_panel.tscn")
const SETTINGS_SCN: PackedScene = preload("res://ui/screens/settings_screen.tscn")
const DOSSIER_BOOK_SCN: PackedScene = preload("res://ui/screens/character_dossier_book.tscn")
const FORTIFICATION_DOSSIER_SCRIPT: Script = preload("res://ui/screens/fortification_dossier.gd")

const _UIModals := preload("res://src/ui/main_ui_modules/main_ui_modals.gd")
const _UIOutcomes := preload("res://src/ui/main_ui_modules/main_ui_outcomes.gd")
const _UISmoke := preload("res://src/ui/main_ui_modules/main_ui_smoke_test.gd")
const _UIQA := preload("res://src/ui/main_ui_modules/main_ui_qa_bench.gd")

@onready var world_3d: Node3D = $"../World3D"
@onready var battle_3d: Node3D = $"../Battle3D"
@onready var keep_3d: Node3D = $"../Keep3D"
@onready var duel_3d: Node3D = $"../Duel3D"

var labels_layer: Control
var title_screen: TitleScreen
var campaign_hud: CampaignHUD
var settlement_inspector: SettlementInspector
var battle_hud: BattleHUD
var keep_hud: KeepHUD
var combat_hud: CombatReticleHUD
var toast: NotificationToast
var damage_numbers: DamageNumbersLayer
var telemetry_overlay: TelemetryOverlay
var dev_console: DevConsole
var adaptive_graphics: AdaptiveGraphics
var cinematic_post_fx: Node = null

var modal_backdrop: ColorRect
var _modal_frame: PanelContainer
var modal_title: Label
var modal_sub: Label
var modal_body: Control
var _active_court_screen: RoyalCourtScreen
var _active_domain_screen: DomainCrownsPanel
var _active_keep_fortification_dossier: Control
var _keep_fortification_dossier_fullscreen: bool = false
var _active_encounter_fight_btn: Button = null
var _active_overlay_scene_3d: Node3D = null
var _fade_veil: ColorRect
var _fade_tween: Tween
var _ui_state_machine: RefCounted = null
var _alert_medallions: Control = null
var _chronicle_drawer: Control = null
var _ui_state_tester: Control = null
var _council_drawer: Control = null
var _grand_sim_drawer: Control = null
var _confirm_modal: Control = null
var _system_state_views: Control = null
var _scheme_workspace: Control = null
var _reckoning_ledger: Control = null
var _military_war_drawer: Control = null
var _wave13_coord: RefCounted = null
var _wave13_quick_bar: PanelContainer = null
var _council_user_hidden: bool = false
var _automated_run: bool = false
var _last_duel_spec: Dictionary = {}
var _duel_return_to_keep: bool = false
var _active_battle_party_id: String = ""
var _duel_claimed_party_ids: Dictionary = {}

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	theme = UITokens.build_global_theme()

	labels_layer = Control.new()
	labels_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	labels_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(labels_layer)
	world_3d.bind_labels_layer(labels_layer)

	_instantiate_modular_ui()
	_connect_signals()

	adaptive_graphics = AdaptiveGraphics.new()
	adaptive_graphics.name = "AdaptiveGraphics"
	adaptive_graphics.bind_scenes(world_3d, battle_3d, keep_3d)
	add_child(adaptive_graphics)

	campaign_hud.refresh_state()
	keep_3d.process_mode = Node.PROCESS_MODE_DISABLED
	battle_3d.process_mode = Node.PROCESS_MODE_DISABLED
	duel_3d.process_mode = Node.PROCESS_MODE_DISABLED
	_sync_world_labels_visibility()
	AudioManager.play_mood("title")

	if OS.get_cmdline_user_args().has("--smoke-test"):
		_automated_run = true
		_run_automated_smoke_test()
	elif OS.get_cmdline_user_args().has("--capture-qa"):
		_automated_run = true
		_run_automated_qa_captures()
	elif OS.get_cmdline_user_args().has("--benchmark-vulkan"):
		_automated_run = true
		_run_vulkan_benchmark()

func _instantiate_modular_ui() -> void:
	title_screen = TITLE_SCN.instantiate() as TitleScreen
	add_child(title_screen)
	campaign_hud = CAMPAIGN_HUD_SCN.instantiate() as CampaignHUD
	campaign_hud.visible = false
	add_child(campaign_hud)
	settlement_inspector = INSPECTOR_SCN.instantiate() as SettlementInspector
	add_child(settlement_inspector)
	battle_hud = BATTLE_HUD_SCN.instantiate() as BattleHUD
	add_child(battle_hud)
	keep_hud = KEEP_HUD_SCN.instantiate() as KeepHUD
	add_child(keep_hud)
	combat_hud = CombatReticleHUD.new()
	combat_hud.name = "CombatReticleHUD"
	add_child(combat_hud)
	toast = TOAST_SCN.instantiate() as NotificationToast
	add_child(toast)
	_build_modal_shell()
	damage_numbers = DamageNumbersLayer.new()
	add_child(damage_numbers)
	var tel_layer := CanvasLayer.new()
	tel_layer.name = "TelemetryCanvasLayer"
	tel_layer.layer = 95
	add_child(tel_layer)
	telemetry_overlay = TelemetryOverlay.new()
	telemetry_overlay.bind_scene_roots([world_3d, keep_3d, battle_3d, duel_3d])
	tel_layer.add_child(telemetry_overlay)
	dev_console = DevConsole.new()
	add_child(dev_console)
	if ResourceLoader.exists("res://src/visuals/cinematic_post_fx.gd"):
		var pfx_scr: GDScript = ResourceLoader.load("res://src/visuals/cinematic_post_fx.gd") as GDScript
		if pfx_scr != null:
			cinematic_post_fx = pfx_scr.new() as Node
			if cinematic_post_fx != null:
				cinematic_post_fx.name = "CinematicPostFX"
				add_child(cinematic_post_fx)
				if cinematic_post_fx.has_method("set_scene_preset"):
					cinematic_post_fx.call("set_scene_preset", "NorthernWinterFilm", true)
	_fade_veil = ColorRect.new()
	_fade_veil.z_index = 90
	_fade_veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade_veil.color = Color(0.04, 0.03, 0.02, 0.0)
	_fade_veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_fade_veil)
	_instantiate_wave13_ui()

func _exit_tree() -> void:
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
		_fade_tween = null

func _pulse_scene_fade() -> void:
	if _automated_run or _fade_veil == null:
		return
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
	_fade_veil.color.a = 0.86
	_fade_tween = create_tween()
	_fade_tween.tween_property(_fade_veil, "color:a", 0.0, 0.25).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)

func _build_modal_shell() -> void:
	modal_backdrop = ColorRect.new()
	modal_backdrop.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_backdrop.color = Color(0.03, 0.025, 0.02, 0.78)
	modal_backdrop.visible = false
	add_child(modal_backdrop)

	var frame := PanelContainer.new()
	_modal_frame = frame
	frame.anchor_left = 0.08
	frame.anchor_right = 0.92
	frame.anchor_top = 0.09
	frame.anchor_bottom = 0.92
	var frame_sb := StyleBoxFlat.new()
	frame_sb.bg_color = Color(0.082, 0.094, 0.110, 0.98)
	frame_sb.border_color = UITokens.BRASS
	frame_sb.set_border_width_all(2)
	frame_sb.set_corner_radius_all(4)
	frame_sb.shadow_color = Color(0.0, 0.0, 0.0, 0.72)
	frame_sb.shadow_size = 18
	frame.add_theme_stylebox_override("panel", frame_sb)
	modal_backdrop.add_child(frame)

	var root_vb := VBoxContainer.new()
	root_vb.add_theme_constant_override("separation", 0)
	frame.add_child(root_vb)
	var hdr_bar := PanelContainer.new()
	hdr_bar.add_theme_stylebox_override("panel", UITokens.make_walnut_header_style())
	root_vb.add_child(hdr_bar)
	var hdr := HBoxContainer.new()
	hdr_bar.add_child(hdr)
	var tvb := VBoxContainer.new()
	tvb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tvb.add_theme_constant_override("separation", 1)
	hdr.add_child(tvb)
	modal_title = Label.new()
	UITokens.style_display_label(modal_title, 25, UITokens.BRASS_BRIGHT)
	tvb.add_child(modal_title)
	modal_sub = Label.new()
	UITokens.style_ui_label(modal_sub, 11, UITokens.IVORY_MUTED)
	tvb.add_child(modal_sub)

	var b_close := Button.new()
	b_close.text = "Close (Esc)"
	b_close.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_close.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	b_close.add_theme_color_override("font_color", UITokens.DILEMMA_INK)
	b_close.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_close.pressed.connect(_close_modal)
	hdr.add_child(b_close)

	var body_pad := MarginContainer.new()
	body_pad.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body_pad.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_pad.add_theme_constant_override("margin_left", 20)
	body_pad.add_theme_constant_override("margin_right", 20)
	body_pad.add_theme_constant_override("margin_top", 16)
	body_pad.add_theme_constant_override("margin_bottom", 16)
	root_vb.add_child(body_pad)
	modal_body = Control.new()
	modal_body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	modal_body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_pad.add_child(modal_body)

func _connect_signals() -> void:
	Events.archive_requested.connect(_open_archive_screen)
	title_screen.begin_campaign_requested.connect(_enter_campaign)
	title_screen.begin_unlanded_requested.connect(func(culture_id: String) -> void:
		CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_UNLANDED, culture_id)
		_enter_campaign()
	)
	title_screen.continue_campaign_requested.connect(func() -> void:
		if CampaignState.load_campaign():
			_enter_campaign()
	)
	title_screen.open_archive_requested.connect(func() -> void: _open_archive_screen())
	title_screen.exit_requested.connect(func() -> void: get_tree().quit())

	campaign_hud.nav_selected.connect(_on_nav_selected)
	campaign_hud.lens_selected.connect(func(lid: String) -> void: world_3d.set_lens(lid))
	campaign_hud.focus_home_requested.connect(func() -> void: world_3d.focus_settlement("blackthorne_keep", false))
	campaign_hud.bookmark_requested.connect(func(sid: String) -> void:
		CampaignState.selected_settlement_id = sid
		world_3d.focus_settlement(sid, false)
		settlement_inspector.inspect_settlement(sid)
	)
	campaign_hud.save_requested.connect(func() -> void:
		if CampaignState.save_campaign():
			toast.show_message("Sovereign Chronicle sealed and saved.")
	)

	settlement_inspector.march_requested.connect(func(sid: String) -> void:
		settlement_inspector.visible = false
		CampaignState.command_march_to(sid)
	)
	settlement_inspector.battle_requested.connect(_launch_battle)
	settlement_inspector.court_requested.connect(func() -> void: _open_court_screen(""))
	settlement_inspector.parley_character_requested.connect(func(cid: String) -> void: _open_court_screen(cid))
	settlement_inspector.fortification_dossier_requested.connect(func() -> void: _open_keep_fortification_dossier(false))
	settlement_inspector.settlement_hub_action_requested.connect(func(sid: String, act_id: String) -> void:
		settlement_inspector.visible = false
		var sheet: Control = SettlementHubModals.build_hub_sheet(sid, act_id, _close_modal, _launch_duel, _launch_siege, func() -> void: _set_keep_mode(true), _on_hub_scene_launch_requested)
		var full_size_hub: bool = act_id in ["market", "smithy", "recruit", "troops", "fief", "council", "dynasty"]
		_open_modal("%s · %s" % [sid.replace("_", " ").to_upper(), act_id.to_upper()], "LIVING SETTLEMENT HUB", sheet, not full_size_hub)
	)

	battle_hud.order_issued.connect(func(oid: String) -> void: battle_3d.issue_order(oid))
	battle_hud.exit_requested.connect(_exit_battle)
	keep_hud.return_to_atlas_requested.connect(func() -> void: _set_keep_mode(false))

	world_3d.settlement_clicked.connect(func(sid: String) -> void:
		CampaignState.selected_settlement_id = sid
		settlement_inspector.inspect_settlement(sid)
		world_3d.focus_settlement(sid, false)
	)
	world_3d.settlement_right_clicked.connect(func(sid: String) -> void:
		settlement_inspector.visible = false
		CampaignState.command_march_to(sid)
	)
	world_3d.terrain_march_clicked.connect(func() -> void: settlement_inspector.visible = false)
	world_3d.party_encounter_clicked.connect(_open_party_encounter_modal)
	if world_3d.has_signal("travel_status_changed"):
		world_3d.travel_status_changed.connect(campaign_hud.update_travel_status)
	if world_3d.has_signal("encounter_prompt_requested"):
		world_3d.encounter_prompt_requested.connect(_open_party_encounter_modal)
	battle_3d.battle_finished.connect(_on_battle_finished)
	battle_3d.combat_callout.connect(func(msg: String, col: Color) -> void:
		if combat_hud != null: combat_hud.show_callout(msg, col)
	)
	duel_3d.duel_finished.connect(_on_duel_finished)
	duel_3d.combat_callout.connect(func(msg: String, col: Color) -> void:
		if combat_hud != null: combat_hud.show_callout(msg, col)
	)
	CampaignState.state_changed.connect(func() -> void: campaign_hud.refresh_state())
	CampaignState.dispatch_offered.connect(_open_dispatch_modal)
	CampaignState.encounter_triggered.connect(_open_party_encounter_modal)
	CampaignState.chronicle_logged.connect(func(entry: String) -> void:
		if (campaign_hud.visible or keep_hud.visible) and not modal_backdrop.visible:
			toast.show_message(entry, 3.5)
	)
	AudioManager.track_changed.connect(func(t: String, _m: String) -> void: campaign_hud.set_track_title(t))
	Events.interact_prompt_changed.connect(func(p: String, v: bool) -> void: keep_hud.set_interact_prompt(p, v))
	Events.parley_requested.connect(func(cid: String) -> void: _open_court_screen(cid))
	Events.cedric_choice_requested.connect(_open_cedric_choice_modal)
	Events.duel_requested.connect(_launch_duel)
	Events.keep_mode_requested.connect(_set_keep_mode)
	Events.battle_requested.connect(_launch_battle)

func _sync_world_labels_visibility() -> void:
	if labels_layer != null:
		var in_duel: bool = (duel_3d != null and duel_3d.visible)
		labels_layer.visible = campaign_hud.visible and not modal_backdrop.visible and not keep_hud.visible and not battle_hud.visible and not title_screen.visible and not in_duel
	_sync_wave13_chrome_visibility()

func _set_post_fx_preset(preset_name: String) -> void:
	if cinematic_post_fx != null and is_instance_valid(cinematic_post_fx) and cinematic_post_fx.has_method("set_scene_preset"):
		cinematic_post_fx.call("set_scene_preset", preset_name, false)

func _enter_campaign() -> void:
	_pulse_scene_fade()
	_set_post_fx_preset("NorthernWinterFilm")
	title_screen.visible = false
	campaign_hud.visible = true
	campaign_hud.set_active_nav("war_table")
	world_3d.title_orbit_mode = false
	world_3d.focus_settlement(CampaignState.player_location_id, false)
	AudioManager.play_mood("campaign")
	_ensure_wave13_coordinator()
	_refresh_wave13_live_data()
	_sync_world_labels_visibility()

func _on_nav_selected(tab_id: String) -> void:
	campaign_hud.set_active_nav(tab_id)
	match tab_id:
		"war_table": _close_modal()
		"keep": _set_keep_mode(true)
		"court": _open_court_screen("")
		"party": _open_party_screen()
		"domain": _open_domain_screen(false)
		"host": _launch_battle("Hostile Frontier Column", battle_3d.resolve_biome_for_encounter("greybridge", CampaignState.player_location_id, false))
		"crowns": _open_domain_screen(true)
		"archive": _open_archive_screen()
		"reckoning": _open_halvar_reckoning_screen()
		"settings": _open_settings_screen()

func _open_modal(title_text: String, sub_text: String, content: Control, compact: bool = false) -> void:
	if is_instance_valid(_active_keep_fortification_dossier) and content != _active_keep_fortification_dossier:
		_release_keep_fortification_dossier()
	if toast != null: toast.dismiss_immediately()
	if campaign_hud != null: campaign_hud.clear_all_rail_tooltips()
	if keep_3d != null and keep_3d.eldar != null: keep_3d.eldar.set_keep_mouse_captured(false)
	for c: Node in modal_body.get_children():
		c.queue_free()
	if _modal_frame != null:
		if compact:
			modal_backdrop.color = Color(0.03, 0.025, 0.02, 0.46)
			_modal_frame.anchor_left = 0.5; _modal_frame.anchor_right = 0.5
			_modal_frame.anchor_top = 0.5; _modal_frame.anchor_bottom = 0.5
			_modal_frame.offset_left = -440; _modal_frame.offset_right = 440
			_modal_frame.offset_top = -240; _modal_frame.offset_bottom = 240
		else:
			modal_backdrop.color = Color(0.03, 0.025, 0.02, 0.54 if title_text.contains("SETTINGS") else 0.72)
			_modal_frame.anchor_left = 0.08; _modal_frame.anchor_right = 0.92
			_modal_frame.anchor_top = 0.09; _modal_frame.anchor_bottom = 0.92
			_modal_frame.offset_left = 0; _modal_frame.offset_right = 0
			_modal_frame.offset_top = 0; _modal_frame.offset_bottom = 0
	modal_title.text = title_text
	modal_sub.text = sub_text
	modal_sub.add_theme_color_override("font_color", Color("#DDD0B6"))
	content.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_body.add_child(content)
	modal_backdrop.visible = true
	if not _automated_run:
		modal_backdrop.modulate.a = 0.0
		create_tween().tween_property(modal_backdrop, "modulate:a", 1.0, 0.15).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_sync_world_labels_visibility()

func _close_modal() -> void:
	if _keep_fortification_dossier_fullscreen:
		_release_keep_fortification_dossier()
	modal_backdrop.visible = false
	_active_court_screen = null
	_active_domain_screen = null
	if campaign_hud != null: campaign_hud.clear_all_rail_tooltips()
	if keep_hud.visible and keep_3d != null and keep_3d.eldar != null: keep_3d.eldar.set_keep_mouse_captured(true)
	if campaign_hud.visible: campaign_hud.set_active_nav("war_table")
	_sync_world_labels_visibility()

func _open_party_screen() -> void:
	_open_modal("THE BLACK BANNER · PARTY & PRISONERS", "8-CULTURE TROOP TREES · XP PROMOTIONS · WAGES · CAPTIVES [P]", PartyScreen.new())

func _open_court_screen(focus_char_id: String) -> void:
	var scr: RoyalCourtScreen = COURT_SCN.instantiate() as RoyalCourtScreen
	scr.initial_focus_id = focus_char_id
	scr.dossier_book_requested.connect(_open_dossier_book_screen)
	_open_modal("THE ROYAL COURT", "%d CANONICAL PERSONS · ARISTOCRATIC DOSSIERS & CANDLELIT PARLEY" % Vault.characters.size(), scr)
	_active_court_screen = scr

func _open_dossier_book_screen(ch: Dictionary, back_context: Dictionary = {}) -> void:
	if bool(ch.get("hiddenUntilEvidence", false)) and not bool(CampaignState.six_character_cycle.get("warden_identity_known", false)):
		return
	var context_copy: Dictionary = back_context.duplicate(true)
	if context_copy.is_empty():
		context_copy = {"kind": "court", "character_id": str(ch.get("id", ""))}
	var current_character_id: String = str(ch.get("id", ""))
	var book: CharacterDossierBook = DOSSIER_BOOK_SCN.instantiate() as CharacterDossierBook
	book.back_requested.connect(func() -> void: _restore_dossier_context(context_copy))
	book.open_character_requested.connect(func(target_id: String) -> void:
		var target: Dictionary = Vault.characters_by_id.get(target_id, {}) as Dictionary
		if not target.is_empty():
			_open_dossier_book_screen(target, {"kind": "dossier", "character_id": current_character_id, "back_context": context_copy.duplicate(true)})
	)
	book.locate_on_atlas_requested.connect(_focus_settlement_from_modal)
	_open_modal("SOVEREIGN ARCHIVE · CHARACTER DOSSIER · %s" % str(ch.get("name", "")).to_upper(), "GARAMOV DOMAIN · BLACKTHORNE KEEP · CAMPAIGN DAY 1", book)
	book.populate(ch)

func _focus_settlement_from_modal(sid: String) -> void:
	_close_modal()
	if keep_hud.visible: _set_keep_mode(false)
	CampaignState.selected_settlement_id = sid
	world_3d.focus_settlement(sid, false)
	settlement_inspector.inspect_settlement(sid)

func _restore_dossier_context(context: Dictionary) -> void:
	match str(context.get("kind", "court")):
		"archive": _open_archive_screen()
		"domain": _open_domain_screen(bool(context.get("show_crowns", true)))
		"court": _open_court_screen(str(context.get("character_id", "")))
		"dossier":
			var parent: Dictionary = Vault.characters_by_id.get(str(context.get("character_id", "")), {}) as Dictionary
			if not parent.is_empty(): _open_dossier_book_screen(parent, context.get("back_context", {}) as Dictionary)
			else: _open_court_screen("")
		_: _open_court_screen("")

func _open_character_dossier_by_id(character_id: String) -> void:
	var ch: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	if not ch.is_empty(): _open_dossier_book_screen(ch)

func _open_archive_character_dossier_by_id(character_id: String) -> void:
	var ch: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	if not ch.is_empty(): _open_dossier_book_screen(ch, {"kind": "archive"})

func _open_elector_character_dossier_by_id(character_id: String) -> void:
	var ch: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	if not ch.is_empty(): _open_dossier_book_screen(ch, {"kind": "domain", "show_crowns": true})

func _open_archive_screen() -> void:
	var scr: SovereignArchiveScreen = ARCHIVE_SCN.instantiate() as SovereignArchiveScreen
	scr.locate_settlement_requested.connect(_focus_settlement_from_modal)
	scr.open_character_requested.connect(_open_archive_character_dossier_by_id)
	_open_modal("THE GRAND ARCHIVE", "%d CANONICAL RECORDS · BLACKTHORNE ROYAL ARCHIVE & CHRONICLE" % Vault.story_cards.size(), scr)

func _open_domain_screen(show_crowns: bool) -> void:
	var scr: DomainCrownsPanel = DOMAIN_SCN.instantiate() as DomainCrownsPanel
	scr.open_character_requested.connect(_open_elector_character_dossier_by_id)
	scr.locate_settlement_requested.connect(_focus_settlement_from_modal)
	_active_domain_screen = scr
	if show_crowns:
		_open_modal("FOREIGN CROWNS", "SEVEN ELECTORS OF VALEDORN · HIGH THRONE SUCCESSION", scr)
		scr.show_crowns()
	else:
		_open_modal("THE DOMAIN", "GARAMOV DOMAIN · 18,240 KM² CLOSED FRONTIER & FIVE-STRATUM DEEP REACH", scr)
		scr.show_domain()

func _open_keep_fortification_dossier(expanded: bool) -> void:
	if not Vault.settlements_by_id.has("blackthorne_keep"):
		return
	if _keep_fortification_dossier_fullscreen:
		_close_modal()
	else:
		_release_keep_fortification_dossier()
	settlement_inspector.visible = false
	var dossier: Control = FORTIFICATION_DOSSIER_SCRIPT.new() as Control
	_active_keep_fortification_dossier = dossier
	_keep_fortification_dossier_fullscreen = expanded
	dossier.call("configure", expanded)
	dossier.connect("expanded_requested", Callable(self, "_on_keep_dossier_expansion_requested"))
	dossier.connect("close_requested", Callable(self, "_on_keep_dossier_close_requested"))
	if expanded:
		_open_modal(
			"BLACKTHORNE KEEP · FORTIFICATION DOSSIER",
			"LIVE KEEP GARRISON · DOMAIN DEFENCE · WINTER STORES · CONSTRUCTION",
			dossier,
			false
		)
	else:
		# A true left task drawer keeps the 3D map mounted and clickable outside
		# its bounds; it does not raise the modal click-shield over the world.
		dossier.anchor_left = 0.0
		dossier.anchor_right = 0.0
		dossier.anchor_top = 0.0
		dossier.anchor_bottom = 1.0
		dossier.offset_left = 18.0
		dossier.offset_right = 518.0
		dossier.offset_top = 82.0
		dossier.offset_bottom = -18.0
		dossier.z_index = 220
		dossier.mouse_filter = Control.MOUSE_FILTER_STOP
		add_child(dossier)

func _release_keep_fortification_dossier() -> void:
	if is_instance_valid(_active_keep_fortification_dossier):
		_active_keep_fortification_dossier.queue_free()
	_active_keep_fortification_dossier = null
	_keep_fortification_dossier_fullscreen = false

func _on_keep_dossier_close_requested() -> void:
	if _keep_fortification_dossier_fullscreen:
		_close_modal()
	else:
		_release_keep_fortification_dossier()

func _on_keep_dossier_expansion_requested(expanded: bool) -> void:
	if _keep_fortification_dossier_fullscreen:
		_close_modal()
	else:
		_release_keep_fortification_dossier()
	_open_keep_fortification_dossier(expanded)

func _open_settings_screen() -> void:
	var scr: SettingsScreen = SETTINGS_SCN.instantiate() as SettingsScreen
	scr.saved_and_closed.connect(_close_modal)
	_open_modal("GAME & ACCESSIBILITY", "GODOT 4.8 VULKAN FORWARD+ · AUDIO BUSES · CONTROLS", scr)

func _open_kingdom_council_modal() -> void:
	_open_modal("KINGDOM COUNCIL & LAWS", "20 STATUTES · AI VASSAL BALLOTS (vote_policy) · FIEFS · ARMIES", KingdomCouncilUI.new(), false)

# --- 3D Scene Transitions (Siege, Walkable Hubs, Battle, Duel, Keep) ---
func _launch_siege(settlement_id: String) -> void:
	_pulse_scene_fade()
	_set_post_fx_preset("SiegeEmber")
	_close_modal()
	_exit_overlay_scene_3d()
	if not ResourceLoader.exists("res://src/battle/siege_3d.gd"): return
	var siege_scr: GDScript = ResourceLoader.load("res://src/battle/siege_3d.gd") as GDScript
	if siege_scr == null: return
	var siege_node: Node3D = siege_scr.new() as Node3D
	if siege_node == null: return
	_active_overlay_scene_3d = siege_node
	get_parent().add_child(siege_node)
	siege_node.call("start_siege_assault", settlement_id, CampaignState.siege_sim.get_status())
	if siege_node.has_signal("siege_result_ready"):
		siege_node.connect("siege_result_ready", func(res: Dictionary) -> void:
			if bool(res.get("victory", false)):
				CampaignState.kingdom_sim.ensure_fief(settlement_id)
				CampaignState.add_chronicle("Siege victory at %s!" % settlement_id.replace("_", " ").capitalize())
			_exit_overlay_scene_3d()
			CampaignState.state_changed.emit()
		)
	elif siege_node.has_signal("siege_completed"):
		siege_node.connect("siege_completed", func(victory: bool, sid: String, _breaches: int) -> void:
			if victory:
				CampaignState.kingdom_sim.ensure_fief(sid)
				CampaignState.add_chronicle("Siege victory at %s!" % sid.replace("_", " ").capitalize())
			_exit_overlay_scene_3d()
			CampaignState.state_changed.emit()
		)
	_sync_world_labels_visibility()

func _on_hub_scene_launch_requested(scene_key: String, settlement_id: String) -> void:
	match scene_key:
		"tavern_3d": _launch_tavern_3d(settlement_id)
		"alley_skirmish_3d": _launch_alley_skirmish_3d(settlement_id)
		"hideout_raid_3d": _launch_hideout_raid_3d(settlement_id)
		"market_square_3d": _launch_market_square_3d(settlement_id)
		"frostgate_hall_3d": _launch_frostgate_hall_3d(settlement_id)
		"siege_defense_3d": _launch_siege_defense_3d(settlement_id)

func _launch_overlay_scene_3d(script_path: String, settlement_id: String, setup_fn: Callable = Callable()) -> void:
	if not ResourceLoader.exists(script_path):
		toast.show_message("Scene pending integration: %s" % script_path.get_file())
		return
	var scr: GDScript = ResourceLoader.load(script_path) as GDScript
	if scr == null: return
	_pulse_scene_fade()
	_set_post_fx_preset("SiegeEmber")
	_close_modal()
	_exit_overlay_scene_3d()
	settlement_inspector.visible = false
	campaign_hud.visible = false
	keep_hud.visible = false
	keep_3d.exit_keep()
	keep_3d.process_mode = Node.PROCESS_MODE_DISABLED
	world_3d.visible = false
	world_3d.process_mode = Node.PROCESS_MODE_DISABLED
	var node: Node3D = scr.new() as Node3D
	if node == null:
		_exit_overlay_scene_3d()
		return
	_active_overlay_scene_3d = node
	get_parent().add_child(node)
	var sid: String = settlement_id if not settlement_id.is_empty() else CampaignState.player_location_id
	if node.has_method("setup_for_settlement"): node.call("setup_for_settlement", sid)
	if setup_fn.is_valid(): setup_fn.call(node, sid)
	if node.has_signal("scene_completed"):
		node.connect("scene_completed", func(_res: Dictionary) -> void:
			_exit_overlay_scene_3d()
			CampaignState.state_changed.emit()
		)
	if node.has_signal("exit_requested"):
		node.connect("exit_requested", func() -> void: _exit_overlay_scene_3d())
	if node.has_signal("siege_result_ready"):
		node.connect("siege_result_ready", func(res: Dictionary) -> void:
			if bool(res.get("victory", false)):
				CampaignState.add_chronicle("Siege defense victory at %s!" % sid.replace("_", " ").capitalize())
			_exit_overlay_scene_3d()
			CampaignState.state_changed.emit()
		)
	_sync_world_labels_visibility()

func _exit_overlay_scene_3d() -> void:
	if _active_overlay_scene_3d != null and is_instance_valid(_active_overlay_scene_3d):
		_active_overlay_scene_3d.queue_free()
	_active_overlay_scene_3d = null
	if world_3d != null:
		world_3d.process_mode = Node.PROCESS_MODE_INHERIT
		world_3d.visible = true
		if world_3d.camera != null: world_3d.camera.make_current()
	if campaign_hud != null and not title_screen.visible and not battle_hud.visible and not keep_hud.visible:
		campaign_hud.visible = true
		campaign_hud.set_active_nav("war_table")
	AudioManager.play_mood("campaign")
	_set_post_fx_preset("NorthernWinterFilm")
	_sync_world_labels_visibility()

func _launch_tavern_3d(settlement_id: String = "") -> void:
	_set_post_fx_preset("KeepHearthAmber")
	_launch_overlay_scene_3d("res://src/scenes/tavern_3d.gd", settlement_id, func(n: Node3D, _sid: String) -> void:
		if n.has_method("enter_scene"): n.call("enter_scene")
	)

func _launch_alley_skirmish_3d(settlement_id: String = "") -> void:
	_set_post_fx_preset("GreybridgeStorm")
	_launch_overlay_scene_3d("res://src/scenes/alley_skirmish_3d.gd", settlement_id, func(n: Node3D, _sid: String) -> void:
		if n.has_method("start_alley_brawl"): n.call("start_alley_brawl", 1)
	)

func _launch_hideout_raid_3d(settlement_id: String = "") -> void:
	_set_post_fx_preset("SiegeEmber")
	_launch_overlay_scene_3d("res://src/scenes/hideout_raid_3d.gd", settlement_id, func(n: Node3D, _sid: String) -> void:
		if n.has_method("start_hideout_raid"): n.call("start_hideout_raid", 8)
	)

func _launch_market_square_3d(settlement_id: String = "") -> void:
	_set_post_fx_preset("NorthernWinterFilm")
	_launch_overlay_scene_3d("res://src/scenes/market_square_3d.gd", settlement_id)

func _launch_frostgate_hall_3d(settlement_id: String = "") -> void:
	_set_post_fx_preset("KeepHearthAmber")
	_launch_overlay_scene_3d("res://src/scenes/frostgate_outer_hall_3d.gd", settlement_id)

func _launch_siege_defense_3d(settlement_id: String = "") -> void:
	_set_post_fx_preset("SiegeEmber")
	_launch_overlay_scene_3d("res://src/battle/siege_3d.gd", settlement_id, func(n: Node3D, sid: String) -> void:
		if n.has_method("start_siege_defense"):
			n.call("start_siege_defense", {"settlement_id": sid, "defender_garrison": CampaignState.black_banner_active, "attacker_strength": 180})
	)

func _launch_battle(enemy_name: String, biome_id: String = "") -> void:
	_pulse_scene_fade()
	if toast != null: toast.dismiss_immediately()
	_close_modal()
	settlement_inspector.visible = false
	campaign_hud.visible = false
	keep_hud.visible = false
	keep_3d.exit_keep()
	keep_3d.process_mode = Node.PROCESS_MODE_DISABLED
	if duel_3d != null and duel_3d.visible:
		duel_3d.end_duel_and_hide()
		duel_3d.process_mode = Node.PROCESS_MODE_DISABLED
	world_3d.visible = false
	world_3d.process_mode = Node.PROCESS_MODE_DISABLED
	battle_3d.process_mode = Node.PROCESS_MODE_INHERIT
	var chosen_biome: String = biome_id if not biome_id.is_empty() else battle_3d.resolve_biome_for_encounter(enemy_name, CampaignState.player_location_id, false)
	_set_post_fx_preset("SteppeGoldenDusk" if chosen_biome.contains("steppe") else "GreybridgeStorm")
	battle_hud.visible = true
	battle_hud.reset_hud_state()
	battle_hud.set_biome_title(battle_3d.get_biome_title(chosen_biome))
	battle_3d.start_battle(enemy_name, chosen_biome)
	_sync_world_labels_visibility()

func _exit_battle() -> void:
	_pulse_scene_fade()
	if toast != null: toast.dismiss_immediately()
	battle_3d.end_battle_and_hide()
	battle_3d.process_mode = Node.PROCESS_MODE_DISABLED
	battle_hud.visible = false
	if combat_hud != null: combat_hud.configure_mode(false)
	if damage_numbers != null: damage_numbers.clear_all()
	world_3d.process_mode = Node.PROCESS_MODE_INHERIT
	world_3d.visible = true
	world_3d.camera.make_current()
	campaign_hud.visible = true
	campaign_hud.set_active_nav("war_table")
	AudioManager.play_mood("campaign")
	_set_post_fx_preset("NorthernWinterFilm")
	_sync_world_labels_visibility()

func _launch_duel(spec: Dictionary) -> void:
	_pulse_scene_fade()
	_set_post_fx_preset("GreybridgeStorm")
	if toast != null: toast.dismiss_immediately()
	_close_modal()
	_last_duel_spec = spec.duplicate(true)
	_duel_return_to_keep = keep_hud.visible or bool(spec.get("is_spar", false))
	settlement_inspector.visible = false
	campaign_hud.visible = false
	keep_hud.visible = false
	battle_hud.visible = false
	keep_3d.exit_keep()
	keep_3d.process_mode = Node.PROCESS_MODE_DISABLED
	battle_3d.end_battle_and_hide()
	battle_3d.process_mode = Node.PROCESS_MODE_DISABLED
	world_3d.visible = false
	world_3d.process_mode = Node.PROCESS_MODE_DISABLED
	duel_3d.process_mode = Node.PROCESS_MODE_INHERIT
	duel_3d.start_duel(spec)
	if combat_hud != null: combat_hud.configure_mode(true, true, str(spec.get("opponent_name", "Challenger")))
	_sync_world_labels_visibility()

func _exit_duel() -> void:
	_pulse_scene_fade()
	if toast != null: toast.dismiss_immediately()
	duel_3d.end_duel_and_hide()
	duel_3d.process_mode = Node.PROCESS_MODE_DISABLED
	if combat_hud != null: combat_hud.configure_mode(false)
	if damage_numbers != null: damage_numbers.clear_all()
	if _duel_return_to_keep:
		_set_keep_mode(true)
	else:
		world_3d.process_mode = Node.PROCESS_MODE_INHERIT
		world_3d.visible = true
		world_3d.camera.make_current()
		campaign_hud.visible = true
		campaign_hud.set_active_nav("war_table")
		AudioManager.play_mood("campaign")
		_set_post_fx_preset("NorthernWinterFilm")
		_sync_world_labels_visibility()

func _set_keep_mode(active_keep: bool) -> void:
	_pulse_scene_fade()
	if toast != null: toast.dismiss_immediately()
	if damage_numbers != null: damage_numbers.clear_all()
	if active_keep:
		_close_modal()
		settlement_inspector.visible = false
		title_screen.visible = false
		campaign_hud.visible = false
		battle_hud.visible = false
		battle_3d.end_battle_and_hide()
		battle_3d.process_mode = Node.PROCESS_MODE_DISABLED
		if duel_3d != null and duel_3d.visible:
			duel_3d.end_duel_and_hide()
			duel_3d.process_mode = Node.PROCESS_MODE_DISABLED
		world_3d.visible = false
		world_3d.process_mode = Node.PROCESS_MODE_DISABLED
		keep_3d.process_mode = Node.PROCESS_MODE_INHERIT
		keep_hud.visible = true
		_set_post_fx_preset("KeepHearthAmber")
		keep_3d.enter_keep()
	else:
		keep_3d.exit_keep()
		keep_3d.process_mode = Node.PROCESS_MODE_DISABLED
		keep_hud.visible = false
		if combat_hud != null: combat_hud.configure_mode(false)
		world_3d.process_mode = Node.PROCESS_MODE_INHERIT
		world_3d.visible = true
		world_3d.camera.make_current()
		campaign_hud.visible = true
		campaign_hud.set_active_nav("war_table")
		AudioManager.play_mood("campaign")
		_set_post_fx_preset("NorthernWinterFilm")
	_sync_world_labels_visibility()

func _process(_delta: float) -> void:
	if world_3d != null and world_3d.visible and settlement_inspector != null:
		world_3d.set_inspector_occluder_rect(settlement_inspector.get_global_rect() if settlement_inspector.visible else Rect2())
	if duel_3d != null and duel_3d.visible and duel_3d.eldar != null and combat_hud != null:
		combat_hud.configure_mode(true, true, "", false)
		combat_hud.sync_combat_state(duel_3d.eldar.combat_state, duel_3d.eldar.first_person_mode, duel_3d.get_opponent_hp_ratio())
	elif keep_hud.visible and keep_3d != null and keep_3d.eldar != null:
		keep_hud.set_fps_mode(keep_3d.eldar.first_person_mode)
		keep_hud.update_npc_nameplates(keep_3d.eldar.camera, keep_3d.get_projected_nameplates())
		if combat_hud != null: combat_hud.configure_mode(false, false, "", keep_3d.eldar.first_person_mode)
	elif battle_hud.visible:
		if combat_hud != null:
			var hero_on: bool = battle_3d._hero_direct_mode and battle_3d.player_eldar != null and battle_3d.player_eldar.visible
			combat_hud.configure_mode(hero_on, false, "", false)
			if hero_on:
				combat_hud.sync_combat_state(battle_3d.player_eldar.combat_state, battle_3d.player_eldar.first_person_mode)
				combat_hud.sync_mount_and_ranged(battle_3d.mortuus, battle_3d.player_eldar.ranged_ctrl, battle_3d.player_eldar.is_ranged_loadout_active())
		var f_alive: int = 0; var e_alive: int = 0; var f_hp: float = 0.0; var f_max: float = 0.0; var e_hp: float = 0.0; var e_max: float = 0.0
		var unit_dots: Array[Dictionary] = []
		for s: RiggedSoldier in battle_3d.soldiers:
			if not is_instance_valid(s) or s.unit_data == null: continue
			if not s.is_dead: unit_dots.append({"pos": s.global_position, "friendly": s.unit_data.friendly, "eldar": s.unit_data.unit_id == "eldar_garamov"})
			if s.unit_data.friendly:
				f_hp += maxf(0.0, s.hp); f_max += s.max_hp
				if not s.is_dead: f_alive += 1
			else:
				e_hp += maxf(0.0, s.hp); e_max += s.max_hp
				if not s.is_dead: e_alive += 1
		battle_hud.update_forces(f_alive, f_hp, f_max, e_alive, e_hp, e_max, battle_3d.enemy_label, unit_dots)
		battle_hud.set_slow_mo_visual(battle_3d._slow_mo)
	elif combat_hud != null and combat_hud.visible:
		combat_hud.configure_mode(false)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and campaign_hud != null and campaign_hud.visible:
		campaign_hud.clear_all_rail_tooltips()
	if event is InputEventKey and event.pressed:
		if event.keycode == KEY_QUOTELEFT: Events.dev_console_toggled.emit(not dev_console.visible)
		elif event.keycode == KEY_F12: Events.telemetry_toggled.emit(not telemetry_overlay.visible)
		elif event.keycode == KEY_F9 and campaign_hud.visible and not modal_backdrop.visible:
			if _ui_state_tester != null and _ui_state_tester.has_method("toggle_bar"):
				_ui_state_tester.call("toggle_bar")
			_run_campaign_ui_qa_check()
		elif event.keycode >= KEY_F1 and event.keycode <= KEY_F4 and campaign_hud.visible and not modal_backdrop.visible:
			var bookmark_index: int = int(event.keycode - KEY_F1)
			var bookmark_ids: Array[String] = ["blackthorne_keep", "frostgate", "greybridge", "valedorn_city"]
			if bookmark_index < bookmark_ids.size():
				campaign_hud.bookmark_requested.emit(bookmark_ids[bookmark_index])
		elif event.keycode >= KEY_F6 and event.keycode <= KEY_F8 and campaign_hud.visible and not modal_backdrop.visible:
			var lens_index: int = int(event.keycode - KEY_F6)
			if lens_index < 3:
				var lens_id: String = str(["terrain", "political", "parchment"][lens_index])
				campaign_hud.set_active_lens(lens_id)
				world_3d.set_lens(lens_id)
		elif event.keycode == KEY_ESCAPE:
			if _unwind_wave13_escape():
				return
			if dev_console.visible: Events.dev_console_toggled.emit(false)
			elif modal_backdrop.visible: _close_modal()
			elif is_instance_valid(_active_keep_fortification_dossier) and not _keep_fortification_dossier_fullscreen: _release_keep_fortification_dossier()
			elif duel_3d != null and duel_3d.visible: _exit_duel()
			elif keep_hud.visible: _set_keep_mode(false)
			elif battle_hud.visible: _exit_battle()
			elif settlement_inspector.visible: settlement_inspector.visible = false
		elif campaign_hud.visible and not modal_backdrop.visible and not keep_hud.visible and not battle_hud.visible:
			if event.keycode == KEY_1: CampaignState.set_speed(1)
			elif event.keycode == KEY_2: CampaignState.set_speed(2)
			elif event.keycode == KEY_3: CampaignState.set_speed(3)
			elif event.keycode == KEY_W: _on_nav_selected("war_table")
			elif event.keycode == KEY_K: _on_nav_selected("keep")
			elif event.keycode == KEY_C: _on_nav_selected("court")
			elif event.keycode == KEY_P: _on_nav_selected("party")
			elif event.keycode == KEY_D: _on_nav_selected("domain")
			elif event.keycode == KEY_B: _on_nav_selected("host")
			elif event.keycode == KEY_I: _on_nav_selected("crowns")
			elif event.keycode == KEY_R: _on_nav_selected("reckoning")
			elif event.keycode == KEY_A or event.keycode == KEY_M: _on_nav_selected("archive")
			elif event.keycode == KEY_O: _on_nav_selected("settings")
		elif event.keycode == KEY_HOME and campaign_hud.visible: world_3d.focus_settlement("blackthorne_keep", false)
		elif event.keycode == KEY_F5 and campaign_hud.visible:
			if CampaignState.save_campaign(): toast.show_message("Sovereign Chronicle sealed and saved.")
		elif event.keycode == KEY_SPACE and campaign_hud.visible:
			CampaignState.set_speed(0 if CampaignState.speed > 0 else 1)

func _run_campaign_ui_qa_check() -> void:
	var checks: Array[String] = []
	checks.append("HUD: %s" % ("ready" if campaign_hud != null and campaign_hud.visible else "unavailable"))
	checks.append("World canvas: %s" % ("ready" if world_3d != null and is_instance_valid(world_3d) else "unavailable"))
	checks.append("Campaign state: %s" % ("ready" if CampaignState != null else "unavailable"))
	checks.append("Dock: %d / 10" % (campaign_hud.nav_buttons.size() if campaign_hud != null else 0))
	checks.append("Map lenses: %d / 4" % (campaign_hud.lens_buttons.size() if campaign_hud != null else 0))
	checks.append("Electors: %d / %d" % [CampaignState.electors_pledged, CampaignState.electors_total])
	checks.append("Keep dossier: %s" % ("open" if is_instance_valid(_active_keep_fortification_dossier) else "closed"))
	toast.show_message("F9 CAMPAIGN UI CHECK · " + " · ".join(checks), 5.0)

# --- Delegated Modals, Outcomes & Automated Harnesses ---
func _open_party_encounter_modal(party: Dictionary, force_open: bool = false) -> void:
	_UIModals.open_party_encounter_modal(self, party, force_open)

func _open_dispatch_modal(dispatch: Dictionary) -> void:
	_UIModals.open_dispatch_modal(self, dispatch)

func _open_halvar_reckoning_screen() -> void:
	_UIModals.open_halvar_reckoning_screen(self)

func _open_cedric_choice_modal() -> void:
	_UIModals.open_cedric_choice_modal(self)

func _on_duel_finished(victory: bool, stats: Dictionary) -> void:
	_UIOutcomes.on_duel_finished(self, victory, stats)

func _on_battle_finished(victory: bool, enemy_name: String, f_loss: int, e_loss: int, mvp_name: String = "Black Banner Vanguard") -> void:
	_UIOutcomes.on_battle_finished(self, victory, enemy_name, f_loss, e_loss, mvp_name)

func _run_automated_smoke_test() -> void:
	await _UISmoke.run(self)

func _run_automated_qa_captures() -> void:
	await _UIQA.run_qa_captures(self)

func _sample_scene_benchmark(label: String, sample_frames: int = 60) -> Dictionary:
	return await _UIQA.sample_scene_benchmark(self, label, sample_frames)

func _run_vulkan_benchmark() -> void:
	await _UIQA.run_vulkan_benchmark(self)

func _try_load_script(path: String) -> GDScript:
	return load(path) as GDScript if ResourceLoader.exists(path) else null

func _instantiate_wave13_ui() -> void:
	var sm_scr: GDScript = _try_load_script("res://ui/state/ui_state_machine.gd")
	if sm_scr != null:
		_ui_state_machine = sm_scr.new() as RefCounted
	var alerts_scr: GDScript = _try_load_script("res://ui/components/alert_medallions_bar.gd")
	if alerts_scr != null:
		_alert_medallions = alerts_scr.new() as Control
		_alert_medallions.visible = false
		_alert_medallions.set_anchors_preset(Control.PRESET_TOP_LEFT)
		_alert_medallions.position = Vector2(82, 58)
		_alert_medallions.connect("alert_clicked", Callable(self, "_on_wave13_alert_clicked"))
		add_child(_alert_medallions)
	_build_wave13_quick_bar()
	var chron_scr: GDScript = _try_load_script("res://ui/hud/chronicle_feed_drawer.gd")
	if chron_scr != null:
		_chronicle_drawer = chron_scr.new() as Control
		_chronicle_drawer.visible = false
		_anchor_panel(_chronicle_drawer, 1.0, 1.0, 0.0, 0.0, -496.0, -16.0, 102.0, 500.0)
		add_child(_chronicle_drawer)
	var qa_scr: GDScript = _try_load_script("res://ui/qa/ui_state_tester_bar.gd")
	if qa_scr != null:
		_ui_state_tester = qa_scr.new() as Control
		_ui_state_tester.visible = false
		_anchor_panel(_ui_state_tester, 0.5, 0.5, 0.0, 0.0, -520.0, 520.0, 100.0, 148.0)
		_ui_state_tester.connect("state_requested", Callable(self, "_on_wave13_state_requested"))
		add_child(_ui_state_tester)
	var c_scr: GDScript = _try_load_script("res://ui/screens/council_court_drawer.gd")
	if c_scr != null:
		_council_drawer = c_scr.new() as Control
		_council_drawer.visible = false
		_anchor_panel(_council_drawer, 1.0, 1.0, 0.0, 1.0, -476.0, -12.0, 138.0, -108.0)
		_council_drawer.connect("close_requested", Callable(self, "_on_council_drawer_closed"))
		_council_drawer.connect("inspect_character", Callable(self, "_open_character_dossier_by_id"))
		_council_drawer.connect("dossier_book_requested", Callable(self, "_open_character_dossier_by_id"))
		_council_drawer.connect("task_changed", Callable(self, "_on_council_task_changed"))
		add_child(_council_drawer)
	var rec_scr: GDScript = _try_load_script("res://ui/screens/reckoning_ledger_ui.gd")
	if rec_scr != null:
		_reckoning_ledger = rec_scr.new() as Control
		_reckoning_ledger.visible = false
		_anchor_panel(_reckoning_ledger, 0.12, 0.88, 0.14, 0.84, 0.0, 0.0, 0.0, 0.0)
		_reckoning_ledger.connect("close_requested", Callable(self, "_hide_wave13_panel").bind(_reckoning_ledger))
		_reckoning_ledger.connect("verify_in_scheme", Callable(self, "_on_reckoning_verify_in_scheme"))
		_reckoning_ledger.connect("open_archive_requested", Callable(self, "_on_reckoning_open_archive"))
		add_child(_reckoning_ledger)
	var sch_scr: GDScript = _try_load_script("res://ui/screens/scheme_workspace_ui.gd")
	if sch_scr != null:
		_scheme_workspace = sch_scr.new() as Control
		_scheme_workspace.visible = false
		_anchor_panel(_scheme_workspace, 1.0, 1.0, 0.0, 0.0, -456.0, -14.0, 102.0, 560.0)
		if _scheme_workspace.has_signal("close_requested"):
			_scheme_workspace.connect("close_requested", Callable(self, "_hide_wave13_panel").bind(_scheme_workspace))
		add_child(_scheme_workspace)
	var gs_scr: GDScript = _try_load_script("res://ui/screens/grand_sim/sovereign_grand_sim_drawer.gd")
	if gs_scr != null:
		_grand_sim_drawer = gs_scr.new() as Control
		_grand_sim_drawer.visible = false
		_anchor_panel(_grand_sim_drawer, 0.10, 0.90, 0.12, 0.86, 0.0, 0.0, 0.0, 0.0)
		if _grand_sim_drawer.has_signal("map_mode_changed"):
			_grand_sim_drawer.connect("map_mode_changed", Callable(self, "_on_grand_sim_map_mode"))
		add_child(_grand_sim_drawer)
	var conf_scr: GDScript = _try_load_script("res://ui/screens/blocking_confirm_modal.gd")
	if conf_scr != null:
		_confirm_modal = conf_scr.new() as Control
		_confirm_modal.visible = false
		_confirm_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
		if _confirm_modal.has_signal("confirmed"):
			_confirm_modal.connect("confirmed", Callable(self, "_on_wave13_confirmation_confirmed"))
		add_child(_confirm_modal)
	var sys_scr: GDScript = _try_load_script("res://ui/screens/system_state_views.gd")
	if sys_scr != null:
		_system_state_views = sys_scr.new() as Control
		_system_state_views.visible = false
		_system_state_views.set_anchors_preset(Control.PRESET_FULL_RECT)
		_system_state_views.connect("reset_filters_requested", Callable(self, "_on_system_view_reset"))
		_system_state_views.connect("retry_requested", Callable(self, "_on_system_view_reset"))
		_system_state_views.connect("return_safe_requested", Callable(self, "_on_system_view_reset"))
		add_child(_system_state_views)
	var mil_scr: GDScript = _try_load_script("res://ui/screens/military_war_drawer.gd")
	if mil_scr != null:
		_military_war_drawer = mil_scr.new() as Control
		_military_war_drawer.visible = false
		_anchor_panel(_military_war_drawer, 1.0, 1.0, 0.0, 1.0, -476.0, -12.0, 138.0, -108.0)
		_military_war_drawer.connect("close_requested", Callable(self, "_hide_wave13_panel").bind(_military_war_drawer))
		_military_war_drawer.connect("declare_war_requested", Callable(self, "_on_military_declare_war"))
		_military_war_drawer.connect("recruit_maa_requested", Callable(self, "_on_military_recruit_maa"))
		_military_war_drawer.connect("raise_armies_requested", Callable(self, "_on_military_raise_armies"))
		_military_war_drawer.connect("disband_armies_requested", Callable(self, "_on_military_disband_armies"))
		add_child(_military_war_drawer)
	if not CampaignState.state_changed.is_connected(Callable(self, "_refresh_wave13_live_data")):
		CampaignState.state_changed.connect(Callable(self, "_refresh_wave13_live_data"))
	var vp: Viewport = get_viewport()
	if vp != null and not vp.size_changed.is_connected(Callable(self, "_apply_wave13_viewport_budget")):
		vp.size_changed.connect(Callable(self, "_apply_wave13_viewport_budget"))
	_apply_wave13_viewport_budget()

func _anchor_panel(c: Control, al: float, ar: float, at: float, ab: float, ol: float, or_: float, ot: float, ob: float) -> void:
	c.anchor_left = al; c.anchor_right = ar; c.anchor_top = at; c.anchor_bottom = ab
	c.offset_left = ol; c.offset_right = or_; c.offset_top = ot; c.offset_bottom = ob

func _build_wave13_quick_bar() -> void:
	var bar: PanelContainer = PanelContainer.new()
	bar.name = "Wave13QuickBar"
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.08, 0.09, 0.11, 0.92)
	sb.border_color = UITokens.BRASS_MUTED
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(4)
	sb.set_content_margin_all(4)
	bar.add_theme_stylebox_override("panel", sb)
	_anchor_panel(bar, 1.0, 1.0, 0.0, 0.0, -560.0, -12.0, 98.0, 132.0)
	var row: HBoxContainer = HBoxContainer.new()
	row.add_theme_constant_override("separation", 5)
	bar.add_child(row)
	for spec: Array in [
		["Council", "council"], ["Military", "war"], ["Schemes", "scheme"], ["Reckoning", "reckoning"],
		["Dynasty 16", "dynasty"], ["Chronicle", "chronicle"], ["F9 States", "f9"]
	]:
		var b: Button = Button.new()
		b.text = str(spec[0])
		b.custom_minimum_size = Vector2(0, 26)
		b.add_theme_font_size_override("font_size", 11)
		b.add_theme_color_override("font_color", UITokens.IVORY)
		var bsb: StyleBoxFlat = StyleBoxFlat.new()
		bsb.bg_color = Color(0.14, 0.13, 0.12, 0.95)
		bsb.border_color = UITokens.BRASS_MUTED
		bsb.set_border_width_all(1)
		bsb.set_corner_radius_all(3)
		b.add_theme_stylebox_override("normal", bsb)
		var action_id: String = str(spec[1])
		b.pressed.connect(Callable(self, "_on_wave13_quick_pressed").bind(action_id))
		row.add_child(b)
	bar.visible = false
	_wave13_quick_bar = bar
	add_child(bar)

func _ensure_wave13_coordinator() -> void:
	if _wave13_coord != null:
		return
	var coord_scr: GDScript = _try_load_script("res://src/grand_sim/grand_sim_coordinator.gd")
	if coord_scr == null:
		return
	_wave13_coord = coord_scr.new() as RefCounted
	if _wave13_coord.has_method("initialize_world"):
		_wave13_coord.call("initialize_world", Vault.polities, Vault.settlements, Vault.characters)
	var saved_war_state: Variant = CampaignState.grand_sim_state.get("wave13_war_sim", {})
	var war_sim: Variant = _wave13_coord.get("war_sim")
	if war_sim is RefCounted and saved_war_state is Dictionary and not (saved_war_state as Dictionary).is_empty():
		(war_sim as RefCounted).call("deserialize", saved_war_state as Dictionary)
	if _grand_sim_drawer != null and _grand_sim_drawer.has_method("bind_coordinator"):
		_grand_sim_drawer.call("bind_coordinator", _wave13_coord)
	if _scheme_workspace != null and _scheme_workspace.has_method("bind_sim"):
		var ssim: Variant = _wave13_coord.get("schemes_sim")
		if ssim is RefCounted:
			_scheme_workspace.call("bind_sim", ssim as RefCounted)

func _refresh_wave13_live_data() -> void:
	if _wave13_coord != null:
		var war_state: Variant = _wave13_coord.get("war_sim")
		if war_state is RefCounted:
			CampaignState.grand_sim_state["wave13_war_sim"] = (war_state as RefCounted).call("serialize")
	if _alert_medallions != null and _alert_medallions.has_method("set_alerts"):
		var alerts: Array[Dictionary] = [
			{"id": "council_tasks", "label": "Council · 6 Seats", "severity": "brass", "target_tab": "council", "target_id": "chancellor"},
			{"id": "winter_stores", "label": "Stores %dt" % CampaignState.winter_grain_t, "severity": "crimson" if CampaignState.winter_grain_t < 900 else "emerald", "target_tab": "keep_dossier", "target_id": "blackthorne_keep"},
			{"id": "electors_open", "label": "Electors %d/7" % CampaignState.electors_pledged, "severity": "brass", "target_tab": "crowns", "target_id": "electors"},
			{"id": "grand_sim", "label": "16-Sys Realm", "severity": "emerald", "target_tab": "dynasty", "target_id": "eldar_garamov"}
		]
		_alert_medallions.call("set_alerts", alerts)
	if _chronicle_drawer != null and _chronicle_drawer.has_method("set_entries"):
		_chronicle_drawer.call("set_entries", CampaignState.chronicle)
	if _council_drawer != null and _council_drawer.has_method("refresh_from_state"):
		_council_drawer.call("refresh_from_state")
	if _reckoning_ledger != null and _reckoning_ledger.has_method("refresh"):
		_reckoning_ledger.call("refresh")

func _sync_wave13_chrome_visibility() -> void:
	var in_duel: bool = (duel_3d != null and duel_3d.visible)
	var on_war_table: bool = campaign_hud.visible and not title_screen.visible and not keep_hud.visible and not battle_hud.visible and not in_duel
	var show_chrome: bool = on_war_table and not modal_backdrop.visible
	if _alert_medallions != null:
		_alert_medallions.visible = show_chrome
	if _wave13_quick_bar != null:
		_wave13_quick_bar.visible = show_chrome
	if _council_drawer != null:
		var vp: Viewport = get_viewport()
		var wide_enough: bool = vp == null or vp.get_visible_rect().size.x >= 1440.0
		if show_chrome and wide_enough and not _council_user_hidden and not _is_any_side_wave13_open():
			_council_drawer.visible = true
		elif not show_chrome:
			_council_drawer.visible = false
	if not on_war_table:
		for p: Control in [_chronicle_drawer, _reckoning_ledger, _scheme_workspace, _grand_sim_drawer, _ui_state_tester]:
			if p != null:
				p.visible = false

func _is_any_side_wave13_open() -> bool:
	return (_scheme_workspace != null and _scheme_workspace.visible) or (_chronicle_drawer != null and _chronicle_drawer.visible) or (_grand_sim_drawer != null and _grand_sim_drawer.visible) or (_reckoning_ledger != null and _reckoning_ledger.visible) or (_military_war_drawer != null and _military_war_drawer.visible)

func _on_council_drawer_closed() -> void:
	_council_user_hidden = true
	if _council_drawer != null:
		_council_drawer.visible = false

func _on_council_task_changed(seat_id: String, task_id: String) -> void:
	_ensure_wave13_coordinator()
	if _wave13_coord != null:
		var psim: Variant = _wave13_coord.get("politics_sim")
		if psim is RefCounted and (psim as RefCounted).has_method("set_council_task"):
			(psim as RefCounted).call("set_council_task", "garamov_domain", seat_id, task_id, "blackthorne_keep")
	if toast != null:
		_show_wave13_toast("COUNCIL ORDER", "%s assigned: %s" % [seat_id.capitalize(), task_id.replace("_", " ").capitalize()])

func _on_wave13_alert_clicked(target_tab: String, _target_id: String) -> void:
	match target_tab:
		"council": _on_wave13_quick_pressed("council")
		"dynasty": _on_wave13_quick_pressed("dynasty")
		"keep_dossier": _open_keep_fortification_dossier(false)
		"crowns": _open_domain_screen(true)
		_: _on_wave13_quick_pressed("dynasty")

func _on_wave13_quick_pressed(action_id: String) -> void:
	_ensure_wave13_coordinator()
	match action_id:
		"council":
			if _council_drawer != null:
				var want: bool = not _council_drawer.visible
				_hide_secondary_wave13_drawers()
				_council_user_hidden = not want
				_council_drawer.visible = want
				if want and _council_drawer.has_method("refresh_from_state"):
					_council_drawer.call("refresh_from_state")
		"scheme":
			if _scheme_workspace != null:
				var want_s: bool = not _scheme_workspace.visible
				_hide_secondary_wave13_drawers()
				if _council_drawer != null: _council_drawer.visible = false
				_scheme_workspace.visible = want_s
				if want_s and _scheme_workspace.has_method("refresh"):
					_scheme_workspace.call("set_target", "darian_garamov", "eldar_garamov")
					_scheme_workspace.call("refresh")
		"reckoning":
			if _reckoning_ledger != null:
				var want_r: bool = not _reckoning_ledger.visible
				_hide_secondary_wave13_drawers()
				_reckoning_ledger.visible = want_r
				if want_r and _reckoning_ledger.has_method("refresh"):
					_reckoning_ledger.call("refresh")
		"dynasty":
			if _grand_sim_drawer != null:
				var want_g: bool = not _grand_sim_drawer.visible
				_hide_secondary_wave13_drawers()
				_grand_sim_drawer.visible = want_g
				if want_g and _grand_sim_drawer.has_method("refresh"):
					_grand_sim_drawer.call("refresh")
		"chronicle":
			if _chronicle_drawer != null:
				var want_c: bool = not _chronicle_drawer.visible
				_hide_secondary_wave13_drawers()
				if _council_drawer != null: _council_drawer.visible = false
				_chronicle_drawer.visible = want_c
				if want_c and _chronicle_drawer.has_method("set_entries"):
					_chronicle_drawer.call("set_entries", CampaignState.chronicle)
		"war":
			if _military_war_drawer != null:
				var want_w: bool = not _military_war_drawer.visible
				_hide_secondary_wave13_drawers()
				if _council_drawer != null: _council_drawer.visible = false
				if want_w and _wave13_coord != null and _military_war_drawer.has_method("bind_war_sim"):
					var war_state: Variant = _wave13_coord.get("war_sim")
					if war_state is RefCounted:
						_military_war_drawer.call("bind_war_sim", war_state as RefCounted)
				_military_war_drawer.visible = want_w
				if want_w and _military_war_drawer.has_method("refresh"):
					_military_war_drawer.call("refresh")
		"f9":
			if _ui_state_tester != null and _ui_state_tester.has_method("toggle_bar"):
				_ui_state_tester.call("toggle_bar")

func _hide_secondary_wave13_drawers() -> void:
	for p: Control in [_chronicle_drawer, _reckoning_ledger, _scheme_workspace, _grand_sim_drawer, _military_war_drawer]:
		if p != null:
			p.visible = false
	if _system_state_views != null and _system_state_views.has_method("hide_all"):
		_system_state_views.call("hide_all")
		_system_state_views.visible = false

func _on_wave13_state_requested(state_id: String) -> void:
	_ensure_wave13_coordinator()
	if _ui_state_machine != null:
		_ui_state_machine.call("transition_to", state_id)
	if _ui_state_tester != null and _ui_state_tester.has_method("set_active_state"):
		_ui_state_tester.call("set_active_state", state_id)
	_hide_secondary_wave13_drawers()
	if _confirm_modal != null and _confirm_modal.has_method("close_modal"):
		_confirm_modal.call("close_modal")
	match state_id:
		"realm":
			_council_user_hidden = false
			_sync_wave13_chrome_visibility()
		"character": _open_character_dossier_by_id("eldar_garamov")
		"council": _on_wave13_quick_pressed("council")
		"scheme": _on_wave13_quick_pressed("scheme")
		"dynasty": _on_wave13_quick_pressed("dynasty")
		"event": _open_domain_screen(false)
		"war": _on_wave13_quick_pressed("war")
		"confirm":
			if _confirm_modal != null and _confirm_modal.has_method("open_confirm"):
				_confirm_modal.visible = true
				_confirm_modal.call("open_confirm", {"action_id": "qa_war_confirm", "title": "DECLARE WAR CONFIRMATION", "summary": "Confirm mobilization against frontier forces? Cancel is focused first.", "deltas": {"SM": -450, "Grain": -80, "Prestige": 25}})
		"loading":
			if _system_state_views != null:
				_system_state_views.visible = true
				_system_state_views.call("show_loading", "Synchronizing 13 polities & 148 dossiers...")
		"empty":
			if _system_state_views != null:
				_system_state_views.visible = true
				_system_state_views.call("show_empty", "NO MATCHING RECORDS", "Zero records match current filter. Reset to restore all canonical entries.")
		"error":
			if _system_state_views != null:
				_system_state_views.visible = true
				_system_state_views.call("show_error", "UI-SYNC-PREVIEW", "Recoverable state preview — last valid War Table snapshot preserved.")

func _on_system_view_reset() -> void:
	if _system_state_views != null:
		_system_state_views.call("hide_all")
		_system_state_views.visible = false
	if _ui_state_machine != null:
		_ui_state_machine.call("recover_to_safe_state")

func _on_reckoning_verify_in_scheme(_topic: String) -> void:
	_on_wave13_quick_pressed("scheme")

func _on_reckoning_open_archive(_query: String) -> void:
	_open_archive_screen()

func _on_grand_sim_map_mode(mode_id: String) -> void:
	if world_3d != null and world_3d.has_method("set_lens"):
		var lens_map: Dictionary = {"realms": "political", "de_jure": "political", "cultures": "parchment", "faiths": "parchment", "development": "terrain", "control_opinion": "terrain", "wars_diplomacy": "political", "plagues_danger": "winter"}
		world_3d.set_lens(str(lens_map.get(mode_id, "terrain")))
	if toast != null:
		_show_wave13_toast("MAP MODE", "Active overlay: %s" % mode_id.replace("_", " ").capitalize())

func _show_wave13_toast(title: String, message: String) -> void:
	if toast != null and toast.has_method("show_message"):
		toast.call("show_message", "%s · %s" % [title, message], 3.5)

func _on_military_declare_war(target_polity: String, cb_id: String) -> void:
	_ensure_wave13_coordinator()
	if _confirm_modal == null or not _confirm_modal.has_method("open_confirm") or _wave13_coord == null:
		return
	var polity: Dictionary = Vault.polities_by_id.get(target_polity, {}) as Dictionary
	var ruler_id: String = str(polity.get("rulerId", ""))
	var war_sim: Variant = _wave13_coord.get("war_sim")
	var char_sim: Variant = _wave13_coord.get("character_sim")
	if ruler_id.is_empty() or not (war_sim is RefCounted) or not (char_sim is RefCounted):
		_show_wave13_toast("WAR UNAVAILABLE", "The selected crown has no recognized ruler in the campaign ledger.")
		return
	var cb_def: Dictionary = (war_sim as RefCounted).call("get_cb_definition", cb_id) as Dictionary
	if cb_def.is_empty():
		_show_wave13_toast("WAR UNAVAILABLE", "That Casus Belli is not in the campaign catalogue.")
		return
	var prestige_cost: int = int(cb_def.get("costPrestige", 0))
	var chars: Dictionary = (char_sim as RefCounted).get("characters") as Dictionary
	var eldar: Dictionary = chars.get("eldar_garamov", {}) as Dictionary
	var prestige: int = int(eldar.get("prestige", 0))
	if CampaignState.treasury_sm < 450 or CampaignState.winter_grain_t < 80 or prestige < prestige_cost:
		_show_wave13_toast("WAR UNAVAILABLE", "The realm lacks the 450 SM, 80 t grain, or %d prestige required." % prestige_cost)
		return
	_confirm_modal.visible = true
	_confirm_modal.call("open_confirm", {
		"action_id": "declare_war",
		"payload": {"target_polity": target_polity, "ruler_id": ruler_id, "cb_id": cb_id, "target_title_id": "crown_%s" % target_polity, "prestige_cost": prestige_cost},
		"title": "DECLARE WAR · %s" % Vault.get_polity_name(target_polity).to_upper(),
		"body": "Casus Belli: %s. Confirmation commits 450 SM and 80 tonnes of grain. Cancel leaves the campaign unchanged." % str(cb_def.get("name", cb_id)),
		"deltas": {"sm": -450, "grain": -80, "prestige": -prestige_cost}
	})

func _on_military_recruit_maa(regiment_type: String) -> void:
	_ensure_wave13_coordinator()
	if _wave13_coord == null or _military_war_drawer == null:
		return
	var spec: Dictionary = _military_war_drawer.call("get_regiment_spec", regiment_type) as Dictionary
	var war_sim: Variant = _wave13_coord.get("war_sim")
	if spec.is_empty() or not (war_sim is RefCounted):
		return
	var cost: int = int(spec.get("cost_sm", 0))
	if cost <= 0 or CampaignState.treasury_sm < cost:
		_show_wave13_toast("MUSTER REFUSED", "Insufficient treasury for this regiment's %d SM muster cost." % cost)
		return
	var result: Dictionary = (war_sim as RefCounted).call("muster_regiment", regiment_type) as Dictionary
	if not bool(result.get("ok", false)):
		_show_wave13_toast("MUSTER REFUSED", "The regiment is not in the active Men-at-Arms catalogue.")
		return
	CampaignState.treasury_sm -= cost
	CampaignState.add_chronicle("Men-at-Arms regiment mustered: %s (-%d SM)." % [str(spec.get("name", regiment_type)), cost])
	CampaignState.state_changed.emit()
	_show_wave13_toast("REGIMENT MUSTERED", "%s added to Black Banner reserves (-%d SM)." % [str(spec.get("name", regiment_type)), cost])

func _on_military_raise_armies() -> void:
	var sim: Variant = CampaignState.army_cohesion_sim
	if sim == null or not sim.has_method("form_army"):
		return
	var parties: Array[Dictionary] = [{"id": "black_banner_central_cadre", "name": "Black Banner Central Cadre", "strength": CampaignState.black_banner_active, "distance_km": 0.0}]
	var result: Dictionary = sim.call("form_army", "eldar_garamov", parties) as Dictionary
	if bool(result.get("ok", false)):
		CampaignState.add_chronicle("The Black Banner central cadre was raised at Blackthorne Keep.")
		CampaignState.state_changed.emit()

func _on_military_disband_armies() -> void:
	var sim: Variant = CampaignState.army_cohesion_sim
	if sim == null or not sim.has_method("dismiss_army"):
		return
	sim.call("dismiss_army")
	CampaignState.add_chronicle("The Black Banner central cadre returned to garrison at Blackthorne Keep.")
	CampaignState.state_changed.emit()

func _on_wave13_confirmation_confirmed(action_id: String, payload: Dictionary) -> void:
	if action_id != "declare_war":
		return
	_ensure_wave13_coordinator()
	if _wave13_coord == null:
		return
	var war_sim: Variant = _wave13_coord.get("war_sim")
	var char_sim: Variant = _wave13_coord.get("character_sim")
	if not (war_sim is RefCounted) or not (char_sim is RefCounted):
		return
	var cb_id: String = str(payload.get("cb_id", ""))
	var target_id: String = str(payload.get("target_polity", ""))
	var ruler_id: String = str(payload.get("ruler_id", ""))
	var prestige_cost: int = int(payload.get("prestige_cost", 0))
	var chars: Dictionary = (char_sim as RefCounted).get("characters") as Dictionary
	var eldar: Dictionary = chars.get("eldar_garamov", {}) as Dictionary
	if CampaignState.treasury_sm < 450 or CampaignState.winter_grain_t < 80 or int(eldar.get("prestige", 0)) < prestige_cost:
		_show_wave13_toast("WAR CANCELLED", "Campaign resources changed before confirmation; no cost was taken.")
		return
	var war_result: Dictionary = (war_sim as RefCounted).call("declare_war", cb_id, "eldar_garamov", ruler_id, str(payload.get("target_title_id", "")), CampaignState.campaign_day) as Dictionary
	if not bool(war_result.get("ok", false)):
		_show_wave13_toast("WAR REFUSED", "The campaign ledger rejected the declaration (%s)." % str(war_result.get("reason", "unknown")))
		return
	CampaignState.treasury_sm -= 450
	CampaignState.winter_grain_t -= 80
	eldar["prestige"] = int(eldar.get("prestige", 0)) - prestige_cost
	chars["eldar_garamov"] = eldar
	CampaignState.grand_sim_state["wave13_war_sim"] = (war_sim as RefCounted).call("serialize")
	CampaignState.add_chronicle("War declared: House Garamov invoked %s against %s." % [cb_id.replace("_", " ").capitalize(), Vault.get_polity_name(target_id)])
	CampaignState.state_changed.emit()
	_show_wave13_toast("WAR DECLARED", "%s · %s" % [Vault.get_polity_name(target_id), cb_id.replace("_", " ").capitalize()])

func _hide_wave13_panel(panel: Control) -> void:
	if panel != null:
		panel.visible = false

func _unwind_wave13_escape() -> bool:
	if _confirm_modal != null and _confirm_modal.visible:
		if _confirm_modal.has_method("close_modal"):
			_confirm_modal.call("close_modal")
		else:
			_confirm_modal.visible = false
		return true
	if _scheme_workspace != null and _scheme_workspace.visible:
		_scheme_workspace.visible = false
		return true
	if _council_drawer != null and _council_drawer.visible:
		_council_drawer.visible = false
		return true
	if _reckoning_ledger != null and _reckoning_ledger.visible:
		_reckoning_ledger.visible = false
		return true
	if _grand_sim_drawer != null and _grand_sim_drawer.visible:
		_grand_sim_drawer.visible = false
		return true
	if _ui_state_machine != null and _ui_state_machine.has_method("unwind_escape"):
		var target: String = str(_ui_state_machine.call("unwind_escape"))
		if target != "realm" and not target.is_empty():
			return true
	return false

func _apply_wave13_viewport_budget() -> void:
	var vp: Viewport = get_viewport()
	if vp == null:
		return
	if vp.get_visible_rect().size.x < 1440.0:
		if _council_drawer != null:
			_council_drawer.visible = false
		if _chronicle_drawer != null and _chronicle_drawer.has_method("set_open"):
			_chronicle_drawer.call("set_open", false)

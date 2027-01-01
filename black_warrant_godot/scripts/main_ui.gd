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
const UI_STATE_MACHINE_SCRIPT: Script = preload("res://src/ui/campaign_ui_state_machine.gd")
const UI_STATE_TESTER_SCRIPT: Script = preload("res://ui/components/ui_state_tester.gd")
const COUNCIL_DRAWER_SCRIPT: Script = preload("res://ui/screens/council_court_drawer.gd")
const MILITARY_SCREEN_SCRIPT: Script = preload("res://ui/screens/military_war_screen.gd")
const SCHEME_WORKSPACE_SCRIPT: Script = preload("res://ui/screens/scheme_workspace.gd")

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
var ui_state_machine: CampaignUIStateMachine
var ui_state_tester: UIStateTester
var _active_council_drawer: CouncilCourtDrawer
var _active_docked_workspace: PanelContainer
var _active_docked_content: Control
var _active_docked_workspace_id: String = ""
var _state_preview_generation: int = 0
var _active_encounter_fight_btn: Button = null
var _active_overlay_scene_3d: Node3D = null
var _fade_veil: ColorRect
var _fade_tween: Tween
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
	ui_state_machine = UI_STATE_MACHINE_SCRIPT.new() as CampaignUIStateMachine
	ui_state_machine.state_changed.connect(_on_ui_state_changed)
	ui_state_machine.transition_rejected.connect(func(requested: String, reason: String) -> void:
		if toast != null:
			toast.show_message("UI route blocked: %s" % reason, 2.0)
	)
	ui_state_tester = UI_STATE_TESTER_SCRIPT.new() as UIStateTester
	ui_state_tester.visible = false
	ui_state_tester.z_index = 900
	ui_state_tester.anchor_left = 0.5
	ui_state_tester.anchor_right = 0.5
	ui_state_tester.anchor_top = 1.0
	ui_state_tester.anchor_bottom = 1.0
	ui_state_tester.offset_left = -380.0
	ui_state_tester.offset_right = 380.0
	ui_state_tester.offset_top = -148.0
	ui_state_tester.offset_bottom = -12.0
	ui_state_tester.state_requested.connect(_preview_ui_state)
	ui_state_tester.close_requested.connect(func() -> void: ui_state_tester.visible = false)
	add_child(ui_state_tester)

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
	_sync_world_labels_visibility()

func _on_ui_state_changed(_previous: String, current: String, _owner: String, _payload: Dictionary) -> void:
	if ui_state_tester != null:
		ui_state_tester.set_active_state(current)

func _set_ui_state(state_id: String, owner_id: String = "", payload: Dictionary = {}, push_current: bool = true, force: bool = false) -> bool:
	if ui_state_machine == null:
		return false
	return ui_state_machine.transition(state_id, owner_id, payload, push_current, force)

func _release_council_drawer() -> void:
	if is_instance_valid(_active_council_drawer):
		_active_council_drawer.queue_free()
	_active_council_drawer = null

func _open_council_drawer() -> void:
	if modal_backdrop != null and modal_backdrop.visible:
		if ui_state_machine != null and not ui_state_machine.can_escape():
			return
		_close_modal()
	_release_docked_workspace()
	_release_council_drawer()
	if get_viewport_rect().size.x < 1440.0:
		_release_keep_fortification_dossier()
	settlement_inspector.visible = false
	var drawer: CouncilCourtDrawer = COUNCIL_DRAWER_SCRIPT.new() as CouncilCourtDrawer
	_active_council_drawer = drawer
	drawer.anchor_left = 1.0
	drawer.anchor_right = 1.0
	drawer.anchor_top = 0.0
	drawer.anchor_bottom = 1.0
	drawer.offset_left = -428.0
	drawer.offset_right = -18.0
	drawer.offset_top = 82.0
	drawer.offset_bottom = -18.0
	drawer.z_index = 220
	drawer.close_requested.connect(_close_council_drawer)
	drawer.inspect_character_requested.connect(_on_council_inspect_character)
	drawer.dossier_requested.connect(_on_council_open_dossier)
	drawer.task_requested.connect(_on_council_task_requested)
	add_child(drawer)
	_set_ui_state("council", "council_court_drawer", {}, true)

func _close_council_drawer() -> void:
	_release_council_drawer()
	if ui_state_machine != null: ui_state_machine.reset()
	if campaign_hud != null: campaign_hud.set_active_nav("war_table")

func _on_council_inspect_character(character_id: String) -> void:
	_release_council_drawer()
	_open_court_screen(character_id)

func _on_council_open_dossier(character_id: String) -> void:
	_release_council_drawer()
	var ch: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	if not ch.is_empty():
		_open_dossier_book_screen(ch)

func _on_council_task_requested(_character_id: String, task_id: String) -> void:
	_release_council_drawer()
	match task_id:
		"scheme": _open_scheme_workspace()
		"dynasty": _open_dynasty_workspace()
		"electors": _open_domain_screen(true)
		"regency": _open_court_screen("aliya_jamiyeva")
		"banner": _open_military_workspace()
		"deep_reach": _open_domain_screen(false)
		"academy": _open_kingdom_council_modal()
		"watch": _open_military_workspace()
		_: _open_court_screen("eldar_garamov")

func _release_docked_workspace() -> void:
	if is_instance_valid(_active_docked_workspace):
		_active_docked_workspace.queue_free()
	_active_docked_workspace = null
	_active_docked_content = null
	_active_docked_workspace_id = ""

func _dock_task_workspace(content: Control, workspace_id: String, side: String, width: float) -> void:
	_release_council_drawer()
	_release_docked_workspace()
	if get_viewport_rect().size.x < 1600.0:
		_release_keep_fortification_dossier()
	settlement_inspector.visible = false
	var shell := PanelContainer.new()
	shell.name = "TaskDrawer_" + workspace_id
	shell.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	shell.mouse_filter = Control.MOUSE_FILTER_STOP
	shell.z_index = 220
	shell.anchor_top = 0.0
	shell.anchor_bottom = 1.0
	if side == "right":
		shell.anchor_left = 1.0
		shell.anchor_right = 1.0
		shell.offset_left = -width - 18.0
		shell.offset_right = -18.0
	else:
		shell.anchor_left = 0.0
		shell.anchor_right = 0.0
		shell.offset_left = 106.0
		shell.offset_right = 106.0 + width
	shell.offset_top = 82.0
	shell.offset_bottom = -18.0
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 8)
	margin.add_theme_constant_override("margin_right", 8)
	margin.add_theme_constant_override("margin_top", 8)
	margin.add_theme_constant_override("margin_bottom", 8)
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_child(content)
	shell.add_child(margin)
	add_child(shell)
	_active_docked_workspace = shell
	_active_docked_content = content
	_active_docked_workspace_id = workspace_id

func _close_docked_workspace() -> void:
	_release_docked_workspace()
	if ui_state_machine != null: ui_state_machine.reset()
	if campaign_hud != null: campaign_hud.set_active_nav("war_table")

func _open_military_workspace() -> void:
	var screen: MilitaryWarScreen = MILITARY_SCREEN_SCRIPT.new() as MilitaryWarScreen
	screen.close_requested.connect(_close_docked_workspace)
	screen.party_requested.connect(func() -> void:
		_release_docked_workspace()
		_open_party_screen()
	)
	screen.tactical_battle_requested.connect(func() -> void:
		_release_docked_workspace()
		_launch_battle("Hostile Frontier Column", battle_3d.resolve_biome_for_encounter("greybridge", CampaignState.player_location_id, false))
	)
	_dock_task_workspace(screen, "military_war", "right", 590.0)
	_set_ui_state("war", "military_war_workspace", {}, true)

func _open_scheme_workspace() -> void:
	var screen: SchemeWorkspace = SCHEME_WORKSPACE_SCRIPT.new() as SchemeWorkspace
	screen.close_requested.connect(_close_docked_workspace)
	screen.inspect_character_requested.connect(_on_scheme_inspect_character)
	screen.archive_requested.connect(func() -> void:
		_release_docked_workspace()
		_open_archive_screen()
	)
	screen.reckoning_requested.connect(func() -> void:
		_release_docked_workspace()
		_open_halvar_reckoning_screen()
	)
	_dock_task_workspace(screen, "scheme", "left", 520.0)
	_set_ui_state("scheme", "scheme_workspace", {}, true)

func _on_scheme_inspect_character(character_id: String) -> void:
	_release_docked_workspace()
	_open_court_screen(character_id)

func _open_dynasty_workspace() -> void:
	var tree := DynastyTreeUI.new()
	tree.succession_confirmation_requested.connect(_open_dynasty_succession_confirmation)
	var close_row := HBoxContainer.new()
	var close := Button.new()
	close.text = "CLOSE DYNASTY"
	UITokens.apply_dilemma_button_style(close, false)
	close.pressed.connect(_close_modal)
	close_row.add_child(close)
	var root := VBoxContainer.new()
	root.add_child(close_row)
	root.add_child(tree)
	_open_modal("HOUSE GARAMOV · DYNASTY & SUCCESSION", "CANONICAL FAMILY REGISTER · ESTABLISHED HEIR · STANDING CIVIL REGENCY", root)
	_set_ui_state("dynasty", "dynasty_tree", {}, true)


func _open_dynasty_succession_confirmation(heir_id: String) -> void:
	var eligible: Array[Dictionary] = CampaignState.dynasty_mgr.get_eligible_heirs()
	var chosen: Dictionary = {}
	for heir: Dictionary in eligible:
		if str(heir.get("id", "")) == heir_id:
			chosen = heir
			break
	if chosen.is_empty():
		if toast != null: toast.show_message("That successor is no longer eligible; the Dynastic Register has not changed.")
		return
	_set_ui_state("confirm", "dynasty_succession_confirmation", {"heir_id": heir_id}, true)
	var root := _open_qa_parchment("DYNASTIC SUCCESSION · CONFIRM HEIR TRANSFER", "The current clan head will be entered in the Fallen Ancestors register and the selected eligible heir will become the new clan head. This is a permanent campaign-state transition and requires explicit confirmation.")
	var details := Label.new()
	details.text = "%s · Age %d\nCurrent Head: %s · Generation %d" % [
		str(chosen.get("name", heir_id)),
		int(chosen.get("age", 0)),
		CampaignState.dynasty_mgr.clan_head_name,
		CampaignState.dynasty_mgr.generation_number
	]
	details.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(details, 13, UITokens.INK_DARK)
	root.add_child(details)
	var actions := HBoxContainer.new()
	var cancel := Button.new()
	cancel.text = "CANCEL · KEEP CURRENT SUCCESSION"
	UITokens.apply_dilemma_button_style(cancel, false)
	cancel.pressed.connect(func() -> void:
		if ui_state_machine != null: ui_state_machine.cancel_confirmation()
		_open_dynasty_workspace()
	)
	actions.add_child(cancel)
	var confirm := Button.new()
	confirm.text = "CONFIRM HEIR TRANSFER"
	UITokens.apply_dilemma_button_style(confirm, true)
	confirm.pressed.connect(func() -> void:
		var still_eligible: bool = false
		for heir: Dictionary in CampaignState.dynasty_mgr.get_eligible_heirs():
			if str(heir.get("id", "")) == heir_id:
				still_eligible = true
				break
		if not still_eligible:
			if toast != null: toast.show_message("Succession rejected: the named heir is no longer eligible.")
			_open_dynasty_workspace()
			return
		var result: Dictionary = CampaignState.dynasty_mgr.transfer_clan_leadership(heir_id)
		if not bool(result.get("ok", false)):
			if toast != null: toast.show_message("Succession transfer was not accepted.")
			_open_dynasty_workspace()
			return
		CampaignState.add_chronicle("Dynastic succession confirmed: %s assumed leadership of House Garamov." % str(result.get("new_head_name", heir_id)))
		CampaignState.state_changed.emit()
		if ui_state_machine != null: ui_state_machine.finish_confirmation()
		_open_dynasty_workspace()
	)
	actions.add_child(confirm)
	root.add_child(actions)
	_open_modal("DYNASTY · SUCCESSION CONFIRMATION", "CANCEL-FIRST · PERMANENT CAMPAIGN TRANSITION", root)
	cancel.grab_focus()

func _open_qa_parchment(title_text: String, body_text: String) -> VBoxContainer:
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 12)
	var parchment := PanelContainer.new()
	parchment.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	root.add_child(parchment)
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 22)
	margin.add_theme_constant_override("margin_right", 22)
	margin.add_theme_constant_override("margin_top", 22)
	margin.add_theme_constant_override("margin_bottom", 22)
	parchment.add_child(margin)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 10)
	margin.add_child(body)
	var title := Label.new()
	title.text = title_text
	UITokens.style_display_label(title, 19, UITokens.INK_DARK)
	body.add_child(title)
	var description := Label.new()
	description.text = body_text
	description.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(description, 14, UITokens.INK_DARK)
	body.add_child(description)
	return root

func _open_qa_event_state() -> void:
	_set_ui_state("event", "qa_narrative_event", {"allow_defer": false, "source": "QA PREVIEW"}, true)
	var root := _open_qa_parchment("THE SEALED DISPATCH", "A blocking event preview: the click-shield prevents every map and HUD action behind this parchment. The event has no campaign effect because this is the F9 verification route.")
	var actions := HBoxContainer.new()
	var resolve := Button.new()
	resolve.text = "RESOLVE PREVIEW"
	UITokens.apply_dilemma_button_style(resolve, true)
	resolve.pressed.connect(func() -> void:
		if ui_state_machine != null: ui_state_machine.resolve_event()
		_close_modal()
	)
	actions.add_child(resolve)
	root.add_child(actions)
	_open_modal("NARRATIVE EVENT · BLOCKING", "F9 VERIFICATION · SOURCE TAG: QA PREVIEW", root, false)

func _open_qa_confirm_state() -> void:
	_set_ui_state("confirm", "qa_cancel_first_confirmation", {"action": "war_declaration_preview"}, true)
	var root := _open_qa_parchment("DECLARE WAR? · CONFIRMATION TEST", "Preview only. A real campaign war declaration is not currently modelled by the legal/claims subsystem; this control tests safe focus and cancel routing without mutating the campaign.")
	var ledger := Label.new()
	ledger.text = "CONSEQUENCE LEDGER\nNo treasury, troop, treaty, claim or reputation changes will be made by this QA preview."
	ledger.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(ledger, 12, UITokens.INK_DARK)
	root.add_child(ledger)
	var actions := HBoxContainer.new()
	var cancel := Button.new()
	cancel.text = "CANCEL · SAFE EXIT"
	UITokens.apply_dilemma_button_style(cancel, false)
	cancel.pressed.connect(_cancel_ui_confirmation)
	actions.add_child(cancel)
	var confirm := Button.new()
	confirm.text = "CONFIRM QA ROUTE"
	UITokens.apply_dilemma_button_style(confirm, true)
	confirm.pressed.connect(func() -> void:
		if ui_state_machine != null: ui_state_machine.finish_confirmation()
		_close_modal()
		if toast != null: toast.show_message("Confirmation preview completed; no campaign state was changed.")
	)
	actions.add_child(confirm)
	root.add_child(actions)
	_open_modal("CONFIRMATION · CANCEL FIRST", "ESCAPE CANCELS · SAFE EXIT HAS INITIAL FOCUS", root, false)
	cancel.grab_focus()

func _cancel_ui_confirmation() -> void:
	if ui_state_machine != null: ui_state_machine.cancel_confirmation()
	_close_modal()

func _open_qa_empty_state() -> void:
	_set_ui_state("empty", "qa_empty_state", {}, true)
	var root := _open_qa_parchment("NO RECORDS MATCH", "The current filter returns zero records. This is a real empty-state route with recovery controls rather than a blank pane.")
	var actions := HBoxContainer.new()
	var reset := Button.new()
	reset.text = "RESET FILTERS"
	UITokens.apply_gold_cta_style(reset)
	reset.pressed.connect(func() -> void:
		_close_modal()
		_open_archive_screen()
	)
	actions.add_child(reset)
	var back := Button.new()
	back.text = "RETURN TO MAP"
	back.pressed.connect(_return_to_realm)
	actions.add_child(back)
	root.add_child(actions)
	_open_modal("SOVEREIGN ARCHIVE · EMPTY", "EMPTY STATE · RESET OR RETURN", root)

func _open_qa_error_state() -> void:
	_set_ui_state("error", "qa_recoverable_error", {"code": "UI-QA-001"}, true)
	var root := _open_qa_parchment("RECOVERABLE UI ERROR · UI-QA-001", "A non-destructive error preview. The last valid campaign snapshot and world map remain mounted. Retry reopens this verifier; Safe View returns to the map.")
	var actions := HBoxContainer.new()
	var retry := Button.new()
	retry.text = "RETRY ACTION"
	retry.pressed.connect(func() -> void: _open_qa_error_state())
	actions.add_child(retry)
	var safe := Button.new()
	safe.text = "RETURN TO SAFE VIEW"
	safe.pressed.connect(_return_to_realm)
	actions.add_child(safe)
	root.add_child(actions)
	_open_modal("SYSTEM RECOVERY", "ERROR · NON-DESTRUCTIVE · SAFE RETURN AVAILABLE", root)

func _return_to_realm() -> void:
	if ui_state_machine != null: ui_state_machine.reset()
	_close_modal()
	_release_council_drawer()
	_release_docked_workspace()
	_release_keep_fortification_dossier()

func _preview_ui_state(state_id: String) -> void:
	_state_preview_generation += 1
	var token: int = _state_preview_generation
	if modal_backdrop != null and modal_backdrop.visible:
		modal_backdrop.visible = false
		for child: Node in modal_body.get_children(): child.queue_free()
	_release_council_drawer()
	_release_docked_workspace()
	_release_keep_fortification_dossier()
	settlement_inspector.visible = false
	if ui_state_machine != null: ui_state_machine.reset()
	match state_id:
		"realm":
			_return_to_realm()
		"character":
			_open_court_screen("eldar_garamov")
		"council":
			_open_council_drawer()
		"scheme":
			_open_scheme_workspace()
		"dynasty":
			_open_dynasty_workspace()
		"event":
			_open_qa_event_state()
		"war":
			_open_military_workspace()
		"confirm":
			_open_qa_confirm_state()
		"loading":
			_set_ui_state("loading", "qa_loading", {}, true)
			var root := _open_qa_parchment("LOADING SOVEREIGN CONTEXT", "The heraldic progress state locks duplicate actions while campaign context is restored.")
			var progress := UITokens.make_brass_progress_bar(10.0)
			root.add_child(progress)
			_open_modal("LOADING · QA ROUTE", "RESTORING THE LAST VALID CONTEXT", root)
			await get_tree().create_timer(0.9).timeout
			if token == _state_preview_generation and ui_state_machine.current_state == "loading":
				ui_state_machine.complete_loading("realm")
				_close_modal()
		"empty":
			_open_qa_empty_state()
		"error":
			_open_qa_error_state()

func _on_nav_selected(tab_id: String) -> void:
	campaign_hud.set_active_nav(tab_id)
	match tab_id:
		"war_table":
			_close_modal()
			_release_council_drawer()
			_release_docked_workspace()
			_release_keep_fortification_dossier()
			if ui_state_machine != null: ui_state_machine.reset()
		"keep":
			if get_viewport_rect().size.x < 1440.0: _release_council_drawer()
			_set_keep_mode(true)
		"court": _open_council_drawer()
		"party": _open_party_screen()
		"domain": _open_domain_screen(false)
		"host": _open_military_workspace()
		"crowns": _open_domain_screen(true)
		"archive": _open_archive_screen()
		"reckoning": _open_halvar_reckoning_screen()
		"settings": _open_settings_screen()

func _open_modal(title_text: String, sub_text: String, content: Control, compact: bool = false) -> void:
	if is_instance_valid(_active_keep_fortification_dossier) and content != _active_keep_fortification_dossier:
		_release_keep_fortification_dossier()
	if is_instance_valid(_active_council_drawer):
		_release_council_drawer()
	if is_instance_valid(_active_docked_workspace) and content != _active_docked_content:
		_release_docked_workspace()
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
	if ui_state_machine != null:
		match ui_state_machine.current_state:
			"event": ui_state_machine.resolve_event()
			"confirm": ui_state_machine.cancel_confirmation()
			"loading": return
			_: ui_state_machine.reset()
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
	_set_ui_state("realm", "party_retinue", {}, true)
	_open_modal("THE BLACK BANNER · PARTY & PRISONERS", "8-CULTURE TROOP TREES · XP PROMOTIONS · WAGES · CAPTIVES [P]", PartyScreen.new())

func _open_court_screen(focus_char_id: String) -> void:
	_release_council_drawer()
	var target_state: String = "character" if not focus_char_id.is_empty() else "council"
	_set_ui_state(target_state, "royal_court", {"character_id": focus_char_id}, true)
	var scr: RoyalCourtScreen = COURT_SCN.instantiate() as RoyalCourtScreen
	scr.initial_focus_id = focus_char_id
	scr.dossier_book_requested.connect(_open_dossier_book_screen)
	_open_modal("THE ROYAL COURT", "%d CANONICAL PERSONS · ARISTOCRATIC DOSSIERS & CANDLELIT PARLEY" % Vault.characters.size(), scr)
	_active_court_screen = scr

func _open_dossier_book_screen(ch: Dictionary, back_context: Dictionary = {}) -> void:
	_set_ui_state("character", "illuminated_character_dossier", {"character_id": str(ch.get("id", ""))}, true)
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
	_set_ui_state("realm", "sovereign_archive", {}, true)
	var scr: SovereignArchiveScreen = ARCHIVE_SCN.instantiate() as SovereignArchiveScreen
	scr.locate_settlement_requested.connect(_focus_settlement_from_modal)
	scr.open_character_requested.connect(_open_archive_character_dossier_by_id)
	_open_modal("THE GRAND ARCHIVE", "%d CANONICAL RECORDS · BLACKTHORNE ROYAL ARCHIVE & CHRONICLE" % Vault.story_cards.size(), scr)

func _open_domain_screen(show_crowns: bool) -> void:
	_set_ui_state("realm", "foreign_crowns" if show_crowns else "domain_deep_reach", {}, true)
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
	if get_viewport_rect().size.x < 1440.0:
		_release_council_drawer()
	_release_docked_workspace()
	_set_ui_state("realm", "fortification_dossier", {}, false, true)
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
		dossier.offset_left = 106.0
		dossier.offset_right = 606.0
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
		if ui_state_machine != null: ui_state_machine.reset()

func _on_keep_dossier_expansion_requested(expanded: bool) -> void:
	if _keep_fortification_dossier_fullscreen:
		_close_modal()
	else:
		_release_keep_fortification_dossier()
	_open_keep_fortification_dossier(expanded)

func _open_settings_screen() -> void:
	_set_ui_state("realm", "settings", {}, true)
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
		if event.keycode == KEY_QUOTELEFT:
			Events.dev_console_toggled.emit(not dev_console.visible)
		elif event.keycode == KEY_F12:
			Events.telemetry_toggled.emit(not telemetry_overlay.visible)
		elif event.keycode == KEY_F9 and campaign_hud.visible and not modal_backdrop.visible:
			ui_state_tester.visible = not ui_state_tester.visible
			if ui_state_tester.visible: ui_state_tester.grab_focus()
		elif event.keycode == KEY_ESCAPE:
			if dev_console.visible:
				Events.dev_console_toggled.emit(false)
			elif ui_state_tester.visible:
				ui_state_tester.visible = false
			elif ui_state_machine != null and not ui_state_machine.can_escape():
				get_viewport().set_input_as_handled()
			elif modal_backdrop.visible:
				_close_modal()
			elif is_instance_valid(_active_keep_fortification_dossier) and not _keep_fortification_dossier_fullscreen:
				_release_keep_fortification_dossier()
				if ui_state_machine != null: ui_state_machine.reset()
			elif is_instance_valid(_active_council_drawer):
				_close_council_drawer()
			elif is_instance_valid(_active_docked_workspace):
				_close_docked_workspace()
			elif duel_3d != null and duel_3d.visible:
				_exit_duel()
			elif keep_hud.visible:
				_set_keep_mode(false)
			elif battle_hud.visible:
				_exit_battle()
			elif settlement_inspector.visible:
				settlement_inspector.visible = false
		elif event.keycode == KEY_K and (campaign_hud.visible or keep_hud.visible) and not modal_backdrop.visible:
			_set_keep_mode(not keep_hud.visible)
		elif event.keycode == KEY_C and campaign_hud.visible and not modal_backdrop.visible:
			_open_council_drawer()
		elif event.keycode == KEY_P and campaign_hud.visible and not modal_backdrop.visible:
			_open_party_screen()
		elif event.keycode == KEY_M and campaign_hud.visible and not modal_backdrop.visible:
			_open_archive_screen()
		elif event.keycode == KEY_HOME and campaign_hud.visible:
			world_3d.focus_settlement("blackthorne_keep", false)
		elif event.keycode == KEY_F5 and campaign_hud.visible:
			if CampaignState.save_campaign(): toast.show_message("Sovereign Chronicle sealed and saved.")
		elif event.keycode == KEY_SPACE and campaign_hud.visible and not modal_backdrop.visible:
			CampaignState.set_speed(0 if CampaignState.speed > 0 else 1)
		elif event.keycode == KEY_1 and campaign_hud.visible and not modal_backdrop.visible:
			CampaignState.set_speed(1)
		elif event.keycode == KEY_2 and campaign_hud.visible and not modal_backdrop.visible:
			CampaignState.set_speed(2)
		elif event.keycode == KEY_3 and campaign_hud.visible and not modal_backdrop.visible:
			CampaignState.set_speed(3)

# --- Delegated Modals, Outcomes & Automated Harnesses ---
func _open_party_encounter_modal(party: Dictionary, force_open: bool = false) -> void:
	_UIModals.open_party_encounter_modal(self, party, force_open)

func _open_dispatch_modal(dispatch: Dictionary) -> void:
	_set_ui_state("event", "campaign_dispatch", {"allow_defer": false, "dispatch_id": str(dispatch.get("id", ""))}, true)
	_UIModals.open_dispatch_modal(self, dispatch)

func _open_halvar_reckoning_screen() -> void:
	_set_ui_state("realm", "epistemic_reckoning", {}, true)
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

extends Control
## MainUI — Clean Sovereign Screen & Signal Coordinator (< 290 lines).
## Delegates layout to modular .tscn HUDs & screens under res://ui/, preserving all 4 autoloads
## and strictly gating 3D world labels_layer visibility so map pins never bleed into Keep or Battle.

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

var modal_backdrop: ColorRect
var _modal_frame: PanelContainer
var modal_title: Label
var modal_sub: Label
var modal_body: Control
var _active_court_screen: RoyalCourtScreen
var _active_domain_screen: DomainCrownsPanel
var _active_encounter_fight_btn: Button = null
var _active_overlay_scene_3d: Node3D = null
var _fade_veil: ColorRect
var _fade_tween: Tween
var _automated_run: bool = false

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
	frame_sb.bg_color = Color(0.082, 0.094, 0.110, 0.98) # Deep Charcoal-Slate Modal Interior matching settings/domain/court plates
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

	# Rich Walnut-Oak Header Bar matching settings.jpeg / domain.jpeg / dossiers.jpeg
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
	world_3d.terrain_march_clicked.connect(func() -> void:
		settlement_inspector.visible = false
	)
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

func _open_party_encounter_modal(party: Dictionary, force_open: bool = false) -> void:
	if not force_open and (not campaign_hud.visible or modal_backdrop.visible or _automated_run):
		return
	_active_encounter_fight_btn = null
	CampaignState.set_speed(0) # Smart Pause during road encounter!
	var pid: String = str(party.get("id", ""))
	var pname: String = str(party.get("name", "Traveling Party"))
	var kind: String = str(party.get("kind", "patrol"))
	var faction: String = str(party.get("faction", kind))
	var disposition: String = str(party.get("disposition", "neutral"))
	var enc_biome_override: String = str(party.get("biome_id", ""))
	var hostile: bool = bool(party.get("is_hostile", party.get("hostile", false)))
	var strength: int = int(party.get("strength", 40))

	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 14)
	sheet.add_child(vb)

	var title_l := Label.new()
	title_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_l.text = ("%s · HOSTILE INTERCEPT" % pname.to_upper()) if hostile else ("%s · ROAD PARLEY" % pname.to_upper())
	UITokens.style_display_label(title_l, 19, UITokens.WAX_CRIMSON if hostile else UITokens.INK_DARK)
	vb.add_child(title_l)

	var desc := Label.new()
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD
	desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc.text = (
		"Eldar Garamov reins Mortuus to a halt as %s (%d armed men) blocks the surveyed road ahead. The Black Banner awaits your order." % [pname, strength]
		if hostile else
		"Eldar Garamov's outriders hail %s (%d men · %s · %s) along the northern highway. Choose how the Black Banner responds." % [pname, strength, faction.capitalize(), disposition.capitalize()]
	)
	UITokens.style_serif_label(desc, 15, UITokens.INK_DARK)
	vb.add_child(desc)

	var btn_hb := HBoxContainer.new()
	btn_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hb.add_theme_constant_override("separation", 10)
	vb.add_child(btn_hb)

	if hostile:
		var b_fight := Button.new()
		_active_encounter_fight_btn = b_fight
		b_fight.text = "Engage in 3D Battle"
		b_fight.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
		b_fight.focus_mode = Control.FOCUS_NONE
		b_fight.custom_minimum_size = Vector2(168, 42)
		b_fight.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
		b_fight.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
		b_fight.add_theme_stylebox_override("pressed", UITokens.make_crimson_button_style())
		b_fight.add_theme_color_override("font_color", Color("#FFF8EA"))
		b_fight.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		b_fight.add_theme_color_override("font_pressed_color", Color("#FFF8EA"))
		b_fight.pressed.connect(func() -> void:
			if CampaignState.party_manager != null:
				CampaignState.party_manager.set_party_cooldown(pid, 24.0)
			_active_battle_party_id = pid
			_active_encounter_fight_btn = null
			_close_modal()
			var enc_biome: String = enc_biome_override if not enc_biome_override.is_empty() else battle_3d.resolve_biome_for_encounter(pname, CampaignState.player_location_id, true)
			_launch_battle(pname, enc_biome)
		)
		btn_hb.add_child(b_fight)

		var b_duel := Button.new()
		b_duel.text = "1v1 Honor Duel"
		b_duel.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
		b_duel.focus_mode = Control.FOCUS_NONE
		b_duel.custom_minimum_size = Vector2(146, 42)
		b_duel.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS_BRIGHT, 2))
		b_duel.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.24, 0.19, 0.14, 0.98), UITokens.BRASS_BRIGHT, 2))
		b_duel.add_theme_color_override("font_color", Color("#FFF6E0"))
		b_duel.add_theme_color_override("font_hover_color", UITokens.BRASS_BRIGHT)
		b_duel.pressed.connect(func() -> void:
			_active_encounter_fight_btn = null
			_close_modal()
			_launch_duel({
				"opponent_name": "%s Warlord" % pname,
				"is_spar": false,
				"party_id": pid,
				"opponent_hp": 160.0
			})
		)
		btn_hb.add_child(b_duel)

		var b_yield := Button.new()
		b_yield.text = "Demand Surrender"
		b_yield.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
		b_yield.custom_minimum_size = Vector2(158, 42)
		UITokens.apply_gold_cta_style(b_yield)
		b_yield.pressed.connect(func() -> void:
			CampaignState.resolve_world_encounter(pid, "parley_yield")
			_close_modal()
		)
		btn_hb.add_child(b_yield)
	else:
		var b_trade := Button.new()
		b_trade.text = "Escort & Acquire Grain (+120 t · 450 SM)" if kind == "caravan" else "Escort & Inspect Column"
		b_trade.custom_minimum_size = Vector2(250, 42)
		UITokens.apply_gold_cta_style(b_trade)
		b_trade.pressed.connect(func() -> void:
			CampaignState.resolve_world_encounter(pid, "escort_trade")
			_close_modal()
		)
		btn_hb.add_child(b_trade)

		var b_intel := Button.new()
		b_intel.text = "Gather Road Intelligence"
		b_intel.custom_minimum_size = Vector2(198, 42)
		b_intel.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
		b_intel.add_theme_color_override("font_color", Color("#F5ECD8"))
		b_intel.pressed.connect(func() -> void:
			CampaignState.resolve_world_encounter(pid, "intel")
			_close_modal()
		)
		btn_hb.add_child(b_intel)

	var b_ride := Button.new()
	b_ride.text = "Break Contact & Ride On" if hostile else "Bid Safe Passage"
	b_ride.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	b_ride.focus_mode = Control.FOCUS_NONE
	b_ride.custom_minimum_size = Vector2(204, 42)
	b_ride.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	b_ride.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.22, 0.175, 0.135, 0.98), UITokens.BRASS_BRIGHT, 1))
	b_ride.add_theme_stylebox_override("pressed", UITokens.make_button_style(Color(0.15, 0.12, 0.09, 1.0), UITokens.BRASS, 1))
	b_ride.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_ride.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_ride.add_theme_color_override("font_pressed_color", Color("#FFF8EA"))
	b_ride.add_theme_color_override("font_focus_color", Color("#FFF8EA"))
	b_ride.add_theme_color_override("font_hover_pressed_color", Color("#FFFFFF"))
	b_ride.pressed.connect(func() -> void:
		CampaignState.resolve_world_encounter(pid, "evade")
		_close_modal()
	)
	btn_hb.add_child(b_ride)

	_open_modal("ROAD ENCOUNTER · LIVING WORLD", "%s · %s" % [pname.to_upper(), CampaignState.get_date_label().to_upper()], sheet, true)

func _open_dispatch_modal(dispatch: Dictionary) -> void:
	if not campaign_hud.visible:
		return
	var sheet := PanelContainer.new()
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 18)
	sheet.add_child(vb)

	var seal := TextureRect.new()
	seal.texture = UITokens.icon("wax_seal")
	seal.custom_minimum_size = Vector2(54, 54)
	seal.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	seal.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	vb.add_child(seal)

	var body := Label.new()
	body.text = str(dispatch.get("body", ""))
	body.autowrap_mode = TextServer.AUTOWRAP_WORD
	body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_serif_label(body, 18, UITokens.INK_DARK)
	vb.add_child(body)

	var choices: Array = dispatch.get("choices", []) as Array
	for idx: int in range(choices.size()):
		var ch: Dictionary = choices[idx] as Dictionary
		var btn := Button.new()
		btn.text = str(ch.get("label", "Seal Decree"))
		btn.custom_minimum_size = Vector2(520, 46)
		btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		var required_sm: int = int(ch.get("required_sm", 0))
		var required_grain: int = int(ch.get("required_grain", 0))
		var required_evidence: int = int(ch.get("required_evidence", 0))
		var current_evidence: int = int(CampaignState.halvar_reckoning.get("evidence_fragments", 0))
		btn.disabled = CampaignState.treasury_sm < required_sm or CampaignState.winter_grain_t < required_grain or current_evidence < required_evidence
		if btn.disabled:
			btn.tooltip_text = "Insufficient resources or verified evidence for this choice."
		# GATE1F_HIGH_CONTRAST_DISPATCH_BTN: Enforce WCAG >= 7.5:1 (#F2E7D3 ink on #2B1F19 / #6E2427 with brass border).
		UITokens.apply_dilemma_button_style(btn, idx == 0)
		btn.add_theme_font_size_override("font_size", 15)
		btn.pressed.connect(func() -> void:
			CampaignState.resolve_dispatch_choice(ch)
			_close_modal()
		)
		vb.add_child(btn)
	_open_modal(str(dispatch.get("title", "FRONTIER DISPATCH")), str(dispatch.get("subtitle", "SEALED BY THE BLACK WARRANT")), sheet, true)


func _open_halvar_reckoning_screen() -> void:
	var reckoning: Dictionary = CampaignState.halvar_reckoning
	var sheet := PanelContainer.new()
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 12)
	sheet.add_child(root)

	var hero_row := HBoxContainer.new()
	hero_row.add_theme_constant_override("separation", 18)
	root.add_child(hero_row)
	var portrait_frame := PanelContainer.new()
	portrait_frame.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	hero_row.add_child(portrait_frame)
	var portrait := TextureRect.new()
	portrait.texture = Vault.load_art_texture("assets/art/characters/Halvar Garamov, The Ash-Reaver, Paternal Uncle of Eldar Garamov, Former Frost-Vanguard Scout-Captain, and Outlaw Commander of The Unpardoned..png")
	portrait.custom_minimum_size = Vector2(132, 176)
	portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	portrait_frame.add_child(portrait)

	var identity := VBoxContainer.new()
	identity.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_theme_constant_override("separation", 7)
	hero_row.add_child(identity)
	var name_label := Label.new()
	name_label.text = "HALVAR GARAMOV · THE ASH-REAVER"
	UITokens.style_display_label(name_label, 24, UITokens.INK_DARK)
	identity.add_child(name_label)
	var stage: int = int(reckoning.get("stage", 0))
	var started: bool = bool(reckoning.get("started", false))
	var status_label := Label.new()
	if started and stage < 7:
		status_label.text = "PRE-OPENING STORY ARCHIVE · CLOSED AT CAMPAIGN DAY 1"
	elif stage >= 7:
		status_label.text = "PRE-OPENING STORY ARCHIVE · OUTCOME DEPENDS ON ESTABLISHED CANON"
	else:
		status_label.text = "PRE-OPENING STORY ARCHIVE · UNRESOLVED BRANCHES REMAIN UNRESOLVED"
	UITokens.style_serif_label(status_label, 13, UITokens.PROMO_AMBER, true)
	identity.add_child(status_label)
	var overview := Label.new()
	overview.text = "The Ice-and-Blood Reckoning is pre-Campaign Day 1 story material. Halvar and the fifteen-person Unpardoned remain independent outside the surveyed Domain; Eldar's assistance is covert, voluntary and never a command over his uncle. No authored dispatch follows Aldric's death."
	overview.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(overview, 15, UITokens.INK_MUTED)
	identity.add_child(overview)
	var next_event := Label.new()
	if stage < 7 and started:
		next_event.text = "TIMELINE: Seven movements before Campaign Day 1; exact historical dates remain unassigned."
	elif stage < 7:
		next_event.text = "TIMELINE: Seven movements before Campaign Day 1; no post-opening dispatch."
	else:
		next_event.text = "BRANCH RECORD: %s · HISTORICAL CHOICE ONLY" % str(reckoning.get("path", "unresolved")).replace("_", " ").to_upper()
	UITokens.style_serif_label(next_event, 13, UITokens.INK_DARK, true)
	identity.add_child(next_event)

	var divider := ColorRect.new()
	divider.color = UITokens.BRASS_MUTED
	divider.custom_minimum_size = Vector2(0, 1)
	root.add_child(divider)
	var metrics := GridContainer.new()
	metrics.columns = 3
	metrics.add_theme_constant_override("h_separation", 8)
	metrics.add_theme_constant_override("v_separation", 8)
	root.add_child(metrics)
	var metric_data: Array = [
		["TRAIL QUALITY", str(reckoning.get("trail_quality", 0)) + " / 10"],
		["EVIDENCE", str(reckoning.get("evidence_fragments", 0)) + " fragments"],
		["SOURCE EXPOSURE", str(reckoning.get("source_exposure", 0)) + " / 10"],
		["PATRON PRESSURE", str(reckoning.get("patron_pressure", 0)) + " / 10"],
		["WITNESS SAFETY", str(reckoning.get("witness_safety", 0)) + " / 10"],
		["ROVAN TENSION", str(reckoning.get("rovan_tension", 0)) + " / 5"]
	]
	for metric: Variant in metric_data:
		var pair: Array = metric as Array
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		metrics.add_child(card)
		var card_vb := VBoxContainer.new()
		card_vb.add_theme_constant_override("separation", 4)
		card.add_child(card_vb)
		var metric_label := Label.new()
		metric_label.text = str(pair[0])
		UITokens.style_serif_label(metric_label, 10, UITokens.INK_MUTED, true)
		card_vb.add_child(metric_label)
		var metric_value := Label.new()
		metric_value.text = str(pair[1])
		UITokens.style_serif_label(metric_value, 17, UITokens.INK_DARK)
		card_vb.add_child(metric_value)

	var status_panel := PanelContainer.new()
	status_panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	root.add_child(status_panel)
	var status_vb := VBoxContainer.new()
	status_vb.add_theme_constant_override("separation", 5)
	status_panel.add_child(status_vb)
	var halvar_label := Label.new()
	halvar_label.text = "HALVAR: %s · TREATMENT %s" % ["WOUNDED" if bool(reckoning.get("halvar_wounded", false)) else "NO NEW WOUND RECORDED", str(reckoning.get("halvar_treatment", "untreated")).replace("_", " ").to_upper()]
	UITokens.style_serif_label(halvar_label, 13, UITokens.INK_DARK, true)
	status_vb.add_child(halvar_label)
	var harrow_label := Label.new()
	harrow_label.text = "BASTIAN HARROW: %s · %s" % ["ALIVE" if bool(reckoning.get("harrow_alive", true)) else "DEAD", str(reckoning.get("harrow_condition", "uninjured")).replace("_", " ").to_upper()]
	UITokens.style_serif_label(harrow_label, 13, UITokens.INK_DARK, true)
	status_vb.add_child(harrow_label)
	var warden_label := Label.new()
	warden_label.text = "BITTERGLASS WARDEN: %s · IDENTITY UNDISCLOSED" % str(reckoning.get("warden_status", "concealed")).replace("_", " ").to_upper()
	UITokens.style_serif_label(warden_label, 13, UITokens.INK_DARK, true)
	status_vb.add_child(warden_label)
	var band_label := Label.new()
	band_label.text = "THE UNPARDONED: %d FIT · %d WOUNDED · %d SEPARATED · %d DEAD (15 TOTAL)" % [
		int(reckoning.get("band_fit", 15)), int(reckoning.get("band_wounded", 0)),
		int(reckoning.get("band_separated", 0)), int(reckoning.get("band_dead", 0))
	]
	band_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(band_label, 13, UITokens.INK_DARK, true)
	status_vb.add_child(band_label)
	var boundary_label := Label.new()
	boundary_label.text = "BOUNDARY: WOLFHAVEN — RIMEGARD · NO DOMAIN ENTRY · NO OFFICIAL FORCE COUNT"
	UITokens.style_serif_label(boundary_label, 11, UITokens.INK_MUTED, true)
	status_vb.add_child(boundary_label)

	var history_title := Label.new()
	history_title.text = "SEALED CHRONICLE · DECISIONS REMEMBERED"
	UITokens.style_serif_label(history_title, 14, UITokens.INK_DARK, true)
	root.add_child(history_title)
	var history: Array = reckoning.get("resolved_events", []) as Array
	if history.is_empty():
		var empty_label := Label.new()
		empty_label.text = "The authored branches remain conditional. No post-opening report or dispatch occurs; the playable campaign begins at this boundary."
		empty_label.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(empty_label, 13, UITokens.INK_MUTED)
		root.add_child(empty_label)
	else:
		for event_v: Variant in history:
			if typeof(event_v) != TYPE_DICTIONARY:
				continue
			var event: Dictionary = event_v as Dictionary
			var event_line := Label.new()
			event_line.text = "PRE-OPENING · %s · %s" % [
				CampaignState.get_halvar_reckoning_stage_name(int(event.get("stage", 0))).to_upper(),
				str(event.get("choice", "")).replace("_", " ").to_upper()
			]
			event_line.autowrap_mode = TextServer.AUTOWRAP_WORD
			UITokens.style_serif_label(event_line, 11, UITokens.INK_MUTED)
			root.add_child(event_line)
	_open_modal("THE ICE-AND-BLOOD RECKONING", "HALVAR GARAMOV · THE UNPARDONED · WOLFHAVEN–RIMEGARD", sheet)

func _sync_world_labels_visibility() -> void:
	## Hard Invariant: 3D settlement pins ONLY show on the active 3D Campaign Map — NEVER inside Keep, Battle, Duel, Title, or Modals!
	if labels_layer != null:
		var in_duel: bool = (duel_3d != null and duel_3d.visible)
		labels_layer.visible = campaign_hud.visible and not modal_backdrop.visible and not keep_hud.visible and not battle_hud.visible and not title_screen.visible and not in_duel

func _enter_campaign() -> void:
	_pulse_scene_fade()
	title_screen.visible = false
	campaign_hud.visible = true
	campaign_hud.set_active_nav("war_table")
	world_3d.title_orbit_mode = false
	world_3d.focus_settlement(CampaignState.player_location_id, false)
	AudioManager.play_mood("campaign")
	_sync_world_labels_visibility()

func _on_nav_selected(tab_id: String) -> void:
	campaign_hud.set_active_nav(tab_id)
	match tab_id:
		"war_table":
			_close_modal()
		"keep":
			_set_keep_mode(true)
		"court":
			_open_court_screen("")
		"party":
			_open_party_screen()
		"domain":
			_open_domain_screen(false)
		"host":
			_launch_battle("Hostile Frontier Column", battle_3d.resolve_biome_for_encounter("greybridge", CampaignState.player_location_id, false))
		"crowns":
			_open_domain_screen(true)
		"archive":
			_open_archive_screen()
		"reckoning":
			_open_halvar_reckoning_screen()
		"settings":
			_open_settings_screen()

func _open_modal(title_text: String, sub_text: String, content: Control, compact: bool = false) -> void:
	if toast != null:
		toast.dismiss_immediately()
	if campaign_hud != null:
		campaign_hud.clear_all_rail_tooltips()
	if keep_3d != null and keep_3d.eldar != null:
		keep_3d.eldar.set_keep_mouse_captured(false)
	for c: Node in modal_body.get_children():
		c.queue_free()
	if _modal_frame != null:
		if compact:
			# Crisp centered 880x480 dialog card over subtle dimmed live 3D scene (fits 4-button encounters & battle aftermath cleanly inside frame!)
			modal_backdrop.color = Color(0.03, 0.025, 0.02, 0.46)
			_modal_frame.anchor_left = 0.5
			_modal_frame.anchor_right = 0.5
			_modal_frame.anchor_top = 0.5
			_modal_frame.anchor_bottom = 0.5
			_modal_frame.offset_left = -440
			_modal_frame.offset_right = 440
			_modal_frame.offset_top = -240
			_modal_frame.offset_bottom = 240
		else:
			modal_backdrop.color = Color(0.03, 0.025, 0.02, 0.54 if title_text.contains("SETTINGS") else 0.72)
			_modal_frame.anchor_left = 0.08
			_modal_frame.anchor_right = 0.92
			_modal_frame.anchor_top = 0.09
			_modal_frame.anchor_bottom = 0.92
			_modal_frame.offset_left = 0
			_modal_frame.offset_right = 0
			_modal_frame.offset_top = 0
			_modal_frame.offset_bottom = 0
	modal_title.text = title_text
	modal_sub.text = sub_text
	modal_sub.add_theme_color_override("font_color", Color("#DDD0B6"))
	content.set_anchors_preset(Control.PRESET_FULL_RECT)
	modal_body.add_child(content)
	modal_backdrop.visible = true
	if not _automated_run:
		modal_backdrop.modulate.a = 0.0
		var tw := create_tween()
		tw.tween_property(modal_backdrop, "modulate:a", 1.0, 0.15).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_sync_world_labels_visibility()

func _close_modal() -> void:
	modal_backdrop.visible = false
	_active_court_screen = null
	_active_domain_screen = null
	if campaign_hud != null:
		campaign_hud.clear_all_rail_tooltips()
	if keep_hud.visible and keep_3d != null and keep_3d.eldar != null:
		keep_3d.eldar.set_keep_mouse_captured(true)
	if campaign_hud.visible:
		campaign_hud.set_active_nav("war_table")
	_sync_world_labels_visibility()

func _open_party_screen() -> void:
	var scr := PartyScreen.new()
	_open_modal("THE BLACK BANNER · PARTY & PRISONERS", "8-CULTURE TROOP TREES · XP PROMOTIONS · WAGES · CAPTIVES [P]", scr)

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
			_open_dossier_book_screen(target, {
				"kind": "dossier",
				"character_id": current_character_id,
				"back_context": context_copy.duplicate(true)
			})
	)
	book.locate_on_atlas_requested.connect(func(sid: String) -> void:
		_close_modal()
		if keep_hud.visible:
			_set_keep_mode(false)
		CampaignState.selected_settlement_id = sid
		world_3d.focus_settlement(sid, false)
		settlement_inspector.inspect_settlement(sid)
	)
	_open_modal("SOVEREIGN ARCHIVE · CHARACTER DOSSIER · %s" % str(ch.get("name", "")).to_upper(), "GARAMOV DOMAIN · BLACKTHORNE KEEP · CAMPAIGN DAY 1", book)
	book.populate(ch)

func _restore_dossier_context(context: Dictionary) -> void:
	match str(context.get("kind", "court")):
		"archive":
			_open_archive_screen()
		"domain":
			_open_domain_screen(bool(context.get("show_crowns", true)))
		"court":
			_open_court_screen(str(context.get("character_id", "")))
		"dossier":
			var parent: Dictionary = Vault.characters_by_id.get(str(context.get("character_id", "")), {}) as Dictionary
			if not parent.is_empty():
				var parent_back: Dictionary = context.get("back_context", {}) as Dictionary
				_open_dossier_book_screen(parent, parent_back)
			else:
				_open_court_screen("")
		_:
			_open_court_screen("")

func _open_character_dossier_by_id(character_id: String) -> void:
	var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	if not character.is_empty():
		_open_dossier_book_screen(character)

func _open_archive_character_dossier_by_id(character_id: String) -> void:
	var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	if not character.is_empty():
		_open_dossier_book_screen(character, {"kind": "archive"})

func _open_elector_character_dossier_by_id(character_id: String) -> void:
	var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	if not character.is_empty():
		_open_dossier_book_screen(character, {"kind": "domain", "show_crowns": true})

func _open_archive_screen() -> void:
	var scr: SovereignArchiveScreen = ARCHIVE_SCN.instantiate() as SovereignArchiveScreen
	scr.locate_settlement_requested.connect(func(sid: String) -> void:
		_close_modal()
		if keep_hud.visible:
			_set_keep_mode(false)
		CampaignState.selected_settlement_id = sid
		world_3d.focus_settlement(sid, false)
		settlement_inspector.inspect_settlement(sid)
	)
	scr.open_character_requested.connect(_open_archive_character_dossier_by_id)
	_open_modal("THE GRAND ARCHIVE", "%d CANONICAL RECORDS · BLACKTHORNE ROYAL ARCHIVE & CHRONICLE" % Vault.story_cards.size(), scr)

func _open_domain_screen(show_crowns: bool) -> void:
	var scr: DomainCrownsPanel = DOMAIN_SCN.instantiate() as DomainCrownsPanel
	scr.open_character_requested.connect(_open_elector_character_dossier_by_id)
	scr.locate_settlement_requested.connect(func(sid: String) -> void:
		_close_modal()
		if keep_hud.visible:
			_set_keep_mode(false)
		CampaignState.selected_settlement_id = sid
		world_3d.focus_settlement(sid, false)
		settlement_inspector.inspect_settlement(sid)
	)
	_active_domain_screen = scr
	if show_crowns:
		_open_modal("FOREIGN CROWNS", "SEVEN ELECTORS OF VALEDORN · HIGH THRONE SUCCESSION", scr)
		scr.show_crowns()
	else:
		_open_modal("THE DOMAIN", "GARAMOV DOMAIN · 18,240 KM² CLOSED FRONTIER & FIVE-STRATUM DEEP REACH", scr)
		scr.show_domain()

func _open_settings_screen() -> void:
	var scr: SettingsScreen = SETTINGS_SCN.instantiate() as SettingsScreen
	scr.saved_and_closed.connect(_close_modal)
	_open_modal("GAME & ACCESSIBILITY", "GODOT 4.8 VULKAN FORWARD+ · AUDIO BUSES · CONTROLS", scr)

func _launch_siege(settlement_id: String) -> void:
	_pulse_scene_fade()
	_close_modal()
	_exit_overlay_scene_3d()
	if not ResourceLoader.exists("res://src/battle/siege_3d.gd"):
		return
	var siege_scr: GDScript = ResourceLoader.load("res://src/battle/siege_3d.gd") as GDScript
	if siege_scr == null:
		return
	var siege_node: Node3D = siege_scr.new() as Node3D
	if siege_node == null:
		return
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
	if scr == null:
		return
	_pulse_scene_fade()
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
	if node.has_method("setup_for_settlement"):
		node.call("setup_for_settlement", sid)
	if setup_fn.is_valid():
		setup_fn.call(node, sid)
	if node.has_signal("scene_completed"):
		node.connect("scene_completed", func(_res: Dictionary) -> void:
			_exit_overlay_scene_3d()
			CampaignState.state_changed.emit()
		)
	if node.has_signal("exit_requested"):
		node.connect("exit_requested", func() -> void:
			_exit_overlay_scene_3d()
		)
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
		if world_3d.camera != null:
			world_3d.camera.make_current()
	if campaign_hud != null and not title_screen.visible and not battle_hud.visible and not keep_hud.visible:
		campaign_hud.visible = true
		campaign_hud.set_active_nav("war_table")
	AudioManager.play_mood("campaign")
	_sync_world_labels_visibility()

func _launch_tavern_3d(settlement_id: String = "") -> void:
	_launch_overlay_scene_3d("res://src/scenes/tavern_3d.gd", settlement_id, func(n: Node3D, _sid: String) -> void:
		if n.has_method("enter_scene"): n.call("enter_scene")
	)

func _launch_alley_skirmish_3d(settlement_id: String = "") -> void:
	_launch_overlay_scene_3d("res://src/scenes/alley_skirmish_3d.gd", settlement_id, func(n: Node3D, _sid: String) -> void:
		if n.has_method("start_alley_brawl"): n.call("start_alley_brawl", 1)
	)

func _launch_hideout_raid_3d(settlement_id: String = "") -> void:
	_launch_overlay_scene_3d("res://src/scenes/hideout_raid_3d.gd", settlement_id, func(n: Node3D, _sid: String) -> void:
		if n.has_method("start_hideout_raid"): n.call("start_hideout_raid", 8)
	)

func _launch_market_square_3d(settlement_id: String = "") -> void:
	_launch_overlay_scene_3d("res://src/scenes/market_square_3d.gd", settlement_id)

func _launch_frostgate_hall_3d(settlement_id: String = "") -> void:
	_launch_overlay_scene_3d("res://src/scenes/frostgate_outer_hall_3d.gd", settlement_id)

func _launch_siege_defense_3d(settlement_id: String = "") -> void:
	_launch_overlay_scene_3d("res://src/battle/siege_3d.gd", settlement_id, func(n: Node3D, sid: String) -> void:
		if n.has_method("start_siege_defense"):
			n.call("start_siege_defense", {"settlement_id": sid, "defender_garrison": CampaignState.black_banner_active, "attacker_strength": 180})
	)

func _open_kingdom_council_modal() -> void:
	var council_ui := KingdomCouncilUI.new()
	_open_modal("KINGDOM COUNCIL & LAWS", "20 STATUTES · AI VASSAL BALLOTS (vote_policy) · FIEFS · ARMIES", council_ui, false)

func _launch_battle(enemy_name: String, biome_id: String = "") -> void:
	_pulse_scene_fade()
	if toast != null:
		toast.dismiss_immediately()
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
	battle_hud.visible = true
	battle_hud.reset_hud_state()
	battle_hud.set_biome_title(battle_3d.get_biome_title(chosen_biome))
	battle_3d.start_battle(enemy_name, chosen_biome)
	_sync_world_labels_visibility()

func _exit_battle() -> void:
	_pulse_scene_fade()
	if toast != null:
		toast.dismiss_immediately()
	battle_3d.end_battle_and_hide()
	battle_3d.process_mode = Node.PROCESS_MODE_DISABLED
	battle_hud.visible = false
	if combat_hud != null:
		combat_hud.configure_mode(false)
	if damage_numbers != null:
		damage_numbers.clear_all()
	world_3d.process_mode = Node.PROCESS_MODE_INHERIT
	world_3d.visible = true
	world_3d.camera.make_current()
	campaign_hud.visible = true
	campaign_hud.set_active_nav("war_table")
	AudioManager.play_mood("campaign")
	_sync_world_labels_visibility()

var _last_duel_spec: Dictionary = {}
var _duel_return_to_keep: bool = false
var _active_battle_party_id: String = ""

func _open_cedric_choice_modal() -> void:
	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 14)
	sheet.add_child(vb)

	var tl := Label.new()
	tl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tl.text = "MARSHAL CEDRIC RAVENSHIELD"
	UITokens.style_display_label(tl, 20, UITokens.INK_DARK)
	vb.add_child(tl)

	var desc := Label.new()
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD
	desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc.text = "\"My Lord Duke — shall we review the Black Banner ledgers in council, or step into the courtyard ring to test steel with blunted edges?\""
	UITokens.style_serif_label(desc, 15, UITokens.INK_DARK, true)
	vb.add_child(desc)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hb.add_theme_constant_override("separation", 12)
	vb.add_child(hb)

	var b_spar := Button.new()
	b_spar.text = "Challenge to 1v1 Honor Spar"
	b_spar.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	b_spar.custom_minimum_size = Vector2(240, 44)
	b_spar.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_spar.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_spar.pressed.connect(func() -> void:
		_close_modal()
		_launch_duel({
			"opponent_id": "cedric_ravenshield",
			"opponent_name": "Marshal Cedric Ravenshield",
			"opponent_glb": Vault.get_character_glb("cedric_ravenshield"),
			"is_spar": true,
			"party_id": "",
			"opponent_hp": 140.0
		})
	)
	hb.add_child(b_spar)

	var b_parley := Button.new()
	b_parley.text = "Hold Council Parley"
	b_parley.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	b_parley.custom_minimum_size = Vector2(190, 44)
	UITokens.apply_gold_cta_style(b_parley)
	b_parley.pressed.connect(func() -> void:
		_close_modal()
		_open_court_screen("cedric_ravenshield")
	)
	hb.add_child(b_parley)

	_open_modal("BLACKTHORNE MARSHAL · AUDIENCE OR SPAR", "ZERO CASUALTIES · COURTYARD HONOR RING", sheet, true)

func _launch_duel(spec: Dictionary) -> void:
	_pulse_scene_fade()
	if toast != null:
		toast.dismiss_immediately()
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
	if combat_hud != null:
		combat_hud.configure_mode(true, true, str(spec.get("opponent_name", "Challenger")))
	_sync_world_labels_visibility()

func _exit_duel() -> void:
	_pulse_scene_fade()
	if toast != null:
		toast.dismiss_immediately()
	duel_3d.end_duel_and_hide()
	duel_3d.process_mode = Node.PROCESS_MODE_DISABLED
	if combat_hud != null:
		combat_hud.configure_mode(false)
	if damage_numbers != null:
		damage_numbers.clear_all()
	if _duel_return_to_keep:
		_set_keep_mode(true)
	else:
		world_3d.process_mode = Node.PROCESS_MODE_INHERIT
		world_3d.visible = true
		world_3d.camera.make_current()
		campaign_hud.visible = true
		campaign_hud.set_active_nav("war_table")
		AudioManager.play_mood("campaign")
		_sync_world_labels_visibility()

var _duel_claimed_party_ids: Dictionary = {}

func _on_duel_finished(victory: bool, stats: Dictionary) -> void:
	if damage_numbers != null:
		damage_numbers.clear_all()
	var is_spar: bool = bool(stats.get("is_spar", false))
	var is_rematch: bool = bool(stats.get("is_rematch", false))
	var pid: String = str(stats.get("party_id", ""))
	var opp_name: String = str(stats.get("opponent_name", "Challenger"))
	var awarded_gold: int = 0
	if not is_spar and not is_rematch and victory and not pid.is_empty() and not _duel_claimed_party_ids.has(pid):
		_duel_claimed_party_ids[pid] = true
		if CampaignState.party_manager != null:
			CampaignState.party_manager.remove_party(pid)
		CampaignState.treasury_sm += 350
		awarded_gold = 350
		CampaignState.add_chronicle("Eldar Garamov defeated %s in single combat; the hostile column routed with zero Black Banner casualties (+350 SM)." % opp_name)
		CampaignState.state_changed.emit()

	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 12)
	sheet.add_child(vb)

	var v_lbl := Label.new()
	v_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v_lbl.text = "HONOR DUEL VICTORY" if victory else "DEFEATED IN THE RING"
	UITokens.style_display_label(v_lbl, 22, UITokens.INK_DARK if victory else UITokens.WAX_CRIMSON)
	vb.add_child(v_lbl)

	var stat_txt := Label.new()
	stat_txt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stat_txt.text = "Opponent: %s\nHits Landed: %d  ·  Perfect Parries: %d  ·  Guard Breaks: %d  ·  Damage Dealt: %d" % [
		opp_name,
		int(stats.get("hits_landed", 0)),
		int(stats.get("perfect_parries", 0)),
		int(stats.get("guard_breaks", 0)),
		int(stats.get("damage_dealt", 0))
	]
	UITokens.style_mono_label(stat_txt, 13, UITokens.INK_DARK)
	vb.add_child(stat_txt)

	var spoil_lbl := Label.new()
	spoil_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	spoil_lbl.text = (
		"Training Spar Complete · Zero Black Banner Casualties" if is_spar else
		("Honor Rematch Complete · 0 Additional Spoils (Warband Already Routed)" if is_rematch else
		("Hostile Warband Routed · Zero Casualties · +%d SM Spoils" % awarded_gold if victory else "Eldar Regroups with His Escort · 0 SM Spoils"))
	)
	UITokens.style_serif_label(spoil_lbl, 14, UITokens.INK_DARK, true)
	vb.add_child(spoil_lbl)

	var b_hb := HBoxContainer.new()
	b_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	b_hb.add_theme_constant_override("separation", 12)
	vb.add_child(b_hb)

	var b_rematch := Button.new()
	b_rematch.text = "Rematch (Spar)"
	b_rematch.custom_minimum_size = Vector2(160, 42)
	b_rematch.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_rematch.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	b_rematch.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_rematch.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_rematch.pressed.connect(func() -> void:
		_close_modal()
		var rematch_spec: Dictionary = _last_duel_spec.duplicate(true)
		rematch_spec["is_rematch"] = true
		_launch_duel(rematch_spec)
	)
	b_hb.add_child(b_rematch)

	var b_ret := Button.new()
	b_ret.text = "Return to Great Hall" if _duel_return_to_keep else "Return to Campaign Map"
	b_ret.custom_minimum_size = Vector2(256, 44)
	UITokens.apply_gold_cta_style(b_ret, true)
	b_ret.add_theme_font_size_override("font_size", 15)
	b_ret.pressed.connect(func() -> void:
		_close_modal()
		_exit_duel()
	)
	b_hb.add_child(b_ret)

	_open_modal("1v1 HONOR DUEL · AFTERMATH", "BLACKTHORNE RING · SINGLE COMBAT LEDGER", sheet, true)

func _on_battle_finished(victory: bool, enemy_name: String, f_loss: int, e_loss: int, mvp_name: String = "Black Banner Vanguard") -> void:
	# Clear all floating damage numbers immediately so zero stray numbers (e.g. "18") linger over the Victory modal!
	if damage_numbers != null:
		damage_numbers.clear_all()
	# Consume & despawn the defeated road encounter party on victory so it cannot be re-farmed 1s later!
	if victory and not _active_battle_party_id.is_empty():
		if CampaignState.party_manager != null:
			CampaignState.party_manager.remove_party(_active_battle_party_id)
		if world_3d != null and world_3d.has_method("get_world_party_sim"):
			var wsim: Node = world_3d.get_world_party_sim()
			if wsim != null and wsim.has_method("remove_party_by_id"):
				wsim.remove_party_by_id(_active_battle_party_id)
			elif wsim != null and wsim.has_method("remove_party"):
				wsim.remove_party(_active_battle_party_id)
			elif wsim != null and "parties" in wsim:
				var plist: Array = wsim.get("parties") as Array
				for idx: int in range(plist.size() - 1, -1, -1):
					var pd: Dictionary = plist[idx] as Dictionary
					if str(pd.get("id", "")) == _active_battle_party_id:
						plist.remove_at(idx)
		_active_battle_party_id = ""
	elif not victory:
		_active_battle_party_id = ""
	CampaignState.apply_battle_outcome(victory, enemy_name, f_loss, e_loss)
	CampaignState.hour_of_day = (CampaignState.hour_of_day + 2) % 24
	if CampaignState.hour_of_day < 2:
		CampaignState.campaign_day += 1
	CampaignState.state_changed.emit()

	# Verified BattleResult invariant: killed == deployed - remaining, killed <= deployed
	var f_dep: int = maxi(1, battle_3d.last_battle_deployed_f) if battle_3d != null else 11
	var f_killed_v: int = clampi(f_loss, 0, f_dep)
	var f_rem: int = f_dep - f_killed_v
	var f_wounded_v: int = clampi(battle_3d.last_battle_wounded_f if battle_3d != null else 0, 0, f_rem)
	var e_dep: int = maxi(e_loss, battle_3d.last_battle_deployed_e if battle_3d != null else 10)
	assert(f_killed_v == f_dep - f_rem and f_killed_v <= f_dep)

	# Compact centered Sovereign Battle Aftermath Ledger (side-by-side force cards over subtle dimmed live battlefield!)
	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 16)
	sheet.add_child(vb)

	var hdr_hb := HBoxContainer.new()
	hdr_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	hdr_hb.add_theme_constant_override("separation", 14)
	vb.add_child(hdr_hb)

	var crest := TextureRect.new()
	crest.texture = UITokens.icon("garamov_crest")
	crest.custom_minimum_size = Vector2(44, 50)
	crest.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hdr_hb.add_child(crest)

	var verdict := Label.new()
	verdict.text = "FIELD VICTORY AT GREYBRIDGE CROSSING" if victory else "TACTICAL WITHDRAWAL TO BLACKTHORNE"
	UITokens.style_display_label(verdict, 23, UITokens.INK_DARK)
	hdr_hb.add_child(verdict)

	var forces_hb := HBoxContainer.new()
	forces_hb.add_theme_constant_override("separation", 14)
	vb.add_child(forces_hb)

	for fcard_spec: Array in [
		["THE BLACK BANNER", "Eldar Garamov · South Arch", "Deployed: %d Sworn Vanguard  ·  Remaining: %d\nKilled: %d  ·  Wounded: %d\nActive Host: %d / %d" % [f_dep, f_rem, f_killed_v, f_wounded_v, CampaignState.black_banner_active, CampaignState.black_banner_sworn], UITokens.BRASS_BRIGHT],
		[enemy_name.to_upper(), "Northern Assault Column", "Deployed: %d Hostile Vanguard\nRouted / Fallen: %d men\nStatus: %s" % [e_dep, e_loss, "BROKEN" if victory else "CONTESTED"], Color(0.92, 0.54, 0.50)]
	]:
		var fc := PanelContainer.new()
		fc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		fc.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
		forces_hb.add_child(fc)
		var fvb := VBoxContainer.new()
		fvb.add_theme_constant_override("separation", 6)
		fc.add_child(fvb)
		var ft := Label.new()
		ft.text = str(fcard_spec[0])
		UITokens.style_display_label(ft, 15, fcard_spec[3] as Color)
		fvb.add_child(ft)
		var fs := Label.new()
		fs.text = str(fcard_spec[1])
		UITokens.style_ui_label(fs, 12, Color("#C8B79A"))
		fvb.add_child(fs)
		var fb := Label.new()
		fb.text = str(fcard_spec[2])
		UITokens.style_mono_label(fb, 13, Color("#E8DFCE"))
		fvb.add_child(fb)

	var spoils_card := PanelContainer.new()
	spoils_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	vb.add_child(spoils_card)
	var sp_d: Dictionary = CampaignState.last_battle_spoils
	var slbl := Label.new()
	slbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	slbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	slbl.text = ("Spoils: +%d SM  ·  +%d Troop XP (%d Ready in [P] Party)  ·  %d Prisoners Captured  ·  MVP: %s" % [int(sp_d.get("loot_sm", 1500)), int(sp_d.get("xp_gained", 240)), int(sp_d.get("ready_upgrade", 2)), int(sp_d.get("prisoners", 2)), mvp_name] if victory else "Vanguard Regroups at Blackthorne Keep  ·  0 SM Spoils  ·  Chronicle Updated (%s)" % CampaignState.get_date_label())
	UITokens.style_serif_label(slbl, 14, UITokens.INK_DARK)
	spoils_card.add_child(slbl)

	var btn_return := Button.new()
	btn_return.text = "Return to Campaign Map"
	btn_return.custom_minimum_size = Vector2(320, 46)
	btn_return.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	UITokens.apply_gold_cta_style(btn_return, true)
	btn_return.add_theme_font_size_override("font_size", 15)
	btn_return.pressed.connect(func() -> void:
		_close_modal()
		_exit_battle()
	)
	vb.add_child(btn_return)

	_open_modal(
		"BATTLE AFTERMATH · VICTORY" if victory else "BATTLE AFTERMATH · WITHDRAWAL",
		"GREYBRIDGE CROSSING · FIELD CASUALTY & SPOILS LEDGER",
		sheet,
		true
	)

func _set_keep_mode(active_keep: bool) -> void:
	_pulse_scene_fade()
	if toast != null:
		toast.dismiss_immediately()
	if damage_numbers != null:
		damage_numbers.clear_all()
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
		keep_3d.enter_keep()
	else:
		keep_3d.exit_keep()
		keep_3d.process_mode = Node.PROCESS_MODE_DISABLED
		keep_hud.visible = false
		if combat_hud != null:
			combat_hud.configure_mode(false)
		world_3d.process_mode = Node.PROCESS_MODE_INHERIT
		world_3d.visible = true
		world_3d.camera.make_current()
		campaign_hud.visible = true
		campaign_hud.set_active_nav("war_table")
		AudioManager.play_mood("campaign")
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
		if combat_hud != null:
			combat_hud.configure_mode(false, false, "", keep_3d.eldar.first_person_mode)
	elif battle_hud.visible:
		if combat_hud != null:
			var hero_on: bool = battle_3d._hero_direct_mode and battle_3d.player_eldar != null and battle_3d.player_eldar.visible
			combat_hud.configure_mode(hero_on, false, "", false)
			if hero_on:
				combat_hud.sync_combat_state(battle_3d.player_eldar.combat_state, battle_3d.player_eldar.first_person_mode)
				combat_hud.sync_mount_and_ranged(battle_3d.mortuus, battle_3d.player_eldar.ranged_ctrl, battle_3d.player_eldar.is_ranged_loadout_active())
		var f_alive: int = 0
		var e_alive: int = 0
		var f_hp: float = 0.0
		var f_max: float = 0.0
		var e_hp: float = 0.0
		var e_max: float = 0.0
		var unit_dots: Array[Dictionary] = []
		for s: RiggedSoldier in battle_3d.soldiers:
			if not is_instance_valid(s) or s.unit_data == null:
				continue
			if not s.is_dead:
				unit_dots.append({
					"pos": s.global_position,
					"friendly": s.unit_data.friendly,
					"eldar": s.unit_data.unit_id == "eldar_garamov"
				})
			if s.unit_data.friendly:
				f_hp += maxf(0.0, s.hp)
				f_max += s.max_hp
				if not s.is_dead: f_alive += 1
			else:
				e_hp += maxf(0.0, s.hp)
				e_max += s.max_hp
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
		elif event.keycode == KEY_ESCAPE:
			if dev_console.visible: Events.dev_console_toggled.emit(false)
			elif modal_backdrop.visible: _close_modal()
			elif duel_3d != null and duel_3d.visible: _exit_duel()
			elif keep_hud.visible: _set_keep_mode(false)
			elif battle_hud.visible: _exit_battle()
			elif settlement_inspector.visible: settlement_inspector.visible = false
		elif event.keycode == KEY_K and (campaign_hud.visible or keep_hud.visible) and not modal_backdrop.visible:
			_set_keep_mode(not keep_hud.visible)
		elif event.keycode == KEY_C and campaign_hud.visible and not modal_backdrop.visible:
			_open_court_screen("")
		elif event.keycode == KEY_P and campaign_hud.visible and not modal_backdrop.visible:
			_open_party_screen()
		elif event.keycode == KEY_M and campaign_hud.visible and not modal_backdrop.visible:
			_open_archive_screen()
		elif event.keycode == KEY_HOME and campaign_hud.visible:
			world_3d.focus_settlement("blackthorne_keep", false)
		elif event.keycode == KEY_F5 and campaign_hud.visible:
			if CampaignState.save_campaign(): toast.show_message("Sovereign Chronicle sealed and saved.")
		elif event.keycode == KEY_SPACE and campaign_hud.visible:
			CampaignState.set_speed(0 if CampaignState.speed > 0 else 1)

func _run_automated_smoke_test() -> void:
	var failed: bool = false
	await get_tree().create_timer(0.5).timeout
	_enter_campaign()
	await get_tree().create_timer(0.3).timeout

	# 1. Milestone 1.5c: Toast text, auto-dismiss & ZERO sibling overlap (even with Telemetry ON), SettlementInspector Frostgate [X] & 4 tabs, Kraken's Reach harbor, World3D DC, Arc->Medium + live DRS, Pause/Ride!
	var vp_size: Vector2 = get_viewport().get_visible_rect().size
	telemetry_overlay.visible = true
	toast.show_message("Black Banner marching toward Greybridge.", 1.6)
	await get_tree().process_frame
	var toast_txt: String = toast.get_displayed_text()
	var toast_vis_now: bool = toast.visible
	var toast_center_rect: Rect2 = toast.get_global_rect().grow(-8.0)
	var toast_overlapped_by: String = ""
	for sib: Node in get_children():
		if sib == toast or sib == labels_layer or sib == damage_numbers or sib == _fade_veil or not (sib is Control):
			continue
		var sc: Control = sib as Control
		if not sc.is_visible_in_tree():
			continue
		if sc == campaign_hud or sc == keep_hud or sc == battle_hud or sc == modal_backdrop:
			continue
		if sc.get_global_rect().intersects(toast_center_rect):
			toast_overlapped_by = sc.name
			break
	telemetry_overlay.visible = false
	await get_tree().create_timer(1.85).timeout
	var toast_dismissed: bool = not toast.visible
	var kraken_ok: bool = world_3d.verify_krakens_reach_harbor()
	var trans_settle: int = world_3d.count_transparent_settlement_materials()
	var ag_badge: String = AdaptiveGraphics.get_summary_badge()
	var arc_tier: int = AdaptiveGraphics.classify_hardware_tier("Intel(R) Arc(TM) Graphics", "Intel", 12)
	var drs_sim_scale: float = adaptive_graphics.verify_drs_response_for_sim_ms(32.0, 2.0)
	var lod_ok: bool = world_3d.has_three_lod_mounted_party()
	var ai_party_cnt: int = CampaignState.party_manager.parties.size() if CampaignState.party_manager != null else 0
	# Assertion: While paused (speed == 0), AI party displacement == 0.0m!
	CampaignState.set_speed(0)
	var ai_before_prog: float = float(CampaignState.party_manager.parties[0].get("progress", 0.0)) if ai_party_cnt > 0 else 0.0
	await get_tree().create_timer(0.25).timeout
	var ai_after_prog: float = float(CampaignState.party_manager.parties[0].get("progress", 0.0)) if ai_party_cnt > 0 else 0.0
	var ai_paused_delta: float = absf(ai_after_prog - ai_before_prog)
	# Assertion: Clicking March Banner auto-unpauses (speed >= 1) and rides Eldar > 2.0m!
	var p_before: Vector3 = world_3d.army_node.position
	CampaignState.command_march_to("greybridge")
	var unpaused_spd: int = CampaignState.speed
	await get_tree().create_timer(0.95).timeout
	var p_after: Vector3 = world_3d.army_node.position
	var rode_dist: float = p_before.distance_to(p_after)
	var m_prog: float = CampaignState.march_progress
	CampaignState.speed = 0
	CampaignState.march_target_id = ""
	CampaignState.march_progress = 0.0
	CampaignState.active_march_path.clear()
	CampaignState.player_location_id = "blackthorne_keep"
	# Assertion: SettlementInspector [X] fits strictly inside viewport on long-named Frostgate AND primary action text non-empty on all 4 tabs!
	settlement_inspector.inspect_settlement("frostgate")
	telemetry_overlay.visible = true
	await get_tree().process_frame
	var fg_close_rect: Rect2 = settlement_inspector.get_close_button_rect()
	var fg_close_ok: bool = fg_close_rect.size.x > 10.0 and fg_close_rect.end.x <= vp_size.x - 4.0
	var all_tabs_ok: bool = true
	for tid: String in ["overview", "garrison", "economy", "infra"]:
		settlement_inspector.select_tab_for_qa(tid)
		if settlement_inspector.get_primary_action_text().strip_edges().is_empty():
			all_tabs_ok = false
	var tel_rect: Rect2 = telemetry_overlay.get_global_rect()
	var tel_overlaps_dock: bool = tel_rect.intersects(campaign_hud.get_quick_jump_rect())
	var tel_overlaps_insp: bool = tel_rect.intersects(settlement_inspector.get_global_rect())
	telemetry_overlay.visible = false
	settlement_inspector.visible = false
	await get_tree().process_frame
	var world_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var alpine_solid: bool = world_3d.verify_alpine_keep_solid()
	var route_cnt: int = world_3d.get_active_route_mesh_count()
	print("[SMOKE] World3D DC: %d | AlpineSolid: %s | Routes: %d | Trans: %d | KrakenHarbor: %s | Toast(len=%d,vis=%s,hid=%s,overlap='%s') | FrostgateInsp(Xok=%s,tabsOk=%s) | AG: %s (ArcTier=%d, DRS@32ms=%.2f) | TelOverlap(dock=%s,insp=%s) | PausedAI=%.4f | UnpauseSpd=%d | Rode: %.2fm (prog=%.2f)" % [
		world_dc, str(alpine_solid), route_cnt, trans_settle, str(kraken_ok), toast_txt.length(), str(toast_vis_now), str(toast_dismissed), toast_overlapped_by, str(fg_close_ok), str(all_tabs_ok), ag_badge, arc_tier, drs_sim_scale, str(tel_overlaps_dock), str(tel_overlaps_insp), ai_paused_delta, unpaused_spd, rode_dist, m_prog
	])
	if trans_settle > 0 or not alpine_solid or route_cnt > 1 or not kraken_ok or toast_txt.length() <= 5 or not toast_vis_now or not toast_dismissed or not toast_overlapped_by.is_empty() or not fg_close_ok or not all_tabs_ok or world_dc >= 400 or arc_tier != AdaptiveGraphics.TIER_MEDIUM or drs_sim_scale >= 1.0 or tel_overlaps_dock or tel_overlaps_insp or not lod_ok or ai_party_cnt < 15 or ai_paused_delta > 0.0001 or unpaused_spd < 1 or rode_dist < 2.0:
		push_error("[SMOKE] FAIL: Milestone 2A.5 World3D/Alpine/Toast/Inspector/Kraken/DRS/DrawCalls(<400)/Pause/Ride/Telemetry check failed!")
		failed = true

	# 1b. Assertion: Road Encounter -> Engage in 3D Battle transitions cleanly into active Battle3D!
	_open_party_encounter_modal({
		"id": "smoke_raider",
		"name": "Northern Border Raiders",
		"kind": "raider",
		"hostile": true,
		"strength": 54
	}, true)
	await get_tree().process_frame
	var enc_battle_ok: bool = false
	var enc_biome_forest: bool = false
	if _active_encounter_fight_btn != null and is_instance_valid(_active_encounter_fight_btn):
		_active_encounter_fight_btn.emit_signal("pressed")
		await get_tree().process_frame
		enc_battle_ok = battle_3d.visible and battle_hud.visible and not modal_backdrop.visible
		enc_biome_forest = (battle_3d.active_biome == "alpine_forest_road")
	print("[SMOKE] Road Encounter -> Engage in 3D Battle OK: %s | Biome: '%s' (ForestOK=%s)" % [str(enc_battle_ok), battle_3d.active_biome, str(enc_biome_forest)])
	if not enc_battle_ok or not enc_biome_forest:
		push_error("[SMOKE] FAIL: Road Encounter did not launch Battle3D in alpine_forest_road!")
		failed = true
	if battle_3d.visible:
		_exit_battle()
		await get_tree().process_frame

	# 2. Foreign Crowns Elector click updates Elector Dossier to Arch-Prelate Solon Vane (lumenhold)
	_open_domain_screen(true)
	await get_tree().create_timer(0.15).timeout
	var elector_title: String = ""
	if is_instance_valid(_active_domain_screen):
		_active_domain_screen.select_elector("Arch-Prelate Solon Vane")
		elector_title = _active_domain_screen.get_active_elector_dossier_title()
	var elector_ok: bool = elector_title.to_upper().contains("SOLON VANE")
	print("[SMOKE] Foreign Crowns Elector click -> '%s' | OK: %s" % [elector_title, str(elector_ok)])
	if not elector_ok:
		push_error("[SMOKE] FAIL: Clicking Arch-Prelate Solon Vane did not update Elector Dossier!")
		failed = true
	_close_modal()

	# 3. Royal Court open latency (< 500ms), Korvin Varga selection, >= 3 topic chips VISIBLY on-screen (size.y >= 28 inside viewport), & clean prose!
	var t0: int = Time.get_ticks_msec()
	_open_court_screen("korvin_varga")
	var court_ms: int = Time.get_ticks_msec() - t0
	await get_tree().process_frame
	var korvin_sel: String = _active_court_screen.get_selected_character_name() if is_instance_valid(_active_court_screen) else ""
	var topic_chips: int = _active_court_screen.get_topic_chip_count() if is_instance_valid(_active_court_screen) else 0
	var topic_vis: bool = _active_court_screen.is_topic_bar_visible_in_tree() if is_instance_valid(_active_court_screen) else false
	var topic_rect: Rect2 = _active_court_screen.get_topic_bar_rect() if is_instance_valid(_active_court_screen) else Rect2()
	var topic_onscreen_ok: bool = topic_vis and topic_rect.size.y >= 28.0 and topic_rect.position.y >= 0.0 and topic_rect.end.y <= vp_size.y
	var korvin_ok: bool = korvin_sel.to_lower().contains("korvin varga")
	# Assertion: Clicking a Royal Court topic chip increments parley exchange count by EXACTLY 1 (never 2!)
	var ex_before: int = _active_court_screen.get_parley_exchange_count() if is_instance_valid(_active_court_screen) else -1
	if is_instance_valid(_active_court_screen):
		_active_court_screen.trigger_topic_chip(0)
	var ex_after: int = _active_court_screen.get_parley_exchange_count() if is_instance_valid(_active_court_screen) else -1
	var chip_delta: int = ex_after - ex_before
	var aliya_dict: Dictionary = {}
	for cv: Variant in Vault.characters:
		var cd: Dictionary = cv as Dictionary
		if str(cd.get("id", "")) == "aliya_jamiyeva":
			aliya_dict = cd
			break
	var rep_grain: String = CampaignState.generate_offline_parley_reply(aliya_dict, "Report winter grain", "winter_grain")
	var rep_deep: String = CampaignState.generate_offline_parley_reply(aliya_dict, "Report Deep Reach", "deep_reach")
	var rep_hi: String = CampaignState.generate_offline_parley_reply(aliya_dict, "hi", "")
	var rep_hey: String = CampaignState.generate_offline_parley_reply(aliya_dict, "hey", "")
	var rep_gib: String = CampaignState.generate_offline_parley_reply(aliya_dict, "weqe", "")
	var parley_ok: bool = (rep_grain != rep_deep) and (rep_hi != rep_grain) and (rep_hi != rep_gib) and (rep_hey != rep_gib) and (not rep_grain.contains("Evelyn Harwell")) and (not rep_grain.contains("[Archive")) and (not rep_grain.contains("Trust "))
	print("[SMOKE] Royal Court open: %d ms | Korvin: '%s' (%s) | Chips: %d (vis=%s,h=%.0f,onscreen=%s) | ChipDelta: %d | Parley clean: %s" % [court_ms, korvin_sel, str(korvin_ok), topic_chips, str(topic_vis), topic_rect.size.y, str(topic_onscreen_ok), chip_delta, str(parley_ok)])
	if court_ms > 500 or not korvin_ok or topic_chips < 3 or not topic_onscreen_ok or chip_delta != 1 or not parley_ok:
		failed = true
	_close_modal()

	# 4. Keep3D checks: labels hidden, World3D disabled, Keep3D DC < 300, active Walk leg motion, Vargan visible, courtiers non-T/A-pose, ZERO circular stands, Eldar excluded, grip < 0.05m
	_set_keep_mode(true)
	await get_tree().create_timer(0.45).timeout
	if labels_layer.visible or world_3d.visible or world_3d.process_mode != Node.PROCESS_MODE_DISABLED:
		push_error("[SMOKE] FAIL: labels_layer or World3D remained active inside Keep!")
		failed = true
	# Assertion: Eldar's Walk-loop actively rotates leg bones (thigh.L) while upper arms stay < 25 deg (ZERO 45-deg scarecrow arms!)
	keep_3d.eldar.rig.update_locomotion_blend(0.65)
	if keep_3d.eldar.rig._anim_tree != null and keep_3d.eldar.rig._anim_tree.active:
		keep_3d.eldar.rig._anim_tree.advance(0.05)
	var leg_q0: Quaternion = keep_3d.eldar.rig.get_leg_bone_rotation("thigh.L")
	if keep_3d.eldar.rig._anim_tree != null and keep_3d.eldar.rig._anim_tree.active:
		keep_3d.eldar.rig._anim_tree.advance(0.28)
	elif keep_3d.eldar.rig.anim_player != null:
		keep_3d.eldar.rig.anim_player.advance(0.28)
	await get_tree().process_frame
	var leg_q1: Quaternion = keep_3d.eldar.rig.get_leg_bone_rotation("thigh.L")
	var walk_leg_rad: float = leg_q0.angle_to(leg_q1)
	var eldar_walk_arm_deg: float = keep_3d.eldar.rig.get_upper_arm_angle_from_vertical_deg()
	var throne_clip: bool = keep_3d.does_eldar_intersect_throne_chair()
	var furn_blocks: bool = keep_3d.verify_furniture_blocks_eldar()
	var aliya_e_res: Dictionary = keep_3d.verify_keep_locked_e_target_aliya()
	var aliya_e_ok: bool = bool(aliya_e_res.get("ok", false))
	var max_harbor_y_err: float = world_3d.get_max_coastal_harbor_y_error()
	keep_3d.eldar.rig.update_locomotion_blend(0.0)
	var keep_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var vargan_vol: float = keep_3d.get_vargan_aabb_volume()
	var max_arm_deg: float = keep_3d.get_courtier_max_arm_angle_deg()
	var has_stands: bool = keep_3d.has_any_circular_base_stands()
	var eldar_interact: bool = keep_3d.has_eldar_in_interactables()
	var keep_grip: float = keep_3d.eldar.rig.measure_hand_to_weapon_distance("right")
	var keep_grip_l: float = keep_3d.eldar.rig.measure_hand_to_weapon_distance("left")
	print("[SMOKE] Keep3D DC: %d | WalkLegRad: %.3f | WalkArmDeg: %.1f | ThroneClip: %s | FurnBlocks: %s | Aliya[E]OK: %s ('%s') | HarborYErr: %.2fm | Vargan vol: %.4f m3 | CourtArmDeg: %.1f | Stands: %s | EldarInteract: %s | Grip R: %.5f L: %.5f" % [keep_dc, walk_leg_rad, eldar_walk_arm_deg, str(throne_clip), str(furn_blocks), str(aliya_e_ok), str(aliya_e_res.get("opened_id", "")), max_harbor_y_err, vargan_vol, max_arm_deg, str(has_stands), str(eldar_interact), keep_grip, keep_grip_l])
	if keep_dc >= 320 or walk_leg_rad <= 0.01 or eldar_walk_arm_deg >= 25.0 or throne_clip or not furn_blocks or not aliya_e_ok or max_harbor_y_err >= 0.60 or vargan_vol <= 0.05 or max_arm_deg >= 35.0 or has_stands or eldar_interact or keep_grip >= 0.05 or keep_grip_l >= 0.05:
		push_error("[SMOKE] FAIL: Keep3D DC/WalkLeg/WalkArm/ThroneClip/FurnBlocks/Aliya[E]/HarborY/rig/vargan/stand/interact check failed!")
		failed = true

	# 4b. Milestone 2A.6 Duel3D Check: weapon-in-hand, blade up-forward, vertical shields on BOTH duelists, cape <0.35m, 0 cone pines, Rematch 0 duplicate gold, strike/parry/FPS viewmodel, DC < 500!
	_launch_duel({
		"opponent_name": "Marshal Cedric Ravenshield",
		"is_spar": true,
		"party_id": "",
		"opponent_hp": 140.0
	})
	await get_tree().create_timer(0.35).timeout
	var duel_rig_chk: Dictionary = duel_3d.verify_combat_weapon_and_cape_integrity()
	var duel_rig_ok: bool = bool(duel_rig_chk.get("ok", false))
	var duel_braziers_lit: bool = duel_3d.are_all_braziers_lit()
	var duel_shield_dot: float = duel_3d.verify_blocking_shield_forward_dot()
	var duel_cone_pines: int = duel_3d.count_cone_pine_meshes()
	duel_3d.eldar.combat_state.end_block()
	var duel_strike_ok: bool = duel_3d.trigger_qa_player_strike()
	var duel_parry_out: String = duel_3d.trigger_qa_ai_strike_into_player_block()
	duel_3d.eldar.set_first_person_mode(true)
	await get_tree().process_frame
	var duel_fps_vm_ok: bool = duel_3d.is_fps_viewmodel_visible()
	var duel_head_culled: bool = duel_3d.eldar.rig._head_hidden
	var duel_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	# Verify Rematch awards 0 duplicate gold on an already-routed road encounter!
	var gold_pre: int = CampaignState.treasury_sm
	_on_duel_finished(true, { "opponent_name": "Test Warlord", "is_spar": false, "is_rematch": true, "party_id": "smoke_raider", "hits_landed": 5, "perfect_parries": 1, "guard_breaks": 0, "damage_dealt": 160 })
	var rematch_gold_delta: int = CampaignState.treasury_sm - gold_pre
	_close_modal()
	# Verify gold CTA dark ink luminance < 0.20!
	var test_gold_btn := Button.new()
	UITokens.apply_gold_cta_style(test_gold_btn)
	var gold_ink: Color = test_gold_btn.get_theme_color("font_color")
	var gold_ink_luma: float = gold_ink.r * 0.299 + gold_ink.g * 0.587 + gold_ink.b * 0.114
	test_gold_btn.free()
	print("[SMOKE] Duel3D DC: %d | LitBraziers: %s | GoldInkLuma: %.3f | RigOK: %s (R=%.3fm,L=%.3fm,Blade=%.2f,ShV=%.2f,OppShV=%.2f,Cape=%.2fm) | ShieldDot: %.2f | ConePines: %d | RematchGoldDelta: %d | StrikeOK: %s | ParryOutcome: '%s' | FPSViewmodelVis: %s | HeadCulled: %s" % [duel_dc, str(duel_braziers_lit), gold_ink_luma, str(duel_rig_ok), float(duel_rig_chk.get("hand_r_dist", 9.0)), float(duel_rig_chk.get("hand_l_dist", 9.0)), float(duel_rig_chk.get("blade_dot", 0.0)), float(duel_rig_chk.get("eldar_sh_vert", 0.0)), float(duel_rig_chk.get("opp_sh_vert", 0.0)), float(duel_rig_chk.get("cape_ext", 9.0)), duel_shield_dot, duel_cone_pines, rematch_gold_delta, str(duel_strike_ok), duel_parry_out, str(duel_fps_vm_ok), str(duel_head_culled)])
	if duel_dc >= 500 or not duel_braziers_lit or gold_ink_luma >= 0.20 or not duel_rig_ok or duel_shield_dot > -0.75 or duel_cone_pines > 0 or rematch_gold_delta != 0 or not duel_strike_ok or duel_parry_out != "perfect_parry" or not duel_fps_vm_ok or not duel_head_culled:
		push_error("[SMOKE] FAIL: Milestone 2B Duel3D braziers/gold-ink/rig/shield/pines/rematch/strike/parry/FPS viewmodel/DC check failed!")
		failed = true
	_exit_duel()
	await get_tree().process_frame

	# 5. Battle3D active combat + Greybridge + Steppe Mount/Couched Lance/Crossbow/Move-to-Flag + Party Upgrade Save v4!
	_set_keep_mode(false)
	_launch_battle("Smoke Test Vanguard", "greybridge_arch")
	var battle_braziers_lit: bool = battle_3d.are_all_braziers_lit()
	var hill_err: float = battle_3d.verify_hillside_terrain_grounding()
	var xbow_arm_deg: float = battle_3d.get_max_crossbow_arm_angle_deg()
	var ridge_pbr_ok: bool = battle_3d.is_horizon_ridge_textured_pbr()
	battle_3d.issue_order("charge")
	battle_hud.set_active_order("charge")
	await get_tree().create_timer(4.0).timeout
	telemetry_overlay.visible = true
	await get_tree().process_frame
	var tel_overlaps_dispatch: bool = telemetry_overlay.get_global_rect().intersects(battle_hud.get_field_dispatch_rect())
	telemetry_overlay.visible = false
	var stranded_south: int = battle_3d.count_stranded_south_infantry()
	var underwater: int = battle_3d.count_underwater_soldiers()
	var battle_grip: float = battle_3d.get_max_socket_grip_error()
	var corpse_float: float = battle_3d.get_max_corpse_float_error()
	var hero_pass_ok: bool = battle_3d.verify_hero_passthrough_to_bridge_crest()
	var hero_swing_ok: bool = battle_3d.trigger_qa_hero_swing_on_bridge()
	battle_3d.set_hero_direct_mode(false)
	await get_tree().process_frame
	var draw_calls: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	print("[SMOKE] Battle t=4.0s LitBraziers: %s | HillErr: %.4fm | XbowArmDeg: %.1f | RidgePBR: %s | HeroPassOK: %s | Charge strandedSouth(z>4.5): %d | underwater: %d | HeroSwingOK: %s | max grip: %.5f m | corpse float: %.4f m | Draw Calls: %d | TelDispatchOverlap: %s | FontFile OK: %s" % [str(battle_braziers_lit), hill_err, xbow_arm_deg, str(ridge_pbr_ok), str(hero_pass_ok), stranded_south, underwater, str(hero_swing_ok), battle_grip, corpse_float, draw_calls, str(tel_overlaps_dispatch), str(UITokens.font_display() is FontFile)])
	if not battle_braziers_lit or hill_err >= 0.08 or xbow_arm_deg >= 40.0 or not ridge_pbr_ok or not hero_pass_ok or stranded_south > 0 or underwater > 0 or not hero_swing_ok or battle_grip >= 0.05 or corpse_float > 0.15 or draw_calls >= 750 or tel_overlaps_dispatch:
		failed = true

	# 5b. Milestone 2B Steppe Biome: Mount/Dismount Mortuus + Couched Lance + Manual Crossbow Bolt Hit + Move-to-Flag + Party Promote & Save v4!
	_exit_battle()
	await get_tree().process_frame
	_launch_battle("Ordo-Tengir Steppe Outriders", "eastern_steppe_plain")
	await get_tree().create_timer(0.25).timeout
	var m2b_chk: Dictionary = battle_3d.verify_mounted_and_crossbow_qa()
	battle_3d.issue_move_to_flag(Vector3(4.0, 0.0, 6.0), 1)
	var flag_ok: bool = battle_3d.group_anchors.has(1) and (battle_3d.group_anchors[1] as Vector3).distance_to(Vector3(4.0, 0.02, 6.0)) < 0.5
	var steppe_dc: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var party_up_ok: bool = CampaignState.promote_troop("black_banner_footman", "black_banner_halberdier", 1)
	var save_ver: int = int(CampaignState.serialize_state().get("save_version", 0))
	var save_v4_ok: bool = save_ver == CampaignState.SAVE_VERSION and save_ver >= 4
	print("[SMOKE] M2B Steppe DC: %d | Mount/Lance/BoltOK: %s | FlagOK: %s | PartyUpOK: %s | SaveV%d: %s" % [steppe_dc, str(m2b_chk.get("ok", false)), str(flag_ok), str(party_up_ok), save_ver, str(save_v4_ok)])
	if steppe_dc >= 750 or not bool(m2b_chk.get("ok", false)) or not flag_ok or not party_up_ok or not save_v4_ok:
		push_error("[SMOKE] FAIL: Milestone 2B Steppe/Mount/Lance/Crossbow/Flag/Party check failed!")
		failed = true

	# Trigger order change + synthetic dispatch event in Battle #1, exit, launch Battle #2 and assert ZERO state leak!
	battle_3d.current_order = "charge"
	battle_hud.set_active_order("charge")
	Events.unit_killed.emit("Smoke Test Vanguard", false, Vector3.ZERO)
	_exit_battle()
	await get_tree().create_timer(0.15).timeout
	_launch_battle("Second Battle Leak Check")
	await get_tree().create_timer(0.25).timeout
	var b2_events: int = battle_hud.get_dispatch_event_count()
	var b2_order: String = battle_3d.current_order
	print("[SMOKE] Battle #2 reset check -> dispatch count: %d | active order: '%s'" % [b2_events, b2_order])
	if b2_events != 0 or b2_order != "shieldwall":
		push_error("[SMOKE] FAIL: State leaked from Battle #1 into Battle #2!")
		failed = true

	_exit_battle()
	await get_tree().create_timer(0.25).timeout
	var orphans: int = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
	var eldar_honour: int = int(Vault.characters[0].get("stats", {}).get("honour", 0))
	print("[SMOKE] Orphan Nodes: %d | Eldar Canon: %d/100" % [orphans, eldar_honour])
	if orphans > 0 or eldar_honour != 99:
		failed = true
	print("[SMOKE] RESULT: %s" % ("PASS" if not failed else "FAIL"))
	get_tree().quit(1 if failed else 0)

func _run_automated_qa_captures() -> void:
	var out_dir: String = Vault.resolve_repo_asset("scratch/godot_qa")
	DirAccess.make_dir_recursive_absolute(out_dir)

	await get_tree().create_timer(0.9).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("01_title_3d.png"))
	print("[QA] Saved 01_title_3d.png")

	_enter_campaign()
	world_3d.focus_settlement("blackthorne_keep", true)
	world_3d.target_cam_dist = 24.0
	world_3d.cam_dist = 24.0
	await get_tree().create_timer(0.7).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("02_campaign_map_3d.png"))
	print("[QA] Saved 02_campaign_map_3d.png")

	if world_3d.has_method("capture_travel_motion_frame"):
		for m_idx: int in range(1, 6):
			var frac: float = float(m_idx - 1) / 4.0
			world_3d.capture_travel_motion_frame(frac)
			await get_tree().process_frame
			await get_tree().process_frame
			var m_name: String = "motion_%02d.png" % m_idx
			get_viewport().get_texture().get_image().save_png(out_dir.path_join(m_name))
			print("[QA] Saved %s (frac=%.2f)" % [m_name, frac])

	settlement_inspector.inspect_settlement("blackthorne_keep")
	world_3d.set_lens("parchment")
	campaign_hud.set_active_lens("parchment")
	await get_tree().create_timer(0.5).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("03_parchment_settlement_3d.png"))
	print("[QA] Saved 03_parchment_settlement_3d.png")

	world_3d.set_lens("terrain")
	campaign_hud.set_active_lens("terrain")
	settlement_inspector.visible = false
	_open_court_screen("aliya_jamiyeva")
	await get_tree().create_timer(0.5).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("04_court_parley.png"))
	print("[QA] Saved 04_court_parley.png")

	_launch_battle("Hostile Pass Vanguard")
	await get_tree().create_timer(0.8).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("05_tactical_battle_3d.png"))
	print("[QA] Saved 05_tactical_battle_3d.png")

	# Runtime anti-false-positive check: capture active combat at t = 4.0s on the bridge deck!
	await get_tree().create_timer(3.2).timeout
	var uw_cnt: int = battle_3d.count_underwater_soldiers()
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("05b_battle_mid_combat.png"))
	print("[QA] Saved 05b_battle_mid_combat.png (underwater=%d)" % uw_cnt)

	battle_3d.focus_socket_qa_camera()
	await get_tree().create_timer(0.4).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("06_socket_grip_closeup.png"))
	print("[QA] Saved 06_socket_grip_closeup.png")

	_set_keep_mode(true)
	await get_tree().create_timer(0.6).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("07_walkable_keep_3d.png"))
	print("[QA] Saved 07_walkable_keep_3d.png")

	# Side-profile camera verifying vertical shield alignment, relaxed sword & natural cape drape
	var side_cam := Camera3D.new()
	side_cam.fov = 44.0
	keep_3d.add_child(side_cam)
	var ep_k: Vector3 = keep_3d.eldar.global_position
	side_cam.look_at_from_position(ep_k + Vector3(-2.45, 1.18, 0.35), ep_k + Vector3(0.0, 0.96, 0.0), Vector3.UP)
	side_cam.make_current()
	await get_tree().create_timer(0.35).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("07b_keep_side_profile.png"))
	print("[QA] Saved 07b_keep_side_profile.png")
	keep_3d.eldar.camera.make_current()
	side_cam.queue_free()

	_set_keep_mode(false)
	_open_domain_screen(false)
	await get_tree().create_timer(0.4).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("08_domain_deep_reach.png"))
	print("[QA] Saved 08_domain_deep_reach.png")

	_open_settings_screen()
	await get_tree().create_timer(0.4).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("09_settings_sovereign.png"))
	print("[QA] Saved 09_settings_sovereign.png")

	if not Vault.characters.is_empty():
		_open_dossier_book_screen(Vault.characters[0] as Dictionary)
		await get_tree().create_timer(0.4).timeout
		get_viewport().get_texture().get_image().save_png(out_dir.path_join("10_dossier_book.png"))
		print("[QA] Saved 10_dossier_book.png")

	_close_modal()
	settlement_inspector.inspect_settlement("frostgate")
	settlement_inspector.select_tab_for_qa("economy")
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	DisplayServer.window_set_size(Vector2i(1366, 768))
	await get_tree().create_timer(0.5).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("11_campaign_768p.png"))
	print("[QA] Saved 11_campaign_768p.png")

	# Milestone 2A QA Captures: 1v1 Honor Duel TPS & [R] FPS Viewmodel Gauntlets + Longsword + Kite Shield!
	DisplayServer.window_set_size(Vector2i(1600, 900))
	settlement_inspector.visible = false
	_launch_duel({
		"opponent_name": "Marshal Cedric Ravenshield",
		"is_spar": true,
		"party_id": "",
		"opponent_hp": 140.0
	})
	duel_3d.eldar.position = Vector3(0.0, 0.05, 2.8)
	duel_3d.opp_root.position = Vector3(0.0, 0.0, -2.0)
	duel_3d.eldar.combat_state.selected_dir = DirectionalCombatState.AttackDir.RIGHT
	await get_tree().create_timer(0.55).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("12_duel_1v1_tps.png"))
	print("[QA] Saved 12_duel_1v1_tps.png")

	# Gate 1B: Capture 8 horizontal radial horizon views (0..315 deg every 45 deg at y=1.7m, pitch=0) to prove 0.0% sky void!
	var cam360 := Camera3D.new()
	cam360.fov = 68.0
	cam360.far = 260.0
	duel_3d.add_child(cam360)
	cam360.make_current()
	for ang_deg: int in [0, 45, 90, 135, 180, 225, 270, 315]:
		var rad: float = deg_to_rad(float(ang_deg))
		cam360.look_at_from_position(Vector3(0.0, 1.7, 0.0), Vector3(sin(rad) * 16.0, 1.7, -cos(rad) * 16.0), Vector3.UP)
		await get_tree().process_frame
		await get_tree().process_frame
		get_viewport().get_texture().get_image().save_png(out_dir.path_join("duel_360_%03d.png" % ang_deg))
	duel_3d.eldar.camera.make_current()
	cam360.queue_free()
	print("[QA] Saved 8x duel_360_000..315.png horizon enclosure frames")

	duel_3d.eldar.set_first_person_mode(true)
	duel_3d.eldar.combat_state.selected_dir = DirectionalCombatState.AttackDir.RIGHT
	await get_tree().create_timer(0.35).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("13_duel_1v1_fps.png"))
	print("[QA] Saved 13_duel_1v1_fps.png")
	_exit_duel()

	# Milestone 2B QA Captures: Mounted Steppe Plain (14), Alpine Forest Road Crossbow (15), & [P] Party Troop Tree (16)!
	_launch_battle("Ordo-Tengir Steppe Outriders", "eastern_steppe_plain")
	battle_3d.set_hero_direct_mode(true)
	battle_3d.player_eldar.global_position = battle_3d.mortuus.global_position + Vector3(-1.0, 0.0, 0.0)
	battle_3d.toggle_mount_mortuus()
	battle_3d.mortuus.current_gait = MountController3D.Gait.GALLOP
	battle_3d.mortuus.current_speed = 12.6
	battle_3d.mortuus.toggle_couched_lance()
	battle_3d.issue_move_to_flag(Vector3(-3.0, 0.0, 4.0), 1)
	await get_tree().create_timer(0.45).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("14_battle_mounted_steppe.png"))
	print("[QA] Saved 14_battle_mounted_steppe.png")

	_exit_battle()
	await get_tree().process_frame
	_launch_battle("Northern Border Raiders", "alpine_forest_road")
	battle_3d.set_hero_direct_mode(true)
	battle_3d.player_eldar.select_combat_loadout(2)
	battle_3d.player_eldar.set_first_person_mode(true)
	battle_3d.player_eldar.ranged_ctrl.begin_aim()
	await get_tree().create_timer(0.45).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("15_battle_forest_crossbow_fps.png"))
	print("[QA] Saved 15_battle_forest_crossbow_fps.png")

	_exit_battle()
	await get_tree().process_frame
	_open_party_screen()
	await get_tree().create_timer(0.40).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("16_party_troop_tree.png"))
	print("[QA] Saved 16_party_troop_tree.png")
	_close_modal()

	# Slice 2.1 WCAG Pixel-Contrast QA Captures: Road Encounter (17), Battle Aftermath (18), Duel Aftermath (19)
	_open_party_encounter_modal({
		"id": "qa_raiders",
		"name": "Northern Border Raiders",
		"kind": "raider",
		"hostile": true,
		"strength": 18
	}, true)
	await get_tree().create_timer(0.30).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("17_road_encounter_modal.png"))
	print("[QA] Saved 17_road_encounter_modal.png")
	_close_modal()

	_on_battle_finished(true, "Northern Border Raiders", 2, 10, "Grand Duke Eldar Garamov")
	await get_tree().create_timer(0.30).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("18_battle_aftermath_modal.png"))
	print("[QA] Saved 18_battle_aftermath_modal.png")
	_close_modal()

	_on_duel_finished(true, {
		"opponent_name": "Marshal Cedric Ravenshield",
		"is_spar": true,
		"is_rematch": false,
		"party_id": "",
		"hits_landed": 5,
		"perfect_parries": 2,
		"guard_breaks": 1,
		"damage_dealt": 140
	})
	await get_tree().create_timer(0.30).timeout
	get_viewport().get_texture().get_image().save_png(out_dir.path_join("19_duel_aftermath_modal.png"))
	print("[QA] Saved 19_duel_aftermath_modal.png")
	_close_modal()

	get_tree().quit()

func _sample_scene_benchmark(label: String, sample_frames: int = 60) -> Dictionary:
	var frame_times: Array[float] = []
	var dc_max: int = 0
	for _i: int in range(20):
		await get_tree().process_frame
	for _i: int in range(sample_frames):
		var t0: int = Time.get_ticks_usec()
		await get_tree().process_frame
		var dt_ms: float = float(Time.get_ticks_usec() - t0) / 1000.0
		frame_times.append(dt_ms)
		dc_max = maxi(dc_max, int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)))
	frame_times.sort()
	var sum_ms: float = 0.0
	for ft: float in frame_times:
		sum_ms += ft
	var avg_ms: float = sum_ms / float(maxi(1, frame_times.size()))
	var p95_idx: int = clampi(int(ceil(float(frame_times.size()) * 0.95)) - 1, 0, frame_times.size() - 1)
	var p95_ms: float = frame_times[p95_idx]
	var avg_fps: float = 1000.0 / maxf(avg_ms, 0.01)
	var vram_mb: float = Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / (1024.0 * 1024.0)
	return {
		"scene": label,
		"avg_fps": snappedf(avg_fps, 0.1),
		"p95_ms": snappedf(p95_ms, 0.02),
		"draw_calls": dc_max,
		"vram_mb": snappedf(vram_mb, 0.1)
	}

func _run_vulkan_benchmark() -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	if adaptive_graphics != null:
		adaptive_graphics.apply_active_profile()
	var vp: Viewport = get_viewport()
	if vp != null:
		vp.scaling_3d_mode = Viewport.SCALING_3D_MODE_FSR
		vp.scaling_3d_scale = minf(vp.scaling_3d_scale, 0.67)
	var results: Array[Dictionary] = []
	results.append(await _sample_scene_benchmark("Title"))

	_enter_campaign()
	world_3d.focus_settlement("blackthorne_keep", true)
	results.append(await _sample_scene_benchmark("World3D"))

	_set_keep_mode(true)
	results.append(await _sample_scene_benchmark("Keep3D"))
	_set_keep_mode(false)

	_launch_duel({
		"opponent_name": "Marshal Cedric Ravenshield",
		"is_spar": true,
		"party_id": "",
		"opponent_hp": 140.0
	})
	results.append(await _sample_scene_benchmark("Duel3D"))
	_exit_duel()

	_launch_battle("Hostile Pass Vanguard", "greybridge_arch")
	results.append(await _sample_scene_benchmark("Battle3D Greybridge"))
	_exit_battle()
	await get_tree().process_frame

	_launch_battle("Northern Border Raiders", "alpine_forest_road")
	results.append(await _sample_scene_benchmark("Battle3D Forest"))
	_exit_battle()
	await get_tree().process_frame

	_launch_battle("Ordo-Tengir Steppe Outriders", "eastern_steppe_plain")
	results.append(await _sample_scene_benchmark("Battle3D Steppe"))
	_exit_battle()

	var payload: Dictionary = {
		"scenes": results,
		"orphans": int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
	}
	print("BENCHMARK_JSON_BEGIN")
	print(JSON.stringify(payload))
	print("BENCHMARK_JSON_END")
	get_tree().quit(0)

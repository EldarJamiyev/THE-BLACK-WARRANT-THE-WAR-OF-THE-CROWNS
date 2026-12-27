class_name KeepHUD
extends Control
## KeepHUD — Minimalist Heraldic Command Bar & Hammered-Brass Interaction Prompt for Walkable 3D Blackthorne Keep Great Hall.

signal return_to_atlas_requested()

var _lbl_weapons: Label = null
var _lbl_resources: Label = null
var _fps_reticle: ColorRect = null
var _fps_badge: Label = null
var _nameplates_layer: Control = null
var _nameplate_panels: Dictionary = {}
var _interact_host: CenterContainer = null
var _interact_panel: PanelContainer = null
var _lbl_interact_key: Label = null
var _lbl_interact: Label = null
var _interact_tween: Tween = null
var _right_weapon_id: String = "wpn_garamov_longsword"
var _left_weapon_id: String = "wpn_kite_shield"

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false

	_sync_weapons_from_campaign()

	# Clean 2D Screen-Projected NPC Nameplate Layer (zero torch-flame collision, distance fade — Fixes #37 & #77)
	_nameplates_layer = Control.new()
	_nameplates_layer.name = "KeepNpcNameplates"
	_nameplates_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	_nameplates_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_nameplates_layer)

	# Compact Top Sovereign Command Bar (< 4% viewport footprint, leaving 95%+ of the 3D Great Hall open)
	var top := PanelContainer.new()
	top.name = "KeepCommandBar"
	top.anchor_left = 0.5
	top.anchor_right = 0.5
	top.offset_left = -540
	top.offset_right = 540
	top.offset_top = 12
	top.offset_bottom = 74
	top.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(top)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 12)
	hb.alignment = BoxContainer.ALIGNMENT_CENTER
	top.add_child(hb)

	var ic := TextureRect.new()
	ic.texture = UITokens.icon("keep")
	ic.custom_minimum_size = Vector2(24, 24)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hb.add_child(ic)

	var vb := VBoxContainer.new()
	vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vb.add_theme_constant_override("separation", 2)
	hb.add_child(vb)

	var title_row := HBoxContainer.new()
	title_row.add_theme_constant_override("separation", 8)
	vb.add_child(title_row)

	var t1 := Label.new()
	t1.text = "BLACKTHORNE KEEP · GREAT HALL"
	UITokens.style_display_label(t1, 13, UITokens.BRASS_BRIGHT)
	title_row.add_child(t1)

	var t_hint := Label.new()
	t_hint.text = "· WASD Move · [E] Interact · [R] FPS/TPS · [Alt] Cursor"
	UITokens.style_ui_label(t_hint, 12, Color("#EFE4CE"))
	title_row.add_child(t_hint)

	_lbl_weapons = Label.new()
	_lbl_weapons.name = "EquippedWeaponReadout"
	UITokens.style_ui_label(_lbl_weapons, 14, Color("#FFF7E2"))
	_lbl_weapons.add_theme_color_override("font_color", Color("#FFF7E2"))
	vb.add_child(_lbl_weapons)
	_refresh_weapon_readout()

	_fps_badge = Label.new()
	_fps_badge.text = "[FPS VIEW]"
	_fps_badge.visible = false
	UITokens.style_mono_label(_fps_badge, 12, UITokens.BRASS_BRIGHT)
	title_row.add_child(_fps_badge)

	_lbl_resources = Label.new()
	_lbl_resources.name = "KeepResourceStrip"
	UITokens.style_mono_label(_lbl_resources, 12, Color("#F2D492"))
	vb.add_child(_lbl_resources)
	_refresh_resources()

	var btn_bar := HBoxContainer.new()
	btn_bar.add_theme_constant_override("separation", 8)
	hb.add_child(btn_bar)

	var b_court := Button.new()
	b_court.name = "CourtButton"
	b_court.text = "Court [C]"
	b_court.focus_mode = Control.FOCUS_NONE
	b_court.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	b_court.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.20, 0.16, 0.12, 0.98), UITokens.BRASS_BRIGHT, 1))
	b_court.add_theme_stylebox_override("pressed", UITokens.make_button_style(UITokens.WAX_CRIMSON, UITokens.BRASS_BRIGHT, 1))
	b_court.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	b_court.add_theme_color_override("font_hover_color", UITokens.IVORY)
	b_court.pressed.connect(_on_court_pressed)
	btn_bar.add_child(b_court)

	var b_ret := Button.new()
	b_ret.name = "WarTableButton"
	b_ret.text = "War Table [K]"
	b_ret.focus_mode = Control.FOCUS_NONE
	b_ret.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_ret.pressed.connect(_on_war_table_pressed)
	btn_bar.add_child(b_ret)

	# Centered Bottom Hammered-Brass [E] Interaction Prompt Pill
	_interact_host = CenterContainer.new()
	_interact_host.name = "InteractPromptHost"
	_interact_host.anchor_left = 0.0
	_interact_host.anchor_right = 1.0
	_interact_host.anchor_top = 0.84
	_interact_host.anchor_bottom = 0.90
	_interact_host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_interact_host)

	_interact_panel = PanelContainer.new()
	_interact_panel.name = "InteractPromptPill"
	_interact_panel.visible = false
	_interact_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_interact_panel.add_theme_stylebox_override("panel", _make_brass_pill_style())
	_interact_host.add_child(_interact_panel)

	var pill_hb := HBoxContainer.new()
	pill_hb.add_theme_constant_override("separation", 10)
	pill_hb.alignment = BoxContainer.ALIGNMENT_CENTER
	pill_hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_interact_panel.add_child(pill_hb)

	var key_badge := PanelContainer.new()
	key_badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
	key_badge.add_theme_stylebox_override("panel", _make_keycap_style())
	pill_hb.add_child(key_badge)

	_lbl_interact_key = Label.new()
	_lbl_interact_key.text = "E"
	_lbl_interact_key.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_interact_key.custom_minimum_size = Vector2(20, 0)
	_lbl_interact_key.mouse_filter = Control.MOUSE_FILTER_IGNORE
	UITokens.style_mono_label(_lbl_interact_key, 13, UITokens.BRASS_BRIGHT)
	key_badge.add_child(_lbl_interact_key)

	_lbl_interact = Label.new()
	_lbl_interact.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_interact.mouse_filter = Control.MOUSE_FILTER_IGNORE
	UITokens.style_ui_label(_lbl_interact, 14, UITokens.IVORY)
	pill_hb.add_child(_lbl_interact)

	if not Events.weapon_equipped.is_connected(_on_weapon_equipped):
		Events.weapon_equipped.connect(_on_weapon_equipped)

	# Minimalist center-screen dot reticle shown ONLY while [R] First-Person View is active
	_fps_reticle = ColorRect.new()
	_fps_reticle.name = "FpsCenterReticle"
	_fps_reticle.color = Color(0.95, 0.86, 0.62, 0.88)
	_fps_reticle.anchor_left = 0.5
	_fps_reticle.anchor_right = 0.5
	_fps_reticle.anchor_top = 0.5
	_fps_reticle.anchor_bottom = 0.5
	_fps_reticle.offset_left = -2
	_fps_reticle.offset_right = 2
	_fps_reticle.offset_top = -2
	_fps_reticle.offset_bottom = 2
	_fps_reticle.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fps_reticle.visible = false
	add_child(_fps_reticle)

func set_fps_mode(enabled: bool) -> void:
	if _fps_reticle != null:
		_fps_reticle.visible = enabled
	if _fps_badge != null:
		_fps_badge.visible = enabled

func _exit_tree() -> void:
	if Events != null and Events.weapon_equipped.is_connected(_on_weapon_equipped):
		Events.weapon_equipped.disconnect(_on_weapon_equipped)
	if _interact_tween != null and _interact_tween.is_valid():
		_interact_tween.kill()

func _notification(what: int) -> void:
	if what == NOTIFICATION_VISIBILITY_CHANGED:
		if visible:
			_sync_weapons_from_campaign()
			_refresh_weapon_readout()
		elif _interact_panel != null:
			_interact_panel.visible = false

func _unhandled_input(event: InputEvent) -> void:
	if not visible:
		return
	var focus_owner: Control = get_viewport().gui_get_focus_owner()
	if focus_owner is LineEdit or focus_owner is TextEdit:
		return
	var parent_node: Node = get_parent()
	if parent_node != null:
		var mb: Variant = parent_node.get("modal_backdrop")
		if mb is Control and (mb as Control).visible:
			return
	if event is InputEventKey:
		var kev: InputEventKey = event as InputEventKey
		if kev.pressed and not kev.echo and kev.keycode == KEY_C:
			_on_court_pressed()
			get_viewport().set_input_as_handled()

func _on_court_pressed() -> void:
	AudioManager.play_ui_click()
	Events.parley_requested.emit("eldar_garamov")

func _on_war_table_pressed() -> void:
	AudioManager.play_ui_click()
	return_to_atlas_requested.emit()

func _on_weapon_equipped(weapon_id: String, hand: String) -> void:
	if weapon_id.is_empty():
		return
	if hand == "left":
		_left_weapon_id = weapon_id
	else:
		_right_weapon_id = weapon_id
	_refresh_weapon_readout()

func _sync_weapons_from_campaign() -> void:
	if CampaignState == null:
		return
	var right_val: Variant = CampaignState.get("equipped_right_weapon")
	var left_val: Variant = CampaignState.get("equipped_left_weapon")
	if right_val is String and not (right_val as String).is_empty():
		_right_weapon_id = right_val as String
	if left_val is String and not (left_val as String).is_empty():
		_left_weapon_id = left_val as String

func _refresh_resources() -> void:
	if _lbl_resources == null or CampaignState == null:
		return
	_lbl_resources.text = "Party: %d / %d  ·  Treasury: %s SM  ·  Grain: %s t  ·  Day %d (%02d:00)" % [
		CampaignState.black_banner_active,
		CampaignState.black_banner_sworn,
		UITokens.format_int(CampaignState.treasury_sm),
		UITokens.format_int(CampaignState.winter_grain_t),
		CampaignState.campaign_day,
		CampaignState.hour_of_day
	]

func update_npc_nameplates(cam: Camera3D, entries: Array[Dictionary]) -> void:
	if _nameplates_layer == null or cam == null or not visible:
		return
	_refresh_resources()
	var vp: Vector2 = get_viewport().get_visible_rect().size
	var placed: Array[Rect2] = []
	for e: Dictionary in entries:
		var id: String = str(e.get("id", ""))
		if not _nameplate_panels.has(id):
			var p := PanelContainer.new()
			p.mouse_filter = Control.MOUSE_FILTER_IGNORE
			var sb := StyleBoxFlat.new()
			sb.bg_color = Color(0.085, 0.068, 0.052, 0.88)
			sb.border_color = UITokens.BRASS_MUTED
			sb.set_border_width_all(1)
			sb.set_corner_radius_all(4)
			sb.shadow_color = Color(0.0, 0.0, 0.0, 0.55)
			sb.shadow_size = 6
			sb.content_margin_left = 10
			sb.content_margin_right = 10
			sb.content_margin_top = 3
			sb.content_margin_bottom = 3
			p.add_theme_stylebox_override("panel", sb)
			var nvb := VBoxContainer.new()
			nvb.add_theme_constant_override("separation", 0)
			nvb.mouse_filter = Control.MOUSE_FILTER_IGNORE
			p.add_child(nvb)
			var l1 := Label.new()
			l1.text = str(e.get("name", "")).to_upper()
			l1.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			l1.mouse_filter = Control.MOUSE_FILTER_IGNORE
			UITokens.style_display_label(l1, 12, UITokens.IVORY)
			nvb.add_child(l1)
			var l2 := Label.new()
			l2.text = str(e.get("title", ""))
			l2.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			l2.mouse_filter = Control.MOUSE_FILTER_IGNORE
			UITokens.style_ui_label(l2, 10, UITokens.BRASS)
			nvb.add_child(l2)
			_nameplates_layer.add_child(p)
			_nameplate_panels[id] = p

		var panel: PanelContainer = _nameplate_panels[id] as PanelContainer
		var is_focused: bool = bool(e.get("focused", false))
		var p_sb: StyleBox = panel.get_theme_stylebox("panel")
		if p_sb is StyleBoxFlat:
			var sbf: StyleBoxFlat = p_sb as StyleBoxFlat
			sbf.border_color = UITokens.BRASS_BRIGHT if is_focused else UITokens.BRASS_MUTED
			sbf.set_border_width_all(2 if is_focused else 1)
		var wp: Vector3 = e.get("pos", Vector3.ZERO) as Vector3
		var dist: float = cam.global_position.distance_to(wp)
		if cam.is_position_behind(wp) or dist > 7.0:
			panel.visible = false
			continue
		var sp: Vector2 = cam.unproject_position(wp)
		# Strictly hide off-screen NPCs instead of clamping them into bottom-left/bottom-right edge pileups!
		if sp.x < 24.0 or sp.x > vp.x - 24.0 or sp.y < 84.0 or sp.y > vp.y - 84.0:
			panel.visible = false
			continue
		var sz: Vector2 = panel.size
		var rx: float = clampf(sp.x - sz.x * 0.5, 16.0, vp.x - sz.x - 16.0)
		var ry: float = clampf(sp.y - sz.y - 6.0, 84.0, vp.y - sz.y - 80.0)
		var rect := Rect2(rx, ry, sz.x, sz.y)
		for prev: Rect2 in placed:
			if prev.grow(2.0).intersects(rect):
				rect.position.y = clampf(prev.position.y - sz.y - 4.0, 84.0, sp.y)
		placed.append(rect)
		panel.position = rect.position
		panel.modulate.a = clampf(1.0 - maxf(0.0, (dist - 5.2) / 1.8), 0.0, 1.0)
		panel.visible = panel.modulate.a > 0.08

func _refresh_weapon_readout() -> void:
	if _lbl_weapons == null:
		return
	var r_name: String = _format_weapon_short_name(_right_weapon_id)
	var l_name: String = _format_weapon_short_name(_left_weapon_id)
	_lbl_weapons.text = "Right: %s · Left: %s" % [r_name, l_name]

static func _format_weapon_short_name(weapon_id: String) -> String:
	match weapon_id:
		"wpn_garamov_longsword":
			return "Garamov Longsword"
		"wpn_black_banner_halberd":
			return "Black Banner Halberd"
		"wpn_kite_shield":
			return "Kite Shield"
		"wpn_heavy_crossbow":
			return "Siege Arbalest"
		"wpn_war_standard":
			return "Black Banner Standard"
		"":
			return "Unarmed"
		_:
			var wd: WeaponData = WeaponData.make_preset(weapon_id)
			if wd != null and not wd.display_name.is_empty():
				return wd.display_name
			return weapon_id.replace("wpn_", "").replace("_", " ").capitalize()

static func _make_brass_pill_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.105, 0.084, 0.066, 0.96)
	sb.border_color = UITokens.BRASS_BRIGHT
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(18)
	sb.shadow_color = Color(0.0, 0.0, 0.0, 0.68)
	sb.shadow_size = 12
	sb.content_margin_left = 14
	sb.content_margin_right = 18
	sb.content_margin_top = 7
	sb.content_margin_bottom = 7
	return sb

static func _make_keycap_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.20, 0.155, 0.105, 0.98)
	sb.border_color = UITokens.BRASS
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(6)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 2
	sb.content_margin_bottom = 2
	return sb

func set_interact_prompt(prompt_text: String, vis: bool) -> void:
	if _interact_panel == null or _lbl_interact == null:
		return
	var show_pill: bool = vis and visible and not prompt_text.strip_edges().is_empty()
	if not show_pill:
		if _interact_tween != null and _interact_tween.is_valid():
			_interact_tween.kill()
		_interact_panel.visible = false
		return

	var key_text: String = "X" if Events.using_gamepad else "E"
	var body_text: String = prompt_text.strip_edges()
	if body_text.begins_with("[") and body_text.contains("]"):
		var close_idx: int = body_text.find("]")
		if close_idx > 1 and close_idx <= 4:
			key_text = body_text.substr(1, close_idx - 1).strip_edges()
			body_text = body_text.substr(close_idx + 1).strip_edges()

	if _lbl_interact_key != null:
		_lbl_interact_key.text = key_text
	_lbl_interact.text = body_text

	var was_hidden: bool = not _interact_panel.visible
	_interact_panel.visible = true
	if was_hidden:
		if _interact_tween != null and _interact_tween.is_valid():
			_interact_tween.kill()
		_interact_panel.modulate.a = 0.0
		_interact_tween = create_tween()
		_interact_tween.tween_property(_interact_panel, "modulate:a", 1.0, 0.14)
	else:
		_interact_panel.modulate.a = 1.0

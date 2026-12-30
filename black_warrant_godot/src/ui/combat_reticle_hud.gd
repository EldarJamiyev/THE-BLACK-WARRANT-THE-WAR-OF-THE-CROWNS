class_name CombatReticleHUD
extends Control
## CombatReticleHUD — Minimal Antique-Gold 4-Direction Combat Chevron Reticle, Callout Flash,
## Compact Bottom-Right Health/Stamina/Shield Vitals Card, and Optional 1v1 Honor Duel Top Banner.

var _reticle_canvas: Control = null
var _callout_lbl: Label = null
var _callout_timer: float = 0.0
var _vitals_panel: PanelContainer = null
var _bar_hp: ProgressBar = null
var _bar_stam: ProgressBar = null
var _bar_shield: ProgressBar = null
var _lbl_hp: Label = null
var _lbl_stance: Label = null
var _mount_panel: PanelContainer = null
var _bar_horse_hp: ProgressBar = null
var _lbl_horse: Label = null
var _lbl_ammo: Label = null
var _duel_top_bar: PanelContainer = null
var _duel_title: Label = null
var _duel_opp_name: Label = null
var _duel_bar_eldar: ProgressBar = null
var _duel_bar_opp: ProgressBar = null

var _active_dir: int = 1
var _phase: int = 0
var _parry_flash: float = 0.0
var _combat_visible: bool = false
var _fps_dot_only: bool = false
var _ranged_mode: bool = false
var _ranged_tightness: float = 0.0
var _ranged_reloading: bool = false
var _weapon_sheathed: bool = false
var _chamber_parry_window: bool = false
var _stamina_ratio: float = 1.0
var _pulse_time: float = 0.0

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	z_index = 40
	visible = false

	_reticle_canvas = Control.new()
	_reticle_canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_reticle_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_reticle_canvas.draw.connect(_draw_reticle)
	add_child(_reticle_canvas)

	_callout_lbl = Label.new()
	_callout_lbl.anchor_left = 0.5
	_callout_lbl.anchor_right = 0.5
	_callout_lbl.anchor_top = 0.5
	_callout_lbl.anchor_bottom = 0.5
	_callout_lbl.offset_left = -200
	_callout_lbl.offset_right = 200
	_callout_lbl.offset_top = -84
	_callout_lbl.offset_bottom = -52
	_callout_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_callout_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_callout_lbl.visible = false
	UITokens.style_display_label(_callout_lbl, 18, UITokens.BRASS_BRIGHT)
	add_child(_callout_lbl)

	_build_vitals_card()
	_build_duel_banner()

func _build_vitals_card() -> void:
	# Elevated safely above BattleHUD's bottom command bar (offset_bottom = -88!)
	_vitals_panel = PanelContainer.new()
	_vitals_panel.anchor_left = 1.0
	_vitals_panel.anchor_right = 1.0
	_vitals_panel.anchor_top = 1.0
	_vitals_panel.anchor_bottom = 1.0
	_vitals_panel.offset_left = -342
	_vitals_panel.offset_right = -18
	_vitals_panel.offset_top = -216
	_vitals_panel.offset_bottom = -88
	_vitals_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_vitals_panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(_vitals_panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 5)
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_vitals_panel.add_child(vb)

	var hdr_hb := HBoxContainer.new()
	hdr_hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vb.add_child(hdr_hb)

	var t := Label.new()
	t.text = "ELDAR GARAMOV"
	t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_display_label(t, 12, UITokens.BRASS_BRIGHT)
	hdr_hb.add_child(t)

	_lbl_hp = Label.new()
	_lbl_hp.text = "160 / 160"
	UITokens.style_mono_label(_lbl_hp, 11, UITokens.IVORY)
	hdr_hb.add_child(_lbl_hp)

	_bar_hp = _make_vital_bar(UITokens.WAX_CRIMSON_HOV)
	vb.add_child(_bar_hp)

	_bar_stam = _make_vital_bar(Color(0.76, 0.62, 0.28))
	vb.add_child(_bar_stam)

	_bar_shield = _make_vital_bar(Color(0.46, 0.56, 0.68))
	vb.add_child(_bar_shield)

	_lbl_stance = Label.new()
	_lbl_stance.text = "LMB Slash · RMB Block · [E] Bash · [R] FPS"
	UITokens.style_ui_label(_lbl_stance, 12, Color("#F2E6D0"))
	vb.add_child(_lbl_stance)

	_lbl_ammo = Label.new()
	_lbl_ammo.text = ""
	_lbl_ammo.visible = false
	UITokens.style_mono_label(_lbl_ammo, 11, UITokens.BRASS_BRIGHT)
	vb.add_child(_lbl_ammo)

	# Separate Warhorse (Mortuus) HP & Gait Bar nested neatly right above Eldar's vitals card!
	_mount_panel = PanelContainer.new()
	_mount_panel.anchor_left = 1.0
	_mount_panel.anchor_right = 1.0
	_mount_panel.anchor_top = 1.0
	_mount_panel.anchor_bottom = 1.0
	_mount_panel.offset_left = -342
	_mount_panel.offset_right = -18
	_mount_panel.offset_top = -268
	_mount_panel.offset_bottom = -220
	_mount_panel.visible = false
	_mount_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_mount_panel.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(_mount_panel)

	var mvb := VBoxContainer.new()
	mvb.add_theme_constant_override("separation", 4)
	mvb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_mount_panel.add_child(mvb)

	_lbl_horse = Label.new()
	_lbl_horse.text = "MORTUUS · HALT · 220 / 220"
	UITokens.style_mono_label(_lbl_horse, 11, UITokens.BRASS_BRIGHT)
	mvb.add_child(_lbl_horse)

	_bar_horse_hp = _make_vital_bar(Color(0.68, 0.44, 0.22))
	_bar_horse_hp.max_value = 220.0
	_bar_horse_hp.value = 220.0
	mvb.add_child(_bar_horse_hp)

func _build_duel_banner() -> void:
	_duel_top_bar = PanelContainer.new()
	_duel_top_bar.anchor_left = 0.5
	_duel_top_bar.anchor_right = 0.5
	_duel_top_bar.offset_left = -380
	_duel_top_bar.offset_right = 380
	_duel_top_bar.offset_top = 14
	_duel_top_bar.offset_bottom = 84
	_duel_top_bar.visible = false
	_duel_top_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_duel_top_bar.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	add_child(_duel_top_bar)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	_duel_top_bar.add_child(vb)

	_duel_title = Label.new()
	_duel_title.text = "HONOR DUEL · BLACKTHORNE COURTYARD"
	_duel_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	UITokens.style_display_label(_duel_title, 14, UITokens.BRASS_BRIGHT)
	vb.add_child(_duel_title)

	var hb := HBoxContainer.new()
	hb.add_theme_constant_override("separation", 10)
	vb.add_child(hb)

	var el := Label.new()
	el.text = "ELDAR"
	UITokens.style_mono_label(el, 12, UITokens.IVORY)
	hb.add_child(el)

	_duel_bar_eldar = _make_vital_bar(UITokens.BRASS)
	_duel_bar_eldar.custom_minimum_size = Vector2(180, 12)
	hb.add_child(_duel_bar_eldar)

	var sep := Label.new()
	sep.text = "VS"
	UITokens.style_display_label(sep, 12, UITokens.BRASS_BRIGHT)
	hb.add_child(sep)

	_duel_bar_opp = _make_vital_bar(UITokens.WAX_CRIMSON_HOV)
	_duel_bar_opp.custom_minimum_size = Vector2(180, 12)
	hb.add_child(_duel_bar_opp)

	_duel_opp_name = Label.new()
	_duel_opp_name.text = "CHALLENGER"
	UITokens.style_mono_label(_duel_opp_name, 12, Color(0.95, 0.65, 0.60))
	hb.add_child(_duel_opp_name)

func _make_vital_bar(col: Color) -> ProgressBar:
	var pb := ProgressBar.new()
	pb.show_percentage = false
	pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pb.custom_minimum_size = Vector2(120, 10)
	pb.max_value = 100.0
	pb.value = 100.0
	var bg := StyleBoxFlat.new()
	bg.bg_color = UITokens.BLACK_IRON
	bg.border_color = UITokens.BRASS_MUTED
	bg.set_border_width_all(1)
	var fg := StyleBoxFlat.new()
	fg.bg_color = col
	pb.add_theme_stylebox_override("background", bg)
	pb.add_theme_stylebox_override("fill", fg)
	return pb

func configure_mode(show_combat: bool, show_duel_banner: bool = false, opp_name: String = "", fps_dot: bool = false) -> void:
	_combat_visible = show_combat
	_fps_dot_only = (not show_combat) and fps_dot
	visible = show_combat or fps_dot
	if _vitals_panel != null:
		_vitals_panel.visible = show_combat
	if _mount_panel != null and not show_combat:
		_mount_panel.visible = false
	if _duel_top_bar != null:
		_duel_top_bar.visible = show_duel_banner
		if not opp_name.is_empty():
			_duel_opp_name.text = opp_name.to_upper()
	if _reticle_canvas != null:
		_reticle_canvas.queue_redraw()

func show_callout(text_msg: String, col: Color = UITokens.BRASS_BRIGHT) -> void:
	if _callout_lbl == null:
		return
	_callout_lbl.text = text_msg
	_callout_lbl.add_theme_color_override("font_color", col)
	_callout_lbl.visible = true
	_callout_timer = 1.05
	if text_msg.contains("PARRY") or text_msg.contains("GUARD"):
		_parry_flash = 1.0

func set_weapon_sheathed(sheathed: bool) -> void:
	_weapon_sheathed = sheathed
	if _reticle_canvas != null:
		_reticle_canvas.queue_redraw()

func sync_combat_state(cs: DirectionalCombatState, fps_mode: bool, opp_hp_ratio: float = -1.0) -> void:
	if cs == null:
		return
	_active_dir = int(cs.selected_dir if cs.phase == DirectionalCombatState.CombatPhase.IDLE else (cs.block_dir if cs.phase == DirectionalCombatState.CombatPhase.BLOCKING else cs.active_dir))
	_phase = int(cs.phase)
	_chamber_parry_window = cs.is_in_chamber_parry_window()
	_stamina_ratio = cs.get_posture_ratio()
	if _bar_hp != null:
		_bar_hp.max_value = cs.max_hp
		_bar_hp.value = cs.hp
	if _bar_stam != null:
		_bar_stam.max_value = cs.max_stamina
		_bar_stam.value = cs.stamina
	if _bar_shield != null:
		_bar_shield.max_value = cs.max_shield_hp
		_bar_shield.value = cs.shield_hp
	if _lbl_hp != null:
		_lbl_hp.text = "%d / %d" % [int(ceilf(cs.hp)), int(cs.max_hp)]
	if _lbl_stance != null:
		var cam_tag: String = "FPS" if fps_mode else "TPS"
		_lbl_stance.text = "[%s] %s · LMB Slash · RMB Block · [E] Bash" % [cam_tag, DirectionalCombatState.dir_label(cs.selected_dir)]
	if _duel_bar_eldar != null and _duel_top_bar.visible:
		_duel_bar_eldar.value = clampf((cs.hp / maxf(1.0, cs.max_hp)) * 100.0, 0.0, 100.0)
		if opp_hp_ratio >= 0.0:
			_duel_bar_opp.value = clampf(opp_hp_ratio * 100.0, 0.0, 100.0)
	if _reticle_canvas != null:
		_reticle_canvas.queue_redraw()

func sync_mount_and_ranged(mount_ctrl: MountController3D, ranged_ctrl: RangedWeaponController, is_ranged: bool) -> void:
	_ranged_mode = is_ranged
	if ranged_ctrl != null and is_ranged:
		_ranged_tightness = ranged_ctrl.get_reticle_tightness()
		_ranged_reloading = (ranged_ctrl.phase == RangedWeaponController.RangedPhase.RELOADING)
		if _lbl_ammo != null:
			_lbl_ammo.visible = true
			_lbl_ammo.text = ("ARBALEST RELOADING..." if _ranged_reloading else "BOLTS: %d / %d  ·  Hold LMB Aim  ·  [Z] Swap" % [ranged_ctrl.ammo, ranged_ctrl.max_ammo])
	elif _lbl_ammo != null:
		_lbl_ammo.visible = false
	if _mount_panel != null:
		var mounted: bool = mount_ctrl != null and is_instance_valid(mount_ctrl) and mount_ctrl.is_mounted()
		_mount_panel.visible = _combat_visible and mounted
		if mounted:
			var lance_tag: String = " · COUCHED LANCE" if mount_ctrl.couched_lance_active else " · [X] Couch · [F] Dismount"
			_lbl_horse.text = "MORTUUS · %s · %d/%d%s" % [mount_ctrl.get_gait_label(), int(ceilf(mount_ctrl.horse_hp)), int(mount_ctrl.horse_max_hp), lance_tag]
			_bar_horse_hp.max_value = mount_ctrl.horse_max_hp
			_bar_horse_hp.value = mount_ctrl.horse_hp
	if _reticle_canvas != null:
		_reticle_canvas.queue_redraw()

func _process(delta: float) -> void:
	_pulse_time += delta
	if _callout_timer > 0.0:
		_callout_timer = maxf(0.0, _callout_timer - delta)
		if _callout_lbl != null:
			_callout_lbl.modulate.a = clampf(_callout_timer * 1.4, 0.0, 1.0)
			if _callout_timer <= 0.0:
				_callout_lbl.visible = false
	if _parry_flash > 0.0:
		_parry_flash = maxf(0.0, _parry_flash - delta * 3.5)
	if (_chamber_parry_window or _stamina_ratio < 0.28) and _reticle_canvas != null and visible:
		_reticle_canvas.queue_redraw()
	elif _parry_flash > 0.0 and _reticle_canvas != null:
		_reticle_canvas.queue_redraw()

func _draw_reticle() -> void:
	if _reticle_canvas == null or not visible:
		return
	var c: Vector2 = _reticle_canvas.size * 0.5
	var center_col: Color = Color(0.95, 0.96, 1.0, 0.95) if _parry_flash > 0.1 else Color(0.88, 0.74, 0.40, 0.90)
	if _weapon_sheathed:
		return
	_reticle_canvas.draw_circle(c, 2.5, center_col)
	if _fps_dot_only or not _combat_visible:
		return

	if _ranged_mode:
		# tactical closing dynamic crossbow/archery reticle (tightens with steadiness, blooms on movement!)
		var gap: float = lerpf(38.0, 8.0, _ranged_tightness)
		var tick: float = 11.0
		var rcol: Color = Color(0.75, 0.50, 0.28, 0.72) if _ranged_reloading else Color(0.96, 0.82, 0.44, 0.94)
		_reticle_canvas.draw_line(c + Vector2(-gap - tick, 0), c + Vector2(-gap, 0), rcol, 2.0)
		_reticle_canvas.draw_line(c + Vector2(gap, 0), c + Vector2(gap + tick, 0), rcol, 2.0)
		_reticle_canvas.draw_line(c + Vector2(0, -gap - tick), c + Vector2(0, -gap), rcol, 2.0)
		_reticle_canvas.draw_line(c + Vector2(0, gap), c + Vector2(0, gap + tick), rcol, 2.0)
		return

	# High-Visibility 4-Direction Burnished-Gold / Steel Radial Reticle (pulses gold on chamber, red on low stamina)
	var shadow_col := Color(0.04, 0.03, 0.02, 0.72)
	var pulse: float = 0.5 + 0.5 * sin(_pulse_time * 16.0)
	var dim_col := Color(0.84, 0.72, 0.44, 0.42)
	var lit_col: Color = Color(1.0, 0.84, 0.36, 0.98)
	if _parry_flash > 0.1:
		lit_col = Color(0.98, 0.99, 1.0, 1.0)
	elif _chamber_parry_window:
		lit_col = Color(0.98, 0.80, 0.28, 1.0).lerp(Color(1.0, 0.94, 0.68, 1.0), pulse)
	elif _stamina_ratio < 0.28:
		lit_col = Color(0.86, 0.24, 0.20, 0.95).lerp(Color(1.0, 0.42, 0.32, 0.98), pulse)
	elif _phase == int(DirectionalCombatState.CombatPhase.ACTIVE):
		lit_col = Color(1.0, 0.44, 0.30, 0.98)
	elif _phase == int(DirectionalCombatState.CombatPhase.BLOCKING):
		lit_col = Color(0.68, 0.88, 1.0, 0.98)
	var r: float = 34.0 if _phase == int(DirectionalCombatState.CombatPhase.CHAMBER) else 28.0
	var s: float = 11.0
	var chevrons: Array = [
		[0, PackedVector2Array([c + Vector2(-r + s, -s), c + Vector2(-r, 0.0), c + Vector2(-r + s, s)])],
		[1, PackedVector2Array([c + Vector2(r - s, -s), c + Vector2(r, 0.0), c + Vector2(r - s, s)])],
		[2, PackedVector2Array([c + Vector2(-s, -r + s), c + Vector2(0.0, -r), c + Vector2(s, -r + s)])],
		[3, PackedVector2Array([c + Vector2(-s, r - s), c + Vector2(0.0, r), c + Vector2(s, r - s)])]
	]
	_reticle_canvas.draw_arc(c, r - 6.0, 0.0, TAU, 32, Color(0.84, 0.72, 0.44, 0.24), 1.4, true)
	for ch: Array in chevrons:
		var is_lit: bool = (int(ch[0]) == _active_dir)
		var pts: PackedVector2Array = ch[1] as PackedVector2Array
		_reticle_canvas.draw_polyline(pts, shadow_col, 6.2 if is_lit else 3.2, true)
		_reticle_canvas.draw_polyline(pts, lit_col if is_lit else dim_col, 3.8 if is_lit else 1.8, true)

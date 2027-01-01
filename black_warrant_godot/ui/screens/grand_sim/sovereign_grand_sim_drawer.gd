class_name SovereignGrandSimDrawer
extends PanelContainer
## SovereignGrandSimDrawer — Unified 8-tab grand-strategy drawer with alerts, speed bar, 8 map modes & live actions.

const _NestedTooltip := preload("res://ui/components/nested_tooltip.gd")

signal map_mode_changed(mode_id: String)
signal action_executed(action_id: String, detail: String)

const TAB_NAMES: Array[String] = [
	"Character",
	"Realm & Laws",
	"Council & Court",
	"Intrigue & Hooks",
	"Factions & Wars",
	"Lifestyles & Dynasty",
	"Culture & Faith",
	"Travel & Activities"
]
const MAP_MODES: Array[String] = [
	"realms",
	"de_jure",
	"cultures",
	"faiths",
	"development",
	"control_opinion",
	"wars_diplomacy",
	"plagues_danger"
]

var coordinator: RefCounted = null
var active_map_mode: String = "realms"
var nested_tooltip: Control
var _alerts_label: Label
var _status_label: Label
var _tabs: TabContainer
var _speed_buttons: Array[Button] = []
var _map_mode_buttons: Dictionary = {}

func _init() -> void:
	_build_ui()

func bind_coordinator(coord: RefCounted) -> void:
	coordinator = coord
	refresh()

func _build_ui() -> void:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.07, 0.08, 0.10, 0.94)
	sb.border_color = Color(0.76, 0.62, 0.34, 0.90)
	sb.set_border_width_all(1)
	sb.set_content_margin_all(12)
	sb.set_corner_radius_all(4)
	add_theme_stylebox_override("panel", sb)

	var root: VBoxContainer = VBoxContainer.new()
	root.add_theme_constant_override("separation", 8)
	add_child(root)

	# Top Situation Alerts + Tooltip Button
	var top_bar: HBoxContainer = HBoxContainer.new()
	root.add_child(top_bar)
	_alerts_label = Label.new()
	_alerts_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_alerts_label.add_theme_color_override("font_color", Color(0.95, 0.87, 0.65, 1.0))
	_alerts_label.text = "Alerts: Ready"
	top_bar.add_child(_alerts_label)

	var tip_btn: Button = Button.new()
	tip_btn.text = "Glossary"
	tip_btn.pressed.connect(func() -> void:
		nested_tooltip.call("show_concept", "Crown Authority", "Governs title revocation, vassal wars, and inheritance law tiers (1..4).")
	)
	top_bar.add_child(tip_btn)

	# Speed Bar (Pause / 1x..5x)
	var speed_bar: HBoxContainer = HBoxContainer.new()
	root.add_child(speed_bar)
	for lvl: int in range(6):
		var btn: Button = Button.new()
		btn.text = "Pause" if lvl == 0 else "%dx" % lvl
		var cap_lvl: int = lvl
		btn.pressed.connect(func() -> void: set_sim_speed(cap_lvl))
		speed_bar.add_child(btn)
		_speed_buttons.append(btn)

	# 8 Map Mode Buttons
	var map_bar: HBoxContainer = HBoxContainer.new()
	root.add_child(map_bar)
	for mode_id: String in MAP_MODES:
		var mbtn: Button = Button.new()
		mbtn.text = mode_id.replace("_", " ").capitalize()
		var cap_mode: String = mode_id
		mbtn.pressed.connect(func() -> void: select_map_mode(cap_mode))
		map_bar.add_child(mbtn)
		_map_mode_buttons[mode_id] = mbtn

	# 8 Tabs
	_tabs = TabContainer.new()
	_tabs.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(_tabs)
	for tname: String in TAB_NAMES:
		var page: VBoxContainer = _build_tab_page(tname)
		page.name = tname
		_tabs.add_child(page)

	_status_label = Label.new()
	_status_label.add_theme_color_override("font_color", Color(0.90, 0.89, 0.84, 1.0))
	_status_label.text = "Grand Strategy Drawer ready."
	root.add_child(_status_label)

	nested_tooltip = _NestedTooltip.new()
	nested_tooltip.visible = false
	root.add_child(nested_tooltip)

func _build_tab_page(tab_name: String) -> VBoxContainer:
	var vb: VBoxContainer = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	var lbl: Label = Label.new()
	lbl.text = "%s Panel" % tab_name
	lbl.add_theme_color_override("font_color", Color(0.93, 0.92, 0.88, 1.0))
	vb.add_child(lbl)

	var btn: Button = Button.new()
	match tab_name:
		"Character":
			btn.text = "Check Stress"
			btn.pressed.connect(func() -> void: trigger_action("check_stress"))
		"Realm & Laws":
			btn.text = "Raise Crown Authority"
			btn.pressed.connect(func() -> void: trigger_action("raise_crown_authority"))
		"Council & Court":
			btn.text = "Upgrade Court Lodging"
			btn.pressed.connect(func() -> void: trigger_action("upgrade_amenity"))
		"Intrigue & Hooks":
			btn.text = "Start Sway Scheme"
			btn.pressed.connect(func() -> void: trigger_action("start_sway_scheme"))
		"Factions & Wars":
			btn.text = "Inspect Factions"
			btn.pressed.connect(func() -> void: trigger_action("inspect_factions"))
		"Lifestyles & Dynasty":
			btn.text = "Set Stewardship Focus"
			btn.pressed.connect(func() -> void: trigger_action("set_stewardship_focus"))
		"Culture & Faith":
			btn.text = "View Culture & Faith"
			btn.pressed.connect(func() -> void: trigger_action("inspect_culture_faith"))
		"Travel & Activities":
			btn.text = "Shift Regency Check"
			btn.pressed.connect(func() -> void: trigger_action("check_regency"))
	vb.add_child(btn)
	return vb

func set_sim_speed(level: int) -> void:
	if coordinator != null:
		var clk: RefCounted = coordinator.get("sim_clock") as RefCounted
		if clk != null:
			clk.call("set_speed", level)
	_status_label.text = "Speed set to %s" % ("Paused" if level == 0 else "%dx" % level)
	action_executed.emit("set_speed", str(level))

func select_map_mode(mode_id: String) -> void:
	if not MAP_MODES.has(mode_id):
		return
	active_map_mode = mode_id
	_status_label.text = "Map mode: %s" % mode_id
	map_mode_changed.emit(mode_id)

func trigger_action(action_id: String) -> String:
	var detail: String = "no_coordinator"
	if coordinator != null:
		match action_id:
			"check_stress":
				var csim: RefCounted = coordinator.get("character_sim") as RefCounted
				var c: Dictionary = csim.call("get_character", "eldar_garamov") as Dictionary
				detail = "stress=%d" % int(c.get("stress", 0))
			"raise_crown_authority":
				var psim: RefCounted = coordinator.get("politics_sim") as RefCounted
				var cur: int = int(psim.call("get_crown_authority", "garamov_domain"))
				var nxt: int = mini(4, cur + 1)
				psim.call("set_crown_authority", "garamov_domain", nxt)
				detail = "crown_authority=%d" % nxt
			"upgrade_amenity":
				var ctsim: RefCounted = coordinator.get("court_sim") as RefCounted
				var g: int = int(ctsim.call("set_amenity", "garamov_domain", "lodging", 3))
				detail = "lodging=%d" % g
			"start_sway_scheme":
				var ssim: RefCounted = coordinator.get("schemes_sim") as RefCounted
				var res: Dictionary = ssim.call("start_scheme", "sway", "eldar_garamov", "elsbeth_goldmere", int(coordinator.get("current_day"))) as Dictionary
				detail = "scheme_ok=%s" % str(res.get("ok", false))
			"inspect_factions":
				detail = "factions_checked"
			"set_stewardship_focus":
				var lsim: RefCounted = coordinator.get("lifestyles_sim") as RefCounted
				var ok: bool = bool(lsim.call("set_focus", "eldar_garamov", "stewardship"))
				detail = "focus_stewardship=%s" % str(ok)
			"inspect_culture_faith":
				var cul: RefCounted = coordinator.get("culture_sim") as RefCounted
				var fai: RefCounted = coordinator.get("faith_sim") as RefCounted
				detail = "cultures=%d faiths=%d" % [int(cul.call("get_culture_count")), int(fai.call("get_faith_count"))]
			"check_regency":
				var tsim: RefCounted = coordinator.get("travel_sim") as RefCounted
				var reg: Dictionary = tsim.call("get_regency", "garamov_domain") as Dictionary
				detail = "regent=%s" % str(reg.get("regent_id", "none"))
	_status_label.text = "%s -> %s" % [action_id, detail]
	action_executed.emit(action_id, detail)
	refresh()
	return detail

func refresh() -> void:
	if coordinator == null:
		return
	var alerts: Array = coordinator.call("get_situation_alerts", "eldar_garamov") as Array
	if alerts.is_empty():
		_alerts_label.text = "Alerts: Clear"
	else:
		var names: Array[String] = []
		for a_v: Variant in alerts:
			if typeof(a_v) == TYPE_DICTIONARY:
				names.append(str((a_v as Dictionary).get("label", "")))
		_alerts_label.text = "Alerts: " + " | ".join(names)

func get_tab_count() -> int:
	return _tabs.get_tab_count()

func get_map_mode_count() -> int:
	return _map_mode_buttons.size()

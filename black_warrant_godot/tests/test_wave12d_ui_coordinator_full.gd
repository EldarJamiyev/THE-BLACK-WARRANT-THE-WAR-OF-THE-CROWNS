extends GutTest
## Wave 12D GUT Suite — Full GrandSimCoordinator 365-day soak, NestedTooltip & SovereignGrandSimDrawer.

const _Coord := preload("res://src/grand_sim/grand_sim_coordinator.gd")
const _Tooltip := preload("res://ui/components/nested_tooltip.gd")
const _Drawer := preload("res://ui/screens/grand_sim/sovereign_grand_sim_drawer.gd")

func _build_coord() -> RefCounted:
	var c: RefCounted = _Coord.new()
	c.call("initialize_world", Vault.polities, Vault.settlements, Vault.characters)
	return c

func test_coordinator_bootstrap_and_365_day_soak() -> void:
	var c: RefCounted = _build_coord()
	assert_true(bool(c.get("initialized")), "coordinator initialized")
	var csim: RefCounted = c.get("character_sim") as RefCounted
	assert_eq(int(csim.call("get_character_count")), 148, "148 runtime characters hydrated")
	var cul: RefCounted = c.get("culture_sim") as RefCounted
	assert_eq(int(cul.call("get_culture_count")), 14, "14 cultures hydrated")
	var fai: RefCounted = c.get("faith_sim") as RefCounted
	assert_eq(int(fai.call("get_faith_count")), 5, "5 faiths hydrated")

	# Warm one day before timing
	c.call("step_day", 1)
	var t0_us: int = Time.get_ticks_usec()
	var monthly_count: int = 0
	for day: int in range(2, 366):
		var res: Dictionary = c.call("step_day", day) as Dictionary
		assert_eq(int(res.get("day", -1)), day, "day advances cleanly")
		if bool(res.get("monthly_fired", false)):
			monthly_count += 1
	var elapsed_ms: float = float(Time.get_ticks_usec() - t0_us) / 1000.0
	var avg_ms: float = elapsed_ms / 364.0
	assert_eq(monthly_count, 12, "12 monthly pulses fired across 365-day soak")
	assert_lt(avg_ms, 1.2, "365-day soak avg %.3f ms/day must stay < 1.2 ms/day" % avg_ms)

	# Full serialize/deserialize round-trip
	var snap: Dictionary = c.call("serialize") as Dictionary
	var c2: RefCounted = _Coord.new()
	c2.call("deserialize", snap)
	assert_eq(int(c2.get("current_day")), 365, "round-trip preserves current_day")

func test_map_modes_return_colors() -> void:
	var c: RefCounted = _build_coord()
	for mode_id: String in _Coord.MAP_MODES:
		var tints: Dictionary = c.call("get_map_mode_tints", mode_id) as Dictionary
		assert_gt(tints.size(), 0, "map mode %s returns settlement tints" % mode_id)

func test_nested_tooltip_stack_and_lock() -> void:
	var tip: Control = _Tooltip.new()
	tip.call("show_concept", "Crown Authority", "Base concept")
	assert_eq(int(tip.call("get_depth")), 1, "root depth 1")
	tip.call("push_nested", "tyranny", "Tyranny", "Penalty from unlawful revocation")
	assert_eq(int(tip.call("get_depth")), 2, "nested depth 2")
	assert_true(bool(tip.call("toggle_lock")), "tooltip locked")
	assert_true(bool(tip.call("is_locked")), "is_locked true")
	assert_true(bool(tip.call("pop_nested")), "pop returns true")
	assert_eq(int(tip.call("get_depth")), 1, "depth back to 1")
	assert_false(bool(tip.call("pop_nested")), "cannot pop root")
	tip.call("clear_stack")
	assert_eq(int(tip.call("get_depth")), 0, "stack cleared")
	tip.free()

func test_sovereign_drawer_tabs_modes_and_mutations() -> void:
	var c: RefCounted = _build_coord()
	var drawer: PanelContainer = _Drawer.new()
	drawer.call("bind_coordinator", c)
	assert_eq(int(drawer.call("get_tab_count")), 8, "all 8 tabs built")
	assert_eq(int(drawer.call("get_map_mode_count")), 8, "all 8 map mode buttons built")

	drawer.call("set_sim_speed", 4)
	var clk: RefCounted = c.get("sim_clock") as RefCounted
	assert_eq(int(clk.call("get_speed")), 4, "speed button mutates sim_clock")

	drawer.call("select_map_mode", "cultures")
	assert_eq(str(drawer.get("active_map_mode")), "cultures", "map mode switched")

	var ca_res: String = str(drawer.call("trigger_action", "raise_crown_authority"))
	assert_true(ca_res.contains("crown_authority=3"), "crown authority raised to 3")

	var focus_res: String = str(drawer.call("trigger_action", "set_stewardship_focus"))
	assert_true(focus_res.contains("true"), "stewardship focus set")

	var scheme_res: String = str(drawer.call("trigger_action", "start_sway_scheme"))
	assert_true(scheme_res.contains("true"), "sway scheme started")

	var reg_res: String = str(drawer.call("trigger_action", "check_regency"))
	assert_true(reg_res.contains("aliya_garamov"), "canonical regent reported")
	drawer.free()

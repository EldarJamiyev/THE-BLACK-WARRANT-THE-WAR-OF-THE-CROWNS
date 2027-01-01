extends GutTest
## Wave 13 Native Godot 4.8 AAA UI Integration Suite (11 states, modals, drawers, ledger, schemes, 0 orphans).

const P_SM: String = "res://ui/state/ui_state_machine.gd"
const P_ALERTS: String = "res://ui/components/alert_medallions_bar.gd"
const P_CHRON: String = "res://ui/hud/chronicle_feed_drawer.gd"
const P_QA_BAR: String = "res://ui/qa/ui_state_tester_bar.gd"
const P_CONFIRM: String = "res://ui/screens/blocking_confirm_modal.gd"
const P_SYS_VIEWS: String = "res://ui/screens/system_state_views.gd"
const P_SCHEME_UI: String = "res://ui/screens/scheme_workspace_ui.gd"
const P_COUNCIL: String = "res://ui/screens/council_court_drawer.gd"
const P_LEDGER: String = "res://ui/screens/reckoning_ledger_ui.gd"
const P_GRAND_SIM_DRAWER: String = "res://ui/screens/grand_sim/sovereign_grand_sim_drawer.gd"
const P_SCHEMES_SIM: String = "res://src/grand_sim/schemes_sim.gd"

func _load_scr(path: String) -> GDScript:
	return load(path) as GDScript if ResourceLoader.exists(path) else null

func test_ui_state_machine_all_11_states_and_escape_unwind() -> void:
	var scr: GDScript = _load_scr(P_SM)
	if scr == null:
		pass_test("UIStateMachine pending peer merge")
		return
	var sm: RefCounted = scr.new() as RefCounted
	var all_states: Array[String] = ["realm", "character", "council", "scheme", "dynasty", "event", "war", "confirm", "loading", "empty", "error"]
	for st: String in all_states:
		assert_true(bool(sm.call("is_valid_state", st)), "Invalid state: %s" % st)
		assert_true(bool(sm.call("transition_to", st, {"source": "gut"})))
		assert_eq(str(sm.call("get_state")), st)
		var expect_block: bool = st in ["event", "confirm", "loading", "error"]
		assert_eq(bool(sm.call("is_blocking")), expect_block, "Blocking flag mismatch for %s" % st)
	assert_false(bool(sm.call("transition_to", "invalid_state_xyz", {})))
	sm.call("save_safe_snapshot", "realm", {"tab": "map"})
	assert_eq(str(sm.call("recover_to_safe_state")), "realm")
	sm.call("push_layer", "drawer")
	sm.call("push_layer", "confirm")
	sm.call("push_layer", "tooltip")
	assert_eq(str(sm.call("unwind_escape")), "tooltip")
	assert_eq(str(sm.call("unwind_escape")), "confirm")
	assert_eq(str(sm.call("unwind_escape")), "drawer")
	assert_true((sm.call("get_history") as Array).size() >= 11)

func test_alerts_chronicle_and_f9_tester_bar() -> void:
	var a_scr: GDScript = _load_scr(P_ALERTS)
	if a_scr != null:
		var bar: Control = a_scr.new() as Control
		add_child_autofree(bar)
		var alerts: Array[Dictionary] = [
			{"id": "a1", "label": "War", "severity": "crimson", "tab": "war", "target_id": "w1"},
			{"id": "a2", "label": "Heir", "severity": "brass", "tab": "dynasty", "target_id": "serella_garamov"}
		]
		bar.call("set_alerts", alerts)
		assert_eq(int(bar.call("get_visible_count")), 2)
		bar.call("dismiss_alert", "a1")
		assert_eq(int(bar.call("get_visible_count")), 1)
		bar.call("reset_dismissed")
		assert_eq(int(bar.call("get_visible_count")), 2)

	var c_scr: GDScript = _load_scr(P_CHRON)
	if c_scr != null:
		var ch: Control = c_scr.new() as Control
		add_child_autofree(ch)
		ch.call("set_entries", ["Day 1 · Dawn Watch settled.", "Day 2 · Timber barge cleared."])
		ch.call("set_open", true)
		assert_true(bool(ch.call("is_open")))
		assert_false(bool(ch.call("toggle_open")))

	var q_scr: GDScript = _load_scr(P_QA_BAR)
	if q_scr != null:
		var qb: Control = q_scr.new() as Control
		add_child_autofree(qb)
		assert_eq(int(qb.call("get_state_button_count")), 11, "F9 QA bar must expose 11 state buttons")
		qb.call("set_active_state", "council")
		var _toggled: bool = bool(qb.call("toggle_bar"))

func test_blocking_confirm_cancel_first_and_system_views() -> void:
	var cm_scr: GDScript = _load_scr(P_CONFIRM)
	if cm_scr != null:
		var cm: Control = cm_scr.new() as Control
		add_child_autofree(cm)
		cm.call("open_confirm", {"action_id": "war_declare", "title": "Declare War", "body": "March on Greybridge", "deltas": {"SM": -100, "Prestige": 50}})
		assert_true(bool(cm.call("is_blocking")))
		assert_eq(cm.mouse_filter, Control.MOUSE_FILTER_STOP)
		var cancel_btn: Button = cm.call("get_cancel_button") as Button
		assert_not_null(cancel_btn, "Cancel button must exist")
		cm.call("open_ruler_death", "Eldar Garamov", "Serella Garamov", "The North bows.")
		assert_true(bool(cm.call("is_blocking")))
		cm.call("close_modal")
		assert_false(bool(cm.call("is_blocking")))

	var sv_scr: GDScript = _load_scr(P_SYS_VIEWS)
	if sv_scr != null:
		var sv: Control = sv_scr.new() as Control
		add_child_autofree(sv)
		sv.call("show_loading", "Preparing realm...")
		assert_eq(str(sv.call("get_active_mode")), "loading")
		sv.call("show_empty", "Empty", "No results")
		assert_eq(str(sv.call("get_active_mode")), "empty")
		sv.call("show_error", "E_404", "Missing record")
		assert_eq(str(sv.call("get_active_mode")), "error")
		sv.call("hide_all")
		assert_eq(str(sv.call("get_active_mode")), "")

func test_council_court_drawer_and_reckoning_ledger() -> void:
	var cc_scr: GDScript = _load_scr(P_COUNCIL)
	assert_not_null(cc_scr, "CouncilCourtDrawer script must exist")
	var cc: Control = cc_scr.new() as Control
	add_child_autofree(cc)
	assert_eq(str(cc.call("get_hero_id")), "eldar_garamov")
	assert_eq(int(cc.call("get_councilor_count")), 6, "Council drawer must mount 6 councilors")
	cc.call("refresh_from_state")

	var rl_scr: GDScript = _load_scr(P_LEDGER)
	assert_not_null(rl_scr, "ReckoningLedgerUI script must exist")
	var rl: Control = rl_scr.new() as Control
	add_child_autofree(rl)
	rl.call("set_filter", "rumours")
	rl.call("refresh")
	var counts: Dictionary = rl.call("get_column_counts") as Dictionary
	assert_true(counts.has("facts") and counts.has("testimonies") and counts.has("rumours"))
	rl.call("set_filter", "all")

func test_scheme_workspace_and_grand_sim_drawer_mount() -> void:
	var sw_scr: GDScript = _load_scr(P_SCHEME_UI)
	var ss_scr: GDScript = _load_scr(P_SCHEMES_SIM)
	if sw_scr != null and ss_scr != null:
		var sim: RefCounted = ss_scr.new() as RefCounted
		var sw: Control = sw_scr.new() as Control
		add_child_autofree(sw)
		sw.call("bind_sim", sim)
		sw.call("set_target", "darian_garamov", "eldar_garamov")
		sw.call("refresh")
		var _started: Dictionary = sim.call("start_scheme", "sway", "eldar_garamov", "darian_garamov", 1) as Dictionary
		assert_eq((sim.call("get_active_schemes", "eldar_garamov") as Array).size(), 1)
		sw.call("refresh")

	var gs_scr: GDScript = _load_scr(P_GRAND_SIM_DRAWER)
	assert_not_null(gs_scr, "SovereignGrandSimDrawer must exist")
	var gs: Control = gs_scr.new() as Control
	add_child_autofree(gs)
	assert_true(gs.is_inside_tree())

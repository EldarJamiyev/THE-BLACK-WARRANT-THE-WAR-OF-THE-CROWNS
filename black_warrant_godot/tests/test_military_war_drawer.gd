extends GutTest
## Military & War drawer — campaign mutations, safe confirmation, and save-backed regiment state.

const MAIN_UI_SCRIPT: Script = preload("res://scripts/main_ui.gd")
const DRAWER_SCRIPT: Script = preload("res://ui/screens/military_war_drawer.gd")
const CONFIRM_SCRIPT: Script = preload("res://ui/screens/blocking_confirm_modal.gd")
const TOAST_SCRIPT: Script = preload("res://ui/components/notification_toast.gd")
const COORDINATOR_SCRIPT: Script = preload("res://src/grand_sim/grand_sim_coordinator.gd")

var _campaign_snapshot: Dictionary = {}

func before_each() -> void:
	_campaign_snapshot = CampaignState.serialize_state()

func after_each() -> void:
	if not _campaign_snapshot.is_empty():
		CampaignState.deserialize_state(_campaign_snapshot)

func test_military_controls_mutate_campaign_and_confirm_war_safely() -> void:
	var coordinator: RefCounted = COORDINATOR_SCRIPT.new() as RefCounted
	coordinator.call("initialize_world", Vault.polities, Vault.settlements, Vault.characters)
	var drawer: Control = DRAWER_SCRIPT.new() as Control
	add_child(drawer)
	drawer.call("bind_war_sim", coordinator.get("war_sim") as RefCounted)
	var modal: Control = CONFIRM_SCRIPT.new() as Control
	var toast: Control = TOAST_SCRIPT.new() as Control
	add_child(modal)
	add_child(toast)

	var ui: Control = MAIN_UI_SCRIPT.new() as Control
	ui.set("_wave13_coord", coordinator)
	ui.set("_confirm_modal", modal)
	ui.set("_military_war_drawer", drawer)
	ui.set("toast", toast)
	modal.connect("confirmed", Callable(ui, "_on_wave13_confirmation_confirmed"))

	var war_sim: RefCounted = coordinator.get("war_sim") as RefCounted
	var old_treasury: int = CampaignState.treasury_sm
	ui.call("_on_military_recruit_maa", "footmen")
	assert_eq(CampaignState.treasury_sm, old_treasury - 120, "Muster must debit its displayed cost")
	assert_eq(war_sim.call("get_regiment_count", "footmen"), 1, "Muster must change the live WarCasusBelliSim stack")
	ui.call("_refresh_wave13_live_data")
	assert_eq(int((CampaignState.grand_sim_state["wave13_war_sim"] as Dictionary).get("maa_stacks", {}).get("footmen", 0)), 1, "Regiment stacks must be included in save-backed simulation state")
	var loaded_ui: Control = MAIN_UI_SCRIPT.new() as Control
	loaded_ui.call("_ensure_wave13_coordinator")
	var loaded_coord: RefCounted = loaded_ui.get("_wave13_coord") as RefCounted
	var loaded_war_sim: RefCounted = loaded_coord.get("war_sim") as RefCounted
	assert_eq(loaded_war_sim.call("get_regiment_count", "footmen"), 1, "Regiment stacks must restore into a fresh coordinator")

	ui.call("_on_military_raise_armies")
	assert_true(bool((CampaignState.army_cohesion_sim as RefCounted).get("active")), "Raise must activate the persisted campaign army")
	assert_eq(int((CampaignState.army_cohesion_sim as RefCounted).call("get_total_strength")), CampaignState.black_banner_active)
	ui.call("_on_military_disband_armies")
	assert_false(bool((CampaignState.army_cohesion_sim as RefCounted).get("active")), "Disband must clear the active campaign army")

	var old_grain: int = CampaignState.winter_grain_t
	var polity: Dictionary = Vault.polities_by_id.get("ashen", {}) as Dictionary
	var ruler_id: String = str(polity.get("rulerId", ""))
	assert_false(ruler_id.is_empty(), "Canonical target crown must resolve to its named ruler")
	ui.call("_on_military_declare_war", "ashen", "conquest")
	assert_true(bool(modal.call("is_blocking")), "Declare War must open a blocking confirmation")
	assert_true((modal.call("get_cancel_button") as Button).has_focus(), "Cancel must receive initial confirmation focus")
	modal.call("_on_cancel_pressed")
	assert_eq(CampaignState.treasury_sm, old_treasury - 120, "Cancel must leave treasury unchanged")
	assert_eq(CampaignState.winter_grain_t, old_grain, "Cancel must leave winter grain unchanged")
	assert_true((war_sim.get("wars") as Dictionary).is_empty(), "Cancel must not declare a war")

	ui.call("_on_military_declare_war", "ashen", "conquest")
	modal.call("_on_confirm_pressed")
	assert_eq(CampaignState.treasury_sm, old_treasury - 570, "Confirmed war must charge muster and declaration costs")
	assert_eq(CampaignState.winter_grain_t, old_grain - 80, "Confirmed war must charge its declared grain cost")
	assert_eq((war_sim.get("wars") as Dictionary).size(), 1, "Confirmed war must create a live war record")

	ui.free()
	loaded_ui.free()
	drawer.free()
	modal.free()
	toast.free()
	await get_tree().process_frame
	assert_no_new_orphans("Military drawer and modal actions must leave zero orphan nodes")

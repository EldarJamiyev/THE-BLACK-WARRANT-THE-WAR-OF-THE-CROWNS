extends GutTest
## Blackthorne Keep Fortification Dossier — UI wiring, live campaign mutations and v7 garrison persistence.

const DOSSIER_SCRIPT: Script = preload("res://ui/screens/fortification_dossier.gd")
const KEEP_ID: String = "blackthorne_keep"

var _backup_state: Dictionary = {}

func before_each() -> void:
	_backup_state = CampaignState.serialize_state()

func after_each() -> void:
	if not _backup_state.is_empty():
		CampaignState.deserialize_state(_backup_state)

func test_dossier_shows_live_separate_force_and_store_ledgers() -> void:
	var screen: Control = DOSSIER_SCRIPT.new() as Control
	add_child(screen)
	var summary: Dictionary = screen.get("_summary_values") as Dictionary
	assert_eq((summary["garrison"] as Label).text, UITokens.format_int(int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0))))
	assert_eq((summary["banner"] as Label).text, "%d / %s" % [CampaignState.black_banner_active, UITokens.format_int(CampaignState.black_banner_sworn)])
	assert_eq((summary["wardens"] as Label).text, UITokens.format_int(CampaignState.domain_wardens))
	assert_eq((summary["grain"] as Label).text, "%s t" % UITokens.format_int(CampaignState.winter_grain_t))
	var stores: Label = screen.get("_stores_label") as Label
	assert_string_contains(stores.text, "grain")
	assert_string_contains(stores.text, "not separate physical ledgers")
	screen.queue_free()
	await get_tree().process_frame
	assert_no_new_orphans("Fortification dossier read-only teardown must leave zero orphan nodes")

func test_watchworks_and_construction_controls_mutate_and_save_live_state() -> void:
	var snapshot: Dictionary = CampaignState.serialize_state()
	var old_treasury: int = CampaignState.treasury_sm
	var old_garrison: int = int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0))
	CampaignState.kingdom_sim.fief_ledgers[KEEP_ID] = {
		"loyalty": 72.0,
		"prosperity": 64.0,
		"security": 74.0,
		"food": 80.0,
		"project_id": "",
		"days_left": 0,
		"built": []
	}
	CampaignState.treasury_sm = 5000

	var screen: Control = DOSSIER_SCRIPT.new() as Control
	add_child(screen)
	var picker: OptionButton = screen.get("_project_picker") as OptionButton
	var project_index: int = -1
	for index: int in range(picker.item_count):
		if str(picker.get_item_metadata(index)) == "curtain_walls":
			project_index = index
			break
	assert_gte(project_index, 0, "Reinforced Curtain Walls must exist in the live KingdomSim project catalogue")
	picker.select(project_index)
	screen.call("_refresh_project_controls")

	var project_button: Button = screen.get("_btn_project") as Button
	assert_false(project_button.disabled, "A valid project with sufficient treasury must be actionable")
	project_button.pressed.emit()
	var active_fief: Dictionary = CampaignState.kingdom_sim.fief_ledgers[KEEP_ID] as Dictionary
	assert_eq(str(active_fief.get("project_id", "")), "curtain_walls")
	assert_eq(int(active_fief.get("days_left", 0)), 14)
	assert_eq(CampaignState.treasury_sm, 3200, "Commissioning must debit the live treasury exactly once")

	var fortify_button: Button = screen.get("_btn_fortify") as Button
	assert_false(fortify_button.disabled, "Watchworks must be actionable with at least 900 SM")
	fortify_button.pressed.emit()
	assert_eq(int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0)), old_garrison, "The first press must only stage a confirmation")
	assert_eq(CampaignState.treasury_sm, 3200, "The first press must not spend treasury")
	assert_eq(fortify_button.text, "CONFIRM · 900 SM")
	var cancel_button: Button = screen.get("_btn_fortify_cancel") as Button
	assert_true(cancel_button.visible, "A safe cancel action must appear before the cost is applied")
	fortify_button.pressed.emit()
	var new_garrison: int = int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0))
	assert_eq(new_garrison, old_garrison + 40, "Watchworks action must increase only the Keep's recorded garrison by 40")
	assert_eq(CampaignState.treasury_sm, 2300, "Watchworks must debit 900 SM")

	var saved: Dictionary = CampaignState.serialize_state()
	var saved_garrisons: Dictionary = saved.get("settlement_garrisons", {}) as Dictionary
	assert_eq(int(saved_garrisons.get(KEEP_ID, -1)), old_garrison + 40, "v7 saves must carry the live Keep garrison value")

	var expanded_result: Dictionary = {"value": false}
	screen.connect("expanded_requested", func(on: bool) -> void: expanded_result["value"] = on)
	var expand_button: Button = screen.get("_btn_expand") as Button
	expand_button.pressed.emit()
	assert_true(bool(expanded_result["value"]), "Dossier expansion control must request full-screen mode")

	assert_true(CampaignState.deserialize_state(snapshot), "The test must restore its complete campaign snapshot")
	assert_eq(CampaignState.treasury_sm, old_treasury)
	assert_eq(int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0)), old_garrison, "Loading a save must restore the recorded Keep garrison")
	screen.queue_free()
	await get_tree().process_frame
	assert_no_new_orphans("Fortification dossier actions and save/load must leave zero orphan nodes")

func test_watchworks_cancel_leaves_campaign_unchanged() -> void:
	var old_treasury: int = CampaignState.treasury_sm
	var old_garrison: int = int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0))
	var screen: Control = DOSSIER_SCRIPT.new() as Control
	add_child(screen)
	var fortify_button: Button = screen.get("_btn_fortify") as Button
	fortify_button.pressed.emit()
	var cancel_button: Button = screen.get("_btn_fortify_cancel") as Button
	assert_true(cancel_button.visible)
	cancel_button.pressed.emit()
	assert_false(cancel_button.visible)
	assert_eq(CampaignState.treasury_sm, old_treasury)
	assert_eq(int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0)), old_garrison)
	screen.queue_free()
	await get_tree().process_frame
	assert_no_new_orphans("Cancelled watchworks order must leave zero orphan nodes")

func test_pre_extension_v7_save_restores_authored_garrison_values() -> void:
	var old_style_save: Dictionary = CampaignState.serialize_state()
	old_style_save.erase("settlement_garrisons")
	var authored_garrison: int = int(((Vault.settlements_by_id[KEEP_ID]) as Dictionary).get("garrison", 0))
	var old_treasury: int = CampaignState.treasury_sm
	CampaignState.treasury_sm = maxi(old_treasury, 900)
	CampaignState.fortify_settlement(KEEP_ID)
	assert_eq(int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0)), authored_garrison + 40)
	assert_true(CampaignState.deserialize_state(old_style_save), "Older v7 snapshot must still load")
	assert_eq(
		int((Vault.settlements_by_id[KEEP_ID] as Dictionary).get("garrison", 0)),
		authored_garrison,
		"Older v7 saves without a garrison field must restore the authored location baseline"
	)
	CampaignState.treasury_sm = old_treasury

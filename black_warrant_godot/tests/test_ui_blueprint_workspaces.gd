extends GutTest
## Native Godot UI Blueprint regression coverage: 11 states, F9 verifier, Council, Scheme, Military and succession-safe routing.

const STATE_MACHINE_SCRIPT: Script = preload("res://src/ui/campaign_ui_state_machine.gd")
const UI_TESTER_SCRIPT: Script = preload("res://ui/components/ui_state_tester.gd")
const COUNCIL_SCRIPT: Script = preload("res://ui/screens/council_court_drawer.gd")
const MILITARY_SCRIPT: Script = preload("res://ui/screens/military_war_screen.gd")
const SCHEME_SCRIPT: Script = preload("res://ui/screens/scheme_workspace.gd")

var _backup_state: Dictionary = {}

func before_each() -> void:
	_backup_state = CampaignState.serialize_state()

func after_each() -> void:
	if not _backup_state.is_empty():
		CampaignState.deserialize_state(_backup_state)

func test_state_machine_enforces_all_eleven_states_and_safe_unwind() -> void:
	var machine: CampaignUIStateMachine = STATE_MACHINE_SCRIPT.new() as CampaignUIStateMachine
	assert_eq(machine.STATE_IDS.size(), 11, "The controller must expose the eleven blueprint states.")
	for state_id: String in machine.STATE_IDS:
		assert_true(machine.STATE_IDS.has(state_id), "State registry must contain %s." % state_id)

	assert_false(machine.transition("unknown_state"), "Unknown UI routes must be rejected.")
	assert_true(machine.transition("character", "character_dossier"))
	assert_eq(machine.current_state, "character")
	assert_true(machine.transition("confirm", "succession_confirmation"))
	assert_true(machine.is_blocking())
	assert_true(machine.can_escape(), "A confirmation can always be cancelled.")
	assert_true(machine.cancel_confirmation())
	assert_eq(machine.current_state, "character", "Cancel must return to the state which opened confirmation.")

	assert_true(machine.transition("event", "campaign_dispatch", {"allow_defer": false}))
	assert_false(machine.can_escape(), "Mandatory campaign dispatches block Escape.")
	assert_false(machine.return_to_previous(), "Mandatory events cannot be silently dismissed.")
	assert_true(machine.resolve_event(), "A campaign event resolves only through its explicit choice handler.")
	assert_eq(machine.current_state, "character")

	assert_true(machine.transition("loading", "save_restore"))
	assert_false(machine.can_escape(), "Loading is not dismissible.")
	assert_false(machine.return_to_previous(), "Loading cannot be cancelled by Escape.")
	assert_true(machine.complete_loading("realm"))
	assert_eq(machine.current_state, "realm")
	assert_eq(machine.history_size(), 0, "A completed loading transition must consume its stored return frame.")
	assert_no_new_orphans("The state controller is RefCounted and creates no orphan scene nodes.")

func test_f9_verifier_exposes_all_eleven_live_preview_routes() -> void:
	var tester: UIStateTester = UI_TESTER_SCRIPT.new() as UIStateTester
	add_child(tester)
	var buttons: Dictionary = tester.get("_buttons") as Dictionary
	assert_eq(buttons.size(), 11, "The F9 bar must expose one real button for every registered UI state.")
	for state_id: String in CampaignUIStateMachine.STATE_IDS:
		assert_true(buttons.has(state_id), "F9 must expose %s." % state_id)
	tester.set_active_state("war")
	assert_true((buttons["war"] as Button).disabled, "Current state is visibly active in the verifier.")
	assert_false((buttons["realm"] as Button).disabled)
	tester.queue_free()
	await get_tree().process_frame
	assert_no_new_orphans("F9 verifier teardown must leave zero orphan nodes.")

func test_council_drawer_uses_six_canonical_people_and_live_progress() -> void:
	var screen: CouncilCourtDrawer = COUNCIL_SCRIPT.new() as CouncilCourtDrawer
	add_child(screen)
	var cards: Dictionary = screen.get("_cards") as Dictionary
	var rings: Dictionary = screen.get("_rings") as Dictionary
	assert_eq(cards.size(), 6, "Council drawer must render exactly the six established canonical office holders.")
	assert_eq(rings.size(), 6, "Each canonical office card must contain a live task progress ring.")
	assert_true(cards.has("aliya_jamiyeva"))
	assert_true(cards.has("cedric_ravenshield"))
	assert_true(cards.has("korvin_varga"))
	assert_true(cards.has("edran_thalen"))
	assert_true(cards.has("alistair_penrose"))
	assert_true(cards.has("torren_reed"))

	var original_active: int = CampaignState.black_banner_active
	CampaignState.black_banner_active = 500
	CampaignState.state_changed.emit()
	var banner_ring: TaskProgressRing = rings["cedric_ravenshield"] as TaskProgressRing
	assert_almost_eq(banner_ring.progress, 0.5, 0.01, "Marshal progress must read the live 200/1000 Black Banner ledger.")

	var captured: Dictionary = {"character": "", "task": ""}
	screen.task_requested.connect(func(cid: String, task_id: String) -> void:
		captured["character"] = cid
		captured["task"] = task_id
	)
	var cedric_card: PanelContainer = cards["cedric_ravenshield"] as PanelContainer
	var card_body: VBoxContainer = cedric_card.get_child(0) as VBoxContainer
	var action_row: HBoxContainer = card_body.get_child(2) as HBoxContainer
	var duty_button: Button = action_row.get_child(1) as Button
	duty_button.pressed.emit()
	assert_eq(str(captured["character"]), "cedric_ravenshield")
	assert_eq(str(captured["task"]), "banner", "The Marshal's duty action must open the actual Banner command workspace.")

	CampaignState.black_banner_active = original_active
	CampaignState.state_changed.emit()
	screen.queue_free()
	await get_tree().process_frame
	assert_no_new_orphans("Council drawer and its character portraits must tear down without orphans.")

func test_military_screen_executes_real_campaign_actions_without_force_pool_conflation() -> void:
	var old_treasury: int = CampaignState.treasury_sm
	var old_banner: int = CampaignState.black_banner_active
	var old_wardens: int = CampaignState.domain_wardens
	var screen: MilitaryWarScreen = MILITARY_SCRIPT.new() as MilitaryWarScreen
	add_child(screen)

	var force_values: Dictionary = screen.get("_force_values") as Dictionary
	assert_eq((force_values["banner"] as Label).text, "%s / %s" % [UITokens.format_int(old_banner), UITokens.format_int(CampaignState.black_banner_sworn)])
	assert_eq((force_values["wardens"] as Label).text, "%s · 31 STATIONS" % UITokens.format_int(old_wardens))

	var muster: Button = screen.get("_btn_muster") as Button
	assert_false(muster.disabled, "The real 700 SM muster is available from the Day-1 origin.")
	muster.pressed.emit()
	assert_eq(CampaignState.black_banner_active, mini(CampaignState.black_banner_sworn, old_banner + 30))
	assert_eq(CampaignState.treasury_sm, old_treasury - 700)

	var academy: Button = screen.get("_btn_academy") as Button
	var before_academy_treasury: int = CampaignState.treasury_sm
	academy.pressed.emit()
	assert_eq(CampaignState.treasury_sm, before_academy_treasury - 550, "Academy drill must use the existing 550 SM campaign action.")

	var watch: Button = screen.get("_btn_watch") as Button
	var before_watch_treasury: int = CampaignState.treasury_sm
	watch.pressed.emit()
	assert_eq(CampaignState.treasury_sm, before_watch_treasury - 650, "Watch reinforcement must use the existing 650 SM campaign action.")

	var summon: Button = screen.get("_btn_summon") as Button
	assert_false(summon.disabled, "The real multi-party field army action must be enabled when influence is sufficient.")
	summon.pressed.emit()
	assert_true(bool(CampaignState.army_cohesion_sim.get("active")))
	assert_eq(int(CampaignState.army_cohesion_sim.call("get_total_strength")), CampaignState.black_banner_active + 85 + 64)

	var boost: Button = screen.get("_btn_boost") as Button
	CampaignState.army_cohesion_sim.set("cohesion", 50.0)
	CampaignState.army_cohesion_sim.set("cohesion", 50.0)
	var before_cohesion: float = float(CampaignState.army_cohesion_sim.get("cohesion"))
	boost.pressed.emit()
	assert_gt(float(CampaignState.army_cohesion_sim.get("cohesion")), before_cohesion)

	var disband: Button = screen.get("_btn_disband") as Button
	disband.pressed.emit()
	assert_false(bool(CampaignState.army_cohesion_sim.get("active")))
	assert_eq(CampaignState.domain_wardens, old_wardens, "Domain Wardens remain a separate 700-person security establishment.")

	screen.queue_free()
	await get_tree().process_frame
	assert_true(CampaignState.deserialize_state(_backup_state), "Every test restores its complete campaign save.")
	assert_eq(CampaignState.treasury_sm, old_treasury)
	assert_eq(CampaignState.black_banner_active, old_banner)
	assert_no_new_orphans("Military workspace teardown must leave zero orphan nodes.")

func test_scheme_sways_elector_with_formal_envoy_and_reads_epistemic_evidence() -> void:
	var screen: SchemeWorkspace = SCHEME_SCRIPT.new() as SchemeWorkspace
	add_child(screen)
	var evidence_view: RichTextLabel = screen.get("_evidence_view") as RichTextLabel
	assert_string_contains(evidence_view.text, "VERIFIED FACTS")
	assert_string_contains(evidence_view.text, "UNVERIFIED RUMOURS")

	var picker: OptionButton = screen.get("_elector_picker") as OptionButton
	assert_gt(picker.item_count, 0, "The scheme workspace reads the seven canonical Electoral offices.")
	var elector_id: String = str(picker.get_item_metadata(0))
	var original_standing: int = int((CampaignState.elector_standings[elector_id] as Dictionary).get("standing", 0))
	var original_treasury: int = CampaignState.treasury_sm
	var operation: OptionButton = screen.get("_operation_picker") as OptionButton
	operation.select(0)
	screen.call("_refresh")
	var execute: Button = screen.get("_btn_execute") as Button
	assert_false(execute.disabled, "Formal envoy is actionable when standing is not already pledged and funds are sufficient.")
	execute.pressed.emit()
	assert_eq(CampaignState.treasury_sm, original_treasury - 800, "Envoy action must debit the live 800 SM cost.")
	assert_eq(int((CampaignState.elector_standings[elector_id] as Dictionary).get("standing", 0)), original_standing + 14)

	screen.queue_free()
	await get_tree().process_frame
	assert_true(CampaignState.deserialize_state(_backup_state))
	assert_eq(CampaignState.treasury_sm, original_treasury)
	assert_no_new_orphans("Scheme workspace teardown must leave zero orphan nodes.")

extends Node
## CampaignState — Modular Strangler-Fig Facade for Grounded Day-1 Grand Strategy Simulation (Eldar Garamov 99/100 Canon).
## Core logic & archived pre-opening story modules live in res://src/core/campaign_modules/.

const _SaveCodec := preload("res://src/core/campaign_modules/save_codec_v7.gd")
const _Chronicle := preload("res://src/core/campaign_modules/chronicle_ledger.gd")
const _Diplomacy := preload("res://src/core/campaign_modules/diplomacy_treaties.gd")
const _ElectoralCouncil := preload("res://src/core/campaign_modules/electoral_council.gd")
const _Domain := preload("res://src/core/campaign_modules/domain_deep_reach.gd")
const _DailyTick := preload("res://src/core/campaign_modules/sandbox_daily_tick.gd")
const _DispatchRouter := preload("res://src/core/campaign_modules/story_dispatch_router.gd")
const _ParleyOffline := preload("res://src/core/campaign_modules/parley_offline.gd")
const _ParleyArchive := preload("res://src/core/campaign_modules/parley_archive_replies.gd")
const _ParleyJurisdiction := preload("res://src/core/campaign_modules/parley_jurisdictions.gd")
const _ArmyCohesion := preload("res://src/world_sim/army_cohesion_sim.gd")
const _ModifierStack := preload("res://src/sim_kernel/modifier_stack.gd")
const _TriggerEffectEngine := preload("res://src/sim_kernel/trigger_effect_engine.gd")
const _OnActionBus := preload("res://src/sim_kernel/on_action_bus.gd")
const _SimulationClock := preload("res://src/sim_kernel/simulation_clock.gd")

const _StoryEighth := preload("res://src/core/campaign_modules/story_eighth_measure.gd")
const _StoryAliya := preload("res://src/core/campaign_modules/story_aliya_salt_mire.gd")
const _StorySanctuary := preload("res://src/core/campaign_modules/story_sanctuary_cold_war.gd")
const _StorySilverThaw := preload("res://src/core/campaign_modules/story_silver_thaw.gd")
const _StorySixChar := preload("res://src/core/campaign_modules/story_six_character_cycle.gd")
const _StoryBroken := preload("res://src/core/campaign_modules/story_winter_broken_measures.gd")
const _StoryFiveAcc := preload("res://src/core/campaign_modules/story_five_accounts.gd")
const _StoryThreeSeal := preload("res://src/core/campaign_modules/story_three_seal_crisis.gd")
const _StoryValedorn := preload("res://src/core/campaign_modules/story_valedorn_rivalry.gd")
const _StoryFourLedgers := preload("res://src/core/campaign_modules/story_four_ledgers.gd")
const _StoryWeirFord := preload("res://src/core/campaign_modules/story_weir_ford.gd")
const _StoryBlackStairA := preload("res://src/core/campaign_modules/story_black_stair_a.gd")
const _StoryBlackStairB := preload("res://src/core/campaign_modules/story_black_stair_b.gd")
const _StoryHalvar := preload("res://src/core/campaign_modules/story_halvar_reckoning.gd")
const _StoryCassian := preload("res://src/core/campaign_modules/story_cassian_inquiry.gd")
const _StoryNorthern := preload("res://src/core/campaign_modules/story_northern_frontier.gd")
const _FamilyStory := preload("res://src/core/campaign_modules/garamov_family_campaign.gd")

const _TenCharMeta := preload("res://src/core/campaign_modules/ten_char_meta.gd")
const _TenCharCatalogA := preload("res://src/core/campaign_modules/ten_char_catalog_a.gd")
const _TenCharCatalogB := preload("res://src/core/campaign_modules/ten_char_catalog_b.gd")
const _NineLivesCatalogA := preload("res://src/core/campaign_modules/nine_lives_catalog_a.gd")
const _NineLivesCatalogB := preload("res://src/core/campaign_modules/nine_lives_catalog_b.gd")
const _TenCharRuntime := preload("res://src/core/campaign_modules/ten_char_runtime.gd")

signal state_changed
signal chronicle_logged(entry: String)
signal march_started(target_settlement_id: String)
signal battle_requested(scenario_id: String, enemy_name: String, settlement_id: String)
signal dispatch_offered(dispatch: Dictionary)
signal encounter_triggered(party: Dictionary)

# Public canon & schema constants (referenced directly by callers and GUT suites).
const SAVE_VERSION: int = 7
const CAMPAIGN_STORY_BOUNDARY_DAY: int = 1
const HALVAR_RECKONING_FIRST_DAY: int = 15
const HALVAR_RECKONING_STAGE_COUNT: int = 7
const HALVAR_UNPARDONED_TOTAL: int = 15
const EIGHTH_MEASURE_FIRST_DAY: int = 33
const EIGHTH_MEASURE_STAGE_COUNT: int = 2
const ALIYA_SALT_MIRE_FIRST_DAY: int = 183
const VALEDORN_RIVALRY_FIRST_DAY: int = 36
const FOUR_LEDGERS_FIRST_DAY: int = 82
const FOUR_LEDGERS_STAGE_COUNT: int = 3
const WEIR_FORD_FIRST_DAY: int = 108
const WEIR_FORD_STAGE_COUNT: int = 3
const SANCTUARY_COLD_WAR_FIRST_DAY: int = 116
const SANCTUARY_COLD_WAR_STAGE_COUNT: int = 3
const SILVER_THAW_FIRST_DAY: int = 18
const SILVER_THAW_STAGE_COUNT: int = 3
const SIX_CHARACTER_CYCLE_FIRST_DAY: int = 36
const SIX_CHARACTER_CYCLE_STAGE_COUNT: int = 6
const THREE_SEAL_CRISIS_FIRST_DAY: int = 161
const THREE_SEAL_CRISIS_STAGE_COUNT: int = 3
const WINTER_BROKEN_MEASURES_FIRST_DAY: int = 66
const WINTER_BROKEN_MEASURES_STAGE_COUNT: int = 5
const FIVE_ACCOUNTS_FIRST_DAY: int = 380
const FIVE_ACCOUNTS_STAGE_COUNT: int = 5
const FIVE_ACCOUNTS_INTERVAL_DAYS: int = 5
const BLACK_STAIR_RIVALRY_FIRST_DAY: int = 60
const BLACK_STAIR_RIVALRY_STAGE_COUNT: int = 12

const CASSIAN_EVIDENCE_PROVENANCE: Dictionary = _StoryCassian.CASSIAN_EVIDENCE_PROVENANCE
const CASSIAN_EVIDENCE_CONFIDENCE: Dictionary = _StoryCassian.CASSIAN_EVIDENCE_CONFIDENCE

var campaign_day: int = 1
var hour_of_day: int = 6
var season: String = "Late Autumn"
var is_winter: bool = false
var winter_blend: float = 0.25
var speed: int = 0 # 0 = Paused, 1 = 1x, 2 = 2x, 3 = 3x
var _accum: float = 0.0

var treasury_sm: int = 38500
var winter_grain_t: int = 1900
var black_banner_active: int = 200
var black_banner_sworn: int = 1000
var domain_wardens: int = 700
var electors_pledged: int = 0
var electors_required: int = 4
var electors_total: int = 7
var high_throne_status: String = "contested"

var player_location_id: String = "blackthorne_keep"
var march_target_id: String = ""
var march_progress: float = 0.0
var selected_settlement_id: String = "blackthorne_keep"

var elector_standings: Dictionary = {}

var deep_reach_survey_pct: Array = [78, 62, 44, 26, 12]
var winter_ledger_choice: String = ""
var winter_ledger_followup_resolved: bool = false
var cassian_inquiry: Dictionary = { "evidence": [], "offered_days": [] }
var rivalry_state: Dictionary = { "response": "" }
var northern_frontier: Dictionary = _StoryNorthern.default_state()
var garamov_family_campaign: Dictionary = _FamilyStory.default_state()
var valedorn_rivalry: Dictionary = { "stage": 0, "next_offer_day": 36, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "choice_history": [], "debt_ledger": [] }
var eighth_measure: Dictionary = { "stage": 0, "next_offer_day": 33, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "final_choice": "", "released_tonnes": 0, "status": "not_started", "choice_history": [] }
var aliya_salt_mire: Dictionary = { "stage": 0, "next_offer_day": 183, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "red_ford_choice": "", "final_choice": "", "source_quality": 0, "tally_quality": 0, "route_assessment": "not_examined", "status": "not_started", "choice_history": [] }
var sanctuary_cold_war: Dictionary = { "stage": 0, "next_offer_day": 116, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "intervention_choice": "", "final_choice": "", "status": "not_started", "choice_history": [], "obligation_ledger": [] }
var black_stair_rivalry: Dictionary = { "stage": 0, "next_offer_day": 60, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "choice_history": [], "debt_ledger": [], "mentor_disclosed": false, "status": "not_started" }
var four_ledgers_state: Dictionary = {
	"stage": 0, "next_offer_day": 82, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
	"manifest_path": "", "harbour_path": "", "settlement_path": "", "route_flow": 35,
	"cargo_pending_t": 640, "delivered_tonnes": 0, "status": "manifest_disputed",
	"choice_history": [], "obligation_ledger": []
}
var weir_ford_state: Dictionary = {
	"stage": 0, "next_offer_day": 108, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
	"opening_choice": "", "ford_choice": "", "final_choice": "",
	"river_evidence": 0, "ford_evidence": 0, "evidence_quality": 0,
	"status": "not_started", "choice_history": [], "obligation_ledger": []
}
var three_seal_crisis: Dictionary = { "stage": 0, "next_offer_day": 161, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "scope_choice": "", "final_choice": "", "status": "not_started", "choice_history": [], "obligation_ledger": [] }
var silver_thaw_state: Dictionary = { "stage": 0, "next_offer_day": 18, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "corridor_choice": "", "final_choice": "", "status": "not_started", "choice_history": [], "obligation_ledger": [] }
var six_character_cycle: Dictionary = {
	"stage": 0, "next_offer_day": SIX_CHARACTER_CYCLE_FIRST_DAY,
	"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
	"status": "not_started", "warden_identity_known": false,
	"choice_history": [], "obligation_ledger": []
}
var ten_character_story_state: Dictionary = {}
var five_accounts_state: Dictionary = { "stage": 0, "next_offer_day": 380, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "status": "not_started", "choice_history": [], "obligation_ledger": [] }
var winter_broken_measures: Dictionary = {
	"stage": 0, "next_offer_day": 66, "pending_stage": -1,
	"last_offer_day": 0, "last_resolved_day": 0,
	"opening_choice": "", "road_choice": "", "diplomacy_choice": "",
	"restitution_choice": "", "final_choice": "", "released_tonnes": 0,
	"status": "not_started", "choice_history": [], "obligation_ledger": []
}
var halvar_reckoning: Dictionary = {
	"started": false, "status": "not_started", "stage": 0, "next_offer_day": 15,
	"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
	"trail_quality": 0, "evidence_fragments": 0, "witness_safety": 0,
	"patron_pressure": 0, "source_exposure": 0, "support_level": 0,
	"band_total": 15, "band_fit": 15, "band_wounded": 0, "band_separated": 0, "band_dead": 0,
	"halvar_wounded": false, "harrow_alive": true, "harrow_condition": "uninjured",
	"warden_status": "concealed", "halvar_treatment": "untreated", "rovan_tension": 0,
	"path": "", "resolved_events": []
}
var chronicle: Array = [
	"Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch) — King Aldric III is dead. The High Throne of Valedorn stands vacant.",
	"Blackthorne Keep: 200 active central cadre of the 1,000 sworn Black Banner stand ready along the 565 km closed frontier.",
	"Korvin Varga reports all 5 Deep Reach engineering strata stable; zero registered surface entrances inside the surveyed 18,240 km² Domain; Widow's Notch remains sealed."
]

var strategy_engine: GrandStrategyEngine = GrandStrategyEngine.new()
var party_manager: CampaignPartyManager = CampaignPartyManager.new()
var economy_sim: EconomySim = EconomySim.new()
var smithing_sys: SmithingSystem = SmithingSystem.new()
var activities_sim: SettlementActivitiesSim = SettlementActivitiesSim.new()
var kingdom_sim: KingdomSim = KingdomSim.new()
var dynasty_mgr: DynastyManager = DynastyManager.new()
var siege_sim: SiegeEngineSim = SiegeEngineSim.new()
var army_cohesion_sim: RefCounted = _ArmyCohesion.new()
var grand_sim_state: Dictionary = {}
var modifier_stack: RefCounted = _ModifierStack.new()
var trigger_engine: RefCounted = _TriggerEffectEngine.new()
var on_action_bus: RefCounted = _OnActionBus.new()
var sim_clock: RefCounted = _SimulationClock.new()
var player_culture_id: String = "garam"
var active_march_path: Array[String] = []
var party_fatigue: float = 0.0
var party_follow_active: bool = false
var travel_gait: String = "Trot"
var polity_relations: Dictionary = {}
var character_trust: Dictionary = {}
var directed_relationships: Dictionary = {}
var epistemic_ledger: Dictionary = {}
var watch_station_readiness: int = 92
var academy_training_level: int = 1
var party_troops: Array[Dictionary] = []
var party_prisoners: Array[Dictionary] = []
var party_morale: int = 92
var last_battle_spoils: Dictionary = {}
var campaign_mode: String = "war_of_crowns_day1"
var world_parties_state: Array = []
var equipped_right_weapon: String = "wpn_garamov_longsword"
var equipped_left_weapon: String = "wpn_kite_shield"

var ai_http: HTTPRequest
var _env_keys: Dictionary = {}

# --- Lifecycle & Core Initialization ---
func _ready() -> void:
	ai_http = HTTPRequest.new()
	add_child(ai_http)
	_load_optional_env_keys()
	if elector_standings.is_empty():
		elector_standings = _ElectoralCouncil.default_records()
	_init_strategy_state()
	if ten_character_story_state.is_empty():
		ten_character_story_state = _default_ten_character_story_state()

func _init_strategy_state() -> void:
	if strategy_engine == null:
		strategy_engine = GrandStrategyEngine.new()
	if modifier_stack == null:
		modifier_stack = _ModifierStack.new()
	if trigger_engine == null:
		trigger_engine = _TriggerEffectEngine.new()
	if on_action_bus == null:
		on_action_bus = _OnActionBus.new()
	on_action_bus.set("trigger_engine", trigger_engine)
	if sim_clock == null:
		sim_clock = _SimulationClock.new()
	if economy_sim != null and economy_sim.markets.is_empty():
		economy_sim.initialize_markets(Vault.settlements)
	if kingdom_sim != null and kingdom_sim.fief_ledgers.is_empty():
		kingdom_sim.init_from_origin(CampaignOriginPresets.build_start_spec(CampaignOriginPresets.MODE_CANONICAL, "garam"))
	if polity_relations.is_empty():
		polity_relations = strategy_engine.create_initial_polity_relations(Vault.polities)
	if character_trust.is_empty():
		character_trust = strategy_engine.create_initial_character_trust()
	elif not character_trust.has("togrul_garamov"):
		character_trust["togrul_garamov"] = 100
	if directed_relationships.is_empty():
		directed_relationships = strategy_engine.create_initial_relationship_state()
	if epistemic_ledger.is_empty():
		epistemic_ledger = strategy_engine.create_initial_epistemic_ledger()
	elif not epistemic_ledger.has("togrul_garamov"):
		var initial_knowledge: Dictionary = strategy_engine.create_initial_epistemic_ledger()
		epistemic_ledger["togrul_garamov"] = (initial_knowledge.get("togrul_garamov", {}) as Dictionary).duplicate(true)
	strategy_engine.watch_station_readiness = watch_station_readiness
	if party_manager == null:
		party_manager = CampaignPartyManager.new()
	if party_manager.parties.is_empty():
		party_manager.initialize_default_parties(Vault.settlements_by_id, Vault.routes)
	if party_troops.is_empty():
		party_troops = TroopTreeDB.create_default_black_banner_roster()
		black_banner_active = TroopTreeDB.get_total_troop_count(party_troops)
	if party_prisoners.is_empty():
		party_prisoners = [{ "id": "ashen_conscript", "name": "Ashen Border Raider", "count": 3, "ransom_sm": 75 }]
	_apply_four_ledgers_route_flow()

func start_new_campaign_mode(mode: String, culture_id: String = "garam") -> void:
	ten_character_story_state = _default_ten_character_story_state()
	northern_frontier = _StoryNorthern.default_state()
	garamov_family_campaign = _FamilyStory.default_state()
	five_accounts_state = _default_five_accounts_state()
	var spec: Dictionary = CampaignOriginPresets.build_start_spec(mode, culture_id)
	campaign_mode = str(spec["mode"])
	player_culture_id = str(spec["culture_id"])
	treasury_sm = int(spec["treasury_sm"])
	winter_grain_t = int(spec["winter_grain_t"])
	black_banner_active = int(spec["black_banner_active"])
	black_banner_sworn = int(spec["black_banner_sworn"])
	electors_pledged = int(spec["electors_pledged"])
	elector_standings = _ElectoralCouncil.default_records()
	electors_pledged = _ElectoralCouncil.count_formal_recognitions(elector_standings)
	high_throne_status = "contested"
	var start_sid: String = str(spec["start_settlement"])
	if Vault.settlements_by_id.has(start_sid):
		player_location_id = start_sid
		selected_settlement_id = start_sid
	else:
		player_location_id = "blackthorne_keep"
		selected_settlement_id = "blackthorne_keep"
	march_target_id = ""
	march_progress = 0.0
	active_march_path.clear()
	if kingdom_sim != null:
		kingdom_sim.init_from_origin(spec)
	if dynasty_mgr != null:
		dynasty_mgr.reset_canonical()
	if economy_sim != null:
		economy_sim.initialize_markets(Vault.settlements)
	if army_cohesion_sim != null:
		army_cohesion_sim.call("dismiss_army")
	add_chronicle("Campaign Started (%s · %s)." % [
		"Unlanded Founder" if mode == CampaignOriginPresets.MODE_UNLANDED else "Canonical Chronicle",
		str(spec["culture_name"])
	])
	state_changed.emit()

func equip_forged_weapon(weapon_id: String) -> Dictionary:
	if smithing_sys == null:
		return {"ok": false, "reason": "no_smithing_system"}
	var res: Dictionary = smithing_sys.equip_forged(weapon_id)
	if bool(res.get("ok", false)):
		equipped_right_weapon = weapon_id
		Events.weapon_equipped.emit(weapon_id, "right")
		state_changed.emit()
	return res

func get_equipped_forged_weapon() -> Dictionary:
	return smithing_sys.get_equipped_forged() if smithing_sys != null else {}

func _load_optional_env_keys() -> void:
	var env_path: String = Vault.resolve_repo_asset(".env")
	if not FileAccess.file_exists(env_path):
		return
	var txt: String = FileAccess.get_file_as_string(env_path)
	for line: String in txt.split("\n"):
		var s: String = line.strip_edges()
		if s.is_empty() or s.begins_with("#") or not s.contains("="):
			continue
		var idx: int = s.find("=")
		var k: String = s.substr(0, idx).strip_edges()
		var v: String = s.substr(idx + 1).strip_edges().trim_prefix("\"").trim_suffix("\"")
		if not v.is_empty():
			_env_keys[k] = v

# --- Living World Tick & Daily Simulation ---
func _process(delta: float) -> void:
	if speed <= 0:
		return
	step_living_world(delta)

func step_sandbox_daily_ledgers() -> Dictionary:
	return _DailyTick.step_daily_ledgers(self)

func compute_travel_speed_mult() -> float:
	return _DailyTick.compute_travel_speed_mult(self)

func step_living_world(delta: float) -> void:
	if speed <= 0 or delta <= 0.0:
		return
	var dt_hours: float = delta * float(maxi(1, speed)) * 1.45
	if party_manager != null:
		var new_rumors: Array[String] = party_manager.step_parties(dt_hours, is_winter, campaign_day, Vault.settlements_by_id)
		for r_txt: String in new_rumors:
			add_chronicle(r_txt)
			if epistemic_ledger.has("eldar_garamov"):
				var eld_e: Dictionary = epistemic_ledger["eldar_garamov"] as Dictionary
				var rum_arr: Array = eld_e.get("rumors", []) as Array
				rum_arr.push_front(r_txt)
				if rum_arr.size() > 6:
					rum_arr.resize(6)
				eld_e["rumors"] = rum_arr
	if not march_target_id.is_empty():
		var spd_mult: float = compute_travel_speed_mult()
		travel_gait = "Gallop" if (speed >= 3 and spd_mult >= 0.85) else ("Canter" if speed == 2 else ("Walk" if spd_mult < 0.72 else "Trot"))
		march_progress = minf(1.0, march_progress + dt_hours * 0.16 * spd_mult)
		party_fatigue = clampf(party_fatigue + dt_hours * 1.15, 0.0, 100.0)
		if march_progress >= 1.0:
			_complete_current_march_hop()
	else:
		travel_gait = "Camp"
		party_fatigue = maxf(0.0, party_fatigue - dt_hours * 2.8)
	_accum += dt_hours
	if _accum >= 2.0:
		_accum -= 2.0
		_advance_hour()

func _complete_current_march_hop() -> void:
	var prev_loc: String = player_location_id
	player_location_id = march_target_id
	var hop_path: Array[String] = [prev_loc, player_location_id]
	var hop_km: int = strategy_engine.compute_route_distance_km(hop_path, Vault.settlements_by_id)
	var hop_grain: int = _compute_march_grain_cost(hop_km)
	winter_grain_t = maxi(0, winter_grain_t - hop_grain)
	if not active_march_path.is_empty() and active_march_path[0] == march_target_id:
		active_march_path.remove_at(0)
	var dest: Dictionary = Vault.settlements_by_id.get(player_location_id, {}) as Dictionary
	var dest_name: String = str(dest.get("name", player_location_id))
	if not active_march_path.is_empty():
		march_target_id = active_march_path[0]
		march_progress = 0.01
		var next_rec: Dictionary = Vault.settlements_by_id.get(march_target_id, {}) as Dictionary
		add_chronicle("Eldar & Mortuus passed %s (%d km · -%d t grain · %s), riding toward %s." % [
			dest_name, hop_km, hop_grain, travel_gait, str(next_rec.get("name", march_target_id))
		])
	else:
		add_chronicle("Eldar Garamov and the Black Banner arrived at %s (-%d t grain)." % [dest_name, hop_grain])
		march_target_id = ""
		march_progress = 0.0
		speed = 0
		AudioManager.play_sfx("wax-seal")
	state_changed.emit()

func _advance_hour() -> void:
	hour_of_day += 2
	if hour_of_day >= 24:
		hour_of_day = 0
		campaign_day += 1
		_on_new_day()
	state_changed.emit()

func resolve_world_encounter(party_id: String, action: String) -> void:
	_DailyTick.resolve_world_encounter(self, party_id, action)

func _on_new_day() -> void:
	_DailyTick.on_new_day(self)

func _offer_pre_campaign_story_dispatches() -> void:
	# All authored story chains conclude before Campaign Day 1 · 06:00.
	return

func _check_frontier_dispatches() -> void:
	_DailyTick.check_frontier_dispatches(self)

func _sanitize_northern_frontier_state(raw: Variant) -> Dictionary:
	return _StoryNorthern.sanitize_state(raw)

func _sanitize_garamov_family_campaign_state(raw: Variant) -> Dictionary:
	return _FamilyStory.sanitize_state(raw)

func _offer_northern_frontier_dispatch() -> void:
	_StoryNorthern.offer_next_dispatch(self)

func _advance_northern_ecology() -> void:
	_StoryNorthern.advance_ecology(self)

func _resolve_northern_frontier_choice(choice: Dictionary) -> void:
	_StoryNorthern.resolve_choice(self, choice)

func _offer_garamov_family_dispatch() -> void:
	_FamilyStory.offer_next_dispatch(self)

func _can_resolve_garamov_family_choice(choice: Dictionary) -> bool:
	return _FamilyStory.can_resolve_choice(self, choice)

func _resolve_garamov_family_choice(choice: Dictionary) -> void:
	_FamilyStory.resolve_choice(self, choice)

func _offer_iron_trinity_dispatch() -> void:
	_DailyTick.offer_iron_trinity_dispatch(self)

func _offer_odran_nhal_dispatch() -> void:
	_DailyTick.offer_odran_nhal_dispatch(self)

func set_speed(new_speed: int) -> void:
	speed = clampi(new_speed, 0, 3)
	state_changed.emit()

# --- Calendar & Chronicle ---
func get_date_label() -> String:
	return _Chronicle.get_date_label(campaign_day, season, hour_of_day)

func get_campaign_calendar_date() -> Dictionary:
	return _Chronicle.get_calendar_date(campaign_day, Vault.civilization_atlas.get("calendar", {}) as Dictionary)

func get_campaign_calendar_label() -> String:
	return _Chronicle.get_calendar_label(campaign_day, Vault.civilization_atlas.get("calendar", {}) as Dictionary)

func add_chronicle(entry: String) -> void:
	_Chronicle.append_entry(chronicle, campaign_day, hour_of_day, entry)
	chronicle_logged.emit(entry)

func _sanitize_complete_sentence(raw: String) -> String:
	return _Chronicle.sanitize_complete_sentence(raw)

# --- Diplomacy, Routes, Trust & Relationships ---
func _compute_march_grain_cost(distance_km: int) -> int:
	return _Diplomacy.compute_march_grain_cost(distance_km, is_winter, academy_training_level)

func get_route_preview(to_settlement_id: String) -> Dictionary:
	return _Diplomacy.get_route_preview(self, to_settlement_id)

func command_march_to(settlement_id: String) -> void:
	_Diplomacy.command_march_to(self, settlement_id)

func negotiate_treaty(polity_id: String, treaty_type: String) -> bool:
	return _Diplomacy.negotiate_treaty(self, polity_id, treaty_type)

func adjust_character_trust(char_id: String, delta: int, reason: String) -> void:
	_Diplomacy.adjust_character_trust(self, char_id, delta, reason)

func get_relationship_axis_value(source_id: String, target_id: String, axis: String) -> int:
	return _Diplomacy.get_relationship_axis_value(self, source_id, target_id, axis)

func adjust_relationship_axis(source_id: String, target_id: String, axis: String, delta: int, reason: String) -> int:
	return _Diplomacy.adjust_relationship_axis(self, source_id, target_id, axis, delta, reason)

func get_character_epistemic(char_id: String) -> Dictionary:
	if epistemic_ledger.is_empty():
		_init_strategy_state()
	return strategy_engine.get_character_epistemic(epistemic_ledger, char_id)

func get_character_trust(char_id: String) -> int:
	if char_id == "eldar_garamov" or char_id == "togrul_garamov":
		return 100
	if character_trust.is_empty():
		_init_strategy_state()
	return int(character_trust.get(char_id, 50))

func dispatch_elector_envoy(elector_id: String) -> void:
	_Diplomacy.dispatch_elector_envoy(self, elector_id)

func request_elector_recognition(elector_id: String) -> void:
	_Diplomacy.request_elector_recognition(self, elector_id)

func compute_daily_party_wages() -> int:
	return _Diplomacy.compute_daily_party_wages(self)

func compute_party_speed_breakdown() -> Dictionary:
	return _Diplomacy.compute_party_speed_breakdown(self)

# --- Domain Actions, Deep Reach, Troops & Battle Outcomes ---
func commission_academy_drill() -> bool:
	return _Domain.commission_academy_drill(self)

func reinforce_watch_stations() -> bool:
	return _Domain.reinforce_watch_stations(self)

func procure_winter_grain() -> void:
	_Domain.procure_winter_grain(self)

func levy_banner_cadre(settlement_name: String) -> void:
	_Domain.levy_banner_cadre(self, settlement_name)

func fortify_settlement(settlement_id: String) -> void:
	_Domain.fortify_settlement(self, settlement_id)

func fund_deep_reach_survey(stratum_idx: int) -> void:
	_Domain.fund_deep_reach_survey(self, stratum_idx)

func promote_troop(from_id: String, to_id: String, qty: int = 1) -> bool:
	return _Domain.promote_troop(self, from_id, to_id, qty)

func recruit_prisoner(prisoner_id: String) -> bool:
	return _Domain.recruit_prisoner(self, prisoner_id)

func ransom_prisoner(prisoner_id: String) -> int:
	return _Domain.ransom_prisoner(self, prisoner_id)

func apply_battle_outcome(victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int) -> void:
	_Domain.apply_battle_outcome(self, victory, enemy_name, friendly_losses, enemy_losses)

# --- Save Codec v7 ---
func serialize_state() -> Dictionary:
	return _SaveCodec.build_snapshot(self)

func deserialize_state(parsed: Dictionary) -> bool:
	return _SaveCodec.apply_snapshot(self, parsed)

func save_campaign() -> bool:
	if not _SaveCodec.write_save_file(serialize_state()):
		return false
	add_chronicle("Sovereign Chronicle sealed and saved (v%d)." % SAVE_VERSION)
	AudioManager.play_sfx("wax-seal")
	return true

func has_save() -> bool:
	return _SaveCodec.has_save_file()

func load_campaign() -> bool:
	var parsed: Dictionary = _SaveCodec.read_save_file()
	return false if parsed.is_empty() else deserialize_state(parsed)

# --- Dispatch Choice Router ---
func _is_retired_fixed_story_choice(choice: Dictionary) -> bool:
	return _DispatchRouter._is_retired_fixed_story_choice(choice)

func resolve_dispatch_choice(choice: Dictionary) -> void:
	_DispatchRouter.resolve_dispatch_choice(self, choice)

# --- Offline Parley & Archive Jurisdiction Notes ---
func generate_offline_parley_reply(character: Dictionary, player_line: String, topic_key: String = "") -> String:
	return _ParleyOffline.generate_offline_parley_reply(self, character, player_line, topic_key)

func get_character_jurisdiction(char_id: String) -> String:
	return _ParleyJurisdiction.get_character_jurisdiction(char_id)

func _winter_ledger_parley_note(char_id: String) -> String:
	return _ParleyJurisdiction._winter_ledger_parley_note(self, char_id)

func _custody_rivalry_parley_reply(character_id: String, question: String) -> String:
	return _ParleyArchive._custody_rivalry_parley_reply(character_id, question)

func _iron_trinity_parley_reply(character_id: String) -> String:
	return _ParleyArchive._iron_trinity_parley_reply(self, character_id)

func _odran_nhal_parley_reply() -> String:
	return _ParleyArchive._odran_nhal_parley_reply(self)

func _black_stair_followup_parley_reply(char_id: String) -> String:
	return _ParleyArchive._black_stair_followup_parley_reply(char_id)

func _black_stair_rivalry_parley_reply(char_id: String) -> String:
	return _ParleyArchive._black_stair_rivalry_parley_reply(self, char_id)

func _eighth_measure_parley_reply(char_id: String) -> String:
	return _ParleyArchive._eighth_measure_parley_reply(self, char_id)

func _sanctuary_cold_war_parley_reply(char_id: String) -> String:
	return _ParleyArchive._sanctuary_cold_war_parley_reply(self, char_id)

func _valedorn_rivalry_parley_reply(char_id: String) -> String:
	return _ParleyArchive._valedorn_rivalry_parley_reply(self, char_id)

func _four_ledgers_parley_reply(char_id: String) -> String:
	return _ParleyArchive._four_ledgers_parley_reply(self, char_id)

# --- Archived Pre-Opening Story Compatibility Delegates ---
func _default_eighth_measure_state() -> Dictionary:
	return _StoryEighth._default_eighth_measure_state()
func _sanitize_eighth_measure_state(raw: Variant) -> Dictionary:
	return _StoryEighth._sanitize_eighth_measure_state(self, raw)
func _eighth_measure_choice_at(stage: int) -> String:
	return _StoryEighth._eighth_measure_choice_at(self, stage)
func offer_eighth_measure_dispatch(force_reoffer: bool = false) -> void:
	_StoryEighth.offer_eighth_measure_dispatch(self, force_reoffer)
func _build_eighth_measure_dispatch(stage: int) -> Dictionary:
	return _StoryEighth._build_eighth_measure_dispatch(self, stage)
func _can_resolve_eighth_measure_choice(choice: Dictionary) -> bool:
	return _StoryEighth._can_resolve_eighth_measure_choice(self, choice)
func _resolve_eighth_measure_choice(choice: Dictionary) -> void:
	_StoryEighth._resolve_eighth_measure_choice(self, choice)

func _default_aliya_salt_mire_state() -> Dictionary:
	return _StoryAliya._default_aliya_salt_mire_state()
func _sanitize_aliya_salt_mire_state(raw: Variant) -> Dictionary:
	return _StoryAliya._sanitize_aliya_salt_mire_state(self, raw)
func _aliya_salt_mire_other_dispatch_pending() -> bool:
	return _StoryAliya._aliya_salt_mire_other_dispatch_pending(self)
func offer_aliya_salt_mire_dispatch(force_reoffer: bool = false) -> void:
	_StoryAliya.offer_aliya_salt_mire_dispatch(self, force_reoffer)
func _build_aliya_salt_mire_dispatch(stage: int) -> Dictionary:
	return _StoryAliya._build_aliya_salt_mire_dispatch(self, stage)
func _can_resolve_aliya_salt_mire_choice(choice: Dictionary) -> bool:
	return _StoryAliya._can_resolve_aliya_salt_mire_choice(self, choice)
func _resolve_aliya_salt_mire_choice(choice: Dictionary) -> void:
	_StoryAliya._resolve_aliya_salt_mire_choice(self, choice)
func _aliya_salt_mire_parley_reply(character_id: String) -> String:
	return _StoryAliya._aliya_salt_mire_parley_reply(character_id)

func _default_sanctuary_cold_war_state() -> Dictionary:
	return _StorySanctuary._default_sanctuary_cold_war_state()
func _sanitize_sanctuary_cold_war_state(raw: Variant) -> Dictionary:
	return _StorySanctuary._sanitize_sanctuary_cold_war_state(self, raw)
func offer_sanctuary_cold_war_dispatch(force_reoffer: bool = false) -> void:
	_StorySanctuary.offer_sanctuary_cold_war_dispatch(self, force_reoffer)
func _build_sanctuary_cold_war_dispatch(stage: int) -> Dictionary:
	return _StorySanctuary._build_sanctuary_cold_war_dispatch(self, stage)
func _can_resolve_sanctuary_cold_war_choice(choice: Dictionary) -> bool:
	return _StorySanctuary._can_resolve_sanctuary_cold_war_choice(self, choice)
func _resolve_sanctuary_cold_war_choice(choice: Dictionary) -> void:
	_StorySanctuary._resolve_sanctuary_cold_war_choice(self, choice)

func _default_silver_thaw_state() -> Dictionary:
	return _StorySilverThaw._default_silver_thaw_state()
func _sanitize_silver_thaw_state(raw: Variant) -> Dictionary:
	return _StorySilverThaw._sanitize_silver_thaw_state(self, raw)
func offer_silver_thaw_dispatch(force_reoffer: bool = false) -> void:
	_StorySilverThaw.offer_silver_thaw_dispatch(self, force_reoffer)
func _build_silver_thaw_dispatch(stage: int) -> Dictionary:
	return _StorySilverThaw._build_silver_thaw_dispatch(self, stage)
func _can_resolve_silver_thaw_choice(choice: Dictionary) -> bool:
	return _StorySilverThaw._can_resolve_silver_thaw_choice(self, choice)
func _resolve_silver_thaw_choice(choice: Dictionary) -> void:
	_StorySilverThaw._resolve_silver_thaw_choice(self, choice)

func _default_six_character_cycle_state() -> Dictionary:
	return _StorySixChar._default_six_character_cycle_state()
func _sanitize_six_character_cycle_state(raw: Variant) -> Dictionary:
	return _StorySixChar._sanitize_six_character_cycle_state(self, raw)
func offer_six_character_cycle_dispatch(force_reoffer: bool = false) -> void:
	_StorySixChar.offer_six_character_cycle_dispatch(self, force_reoffer)
func _build_six_character_cycle_dispatch(stage: int) -> Dictionary:
	return _StorySixChar._build_six_character_cycle_dispatch(self, stage)
func _can_resolve_six_character_cycle_choice(choice: Dictionary) -> bool:
	return _StorySixChar._can_resolve_six_character_cycle_choice(self, choice)
func _resolve_six_character_cycle_choice(choice: Dictionary) -> void:
	_StorySixChar._resolve_six_character_cycle_choice(self, choice)
func _six_character_cycle_parley_reply(char_id: String) -> String:
	return _StorySixChar._six_character_cycle_parley_reply(self, char_id)

func _default_winter_broken_measures_state() -> Dictionary:
	return _StoryBroken._default_winter_broken_measures_state()
func _sanitize_winter_broken_measures_state(raw: Variant) -> Dictionary:
	return _StoryBroken._sanitize_winter_broken_measures_state(self, raw)
func _winter_broken_measures_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String, sm_cost: int = 0, grain_cost: int = 0) -> Dictionary:
	return _StoryBroken._winter_broken_measures_choice(label, stage, choice_id, counterparty, obligation, note, sm_cost, grain_cost)
func offer_winter_broken_measures_dispatch(force_reoffer: bool = false) -> void:
	_StoryBroken.offer_winter_broken_measures_dispatch(self, force_reoffer)
func _build_winter_broken_measures_dispatch(stage: int) -> Dictionary:
	return _StoryBroken._build_winter_broken_measures_dispatch(self, stage)
func _can_resolve_winter_broken_measures_choice(choice: Dictionary) -> bool:
	return _StoryBroken._can_resolve_winter_broken_measures_choice(self, choice)
func _resolve_winter_broken_measures_choice(choice: Dictionary) -> void:
	_StoryBroken._resolve_winter_broken_measures_choice(self, choice)
func _winter_broken_measures_parley_reply(char_id: String) -> String:
	return _StoryBroken._winter_broken_measures_parley_reply(char_id)

func _default_five_accounts_state() -> Dictionary:
	return _StoryFiveAcc._default_five_accounts_state()
func _sanitize_five_accounts_state(raw: Variant) -> Dictionary:
	return _StoryFiveAcc._sanitize_five_accounts_state(self, raw)
func _five_accounts_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String, required_sm: int = 0) -> Dictionary:
	return _StoryFiveAcc._five_accounts_choice(label, stage, choice_id, counterparty, obligation, note, required_sm)
func _five_accounts_add_choice(choices: Array, choice: Dictionary) -> void:
	_StoryFiveAcc._five_accounts_add_choice(self, choices, choice)
func offer_five_accounts_dispatch() -> void:
	_StoryFiveAcc.offer_five_accounts_dispatch(self)
func _build_five_accounts_dispatch(stage: int) -> Dictionary:
	return _StoryFiveAcc._build_five_accounts_dispatch(self, stage)
func _can_resolve_five_accounts_choice(choice: Dictionary) -> bool:
	return _StoryFiveAcc._can_resolve_five_accounts_choice(self, choice)
func _resolve_five_accounts_choice(choice: Dictionary) -> void:
	_StoryFiveAcc._resolve_five_accounts_choice(self, choice)

func _default_three_seal_crisis_state() -> Dictionary:
	return _StoryThreeSeal._default_three_seal_crisis_state()
func _sanitize_three_seal_crisis_state(raw: Variant) -> Dictionary:
	return _StoryThreeSeal._sanitize_three_seal_crisis_state(self, raw)
func offer_three_seal_crisis_dispatch(force_reoffer: bool = false) -> void:
	_StoryThreeSeal.offer_three_seal_crisis_dispatch(self, force_reoffer)
func _three_seal_crisis_choice_at(stage: int) -> String:
	return _StoryThreeSeal._three_seal_crisis_choice_at(self, stage)
func _build_three_seal_crisis_dispatch(stage: int) -> Dictionary:
	return _StoryThreeSeal._build_three_seal_crisis_dispatch(self, stage)
func _can_resolve_three_seal_crisis_choice(choice: Dictionary) -> bool:
	return _StoryThreeSeal._can_resolve_three_seal_crisis_choice(self, choice)
func _resolve_three_seal_crisis_choice(choice: Dictionary) -> void:
	_StoryThreeSeal._resolve_three_seal_crisis_choice(self, choice)
func _three_seal_crisis_parley_reply(char_id: String) -> String:
	return _StoryThreeSeal._three_seal_crisis_parley_reply(self, char_id)

func _default_valedorn_rivalry_state() -> Dictionary:
	return _StoryValedorn._default_valedorn_rivalry_state()
func _sanitize_valedorn_rivalry_state(raw: Variant) -> Dictionary:
	return _StoryValedorn._sanitize_valedorn_rivalry_state(self, raw)
func _valedorn_rivalry_choice_at(stage: int) -> String:
	return _StoryValedorn._valedorn_rivalry_choice_at(self, stage)
func offer_valedorn_rivalry_dispatch(force_reoffer: bool = false) -> void:
	_StoryValedorn.offer_valedorn_rivalry_dispatch(self, force_reoffer)
func _build_valedorn_rivalry_dispatch(stage: int) -> Dictionary:
	return _StoryValedorn._build_valedorn_rivalry_dispatch(self, stage)
func _can_resolve_valedorn_rivalry_choice(choice: Dictionary) -> bool:
	return _StoryValedorn._can_resolve_valedorn_rivalry_choice(self, choice)
func _resolve_valedorn_rivalry_choice(choice: Dictionary) -> void:
	_StoryValedorn._resolve_valedorn_rivalry_choice(self, choice)

func _default_four_ledgers_state() -> Dictionary:
	return _StoryFourLedgers._default_four_ledgers_state()
func _sanitize_four_ledgers_state(raw: Variant) -> Dictionary:
	return _StoryFourLedgers._sanitize_four_ledgers_state(self, raw)
func offer_four_ledgers_dispatch(force_reoffer: bool = false) -> void:
	_StoryFourLedgers.offer_four_ledgers_dispatch(self, force_reoffer)
func _build_four_ledgers_dispatch(stage: int) -> Dictionary:
	return _StoryFourLedgers._build_four_ledgers_dispatch(self, stage)
func _can_resolve_four_ledgers_choice(choice: Dictionary) -> bool:
	return _StoryFourLedgers._can_resolve_four_ledgers_choice(self, choice)
func _resolve_four_ledgers_choice(choice: Dictionary) -> void:
	_StoryFourLedgers._resolve_four_ledgers_choice(self, choice)
func _apply_four_ledgers_route_flow() -> void:
	_StoryFourLedgers._apply_four_ledgers_route_flow(self)

func _default_weir_ford_state() -> Dictionary:
	return _StoryWeirFord._default_weir_ford_state()
func _sanitize_weir_ford_state(raw: Variant) -> Dictionary:
	return _StoryWeirFord._sanitize_weir_ford_state(self, raw)
func offer_weir_ford_dispatch(force_reoffer: bool = false) -> void:
	_StoryWeirFord.offer_weir_ford_dispatch(self, force_reoffer)
func _build_weir_ford_dispatch(stage: int) -> Dictionary:
	return _StoryWeirFord._build_weir_ford_dispatch(self, stage)
func _can_resolve_weir_ford_choice(choice: Dictionary) -> bool:
	return _StoryWeirFord._can_resolve_weir_ford_choice(self, choice)
func _resolve_weir_ford_choice(choice: Dictionary) -> void:
	_StoryWeirFord._resolve_weir_ford_choice(self, choice)

func _default_black_stair_rivalry_state() -> Dictionary:
	return _StoryBlackStairA._default_black_stair_rivalry_state()
func _sanitize_black_stair_rivalry_state(raw: Variant) -> Dictionary:
	return _StoryBlackStairA._sanitize_black_stair_rivalry_state(self, raw)
func _black_stair_rivalry_choice_at(stage: int) -> String:
	return _StoryBlackStairA._black_stair_rivalry_choice_at(self, stage)
func offer_black_stair_rivalry_dispatch(force_reoffer: bool = false) -> void:
	_StoryBlackStairA.offer_black_stair_rivalry_dispatch(self, force_reoffer)
func _build_black_stair_rivalry_dispatch(stage: int) -> Dictionary:
	return _StoryBlackStairB._build_black_stair_rivalry_dispatch(self, stage)
func _can_resolve_black_stair_rivalry_choice(choice: Dictionary) -> bool:
	return _StoryBlackStairA._can_resolve_black_stair_rivalry_choice(self, choice)
func _resolve_black_stair_rivalry_choice(choice: Dictionary) -> void:
	_StoryBlackStairA._resolve_black_stair_rivalry_choice(self, choice)

func _default_halvar_reckoning_state() -> Dictionary:
	return _StoryHalvar._default_halvar_reckoning_state()
func _sanitize_halvar_reckoning_state(raw: Variant) -> Dictionary:
	return _StoryHalvar._sanitize_halvar_reckoning_state(raw)
func get_halvar_reckoning_stage_name(stage: int) -> String:
	return _StoryHalvar.get_halvar_reckoning_stage_name(stage)
func offer_halvar_reckoning_dispatch(force_reoffer: bool = false) -> void:
	_StoryHalvar.offer_halvar_reckoning_dispatch(self, force_reoffer)
func _build_halvar_reckoning_dispatch(stage: int) -> Dictionary:
	return _StoryHalvar._build_halvar_reckoning_dispatch(self, stage)
func _can_resolve_halvar_reckoning_choice(choice: Dictionary) -> bool:
	return _StoryHalvar._can_resolve_halvar_reckoning_choice(self, choice)
func _reconcile_halvar_band_counts() -> void:
	_StoryHalvar._reconcile_halvar_band_counts(self)
func _sync_halvar_reckoning_party_state() -> void:
	_StoryHalvar._sync_halvar_reckoning_party_state(self)
func _apply_halvar_reckoning_effect(effect: String) -> void:
	_StoryHalvar._apply_halvar_reckoning_effect(self, effect)
func _resolve_halvar_reckoning_choice(choice: Dictionary) -> void:
	_StoryHalvar._resolve_halvar_reckoning_choice(self, choice)

func _offer_cassian_inquiry_dispatch() -> void:
	_StoryCassian._offer_cassian_inquiry_dispatch(self)
func _build_cassian_inquiry_choices() -> Array:
	return _StoryCassian._build_cassian_inquiry_choices(self)
func _get_verified_cassian_evidence() -> Array:
	return _StoryCassian._get_verified_cassian_evidence(self)
func cassian_inquiry_evidence_count() -> int:
	return _StoryCassian.cassian_inquiry_evidence_count(self)
func has_cassian_inquiry_access() -> bool:
	return _StoryCassian.has_cassian_inquiry_access(self)
func record_cassian_evidence(kind: String, provenance: String, confidence: float, verified: bool) -> bool:
	return _StoryCassian.record_cassian_evidence(self, kind, provenance, confidence, verified)
func get_cassian_confidential_summary() -> String:
	return _StoryCassian.get_cassian_confidential_summary(self)
func _cassian_inquiry_parley_reply() -> String:
	return _StoryCassian._cassian_inquiry_parley_reply(self)

func _ten_character_story_arc_ids() -> Array[String]:
	return _TenCharMeta._ten_character_story_arc_ids()
func _ten_character_story_first_day(arc_id: String) -> int:
	return _TenCharMeta._ten_character_story_first_day(arc_id)
func _ten_character_story_location(arc_id: String, stage: int) -> String:
	return _TenCharMeta._ten_character_story_location(arc_id, stage)
func _ten_character_story_prerequisite_met(arc_id: String) -> bool:
	return _TenCharMeta._ten_character_story_prerequisite_met(self, arc_id)
func _ten_character_story_choice(choice_id: String, label: String, cost_sm: int, holder: String, obligation: String, note: String) -> Dictionary:
	return _TenCharMeta._ten_character_story_choice(choice_id, label, cost_sm, holder, obligation, note)
func _ten_character_story_stage_data(arc_id: String, stage: int) -> Dictionary:
	var hit: Dictionary = _TenCharCatalogA.stage_data(self, arc_id, stage)
	if not hit.is_empty():
		return hit
	return _TenCharCatalogB.stage_data(self, arc_id, stage)
func _nine_lives_stage_data(arc_id: String, stage: int) -> Dictionary:
	var hit: Dictionary = _NineLivesCatalogA.stage_data(self, arc_id, stage)
	if not hit.is_empty():
		return hit
	return _NineLivesCatalogB.stage_data(self, arc_id, stage)
func _default_ten_character_story_state() -> Dictionary:
	return _TenCharRuntime._default_ten_character_story_state(self)
func _sanitize_ten_character_story_state(raw: Variant) -> Dictionary:
	return _TenCharRuntime._sanitize_ten_character_story_state(self, raw)
func _has_pending_ten_character_story() -> bool:
	return _TenCharRuntime._has_pending_ten_character_story(self)
func _ten_character_story_other_dispatch_pending() -> bool:
	return _TenCharRuntime._ten_character_story_other_dispatch_pending(self)
func _ten_character_story_prior_decision_context(arc_id: String, stage: int) -> String:
	return _TenCharRuntime._ten_character_story_prior_decision_context(self, arc_id, stage)
func _build_ten_character_story_dispatch(arc_id: String, stage: int) -> Dictionary:
	return _TenCharRuntime._build_ten_character_story_dispatch(self, arc_id, stage)
func offer_ten_character_story_dispatch() -> void:
	_TenCharRuntime.offer_ten_character_story_dispatch(self)
func _can_resolve_ten_character_story_choice(choice: Dictionary) -> bool:
	return _TenCharRuntime._can_resolve_ten_character_story_choice(self, choice)
func _resolve_ten_character_story_choice(choice: Dictionary) -> void:
	_TenCharRuntime._resolve_ten_character_story_choice(self, choice)

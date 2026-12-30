extends Node
## CampaignState — Grounded Day-1 Grand Strategy Simulation Core (Eldar Garamov 99/100 Canon).

signal state_changed
signal chronicle_logged(entry: String)
signal march_started(target_settlement_id: String)
signal battle_requested(scenario_id: String, enemy_name: String, settlement_id: String)
signal dispatch_offered(dispatch: Dictionary)
signal encounter_triggered(party: Dictionary)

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
var electors_pledged: int = 1
var electors_required: int = 4
var electors_total: int = 7

var player_location_id: String = "blackthorne_keep"
var march_target_id: String = ""
var march_progress: float = 0.0
var selected_settlement_id: String = "blackthorne_keep"

var elector_standings: Dictionary = {
	"garamov_domain": { "name": "House Garamov (Blackthorne)", "standing": 100, "pledged": true },
	"valedorn": { "name": "Queen Isolde Valemont", "standing": 58, "pledged": false },
	"garam": { "name": "King Rovan III of Garam", "standing": 52, "pledged": false },
	"veyrmark": { "name": "Duke Othmar of Veyrmark", "standing": 61, "pledged": false },
	"lumenhold": { "name": "Arch-Prelate Solon Vane", "standing": 49, "pledged": false },
	"marcher": { "name": "Voivode Dragomir Vukovic", "standing": 56, "pledged": false },
	"goldmere": { "name": "Lady Elsbeth Goldmere", "standing": 64, "pledged": false }
}

var deep_reach_survey_pct: Array = [78, 62, 44, 26, 12]
var winter_ledger_choice: String = "" # reweigh, reserve_order or hold; persisted Day 3 story branch.
var winter_ledger_followup_resolved: bool = false # Day 7 report/receipt has been processed.
var cassian_inquiry: Dictionary = { "evidence": [], "offered_days": [] } # Private, player-saved two-source inquiry; no default knowledge.
var rivalry_state: Dictionary = { "response": "" } # Additive, save-compatible result of the Day 13 Iron Trinity dispatch.
var valedorn_rivalry: Dictionary = { "stage": 0, "next_offer_day": 36, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "choice_history": [], "debt_ledger": [] } # Player-contingent multi-year Isolde–Maerwynn pressure; not a claimant relationship score.
var eighth_measure: Dictionary = { "stage": 0, "next_offer_day": 33, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "final_choice": "", "released_tonnes": 0, "status": "not_started", "choice_history": [] } # Aliya–Serella civil/archival story; friendship and jurisdictions remain independent.
var aliya_salt_mire: Dictionary = { "stage": 0, "next_offer_day": 183, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "red_ford_choice": "", "final_choice": "", "source_quality": 0, "tally_quality": 0, "route_assessment": "not_examined", "status": "not_started", "choice_history": [] } # Aliya–Eldar Salt-Mire custody inquiry; no verdict or relationship-score change.
var sanctuary_cold_war: Dictionary = { "stage": 0, "next_offer_day": 116, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "intervention_choice": "", "final_choice": "", "status": "not_started", "choice_history": [], "obligation_ledger": [] } # Aurelian–Halric personal cold war; no Court verdict, Church bloc, Elector vote or automatic relationship delta.
var black_stair_rivalry: Dictionary = { "stage": 0, "next_offer_day": 60, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "choice_history": [], "debt_ledger": [], "mentor_disclosed": false, "status": "not_started" } # Player-contingent Mahir–Lucien campaign; no troop, treaty, vote or relationship changes.
var four_ledgers_state: Dictionary = {
	"stage": 0, "next_offer_day": 82, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
	"manifest_path": "", "harbour_path": "", "settlement_path": "", "route_flow": 35,
	"cargo_pending_t": 640, "delivered_tonnes": 0, "status": "manifest_disputed",
	"choice_history": [], "obligation_ledger": []
} # Additive Day 82/88/95 Four Ledgers campaign state; four source ledgers remain distinct.
var weir_ford_state: Dictionary = {
	"stage": 0, "next_offer_day": 108, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
	"opening_choice": "", "ford_choice": "", "final_choice": "",
	"river_evidence": 0, "ford_evidence": 0, "evidence_quality": 0,
	"status": "not_started", "choice_history": [], "obligation_ledger": []
} # Additive Day 108+ water-record story; no hydrological, treaty, territorial or war state is inferred.
var three_seal_crisis: Dictionary = { "stage": 0, "next_offer_day": 161, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "scope_choice": "", "final_choice": "", "status": "not_started", "choice_history": [], "obligation_ledger": [] } # Three distinct current instruments; never the First Garamov Compact seals.
var silver_thaw_state: Dictionary = { "stage": 0, "next_offer_day": 18, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "opening_choice": "", "corridor_choice": "", "final_choice": "", "status": "not_started", "choice_history": [], "obligation_ledger": [] } # Darian–Eveline–Eldar family and correspondence arc; no succession or relationship-score change.
var six_character_cycle: Dictionary = {
	"stage": 0, "next_offer_day": SIX_CHARACTER_CYCLE_FIRST_DAY,
	"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
	"status": "not_started", "warden_identity_known": false,
	"choice_history": [], "obligation_ledger": []
}
var ten_character_story_state: Dictionary = {} # Saved, player-contingent stories for ten existing characters.
var five_accounts_state: Dictionary = { "stage": 0, "next_offer_day": 380, "pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0, "status": "not_started", "choice_history": [], "obligation_ledger": [] } # Five independent foreign cases; no shared conspiracy or automatic verdict.
var winter_broken_measures: Dictionary = {
	"stage": 0, "next_offer_day": 66, "pending_stage": -1,
	"last_offer_day": 0, "last_resolved_day": 0,
	"opening_choice": "", "road_choice": "", "diplomacy_choice": "",
	"restitution_choice": "", "final_choice": "", "released_tonnes": 0,
	"status": "not_started", "choice_history": [], "obligation_ledger": []
} # Five-stage eight-character winter restitution story; no new stock, route, unit or authority.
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
const CASSIAN_EVIDENCE_PROVENANCE: Dictionary = {
	"factor_account_ledger": "Merchant-factor original account ledger cross-checked against a separately retained notarial duplicate; four promissory notes and their 4,200 SM total match.",
	"carrier_correspondence_copy": "A carrier's separately retained dispatch copy was matched to the independent gate-stamp register and the dated receipt sequence."
}
const CASSIAN_EVIDENCE_CONFIDENCE: Dictionary = {
	"factor_account_ledger": 0.80,
	"carrier_correspondence_copy": 0.78
}
var chronicle: Array = [
	"Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch) — King Aldric III is dead. The High Throne of Valedorn stands vacant.",
	"Blackthorne Keep: 200 active central cadre of the 1,000 sworn Black Banner stand ready along the 565 km closed frontier.",
	"Korvin Varga reports all 5 Deep Reach engineering strata stable; zero registered surface entrances inside the surveyed 18,240 km² Domain; Widow's Notch remains sealed."
]

const _ArmyCohesion := preload("res://src/world_sim/army_cohesion_sim.gd")

var strategy_engine: GrandStrategyEngine = GrandStrategyEngine.new()
var party_manager: CampaignPartyManager = CampaignPartyManager.new()
var economy_sim: EconomySim = EconomySim.new()
var smithing_sys: SmithingSystem = SmithingSystem.new()
var activities_sim: SettlementActivitiesSim = SettlementActivitiesSim.new()
var kingdom_sim: KingdomSim = KingdomSim.new()
var dynasty_mgr: DynastyManager = DynastyManager.new()
var siege_sim: SiegeEngineSim = SiegeEngineSim.new()
var army_cohesion_sim: RefCounted = _ArmyCohesion.new()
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

var ai_http: HTTPRequest
var _env_keys: Dictionary = {}

func _ready() -> void:
	ai_http = HTTPRequest.new()
	add_child(ai_http)
	_load_optional_env_keys()
	_init_strategy_state()
	if ten_character_story_state.is_empty():
		ten_character_story_state = _default_ten_character_story_state()

func _init_strategy_state() -> void:
	if strategy_engine == null:
		strategy_engine = GrandStrategyEngine.new()
	if economy_sim != null and economy_sim.markets.is_empty():
		economy_sim.initialize_markets(Vault.settlements)
	if kingdom_sim != null and kingdom_sim.fief_ledgers.is_empty():
		kingdom_sim.init_from_origin(CampaignOriginPresets.build_start_spec(CampaignOriginPresets.MODE_CANONICAL, "garam"))
	if polity_relations.is_empty():
		polity_relations = strategy_engine.create_initial_polity_relations(Vault.polities)
	if character_trust.is_empty():
		character_trust = strategy_engine.create_initial_character_trust()
	elif not character_trust.has("togrul_garamov"):
		# Backward-compatible canon migration for saves created before the personal champion registry entry.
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
		party_troops = TroopTreeData.create_default_black_banner_roster()
		black_banner_active = TroopTreeData.get_total_troop_count(party_troops)
	if party_prisoners.is_empty():
		party_prisoners = [
			{ "id": "ashen_conscript", "name": "Ashen Border Raider", "count": 3, "ransom_sm": 75 }
		]
	_apply_four_ledgers_route_flow()

func start_new_campaign_mode(mode: String, culture_id: String = "garam") -> void:
	ten_character_story_state = _default_ten_character_story_state()
	five_accounts_state = _default_five_accounts_state()
	var spec: Dictionary = CampaignOriginPresets.build_start_spec(mode, culture_id)
	campaign_mode = str(spec["mode"])
	player_culture_id = str(spec["culture_id"])
	treasury_sm = int(spec["treasury_sm"])
	winter_grain_t = int(spec["winter_grain_t"])
	black_banner_active = int(spec["black_banner_active"])
	black_banner_sworn = int(spec["black_banner_sworn"])
	electors_pledged = int(spec["electors_pledged"])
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
	if smithing_sys == null:
		return {}
	return smithing_sys.get_equipped_forged()

func step_sandbox_daily_ledgers() -> Dictionary:
	var econ_res: Dictionary = economy_sim.step_daily_economy(is_winter) if economy_sim != null else {}
	var king_res: Dictionary = kingdom_sim.step_daily_kingdom() if kingdom_sim != null else {}
	var conflict_lines: Array = king_res.get("conflict_events", []) as Array
	for cl_v: Variant in conflict_lines:
		add_chronicle(str(cl_v))
	var army_res: Dictionary = army_cohesion_sim.call("step_daily_cohesion") as Dictionary if army_cohesion_sim != null else {}
	var alley_sm: int = activities_sim.step_daily_alley_income() if activities_sim != null else 0
	if smithing_sys != null:
		smithing_sys.rest_daily_stamina()
	var dyn_res: Dictionary = dynasty_mgr.step_calendar_days(1) if dynasty_mgr != null else {}
	var siege_res: Dictionary = siege_sim.step_siege_day() if (siege_sim != null and siege_sim.active) else {}
	var net_sm: int = int(econ_res.get("total_net_sm", 0)) + int(king_res.get("tax_income_sm", 0)) + int(king_res.get("mercenary_pay_sm", 0)) + alley_sm
	treasury_sm = maxi(0, treasury_sm + net_sm)
	return {
		"economy": econ_res,
		"kingdom": king_res,
		"army": army_res,
		"alley_sm": alley_sm,
		"dynasty": dyn_res,
		"siege": siege_res,
		"net_sm": net_sm
	}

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

func compute_travel_speed_mult() -> float:
	## Terrain, winter weather, road memory (contested corridors), and party fatigue govern mounted travel pace.
	var mult: float = 1.0
	if is_winter:
		mult *= 0.74
	if not march_target_id.is_empty() and party_manager != null and party_manager.is_road_contested(player_location_id, march_target_id):
		mult *= 0.80
	if party_fatigue > 65.0:
		mult *= 0.82
	if army_cohesion_sim != null:
		mult *= float(army_cohesion_sim.call("get_speed_penalty_mult"))
	return clampf(mult, 0.45, 1.25)

func _process(delta: float) -> void:
	if speed <= 0:
		return
	step_living_world(delta)

func step_living_world(delta: float) -> void:
	## Smooth frame-continuous campaign simulation: rides Mortuus smoothly along A* corridors, advances 18 AI parties & Epistemic rumors!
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
		speed = 0 # tactical Smart Pause on destination arrival!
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
	if party_manager == null:
		return
	var target: Dictionary = {}
	for p: Dictionary in party_manager.parties:
		if str(p.get("id", "")) == party_id:
			target = p
			break
	if target.is_empty():
		return
	var pname: String = str(target.get("name", "Road Party"))
	party_manager.set_party_cooldown(party_id, 14.0)
	match action:
		"escort_trade":
			if treasury_sm >= 450:
				treasury_sm -= 450
				winter_grain_t += 120
				add_chronicle("Black Banner escorted %s; acquired +120 t dry winter grain (-450 SM)." % pname)
			else:
				add_chronicle("Black Banner escorted %s safely through the pass." % pname)
			AudioManager.play_sfx("wax-seal")
		"intel":
			watch_station_readiness = mini(100, watch_station_readiness + 2)
			add_chronicle("Scoutmasters gathered fresh road intelligence from %s (Watch Readiness %d%%)." % [pname, watch_station_readiness])
			AudioManager.play_sfx("parchment-unfold")
		"parley_yield":
			treasury_sm += 320
			party_manager.remove_party(party_id)
			add_chronicle("%s yielded under Eldar Garamov's authority without bloodshed (+320 SM seized)." % pname)
			AudioManager.play_sfx("wax-seal")
		"evade":
			add_chronicle("Black Banner outriders broke contact with %s and held the road." % pname)
	state_changed.emit()

func _on_new_day() -> void:
	if polity_relations.is_empty():
		_init_strategy_state()
	# Season & Blackfrost climate progression
	if campaign_day >= 18:
		season = "Deep Winter (Blackfrost)"
		is_winter = true
		winter_blend = minf(1.0, 0.45 + float(campaign_day - 18) * 0.03)
	elif campaign_day >= 8:
		season = "Early Winter"
		is_winter = true
		winter_blend = 0.48
	else:
		season = "Late Autumn"
		is_winter = false
		winter_blend = 0.25

	# Grounded daily revenue, treaty yields & winter attrition
	var yields: Dictionary = strategy_engine.compute_daily_treaty_yields(polity_relations)
	treasury_sm = maxi(0, treasury_sm + 185 + int(yields.get("daily_sm", 0)))
	winter_grain_t = maxi(0, winter_grain_t + int(yields.get("daily_grain", 0)))

	var attrition: Dictionary = strategy_engine.evaluate_winter_attrition({
		"is_winter": is_winter,
		"winter_blend": winter_blend,
		"winter_grain_t": winter_grain_t,
		"watch_station_readiness": watch_station_readiness,
		"academy_training_level": academy_training_level,
		"non_aggression_count": int(yields.get("non_aggression_count", 0))
	})
	var daily_grain: int = int(attrition.get("grain_consumption_t", 18 if is_winter else 11))
	winter_grain_t = maxi(0, winter_grain_t - daily_grain)
	watch_station_readiness = clampi(int(attrition.get("next_readiness", watch_station_readiness)), 0, 100)
	strategy_engine.watch_station_readiness = watch_station_readiness
	var cold_losses: int = int(attrition.get("troop_attrition", 0))
	if cold_losses > 0:
		black_banner_active = maxi(40, black_banner_active - cold_losses)
	var attrition_note: String = str(attrition.get("summary", ""))
	if not attrition_note.is_empty():
		add_chronicle(attrition_note)

	# 13-Polity Living Realm Utility AI daily step
	var world_dispatches: Array[String] = strategy_engine.step_polities_daily(Vault.polities, {
		"campaign_day": campaign_day,
		"season": season,
		"is_winter": is_winter,
		"winter_blend": winter_blend,
		"treasury_sm": treasury_sm,
		"winter_grain_t": winter_grain_t,
		"electors_pledged": electors_pledged,
		"watch_station_readiness": watch_station_readiness,
		"academy_training_level": academy_training_level,
		"polity_relations": polity_relations
	})
	for d_line: String in world_dispatches:
		add_chronicle(d_line)

	# Daily grand sandbox ledgers (Economy, AI Caravans, Kingdom, AI Wars, Army Cohesion, Smithing, Dynasty, Siege)
	step_sandbox_daily_ledgers()

	# Ordinary player-driven campaign dispatches remain live after the opening.
	_check_frontier_dispatches()
	_offer_pre_campaign_story_dispatches()

func _offer_pre_campaign_story_dispatches() -> void:
	# All authored story chains conclude before Campaign Day 1 · 06:00.
	# Retain their state/builders for old-save compatibility and the archive,
	# but never schedule them in the playable campaign.
	return

func _check_frontier_dispatches() -> void:
	match campaign_day:
		2:
			speed = 0
			dispatch_offered.emit({
				"id": "frostgate_grain_audit",
				"title": "FROSTGATE GRANARY DISPATCH",
				"subtitle": "Campaign Day 2 · 31 Frontier Watch Stations",
				"body": "Frostgate Warden reports an unscheduled Goldmere sleigh caravan at the outer toll gate offering 260 tonnes of dry winter grain at frontier cost before the first snowstorm closes Greybridge.",
				"choices": [
					{ "label": "Seal Purchase (+260 t Grain · -900 SM)", "grain": 260, "sm": -900, "elector": "", "note": "Frostgate granaries reinforced by +260 t ahead of winter squalls." },
					{ "label": "Inspect & Levy Fair Toll (+380 SM)", "grain": 0, "sm": 380, "elector": "", "note": "Customs writ enforced along the northern pass (+380 SM)." }
				]
			})
		3:
			if winter_ledger_choice.is_empty():
				speed = 0
				dispatch_offered.emit({
					"id": "winter_ledger_variance",
					"title": "WINTER LEDGER · THE ELEVEN-SACK VARIANCE",
					"subtitle": "Campaign Day 3 · Blackthorne Keep · Provisional Store Account",
					"body": "Mathias Wrenford's handover roll and the physical granary tally differ by eleven sacks. Garran Holt has restricted the store passage for a witnessed recount. The discrepancy is real; its cause is not established. Hugh Fenmere's estate-yield estimate is not stock physically held at Blackthorne. Ysabet Marlowe alone authorizes treasury expenditure; Benedict Crownhall's Banner pay register records individual disbursements and cannot fund or validate household procurement. An order, payment, delivery and received stock remain separate facts.",
					"choices": [
						{ "label": "Commission an Independent Reweigh (-12 SM)", "sm": -12, "winter_ledger_choice": "reweigh", "trust_character": "mathias_wrenford", "trust_delta": 2, "trust_reason": "Authorized an independent check rather than treating a discrepancy as guilt.", "note": "The Eleven-Sack Variance: an independent reweigh was commissioned (-12 SM). The count remains provisional until the result is received; no theft finding was made." },
						{ "label": "Place a 2 t Reserve Order (-18 SM · Delivery Pending)", "sm": -18, "winter_ledger_choice": "reserve_order", "note": "The Eleven-Sack Variance: a 2 t reserve order was placed (-18 SM); delivery remains pending and no unreceived grain was added to stores." },
						{ "label": "Hold the Provisional Account (No Immediate Cost)", "sm": 0, "winter_ledger_choice": "hold", "note": "The Eleven-Sack Variance: the provisional account remains open without immediate expenditure or an accusation." }
					]
			})
		4:
			speed = 0
			dispatch_offered.emit({
				"id": "elector_envoy_goldmere",
				"title": "SEALED ENVOY FROM HOUSE GOLDMERE",
				"subtitle": "Campaign Day 4 · High Throne Succession",
				"body": "Lady Elsbeth Goldmere's courier arrives under banner of truce, requesting Eldar Garamov's sworn guarantee of winter river-barge safety in exchange for her Elector voice.",
				"choices": [
					{ "label": "Guarantee Escort (Goldmere +18 Standing · -500 SM)", "grain": 0, "sm": -500, "elector": "goldmere", "note": "House Garamov guaranteed Goldmere grain barges; Elector standing surged." },
					{ "label": "Offer Lawful Mutual Compact (+200 SM)", "grain": 0, "sm": 200, "elector": "", "note": "Eldar affirmed Second Compact trade parity without draining winter reserves." }
				]
			})
		5:
			# Retired pre-opening Cassian story trigger; preserve its evidence and archive data.
			pass
		6:
			speed = 0
			dispatch_offered.emit({
				"id": "deep_reach_seam",
				"title": "DEEP REACH ENGINEERING REPORT",
				"subtitle": "Campaign Day 6 · Korvin Varga's Writ",
				"body": "Master Engineer Korvin Varga confirms a clean ironvein seam in Stratum III beneath Blackthorne — zero surface breach inside the Domain, fully compliant with the Lawful Writ.",
				"choices": [
					{ "label": "Fund Reinforced Timbering (+12% Stratum III · -450 SM)", "grain": 0, "sm": -450, "stratum": 2, "note": "Korvin Varga shored Stratum III Ironvein seam cleanly (+12%)." },
					{ "label": "Seal & Log into Great Survey Archive (+450 SM)", "grain": 0, "sm": 450, "note": "Seam charted in the Great Survey Archive; surplus ore minted (+450 SM)." }
				]
			})

		7:
			if not winter_ledger_choice.is_empty() and not winter_ledger_followup_resolved:
				speed = 0
				match winter_ledger_choice:
					"reweigh":
						dispatch_offered.emit({
							"id": "winter_ledger_followup",
							"title": "WINTER LEDGER · INDEPENDENT COUNT RETURNED",
							"subtitle": "Campaign Day 7 · Blackthorne Keep · Witnessed Reweigh",
							"body": "The independent reweigh confirms that the physical count is eleven sacks below the earlier handover entry. The report establishes a variance, not its cause. No evidence identifies theft, spoilage or a responsible person. The original handover entry remains preserved beside the new count.",
							"choices": [
								{ "label": "Enter the Verified Count; Leave Cause Unresolved", "winter_ledger_followup_resolved": true, "note": "The independent count was entered beside the original handover. The eleven-sack variance is confirmed; its cause remains undetermined and no one is accused." }
							]
						})
					"reserve_order":
						dispatch_offered.emit({
							"id": "winter_ledger_followup",
							"title": "WINTER LEDGER · RESERVE DELIVERY RECEIVED",
							"subtitle": "Campaign Day 7 · Blackthorne Keep · Goods Received and Counted",
							"body": "The two-tonne reserve order arrives. Existing store hands count and inspect the delivery under Garran Holt's access procedure; Mathias Wrenford records the signed receipt. The order is now a physical delivery, not merely an authorization. Its receipt does not explain the earlier eleven-sack variance.",
							"choices": [
								{ "label": "Accept the Inspected Delivery (+2 t Grain)", "grain": 2, "winter_ledger_followup_resolved": true, "note": "The inspected two-tonne reserve delivery was received and added to the grain stores. The earlier eleven-sack variance remains a separate unresolved matter." }
							]
						})
					"hold":
						dispatch_offered.emit({
							"id": "winter_ledger_followup",
							"title": "WINTER LEDGER · PROVISIONAL ACCOUNT STILL OPEN",
							"subtitle": "Campaign Day 7 · Blackthorne Keep · No Independent Inspection",
							"body": "No independent reweigh or reserve purchase was authorized. The old and new entries remain unreconciled. The account can be kept provisionally open, but neither Mathias Wrenford nor Garran Holt can honestly certify a cause that has not been established.",
							"choices": [
								{ "label": "Keep the Discrepancy Provisional; Make No Accusation", "winter_ledger_followup_resolved": true, "note": "The eleven-sack variance remains unresolved in the provisional account. No expenditure, inventory adjustment or accusation was made." }
							]
						})
		8:
			# Retired pre-opening Cassian story trigger; preserve its evidence and archive data.
			pass
		9:
			speed = 0
			dispatch_offered.emit({
				"id": "household_empty_chair",
				"title": "THE EMPTY CHAIR · A QUESTION OF PRECEDENCE",
				"subtitle": "Campaign Day 9 · Blackthorne Keep · Receiving Room",
				"body": "A visiting household's mourning custom places its senior witness in the chair left empty beside the receiving table. Beatrice's printed precedence plan assigns that place to a younger representative. Ysoria notices that a verse copied onto the invitation has lost one word and now sounds like a boast rather than a statement of restraint. Nella has moved a damp cloak away from the vacant chair but has no authority to change the seating. The guest's intention is not yet known; neither a misquotation nor an empty place proves an insult.",
				"choices": [
					{ "label": "Ask Ysoria to Clarify the Custom Privately", "trust_character": "ysoria_vale", "trust_delta": 2, "trust_reason": "Sought cultural context before treating an uncertain sign as a deliberate slight.", "note": "Ysoria was asked to clarify the borrowed line privately. Its context was recorded as interpretation, not legal proof; Beatrice retains the formal seating decision and the guest's intention remains unconfirmed." },
					{ "label": "Have Beatrice Correct the Seating Openly", "trust_character": "beatrice_fenwick", "trust_delta": 2, "trust_reason": "Allowed the protocol officer to own and correct the public order rather than disguise an error.", "note": "Beatrice corrected the precedence order openly and accepted responsibility for the adjustment. The visitor remains free to accept or reject the explanation." },
					{ "label": "Leave the Chair Unassigned Until the Guest Confirms", "note": "The chair remained empty pending the guest's own explanation. The delay preserved uncertainty rather than turning a contested sign into an accusation." }
				]
			})
		10:
			speed = 0
			dispatch_offered.emit({
				"id": "household_missing_glove",
				"title": "THE MISSING GLOVE · MINUTES BEFORE THE BELL",
				"subtitle": "Campaign Day 10 · Blackthorne Keep · Inner Household",
				"body": "A visitor's glove seam splits before the receiving bell. No matching thread is available. Nella has ordinary linen thread and a needle; she can make a sound repair, but it will be visible. Beatrice controls the introduction sequence and can reorder the first greetings so the repair is not made a public spectacle. Nella cannot change the ceremony or disclose why the guest needs assistance. No spare clothing or perfect materials appear by decree.",
				"choices": [
					{ "label": "Let Nella Make the Visible, Serviceable Repair", "trust_character": "nella_reed", "trust_delta": 2, "trust_reason": "Trusted the attendant's practical judgment and accepted a visible repair over a false appearance of perfection.", "note": "Nella used the available linen thread and made a visible but secure repair. The glove was serviceable; its appearance was not made perfect, and the guest's response remains their own." },
					{ "label": "Let Beatrice Reorder the First Introductions", "trust_character": "beatrice_fenwick", "trust_delta": 2, "trust_reason": "Used formal protocol to protect a guest's dignity without claiming control over personal care.", "note": "Beatrice adjusted the order of the first introductions so Nella could finish the practical repair without displaying the guest's difficulty. The receiving ceremony continued under its existing authority." },
					{ "label": "Ask the Guest Which Option They Prefer", "note": "The guest was asked privately whether they preferred a visible repair or an adjusted introduction. Their choice, not the household's embarrassment, determined the next step." }
				]
			})
		11:
			# Retired pre-opening Cassian story trigger; preserve its evidence and archive data.
			pass
		12:
			speed = 0
			dispatch_offered.emit({
				"id": "academy_mark_will_not_move",
				"title": "THE MARK THAT WILL NOT MOVE · THE SECOND BOUT",
				"subtitle": "Campaign Day 12 · Blackthorne Ward · Academy Assessment",
				"body": "An Academy cadet has strong marks in eleven combat disciplines but remains below the required 91/100 threshold in the twelfth. Edran refuses to average away a failed standard or certify an oath that has not been earned. Darian asks for another public points bout after his recorded 3–2 exhibition against Ser Garrick Vane. Edran distinguishes a supervised family lesson from a cadet's formal qualification: Darian is thirteen, is not an Academy recruit and gains no Banner place from the earlier score. No examination result, recruit slot or sworn strength changes until the proper gate is passed.",
				"choices": [
					{ "label": "Keep the Standard; Retest the Cadet After Rest", "trust_character": "edran_thalen", "trust_delta": 2, "trust_reason": "Kept the independent qualification threshold intact rather than averaging away a failed discipline.", "note": "The cadet's failed discipline remains below 91/100 and the examination was deferred until rest and required equipment are available. No qualification or oath was granted." },
					{ "label": "Give Darian a Private Supervised Correction Session", "trust_character": "darian_garamov", "trust_delta": 2, "trust_reason": "Chose instruction over a public display and kept Darian's family lessons distinct from Banner recruitment.", "note": "Darian received a supervised private correction session with blunted practice equipment. It did not create an Academy recruit slot, qualify a Bannerman or alter the sworn roster." },
					{ "label": "Keep the 3–2 Result as a Points Exhibition Only", "note": "The recorded 3–2 bout remains a points exhibition under padded protection. It is not a combat-readiness verdict, Academy qualification or proof of adult mastery." }
				]
			})


		13:
			# Retired pre-opening Iron Trinity story trigger.
			pass
		14:
			# Retired pre-opening Counter-Watch story trigger.
			pass

func _offer_iron_trinity_dispatch() -> void:
	if not str(rivalry_state.get("response", "")).is_empty():
		return
	speed = 0
	dispatch_offered.emit({
		"id": "iron_trinity_road_dossier",
		"title": "THE IRON TRINITY · THE SEALED ROAD DOSSIER",
		"subtitle": "Campaign Day 13 · Blackthorne Keep · Odran Voss's Intelligence Ledger",
		"body": "Odran Voss submits a sealed account of six winters of rivalry between Emperor Darius Varkhan and Duke Roderic Vael, with Eldar Garamov repeatedly refusing to let either man's authority cross the Compact boundary. The file separates the Winter Axle dispute, rival military musters, a fatal but incompletely documented frontier clash, the disputed Broken Standards reports and the established Frostgate standoff. One death is confirmed in the old crossing return; the wider casualty accounts do not reconcile. No responsible commander, sponsor or secret order is proved. The 10,000-person Frostgate coalition and House Vael's 5,500-veteran core remain distinct. The later Ashen campaign (Day 35) and Vael claimant campaign (Day 58) remain ahead. You must decide how Blackthorne answers the road dispute now.",
		"choices": [
			{ "label": "Open a Sealed Joint Evidence Review (-150 SM)", "sm": -150, "rivalry_choice": "joint_inquiry", "note": "The Iron Trinity: Eldar funded a bounded joint evidence review (-150 SM), preserving the original Ashen, Vael and Garamov copies. The inquiry does not identify a killer, decide a jurisdictional claim or settle the future campaigns." },
			{ "label": "Secure Existing Frontier Watch Rotations (-260 SM · +4 Readiness)", "sm": -260, "readiness_delta": 4, "rivalry_choice": "secure_frontier", "note": "The Iron Trinity: Eldar funded inspection, stores and a limited rotation across existing watch stations (-260 SM · +4 readiness). No new soldiers were recruited, no foreign force admitted and no campaign outcome selected." },
			{ "label": "Reject Both Unilateral Command Claims", "rivalry_choice": "compact_refusal", "note": "The Iron Trinity: Eldar rejected both unilateral command claims and restated the Compact boundary. No silver was spent, no troop movement authorized and no High Throne or war outcome decided." }
		]
	})

func _offer_odran_nhal_dispatch() -> void:
	var response: String = str(rivalry_state.get("odran_nhal_response", ""))
	if not response.is_empty():
		return
	var choices: Array = []
	if treasury_sm >= 60:
		choices.append({
			"label": "Fund a Sealed Original-and-Custody Comparison (-60 SM)",
			"sm": -60,
			"odran_nhal_choice": "sealed_audit",
			"trust_character": "odran_voss",
			"trust_delta": 2,
			"trust_reason": "Funded an independent provenance check without demanding a premature source accusation.",
			"note": "Counter-Watch: an independent comparison of the surviving originals, dates and custody marks was funded (-60 SM). The reports' common-origin risk was recorded; no source was named and no legal finding was made."
		})
	if treasury_sm >= 25:
		choices.append({
			"label": "Refer the Custody Question to the Competent Court (-25 SM)",
			"sm": -25,
			"odran_nhal_choice": "court_review",
			"trust_character": "odran_voss",
			"trust_delta": 1,
			"trust_reason": "Kept intelligence assessment separate from judicial authority and requested a narrow lawful review.",
			"note": "Counter-Watch: the narrow custody question was referred for lawful review (-25 SM). The court's authority was respected; no verdict, source identity or guilt finding was entered."
		})
	choices.append({
		"label": "Preserve the Warning Provisionally (No Expenditure)",
		"odran_nhal_choice": "hold_provisional",
		"note": "Counter-Watch: both report versions were preserved and the warning remained provisional. No accusation, source identification, expenditure or judicial finding was made."
	})
	speed = 0
	dispatch_offered.emit({
		"id": "odran_nhal_counterwatch",
		"title": "COUNTER-WATCH · THE SAME SOURCE TWICE",
		"subtitle": "Campaign Day 14 · Blackthorne Keep · Master Odran Voss",
		"body": "Odran lays two reports beside a creased carrier copy. Their phrasing and sequence may indicate a common origin rather than independent corroboration. The papers are not necessarily false, but copies of one account cannot become two witnesses by being carried through different hands. A narrow review can compare the originals, dates and custody marks; it cannot name an unseen source or establish a legal finding. Odran recommends preserving the originals while the proper authority decides whether the record is sufficient.",
		"choices": choices
	})


const CAMPAIGN_STORY_BOUNDARY_DAY: int = 1
const HALVAR_RECKONING_FIRST_DAY: int = 15
const HALVAR_RECKONING_STAGE_COUNT: int = 7
const HALVAR_UNPARDONED_TOTAL: int = 15
const EIGHTH_MEASURE_FIRST_DAY: int = 33
const EIGHTH_MEASURE_STAGE_COUNT: int = 2
const EIGHTH_MEASURE_INTERVAL_DAYS: int = 2
const EIGHTH_MEASURE_RELEASE_TONNES: int = 8
const EIGHTH_MEASURE_OPENING_CHOICES: Array = ["commission_receiver_recount", "release_capped_eight", "hold_for_original"]
const EIGHTH_MEASURE_FOLLOWUP_CHOICES: Array = ["release_after_count", "archive_count_no_release", "request_source_review", "fund_return_receipt", "record_dispatch_only", "suspend_further_release", "commission_second_recount", "release_on_provisional", "maintain_hold"]
const EIGHTH_MEASURE_STATUS_VALUES: Array = ["not_started", "count_pending", "dispatched_unverified", "recipient_acknowledged", "counted_no_release", "source_review_requested", "suspended_pending_receipt", "recount_ordered", "held_pending_source", "legacy_migrated_not_retroactive"]
const ALIYA_SALT_MIRE_FIRST_DAY: int = 183
const ALIYA_SALT_MIRE_STAGE_COUNT: int = 3
const ALIYA_SALT_MIRE_INTERVAL_DAYS: int = 42
const ALIYA_SALT_MIRE_STAGE_LOCATIONS: Array[String] = ["blackthorne_keep", "redmill_market", "blackthorne_keep"]
const ALIYA_SALT_MIRE_OPENING_CHOICES: Array[String] = ["commission_chain_audit", "protect_witness_names", "hold_for_origin"]
const ALIYA_SALT_MIRE_REDFORD_CHOICES: Array[String] = ["match_three_columns", "witness_mara_tally", "preserve_conflict"]
const ALIYA_SALT_MIRE_FINAL_CHOICES: Array[String] = ["refer_limited_record", "seal_private_archive", "invite_voluntary_testimony"]
const ALIYA_SALT_MIRE_STATUSES: Array[String] = ["not_started", "source_review_open", "names_protected", "source_pending", "partial_correspondence", "mismatch_preserved", "record_referred", "archive_sealed", "testimony_invited", "legacy_migrated_not_retroactive"]
const VALEDORN_RIVALRY_FIRST_DAY: int = 36
const VALEDORN_RIVALRY_STAGE_COUNT: int = 5
const VALEDORN_RIVALRY_INTERVAL_DAYS: int = 270
const FOUR_LEDGERS_FIRST_DAY: int = 82
const FOUR_LEDGERS_STAGE_COUNT: int = 3
const FOUR_LEDGERS_CARGO_TONNES: int = 640
const FOUR_LEDGERS_GOLMERE_CARAVAN_BASE_SPEED: float = 0.065
const FOUR_LEDGERS_STAGE_DAYS: Array = [82, 88, 95]
const FOUR_LEDGERS_STAGE_LOCATIONS: Array = ["blackthorne_keep", "krakens_reach", "frostgate"]
const FOUR_LEDGERS_STAGE_CHOICE_IDS: Array = [
	["manifest_joint_audit", "manifest_goldmere_escrow", "manifest_hold"],
	["harbour_neutral_inspection", "harbour_limited_escort", "harbour_suspend_sailing"],
	["settlement_neutral_charter", "settlement_reconciled_fees", "settlement_suspend_skeld"]
]
const WEIR_FORD_FIRST_DAY: int = 108
const WEIR_FORD_STAGE_COUNT: int = 3
const WEIR_FORD_STAGE_INTERVAL_DAYS: int = 4
const WEIR_FORD_STAGE_DAYS: Array = [108, 112, 116]
const WEIR_FORD_STAGE_LOCATIONS: Array = ["tiravel", "ordu_tengir", "blackthorne_keep"]
const WEIR_FORD_STAGE_CHOICE_IDS: Array = [
	["river_paired_gauge_audit", "river_timed_release_trial", "river_preserve_schedule"],
	["ford_witnessed_turn_roll", "ford_hear_remount_keepers", "ford_request_original_rolls"],
	["final_transmit_paired_record", "final_request_seasonal_hearing", "final_file_jurisdictional_reservation"]
]
func _default_eighth_measure_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": EIGHTH_MEASURE_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "final_choice": "", "released_tonnes": 0,
		"status": "not_started", "choice_history": []
	}

func _sanitize_eighth_measure_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_eighth_measure_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# A save created before this story existed must not have its later campaign
		# interrupted by an event that did not exist when that save was made.
		if campaign_day >= EIGHTH_MEASURE_FIRST_DAY:
			state["stage"] = EIGHTH_MEASURE_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, EIGHTH_MEASURE_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(EIGHTH_MEASURE_FIRST_DAY, int(source.get("next_offer_day", EIGHTH_MEASURE_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < EIGHTH_MEASURE_STAGE_COUNT else -1
	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if EIGHTH_MEASURE_OPENING_CHOICES.has(opening) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if EIGHTH_MEASURE_FOLLOWUP_CHOICES.has(final_choice) else ""
	state["released_tonnes"] = clampi(int(source.get("released_tonnes", 0)), 0, EIGHTH_MEASURE_RELEASE_TONNES)
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if EIGHTH_MEASURE_STATUS_VALUES.has(status) else "not_started"
	var history: Array = []
	var seen: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			var valid_id: bool = EIGHTH_MEASURE_OPENING_CHOICES.has(choice_id) if event_stage == 0 else EIGHTH_MEASURE_FOLLOWUP_CHOICES.has(choice_id)
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day or not valid_id or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - EIGHTH_MEASURE_STAGE_COUNT), history.size())
	return state

func _eighth_measure_choice_at(stage: int) -> String:
	for record_v: Variant in eighth_measure.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

func offer_eighth_measure_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(eighth_measure.get("stage", 0))
	if campaign_day < EIGHTH_MEASURE_FIRST_DAY or campaign_day < int(eighth_measure.get("next_offer_day", EIGHTH_MEASURE_FIRST_DAY)):
		return
	if stage >= EIGHTH_MEASURE_STAGE_COUNT:
		return
	if int(halvar_reckoning.get("stage", 0)) < HALVAR_RECKONING_STAGE_COUNT or int(halvar_reckoning.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(eighth_measure.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(eighth_measure.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_eighth_measure_dispatch(stage)
	if dispatch.is_empty():
		return
	eighth_measure["pending_stage"] = stage
	eighth_measure["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_eighth_measure_dispatch(stage: int) -> Dictionary:
	var choices: Array = []
	var body: String = ""
	var title: String = ""
	var subtitle: String = ""
	if stage == 0:
		title = "THE EIGHTH MEASURE · WHAT THE LEDGER CANNOT FEED"
		subtitle = "Campaign Day %d · Blackthorne Keep · Civil Provision and Register" % campaign_day
		body = "A petition from one of the Domain's twelve hamlets reaches Aliya's civil office. Its return names food held at a receiving store, but the period covered by the count is unclear and the original handover sheet is absent. The shared Blackthorne reserve currently stands at %s tonnes; that figure does not tell the Regent what has reached a household, what remains fit to eat, or how long the local store can last. Aliya asks for a bounded answer before the next distribution. Serella will not enter a copied summary as a final receipt. The Standing Regency Writ is not presumed active: its separate incapacity/imprisonment or fourteen-day absence-and-unreachability trigger must be met. The player makes any sovereign reserve decision; Aliya defines the civil terms, Serella preserves authority and provenance, and the existing store officers retain physical custody. Any silver cost is booked through Ysabet Marlowe's treasury remit. The first seven measures can describe the grain. The eighth asks whether the intended household has actually received usable provision. No theft, spoilage or deliberate obstruction is established." % UITokens.format_int(winter_grain_t)
		if treasury_sm >= 18:
			choices.append({"label": "Commission a Witnessed Recount and Recipient-Roll Check (−18 SM)", "sm": -18, "required_sm": 18, "eighth_measure_stage": 0, "eighth_measure_choice": "commission_receiver_recount", "note": "The Eighth Measure: Aliya authorised a witnessed recount and recipient-roll check (−18 SM). Serella kept the missing original and final receipt distinct; no cause was presumed."})
		if winter_grain_t >= EIGHTH_MEASURE_RELEASE_TONNES:
			choices.append({"label": "Issue a Capped Civil Release (−8 t from Existing Reserve)", "grain": -EIGHTH_MEASURE_RELEASE_TONNES, "required_grain": EIGHTH_MEASURE_RELEASE_TONNES, "eighth_measure_stage": 0, "eighth_measure_choice": "release_capped_eight", "note": "The Eighth Measure: the sovereign approved one capped 8-tonne release from the existing Domain reserve on Aliya's civil recommendation. Stock was debited at issue; delivery to the hamlet remains unconfirmed until a recipient receipt returns."})
		choices.append({"label": "Hold the Promise; Request the Original Handover Sheet", "sm": 0, "eighth_measure_stage": 0, "eighth_measure_choice": "hold_for_original", "note": "The Eighth Measure: no grain was released. Aliya requested the original handover sheet and Serella preserved the entry as provisional; the petition was not dismissed."})
	else:
		var opening: String = str(eighth_measure.get("opening_choice", ""))
		title = "THE EIGHTH MEASURE · THE RECEIPT THAT IS STILL DUE"
		subtitle = "Campaign Day %d · Blackthorne Keep · Follow-up and Recipient Acknowledgement" % campaign_day
		if opening == "commission_receiver_recount":
			body = "The witnessed recount establishes the quantity present at the inspected store, but the copy still does not show when the receiving period began or whether the same quantity reached the hamlet. A count is not a household receipt. Aliya can recommend a bounded civil release for the sovereign's approval, ask the originating office to complete its source record, or close the recount without pretending the distribution has been solved. The Writ is not treated as active unless its established trigger has been met. Serella will register the instrument and its limits; she does not decide civil allocation."
			if winter_grain_t >= EIGHTH_MEASURE_RELEASE_TONNES:
				choices.append({"label": "Release 8 t Under a Separately Numbered Civil Warrant (−8 t)", "grain": -EIGHTH_MEASURE_RELEASE_TONNES, "required_grain": EIGHTH_MEASURE_RELEASE_TONNES, "eighth_measure_stage": 1, "eighth_measure_choice": "release_after_count", "note": "The Eighth Measure: after the witnessed count, the sovereign approved a separately numbered 8-tonne civil release on Aliya's recommendation. The central reserve was debited; receipt at the hamlet is not yet confirmed."})
			choices.append({"label": "Close the Recount; Make No Distribution Claim", "eighth_measure_stage": 1, "eighth_measure_choice": "archive_count_no_release", "note": "The Eighth Measure: the witnessed store count was preserved without a grain release. The receiving household's usable provision remains unverified."})
			if treasury_sm >= 12:
				choices.append({"label": "Fund a Source Return for the Missing Period and Handover (−12 SM)", "sm": -12, "required_sm": 12, "eighth_measure_stage": 1, "eighth_measure_choice": "request_source_review", "note": "The Eighth Measure: a return courier was funded to retrieve the dated source and handover record (−12 SM). No inventory was adjusted and no receipt was invented."})
		elif opening == "release_capped_eight":
			body = "The 8 tonnes were deducted from the shared reserve when the civil warrant was issued. The dispatch copy records that the load left the store; the hamlet's signed acknowledgement has not returned. Aliya will not deny the urgent release simply because the paperwork is late, but she will not promise a second load against the same unverified receipt. Serella has entered the event as dispatched, not delivered. The disagreement is about the sentence the record can support, not the friendship between the women."
			if treasury_sm >= 12:
				choices.append({"label": "Pay for the Return Courier and Signed Recipient Acknowledgement (−12 SM)", "sm": -12, "required_sm": 12, "eighth_measure_stage": 1, "eighth_measure_choice": "fund_return_receipt", "note": "The Eighth Measure: Ysabet's treasury office funded a return courier (−12 SM), which brought back the recipient's signed acknowledgement for the single 8-tonne release. The record now supports receipt of that load only; it does not prove the hamlet's whole winter need was met."})
			choices.append({"label": "Record Dispatch Only; Leave the Receipt Outstanding", "eighth_measure_stage": 1, "eighth_measure_choice": "record_dispatch_only", "note": "The Eighth Measure: Serella recorded the 8-tonne load as dispatched while its recipient acknowledgement remained outstanding. No delivery finding was entered."})
			choices.append({"label": "Suspend Further Releases Until the First Receipt Is Reconciled", "eighth_measure_stage": 1, "eighth_measure_choice": "suspend_further_release", "note": "The Eighth Measure: Aliya suspended additional releases against the unresolved dispatch. The first 8 tonnes remain deducted; the receipt is still outstanding."})
		else:
			body = "The original source has not arrived, and no grain has left the shared reserve. The petition remains open. The player can commission a second independent count, approve one tightly bounded civil release on Aliya's recommendation while marking the source provisional, or maintain the hold and ask the originating office for the original sheet. Serella's register will show the choice and the missing condition without turning either into an accusation."
			if treasury_sm >= 18:
				choices.append({"label": "Commission an Independent Recount (−18 SM)", "sm": -18, "required_sm": 18, "eighth_measure_stage": 1, "eighth_measure_choice": "commission_second_recount", "note": "The Eighth Measure: a second independent recount was commissioned (−18 SM). It can confirm the store count; it cannot substitute for the recipient's acknowledgement."})
			if winter_grain_t >= EIGHTH_MEASURE_RELEASE_TONNES:
				choices.append({"label": "Release 8 t on a Provisional Civil Account (−8 t)", "grain": -EIGHTH_MEASURE_RELEASE_TONNES, "required_grain": EIGHTH_MEASURE_RELEASE_TONNES, "eighth_measure_stage": 1, "eighth_measure_choice": "release_on_provisional", "note": "The Eighth Measure: the sovereign approved a capped 8-tonne release on a provisional civil account at Aliya's recommendation. The reserve was debited; delivery remains unverified pending the recipient's acknowledgement."})
			choices.append({"label": "Maintain the Hold; Keep the Source Request Open", "eighth_measure_stage": 1, "eighth_measure_choice": "maintain_hold", "note": "The Eighth Measure: no release was made and the source request remained open. The account stayed provisional without assigning blame."})
	return {
		"id": "eighth_measure_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

func _can_resolve_eighth_measure_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("eighth_measure_stage", -1))
	var choice_id: String = str(choice.get("eighth_measure_choice", ""))
	if stage < 0 or stage >= EIGHTH_MEASURE_STAGE_COUNT:
		return false
	if stage != int(eighth_measure.get("stage", 0)) or stage != int(eighth_measure.get("pending_stage", -1)):
		return false
	var allowed: bool = EIGHTH_MEASURE_OPENING_CHOICES.has(choice_id) if stage == 0 else EIGHTH_MEASURE_FOLLOWUP_CHOICES.has(choice_id)
	if not allowed:
		return false
	if treasury_sm < int(choice.get("required_sm", 0)) or winter_grain_t < int(choice.get("required_grain", 0)):
		return false
	return true

func _resolve_eighth_measure_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("eighth_measure_stage", -1))
	var choice_id: String = str(choice.get("eighth_measure_choice", ""))
	var history: Array = eighth_measure.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	eighth_measure["choice_history"] = history.slice(maxi(0, history.size() - EIGHTH_MEASURE_STAGE_COUNT), history.size())
	if stage == 0:
		eighth_measure["opening_choice"] = choice_id
		if choice_id == "commission_receiver_recount":
			eighth_measure["status"] = "count_pending"
		elif choice_id == "release_capped_eight":
			eighth_measure["released_tonnes"] = EIGHTH_MEASURE_RELEASE_TONNES
			eighth_measure["status"] = "dispatched_unverified"
		else:
			eighth_measure["status"] = "held_pending_source"
		eighth_measure["stage"] = 1
		eighth_measure["pending_stage"] = -1
		eighth_measure["next_offer_day"] = campaign_day + EIGHTH_MEASURE_INTERVAL_DAYS
	else:
		eighth_measure["final_choice"] = choice_id
		match choice_id:
			"release_after_count", "release_on_provisional":
				eighth_measure["released_tonnes"] = EIGHTH_MEASURE_RELEASE_TONNES
				eighth_measure["status"] = "dispatched_unverified"
			"fund_return_receipt":
				eighth_measure["status"] = "recipient_acknowledged"
			"archive_count_no_release":
				eighth_measure["status"] = "counted_no_release"
			"request_source_review":
				eighth_measure["status"] = "source_review_requested"
			"record_dispatch_only":
				eighth_measure["status"] = "dispatched_unverified"
			"suspend_further_release":
				eighth_measure["status"] = "suspended_pending_receipt"
			"commission_second_recount":
				eighth_measure["status"] = "recount_ordered"
			"maintain_hold":
				eighth_measure["status"] = "held_pending_source"
		eighth_measure["stage"] = EIGHTH_MEASURE_STAGE_COUNT
		eighth_measure["pending_stage"] = -1
		eighth_measure["last_resolved_day"] = campaign_day
		add_chronicle("The Eighth Measure closed as %s; %d tonnes were released from the shared reserve and no unreceived grain was added." % [str(eighth_measure.get("status", "")), int(eighth_measure.get("released_tonnes", 0))])
	if stage == 0:
		eighth_measure["last_resolved_day"] = campaign_day
		add_chronicle("The Eighth Measure advanced to its recipient-record decision; %d tonnes have been released from the shared reserve." % int(eighth_measure.get("released_tonnes", 0)))

func _default_aliya_salt_mire_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": ALIYA_SALT_MIRE_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "red_ford_choice": "", "final_choice": "",
		"source_quality": 0, "tally_quality": 0, "route_assessment": "not_examined",
		"status": "not_started", "choice_history": []
	}

func _sanitize_aliya_salt_mire_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_aliya_salt_mire_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if campaign_day >= ALIYA_SALT_MIRE_FIRST_DAY:
			state["stage"] = ALIYA_SALT_MIRE_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, ALIYA_SALT_MIRE_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(ALIYA_SALT_MIRE_FIRST_DAY, int(source.get("next_offer_day", ALIYA_SALT_MIRE_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < ALIYA_SALT_MIRE_STAGE_COUNT else -1
	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if ALIYA_SALT_MIRE_OPENING_CHOICES.has(opening) else ""
	var red_ford: String = str(source.get("red_ford_choice", ""))
	state["red_ford_choice"] = red_ford if ALIYA_SALT_MIRE_REDFORD_CHOICES.has(red_ford) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if ALIYA_SALT_MIRE_FINAL_CHOICES.has(final_choice) else ""
	state["source_quality"] = clampi(int(source.get("source_quality", 0)), 0, 2)
	state["tally_quality"] = clampi(int(source.get("tally_quality", 0)), 0, 2)
	var assessment: String = str(source.get("route_assessment", "not_examined"))
	state["route_assessment"] = assessment if assessment in ["not_examined", "unresolved", "limited_correspondence"] else "unresolved"
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if ALIYA_SALT_MIRE_STATUSES.has(status) else "not_started"
	var history: Array = []
	var seen: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			var allowed: bool = ALIYA_SALT_MIRE_OPENING_CHOICES.has(choice_id) if event_stage == 0 else (ALIYA_SALT_MIRE_REDFORD_CHOICES.has(choice_id) if event_stage == 1 else ALIYA_SALT_MIRE_FINAL_CHOICES.has(choice_id))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day or not allowed or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - ALIYA_SALT_MIRE_STAGE_COUNT), history.size())
	return state

func _aliya_salt_mire_other_dispatch_pending() -> bool:
	return (
		int(halvar_reckoning.get("pending_stage", -1)) >= 0
		or int(eighth_measure.get("pending_stage", -1)) >= 0
		or int(valedorn_rivalry.get("pending_stage", -1)) >= 0
		or int(four_ledgers_state.get("pending_stage", -1)) >= 0
		or int(weir_ford_state.get("pending_stage", -1)) >= 0
		or int(black_stair_rivalry.get("pending_stage", -1)) >= 0
		or int(sanctuary_cold_war.get("pending_stage", -1)) >= 0
		or int(three_seal_crisis.get("pending_stage", -1)) >= 0
		or int(silver_thaw_state.get("pending_stage", -1)) >= 0
		or int(six_character_cycle.get("pending_stage", -1)) >= 0
		or int(winter_broken_measures.get("pending_stage", -1)) >= 0
		or int(five_accounts_state.get("pending_stage", -1)) >= 0
		or _has_pending_ten_character_story()
	)

func offer_aliya_salt_mire_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(aliya_salt_mire.get("stage", 0))
	if stage >= ALIYA_SALT_MIRE_STAGE_COUNT:
		return
	if campaign_day < ALIYA_SALT_MIRE_FIRST_DAY or campaign_day < int(aliya_salt_mire.get("next_offer_day", ALIYA_SALT_MIRE_FIRST_DAY)):
		return
	if _aliya_salt_mire_other_dispatch_pending():
		return
	if stage < 0 or stage >= ALIYA_SALT_MIRE_STAGE_LOCATIONS.size():
		return
	if player_location_id != ALIYA_SALT_MIRE_STAGE_LOCATIONS[stage]:
		return
	var pending: int = int(aliya_salt_mire.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(aliya_salt_mire.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_aliya_salt_mire_dispatch(stage)
	if dispatch.is_empty():
		return
	aliya_salt_mire["pending_stage"] = stage
	aliya_salt_mire["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_aliya_salt_mire_dispatch(stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE SALT-MIRE REGISTER · A LINE WITHOUT A NAME"
		subtitle = "Campaign Day %d · Blackthorne Keep · Restricted Custody Extract" % campaign_day
		body = "A copied custody extract reaches Aliya through the existing archive review. It records a Salt-Mire holding entry and a later transfer notation toward the Red Ford, but the source seal, date range and originating office have not yet been matched. Several prisoner-name fields are blank or obscured. The paper does not prove who was held, who moved, whether the transfer occurred, or who ordered it. Aliya asks for a source audit that preserves the names of former captives until their consent and identity can be established. Eldar offers access to the records and waits for her decision; he does not take the inquiry from her or turn the sovereign seal into a private command. Their marriage is not the reason the record is credible. Their trust is why they can disagree about how to protect the people it may concern."
		choices.append({"label": "Commission a Chain-of-Custody Audit (−18 SM)", "sm": -18, "required_sm": 18, "aliya_salt_mire_stage": 0, "aliya_salt_mire_choice": "commission_chain_audit", "note": "Salt-Mire: an independent chain-of-custody audit was commissioned (−18 SM). The copied extract remains unverified; no former captive was identified and no accusation was made."})
		choices.append({"label": "Protect Unverified Names; Request a Redacted Source Copy (−12 SM)", "sm": -12, "required_sm": 12, "aliya_salt_mire_stage": 0, "aliya_salt_mire_choice": "protect_witness_names", "note": "Salt-Mire: a redacted source copy was requested (−12 SM). Personal names remain restricted while provenance is checked; no identity, transfer or wrongdoing was established."})
		choices.append({"label": "Hold the Extract Until Its Origin Is Supplied", "sm": 0, "aliya_salt_mire_stage": 0, "aliya_salt_mire_choice": "hold_for_origin", "note": "Salt-Mire: the copied extract was held pending its originating record. No inquiry finding, identity or accusation was entered."})
	elif stage == 1:
		title = "THE RED FORD TALLY · THREE COLUMNS, NO VERDICT"
		subtitle = "Campaign Day %d · Redmill Market · Independent Weight and Date Comparison" % campaign_day
		var opening: String = str(aliya_salt_mire.get("opening_choice", ""))
		if opening == "commission_chain_audit":
			body = "The delayed source return contains a better custody copy, but its transfer marks still lack a receiving signature. At Redmill Market, Mara Venn can compare the dates and declared weights against the independent tally associated with the Red Ford traffic. A match can support a limited correspondence between records. It cannot identify a prisoner, prove a route was completed, or name a responsible official."
		elif opening == "protect_witness_names":
			body = "The redacted copy has arrived with the source wrapper preserved separately. Mara Venn's Red-Ford tally can be compared without exposing the obscured names. Aliya refuses to make privacy conditional on whether the figures support her preferred conclusion. A matching date or weight can narrow a question; it cannot identify a former captive or prove the transfer."
		else:
			body = "The originating copy has arrived after the six-week interval. The extract still does not establish the names or receiving office. Mara Venn can compare the Red-Ford market tally as an independent record, but the player may preserve the conflict rather than force two incomplete sources to agree."
		choices.append({"label": "Match the Custody, Date and Weight Columns (−20 SM)", "sm": -20, "required_sm": 20, "aliya_salt_mire_stage": 1, "aliya_salt_mire_choice": "match_three_columns", "note": "Red Ford: the custody extract and Mara Venn's independent tally were compared across dates and weights (−20 SM). The comparison supports only limited correspondence, not a completed transfer or an identified prisoner."})
		choices.append({"label": "Take a Witnessed Copy of Mara's Existing Tally (−14 SM)", "sm": -14, "required_sm": 14, "aliya_salt_mire_stage": 1, "aliya_salt_mire_choice": "witness_mara_tally", "note": "Red Ford: a witnessed copy of Mara Venn's existing market tally was obtained (−14 SM). The copied record remains independent of the custody extract; no route or identity was proven."})
		choices.append({"label": "Preserve the Conflicting Entries Without Reconciliation", "sm": 0, "aliya_salt_mire_stage": 1, "aliya_salt_mire_choice": "preserve_conflict", "note": "Red Ford: the differing dates and quantities were preserved as separate entries. No unsupported reconciliation, route claim or accusation was entered."})
	else:
		title = "THE HOUSEHOLD LEDGER · WHAT LOVE DOES NOT AUTHORIZE"
		subtitle = "Campaign Day %d · Blackthorne Keep · Restricted Review and Disposition" % campaign_day
		var source_quality: int = int(aliya_salt_mire.get("source_quality", 0))
		var tally_quality: int = int(aliya_salt_mire.get("tally_quality", 0))
		body = "Aliya and Eldar review the record together in the household chamber. The source is %s; the Red-Ford comparison is %s. Taken together, the papers may support a limited correspondence between a Salt-Mire custody entry and traffic recorded near the Red Ford. They still do not establish the identity of any former captive, prove the transfer was completed, identify an order-giver, or exonerate or condemn any person. Aliya asks that the household protect the people represented by the blank spaces, not turn their absence into a story convenient to the powerful. Eldar tells her that he will stand beside her, not decide for her. The player chooses a lawful next step; no branch supplies a verdict." % [("reviewed" if source_quality > 0 else "held without audit"), ("partially matched" if tally_quality > 0 else "unreconciled")]
		choices.append({"label": "Refer a Qualified, Redacted Record to the Existing High Court (−24 SM)", "sm": -24, "required_sm": 24, "aliya_salt_mire_stage": 2, "aliya_salt_mire_choice": "refer_limited_record", "note": "Salt-Mire: a qualified, redacted record was referred to the existing High Court (−24 SM). Referral is not a verdict; identities, transfer completion and responsibility remain unresolved."})
		choices.append({"label": "Seal the Source Copies in the Restricted Archive", "sm": 0, "aliya_salt_mire_stage": 2, "aliya_salt_mire_choice": "seal_private_archive", "note": "Salt-Mire: the source copies and their limits were sealed in the restricted Archive. No verdict, identity disclosure or exoneration was made."})
		choices.append({"label": "Invite Voluntary Testimony Through Existing Civil Channels (−18 SM)", "sm": -18, "required_sm": 18, "aliya_salt_mire_stage": 2, "aliya_salt_mire_choice": "invite_voluntary_testimony", "note": "Salt-Mire: a bounded invitation for voluntary testimony was issued through existing civil channels (−18 SM). No person was compelled or publicly named; no testimony or verdict is presumed to follow."})
	return {"id": "aliya_salt_mire_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

func _can_resolve_aliya_salt_mire_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("aliya_salt_mire_stage", -1))
	var choice_id: String = str(choice.get("aliya_salt_mire_choice", ""))
	if stage < 0 or stage >= ALIYA_SALT_MIRE_STAGE_COUNT:
		return false
	if stage != int(aliya_salt_mire.get("stage", 0)) or stage != int(aliya_salt_mire.get("pending_stage", -1)):
		return false
	if campaign_day < int(aliya_salt_mire.get("next_offer_day", ALIYA_SALT_MIRE_FIRST_DAY)):
		return false
	if player_location_id != ALIYA_SALT_MIRE_STAGE_LOCATIONS[stage] or _aliya_salt_mire_other_dispatch_pending():
		return false
	var allowed: bool = ALIYA_SALT_MIRE_OPENING_CHOICES.has(choice_id) if stage == 0 else (ALIYA_SALT_MIRE_REDFORD_CHOICES.has(choice_id) if stage == 1 else ALIYA_SALT_MIRE_FINAL_CHOICES.has(choice_id))
	if not allowed:
		return false
	var expected_cost: int = 0
	match choice_id:
		"commission_chain_audit": expected_cost = -18
		"protect_witness_names": expected_cost = -12
		"match_three_columns": expected_cost = -20
		"witness_mara_tally": expected_cost = -14
		"refer_limited_record": expected_cost = -24
		"invite_voluntary_testimony": expected_cost = -18
	if int(choice.get("sm", 0)) != expected_cost or int(choice.get("required_sm", 0)) != absi(expected_cost):
		return false
	for key_v: Variant in choice.keys():
		if str(key_v) not in ["label", "sm", "required_sm", "grain", "aliya_salt_mire_stage", "aliya_salt_mire_choice", "note"]:
			return false
	if int(choice.get("grain", 0)) != 0 or treasury_sm < absi(expected_cost):
		return false
	return true

func _resolve_aliya_salt_mire_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("aliya_salt_mire_stage", -1))
	var choice_id: String = str(choice.get("aliya_salt_mire_choice", ""))
	var history: Array = aliya_salt_mire.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	aliya_salt_mire["choice_history"] = history.slice(maxi(0, history.size() - ALIYA_SALT_MIRE_STAGE_COUNT), history.size())
	if stage == 0:
		aliya_salt_mire["opening_choice"] = choice_id
		aliya_salt_mire["source_quality"] = 2 if choice_id == "commission_chain_audit" else (1 if choice_id == "protect_witness_names" else 0)
		aliya_salt_mire["status"] = "source_review_open" if choice_id == "commission_chain_audit" else ("names_protected" if choice_id == "protect_witness_names" else "source_pending")
	elif stage == 1:
		aliya_salt_mire["red_ford_choice"] = choice_id
		aliya_salt_mire["tally_quality"] = 2 if choice_id == "match_three_columns" else (1 if choice_id == "witness_mara_tally" else 0)
		var has_correspondence: bool = int(aliya_salt_mire.get("source_quality", 0)) > 0 and int(aliya_salt_mire.get("tally_quality", 0)) > 0
		aliya_salt_mire["route_assessment"] = "limited_correspondence" if has_correspondence else "unresolved"
		aliya_salt_mire["status"] = "partial_correspondence" if has_correspondence else "mismatch_preserved"
	else:
		aliya_salt_mire["final_choice"] = choice_id
		match choice_id:
			"refer_limited_record": aliya_salt_mire["status"] = "record_referred"
			"seal_private_archive": aliya_salt_mire["status"] = "archive_sealed"
			"invite_voluntary_testimony": aliya_salt_mire["status"] = "testimony_invited"
		aliya_salt_mire["stage"] = ALIYA_SALT_MIRE_STAGE_COUNT
		aliya_salt_mire["pending_stage"] = -1
		aliya_salt_mire["last_resolved_day"] = campaign_day
		add_chronicle("The Salt-Mire inquiry closed as %s. Its record supports no automatic prisoner identification, transfer verdict, accusation or exoneration." % str(aliya_salt_mire.get("status", "unresolved")))
		return
	aliya_salt_mire["stage"] = stage + 1
	aliya_salt_mire["pending_stage"] = -1
	aliya_salt_mire["last_resolved_day"] = campaign_day
	aliya_salt_mire["next_offer_day"] = campaign_day + ALIYA_SALT_MIRE_INTERVAL_DAYS
	add_chronicle("The Salt-Mire inquiry advanced to stage %d. The next review cannot be offered for six weeks and remains location-gated." % int(aliya_salt_mire.get("stage", 0)))

func _aliya_salt_mire_parley_reply(character_id: String) -> String:
	match character_id:
		"aliya_jamiyeva":
			return "Aliya keeps one hand beside the sealed papers. \"Do not turn a blank name into permission to invent one. I want the original source, an independent count and a decision that protects the people who may still be living.\" She looks to Eldar. \"I do not need you to decide for me. I need you to remain beside me while I decide.\""
		"eldar_garamov":
			return "Eldar leaves the papers where Aliya placed them. \"I can secure the records and make the existing offices available. I will not make her inquiry mine. If she asks me to stand beside her, I will.\" His affection is plain in the restraint, not in a claim of ownership."
		"mara_venn":
			return "Mara Venn checks the weight column before she answers. \"My tally proves what crossed my scale on the dates I recorded. It does not tell you who sat in a cart, who held the key, or what happened after the ford.\""
	return "The Salt-Mire record remains an attributed, incomplete source. No one here can turn an absent signature into proof."

const SANCTUARY_COLD_WAR_FIRST_DAY: int = 116
const SANCTUARY_COLD_WAR_STAGE_COUNT: int = 3
const SANCTUARY_COLD_WAR_INTERVAL_DAYS: int = 15
const SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS: Array = [
	["offer_voluntary_deposition", "request_sanctuary_charter", "refer_to_independent_bench"],
	["affirm_judicial_independence", "acknowledge_aurelian_grief", "leave_private_exchange_untouched"],
	["maintain_formal_distance", "courtesy_without_retraction", "invite_conditional_audience"]
]
const SANCTUARY_COLD_WAR_STATUS_VALUES: Array = [
	"not_started", "sanctuary_claim_pending", "personal_cold_war",
	"formal_distance", "courtesy_without_retraction", "conditional_audience_pending",
	"legacy_migrated_not_retroactive"
]

func _default_sanctuary_cold_war_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": SANCTUARY_COLD_WAR_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "intervention_choice": "", "final_choice": "",
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

func _sanitize_sanctuary_cold_war_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_sanctuary_cold_war_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# A pre-existing save must not be interrupted by a story that was not
		# present when the campaign had already passed its first eligible day.
		if campaign_day >= SANCTUARY_COLD_WAR_FIRST_DAY:
			state["stage"] = SANCTUARY_COLD_WAR_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, SANCTUARY_COLD_WAR_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(SANCTUARY_COLD_WAR_FIRST_DAY, int(source.get("next_offer_day", SANCTUARY_COLD_WAR_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < SANCTUARY_COLD_WAR_STAGE_COUNT else -1

	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if (SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[0] as Array).has(opening) else ""
	var intervention: String = str(source.get("intervention_choice", ""))
	state["intervention_choice"] = intervention if (SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[1] as Array).has(intervention) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if (SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[2] as Array).has(final_choice) else ""
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if SANCTUARY_COLD_WAR_STATUS_VALUES.has(status) else "not_started"

	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			var allowed: Array = SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[event_stage] as Array
			if not allowed.has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), history.size())

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var obligation_record: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(obligation_record.get("counterparty", "")).strip_edges()
			var obligation: String = str(obligation_record.get("obligation", "")).strip_edges()
			var day: int = int(obligation_record.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			obligations.append({
				"day": day,
				"counterparty": counterparty.substr(0, 96),
				"obligation": obligation.substr(0, 280)
			})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), obligations.size())
	return state

func offer_sanctuary_cold_war_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(sanctuary_cold_war.get("stage", 0))
	if campaign_day < SANCTUARY_COLD_WAR_FIRST_DAY or campaign_day < int(sanctuary_cold_war.get("next_offer_day", SANCTUARY_COLD_WAR_FIRST_DAY)):
		return
	if stage >= SANCTUARY_COLD_WAR_STAGE_COUNT:
		return
	# Earlier chains retain the dispatch channel while a player decision is pending.
	var other_pending: Array = [
		int(halvar_reckoning.get("pending_stage", -1)),
		int(eighth_measure.get("pending_stage", -1)),
		int(valedorn_rivalry.get("pending_stage", -1)),
		int(four_ledgers_state.get("pending_stage", -1)),
		int(black_stair_rivalry.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(sanctuary_cold_war.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(sanctuary_cold_war.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_sanctuary_cold_war_dispatch(stage)
	if dispatch.is_empty():
		return
	sanctuary_cold_war["pending_stage"] = stage
	sanctuary_cold_war["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_sanctuary_cold_war_dispatch(stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE SANCTUARY AT FROSTGATE · A NAME UNDER PROTECTION"
		subtitle = "Campaign Day %d · Frostgate Outer Hall · Church and High Court" % campaign_day
		body = "A physical courier brings a report from the existing Frostgate Outer Hall, beyond the surveyed Closed Frontier. A traveller has requested protection in a temporary prayer-room used by visiting Lumenhold clergy. The claimant invokes Church sanctuary, but the room's dedication, charter and the scope of any protection remain unverified. Wet wool hangs from a peg beside the door; a bowl of barley bread and a fresh basket of kindling have been set aside for the extra guest, drawing on the Outer Hall's finite overnight stores. The traveller offers a damaged fragment said to derive from Elira Garamov's Field Names Ledger: two old binding holes and two spellings of one settlement invite comparison, but the writing hand and chain of custody are not established. It refers to names, custody transfers and confiscated holdings; the surviving leaves are incomplete and not self-authenticating. Halric's sealed High Court preservation-and-appearance writ is addressed to the record's custodian and requests preservation plus voluntary testimony; it is not an order for armed seizure outside the Domain. Sanctuary would protect a person only to the extent the relevant Church charter actually provides; it does not authenticate the fragment or prove innocence. The writ does not settle extraterritorial enforcement. Halric will not decide a challenge to his own notice: the competent independent bench must determine the Court's jurisdiction. No one has entered the Domain, no entry permission is implied, and no guilt finding or Elector commitment exists. Choose a sovereign diplomatic step, not a judicial verdict."
		choices = [
			{
				"label": "Offer a Voluntary, Witnessed Deposition at the Outer Hall",
				"sanctuary_cold_war_stage": 0,
				"sanctuary_cold_war_choice": "offer_voluntary_deposition",
				"sanctuary_cold_war_counterparty": "the sanctuary claimant and the Church custodian",
				"sanctuary_cold_war_obligation": "Offer a neutral place for voluntary testimony and document inspection; no seizure, compulsion or presumption of guilt is authorised.",
				"note": "The Sanctuary at Frostgate: Blackthorne offered a voluntary, witnessed deposition at the existing Outer Hall. The claimant may refuse; sanctuary status, document provenance and guilt remain unresolved."
			},
			{
				"label": "Request the Church Charter and Custodian's Written Terms",
				"sanctuary_cold_war_stage": 0,
				"sanctuary_cold_war_choice": "request_sanctuary_charter",
				"sanctuary_cold_war_counterparty": "the Lumenhold Church custodian",
				"sanctuary_cold_war_obligation": "Request the sanctuary charter, the room's dedication and the custodian's written account; the request grants no Court access and assumes no immunity.",
				"note": "The Sanctuary at Frostgate: Blackthorne requested the Church's charter and the custodian's written terms. The claim remains protected from forcible interference only to the extent the applicable charter provides; no legal conclusion was entered."
			},
			{
				"label": "Refer the Jurisdiction Challenge to an Independent High Court Bench",
				"sanctuary_cold_war_stage": 0,
				"sanctuary_cold_war_choice": "refer_to_independent_bench",
				"sanctuary_cold_war_counterparty": "the competent independent High Court bench",
				"sanctuary_cold_war_obligation": "Ask the competent bench to determine jurisdiction and the writ's reach; the sovereign gives no direction on findings and Halric does not adjudicate his own notice.",
				"note": "The Sanctuary at Frostgate: the jurisdiction challenge was referred to the competent independent High Court bench. Halric's own notice is not self-validating; the bench's finding remains pending."
			}
		]
	elif stage == 1:
		title = "THE QUESTION BENEATH THE SANCTUARY"
		subtitle = "Campaign Day %d · Sealed correspondence · Aurelian IX and Halric Sorne" % campaign_day
		body = "The next physical courier carries the private words Halric sent to Aurelian IX: \"Where was God when the people of Garamov suffered?\" Halric writes that he has carried the question for years; he does not claim to know the answer. Aurelian's reply is genuinely angry. He refuses to let the suffering of Garamov be used to call the dead people's prayers foolish, and warns that their pain must not become a weapon against those who still believe. Halric's answer is spare: \"I did not say their prayers were foolish. I asked where He was. I did not claim to know.\" The exchange is sealed private correspondence, not a public rebuke, disciplinary order or ecclesiastical sanction. Aurelian's anger is real; it does not change the standing of their peoples. Aurelian remains at Lumenhold and Halric at Blackthorne Keep; this is correspondence, not an invented instant journey or face-to-face meeting. The letter is not evidence, a doctrinal ruling, a miracle or a Court finding. The sanctuary claimant's case remains separate."
		choices = [
			{
				"label": "Affirm the Court's Independence; Do Not Direct Halric",
				"sanctuary_cold_war_stage": 1,
				"sanctuary_cold_war_choice": "affirm_judicial_independence",
				"sanctuary_cold_war_counterparty": "Aurelian IX and Halric Sorne",
				"sanctuary_cold_war_obligation": "Confirm that the sovereign will not discipline or direct the First Justiciar for a private question; Church and Court must answer through their own lawful channels.",
				"note": "The Question Beneath the Sanctuary: Eldar affirmed the High Court's independence and gave no instruction to Halric. Aurelian's anger and Halric's doubt remain personal; no jurisdiction or evidentiary finding followed."
			},
			{
				"label": "Acknowledge Aurelian's Pain Without Demanding a Retraction",
				"sanctuary_cold_war_stage": 1,
				"sanctuary_cold_war_choice": "acknowledge_aurelian_grief",
				"sanctuary_cold_war_counterparty": "Aurelian IX",
				"sanctuary_cold_war_obligation": "Send a private courtesy recognising the Pontiff-King's sincere faith and anger without asking Halric to withdraw an honest question.",
				"note": "The Question Beneath the Sanctuary: Eldar acknowledged Aurelian's personal hurt without asking Halric to recant. Courtesy did not settle theology, sanctuary or the Court's jurisdiction."
			},
			{
				"label": "Leave the Private Exchange Untouched; Answer Only the Writ",
				"sanctuary_cold_war_stage": 1,
				"sanctuary_cold_war_choice": "leave_private_exchange_untouched",
				"sanctuary_cold_war_counterparty": "the High Court and Lumenhold chancery",
				"sanctuary_cold_war_obligation": "Keep the private exchange out of the case file and send no sovereign judgment on either man's beliefs; answer only formal procedural correspondence.",
				"note": "The Question Beneath the Sanctuary: Eldar left the private exchange untouched and answered only the procedural correspondence. Silence was not treated as agreement, a threat or a verdict."
			}
		]
	else:
		var intervention: String = str(sanctuary_cold_war.get("intervention_choice", ""))
		var interim_line: String = "No personal intervention was sent; the question remains between the two men."
		if intervention == "affirm_judicial_independence":
			interim_line = "The sovereign reaffirmed judicial independence and did not direct Halric; Aurelian received no promise of a preferred ruling."
		elif intervention == "acknowledge_aurelian_grief":
			interim_line = "Aurelian received a private courtesy that recognised his hurt without retracting Halric's question."
		elif intervention == "leave_private_exchange_untouched":
			interim_line = "The private exchange was kept outside the case file; only formal procedural correspondence continued."
		title = "THE COURTESY OF ENEMIES · NO ANSWER ENTERED"
		subtitle = "Campaign Day %d · Lumenhold and Blackthorne · Personal aftermath" % campaign_day
		body = "%s The claimant's sanctuary and the High Court's reach remain separate questions. The Field Names fragment is still only a lead until its source, custody and contents are tested. No verdict has been supplied by the story, no one has crossed the Closed Frontier without permission, and the Church has made no Elector pledge. The personal cold war persists even if courtesy is restored. Choose how the sovereign leaves the two men to continue their duties. A future audience can be invited only on neutral ground, by mutual consent and when their actual itineraries permit; no one is moved by this choice." % interim_line
		choices = [
			{
				"label": "Maintain Formal Distance; Let Each Man Discharge His Office",
				"sanctuary_cold_war_stage": 2,
				"sanctuary_cold_war_choice": "maintain_formal_distance",
				"sanctuary_cold_war_counterparty": "the High Court and Lumenhold Church",
				"sanctuary_cold_war_obligation": "Keep future communication official and jurisdiction-specific; do not convert personal disagreement into institutional retaliation.",
				"note": "The Courtesy of Enemies: formal distance was maintained. Halric and Aurelian continue their offices; neither the personal question nor the sanctuary claim is resolved by silence."
			},
			{
				"label": "Send Courtesy Without Retracting the Question",
				"sanctuary_cold_war_stage": 2,
				"sanctuary_cold_war_choice": "courtesy_without_retraction",
				"sanctuary_cold_war_counterparty": "Aurelian IX and Halric Sorne",
				"sanctuary_cold_war_obligation": "Keep a channel for civil correspondence while leaving Halric free to retain his doubt and Aurelian free to retain his faith; no reconciliation is presumed.",
				"note": "The Courtesy of Enemies: a courtesy was sent without retracting Halric's question or demanding that Aurelian abandon his faith. Respect remains possible; reconciliation is not recorded."
			},
			{
				"label": "Invite a Future Neutral Audience, Subject to Both Men's Consent",
				"sanctuary_cold_war_stage": 2,
				"sanctuary_cold_war_choice": "invite_conditional_audience",
				"sanctuary_cold_war_counterparty": "Aurelian IX and Halric Sorne",
				"sanctuary_cold_war_obligation": "Offer a future audience at an existing neutral venue only if both men accept and their real travel schedules align; no entry right, journey or meeting is created.",
				"note": "The Courtesy of Enemies: a conditional neutral audience was invited. No travel, meeting, apology, relationship repair or institutional settlement is assumed."
			}
		]
	return {
		"id": "sanctuary_cold_war_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

func _can_resolve_sanctuary_cold_war_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("sanctuary_cold_war_stage", -1))
	var choice_id: String = str(choice.get("sanctuary_cold_war_choice", ""))
	if stage < 0 or stage >= SANCTUARY_COLD_WAR_STAGE_COUNT:
		return false
	if stage != int(sanctuary_cold_war.get("stage", 0)) or stage != int(sanctuary_cold_war.get("pending_stage", -1)):
		return false
	var allowed: Array = SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[stage] as Array
	if not allowed.has(choice_id):
		return false
	# This is a process and relationship-memory chain: it cannot mint costs,
	# votes, trust, units, readiness, evidence or jurisdiction by injected fields.
	if int(choice.get("sm", 0)) != 0 or int(choice.get("grain", 0)) != 0:
		return false
	for forbidden: String in [
		"elector", "trust_character", "trust_delta", "stratum", "readiness_delta", "cassian_evidence",
		"halvar_stage", "valedorn_rivalry_stage", "four_ledgers_stage", "black_stair_rivalry_stage",
		"eighth_measure_stage", "rivalry_choice", "odran_nhal_choice", "winter_ledger_choice",
		"winter_ledger_followup_resolved"
	]:
		if choice.has(forbidden):
			return false
	if choice.has("sanctuary_cold_war_counterparty") != choice.has("sanctuary_cold_war_obligation"):
		return false
	return true

func _resolve_sanctuary_cold_war_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("sanctuary_cold_war_stage", -1))
	var choice_id: String = str(choice.get("sanctuary_cold_war_choice", ""))
	var history: Array = sanctuary_cold_war.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	sanctuary_cold_war["choice_history"] = history.slice(maxi(0, history.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), history.size())
	var counterparty: String = str(choice.get("sanctuary_cold_war_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("sanctuary_cold_war_obligation", "")).strip_edges()
	if not counterparty.is_empty() and not obligation.is_empty():
		var ledger: Array = sanctuary_cold_war.get("obligation_ledger", []) as Array
		ledger.append({"day": campaign_day, "counterparty": counterparty, "obligation": obligation})
		sanctuary_cold_war["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), ledger.size())

	if stage == 0:
		sanctuary_cold_war["opening_choice"] = choice_id
		sanctuary_cold_war["status"] = "sanctuary_claim_pending"
		sanctuary_cold_war["stage"] = 1
		sanctuary_cold_war["pending_stage"] = -1
		sanctuary_cold_war["next_offer_day"] = campaign_day + SANCTUARY_COLD_WAR_INTERVAL_DAYS
		add_chronicle("The Sanctuary at Frostgate: the sovereign selected %s. No seizure, Domain entry, guilt finding or automatic sanctuary ruling was recorded." % choice_id)
	elif stage == 1:
		sanctuary_cold_war["intervention_choice"] = choice_id
		sanctuary_cold_war["status"] = "personal_cold_war"
		sanctuary_cold_war["stage"] = 2
		sanctuary_cold_war["pending_stage"] = -1
		sanctuary_cold_war["next_offer_day"] = campaign_day + SANCTUARY_COLD_WAR_INTERVAL_DAYS
		add_chronicle("The Question Beneath the Sanctuary: Aurelian IX's anger and Halric Sorne's doubt remain personal. The sovereign's response was %s; no relationship score or judicial finding changed." % choice_id)
	else:
		sanctuary_cold_war["final_choice"] = choice_id
		match choice_id:
			"maintain_formal_distance":
				sanctuary_cold_war["status"] = "formal_distance"
			"courtesy_without_retraction":
				sanctuary_cold_war["status"] = "courtesy_without_retraction"
			"invite_conditional_audience":
				sanctuary_cold_war["status"] = "conditional_audience_pending"
		sanctuary_cold_war["stage"] = SANCTUARY_COLD_WAR_STAGE_COUNT
		sanctuary_cold_war["pending_stage"] = -1
		add_chronicle("The Courtesy of Enemies closed as %s. The personal cold war remains; any future audience requires both men's consent and an actual shared itinerary. The sanctuary claim, provenance and Court jurisdiction remain undecided." % str(sanctuary_cold_war.get("status", "")))
	sanctuary_cold_war["last_resolved_day"] = campaign_day


const SILVER_THAW_FIRST_DAY: int = 18
const SILVER_THAW_STAGE_COUNT: int = 3
const SILVER_THAW_INTERVAL_DAYS: int = 7
const SILVER_THAW_STAGE_LOCATIONS: Array = ["blackthorne_keep", "frostgate_outer_hall", "blackthorne_keep"]
const SILVER_THAW_STAGE_CHOICE_IDS: Array = [
	["eveline_reviews_own_letters", "odran_corroborates_receipts", "hold_for_silvercross_reply"],
	["eveline_issues_bounded_reply", "request_protocol_basis", "request_intelligence_provenance"],
	["serella_explains_register", "darian_writes_personal_reply", "eldar_declines_direct_contact"]
]
const SILVER_THAW_STATUS_VALUES: Array = [
	"not_started", "private_review_requested", "independent_corroboration_requested", "reply_held",
	"bounded_envoy_reply", "protocol_basis_requested", "intelligence_provenance_requested",
	"register_explained", "personal_reply_drafted_not_sent", "parental_reply_only",
	"completed", "legacy_migrated_not_retroactive"
]

func _default_silver_thaw_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": SILVER_THAW_FIRST_DAY, "pending_stage": -1,
		"last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "corridor_choice": "", "final_choice": "",
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

func _sanitize_silver_thaw_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_silver_thaw_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# Existing saves already beyond this opening are not interrupted retroactively.
		if campaign_day >= SILVER_THAW_FIRST_DAY:
			state["stage"] = SILVER_THAW_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, SILVER_THAW_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(SILVER_THAW_FIRST_DAY, int(source.get("next_offer_day", SILVER_THAW_FIRST_DAY))) if stage < SILVER_THAW_STAGE_COUNT else 0
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < SILVER_THAW_STAGE_COUNT else -1

	for pair: Array in [
		["opening_choice", 0],
		["corridor_choice", 1],
		["final_choice", 2]
	]:
		var field: String = str(pair[0])
		var choice_stage: int = int(pair[1])
		var choice_id: String = str(source.get(field, ""))
		state[field] = choice_id if (SILVER_THAW_STAGE_CHOICE_IDS[choice_stage] as Array).has(choice_id) else ""
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if SILVER_THAW_STATUS_VALUES.has(status) else "not_started"

	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			if not (SILVER_THAW_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - SILVER_THAW_STAGE_COUNT), history.size())

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			obligations.append({
				"day": day,
				"counterparty": counterparty.substr(0, 96),
				"obligation": obligation.substr(0, 280)
			})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SILVER_THAW_STAGE_COUNT), obligations.size())
	return state

func offer_silver_thaw_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(silver_thaw_state.get("stage", 0))
	if stage >= SILVER_THAW_STAGE_COUNT or campaign_day < SILVER_THAW_FIRST_DAY:
		return
	if campaign_day < int(silver_thaw_state.get("next_offer_day", SILVER_THAW_FIRST_DAY)):
		return
	if player_location_id != str(SILVER_THAW_STAGE_LOCATIONS[stage]):
		return
	# All existing multi-stage dispatches retain exclusive use of the shared modal.
	var other_pending: Array = [
		int(halvar_reckoning.get("pending_stage", -1)),
		int(eighth_measure.get("pending_stage", -1)),
		int(valedorn_rivalry.get("pending_stage", -1)),
		int(four_ledgers_state.get("pending_stage", -1)),
		int(black_stair_rivalry.get("pending_stage", -1)),
		int(sanctuary_cold_war.get("pending_stage", -1)),
		int(weir_ford_state.get("pending_stage", -1)),
		int(three_seal_crisis.get("pending_stage", -1)),
		int(silver_thaw_state.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(silver_thaw_state.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(silver_thaw_state.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_silver_thaw_dispatch(stage)
	if dispatch.is_empty():
		return
	silver_thaw_state["pending_stage"] = stage
	silver_thaw_state["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_silver_thaw_dispatch(stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE SILVER THAW · THE MISSING ENCLOSURE"
		subtitle = "Campaign Day %d · Blackthorne Keep · Private correspondence" % campaign_day
		body = "A Veyrmark packet addressed to Lady Eveline Rosenthal, House Garamov's Principal Envoy, has arrived through the ordinary courier channel. Its dispatch register lists an enclosure that is not in the received packet. The outer seal resembles the sender's earlier marks, but no receiving witness can certify what was inside when the packet left Silvercross. The letter asks whether Eveline's former relationship with Eldar and her co-parenting of Darian give her a household voice beyond her written envoy delegation. They do not: she is an independent adult co-parent and serves under a bounded House commission, not as Eldar's wife, Regent or an Elector. No one has established whether the missing enclosure was omitted at origin, separated in transit or never attached. The household's old winter account records that Eveline's escort was stranded near Wolfcross / Bellwether by closed passes when Eldar was nineteen and Eveline eighteen; it gives no exact day, private medical detail or single 'first meeting'. Their paths had already crossed through Silvercross trade and safe-passage correspondence. The current packet is a new matter, not proof of an old conspiracy. Choose what to verify before replying."
		choices = [
			{
				"label": "Let Eveline Compare the Letter with Her Own Correspondence",
				"silver_thaw_stage": 0, "silver_thaw_choice": "eveline_reviews_own_letters",
				"silver_thaw_counterparty": "Lady Eveline Rosenthal",
				"silver_thaw_obligation": "Eveline will compare the received copy with letters already in her lawful possession; no source, sender or missing enclosure is presumed.",
				"note": "The Silver Thaw: Eveline began a private comparison against correspondence already in her possession. The missing enclosure remains unaccounted for."
			},
			{
				"label": "Ask Odran Voss for an Independent Dispatch-Receipt Check",
				"silver_thaw_stage": 0, "silver_thaw_choice": "odran_corroborates_receipts",
				"silver_thaw_counterparty": "Master Odran Voss and the existing courier record holders",
				"silver_thaw_obligation": "Request a narrow comparison of dispatch, gate and receiving records; do not expose a protected source or infer authorship from a gap.",
				"note": "The Silver Thaw: an independent receipt comparison was requested through Odran Voss. A missing handover record will remain a gap, not proof of removal."
			},
			{
				"label": "Hold the Reply Until Silvercross Supplies a Certified Copy",
				"silver_thaw_stage": 0, "silver_thaw_choice": "hold_for_silvercross_reply",
				"silver_thaw_counterparty": "The Veyrmark Silvercross Chancery",
				"silver_thaw_obligation": "Request a certified copy and its dispatch receipt before replying; make no accusation and grant no additional authority.",
				"note": "The Silver Thaw: the household held its response pending a certified Silvercross copy and dispatch receipt. The packet's history remains open."
			}
		]
	elif stage == 1:
		var opening: String = str(silver_thaw_state.get("opening_choice", ""))
		var opening_line: String = "The original has not been independently compared."
		if opening == "eveline_reviews_own_letters":
			opening_line = "Eveline's private comparison found matching wording in her own retained correspondence, but it did not supply the absent enclosure or prove what happened in transit."
		elif opening == "odran_corroborates_receipts":
			opening_line = "Odran's preliminary review confirms the dispatch entry and a receiving mark, but the handover interval contains no witnessed list of enclosures."
		elif opening == "hold_for_silvercross_reply":
			opening_line = "Silvercross has sent a certified text of the letter, but the enclosure is still not identified in the copy or in the receiving record."
		title = "THE SILVER THAW · THE CORRIDOR OF COPIES"
		subtitle = "Campaign Day %d · Frostgate Outer Hall · External diplomatic threshold" % campaign_day
		body = "%s A separate Valedorn protocol note from Lord Chamberlain Othric Pell asks that any reply identify Eveline's formal capacity rather than rely on household custom. A short intelligence assessment attributed to Lady Mirena Vaust labels the alleged electoral connection as unverified and withholds its source; that is a caveat, not evidence of wrongdoing. Both offices remain in Valedorn and have communicated by courier; neither officer is physically present at Frostgate. Veyrmark's Grand Duke holds one of the Seven Elector offices, but Eveline does not hold that vote and cannot pledge it. The Outer Hall is an external diplomatic threshold, not permission to cross the Closed Frontier. Its clerk can record receipt and custody, not decide Veyrmark's internal law. Choose the narrowest reply that preserves the evidence and Eveline's actual mandate." % opening_line
		choices = [
			{
				"label": "Let Eveline Issue a Bounded Reply Under Her Existing Envoy Commission",
				"silver_thaw_stage": 1, "silver_thaw_choice": "eveline_issues_bounded_reply",
				"silver_thaw_counterparty": "Lady Eveline Rosenthal and House Garamov's existing delegation",
				"silver_thaw_obligation": "Reply only within the existing written commission; state that co-parenting and former affection confer no extra treaty, Regency or Elector authority.",
				"note": "The Silver Thaw: Eveline issued a bounded reply under her existing envoy commission. No Elector vote, treaty power or household office changed."
			},
			{
				"label": "Require Othric to Cite the Protocol Rule and Intended Recipient",
				"silver_thaw_stage": 1, "silver_thaw_choice": "request_protocol_basis",
				"silver_thaw_counterparty": "Lord Chamberlain Othric Pell's Valedorn protocol office",
				"silver_thaw_obligation": "Ask for the rule, authorized recipient and scope of the request; do not treat precedence as a succession judgment.",
				"note": "The Silver Thaw: Othric's office was asked to identify its protocol basis and intended recipient. No exclusion, legal finding or foreign authority was inferred."
			},
			{
				"label": "Request Mirena's Confidence Grade Without Demanding Her Source",
				"silver_thaw_stage": 1, "silver_thaw_choice": "request_intelligence_provenance",
				"silver_thaw_counterparty": "Lady Mirena Vaust's Valedorn intelligence office",
				"silver_thaw_obligation": "Request the distinction between observation, inference and unverified report; do not compel disclosure of a protected source.",
				"note": "The Silver Thaw: Mirena's office was asked to separate observation from inference and label confidence. Her protected source was not compelled."
			}
		]
	else:
		var corridor: String = str(silver_thaw_state.get("corridor_choice", ""))
		var corridor_line: String = "The correspondence remains in the custody of its existing offices."
		if corridor == "eveline_issues_bounded_reply":
			corridor_line = "Eveline's reply was issued within her existing commission; it did not bind another polity or claim an Elector's voice."
		elif corridor == "request_protocol_basis":
			corridor_line = "Othric's office supplied its protocol citation and recipient category. It did not determine parentage, succession or Eveline's private relationship."
		elif corridor == "request_intelligence_provenance":
			corridor_line = "Mirena's return separates one recorded observation from an unverified inference. Her source remains protected and the inference remains unproved."
		title = "THE SILVER THAW · THE NAME IN THE MARGIN"
		subtitle = "Campaign Day %d · Blackthorne Keep · Dynastic Register and family table" % campaign_day
		body = "%s A later courtesy circular praises Darian as a 'future sovereign' and places his name beside the Valedorn claimant Prince Edric Aldricson. The wording is flattering, but it has no legal force. Edric's direct-line claim concerns the Lion Throne under Valedorn's succession process; Lord Corvin Garamov's place belongs to House Garamov's registered collateral line; Darian is Eldar's acknowledged natural son and has no automatic succession right. These are three different legal positions, not one contest for one chair. Serella remains the established House heir and Keeper of the Dynastic Register. Darian is thirteen, an instructed student, not a claimant, officer, spy or Banner recruit. The earlier market-day crossbow attempt in which Ser Roland Ashcombe took the bolt remains a past attack; no new attempt or assassin identity is inferred. Decide how the boy is included in the answer without making him carry an adult political burden."
		choices = [
			{
				"label": "Let Serella Explain the Registered Order to Darian Privately",
				"silver_thaw_stage": 2, "silver_thaw_choice": "serella_explains_register",
				"silver_thaw_counterparty": "Serella Garamov and Darian Garamov",
				"silver_thaw_obligation": "Explain acknowledgement, the existing heir order and the difference between family belonging and legal succession; make no amendment to the Register.",
				"note": "The Silver Thaw: Serella explained the existing Register to Darian privately. His acknowledged family status and Serella's heirship remain unchanged."
			},
			{
				"label": "Let Darian Draft a Personal Reply Under Parental and Preceptor Supervision",
				"silver_thaw_stage": 2, "silver_thaw_choice": "darian_writes_personal_reply",
				"silver_thaw_counterparty": "Darian Garamov, with Eldar, Eveline and Edran Thalen",
				"silver_thaw_obligation": "Mark the draft as personal and unsent; review its wording with his parents and Edran. It is not an official instruction, appointment or succession instrument.",
				"note": "The Silver Thaw: Darian prepared a supervised personal draft and did not send it as an official dispatch. No command, office, military status or succession right was created."
			},
			{
				"label": "Have Eldar and Eveline Answer; Keep Darian Out of Official Correspondence",
				"silver_thaw_stage": 2, "silver_thaw_choice": "eldar_declines_direct_contact",
				"silver_thaw_counterparty": "Eldar Garamov and Lady Eveline Rosenthal",
				"silver_thaw_obligation": "Adults answer the official correspondence; Darian remains informed as a family member but is not made a diplomatic instrument.",
				"note": "The Silver Thaw: Eldar and Eveline answered through their existing authority and kept Darian outside official correspondence. His family standing and legal status did not change."
			}
		]
	return {
		"id": "silver_thaw_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

func _can_resolve_silver_thaw_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("silver_thaw_stage", -1))
	var choice_id: String = str(choice.get("silver_thaw_choice", ""))
	if stage < 0 or stage >= SILVER_THAW_STAGE_COUNT:
		return false
	if stage != int(silver_thaw_state.get("stage", 0)) or stage != int(silver_thaw_state.get("pending_stage", -1)):
		return false
	if not (SILVER_THAW_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	if int(choice.get("sm", 0)) != 0 or int(choice.get("grain", 0)) != 0:
		return false
	var permitted_keys: Array[String] = [
		"label", "silver_thaw_stage", "silver_thaw_choice",
		"silver_thaw_counterparty", "silver_thaw_obligation", "note"
	]
	for key_v: Variant in choice.keys():
		if not permitted_keys.has(str(key_v)):
			return false
	return not str(choice.get("silver_thaw_counterparty", "")).strip_edges().is_empty() and not str(choice.get("silver_thaw_obligation", "")).strip_edges().is_empty()

func _resolve_silver_thaw_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("silver_thaw_stage", -1))
	var choice_id: String = str(choice.get("silver_thaw_choice", ""))
	var history: Array = silver_thaw_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	silver_thaw_state["choice_history"] = history.slice(maxi(0, history.size() - SILVER_THAW_STAGE_COUNT), history.size())
	var ledger: Array = silver_thaw_state.get("obligation_ledger", []) as Array
	ledger.append({
		"day": campaign_day,
		"counterparty": str(choice.get("silver_thaw_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("silver_thaw_obligation", "")).strip_edges()
	})
	silver_thaw_state["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - SILVER_THAW_STAGE_COUNT), ledger.size())

	if stage == 0:
		silver_thaw_state["opening_choice"] = choice_id
		match choice_id:
			"eveline_reviews_own_letters":
				silver_thaw_state["status"] = "private_review_requested"
			"odran_corroborates_receipts":
				silver_thaw_state["status"] = "independent_corroboration_requested"
			"hold_for_silvercross_reply":
				silver_thaw_state["status"] = "reply_held"
		silver_thaw_state["stage"] = 1
		silver_thaw_state["pending_stage"] = -1
		silver_thaw_state["next_offer_day"] = campaign_day + SILVER_THAW_INTERVAL_DAYS
		add_chronicle("The Silver Thaw: the opening response was recorded as %s. The packet's missing enclosure remains unresolved; Eveline's parental and envoy roles remain distinct." % choice_id)
	elif stage == 1:
		silver_thaw_state["corridor_choice"] = choice_id
		match choice_id:
			"eveline_issues_bounded_reply":
				silver_thaw_state["status"] = "bounded_envoy_reply"
			"request_protocol_basis":
				silver_thaw_state["status"] = "protocol_basis_requested"
			"request_intelligence_provenance":
				silver_thaw_state["status"] = "intelligence_provenance_requested"
		silver_thaw_state["stage"] = 2
		silver_thaw_state["pending_stage"] = -1
		silver_thaw_state["next_offer_day"] = campaign_day + SILVER_THAW_INTERVAL_DAYS
		add_chronicle("The Silver Thaw: the Silvercross response path was recorded as %s. No Elector vote, treaty authority or political finding was created." % choice_id)
	else:
		silver_thaw_state["final_choice"] = choice_id
		match choice_id:
			"serella_explains_register":
				silver_thaw_state["status"] = "register_explained"
			"darian_writes_personal_reply":
				silver_thaw_state["status"] = "personal_reply_drafted_not_sent"
			"eldar_declines_direct_contact":
				silver_thaw_state["status"] = "parental_reply_only"
		silver_thaw_state["stage"] = SILVER_THAW_STAGE_COUNT
		silver_thaw_state["pending_stage"] = -1
		add_chronicle("The Silver Thaw closed as %s. Darian remains an acknowledged son without automatic succession; Serella remains the established heir, and Eveline remains an independent co-parent and bounded envoy." % str(silver_thaw_state.get("status", "")))
	silver_thaw_state["last_resolved_day"] = campaign_day


const SIX_CHARACTER_CYCLE_FIRST_DAY: int = 36
const SIX_CHARACTER_CYCLE_STAGE_COUNT: int = 6
const SIX_CHARACTER_CYCLE_INTERVAL_DAYS: int = 5
const SIX_CHARACTER_CYCLE_CHOICE_IDS: Array = [
	["audit_mount_readiness", "secure_steppe_access", "hold_heavy_lancers"],
	["separate_grain_claims", "publish_deliverable_register", "request_audited_trade"],
	["protect_live_witness", "verify_custody_name", "defer_name_until_corroborated", "allow_halvar_independent_hunt"],
	["audit_creditor_claims", "disclose_household_exposure", "negotiate_personal_repayment"],
	["survey_forest_blazes", "hear_local_route_claims", "enforce_tariffs_with_safe_access"],
	["protect_neutral_triage", "restore_linen_cycle", "publish_medical_shortage"]
]
const SIX_CHARACTER_CYCLE_STATUS_VALUES: Array = [
	"not_started", "seraphine_audit_recorded", "amara_grain_register_recorded",
	"warden_process_recorded", "corvin_account_recorded", "torren_frontier_recorded",
	"sela_medical_protocol_recorded", "complete", "legacy_migrated_not_retroactive"
]

const THREE_SEAL_CRISIS_FIRST_DAY: int = 161
const THREE_SEAL_CRISIS_STAGE_COUNT: int = 3
const THREE_SEAL_CRISIS_INTERVAL_DAYS: int = 14
const THREE_SEAL_CRISIS_STAGE_CHOICE_IDS: Array = [
	["preserve_separate_instruments", "request_silvercross_collation", "request_three_scopes"],
	["accept_separate_scope", "request_witnessed_cross_check", "keep_cover_sheet_sealed"],
	["publish_separate_limits", "keep_identity_restricted", "refer_cover_sheet_for_review"]
]
const THREE_SEAL_CRISIS_STATUS_VALUES: Array = [
	"not_started", "separate_custody_requested", "silvercross_collation_requested",
	"three_scopes_requested", "separate_scopes_accepted", "witnessed_comparison_ordered",
	"cover_sheet_restricted", "public_scope_recorded", "private_notice_recorded",
	"origin_review_pending", "legacy_migrated_not_retroactive"
]

func _default_six_character_cycle_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": SIX_CHARACTER_CYCLE_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"status": "not_started", "warden_identity_known": false,
		"choice_history": [], "obligation_ledger": []
	}

func _sanitize_six_character_cycle_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_six_character_cycle_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if campaign_day >= SIX_CHARACTER_CYCLE_FIRST_DAY:
			state["stage"] = SIX_CHARACTER_CYCLE_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, SIX_CHARACTER_CYCLE_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(SIX_CHARACTER_CYCLE_FIRST_DAY, int(source.get("next_offer_day", SIX_CHARACTER_CYCLE_FIRST_DAY)))
	state["pending_stage"] = int(source.get("pending_stage", -1)) if int(source.get("pending_stage", -1)) == stage and stage < SIX_CHARACTER_CYCLE_STAGE_COUNT else -1
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var saved_status: String = str(source.get("status", "not_started"))
	state["status"] = saved_status if SIX_CHARACTER_CYCLE_STATUS_VALUES.has(saved_status) else "not_started"
	var history: Array = []
	var seen: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			if not (SIX_CHARACTER_CYCLE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), history.size())
	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			obligations.append({"day": day, "counterparty": counterparty.substr(0, 96), "obligation": obligation.substr(0, 280)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), obligations.size())
	var verified_name: bool = false
	for record_v: Variant in history:
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == 2 and str(record.get("choice_id", "")) == "verify_custody_name":
			verified_name = true
	state["warden_identity_known"] = bool(source.get("warden_identity_known", false)) and verified_name and stage >= 3
	return state

func offer_six_character_cycle_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(six_character_cycle.get("stage", 0))
	if campaign_day < SIX_CHARACTER_CYCLE_FIRST_DAY or campaign_day < int(six_character_cycle.get("next_offer_day", SIX_CHARACTER_CYCLE_FIRST_DAY)):
		return
	if stage >= SIX_CHARACTER_CYCLE_STAGE_COUNT:
		return
	if int(halvar_reckoning.get("stage", 0)) < HALVAR_RECKONING_STAGE_COUNT:
		return
	var other_pending: Array = [
		int(halvar_reckoning.get("pending_stage", -1)),
		int(eighth_measure.get("pending_stage", -1)),
		int(valedorn_rivalry.get("pending_stage", -1)),
		int(four_ledgers_state.get("pending_stage", -1)),
		int(black_stair_rivalry.get("pending_stage", -1)),
		int(sanctuary_cold_war.get("pending_stage", -1)),
		int(weir_ford_state.get("pending_stage", -1)),
		int(three_seal_crisis.get("pending_stage", -1)),
		int(silver_thaw_state.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(six_character_cycle.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(six_character_cycle.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_six_character_cycle_dispatch(stage)
	if dispatch.is_empty():
		return
	six_character_cycle["pending_stage"] = stage
	six_character_cycle["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _six_character_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String) -> Dictionary:
	return {
		"label": label,
		"six_character_cycle_stage": stage,
		"six_character_cycle_choice": choice_id,
		"six_character_cycle_counterparty": counterparty,
		"six_character_cycle_obligation": obligation,
		"note": note
	}

func _build_six_character_cycle_dispatch(stage: int) -> Dictionary:
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	var choices: Array = []
	match stage:
		0:
			title = "THE WINTER LEDGER · THE IRON HOOF"
			subtitle = "Campaign Day %d · Blackthorne · Seraphine Ashford" % campaign_day
			body = "A riderless Black Banner campaign horse returns with its saddle fastened and one swollen forehoof. No body, route or attacker is identified. Seraphine asks why a horse has been counted as campaign-ready when it cannot safely march. The quartermaster's planning sheet groups 360–420 campaign mounts and estimates 3–4 tonnes of fodder per day; those are planning figures to audit, not a new troop pool or a debit from human winter grain. Roderic Vale still commands the cavalry arm and Aldwin Crowe retains field deployment. Seraphine commands her assigned heavy/shock company and may challenge the order, but cannot commit the whole arm. Khasar Tegin can trade space for fatigue with mobile remounts; Tumar Bek controls bargaining leverage over particular water and grazing access, not an unlimited horse reserve; Marshal Severan Korr prepares roads and trenches to make a heavy charge predictable. The gorge where Seraphine helped recover Eldar cannot become a universal cavalry doctrine. Choose what the command should verify before the next movement."
			choices = [
				_six_character_choice("Order a witnessed horse-by-horse readiness audit", stage, "audit_mount_readiness", "Seraphine Ashford and the cavalry quartermaster", "Separate fit, short-task, exhausted, reserve and transport mounts; reconcile feed estimates and actual days of endurance before a march order.", "Seraphine's mount-readiness audit was ordered. Campaign mount planning figures remain provisional until reconciled; no fodder or troop total changed."),
				_six_character_choice("Ask Tumar Bek to negotiate bounded water and grazing access", stage, "secure_steppe_access", "Tumar Bek and the relevant Steppe grazing custodians", "Request time-limited access terms with named sources, route limits and a review date; do not grant perpetual grazing rights or foreign command.", "A bounded Steppe access negotiation was requested. No water, grazing or safe-passage right is presumed until agreed."),
				_six_character_choice("Keep the heavy lancers back from prepared narrow ground", stage, "hold_heavy_lancers", "Roderic Vale, Aldwin Crowe and Seraphine Ashford", "Keep a reserve and support dismounted engineers where terrain is unsuitable; accept slower movement rather than commit exhausted mounts to a prepared pass.", "The heavy-lancer deployment was held pending terrain and readiness review. The decision trades speed for reduced exposure; no battle outcome is presumed.")
			]
		1:
			title = "THE WINTER LEDGER · THE GRANARY WITH TWO DOORS"
			subtitle = "Campaign Day %d · Rimegard · Princess Amara Garam" % campaign_day
			body = "Princess Amara finds the imperial granary full while a district's request remains unmet. The ledgers disagree because grain is counted as stored, pledged against military obligations, reserved for seed, spoiled, or physically deliverable; the same expected harvest may appear in more than one institution's planning. No theft is established and no quantity is available merely because it appears in a ledger. Rimegard's old-regime patrons, including those who shelter Bastian Harrow, press Amara to treat the Second Garamov Compact as temporary after Rovan III. Lord Arcten Varr argues that northern security cannot be reduced to accounting. Emperor Darius Varkhan can offer Ashen charters and transport access whose price is long-term influence. Eldar and Serella are potential negotiating counterparts, not guaranteed suppliers. Choose an audit or a negotiation that names both the grain and the obligation attached to it."
			choices = [
				_six_character_choice("Separate stored, pledged, seed, spoiled and deliverable grain", stage, "separate_grain_claims", "Rimegard granary stewards and imperial auditors", "Reconcile physical sacks, ownership, prior pledges, seed reserve and transport capacity without releasing grain or rewriting the Second Compact.", "Amara's five-category grain audit was requested. No stock was released and no overlapping claim was declared fraudulent."),
				_six_character_choice("Publish a deliverable-supply register with uncertainty marked", stage, "publish_deliverable_register", "Princess Amara and the provincial storehouse stewards", "Publish only verified deliverable quantities and explicitly retain disputed, pledged and untransportable amounts as separate entries.", "A deliverable-supply register was requested. The imperial headline reserve is not treated as food already received by a district."),
				_six_character_choice("Request audited trade terms with the Domain before accepting an Ashen charter", stage, "request_audited_trade", "Princess Amara, House Garamov and the relevant grain carriers", "Compare price, transport, inspection, default and emergency clauses on both sides; do not promise a harvest, border right, alliance or military access.", "Amara's audited Domain-trade proposal was requested. No grain delivery, Compact amendment or Ashen charter was accepted by this choice.")
			]
		2:
			title = "THE WINTER LEDGER · THE MAN WHO SIGNED"
			subtitle = "Campaign Day %d · Rimegard · Bitterglass custody evidence" % campaign_day
			body = "Odran Voss has a possible witness inside Harrow's retinue: the former Bitterglass Custody Warden, still concealed and not yet identified to the Domain. The Warden can explain an irregular transfer entry that he signed, but a signature does not prove who physically killed Elira, and a missing receipt is not a confession. Halvar's fifteen Unpardoned remain outside the border; his oath and independent command are not transferred to Odran. Odran requires a living witness, a protected source chain and at least two independently corroborated evidence fragments before asking the court to rely on a name. Harrow keeps the Warden close because the same signature that implicates the custody chain can expose the Warden's own knowing decision. Choose how to protect or verify the witness without treating capture as conviction."
			choices = [
				_six_character_choice("Protect the living witness and preserve a voluntary interview", stage, "protect_live_witness", "Master Odran Voss and the concealed custody witness", "Keep the witness alive, avoid coercion, record what he personally knows and protect the route by which the account can be independently checked.", "Odran was asked to prioritize the witness's survival and an uncoerced account. The Warden remains unidentified and no guilt finding is entered.")
			]
			if int(halvar_reckoning.get("evidence_fragments", 0)) >= 2:
				choices.append(_six_character_choice("Match the custody transfer against an independent Rimegard duty return", stage, "verify_custody_name", "Master Odran Voss and the independent Rimegard record custodian", "Require at least two pre-existing evidence fragments and a separately held duty return before identifying the Warden; a name match does not prove murder or complete the case.", "The custody name check was authorized against independent records. Identity may be disclosed only after the second-source match; culpability and the killing act remain separate questions."))
			else:
				choices.append(_six_character_choice("Keep the name sealed until a second independent source is available", stage, "defer_name_until_corroborated", "Master Odran Voss and the concealed custody witness", "Preserve the existing fragments and seek an independent duty return; do not disclose a name or convert a single signature into a verdict.", "Odran deferred identification because the two-source threshold is not met. The Warden remains unnamed in the campaign record."))
			choices.append(_six_character_choice("Leave Halvar's independent hunt under its existing limits", stage, "allow_halvar_independent_hunt", "Halvar Garamov and the fifteen Unpardoned", "Do not send a false location or use the band as bait; preserve the border oath and keep witness capture separate from an execution order.", "Halvar's independent hunt remains his own decision. No target location, border crossing or successful capture is invented."))
		3:
			title = "THE WINTER LEDGER · THE COLLATERAL NAME"
			subtitle = "Campaign Day %d · House Garamov · Corvin's private account" % campaign_day
			var warden_line: String = "The Rimegard roster does not yet support a reliable personal identification; the witness remains referred to by office."
			if bool(six_character_cycle.get("warden_identity_known", false)):
				warden_line = "A second-source match names the former custodian as Zarek Shivergaol. The match identifies the man, not the hand that killed Elira; Zarek's signature and testimony still require independent corroboration."
			body = "Lord Corvin Garamov receives no repayment demand, only a notice that his private account has been assigned from Factor Osvan Pell to Master Severic Nhal. The original family crisis that Eldar helped him survive at twenty-two remains private; do not invent its nature, parentage or a new succession claim. Corvin is behind Serella in the registered line, not a rival heir by default. The creditors offer manageable extensions and recognition, hoping his wounded pride will make a family obligation look like a negotiable instrument. "+warden_line+" Eldar's old sacrifice cannot be repaid by another gift and cannot be turned into a claim against the Dynastic Register. Choose whether to expose the account, examine its provenance or make Corvin responsible for his own terms."
			choices = [
				_six_character_choice("Request independent authentication of the assigned creditor account", stage, "audit_creditor_claims", "Corvin Garamov, Factor Osvan Pell and Master Severic Nhal", "Compare the original notes, assignment chain, dates and notices through separate custodians; invent no principal, maturity or collateral not present in the documents.", "Corvin's creditor claims were referred for independent authentication. No debt amount, treason finding or succession change was entered."),
				_six_character_choice("Disclose the household exposure confidentially to the family register", stage, "disclose_household_exposure", "Corvin Garamov and Serella Garamov's register office", "Record only the verified assignment and conflict of interest; keep the private age-twenty-two crisis private unless Corvin chooses to disclose it.", "Corvin's verified creditor exposure was referred for confidential dynastic recording. His place in the registered succession line is unchanged."),
				_six_character_choice("Let Corvin negotiate and repay from his own household account", stage, "negotiate_personal_repayment", "Corvin Garamov and his lawful creditor", "Require written terms, a clear release and no claim on House assets or the succession register; no repayment is presumed without a funded instruction.", "Corvin was left responsible for negotiating his own documented obligation. No treasury debit or family guarantee was created.")
			]
		4:
			title = "THE WINTER LEDGER · THE BUCKLES ON THE CAIRN"
			subtitle = "Campaign Day %d · Crowglass Forest · Torren Reed" % campaign_day
			body = "Torren Reed finds rusted patrol buckles stacked beside a boundary cairn. They were removed deliberately, but the buckles alone do not establish death, desertion or treason. Crowglass has two overlapping maps: the Domain's formal tariff and patrol survey, and older forestry, charcoal, salt and winter-access practices known to local households. Some blazes are illegal diversions tied to Factor Renna Vey's paymasters and Kharven Sorn's guides; others may mark lawful or tolerated access. Torren commands field reconnaissance, not Odran's political-source network. A patrol report is limited by fog, time and line of sight. Choose how to separate false markers, local necessity and paid sabotage without inventing a new road or adding scouts."
			choices = [
				_six_character_choice("Survey the blazes and cairn with a second independent patrol", stage, "survey_forest_blazes", "Torren Reed and the existing scout roster", "Record dated bearings, cut marks, weather and repeat observations; do not infer a route or casualty from a buckle alone.", "A paired Crowglass marker survey was ordered using existing scout billets. No route or patrol outcome is presumed."),
				_six_character_choice("Hear local timber and salt users before closing the track", stage, "hear_local_route_claims", "Torren Reed and the affected Crowglass households", "Record attributed claims, lawful rights and tariff evasion separately; do not promise immunity or legalize an unlicensed crossing by conversation.", "Local Crowglass route claims were referred for review. The patrol will distinguish winter necessity from paid diversion."),
				_six_character_choice("Enforce the existing tariff while preserving lawful winter access", stage, "enforce_tariffs_with_safe_access", "Torren Reed and the Frostgate Exchange Yard officers", "Apply existing toll rules consistently, mark verified customary access for legal review and do not create a new route or fee exemption.", "Existing frontier tariffs remain in force while lawful access claims are separately recorded. No boundary, road or garrison changed.")
			]
		5:
			title = "THE WINTER LEDGER · SEVEN LENGTHS"
			subtitle = "Campaign Day %d · Thornhall · Sela Fen" % campaign_day
			body = "Sela Fen opens the linen chest and finds seven clean lengths. Two wounded patients from opposing houses need attention; their rank and feud do not change the severity of their injuries. Clean bandages are not the whole stock: used linen must be collected, washed, boiled, dried and inspected, consuming water, fuel, time and hands. Winter delays drying. Maelin Thornhart needs a record that does not turn treatment into a feud verdict; Garran Veld wants the wounded protected without pretending blood-feud obligations vanish; Aurelian IX can offer sanctuary support that also carries separate ecclesiastical interests. Sela cannot cure every patient or create supplies. Choose the medical protocol that can be maintained after the first tent is cleared."
			choices = [
				_six_character_choice("Keep triage impartial and separate medical notes from blame", stage, "protect_neutral_triage", "Sela Fen and the Thornwald field hospital", "Record injury, treatment, material use and transfer condition; do not disclose a patient's identity beyond lawful need or write a medical opinion as a verdict.", "Sela's impartial triage and restricted medical-record protocol was requested. No patient is declared saved by the order."),
				_six_character_choice("Restore the linen cycle before accepting more patients", stage, "restore_linen_cycle", "Sela Fen, the Thornhall laundry stewards and the hospital quartermaster", "Count clean, used, washing, boiling and drying stock separately; secure water, fuel and labor through existing stores without inventing a new medical stockpile.", "The linen-cycle audit was ordered. Clean lengths remain finite and no medical inventory was created."),
				_six_character_choice("Publish the shortage to Maelin, Garran and the Church separately", stage, "publish_medical_shortage", "Empress Maelin, Garran Veld and Pontiff-King Aurelian IX", "Send each authority the same verified shortage figures but ask each to answer only within its jurisdiction; no joint sanctuary, treatment order or feud settlement is presumed.", "Sela's verified medical shortage was reported to the three authorities separately. Their jurisdictions and the patients' outcomes remain distinct.")
			]
		_:
			return {}
	return {"id": "six_character_cycle_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

func _can_resolve_six_character_cycle_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("six_character_cycle_stage", -1))
	var choice_id: String = str(choice.get("six_character_cycle_choice", ""))
	if stage < 0 or stage >= SIX_CHARACTER_CYCLE_STAGE_COUNT:
		return false
	if stage != int(six_character_cycle.get("stage", 0)) or stage != int(six_character_cycle.get("pending_stage", -1)):
		return false
	if not (SIX_CHARACTER_CYCLE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	if stage == 2 and choice_id == "verify_custody_name" and int(halvar_reckoning.get("evidence_fragments", 0)) < 2:
		return false
	var permitted: Array[String] = ["label", "six_character_cycle_stage", "six_character_cycle_choice", "six_character_cycle_counterparty", "six_character_cycle_obligation", "note"]
	for key_v: Variant in choice.keys():
		if not permitted.has(str(key_v)):
			return false
	return not str(choice.get("six_character_cycle_counterparty", "")).strip_edges().is_empty() and not str(choice.get("six_character_cycle_obligation", "")).strip_edges().is_empty()

func _resolve_six_character_cycle_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("six_character_cycle_stage", -1))
	var choice_id: String = str(choice.get("six_character_cycle_choice", ""))
	var history: Array = six_character_cycle.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	six_character_cycle["choice_history"] = history.slice(maxi(0, history.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), history.size())
	var obligations: Array = six_character_cycle.get("obligation_ledger", []) as Array
	obligations.append({"day": campaign_day, "counterparty": str(choice.get("six_character_cycle_counterparty", "")).strip_edges(), "obligation": str(choice.get("six_character_cycle_obligation", "")).strip_edges()})
	six_character_cycle["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), obligations.size())
	if stage == 2 and choice_id == "verify_custody_name":
		six_character_cycle["warden_identity_known"] = true
	var status_by_stage: Array[String] = [
		"seraphine_audit_recorded", "amara_grain_register_recorded", "warden_process_recorded",
		"corvin_account_recorded", "torren_frontier_recorded", "sela_medical_protocol_recorded"
	]
	six_character_cycle["status"] = status_by_stage[stage]
	six_character_cycle["stage"] = stage + 1
	six_character_cycle["pending_stage"] = -1
	six_character_cycle["last_resolved_day"] = campaign_day
	six_character_cycle["next_offer_day"] = campaign_day + SIX_CHARACTER_CYCLE_INTERVAL_DAYS if stage < SIX_CHARACTER_CYCLE_STAGE_COUNT - 1 else campaign_day + 1
	if stage == SIX_CHARACTER_CYCLE_STAGE_COUNT - 1:
		six_character_cycle["status"] = "complete"
	var chronicle_line: String = str(choice.get("note", "The Winter Ledger decision was recorded."))
	if stage == 2 and choice_id == "verify_custody_name":
		chronicle_line += " A second-source roster match identifies Zarek Shivergaol; the match does not prove that he killed Elira or establish the whole custody chain."
	add_chronicle(chronicle_line)

func _six_character_cycle_parley_reply(char_id: String) -> String:
	match char_id:
		"seraphine_ashford":
			return "Seraphine sets one frosted bridle beside the readiness sheet. \"A mount on a list is not a mount fit for the pass. Roderic commands the arm, Aldwin assigns the field, and I will answer for the company actually given to me.\""
		"amara_garam":
			return "Amara turns the ledger so the column headings face you. \"Stored is not pledged; pledged is not deliverable; deliverable is not yet in a district's hands. I will not call a full granary a full winter.\""
		"odran_voss":
			if bool(six_character_cycle.get("warden_identity_known", false)):
				return "Odran keeps the source register closed. \"The independent return supports the name Zarek Shivergaol. It does not tell us who struck the fatal blow. I need the living man's own account and corroboration before I ask a court to decide anything.\""
			return "Odran keeps the witness's location outside the open report. \"A name without a second source is a risk to a living man, not a finding. Keep the Warden alive; do not turn a rumor into an order.\""
		"zarek_shivergaol":
			if not bool(six_character_cycle.get("warden_identity_known", false)):
				return "The former warden refuses to confirm his identity while the custody chain remains unverified."
			return "Zarek looks at the old transfer entry. \"I signed what I knew was irregular. I will not tell you I saw what I did not see. Ask me about the order, the register and my own hand. Do not ask me to invent the killing.\""
		"corvin_garamov":
			return "Corvin folds the creditor notice along its original crease. \"I do not need Eldar to pay it. I need the account examined without strangers deciding what his sacrifice meant to me.\""
		"torren_reed":
			return "Torren lays the buckle beside the cairn sketch. \"The men removed their insignia. That is an act. It is not yet a casualty list, a confession or a map.\""
		"sela_fen":
			return "Sela counts the clean lengths again. \"I can tell you what a wound needs and what the tent has left. I cannot promise the patient will live because a lord prefers the report.\""
		_:
			return "The matter remains open to the evidence and obligations recorded in the Winter Ledger."

const WINTER_BROKEN_MEASURES_FIRST_DAY: int = 66
const WINTER_BROKEN_MEASURES_STAGE_COUNT: int = 5
const WINTER_BROKEN_MEASURES_INTERVAL_DAYS: int = 5
const WINTER_BROKEN_MEASURES_STAGE_LOCATIONS: Array = [
	"blackthorne_keep", "wolfcross", "frostgate_outer_hall", "whitebarrow", "blackthorne_keep"
]
const WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS: Array = [
	["commission_forage_audit", "mark_lot_disputed", "request_origin_rolls"],
	["commission_daylight_trace", "preserve_tracks_no_pursuit", "request_brenna_consent"],
	["fund_neutral_collation", "request_separate_terms", "decline_private_release"],
	["issue_capped_eight_tonnes", "maintain_public_claim", "record_offer_without_settlement"],
	["publish_verified_findings", "request_lawful_rimegard_channel", "seal_unverified_letter"]
]
const WINTER_BROKEN_MEASURES_STATUS_VALUES: Array = [
	"not_started", "forage_audit_ordered", "lot_disputed", "origin_rolls_requested",
	"daylight_trace_ordered", "tracks_preserved_no_pursuit", "tracker_consent_requested",
	"neutral_collation_funded", "separate_terms_requested", "private_release_declined",
	"restitution_dispatched_unreceived", "public_claim_maintained", "discount_offer_recorded",
	"verified_findings_published", "lawful_witness_channel_requested", "unverified_letter_sealed",
	"legacy_migrated_not_retroactive"
]

const FIVE_ACCOUNTS_FIRST_DAY: int = 380
const FIVE_ACCOUNTS_STAGE_COUNT: int = 5
const FIVE_ACCOUNTS_INTERVAL_DAYS: int = 5
const FIVE_ACCOUNTS_STAGE_LOCATIONS: Array = ["rimegard", "valedorn_city", "krakens_reach", "tiravel", "silvercross"]
const FIVE_ACCOUNTS_STAGE_CHOICE_IDS: Array = [
	["fund_grain_audit", "request_paired_tally", "preserve_provisional_claim"],
	["fund_charter_review", "withhold_forfeiture_recognition", "seek_neutral_arbitration"],
	["fund_payroll_audit", "mediate_verified_arrears", "decline_company_contract"],
	["fund_channel_survey", "negotiate_temporary_passage", "reserve_border_judgment"],
	["fund_archive_provenance", "exclude_confession_as_proof", "request_witness_protection"]
]
const FIVE_ACCOUNTS_STATUS_VALUES: Array = ["not_started", "active", "complete", "legacy_migrated_not_retroactive"]

func _default_winter_broken_measures_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": WINTER_BROKEN_MEASURES_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "road_choice": "", "diplomacy_choice": "",
		"restitution_choice": "", "final_choice": "", "released_tonnes": 0,
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

func _sanitize_winter_broken_measures_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_winter_broken_measures_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if campaign_day >= WINTER_BROKEN_MEASURES_FIRST_DAY:
			state["stage"] = WINTER_BROKEN_MEASURES_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, WINTER_BROKEN_MEASURES_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(WINTER_BROKEN_MEASURES_FIRST_DAY, int(source.get("next_offer_day", WINTER_BROKEN_MEASURES_FIRST_DAY)))
	state["pending_stage"] = int(source.get("pending_stage", -1)) if int(source.get("pending_stage", -1)) == stage and stage < WINTER_BROKEN_MEASURES_STAGE_COUNT else -1
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var field_names: Array[String] = ["opening_choice", "road_choice", "diplomacy_choice", "restitution_choice", "final_choice"]
	for stage_index: int in range(field_names.size()):
		var saved_choice: String = str(source.get(field_names[stage_index], ""))
		state[field_names[stage_index]] = saved_choice if (WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS[stage_index] as Array).has(saved_choice) else ""
	state["released_tonnes"] = clampi(int(source.get("released_tonnes", 0)), 0, 8)
	var saved_status: String = str(source.get("status", "not_started"))
	state["status"] = saved_status if WINTER_BROKEN_MEASURES_STATUS_VALUES.has(saved_status) else "not_started"

	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			if not (WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), history.size())

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			obligations.append({"day": day, "counterparty": counterparty.substr(0, 96), "obligation": obligation.substr(0, 280)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), obligations.size())
	return state

func _winter_broken_measures_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String, sm_cost: int = 0, grain_cost: int = 0) -> Dictionary:
	var choice: Dictionary = {
		"label": label,
		"winter_broken_measures_stage": stage,
		"winter_broken_measures_choice": choice_id,
		"winter_broken_measures_counterparty": counterparty,
		"winter_broken_measures_obligation": obligation,
		"note": note
	}
	if sm_cost > 0:
		choice["sm"] = -sm_cost
		choice["required_sm"] = sm_cost
	if grain_cost > 0:
		choice["grain"] = -grain_cost
		choice["required_grain"] = grain_cost
	return choice

func offer_winter_broken_measures_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(winter_broken_measures.get("stage", 0))
	if stage >= WINTER_BROKEN_MEASURES_STAGE_COUNT or campaign_day < WINTER_BROKEN_MEASURES_FIRST_DAY:
		return
	if campaign_day < int(winter_broken_measures.get("next_offer_day", WINTER_BROKEN_MEASURES_FIRST_DAY)):
		return
	if int(six_character_cycle.get("stage", 0)) < SIX_CHARACTER_CYCLE_STAGE_COUNT or int(six_character_cycle.get("pending_stage", -1)) >= 0:
		return
	if player_location_id != str(WINTER_BROKEN_MEASURES_STAGE_LOCATIONS[stage]):
		return
	var other_pending: Array = [
		int(halvar_reckoning.get("pending_stage", -1)),
		int(eighth_measure.get("pending_stage", -1)),
		int(valedorn_rivalry.get("pending_stage", -1)),
		int(four_ledgers_state.get("pending_stage", -1)),
		int(black_stair_rivalry.get("pending_stage", -1)),
		int(sanctuary_cold_war.get("pending_stage", -1)),
		int(weir_ford_state.get("pending_stage", -1)),
		int(three_seal_crisis.get("pending_stage", -1)),
		int(silver_thaw_state.get("pending_stage", -1)),
		int(six_character_cycle.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(winter_broken_measures.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(winter_broken_measures.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_winter_broken_measures_dispatch(stage)
	if dispatch.is_empty():
		return
	winter_broken_measures["pending_stage"] = stage
	winter_broken_measures["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_winter_broken_measures_dispatch(stage: int) -> Dictionary:
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	var choices: Array = []
	match stage:
		0:
			title = "THE WINTER OF BROKEN MEASURES · THE BALE THAT BREATHES"
			subtitle = "Campaign Day %d · Blackthorne Keep · Forage condition and receiving records" % campaign_day
			body = "A civilian restitution consignment has reached the Keep's ordinary receiving yard with its outer seal intact. A stablehand opens one bale after a mare refuses the feed: the outer layer is dry, but the centre is damp and warmer than the surrounding stack. The observation makes that bale suspect; it does not condemn every bale or prove deliberate spoilage. The manifest records gross weight but not moisture condition, storage interval or the handover between carriers. Grain, seed, fodder, payment, dispatch and usable receipt remain separate facts. Tristan can assess whether forage is fit for House Garamov's private riding mounts; he does not command Harlan Wycliffe's Banner transport or the 360–420 campaign-horse pool. The lot remains under the existing store officers' custody. Choose whether to fund a witnessed inspection, mark the inspected lot disputed without issuing it, or request the dated origin and handover rolls. No unreceived supply is added to the reserve."
			if treasury_sm >= 16:
				choices.append(_winter_broken_measures_choice("Fund a Witnessed Forage-and-Load Audit (−16 SM)", stage, "commission_forage_audit", "Tristan Valehart and the existing receiving clerks", "Pay for a witnessed inspection of the opened bale, adjacent bales, binding, tare, gross weight and dated custody entries; do not infer the condition of uninspected cargo.", "The Winter of Broken Measures: a witnessed forage-and-load audit was funded (−16 SM). The opened bale remains the only confirmed suspect item; no shipment-wide spoilage or culprit was recorded.", 16))
			choices.append(_winter_broken_measures_choice("Mark the Inspected Lot Disputed; Keep It Out of Feed Issue", stage, "mark_lot_disputed", "The existing store officers and Tristan Valehart", "Keep the inspected lot outside feed issue pending an ordinary witnessed check; do not create a new store, inventory pool or assume that all forage is unsafe.", "The Winter of Broken Measures: the inspected lot was marked disputed and withheld from feed issue under existing custody. No cause, quantity or loss was invented."))
			choices.append(_winter_broken_measures_choice("Request the Dated Origin and Handover Rolls", stage, "request_origin_rolls", "The originating carrier and receiving clerks", "Request the dated dispatch, loading, carrier and receiving records before assigning a cause; a seal and a weight are not a quality certificate.", "The Winter of Broken Measures: the original dispatch and handover rolls were requested. The manifest remains a record of declared weight, not proof of usable delivery."))
		1:
			title = "THE WINTER OF BROKEN MEASURES · THE ROAD THAT CANNOT CARRY THE CLAIM"
			subtitle = "Campaign Day %d · Wolfcross · Local knowledge and patrol restraint" % campaign_day
			var opening_context: String = "The opening lot remains disputed; no inspection result is presumed."
			match str(winter_broken_measures.get("opening_choice", "")):
				"commission_forage_audit":
					opening_context = "The funded inspection confirms only the opened bale is suspect; uninspected forage is not condemned."
				"mark_lot_disputed":
					opening_context = "The inspected lot remains outside feed issue under existing custody; its condition has not been widened to the rest of the consignment."
				"request_origin_rolls":
					opening_context = "The origin and handover rolls have been requested, but no carrier copy has yet arrived; the request itself proves no diversion."
			body = opening_context + " Brenna Wolfwalker lays her carved tally beside the snow-marked route notes. It records scouts who did not return; it does not say how or why they failed to return. Fresh wheel-ruts narrow before the Longdark locality, but snowfall has softened their edges. Gareth can compare axle width, load marks and the known road's bearing; he cannot identify a carrier from a track alone. Brenna will not surrender every household trail to a permanent government register. Halric Voss advises against a night pursuit: a patrol sent into fog on an unverified route can become another absence on the tally. A smaller pack load may have travelled where a heavy wagon could not, but the evidence does not establish that it carried the missing goods. Choose a bounded daylight check, preserve the partial observations without pursuit, or ask Brenna for consent to a limited local account. No new road, scout formation or casualty is created."
			choices.append(_winter_broken_measures_choice("Commission a Paired Daylight Route-and-Bearing Comparison (−12 SM)", stage, "commission_daylight_trace", "Brenna Wolfwalker, Gareth Blackthorn and existing local patrol officers", "Fund a daylight comparison using existing patrol billets and consenting local guides; compare axle width, direction, load marks and weather limits without publishing private trails or assigning an outcome to missing scouts.", "The Winter of Broken Measures: a paired daylight route comparison was funded (−12 SM). It uses existing patrol billets and does not create a route, unit or casualty finding.", 12))
			choices.append(_winter_broken_measures_choice("Preserve the Tracks; Forbid an Unverified Night Pursuit", stage, "preserve_tracks_no_pursuit", "Halric Voss and the existing patrol commander", "Preserve dated observations, stand down the proposed night pursuit and require a verified bearing before any further movement; no patrol is sent into unconfirmed terrain.", "The Winter of Broken Measures: Halric's no-pursuit recommendation was accepted. The partial tracks remain evidence, not a route or a casualty list."))
			choices.append(_winter_broken_measures_choice("Request Brenna's Consent for an Attributed Local Account", stage, "request_brenna_consent", "Brenna Wolfwalker and the affected Wolfcross households", "Ask for a bounded, attributed account of customary access and what the trackers actually observed; no private trail is transferred by implication or silence.", "The Winter of Broken Measures: a limited local account was requested with Brenna's consent. No customary trail was made a public route."))
		2:
			title = "THE WINTER OF BROKEN MEASURES · THE POLITE KNIFE"
			subtitle = "Campaign Day %d · Frostgate Outer Hall · Diplomatic terms and public claims" % campaign_day
			var road_context: String = "The daylight evidence remains partial; no carrier or missing load is identified."
			match str(winter_broken_measures.get("road_choice", "")):
				"commission_daylight_trace":
					road_context = "The paired daylight comparison records axle width and a short bearing; snow obscures the continuation and no carrier is identified."
				"preserve_tracks_no_pursuit":
					road_context = "No night pursuit was sent. The remaining marks have softened further, and no contact or casualty is inferred."
				"request_brenna_consent":
					road_context = "Brenna provides an attributed account limited to what her trackers observed; private household trails remain outside the public register."
			body = road_context + " Lady Evelyne Marcell receives the restitution envoy at the existing Frostgate Outer Hall, outside the surveyed Domain boundary. The proposed receipt says that acceptance of the listed gross weight will discharge the payer's obligation in full; it says nothing about condition, receiving custody or what was actually made usable. Evelyne asks why a provisional handover is described as final satisfaction. Her rescue on the northern road created gratitude, not a right to speak for her or a duty to endorse a settlement. She will not sign the sovereign's name or claim authority over Whitebarrow's testimony. The envoy may be mistaken, self-interested or relying on a form prepared before the final load split; the paper alone does not establish fraud. Choose a neutral collation of the separate copies, request the terms be stated separately, or decline the private release while preserving lawful correspondence."
			if treasury_sm >= 14:
				choices.append(_winter_broken_measures_choice("Fund Neutral Collation of Delivery, Dispatch and Receipt Copies (−14 SM)", stage, "fund_neutral_collation", "Evelyne Marcell and the existing Outer Hall record clerks", "Compare certified copies without transferring the originals or treating a shared seal as proof of quality; preserve discrepancies and the authorship of each entry.", "The Winter of Broken Measures: neutral collation was funded (−14 SM). The original instruments remain with their custodians; no finding of fraud or full satisfaction was entered.", 14))
			choices.append(_winter_broken_measures_choice("Request Separate Written Terms for Quantity, Condition and Receipt", stage, "request_separate_terms", "The restitution envoy and Evelyne Marcell", "Require the payer to state separately what was weighed, what condition was warranted, who held the goods and what event discharges the obligation; Evelyne's remit remains bounded.", "The Winter of Broken Measures: separate written terms were requested. Evelyne made no sovereign promise and did not endorse a final release."))
			choices.append(_winter_broken_measures_choice("Decline the Private Release; Keep the Public Claim Open", stage, "decline_private_release", "The Whitebarrow claimant and restitution envoy", "Refuse a release that merges gross delivery with usable receipt; keep the existing public claim available for evidence and negotiation.", "The Winter of Broken Measures: the proposed private release was declined. The restitution claim remains open and no compensation was presumed."))
		3:
			title = "THE WINTER OF BROKEN MEASURES · THE PUBLIC WEIGHING"
			subtitle = "Campaign Day %d · Whitebarrow · Grain, restitution and village consent" % campaign_day
			var diplomacy_context: String = "The envoy's terms remain unresolved; no private release has been signed."
			match str(winter_broken_measures.get("diplomacy_choice", "")):
				"fund_neutral_collation":
					diplomacy_context = "The copies agree on declared gross weight but contain no witnessed quality assessment or complete later handover; no author of a discrepancy is identified."
				"request_separate_terms":
					diplomacy_context = "The payer's reply separates gross delivery from any claim about condition; the release line remains unsigned."
				"decline_private_release":
					diplomacy_context = "The private release was declined; the public claim remains open without a finding against the envoy."
			body = diplomacy_context + " Reeve Aldous Barrowman places the delivered sacks beside the scorched foundation stone set into the rebuilt granary threshold. The Ash-Grain Cellar is not a seal of political loyalty; it is the village's memory of the burned winter store. At the First-Sack Tithe, the first barley sack is sealed before the village and is not part of casual issue. Aldous asks that the account distinguish declared weight, weighed quantity, quality, seed held back, household issue and the portion actually fit for use. The discounted-silver proposal from a defeated Lesser Crown is already part of the Whitebarrow restitution dispute; accepting a conversation about it cannot be recorded as coin received or as the families' full satisfaction. A capped relief issue can come only from the existing shared Domain reserve and remains dispatched, not delivered, until a receiving acknowledgement returns. Choose the remedy without inventing a new grain pool."
			if winter_grain_t >= 8:
				choices.append(_winter_broken_measures_choice("Issue One Capped 8-tonne Restitution Dispatch (−8 t Existing Reserve)", stage, "issue_capped_eight_tonnes", "Aldous Barrowman and the existing Domain store officers", "Debit eight tonnes once from the live shared reserve; record only an authorized dispatch until Whitebarrow's actual receiving acknowledgement is returned. No central stock is replenished by a paper receipt.", "The Winter of Broken Measures: one capped 8-tonne relief load was authorized and debited from existing reserve. It is dispatched, not yet confirmed delivered; the public restitution claim remains open.", 0, 8))
			choices.append(_winter_broken_measures_choice("Maintain the Public Grain-Restitution Claim", stage, "maintain_public_claim", "Aldous Barrowman and the Whitebarrow households", "Keep the original claim open until the families' usable provision and the payer's actual performance are separately documented; no release or silver receipt is implied.", "The Winter of Broken Measures: Aldous's public restitution claim was maintained. No grain was released and no discounted silver was credited."))
			choices.append(_winter_broken_measures_choice("Record the Discounted-Silver Offer Without Closing the Claim", stage, "record_offer_without_settlement", "The existing Lesser Crown restitution envoy and Whitebarrow witnesses", "Record the offer as an offer only; no silver enters treasury, no family releases its claim, and no amount is treated as received without payment evidence.", "The Winter of Broken Measures: the discounted-silver proposal was recorded without acceptance or discharge. Treasury and grain balances did not change."))
		4:
			title = "THE WINTER OF BROKEN MEASURES · THE LETTER WITHOUT A FINDING"
			subtitle = "Campaign Day %d · Blackthorne Keep · Household security and Rimegard correspondence" % campaign_day
			var restitution_context: String = "The restitution record remains open and no delivery beyond the verified entries is presumed."
			match str(winter_broken_measures.get("restitution_choice", "")):
				"issue_capped_eight_tonnes":
					restitution_context = "The capped 8-tonne issue was debited from the existing reserve and dispatched; no receiving acknowledgement has yet returned."
				"maintain_public_claim":
					restitution_context = "Aldous maintained the public claim; no additional reserve issue or compensation was authorized."
				"record_offer_without_settlement":
					restitution_context = "The discounted-silver offer was recorded as an offer only; no payment reached treasury and no household claim was released."
			body = restitution_context + " A sealed request arrives through an ordinary diplomatic channel from one of the old noble patrons sheltering Bastian Harrow in Rimegard. It proposes that the disputed cargo account and any renewed questions about Harrow be handled privately. Harrow remains in Rimegard, stripped of command; this letter does not place him in the Domain, restore an army or prove that he arranged the cargo discrepancy. Roland Ashcombe logs the petitioner's request for access to the relevant yard records and refers any gate or archive decision to the officers who own those duties; no unauthorized entry occurred. A request is not an attempted breach. Evelyne's earlier questions, Aldous's testimony and the physical inspection remain separate sources. The player may publish only what has been corroborated, seek a lawful witness channel through Rimegard's proper authorities, or keep the unverified letter sealed. No meeting, confession, verdict or witness identity is supplied."
			choices = [
				_winter_broken_measures_choice("Publish the Verified Findings With Their Limits", stage, "publish_verified_findings", "The Whitebarrow witnesses, Outer Hall clerks and Keep record office", "Publish only corroborated weight, condition, custody and receipt findings; attribute uncertainty and do not state that Harrow caused the cargo problem.", "The Winter of Broken Measures: the verified findings were published with their limits. No criminal verdict, Rimegard entry or Harrow finding was created."),
				_winter_broken_measures_choice("Request a Lawful Rimegard Witness Channel", stage, "request_lawful_rimegard_channel", "King Rovan III's proper chancery and Harrow's noble patrons", "Request a voluntary, witnessed channel under Rimegard's jurisdiction; no forced entry, detention, testimony or transfer is authorized by the request.", "The Winter of Broken Measures: a lawful Rimegard witness channel was requested. No witness agreed, moved or gave testimony by this decision."),
				_winter_broken_measures_choice("Seal the Unverified Letter and Continue the Separate Accounts", stage, "seal_unverified_letter", "The Keep archive and the ordinary diplomatic sender", "Preserve the letter's seal, sender and receipt date without circulating an unverified allegation; keep the restitution and Harrow questions separate.", "The Winter of Broken Measures: the unverified letter was sealed and preserved. Neither Harrow's fate nor the restitution claim was decided.")
			]
	return {"id": "winter_broken_measures_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

func _can_resolve_winter_broken_measures_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("winter_broken_measures_stage", -1))
	var choice_id: String = str(choice.get("winter_broken_measures_choice", ""))
	if stage < 0 or stage >= WINTER_BROKEN_MEASURES_STAGE_COUNT:
		return false
	if stage != int(winter_broken_measures.get("stage", 0)) or stage != int(winter_broken_measures.get("pending_stage", -1)):
		return false
	if not (WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	var expected_sm: int = 0
	var expected_grain: int = 0
	match choice_id:
		"commission_forage_audit":
			expected_sm = 16
		"commission_daylight_trace":
			expected_sm = 12
		"fund_neutral_collation":
			expected_sm = 14
		"issue_capped_eight_tonnes":
			expected_grain = 8
	if int(choice.get("sm", 0)) != -expected_sm or int(choice.get("grain", 0)) != -expected_grain:
		return false
	if (expected_sm > 0 and int(choice.get("required_sm", 0)) != expected_sm) or (expected_sm == 0 and choice.has("required_sm")):
		return false
	if (expected_grain > 0 and int(choice.get("required_grain", 0)) != expected_grain) or (expected_grain == 0 and choice.has("required_grain")):
		return false
	if treasury_sm < expected_sm or winter_grain_t < expected_grain:
		return false
	var permitted_keys: Array[String] = [
		"label", "winter_broken_measures_stage", "winter_broken_measures_choice",
		"winter_broken_measures_counterparty", "winter_broken_measures_obligation",
		"sm", "required_sm", "grain", "required_grain", "note"
	]
	for key_v: Variant in choice.keys():
		if not permitted_keys.has(str(key_v)):
			return false
	return not str(choice.get("winter_broken_measures_counterparty", "")).strip_edges().is_empty() and not str(choice.get("winter_broken_measures_obligation", "")).strip_edges().is_empty()

func _resolve_winter_broken_measures_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("winter_broken_measures_stage", -1))
	var choice_id: String = str(choice.get("winter_broken_measures_choice", ""))
	var history: Array = winter_broken_measures.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	winter_broken_measures["choice_history"] = history.slice(maxi(0, history.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), history.size())
	var obligations: Array = winter_broken_measures.get("obligation_ledger", []) as Array
	obligations.append({
		"day": campaign_day,
		"counterparty": str(choice.get("winter_broken_measures_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("winter_broken_measures_obligation", "")).strip_edges()
	})
	winter_broken_measures["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), obligations.size())

	var choice_fields: Array[String] = ["opening_choice", "road_choice", "diplomacy_choice", "restitution_choice", "final_choice"]
	winter_broken_measures[choice_fields[stage]] = choice_id
	match choice_id:
		"commission_forage_audit":
			winter_broken_measures["status"] = "forage_audit_ordered"
		"mark_lot_disputed":
			winter_broken_measures["status"] = "lot_disputed"
		"request_origin_rolls":
			winter_broken_measures["status"] = "origin_rolls_requested"
		"commission_daylight_trace":
			winter_broken_measures["status"] = "daylight_trace_ordered"
		"preserve_tracks_no_pursuit":
			winter_broken_measures["status"] = "tracks_preserved_no_pursuit"
		"request_brenna_consent":
			winter_broken_measures["status"] = "tracker_consent_requested"
		"fund_neutral_collation":
			winter_broken_measures["status"] = "neutral_collation_funded"
		"request_separate_terms":
			winter_broken_measures["status"] = "separate_terms_requested"
		"decline_private_release":
			winter_broken_measures["status"] = "private_release_declined"
		"issue_capped_eight_tonnes":
			winter_broken_measures["released_tonnes"] = 8
			winter_broken_measures["status"] = "restitution_dispatched_unreceived"
		"maintain_public_claim":
			winter_broken_measures["status"] = "public_claim_maintained"
		"record_offer_without_settlement":
			winter_broken_measures["status"] = "discount_offer_recorded"
		"publish_verified_findings":
			winter_broken_measures["status"] = "verified_findings_published"
		"request_lawful_rimegard_channel":
			winter_broken_measures["status"] = "lawful_witness_channel_requested"
		"seal_unverified_letter":
			winter_broken_measures["status"] = "unverified_letter_sealed"

	winter_broken_measures["stage"] = stage + 1
	winter_broken_measures["pending_stage"] = -1
	winter_broken_measures["last_resolved_day"] = campaign_day
	winter_broken_measures["next_offer_day"] = campaign_day + WINTER_BROKEN_MEASURES_INTERVAL_DAYS if stage < WINTER_BROKEN_MEASURES_STAGE_COUNT - 1 else campaign_day + 1
	if stage == WINTER_BROKEN_MEASURES_STAGE_COUNT - 1:
		add_chronicle("The Winter of Broken Measures closed as %s. The recorded cargo findings remain separate from Harrow's Rimegard position; no Warden identity, criminal verdict or forced witness transfer was created." % str(winter_broken_measures.get("status", "")))
	else:
		add_chronicle("The Winter of Broken Measures advanced to stage %d as %s. Only the selected, funded cost was applied; outstanding delivery and evidence remain outstanding." % [stage + 2, str(winter_broken_measures.get("status", ""))])


func _default_five_accounts_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": FIVE_ACCOUNTS_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

func _sanitize_five_accounts_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_five_accounts_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if campaign_day >= FIVE_ACCOUNTS_FIRST_DAY:
			state["stage"] = FIVE_ACCOUNTS_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, FIVE_ACCOUNTS_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(FIVE_ACCOUNTS_FIRST_DAY, int(source.get("next_offer_day", FIVE_ACCOUNTS_FIRST_DAY)))
	state["pending_stage"] = int(source.get("pending_stage", -1)) if int(source.get("pending_stage", -1)) == stage and stage < FIVE_ACCOUNTS_STAGE_COUNT else -1
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var saved_status: String = str(source.get("status", "not_started"))
	state["status"] = saved_status if FIVE_ACCOUNTS_STATUS_VALUES.has(saved_status) else "not_started"
	var history: Array = []
	var seen: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			if not (FIVE_ACCOUNTS_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - FIVE_ACCOUNTS_STAGE_COUNT), history.size())
	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			obligations.append({"day": day, "counterparty": counterparty.substr(0, 96), "obligation": obligation.substr(0, 280)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - FIVE_ACCOUNTS_STAGE_COUNT), obligations.size())
	return state

func _five_accounts_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String, sm_cost: int = 0) -> Dictionary:
	var choice: Dictionary = {
		"label": label,
		"five_accounts_stage": stage,
		"five_accounts_choice": choice_id,
		"five_accounts_counterparty": counterparty,
		"five_accounts_obligation": obligation,
		"note": note
	}
	if sm_cost > 0:
		choice["sm"] = -sm_cost
		choice["required_sm"] = sm_cost
	return choice

func _five_accounts_add_choice(choices: Array, choice: Dictionary) -> void:
	if int(choice.get("required_sm", 0)) <= treasury_sm:
		choices.append(choice)

func offer_five_accounts_dispatch() -> void:
	var stage: int = int(five_accounts_state.get("stage", 0))
	if stage >= FIVE_ACCOUNTS_STAGE_COUNT or campaign_day < FIVE_ACCOUNTS_FIRST_DAY:
		return
	if campaign_day < int(five_accounts_state.get("next_offer_day", FIVE_ACCOUNTS_FIRST_DAY)):
		return
	if stage < 0 or stage >= FIVE_ACCOUNTS_STAGE_LOCATIONS.size() or player_location_id != str(FIVE_ACCOUNTS_STAGE_LOCATIONS[stage]):
		return
	var other_pending: Array = [
		int(halvar_reckoning.get("pending_stage", -1)),
		int(eighth_measure.get("pending_stage", -1)),
		int(valedorn_rivalry.get("pending_stage", -1)),
		int(four_ledgers_state.get("pending_stage", -1)),
		int(black_stair_rivalry.get("pending_stage", -1)),
		int(sanctuary_cold_war.get("pending_stage", -1)),
		int(weir_ford_state.get("pending_stage", -1)),
		int(three_seal_crisis.get("pending_stage", -1)),
		int(silver_thaw_state.get("pending_stage", -1)),
		int(six_character_cycle.get("pending_stage", -1)),
		int(winter_broken_measures.get("pending_stage", -1)),
		int(aliya_salt_mire.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	if _has_pending_ten_character_story():
		return
	if int(five_accounts_state.get("pending_stage", -1)) >= 0 or int(five_accounts_state.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_five_accounts_dispatch(stage)
	if dispatch.is_empty():
		return
	five_accounts_state["pending_stage"] = stage
	five_accounts_state["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_five_accounts_dispatch(stage: int) -> Dictionary:
	if stage < 0 or stage >= FIVE_ACCOUNTS_STAGE_COUNT:
		return {}
	var title: String = "FIVE ACCOUNTS · FIVE JURISDICTIONS"
	var subtitle: String = "Campaign Day %d · %s · Independent legal and commercial inquiry" % [campaign_day, str(FIVE_ACCOUNTS_STAGE_LOCATIONS[stage]).replace("_", " ").capitalize()]
	var body: String = ""
	var choices: Array = []
	var history: Array = five_accounts_state.get("choice_history", []) as Array
	var prior_choice: String = ""
	if stage > 0 and not history.is_empty():
		prior_choice = str((history[-1] as Dictionary).get("choice_id", "")).replace("_", " ")
	var prior_note: String = ""
	if not prior_choice.is_empty():
		prior_note = " The previous case ended with the recorded decision to %s; it creates no authority in this separate jurisdiction." % prior_choice
	match stage:
		0:
			title = "I · THE MISSING MEASURE"
			body = "RIMEGARD — THE MISSING MEASURE. A clerk spills a grain sack across the receiving floor. The kernels roll beneath the scale; the declared weight and the physical delivery do not reconcile. Governor Rovan Kest says an earlier emergency diversion kept three hamlets alive and that later losses include damp storage and damaged sacks. Both explanations are plausible; neither accounts for every entry. Crown assessor Osric Vale was executed by flaying after refusing to certify Kest's amended total. One half of a paired wooden tally is held by the carrier and the matching half by the receiving clerk. Mara Venn's Redmill Market measure method is cited as a comparator, not evidence about this cargo. A match can establish what was recorded, not where every missing measure went. You have no verified loss total and no basis to condemn the whole reserve. At the door Kest tells the storekeeper, \"The hamlets remember who fed them.\" The clerk replies, \"They remember the empty bins, too.\""
			_five_accounts_add_choice(choices, _five_accounts_choice("Fund a Witnessed Grain-and-Measure Audit (−18 SM)", stage, "fund_grain_audit", "Rimegard receiving clerks and the independent carrier", "Pay for a witnessed reweigh, tare check, sample inspection and comparison of the separately held tally halves; keep spoilage, diversion and theft as distinct hypotheses.", "Five Accounts: an independent grain-and-measure audit was funded (−18 SM). No total loss or culprit was presumed.", 18))
			_five_accounts_add_choice(choices, _five_accounts_choice("Request the Paired Tally and Original Store Returns", stage, "request_paired_tally", "The carrier, receiving clerk and provincial store office", "Obtain both tally halves and dated store returns before certifying the governor's amended total; a matched transaction is not proof of final usable stock.", "Five Accounts: the paired tally and original store returns were requested. The grain discrepancy remains unresolved."))
			_five_accounts_add_choice(choices, _five_accounts_choice("Preserve the Provisional Claim; Certify Nothing Yet", stage, "preserve_provisional_claim", "The Rimegard assessor's office and affected hamlets", "Keep the claim open while recording the earlier emergency diversion and later shortages separately; neither gratitude nor suspicion substitutes for an account.", "Five Accounts: the provisional claim was preserved without certifying the amended total or assigning guilt."))
		1:
			title = "II · THE INHERITANCE OF TREASON"
			body = "VALEDORN — THE INHERITANCE OF TREASON. Estate Regent Vaelor Drenn's tribunal condemned Lord Edric Marr for treason; the sentence of hanging, drawing and quartering was carried out. This is a provincial oath-lord, not the High Throne claimant Edric. Marr did privately negotiate with a rival authority to release captured bridge workers; the correspondence is genuine, but it does not by itself prove that he transferred allegiance. Drenn's household once relied on Marr family credit after a court default; no repayment appears in the estate accounts. His steward now inventories the toll bridge, mill, leases and household obligations. The forfeiture notice exists; the charter's effect on tenants, toll-workers and the heir remains unsettled. The new seal changes the paper owner, not the people waiting for orders at the bridge."
			_five_accounts_add_choice(choices, _five_accounts_choice("Fund an Independent Charter and Estate Review (−24 SM)", stage, "fund_charter_review", "The Marr charter clerk, bridge tenants and Valedorn registrar", "Compare the original charter, forfeiture notice, debt accounts and tenant leases without deciding the treason charge or succession claim.", "Five Accounts: an independent charter and estate review was funded (−24 SM). No inheritance or forfeiture was validated.", 24))
			_five_accounts_add_choice(choices, _five_accounts_choice("Withhold Recognition of the Forfeiture Pending Proof", stage, "withhold_forfeiture_recognition", "Valedorn's competent registrar and the Marr estate", "Decline to recognize the transfer through Garamov-facing commercial records until the governing charter and lawful authority are established; do not claim power to annul Valedorn's sentence.", "Five Accounts: recognition of the estate transfer was withheld pending jurisdictional proof."))
			_five_accounts_add_choice(choices, _five_accounts_choice("Seek Neutral Arbitration on the Estate Obligations (−15 SM)", stage, "seek_neutral_arbitration", "The Valedorn registrar, Marr heir's representatives and affected tenants", "Offer a limited neutral hearing on toll, mill, lease and debt obligations; leave the separate treason judgment to its own jurisdiction.", "Five Accounts: a limited arbitration proposal was funded (−15 SM); no party has accepted it.", 15))
		2:
			title = "III · THE PRICE OF DISCIPLINE"
			body = "KRAKEN'S REACH — THE PRICE OF DISCIPLINE. Captain Harvek Sorn's mercenary company has gone two pay periods without confirmed wages. Its employer says the money was sent through a factor; the factor's receipt has not been produced. Standard-bearer Toman Elt kept one side of the company's pay tally and authorized an emergency withdrawal to feed wounded soldiers without Sorn's approval. That may be a breach of company orders, but it does not erase the arrears or establish the amount taken. A separate allowance entry benefits senior officers, but its authority and source remain disputed. Sorn ordered Elt's execution on the breaking wheel for mutiny. Commander Halric Voss marks the company as a foreign contract, not Black Banner strength. The men remain under their existing contract; they are not Garamov troops, and no mutiny or desertion is established."
			_five_accounts_add_choice(choices, _five_accounts_choice("Fund a Paired Payroll and Factor Audit (−20 SM)", stage, "fund_payroll_audit", "The company treasurer, soldiers' pay clerk and contracting factor", "Compare the soldiers' retained pay tally with the company's roll and factor's independently held receipt; verify arrears before authorizing any payment.", "Five Accounts: a paired payroll and factor audit was funded (−20 SM). No wage total or mutiny outcome was assumed.", 20))
			_five_accounts_add_choice(choices, _five_accounts_choice("Offer Mediation Only for Verified Arrears (−14 SM)", stage, "mediate_verified_arrears", "The mercenary employer, company officers and enlisted representatives", "Fund a limited mediation over documented wages and the company's existing contract; do not pardon unauthorized withdrawals or treat a sentence as proof of guilt.", "Five Accounts: mediation was offered for verified arrears only (−14 SM); no contract was renewed.", 14))
			_five_accounts_add_choice(choices, _five_accounts_choice("Decline a New Company Contract", stage, "decline_company_contract", "The Skeld contracting office and existing mercenary employer", "Do not engage the company while its payroll and command dispute remain unresolved; make no claim over its men or equipment.", "Five Accounts: no new company contract was offered. The existing company's status remains outside Garamov command."))
		3:
			title = "IV · THE BOUNDARY OF BLOOD"
			body = "TIRAVEL — THE BOUNDARY OF BLOOD. Prince-Marshal Karsen Vey ordered the execution by impalement of captured scout Orrel Dane and described him as an intruder beyond the old river boundary. Dane was conducting reconnaissance, including observations of military movement; that fact is real, but it does not settle whether he crossed a recognized frontier or acted for an invading force. The river's present channel no longer follows the old marker after flood and gradual bank loss. Vey had promised merchants a reliable crossing; now patrols must defend the old marker while traders test the new ford. \"The map is dry,\" a ferry keeper says. \"The rope is under water.\" No single account resolves the political boundary."
			_five_accounts_add_choice(choices, _five_accounts_choice("Fund a Witnessed Channel and Marker Survey (−22 SM)", stage, "fund_channel_survey", "The Ordel river surveyors, ferry keepers and neighbouring boundary clerks", "Pay for a dated survey of the present channel, old markers and observed crossing points; record the limits of each source without drawing a political boundary by survey alone.", "Five Accounts: a witnessed channel and marker survey was funded (−22 SM). No border or sovereignty change was made.", 22))
			_five_accounts_add_choice(choices, _five_accounts_choice("Negotiate Temporary Commercial Passage (−12 SM)", stage, "negotiate_temporary_passage", "The Tiravel toll office, ferry operators and affected merchants", "Fund a time-limited passage proposal under existing local authority while the boundary record is examined; it grants no permanent territorial recognition.", "Five Accounts: a temporary commercial-passage proposal was funded (−12 SM); no agreement or border change is presumed.", 12))
			_five_accounts_add_choice(choices, _five_accounts_choice("Reserve Judgment on the Border Claim", stage, "reserve_border_judgment", "The Ordel and neighbouring competent authorities", "Record that the present evidence cannot establish the political boundary; preserve the existing jurisdictional positions without endorsing Vey's account.", "Five Accounts: Garamov reserved judgment on the border claim. Trade and territorial status were not changed."))
		4:
			title = "V · THE TESTIMONY OF FEAR"
			body = "SILVERCROSS — THE TESTIMONY OF FEAR. Private interrogator Savel Drusk subjected archivist Enna Meret to an outlawed rat-torture method and produced a confession that she removed a sealed succession codicil. Enna did remove the document; she says she feared that the household would use it to turn a minor heir into a political instrument. Her motive is not yet independently established. Drusk's position depends on the patron who commissioned the interrogation. First Justiciar Halric Sorne sends a narrow note: Garamov's court can insist on evidence in its own proceedings, not command a Silvercross judge. The registrar refuses to sign the statement as a finding: \"A name supplied under coercion is not a witness returned to us.\" The registrar's receipt entry and a later copy survive, but neither authenticates the missing original or proves who last held it. The confession remains unsafe as proof."
			_five_accounts_add_choice(choices, _five_accounts_choice("Fund an Independent Archive-Provenance Review (−24 SM)", stage, "fund_archive_provenance", "The Silvercross archive registrar, seal keeper and independent witnesses", "Compare the receipt register, seal descriptions, copy history and separate custody accounts; treat the confession as an investigative lead, not proof of the document's contents.", "Five Accounts: an independent archive-provenance review was funded (−24 SM). No confession or succession claim was validated.", 24))
			_five_accounts_add_choice(choices, _five_accounts_choice("Exclude the Coerced Confession as Proof", stage, "exclude_confession_as_proof", "The competent Silvercross court and archive registrar", "Ask that the confession not be used as proof of guilt or succession while independently verifiable custody evidence remains reviewable; do not decide Enna's liability.", "Five Accounts: the coerced confession was excluded as dispositive proof in the requested review. No verdict was issued."))
			_five_accounts_add_choice(choices, _five_accounts_choice("Request Lawful Witness Protection (−12 SM)", stage, "request_witness_protection", "The Silvercross court and witnesses to the archive custody", "Fund a request for protection through the competent local authority; no detention, transfer, immunity or witness agreement is presumed.", "Five Accounts: a lawful witness-protection request was funded (−12 SM); no witness was moved or compelled.", 12))
	if stage > 0:
		body += prior_note
	return {"id": "five_accounts_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

func _can_resolve_five_accounts_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("five_accounts_stage", -1))
	var choice_id: String = str(choice.get("five_accounts_choice", ""))
	if stage < 0 or stage >= FIVE_ACCOUNTS_STAGE_COUNT:
		return false
	if stage != int(five_accounts_state.get("stage", 0)) or stage != int(five_accounts_state.get("pending_stage", -1)):
		return false
	var dispatch: Dictionary = _build_five_accounts_dispatch(stage)
	var expected: Dictionary = {}
	for choice_v: Variant in dispatch.get("choices", []) as Array:
		var candidate: Dictionary = choice_v as Dictionary
		if str(candidate.get("five_accounts_choice", "")) == choice_id:
			expected = candidate
			break
	if expected.is_empty() or choice != expected:
		return false
	return treasury_sm >= int(expected.get("required_sm", 0))

func _resolve_five_accounts_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("five_accounts_stage", -1))
	var choice_id: String = str(choice.get("five_accounts_choice", ""))
	var history: Array = five_accounts_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	five_accounts_state["choice_history"] = history.slice(maxi(0, history.size() - FIVE_ACCOUNTS_STAGE_COUNT), history.size())
	var obligations: Array = five_accounts_state.get("obligation_ledger", []) as Array
	obligations.append({
		"day": campaign_day,
		"counterparty": str(choice.get("five_accounts_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("five_accounts_obligation", "")).strip_edges()
	})
	five_accounts_state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - FIVE_ACCOUNTS_STAGE_COUNT), obligations.size())
	five_accounts_state["stage"] = stage + 1
	five_accounts_state["pending_stage"] = -1
	five_accounts_state["last_resolved_day"] = campaign_day
	five_accounts_state["next_offer_day"] = campaign_day + FIVE_ACCOUNTS_INTERVAL_DAYS if stage < FIVE_ACCOUNTS_STAGE_COUNT - 1 else campaign_day + 1
	five_accounts_state["status"] = "complete" if stage == FIVE_ACCOUNTS_STAGE_COUNT - 1 else "active"
	if stage == FIVE_ACCOUNTS_STAGE_COUNT - 1:
		add_chronicle("Five Accounts concluded with %s. The five jurisdictions remain separate; no criminal verdict, inheritance transfer, mutiny outcome, border change or succession result was created." % choice_id.replace("_", " "))
	else:
		add_chronicle("Five Accounts advanced to case %d after %s. Only the selected treasury cost was applied; other jurisdictions and unresolved claims remain unchanged." % [stage + 2, choice_id.replace("_", " ")])

func _winter_broken_measures_parley_reply(char_id: String) -> String:
	match char_id:
		"bastian_harrow":
			return "Harrow adjusts the cuff of his old court coat. \"A public account can be made to serve a private quarrel. I advise you to distinguish the two before you accuse a man who no longer holds command.\" He offers no admission and no proof that he knows anything about the cargo."
		"evelyne_marcell":
			return "Evelyne leaves the envoy's draft unsigned. \"I am grateful for the patrol that held the bridge. Gratitude is not a seal, and it does not authorize me to sign away another village's claim.\""
		"gareth_blackthorn":
			return "Gareth turns the axle sketch toward you. \"I can tell you what this road can carry and what a wheel has left behind. I cannot give a name to a man I never saw.\""
		"halric_voss":
			return "Halric keeps his gloves on. \"A night pursuit would spend men to answer a question the tracks cannot yet answer. We can go in daylight or we can wait. We do not need to pretend those are the same choice.\""
		"brenna_wolfwalker":
			return "Brenna touches the unfinished notch on her tally. \"These are the ones who did not come back. The wood does not tell you why. Do not make me carve your guess into it.\""
		"aldous_barrowman":
			return "Aldous rests a grain scoop against the scorched threshold stone. \"A sack weighed is not a sack fit to feed a household. I will sign what we can use, not what someone says arrived.\""
		"roland_ashcombe":
			return "Roland closes the visitor register. \"The request was entered. No one crossed a restricted door. I will not call a letter an assault simply because its sender is unwelcome.\""
		"tristan_valehart":
			return "Tristan breaks the damp bale's outer binding and lets the inner fibres fall. \"A good surface can hide a bad core. I will not send a private riding mount on feed I would not put before my own horse. The Banner's field remounts remain Harlan's concern.\""
		_:
			return "The Winter of Broken Measures remains a question of evidence, usable provision and obligations that have not yet been discharged."

func _default_three_seal_crisis_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": THREE_SEAL_CRISIS_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "scope_choice": "", "final_choice": "",
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

func _sanitize_three_seal_crisis_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_three_seal_crisis_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# A save created before this arc must not receive a retroactive crisis.
		if campaign_day >= THREE_SEAL_CRISIS_FIRST_DAY:
			state["stage"] = THREE_SEAL_CRISIS_STAGE_COUNT
			state["next_offer_day"] = campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, THREE_SEAL_CRISIS_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(THREE_SEAL_CRISIS_FIRST_DAY, int(source.get("next_offer_day", THREE_SEAL_CRISIS_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < THREE_SEAL_CRISIS_STAGE_COUNT else -1

	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[0] as Array).has(opening) else ""
	var scope_choice: String = str(source.get("scope_choice", ""))
	state["scope_choice"] = scope_choice if (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[1] as Array).has(scope_choice) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[2] as Array).has(final_choice) else ""
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if THREE_SEAL_CRISIS_STATUS_VALUES.has(status) else "not_started"

	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			var allowed: Array = THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[event_stage] as Array
			if not allowed.has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - THREE_SEAL_CRISIS_STAGE_COUNT), history.size())

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			obligations.append({
				"day": day,
				"counterparty": counterparty.substr(0, 96),
				"obligation": obligation.substr(0, 280)
			})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - THREE_SEAL_CRISIS_STAGE_COUNT), obligations.size())
	return state

func offer_three_seal_crisis_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(three_seal_crisis.get("stage", 0))
	if campaign_day < THREE_SEAL_CRISIS_FIRST_DAY or campaign_day < int(three_seal_crisis.get("next_offer_day", THREE_SEAL_CRISIS_FIRST_DAY)):
		return
	if stage >= THREE_SEAL_CRISIS_STAGE_COUNT:
		return
	# The preceding Aurelian–Halric chain retains the shared dispatch channel until resolved.
	if int(sanctuary_cold_war.get("stage", 0)) < SANCTUARY_COLD_WAR_STAGE_COUNT or int(sanctuary_cold_war.get("pending_stage", -1)) >= 0:
		return
	var other_pending: Array = [
		int(halvar_reckoning.get("pending_stage", -1)),
		int(eighth_measure.get("pending_stage", -1)),
		int(valedorn_rivalry.get("pending_stage", -1)),
		int(four_ledgers_state.get("pending_stage", -1)),
		int(black_stair_rivalry.get("pending_stage", -1)),
		int(weir_ford_state.get("pending_stage", -1))
]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(three_seal_crisis.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(three_seal_crisis.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_three_seal_crisis_dispatch(stage)
	if dispatch.is_empty():
		return
	three_seal_crisis["pending_stage"] = stage
	three_seal_crisis["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _three_seal_crisis_choice_at(stage: int) -> String:
	for record_v: Variant in three_seal_crisis.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

func _build_three_seal_crisis_dispatch(stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE THREE-SEAL CRISIS · THE COVER SHEET"
		subtitle = "Campaign Day %d · Thornhall · Guest Right, safe-conduct and sanctuary" % campaign_day
		body = "A tied packet has reached Thornhall's existing Guest-Right wayhouse with an unnamed, unarmed courier and an armed escort. Its three papers are a Thornwald Guest Right admission, a Veyrmark safe-conduct pass and a Lumenhold sanctuary attestation. A cover sheet calls them one 'Three-Seal Guarantee', but the three offices have not been shown to have signed or sealed that common text. The seal impressions have not been authenticated against the instruments now presented; they may be valid marks on separate papers, but neither forgery nor joint endorsement is established. The courier has been admitted only within Maelin's existing Guest-Right terms. The wayhouse has no spare bed, food or staff to shelter the courier's armed escort; the escort remains outside the guest boundary and under its own command. The Veyrmark pass can cover only the bearer, property and route named in its own terms, not blanket immunity or armed passage through another sovereign's land. The Lumenhold attestation can protect only the person, place and duration allowed by its own Church charter; it does not automatically protect papers, an escort or a political claim. A cover sheet cannot enlarge any of those powers. The order of the papers, their custody, the dates and the person who bound them together remain open. This modern packet is not the First Garamov Compact and does not alter its three historical seals—House Garamov, the Seven Hearths and the Crown of Garam. Choose a procedural response; no one is accused or declared innocent."
		choices = [
			{
				"label": "Preserve Each Original Under Its Own Witnessed Custody",
				"three_seal_crisis_stage": 0,
				"three_seal_crisis_choice": "preserve_separate_instruments",
				"three_seal_crisis_counterparty": "Thornwald, Veyrmark and Lumenhold custodians",
				"three_seal_crisis_obligation": "Keep each original with its issuing custodian, record every transfer and compare only witnessed copies; no common jurisdiction or safe-passage right is created.",
				"note": "The Three-Seal Crisis: the sovereign requested separate witnessed custody for the three instruments. The composite cover sheet remains unauthenticated; no accusation, passage right or joint guarantee was recorded."
			},
			{
				"label": "Request Neutral Collation of Certified Copies at Silvercross",
				"three_seal_crisis_stage": 0,
				"three_seal_crisis_choice": "request_silvercross_collation",
				"three_seal_crisis_counterparty": "Grand Duke Othmar and the Silvercross Neutrality Chancery",
				"three_seal_crisis_obligation": "Request a neutral comparison of certified copies at Silvercross while each original remains with its current custodian; the request itself grants no safe-conduct or access.",
				"note": "The Three-Seal Crisis: neutral collation at Silvercross was requested. No original was transferred, no route was opened and Othmar did not endorse the composite cover sheet."
			},
			{
				"label": "Request Three Separate Written Statements of Scope",
				"three_seal_crisis_stage": 0,
				"three_seal_crisis_choice": "request_three_scopes",
				"three_seal_crisis_counterparty": "Empress Maelin, Grand Duke Othmar and Pontiff-King Aurelian IX",
				"three_seal_crisis_obligation": "Ask each authority to state only the reach of its own instrument, including named beneficiary, place, duration and exclusions; no authority speaks for another.",
				"note": "The Three-Seal Crisis: three separate statements of scope were requested. Each ruler remains within the authority of their own polity and institution."
			}
		]
	elif stage == 1:
		var opening: String = str(three_seal_crisis.get("opening_choice", ""))
		var opening_line: String = "The three originals remain with their respective custodians."
		if opening == "request_silvercross_collation":
			opening_line = "Silvercross has agreed to receive certified copies for a neutral collation; the originals remain with their custodians and the Chancery has issued no passage guarantee."
		elif opening == "request_three_scopes":
			opening_line = "The three authorities have been asked to state their own terms separately; no common legal instrument has been accepted."
		title = "THE THREE-SEAL CRISIS · THREE AUTHORITIES, THREE LIMITS"
		subtitle = "Campaign Day %d · Sealed replies · Thornhall, Silvercross and Lumenhold" % campaign_day
		body = "%s The replies arrive by ordinary courier, not through a joint council. Maelin confirms that Guest Right covers the admitted courier under Thornwald's existing host terms; it does not place the armed escort inside the wayhouse or put the escort under her command. Othmar confirms that the Veyrmark pass is confined to the named bearer, property, route and period stated on that paper; it cannot compel a foreign gate to open. Aurelian confirms that the sanctuary attestation is governed by the Church charter for the person and place named; it does not authenticate the packet or turn the papers and escort into sanctuary guests. Each office can explain its own record and cannot amend another's. The examined registers show three separate instruments, not a shared counter-instrument. A missing receipt in one custody interval remains a gap, not proof of forgery, collusion or bad faith. The cover sheet has no separate entry in the three issuing registers. Choose how the offices should handle the unverified summary while their separate records remain intact." % opening_line
		choices = [
			{
				"label": "Accept the Three Separate Scopes; Keep Each Record Independent",
				"three_seal_crisis_stage": 1,
				"three_seal_crisis_choice": "accept_separate_scope",
				"three_seal_crisis_counterparty": "the three issuing authorities",
				"three_seal_crisis_obligation": "Record each authority's own beneficiary, territory, duration and exclusions separately; do not combine the instruments into a treaty or universal immunity.",
				"note": "The Three-Seal Crisis: the separate scopes were accepted for the record. Guest Right, neutral safe-conduct and ecclesiastical sanctuary remain distinct and no common guarantee was found."
			},
			{
				"label": "Order a Witnessed Cross-Check of Seals, Dates and Custody",
				"three_seal_crisis_stage": 1,
				"three_seal_crisis_choice": "request_witnessed_cross_check",
				"three_seal_crisis_counterparty": "the three issuing custodians and Silvercross Chancery",
				"three_seal_crisis_obligation": "Compare seal impressions, paper, dates, attachment marks and witnessed handovers on certified copies; do not declare authorship, intent or guilt from a single discrepancy.",
				"note": "The Three-Seal Crisis: a witnessed cross-check was requested. The originals remain with their custodians and the missing custody interval remains unresolved."
			},
			{
				"label": "Keep the Combined Cover Sheet Sealed Pending Further Review",
				"three_seal_crisis_stage": 1,
				"three_seal_crisis_choice": "keep_cover_sheet_sealed",
				"three_seal_crisis_counterparty": "the three issuing custodians",
				"three_seal_crisis_obligation": "Restrict circulation of the composite summary while preserving the bearer's separate papers and the original opportunity to explain their assembly.",
				"note": "The Three-Seal Crisis: the composite cover sheet was kept from public circulation pending review. No paper was destroyed, no person was accused and the three separate protections remain governed by their own terms."
			}
		]
	else:
		var scope_choice: String = str(three_seal_crisis.get("scope_choice", ""))
		var scope_line: String = "The separate protections remain in force only to the extent their original terms provide."
		if scope_choice == "request_witnessed_cross_check":
			scope_line = "The witnessed comparison found the three seal references in separate custody records. It did not establish who prepared the common cover sheet or when the papers were bound together."
		elif scope_choice == "keep_cover_sheet_sealed":
			scope_line = "The cover sheet has remained restricted while the three separate papers were preserved; the restriction has not supplied the missing custody record."
		elif scope_choice == "accept_separate_scope":
			scope_line = "The three separate scopes have been recorded. Their limits are clear, but the origin and purpose of the composite cover sheet remain unproved."
		title = "THE THREE-SEAL CRISIS · NO FOURTH AUTHORITY"
		subtitle = "Campaign Day %d · Final protocol · Three separate jurisdictions" % campaign_day
		body = "%s No common instrument bearing all three authorities has been located in the records examined. No one has established who drafted the cover sheet, whether its author misunderstood the separate permissions or intended to enlarge them, or who attached the packet. The bearer has not been proved to have forged a seal or knowingly misstated a right; the bearer's intent remains unresolved. Maelin remains responsible for Thornwald's Guest Right and the wayhouse's finite capacity; Othmar remains responsible for Veyrmark's Neutrality Statute and the terms of its own pass; Aurelian remains responsible for the Church's sanctuary charter and its ecclesiastical independence. None has authority to give a binding order for the other two. The player can now make the limits clear, protect the bearer from public identification while the provenance remains open, or return the cover sheet to its issuing custodians for separate review. The decision cannot create a route, change a border, bind an escort or decide guilt." % scope_line
		choices = [
			{
				"label": "Publish the Three Separate Limits Without Naming the Bearer",
				"three_seal_crisis_stage": 2,
				"three_seal_crisis_choice": "publish_separate_limits",
				"three_seal_crisis_counterparty": "the three sovereign chanceries and their public registers",
				"three_seal_crisis_obligation": "Publish only the distinct scope of each existing instrument; omit the bearer's identity and leave authorship and intent unresolved.",
				"note": "The Three-Seal Crisis: a public notice recorded the separate limits of Guest Right, safe-conduct and sanctuary without naming the bearer. No common treaty, guilt finding or passage right was created."
			},
			{
				"label": "Keep the Bearer's Identity Restricted; Send Separate Private Notices",
				"three_seal_crisis_stage": 2,
				"three_seal_crisis_choice": "keep_identity_restricted",
				"three_seal_crisis_counterparty": "the bearer and the three issuing custodians",
				"three_seal_crisis_obligation": "Keep personal details within existing custody rules and send each custodian only the notice relevant to its own instrument; no immunity or safe passage is promised.",
				"note": "The Three-Seal Crisis: identity remained restricted and separate private notices were requested. The provenance question and all three jurisdictions remain open."
			},
			{
				"label": "Return the Cover Sheet for Separate Origin Reviews",
				"three_seal_crisis_stage": 2,
				"three_seal_crisis_choice": "refer_cover_sheet_for_review",
				"three_seal_crisis_counterparty": "the three original issuing offices",
				"three_seal_crisis_obligation": "Refer the cover sheet to each issuer for its own provenance review; no shared tribunal, joint verdict or automatic enforcement is presumed.",
				"note": "The Three-Seal Crisis: the cover sheet was referred for separate origin reviews. The three authorities have not merged their jurisdictions or declared the bearer guilty."
			}
		]
	return {
		"id": "three_seal_crisis_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

func _can_resolve_three_seal_crisis_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("three_seal_crisis_stage", -1))
	var choice_id: String = str(choice.get("three_seal_crisis_choice", ""))
	if stage < 0 or stage >= THREE_SEAL_CRISIS_STAGE_COUNT:
		return false
	if stage != int(three_seal_crisis.get("stage", 0)) or stage != int(three_seal_crisis.get("pending_stage", -1)):
		return false
	if not (THREE_SEAL_CRISIS_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	if int(choice.get("sm", 0)) != 0 or int(choice.get("grain", 0)) != 0:
		return false
	var permitted_keys: Array[String] = [
		"label", "three_seal_crisis_stage", "three_seal_crisis_choice",
		"three_seal_crisis_counterparty", "three_seal_crisis_obligation", "note"
	]
	for key_v: Variant in choice.keys():
		if not permitted_keys.has(str(key_v)):
			return false
	var counterparty: String = str(choice.get("three_seal_crisis_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("three_seal_crisis_obligation", "")).strip_edges()
	return not counterparty.is_empty() and not obligation.is_empty()

func _resolve_three_seal_crisis_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("three_seal_crisis_stage", -1))
	var choice_id: String = str(choice.get("three_seal_crisis_choice", ""))
	var history: Array = three_seal_crisis.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	three_seal_crisis["choice_history"] = history.slice(maxi(0, history.size() - THREE_SEAL_CRISIS_STAGE_COUNT), history.size())
	var ledger: Array = three_seal_crisis.get("obligation_ledger", []) as Array
	ledger.append({
		"day": campaign_day,
		"counterparty": str(choice.get("three_seal_crisis_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("three_seal_crisis_obligation", "")).strip_edges()
	})
	three_seal_crisis["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - THREE_SEAL_CRISIS_STAGE_COUNT), ledger.size())

	if stage == 0:
		three_seal_crisis["opening_choice"] = choice_id
		match choice_id:
			"preserve_separate_instruments":
				three_seal_crisis["status"] = "separate_custody_requested"
			"request_silvercross_collation":
				three_seal_crisis["status"] = "silvercross_collation_requested"
			"request_three_scopes":
				three_seal_crisis["status"] = "three_scopes_requested"
		three_seal_crisis["stage"] = 1
		three_seal_crisis["pending_stage"] = -1
		three_seal_crisis["next_offer_day"] = campaign_day + THREE_SEAL_CRISIS_INTERVAL_DAYS
		add_chronicle("The Three-Seal Crisis: stage one was recorded as %s. The three instruments remain under separate authorities; no joint guarantee, route, immunity or guilt finding was created." % choice_id)
	elif stage == 1:
		three_seal_crisis["scope_choice"] = choice_id
		match choice_id:
			"accept_separate_scope":
				three_seal_crisis["status"] = "separate_scopes_accepted"
			"request_witnessed_cross_check":
				three_seal_crisis["status"] = "witnessed_comparison_ordered"
			"keep_cover_sheet_sealed":
				three_seal_crisis["status"] = "cover_sheet_restricted"
		three_seal_crisis["stage"] = 2
		three_seal_crisis["pending_stage"] = -1
		three_seal_crisis["next_offer_day"] = campaign_day + THREE_SEAL_CRISIS_INTERVAL_DAYS
		add_chronicle("The Three-Seal Crisis: the second response was %s. No seal was authenticated beyond its own instrument, and no cross-border authority was inferred." % choice_id)
	else:
		three_seal_crisis["final_choice"] = choice_id
		match choice_id:
			"publish_separate_limits":
				three_seal_crisis["status"] = "public_scope_recorded"
			"keep_identity_restricted":
				three_seal_crisis["status"] = "private_notice_recorded"
			"refer_cover_sheet_for_review":
				three_seal_crisis["status"] = "origin_review_pending"
		three_seal_crisis["stage"] = THREE_SEAL_CRISIS_STAGE_COUNT
		three_seal_crisis["pending_stage"] = -1
		add_chronicle("The Three-Seal Crisis closed as %s. Guest Right, Veyrmark safe-conduct and Lumenhold sanctuary remain separate; the cover sheet's authorship and the bearer's intent remain unresolved." % str(three_seal_crisis.get("status", "")))
	three_seal_crisis["last_resolved_day"] = campaign_day

func _three_seal_crisis_parley_reply(char_id: String) -> String:
	var opening: String = str(three_seal_crisis.get("opening_choice", ""))
	var scope_choice: String = str(three_seal_crisis.get("scope_choice", ""))
	var status: String = str(three_seal_crisis.get("status", "not_started"))
	if char_id == "maelin_thornhart":
		if opening == "preserve_separate_instruments":
			return "Maelin keeps the guest register beside the wayhouse tally: \"I will protect the courier within the Guest Right already granted. The seal does not put its armed escort beneath my roof, and the missing bed will not appear because a cover sheet asks for it.\""
		if status == "public_scope_recorded":
			return "Maelin approves the narrow notice: \"Guest Right is a duty of the host to the guest admitted under its terms. It is not an order to house an army or a judgment on a paper I did not issue.\""
		return "Maelin speaks without surrendering Thornwald's jurisdiction: \"I will not abandon a courier admitted under Guest Right. I will not pretend that hospitality gives me command over another ruler's escort or over a distant sanctuary.\""
	if char_id == "othmar_veyrmark":
		if opening == "request_silvercross_collation" or scope_choice == "request_witnessed_cross_check":
			return "Othmar studies the two copies beside the Chancery seal: \"Silvercross can compare the records entrusted to it. Neutrality does not let me certify another sovereign's charter, open a foreign road or turn three separate permissions into one treaty.\""
		if status == "private_notice_recorded":
			return "Othmar keeps the public docket closed: \"The bearer's name need not be made a market rumour. My pass remains valid only within its stated route, term and beneficiary. I will not enlarge it by courtesy.\""
		return "Othmar answers from the Neutrality Chancery: \"A safe-conduct is a duty written to a beneficiary on a specified route. It is not a promise that every bridge, border or guard in another polity must obey me.\""
	if char_id == "aurelian_ix":
		if opening == "request_three_scopes":
			return "Aurelian replies through his own chancery: \"The Church will state the sanctuary charter in its own words. Shelter is neither endorsement of the other papers nor an authority to command Thornwald or Veyrmark.\""
		if status == "origin_review_pending":
			return "Aurelian permits the separate review: \"Our record may answer what the Church issued and whom it protected. It cannot say who joined the papers or what that person intended.\""
		return "Aurelian's answer is restrained: \"The Church's sanctuary applies where its charter says it applies, to the person it names and for the term it grants. It does not make a packet true or a political claim holy.\""
	return "The three instruments must be read under their own authorities. A missing custody entry is not proof of forgery, and a seal on one paper does not bind the other two."

const VALEDORN_RIVALRY_CHOICE_IDS: Array = [
	"bridge_audit", "bridge_relief", "bridge_noninterference",
	"salt_public_scales", "salt_conversion", "salt_preserve_contracts",
	"oath_muster_audit", "oath_dependant_relief", "oath_no_intervention",
	"widow_hearing", "widow_stay", "widow_noninterference",
	"copies_collation", "copies_public_schedule", "copies_preserve"
]

func _default_valedorn_rivalry_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": VALEDORN_RIVALRY_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"choice_history": [], "debt_ledger": []
	}

func _sanitize_valedorn_rivalry_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_valedorn_rivalry_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, VALEDORN_RIVALRY_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(VALEDORN_RIVALRY_FIRST_DAY, int(source.get("next_offer_day", VALEDORN_RIVALRY_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < VALEDORN_RIVALRY_STAGE_COUNT else -1
	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			if not VALEDORN_RIVALRY_CHOICE_IDS.has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - VALEDORN_RIVALRY_STAGE_COUNT), history.size())
	var debt_ledger: Array = []
	var raw_ledger: Variant = source.get("debt_ledger", [])
	if typeof(raw_ledger) == TYPE_ARRAY:
		for entry_v: Variant in raw_ledger:
			if typeof(entry_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = entry_v as Dictionary
			var owner: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if owner.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			debt_ledger.append({
				"day": day,
				"counterparty": owner.substr(0, 72),
				"obligation": obligation.substr(0, 240)
			})
	state["debt_ledger"] = debt_ledger.slice(maxi(0, debt_ledger.size() - VALEDORN_RIVALRY_STAGE_COUNT), debt_ledger.size())
	return state

func _valedorn_rivalry_choice_at(stage: int) -> String:
	for record_v: Variant in valedorn_rivalry.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

func offer_valedorn_rivalry_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(valedorn_rivalry.get("stage", 0))
	if campaign_day < VALEDORN_RIVALRY_FIRST_DAY or campaign_day < int(valedorn_rivalry.get("next_offer_day", VALEDORN_RIVALRY_FIRST_DAY)):
		return
	if stage >= VALEDORN_RIVALRY_STAGE_COUNT:
		return
	# The earlier Day-15 family reckoning owns the dispatch channel until all seven of its stages are resolved.
	if int(halvar_reckoning.get("stage", 0)) < HALVAR_RECKONING_STAGE_COUNT or int(halvar_reckoning.get("pending_stage", -1)) >= 0:
		return
	if int(eighth_measure.get("stage", 0)) < EIGHTH_MEASURE_STAGE_COUNT or int(eighth_measure.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(valedorn_rivalry.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(valedorn_rivalry.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_valedorn_rivalry_dispatch(stage)
	if dispatch.is_empty():
		return
	valedorn_rivalry["pending_stage"] = stage
	valedorn_rivalry["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)

func _build_valedorn_rivalry_dispatch(stage: int) -> Dictionary:
	var bridge_choice: String = _valedorn_rivalry_choice_at(0)
	var salt_choice: String = _valedorn_rivalry_choice_at(1)
	var oath_choice: String = _valedorn_rivalry_choice_at(2)
	var widow_choice: String = _valedorn_rivalry_choice_at(3)
	var body: String = ""
	var title: String = ""
	var subtitle: String = "Campaign Day %d · Valedorn succession correspondence" % campaign_day
	var choices: Array = []
	match stage:
		0:
			title = "THE LION THRONE · THE BRIDGE ACCOUNT"
			subtitle = "Campaign Day %d · Crownland approach · Toll and maintenance" % campaign_day
			body = "A freight bridge on an approach to Valedorn has been closed after an axle failure. Royal receipts show tolls collected; the maintenance roll shows gaps. Queen Isolde's officers have ordered the chain lowered while they assign the repair liability. House Solmere's advocate answers that the old grant joined the right to collect with a duty to maintain. Neither account, as delivered, proves who owes what. Wagons wait; no cargo loss is yet verified. Maerwynn offers to preserve her copy under a separate receipt. Eldar cannot command the bridge or decide Valedorn law. Blackthorne may fund a bounded comparison, offer relief without claiming a precedent, or remain outside the dispute."
			choices = [
				{"label": "Fund an Independent Toll-and-Maintenance Comparison (−70 SM)", "sm": -70, "required_sm": 70, "valedorn_rivalry_stage": 0, "valedorn_rivalry_choice": "bridge_audit", "valedorn_rivalry_counterparty": "bridge guild and Crownland accounts", "valedorn_rivalry_ledger": "The comparison must be returned to both sides; funding it admits no liability and creates no toll right.", "note": "The Bridge Account: Blackthorne funded an independent comparison of toll receipts and maintenance records (−70 SM). No liability, toll right or claimant's legal position was decided."},
				{"label": "Offer a One-Time Repair Grant Under Separate Receipt (−150 SM)", "sm": -150, "required_sm": 150, "valedorn_rivalry_stage": 0, "valedorn_rivalry_choice": "bridge_relief", "valedorn_rivalry_counterparty": "bridge users and repair contractor", "valedorn_rivalry_ledger": "The grant is one-time relief only; it does not renew the toll, admit Crown liability or bind future budgets.", "note": "The Bridge Account: Blackthorne offered a one-time repair grant (−150 SM), expressly without accepting a toll precedent or assuming future maintenance."},
				{"label": "Record the Dispute; Make No Commitment", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 0, "valedorn_rivalry_choice": "bridge_noninterference", "valedorn_rivalry_counterparty": "bridge users", "valedorn_rivalry_ledger": "No Blackthorne repair or audit promise was made; the bridge dispute remains with its competent Valedorn authorities.", "note": "The Bridge Account: Eldar kept Blackthorne outside the bridge dispute. The toll, repair duty and claimant positions remain unresolved."}
			]
		1:
			title = "THE LION THRONE · THE MEASURE OF SALT"
			subtitle = "Campaign Day %d · Market weights · Contract conversion" % campaign_day
			var bridge_line: String = "No Blackthorne intervention is recorded in the earlier bridge dispute."
			if bridge_choice == "bridge_audit":
				bridge_line = "The bridge comparison was funded; its report is still an obligation to return, not a ruling."
			elif bridge_choice == "bridge_relief":
				bridge_line = "The one-time bridge grant was recorded separately from any admission of liability."
			body = "%s Several Valedorn markets have changed to the revised royal weight. Older supply contracts and guild books use a different measure. A few conversion tables reached private buyers before the official public schedule; one copy bears the mark of a Solmere intermediary, but its route and purpose are not established. Isolde orders a public conversion register. The register corrects a real administrative inconsistency, yet traders holding old-price contracts may still lose money during the change. Maerwynn can use the early table to strengthen private bargaining without proving that the Queen's measure is unlawful. Choose whether Blackthorne funds public scales, supports the published conversion or preserves the disputed contracts without taking a side." % bridge_line
			choices = [
				{"label": "Fund Dual-Calibration Public Scales (−45 SM)", "sm": -45, "required_sm": 45, "valedorn_rivalry_stage": 1, "valedorn_rivalry_choice": "salt_public_scales", "valedorn_rivalry_counterparty": "market guilds", "valedorn_rivalry_ledger": "The public scales must remain available to merchants using either contract measure; compensation is not promised.", "note": "The Measure of Salt: Blackthorne funded dual-calibrated public scales (−45 SM). The conversion became easier to verify; losses under old contracts were not automatically compensated."},
				{"label": "Fund Distribution of Isolde's Published Conversion Register (−25 SM)", "sm": -25, "required_sm": 25, "valedorn_rivalry_stage": 1, "valedorn_rivalry_choice": "salt_conversion", "valedorn_rivalry_counterparty": "royal market clerks and contract holders", "valedorn_rivalry_ledger": "The Crown's conversion schedule must be distributed with its assumptions and effective date visible.", "note": "The Measure of Salt: Blackthorne funded distribution of Isolde's published conversion register (−25 SM). Publication did not settle private contract compensation."},
				{"label": "Preserve Contract Copies; Decline to Finance Either Standard", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 1, "valedorn_rivalry_choice": "salt_preserve_contracts", "valedorn_rivalry_counterparty": "merchants holding older contracts", "valedorn_rivalry_ledger": "Original contract copies are to be preserved; no market loss or royal wrongdoing is presumed.", "note": "The Measure of Salt: Blackthorne preserved the disputed contract copies without financing either side. The measure conversion and claimed losses remain open."}
			]
		2:
			title = "THE LION THRONE · THE UNPAID OATH"
			subtitle = "Campaign Day %d · House Solmere · Muster and pay records" % campaign_day
			var salt_line: String = "No prior Blackthorne-funded market intervention is recorded."
			if salt_choice == "salt_public_scales":
				salt_line = "Dual-calibrated scales were funded, but they did not compensate old-price contracts."
			elif salt_choice == "salt_conversion":
				salt_line = "The published conversion register was distributed; private contract losses remain separate."
			body = "%s A review of House Solmere's 1,600 sworn household men-at-arms begins after several pay receipts are challenged by dependants and creditors. The 1,600 is the household's sworn total, not a force assembled in one place or immediately deployable. Muster, present strength, leave, injury, arrears and a household's ability to pay are separate records. Isolde's administration offers a narrow verification process and a sealed appeal; it cannot take command of Solmere's men. Maerwynn resists allowing disputed receipts to be used as proof of mutiny, while a private creditor circulates a severe advance against future estate income. Its principal is not reliably identified. Choose whether to fund neutral verification, relief for verified dependants or no intervention." % salt_line
			choices = [
				{"label": "Fund an Independent Muster-and-Receipt Audit (−95 SM)", "sm": -95, "required_sm": 95, "valedorn_rivalry_stage": 2, "valedorn_rivalry_choice": "oath_muster_audit", "valedorn_rivalry_counterparty": "Solmere household pay claimants", "valedorn_rivalry_ledger": "The audit must distinguish sworn total, present muster, pay due and paid receipts; it cannot certify command readiness.", "note": "The Unpaid Oath: Blackthorne funded an independent comparison of the Solmere muster and pay receipts (−95 SM). The audit did not deploy troops, certify arrears or declare mutiny."},
				{"label": "Fund a Verified Dependants' Food Convoy (−140 SM)", "sm": -140, "required_sm": 140, "valedorn_rivalry_stage": 2, "valedorn_rivalry_choice": "oath_dependant_relief", "valedorn_rivalry_counterparty": "verified Solmere military dependants", "valedorn_rivalry_ledger": "Relief is limited to verified dependants and counted deliveries; it is not a wage settlement or promise of continuing support.", "note": "The Unpaid Oath: Blackthorne funded a one-time food convoy for verified Solmere dependants (−140 SM). No household payroll was assumed and no troop total changed."},
				{"label": "Leave Solmere's Household Accounts to Solmere", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 2, "valedorn_rivalry_choice": "oath_no_intervention", "valedorn_rivalry_counterparty": "House Solmere", "valedorn_rivalry_ledger": "Blackthorne assumed no payroll, relief or muster obligation; House Solmere retains its own accounts and command.", "note": "The Unpaid Oath: Eldar declined to intervene in House Solmere's pay and muster records. Its 1,600 sworn household total and actual readiness remain distinct."}
			]
		3:
			title = "THE LION THRONE · THE WIDOW'S THIRD"
			subtitle = "Campaign Day %d · Dower rights · Creditor's lien" % campaign_day
			var oath_line: String = "No Blackthorne payment or audit obligation was accepted in the Solmere pay dispute."
			if oath_choice == "oath_muster_audit":
				oath_line = "The independent muster-and-receipt comparison was funded; no arrears or mutiny finding was made."
			elif oath_choice == "oath_dependant_relief":
				oath_line = "A one-time food convoy for verified dependants was funded; it did not settle military wages."
			body = "%s A widow's dower claim over an estate is challenged by a creditor's lien. The marriage settlement, rent accounts and loan schedule do not yet agree. A private factor offers to clear the debt in return for a share of future estate income; the offer uses details not present in the public notice. Its source is unproven. Maerwynn's intermediary argues that the estate should not be left to decay while the court deliberates. Isolde insists that the widow receive an independent hearing and that neither claimant use the estate as a proxy for an Elector's vote. The widow refuses to endorse either woman. Blackthorne can support a hearing, seek a temporary no-disposal order, or leave the claim to the court." % oath_line
			choices = [
				{"label": "Fund the Widow's Independent Dower Hearing (−55 SM)", "sm": -55, "required_sm": 55, "valedorn_rivalry_stage": 3, "valedorn_rivalry_choice": "widow_hearing", "valedorn_rivalry_counterparty": "the widow and the competent Valedorn court", "valedorn_rivalry_ledger": "The widow is owed a hearing, not a political pledge; the result remains with the court.", "note": "The Widow's Third: Blackthorne funded an independent dower hearing (−55 SM). The widow made no promise of support and the court's finding remains open."},
				{"label": "Fund a Temporary No-Disposal Filing (−80 SM)", "sm": -80, "required_sm": 80, "valedorn_rivalry_stage": 3, "valedorn_rivalry_choice": "widow_stay", "valedorn_rivalry_counterparty": "the widow's estate and existing tenants", "valedorn_rivalry_ledger": "The estate is protected from disposal only until the stated review date; the filing does not decide ownership or dower value.", "note": "The Widow's Third: Blackthorne funded a time-limited no-disposal filing (−80 SM). It did not decide the dower, validate the lien or secure an Elector's vote."},
				{"label": "Decline to Make the Widow a Political Instrument", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 3, "valedorn_rivalry_choice": "widow_noninterference", "valedorn_rivalry_counterparty": "the widow", "valedorn_rivalry_ledger": "No political support or legal promise was made; the widow remains free to pursue her own case.", "note": "The Widow's Third: Eldar declined to use the widow's dispute for either claimant. Her independent claim remains before the competent court."}
			]
		4:
			title = "THE LION THRONE · THREE COPIES, ONE QUESTION"
			subtitle = "Campaign Day %d · Royal Archives · Provenance and legal scope" % campaign_day
			var widow_line: String = "No Blackthorne commitment is recorded in the widow's dower claim."
			if widow_choice == "widow_hearing":
				widow_line = "The independent hearing was funded; the widow's support was never pledged."
			elif widow_choice == "widow_stay":
				widow_line = "A temporary no-disposal filing was funded; ownership and dower value remain undecided."
			body = "%s A delayed archive reply identifies three relevant records in separate custody: the copy already submitted by House Solmere, a later confirmation kept in a royal collection, and an archival transcript whose relationship to the other two is not yet established. They are not three independent witnesses. Their wording, material, seals, dates, repair history and custody still require comparison. An authentic document would not by itself determine the full legal effect of the elder-line claim. Maerwynn asks that each item be returned to a named custody point after examination. Isolde's clerks agree to publish a schedule of what was compared, not a conclusion before the work is done. Four of seven Electors remain necessary for formal Recognition. Choose whether Blackthorne funds independent collation, pays for a public schedule or preserves the existing records without financing the review." % widow_line
			choices = [
				{"label": "Fund Independent Three-Record Collation (−120 SM)", "sm": -120, "required_sm": 120, "valedorn_rivalry_stage": 4, "valedorn_rivalry_choice": "copies_collation", "valedorn_rivalry_counterparty": "House Solmere and the Royal Archives", "valedorn_rivalry_ledger": "All three records must be returned to named custodians; collation is not authentication or political recognition.", "note": "Three Copies, One Question: Blackthorne funded an independent collation (−120 SM). The report remains evidentiary; it does not authenticate the charter, settle its legal effect or record a vote."},
				{"label": "Fund a Public Comparison Schedule (−65 SM)", "sm": -65, "required_sm": 65, "valedorn_rivalry_stage": 4, "valedorn_rivalry_choice": "copies_public_schedule", "valedorn_rivalry_counterparty": "the seven Elector offices and archive custodians", "valedorn_rivalry_ledger": "The public schedule must identify what was and was not compared without publishing protected source details.", "note": "Three Copies, One Question: Blackthorne funded a public schedule of the archive comparison (−65 SM). No record was declared genuine and no Elector vote was counted."},
				{"label": "Preserve Existing Copies; Finance No Further Review", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 4, "valedorn_rivalry_choice": "copies_preserve", "valedorn_rivalry_counterparty": "House Solmere and the Royal Archives", "valedorn_rivalry_ledger": "The records remain in their current custody; no claim is made that silence proves authenticity or forgery.", "note": "Three Copies, One Question: Eldar preserved the existing records without funding further review. The charter's provenance and legal effect remain unresolved."}
			]
		_:
			return {}
	return {
		"id": "valedorn_rivalry_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

func _can_resolve_valedorn_rivalry_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("valedorn_rivalry_stage", -1))
	var choice_id: String = str(choice.get("valedorn_rivalry_choice", ""))
	if stage < 0 or stage >= VALEDORN_RIVALRY_STAGE_COUNT:
		return false
	if stage != int(valedorn_rivalry.get("stage", 0)) or stage != int(valedorn_rivalry.get("pending_stage", -1)):
		return false
	if not VALEDORN_RIVALRY_CHOICE_IDS.has(choice_id):
		return false
	if treasury_sm < int(choice.get("required_sm", 0)):
		return false
	return true

func _resolve_valedorn_rivalry_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("valedorn_rivalry_stage", -1))
	var choice_id: String = str(choice.get("valedorn_rivalry_choice", ""))
	var history: Array = valedorn_rivalry.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	valedorn_rivalry["choice_history"] = history.slice(maxi(0, history.size() - VALEDORN_RIVALRY_STAGE_COUNT), history.size())
	var counterparty: String = str(choice.get("valedorn_rivalry_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("valedorn_rivalry_ledger", "")).strip_edges()
	if not counterparty.is_empty() and not obligation.is_empty():
		var ledger: Array = valedorn_rivalry.get("debt_ledger", []) as Array
		ledger.append({"day": campaign_day, "counterparty": counterparty, "obligation": obligation})
		valedorn_rivalry["debt_ledger"] = ledger.slice(maxi(0, ledger.size() - VALEDORN_RIVALRY_STAGE_COUNT), ledger.size())
		add_chronicle("Valedorn obligation ledger · %s: %s" % [counterparty, obligation])
	valedorn_rivalry["stage"] = stage + 1
	valedorn_rivalry["pending_stage"] = -1
	valedorn_rivalry["last_resolved_day"] = campaign_day
	valedorn_rivalry["next_offer_day"] = campaign_day + VALEDORN_RIVALRY_INTERVAL_DAYS

func _default_four_ledgers_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": FOUR_LEDGERS_FIRST_DAY, "pending_stage": -1,
		"last_offer_day": 0, "last_resolved_day": 0,
		"manifest_path": "", "harbour_path": "", "settlement_path": "",
		"route_flow": 35, "cargo_pending_t": FOUR_LEDGERS_CARGO_TONNES,
		"delivered_tonnes": 0, "status": "manifest_disputed",
		"choice_history": [], "obligation_ledger": []
	}

func _sanitize_four_ledgers_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_four_ledgers_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, FOUR_LEDGERS_STAGE_COUNT)
	state["stage"] = stage
	var minimum_offer_day: int = int(FOUR_LEDGERS_STAGE_DAYS[stage]) if stage < FOUR_LEDGERS_STAGE_COUNT else 0
	state["next_offer_day"] = maxi(minimum_offer_day, int(source.get("next_offer_day", minimum_offer_day))) if stage < FOUR_LEDGERS_STAGE_COUNT else 0
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < FOUR_LEDGERS_STAGE_COUNT else -1
	state["route_flow"] = clampi(int(source.get("route_flow", 35)), 0, 100)
	state["cargo_pending_t"] = clampi(int(source.get("cargo_pending_t", FOUR_LEDGERS_CARGO_TONNES)), 0, FOUR_LEDGERS_CARGO_TONNES)
	state["delivered_tonnes"] = clampi(int(source.get("delivered_tonnes", 0)), 0, FOUR_LEDGERS_CARGO_TONNES)
	if int(state["delivered_tonnes"]) == FOUR_LEDGERS_CARGO_TONNES:
		state["cargo_pending_t"] = 0
	var manifest_path: String = str(source.get("manifest_path", ""))
	state["manifest_path"] = manifest_path if manifest_path in ["", "independent_audit", "goldmere_escrow", "held"] else ""
	var harbour_path: String = str(source.get("harbour_path", ""))
	state["harbour_path"] = harbour_path if harbour_path in ["", "neutral_inspection", "limited_escort", "suspended"] else ""
	var settlement_path: String = str(source.get("settlement_path", ""))
	state["settlement_path"] = settlement_path if settlement_path in ["", "neutral_charter", "reconciled_fees", "skeld_suspended"] else ""
	var status: String = str(source.get("status", "manifest_disputed"))
	state["status"] = status if status in ["manifest_disputed", "awaiting_harbour", "awaiting_exchange", "delivered", "held"] else "manifest_disputed"
	if int(state["delivered_tonnes"]) == FOUR_LEDGERS_CARGO_TONNES:
		state["status"] = "delivered"
	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_stage >= FOUR_LEDGERS_STAGE_COUNT:
				continue
			if event_day < int(FOUR_LEDGERS_STAGE_DAYS[event_stage]) or event_day > campaign_day or seen_stages.has(event_stage):
				continue
			if not (FOUR_LEDGERS_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - FOUR_LEDGERS_STAGE_COUNT), history.size())
	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var obligation: Dictionary = obligation_v as Dictionary
			var obligation_stage: int = int(obligation.get("stage", -1))
			var holder: String = str(obligation.get("holder", "")).strip_edges()
			var entry: String = str(obligation.get("entry", "")).strip_edges()
			var obligation_day: int = int(obligation.get("day", 0))
			if obligation_stage < 0 or obligation_stage >= stage or obligation_day < int(FOUR_LEDGERS_STAGE_DAYS[obligation_stage]) or obligation_day > campaign_day:
				continue
			if holder.is_empty() or entry.is_empty():
				continue
			obligations.append({"stage": obligation_stage, "day": obligation_day, "holder": holder.substr(0, 72), "entry": entry.substr(0, 240)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - FOUR_LEDGERS_STAGE_COUNT), obligations.size())
	return state

func offer_four_ledgers_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(four_ledgers_state.get("stage", 0))
	if int(eighth_measure.get("stage", 0)) < EIGHTH_MEASURE_STAGE_COUNT or int(eighth_measure.get("pending_stage", -1)) >= 0:
		return
	if stage >= FOUR_LEDGERS_STAGE_COUNT or campaign_day < int(four_ledgers_state.get("next_offer_day", FOUR_LEDGERS_FIRST_DAY)):
		return
	if player_location_id != str(FOUR_LEDGERS_STAGE_LOCATIONS[stage]):
		return
	if int(halvar_reckoning.get("pending_stage", -1)) >= 0 or int(valedorn_rivalry.get("pending_stage", -1)) >= 0 or int(black_stair_rivalry.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(four_ledgers_state.get("pending_stage", -1))
	if (pending >= 0 and (not force_reoffer or pending != stage)) or (not force_reoffer and int(four_ledgers_state.get("last_offer_day", 0)) == campaign_day):
		return
	var dispatch: Dictionary = _build_four_ledgers_dispatch(stage)
	if dispatch.is_empty():
		return
	four_ledgers_state["pending_stage"] = stage
	four_ledgers_state["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)

func _build_four_ledgers_dispatch(stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	match stage:
		0:
			title = "THE WAR OF THE FOUR LEDGERS · THE ELEVEN-BARGE MANIFEST"
			subtitle = "Campaign Day %d · Blackthorne Keep · 640 tonnes / 11 barges" % campaign_day
			body = "Four sealed records reach Blackthorne. Ordel's River Ledger, held by Jorin Vass, records gauge, toll, custody and dispatch. Dain Orrow, Ordel's champion, has supplied a separately attributed sounding note: every depth must name its bend, hour, method and witness. His river knowledge does not make him River Marshal or certify cargo. Skeld's Convoy Tonnage Ledger, held under Sea-Empress Ysra Hald and High Admiral Hakon Strom, records hulls and declared loads. Mina Pell's corrected manifest and Verena Bargewell's insurance file do not yet reconcile with Countess Elsbeth's Goldmere Grain Writ. Elsbeth is one of Valedorn's Seven Electors; the grain warrant and her vote are separate powers, and neither can certify the receiving weight. The Garamov Reserve Ledger will recognize nothing until authorised carriers receive a weighed, inspected delivery at Frostgate Exchange Yard. The cargo is exactly 640 tonnes across eleven barges: ten at 58 tonnes and Ashen Bell at 60. The Domain imports roughly 35–45 percent of its annual grain, about 2,000–3,100 tonnes; this convoy is approximately 20.6–32 percent of that import stream before inspection or spoilage. A forecast, a warrant, a loaded hold and received stock are four different facts. Hakon's universal Black Certificate would place every major waterway under Skeld inspection; Elsbeth has answered by withholding Skeld-bound Goldmere food warrants. Those clashes descend from the five years and seven months War of the High Pass and the Deep Keel between Empress Yseld Avarenne and Sea-Empress Ysra Hald. Hundreds of Avarrans and hundreds of Skelders were killed before King Aldric III's peace ended the open war months before his death on Campaign Day 1; the names, causes and compensation claims were never reconciled into one reliable return. Aldric's Peace limited Avarran tolls to road services actually used and rejected a Skeld certificate over foreign waterways. Hakon's Black Certificate and Elsbeth's counter-restriction are the later commercial struggle over that boundary. The present cargo is disputed, not lost. Corridor flow: %d/100." % int(four_ledgers_state.get("route_flow", 35))
			choices = [
				{"label": "Fund a Four-Record Manifest and Insurance Audit (−80 SM)", "sm": -80, "required_sm": 80, "four_ledgers_stage": 0, "four_ledgers_choice_id": "manifest_joint_audit", "note": "Four Ledgers · Manifest: funded an independent comparison of the Ordel, Skeld, Goldmere and Garamov records (−80 SM). The 640 tonnes remain pending; no cargo was added to stores."},
				{"label": "Place a Goldmere Release and Carrier Escrow (−220 SM)", "sm": -220, "required_sm": 220, "four_ledgers_stage": 0, "four_ledgers_choice_id": "manifest_goldmere_escrow", "note": "Four Ledgers · Warrant: placed a bounded Goldmere release and authorised-carrier escrow (−220 SM). The shipment remains pending inspection and physical receipt."},
				{"label": "Hold the Manifest; Make No Accusation (No Cost)", "sm": 0, "required_sm": 0, "four_ledgers_stage": 0, "four_ledgers_choice_id": "manifest_hold", "note": "Four Ledgers · Hold: kept the conflicting manifest and warrant open. No cargo, credit, route access or wrongdoing was presumed."}
			]
		1:
			title = "THE WAR OF THE FOUR LEDGERS · THE IRON BOOM CONVOY ENGAGEMENT"
			subtitle = "Campaign Day %d · Kraken's Reach · Armed inspection and pilotage" % campaign_day
			var manifest_line: String = "The first-stage manifest decision is not recorded."
			match str(four_ledgers_state.get("manifest_path", "")):
				"independent_audit":
					manifest_line = "The four-record audit is funded; its copy comparison does not itself release cargo."
				"goldmere_escrow":
					manifest_line = "Goldmere's limited release escrow is funded; the receiving receipt is still outstanding."
				"held":
					manifest_line = "The original manifest remains held without an allegation of fraud."
			body = "%s At Kraken's Reach, Hakon Strom has raised the mechanically operated Iron Boom and demands the Skeld Black Certificate for commercial vessels on every major waterway. The demand revives the argument that ended the War of the High Pass and the Deep Keel: five years and seven months of conflict between Empress Yseld Avarenne's Avarra and Ysra Hald's Skeld ended by King Aldric III's armistice, not by either side abandoning its jurisdiction. Aldric's Peace left posted Avarran tolls lawful only for a road service actually used; it did not let Skeld inspect foreign waters or charge a toll on cargo still at sea. Hakon calls his certificate a common safeguard against blockades and piracy; other sovereigns see a single admiralty claiming authority over their waters. Ysra remains Skeld's sovereign, while Avarran pass law remains under Yseld and its charters. Freya Skarsdottir's repair list distinguishes registered hulls from seaworthy ships, while Eira Hald's pilot soundings do not match every clean chart. The 420 Chain Guard and 280 Greywake Boarding Company are present, but a muster is not proof that every marine is fit or every ship ready. Haakon Greywake, Skeld's champion, keeps a separate account of crew risk and the cargo sacrifice; he is not High Admiral Hakon Strom, does not command the 280 marines by his champion title and cannot decide the insurer's general-average claim. An armed boarding dispute has already cost lives during the long cold war. The current tide window is narrow; no report alone proves piracy, sabotage or lawful seizure. The convoy's insurer has reserved its position on general-average expenses; no claim is paid merely by being entered. Corridor flow: %d/100. Choose a bounded inspection, a costly limited escort, or a suspension until hull, crew and tide records agree." % [manifest_line, int(four_ledgers_state.get("route_flow", 35))]
			choices = [
				{"label": "Accept an Independent Pilot, Hull and Cargo Inspection (−120 SM)", "sm": -120, "required_sm": 120, "four_ledgers_stage": 1, "four_ledgers_choice_id": "harbour_neutral_inspection", "note": "Four Ledgers · Kraken's Reach: funded independent pilot, hull and cargo inspection (−120 SM); Skeld retains no exclusive right to certify foreign waters."},
				{"label": "Arrange a Limited Commercial Escort; Contest the Monopoly (−260 SM)", "sm": -260, "required_sm": 260, "four_ledgers_stage": 1, "four_ledgers_choice_id": "harbour_limited_escort", "note": "Four Ledgers · Kraken's Reach: funded a limited commercial escort and formally contested exclusive Skeld inspection (−260 SM). This is not a Garamov troop deployment or declaration of war."},
				{"label": "Suspend Sailing Until the Tide and Repair Returns Reconcile", "sm": 0, "required_sm": 0, "four_ledgers_stage": 1, "four_ledgers_choice_id": "harbour_suspend_sailing", "note": "Four Ledgers · Kraken's Reach: sailing was suspended pending independent pilot and repair evidence. The delay costs time; no vessel is declared captured or lost."}
			]
		2:
			title = "THE WAR OF THE FOUR LEDGERS · THE FOUR SIGNATURES"
			subtitle = "Campaign Day %d · Frostgate Exchange Yard · Outside the Domain boundary" % campaign_day
			var harbour_line: String = "No harbour decision is recorded."
			match str(four_ledgers_state.get("harbour_path", "")):
				"neutral_inspection":
					harbour_line = "An independent pilot, hull and cargo inspection is on file."
				"limited_escort":
					harbour_line = "A limited commercial escort was funded; no Domain soldiers were dispatched."
				"suspended":
					harbour_line = "Sailing was suspended; the delay and berth costs remain part of the account."
			body = "Current Goldmere–Frostgate corridor flow: %d/100. At Frostgate Exchange Yard, outside the closed Domain frontier, the eleven barges can be transferred only through measured bays, inspected cargo and authorised Domain carriers. Verena Bargewell's insurer invokes general average for the extraordinary voyage expense; the captains insist that a saved hull does not settle who ordered the sacrifice. The manifest declares 640 tonnes; the receiving weight, condition and signed delivery receipt remain separate facts. Outside officials do not gain entry to internal roads, and a commercial charter does not grant military passage. King Aldric III's armistice — remembered as Aldric's Peace — stopped the general armed contest after five years and seven months, months before his death on Campaign Day 1. It left Avarran road tolls tied to services actually used and denied Skeld universal inspection rights; it did not erase the later Skeld food restriction, old claims or the need for a successor guarantee. The present convoy follows the existing Goldmere–Greybridge–Frostgate land leg; this settlement neither opens an Avarran pass nor adjudicates a pass lord's separate charter. Eldar convenes the receiving authorities and the wider sovereign witnesses; he can guarantee the Domain's side of the handover, not command the other crowns. The other sovereigns have joined this narrow settlement because none can safely let either universal naval inspection or retaliatory food denial become a continental rule. %s Select the neutral charter, pay the reconciled claims in full, or suspend Skeld convoy privileges." % [int(four_ledgers_state.get("route_flow", 35)), harbour_line]
			choices = [
				{"label": "Sign the Neutral Four-Party Charter; Release Measured Cargo (−120 SM)", "sm": -120, "required_sm": 120, "four_ledgers_stage": 2, "four_ledgers_choice_id": "settlement_neutral_charter", "note": "Four Ledgers · Frostgate: the neutral four-party charter was signed; all eleven barges were weighed and the inspected 640 tonnes were received at Frostgate Exchange Yard (+640 t grain, −120 SM). Trade access is not Domain entry."},
				{"label": "Pay Reconciled Fees, Insurance and Crew Claims (−350 SM)", "sm": -350, "required_sm": 350, "four_ledgers_stage": 2, "four_ledgers_choice_id": "settlement_reconciled_fees", "note": "Four Ledgers · Frostgate: reconciled fees, insurance and crew claims were paid (−350 SM); the inspected 640 tonnes were received at Frostgate Exchange Yard (+640 t grain). No unpaid claim is silently forgiven."},
				{"label": "Suspend Skeld Convoy Privileges; Keep Cargo Held", "sm": 0, "required_sm": 0, "four_ledgers_stage": 2, "four_ledgers_choice_id": "settlement_suspend_skeld", "note": "Four Ledgers · Frostgate: Skeld convoy privileges were suspended. The corridor remains impaired and all 640 tonnes remain undelivered; no food was added to the Domain stores."}
			]
	return {"id": "four_ledgers_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

func _can_resolve_four_ledgers_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("four_ledgers_stage", -1))
	if stage < 0 or stage >= FOUR_LEDGERS_STAGE_COUNT:
		return false
	if stage != int(four_ledgers_state.get("stage", 0)) or stage != int(four_ledgers_state.get("pending_stage", -1)):
		return false
	var choice_id: String = str(choice.get("four_ledgers_choice_id", ""))
	if not (FOUR_LEDGERS_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	var expected_cost: int = 0
	match choice_id:
		"manifest_joint_audit": expected_cost = 80
		"manifest_goldmere_escrow": expected_cost = 220
		"harbour_neutral_inspection": expected_cost = 120
		"harbour_limited_escort": expected_cost = 260
		"settlement_neutral_charter": expected_cost = 120
		"settlement_reconciled_fees": expected_cost = 350
	if int(choice.get("required_sm", -1)) != expected_cost or int(choice.get("sm", 0)) != -expected_cost:
		return false
	return treasury_sm >= expected_cost

func _resolve_four_ledgers_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("four_ledgers_stage", -1))
	var choice_id: String = str(choice.get("four_ledgers_choice_id", ""))
	if stage < 0 or stage >= FOUR_LEDGERS_STAGE_COUNT:
		return
	var history: Array = four_ledgers_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	four_ledgers_state["choice_history"] = history.slice(maxi(0, history.size() - FOUR_LEDGERS_STAGE_COUNT), history.size())
	var holder: String = ""
	var obligation: String = ""
	match stage:
		0:
			match choice_id:
				"manifest_joint_audit":
					four_ledgers_state["manifest_path"] = "independent_audit"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) + 8, 0, 100)
					holder = "Mina Pell and Verena Bargewell"
					obligation = "Return the four original ledgers and insurance terms for independent comparison; 640 tonnes remain pending."
				"manifest_goldmere_escrow":
					four_ledgers_state["manifest_path"] = "goldmere_escrow"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) + 15, 0, 100)
					holder = "Countess Elsbeth of Goldmere"
					obligation = "Hold the release warrant and carrier escrow to measured delivery; no stock is received early."
				"manifest_hold":
					four_ledgers_state["manifest_path"] = "held"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) - 5, 0, 100)
					holder = "Blackthorne receiving office"
					obligation = "Preserve conflicting originals without an accusation; route delay and cargo risk remain open."
			four_ledgers_state["status"] = "awaiting_harbour"
		1:
			match choice_id:
				"harbour_neutral_inspection":
					four_ledgers_state["harbour_path"] = "neutral_inspection"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) + 15, 0, 100)
					holder = "Eira Hald and Freya Skarsdottir"
					obligation = "Compare original soundings, hull repairs and crew readiness; an inspection certificate is not a sovereignty grant."
				"harbour_limited_escort":
					four_ledgers_state["harbour_path"] = "limited_escort"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) + 8, 0, 100)
					holder = "Verena Bargewell and the licensed captains"
					obligation = "Limit the escort to the contracted convoy; no Domain troop transfer or general declaration of war is authorized."
				"harbour_suspend_sailing":
					four_ledgers_state["harbour_path"] = "suspended"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) - 20, 0, 100)
					holder = "Skeld harbour office"
					obligation = "Keep the convoy berthed until pilot, repair and tide evidence agrees; no capture or cargo loss is presumed."
			four_ledgers_state["status"] = "awaiting_exchange"
		2:
			match choice_id:
				"settlement_neutral_charter":
					four_ledgers_state["settlement_path"] = "neutral_charter"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) + 25, 0, 100)
					holder = "Ordel, Skeld, Goldmere and the Garamov receiving office"
					obligation = "Neutral inspection replaces exclusive naval certification; contracted civilian grain moves only on a measured receipt."
					winter_grain_t += FOUR_LEDGERS_CARGO_TONNES
					four_ledgers_state["delivered_tonnes"] = FOUR_LEDGERS_CARGO_TONNES
					four_ledgers_state["cargo_pending_t"] = 0
					four_ledgers_state["status"] = "delivered"
				"settlement_reconciled_fees":
					four_ledgers_state["settlement_path"] = "reconciled_fees"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) + 35, 0, 100)
					holder = "Verena Bargewell, the licensed captains and Goldmere warrant office"
					obligation = "Reconciled freight, insurance and crew claims are paid; no disputed loss is erased by a general release."
					winter_grain_t += FOUR_LEDGERS_CARGO_TONNES
					four_ledgers_state["delivered_tonnes"] = FOUR_LEDGERS_CARGO_TONNES
					four_ledgers_state["cargo_pending_t"] = 0
					four_ledgers_state["status"] = "delivered"
				"settlement_suspend_skeld":
					four_ledgers_state["settlement_path"] = "skeld_suspended"
					four_ledgers_state["route_flow"] = clampi(int(four_ledgers_state.get("route_flow", 35)) - 25, 0, 100)
					holder = "Four-party commission"
					obligation = "Skeld convoy privileges are suspended; all 640 tonnes remain held and no grain is credited to stores."
					four_ledgers_state["status"] = "held"
	var obligation_ledger: Array = four_ledgers_state.get("obligation_ledger", []) as Array
	obligation_ledger.append({"stage": stage, "day": campaign_day, "holder": holder, "entry": obligation})
	four_ledgers_state["obligation_ledger"] = obligation_ledger.slice(maxi(0, obligation_ledger.size() - FOUR_LEDGERS_STAGE_COUNT), obligation_ledger.size())
	four_ledgers_state["stage"] = stage + 1
	four_ledgers_state["pending_stage"] = -1
	four_ledgers_state["last_resolved_day"] = campaign_day
	four_ledgers_state["next_offer_day"] = FOUR_LEDGERS_STAGE_DAYS[stage + 1] if stage + 1 < FOUR_LEDGERS_STAGE_COUNT else 0
	_apply_four_ledgers_route_flow()

func _apply_four_ledgers_route_flow() -> void:
	if party_manager == null:
		return
	var flow: int = clampi(int(four_ledgers_state.get("route_flow", 35)), 0, 100)
	for party: Dictionary in party_manager.parties:
		if str(party.get("id", "")) != "caravan_goldmere_grain":
			continue
		# This is the existing land-side Goldmere -> Greybridge -> Frostgate grain carrier.
		# Port/inspection policy throttles its road-leg throughput; no route edge or party is created.
		party["four_ledgers_base_speed"] = FOUR_LEDGERS_GOLMERE_CARAVAN_BASE_SPEED
		party["four_ledgers_route_flow"] = flow
		party["four_ledgers_corridor_status"] = "held" if flow == 0 else ("restricted" if flow < 70 else "open")
		party["speed"] = FOUR_LEDGERS_GOLMERE_CARAVAN_BASE_SPEED * float(flow) / 100.0
		return



func _default_weir_ford_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": WEIR_FORD_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "ford_choice": "", "final_choice": "",
		"river_evidence": 0, "ford_evidence": 0, "evidence_quality": 0,
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

func _sanitize_weir_ford_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_weir_ford_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# Old v6 campaigns already beyond the opening day are not interrupted by a new story.
		if campaign_day >= WEIR_FORD_FIRST_DAY:
			state["stage"] = WEIR_FORD_STAGE_COUNT
			state["next_offer_day"] = 0
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, WEIR_FORD_STAGE_COUNT)
	state["stage"] = stage
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var saved_pending: int = int(source.get("pending_stage", -1))

	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_stage >= WEIR_FORD_STAGE_COUNT:
				continue
			if event_stage != history.size() or seen_stages.has(event_stage) or event_day < int(WEIR_FORD_STAGE_DAYS[event_stage]) or event_day > campaign_day:
				continue
			var allowed_choices: Array = WEIR_FORD_STAGE_CHOICE_IDS[event_stage] as Array
			if not allowed_choices.has(choice_id):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	stage = mini(stage, history.size())
	state["stage"] = stage
	state["pending_stage"] = saved_pending if saved_pending == stage and stage < WEIR_FORD_STAGE_COUNT else -1
	state["next_offer_day"] = maxi(int(WEIR_FORD_STAGE_DAYS[stage]), int(source.get("next_offer_day", WEIR_FORD_FIRST_DAY))) if stage < WEIR_FORD_STAGE_COUNT else 0
	state["choice_history"] = history.slice(maxi(0, history.size() - WEIR_FORD_STAGE_COUNT), history.size())

	var opening_choice: String = ""
	var ford_choice: String = ""
	var final_choice: String = ""
	var river_evidence: int = 0
	var ford_evidence: int = 0
	for record_v: Variant in history:
		var record: Dictionary = record_v as Dictionary
		var event_stage: int = int(record.get("stage", -1))
		var choice_id: String = str(record.get("choice_id", ""))
		if event_stage == 0:
			opening_choice = choice_id
			match choice_id:
				"river_paired_gauge_audit":
					river_evidence = 2
				"river_timed_release_trial":
					river_evidence = 1
		elif event_stage == 1:
			ford_choice = choice_id
			match choice_id:
				"ford_witnessed_turn_roll":
					ford_evidence = 2
				"ford_hear_remount_keepers":
					ford_evidence = 1
		elif event_stage == 2:
			final_choice = choice_id
	state["opening_choice"] = opening_choice
	state["ford_choice"] = ford_choice
	state["final_choice"] = final_choice
	state["river_evidence"] = river_evidence
	state["ford_evidence"] = ford_evidence
	state["evidence_quality"] = river_evidence + ford_evidence

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var obligation: Dictionary = obligation_v as Dictionary
			var obligation_stage: int = int(obligation.get("stage", -1))
			var holder: String = str(obligation.get("holder", "")).strip_edges()
			var entry: String = str(obligation.get("entry", "")).strip_edges()
			var obligation_day: int = int(obligation.get("day", 0))
			if obligation_stage < 0 or obligation_stage >= stage or obligation_stage >= WEIR_FORD_STAGE_COUNT:
				continue
			if not seen_stages.has(obligation_stage) or obligation_day < int(WEIR_FORD_STAGE_DAYS[obligation_stage]) or obligation_day > campaign_day:
				continue
			if holder.is_empty() or entry.is_empty():
				continue
			obligations.append({"stage": obligation_stage, "day": obligation_day, "holder": holder.substr(0, 72), "entry": entry.substr(0, 240)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - WEIR_FORD_STAGE_COUNT), obligations.size())

	state["last_resolved_day"] = int(history[-1].get("day", 0)) if not history.is_empty() else 0
	if stage == 0:
		state["status"] = "not_started"
	elif stage < WEIR_FORD_STAGE_COUNT:
		state["status"] = "active"
	else:
		match final_choice:
			"final_transmit_paired_record":
				state["status"] = "evidence_transmitted"
			"final_request_seasonal_hearing":
				state["status"] = "seasonal_hearing_requested"
			"final_file_jurisdictional_reservation":
				state["status"] = "jurisdiction_reserved"
	return state

func offer_weir_ford_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(weir_ford_state.get("stage", 0))
	if stage >= WEIR_FORD_STAGE_COUNT:
		return
	if campaign_day < int(weir_ford_state.get("next_offer_day", WEIR_FORD_FIRST_DAY)):
		return
	if player_location_id != str(WEIR_FORD_STAGE_LOCATIONS[stage]):
		return
	# The chain follows the Day 82/88/95 manifest sequence and does not stack with a pending sovereign dispatch.
	if int(eighth_measure.get("stage", 0)) < EIGHTH_MEASURE_STAGE_COUNT or int(four_ledgers_state.get("stage", 0)) < FOUR_LEDGERS_STAGE_COUNT:
		return
	if int(eighth_measure.get("pending_stage", -1)) >= 0 or int(four_ledgers_state.get("pending_stage", -1)) >= 0:
		return
	if int(halvar_reckoning.get("pending_stage", -1)) >= 0 or int(valedorn_rivalry.get("pending_stage", -1)) >= 0:
		return
	if int(black_stair_rivalry.get("pending_stage", -1)) >= 0:
		return
	if int(sanctuary_cold_war.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(weir_ford_state.get("pending_stage", -1))
	if (pending >= 0 and (not force_reoffer or pending != stage)) or (not force_reoffer and int(weir_ford_state.get("last_offer_day", 0)) == campaign_day):
		return
	var dispatch: Dictionary = _build_weir_ford_dispatch(stage)
	if dispatch.is_empty():
		return
	weir_ford_state["pending_stage"] = stage
	weir_ford_state["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)

func _build_weir_ford_dispatch(stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	match stage:
		0:
			title = "THE WEIR AND THE FORD · THE GAUGE DOES NOT KEEP A PROMISE"
			subtitle = "Campaign Day %d · Tiravel · Crown Sluice-Gates and river records" % campaign_day
			body = "Jorin Vass places two gauge readings beside a barge-draft copy and the Crown Sluice-Gates release book. The marks were taken at different bends and hours; the copy does not name its witness. Talia Ordel can set Ordel's sluice policy, but she cannot make an upstream release harmless to the downstream ferry landing or field channel. Hesper Vane's established lock-house observations remain technical evidence, not sovereign authority. The Day 107 Steppe demand names Eastwind Spring, Greyglass Well, Tumar's Ford and Saran's Cistern. Those are separate Steppe water sites, not part of the Ordel River or fed by these sluices. The comparison is about proof and jurisdiction, not one connected watershed. A river reading is not a cargo receipt; a requested release is not water already received."
			if treasury_sm >= 24:
				choices.append({
					"label": "Commission a Paired Gauge, Sluice-Log and Downstream Witness Audit (−24 SM)",
					"sm": -24, "required_sm": 24, "weir_ford_stage": 0, "weir_ford_choice_id": "river_paired_gauge_audit",
					"weir_ford_counterparty": "Jorin Vass and the Tiravel gauge office",
					"weir_ford_obligation": "Preserve dated readings, gate entries and a named downstream witness; the audit creates no water entitlement.",
					"note": "The Weir and the Ford · Tiravel: funded a paired gauge, sluice-log and downstream witness audit (−24 SM). The record measures the Ordel river only; it grants no Steppe water right."
				})
			if treasury_sm >= 18:
				choices.append({
					"label": "Authorize One Timed, Reversible Sluice Test (−18 SM)",
					"sm": -18, "required_sm": 18, "weir_ford_stage": 0, "weir_ford_choice_id": "river_timed_release_trial",
					"weir_ford_counterparty": "Talia Ordel and the Crown Sluice-Gates keepers",
					"weir_ford_obligation": "Record one limited release against the existing gate schedule and downstream reading; no permanent allocation or new route is created.",
					"note": "The Weir and the Ford · Tiravel: authorised one timed, reversible sluice test (−18 SM). It records a limited interval and does not grant a permanent allocation."
				})
			choices.append({
				"label": "Preserve the Existing Gate Schedule; Request Original Readings (No Cost)",
				"sm": 0, "required_sm": 0, "weir_ford_stage": 0, "weir_ford_choice_id": "river_preserve_schedule",
				"weir_ford_counterparty": "the Tiravel sluice office",
				"weir_ford_obligation": "Keep the current release schedule while the original staff readings and witness notes are obtained; no finding is entered.",
				"note": "The Weir and the Ford · Tiravel: the existing gate schedule was preserved while original readings were requested. No new water release or allocation was presumed."
			})
		1:
			title = "THE WEIR AND THE FORD · THE QUEUE AT TUMAR'S FORD"
			subtitle = "Campaign Day %d · Ordu-Tengir · Seasonal trough and remount records" % campaign_day
			var river_line: String = "No additional Ordel gauge evidence was commissioned; the original readings remain unverified."
			match str(weir_ford_state.get("opening_choice", "")):
				"river_paired_gauge_audit":
					river_line = "The paired Ordel audit was funded; dated gauge and sluice records can be compared with the named downstream witness, but they do not describe Steppe water."
				"river_timed_release_trial":
					river_line = "One reversible Ordel sluice test was authorised; it records a single interval and does not establish a permanent share."
				"river_preserve_schedule":
					river_line = "Tiravel preserved its schedule and requested originals; no fresh flow result is available."
			body = "%s At Ordu-Tengir, Saran Temur has brought the seasonal return to the assembly, while Tumar Bek refuses to certify the Day 107 demand as a lawful shared-use compact. At Tumar's Ford the queue is visible; at Saran's Cistern the water line has fallen below the old chalk mark. Neither fact tells the assembly how many animals actually drank, which camps arrived first, or how many remounts were fit. Arslan Temur may set a provisional policy, but an absent clan's silence is not consent. A written headcount is not a witnessed turn, and a remount on a roll is not a serviceable horse. Khasar Tegin, the forward commander, has inspected the second saddle and refuses to treat a mount as ready merely because its name appears on the return; gait, tack, rest and observed condition remain separate facts. His individual follow-up begins only after this water-and-remount evidence chain closes. The Steppe sites remain separate from Tiravel's river system." % river_line
			if treasury_sm >= 20:
				choices.append({
					"label": "Fund a Witnessed Trough-Turn and Remount-Fitness Roll (−20 SM)",
					"sm": -20, "required_sm": 20, "weir_ford_stage": 1, "weir_ford_choice_id": "ford_witnessed_turn_roll",
					"weir_ford_counterparty": "Saran Temur, Tumar Bek and the appointed well keepers",
					"weir_ford_obligation": "Record actual arrivals, observed trough turns and inspected remount fitness; the roll grants no priority and proves no clan-wide consent.",
					"note": "The Weir and the Ford · Ordu-Tengir: funded a witnessed trough-turn and remount-fitness roll (−20 SM). It records actual use without granting priority or a permanent clan compact."
				})
			if treasury_sm >= 10:
				choices.append({
					"label": "Hear Smaller Clans and Remount Keepers Separately (−10 SM)",
					"sm": -10, "required_sm": 10, "weir_ford_stage": 1, "weir_ford_choice_id": "ford_hear_remount_keepers",
					"weir_ford_counterparty": "smaller Steppe clans and the remount keepers",
					"weir_ford_obligation": "Preserve separate testimony and mark unobserved queues as unknown; no individual witness speaks for every clan.",
					"note": "The Weir and the Ford · Ordu-Tengir: smaller clans and remount keepers were heard separately (−10 SM). Their accounts remain attributed testimony, not a permanent allocation."
				})
			choices.append({
				"label": "Require the Original Seasonal Rolls Before Certifying Any Share (No Cost)",
				"sm": 0, "required_sm": 0, "weir_ford_stage": 1, "weir_ford_choice_id": "ford_request_original_rolls",
				"weir_ford_counterparty": "the Ordu-Tengir seasonal assembly",
				"weir_ford_obligation": "Keep the provisional queue unchanged and request each original seasonal roll; an absent signature is not treated as assent or refusal.",
				"note": "The Weir and the Ford · Ordu-Tengir: original seasonal rolls were requested before certifying a share. No clan consent or priority was inferred."
			})
		2:
			title = "THE WEIR AND THE FORD · TWO BANKS, TWO JURISDICTIONS"
			subtitle = "Campaign Day %d · Blackthorne Keep · The Northern Pastures correspondence" % campaign_day
			var evidence_quality: int = int(weir_ford_state.get("evidence_quality", 0))
			var evidence_line: String = "The surviving record is thin: original readings and seasonal turns remain unverified."
			if evidence_quality >= 4:
				evidence_line = "Both sides of the comparison now have attributed observations: the Ordel gauge audit and the Steppe witnessed trough-turn roll. Their records are strong enough to be compared, not merged."
			elif evidence_quality >= 2:
				evidence_line = "One side of the comparison has a stronger attributed record than the other. The missing side remains an explicit gap, not a fact to be supplied by inference."
			elif evidence_quality == 1:
				evidence_line = "Only a limited timed test or partial testimony is on file; it cannot support a permanent allocation or a legal finding."
			body = "The Day 107 demand from Great Khan Arslan Temur remains the formal cause recorded for the War of the Northern Pastures. Its pasture claims and its requests concerning Eastwind Spring, Greyglass Well, Tumar's Ford and Saran's Cistern are not the same legal question. The Day 114 field engagement, if reached in the living campaign, is resolved by the existing war and battle systems; this dispatch assumes no victory, defeat, occupation or casualty result. %s Talia's sluice authority cannot decide a Steppe well queue, and an Ordu-Tengir return cannot set the Crown Sluice-Gates release schedule. Eldar can preserve evidence and state the Domain's position; he cannot grant another sovereign's water or pasture rights by decree. Choose how the two separately held records should be carried forward. No option changes the war declaration, troops, border, treaty, ownership or water allocation." % evidence_line
			choices = [
				{
					"label": "Transmit Both Records as Non-Binding Comparative Evidence",
					"sm": 0, "required_sm": 0, "weir_ford_stage": 2, "weir_ford_choice_id": "final_transmit_paired_record",
					"weir_ford_counterparty": "Tiravel and Ordu-Tengir record offices",
					"weir_ford_obligation": "Transmit attributed copies for comparison while each office retains its own original, jurisdiction and authority; no share or title is granted.",
					"note": "The Weir and the Ford · Blackthorne: paired records were transmitted as non-binding evidence. The Ordel and Steppe water systems remain separate; no treaty, water share or war outcome changed."
				},
				{
					"label": "Request a Seasonal Hearing Through Existing Sovereign Channels",
					"sm": 0, "required_sm": 0, "weir_ford_stage": 2, "weir_ford_choice_id": "final_request_seasonal_hearing",
					"weir_ford_counterparty": "the Ordel and Eastern Steppe sovereign offices",
					"weir_ford_obligation": "Request a future seasonal hearing with separately represented interests; the request grants no passage, access, water share or treaty status.",
					"note": "The Weir and the Ford · Blackthorne: a seasonal hearing was requested through existing sovereign channels. Consent, attendance and any later agreement remain open."
				},
				{
					"label": "File a Jurisdictional Reservation; Keep Water and Pasture Claims Separate",
					"sm": 0, "required_sm": 0, "weir_ford_stage": 2, "weir_ford_choice_id": "final_file_jurisdictional_reservation",
					"weir_ford_counterparty": "the competent sovereign and Compact offices",
					"weir_ford_obligation": "Preserve the distinction between observed use, seasonal custom, pasture ownership and legal water rights; refer any title dispute to its competent process.",
					"note": "The Weir and the Ford · Blackthorne: a jurisdictional reservation was filed. Measurement, custom, pasture title and legal water rights remain separate questions."
				}
			]
	return {"id": "weir_ford_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

func _can_resolve_weir_ford_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("weir_ford_stage", -1))
	if stage < 0 or stage >= WEIR_FORD_STAGE_COUNT:
		return false
	if stage != int(weir_ford_state.get("stage", 0)) or stage != int(weir_ford_state.get("pending_stage", -1)):
		return false
	var choice_id: String = str(choice.get("weir_ford_choice_id", ""))
	var allowed_choices: Array = WEIR_FORD_STAGE_CHOICE_IDS[stage] as Array
	if not allowed_choices.has(choice_id):
		return false
	var expected_cost: int = 0
	match choice_id:
		"river_paired_gauge_audit": expected_cost = 24
		"river_timed_release_trial": expected_cost = 18
		"ford_witnessed_turn_roll": expected_cost = 20
		"ford_hear_remount_keepers": expected_cost = 10
	if int(choice.get("required_sm", -1)) != expected_cost or int(choice.get("sm", 0)) != -expected_cost:
		return false
	if treasury_sm < expected_cost:
		return false
	if choice.has("grain") or choice.has("elector") or choice.has("trust_character") or choice.has("trust_delta"):
		return false
	for forbidden: String in [
		"stratum", "readiness_delta", "cassian_evidence", "halvar_stage",
		"valedorn_rivalry_stage", "four_ledgers_stage", "black_stair_rivalry_stage",
		"eighth_measure_stage", "sanctuary_cold_war_stage", "rivalry_choice",
		"odran_nhal_choice", "winter_ledger_choice", "winter_ledger_followup_resolved"
	]:
		if choice.has(forbidden):
			return false
	if choice.has("weir_ford_counterparty") != choice.has("weir_ford_obligation"):
		return false
	return true

func _resolve_weir_ford_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("weir_ford_stage", -1))
	var choice_id: String = str(choice.get("weir_ford_choice_id", ""))
	if stage < 0 or stage >= WEIR_FORD_STAGE_COUNT:
		return
	var history: Array = weir_ford_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	weir_ford_state["choice_history"] = history.slice(maxi(0, history.size() - WEIR_FORD_STAGE_COUNT), history.size())
	var holder: String = str(choice.get("weir_ford_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("weir_ford_obligation", "")).strip_edges()
	if stage == 0:
		weir_ford_state["opening_choice"] = choice_id
		match choice_id:
			"river_paired_gauge_audit":
				weir_ford_state["river_evidence"] = 2
			"river_timed_release_trial":
				weir_ford_state["river_evidence"] = 1
			_:
				weir_ford_state["river_evidence"] = 0
		weir_ford_state["status"] = "active"
	elif stage == 1:
		weir_ford_state["ford_choice"] = choice_id
		match choice_id:
			"ford_witnessed_turn_roll":
				weir_ford_state["ford_evidence"] = 2
			"ford_hear_remount_keepers":
				weir_ford_state["ford_evidence"] = 1
			_:
				weir_ford_state["ford_evidence"] = 0
		weir_ford_state["status"] = "active"
	else:
		weir_ford_state["final_choice"] = choice_id
		match choice_id:
			"final_transmit_paired_record":
				weir_ford_state["status"] = "evidence_transmitted"
			"final_request_seasonal_hearing":
				weir_ford_state["status"] = "seasonal_hearing_requested"
			"final_file_jurisdictional_reservation":
				weir_ford_state["status"] = "jurisdiction_reserved"
	weir_ford_state["evidence_quality"] = int(weir_ford_state.get("river_evidence", 0)) + int(weir_ford_state.get("ford_evidence", 0))
	var ledger: Array = weir_ford_state.get("obligation_ledger", []) as Array
	if not holder.is_empty() and not obligation.is_empty():
		ledger.append({"stage": stage, "day": campaign_day, "holder": holder, "entry": obligation})
		weir_ford_state["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - WEIR_FORD_STAGE_COUNT), ledger.size())
		add_chronicle("Weir and Ford obligation ledger · %s: %s" % [holder, obligation])
	weir_ford_state["stage"] = stage + 1
	weir_ford_state["pending_stage"] = -1
	weir_ford_state["last_resolved_day"] = campaign_day
	weir_ford_state["next_offer_day"] = campaign_day + WEIR_FORD_STAGE_INTERVAL_DAYS if stage < WEIR_FORD_STAGE_COUNT - 1 else 0
	if stage == WEIR_FORD_STAGE_COUNT - 1:
		add_chronicle("The Weir and the Ford: the player recorded a process choice. Ordel and Steppe water systems, sovereign jurisdictions and the Northern Pastures war remain governed by their existing records.")

const BLACK_STAIR_RIVALRY_FIRST_DAY: int = 60
const BLACK_STAIR_RIVALRY_STAGE_COUNT: int = 12
const BLACK_STAIR_RIVALRY_INTERVAL_DAYS: int = 9
const BLACK_STAIR_RIVALRY_FOLLOWUP_INTERVAL_DAYS: int = 7
const BLACK_STAIR_RIVALRY_FOLLOWUP_LOCATIONS: Array[String] = [
	"blackthorne_keep", "troutmarket", "falcrest", "thornhall", "aurevannis", "frostgate_outer_hall"
]
const BLACK_STAIR_RIVALRY_STAGE_CHOICE_IDS: Array = [
	["bridge_independent_audit", "bridge_low_load_trial", "bridge_hold"],
	["access_separate_manifests", "access_civilian_relief", "access_no_change"],
	["grain_issue_audit", "grain_relief", "grain_preserve"],
	["mentor_private_question", "mentor_respect_privacy", "mentor_provenance_review"],
	["human_plan_redesign", "human_relief", "human_cost_record"],
	["gate_civilian_writ", "gate_independent_review", "gate_remain_closed"],
	["stable_private_roster", "household_service_return", "clinical_referral", "corvin_account_separate", "beatrice_recorded_hours", "ysoria_compare_copies", "nella_personal_care_note"],
	["rhela_attributed_record", "rhela_local_hearing", "rhela_preserve_unresolved"],
	["corin_draining_plan", "corin_maintenance_terms", "corin_hold_profile"],
	["orren_cross_household_audit", "orren_separate_carts", "orren_preserve_muster"],
	["ashen_cost_appendix", "ashen_revise_mandate", "ashen_retain_wording"],
	["blackstair_qualified_load_record", "blackstair_independent_review", "blackstair_maintain_closure"]
]
const BLACK_STAIR_RIVALRY_CHOICE_COSTS: Dictionary = {
	"bridge_independent_audit": {"sm": -45, "grain": 0},
	"bridge_low_load_trial": {"sm": -20, "grain": 0},
	"bridge_hold": {"sm": 0, "grain": 0},
	"access_separate_manifests": {"sm": -30, "grain": 0},
	"access_civilian_relief": {"sm": -20, "grain": 0},
	"access_no_change": {"sm": 0, "grain": 0},
	"grain_issue_audit": {"sm": -45, "grain": 0},
	"grain_relief": {"sm": -18, "grain": -8},
	"grain_preserve": {"sm": 0, "grain": 0},
	"mentor_private_question": {"sm": 0, "grain": 0},
	"mentor_respect_privacy": {"sm": 0, "grain": 0},
	"mentor_provenance_review": {"sm": -12, "grain": 0},
	"human_plan_redesign": {"sm": -30, "grain": 0},
	"human_relief": {"sm": -20, "grain": -5},
	"human_cost_record": {"sm": 0, "grain": 0},
	"gate_civilian_writ": {"sm": -35, "grain": 0},
	"gate_independent_review": {"sm": -25, "grain": 0},
	"gate_remain_closed": {"sm": 0, "grain": 0},
	"stable_private_roster": {"sm": 0, "grain": 0},
	"household_service_return": {"sm": 0, "grain": 0},
	"clinical_referral": {"sm": 0, "grain": 0},
	"corvin_account_separate": {"sm": 0, "grain": 0},
	"beatrice_recorded_hours": {"sm": 0, "grain": 0},
	"ysoria_compare_copies": {"sm": 0, "grain": 0},
	"nella_personal_care_note": {"sm": 0, "grain": 0},
	"rhela_attributed_record": {"sm": 0, "grain": 0},
	"rhela_local_hearing": {"sm": 0, "grain": 0},
	"rhela_preserve_unresolved": {"sm": 0, "grain": 0},
	"corin_draining_plan": {"sm": 0, "grain": 0},
	"corin_maintenance_terms": {"sm": 0, "grain": 0},
	"corin_hold_profile": {"sm": 0, "grain": 0},
	"orren_cross_household_audit": {"sm": 0, "grain": 0},
	"orren_separate_carts": {"sm": 0, "grain": 0},
	"orren_preserve_muster": {"sm": 0, "grain": 0},
	"ashen_cost_appendix": {"sm": 0, "grain": 0},
	"ashen_revise_mandate": {"sm": 0, "grain": 0},
	"ashen_retain_wording": {"sm": 0, "grain": 0},
	"blackstair_qualified_load_record": {"sm": 0, "grain": 0},
	"blackstair_independent_review": {"sm": 0, "grain": 0},
	"blackstair_maintain_closure": {"sm": 0, "grain": 0}
}

func _default_black_stair_rivalry_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": BLACK_STAIR_RIVALRY_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"choice_history": [], "debt_ledger": [],
		"mentor_disclosed": false, "status": "not_started"
	}

func _sanitize_black_stair_rivalry_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_black_stair_rivalry_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, BLACK_STAIR_RIVALRY_STAGE_COUNT)
	state["stage"] = stage
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, campaign_day)
	var stored_next_offer_day: int = int(source.get("next_offer_day", BLACK_STAIR_RIVALRY_FIRST_DAY))
	if stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT:
		state["next_offer_day"] = 0
	elif stage == 6 and stored_next_offer_day <= 0:
		# Existing v6 saves that completed the original six stages begin the additive follow-through seven days later.
		state["next_offer_day"] = maxi(BLACK_STAIR_RIVALRY_FIRST_DAY, int(state["last_resolved_day"]) + BLACK_STAIR_RIVALRY_FOLLOWUP_INTERVAL_DAYS)
	else:
		state["next_offer_day"] = maxi(BLACK_STAIR_RIVALRY_FIRST_DAY, stored_next_offer_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < BLACK_STAIR_RIVALRY_STAGE_COUNT else -1
	var history: Array = []
	var seen_stages: Dictionary = {}
	var mentor_disclosed: bool = false
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > campaign_day:
				continue
			if seen_stages.has(event_stage):
				continue
			var stage_choices: Array = BLACK_STAIR_RIVALRY_STAGE_CHOICE_IDS[event_stage] as Array
			if not stage_choices.has(choice_id):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
			if event_stage == 3 and choice_id == "mentor_private_question":
				mentor_disclosed = true
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), history.size())
	var debt_ledger: Array = []
	var raw_ledger: Variant = source.get("debt_ledger", [])
	if typeof(raw_ledger) == TYPE_ARRAY:
		for entry_v: Variant in raw_ledger:
			if typeof(entry_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = entry_v as Dictionary
			var owner: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if owner.is_empty() or obligation.is_empty() or day < 1 or day > campaign_day:
				continue
			debt_ledger.append({
				"day": day,
				"counterparty": owner.substr(0, 72),
				"obligation": obligation.substr(0, 240)
			})
	state["debt_ledger"] = debt_ledger.slice(maxi(0, debt_ledger.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), debt_ledger.size())
	state["mentor_disclosed"] = mentor_disclosed
	state["status"] = "decision_recorded" if stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT else ("operational_follow_through" if stage >= 6 else ("active" if stage > 0 or int(state["last_offer_day"]) > 0 else "not_started"))
	return state

func _black_stair_rivalry_choice_at(stage: int) -> String:
	for record_v: Variant in black_stair_rivalry.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

func offer_black_stair_rivalry_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(black_stair_rivalry.get("stage", 0))
	if int(eighth_measure.get("stage", 0)) < EIGHTH_MEASURE_STAGE_COUNT or int(eighth_measure.get("pending_stage", -1)) >= 0:
		return
	if campaign_day < BLACK_STAIR_RIVALRY_FIRST_DAY or campaign_day < int(black_stair_rivalry.get("next_offer_day", BLACK_STAIR_RIVALRY_FIRST_DAY)):
		return
	if stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT:
		return
	if int(halvar_reckoning.get("stage", 0)) < HALVAR_RECKONING_STAGE_COUNT or int(halvar_reckoning.get("pending_stage", -1)) >= 0:
		return
	if int(valedorn_rivalry.get("pending_stage", -1)) >= 0 or int(four_ledgers_state.get("pending_stage", -1)) >= 0:
		return
	if stage >= 6:
		var followup_index: int = stage - 6
		if followup_index < 0 or followup_index >= BLACK_STAIR_RIVALRY_FOLLOWUP_LOCATIONS.size():
			return
		if player_location_id != BLACK_STAIR_RIVALRY_FOLLOWUP_LOCATIONS[followup_index]:
			return
	var pending: int = int(black_stair_rivalry.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(black_stair_rivalry.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_black_stair_rivalry_dispatch(stage)
	if dispatch.is_empty():
		return
	black_stair_rivalry["pending_stage"] = stage
	black_stair_rivalry["last_offer_day"] = campaign_day
	black_stair_rivalry["status"] = "active" if stage < 6 else "operational_follow_through"
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_black_stair_rivalry_dispatch(stage: int) -> Dictionary:
	var bridge_choice: String = _black_stair_rivalry_choice_at(0)
	var access_choice: String = _black_stair_rivalry_choice_at(1)
	var grain_choice: String = _black_stair_rivalry_choice_at(2)
	var mentor_choice: String = _black_stair_rivalry_choice_at(3)
	var human_cost_choice: String = _black_stair_rivalry_choice_at(4)
	var title: String = ""
	var subtitle: String = "Campaign Day %d · War of the Black Stair" % campaign_day
	var body: String = ""
	var choices: Array = []
	match stage:
		0:
			title = "THE WAR OF THE BLACK STAIR · THE BRIDGE THAT REFUSED THE NUMBERS"
			subtitle = "Campaign Day %d · Greybridge Bastion · Structural capacity and authority" % campaign_day
			body = "Mahir Qadren's first siege approach is built around Greybridge's engineering record. A recent axle failure has halted a civilian convoy on the near bank; no cargo loss or breach is confirmed. The bridge report describes its condition, but it does not establish a safe sustained load, a lawful military crossing or the availability of repair crews. Lucien Veyne separates three questions: what the bridge can bear, what the crossing permits and who has authority to approve movement. A structural estimate cannot issue a writ; a writ cannot repair stone. Choose whether to fund an independent audit, support a bounded low-load test under Domain authority or keep the existing restriction."
			choices = [
				{"label": "Fund an Independent Structural-and-Traffic Audit (−45 SM)", "sm": -45, "required_sm": 45, "black_stair_rivalry_stage": 0, "black_stair_rivalry_choice": "bridge_independent_audit", "black_stair_rivalry_counterparty": "Greybridge keepers and road engineers", "black_stair_rivalry_ledger": "Return a measured structural and traffic assessment to the Domain; the audit grants no passage, military access or standing load guarantee.", "note": "The Bridge That Refused the Numbers: Blackthorne funded an independent Greybridge structural-and-traffic audit (−45 SM). Engineering findings do not grant a right of passage or settle the military question."},
				{"label": "Authorize a Bounded Low-Load Test (−20 SM)", "sm": -20, "required_sm": 20, "black_stair_rivalry_stage": 0, "black_stair_rivalry_choice": "bridge_low_load_trial", "black_stair_rivalry_counterparty": "Greybridge bridge crew", "black_stair_rivalry_ledger": "Any test remains under Domain control, within the inspected load and weather conditions, and creates no general or imperial crossing right.", "note": "The Bridge That Refused the Numbers: Eldar authorized only a bounded low-load Greybridge test (−20 SM). The result applies to the tested condition, not every convoy or season."},
				{"label": "Keep the Crossing Restricted; Make No New Commitment", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 0, "black_stair_rivalry_choice": "bridge_hold", "black_stair_rivalry_counterparty": "Greybridge civilian carriers", "black_stair_rivalry_ledger": "The existing crossing restriction remains; no repair, audit, military access or new permission is promised.", "note": "The Bridge That Refused the Numbers: the existing Greybridge restriction remained in force. No new access, repair or engineering promise was made."}
			]
		1:
			title = "THE WAR OF THE BLACK STAIR · THE CHARTER THAT COULD NOT FEED ANYONE"
			subtitle = "Campaign Day %d · External exchange ground · Civil and military manifests" % campaign_day
			var bridge_line: String = "No new bridge assessment was commissioned; Greybridge's sustained capacity remains unverified."
			if bridge_choice == "bridge_independent_audit":
				bridge_line = "The independent Greybridge audit was funded; its findings apply only to the measured structure and conditions."
			elif bridge_choice == "bridge_low_load_trial":
				bridge_line = "A bounded low-load test was authorized; it does not certify a full convoy or a military column."
			elif bridge_choice == "bridge_hold":
				bridge_line = "The existing Greybridge restriction remains; no new capacity or repair promise is recorded."
			body = "%s An imperial charter can authorize a merchant's work, but it cannot supply grain that has not been harvested, animals that have not been fed or carts that cannot pass a road. Mahir has identified civilian carriers whose route might support a limited exchange; Lucien insists that civilian passage, cargo receipt and military movement remain separate categories. A permitted route is not proof of available freight, and a merchant's offer is not delivered stock. Select a bounded manifest inspection, one-time civilian relief at the external yard or no change to the present restriction. None of these choices invites armed units into the Domain." % bridge_line
			choices = [
				{"label": "Fund Separate Civilian and Military Manifests (−30 SM)", "sm": -30, "required_sm": 30, "black_stair_rivalry_stage": 1, "black_stair_rivalry_choice": "access_separate_manifests", "black_stair_rivalry_counterparty": "external carriers and Domain gate clerks", "black_stair_rivalry_ledger": "Passenger, cargo and military categories must remain separate; inspection identifies what is presented but does not promise delivery or entry.", "note": "The Charter That Could Not Feed Anyone: Blackthorne funded separate civilian and military manifests (−30 SM). The inspection did not create a passage right or prove that contracted goods arrived."},
				{"label": "Provide One-Time Civilian Yard Relief (−20 SM)", "sm": -20, "required_sm": 20, "black_stair_rivalry_stage": 1, "black_stair_rivalry_choice": "access_civilian_relief", "black_stair_rivalry_counterparty": "verified civilian carriers at the external yard", "black_stair_rivalry_ledger": "The relief is one-time and limited to verified civilian carriers; it is not an imperial supply contract, military subsidy or future budget commitment.", "note": "The Charter That Could Not Feed Anyone: one-time relief reached verified civilian carriers at the external yard (−20 SM). It did not authorize entry or establish a recurring supply route."},
				{"label": "Leave the Existing Access Terms Unchanged", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 1, "black_stair_rivalry_choice": "access_no_change", "black_stair_rivalry_counterparty": "civilian carriers awaiting the existing terms", "black_stair_rivalry_ledger": "No new inspection, relief, passage or supply promise is made; existing lawful restrictions remain.", "note": "The Charter That Could Not Feed Anyone: Eldar made no new civilian access or relief commitment. Existing terms and their practical limits remain."}
			]
		2:
			title = "THE WAR OF THE BLACK STAIR · THE SIXTEEN-WEEK CALCULATION"
			subtitle = "Campaign Day %d · Blackthorne stores · Physical stock and forecast" % campaign_day
			var access_line: String = "No new carrier manifest or civilian relief was funded; promised cargo remains distinct from received goods."
			if access_choice == "access_separate_manifests":
				access_line = "Separate manifests were funded; the paperwork identifies categories but does not prove that cargo was delivered."
			elif access_choice == "access_civilian_relief":
				access_line = "One-time civilian yard relief was paid; it is not a recurring supply agreement or a military movement."
			elif access_choice == "access_no_change":
				access_line = "Existing access terms were left unchanged; no new supply or passage promise exists."
			body = "%s The campaign's opening planning sheet listed 1,900 tonnes and a sixteen-week estimate at its stated issue rate. That is not the present store. Blackthorne's live recorded balance is %d tonnes; daily consumption, reserved obligations, quality, transport capacity and unreceived orders remain separate facts. Mahir's model treats the reserve as a finite operational variable. Lucien asks which households and public works have already been promised a share. Choose an independent physical-stock and issue audit, a measured eight-tonne civilian relief allocation if stock permits, or preservation of existing allocations." % [access_line, winter_grain_t]
			choices = [
				{"label": "Fund a Physical Stock, Issue and Reserve Audit (−45 SM)", "sm": -45, "required_sm": 45, "black_stair_rivalry_stage": 2, "black_stair_rivalry_choice": "grain_issue_audit", "black_stair_rivalry_counterparty": "Blackthorne granary keepers and household stewards", "black_stair_rivalry_ledger": "Compare physical stock, quality, recorded issue, earmarked reserves and unreceived orders; a forecast or purchase order is not received grain.", "note": "The Sixteen-Week Calculation: Blackthorne funded an independent stock-and-issue audit (−45 SM). The opening 1,900-tonne forecast remains historical planning context, not a guarantee of current supply."},
				{"label": "Issue Eight Tonnes for Verified Civilian Relief (−18 SM and 8 t)", "sm": -18, "grain": -8, "required_sm": 18, "required_grain": 8, "black_stair_rivalry_stage": 2, "black_stair_rivalry_choice": "grain_relief", "black_stair_rivalry_counterparty": "verified civilian households on the affected approach", "black_stair_rivalry_ledger": "Eight tonnes are issued from the currently recorded physical store to verified civilian households; no replacement cargo is assumed or added.", "note": "The Sixteen-Week Calculation: eight tonnes were issued from existing physical stores for verified civilian relief (−18 SM; −8 t). The allocation reduced the reserve and created no replacement stock."},
				{"label": "Preserve Existing Allocations; Make No New Issue", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 2, "black_stair_rivalry_choice": "grain_preserve", "black_stair_rivalry_counterparty": "existing grain and household obligations", "black_stair_rivalry_ledger": "Existing allocations remain unchanged; no new relief, purchase, delivery or stock claim is entered.", "note": "The Sixteen-Week Calculation: existing grain allocations were preserved. No unreceived cargo was counted and no new civilian issue was made."}
			]
		3:
			title = "THE WAR OF THE BLACK STAIR · THE STUDENT'S UNWRITTEN LESSON"
			subtitle = "Campaign Day %d · Blackthorne Map-Vault · Private counsel" % campaign_day
			var grain_line: String = "No independent store audit or new civilian issue is recorded."
			if grain_choice == "grain_issue_audit":
				grain_line = "The independent stock-and-issue audit was commissioned; its result remains an obligation until returned."
			elif grain_choice == "grain_relief":
				grain_line = "Eight tonnes were issued from recorded stock; no replenishment or replacement delivery is implied."
			elif grain_choice == "grain_preserve":
				grain_line = "Existing grain allocations were preserved without a new issue."
			body = "%s Mahir notices that Lucien has corrected an old legal note by separating the authority named in its heading from the power actually granted in its clauses. The correction is precise, but its author and private history are not part of the public dispatch. Lucien does not volunteer them. Eldar may ask privately, respect the boundary or commission a narrow custody-and-date review. The question is not whether the argument is sound; it is whether a private lesson should become public leverage." % grain_line
			choices = [
				{"label": "Ask Lucien Privately About the Lesson's Source", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 3, "black_stair_rivalry_choice": "mentor_private_question", "black_stair_rivalry_counterparty": "Lord Lucien Veyne", "black_stair_rivalry_ledger": "Lucien may disclose his private education to Eldar; the information remains confidential and is not a public credential or command authority.", "note": "The Student's Unwritten Lesson: Lucien privately confirmed that Vane Garamov taught him Compact jurisprudence, evidence standards and High Court procedure during the restoration. The disclosure remains private; Vane gains no office or authority."},
				{"label": "Respect Lucien's Privacy; Do Not Ask", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 3, "black_stair_rivalry_choice": "mentor_respect_privacy", "black_stair_rivalry_counterparty": "Lord Lucien Veyne", "black_stair_rivalry_ledger": "No private history is requested, disclosed or used as public leverage; Lucien's counsel remains accountable on its merits.", "note": "The Student's Unwritten Lesson: Eldar did not ask for Lucien's private history. The quality of his counsel remains judged by its reasoning, not a mentor's name."},
				{"label": "Fund a Narrow Date-and-Custody Review (−12 SM)", "sm": -12, "required_sm": 12, "black_stair_rivalry_stage": 3, "black_stair_rivalry_choice": "mentor_provenance_review", "black_stair_rivalry_counterparty": "Map-Vault record custodian", "black_stair_rivalry_ledger": "The review is limited to the record's date and custody; it cannot establish authorship, expose a private conversation or convert a lesson into legal authority.", "note": "The Student's Unwritten Lesson: Blackthorne funded a narrow date-and-custody review (−12 SM). It did not establish authorship or disclose private instruction."}
			]
		4:
			title = "THE WAR OF THE BLACK STAIR · THE CALCULATION THAT SAVES AN ARMY"
			subtitle = "Campaign Day %d · Civilian district · Distribution of costs" % campaign_day
			var mentor_line: String = "Lucien's private history remains undisclosed; his advice must be assessed on its evidence."
			if mentor_choice == "mentor_private_question":
				mentor_line = "Lucien privately disclosed Vane Garamov's limited teaching in Compact law, evidence and procedure; the disclosure remains confidential."
			elif mentor_choice == "mentor_respect_privacy":
				mentor_line = "Eldar respected Lucien's privacy; no personal history is added to the public case."
			elif mentor_choice == "mentor_provenance_review":
				mentor_line = "The narrow record review established no authorship or private conversation."
			body = "%s Mahir presents an operational plan whose model preserves the main imperial force by shifting severe pressure onto a civilian district. It is a forecast, not an executed result: the district's food, mill access, animal fodder and winter work would bear the cost while the army gains time. Lucien does not claim the arithmetic is false. He asks Mahir to name who pays, what can be mitigated and what military risk follows from redesign. Rejecting the plan also has a price; no casualty count or outcome is predetermined. Choose a redesign, a bounded five-tonne relief issue if stock permits or a formal cost account before any sovereign approval." % mentor_line
			choices = [
				{"label": "Fund a Redesign That Reduces Civilian Disruption (−30 SM)", "sm": -30, "required_sm": 30, "black_stair_rivalry_stage": 4, "black_stair_rivalry_choice": "human_plan_redesign", "black_stair_rivalry_counterparty": "district road crews and affected households", "black_stair_rivalry_ledger": "Pay for a revised sequence and engineering review; delay and operational uncertainty remain, and no safe result is guaranteed.", "note": "The Calculation That Saves an Army: Blackthorne funded a revised approach intended to reduce civilian disruption (−30 SM). It costs time and engineering work; it does not guarantee military success or erase the risk."},
				{"label": "Issue Five Tonnes for Verified District Relief (−20 SM and 5 t)", "sm": -20, "grain": -5, "required_sm": 20, "required_grain": 5, "black_stair_rivalry_stage": 4, "black_stair_rivalry_choice": "human_relief", "black_stair_rivalry_counterparty": "verified households in the affected civilian district", "black_stair_rivalry_ledger": "Five tonnes are issued from the current physical store to verified households; the issue reduces stock and is not replenished by an order.", "note": "The Calculation That Saves an Army: five tonnes were issued from existing stores for verified district relief (−20 SM; −5 t). The allocation reduces the reserve and does not decide the military operation."},
				{"label": "Require a Named Cost Account Before Sovereign Approval", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 4, "black_stair_rivalry_choice": "human_cost_record", "black_stair_rivalry_counterparty": "Mahir Qadren and the affected district's competent stewards", "black_stair_rivalry_ledger": "A cost account must identify affected households, services, mitigation and military alternatives before the sovereign decides; recording is not compensation or approval.", "note": "The Calculation That Saves an Army: Eldar required a named civilian-cost account before any sovereign approval. No military movement, compensation or outcome was authorized by the record alone."}
			]
		5:
			title = "THE WAR OF THE BLACK STAIR · THE UNOPENED GATE"
			subtitle = "Campaign Day %d · Frostgate and Greybridge · Sovereign decision" % campaign_day
			var human_cost_line: String = "No redesign, relief allocation or named civilian-cost account is recorded."
			if human_cost_choice == "human_plan_redesign":
				human_cost_line = "A redesigned approach was funded; delay and uncertainty remain, and success is not guaranteed."
			elif human_cost_choice == "human_relief":
				human_cost_line = "Five tonnes were issued for verified district relief; that issue reduced the physical reserve."
			elif human_cost_choice == "human_cost_record":
				human_cost_line = "A named civilian-cost account was required before sovereign approval; the record itself is not compensation."
			body = "%s Mahir's calculations and Lucien's constitutional review now meet at the gate. Greybridge's measured condition, Frostgate's lawful entry status, the current store balance and the district's costs remain separate questions. Darius may seek an imperial advantage; Eldar retains the decision over Domain entry. A narrow civilian writ can identify named carriers, cargo, crossing and expiry, but cannot admit armed units, override unsafe weather or create a general right of passage. Further review or continued closure are also defensible. No option declares peace, wins the war or transfers command." % human_cost_line
			choices = [
				{"label": "Issue a Three-Day Writ for Named Civilian Carriers (−35 SM)", "sm": -35, "required_sm": 35, "black_stair_rivalry_stage": 5, "black_stair_rivalry_choice": "gate_civilian_writ", "black_stair_rivalry_counterparty": "named civilian carriers and the Domain gate office", "black_stair_rivalry_ledger": "Permission is limited to named civilian carriers, inspected cargo, one authorised crossing and a three-day expiry; it excludes armed personnel and does not override physical closure.", "note": "The Unopened Gate: Eldar issued a three-day, named-carrier civilian writ under the Domain's existing authority (−35 SM). It grants no armed passage, permanent access, treaty or general imperial right."},
				{"label": "Fund a Final Independent Route-and-Law Review (−25 SM)", "sm": -25, "required_sm": 25, "black_stair_rivalry_stage": 5, "black_stair_rivalry_choice": "gate_independent_review", "black_stair_rivalry_counterparty": "independent route engineers and Domain legal clerks", "black_stair_rivalry_ledger": "Return separate findings on physical capacity and legal authority; the review grants no passage and cannot decide the sovereign's final policy.", "note": "The Unopened Gate: Blackthorne funded a final independent route-and-law review (−25 SM). No passage, treaty or military outcome was authorized."},
				{"label": "Maintain the Existing Closure; Accept Its Cost", "sm": 0, "required_sm": 0, "black_stair_rivalry_stage": 5, "black_stair_rivalry_choice": "gate_remain_closed", "black_stair_rivalry_counterparty": "Domain residents and civilian carriers awaiting access", "black_stair_rivalry_ledger": "The existing closure remains under Domain authority; no new passage, relief or review is promised, and its costs remain visible in the Chronicle.", "note": "The Unopened Gate: Eldar maintained the existing sovereign closure. The campaign has no automatic victory, peace settlement or military transfer."}
			]
		6:
			var gate_line: String = "The sovereign gate decision remains the controlling record; no later note can enlarge it."
			match _black_stair_rivalry_choice_at(5):
				"gate_civilian_writ":
					gate_line = "The three-day named-carrier writ has expired by its own term. No renewal or further crossing permission is inferred."
				"gate_independent_review":
					gate_line = "The independent route-and-law review was requested; until returned, no passage or military access is established."
				"gate_remain_closed":
					gate_line = "The existing closure was maintained by sovereign choice; the costs of delay remain real."
			title = "THE WAR OF THE BLACK STAIR · THE HORSE THAT WOULD NOT GO"
			subtitle = "Campaign Day %d · Blackthorne Keep · Household readiness and separate offices" % campaign_day
			body = "%s The dispatch table carries four objects: a worn horseshoe Tristan has declined to certify, a household service roll Mathias has marked for reconciliation, two small-credit notices Corvin insists remain separate, and Isolde's referral note. Tristan's register concerns House Garamov's private riding mounts; the horsemanship and weapon-discipline lessons he gave young Eldar do not make those mounts Banner property, and Harlan Wycliffe retains campaign transport and remounts. Isolde's successful treatment during the Red Thaw camp fever is established history, not proof that every later fever has the same cause; she remains the household physician, while complex Banner and battlefield cases remain with Mistress Elowen's established infirmary. Mathias preserved honest service rolls when Arveth II's governor fled; he now records overlaps and prepares rota options, while Garran Holt approves assignments and Ysabet Marlowe controls expenditure. Beatrice can identify work that would otherwise become an unpriced overnight expectation but cannot authorize wages. Ysoria notices a phrase changed between copies; she is not the chancery. Nella notices a split glove seam while attending a servant; she is not appointed keeper of linen. Corvin's Nhal and Pell papers remain separate and authenticate only their own terms; his age-twenty-two family crisis is neither stated nor added to this public record. Choose which existing household boundary the Keep must put into a signed return." % gate_line
			choices = [
				{"label": "Keep Private Mounts Off the Banner Transport Return", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "stable_private_roster", "black_stair_rivalry_counterparty": "Tristan Valehart and Harlan Wycliffe", "black_stair_rivalry_ledger": "Tristan's private household mount record remains separate from Harlan's Banner transport and field-remount records; no horse is transferred or certified by this entry.", "note": "The Horse That Would Not Go: House Garamov's private mount register remained separate from Harlan Wycliffe's Banner transport return. No horse was transferred, declared fit or added to the campaign pool."},
				{"label": "Request a Verified Household Service Return", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "household_service_return", "black_stair_rivalry_counterparty": "Mathias Wrenford, Garran Holt and Ysabet Marlowe", "black_stair_rivalry_ledger": "Mathias may compare hours, overlapping duties and unresolved entries; Garran retains staffing authority and Ysabet retains financial approval. Beatrice's concern is referred rather than converted into unpaid work.", "note": "The Horse That Would Not Go: a household service return was requested from Mathias for Garran's review and Ysabet's financial decision. No rota, payment or staffing order was approved by the clerk."},
				{"label": "Keep Isolde's Household Cases Distinct and Refer Complex Cases", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "clinical_referral", "black_stair_rivalry_counterparty": "Mistress Isolde Fenwick and Mistress Elowen", "black_stair_rivalry_ledger": "Isolde maintains household care and refers cases needing the Banner's established infirmary capacity to Elowen; no extra medical billet, supply stock or patient outcome is created.", "note": "The Horse That Would Not Go: Isolde's household medical remit remained distinct, with complex Banner cases referred to Elowen. No treatment result or additional medical capacity is presumed."},
				{"label": "Keep Corvin's Two Credit Files Outside the Campaign Account", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "corvin_account_separate", "black_stair_rivalry_counterparty": "Lord Corvin Garamov; Factor Osvan Pell and Master Severic Nhal", "black_stair_rivalry_ledger": "Pell's and Nhal's claims remain separate, subject to independent authentication of principal, maturity, collateral and assignment; no age-twenty-two family history or private crisis is disclosed.", "note": "The Horse That Would Not Go: Corvin's two small-credit files remained outside the Black Stair campaign account. Their terms require separate authentication; no private family crisis was made public."},
				{"label": "Ask Beatrice to Record Emergency Hours for the Proper Officers", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "beatrice_recorded_hours", "black_stair_rivalry_counterparty": "Beatrice Fenwick, Garran Holt and Ysabet Marlowe", "black_stair_rivalry_ledger": "Beatrice may record the hours a request would consume and refer assignment to Garran and expenditure to Ysabet; no wage, rota or staffing order is approved by this record.", "note": "The Horse That Would Not Go: Beatrice's emergency-hours concern was recorded for Garran's staffing decision and Ysabet's financial review. Her household-precedence office was not expanded into wage authority."},
				{"label": "Ask Ysoria to Compare the Two Visitor-Letter Copies", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "ysoria_compare_copies", "black_stair_rivalry_counterparty": "Ysoria Vale and the household letter's issuing office", "black_stair_rivalry_ledger": "Ysoria may identify the exact wording difference between copies; the comparison does not authenticate the issuer, create a visitor writ or make her a chancery officer.", "note": "The Horse That Would Not Go: Ysoria was asked to compare the two visitor-letter copies and mark the wording difference. Her reading did not issue or authenticate a writ."},
				{"label": "Refer Nella's Specific Glove Repair Through Existing Household Care", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 6, "black_stair_rivalry_choice": "nella_personal_care_note", "black_stair_rivalry_counterparty": "Nella Reed and the existing household attendant rota", "black_stair_rivalry_ledger": "Record the observed split seam and route the glove through existing personal-care arrangements; no new linen office, store total or medical inference is created.", "note": "The Horse That Would Not Go: Nella's observed glove seam was referred through ordinary household care. No new linen office, stock total or medical role was created."}
			]
		7:
			title = "THE WAR OF THE BLACK STAIR · THE BOUNDARY UNDER SNOW"
			subtitle = "Campaign Day %d · Troutmarket · Customary use and the right to appeal" % campaign_day
			body = "Rhela Taryn's current petition concerns Troutmarket's river landing, not Avarran land and not the Black Stair road. Two households describe the same narrow landing in different terms: one relies on a remembered seasonal access custom; another holds a household instrument whose new schedule clause may narrow that access. The old record says Edran Sarven once promised that the people who fostered him would not be displaced by a distant seal. That memory is real, but it is not a legal instrument and does not prove his present intent. Rhela refuses to turn their former bond into evidence for either side. The draft protects existing use in one clause and gives an unnamed authority power to alter the schedule in another; the appeal clause names neither the hearing office nor whether access remains open while review is pending. No single petitioner speaks for all Troutmarket. Choose whether to request Rhela's attributed account, refer the narrow clause for a local hearing under existing Ordel authority or preserve the present uncertainty without claiming a verdict."
			choices = [
				{"label": "Request Rhela's Attributed Rights-and-Use Record", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 7, "black_stair_rivalry_choice": "rhela_attributed_record", "black_stair_rivalry_counterparty": "Rhela Taryn and the Troutmarket petitioners", "black_stair_rivalry_ledger": "Record only the households Rhela has permission to represent, the custom each witness personally observed and the limits of her mandate; no Avarran or Domain jurisdiction is implied.", "note": "The Boundary Under Snow: an attributed Troutmarket rights-and-use record was requested. Rhela's Ordel mandate was not extended to Avarra or the Garamov Domain."},
				{"label": "Refer the Unnamed Schedule Clause to the Existing Local Hearing", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 7, "black_stair_rivalry_choice": "rhela_local_hearing", "black_stair_rivalry_counterparty": "Troutmarket's competent local hearing authority", "black_stair_rivalry_ledger": "Ask the existing Ordel hearing authority to identify who may alter the landing schedule and who hears an appeal; no ruling, closure or household victory is prewritten.", "note": "The Boundary Under Snow: the disputed schedule clause was referred to the existing local hearing authority. No decision or enforcement result is assumed."},
				{"label": "Preserve the Present Record; Claim No Result", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 7, "black_stair_rivalry_choice": "rhela_preserve_unresolved", "black_stair_rivalry_counterparty": "the two Troutmarket households and absent users", "black_stair_rivalry_ledger": "Keep each party's version separately attributed; do not convert silence, old affection or an incomplete schedule into consent or refusal.", "note": "The Boundary Under Snow: both accounts remained separately attributed. No appeal, settlement, rejection or public judgment was fabricated."}
			]
		8:
			var rhela_line: String = "No Troutmarket attribution or local hearing is yet recorded; its local rights remain separate from Avarran jurisdiction."
			if _black_stair_rivalry_choice_at(7) == "rhela_attributed_record":
				rhela_line = "Rhela's attributed Troutmarket record was requested, with each witness and the limits of her mandate kept visible."
			elif _black_stair_rivalry_choice_at(7) == "rhela_local_hearing":
				rhela_line = "The Troutmarket schedule clause was referred to its existing local hearing authority; no outcome is assumed."
			title = "THE WAR OF THE BLACK STAIR · THE ROAD THAT CHANGES WHO OWNS THE MOUNTAIN"
			subtitle = "Campaign Day %d · Falcrest · Drainage, retaining work and maintenance" % campaign_day
			body = "%s Corin Avarenne's earlier engineering proposal to Empress Yseld now meets the practical questions of the Avarran pass-lords. The work remains deliberately modest: clear and protect drainage, inspect one retaining section, reinforce only the measured weak point and test whether a single turning area can be widened without taking unconsented land. The pass-lords ask who maintains the work after the first winter and whose access is changed by the repair. Corin has no authority to compel a pass-lord or declare a new road. A road survey describes a physical line; it does not create a right of way, timber entitlement or military capacity. No tunnel, new corridor, land transfer or engineering completion is presumed. The Troutmarket record is comparative evidence about how customary use should be attributed, not a rule binding Avarra. Choose a staged maintenance statement, a bounded load-and-drainage comparison or the existing profile without a new construction promise." % rhela_line
			choices = [
				{"label": "Require a Staged Drainage and Retaining-Maintenance Statement", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 8, "black_stair_rivalry_choice": "corin_draining_plan", "black_stair_rivalry_counterparty": "Corin Avarenne and the Avarran pass-lords", "black_stair_rivalry_ledger": "Corin must separate immediate inspection, drainage, retaining repair, land access and future maintenance; the statement is not construction or an appropriation.", "note": "The Road That Changes Who Owns the Mountain: Corin was asked for a staged maintenance statement. No land, corridor, tunnel, treasury appropriation or military right was created."},
				{"label": "Request an Independent Load-and-Drainage Comparison", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 8, "black_stair_rivalry_choice": "corin_maintenance_terms", "black_stair_rivalry_counterparty": "independent Avarran road engineers and maintenance stewards", "black_stair_rivalry_ledger": "Compare only measured sections, stated weather and identified loads; a single inspection cannot certify every season, cart or military column.", "note": "The Road That Changes Who Owns the Mountain: a bounded load-and-drainage comparison was requested. It grants no general pass rating or construction authority."},
				{"label": "Keep the Existing Pass Profile; Make No New Construction Promise", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 8, "black_stair_rivalry_choice": "corin_hold_profile", "black_stair_rivalry_counterparty": "Avarran pass-lords and existing road users", "black_stair_rivalry_ledger": "The current pass profile remains the reference; no widening, timber use, land taking, maintenance obligation or new military capacity is promised.", "note": "The Road That Changes Who Owns the Mountain: the existing pass profile was retained. No land right or engineering result was assumed."}
			]
		9:
			var corin_line: String = "Corin's plan remains an uncosted proposal; no construction or capacity is credited."
			if _black_stair_rivalry_choice_at(8) == "corin_draining_plan":
				corin_line = "Corin owes a staged maintenance statement; inspection and later upkeep remain distinct."
			elif _black_stair_rivalry_choice_at(8) == "corin_maintenance_terms":
				corin_line = "A bounded load-and-drainage comparison was requested; its conditions will not certify every season."
			title = "THE WAR OF THE BLACK STAIR · THE MUSTER THAT DID NOT EXIST"
			subtitle = "Campaign Day %d · Thornhall · Household obligations and military availability" % campaign_day
			body = "%s Orren Thornhart, whose earlier Guest Right encounter with Maelin Thornhart did not confer command over every house, receives three noble returns that appear to describe separate contributions. One counts the same men as a muster, cart crews and bridge wardens. Another lists carts but omits drivers and animals. A third counts households as available before their seasonal work has ended. None of the figures is necessarily fraudulent; they refer to different obligations. Orren can request a cross-household audit, separate the carts and labour from combat availability, or preserve the old return and accept its uncertainty. He cannot command every Thornwald levy by virtue of being heir, and this review does not create troops, requisition transport or move the Black Banner. The road plan from Falcrest remains subject to measurement and future maintenance."
			choices = [
				{"label": "Ask the Houses to Audit One Another's Actual Muster", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 9, "black_stair_rivalry_choice": "orren_cross_household_audit", "black_stair_rivalry_counterparty": "the participating Thornwald houses", "black_stair_rivalry_ledger": "Each house checks the others' dated people-and-duty returns; disagreements remain attributed, and the review creates no common command or additional levy.", "note": "The Muster That Did Not Exist: Thornwald houses were asked to cross-audit their own returns. No troops or joint command were created."},
				{"label": "Separate Cart Crews, Animals and Work Duties from Combat Names", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 9, "black_stair_rivalry_choice": "orren_separate_carts", "black_stair_rivalry_counterparty": "Thornwald household muster clerks and transport stewards", "black_stair_rivalry_ledger": "A person, cart, draught animal and duty are recorded separately; no one is counted as simultaneously present in incompatible roles.", "note": "The Muster That Did Not Exist: Thornwald's people, carts, animals and duties were separated in the return. Availability remains a dated fact, not an army."},
				{"label": "Preserve the Existing Muster; Mark Its Uncertainty", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 9, "black_stair_rivalry_choice": "orren_preserve_muster", "black_stair_rivalry_counterparty": "the Thornwald muster office", "black_stair_rivalry_ledger": "Preserve the existing returns with an uncertainty note; do not silently convert the declared total into a deployable force.", "note": "The Muster That Did Not Exist: the old Thornwald returns were preserved with their limits visible. No number was treated as a deployment order."}
			]
		10:
			var orren_line: String = "No cross-household audit or separation of carts and duties is recorded; the Thornwald total remains provisional."
			if _black_stair_rivalry_choice_at(9) == "orren_cross_household_audit":
				orren_line = "A cross-household audit was requested; it does not create a shared command or a larger force."
			elif _black_stair_rivalry_choice_at(9) == "orren_separate_carts":
				orren_line = "The muster now distinguishes people, carts, animals and duties; availability still depends on date and place."
			title = "THE WAR OF THE BLACK STAIR · THE COST OF A CROWN"
			subtitle = "Campaign Day %d · Aurevannis · Ashen imperial court" % campaign_day
			body = "%s Seraphine Varkhan turns the northern map face down and places the garrison obligations beside it. The map can show the reach of an army; it cannot show whether the garrisons already promised provisions, whether the treasury can pay another season, or which households have been assigned transport. Nadir carries the Day 35 Black Stair ultimatum, but its wording never defined what load or force the word OPEN described. Seraphine does not deny Darius's strategic argument; she asks that the court name which existing obligation will be delayed and who signs for it. Nadir must decide whether to attach engineering and muster qualifications to the imperial record, request a revised mandate, or preserve the original wording and its unresolved assumptions. A qualification is not a rebellion; a seal is not a supply train."
			choices = [
				{"label": "Attach the Cost and Capacity Appendix to the Imperial Mandate", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 10, "black_stair_rivalry_choice": "ashen_cost_appendix", "black_stair_rivalry_counterparty": "Empress Seraphine Varkhan and Prince Nadir Varkhan", "black_stair_rivalry_ledger": "The court records current obligations and uncertainty in road, load, transport and muster reports; the appendix creates no appropriation or military order.", "note": "The Cost of a Crown: the Ashen court attached a cost-and-capacity appendix. No new levy, appropriation, command or war outcome was authorized."},
				{"label": "Request a Revised Mandate with a Defined Operational Meaning", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 10, "black_stair_rivalry_choice": "ashen_revise_mandate", "black_stair_rivalry_counterparty": "Prince Nadir Varkhan and the Ashen chancery", "black_stair_rivalry_ledger": "Ask the chancery to distinguish messenger, civilian carrier, pack train, infantry, wagons and siege transport; no revised order is presumed before issuance.", "note": "The Cost of a Crown: a defined operational mandate was requested from the Ashen chancery. The request itself does not amend the ultimatum."},
				{"label": "Retain the Original Wording; Record the Unresolved Assumptions", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 10, "black_stair_rivalry_choice": "ashen_retain_wording", "black_stair_rivalry_counterparty": "the Ashen imperial chancery", "black_stair_rivalry_ledger": "Retain the original mandate while recording that its load, transport and supply assumptions remain undefined; no deployment is inferred.", "note": "The Cost of a Crown: the original Ashen wording was retained with its operational assumptions documented. No order or campaign result is inferred."}
			]
		11:
			var gate_choice: String = _black_stair_rivalry_choice_at(5)
			var ashen_choice: String = _black_stair_rivalry_choice_at(10)
			var ashen_line: String = "The Ashen mandate remains unchanged; its operational meaning has not been clarified."
			if ashen_choice == "ashen_cost_appendix":
				ashen_line = "The Ashen court attached a cost-and-capacity appendix; it is not a new appropriation or deployment order."
			elif ashen_choice == "ashen_revise_mandate":
				ashen_line = "A revised operational mandate was requested, not yet granted; the request itself has no force."
			elif ashen_choice == "ashen_retain_wording":
				ashen_line = "The original wording was retained with its undefined load and supply assumptions recorded."
			var gate_final_line: String = "The sovereign gate decision remains controlling; no later report enlarges its scope."
			if gate_choice == "gate_civilian_writ":
				gate_final_line = "The earlier three-day named-carrier writ has expired; no new permission or extension is inferred."
			elif gate_choice == "gate_independent_review":
				gate_final_line = "The independent route-and-law review was selected; this record does not convert pending findings into passage."
			elif gate_choice == "gate_remain_closed":
				gate_final_line = "The sovereign closure remains the last binding access decision."
			title = "THE WAR OF THE BLACK STAIR · THE WEIGHT OF ONE MORE CART"
			subtitle = "Campaign Day %d · Frostgate Outer Hall · The operational record" % campaign_day
			body = "%s %s At Frostgate, the next cart waits while a clerk compares its declared cargo with what the axle and bridge report actually describe. A load record cannot certify a different road or season. The bridge audit, manifest, grain calculation, district cost, Tristan's mount list, Rhela's Troutmarket testimony, Corin's pass proposal and Orren's muster return are separate evidence, not a universal readiness score. Seraphine's concern remains financial obligation; Nadir's mandate remains a political instrument. The Domain's stage-five gate choice is not reopened by this follow-through. Choose whether to publish a qualified load record, request a separate route-and-law examination or maintain closure. No option moves a unit, extends an expired writ, opens a new route, settles a treaty or declares a battle result." % [ashen_line, gate_final_line]
			choices = [
				{"label": "Publish a Qualified Load Record for Independent Review", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 11, "black_stair_rivalry_choice": "blackstair_qualified_load_record", "black_stair_rivalry_counterparty": "Frostgate gate clerks and independent road inspectors", "black_stair_rivalry_ledger": "Record only inspected cargo, observed axle condition, named route segment, weather and date; this is not permission or military capacity certification.", "note": "The Weight of One More Cart: a qualified load record was published for review. It certifies only recorded cargo, segment, weather and date; no passage or military capacity is granted."},
				{"label": "Request a Separate Route-and-Law Examination", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 11, "black_stair_rivalry_choice": "blackstair_independent_review", "black_stair_rivalry_counterparty": "Frostgate route engineers and Domain legal clerks", "black_stair_rivalry_ledger": "Engineers report physical capacity; competent legal officers report authority. Neither supplies the other's conclusion or guarantees a military result.", "note": "The Weight of One More Cart: a separate route-and-law examination was requested. Physical capacity and legal permission remain distinct findings."},
				{"label": "Maintain the Existing Closure and Record Its Cost", "sm": 0, "required_sm": 0, "grain": 0, "required_grain": 0, "black_stair_rivalry_stage": 11, "black_stair_rivalry_choice": "blackstair_maintain_closure", "black_stair_rivalry_counterparty": "Domain residents, civilian carriers and the sovereign gate office", "black_stair_rivalry_ledger": "Keep the existing closure and record who bears the delay; no new passage, compensation, military movement or future budget is promised.", "note": "The Weight of One More Cart: the existing closure remained. Its costs were recorded without inventing a new passage right or military outcome."}
			]
		_:
			return {}
	return {"id": "black_stair_rivalry_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

func _can_resolve_black_stair_rivalry_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("black_stair_rivalry_stage", -1))
	var choice_id: String = str(choice.get("black_stair_rivalry_choice", ""))
	if stage < 0 or stage >= BLACK_STAIR_RIVALRY_STAGE_COUNT:
		return false
	if stage != int(black_stair_rivalry.get("stage", 0)) or stage != int(black_stair_rivalry.get("pending_stage", -1)):
		return false
	var stage_choices: Array = BLACK_STAIR_RIVALRY_STAGE_CHOICE_IDS[stage] as Array
	if not stage_choices.has(choice_id):
		return false
	var expected_v: Variant = BLACK_STAIR_RIVALRY_CHOICE_COSTS.get(choice_id, {})
	if typeof(expected_v) != TYPE_DICTIONARY:
		return false
	var expected: Dictionary = expected_v as Dictionary
	var sm_cost: int = int(expected.get("sm", 0))
	var grain_cost: int = int(expected.get("grain", 0))
	if int(choice.get("sm", 0)) != sm_cost or int(choice.get("grain", 0)) != grain_cost:
		return false
	if int(choice.get("required_sm", 0)) != maxi(0, -sm_cost) or int(choice.get("required_grain", 0)) != maxi(0, -grain_cost):
		return false
	if treasury_sm < maxi(0, -sm_cost) or winter_grain_t < maxi(0, -grain_cost):
		return false
	# The exact authored payload is authoritative; client-supplied ledger text cannot forge obligations.
	var dispatch: Dictionary = _build_black_stair_rivalry_dispatch(stage)
	for option_v: Variant in dispatch.get("choices", []) as Array:
		if typeof(option_v) != TYPE_DICTIONARY:
			continue
		var authored: Dictionary = option_v as Dictionary
		if authored.size() != choice.size():
			continue
		var exact_match: bool = true
		for key_v: Variant in authored.keys():
			var key: String = str(key_v)
			if not choice.has(key) or choice[key] != authored[key]:
				exact_match = false
				break
		if exact_match:
			return true
	return false

func _resolve_black_stair_rivalry_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("black_stair_rivalry_stage", -1))
	var choice_id: String = str(choice.get("black_stair_rivalry_choice", ""))
	var history: Array = black_stair_rivalry.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	black_stair_rivalry["choice_history"] = history.slice(maxi(0, history.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), history.size())
	var counterparty: String = str(choice.get("black_stair_rivalry_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("black_stair_rivalry_ledger", "")).strip_edges()
	if not counterparty.is_empty() and not obligation.is_empty():
		var ledger: Array = black_stair_rivalry.get("debt_ledger", []) as Array
		ledger.append({"day": campaign_day, "counterparty": counterparty, "obligation": obligation})
		black_stair_rivalry["debt_ledger"] = ledger.slice(maxi(0, ledger.size() - BLACK_STAIR_RIVALRY_STAGE_COUNT), ledger.size())
		add_chronicle("Black Stair obligation ledger · %s: %s" % [counterparty, obligation])
	if choice_id == "mentor_private_question":
		black_stair_rivalry["mentor_disclosed"] = true
	black_stair_rivalry["stage"] = stage + 1
	black_stair_rivalry["pending_stage"] = -1
	black_stair_rivalry["last_resolved_day"] = campaign_day
	if stage < BLACK_STAIR_RIVALRY_STAGE_COUNT - 1:
		var interval_days: int = BLACK_STAIR_RIVALRY_INTERVAL_DAYS if stage < 5 else BLACK_STAIR_RIVALRY_FOLLOWUP_INTERVAL_DAYS
		black_stair_rivalry["next_offer_day"] = campaign_day + interval_days
		black_stair_rivalry["status"] = "active" if stage < 5 else "operational_follow_through"
	else:
		black_stair_rivalry["next_offer_day"] = 0
		black_stair_rivalry["status"] = "decision_recorded"

func _default_halvar_reckoning_state() -> Dictionary:
	return {
		"started": false, "status": "not_started", "stage": 0,
		"next_offer_day": HALVAR_RECKONING_FIRST_DAY, "pending_stage": -1,
		"last_offer_day": 0, "last_resolved_day": 0,
		"trail_quality": 0, "evidence_fragments": 0, "witness_safety": 0,
		"patron_pressure": 0, "source_exposure": 0, "support_level": 0,
		"band_total": HALVAR_UNPARDONED_TOTAL, "band_fit": HALVAR_UNPARDONED_TOTAL,
		"band_wounded": 0, "band_separated": 0, "band_dead": 0,
		"halvar_wounded": false, "harrow_alive": true, "harrow_condition": "uninjured",
		"warden_status": "concealed", "halvar_treatment": "untreated",
		"rovan_tension": 0, "path": "", "resolved_events": []
	}

func _sanitize_halvar_reckoning_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_halvar_reckoning_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	state["started"] = bool(source.get("started", false))
	state["stage"] = clampi(int(source.get("stage", 0)), 0, HALVAR_RECKONING_STAGE_COUNT)
	state["status"] = "route_selected" if int(state["stage"]) >= HALVAR_RECKONING_STAGE_COUNT else ("active" if bool(state["started"]) else "not_started")
	state["next_offer_day"] = maxi(HALVAR_RECKONING_FIRST_DAY, int(source.get("next_offer_day", HALVAR_RECKONING_FIRST_DAY)))
	state["pending_stage"] = clampi(int(source.get("pending_stage", -1)), -1, HALVAR_RECKONING_STAGE_COUNT - 1)
	if int(state["pending_stage"]) != int(state["stage"]):
		state["pending_stage"] = -1
	state["last_offer_day"] = maxi(0, int(source.get("last_offer_day", 0)))
	state["last_resolved_day"] = maxi(0, int(source.get("last_resolved_day", 0)))
	for key: String in ["trail_quality", "evidence_fragments", "witness_safety", "patron_pressure", "source_exposure"]:
		state[key] = clampi(int(source.get(key, 0)), 0, 10)
	state["support_level"] = clampi(int(source.get("support_level", 0)), 0, HALVAR_RECKONING_STAGE_COUNT)
	var wounded: int = clampi(int(source.get("band_wounded", 0)), 0, HALVAR_UNPARDONED_TOTAL)
	var separated: int = clampi(int(source.get("band_separated", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded)
	var dead: int = clampi(int(source.get("band_dead", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded - separated)
	state["band_total"] = HALVAR_UNPARDONED_TOTAL
	state["band_wounded"] = wounded
	state["band_separated"] = separated
	state["band_dead"] = dead
	state["band_fit"] = HALVAR_UNPARDONED_TOTAL - wounded - separated - dead
	state["halvar_wounded"] = bool(source.get("halvar_wounded", false))
	state["harrow_alive"] = bool(source.get("harrow_alive", true))
	var harrow_condition: String = str(source.get("harrow_condition", "uninjured"))
	state["harrow_condition"] = harrow_condition if harrow_condition in ["uninjured", "severely_wounded_castration_survived"] else "uninjured"
	var warden_status: String = str(source.get("warden_status", "concealed"))
	state["warden_status"] = warden_status if warden_status in ["concealed", "unlocated_after_storehouse"] else "concealed"
	var treatment: String = str(source.get("halvar_treatment", "untreated"))
	state["halvar_treatment"] = treatment if treatment in ["untreated", "secured", "limited", "delayed"] else "untreated"
	state["rovan_tension"] = clampi(int(source.get("rovan_tension", 0)), -5, 5)
	var path: String = str(source.get("path", ""))
	state["path"] = path if path in ["", "unfinished_hunt", "evidence_reckoning", "personal_reckoning"] else ""
	var history_v: Variant = source.get("resolved_events", [])
	var history: Array = []
	if typeof(history_v) == TYPE_ARRAY:
		for event_v: Variant in history_v:
			if typeof(event_v) != TYPE_DICTIONARY:
				continue
			var event: Dictionary = event_v as Dictionary
			var event_stage: int = int(event.get("stage", -1))
			var event_day: int = int(event.get("day", 0))
			var event_choice: String = str(event.get("choice", ""))
			if event_stage >= 0 and event_stage < HALVAR_RECKONING_STAGE_COUNT and event_day > 0 and not event_choice.is_empty():
				history.append({"stage": event_stage, "day": event_day, "choice": event_choice})
	state["resolved_events"] = history.slice(maxi(0, history.size() - HALVAR_RECKONING_STAGE_COUNT), history.size())
	return state

func get_halvar_reckoning_stage_name(stage: int) -> String:
	var names: Array[String] = [
		"The White Toll", "The House Without a Master", "The Nine Lanterns",
		"The Frozen Storehouse", "The Physician's Night", "Rimegard's Demand",
		"The Last Track"
	]
	if stage < 0 or stage >= names.size():
		return "Reckoning Complete"
	return names[stage]

func offer_halvar_reckoning_dispatch(force_reoffer: bool = false) -> void:
	var stage: int = int(halvar_reckoning.get("stage", 0))
	if campaign_day < HALVAR_RECKONING_FIRST_DAY or stage >= HALVAR_RECKONING_STAGE_COUNT:
		return
	if campaign_day < int(halvar_reckoning.get("next_offer_day", HALVAR_RECKONING_FIRST_DAY)):
		return
	var pending_stage: int = int(halvar_reckoning.get("pending_stage", -1))
	if pending_stage >= 0 and pending_stage != stage:
		return
	if not force_reoffer and int(halvar_reckoning.get("last_offer_day", 0)) == campaign_day:
		return
	var dispatch: Dictionary = _build_halvar_reckoning_dispatch(stage)
	if dispatch.is_empty():
		return
	halvar_reckoning["started"] = true
	halvar_reckoning["status"] = "active"
	halvar_reckoning["pending_stage"] = stage
	halvar_reckoning["last_offer_day"] = campaign_day
	speed = 0
	dispatch_offered.emit(dispatch)
	state_changed.emit()

func _build_halvar_reckoning_dispatch(stage: int) -> Dictionary:
	match stage:
		0:
			return {
				"id": "halvar_reckoning_white_toll",
				"title": "THE ICE-AND-BLOOD RECKONING · THE WHITE TOLL",
				"subtitle": "Campaign Day %d · Outer Wolfhaven–Rimegard Road · Covert Family Channel" % campaign_day,
				"body": "A merchant's report reaches Blackthorne through an ordinary freight account. A horse has died beside an empty wagon; the replacement shoe is from a Rimegard forge used by former military suppliers. The load is ordinary winter food, lamp oil and repair stock. Halvar has not seized it. He is watching who comes to collect it. Eldar can quietly verify the supply trail without issuing a command, exposing the Unpardoned or crossing the Domain boundary.",
				"choices": [
					{"label": "Mark the Rimegard Horseshoe Route (−90 SM)", "sm": -90, "required_sm": 90, "halvar_stage": 0, "halvar_choice_id": "white_toll_marked_sacks", "halvar_delay_days": 3, "note": "The White Toll: Eldar paid for a second, independent route check. The marked freight is watched rather than looted; a trace is gained, not a confirmed Harrow location."},
					{"label": "Protect the Freight Workers (−50 SM)", "sm": -50, "required_sm": 50, "halvar_stage": 0, "halvar_choice_id": "white_toll_protect_workers", "halvar_delay_days": 3, "note": "The White Toll: discreet relief reached the freight workers. Their safety improved; no one was pressured to invent a statement."},
					{"label": "Observe Without Spending the Covert Purse", "sm": 0, "required_sm": 0, "halvar_stage": 0, "halvar_choice_id": "white_toll_wait", "halvar_delay_days": 3, "note": "The White Toll: Halvar kept the wagon under observation without Eldar's money. The route remains a lead, not proof."}
				]
			}
		1:
			return {
				"id": "halvar_reckoning_empty_house",
				"title": "THE ICE-AND-BLOOD RECKONING · THE HOUSE WITHOUT A MASTER",
				"subtitle": "Campaign Day %d · Rimegard Patron Network · Private Account" % campaign_day,
				"body": "Halvar reaches a private residence connected to a retired Rimegard official. The household has been paid to remain silent, but the house is empty and Harrow has moved on. Different staff members saw different pieces of his stay; none can establish his present location. A ledger copy, a frightened housekeeper and a physician's invoice offer three different kinds of lead. Eldar can protect a source, preserve a record or accept that the trail will remain incomplete.",
				"choices": [
					{"label": "Preserve the Household Account Copy (−110 SM)", "sm": -110, "required_sm": 110, "halvar_stage": 1, "halvar_choice_id": "house_preserve_ledger", "halvar_delay_days": 3, "note": "The House Without a Master: a copy of the household account was preserved with its source and date. It connects a patron to expenditure, not to Harrow's exact whereabouts."},
					{"label": "Move the Housekeeper to Neutral Protection (−160 SM)", "sm": -160, "required_sm": 160, "halvar_stage": 1, "halvar_choice_id": "housekeeper_safe", "halvar_delay_days": 3, "note": "The House Without a Master: protection was arranged without promising immunity or a statement. A witness remains a person, not a disposable intelligence source."},
					{"label": "Leave the House Quiet; Follow the Invoice Later", "sm": 0, "required_sm": 0, "halvar_stage": 1, "halvar_choice_id": "house_wait_invoice", "halvar_delay_days": 3, "note": "The House Without a Master: the household was left undisturbed. The physician's invoice remains an unverified lead."}
				]
			}
		2:
			return {
				"id": "halvar_reckoning_nine_lanterns",
				"title": "THE ICE-AND-BLOOD RECKONING · THE NINE LANTERNS",
				"subtitle": "Campaign Day %d · Snow Road Observations · Conflicting Accounts" % campaign_day,
				"body": "Reports place Harrow's retinue near several lanterns and an abandoned freight stop. The witnesses are not necessarily lying; each saw a different fragment of a deliberately confusing movement. A false safehouse may be intended to make Halvar divide his fifteen people. He refuses a blind pursuit. The Unpardoned can hold together and observe, split their watch at a real cost, or abandon the false trace to protect their sources.",
				"choices": [
					{"label": "Keep the Fifteen Together and Watch (−40 SM)", "sm": -40, "required_sm": 40, "halvar_stage": 2, "halvar_choice_id": "lantern_hold_together", "halvar_delay_days": 3, "note": "The Nine Lanterns: Halvar refused to split the band. Observation cost time and provisions, but no one was sent after a shadow on an unverified report."},
					{"label": "Fund Separate Road Observers (−80 SM)", "sm": -80, "required_sm": 80, "halvar_stage": 2, "halvar_choice_id": "lantern_split_observation", "halvar_delay_days": 3, "note": "The Nine Lanterns: separate observations narrowed the route, but the additional intermediaries increased the chance that Harrow could identify a source."},
					{"label": "Withdraw from the False Trace; Protect Sources", "sm": 0, "required_sm": 0, "halvar_stage": 2, "halvar_choice_id": "lantern_protect_sources", "halvar_delay_days": 3, "note": "The Nine Lanterns: the false trace was abandoned. No source was exposed, but Harrow's location remained uncertain for longer."}
				]
			}
		3:
			return {
				"id": "halvar_reckoning_frozen_storehouse",
				"title": "THE ICE-AND-BLOOD RECKONING · THE FROZEN STOREHOUSE",
				"subtitle": "Campaign Day %d · Freight Storehouse · Confirmed Contact" % campaign_day,
				"body": "Halvar reaches Bastian Harrow. The encounter is close, chaotic and costly; Harrow's guards use concealed weapons, prepared exits and confusion rather than offer a fair duel. Halvar is injured and cuts away Harrow's testicles during the struggle. Harrow survives and is pulled from the storehouse by his retinue. The unnamed Bitterglass Custody Warden disappears in the confusion. Halvar chooses to free a trapped Unpardoned member instead of pursuing Harrow. One companion needs serious treatment; the band cannot be treated as fifteen untouched men after this night.",
				"choices": [
					{"label": "Fund the Quiet Extraction and Medical Provisions (−220 SM)", "sm": -220, "required_sm": 220, "halvar_stage": 3, "halvar_choice_id": "storehouse_extract", "halvar_delay_days": 2, "note": "The Frozen Storehouse: Eldar's covert channel paid for quiet extraction and treatment. Halvar and one Unpardoned companion are wounded; thirteen are fit for immediate field work. Harrow remains alive; the Warden is unlocated."},
					{"label": "Recover the Freight Books Before the Thaw (−140 SM)", "sm": -140, "required_sm": 140, "halvar_stage": 3, "halvar_choice_id": "storehouse_records", "halvar_delay_days": 2, "note": "The Frozen Storehouse: Halvar and one companion are wounded, and another member is separated. The freight record is a lead requiring corroboration, not proof of the Warden's identity or Harrow's current address."},
					{"label": "Keep Eldar's Covert Purse Closed; Halvar Withdraws Unaided", "sm": 0, "required_sm": 0, "halvar_stage": 3, "halvar_choice_id": "storehouse_unaided", "halvar_delay_days": 2, "note": "The Frozen Storehouse: Halvar and one companion are wounded; another Unpardoned member dies covering the unaided withdrawal. Harrow remains alive and the Warden remains unlocated."}
				]
			}
		4:
			return {
				"id": "halvar_reckoning_physicians_night",
				"title": "THE ICE-AND-BLOOD RECKONING · THE PHYSICIAN'S NIGHT",
				"subtitle": "Campaign Day %d · Separate Medical Needs · Patron Fracture" % campaign_day,
				"body": "A delayed report says Harrow's injury requires treatment and that his remaining patrons disagree over the risk of keeping a wounded former Lord Marshal under their roofs. Some want him moved; others fear what he can disclose. Halvar's damaged lungs, missing fingers and old leg injury already limit him; the storehouse wound adds a temporary medical burden. Eldar can support the Unpardoned without taking command of them, protect a local medical source or keep the covert channel closed.",
				"choices": [
					{"label": "Send Halvar's Band a Discreet Medical Supply (−180 SM)", "sm": -180, "required_sm": 180, "halvar_stage": 4, "halvar_choice_id": "physician_supply", "halvar_delay_days": 3, "note": "The Physician's Night: discreet medical supplies reached Halvar's band. Treatment was secured without restoring any old injury or erasing the storehouse's costs."},
					{"label": "Protect the Local Physician and Staff (−90 SM)", "sm": -90, "required_sm": 90, "halvar_stage": 4, "halvar_choice_id": "physician_protection", "halvar_delay_days": 3, "note": "The Physician's Night: the medical source received protection and a lawful payment. Harrow's patrons remain divided; no medical witness has been promised a particular statement."},
					{"label": "Keep the Medical Channel Private; Accept Delay", "sm": 0, "required_sm": 0, "halvar_stage": 4, "halvar_choice_id": "physician_delay", "halvar_delay_days": 3, "note": "The Physician's Night: Eldar did not expose another contact. Halvar remains independent and treatment is delayed; the decision is not cost-free."}
				]
			}
		5:
			return {
				"id": "halvar_reckoning_rimegard_demand",
				"title": "THE ICE-AND-BLOOD RECKONING · RIMEGARD'S DEMAND",
				"subtitle": "Campaign Day %d · King Rovan III · Armed Peace Under Strain" % campaign_day,
				"body": "Harrow's patrons circulate a version of the storehouse encounter that presents the Ash-Reaver as the only aggressor. Rimegard asks for an explanation. Eldar's anger is real, but Rovan III did not order Roderan's execution, the Ashen Hearth massacre or Elira's custody death. Eldar can send a redacted, evidence-bounded account that does not identify Halvar, continue discreet assistance at greater exposure, or restate the Compact boundary without making a military move.",
				"choices": [
					{"label": "Send Rovan a Redacted, Verified Brief (−160 SM)", "sm": -160, "required_sm": 160, "halvar_stage": 5, "halvar_choice_id": "rovan_redacted_brief", "halvar_delay_days": 3, "note": "Rimegard's Demand: Eldar separated Rovan III from Arveth-era crimes and sent only a redacted, sourced chronology. Halvar's location and the Unpardoned's command were not disclosed."},
					{"label": "Continue Covert Assistance (−120 SM)", "sm": -120, "required_sm": 120, "halvar_stage": 5, "halvar_choice_id": "covert_assistance", "halvar_delay_days": 3, "note": "Rimegard's Demand: Eldar continued to support Halvar secretly. The band remains independent; increased intermediaries raise the risk of exposing the channel."},
					{"label": "Restate the Compact Boundary; Name No One", "sm": 0, "required_sm": 0, "halvar_stage": 5, "halvar_choice_id": "compact_boundary", "halvar_delay_days": 3, "note": "Rimegard's Demand: Eldar restated the lawful boundary without identifying Halvar or authorizing troops. The armed peace remains strained, not broken."}
				]
			}
		6:
			return {
				"id": "halvar_reckoning_last_track",
				"title": "THE ICE-AND-BLOOD RECKONING · THE LAST TRACK",
				"subtitle": "Campaign Day %d · The Hunt's Next Direction" % campaign_day,
				"body": "Harrow is alive, injured and increasingly costly for his patrons to shelter. The unnamed Warden remains unlocated; no testimony has been obtained. Halvar has not crossed the Domain boundary, and Eldar has not betrayed him. The immediate campaign chain can now continue along one of three directions. None kills Harrow, names the Warden or declares war automatically; each sets the evidence, assistance and political priorities for the next playable reckoning.",
				"choices": [
					{"label": "Continue the Hunt; Keep Halvar Independent", "sm": 0, "required_sm": 0, "halvar_stage": 6, "halvar_choice_id": "path_unfinished_hunt", "halvar_delay_days": 0, "note": "The Last Track: the hunt remains active beyond this chain. Halvar keeps his oath and independent command; no final confrontation is prewritten."},
					{"label": "Prepare the Custody Evidence Reckoning (Requires 2 Evidence Fragments)", "sm": 0, "required_sm": 0, "required_evidence": 2, "halvar_stage": 6, "halvar_choice_id": "path_evidence_reckoning", "halvar_delay_days": 0, "note": "The Last Track: Eldar prioritised a corroborated custody record and the Warden's potential testimony. The Warden remains unnamed and unlocated; no confession or legal finding is invented."},
					{"label": "Prepare a Personal Reckoning; Leave the Final Choice to Halvar", "sm": 0, "required_sm": 0, "halvar_stage": 6, "halvar_choice_id": "path_personal_reckoning", "halvar_delay_days": 0, "note": "The Last Track: Eldar prepared a private route toward a future personal confrontation. Halvar retains the final decision; Harrow's death is not recorded."}
				]
			}
	return {}

func _can_resolve_halvar_reckoning_choice(choice: Dictionary) -> bool:
	var stage: int = int(choice.get("halvar_stage", -1))
	if stage < 0 or stage >= HALVAR_RECKONING_STAGE_COUNT:
		return false
	if stage != int(halvar_reckoning.get("stage", 0)) or stage != int(halvar_reckoning.get("pending_stage", -1)):
		return false
	if treasury_sm < int(choice.get("required_sm", 0)) or winter_grain_t < int(choice.get("required_grain", 0)):
		return false
	if int(halvar_reckoning.get("evidence_fragments", 0)) < int(choice.get("required_evidence", 0)):
		return false
	return true

func _reconcile_halvar_band_counts() -> void:
	var wounded: int = clampi(int(halvar_reckoning.get("band_wounded", 0)), 0, HALVAR_UNPARDONED_TOTAL)
	var separated: int = clampi(int(halvar_reckoning.get("band_separated", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded)
	var dead: int = clampi(int(halvar_reckoning.get("band_dead", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded - separated)
	halvar_reckoning["band_total"] = HALVAR_UNPARDONED_TOTAL
	halvar_reckoning["band_wounded"] = wounded
	halvar_reckoning["band_separated"] = separated
	halvar_reckoning["band_dead"] = dead
	halvar_reckoning["band_fit"] = HALVAR_UNPARDONED_TOTAL - wounded - separated - dead

func _sync_halvar_reckoning_party_state() -> void:
	_reconcile_halvar_band_counts()
	var fit: int = int(halvar_reckoning.get("band_fit", HALVAR_UNPARDONED_TOTAL))
	var wounded: int = int(halvar_reckoning.get("band_wounded", 0))
	var separated: int = int(halvar_reckoning.get("band_separated", 0))
	var dead: int = int(halvar_reckoning.get("band_dead", 0))
	var operational_status: String = "shadow_watch"
	if bool(halvar_reckoning.get("halvar_wounded", false)):
		operational_status = "wounded_recovering"
	if int(halvar_reckoning.get("stage", 0)) >= HALVAR_RECKONING_STAGE_COUNT:
		operational_status = "route_selected"
	if party_manager != null:
		for party: Dictionary in party_manager.parties:
			if str(party.get("id", "")) != "unpardoned_halvar":
				continue
			party["member_count"] = HALVAR_UNPARDONED_TOTAL
			party["strength"] = fit
			party["fit_count"] = fit
			party["wounded_count"] = wounded
			party["separated_count"] = separated
			party["dead_count"] = dead
			party["halvar_wounded"] = bool(halvar_reckoning.get("halvar_wounded", false))
			party["operational_status"] = operational_status
			break
	for party_v: Variant in world_parties_state:
		if typeof(party_v) != TYPE_DICTIONARY:
			continue
		var visual_party: Dictionary = party_v as Dictionary
		if str(visual_party.get("id", "")) != "raider_halvar_garamov":
			continue
		visual_party["member_count"] = HALVAR_UNPARDONED_TOTAL
		visual_party["strength"] = fit
		visual_party["fit_count"] = fit
		visual_party["wounded_count"] = wounded
		visual_party["separated_count"] = separated
		visual_party["dead_count"] = dead
		visual_party["halvar_wounded"] = bool(halvar_reckoning.get("halvar_wounded", false))
		visual_party["operational_status"] = operational_status
		break

func _apply_halvar_reckoning_effect(effect: String) -> void:
	match effect:
		"white_toll_marked_sacks":
			halvar_reckoning["trail_quality"] = clampi(int(halvar_reckoning.get("trail_quality", 0)) + 2, 0, 10)
			halvar_reckoning["evidence_fragments"] = clampi(int(halvar_reckoning.get("evidence_fragments", 0)) + 1, 0, 10)
			halvar_reckoning["source_exposure"] = clampi(int(halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
			halvar_reckoning["support_level"] = clampi(int(halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"white_toll_protect_workers":
			halvar_reckoning["witness_safety"] = clampi(int(halvar_reckoning.get("witness_safety", 0)) + 2, 0, 10)
			halvar_reckoning["patron_pressure"] = clampi(int(halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
			halvar_reckoning["support_level"] = clampi(int(halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"white_toll_wait":
			halvar_reckoning["trail_quality"] = clampi(int(halvar_reckoning.get("trail_quality", 0)) + 1, 0, 10)
		"house_preserve_ledger":
			halvar_reckoning["evidence_fragments"] = clampi(int(halvar_reckoning.get("evidence_fragments", 0)) + 2, 0, 10)
			halvar_reckoning["patron_pressure"] = clampi(int(halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
			halvar_reckoning["support_level"] = clampi(int(halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"housekeeper_safe":
			halvar_reckoning["witness_safety"] = clampi(int(halvar_reckoning.get("witness_safety", 0)) + 2, 0, 10)
			halvar_reckoning["support_level"] = clampi(int(halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"house_wait_invoice":
			halvar_reckoning["trail_quality"] = clampi(int(halvar_reckoning.get("trail_quality", 0)) + 1, 0, 10)
		"lantern_hold_together":
			halvar_reckoning["trail_quality"] = clampi(int(halvar_reckoning.get("trail_quality", 0)) + 2, 0, 10)
		"lantern_split_observation":
			halvar_reckoning["trail_quality"] = clampi(int(halvar_reckoning.get("trail_quality", 0)) + 2, 0, 10)
			halvar_reckoning["source_exposure"] = clampi(int(halvar_reckoning.get("source_exposure", 0)) + 2, 0, 10)
		"lantern_protect_sources":
			halvar_reckoning["witness_safety"] = clampi(int(halvar_reckoning.get("witness_safety", 0)) + 1, 0, 10)
		"storehouse_extract":
			halvar_reckoning["halvar_wounded"] = true
			halvar_reckoning["band_wounded"] = 2
			halvar_reckoning["support_level"] = clampi(int(halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
			halvar_reckoning["harrow_alive"] = true
			halvar_reckoning["harrow_condition"] = "severely_wounded_castration_survived"
			halvar_reckoning["warden_status"] = "unlocated_after_storehouse"
		"storehouse_records":
			halvar_reckoning["halvar_wounded"] = true
			halvar_reckoning["band_wounded"] = 2
			halvar_reckoning["band_separated"] = 1
			halvar_reckoning["evidence_fragments"] = clampi(int(halvar_reckoning.get("evidence_fragments", 0)) + 2, 0, 10)
			halvar_reckoning["source_exposure"] = clampi(int(halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
			halvar_reckoning["harrow_alive"] = true
			halvar_reckoning["harrow_condition"] = "severely_wounded_castration_survived"
			halvar_reckoning["warden_status"] = "unlocated_after_storehouse"
		"storehouse_unaided":
			halvar_reckoning["halvar_wounded"] = true
			halvar_reckoning["band_wounded"] = 2
			halvar_reckoning["band_dead"] = 1
			halvar_reckoning["harrow_alive"] = true
			halvar_reckoning["harrow_condition"] = "severely_wounded_castration_survived"
			halvar_reckoning["warden_status"] = "unlocated_after_storehouse"
		"physician_supply":
			halvar_reckoning["halvar_treatment"] = "secured"
			halvar_reckoning["support_level"] = clampi(int(halvar_reckoning.get("support_level", 0)) + 2, 0, HALVAR_RECKONING_STAGE_COUNT)
			halvar_reckoning["source_exposure"] = clampi(int(halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
		"physician_protection":
			halvar_reckoning["halvar_treatment"] = "limited"
			halvar_reckoning["witness_safety"] = clampi(int(halvar_reckoning.get("witness_safety", 0)) + 2, 0, 10)
			halvar_reckoning["patron_pressure"] = clampi(int(halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
		"physician_delay":
			halvar_reckoning["halvar_treatment"] = "delayed"
		"rovan_redacted_brief":
			halvar_reckoning["rovan_tension"] = clampi(int(halvar_reckoning.get("rovan_tension", 0)) - 1, -5, 5)
			halvar_reckoning["source_exposure"] = clampi(int(halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
		"covert_assistance":
			halvar_reckoning["support_level"] = clampi(int(halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
			halvar_reckoning["source_exposure"] = clampi(int(halvar_reckoning.get("source_exposure", 0)) + 2, 0, 10)
			halvar_reckoning["rovan_tension"] = clampi(int(halvar_reckoning.get("rovan_tension", 0)) + 1, -5, 5)
		"compact_boundary":
			halvar_reckoning["rovan_tension"] = clampi(int(halvar_reckoning.get("rovan_tension", 0)) - 1, -5, 5)
			halvar_reckoning["patron_pressure"] = clampi(int(halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
		"path_unfinished_hunt":
			halvar_reckoning["path"] = "unfinished_hunt"
		"path_evidence_reckoning":
			halvar_reckoning["path"] = "evidence_reckoning"
		"path_personal_reckoning":
			halvar_reckoning["path"] = "personal_reckoning"
	_reconcile_halvar_band_counts()

func _resolve_halvar_reckoning_choice(choice: Dictionary) -> void:
	var stage: int = int(choice.get("halvar_stage", -1))
	var effect: String = str(choice.get("halvar_choice_id", ""))
	_apply_halvar_reckoning_effect(effect)
	var history: Array = halvar_reckoning.get("resolved_events", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice": effect})
	if history.size() > HALVAR_RECKONING_STAGE_COUNT:
		history.pop_front()
	halvar_reckoning["resolved_events"] = history
	halvar_reckoning["last_resolved_day"] = campaign_day
	halvar_reckoning["stage"] = stage + 1
	halvar_reckoning["pending_stage"] = -1
	var delay_days: int = int(choice.get("halvar_delay_days", 3))
	if stage < HALVAR_RECKONING_STAGE_COUNT - 1:
		halvar_reckoning["next_offer_day"] = campaign_day + maxi(1, delay_days)
	else:
		halvar_reckoning["next_offer_day"] = 0
		halvar_reckoning["status"] = "route_selected"
	halvar_reckoning["started"] = true
	_sync_halvar_reckoning_party_state()

func _offer_cassian_inquiry_dispatch() -> void:
	if has_cassian_inquiry_access():
		return
	var offered_days: Array = cassian_inquiry.get("offered_days", []) as Array
	if offered_days.has(campaign_day):
		return
	offered_days.append(campaign_day)
	cassian_inquiry["offered_days"] = offered_days
	speed = 0
	dispatch_offered.emit({
		"id": "sealed_commercial_inquiry",
		"title": "SEALED COMMERCIAL RECORDS · INDEPENDENT VERIFICATION",
		"subtitle": "Campaign Day %d · Separate Merchant and Carrier Custody" % campaign_day,
		"body": "Two commercial records have surfaced through separate custodians: a merchant-factor account ledger and a carrier's retained correspondence copy. Their dates and marks may be relevant to a private household matter, but neither record alone identifies a responsible person or proves wrongdoing. You may pay for independent authentication of either original. A verified entry is kept under sovereign seal; it does not become a public accusation or a Chronicle finding.",
		"choices": _build_cassian_inquiry_choices()
	})

func _build_cassian_inquiry_choices() -> Array:
	var choices: Array = []
	var existing: Dictionary = {}
	for record_v: Variant in _get_verified_cassian_evidence():
		var record: Dictionary = record_v as Dictionary
		existing[str(record.get("kind", ""))] = true
	if not existing.has("factor_account_ledger") and treasury_sm >= 12:
		choices.append({
			"label": "Authenticate the Four-Note Factor Ledger (-12 SM)",
			"sm": -12,
			"cassian_evidence": {
				"kind": "factor_account_ledger",
				"provenance": str(CASSIAN_EVIDENCE_PROVENANCE["factor_account_ledger"]),
				"confidence": float(CASSIAN_EVIDENCE_CONFIDENCE["factor_account_ledger"]),
				"verified": true
			},
			"note": "An independently held merchant-factor record was authenticated and placed under sovereign seal. No public finding or accusation was issued."
		})
	if not existing.has("carrier_correspondence_copy") and treasury_sm >= 16:
		choices.append({
			"label": "Authenticate the Carrier's Correspondence Copy (-16 SM)",
			"sm": -16,
			"cassian_evidence": {
				"kind": "carrier_correspondence_copy",
				"provenance": str(CASSIAN_EVIDENCE_PROVENANCE["carrier_correspondence_copy"]),
				"confidence": float(CASSIAN_EVIDENCE_CONFIDENCE["carrier_correspondence_copy"]),
				"verified": true
			},
			"note": "A separately preserved carrier record was authenticated and placed under sovereign seal. Its meaning remains private and no public finding was issued."
		})
	choices.append({
		"label": "Defer the Inquiry · Make No Accusation",
		"note": "The commercial inquiry remains unresolved. No private conclusion is entered and no person is accused."
	})
	return choices

func _get_verified_cassian_evidence() -> Array:
	var valid: Array = []
	var seen_kinds: Dictionary = {}
	var seen_provenance: Dictionary = {}
	var stored: Array = cassian_inquiry.get("evidence", []) as Array
	for record_v: Variant in stored:
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		var kind: String = str(record.get("kind", "")).strip_edges()
		var provenance: String = str(record.get("provenance", "")).strip_edges()
		if not CASSIAN_EVIDENCE_PROVENANCE.has(kind) or provenance != str(CASSIAN_EVIDENCE_PROVENANCE.get(kind, "")):
			continue
		if not bool(record.get("verified", false)) or not is_equal_approx(float(record.get("confidence", 0.0)), float(CASSIAN_EVIDENCE_CONFIDENCE.get(kind, 0.0))):
			continue
		var recorded_day: int = int(record.get("recorded_day", 0))
		if recorded_day < 1 or recorded_day > campaign_day:
			continue
		if seen_kinds.has(kind) or seen_provenance.has(provenance):
			continue
		seen_kinds[kind] = true
		seen_provenance[provenance] = true
		valid.append(record)
	return valid

func cassian_inquiry_evidence_count() -> int:
	return _get_verified_cassian_evidence().size()

func has_cassian_inquiry_access() -> bool:
	return cassian_inquiry_evidence_count() >= 2

func record_cassian_evidence(kind: String, provenance: String, confidence: float, verified: bool) -> bool:
	var clean_kind: String = kind.strip_edges()
	var clean_provenance: String = provenance.strip_edges()
	if not CASSIAN_EVIDENCE_PROVENANCE.has(clean_kind) or clean_provenance != str(CASSIAN_EVIDENCE_PROVENANCE.get(clean_kind, "")):
		return false
	if not verified or not is_equal_approx(confidence, float(CASSIAN_EVIDENCE_CONFIDENCE.get(clean_kind, 0.0))):
		return false
	for record_v: Variant in _get_verified_cassian_evidence():
		var record: Dictionary = record_v as Dictionary
		if str(record.get("kind", "")) == clean_kind or str(record.get("provenance", "")) == clean_provenance:
			return false
	var stored: Array = cassian_inquiry.get("evidence", []) as Array
	stored.append({
		"kind": clean_kind,
		"provenance": clean_provenance,
		"confidence": clampf(confidence, 0.0, 1.0),
		"verified": true,
		"recorded_day": campaign_day
	})
	cassian_inquiry["evidence"] = stored
	add_chronicle("An independent commercial record was authenticated and placed under sovereign seal; no public finding was issued.")
	state_changed.emit()
	return true

func get_cassian_confidential_summary() -> String:
	if not has_cassian_inquiry_access():
		return ""
	return "TWO-SOURCE FINDING — PRIVATE SOVEREIGN ACCESS ONLY. The authenticated merchant-factor ledger and independently retained carrier correspondence establish a joint-and-several surety arrangement connected to a Valedorn autumn wool-and-grain venture: four promissory instruments, 4,200 SM in total, after the early Blackfen freeze and partner defaults. Master Severic Nhal acquired the notes at face value and offered to hold them without interest or court presentation in return for selected commercial letters covering household schedules, moods and grain-import timings. The first two of the four instruments total 2,100 SM and were scheduled for presentation within thirty days of Nhal's pre-campaign notice unless extended by timely correspondence; this is half the total obligation, not a separate fifth note or a finding that all 4,200 SM had matured. Cassian's attempted redemption through Factor Hollen's Rimegate wool channel did not produce hard silver: forty-two bales remained in the dry loft while clearing paper was offered in place of liquid coin. Separately, the July council record shows Cassian warning Blackthorne about Factor Merrin's Blackfen clearing-house liquidity crisis; the warning saved 12,000 SM and helped protect the existing 1,900-tonne winter reserve. Merrin's collapse is a distinct commercial risk, not proof that Merrin was Nhal's agent or one of the surety creditors. These records establish financial pressure and a compromised information channel; they do not prove Cassian intended the ruin of House Garamov, that he commanded the Veiled Court, that Nhal directs its whole hierarchy, or that every later security failure came from this channel. This is not a confession, treason bar or High Court judgment; confrontation and remedy remain separate decisions."

func _cassian_inquiry_parley_reply() -> String:
	if not has_cassian_inquiry_access():
		return "Cassian studies the wording before answering: \"A family name can be damaged by a careless inference. Bring an authenticated record, not a repeated tale, and I will answer what the evidence actually proves.\""
	return "Cassian looks from the two authenticated records to the sealed note. \"The figures are right: four instruments, 4,200 marks. The first pair—2,100—reaches presentation within thirty days unless it is extended. I thought the wool would clear through Rimegate; Hollen's paper never became the hard silver I needed, and the forty-two bales stayed in the loft. My warning about Merrin was separate. I told the council the Blackfen house was short of liquidity; that protected twelve thousand marks and the winter grain. It does not erase the letters I sent Nhal, and I will not pretend Merrin was part of that bargain.\" He does not offer a sworn confession or ask the House to decide the remedy before the evidence is examined."

func _is_retired_fixed_story_choice(choice: Dictionary) -> bool:
	# These old fixed-day choices have no staged pending-state validator.
	return choice.has("cassian_evidence") or choice.has("rivalry_choice") or choice.has("odran_nhal_choice")

func resolve_dispatch_choice(choice: Dictionary) -> void:
	# Story chains are never offered by the live Day-1+ campaign dispatcher.
	# Keep their per-arc pending-stage validators intact for archive/legacy integrity;
	# reject stale choices from the retired fixed Day-5/8/11/13/14 story slots.
	if campaign_day >= CAMPAIGN_STORY_BOUNDARY_DAY and _is_retired_fixed_story_choice(choice):
		return
	if choice.has("halvar_stage") and not _can_resolve_halvar_reckoning_choice(choice):
		return
	if choice.has("valedorn_rivalry_stage") and not _can_resolve_valedorn_rivalry_choice(choice):
		return
	if choice.has("four_ledgers_stage") and not _can_resolve_four_ledgers_choice(choice):
		return
	if choice.has("weir_ford_stage") and not _can_resolve_weir_ford_choice(choice):
		return
	if choice.has("black_stair_rivalry_stage") and not _can_resolve_black_stair_rivalry_choice(choice):
		return
	if choice.has("eighth_measure_stage") and not _can_resolve_eighth_measure_choice(choice):
		return
	if choice.has("aliya_salt_mire_stage") and not _can_resolve_aliya_salt_mire_choice(choice):
		return
	if choice.has("sanctuary_cold_war_stage") and not _can_resolve_sanctuary_cold_war_choice(choice):
		return
	if choice.has("three_seal_crisis_stage") and not _can_resolve_three_seal_crisis_choice(choice):
		return
	if choice.has("silver_thaw_stage") and not _can_resolve_silver_thaw_choice(choice):
		return
	if choice.has("six_character_cycle_stage") and not _can_resolve_six_character_cycle_choice(choice):
		return
	if choice.has("winter_broken_measures_stage") and not _can_resolve_winter_broken_measures_choice(choice):
		return
	if choice.has("five_accounts_stage") and not _can_resolve_five_accounts_choice(choice):
		return
	if choice.has("ten_character_story_stage") and not _can_resolve_ten_character_story_choice(choice):
		return
	treasury_sm = max(0, treasury_sm + int(choice.get("sm", 0)))
	winter_grain_t = max(0, winter_grain_t + int(choice.get("grain", 0)))
	var el: String = str(choice.get("elector", ""))
	if not el.is_empty() and elector_standings.has(el):
		var rec: Dictionary = elector_standings[el]
		rec["standing"] = min(100, int(rec["standing"]) + 18)
		if int(rec["standing"]) >= 75 and not bool(rec["pledged"]):
			rec["pledged"] = true
			electors_pledged += 1
	if choice.has("stratum"):
		var sidx: int = int(choice["stratum"])
		if sidx >= 0 and sidx < deep_reach_survey_pct.size():
			deep_reach_survey_pct[sidx] = min(100, int(deep_reach_survey_pct[sidx]) + 12)
	var ledger_choice: String = str(choice.get("winter_ledger_choice", ""))
	if ledger_choice in ["reweigh", "reserve_order", "hold"]:
		winter_ledger_choice = ledger_choice
		winter_ledger_followup_resolved = false
	if choice.has("trust_character") and int(choice.get("trust_delta", 0)) != 0:
		adjust_character_trust(str(choice["trust_character"]), int(choice["trust_delta"]), str(choice.get("trust_reason", "Story decision recorded.")))
	if bool(choice.get("winter_ledger_followup_resolved", false)):
		winter_ledger_followup_resolved = true
	if choice.has("valedorn_rivalry_stage"):
		_resolve_valedorn_rivalry_choice(choice)
	if choice.has("four_ledgers_stage"):
		_resolve_four_ledgers_choice(choice)
	if choice.has("weir_ford_stage"):
		_resolve_weir_ford_choice(choice)
	if choice.has("black_stair_rivalry_stage"):
		_resolve_black_stair_rivalry_choice(choice)
	if choice.has("eighth_measure_stage"):
		_resolve_eighth_measure_choice(choice)
	if choice.has("aliya_salt_mire_stage"):
		_resolve_aliya_salt_mire_choice(choice)
	if choice.has("sanctuary_cold_war_stage"):
		_resolve_sanctuary_cold_war_choice(choice)
	if choice.has("three_seal_crisis_stage"):
		_resolve_three_seal_crisis_choice(choice)
	if choice.has("silver_thaw_stage"):
		_resolve_silver_thaw_choice(choice)
	if choice.has("six_character_cycle_stage"):
		_resolve_six_character_cycle_choice(choice)
	if choice.has("winter_broken_measures_stage"):
		_resolve_winter_broken_measures_choice(choice)
	if choice.has("five_accounts_stage"):
		_resolve_five_accounts_choice(choice)
	if choice.has("ten_character_story_stage"):
		_resolve_ten_character_story_choice(choice)
	var rivalry_choice: String = str(choice.get("rivalry_choice", ""))
	if rivalry_choice in ["joint_inquiry", "secure_frontier", "compact_refusal"]:
		rivalry_state["response"] = rivalry_choice
	var odran_nhal_choice: String = str(choice.get("odran_nhal_choice", ""))
	if odran_nhal_choice in ["sealed_audit", "court_review", "hold_provisional"]:
		rivalry_state["odran_nhal_response"] = odran_nhal_choice
	var readiness_delta: int = int(choice.get("readiness_delta", 0))
	if rivalry_choice == "secure_frontier" and readiness_delta > 0:
		watch_station_readiness = clampi(watch_station_readiness + readiness_delta, 0, 100)
		strategy_engine.watch_station_readiness = watch_station_readiness
	if choice.has("halvar_stage"):
		_resolve_halvar_reckoning_choice(choice)
	var evidence_v: Variant = choice.get("cassian_evidence", {})
	if typeof(evidence_v) == TYPE_DICTIONARY:
		var evidence: Dictionary = evidence_v as Dictionary
		record_cassian_evidence(
			str(evidence.get("kind", "")),
			str(evidence.get("provenance", "")),
			float(evidence.get("confidence", 0.0)),
			bool(evidence.get("verified", false))
		)
	add_chronicle(str(choice.get("note", "Sovereign decree sealed.")))
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()

func get_date_label() -> String:
	var watch := "Dawn Watch" if hour_of_day < 9 else ("Midday" if hour_of_day < 15 else ("Dusk Watch" if hour_of_day < 20 else "Night Watch"))
	return "Campaign Day %d · %s · %02d:00 (%s)" % [campaign_day, season, hour_of_day, watch]

func set_speed(new_speed: int) -> void:
	speed = clampi(new_speed, 0, 3)
	state_changed.emit()

func _compute_march_grain_cost(distance_km: int) -> int:
	if distance_km <= 0:
		return 0
	var winter_mult: float = 1.45 if is_winter else 1.0
	var logistics_factor: float = maxf(0.75, 1.0 - float(academy_training_level - 1) * 0.06)
	return maxi(1, roundi((float(distance_km) / 30.0) * winter_mult * logistics_factor))

func get_route_preview(to_settlement_id: String) -> Dictionary:
	if strategy_engine == null:
		_init_strategy_state()
	var path: Array[String] = strategy_engine.find_route(
		player_location_id,
		to_settlement_id,
		Vault.settlements_by_id,
		Vault.routes
	)
	var hops: int = maxi(0, path.size() - 1)
	var distance_km: int = strategy_engine.compute_route_distance_km(path, Vault.settlements_by_id)
	var grain_cost: int = _compute_march_grain_cost(distance_km)
	return {
		"path": path,
		"hops": hops,
		"distance_km": distance_km,
		"grain_cost": grain_cost
	}

func command_march_to(settlement_id: String) -> void:
	if not Vault.settlements_by_id.has(settlement_id):
		return
	if settlement_id == player_location_id and march_target_id.is_empty():
		return
	var preview: Dictionary = get_route_preview(settlement_id)
	var path: Array[String] = preview.get("path", []) as Array[String]
	active_march_path.clear()
	if path.size() >= 2:
		for i: int in range(1, path.size()):
			active_march_path.append(path[i])
		march_target_id = active_march_path[0]
	else:
		active_march_path.append(settlement_id)
		march_target_id = settlement_id
	march_progress = 0.02
	if speed <= 0:
		speed = 1 # tactical Smart Pause: automatically unpause to 1x when march orders are issued!
	var dest: Dictionary = Vault.settlements_by_id[settlement_id] as Dictionary
	var hops: int = int(preview.get("hops", 1))
	var dist_km: int = int(preview.get("distance_km", 40))
	add_chronicle("Black Banner orders issued: march toward %s (%d hops · %d km along surveyed corridors)." % [
		str(dest.get("name", settlement_id)), hops, dist_km
	])
	AudioManager.play_sfx("marching-hooves")
	march_started.emit(settlement_id)
	state_changed.emit()

func negotiate_treaty(polity_id: String, treaty_type: String) -> bool:
	if polity_relations.is_empty():
		_init_strategy_state()
	var check: Dictionary = strategy_engine.can_negotiate_treaty(polity_id, treaty_type, polity_relations, treasury_sm)
	if not bool(check.get("ok", false)):
		add_chronicle("Treaty declined: %s" % str(check.get("reason", "Diplomatic conditions unmet.")))
		return false
	var cost_sm: int = int(check.get("cost_sm", 0))
	treasury_sm -= cost_sm
	var spec: Dictionary = strategy_engine.apply_treaty(polity_id, treaty_type, polity_relations)
	var pname: String = Vault.get_polity_name(polity_id)
	var tlabel: String = str(spec.get("label", treaty_type))

	var readiness_gain: int = int(spec.get("readiness_bonus", 0))
	if readiness_gain > 0:
		watch_station_readiness = mini(100, watch_station_readiness + readiness_gain)
		strategy_engine.watch_station_readiness = watch_station_readiness

	var elector_gain: int = int(spec.get("elector_bonus", 0))
	if elector_gain > 0 and elector_standings.has(polity_id):
		var erec: Dictionary = elector_standings[polity_id] as Dictionary
		erec["standing"] = mini(100, int(erec.get("standing", 50)) + elector_gain)
		if int(erec["standing"]) >= 75 and not bool(erec.get("pledged", false)):
			erec["pledged"] = true
			electors_pledged += 1
			add_chronicle("SEALED PLEDGE: %s pledged its Elector voice following our %s (%d / %d Electors)." % [
				str(erec.get("name", pname)), tlabel, electors_pledged, electors_total
			])

	adjust_character_trust("alistair_penrose", 2, "Sealed %s with %s." % [tlabel, pname])
	if polity_id == "valedorn":
		adjust_character_trust("isolde_valemont", 5, "House Garamov sealed %s with Valedorn." % tlabel)
	elif polity_id == "garam":
		adjust_character_trust("rovan_garam", 5, "House Garamov sealed %s with Garam." % tlabel)
	elif polity_id == "veyrmark":
		adjust_character_trust("othmar_veyrmark", 5, "House Garamov sealed %s with Veyrmark." % tlabel)
	elif polity_id == "lumenhold":
		adjust_character_trust("arch_prelate_solon", 4, "House Garamov sealed %s with Lumenhold." % tlabel)
	elif polity_id == "marcher":
		adjust_character_trust("dragomir_vukovic", 5, "House Garamov sealed %s with the Marcher League." % tlabel)

	# Successful treaty work can change regard and respect for the named negotiating counterpart.
	# It does not automatically create affection, loyalty, a personal alliance or an Elector vote.
	var counterpart_id: String = ""
	match polity_id:
		"valedorn":
			counterpart_id = "isolde_valemont"
		"garam":
			counterpart_id = "rovan_iii"
		"veyrmark":
			counterpart_id = "othmar_veyrmark"
		"lumenhold":
			counterpart_id = "arch_prelate_solon"
		"marcher":
			counterpart_id = "dragomir_vukovic"
	if not counterpart_id.is_empty() and Vault.characters_by_id.has(counterpart_id):
		adjust_relationship_axis("eldar_garamov", counterpart_id, "standing", 1, "House Garamov and %s concluded %s." % [pname, tlabel])
		adjust_relationship_axis("eldar_garamov", counterpart_id, "respect", 2, "A negotiated %s was sealed with %s." % [tlabel, pname])

	var rel_rec: Dictionary = polity_relations.get(polity_id, {}) as Dictionary
	add_chronicle("Treaty Sealed: %s concluded with %s (-%d SM · Standing %d · %s)." % [
		tlabel, pname, cost_sm, int(rel_rec.get("standing", 0)), str(rel_rec.get("stance", "Neutral"))
	])
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()
	return true

func commission_academy_drill() -> bool:
	if strategy_engine == null:
		_init_strategy_state()
	if treasury_sm < 550:
		add_chronicle("Insufficient treasury (550 SM required) to commission Blackthorne Academy winter drill.")
		return false
	treasury_sm -= 550
	var outcome: Dictionary = strategy_engine.compute_academy_drill_outcome(academy_training_level, watch_station_readiness)
	academy_training_level = int(outcome.get("next_level", academy_training_level))
	watch_station_readiness = int(outcome.get("next_readiness", watch_station_readiness))
	black_banner_active = mini(black_banner_sworn, black_banner_active + int(outcome.get("cadre_bonus", 10)))
	var total_cadets: int = int(outcome.get("cadets_trained_total", strategy_engine.academy_cadets_trained))
	adjust_character_trust("edran_thalen", 4, "Commissioned Blackthorne Academy Tier %d officer drill (%d cadets trained)." % [academy_training_level, total_cadets])
	adjust_character_trust("cedric_ravenshield", 2, "Blackthorne Academy reinforced Black Banner discipline.")
	add_chronicle("Blackthorne Academy: Master Edran Thalen completed Tier %d officer drill (%d cadets trained · Watch Readiness %d%% · %d active cadre)." % [
		academy_training_level, total_cadets, watch_station_readiness, black_banner_active
	])
	AudioManager.play_sfx("war-horn")
	state_changed.emit()
	return true

func reinforce_watch_stations() -> bool:
	if strategy_engine == null:
		_init_strategy_state()
	if treasury_sm < 650:
		add_chronicle("Insufficient treasury (650 SM required) to reinforce the 31 frontier watch stations.")
		return false
	treasury_sm -= 650
	var outcome: Dictionary = strategy_engine.compute_watch_reinforcement_outcome(watch_station_readiness)
	watch_station_readiness = int(outcome.get("next_readiness", watch_station_readiness))
	adjust_character_trust("cedric_ravenshield", 3, "Reinforced the 31 frontier watch stations along the 565 km border.")
	adjust_character_trust("torren_reed", 3, "Frontier patrol stations resupplied to %d%% readiness." % watch_station_readiness)
	add_chronicle("Closed Frontier Reinforced: All 31 watch stations along the 565 km border supplied to %d%% readiness (-650 SM)." % watch_station_readiness)
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()
	return true

func adjust_character_trust(char_id: String, delta: int, reason: String) -> void:
	if char_id.is_empty():
		return
	if character_trust.is_empty() or directed_relationships.is_empty():
		_init_strategy_state()
	if char_id == "eldar_garamov":
		character_trust["eldar_garamov"] = 100
		if not reason.is_empty():
			strategy_engine.record_epistemic_entry(epistemic_ledger, "eldar_garamov", "facts", reason)
		state_changed.emit()
		return
	if char_id == "togrul_garamov":
		character_trust["togrul_garamov"] = 100
		if not reason.is_empty():
			strategy_engine.record_epistemic_entry(epistemic_ledger, "togrul_garamov", "facts", reason)
		state_changed.emit()
		return
	var current_val: int = int(character_trust.get(char_id, 50))
	var updated_val: int = clampi(current_val + delta, 0, 100)
	character_trust[char_id] = updated_val
	var relationship_target_id: String = "rovan_iii" if char_id in ["rovan_garam", "rovan_iii"] else char_id
	# The legacy trust score is the directed Eldar -> character trust axis, not a proxy for the other six axes.
	if strategy_engine.get_relationship_value(directed_relationships, "eldar_garamov", relationship_target_id, "trust") < 0:
		strategy_engine.set_relationship_value(directed_relationships, "eldar_garamov", relationship_target_id, "trust", current_val, campaign_day, "")
	strategy_engine.set_relationship_value(directed_relationships, "eldar_garamov", relationship_target_id, "trust", updated_val, campaign_day, reason)
	if not reason.is_empty():
		strategy_engine.record_epistemic_entry(epistemic_ledger, char_id, "facts", reason)
		strategy_engine.record_epistemic_entry(epistemic_ledger, "eldar_garamov", "facts", reason)
	# Keep canonical King Rovan III IDs synchronized.
	if char_id == "rovan_garam":
		character_trust["rovan_iii"] = updated_val
		strategy_engine.set_relationship_value(directed_relationships, "eldar_garamov", "rovan_iii", "trust", updated_val, campaign_day, reason)
		if not reason.is_empty():
			strategy_engine.record_epistemic_entry(epistemic_ledger, "rovan_iii", "facts", reason)
	elif char_id == "rovan_iii":
		character_trust["rovan_garam"] = updated_val
		strategy_engine.set_relationship_value(directed_relationships, "eldar_garamov", "rovan_garam", "trust", updated_val, campaign_day, reason)
		if not reason.is_empty():
			strategy_engine.record_epistemic_entry(epistemic_ledger, "rovan_garam", "facts", reason)
	state_changed.emit()


func get_relationship_axis_value(source_id: String, target_id: String, axis: String) -> int:
	if directed_relationships.is_empty():
		_init_strategy_state()
	var value: int = strategy_engine.get_relationship_value(directed_relationships, source_id, target_id, axis)
	if value >= 0:
		return value
	# Keep only explicitly stored legacy trust entries readable as Eldar -> character trust.
	# Toğrul's 100/100 canon invariant is loyalty, not a reverse or trust score.
	if source_id == "eldar_garamov" and source_id != target_id and axis == "trust":
		if target_id != "togrul_garamov" and character_trust.has(target_id):
			return clampi(int(character_trust[target_id]), 0, 100)
	return -1


func adjust_relationship_axis(source_id: String, target_id: String, axis: String, delta: int, reason: String) -> int:
	if source_id.is_empty() or target_id.is_empty() or reason.strip_edges().is_empty():
		return -1
	if directed_relationships.is_empty():
		_init_strategy_state()
	var result: Dictionary = strategy_engine.adjust_relationship_value(
		directed_relationships, source_id, target_id, axis, delta, campaign_day, reason
	)
	if not bool(result.get("ok", false)):
		return -1
	var updated: int = int(result.get("value", -1))
	if bool(result.get("changed", false)):
		var source_name: String = str((Vault.characters_by_id.get(source_id, {}) as Dictionary).get("name", source_id.replace("_", " ").capitalize()))
		var target_name: String = str((Vault.characters_by_id.get(target_id, {}) as Dictionary).get("name", target_id.replace("_", " ").capitalize()))
		var memory: String = "%s's %s toward %s changed from %d to %d. Cause: %s" % [
			source_name, axis, target_name, int(result.get("previous", 50)), updated, reason
		]
		strategy_engine.record_epistemic_entry(epistemic_ledger, source_id, "facts", memory)
		strategy_engine.record_epistemic_entry(epistemic_ledger, target_id, "facts", memory)
		add_chronicle("Relationship recorded: %s → %s · %s %d/100 (%s)." % [
			source_name, target_name, axis.capitalize(), updated, reason
		])
	state_changed.emit()
	return updated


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
	if not elector_standings.has(elector_id):
		return
	if treasury_sm < 800:
		add_chronicle("Insufficient treasury (800 SM required) to dispatch a sealed envoy.")
		return
	treasury_sm -= 800
	var rec: Dictionary = elector_standings[elector_id]
	rec["standing"] = min(100, int(rec["standing"]) + 14)
	if int(rec["standing"]) >= 75 and not bool(rec["pledged"]):
		rec["pledged"] = true
		electors_pledged += 1
		add_chronicle("SEALED PLEDGE: %s now supports House Garamov's High Throne claim (%d / %d Electors)." % [rec["name"], electors_pledged, electors_total])
		if electors_pledged >= electors_required:
			speed = 0
			dispatch_offered.emit({
				"id": "high_throne_acclamation",
				"title": "ACCLAMATION OF THE HIGH THRONE",
				"subtitle": "Four of Seven Electors Sworn · Lawful Mandate Achieved",
				"body": "Four of the Seven Electors have affixed their wax seals to Eldar Garamov's warrant. The northern bells of Blackthorne Keep ring across the closed frontier — Valedorn awaits your coronation.",
				"choices": [
					{ "label": "Accept the Crown in Lawful Order (+5,000 SM)", "grain": 0, "sm": 5000, "note": "Grand Duke Eldar Garamov accepted the lawful High Throne mandate by 4-of-7 Elector writ." },
					{ "label": "Continue Securing the Northern Marches (+500 t Grain)", "grain": 500, "sm": 0, "note": "Eldar deferred coronation pomp to reinforce northern winter granaries first (+500 t)." }
				]
			})
	else:
		add_chronicle("Sealed envoy dispatched to %s (Standing now %d/100)." % [rec["name"], int(rec["standing"])])
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()

func procure_winter_grain() -> void:
	if treasury_sm < 1200:
		add_chronicle("Insufficient silver marks (1,200 SM required) for Goldmere winter grain convoy.")
		return
	treasury_sm -= 1200
	winter_grain_t += 320
	add_chronicle("Goldmere Grain Exchange: procured +320 t winter grain delivered to Blackthorne vaults.")
	AudioManager.play_sfx("parchment-unfold")
	state_changed.emit()

func levy_banner_cadre(settlement_name: String) -> void:
	if treasury_sm < 700:
		add_chronicle("Insufficient treasury (700 SM required) to muster additional Black Banner cadre.")
		return
	if black_banner_active >= black_banner_sworn:
		add_chronicle("Black Banner active host is already at full sworn muster (%d / %d)." % [black_banner_active, black_banner_sworn])
		return
	treasury_sm -= 700
	black_banner_active = mini(black_banner_sworn, black_banner_active + 30)
	add_chronicle("Mustered +30 Black Banner veterans at %s (%d / %d active)." % [settlement_name, black_banner_active, black_banner_sworn])
	AudioManager.play_sfx("war-horn")
	state_changed.emit()

func fortify_settlement(settlement_id: String) -> void:
	if treasury_sm < 900 or not Vault.settlements_by_id.has(settlement_id):
		return
	treasury_sm -= 900
	var rec: Dictionary = Vault.settlements_by_id[settlement_id] as Dictionary
	rec["garrison"] = int(rec.get("garrison", 80)) + 40
	add_chronicle("Watchworks fortified at %s: garrison expanded to %d men." % [str(rec.get("name", settlement_id)), int(rec["garrison"])])
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()

func fund_deep_reach_survey(stratum_idx: int) -> void:
	if stratum_idx < 0 or stratum_idx >= deep_reach_survey_pct.size():
		return
	if treasury_sm < 600:
		return
	treasury_sm -= 600
	deep_reach_survey_pct[stratum_idx] = min(100, int(deep_reach_survey_pct[stratum_idx]) + 8)
	add_chronicle("Korvin Varga's Deep Reach engineers expanded Stratum %d survey to %d%% (zero Domain surface entrances)." % [stratum_idx + 1, int(deep_reach_survey_pct[stratum_idx])])
	AudioManager.play_sfx("parchment-unfold")
	state_changed.emit()

func compute_daily_party_wages() -> int:
	if party_troops.is_empty():
		party_troops = TroopTreeData.create_default_black_banner_roster()
	return TroopTreeData.compute_daily_wages(party_troops)

func compute_party_speed_breakdown() -> Dictionary:
	var cav_r: float = TroopTreeData.compute_cavalry_ratio(party_troops)
	var base_kmh: float = 4.8
	var cav_bonus: float = cav_r * 2.4
	var winter_pen: float = -1.1 if is_winter else 0.0
	var pris_cnt: int = 0
	for p: Variant in party_prisoners:
		if p is Dictionary:
			pris_cnt += int((p as Dictionary).get("count", 0))
	var pris_pen: float = -minf(0.8, float(pris_cnt) * 0.04)
	var total: float = clampf(base_kmh + cav_bonus + winter_pen + pris_pen, 3.0, 8.2)
	var note: String = "+%.1f Cav" % cav_bonus if cav_bonus >= 0.3 else ("Winter Slow" if is_winter else "Balanced")
	return { "total_kmh": total, "cav_bonus": cav_bonus, "winter_pen": winter_pen, "pris_pen": pris_pen, "note": note }

func promote_troop(from_id: String, to_id: String, qty: int = 1) -> bool:
	if party_troops.is_empty():
		party_troops = TroopTreeData.create_default_black_banner_roster()
	var n: int = maxi(1, qty)
	var src_row: Dictionary = {}
	for r: Dictionary in party_troops:
		if str(r.get("id", "")) == from_id:
			src_row = r
			break
	if src_row.is_empty():
		return false
	var avail_cnt: int = int(src_row.get("count", 0))
	var avail_up: int = int(src_row.get("ready_upgrade", 0))
	var actual: int = mini(n, mini(avail_cnt, avail_up))
	if actual <= 0:
		return false
	src_row["count"] = avail_cnt - actual
	src_row["ready_upgrade"] = avail_up - actual
	var found_dst: bool = false
	for r2: Dictionary in party_troops:
		if str(r2.get("id", "")) == to_id:
			r2["count"] = int(r2.get("count", 0)) + actual
			found_dst = true
			break
	if not found_dst:
		party_troops.append({ "id": to_id, "count": actual, "xp": 0, "ready_upgrade": 0 })
	black_banner_active = TroopTreeData.get_total_troop_count(party_troops)
	var dst_name: String = str(TroopTreeData.get_def(to_id).get("name", to_id))
	add_chronicle("Promoted %d warrior(s) to %s." % [actual, dst_name])
	AudioManager.play_sfx("wax-seal")
	state_changed.emit()
	return true

func recruit_prisoner(prisoner_id: String) -> bool:
	for i: int in range(party_prisoners.size() - 1, -1, -1):
		var pr: Dictionary = party_prisoners[i]
		if str(pr.get("id", "")) == prisoner_id and int(pr.get("count", 0)) > 0:
			pr["count"] = int(pr.get("count", 0)) - 1
			if int(pr["count"]) <= 0:
				party_prisoners.remove_at(i)
			var dst_id: String = prisoner_id if TroopTreeData.TROOP_DEFS.has(prisoner_id) else "garamov_levy"
			var merged: bool = false
			for r: Dictionary in party_troops:
				if str(r.get("id", "")) == dst_id:
					r["count"] = int(r.get("count", 0)) + 1
					merged = true
					break
			if not merged:
				party_troops.append({ "id": dst_id, "count": 1, "xp": 0, "ready_upgrade": 0 })
			black_banner_active = TroopTreeData.get_total_troop_count(party_troops)
			party_morale = maxi(50, party_morale - 1)
			add_chronicle("Recruited 1 sworn captive into the Black Banner roster.")
			state_changed.emit()
			return true
	return false

func ransom_prisoner(prisoner_id: String) -> int:
	for i: int in range(party_prisoners.size() - 1, -1, -1):
		var pr: Dictionary = party_prisoners[i]
		if str(pr.get("id", "")) == prisoner_id and int(pr.get("count", 0)) > 0:
			var cnt: int = int(pr.get("count", 0))
			var payout: int = cnt * int(pr.get("ransom_sm", 70))
			treasury_sm += payout
			party_prisoners.remove_at(i)
			add_chronicle("Ransomed %d captive(s) (%s) for +%d SM." % [cnt, str(pr.get("name", prisoner_id)), payout])
			AudioManager.play_sfx("wax-seal")
			state_changed.emit()
			return payout
	return 0

func apply_battle_outcome(victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int) -> void:
	if party_troops.is_empty():
		party_troops = TroopTreeData.create_default_black_banner_roster()
	# Deduct real casualties across roster rows cleanly
	var rem_loss: int = maxi(0, friendly_losses)
	for r: Dictionary in party_troops:
		if rem_loss <= 0:
			break
		var c: int = int(r.get("count", 0))
		if c > 4:
			var take: int = mini(rem_loss, c - 4)
			r["count"] = c - take
			r["ready_upgrade"] = mini(int(r.get("ready_upgrade", 0)), int(r["count"]))
			rem_loss -= take
	black_banner_active = maxi(40, TroopTreeData.get_total_troop_count(party_troops))

	var loot_sm: int = 0
	var xp_gained: int = 0
	var pris_cap: int = 0
	var ready_added: int = 0
	if victory:
		loot_sm = 1200 + enemy_losses * 45
		xp_gained = 160 + enemy_losses * 28
		pris_cap = clampi(int(enemy_losses / 3) + 1, 1, 5)
		treasury_sm += loot_sm
		party_morale = mini(100, party_morale + 3)
		# Grant XP & mark upgradeable troops ready for promotion
		for r2: Dictionary in party_troops:
			var tdef: Dictionary = TroopTreeData.get_def(str(r2.get("id", "")))
			var ups: Array = tdef.get("upgrades", []) as Array
			if not ups.is_empty() and int(r2.get("count", 0)) > 0:
				var add_r: int = mini(2, int(r2.get("count", 0)) - int(r2.get("ready_upgrade", 0)))
				if add_r > 0:
					r2["ready_upgrade"] = int(r2.get("ready_upgrade", 0)) + add_r
					ready_added += add_r
		# Add captured prisoners to baggage train
		var p_id: String = "steppe_nomad" if enemy_name.to_lower().contains("steppe") else "ashen_conscript"
		var merged_p: bool = false
		for pr: Dictionary in party_prisoners:
			if str(pr.get("id", "")) == p_id:
				pr["count"] = int(pr.get("count", 0)) + pris_cap
				merged_p = true
				break
		if not merged_p:
			party_prisoners.append({ "id": p_id, "name": "%s Captive" % enemy_name.substr(0, 22), "count": pris_cap, "ransom_sm": 80 })
		add_chronicle("VICTORY against %s! +%d SM spoils · +%d Troop XP (%d ready to promote) · %d prisoners captured." % [enemy_name, loot_sm, xp_gained, ready_added, pris_cap])
	else:
		party_morale = maxi(45, party_morale - 4)
		add_chronicle("Tactical withdrawal against %s. Friendly casualties: %d. Vanguard regroups at Blackthorne Keep." % [enemy_name, friendly_losses])
	last_battle_spoils = { "loot_sm": loot_sm, "xp_gained": xp_gained, "prisoners": pris_cap, "ready_upgrade": ready_added }
	state_changed.emit()

func get_campaign_calendar_date() -> Dictionary:
	## Relative display derived from the live DynastyManager contract; no absolute historical date is assigned.
	var spec: Dictionary = Vault.civilization_atlas.get("calendar", {}) as Dictionary
	var days_per_year: int = maxi(1, int(spec.get("daysPerYear", 365)))
	var days_per_season: int = maxi(1, int(spec.get("daysPerSeason", 91)))
	var months: Array = spec.get("months", []) as Array
	var month_lengths: Array = spec.get("monthLengths", []) as Array
	var seasons: Array = spec.get("seasons", []) as Array
	var elapsed: int = maxi(0, campaign_day - 1)
	var year: int = int(elapsed / days_per_year) + 1
	var day_of_year: int = elapsed % days_per_year
	var remaining_days: int = day_of_year
	var month_index: int = -1
	var month_day: int = 1
	for index: int in range(mini(months.size(), month_lengths.size())):
		var month_length: int = maxi(1, int(month_lengths[index]))
		if remaining_days < month_length:
			month_index = index
			month_day = remaining_days + 1
			break
		remaining_days -= month_length
	var month_name: String = str(months[month_index]) if month_index >= 0 else str(spec.get("intercalaryDay", "Crownrest"))
	var season_index: int = mini(int(day_of_year / days_per_season), seasons.size() - 1)
	var season_name: String = str(seasons[season_index]) if day_of_year < days_per_season * seasons.size() and season_index >= 0 else str(spec.get("intercalaryDay", "Crownrest"))
	return {
		"era": str(spec.get("abbreviation", "CR")),
		"year": year,
		"month": month_name,
		"month_index": month_index,
		"day": month_day,
		"day_of_year": day_of_year + 1,
		"days_per_year": days_per_year,
		"season": season_name,
		"is_intercalary": month_index < 0
	}

func get_campaign_calendar_label() -> String:
	var date: Dictionary = get_campaign_calendar_date()
	return "%s %d · %s %d" % [
		str(date.get("era", "CR")),
		int(date.get("year", 1)),
		str(date.get("month", "Redleaf")),
		int(date.get("day", 1))
	]

func add_chronicle(entry: String) -> void:
	chronicle.push_front("Day %d · %02d:00 — %s" % [campaign_day, hour_of_day, entry])
	if chronicle.size() > 1000:
		chronicle.resize(1000)
	chronicle_logged.emit(entry)

func generate_offline_parley_reply(character: Dictionary, player_line: String, topic_key: String = "") -> String:
	if polity_relations.is_empty():
		_init_strategy_state()
	var cid: String = str(character.get("id", ""))
	var cname: String = str(character.get("name", "Councilor")).strip_edges()
	var role_raw: String = str(character.get("title", character.get("role", "House Officer"))).strip_edges()
	var role: String = role_raw.replace("_", " ").capitalize() if not role_raw.contains(" ") else role_raw
	var polity_id: String = str(character.get("polityId", "garamov_domain"))
	var trust: int = get_character_trust(cid)
	var q: String = player_line.strip_edges().to_lower()
	var key: String = topic_key.strip_edges().to_lower()

	if cid in ["darius_varkhan", "roderic_vael"] and (key == "iron_trinity" or q.contains("iron trinity") or q.contains("road mandate") or q.contains("rivalry")):
		return _iron_trinity_parley_reply(cid)

	if cid in ["aurelian_ix", "halric_sorne"] and (key == "sanctuary_cold_war" or q.contains("where was god") or q.contains("sanctuary") or q.contains("field names ledger")):
		return _sanctuary_cold_war_parley_reply(cid)
	if cid in ["maelin_thornhart", "othmar_veyrmark", "aurelian_ix"] and (key == "three_seal_crisis" or q.contains("three-seal crisis") or q.contains("three seal guarantee")):
		return _three_seal_crisis_parley_reply(cid)
	if cid == "odran_voss" and (key == "odran_nhal_rivalry" or q.contains("severic nhal") or q.contains("same source twice") or q.contains("ledger war")):
		return _odran_nhal_parley_reply()
	if cid in ["kerran_vale", "odran_voss", "serella_garamov"] and (
		key in ["custody_rivalry", "unobserved_handover"] or
		q.contains("unobserved handover") or q.contains("kerran vale") or
		q.contains("the iron writ") or q.contains("field names ledger") or
		q.contains("erased compact") or q.contains("dormant succession writ") or
		q.contains("why do you support odran") or q.contains("support odran")
	):
		return _custody_rivalry_parley_reply(cid, q)
	if cid in ["mahir_qadren", "lucien_veyne", "corvin_garamov", "tristan_valehart", "isolde_fenwick", "mathias_wrenford", "seraphine_varkhan", "nadir_varkhan", "orren_thornhart", "corin_avarenne", "beatrice_fenwick", "ysoria_vale", "nella_reed", "rhela_taryn"] and (key == "black_stair_rivalry" or q.contains("black stair") or q.contains("greybridge") or q.contains("ashen stair") or q.contains("frostgate") or q.contains("the sword that reads")):
		return _black_stair_rivalry_parley_reply(cid)
	if cid in ["aliya_jamiyeva", "serella_garamov"] and (key == "eighth_measure" or q.contains("the eighth measure") or q.contains("recipient receipt") or q.contains("hamlet provision")):
		return _eighth_measure_parley_reply(cid)
	if cid in ["aliya_jamiyeva", "eldar_garamov", "mara_venn"] and (key == "aliya_salt_mire" or q.contains("salt-mire") or q.contains("salt mire") or q.contains("red ford") or q.contains("red-ford") or q.contains("custody extract")):
		return _aliya_salt_mire_parley_reply(cid)
	if cid in ["isolde_valemont", "maerwynn_solmere"] and (key in ["valedorn_rivalry", "valedorn_succession"] or q.contains("the lion and the ledger war") or q.contains("rivalry") or q.contains("elder-line") or q.contains("solmere") or q.contains("maerwynn") or q.contains("isolde") or q.contains("valedorn")):
		return _valedorn_rivalry_parley_reply(cid)
	if cid in ["hakon_strom", "elsbeth_goldmere", "ysra_hald", "talia_ordel", "mina_pell", "verena_bargewell", "jorin_vass"] and (key == "four_ledgers" or q.contains("four ledgers") or q.contains("black certificate") or q.contains("grain blockade") or q.contains("iron boom") or q.contains("goldmere warrant")):
		return _four_ledgers_parley_reply(cid)

	if ["seraphine_ashford", "amara_garam", "odran_voss", "zarek_shivergaol", "corvin_garamov", "torren_reed", "sela_fen"].has(cid) and (key == "six_character_cycle" or q.contains("winter ledger") or q.contains("bitterglass warden") or q.contains("crowglass patrol") or q.contains("the iron hoof")):
		return _six_character_cycle_parley_reply(cid)
	if ["bastian_harrow", "evelyne_marcell", "gareth_blackthorn", "halric_voss", "brenna_wolfwalker", "aldous_barrowman", "roland_ashcombe", "tristan_valehart"].has(cid) and (key == "winter_broken_measures" or q.contains("winter of broken measures") or q.contains("damp hay") or q.contains("usable grain") or q.contains("whitebarrow restitution")):
		return _winter_broken_measures_parley_reply(cid)
	if cid == "cassian_garamov" and (key == "cassian_inquiry" or q.contains("severic") or q.contains("veiled court") or q.contains("promissory") or q.contains("4,200") or q.contains("surety") or q.contains("secret debt")):
		return _cassian_inquiry_parley_reply()
	if key == "household_story":
		match cid:
			"beatrice_fenwick": return "Beatrice checks the seating plan once more: \"Precedence should make a guest's place clear, not make a lesser guest feel lesser. If the order is wrong, I will correct it openly rather than disguise the error.\""
			"ysoria_vale": return "Ysoria closes the book with one finger marking the page: \"A line of poetry may change the temperature of a room. It cannot authenticate a charter or make a promise on behalf of the House.\""
			"nella_reed": return "Nella notices the loosened glove seam before the receiving bell: \"I can mend what is in my hands and ask for the minutes I need. I cannot make a physician's decision or change the order of the reception.\""
	if key == "academy_lesson":
		match cid:
			"edran_thalen": return "Edran sets the examination board flat: \"Eleven strong marks do not erase the twelfth. An honest weakness can be taught; a false pass only conceals it.\""
			"darian_garamov": return "Darian glances at the blunted practice sword: \"I won the points. I did not become Garrick Vane, and I know the difference. Show me the part of my footwork that still fails.\""

	if cid == "eldar_garamov":
		if q.is_empty() and key.is_empty():
			return "\"Honour without vanity. Strength without arrogance. Loyalty without blindness.\" Grand Duke Eldar Garamov reviews the 565-kilometer frontier ledger (Watch Readiness %d%% · Academy Tier %d) with unhurried precision." % [
				watch_station_readiness, academy_training_level
			]
		return "Grand Duke Eldar Garamov weighs the matter in quiet command: \"Every writ along our 565 km frontier is answered by steel, grain, and lawful seal—not rumor.\""

	var tone_phrase: String = "with steadfast loyalty" if trust >= 80 else ("with measured respect" if trust >= 50 else "with guarded caution")
	var rel: Dictionary = polity_relations.get(polity_id, {}) as Dictionary
	var treaties: Array = rel.get("treaties", []) as Array
	var treaty_summary: String = ""
	if not treaties.is_empty():
		var labels: Array[String] = []
		for t_var: Variant in treaties:
			var tspec: Dictionary = strategy_engine.get_treaty_spec(str(t_var))
			labels.append(str(tspec.get("label", str(t_var))))
		treaty_summary = " Our sealed %s with %s remains in force." % [", ".join(labels), Vault.get_polity_name(polity_id)]

	# Clean complete-sentence helper (never dumps raw [Archive — ...] or cuts off mid-word!)
	var epistemic: Dictionary = get_character_epistemic(cid)
	var facts: Array = epistemic.get("facts", []) as Array
	var beliefs: Array = epistemic.get("beliefs", []) as Array

	# Clean opening audience greeting (distinct sovereign voice for foreign monarchs & leaders — zero generic winter-grain copy-paste!)
	if q.is_empty() and key.is_empty():
		var clean_quote: String = _sanitize_complete_sentence(str(character.get("quote", "")))
		if not clean_quote.is_empty():
			return "%s inclines their head %s in the candlelight:\n\"%s\"" % [
				cname, tone_phrase, clean_quote
			]
		var pname_open: String = Vault.get_polity_name(polity_id)
		if cid.contains("darius") or cid.contains("varkhan") or polity_id == "ashen":
			return "%s regards Blackthorne's envoy from the iron throne of Aurevannis %s:\n\"The Ashen Empire measures northern dukes by frontier steel and treaties kept in ink—not courtly flatteries, Grand Duke Garamov.\"" % [cname, tone_phrase]
		elif polity_id == "valedorn":
			return "%s speaks from the vacant shadow of Valedorn's High Throne %s:\n\"With King Aldric III gone, every Elector seal carries the weight of succession. Speak plainly of what House Garamov intends.\"" % [cname, tone_phrase]
		elif polity_id == "garam":
			return "%s greets you %s beneath the pine-and-iron banners of Rimegard:\n\"Garam watches the northern passes closely this late autumn; open roads and kept oaths bind our two houses.\"" % [cname, tone_phrase]
		elif polity_id == "khagan" or polity_id.contains("steppe"):
			return "%s receives your dispatch %s from the eastern steppe roads:\n\"Caravans between Altai-Bazar and the western marches prize certainty over crowns. Name the compact you propose.\"" % [cname, tone_phrase]
		elif polity_id != "garamov_domain":
			return "%s meets your envoy %s on behalf of %s:\n\"Word of Blackthorne's closed frontier travels far. State the writ %s should weigh before winter seals the roads.\"" % [cname, tone_phrase, pname_open, pname_open]
		var raw_open: String = str(beliefs[0]) if not beliefs.is_empty() else (str(facts[0]) if not facts.is_empty() else "The candlelit chamber is yours, Your Sovereign Highness. Name the writ or ledger you wish examined.")
		return "%s greets you %s:\n\"%s\"" % [
			cname, tone_phrase, _sanitize_complete_sentence(raw_open)
		]

	# Explicit topic-chip routing (guarantees zero duplicate replies across distinct chips)
	if key == "jurisdiction":
		var office_scope: String = get_character_jurisdiction(cid)
		if office_scope.is_empty():
			return "%s states that the current record grants no additional authority beyond the registered office." % cname
		return "%s states the boundary plainly: %s" % [cname, office_scope]
	if key == "winter_grain" or q.contains("grain") or q.contains("winter") or q.contains("supply") or q.contains("convoy"):
		return "%s sets a hand on the granary tally %s: \"Blackthorne vaults currently hold %s tonnes of winter grain against %s, while Goldmere convoys remain guarded along the southern road.%s\"" % [
			cname, tone_phrase, UITokens.format_int(winter_grain_t), season, treaty_summary
		] + _winter_ledger_parley_note(cid)
	if key == "high_throne" or q.contains("elector") or q.contains("throne") or q.contains("valedorn") or q.contains("crown"):
		return "%s answers %s before Eldar's stature: \"Four of the Seven Electors are required by imperial law; House Garamov holds %d pledged seals today.%s Valedorn watches whether we bring lawful order rather than usurpation.\"" % [
			cname, tone_phrase, electors_pledged, treaty_summary
		]
	if key == "deep_reach" or q.contains("deep reach") or q.contains("korvin") or q.contains("tunnel") or q.contains("strata"):
		return "%s lowers their voice %s: \"Master Engineer Korvin Varga keeps all five engineering strata disciplined and lawful under your writ—zero registered entrances inside our surveyed Domain, and Widow's Notch stays sealed stone.\"" % [
			cname, tone_phrase
		]
	if key == "black_banner" or q.contains("banner") or q.contains("readiness") or q.contains("watch") or q.contains("frontier") or q.contains("war") or q.contains("army"):
		return "%s meets Eldar's gaze %s: \"%d sworn men of the central Black Banner cadre stand ready at arms (%d sworn across the Domain), reinforced by %d Wardens across 31 watch stations at %d%% readiness and Blackthorne Academy Tier %d.\"" % [
			cname, tone_phrase, black_banner_active, black_banner_sworn, domain_wardens, watch_station_readiness, academy_training_level
		]
	if q.contains("treaty") or q.contains("compact") or q.contains("diploma") or q.contains("trade") or q.contains("ashen") or q.contains("aurevannis"):
		var stance_txt: String = str(rel.get("stance", "Neutral"))
		return "%s speaks %s: \"%s currently stands %s toward Blackthorne while Aurevannis presses its own winter designs across the southern marches.%s\"" % [
			cname, tone_phrase, Vault.get_polity_name(polity_id), stance_txt, treaty_summary
		]
	if q.contains("academy") or q.contains("thalen") or q.contains("drill"):
		return "%s answers %s: \"Blackthorne Academy stands at Tier %d under Master Edran Thalen (%d cadets drilled), forging disciplined officers for our 565 km frontier.\"" % [
			cname, tone_phrase, academy_training_level, strategy_engine.academy_cadets_trained
		]
	var q_clean: String = q.replace("!", "").replace("?", "").replace(".", "").replace(",", "").strip_edges()
	var is_greeting: bool = (
		q_clean == "hi" or q_clean == "hii" or q_clean == "hiii" or q_clean == "hey" or q_clean == "heyy"
		or q_clean == "hello" or q_clean == "hail" or q_clean == "greetings"
		or q_clean.begins_with("hi ") or q_clean.begins_with("hey ") or q_clean.begins_with("hello ")
		or q_clean.begins_with("hail ") or q_clean.begins_with("greetings ")
		or q_clean.contains("good morning") or q_clean.contains("good morrow") or q_clean.contains("good evening")
	)
	if is_greeting:
		return "%s bows %s: \"Dawn Watch upon you, Your Sovereign Highness. The hour stands at %02d:00 on Day %d of %s—speak your command for Blackthorne Keep and it shall be carried out.\"" % [
			cname, tone_phrase, hour_of_day, campaign_day, season
		]

	# Distinct in-character clarification for unrecognized / garbled free-text input (never echoes generic grain bio!)
	return "%s inclines their head %s over the parchment ledger: \"Your meaning on '%s' is unclear, Your Sovereign Highness—ask of winter grain, the Seven Electors, the Black Banner, treaties, or Korvin Varga's Deep Reach.\"" % [
		cname, tone_phrase, player_line.strip_edges().substr(0, 42)
	]


func _custody_rivalry_parley_reply(character_id: String, question: String) -> String:
	if character_id == "kerran_vale":
		if question.contains("field names") or question.contains("elira"):
			return "The Field Names fragment may be examined for its surviving entries, material condition and comparison with independent records. Its missing pages cannot be reconstructed by confidence, and a custody gap is not proof that the contents are false."
		if question.contains("compact") or question.contains("erased clause"):
			return "Scraping shows that writing was removed; it does not restore every missing word or establish which version was sealed. I can record the copy, the physical marks and the handovers actually observed. I will not certify the interval no witness saw."
		if question.contains("succession") or question.contains("writ"):
			return "While King Aldric lives, a contingency writ is not an active succession claim. I can record its receipt, seal and observed custody. I cannot certify an earlier handover that nobody witnessed, and the gap is not proof of forgery or guilt."
		if question.contains("private copy"):
			return "A copy does not acquire an original's authority because it is useful. Bring the item through a recorded submission and I can state what is observable from that point. I will not claim an earlier custody history I did not witness."
		return "I will certify what I observed: the item received, its condition, the seal present and each handover witnessed. The unobserved interval stays unobserved. I record it in the unresolved-custody schedule within my existing docket; it is not proof of forgery, treason or guilt."
	if character_id == "odran_voss":
		if question.contains("field names") or question.contains("elira"):
			return "The Field Names fragment is incomplete. I can explain what the surviving entries record and what they do not establish. I will not identify the human source or reconstruct a route from details that could expose that person; independent corroboration remains necessary."
		if question.contains("compact") or question.contains("erased clause"):
			return "The scraped Compact clause can be compared by its surviving text, material, folds, ruling and copies. A transcript may preserve a genuine phrase without proving which wording was sealed. Repeating one account through another copy does not create corroboration."
		if question.contains("succession") or question.contains("writ"):
			return "Aldric still holds the throne in the period you are asking about. These are dormant contingency papers, not an active succession case. I can assess provenance and source reliability; I cannot give a court's legal ruling or expose a protected source."
		return "I protect sources from unnecessary exposure, not evidence from scrutiny. I separate what is known, inferred and unresolved. Serella has supported that boundary openly and helped make restricted comparison possible; her support does not turn an unobserved handover into a witnessed one."
	if question.contains("field names") or question.contains("elira"):
		return "My mother's Field Names Ledger survives only in fragments. I will help compare what falls within my lawful register remit, but I will not call an incomplete record a complete proof or ask Odran to expose a source merely to make the room more comfortable."
	if question.contains("compact") or question.contains("erased clause"):
		return "The Compact copy deserves examination, not reverence. I support Odran's refusal to expose a protected source, and I support Kerran's right to state exactly what he did not observe. Neither position makes the scraped wording complete."
	return "I support Odran openly. I have made clerical time and a restricted comparison room available through the offices responsible for them, and I have asked the proper security officers to assess any protection needed. I do not command their guards or authorize treasury spending. I will not enter an unverified claim in the Dynastic Register."


func _iron_trinity_parley_reply(character_id: String) -> String:
	var response: String = str(rivalry_state.get("response", ""))
	if character_id == "darius_varkhan":
		match response:
			"joint_inquiry":
				return "Darius studies the sealed road file: \"You have ordered the records preserved. Good. A review must answer a question, not become a permanent veto over every movement the Empire is required to make.\""
			"secure_frontier":
				return "Darius regards the watch report without surprise: \"You have strengthened your boundary. That is your right; it does not settle the authority required for a common road.\""
			"compact_refusal":
				return "Darius closes the copy of the Compact: \"You have refused both articles. The Empire will record the refusal and measure the next request against the same boundary.\""
		return "Darius keeps one hand on the movement schedule: \"The road still requires an answer. I will not call an unverified accusation evidence, nor call a closed route an open one.\""
	if response == "joint_inquiry":
		return "Roderic taps the sealed copy: \"A hearing is useful only if the centre answers the same questions as every local commander: who pays, who inspects, who may challenge the order and when the authority expires.\""
	if response == "secure_frontier":
		return "Roderic studies the watch rotation: \"A guarded road is harder to seize, but a line of sentries is not a settlement. The command question remains.\""
	if response == "compact_refusal":
		return "Roderic looks at the returned articles: \"You have made your refusal public. Now the Compact must show how it protects the people who still depend on that road.\""
	return "Roderic places the draft order flat: \"The road cannot be governed by two contradictory commands. Show me the authority, the funding and the expiry clause.\""

func _odran_nhal_parley_reply() -> String:
	var response: String = str(rivalry_state.get("odran_nhal_response", ""))
	match response:
		"sealed_audit":
			return "Odran keeps one finger on the sealed comparison: \"We paid to compare originals and custody, not to purchase a name. The reports may share an origin. Until an independent source is established, I will not call repetition corroboration.\""
		"court_review":
			return "Odran folds the referral copy along its old crease: \"The custody question belongs before the competent court. My office can preserve provenance and assess sources; it cannot turn an intelligence report into a judgment.\""
		"hold_provisional":
			return "Odran leaves the two reports separate: \"The warning remains provisional. Delay has a cost, but an accusation made from one voice repeated twice can cost an innocent person far more.\""
	return "Odran studies the damp edge of the carrier copy: \"Nhal and I have tested each other's methods for more than a decade. He divides obligations and information; I follow provenance until the separate records either meet or fail to meet. I have outmanoeuvred him in direct evidentiary contests, but a warning is not a verdict and I will not name a source without proof.\""

func _black_stair_followup_parley_reply(char_id: String) -> String:
	match char_id:
		"corvin_garamov":
			return "Corvin keeps the two creditor files separate: \"Pell's paper must prove its own principal and terms. Nhal's assignment must prove its own chain. Do not place either beside my family history and call the arrangement settled.\""
		"tristan_valehart":
			return "Tristan leaves the unsaddled bridle on its peg: \"I taught Eldar to judge a seat and discipline a blade when he was young; I will still inspect hoof, shoe, feed and rest before I name a mount fit. Harlan's Banner transport is not my private stable, and a list cannot make a tired animal sound.\""
		"isolde_fenwick":
			return "Isolde rinses her hands before answering: \"The Red Thaw camp fever taught me what careful observation can do; it did not teach me that every later fever is the same. My register is for the household. A case that needs the Banner infirmary goes to Elowen's established care. I can describe what I observed; I cannot promise the patient's course.\""
		"mathias_wrenford":
			return "Mathias closes the service roll without covering the correction: \"When Arveth II's governor fled, I kept the original service rolls rather than making the departures disappear. I can show the hours, the overlap and the missing entry. Garran decides the assignment. Ysabet decides the expenditure. My signature does neither.\""
		"seraphine_varkhan":
			return "Seraphine turns the map face down: \"A crown can demand an answer. It must still name the purse, the transport and the obligation that will wait while the answer is carried out.\""
		"nadir_varkhan":
			return "Nadir keeps the mandate beside the engineer's note: \"The order says open. It does not define whether the word means a courier, a pack train or a siege wagon. I will not pretend those loads are interchangeable.\""
		"orren_thornhart":
			return "Orren taps the muster roll once: \"A man cannot drive a cart and stand in the line at the same moment. Put the duty beside the name before you count him twice.\""
		"corin_avarenne":
			return "Corin studies the wet edge of the pass drawing: \"Drainage first. Then the retaining face, then the turning room. A road that survives one inspection may still fail under another season's water.\""
		"beatrice_fenwick":
			return "Beatrice sets the seating plan aside: \"Precedence is my office. I can identify the hours a request would consume; Garran must assign the work and Ysabet must approve its cost. Gratitude is not a wage.\""
		"ysoria_vale":
			return "Ysoria leaves one finger beside the altered phrase: \"The second copy says 'may enter'; the first says 'may request entry'. I can tell you what changed. I cannot make either sentence a writ.\""
		"nella_reed":
			return "Nella turns the glove so the split seam can be seen: \"This needs mending before the next cold ride. It tells me about this glove, not the whole store, and not a patient's wound.\""
		"rhela_taryn":
			return "Rhela keeps the landing petition open: \"A custom belongs to the people who can describe how they use it and to the authority that can hear them. Do not carry my Troutmarket mandate across a border and call it jurisdiction.\""
	return "The Black Stair reports must be read by their own source, location, date and authority. No character can make a physical limit disappear by naming it a political inconvenience."

func _black_stair_rivalry_parley_reply(char_id: String) -> String:
	var stage: int = int(black_stair_rivalry.get("stage", 0))
	var pending: int = int(black_stair_rivalry.get("pending_stage", -1))
	var dialogue_stage: int = pending if pending >= 0 else stage - 1
	var mentor_disclosed: bool = bool(black_stair_rivalry.get("mentor_disclosed", false))
	if dialogue_stage >= 6:
		return _black_stair_followup_parley_reply(char_id)
	if char_id == "mahir_qadren":
		match dialogue_stage:
			0:
				return "Mahir studies the Greybridge plan without looking up: \"The bridge's condition is a measurement. Its lawful use is a separate decision. I will not pretend one proves the other.\""
			1:
				return "Mahir turns the carrier schedule over: \"A charter can permit a journey. It cannot put grain in a cart or fodder in a stable. Count what has arrived, not what was promised.\""
			2:
				return "Mahir keeps the opening estimate beside the current tally: \"Sixteen weeks was a relation between a stock and an issue rate. It was never a guarantee that either would remain unchanged.\""
			3:
				return "Mahir marks the margin of the legal note: \"Veyne has learned to find the authority a clause does not grant. I would rather test the reasoning than attack the hand that taught it.\""
			4:
				return "Mahir leaves the district column visible: \"I have added the households, mills and carriers to the model. The figures are clearer. They have not told me which burden is just.\""
			5:
				return "Mahir closes the movement schedule: \"An unopened gate is not a defeated army. It is a decision whose cost has not disappeared.\""
		return "Mahir Qadren speaks without triumph: \"My calculations describe what an operation may achieve under stated conditions. They do not make those conditions permanent, or the people beneath them expendable.\""
	if mentor_disclosed and dialogue_stage >= 3:
		return "Lucien Veyne answers quietly: \"Vane Garamov taught me Compact jurisprudence, evidence standards and High Court procedure during the restoration. I have never claimed that his instruction gives me authority. It taught me to ask what the record actually permits.\""
	match dialogue_stage:
		0:
			return "Lucien places the bridge report beside the gate register: \"The structure may bear a load. The law may permit a crossing. Neither conclusion supplies the other.\""
		1:
			return "Lucien taps the separate manifests: \"A passenger, a cargo and an armed formation do not become the same thing because they share a road. Nor does a merchant's promise become received stock.\""
		2:
			return "Lucien checks the current granary tally: \"The opening sixteen-week forecast is not today's reserve. We must distinguish physical stock, earmarked obligations, issue and delivery.\""
		3:
			return "Lucien closes the private note: \"A useful lesson does not become public authority because an opponent recognises its quality. Judge the argument; do not turn a private history into leverage.\""
		4:
			return "Lucien sets the civilian-cost account beside Mahir's model: \"His arithmetic may be sound. The question is whether the people carrying its cost were allowed to appear in the calculation.\""
		5:
			return "Lucien rests a finger on the draft writ: \"The gate may be opened under a named, expiring permission. That is not an invitation to an army, nor a permanent right.\""
	return "Lucien Veyne keeps the private note closed: \"We can discuss the strategy and its costs. My private history is not a public premise.\""

func _eighth_measure_parley_reply(char_id: String) -> String:
	var status: String = str(eighth_measure.get("status", "not_started"))
	var released: int = int(eighth_measure.get("released_tonnes", 0))
	if char_id == "aliya_jamiyeva":
		match status:
			"recipient_acknowledged":
				return "Aliya closes the civil return: \"The signed acknowledgement covers the single %d-tonne release. It does not tell me that every household's winter need is met, and I will not pretend otherwise.\"" % released
			"dispatched_unverified", "suspended_pending_receipt":
				return "Aliya keeps the next warrant unsigned: \"The %d tonnes left the shared reserve under a capped civil order. Until the recipient's acknowledgement returns, there will be no second release against the same account.\"" % released
			"counted_no_release", "recount_ordered":
				return "Aliya sets the petition beside the count: \"We know what was measured at the store. We do not yet know what reached the households. Those are different questions, and both matter.\""
			"held_pending_source", "source_review_requested":
				return "Aliya leaves the petition open: \"No grain was issued and no need was dismissed. I asked for the original period and receiving record because a civil promise must be deliverable.\""
		return "Aliya rests her hand on the provision docket: \"A reserve total is not a household's remaining days. I can issue a bounded civil warrant; I cannot turn a forecast or a dispatch copy into a receipt.\""
	if char_id == "serella_garamov":
		match status:
			"recipient_acknowledged":
				return "Serella places the signed copy beside the original docket: \"The recipient acknowledged the one %d-tonne load. I have entered that receipt and no wider conclusion. A household's full winter need remains a civil question, not an archival inference.\"" % released
			"dispatched_unverified", "suspended_pending_receipt":
				return "Serella keeps the line open: \"The record proves that %d tonnes were dispatched. It does not yet prove delivery. I can preserve the distinction without judging Aliya's decision to issue the warrant.\"" % released
			"counted_no_release", "recount_ordered":
				return "Serella turns the witnessed tally toward you: \"The count is evidence of what stood in the store at inspection. It cannot speak for the receiving table or for the cause of an earlier variance.\""
			"held_pending_source", "source_review_requested":
				return "Serella leaves the register unclosed: \"The source is still missing. I will preserve the provisional entry, not fill its blank with suspicion or a convenient explanation.\""
	return "Serella closes the Dynastic Register: \"The record will say exactly what was received, counted, dispatched and acknowledged. None of those verbs will be substituted for another.\""

func _sanctuary_cold_war_parley_reply(char_id: String) -> String:
	var opening: String = str(sanctuary_cold_war.get("opening_choice", ""))
	var intervention: String = str(sanctuary_cold_war.get("intervention_choice", ""))
	var final_choice: String = str(sanctuary_cold_war.get("final_choice", ""))
	var status: String = str(sanctuary_cold_war.get("status", "not_started"))
	if char_id == "aurelian_ix":
		var sanctuary_line: String = "Aurelian keeps his answer measured: \"A sanctuary claim must rest on the room's actual charter. Shelter does not make a damaged document true, and a Court notice does not by itself confer a right to seize a guest.\""
		match opening:
			"offer_voluntary_deposition":
				sanctuary_line = "Aurelian answers the proposed voluntary deposition without surrendering the sanctuary claim: \"A guest may speak freely if he chooses. A deposition offered without compulsion is not a surrender of ecclesiastical protection.\""
			"request_sanctuary_charter":
				sanctuary_line = "Aurelian's reply is exact: \"The Church's charter and the custodian's terms will be stated in their own words. Do not mistake a request for the record as proof that the claimant is guilty.\""
			"refer_to_independent_bench":
				sanctuary_line = "Aurelian accepts the distinction between the Court's jurisdictions: \"An independent bench may determine the reach of its own writ. It cannot decide what the Church believes, and the Church cannot dictate its finding.\""
		if intervention == "affirm_judicial_independence" and final_choice.is_empty():
			return sanctuary_line + " He adds, still cold: \"The sovereign has rightly refused to direct his Justiciar. That does not make Halric's question less painful to hear.\""
		if intervention == "acknowledge_aurelian_grief" and final_choice.is_empty():
			return sanctuary_line + " Aurelian acknowledges the courtesy but does not soften the point: \"Your note recognised my hurt. It did not answer the question, and I did not ask you to make Halric recant.\""
		if intervention == "leave_private_exchange_untouched" and final_choice.is_empty():
			return sanctuary_line + " Aurelian keeps to formal address: \"The private exchange remains unanswered by your office. I will not turn that silence into a vote or a threat.\""
		if final_choice == "maintain_formal_distance":
			return "Aurelian continues to answer official Church correspondence: \"The sanctuary question must be decided on its own authority. My personal disagreement with the First Justiciar is not a warrant against his Court.\""
		if final_choice == "courtesy_without_retraction":
			return "Aurelian receives the courtesy but remains wounded: \"A civil word is not a retraction. I remain a man of faith, and Halric remains a man with a question. We are not reconciled by good manners.\""
		if final_choice == "invite_conditional_audience":
			return "Aurelian has received the conditional invitation: \"I will consider an audience if our duties and journeys bring us to the same neutral place. I will not promise travel, a meeting or forgiveness by letter.\""
		return sanctuary_line + " Aurelian's anger is sincere, but he does not claim that a divine sign has answered anyone."
	var court_line: String = "Halric keeps the questions separate: \"The claimant's protection, the document's provenance, the Court's jurisdiction and any eventual remedy are four different matters. None proves the others.\""
	match opening:
		"offer_voluntary_deposition":
			court_line = "Halric accepts the limit of a voluntary process: \"The witness may refuse. I asked that testimony be preserved, not that a sanctuary door be broken.\""
		"request_sanctuary_charter":
			court_line = "Halric waits for the written terms: \"The charter may define protection. It cannot authenticate the Field Names fragment or establish the truth of the names within it.\""
		"refer_to_independent_bench":
			court_line = "Halric confirms the boundary: \"I will not decide a challenge to my own notice. The competent bench must establish jurisdiction before the Court claims any remedy.\""
	if intervention == "affirm_judicial_independence" and final_choice.is_empty():
		return court_line + " He remains exact: \"The sovereign did not direct my office. That is as it should be. My doubt is not a judicial finding, and my question is not evidence.\""
	if intervention == "acknowledge_aurelian_grief" and final_choice.is_empty():
		return court_line + " Halric does not retract the question: \"I can recognise that he was hurt without pretending I have found an answer. His anger is not proof that I meant to insult the dead.\""
	if intervention == "leave_private_exchange_untouched" and final_choice.is_empty():
		return court_line + " Halric keeps the exchange private: \"The sovereign did not make my question a matter of policy. I will not make it one either.\""
	if final_choice == "maintain_formal_distance":
		return "Halric continues to address Lumenhold through formal channels: \"Aurelian's faith is his own. The Court must still examine only what falls within its jurisdiction and what the evidence can support.\""
	if final_choice == "courtesy_without_retraction":
		return "Halric accepts the courtesy but not a required confession: \"I can be civil without withdrawing an honest question. I will not use it to decide the claimant's case.\""
	if final_choice == "invite_conditional_audience":
		return "Halric will consider a neutral audience only if the invitation is accepted and the journeys actually meet: \"A conversation is not a hearing, and neither is a promise of agreement.\""
	if status == "personal_cold_war":
		return "Halric's answer remains spare: \"I did not say their prayers were foolish. I asked where He was. I did not claim to know.\""
	return court_line + " He does not convert private doubt into an accusation, a verdict or a campaign against the Church."

func _valedorn_rivalry_parley_reply(char_id: String) -> String:
	var stage: int = int(valedorn_rivalry.get("stage", 0))
	var pending: int = int(valedorn_rivalry.get("pending_stage", -1))
	var dialogue_stage: int = pending if pending >= 0 else stage - 1
	if char_id == "isolde_valemont":
		match dialogue_stage:
			0:
				return "Queen Isolde keeps the toll receipt beside the maintenance roll: \"A right to collect is not proof that the road was maintained. I will not call a liability settled until the two accounts can be read together.\""
			1:
				return "Queen Isolde turns the revised market measure over in her hand: \"The standard may be sound and the notice still have failed. A correct conversion does not repay a merchant who was given the terms too late.\""
			2:
				return "Queen Isolde closes the payroll file: \"A sworn household total is not a muster in the field. A disputed receipt is not mutiny, and a verified claim is not yet a payment.\""
			3:
				return "Queen Isolde leaves the widow's petition open on the table: \"Her dower is not an Elector's pledge. The court must hear her as a rights-holder, not as a useful name in somebody else's argument.\""
			4:
				return "Queen Isolde marks five separate headings in the archive schedule: \"Custody, collation, authentication, legal effect and Recognition are not the same finding. Four of seven Electors are still required.\""
		return "Queen Isolde speaks with the measured restraint of an incumbent: \"The palace can keep its offices working. That does not make every royal record complete, or every constitutional question settled. Four of seven Electors are required for Recognition; the elder-line charter remains unresolved until the evidence and law are examined.\""
	if char_id == "maerwynn_solmere":
		match dialogue_stage:
			0:
				return "Lady Maerwynn Solmere studies the old grant without touching its seal: \"A claim is not strengthened by asking people to accept a paper they have not examined. Read the right beside the duty that accompanied it.\""
			1:
				return "Lady Maerwynn lays a conversion table beside an older contract: \"A measure written in a chamber does not tell a merchant what he will receive at the stall. Publish the terms before demanding obedience to them.\""
			2:
				return "Lady Maerwynn closes the pay book: \"My sworn total is not a parade-ground muster. Do not turn a disputed receipt into an accusation against men whose service you have not counted.\""
			3:
				return "Lady Maerwynn sets the creditor's offer aside: \"The widow's property is not an Elector's coin. She will speak for herself, whether her answer pleases the Crown or my House.\""
			4:
				return "Lady Maerwynn asks for the custody schedule: \"Three records are not three witnesses. Name the custodian of each, compare the language and return the originals before anyone announces a conclusion.\""
		return "Lady Maerwynn Solmere holds her copy by its unmarked edge: \"The elder-line claim must be examined, not dismissed and not declared proven for my convenience. Four of seven votes are required. I intend to make my case before them.\""
	return ""


func _four_ledgers_parley_reply(char_id: String) -> String:
	var stage: int = int(four_ledgers_state.get("stage", 0))
	var flow: int = int(four_ledgers_state.get("route_flow", 35))
	var status: String = str(four_ledgers_state.get("status", "manifest_disputed")).replace("_", " ")
	match char_id:
		"hakon_strom":
			if stage <= 1:
				return "High Admiral Hakon Strom keeps one finger on the harbour chart: \"A sea closed by every petty ruler is a sea owned by the strongest blockade. One certificate, one inspection standard, one authority that can enforce passage. Call it monopoly if you please; I call it the end of arbitrary closure.\""
			return "Hakon studies the recorded corridor flow (%d/100): \"A charter that cannot be enforced is a request. I will accept limits on Skeld's certificate only if no sovereign can close a route by whim.\"" % flow
		"elsbeth_goldmere":
			if stage <= 1:
				return "Countess Elsbeth of Goldmere checks the receiving weight against the warrant: \"A harvest forecast is not a store, and a seal is not a delivery. Skeld will not dictate where my grain may be sold while its admiral claims every waterway.\""
			return "Elsbeth closes the Goldmere writ book: \"The armistice ended the battle orders, not the claims. The current cargo is %s; no one will enter the Domain on the strength of a grain contract.\"" % status
		"ysra_hald":
			return "Sea-Empress Ysra Hald lays the pilot's original sounding beside the Admiralty chart: \"A raised boom can close a harbour. It cannot make a channel deep enough for a damaged hull, nor turn an unverified chart into a safe passage.\""
		"talia_ordel":
			return "Empress Talia Ordel taps the gauge column: \"A barge's declared draft, the river reading and the receiving weight are separate measures. The River Ledger will not certify a cargo merely because the toll was paid.\""
		"mina_pell":
			return "Mina Pell keeps the corrected manifest beside the original: \"I can show which copy changed. I cannot make a captain's receipt appear or certify cargo that has not been weighed.\""
		"verena_bargewell":
			return "Guildmistress Verena Bargewell turns the insurance clause toward you: \"A general-average claim is a claim to be examined, not a purse that opens itself. Name the sacrifice, the order and the receipt.\""
		"jorin_vass":
			return "River Marshal Jorin Vass points to the gauge mark: \"If the tide, draft and release hour do not agree, the barge waits. Delay costs money; a broken hull costs more.\""
	return "The four ledgers remain separate until their records can be reconciled."

func get_character_jurisdiction(char_id: String) -> String:
	match char_id:
		"garran_holt": return "Keep operations, civilian access, keys, household schedules and maintenance. Mathias keeps the service roll; Garran approves. No Banner, treasury, court or medical command."
		"mathias_wrenford": return "Service roll, attendance, shifts, handovers and requisitions. Records are not approvals; cannot command staff, certify stores or spend."
		"mistress_elowen": return "Banner institutional medicine, battlefield triage, evacuation and complex infirmary care. Isolde is Resident Physician for routine household care."
		"isolde_fenwick": return "House Garamov Resident Physician for routine, preventive and continuing household care. Elowen leads Banner institutional medicine and battlefield triage."
		"seraphine_ashford": return "Internal command of the heavy/shock cavalry company: discipline, preparation and tactical execution. Roderic commands the cavalry arm; Aldwin directs field deployment."
		"roderic_vale": return "Banner cavalry arm command and mounted readiness. Aldwin retains Field Marshal deployment; Seraphine commands her company internally."
		"ysabet_marlowe": return "House treasury, expenditure approval, allocations and reserves. Benedict executes individual Banner payroll inside one approved allocation."
		"benedict_crownhall": return "Verified Banner muster and individual payroll execution, receipts and arrears. Ysabet controls treasury allocation; no reallocation or household purchasing."
		"gareth_blackthorn": return "Individual practical Banner martial instruction, weapons proficiency, sparring and initial martial assessment. Aldwin owns collective field drills and formation readiness; Edran owns Academy curriculum and formal examinations."
		"edran_thalen": return "Academy curriculum, formal instruction, examinations and qualifications at Blackthorne Ward. Gareth runs practical Banner martial drills."
		"hadrik_stonehand": return "Specialist forge fabrication, manufacture and metal repair. Corvin controls central armory custody, inspection, issue and serviceability records."
		"corvin_steelwright": return "Banner armory inventory, custody, issue, return and serviceability. Hadrik does forge work; there is one 40-person armoury/repair allocation."
		"cedric_ravenshield": return "Senior command continuity and lawful second-in-command delegation. Aldwin remains Field Marshal; Cedric does not displace him or Eldar."
		"aldwin_crowe": return "Field Marshal responsible for Banner field formations, collective unit drills, muster readiness and deployment within Eldar's mission. Gareth owns individual martial instruction; Cedric preserves senior command continuity."
		"alistair_penrose": return "Authentication, seals and authorized House instruments. Serella verifies dynastic facts; Lucien advises political terms."
		"serella_garamov": return "Dynastic Register, lineage and succession evidence. Alistair authenticates formal seals; Lucien advises on political terms."
		"lucien_veyne": return "Strategic synthesis, political assessment and negotiated terms. Odran owns human-source operations and counterintelligence; Torren owns field scouting and physical courier escort. Lucien does not run either collection group."
		"odran_voss": return "Human-source collection, informant reliability, source protection, authentication of source provenance and message chains, and operational counterintelligence; not physical courier escort. Torren owns field scouts, physical route security and courier escort; Lucien analyses reports strategically."
		"torren_reed": return "Field scouts, direct observation of terrain, routes, tracks and visible movement, plus physical route security and courier escort. Odran authenticates source provenance and handles informants; Lucien synthesizes reports."
		"garrick_morn": return "Banner offence investigation, military evidence and custody. Halric independently adjudicates High Court matters."
		"halric_sorne": return "Independent High Court jurisdiction, admissibility, findings and remedies. Garrick investigates Banner offences; Halric does not direct that investigation."
		"hugh_fenmere": return "Rural estates, tenants, rents, crops and harvests. Ysabet reviews revenue; Garran coordinates household deliveries. Hugh does not run private stables."
		"tristan_valehart": return "House Garamov private stables, riding mounts, breeding and equine care. Harlan handles Banner campaign transport; Tristan does not command cavalry."
		"beatrice_fenwick": return "Formal household protocol: precedence, introductions, seating, receptions and ceremony sequence."
		"ysoria_vale": return "Private literary companionship, reading, cultural conversation and intellectual company; not official records or protocol."
		"nella_reed": return "Practical personal attendance and daily routine; not clinical decisions, formal protocol or literary programming."
		"malcolm_greymark": return "Domain territorial and estate forces within the existing establishment; not Banner command or the family's close-protection detail."
		"roland_ashcombe": return "Assigned family close-protection detail for Eldar, Serella and the immediate household; not territorial garrison command."
		"togrul_garamov": return "Eldar's personal household champion, not a Banner officer or garrison commander. Directed personal loyalty remains 100/100."
		"edric_stoneward": return "Banner field and siege engineering, sappers, earthworks and campaign bridges; not Deep Reach or Keep facilities maintenance."
		"korvin_varga": return "Lawful five-stratum Deep Reach subsurface engineering and survey under Eldar's writ; not Banner field engineering."
		"dorrik_vask": return "Ironvein mining, smelting and foundry guild production; not treasury, military works or finished weapon fabrication."
		"harlan_wycliffe": return "Banner quartermaster stores, campaign transport, pack capacity and Great Survey custody; not private stables or Deep Reach engineering."
		"cassian_garamov": return "Private court introductions and personal messages only; no formal envoy appointment, state negotiation, safe conduct or authority to bind the House. Eveline Rosenthal is Principal Envoy."
		"darian_garamov": return "Acknowledged son and family member, not an office-holder; no automatic succession claim. Serella remains established heir."
		"eveline_rosenthal": return "Formal Principal Envoy authority. Cassian's private introduction is not an authorized negotiation or sealed agreement."
		_:
			return ""

func _winter_ledger_parley_note(char_id: String) -> String:
	if winter_ledger_choice.is_empty():
		return ""
	if winter_ledger_followup_resolved:
		match winter_ledger_choice:
			"reweigh":
				match char_id:
					"mathias_wrenford": return " The independent count is entered beside my original roll; the eleven-sack variance is confirmed, but its cause remains unknown."
					"garran_holt": return " The witnessed count is entered; no finding identifies a culprit or authorizes an accusation."
					"ysabet_marlowe": return " The 12 SM count fee is closed in the treasury record; no grain purchase or delivery was made."
			"reserve_order":
				match char_id:
					"mathias_wrenford": return " I recorded the inspected two-tonne delivery only after the store hands signed its receipt."
					"garran_holt": return " The inspected two-tonne delivery is now physically in store; its receipt does not resolve the earlier variance."
					"ysabet_marlowe": return " The 18 SM reserve order is closed against a received two-tonne delivery; the original variance remains separate."
			"hold":
				match char_id:
					"mathias_wrenford": return " The original and current entries remain side by side; the provisional account is still open and no cause is established."
					"garran_holt": return " No independent inspection took place; the account remains provisional and the store was not adjusted."
	match winter_ledger_choice:
		"reweigh":
			match char_id:
				"mathias_wrenford": return " The independent reweigh was commissioned; until its result is received, the discrepancy is unproven and no culprit is named."
				"garran_holt": return " The witnessed recount was authorized; access and physical count are my responsibility, not Mathias's ledger authority."
				"ysabet_marlowe": return " The treasury authorized 12 SM for independent reweighing; no purchase or grain delivery is implied."
				"benedict_crownhall": return " This household audit did not draw on Banner payroll; my muster and disbursement records remain separate."
				"hugh_fenmere": return " The estate yield estimate remains separate from Blackthorne's physical stores."
		"reserve_order":
			match char_id:
				"mathias_wrenford": return " The two-tonne reserve order is recorded as an order, not received stock."
				"garran_holt": return " The order is not a delivery; the store is not replenished until cargo is received and checked."
				"ysabet_marlowe": return " The treasury authorized 18 SM for the two-tonne reserve order; delivery remains pending."
				"benedict_crownhall": return " The reserve order is outside the Banner payroll roll; no military wage allocation was redirected."
				"hugh_fenmere": return " The estate yield estimate is not proof that the ordered cargo reached the Keep."
		"hold":
			match char_id:
				"mathias_wrenford": return " The account remains provisional; I have not changed the discrepancy entry or assigned blame."
				"garran_holt": return " The discrepancy remains open; the store record is not a completed recount."
				"ysabet_marlowe": return " No immediate expenditure was authorized; the treasury has not booked a purchase."
				"benedict_crownhall": return " No Banner payroll funds were touched by the provisional household account."
				"hugh_fenmere": return " The estate harvest projection remains distinct from the unresolved Keep tally."
	return ""

func _sanitize_complete_sentence(raw: String) -> String:
	var s: String = raw.strip_edges().replace("\n", " ").trim_prefix("\"").trim_suffix("\"").strip_edges()
	if s.is_empty():
		return ""
	if s.length() > 190:
		var cut: int = s.rfind(".", 190)
		if cut < 40:
			cut = s.rfind("!", 190)
		if cut < 40:
			cut = s.rfind("?", 190)
		if cut >= 40:
			s = s.substr(0, cut + 1)
		else:
			var sp: int = s.rfind(" ", 185)
			s = (s.substr(0, sp) if sp > 20 else s.substr(0, 185)) + "."
	if not (s.ends_with(".") or s.ends_with("!") or s.ends_with("?")):
		s += "."
	return s

const SAVE_VERSION: int = 7
var campaign_mode: String = "war_of_crowns_day1"
var world_parties_state: Array = []
var equipped_right_weapon: String = "wpn_garamov_longsword"
var equipped_left_weapon: String = "wpn_kite_shield"

func serialize_state() -> Dictionary:
	if polity_relations.is_empty():
		_init_strategy_state()
	return {
		"save_version": SAVE_VERSION,
		"schema": "bw_godot_v7",
		"winter_ledger_choice": winter_ledger_choice,
		"winter_ledger_followup_resolved": winter_ledger_followup_resolved,
		"cassian_inquiry": cassian_inquiry.duplicate(true),
		"rivalry_state": rivalry_state.duplicate(true),
		"valedorn_rivalry": valedorn_rivalry.duplicate(true),
		"eighth_measure": eighth_measure.duplicate(true),
		"aliya_salt_mire": aliya_salt_mire.duplicate(true),
		"sanctuary_cold_war": sanctuary_cold_war.duplicate(true),
		"three_seal_crisis": three_seal_crisis.duplicate(true),
		"silver_thaw_state": silver_thaw_state.duplicate(true),
		"six_character_cycle": six_character_cycle.duplicate(true),
		"winter_broken_measures": winter_broken_measures.duplicate(true),
		"five_accounts_state": five_accounts_state.duplicate(true),
		"ten_character_story_state": ten_character_story_state.duplicate(true),
		"four_ledgers_state": four_ledgers_state.duplicate(true),
		"weir_ford_state": weir_ford_state.duplicate(true),
		"black_stair_rivalry": black_stair_rivalry.duplicate(true),
		"halvar_reckoning": halvar_reckoning.duplicate(true),
		"campaign_day": campaign_day,
		"hour_of_day": hour_of_day,
		"season": season,
		"is_winter": is_winter,
		"winter_blend": winter_blend,
		"treasury_sm": treasury_sm,
		"winter_grain_t": winter_grain_t,
		"black_banner_active": black_banner_active,
		"electors_pledged": electors_pledged,
		"player_location_id": player_location_id,
		"march_target_id": march_target_id,
		"march_progress": march_progress,
		"active_march_path": active_march_path.duplicate(),
		"equipped_right_weapon": equipped_right_weapon,
		"equipped_left_weapon": equipped_left_weapon,
		"elector_standings": elector_standings.duplicate(true),
		"deep_reach_survey_pct": deep_reach_survey_pct.duplicate(),
		"chronicle": chronicle.duplicate(),
		"polity_relations": polity_relations.duplicate(true),
		"character_trust": character_trust.duplicate(true),
		"directed_relationships": directed_relationships.duplicate(true),
		"epistemic_ledger": epistemic_ledger.duplicate(true),
		"watch_station_readiness": watch_station_readiness,
		"academy_training_level": academy_training_level,
		"academy_cadets_trained": strategy_engine.academy_cadets_trained,
		"party_fatigue": party_fatigue,
		"party_follow_active": party_follow_active,
		"party_morale": party_morale,
		"party_troops": party_troops.duplicate(true),
		"party_prisoners": party_prisoners.duplicate(true),
		"campaign_mode": campaign_mode,
		"player_culture_id": player_culture_id,
		"economy_sim": economy_sim.serialize() if economy_sim != null else {},
		"smithing_sys": smithing_sys.serialize() if smithing_sys != null else {},
		"activities_sim": activities_sim.serialize() if activities_sim != null else {},
		"kingdom_sim": kingdom_sim.serialize() if kingdom_sim != null else {},
		"dynasty_mgr": dynasty_mgr.serialize() if dynasty_mgr != null else {},
		"army_cohesion_sim": army_cohesion_sim.call("serialize") if army_cohesion_sim != null else {},
		"world_parties_state": world_parties_state.duplicate(true),
		"world_parties": party_manager.serialize() if party_manager != null else {}
	}

func deserialize_state(parsed: Dictionary) -> bool:
	if parsed.is_empty():
		return false
	if strategy_engine == null:
		strategy_engine = GrandStrategyEngine.new()
	# Backward-compatible migration from save_version 1 & 2 -> save_version 3
	var ver: int = int(parsed.get("save_version", 1))
	var saved_ledger_choice: String = str(parsed.get("winter_ledger_choice", ""))
	winter_ledger_choice = saved_ledger_choice if saved_ledger_choice in ["", "reweigh", "reserve_order", "hold"] else ""
	winter_ledger_followup_resolved = bool(parsed.get("winter_ledger_followup_resolved", false))
	if ver >= 6 and typeof(parsed.get("cassian_inquiry")) == TYPE_DICTIONARY:
		var loaded_inquiry: Dictionary = (parsed.get("cassian_inquiry", {}) as Dictionary).duplicate(true)
		var loaded_evidence: Variant = loaded_inquiry.get("evidence", [])
		var loaded_days: Variant = loaded_inquiry.get("offered_days", [])
		cassian_inquiry = {
			"evidence": (loaded_evidence as Array).duplicate(true) if typeof(loaded_evidence) == TYPE_ARRAY else [],
			"offered_days": (loaded_days as Array).duplicate() if typeof(loaded_days) == TYPE_ARRAY else []
		}
	else:
		cassian_inquiry = { "evidence": [], "offered_days": [] }
	rivalry_state = { "response": "" }
	halvar_reckoning = _sanitize_halvar_reckoning_state(parsed.get("halvar_reckoning", {}))
	if typeof(parsed.get("rivalry_state")) == TYPE_DICTIONARY:
		var loaded_rivalry: Dictionary = parsed["rivalry_state"] as Dictionary
		var saved_response: String = str(loaded_rivalry.get("response", ""))
		if saved_response in ["joint_inquiry", "secure_frontier", "compact_refusal"]:
			rivalry_state["response"] = saved_response
		var saved_odran_nhal_response: String = str(loaded_rivalry.get("odran_nhal_response", ""))
		if saved_odran_nhal_response in ["sealed_audit", "court_review", "hold_provisional"]:
			rivalry_state["odran_nhal_response"] = saved_odran_nhal_response
	campaign_day = int(parsed.get("campaign_day", 1))
	valedorn_rivalry = _sanitize_valedorn_rivalry_state(parsed.get("valedorn_rivalry", {}))
	eighth_measure = _sanitize_eighth_measure_state(parsed.get("eighth_measure", null))
	aliya_salt_mire = _sanitize_aliya_salt_mire_state(parsed.get("aliya_salt_mire", null))
	sanctuary_cold_war = _sanitize_sanctuary_cold_war_state(parsed.get("sanctuary_cold_war", null))
	three_seal_crisis = _sanitize_three_seal_crisis_state(parsed.get("three_seal_crisis", null))
	silver_thaw_state = _sanitize_silver_thaw_state(parsed.get("silver_thaw_state", null))
	six_character_cycle = _sanitize_six_character_cycle_state(parsed.get("six_character_cycle", null))
	winter_broken_measures = _sanitize_winter_broken_measures_state(parsed.get("winter_broken_measures", null))
	five_accounts_state = _sanitize_five_accounts_state(parsed.get("five_accounts_state", null))
	ten_character_story_state = _sanitize_ten_character_story_state(parsed.get("ten_character_story_state", null))
	four_ledgers_state = _sanitize_four_ledgers_state(parsed.get("four_ledgers_state", {}))
	weir_ford_state = _sanitize_weir_ford_state(parsed.get("weir_ford_state", null))
	black_stair_rivalry = _sanitize_black_stair_rivalry_state(parsed.get("black_stair_rivalry", {}))
	hour_of_day = int(parsed.get("hour_of_day", 6))
	season = str(parsed.get("season", "Late Autumn"))
	is_winter = bool(parsed.get("is_winter", false))
	winter_blend = float(parsed.get("winter_blend", 0.25))
	treasury_sm = int(parsed.get("treasury_sm", 38500))
	winter_grain_t = int(parsed.get("winter_grain_t", 1900))
	black_banner_active = int(parsed.get("black_banner_active", 200))
	electors_pledged = int(parsed.get("electors_pledged", 1))
	player_location_id = str(parsed.get("player_location_id", "blackthorne_keep"))
	if ver >= 2:
		equipped_right_weapon = str(parsed.get("equipped_right_weapon", "wpn_garamov_longsword"))
		equipped_left_weapon = str(parsed.get("equipped_left_weapon", "wpn_kite_shield"))
	else:
		equipped_right_weapon = "wpn_garamov_longsword"
		equipped_left_weapon = "wpn_kite_shield"
	if typeof(parsed.get("elector_standings")) == TYPE_DICTIONARY:
		elector_standings = (parsed["elector_standings"] as Dictionary).duplicate(true)
	if typeof(parsed.get("deep_reach_survey_pct")) == TYPE_ARRAY:
		deep_reach_survey_pct = (parsed["deep_reach_survey_pct"] as Array).duplicate()
	if typeof(parsed.get("chronicle")) == TYPE_ARRAY:
		chronicle = (parsed["chronicle"] as Array).duplicate()

	if ver >= 3:
		march_target_id = str(parsed.get("march_target_id", ""))
		march_progress = float(parsed.get("march_progress", 0.0))
		active_march_path.clear()
		if typeof(parsed.get("active_march_path")) == TYPE_ARRAY:
			var raw_path: Array = parsed["active_march_path"] as Array
			for hop_var: Variant in raw_path:
				var hop_id: String = str(hop_var)
				if not hop_id.is_empty():
					active_march_path.append(hop_id)
		if typeof(parsed.get("polity_relations")) == TYPE_DICTIONARY and not (parsed["polity_relations"] as Dictionary).is_empty():
			polity_relations = (parsed["polity_relations"] as Dictionary).duplicate(true)
		else:
			polity_relations = strategy_engine.create_initial_polity_relations(Vault.polities)
		if typeof(parsed.get("character_trust")) == TYPE_DICTIONARY and not (parsed["character_trust"] as Dictionary).is_empty():
			character_trust = (parsed["character_trust"] as Dictionary).duplicate(true)
		else:
			character_trust = strategy_engine.create_initial_character_trust()
		character_trust["eldar_garamov"] = 100
		if typeof(parsed.get("directed_relationships")) == TYPE_DICTIONARY and not (parsed["directed_relationships"] as Dictionary).is_empty():
			directed_relationships = (parsed["directed_relationships"] as Dictionary).duplicate(true)
		else:
			directed_relationships = strategy_engine.create_initial_relationship_state()
		if typeof(parsed.get("epistemic_ledger")) == TYPE_DICTIONARY and not (parsed["epistemic_ledger"] as Dictionary).is_empty():
			epistemic_ledger = (parsed["epistemic_ledger"] as Dictionary).duplicate(true)
		else:
			epistemic_ledger = strategy_engine.create_initial_epistemic_ledger()
		watch_station_readiness = clampi(int(parsed.get("watch_station_readiness", 92)), 0, 100)
		academy_training_level = clampi(int(parsed.get("academy_training_level", 1)), 1, 5)
		strategy_engine.academy_cadets_trained = maxi(0, int(parsed.get("academy_cadets_trained", GrandStrategyEngine.DEFAULT_CADETS_TRAINED)))
	else:
		# Clean migration defaults for v1 & v2 saves
		march_target_id = ""
		march_progress = 0.0
		active_march_path.clear()
		polity_relations = strategy_engine.create_initial_polity_relations(Vault.polities)
		character_trust = strategy_engine.create_initial_character_trust()
		epistemic_ledger = strategy_engine.create_initial_epistemic_ledger()
		directed_relationships = strategy_engine.create_initial_relationship_state()
		watch_station_readiness = 92
		academy_training_level = 1
		strategy_engine.academy_cadets_trained = GrandStrategyEngine.DEFAULT_CADETS_TRAINED

	strategy_engine.watch_station_readiness = watch_station_readiness
	party_fatigue = clampf(float(parsed.get("party_fatigue", 0.0)), 0.0, 100.0)
	party_follow_active = bool(parsed.get("party_follow_active", false))
	party_morale = clampi(int(parsed.get("party_morale", 92)), 20, 100)
	if ver >= 4 and typeof(parsed.get("party_troops")) == TYPE_ARRAY and not (parsed["party_troops"] as Array).is_empty():
		party_troops.clear()
		for tv: Variant in (parsed["party_troops"] as Array):
			if tv is Dictionary:
				party_troops.append((tv as Dictionary).duplicate(true))
		party_prisoners.clear()
		if typeof(parsed.get("party_prisoners")) == TYPE_ARRAY:
			for pv: Variant in (parsed["party_prisoners"] as Array):
				if pv is Dictionary:
					party_prisoners.append((pv as Dictionary).duplicate(true))
	else:
		party_troops = TroopTreeData.create_default_black_banner_roster()
		party_prisoners = [{ "id": "ashen_conscript", "name": "Ashen Border Raider", "count": 3, "ransom_sm": 75 }]

	if parsed.has("player_culture_id"):
		player_culture_id = str(parsed.get("player_culture_id", "garam"))
	if economy_sim != null and typeof(parsed.get("economy_sim")) == TYPE_DICTIONARY:
		economy_sim.deserialize(parsed["economy_sim"] as Dictionary)
	if smithing_sys != null and typeof(parsed.get("smithing_sys")) == TYPE_DICTIONARY:
		smithing_sys.deserialize(parsed["smithing_sys"] as Dictionary)
	if activities_sim != null and typeof(parsed.get("activities_sim")) == TYPE_DICTIONARY:
		activities_sim.deserialize(parsed["activities_sim"] as Dictionary)
	if kingdom_sim != null and typeof(parsed.get("kingdom_sim")) == TYPE_DICTIONARY:
		kingdom_sim.deserialize(parsed["kingdom_sim"] as Dictionary)
	if dynasty_mgr != null and typeof(parsed.get("dynasty_mgr")) == TYPE_DICTIONARY:
		dynasty_mgr.deserialize(parsed["dynasty_mgr"] as Dictionary)
	if army_cohesion_sim != null and typeof(parsed.get("army_cohesion_sim")) == TYPE_DICTIONARY:
		army_cohesion_sim.call("deserialize", parsed["army_cohesion_sim"] as Dictionary)
	elif army_cohesion_sim != null:
		army_cohesion_sim.call("dismiss_army")
	if party_manager == null:
		party_manager = CampaignPartyManager.new()
	campaign_mode = str(parsed.get("campaign_mode", "war_of_crowns_day1"))
	if typeof(parsed.get("world_parties_state")) == TYPE_ARRAY:
		world_parties_state = (parsed["world_parties_state"] as Array).duplicate(true)
	else:
		world_parties_state = []
	var wp_dict: Dictionary = parsed.get("world_parties", {}) as Dictionary if typeof(parsed.get("world_parties")) == TYPE_DICTIONARY else {}
	var saved_halvar_rec: Dictionary = {}
	for sp_v: Variant in (wp_dict.get("parties", []) as Array):
		if sp_v is Dictionary and str((sp_v as Dictionary).get("id", "")) == "unpardoned_halvar":
			saved_halvar_rec = (sp_v as Dictionary).duplicate(true)
			break
	party_manager.deserialize(wp_dict, Vault.settlements_by_id, Vault.routes)
	if not saved_halvar_rec.is_empty():
		for lp: Dictionary in party_manager.parties:
			if str(lp.get("id", "")) == "unpardoned_halvar":
				for field_k: String in ["dir", "progress", "hop_idx", "cooldown", "route", "speed", "strength"]:
					if saved_halvar_rec.has(field_k):
						lp[field_k] = saved_halvar_rec[field_k]
				break
	_apply_four_ledgers_route_flow()
	_sync_halvar_reckoning_party_state()
	state_changed.emit()
	return true

func save_campaign() -> bool:
	var payload: Dictionary = serialize_state()
	var f := FileAccess.open("user://black_warrant_save.json", FileAccess.WRITE)
	if f == null:
		DebugLog.error("CampaignState", "Failed to open save file: %d" % FileAccess.get_open_error())
		return false
	f.store_string(JSON.stringify(payload, "  "))
	f.close()
	add_chronicle("Sovereign Chronicle sealed and saved (v%d)." % SAVE_VERSION)
	AudioManager.play_sfx("wax-seal")
	return true

func has_save() -> bool:
	return FileAccess.file_exists("user://black_warrant_save.json")

func load_campaign() -> bool:
	if not has_save():
		return false
	var txt: String = FileAccess.get_file_as_string("user://black_warrant_save.json")
	var parsed: Variant = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY:
		return false
	return deserialize_state(parsed as Dictionary)

# ---------------------------------------------------------------------------
# Ten Witnesses — player-contingent character stories on the existing dispatch
# and Chronicle paths. These records do not create a parallel quest system.
# ---------------------------------------------------------------------------

func _ten_character_story_arc_ids() -> Array[String]:
	return ["torvan_keld", "alistair_penrose", "hugh_fenmere", "edric_stoneward", "garrick_morn", "caelia_varden", "khasar_tegin", "dain_orrow", "haakon_greywake", "ilyan_serat", "severan_korr", "garran_veld", "malcolm_greymark", "gareth_blackthorn", "roderic_vale", "benedict_crownhall", "oswin_fletcher", "brynn_calder", "hadran_keld", "haldor_skarn", "causeway_price", "torsten_frostmane", "hakon_strom", "verena_bargewell", "brennan_oakhart", "rowena_briar", "edwyn_marr", "helena_veyrmark", "mira_solen", "gideon_marches", "mirena_vaust", "edric_aldricson", "zahra_khalid", "albrecht_silvermint", "valric_thornwall", "oswin_ironholt", "cedric_ashbourne", "lysa_quill", "hakon_beacon", "seraphine_varkhan"]

func _ten_character_story_first_day(arc_id: String) -> int:
	match arc_id:
		"torvan_keld": return 190
		"alistair_penrose": return 194
		"hugh_fenmere": return 198
		"edric_stoneward": return 202
		"garrick_morn": return 206
		"caelia_varden": return 210
		"khasar_tegin": return 214
		"dain_orrow": return 218
		"haakon_greywake": return 222
		"ilyan_serat": return 226
		"severan_korr": return 238
		"garran_veld": return 250
		"malcolm_greymark": return 262
		"gareth_blackthorn": return 274
		"roderic_vale": return 286
		"benedict_crownhall": return 298
		"oswin_fletcher": return 310
		"brynn_calder": return 322
		"hadran_keld": return 334
		"haldor_skarn": return 346
		"causeway_price": return 358
		"torsten_frostmane": return 370
		"hakon_strom": return 382
		"verena_bargewell": return 394
		"brennan_oakhart": return 406
		"rowena_briar": return 418
		"edwyn_marr": return 430
		"helena_veyrmark": return 442
		"mira_solen": return 454
		"gideon_marches": return 466
		"mirena_vaust": return 478
		"edric_aldricson": return 490
		"zahra_khalid": return 502
		"albrecht_silvermint": return 514
		"valric_thornwall": return 526
		"oswin_ironholt": return 538
		"cedric_ashbourne": return 550
		"lysa_quill": return 562
		"hakon_beacon": return 574
		"seraphine_varkhan": return 586
	return 9999

func _ten_character_story_location(arc_id: String, stage: int) -> String:
	match arc_id:
		"torvan_keld": return "rimegard"
		"alistair_penrose", "garrick_morn", "hugh_fenmere": return "blackthorne_keep"
		"edric_stoneward": return "greybridge" if stage == 1 else "blackthorne_keep"
		"caelia_varden": return "falcrest"
		"khasar_tegin": return "ordu_tengir"
		"dain_orrow": return "tiravel"
		"haakon_greywake": return "krakens_reach"
		"ilyan_serat": return "silvercross"
		"severan_korr": return "frostgate" if stage == 0 else "greybridge"
		"garran_veld": return "thornhall" if stage != 1 else "stags_leap"
		"malcolm_greymark": return "blackthorne_keep" if stage != 1 else "wolfcross"
		"gareth_blackthorn": return "blackthorne_keep"
		"roderic_vale": return "frostgate" if stage == 1 else "blackthorne_keep"
		"benedict_crownhall": return "blackthorne_keep"
		"oswin_fletcher": return "wolfcross" if stage == 1 else "blackthorne_keep"
		"brynn_calder": return "blackthorne_keep" if stage == 0 else ("frostgate" if stage == 1 else "greybridge")
		"hadran_keld": return "rimegard"
		"haldor_skarn": return "seawolf_cove"
		"causeway_price": return "grimwater" if stage == 0 else ("greybridge" if stage == 1 else "blackthorne_keep")
		"torsten_frostmane": return "frostspire_bastion"
		"hakon_strom": return "krakens_reach"
		"verena_bargewell": return "five_mouths"
		"brennan_oakhart": return "stags_leap"
		"rowena_briar": return "thornhall"
		"edwyn_marr": return "valedorn_city"
		"helena_veyrmark": return "silvercross"
		"mira_solen": return "falcrest"
		"gideon_marches": return "thornwall_keep"
		"mirena_vaust", "edric_aldricson", "cedric_ashbourne", "lysa_quill": return "valedorn_city"
		"zahra_khalid", "seraphine_varkhan": return "aurevannis"
		"albrecht_silvermint": return "silvercross"
		"valric_thornwall": return "the_monolith"
		"oswin_ironholt": return "ironvale"
		"hakon_beacon": return "krakens_reach"
	return ""

func _ten_character_story_prerequisite_met(arc_id: String) -> bool:
	match arc_id:
		"khasar_tegin":
			return int(weir_ford_state.get("stage", 0)) >= WEIR_FORD_STAGE_COUNT
		"dain_orrow", "haakon_greywake":
			return int(four_ledgers_state.get("stage", 0)) >= FOUR_LEDGERS_STAGE_COUNT
	return true

func _ten_character_story_choice(choice_id: String, label: String, cost_sm: int, holder: String, obligation: String, note: String) -> Dictionary:
	return {
		"label": label, "sm": cost_sm, "required_sm": absi(cost_sm),
		"ten_character_story_choice_id": choice_id,
		"ten_character_story_counterparty": holder,
		"ten_character_story_obligation": obligation,
		"note": note
	}

func _ten_character_story_stage_data(arc_id: String, stage: int) -> Dictionary:
	match arc_id:
		"torvan_keld":
			match stage:
				0:
					return {
						"title": "THE ROAD DOES NOT OBEY THE CROWN · THE AXLE IN THE DRIFT",
						"body": "At Rimegard, Torvan Keld receives a genuine royal movement order whose route is marked open. The last inspection was made by individual riders. A loaded wagon now stands with its front wheel buried in a wind-packed drift. Torvan must distinguish rider, pack-animal and wagon passage. His authority is to report frontier conditions, not rewrite King Rovan III's order or command the Garam Imperial Army. No enemy action or sabotage is established.",
						"choices": [
							_ten_character_story_choice("torvan_rider_only", "Certify Rider Passage Only; Hold the Wagon Column", 0, "Rimegard frontier watch", "Record the inspected load class; wagon capacity remains unverified.", "Torvan recorded rider passage only; wagon movement remains unverified."),
							_ten_character_story_choice("torvan_second_inspection", "Request a Second Inspection by the Intended Wagon Load", 0, "Frontier road inspectors", "Inspect the intended load, axle width, drift and descent before issuing a movement assessment.", "Torvan requested a load-specific inspection; the royal order remains genuine."),
							_ten_character_story_choice("torvan_accept_order", "Accept the Existing Order Without Qualification", 0, "Rimegard movement office", "Proceed under the existing order and preserve the earlier rider inspection as the supplied basis.", "Torvan accepted the order on the evidence provided; the load-capacity risk remains recorded.")
						]
					}
				1:
					return {
						"title": "THE ROAD DOES NOT OBEY THE CROWN · THE SECOND MEASURE",
						"body": "A wind shift has changed the drift profile. If Torvan restricted the wagon movement, a new inspection now matters; if he accepted the order, the report still cannot be hidden. One safe passage does not guarantee the next convoy. The report must name what was actually checked.",
						"choices": [
							_ten_character_story_choice("torvan_stage_pack_load", "Release Only the Inspected Pack Loads", 0, "Frontier transport officer", "Keep wagon traffic held and record the separate capacity of the inspected pack movement.", "Torvan limited movement to inspected pack loads; wagon capacity remains distinct."),
							_ten_character_story_choice("torvan_wait_weather", "Wait for the Drift and Descent to Be Rechecked", 0, "Frontier road inspectors", "Recheck after the weather change; yesterday's observation is not current certification.", "Torvan ordered a fresh inspection; the delay is explicit and no route is presumed open."),
							_ten_character_story_choice("torvan_forward_order", "Forward the Royal Order With the Frontier Caveat", 0, "King Rovan III's movement office", "Transmit the order and the capacity note without changing command authority.", "Torvan forwarded the order with its caveat; the Crown retains the decision.")
						]
					}
				2:
					return {
						"title": "THE ROAD DOES NOT OBEY THE CROWN · THE REPORT THAT REMAINS",
						"body": "Rovan's office requests a final frontier account. The road has not become a political symbol merely because the report is inconvenient. Torvan must state what was inspected, what was accepted and what remains unknown. His Winter of Empty Hearths reputation cannot substitute for present measurement.",
						"choices": [
							_ten_character_story_choice("torvan_sign_limited", "Sign the Limited, Load-Specific Report", 0, "King Rovan III's frontier record", "Keep rider, pack and wagon findings distinct; leave uninspected capacity unknown.", "Torvan signed a limited report; reputation was not substituted for inspection."),
							_ten_character_story_choice("torvan_recommend_delay", "Recommend a Temporary Wagon Delay", 0, "Rimegard transport office", "Recommend delay for heavy wagons while retaining any separately verified passage.", "Torvan recommended a bounded wagon delay; the recommendation does not rewrite the royal order."),
							_ten_character_story_choice("torvan_keep_open", "Preserve the Original Open Mark With Its Caveat", 0, "Rimegard frontier archive", "Keep the original classification and attach the named inspection basis.", "Torvan preserved the original mark and qualification; no certainty was manufactured.")
						]
					}
		"alistair_penrose":
			match stage:
				0:
					return {
						"title": "THE SEAL IS NOT A DOOR KEY · THE LAST LINE",
						"body": "A sealed instrument reaches Blackthorne Keep. Alistair Penrose recognizes the seal and issuing hand. The text authorizes a named envoy, a stated purpose and a bounded passage. The bearer claims that the instrument covers an unlisted entourage and a longer stay. The seal authenticates the instrument; it does not enlarge its written terms. Serella retains dynastic interpretation, Lucien political negotiation and Alistair formal authentication.",
						"choices": [
							_ten_character_story_choice("alistair_named_scope", "Register Only the Named Envoy and Purpose", 0, "Keep Chancery", "Record the named beneficiary, purpose, crossing and duration exactly as written.", "Alistair registered only the named envoy; the entourage was not admitted by inference."),
							_ten_character_story_choice("alistair_copy_check", "Fund a Witnessed Copy and Seal Comparison (−12 SM)", -12, "Keep Chancery and issuing registry", "Compare original, retained copy and seal custody; no new permission is granted.", "Alistair funded a witnessed comparison (−12 SM); scope remains bounded by the instrument."),
							_ten_character_story_choice("alistair_return", "Return the Instrument for Express Written Authority", 0, "Issuing chancery", "Request a corrected instrument naming each intended entrant and duration.", "Alistair returned the instrument for express authority; no forgery finding was made.")
						]
					}
				1:
					return {
						"title": "THE SEAL IS NOT A DOOR KEY · THE SECOND COPY",
						"body": "The comparison is returned. A genuine seal and faithful copy answer questions about provenance, not whether the issuer intended a wider party. One witness recalls the audience; another remembers only the signed wording. Alistair cannot ask Serella to turn ambiguity into genealogy or Lucien to turn negotiation into authorization.",
						"choices": [
							_ten_character_story_choice("alistair_originals", "Keep the Original and Copy Side by Side", 0, "House archive", "Preserve both instruments and witness list without replacing the original.", "Alistair preserved original and copy together; neither witness was silently preferred."),
							_ten_character_story_choice("alistair_request_witness", "Request Separate Statements From Each Witness", 0, "Chancery witness clerk", "Record what each witness personally observed before comparing accounts.", "Alistair requested separate witness statements; neither speaks for the other."),
							_ten_character_story_choice("alistair_send_back", "Seek a Corrected Instrument Before Wider Admission", 0, "Issuing chancery", "Keep current permission within its written scope while requesting correction.", "Alistair maintained written scope pending correction; intent remains unproven.")
						]
					}
				2:
					return {
						"title": "THE SEAL IS NOT A DOOR KEY · WHAT THE HOUSE MAY CERTIFY",
						"body": "Alistair can certify form, copy custody and written scope. He cannot certify what the issuer did not write, decide succession or negotiate a concession. His final note must distinguish authentication from permission.",
						"choices": [
							_ten_character_story_choice("alistair_certify_scope", "Certify Authenticity and Written Scope Separately", 0, "House Chancery", "Issue a precise note distinguishing seal authenticity from the number of entrants authorized.", "Alistair certified authenticity and limits separately; the seal was not a door key."),
							_ten_character_story_choice("alistair_reserve", "Reserve the Unwritten Question for the Issuer", 0, "Issuing chancery", "Leave the entourage outside the permission until the issuing authority answers.", "Alistair reserved the unwritten scope; no blanket admission or accusation followed."),
							_ten_character_story_choice("alistair_corrected", "Accept Only a Corrected, Properly Authorized Instrument", 0, "House Chancery", "Append a later instrument only if it is received and authenticated.", "Alistair required correction before widening permission; no authority was invented.")
						]
					}
		"hugh_fenmere":
			match stage:
				0:
					return {
						"title": "THE WEIGHT OF WET GRAIN · A FULL BIN",
						"body": "Hugh Fenmere inspects an estate return that calls a storehouse full. A sack feels cold and damp near its seam. Its gross weight is real, but moisture does not make it safe dry food. Hugh must distinguish inspected samples from the wider bin, seed from food grain and tenant crops from stock physically held by the Domain. Ysabet audits revenue; Hugh remains responsible for estates and harvests.",
						"choices": [
							_ten_character_story_choice("hugh_sample", "Fund a Small, Witnessed Sample and Drying Check (−20 SM)", -20, "Estate storekeeper and grain measurer", "Sample only the opened lot; keep untouched stores unclassified.", "Hugh funded a limited sample and drying check (−20 SM); no wider stock was reclassified."),
							_ten_character_story_choice("hugh_hold", "Keep the Lot Provisional and Protect Seed Stocks", 0, "Estate grain keepers", "Separate seed reservations and hold the suspect lot pending inspection.", "Hugh kept the grain provisional and protected seed; no inventory changed."),
							_ten_character_story_choice("hugh_issue", "Release Only Separately Inspected Dry Stock", 0, "Estate storekeeper", "Issue no part of the damp lot; use only previously inspected stock with its own receipt.", "Hugh limited issue to inspected dry stock; the damp sample remains unresolved.")
						]
					}
				1:
					return {
						"title": "THE WEIGHT OF WET GRAIN · THE SMALL SAMPLE",
						"body": "The sample result concerns the sacks actually opened. It does not establish the condition of every bin or the cause of dampness. A tenant's rent, the estate's expected yield and the Domain's received reserve remain separate records.",
						"choices": [
							_ten_character_story_choice("hugh_lot_disputed", "Mark Only the Sampled Lot for Further Drying", 0, "Estate drying keeper", "Keep the sampled lot out of long-term reserve until rechecked; do not extrapolate.", "Hugh marked only the sampled lot; the wider reserve was not revalued."),
							_ten_character_story_choice("hugh_reinspect", "Request a Second Sample From Another Position", 0, "Independent grain measurer", "Compare a second location and preserve both sample records with dates and positions.", "Hugh requested a second sample; no shipment-wide spoilage finding was entered."),
							_ten_character_story_choice("hugh_keep_open", "Keep the Reserve Classification Open", 0, "Mistress Ysabet Marlowe", "Report the sample honestly and state that the wider reserve remains unclassified.", "Hugh kept the reserve classification open; no comforting estimate replaced the sample.")
						]
					}
				2:
					return {
						"title": "THE WEIGHT OF WET GRAIN · THE HONEST RESERVE",
						"body": "The account must close its immediate report without pretending that drying has happened or grain has reached Blackthorne. Seed, food and tenant obligations remain separate claims. Hugh can make the report useful even if it is less comforting than the old total.",
						"choices": [
							_ten_character_story_choice("hugh_report_sample", "Report the Sample, Its Limits and Outstanding Work", 0, "Ysabet Marlowe and estate roll", "Keep gross weight, sample condition, drying work and accepted receipt separate.", "Hugh reported the sample and its limits; no dry reserve was created by arithmetic."),
							_ten_character_story_choice("hugh_seed_first", "Protect Seed and Defer the Unverified Food Claim", 0, "Estate grain keepers", "Keep seed distinct and leave the unverified food claim open.", "Hugh protected seed and deferred the wider food claim; next season remains a separate obligation."),
							_ten_character_story_choice("hugh_caveat", "Publish the Provisional Account With an Explicit Caveat", 0, "House Treasury", "Preserve the original return and append the sample note without overwriting figures.", "Hugh published a provisional account with a caveat; the original return remains intact.")
						]
					}
		"edric_stoneward":
			match stage:
				0:
					return {
						"title": "THE WALL THAT MUST BREATHE · POWDER UNDER THE JOINT",
						"body": "Edric Stoneward examines a damp joint in an existing Blackthorne wall. Frost has widened a small crack; a fresh hard surface would look finished without proving that moisture can escape. He must establish the masonry, drainage and previous repair material before choosing a treatment. His 60 engineering and support billets remain inside the 1,000 sworn Banner. He does not take Korvin Varga's Deep Reach work or the Keep's ordinary maintenance office.",
						"choices": [
							_ten_character_story_choice("edric_diagnostic", "Fund a Masonry and Drainage Diagnostic (−24 SM)", -24, "Black Banner engineering section", "Pay for a limited inspection of the suspect wall; no repair is claimed.", "Edric funded a masonry and drainage diagnostic (−24 SM); the wall remains under inspection."),
							_ten_character_story_choice("edric_brace", "Install a Reversible Temporary Brace", 0, "Existing engineering detachment", "Use existing available support while the diagnosis is pending; no crew is created.", "Edric ordered a temporary brace; the suspect wall remains under inspection."),
							_ten_character_story_choice("edric_hold", "Restrict Use of the Suspect Section", 0, "Keep access officer", "Mark the affected section for restricted use until inspection is complete.", "Edric restricted the suspect section; no cosmetic repair was certified.")
						]
					}
				1:
					return {
						"title": "THE WALL THAT MUST BREATHE · THE MATERIAL QUESTION",
						"body": "The follow-up identifies a likely moisture path but does not prove every stone is failing. Edric must distinguish compatible lime work, drainage maintenance and cosmetic patching. Existing engineers can work only with their current tools, material and schedule; an order is not completed construction.",
						"choices": [
							_ten_character_story_choice("edric_lime", "Specify Compatible, Breathable Repair Material", 0, "Existing masonry crew", "Specify compatible repair only after the old material is verified; execution remains pending.", "Edric specified a compatible repair after inspection; work is not complete until performed."),
							_ten_character_story_choice("edric_drain", "Prioritize the Existing Water Path Before the Surface", 0, "Existing drainage maintenance crew", "Inspect and clear the existing drainage route before closing the joint.", "Edric prioritized drainage inspection; no new route or water allocation was created."),
							_ten_character_story_choice("edric_cosmetic", "Accept a Temporary Patch With a Written Limitation", 0, "Keep repair record", "Label the patch temporary and schedule inspection; do not call it permanent.", "Edric accepted only a temporary patch; the structural question remains open.")
						]
					}
				2:
					return {
						"title": "THE WALL THAT MUST BREATHE · THE REPAIR THAT CAN BE SIGNED",
						"body": "The final inspection is limited to the repaired section and work actually observed. Edric cannot turn one repaired joint into a claim that every fortification is sound. Reliability depends on work completed and inspected.",
						"choices": [
							_ten_character_story_choice("edric_accept_section", "Accept Only the Inspected Repair Section", 0, "Engineering record", "Close the inspected section and retain remaining wall work as a separate task.", "Edric accepted only the inspected repair; no wider fortification was certified."),
							_ten_character_story_choice("edric_restrict", "Keep the Section Restricted Until Final Inspection", 0, "Keep access officer", "Maintain the restriction until the responsible inspection is complete.", "Edric kept the section restricted; no readiness bonus was created."),
							_ten_character_story_choice("edric_open_followup", "Submit a Bounded Work Estimate for Treasury Review", 0, "Ysabet Marlowe and engineering record", "Submit an estimate; no treasury debit or completed repair occurs until separately authorized.", "Edric left a bounded work request for review; estimate is not payment or construction.")
						]
					}
		"garrick_morn":
			match stage:
				0:
					return {
						"title": "THE WARRANT IS NOT A VERDICT · THE WET CUSTODY SHEET",
						"body": "A surrendered prisoner reports an injury after transfer between Banner custody posts. The custody sheet has a time gap; the infirmary note confirms an injury but not its cause or timing. Garrick investigates Banner offences and preserves military evidence. He is not the High Court. Halric Sorne independently decides jurisdiction, admissibility, findings and remedies for matters before his Court.",
						"choices": [
							_ten_character_story_choice("garrick_preserve", "Preserve the Original Record and Separate Copies", 0, "Banner evidence custodian", "Secure original custody sheet, copies and medical note with sources and dates; make no finding.", "Garrick preserved the original and separate copies; cause remains unestablished."),
							_ten_character_story_choice("garrick_pause", "Temporarily Reassign the Disputed Custody Duty", 0, "Banner custody officer", "Use existing duty assignments to separate the disputed post from the inquiry.", "Garrick separated the disputed custody duty without declaring guilt."),
							_ten_character_story_choice("garrick_witness", "Take Separate Witness Statements Before Comparison", 0, "Banner inquiry clerk", "Record each witness's own observation before showing them another account.", "Garrick requested separate statements; disagreement is not proof of collusion.")
						]
					}
				1:
					return {
						"title": "THE WARRANT IS NOT A VERDICT · THE MEDICAL TIMELINE",
						"body": "The statements differ in sequence. The clinical note describes the injury observed by the physician; it cannot name an assailant without independent evidence. The custody record establishes a transfer only to the extent its entries are reliable. Garrick must protect the prisoner and preserve the Banner's right to a fair inquiry.",
						"choices": [
							_ten_character_story_choice("garrick_compare", "Compare the Medical Note Against Each Recorded Transfer", 0, "Banner inquiry and infirmary record", "Match times only where both records contain independently dated observations.", "Garrick compared the records; chronology alone did not establish cause."),
							_ten_character_story_choice("garrick_halric", "Refer the Civil-Rights Question to Halric Sorne", 0, "Garamov High Court", "Transmit preserved evidence for Halric's independent jurisdictional decision.", "Garrick referred the civil-jurisdiction question; the referral is not a verdict."),
							_ten_character_story_choice("garrick_more", "Request One Further Independent Witness Account", 0, "Banner inquiry clerk", "Seek a witness with direct access to transfer or treatment; do not widen by rumour.", "Garrick requested an independent account; the allegation remains unresolved.")
						]
					}
				2:
					return {
						"title": "THE WARRANT IS NOT A VERDICT · THE OPEN FINDING",
						"body": "The inquiry can report what the records support and what they do not. A missing hour is not a confession. A medical entry is not a conviction. The Founding Oath requires process that protects captives, sworn members and the independent Court.",
						"choices": [
							_ten_character_story_choice("garrick_bounded_report", "Issue a Bounded Evidentiary Report Without a Verdict", 0, "Eldar Garamov and evidence archive", "State facts, contradictions and unknowns; leave guilt and remedy to proper authority.", "Garrick issued a bounded report; no verdict or punishment was invented."),
							_ten_character_story_choice("garrick_keep_open", "Keep the Inquiry Open for a Specific Missing Record", 0, "Banner evidence custodian", "Name the missing record and preserve current evidence without treating delay as guilt.", "Garrick kept the inquiry open for a named record; the accused was not prejudged."),
							_ten_character_story_choice("garrick_refer", "Submit the Complete File for Independent Court Review", 0, "Halric Sorne and High Court", "Submit the intact file for Halric's jurisdictional decision; no outcome is prewritten.", "Garrick submitted the file for independent review; the Court's finding remains undecided.")
						]
					}
		"caelia_varden":
			match stage:
				0:
					return {
						"title": "THE REQUISITION NOBODY CAN RETURN · THE EMPTY CART",
						"body": "At Falcrest, a genuine Avarran emergency order seeks cart fittings for military transport. A village's carts use matched axle pins and iron bands; removing one fitting can disable a whole cart and interrupt winter fuel and flour deliveries. Caelia is charged with pass defence and operational assessment, not with rewriting Empress Yseld's law or owning village property.",
						"choices": [
							_ten_character_story_choice("caelia_count_vehicles", "Count Which Carts Would Actually Be Disabled", 0, "Avarran requisition clerk", "Record each fitting against its serviceable cart and household work; do not assume parts are interchangeable.", "Caelia requested a cart-by-cart dependency count; no fitting was seized by assumption."),
							_ten_character_story_choice("caelia_narrow", "Recommend Collection Only Against Verified Military Need", 0, "Empress Yseld's requisition office", "Recommend taking verified surplus and identifying remaining civilian transport.", "Caelia recommended a narrower collection; sovereign authority retains the decision."),
							_ten_character_story_choice("caelia_receipts", "Require Individual Receipts and Return Conditions", 0, "Avarran collection officers", "List each fitting, custodian, purpose and any authorized return or compensation term.", "Caelia required itemized receipts; requisition was not treated as completed return.")
						]
					}
				1:
					return {
						"title": "THE REQUISITION NOBODY CAN RETURN · THE PRICE OF A PART",
						"body": "The collection list distinguishes spare fittings from parts already installed on working carts. A storehouse count proves stock on hand, not that parts are surplus to the local transport system. The military requirement is real, but a collection that disables the route may make supply fail for lack of civilian movement.",
						"choices": [
							_ten_character_story_choice("caelia_spares", "Release Only Verified Spare Fittings", 0, "Avarran collection officers", "Leave installed and safety-critical fittings with their carts; release only proven spares.", "Caelia limited collection to verified spares; no household cart was declared disposable."),
							_ten_character_story_choice("caelia_borrow", "Request a Time-Limited Loan With Named Custody", 0, "Issuing requisition authority", "Use loan terms only if the competent authority accepts them; retain owner, part and due condition.", "Caelia requested a bounded loan instrument; informal return promises were not enforced as law."),
							_ten_character_story_choice("caelia_record", "Record the Civilian Transport Cost Before Collection", 0, "Avarran transport office", "Preserve affected carts and delivery tasks before an authorized collection proceeds.", "Caelia recorded the civilian cost; military need and household loss remain visible.")
						]
					}
				2:
					return {
						"title": "THE REQUISITION NOBODY CAN RETURN · THE ORDER WITH AN ENDING",
						"body": "The final return identifies what was collected, what remained in use and which households lost transport capacity. Caelia cannot promise that a borrowed fitting will return, nor declare the order unlawful merely because it is costly. Her report must identify the custodian and authority for compensation.",
						"choices": [
							_ten_character_story_choice("caelia_close_receipts", "Close the Record Only for Parts Physically Received", 0, "Avarran requisition register", "Keep requested, collected and accepted parts separate; leave missing receipts open.", "Caelia closed only physically received entries; missing parts remained outstanding."),
							_ten_character_story_choice("caelia_compensation", "Request an Authorized Compensation Review", 0, "Avarran civil and requisition authorities", "Refer documented household cost without promising payment.", "Caelia requested a compensation review; no payment or legal result was presumed."),
							_ten_character_story_choice("caelia_return_due", "Publish the Named Custody and Return Schedule", 0, "Avarran requisition office", "Record custodian, purpose, due condition and outstanding return.", "Caelia published the custody schedule; the requisition remains accountable to its terms.")
						]
					}
		"khasar_tegin":
			match stage:
				0:
					return {
						"title": "THE SECOND SADDLE · A HORSE ON THE ROLL",
						"body": "After the Weir and Ford record is complete, Khasar Tegin returns to the remount yard at Ordu-Tengir. Ashkar accepts a saddle but shortens one hind step. One glance does not prove lameness; Khasar asks the keeper to inspect gait, rub marks, tack fit, water and recent workload. The remount roll is not enlarged, no extra horse appears and no rider is added to the 8,400-rider expedition.",
						"choices": [
							_ten_character_story_choice("khasar_rest_mount", "Rest the Named Mount and Recheck Its Gait", 0, "Existing Steppe remount keepers", "Record observed condition and reassess before assigning the mount to another stage.", "Khasar ordered a rest-and-recheck; recovery or fitness was not assumed."),
							_ten_character_story_choice("khasar_separate_ready", "Separate Serviceable, Recovering and Uninspected Mounts", 0, "Steppe remount roll", "Mark readiness by observed condition and date; uninspected animals remain unknown.", "Khasar separated remount categories; herd and expedition strength did not change."),
							_ten_character_story_choice("khasar_keep_tempo", "Keep the Schedule and Record the Unresolved Risk", 0, "Khasar Tegin's forward command", "Retain the order while recording that this mount's fitness is not established.", "Khasar kept the schedule with an explicit risk; no horse was declared fit by order.")
						]
					}
				1:
					return {
						"title": "THE SECOND SADDLE · THE RIDER WHO MUST WAIT",
						"body": "The keepers return observations from the horse actually examined. The report is specific to that animal and that day's work. Khasar must decide whether the movement plan can adapt without presenting a delay as disloyalty or treating riders as replaceable numbers.",
						"choices": [
							_ten_character_story_choice("khasar_rotate_existing", "Rotate Only Within the Existing Inspected Pool", 0, "Steppe remount keepers", "Use no animal outside the existing roll and its observed readiness; preserve force accounting.", "Khasar limited rotation to the inspected pool; no reserve strength was invented."),
							_ten_character_story_choice("khasar_reduce_load", "Reduce the Load on the Existing Mount", 0, "Forward transport keepers", "Adjust assigned load to observed condition and record the movement limitation.", "Khasar reduced the load; capacity was not assumed unchanged."),
							_ten_character_story_choice("khasar_delay", "Delay Mounted Movement Pending Fresh Inspection", 0, "Forward command", "Record the delay and cause; do not change the Day 114 or Day 121 battle schedule.", "Khasar delayed the movement for inspection; formal war chronology remains fixed.")
						]
					}
				2:
					return {
						"title": "THE SECOND SADDLE · THE COMMANDER'S REPORT",
						"body": "Khasar's final report distinguishes a horse listed, a horse inspected, a horse fit for a specific load and a horse actually dispatched. Mobility depends on agreements and care as well as speed. This report does not settle water rights or determine a battle.",
						"choices": [
							_ten_character_story_choice("khasar_report_fit", "Report Readiness by Individual Inspection", 0, "Great Khan Arslan Temur's forward office", "Transmit dated, observed readiness categories; uninspected mounts remain unknown.", "Khasar reported readiness by inspection; no new animal or deployment was created."),
							_ten_character_story_choice("khasar_share_limit", "Share the Limitation With the Responsible Keepers", 0, "Steppe clan remount keepers", "Disclose the movement limitation and evidence without inferring absent clan consent.", "Khasar shared the bounded limitation; no absent clan consent was inferred."),
							_ten_character_story_choice("khasar_record_unresolved", "Keep the Original Return With an Unresolved-Fitness Note", 0, "Steppe seasonal assembly", "Preserve the original return and append the condition note without rewriting the reported count.", "Khasar preserved the original return; no count was silently adjusted.")
						]
					}
		"dain_orrow":
			match stage:
				0:
					return {
						"title": "THE SOUNDING BEFORE THE SIGNATURE · THE LOW LANDING",
						"body": "After the Four Ledgers chain, Dain Orrow is asked to witness an ordinary Tiravel landing record. A merchant's written depth comes from another bend and an earlier hour. Dain can observe a landing, a sounding line and a water mark; he cannot certify a cargo receipt, direct Jorin Vass's river office or claim that this is the settled 640-tonne convoy.",
						"choices": [
							_ten_character_story_choice("dain_sound_again", "Take a New, Witnessed Sounding at the Landing", 0, "Tiravel landing keeper", "Record bend, bank, hour, method and witness; preserve the earlier copy.", "Dain ordered a new witnessed sounding; the earlier depth remains a separate observation."),
							_ten_character_story_choice("dain_compare_marks", "Compare the Water Mark With the Landing Record", 0, "Tiravel river clerk", "Compare observations from the same location and time window; do not infer the whole river.", "Dain compared the local mark with its matching record; wider channel conditions remain unknown."),
							_ten_character_story_choice("dain_withhold", "Withhold His Signature Until the Observation Matches", 0, "Tiravel landing office", "Refuse to attest to a depth he did not observe and identify the missing measurement.", "Dain withheld his signature; no cargo was declared grounded or lost.")
						]
					}
				1:
					return {
						"title": "THE SOUNDING BEFORE THE SIGNATURE · THE LINE IN THE WATER",
						"body": "The new observation is dated and witnessed, but describes one landing at one hour. A river can change between bends and movements. Dain must not make a local measurement speak for every downstream field or ferry.",
						"choices": [
							_ten_character_story_choice("dain_bound_claim", "Limit the Entry to This Landing and Time", 0, "Tiravel river record", "Keep the sounding local, dated and attributed; make no channel-wide guarantee.", "Dain limited the entry to its observed place and hour; no broader claim was signed."),
							_ten_character_story_choice("dain_second_witness", "Request a Second Witness Before Attesting", 0, "Tiravel landing office", "Add a second witness to the same measurement without replacing the original observer.", "Dain requested a second witness; the first sounding remains attributed."),
							_ten_character_story_choice("dain_keep_dispute", "Keep the Depth Disputed and Permit No Assumed Clearance", 0, "Tiravel landing keeper", "Record the difference and leave movement authority to the competent office.", "Dain kept the disputed depth open; no passage permission was created.")
						]
					}
				2:
					return {
						"title": "THE SOUNDING BEFORE THE SIGNATURE · THE NAME ON THE RECORD",
						"body": "The final entry has an original observation, a time and a named witness. It still does not decide a toll, allocate water, certify a barge or transfer river authority. Dain leaves the record useful and limited.",
						"choices": [
							_ten_character_story_choice("dain_sign_limited", "Sign the Limited Observation, Not a Route Guarantee", 0, "Tiravel landing archive", "Preserve the sounding and limits; add no general navigation clearance.", "Dain signed only the limited observation; route and cargo remain under their own authorities."),
							_ten_character_story_choice("dain_refuse_sign", "Refuse the Entry Until Its Missing Witness Is Supplied", 0, "Tiravel landing keeper", "Keep the record pending and preserve both copies until the gap is closed.", "Dain refused the incomplete entry; no adverse finding was entered against the clerk."),
							_ten_character_story_choice("dain_archive_both", "Archive Both Readings and Their Different Origins", 0, "Ordel river archive", "Keep both soundings side by side with their distinct bend and hour.", "Dain archived both readings with provenance; neither was misrepresented.")
						]
					}
		"haakon_greywake":
			match stage:
				0:
					return {
						"title": "THE DEBT PAID BY EVERYONE · THE EMPTY CRATE",
						"body": "After the Four Ledgers chain, Haakon Greywake reviews a crew account from the Kraken's Reach engagement. A recorded cargo sacrifice may have protected a shared voyage, but the entry alone does not prove who ordered it, whether it was reasonable or whether general-average conditions are met. Haakon is the Skeld champion, not High Admiral Hakon Strom, shipmaster, claims adjuster or commander of every Greywake marine.",
						"choices": [
							_ten_character_story_choice("haakon_preserve_crew", "Preserve the Crew's Separate Account of the Sacrifice", 0, "Greywake Boarding Company record clerk", "Record who witnessed the order and work performed; assign no monetary claim or casualty.", "Haakon preserved the crew account separately from merchant valuation; liability remains open."),
							_ten_character_story_choice("haakon_request_order", "Request the Original Shipmaster's Order and Cargo List", 0, "Licensed captain and harbour record", "Compare order, cargo list and observed condition before calling the loss common sacrifice.", "Haakon requested the original order and cargo list; no concealment was alleged."),
							_ten_character_story_choice("haakon_hold_claim", "Record the Loss but Leave the Claim Undecided", 0, "Convoy insurer", "Retain the loss entry without accepting or rejecting general average before evidence is complete.", "Haakon kept the claim undecided; a recorded loss was not a paid debt.")
						]
					}
				1:
					return {
						"title": "THE DEBT PAID BY EVERYONE · THE PRICE OF THE ROPE",
						"body": "The captain's account and the crew's account agree that cargo was sacrificed, but differ on who gave the order and how it was communicated. The surviving papers support neither immediate blame nor automatic shared liability. Haakon's anger at an erased crew risk can protect the weaker party; it can also turn evidence into punishment.",
						"choices": [
							_ten_character_story_choice("haakon_compare_accounts", "Compare the Captain's Order With Crew Witnesses", 0, "Convoy evidence clerk", "Preserve contradictions and attribute each statement; do not infer fraud from disagreement.", "Haakon compared the accounts without treating disagreement as proof of fraud."),
							_ten_character_story_choice("haakon_restitution", "Request a Restitution Proposal Without Waiving the Claim", 0, "Merchant and insurer representatives", "Allow a proposal while retaining the original claim and the crew's right to be heard.", "Haakon requested a proposal without waiving the claim; no payment was recorded."),
							_ten_character_story_choice("haakon_reject_retaliation", "Reject Retaliation Until Responsibility Is Established", 0, "Greywake Boarding Company witnesses", "Keep inquiry open and protect the crew account from becoming a private feud.", "Haakon refused retaliation as a substitute for proof; accountability remains open.")
						]
					}
				2:
					return {
						"title": "THE DEBT PAID BY EVERYONE · THE ACCOUNT THAT REMAINS",
						"body": "The final statement distinguishes physical loss, authority for the sacrifice, people who bore the work and the legal basis for sharing the expense. Haakon can insist that no crew be erased from the record. He cannot decide insurer liability or command a merchant settlement.",
						"choices": [
							_ten_character_story_choice("haakon_publish_limits", "Publish the Crew's Verified Account With Limits", 0, "Skeld maritime record", "Record witnessed work and unresolved command questions; leave liability to the claims process.", "Haakon published the crew account with its limits; no redemption or settlement was declared complete."),
							_ten_character_story_choice("haakon_send_claim", "Send the Complete File to the Existing Claims Process", 0, "Convoy insurer and competent maritime authority", "Transmit original records without deciding general average or imposing payment.", "Haakon sent the file to the existing claims process; authority retains the decision."),
							_ten_character_story_choice("haakon_keep_open", "Keep the Loss Open Pending the Missing Original", 0, "Licensed captain and insurer", "Preserve the loss entry and identify the missing original order.", "Haakon kept the account open; no debt was erased or invented.")
						]
					}
		"ilyan_serat":
			match stage:
				0:
					return {
						"title": "THE WORD THAT DOES NOT CROSS · TWO LEGAL TEXTS",
						"body": "At Silvercross, Ilyan Serat receives two instruments using similar words for a witness's mark. In one legal culture the mark may attest presence; in the other it may be read as accepting an obligation. The copies are legible, but governing usage and witness circumstances remain incomplete. Ilyan interprets languages and documents; he does not decide the case or speak for either court.",
						"choices": [
							_ten_character_story_choice("ilyan_parallel_terms", "Prepare a Parallel Translation With Both Terms Preserved", 0, "Silvercross neutrality chancery", "Retain both source terms and annotate distinct legal readings without choosing judgment.", "Ilyan preserved both terms in a parallel translation; legal effect remains undecided."),
							_ten_character_story_choice("ilyan_request_usage", "Request the Original Instrument and Usage Evidence", 0, "Issuing legal registry", "Obtain original and source-backed account of the term's use before settling its rendering.", "Ilyan requested the original and usage evidence; no copy was treated as self-authenticating."),
							_ten_character_story_choice("ilyan_qualify", "Issue a Qualified Translation With the Ambiguity Flagged", 0, "Silvercross court clerk", "Translate the text while identifying uncertainty and questions reserved for the competent authority.", "Ilyan issued a qualified translation; ambiguity was disclosed rather than concealed.")
						]
					}
				1:
					return {
						"title": "THE WORD THAT DOES NOT CROSS · THE PERSON BEHIND THE MARK",
						"body": "A witness explains what they believed they were signing. Their account is evidence of intent, not automatically proof of legal effect. Ilyan must distinguish what he heard, what the original says, what usage supports and what remains inference. Fluent language cannot replace a missing witness or competent finding.",
						"choices": [
							_ten_character_story_choice("ilyan_separate_testimony", "Record the Witness's Statement Apart From Translation", 0, "Silvercross witness clerk", "Keep source statement, translation and interpreter's observation separate.", "Ilyan separated testimony from translation; belief was not converted into law."),
							_ten_character_story_choice("ilyan_cross_usage", "Request a Second Jurist's Reading of the Source Term", 0, "Veyrmark legal scholar", "Obtain an independent reading that cites the same source term and jurisdictional usage.", "Ilyan requested a second reading; disagreement is preserved."),
							_ten_character_story_choice("ilyan_note_limits", "Keep the Translation Qualified and Decline Final Equivalence", 0, "Silvercross neutrality chancery", "State that equivalence is not proven and reserve legal effect for the court.", "Ilyan declined to invent equivalence; the court retains the decision.")
						]
					}
				2:
					return {
						"title": "THE WORD THAT DOES NOT CROSS · THE SIGNATURE",
						"body": "The final text is ready. Ilyan can certify what the language supports, preserve the witness's statement and identify the legal issue reserved to the court. One party wants a clean sentence; another wants a version that shifts responsibility. Neither preference changes the source evidence. The translation is not a verdict, treaty or new legal rule.",
						"choices": [
							_ten_character_story_choice("ilyan_sign_qualified", "Sign the Qualified Translation and Reservations", 0, "Silvercross legal archive", "Authenticate translation method and limitations; leave legal consequence to the court.", "Ilyan signed the qualified translation; legal consequence remains with the competent court."),
							_ten_character_story_choice("ilyan_withhold", "Withhold Certification Until the Original Can Be Examined", 0, "Issuing legal registry", "Preserve provisional text and request the original before certifying legal equivalence.", "Ilyan withheld certification; no party was declared dishonest."),
							_ten_character_story_choice("ilyan_append", "Append Both Readings Without Collapsing Them", 0, "Silvercross court archive", "Archive both readings with distinct source language and evidentiary basis.", "Ilyan appended both readings; neither was represented as binding judgment.")
						]
					}
		"severan_korr":
			match stage:
				0:
					return {
						"title": "THE SEVEN DAYS BETWEEN THE LINES · THE ROAD REPORT",
						"body": "The Ashen campaign archive brings two already-established records back before Marshal Severan Korr: Frostgate on Day 41 and Greybridge on Day 48. The host is recorded at 18,600; that is the expeditionary establishment, not a claim that every soldier and wagon could occupy one road at once. Three surviving reports disagree about the same crossing. One predates inspection, one records rider passage, and one assumes the siege train can follow. Korr must distinguish what was observed, estimated and unknown. This is a retrospective command review, not a new battle or a rewritten outcome.",
						"choices": [
							_ten_character_story_choice("korr_observed_estimated", "Separate Observed, Estimated and Unknown Conditions", 0, "Ashen field engineers", "Keep every road and bridge statement tied to its actual inspection time.", "Korr's return separates observation, estimate and unknown capacity; the 18,600 host figure is unchanged."),
							_ten_character_story_choice("korr_load_recheck", "Request a Load-Specific Engineer Recheck", 0, "Ashen siege engineers", "Recheck the intended wagon and siege-train loads before calling the crossing serviceable.", "Korr requests a load-specific recheck; no bridge capacity or route is created."),
							_ten_character_story_choice("korr_transmit_caveat", "Transmit the Estimate With Its Original Caveat", 0, "Ashen Northern command office", "Forward the existing estimate without upgrading it to certification.", "Korr forwards the estimate with its stated uncertainty; no operation result is inferred.")
						]
					}
				1:
					return {
						"title": "THE SEVEN DAYS BETWEEN THE LINES · THE TIMBER THAT ISN'T THERE",
						"body": "At Greybridge the older report is compared with the actual siege requirements. A request for timber is not a delivery. A wagon on a list is not a moving train. Draft teams, bridge capacity, food, water, repair time and engineering labour compete for the same road. Korr must give the imperial staff an account that is useful without being falsely complete. Mahir Qadren's tactical advice remains an input to the command, not a replacement for Korr's field authority.",
						"choices": [
							_ten_character_story_choice("korr_record_timber_gap", "Record Timber as an Unresolved Requirement", 0, "Ashen siege-train office", "Do not mark siege works ready until the listed timber is physically received and inspected.", "Korr records the timber requirement as outstanding; no siege material is added."),
							_ten_character_story_choice("korr_preserve_draught", "Preserve the Draught-Team Condition Report", 0, "Ashen transport officers", "Keep observed animal condition separate from the host's nominal strength and movement estimate.", "Korr preserves the draught-team report; no animals or troops are added or removed."),
							_ten_character_story_choice("korr_keep_estimates", "Keep Conflicting Engineering Estimates Side by Side", 0, "Ashen field engineers", "Retain source and inspection time for each estimate until a witnessed comparison resolves the difference.", "Korr preserves the disagreement; no false consensus is entered.")
						]
					}
				2:
					return {
						"title": "THE SEVEN DAYS BETWEEN THE LINES · THE ACCOUNT THAT REMAINS",
						"body": "The final return must not turn an estimate into a battle result. Korr can sign only what the records support, recommend a bounded review, or transmit a qualified estimate to imperial command. A later treaty, withdrawal, defeat or victory remains governed by the campaign's existing state. The commander's professional reputation is at stake because the report will outlive the immediate argument.",
						"choices": [
							_ten_character_story_choice("korr_sign_qualified", "Sign the Qualified Campaign Return", 0, "Ashen campaign archive", "Sign observed facts and retain every operational unknown in the record.", "Korr signs a qualified return; no battle or campaign outcome is determined."),
							_ten_character_story_choice("korr_bounded_pause", "Recommend a Bounded Operational Review", 0, "Ashen Northern command", "Name the unresolved condition and review trigger; do not imply an indefinite halt or executed withdrawal.", "Korr recommends a bounded review; the recommendation does not move the host."),
							_ten_character_story_choice("korr_forward_estimate", "Forward the Estimate Without Calling It a Result", 0, "Imperial campaign staff", "Preserve the original estimate and its caveat; do not invent a later battle result.", "Korr forwards the estimate as an estimate; subsequent events remain open.")
						]
					}
		"garran_veld":
			match stage:
				0:
					return {
						"title": "THE GUEST BENEATH THE GREEN ROOF · THE THRESHOLD",
						"body": "At Thornhall, a wounded forester lies beside a charcoal-burner's hearth while the man accused of striking him remains inside under Thornwald Guest Right. Rain has blurred the woodland boundary marks. Armed relatives demand that Garran Veld surrender the guest. Garran's anger is already being tested. Guest Right protects against immediate violence; it does not establish innocence, erase the injury or decide the later hearing.",
						"choices": [
							_ten_character_story_choice("garran_protect_guest", "Keep the Guest Under Protection and Guard the Threshold", 0, "The charcoal-burner's household", "Preserve Guest Right while preventing armed retainers from entering the hall.", "Garran preserves the guest's protection; no innocence finding is made."),
							_ten_character_story_choice("garran_separate_households", "Separate Both Households and Record Their Claims", 0, "The forester's family and the guest's host", "Keep the parties apart and attribute each statement to its speaker.", "Garran separates the households and records competing claims without deciding guilt."),
							_ten_character_story_choice("garran_request_hearing", "Request the Existing Local Hearing Authority", 0, "Thornwald's local household authority", "Refer the dispute through the existing local process without surrendering immediate protection.", "Garran requests the established hearing; he does not become judge or create a new court.")
						]
					}
				1:
					return {
						"title": "THE GUEST BENEATH THE GREEN ROOF · THE CUT MARK",
						"body": "At Stag's Leap, a fresh stump, a damaged boundary mark and conflicting testimony form the physical record. The stump can suggest when the tree was cut; it cannot identify who cut it or who gave permission. The forester's household needs an account of lost labour. The guest's household needs protection from retaliation. The evidence is incomplete, and Garran must resist the temptation to let his temper choose the missing facts.",
						"choices": [
							_ten_character_story_choice("garran_preserve_marks", "Preserve the Stump and Boundary Marks as Found", 0, "Thornwald woodland witnesses", "Prevent further alteration until the existing hearing can inspect the site.", "Garran preserves the physical evidence; no ownership is reassigned."),
							_ten_character_story_choice("garran_separate_statements", "Take Separate Witness Statements Before Comparison", 0, "The forester's household and charcoal-burner", "Record personal observation separately from later discussion and inference.", "Garran takes separate statements; hearsay is not counted as independent corroboration."),
							_ten_character_story_choice("garran_record_loss", "Record Immediate Labour Loss Separately From Guilt", 0, "The injured forester's household", "Document the household's practical loss without treating compensation as a confession.", "Garran records immediate loss without declaring liability.")
						]
					}
				2:
					return {
						"title": "THE GUEST BENEATH THE GREEN ROOF · THE HEARING",
						"body": "Back at Thornhall, the evidence is ready for the authority that already hears the dispute. Garran is not the judge. He cannot award the woodland, set damages or make Guest Right permanent immunity. He can maintain protection, submit the physical record, and accept the resentment that follows a restrained decision.",
						"choices": [
							_ten_character_story_choice("garran_maintain_protection", "Maintain Protection Until the Lawful Hearing", 0, "The guest's host and local hearing authority", "Keep protection narrow, witnessed and temporary pending the proper hearing.", "Garran maintains Guest Right pending hearing; guilt and damages remain undecided."),
							_ten_character_story_choice("garran_submit_record", "Submit Evidence Without a Personal Verdict", 0, "Thornwald hearing authority", "Transmit the physical record and separate testimony without recommending a predetermined finding.", "Garran submits evidence without issuing a verdict or creating precedent."),
							_ten_character_story_choice("garran_accept_cost", "Publish the Bounded Record and Accept the Resentment", 0, "Thornhall's affected households", "Explain what was protected and what remains undecided without claiming reconciliation.", "Garran accepts the public cost of restraint; no reconciliation is presumed.")
						]
					}
		"malcolm_greymark":
			match stage:
				0:
					return {
						"title": "THE ROAD BETWEEN TWO OATHS · THE LOCKED GATE",
						"body": "At Blackthorne Keep, a Domain Warden has held a road gate during a civilian theft inquiry. A Black Banner courier waits beyond it with a sealed dispatch. The lower crossing has not been inspected for the proposed load. Malcolm commands the 700 permanent Domain territorial-security personnel; he does not command the independent 1,000-member Black Banner, Keep access, Garran Holt's access staff or Roland Ashcombe's close-protection detail. Urgency does not erase jurisdiction.",
						"choices": [
							_ten_character_story_choice("malcolm_hold_gate", "Hold the Gate Until the Load Is Inspected", 0, "Domain road Warden and engineer", "Keep the local investigation intact and inspect the actual crossing load.", "Malcolm holds the gate pending inspection; no Banner command is assumed."),
							_ten_character_story_choice("malcolm_witness_passage", "Arrange a Witnessed, Case-Specific Passage", 0, "Black Banner courier and Domain Warden", "Record who authorized passage, what was carried and which local restrictions remain.", "Malcolm arranges a limited passage without acquiring Banner command."),
							_ten_character_story_choice("malcolm_refer_banner", "Refer the Operational Request to the Banner Chain", 0, "Black Banner field command", "Transmit the Warden's evidence and request an order from the proper Banner commander.", "Malcolm refers the military request to its independent command; the local inquiry remains open.")
						]
					}
				1:
					return {
						"title": "THE ROAD BETWEEN TWO OATHS · THE WATCH ROTA",
						"body": "At Wolfcross, Malcolm checks the roster against the road handover. The same Warden appears to cover two posts during one watch. The 700-person establishment is already assigned across patrol, garrison, engineering/signal/road and household duties. A call-up would draw seasonal labour away from civilian work. The gap is real; it is not proof of disloyalty. Malcolm must correct the schedule without inventing more people.",
						"choices": [
							_ten_character_story_choice("malcolm_repair_rota", "Correct the Double-Booked Watch Before Reassigning Anyone", 0, "Domain Warden watch officers", "Name the uncovered post and obtain lawful relief before moving personnel.", "Malcolm corrects the rota discrepancy; no extra Warden is created."),
							_ten_character_story_choice("malcolm_keep_posts", "Keep Local Posts and Accept a Bounded Delay", 0, "Wolfcross households and Domain Wardens", "Preserve existing posts and record the practical delay to the military request.", "Malcolm preserves local posts; the delay is recorded rather than concealed."),
							_ten_character_story_choice("malcolm_limited_order", "Request a Limited Written Coordination Order", 0, "Household office and Banner field command", "Seek explicit task, duration and command boundaries for this movement only.", "Malcolm requests case-specific coordination; no permanent joint command is created.")
						]
					}
				2:
					return {
						"title": "THE ROAD BETWEEN TWO OATHS · THE WRITTEN BOUNDARY",
						"body": "At the Keep, Malcolm has to record the division of responsibility. He cannot issue a standing order to the Banner or turn Domain Wardens into an auxiliary company. The 700 and 1,000 remain separate establishments. The final account can preserve jurisdiction, accept the operational cost of delay, or close only the Warden-side investigation.",
						"choices": [
							_ten_character_story_choice("malcolm_publish_boundary", "Record Jurisdiction and Coverage Limits", 0, "Household and Banner records offices", "Keep Domain security, Banner strength, Keep access and close protection in separate registers.", "Malcolm records the boundaries; all force totals remain unchanged."),
							_ten_character_story_choice("malcolm_accept_delay", "Accept the Operational Cost of the Delay", 0, "Black Banner field command", "Transmit the final local security assessment and leave deployment to its commander.", "Malcolm accepts the cost of a documented delay without usurping command."),
							_ten_character_story_choice("malcolm_close_local", "Close Only the Warden-Side Investigation", 0, "Domain Warden watch officers", "Close the local access issue only when its evidence and watch coverage are accounted for.", "Malcolm closes only the local record; the Banner's decision remains independent.")
						]
					}
		"gareth_blackthorn":
			match stage:
				0:
					return {
						"title": "THE HAND THAT TEACHES · THE DROPPED PRACTICE SWORD",
						"body": "A veteran trainee drops a wooden sword when a wet glove shifts under fatigue. Gareth Blackthorn recognizes a practical failure rather than a moral defect. His left hand still lacks the three fingers lost defending Blackthorne Ward; the iron brace is an adaptation, not a restored hand. Gareth's work is practical martial instruction. Edran Thalen retains Academy curriculum, formal examination and qualification; Aldwin Crowe retains formation drills.",
						"choices": [
							_ten_character_story_choice("gareth_repeat_rest", "Repeat the Assessment After Proper Rest", 0, "The recruit and Banner training staff", "Record the fatigue condition and repeat the same practical task after recovery.", "Gareth orders a rested repeat; no qualification or recruitment decision is created."),
							_ten_character_story_choice("gareth_test_grip", "Test a Modified Grip Under Controlled Conditions", 0, "Banner arms workshop and training staff", "Record the grip alteration and test control, recovery and safety rather than appearance.", "Gareth tests a practical adaptation; no equipment establishment is created."),
							_ten_character_story_choice("gareth_hold_standard", "Hold the Existing Technique and Record the Failure", 0, "Banner training staff", "Preserve the current standard and describe exactly where control was lost.", "Gareth preserves the standard and records the failed movement without personal insult.")
						]
					}
				1:
					return {
						"title": "THE HAND THAT TEACHES · THE SECOND METHOD",
						"body": "The second session tests the same movement after rest, with another grip wrap and different weapon balance. The recruit performs better but not consistently. A senior instructor argues that adaptation weakens standards. Gareth knows a standard that ignores wet leather, fatigue and recovery is not a combat standard. He must distinguish a safe method from a shortcut that succeeds only in one demonstration.",
						"choices": [
							_ten_character_story_choice("gareth_compare_methods", "Compare Both Methods Across Repeated Drills", 0, "Banner practical instructors", "Compare control, recovery and safe repetition over multiple attempts.", "Gareth records comparative drills; no pass threshold is changed."),
							_ten_character_story_choice("gareth_practice_variant", "Use the Safer Weapon Variant for Supervised Practice Only", 0, "Banner arms workshop", "Keep the variant within supervised practice and do not call it issued service equipment.", "Gareth restricts the variant to practice; no service weapon approval is implied."),
							_ten_character_story_choice("gareth_delay_assessment", "Delay Assessment Until the Grip Is Reliable", 0, "The recruit and Banner training staff", "State the remaining defect and next assessment condition without inventing a failure date.", "Gareth delays assessment for a defined reliability check; no place is guaranteed.")
						]
					}
				2:
					return {
						"title": "THE HAND THAT TEACHES · THE STANDARD THAT HOLDS",
						"body": "The final report goes to the existing training authorities. Gareth can submit practical evidence to Edran, retain the candidate in training or record the unmet standard and a fair retest. He cannot admit a recruit to the sworn Banner, waive an examination or certify formation readiness.",
						"choices": [
							_ten_character_story_choice("gareth_submit_method", "Submit the Adapted Method as Practical Evidence", 0, "Edran Thalen's Academy examination office", "Submit observations for independent examination; do not certify qualification or oath.", "Gareth submits evidence to Edran; formal qualification remains separate."),
							_ten_character_story_choice("gareth_retain_training", "Keep the Candidate in Practical Training", 0, "Black Banner training staff", "Continue supervised instruction without counting the candidate among sworn members.", "Gareth retains the candidate in training; sworn Banner count is unchanged."),
							_ten_character_story_choice("gareth_fair_retest", "Record the Unmet Standard and a Fair Retest Condition", 0, "Edran Thalen and Banner training staff", "Document the unproven task and permit reassessment under the same safety standard.", "Gareth records the unmet standard and fair retest; no exception is granted.")
						]
					}
		"roderic_vale":
			match stage:
				0:
					return {
						"title": "THE HORSE THAT CANNOT BE ORDERED · THE FEED RACK",
						"body": "A completed-looking cavalry return contains animals with visible condition questions. The 120 cavalry billets and 40 horsemaster/remount-care billets are duties inside the same 1,000 sworn Banner. The 360–420 campaign-mount range includes mounts, remounts and baggage animals, not additional soldiers. The estimated 3–4 tonnes of daily fodder is a planning requirement, not an existing stockpile. Roderic must distinguish a roster from actual readiness.",
						"choices": [
							_ten_character_story_choice("roderic_inspect_animals", "Inspect the Named Animals Individually", 0, "Banner horsemasters", "Keep animal condition separate from the nominal cavalry and horse-pool figures.", "Roderic orders individual inspections; no horse or cavalry billet is added."),
							_ten_character_story_choice("roderic_reconcile_feed", "Reconcile Feed, Water and Stable Returns", 0, "Banner horsemasters and quartermaster", "Record fodder as a requirement and distinguish it from physically held feed.", "Roderic requests reconciliation; no grain or fodder is created or debited."),
							_ten_character_story_choice("roderic_provisional_muster", "Hold the Muster as Provisional", 0, "Banner cavalry clerks", "Mark unverified mounts as unverified and make no readiness claim beyond inspection.", "Roderic retains a provisional muster; no immediate deployment is authorized.")
						]
					}
				1:
					return {
						"title": "THE HORSE THAT CANNOT BE ORDERED · THE ROAD TEST",
						"body": "At Frostgate, weather and road condition change what the cavalry can do. A mounted screen, escort and pursuit are not interchangeable tasks. Seraphine commands her assigned heavy-cavalry company internally; Aldwin retains field deployment; Torren retains reconnaissance. Roderic must recommend only what the observed animals can sustain.",
						"choices": [
							_ten_character_story_choice("roderic_small_screen", "Recommend a Smaller, Serviceable Mounted Screen", 0, "Aldwin Crowe's field command", "Name the actual task and inspected readiness basis; leave deployment to field command.", "Roderic recommends a bounded screen; no troop or mount totals change."),
							_ten_character_story_choice("roderic_shadow", "Shadow the Movement Without a Pursuit Commitment", 0, "Aldwin Crowe and Torren Reed", "Separate observation and escort from any promise of a charge or pursuit.", "Roderic records a shadowing recommendation; no tactical outcome is set."),
							_ten_character_story_choice("roderic_recover", "Prioritize Rest and Hoof Recovery", 0, "Banner horsemasters", "Keep animals out of tasks for which observed condition is unsuitable.", "Roderic prioritizes recovery; no remount pool is created and no recovery is guaranteed.")
						]
					}
				2:
					return {
						"title": "THE HORSE THAT CANNOT BE ORDERED · THE READINESS RETURN",
						"body": "Back at Blackthorne Keep, Roderic signs a truthful return. It may be less impressive than the muster. He can certify only the tasks supported by inspection, record the opportunity cost of conserving mounts, or request a later veterinary and tack recheck. No horse becomes fit automatically and no battle result is decided.",
						"choices": [
							_ten_character_story_choice("roderic_sign_limited", "Sign the Task-Limited Readiness Return", 0, "Aldwin Crowe's field command", "State only the cavalry tasks supported by inspection and retain the remaining caveats.", "Roderic signs a limited readiness report; deployment authority remains with Aldwin."),
							_ten_character_story_choice("roderic_record_cost", "Record the Cost of Holding Cavalry Back", 0, "Black Banner command", "Name the opportunity cost without overstating a tactical consequence.", "Roderic records the operational cost; no battle result is assigned."),
							_ten_character_story_choice("roderic_request_recheck", "Request a Later Veterinary and Tack Recheck", 0, "Banner horsemasters", "Set a reinspection condition without assuming every animal will recover on schedule.", "Roderic requests a later recheck; readiness remains provisional.")
						]
					}
		"benedict_crownhall":
			match stage:
				0:
					return {
						"title": "THE NAME PAID TWICE · THE FIRST WEIGHING",
						"body": "Benedict Crownhall finds one soldier's name in overlapping wage and Family Compact entries. A disbursement is not a receipt; an authorization is not proof the household received money. Benedict verifies individual Banner payments. Ysabet Marlowe alone controls treasury allocation. The annual 36,000–46,000 SM estimate covers the whole 1,000-member Banner establishment; it is not a second fund Benedict may spend.",
						"choices": [
							_ten_character_story_choice("benedict_compare_ledgers", "Compare the Payroll and Family-Compact Entries", 0, "Ysabet Marlowe's treasury office", "Keep wage, family support and compensation categories separate while matching dates and amounts.", "Benedict opens a cross-ledger comparison; no payment is invented."),
							_ten_character_story_choice("benedict_hold_duplicate", "Hold the Duplicate Entry as Unverified", 0, "Banner payroll clerks", "Preserve the disputed entry and make no accusation without evidence.", "Benedict holds the entry as unverified; no fraud finding is made."),
							_ten_character_story_choice("benedict_request_receipt", "Request the Original Receiving Receipt", 0, "The receiving household and payment clerk", "Obtain the original or record its absence; do not substitute recollection for proof.", "Benedict requests the receipt; a missing receipt is not proof payment never occurred.")
						]
					}
				1:
					return {
						"title": "THE NAME PAID TWICE · THE MISSING RECEIPT",
						"body": "The first receipt is incomplete. A clerk remembers the transfer; the household remembers less than the clerk expects. Payroll, Family Compact, casualty compensation and supply accounts remain separate. Harlan Wycliffe's supply records cannot certify an individual wage payment. A correct ledger can still be an incomplete account of a family's immediate need.",
						"choices": [
							_ten_character_story_choice("benedict_separate_statements", "Take Separate Statements From Clerk and Recipient", 0, "Banner payroll clerk and receiving household", "Record what each person personally observed before comparing recollections.", "Benedict records separate statements; neither recollection becomes a receipt."),
							_ten_character_story_choice("benedict_counterfoil", "Search the Retained Counterfoil and Seal Register", 0, "Keep accounts archive", "Compare surviving counterfoils and custody marks without recreating a missing original.", "Benedict checks the counterfoil and seal register; provenance remains explicit."),
							_ten_character_story_choice("benedict_arrear", "Record a Possible Arrear Pending Authorization", 0, "Ysabet Marlowe's treasury office", "Record a possible unpaid obligation without disbursing outside the Treasurer's authority.", "Benedict records a possible arrear for Ysabet's decision; no funds are released.")
						]
					}
				2:
					return {
						"title": "THE NAME PAID TWICE · THE HONEST BALANCE",
						"body": "Ysabet requests the reconciliation. Benedict can report a verified payment, an unresolved receipt or a documented arrear for the proper authority. He cannot create a treasury reserve, borrow silently from another account or decide the family's entitlement by himself.",
						"choices": [
							_ten_character_story_choice("benedict_verified_portion", "Submit the Verified Portion and Keep the Remainder Open", 0, "Ysabet Marlowe", "Report only the verified entry and leave unresolved receipt or arrear questions visible.", "Benedict submits a bounded reconciliation; treasury authorization remains with Ysabet."),
							_ten_character_story_choice("benedict_unresolved", "Submit the Unresolved Account Without a Fraud Allegation", 0, "Ysabet Marlowe and Banner command", "Preserve the discrepancy and avoid assigning guilt unsupported by the records.", "Benedict submits the unresolved account; no fraud finding is made."),
							_ten_character_story_choice("benedict_household_need", "Record the Household's Immediate Need Separately", 0, "Family Compact clerk", "Keep the human need visible without converting it into a self-authorized payment.", "Benedict records the need without manufacturing an entitlement or disbursement.")
						]
					}
		"oswin_fletcher":
			match stage:
				0:
					return {
						"title": "THE STRAIGHT WOOD IS NOT READY · THE SHAFT",
						"body": "Oswin Fletcher samples a returned arrow rack. Several shafts look straight until rolled against a known edge; fletching and head fit vary. Targets remain 120 service bows, 24 reserve bows, 18,000 prepared arrows and 6,000 spare shafts, with 120 archer billets inside the same 1,000 sworn Banner. Targets are not a claim that all stock is serviceable. Oswin cannot certify an untested rack by signing its count.",
						"choices": [
							_ten_character_story_choice("oswin_sample_batch", "Sample the Batch Before Any Serviceability Mark", 0, "Banner fletchers and armoury clerk", "Keep tested, rejected and uninspected arrows in separate counts.", "Oswin samples the batch; no ammunition is added or issued by the choice."),
							_ten_character_story_choice("oswin_preserve_reserve", "Keep Reserve Bows Out of Routine Issue", 0, "Banner archery stores", "Preserve the distinction between service bows and reserve bows in the register.", "Oswin keeps reserve bows separate; inventory is unchanged."),
							_ten_character_story_choice("oswin_issue_tested", "Issue Only Arrows That Pass Inspection", 0, "Banner archers", "Do not treat an unchecked batch as serviceable merely to meet the paper target.", "Oswin restricts issue to inspected stock; the target gap remains visible.")
						]
					}
				1:
					return {
						"title": "THE STRAIGHT WOOD IS NOT READY · THE FOREST",
						"body": "At Wolfcross, foresters and fletchers explain that suitable shafts require selection, drying, shaping and inspection. A tree felled today is not a finished arrow tomorrow. The player may choose sustainable selection, preserve the drying period, or record a rejected batch and its defect without accusing its maker.",
						"choices": [
							_ten_character_story_choice("oswin_sustainable_timber", "Use Sustainable Timber Selection", 0, "Crowglass Forest fletchers", "Record what suitable wood can be selected without assuming instant replacement stock.", "Oswin records sustainable selection; no forest yield or arrows are created."),
							_ten_character_story_choice("oswin_drying_time", "Allow Proper Drying and Straightening Time", 0, "Crowglass Forest fletchers", "Keep unfinished shafts outside the prepared-arrow count.", "Oswin preserves preparation time; no finished ammunition is added."),
							_ten_character_story_choice("oswin_rejected_batch", "Record the Rejected Batch and Its Defect", 0, "Banner armoury clerk", "Describe the defect and retain rejected material for review or repair.", "Oswin records the rejected batch without accusing its maker.")
						]
					}
				2:
					return {
						"title": "THE STRAIGHT WOOD IS NOT READY · THE ISSUE RETURN",
						"body": "Back at the Keep, Oswin distinguishes serviceable bows, reserve bows, prepared arrows, spare shafts, repaired material and stock awaiting inspection. The player may sign tested stock only, recommend repair where sound, or report the readiness limit to Aldwin. No ammunition, volley or siege result is created.",
						"choices": [
							_ten_character_story_choice("oswin_tested_return", "Sign the Tested-Stock Return Only", 0, "Black Banner quartermaster", "Certify only equipment that passed inspection and identify the remainder as pending.", "Oswin signs the tested-stock return; the 18,000-arrow target is not falsely certified."),
							_ten_character_story_choice("oswin_repair", "Recommend Repair Before Replacement Where Sound", 0, "Banner armoury and fletchers", "Repair only material that passes inspection; do not count it early.", "Oswin recommends bounded repair; no stock is booked before completion."),
							_ten_character_story_choice("oswin_report_limit", "Report the Readiness Limit to Field Command", 0, "Aldwin Crowe's field command", "Transmit the actual serviceable count without guaranteeing a volley or siege outcome.", "Oswin reports actual readiness; deployment remains with Aldwin.")
						]
					}
		"brynn_calder":
			match stage:
				0:
					return {
						"title": "WHEN THE RAVEN IS NOT SEEN · THE REPAIRED SEAM",
						"body": "Brynn Calder inspects the Crowned Raven standard before a field-signalling review. The cloth carries old stitches beneath new repairs. He raised it at twenty-one and held it wounded through the Red Thaw; the standard is a rally point, not a promise of survival. Brynn is its bearer, not a field commander.",
						"choices": [
							_ten_character_story_choice("brynn_repair_record", "Record the Repairs and Preserve the Older Stitching", 0, "Black Banner standard keeper", "Document repairs without changing the standard's custody or creating a new office.", "Brynn records the standard's condition; no new standard or office is created."),
							_ten_character_story_choice("brynn_visibility_review", "Keep the Standard Visible During the Controlled Review", 0, "Black Banner field-signallers", "Record sightline and exposure costs without ordering combat movement.", "Brynn keeps the standard visible for review; no field deployment is ordered."),
							_ten_character_story_choice("brynn_verify_custody", "Verify Pole, Cloth and Custody Before Movement", 0, "Black Banner standard guard", "Keep handling and repair records intact before movement instructions.", "Brynn verifies custody; no unit is reassigned.")
						]
					}
				1:
					return {
						"title": "WHEN THE RAVEN IS NOT SEEN · THE SIGNAL",
						"body": "At Frostgate, the standard's visibility changes with stone, wind and wet cloth. A signal visible from one rise disappears behind another. The player may map observed sightlines, recommend shelter when visibility becomes needless exposure, or use only an existing alternate signal procedure.",
						"choices": [
							_ten_character_story_choice("brynn_map_sightlines", "Map Actual Sightlines From Both Approaches", 0, "Frostgate signal officers", "Record observed visibility and obstruction without inventing routes or signal stations.", "Brynn records sightlines; no new route or signal station is created."),
							_ten_character_story_choice("brynn_shelter_exposure", "Recommend Shelter When Visibility Becomes Needless Exposure", 0, "Responsible field commander", "Submit a recommendation and leave tactical movement authority with the commander.", "Brynn recommends bounded shelter; no battle or casualty is created."),
							_ten_character_story_choice("brynn_existing_signal", "Record the Existing Alternate Signal Procedure", 0, "Frostgate signal officers", "Use only signals already authorized and understood by the formation.", "Brynn records the existing procedure; no new signal code is created.")
						]
					}
				2:
					return {
						"title": "WHEN THE RAVEN IS NOT SEEN · THE BEARER",
						"body": "At Greybridge, Brynn must reconcile the standard's practical role with its symbolic weight. The player may keep it as a rally signal, shelter it when it serves no signal, or report visibility limits to Aldwin. None of these decisions guarantees that troops rally or a formation holds.",
						"choices": [
							_ten_character_story_choice("brynn_rally_signal", "Retain the Standard as a Practical Rally Signal", 0, "Black Banner field command", "Keep its signal role explicit and leave tactical orders to the commander.", "Brynn records its practical role; no morale or unit-strength score changes."),
							_ten_character_story_choice("brynn_shelter_standard", "Shelter the Cloth When It Serves No Signal", 0, "Black Banner standard guard", "Preserve the standard without exposing its bearer for spectacle.", "Brynn records a bounded shelter practice; no battle outcome is assigned."),
							_ten_character_story_choice("brynn_report_limits", "Report Signal Limits to Field Command", 0, "Aldwin Crowe's field command", "Transmit measured visibility limits without issuing formation orders.", "Brynn sends signal limits to Aldwin; field command remains with Aldwin.")
						]
					}
		"hadran_keld":
			match stage:
				0:
					return {
						"title": "THE ORDER THAT CANNOT CROSS · THE SEALED COMMAND",
						"body": "At Rimegard, Hadran Keld receives a royal order requiring northern readiness. It authorizes preparation but does not grant entry into the protected Garamov Domain. He commands King Rovan III's conventional Garam Imperial Army, approximately 26,000–32,000 standing personnel; a major crisis muster takes six to ten weeks and is not immediately deployable. The 1,000 sworn Banner and 700 Domain security personnel remain separate. A royal order is not Eldar's express permission.",
						"choices": [
							_ten_character_story_choice("hadran_request_scope", "Request Mission-Specific Authorization Through the Proper Channel", 0, "King Rovan III and Eldar Garamov's respective offices", "Name purpose, force, route, duration and withdrawal conditions; do not treat royal readiness as consent.", "Hadran requests bounded authorization; no Domain entry is granted."),
							_ten_character_story_choice("hadran_prepare_outside", "Prepare Only Outside the Protected Frontier", 0, "Garam Imperial Army staff", "Keep preparation within existing imperial authority and distinguish readiness from entry.", "Hadran limits preparation to the lawful side of the frontier; no units are moved."),
							_ten_character_story_choice("hadran_legal_reading", "Request a Written Compact and Jurisdiction Reading", 0, "Garam Crown legal office", "Clarify the existing permission requirement before issuing a movement instruction.", "Hadran requests a legal reading; the Compact is not amended.")
						]
					}
				1:
					return {
						"title": "THE ORDER THAT CANNOT CROSS · THE READINESS RETURN",
						"body": "Different imperial formations remain committed to different duties. A roster does not mean every man can move at once; transport, relief, winter stores and the six-to-ten-week muster timetable remain binding. Torvan is Hadran's brother and a champion, not a substitute commander or a person who can grant Domain access.",
						"choices": [
							_ten_character_story_choice("hadran_audit_units", "Audit Which Formations Are Actually Deployable", 0, "Garam Imperial Army quartermasters", "Separate standing totals, committed units, relief rotations and the longer crisis muster.", "Hadran audits deployability; no muster or unit total changes."),
							_ten_character_story_choice("hadran_preserve_watch", "Preserve the Existing Northern Watch", 0, "Rimegard frontier command", "Keep local readiness intact and state the opportunity cost of retaining the watch.", "Hadran preserves the existing watch; no new garrison is created."),
							_ten_character_story_choice("hadran_long_route", "Assess the Longer Route Outside the Domain", 0, "Garam Imperial Army engineers", "Assess time, stores and road conditions without creating or assuming a new route.", "Hadran requests an assessment; no route is added or marched.")
						]
					}
				2:
					return {
						"title": "THE ORDER THAT CANNOT CROSS · THE FRONTIER LINE",
						"body": "Hadran must answer the Crown with exact mission, route, duration, troop and withdrawal terms. He may sign a qualified readiness return, send a bounded entry request and await express consent, or maintain the existing boundary and record the cost. No choice changes the Compact, moves troops or determines Rovan's response.",
						"choices": [
							_ten_character_story_choice("hadran_sign_readiness", "Sign the Qualified Readiness Return", 0, "King Rovan III", "Report deployability, legal boundary and unresolved permission separately.", "Hadran signs a qualified report; no Domain entry is ordered."),
							_ten_character_story_choice("hadran_request_permission", "Transmit the Exact Entry Request and Await Consent", 0, "Eldar Garamov's office", "Seek express permission with defined scope; neither silence nor a royal order counts as consent.", "Hadran transmits a bounded request; entry remains unauthorized unless expressly granted."),
							_ten_character_story_choice("hadran_keep_boundary", "Maintain the Frontier Boundary and Record the Cost", 0, "Garam Crown and Domain records offices", "Record delay and keep the Imperial Army outside the Domain absent permission.", "Hadran maintains the boundary; no treaty or sovereignty changes.")
						]
					}
		"haldor_skarn":
			match stage:
				0:
					return {
						"title": "THE HARBOUR THAT REMAINS OPEN · THE TIDE WINDOW",
						"body": "At Sea-Wolf Cove, a damaged working vessel asks for shelter as the tide begins to turn. One inner berth is already promised to a local boat while the quay is under repair. Haldor's joint pain and stiffness vary; today the harbour steps require more time. He remains Harbour Jarl under the Articles of the Sea, not Sea-Empress, fleet commander or garrison commander. His earlier 'Chair Moved Three Inches' vignette remains a separate memory; this is a live berth decision.",
						"choices": [
							_ten_character_story_choice("haldor_hold_berth", "Hold the Berth Pending Load and Mooring Inspection", 0, "Sea-Wolf Cove harbour officer", "Keep the berth decision provisional until observed vessel condition and intended load are recorded.", "Haldor holds the berth pending inspection; no capacity or fleet is created."),
							_ten_character_story_choice("haldor_inspect_water", "Order a Bounded Inspection From the Water", 0, "Sea-Wolf Cove harbour officer", "Record hull, mooring and load observations without transferring berth-order authority.", "Haldor orders a bounded inspection; the Jarl retains authority under the Articles."),
							_ten_character_story_choice("haldor_refer_articles", "Refer the Disputed Berth Claim Under the Existing Articles", 0, "Sea-Wolf Cove Articles clerk", "Use the existing local procedure and create no new harbour jurisdiction.", "Haldor refers the claim through existing law; no new rule is created.")
						]
					}
				1:
					return {
						"title": "THE HARBOUR THAT REMAINS OPEN · THE DELEGATED INSPECTION",
						"body": "The harbour officer has seen only what the vessel's master consented to show. Inspection does not automatically include acceptance, hearing or berth allocation. Haldor can delegate a physical task while retaining decisions reserved by the Articles. The tide, repair, local berth order and uncertain cargo remain material constraints.",
						"choices": [
							_ten_character_story_choice("haldor_delegate_inspection", "Delegate Inspection Only, With a Named Return", 0, "Named harbour officer", "Permit observation and reporting only; acceptance and berth order remain with the authority named by the Articles.", "Haldor delegates inspection only; no hearing or berth authority is transferred."),
							_ten_character_story_choice("haldor_review_personally", "Review the Available Record Personally and Delay the Walk", 0, "Sea-Wolf Cove harbour clerk", "Use the existing report and adapt the schedule without claiming that a personal inspection occurred.", "Haldor reviews the record and changes the schedule; no medical or legal status changes."),
							_ten_character_story_choice("haldor_read_articles", "Read the Relevant Articles Before Wider Delegation", 0, "Sea-Wolf Cove Articles clerk", "Identify authority for each separate task before any wider delegation is considered.", "Haldor requests the relevant Articles; no new authority is inferred.")
						]
					}
				2:
					return {
						"title": "THE HARBOUR THAT REMAINS OPEN · THE AUTHORITY THAT REMAINS",
						"body": "The final decision must name what was delegated, what the officer observed, and which decision remains with Haldor or the existing hearing process. He can accept only what the inspection establishes, refer the remaining dispute or publish the limits of this case-specific delegation. No successor, cure, incapacity or wider jurisdiction is implied.",
						"choices": [
							_ten_character_story_choice("haldor_accept_inspected", "Accept Only What the Inspection Actually Establishes", 0, "Sea-Wolf Cove harbour officer", "Keep acceptance and berth authority within the Articles and the verified report.", "Haldor makes a bounded decision; no harbour capacity is added."),
							_ten_character_story_choice("haldor_preserve_hearing", "Refer the Remaining Dispute Through the Articles", 0, "Sea-Wolf Cove Articles clerk", "Leave disputed claims to the existing hearing process and preserve factual inspection records.", "Haldor refers the unresolved dispute; no verdict or succession is created."),
							_ten_character_story_choice("haldor_publish_limits", "Publish the Bounded Delegation and Its Limits", 0, "Sea-Wolf Cove harbour office", "State exactly which inspection task was delegated and which decisions stayed with the Jarl or Articles.", "Haldor publishes a case-specific record; no standing authority or successor is created.")
						]
					}

		"causeway_price":
			match stage:
				0:
					return {
						"title": "THE PRICE OF THE CAUSEWAY · THE FROST UNDER THE TRACK",
						"body": "At Grimwater Basin, the existing Grimwater Causeway is marked open in a movement register. The mark predates a freeze–thaw change. A dark wet line remains in a wheel rut beside an existing culvert; the crust looks firm, but no one has tested the intended loaded axle. Nothing has failed, and there is no evidence of sabotage. The civil road keepers retain maintenance and public-road authority. Edric may assess only a specifically assigned Banner load or temporary military work, not certify the Domain's roads. Harlan Wycliffe retains Banner transport and stores coordination. Roderic reports cavalry-arm readiness; Seraphine judges only her assigned heavy company; Aldwin retains field deployment. Corvin can mark armoury equipment serviceable or hold it for Hadrik's specialist forge inspection, while Benedict reconciles only Banner pay records under Ysabet's treasury authority. Brynn asks whether the Crowned Raven can actually be seen from the lower approach. The register cannot make the ground stronger.",
						"choices": [
							_ten_character_story_choice("causeway_hold_heavy", "Hold the Unverified Heavy-Wagon Load", 0, "Grimwater civil road keepers and Harlan Wycliffe", "Keep only the proposed heavy-wagon movement provisional until the intended load, axle and current road condition are separately inspected; this does not halt unrelated lawful traffic.", "The player held the unverified heavy-wagon load. The existing causeway was not declared closed or repaired."),
							_ten_character_story_choice("causeway_classify_passage", "Separate Rider, Pack and Wagon Passage", 0, "Black Banner movement register", "Record each observed load class separately; rider or pack passage cannot certify a loaded wagon.", "The player required load-class distinctions. The earlier open mark remains qualified by what was actually inspected."),
							_ten_character_story_choice("causeway_transmit_caveat", "Transmit the Existing Mark With Its Inspection Caveat", 0, "Black Banner quartermaster's record", "Forward the existing register with its date, scope and unknowns visible; do not turn an old mark into a new clearance.", "The player transmitted the existing mark with its limits. No new passage right or capacity finding was created.")
						]
					}
				1:
					return {
						"title": "THE PRICE OF THE CAUSEWAY · THE LOAD THAT WAS NOT COUNTED",
						"body": "At Greybridge, a separate return concerns the existing western stone crossing. It records a wagon axle with fresh scoring and repeats an older bridge mark, but does not establish whether the scoring came from the road, the wheel or prior damage. This is not assumed to be the same convoy or a continuous route from Grimwater. Edric distinguishes measured bridge conditions from a load estimate; Corvin records the damaged item and routes specialist metal work to Hadrik rather than claiming the forge. Tavian's Returning Line report names confirmed present, wounded, separated and unknown personnel instead of hiding uncertainty in a clean total. Gareth can assess an individual's safe handling and close-approach technique, not replace Aldwin's collective drills or Edran's examinations. Oswin reports actual bow, string and arrow condition and the limits of visibility; he cannot promise a shot through snow or stone. Brynn must decide whether the standard is useful from this sightline or merely exposes its bearer. Roderic commands the cavalry arm, Seraphine her assigned company, and Aldwin alone coordinates field deployment. The Greybridge report cannot validate Grimwater by analogy.",
						"choices": [
							_ten_character_story_choice("causeway_keep_heavy_held", "Keep the Unverified Heavy Crossing on Hold", 0, "Greybridge crossing record", "Preserve the existing crossing's load uncertainty until its current condition and intended axle are measured together.", "The player kept the unverified heavy crossing on hold; neither bridge failure nor route closure was inferred."),
							_ten_character_story_choice("causeway_record_load_classes", "Record Only the Passage Classes Actually Inspected", 0, "Greybridge crossing keeper and Banner roll", "Separate foot, rider, pack and wagon findings; do not extrapolate from one class to another.", "The player recorded only inspected passage classes. No larger load was certified by assumption."),
							_ten_character_story_choice("causeway_return_for_reinspection", "Return the Incomplete Load Record for Reinspection", 0, "Banner engineering and armoury registers", "Keep the axle defect, bridge observation and inspection date as separate entries until the missing comparison is completed.", "The player returned the incomplete record. The axle's cause and the crossing's capacity remain unresolved.")
						]
					}
				2:
					return {
						"title": "THE PRICE OF THE CAUSEWAY · WHAT THE RECORD CAN BEAR",
						"body": "At Blackthorne Keep, the ten officers assemble the reports without pretending that one signature settles every claim. Benedict can reconcile the Banner detachment's approved pay and receipts; he cannot authorize treasury spending or prove that a civil repair was paid. Ysabet retains disbursement authority. Garrick preserves any complaint about Banner conduct, identifies the unit and witnesses, and refers civil claims or High Court questions to Halric Sorne; he does not decide guilt or the civil right. Tavian refuses to call an unaccounted soldier present merely to close the roll. Corvin's serviceability tag does not replace Hadrik's forge work. Edric's load-specific report does not become a standing road certificate. Oswin's stores remain the existing stock targets, not a replenished reserve. Seraphine and Roderic retain their separate company and cavalry-arm remits. Brynn's standard remains a signal and memorial, not an order. The player must decide what the institution is prepared to certify—and what remains an open obligation.",
						"choices": [
							_ten_character_story_choice("causeway_publish_bounded_record", "Publish the Bounded Crossing Record", 0, "Keep Archive and Banner command", "Publish inspection dates, load classes, unresolved defects and responsible offices without upgrading an estimate into certification.", "The player published a bounded record. The unverified physical questions and named obligations remain open."),
							_ten_character_story_choice("causeway_refer_civil_claim", "Preserve Banner Evidence and Refer the Civil Claim", 0, "Garrick Morn and Halric Sorne", "Keep military evidence and custody within Banner procedure; submit civil property or jurisdiction questions to the independent High Court.", "The player preserved Banner evidence and referred the civil claim. No verdict, punishment or innocence finding was created."),
							_ten_character_story_choice("causeway_keep_record_open", "Keep the Record Open Until the Next Inspection", 0, "Harlan Wycliffe and the relevant existing road keepers", "Retain the outstanding inspection, serviceability and receipt obligations; a signed dispatch is not a repair, payment or delivery.", "The player left the record open. The campaign carries forward the named work rather than inventing a completed crossing.")
						]
					}
		"torsten_frostmane", "hakon_strom", "verena_bargewell", "brennan_oakhart", "rowena_briar", "edwyn_marr", "helena_veyrmark", "mira_solen", "gideon_marches", "mirena_vaust", "edric_aldricson", "zahra_khalid", "albrecht_silvermint", "valric_thornwall", "oswin_ironholt", "cedric_ashbourne", "lysa_quill", "hakon_beacon", "seraphine_varkhan":
			return _nine_lives_stage_data(arc_id, stage)
	return {}

func _nine_lives_stage_data(arc_id: String, stage: int) -> Dictionary:
	var title: String = ""
	var body: String = ""
	var ids: Array[String] = []
	var labels: Array[String] = []
	var holders: Array[String] = []
	var obligations: Array[String] = []
	var notes: Array[String] = []
	match arc_id:
		"torsten_frostmane":
			match stage:
				0:
					title = "THE GROUND BENEATH THE MARKER · THE LEANING STONE"
					body = "At Frostspire Bastion, thaw has exposed the base of an existing pasture marker. A fence post stands several paces away; the streambank has shifted, and two households disagree over seasonal access. Neither account is established as false. A marker's present position, a survey description and remembered use are different kinds of evidence. Torsten may represent northern concerns; he cannot create a court finding or invent a permanent boundary."
					ids = ["torsten_provisional_access","torsten_hold_strip","torsten_old_survey"]
					labels = ["Record a Non-Prejudicial Seasonal Access Arrangement","Hold Exclusive Use of the Disputed Strip Pending Measurement","Use the Oldest Authenticated Survey as a Limited Reference"]
					obligations = ["Keep temporary terms and both reservations; no ownership or permanent boundary is conceded.","Keep the disputed ground outside either household's exclusive claim until evidence is compared.","Identify the survey date and limits; it does not prove today's bank or unrecorded custom."]
					holders = ["The two affected households","Frostspire land stewards","Northern Assembly record-keeper"]
					notes = ["Torsten recorded a temporary arrangement without treating it as title.","Torsten held the strip provisionally; the seasonal inconvenience remained.","Torsten used the old survey as a limited reference, not a final adjudication."]
				1:
					title = "THE GROUND BENEATH THE MARKER · TWO HISTORIES"
					body = "The households bring an old survey reference, recollections of seasonal use and physical marks left by previous water levels. The old map may be accurate for its own time. The stream may have migrated gradually. Neither proposition settles the legal significance of the change. Torsten must choose how to test the claims without treating local custom as irrelevant or automatically conclusive."
					ids = ["torsten_compare_watercourse","torsten_preserve_alignment","torsten_record_testimony"]
					labels = ["Compare the Watercourse Against Earlier Physical References","Preserve the Recorded Alignment Until a Survey Can Be Made","Record Each Household's Account Separately"]
					holders = ["Frostspire survey witnesses","Northern Assembly clerk","The affected households"]
					obligations = ["Keep present erosion evidence separate from the historical property description.","Retain the old description as attributed history, not current measurement.","Attribute each recollection to its speaker and keep disagreement visible."]
					notes = ["Torsten requested a physical comparison; bank and legal boundary remain distinct.","Torsten preserved the historical alignment without certifying its current position.","Torsten kept both accounts separate; neither became a finding."]
				2:
					title = "THE GROUND BENEATH THE MARKER · THE GRASS THAT CANNOT WAIT"
					body = "The season advances while the ground remains disputed. A fair record cannot restore lost soil or make the pasture larger. Torsten must sign something useful without claiming knowledge he does not possess. A referral, temporary arrangement or unresolved record each carries a different cost; none guarantees acceptance."
					ids = ["torsten_nonprejudice_record","torsten_refer_claim","torsten_record_unresolved"]
					labels = ["Sign a Conditional Record With Both Claims Preserved","Refer the Disputed Claim to the Proper Existing Authority","Record the Failure to Reach Agreement"]
					holders = ["Frostspire Bastion archive","The competent land and court offices","Northern Assembly register"]
					obligations = ["Keep the boundary unresolved and preserve the limits of any temporary access.","Send attributed evidence onward; do not claim authority to decide title.","Preserve competing claims, the missing measurement and seasonal consequences."]
					notes = ["Torsten signed a conditional record; the marker did not settle the boundary.","Torsten referred the evidence; referral is not judgment or guaranteed remedy.","Torsten recorded the unresolved dispute without declaring either household dishonest."]
		"hakon_strom":
			match stage:
				0:
					title = "THE DEPTH WRITTEN IN MUD · THE SIXTH MARK"
					body = "At Kraken's Reach, the sounding lead returns with mud at a mark the chart treats as clear. A second sounding differs. Hakon must distinguish observed depth, tide, sounding position, vessel draft and chart datum. The discrepancy is not proof of a careless pilot, a moved channel or sabotage. No vessel has been ordered through the uncertain passage."
					ids = ["hakon_repeat_sounding","hakon_wait_tide","hakon_restrict_vessel"]
					labels = ["Request a Second Sounding at a Recorded Position","Wait for a Suitable Tide Before Reassessment","Restrict the Report to the Vessel Actually Measured"]
					holders = ["Kraken's Reach pilot service","Iron-Boom Fleet movement office","The vessel's master and pilot"]
					obligations = ["Record position, tide and method so measurements can be compared.","Keep passage undecided until water level and clearance can be reassessed.","State the loaded draft and observed conditions; do not generalize one vessel's result."]
					notes = ["Hakon requested a repeat sounding with conditions recorded; the chart remains unchanged.","Hakon chose to wait for a better measurement window; no sailing was guaranteed.","Hakon limited the assessment to the measured vessel and its loading condition."]
				1:
					title = "THE DEPTH WRITTEN IN MUD · KEEL AND TIDE"
					body = "The vessel's master provides the loading return. Freya Skarsdottir can explain hull form and draft, but ship design and a pilot's sounding do not supply the missing tide datum by themselves. Ballast, cargo and water level affect clearance. Hakon must choose the next assessment without treating a lighter manifest as proof that the channel is permanently safe."
					ids = ["hakon_lighten_manifest","hakon_tide_window","hakon_recheck_datum"]
					labels = ["Assess a Separately Declared Lighter Load","Set a Conditional Tide Window for Further Measurement","Reconcile the Chart's Reference Datum Before General Use"]
					holders = ["The vessel's master","Kraken's Reach pilot service","Skeld Admiralty chart office"]
					obligations = ["Keep the new declared load distinct from the original manifest.","Record observed water level and limits; the note is not passage authorization.","Keep chart datum and sounding conditions explicit."]
					notes = ["Hakon requested a load-specific reassessment; the original manifest was not rewritten.","Hakon recorded a conditional assessment window, not unrestricted clearance.","Hakon requested a datum reconciliation; the chart was not silently corrected."]
				2:
					title = "THE DEPTH WRITTEN IN MUD · THE PASSAGE REFUSED"
					body = "The Admiralty asks for a final note. Waiting costs a sailing window; loading less leaves goods behind; mistaken clearance can ground a vessel. The report must not turn the pilot into a scapegoat or Hakon's reputation into a measurement."
					ids = ["hakon_restricted_passage","hakon_hold_channel","hakon_return_to_harbour"]
					labels = ["Recommend Passage Only Under the Named Measured Conditions","Hold the Uncertain Passage Until Further Sounding","Return the Vessel to Its Existing Safe Berth"]
					holders = ["Skeld Admiralty movement register","Iron-Boom Fleet command staff","The vessel's master"]
					obligations = ["Keep any recommendation vessel-, load-, position- and tide-specific.","Preserve the unresolved report and the delay it creates.","Record return only to the existing berth; create no alternative destination."]
					notes = ["Hakon recommended only the conditions measured; no general channel guarantee was issued.","Hakon held the passage; the missed sailing window remained a real cost.","Hakon recorded return to the existing berth; no new route or destination was created."]
		"verena_bargewell":
			match stage:
				0:
					title = "THE ROPE THAT HELD · THE BROKEN STRAND"
					body = "At Five-Mouths Port, an older mooring line parts during a controlled repositioning. A secondary line catches the strain, preventing the vessel from striking the quay. Their surface appearance does not establish internal fibre condition, splice strength or batch service history. Verena must preserve evidence without declaring the entire guild's stock defective."
					ids = ["verena_quarantine_rope","verena_controlled_test","verena_lot_trace"]
					labels = ["Quarantine the Failed Line and Its Identifiable Batch","Arrange a Witnessed Test of a Retained Sample","Reconstruct the Line's Repair and Service Record"]
					holders = ["Five-Mouths Delta Syndicate storekeeper","The syndicate's rope-makers","The dock maintenance clerk"]
					obligations = ["Preserve the failed rope and traceable batch marks; do not condemn unexamined stock.","Record sample, method and limits before comparing it with the failed line.","Separate rope age, repair date, use and custody."]
					notes = ["Verena quarantined the failed line; the rest of the batch remained untested.","Verena requested a witnessed sample test; one result cannot certify every rope.","Verena ordered a maintenance trace; no worker was blamed from the failure alone."]
				1:
					title = "THE ROPE THAT HELD · THE UNRECORDED SPLICE"
					body = "The secondary line was repaired by a worker whose work is not yet entered in the guild's approved craft record. Its splice held in this operation, but one load does not establish general serviceability. The senior rope-maker argues that proof requires a controlled method; the worker argues that the existing record never described repairs actually being done."
					ids = ["verena_witness_splice","verena_supervised_splice","verena_suspend_use"]
					labels = ["Witness a Controlled Test of the Existing Splice","Request a Second Repair Under Supervision","Suspend Use of the Unrecorded Repair Pending Review"]
					holders = ["The rope-maker and repair worker","The guild's senior rope-maker","Five-Mouths Port maintenance office"]
					obligations = ["Record load, duration, condition and test limits.","Distinguish supervised work from independent certification.","Keep the repair out of service until its method and limits are documented."]
					notes = ["Verena commissioned a witnessed test; its result remained limited to that test.","Verena requested a supervised comparison without erasing the worker's contribution.","Verena withheld the unrecorded splice pending review."]
				2:
					title = "THE ROPE THAT HELD · THE NAME ON THE WORK"
					body = "The syndicate must record what happened without turning a successful catch into proof that every rope was sound. The worker's contribution can be acknowledged without inventing a qualification; the senior craftsperson's caution can be respected without erasing the hands that did the repair. Recognition, payment and certification are separate."
					ids = ["verena_credit_worker","verena_revise_standard","verena_keep_record_open"]
					labels = ["Attribute the Repair and Its Limits to the Worker","Refer the Craft Record for a Clearer Test Standard","Keep the Maintenance Finding Open Until Evidence Is Complete"]
					holders = ["Five-Mouths Delta Syndicate roll","The Five-Mouths guild council","Port maintenance register"]
					obligations = ["Recognize the work performed while leaving skill certification to the existing process.","Separate future criteria from any claim that this splice is certified.","Keep the failure, catch and unverified splice as separate entries."]
					notes = ["Verena recorded the worker's contribution without awarding an unearned qualification.","Verena referred the standard for review; no blanket qualification was created.","Verena left the finding open; uncertainty was not turned into blame."]
		"brennan_oakhart":
			match stage:
				0:
					title = "THE RIVER TOOK THE LINE · THE EXPOSED ROOTS"
					body = "At Stag's Leap, erosion has exposed a willow's roots and changed practical access to an existing meadow. An old marker now stands close to the water. Two households make competing claims. The visible bank is evidence of the present channel, not automatic proof of historical title."
					ids = ["brennan_mark_current_bank","brennan_preserve_claims","brennan_temporary_access"]
					labels = ["Record the Present Bank Separately From the Old Boundary","Preserve Both Households' Existing Claims Without Endorsement","Record Temporary Access Without Prejudice"]
					holders = ["Stag's Leap estate survey record","The affected households","Stag's Leap local stewards"]
					obligations = ["Map only observed erosion and current bank; do not convert it into title.","Keep both statements attributed and ownership unresolved.","Describe temporary access terms only; create no permanent easement."]
					notes = ["Brennan separated present bank observation from historical description.","Brennan preserved both claims; neither household was called dishonest.","Brennan documented temporary access without transferring land or water rights."]
				1:
					title = "THE RIVER TOOK THE LINE · THE TWO BANKS"
					body = "The households produce an old survey reference, accounts of continuous use and marks left by previous water levels. The old map may be accurate for its own time; the stream may have migrated gradually. Neither proposition settles legal significance. Brennan must test the claims without treating custom as irrelevant or automatically conclusive."
					ids = ["brennan_compare_surveys","brennan_collect_recollections","brennan_request_independent_survey"]
					labels = ["Compare the Existing Survey With Physical Evidence","Record the Households' Recollections Separately","Request an Independent Measurement of the Affected Ground"]
					holders = ["Stag's Leap survey witnesses","The affected households","The existing land-survey authority"]
					obligations = ["Keep dates and measurement methods visible.","Preserve who remembers what and when; recollection is not a survey.","Define the limited area and question; no new settlement or route is implied."]
					notes = ["Brennan requested a dated comparison; the records remain distinct.","Brennan preserved attributed recollections rather than inventing consensus.","Brennan requested a bounded survey; result and legal effect remain open."]
				2:
					title = "THE RIVER TOOK THE LINE · THE GROUND NO ONE OWNS TWICE"
					body = "The river has not returned the soil and the season will not wait for a perfect ruling. Brennan must decide whether to preserve an interim arrangement, refer the property question to the proper authority or record that no agreement has been reached. Stewardship cannot make the parties whole."
					ids = ["brennan_nonprejudice_access","brennan_refer_high_court","brennan_record_unresolved"]
					labels = ["Retain Temporary Access With Both Claims Preserved","Refer the Legal Boundary Question to the Competent Authority","Record the Disagreement and Loss of Practical Access"]
					holders = ["Stag's Leap local stewards","The proper land and court offices","Stag's Leap estate register"]
					obligations = ["Keep arrangements provisional, reviewable and separate from title.","Send attributed evidence onward without assuming judicial authority.","Preserve uncertainty and seasonal burden without assigning fault."]
					notes = ["Brennan retained limited access without settling ownership.","Brennan referred the question; no finding or remedy was guaranteed.","Brennan recorded unresolved access; no land was transferred."]
		"rowena_briar":
			match stage:
				0:
					title = "THE KILN THAT WENT QUIET · THE SHIFT INTERRUPTED"
					body = "At Thornhall, two workers report dizziness and another cannot clearly describe the task just completed near a working charcoal kiln. The kiln is hot; air condition is unknown. Heat, dehydration, smoke and combustion gases are different possible exposures. Symptoms do not establish one diagnosis."
					ids = ["rowena_stop_kiln","rowena_call_physician","rowena_quarantine_batch"]
					labels = ["Stop the Kiln and Keep the Work Area Clear","Call the Existing Physician and Preserve Exposure Observations","Isolate the Current Batch and Its Operating Record"]
					holders = ["Thornwald Timber and Charcoal Guild workers","The existing medical service","Thornwald guild storekeeper"]
					obligations = ["Record stoppage and affected area; restart is not presumed.","Record observed symptoms and times without assigning a diagnosis.","Keep the batch from being counted as accepted output until reviewed."]
					notes = ["Rowena stopped the operation; batch and schedule remained unresolved.","Rowena sought medical assessment without claiming a diagnosis.","Rowena isolated the batch; no output was credited or destroyed by the record."]
				1:
					title = "THE KILN THAT WENT QUIET · THE AIR THAT CANNOT BE SEEN"
					body = "The physician examines workers; the kiln and vents are inspected separately. Available evidence may establish exposure conditions without one cause. The foreman says the method is familiar; workers describe recurring discomfort; the foundry fears delay. No position is a diagnosis or safety clearance."
					ids = ["rowena_keep_kiln_closed","rowena_record_symptoms","rowena_inspect_ventilation"]
					labels = ["Keep the Kiln Closed Pending Independent Safety Review","Record Workers' Accounts Separately From Technical Inspection","Request a Technical Review of Airflow and Kiln Construction"]
					holders = ["Thornwald guild safety record","Existing medical service and guild clerk","Existing works and maintenance authority"]
					obligations = ["Do not treat familiarity or incomplete inspection as restart clearance.","Keep symptom reports, observations and technical findings separate.","Inspect airflow and operating conditions without asserting unmeasured gas levels."]
					notes = ["Rowena kept the kiln closed pending review; delay remained explicit.","Rowena kept medical reports separate from the kiln inspection.","Rowena requested technical inspection; cause remained unconfirmed."]
				2:
					title = "THE KILN THAT WENT QUIET · THE BATCH WE CANNOT SAVE"
					body = "The guild must decide what can honestly be recorded and what may be done next. A suspect batch may be lost; a restricted restart requires actual clearance; a revised process costs time and labour. Rowena cannot promise immediate recovery or restore the foundry's schedule."
					ids = ["rowena_discard_batch","rowena_request_independent_clearance","rowena_restrict_restart"]
					labels = ["Write Off the Suspect Batch and Preserve the Safety Record","Require Independent Clearance Before Any Restart","Record Conditions for a Restricted Restart Only After Checks Pass"]
					holders = ["Thornwald guild accounts","Thornwald works inspection record","The guild operating register"]
					obligations = ["Record batch as not accepted; do not invent its weight, value or disposal.","Keep the kiln closed until the competent existing authority certifies conditions.","State required checks; this choice itself is not clearance."]
					notes = ["Rowena refused to count suspect output; no quantity or payment was invented.","Rowena required independent clearance; no automatic recovery or restart was declared.","Rowena recorded conditional requirements; the kiln remained closed until met."]
		"edwyn_marr":
			match stage:
				0:
					title = "THE LAST FERRY BEFORE THE VERDICT · THE EMPTY LANDING"
					body = "At Valedorn, a hearing has reached its final witness as the ordinary ferry service prepares to close. The witness can stay only at a cost to work and household obligations; the opposing party fears another adjournment. The open courthouse is not the same as practical access."
					ids = ["edwyn_adjourn","edwyn_record_witness_staying","edwyn_seek_agreed_narrowing"]
					labels = ["Adjourn and Record the Witness's Actual Return Constraint","Continue Only if the Witness Freely Chooses to Remain","Ask Whether the Parties Will Narrow the Immediate Question"]
					holders = ["High Court hearing clerk","The witness and both parties","Both parties to the hearing"]
					obligations = ["Preserve unfinished evidence and actual reason for adjournment.","Record witness choice and disclosed costs; consent does not remove cost.","Record any actual agreement; do not invent a procedural shortcut."]
					notes = ["Edwyn adjourned rather than treating a missed ferry as consent.","Edwyn continued only on the witness's voluntary decision; burden remained visible.","Edwyn sought a narrower hearing; no consent or finding was presumed."]
				1:
					title = "THE LAST FERRY BEFORE THE VERDICT · THE PRICE OF STAYING"
					body = "The clerk compares actual hearing time, the witness's return options and the parties' submissions. The opposing side has a defensible interest in avoiding delay; the witness has a defensible interest in returning home. A correct procedure can still distribute inconvenience unfairly."
					ids = ["edwyn_record_actual_costs","edwyn_request_supplemental_record","edwyn_reassess_schedule"]
					labels = ["Record Time and Travel Burden Beside the Hearing Note","Request the Missing Statement Through Existing Procedure","Reassess the Hearing Schedule Before Further Evidence"]
					holders = ["High Court public registry","The hearing clerk and witness","High Court scheduling office"]
					obligations = ["Attribute practical costs without treating them as proof for either party.","Use existing procedure; create no new deposition mechanism.","Keep notice and actual availability visible."]
					notes = ["Edwyn recorded access burden as context, not as a merits finding.","Edwyn requested the statement through the existing process; evidence remained pending.","Edwyn asked the court to reassess timing; no rule was changed."]
				2:
					title = "THE LAST FERRY BEFORE THE VERDICT · THE CHAIR LEFT EMPTY"
					body = "Edwyn must preserve the case and acknowledge that court hours, travel time and household obligations shape participation. He cannot erase missed work or guarantee a ferry. The merits remain for the proper hearing."
					ids = ["edwyn_publish_access_limits","edwyn_refer_procedure_review","edwyn_keep_case_open"]
					labels = ["Publish the Practical Access Limits of the Hearing","Refer the Scheduling Problem for Review","Keep the Case Open Until Evidence Can Be Heard Fairly"]
					holders = ["High Court public registry","Competent High Court administration","High Court case register"]
					obligations = ["Describe hours and crossing limits without changing governing law.","Request review without unilaterally altering court rules.","Preserve unanswered evidence and the cost of delay."]
					notes = ["Edwyn made the access problem visible; the case remained undecided.","Edwyn referred the matter; no new procedure was enacted.","Edwyn left the case open; no party was declared guilty or vindicated."]
		"helena_veyrmark":
			match stage:
				0:
					title = "THE APOLOGY WITHOUT TRANSLATION · THE TWO SENTENCES"
					body = "At Silvercross, a diplomatic statement arrives in two languages. The translation is grammatically sound, but the social force differs. One delegation calls it an apology; the other hears regret without acceptance. Helena consults Ilyan Serat; neither interpreter nor chancery may know the absent author's private intention."
					ids = ["helena_publish_parallel_texts","helena_request_author_clarification","helena_certify_literal_only"]
					labels = ["Preserve Both Texts Side by Side in the Chancery Record","Request Clarification From the Statement's Author","Certify the Literal Translation With an Interpreter's Reservation"]
					holders = ["Veyrmark Neutrality Chancery","The issuing delegation","The receiving chancery clerk"]
					obligations = ["Keep original and translation together with attribution; make no equivalence claim.","Record that clarification is sought; infer no confession.","State the words and where social force remains uncertain."]
					notes = ["Helena preserved both texts; acceptance was not decided.","Helena requested clarification; silence is not an admission.","Helena certified the literal translation and attached its limits."]
				1:
					title = "THE APOLOGY WITHOUT TRANSLATION · MEANING BETWEEN WORDS"
					body = "The issuing delegation says it intended courtesy, not confession. The recipient says courtesy cannot repair the injury. Helena reviews attributed wording and any clarification actually received. Ilyan can explain possibilities, not read an absent author's mind."
					ids = ["helena_keep_intent_unattributed","helena_record_receipt_order","helena_seek_mutual_wording"]
					labels = ["Leave Private Intention Unattributed","Record the Exact Receipt and Translation Sequence","Invite Both Parties to Agree a Separate Public Formulation"]
					holders = ["Veyrmark Neutrality Chancery","The chancery custody clerk","Both diplomatic delegations"]
					obligations = ["Keep the author responsible for any explanation not yet supplied.","Keep each received version, timestamp and translator role distinct.","A proposed formulation is not acceptance unless both parties agree."]
					notes = ["Helena declined to attribute an intent the record could not establish.","Helena recorded sequence; custody and meaning remained separate.","Helena proposed mutual review; no agreement was presumed."]
				2:
					title = "THE APOLOGY WITHOUT TRANSLATION · THE RECORD THAT REFUSES TO CHOOSE"
					body = "The chancery must close its procedural note without deciding the political dispute. Helena can certify translation but not intent; append a recipient's reservation; or decline to record an accepted apology. None turns neutrality into indifference."
					ids = ["helena_certify_translation_not_intent","helena_append_dissent","helena_withhold_acceptance"]
					labels = ["Certify the Words and Exclude an Intent Finding","Append the Recipient's Unaccepted Interpretation","Withhold Any Chancery Note of Accepted Apology"]
					holders = ["Veyrmark Neutrality Chancery","The receiving delegation","Veyrmark public record"]
					obligations = ["Keep translation, authorial intent and recipient acceptance separate.","Attribute the reservation without making it Veyrmark's conclusion.","Record that acceptance was not established; infer no hostility."]
					notes = ["Helena certified wording only; no apology or confession was declared.","Helena preserved the recipient's dissent as attributed statement.","Helena withheld an acceptance note; disagreement remained open."]
		"mira_solen":
			match stage:
				0:
					title = "THE DATE THAT HAD TWO MORNINGS · THE EXPIRED DATE"
					body = "At Falcrest, a work crew is refused because one sealed instruction appears to say the deadline has passed. A second copy supports the view that a further day remains. Both carry the genuine seal. The ambiguity concerns how the day of receipt is counted; neither copy is presumed forged."
					ids = ["mira_suspend_enforcement","mira_preserve_versions","mira_hear_reliance"]
					labels = ["Suspend Adverse Enforcement of the Ambiguous Deadline","Preserve Both Sealed Versions and Receipt Records","Hear How Each Office and Applicant Relied on the Wording"]
					holders = ["Avarran Pass Council clerks","Avarran Chancery archive","The affected offices and applicant"]
					obligations = ["Preserve the copies and defer adverse findings until wording is clarified.","Retain exact versions and receipt dates before correction.","Attribute each interpretation; a clerk's reading is not proof of bad faith."]
					notes = ["Mira suspended adverse enforcement; no claim was automatically granted.","Mira preserved both versions; authenticity did not resolve ambiguity.","Mira recorded reliance without declaring either interpretation dishonest."]
				1:
					title = "THE DATE THAT HAD TWO MORNINGS · THE TWO CALCULATIONS"
					body = "Receipt marks show when notice arrived; the copies do not state whether that day is included. One office used the calendar date, another counted the following morning. Mira must separate prospective wording from the past dispute."
					ids = ["mira_compare_receipt_dates","mira_issue_prospective_rule","mira_refer_past_case"]
					labels = ["Compare Original Receipt Marks Before Drafting a Correction","Draft a Clear Prospective Date-Counting Instruction","Refer the Past Dispute Under the Existing Rule"]
					holders = ["Avarran Chancery registry","Avarran Pass Council","The competent Avarran authority"]
					obligations = ["Keep delivery date, clerk's mark and calculation method together.","State future rule and effective date; do not apply retroactively by implication.","Do not let future correction substitute for a lawful past decision."]
					notes = ["Mira requested a receipt-led comparison; deadline remained disputed.","Mira drafted a prospective clarification; earlier cases remained open.","Mira referred the past dispute; the new wording did not decide it."]
				2:
					title = "THE DATE THAT HAD TWO MORNINGS · THE CHANCELLOR'S CORRECTION"
					body = "The correction is ready for public issue. It can prevent repetition but cannot refund wages or restore lost days. Mira must decide how plainly to acknowledge the chancellery's part while preserving the distinction between a prospective instruction and a past remedy."
					ids = ["mira_publish_correction","mira_keep_past_case_open","mira_record_chancellery_responsibility"]
					labels = ["Publish the Prospective Correction With Both Prior Readings Disclosed","Keep the Earlier Applicant's Case Open for Its Own Review","Sign the Correction With the Drafting Failure Recorded"]
					holders = ["Avarran public notice register","The affected applicant and competent office","Avarran Chancery archive"]
					obligations = ["Disclose competing readings; preserve them as historical records.","Do not turn a general correction into automatic remedy or denial.","Acknowledge ambiguity without inventing compensation or deciding a claim."]
					notes = ["Mira published the correction and disclosed the earlier readings.","Mira kept the past case open; no retroactive entitlement was created.","Mira attached responsibility for unclear wording to the chancellery record."]
		"gideon_marches":
			match stage:
				0:
					title = "THE HOUR THE RIVER WAS CALLED WRONG · THE WET STORE"
					body = "At Thornwall Keep, a storekeeper moved some sacks after a warning. Upstream observation, messenger departure and town receipt do not share one clear time label. Water has reached the lower storage area, but no quantity or loss has been counted. Gideon must distinguish what was observed, sent, received and understood."
					ids = ["gideon_reconstruct_relay","gideon_inspect_stores","gideon_publish_uncertain_warning"]
					labels = ["Reconstruct the Existing Message and Relay Sequence","Inspect the Affected Store Before Recording Any Loss","Issue an Attributed Warning With Its Uncertainty Stated"]
					holders = ["Marcher League messenger and watch records","The local storekeeper","The affected free town"]
					obligations = ["Keep observation, departure, relay and receipt times separate.","Count only physically inspected stock and distinguish damp from total loss.","State observation and timing limits; do not present forecast as fact."]
					notes = ["Gideon reconstructed the relay; no hostile interference was inferred.","Gideon requested a physical count; no quantity or loss was assumed.","Gideon issued a qualified warning; the town's interpretation remained its own."]
				1:
					title = "THE HOUR THE RIVER WAS CALLED WRONG · THE BELL AND THE GAUGE"
					body = "Gideon compares gauge notes, local bell conventions and courier marks. One town may have understood a warning as observation time; another as expected arrival. Dragomir Vuković can offer a frontier account, but cannot certify what every settlement heard. No new watch station or relay route is created."
					ids = ["gideon_trial_time_labels","gideon_preserve_local_bells","gideon_request_town_consent"]
					labels = ["Trial Explicit Observation and Receipt Labels in the Existing Record","Preserve Local Bell Conventions With a Written Explanation","Ask for Express Town Consent Before Any Shared Standard"]
					holders = ["Voluntary Marcher town clerks","The participating free towns","The Marcher League assembly"]
					obligations = ["Keep the trial local and identified; impose no League-wide rule without consent.","Record what each signal means locally and where it may differ.","Each town must provide its own mandate; attendance is not a vote."]
					notes = ["Gideon proposed a limited recording trial; no common system was compulsory.","Gideon preserved local conventions while making their limits explicit.","Gideon sought valid mandates; no town was counted as consenting by attendance."]
				2:
					title = "THE HOUR THE RIVER WAS CALLED WRONG · THE COMMON WARNING"
					body = "The League must decide whether it can use shared descriptions without dictating every local signal. A voluntary standard may improve comparison but takes time; local practice preserves autonomy but remains difficult to compare. The warning did not become useless because it was late."
					ids = ["gideon_propose_voluntary_standard","gideon_return_to_assembly","gideon_preserve_local_protocols"]
					labels = ["Propose a Voluntary Time-Label Standard for Consenting Towns","Return the Proposal to the Assembly With Relay Evidence","Preserve Existing Local Protocols and Record Their Limits"]
					holders = ["Marcher League assembly","Marcher League assembly","The Marcher Free Towns"]
					obligations = ["Require valid consent and preserve non-participating local practice.","Show delay and record limits before seeking a mandate.","Create no common obligation where consent has not been given."]
					notes = ["Gideon proposed a voluntary standard; no town's autonomy or vote was presumed.","Gideon returned evidence to the assembly; unity was not declared by rhetoric.","Gideon retained local protocols and documented communication limits."]
		"mirena_vaust":
			match stage:
				0:
					title = "THE PRICE OF SILENCE · THE PURSE ON THE TABLE"
					body = "At Valedorn, six copper pieces, a pawn ticket and a strip of blue wool are laid before Mirena Vaust. A woman says her brother served as a source and that the household never received the support recorded as paid. The account proves a release to an intermediary, not delivery to the family. The source's present whereabouts and identity remain protected and unknown. Mirena has no authority to spend the Crown treasury or expose a source."
					ids = ["mirena_separate_account","mirena_seal_source","mirena_seek_isolde_review"]
					labels = ["Separate the Intermediary's Receipt From Household Receipt","Keep the Source File Sealed While Reviewing the Payment Trail","Request Isolde's Authorization for a Bounded Household Review"]
					holders = ["Valedorn intelligence accounts","Mirena Vaust and the protected source custodian","Queen Isolde and the existing Crown account authority"]
					obligations = ["Do not equate payment to an intermediary with receipt by a household.","Protect source identity while examining only the records lawfully available.","Refer any Crown expenditure to the authority that already controls it."]
					notes = ["Mirena separated the payment stages; no source identity or delivery was established.","Mirena kept the source file sealed; confidentiality did not decide the family claim.","Mirena requested a bounded review; no treasury payment was authorized by the request."]
				1:
					title = "THE PRICE OF SILENCE · THE HOUSEHOLD THAT CANNOT BE NAMED"
					body = "The surviving account contains a release mark and an intermediary's signature. The woman's pawn ticket supports a household need but does not prove the promised sum. A copied ledger is not an independent witness. Mirena must distinguish what can be checked from what must remain sealed."
					ids = ["mirena_bounded_summary","mirena_keep_source_sealed","mirena_refer_relief_separately"]
					labels = ["Prepare a Bounded Account Summary Without Naming the Source","Retain the Sealed File and Request a Second Independent Payment Record","Refer the Family's Relief Claim Separately From Intelligence Service"]
					holders = ["The affected household","The protected source custodian","Existing Crown relief authority"]
					obligations = ["State only what the reviewed account supports; do not reveal an identity by implication.","Seek independent provenance rather than a repeated copy of the same entry.","Do not condition humanitarian consideration on further intelligence service."]
					notes = ["Mirena issued a bounded summary; the source remained unidentified.","Mirena retained the sealed file; no inference about the source's fate was made.","Mirena separated relief from recruitment; no relief or payment was presumed."]
				2:
					title = "THE PRICE OF SILENCE · RELIEF WITHOUT RECRUITMENT"
					body = "The procedural note must close without pretending that every amount reached its destination. Isolde may authorize a review; Mirena cannot authorize her funds. The household may keep its claim open. A source's family owes no further service because one person once served."
					ids = ["mirena_publish_bounded_finding","mirena_keep_claim_open","mirena_separate_future_relief"]
					labels = ["Publish the Bounded Finding With Its Unresolved Receipt Gap","Keep the Household Claim Open for New Independent Evidence","Recommend a Separate Relief Procedure Unrelated to Recruitment"]
					holders = ["Valedorn intelligence archive","The affected household and competent reviewer","Queen Isolde and the existing Crown relief authority"]
					obligations = ["Do not turn a missing receipt into a finding of theft or innocent intent.","Name the missing evidence and preserve the original account without rewriting it.","Any future relief needs separate authority, funding and consent."]
					notes = ["Mirena published only the supported finding; the source's identity and fate remained sealed.","Mirena kept the household claim open; no guilt or payment was invented.","Mirena recommended separation of relief from service; no appropriation was created."]
		"edric_aldricson":
			match stage:
				0:
					title = "THE LIVERY BETWEEN TWO HOUSES · THE COAT WITH TWO COLOURS"
					body = "At Valedorn, two household clerks refuse to sign the same wage roll. A seamstress holds a coat repaired in two colours of thread. The work crossed the royal and Queen Dowager's households; the records do not establish which office accepted the final work or owes the disputed month. Edric recognizes the worker from childhood but cannot command either household."
					ids = ["edric_audit_service_roll","edric_pause_household_transfer","edric_request_joint_account"]
					labels = ["Reconcile Actual Shifts, Orders and Accepted Work","Pause the Disputed Transfer Pending a Household Review","Request a Joint Statement From the Two Existing Household Offices"]
					holders = ["Valedorn household wage clerks","Royal household and Queen Dowager's household","Queen Isolde's and Queen Dowager Elenora's existing household offices"]
					obligations = ["Count work actually performed; a roll is not proof that two offices accepted the same task.","Preserve the disputed liability without withholding undisputed wages by assumption.","Request a comparison; Edric cannot compel either household to agree."]
					notes = ["Edric requested an hours-and-orders reconciliation; allegiance was not inferred.","Edric asked that the transfer be paused only for the disputed entry; no household was taken over.","Edric sought a joint account; no joint authority was created."]
				1:
					title = "THE LIVERY BETWEEN TWO HOUSES · THE UNPAID MONTH"
					body = "The first comparison shows where the seamstress worked, but not which household accepted every repair. Another servant prefers the royal household; a third wants to remain with Elenora's staff. Their choices are not a vote for a claimant. The offices must separate work, payment and allegiance."
					ids = ["edric_record_actual_hours","edric_invite_servant_preferences","edric_separate_liabilities"]
					labels = ["Record Each Servant's Actual Hours and Accepted Work","Invite Each Worker to State a Preference Freely and Privately","Keep Each Household's Wage Liability Separate Pending Review"]
					holders = ["The two household wage rolls","The affected servants","Royal and Queen Dowager's household treasuries"]
					obligations = ["Record the actual task and receiving office; do not double-charge a wage.","Do not require a worker to declare political loyalty in order to be heard.","Preserve separate liabilities and authorized payment responsibility."]
					notes = ["Edric recorded actual service; disputed acceptance remained open.","Edric invited preferences without making them a political declaration.","Edric kept each liability separate; no new household budget was created."]
				2:
					title = "THE LIVERY BETWEEN TWO HOUSES · THE LIVERY WITHOUT AN OATH"
					body = "The palace can issue a more legible service schedule, but it cannot decide the private loyalties of its workers. A schedule needs duties, term, paying office and a review date. If the two households refuse it, the record must show that refusal rather than pretend to have solved the dispute."
					ids = ["edric_issue_term_schedule","edric_refer_disputed_liability","edric_record_no_allegiance"]
					labels = ["Recommend a Time-Limited Service Schedule With Named Duties","Refer the Disputed Month to the Competent Household Authority","Record Expressly That Employment Requires No Political Allegiance"]
					holders = ["The two existing household offices","The office legally responsible for the disputed wage","Valedorn household service register"]
					obligations = ["A schedule requires agreement and cannot create a new household authority.","Refer only the disputed liability; undisputed work remains separately recorded.","No servant's work, residence or wage proves support for a claimant."]
					notes = ["Edric recommended a bounded schedule; neither household was compelled to accept it.","Edric referred the wage question; no payment was presumed.","Edric recorded that service is not allegiance; no claimant gained support."]
		"zahra_khalid":
			match stage:
				0:
					title = "THE RECEIPT THAT SURVIVED · THE SECOND CLAIM"
					body = "At Aurevannis, a provincial merchant presents a receipt bearing a collector's mark. The central register still lists the debt as unpaid, while a second claimant holds a transferred instrument. The receipt may record payment before discharge was entered; the transferred claim may also be legitimate. Zahra must prevent a duplicate demand without deciding title from one paper."
					ids = ["zahra_hold_duplicate_collection","zahra_compare_receipts","zahra_hear_claimant_separately"]
					labels = ["Hold Duplicate Collection While the Existing Records Are Compared","Compare the Original Collector's Return With the Merchant's Receipt","Hear the Claimant Separately Without Deciding Ownership"]
					holders = ["Ashen Treasury collection office","Aurevannis Treasury and provincial collector","The registered holder of the transferred instrument"]
					obligations = ["Do not demand the same obligation twice while the discharge record is unresolved.","Preserve original provenance, amount, date and collector authority.","Give the holder a fair hearing; a demand is not proof of title."]
					notes = ["Zahra held duplicate collection pending review; the debt was not cancelled by default.","Zahra requested a provenance comparison; neither receipt was treated as conclusive alone.","Zahra heard the holder separately; no fraud or entitlement was presumed."]
				1:
					title = "THE RECEIPT THAT SURVIVED · THE MISSING DISCHARGE"
					body = "The collector's return contains a received amount but no clear discharge mark. A second copy repeats the debt; it may be derived from the same original. Zahra must distinguish payment, transfer, entry and legal extinguishment. Repeating a ledger is not a second independent witness."
					ids = ["zahra_match_collector_book","zahra_preserve_both_claims","zahra_refer_title_question"]
					labels = ["Match the Collector's Book Against the Treasury Receipt","Preserve Both Claims Until Transfer and Payment Provenance Are Checked","Refer the Title and Discharge Question to the Competent Legal Authority"]
					holders = ["Provincial collector and Treasury reconciliation clerk","Treasury claim register and claimant","Existing Ashen legal authority"]
					obligations = ["Keep amount received, amount transferred and cancellation status distinct.","Do not erase a holder's asserted right merely because another paper survives.","Only the competent authority may determine disputed title or enforceability."]
					notes = ["Zahra reconciled the entries without assuming that a discharge had occurred.","Zahra preserved the competing claims; no second payment was demanded by inference.","Zahra referred title; the Treasury made no judicial finding."]
				2:
					title = "THE RECEIPT THAT SURVIVED · THE DEBT THAT CANNOT BE COLLECTED TWICE"
					body = "The reconciliation can state what the Treasury received and what remains disputed. It cannot settle a missing term by rhetoric. Zahra must distinguish any proved discharge from the balance still subject to review, and make the procedure clearer for future claims."
					ids = ["zahra_cancel_proved_debt","zahra_continue_claim_review","zahra_publish_reconciliation_rule"]
					labels = ["Cancel Only the Portion Proved Discharged","Keep the Disputed Claim Open for Its Own Review","Publish a Prospective Rule Separating Payment, Transfer and Discharge"]
					holders = ["Ashen Treasury register","The holder and competent legal authority","Aurevannis Chancery and Treasury clerks"]
					obligations = ["Cancel no more than the amount and scope established by evidence and lawful authority.","Preserve the claimant's opportunity to prove the transferred right.","A prospective rule cannot decide the earlier dispute or create new revenue."]
					notes = ["Zahra limited cancellation to the proven discharge; no interest or sum was invented.","Zahra kept the disputed claim open; no automatic denial was entered.","Zahra proposed a clearer procedure; no past finding was altered."]
		"albrecht_silvermint":
			match stage:
				0:
					title = "THE QUEUE AT THE COUNTING HOUSE · THE FIRST WITHDRAWAL"
					body = "At Silvercross, the first depositor asks for his coins and the second asks whether the first has received them. The guild holds loans, claims and collateral, but its immediately available coined silver is limited. Albrecht must distinguish cash on hand from receivables, collateral and book balances. No insolvency or solvency finding is assumed."
					ids = ["albrecht_count_ready_coin","albrecht_open_withdrawal_register","albrecht_request_independent_assay"]
					labels = ["Count Coin Physically Available for Immediate Payment","Open a Register of Requests and Their Existing Contractual Terms","Request an Independent Assay and Custody Review of Claimed Liquid Assets"]
					holders = ["Silvercross Banking Guild vault","The depositors and guild cashier","Silvercross Banking Guild and its existing custodians"]
					obligations = ["Separate coin in the chest from assets that cannot be realized today.","Record each request's terms and order without inventing a priority rule.","A valuation is not proof that an asset can be paid out immediately."]
					notes = ["Albrecht ordered a physical coin count; no reserve was replenished.","Albrecht opened the request register; contractual priority remained to be examined.","Albrecht requested an assay; no insolvency verdict was declared."]
				1:
					title = "THE QUEUE AT THE COUNTING HOUSE · THE ORDER OF PAYMENT"
					body = "The coin count is smaller than total book balances. A large client requests priority; smaller depositors want to know whether their money remains available. A book transfer may be useful to a merchant and useless to someone who needs coin. Albrecht cannot offer a transfer without consent or invent a legal withdrawal order."
					ids = ["albrecht_publish_contractual_queue","albrecht_limit_withdrawals_under_rule","albrecht_offer_transfer_by_consent"]
					labels = ["Publish the Queue Under Existing Contractual Terms","Maintain a Temporary Limit Only Under an Applicable Reviewed Rule","Offer a Book Transfer Only Where the Depositor Freely Accepts"]
					holders = ["Silvercross Banking Guild and depositors","Competent existing financial and legal authority","The individual depositor"]
					obligations = ["Show the terms used; do not rank depositors by political influence.","A limit requires an existing lawful basis and review; it is not created by the story.","A book transfer cannot be forced on someone who requires coin."]
					notes = ["Albrecht published only the supported contractual queue; no payment was made by the record.","Albrecht requested review of a possible limit; no new rule was invented.","Albrecht offered transfer only by consent; no depositor's balance changed."]
				2:
					title = "THE QUEUE AT THE COUNTING HOUSE · THE PUBLIC ACCOUNT"
					body = "The Guild must say what can be paid now, what is tied up in claims and what remains uncertain. A public statement may preserve confidence or expose weakness. Albrecht can state measured liquidity, refer the institution's position to competent authority, or maintain limited operations under existing terms. An honest report cannot guarantee survival."
					ids = ["albrecht_bounded_liquidity_statement","albrecht_refer_solvency_review","albrecht_keep_guild_limited"]
					labels = ["Issue a Bounded Liquidity Statement With Its Date and Limits","Refer the Guild's Position for Existing Legal and Financial Review","Keep Operations Limited Under Existing Terms and Record Outstanding Obligations"]
					holders = ["Silvercross Banking Guild public account","Competent Veyrmark legal and financial authority","Silvercross Banking Guild and its depositors"]
					obligations = ["State cash, assets and liabilities separately; do not guarantee future payment.","Refer the evidence without declaring insolvency or creating a bailout.","No new deposit, loan, reserve or state rescue is presumed."]
					notes = ["Albrecht issued a bounded account; solvency and recovery remained undecided.","Albrecht referred the position; no rescue or closure was authorized by the request.","Albrecht kept operations limited; no contract, balance or asset was changed."]
		"valric_thornwall":
			match stage:
				0:
					title = "THE WOOD THAT WOULD NOT GROW BACK · THE EARLY COUPE"
					body = "At the Monolith, a forester places a fresh stump beside the old cutting schedule. The stand was cut before the planned rotation. Villages need fuel; charcoal burners need a reliable supply; ironworkers need charcoal; the forester warns that another cut may damage the next cycle. The schedule is not a measurement of the wood remaining."
					ids = ["valric_inspect_coupe","valric_map_household_fuel","valric_retain_rotation_schedule"]
					labels = ["Inspect the Existing Cutting Section and Its Remaining Stock","Map Household Fuel Needs Against the Woodland Schedule","Retain the Current Rotation While Separate Evidence Is Collected"]
					holders = ["Northern Marches foresters","Affected villages and household representatives","Marquess Valric Thornwall's existing land office"]
					obligations = ["Inspect the actual stand; no timber volume is assumed from the schedule alone.","Distinguish domestic fuel need from industrial charcoal demand.","Do not convert a planned rotation into proof of current regeneration."]
					notes = ["Valric requested an inspection; no harvest or land change occurred.","Valric asked for a household fuel return; no reserve was created.","Valric retained the schedule pending evidence; future yield remained unknown."]
				1:
					title = "THE WOOD THAT WOULD NOT GROW BACK · THE EMPTY HEARTH"
					body = "The forester's report supports a depleted compartment but does not establish that every customary cutting claim is invalid. One village asks for fuel access; a charcoal burner argues that a restriction will close his work. Valric must weigh immediate household need against the future stand without pretending one group bears no cost."
					ids = ["valric_restrict_depleted_stand","valric_set_measured_access","valric_leave_cutting_open"]
					labels = ["Restrict the Demonstrably Depleted Stand Pending Review","Set a Measured Access Window With a Review Date","Leave the Disputed Cutting Open Pending Separate Witness Accounts"]
					holders = ["Northern Marches land office and foresters","Affected villages and woodland custodians","Customary users and estate representatives"]
					obligations = ["Limit only the inspected compartment and state the review basis.","Record the quantity and duration actually authorized; no unlimited fuel right is created.","Keep allegations, custom and physical damage distinct until reviewed."]
					notes = ["Valric restricted only the inspected stand; no wider woodland ban was declared.","Valric proposed bounded access; no timber was delivered.","Valric kept the dispute open; no household or forester was declared dishonest."]
				2:
					title = "THE WOOD THAT WOULD NOT GROW BACK · THE GENERATIONAL ACCOUNT"
					body = "The current cutting schedule cannot restore a stand already taken too early. Valric must decide what guidance to place in the next rotation without pretending that woodland growth is immediate or that household fuel need ends at the boundary of an estate."
					ids = ["valric_publish_coppice_cycle","valric_review_fuel_exception","valric_refer_customary_claim"]
					labels = ["Publish a Prospective Coppice and Standards Rotation","Refer Household Fuel Exceptions for Review Under Existing Local Authority","Preserve the Customary Claim for Independent Review"]
					holders = ["Northern Marches foresters and land office","Existing local household and land authority","Competent customary and legal authority"]
					obligations = ["A rotation describes future management; it cannot promise immediate regrowth.","Any exception must name who authorizes it and what resource is available.","Do not convert a management schedule into a legal ruling on custom."]
					notes = ["Valric published a prospective cycle; no woodland stock was created.","Valric referred household need; no fuel allocation was presumed.","Valric preserved the claim for review; no title or right was transferred."]
		"oswin_ironholt":
			match stage:
				0:
					title = "THE FURNACE MUST GO COLD · THE INSPECTION SLATE"
					body = "At Ironvale, the furnace master presents an inspection slate. Charcoal deliveries are incomplete, the lining needs examination and the production schedule assumes labour that has not been confirmed. A reduced run may be possible; the full order cannot be accepted merely because the expected output is written down."
					ids = ["oswin_inspect_furnace_fuel","oswin_controlled_shutdown","oswin_reduce_to_verified_capacity"]
					labels = ["Inspect the Existing Furnace, Fuel Return and Confirmed Labour","Authorize a Controlled Shutdown Pending Maintenance Review","Reduce the Production Run to Capacity the Existing Crew Can Support"]
					holders = ["Ironvale furnace master","Ironvale works and maintenance authority","The existing works contract office"]
					obligations = ["Separate fuel on hand, fuel promised and fuel accepted.","A shutdown is not a repair or permission to restart.","Record any reduced schedule only against inspected capacity."]
					notes = ["Oswin requested a physical inspection; no output was certified.","Oswin authorized a controlled pause; no repair or restart was assumed.","Oswin requested a bounded run; no production quantity was invented."]
				1:
					title = "THE FURNACE MUST GO COLD · THE LAST HEAT"
					body = "The inspection distinguishes the working furnace from the section requiring maintenance. Workers need wages; the contract requires an output date; the charcoal supply cannot support the original schedule. Oswin must state which obligation can be met and which must be renegotiated."
					ids = ["oswin_defer_run_for_maintenance","oswin_request_specification_change","oswin_record_delivery_default"]
					labels = ["Defer the Next Run Until the Existing Maintenance Check Is Complete","Request a Revised Specification From the Contracting Authority","Record the Likely Delivery Default Without Hiding Its Cause"]
					holders = ["Ironvale works maintenance authority","The existing contracting office","The contract parties and wage clerk"]
					obligations = ["No restart occurs merely because a date arrives.","A revised specification requires agreement by the existing contract authority.","Distinguish forecast delay from an actual missed delivery."]
					notes = ["Oswin deferred the run pending maintenance; no output or restart was presumed.","Oswin requested a revision; no client agreement was invented.","Oswin recorded the risk; no default finding was entered before the date."]
				2:
					title = "THE FURNACE MUST GO COLD · THE MEN AFTER THE FIRE"
					body = "A safe restart requires the competent maintenance review. The contracting authority may accept a revised schedule or pursue its existing remedy. Workers still need wages, and the guild cannot turn a safety decision into a promise of prosperity."
					ids = ["oswin_restart_after_clearance","oswin_reschedule_contract","oswin_refer_wage_liabilities"]
					labels = ["Require Existing Technical Clearance Before Restart","Seek a Revised Delivery Schedule Under the Existing Contract","Refer Worker Wage and Contract Liabilities to Their Competent Offices"]
					holders = ["Ironvale works maintenance authority","The existing contract parties","Ironvale wage clerk and competent legal authority"]
					obligations = ["This choice is not itself a safety clearance or repair.","Any new schedule requires agreement; a promise is not production.","Keep wage liabilities distinct from the client's delivery claim."]
					notes = ["Oswin required clearance; the furnace remained subject to inspection.","Oswin requested a revision; no contract was amended by the dispatch.","Oswin referred the liabilities; no wage or compensation was paid automatically."]
		"cedric_ashbourne":
			match stage:
				0:
					title = "THE LAST SHEAF · THE FIELD BEFORE SUNDOWN"
					body = "At Valedorn, families arrive to gather what remains after the harvest. The estate steward says the field has not been released; the households say the practice is customary. The landowner fears damage, while the families depend on the residual crop. The season's custom, the harvest schedule and the current boundary have not yet been reconciled."
					ids = ["cedric_record_customary_basis","cedric_hold_field_entry","cedric_hear_estate_schedule"]
					labels = ["Record the Customary Basis Separately From the Estate Schedule","Hold Entry Until the Boundary and Existing Terms Are Checked","Hear the Steward's Harvest Account Before Determining What Remains"]
					holders = ["Affected western households","The estate and its existing steward","The estate harvest register"]
					obligations = ["Attribute custom to its witnesses; do not declare a universal right.","A temporary hold is not a permanent denial or title finding.","An estate schedule does not by itself settle customary access."]
					notes = ["Cedric recorded the claimed custom; no legal entitlement was presumed.","Cedric held entry pending review; no theft finding was made.","Cedric requested the actual harvest account; no grain was allocated."]
				1:
					title = "THE LAST SHEAF · THE RIGHT OF THE EMPTY FIELD"
					body = "Witnesses disagree about when the field becomes available and which households have used it. The landowner has a defensible interest in preventing damage; the families have a defensible interest in the custom they describe. A measured window may protect both or burden the poorest household most."
					ids = ["cedric_request_witness_statements","cedric_define_provisional_window","cedric_refer_custom_to_court"]
					labels = ["Request Separate Witness Statements About Prior Practice","Propose a Measured Provisional Access Window if Existing Authority Permits","Refer the Custom Question to the Competent Court"]
					holders = ["Western household witnesses","The estate and customary users","The competent western court"]
					obligations = ["Record what each witness personally saw and when.","A provisional window requires existing authority and actual agreement; no universal rule is created.","The referral does not decide the custom or compel a result."]
					notes = ["Cedric requested separate accounts; no witness was treated as speaking for all.","Cedric proposed a bounded arrangement; neither party was forced to accept it.","Cedric referred the question; the court's finding remained open."]
				2:
					title = "THE LAST SHEAF · THE AUTHORITY OF THE HARVEST"
					body = "The hearing must distinguish estate ownership, customary use, harvest completion and the quantity actually left in the field. Cedric can issue a prospective protocol within existing authority, preserve competing accounts or request review where political allies hold an interest in the land."
					ids = ["cedric_publish_seasonal_protocol","cedric_preserve_claim_disagreement","cedric_review_beneficiary_conflict"]
					labels = ["Publish a Prospective Seasonal Protocol Under Existing Authority","Preserve the Competing Claims Without Declaring Theft or Entitlement","Request Review Where a Political Ally Benefits From the Restriction"]
					holders = ["Western estate and village records","Affected households and landowner","Existing western review authority"]
					obligations = ["State the season, location, parties and review date; do not apply it as universal law.","Keep disputed rights open and attributed.","Disclose the conflict and refer it; do not decide the case by personal interest."]
					notes = ["Cedric proposed a prospective protocol; no past harvest right was rewritten.","Cedric preserved the disagreement; no grain or title changed hands.","Cedric referred the conflict; no finding against an ally was presumed."]
		"lysa_quill":
			match stage:
				0:
					title = "THE NOTICE THAT NEVER REACHED THE MARKET · THE SILENT MARKET"
					body = "At Valedorn, a municipal order changes market access during repairs. The notice was entered and posted at the guildhall, but traders arrive with perishable goods and hired carts and say they never received the information. The clerk says the ordinance was published. Lysa must distinguish formal posting from practical notice."
					ids = ["lysa_verify_posting_places","lysa_preserve_trader_statements","lysa_hold_new_penalties"]
					labels = ["Verify the Actual Places and Dates of Posting","Preserve Traders' Statements as Attributed Claims","Ask the Competent City Authority to Hold New Penalties While Notice Is Reviewed"]
					holders = ["Valedorn municipal clerk and guildhall register","Affected market traders","Existing city enforcement authority"]
					obligations = ["Record where and when the notice was posted; do not infer who read it.","Attribute each trader's account without treating it as proof for every market user.","A request to hold penalties is not itself a legal suspension."]
					notes = ["Lysa verified the posting record; practical access remained open.","Lysa preserved the traders' claims; no blanket loss or compensation was set.","Lysa requested review; the competent authority retained its decision."]
				1:
					title = "THE NOTICE THAT NEVER REACHED THE MARKET · THE COST OF HEARING"
					body = "The posting record is genuine. The market's customary opening, the announcement schedule and the traders' route into the city are not all documented. A public announcement requires existing staff and time; a written notice remains necessary for exact wording. Lysa must avoid promising coverage the city cannot provide."
					ids = ["lysa_arrange_market_announcement","lysa_keep_written_notice","lysa_request_notice_costing"]
					labels = ["Arrange a Public Market Announcement Through Existing Civic Staff","Retain the Written Notice With an Explicit Local Explanation","Request a Costed Assessment of Wider Notification Before Promising It"]
					holders = ["Existing market crier and civic staff","Valedorn municipal notice register","City treasury and chartered market office"]
					obligations = ["Record where and when the announcement is made; no simultaneous city-wide notice is assumed.","Keep exact legal wording available beside any spoken explanation.","Do not promise new staff or expenditure before the competent authority approves it."]
					notes = ["Lysa arranged a bounded announcement; no new office or crier was created.","Lysa retained the written notice; accessibility remained under review.","Lysa requested a cost estimate; no city funds were committed."]
				2:
					title = "THE NOTICE THAT NEVER REACHED THE MARKET · THE PUBLIC WORD"
					body = "The city can improve future notification without pretending that the earlier traders were already compensated or that every citizen has the same access to notices. Lysa must decide what to publish prospectively and what remains an individual claim."
					ids = ["lysa_publish_prospective_rule","lysa_keep_past_claims_open","lysa_record_publication_failure"]
					labels = ["Recommend a Prospective Notice Rule Under the Existing Charter","Keep Earlier Traders' Claims Open for Individual Review","Record the Publication Failure Without Claiming Automatic Compensation"]
					holders = ["Valedorn city charter and notice register","Affected traders and competent city authority","Valedorn municipal archive"]
					obligations = ["A prospective rule does not retroactively decide the earlier case.","Assess each claim on its actual loss and evidence; no blanket award is created.","Record the failure plainly without inventing a statutory amendment."]
					notes = ["Lysa recommended a prospective rule; no charter amendment was enacted.","Lysa kept individual claims open; no compensation was presumed.","Lysa recorded the communication gap; no penalty or refund was automatically issued."]
		"hakon_beacon":
			match stage:
				0:
					title = "THE BEACON'S LAST DRY STACK · THE BRAZIER THAT SMOKES"
					body = "At Kraken's Reach, the beacon keeper lays out the remaining dry fuel. Damp kindling smokes before it catches, and the present stock cannot support every night of the coming storm. Hakon must inspect fuel, brazier and recorded maintenance. This is separate from his earlier lead-line sounding; no channel clearance or vessel movement is implied."
					ids = ["hakon_inspect_beacon_fuel","hakon_record_beacon_visibility","hakon_preserve_existing_warning"]
					labels = ["Inspect the Existing Fuel, Brazier and Maintenance Return","Request a Separate Observation of Beacon Visibility and Condition","Preserve the Current Warning Without Extending It to Safe Passage"]
					holders = ["Kraken's Reach beacon keeper","Existing harbour watch and pilot service","Iron-Boom Fleet and local harbour record"]
					obligations = ["Separate dry fuel, damp fuel and fuel already committed to maintenance.","Visibility is an observation under stated weather, not a permanent range guarantee.","A warning does not certify a route or vessel."]
					notes = ["Hakon requested a physical fuel inspection; no wood was delivered.","Hakon requested a bounded visibility observation; no navigational clearance was issued.","Hakon preserved the current warning; no additional safe-passage right was implied."]
				1:
					title = "THE BEACON'S LAST DRY STACK · THE DANGEROUS DARKNESS"
					body = "The keeper's return confirms only a limited quantity of dry fuel. The harbour wants a schedule; the admiralty wants reliable warning; the local authority must meet its existing maintenance obligations. Hakon cannot make damp wood burn longer or claim command over every coastal store."
					ids = ["hakon_publish_limited_schedule","hakon_request_local_contribution","hakon_suspend_navigation_assurance"]
					labels = ["Publish a Limited Lighting Schedule Based on Inspected Fuel","Request a Contribution Through the Existing Local Authority","Suspend Any Claim That the Beacon Guarantees Safe Passage"]
					holders = ["Kraken's Reach harbour watch","Existing coastal maintenance authority and shipping interests","Vessel masters and pilot service"]
					obligations = ["State the actual period and uncertainty; do not promise a full night if fuel is insufficient.","A contribution requires existing authority and consent; no new tax or stock is created.","No light guarantees safe passage through fog, weather or unmeasured water."]
					notes = ["Hakon published a limited schedule; fuel stock was unchanged.","Hakon requested a contribution; no payment was assumed.","Hakon withdrew unsupported assurance; no route or vessel was declared safe."]
				2:
					title = "THE BEACON'S LAST DRY STACK · THE COST OF NAVIGATION"
					body = "The harbour must record who maintains the existing light, what fuel can be supplied and what warning remains valid. A maintenance proposal is not an installed improvement. Hakon can leave the limits public, propose a named duty for review or refer the matter to the existing harbour authority."
					ids = ["hakon_record_no_clearance","hakon_propose_maintenance_duty","hakon_refer_beacon_authority"]
					labels = ["Record That No Safe Navigational Clearance Is Certified","Propose a Named Maintenance Responsibility for Existing Authority Review","Refer Fuel and Warning Duties to the Existing Harbour Authority"]
					holders = ["Kraken's Reach pilot and harbour records","Existing coastal maintenance authority","Kraken's Reach harbour authority"]
					obligations = ["Keep the beacon observation separate from hydrographic depth and channel clearance.","A proposal does not create a new office, budget or facility.","Existing authorities decide funding and scope; Hakon does not acquire local jurisdiction."]
					notes = ["Hakon recorded no clearance; the existing sounding arc remained separate.","Hakon proposed a duty for review; no maintenance work was completed by the record.","Hakon referred the matter; no new beacon or route was created."]
		"seraphine_varkhan":
			match stage:
				0:
					title = "THE GUEST WING AT CAPACITY · THE LIST AT THE GATE"
					body = "At Aurevannis, displaced households ask for temporary shelter. The guest wing appears to contain empty rooms, but some need repair, some are reserved, and usable beds require linen, food, water, attendants and security. Seraphine asks for actual capacity. Nadir's urgency is sincere, but does not make accommodation unlimited."
					ids = ["seraphine_inspect_real_capacity","seraphine_preserve_committed_rooms","seraphine_request_household_return"]
					labels = ["Inspect the Usable Beds, Linen, Food, Water and Staff","Preserve Guest Rooms Already Committed to Existing Visitors","Request a Household-by-Household Capacity Return Before Promising Shelter"]
					holders = ["Aurevannis imperial household steward","Existing guest household register","Imperial guest-wing attendants"]
					obligations = ["Count usable capacity rather than nominal room count.","Do not displace an existing guest by assumption or duplicate a reservation.","Record family size and needs without promising a bed that is not ready."]
					notes = ["Seraphine requested a physical capacity inspection; no beds or supplies were created.","Seraphine preserved current commitments; no visitor was evicted by the record.","Seraphine requested a capacity return; no admission was promised."]
				1:
					title = "THE GUEST WING AT CAPACITY · THE GUEST WING"
					body = "The capacity return identifies some usable rooms and others needing repair. One family refuses separation from an elderly member; an attendant warns that the current linen cycle cannot support unlimited turnover. Seraphine must choose within verified capacity and avoid making shelter conditional on political allegiance."
					ids = ["seraphine_offer_limited_shelter","seraphine_refer_existing_services","seraphine_keep_households_together"]
					labels = ["Offer Temporary Shelter Only Within Verified Capacity","Refer Overflow to Existing Charitable or Civic Services Without Presuming Acceptance","Keep Each Household Together While a Feasible Arrangement Is Assessed"]
					holders = ["Aurevannis imperial household","Existing charitable and civic services","Displaced households and household steward"]
					obligations = ["A temporary offer is limited by beds, duration, staff and supplies actually available.","A referral is not an accepted placement or a new sanctuary jurisdiction.","Do not split a household merely to make the room count appear sufficient."]
					notes = ["Seraphine offered only verified capacity; no ongoing supply was invented.","Seraphine referred overflow; no other institution was assumed to accept it.","Seraphine preserved household unity pending review; no permanent residence was granted."]
				2:
					title = "THE GUEST WING AT CAPACITY · THE DEPARTURE WITHOUT HUMILIATION"
					body = "The temporary arrangement approaches its review point. The palace cannot retain every household indefinitely, but the end of an offer is not proof that safe onward accommodation exists. Seraphine must record what is known, ask the competent civil authority to review the next step, and refuse to turn hospitality into a political bargain."
					ids = ["seraphine_plan_departure_review","seraphine_refer_resettlement_review","seraphine_record_guest_term_end"]
					labels = ["Request a Named Departure and Review Plan With Each Household","Refer Longer-Term Accommodation to the Competent Existing Civil Authority","Record the End of the Guest Term Without Claiming Resettlement"]
					holders = ["Imperial guest-wing steward and each household","Existing Aurevannis civil authority","Aurevannis guest register"]
					obligations = ["A review date is not proof that a destination is available.","Referral does not create an asylum law, new office or compulsory settlement.","Record who departed, remained or refused only from actual confirmation."]
					notes = ["Seraphine requested a named review plan; no departure was presumed.","Seraphine referred longer-term needs; no resettlement was guaranteed.","Seraphine closed only the guest-term record; the households' future remained their own."]
	if ids.size() != 3 or labels.size() != 3 or holders.size() != 3 or obligations.size() != 3 or notes.size() != 3:
		return {}
	var choices: Array = []
	for index: int in range(3):
		choices.append(_ten_character_story_choice(ids[index], labels[index], 0, holders[index], obligations[index], notes[index]))
	return {"title": title, "body": body, "choices": choices}

func _default_ten_character_story_state() -> Dictionary:
	var arcs: Dictionary = {}
	for arc_id: String in _ten_character_story_arc_ids():
		arcs[arc_id] = {
			"stage": 0, "next_offer_day": _ten_character_story_first_day(arc_id),
			"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
			"opening_choice": "", "middle_choice": "", "final_choice": "",
			"status": "not_started", "choice_history": [], "obligation_ledger": []
		}
	return {"arcs": arcs}

func _sanitize_ten_character_story_state(raw: Variant) -> Dictionary:
	var fresh: Dictionary = _default_ten_character_story_state()
	var arcs: Dictionary = fresh.get("arcs", {}) as Dictionary
	if typeof(raw) != TYPE_DICTIONARY or typeof((raw as Dictionary).get("arcs", null)) != TYPE_DICTIONARY:
		for arc_id: String in _ten_character_story_arc_ids():
			if campaign_day >= _ten_character_story_first_day(arc_id):
				var legacy: Dictionary = arcs[arc_id] as Dictionary
				legacy["stage"] = 3
				legacy["next_offer_day"] = 0
				legacy["status"] = "legacy_migrated_not_retroactive"
				arcs[arc_id] = legacy
		return {"arcs": arcs}

	var source_arcs: Dictionary = (raw as Dictionary).get("arcs", {}) as Dictionary
	for arc_id: String in _ten_character_story_arc_ids():
		var base: Dictionary = arcs[arc_id] as Dictionary
		var source_v: Variant = source_arcs.get(arc_id, null)
		if typeof(source_v) != TYPE_DICTIONARY:
			if campaign_day >= _ten_character_story_first_day(arc_id):
				base["stage"] = 3
				base["next_offer_day"] = 0
				base["status"] = "legacy_migrated_not_retroactive"
			arcs[arc_id] = base
			continue
		var saved: Dictionary = source_v as Dictionary
		var raw_history: Variant = saved.get("choice_history", [])
		var valid_history: Array = []
		var last_history_day: int = 0
		if typeof(raw_history) == TYPE_ARRAY:
			for index: int in range(mini((raw_history as Array).size(), 3)):
				var record_v: Variant = (raw_history as Array)[index]
				if typeof(record_v) != TYPE_DICTIONARY:
					break
				var record: Dictionary = record_v as Dictionary
				var record_stage: int = int(record.get("stage", -1))
				var record_day: int = int(record.get("day", 0))
				var choice_id: String = str(record.get("choice_id", ""))
				if record_stage != index or record_day < _ten_character_story_first_day(arc_id) + index * 4 or record_day < last_history_day + 4 or record_day > campaign_day:
					break
				var data: Dictionary = _ten_character_story_stage_data(arc_id, index)
				var valid_choice: bool = false
				for candidate_v: Variant in data.get("choices", []) as Array:
					if str((candidate_v as Dictionary).get("ten_character_story_choice_id", "")) == choice_id:
						valid_choice = true
						break
				if not valid_choice:
					break
				valid_history.append({"stage": index, "day": record_day, "choice_id": choice_id})
				last_history_day = record_day
		var stage: int = valid_history.size()
		base["stage"] = stage
		base["choice_history"] = valid_history
		var saved_pending: int = int(saved.get("pending_stage", -1))
		base["pending_stage"] = saved_pending if saved_pending == stage and stage < 3 else -1
		base["last_offer_day"] = clampi(int(saved.get("last_offer_day", 0)), 0, campaign_day)
		base["last_resolved_day"] = int(valid_history[-1].get("day", 0)) if not valid_history.is_empty() else 0
		base["next_offer_day"] = maxi(_ten_character_story_first_day(arc_id) + stage * 4, int(saved.get("next_offer_day", _ten_character_story_first_day(arc_id))))
		base["opening_choice"] = str(valid_history[0].get("choice_id", "")) if stage > 0 else ""
		base["middle_choice"] = str(valid_history[1].get("choice_id", "")) if stage > 1 else ""
		base["final_choice"] = str(valid_history[2].get("choice_id", "")) if stage > 2 else ""
		base["status"] = "complete" if stage >= 3 else ("active" if stage > 0 else "not_started")
		var obligations: Array = []
		for record_v: Variant in valid_history:
			var record: Dictionary = record_v as Dictionary
			var record_stage: int = int(record.get("stage", -1))
			var data: Dictionary = _ten_character_story_stage_data(arc_id, record_stage)
			for candidate_v: Variant in data.get("choices", []) as Array:
				var candidate: Dictionary = candidate_v as Dictionary
				if str(candidate.get("ten_character_story_choice_id", "")) == str(record.get("choice_id", "")):
					obligations.append({
						"stage": record_stage, "day": int(record.get("day", 0)),
						"holder": str(candidate.get("ten_character_story_counterparty", "")),
						"entry": str(candidate.get("ten_character_story_obligation", ""))
					})
					break
		base["obligation_ledger"] = obligations
		arcs[arc_id] = base
	return {"arcs": arcs}

func _has_pending_ten_character_story() -> bool:
	var arcs: Dictionary = ten_character_story_state.get("arcs", {}) as Dictionary
	for arc_id: String in _ten_character_story_arc_ids():
		var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		if int(arc_state.get("pending_stage", -1)) >= 0:
			return true
	return false

func _ten_character_story_other_dispatch_pending() -> bool:
	return (
		int(halvar_reckoning.get("pending_stage", -1)) >= 0
		or int(eighth_measure.get("pending_stage", -1)) >= 0
		or int(valedorn_rivalry.get("pending_stage", -1)) >= 0
		or int(four_ledgers_state.get("pending_stage", -1)) >= 0
		or int(black_stair_rivalry.get("pending_stage", -1)) >= 0
		or int(sanctuary_cold_war.get("pending_stage", -1)) >= 0
		or int(weir_ford_state.get("pending_stage", -1)) >= 0
		or int(three_seal_crisis.get("pending_stage", -1)) >= 0
		or int(silver_thaw_state.get("pending_stage", -1)) >= 0
		or int(six_character_cycle.get("pending_stage", -1)) >= 0
		or int(winter_broken_measures.get("pending_stage", -1)) >= 0
		or int(five_accounts_state.get("pending_stage", -1)) >= 0
		or int(aliya_salt_mire.get("pending_stage", -1)) >= 0
	)

func _ten_character_story_prior_decision_context(arc_id: String, stage: int) -> String:
	if stage <= 0:
		return ""
	var arc_state: Dictionary = (ten_character_story_state.get("arcs", {}) as Dictionary).get(arc_id, {}) as Dictionary
	var history: Array = arc_state.get("choice_history", []) as Array
	var lines: PackedStringArray = []
	for record_v: Variant in history:
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		var prior_stage: int = int(record.get("stage", -1))
		if prior_stage < 0 or prior_stage >= stage:
			continue
		var prior_data: Dictionary = _ten_character_story_stage_data(arc_id, prior_stage)
		for choice_v: Variant in prior_data.get("choices", []) as Array:
			var prior_choice: Dictionary = choice_v as Dictionary
			if str(prior_choice.get("ten_character_story_choice_id", "")) != str(record.get("choice_id", "")):
				continue
			lines.append("Stage %d — %s [%s]. Record: %s. Named holder: %s. Fulfilment remains unclaimed until separately evidenced." % [
				prior_stage + 1,
				str(prior_choice.get("label", "")),
				str(record.get("choice_id", "")),
				str(prior_choice.get("note", "")),
				str(prior_choice.get("ten_character_story_counterparty", ""))
			])
			break
	if lines.is_empty():
		return ""
	return "CONTINUITY FROM YOUR EARLIER DECISIONS\n" + "\n".join(lines)

func _build_ten_character_story_dispatch(arc_id: String, stage: int) -> Dictionary:
	var data: Dictionary = _ten_character_story_stage_data(arc_id, stage)
	if data.is_empty():
		return {}
	var choices: Array = []
	for choice_v: Variant in data.get("choices", []) as Array:
		var choice: Dictionary = (choice_v as Dictionary).duplicate(true)
		if treasury_sm < absi(int(choice.get("sm", 0))):
			continue
		choice["ten_character_story_arc"] = arc_id
		choice["ten_character_story_stage"] = stage
		choices.append(choice)
	if choices.is_empty():
		return {}
	return {
		"id": "ten_character_story_%s_%02d" % [arc_id, stage],
		"title": str(data.get("title", "TEN CHARACTER STORY")),
		"subtitle": "Campaign Day %d · %s · Player-contingent character decision" % [campaign_day, _ten_character_story_location(arc_id, stage)],
		"body": str(data.get("body", "")) + ("\n\n" + _ten_character_story_prior_decision_context(arc_id, stage) if stage > 0 else ""),
		"choices": choices
	}

func offer_ten_character_story_dispatch() -> void:
	if _has_pending_ten_character_story() or _ten_character_story_other_dispatch_pending():
		return
	var arcs: Dictionary = ten_character_story_state.get("arcs", {}) as Dictionary
	for arc_id: String in _ten_character_story_arc_ids():
		var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
		var stage: int = int(arc_state.get("stage", 0))
		if stage >= 3 or campaign_day < int(arc_state.get("next_offer_day", _ten_character_story_first_day(arc_id))):
			continue
		if player_location_id != _ten_character_story_location(arc_id, stage):
			continue
		if not _ten_character_story_prerequisite_met(arc_id):
			continue
		if int(arc_state.get("pending_stage", -1)) >= 0 or int(arc_state.get("last_offer_day", 0)) == campaign_day:
			continue
		var dispatch: Dictionary = _build_ten_character_story_dispatch(arc_id, stage)
		if dispatch.is_empty():
			continue
		arc_state["pending_stage"] = stage
		arc_state["last_offer_day"] = campaign_day
		arcs[arc_id] = arc_state
		ten_character_story_state["arcs"] = arcs
		speed = 0
		dispatch_offered.emit(dispatch)
		return

func _can_resolve_ten_character_story_choice(choice: Dictionary) -> bool:
	var arc_id: String = str(choice.get("ten_character_story_arc", ""))
	if not _ten_character_story_arc_ids().has(arc_id):
		return false
	var stage: int = int(choice.get("ten_character_story_stage", -1))
	if stage < 0 or stage >= 3 or not _ten_character_story_prerequisite_met(arc_id):
		return false
	var arcs: Dictionary = ten_character_story_state.get("arcs", {}) as Dictionary
	var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
	if stage != int(arc_state.get("stage", 0)) or stage != int(arc_state.get("pending_stage", -1)):
		return false
	var data: Dictionary = _ten_character_story_stage_data(arc_id, stage)
	var expected: Dictionary = {}
	var choice_id: String = str(choice.get("ten_character_story_choice_id", ""))
	for candidate_v: Variant in data.get("choices", []) as Array:
		var candidate: Dictionary = candidate_v as Dictionary
		if str(candidate.get("ten_character_story_choice_id", "")) == choice_id:
			expected = candidate
			break
	if expected.is_empty():
		return false
	var allowed_keys: Array[String] = [
		"label", "sm", "required_sm", "ten_character_story_choice_id",
		"ten_character_story_counterparty", "ten_character_story_obligation", "note",
		"ten_character_story_arc", "ten_character_story_stage"
	]
	for key_v: Variant in choice.keys():
		if not allowed_keys.has(str(key_v)):
			return false
	if choice.size() != allowed_keys.size():
		return false
	for key: String in ["label", "sm", "required_sm", "ten_character_story_choice_id", "ten_character_story_counterparty", "ten_character_story_obligation", "note"]:
		if choice.get(key, null) != expected.get(key, null):
			return false
	return (
		int(choice.get("required_sm", -1)) == absi(int(expected.get("sm", 0)))
		and int(choice.get("sm", 0)) == int(expected.get("sm", 0))
		and treasury_sm >= absi(int(expected.get("sm", 0)))
	)

func _resolve_ten_character_story_choice(choice: Dictionary) -> void:
	var arc_id: String = str(choice.get("ten_character_story_arc", ""))
	var stage: int = int(choice.get("ten_character_story_stage", -1))
	var choice_id: String = str(choice.get("ten_character_story_choice_id", ""))
	if stage < 0 or stage >= 3:
		return
	var arcs: Dictionary = ten_character_story_state.get("arcs", {}) as Dictionary
	var arc_state: Dictionary = arcs.get(arc_id, {}) as Dictionary
	var history: Array = arc_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": campaign_day, "choice_id": choice_id})
	arc_state["choice_history"] = history
	var obligations: Array = arc_state.get("obligation_ledger", []) as Array
	obligations.append({
		"stage": stage, "day": campaign_day,
		"holder": str(choice.get("ten_character_story_counterparty", "")),
		"entry": str(choice.get("ten_character_story_obligation", ""))
	})
	arc_state["obligation_ledger"] = obligations
	if stage == 0:
		arc_state["opening_choice"] = choice_id
	elif stage == 1:
		arc_state["middle_choice"] = choice_id
	else:
		arc_state["final_choice"] = choice_id
	arc_state["stage"] = stage + 1
	arc_state["pending_stage"] = -1
	arc_state["last_resolved_day"] = campaign_day
	arc_state["next_offer_day"] = campaign_day + 4 if stage < 2 else 0
	arc_state["status"] = "complete" if stage == 2 else "active"
	arcs[arc_id] = arc_state
	ten_character_story_state["arcs"] = arcs
	add_chronicle("Ten Witnesses · %s · Stage %d: %s. Holder: %s. Obligation: %s" % [
		arc_id.replace("_", " ").capitalize(), stage + 1, choice_id,
		str(choice.get("ten_character_story_counterparty", "")),
		str(choice.get("ten_character_story_obligation", ""))
	])

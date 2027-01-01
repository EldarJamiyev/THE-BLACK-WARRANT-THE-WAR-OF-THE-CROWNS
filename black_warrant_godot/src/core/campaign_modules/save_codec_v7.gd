extends RefCounted

const _ElectoralCouncil := preload("res://src/core/campaign_modules/electoral_council.gd")
## SaveCodecV7 — SAVE_VERSION=7 snapshot encoding, legacy v1-v6 migration, and atomic file I/O.

const SAVE_VERSION: int = 7
const SAVE_SCHEMA: String = "bw_godot_v7"
const SAVE_PATH: String = "user://black_warrant_save.json"
const HALVAR_RUNTIME_FIELDS: Array[String] = [
	"dir", "progress", "hop_idx", "cooldown", "route", "speed", "strength"
]

static func build_snapshot(cs: Node) -> Dictionary:
	if (cs.polity_relations as Dictionary).is_empty():
		cs._init_strategy_state()
	return {
		"save_version": SAVE_VERSION,
		"schema": SAVE_SCHEMA,
		"winter_ledger_choice": cs.winter_ledger_choice,
		"winter_ledger_followup_resolved": cs.winter_ledger_followup_resolved,
		"northern_frontier": (cs.northern_frontier as Dictionary).duplicate(true),
		"garamov_family_campaign": (cs.garamov_family_campaign as Dictionary).duplicate(true),
		"cassian_inquiry": (cs.cassian_inquiry as Dictionary).duplicate(true),
		"rivalry_state": (cs.rivalry_state as Dictionary).duplicate(true),
		"valedorn_rivalry": (cs.valedorn_rivalry as Dictionary).duplicate(true),
		"eighth_measure": (cs.eighth_measure as Dictionary).duplicate(true),
		"aliya_salt_mire": (cs.aliya_salt_mire as Dictionary).duplicate(true),
		"sanctuary_cold_war": (cs.sanctuary_cold_war as Dictionary).duplicate(true),
		"three_seal_crisis": (cs.three_seal_crisis as Dictionary).duplicate(true),
		"silver_thaw_state": (cs.silver_thaw_state as Dictionary).duplicate(true),
		"six_character_cycle": (cs.six_character_cycle as Dictionary).duplicate(true),
		"winter_broken_measures": (cs.winter_broken_measures as Dictionary).duplicate(true),
		"five_accounts_state": (cs.five_accounts_state as Dictionary).duplicate(true),
		"ten_character_story_state": (cs.ten_character_story_state as Dictionary).duplicate(true),
		"four_ledgers_state": (cs.four_ledgers_state as Dictionary).duplicate(true),
		"weir_ford_state": (cs.weir_ford_state as Dictionary).duplicate(true),
		"black_stair_rivalry": (cs.black_stair_rivalry as Dictionary).duplicate(true),
		"halvar_reckoning": (cs.halvar_reckoning as Dictionary).duplicate(true),
		"campaign_day": cs.campaign_day,
		"hour_of_day": cs.hour_of_day,
		"season": cs.season,
		"is_winter": cs.is_winter,
		"winter_blend": cs.winter_blend,
		"treasury_sm": cs.treasury_sm,
		"winter_grain_t": cs.winter_grain_t,
		"black_banner_active": cs.black_banner_active,
		"electors_pledged": cs.electors_pledged,
		"high_throne_status": cs.high_throne_status,
		"player_location_id": cs.player_location_id,
		"march_target_id": cs.march_target_id,
		"march_progress": cs.march_progress,
		"active_march_path": (cs.active_march_path as Array).duplicate(),
		"equipped_right_weapon": cs.equipped_right_weapon,
		"equipped_left_weapon": cs.equipped_left_weapon,
		"elector_standings": (cs.elector_standings as Dictionary).duplicate(true),
		"deep_reach_survey_pct": (cs.deep_reach_survey_pct as Array).duplicate(),
		"chronicle": (cs.chronicle as Array).duplicate(),
		"polity_relations": (cs.polity_relations as Dictionary).duplicate(true),
		"character_trust": (cs.character_trust as Dictionary).duplicate(true),
		"directed_relationships": (cs.directed_relationships as Dictionary).duplicate(true),
		"epistemic_ledger": (cs.epistemic_ledger as Dictionary).duplicate(true),
		"watch_station_readiness": cs.watch_station_readiness,
		"academy_training_level": cs.academy_training_level,
		"academy_cadets_trained": cs.strategy_engine.academy_cadets_trained,
		"party_fatigue": cs.party_fatigue,
		"party_follow_active": cs.party_follow_active,
		"party_morale": cs.party_morale,
		"party_troops": (cs.party_troops as Array).duplicate(true),
		"party_prisoners": (cs.party_prisoners as Array).duplicate(true),
		"campaign_mode": cs.campaign_mode,
		"player_culture_id": cs.player_culture_id,
		"economy_sim": cs.economy_sim.serialize() if cs.economy_sim != null else {},
		"smithing_sys": cs.smithing_sys.serialize() if cs.smithing_sys != null else {},
		"activities_sim": cs.activities_sim.serialize() if cs.activities_sim != null else {},
		"kingdom_sim": cs.kingdom_sim.serialize() if cs.kingdom_sim != null else {},
		"settlement_garrisons": _capture_settlement_garrisons(),
		"dynasty_mgr": cs.dynasty_mgr.serialize() if cs.dynasty_mgr != null else {},
		"army_cohesion_sim": cs.army_cohesion_sim.call("serialize") if cs.army_cohesion_sim != null else {},
		"world_parties_state": (cs.world_parties_state as Array).duplicate(true),
		"world_parties": cs.party_manager.serialize() if cs.party_manager != null else {},
		"grand_sim": {
			"schema_rev": 1,
			"state": (cs.grand_sim_state as Dictionary).duplicate(true) if cs.get("grand_sim_state") is Dictionary else {},
			"modifier_stack": cs.modifier_stack.call("serialize") if cs.get("modifier_stack") != null else {},
			"sim_clock": cs.sim_clock.call("serialize") if cs.get("sim_clock") != null else {}
		}
	}

static func _capture_settlement_garrisons() -> Dictionary:
	var saved: Dictionary = {}
	for settlement_id_v: Variant in Vault.settlements_by_id.keys():
		var settlement_id: String = str(settlement_id_v)
		var record_v: Variant = Vault.settlements_by_id.get(settlement_id, {})
		if record_v is Dictionary:
			var record: Dictionary = record_v as Dictionary
			saved[settlement_id] = maxi(0, int(record.get("garrison", 0)))
	return saved

static func extract_halvar_party_record(wp_dict: Dictionary) -> Dictionary:
	for sp_v: Variant in (wp_dict.get("parties", []) as Array):
		if sp_v is Dictionary and str((sp_v as Dictionary).get("id", "")) == "unpardoned_halvar":
			return (sp_v as Dictionary).duplicate(true)
	return {}

static func restore_halvar_party_fields(parties: Array, saved_rec: Dictionary) -> void:
	if saved_rec.is_empty():
		return
	for lp_v: Variant in parties:
		if lp_v is Dictionary and str((lp_v as Dictionary).get("id", "")) == "unpardoned_halvar":
			var lp: Dictionary = lp_v as Dictionary
			for field_k: String in HALVAR_RUNTIME_FIELDS:
				if saved_rec.has(field_k):
					lp[field_k] = saved_rec[field_k]
			break

static func apply_snapshot(cs: Node, parsed: Dictionary) -> bool:
	if parsed.is_empty():
		return false
	if cs.strategy_engine == null:
		cs.strategy_engine = GrandStrategyEngine.new()
	var ver: int = int(parsed.get("save_version", 1))
	var saved_ledger_choice: String = str(parsed.get("winter_ledger_choice", ""))
	cs.winter_ledger_choice = saved_ledger_choice if saved_ledger_choice in ["", "reweigh", "reserve_order", "hold"] else ""
	cs.winter_ledger_followup_resolved = bool(parsed.get("winter_ledger_followup_resolved", false))
	cs.northern_frontier = cs._sanitize_northern_frontier_state(parsed.get("northern_frontier", null))
	cs.garamov_family_campaign = cs._sanitize_garamov_family_campaign_state(parsed.get("garamov_family_campaign", null))
	if ver >= 6 and typeof(parsed.get("cassian_inquiry")) == TYPE_DICTIONARY:
		var loaded_inquiry: Dictionary = (parsed.get("cassian_inquiry", {}) as Dictionary).duplicate(true)
		var loaded_evidence: Variant = loaded_inquiry.get("evidence", [])
		var loaded_days: Variant = loaded_inquiry.get("offered_days", [])
		cs.cassian_inquiry = {
			"evidence": (loaded_evidence as Array).duplicate(true) if typeof(loaded_evidence) == TYPE_ARRAY else [],
			"offered_days": (loaded_days as Array).duplicate() if typeof(loaded_days) == TYPE_ARRAY else []
		}
	else:
		cs.cassian_inquiry = { "evidence": [], "offered_days": [] }
	cs.rivalry_state = { "response": "" }
	cs.halvar_reckoning = cs._sanitize_halvar_reckoning_state(parsed.get("halvar_reckoning", {}))
	if typeof(parsed.get("rivalry_state")) == TYPE_DICTIONARY:
		var loaded_rivalry: Dictionary = parsed["rivalry_state"] as Dictionary
		var saved_response: String = str(loaded_rivalry.get("response", ""))
		if saved_response in ["joint_inquiry", "secure_frontier", "compact_refusal"]:
			cs.rivalry_state["response"] = saved_response
		var saved_odran_nhal_response: String = str(loaded_rivalry.get("odran_nhal_response", ""))
		if saved_odran_nhal_response in ["sealed_audit", "court_review", "hold_provisional"]:
			cs.rivalry_state["odran_nhal_response"] = saved_odran_nhal_response
	cs.campaign_day = int(parsed.get("campaign_day", 1))
	cs.valedorn_rivalry = cs._sanitize_valedorn_rivalry_state(parsed.get("valedorn_rivalry", {}))
	cs.eighth_measure = cs._sanitize_eighth_measure_state(parsed.get("eighth_measure", null))
	cs.aliya_salt_mire = cs._sanitize_aliya_salt_mire_state(parsed.get("aliya_salt_mire", null))
	cs.sanctuary_cold_war = cs._sanitize_sanctuary_cold_war_state(parsed.get("sanctuary_cold_war", null))
	cs.three_seal_crisis = cs._sanitize_three_seal_crisis_state(parsed.get("three_seal_crisis", null))
	cs.silver_thaw_state = cs._sanitize_silver_thaw_state(parsed.get("silver_thaw_state", null))
	cs.six_character_cycle = cs._sanitize_six_character_cycle_state(parsed.get("six_character_cycle", null))
	cs.winter_broken_measures = cs._sanitize_winter_broken_measures_state(parsed.get("winter_broken_measures", null))
	cs.five_accounts_state = cs._sanitize_five_accounts_state(parsed.get("five_accounts_state", null))
	cs.ten_character_story_state = cs._sanitize_ten_character_story_state(parsed.get("ten_character_story_state", null))
	cs.four_ledgers_state = cs._sanitize_four_ledgers_state(parsed.get("four_ledgers_state", {}))
	cs.weir_ford_state = cs._sanitize_weir_ford_state(parsed.get("weir_ford_state", null))
	cs.black_stair_rivalry = cs._sanitize_black_stair_rivalry_state(parsed.get("black_stair_rivalry", {}))
	cs.hour_of_day = int(parsed.get("hour_of_day", 6))
	cs.season = str(parsed.get("season", "Late Autumn"))
	cs.is_winter = bool(parsed.get("is_winter", false))
	cs.winter_blend = float(parsed.get("winter_blend", 0.25))
	cs.treasury_sm = int(parsed.get("treasury_sm", 38500))
	cs.winter_grain_t = int(parsed.get("winter_grain_t", 1900))
	cs.black_banner_active = int(parsed.get("black_banner_active", 200))
	cs.electors_pledged = 0
	cs.player_location_id = str(parsed.get("player_location_id", "blackthorne_keep"))
	if ver >= 2:
		cs.equipped_right_weapon = str(parsed.get("equipped_right_weapon", "wpn_garamov_longsword"))
		cs.equipped_left_weapon = str(parsed.get("equipped_left_weapon", "wpn_kite_shield"))
	else:
		cs.equipped_right_weapon = "wpn_garamov_longsword"
		cs.equipped_left_weapon = "wpn_kite_shield"
	_ElectoralCouncil.sanitize_state(cs, parsed.get("elector_standings", {}))
	var saved_throne_status: String = str(parsed.get("high_throne_status", "contested"))
	if cs.electors_pledged < cs.electors_required:
		cs.high_throne_status = "contested"
	elif saved_throne_status in ["recognition_secured", "investiture_accepted", "investiture_deferred", "investiture_refused"]:
		cs.high_throne_status = saved_throne_status
	else:
		cs.high_throne_status = "recognition_secured"
	if typeof(parsed.get("deep_reach_survey_pct")) == TYPE_ARRAY:
		cs.deep_reach_survey_pct = (parsed["deep_reach_survey_pct"] as Array).duplicate()
	if typeof(parsed.get("chronicle")) == TYPE_ARRAY:
		cs.chronicle = (parsed["chronicle"] as Array).duplicate()
	_apply_v3_and_v4_fields(cs, parsed, ver)
	_apply_subsystems_and_parties(cs, parsed)
	_apply_settlement_garrisons(parsed)
	cs._apply_four_ledgers_route_flow()
	cs._sync_halvar_reckoning_party_state()
	cs.state_changed.emit()
	return true

static func _apply_v3_and_v4_fields(cs: Node, parsed: Dictionary, ver: int) -> void:
	if ver >= 3:
		cs.march_target_id = str(parsed.get("march_target_id", ""))
		cs.march_progress = float(parsed.get("march_progress", 0.0))
		cs.active_march_path.clear()
		if typeof(parsed.get("active_march_path")) == TYPE_ARRAY:
			for hop_var: Variant in (parsed["active_march_path"] as Array):
				var hop_id: String = str(hop_var)
				if not hop_id.is_empty():
					cs.active_march_path.append(hop_id)
		if typeof(parsed.get("polity_relations")) == TYPE_DICTIONARY and not (parsed["polity_relations"] as Dictionary).is_empty():
			cs.polity_relations = (parsed["polity_relations"] as Dictionary).duplicate(true)
		else:
			cs.polity_relations = cs.strategy_engine.create_initial_polity_relations(Vault.polities)
		if typeof(parsed.get("character_trust")) == TYPE_DICTIONARY and not (parsed["character_trust"] as Dictionary).is_empty():
			cs.character_trust = (parsed["character_trust"] as Dictionary).duplicate(true)
		else:
			cs.character_trust = cs.strategy_engine.create_initial_character_trust()
		cs.character_trust["eldar_garamov"] = 100
		if typeof(parsed.get("directed_relationships")) == TYPE_DICTIONARY and not (parsed["directed_relationships"] as Dictionary).is_empty():
			cs.directed_relationships = (parsed["directed_relationships"] as Dictionary).duplicate(true)
		else:
			cs.directed_relationships = cs.strategy_engine.create_initial_relationship_state()
		if typeof(parsed.get("epistemic_ledger")) == TYPE_DICTIONARY and not (parsed["epistemic_ledger"] as Dictionary).is_empty():
			cs.epistemic_ledger = (parsed["epistemic_ledger"] as Dictionary).duplicate(true)
		else:
			cs.epistemic_ledger = cs.strategy_engine.create_initial_epistemic_ledger()
		cs.watch_station_readiness = clampi(int(parsed.get("watch_station_readiness", 92)), 0, 100)
		cs.academy_training_level = clampi(int(parsed.get("academy_training_level", 1)), 1, 5)
		cs.strategy_engine.academy_cadets_trained = maxi(0, int(parsed.get("academy_cadets_trained", GrandStrategyEngine.DEFAULT_CADETS_TRAINED)))
	else:
		cs.march_target_id = ""
		cs.march_progress = 0.0
		cs.active_march_path.clear()
		cs.polity_relations = cs.strategy_engine.create_initial_polity_relations(Vault.polities)
		cs.character_trust = cs.strategy_engine.create_initial_character_trust()
		cs.epistemic_ledger = cs.strategy_engine.create_initial_epistemic_ledger()
		cs.directed_relationships = cs.strategy_engine.create_initial_relationship_state()
		cs.watch_station_readiness = 92
		cs.academy_training_level = 1
		cs.strategy_engine.academy_cadets_trained = GrandStrategyEngine.DEFAULT_CADETS_TRAINED
	cs.strategy_engine.watch_station_readiness = cs.watch_station_readiness
	cs.party_fatigue = clampf(float(parsed.get("party_fatigue", 0.0)), 0.0, 100.0)
	cs.party_follow_active = bool(parsed.get("party_follow_active", false))
	cs.party_morale = clampi(int(parsed.get("party_morale", 92)), 20, 100)
	if ver >= 4 and typeof(parsed.get("party_troops")) == TYPE_ARRAY and not (parsed["party_troops"] as Array).is_empty():
		cs.party_troops.clear()
		for tv: Variant in (parsed["party_troops"] as Array):
			if tv is Dictionary:
				cs.party_troops.append((tv as Dictionary).duplicate(true))
		cs.party_prisoners.clear()
		if typeof(parsed.get("party_prisoners")) == TYPE_ARRAY:
			for pv: Variant in (parsed["party_prisoners"] as Array):
				if pv is Dictionary:
					cs.party_prisoners.append((pv as Dictionary).duplicate(true))
	else:
		cs.party_troops = TroopTreeDB.create_default_black_banner_roster()
		cs.party_prisoners.assign([{ "id": "ashen_conscript", "name": "Ashen Border Raider", "count": 3, "ransom_sm": 75 }])

static func _apply_subsystems_and_parties(cs: Node, parsed: Dictionary) -> void:
	if parsed.has("player_culture_id"):
		cs.player_culture_id = str(parsed.get("player_culture_id", "garam"))
	if cs.economy_sim != null and typeof(parsed.get("economy_sim")) == TYPE_DICTIONARY:
		cs.economy_sim.deserialize(parsed["economy_sim"] as Dictionary)
	if cs.smithing_sys != null and typeof(parsed.get("smithing_sys")) == TYPE_DICTIONARY:
		cs.smithing_sys.deserialize(parsed["smithing_sys"] as Dictionary)
	if cs.activities_sim != null and typeof(parsed.get("activities_sim")) == TYPE_DICTIONARY:
		cs.activities_sim.deserialize(parsed["activities_sim"] as Dictionary)
	if cs.kingdom_sim != null and typeof(parsed.get("kingdom_sim")) == TYPE_DICTIONARY:
		cs.kingdom_sim.deserialize(parsed["kingdom_sim"] as Dictionary)
	if cs.dynasty_mgr != null and typeof(parsed.get("dynasty_mgr")) == TYPE_DICTIONARY:
		cs.dynasty_mgr.deserialize(parsed["dynasty_mgr"] as Dictionary)
	if cs.army_cohesion_sim != null and typeof(parsed.get("army_cohesion_sim")) == TYPE_DICTIONARY:
		cs.army_cohesion_sim.call("deserialize", parsed["army_cohesion_sim"] as Dictionary)
	elif cs.army_cohesion_sim != null:
		cs.army_cohesion_sim.call("dismiss_army")
	if cs.party_manager == null:
		cs.party_manager = CampaignPartyManager.new()
	cs.campaign_mode = str(parsed.get("campaign_mode", "war_of_crowns_day1"))
	if typeof(parsed.get("world_parties_state")) == TYPE_ARRAY:
		cs.world_parties_state = (parsed["world_parties_state"] as Array).duplicate(true)
	else:
		cs.world_parties_state = []
	var wp_dict: Dictionary = parsed.get("world_parties", {}) as Dictionary if typeof(parsed.get("world_parties")) == TYPE_DICTIONARY else {}
	var saved_halvar_rec: Dictionary = extract_halvar_party_record(wp_dict)
	cs.party_manager.deserialize(wp_dict, Vault.settlements_by_id, Vault.routes)
	restore_halvar_party_fields(cs.party_manager.parties, saved_halvar_rec)
	if typeof(parsed.get("grand_sim")) == TYPE_DICTIONARY:
		var gs_dict: Dictionary = parsed["grand_sim"] as Dictionary
		if typeof(gs_dict.get("state")) == TYPE_DICTIONARY:
			cs.grand_sim_state = (gs_dict["state"] as Dictionary).duplicate(true)
		else:
			cs.grand_sim_state = {}
		if cs.get("modifier_stack") != null and typeof(gs_dict.get("modifier_stack")) == TYPE_DICTIONARY:
			cs.modifier_stack.call("deserialize", gs_dict["modifier_stack"] as Dictionary)
		if cs.get("sim_clock") != null and typeof(gs_dict.get("sim_clock")) == TYPE_DICTIONARY:
			cs.sim_clock.call("deserialize", gs_dict["sim_clock"] as Dictionary)
	else:
		cs.grand_sim_state = {}

static func _apply_settlement_garrisons(parsed: Dictionary) -> void:
	# Start from the authored location ledger so older/partial v7 saves cannot
	# inherit stale in-memory values for settlements absent from their snapshot.
	var saved: Dictionary = {}
	var base_text: String = FileAccess.get_file_as_string("res://data/locations.json")
	var base_data: Variant = JSON.parse_string(base_text)
	if typeof(base_data) == TYPE_DICTIONARY:
		var base_settlements: Array = (base_data as Dictionary).get("settlements", []) as Array
		for settlement_v: Variant in base_settlements:
			if settlement_v is Dictionary:
				var base_record: Dictionary = settlement_v as Dictionary
				var base_id: String = str(base_record.get("id", ""))
				if not base_id.is_empty():
					saved[base_id] = maxi(0, int(base_record.get("garrison", 0)))

	var raw: Variant = parsed.get("settlement_garrisons", {})
	if typeof(raw) == TYPE_DICTIONARY:
		for settlement_id_v: Variant in (raw as Dictionary).keys():
			var settlement_id: String = str(settlement_id_v)
			saved[settlement_id] = clampi(int((raw as Dictionary)[settlement_id_v]), 0, 100000)

	for settlement_id_v: Variant in saved.keys():
		var settlement_id: String = str(settlement_id_v)
		if not Vault.settlements_by_id.has(settlement_id):
			continue
		var record: Dictionary = Vault.settlements_by_id[settlement_id] as Dictionary
		record["garrison"] = clampi(int(saved[settlement_id]), 0, 100000)
		Vault.settlements_by_id[settlement_id] = record

static func write_save_file(payload: Dictionary) -> bool:
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null:
		DebugLog.error("CampaignState", "Failed to open save file: %d" % FileAccess.get_open_error())
		return false
	f.store_string(JSON.stringify(payload, "  "))
	f.close()
	return true

static func has_save_file() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

static func read_save_file() -> Dictionary:
	if not has_save_file():
		return {}
	var txt: String = FileAccess.get_file_as_string(SAVE_PATH)
	var parsed: Variant = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY:
		return {}
	return parsed as Dictionary

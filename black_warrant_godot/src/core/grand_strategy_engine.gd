class_name GrandStrategyEngine
extends RefCounted
## GrandStrategyEngine — Grounded Grand Strategy Simulation Core for The Black Warrant.
## Delegates static seed data to GrandStrategyData and A* pathfinding to GrandStrategyRouting.

const _Data := preload("res://src/core/grand_strategy_data.gd")
const _Routing := preload("res://src/core/grand_strategy_routing.gd")

const KM_PER_MAP_PIXEL: float = 0.0663
const DEFAULT_CADETS_TRAINED: int = 24
const DEFAULT_WATCH_READINESS: int = 92
const MAX_EPISTEMIC_ITEMS: int = 16
const RELATIONSHIP_AXES: Array[String] = ["trust", "standing", "deterrence", "respect", "loyalty", "affection", "resentment"]

const TREATY_CATALOG: Dictionary = _Data.TREATY_CATALOG
const POLITY_BASELINES: Dictionary = _Data.POLITY_BASELINES

var academy_cadets_trained: int = DEFAULT_CADETS_TRAINED
var watch_station_readiness: int = DEFAULT_WATCH_READINESS
var _edge_km_cache: Dictionary = {}

# ---------------------------------------------------------------------------
# A* Route Pathfinding & Distance Calculation (delegated to GrandStrategyRouting)
# ---------------------------------------------------------------------------

func find_route(from_id: String, to_id: String, settlements_by_id: Dictionary, routes: Array) -> Array[String]:
	return _Routing.find_route(from_id, to_id, settlements_by_id, routes, _edge_km_cache)

func compute_route_distance_km(path: Array[String], settlements_by_id: Dictionary) -> int:
	return _Routing.compute_route_distance_km(path, settlements_by_id, _edge_km_cache)

# ---------------------------------------------------------------------------
# 13-Polity Living Realm Utility AI
# ---------------------------------------------------------------------------

func stance_for_standing(standing: int, polity_id: String = "") -> String:
	if polity_id == "garamov_domain":
		return "Sovereign"
	if standing >= 60:
		return "Allied"
	if standing >= 25:
		return "Cordial"
	if standing >= 5:
		return "Neutral"
	if standing >= -20:
		return "Wary"
	if standing >= -45:
		return "Hostile"
	return "Rival"

func create_initial_polity_relations(polities: Array) -> Dictionary:
	var relations: Dictionary = {}
	var source_ids: Array[String] = []
	for p_var: Variant in polities:
		if typeof(p_var) == TYPE_DICTIONARY:
			var pid: String = str((p_var as Dictionary).get("id", ""))
			if not pid.is_empty():
				source_ids.append(pid)
	for base_key_var: Variant in POLITY_BASELINES.keys():
		var base_key: String = str(base_key_var)
		if not source_ids.has(base_key):
			source_ids.append(base_key)
	for pid: String in source_ids:
		var base: Dictionary = POLITY_BASELINES.get(pid, {}) as Dictionary
		var standing: int = int(base.get("standing", 10))
		relations[pid] = {
			"standing": standing,
			"treaties": [],
			"stance": stance_for_standing(standing, pid)
		}
	return relations

func step_polities_daily(polities: Array, state: Dictionary) -> Array[String]:
	var dispatches: Array[String] = []
	var day: int = int(state.get("campaign_day", 1))
	var is_winter: bool = bool(state.get("is_winter", false))
	var winter_blend: float = float(state.get("winter_blend", 0.25))
	var electors_pledged: int = int(state.get("electors_pledged", 0))
	var readiness: int = int(state.get("watch_station_readiness", watch_station_readiness))

	var polity_relations: Dictionary = state.get("polity_relations", {}) as Dictionary
	if polity_relations.is_empty():
		polity_relations = create_initial_polity_relations(polities)
		state["polity_relations"] = polity_relations

	var work_list: Array = polities
	if work_list.is_empty():
		work_list = []
		for key_var: Variant in POLITY_BASELINES.keys():
			var pid_k: String = str(key_var)
			var b_rec: Dictionary = POLITY_BASELINES[pid_k] as Dictionary
			work_list.append({ "id": pid_k, "name": str(b_rec.get("name", pid_k.capitalize())) })

	var candidates: Array = []
	for p_var: Variant in work_list:
		if typeof(p_var) != TYPE_DICTIONARY:
			continue
		var p: Dictionary = p_var as Dictionary
		var pid: String = str(p.get("id", ""))
		if pid.is_empty() or pid == "garamov_domain":
			continue

		var base: Dictionary = POLITY_BASELINES.get(pid, {}) as Dictionary
		var pname: String = str(p.get("name", base.get("name", pid.replace("_", " ").capitalize())))
		var capital: String = str(base.get("capital", "its seat"))

		if not polity_relations.has(pid):
			var init_standing: int = int(base.get("standing", 10))
			polity_relations[pid] = {
				"standing": init_standing,
				"treaties": [],
				"stance": stance_for_standing(init_standing, pid)
			}

		var rec: Dictionary = polity_relations[pid] as Dictionary
		var treaties: Array = rec.get("treaties", []) as Array
		var has_trade: bool = treaties.has("trade_writ")
		var has_grain: bool = treaties.has("grain_compact")
		var has_truce: bool = treaties.has("non_aggression")
		var has_elector: bool = treaties.has("elector_pact")

		var old_standing: int = int(rec.get("standing", int(base.get("standing", 10))))
		var old_stance: String = str(rec.get("stance", stance_for_standing(old_standing, pid)))
		var wave: float = _polity_day_wave(pid, day)
		var grain_score: float = clampf(
			float(base.get("grain_need", 0.50)) * (1.28 if is_winter else 0.82)
			+ winter_blend * 0.25 - (0.28 if has_grain else 0.0) + wave * 0.08, 0.0, 1.0
		)
		var border_score: float = clampf(
			float(base.get("aggression", 0.35)) - float(readiness - 65) * 0.005
			- (0.35 if has_truce else 0.0) + (0.10 if old_standing < -20 else 0.0) + wave * 0.10, 0.0, 1.0
		)
		var throne_score: float = clampf(
			float(base.get("throne_focus", 0.50)) + float(electors_pledged) * 0.08
			- (0.30 if has_elector else 0.0) + wave * 0.06, 0.0, 1.0
		)
		var trade_score: float = clampf(
			float(base.get("trade_focus", 0.55)) * (0.78 if winter_blend > 0.65 else 1.05)
			+ (0.22 if has_trade else 0.0) - (0.20 if old_standing < -25 else 0.0) + wave * 0.08, 0.0, 1.0
		)

		var delta: int = 0
		if trade_score >= 0.76 and (day % 2 == 0 or has_trade):
			delta += 1
		if (has_grain or has_elector) and day % 3 == 0:
			delta += 1
		if border_score >= 0.72 and not has_truce:
			delta -= 2 if border_score >= 0.86 else 1
		elif throne_score >= 0.80 and old_standing < 45 and not has_elector:
			delta -= 1
		elif grain_score >= 0.78 and has_grain:
			delta += 1

		var new_standing: int = clampi(old_standing + delta, -100, 100)
		var new_stance: String = stance_for_standing(new_standing, pid)
		rec["standing"] = new_standing
		rec["stance"] = new_stance
		rec["utilities"] = {
			"grain": snappedf(grain_score, 0.01),
			"border": snappedf(border_score, 0.01),
			"throne": snappedf(throne_score, 0.01),
			"trade": snappedf(trade_score, 0.01)
		}

		var priority: float = 0.0
		var dispatch_line: String = ""
		if new_stance != old_stance:
			priority = 1.45 + absf(float(delta)) * 0.1
			dispatch_line = "Diplomatic Shift — %s (%s) moved from %s to %s toward House Garamov (%d)." % [pname, capital, old_stance, new_stance, new_standing]
		elif border_score >= 0.76 and not has_truce:
			priority = border_score + 0.18
			dispatch_line = "Frontier Intelligence — Ashen Empire marshals in Aurevannis tightened road patrols along southern trade corridors." if pid == "ashen" else "Border Watch — %s increased frontier patrols out of %s; Blackthorne's 31 watch stations held firm." % [pname, capital]
		elif grain_score >= 0.78 and is_winter:
			priority = grain_score + 0.12
			dispatch_line = "Winter Grain Ledger — %s faces rising winter granary strain around %s; northern barge rates climb." % [pname, capital]
		elif throne_score >= 0.78:
			priority = throne_score + 0.08
			dispatch_line = "Succession Council — Envoys from %s (%s) sounded Elector houses over the vacant High Throne." % [pname, capital]
		elif trade_score >= 0.78:
			priority = trade_score
			dispatch_line = "Caravan Dispatch — %s merchants dispatched sealed winter trains from %s toward northern toll roads." % [pname, capital]

		if not dispatch_line.is_empty():
			candidates.append({ "priority": priority, "line": dispatch_line })

	candidates.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return float(a.get("priority", 0.0)) > float(b.get("priority", 0.0))
	)
	var max_daily: int = 2 if (day % 2 == 0 or is_winter) else 1
	for i: int in range(mini(max_daily, candidates.size())):
		var item: Dictionary = candidates[i] as Dictionary
		if float(item.get("priority", 0.0)) >= 0.74:
			dispatches.append(str(item.get("line", "")))
	return dispatches

func _polity_day_wave(polity_id: String, day: int) -> float:
	var seed_val: int = 17
	for i: int in range(polity_id.length()):
		seed_val = (seed_val * 31 + polity_id.unicode_at(i)) % 997
	return sin(float(day * 19 + seed_val) * 0.23)

# ---------------------------------------------------------------------------
# Grounded Treaty & Diplomacy Matrix
# ---------------------------------------------------------------------------

func get_available_treaty_types() -> Array[String]:
	return ["trade_writ", "grain_compact", "non_aggression", "elector_pact"]

func get_treaty_spec(treaty_type: String) -> Dictionary:
	return (TREATY_CATALOG.get(treaty_type, {}) as Dictionary).duplicate(true)

func can_negotiate_treaty(polity_id: String, treaty_type: String, polity_relations: Dictionary, treasury_sm: int) -> Dictionary:
	if polity_id.is_empty() or polity_id == "garamov_domain":
		return { "ok": false, "reason": "House Garamov does not sign external treaties with itself.", "cost_sm": 0 }
	if not TREATY_CATALOG.has(treaty_type):
		return { "ok": false, "reason": "Unknown diplomatic treaty type: %s." % treaty_type, "cost_sm": 0 }
	if not polity_relations.has(polity_id):
		return { "ok": false, "reason": "No diplomatic register found for polity: %s." % polity_id, "cost_sm": 0 }
	var spec: Dictionary = TREATY_CATALOG[treaty_type] as Dictionary
	var rec: Dictionary = polity_relations[polity_id] as Dictionary
	var treaties: Array = rec.get("treaties", []) as Array
	if treaties.has(treaty_type):
		return { "ok": false, "reason": "%s is already sealed with this realm." % str(spec.get("label", treaty_type)), "cost_sm": 0 }
	var min_standing: int = int(spec.get("min_standing", 0))
	var standing: int = int(rec.get("standing", 0))
	if standing < min_standing:
		return { "ok": false, "reason": "Requires at least %d diplomatic standing (currently %d)." % [min_standing, standing], "cost_sm": int(spec.get("cost_sm", 0)) }
	var cost_sm: int = int(spec.get("cost_sm", 0))
	if treasury_sm < cost_sm:
		return { "ok": false, "reason": "Insufficient treasury (%d SM required for %s)." % [cost_sm, str(spec.get("label", treaty_type))], "cost_sm": cost_sm }
	return { "ok": true, "reason": "", "cost_sm": cost_sm }

func apply_treaty(polity_id: String, treaty_type: String, polity_relations: Dictionary) -> Dictionary:
	var spec: Dictionary = TREATY_CATALOG.get(treaty_type, {}) as Dictionary
	if spec.is_empty() or not polity_relations.has(polity_id):
		return {}
	var rec: Dictionary = polity_relations[polity_id] as Dictionary
	var treaties: Array = rec.get("treaties", []) as Array
	if not treaties.has(treaty_type):
		treaties.append(treaty_type)
		rec["treaties"] = treaties
	var next_standing: int = clampi(int(rec.get("standing", 0)) + int(spec.get("standing_bonus", 0)), -100, 100)
	rec["standing"] = next_standing
	rec["stance"] = stance_for_standing(next_standing, polity_id)
	return spec.duplicate(true)

func compute_daily_treaty_yields(polity_relations: Dictionary) -> Dictionary:
	var daily_sm: int = 0
	var daily_grain: int = 0
	var active_treaties: int = 0
	var non_aggression_count: int = 0
	for pid_var: Variant in polity_relations.keys():
		var pid: String = str(pid_var)
		if pid == "garamov_domain":
			continue
		var rec: Dictionary = polity_relations[pid] as Dictionary
		for t_var: Variant in (rec.get("treaties", []) as Array):
			var t_id: String = str(t_var)
			if not TREATY_CATALOG.has(t_id):
				continue
			var spec: Dictionary = TREATY_CATALOG[t_id] as Dictionary
			daily_sm += int(spec.get("daily_sm", 0))
			daily_grain += int(spec.get("daily_grain", 0))
			active_treaties += 1
			if t_id == "non_aggression":
				non_aggression_count += 1
	return { "daily_sm": daily_sm, "daily_grain": daily_grain, "active_treaties": active_treaties, "non_aggression_count": non_aggression_count }

# ---------------------------------------------------------------------------
# Character Relationship & Epistemic Memory Store
# ---------------------------------------------------------------------------

func create_initial_character_trust() -> Dictionary:
	return _Data.create_initial_character_trust()

func create_initial_relationship_state() -> Dictionary:
	return _Data.create_initial_relationship_state()

func get_relationship_value(state: Dictionary, source_id: String, target_id: String, axis: String) -> int:
	if not RELATIONSHIP_AXES.has(axis):
		return -1
	var key: String = "%s|%s" % [source_id, target_id]
	if not state.has(key):
		return -1
	var axes: Dictionary = (state[key] as Dictionary).get("axes", {}) as Dictionary
	return clampi(int(axes[axis]), 0, 100) if axes.has(axis) else -1

func set_relationship_value(state: Dictionary, source_id: String, target_id: String, axis: String, value: int, campaign_day: int, reason: String) -> Dictionary:
	if source_id.is_empty() or target_id.is_empty() or source_id == target_id:
		return {"ok": false, "reason": "invalid_relationship_pair"}
	if not RELATIONSHIP_AXES.has(axis):
		return {"ok": false, "reason": "unknown_relationship_axis"}
	var key: String = "%s|%s" % [source_id, target_id]
	var rec: Dictionary = state.get(key, {
		"source_id": source_id, "target_id": target_id, "axes": {},
		"basis": "Runtime event; previously unrated axis used a neutral starting point.", "history": []
	}) as Dictionary
	var axes: Dictionary = rec.get("axes", {}) as Dictionary
	var old_value: int = int(axes.get(axis, 50))
	var next_value: int = 100 if (source_id == "togrul_garamov" and target_id == "eldar_garamov" and axis == "loyalty") else clampi(value, 0, 100)
	axes[axis] = next_value
	rec["axes"] = axes
	if old_value != next_value and not reason.strip_edges().is_empty():
		var history: Array = rec.get("history", []) as Array
		history.push_front({ "campaign_day": maxi(1, campaign_day), "axis": axis, "from": old_value, "to": next_value, "reason": reason.strip_edges() })
		if history.size() > 24:
			history.resize(24)
		rec["history"] = history
	state[key] = rec
	return {"ok": true, "key": key, "previous": old_value, "value": next_value, "changed": old_value != next_value}

func adjust_relationship_value(state: Dictionary, source_id: String, target_id: String, axis: String, delta: int, campaign_day: int, reason: String) -> Dictionary:
	var current: int = get_relationship_value(state, source_id, target_id, axis)
	return set_relationship_value(state, source_id, target_id, axis, (50 if current < 0 else current) + delta, campaign_day, reason)

func create_initial_epistemic_ledger() -> Dictionary:
	return _Data.create_initial_epistemic_ledger()

func get_character_epistemic(ledger: Dictionary, char_id: String) -> Dictionary:
	if ledger.has(char_id):
		var raw: Dictionary = ledger[char_id] as Dictionary
		return {
			"facts": (raw.get("facts", []) as Array).duplicate(),
			"beliefs": (raw.get("beliefs", []) as Array).duplicate(),
			"rumors": (raw.get("rumors", []) as Array).duplicate()
		}
	return _Data.default_epistemic_entry()

func record_epistemic_entry(ledger: Dictionary, char_id: String, bucket: String, entry: String) -> void:
	if char_id.is_empty() or entry.is_empty():
		return
	var target_bucket: String = bucket if (bucket == "facts" or bucket == "beliefs" or bucket == "rumors") else "facts"
	if not ledger.has(char_id):
		ledger[char_id] = get_character_epistemic(ledger, char_id)
	var rec: Dictionary = ledger[char_id] as Dictionary
	var arr: Array = rec.get(target_bucket, []) as Array
	if not arr.has(entry):
		arr.push_front(entry)
		if arr.size() > MAX_EPISTEMIC_ITEMS:
			arr.resize(MAX_EPISTEMIC_ITEMS)
		rec[target_bucket] = arr

# ---------------------------------------------------------------------------
# Blackthorne Academy (Master Edran Thalen) & 31 Watch Stations Simulation
# ---------------------------------------------------------------------------

func compute_academy_drill_outcome(current_level: int, current_readiness: int) -> Dictionary:
	academy_cadets_trained += 12
	var next_readiness: int = clampi(current_readiness + 5, 0, 100)
	watch_station_readiness = next_readiness
	return { "cost_sm": 550, "next_level": mini(5, current_level + 1), "next_readiness": next_readiness, "cadets_trained_delta": 12, "cadets_trained_total": academy_cadets_trained, "cadre_bonus": 10 }

func compute_watch_reinforcement_outcome(current_readiness: int) -> Dictionary:
	var next_readiness: int = clampi(current_readiness + 10, 0, 100)
	watch_station_readiness = next_readiness
	return { "cost_sm": 650, "next_readiness": next_readiness, "readiness_gain": next_readiness - current_readiness }

func evaluate_winter_attrition(state: Dictionary) -> Dictionary:
	var is_winter: bool = bool(state.get("is_winter", false))
	var winter_blend: float = float(state.get("winter_blend", 0.25))
	var winter_grain_t: int = int(state.get("winter_grain_t", 1900))
	var readiness: int = int(state.get("watch_station_readiness", watch_station_readiness))
	var academy_level: int = int(state.get("academy_training_level", 1))
	var non_aggression_count: int = int(state.get("non_aggression_count", 0))

	var base_grain: int = 22 if winter_blend >= 0.65 else (18 if is_winter else 11)
	var grain_burn: int = maxi(8, base_grain - mini(3, maxi(0, academy_level - 1)))

	var readiness_delta: int = -2 if winter_blend >= 0.65 else (-1 if is_winter else 0)
	if academy_level >= 2 and readiness < 96:
		readiness_delta += 1
	if non_aggression_count > 0 and readiness_delta < 0:
		readiness_delta += 1
	if winter_grain_t < 150:
		readiness_delta -= 3

	var next_readiness: int = clampi(readiness + readiness_delta, 0, 100)
	watch_station_readiness = next_readiness

	var troop_attrition: int = 0
	var summary: String = ""
	if winter_grain_t <= 0 and is_winter:
		troop_attrition = 5
		summary = "Blackfrost Short Rations — Empty winter granaries caused %d Black Banner cold casualties; readiness at %d%%." % [troop_attrition, next_readiness]
	elif winter_blend >= 0.72 and next_readiness < 45:
		troop_attrition = 2
		summary = "Blackfrost Squalls — Strained frontier watch stations (%d%% readiness) suffered %d exposure casualties." % [next_readiness, troop_attrition]
	elif next_readiness < 60 and is_winter:
		summary = "Frontier Advisory — The 31 watch stations fell to %d%% readiness under winter snowpack; reinforcement advised." % next_readiness

	return { "grain_consumption_t": grain_burn, "readiness_delta": readiness_delta, "next_readiness": next_readiness, "troop_attrition": troop_attrition, "summary": summary }

class_name GrandStrategyEngine
extends RefCounted
## GrandStrategyEngine — Grounded Grand Strategy Simulation Core for The Black Warrant.
## Provides A* route pathfinding, 13-polity daily utility AI, 4-treaty diplomacy matrix,
## canonical character trust & epistemic memory, Blackthorne Academy, and 31 Watch Stations attrition.

const KM_PER_MAP_PIXEL: float = 0.0663
const DEFAULT_CADETS_TRAINED: int = 24
const DEFAULT_WATCH_READINESS: int = 92
const MAX_EPISTEMIC_ITEMS: int = 16
const RELATIONSHIP_AXES: Array[String] = ["trust", "standing", "deterrence", "respect", "loyalty", "affection", "resentment"]

const TREATY_CATALOG: Dictionary = {
	"trade_writ": {
		"id": "trade_writ",
		"label": "Trade Writ",
		"cost_sm": 600,
		"min_standing": 20,
		"daily_sm": 95,
		"daily_grain": 0,
		"standing_bonus": 8,
		"elector_bonus": 4,
		"readiness_bonus": 0,
		"description": "Customs-sealed caravan passage; +95 SM daily treasury yield."
	},
	"grain_compact": {
		"id": "grain_compact",
		"label": "Winter Grain Compact",
		"cost_sm": 750,
		"min_standing": 30,
		"daily_sm": -25,
		"daily_grain": 14,
		"standing_bonus": 10,
		"elector_bonus": 5,
		"readiness_bonus": 0,
		"description": "Guaranteed winter granary barges; +14 t daily grain (-25 SM upkeep)."
	},
	"non_aggression": {
		"id": "non_aggression",
		"label": "Frontier Non-Aggression",
		"cost_sm": 500,
		"min_standing": 15,
		"daily_sm": 0,
		"daily_grain": 0,
		"standing_bonus": 12,
		"elector_bonus": 6,
		"readiness_bonus": 2,
		"description": "Sworn frontier truce easing border strain across the 31 watch stations."
	},
	"elector_pact": {
		"id": "elector_pact",
		"label": "Elector Succession Pact",
		"cost_sm": 1400,
		"min_standing": 55,
		"daily_sm": -30,
		"daily_grain": 0,
		"standing_bonus": 18,
		"elector_bonus": 16,
		"readiness_bonus": 0,
		"description": "Formal High Throne warrant pact backing House Garamov's 4-of-7 claim."
	}
}

const POLITY_BASELINES: Dictionary = {
	"garamov_domain": {
		"name": "Garamov Domain",
		"capital": "Blackthorne Keep",
		"standing": 100,
		"grain_need": 0.40,
		"aggression": 0.00,
		"trade_focus": 0.65,
		"throne_focus": 1.00
	},
	"valedorn": {
		"name": "Valedorn Crownlands",
		"capital": "Valedorn City",
		"standing": 28,
		"grain_need": 0.62,
		"aggression": 0.30,
		"trade_focus": 0.72,
		"throne_focus": 0.95
	},
	"garam": {
		"name": "Garam Empire",
		"capital": "Rimegard",
		"standing": 18,
		"grain_need": 0.74,
		"aggression": 0.42,
		"trade_focus": 0.58,
		"throne_focus": 0.78
	},
	"ashen": {
		"name": "Ashen Empire",
		"capital": "Aurevannis",
		"standing": -32,
		"grain_need": 0.48,
		"aggression": 0.84,
		"trade_focus": 0.35,
		"throne_focus": 0.66
	},
	"steppe": {
		"name": "Eastern Steppe Empire",
		"capital": "Ordu Tengir",
		"standing": -18,
		"grain_need": 0.56,
		"aggression": 0.72,
		"trade_focus": 0.42,
		"throne_focus": 0.35
	},
	"avarran": {
		"name": "Avarran High Empire",
		"capital": "Falcrest",
		"standing": 12,
		"grain_need": 0.44,
		"aggression": 0.45,
		"trade_focus": 0.68,
		"throne_focus": 0.54
	},
	"ordel": {
		"name": "Ordel River Empire",
		"capital": "Tiravel",
		"standing": 26,
		"grain_need": 0.38,
		"aggression": 0.24,
		"trade_focus": 0.86,
		"throne_focus": 0.46
	},
	"skeld": {
		"name": "Skeld Maritime Empire",
		"capital": "Kraken's Reach",
		"standing": 14,
		"grain_need": 0.52,
		"aggression": 0.48,
		"trade_focus": 0.80,
		"throne_focus": 0.32
	},
	"thornwald": {
		"name": "Thornwald Empire",
		"capital": "Thornhall",
		"standing": 20,
		"grain_need": 0.60,
		"aggression": 0.34,
		"trade_focus": 0.64,
		"throne_focus": 0.50
	},
	"veyrmark": {
		"name": "Principality of Veyrmark",
		"capital": "Silvercross",
		"standing": 34,
		"grain_need": 0.58,
		"aggression": 0.22,
		"trade_focus": 0.76,
		"throne_focus": 0.72
	},
	"lumenhold": {
		"name": "Theocracy of Lumenhold",
		"capital": "Lumenhold",
		"standing": 6,
		"grain_need": 0.46,
		"aggression": 0.36,
		"trade_focus": 0.50,
		"throne_focus": 0.80
	},
	"marcher": {
		"name": "The Marcher League",
		"capital": "Thornwall Keep",
		"standing": 24,
		"grain_need": 0.64,
		"aggression": 0.40,
		"trade_focus": 0.56,
		"throne_focus": 0.68
	},
	"hollow_crown": {
		"name": "Hollow Crown Citadel",
		"capital": "Hollow Crown Citadel",
		"standing": -58,
		"grain_need": 0.70,
		"aggression": 0.90,
		"trade_focus": 0.14,
		"throne_focus": 0.60
	}
}

var academy_cadets_trained: int = DEFAULT_CADETS_TRAINED
var watch_station_readiness: int = DEFAULT_WATCH_READINESS
var _edge_km_cache: Dictionary = {}


# ---------------------------------------------------------------------------
# A* Route Pathfinding & Distance Calculation
# ---------------------------------------------------------------------------

func find_route(from_id: String, to_id: String, settlements_by_id: Dictionary, routes: Array) -> Array[String]:
	var result: Array[String] = []
	if from_id.is_empty() or to_id.is_empty():
		return result
	if not settlements_by_id.has(from_id) or not settlements_by_id.has(to_id):
		return result
	if from_id == to_id:
		result.append(from_id)
		return result

	var graph_info: Dictionary = _build_adjacency_graph(settlements_by_id, routes)
	var adj: Dictionary = graph_info.get("adj", {}) as Dictionary
	var min_km_per_px: float = float(graph_info.get("min_km_per_px", 0.03))

	var path: Array[String] = _run_astar(from_id, to_id, settlements_by_id, adj, min_km_per_px)
	if not path.is_empty():
		return path

	# Fallback bridge if settlement graphs are in separate components
	_link_nearest_bridge(from_id, to_id, settlements_by_id, adj)
	path = _run_astar(from_id, to_id, settlements_by_id, adj, min_km_per_px)
	if not path.is_empty():
		return path

	result.append(from_id)
	result.append(to_id)
	return result


func compute_route_distance_km(path: Array[String], settlements_by_id: Dictionary) -> int:
	if path.size() < 2:
		return 0
	var total_km: float = 0.0
	for i: int in range(path.size() - 1):
		var a_id: String = path[i]
		var b_id: String = path[i + 1]
		var key: String = _edge_key(a_id, b_id)
		if _edge_km_cache.has(key):
			total_km += float(_edge_km_cache[key])
		elif settlements_by_id.has(a_id) and settlements_by_id.has(b_id):
			var a_rec: Dictionary = settlements_by_id[a_id] as Dictionary
			var b_rec: Dictionary = settlements_by_id[b_id] as Dictionary
			total_km += _estimate_pair_km(a_rec, b_rec)
		else:
			total_km += 40.0
	return maxi(1, roundi(total_km))


func _build_adjacency_graph(settlements_by_id: Dictionary, routes: Array) -> Dictionary:
	var adj: Dictionary = {}
	_edge_km_cache.clear()
	for sid_var: Variant in settlements_by_id.keys():
		var sid: String = str(sid_var)
		adj[sid] = []

	var min_ratio: float = KM_PER_MAP_PIXEL
	for r_var: Variant in routes:
		if typeof(r_var) != TYPE_DICTIONARY:
			continue
		var r: Dictionary = r_var as Dictionary
		var a_id: String = str(r.get("from", ""))
		var b_id: String = str(r.get("to", ""))
		if a_id.is_empty() or b_id.is_empty() or a_id == b_id:
			continue
		if not settlements_by_id.has(a_id) or not settlements_by_id.has(b_id):
			continue
		var a_rec: Dictionary = settlements_by_id[a_id] as Dictionary
		var b_rec: Dictionary = settlements_by_id[b_id] as Dictionary
		var km: float = float(r.get("km", 0.0))
		if km <= 0.0:
			km = _estimate_pair_km(a_rec, b_rec)
		var px_dist: float = _pixel_distance(a_rec, b_rec)
		if px_dist > 1.0:
			var ratio: float = km / px_dist
			if ratio > 0.005 and ratio < min_ratio:
				min_ratio = ratio
		_add_undirected_edge(adj, a_id, b_id, km)

	# Connect any isolated settlement to its nearest geographic neighbor
	for sid_var: Variant in settlements_by_id.keys():
		var sid: String = str(sid_var)
		var edges: Array = adj.get(sid, []) as Array
		if edges.is_empty():
			var nearest_id: String = _find_nearest_settlement(sid, settlements_by_id)
			if not nearest_id.is_empty():
				var a_rec: Dictionary = settlements_by_id[sid] as Dictionary
				var b_rec: Dictionary = settlements_by_id[nearest_id] as Dictionary
				var fallback_km: float = _estimate_pair_km(a_rec, b_rec)
				_add_undirected_edge(adj, sid, nearest_id, fallback_km)

	return {
		"adj": adj,
		"min_km_per_px": clampf(min_ratio * 0.95, 0.005, KM_PER_MAP_PIXEL)
	}


func _run_astar(
	from_id: String,
	to_id: String,
	settlements_by_id: Dictionary,
	adj: Dictionary,
	min_km_per_px: float
) -> Array[String]:
	var open_set: Array[String] = [from_id]
	var in_open: Dictionary = { from_id: true }
	var closed: Dictionary = {}
	var came_from: Dictionary = {}
	var g_score: Dictionary = { from_id: 0.0 }
	var goal_rec: Dictionary = settlements_by_id[to_id] as Dictionary
	var start_rec: Dictionary = settlements_by_id[from_id] as Dictionary
	var f_score: Dictionary = { from_id: _pixel_distance(start_rec, goal_rec) * min_km_per_px }

	while not open_set.is_empty():
		var best_idx: int = 0
		var current: String = open_set[0]
		var best_f: float = float(f_score.get(current, INF))
		for i: int in range(1, open_set.size()):
			var candidate: String = open_set[i]
			var cand_f: float = float(f_score.get(candidate, INF))
			if cand_f < best_f:
				best_f = cand_f
				current = candidate
				best_idx = i

		if current == to_id:
			return _reconstruct_path(came_from, current)

		open_set.remove_at(best_idx)
		in_open.erase(current)
		closed[current] = true

		var current_g: float = float(g_score.get(current, INF))
		var neighbors: Array = adj.get(current, []) as Array
		for edge_var: Variant in neighbors:
			var edge: Dictionary = edge_var as Dictionary
			var nxt: String = str(edge.get("to", ""))
			if nxt.is_empty() or closed.has(nxt):
				continue
			var step_km: float = float(edge.get("km", 40.0))
			var tentative_g: float = current_g + step_km
			if tentative_g < float(g_score.get(nxt, INF)):
				came_from[nxt] = current
				g_score[nxt] = tentative_g
				var nxt_rec: Dictionary = settlements_by_id[nxt] as Dictionary
				var h_km: float = _pixel_distance(nxt_rec, goal_rec) * min_km_per_px
				f_score[nxt] = tentative_g + h_km
				if not in_open.has(nxt):
					open_set.append(nxt)
					in_open[nxt] = true

	var empty_path: Array[String] = []
	return empty_path


func _reconstruct_path(came_from: Dictionary, current: String) -> Array[String]:
	var rev: Array[String] = [current]
	var cursor: String = current
	while came_from.has(cursor):
		cursor = str(came_from[cursor])
		rev.append(cursor)
	rev.reverse()
	return rev


func _add_undirected_edge(adj: Dictionary, a_id: String, b_id: String, km: float) -> void:
	var clamped_km: float = maxf(5.0, km)
	var key: String = _edge_key(a_id, b_id)
	if not _edge_km_cache.has(key) or clamped_km < float(_edge_km_cache[key]):
		_edge_km_cache[key] = clamped_km
	var list_a: Array = adj[a_id] as Array
	var list_b: Array = adj[b_id] as Array
	_upsert_neighbor(list_a, b_id, clamped_km)
	_upsert_neighbor(list_b, a_id, clamped_km)


func _upsert_neighbor(neighbors: Array, target_id: String, km: float) -> void:
	for item_var: Variant in neighbors:
		var item: Dictionary = item_var as Dictionary
		if str(item.get("to", "")) == target_id:
			if km < float(item.get("km", INF)):
				item["km"] = km
			return
	neighbors.append({ "to": target_id, "km": km })


func _find_nearest_settlement(from_id: String, settlements_by_id: Dictionary) -> String:
	var origin: Dictionary = settlements_by_id[from_id] as Dictionary
	var best_id: String = ""
	var best_dist: float = INF
	for sid_var: Variant in settlements_by_id.keys():
		var sid: String = str(sid_var)
		if sid == from_id:
			continue
		var other: Dictionary = settlements_by_id[sid] as Dictionary
		var d: float = _pixel_distance(origin, other)
		if d < best_dist:
			best_dist = d
			best_id = sid
	return best_id


func _link_nearest_bridge(from_id: String, to_id: String, settlements_by_id: Dictionary, adj: Dictionary) -> void:
	var a_rec: Dictionary = settlements_by_id[from_id] as Dictionary
	var b_rec: Dictionary = settlements_by_id[to_id] as Dictionary
	var km: float = _estimate_pair_km(a_rec, b_rec)
	_add_undirected_edge(adj, from_id, to_id, km)


func _pixel_distance(a_rec: Dictionary, b_rec: Dictionary) -> float:
	var ax: float = float(a_rec.get("x", 0.0))
	var ay: float = float(a_rec.get("y", 0.0))
	var bx: float = float(b_rec.get("x", 0.0))
	var by: float = float(b_rec.get("y", 0.0))
	return Vector2(ax, ay).distance_to(Vector2(bx, by))


func _estimate_pair_km(a_rec: Dictionary, b_rec: Dictionary) -> float:
	return maxf(15.0, _pixel_distance(a_rec, b_rec) * KM_PER_MAP_PIXEL)


func _edge_key(a_id: String, b_id: String) -> String:
	if a_id < b_id:
		return "%s|%s" % [a_id, b_id]
	return "%s|%s" % [b_id, a_id]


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
			var p: Dictionary = p_var as Dictionary
			var pid: String = str(p.get("id", ""))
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
	var electors_pledged: int = int(state.get("electors_pledged", 1))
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
			work_list.append({
				"id": pid_k,
				"name": str(b_rec.get("name", pid_k.capitalize()))
			})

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

		# Deterministic seasonal/chronicle wave per polity so shifts are grounded and non-chaotic
		var wave: float = _polity_day_wave(pid, day)
		var grain_score: float = clampf(
			float(base.get("grain_need", 0.50)) * (1.28 if is_winter else 0.82)
			+ winter_blend * 0.25
			- (0.28 if has_grain else 0.0)
			+ wave * 0.08,
			0.0,
			1.0
		)
		var border_score: float = clampf(
			float(base.get("aggression", 0.35))
			- float(readiness - 65) * 0.005
			- (0.35 if has_truce else 0.0)
			+ (0.10 if old_standing < -20 else 0.0)
			+ wave * 0.10,
			0.0,
			1.0
		)
		var throne_score: float = clampf(
			float(base.get("throne_focus", 0.50))
			+ float(electors_pledged - 1) * 0.08
			- (0.30 if has_elector else 0.0)
			+ wave * 0.06,
			0.0,
			1.0
		)
		var trade_score: float = clampf(
			float(base.get("trade_focus", 0.55)) * (0.78 if winter_blend > 0.65 else 1.05)
			+ (0.22 if has_trade else 0.0)
			- (0.20 if old_standing < -25 else 0.0)
			+ wave * 0.08,
			0.0,
			1.0
		)

		var delta: int = 0
		if trade_score >= 0.76 and (day % 2 == 0 or has_trade):
			delta += 1
		if has_grain or has_elector:
			if day % 3 == 0:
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

		var stance_changed: bool = (new_stance != old_stance)
		var priority: float = 0.0
		var dispatch_line: String = ""

		if stance_changed:
			priority = 1.45 + absf(float(delta)) * 0.1
			dispatch_line = "Diplomatic Shift — %s (%s) moved from %s to %s toward House Garamov (%d)." % [
				pname, capital, old_stance, new_stance, new_standing
			]
		elif border_score >= 0.76 and not has_truce:
			priority = border_score + 0.18
			if pid == "ashen":
				dispatch_line = "Frontier Intelligence — Ashen Empire marshals in Aurevannis tightened road patrols along southern trade corridors."
			else:
				dispatch_line = "Border Watch — %s increased frontier patrols out of %s; Blackthorne's 31 watch stations held firm." % [pname, capital]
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
			candidates.append({
				"priority": priority,
				"line": dispatch_line
			})

	candidates.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return float(a.get("priority", 0.0)) > float(b.get("priority", 0.0))
	)

	var max_daily: int = 2 if (day % 2 == 0 or is_winter) else 1
	var count: int = mini(max_daily, candidates.size())
	for i: int in range(count):
		var item: Dictionary = candidates[i] as Dictionary
		if float(item.get("priority", 0.0)) >= 0.74:
			dispatches.append(str(item.get("line", "")))

	return dispatches


func _polity_day_wave(polity_id: String, day: int) -> float:
	var seed_val: int = 17
	for i: int in range(polity_id.length()):
		seed_val = (seed_val * 31 + polity_id.unicode_at(i)) % 997
	var angle: float = float(day * 19 + seed_val) * 0.23
	return sin(angle)


# ---------------------------------------------------------------------------
# Grounded Treaty & Diplomacy Matrix
# ---------------------------------------------------------------------------

func get_available_treaty_types() -> Array[String]:
	var types: Array[String] = ["trade_writ", "grain_compact", "non_aggression", "elector_pact"]
	return types


func get_treaty_spec(treaty_type: String) -> Dictionary:
	return (TREATY_CATALOG.get(treaty_type, {}) as Dictionary).duplicate(true)


func can_negotiate_treaty(
	polity_id: String,
	treaty_type: String,
	polity_relations: Dictionary,
	treasury_sm: int
) -> Dictionary:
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
		return {
			"ok": false,
			"reason": "%s is already sealed with this realm." % str(spec.get("label", treaty_type)),
			"cost_sm": 0
		}

	var min_standing: int = int(spec.get("min_standing", 0))
	var standing: int = int(rec.get("standing", 0))
	if standing < min_standing:
		return {
			"ok": false,
			"reason": "Requires at least %d diplomatic standing (currently %d)." % [min_standing, standing],
			"cost_sm": int(spec.get("cost_sm", 0))
		}

	var cost_sm: int = int(spec.get("cost_sm", 0))
	if treasury_sm < cost_sm:
		return {
			"ok": false,
			"reason": "Insufficient treasury (%d SM required for %s)." % [cost_sm, str(spec.get("label", treaty_type))],
			"cost_sm": cost_sm
		}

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
		var treaties: Array = rec.get("treaties", []) as Array
		for t_var: Variant in treaties:
			var t_id: String = str(t_var)
			if not TREATY_CATALOG.has(t_id):
				continue
			var spec: Dictionary = TREATY_CATALOG[t_id] as Dictionary
			daily_sm += int(spec.get("daily_sm", 0))
			daily_grain += int(spec.get("daily_grain", 0))
			active_treaties += 1
			if t_id == "non_aggression":
				non_aggression_count += 1

	return {
		"daily_sm": daily_sm,
		"daily_grain": daily_grain,
		"active_treaties": active_treaties,
		"non_aggression_count": non_aggression_count
	}


# ---------------------------------------------------------------------------
# Character Relationship & Epistemic Memory Store
# ---------------------------------------------------------------------------

func create_initial_character_trust() -> Dictionary:
	return {
		"eldar_garamov": 100,
		"togrul_garamov": 100,
		"aliya_jamiyeva": 96,
		"cedric_ravenshield": 94,
		"korvin_varga": 92,
		"edran_thalen": 91,
		"torren_reed": 90,
		"alistair_penrose": 88,
		"eveline_rosenthal": 85,
		"cassian_garamov": 66,
		"elsbeth_goldmere": 64,
		"othmar_veyrmark": 61,
		"dragomir_vukovic": 58,
		"isolde_valemont": 54,
		"rovan_garam": 52,
		"rovan_iii": 52,
		"arch_prelate_solon": 48
	}


func create_initial_relationship_state() -> Dictionary:
	## Only source-backed directed values are seeded. Missing axes stay unrated until an event.
	var state: Dictionary = {
		"halvar_garamov|eldar_garamov": {
			"source_id": "halvar_garamov",
			"target_id": "eldar_garamov",
			"axes": {
				"trust": 64,
				"standing": 15,
				"deterrence": 95,
				"respect": 92,
				"loyalty": 78,
				"affection": 74,
				"resentment": 58
			},
			"basis": "HALVAR_GARAMOV_ASH_REAVER_CANON.md §8 — initial directed values, Halvar to Eldar.",
			"history": []
		},
		"togrul_garamov|eldar_garamov": {
			"source_id": "togrul_garamov",
			"target_id": "eldar_garamov",
			"axes": {"loyalty": 100},
			"basis": "ELDAR_GARAMOV_CANON.md — Toğrul's immutable directed personal loyalty to Eldar.",
			"history": []
		},
		"eldar_garamov|aliya_jamiyeva": {
			"source_id": "eldar_garamov",
			"target_id": "aliya_jamiyeva",
			"axes": {"affection": 100},
			"basis": "ELDAR_GARAMOV_CANON.md and relationship matrix — freely chosen, exceptionally profound marriage.",
			"history": []
		},
		"aliya_jamiyeva|eldar_garamov": {
			"source_id": "aliya_jamiyeva",
			"target_id": "eldar_garamov",
			"axes": {"affection": 100},
			"basis": "ELDAR_GARAMOV_CANON.md and relationship matrix — freely chosen, exceptionally profound marriage.",
			"history": []
		}
	}
	return state


func get_relationship_value(state: Dictionary, source_id: String, target_id: String, axis: String) -> int:
	if not RELATIONSHIP_AXES.has(axis):
		return -1
	var key: String = "%s|%s" % [source_id, target_id]
	if not state.has(key):
		return -1
	var rec: Dictionary = state[key] as Dictionary
	var axes: Dictionary = rec.get("axes", {}) as Dictionary
	if not axes.has(axis):
		return -1
	return clampi(int(axes[axis]), 0, 100)


func set_relationship_value(
	state: Dictionary,
	source_id: String,
	target_id: String,
	axis: String,
	value: int,
	campaign_day: int,
	reason: String
) -> Dictionary:
	if source_id.is_empty() or target_id.is_empty() or source_id == target_id:
		return {"ok": false, "reason": "invalid_relationship_pair"}
	if not RELATIONSHIP_AXES.has(axis):
		return {"ok": false, "reason": "unknown_relationship_axis"}
	var key: String = "%s|%s" % [source_id, target_id]
	var rec: Dictionary = state.get(key, {
		"source_id": source_id,
		"target_id": target_id,
		"axes": {},
		"basis": "Runtime event; previously unrated axis used a neutral starting point.",
		"history": []
	}) as Dictionary
	var axes: Dictionary = rec.get("axes", {}) as Dictionary
	var old_value: int = int(axes.get(axis, 50))
	var next_value: int = clampi(value, 0, 100)
	# Toğrul's personal loyalty to Eldar is a fixed canon fact, not a negotiable opinion.
	if source_id == "togrul_garamov" and target_id == "eldar_garamov" and axis == "loyalty":
		next_value = 100
	axes[axis] = next_value
	rec["axes"] = axes
	if old_value != next_value and not reason.strip_edges().is_empty():
		var history: Array = rec.get("history", []) as Array
		history.push_front({
			"campaign_day": maxi(1, campaign_day),
			"axis": axis,
			"from": old_value,
			"to": next_value,
			"reason": reason.strip_edges()
		})
		if history.size() > 24:
			history.resize(24)
		rec["history"] = history
	state[key] = rec
	return {"ok": true, "key": key, "previous": old_value, "value": next_value, "changed": old_value != next_value}


func adjust_relationship_value(
	state: Dictionary,
	source_id: String,
	target_id: String,
	axis: String,
	delta: int,
	campaign_day: int,
	reason: String
) -> Dictionary:
	var current: int = get_relationship_value(state, source_id, target_id, axis)
	if current < 0:
		current = 50
	return set_relationship_value(state, source_id, target_id, axis, current + delta, campaign_day, reason)


func create_initial_epistemic_ledger() -> Dictionary:
	var rovan_mem: Dictionary = {
		"facts": [
			"King Rovan III rules the Garam Empire from Rimegard and holds an Elector voice.",
			"King Aldric III is dead, leaving the High Throne of Valedorn vacant."
		],
		"beliefs": [
			"Winter trade passes must remain open to Garam furs and timber regardless of Valedorn's succession."
		],
		"rumors": [
			"House Garamov's closed frontier conceals deeper iron seams than the Great Survey reports."
		]
	}
	return {
		"eldar_garamov": {
			"facts": [
				"King Aldric III is dead; 4 of 7 Elector seals are required for lawful High Throne succession.",
				"Garamov Domain spans 18,240 km2, 565 km closed frontier, 31,600 residents, 121 pillars, 387 cairns, and 31 watch stations.",
				"200 active central cadre of the 1,000 sworn Black Banner hold Day-1 readiness at Blackthorne Keep.",
				"Korvin Varga directs the lawful 5-stratum Deep Reach with 0 registered surface entrances inside the Domain.",
				"Aurevannis is the imperial capital of the Ashen Empire."
			],
			"beliefs": [
				"Honour, granary discipline, and frontier readiness decide winter campaigns before steel is drawn."
			],
			"rumors": [
				"Ashen couriers from Aurevannis are sounding southern Valedorn toll-keepers."
			]
		},
		"togrul_garamov": {
			"facts": [
				"Toğrul Garamov is Eldar's full younger brother, four years younger and twenty-eight at Campaign Day 1.",
				"Toğrul is House Garamov's personal household champion, not a sworn Black Banner member or independent commander.",
				"His directed personal loyalty to Eldar is established at 100/100.",
				"Toğrul and Kael Draven first met at Widow's Notch when Eldar was twenty-four, Toğrul twenty and Kael twenty-seven."
			],
			"beliefs": [],
			"rumors": []
		},
		"aliya_jamiyeva": {
			"facts": [
				"Blackthorne Winter Reserve Granaries sustain 31,600 Domain residents through Blackfrost.",
				"First Civil Regent holds civil ledger authority whenever Eldar leads the vanguard."
			],
			"beliefs": [
				"Securing Goldmere winter grain barges before Blackfrost safeguards northern morale."
			],
			"rumors": [
				"Valedorn courtiers wager House Garamov will march south without legal Elector backing."
			]
		},
		"cedric_ravenshield": {
			"facts": [
				"200 active central cadre of the 1,000 sworn Black Banner stand ready alongside 700 Domain Wardens.",
				"31 watch stations guard the 565 km closed frontier and Frostgate Watershed."
			],
			"beliefs": [
				"Holding Greybridge and Frostgate prevents winter encirclement."
			],
			"rumors": [
				"Unmarked heavy sleighs were sighted along the Hollow Crown marches."
			]
		},
		"korvin_varga": {
			"facts": [
				"All 5 Deep Reach strata operate under Eldar Garamov's Lawful Writ with 0 Domain surface entrances.",
				"Widow's Notch remains sealed stone."
			],
			"beliefs": [
				"Reinforcing Stratum III ironvein timbering strengthens winter arms without risking frontier breach."
			],
			"rumors": [
				"Foreign surveyors questioned miners near outer watershed inns."
			]
		},
		"alistair_penrose": {
			"facts": [
				"Four of Seven Electors must affix wax seals for lawful High Throne acclamation.",
				"House Garamov holds 1 sworn Elector seat at Campaign Day 1."
			],
			"beliefs": [
				"Formal trade writs and grain compacts win wavering Electors more durably than coercion."
			],
			"rumors": [
				"Arch-Prelate Solon Vane is delaying Lumenhold's declaration until grain prices peak."
			]
		},
		"edran_thalen": {
			"facts": [
				"Blackthorne Academy drills Black Banner officer cadets in winter logistics, topography, and command.",
				"24 cadets stand in the Day-1 winter cohort."
			],
			"beliefs": [
				"Disciplined officer training directly preserves readiness across all 31 watch stations during Blackfrost."
			],
			"rumors": [
				"Young Veyrmark captains requested guest instruction at Blackthorne Academy."
			]
		},
		"eveline_rosenthal": {
			"facts": [
				"Frostgate Outer Hall is the sole authorized envoy hall outside the closed frontier."
			],
			"beliefs": [
				"Documented Second Compact parity disarms southern suspicion of House Garamov."
			],
			"rumors": [
				"Aurevannis envoys exaggerate Ashen winter mobilization to rattle Valedorn houses."
			]
		},
		"isolde_valemont": {
			"facts": [
				"Valedorn City faces contested succession following King Aldric III's death."
			],
			"beliefs": [
				"Eldar Garamov commands unmatched northern discipline and cannot be ignored by the Elector council."
			],
			"rumors": [
				"King Rovan III of Garam is negotiating conditional border tariffs."
			]
		},
		"rovan_garam": rovan_mem.duplicate(true),
		"rovan_iii": rovan_mem.duplicate(true),
		"elsbeth_goldmere": {
			"facts": [
				"House Goldmere holds an Elector seat and oversees critical winter river grain barges."
			],
			"beliefs": [
				"A sworn escort guarantee through Early Winter earns Goldmere's diplomatic trust."
			],
			"rumors": [
				"Unlicensed toll-collectors near Greybridge stopped two southbound grain barges."
			]
		}
	}


func get_character_epistemic(ledger: Dictionary, char_id: String) -> Dictionary:
	if ledger.has(char_id):
		var raw: Dictionary = ledger[char_id] as Dictionary
		return {
			"facts": (raw.get("facts", []) as Array).duplicate(),
			"beliefs": (raw.get("beliefs", []) as Array).duplicate(),
			"rumors": (raw.get("rumors", []) as Array).duplicate()
		}
	return {
		"facts": [
			"King Aldric III is dead and the High Throne of Valedorn stands vacant.",
			"Eldar Garamov governs the closed northern Garamov Domain from Blackthorne Keep."
		],
		"beliefs": [
			"Winter grain reserves and lawful Elector seals will decide the coming season."
		],
		"rumors": [
			"Couriers ride hard between Valedorn City, Rimegard, and Aurevannis."
		]
	}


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
	var next_level: int = mini(5, current_level + 1)
	var next_readiness: int = clampi(current_readiness + 5, 0, 100)
	watch_station_readiness = next_readiness
	return {
		"cost_sm": 550,
		"next_level": next_level,
		"next_readiness": next_readiness,
		"cadets_trained_delta": 12,
		"cadets_trained_total": academy_cadets_trained,
		"cadre_bonus": 10
	}


func compute_watch_reinforcement_outcome(current_readiness: int) -> Dictionary:
	var next_readiness: int = clampi(current_readiness + 10, 0, 100)
	watch_station_readiness = next_readiness
	return {
		"cost_sm": 650,
		"next_readiness": next_readiness,
		"readiness_gain": next_readiness - current_readiness
	}


func evaluate_winter_attrition(state: Dictionary) -> Dictionary:
	var is_winter: bool = bool(state.get("is_winter", false))
	var winter_blend: float = float(state.get("winter_blend", 0.25))
	var winter_grain_t: int = int(state.get("winter_grain_t", 1900))
	var readiness: int = int(state.get("watch_station_readiness", watch_station_readiness))
	var academy_level: int = int(state.get("academy_training_level", 1))
	var non_aggression_count: int = int(state.get("non_aggression_count", 0))

	# Grounded winter grain burn reduced by Blackthorne Academy logistics discipline
	var base_grain: int = 11
	if winter_blend >= 0.65:
		base_grain = 22
	elif is_winter:
		base_grain = 18
	var logistics_savings: int = mini(3, maxi(0, academy_level - 1))
	var grain_burn: int = maxi(8, base_grain - logistics_savings)

	var readiness_delta: int = 0
	if winter_blend >= 0.65:
		readiness_delta -= 2
	elif is_winter:
		readiness_delta -= 1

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

	return {
		"grain_consumption_t": grain_burn,
		"readiness_delta": readiness_delta,
		"next_readiness": next_readiness,
		"troop_attrition": troop_attrition,
		"summary": summary
	}

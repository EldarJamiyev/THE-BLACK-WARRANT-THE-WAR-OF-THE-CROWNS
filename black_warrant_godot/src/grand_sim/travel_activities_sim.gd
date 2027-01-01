class_name TravelActivitiesSim
extends RefCounted
## TravelActivitiesSim — Route itineraries & danger mitigation, Regency Scales
## of Power (Aliya Garamov canonical default), and 6 Grand Activities.

const ACTIVITY_TYPES: Array[String] = [
	"feast", "hunt", "grand_tournament", "pilgrimage", "grand_wedding", "royal_tour"
]
const DEFAULT_ACTIVITY_COSTS: Dictionary = {
	"feast": 75, "hunt": 60, "grand_tournament": 180,
	"pilgrimage": 100, "grand_wedding": 200, "royal_tour": 150
}

var _activity_defs: Dictionary = {}
var travels: Dictionary = {}  ## char_id -> itinerary dict
var regencies: Dictionary = {"garamov_domain": {"regent_id": "aliya_garamov", "power_scale": 35}}
var activities: Dictionary = {}  ## activity_id -> activity dict
var _next_activity_seq: int = 1

func load_activities(doc: Dictionary) -> void:
	_activity_defs.clear()
	for a_var: Variant in (doc.get("activities", []) as Array):
		if a_var is Dictionary:
			var a: Dictionary = a_var as Dictionary
			_activity_defs[str(a.get("id", ""))] = a.duplicate(true)

func plan_travel(char_id: String, route_ids: Array, danger_by_node: Dictionary = {}, escort_rating: int = 0) -> Dictionary:
	if char_id.is_empty() or route_ids.is_empty():
		return {"ok": false, "reason": "empty_route"}
	var stops: Array[String] = []
	var total_danger: int = 0
	for n_var: Variant in route_ids:
		var nid: String = str(n_var)
		stops.append(nid)
		var base_d: int = int(danger_by_node.get(nid, 10))
		total_danger += maxi(0, base_d - escort_rating)
	var avg_danger: int = int(round(float(total_danger) / float(maxi(1, stops.size()))))
	var itin: Dictionary = {
		"char_id": char_id,
		"stops": stops,
		"index": 0,
		"danger_rating": avg_danger,
		"total_danger": total_danger,
		"escort_rating": escort_rating,
		"arrived": stops.size() <= 1
	}
	travels[char_id] = itin
	return {"ok": true, "char_id": char_id, "stop_count": stops.size(), "danger_rating": avg_danger, "destination": stops[stops.size() - 1]}

func step_travel_day(char_id: String) -> Dictionary:
	if not travels.has(char_id):
		return {"ok": false, "arrived": true, "node": ""}
	var t: Dictionary = travels[char_id] as Dictionary
	var stops: Array = t.get("stops", []) as Array
	var idx: int = int(t.get("index", 0))
	if idx < stops.size() - 1:
		idx += 1
	t["index"] = idx
	var arrived: bool = idx >= stops.size() - 1
	t["arrived"] = arrived
	travels[char_id] = t
	return {"ok": true, "char_id": char_id, "node": str(stops[idx]) if not stops.is_empty() else "", "index": idx, "arrived": arrived, "danger_rating": int(t.get("danger_rating", 0))}

func assign_regent(realm_id: String, regent_id: String) -> void:
	if realm_id.is_empty():
		return
	var cur: Dictionary = regencies.get(realm_id, {"regent_id": "", "power_scale": 25}) as Dictionary
	cur["regent_id"] = regent_id
	regencies[realm_id] = cur

func shift_regency_power(realm_id: String, delta: int) -> int:
	if realm_id.is_empty():
		return 0
	var cur: Dictionary = regencies.get(realm_id, {"regent_id": "", "power_scale": 25}) as Dictionary
	var val: int = clampi(int(cur.get("power_scale", 25)) + delta, 0, 100)
	cur["power_scale"] = val
	regencies[realm_id] = cur
	return val

func get_regency(realm_id: String) -> Dictionary:
	return (regencies.get(realm_id, {"regent_id": "", "power_scale": 0}) as Dictionary).duplicate(true)

func start_activity(activity_type: String, host_id: String, location_id: String, treasury_sm: int) -> Dictionary:
	if not (activity_type in ACTIVITY_TYPES) and not _activity_defs.has(activity_type):
		return {"ok": false, "reason": "unknown_activity"}
	var def: Dictionary = _activity_defs.get(activity_type, {}) as Dictionary
	var cost: int = int(def.get("costSm", DEFAULT_ACTIVITY_COSTS.get(activity_type, 75)))
	if treasury_sm < cost:
		return {"ok": false, "reason": "insufficient_silver", "cost_sm": cost}
	var phases: int = maxi(2, int(def.get("phases", 3)))
	var aid: String = "act_%04d_%s" % [_next_activity_seq, activity_type]
	_next_activity_seq += 1
	activities[aid] = {
		"id": aid,
		"type": activity_type,
		"host_id": host_id,
		"location_id": location_id,
		"phase": 1,
		"max_phases": phases,
		"cost_sm": cost,
		"completed": false
	}
	return {"ok": true, "activity_id": aid, "type": activity_type, "cost_sm": cost, "max_phases": phases}

func advance_activity_phase(activity_id: String) -> Dictionary:
	if not activities.has(activity_id):
		return {"ok": false, "reason": "unknown_activity"}
	var a: Dictionary = activities[activity_id] as Dictionary
	if bool(a.get("completed", false)):
		return {"ok": true, "activity_id": activity_id, "phase": int(a["phase"]), "completed": true}
	var ph: int = int(a.get("phase", 1)) + 1
	var max_ph: int = int(a.get("max_phases", 3))
	var done: bool = ph >= max_ph
	a["phase"] = mini(ph, max_ph)
	a["completed"] = done
	activities[activity_id] = a
	return {"ok": true, "activity_id": activity_id, "phase": int(a["phase"]), "completed": done, "prestige_gain": 60 if done else 0, "stress_loss": 25 if done else 0}

func serialize() -> Dictionary:
	return {"travels": travels.duplicate(true), "regencies": regencies.duplicate(true), "activities": activities.duplicate(true), "next_activity_seq": _next_activity_seq}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("travels")) == TYPE_DICTIONARY:
		travels = (d["travels"] as Dictionary).duplicate(true)
	if typeof(d.get("regencies")) == TYPE_DICTIONARY:
		regencies = (d["regencies"] as Dictionary).duplicate(true)
	if typeof(d.get("activities")) == TYPE_DICTIONARY:
		activities = (d["activities"] as Dictionary).duplicate(true)
	_next_activity_seq = maxi(1, int(d.get("next_activity_seq", 1)))

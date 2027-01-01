class_name FaithSim
extends RefCounted
## FaithSim — Faiths, tenets, doctrines, crime causes, hostility tiers, fervor, holy sites & Head of Faith actions.

const HOF_COSTS: Dictionary = {
	"request_silver": 250,
	"request_claim": 500,
	"seek_indulgence": 0,
	"excommunicate": 400,
	"great_holy_war": 1200
}
const REFORM_PIETY_COST: int = 1000

var _faiths: Dictionary = {}
var _fervor: Dictionary = {}

func load_catalog(doc: Dictionary) -> void:
	_faiths.clear()
	_fervor.clear()
	if doc.is_empty():
		return
	var raw_faiths: Variant = doc.get("faiths", [])
	if typeof(raw_faiths) != TYPE_ARRAY:
		return
	for f_v: Variant in (raw_faiths as Array):
		if typeof(f_v) != TYPE_DICTIONARY:
			continue
		var fd: Dictionary = (f_v as Dictionary).duplicate(true)
		var fid: String = str(fd.get("id", ""))
		if fid.is_empty():
			continue
		_faiths[fid] = fd
		_fervor[fid] = clampf(float(fd.get("fervor", 65.0)), 0.0, 100.0)

func get_faith(faith_id: String) -> Dictionary:
	if not _faiths.has(faith_id):
		return {}
	var res: Dictionary = (_faiths[faith_id] as Dictionary).duplicate(true)
	res["fervor"] = float(_fervor.get(faith_id, 65.0))
	return res

func get_faith_count() -> int:
	return _faiths.size()

func get_hostility_tier(faith_a: String, faith_b: String) -> String:
	if faith_a == faith_b:
		return "righteous"
	if not _faiths.has(faith_a) or not _faiths.has(faith_b):
		return "hostile"
	var fa: Dictionary = _faiths[faith_a] as Dictionary
	var fb: Dictionary = _faiths[faith_b] as Dictionary
	if str(fa.get("group", "")) == str(fb.get("group", "")) and not str(fa.get("group", "")).is_empty():
		return "astray"
	var sa: String = str(fa.get("stance_to_outsiders", "hostile"))
	var sb: String = str(fb.get("stance_to_outsiders", "hostile"))
	if sa == "evil" or sb == "evil":
		return "evil"
	return "hostile"

func has_crime_cause(faith_id: String, offense: String) -> bool:
	if not _faiths.has(faith_id) or offense.is_empty():
		return false
	var fd: Dictionary = _faiths[faith_id] as Dictionary
	var doctrines: Dictionary = fd.get("doctrines", {}) as Dictionary if typeof(fd.get("doctrines")) == TYPE_DICTIONARY else {}
	var crimes: Variant = doctrines.get("crimes", [])
	if typeof(crimes) == TYPE_ARRAY:
		return (crimes as Array).has(offense)
	if typeof(crimes) == TYPE_DICTIONARY:
		return bool((crimes as Dictionary).get(offense, false))
	return false

func adjust_fervor(faith_id: String, delta: float) -> float:
	if not _faiths.has(faith_id):
		return 0.0
	var next_val: float = clampf(float(_fervor.get(faith_id, 65.0)) + delta, 0.0, 100.0)
	_fervor[faith_id] = next_val
	return next_val

func head_of_faith_action(
	faith_id: String,
	actor_id: String,
	target_id: String,
	action: String,
	piety: int
) -> Dictionary:
	if not _faiths.has(faith_id) or actor_id.is_empty():
		return { "ok": false, "reason": "invalid_faith_or_actor" }
	if not HOF_COSTS.has(action):
		return { "ok": false, "reason": "unknown_hof_action" }
	var cost: int = int(HOF_COSTS[action])
	if piety < cost:
		return { "ok": false, "reason": "insufficient_piety", "required": cost, "have": piety }
	var outcome: Dictionary = {
		"ok": true,
		"faith_id": faith_id,
		"actor_id": actor_id,
		"target_id": target_id,
		"action": action,
		"piety_cost": cost
	}
	match action:
		"request_silver":
			outcome["silver_granted"] = 350
		"request_claim":
			outcome["claim_granted"] = true
		"seek_indulgence":
			outcome["silver_cost"] = 150
			outcome["piety_granted"] = 250
		"excommunicate":
			outcome["excommunicated_id"] = target_id
			adjust_fervor(faith_id, -2.0)
		"great_holy_war":
			outcome["war_declared"] = true
			adjust_fervor(faith_id, -10.0)
	return outcome

func reform_faith(
	base_id: String,
	new_id: String,
	new_name: String,
	tenets: Array,
	doctrines: Dictionary,
	piety: int
) -> Dictionary:
	if not _faiths.has(base_id) or new_id.is_empty() or _faiths.has(new_id):
		return { "ok": false, "reason": "invalid_reform_params" }
	if piety < REFORM_PIETY_COST:
		return { "ok": false, "reason": "insufficient_piety", "required": REFORM_PIETY_COST, "have": piety }
	if tenets.size() != 3:
		return { "ok": false, "reason": "must_specify_3_tenets" }
	var base: Dictionary = _faiths[base_id] as Dictionary
	var reformed: Dictionary = base.duplicate(true)
	reformed["id"] = new_id
	reformed["name"] = new_name if not new_name.is_empty() else new_id.capitalize()
	reformed["tenets"] = tenets.duplicate()
	reformed["doctrines"] = doctrines.duplicate(true)
	reformed["parent_faith"] = base_id
	reformed["reformed"] = true
	_faiths[new_id] = reformed
	_fervor[new_id] = 85.0
	return { "ok": true, "faith_id": new_id, "piety_cost": REFORM_PIETY_COST, "faith": reformed.duplicate(true) }

func serialize() -> Dictionary:
	return {
		"faiths": _faiths.duplicate(true),
		"fervor": _fervor.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	if d.is_empty():
		return
	if typeof(d.get("faiths")) == TYPE_DICTIONARY:
		_faiths = (d["faiths"] as Dictionary).duplicate(true)
	if typeof(d.get("fervor")) == TYPE_DICTIONARY:
		_fervor = (d["fervor"] as Dictionary).duplicate(true)

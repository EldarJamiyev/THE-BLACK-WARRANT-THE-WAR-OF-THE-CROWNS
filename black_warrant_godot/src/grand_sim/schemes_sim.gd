class_name SchemesSim
extends RefCounted
## SchemesSim — Multi-phase agent-based scheme engine with power, secrecy, slots, and countermeasures.

const MAX_AGENT_SLOTS: int = 5
const VALID_COUNTERMEASURES: Array[String] = [
	"double_guards",
	"intercept_couriers",
	"redouble_watch"
]
const COUNTERMEASURE_EFFECTS: Dictionary = {
	"double_guards": { "power_penalty": 18, "secrecy_penalty": 8 },
	"intercept_couriers": { "power_penalty": 10, "secrecy_penalty": 20 },
	"redouble_watch": { "power_penalty": 14, "secrecy_penalty": 14 }
}

var _scheme_defs: Dictionary = {}
var _schemes: Dictionary = {}
var _countermeasures: Dictionary = {}
var _next_scheme_seq: int = 1

func load_scheme_defs(defs: Array) -> void:
	for raw_v: Variant in defs:
		if typeof(raw_v) != TYPE_DICTIONARY:
			continue
		var d: Dictionary = raw_v as Dictionary
		var stype: String = str(d.get("id", d.get("type", "")))
		if stype.is_empty():
			continue
		_scheme_defs[stype] = d.duplicate(true)

func get_scheme_def(scheme_type: String) -> Dictionary:
	if _scheme_defs.has(scheme_type):
		return (_scheme_defs[scheme_type] as Dictionary).duplicate(true)
	return {
		"id": scheme_type,
		"category": "hostile",
		"base_power": 25,
		"base_secrecy": 60,
		"duration_phases": 6,
		"hostile": true,
		"outcomes": { "success": "scheme_succeeded", "failure": "scheme_failed", "discovered": "scheme_exposed" }
	}

func start_scheme(scheme_type: String, owner_id: String, target_id: String, current_day: int = 1) -> Dictionary:
	if scheme_type.is_empty() or owner_id.is_empty() or target_id.is_empty() or owner_id == target_id:
		return { "ok": false, "reason": "invalid_scheme_params" }

	var def: Dictionary = get_scheme_def(scheme_type)
	var sid: String = "sch_%d" % _next_scheme_seq
	_next_scheme_seq += 1

	var base_power: int = int(def.get("base_power", 25))
	var base_secrecy: int = int(def.get("base_secrecy", 60))
	var duration_phases: int = maxi(1, int(def.get("duration_phases", 6)))
	var scheme: Dictionary = {
		"id": sid,
		"type": scheme_type,
		"category": str(def.get("category", "hostile")),
		"owner_id": owner_id,
		"target_id": target_id,
		"hostile": bool(def.get("hostile", true)),
		"started_day": current_day,
		"phase": 0,
		"duration_phases": duration_phases,
		"base_power": base_power,
		"base_secrecy": base_secrecy,
		"power": base_power,
		"success_chance": 5,
		"secrecy": clampi(base_secrecy, 0, 95),
		"agents": [],
		"discovered": false,
		"status": "active",
		"outcomes": (def.get("outcomes", {}) as Dictionary).duplicate(true)
	}
	_recompute_scheme_metrics(scheme)
	_schemes[sid] = scheme
	return { "ok": true, "scheme_id": sid, "scheme": scheme.duplicate(true) }

func add_agent(
	scheme_id: String,
	agent_id: String,
	role: String = "accomplice",
	power_bonus: int = 12,
	via_hook: bool = false
) -> bool:
	if scheme_id.is_empty() or agent_id.is_empty() or not _schemes.has(scheme_id):
		return false
	var scheme: Dictionary = _schemes[scheme_id] as Dictionary
	if str(scheme.get("status", "")) != "active":
		return false
	if agent_id == str(scheme.get("owner_id", "")) or agent_id == str(scheme.get("target_id", "")):
		return false
	var agents: Array = scheme.get("agents", []) as Array
	if agents.size() >= MAX_AGENT_SLOTS:
		return false
	for existing_v: Variant in agents:
		if typeof(existing_v) == TYPE_DICTIONARY and str((existing_v as Dictionary).get("agent_id", "")) == agent_id:
			return false
	agents.append({
		"agent_id": agent_id,
		"role": role if not role.is_empty() else "accomplice",
		"power_bonus": maxi(1, power_bonus),
		"via_hook": via_hook,
		"secrecy_delta": -6 if via_hook else -3
	})
	scheme["agents"] = agents
	_recompute_scheme_metrics(scheme)
	return true

func set_countermeasure(target_id: String, counter_id: String) -> void:
	if target_id.is_empty():
		return
	if counter_id.is_empty():
		_countermeasures.erase(target_id)
	elif VALID_COUNTERMEASURES.has(counter_id):
		_countermeasures[target_id] = counter_id
	for sid_v: Variant in _schemes.keys():
		var scheme: Dictionary = _schemes[sid_v] as Dictionary
		if str(scheme.get("target_id", "")) == target_id and str(scheme.get("status", "")) == "active":
			_recompute_scheme_metrics(scheme)

func get_countermeasure(target_id: String) -> String:
	return str(_countermeasures.get(target_id, ""))

func step_monthly(current_day: int, rng: RandomNumberGenerator = null) -> Array[Dictionary]:
	var results: Array[Dictionary] = []
	for sid_v: Variant in _schemes.keys():
		var scheme: Dictionary = _schemes[sid_v] as Dictionary
		if str(scheme.get("status", "")) != "active":
			continue
		_recompute_scheme_metrics(scheme)
		var power: int = int(scheme.get("power", 25))
		var phase_step: int = 2 if power >= 75 else 1
		scheme["phase"] = mini(int(scheme.get("duration_phases", 6)), int(scheme.get("phase", 0)) + phase_step)

		# Discovery roll for hostile schemes
		if bool(scheme.get("hostile", true)) and not bool(scheme.get("discovered", false)):
			var secrecy: int = int(scheme.get("secrecy", 50))
			var detect_prob: float = clampf(float(100 - secrecy) * 0.004, 0.02, 0.35)
			var detect_roll: float = rng.randf() if rng != null else 0.99
			if detect_roll < detect_prob:
				scheme["discovered"] = true
				results.append({
					"scheme_id": str(scheme.get("id", "")),
					"type": str(scheme.get("type", "")),
					"owner_id": str(scheme.get("owner_id", "")),
					"target_id": str(scheme.get("target_id", "")),
					"event": "scheme_discovered",
					"day": current_day,
					"secrecy": secrecy
				})

		# Check completion
		if int(scheme.get("phase", 0)) >= int(scheme.get("duration_phases", 6)):
			var chance: int = int(scheme.get("success_chance", 5))
			var success_roll: int = rng.randi_range(1, 100) if rng != null else 50
			var succeeded: bool = success_roll <= chance
			scheme["status"] = "succeeded" if succeeded else "failed"
			var outcomes: Dictionary = scheme.get("outcomes", {}) as Dictionary
			results.append({
				"scheme_id": str(scheme.get("id", "")),
				"type": str(scheme.get("type", "")),
				"owner_id": str(scheme.get("owner_id", "")),
				"target_id": str(scheme.get("target_id", "")),
				"event": "scheme_complete",
				"succeeded": succeeded,
				"discovered": bool(scheme.get("discovered", false)),
				"success_chance": chance,
				"outcome_key": str(outcomes.get("success" if succeeded else "failure", "scheme_complete")),
				"day": current_day
			})
	return results

func get_active_schemes(owner_id: String = "") -> Array[Dictionary]:
	var active: Array[Dictionary] = []
	for sid_v: Variant in _schemes.keys():
		var scheme: Dictionary = _schemes[sid_v] as Dictionary
		if str(scheme.get("status", "")) != "active":
			continue
		if not owner_id.is_empty() and str(scheme.get("owner_id", "")) != owner_id:
			continue
		active.append(scheme.duplicate(true))
	return active

func cancel_scheme(scheme_id: String) -> bool:
	if not _schemes.has(scheme_id):
		return false
	var scheme: Dictionary = _schemes[scheme_id] as Dictionary
	if str(scheme.get("status", "")) != "active":
		return false
	scheme["status"] = "cancelled"
	return true

func _recompute_scheme_metrics(scheme: Dictionary) -> void:
	var power: int = int(scheme.get("base_power", 25))
	var secrecy: int = int(scheme.get("base_secrecy", 60))
	var agents: Array = scheme.get("agents", []) as Array
	for ag_v: Variant in agents:
		if typeof(ag_v) != TYPE_DICTIONARY:
			continue
		var ag: Dictionary = ag_v as Dictionary
		power += int(ag.get("power_bonus", 0))
		secrecy += int(ag.get("secrecy_delta", -3))

	var target_id: String = str(scheme.get("target_id", ""))
	var counter_id: String = str(_countermeasures.get(target_id, ""))
	if not counter_id.is_empty() and COUNTERMEASURE_EFFECTS.has(counter_id):
		var ce: Dictionary = COUNTERMEASURE_EFFECTS[counter_id] as Dictionary
		if bool(scheme.get("hostile", true)):
			power -= int(ce.get("power_penalty", 0))
			secrecy -= int(ce.get("secrecy_penalty", 0))

	if bool(scheme.get("discovered", false)):
		secrecy -= 25

	var final_power: int = clampi(power, 5, 100)
	scheme["power"] = final_power
	scheme["success_chance"] = clampi(final_power, 5, 95)
	scheme["secrecy"] = clampi(secrecy, 0, 95)

func serialize() -> Dictionary:
	return {
		"scheme_defs": _scheme_defs.duplicate(true),
		"schemes": _schemes.duplicate(true),
		"countermeasures": _countermeasures.duplicate(true),
		"next_scheme_seq": _next_scheme_seq
	}

func deserialize(d: Dictionary) -> void:
	_schemes.clear()
	_countermeasures.clear()
	if d.is_empty():
		return
	if typeof(d.get("scheme_defs")) == TYPE_DICTIONARY and not (d["scheme_defs"] as Dictionary).is_empty():
		_scheme_defs = (d["scheme_defs"] as Dictionary).duplicate(true)
	if typeof(d.get("schemes")) == TYPE_DICTIONARY:
		_schemes = (d["schemes"] as Dictionary).duplicate(true)
	if typeof(d.get("countermeasures")) == TYPE_DICTIONARY:
		_countermeasures = (d["countermeasures"] as Dictionary).duplicate(true)
	_next_scheme_seq = maxi(1, int(d.get("next_scheme_seq", 1)))

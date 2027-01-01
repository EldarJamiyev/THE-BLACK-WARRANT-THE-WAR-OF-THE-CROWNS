class_name WarCasusBelliSim
extends RefCounted
## WarCasusBelliSim — Casus Belli, 5-year truces, warscore (-100..+100),
## Men-at-Arms counter matrix, named Court Knights, and Prisoner Dungeon.

const TRUCE_DAYS: int = 1825  ## 5 years
const BATTLE_CAP: int = 50
const DEFAULT_CBS: Array[String] = [
	"claim", "de_jure", "conquest", "subjugation", "independence",
	"liberty", "claimant", "holy_war", "excommunication", "vendetta", "electoral_supremacy"
]
const PRISONER_ACTIONS: Array[String] = [
	"ransom", "demand_hook", "convert", "recruit", "torture", "execute", "house_arrest"
]

var _cb_defs: Dictionary = {}
var _maa_defs: Dictionary = {}
var maa_stacks: Dictionary = {}
var wars: Dictionary = {}  ## war_id -> war dict
var truces: Dictionary = {}  ## "a|b" -> expire_day
var prisoners: Dictionary = {}  ## prisoner_id -> {"jailor_id", "is_ruler", "war_id", "house_arrest"}
var _next_war_seq: int = 1

func load_catalogs(cb_doc: Dictionary, maa_doc: Dictionary) -> void:
	_cb_defs.clear()
	_maa_defs.clear()
	for cb_var: Variant in (cb_doc.get("casusBelli", []) as Array):
		if cb_var is Dictionary:
			var cb: Dictionary = cb_var as Dictionary
			_cb_defs[str(cb.get("id", ""))] = cb.duplicate(true)
	for m_var: Variant in (maa_doc.get("units", []) as Array):
		if m_var is Dictionary:
			var m: Dictionary = m_var as Dictionary
			_maa_defs[str(m.get("id", ""))] = m.duplicate(true)

func get_cb_definition(cb_id: String) -> Dictionary:
	return (_cb_defs.get(cb_id, {}) as Dictionary).duplicate(true)

func muster_regiment(unit_id: String) -> Dictionary:
	if not _maa_defs.has(unit_id):
		return {"ok": false, "reason": "unknown_regiment"}
	maa_stacks[unit_id] = maxi(0, int(maa_stacks.get(unit_id, 0))) + 1
	return {"ok": true, "unit_id": unit_id, "count": int(maa_stacks[unit_id])}

func get_regiment_count(unit_id: String) -> int:
	return maxi(0, int(maa_stacks.get(unit_id, 0)))

func _truce_key(a: String, b: String) -> String:
	return "%s|%s" % [a, b] if a < b else "%s|%s" % [b, a]

func has_truce(a: String, b: String, current_day: int) -> bool:
	return int(truces.get(_truce_key(a, b), -1)) > current_day

func declare_war(cb_id: String, attacker_id: String, defender_id: String, target_title_id: String, current_day: int) -> Dictionary:
	if attacker_id.is_empty() or defender_id.is_empty() or attacker_id == defender_id:
		return {"ok": false, "reason": "invalid_belligerents"}
	if not (cb_id in DEFAULT_CBS) and not _cb_defs.has(cb_id):
		return {"ok": false, "reason": "unknown_cb"}
	if has_truce(attacker_id, defender_id, current_day):
		return {"ok": false, "reason": "active_truce"}
	var wid: String = "war_%04d" % _next_war_seq
	_next_war_seq += 1
	wars[wid] = {
		"id": wid,
		"cb_id": cb_id,
		"attacker_id": attacker_id,
		"defender_id": defender_id,
		"target_title_id": target_title_id,
		"start_day": current_day,
		"battle_score": 0,
		"occupation_score": 0,
		"capture_score": 0,
		"warscore": 0,
		"active": true,
		"outcome": ""
	}
	return {"ok": true, "war_id": wid, "cb_id": cb_id}

func _recalc_warscore(w: Dictionary) -> int:
	var total: int = clampi(int(w.get("battle_score", 0)) + int(w.get("occupation_score", 0)) + int(w.get("capture_score", 0)), -100, 100)
	w["warscore"] = total
	return total

func record_battle(war_id: String, winner_side: String, delta_score: int) -> Dictionary:
	if not wars.has(war_id):
		return {"ok": false, "reason": "unknown_war"}
	var w: Dictionary = wars[war_id] as Dictionary
	if not bool(w.get("active", false)):
		return {"ok": false, "reason": "war_ended"}
	var sign: int = 1 if winner_side == "attacker" else -1
	w["battle_score"] = clampi(int(w.get("battle_score", 0)) + sign * absi(delta_score), -BATTLE_CAP, BATTLE_CAP)
	var ws: int = _recalc_warscore(w)
	wars[war_id] = w
	return {"ok": true, "war_id": war_id, "warscore": ws, "battle_score": int(w["battle_score"])}

func record_occupation(war_id: String, holder_side: String, delta_score: int) -> Dictionary:
	if not wars.has(war_id):
		return {"ok": false, "reason": "unknown_war"}
	var w: Dictionary = wars[war_id] as Dictionary
	if not bool(w.get("active", false)):
		return {"ok": false, "reason": "war_ended"}
	var sign: int = 1 if holder_side == "attacker" else -1
	w["occupation_score"] = clampi(int(w.get("occupation_score", 0)) + sign * absi(delta_score), -100, 100)
	var ws: int = _recalc_warscore(w)
	wars[war_id] = w
	return {"ok": true, "war_id": war_id, "warscore": ws, "occupation_score": int(w["occupation_score"])}

func capture_character(jailor_id: String, prisoner_id: String, is_ruler: bool = false, war_id: String = "") -> Dictionary:
	if jailor_id.is_empty() or prisoner_id.is_empty():
		return {"ok": false, "reason": "invalid_args"}
	prisoners[prisoner_id] = {"jailor_id": jailor_id, "prisoner_id": prisoner_id, "is_ruler": is_ruler, "war_id": war_id, "house_arrest": false}
	var bonus: int = 100 if is_ruler else 50
	if not war_id.is_empty() and wars.has(war_id):
		var w: Dictionary = wars[war_id] as Dictionary
		var sign: int = 1 if jailor_id == str(w.get("attacker_id", "")) else -1
		w["capture_score"] = clampi(sign * bonus, -100, 100)
		_recalc_warscore(w)
		wars[war_id] = w
	return {"ok": true, "prisoner_id": prisoner_id, "jailor_id": jailor_id, "warscore_bonus": bonus}

func prisoner_action(jailor_id: String, prisoner_id: String, action: String) -> Dictionary:
	if not prisoners.has(prisoner_id):
		return {"ok": false, "reason": "not_imprisoned"}
	var p: Dictionary = prisoners[prisoner_id] as Dictionary
	if str(p.get("jailor_id", "")) != jailor_id or not (action in PRISONER_ACTIONS):
		return {"ok": false, "reason": "invalid_action"}
	if action == "house_arrest":
		p["house_arrest"] = true
		prisoners[prisoner_id] = p
		return {"ok": true, "action": action, "released": false}
	var released: bool = action in ["ransom", "demand_hook", "convert", "recruit", "execute"]
	var silver_gain: int = (100 if bool(p.get("is_ruler", false)) else 50) if action == "ransom" else 0
	var dread_gain: int = 15 if action == "torture" else (20 if action == "execute" else 0)
	if released:
		prisoners.erase(prisoner_id)
	return {"ok": true, "action": action, "released": released, "silver_gain": silver_gain, "dread_gain": dread_gain, "executed": action == "execute"}

func resolve_war(war_id: String, outcome: String, current_day: int) -> Dictionary:
	if not wars.has(war_id):
		return {"ok": false, "reason": "unknown_war"}
	if not (outcome in ["enforce_demand", "white_peace", "surrender"]):
		return {"ok": false, "reason": "invalid_outcome"}
	var w: Dictionary = wars[war_id] as Dictionary
	w["active"] = false
	w["outcome"] = outcome
	w["end_day"] = current_day
	wars[war_id] = w
	truces[_truce_key(str(w["attacker_id"]), str(w["defender_id"]))] = current_day + TRUCE_DAYS
	return {"ok": true, "war_id": war_id, "outcome": outcome, "truce_until_day": current_day + TRUCE_DAYS, "warscore": int(w["warscore"])}

func compute_army_strength(maa_stacks: Dictionary, knights: Array, terrain: String = "plains") -> Dictionary:
	var attack: float = 0.0
	var toughness: float = 0.0
	var knight_power: float = 0.0
	for uid_var: Variant in maa_stacks.keys():
		var uid: String = str(uid_var)
		var count: int = maxi(0, int(maa_stacks[uid_var]))
		var def: Dictionary = _maa_defs.get(uid, {"damage": 20, "toughness": 16, "terrainBonus": {}}) as Dictionary
		var tbonus: Dictionary = def.get("terrainBonus", {}) as Dictionary
		var mult: float = 1.0 + float(tbonus.get(terrain, 0.0))
		attack += float(count) * float(def.get("damage", 20)) * mult
		toughness += float(count) * float(def.get("toughness", 16)) * mult
	for k_var: Variant in knights:
		if k_var is Dictionary:
			var prw: float = float((k_var as Dictionary).get("prowess", 10))
			knight_power += prw * 10.0
	attack += knight_power
	return {"attack": snappedf(attack, 0.1), "toughness": snappedf(toughness, 0.1), "knight_power": snappedf(knight_power, 0.1), "terrain": terrain}

func serialize() -> Dictionary:
	return {"wars": wars.duplicate(true), "truces": truces.duplicate(true), "prisoners": prisoners.duplicate(true), "maa_stacks": maa_stacks.duplicate(true), "next_war_seq": _next_war_seq}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("wars")) == TYPE_DICTIONARY:
		wars = (d["wars"] as Dictionary).duplicate(true)
	if typeof(d.get("truces")) == TYPE_DICTIONARY:
		truces = (d["truces"] as Dictionary).duplicate(true)
	if typeof(d.get("prisoners")) == TYPE_DICTIONARY:
		prisoners = (d["prisoners"] as Dictionary).duplicate(true)
	if typeof(d.get("maa_stacks")) == TYPE_DICTIONARY:
		maa_stacks = (d["maa_stacks"] as Dictionary).duplicate(true)
	_next_war_seq = maxi(1, int(d.get("next_war_seq", 1)))

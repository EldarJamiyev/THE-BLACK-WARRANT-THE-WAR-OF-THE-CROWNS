class_name IntrigueHooksSim
extends RefCounted
## IntrigueHooksSim — Computed opinion breakdown, epistemic-safe secrets, and weak/strong hooks.

const VALID_BONDS: Array[String] = ["friend", "rival", "lover", "soulmate", "nemesis"]
const BOND_OPINION_BONUS: Dictionary = {
	"friend": 40,
	"rival": -45,
	"lover": 50,
	"soulmate": 70,
	"nemesis": -75
}
const VALID_SECRET_TYPES: Array[String] = [
	"murder",
	"attempted_murder",
	"disputed_heritage",
	"embezzlement",
	"oathbreaking",
	"forbidden_correspondence",
	"heresy"
]
const VALID_HOOK_TYPES: Array[String] = [
	"blackmail",
	"fabricate_hook",
	"favor",
	"house_head",
	"release"
]
const DIRECTED_AXIS_WEIGHTS: Dictionary = {
	"trust": 0.35,
	"standing": 0.30,
	"deterrence": -0.10,
	"respect": 0.25,
	"loyalty": 0.35,
	"affection": 0.30,
	"resentment": -0.40
}

# _bonds["a_id|b_id"] = String (bond_type)
var _bonds: Dictionary = {}
# _secrets[secret_id] = { "id": String, "owner_id": String, "secret_type": String, "details": String, "known_by": Array[String], "created_day": int }
var _secrets: Dictionary = {}
# _hooks[hook_id] = { "id": String, "holder_id": String, "target_id": String, "hook_type": String, "is_strong": bool, "expires_day": int, "used": bool }
var _hooks: Dictionary = {}
var _next_secret_seq: int = 1
var _next_hook_seq: int = 1

func compute_opinion(source_id: String, target_id: String, context: Dictionary = {}) -> Dictionary:
	var breakdown: Array[Dictionary] = []
	var total: float = 0.0

	if source_id.is_empty() or target_id.is_empty() or source_id == target_id:
		return { "score": 0, "breakdown": breakdown }

	# Directed relationship axes (centered at 50 for neutral)
	var axes: Dictionary = context.get("axes", {}) as Dictionary if typeof(context.get("axes")) == TYPE_DICTIONARY else {}
	for axis_v: Variant in DIRECTED_AXIS_WEIGHTS.keys():
		var axis_key: String = str(axis_v)
		if axes.has(axis_key):
			var raw_val: float = float(axes[axis_key])
			var weight: float = float(DIRECTED_AXIS_WEIGHTS[axis_key])
			var contrib: int = roundi((raw_val - 50.0) * weight)
			if contrib != 0:
				total += float(contrib)
				breakdown.append({ "label": "axis_%s" % axis_key, "value": contrib })

	# Trait synergy
	var trait_delta: int = int(context.get("trait_synergy", 0))
	if trait_delta != 0:
		total += float(trait_delta)
		breakdown.append({ "label": "trait_synergy", "value": trait_delta })
	else:
		var src_traits: Array = context.get("source_traits", []) as Array if typeof(context.get("source_traits")) == TYPE_ARRAY else []
		var tgt_traits: Array = context.get("target_traits", []) as Array if typeof(context.get("target_traits")) == TYPE_ARRAY else []
		var shared_count: int = 0
		for t_v: Variant in src_traits:
			if tgt_traits.has(t_v):
				shared_count += 1
		if shared_count > 0:
			var shared_bonus: int = mini(25, shared_count * 5)
			total += float(shared_bonus)
			breakdown.append({ "label": "shared_traits", "value": shared_bonus })

	# Short / long reign
	var reign_years: int = int(context.get("reign_years", -1))
	if reign_years >= 0:
		var reign_mod: int = 0
		if reign_years < 5:
			reign_mod = -(5 - reign_years) * 3
			breakdown.append({ "label": "short_reign", "value": reign_mod })
		elif reign_years > 10:
			reign_mod = mini(30, (reign_years - 10) * 2)
			breakdown.append({ "label": "long_reign", "value": reign_mod })
		total += float(reign_mod)

	# Tyranny penalty
	var tyranny: int = maxi(0, int(context.get("tyranny", 0)))
	if tyranny > 0:
		var tyr_pen: int = -tyranny
		total += float(tyr_pen)
		breakdown.append({ "label": "tyranny", "value": tyr_pen })

	# Crown authority penalty
	var crown_auth: int = int(context.get("crown_authority", 0))
	if crown_auth >= 2:
		var ca_pen: int = -(crown_auth - 1) * 10
		total += float(ca_pen)
		breakdown.append({ "label": "crown_authority", "value": ca_pen })

	# Culture / Faith modifiers
	if context.has("same_culture") and not bool(context.get("same_culture", true)):
		total -= 10.0
		breakdown.append({ "label": "foreign_culture", "value": -10 })
	if context.has("same_faith") and not bool(context.get("same_faith", true)):
		total -= 15.0
		breakdown.append({ "label": "different_faith", "value": -15 })

	# Gifts & modifier delta
	var gifts: int = int(context.get("gifts", 0))
	if gifts != 0:
		total += float(gifts)
		breakdown.append({ "label": "gifts", "value": gifts })
	var extra_mod: int = int(context.get("modifier_delta", 0))
	if extra_mod != 0:
		total += float(extra_mod)
		breakdown.append({ "label": "modifiers", "value": extra_mod })

	# Personal bonds (symmetric lookup)
	var bond_type: String = get_bond(source_id, target_id)
	if not bond_type.is_empty() and BOND_OPINION_BONUS.has(bond_type):
		var bond_bonus: int = int(BOND_OPINION_BONUS[bond_type])
		total += float(bond_bonus)
		breakdown.append({ "label": "bond_%s" % bond_type, "value": bond_bonus })

	var clamped: int = clampi(roundi(total), -100, 100)
	return {
		"score": clamped,
		"breakdown": breakdown
	}

func set_bond(a_id: String, b_id: String, bond_type: String) -> void:
	if a_id.is_empty() or b_id.is_empty() or a_id == b_id:
		return
	var key: String = _bond_key(a_id, b_id)
	if bond_type.is_empty():
		_bonds.erase(key)
		return
	if not VALID_BONDS.has(bond_type):
		return
	_bonds[key] = bond_type

func get_bond(a_id: String, b_id: String) -> String:
	return str(_bonds.get(_bond_key(a_id, b_id), ""))

func add_secret(owner_id: String, secret_type: String, details: String = "", created_day: int = 1) -> String:
	if owner_id.is_empty() or secret_type.is_empty():
		return ""
	var norm_type: String = secret_type if VALID_SECRET_TYPES.has(secret_type) else secret_type
	var sid: String = "sec_%d" % _next_secret_seq
	_next_secret_seq += 1
	var known: Array[String] = [owner_id]
	_secrets[sid] = {
		"id": sid,
		"owner_id": owner_id,
		"secret_type": norm_type,
		"details": details,
		"known_by": known,
		"created_day": created_day
	}
	return sid

func discover_secret(knower_id: String, secret_id: String) -> bool:
	if knower_id.is_empty() or secret_id.is_empty() or not _secrets.has(secret_id):
		return false
	var sec: Dictionary = _secrets[secret_id] as Dictionary
	var known: Array = sec.get("known_by", []) as Array
	if known.has(knower_id):
		return false
	known.append(knower_id)
	sec["known_by"] = known
	return true

func get_known_secrets(knower_id: String) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	if knower_id.is_empty():
		return result
	for sid_v: Variant in _secrets.keys():
		var sec: Dictionary = _secrets[sid_v] as Dictionary
		var known: Array = sec.get("known_by", []) as Array
		if known.has(knower_id):
			result.append({
				"id": str(sec.get("id", "")),
				"owner_id": str(sec.get("owner_id", "")),
				"secret_type": str(sec.get("secret_type", "")),
				"details": str(sec.get("details", "")),
				"created_day": int(sec.get("created_day", 1)),
				"known_by_count": known.size()
			})
	return result

func grant_hook(
	holder_id: String,
	target_id: String,
	hook_type: String,
	is_strong: bool = false,
	expires_day: int = -1
) -> String:
	if holder_id.is_empty() or target_id.is_empty() or holder_id == target_id:
		return ""
	if hook_type.is_empty():
		return ""
	var norm_type: String = hook_type if VALID_HOOK_TYPES.has(hook_type) else hook_type
	var hid: String = "hk_%d" % _next_hook_seq
	_next_hook_seq += 1
	_hooks[hid] = {
		"id": hid,
		"holder_id": holder_id,
		"target_id": target_id,
		"hook_type": norm_type,
		"is_strong": is_strong,
		"expires_day": expires_day,
		"used": false
	}
	return hid

func has_hook(holder_id: String, target_id: String, require_strong: bool = false, current_day: int = -1) -> bool:
	return not _find_active_hook_id(holder_id, target_id, require_strong, current_day).is_empty()

func consume_hook(holder_id: String, target_id: String, require_strong: bool = false, current_day: int = -1) -> Dictionary:
	var hid: String = _find_active_hook_id(holder_id, target_id, require_strong, current_day)
	if hid.is_empty():
		return { "ok": false, "hook": {} }
	var hk: Dictionary = _hooks[hid] as Dictionary
	var snapshot: Dictionary = hk.duplicate(true)
	if not bool(hk.get("is_strong", false)):
		hk["used"] = true
	else:
		# Strong hooks remain reusable until expired; caller records cooldown/usage.
		snapshot["reusable"] = true
	return { "ok": true, "hook": snapshot }

func expire_hooks(current_day: int) -> int:
	var removed: int = 0
	var to_erase: Array[String] = []
	for hid_v: Variant in _hooks.keys():
		var hid: String = str(hid_v)
		var hk: Dictionary = _hooks[hid] as Dictionary
		var exp_day: int = int(hk.get("expires_day", -1))
		if bool(hk.get("used", false)) or (exp_day >= 0 and current_day >= exp_day):
			to_erase.append(hid)
			removed += 1
	for hid: String in to_erase:
		_hooks.erase(hid)
	return removed

func _find_active_hook_id(holder_id: String, target_id: String, require_strong: bool, current_day: int) -> String:
	for hid_v: Variant in _hooks.keys():
		var hid: String = str(hid_v)
		var hk: Dictionary = _hooks[hid] as Dictionary
		if bool(hk.get("used", false)):
			continue
		if str(hk.get("holder_id", "")) != holder_id or str(hk.get("target_id", "")) != target_id:
			continue
		var exp_day: int = int(hk.get("expires_day", -1))
		if current_day >= 0 and exp_day >= 0 and current_day >= exp_day:
			continue
		if require_strong and not bool(hk.get("is_strong", false)):
			continue
		return hid
	return ""

func _bond_key(a_id: String, b_id: String) -> String:
	return "%s|%s" % [a_id, b_id] if a_id < b_id else "%s|%s" % [b_id, a_id]

func serialize() -> Dictionary:
	return {
		"bonds": _bonds.duplicate(true),
		"secrets": _secrets.duplicate(true),
		"hooks": _hooks.duplicate(true),
		"next_secret_seq": _next_secret_seq,
		"next_hook_seq": _next_hook_seq
	}

func deserialize(d: Dictionary) -> void:
	_bonds.clear()
	_secrets.clear()
	_hooks.clear()
	if d.is_empty():
		return
	if typeof(d.get("bonds")) == TYPE_DICTIONARY:
		_bonds = (d["bonds"] as Dictionary).duplicate(true)
	if typeof(d.get("secrets")) == TYPE_DICTIONARY:
		_secrets = (d["secrets"] as Dictionary).duplicate(true)
	if typeof(d.get("hooks")) == TYPE_DICTIONARY:
		_hooks = (d["hooks"] as Dictionary).duplicate(true)
	_next_secret_seq = maxi(1, int(d.get("next_secret_seq", 1)))
	_next_hook_seq = maxi(1, int(d.get("next_hook_seq", 1)))

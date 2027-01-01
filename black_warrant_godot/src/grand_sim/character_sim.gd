class_name CharacterSim
extends RefCounted
## CharacterSim — Hydrates all 148 canonical characters (protecting Eldar's
## 99/100 peak canon) plus dynamic births/courtiers with 6 core skills, traits,
## AI personality vectors, Stress (0-300), Dread (0-100), Tyranny, Legitimacy (0-5).

const CORE_SKILLS: Array[String] = ["diplomacy", "martial", "stewardship", "intrigue", "learning", "prowess"]
const PERSONALITY_AXES: Array[String] = [
	"boldness", "compassion", "energy", "greed", "honor",
	"rationality", "sociability", "vengefulness", "zeal"
]

var characters: Dictionary = {}
var _traits_by_id: Dictionary = {}

func initialize_from_vault(chars_in: Array, traits_catalog: Array) -> void:
	characters.clear()
	_traits_by_id.clear()
	for t_var: Variant in traits_catalog:
		if t_var is Dictionary:
			var t: Dictionary = t_var as Dictionary
			var tid: String = str(t.get("id", ""))
			if not tid.is_empty():
				_traits_by_id[tid] = t.duplicate(true)

	for c_var: Variant in chars_in:
		if not (c_var is Dictionary):
			continue
		var c: Dictionary = c_var as Dictionary
		var cid: String = str(c.get("id", ""))
		if cid.is_empty():
			continue
		var is_eldar: bool = bool(c.get("isEldar", false)) or cid == "eldar_garamov"
		var raw_stats: Dictionary = c.get("stats", {}) as Dictionary
		var skills: Dictionary = _derive_skills(raw_stats, is_eldar)
		var traits: Array[String] = []
		for tr_var: Variant in (c.get("traits", []) as Array):
			var tr_id: String = str(tr_var)
			if not tr_id.is_empty() and not traits.has(tr_id):
				traits.append(tr_id)
		var pvec: Dictionary = _build_personality_vector(cid, raw_stats, traits, is_eldar)
		var age_raw: Variant = c.get("age", 28)
		var char_age: int = 28
		if typeof(age_raw) == TYPE_INT or typeof(age_raw) == TYPE_FLOAT:
			char_age = int(age_raw)
		elif typeof(age_raw) == TYPE_STRING and str(age_raw).is_valid_int():
			char_age = int(str(age_raw))
		characters[cid] = {
			"id": cid,
			"name": str(c.get("name", cid)),
			"polity_id": str(c.get("polityId", "")),
			"location_id": str(c.get("locationId", "")),
			"role": str(c.get("role", "courtier")),
			"age": char_age,
			"alive": true,
			"is_eldar": is_eldar,
			"peak_canon": is_eldar,
			"skills": skills,
			"traits": traits,
			"personality": pvec,
			"stress": 0,
			"stress_level": 0,
			"mental_break": false,
			"dread": 15 if is_eldar else 0,
			"tyranny": 0,
			"legitimacy": 4 if is_eldar else 2,
			"prestige": 500 if is_eldar else 50,
			"prestige_tier": 3 if is_eldar else 1,
			"piety": 200 if is_eldar else 25,
			"piety_tier": 2 if is_eldar else 1,
			"renown": 400 if is_eldar else 50,
			"renown_tier": 3 if is_eldar else 1
		}

func _derive_skills(raw_stats: Dictionary, is_eldar: bool) -> Dictionary:
	var dip: int = int(raw_stats.get("diplomacy", 50))
	var mar: int = int(raw_stats.get("martial", 50))
	var stw: int = int(raw_stats.get("stewardship", raw_stats.get("command", 50)))
	var itg: int = int(raw_stats.get("intrigue", 45))
	var res: int = int(raw_stats.get("resolve", 50))
	var cmd: int = int(raw_stats.get("command", mar))
	var hon: int = int(raw_stats.get("honour", 50))
	var lrn: int = int(raw_stats.get("learning", int(round(float(res + hon + dip) / 3.0))))
	var prw: int = int(raw_stats.get("prowess", int(round(float(mar + cmd + res) / 3.0))))
	var out: Dictionary = {
		"diplomacy": clampi(dip, 1, 100),
		"martial": clampi(mar, 1, 100),
		"stewardship": clampi(stw, 1, 100),
		"intrigue": clampi(itg, 1, 100),
		"learning": clampi(lrn, 1, 100),
		"prowess": clampi(prw, 1, 100)
	}
	if is_eldar:
		for k: String in CORE_SKILLS:
			out[k] = maxi(99, int(out[k]))
	return out

func _build_personality_vector(cid: String, raw_stats: Dictionary, traits: Array[String], is_eldar: bool) -> Dictionary:
	var seed_val: int = absi(cid.hash())
	var vec: Dictionary = {}
	for i: int in range(PERSONALITY_AXES.size()):
		var axis: String = PERSONALITY_AXES[i]
		vec[axis] = clampi(((seed_val >> (i * 2)) % 61) - 30, -100, 100)
	vec["honor"] = clampi(int(raw_stats.get("honour", 50)) - 25, -100, 100)
	vec["boldness"] = clampi(int(raw_stats.get("resolve", 50)) - 30, -100, 100)
	if is_eldar:
		vec["honor"] = 95
		vec["boldness"] = 90
		vec["rationality"] = 92
		vec["compassion"] = 60
		vec["greed"] = -40
		vec["vengefulness"] = 20
	for tid: String in traits:
		if _traits_by_id.has(tid):
			var pmod: Dictionary = (_traits_by_id[tid] as Dictionary).get("personality_vec", {}) as Dictionary
			for k_var: Variant in pmod.keys():
				var k: String = str(k_var)
				if vec.has(k):
					vec[k] = clampi(int(vec[k]) + int(pmod[k_var]), -100, 100)
	return vec

func register_dynamic_character(char_id: String, char_name: String, polity_id: String = "", age: int = 0) -> Dictionary:
	if char_id.is_empty():
		return {}
	var rec: Dictionary = {
		"id": char_id,
		"name": char_name,
		"polity_id": polity_id,
		"location_id": "",
		"role": "courtier",
		"age": age,
		"alive": true,
		"is_eldar": false,
		"peak_canon": false,
		"skills": {"diplomacy": 40, "martial": 40, "stewardship": 40, "intrigue": 40, "learning": 40, "prowess": 40},
		"traits": [] as Array[String],
		"personality": _build_personality_vector(char_id, {}, [] as Array[String], false),
		"stress": 0,
		"stress_level": 0,
		"mental_break": false,
		"dread": 0,
		"tyranny": 0,
		"legitimacy": 1,
		"prestige": 0,
		"prestige_tier": 0,
		"piety": 0,
		"piety_tier": 0,
		"renown": 0,
		"renown_tier": 0
	}
	characters[char_id] = rec
	return rec.duplicate(true)

func get_character(char_id: String) -> Dictionary:
	if not characters.has(char_id):
		return {}
	return (characters[char_id] as Dictionary).duplicate(true)

func get_character_count() -> int:
	return characters.size()

func get_skill(char_id: String, skill_key: String, modifier_stack: RefCounted = null) -> int:
	if not characters.has(char_id):
		return 0
	var c: Dictionary = characters[char_id] as Dictionary
	var skills: Dictionary = c.get("skills", {}) as Dictionary
	var base: int = int(skills.get(skill_key, 0))
	var bonus: float = 0.0
	for tid_var: Variant in (c.get("traits", []) as Array):
		var tid: String = str(tid_var)
		if _traits_by_id.has(tid):
			var sm: Dictionary = (_traits_by_id[tid] as Dictionary).get("skill_mods", {}) as Dictionary
			bonus += float(sm.get(skill_key, 0))
	if modifier_stack != null and modifier_stack.has_method("evaluate"):
		bonus += float(modifier_stack.call("evaluate", char_id, skill_key))
	var total: int = clampi(int(round(float(base) + bonus)), 0, 100)
	if bool(c.get("is_eldar", false)) and skill_key in CORE_SKILLS:
		total = maxi(99, total)
	return total

func get_all_skills(char_id: String, modifier_stack: RefCounted = null) -> Dictionary:
	var out: Dictionary = {}
	for k: String in CORE_SKILLS:
		out[k] = get_skill(char_id, k, modifier_stack)
	return out

func get_personality_vector(char_id: String) -> Dictionary:
	if not characters.has(char_id):
		return {}
	return ((characters[char_id] as Dictionary).get("personality", {}) as Dictionary).duplicate(true)

func add_trait(char_id: String, trait_id: String) -> bool:
	if not characters.has(char_id) or trait_id.is_empty():
		return false
	var c: Dictionary = characters[char_id] as Dictionary
	var traits: Array = c.get("traits", []) as Array
	if traits.has(trait_id):
		return false
	if _traits_by_id.has(trait_id):
		var opps: Array = (_traits_by_id[trait_id] as Dictionary).get("opposites", []) as Array
		for opp_var: Variant in opps:
			traits.erase(str(opp_var))
	traits.append(trait_id)
	c["traits"] = traits
	characters[char_id] = c
	return true

func remove_trait(char_id: String, trait_id: String) -> bool:
	if not characters.has(char_id):
		return false
	var c: Dictionary = characters[char_id] as Dictionary
	var traits: Array = c.get("traits", []) as Array
	if not traits.has(trait_id):
		return false
	traits.erase(trait_id)
	c["traits"] = traits
	characters[char_id] = c
	return true

func add_stress(char_id: String, delta: int, reason: String = "") -> Dictionary:
	if not characters.has(char_id):
		return {"ok": false, "stress": 0, "stress_level": 0, "mental_break": false}
	var c: Dictionary = characters[char_id] as Dictionary
	var prev_level: int = int(c.get("stress_level", 0))
	var s: int = clampi(int(c.get("stress", 0)) + delta, 0, 300)
	var lvl: int = 3 if s >= 300 else (2 if s >= 200 else (1 if s >= 100 else 0))
	var broke: bool = lvl > prev_level and lvl >= 1
	c["stress"] = s
	c["stress_level"] = lvl
	c["mental_break"] = broke
	characters[char_id] = c
	return {"ok": true, "stress": s, "stress_level": lvl, "mental_break": broke, "reason": reason}

func add_dread(char_id: String, delta: int) -> int:
	if not characters.has(char_id):
		return 0
	var c: Dictionary = characters[char_id] as Dictionary
	var val: int = clampi(int(c.get("dread", 0)) + delta, 0, 100)
	c["dread"] = val
	characters[char_id] = c
	return val

func evaluate_dread_tier(actor_id: String, target_id: String) -> String:
	if not characters.has(actor_id) or not characters.has(target_id):
		return "Unfazed"
	var dread: int = int((characters[actor_id] as Dictionary).get("dread", 0))
	var tvec: Dictionary = (characters[target_id] as Dictionary).get("personality", {}) as Dictionary
	var boldness: int = int(tvec.get("boldness", 0))
	var margin: int = dread - boldness
	if margin >= 50 or (dread >= 80 and boldness < 40):
		return "Terrified"
	if margin >= 15:
		return "Intimidated"
	return "Unfazed"

func add_tyranny(char_id: String, delta: int) -> int:
	if not characters.has(char_id):
		return 0
	var c: Dictionary = characters[char_id] as Dictionary
	var val: int = clampi(int(c.get("tyranny", 0)) + delta, 0, 200)
	c["tyranny"] = val
	characters[char_id] = c
	return val

func add_legitimacy(char_id: String, delta: int) -> int:
	if not characters.has(char_id):
		return 0
	var c: Dictionary = characters[char_id] as Dictionary
	var val: int = clampi(int(c.get("legitimacy", 0)) + delta, 0, 5)
	c["legitimacy"] = val
	characters[char_id] = c
	return val

func step_monthly_decay() -> void:
	for cid_var: Variant in characters.keys():
		var c: Dictionary = characters[cid_var] as Dictionary
		var tyr: int = int(c.get("tyranny", 0))
		if tyr > 0:
			c["tyranny"] = maxi(0, tyr - 1)
		var drd: int = int(c.get("dread", 0))
		if drd > 0 and not bool(c.get("is_eldar", false)):
			c["dread"] = maxi(0, drd - 1)
		c["mental_break"] = false
		characters[cid_var] = c

func serialize() -> Dictionary:
	return {"characters": characters.duplicate(true)}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("characters")) == TYPE_DICTIONARY:
		characters = (d["characters"] as Dictionary).duplicate(true)

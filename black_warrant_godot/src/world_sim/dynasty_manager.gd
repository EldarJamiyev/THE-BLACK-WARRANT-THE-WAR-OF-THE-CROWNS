class_name DynastyManager
extends RefCounted
## DynastyManager — Multi-Generational Dynasty Engine coupled to the 365-day campaign calendar:
## Annual aging (+1 year per 365 days), Noble Courtship & Marriage, Childbirth & Education Trait Milestones,
## Toggleable Grounded Battle/Old-Age Permadeath, and Seamless Heir Succession.

const DAYS_PER_SEASON: int = 91
const DAYS_PER_YEAR: int = 365

var clan_head_id: String = "eldar_garamov"
var clan_head_name: String = "Eldar Garamov"
var clan_head_age: int = 32
var clan_head_alive: bool = true
var permadeath_enabled: bool = true
var spouse_id: String = ""
var spouse_name: String = ""
var spouse_role: String = ""
var courtship_progress: Dictionary = {}
var children: Array[Dictionary] = []
var fallen_ancestors: Array[Dictionary] = []
var total_days_elapsed: int = 0
var generation_number: int = 1

func reset_canonical() -> void:
	clan_head_id = "eldar_garamov"
	clan_head_name = "Eldar Garamov"
	clan_head_age = 32
	clan_head_alive = true
	spouse_id = ""
	spouse_name = ""
	spouse_role = ""
	courtship_progress.clear()
	children.clear()
	fallen_ancestors.clear()
	total_days_elapsed = 0
	generation_number = 1

func set_permadeath_enabled(enabled: bool) -> void:
	permadeath_enabled = enabled

func advance_courtship(target_id: String, charm_score: int = 85) -> Dictionary:
	if not spouse_id.is_empty():
		return {"ok": false, "reason": "already_married"}
	var cur: int = int(courtship_progress.get(target_id, 0))
	var passed: bool = charm_score >= (45 + cur * 12)
	if passed:
		cur += 1
		courtship_progress[target_id] = cur
	return {"ok": true, "passed": passed, "stage": cur, "ready_for_marriage": cur >= 3}

func seal_marriage(target_id: String, target_name: String, assigned_role: String = "governor") -> Dictionary:
	if not spouse_id.is_empty():
		return {"ok": false, "reason": "already_married"}
	spouse_id = target_id
	spouse_name = target_name
	spouse_role = assigned_role
	return {"ok": true, "spouse_id": spouse_id, "spouse_name": spouse_name, "role": spouse_role}

func record_childbirth(child_name: String) -> Dictionary:
	var cid: String = "heir_%02d_%s" % [children.size() + 1, child_name.to_lower().replace(" ", "_")]
	var child: Dictionary = {
		"id": cid,
		"name": child_name,
		"age": 0,
		"traits": ["Garamov Resolve"],
		"education_stage": 0,
		"alive": true
	}
	children.append(child)
	return child.duplicate(true)

func apply_education_milestone(child_id: String, chosen_trait: String) -> bool:
	for i: int in range(children.size()):
		var ch: Dictionary = children[i]
		if str(ch["id"]) == child_id:
			var tr: Array = ch.get("traits", []) as Array
			if not tr.has(chosen_trait):
				tr.append(chosen_trait)
			ch["traits"] = tr
			ch["education_stage"] = int(ch.get("education_stage", 0)) + 1
			children[i] = ch
			return true
	return false

func step_calendar_days(days: int = 1) -> Dictionary:
	var events: Array[String] = []
	var prev_year: int = total_days_elapsed / DAYS_PER_YEAR
	total_days_elapsed += maxi(1, days)
	var cur_year: int = total_days_elapsed / DAYS_PER_YEAR
	var years_gained: int = cur_year - prev_year
	if years_gained > 0:
		for _y: int in range(years_gained):
			if clan_head_alive:
				clan_head_age += 1
			for i: int in range(children.size()):
				var ch: Dictionary = children[i]
				if bool(ch.get("alive", true)):
					ch["age"] = int(ch["age"]) + 1
					if int(ch["age"]) in [4, 8, 12, 16]:
						events.append("EDUCATION_MILESTONE:%s:age_%d" % [str(ch["id"]), int(ch["age"])])
					children[i] = ch
			if not spouse_id.is_empty() and children.size() < 4 and clan_head_age <= 52:
				var born_name: String = "Garamov Heir %d" % (children.size() + 1)
				record_childbirth(born_name)
				events.append("CHILDBIRTH:%s" % born_name)
			if permadeath_enabled and clan_head_alive and clan_head_age >= 72:
				events.append("OLD_AGE_PERMADEATH:%s" % clan_head_id)
				clan_head_alive = false
	return {"years_gained": years_gained, "clan_head_age": clan_head_age, "events": events}

func evaluate_battle_permadeath(was_incapacitated: bool, lethal_roll: float, armor_protection: float = 0.75) -> bool:
	if not permadeath_enabled or not was_incapacitated:
		return false
	var death_chance: float = clampf(0.14 * (1.0 - armor_protection * 0.65), 0.02, 0.14)
	if lethal_roll < death_chance:
		clan_head_alive = false
		return true
	return false

func get_eligible_heirs() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for ch: Dictionary in children:
		if bool(ch.get("alive", true)) and int(ch.get("age", 0)) >= 16:
			out.append(ch.duplicate(true))
	if out.is_empty() and not spouse_id.is_empty():
		out.append({"id": spouse_id, "name": spouse_name, "age": maxi(24, clan_head_age - 2), "traits": ["Regent"]})
	return out

func transfer_clan_leadership(heir_id: String) -> Dictionary:
	var chosen: Dictionary = {}
	for h: Dictionary in get_eligible_heirs():
		if str(h["id"]) == heir_id:
			chosen = h
			break
	if chosen.is_empty():
		var eligible: Array[Dictionary] = get_eligible_heirs()
		if not eligible.is_empty():
			chosen = eligible[0]
		else:
			chosen = {"id": "togrul_garamov", "name": "Toğrul Garamov", "age": 34, "traits": ["House Regent"]}
	fallen_ancestors.append({
		"id": clan_head_id,
		"name": clan_head_name,
		"age_at_passing": clan_head_age,
		"generation": generation_number
	})
	clan_head_id = str(chosen["id"])
	clan_head_name = str(chosen["name"])
	clan_head_age = maxi(16, int(chosen.get("age", 18)))
	clan_head_alive = true
	spouse_id = ""
	spouse_name = ""
	spouse_role = ""
	generation_number += 1
	return {
		"ok": true,
		"new_head_id": clan_head_id,
		"new_head_name": clan_head_name,
		"generation": generation_number
	}

func get_heirs_for_succession() -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for ch: Dictionary in children:
		if bool(ch.get("alive", true)):
			out.append(ch.duplicate(true))
	if out.is_empty():
		return get_eligible_heirs()
	return out

func apply_heir_handover(heir_id: String, heir_name: String = "", heir_age: int = -1) -> Dictionary:
	var result: Dictionary = transfer_clan_leadership(heir_id)
	if not heir_name.is_empty():
		clan_head_id = heir_id
		clan_head_name = heir_name
		result["new_head_id"] = clan_head_id
		result["new_head_name"] = clan_head_name
	if heir_age >= 16:
		clan_head_age = heir_age
	return result

func serialize() -> Dictionary:
	return {
		"clan_head_id": clan_head_id,
		"clan_head_name": clan_head_name,
		"clan_head_age": clan_head_age,
		"clan_head_alive": clan_head_alive,
		"permadeath_enabled": permadeath_enabled,
		"spouse_id": spouse_id,
		"spouse_name": spouse_name,
		"spouse_role": spouse_role,
		"courtship_progress": courtship_progress.duplicate(true),
		"children": children.duplicate(true),
		"fallen_ancestors": fallen_ancestors.duplicate(true),
		"total_days_elapsed": total_days_elapsed,
		"generation_number": generation_number
	}

func deserialize(d: Dictionary) -> void:
	clan_head_id = str(d.get("clan_head_id", "eldar_garamov"))
	clan_head_name = str(d.get("clan_head_name", "Eldar Garamov"))
	clan_head_age = int(d.get("clan_head_age", 32))
	clan_head_alive = bool(d.get("clan_head_alive", true))
	permadeath_enabled = bool(d.get("permadeath_enabled", true))
	spouse_id = str(d.get("spouse_id", ""))
	spouse_name = str(d.get("spouse_name", ""))
	spouse_role = str(d.get("spouse_role", ""))
	if typeof(d.get("courtship_progress")) == TYPE_DICTIONARY:
		courtship_progress = (d["courtship_progress"] as Dictionary).duplicate(true)
	else:
		courtship_progress.clear()
	total_days_elapsed = int(d.get("total_days_elapsed", 0))
	generation_number = int(d.get("generation_number", 1))
	children.clear()
	for c: Variant in (d.get("children", []) as Array):
		if c is Dictionary:
			children.append((c as Dictionary).duplicate(true))
	fallen_ancestors.clear()
	for a: Variant in (d.get("fallen_ancestors", []) as Array):
		if a is Dictionary:
			fallen_ancestors.append((a as Dictionary).duplicate(true))

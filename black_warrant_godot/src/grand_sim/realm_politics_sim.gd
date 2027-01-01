class_name RealmPoliticsSim
extends RefCounted
## RealmPoliticsSim — 4-tier Crown Authority, bilateral Vassal Contracts,
## 6-seat Sovereign Council with map-targeted tasks, and 4 Vassal Faction types.

const COUNCIL_SEATS: Array[String] = ["spouse", "chancellor", "marshal", "steward", "spymaster", "archivist"]
const COUNCIL_TASKS: Array[String] = [
	"integrate_title", "increase_control", "train_commanders",
	"increase_development", "promote_culture", "find_secrets",
	"disrupt_schemes", "convert_faith", "fabricate_claim"
]
const SPECIAL_CLAUSES: Array[String] = [
	"march", "scutage", "palatinate", "coinage_rights",
	"revocation_protected", "religious_protection", "sanctioned_war",
	"forced_partition", "council_rights"
]
const FACTION_TYPES: Array[String] = ["independence", "liberty", "claimant", "populist"]
const ULTIMATUM_POWER_RATIO: float = 0.80
const ULTIMATUM_DISCONTENT: int = 100

var crown_authority: Dictionary = {"garamov_domain": 2}
var vassal_contracts: Dictionary = {}  ## vassal_id -> contract dict
var councils: Dictionary = {}  ## realm_id -> seat -> {"char_id", "task_id", "target_id"}
var factions: Dictionary = {}  ## faction_id -> faction dict
var _next_faction_seq: int = 1

func set_crown_authority(realm_id: String, tier: int) -> Dictionary:
	if realm_id.is_empty():
		return {"ok": false, "reason": "empty_realm"}
	var clamped: int = clampi(tier, 1, 4)
	var prev: int = get_crown_authority(realm_id)
	crown_authority[realm_id] = clamped
	var rules: Dictionary = {
		"title_revocation": clamped >= 2,
		"stop_vassal_wars": clamped >= 3,
		"no_external_inheritance": clamped >= 3,
		"heir_designation": clamped >= 4
	}
	var opinion_mod: int = 10 if clamped == 1 else (0 if clamped == 2 else (-10 if clamped == 3 else -25))
	return {"ok": true, "realm_id": realm_id, "previous_tier": prev, "tier": clamped, "rules": rules, "vassal_opinion": opinion_mod}

func get_crown_authority(realm_id: String) -> int:
	return clampi(int(crown_authority.get(realm_id, 2)), 1, 4)

func set_vassal_contract(vassal_id: String, tax_tier: int, levy_tier: int, clauses: Array, via_hook: bool = false, ruler_id: String = "") -> Dictionary:
	if vassal_id.is_empty():
		return {"ok": false, "reason": "empty_vassal"}
	var existing: Dictionary = vassal_contracts.get(vassal_id, {}) as Dictionary
	var prev_ruler: String = str(existing.get("edited_by_ruler", ""))
	var already_edited: bool = (not ruler_id.is_empty()) and prev_ruler == ruler_id
	var tyranny_delta: int = 0
	if already_edited and not via_hook:
		tyranny_delta = 15
	var clean_clauses: Array[String] = []
	for cl_var: Variant in clauses:
		var cl: String = str(cl_var)
		if cl in SPECIAL_CLAUSES and not clean_clauses.has(cl):
			clean_clauses.append(cl)
	var t_tier: int = clampi(tax_tier, 0, 4)
	var l_tier: int = clampi(levy_tier, 0, 4)
	var rec: Dictionary = {
		"vassal_id": vassal_id,
		"tax_tier": t_tier,
		"levy_tier": l_tier,
		"clauses": clean_clauses,
		"edited_by_ruler": ruler_id if not ruler_id.is_empty() else prev_ruler,
		"tax_mult": [0.0, 0.5, 1.0, 1.5, 2.0][t_tier],
		"levy_mult": [0.0, 0.5, 1.0, 1.5, 2.0][l_tier]
	}
	vassal_contracts[vassal_id] = rec
	return {"ok": true, "contract": rec.duplicate(true), "via_hook": via_hook, "tyranny_delta": tyranny_delta}

func get_vassal_contract(vassal_id: String) -> Dictionary:
	if not vassal_contracts.has(vassal_id):
		return {"vassal_id": vassal_id, "tax_tier": 2, "levy_tier": 2, "clauses": [] as Array[String], "edited_by_ruler": "", "tax_mult": 1.0, "levy_mult": 1.0}
	return (vassal_contracts[vassal_id] as Dictionary).duplicate(true)

func assign_councilor(realm_id: String, seat: String, char_id: String) -> bool:
	if realm_id.is_empty() or not (seat in COUNCIL_SEATS):
		return false
	if not councils.has(realm_id):
		councils[realm_id] = {}
	var rc: Dictionary = councils[realm_id] as Dictionary
	var prev: Dictionary = rc.get(seat, {}) as Dictionary
	rc[seat] = {"char_id": char_id, "task_id": str(prev.get("task_id", "")), "target_id": str(prev.get("target_id", ""))}
	councils[realm_id] = rc
	return true

func set_council_task(realm_id: String, seat: String, task_id: String, target_id: String = "") -> bool:
	if realm_id.is_empty() or not (seat in COUNCIL_SEATS) or not (task_id in COUNCIL_TASKS):
		return false
	if not councils.has(realm_id):
		councils[realm_id] = {}
	var rc: Dictionary = councils[realm_id] as Dictionary
	var prev: Dictionary = rc.get(seat, {}) as Dictionary
	rc[seat] = {"char_id": str(prev.get("char_id", "")), "task_id": task_id, "target_id": target_id}
	councils[realm_id] = rc
	return true

func get_powerful_vassal_penalties(realm_id: String, powerful_vassal_ids: Array) -> Dictionary:
	var seated: Dictionary = {}
	var rc: Dictionary = councils.get(realm_id, {}) as Dictionary
	for seat_var: Variant in rc.keys():
		var cid: String = str((rc[seat_var] as Dictionary).get("char_id", ""))
		if not cid.is_empty():
			seated[cid] = true
	var penalties: Dictionary = {}
	for vid_var: Variant in powerful_vassal_ids:
		var vid: String = str(vid_var)
		if not seated.has(vid):
			penalties[vid] = -40
	return penalties

func join_faction(realm_id: String, faction_type: String, member_id: String, power: int, target_id: String = "") -> String:
	if realm_id.is_empty() or member_id.is_empty() or not (faction_type in FACTION_TYPES):
		return ""
	for fid_var: Variant in factions.keys():
		var f: Dictionary = factions[fid_var] as Dictionary
		if str(f.get("realm_id", "")) == realm_id and str(f.get("type", "")) == faction_type and str(f.get("target_id", "")) == target_id:
			var members: Dictionary = f.get("members", {}) as Dictionary
			members[member_id] = maxi(0, power)
			f["members"] = members
			factions[fid_var] = f
			return str(fid_var)
	var fid: String = "fac_%04d_%s" % [_next_faction_seq, faction_type]
	_next_faction_seq += 1
	factions[fid] = {
		"id": fid,
		"realm_id": realm_id,
		"type": faction_type,
		"target_id": target_id,
		"members": {member_id: maxi(0, power)},
		"discontent": 0,
		"ultimatum_sent": false
	}
	return fid

func step_monthly(realm_id: String, liege_power: int) -> Array[Dictionary]:
	var events: Array[Dictionary] = []
	var lp: float = maxf(1.0, float(liege_power))
	for fid_var: Variant in factions.keys():
		var f: Dictionary = factions[fid_var] as Dictionary
		if str(f.get("realm_id", "")) != realm_id:
			continue
		var total_power: int = 0
		var members: Dictionary = f.get("members", {}) as Dictionary
		for m_var: Variant in members.keys():
			total_power += int(members[m_var])
		var ratio: float = float(total_power) / lp
		var disc: int = int(f.get("discontent", 0))
		if ratio >= ULTIMATUM_POWER_RATIO:
			disc = clampi(disc + 20, 0, ULTIMATUM_DISCONTENT)
		else:
			disc = clampi(disc - 5, 0, ULTIMATUM_DISCONTENT)
		f["discontent"] = disc
		f["power_ratio"] = snappedf(ratio, 0.01)
		if ratio >= ULTIMATUM_POWER_RATIO and disc >= ULTIMATUM_DISCONTENT and not bool(f.get("ultimatum_sent", false)):
			f["ultimatum_sent"] = true
			events.append({
				"event": "faction_ultimatum",
				"faction_id": str(fid_var),
				"realm_id": realm_id,
				"type": str(f.get("type", "")),
				"target_id": str(f.get("target_id", "")),
				"power_ratio": snappedf(ratio, 0.01),
				"member_count": members.size()
			})
		factions[fid_var] = f
	return events

func serialize() -> Dictionary:
	return {
		"crown_authority": crown_authority.duplicate(true),
		"vassal_contracts": vassal_contracts.duplicate(true),
		"councils": councils.duplicate(true),
		"factions": factions.duplicate(true),
		"next_faction_seq": _next_faction_seq
	}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("crown_authority")) == TYPE_DICTIONARY:
		crown_authority = (d["crown_authority"] as Dictionary).duplicate(true)
	if typeof(d.get("vassal_contracts")) == TYPE_DICTIONARY:
		vassal_contracts = (d["vassal_contracts"] as Dictionary).duplicate(true)
	if typeof(d.get("councils")) == TYPE_DICTIONARY:
		councils = (d["councils"] as Dictionary).duplicate(true)
	if typeof(d.get("factions")) == TYPE_DICTIONARY:
		factions = (d["factions"] as Dictionary).duplicate(true)
	_next_faction_seq = maxi(1, int(d.get("next_faction_seq", 1)))

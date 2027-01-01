class_name LifestylesDynastySim
extends RefCounted
## LifestylesDynastySim — 5 Lifestyles x 3 Trees x 9 Perks (135 + 15 capstones),
## Dynasty Head actions, 7 Legacy Tracks (35 ranks), Cadet Branches & House Feuds.

const XP_PER_PERK: int = 1000
const HOUSE_HEAD_ACTIONS: Array[String] = ["disinherit", "denounce", "call_to_war", "claim_house_title"]
const ACTION_RENOWN_COSTS: Dictionary = {"disinherit": 150, "denounce": 75, "call_to_war": 50, "claim_house_title": 200}

var _lifestyles_by_id: Dictionary = {}
var _perks_by_id: Dictionary = {}
var _legacy_tracks: Dictionary = {}  ## track_id -> Array[Dictionary]

var char_focus: Dictionary = {}  ## char_id -> lifestyle_id
var char_xp: Dictionary = {}  ## char_id -> lifestyle_id -> int
var char_perk_points: Dictionary = {}  ## char_id -> lifestyle_id -> int
var char_perks: Dictionary = {}  ## char_id -> Array[String]
var dynasty_legacies: Dictionary = {}  ## dynasty_id -> track_id -> int (unlocked count)
var cadet_branches: Dictionary = {}  ## branch_id -> {"parent_dynasty", "founder_id", "name"}
var house_head_records: Dictionary = {}  ## target_id -> Array[Dictionary]
var feuds: Dictionary = {}  ## feud_id -> feud dict
var _next_feud_seq: int = 1

func load_catalogs(lifestyles_doc: Dictionary, legacies_doc: Dictionary) -> void:
	_lifestyles_by_id.clear()
	_perks_by_id.clear()
	_legacy_tracks.clear()
	for ls_var: Variant in (lifestyles_doc.get("lifestyles", []) as Array):
		if not (ls_var is Dictionary):
			continue
		var ls: Dictionary = ls_var as Dictionary
		var lsid: String = str(ls.get("id", ""))
		if lsid.is_empty():
			continue
		_lifestyles_by_id[lsid] = ls.duplicate(true)
		for tr_var: Variant in (ls.get("trees", []) as Array):
			if not (tr_var is Dictionary):
				continue
			var tr: Dictionary = tr_var as Dictionary
			for pk_var: Variant in (tr.get("perks", []) as Array):
				if pk_var is Dictionary:
					var pk: Dictionary = (pk_var as Dictionary).duplicate(true)
					pk["lifestyle_id"] = lsid
					pk["tree_id"] = str(tr.get("id", ""))
					var pkid: String = str(pk.get("id", ""))
					if not pkid.is_empty():
						_perks_by_id[pkid] = pk
	for tk_var: Variant in (legacies_doc.get("tracks", []) as Array):
		if tk_var is Dictionary:
			var tk: Dictionary = tk_var as Dictionary
			var tkid: String = str(tk.get("id", ""))
			if not tkid.is_empty():
				_legacy_tracks[tkid] = (tk.get("ranks", []) as Array).duplicate(true)

func set_focus(char_id: String, lifestyle_id: String) -> bool:
	if char_id.is_empty() or (not _lifestyles_by_id.is_empty() and not _lifestyles_by_id.has(lifestyle_id)):
		return false
	char_focus[char_id] = lifestyle_id
	return true

func add_lifestyle_xp(char_id: String, lifestyle_id: String, amount: int) -> Dictionary:
	if char_id.is_empty() or lifestyle_id.is_empty():
		return {"ok": false, "xp": 0, "points_gained": 0, "total_points": 0}
	if not char_xp.has(char_id):
		char_xp[char_id] = {}
	if not char_perk_points.has(char_id):
		char_perk_points[char_id] = {}
	var xm: Dictionary = char_xp[char_id] as Dictionary
	var pm: Dictionary = char_perk_points[char_id] as Dictionary
	var cur_xp: int = maxi(0, int(xm.get(lifestyle_id, 0)) + amount)
	var gained: int = cur_xp / XP_PER_PERK
	cur_xp = cur_xp % XP_PER_PERK
	xm[lifestyle_id] = cur_xp
	var total_pts: int = int(pm.get(lifestyle_id, 0)) + gained
	pm[lifestyle_id] = total_pts
	char_xp[char_id] = xm
	char_perk_points[char_id] = pm
	return {"ok": true, "lifestyle_id": lifestyle_id, "xp": cur_xp, "points_gained": gained, "total_points": total_pts}

func unlock_perk(char_id: String, perk_id: String) -> Dictionary:
	if char_id.is_empty() or not _perks_by_id.has(perk_id):
		return {"ok": false, "reason": "unknown_perk"}
	if not char_perks.has(char_id):
		char_perks[char_id] = [] as Array[String]
	var unlocked: Array = char_perks[char_id] as Array
	if unlocked.has(perk_id):
		return {"ok": false, "reason": "already_unlocked"}
	var pk: Dictionary = _perks_by_id[perk_id] as Dictionary
	var lsid: String = str(pk.get("lifestyle_id", ""))
	var pm: Dictionary = char_perk_points.get(char_id, {}) as Dictionary
	var pts: int = int(pm.get(lsid, 0))
	if pts <= 0:
		return {"ok": false, "reason": "insufficient_perk_points"}
	pm[lsid] = pts - 1
	char_perk_points[char_id] = pm
	unlocked.append(perk_id)
	char_perks[char_id] = unlocked
	return {"ok": true, "perk_id": perk_id, "mods": (pk.get("mods", {}) as Dictionary).duplicate(true), "remaining_points": pts - 1}

func get_unlocked_perks(char_id: String) -> Array[String]:
	var out: Array[String] = []
	for p_var: Variant in (char_perks.get(char_id, []) as Array):
		out.append(str(p_var))
	return out

func unlock_legacy(dynasty_id: String, track_id: String, renown_pool: int) -> Dictionary:
	if dynasty_id.is_empty() or not _legacy_tracks.has(track_id):
		return {"ok": false, "reason": "unknown_track", "cost": 0}
	var ranks: Array = _legacy_tracks[track_id] as Array
	if not dynasty_legacies.has(dynasty_id):
		dynasty_legacies[dynasty_id] = {}
	var dm: Dictionary = dynasty_legacies[dynasty_id] as Dictionary
	var cur_rank: int = int(dm.get(track_id, 0))
	if cur_rank >= ranks.size():
		return {"ok": false, "reason": "track_complete", "cost": 0}
	var next_def: Dictionary = ranks[cur_rank] as Dictionary
	var cost: int = int(next_def.get("cost", 250 * (cur_rank + 1)))
	if renown_pool < cost:
		return {"ok": false, "reason": "insufficient_renown", "cost": cost}
	dm[track_id] = cur_rank + 1
	dynasty_legacies[dynasty_id] = dm
	return {"ok": true, "dynasty_id": dynasty_id, "track_id": track_id, "rank": cur_rank + 1, "cost": cost, "bonus": (next_def.get("bonus", {}) as Dictionary).duplicate(true)}

func house_head_action(head_id: String, target_id: String, action: String) -> Dictionary:
	if head_id.is_empty() or target_id.is_empty() or not (action in HOUSE_HEAD_ACTIONS):
		return {"ok": false, "reason": "invalid_action"}
	if not house_head_records.has(target_id):
		house_head_records[target_id] = []
	var rec: Dictionary = {"head_id": head_id, "target_id": target_id, "action": action, "renown_cost": int(ACTION_RENOWN_COSTS.get(action, 50))}
	(house_head_records[target_id] as Array).append(rec)
	return {"ok": true, "head_id": head_id, "target_id": target_id, "action": action, "renown_cost": rec["renown_cost"]}

func start_feud(house_a: String, house_b: String, reason: String) -> String:
	if house_a.is_empty() or house_b.is_empty() or house_a == house_b:
		return ""
	var fid: String = "feud_%04d" % _next_feud_seq
	_next_feud_seq += 1
	feuds[fid] = {
		"id": fid,
		"house_a": house_a,
		"house_b": house_b,
		"reason": reason,
		"score_a": 0,
		"score_b": 0,
		"active": true
	}
	return fid

func score_feud_action(feud_id: String, aggressor_house: String, points: int) -> Dictionary:
	if not feuds.has(feud_id):
		return {"ok": false, "reason": "unknown_feud"}
	var f: Dictionary = feuds[feud_id] as Dictionary
	if not bool(f.get("active", false)):
		return {"ok": false, "reason": "feud_resolved"}
	if str(f.get("house_a", "")) == aggressor_house:
		f["score_a"] = int(f.get("score_a", 0)) + maxi(0, points)
	elif str(f.get("house_b", "")) == aggressor_house:
		f["score_b"] = int(f.get("score_b", 0)) + maxi(0, points)
	else:
		return {"ok": false, "reason": "house_not_in_feud"}
	feuds[feud_id] = f
	return {"ok": true, "feud_id": feud_id, "score_a": int(f["score_a"]), "score_b": int(f["score_b"])}

func resolve_feud(feud_id: String) -> bool:
	if not feuds.has(feud_id):
		return false
	var f: Dictionary = feuds[feud_id] as Dictionary
	f["active"] = false
	feuds[feud_id] = f
	return true

func serialize() -> Dictionary:
	return {
		"char_focus": char_focus.duplicate(true),
		"char_xp": char_xp.duplicate(true),
		"char_perk_points": char_perk_points.duplicate(true),
		"char_perks": char_perks.duplicate(true),
		"dynasty_legacies": dynasty_legacies.duplicate(true),
		"cadet_branches": cadet_branches.duplicate(true),
		"house_head_records": house_head_records.duplicate(true),
		"feuds": feuds.duplicate(true),
		"next_feud_seq": _next_feud_seq
	}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("char_focus")) == TYPE_DICTIONARY:
		char_focus = (d["char_focus"] as Dictionary).duplicate(true)
	if typeof(d.get("char_xp")) == TYPE_DICTIONARY:
		char_xp = (d["char_xp"] as Dictionary).duplicate(true)
	if typeof(d.get("char_perk_points")) == TYPE_DICTIONARY:
		char_perk_points = (d["char_perk_points"] as Dictionary).duplicate(true)
	if typeof(d.get("char_perks")) == TYPE_DICTIONARY:
		char_perks = (d["char_perks"] as Dictionary).duplicate(true)
	if typeof(d.get("dynasty_legacies")) == TYPE_DICTIONARY:
		dynasty_legacies = (d["dynasty_legacies"] as Dictionary).duplicate(true)
	if typeof(d.get("cadet_branches")) == TYPE_DICTIONARY:
		cadet_branches = (d["cadet_branches"] as Dictionary).duplicate(true)
	if typeof(d.get("house_head_records")) == TYPE_DICTIONARY:
		house_head_records = (d["house_head_records"] as Dictionary).duplicate(true)
	if typeof(d.get("feuds")) == TYPE_DICTIONARY:
		feuds = (d["feuds"] as Dictionary).duplicate(true)
	_next_feud_seq = maxi(1, int(d.get("next_feud_seq", 1)))

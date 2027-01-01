class_name CultureSim
extends RefCounted
## CultureSim — Cultures, ethos/heritage/language, traditions, 4-era innovations, acceptance, divergence & hybridization.

const ERAS: Array[String] = ["tribal", "early_medieval", "high_medieval", "late_medieval"]
const MIN_HYBRID_ACCEPTANCE: float = 40.0

var _cultures: Dictionary = {}
var _traditions_catalog: Dictionary = {}
var _innovations_catalog: Dictionary = {}
var _acceptance: Dictionary = {}
var _cultural_heads: Dictionary = {}
var _fascinations: Dictionary = {}
var _innovation_progress: Dictionary = {}

func load_catalog(doc: Dictionary) -> void:
	_cultures.clear()
	_traditions_catalog.clear()
	_innovations_catalog.clear()
	if doc.is_empty():
		return
	var tr_raw: Variant = doc.get("traditions", [])
	if typeof(tr_raw) == TYPE_ARRAY:
		for t_v: Variant in (tr_raw as Array):
			if typeof(t_v) == TYPE_DICTIONARY:
				var td: Dictionary = t_v as Dictionary
				var tid: String = str(td.get("id", ""))
				if not tid.is_empty():
					_traditions_catalog[tid] = td.duplicate(true)
	var inn_raw: Variant = doc.get("innovations", [])
	if typeof(inn_raw) == TYPE_ARRAY:
		for i_v: Variant in (inn_raw as Array):
			if typeof(i_v) == TYPE_DICTIONARY:
				var idict: Dictionary = i_v as Dictionary
				var iid: String = str(idict.get("id", ""))
				if not iid.is_empty():
					_innovations_catalog[iid] = idict.duplicate(true)
	var c_raw: Variant = doc.get("cultures", [])
	if typeof(c_raw) == TYPE_ARRAY:
		for c_v: Variant in (c_raw as Array):
			if typeof(c_v) == TYPE_DICTIONARY:
				var cd: Dictionary = (c_v as Dictionary).duplicate(true)
				var cid: String = str(cd.get("id", ""))
				if cid.is_empty():
					continue
				if not cd.has("unlocked_innovations"):
					cd["unlocked_innovations"] = []
				_cultures[cid] = cd
				if not _innovation_progress.has(cid):
					_innovation_progress[cid] = {}

func get_culture(culture_id: String) -> Dictionary:
	if not _cultures.has(culture_id):
		return {}
	var res: Dictionary = (_cultures[culture_id] as Dictionary).duplicate(true)
	res["cultural_head"] = str(_cultural_heads.get(culture_id, ""))
	res["fascination"] = str(_fascinations.get(culture_id, ""))
	return res

func get_culture_count() -> int:
	return _cultures.size()

func get_language_penalty(cult_a: String, cult_b: String) -> int:
	if cult_a == cult_b or not _cultures.has(cult_a) or not _cultures.has(cult_b):
		return 0
	var ca: Dictionary = _cultures[cult_a] as Dictionary
	var cb: Dictionary = _cultures[cult_b] as Dictionary
	if str(ca.get("language", "")) == str(cb.get("language", "")):
		return 0
	var acc: float = get_acceptance(cult_a, cult_b)
	return -5 if acc >= 60.0 else (-10 if acc >= 30.0 else -15)

func set_cultural_head(culture_id: String, char_id: String) -> void:
	if culture_id.is_empty() or not _cultures.has(culture_id):
		return
	_cultural_heads[culture_id] = char_id

func set_fascination(culture_id: String, innovation_id: String) -> bool:
	if not _cultures.has(culture_id) or not _innovations_catalog.has(innovation_id):
		return false
	_fascinations[culture_id] = innovation_id
	return true

func adjust_acceptance(cult_a: String, cult_b: String, delta: float) -> float:
	if cult_a.is_empty() or cult_b.is_empty() or cult_a == cult_b:
		return 100.0
	var key: String = _pair_key(cult_a, cult_b)
	var next_val: float = clampf(get_acceptance(cult_a, cult_b) + delta, 0.0, 100.0)
	_acceptance[key] = next_val
	return next_val

func get_acceptance(cult_a: String, cult_b: String) -> float:
	if cult_a == cult_b:
		return 100.0
	var key: String = _pair_key(cult_a, cult_b)
	if _acceptance.has(key):
		return float(_acceptance[key])
	if _cultures.has(cult_a) and _cultures.has(cult_b):
		var ha: String = str((_cultures[cult_a] as Dictionary).get("heritage", ""))
		var hb: String = str((_cultures[cult_b] as Dictionary).get("heritage", ""))
		if not ha.is_empty() and ha == hb:
			return 55.0
	return 20.0

func hybridize_culture(cult_a: String, cult_b: String, new_id: String, new_name: String) -> Dictionary:
	if not _cultures.has(cult_a) or not _cultures.has(cult_b) or new_id.is_empty() or _cultures.has(new_id):
		return { "ok": false, "reason": "invalid_hybrid_params" }
	var acc: float = get_acceptance(cult_a, cult_b)
	if acc < MIN_HYBRID_ACCEPTANCE:
		return { "ok": false, "reason": "insufficient_acceptance", "acceptance": acc, "required": MIN_HYBRID_ACCEPTANCE }
	var ca: Dictionary = _cultures[cult_a] as Dictionary
	var cb: Dictionary = _cultures[cult_b] as Dictionary
	var merged_traditions: Array[String] = []
	for t_v: Variant in (ca.get("traditions", []) as Array):
		var tid: String = str(t_v)
		if not merged_traditions.has(tid) and merged_traditions.size() < 6:
			merged_traditions.append(tid)
	for t_v: Variant in (cb.get("traditions", []) as Array):
		var tid: String = str(t_v)
		if not merged_traditions.has(tid) and merged_traditions.size() < 6:
			merged_traditions.append(tid)
	var unlocked: Array[String] = []
	for i_v: Variant in (ca.get("unlocked_innovations", []) as Array):
		var iid: String = str(i_v)
		if not unlocked.has(iid):
			unlocked.append(iid)
	for i_v: Variant in (cb.get("unlocked_innovations", []) as Array):
		var iid: String = str(i_v)
		if not unlocked.has(iid):
			unlocked.append(iid)
	var created: Dictionary = {
		"id": new_id,
		"name": new_name if not new_name.is_empty() else new_id.capitalize(),
		"ethos": str(ca.get("ethos", "stoic")),
		"heritage": str(ca.get("heritage", "")),
		"language": str(cb.get("language", ca.get("language", ""))),
		"martial_custom": str(ca.get("martial_custom", "traditional")),
		"traditions": merged_traditions,
		"unlocked_innovations": unlocked,
		"parents": [cult_a, cult_b],
		"kind": "hybrid"
	}
	_cultures[new_id] = created
	_innovation_progress[new_id] = {}
	adjust_acceptance(new_id, cult_a, 60.0)
	adjust_acceptance(new_id, cult_b, 60.0)
	return { "ok": true, "culture_id": new_id, "culture": created.duplicate(true) }

func diverge_culture(base_id: String, new_id: String, new_name: String, new_ethos: String) -> Dictionary:
	if not _cultures.has(base_id) or new_id.is_empty() or _cultures.has(new_id):
		return { "ok": false, "reason": "invalid_diverge_params" }
	var base: Dictionary = _cultures[base_id] as Dictionary
	var created: Dictionary = base.duplicate(true)
	created["id"] = new_id
	created["name"] = new_name if not new_name.is_empty() else new_id.capitalize()
	if not new_ethos.is_empty():
		created["ethos"] = new_ethos
	created["parents"] = [base_id]
	created["kind"] = "divergent"
	_cultures[new_id] = created
	_innovation_progress[new_id] = {}
	adjust_acceptance(new_id, base_id, 50.0)
	return { "ok": true, "culture_id": new_id, "culture": created.duplicate(true) }

func step_monthly(avg_dev_by_culture: Dictionary) -> Array[Dictionary]:
	var unlocked_events: Array[Dictionary] = []
	for cid_v: Variant in _cultures.keys():
		var cid: String = str(cid_v)
		var c: Dictionary = _cultures[cid] as Dictionary
		var fasc: String = str(_fascinations.get(cid, ""))
		if fasc.is_empty():
			continue
		var unlocked: Array = c.get("unlocked_innovations", []) as Array
		if unlocked.has(fasc):
			continue
		var dev: float = float(avg_dev_by_culture.get(cid, 10.0))
		var gain: float = maxf(1.5, 1.5 + dev * 0.25)
		if not _innovation_progress.has(cid):
			_innovation_progress[cid] = {}
		var prog_map: Dictionary = _innovation_progress[cid] as Dictionary
		var cur_prog: float = float(prog_map.get(fasc, 0.0)) + gain
		if cur_prog >= 100.0:
			prog_map[fasc] = 100.0
			unlocked.append(fasc)
			c["unlocked_innovations"] = unlocked
			unlocked_events.append({
				"event": "innovation_unlocked",
				"culture_id": cid,
				"innovation_id": fasc
			})
		else:
			prog_map[fasc] = cur_prog
	return unlocked_events

func _pair_key(a_id: String, b_id: String) -> String:
	return "%s|%s" % [a_id, b_id] if a_id < b_id else "%s|%s" % [b_id, a_id]

func serialize() -> Dictionary:
	return {
		"cultures": _cultures.duplicate(true),
		"traditions_catalog": _traditions_catalog.duplicate(true),
		"innovations_catalog": _innovations_catalog.duplicate(true),
		"acceptance": _acceptance.duplicate(true),
		"cultural_heads": _cultural_heads.duplicate(true),
		"fascinations": _fascinations.duplicate(true),
		"innovation_progress": _innovation_progress.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	if d.is_empty():
		return
	if typeof(d.get("cultures")) == TYPE_DICTIONARY:
		_cultures = (d["cultures"] as Dictionary).duplicate(true)
	if typeof(d.get("traditions_catalog")) == TYPE_DICTIONARY:
		_traditions_catalog = (d["traditions_catalog"] as Dictionary).duplicate(true)
	if typeof(d.get("innovations_catalog")) == TYPE_DICTIONARY:
		_innovations_catalog = (d["innovations_catalog"] as Dictionary).duplicate(true)
	if typeof(d.get("acceptance")) == TYPE_DICTIONARY:
		_acceptance = (d["acceptance"] as Dictionary).duplicate(true)
	if typeof(d.get("cultural_heads")) == TYPE_DICTIONARY:
		_cultural_heads = (d["cultural_heads"] as Dictionary).duplicate(true)
	if typeof(d.get("fascinations")) == TYPE_DICTIONARY:
		_fascinations = (d["fascinations"] as Dictionary).duplicate(true)
	if typeof(d.get("innovation_progress")) == TYPE_DICTIONARY:
		_innovation_progress = (d["innovation_progress"] as Dictionary).duplicate(true)

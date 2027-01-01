class_name TitleHierarchySim
extends RefCounted
## TitleHierarchySim — Clean-room 5-tier feudal landed hierarchy mapped 100%
## onto canonical locations.json (zero invented settlements or routes).
## Tiers: 5=High Throne, 4=Crown/Polity, 3=Grand Duchy/March, 2=County, 1=Barony.

const TIER_BARONY: int = 1
const TIER_COUNTY: int = 2
const TIER_DUCHY: int = 3
const TIER_CROWN: int = 4
const TIER_HIGH_THRONE: int = 5

const CREATE_COSTS: Dictionary = {3: 250, 4: 500, 5: 1000}
const DE_JURE_DRIFT_MONTHS: int = 1200  ## 100 years * 12 months
const DUCHY_LIMIT: int = 2
const CREATE_DE_JURE_THRESHOLD: float = 0.51

const MONUMENT_MAP: Dictionary = {
	"blackthorne_keep": ["blackthorne_keep_monument", "blackthorne_academy", "deep_reach_strata"],
	"greybridge": ["greybridge_causeway"],
	"the_monolith": ["ice_monolith"],
	"frostgate_outer_hall": ["frostgate_outer_hall_monument"]
}

const DEFAULT_ELECTOR_COUNT: int = 7

var titles: Dictionary = {}
var counties: Dictionary = {}
var claims: Dictionary = {}  ## char_id -> Array[Dictionary]
var drift_progress: Dictionary = {}  ## title_id -> {"target_parent": String, "months": int}
var _polity_culture: Dictionary = {}
var _polity_faith: Dictionary = {}
var _polity_settlements: Dictionary = {}  ## polity_id -> Array[String]
var _last_step_day: int = 0

func initialize_from_vault(polities: Array, settlements: Array) -> void:
	titles.clear()
	counties.clear()
	claims.clear()
	drift_progress.clear()
	_polity_culture.clear()
	_polity_faith.clear()
	_polity_settlements.clear()
	_last_step_day = 0

	var crown_ids: Array[String] = []
	var polity_rulers: Dictionary = {}
	var polity_capitals: Dictionary = {}
	for p_var: Variant in polities:
		if not (p_var is Dictionary):
			continue
		var p: Dictionary = p_var as Dictionary
		var pid: String = str(p.get("id", ""))
		if pid.is_empty():
			continue
		var ruler: String = str(p.get("rulerId", ""))
		var cap: String = str(p.get("capitalId", ""))
		polity_rulers[pid] = ruler
		polity_capitals[pid] = cap
		_polity_culture[pid] = "culture_%s" % pid
		_polity_faith[pid] = "faith_crown_creed" if pid in ["lumenhold", "valedorn", "veyrmark"] else "faith_%s" % pid
		_polity_settlements[pid] = []
		var cid: String = "crown_%s" % pid
		crown_ids.append(cid)
		titles[cid] = {"id": cid, "name": str(p.get("name", pid)), "tier": TIER_CROWN, "polity_id": pid, "holder_id": ruler, "capital_id": cap, "de_jure_parent": "high_throne", "de_jure_children": [] as Array[String], "elector_seat": bool(p.get("electorSeat", false))}

	titles["high_throne"] = {"id": "high_throne", "name": "The High Throne", "tier": TIER_HIGH_THRONE, "polity_id": "high_throne", "holder_id": "", "capital_id": "", "de_jure_parent": "", "de_jure_children": crown_ids, "elective": "seven_elector_high_throne", "elector_count": DEFAULT_ELECTOR_COUNT}

	var by_polity: Dictionary = {}
	for s_var: Variant in settlements:
		if not (s_var is Dictionary):
			continue
		var s: Dictionary = s_var as Dictionary
		var sid: String = str(s.get("id", ""))
		var pid: String = str(s.get("polityId", ""))
		if sid.is_empty():
			continue
		if not by_polity.has(pid):
			by_polity[pid] = []
		(by_polity[pid] as Array).append(s)
		if _polity_settlements.has(pid):
			(_polity_settlements[pid] as Array).append(sid)

	for pid_var: Variant in by_polity.keys():
		var pid: String = str(pid_var)
		var plist: Array = by_polity[pid] as Array
		var ruler: String = str(polity_rulers.get(pid, ""))
		var cid: String = "crown_%s" % pid
		var split_march: bool = plist.size() >= 8
		var half: int = plist.size() / 2 if split_march else plist.size()
		var core_id: String = "duchy_%s_core" % pid
		var march_id: String = "duchy_%s_march" % pid
		var crown_children: Array[String] = [core_id]
		titles[core_id] = {"id": core_id, "name": "%s Heartlands" % pid.capitalize(), "tier": TIER_DUCHY, "polity_id": pid, "holder_id": ruler, "de_jure_parent": cid, "de_jure_children": [] as Array[String]}
		if split_march:
			crown_children.append(march_id)
			titles[march_id] = {"id": march_id, "name": "%s March" % pid.capitalize(), "tier": TIER_DUCHY, "polity_id": pid, "holder_id": ruler, "de_jure_parent": cid, "de_jure_children": [] as Array[String]}
		if titles.has(cid):
			(titles[cid] as Dictionary)["de_jure_children"] = crown_children

		for i: int in range(plist.size()):
			var s: Dictionary = plist[i] as Dictionary
			var sid: String = str(s.get("id", ""))
			var stier: String = str(s.get("tier", "village"))
			var parent_duchy: String = core_id if (not split_march or i < half) else march_id
			var county_id: String = "county_%s" % sid
			var slots: Array[Dictionary] = _build_barony_slots(sid, stier)
			var pop: int = maxi(100, int(s.get("population", 500)))
			var garr: int = maxi(20, int(s.get("garrison", 60)))
			var base_dev: float = _initial_development(stier)
			var base_tax: float = maxf(1.0, float(pop) / 1000.0 * (0.6 + base_dev / 100.0))
			var county: Dictionary = {
				"id": county_id,
				"settlement_id": sid,
				"name": str(s.get("name", sid)),
				"polity_id": pid,
				"duchy_id": parent_duchy,
				"holder_id": ruler,
				"control": 100.0 if bool(s.get("isCapital", false)) else 82.0,
				"development": base_dev,
				"popular_opinion": 15,
				"culture_id": str(_polity_culture.get(pid, "culture_north")),
				"faith_id": str(_polity_faith.get(pid, "faith_old_watch")),
				"tax_monthly": snappedf(base_tax, 0.1),
				"levy_max": garr + int(float(pop) * 0.04),
				"baronies": slots,
				"monuments": (MONUMENT_MAP.get(sid, []) as Array).duplicate()
			}
			counties[sid] = county
			titles[county_id] = {"id": county_id, "name": str(s.get("name", sid)), "tier": TIER_COUNTY, "polity_id": pid, "settlement_id": sid, "holder_id": ruler, "de_jure_parent": parent_duchy, "de_jure_children": [] as Array[String]}
			var barony_ids: Array[String] = []
			for slot: Dictionary in slots:
				var bid: String = str(slot["id"])
				barony_ids.append(bid)
				titles[bid] = {"id": bid, "name": str(slot["name"]), "tier": TIER_BARONY, "holding_type": str(slot["type"]), "polity_id": pid, "settlement_id": sid, "holder_id": ruler, "de_jure_parent": county_id, "de_jure_children": [] as Array[String]}
			(titles[county_id] as Dictionary)["de_jure_children"] = barony_ids
			((titles[parent_duchy] as Dictionary)["de_jure_children"] as Array).append(county_id)

func _build_barony_slots(sid: String, stier: String) -> Array[Dictionary]:
	var count: int = 2
	match stier:
		"capital": count = 5
		"city", "port": count = 4
		"town", "fort", "crossing": count = 3
		_: count = 2
	var types: Array[String] = ["castle", "city", "sanctuary", "frontier_watch", "castle"]
	var out: Array[Dictionary] = []
	for i: int in range(count):
		var htype: String = types[i]
		out.append({"id": "barony_%s_%d" % [sid, i + 1], "name": "%s %s %d" % [sid.replace("_", " ").capitalize(), htype.replace("_", " ").capitalize(), i + 1], "type": htype, "level": 1 if i == 0 else 0})
	return out

func _initial_development(stier: String) -> float:
	match stier:
		"capital": return 38.0
		"city", "port": return 26.0
		"town": return 18.0
		"fort", "crossing": return 15.0
		"ruin": return 4.0
		_: return 10.0

func get_title(title_id: String) -> Dictionary:
	if not titles.has(title_id):
		return {}
	return (titles[title_id] as Dictionary).duplicate(true)

func get_titles_held_by(char_id: String) -> Array[String]:
	var out: Array[String] = []
	for tid_var: Variant in titles.keys():
		var t: Dictionary = titles[tid_var] as Dictionary
		if str(t.get("holder_id", "")) == char_id:
			out.append(str(tid_var))
	out.sort()
	return out

func get_county(settlement_id: String) -> Dictionary:
	if not counties.has(settlement_id):
		return {}
	return (counties[settlement_id] as Dictionary).duplicate(true)

func get_domain_limit(_char_id: String, stewardship: int, rank: int) -> int:
	return clampi(3 + int(float(stewardship) / 5.0) + maxi(0, rank - 2), 2, 16)

func get_duchy_limit_status(char_id: String) -> Dictionary:
	var duchy_count: int = 0
	for tid_var: Variant in titles.keys():
		var t: Dictionary = titles[tid_var] as Dictionary
		if int(t.get("tier", 0)) == TIER_DUCHY and str(t.get("holder_id", "")) == char_id:
			duchy_count += 1
	var over: bool = duchy_count > DUCHY_LIMIT
	return {"duchy_count": duchy_count, "limit": DUCHY_LIMIT, "over_limit": over, "opinion_penalty": (duchy_count - DUCHY_LIMIT) * -15 if over else 0}

func _de_jure_county_share(title_id: String, holder_id: String) -> float:
	var leaves: Array[String] = []
	_collect_de_jure_counties(title_id, leaves)
	if leaves.is_empty():
		return 0.0
	var owned: int = 0
	for cid: String in leaves:
		if titles.has(cid) and str((titles[cid] as Dictionary).get("holder_id", "")) == holder_id:
			owned += 1
	return float(owned) / float(leaves.size())

func _collect_de_jure_counties(title_id: String, out: Array[String]) -> void:
	if not titles.has(title_id):
		return
	var t: Dictionary = titles[title_id] as Dictionary
	if int(t.get("tier", 0)) == TIER_COUNTY:
		out.append(title_id)
		return
	for ch_var: Variant in (t.get("de_jure_children", []) as Array):
		_collect_de_jure_counties(str(ch_var), out)

func create_title(title_id: String, holder_id: String, treasury_sm: int) -> Dictionary:
	if not titles.has(title_id):
		return {"ok": false, "reason": "unknown_title", "cost_sm": 0, "share": 0.0}
	var t: Dictionary = titles[title_id] as Dictionary
	var tier: int = int(t.get("tier", 0))
	var cost: int = int(CREATE_COSTS.get(tier, 250))
	var share: float = _de_jure_county_share(title_id, holder_id)
	if share < CREATE_DE_JURE_THRESHOLD:
		return {"ok": false, "reason": "insufficient_de_jure", "cost_sm": cost, "share": share}
	if treasury_sm < cost:
		return {"ok": false, "reason": "insufficient_silver", "cost_sm": cost, "share": share}
	if not str(t.get("holder_id", "")).is_empty() and str(t.get("holder_id", "")) != holder_id:
		return {"ok": false, "reason": "already_held", "cost_sm": cost, "share": share}
	t["holder_id"] = holder_id
	titles[title_id] = t
	return {"ok": true, "reason": "created", "cost_sm": cost, "share": share, "title_id": title_id}

func usurp_title(title_id: String, holder_id: String, treasury_sm: int) -> Dictionary:
	if not titles.has(title_id):
		return {"ok": false, "reason": "unknown_title", "cost_sm": 0, "share": 0.0}
	var t: Dictionary = titles[title_id] as Dictionary
	var cost: int = int(CREATE_COSTS.get(int(t.get("tier", 3)), 250))
	var share: float = _de_jure_county_share(title_id, holder_id)
	if share < CREATE_DE_JURE_THRESHOLD:
		return {"ok": false, "reason": "insufficient_de_jure", "cost_sm": cost, "share": share}
	if treasury_sm < cost:
		return {"ok": false, "reason": "insufficient_silver", "cost_sm": cost, "share": share}
	var prev: String = str(t.get("holder_id", ""))
	t["holder_id"] = holder_id
	titles[title_id] = t
	if not prev.is_empty() and prev != holder_id:
		add_claim(prev, title_id, "pressed")
	return {"ok": true, "reason": "usurped", "cost_sm": cost, "share": share, "previous_holder": prev}

func grant_title(title_id: String, from_id: String, to_id: String) -> bool:
	if not titles.has(title_id) or to_id.is_empty():
		return false
	var t: Dictionary = titles[title_id] as Dictionary
	var cur: String = str(t.get("holder_id", ""))
	if not cur.is_empty() and cur != from_id:
		return false
	t["holder_id"] = to_id
	titles[title_id] = t
	if int(t.get("tier", 0)) == TIER_COUNTY:
		var sid: String = str(t.get("settlement_id", ""))
		if counties.has(sid):
			(counties[sid] as Dictionary)["holder_id"] = to_id
	return true

func revoke_title(title_id: String, holder_id: String, has_lawful_cause: bool) -> Dictionary:
	if not titles.has(title_id):
		return {"ok": false, "reason": "unknown_title", "tyranny_delta": 0, "opinion_penalty": 0}
	var t: Dictionary = titles[title_id] as Dictionary
	var prev: String = str(t.get("holder_id", ""))
	t["holder_id"] = holder_id
	titles[title_id] = t
	if int(t.get("tier", 0)) == TIER_COUNTY:
		var sid: String = str(t.get("settlement_id", ""))
		if counties.has(sid):
			(counties[sid] as Dictionary)["holder_id"] = holder_id
	var tyranny: int = 0 if has_lawful_cause else 25
	var opinion: int = 0 if has_lawful_cause else -20
	return {"ok": true, "title_id": title_id, "previous_holder": prev, "new_holder": holder_id, "lawful": has_lawful_cause, "tyranny_delta": tyranny, "opinion_penalty": opinion}

func destroy_title(title_id: String, holder_id: String) -> Dictionary:
	if not titles.has(title_id):
		return {"ok": false, "reason": "unknown_title"}
	var t: Dictionary = titles[title_id] as Dictionary
	if str(t.get("holder_id", "")) != holder_id:
		return {"ok": false, "reason": "not_holder"}
	if int(t.get("tier", 0)) <= TIER_COUNTY:
		return {"ok": false, "reason": "cannot_destroy_landed"}
	t["holder_id"] = ""
	titles[title_id] = t
	return {"ok": true, "title_id": title_id}

func add_claim(char_id: String, title_id: String, claim_type: String = "unpressed") -> void:
	if char_id.is_empty() or not titles.has(title_id):
		return
	var ctype: String = claim_type if claim_type in ["pressed", "unpressed", "implicit"] else "unpressed"
	if not claims.has(char_id):
		claims[char_id] = []
	var arr: Array = claims[char_id] as Array
	for item_var: Variant in arr:
		if item_var is Dictionary and str((item_var as Dictionary).get("title_id", "")) == title_id:
			(item_var as Dictionary)["type"] = ctype
			return
	arr.append({"title_id": title_id, "type": ctype})

func get_claims(char_id: String) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for item_var: Variant in (claims.get(char_id, []) as Array):
		if item_var is Dictionary:
			out.append((item_var as Dictionary).duplicate(true))
	return out

func step_monthly(current_day: int) -> Dictionary:
	_last_step_day = current_day
	var total_tax: float = 0.0
	var drifted_titles: Array[String] = []
	var polity_avg_dev: Dictionary = {}
	for pid_var: Variant in _polity_settlements.keys():
		var sids: Array = _polity_settlements[pid_var] as Array
		if sids.is_empty():
			continue
		var sum_dev: float = 0.0
		for sid_var: Variant in sids:
			var sid: String = str(sid_var)
			if counties.has(sid):
				sum_dev += float((counties[sid] as Dictionary).get("development", 10.0))
		polity_avg_dev[str(pid_var)] = sum_dev / float(sids.size())

	for sid_var: Variant in counties.keys():
		var c: Dictionary = counties[sid_var] as Dictionary
		var ctrl: float = clampf(float(c.get("control", 100.0)) + 0.8, 0.0, 100.0)
		var dev: float = float(c.get("development", 10.0))
		var avg_dev: float = float(polity_avg_dev.get(str(c.get("polity_id", "")), dev))
		var bleed: float = maxf(0.0, avg_dev - dev) * 0.02
		dev = clampf(dev + 0.05 + bleed, 0.0, 100.0)
		var tax: float = maxf(1.0, (0.5 + dev / 40.0) * (0.3 + ctrl / 140.0) * 6.0)
		c["control"] = snappedf(ctrl, 0.1)
		c["development"] = snappedf(dev, 0.01)
		c["tax_monthly"] = snappedf(tax, 0.1)
		counties[sid_var] = c
		total_tax += tax

	for tid_var: Variant in drift_progress.keys():
		var dp: Dictionary = drift_progress[tid_var] as Dictionary
		var m: int = int(dp.get("months", 0)) + 1
		dp["months"] = m
		if m >= DE_JURE_DRIFT_MONTHS and titles.has(tid_var):
			(titles[tid_var] as Dictionary)["de_jure_parent"] = str(dp.get("target_parent", ""))
			drifted_titles.append(str(tid_var))
			drift_progress.erase(tid_var)
		else:
			drift_progress[tid_var] = dp
	return {"day": current_day, "county_count": counties.size(), "total_tax": snappedf(total_tax, 0.1), "drifted_titles": drifted_titles}

func serialize() -> Dictionary:
	return {"titles": titles.duplicate(true), "counties": counties.duplicate(true), "claims": claims.duplicate(true), "drift_progress": drift_progress.duplicate(true), "last_step_day": _last_step_day}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("titles")) == TYPE_DICTIONARY:
		titles = (d["titles"] as Dictionary).duplicate(true)
	if typeof(d.get("counties")) == TYPE_DICTIONARY:
		counties = (d["counties"] as Dictionary).duplicate(true)
	if typeof(d.get("claims")) == TYPE_DICTIONARY:
		claims = (d["claims"] as Dictionary).duplicate(true)
	if typeof(d.get("drift_progress")) == TYPE_DICTIONARY:
		drift_progress = (d["drift_progress"] as Dictionary).duplicate(true)
	_last_step_day = int(d.get("last_step_day", 0))
	_polity_settlements.clear()
	for sid_var: Variant in counties.keys():
		var c: Dictionary = counties[sid_var] as Dictionary
		var pid: String = str(c.get("polity_id", ""))
		if not _polity_settlements.has(pid):
			_polity_settlements[pid] = []
		(_polity_settlements[pid] as Array).append(str(sid_var))

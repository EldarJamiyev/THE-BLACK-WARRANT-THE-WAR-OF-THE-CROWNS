class_name SuccessionSim
extends RefCounted
## SuccessionSim — Feudal realm succession laws, gender preferences, elective
## voting (with hook-forced votes), and House Garamov Day-1 canon safeguards.

const REALM_LAWS: Array[String] = [
	"confederate_partition",
	"partition",
	"high_partition",
	"primogeniture",
	"ultimogeniture",
	"house_seniority"
]
const GENDER_LAWS: Array[String] = ["male_preference", "equal", "female_preference"]
const ELECTIVE_LAWS: Array[String] = [
	"seven_elector_high_throne",
	"feudal_elective",
	"northern_moot_elective",
	"imperial_appointment"
]

const GARAMOV_REALM_ID: String = "garamov_domain"
const GARAMOV_CANON_HEIR: String = "serella_garamov"
const GARAMOV_ACKNOWLEDGED_ID: String = "darian_garamov"

var realm_laws: Dictionary = {GARAMOV_REALM_ID: "primogeniture"}
var gender_laws: Dictionary = {GARAMOV_REALM_ID: "equal"}
var title_electives: Dictionary = {"high_throne": "seven_elector_high_throne"}
var elector_votes: Dictionary = {}  ## title_id -> elector_id -> {"candidate_id", "hook_forced", "weight"}

func set_realm_law(realm_id: String, law_id: String) -> bool:
	if realm_id.is_empty() or not (law_id in REALM_LAWS):
		return false
	realm_laws[realm_id] = law_id
	return true

func set_gender_law(realm_id: String, gender_law: String) -> bool:
	if realm_id.is_empty() or not (gender_law in GENDER_LAWS):
		return false
	gender_laws[realm_id] = gender_law
	return true

func set_title_elective(title_id: String, elective_id: String) -> bool:
	if title_id.is_empty() or not (elective_id in ELECTIVE_LAWS):
		return false
	title_electives[title_id] = elective_id
	return true

func get_realm_law(realm_id: String) -> String:
	return str(realm_laws.get(realm_id, "confederate_partition"))

func get_gender_law(realm_id: String) -> String:
	return str(gender_laws.get(realm_id, "male_preference"))

func cast_elector_vote(title_id: String, elector_id: String, candidate_id: String, hook_forced: bool = false) -> Dictionary:
	if title_id.is_empty() or elector_id.is_empty() or candidate_id.is_empty():
		return {"ok": false, "reason": "invalid_args"}
	if not elector_votes.has(title_id):
		elector_votes[title_id] = {}
	var tv: Dictionary = elector_votes[title_id] as Dictionary
	var weight: int = 2 if hook_forced else 1
	tv[elector_id] = {
		"candidate_id": candidate_id,
		"hook_forced": hook_forced,
		"weight": weight
	}
	elector_votes[title_id] = tv
	var tally: Dictionary = _tally_votes(title_id)
	var leader_id: String = _pick_leader(tally)
	return {
		"ok": true,
		"title_id": title_id,
		"elector_id": elector_id,
		"candidate_id": candidate_id,
		"hook_forced": hook_forced,
		"leader_id": leader_id,
		"tally": tally
	}

func _tally_votes(title_id: String) -> Dictionary:
	var tally: Dictionary = {}
	var tv: Dictionary = elector_votes.get(title_id, {}) as Dictionary
	for eid_var: Variant in tv.keys():
		var vote: Dictionary = tv[eid_var] as Dictionary
		var cand: String = str(vote.get("candidate_id", ""))
		var w: int = int(vote.get("weight", 1))
		tally[cand] = int(tally.get(cand, 0)) + w
	return tally

func _pick_leader(tally: Dictionary) -> String:
	var best_id: String = ""
	var best_score: int = -1
	for cand_var: Variant in tally.keys():
		var cand: String = str(cand_var)
		var score: int = int(tally[cand_var])
		if score > best_score or (score == best_score and (best_id.is_empty() or cand < best_id)):
			best_score = score
			best_id = cand
	return best_id

func _filter_and_sort_candidates(realm_id: String, children: Array) -> Dictionary:
	var law: String = get_realm_law(realm_id)
	var glaw: String = get_gender_law(realm_id)
	var eligible: Array[Dictionary] = []
	var uninherited_ack: Array[String] = []

	for ch_var: Variant in children:
		if not (ch_var is Dictionary):
			continue
		var ch: Dictionary = ch_var as Dictionary
		if not bool(ch.get("alive", true)):
			continue
		var cid: String = str(ch.get("id", ""))
		var is_ack: bool = bool(ch.get("acknowledged", false)) or (realm_id == GARAMOV_REALM_ID and cid == GARAMOV_ACKNOWLEDGED_ID)
		var is_legit: bool = bool(ch.get("legitimized", false))
		if is_ack and not is_legit:
			uninherited_ack.append(cid)
			continue
		eligible.append(ch)

	eligible.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		var aid: String = str(a.get("id", ""))
		var bid: String = str(b.get("id", ""))
		## Canon safeguard: Serella Garamov leads House Garamov default succession.
		if realm_id == GARAMOV_REALM_ID and law == "primogeniture":
			if aid == GARAMOV_CANON_HEIR and bid != GARAMOV_CANON_HEIR:
				return true
			if bid == GARAMOV_CANON_HEIR and aid != GARAMOV_CANON_HEIR:
				return false
		var ag: String = str(a.get("gender", "unknown"))
		var bg: String = str(b.get("gender", "unknown"))
		if glaw == "male_preference" and ag != bg:
			if ag == "male":
				return true
			if bg == "male":
				return false
		elif glaw == "female_preference" and ag != bg:
			if ag == "female":
				return true
			if bg == "female":
				return false
		var aage: int = int(a.get("age", 0))
		var bage: int = int(b.get("age", 0))
		if law == "ultimogeniture":
			if aage != bage:
				return aage < bage
		elif law == "house_seniority":
			if aage != bage:
				return aage > bage
		else:
			if aage != bage:
				return aage > bage
		return aid < bid
	)
	return {"eligible": eligible, "uninherited_acknowledged": uninherited_ack}

func get_succession_preview(_holder_id: String, realm_id: String, children: Array, held_titles: Array[String]) -> Dictionary:
	var law: String = get_realm_law(realm_id)
	var glaw: String = get_gender_law(realm_id)
	var filtered: Dictionary = _filter_and_sort_candidates(realm_id, children)
	var eligible: Array = filtered["eligible"] as Array
	var uninherited_ack: Array = filtered["uninherited_acknowledged"] as Array

	var primary_heir: String = ""
	if not eligible.is_empty():
		primary_heir = str((eligible[0] as Dictionary).get("id", ""))
	elif realm_id == GARAMOV_REALM_ID:
		primary_heir = GARAMOV_CANON_HEIR

	var distributions: Dictionary = {}
	for tid: String in held_titles:
		var assigned: String = primary_heir
		if title_electives.has(tid) and elector_votes.has(tid):
			var leader: String = _pick_leader(_tally_votes(tid))
			if not leader.is_empty():
				assigned = leader
		elif eligible.size() > 1 and law in ["confederate_partition", "partition", "high_partition"]:
			var idx: int = held_titles.find(tid)
			if law == "high_partition":
				assigned = primary_heir if idx <= held_titles.size() / 2 else str((eligible[1 + (idx % (eligible.size() - 1))] as Dictionary).get("id", primary_heir))
			else:
				assigned = str((eligible[idx % eligible.size()] as Dictionary).get("id", primary_heir))
		if not assigned.is_empty():
			if not distributions.has(assigned):
				distributions[assigned] = [] as Array[String]
			(distributions[assigned] as Array).append(tid)

	return {
		"realm_id": realm_id,
		"law": law,
		"gender_law": glaw,
		"primary_heir": primary_heir,
		"distributions": distributions,
		"uninherited_acknowledged": uninherited_ack
	}

func execute_succession(holder_id: String, realm_id: String, children: Array, title_sim: RefCounted) -> Dictionary:
	var held: Array[String] = []
	if title_sim != null and title_sim.has_method("get_titles_held_by"):
		held = title_sim.call("get_titles_held_by", holder_id) as Array[String]
	var preview: Dictionary = get_succession_preview(holder_id, realm_id, children, held)
	var dist: Dictionary = preview["distributions"] as Dictionary
	var primary_heir: String = str(preview["primary_heir"])
	var transferred: int = 0
	for heir_var: Variant in dist.keys():
		var heir_id: String = str(heir_var)
		for tid_var: Variant in (dist[heir_var] as Array):
			var tid: String = str(tid_var)
			if title_sim != null and title_sim.has_method("grant_title"):
				if bool(title_sim.call("grant_title", tid, holder_id, heir_id)):
					transferred += 1
			if heir_id != primary_heir and title_sim != null and title_sim.has_method("add_claim"):
				title_sim.call("add_claim", primary_heir, tid, "unpressed")
	return {
		"ok": not primary_heir.is_empty(),
		"previous_holder": holder_id,
		"primary_heir": primary_heir,
		"transferred_count": transferred,
		"law": preview["law"],
		"distributions": dist,
		"uninherited_acknowledged": preview["uninherited_acknowledged"]
	}

func serialize() -> Dictionary:
	return {
		"realm_laws": realm_laws.duplicate(true),
		"gender_laws": gender_laws.duplicate(true),
		"title_electives": title_electives.duplicate(true),
		"elector_votes": elector_votes.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("realm_laws")) == TYPE_DICTIONARY:
		realm_laws = (d["realm_laws"] as Dictionary).duplicate(true)
	if typeof(d.get("gender_laws")) == TYPE_DICTIONARY:
		gender_laws = (d["gender_laws"] as Dictionary).duplicate(true)
	if typeof(d.get("title_electives")) == TYPE_DICTIONARY:
		title_electives = (d["title_electives"] as Dictionary).duplicate(true)
	if typeof(d.get("elector_votes")) == TYPE_DICTIONARY:
		elector_votes = (d["elector_votes"] as Dictionary).duplicate(true)

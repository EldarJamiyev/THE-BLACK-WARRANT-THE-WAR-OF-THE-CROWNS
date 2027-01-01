class_name CourtArtifactsPlagueSim
extends RefCounted
## CourtArtifactsPlagueSim — Royal Court Grandeur (0-10), 5 amenities,
## 3-petitioner Hold Court queue, 12 court positions, Artifacts & Inspirations,
## and Dynamic Epidemics spreading across trade corridors.

const AMENITIES: Array[String] = ["fashion", "food", "lodging", "servants", "court_language"]
const COURT_POSITIONS: Array[String] = [
	"physician", "caravan_master", "bodyguard", "master_of_horse", "seneschal",
	"food_taster", "antiquarian", "tutor", "master_of_hunt", "chronicler",
	"cupbearer", "keeper_of_keys"
]

var _artifact_defs: Dictionary = {}
var _epidemic_defs: Dictionary = {}
var realm_amenities: Dictionary = {}  ## realm_id -> amenity -> int (1..5)
var court_positions: Dictionary = {}  ## realm_id -> pos_id -> {"char_id", "aptitude"}
var petitioners: Dictionary = {}  ## realm_id -> Array[Dictionary] (cap 3)
var artifacts: Dictionary = {}  ## artifact_id -> artifact dict
var inspirations: Dictionary = {}  ## insp_id -> inspiration dict
var epidemics: Dictionary = {}  ## epi_id -> epidemic dict
var plague_measures: Dictionary = {}  ## realm_id -> measure -> bool
var _seq: int = 1

func load_catalogs(art_doc: Dictionary, epi_doc: Dictionary) -> void:
	_artifact_defs.clear()
	_epidemic_defs.clear()
	for a_var: Variant in (art_doc.get("artifacts", []) as Array):
		if a_var is Dictionary:
			var a: Dictionary = a_var as Dictionary
			_artifact_defs[str(a.get("id", ""))] = a.duplicate(true)
	for e_var: Variant in (epi_doc.get("epidemics", []) as Array):
		if e_var is Dictionary:
			var e: Dictionary = e_var as Dictionary
			_epidemic_defs[str(e.get("id", ""))] = e.duplicate(true)

func set_amenity(realm_id: String, amenity: String, level: int) -> int:
	if realm_id.is_empty() or not (amenity in AMENITIES):
		return 0
	if not realm_amenities.has(realm_id):
		realm_amenities[realm_id] = {}
	var am: Dictionary = realm_amenities[realm_id] as Dictionary
	var clamped: int = clampi(level, 1, 5)
	am[amenity] = clamped
	realm_amenities[realm_id] = am
	return clamped

func get_grandeur(realm_id: String) -> float:
	var am: Dictionary = realm_amenities.get(realm_id, {}) as Dictionary
	if am.is_empty():
		return 3.0
	var total: float = 0.0
	for k: String in AMENITIES:
		total += float(am.get(k, 1))
	return snappedf(clampf((total / float(AMENITIES.size())) * 2.0, 0.0, 10.0), 0.1)

func assign_court_position(realm_id: String, pos_id: String, char_id: String, aptitude: int) -> bool:
	if realm_id.is_empty() or not (pos_id in COURT_POSITIONS):
		return false
	if not court_positions.has(realm_id):
		court_positions[realm_id] = {}
	var cp: Dictionary = court_positions[realm_id] as Dictionary
	cp[pos_id] = {"char_id": char_id, "aptitude": clampi(aptitude, 0, 100)}
	court_positions[realm_id] = cp
	return true

func queue_petitioner(realm_id: String, petitioner: Dictionary) -> void:
	if realm_id.is_empty():
		return
	if not petitioners.has(realm_id):
		petitioners[realm_id] = []
	var q: Array = petitioners[realm_id] as Array
	if q.size() >= 3:
		return
	q.append(petitioner.duplicate(true))
	petitioners[realm_id] = q

func resolve_petitioner(realm_id: String, choice_idx: int) -> Dictionary:
	var q: Array = petitioners.get(realm_id, []) as Array
	if q.is_empty():
		return {"ok": false, "reason": "empty_queue"}
	var p: Dictionary = q.pop_front() as Dictionary
	petitioners[realm_id] = q
	return {"ok": true, "petitioner": p, "choice_idx": choice_idx, "remaining": q.size()}

func grant_artifact(owner_id: String, artifact: Dictionary) -> String:
	if owner_id.is_empty():
		return ""
	var aid: String = str(artifact.get("id", "art_%04d" % _seq))
	_seq += 1
	var rec: Dictionary = artifact.duplicate(true)
	rec["id"] = aid
	rec["owner_id"] = owner_id
	rec["durability"] = int(rec.get("durability", 100))
	rec["quality"] = str(rec.get("quality", "fine"))
	artifacts[aid] = rec
	return aid

func start_inspiration(patron_id: String, artisan_id: String, kind: String, cost_sm: int) -> String:
	if patron_id.is_empty() or artisan_id.is_empty():
		return ""
	var iid: String = "insp_%04d" % _seq
	_seq += 1
	inspirations[iid] = {"id": iid, "patron_id": patron_id, "artisan_id": artisan_id, "kind": kind, "cost_sm": maxi(0, cost_sm), "progress": 0, "done": false}
	return iid

func spawn_epidemic(epidemic_type: String, origin_county_id: String, current_day: int) -> String:
	if epidemic_type.is_empty() or origin_county_id.is_empty():
		return ""
	var eid: String = "epi_%04d" % _seq
	_seq += 1
	var def: Dictionary = _epidemic_defs.get(epidemic_type, {}) as Dictionary
	epidemics[eid] = {
		"id": eid,
		"type": epidemic_type,
		"origin": origin_county_id,
		"infected": [origin_county_id],
		"start_day": current_day,
		"spread_rate": float(def.get("spreadRate", 0.35)),
		"severity": int(def.get("severity", 2)),
		"active": true
	}
	return eid

func step_epidemic_monthly(adjacency: Dictionary, resistance_map: Dictionary = {}) -> Array[Dictionary]:
	var updates: Array[Dictionary] = []
	for eid_var: Variant in epidemics.keys():
		var e: Dictionary = epidemics[eid_var] as Dictionary
		if not bool(e.get("active", false)):
			continue
		var infected: Array = e.get("infected", []) as Array
		var newly_infected: Array[String] = []
		var spread_rate: float = float(e.get("spread_rate", 0.35))
		for cid_var: Variant in infected:
			var cid: String = str(cid_var)
			for nbr_var: Variant in (adjacency.get(cid, []) as Array):
				var nbr: String = str(nbr_var)
				if infected.has(nbr) or newly_infected.has(nbr):
					continue
				var res: float = clampf(float(resistance_map.get(nbr, 0.0)), 0.0, 0.95)
				if spread_rate * (1.0 - res) >= 0.2:
					newly_infected.append(nbr)
		for n: String in newly_infected:
			infected.append(n)
		e["infected"] = infected
		epidemics[eid_var] = e
		updates.append({"epidemic_id": str(eid_var), "new_counties": newly_infected, "total_infected": infected.size()})
	return updates

func set_plague_measure(realm_id: String, measure: String, active: bool) -> void:
	if realm_id.is_empty():
		return
	if not plague_measures.has(realm_id):
		plague_measures[realm_id] = {}
	(plague_measures[realm_id] as Dictionary)[measure] = active

func serialize() -> Dictionary:
	return {
		"realm_amenities": realm_amenities.duplicate(true),
		"court_positions": court_positions.duplicate(true),
		"petitioners": petitioners.duplicate(true),
		"artifacts": artifacts.duplicate(true),
		"inspirations": inspirations.duplicate(true),
		"epidemics": epidemics.duplicate(true),
		"plague_measures": plague_measures.duplicate(true),
		"seq": _seq
	}

func deserialize(d: Dictionary) -> void:
	if typeof(d.get("realm_amenities")) == TYPE_DICTIONARY:
		realm_amenities = (d["realm_amenities"] as Dictionary).duplicate(true)
	if typeof(d.get("court_positions")) == TYPE_DICTIONARY:
		court_positions = (d["court_positions"] as Dictionary).duplicate(true)
	if typeof(d.get("petitioners")) == TYPE_DICTIONARY:
		petitioners = (d["petitioners"] as Dictionary).duplicate(true)
	if typeof(d.get("artifacts")) == TYPE_DICTIONARY:
		artifacts = (d["artifacts"] as Dictionary).duplicate(true)
	if typeof(d.get("inspirations")) == TYPE_DICTIONARY:
		inspirations = (d["inspirations"] as Dictionary).duplicate(true)
	if typeof(d.get("epidemics")) == TYPE_DICTIONARY:
		epidemics = (d["epidemics"] as Dictionary).duplicate(true)
	if typeof(d.get("plague_measures")) == TYPE_DICTIONARY:
		plague_measures = (d["plague_measures"] as Dictionary).duplicate(true)
	_seq = maxi(1, int(d.get("seq", 1)))

class_name ArmyCohesionSim
extends RefCounted
## ArmyCohesionSim — Multi-Party Campaign Army Summoning, Cohesion Drain, Influence Reinforcement,
## and Physical March Speed Modifier for grouped noble columns across the Seven Empires.

var active: bool = false
var commander_id: String = "eldar_garamov"
var member_parties: Array[Dictionary] = [] # {id, name, strength, distance_km}
var cohesion: float = 0.0
var max_cohesion: float = 100.0
var daily_decay: float = 4.5

func form_army(leader_id: String, parties: Array[Dictionary], initial_cohesion: float = 100.0) -> Dictionary:
	if parties.is_empty():
		return {"ok": false, "reason": "no_parties"}
	active = true
	commander_id = leader_id
	member_parties.clear()
	var tot: int = 0
	for p: Dictionary in parties:
		var rec: Dictionary = {
			"id": str(p.get("id", "")),
			"name": str(p.get("name", "Vassal Retinue")),
			"strength": maxi(1, int(p.get("strength", 40))),
			"distance_km": maxf(0.0, float(p.get("distance_km", 0.0)))
		}
		tot += int(rec["strength"])
		member_parties.append(rec)
	cohesion = clampf(initial_cohesion, 0.0, max_cohesion)
	return {"ok": true, "total_strength": tot, "cohesion": cohesion, "party_count": member_parties.size()}

func add_party(party_id: String, party_name: String, strength: int, distance_km: float = 15.0) -> bool:
	if not active or party_id.is_empty():
		return false
	for p: Dictionary in member_parties:
		if str(p["id"]) == party_id:
			return false
	member_parties.append({
		"id": party_id,
		"name": party_name,
		"strength": maxi(1, strength),
		"distance_km": maxf(0.0, distance_km)
	})
	return true

func boost_cohesion(amount: float = 28.0) -> float:
	if not active:
		return 0.0
	cohesion = clampf(cohesion + maxf(0.0, amount), 0.0, max_cohesion)
	return cohesion

func dismiss_army() -> void:
	active = false
	member_parties.clear()
	cohesion = 0.0

func get_total_strength() -> int:
	var tot: int = 0
	for p: Dictionary in member_parties:
		tot += maxi(0, int(p.get("strength", 0)))
	return tot

func get_speed_penalty_mult() -> float:
	if not active or member_parties.size() <= 1:
		return 1.0
	return clampf(1.0 - float(member_parties.size() - 1) * 0.045, 0.72, 1.0)

func step_daily_cohesion() -> Dictionary:
	if not active:
		return {"active": false, "cohesion": 0.0, "disbanded": false}
	var extra_drag: float = maxf(0.0, float(member_parties.size() - 2)) * 0.8
	cohesion = maxf(0.0, cohesion - (daily_decay + extra_drag))
	for i: int in range(member_parties.size()):
		var p: Dictionary = member_parties[i]
		p["distance_km"] = maxf(0.0, float(p.get("distance_km", 0.0)) - 22.0)
		member_parties[i] = p
	var disbanded: bool = false
	if cohesion <= 0.0:
		dismiss_army()
		disbanded = true
	return {"active": active, "cohesion": cohesion, "disbanded": disbanded, "total_strength": get_total_strength()}

func serialize() -> Dictionary:
	return {
		"active": active,
		"commander_id": commander_id,
		"cohesion": cohesion,
		"member_parties": member_parties.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	active = bool(d.get("active", false))
	commander_id = str(d.get("commander_id", "eldar_garamov"))
	cohesion = clampf(float(d.get("cohesion", 0.0)), 0.0, max_cohesion)
	member_parties.clear()
	for p_v: Variant in (d.get("member_parties", []) as Array):
		if p_v is Dictionary:
			member_parties.append((p_v as Dictionary).duplicate(true))

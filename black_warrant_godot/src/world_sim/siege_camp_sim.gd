class_name SiegeCampSim
extends RefCounted
## SiegeCampSim — Phase 1 Overworld Siege Camp Simulation.
## Handles settlement encirclement, daily food starvation, construction of 5 siege engines
## (trebuchet, onager, ballista, battering_ram, siege_tower), daily bombardment cracking wall
## sections & defender artillery, defender sally-out triggers, and assault snapshots for Siege3D.

const ENGINE_DEFS: Dictionary = {
	"trebuchet": {"name": "Counterweight Trebuchet", "build_days": 4, "wall_dps": 210.0, "gate_dps": 90.0, "defender_dps": 0.45, "kind": "artillery"},
	"onager": {"name": "Torsion Onager", "build_days": 3, "wall_dps": 140.0, "gate_dps": 60.0, "defender_dps": 0.30, "kind": "artillery"},
	"ballista": {"name": "Siege Ballista", "build_days": 2, "wall_dps": 60.0, "gate_dps": 25.0, "defender_dps": 0.65, "kind": "artillery"},
	"battering_ram": {"name": "Iron-Capped Battering Ram", "build_days": 2, "wall_dps": 0.0, "gate_dps": 240.0, "defender_dps": 0.0, "kind": "assault"},
	"siege_tower": {"name": "Rolling Timber Siege Tower", "build_days": 3, "wall_dps": 0.0, "gate_dps": 0.0, "defender_dps": 0.0, "kind": "assault"}
}

var active: bool = false
var target_settlement_id: String = ""
var attacker_strength: int = 200
var defender_garrison: int = 160
var defender_food_days: float = 12.0
var wall_level: int = 2
var wall_hp_left: float = 1000.0
var wall_hp_right: float = 1000.0
var wall_max_hp: float = 1000.0
var gate_hp: float = 800.0
var gate_max_hp: float = 800.0
var defender_ballistas: int = 2
var defender_onagers: int = 1
var defender_morale: float = 82.0
var build_queue: Array[Dictionary] = []
var built_engines: Array[String] = []
var days_besieged: int = 0
var sally_out_triggered: bool = false
var bombard_log: Array[String] = []

func begin_siege(settlement_id: String, p_attackers: int, p_garrison: int, p_food_days: float = 10.0, p_wall_level: int = 2) -> Dictionary:
	active = true
	target_settlement_id = settlement_id
	attacker_strength = maxi(10, p_attackers)
	defender_garrison = maxi(10, p_garrison)
	defender_food_days = maxf(0.5, p_food_days)
	wall_level = clampi(p_wall_level, 1, 4)
	wall_max_hp = 750.0 + float(wall_level) * 180.0
	wall_hp_left = wall_max_hp
	wall_hp_right = wall_max_hp
	gate_max_hp = 600.0 + float(wall_level) * 120.0
	gate_hp = gate_max_hp
	defender_ballistas = clampi(wall_level, 1, 4)
	defender_onagers = maxi(0, wall_level - 1)
	defender_morale = 82.0
	build_queue.clear()
	built_engines.clear()
	bombard_log.clear()
	days_besieged = 0
	sally_out_triggered = false
	return get_assault_state()

func queue_engine(engine_type: String) -> bool:
	var key: String = engine_type.to_lower()
	if not active or not ENGINE_DEFS.has(key):
		return false
	var edef: Dictionary = ENGINE_DEFS[key] as Dictionary
	build_queue.append({"type": key, "days_left": int(edef["build_days"])})
	return true

func step_siege_day() -> Dictionary:
	if not active:
		return {"active": false}
	days_besieged += 1
	defender_food_days = maxf(0.0, defender_food_days - 1.0)
	if defender_food_days <= 0.0 and defender_garrison > 0:
		var starved: int = maxi(4, int(float(defender_garrison) * 0.14))
		defender_garrison = maxi(0, defender_garrison - starved)
		defender_morale = maxf(10.0, defender_morale - 7.5)
		bombard_log.append("Day %d: Garrison lost %d troops to starvation." % [days_besieged, starved])

	# Progress active siege engine construction
	if not build_queue.is_empty():
		var cur: Dictionary = build_queue[0]
		cur["days_left"] = int(cur["days_left"]) - 1
		if int(cur["days_left"]) <= 0:
			var done_type: String = str(cur["type"])
			built_engines.append(done_type)
			build_queue.remove_at(0)
			bombard_log.append("Day %d: Completed %s." % [days_besieged, str((ENGINE_DEFS[done_type] as Dictionary)["name"])])
		else:
			build_queue[0] = cur

	# Daily bombardment cracking walls, gatehouse & defender artillery
	var total_wall_dmg: float = 0.0
	var total_gate_dmg: float = 0.0
	var total_def_dmg: float = 0.0
	for et: String in built_engines:
		var edef: Dictionary = ENGINE_DEFS.get(et, {}) as Dictionary
		total_wall_dmg += float(edef.get("wall_dps", 0.0))
		total_gate_dmg += float(edef.get("gate_dps", 0.0))
		total_def_dmg += float(edef.get("defender_dps", 0.0))

	if total_wall_dmg > 0.0:
		if wall_hp_left > 0.0:
			wall_hp_left = maxf(0.0, wall_hp_left - total_wall_dmg)
		elif wall_hp_right > 0.0:
			wall_hp_right = maxf(0.0, wall_hp_right - total_wall_dmg)
		else:
			gate_hp = maxf(0.0, gate_hp - total_wall_dmg * 0.65)
		defender_morale = maxf(10.0, defender_morale - 3.0)

	if total_gate_dmg > 0.0 and built_engines.has("battering_ram") == false:
		gate_hp = maxf(0.0, gate_hp - total_gate_dmg * 0.35)

	if total_def_dmg >= 0.60:
		if defender_onagers > 0:
			defender_onagers -= 1
			bombard_log.append("Day %d: Counter-battery fire shattered a defender onager." % days_besieged)
		elif defender_ballistas > 0:
			defender_ballistas -= 1
			bombard_log.append("Day %d: Counter-battery fire disabled a defender ballista." % days_besieged)

	# Defender artillery returns fire inflicting modest attacker attrition
	var def_engines: int = defender_ballistas + defender_onagers * 2
	if def_engines > 0 and attacker_strength > 10:
		attacker_strength = maxi(10, attacker_strength - mini(6, def_engines))

	# Sally-out decision when facing imminent starvation with fighting strength remaining
	sally_out_triggered = (
		defender_food_days <= 1.0
		and defender_garrison >= int(float(attacker_strength) * 0.62)
		and defender_morale >= 25.0
	)
	var st: Dictionary = get_assault_state()
	st["sally_out_recommended"] = sally_out_triggered
	return st

func resolve_sally_out(attacker_won: bool, attacker_losses: int = 12, defender_losses: int = 38) -> Dictionary:
	attacker_strength = maxi(0, attacker_strength - maxi(0, attacker_losses))
	defender_garrison = maxi(0, defender_garrison - maxi(0, defender_losses))
	sally_out_triggered = false
	if attacker_won:
		defender_morale = maxf(10.0, defender_morale - 22.0)
	else:
		active = false
	return {
		"ok": true,
		"attacker_won": attacker_won,
		"siege_continues": active,
		"attacker_strength": attacker_strength,
		"defender_garrison": defender_garrison
	}

func has_wall_breach() -> bool:
	return wall_hp_left <= 0.0 or wall_hp_right <= 0.0

func get_breach_count() -> int:
	return (1 if wall_hp_left <= 0.0 else 0) + (1 if wall_hp_right <= 0.0 else 0) + (1 if gate_hp <= 0.0 else 0)

func lift_siege() -> void:
	active = false
	sally_out_triggered = false

func get_assault_state() -> Dictionary:
	return {
		"active": active,
		"settlement_id": target_settlement_id,
		"days_besieged": days_besieged,
		"attacker_strength": attacker_strength,
		"defender_garrison": defender_garrison,
		"defender_food_days": snappedf(defender_food_days, 0.1),
		"defender_morale": snappedf(defender_morale, 0.1),
		"wall_level": wall_level,
		"wall_hp_left": snappedf(wall_hp_left, 1.0),
		"wall_hp_right": snappedf(wall_hp_right, 1.0),
		"wall_max_hp": snappedf(wall_max_hp, 1.0),
		"gate_hp": snappedf(gate_hp, 1.0),
		"gate_max_hp": snappedf(gate_max_hp, 1.0),
		"defender_ballistas": defender_ballistas,
		"defender_onagers": defender_onagers,
		"left_breached": wall_hp_left <= 0.0,
		"right_breached": wall_hp_right <= 0.0,
		"gate_breached": gate_hp <= 0.0,
		"breach_count": get_breach_count(),
		"sally_out_triggered": sally_out_triggered,
		"built_engines": built_engines.duplicate(),
		"queued_count": build_queue.size()
	}

func serialize() -> Dictionary:
	return {
		"active": active,
		"target_settlement_id": target_settlement_id,
		"attacker_strength": attacker_strength,
		"defender_garrison": defender_garrison,
		"defender_food_days": defender_food_days,
		"wall_level": wall_level,
		"wall_hp_left": wall_hp_left,
		"wall_hp_right": wall_hp_right,
		"wall_max_hp": wall_max_hp,
		"gate_hp": gate_hp,
		"gate_max_hp": gate_max_hp,
		"defender_ballistas": defender_ballistas,
		"defender_onagers": defender_onagers,
		"defender_morale": defender_morale,
		"build_queue": build_queue.duplicate(true),
		"built_engines": built_engines.duplicate(),
		"days_besieged": days_besieged,
		"sally_out_triggered": sally_out_triggered
	}

func deserialize(d: Dictionary) -> void:
	active = bool(d.get("active", false))
	target_settlement_id = str(d.get("target_settlement_id", ""))
	attacker_strength = int(d.get("attacker_strength", 200))
	defender_garrison = int(d.get("defender_garrison", 160))
	defender_food_days = float(d.get("defender_food_days", 12.0))
	wall_level = clampi(int(d.get("wall_level", 2)), 1, 4)
	wall_max_hp = float(d.get("wall_max_hp", 1000.0))
	wall_hp_left = float(d.get("wall_hp_left", wall_max_hp))
	wall_hp_right = float(d.get("wall_hp_right", wall_max_hp))
	gate_max_hp = float(d.get("gate_max_hp", 800.0))
	gate_hp = float(d.get("gate_hp", gate_max_hp))
	defender_ballistas = int(d.get("defender_ballistas", 2))
	defender_onagers = int(d.get("defender_onagers", 1))
	defender_morale = float(d.get("defender_morale", 82.0))
	days_besieged = int(d.get("days_besieged", 0))
	sally_out_triggered = bool(d.get("sally_out_triggered", false))
	build_queue.clear()
	for q_v: Variant in (d.get("build_queue", []) as Array):
		if q_v is Dictionary:
			build_queue.append((q_v as Dictionary).duplicate(true))
	built_engines.clear()
	for b_v: Variant in (d.get("built_engines", []) as Array):
		built_engines.append(str(b_v))

class_name SiegeEngineSim
extends RefCounted
## SiegeEngineSim — Phase 1 Overworld Siege Camp Simulation:
## Encirclement starving garrisons, building Trebuchets/Onagers/Ballistas/Battering Rams/Siege Towers,
## bombarding curtain walls & gatehouses into walkable breaches, and defender Sally-Out resolution.

const ENGINE_DEFS: Dictionary = {
	"trebuchet": {"name": "Counterweight Trebuchet", "build_days": 4, "wall_dps": 180.0, "kind": "artillery"},
	"onager": {"name": "Torsion Onager", "build_days": 3, "wall_dps": 120.0, "kind": "artillery"},
	"ballista": {"name": "Siege Ballista", "build_days": 2, "wall_dps": 55.0, "kind": "artillery"},
	"battering_ram": {"name": "Iron-Capped Battering Ram", "build_days": 2, "gate_dps": 220.0, "kind": "assault"},
	"siege_tower": {"name": "Rolling Timber Siege Tower", "build_days": 3, "wall_dps": 0.0, "kind": "assault"}
}

var active: bool = false
var target_settlement_id: String = ""
var attacker_strength: int = 200
var defender_garrison: int = 160
var defender_food_days: float = 12.0
var wall_hp_left: float = 1000.0
var wall_hp_right: float = 1000.0
var gate_hp: float = 800.0
var build_queue: Array[Dictionary] = []
var built_engines: Array[String] = []
var days_besieged: int = 0

func begin_siege(settlement_id: String, p_attackers: int, p_garrison: int, p_food_days: float = 10.0) -> Dictionary:
	active = true
	target_settlement_id = settlement_id
	attacker_strength = maxi(10, p_attackers)
	defender_garrison = maxi(10, p_garrison)
	defender_food_days = maxf(1.0, p_food_days)
	wall_hp_left = 1000.0
	wall_hp_right = 1000.0
	gate_hp = 800.0
	build_queue.clear()
	built_engines.clear()
	days_besieged = 0
	return get_status()

func queue_engine(engine_type: String) -> bool:
	if not active or not ENGINE_DEFS.has(engine_type):
		return false
	var edef: Dictionary = ENGINE_DEFS[engine_type] as Dictionary
	build_queue.append({"type": engine_type, "days_left": int(edef["build_days"])})
	return true

func step_siege_day() -> Dictionary:
	if not active:
		return {"active": false}
	days_besieged += 1
	defender_food_days = maxf(0.0, defender_food_days - 1.0)
	if defender_food_days <= 0.0 and defender_garrison > 0:
		defender_garrison = maxi(0, defender_garrison - maxi(4, int(float(defender_garrison) * 0.12)))

	if not build_queue.is_empty():
		var cur: Dictionary = build_queue[0]
		cur["days_left"] = int(cur["days_left"]) - 1
		if int(cur["days_left"]) <= 0:
			built_engines.append(str(cur["type"]))
			build_queue.remove_at(0)
		else:
			build_queue[0] = cur

	# Built artillery bombards curtain walls daily to create breaches before launching Siege3D assault!
	var total_wall_dmg: float = 0.0
	for et: String in built_engines:
		var edef: Dictionary = ENGINE_DEFS.get(et, {}) as Dictionary
		total_wall_dmg += float(edef.get("wall_dps", 0.0))
	if total_wall_dmg > 0.0:
		if wall_hp_left > 0.0:
			wall_hp_left = maxf(0.0, wall_hp_left - total_wall_dmg)
		elif wall_hp_right > 0.0:
			wall_hp_right = maxf(0.0, wall_hp_right - total_wall_dmg)
		else:
			gate_hp = maxf(0.0, gate_hp - total_wall_dmg * 0.6)

	var sally_triggered: bool = (defender_food_days <= 1.0 and defender_garrison >= int(float(attacker_strength) * 0.72))
	var st: Dictionary = get_status()
	st["sally_out_recommended"] = sally_triggered
	return st

func has_wall_breach() -> bool:
	return wall_hp_left <= 0.0 or wall_hp_right <= 0.0

func get_status() -> Dictionary:
	return {
		"active": active,
		"settlement_id": target_settlement_id,
		"days_besieged": days_besieged,
		"defender_garrison": defender_garrison,
		"defender_food_days": snappedf(defender_food_days, 0.1),
		"wall_hp_left": snappedf(wall_hp_left, 1.0),
		"wall_hp_right": snappedf(wall_hp_right, 1.0),
		"gate_hp": snappedf(gate_hp, 1.0),
		"left_breached": wall_hp_left <= 0.0,
		"right_breached": wall_hp_right <= 0.0,
		"gate_breached": gate_hp <= 0.0,
		"built_engines": built_engines.duplicate(),
		"queued_count": build_queue.size()
	}

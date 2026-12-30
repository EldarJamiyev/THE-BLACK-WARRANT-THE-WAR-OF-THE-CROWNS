class_name SmithingSystem
extends RefCounted
## SmithingSystem — Modular 3D Weapon Forging (Blade + Crossguard + Grip + Pommel) with length scaling,
## smelting looted gear into charcoal/iron/steel, smithing skill & stamina tiers, persistent equip state,
## and deterministic geometry-to-physics combat stats (reach, mass, swing_speed, cut_damage, thrust_damage, value_sm).

const BLADES: Array[Dictionary] = [
	{"id": "bld_arming", "name": "Northern Arming Blade", "tier": 1, "base_len": 0.78, "mass": 0.85, "cut": 32.0, "thrust": 24.0, "steel_cost": 1},
	{"id": "bld_longsword", "name": "Garamov Bastard Blade", "tier": 2, "base_len": 0.96, "mass": 1.18, "cut": 42.0, "thrust": 34.0, "steel_cost": 2},
	{"id": "bld_greatsword", "name": "Blackthorne Two-Handed Blade", "tier": 3, "base_len": 1.18, "mass": 1.62, "cut": 54.0, "thrust": 38.0, "steel_cost": 3},
	{"id": "bld_waraxe", "name": "Skeld Bearded Axe Head", "tier": 2, "base_len": 0.82, "mass": 1.45, "cut": 50.0, "thrust": 12.0, "steel_cost": 2}
]

const GUARDS: Array[Dictionary] = [
	{"id": "grd_iron_cross", "name": "Iron Crossguard", "tier": 1, "mass": 0.18, "speed_bonus": 0.0, "steel_cost": 1},
	{"id": "grd_brass_lug", "name": "Hammered-Brass Flanged Guard", "tier": 2, "mass": 0.22, "speed_bonus": 0.04, "steel_cost": 1},
	{"id": "grd_sovereign", "name": "Garamov Sovereign Quillions", "tier": 3, "mass": 0.20, "speed_bonus": 0.08, "steel_cost": 2}
]

const GRIPS: Array[Dictionary] = [
	{"id": "grp_oak_wrap", "name": "Bound Oak Grip", "tier": 1, "len": 0.18, "mass": 0.14, "speed_bonus": 0.0, "wood_cost": 1},
	{"id": "grp_leather_cord", "name": "Corded Saddle-Leather Grip", "tier": 2, "len": 0.22, "mass": 0.16, "speed_bonus": 0.05, "wood_cost": 1},
	{"id": "grp_bastard_wire", "name": "Wire-Bound Bastard Grip", "tier": 3, "len": 0.26, "mass": 0.19, "speed_bonus": 0.07, "wood_cost": 2}
]

const POMMELS: Array[Dictionary] = [
	{"id": "pml_wheel", "name": "Iron Wheel Pommel", "tier": 1, "mass": 0.24, "balance_bonus": 0.04, "steel_cost": 1},
	{"id": "pml_scent_stopper", "name": "Faceted Steel Pommel", "tier": 2, "mass": 0.26, "balance_bonus": 0.08, "steel_cost": 1},
	{"id": "pml_garamov_wolf", "name": "Garamov Wolf-Seal Pommel", "tier": 3, "mass": 0.28, "balance_bonus": 0.12, "steel_cost": 2}
]

var smithing_skill: int = 35
var smithing_stamina: float = 100.0
var materials: Dictionary = {
	"charcoal": 16,
	"crude_iron": 12,
	"wrought_iron": 8,
	"blackthorne_steel": 6,
	"hardwood": 10
}
var forged_weapons: Array[Dictionary] = []
var equipped_forged_id: String = ""

static func _find_part(list: Array[Dictionary], part_id: String) -> Dictionary:
	for p: Dictionary in list:
		if str(p["id"]) == part_id:
			return p
	return list[0]

static func compute_weapon_stats(blade_id: String, guard_id: String, grip_id: String, pommel_id: String, length_scale: float = 1.0, skill: int = 35) -> Dictionary:
	var bld: Dictionary = _find_part(BLADES, blade_id)
	var grd: Dictionary = _find_part(GUARDS, guard_id)
	var grp: Dictionary = _find_part(GRIPS, grip_id)
	var pml: Dictionary = _find_part(POMMELS, pommel_id)
	var sc: float = clampf(length_scale, 0.85, 1.20)
	var skill_mult: float = 1.0 + clampf(float(skill) / 250.0, 0.0, 0.35)
	var reach: float = snappedf(float(bld["base_len"]) * sc + float(grp["len"]), 0.01)
	var mass: float = snappedf(float(bld["mass"]) * sc + float(grd["mass"]) + float(grp["mass"]) + float(pml["mass"]), 0.02)
	var swing_speed: float = snappedf(clampf(1.38 - mass * 0.22 + float(grd["speed_bonus"]) + float(grp["speed_bonus"]) + float(pml["balance_bonus"]), 0.65, 1.35), 0.02)
	var cut_dmg: float = roundf(float(bld["cut"]) * (0.85 + 0.15 * sc) * skill_mult)
	var thrust_dmg: float = roundf(float(bld["thrust"]) * (0.90 + 0.10 * sc) * skill_mult)
	var tier_sum: int = int(bld["tier"]) + int(grd["tier"]) + int(grp["tier"]) + int(pml["tier"])
	var val_sm: int = int(roundf(float(tier_sum) * 95.0 * skill_mult + cut_dmg * 4.5))
	return {
		"reach_m": reach,
		"mass_kg": mass,
		"swing_speed": swing_speed,
		"cut_damage": cut_dmg,
		"thrust_damage": thrust_dmg,
		"value_sm": val_sm,
		"steel_needed": int(bld["steel_cost"]) + int(grd["steel_cost"]) + int(pml["steel_cost"]),
		"wood_needed": int(grp["wood_cost"]),
		"charcoal_needed": 2
	}

func smelt_looted_weapon(weapon_tier: int = 1) -> Dictionary:
	if smithing_stamina < 12.0 or int(materials.get("charcoal", 0)) < 1:
		return {"ok": false, "reason": "need_stamina_or_charcoal"}
	smithing_stamina = maxf(0.0, smithing_stamina - 12.0)
	materials["charcoal"] = int(materials["charcoal"]) - 1
	var iron_gain: int = maxi(1, weapon_tier)
	var steel_gain: int = 1 if weapon_tier >= 2 else 0
	materials["wrought_iron"] = int(materials.get("wrought_iron", 0)) + iron_gain
	materials["blackthorne_steel"] = int(materials.get("blackthorne_steel", 0)) + steel_gain
	smithing_skill = mini(100, smithing_skill + 2)
	return {"ok": true, "wrought_iron": iron_gain, "blackthorne_steel": steel_gain}

func refine_charcoal(hardwood_qty: int = 2) -> bool:
	if int(materials.get("hardwood", 0)) < hardwood_qty or smithing_stamina < 8.0:
		return false
	materials["hardwood"] = int(materials["hardwood"]) - hardwood_qty
	materials["charcoal"] = int(materials["charcoal"]) + hardwood_qty * 2
	smithing_stamina = maxf(0.0, smithing_stamina - 8.0)
	return true

func forge_custom_weapon(custom_name: String, blade_id: String, guard_id: String, grip_id: String, pommel_id: String, length_scale: float = 1.0) -> Dictionary:
	var stats: Dictionary = compute_weapon_stats(blade_id, guard_id, grip_id, pommel_id, length_scale, smithing_skill)
	var st_need: int = int(stats["steel_needed"])
	var wd_need: int = int(stats["wood_needed"])
	var ch_need: int = int(stats["charcoal_needed"])
	if smithing_stamina < 24.0:
		return {"ok": false, "reason": "low_stamina"}
	if int(materials.get("blackthorne_steel", 0)) < st_need or int(materials.get("hardwood", 0)) < wd_need or int(materials.get("charcoal", 0)) < ch_need:
		return {"ok": false, "reason": "insufficient_materials"}
	materials["blackthorne_steel"] = int(materials["blackthorne_steel"]) - st_need
	materials["hardwood"] = int(materials["hardwood"]) - wd_need
	materials["charcoal"] = int(materials["charcoal"]) - ch_need
	smithing_stamina = maxf(0.0, smithing_stamina - 24.0)
	smithing_skill = mini(100, smithing_skill + 4)

	var weapon_rec: Dictionary = {
		"id": "forged_%03d" % (forged_weapons.size() + 1),
		"name": custom_name.strip_edges() if not custom_name.strip_edges().is_empty() else "Blackthorne Forged Blade",
		"blade_id": blade_id,
		"guard_id": guard_id,
		"grip_id": grip_id,
		"pommel_id": pommel_id,
		"length_scale": clampf(length_scale, 0.85, 1.20),
		"stats": stats
	}
	forged_weapons.append(weapon_rec)
	return {"ok": true, "weapon": weapon_rec}

func get_forged_by_id(weapon_id: String) -> Dictionary:
	for w: Dictionary in forged_weapons:
		if str(w.get("id", "")) == weapon_id:
			return w.duplicate(true)
	return {}

func equip_forged(weapon_id: String) -> Dictionary:
	var rec: Dictionary = get_forged_by_id(weapon_id)
	if rec.is_empty():
		return {"ok": false, "reason": "not_found"}
	equipped_forged_id = weapon_id
	return {"ok": true, "weapon": rec}

func get_equipped_forged() -> Dictionary:
	if equipped_forged_id.is_empty():
		return {}
	return get_forged_by_id(equipped_forged_id)

func rest_daily_stamina() -> void:
	smithing_stamina = minf(100.0, smithing_stamina + 45.0)

func serialize() -> Dictionary:
	return {
		"skill": smithing_skill,
		"stamina": smithing_stamina,
		"materials": materials.duplicate(true),
		"forged_weapons": forged_weapons.duplicate(true),
		"equipped_forged_id": equipped_forged_id
	}

func deserialize(d: Dictionary) -> void:
	smithing_skill = int(d.get("skill", 35))
	smithing_stamina = float(d.get("stamina", 100.0))
	if typeof(d.get("materials")) == TYPE_DICTIONARY:
		materials = (d["materials"] as Dictionary).duplicate(true)
	forged_weapons.clear()
	for w: Variant in (d.get("forged_weapons", []) as Array):
		if w is Dictionary:
			forged_weapons.append((w as Dictionary).duplicate(true))
	equipped_forged_id = str(d.get("equipped_forged_id", ""))

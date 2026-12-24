class_name UnitData
extends Resource
## UnitData — Data-driven combat unit profile for rigged 3D formations (Rules #10, #31).

enum ArmorClass { FLESH, MAIL, PLATE, SHIELDWALL }

@export var unit_id: String = "black_banner_infantry"
@export var display_name: String = "Black Banner Man-at-Arms"
@export var friendly: bool = true
@export var character_glb: String = "res://assets/models/characters/char_black_banner_infantry.glb"
@export var primary_weapon_id: String = "wpn_black_banner_halberd"
@export var offhand_weapon_id: String = "wpn_kite_shield"
@export var armor_class: ArmorClass = ArmorClass.PLATE
@export_range(10.0, 500.0, 1.0) var max_hp: float = 100.0
@export_range(1.0, 12.0, 0.1) var move_speed: float = 4.6
@export var heraldry_color: Color = Color(0.86, 0.70, 0.34)
@export var surcoat_color: Color = Color(0.11, 0.12, 0.14)

static func compute_damage_multiplier(dmg_type: WeaponData.DamageType, armor: ArmorClass) -> float:
	match dmg_type:
		WeaponData.DamageType.PHYSICAL:
			match armor:
				ArmorClass.FLESH: return 1.15
				ArmorClass.MAIL: return 0.90
				ArmorClass.PLATE: return 0.72
				ArmorClass.SHIELDWALL: return 0.55
		WeaponData.DamageType.ARMOR_PIERCING:
			match armor:
				ArmorClass.FLESH: return 1.0
				ArmorClass.MAIL: return 1.10
				ArmorClass.PLATE: return 1.18
				ArmorClass.SHIELDWALL: return 0.78
		WeaponData.DamageType.IMPACT:
			match armor:
				ArmorClass.SHIELDWALL: return 1.25
				ArmorClass.PLATE: return 1.05
				_: return 0.90
	return 1.0

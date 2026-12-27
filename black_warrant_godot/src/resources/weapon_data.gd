class_name WeaponData
extends Resource
## WeaponData — Data-driven medieval weapon config bound strictly to BoneAttachment3D sockets (Rules #10, #103).

enum WeaponType { MELEE_SWORD, MELEE_POLEARM, SHIELD, CROSSBOW, STANDARD }
enum DamageType { PHYSICAL, ARMOR_PIERCING, IMPACT }

@export var weapon_id: String = "wpn_garamov_longsword"
@export var display_name: String = "Garamov Bastard Longsword"
@export var weapon_type: WeaponType = WeaponType.MELEE_SWORD
@export var damage_type: DamageType = DamageType.PHYSICAL
@export var mesh_path: String = "res://assets/models/weapons/wpn_garamov_longsword.glb"
@export var socket_bone: StringName = &"weapon_socket_r"
@export var grip_offset_pos: Vector3 = Vector3.ZERO
@export var grip_offset_rot_deg: Vector3 = Vector3.ZERO
@export_range(1.0, 200.0, 0.5) var base_damage: float = 28.0
@export_range(0.5, 45.0, 0.1) var reach_meters: float = 1.65
@export_range(0.0, 0.95, 0.05) var block_mitigation: float = 0.55
@export_range(0.2, 4.0, 0.05) var attack_cooldown: float = 0.85

static func make_preset(id: String) -> WeaponData:
	var w := WeaponData.new()
	w.weapon_id = id
	match id:
		"wpn_garamov_longsword":
			w.display_name = "Garamov Bastard Longsword"
			w.weapon_type = WeaponType.MELEE_SWORD
			w.damage_type = DamageType.ARMOR_PIERCING
			w.mesh_path = "res://assets/models/weapons/wpn_garamov_longsword.glb"
			w.socket_bone = &"weapon_socket_r"
			w.grip_offset_pos = Vector3(-0.014, -0.005, 0.024)
			w.grip_offset_rot_deg = Vector3(0.0, 0.0, 0.0)
			w.base_damage = 34.0
			w.reach_meters = 1.75
			w.block_mitigation = 0.65
		"wpn_black_banner_halberd":
			w.display_name = "Black Banner Steel Halberd"
			w.weapon_type = WeaponType.MELEE_POLEARM
			w.damage_type = DamageType.ARMOR_PIERCING
			w.mesh_path = "res://assets/models/weapons/wpn_black_banner_halberd.glb"
			w.socket_bone = &"weapon_socket_r"
			w.grip_offset_pos = Vector3(-0.014, -0.005, 0.024)
			w.grip_offset_rot_deg = Vector3(0.0, 0.0, 0.0)
			w.base_damage = 30.0
			w.reach_meters = 2.45
			w.attack_cooldown = 1.15
		"wpn_kite_shield":
			w.display_name = "Garamov Iron-Bound Kite Shield"
			w.weapon_type = WeaponType.SHIELD
			w.damage_type = DamageType.IMPACT
			w.mesh_path = "res://assets/models/weapons/wpn_kite_shield.glb"
			w.socket_bone = &"weapon_socket_l"
			w.grip_offset_pos = Vector3(-0.035, 0.0, 0.026)
			w.grip_offset_rot_deg = Vector3(0.0, 115.0, 0.0)
			w.base_damage = 12.0
			w.block_mitigation = 0.82
		"wpn_heavy_crossbow":
			w.display_name = "Blackthorne Siege Arbalest"
			w.weapon_type = WeaponType.CROSSBOW
			w.damage_type = DamageType.ARMOR_PIERCING
			w.mesh_path = "res://assets/models/weapons/wpn_heavy_crossbow.glb"
			w.socket_bone = &"weapon_socket_r"
			w.grip_offset_pos = Vector3(-0.014, -0.005, 0.024)
			w.grip_offset_rot_deg = Vector3(0.0, 0.0, 0.0)
			w.base_damage = 36.0
			w.reach_meters = 38.0
			w.attack_cooldown = 1.85
		"wpn_war_standard":
			w.display_name = "The Black Banner Standard"
			w.weapon_type = WeaponType.STANDARD
			w.damage_type = DamageType.IMPACT
			w.mesh_path = "res://assets/models/weapons/wpn_war_standard.glb"
			w.socket_bone = &"weapon_socket_l"
			w.grip_offset_rot_deg = Vector3(-48.0, 0.0, 14.0)
			w.base_damage = 15.0
			w.reach_meters = 2.1
	return w

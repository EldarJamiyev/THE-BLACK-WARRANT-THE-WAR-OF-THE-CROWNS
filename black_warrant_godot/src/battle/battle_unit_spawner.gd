class_name BattleUnitSpawner
extends RefCounted
## BattleUnitSpawner — Populates Battle3D Hero, Named Black Banner Officers, Marksmen,
## Hostile Vanguard & 360+ GPU-Instanced VAT Crowd Soldiers cleanly on any biome.

static func spawn_battle_forces(battle: Node3D, biome_id: String, open_field: bool) -> Dictionary:
	var idx: int = 0
	var eldar_z: float = 15.2 if open_field else 13.8
	var eldar_data := UnitData.new()
	eldar_data.unit_id = "eldar_garamov"
	eldar_data.display_name = "Grand Duke Eldar Garamov"
	eldar_data.friendly = true
	eldar_data.character_glb = Vault.get_character_glb("eldar_garamov")
	eldar_data.primary_weapon_id = CampaignState.equipped_right_weapon
	eldar_data.offhand_weapon_id = CampaignState.equipped_left_weapon
	eldar_data.armor_class = UnitData.ArmorClass.PLATE
	eldar_data.max_hp = 240.0
	eldar_data.move_speed = 5.4
	var eldar_soldier: RiggedSoldier = battle.call("_spawn_soldier", eldar_data, Vector3(0.0, 0.0, eldar_z), idx) as RiggedSoldier
	eldar_soldier.group_id = 4
	eldar_soldier.is_open_field = open_field
	if eldar_soldier.rig != null:
		eldar_soldier.rig.calibrate_medieval_materials(false)
		eldar_soldier.rig.apply_character_regalia(&"eldar")
	eldar_soldier.damage_interceptor = Callable(battle, "_intercept_eldar_damage")
	battle.set("eldar_soldier", eldar_soldier)
	idx += 1

	# Rideable Warhorse Mortuus on clear east flank
	var mortuus: MountController3D = battle.get("mortuus") as MountController3D
	if mortuus != null:
		var mx: float = 5.4
		var mz: float = eldar_z + 0.8
		var m_pos := Vector3(mx, float(battle.call("sample_walkable_height", mx, mz)) + 0.05, mz)
		mortuus.reset_mount(m_pos, 0.0)
		mortuus.visible = true

	var player_eldar: EldarController = battle.get("player_eldar") as EldarController
	if player_eldar != null:
		player_eldar.collision_mask = 1
		player_eldar.floor_max_angle = deg_to_rad(56.0)
		player_eldar.floor_snap_length = 0.45
		player_eldar.position = Vector3(0.0, float(battle.call("sample_walkable_height", 0.0, eldar_z)) + 0.04, eldar_z)
		player_eldar.velocity = Vector3.ZERO
		player_eldar._yaw = 0.0
		player_eldar._pitch = -0.14
		player_eldar.equip_weapon_id(CampaignState.equipped_right_weapon)
		player_eldar.equip_weapon_id(CampaignState.equipped_left_weapon)
		player_eldar.set_combat_mode(true, 240.0)
		player_eldar.set_first_person_mode(false)
		battle.call("set_hero_direct_mode", not GameSettings._is_automated_cli())

	# Named Black Banner & House Garamov Vanguard Officers
	var banner_positions: Array[Vector3] = [
		Vector3(-3.3, 0, 12.2), Vector3(-1.1, 0, 12.2), Vector3(1.1, 0, 12.2), Vector3(3.3, 0, 12.2),
		Vector3(-2.4, 0, 14.2), Vector3(0.0, 0, 15.0), Vector3(2.4, 0, 14.2)
	]
	var vanguard_roster: Array = [
		["cedric_ravenshield", "Marshal Cedric Ravenshield", "wpn_garamov_longsword", "wpn_kite_shield"],
		["togrul_garamov",     "Toğrul Garamov",             "wpn_black_banner_halberd", "wpn_war_standard"],
		["roderic_vale",       "Lord Roderic Vale",          "wpn_garamov_longsword", "wpn_kite_shield"],
		["garrick_morn",       "Lord Garrick Morn",          "wpn_black_banner_halberd", "wpn_kite_shield"],
		["seraphine_ashford",  "Dame Seraphine Ashford",     "wpn_garamov_longsword", "wpn_kite_shield"],
		["kael_draven",        "Ser Kael Draven",            "wpn_black_banner_halberd", "wpn_kite_shield"],
		["aldwin_crowe",       "Ser Aldwin Crowe",           "wpn_garamov_longsword", "wpn_kite_shield"]
	]
	if biome_id == "alpine_forest_road":
		vanguard_roster[2] = ["lucien_veyne", "Lord Lucien Veyne", "wpn_garamov_longsword", "wpn_kite_shield"]
		vanguard_roster[3] = ["hadrik_stonehand", "Master Hadrik Stonehand", "wpn_black_banner_halberd", "wpn_kite_shield"]
		vanguard_roster[5] = ["edran_thalen", "Master Edran Thalen", "wpn_garamov_longsword", "wpn_kite_shield"]
	elif biome_id == "eastern_steppe_plain":
		vanguard_roster[3] = ["edric_stoneward", "Master Edric Stoneward", "wpn_black_banner_halberd", "wpn_kite_shield"]
		vanguard_roster[5] = ["odran_voss", "Master Odran Voss", "wpn_garamov_longsword", "wpn_kite_shield"]
		vanguard_roster[6] = ["lucien_veyne", "Lord Lucien Veyne", "wpn_garamov_longsword", "wpn_kite_shield"]
	for i: int in range(banner_positions.size()):
		var spec_v: Array = vanguard_roster[i] as Array
		var cid_v: String = str(spec_v[0])
		var custom_glb_v: String = Vault.get_character_glb(cid_v)
		var d := UnitData.new()
		d.unit_id = cid_v; d.display_name = str(spec_v[1]); d.friendly = true
		d.character_glb = custom_glb_v if not custom_glb_v.is_empty() else "res://assets/models/characters/char_black_banner_infantry.glb"
		d.primary_weapon_id = str(spec_v[2]); d.offhand_weapon_id = str(spec_v[3])
		d.armor_class = UnitData.ArmorClass.SHIELDWALL; d.max_hp = 112.0
		var u: RiggedSoldier = battle.call("_spawn_soldier", d, banner_positions[i] + (Vector3(0, 0, 4.0) if open_field else Vector3.ZERO), idx) as RiggedSoldier
		u.group_id = 3 if (i >= 5 and open_field) else 1
		u.is_open_field = open_field
		if u.rig != null and not Vault.is_custom_sculpted_glb(d.character_glb):
			u.rig.apply_armor_palette(Color(0.21, 0.23, 0.27), 0.74, 0.36)
			u.rig.apply_character_regalia(&"black_banner")
		idx += 1

	# Named Marksman Officers behind shieldwall
	var ranged_roster: Array = [
		["torren_reed", "Captain Torren Reed", Vector3(-3.2, 0, 15.8)],
		["harlan_wycliffe", "Harlan Wycliffe", Vector3(0.0, 0, 16.4)],
		["tavian_rusk", "Tavian Rusk", Vector3(3.2, 0, 15.8)]
	]
	for rr: Variant in ranged_roster:
		var rarr: Array = rr as Array
		var rglb: String = Vault.get_character_glb(str(rarr[0]))
		var cx := UnitData.new()
		cx.unit_id = str(rarr[0]); cx.display_name = str(rarr[1]); cx.friendly = true
		cx.character_glb = rglb if not rglb.is_empty() else "res://assets/models/characters/char_blackthorne_crossbow.glb"
		cx.primary_weapon_id = "wpn_heavy_crossbow"; cx.offhand_weapon_id = ""
		cx.armor_class = UnitData.ArmorClass.MAIL; cx.max_hp = 96.0
		var xu: RiggedSoldier = battle.call("_spawn_soldier", cx, (rarr[2] as Vector3) + (Vector3(0, 0, 4.0) if open_field else Vector3.ZERO), idx) as RiggedSoldier
		xu.group_id = 2; xu.is_open_field = open_field
		if xu.rig != null and not Vault.is_custom_sculpted_glb(cx.character_glb):
			xu.rig.apply_armor_palette(Color(0.25, 0.24, 0.22), 0.48, 0.54)
			xu.rig.apply_character_regalia(&"black_banner")
		idx += 1

	# Hostile Crimson-Iron Vanguard & Raiders (North Bank)
	var enemy_positions: Array[Vector3] = [
		Vector3(-3.3, 0, -12.2), Vector3(-1.1, 0, -12.0), Vector3(1.1, 0, -12.0), Vector3(3.3, 0, -12.2),
		Vector3(-2.6, 0, -14.0), Vector3(0.0, 0, -13.8), Vector3(2.6, 0, -14.0),
		Vector3(-4.2, 0, -15.4), Vector3(-1.4, 0, -15.8), Vector3(2.2, 0, -15.6)
	]
	for j: int in range(enemy_positions.size()):
		var ed := UnitData.new()
		ed.unit_id = "hostile_vanguard"
		ed.display_name = "Iron Arbalest" if (j >= 8) else ("Crimson Halberdier" if (j % 2 == 0) else "Ashen Vanguard")
		ed.friendly = false
		ed.character_glb = "res://assets/models/characters/char_hostile_vanguard.glb"
		ed.primary_weapon_id = "wpn_heavy_crossbow" if (j >= 8) else ("wpn_black_banner_halberd" if (j % 2 == 0) else "wpn_garamov_longsword")
		ed.offhand_weapon_id = "" if (j >= 8) else "wpn_kite_shield"
		ed.armor_class = UnitData.ArmorClass.MAIL; ed.max_hp = 118.0; ed.move_speed = 3.9
		var s: RiggedSoldier = battle.call("_spawn_soldier", ed, enemy_positions[j] + (Vector3(0, 0, -4.0) if open_field else Vector3.ZERO), idx) as RiggedSoldier
		s.is_open_field = open_field; s.rotation_degrees.y = 180.0
		if s.rig != null:
			s.rig.apply_armor_palette(Color(0.38, 0.14, 0.14), 0.64, 0.42, Color(0.55, 0.50, 0.48))
			s.rig.apply_character_regalia(&"hostile")
		idx += 1

	# 360 GPU-instanced VAT crowd soldiers (>= 35m LOD -> 381 total >= 350!)
	var vat_crowd: Node3D = battle.get("vat_crowd") as Node3D
	if vat_crowd != null and vat_crowd.has_method("spawn_large_battle_crowd"):
		var culture_id: String = "eastern_steppe" if biome_id == "eastern_steppe_plain" else ("skeld" if biome_id == "alpine_forest_road" else "ashen")
		vat_crowd.call("spawn_large_battle_crowd", 180, 180, culture_id, Callable(battle, "sample_walkable_height"))
		var practice: bool = bool(battle.get("practice_skirmish_mode"))
		var mf: MoraleRoutingFSM = battle.get("morale_fsm") as MoraleRoutingFSM
		if mf != null:
			mf.reset(64 if practice else 0, 64 if practice else 0, 88.0, 76.0)
	return {"starting_enemy_count": enemy_positions.size(), "total_rigged": idx}

extends GutTest
## GUT Suite — Milestone 2B tactical Warfare:
## Rideable Warhorse Mortuus throttle gears & couched lance multiplier, parabolic crossbow ballistics
## & 1.8x headshot multiplier, 3 encounter-matched battle biomes, formation slot geometry,
## and 8-culture Party troop promotion + prisoner ransom + SAVE_VERSION = 4 persistence.

func test_horse_throttle_gears_and_couched_lance_damage() -> void:
	assert_eq(MountController3D.step_throttle_gear(MountController3D.Gait.HALT, 1), MountController3D.Gait.WALK)
	assert_eq(MountController3D.step_throttle_gear(MountController3D.Gait.CANTER, 1), MountController3D.Gait.GALLOP)
	assert_eq(MountController3D.step_throttle_gear(MountController3D.Gait.GALLOP, 1), MountController3D.Gait.GALLOP)
	var walk_spd: float = MountController3D.compute_gear_target_speed(MountController3D.Gait.WALK)
	var gallop_spd: float = MountController3D.compute_gear_target_speed(MountController3D.Gait.GALLOP)
	assert_gt(gallop_spd, walk_spd * 3.0, "Gallop must be >= 3x Walk speed")
	var base_dmg: float = 34.0
	var lance_dmg: float = MountController3D.compute_couched_lance_damage(base_dmg, gallop_spd)
	assert_gt(lance_dmg, base_dmg * 2.5, "Couched lance at Gallop must exceed 2.5x base weapon damage")

func test_parabolic_crossbow_gravity_and_headshot_multiplier() -> void:
	var p0 := Vector3(0.0, 1.6, 0.0)
	var v0 := Vector3(0.0, 0.0, -42.0)
	var step1: Dictionary = RangedWeaponController.step_parabolic_bolt(p0, v0, 0.25)
	var p1: Vector3 = step1["pos"] as Vector3
	var v1: Vector3 = step1["vel"] as Vector3
	assert_lt(v1.y, 0.0, "Gravity must pull bolt velocity downward")
	assert_lt(p1.y, p0.y, "Parabolic drop must lower bolt altitude over flight")
	var body_hit: Dictionary = RangedWeaponController.evaluate_bolt_hit(1.10, 0.0, 42.0, 44.0)
	var head_hit: Dictionary = RangedWeaponController.evaluate_bolt_hit(1.68, 0.0, 42.0, 44.0)
	assert_false(bool(body_hit["headshot"]))
	assert_true(bool(head_hit["headshot"]))
	assert_almost_eq(float(head_hit["damage"]), float(body_hit["damage"]) * 1.8, 0.05, "Headshot must apply 1.8x multiplier")

func test_three_encounter_matched_battle_biomes() -> void:
	var b_road: String = preload("res://scripts/battle_3d.gd").resolve_biome_for_encounter("Northern Border Raiders", "", true)
	var b_steppe: String = preload("res://scripts/battle_3d.gd").resolve_biome_for_encounter("Ordo-Tengir Steppe Outriders", "altai_bazar", true)
	var b_bridge: String = preload("res://scripts/battle_3d.gd").resolve_biome_for_encounter("Greybridge Vanguard", "greybridge", false)
	assert_eq(b_road, "alpine_forest_road", "Road Raider intercepts must launch Alpine Forest Road, never Greybridge")
	assert_eq(b_steppe, "eastern_steppe_plain", "Steppe engagements must launch Eastern Steppe Plain")
	assert_eq(b_bridge, "greybridge_arch", "Bridge/gorge battles must launch Greybridge Crossing")

func test_tactical_formation_slot_geometry() -> void:
	var anchor := Vector3(0.0, 0.0, 10.0)
	var battle_cls: GDScript = preload("res://scripts/battle_3d.gd")
	var w0: Vector3 = battle_cls.compute_formation_slot("wedge", 0, 6, anchor, Vector3.FORWARD)
	var w1: Vector3 = battle_cls.compute_formation_slot("wedge", 1, 6, anchor, Vector3.FORWARD)
	var w2: Vector3 = battle_cls.compute_formation_slot("wedge", 2, 6, anchor, Vector3.FORWARD)
	assert_lt(w0.z, w1.z, "Wedge point (idx 0) must lead row 1")
	assert_gt(absf(w1.x - w2.x), 1.0, "Wedge row 1 flanks must spread laterally")
	var c0: Vector3 = battle_cls.compute_formation_slot("circle", 0, 8, anchor, Vector3.FORWARD)
	var c4: Vector3 = battle_cls.compute_formation_slot("circle", 4, 8, anchor, Vector3.FORWARD)
	assert_gt(c0.distance_to(c4), 4.0, "Circle formation opposite ranks must form a perimeter ring")
	var s0: Vector3 = battle_cls.compute_formation_slot("shieldwall", 0, 8, anchor, Vector3.FORWARD)
	var s1: Vector3 = battle_cls.compute_formation_slot("shieldwall", 1, 8, anchor, Vector3.FORWARD)
	var l0: Vector3 = battle_cls.compute_formation_slot("loose", 0, 8, anchor, Vector3.FORWARD)
	var l1: Vector3 = battle_cls.compute_formation_slot("loose", 1, 8, anchor, Vector3.FORWARD)
	assert_lt(s0.distance_to(s1), l0.distance_to(l1), "Shieldwall spacing must be tighter than Loose formation")

func test_party_troop_promotion_prisoners_and_save_v4() -> void:
	CampaignState.party_troops = TroopTreeData.create_default_black_banner_roster()
	CampaignState.party_prisoners = [{ "id": "ashen_conscript", "name": "Ashen Raider", "count": 4, "ransom_sm": 75 }]
	var pre_halbs: int = 0
	for r: Dictionary in CampaignState.party_troops:
		if str(r.get("id", "")) == "black_banner_halberdier":
			pre_halbs = int(r.get("count", 0))
	var ok_up: bool = CampaignState.promote_troop("black_banner_footman", "black_banner_halberdier", 2)
	assert_true(ok_up, "Footmen ready to upgrade must promote to Black Banner Halberdiers")
	var post_halbs: int = 0
	for r2: Dictionary in CampaignState.party_troops:
		if str(r2.get("id", "")) == "black_banner_halberdier":
			post_halbs = int(r2.get("count", 0))
	assert_eq(post_halbs, pre_halbs + 2)
	var sm_pre: int = CampaignState.treasury_sm
	var paid: int = CampaignState.ransom_prisoner("ashen_conscript")
	assert_eq(paid, 300)
	assert_eq(CampaignState.treasury_sm, sm_pre + 300)

	var blob: Dictionary = CampaignState.serialize_state()
	assert_eq(int(blob.get("save_version", 0)), CampaignState.SAVE_VERSION, "Save schema must match CampaignState.SAVE_VERSION (>= 4)")
	assert_gte(int(blob.get("save_version", 0)), 4, "Save schema must be >= 4")
	var ok_deser: bool = CampaignState.deserialize_state(blob)
	assert_true(ok_deser)
	var post_load_halbs: int = 0
	for r3: Dictionary in CampaignState.party_troops:
		if str(r3.get("id", "")) == "black_banner_halberdier":
			post_load_halbs = int(r3.get("count", 0))
	assert_eq(post_load_halbs, pre_halbs + 2, "Promoted troop roster must persist cleanly through SAVE_VERSION = 4")

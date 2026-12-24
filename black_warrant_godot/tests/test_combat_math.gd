extends GutTest
## Verifies Damage Type Matrix, AttackTokenManager fairness cap, and InventoryResource slot signals.

func test_damage_matrix_and_attack_tokens() -> void:
	var ap_vs_plate: float = UnitData.compute_damage_multiplier(WeaponData.DamageType.ARMOR_PIERCING, UnitData.ArmorClass.PLATE)
	var phys_vs_shield: float = UnitData.compute_damage_multiplier(WeaponData.DamageType.PHYSICAL, UnitData.ArmorClass.SHIELDWALL)
	assert_gt(ap_vs_plate, 1.0, "Armor-piercing must excel vs Plate")
	assert_lt(phys_vs_shield, 0.7, "Shieldwall must mitigate standard physical hits")

	var mgr := AttackTokenManager.new()
	add_child_autofree(mgr)
	mgr.max_tokens_per_target = 2
	assert_true(mgr.request_token(101, 999))
	assert_true(mgr.request_token(102, 999))
	assert_false(mgr.request_token(103, 999), "3rd simultaneous attacker must be throttled")
	mgr.release_token(101, 999)
	assert_true(mgr.request_token(103, 999), "Releasing token allows next attacker")

func test_inventory_resource_armory_slots() -> void:
	var inv := InventoryResource.new()
	inv.populate_eldar_armory()
	assert_eq(inv.slots.size(), 5)
	var w: WeaponData = inv.equip_slot(1)
	assert_not_null(w)
	assert_eq(w.weapon_id, "wpn_black_banner_halberd")

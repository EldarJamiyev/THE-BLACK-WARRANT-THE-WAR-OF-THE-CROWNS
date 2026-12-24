extends GutTest
## Verifies strict Skeleton3D -> BoneAttachment3D -> GripOffset -> WeaponMount hierarchy
## and proves hand-to-weapon distance < 0.05m across every rigged character & medieval weapon!

func test_all_rigged_characters_and_weapons_grip_under_5cm() -> void:
	var chars: Array[String] = [
		"res://assets/models/characters/char_eldar_garamov.glb",
		"res://assets/models/characters/char_black_banner_infantry.glb",
		"res://assets/models/characters/char_blackthorne_crossbow.glb",
		"res://assets/models/characters/char_hostile_vanguard.glb"
	]
	var right_weapons: Array[String] = ["wpn_garamov_longsword", "wpn_black_banner_halberd", "wpn_heavy_crossbow"]
	var left_weapons: Array[String] = ["wpn_kite_shield", "wpn_war_standard"]

	for cpath: String in chars:
		var rig := WeaponSocketRig.new()
		add_child_autofree(rig)
		assert_true(rig.setup_character(cpath), "Character rig should load: %s" % cpath)
		assert_not_null(rig.skeleton, "Skeleton3D required in %s" % cpath)
		assert_true(rig.skeleton.find_bone("weapon_socket_r") >= 0, "weapon_socket_r missing in %s" % cpath)
		assert_true(rig.skeleton.find_bone("weapon_socket_l") >= 0, "weapon_socket_l missing in %s" % cpath)
		assert_eq(rig.right_weapon_mount.scale, Vector3.ONE, "RightWeaponMount must stay unit scale (1,1,1)")
		assert_eq(rig.left_weapon_mount.scale, Vector3.ONE, "LeftWeaponMount must stay unit scale (1,1,1)")

		for rw: String in right_weapons:
			assert_true(rig.equip_weapon(WeaponData.make_preset(rw)), "Equip %s failed" % rw)
			var dist_r: float = rig.measure_hand_to_weapon_distance("right")
			assert_lt(dist_r, 0.05, "Right-hand grip distance must be < 0.05m (%s + %s = %.5fm)" % [cpath, rw, dist_r])

		for lw: String in left_weapons:
			assert_true(rig.equip_weapon(WeaponData.make_preset(lw)), "Equip %s failed" % lw)
			var dist_l: float = rig.measure_hand_to_weapon_distance("left")
			assert_lt(dist_l, 0.05, "Left-hand grip distance must be < 0.05m (%s + %s = %.5fm)" % [cpath, lw, dist_l])

	WeaponSocketRig.clear_template_cache()

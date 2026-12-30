extends GutTest
## Wave 6 GUT Suite: Native Godot 4.8 TwoBoneIK3D Foot Grounding, SpringBone/Verlet Secondary Cloth,
## WeaponSocketRig integration, distance culling (> 12m), and < 0.05m grip preservation.

const FootIKScript := preload("res://src/rigging/foot_ik_controller.gd")
const ClothSpringScript := preload("res://src/rigging/cloth_spring_controller.gd")


func test_foot_ik_math_and_ground_clamp_tolerance() -> void:
	var off_up: float = FootIKScript.compute_foot_ground_offset(0.0, 0.25, 0.45)
	assert_almost_eq(off_up, 0.25, 0.001, "Positive slope offset must lift foot cleanly")
	var off_cap: float = FootIKScript.compute_foot_ground_offset(0.0, 1.20, 0.45)
	assert_almost_eq(off_cap, 0.45, 0.001, "Step-up offset must clamp at max_step_m")
	var off_dn: float = FootIKScript.compute_foot_ground_offset(0.5, -0.80, 0.45)
	assert_almost_eq(off_dn, -0.45, 0.001, "Step-down offset must clamp at -max_step_m")

	var clamped: Vector3 = FootIKScript.clamp_foot_to_ground(Vector3(1.0, 0.20, -2.0), 0.34, 0.0)
	assert_lte(absf(clamped.y - 0.34), FootIKScript.FOOT_GROUND_TOLERANCE_M, "Clamped foot delta must be <= 0.02m")
	assert_almost_eq(clamped.x, 1.0, 0.0001, "Horizontal X coordinate preserved")
	assert_almost_eq(clamped.z, -2.0, 0.0001, "Horizontal Z coordinate preserved")


func test_cloth_spring_wind_velocity_and_distance_cull() -> void:
	var rig_root := Node3D.new()
	add_child_autofree(rig_root)
	var cape_mi := MeshInstance3D.new()
	var cape_mat := ShaderMaterial.new()
	cape_mat.shader = load("res://shaders/cape_cloth.gdshader") as Shader
	cape_mi.material_override = cape_mat
	rig_root.add_child(cape_mi)

	var spring: Node = ClothSpringScript.new()
	rig_root.add_child(spring)
	spring.call("setup", rig_root, null, cape_mi)
	spring.call("set_wind_vector", Vector3(2.4, 0.0, 1.2))
	spring.call("set_motion_velocity", Vector3(0.0, 0.0, -4.5))
	for _i: int in range(10):
		spring.call("step_spring", 0.016, Vector3(0.0, 0.0, 3.0), false)

	assert_false(bool(spring.call("is_distance_culled")), "Cloth spring must run within 12.0m")
	assert_gt((spring.call("get_verlet_offset") as Vector3).length(), 0.001, "Wind + velocity must displace Verlet cloth")
	assert_gt(absf(float(spring.call("get_secondary_angle_rad"))), 0.001, "Secondary cape angle must respond")
	var wind_str: float = float(cape_mat.get_shader_parameter("wind_strength"))
	assert_gt(wind_str, 0.04, "Shader wind_strength uniform updated from ClothSpringController")

	spring.call("step_spring", 0.016, Vector3(0.0, 0.0, 20.0), false)
	assert_true(bool(spring.call("is_distance_culled")), "Cloth spring must cull cleanly beyond 12.0m")


func test_weapon_socket_rig_wires_ik_cloth_and_keeps_grip_and_skin() -> void:
	var rig := WeaponSocketRig.new()
	add_child_autofree(rig)
	var ok: bool = rig.setup_character("res://assets/models/characters/char_eldar_garamov.glb")
	assert_true(ok, "Eldar 28-bone combat rig must load")
	assert_not_null(rig.foot_ik, "FootIKController attached")
	assert_not_null(rig.cloth_spring, "ClothSpringController attached")
	assert_true(bool(rig.foot_ik.call("is_setup")), "Native TwoBoneIK3D configured on 28-bone humanoid")

	# Verify distance culling & live wake cleanly
	rig.step_secondary_motion(0.016, Vector3(0.0, 0.0, 25.0))
	assert_true(bool(rig.foot_ik.call("is_distance_culled")), "FootIK culled > 12m")
	assert_true(bool(rig.cloth_spring.call("is_distance_culled")), "ClothSpring culled > 12m")
	rig.set_wind_vector(Vector3(1.5, 0.0, 0.8))
	rig.step_secondary_motion(0.016, Vector3(0.0, 0.0, 2.0))
	assert_false(bool(rig.cloth_spring.call("is_distance_culled")), "ClothSpring active <= 12m")

	# Verify weapon grip remains < 0.05m and GPU skins stay attached (never .skin = null)
	assert_true(rig.equip_weapon(WeaponData.make_preset("wpn_garamov_longsword")), "Equip longsword must succeed")
	assert_lt(rig.measure_hand_to_weapon_distance("right"), 0.05, "Right hand-to-weapon grip must stay < 0.05m")
	assert_true(rig.equip_weapon(WeaponData.make_preset("wpn_kite_shield")), "Equip kite shield must succeed")
	assert_lt(rig.measure_hand_to_weapon_distance("left"), 0.05, "Left hand-to-shield grip must stay < 0.05m")

	for mi: MeshInstance3D in rig._mesh_instances:
		if mi is MeshInstance3D and mi.mesh != null and not mi.name.contains("ShadowProxy"):
			assert_not_null(mi.skin, "GPU skin must never be detached on %s" % mi.name)

	# Graceful fallback on quadruped / unrigged model (no thigh.L/shin.L/foot.L human leg chain)
	var wolf := WeaponSocketRig.new()
	add_child_autofree(wolf)
	wolf.setup_character("res://assets/models/characters/char_vargan_wolf.glb", false)
	assert_true(wolf.foot_ik == null or not bool(wolf.foot_ik.call("is_setup")), "Quadruped skips human TwoBoneIK3D cleanly without error")

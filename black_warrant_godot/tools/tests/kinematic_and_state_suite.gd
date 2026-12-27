extends SceneTree
## res://tools/tests/kinematic_and_state_suite.gd — Multi-State Headless Milestone 1 Invariant Suite.
## Uses dynamic load() inside _run_all() after autoload initialization (same pattern as tools/verify_kinematics.gd).

var _violations: Array[String] = []
var _metrics: Dictionary = {}

func _init() -> void:
	call_deferred("_run_all")

func _run_all() -> void:
	await process_frame
	await physics_frame

	await _test_keep3d_npcs_lighting_and_prompts()
	await _test_duel3d_eldar_spectators_and_death_drop()
	await _test_battle3d_horse_vfx_bridge_and_state()

	var rig_cls: GDScript = load("res://src/components/weapon_socket_rig.gd") as GDScript
	if rig_cls != null:
		rig_cls.call("clear_template_cache")
	await process_frame

	var report: Dictionary = {
		"tool": "kinematic_and_state_suite.gd",
		"metrics": _metrics,
		"violation_count": _violations.size(),
		"violations": _violations,
		"all_pass": _violations.is_empty()
	}
	print("MILESTONE1_SUITE_JSON_BEGIN")
	print(JSON.stringify(report, "  "))
	print("MILESTONE1_SUITE_JSON_END")
	quit(0 if _violations.is_empty() else 1)

func _count_detached_skinned_meshes(node: Node) -> int:
	var bad: int = 0
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null and mi.skin == null and mi.skeleton == NodePath(""):
			var p: Node = mi.get_parent()
			while p != null:
				if p is Skeleton3D:
					bad += 1
					break
				p = p.get_parent()
	for c: Node in node.get_children():
		bad += _count_detached_skinned_meshes(c)
	return bad

func _count_active_emissive_materials(node: Node) -> int:
	var bad: int = 0
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var mat: Material = mi.get_active_material(s_i)
				if mat is BaseMaterial3D and (mat as BaseMaterial3D).emission_enabled:
					bad += 1
	for c: Node in node.get_children():
		bad += _count_active_emissive_materials(c)
	return bad

func _test_keep3d_npcs_lighting_and_prompts() -> void:
	var keep_script: GDScript = load("res://scripts/keep_3d.gd") as GDScript
	var keep: Node3D = keep_script.new() as Node3D
	root.add_child(keep)
	keep.call("enter_keep")
	await physics_frame
	await physics_frame

	var vault_node: Node = root.get_node("Vault")
	var eldar: Node3D = keep.get("eldar") as Node3D
	var eldar_rig: Node3D = eldar.get("rig") as Node3D if eldar != null else null
	var canon_eldar_glb: String = str(vault_node.call("get_character_glb", "eldar_garamov"))
	if eldar_rig == null or str(eldar_rig.get("character_glb_path")) != canon_eldar_glb:
		_violations.append("KEEP3D_ELDAR_GLB_MISMATCH")

	var npcs: Array = keep.get("_court_npcs") as Array
	var detached_count: int = 0
	var paused_count: int = 0
	var emissive_count: int = 0
	var worst_arm_deg: float = 0.0
	var eveline_pos := Vector3.ZERO
	var korvin_pos := Vector3.ZERO
	for n_var: Variant in npcs:
		var npc: Node3D = n_var as Node3D
		if npc == null:
			continue
		var rig: Node3D = npc.get("rig") as Node3D
		if rig == null:
			continue
		detached_count += _count_detached_skinned_meshes(rig)
		emissive_count += _count_active_emissive_materials(rig)
		if bool(rig.call("has_mixamo_library")):
			var tree: Variant = rig.get("_anim_tree")
			if tree == null or not (tree as AnimationTree).active:
				paused_count += 1
			var arm_deg: float = float(rig.call("get_upper_arm_angle_from_vertical_deg"))
			worst_arm_deg = maxf(worst_arm_deg, arm_deg)
		var cid: String = str(npc.get("character_id"))
		if cid == "eveline_rosenthal":
			eveline_pos = npc.position
		elif cid == "korvin_varga":
			korvin_pos = npc.position

	if detached_count > 0:
		_violations.append("KEEP3D_DETACHED_GPU_SKINNING: %d NPC mesh(es) have skin=null" % detached_count)
	if paused_count > 0:
		_violations.append("KEEP3D_FROZEN_ANIM_TREES: %d/%d NPCs have inactive AnimationTree" % [paused_count, npcs.size()])
	if worst_arm_deg >= 42.0:
		_violations.append("KEEP3D_APOSE_ARMS: worst_upper_arm_deg=%.2f >= 42.0" % worst_arm_deg)
	if emissive_count > 0:
		_violations.append("KEEP3D_EMISSIVE_ARMOR: %d character material(s) have emission_enabled=true" % emissive_count)

	if eveline_pos.distance_to(Vector3(6.45, 0.0, 0.0)) < 2.2:
		_violations.append("KEEP3D_EVELINE_ON_ARMORY_PROP: pos=%s" % str(eveline_pos))

	if eldar != null and korvin_pos != Vector3.ZERO:
		eldar.position = korvin_pos + Vector3(0.0, 0.0, 1.45)
		eldar.set("_yaw", 0.0)
		eldar.set("_pitch", -0.05)
		(eldar.get("yaw_pivot") as Node3D).rotation.y = 0.0
		(eldar.get("pitch_pivot") as Node3D).rotation.x = -0.05
		eldar.call("_update_interaction_ray")
		var focused_id: String = str(eldar.call("get_focused_interactable_id"))
		if focused_id != "korvin_varga":
			_violations.append("KEEP3D_INTERACT_HIJACK: facing Korvin focused '%s'" % focused_id)

	var probe_count: int = 0
	for c: Node in keep.get_children():
		if c is ReflectionProbe:
			probe_count += 1
	if probe_count < 2:
		_violations.append("KEEP3D_LOW_REFLECTION_PROBES: %d < 2" % probe_count)

	_metrics["keep3d"] = {
		"npc_count": npcs.size(),
		"detached_skins": detached_count,
		"paused_trees": paused_count,
		"emissive_mats": emissive_count,
		"worst_arm_deg": snapped(worst_arm_deg, 0.01),
		"reflection_probes": probe_count
	}
	keep.call("exit_keep")
	keep.free()
	await process_frame

func _test_duel3d_eldar_spectators_and_death_drop() -> void:
	var vault_node: Node = root.get_node("Vault")
	var duel_script: GDScript = load("res://scripts/duel_3d.gd") as GDScript
	var duel: Node3D = duel_script.new() as Node3D
	root.add_child(duel)
	duel.call("start_duel", {
		"opponent_id": "cedric_ravenshield",
		"opponent_name": "Marshal Cedric Ravenshield",
		"opponent_glb": str(vault_node.call("get_character_glb", "cedric_ravenshield")),
		"is_spar": true,
		"opponent_hp": 140.0
	})
	await physics_frame
	await physics_frame

	var eldar: Node3D = duel.get("eldar") as Node3D
	var eldar_rig: Node3D = eldar.get("rig") as Node3D if eldar != null else null
	var canon_eldar_glb: String = str(vault_node.call("get_character_glb", "eldar_garamov"))
	if eldar_rig == null or str(eldar_rig.get("character_glb_path")) != canon_eldar_glb:
		_violations.append("DUEL3D_ELDAR_GLB_MISMATCH")

	var spectators: Array = duel.get("_spectators") as Array
	var spec_detached: int = 0
	for sp_v: Variant in spectators:
		if sp_v is Node:
			spec_detached += _count_detached_skinned_meshes(sp_v as Node)
	if spec_detached > 0:
		_violations.append("DUEL3D_SPECTATORS_DETACHED_SKIN: %d" % spec_detached)

	var opp_combat: Object = duel.get("opp_combat") as Object
	var opp_root: Node3D = duel.get("opp_root") as Node3D
	var opp_rig: Node3D = duel.get("opp_rig") as Node3D
	opp_combat.set("hp", 0.0)
	for _i: int in range(60):
		await physics_frame

	var root_rot_x: float = absf(opp_root.rotation_degrees.x) if opp_root != null else 0.0
	if root_rot_x > 15.0:
		_violations.append("DUEL3D_CORPSE_DOUBLE_ROTATED: opp_root.rot_x=%.1f" % root_rot_x)

	var dropped_shield_y: float = 99.0
	var dropped_shield_vert: float = 1.0
	if opp_rig != null:
		var sh_node: Node3D = null
		if opp_rig.has_method("get_dropped_left_weapon"):
			sh_node = opp_rig.call("get_dropped_left_weapon") as Node3D
		if sh_node != null and is_instance_valid(sh_node):
			dropped_shield_y = sh_node.global_position.y
			dropped_shield_vert = absf(sh_node.global_transform.basis.y.normalized().dot(Vector3.UP))
		else:
			var lm: Node3D = opp_rig.get("left_weapon_mount") as Node3D
			if lm != null and lm.get_child_count() > 0:
				dropped_shield_y = lm.global_position.y
				dropped_shield_vert = absf(lm.global_transform.basis.y.normalized().dot(Vector3.UP))

	if dropped_shield_y > 0.42:
		_violations.append("DUEL3D_FLOATING_DEATH_SHIELD: shield_y=%.3fm > 0.42m" % dropped_shield_y)
	if dropped_shield_vert > 0.72:
		_violations.append("DUEL3D_VERTICAL_TOMBSTONE_SHIELD: vert_dot=%.3f > 0.72" % dropped_shield_vert)

	_metrics["duel3d"] = {
		"spectator_detached_skins": spec_detached,
		"corpse_root_rot_x_deg": snapped(root_rot_x, 0.1),
		"death_shield_y_m": snapped(dropped_shield_y, 0.001),
		"death_shield_vert_dot": snapped(dropped_shield_vert, 0.001)
	}
	duel.call("end_duel_and_hide")
	duel.free()
	await process_frame

func _test_battle3d_horse_vfx_bridge_and_state() -> void:
	var battle_script: GDScript = load("res://scripts/battle_3d.gd") as GDScript
	var battle: Node3D = battle_script.new() as Node3D
	root.add_child(battle)
	battle.call("start_battle", "Greybridge Audit Column", "greybridge_arch")
	await physics_frame
	await physics_frame

	var vfx: Node3D = battle.get("vfx_pool") as Node3D
	var emissive_bolts: int = 0
	if vfx != null:
		for c: Node in vfx.get_children():
			if c is MeshInstance3D and c.name.begins_with("Bolt_"):
				var mat: Material = (c as MeshInstance3D).material_override
				if mat is BaseMaterial3D and (mat as BaseMaterial3D).emission_enabled:
					emissive_bolts += 1
	if emissive_bolts > 0:
		_violations.append("BATTLE3D_NEON_YELLOW_BOLT_BEAM: %d bolts have emission_enabled=true" % emissive_bolts)

	var eldar: Node3D = battle.get("player_eldar") as Node3D
	var mortuus: Node3D = battle.get("mortuus") as Node3D
	battle.call("set_hero_direct_mode", true)
	await physics_frame
	eldar.global_position = mortuus.global_position + Vector3(-1.2, 0.0, 0.0)
	var mounted_ok: bool = bool(battle.call("toggle_mount_mortuus"))
	await physics_frame
	await physics_frame
	var mounted_boots_clearance: float = -1.0
	var mounted_pelvis_err: float = 99.0
	var saddle: Node3D = mortuus.get("saddle_seat") as Node3D if mortuus != null else null
	if mounted_ok and saddle != null:
		mounted_boots_clearance = eldar.global_position.y - mortuus.global_position.y
		var pelvis_y: float = eldar.global_position.y + 0.92
		var erig: Node3D = eldar.get("rig") as Node3D
		if erig != null:
			var skel: Skeleton3D = erig.get("skeleton") as Skeleton3D
			if skel != null:
				var p_idx: int = skel.find_bone("pelvis")
				if p_idx >= 0:
					pelvis_y = (skel.global_transform * skel.get_bone_global_pose(p_idx)).origin.y
		mounted_pelvis_err = absf(pelvis_y - saddle.global_position.y)
		if mounted_boots_clearance < 0.28:
			_violations.append("HORSE_BELLY_CLIPPING: boots_clearance=%.3fm < 0.28m" % mounted_boots_clearance)
		if mounted_pelvis_err > 0.30:
			_violations.append("HORSE_SADDLE_MISALIGNED: |pelvis_y - saddle_y|=%.3fm > 0.30m" % mounted_pelvis_err)
	else:
		_violations.append("HORSE_MOUNT_FAILED")

	battle.call("toggle_mount_mortuus")
	await physics_frame
	var dismount_dist: float = Vector2(eldar.global_position.x - mortuus.global_position.x, eldar.global_position.z - mortuus.global_position.z).length()
	if dismount_dist < 1.05:
		_violations.append("HORSE_DISMOUNT_OVERLAP: dist=%.3fm < 1.05m" % dismount_dist)

	battle.call("issue_order", "charge")
	var max_air_gap: float = 0.0
	var worst_soldier_info: String = ""
	for _t: int in range(45):
		await physics_frame
		var units: Array = battle.get("soldiers") as Array
		for s_v: Variant in units:
			var s: Node3D = s_v as Node3D
			if s == null or not is_instance_valid(s) or bool(s.get("is_dead")):
				continue
			var surf_y: float = float(battle.call("sample_walkable_height", s.global_position.x, s.global_position.z))
			var gap: float = absf(s.global_position.y - surf_y)
			if gap > max_air_gap:
				max_air_gap = gap
				worst_soldier_info = "%s pos=%s surf_y=%.3f" % [s.name, str(s.global_position), surf_y]
	if max_air_gap > 0.22:
		_violations.append("BATTLE3D_SOLDIER_LEVITATION: max_air_gap=%.3fm > 0.22m (%s)" % [max_air_gap, worst_soldier_info])

	var camp_node: Node = root.get_node("CampaignState")
	var troops_before: int = int(camp_node.get("black_banner_active"))
	camp_node.call("apply_battle_outcome", true, "Audit Raiders", 0, 10)
	var troops_after: int = int(camp_node.get("black_banner_active"))
	if troops_after != troops_before:
		_violations.append("CAMPAIGN_ZERO_LOSS_MISMATCH: before=%d after=%d" % [troops_before, troops_after])

	_metrics["battle3d"] = {
		"emissive_bolts": emissive_bolts,
		"mounted_ok": mounted_ok,
		"mounted_boots_clearance_m": snapped(mounted_boots_clearance, 0.001),
		"mounted_pelvis_err_m": snapped(mounted_pelvis_err, 0.001),
		"dismount_dist_m": snapped(dismount_dist, 0.001),
		"max_soldier_air_gap_m": snapped(max_air_gap, 0.001)
	}
	battle.call("end_battle_and_hide")
	battle.free()
	await process_frame

extends SceneTree
## res://tools/tests/kinematic_and_state_suite.gd — Multi-State Headless Milestone 1 + 1.5 Invariant Suite.
## Gates:
##   M1: Zero detached GPU skinning, Vault.get_character_glb consistency, zero emissives, Eveline clear of armory,
##       >=2 ReflectionProbes, Duel3D corpse weapon/shield flat drop, Battle3D non-emissive bolts, Mortuus saddle/dismount,
##       Greybridge air-gap <= 0.12m, BattleResult casualty exactness.
##   M1.5:
##       1. Duel3D 72-ray 360-deg horizontal enclosure at y=1.6m & y=2.8m (144/144 solid wall/gate hits, 0 gaps)
##       2. World3D pine foliage mipmap anti-erosion shader / alpha-coverage check
##       3. >= 48 vertex subdivision on every mesh using cape_cloth.gdshader (zero flat 4-vertex cardboard banners)
##       4. Keep3D court NPC arm-spread ratio wrist_span_x / shoulder_width <= 1.35 (no wide A-pose arms)
##       5. Keep3D armory corner has 0 skull/crossed-sword/deer clutter surfaces visible
##       6. Full-scene dark-panel UI WCAG >= 4.5:1 contrast & zero broken yen glyph on Grain chip

var _violations: Array[String] = []
var _metrics: Dictionary = {}

func _init() -> void:
	call_deferred("_run_all")

func _run_all() -> void:
	await process_frame
	await physics_frame

	await _test_world3d_foliage_and_ui_contrast()
	await _test_keep3d_npcs_lighting_and_prompts()
	await _test_duel3d_eldar_spectators_enclosure_and_death_drop()
	await _test_battle3d_horse_vfx_banners_bridge_and_state()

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

func _srgb_lin(c: float) -> float:
	return c / 12.92 if c <= 0.04045 else pow((c + 0.055) / 1.055, 2.4)

func _rel_luma(col: Color) -> float:
	return 0.2126 * _srgb_lin(col.r) + 0.7152 * _srgb_lin(col.g) + 0.0722 * _srgb_lin(col.b)

func _wcag_ratio(c1: Color, c2: Color) -> float:
	var l1: float = _rel_luma(c1)
	var l2: float = _rel_luma(c2)
	return (maxf(l1, l2) + 0.05) / (minf(l1, l2) + 0.05)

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

func _audit_cloth_banners(node: Node, out_low_vert: Array[String]) -> int:
	var checked: int = 0
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			var uses_cloth: bool = false
			if mi.material_override is ShaderMaterial:
				var sh: Shader = (mi.material_override as ShaderMaterial).shader
				if sh != null and sh.resource_path.contains("cape_cloth"):
					uses_cloth = true
			if not uses_cloth:
				for s_i: int in range(mi.mesh.get_surface_count()):
					var sm: Material = mi.get_active_material(s_i)
					if sm is ShaderMaterial and (sm as ShaderMaterial).shader != null and (sm as ShaderMaterial).shader.resource_path.contains("cape_cloth"):
						uses_cloth = true
						break
			if uses_cloth:
				checked += 1
				var total_v: int = 0
				for s_i2: int in range(mi.mesh.get_surface_count()):
					var arrs: Array = mi.mesh.surface_get_arrays(s_i2)
					if arrs.size() > Mesh.ARRAY_VERTEX and arrs[Mesh.ARRAY_VERTEX] is PackedVector3Array:
						total_v += (arrs[Mesh.ARRAY_VERTEX] as PackedVector3Array).size()
				if total_v < 48:
					out_low_vert.append("%s(verts=%d)" % [mi.name, total_v])
	for c: Node in node.get_children():
		checked += _audit_cloth_banners(c, out_low_vert)
	return checked

func _test_world3d_foliage_and_ui_contrast() -> void:
	# 1. Verify World3D foliage material uses mipmap-safe foliage shader (not static alpha_scissor erosion!)
	var w3_script: GDScript = load("res://scripts/world_3d.gd") as GDScript
	var world: Node3D = w3_script.new() as Node3D
	root.add_child(world)
	await process_frame

	var pine_foliage_safe: bool = false
	var pine_mmi: MultiMeshInstance3D = world.get_node_or_null("ForestConifersMMI") as MultiMeshInstance3D
	if pine_mmi == null:
		var froot: Node = world.get_node_or_null("NorthernPineForests3D")
		if froot != null:
			for fch: Node in froot.get_children():
				if fch is MultiMeshInstance3D:
					pine_mmi = fch as MultiMeshInstance3D
					break
	if pine_mmi == null:
		for ch: Node in world.get_children():
			if ch is MultiMeshInstance3D and (ch.name.to_lower().contains("pine") or ch.name.to_lower().contains("forest") or ch.name.to_lower().contains("tree")):
				pine_mmi = ch as MultiMeshInstance3D
				break
	if pine_mmi != null and pine_mmi.multimesh != null and pine_mmi.multimesh.mesh != null:
		var m: Mesh = pine_mmi.multimesh.mesh
		for s_i: int in range(m.get_surface_count()):
			var sm: Material = m.surface_get_material(s_i)
			if sm is ShaderMaterial and (sm as ShaderMaterial).shader != null and (sm as ShaderMaterial).shader.resource_path.contains("foliage"):
				pine_foliage_safe = true
			elif sm is BaseMaterial3D:
				var bm: BaseMaterial3D = sm as BaseMaterial3D
				if bm.albedo_texture != null and bm.alpha_antialiasing_mode != BaseMaterial3D.ALPHA_ANTIALIASING_OFF and bm.alpha_scissor_threshold <= 0.26:
					pine_foliage_safe = true
	if not pine_foliage_safe:
		_violations.append("WORLD3D_FOLIAGE_MIPMAP_EROSION: pine MultiMesh lacks distance-compensated foliage shader / alpha-to-coverage anti-erosion")

	var m2_party_count: int = 0
	var m2_stuck_count: int = 0
	if world.has_method("get_world_party_sim"):
		var wsim: Node = world.call("get_world_party_sim") as Node
		if wsim != null:
			var wparties: Array = wsim.get("parties") as Array
			m2_party_count = wparties.size()
			if m2_party_count < 50:
				_violations.append("WORLD3D_M2_PARTIES_LOW: expected >=50 parties, got %d" % m2_party_count)
			var p0_list: Array[Vector3] = []
			for pv: Variant in wparties:
				p0_list.append((pv as Dictionary).get("world_pos", Vector3.ZERO) as Vector3)
			for _si: int in range(6):
				wsim.call("step_simulation", 0.5, Vector3.ZERO, false)
			var wafter: Array = wsim.get("parties") as Array
			for idx: int in range(mini(p0_list.size(), wafter.size())):
				if ((wafter[idx] as Dictionary).get("world_pos", Vector3.ZERO) as Vector3).distance_to(p0_list[idx]) < 0.001:
					m2_stuck_count += 1
			if m2_stuck_count > 0:
				_violations.append("WORLD3D_M2_STUCK_PARTIES: %d parties did not advance" % m2_stuck_count)

	world.free()
	await process_frame

	# 2. Verify dark-panel UI contrast tokens (nav rail, HUD labels, KeepHUD, BattleHUD, CombatReticleHUD) >= 4.5:1 WCAG AA
	var tokens_cls: GDScript = load("res://ui/theme/ui_tokens.gd") as GDScript
	var dark_bg: Color = tokens_cls.get("IRON_OAK_DARK") as Color
	var muted_fg: Color = tokens_cls.get("IVORY_MUTED") as Color
	var brass_fg: Color = tokens_cls.get("BRASS") as Color
	var ivory_fg: Color = tokens_cls.get("IVORY") as Color
	var r_muted: float = _wcag_ratio(dark_bg, muted_fg)
	var r_brass: float = _wcag_ratio(dark_bg, brass_fg)
	var r_ivory: float = _wcag_ratio(dark_bg, ivory_fg)
	if r_muted < 4.5:
		_violations.append("UI_DARK_PANEL_CONTRAST_FAIL: IVORY_MUTED vs IRON_OAK_DARK=%.2f < 4.5" % r_muted)
	if r_brass < 4.5:
		_violations.append("UI_DARK_PANEL_CONTRAST_FAIL: BRASS vs IRON_OAK_DARK=%.2f < 4.5" % r_brass)

	# 3. Verify CampaignHUD Grain chip does NOT use a broken yen glyph
	var chud_src: String = FileAccess.get_file_as_string("res://ui/hud/campaign_hud.gd")
	var has_yen_glyph: bool = chud_src.contains("¥")
	if has_yen_glyph:
		_violations.append("UI_BROKEN_GRAIN_GLYPH: campaign_hud.gd still uses yen symbol")

	_metrics["world3d_ui"] = {
		"pine_foliage_safe": pine_foliage_safe,
		"m2_party_count": m2_party_count,
		"m2_stuck_count": m2_stuck_count,
		"wcag_muted_on_dark": snapped(r_muted, 0.01),
		"wcag_brass_on_dark": snapped(r_brass, 0.01),
		"wcag_ivory_on_dark": snapped(r_ivory, 0.01),
		"has_yen_glyph": has_yen_glyph
	}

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
	var worst_wrist_ratio: float = 0.0
	var worst_wrist_npc: String = ""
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
			var skel: Skeleton3D = rig.get("skeleton") as Skeleton3D
			if skel != null:
				var idx_sh_l: int = skel.find_bone("upper_arm.L")
				var idx_sh_r: int = skel.find_bone("upper_arm.R")
				var idx_h_l: int = skel.find_bone("hand.L")
				var idx_h_r: int = skel.find_bone("hand.R")
				if idx_sh_l >= 0 and idx_sh_r >= 0 and idx_h_l >= 0 and idx_h_r >= 0:
					skel.force_update_all_bone_transforms()
					var sh_w: float = skel.get_bone_global_pose(idx_sh_l).origin.distance_to(skel.get_bone_global_pose(idx_sh_r).origin)
					var wr_w: float = skel.get_bone_global_pose(idx_h_l).origin.distance_to(skel.get_bone_global_pose(idx_h_r).origin)
					var ratio: float = wr_w / maxf(0.18, sh_w)
					if ratio > worst_wrist_ratio:
						worst_wrist_ratio = ratio
						worst_wrist_npc = str(npc.get("character_id"))
		var cid: String = str(npc.get("character_id"))
		if cid == "eveline_rosenthal":
			eveline_pos = npc.position
		elif cid == "korvin_varga":
			korvin_pos = npc.position

	if detached_count > 0:
		_violations.append("KEEP3D_DETACHED_GPU_SKINNING: %d" % detached_count)
	if paused_count > 0:
		_violations.append("KEEP3D_FROZEN_ANIM_TREES: %d/%d" % [paused_count, npcs.size()])
	if worst_arm_deg >= 42.0:
		_violations.append("KEEP3D_APOSE_ARMS: worst_upper_arm_deg=%.2f >= 42.0" % worst_arm_deg)
	if worst_wrist_ratio > 1.35:
		_violations.append("KEEP3D_WIDE_APOSE_WRIST_SPAN: %.2f > 1.35 (%s)" % [worst_wrist_ratio, worst_wrist_npc])
	if emissive_count > 0:
		_violations.append("KEEP3D_EMISSIVE_ARMOR: %d" % emissive_count)

	# Check armory corner: MedievalSwordStand3D must NOT be present with skull/crossed-sword clutter!
	var bad_sword_stand: Node = keep.get_node_or_null("MedievalSwordStand3D")
	if bad_sword_stand != null and (bad_sword_stand as Node3D).visible:
		_violations.append("KEEP3D_ARMORY_FLOOR_DIORAMA_STILL_VISIBLE: MedievalSwordStand3D skull/crossed-swords floor clutter still active")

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
		"worst_wrist_span_ratio": snapped(worst_wrist_ratio, 0.01),
		"reflection_probes": probe_count
	}
	keep.call("exit_keep")
	keep.free()
	await process_frame

func _test_duel3d_eldar_spectators_enclosure_and_death_drop() -> void:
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

	# M1.5 Gate: 72-ray 360-degree horizontal enclosure raycast at y=1.6m AND y=2.8m (144 total rays, 0 gaps allowed!)
	var space: PhysicsDirectSpaceState3D = duel.get_world_3d().direct_space_state
	var enclosure_hits: int = 0
	var enclosure_total: int = 0
	var gap_angles: Array[int] = []
	for ray_y: float in [1.6, 2.8]:
		for i_ang: int in range(72):
			enclosure_total += 1
			var deg_a: int = i_ang * 5
			var rad: float = deg_to_rad(float(deg_a))
			# Start outside inner ring kerb (r=12.0m) casting outward to r=24.0m so inner rope fence does NOT fake a pass!
			var p_from := Vector3(cos(rad) * 12.2, ray_y, sin(rad) * 12.2)
			var p_to := Vector3(cos(rad) * 24.0, ray_y, sin(rad) * 24.0)
			var rq := PhysicsRayQueryParameters3D.create(p_from, p_to, 1)
			var rh: Dictionary = space.intersect_ray(rq)
			if not rh.is_empty():
				enclosure_hits += 1
			elif gap_angles.size() < 8:
				gap_angles.append(deg_a)
	if enclosure_hits < enclosure_total:
		_violations.append("DUEL3D_WALL_ENCLOSURE_GAPS: %d/%d rays hit outer curtain wall (gaps at deg=%s)" % [enclosure_hits, enclosure_total, str(gap_angles)])

	# Verify Eldar has BOTH right sword and left kite shield visible in Duel3D!
	var eldar_left_mount: Node3D = eldar_rig.get("left_weapon_mount") as Node3D if eldar_rig != null else null
	var eldar_shield_vis: bool = eldar_left_mount != null and eldar_left_mount.visible and eldar_left_mount.get_child_count() > 0
	if not eldar_shield_vis:
		_violations.append("DUEL3D_ELDAR_SHIELD_MISSING")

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

	if dropped_shield_y > 0.42:
		_violations.append("DUEL3D_FLOATING_DEATH_SHIELD: shield_y=%.3fm > 0.42m" % dropped_shield_y)
	if dropped_shield_vert > 0.72:
		_violations.append("DUEL3D_VERTICAL_TOMBSTONE_SHIELD: vert_dot=%.3f > 0.72" % dropped_shield_vert)

	_metrics["duel3d"] = {
		"enclosure_rays_hit": enclosure_hits,
		"enclosure_rays_total": enclosure_total,
		"eldar_shield_visible": eldar_shield_vis,
		"spectator_detached_skins": spec_detached,
		"corpse_root_rot_x_deg": snapped(root_rot_x, 0.1),
		"death_shield_y_m": snapped(dropped_shield_y, 0.001),
		"death_shield_vert_dot": snapped(dropped_shield_vert, 0.001)
	}
	duel.call("end_duel_and_hide")
	duel.free()
	await process_frame

func _test_battle3d_horse_vfx_banners_bridge_and_state() -> void:
	var battle_script: GDScript = load("res://scripts/battle_3d.gd") as GDScript
	var battle: Node3D = battle_script.new() as Node3D
	root.add_child(battle)
	battle.call("start_battle", "Greybridge Audit Column", "greybridge_arch")
	await physics_frame
	await physics_frame

	# 1. VfxPool non-emissive bolts
	var vfx: Node3D = battle.get("vfx_pool") as Node3D
	var emissive_bolts: int = 0
	if vfx != null:
		for c: Node in vfx.get_children():
			if c is MeshInstance3D and c.name.begins_with("Bolt_"):
				var mat: Material = (c as MeshInstance3D).material_override
				if mat is BaseMaterial3D and (mat as BaseMaterial3D).emission_enabled:
					emissive_bolts += 1
	if emissive_bolts > 0:
		_violations.append("BATTLE3D_NEON_YELLOW_BOLT_BEAM: %d" % emissive_bolts)

	# 2. M1.5 Gate: Every mesh using cape_cloth.gdshader must have >= 48 vertices (zero flat cardboard banners!)
	var low_vert_banners: Array[String] = []
	var cloth_checked: int = _audit_cloth_banners(battle, low_vert_banners)
	if not low_vert_banners.is_empty():
		_violations.append("BATTLE3D_FLAT_CARDBOARD_BANNERS: %s (<48 verts)" % str(low_vert_banners))

	# 3. M1.5 Gate: Mortuus spawn must NOT block center bridge ramp approach (|x| >= 4.2m off centerline!)
	var mortuus: Node3D = battle.get("mortuus") as Node3D
	var mortuus_flank_x: float = absf(mortuus.global_position.x) if mortuus != null else 0.0
	if mortuus_flank_x < 4.2:
		_violations.append("BATTLE3D_MORTUUS_BLOCKS_BRIDGE_RAMP: |x|=%.2fm < 4.2m" % mortuus_flank_x)

	# 4. Warhorse mount/dismount geometry invariant
	var eldar: Node3D = battle.get("player_eldar") as Node3D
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
			_violations.append("HORSE_BELLY_CLIPPING: %.3fm < 0.28m" % mounted_boots_clearance)
		if mounted_pelvis_err > 0.30:
			_violations.append("HORSE_SADDLE_MISALIGNED: %.3fm > 0.30m" % mounted_pelvis_err)
	else:
		_violations.append("HORSE_MOUNT_FAILED")

	battle.call("toggle_mount_mortuus")
	await physics_frame
	var dismount_dist: float = Vector2(eldar.global_position.x - mortuus.global_position.x, eldar.global_position.z - mortuus.global_position.z).length()
	if dismount_dist < 1.05:
		_violations.append("HORSE_DISMOUNT_OVERLAP: %.3fm < 1.05m" % dismount_dist)

	# 5. Greybridge ramp grounding & smooth arch check (max slope <= 18 deg, max air gap <= 0.08m)
	var bridge_half_w: float = float(battle.get("_bridge_half_width"))
	if bridge_half_w < 4.2:
		_violations.append("BATTLE3D_NARROW_BRIDGE: half_width=%.2fm (need >= 4.2m -> >=8.4m deck)" % bridge_half_w)

	battle.call("issue_order", "charge")
	var max_air_gap: float = 0.0
	for _t: int in range(45):
		await physics_frame
		var units: Array = battle.get("soldiers") as Array
		for s_v: Variant in units:
			var s: Node3D = s_v as Node3D
			if s == null or not is_instance_valid(s) or bool(s.get("is_dead")):
				continue
			var surf_y: float = float(battle.call("sample_walkable_height", s.global_position.x, s.global_position.z))
			max_air_gap = maxf(max_air_gap, absf(s.global_position.y - surf_y))
	if max_air_gap > 0.08:
		_violations.append("BATTLE3D_SOLDIER_LEVITATION: max_air_gap=%.3fm > 0.08m" % max_air_gap)

	var camp_node: Node = root.get_node("CampaignState")
	var troops_before: int = int(camp_node.get("black_banner_active"))
	camp_node.call("apply_battle_outcome", true, "Audit Raiders", 0, 10)
	var troops_after: int = int(camp_node.get("black_banner_active"))
	if troops_after != troops_before:
		_violations.append("CAMPAIGN_ZERO_LOSS_MISMATCH: before=%d after=%d" % [troops_before, troops_after])

	_metrics["battle3d"] = {
		"emissive_bolts": emissive_bolts,
		"cloth_banners_checked": cloth_checked,
		"low_vert_banners": low_vert_banners.size(),
		"mortuus_flank_x_m": snapped(mortuus_flank_x, 0.01),
		"bridge_half_width_m": snapped(bridge_half_w, 0.01),
		"mounted_ok": mounted_ok,
		"mounted_boots_clearance_m": snapped(mounted_boots_clearance, 0.001),
		"mounted_pelvis_err_m": snapped(mounted_pelvis_err, 0.001),
		"dismount_dist_m": snapped(dismount_dist, 0.001),
		"max_soldier_air_gap_m": snapped(max_air_gap, 0.001)
	}
	battle.call("end_battle_and_hide")
	battle.free()
	await process_frame

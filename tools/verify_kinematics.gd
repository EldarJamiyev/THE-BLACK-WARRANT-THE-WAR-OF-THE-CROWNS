extends SceneTree
## tools/verify_kinematics.gd — Deterministic Godot 4.8 Headless 3D Kinematic, Socket-Grip,
## Pose-Angle, Shield-Verticality (ALL combat clips), Crossbow-Aim, Death-Flatness,
## 20x20 Raycast Parity & 60-Tick Zero-Jitter Verification Gate.
##
## Usage:
##   Godot_v4.8-stable_win64_console.exe --headless --path black_warrant_godot -s ../tools/verify_kinematics.gd
##
## Exits 0 ONLY when 100% of clips, timestamps, rigs, crossbow aim, raycast parity, and jitter checks pass.

const REQUIRED_CLIPS: Array[String] = [
	"idle_calm", "idle_combat", "walk", "walk_combat", "run", "run_combat",
	"strafe_left", "strafe_right",
	"slash_left", "slash_right", "overhead", "thrust",
	"shield_block", "hit_react", "battlecry", "ranged_aim", "death_flat"
]
const CALM_UPPER_ARM_CLIPS: Array[String] = ["idle_calm", "walk", "run"]
const SHIELD_COMBAT_CLIPS: Array[String] = [
	"idle_combat", "walk_combat", "run_combat",
	"slash_left", "slash_right", "overhead", "thrust", "shield_block"
]
const TIMESTAMPS: Array[float] = [0.0, 0.25, 0.5, 0.75, 1.0]

var _violations: Array[String] = []
var _report: Dictionary = {
	"tool": "verify_kinematics.gd",
	"rigs": {},
	"crossbow_aim": {},
	"surface_parity": {},
	"resting_jitter": {},
	"violations": [],
	"all_pass": false
}

func _init() -> void:
	call_deferred("_run_all")

func _run_all() -> void:
	await process_frame
	await physics_frame

	var rig_specs: Array[Dictionary] = [
		{
			"id": "eldar_garamov",
			"glb": "res://assets/models/characters/char_eldar_garamov.glb",
			"right": "wpn_garamov_longsword",
			"left": "wpn_kite_shield"
		},
		{
			"id": "black_banner_infantry",
			"glb": "res://assets/models/characters/char_black_banner_infantry.glb",
			"right": "wpn_garamov_longsword",
			"left": "wpn_kite_shield"
		}
	]

	for spec: Dictionary in rig_specs:
		var rid: String = str(spec["id"])
		_report["rigs"][rid] = _audit_character_rig(rid, str(spec["glb"]), str(spec["right"]), str(spec["left"]))

	_report["crossbow_aim"] = _audit_crossbow_aim()
	_report["surface_parity"]["keep_3d"] = await _audit_keep_surface_and_jitter()
	_report["surface_parity"]["battle_3d"] = await _audit_battle_surface_parity()

	# Release static template/animation caches before exit so ObjectDB reports zero leaks
	var rig_cls: GDScript = load("res://src/components/weapon_socket_rig.gd") as GDScript
	if rig_cls != null:
		rig_cls.call("clear_template_cache")
	await process_frame

	_report["violations"] = _violations
	_report["violation_count"] = _violations.size()
	_report["all_pass"] = _violations.is_empty()

	print("KINEMATICS_JSON_BEGIN")
	print(JSON.stringify(_report, "  "))
	print("KINEMATICS_JSON_END")
	quit(0 if _violations.is_empty() else 1)

func _audit_character_rig(rid: String, glb_path: String, right_wpn_id: String, left_wpn_id: String) -> Dictionary:
	var holder := Node3D.new()
	holder.name = "AuditHolder_" + rid
	root.add_child(holder)

	var rig_cls: GDScript = load("res://src/components/weapon_socket_rig.gd") as GDScript
	if rig_cls == null:
		_violations.append("%s: FAILED_LOAD_WEAPON_SOCKET_RIG" % rid)
		holder.queue_free()
		return {"pass": false}
	var rig: Node3D = rig_cls.new() as Node3D
	if rig == null:
		_violations.append("%s: FAILED_INSTANTIATE_RIG" % rid)
		holder.queue_free()
		return {"pass": false}
	holder.add_child(rig)
	var ok_char: bool = bool(rig.call("setup_character", glb_path))
	var skel: Skeleton3D = rig.get("skeleton") as Skeleton3D
	if not ok_char or skel == null:
		_violations.append("%s: FAILED_RIG_SETUP (%s)" % [rid, glb_path])
		holder.queue_free()
		return {"pass": false}
	if not bool(rig.call("has_mixamo_library")):
		_violations.append("%s: MISSING_MIXAMO_LIBRARY" % rid)
		holder.queue_free()
		return {"pass": false}

	var wd_cls: GDScript = load("res://src/resources/weapon_data.gd") as GDScript
	rig.call("equip_weapon", wd_cls.call("make_preset", right_wpn_id))
	rig.call("equip_weapon", wd_cls.call("make_preset", left_wpn_id))

	var right_mount: Node3D = rig.get("right_weapon_mount") as Node3D
	var left_mount: Node3D = rig.get("left_weapon_mount") as Node3D

	var idx_hr: int = skel.find_bone("hand.R")
	var idx_hl: int = skel.find_bone("hand.L")
	var idx_fl: int = skel.find_bone("lower_arm.L")
	var idx_ual: int = skel.find_bone("upper_arm.L")
	var idx_uar: int = skel.find_bone("upper_arm.R")
	var idx_lar: int = skel.find_bone("lower_arm.R")

	var clip_stats: Dictionary = {}
	var max_right_dist: float = 0.0
	var max_left_dist: float = 0.0
	var max_det_err: float = 0.0
	var worst_calm_arm_deg: float = 0.0
	var min_combat_shield_vert: float = 1.0
	var death_end_max_y: float = 99.0

	for clip: String in REQUIRED_CLIPS:
		var c_max_r: float = 0.0
		var c_max_l: float = 0.0
		var c_max_arm: float = 0.0
		var c_min_shield_vert: float = 1.0
		var c_min_shield_out: float = 1.0
		var c_min_blade_dot: float = 1.0

		for t_norm: float in TIMESTAMPS:
			if not bool(rig.call("sample_mixamo_pose", clip, t_norm)):
				_violations.append("%s/%s: MISSING_CLIP" % [rid, clip])
				break

			# 1. Determinant check on character & weapon transforms
			for xform_pair: Array in [
				["rig", rig.global_transform.basis],
				["right_mount", right_mount.global_transform.basis],
				["left_mount", left_mount.global_transform.basis]
			]:
				var det_err: float = absf((xform_pair[1] as Basis).determinant() - 1.0)
				max_det_err = maxf(max_det_err, det_err)
				if det_err >= 0.002:
					_violations.append("%s/%s@%.2f: BAD_DETERMINANT(%s err=%.5f)" % [rid, clip, t_norm, str(xform_pair[0]), det_err])

			# 2. World-space bone transforms: strict AGENTS.md < 0.05m right-hand grip & < 0.12m left shield
			var hand_r_w: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_hr)).origin
			var hand_l_w: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_hl)).origin
			var fore_l_w: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_fl)).origin

			var r_dist: float = hand_r_w.distance_to(right_mount.global_position)
			var l_dist: float = minf(
				hand_l_w.distance_to(left_mount.global_position),
				fore_l_w.distance_to(left_mount.global_position)
			)
			c_max_r = maxf(c_max_r, r_dist)
			c_max_l = maxf(c_max_l, l_dist)
			max_right_dist = maxf(max_right_dist, r_dist)
			max_left_dist = maxf(max_left_dist, l_dist)

			if r_dist >= 0.05:
				_violations.append("%s/%s@%.2f: RIGHT_GRIP_DIST=%.4fm >= 0.05m" % [rid, clip, t_norm, r_dist])
			if l_dist >= 0.12:
				_violations.append("%s/%s@%.2f: LEFT_SHIELD_DIST=%.4fm >= 0.12m" % [rid, clip, t_norm, l_dist])

			# 3. Sword blade forward/up validity on idle_combat AND shield_block (zero groin/leg-spearing horizontal swords!)
			var blade_dir: Vector3 = right_mount.global_transform.basis.y.normalized()
			var rig_fwd: Vector3 = rig.global_transform.basis.z.normalized()
			var want_blade: Vector3 = (Vector3.UP * 0.68 + rig_fwd * 0.73).normalized()
			var blade_dot: float = blade_dir.dot(want_blade)
			c_min_blade_dot = minf(c_min_blade_dot, blade_dot)
			if clip == "idle_combat" or clip == "shield_block":
				if blade_dot < 0.35 or blade_dir.y < 0.25:
					_violations.append("%s/%s@%.2f: SWORD_BLADE_MISALIGNED(dot=%.3f, y=%.3f, dir=%s)" % [rid, clip, t_norm, blade_dot, blade_dir.y, str(blade_dir)])

			# 4. Kite shield verticality (>0.78) & outward armored face across ALL 8 combat clips!
			if clip in SHIELD_COMBAT_CLIPS:
				var sh_up: Vector3 = left_mount.global_transform.basis.y.normalized()
				var sh_out: Vector3 = -left_mount.global_transform.basis.z.normalized()
				var sh_vert: float = absf(sh_up.dot(Vector3.UP))
				var want_out: Vector3 = rig_fwd if clip == "shield_block" else (rig_fwd * 0.72 + rig.global_transform.basis.x.normalized() * 0.69).normalized()
				var sh_out_dot: float = sh_out.dot(want_out)
				c_min_shield_vert = minf(c_min_shield_vert, sh_vert)
				c_min_shield_out = minf(c_min_shield_out, sh_out_dot)
				min_combat_shield_vert = minf(min_combat_shield_vert, sh_vert)
				if sh_vert <= 0.78:
					_violations.append("%s/%s@%.2f: SHIELD_NOT_VERTICAL(vert=%.3f <= 0.78)" % [rid, clip, t_norm, sh_vert])
				if sh_out_dot <= 0.35:
					_violations.append("%s/%s@%.2f: SHIELD_FACING_WRONG(out_dot=%.3f <= 0.35, out=%s)" % [rid, clip, t_norm, sh_out_dot, str(sh_out)])
				# Verify left hand is NOT hoisted above helmet height (1.30m) blocking the face/camera
				if clip != "shield_block" and hand_l_w.y > 1.28:
					_violations.append("%s/%s@%.2f: SHIELD_HAND_TOO_HIGH(y=%.3fm > 1.28m)" % [rid, clip, t_norm, hand_l_w.y])

			# 5. Upper-arm angle from torso -Y < 40 deg on idle_calm, walk, run
			var ua_l_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_ual)).origin
			var la_l_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_fl)).origin
			var ua_r_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_uar)).origin
			var la_r_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_lar)).origin
			var ang_l: float = rad_to_deg(acos(clampf((la_l_p - ua_l_p).normalized().dot(Vector3.DOWN), -1.0, 1.0)))
			var ang_r: float = rad_to_deg(acos(clampf((la_r_p - ua_r_p).normalized().dot(Vector3.DOWN), -1.0, 1.0)))
			var avg_ang: float = (ang_l + ang_r) * 0.5
			c_max_arm = maxf(c_max_arm, avg_ang)
			if clip in CALM_UPPER_ARM_CLIPS:
				worst_calm_arm_deg = maxf(worst_calm_arm_deg, avg_ang)
				if avg_ang >= 40.0:
					_violations.append("%s/%s@%.2f: UPPER_ARM_TPOSE_FLARE(avg=%.2fdeg >= 40deg)" % [rid, clip, t_norm, avg_ang])

			# 6. End frame (t=1.0) of death_flat: all bones grounded (< 0.55m)
			if clip == "death_flat" and is_equal_approx(t_norm, 1.0):
				var max_y: float = -99.0
				for b_i: int in range(skel.get_bone_count()):
					var bn: String = skel.get_bone_name(b_i)
					if bn == "root" or bn.contains("pole"):
						continue
					var by: float = (skel.global_transform * skel.get_bone_global_pose(b_i)).origin.y
					max_y = maxf(max_y, by)
				death_end_max_y = max_y
				if max_y >= 0.55:
					_violations.append("%s/death_flat@1.00: CORPSE_NOT_FLAT(max_bone_y=%.3fm >= 0.55m)" % [rid, max_y])

		clip_stats[clip] = {
			"max_right_grip_m": snapped(c_max_r, 0.0001),
			"max_left_shield_m": snapped(c_max_l, 0.0001),
			"max_upper_arm_deg": snapped(c_max_arm, 0.01),
			"min_shield_vert": snapped(c_min_shield_vert, 0.001),
			"min_shield_out_dot": snapped(c_min_shield_out, 0.001),
			"min_blade_dot": snapped(c_min_blade_dot, 0.001),
		}

	holder.free()
	return {
		"clips_audited": REQUIRED_CLIPS.size(),
		"max_right_grip_m": snapped(max_right_dist, 0.0001),
		"max_left_shield_m": snapped(max_left_dist, 0.0001),
		"max_det_err": snapped(max_det_err, 0.00001),
		"worst_calm_arm_deg": snapped(worst_calm_arm_deg, 0.01),
		"min_combat_shield_vert": snapped(min_combat_shield_vert, 0.001),
		"death_end_max_bone_y_m": snapped(death_end_max_y, 0.001),
		"clips": clip_stats
	}

func _audit_crossbow_aim() -> Dictionary:
	## Explicit wpn_heavy_crossbow forward-aim & two-handed shoulder-height verification on ranged_aim!
	var holder := Node3D.new()
	holder.name = "AuditHolder_Crossbow"
	root.add_child(holder)

	var rig_cls: GDScript = load("res://src/components/weapon_socket_rig.gd") as GDScript
	var wd_cls: GDScript = load("res://src/resources/weapon_data.gd") as GDScript
	var rig: Node3D = rig_cls.new() as Node3D
	holder.add_child(rig)
	rig.call("setup_character", "res://assets/models/characters/char_eldar_garamov.glb")
	rig.call("equip_weapon", wd_cls.call("make_preset", "wpn_heavy_crossbow"))

	var skel: Skeleton3D = rig.get("skeleton") as Skeleton3D
	var right_mount: Node3D = rig.get("right_weapon_mount") as Node3D
	var idx_hr: int = skel.find_bone("hand.R")
	var idx_hl: int = skel.find_bone("hand.L")
	var idx_ual: int = skel.find_bone("upper_arm.L")
	var idx_uar: int = skel.find_bone("upper_arm.R")
	var idx_fl: int = skel.find_bone("lower_arm.L")
	var idx_lar: int = skel.find_bone("lower_arm.R")

	var min_muzzle_dot: float = 1.0
	var min_hr_y: float = 9.0
	var min_hl_y: float = 9.0
	var max_grip: float = 0.0
	var max_hand_sep: float = 0.0
	var max_arm_deg: float = 0.0

	for t_norm: float in TIMESTAMPS:
		rig.call("sample_mixamo_pose", "ranged_aim", t_norm)
		var hr_w: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_hr)).origin
		var hl_w: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_hl)).origin
		var grip_d: float = hr_w.distance_to(right_mount.global_position)
		var muzzle_w: Vector3 = right_mount.global_transform.basis.y.normalized()
		var fwd_dot: float = muzzle_w.dot(Vector3.BACK) # +Z is character forward
		var hand_sep: float = hr_w.distance_to(hl_w)

		var ua_l_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_ual)).origin
		var la_l_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_fl)).origin
		var ua_r_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_uar)).origin
		var la_r_p: Vector3 = (skel.global_transform * skel.get_bone_global_pose(idx_lar)).origin
		var ang_l: float = rad_to_deg(acos(clampf((la_l_p - ua_l_p).normalized().dot(Vector3.DOWN), -1.0, 1.0)))
		var ang_r: float = rad_to_deg(acos(clampf((la_r_p - ua_r_p).normalized().dot(Vector3.DOWN), -1.0, 1.0)))
		var avg_a: float = (ang_l + ang_r) * 0.5

		min_muzzle_dot = minf(min_muzzle_dot, fwd_dot)
		min_hr_y = minf(min_hr_y, hr_w.y)
		min_hl_y = minf(min_hl_y, hl_w.y)
		max_grip = maxf(max_grip, grip_d)
		max_hand_sep = maxf(max_hand_sep, hand_sep)
		max_arm_deg = maxf(max_arm_deg, avg_a)

		if grip_d >= 0.05:
			_violations.append("CROSSBOW_AIM@%.2f: GRIP_DIST=%.4fm >= 0.05m" % [t_norm, grip_d])
		if fwd_dot <= 0.85:
			_violations.append("CROSSBOW_AIM@%.2f: MUZZLE_NOT_FORWARD(dot=%.3f <= 0.85, dir=%s)" % [t_norm, fwd_dot, str(muzzle_w)])
		if hr_w.y < 1.15 or hl_w.y < 1.15:
			_violations.append("CROSSBOW_AIM@%.2f: HANDS_TOO_LOW(hr_y=%.3f, hl_y=%.3f < 1.15m)" % [t_norm, hr_w.y, hl_w.y])
		if hand_sep > 0.45:
			_violations.append("CROSSBOW_AIM@%.2f: HANDS_NOT_TOGETHER_ON_STOCK(sep=%.3fm > 0.45m)" % [t_norm, hand_sep])
		if avg_a >= 42.0:
			_violations.append("CROSSBOW_AIM@%.2f: UPPER_ARMS_FLARED(avg=%.2fdeg >= 42deg)" % [t_norm, avg_a])

	holder.free()
	return {
		"min_muzzle_fwd_dot": snapped(min_muzzle_dot, 0.001),
		"min_hand_r_y_m": snapped(min_hr_y, 0.001),
		"min_hand_l_y_m": snapped(min_hl_y, 0.001),
		"max_grip_dist_m": snapped(max_grip, 0.0001),
		"max_hand_separation_m": snapped(max_hand_sep, 0.001),
		"max_upper_arm_deg": snapped(max_arm_deg, 0.01)
	}

func _audit_keep_surface_and_jitter() -> Dictionary:
	var keep_script: GDScript = load("res://scripts/keep_3d.gd") as GDScript
	if keep_script == null:
		_violations.append("KEEP3D: FAILED_LOAD_SCRIPT")
		return {"pass": false}
	var keep: Node3D = keep_script.new() as Node3D
	root.add_child(keep)
	keep.call("enter_keep")
	await physics_frame
	await physics_frame

	var space: PhysicsDirectSpaceState3D = keep.get_world_3d().direct_space_state
	var samples_ok: int = 0
	var max_err: float = 0.0
	var ray_misses: int = 0
	var prop_skips: int = 0
	for ix: int in range(20):
		for iz: int in range(20):
			var wx: float = lerpf(-8.0, 8.0, float(ix) / 19.0)
			var wz: float = lerpf(-11.0, 11.0, float(iz) / 19.0)
			var q := PhysicsRayQueryParameters3D.create(Vector3(wx, 0.32, wz), Vector3(wx, -1.5, wz), 1)
			var hit: Dictionary = space.intersect_ray(q)
			if hit.is_empty():
				ray_misses += 1
				continue
			var col: Object = hit.get("collider")
			if col is Node and (col as Node).name != "HallFloor":
				prop_skips += 1
				continue
			var hy: float = (hit.get("position", Vector3.ZERO) as Vector3).y
			var err: float = absf(hy - 0.0)
			max_err = maxf(max_err, err)
			samples_ok += 1
			if err >= 0.04:
				_violations.append("KEEP3D_PARITY(%.2f,%.2f): err=%.4fm >= 0.04m" % [wx, wz, err])

	var body := CharacterBody3D.new()
	body.collision_layer = 2
	body.collision_mask = 1
	var col_s := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.36
	cap.height = 1.85
	col_s.shape = cap
	col_s.position = Vector3(0.0, 0.925, 0.0)
	body.add_child(col_s)
	keep.add_child(body)
	body.global_position = Vector3(0.0, 0.05, 6.2)
	var settled_max_vel: float = 0.0
	var y_min_last20: float = 999.0
	var y_max_last20: float = -999.0
	for tick: int in range(60):
		if not body.is_on_floor():
			body.velocity.y -= 15.0 * (1.0 / 60.0)
		else:
			body.velocity.y = 0.0
		body.move_and_slide()
		await physics_frame
		if tick >= 40:
			settled_max_vel = maxf(settled_max_vel, body.velocity.length())
			y_min_last20 = minf(y_min_last20, body.global_position.y)
			y_max_last20 = maxf(y_max_last20, body.global_position.y)

	var y_jitter: float = maxf(0.0, y_max_last20 - y_min_last20)
	_report["resting_jitter"] = {
		"ticks": 60,
		"settled_max_vel_mps": snapped(settled_max_vel, 0.00001),
		"settled_y_jitter_m": snapped(y_jitter, 0.00001),
		"final_y_m": snapped(body.global_position.y, 0.0001)
	}
	if settled_max_vel >= 0.01 or y_jitter >= 0.005:
		_violations.append("RESTING_JITTER_FAIL: vel=%.5f y_jitter=%.5f" % [settled_max_vel, y_jitter])

	body.free()
	keep.call("exit_keep")
	keep.free()
	await process_frame
	return {
		"grid_points": 400,
		"floor_hits": samples_ok,
		"prop_skips": prop_skips,
		"ray_misses": ray_misses,
		"max_err_m": snapped(max_err, 0.0001)
	}

func _collect_visual_mesh_triangles(node: Node, out_tris: Array[Array]) -> void:
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.visible and mi.mesh != null and (mi.name.contains("Terrain") or mi.name.contains("Ground") or mi.name.contains("Road") or mi.name.contains("Bridge") or mi.name.contains("Floor")):
			var faces: PackedVector3Array = mi.mesh.get_faces()
			var xf: Transform3D = mi.global_transform
			for i: int in range(0, faces.size() - 2, 3):
				out_tris.append([xf * faces[i], xf * faces[i + 1], xf * faces[i + 2]])
	for c: Node in node.get_children():
		_collect_visual_mesh_triangles(c, out_tris)

func _sample_visual_tri_y(wx: float, wz: float, tris: Array[Array]) -> float:
	var best_y: float = -9999.0
	for tri: Array in tris:
		var a: Vector3 = tri[0] as Vector3
		var b: Vector3 = tri[1] as Vector3
		var c: Vector3 = tri[2] as Vector3
		var min_x: float = minf(a.x, minf(b.x, c.x))
		var max_x: float = maxf(a.x, maxf(b.x, c.x))
		if wx < min_x - 0.0001 or wx > max_x + 0.0001:
			continue
		var min_z: float = minf(a.z, minf(b.z, c.z))
		var max_z: float = maxf(a.z, maxf(b.z, c.z))
		if wz < min_z - 0.0001 or wz > max_z + 0.0001:
			continue
		var v0x: float = b.x - a.x
		var v0z: float = b.z - a.z
		var v1x: float = c.x - a.x
		var v1z: float = c.z - a.z
		var denom: float = v0x * v1z - v1x * v0z
		if absf(denom) < 1e-6:
			continue
		var px: float = wx - a.x
		var pz: float = wz - a.z
		var u: float = (px * v1z - v1x * pz) / denom
		var v: float = (v0x * pz - px * v0z) / denom
		if u >= -0.001 and v >= -0.001 and (u + v) <= 1.001:
			var y: float = a.y + u * (b.y - a.y) + v * (c.y - a.y)
			if y > best_y:
				best_y = y
	return best_y

func _audit_battle_surface_parity() -> Dictionary:
	var battle_script: GDScript = load("res://scripts/battle_3d.gd") as GDScript
	if battle_script == null:
		_violations.append("BATTLE3D: FAILED_LOAD_SCRIPT")
		return {"pass": false}
	var battle: Node3D = battle_script.new() as Node3D
	root.add_child(battle)
	battle.call("_set_arena_collision_enabled", true)
	await physics_frame
	await physics_frame

	var vis_tris: Array[Array] = []
	_collect_visual_mesh_triangles(battle, vis_tris)
	var space: PhysicsDirectSpaceState3D = battle.get_world_3d().direct_space_state
	var checked: int = 0
	var max_err: float = 0.0
	var worst_pt := Vector2.ZERO
	for ix: int in range(20):
		for iz: int in range(20):
			var wx: float = lerpf(-14.0, 14.0, float(ix) / 19.0)
			var wz: float = lerpf(12.0, 24.0, float(iz % 10) / 9.0) if iz >= 10 else lerpf(-24.0, -12.0, float(iz) / 9.0)
			var vis_y: float = _sample_visual_tri_y(wx, wz, vis_tris)
			if vis_y < -9000.0:
				vis_y = float(battle.call("sample_walkable_height", wx, wz))
			var q := PhysicsRayQueryParameters3D.create(Vector3(wx, vis_y + 12.0, wz), Vector3(wx, vis_y - 12.0, wz), 1)
			var hit: Dictionary = space.intersect_ray(q)
			if hit.is_empty():
				_violations.append("BATTLE3D_PARITY_MISS(%.2f,%.2f)" % [wx, wz])
				continue
			var hy: float = (hit.get("position", Vector3.ZERO) as Vector3).y
			var err: float = absf(hy - vis_y)
			checked += 1
			if err > max_err:
				max_err = err
				worst_pt = Vector2(wx, wz)
			if err >= 0.04:
				_violations.append("BATTLE3D_PARITY(%.2f,%.2f): hit_y=%.4f vis_y=%.4f err=%.4fm >= 0.04m" % [wx, wz, hy, vis_y, err])

	battle.call("_set_arena_collision_enabled", false)
	battle.free()
	await process_frame
	return {
		"grid_points": 400,
		"visual_triangles": vis_tris.size(),
		"checked": checked,
		"max_err_m": snapped(max_err, 0.0001),
		"worst_xz": [snapped(worst_pt.x, 0.01), snapped(worst_pt.y, 0.01)]
	}

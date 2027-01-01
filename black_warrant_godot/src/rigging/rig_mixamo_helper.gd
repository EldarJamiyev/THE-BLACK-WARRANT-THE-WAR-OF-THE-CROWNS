class_name RigMixamoHelper
extends RefCounted
## RigMixamoHelper — Cached Mixamo AnimationLibrary loader and native Godot 4.8
## AnimationNodeBlendTree (lower-body / upper-body BoneMask) builder for 28-bone combat rigs.

const MIXAMO_LIB_PATH: String = "res://assets/animations/mixamo_medieval_library.glb"
const LOOPING_MIXAMO_CLIPS: Array[String] = [
	"idle_calm", "idle_combat", "walk", "walk_combat", "run", "run_combat",
	"strafe_left", "strafe_right", "shield_block", "ranged_aim"
]
const UPPER_BODY_MASK_BONES: Array[String] = [
	"spine", "chest", "neck", "head",
	"shoulder.L", "upper_arm.L", "lower_arm.L", "hand.L", "weapon_socket_l",
	"shoulder.R", "upper_arm.R", "lower_arm.R", "hand.R", "weapon_socket_r",
	"back_socket"
]

static var _mixamo_raw_anims: Dictionary = {}
static var _mixamo_loaded: bool = false


static func clear_cache() -> void:
	_mixamo_raw_anims.clear()
	_mixamo_loaded = false


static func load_glb_instance(res_path: String) -> Node3D:
	if ResourceLoader.exists(res_path):
		var packed: PackedScene = ResourceLoader.load(res_path) as PackedScene
		if packed != null:
			var inst: Node = packed.instantiate()
			if inst is Node3D:
				return inst as Node3D
			if inst != null:
				inst.free()
	var abs_path: String = ProjectSettings.globalize_path(res_path)
	if not FileAccess.file_exists(abs_path):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	if doc.append_from_file(abs_path, state) != OK:
		return null
	var generated: Node = doc.generate_scene(state)
	if generated is Node3D:
		return generated as Node3D
	if generated != null:
		generated.free()
	return null


static func find_anim_player_recursive(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c: Node in n.get_children():
		var found: AnimationPlayer = find_anim_player_recursive(c)
		if found != null:
			return found
	return null


static func ensure_cache_loaded() -> void:
	if _mixamo_loaded:
		return
	_mixamo_loaded = true
	var lib_scene: Node3D = load_glb_instance(MIXAMO_LIB_PATH)
	if lib_scene == null:
		DebugLog.warn("RigMixamoHelper", "Mixamo animation library missing: %s" % MIXAMO_LIB_PATH)
		return
	var ap: AnimationPlayer = find_anim_player_recursive(lib_scene)
	if ap != null:
		for lib_name: StringName in ap.get_animation_library_list():
			var lib: AnimationLibrary = ap.get_animation_library(lib_name)
			if lib == null:
				continue
			for aname: StringName in lib.get_animation_list():
				var a: Animation = lib.get_animation(aname)
				if a != null:
					_mixamo_raw_anims[String(aname)] = a.duplicate(true)
	lib_scene.free()


static func attach_animation_tree(char_root: Node3D, skeleton: Skeleton3D, anim_player: AnimationPlayer) -> Dictionary:
	ensure_cache_loaded()
	if _mixamo_raw_anims.is_empty():
		return {"ok": false}
	var ap: AnimationPlayer = anim_player
	if ap == null:
		ap = AnimationPlayer.new()
		ap.name = "AnimationPlayer"
		char_root.add_child(ap)
	ap.callback_mode_process = AnimationPlayer.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
	var ap_root: Node = ap.get_node_or_null(ap.root_node)
	if ap_root == null:
		ap_root = char_root
		ap.root_node = ap.get_path_to(ap_root)
	var skel_rel: String = String(ap_root.get_path_to(skeleton))

	var mix_lib := AnimationLibrary.new()
	for clip_key: String in _mixamo_raw_anims.keys():
		var src_a: Animation = _mixamo_raw_anims[clip_key] as Animation
		if src_a == null:
			continue
		var a: Animation = src_a.duplicate(true) as Animation
		a.loop_mode = Animation.LOOP_LINEAR if (clip_key in LOOPING_MIXAMO_CLIPS) else Animation.LOOP_NONE
		for t_i: int in range(a.get_track_count()):
			var tp: String = String(a.track_get_path(t_i))
			var colon: int = tp.find(":")
			if colon >= 0:
				a.track_set_path(t_i, NodePath("%s:%s" % [skel_rel, tp.substr(colon + 1)]))
		mix_lib.add_animation(StringName(clip_key), a)

	if ap.has_animation_library(&"mixamo"):
		ap.remove_animation_library(&"mixamo")
	ap.add_animation_library(&"mixamo", mix_lib)

	var tree := AnimationTree.new()
	tree.name = "MixamoAnimTree"
	tree.callback_mode_process = AnimationTree.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
	var bt := AnimationNodeBlendTree.new()
	var lower_node := AnimationNodeAnimation.new()
	lower_node.animation = &"mixamo/idle_calm"
	bt.add_node(&"lower", lower_node, Vector2(-320, -60))
	var upper_node := AnimationNodeAnimation.new()
	upper_node.animation = &"mixamo/idle_combat"
	bt.add_node(&"upper", upper_node, Vector2(-320, 120))
	var blend_node := AnimationNodeBlend2.new()
	blend_node.filter_enabled = true
	for bname: String in UPPER_BODY_MASK_BONES:
		blend_node.set_filter_path(NodePath("%s:%s" % [skel_rel, bname]), true)
	bt.add_node(&"upper_blend", blend_node, Vector2(0, 20))
	bt.connect_node(&"upper_blend", 0, &"lower")
	bt.connect_node(&"upper_blend", 1, &"upper")
	bt.connect_node(&"output", 0, &"upper_blend")

	tree.tree_root = bt
	char_root.add_child(tree)
	tree.anim_player = tree.get_path_to(ap)
	tree.set("parameters/upper_blend/blend_amount", 0.0)
	tree.active = true
	return {
		"ok": true,
		"anim_player": ap,
		"anim_tree": tree,
		"lower_node": lower_node,
		"upper_node": upper_node,
		"blend_node": blend_node
	}


static func resolve_combat_upper_clip(phase: int, attack_dir: int, last_phase: int, last_dir: int) -> Dictionary:
	var upper: StringName = &"mixamo/idle_combat"
	var restart: bool = false
	var next_phase: int = phase
	var next_dir: int = last_dir
	match phase:
		1, 2:
			var dirs: Array[StringName] = [&"mixamo/slash_left", &"mixamo/slash_right", &"mixamo/overhead", &"mixamo/thrust"]
			upper = dirs[clampi(attack_dir, 0, 3)]
			if last_phase != phase or last_dir != attack_dir:
				restart = (phase == 1)
				next_dir = attack_dir
		3:
			upper = &"mixamo/idle_combat"
		4, 5:
			upper = &"mixamo/shield_block"
		6:
			upper = &"mixamo/hit_react"
			restart = (last_phase != 6)
		_:
			upper = &"mixamo/idle_combat"
			next_phase = 0
	return {"upper": upper, "restart": restart, "phase": next_phase, "dir": next_dir}


static func resolve_locomotion_lower_clip(sr: float, combat_active: bool) -> StringName:
	if sr > 0.65:
		return &"mixamo/run_combat" if combat_active else &"mixamo/run"
	if sr > 0.06:
		return &"mixamo/walk_combat" if combat_active else &"mixamo/walk"
	return &"mixamo/idle_combat" if combat_active else &"mixamo/idle_calm"


static func play_legacy_anim(ap: AnimationPlayer, cur_anim: StringName, anim_name: StringName, force_restart: bool) -> StringName:
	if ap == null:
		return cur_anim
	var target: String = String(anim_name)
	if not ap.has_animation(target):
		var alt: String = target.replace("-loop", "")
		if not ap.has_animation(alt):
			return cur_anim
		target = alt
	if not force_restart and cur_anim == StringName(target) and ap.is_playing():
		return cur_anim
	var anim: Animation = ap.get_animation(target)
	if anim != null and (target.ends_with("-loop") or target == "Idle" or target == "Walk" or target == "Run"):
		anim.loop_mode = Animation.LOOP_LINEAR
	ap.play(target, 0.0)
	return StringName(target)


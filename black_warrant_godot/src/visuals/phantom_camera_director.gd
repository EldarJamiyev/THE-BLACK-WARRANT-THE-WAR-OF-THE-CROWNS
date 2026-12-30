class_name PhantomCameraDirector
extends Node3D
## PhantomCameraDirector — Safe Runtime Wrapper over addons/phantom_camera.
## Drives over-the-shoulder dialogue framing, War Table -> World3D camera dives,
## and combat impact micro-dolly / FOV punches with zero-error headless fallback.

signal framing_mode_changed(mode_name: String)

const _PCAM_SCRIPT_PATH: String = "res://addons/phantom_camera/scripts/phantom_camera/phantom_camera_3d.gd"
const _HOST_SCRIPT_PATH: String = "res://addons/phantom_camera/scripts/phantom_camera_host/phantom_camera_host.gd"

var active_mode: String = "gameplay"
var addon_available: bool = false
var target_camera: Camera3D = null
var base_fov: float = 50.0
var last_blend_sec: float = 0.0
var last_target_pos: Vector3 = Vector3.ZERO
var last_cam_pos: Vector3 = Vector3.ZERO
var current_fov_offset: float = 0.0
var current_dolly_offset: float = 0.0
var punch_count: int = 0

var _pcam_host: Node = null
var _pcam_dialogue: Node3D = null
var _pcam_dive: Node3D = null
var _pcam_punch: Node3D = null
var _active_tween: Tween = null
var _punch_timer: float = 0.0
var _punch_duration: float = 0.28
var _punch_peak_fov: float = 0.0
var _punch_peak_dolly: float = 0.0
var _use_live_pcam: bool = false

func _ready() -> void:
	set_process(false)

func _exit_tree() -> void:
	shutdown(true)

func setup(host_parent: Node3D, p_camera: Camera3D) -> bool:
	target_camera = p_camera
	if target_camera != null:
		base_fov = target_camera.fov
	addon_available = ResourceLoader.exists(_PCAM_SCRIPT_PATH) and ResourceLoader.exists(_HOST_SCRIPT_PATH)
	_use_live_pcam = addon_available and (DisplayServer.get_name() != "headless") and (target_camera != null)
	if _use_live_pcam:
		_mount_live_phantom_cameras(host_parent)
	return addon_available

func _mount_live_phantom_cameras(host_parent: Node3D) -> void:
	if _pcam_host != null and is_instance_valid(_pcam_host):
		return
	var host_script: Script = load(_HOST_SCRIPT_PATH) as Script
	var pcam_script: Script = load(_PCAM_SCRIPT_PATH) as Script
	if host_script == null or pcam_script == null or target_camera == null:
		_use_live_pcam = false
		return
	var host_node: Node = Node.new()
	host_node.name = "PhantomCameraHost"
	host_node.set_script(host_script)
	host_node.set("host_layers", 0)
	host_node.process_mode = Node.PROCESS_MODE_DISABLED
	host_node.set_process(false)
	host_node.set_physics_process(false)
	target_camera.add_child(host_node)
	_pcam_host = host_node

	for spec: Array in [["PCam_DialogueOTS", 0], ["PCam_WarTableDive", 1], ["PCam_CombatPunch", 2]]:
		var pcam := Node3D.new()
		pcam.name = str(spec[0])
		pcam.set_script(pcam_script)
		host_parent.add_child(pcam)
		match int(spec[1]):
			0:
				_pcam_dialogue = pcam
			1:
				_pcam_dive = pcam
			_:
				_pcam_punch = pcam

func _set_host_active(enabled: bool) -> void:
	if _pcam_host == null or not is_instance_valid(_pcam_host):
		return
	_pcam_host.set("host_layers", 1 if enabled else 0)
	_pcam_host.process_mode = Node.PROCESS_MODE_INHERIT if enabled else Node.PROCESS_MODE_DISABLED
	_pcam_host.set_process(enabled)
	_pcam_host.set_physics_process(enabled)

func frame_dialogue_ots(speaker_pos: Vector3, listener_pos: Vector3, blend_sec: float = 0.45) -> bool:
	var to_speaker: Vector3 = speaker_pos - listener_pos
	to_speaker.y = 0.0
	if to_speaker.length_squared() < 0.001:
		to_speaker = Vector3.FORWARD
	var fwd: Vector3 = to_speaker.normalized()
	var right: Vector3 = fwd.cross(Vector3.UP).normalized()
	var desired_cam: Vector3 = listener_pos - fwd * 1.65 + right * 0.62 + Vector3(0.0, 1.68, 0.0)
	var look_at_pt: Vector3 = speaker_pos + Vector3(0.0, 1.54, 0.0)

	active_mode = "dialogue_ots"
	last_blend_sec = maxf(0.05, blend_sec)
	last_cam_pos = desired_cam
	last_target_pos = look_at_pt
	_clear_pcam_priorities()
	_set_host_active(true)
	if _pcam_dialogue != null and is_instance_valid(_pcam_dialogue):
		_pcam_dialogue.look_at_from_position(desired_cam, look_at_pt, Vector3.UP)
		_pcam_dialogue.set("priority", 25)
	framing_mode_changed.emit(active_mode)
	return true

func dive_war_table(table_pos: Vector3, duration_sec: float = 0.72) -> bool:
	var high_pos: Vector3 = table_pos + Vector3(0.0, 3.8, 1.6)
	var dive_pos: Vector3 = table_pos + Vector3(0.0, 1.65, 0.25)
	active_mode = "war_table_dive"
	last_blend_sec = maxf(0.10, duration_sec)
	last_cam_pos = dive_pos
	last_target_pos = table_pos + Vector3(0.0, 0.95, 0.0)
	_clear_pcam_priorities()
	_set_host_active(true)
	if _pcam_dive != null and is_instance_valid(_pcam_dive):
		_pcam_dive.look_at_from_position(high_pos, last_target_pos, Vector3.UP)
		_pcam_dive.set("priority", 30)
		_kill_tween()
		_active_tween = create_tween()
		_active_tween.tween_property(_pcam_dive, "global_position", dive_pos, last_blend_sec)
	elif target_camera != null and is_instance_valid(target_camera):
		target_camera.look_at_from_position(dive_pos, last_target_pos, Vector3.UP)
	framing_mode_changed.emit(active_mode)
	return true

func trigger_impact_punch(world_pos: Vector3, intensity: float = 1.0, fov_delta: float = -6.0) -> bool:
	var inten: float = clampf(intensity, 0.15, 2.0)
	_punch_duration = 0.26
	_punch_timer = _punch_duration
	_punch_peak_fov = clampf(fov_delta * inten, -14.0, 8.0)
	_punch_peak_dolly = 0.22 * inten
	current_fov_offset = _punch_peak_fov
	current_dolly_offset = _punch_peak_dolly
	last_target_pos = world_pos
	active_mode = "combat_punch"
	punch_count += 1
	if _pcam_punch != null and is_instance_valid(_pcam_punch) and target_camera != null:
		_set_host_active(true)
		var back_dir: Vector3 = (target_camera.global_position - world_pos).normalized()
		if back_dir.length_squared() < 0.01:
			back_dir = Vector3.BACK
		var punched_pos: Vector3 = target_camera.global_position - back_dir * _punch_peak_dolly
		_pcam_punch.look_at_from_position(punched_pos, world_pos, Vector3.UP)
		_pcam_punch.set("priority", 40)
	elif target_camera != null and is_instance_valid(target_camera):
		target_camera.fov = clampf(base_fov + current_fov_offset, 28.0, 95.0)
	set_process(true)
	framing_mode_changed.emit(active_mode)
	return true

func step_punch(delta: float) -> void:
	if _punch_timer <= 0.0:
		return
	_punch_timer = maxf(0.0, _punch_timer - maxf(0.0, delta))
	var k: float = _punch_timer / maxf(0.001, _punch_duration)
	var ease_k: float = k * k
	current_fov_offset = _punch_peak_fov * ease_k
	current_dolly_offset = _punch_peak_dolly * ease_k
	if target_camera != null and is_instance_valid(target_camera):
		target_camera.fov = clampf(base_fov + current_fov_offset, 28.0, 95.0)
	if _punch_timer <= 0.0:
		current_fov_offset = 0.0
		current_dolly_offset = 0.0
		set_process(false)
		release_framing()

func _process(delta: float) -> void:
	step_punch(delta)

func release_framing() -> void:
	_kill_tween()
	_set_host_active(false)
	_clear_pcam_priorities()
	_punch_timer = 0.0
	current_fov_offset = 0.0
	current_dolly_offset = 0.0
	if target_camera != null and is_instance_valid(target_camera):
		target_camera.top_level = false
		target_camera.transform = Transform3D.IDENTITY
		target_camera.fov = base_fov
	active_mode = "gameplay"
	set_process(false)
	if is_inside_tree():
		framing_mode_changed.emit(active_mode)

func _clear_pcam_priorities() -> void:
	if not is_inside_tree():
		return
	for p_var: Variant in [_pcam_dialogue, _pcam_dive, _pcam_punch]:
		if p_var != null and is_instance_valid(p_var) and (p_var as Node).is_inside_tree():
			var n: Node = p_var as Node
			if int(n.get("priority")) != 0:
				n.set("priority", 0)

func _kill_tween() -> void:
	if _active_tween != null and _active_tween.is_valid():
		_active_tween.kill()
	_active_tween = null

func is_addon_available() -> bool:
	return addon_available

func get_active_mode() -> String:
	return active_mode

func get_current_fov_offset() -> float:
	return current_fov_offset

func get_current_dolly_offset() -> float:
	return current_dolly_offset

func shutdown(from_exit_tree: bool = false) -> void:
	_kill_tween()
	_set_host_active(false)
	_punch_timer = 0.0
	current_fov_offset = 0.0
	current_dolly_offset = 0.0
	if target_camera != null and is_instance_valid(target_camera):
		target_camera.top_level = false
		target_camera.transform = Transform3D.IDENTITY
		target_camera.fov = base_fov
	active_mode = "gameplay"
	set_process(false)
	if not from_exit_tree:
		for p_var: Variant in [_pcam_dialogue, _pcam_dive, _pcam_punch, _pcam_host]:
			if p_var != null and is_instance_valid(p_var):
				var n: Node = p_var as Node
				if n.get_parent() != null and n.get_parent().is_inside_tree():
					n.get_parent().remove_child(n)
				n.queue_free()
	_pcam_dialogue = null
	_pcam_dive = null
	_pcam_punch = null
	_pcam_host = null
	target_camera = null

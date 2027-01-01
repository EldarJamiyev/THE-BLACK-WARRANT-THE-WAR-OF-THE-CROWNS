class_name PlanarWaterReflection
extends Node3D
## PlanarWaterReflection — Zero-Stall Mirror-Camera SubViewport for River & Ocean Water.
## Reflects the active Camera3D mathematically across y = water_y with orthonormal right-handed
## Basis (det == +1.0), respecting GameSettings.water_reflections (0=Off, 1=0.35x 2-frame, 2=0.50x 60Hz).

const MODE_OFF: int = 0
const MODE_LOW: int = 1
const MODE_HIGH: int = 2
const MAX_ACTIVE_DIST_M: float = 120.0

var water_y: float = 0.0
var quality_mode: int = MODE_LOW
var enabled: bool = true

var _water_mat: ShaderMaterial = null
var _viewport: SubViewport = null
var _mirror_cam: Camera3D = null
var _frame_counter: int = 0
var _last_scale: float = -1.0

static func compute_mirror_transform(cam_xf: Transform3D, plane_y: float) -> Transform3D:
	var p: Vector3 = cam_xf.origin
	var pos_m := Vector3(p.x, 2.0 * plane_y - p.y, p.z)
	var fwd: Vector3 = -cam_xf.basis.z
	var up: Vector3 = cam_xf.basis.y
	var fwd_m := Vector3(fwd.x, -fwd.y, fwd.z).normalized()
	var up_m := Vector3(up.x, -up.y, up.z).normalized()
	if fwd_m.length_squared() < 0.0001:
		fwd_m = Vector3.FORWARD
	var right_m: Vector3 = fwd_m.cross(up_m)
	if right_m.length_squared() < 0.0001:
		right_m = Vector3.RIGHT
	else:
		right_m = right_m.normalized()
	var up_ortho: Vector3 = right_m.cross(fwd_m).normalized()
	var basis_m := Basis(right_m, up_ortho, -fwd_m).orthonormalized()
	return Transform3D(basis_m, pos_m)

static func attach_to_water(parent: Node3D, water_mat: ShaderMaterial, plane_y: float, main_cam: Camera3D) -> Node3D:
	var script_res: Script = load("res://src/visuals/planar_water_reflection.gd") as Script
	var node: Node3D = script_res.new() as Node3D
	node.name = "PlanarWaterReflection"
	parent.add_child(node)
	node.call("setup", water_mat, plane_y, main_cam)
	return node

func setup(water_mat: ShaderMaterial, plane_y: float, main_cam: Camera3D) -> void:
	_water_mat = water_mat
	water_y = plane_y
	quality_mode = clampi(GameSettings.water_reflections, MODE_OFF, MODE_HIGH)
	_ensure_viewport()
	set_quality_mode(quality_mode)
	if main_cam != null:
		update_reflection(main_cam)

func _ensure_viewport() -> void:
	if _viewport != null and is_instance_valid(_viewport):
		return
	if DisplayServer.get_name() == "headless":
		return
	_viewport = SubViewport.new()
	_viewport.name = "PlanarReflSubViewport"
	_viewport.transparent_bg = false
	_viewport.use_hdr_2d = false
	_viewport.handle_input_locally = false
	_viewport.gui_disable_input = true
	_viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
	_viewport.positional_shadow_atlas_size = 0
	_viewport.msaa_3d = Viewport.MSAA_DISABLED
	_viewport.scaling_3d_scale = 1.0
	_viewport.mesh_lod_threshold = 8.0
	_mirror_cam = Camera3D.new()
	_mirror_cam.name = "PlanarMirrorCamera3D"
	# Terrain/environment layer 1 only on Medium (avoids re-rendering 360+ units/particles/props!)
	_mirror_cam.cull_mask = 1 if quality_mode == MODE_LOW else 0xFFFFF
	_mirror_cam.far = 160.0 if quality_mode == MODE_LOW else 220.0
	_viewport.add_child(_mirror_cam)
	add_child(_viewport)
	if _water_mat != null:
		_water_mat.set_shader_parameter("planar_refl_tex", _viewport.get_texture())

func set_quality_mode(mode: int) -> void:
	quality_mode = clampi(mode, MODE_OFF, MODE_HIGH)
	enabled = (quality_mode > MODE_OFF)
	if _viewport != null and is_instance_valid(_viewport):
		if not enabled:
			_viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
		else:
			var sc: float = 0.50 if quality_mode >= MODE_HIGH else 0.25
			_viewport.use_hdr_2d = false
			_viewport.msaa_3d = Viewport.MSAA_DISABLED
			_viewport.scaling_3d_scale = 1.0
			_viewport.positional_shadow_atlas_size = 0
			_viewport.mesh_lod_threshold = 2.0 if quality_mode >= MODE_HIGH else 8.0
			if _mirror_cam != null and is_instance_valid(_mirror_cam):
				_mirror_cam.cull_mask = 1 if quality_mode == MODE_LOW else 0xFFFFF
				_mirror_cam.far = 160.0 if quality_mode == MODE_LOW else 220.0
			if not is_equal_approx(sc, _last_scale):
				_last_scale = sc
				var base_sz: Vector2 = get_viewport().get_visible_rect().size if is_inside_tree() else Vector2(1280.0, 720.0)
				var tw: int = maxi(160, int(base_sz.x * sc))
				var th: int = maxi(90, int(base_sz.y * sc))
				if quality_mode == MODE_LOW:
					tw = mini(tw, 320)
					th = mini(th, 200)
				_viewport.size = Vector2i(tw, th)
	if _water_mat != null:
		_water_mat.set_shader_parameter("use_planar_reflection", enabled and (_viewport != null))

func update_reflection(main_cam: Camera3D) -> void:
	if not enabled or _viewport == null or _mirror_cam == null or main_cam == null or not is_instance_valid(main_cam):
		return
	if not is_visible_in_tree():
		_viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
		return
	var cam_dist_y: float = absf(main_cam.global_position.y - water_y)
	if cam_dist_y > MAX_ACTIVE_DIST_M or main_cam.global_position.y <= water_y + 0.05:
		_viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
		return
	_frame_counter += 1
	if quality_mode == MODE_LOW and (_frame_counter % 4) != 0:
		return
	_mirror_cam.fov = main_cam.fov
	_mirror_cam.near = main_cam.near
	_mirror_cam.far = minf(main_cam.far, 160.0 if quality_mode == MODE_LOW else 220.0)
	_mirror_cam.environment = main_cam.environment
	_mirror_cam.global_transform = compute_mirror_transform(main_cam.global_transform, water_y)
	_viewport.render_target_update_mode = SubViewport.UPDATE_ONCE

func get_mirror_camera() -> Camera3D:
	return _mirror_cam

func get_sub_viewport() -> SubViewport:
	return _viewport

func get_quality_mode() -> int:
	return quality_mode

func shutdown() -> void:
	enabled = false
	if _water_mat != null:
		_water_mat.set_shader_parameter("use_planar_reflection", false)
		_water_mat.set_shader_parameter("planar_refl_tex", null)
	if _viewport != null and is_instance_valid(_viewport):
		_viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
		if _viewport.get_parent() != null and _viewport.get_parent().is_inside_tree():
			_viewport.get_parent().remove_child(_viewport)
		_viewport.free()
	_viewport = null
	_mirror_cam = null
	_water_mat = null

func _exit_tree() -> void:
	if _water_mat != null:
		_water_mat.set_shader_parameter("use_planar_reflection", false)
	_viewport = null
	_mirror_cam = null
	_water_mat = null

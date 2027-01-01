class_name VolumetricBeamDirector
extends Node3D
## VolumetricBeamDirector — Pillar #10: Fresnel Dust-Mote Gothic God-Rays & Lantern Cones.
## Procedural open tapered ArrayMesh cones (zero primitive meshes, zero depth copy stalls).
## Optional FogVolume only when GameSettings.volumetric_mode == 2; hidden at mode == 0.

const _BEAM_SHADER := preload("res://shaders/volumetric_light_beam.gdshader")
const CONE_SEGMENTS: int = 16

var volumetric_mode: int = 1
var _beams: Array[MeshInstance3D] = []
var _fog_volume: FogVolume = null
var _shared_cone_mesh: ArrayMesh = null

func _ready() -> void:
	name = "VolumetricBeamDirector"
	add_to_group("volumetric_beam_director")
	if _shared_cone_mesh == null:
		_shared_cone_mesh = _build_open_tapered_cone_mesh(0.28, 1.0, 1.0, CONE_SEGMENTS)
	apply_from_settings()

func _build_open_tapered_cone_mesh(top_r: float, bot_r: float, length: float, segs: int) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i: int in range(segs):
		var a0: float = float(i) * TAU / float(segs)
		var a1: float = float(i + 1) * TAU / float(segs)
		var c0: float = cos(a0); var s0: float = sin(a0)
		var c1: float = cos(a1); var s1: float = sin(a1)
		var u0: float = float(i) / float(segs)
		var u1: float = float(i + 1) / float(segs)
		var p_t0 := Vector3(c0 * top_r, 0.0, s0 * top_r)
		var p_t1 := Vector3(c1 * top_r, 0.0, s1 * top_r)
		var p_b0 := Vector3(c0 * bot_r, -length, s0 * bot_r)
		var p_b1 := Vector3(c1 * bot_r, -length, s1 * bot_r)
		var n0 := Vector3(c0, 0.25, s0).normalized()
		var n1 := Vector3(c1, 0.25, s1).normalized()
		st.set_normal(n0); st.set_uv(Vector2(u0, 0.0)); st.add_vertex(p_t0)
		st.set_normal(n1); st.set_uv(Vector2(u1, 0.0)); st.add_vertex(p_t1)
		st.set_normal(n1); st.set_uv(Vector2(u1, 1.0)); st.add_vertex(p_b1)
		st.set_normal(n0); st.set_uv(Vector2(u0, 0.0)); st.add_vertex(p_t0)
		st.set_normal(n1); st.set_uv(Vector2(u1, 1.0)); st.add_vertex(p_b1)
		st.set_normal(n0); st.set_uv(Vector2(u0, 1.0)); st.add_vertex(p_b0)
	return st.commit()

func _spawn_beam(node_name: String, xform: Transform3D, color: Color, length: float, radius: float, intensity_val: float, dust_val: float) -> Node3D:
	if _shared_cone_mesh == null:
		_shared_cone_mesh = _build_open_tapered_cone_mesh(0.28, 1.0, 1.0, CONE_SEGMENTS)
	var mat := ShaderMaterial.new()
	mat.shader = _BEAM_SHADER
	mat.set_shader_parameter("beam_color", color)
	mat.set_shader_parameter("intensity", intensity_val)
	mat.set_shader_parameter("dust_amount", dust_val)
	mat.set_shader_parameter("dust_speed", 0.14)
	var mi := MeshInstance3D.new()
	mi.name = node_name
	mi.mesh = _shared_cone_mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.transform = Transform3D(xform.basis.scaled(Vector3(radius, length, radius)), xform.origin)
	mi.visible = (volumetric_mode > 0)
	add_child(mi)
	_beams.append(mi)
	return mi

func add_window_beam(xform: Transform3D, color: Color, length: float = 10.0, radius: float = 1.4) -> Node3D:
	return _spawn_beam("WindowBeam_%d" % _beams.size(), xform, color, maxf(0.5, length), maxf(0.2, radius), 0.24, 0.62)

func add_lantern_cone(xform: Transform3D, color: Color, length: float = 4.2, radius: float = 1.6) -> Node3D:
	return _spawn_beam("LanternCone_%d" % _beams.size(), xform, color, maxf(0.5, length), maxf(0.2, radius), 0.22, 0.42)

func set_volumetric_mode(mode: int) -> void:
	volumetric_mode = clampi(mode, 0, 2)
	var show_beams: bool = (volumetric_mode > 0)
	for mi: MeshInstance3D in _beams:
		if is_instance_valid(mi):
			mi.visible = show_beams
	if volumetric_mode == 2:
		if _fog_volume == null or not is_instance_valid(_fog_volume):
			_fog_volume = FogVolume.new()
			_fog_volume.name = "HallAtmosphereFogVolume"
			_fog_volume.size = Vector3(22.0, 10.0, 28.0)
			var fmat := FogMaterial.new()
			fmat.density = 0.012
			fmat.albedo = Color(0.68, 0.74, 0.84)
			fmat.emission = Color(0.014, 0.012, 0.010)
			_fog_volume.material = fmat
			add_child(_fog_volume)
		_fog_volume.visible = true
	elif _fog_volume != null and is_instance_valid(_fog_volume):
		_fog_volume.visible = false

func apply_from_settings() -> void:
	set_volumetric_mode(GameSettings.volumetric_mode)

func get_beam_count() -> int:
	return _beams.size()

func get_volumetric_mode() -> int:
	return volumetric_mode

func shutdown() -> void:
	for mi: MeshInstance3D in _beams:
		if is_instance_valid(mi):
			if mi.get_parent() != null and mi.get_parent().is_inside_tree():
				mi.get_parent().remove_child(mi)
			mi.free()
	_beams.clear()
	if _fog_volume != null and is_instance_valid(_fog_volume):
		if _fog_volume.get_parent() != null and _fog_volume.get_parent().is_inside_tree():
			_fog_volume.get_parent().remove_child(_fog_volume)
		_fog_volume.free()
	_fog_volume = null

func _exit_tree() -> void:
	_beams.clear()
	_fog_volume = null

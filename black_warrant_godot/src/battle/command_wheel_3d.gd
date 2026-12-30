class_name CommandWheel3D
extends Node3D
## CommandWheel3D — Diegetic 3D Tactical Command Wheel & Drag-Banner Formation Preview Arrow.
## Supports Squads ([1] Infantry, [2] Archers, [3] Cavalry, [4] Horse Archers), [F1]-[F8] orders,
## and antique-brass ImmediateMesh ground arrows displaying exact formation line width, ranks & facing.

signal wheel_order_issued(squad_id: int, order_id: String)
signal drag_banner_committed(squad_id: int, center: Vector3, facing: Vector3, width_m: float, ranks: int)

const SQUAD_LABELS: Dictionary = {
	0: "ALL FORCES",
	1: "INFANTRY",
	2: "ARCHERS",
	3: "CAVALRY",
	4: "HORSE ARCHERS"
}

const F_KEY_ORDERS: Dictionary = {
	1: "hold",
	2: "follow",
	3: "advance",
	4: "charge",
	5: "fall_back",
	6: "shieldwall",
	7: "loose",
	8: "wedge"
}

var is_open: bool = false
var selected_squad: int = 0
var active_order: String = "hold"
var is_dragging_banner: bool = false
var drag_start_pos: Vector3 = Vector3.ZERO
var drag_end_pos: Vector3 = Vector3.ZERO
var preview_width_m: float = 0.0
var preview_ranks: int = 1
var preview_facing: Vector3 = Vector3.FORWARD

var _arrow_mesh: ImmediateMesh = null
var _arrow_mi: MeshInstance3D = null

func _ready() -> void:
	_init_preview_mesh()

func _init_preview_mesh() -> void:
	if _arrow_mesh != null:
		return
	_arrow_mesh = ImmediateMesh.new()
	_arrow_mi = MeshInstance3D.new()
	_arrow_mi.name = "FormationDragBannerPreview3D"
	_arrow_mi.mesh = _arrow_mesh
	_arrow_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.84, 0.68, 0.30, 0.78)
	mat.metallic = 0.62
	mat.roughness = 0.42
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_arrow_mi.material_override = mat
	add_child(_arrow_mi)

func open_wheel() -> void:
	is_open = true

func close_wheel() -> void:
	is_open = false

func select_squad(squad_id: int) -> int:
	selected_squad = clampi(squad_id, 0, 4)
	return selected_squad

func get_squad_label(squad_id: int = -1) -> String:
	var sid: int = selected_squad if squad_id < 0 else clampi(squad_id, 0, 4)
	return str(SQUAD_LABELS.get(sid, "ALL FORCES"))

func trigger_fkey_order(f_num: int) -> String:
	if not F_KEY_ORDERS.has(f_num):
		return ""
	active_order = str(F_KEY_ORDERS[f_num])
	wheel_order_issued.emit(selected_squad, active_order)
	return active_order

func begin_drag_banner(start_world_pos: Vector3) -> void:
	_init_preview_mesh()
	is_dragging_banner = true
	drag_start_pos = start_world_pos
	drag_end_pos = start_world_pos + Vector3(6.0, 0.0, 0.0)
	_rebuild_preview(12)

func update_drag_banner(end_world_pos: Vector3, unit_count: int = 12) -> Dictionary:
	if not is_dragging_banner:
		begin_drag_banner(end_world_pos)
	drag_end_pos = end_world_pos
	_rebuild_preview(maxi(1, unit_count))
	return get_preview_metrics()

func commit_drag_banner() -> Dictionary:
	is_dragging_banner = false
	var metrics: Dictionary = get_preview_metrics()
	if _arrow_mesh != null:
		_arrow_mesh.clear_surfaces()
	drag_banner_committed.emit(
		selected_squad,
		metrics["center"] as Vector3,
		metrics["facing"] as Vector3,
		float(metrics["width_m"]),
		int(metrics["ranks"])
	)
	return metrics

func cancel_drag_banner() -> void:
	is_dragging_banner = false
	if _arrow_mesh != null:
		_arrow_mesh.clear_surfaces()

func get_preview_metrics() -> Dictionary:
	var span: Vector3 = drag_end_pos - drag_start_pos
	span.y = 0.0
	var width_m: float = maxf(2.0, span.length())
	var center: Vector3 = (drag_start_pos + drag_end_pos) * 0.5
	var facing: Vector3 = Vector3(-span.z, 0.0, span.x).normalized() if span.length_squared() > 0.04 else Vector3.FORWARD
	return {
		"squad_id": selected_squad,
		"center": center,
		"facing": facing,
		"width_m": width_m,
		"ranks": preview_ranks,
		"dragging": is_dragging_banner
	}

func _rebuild_preview(unit_count: int) -> void:
	if _arrow_mesh == null:
		return
	_arrow_mesh.clear_surfaces()
	var span: Vector3 = drag_end_pos - drag_start_pos
	span.y = 0.0
	preview_width_m = maxf(2.0, span.length())
	var cols: int = maxi(1, int(floorf(preview_width_m / 1.45)))
	preview_ranks = maxi(1, int(ceilf(float(unit_count) / float(cols))))
	var right: Vector3 = span.normalized() if span.length_squared() > 0.04 else Vector3.RIGHT
	preview_facing = Vector3(-right.z, 0.0, right.x).normalized()
	var center: Vector3 = (drag_start_pos + drag_end_pos) * 0.5 + Vector3(0.0, 0.14, 0.0)
	var depth_m: float = float(preview_ranks) * 1.25
	var half_w: float = preview_width_m * 0.5

	_arrow_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	# Formation footprint bar (width x ranks depth)
	var fl: Vector3 = center - right * half_w
	var fr: Vector3 = center + right * half_w
	var bl: Vector3 = fl - preview_facing * depth_m
	var br: Vector3 = fr - preview_facing * depth_m
	_arrow_mesh.surface_add_vertex(fl); _arrow_mesh.surface_add_vertex(fr); _arrow_mesh.surface_add_vertex(br)
	_arrow_mesh.surface_add_vertex(fl); _arrow_mesh.surface_add_vertex(br); _arrow_mesh.surface_add_vertex(bl)

	# Forward facing antique-brass chevron arrow head
	var tip: Vector3 = center + preview_facing * 2.4
	var al: Vector3 = center - right * 1.25 + preview_facing * 0.45
	var ar: Vector3 = center + right * 1.25 + preview_facing * 0.45
	_arrow_mesh.surface_add_vertex(al); _arrow_mesh.surface_add_vertex(ar); _arrow_mesh.surface_add_vertex(tip)
	_arrow_mesh.surface_end()

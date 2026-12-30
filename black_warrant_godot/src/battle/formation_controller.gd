class_name FormationController
extends RefCounted
## FormationController — Multi-squad (1:Infantry, 2:Archers, 3:Cavalry, 4:Horse Archers) tactical formation
## solver supporting Line, Shieldwall, Loose, Circle, Square & Wedge + active orders (Hold, Follow, Advance,
## Charge, Fall Back, Fire/Hold Fire, Mount/Dismount) and drag-line anchor placement.

const FORMATIONS: Array[String] = ["line", "shieldwall", "loose", "circle", "square", "wedge"]
const ORDERS: Array[String] = ["hold", "follow", "advance", "charge", "fall_back"]

var group_formations: Dictionary = {
	1: "shieldwall",
	2: "loose",
	3: "wedge",
	4: "loose"
}
var group_orders: Dictionary = {
	1: "advance",
	2: "hold",
	3: "hold",
	4: "hold"
}
var group_fire_at_will: Dictionary = { 1: true, 2: true, 3: true, 4: true }
var group_mounted: Dictionary = { 1: false, 2: false, 3: true, 4: true }
var group_braced: Dictionary = { 1: true, 2: false, 3: false, 4: false }
var group_anchors: Dictionary = {}
var group_facings: Dictionary = { 1: Vector3.FORWARD, 2: Vector3.FORWARD, 3: Vector3.FORWARD, 4: Vector3.FORWARD }

func set_formation(group_id: int, formation: String) -> void:
	var f: String = formation.to_lower()
	if not FORMATIONS.has(f):
		return
	if group_id == 0:
		for g: int in [1, 2, 3, 4]:
			group_formations[g] = f
	else:
		group_formations[clampi(group_id, 1, 4)] = f

func set_order(group_id: int, order: String) -> void:
	var o: String = order.to_lower()
	if not ORDERS.has(o):
		return
	if group_id == 0:
		for g: int in [1, 2, 3, 4]:
			group_orders[g] = o
	else:
		group_orders[clampi(group_id, 1, 4)] = o

func set_fire_at_will(group_id: int, enabled: bool) -> void:
	if group_id == 0:
		for g: int in [1, 2, 3, 4]:
			group_fire_at_will[g] = enabled
	else:
		group_fire_at_will[clampi(group_id, 1, 4)] = enabled

func set_mounted_order(group_id: int, mounted: bool) -> void:
	if group_id == 0:
		for g: int in [1, 2, 3, 4]:
			group_mounted[g] = mounted
	else:
		group_mounted[clampi(group_id, 1, 4)] = mounted

func set_braced_posture(group_id: int, braced: bool) -> void:
	if group_id == 0:
		for g: int in [1, 2, 3, 4]:
			group_braced[g] = braced
	else:
		group_braced[clampi(group_id, 1, 4)] = braced

func is_group_braced_against_cavalry(group_id: int) -> bool:
	var g: int = clampi(group_id, 1, 4)
	return bool(group_braced.get(g, false)) or str(group_formations.get(g, "line")) == "shieldwall"

func set_drag_line_anchor(group_id: int, start_pos: Vector3, end_pos: Vector3) -> void:
	var center: Vector3 = (start_pos + end_pos) * 0.5
	var span: Vector3 = end_pos - start_pos
	span.y = 0.0
	var facing: Vector3 = Vector3(-span.z, 0.0, span.x).normalized() if span.length_squared() > 0.25 else Vector3.FORWARD
	if group_id == 0:
		for g: int in [1, 2, 3, 4]:
			group_anchors[g] = center + Vector3(0.0, 0.0, float(g - 1) * 3.2)
			group_facings[g] = facing
	else:
		var g_clamped: int = clampi(group_id, 1, 4)
		group_anchors[g_clamped] = center
		group_facings[g_clamped] = facing

static func compute_slot_offset(formation: String, index: int, total: int, spacing: float = 1.45) -> Vector3:
	if total <= 1:
		return Vector3.ZERO
	var f: String = formation.to_lower()
	match f:
		"shieldwall":
			var cols: int = maxi(4, int(ceilf(sqrt(float(total) * 2.4))))
			var row: int = index / cols
			var col: int = index % cols
			var row_w: float = float(mini(cols, total - row * cols) - 1) * (spacing * 0.78)
			return Vector3(float(col) * spacing * 0.78 - row_w * 0.5, 0.0, float(row) * spacing * 0.85)
		"loose":
			var cols_l: int = maxi(4, int(ceilf(sqrt(float(total) * 2.0))))
			var row_l: int = index / cols_l
			var col_l: int = index % cols_l
			var row_wl: float = float(mini(cols_l, total - row_l * cols_l) - 1) * (spacing * 1.65)
			return Vector3(float(col_l) * spacing * 1.65 - row_wl * 0.5, 0.0, float(row_l) * spacing * 1.60)
		"circle":
			var ring: int = 0 if index < maxi(8, total / 2) else 1
			var ring_cnt: int = maxi(1, (maxi(8, total / 2) if ring == 0 else total - maxi(8, total / 2)))
			var idx_in_ring: int = index if ring == 0 else (index - maxi(8, total / 2))
			var radius: float = maxf(2.4, (float(ring_cnt) * spacing * 0.88) / TAU) + float(ring) * 1.4
			var ang: float = float(idx_in_ring) * TAU / float(ring_cnt)
			return Vector3(cos(ang) * radius, 0.0, sin(ang) * radius)
		"square":
			var side: int = maxi(2, int(ceilf(sqrt(float(total)))))
			var r_s: int = index / side
			var c_s: int = index % side
			var half: float = float(side - 1) * 0.5 * spacing * 0.92
			return Vector3(float(c_s) * spacing * 0.92 - half, 0.0, float(r_s) * spacing * 0.92 - half)
		"wedge":
			var r_w: int = 0
			var acc: int = 0
			while acc + (r_w + 1) <= index:
				acc += (r_w + 1)
				r_w += 1
			var pos_in_row: int = index - acc
			var x_w: float = (float(pos_in_row) - float(r_w) * 0.5) * spacing * 1.15
			return Vector3(x_w, 0.0, float(r_w) * spacing * 1.25)
		_: # "line"
			var cols_n: int = maxi(5, int(ceilf(sqrt(float(total) * 3.0))))
			var row_n: int = index / cols_n
			var col_n: int = index % cols_n
			var row_wn: float = float(mini(cols_n, total - row_n * cols_n) - 1) * spacing
			return Vector3(float(col_n) * spacing - row_wn * 0.5, 0.0, float(row_n) * spacing * 1.05)

func compute_world_slot(group_id: int, index: int, total: int, enemy_centroid: Vector3, commander_pos: Vector3) -> Vector3:
	var g: int = clampi(group_id, 1, 4)
	var form: String = str(group_formations.get(g, "line"))
	var order: String = str(group_orders.get(g, "advance"))
	var anchor: Vector3 = group_anchors.get(g, commander_pos) as Vector3
	var facing: Vector3 = group_facings.get(g, Vector3.FORWARD) as Vector3
	if order == "follow":
		anchor = commander_pos + Vector3(0.0, 0.0, 3.2)
	elif order == "advance":
		var to_e: Vector3 = enemy_centroid - anchor
		to_e.y = 0.0
		if to_e.length() > 4.2:
			anchor = anchor + to_e.normalized() * minf(to_e.length() - 3.6, 8.0)
			facing = to_e.normalized()
	elif order == "fall_back":
		var away: Vector3 = anchor - enemy_centroid
		away.y = 0.0
		if away.length_squared() > 0.01:
			anchor = anchor + away.normalized() * 6.0
	var local_off: Vector3 = compute_slot_offset(form, index, total)
	var yaw: float = atan2(-facing.x, -facing.z)
	return anchor + Basis(Vector3.UP, yaw) * local_off

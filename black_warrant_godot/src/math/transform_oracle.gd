class_name TransformOracle
extends RefCounted
## TransformOracle — Centralized Orthonormal 3D Basis & Quaternion Math Oracle for The Black Warrant.
## Eliminates trial-and-error Euler angle guessing across weapon sockets, shields, saddles,
## terrain-normal alignment, and cameras.

static func is_finite_vec3(v: Vector3) -> bool:
	return is_finite(v.x) and is_finite(v.y) and is_finite(v.z)

static func is_valid_orthonormal_basis(b: Basis, tol: float = 0.002) -> bool:
	if not (is_finite_vec3(b.x) and is_finite_vec3(b.y) and is_finite_vec3(b.z)):
		return false
	if absf(b.determinant() - 1.0) >= tol:
		return false
	if absf(b.x.length() - 1.0) >= tol or absf(b.y.length() - 1.0) >= tol or absf(b.z.length() - 1.0) >= tol:
		return false
	return absf(b.x.dot(b.y)) < tol and absf(b.y.dot(b.z)) < tol and absf(b.z.dot(b.x)) < tol

static func basis_from_forward_up(forward_dir: Vector3, up_hint: Vector3 = Vector3.UP) -> Basis:
	## Constructs a strictly right-handed (det == +1) orthonormal Basis where -Z points along forward_dir.
	var f: Vector3 = forward_dir.normalized() if forward_dir.length_squared() > 1e-6 else Vector3.FORWARD
	var u_ref: Vector3 = up_hint.normalized() if up_hint.length_squared() > 1e-6 else Vector3.UP
	if absf(f.dot(u_ref)) > 0.995:
		u_ref = Vector3.RIGHT if absf(f.x) < 0.9 else Vector3.BACK
	var z_axis: Vector3 = -f
	var x_axis: Vector3 = u_ref.cross(z_axis).normalized()
	var y_axis: Vector3 = z_axis.cross(x_axis).normalized()
	var out: Basis = Basis(x_axis, y_axis, z_axis).orthonormalized()
	assert(is_valid_orthonormal_basis(out), "TransformOracle: generated non-orthonormal basis")
	return out

static func basis_from_surface_normal(surface_normal: Vector3, forward_hint: Vector3 = Vector3.FORWARD) -> Basis:
	## Aligns +Y strictly to surface_normal with +X/-Z orthogonalized along forward_hint (det == +1).
	var y_axis: Vector3 = surface_normal.normalized() if surface_normal.length_squared() > 1e-6 else Vector3.UP
	var fwd: Vector3 = forward_hint.normalized() if forward_hint.length_squared() > 1e-6 else Vector3.FORWARD
	if absf(y_axis.dot(fwd)) > 0.995:
		fwd = Vector3.RIGHT if absf(y_axis.x) < 0.9 else Vector3.BACK
	var x_axis: Vector3 = fwd.cross(y_axis).normalized()
	var z_axis: Vector3 = x_axis.cross(y_axis).normalized()
	var out: Basis = Basis(x_axis, y_axis, z_axis).orthonormalized()
	assert(is_valid_orthonormal_basis(out), "TransformOracle: invalid surface-aligned basis")
	return out

static func shortest_arc_slerp(from_q: Quaternion, to_q: Quaternion, weight: float) -> Quaternion:
	## Shortest-arc quaternion slerp avoiding 360-degree double-cover flips.
	var a: Quaternion = from_q.normalized()
	var b: Quaternion = to_q.normalized()
	if a.dot(b) < 0.0:
		b = -b
	return a.slerp(b, clampf(weight, 0.0, 1.0)).normalized()

static func slerp_basis(from_b: Basis, to_b: Basis, weight: float) -> Basis:
	var q0: Quaternion = from_b.orthonormalized().get_rotation_quaternion()
	var q1: Quaternion = to_b.orthonormalized().get_rotation_quaternion()
	return Basis(shortest_arc_slerp(q0, q1, weight)).orthonormalized()

class_name TrackStampPool
extends Node3D
## TrackStampPool — Zero-Allocation 64-Decal Ring Buffer for Pressed Hoof & Boot Tracks.
## Generates crisp procedural albedo + recessed rim normal + ORM textures once at init and stamps
## them onto snow/mud/dirt terrain as Mortuus gallops and troops march (0 orphans on teardown).

const POOL_SIZE: int = 64
const DEFAULT_FADE_SEC: float = 18.0

var _decals: Array[Decal] = []
var _ages: PackedFloat32Array = PackedFloat32Array()
var _active_flags: PackedByteArray = PackedByteArray()
var _cursor: int = 0
var _total_stamped: int = 0
var _active_count: int = 0

var _hoof_albedo: ImageTexture = null
var _hoof_normal: ImageTexture = null
var _hoof_orm: ImageTexture = null
var _boot_albedo: ImageTexture = null
var _boot_normal: ImageTexture = null
var _boot_orm: ImageTexture = null

func _ready() -> void:
	_init_textures()
	_allocate_pool(POOL_SIZE)

func ensure_ready() -> void:
	if _hoof_albedo == null:
		_init_textures()
	if _decals.is_empty():
		_allocate_pool(POOL_SIZE)

func _init_textures() -> void:
	var hoof_maps: Dictionary = _generate_print_textures(false)
	_hoof_albedo = hoof_maps["albedo"] as ImageTexture
	_hoof_normal = hoof_maps["normal"] as ImageTexture
	_hoof_orm = hoof_maps["orm"] as ImageTexture

	var boot_maps: Dictionary = _generate_print_textures(true)
	_boot_albedo = boot_maps["albedo"] as ImageTexture
	_boot_normal = boot_maps["normal"] as ImageTexture
	_boot_orm = boot_maps["orm"] as ImageTexture

func _generate_print_textures(is_boot: bool) -> Dictionary:
	const SZ: int = 32
	var heights := PackedFloat32Array()
	heights.resize(SZ * SZ)
	var alb: Image = Image.create(SZ, SZ, false, Image.FORMAT_RGBA8)
	var nrm: Image = Image.create(SZ, SZ, false, Image.FORMAT_RGB8)
	var orm: Image = Image.create(SZ, SZ, false, Image.FORMAT_RGB8)

	for y: int in range(SZ):
		for x: int in range(SZ):
			var u: float = (float(x) / float(SZ - 1)) * 2.0 - 1.0
			var v: float = (float(y) / float(SZ - 1)) * 2.0 - 1.0
			var h: float = 0.5
			var alpha: float = 0.0
			if is_boot:
				# Iron-studded medieval boot sole + separate heel
				var sole: float = pow(u / 0.42, 2.0) + pow((v + 0.16) / 0.44, 2.0)
				var heel: float = pow(u / 0.34, 2.0) + pow((v - 0.52) / 0.24, 2.0)
				var inside: bool = sole < 1.0 or heel < 1.0
				if inside:
					var edge: float = minf(sole, heel)
					h = lerpf(0.18, 0.38, clampf(edge, 0.0, 1.0))
					alpha = smoothstep(1.0, 0.65, edge) * 0.72
				elif sole < 1.25 or heel < 1.25:
					h = 0.68 # Raised displaced snow/mud rim!
			else:
				# U-shaped horseshoe print with central frog depression
				var r: float = Vector2(u, v * 0.92).length()
				var outer: float = smoothstep(0.84, 0.58, r)
				var inner_cut: float = smoothstep(0.32, 0.48, r)
				var open_heel: float = 1.0 if v < 0.38 else smoothstep(0.65, 0.32, absf(u))
				var groove: float = outer * inner_cut * open_heel
				if groove > 0.05:
					h = lerpf(0.5, 0.14, groove)
					alpha = groove * 0.78
				elif r >= 0.78 and r <= 0.96 and v < 0.48:
					h = 0.72 # Pressed rim lip catching raking sunlight
			heights[y * SZ + x] = h
			alb.set_pixel(x, y, Color(0.16, 0.15, 0.17, alpha))
			orm.set_pixel(x, y, Color(lerpf(1.0, 0.45, alpha), lerpf(0.86, 0.38, alpha), 0.0))

	# Finite-difference tangent-space normal map from recessed print heightfield
	for y2: int in range(SZ):
		for x2: int in range(SZ):
			var hl: float = heights[y2 * SZ + maxi(0, x2 - 1)]
			var hr: float = heights[y2 * SZ + mini(SZ - 1, x2 + 1)]
			var hu: float = heights[maxi(0, y2 - 1) * SZ + x2]
			var hd: float = heights[mini(SZ - 1, y2 + 1) * SZ + x2]
			var nv := Vector3((hl - hr) * 2.8, (hu - hd) * 2.8, 1.0).normalized()
			nrm.set_pixel(x2, y2, Color(nv.x * 0.5 + 0.5, nv.y * 0.5 + 0.5, nv.z * 0.5 + 0.5))

	return {
		"albedo": ImageTexture.create_from_image(alb),
		"normal": ImageTexture.create_from_image(nrm),
		"orm": ImageTexture.create_from_image(orm)
	}

func _allocate_pool(count: int) -> void:
	_ages.resize(count)
	_active_flags.resize(count)
	for i: int in range(count):
		var dec := Decal.new()
		dec.name = "TrackDecal_%d" % i
		dec.visible = false
		dec.size = Vector3(0.32, 0.65, 0.36)
		dec.normal_fade = 0.45
		dec.distance_fade_enabled = true
		dec.distance_fade_begin = 28.0
		dec.distance_fade_length = 12.0
		add_child(dec)
		_decals.append(dec)
		_ages[i] = 0.0
		_active_flags[i] = 0

func _acquire_slot() -> int:
	ensure_ready()
	var idx: int = _cursor % _decals.size()
	_cursor = (_cursor + 1) % _decals.size()
	if _active_flags[idx] == 0:
		_active_flags[idx] = 1
		_active_count += 1
	_ages[idx] = 0.0
	_total_stamped += 1
	return idx

func _surface_tint(surface_kind: String) -> Color:
	match surface_kind.to_lower():
		"snow": return Color(0.54, 0.62, 0.74, 0.85)
		"mud": return Color(0.24, 0.19, 0.15, 0.90)
		_: return Color(0.30, 0.25, 0.20, 0.78)

func stamp_hoof(world_pos: Vector3, forward_dir: Vector3, surface_kind: String = "snow") -> int:
	var idx: int = _acquire_slot()
	var dec: Decal = _decals[idx]
	dec.texture_albedo = _hoof_albedo
	dec.texture_normal = _hoof_normal
	dec.texture_orm = _hoof_orm
	dec.modulate = _surface_tint(surface_kind)
	dec.size = Vector3(0.28, 0.65, 0.30)
	dec.albedo_mix = 0.65
	dec.position = world_pos + Vector3(0.0, 0.08, 0.0)
	var fwd: Vector3 = Vector3(forward_dir.x, 0.0, forward_dir.z)
	if fwd.length_squared() > 0.0001:
		dec.rotation.y = atan2(-fwd.x, -fwd.z)
	dec.visible = true
	return idx

func stamp_boot(world_pos: Vector3, forward_dir: Vector3, left_foot: bool, surface_kind: String = "snow") -> int:
	var idx: int = _acquire_slot()
	var dec: Decal = _decals[idx]
	dec.texture_albedo = _boot_albedo
	dec.texture_normal = _boot_normal
	dec.texture_orm = _boot_orm
	dec.modulate = _surface_tint(surface_kind)
	dec.size = Vector3(0.20, 0.65, 0.34)
	dec.albedo_mix = 0.58
	var fwd: Vector3 = Vector3(forward_dir.x, 0.0, forward_dir.z)
	fwd = fwd.normalized() if fwd.length_squared() > 0.0001 else Vector3.FORWARD
	var right: Vector3 = Vector3(-fwd.z, 0.0, fwd.x)
	dec.position = world_pos + right * (-0.12 if left_foot else 0.12) + Vector3(0.0, 0.08, 0.0)
	dec.rotation.y = atan2(-fwd.x, -fwd.z)
	dec.visible = true
	return idx

func step_fade(delta: float, max_life_sec: float = DEFAULT_FADE_SEC) -> void:
	var dt: float = maxf(0.0, delta)
	for i: int in range(_decals.size()):
		if _active_flags[i] == 0:
			continue
		var age: float = _ages[i] + dt
		_ages[i] = age
		if age >= max_life_sec:
			_decals[i].visible = false
			_active_flags[i] = 0
			_active_count = maxi(0, _active_count - 1)
		elif age > max_life_sec * 0.65:
			var fade: float = clampf(1.0 - (age - max_life_sec * 0.65) / (max_life_sec * 0.35), 0.0, 1.0)
			var m: Color = _decals[i].modulate
			m.a = fade * 0.85
			_decals[i].modulate = m

func get_pool_capacity() -> int:
	return _decals.size()

func get_active_count() -> int:
	return _active_count

func get_total_stamped() -> int:
	return _total_stamped

func clear_all() -> void:
	for i: int in range(_decals.size()):
		if is_instance_valid(_decals[i]):
			_decals[i].visible = false
		_ages[i] = 0.0
		_active_flags[i] = 0
	_active_count = 0

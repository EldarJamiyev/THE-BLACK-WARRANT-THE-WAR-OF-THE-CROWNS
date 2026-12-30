class_name DestructibleFortification
extends RefCounted
## DestructibleFortification — Zero-Primitive Procedural ArrayMesh Fortification & Siege Engine Builders.
## Produces beveled stone curtain walls w/ crenelated merlons, arched timber-iron gatehouses,
## walkable rubble breaches, pre-fractured collapse chunks (2.0s physics sleep), Battering Ram,
## Siege Tower w/ hinged drawbridge, climbable Ladders, faceted boulders, and soft radial dust plumes.

const CHUNK_SLEEP_DELAY_SEC: float = 2.0
const SIEGE_TREBUCHET_GLB: String = "res://assets_3d/siege/siege_trebuchet.glb"
const SIEGE_RAM_GLB: String = "res://assets_3d/siege/siege_battering_ram.glb"
const SIEGE_TOWER_GLB: String = "res://assets_3d/siege/siege_tower.glb"

static func load_sculpted_siege_glb(glb_path: String) -> Node3D:
	## Loads imported sculpted PBR siege engine GLB via ResourceLoader (never GLTFDocument.new()).
	if not ResourceLoader.exists(glb_path):
		return null
	var res: Resource = ResourceLoader.load(glb_path)
	if not (res is PackedScene):
		return null
	var inst: Node = (res as PackedScene).instantiate()
	if not (inst is Node3D):
		if inst != null:
			inst.free()
		return null
	var n3: Node3D = inst as Node3D
	var stack: Array[Node] = [n3]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is GeometryInstance3D:
			(cur as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		for ch: Node in cur.get_children():
			stack.append(ch)
	return n3

static func create_burning_oil_fx(pos: Vector3) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.name = "GatehouseOilCascadeFX"
	gp.position = pos
	gp.amount = 32
	gp.lifetime = 0.85
	gp.one_shot = true
	gp.explosiveness = 0.82
	gp.emitting = false
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(2.4, 0.25, 0.55)
	pm.direction = Vector3(0.0, -1.0, 0.35)
	pm.spread = 32.0
	pm.initial_velocity_min = 1.6
	pm.initial_velocity_max = 3.8
	pm.gravity = Vector3(0.0, -11.5, 0.0)
	pm.scale_min = 0.35
	pm.scale_max = 0.72
	gp.process_material = pm
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	grad.colors = PackedColorArray([Color(0.95, 0.48, 0.14, 0.82), Color(0.28, 0.16, 0.10, 0.58), Color(0.12, 0.08, 0.06, 0.0)])
	var tex := GradientTexture2D.new()
	tex.gradient = grad
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(0.5, 0.0)
	tex.width = 32
	tex.height = 32
	var qm := QuadMesh.new()
	qm.size = Vector2(0.55, 0.75)
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	qm.material = mat
	gp.draw_pass_1 = qm
	gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return gp

static func trigger_phantom_punch(host: Node, intensity: float, kind: String = "impact") -> bool:
	## Safely notifies PhantomCameraDirector when present in scene tree (0 errors headless).
	if host == null or not host.is_inside_tree():
		return false
	var tree: SceneTree = host.get_tree()
	if tree == null:
		return false
	var directors: Array[Node] = tree.get_nodes_in_group(&"phantom_camera_director")
	for d: Node in directors:
		if is_instance_valid(d):
			if d.has_method("trigger_impact_punch"):
				d.call("trigger_impact_punch", intensity, kind)
				return true
			if d.has_method("pulse_fov"):
				d.call("pulse_fov", intensity)
				return true
	return false

static func compute_boulder_shockwave(impact_pos: Vector3, radius: float, force: float, bodies: Array[Node3D]) -> Dictionary:
	## Computes radial shockwave impulses & stagger count on nearby defenders/rigid chunks.
	var r: float = maxf(0.5, radius)
	var affected: int = 0
	for n: Node3D in bodies:
		if n == null or not is_instance_valid(n):
			continue
		var diff: Vector3 = n.global_position - impact_pos
		var d: float = diff.length()
		if d > r:
			continue
		var falloff: float = clampf(1.0 - (d / r), 0.1, 1.0)
		var dir_n: Vector3 = diff.normalized() if d > 0.01 else Vector3.UP
		var impulse: Vector3 = (dir_n + Vector3(0.0, 0.45, 0.0)).normalized() * (force * falloff)
		if n is RigidBody3D and not (n as RigidBody3D).freeze:
			(n as RigidBody3D).apply_central_impulse(impulse)
		affected += 1
	return {
		"impact_pos": impact_pos,
		"radius": r,
		"force": force,
		"affected_count": affected,
		"scorch_decal": true
	}

static func append_beveled_block(st: SurfaceTool, size: Vector3, xf: Transform3D, bevel_top: float = 0.94) -> void:
	var hx: float = size.x * 0.5
	var hy: float = size.y * 0.5
	var hz: float = size.z * 0.5
	var tx: float = hx * bevel_top
	var tz: float = hz * bevel_top
	var c: Array[Vector3] = [
		xf * Vector3(-hx, -hy, -hz), xf * Vector3(hx, -hy, -hz),
		xf * Vector3(hx, -hy, hz), xf * Vector3(-hx, -hy, hz),
		xf * Vector3(-tx, hy, -tz), xf * Vector3(tx, hy, -tz),
		xf * Vector3(tx, hy, tz), xf * Vector3(-tx, hy, tz)
	]
	for q: Array in [[4, 5, 6, 7], [3, 2, 1, 0], [0, 1, 5, 4], [2, 3, 7, 6], [3, 0, 4, 7], [1, 2, 6, 5]]:
		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(c[int(q[0])])
		st.set_uv(Vector2(1.0, 0.0)); st.add_vertex(c[int(q[1])])
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(c[int(q[2])])
		st.set_uv(Vector2(0.0, 0.0)); st.add_vertex(c[int(q[0])])
		st.set_uv(Vector2(1.0, 1.0)); st.add_vertex(c[int(q[2])])
		st.set_uv(Vector2(0.0, 1.0)); st.add_vertex(c[int(q[3])])

static func build_curtain_wall_mesh(size: Vector3, with_merlons: bool = true) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	append_beveled_block(st, size, Transform3D.IDENTITY, 0.96)
	# Stepped plinth base along curtain wall foot
	append_beveled_block(st, Vector3(size.x + 0.35, 1.15, size.z + 0.55), Transform3D(Basis.IDENTITY, Vector3(0.0, -size.y * 0.5 + 0.57, 0.0)), 0.90)
	if with_merlons:
		var m_cnt: int = maxi(2, int(floorf(size.x / 2.2)))
		var step_x: float = size.x / float(m_cnt)
		for i: int in range(m_cnt):
			var mx: float = -size.x * 0.5 + (float(i) + 0.5) * step_x
			append_beveled_block(st, Vector3(step_x * 0.52, 1.25, size.z * 0.92), Transform3D(Basis.IDENTITY, Vector3(mx, size.y * 0.5 + 0.62, 0.0)), 0.88)
	st.generate_normals()
	return st.commit()

static func build_gate_doors_mesh(size: Vector3) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var leaf_w: float = size.x * 0.48
	for side: float in [-1.0, 1.0]:
		var xf := Transform3D(Basis.IDENTITY, Vector3(side * (size.x * 0.255), 0.0, 0.0))
		append_beveled_block(st, Vector3(leaf_w, size.y, size.z), xf, 0.98)
		# Horizontal iron strap bands across each gate leaf
		for ry: float in [-size.y * 0.30, 0.0, size.y * 0.30]:
			append_beveled_block(st, Vector3(leaf_w + 0.06, 0.24, size.z + 0.14), Transform3D(Basis.IDENTITY, Vector3(side * (size.x * 0.255), ry, 0.0)), 1.0)
	st.generate_normals()
	return st.commit()

static func build_rubble_mound_mesh(span_x: float, height: float, depth_z: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026303
	for i: int in range(14):
		var bx: float = lerpf(-span_x * 0.44, span_x * 0.44, float(i) / 13.0) + rng.randf_range(-0.35, 0.35)
		var bz: float = rng.randf_range(-depth_z * 0.34, depth_z * 0.34)
		var bw: float = rng.randf_range(0.85, 1.85)
		var bh: float = rng.randf_range(height * 0.45, height * 1.15)
		var bd: float = rng.randf_range(0.85, 1.90)
		var rot := Basis(Vector3.UP, rng.randf_range(0.0, TAU)) * Basis(Vector3.RIGHT, rng.randf_range(-0.22, 0.22))
		append_beveled_block(st, Vector3(bw, bh, bd), Transform3D(rot, Vector3(bx, bh * 0.35, bz)), 0.72)
	st.generate_normals()
	return st.commit()

static func build_battering_ram_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Heavy timber wheeled chassis + sloped protective shed roof + suspended iron-capped log
	append_beveled_block(st, Vector3(2.8, 0.36, 5.2), Transform3D(Basis.IDENTITY, Vector3(0.0, 0.58, 0.0)), 0.96)
	for sx: float in [-1.25, 1.25]:
		for sz: float in [-1.8, 0.0, 1.8]:
			append_beveled_block(st, Vector3(0.24, 1.75, 0.24), Transform3D(Basis.IDENTITY, Vector3(sx, 1.45, sz)), 0.92)
		var slope_b := Basis(Vector3.FORWARD, sx * 0.36)
		append_beveled_block(st, Vector3(1.65, 0.20, 5.4), Transform3D(slope_b, Vector3(sx * 0.58, 2.38, 0.0)), 0.95)
	append_beveled_block(st, Vector3(0.58, 0.58, 5.9), Transform3D(Basis.IDENTITY, Vector3(0.0, 1.38, -0.35)), 0.86)
	st.generate_normals()
	return st.commit()

static func build_siege_tower_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	# Tall timber frame with 3 deck levels & front parapet battlement
	for sx: float in [-1.95, 1.95]:
		for sz: float in [-1.95, 1.95]:
			append_beveled_block(st, Vector3(0.36, 8.2, 0.36), Transform3D(Basis.IDENTITY, Vector3(sx, 4.1, sz)), 0.94)
	for dy: float in [0.6, 3.2, 5.8, 7.6]:
		append_beveled_block(st, Vector3(4.2, 0.30, 4.2), Transform3D(Basis.IDENTITY, Vector3(0.0, dy, 0.0)), 0.97)
	# Rear & side hide-covered timber shielding
	append_beveled_block(st, Vector3(4.1, 7.0, 0.22), Transform3D(Basis.IDENTITY, Vector3(0.0, 4.2, 2.02)), 0.98)
	for side: float in [-1.0, 1.0]:
		append_beveled_block(st, Vector3(0.22, 7.0, 4.1), Transform3D(Basis.IDENTITY, Vector3(side * 2.02, 4.2, 0.0)), 0.98)
	st.generate_normals()
	return st.commit()

static func build_drawbridge_mesh(width: float = 3.6, length: float = 4.2) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	append_beveled_block(st, Vector3(width, 0.20, length), Transform3D(Basis.IDENTITY, Vector3(0.0, 0.0, -length * 0.5)), 0.98)
	for side: float in [-1.0, 1.0]:
		append_beveled_block(st, Vector3(0.18, 0.45, length), Transform3D(Basis.IDENTITY, Vector3(side * (width * 0.48), 0.28, -length * 0.5)), 0.94)
	st.generate_normals()
	return st.commit()

static func build_ladder_mesh(height: float = 7.4, width: float = 0.92) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for sx: float in [-width * 0.5, width * 0.5]:
		append_beveled_block(st, Vector3(0.10, height, 0.12), Transform3D(Basis.IDENTITY, Vector3(sx, height * 0.5, 0.0)), 0.95)
	var rungs: int = maxi(6, int(floorf(height / 0.48)))
	for r: int in range(rungs):
		var ry: float = 0.42 + float(r) * (height - 0.80) / float(maxi(1, rungs - 1))
		append_beveled_block(st, Vector3(width, 0.08, 0.08), Transform3D(Basis.IDENTITY, Vector3(0.0, ry, 0.0)), 0.92)
	st.generate_normals()
	return st.commit()

static func build_boulder_mesh(radius: float = 0.48) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	append_beveled_block(st, Vector3(radius * 2.0, radius * 1.7, radius * 1.9), Transform3D.IDENTITY, 0.62)
	append_beveled_block(st, Vector3(radius * 1.6, radius * 1.9, radius * 1.5), Transform3D(Basis(Vector3.UP, 0.78), Vector3.ZERO), 0.58)
	st.generate_normals()
	return st.commit()

static func build_chunk_mesh(scale_v: Vector3) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	append_beveled_block(st, scale_v, Transform3D.IDENTITY, 0.68)
	st.generate_normals()
	return st.commit()

static func create_soft_dust_plume(pos: Vector3) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.position = pos
	gp.amount = 28
	gp.lifetime = 1.15
	gp.one_shot = true
	gp.explosiveness = 0.85
	gp.emitting = false
	var pm := ParticleProcessMaterial.new()
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
	pm.emission_box_extents = Vector3(3.2, 1.4, 0.9)
	pm.direction = Vector3(0.0, 1.0, 0.35)
	pm.spread = 65.0
	pm.initial_velocity_min = 1.2
	pm.initial_velocity_max = 3.6
	pm.gravity = Vector3(0.0, -1.8, 0.0)
	pm.scale_min = 0.9
	pm.scale_max = 2.1
	gp.process_material = pm

	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	grad.colors = PackedColorArray([Color(0.76, 0.72, 0.64, 0.55), Color(0.68, 0.64, 0.58, 0.25), Color(0.62, 0.58, 0.52, 0.0)])
	var tex := GradientTexture2D.new()
	tex.gradient = grad
	tex.fill = GradientTexture2D.FILL_RADIAL
	tex.fill_from = Vector2(0.5, 0.5)
	tex.fill_to = Vector2(0.5, 0.0)
	tex.width = 32
	tex.height = 32

	var qm := QuadMesh.new()
	qm.size = Vector2(1.4, 1.4)
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	qm.material = mat
	gp.draw_pass_1 = qm
	gp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return gp

static func spawn_fracture_chunks(parent: Node3D, origin: Vector3, mat: Material, count: int = 8) -> Array[Dictionary]:
	var entries: Array[Dictionary] = []
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026311 + int(origin.x * 13.0)
	for i: int in range(count):
		var rb := RigidBody3D.new()
		rb.collision_layer = 0
		rb.collision_mask = 1
		rb.mass = rng.randf_range(2.0, 6.0)
		rb.position = origin + Vector3(rng.randf_range(-2.6, 2.6), rng.randf_range(-1.2, 2.0), rng.randf_range(-0.6, 0.6))
		var sz := Vector3(rng.randf_range(0.55, 1.25), rng.randf_range(0.45, 0.95), rng.randf_range(0.55, 1.15))
		var mi := MeshInstance3D.new()
		mi.mesh = build_chunk_mesh(sz)
		mi.material_override = mat
		rb.add_child(mi)
		var col := CollisionShape3D.new()
		var bs := BoxShape3D.new()
		bs.size = sz
		col.shape = bs
		rb.add_child(col)
		rb.linear_velocity = Vector3(rng.randf_range(-3.5, 3.5), rng.randf_range(2.0, 5.2), rng.randf_range(-4.5, 4.5))
		rb.angular_velocity = Vector3(rng.randf_range(-3.0, 3.0), rng.randf_range(-3.0, 3.0), rng.randf_range(-3.0, 3.0))
		parent.add_child(rb)
		entries.append({"body": rb, "age": 0.0, "sleeping": false})
	return entries

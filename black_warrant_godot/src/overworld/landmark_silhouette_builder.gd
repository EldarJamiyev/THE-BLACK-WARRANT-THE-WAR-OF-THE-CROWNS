extends RefCounted
## Low-cost, recognizable settlement silhouettes for the native Godot strategy map.
## These are decorative meshes only: they create no map nodes, routes, campaign state or collision.

static var _material_cache: Dictionary = {}

static func build(parent: Node3D, settlement_id: String) -> int:
	var pieces: Array[Dictionary] = _recipe(settlement_id)
	if pieces.is_empty():
		return 0

	var groups: Dictionary = {}
	var group_order: Array[String] = []
	for piece: Dictionary in pieces:
		var key: String = "%s|%s" % [str(piece.get("shape", "box")), str(piece.get("material", "stone"))]
		if not groups.has(key):
			groups[key] = []
			group_order.append(key)
		(groups[key] as Array).append(piece)

	var instance_total: int = 0
	for key: String in group_order:
		var group: Array = groups[key] as Array
		if group.is_empty():
			continue
		var split: PackedStringArray = key.split("|")
		var shape: String = split[0]
		var material_key: String = split[1]
		var multi := MultiMesh.new()
		multi.transform_format = MultiMesh.TRANSFORM_3D
		multi.mesh = _primitive(shape)
		multi.instance_count = group.size()
		for index: int in range(group.size()):
			var piece: Dictionary = group[index] as Dictionary
			var scale: Vector3 = piece.get("scale", Vector3.ONE) as Vector3
			var position: Vector3 = piece.get("position", Vector3.ZERO) as Vector3
			var rotation: Vector3 = piece.get("rotation", Vector3.ZERO) as Vector3
			var basis: Basis = Basis.from_euler(rotation) * Basis.from_scale(scale)
			multi.set_instance_transform(index, Transform3D(basis, position))

		var instance := MultiMeshInstance3D.new()
		instance.name = "Landmark_%s_%s" % [settlement_id, key.replace("|", "_")]
		instance.multimesh = multi
		instance.material_override = _material(material_key)
		instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		instance.visibility_range_end = 0.0 if _is_flagship(settlement_id) else 82.0
		parent.add_child(instance)
		instance_total += group.size()
	return instance_total


static func _primitive(shape: String) -> PrimitiveMesh:
	match shape:
		"tower":
			var tower := CylinderMesh.new()
			tower.top_radius = 0.38
			tower.bottom_radius = 0.50
			tower.height = 1.0
			tower.radial_segments = 8
			return tower
		"spire":
			var spire := CylinderMesh.new()
			spire.top_radius = 0.015
			spire.bottom_radius = 0.50
			spire.height = 1.0
			spire.radial_segments = 7
			return spire
		"dome":
			var dome := SphereMesh.new()
			dome.radius = 0.50
			dome.height = 1.0
			dome.radial_segments = 10
			dome.rings = 5
			return dome
		_:
			var box := BoxMesh.new()
			box.size = Vector3.ONE
			return box


static func _material(key: String) -> StandardMaterial3D:
	if _material_cache.has(key):
		return _material_cache[key] as StandardMaterial3D
	var material := StandardMaterial3D.new()
	material.roughness = 0.88
	match key:
		"graveglass":
			material.albedo_color = Color(0.16, 0.18, 0.21)
		"basalt":
			material.albedo_color = Color(0.105, 0.12, 0.145)
		"slate":
			material.albedo_color = Color(0.23, 0.27, 0.32)
		"pale_stone":
			material.albedo_color = Color(0.72, 0.67, 0.56)
		"warm_stone":
			material.albedo_color = Color(0.57, 0.43, 0.30)
		"red_tile":
			material.albedo_color = Color(0.39, 0.17, 0.135)
		"timber":
			material.albedo_color = Color(0.24, 0.15, 0.095)
		"bronze":
			material.albedo_color = Color(0.50, 0.33, 0.16)
			material.metallic = 0.62
			material.roughness = 0.48
		"ice":
			material.albedo_color = Color(0.56, 0.76, 0.88)
			material.roughness = 0.56
		"copper":
			material.albedo_color = Color(0.48, 0.27, 0.13)
			material.metallic = 0.52
			material.roughness = 0.55
		"green":
			material.albedo_color = Color(0.18, 0.32, 0.19)
		"charcoal":
			material.albedo_color = Color(0.095, 0.10, 0.11)
		_:
			material.albedo_color = Color(0.38, 0.38, 0.36)
	_material_cache[key] = material
	return material


static func _p(shape: String, position: Vector3, scale: Vector3, material: String, rotation: Vector3 = Vector3.ZERO) -> Dictionary:
	return {
		"shape": shape,
		"position": position,
		"scale": scale,
		"material": material,
		"rotation": rotation
	}


static func _is_flagship(settlement_id: String) -> bool:
	return settlement_id in [
		"valedorn_city", "blackthorne_keep", "rimegard", "falcrest",
		"the_monolith", "goldmere", "lumenhold", "krakens_reach",
		"quillspire", "silvercross", "elyrath_ruins"
	]


static func _recipe(settlement_id: String) -> Array[Dictionary]:
	var p: Array[Dictionary] = []
	match settlement_id:
		"valedorn_city":
			p.append(_p("box", Vector3(0.0, 0.48, 0.0), Vector3(1.75, 0.96, 1.25), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 1.03, 0.0), Vector3(1.95, 0.13, 1.42), "red_tile"))
			p.append(_p("tower", Vector3(-0.68, 1.00, -0.42), Vector3(0.45, 2.00, 0.45), "pale_stone"))
			p.append(_p("tower", Vector3(0.70, 1.00, -0.42), Vector3(0.45, 2.00, 0.45), "pale_stone"))
			p.append(_p("spire", Vector3(0.0, 1.75, -0.42), Vector3(0.52, 1.80, 0.52), "bronze"))
			p.append(_p("box", Vector3(0.0, 0.25, 1.02), Vector3(2.70, 0.32, 0.42), "warm_stone"))
		"aurevannis":
			p.append(_p("box", Vector3(0.0, 0.45, 0.0), Vector3(1.80, 0.90, 1.65), "pale_stone"))
			p.append(_p("dome", Vector3(0.0, 1.05, 0.0), Vector3(1.10, 0.66, 1.10), "copper"))
			p.append(_p("spire", Vector3(-0.85, 0.92, -0.65), Vector3(0.38, 1.75, 0.38), "pale_stone"))
			p.append(_p("spire", Vector3(0.86, 0.92, -0.65), Vector3(0.38, 1.75, 0.38), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.18, 1.22), Vector3(2.65, 0.20, 0.38), "warm_stone"))
		"blackthorne_ward":
			p.append(_p("box", Vector3(0.0, 0.30, 0.0), Vector3(2.45, 0.60, 1.18), "timber"))
			p.append(_p("box", Vector3(0.0, 0.66, 0.0), Vector3(2.62, 0.14, 1.32), "slate"))
			p.append(_p("tower", Vector3(-0.86, 0.82, -0.28), Vector3(0.30, 1.20, 0.30), "graveglass"))
			p.append(_p("tower", Vector3(0.92, 0.82, 0.34), Vector3(0.25, 0.94, 0.25), "graveglass"))
		"rimegard":
			p.append(_p("box", Vector3(0.0, 0.28, 0.0), Vector3(1.85, 0.56, 1.20), "graveglass"))
			p.append(_p("box", Vector3(0.0, 0.70, 0.34), Vector3(2.35, 0.18, 1.40), "timber", Vector3(-0.28, 0.0, 0.0)))
			p.append(_p("box", Vector3(-0.74, 0.25, -0.72), Vector3(0.55, 1.15, 0.55), "timber"))
			p.append(_p("box", Vector3(0.72, 0.25, -0.72), Vector3(0.55, 1.15, 0.55), "timber"))
			p.append(_p("spire", Vector3(0.0, 0.85, -0.45), Vector3(0.38, 1.10, 0.38), "slate"))
		"falcrest":
			p.append(_p("box", Vector3(0.0, 0.12, 0.70), Vector3(2.25, 0.24, 0.70), "warm_stone"))
			p.append(_p("box", Vector3(0.0, 0.48, 0.10), Vector3(1.90, 0.24, 0.65), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.84, -0.46), Vector3(1.60, 0.24, 0.58), "pale_stone"))
			p.append(_p("tower", Vector3(-0.66, 1.12, -0.62), Vector3(0.32, 2.10, 0.32), "basalt"))
			p.append(_p("spire", Vector3(0.64, 1.18, -0.62), Vector3(0.34, 2.30, 0.34), "bronze"))
			p.append(_p("box", Vector3(0.0, 0.68, 0.02), Vector3(2.10, 0.12, 0.22), "bronze"))
		"grey_pass_bastion":
			p.append(_p("box", Vector3(0.0, 0.30, 0.0), Vector3(1.55, 0.60, 1.20), "basalt"))
			p.append(_p("box", Vector3(-0.45, 0.58, 0.72), Vector3(1.25, 0.12, 0.42), "slate", Vector3(0.0, 0.0, -0.24)))
			p.append(_p("box", Vector3(0.40, 0.83, 0.48), Vector3(1.20, 0.12, 0.38), "slate", Vector3(0.0, 0.0, 0.22)))
			p.append(_p("tower", Vector3(-0.55, 0.96, -0.50), Vector3(0.42, 1.80, 0.42), "basalt"))
			p.append(_p("spire", Vector3(0.63, 1.05, -0.48), Vector3(0.35, 2.00, 0.35), "bronze"))
		"blackfen":
			p.append(_p("box", Vector3(0.0, 0.14, 0.0), Vector3(2.45, 0.22, 0.46), "warm_stone"))
			p.append(_p("tower", Vector3(-0.78, 0.82, -0.05), Vector3(0.66, 2.05, 0.66), "basalt"))
			p.append(_p("tower", Vector3(0.78, 0.82, -0.05), Vector3(0.66, 2.05, 0.66), "basalt"))
			p.append(_p("box", Vector3(0.0, 0.26, -0.64), Vector3(1.10, 0.52, 0.56), "slate"))
		"moat_ashcombe":
			p.append(_p("box", Vector3(0.0, 0.12, 0.72), Vector3(1.95, 0.20, 0.60), "warm_stone"))
			p.append(_p("tower", Vector3(-0.62, 0.86, -0.34), Vector3(0.54, 2.20, 0.54), "basalt"))
			p.append(_p("tower", Vector3(0.62, 0.86, -0.34), Vector3(0.54, 2.20, 0.54), "basalt"))
			p.append(_p("box", Vector3(0.0, 0.35, 0.66), Vector3(1.35, 0.16, 0.72), "timber"))
		"the_monolith":
			p.append(_p("box", Vector3(0.0, 2.12, 0.0), Vector3(3.15, 4.40, 0.46), "ice"))
			p.append(_p("box", Vector3(-1.04, 2.05, -0.10), Vector3(0.48, 4.75, 0.36), "ice", Vector3(0.0, 0.0, -0.045)))
			p.append(_p("box", Vector3(1.00, 1.92, 0.12), Vector3(0.42, 4.10, 0.38), "ice", Vector3(0.0, 0.0, 0.055)))
			p.append(_p("box", Vector3(0.0, 0.55, 0.42), Vector3(1.30, 0.42, 0.58), "basalt"))
		"frostspire_bastion":
			p.append(_p("box", Vector3(0.0, 0.22, 0.0), Vector3(1.60, 0.44, 1.05), "graveglass"))
			p.append(_p("tower", Vector3(-0.54, 0.90, -0.36), Vector3(0.42, 1.80, 0.42), "graveglass"))
			p.append(_p("tower", Vector3(0.54, 0.90, -0.36), Vector3(0.42, 1.80, 0.42), "graveglass"))
			p.append(_p("spire", Vector3(0.0, 1.34, 0.44), Vector3(0.30, 2.50, 0.30), "bronze"))
		"greysea_rampart":
			p.append(_p("box", Vector3(0.0, 0.12, 0.52), Vector3(2.25, 0.22, 0.78), "slate"))
			p.append(_p("tower", Vector3(0.0, 0.78, -0.48), Vector3(0.52, 1.90, 0.52), "graveglass"))
			p.append(_p("box", Vector3(0.0, 0.24, 1.05), Vector3(2.10, 0.22, 0.58), "timber"))
		"rimewatch_fort":
			p.append(_p("box", Vector3(0.0, 0.36, 0.0), Vector3(0.94, 0.72, 0.86), "graveglass"))
			p.append(_p("tower", Vector3(0.0, 0.94, -0.12), Vector3(0.42, 1.75, 0.42), "slate"))
			p.append(_p("spire", Vector3(0.0, 1.58, -0.12), Vector3(0.27, 1.05, 0.27), "bronze"))
		"northmark_depot":
			p.append(_p("box", Vector3(0.0, 0.28, 0.0), Vector3(1.75, 0.56, 1.35), "slate"))
			p.append(_p("box", Vector3(0.0, 0.66, 0.0), Vector3(1.90, 0.18, 1.48), "timber"))
			p.append(_p("tower", Vector3(-0.58, 0.72, -0.62), Vector3(0.38, 1.30, 0.38), "warm_stone"))
		"goldmere":
			p.append(_p("box", Vector3(0.0, 0.40, 0.0), Vector3(1.40, 0.80, 1.15), "warm_stone"))
			p.append(_p("box", Vector3(-0.78, 0.34, -0.56), Vector3(0.48, 0.68, 0.48), "pale_stone"))
			p.append(_p("box", Vector3(0.78, 0.34, -0.56), Vector3(0.48, 0.68, 0.48), "pale_stone"))
			for index: int in range(5):
				var x: float = -1.0 + float(index) * 0.50
				p.append(_p("box", Vector3(x, 0.06, 1.00), Vector3(0.15, 0.12, 0.82), "green"))
			p.append(_p("spire", Vector3(0.0, 0.98, -0.42), Vector3(0.32, 0.95, 0.32), "bronze"))
		"ironvale":
			p.append(_p("box", Vector3(0.0, 0.33, 0.0), Vector3(1.65, 0.66, 1.12), "basalt"))
			p.append(_p("tower", Vector3(-0.65, 1.00, -0.40), Vector3(0.34, 1.75, 0.34), "charcoal"))
			p.append(_p("tower", Vector3(0.0, 1.10, -0.40), Vector3(0.34, 1.95, 0.34), "charcoal"))
			p.append(_p("tower", Vector3(0.65, 0.92, -0.40), Vector3(0.34, 1.60, 0.34), "charcoal"))
			p.append(_p("box", Vector3(0.0, 0.15, 0.86), Vector3(2.10, 0.24, 0.38), "warm_stone"))
		"cinderforge":
			p.append(_p("box", Vector3(0.0, 0.34, 0.0), Vector3(1.60, 0.68, 1.25), "charcoal"))
			p.append(_p("tower", Vector3(-0.62, 1.05, -0.48), Vector3(0.32, 2.10, 0.32), "charcoal"))
			p.append(_p("tower", Vector3(0.0, 1.18, -0.48), Vector3(0.36, 2.36, 0.36), "charcoal"))
			p.append(_p("tower", Vector3(0.62, 0.92, -0.48), Vector3(0.30, 1.84, 0.30), "charcoal"))
			p.append(_p("box", Vector3(0.0, 0.18, 0.80), Vector3(2.15, 0.28, 0.42), "warm_stone"))
		"ironcrag_hold":
			p.append(_p("box", Vector3(0.0, 0.35, 0.0), Vector3(1.45, 0.70, 1.18), "basalt"))
			p.append(_p("tower", Vector3(-0.55, 0.88, -0.45), Vector3(0.40, 1.72, 0.40), "slate"))
			p.append(_p("tower", Vector3(0.55, 0.88, -0.45), Vector3(0.40, 1.72, 0.40), "slate"))
			p.append(_p("box", Vector3(0.0, 0.78, 0.62), Vector3(1.80, 0.20, 0.34), "bronze"))
		"quillspire":
			p.append(_p("box", Vector3(0.0, 0.42, 0.0), Vector3(1.40, 0.84, 1.18), "pale_stone"))
			p.append(_p("tower", Vector3(0.0, 1.26, -0.20), Vector3(0.48, 2.35, 0.48), "pale_stone"))
			p.append(_p("spire", Vector3(0.0, 2.45, -0.20), Vector3(0.38, 1.35, 0.38), "bronze"))
			p.append(_p("tower", Vector3(-0.70, 0.80, -0.50), Vector3(0.30, 1.45, 0.30), "warm_stone"))
			p.append(_p("tower", Vector3(0.70, 0.80, -0.50), Vector3(0.30, 1.45, 0.30), "warm_stone"))
		"lumenhold":
			p.append(_p("box", Vector3(0.0, 0.42, 0.0), Vector3(1.75, 0.84, 1.20), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.90, 0.0), Vector3(1.92, 0.16, 1.36), "warm_stone"))
			p.append(_p("spire", Vector3(0.0, 1.48, -0.38), Vector3(0.44, 2.10, 0.44), "pale_stone"))
			p.append(_p("tower", Vector3(-0.72, 1.02, -0.40), Vector3(0.30, 1.55, 0.30), "pale_stone"))
			p.append(_p("tower", Vector3(0.72, 1.02, -0.40), Vector3(0.30, 1.55, 0.30), "pale_stone"))
		"krakens_reach":
			p.append(_p("tower", Vector3(0.0, 1.55, -0.55), Vector3(0.65, 3.10, 0.65), "basalt"))
			p.append(_p("spire", Vector3(0.0, 3.22, -0.55), Vector3(0.55, 1.25, 0.55), "copper"))
			p.append(_p("box", Vector3(0.0, 0.18, 0.65), Vector3(2.60, 0.18, 0.34), "basalt"))
			p.append(_p("box", Vector3(0.0, 0.48, 0.84), Vector3(2.30, 0.10, 0.10), "bronze"))
		"reefwatch_light":
			p.append(_p("box", Vector3(0.0, 0.14, 0.48), Vector3(1.40, 0.22, 0.75), "basalt"))
			p.append(_p("tower", Vector3(0.0, 0.80, -0.10), Vector3(0.44, 1.65, 0.44), "pale_stone"))
			p.append(_p("dome", Vector3(0.0, 1.68, -0.10), Vector3(0.43, 0.34, 0.43), "bronze"))
		"five_mouths":
			p.append(_p("box", Vector3(0.0, 0.28, 0.0), Vector3(1.80, 0.56, 1.15), "warm_stone"))
			for index: int in range(5):
				var x: float = -1.0 + float(index) * 0.50
				p.append(_p("box", Vector3(x, 0.10, 1.02), Vector3(0.18, 0.20, 1.25), "timber"))
			p.append(_p("tower", Vector3(-0.68, 0.70, -0.48), Vector3(0.28, 1.35, 0.28), "pale_stone"))
			p.append(_p("tower", Vector3(0.68, 0.70, -0.48), Vector3(0.28, 1.35, 0.28), "pale_stone"))
		"cloudbridge_city":
			for index: int in range(9):
				var x: float = -1.60 + float(index) * 0.40
				p.append(_p("tower", Vector3(x, 0.42, 0.0), Vector3(0.20, 0.84, 0.26), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.90, 0.0), Vector3(3.60, 0.16, 0.38), "warm_stone"))
			p.append(_p("box", Vector3(0.0, 0.15, -0.62), Vector3(3.45, 0.24, 0.18), "slate"))
		"tiravel":
			p.append(_p("tower", Vector3(-0.62, 0.70, -0.18), Vector3(0.42, 1.45, 0.42), "warm_stone"))
			p.append(_p("tower", Vector3(0.62, 0.70, -0.18), Vector3(0.42, 1.45, 0.42), "warm_stone"))
			p.append(_p("box", Vector3(0.0, 1.28, -0.18), Vector3(1.70, 0.28, 0.34), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.20, 0.65), Vector3(2.30, 0.22, 0.44), "warm_stone"))
			p.append(_p("box", Vector3(0.0, 0.05, 1.02), Vector3(2.35, 0.10, 0.20), "bronze"))
		"silvercross":
			p.append(_p("box", Vector3(0.0, 0.42, 0.0), Vector3(1.70, 0.84, 1.36), "pale_stone"))
			p.append(_p("dome", Vector3(0.0, 1.06, 0.0), Vector3(1.35, 0.90, 1.35), "copper"))
			p.append(_p("box", Vector3(0.0, 0.18, 1.06), Vector3(2.50, 0.22, 0.34), "warm_stone"))
			p.append(_p("spire", Vector3(0.0, 1.62, 0.0), Vector3(0.24, 0.75, 0.24), "bronze"))
		"ordu_tengir":
			p.append(_p("box", Vector3(0.0, 0.16, 0.0), Vector3(1.55, 0.32, 1.55), "warm_stone"))
			p.append(_p("tower", Vector3(0.0, 0.92, 0.0), Vector3(0.34, 1.75, 0.34), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 1.90, 0.0), Vector3(1.60, 0.12, 0.12), "bronze", Vector3(0.0, 0.0, 0.20)))
			p.append(_p("box", Vector3(-0.82, 0.14, -0.50), Vector3(0.75, 0.28, 0.62), "timber"))
			p.append(_p("box", Vector3(0.82, 0.14, -0.50), Vector3(0.75, 0.28, 0.62), "timber"))
		"altai_bazar":
			p.append(_p("box", Vector3(0.0, 0.22, 0.0), Vector3(2.10, 0.44, 1.55), "warm_stone"))
			p.append(_p("box", Vector3(0.0, 0.52, 0.0), Vector3(1.95, 0.18, 1.42), "timber"))
			p.append(_p("tower", Vector3(-0.90, 0.72, -0.62), Vector3(0.26, 1.30, 0.26), "bronze"))
			p.append(_p("tower", Vector3(0.90, 0.72, -0.62), Vector3(0.26, 1.30, 0.26), "bronze"))
			p.append(_p("box", Vector3(0.0, 0.10, 1.08), Vector3(2.50, 0.16, 0.42), "pale_stone"))
		"thornhall":
			p.append(_p("box", Vector3(0.0, 0.42, 0.0), Vector3(1.85, 0.84, 1.30), "timber"))
			p.append(_p("box", Vector3(0.0, 0.91, 0.0), Vector3(2.00, 0.15, 1.45), "graveglass"))
			p.append(_p("tower", Vector3(-0.70, 0.83, -0.50), Vector3(0.34, 1.65, 0.34), "timber"))
			p.append(_p("tower", Vector3(0.70, 0.83, -0.50), Vector3(0.34, 1.65, 0.34), "timber"))
			p.append(_p("box", Vector3(0.0, 0.18, 1.06), Vector3(2.40, 0.18, 0.48), "green"))
		"stags_leap":
			p.append(_p("box", Vector3(0.0, 0.36, 0.0), Vector3(1.75, 0.72, 1.22), "graveglass"))
			p.append(_p("tower", Vector3(-0.66, 0.92, -0.44), Vector3(0.42, 1.82, 0.42), "timber"))
			p.append(_p("tower", Vector3(0.66, 0.92, -0.44), Vector3(0.42, 1.82, 0.42), "timber"))
			p.append(_p("box", Vector3(0.0, 0.16, 0.95), Vector3(2.30, 0.22, 0.65), "warm_stone"))
		"island_of_exiles":
			p.append(_p("box", Vector3(0.0, 0.18, 0.0), Vector3(2.10, 0.36, 1.55), "basalt"))
			p.append(_p("tower", Vector3(0.0, 1.05, -0.28), Vector3(0.62, 2.15, 0.62), "graveglass"))
			p.append(_p("spire", Vector3(0.0, 2.20, -0.28), Vector3(0.52, 1.10, 0.52), "bronze"))
			p.append(_p("box", Vector3(0.0, 0.12, 1.12), Vector3(1.80, 0.16, 0.40), "slate"))
		"elyrath_ruins":
			p.append(_p("box", Vector3(0.0, 0.10, 0.0), Vector3(2.45, 0.20, 1.85), "basalt"))
			p.append(_p("tower", Vector3(-0.78, 0.68, -0.40), Vector3(0.44, 1.35, 0.44), "graveglass"))
			p.append(_p("tower", Vector3(0.0, 0.44, -0.38), Vector3(0.40, 0.88, 0.40), "slate"))
			p.append(_p("tower", Vector3(0.76, 0.56, -0.38), Vector3(0.42, 1.12, 0.42), "graveglass"))
			p.append(_p("box", Vector3(0.0, 0.28, 0.78), Vector3(1.70, 0.18, 0.35), "slate", Vector3(0.0, 0.0, 0.16)))
		"saints_rest":
			p.append(_p("box", Vector3(0.0, 0.36, 0.0), Vector3(1.70, 0.72, 1.30), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.80, 0.0), Vector3(1.90, 0.14, 1.45), "warm_stone"))
			p.append(_p("spire", Vector3(0.0, 1.36, -0.45), Vector3(0.36, 1.95, 0.36), "pale_stone"))
			p.append(_p("tower", Vector3(-0.70, 0.70, -0.42), Vector3(0.30, 1.30, 0.30), "pale_stone"))
		"snowveil_abbey":
			p.append(_p("box", Vector3(0.0, 0.30, 0.0), Vector3(1.55, 0.60, 1.20), "graveglass"))
			p.append(_p("box", Vector3(0.0, 0.65, 0.0), Vector3(1.75, 0.18, 1.36), "slate"))
			p.append(_p("spire", Vector3(0.0, 1.16, -0.35), Vector3(0.32, 1.45, 0.32), "timber"))
			p.append(_p("box", Vector3(0.0, 0.22, 0.94), Vector3(1.75, 0.44, 0.48), "warm_stone"))
		"solis_vane":
			p.append(_p("box", Vector3(0.0, 0.24, 0.0), Vector3(1.85, 0.48, 1.38), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.68, 0.0), Vector3(1.60, 0.34, 1.18), "warm_stone"))
			p.append(_p("box", Vector3(0.0, 1.02, 0.0), Vector3(1.32, 0.28, 0.96), "pale_stone"))
			p.append(_p("box", Vector3(0.0, 0.08, 1.10), Vector3(2.35, 0.12, 0.18), "bronze"))
		"iron_tide":
			p.append(_p("box", Vector3(0.0, 0.18, 0.0), Vector3(2.10, 0.36, 1.35), "basalt"))
			p.append(_p("tower", Vector3(-0.82, 0.76, -0.45), Vector3(0.42, 1.55, 0.42), "basalt"))
			p.append(_p("tower", Vector3(0.82, 0.76, -0.45), Vector3(0.42, 1.55, 0.42), "basalt"))
			p.append(_p("box", Vector3(0.0, 0.12, 0.85), Vector3(2.35, 0.18, 0.32), "bronze"))
		"hollow_crown_citadel":
			p.append(_p("box", Vector3(0.0, 0.25, 0.0), Vector3(1.75, 0.50, 1.25), "basalt"))
			p.append(_p("tower", Vector3(-0.72, 0.84, -0.44), Vector3(0.42, 1.65, 0.42), "graveglass"))
			p.append(_p("tower", Vector3(0.72, 0.60, -0.44), Vector3(0.42, 1.20, 0.42), "graveglass"))
			p.append(_p("spire", Vector3(0.0, 0.95, 0.38), Vector3(0.36, 1.75, 0.36), "basalt"))
		"eagle_roost":
			p.append(_p("box", Vector3(0.0, 0.18, 0.0), Vector3(1.20, 0.36, 1.05), "pale_stone"))
			p.append(_p("tower", Vector3(0.0, 1.02, -0.10), Vector3(0.40, 2.05, 0.40), "warm_stone"))
			p.append(_p("spire", Vector3(0.0, 2.12, -0.10), Vector3(0.32, 1.20, 0.32), "bronze"))
	return p

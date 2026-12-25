@tool
extends EditorScript
## AuditMaterials — Scans loaded scene tree for MeshInstance3D nodes missing normal/roughness maps (Rule #99).

func _run() -> void:
	var root: Node = get_scene()
	if root == null:
		print("[AuditMaterials] No active scene open in Editor.")
		return
	var total: int = 0
	var missing_pbr: int = 0
	_scan(root, func(mi: MeshInstance3D) -> void:
		total += 1
		var mat: Material = mi.get_active_material(0)
		if mat is StandardMaterial3D:
			var sm: StandardMaterial3D = mat as StandardMaterial3D
			if sm.normal_texture == null and sm.roughness_texture == null:
				missing_pbr += 1
				print("[AuditMaterials] Missing normal/roughness on: %s" % mi.get_path())
	)
	print("[AuditMaterials] Scanned %d meshes — %d StandardMaterial3D missing normal/roughness maps." % [total, missing_pbr])

func _scan(n: Node, cb: Callable) -> void:
	if n is MeshInstance3D:
		cb.call(n)
	for c: Node in n.get_children():
		_scan(c, cb)

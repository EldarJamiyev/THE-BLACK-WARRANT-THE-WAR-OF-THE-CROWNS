class_name CourtNPC
extends StaticBody3D
## CourtNPC — Interactive rigged court officer inside Blackthorne Keep Great Hall (Layer 6: Interact).

@export var character_id: String = "aliya_jamiyeva"
@export var display_name: String = "Aliya Jamiyeva"
@export var role_title: String = "Sovereign Consort"
@export var char_glb: String = "res://assets/models/characters/char_black_banner_infantry.glb"
@export var weapon_id: String = ""

var rig: WeaponSocketRig = null
var _base_yaw: float = 0.0
var _track_target: Node3D = null

func setup_npc(cid: String, dname: String, rtitle: String, glb: String, wid: String = "", stance: StringName = &"councilor_formal", armor_tint: Color = Color(0.28, 0.27, 0.29), archetype: StringName = &"cedric") -> void:
	character_id = cid
	display_name = dname
	role_title = rtitle
	char_glb = glb
	weapon_id = wid
	_base_yaw = rotation.y
	# Layer 3 (Ally/NPC solid body blocks Eldar walking through councilors without collapsing Layer 1 SpringArm3D!) + Layer 6 Interactable
	collision_layer = (1 << 2) | (1 << 5)
	collision_mask = 0

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.46
	cap.height = 1.90
	col.shape = cap
	col.position = Vector3(0.0, 0.95, 0.0)
	add_child(col)

	rig = WeaponSocketRig.new()
	add_child(rig)
	rig.setup_character(char_glb)
	if archetype == &"cedric":
		rig.apply_armor_palette(armor_tint, 0.62, 0.40)
	else:
		_apply_courtier_garb_palette(rig, archetype)
	rig.apply_character_regalia(archetype)
	rig.set_stance_mode(stance)
	if not weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(weapon_id))
	# Flat radial contact shadow decal flush on flagstones (zero raised plastic action-figure cylinder stand!)
	var sh := MeshInstance3D.new()
	sh.name = "ContactShadowDecal"
	var qm := QuadMesh.new()
	qm.size = Vector2(0.95, 0.95)
	qm.orientation = PlaneMesh.FACE_Y
	sh.mesh = qm
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.55, 1.0])
	grad.colors = PackedColorArray([Color(0.01, 0.01, 0.01, 0.52), Color(0.01, 0.01, 0.01, 0.22), Color(0.01, 0.01, 0.01, 0.0)])
	var gtex := GradientTexture2D.new()
	gtex.gradient = grad
	gtex.fill = GradientTexture2D.FILL_RADIAL
	gtex.fill_from = Vector2(0.5, 0.5)
	gtex.fill_to = Vector2(0.5, 0.0)
	gtex.width = 64
	gtex.height = 64
	var smat := StandardMaterial3D.new()
	smat.albedo_texture = gtex
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	smat.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
	sh.material_override = smat
	sh.position = Vector3(0.0, 0.005, 0.0)
	add_child(sh)

	# Removed overlapping raw Label3D — KeepHUD projects clean 2D Control nameplates with distance fade & collision separation (Fix #37 & #77)!

var _sway_phase: float = 0.0

func set_look_target(tgt: Node3D) -> void:
	_track_target = tgt

func _process(delta: float) -> void:
	if rig == null or not is_visible_in_tree():
		return
	_sway_phase += delta
	# Subtle grounded aristocratic breathing & weight shift
	rig.position.y = sin(_sway_phase * 1.45 + global_position.x) * 0.010
	rig.rotation.z = sin(_sway_phase * 0.72 + global_position.z) * 0.012
	# Quiet deference: gently orient toward Eldar Garamov (+Z character forward) when he approaches within 8.5m
	if _track_target != null and is_instance_valid(_track_target):
		var to_p: Vector3 = _track_target.global_position - global_position
		to_p.y = 0.0
		var target_yaw: float = _base_yaw
		if to_p.length() < 8.5 and to_p.length() > 0.4:
			target_yaw = atan2(to_p.x, to_p.z)
		rotation.y = lerp_angle(rotation.y, target_yaw, 1.0 - exp(-delta * 3.8))

func get_interact_label() -> String:
	return "Parley with %s" % display_name

func _apply_courtier_garb_palette(node: Node, archetype: StringName) -> void:
	## Applies grounded medieval fabric/leather albedo grading per Nano Banana 3 plate (preserving skin/eyes!)
	if node is MeshInstance3D:
		var mi: MeshInstance3D = node as MeshInstance3D
		if mi.mesh != null:
			for s_i: int in range(mi.mesh.get_surface_count()):
				var smat: Material = mi.get_active_material(s_i)
				if smat is BaseMaterial3D:
					var bm: BaseMaterial3D = smat.duplicate() as BaseMaterial3D
					var mn: String = bm.resource_name.to_lower()
					if mn.contains("eye") or mn.contains("face") or mn.contains("bodymat"):
						continue
					if mn.contains("brass"):
						bm.albedo_color = Color(0.86, 0.68, 0.30)
						bm.metallic = 0.84
						bm.roughness = 0.32
					elif archetype == &"aliya":
						if mn.contains("material0003") or mn.contains("hair"):
							bm.albedo_color = Color(0.14, 0.10, 0.09)
							bm.roughness = 0.82
						else:
							bm.albedo_color = Color(0.28, 0.10, 0.14)
							bm.roughness = 0.88
					elif archetype == &"korvin":
						bm.albedo_color = Color(0.24, 0.27, 0.32)
						bm.roughness = 0.82
					elif archetype == &"alistair":
						bm.albedo_color = Color(0.46, 0.14, 0.18)
						bm.roughness = 0.86
					mi.set_surface_override_material(s_i, bm)
	for c: Node in node.get_children():
		_apply_courtier_garb_palette(c, archetype)

func on_interact(_player: Node) -> void:
	Events.parley_requested.emit(character_id)

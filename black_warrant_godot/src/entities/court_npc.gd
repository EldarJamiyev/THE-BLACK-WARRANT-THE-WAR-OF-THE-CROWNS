class_name CourtNPC
extends StaticBody3D
## CourtNPC — Interactive rigged court officer inside Blackthorne Keep Great Hall (Layer 6: Interact).

@export var character_id: String = "aliya_jamiyeva"
@export var display_name: String = "Aliya Jamiyeva"
@export var role_title: String = "Sovereign Consort"
@export var char_glb: String = "res://assets/models/characters/char_black_banner_infantry.glb"
@export var weapon_id: String = ""

var rig: WeaponSocketRig = null

func setup_npc(cid: String, dname: String, rtitle: String, glb: String, wid: String = "", stance: StringName = &"councilor_formal", armor_tint: Color = Color(0.28, 0.27, 0.29)) -> void:
	character_id = cid
	display_name = dname
	role_title = rtitle
	char_glb = glb
	weapon_id = wid
	collision_layer = (1 << 5) # Layer 6: Interact
	collision_mask = 0

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.55
	cap.height = 1.9
	col.shape = cap
	col.position = Vector3(0.0, 0.95, 0.0)
	add_child(col)

	rig = WeaponSocketRig.new()
	add_child(rig)
	rig.setup_character(char_glb)
	rig.apply_armor_palette(armor_tint, 0.55, 0.44)
	rig.set_stance_mode(stance)
	if not weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(weapon_id))
	# Grounded contact shadow disc on slate flagstones
	var sh := MeshInstance3D.new()
	var sm := CylinderMesh.new()
	sm.top_radius = 0.48
	sm.bottom_radius = 0.52
	sm.height = 0.012
	sh.mesh = sm
	var smat := StandardMaterial3D.new()
	smat.albedo_color = Color(0.02, 0.015, 0.01, 0.58)
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sh.material_override = smat
	sh.position = Vector3(0.0, 0.015, 0.0)
	add_child(sh)

	# Clean floating Cinzel/oak-gold nameplate label in 3D space
	var lbl := Label3D.new()
	lbl.text = "%s\n%s" % [display_name, role_title]
	lbl.font = UITokens.font_display()
	lbl.font_size = 28
	lbl.pixel_size = 0.0042
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lbl.modulate = UITokens.IVORY
	lbl.outline_modulate = Color(0.07, 0.055, 0.04)
	lbl.outline_size = 7
	lbl.position = Vector3(0.0, 2.22, 0.0)
	add_child(lbl)

var _sway_phase: float = 0.0

func _process(delta: float) -> void:
	if rig == null or not is_visible_in_tree():
		return
	_sway_phase += delta
	# Subtle grounded aristocratic breathing & weight shift
	rig.position.y = sin(_sway_phase * 1.45 + global_position.x) * 0.012
	rig.rotation.z = sin(_sway_phase * 0.72 + global_position.z) * 0.018

func get_interact_label() -> String:
	return "Parley with %s" % display_name

func on_interact(_player: Node) -> void:
	Events.parley_requested.emit(character_id)

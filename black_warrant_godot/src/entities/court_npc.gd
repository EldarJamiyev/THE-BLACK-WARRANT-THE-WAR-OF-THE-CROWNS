class_name CourtNPC
extends StaticBody3D
## CourtNPC — Interactive rigged court officer inside Blackthorne Keep Great Hall (Layer 6: Interact).

@export var character_id: String = "aliya_jamiyeva"
@export var display_name: String = "Aliya Jamiyeva"
@export var role_title: String = "Sovereign Consort"
@export var char_glb: String = "res://assets/models/characters/char_black_banner_infantry.glb"
@export var weapon_id: String = ""

var rig: WeaponSocketRig = null

func setup_npc(cid: String, dname: String, rtitle: String, glb: String, wid: String = "") -> void:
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
	if not weapon_id.is_empty():
		rig.equip_weapon(WeaponData.make_preset(weapon_id))

	# Clean floating oak-gold nameplate label in 3D space
	var lbl := Label3D.new()
	lbl.text = "%s\n%s" % [display_name, role_title]
	lbl.font_size = 32
	lbl.pixel_size = 0.0045
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lbl.modulate = Color(0.96, 0.89, 0.72)
	lbl.outline_modulate = Color(0.08, 0.06, 0.04)
	lbl.outline_size = 8
	lbl.position = Vector3(0.0, 2.25, 0.0)
	add_child(lbl)

func get_interact_label() -> String:
	return "Parley with %s" % display_name

func on_interact(_player: Node) -> void:
	Events.parley_requested.emit(character_id)

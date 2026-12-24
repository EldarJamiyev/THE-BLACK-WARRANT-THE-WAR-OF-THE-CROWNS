class_name DamageNumbersLayer
extends Control
## DamageNumbersLayer — Zero-allocation 2D floating damage number pool projected from 3D combat hits (Rule #406).

const POOL_SIZE: int = 24
var _items: Array[Dictionary] = []

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	for i: int in range(POOL_SIZE):
		var lbl := Label.new()
		lbl.visible = false
		lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		lbl.add_theme_font_size_override("font_size", 16)
		lbl.add_theme_color_override("font_outline_color", Color(0.05, 0.04, 0.03))
		lbl.add_theme_constant_override("outline_size", 3)
		add_child(lbl)
		_items.append({ "label": lbl, "active": false, "world_pos": Vector3.ZERO, "age": 0.0 })

	Events.damage_dealt.connect(_on_damage_dealt)
	Events.keep_mode_requested.connect(func(_a: bool) -> void: clear_all())

func clear_all() -> void:
	for item: Dictionary in _items:
		item["active"] = false
		(item["label"] as Label).visible = false

func _on_damage_dealt(target_pos: Vector3, amount: float, is_crit: bool, from_friendly: bool) -> void:
	for item: Dictionary in _items:
		if not bool(item["active"]):
			item["active"] = true
			item["world_pos"] = target_pos
			item["age"] = 0.0
			var lbl: Label = item["label"] as Label
			lbl.text = "%d%s" % [int(roundf(amount)), "!" if is_crit else ""]
			lbl.add_theme_color_override("font_color", Color(1.0, 0.84, 0.36) if (from_friendly and is_crit) else (Color(0.96, 0.94, 0.88) if from_friendly else Color(0.96, 0.38, 0.32)))
			lbl.visible = true
			return

func _process(delta: float) -> void:
	var cam: Camera3D = get_viewport().get_camera_3d()
	if cam == null:
		return
	for item: Dictionary in _items:
		if not bool(item["active"]):
			continue
		var age: float = float(item["age"]) + delta
		item["age"] = age
		var lbl: Label = item["label"] as Label
		if age >= 0.85:
			item["active"] = false
			lbl.visible = false
			continue
		var wp: Vector3 = (item["world_pos"] as Vector3) + Vector3(0.0, age * 1.35, 0.0)
		if cam.is_position_behind(wp):
			lbl.visible = false
			continue
		lbl.visible = true
		lbl.position = cam.unproject_position(wp) - Vector2(14.0, 10.0)
		lbl.modulate.a = clampf(1.0 - (age / 0.85), 0.0, 1.0)

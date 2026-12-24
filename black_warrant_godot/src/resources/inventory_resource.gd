class_name InventoryResource
extends Resource
## InventoryResource — Pure data slot inventory emitting slot_changed(index) (Rule #213).

signal slot_changed(index: int)
signal equipped_changed(slot_name: String, weapon: WeaponData)

@export var max_slots: int = 8
@export var slots: Array[WeaponData] = []
var active_right_index: int = 0
var active_left_index: int = -1

func populate_eldar_armory() -> void:
	slots.clear()
	slots.append(WeaponData.make_preset("wpn_garamov_longsword"))
	slots.append(WeaponData.make_preset("wpn_black_banner_halberd"))
	slots.append(WeaponData.make_preset("wpn_heavy_crossbow"))
	slots.append(WeaponData.make_preset("wpn_kite_shield"))
	slots.append(WeaponData.make_preset("wpn_war_standard"))
	active_right_index = 0
	active_left_index = 3
	for i: int in range(slots.size()):
		slot_changed.emit(i)

func equip_slot(index: int) -> WeaponData:
	if index < 0 or index >= slots.size():
		return null
	var w: WeaponData = slots[index]
	if w.socket_bone == &"weapon_socket_l":
		active_left_index = index
		equipped_changed.emit("left", w)
	else:
		active_right_index = index
		equipped_changed.emit("right", w)
	slot_changed.emit(index)
	return w

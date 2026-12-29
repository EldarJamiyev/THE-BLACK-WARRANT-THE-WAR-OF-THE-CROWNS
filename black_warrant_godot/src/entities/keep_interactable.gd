class_name KeepInteractable
extends StaticBody3D
## KeepInteractable — Strongly-typed Layer-6 Great Hall interactable trigger (Armory, Vargan, War Table, Archive Lectern).

var interact_label: String = ""
var interact_callback: Callable = Callable()
var max_interact_distance: float = 2.75
var min_facing_dot: float = 0.78

func configure(label_text: String, cb: Callable, max_dist: float = 2.75, min_dot: float = 0.78) -> void:
	interact_label = label_text
	interact_callback = cb
	max_interact_distance = max_dist
	min_facing_dot = min_dot
	collision_layer = (1 << 5) # Layer 6: Interact
	collision_mask = 0

func get_interact_label() -> String:
	return interact_label

func on_interact(player: Node) -> void:
	if interact_callback.is_valid():
		interact_callback.call(player)

class_name DestructibleShield
extends RefCounted
## DestructibleShield — Progressive Shield Durability, Splinter States & Embedded Arrow Tracking.
## Tracks INTACT -> SCARRED -> CRACKED -> SHATTERED states, parents stuck arrows until shatter,
## and triggers a timber-splinter burst callback upon reaching 0 HP.

signal shield_state_changed(new_state: int)
signal shield_shattered(dropped_arrows: int)

enum DamageState { INTACT = 0, SCARRED = 1, CRACKED = 2, SHATTERED = 3 }

var max_hp: float = 100.0
var hp: float = 100.0
var state: DamageState = DamageState.INTACT
var stuck_arrows: Array[Dictionary] = []
var shatter_callback: Callable = Callable()
var splinter_bursts: int = 0
var _next_arrow_id: int = 1

func reset_shield(p_max_hp: float = 100.0) -> void:
	max_hp = maxf(10.0, p_max_hp)
	hp = max_hp
	state = DamageState.INTACT
	stuck_arrows.clear()
	splinter_bursts = 0

static func classify_state(cur_hp: float, p_max_hp: float) -> DamageState:
	if cur_hp <= 0.0:
		return DamageState.SHATTERED
	var ratio: float = cur_hp / maxf(1.0, p_max_hp)
	if ratio <= 0.35:
		return DamageState.CRACKED
	if ratio <= 0.70:
		return DamageState.SCARRED
	return DamageState.INTACT

func get_state_label() -> String:
	match state:
		DamageState.SCARRED: return "SCARRED"
		DamageState.CRACKED: return "CRACKED"
		DamageState.SHATTERED: return "SHATTERED"
		_: return "INTACT"

func is_shattered() -> bool:
	return state == DamageState.SHATTERED

func embed_arrow(local_offset: Vector3, local_dir: Vector3, arrow_node: Node3D = null) -> int:
	if is_shattered():
		return -1
	var aid: int = _next_arrow_id
	_next_arrow_id += 1
	stuck_arrows.append({
		"id": aid,
		"local_offset": local_offset,
		"local_dir": local_dir.normalized() if local_dir.length_squared() > 0.0001 else Vector3.FORWARD,
		"node": arrow_node
	})
	return aid

func get_stuck_arrow_count() -> int:
	return stuck_arrows.size()

func apply_hit(damage: float, hit_kind: String = "melee") -> Dictionary:
	if is_shattered():
		return {"ok": false, "state": int(state), "shattered_now": false, "hp": 0.0}
	var mult: float = 1.35 if hit_kind == "axe" else (0.75 if hit_kind == "arrow" else 1.0)
	var applied: float = maxf(0.0, damage) * mult
	hp = maxf(0.0, hp - applied)
	var prev_state: DamageState = state
	state = classify_state(hp, max_hp)
	var shattered_now: bool = (prev_state != DamageState.SHATTERED and state == DamageState.SHATTERED)
	if state != prev_state:
		shield_state_changed.emit(int(state))
	var dropped_arrows: int = 0
	if shattered_now:
		dropped_arrows = _release_all_arrows_on_shatter()
		splinter_bursts += 1
		if shatter_callback.is_valid():
			shatter_callback.call(dropped_arrows)
		shield_shattered.emit(dropped_arrows)
	return {
		"ok": true,
		"applied_damage": applied,
		"hp": hp,
		"state": int(state),
		"state_label": get_state_label(),
		"shattered_now": shattered_now,
		"dropped_arrows": dropped_arrows
	}

func _release_all_arrows_on_shatter() -> int:
	var cnt: int = stuck_arrows.size()
	for entry: Dictionary in stuck_arrows:
		var n: Node = entry.get("node") as Node
		if n != null and is_instance_valid(n):
			n.queue_free()
	stuck_arrows.clear()
	return cnt

class_name AttackTokenManager
extends Node
## AttackTokenManager — Caps simultaneous melee attackers per target for readable tactical combat (Rule #205).

@export var max_tokens_per_target: int = 2
@export var token_ttl_sec: float = 1.6

var _active: Dictionary = {} # target_id -> Array[Dictionary {attacker_id, expires_at}]

func request_token(attacker_id: int, target_id: int) -> bool:
	var now: float = Time.get_ticks_msec() * 0.001
	var list: Array = _active.get(target_id, [])
	# Prune expired tokens
	var fresh: Array = []
	for entry: Variant in list:
		var d: Dictionary = entry as Dictionary
		if float(d.get("expires_at", 0.0)) > now:
			if int(d.get("attacker_id", -1)) == attacker_id:
				d["expires_at"] = now + token_ttl_sec
				fresh.append(d)
				_active[target_id] = fresh
				return true
			fresh.append(d)
	if fresh.size() >= max_tokens_per_target:
		_active[target_id] = fresh
		return false
	fresh.append({ "attacker_id": attacker_id, "expires_at": now + token_ttl_sec })
	_active[target_id] = fresh
	return true

func release_token(attacker_id: int, target_id: int) -> void:
	if not _active.has(target_id):
		return
	var list: Array = _active[target_id]
	var kept: Array = []
	for entry: Variant in list:
		var d: Dictionary = entry as Dictionary
		if int(d.get("attacker_id", -1)) != attacker_id:
			kept.append(d)
	_active[target_id] = kept

func clear_all() -> void:
	_active.clear()

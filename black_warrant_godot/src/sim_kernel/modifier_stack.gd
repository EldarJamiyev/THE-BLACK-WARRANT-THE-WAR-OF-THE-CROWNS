class_name ModifierStack
extends RefCounted
## ModifierStack — Deterministic additive/multiplicative modifier evaluator with source tracking & expiry.

# Structure: _modifiers[entity_id][stat_key] = Array[Dictionary]
# Each entry: { "source_id": String, "value": float, "is_mult": bool, "expires_day": int }
var _modifiers: Dictionary = {}

func add_modifier(
	entity_id: String,
	stat_key: String,
	source_id: String,
	value: float,
	is_mult: bool = false,
	expires_day: int = -1
) -> void:
	if entity_id.is_empty() or stat_key.is_empty() or source_id.is_empty():
		return
	if not _modifiers.has(entity_id):
		_modifiers[entity_id] = {}
	var entity_map: Dictionary = _modifiers[entity_id] as Dictionary
	if not entity_map.has(stat_key):
		entity_map[stat_key] = []
	var bucket: Array = entity_map[stat_key] as Array
	# Upsert if the same source_id already exists on this entity+stat.
	for i: int in range(bucket.size()):
		var entry: Dictionary = bucket[i] as Dictionary
		if str(entry.get("source_id", "")) == source_id and bool(entry.get("is_mult", false)) == is_mult:
			entry["value"] = value
			entry["expires_day"] = expires_day
			return
	bucket.append({
		"source_id": source_id,
		"value": value,
		"is_mult": is_mult,
		"expires_day": expires_day
	})

func remove_source(entity_id: String, source_id: String) -> void:
	if entity_id.is_empty() or source_id.is_empty() or not _modifiers.has(entity_id):
		return
	var entity_map: Dictionary = _modifiers[entity_id] as Dictionary
	var empty_keys: Array[String] = []
	for stat_key_v: Variant in entity_map.keys():
		var stat_key: String = str(stat_key_v)
		var bucket: Array = entity_map[stat_key] as Array
		var kept: Array = []
		for item_v: Variant in bucket:
			var item: Dictionary = item_v as Dictionary
			if str(item.get("source_id", "")) != source_id:
				kept.append(item)
		if kept.is_empty():
			empty_keys.append(stat_key)
		else:
			entity_map[stat_key] = kept
	for k: String in empty_keys:
		entity_map.erase(k)
	if entity_map.is_empty():
		_modifiers.erase(entity_id)

func expire_for_day(current_day: int) -> int:
	var removed_count: int = 0
	var empty_entities: Array[String] = []
	for entity_v: Variant in _modifiers.keys():
		var entity_id: String = str(entity_v)
		var entity_map: Dictionary = _modifiers[entity_id] as Dictionary
		var empty_stats: Array[String] = []
		for stat_v: Variant in entity_map.keys():
			var stat_key: String = str(stat_v)
			var bucket: Array = entity_map[stat_key] as Array
			var kept: Array = []
			for item_v: Variant in bucket:
				var item: Dictionary = item_v as Dictionary
				var exp_day: int = int(item.get("expires_day", -1))
				if exp_day >= 0 and current_day >= exp_day:
					removed_count += 1
				else:
					kept.append(item)
			if kept.is_empty():
				empty_stats.append(stat_key)
			else:
				entity_map[stat_key] = kept
		for sk: String in empty_stats:
			entity_map.erase(sk)
		if entity_map.is_empty():
			empty_entities.append(entity_id)
	for eid: String in empty_entities:
		_modifiers.erase(eid)
	return removed_count

func evaluate(entity_id: String, stat_key: String, base_value: float) -> float:
	if not _modifiers.has(entity_id):
		return base_value
	var entity_map: Dictionary = _modifiers[entity_id] as Dictionary
	if not entity_map.has(stat_key):
		return base_value
	var flat_sum: float = 0.0
	var mult_sum: float = 0.0
	var bucket: Array = entity_map[stat_key] as Array
	for item_v: Variant in bucket:
		var item: Dictionary = item_v as Dictionary
		var val: float = float(item.get("value", 0.0))
		if bool(item.get("is_mult", false)):
			mult_sum += val
		else:
			flat_sum += val
	return (base_value + flat_sum) * (1.0 + mult_sum)

func get_breakdown(entity_id: String, stat_key: String) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	if not _modifiers.has(entity_id):
		return result
	var entity_map: Dictionary = _modifiers[entity_id] as Dictionary
	if not entity_map.has(stat_key):
		return result
	var bucket: Array = entity_map[stat_key] as Array
	for item_v: Variant in bucket:
		var item: Dictionary = item_v as Dictionary
		result.append({
			"source_id": str(item.get("source_id", "")),
			"value": float(item.get("value", 0.0)),
			"is_mult": bool(item.get("is_mult", false)),
			"expires_day": int(item.get("expires_day", -1))
		})
	return result

func clear_all() -> void:
	_modifiers.clear()

func serialize() -> Dictionary:
	return {
		"modifiers": _modifiers.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	_modifiers.clear()
	if d.is_empty():
		return
	var raw: Variant = d.get("modifiers", {})
	if typeof(raw) != TYPE_DICTIONARY:
		return
	var raw_dict: Dictionary = raw as Dictionary
	for entity_v: Variant in raw_dict.keys():
		var entity_id: String = str(entity_v)
		var em_raw: Variant = raw_dict[entity_v]
		if typeof(em_raw) != TYPE_DICTIONARY:
			continue
		var entity_map: Dictionary = {}
		var em_dict: Dictionary = em_raw as Dictionary
		for stat_v: Variant in em_dict.keys():
			var stat_key: String = str(stat_v)
			var arr_raw: Variant = em_dict[stat_v]
			if typeof(arr_raw) != TYPE_ARRAY:
				continue
			var clean_bucket: Array = []
			for entry_v: Variant in (arr_raw as Array):
				if typeof(entry_v) != TYPE_DICTIONARY:
					continue
				var e: Dictionary = entry_v as Dictionary
				var src_id: String = str(e.get("source_id", ""))
				if src_id.is_empty():
					continue
				clean_bucket.append({
					"source_id": src_id,
					"value": float(e.get("value", 0.0)),
					"is_mult": bool(e.get("is_mult", false)),
					"expires_day": int(e.get("expires_day", -1))
				})
			if not clean_bucket.is_empty():
				entity_map[stat_key] = clean_bucket
		if not entity_map.is_empty():
			_modifiers[entity_id] = entity_map

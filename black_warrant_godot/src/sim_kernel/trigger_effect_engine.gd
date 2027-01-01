class_name TriggerEffectEngine
extends RefCounted
## TriggerEffectEngine — Pure declarative JSON condition evaluator and atomic effect executor.

const KNOWN_EFFECTS: Array[String] = [
	"add_opinion", "grant_title", "revoke_title", "add_stress", "add_dread",
	"add_tyranny", "add_legitimacy", "add_prestige", "add_piety", "add_renown",
	"add_hook", "discover_secret", "add_trait", "remove_trait", "start_scheme",
	"modify_contract", "declare_war", "award_artifact", "fire_event"
]

var _handlers: Dictionary = {}

func register_handler(effect_name: String, cb: Callable) -> void:
	if effect_name.is_empty() or not cb.is_valid():
		return
	_handlers[effect_name] = cb

func evaluate_trigger(trigger: Dictionary, scope: Dictionary) -> bool:
	if trigger.is_empty():
		return true
	for key_v: Variant in trigger.keys():
		var key: String = str(key_v)
		var val: Variant = trigger[key_v]
		if not _eval_single_clause(key, val, scope):
			return false
	return true

func _eval_single_clause(key: String, val: Variant, scope: Dictionary) -> bool:
	match key:
		"all_of":
			if typeof(val) != TYPE_ARRAY:
				return false
			for sub_v: Variant in (val as Array):
				if typeof(sub_v) != TYPE_DICTIONARY or not evaluate_trigger(sub_v as Dictionary, scope):
					return false
			return true
		"any_of":
			if typeof(val) != TYPE_ARRAY:
				return false
			for sub_v: Variant in (val as Array):
				if typeof(sub_v) == TYPE_DICTIONARY and evaluate_trigger(sub_v as Dictionary, scope):
					return true
			return false
		"not":
			if typeof(val) != TYPE_DICTIONARY:
				return false
			return not evaluate_trigger(val as Dictionary, scope)
		"gt", "gte", "lt", "lte", "eq", "neq":
			return _eval_comparison(key, val, scope)
		"has_trait":
			return _has_in_list(scope, "traits", val)
		"has_hook":
			return _has_in_list(scope, "hooks", val)
		"holds_title":
			return _has_in_list(scope, "titles", val)
		"has_claim":
			return _has_in_list(scope, "claims", val)
		"same_culture":
			return _eval_same_attr(scope, "culture_id", val)
		"same_faith":
			return _eval_same_attr(scope, "faith_id", val)
		"at_war":
			var expected: bool = bool(val)
			return bool(scope.get("at_war", false)) == expected
		"stress_gte":
			return float(scope.get("stress", 0.0)) >= float(val)
		_:
			return _resolve_value(scope, key) == val

func _eval_comparison(op: String, spec: Variant, scope: Dictionary) -> bool:
	var lhs: Variant = null
	var rhs: Variant = null
	if typeof(spec) == TYPE_DICTIONARY:
		var d: Dictionary = spec as Dictionary
		var field_key: String = str(d.get("key", ""))
		lhs = _resolve_value(scope, field_key)
		rhs = d.get("value", 0)
	elif typeof(spec) == TYPE_ARRAY and (spec as Array).size() >= 2:
		var arr: Array = spec as Array
		lhs = _resolve_value(scope, str(arr[0]))
		rhs = arr[1]
	else:
		return false
	match op:
		"eq": return lhs == rhs
		"neq": return lhs != rhs
	if lhs == null or rhs == null:
		return false
	if typeof(lhs) != TYPE_INT and typeof(lhs) != TYPE_FLOAT:
		return false
	if typeof(rhs) != TYPE_INT and typeof(rhs) != TYPE_FLOAT:
		return false
	match op:
		"gt": return float(lhs) > float(rhs)
		"gte": return float(lhs) >= float(rhs)
		"lt": return float(lhs) < float(rhs)
		"lte": return float(lhs) <= float(rhs)
	return false

func _resolve_value(scope: Dictionary, key: String) -> Variant:
	if key.is_empty():
		return null
	if scope.has(key):
		return scope[key]
	var parts: PackedStringArray = key.split(".")
	var cursor: Variant = scope
	for p: String in parts:
		if typeof(cursor) == TYPE_DICTIONARY and (cursor as Dictionary).has(p):
			cursor = (cursor as Dictionary)[p]
		else:
			return null
	return cursor

func _has_in_list(scope: Dictionary, list_key: String, target: Variant) -> bool:
	var items: Variant = scope.get(list_key, [])
	if typeof(items) != TYPE_ARRAY:
		return false
	var target_s: String = str(target)
	for item_v: Variant in (items as Array):
		if str(item_v) == target_s:
			return true
	return false

func _eval_same_attr(scope: Dictionary, attr_key: String, val: Variant) -> bool:
	if typeof(val) == TYPE_DICTIONARY:
		var d: Dictionary = val as Dictionary
		var a: Variant = _resolve_value(scope, str(d.get("left", attr_key)))
		var b: Variant = _resolve_value(scope, str(d.get("right", "target_" + attr_key)))
		return a != null and str(a) == str(b)
	var actor_val: Variant = scope.get(attr_key, "")
	var other_val: Variant = scope.get("target_" + attr_key, val)
	return str(actor_val) == str(other_val) and not str(actor_val).is_empty()

func execute_effects(effects: Array, scope: Dictionary) -> Dictionary:
	var applied: int = 0
	var log_lines: Array[String] = []
	for eff_v: Variant in effects:
		if typeof(eff_v) != TYPE_DICTIONARY:
			continue
		var eff: Dictionary = eff_v as Dictionary
		var eff_name: String = str(eff.get("type", eff.get("effect", "")))
		if eff_name.is_empty():
			continue
		if _handlers.has(eff_name):
			var cb: Callable = _handlers[eff_name] as Callable
			if cb.is_valid():
				cb.call(eff, scope)
				applied += 1
				log_lines.append("applied:%s" % eff_name)
				continue
		var line: String = _apply_builtin_effect(eff_name, eff, scope)
		if not line.is_empty():
			applied += 1
			log_lines.append(line)
	return {
		"applied": applied,
		"log": log_lines
	}

func _apply_builtin_effect(eff_name: String, eff: Dictionary, scope: Dictionary) -> String:
	var delta: int = int(eff.get("value", eff.get("delta", eff.get("amount", 0))))
	match eff_name:
		"add_opinion":
			return _apply_numeric(scope, "opinion", delta, eff_name, -100, 100)
		"grant_title":
			return _add_list_entry(scope, "titles", str(eff.get("title_id", eff.get("value", ""))), eff_name)
		"revoke_title":
			return _remove_list_entry(scope, "titles", str(eff.get("title_id", eff.get("value", ""))), eff_name)
		"add_stress":
			return _apply_numeric(scope, "stress", delta, eff_name, 0, 300)
		"add_dread":
			return _apply_numeric(scope, "dread", delta, eff_name, 0, 100)
		"add_tyranny":
			return _apply_numeric(scope, "tyranny", delta, eff_name, 0, 200)
		"add_legitimacy":
			return _apply_numeric(scope, "legitimacy", delta, eff_name, 0, 5)
		"add_prestige":
			return _apply_numeric(scope, "prestige", delta, eff_name, -10000, 100000)
		"add_piety":
			return _apply_numeric(scope, "piety", delta, eff_name, -10000, 100000)
		"add_renown":
			return _apply_numeric(scope, "renown", delta, eff_name, 0, 100000)
		"add_hook":
			return _add_list_entry(scope, "hooks", str(eff.get("hook_id", eff.get("target_id", eff.get("value", "")))), eff_name)
		"discover_secret":
			return _add_list_entry(scope, "discovered_secrets", str(eff.get("secret_id", eff.get("value", ""))), eff_name)
		"add_trait":
			return _add_list_entry(scope, "traits", str(eff.get("trait_id", eff.get("value", ""))), eff_name)
		"remove_trait":
			return _remove_list_entry(scope, "traits", str(eff.get("trait_id", eff.get("value", ""))), eff_name)
		"start_scheme":
			return _add_list_entry(scope, "active_schemes", str(eff.get("scheme_id", eff.get("value", ""))), eff_name)
		"modify_contract":
			var contracts: Dictionary = _ensure_dict(scope, "contracts")
			var cid: String = str(eff.get("contract_id", eff.get("target_id", "default")))
			contracts[cid] = str(eff.get("tier", eff.get("value", "modified")))
			return "modify_contract:%s=%s" % [cid, str(contracts[cid])]
		"declare_war":
			scope["at_war"] = true
			var target: String = str(eff.get("target_id", eff.get("value", "")))
			if not target.is_empty():
				_add_list_entry(scope, "wars", target, eff_name)
			return "declare_war:%s" % target
		"award_artifact":
			return _add_list_entry(scope, "artifacts", str(eff.get("artifact_id", eff.get("value", ""))), eff_name)
		"fire_event":
			return _add_list_entry(scope, "fired_events", str(eff.get("event_id", eff.get("value", ""))), eff_name)
	return ""

func _apply_numeric(scope: Dictionary, key: String, delta: int, label: String, min_v: int, max_v: int) -> String:
	var next_v: int = clampi(int(scope.get(key, 0)) + delta, min_v, max_v)
	scope[key] = next_v
	return "%s:%+d->%d" % [label, delta, next_v]

func _add_list_entry(scope: Dictionary, list_key: String, item: String, label: String) -> String:
	if item.is_empty():
		return ""
	if not scope.has(list_key) or typeof(scope[list_key]) != TYPE_ARRAY:
		scope[list_key] = []
	var arr: Array = scope[list_key] as Array
	if not arr.has(item):
		arr.append(item)
	return "%s:%s" % [label, item]

func _remove_list_entry(scope: Dictionary, list_key: String, item: String, label: String) -> String:
	if item.is_empty() or not scope.has(list_key) or typeof(scope[list_key]) != TYPE_ARRAY:
		return ""
	var arr: Array = scope[list_key] as Array
	var idx: int = arr.find(item)
	if idx >= 0:
		arr.remove_at(idx)
		return "%s:%s" % [label, item]
	return ""

func _ensure_dict(scope: Dictionary, key: String) -> Dictionary:
	if not scope.has(key) or typeof(scope[key]) != TYPE_DICTIONARY:
		scope[key] = {}
	return scope[key] as Dictionary

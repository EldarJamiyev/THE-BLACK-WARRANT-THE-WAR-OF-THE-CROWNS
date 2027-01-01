class_name OnActionBus
extends RefCounted
## OnActionBus — Pulse-driven event dispatch bus for simulation hooks and weighted event catalogs.

const VALID_PULSES: Array[String] = [
	"on_daily",
	"on_monthly",
	"on_yearly",
	"on_birth",
	"on_coming_of_age",
	"on_death",
	"on_succession",
	"on_title_gain",
	"on_marriage",
	"on_scheme_complete",
	"on_war_end",
	"on_travel_waypoint",
	"on_stress_break",
	"on_faction_ultimatum",
	"on_activity_phase"
]

var trigger_engine: RefCounted = null
var _events_by_pulse: Dictionary = {}
var _listeners: Dictionary = {}
var _loaded_event_count: int = 0

func load_event_catalog(events: Array) -> void:
	for ev_v: Variant in events:
		if typeof(ev_v) != TYPE_DICTIONARY:
			continue
		var ev: Dictionary = ev_v as Dictionary
		var pulse: String = str(ev.get("pulse", ev.get("on_action", "")))
		if pulse.is_empty():
			continue
		if not _events_by_pulse.has(pulse):
			_events_by_pulse[pulse] = []
		(_events_by_pulse[pulse] as Array).append(ev.duplicate(true))
		_loaded_event_count += 1

func clear_catalog() -> void:
	_events_by_pulse.clear()
	_loaded_event_count = 0

func register_listener(pulse: String, cb: Callable) -> void:
	if pulse.is_empty() or not cb.is_valid():
		return
	if not _listeners.has(pulse):
		_listeners[pulse] = []
	var bucket: Array = _listeners[pulse] as Array
	if not bucket.has(cb):
		bucket.append(cb)

func fire_pulse(pulse: String, scope: Dictionary, rng: RandomNumberGenerator = null) -> Array[Dictionary]:
	var triggered: Array[Dictionary] = []
	if pulse.is_empty():
		return triggered

	if _listeners.has(pulse):
		var listeners: Array = _listeners[pulse] as Array
		for cb_v: Variant in listeners:
			var cb: Callable = cb_v as Callable
			if cb.is_valid():
				cb.call(pulse, scope)

	if not _events_by_pulse.has(pulse):
		return triggered

	var candidates: Array[Dictionary] = []
	var raw_events: Array = _events_by_pulse[pulse] as Array
	var active_trigger_engine: RefCounted = trigger_engine
	if active_trigger_engine == null and scope.has("trigger_engine") and scope["trigger_engine"] is RefCounted:
		active_trigger_engine = scope["trigger_engine"] as RefCounted

	for ev_v: Variant in raw_events:
		var ev: Dictionary = ev_v as Dictionary
		var trig: Variant = ev.get("trigger", {})
		var passes: bool = true
		if typeof(trig) == TYPE_DICTIONARY and not (trig as Dictionary).is_empty() and active_trigger_engine != null:
			passes = bool(active_trigger_engine.call("evaluate_trigger", trig as Dictionary, scope))
		if passes:
			var chance: float = clampf(float(ev.get("chance", 1.0)), 0.0, 1.0)
			if chance < 1.0 and rng != null:
				if rng.randf() > chance:
					continue
			candidates.append(ev)

	if candidates.is_empty():
		return triggered

	# If events declare "weight", pick one weighted event deterministically when rng is given.
	var weighted: Array[Dictionary] = []
	var always_fire: Array[Dictionary] = []
	var total_weight: float = 0.0
	for ev: Dictionary in candidates:
		if ev.has("weight") and float(ev.get("weight", 0.0)) > 0.0:
			weighted.append(ev)
			total_weight += float(ev.get("weight", 0.0))
		else:
			always_fire.append(ev)

	for ev: Dictionary in always_fire:
		triggered.append(ev.duplicate(true))

	if not weighted.is_empty():
		var roll: float = rng.randf() * total_weight if rng != null else 0.0
		var acc: float = 0.0
		for ev: Dictionary in weighted:
			acc += float(ev.get("weight", 0.0))
			if roll <= acc:
				triggered.append(ev.duplicate(true))
				break

	return triggered

func get_loaded_event_count() -> int:
	return _loaded_event_count

static func is_valid_pulse(pulse: String) -> bool:
	return VALID_PULSES.has(pulse)

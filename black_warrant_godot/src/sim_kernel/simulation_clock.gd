class_name SimulationClock
extends RefCounted
## SimulationClock — Pausable 0..5 speed clock, auto-pause flags, and deterministic day accumulator.

const MIN_SPEED: int = 0
const MAX_SPEED: int = 5
# Seconds per simulated campaign day for speed levels 0..5.
const DAY_SECONDS_BY_SPEED: Array[float] = [0.0, 2.5, 1.5, 0.85, 0.45, 0.2]

var _speed: int = 0
var _last_nonzero_speed: int = 1
var _accumulator: float = 0.0
var _auto_pause_flags: Dictionary = {}

func set_speed(level: int) -> void:
	var clamped: int = clampi(level, MIN_SPEED, MAX_SPEED)
	_speed = clamped
	if clamped > 0:
		_last_nonzero_speed = clamped

func toggle_pause() -> bool:
	if _speed == 0:
		_speed = clampi(_last_nonzero_speed, 1, MAX_SPEED)
	else:
		_last_nonzero_speed = _speed
		_speed = 0
	return is_paused()

func is_paused() -> bool:
	return _speed == 0

func get_speed() -> int:
	return _speed

func step_frame(delta: float) -> int:
	if _speed <= 0 or delta <= 0.0:
		return 0
	var day_len: float = DAY_SECONDS_BY_SPEED[_speed]
	if day_len <= 0.0:
		return 0
	_accumulator += delta
	var days_elapsed: int = int(floor(_accumulator / day_len))
	if days_elapsed > 0:
		_accumulator -= float(days_elapsed) * day_len
	return days_elapsed

func set_auto_pause_flag(flag: String, enabled: bool) -> void:
	if flag.is_empty():
		return
	_auto_pause_flags[flag] = enabled

func should_auto_pause(flag: String) -> bool:
	return bool(_auto_pause_flags.get(flag, false))

func serialize() -> Dictionary:
	return {
		"speed": _speed,
		"last_nonzero_speed": _last_nonzero_speed,
		"accumulator": _accumulator,
		"auto_pause_flags": _auto_pause_flags.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	if d.is_empty():
		return
	_speed = clampi(int(d.get("speed", 0)), MIN_SPEED, MAX_SPEED)
	_last_nonzero_speed = clampi(int(d.get("last_nonzero_speed", 1)), 1, MAX_SPEED)
	_accumulator = maxf(0.0, float(d.get("accumulator", 0.0)))
	_auto_pause_flags.clear()
	var raw_flags: Variant = d.get("auto_pause_flags", {})
	if typeof(raw_flags) == TYPE_DICTIONARY:
		for k_v: Variant in (raw_flags as Dictionary).keys():
			_auto_pause_flags[str(k_v)] = bool((raw_flags as Dictionary)[k_v])

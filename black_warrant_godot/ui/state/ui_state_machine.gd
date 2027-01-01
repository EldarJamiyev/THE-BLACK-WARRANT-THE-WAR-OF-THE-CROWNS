class_name UIStateMachine
extends RefCounted
## UIStateMachine — Explicit 11-state UI transition manager, blocking guard, and layered Escape unwind stack.

const STATES: Array[String] = [
	"realm",
	"character",
	"council",
	"scheme",
	"dynasty",
	"event",
	"war",
	"confirm",
	"loading",
	"empty",
	"error"
]

const BLOCKING_STATES: Array[String] = [
	"event",
	"confirm",
	"loading",
	"error"
]

const ESCAPE_ORDER: Array[String] = [
	"tooltip",
	"confirm",
	"fullscreen_dossier",
	"drawer",
	"settings",
	"realm"
]

const MAX_HISTORY: int = 32

signal state_changed(prev_state: String, next_state: String, context: Dictionary)

var _current_state: String = "realm"
var _context: Dictionary = {}
var _history: Array[String] = ["realm"]
var _layer_stack: Array[String] = []
var _safe_state: String = "realm"
var _safe_context: Dictionary = {}

func is_valid_state(s: String) -> bool:
	return STATES.has(s)

func get_state() -> String:
	return _current_state

func get_context() -> Dictionary:
	return _context.duplicate(true)

func is_blocking() -> bool:
	return BLOCKING_STATES.has(_current_state)

func transition_to(next_state: String, context: Dictionary = {}) -> bool:
	if not is_valid_state(next_state):
		return false
	var prev: String = _current_state
	_current_state = next_state
	_context = context.duplicate(true)
	_history.append(next_state)
	if _history.size() > MAX_HISTORY:
		_history.remove_at(0)
	state_changed.emit(prev, next_state, _context.duplicate(true))
	return true

func push_layer(layer_id: String) -> void:
	if layer_id.is_empty():
		return
	var existing: int = _layer_stack.find(layer_id)
	if existing >= 0:
		_layer_stack.remove_at(existing)
	_layer_stack.append(layer_id)

func pop_layer() -> String:
	if _layer_stack.is_empty():
		return ""
	return str(_layer_stack.pop_back())

func unwind_escape() -> String:
	# Unwind strictly by priority order if any matching layer is active.
	for candidate: String in ESCAPE_ORDER:
		if candidate == "realm":
			break
		var idx: int = _layer_stack.find(candidate)
		if idx >= 0:
			_layer_stack.remove_at(idx)
			if candidate == "confirm" and _current_state == "confirm":
				transition_to(_safe_state, _safe_context)
			return candidate
	if not _layer_stack.is_empty():
		return str(_layer_stack.pop_back())
	if _current_state != "realm" and _current_state != "loading":
		transition_to("realm", {})
	return "realm"

func save_safe_snapshot(state_name: String, ctx: Dictionary) -> void:
	if not is_valid_state(state_name) or BLOCKING_STATES.has(state_name):
		return
	_safe_state = state_name
	_safe_context = ctx.duplicate(true)

func recover_to_safe_state() -> String:
	var target: String = _safe_state if is_valid_state(_safe_state) else "realm"
	transition_to(target, _safe_context)
	return target

func get_history() -> Array[String]:
	return _history.duplicate()

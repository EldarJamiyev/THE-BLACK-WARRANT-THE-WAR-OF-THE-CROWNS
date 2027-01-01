class_name CampaignUIStateMachine
extends RefCounted
## Deterministic UI state owner for the eleven PC workspace states in the House Garamov brief.
## It tracks task ownership and safe return routes; MainUI remains the sole visual scene coordinator.

signal state_changed(previous_state: String, current_state: String, owner_id: String, payload: Dictionary)
signal transition_rejected(requested_state: String, reason: String)

const STATE_IDS: PackedStringArray = [
	"realm", "character", "council", "scheme", "dynasty", "event",
	"war", "confirm", "loading", "empty", "error"
]
const BLOCKING_STATES: PackedStringArray = ["event", "confirm", "loading", "error"]

var current_state: String = "realm"
var current_owner: String = "realm"
var current_payload: Dictionary = {}
var _history: Array[Dictionary] = []
var _max_history: int = 24

func transition(next_state: String, owner_id: String = "", payload: Dictionary = {}, push_current: bool = true, force: bool = false) -> bool:
	if not STATE_IDS.has(next_state):
		transition_rejected.emit(next_state, "unknown_state")
		return false
	if current_state == "event" and not bool(current_payload.get("allow_defer", false)) and next_state != "event" and not force:
		transition_rejected.emit(next_state, "mandatory_event_blocks_transition")
		return false
	if current_state == "loading" and next_state != "loading" and not force:
		transition_rejected.emit(next_state, "loading_transition_is_owned_by_completion")
		return false
	var previous: String = current_state
	if push_current and previous != next_state:
		_history.append({
			"state": current_state,
			"owner": current_owner,
			"payload": current_payload.duplicate(true)
		})
		while _history.size() > _max_history:
			_history.pop_front()
	current_state = next_state
	current_owner = owner_id if not owner_id.is_empty() else next_state
	current_payload = payload.duplicate(true)
	state_changed.emit(previous, current_state, current_owner, current_payload.duplicate(true))
	return true

func return_to_previous(reason: String = "close") -> bool:
	if current_state == "event" and not bool(current_payload.get("allow_defer", false)):
		transition_rejected.emit("realm", "mandatory_event_has_no_safe_defer")
		return false
	if current_state == "loading":
		transition_rejected.emit("realm", "loading_cannot_be_dismissed")
		return false
	var previous: String = current_state
	if not _history.is_empty():
		var prior: Dictionary = _history.pop_back()
		current_state = str(prior.get("state", "realm"))
		current_owner = str(prior.get("owner", current_state))
		current_payload = (prior.get("payload", {}) as Dictionary).duplicate(true)
	else:
		current_state = "realm"
		current_owner = "realm"
		current_payload.clear()
	state_changed.emit(previous, current_state, current_owner, current_payload.duplicate(true))
	return true

func cancel_confirmation() -> bool:
	if current_state != "confirm":
		return false
	return return_to_previous("cancel")

func complete_loading(next_state: String = "") -> bool:
	if current_state != "loading":
		return false
	var target: String = next_state
	if target.is_empty() and not _history.is_empty():
		target = str((_history.back() as Dictionary).get("state", "realm"))
	if target.is_empty():
		target = "realm"
	return _restore_previous_state(target, "loading_complete")

func resolve_event() -> bool:
	if current_state != "event":
		return false
	return _restore_previous_state("", "event_resolved")

func finish_confirmation() -> bool:
	if current_state != "confirm":
		return false
	return _restore_previous_state("", "confirmation_finished")

func _restore_previous_state(forced_state: String = "", owner_override: String = "") -> bool:
	var previous: String = current_state
	if not forced_state.is_empty():
		current_state = forced_state
		current_owner = owner_override if not owner_override.is_empty() else forced_state
		current_payload.clear()
		if not _history.is_empty() and str((_history.back() as Dictionary).get("state", "")) == forced_state:
			_history.pop_back()
	else:
		if not _history.is_empty():
			var prior: Dictionary = _history.pop_back()
			current_state = str(prior.get("state", "realm"))
			current_owner = str(prior.get("owner", current_state))
			current_payload = (prior.get("payload", {}) as Dictionary).duplicate(true)
		else:
			current_state = "realm"
			current_owner = "realm"
			current_payload.clear()
	state_changed.emit(previous, current_state, current_owner, current_payload.duplicate(true))
	return true

func can_escape() -> bool:
	if current_state == "event":
		return bool(current_payload.get("allow_defer", false))
	if current_state == "loading":
		return false
	return true

func history_size() -> int:
	return _history.size()

func is_blocking() -> bool:
	return BLOCKING_STATES.has(current_state)

func reset() -> void:
	var previous: String = current_state
	_history.clear()
	current_state = "realm"
	current_owner = "realm"
	current_payload.clear()
	state_changed.emit(previous, "realm", "realm", {})

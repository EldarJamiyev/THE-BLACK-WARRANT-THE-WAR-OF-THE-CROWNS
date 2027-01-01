class_name UIStateTester
extends PanelContainer
## F9 development harness. Each state button calls MainUI's real state route.
signal state_requested(state_id: String)
signal close_requested()

const STATE_LABELS: Array[Array] = [
	["realm", "REALM"], ["character", "CHARACTER"], ["council", "COUNCIL"],
	["scheme", "SCHEME"], ["dynasty", "DYNASTY"], ["event", "EVENT"],
	["war", "WAR"], ["confirm", "CONFIRM"], ["loading", "LOADING"],
	["empty", "EMPTY"], ["error", "ERROR"]
]
var _buttons: Dictionary = {}
var _status: Label

func _ready() -> void:
	name = "F9UIStateVerificationBar"
	custom_minimum_size = Vector2(660, 0)
	add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 5)
	add_child(root)
	var header := HBoxContainer.new()
	root.add_child(header)
	var title := Label.new()
	title.text = "PC UI STATE VERIFIER · F9"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_display_label(title, 12, UITokens.BRASS_BRIGHT)
	header.add_child(title)
	_status = Label.new()
	_status.text = "REALM"
	UITokens.style_mono_label(_status, 10, UITokens.IVORY)
	header.add_child(_status)
	var close := Button.new()
	close.text = "×"
	close.custom_minimum_size = Vector2(30, 26)
	close.pressed.connect(func() -> void: close_requested.emit())
	header.add_child(close)
	var row := HFlowContainer.new()
	row.add_theme_constant_override("h_separation", 4)
	row.add_theme_constant_override("v_separation", 4)
	root.add_child(row)
	for spec: Array in STATE_LABELS:
		var state_id: String = str(spec[0])
		var button := Button.new()
		button.text = str(spec[1])
		button.custom_minimum_size = Vector2(90, 28)
		button.focus_mode = Control.FOCUS_ALL
		button.tooltip_text = "Preview the %s UI state" % state_id
		button.pressed.connect(func() -> void: state_requested.emit(state_id))
		row.add_child(button)
		_buttons[state_id] = button
	var note := Label.new()
	note.text = "QA-only route previews. EVENT is blocking unless deferred; CONFIRM starts on Cancel; LOADING completes automatically."
	note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(note, 9, UITokens.IVORY_MUTED)
	root.add_child(note)

func set_active_state(state_id: String) -> void:
	_status.text = state_id.to_upper()
	for key: Variant in _buttons.keys():
		var button: Button = _buttons[key] as Button
		button.disabled = str(key) == state_id

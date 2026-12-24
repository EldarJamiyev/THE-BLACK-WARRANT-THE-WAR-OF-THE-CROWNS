class_name DevConsole
extends PanelContainer
## DevConsole — Lightweight developer command console toggled with ` (Rule #219).

signal command_submitted(cmd: String, args: PackedStringArray)

var log_lbl: RichTextLabel
var input_edit: LineEdit

func _ready() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_TOP_WIDE)
	offset_left = 180
	offset_right = -180
	offset_top = 60
	offset_bottom = 320

	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.04, 0.04, 0.05, 0.94)
	sb.border_color = Color(0.80, 0.66, 0.34, 0.90)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(5)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	add_theme_stylebox_override("panel", sb)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 6)
	add_child(vb)

	log_lbl = RichTextLabel.new()
	log_lbl.size_flags_vertical = Control.SIZE_EXPAND_FILL
	log_lbl.text = "Black Warrant Dev Console — commands: help, telemetry, keep, battle, timescale <val>, fps, orphans"
	vb.add_child(log_lbl)

	input_edit = LineEdit.new()
	input_edit.placeholder_text = "Enter command..."
	input_edit.text_submitted.connect(_on_submit)
	vb.add_child(input_edit)

	Events.dev_console_toggled.connect(_on_toggle)

func _on_toggle(v: bool) -> void:
	visible = v
	if visible:
		input_edit.grab_focus()

func _on_submit(raw: String) -> void:
	var txt: String = raw.strip_edges()
	input_edit.text = ""
	if txt.is_empty():
		return
	var parts: PackedStringArray = txt.split(" ", false)
	var cmd: String = parts[0].to_lower()
	var args: PackedStringArray = parts.slice(1)
	match cmd:
		"help":
			append_line("Commands: help | telemetry | keep | battle | timescale <0.2..3.0> | fps | orphans")
		"telemetry":
			Events.telemetry_toggled.emit(true)
			append_line("Telemetry HUD enabled.")
		"keep":
			Events.keep_mode_requested.emit(true)
			append_line("Entering Blackthorne Keep Great Hall...")
		"battle":
			Events.battle_requested.emit("Console Skirmish Vanguard")
			append_line("Launching 3D Tactical Bridge Battle...")
		"timescale":
			var ts: float = clampf(float(args[0]) if args.size() > 0 else 1.0, 0.1, 4.0)
			Engine.time_scale = ts
			append_line("Engine.time_scale = %.2f" % ts)
		"fps":
			append_line("FPS: %.1f" % Performance.get_monitor(Performance.TIME_FPS))
		"orphans":
			append_line("Orphan nodes: %d" % int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT)))
		_:
			command_submitted.emit(cmd, args)
			append_line("Executed: %s" % txt)

func append_line(line: String) -> void:
	log_lbl.text += "\n" + line

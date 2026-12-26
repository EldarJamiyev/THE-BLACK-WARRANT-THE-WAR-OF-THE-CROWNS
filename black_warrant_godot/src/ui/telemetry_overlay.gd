class_name TelemetryOverlay
extends PanelContainer
## TelemetryOverlay — Live performance & invariant monitor (FPS, ms, draw calls <1500, orphan nodes == 0, grip distance).

var lbl_metrics: Label
var _timer: float = 0.0

func _ready() -> void:
	visible = false
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	# Anchor cleanly at top-right below the Campaign Clock so bottom-left quick-jump dock is NEVER blocked!
	set_anchors_preset(Control.PRESET_TOP_RIGHT)
	offset_left = -396
	offset_right = -16
	offset_top = 74
	offset_bottom = 186

	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.045, 0.04, 0.86)
	sb.border_color = Color(0.74, 0.60, 0.30, 0.85)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(4)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	add_theme_stylebox_override("panel", sb)

	lbl_metrics = Label.new()
	lbl_metrics.add_theme_font_size_override("font_size", 12)
	lbl_metrics.add_theme_color_override("font_color", Color(0.94, 0.90, 0.78))
	add_child(lbl_metrics)

	Events.telemetry_toggled.connect(func(v: bool) -> void: visible = v)

func _process(delta: float) -> void:
	if not visible:
		return
	_timer += delta
	if _timer < 0.2:
		return
	_timer = 0.0
	var fps: float = Performance.get_monitor(Performance.TIME_FPS)
	var frame_ms: float = Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0
	var orphans: int = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
	var draw_calls: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var ag_str: String = AdaptiveGraphics.get_summary_badge()
	lbl_metrics.text = "Godot 4.8 Vulkan Forward+ · %s\nFPS: %.0f  (%.1f ms · EMA %.1f ms)\nDraw Calls: %d / 1500\nOrphan Nodes: %d  |  Input: %s" % [
		ag_str, fps, frame_ms, AdaptiveGraphics.ema_frame_ms, draw_calls, orphans, "Gamepad" if Events.using_gamepad else "KBM"
	]

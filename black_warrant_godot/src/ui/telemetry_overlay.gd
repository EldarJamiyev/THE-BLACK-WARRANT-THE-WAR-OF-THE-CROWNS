class_name TelemetryOverlay
extends PanelContainer
## TelemetryOverlay — Live performance & invariant monitor (FPS, ms, p95, VRAM MB, Draw Calls <1500, Orphans == 0).
## Syncs directly with GameSettings.telemetry_enabled on boot, [F3]/[F12], and Settings toggles.

var lbl_metrics: Label
var _timer: float = 0.0
var _frame_samples: PackedFloat32Array = PackedFloat32Array()
var _sample_cursor: int = 0

func _ready() -> void:
	visible = GameSettings.telemetry_enabled
	z_index = 120
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_TOP_WIDE)
	anchor_left = 0.5
	anchor_right = 0.5
	anchor_top = 0.0
	anchor_bottom = 0.0
	offset_left = -320
	offset_right = 320
	offset_top = 74
	offset_bottom = 102

	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.045, 0.04, 0.90)
	sb.border_color = Color(0.78, 0.63, 0.32, 0.92)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(4)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	add_theme_stylebox_override("panel", sb)

	lbl_metrics = Label.new()
	lbl_metrics.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_metrics.add_theme_font_size_override("font_size", 11)
	lbl_metrics.add_theme_color_override("font_color", Color(0.96, 0.92, 0.80))
	add_child(lbl_metrics)

	_frame_samples.resize(60)
	for i: int in range(60):
		_frame_samples[i] = 16.6

	Events.telemetry_toggled.connect(func(v: bool) -> void:
		GameSettings.telemetry_enabled = v
		visible = v
		if v:
			_refresh_metrics_label()
	)
	Events.settings_changed.connect(func() -> void:
		visible = GameSettings.telemetry_enabled
		if visible:
			_refresh_metrics_label()
	)
	_refresh_metrics_label()

func _process(delta: float) -> void:
	_frame_samples[_sample_cursor] = clampf(delta * 1000.0, 0.5, 200.0)
	_sample_cursor = (_sample_cursor + 1) % _frame_samples.size()
	if not visible:
		return
	_timer += delta
	if _timer < 0.2:
		return
	_timer = 0.0
	_refresh_metrics_label()

func _compute_p95_ms() -> float:
	var arr: Array[float] = []
	arr.resize(_frame_samples.size())
	for i: int in range(_frame_samples.size()):
		arr[i] = _frame_samples[i]
	arr.sort()
	var idx: int = clampi(int(float(arr.size()) * 0.95), 0, arr.size() - 1)
	return arr[idx]

func _refresh_metrics_label() -> void:
	if lbl_metrics == null:
		return
	var fps: float = Performance.get_monitor(Performance.TIME_FPS)
	var orphans: int = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
	var draw_calls: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var vram_mb: float = float(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED)) / (1024.0 * 1024.0)
	var p95_ms: float = _compute_p95_ms()
	var ag_str: String = AdaptiveGraphics.get_summary_badge()
	lbl_metrics.text = "%s  |  %.0f FPS (%.1fms · p95 %.1fms)  |  VRAM %.0fMB  |  DC %d  |  Orph %d" % [
		ag_str, fps, AdaptiveGraphics.ema_frame_ms, p95_ms, vram_mb, draw_calls, orphans
	]

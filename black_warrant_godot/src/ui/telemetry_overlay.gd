class_name TelemetryOverlay
extends PanelContainer
## TelemetryOverlay — Live performance & invariant monitor on CanvasLayer(95).
## Binds to GameSettings.show_telemetry (graceful fallback to telemetry_enabled) and [F3] toggle.
## Displays: FPS | ms | p95 | VRAM MB | Draw Calls | Render Scale % | Active Skinned Rigs | Active VAT Troops
## with >= 7:1 WCAG contrast on dark oak/obsidian translucent backing.

const REFRESH_INTERVAL_S: float = 0.20

static var _show_tel_prop_checked: bool = false
static var _has_show_tel_prop: bool = false

var lbl_metrics: Label = null
var _timer: float = 0.0
var _ema_frame_ms: float = 16.6
var _frame_samples: PackedFloat32Array = PackedFloat32Array()
var _sample_cursor: int = 0
var _sorted_scratch: Array[float] = []
var _scene_roots: Array[Node] = []
var _scan_stack: Array[Node] = []
var _skel_lod_script: Script = null
var _skel_lod_has_rig_counter: bool = false
var _skel_lod_has_vat_counter: bool = false

static func _check_show_telemetry_property() -> bool:
	if _show_tel_prop_checked:
		return _has_show_tel_prop
	_show_tel_prop_checked = true
	_has_show_tel_prop = false
	var gs_script: GDScript = GameSettings
	for prop: Dictionary in gs_script.get_property_list():
		if str(prop.get("name", "")) == "show_telemetry":
			_has_show_tel_prop = true
			break
	if not _has_show_tel_prop:
		for prop: Dictionary in gs_script.get_script_property_list():
			if str(prop.get("name", "")) == "show_telemetry":
				_has_show_tel_prop = true
				break
	return _has_show_tel_prop

static func get_telemetry_setting() -> bool:
	if _check_show_telemetry_property():
		var gs_script: GDScript = GameSettings
		return bool(gs_script.get("show_telemetry"))
	return GameSettings.telemetry_enabled

static func set_telemetry_setting(enabled: bool) -> void:
	GameSettings.telemetry_enabled = enabled
	if _check_show_telemetry_property():
		var gs_script: GDScript = GameSettings
		gs_script.set("show_telemetry", enabled)

func bind_scene_roots(roots: Array[Node]) -> void:
	_scene_roots.clear()
	for r: Node in roots:
		if r != null and is_instance_valid(r):
			_scene_roots.append(r)

func _ready() -> void:
	visible = get_telemetry_setting()
	z_index = 120
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_TOP_WIDE)
	anchor_left = 0.5
	anchor_right = 0.5
	anchor_top = 0.0
	anchor_bottom = 0.0
	offset_left = -360
	offset_right = 360
	offset_top = 70
	offset_bottom = 96

	var sb := StyleBoxFlat.new()
	sb.bg_color = UITokens.TELEMETRY_BG
	sb.border_color = Color(UITokens.BRASS.r, UITokens.BRASS.g, UITokens.BRASS.b, 0.94)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(4)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 3
	sb.content_margin_bottom = 3
	add_theme_stylebox_override("panel", sb)

	lbl_metrics = Label.new()
	lbl_metrics.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_metrics.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lbl_metrics.mouse_filter = Control.MOUSE_FILTER_IGNORE
	UITokens.style_mono_label(lbl_metrics, 11, UITokens.TELEMETRY_INK)
	add_child(lbl_metrics)

	_frame_samples.resize(60)
	_sorted_scratch.resize(60)
	for i: int in range(60):
		_frame_samples[i] = 16.6
		_sorted_scratch[i] = 16.6

	_resolve_optional_skeleton_lod_counter()

	if Events != null:
		if not Events.telemetry_toggled.is_connected(_on_telemetry_toggled):
			Events.telemetry_toggled.connect(_on_telemetry_toggled)
		if not Events.settings_changed.is_connected(_on_settings_changed):
			Events.settings_changed.connect(_on_settings_changed)
	_refresh_metrics_label()

func _exit_tree() -> void:
	if Events != null:
		if Events.telemetry_toggled.is_connected(_on_telemetry_toggled):
			Events.telemetry_toggled.disconnect(_on_telemetry_toggled)
		if Events.settings_changed.is_connected(_on_settings_changed):
			Events.settings_changed.disconnect(_on_settings_changed)
	_scene_roots.clear()
	_scan_stack.clear()

func _resolve_optional_skeleton_lod_counter() -> void:
	const SKEL_LOD_PATH: String = "res://src/rigging/skeleton_lod_manager.gd"
	if not ResourceLoader.exists(SKEL_LOD_PATH):
		return
	_skel_lod_script = ResourceLoader.load(SKEL_LOD_PATH) as Script
	if _skel_lod_script == null:
		return
	for m: Dictionary in _skel_lod_script.get_script_method_list():
		var mname: String = str(m.get("name", ""))
		if mname == "get_active_skinned_rig_count":
			_skel_lod_has_rig_counter = true
		elif mname == "get_vat_troop_count":
			_skel_lod_has_vat_counter = true

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var kev: InputEventKey = event as InputEventKey
		if kev.pressed and not kev.echo and kev.keycode == KEY_F3:
			toggle_overlay()
			var vp: Viewport = get_viewport()
			if vp != null:
				vp.set_input_as_handled()

func toggle_overlay() -> void:
	var next_visible: bool = not visible
	set_telemetry_setting(next_visible)
	if Events != null:
		Events.telemetry_toggled.emit(next_visible)
	else:
		visible = next_visible
		if visible:
			_refresh_metrics_label()

func _on_telemetry_toggled(enabled: bool) -> void:
	set_telemetry_setting(enabled)
	visible = enabled
	if enabled:
		_refresh_metrics_label()

func _on_settings_changed() -> void:
	visible = get_telemetry_setting()
	if visible:
		_refresh_metrics_label()

func _process(delta: float) -> void:
	var dt_ms: float = clampf(delta * 1000.0, 0.5, 200.0)
	_ema_frame_ms = lerpf(_ema_frame_ms, dt_ms, 0.10)
	_frame_samples[_sample_cursor] = dt_ms
	_sample_cursor = (_sample_cursor + 1) % _frame_samples.size()
	if not visible:
		return
	_timer += delta
	if _timer < REFRESH_INTERVAL_S:
		return
	_timer = 0.0
	_refresh_metrics_label()

func _compute_p95_ms() -> float:
	var n: int = _frame_samples.size()
	if n == 0:
		return 16.6
	if _sorted_scratch.size() != n:
		_sorted_scratch.resize(n)
	for i: int in range(n):
		_sorted_scratch[i] = _frame_samples[i]
	_sorted_scratch.sort()
	var idx: int = clampi(int(float(n) * 0.95), 0, n - 1)
	return _sorted_scratch[idx]

func _count_active_rigs_and_vat() -> Vector2i:
	var rig_count: int = -1
	var vat_override: int = -1
	if _skel_lod_script != null:
		if _skel_lod_has_rig_counter:
			rig_count = int(_skel_lod_script.call("get_active_skinned_rig_count"))
		if _skel_lod_has_vat_counter:
			vat_override = int(_skel_lod_script.call("get_vat_troop_count"))
	var scanned_rigs: int = 0
	var vat_troops: int = 0
	if rig_count < 0 or vat_override <= 0:
		_scan_stack.clear()
		for root_node: Node in _scene_roots:
			if not is_instance_valid(root_node):
				continue
			if root_node is Node3D and not (root_node as Node3D).visible:
				continue
			_scan_stack.append(root_node)
		while not _scan_stack.is_empty():
			var cur: Node = _scan_stack.pop_back() as Node
			if not is_instance_valid(cur):
				continue
			if cur is Node3D and not (cur as Node3D).visible:
				continue
			if cur is VATCrowdRenderer:
				var vat_node: VATCrowdRenderer = cur as VATCrowdRenderer
				var counts: Dictionary = vat_node.get_alive_counts()
				vat_troops += int(counts.get("total", 0))
			elif rig_count < 0 and cur is Skeleton3D:
				scanned_rigs += 1
			var child_n: int = cur.get_child_count()
			for ci: int in range(child_n):
				_scan_stack.append(cur.get_child(ci))
	var final_rigs: int = rig_count if rig_count >= 0 else scanned_rigs
	var final_vat: int = maxi(vat_override, vat_troops)
	return Vector2i(final_rigs, final_vat)

func _resolve_render_scale_pct() -> int:
	var vp: Viewport = get_viewport()
	var scale_f: float = AdaptiveGraphics.current_scale
	if vp != null and AdaptiveGraphics.active_instance != null:
		scale_f = vp.scaling_3d_scale
	return clampi(int(roundf(scale_f * 100.0)), 50, 100)

func refresh_now() -> void:
	_refresh_metrics_label()

func get_metrics_text() -> String:
	return lbl_metrics.text if lbl_metrics != null else ""

func _refresh_metrics_label() -> void:
	if lbl_metrics == null:
		return
	var fps: float = Performance.get_monitor(Performance.TIME_FPS)
	var frame_ms: float = AdaptiveGraphics.ema_frame_ms if AdaptiveGraphics.active_instance != null else _ema_frame_ms
	var p95_ms: float = _compute_p95_ms()
	var vram_mb: float = float(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED)) / (1024.0 * 1024.0)
	var draw_calls: int = int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	var scale_pct: int = _resolve_render_scale_pct()
	var rig_vat: Vector2i = _count_active_rigs_and_vat()
	lbl_metrics.text = "%.0f FPS | %.1f ms | p95 %.1f ms | VRAM %.0f MB | DC %d | Scale %d%% | Rigs %d | VAT %d" % [
		fps, frame_ms, p95_ms, vram_mb, draw_calls, scale_pct, rig_vat.x, rig_vat.y
	]

class_name SchemeWorkspaceUI
extends PanelContainer
## SchemeWorkspaceUI — Dedicated scheme panel wired directly to SchemesSim:
## target label, scheme type selector, success/secrecy/phase progress bars,
## agent slots, and Confirm/Abandon controls.

signal close_requested()
signal scheme_started(scheme_id: String)
signal scheme_abandoned(scheme_id: String)

const SCHEME_TYPES: Array[String] = [
	"sway", "murder", "abduct", "fabricate_hook", "influence_elector", "sabotage_garrison"
]

var _schemes_sim: RefCounted = null
var _owner_id: String = "eldar_garamov"
var _target_id: String = ""
var _active_scheme_id: String = ""

var _target_lbl: Label
var _type_select: OptionButton
var _success_bar: ProgressBar
var _secrecy_bar: ProgressBar
var _phase_bar: ProgressBar
var _status_lbl: Label
var _agents_lbl: Label
var _confirm_btn: Button
var _abandon_btn: Button

func _init() -> void:
	custom_minimum_size = Vector2(360, 320)
	_build_ui()

func _make_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = UITokens.IRON_OAK
	sb.border_color = UITokens.BRASS
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(6)
	sb.set_content_margin_all(14)
	return sb

func _build_ui() -> void:
	add_theme_stylebox_override("panel", _make_style())
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	add_child(v)

	var hdr := HBoxContainer.new()
	v.add_child(hdr)
	var title := Label.new()
	title.text = "Scheme Workspace"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 17)
	title.add_theme_color_override("font_color", UITokens.BRASS_BRIGHT)
	hdr.add_child(title)

	var close_btn := Button.new()
	close_btn.text = "Close"
	close_btn.pressed.connect(func() -> void: close_requested.emit())
	hdr.add_child(close_btn)

	_target_lbl = Label.new()
	_target_lbl.text = "Target: —"
	_target_lbl.add_theme_color_override("font_color", UITokens.IVORY)
	v.add_child(_target_lbl)

	_type_select = OptionButton.new()
	for st: String in SCHEME_TYPES:
		_type_select.add_item(st.replace("_", " ").capitalize())
	v.add_child(_type_select)

	_success_bar = _add_meter(v, "Success Chance", UITokens.STATUS_READY)
	_secrecy_bar = _add_meter(v, "Secrecy", UITokens.BRASS)
	_phase_bar = _add_meter(v, "Phase Progress", UITokens.IVORY)

	_agents_lbl = Label.new()
	_agents_lbl.text = "Agents: 0 / 5"
	_agents_lbl.add_theme_font_size_override("font_size", 12)
	_agents_lbl.add_theme_color_override("font_color", UITokens.IVORY_MUTED)
	v.add_child(_agents_lbl)

	_status_lbl = Label.new()
	_status_lbl.text = "Ready to initiate scheme."
	_status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_status_lbl.add_theme_font_size_override("font_size", 12)
	_status_lbl.add_theme_color_override("font_color", UITokens.BRASS)
	v.add_child(_status_lbl)

	var btns := HBoxContainer.new()
	btns.add_theme_constant_override("separation", 8)
	v.add_child(btns)

	_confirm_btn = Button.new()
	_confirm_btn.text = "Start Scheme"
	_confirm_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_confirm_btn.pressed.connect(_on_start_pressed)
	btns.add_child(_confirm_btn)

	_abandon_btn = Button.new()
	_abandon_btn.text = "Abandon"
	_abandon_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_abandon_btn.disabled = true
	_abandon_btn.pressed.connect(_on_abandon_pressed)
	btns.add_child(_abandon_btn)

func _add_meter(parent: VBoxContainer, label_text: String, fill_col: Color) -> ProgressBar:
	var lbl := Label.new()
	lbl.text = label_text
	lbl.add_theme_font_size_override("font_size", 11)
	lbl.add_theme_color_override("font_color", UITokens.IVORY_MUTED)
	parent.add_child(lbl)
	var bar := ProgressBar.new()
	bar.min_value = 0.0
	bar.max_value = 100.0
	bar.custom_minimum_size = Vector2(0, 16)
	var fill := StyleBoxFlat.new()
	fill.bg_color = fill_col
	fill.set_corner_radius_all(3)
	bar.add_theme_stylebox_override("fill", fill)
	parent.add_child(bar)
	return bar

func bind_sim(schemes_sim: RefCounted) -> void:
	_schemes_sim = schemes_sim
	refresh()

func set_target(target_id: String, owner_id: String = "eldar_garamov") -> void:
	_target_id = target_id
	_owner_id = owner_id
	_target_lbl.text = "Target: %s" % target_id.replace("_", " ").capitalize()
	refresh()

func refresh() -> void:
	if _schemes_sim == null or not _schemes_sim.has_method("get_active_schemes"):
		return
	var active: Array = _schemes_sim.call("get_active_schemes", _owner_id) as Array
	var found: Dictionary = {}
	for s_var: Variant in active:
		if s_var is Dictionary:
			var sd: Dictionary = s_var as Dictionary
			if _target_id.is_empty() or str(sd.get("target_id", "")) == _target_id:
				found = sd
				break
	if found.is_empty():
		_active_scheme_id = ""
		_success_bar.value = 0.0
		_secrecy_bar.value = 0.0
		_phase_bar.value = 0.0
		_agents_lbl.text = "Agents: 0 / 5"
		_abandon_btn.disabled = true
		_confirm_btn.disabled = _target_id.is_empty()
		return
	_active_scheme_id = str(found.get("id", found.get("scheme_id", "")))
	_success_bar.value = float(found.get("success_chance", found.get("success", 50)))
	_secrecy_bar.value = float(found.get("secrecy", 50))
	var phase: float = float(found.get("phase", 0))
	var max_p: float = maxf(1.0, float(found.get("duration_phases", found.get("max_phases", 4))))
	_phase_bar.value = clampf((phase / max_p) * 100.0, 0.0, 100.0)
	var agents: Array = found.get("agents", []) as Array
	_agents_lbl.text = "Agents: %d / 5" % agents.size()
	_status_lbl.text = "Active: %s (%s)" % [str(found.get("type", found.get("scheme_type", ""))).capitalize(), _active_scheme_id]
	_abandon_btn.disabled = false
	_confirm_btn.disabled = true

func _on_start_pressed() -> void:
	if _schemes_sim == null or _target_id.is_empty() or not _schemes_sim.has_method("start_scheme"):
		return
	var idx: int = clampi(_type_select.selected, 0, SCHEME_TYPES.size() - 1)
	var stype: String = SCHEME_TYPES[idx]
	var res: Dictionary = _schemes_sim.call("start_scheme", stype, _owner_id, _target_id, 1) as Dictionary
	if bool(res.get("ok", false)):
		_active_scheme_id = str(res.get("scheme_id", res.get("id", "")))
		_status_lbl.text = "Initiated %s (%s)" % [stype.replace("_", " ").capitalize(), _active_scheme_id]
		refresh()
		scheme_started.emit(_active_scheme_id)
	else:
		_status_lbl.text = "Failed: %s" % str(res.get("reason", "unknown"))

func _on_abandon_pressed() -> void:
	if _schemes_sim == null or _active_scheme_id.is_empty() or not _schemes_sim.has_method("cancel_scheme"):
		return
	var old_id: String = _active_scheme_id
	if bool(_schemes_sim.call("cancel_scheme", old_id)):
		_active_scheme_id = ""
		_status_lbl.text = "Scheme %s abandoned." % old_id
		refresh()
		scheme_abandoned.emit(old_id)

class_name FortificationDossierScreen
extends PanelContainer
## FortificationDossierScreen — Live Blackthorne Keep garrison, watchworks, fief readiness and construction ledger.
## Uses the existing campaign systems; it deliberately does not invent wall HP, garrison capacity or untracked stores.

signal expanded_requested(expanded: bool)
signal close_requested()

const KEEP_ID: String = "blackthorne_keep"
const WATCHWORKS_COST_SM: int = 900

var expanded_mode: bool = false
var _summary_values: Dictionary = {}
var _rating_values: Dictionary = {}
var _rating_bars: Dictionary = {}
var _project_picker: OptionButton
var _btn_project: Button
var _btn_fortify: Button
var _btn_fortify_cancel: Button
var _btn_expand: Button
var _btn_close: Button
var _project_status: Label
var _project_progress: ProgressBar
var _built_label: Label
var _stores_label: Label
var _feedback_label: Label
var _fortify_confirmation_pending: bool = false

func configure(expanded: bool) -> void:
	expanded_mode = expanded
	if is_node_ready():
		_refresh()

func _ready() -> void:
	name = "BlackthorneKeepFortificationDossier"
	add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL

	var scroll := ScrollContainer.new()
	scroll.name = "FortificationDossierScroll"
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	add_child(scroll)

	var root := VBoxContainer.new()
	root.name = "FortificationDossierContent"
	root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 10)
	scroll.add_child(root)

	_build_header(root)
	_build_force_ledger(root)
	_build_fief_assessment(root)
	_build_watchworks(root)
	_build_construction(root)
	_build_winter_stores(root)

	if not CampaignState.state_changed.is_connected(_on_campaign_state_changed):
		CampaignState.state_changed.connect(_on_campaign_state_changed)
	_refresh()

func _exit_tree() -> void:
	if CampaignState != null and CampaignState.state_changed.is_connected(_on_campaign_state_changed):
		CampaignState.state_changed.disconnect(_on_campaign_state_changed)

func _build_header(parent: VBoxContainer) -> void:
	var header := PanelContainer.new()
	header.add_theme_stylebox_override("panel", UITokens.make_walnut_header_style())
	parent.add_child(header)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	header.add_child(row)

	var titles := VBoxContainer.new()
	titles.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	titles.add_theme_constant_override("separation", 2)
	row.add_child(titles)

	var title := Label.new()
	title.text = "BLACKTHORNE KEEP · FORTIFICATION DOSSIER"
	UITokens.style_display_label(title, 18, UITokens.BRASS_BRIGHT)
	titles.add_child(title)

	var subtitle := Label.new()
	subtitle.text = "LIVE GARRISON · DOMAIN DEFENCE · WINTER STORES · CONSTRUCTION"
	UITokens.style_ui_label(subtitle, 10, UITokens.IVORY_MUTED)
	titles.add_child(subtitle)

	_btn_expand = Button.new()
	_btn_expand.name = "FortificationExpandButton"
	_btn_expand.custom_minimum_size = Vector2(142, 34)
	_btn_expand.pressed.connect(func() -> void:
		expanded_requested.emit(not expanded_mode)
	)
	row.add_child(_btn_expand)

	_btn_close = Button.new()
	_btn_close.name = "FortificationCloseButton"
	_btn_close.text = "CLOSE"
	_btn_close.custom_minimum_size = Vector2(64, 34)
	UITokens.apply_dilemma_button_style(_btn_close, false)
	_btn_close.pressed.connect(func() -> void: close_requested.emit())
	row.add_child(_btn_close)

func _build_force_ledger(parent: VBoxContainer) -> void:
	var section := _make_section("SEPARATE FORCE & RESOURCE LEDGERS")
	parent.add_child(section)
	var body: VBoxContainer = _section_body(section)

	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	body.add_child(grid)

	_add_summary_card(grid, "garrison", "KEEP GARRISON", "Registered personnel assigned to Blackthorne Keep.")
	_add_summary_card(grid, "banner", "BLACK BANNER", "Separate sworn military establishment; not the Keep garrison.")
	_add_summary_card(grid, "wardens", "DOMAIN WARDENS", "Permanent Domain security force; not Black Banner personnel.")
	_add_summary_card(grid, "watch", "WATCH READINESS", "Readiness ledger across the registered Domain watch stations.")
	_add_summary_card(grid, "treasury", "SOVEREIGN TREASURY", "Live campaign treasury in Silver Marks.")
	_add_summary_card(grid, "grain", "WINTER GRAIN", "Physical winter grain currently recorded by the campaign.")

func _add_summary_card(parent: GridContainer, key: String, title_text: String, description: String) -> void:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	card.custom_minimum_size = Vector2(0, 72)
	parent.add_child(card)

	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 2)
	card.add_child(body)

	var heading := Label.new()
	heading.text = title_text
	UITokens.style_ui_label(heading, 10, UITokens.BRASS_BRIGHT)
	body.add_child(heading)

	var value := Label.new()
	value.name = "Value_" + key
	UITokens.style_mono_label(value, 17, UITokens.IVORY)
	body.add_child(value)
	_summary_values[key] = value

	var note := Label.new()
	note.text = description
	note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(note, 9, UITokens.IVORY_MUTED)
	body.add_child(note)

func _build_fief_assessment(parent: VBoxContainer) -> void:
	var section := _make_section("KEEP FIEF ASSESSMENT · SIMULATED INDICES")
	parent.add_child(section)
	var body: VBoxContainer = _section_body(section)

	var note := Label.new()
	note.text = "These are the live KingdomSim fief indices, not physical wall-integrity measurements."
	note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(note, 11, UITokens.INK_MUTED)
	body.add_child(note)

	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 8)
	body.add_child(grid)

	_add_rating_row(grid, "security", "SECURITY", 100.0)
	_add_rating_row(grid, "loyalty", "LOCAL LOYALTY", 100.0)
	_add_rating_row(grid, "prosperity", "PROSPERITY", 100.0)
	_add_rating_row(grid, "food", "FIEF FOOD INDEX", 200.0)

func _add_rating_row(parent: GridContainer, key: String, title_text: String, maximum: float) -> void:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	parent.add_child(panel)

	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 3)
	panel.add_child(body)

	var row := HBoxContainer.new()
	body.add_child(row)

	var title := Label.new()
	title.text = title_text
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_ui_label(title, 10, UITokens.INK_DARK)
	row.add_child(title)

	var value := Label.new()
	value.name = "Rating_" + key
	UITokens.style_mono_label(value, 12, UITokens.INK_DARK)
	row.add_child(value)
	_rating_values[key] = value

	var bar := UITokens.make_brass_progress_bar(0.0)
	bar.max_value = maximum
	bar.show_percentage = false
	bar.custom_minimum_size = Vector2(0, 9)
	body.add_child(bar)
	_rating_bars[key] = bar

func _build_watchworks(parent: VBoxContainer) -> void:
	var section := _make_section("WATCHWORKS & KEEP GARRISON")
	parent.add_child(section)
	var body: VBoxContainer = _section_body(section)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	body.add_child(row)

	var description := Label.new()
	description.text = "Existing campaign action: spend 900 SM to reinforce the Keep watchworks and add 40 to its registered garrison. No fictional capacity ceiling is imposed."
	description.autowrap_mode = TextServer.AUTOWRAP_WORD
	description.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_serif_label(description, 12, UITokens.INK_DARK)
	row.add_child(description)

	_btn_fortify = Button.new()
	_btn_fortify.name = "FortifyKeepWatchworksButton"
	_btn_fortify.text = "FORTIFY · 900 SM"
	_btn_fortify.custom_minimum_size = Vector2(188, 40)
	UITokens.apply_dilemma_button_style(_btn_fortify, true)
	_btn_fortify.pressed.connect(_on_fortify_pressed)
	row.add_child(_btn_fortify)

	_btn_fortify_cancel = Button.new()
	_btn_fortify_cancel.name = "CancelFortifyKeepWatchworksButton"
	_btn_fortify_cancel.text = "CANCEL"
	_btn_fortify_cancel.custom_minimum_size = Vector2(82, 40)
	_btn_fortify_cancel.visible = false
	UITokens.apply_dilemma_button_style(_btn_fortify_cancel, false)
	_btn_fortify_cancel.pressed.connect(_cancel_fortify_confirmation)
	row.add_child(_btn_fortify_cancel)

func _build_construction(parent: VBoxContainer) -> void:
	var section := _make_section("FIEF CONSTRUCTION QUEUE")
	parent.add_child(section)
	var body: VBoxContainer = _section_body(section)

	_project_status = Label.new()
	_project_status.name = "ProjectStatus"
	_project_status.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_project_status, 12, UITokens.INK_DARK)
	body.add_child(_project_status)

	_project_progress = UITokens.make_brass_progress_bar(0.0)
	_project_progress.name = "ProjectProgress"
	_project_progress.custom_minimum_size = Vector2(0, 12)
	body.add_child(_project_progress)

	var controls := HBoxContainer.new()
	controls.add_theme_constant_override("separation", 8)
	body.add_child(controls)

	_project_picker = OptionButton.new()
	_project_picker.name = "ProjectPicker"
	_project_picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for project_key: Variant in KingdomSim.FIEF_PROJECTS.keys():
		var project_id: String = str(project_key)
		var definition: Dictionary = KingdomSim.FIEF_PROJECTS[project_id] as Dictionary
		_project_picker.add_item("%s · %s SM · %d days" % [
			str(definition.get("name", project_id)),
			UITokens.format_int(int(definition.get("cost_sm", 0))),
			int(definition.get("build_days", 0))
		])
		_project_picker.set_item_metadata(_project_picker.item_count - 1, project_id)
	_project_picker.item_selected.connect(_on_project_selected)
	controls.add_child(_project_picker)

	_btn_project = Button.new()
	_btn_project.name = "StartConstructionProjectButton"
	_btn_project.text = "COMMISSION"
	_btn_project.custom_minimum_size = Vector2(130, 38)
	UITokens.apply_dilemma_button_style(_btn_project, true)
	_btn_project.pressed.connect(_on_start_project_pressed)
	controls.add_child(_btn_project)

	_built_label = Label.new()
	_built_label.name = "CompletedWorks"
	_built_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_built_label, 10, UITokens.INK_MUTED)
	body.add_child(_built_label)

	_feedback_label = Label.new()
	_feedback_label.name = "FortificationFeedback"
	_feedback_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_feedback_label, 10, UITokens.INK_MUTED)
	body.add_child(_feedback_label)

func _build_winter_stores(parent: VBoxContainer) -> void:
	var section := _make_section("WINTER RESERVE STORES")
	parent.add_child(section)
	var body: VBoxContainer = _section_body(section)

	_stores_label = Label.new()
	_stores_label.name = "TrackedWinterStores"
	_stores_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_stores_label, 12, UITokens.INK_DARK)
	body.add_child(_stores_label)

func _make_section(title_text: String) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 6)
	panel.add_child(body)
	var title := Label.new()
	title.text = title_text
	UITokens.style_display_label(title, 12, UITokens.INK_DARK)
	body.add_child(title)
	return panel

func _section_body(section: PanelContainer) -> VBoxContainer:
	return section.get_child(0) as VBoxContainer

func _on_campaign_state_changed() -> void:
	_refresh()

func _on_project_selected(_index: int) -> void:
	_refresh_project_controls()

func _on_start_project_pressed() -> void:
	var fief: Dictionary = _get_keep_fief()
	if fief.is_empty():
		_feedback_label.text = "No Keep construction authority is recorded in this campaign origin."
		return
	if not str(fief.get("project_id", "")).is_empty():
		_feedback_label.text = "A construction project is already active; it cannot be replaced from this ledger."
		return
	if _project_picker.selected < 0:
		return

	var project_id: String = str(_project_picker.get_item_metadata(_project_picker.selected))
	var definition: Dictionary = KingdomSim.FIEF_PROJECTS.get(project_id, {}) as Dictionary
	if definition.is_empty():
		_feedback_label.text = "The selected project is not registered."
		return
	var cost: int = int(definition.get("cost_sm", 0))
	if CampaignState.treasury_sm < cost:
		_feedback_label.text = "Insufficient treasury: %s SM required." % UITokens.format_int(cost)
		return

	var result: Dictionary = CampaignState.kingdom_sim.start_fief_project(KEEP_ID, project_id, CampaignState.treasury_sm)
	if not bool(result.get("ok", false)):
		_feedback_label.text = "The construction order was not accepted by the fief ledger."
		return
	CampaignState.treasury_sm -= int(result.get("cost_sm", cost))
	CampaignState.add_chronicle("Commissioned %s at Blackthorne Keep; estimated completion in %d days." % [
		str(definition.get("name", project_id)),
		int(result.get("days", 0))
	])
	_feedback_label.text = "Construction order entered and treasury debited."
	CampaignState.state_changed.emit()
	_refresh()

func _on_fortify_pressed() -> void:
	var fief: Dictionary = _get_keep_fief()
	if fief.is_empty():
		_feedback_label.text = "No Keep fortification authority is recorded in this campaign origin."
		return
	if not _fortify_confirmation_pending:
		_fortify_confirmation_pending = true
		_btn_fortify.text = "CONFIRM · 900 SM"
		_btn_fortify_cancel.visible = true
		_feedback_label.text = "Confirm watchworks reinforcement: spend 900 SM and add 40 personnel to Blackthorne Keep's registered garrison. Black Banner and Domain Warden totals do not change."
		return
	_fortify_confirmation_pending = false
	_btn_fortify_cancel.visible = false
	var record_before: Dictionary = _get_keep_record()
	var old_garrison: int = int(record_before.get("garrison", 0))
	var old_treasury: int = CampaignState.treasury_sm
	CampaignState.fortify_settlement(KEEP_ID)
	var new_garrison: int = int(_get_keep_record().get("garrison", old_garrison))
	if new_garrison > old_garrison:
		_feedback_label.text = "Watchworks reinforced. Keep garrison increased by %d; 900 SM spent." % (new_garrison - old_garrison)
	elif old_treasury < WATCHWORKS_COST_SM:
		_feedback_label.text = "Insufficient treasury: 900 SM required."
	else:
		_feedback_label.text = "No fortification change was recorded."
	_refresh()

func _cancel_fortify_confirmation() -> void:
	_fortify_confirmation_pending = false
	_btn_fortify_cancel.visible = false
	_feedback_label.text = "Watchworks order cancelled; no treasury or garrison change was made."
	_refresh()

func _get_keep_record() -> Dictionary:
	var raw: Variant = Vault.settlements_by_id.get(KEEP_ID, {})
	return raw as Dictionary if raw is Dictionary else {}

func _get_keep_fief() -> Dictionary:
	if CampaignState.kingdom_sim == null:
		return {}
	var raw: Variant = CampaignState.kingdom_sim.fief_ledgers.get(KEEP_ID, {})
	return raw as Dictionary if raw is Dictionary else {}

func _refresh() -> void:
	if _btn_expand != null:
		_btn_expand.text = "DOCK VIEW" if expanded_mode else "EXPAND FULL SCREEN"

	var record: Dictionary = _get_keep_record()
	var garrison: int = int(record.get("garrison", 0))
	var fief: Dictionary = _get_keep_fief()
	var has_authority: bool = not fief.is_empty()

	_set_summary("garrison", UITokens.format_int(garrison))
	_set_summary("banner", "%d / %s" % [CampaignState.black_banner_active, UITokens.format_int(CampaignState.black_banner_sworn)])
	_set_summary("wardens", UITokens.format_int(CampaignState.domain_wardens))
	_set_summary("watch", "%d%% · 31 stations" % CampaignState.watch_station_readiness)
	_set_summary("treasury", "%s SM" % UITokens.format_int(CampaignState.treasury_sm))
	_set_summary("grain", "%s t" % UITokens.format_int(CampaignState.winter_grain_t))

	for key: String in _rating_values.keys():
		var value: float = float(fief.get(key, 0.0)) if has_authority else 0.0
		var value_label: Label = _rating_values[key] as Label
		value_label.text = "%.0f / %.0f" % [value, float((_rating_bars[key] as ProgressBar).max_value)]
		var bar: ProgressBar = _rating_bars[key] as ProgressBar
		bar.value = clampf(value, 0.0, bar.max_value)

	if not has_authority:
		_project_status.text = "No Blackthorne Keep fief ledger is attached to the current campaign origin. Construction and watchworks controls are read-only."
		_project_progress.value = 0.0
		_built_label.text = "Completed works: no Keep fief ledger is available."
	else:
		var active_id: String = str(fief.get("project_id", ""))
		var days_left: int = maxi(0, int(fief.get("days_left", 0)))
		if active_id.is_empty():
			_project_status.text = "No active Keep construction project."
			_project_progress.value = 0.0
		else:
			var definition: Dictionary = KingdomSim.FIEF_PROJECTS.get(active_id, {}) as Dictionary
			var total_days: int = maxi(1, int(definition.get("build_days", days_left)))
			_project_status.text = "%s · %d campaign days remaining." % [str(definition.get("name", active_id)), days_left]
			_project_progress.max_value = total_days
			_project_progress.value = clampf(float(total_days - days_left), 0.0, float(total_days))
		var built: Array = fief.get("built", []) as Array
		var built_names: PackedStringArray = PackedStringArray()
		for project_v: Variant in built:
			var project_id: String = str(project_v)
			var project_def: Dictionary = KingdomSim.FIEF_PROJECTS.get(project_id, {}) as Dictionary
			built_names.append(str(project_def.get("name", project_id)))
		_built_label.text = "Completed works: %s" % (", ".join(built_names) if not built_names.is_empty() else "none recorded")

	_stores_label.text = "Tracked physical winter reserve: %s tonnes of grain. Firewood, smoked meat and siege supplies are not separate physical ledgers in the current runtime, so no stock figures are fabricated." % UITokens.format_int(CampaignState.winter_grain_t)
	if _btn_fortify != null:
		_btn_fortify.disabled = not has_authority or CampaignState.treasury_sm < WATCHWORKS_COST_SM
		if not _fortify_confirmation_pending:
			_btn_fortify.text = "FORTIFY · 900 SM"
	if _btn_fortify_cancel != null:
		_btn_fortify_cancel.visible = _fortify_confirmation_pending
	_refresh_project_controls()

func _set_summary(key: String, value: String) -> void:
	if _summary_values.has(key):
		(_summary_values[key] as Label).text = value

func _refresh_project_controls() -> void:
	if _btn_project == null or _project_picker == null:
		return
	var fief: Dictionary = _get_keep_fief()
	var active: bool = not str(fief.get("project_id", "")).is_empty()
	var project_id: String = ""
	if _project_picker.selected >= 0:
		project_id = str(_project_picker.get_item_metadata(_project_picker.selected))
	var definition: Dictionary = KingdomSim.FIEF_PROJECTS.get(project_id, {}) as Dictionary
	var cost: int = int(definition.get("cost_sm", 0))
	_btn_project.disabled = fief.is_empty() or active or definition.is_empty() or CampaignState.treasury_sm < cost
	_project_picker.disabled = fief.is_empty() or active

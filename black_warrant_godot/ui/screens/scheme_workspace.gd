class_name SchemeWorkspace
extends VBoxContainer
## Political intrigue workspace built on existing Electoral Council and character epistemic ledgers.
## No success/secrecy percentages are fabricated; actions expose their real campaign costs and results.

signal close_requested()
signal inspect_character_requested(character_id: String)
signal archive_requested()
signal reckoning_requested()

var _elector_picker: OptionButton
var _character_picker: OptionButton
var _operation_picker: OptionButton
var _evidence_view: RichTextLabel
var _result: Label
var _btn_execute: Button

func _ready() -> void:
	name = "SchemeWorkspace"
	if not CampaignState.state_changed.is_connected(_refresh):
		CampaignState.state_changed.connect(_refresh)
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(scroll)
	var root := VBoxContainer.new()
	root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 10)
	scroll.add_child(root)
	_build_header(root)
	_build_operation_selector(root)
	_build_target_selectors(root)
	_build_evidence_panel(root)
	_build_actions(root)
	_refresh()

func _build_header(parent: VBoxContainer) -> void:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UITokens.make_walnut_header_style())
	parent.add_child(panel)
	var row := HBoxContainer.new()
	panel.add_child(row)
	var title := Label.new()
	title.text = "INTRIGUE & POLITICAL SCHEMES"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_display_label(title, 17, UITokens.BRASS_BRIGHT)
	row.add_child(title)
	var close := Button.new()
	close.text = "CLOSE"
	close.pressed.connect(func() -> void: close_requested.emit())
	row.add_child(close)

func _build_operation_selector(parent: VBoxContainer) -> void:
	var panel := _section("OPERATIONS")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	_operation_picker = OptionButton.new()
	_operation_picker.name = "SchemeOperationPicker"
	_operation_picker.add_item("Sway an Elector · formal envoy")
	_operation_picker.set_item_metadata(0, "sway_elector")
	_operation_picker.add_item("Verify Evidence · inspect epistemic record")
	_operation_picker.set_item_metadata(1, "verify_evidence")
	_operation_picker.add_item("Counter-Intrigue · inspect source exposure")
	_operation_picker.set_item_metadata(2, "counter_intrigue")
	_operation_picker.item_selected.connect(func(_i: int) -> void: _refresh())
	body.add_child(_operation_picker)
	var note := Label.new()
	note.text = "This workspace routes to implemented campaign systems. Electoral envoys use the formal standing ledger; evidence review reads recorded Facts, Beliefs and Rumours without promoting an unverified claim; counter-intrigue reads the live reckoning exposure ledger."
	note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(note, 11, UITokens.INK_DARK)
	body.add_child(note)

func _build_target_selectors(parent: VBoxContainer) -> void:
	var panel := _section("TARGET & AGENT")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	var elector_label := Label.new()
	elector_label.text = "ELECTORAL OFFICE"
	UITokens.style_ui_label(elector_label, 9, UITokens.INK_DARK)
	body.add_child(elector_label)
	_elector_picker = OptionButton.new()
	_elector_picker.name = "SchemeElectorPicker"
	for id_v: Variant in CampaignState.elector_standings.keys():
		var id: String = str(id_v)
		var record: Dictionary = CampaignState.elector_standings[id] as Dictionary
		_elector_picker.add_item("%s · Standing %d%s" % [
			str(record.get("name", id)),
			int(record.get("standing", 0)),
			" · FORMALLY PLEDGED" if bool(record.get("pledged", false)) else ""
		])
		_elector_picker.set_item_metadata(_elector_picker.item_count - 1, id)
	_elector_picker.item_selected.connect(func(_i: int) -> void: _refresh())
	body.add_child(_elector_picker)
	var char_label := Label.new()
	char_label.text = "CHARACTER / INTELLIGENCE TARGET"
	UITokens.style_ui_label(char_label, 9, UITokens.INK_DARK)
	body.add_child(char_label)
	_character_picker = OptionButton.new()
	_character_picker.name = "SchemeCharacterPicker"
	for c: Dictionary in Vault.characters:
		var id: String = str(c.get("id", ""))
		if id.is_empty():
			continue
		_character_picker.add_item(str(c.get("name", id)))
		_character_picker.set_item_metadata(_character_picker.item_count - 1, id)
	_character_picker.item_selected.connect(func(_i: int) -> void: _refresh())
	body.add_child(_character_picker)

func _build_evidence_panel(parent: VBoxContainer) -> void:
	var panel := _section("INTELLIGENCE & EPISTEMIC LEDGER")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	_evidence_view = RichTextLabel.new()
	_evidence_view.name = "SchemeEvidenceLedger"
	_evidence_view.bbcode_enabled = true
	_evidence_view.fit_content = true
	_evidence_view.scroll_active = false
	_evidence_view.custom_minimum_size = Vector2(0, 150)
	body.add_child(_evidence_view)

func _build_actions(parent: VBoxContainer) -> void:
	var panel := _section("EXECUTE / INSPECT")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	_btn_execute = Button.new()
	_btn_execute.name = "ExecuteSchemeAction"
	_btn_execute.custom_minimum_size = Vector2(0, 42)
	UITokens.apply_dilemma_button_style(_btn_execute, true)
	_btn_execute.pressed.connect(_on_execute_pressed)
	body.add_child(_btn_execute)
	var actions := HBoxContainer.new()
	body.add_child(actions)
	var inspect := Button.new()
	inspect.text = "OPEN TARGET CHARACTER"
	inspect.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	inspect.pressed.connect(func() -> void:
		var cid: String = _selected_character_id()
		if not cid.is_empty(): inspect_character_requested.emit(cid)
	)
	actions.add_child(inspect)
	var archive := Button.new()
	archive.text = "OPEN SOVEREIGN ARCHIVE"
	archive.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	archive.pressed.connect(func() -> void: archive_requested.emit())
	actions.add_child(archive)
	var reckoning := Button.new()
	reckoning.text = "OPEN RECKONING"
	reckoning.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	reckoning.pressed.connect(func() -> void: reckoning_requested.emit())
	actions.add_child(reckoning)
	_result = Label.new()
	_result.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_result, 10, UITokens.IVORY_MUTED)
	body.add_child(_result)

func _section_body(panel: PanelContainer) -> VBoxContainer:
	return panel.get_child(0) as VBoxContainer

func _section(title_text: String) -> PanelContainer:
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

func _selected_elector_id() -> String:
	if _elector_picker == null or _elector_picker.selected < 0:
		return ""
	return str(_elector_picker.get_item_metadata(_elector_picker.selected))

func _selected_character_id() -> String:
	if _character_picker == null or _character_picker.selected < 0:
		return ""
	return str(_character_picker.get_item_metadata(_character_picker.selected))

func _selected_operation() -> String:
	if _operation_picker == null or _operation_picker.selected < 0:
		return "sway_elector"
	return str(_operation_picker.get_item_metadata(_operation_picker.selected))

func _refresh() -> void:
	if _evidence_view == null:
		return
	var cid: String = _selected_character_id()
	var evidence: Dictionary = CampaignState.get_character_epistemic(cid) if not cid.is_empty() else {}
	var facts: Array = evidence.get("facts", []) as Array
	var beliefs: Array = evidence.get("beliefs", []) as Array
	var rumours: Array = evidence.get("rumors", evidence.get("rumours", [])) as Array
	_evidence_view.clear()
	_evidence_view.append_text("[b]VERIFIED FACTS · %d[/b]\n" % facts.size())
	for item: Variant in facts:
		_evidence_view.append_text("• %s\n" % str(item))
	_evidence_view.append_text("\n[b]ATTRIBUTED BELIEFS · %d[/b]\n" % beliefs.size())
	for item: Variant in beliefs:
		_evidence_view.append_text("• %s\n" % str(item))
	_evidence_view.append_text("\n[b]UNVERIFIED RUMOURS · %d[/b]\n" % rumours.size())
	for item: Variant in rumours:
		_evidence_view.append_text("• %s\n" % str(item))
	if facts.is_empty() and beliefs.is_empty() and rumours.is_empty():
		_evidence_view.append_text("No character-specific epistemic entries are recorded for this selection.")
	match _selected_operation():
		"sway_elector":
			var eid: String = _selected_elector_id()
			var rec: Dictionary = CampaignState.elector_standings.get(eid, {}) as Dictionary
			var standing: int = int(rec.get("standing", 0))
			_btn_execute.text = "DISPATCH ENVOY · 800 SM · +14 STANDING"
			_btn_execute.disabled = eid.is_empty() or bool(rec.get("pledged", false)) or CampaignState.treasury_sm < 800
			_result.text = "The existing Electoral Council requires standing 75 before a formal recognition request. An envoy is not a formal vote."
		"verify_evidence":
			_btn_execute.text = "REFRESH TARGET EPISTEMIC LEDGER"
			_btn_execute.disabled = cid.is_empty()
			_result.text = "Review preserves the distinction between verified facts, attributed beliefs and unverified rumours. This action does not reclassify evidence."
		"counter_intrigue":
			var exposure: int = int(CampaignState.halvar_reckoning.get("source_exposure", 0))
			var started: bool = bool(CampaignState.halvar_reckoning.get("started", false))
			_btn_execute.text = "OPEN SOURCE-EXPOSURE RECKONING"
			_btn_execute.disabled = not started
			_result.text = "Halvar source exposure: %d / 10. The pre-opening reckoning is the only current persisted counter-intrigue exposure track." % exposure

func _on_execute_pressed() -> void:
	match _selected_operation():
		"sway_elector":
			var eid: String = _selected_elector_id()
			if eid.is_empty():
				return
			var before: int = int((CampaignState.elector_standings.get(eid, {}) as Dictionary).get("standing", 0))
			CampaignState.dispatch_elector_envoy(eid)
			var after: int = int((CampaignState.elector_standings.get(eid, {}) as Dictionary).get("standing", 0))
			_result.text = "Envoy dispatched. Standing %d → %d; treasury reflects the live Electoral Council transaction." % [before, after]
			_refresh()
		"verify_evidence":
			_refresh()
			_result.text = "Epistemic record refreshed. No unverified rumour was promoted."
		"counter_intrigue":
			reckoning_requested.emit()

func _exit_tree() -> void:
	if CampaignState != null and CampaignState.state_changed.is_connected(_refresh):
		CampaignState.state_changed.disconnect(_refresh)

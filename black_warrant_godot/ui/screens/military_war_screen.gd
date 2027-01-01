class_name MilitaryWarScreen
extends VBoxContainer
## Military & War Preparation workspace. Every available action calls a live campaign API;
## it does not merge Black Banner strength with the 700-person Domain Warden establishment.

signal tactical_battle_requested()
signal party_requested()
signal close_requested()

var _force_values: Dictionary = {}
var _readiness_values: Dictionary = {}
var _army_status: Label
var _troop_roster: VBoxContainer
var _feedback: Label
var _rally_picker: OptionButton
var _btn_muster: Button
var _btn_academy: Button
var _btn_watch: Button
var _btn_summon: Button
var _btn_boost: Button
var _btn_disband: Button
var _btn_rally: Button

func _ready() -> void:
	name = "MilitaryWarScreen"
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 9)
	var scroll := ScrollContainer.new()
	scroll.name = "MilitaryWorkspaceScroll"
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(scroll)
	var root := VBoxContainer.new()
	root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 9)
	scroll.add_child(root)
	_build_header(root)
	_build_force_ledger(root)
	_build_readiness(root)
	_build_command_panel(root)
	_build_regiments(root)
	_feedback = Label.new()
	_feedback.name = "MilitaryFeedback"
	_feedback.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_feedback, 10, UITokens.IVORY_MUTED)
	root.add_child(_feedback)
	if not CampaignState.state_changed.is_connected(_on_state_changed):
		CampaignState.state_changed.connect(_on_state_changed)
	refresh()

func _exit_tree() -> void:
	if CampaignState != null and CampaignState.state_changed.is_connected(_on_state_changed):
		CampaignState.state_changed.disconnect(_on_state_changed)

func _build_header(parent: VBoxContainer) -> void:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UITokens.make_walnut_header_style())
	parent.add_child(panel)
	var row := HBoxContainer.new()
	panel.add_child(row)
	var titles := VBoxContainer.new()
	titles.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(titles)
	var title := Label.new()
	title.text = "MILITARY & WAR TABLE"
	UITokens.style_display_label(title, 18, UITokens.BRASS_BRIGHT)
	titles.add_child(title)
	var sub := Label.new()
	sub.text = "BLACK BANNER · DOMAIN SECURITY · FIELD ARMY COHESION"
	UITokens.style_ui_label(sub, 10, UITokens.IVORY_MUTED)
	titles.add_child(sub)
	var close := Button.new()
	close.text = "CLOSE"
	close.custom_minimum_size = Vector2(72, 32)
	close.pressed.connect(func() -> void: close_requested.emit())
	row.add_child(close)

func _build_force_ledger(parent: VBoxContainer) -> void:
	var panel := _section("SEPARATE FORCE ESTABLISHMENTS")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	body.add_child(grid)
	_add_metric(grid, "banner", "BLACK BANNER", "200 / 1,000")
	_add_metric(grid, "wardens", "DOMAIN WARDENS", "700 · 31 STATIONS")
	_add_metric(grid, "army", "FIELD ARMY", "NOT SUMMONED")

func _add_metric(parent: GridContainer, key: String, label_text: String, value: String) -> void:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	parent.add_child(card)
	var body := VBoxContainer.new()
	card.add_child(body)
	var label := Label.new()
	label.text = label_text
	UITokens.style_ui_label(label, 9, UITokens.BRASS_BRIGHT)
	body.add_child(label)
	var metric := Label.new()
	metric.name = "Metric_" + key
	metric.text = value
	UITokens.style_mono_label(metric, 16, UITokens.IVORY)
	body.add_child(metric)
	_force_values[key] = metric

func _build_readiness(parent: VBoxContainer) -> void:
	var panel := _section("READINESS & WINTER LOGISTICS")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 8)
	body.add_child(grid)
	_add_readiness_row(grid, "watch", "31-STATION WATCH READINESS", 100.0)
	_add_readiness_row(grid, "academy", "BLACKTHORNE ACADEMY", 5.0)
	_add_readiness_row(grid, "cohesion", "COMBINED ARMY COHESION", 100.0)
	_add_readiness_row(grid, "grain", "WINTER GRAIN RESERVES", 3000.0)
	var note := Label.new()
	note.text = "Army operations account for field columns only. The 1,000 sworn Black Banner and 700 Domain Wardens remain separate establishments; 200 is the active central cadre."
	note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(note, 11, UITokens.INK_DARK)
	body.add_child(note)

func _add_readiness_row(parent: GridContainer, key: String, title: String, maximum: float) -> void:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	parent.add_child(panel)
	var body := VBoxContainer.new()
	panel.add_child(body)
	var row := HBoxContainer.new()
	body.add_child(row)
	var label := Label.new()
	label.text = title
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_ui_label(label, 9, UITokens.INK_DARK)
	row.add_child(label)
	var value := Label.new()
	value.name = "Readiness_" + key
	UITokens.style_mono_label(value, 11, UITokens.INK_DARK)
	row.add_child(value)
	var bar := UITokens.make_brass_progress_bar(0.0)
	bar.max_value = maximum
	bar.custom_minimum_size = Vector2(0, 8)
	body.add_child(bar)
	_readiness_values[key] = {"label": value, "bar": bar}

func _build_command_panel(parent: VBoxContainer) -> void:
	var panel := _section("COMMAND ORDERS · LIVE CAMPAIGN ACTIONS")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	var button_grid := GridContainer.new()
	button_grid.columns = 3
	button_grid.add_theme_constant_override("h_separation", 7)
	button_grid.add_theme_constant_override("v_separation", 7)
	body.add_child(button_grid)
	_btn_muster = _make_action_button(button_grid, "MUSTER +30 · 700 SM", true, _on_muster_pressed)
	_btn_academy = _make_action_button(button_grid, "ACADEMY DRILL · 550 SM", false, _on_academy_pressed)
	_btn_watch = _make_action_button(button_grid, "REINFORCE WATCH · 650 SM", false, _on_watch_pressed)
	_btn_summon = _make_action_button(button_grid, "SUMMON FIELD ARMY · 30 INFLUENCE", true, _on_summon_pressed)
	_btn_boost = _make_action_button(button_grid, "BOOST COHESION · 15 INFLUENCE", false, _on_boost_pressed)
	_btn_disband = _make_action_button(button_grid, "DISBAND FIELD ARMY", false, _on_disband_pressed)
	var rally := HBoxContainer.new()
	rally.add_theme_constant_override("separation", 8)
	body.add_child(rally)
	_rally_picker = OptionButton.new()
	_rally_picker.name = "MilitaryRallyPoint"
	_rally_picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for sid: String in ["blackthorne_keep", "frostgate", "greybridge", "valedorn", "autumnfalls"]:
		var rec: Dictionary = Vault.settlements_by_id.get(sid, {}) as Dictionary
		if not rec.is_empty():
			_rally_picker.add_item(str(rec.get("name", sid)))
			_rally_picker.set_item_metadata(_rally_picker.item_count - 1, sid)
	rally.add_child(_rally_picker)
	_btn_rally = Button.new()
	_btn_rally.text = "ISSUE MARCH ORDER"
	UITokens.apply_gold_cta_style(_btn_rally)
	_btn_rally.pressed.connect(_on_rally_pressed)
	rally.add_child(_btn_rally)
	var war_note := Label.new()
	war_note.text = "Campaign-level war declarations are not enabled by the current legal/claims model. Use the verified diplomatic docket and tactical engagement system; this screen will not invent a casus belli."
	war_note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(war_note, 10, UITokens.IVORY_MUTED)
	body.add_child(war_note)
	var battle := Button.new()
	battle.text = "LAUNCH TACTICAL ENGAGEMENT"
	UITokens.apply_dilemma_button_style(battle, true)
	battle.pressed.connect(func() -> void: tactical_battle_requested.emit())
	body.add_child(battle)

func _make_action_button(parent: GridContainer, label: String, primary: bool, callback: Callable) -> Button:
	var button := Button.new()
	button.text = label
	button.custom_minimum_size = Vector2(0, 42)
	button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.apply_dilemma_button_style(button, primary)
	button.pressed.connect(callback)
	parent.add_child(button)
	return button

func _build_regiments(parent: VBoxContainer) -> void:
	var panel := _section("ACTIVE REGIMENTS & RETINUE COMPOSITION")
	var body: VBoxContainer = _section_body(panel)
	parent.add_child(panel)
	_troop_roster = VBoxContainer.new()
	_troop_roster.add_theme_constant_override("separation", 4)
	body.add_child(_troop_roster)
	var row := HBoxContainer.new()
	body.add_child(row)
	var open_party := Button.new()
	open_party.text = "OPEN PARTY & TROOP TREE"
	UITokens.apply_gold_cta_style(open_party)
	open_party.pressed.connect(func() -> void: party_requested.emit())
	row.add_child(open_party)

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

func _on_state_changed() -> void:
	refresh()

func _on_muster_pressed() -> void:
	CampaignState.levy_banner_cadre("Blackthorne Keep")
	refresh()

func _on_academy_pressed() -> void:
	var ok: bool = CampaignState.commission_academy_drill()
	_feedback.text = "Academy drill commissioned." if ok else "Academy drill was not commissioned; see the Chronicle for the treasury requirement."
	refresh()

func _on_watch_pressed() -> void:
	var ok: bool = CampaignState.reinforce_watch_stations()
	_feedback.text = "Frontier watch stations reinforced." if ok else "Watch reinforcement was not commissioned; see the Chronicle for the treasury requirement."
	refresh()

func _on_summon_pressed() -> void:
	var parts: Array[Dictionary] = [
		{"id":"black_banner","name":"Black Banner","strength":CampaignState.black_banner_active,"distance_km":0.0},
		{"id":"frostgate_watch","name":"Frostgate Watch","strength":85,"distance_km":18.0},
		{"id":"greybridge_ward","name":"Greybridge Ward","strength":64,"distance_km":24.0}
	]
	var party_ids: Array[String] = ["black_banner", "frostgate_watch", "greybridge_ward"]
	var strengths: Array[int] = [CampaignState.black_banner_active, 85, 64]
	var result: Dictionary = CampaignState.kingdom_sim.summon_army(party_ids, strengths, 30.0)
	if bool(result.get("ok", false)):
		CampaignState.army_cohesion_sim.call("form_army", "eldar_garamov", parts)
		CampaignState.add_chronicle("A combined field army was summoned under Eldar Garamov's command from the recorded Banner, Frostgate Watch and Greybridge Ward columns.")
		CampaignState.state_changed.emit()
		_feedback.text = "Combined field army summoned."
	else:
		_feedback.text = "Field army could not be summoned: sufficient Influence and an eligible column are required."
	refresh()

func _on_boost_pressed() -> void:
	var before: float = float(CampaignState.army_cohesion_sim.get("cohesion"))
	if not bool(CampaignState.army_cohesion_sim.get("active")):
		_feedback.text = "No combined field army is currently active."
		return
	CampaignState.kingdom_sim.boost_army_cohesion(15.0)
	CampaignState.army_cohesion_sim.call("boost_cohesion", 28.0)
	CampaignState.add_chronicle("Eldar's combined field army was resupplied and its cohesion reinforced.")
	CampaignState.state_changed.emit()
	_feedback.text = "Cohesion reinforced from %.0f to %.0f." % [before, float(CampaignState.army_cohesion_sim.get("cohesion"))]
	refresh()

func _on_disband_pressed() -> void:
	if bool(CampaignState.army_cohesion_sim.get("active")):
		CampaignState.army_cohesion_sim.call("dismiss_army")
		CampaignState.kingdom_sim.active_army.clear()
		CampaignState.add_chronicle("The combined field army was stood down; constituent forces remain in their own establishments.")
		CampaignState.state_changed.emit()
		_feedback.text = "Combined field army stood down."
	refresh()

func _on_rally_pressed() -> void:
	if _rally_picker.selected < 0:
		return
	var sid: String = str(_rally_picker.get_item_metadata(_rally_picker.selected))
	CampaignState.command_march_to(sid)
	_feedback.text = "March order issued to %s." % str((Vault.settlements_by_id.get(sid, {}) as Dictionary).get("name", sid))
	refresh()

func refresh() -> void:
	if _force_values.is_empty():
		return
	(_force_values["banner"] as Label).text = "%s / %s" % [UITokens.format_int(CampaignState.black_banner_active), UITokens.format_int(CampaignState.black_banner_sworn)]
	(_force_values["wardens"] as Label).text = "%s · 31 STATIONS" % UITokens.format_int(CampaignState.domain_wardens)
	var army_active: bool = bool(CampaignState.army_cohesion_sim.get("active"))
	var army_strength: int = int(CampaignState.army_cohesion_sim.call("get_total_strength"))
	(_force_values["army"] as Label).text = ("%s · %d" % ["MUSTERED", army_strength]) if army_active else "NOT SUMMONED"
	_set_readiness("watch", CampaignState.watch_station_readiness, " %d%%" % CampaignState.watch_station_readiness)
	_set_readiness("academy", CampaignState.academy_training_level, "TIER %d" % CampaignState.academy_training_level)
	_set_readiness("cohesion", float(CampaignState.army_cohesion_sim.get("cohesion")), " %.0f / 100" % float(CampaignState.army_cohesion_sim.get("cohesion")))
	_set_readiness("grain", CampaignState.winter_grain_t, " %s t" % UITokens.format_int(CampaignState.winter_grain_t))
	if _army_status != null:
		_army_status.text = "Combined army active" if army_active else "No combined field army"
	if _troop_roster != null:
		for child: Node in _troop_roster.get_children():
			child.queue_free()
		var rows: Array[Dictionary] = CampaignState.party_troops
		if rows.is_empty():
			var empty := Label.new()
			empty.text = "No troop composition is attached to this campaign origin. Use the Party workspace to inspect the active retinue and recruitable troops."
			UITokens.style_serif_label(empty, 11, UITokens.INK_MUTED, true)
			_troop_roster.add_child(empty)
		else:
			for troop: Dictionary in rows:
				var label := Label.new()
				label.text = "%s · %s" % [str(troop.get("name", troop.get("id", "Regiment"))), UITokens.format_int(int(troop.get("count", 0)))]
				UITokens.style_ui_label(label, 11, UITokens.INK_DARK)
				_troop_roster.add_child(label)
	if _btn_muster != null:
		_btn_muster.disabled = CampaignState.treasury_sm < 700 or CampaignState.black_banner_active >= CampaignState.black_banner_sworn
		_btn_academy.disabled = CampaignState.treasury_sm < 550
		_btn_watch.disabled = CampaignState.treasury_sm < 650
		_btn_summon.disabled = float(CampaignState.kingdom_sim.clan_influence) < 30.0 or army_active
		_btn_boost.disabled = not army_active or float(CampaignState.kingdom_sim.clan_influence) < 15.0
		_btn_disband.disabled = not army_active

func _set_readiness(key: String, value: float, label_text: String) -> void:
	if not _readiness_values.has(key):
		return
	var parts: Dictionary = _readiness_values[key] as Dictionary
	(parts["label"] as Label).text = label_text
	(parts["bar"] as ProgressBar).value = value

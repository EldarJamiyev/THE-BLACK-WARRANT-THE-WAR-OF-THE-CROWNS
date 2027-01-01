class_name DomainCrownsPanel
extends VBoxContainer

signal open_character_requested(character_id: String)
signal locate_settlement_requested(settlement_id: String)
## DomainCrownsPanel — Modular Royal Ledger facade delegating to res://ui/screens/domain_panel_modules/.

const _DomainOverview := preload("res://ui/screens/domain_panel_modules/domain_overview_builder.gd")
const _CrownsAlmanac := preload("res://ui/screens/domain_panel_modules/crowns_almanac_builder.gd")
const _ArchAtlas := preload("res://ui/screens/domain_panel_modules/architectural_atlas_builder.gd")

var _content_box: VBoxContainer
var _crowns_tab: String = "electors"
var _selected_elector_id: String = ""
var _elector_row_buttons: Dictionary = {}
var _elector_detail_title: Label = null
var _elector_detail_mods: Label = null
var _elector_detail_preview: Label = null
var _elector_detail_profile: Label = null
var _elector_profile_button: Button = null
var _elector_profile_character_id: String = ""

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)
	_content_box = VBoxContainer.new()
	_content_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_box.add_theme_constant_override("separation", 14)
	add_child(_content_box)

func show_domain() -> void:
	_clear()
	_DomainOverview.build(self, _content_box)

func show_crowns() -> void:
	_clear()
	var vellum := PanelContainer.new()
	vellum.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	_content_box.add_child(vellum)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	vellum.add_child(vb)

	var tab_hb := HBoxContainer.new()
	tab_hb.add_theme_constant_override("separation", 8)
	vb.add_child(tab_hb)
	for spec: Array in [
		["Seven Electors (%d / %d Pledged)" % [CampaignState.electors_pledged, CampaignState.electors_total], "electors"],
		["All 13 Polities & Treaties", "polities"],
		["Cultures & Faiths", "almanac"],
		["Architecture & Landmarks", "architecture"]
	]:
		var tb := Button.new()
		tb.text = str(spec[0])
		tb.custom_minimum_size = Vector2(260, 34)
		var tid: String = str(spec[1])
		if tid == _crowns_tab:
			tb.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			tb.add_theme_color_override("font_color", UITokens.IVORY)
		else:
			tb.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			tb.add_theme_color_override("font_color", UITokens.INK_DARK)
		tb.pressed.connect(func() -> void:
			_crowns_tab = tid
			show_crowns()
		)
		tab_hb.add_child(tb)

	if _crowns_tab == "electors":
		_build_electors_view(vb)
	elif _crowns_tab == "polities":
		_CrownsAlmanac.build_polities_treaties_view(self, vb)
	elif _crowns_tab == "architecture":
		_ArchAtlas.build(vb, locate_settlement_requested)
	else:
		_CrownsAlmanac.build_realm_almanac_view(vb)

func _build_electors_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE SEVEN ELECTORS OF VALEDORN", "PLEDGED: %d / %d  ·  4 REQUIRED FOR LAWFUL HIGH THRONE ASCENSION" % [CampaignState.electors_pledged, CampaignState.electors_total], true)

	_elector_row_buttons.clear()
	var keys: Array = CampaignState.elector_standings.keys()
	if (_selected_elector_id.is_empty() or not CampaignState.elector_standings.has(_selected_elector_id)) and not keys.is_empty():
		_selected_elector_id = str(keys[0])

	var list_scroll := ScrollContainer.new()
	list_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	list_scroll.size_flags_stretch_ratio = 1.45
	vb.add_child(list_scroll)
	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 6)
	list_scroll.add_child(list_vb)

	for eid_v: Variant in keys:
		var eid: String = str(eid_v)
		var rec: Dictionary = CampaignState.elector_standings[eid] as Dictionary
		var pledged: bool = bool(rec.get("pledged", false))
		var standing: int = int(rec.get("standing", 50))
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		card.add_child(row)

		var sel_btn := Button.new()
		sel_btn.text = str(rec.get("name", eid))
		sel_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		sel_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		sel_btn.add_theme_font_override("font", UITokens.font_serif())
		sel_btn.add_theme_font_size_override("font_size", 15)
		var eid_cap: String = eid
		sel_btn.pressed.connect(func() -> void: select_elector(eid_cap))
		row.add_child(sel_btn)
		_elector_row_buttons[eid] = sel_btn

		var bar: ProgressBar = UITokens.make_brass_progress_bar(float(standing))
		bar.custom_minimum_size = Vector2(150, 10)
		bar.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(bar)

		var st_lbl := Label.new()
		st_lbl.text = "%d/100 · %s" % [standing, "PLEDGED" if pledged else "UNDECIDED"]
		st_lbl.custom_minimum_size = Vector2(162, 0)
		UITokens.style_mono_label(st_lbl, 13, UITokens.STATUS_READY_VELLUM if pledged else UITokens.WAX_CRIMSON)
		row.add_child(st_lbl)

		if not pledged:
			var b := Button.new()
			b.text = "Dispatch Envoy (800 SM)"
			b.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			b.pressed.connect(func() -> void:
				_selected_elector_id = eid_cap
				CampaignState.dispatch_elector_envoy(eid_cap)
				show_crowns()
			)
			row.add_child(b)

	var detail := PanelContainer.new()
	detail.custom_minimum_size = Vector2(0, 162)
	detail.size_flags_vertical = Control.SIZE_SHRINK_END
	detail.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	vb.add_child(detail)
	var dhb := HBoxContainer.new()
	dhb.add_theme_constant_override("separation", 16)
	detail.add_child(dhb)
	var crest := TextureRect.new()
	crest.texture = UITokens.icon("garamov_crest")
	crest.custom_minimum_size = Vector2(54, 62)
	crest.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	crest.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	dhb.add_child(crest)

	var dvb := VBoxContainer.new()
	dvb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dvb.add_theme_constant_override("separation", 5)
	dhb.add_child(dvb)
	_elector_detail_title = Label.new()
	UITokens.style_display_label(_elector_detail_title, 15, UITokens.BRASS_BRIGHT)
	dvb.add_child(_elector_detail_title)
	_elector_detail_mods = Label.new()
	_elector_detail_mods.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_elector_detail_mods, 13, Color("#E8DFCE"))
	dvb.add_child(_elector_detail_mods)
	_elector_detail_preview = Label.new()
	_elector_detail_preview.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_elector_detail_preview, 12, Color("#D8C7A6"), true)
	dvb.add_child(_elector_detail_preview)
	_elector_detail_profile = Label.new()
	_elector_detail_profile.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_elector_detail_profile, 12, Color("#E8DFCE"))
	dvb.add_child(_elector_detail_profile)
	_elector_profile_button = Button.new()
	_elector_profile_button.text = "Open full character dossier"
	_elector_profile_button.custom_minimum_size = Vector2(0, 28)
	_elector_profile_button.pressed.connect(_open_selected_elector_profile)
	dvb.add_child(_elector_profile_button)

	select_elector(_selected_elector_id)

func select_elector(eid: String) -> void:
	if not CampaignState.elector_standings.has(eid):
		for k_v: Variant in CampaignState.elector_standings.keys():
			var k: String = str(k_v)
			var r: Dictionary = CampaignState.elector_standings[k] as Dictionary
			if str(r.get("name", "")).to_lower().contains(eid.to_lower()):
				eid = k
				break
	if not CampaignState.elector_standings.has(eid):
		return
	_selected_elector_id = eid
	for k: String in _elector_row_buttons.keys():
		var sb: Button = _elector_row_buttons[k] as Button
		if not is_instance_valid(sb):
			continue
		if k == eid:
			sb.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			sb.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 2))
			sb.add_theme_color_override("font_color", Color("#FFF8E8"))
			sb.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		else:
			sb.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			sb.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.24, 0.18, 0.14, 0.94), UITokens.BRASS_BRIGHT, 1))
			sb.add_theme_color_override("font_color", UITokens.INK_DARK)
			sb.add_theme_color_override("font_hover_color", Color("#FFF8E8"))
	var srec: Dictionary = CampaignState.elector_standings[eid] as Dictionary
	var sname: String = str(srec.get("name", eid))
	var sstand: int = int(srec.get("standing", 50))
	var spledged: bool = bool(srec.get("pledged", false))
	if _elector_detail_title != null:
		_elector_detail_title.text = "ELECTOR DOSSIER · %s (%d/100)" % [sname.to_upper(), sstand]
	if _elector_detail_mods != null:
		var recorded_positions: Dictionary = {
			"garamov_domain": "House Garamov holds the Domain's sovereign seat and one recorded Elector pledge.",
			"valedorn": "Queen Isolde is the incumbent claimant; the High Throne remains contested after King Aldric III's death.",
			"garam": "King Rovan III rules from Rimegard and holds an Elector voice. His recorded concern is keeping winter trade passages open for Garam's furs and timber.",
			"veyrmark": "Veyrmark is an autonomous principality with its own seat at Silvercross and an Elector's role under the old compact.",
			"lumenhold": "Arch-Prelate Solon Vane represents Lumenhold's religious authority. A separate personal voting condition is not established in this dossier.",
			"marcher": "Voivode Dragomir governs the flood-prone River Marches, where crossings and contested routes affect regional security.",
			"goldmere": "Countess Elsbeth holds an Elector seat and oversees critical winter river-grain barges."
		}
		_elector_detail_mods.text = "RECORDED POSITION & INTERESTS\n%s\n\nThe displayed standing is the live campaign value. Where a personal condition is not documented, none is inferred." % str(recorded_positions.get(eid, "No separate public position is indexed for this Elector."))
	if _elector_detail_preview != null:
		var next_stand: int = mini(100, sstand + 14)
		_elector_detail_preview.text = "Diplomatic Envoy Preview (800 SM): Raises standing to %d/100%s" % [
			next_stand,
			" — SEALS ELECTOR PLEDGE (75+ threshold reached!)" if (not spledged and next_stand >= 75) else (" — Pledge already sealed." if spledged else " (requires 75/100 for formal High Throne pledge).")
		]
	var character_ids: Dictionary = {
		"garamov_domain": "eldar_garamov", "valedorn": "isolde_valemont", "garam": "rovan_iii",
		"veyrmark": "othmar_veyrmark", "lumenhold": "arch_prelate_solon", "marcher": "dragomir_vukovic", "goldmere": "elsbeth_goldmere"
	}
	_elector_profile_character_id = str(character_ids.get(eid, ""))
	var person: Dictionary = Vault.characters_by_id.get(_elector_profile_character_id, {}) as Dictionary
	if _elector_detail_profile != null:
		_elector_detail_profile.text = str(person.get("summary", "No linked character biography is indexed for this Elector.")) if not person.is_empty() else "No linked character profile is indexed for this Elector."
	if _elector_profile_button != null:
		_elector_profile_button.visible = not person.is_empty()

func _open_selected_elector_profile() -> void:
	if not _elector_profile_character_id.is_empty():
		open_character_requested.emit(_elector_profile_character_id)

func get_active_elector_dossier_title() -> String:
	return _elector_detail_title.text if _elector_detail_title != null else ""

func _format_landmark_campaign_context(entry: Dictionary) -> String:
	return _ArchAtlas._format_landmark_campaign_context(entry)

func _find_governance_profile(polity_id: String) -> Dictionary:
	return _CrownsAlmanac.find_governance_profile(polity_id)

func _clear() -> void:
	for c: Node in _content_box.get_children():
		c.queue_free()

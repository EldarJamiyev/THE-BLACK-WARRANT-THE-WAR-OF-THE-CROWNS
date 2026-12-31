class_name KingdomCouncilUI
extends VBoxContainer
## KingdomCouncilUI — Clan Tier 0–6, Mercenary/Vassal/Sovereign Status, 20 Policy Ballots
## with live AI Vassal vote breakdown, Fief Construction Queue, and Multi-Party Army Cohesion.

var _lbl_summary: Label = null
var _lbl_electors: Label = null
var _lbl_ballot: Label = null
var _policy_box: VBoxContainer = null
var _policy_filter: String = "All"
var _filter_buttons: Dictionary = {}
var _fief_box: VBoxContainer = null
var _lbl_army: Label = null
var _opt_proj: OptionButton = null

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 10)

	var top_card := PanelContainer.new()
	top_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	add_child(top_card)
	var thb := HBoxContainer.new()
	thb.add_theme_constant_override("separation", 10)
	top_card.add_child(thb)
	_lbl_summary = Label.new()
	_lbl_summary.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITokens.style_mono_label(_lbl_summary, 13, UITokens.IVORY)
	thb.add_child(_lbl_summary)

	var b_merc := Button.new()
	b_merc.text = "Mercenary"
	UITokens.apply_dilemma_button_style(b_merc, false)
	b_merc.pressed.connect(func() -> void:
		CampaignState.kingdom_sim.sign_mercenary_contract("valedorn", 65)
		refresh()
	)
	thb.add_child(b_merc)

	var b_vassal := Button.new()
	b_vassal.text = "Vassal"
	UITokens.apply_dilemma_button_style(b_vassal, false)
	b_vassal.pressed.connect(func() -> void:
		CampaignState.kingdom_sim.swear_vassalage("valedorn", "greybridge")
		refresh()
	)
	thb.add_child(b_vassal)

	var b_sov := Button.new()
	b_sov.text = "Declare Sovereign"
	UITokens.apply_gold_cta_style(b_sov)
	b_sov.pressed.connect(func() -> void:
		CampaignState.kingdom_sim.declare_sovereign_kingdom()
		refresh()
	)
	thb.add_child(b_sov)

	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 14)
	add_child(split)

	# LEFT: 20 Policy Ballots + Real AI Vassal Vote Breakdown
	var pol_sheet := PanelContainer.new()
	pol_sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pol_sheet.size_flags_stretch_ratio = 1.35
	pol_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	split.add_child(pol_sheet)
	var pvb := VBoxContainer.new()
	pvb.add_theme_constant_override("separation", 6)
	pol_sheet.add_child(pvb)
	var phdr := SectionHeader.new()
	pvb.add_child(phdr)
	phdr.configure("KINGDOM POLICIES (20)", "INFLUENCE BALLOTS · REAL AI VASSAL VOTES", true)
	_lbl_electors = Label.new()
	UITokens.style_mono_label(_lbl_electors, 12, UITokens.INK_DARK)
	pvb.add_child(_lbl_electors)
	var filt_hb := HBoxContainer.new()
	filt_hb.add_theme_constant_override("separation", 6)
	pvb.add_child(filt_hb)
	for f_name: String in ["All", "Active", "Available"]:
		var fb := Button.new()
		fb.text = f_name
		fb.custom_minimum_size = Vector2(82, 26)
		var cap_f: String = f_name
		fb.pressed.connect(func() -> void: set_policy_filter(cap_f))
		filt_hb.add_child(fb)
		_filter_buttons[f_name] = fb
	_lbl_ballot = Label.new()
	_lbl_ballot.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_lbl_ballot, 12, UITokens.INK_DARK, true)
	pvb.add_child(_lbl_ballot)
	var p_scroll := ScrollContainer.new()
	p_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	pvb.add_child(p_scroll)
	_policy_box = VBoxContainer.new()
	_policy_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_policy_box.add_theme_constant_override("separation", 4)
	p_scroll.add_child(_policy_box)

	# RIGHT: Fief Construction Queue + Multi-Party Army Cohesion
	var right_vb := VBoxContainer.new()
	right_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_vb.size_flags_stretch_ratio = 0.95
	right_vb.add_theme_constant_override("separation", 10)
	split.add_child(right_vb)

	var fief_sheet := PanelContainer.new()
	fief_sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	fief_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	right_vb.add_child(fief_sheet)
	var fvb := VBoxContainer.new()
	fvb.add_theme_constant_override("separation", 6)
	fief_sheet.add_child(fvb)
	var fhdr := Label.new()
	fhdr.text = "FIEF CONSTRUCTION QUEUE"
	UITokens.style_display_label(fhdr, 13, UITokens.INK_DARK)
	fvb.add_child(fhdr)
	_opt_proj = OptionButton.new()
	for pk: Variant in KingdomSim.FIEF_PROJECTS.keys():
		var pd: Dictionary = KingdomSim.FIEF_PROJECTS[str(pk)] as Dictionary
		_opt_proj.add_item("%s (%d SM · %dd)" % [str(pd["name"]), int(pd["cost_sm"]), int(pd["build_days"])])
		_opt_proj.set_item_metadata(_opt_proj.item_count - 1, str(pk))
	fvb.add_child(_opt_proj)
	_fief_box = VBoxContainer.new()
	_fief_box.add_theme_constant_override("separation", 4)
	fvb.add_child(_fief_box)

	var army_card := PanelContainer.new()
	army_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	right_vb.add_child(army_card)
	var avb := VBoxContainer.new()
	avb.add_theme_constant_override("separation", 6)
	army_card.add_child(avb)
	var ahdr := Label.new()
	ahdr.text = "MULTI-PARTY ARMY COHESION"
	UITokens.style_display_label(ahdr, 13, UITokens.BRASS_BRIGHT)
	avb.add_child(ahdr)
	_lbl_army = Label.new()
	_lbl_army.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(_lbl_army, 12, UITokens.IVORY)
	avb.add_child(_lbl_army)
	var ahb := HBoxContainer.new()
	ahb.add_theme_constant_override("separation", 6)
	var b_sum := Button.new()
	b_sum.text = "Summon Army"
	UITokens.apply_gold_cta_style(b_sum)
	b_sum.pressed.connect(func() -> void:
		CampaignState.kingdom_sim.summon_army(["black_banner", "frostgate_watch", "greybridge_ward"], [CampaignState.black_banner_active, 85, 64], 30.0)
		CampaignState.army_cohesion_sim.call("form_army", "eldar_garamov", [
			{"id": "black_banner", "name": "Black Banner", "strength": CampaignState.black_banner_active, "distance_km": 0.0},
			{"id": "frostgate_watch", "name": "Frostgate Watch", "strength": 85, "distance_km": 18.0},
			{"id": "greybridge_ward", "name": "Greybridge Ward", "strength": 64, "distance_km": 24.0}
		])
		refresh()
	)
	ahb.add_child(b_sum)
	var b_boost := Button.new()
	b_boost.text = "Boost Cohesion"
	UITokens.apply_dilemma_button_style(b_boost, true)
	b_boost.pressed.connect(func() -> void:
		CampaignState.kingdom_sim.boost_army_cohesion(15.0)
		CampaignState.army_cohesion_sim.call("boost_cohesion", 28.0)
		refresh()
	)
	ahb.add_child(b_boost)
	avb.add_child(ahb)

	refresh()

func set_policy_filter(filter_name: String) -> void:
	_policy_filter = filter_name if filter_name in ["All", "Active", "Available"] else "All"
	refresh()

func get_elector_tracker_text() -> String:
	return _lbl_electors.text if _lbl_electors != null else ""

func refresh() -> void:
	var ks: KingdomSim = CampaignState.kingdom_sim
	_lbl_summary.text = "Tier %d · Renown %d · Influence %.0f · Status: %s · Active Laws: %d/20" % [
		ks.clan_tier, ks.clan_renown, ks.clan_influence, ks.kingdom_status.capitalize(), ks.active_policies.size()
	]
	if _lbl_electors != null:
		_lbl_electors.text = "High Throne formal Electoral recognitions: %d / %d (%d required for lawful acclamation)" % [
			CampaignState.electors_pledged, CampaignState.electors_total, CampaignState.electors_required
		]
	for fk: Variant in _filter_buttons.keys():
		UITokens.apply_dilemma_button_style(_filter_buttons[fk] as Button, str(fk) == _policy_filter)
	if not ks.last_ballot.is_empty():
		var bv: Array = ks.last_ballot.get("vassal_votes", []) as Array
		_lbl_ballot.text = "Last Ballot (%s): %s · %d Yes vs %d No (%d Vassal Votes)" % [
			str(ks.last_ballot.get("policy_id", "")),
			"PASSED" if bool(ks.last_ballot.get("passed", false)) else "DEFEATED",
			int(ks.last_ballot.get("yes_votes", 0)),
			int(ks.last_ballot.get("no_votes", 0)),
			bv.size()
		]
	else:
		_lbl_ballot.text = "Spend 50 Influence to propose or repeal a realm statute before the council."

	for c: Node in _policy_box.get_children():
		c.queue_free()
	for p: Dictionary in KingdomSim.POLICIES:
		var pid: String = str(p["id"])
		var active: bool = ks.active_policies.has(pid)
		if _policy_filter == "Active" and not active:
			continue
		if _policy_filter == "Available" and active:
			continue
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 6)
		card.add_child(row)
		var l := Label.new()
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.text = "%s%s" % [str(p["name"]), " [ACTIVE]" if active else ""]
		UITokens.style_ui_label(l, 12, UITokens.INK_DARK)
		row.add_child(l)
		var b_vote := Button.new()
		b_vote.text = "Repeal" if active else "Vote Yes"
		b_vote.custom_minimum_size = Vector2(92, 28)
		UITokens.apply_dilemma_button_style(b_vote, not active)
		var cap_pid: String = pid
		var cap_sup: bool = not active
		b_vote.pressed.connect(func() -> void:
			ks.vote_policy(cap_pid, cap_sup, 50.0)
			CampaignState.state_changed.emit()
			refresh()
		)
		row.add_child(b_vote)
		_policy_box.add_child(card)

	for fc: Node in _fief_box.get_children():
		fc.queue_free()
	for sid_v: Variant in ks.fief_ledgers.keys():
		var sid: String = str(sid_v)
		var fl: Dictionary = ks.fief_ledgers[sid] as Dictionary
		var row_f := HBoxContainer.new()
		row_f.add_theme_constant_override("separation", 6)
		var flbl := Label.new()
		flbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var proj: String = str(fl.get("project_id", ""))
		flbl.text = "%s · L:%.0f P:%.0f S:%.0f%s" % [
			sid.replace("_", " ").capitalize(),
			float(fl["loyalty"]), float(fl["prosperity"]), float(fl["security"]),
			(" · Building: %s (%dd)" % [proj, int(fl["days_left"])] if not proj.is_empty() else "")
		]
		UITokens.style_ui_label(flbl, 11, UITokens.INK_DARK)
		row_f.add_child(flbl)
		var b_bld := Button.new()
		b_bld.text = "Build"
		b_bld.custom_minimum_size = Vector2(64, 26)
		UITokens.apply_gold_cta_style(b_bld)
		var cap_sid: String = sid
		b_bld.pressed.connect(func() -> void:
			var pkey: String = str(_opt_proj.get_item_metadata(_opt_proj.selected))
			var br: Dictionary = ks.start_fief_project(cap_sid, pkey, CampaignState.treasury_sm)
			if bool(br.get("ok", false)):
				CampaignState.treasury_sm -= int(br["cost_sm"])
				CampaignState.state_changed.emit()
				refresh()
		)
		row_f.add_child(b_bld)
		_fief_box.add_child(row_f)

	var a_cohesion: float = float(CampaignState.army_cohesion_sim.get("cohesion"))
	var a_str: int = int(CampaignState.army_cohesion_sim.call("get_total_strength"))
	if bool(CampaignState.army_cohesion_sim.get("active")):
		_lbl_army.text = "Army Active · Total Strength: %d · Cohesion: %.0f / 100" % [a_str, a_cohesion]
	else:
		_lbl_army.text = "No combined army summoned. Spend 30 Influence to muster garrisons."

class_name PartyScreen
extends VBoxContainer
## PartyScreen — tactical [P] Party & Garrison Screen:
## Structured 8-Culture Branching Troop Roster with XP Upgrades, Daily Wages, Party Speed Breakdown,
## Morale, and Captured Prisoners Tab (Recruit or Ransom for Treasury SM).

var _content_box: VBoxContainer = null
var _upgrade_buttons: Array[Button] = []

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 12)
	_content_box = VBoxContainer.new()
	_content_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_box.add_theme_constant_override("separation", 12)
	add_child(_content_box)
	refresh()

func refresh() -> void:
	for c: Node in _content_box.get_children():
		c.queue_free()
	_upgrade_buttons.clear()

	# 1. Top 4 Dark-Slate Summary Stat Cards
	var spd: Dictionary = CampaignState.compute_party_speed_breakdown()
	var daily_wages: int = CampaignState.compute_daily_party_wages()
	var total_men: int = TroopTreeData.get_total_troop_count(CampaignState.party_troops)
	var total_pris: int = 0
	for p: Variant in CampaignState.party_prisoners:
		if p is Dictionary:
			total_pris += int((p as Dictionary).get("count", 0))

	var top_hb := HBoxContainer.new()
	top_hb.add_theme_constant_override("separation", 12)
	_content_box.add_child(top_hb)
	for spec: Array in [
		["ACTIVE BLACK BANNER", "%d / %d" % [total_men, CampaignState.black_banner_sworn], "host"],
		["DAILY PARTY WAGES", "%d SM / day" % daily_wages, "treasury"],
		["MARCH SPEED", "%.1f km/h (%s)" % [float(spd.get("total_kmh", 5.2)), str(spd.get("note", "Balanced"))], "atlas"],
		["MORALE & PRISONERS", "%d / 100 · %d Captives" % [CampaignState.party_morale, total_pris], "realm"]
	]:
		var card := PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
		top_hb.add_child(card)
		var sb := StatBlock.new()
		card.add_child(sb)
		sb.configure(str(spec[2]), str(spec[0]), str(spec[1]), false)

	# 2. Split 2-Column Aged Vellum Ledger: Left = Structured Troop Roster & Upgrades | Right = Prisoners & Culture Tree
	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 16)
	_content_box.add_child(split)

	# LEFT: Troop Roster & Branching XP Promotions
	var left_sheet := PanelContainer.new()
	left_sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_sheet.size_flags_stretch_ratio = 1.35
	left_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	split.add_child(left_sheet)

	var lvb := VBoxContainer.new()
	lvb.add_theme_constant_override("separation", 8)
	left_sheet.add_child(lvb)

	var lhdr := SectionHeader.new()
	lvb.add_child(lhdr)
	lhdr.configure("SWORN TROOP ROSTER · BRANCHING PROMOTIONS", "8-CULTURE TROOP TREES (TIERS I–VI) · EARN XP IN 3D BATTLES TO PROMOTE", true)

	var b_tree := Button.new()
	b_tree.text = "Inspect 8-Culture 6-Tier Troop Trees"
	b_tree.custom_minimum_size = Vector2(240, 32)
	UITokens.apply_dilemma_button_style(b_tree, false)
	b_tree.pressed.connect(func() -> void:
		for c: Node in _content_box.get_children():
			c.queue_free()
		var tv := TroopTreeViewer.new()
		tv.setup(CampaignState.player_culture_id, CampaignState.player_location_id, 60)
		_content_box.add_child(tv)
		var b_back := Button.new()
		b_back.text = "Back to Party Roster"
		UITokens.apply_gold_cta_style(b_back)
		b_back.pressed.connect(func() -> void: refresh())
		_content_box.add_child(b_back)
	)
	lvb.add_child(b_tree)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	lvb.add_child(scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 6)
	scroll.add_child(list_vb)

	for row_v: Variant in CampaignState.party_troops:
		if not (row_v is Dictionary):
			continue
		var row: Dictionary = row_v as Dictionary
		var tid: String = str(row.get("id", ""))
		var cnt: int = int(row.get("count", 0))
		if cnt <= 0:
			continue
		var ready_up: int = int(row.get("ready_upgrade", 0))
		var tdef: Dictionary = TroopTreeData.get_def(tid)
		if not TroopTreeData.TROOP_DEFS.has(tid):
			var db_def: Dictionary = TroopTreeDB.get_troop(tid)
			if str(db_def.get("id", "")) == tid:
				tdef = db_def
		var upgrades: Array = tdef.get("upgrades", []) as Array

		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)

		var rhb := HBoxContainer.new()
		rhb.add_theme_constant_override("separation", 10)
		card.add_child(rhb)

		var info_vb := VBoxContainer.new()
		info_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info_vb.add_theme_constant_override("separation", 2)
		rhb.add_child(info_vb)

		var nm := Label.new()
		nm.text = "%s  (×%d)" % [str(tdef.get("name", tid)), cnt]
		UITokens.style_display_label(nm, 14, UITokens.INK_DARK)
		info_vb.add_child(nm)

		var meta := Label.new()
		meta.text = "Tier %d · %s · %s · %d SM/day each" % [
			int(tdef.get("tier", 1)),
			str(tdef.get("culture", "Northern")),
			str(tdef.get("role", "infantry")).capitalize(),
			int(tdef.get("wage", 4))
		]
		UITokens.style_serif_label(meta, 12, Color("#3A2E24"), true)
		info_vb.add_child(meta)
		if ready_up > 0:
			var promo_pill := PanelContainer.new()
			promo_pill.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
			promo_pill.add_theme_stylebox_override("panel", UITokens.make_parchment_pill_style())
			var promo_lbl := Label.new()
			promo_lbl.text = "%d READY TO PROMOTE" % ready_up
			UITokens.style_display_label(promo_lbl, 11, UITokens.PROMO_AMBER)
			promo_pill.add_child(promo_lbl)
			info_vb.add_child(promo_pill)

		if ready_up > 0 and not upgrades.is_empty():
			for up_v: Variant in upgrades:
				var up_id: String = str(up_v)
				var up_def: Dictionary = TroopTreeData.get_def(up_id)
				var b_up := Button.new()
				b_up.text = "Promote → %s" % str(up_def.get("name", up_id)).split(" ")[-1]
				b_up.custom_minimum_size = Vector2(166, 36)
				UITokens.apply_gold_cta_style(b_up)
				b_up.add_theme_font_size_override("font_size", 14)
				var from_cap: String = tid
				var to_cap: String = up_id
				b_up.pressed.connect(func() -> void:
					CampaignState.promote_troop(from_cap, to_cap, 1)
					refresh()
				)
				rhb.add_child(b_up)
				_upgrade_buttons.append(b_up)

	# RIGHT: Captured Prisoners (Recruit or Ransom)
	var right_sheet := PanelContainer.new()
	right_sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_sheet.size_flags_stretch_ratio = 0.85
	right_sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	split.add_child(right_sheet)

	var rvb := VBoxContainer.new()
	rvb.add_theme_constant_override("separation", 8)
	right_sheet.add_child(rvb)

	var rhdr := SectionHeader.new()
	rvb.add_child(rhdr)
	rhdr.configure("CAPTURED PRISONERS", "RANSOM FOR TREASURY SILVER OR RECRUIT SWORN CAPTIVES", true)

	if CampaignState.party_prisoners.is_empty():
		var empty_l := Label.new()
		empty_l.text = "No prisoners currently held in the Black Banner baggage train.\nDefeat raiders or hostile columns in 3D battles to capture prisoners and arms."
		empty_l.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(empty_l, 14, Color("#3A2E24"), true)
		rvb.add_child(empty_l)
	else:
		for pv: Variant in CampaignState.party_prisoners:
			if not (pv is Dictionary):
				continue
			var pr: Dictionary = pv as Dictionary
			var pid: String = str(pr.get("id", ""))
			var pcnt: int = int(pr.get("count", 0))
			if pcnt <= 0:
				continue
			var pcard := PanelContainer.new()
			pcard.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
			rvb.add_child(pcard)
			var pvb := VBoxContainer.new()
			pvb.add_theme_constant_override("separation", 6)
			pcard.add_child(pvb)
			var plbl := Label.new()
			plbl.text = "%s  (×%d)  ·  Ransom %d SM each" % [str(pr.get("name", pid)), pcnt, int(pr.get("ransom_sm", 65))]
			UITokens.style_display_label(plbl, 13, UITokens.INK_DARK)
			pvb.add_child(plbl)
			var pbh := HBoxContainer.new()
			pbh.add_theme_constant_override("separation", 8)
			pvb.add_child(pbh)

			var b_rec := Button.new()
			b_rec.text = "Recruit (1)"
			b_rec.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			b_rec.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
			b_rec.add_theme_color_override("font_color", Color("#FFF8EA"))
			var cap_pid: String = pid
			b_rec.pressed.connect(func() -> void:
				CampaignState.recruit_prisoner(cap_pid)
				refresh()
			)
			pbh.add_child(b_rec)

			var b_ran := Button.new()
			b_ran.text = "Ransom All (+%d SM)" % (pcnt * int(pr.get("ransom_sm", 65)))
			b_ran.custom_minimum_size = Vector2(0, 38)
			b_ran.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			UITokens.apply_gold_cta_style(b_ran)
			b_ran.add_theme_font_size_override("font_size", 15)
			b_ran.pressed.connect(func() -> void:
				CampaignState.ransom_prisoner(cap_pid)
				refresh()
			)
			pbh.add_child(b_ran)

func get_upgrade_button_count() -> int:
	return _upgrade_buttons.size()

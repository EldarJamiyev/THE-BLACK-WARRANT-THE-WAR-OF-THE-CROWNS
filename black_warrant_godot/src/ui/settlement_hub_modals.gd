class_name SettlementHubModals
extends RefCounted
## SettlementHubModals — Interactive Aged Vellum hub builders for all 120 settlements:
## Market, Tavern, 3D Smithy, Arena Tournament, Alleyway Syndicate, Hideout Raid,
## Notable Recruitment / 8-Culture Troop Tree, Fief/Kingdom Council, Dynasty, Siege Assault/Defense,
## and live walkable 3D settlement scene entry hooks.

static func _make_action_btn(label_text: String, primary: bool = false) -> Button:
	var btn := Button.new()
	btn.text = label_text
	btn.custom_minimum_size = Vector2(180, 36)
	UITokens.apply_dilemma_button_style(btn, primary)
	btn.add_theme_font_size_override("font_size", 13)
	return btn

static func build_hub_sheet(
	settlement_id: String,
	action_id: String,
	on_close: Callable,
	on_launch_duel: Callable,
	on_launch_siege: Callable = Callable(),
	on_launch_keep: Callable = Callable(),
	on_launch_scene: Callable = Callable()
) -> Control:
	var s_rec: Dictionary = Vault.settlements_by_id.get(settlement_id, {"name": settlement_id}) as Dictionary
	var s_name: String = str(s_rec.get("name", settlement_id))
	var pol_id: String = str(s_rec.get("polityId", "garam"))

	match action_id:
		"market":
			var mk_wrap := VBoxContainer.new()
			mk_wrap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			mk_wrap.size_flags_vertical = Control.SIZE_EXPAND_FILL
			mk_wrap.add_theme_constant_override("separation", 6)
			if on_launch_scene.is_valid():
				var b_mk3d := _make_action_btn("Enter Walkable 3D Market Square", true)
				b_mk3d.pressed.connect(func() -> void:
					on_close.call()
					on_launch_scene.call("market_square_3d", settlement_id)
				)
				mk_wrap.add_child(b_mk3d)
			var mk_ui := SettlementMarketUI.new()
			mk_ui.setup(settlement_id)
			mk_wrap.add_child(mk_ui)
			return mk_wrap
		"smithy":
			return Smithy3DScreen.new()
		"recruit", "troops":
			var tv := TroopTreeViewer.new()
			tv.setup(_map_polity_to_culture(pol_id), settlement_id, 55)
			return tv
		"fief", "council":
			return KingdomCouncilUI.new()
		"dynasty":
			return DynastyTreeUI.new()
		"keep":
			if on_launch_keep.is_valid():
				on_close.call()
				on_launch_keep.call()

	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	sheet.add_child(vb)

	var status_lbl := Label.new()
	status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(status_lbl, 14, UITokens.INK_DARK)

	match action_id:
		"tournament":
			var hdr_t := Label.new()
			hdr_t.text = "%s · GRAND ARENA TOURNAMENT (4v4 -> 2v2 -> 1v1)" % s_name.to_upper()
			UITokens.style_display_label(hdr_t, 16, UITokens.INK_DARK)
			vb.add_child(hdr_t)
			status_lbl.text = "Enter the multi-round Grand Tournament (200 SM wager) for a 1,200 SM purse, renown, and prize helm."
			vb.add_child(status_lbl)
			var b_enter := _make_action_btn("Enter Tournament Arena (Wager 200 SM)", true)
			b_enter.pressed.connect(func() -> void:
				CampaignState.activities_sim.start_tournament(settlement_id, 200, CampaignState.treasury_sm)
				CampaignState.treasury_sm = maxi(0, CampaignState.treasury_sm - 200)
				on_close.call()
				on_launch_duel.call({
					"opponent_id": "cedric_ravenshield",
					"opponent_name": "%s Tourney Champion" % s_name,
					"is_spar": true,
					"opponent_hp": 190.0
				})
			)
			vb.add_child(b_enter)
		"siege":
			var hdr_sg := Label.new()
			hdr_sg.text = "%s · TWO-PHASE SIEGE CAMP, ASSAULT & DEFENSE" % s_name.to_upper()
			UITokens.style_display_label(hdr_sg, 16, UITokens.INK_DARK)
			vb.add_child(hdr_sg)
			if not CampaignState.siege_sim.active or CampaignState.siege_sim.target_settlement_id != settlement_id:
				CampaignState.siege_sim.begin_siege(settlement_id, CampaignState.black_banner_active, 140, 10.0)
			var st: Dictionary = CampaignState.siege_sim.get_status()
			status_lbl.text = "Garrison: %d | Food: %.1f d | Left Wall: %.0f HP | Right Wall: %.0f HP | Gate: %.0f HP | Engines: %s" % [
				int(st["defender_garrison"]), float(st["defender_food_days"]),
				float(st["wall_hp_left"]), float(st["wall_hp_right"]), float(st["gate_hp"]), str(st["built_engines"])
			]
			vb.add_child(status_lbl)
			var b_treb := _make_action_btn("Build Counterweight Trebuchet (4d)", false)
			b_treb.pressed.connect(func() -> void:
				CampaignState.siege_sim.queue_engine("trebuchet")
				var ns: Dictionary = CampaignState.siege_sim.step_siege_day()
				status_lbl.text = "Siege Day %d · Wall Left %.0f HP · Gate %.0f HP · Queued: %d" % [int(ns["days_besieged"]), float(ns["wall_hp_left"]), float(ns["gate_hp"]), int(ns["queued_count"])]
			)
			var b_ram := _make_action_btn("Build Battering Ram & Bombard Day", false)
			b_ram.pressed.connect(func() -> void:
				CampaignState.siege_sim.queue_engine("battering_ram")
				var ns: Dictionary = CampaignState.siege_sim.step_siege_day()
				status_lbl.text = "Siege Day %d · Garrison %d · Food %.1fd · Wall Left %.0f HP" % [int(ns["days_besieged"]), int(ns["defender_garrison"]), float(ns["defender_food_days"]), float(ns["wall_hp_left"])]
			)
			var b_assault := _make_action_btn("Launch 3D Siege Assault!", true)
			b_assault.pressed.connect(func() -> void:
				on_close.call()
				if on_launch_siege.is_valid():
					on_launch_siege.call(settlement_id)
			)
			vb.add_child(b_treb)
			vb.add_child(b_ram)
			vb.add_child(b_assault)
			if on_launch_scene.is_valid():
				var b_def := _make_action_btn("Command 3D Siege Defense", false)
				b_def.pressed.connect(func() -> void:
					on_close.call()
					on_launch_scene.call("siege_defense_3d", settlement_id)
				)
				vb.add_child(b_def)
		"alleyway":
			var alley_restriction: String = CampaignState.activities_sim.get_alleyway_takeover_restriction_reason(settlement_id)
			if not alley_restriction.is_empty():
				status_lbl.text = "SYNDICATE TAKEOVER UNAVAILABLE · " + alley_restriction
				vb.add_child(status_lbl)
			else:
				var hdr_al := Label.new()
				hdr_al.text = "%s · BACK-ALLEY SYNDICATE" % s_name.to_upper()
				UITokens.style_display_label(hdr_al, 16, UITokens.INK_DARK)
				vb.add_child(hdr_al)
				status_lbl.text = "Challenge local criminal gangs in %s and install a companion as alley boss (+85 SM/day)." % s_name
				vb.add_child(status_lbl)
				var b_al := _make_action_btn("Seize Back-Alley Syndicate", true)
				b_al.pressed.connect(func() -> void:
					var ar: Dictionary = CampaignState.activities_sim.resolve_alleyway_takeover(settlement_id, "tavian_rusk", true)
					if bool(ar.get("taken", false)):
						CampaignState.state_changed.emit()
						status_lbl.text = "Alleyway seized in %s! Tavian Rusk remits +85 SM/day." % s_name
					elif not str(ar.get("reason", "")).is_empty():
						status_lbl.text = str(ar.get("reason", ""))
				)
				vb.add_child(b_al)
				if on_launch_scene.is_valid():
					var b_al3d := _make_action_btn("Enter 3D Alley Skirmish", false)
					b_al3d.pressed.connect(func() -> void:
						on_close.call()
						on_launch_scene.call("alley_skirmish_3d", settlement_id)
					)
					vb.add_child(b_al3d)
		"hideout":
			var hdr_h := Label.new()
			hdr_h.text = "%s · OUTLAW HIDEOUT RAID" % s_name.to_upper()
			UITokens.style_display_label(hdr_h, 16, UITokens.INK_DARK)
			vb.add_child(hdr_h)
			status_lbl.text = "Lead an 8-man night squad into nearby outlaw camps outside %s (+540 SM spoils, +22 renown)." % s_name
			vb.add_child(status_lbl)
			var b_hd := _make_action_btn("Raid Outlaw Hideout", true)
			b_hd.pressed.connect(func() -> void:
				var hr: Dictionary = CampaignState.activities_sim.resolve_bandit_hideout_raid("%s Outlaw Den" % s_name, true)
				if bool(hr.get("cleared", false)):
					CampaignState.treasury_sm += int(hr.get("loot_sm", 540))
					CampaignState.kingdom_sim.add_renown(int(hr.get("renown_gain", 22)))
					CampaignState.state_changed.emit()
					status_lbl.text = "Hideout cleared! +%d SM spoils, +%d renown, %d captives freed." % [int(hr["loot_sm"]), int(hr["renown_gain"]), int(hr["prisoners_freed"])]
			)
			vb.add_child(b_hd)
			if on_launch_scene.is_valid():
				var b_hd3d := _make_action_btn("Enter 3D Hideout Raid", false)
				b_hd3d.pressed.connect(func() -> void:
					on_close.call()
					on_launch_scene.call("hideout_raid_3d", settlement_id)
				)
				vb.add_child(b_hd3d)
		"outer_hall", "frostgate_hall":
			var hdr_fh := Label.new()
			hdr_fh.text = "%s · DIPLOMATIC OUTER HALL" % s_name.to_upper()
			UITokens.style_display_label(hdr_fh, 16, UITokens.INK_DARK)
			vb.add_child(hdr_fh)
			status_lbl.text = "Enter the solemn stone outer hall to receive envoys, inspect sealed records, and conduct threshold parleys."
			vb.add_child(status_lbl)
			if on_launch_scene.is_valid():
				var b_fh := _make_action_btn("Enter Frostgate Outer Hall 3D", true)
				b_fh.pressed.connect(func() -> void:
					on_close.call()
					on_launch_scene.call("frostgate_hall_3d", settlement_id)
				)
				vb.add_child(b_fh)
		_:
			var hdr_o := Label.new()
			hdr_o.text = "%s · TAVERN & HEARTH HALL" % s_name.to_upper()
			UITokens.style_display_label(hdr_o, 16, UITokens.INK_DARK)
			vb.add_child(hdr_o)
			status_lbl.text = "%s Tavern: Recruit cultural levy warriors, ransom captives, or gather trade rumors." % s_name
			vb.add_child(status_lbl)
			if on_launch_scene.is_valid():
				var b_tav3d := _make_action_btn("Enter Walkable 3D Tavern", true)
				b_tav3d.pressed.connect(func() -> void:
					on_close.call()
					on_launch_scene.call("tavern_3d", settlement_id)
				)
				vb.add_child(b_tav3d)
			var b_rec := _make_action_btn("Recruit 6 Regional Levy (-180 SM)", not on_launch_scene.is_valid())
			b_rec.pressed.connect(func() -> void:
				if CampaignState.treasury_sm >= 180:
					CampaignState.treasury_sm -= 180
					CampaignState.black_banner_active += 6
					CampaignState.state_changed.emit()
					status_lbl.text = "Recruited 6 regional warriors at %s! Active host: %d." % [s_name, CampaignState.black_banner_active]
			)
			vb.add_child(b_rec)
			var b_ran := _make_action_btn("Ransom All Captives", false)
			b_ran.pressed.connect(func() -> void:
				var earned: int = 0
				for pv: Variant in CampaignState.party_prisoners:
					if pv is Dictionary:
						var pd: Dictionary = pv as Dictionary
						earned += int(pd.get("count", 0)) * int(pd.get("ransom_sm", 65))
				CampaignState.party_prisoners.clear()
				CampaignState.treasury_sm += earned
				CampaignState.state_changed.emit()
				status_lbl.text = "Ransomed captives at %s Tavern (+%d SM)." % [s_name, earned]
			)
			vb.add_child(b_ran)
			if on_launch_scene.is_valid():
				var b_fh_alt := _make_action_btn("Visit Outer Diplomatic Hall 3D", false)
				b_fh_alt.pressed.connect(func() -> void:
					on_close.call()
					on_launch_scene.call("frostgate_hall_3d", settlement_id)
				)
				vb.add_child(b_fh_alt)

	return sheet

static func _map_polity_to_culture(polity_id: String) -> String:
	if TroopTreeDB.CULTURE_IDS.has(polity_id):
		return polity_id
	if polity_id.contains("steppe") or polity_id == "khagan":
		return "eastern_steppe"
	if polity_id.contains("avarr"):
		return "avarra"
	if polity_id.contains("garam"):
		return "garam"
	return "valedorn"

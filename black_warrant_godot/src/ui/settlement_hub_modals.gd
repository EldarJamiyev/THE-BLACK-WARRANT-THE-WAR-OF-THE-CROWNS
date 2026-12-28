class_name SettlementHubModals
extends RefCounted
## SettlementHubModals — High-contrast interactive Aged Vellum UI builders for living settlement hubs:
## Regional Trade Market, Tavern, Modular Weapon Smithy, Arena Tournament, Alleyway Syndicate, and Siege Camp.

static func _make_action_btn(label_text: String, primary: bool = false) -> Button:
	var btn := Button.new()
	btn.text = label_text
	btn.custom_minimum_size = Vector2(180, 36)
	var bg: Color = Color("#6E2427") if primary else Color("#2B1F19")
	btn.add_theme_stylebox_override("normal", UITokens.make_button_style(bg, UITokens.BRASS_BRIGHT if primary else UITokens.BRASS, 1))
	btn.add_theme_stylebox_override("hover", UITokens.make_button_style(bg.lightened(0.12), UITokens.BRASS_BRIGHT, 1))
	btn.add_theme_color_override("font_color", Color("#F6ECDA"))
	btn.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	btn.add_theme_font_size_override("font_size", 13)
	return btn

static func build_hub_sheet(settlement_id: String, action_id: String, on_close: Callable, on_launch_duel: Callable) -> Control:
	var sheet := PanelContainer.new()
	sheet.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sheet.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sheet.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	sheet.add_child(vb)

	var s_rec: Dictionary = Vault.settlements_by_id.get(settlement_id, {"name": settlement_id}) as Dictionary
	var s_name: String = str(s_rec.get("name", settlement_id))
	var status_lbl := Label.new()
	status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(status_lbl, 14, UITokens.INK_DARK)

	match action_id:
		"market":
			var hdr := Label.new()
			hdr.text = "%s · REGIONAL SUPPLY & DEMAND MARKET" % s_name.to_upper()
			UITokens.style_display_label(hdr, 16, UITokens.INK_DARK)
			vb.add_child(hdr)
			status_lbl.text = "Treasury: %d SM · Workshops: %d · Active Caravans: %d" % [
				CampaignState.treasury_sm,
				CampaignState.economy_sim.player_workshops.size(),
				CampaignState.economy_sim.player_caravans.size()
			]
			vb.add_child(status_lbl)
			for cid: String in ["grain", "iron_ore", "steel_ingots", "avarra_silk", "warhorses"]:
				var row := HBoxContainer.new()
				row.add_theme_constant_override("separation", 8)
				var p: int = CampaignState.economy_sim.get_price(settlement_id, cid)
				var tag: String = CampaignState.economy_sim.get_price_rumor_tag(settlement_id, cid)
				var held: int = int(CampaignState.economy_sim.player_cargo.get(cid, 0))
				var rl := Label.new()
				rl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
				rl.text = "%s — %d SM [%s] · Cargo: %d" % [str((EconomySim.COMMODITIES[cid] as Dictionary)["name"]), p, tag, held]
				UITokens.style_ui_label(rl, 13, UITokens.INK_DARK)
				row.add_child(rl)
				var b_buy := _make_action_btn("Buy 5", true)
				var cap_cid: String = cid
				b_buy.pressed.connect(func() -> void:
					var res: Dictionary = CampaignState.economy_sim.buy_commodity(settlement_id, cap_cid, 5, CampaignState.treasury_sm)
					if bool(res.get("ok", false)):
						CampaignState.treasury_sm -= int(res["cost_sm"])
						CampaignState.state_changed.emit()
						status_lbl.text = "Purchased 5x %s (-%d SM). Treasury: %d SM" % [cap_cid, int(res["cost_sm"]), CampaignState.treasury_sm]
				)
				row.add_child(b_buy)
				var b_sell := _make_action_btn("Sell 5", false)
				b_sell.pressed.connect(func() -> void:
					var res: Dictionary = CampaignState.economy_sim.sell_commodity(settlement_id, cap_cid, 5)
					if bool(res.get("ok", false)):
						CampaignState.treasury_sm += int(res["revenue_sm"])
						CampaignState.state_changed.emit()
						status_lbl.text = "Sold %dx %s (+%d SM). Treasury: %d SM" % [int(res["qty"]), cap_cid, int(res["revenue_sm"]), CampaignState.treasury_sm]
				)
				row.add_child(b_sell)
				vb.add_child(row)
			var enterprise_hb := HBoxContainer.new()
			enterprise_hb.add_theme_constant_override("separation", 10)
			var b_ws := _make_action_btn("Buy Smithy Workshop (2,400 SM)", true)
			b_ws.pressed.connect(func() -> void:
				var r: Dictionary = CampaignState.economy_sim.buy_workshop(settlement_id, "smithy", CampaignState.treasury_sm)
				if bool(r.get("ok", false)):
					CampaignState.treasury_sm -= int(r["cost_sm"])
					CampaignState.state_changed.emit()
					status_lbl.text = "Acquired Smithy Workshop in %s! Daily net silver enabled." % s_name
			)
			var b_cv := _make_action_btn("Dispatch Caravan (1,500 SM)", false)
			b_cv.pressed.connect(func() -> void:
				var r: Dictionary = CampaignState.economy_sim.dispatch_caravan(settlement_id, "odran_voss", CampaignState.treasury_sm)
				if bool(r.get("ok", false)):
					CampaignState.treasury_sm -= int(r["cost_sm"])
					CampaignState.state_changed.emit()
					status_lbl.text = "Trade Caravan dispatched from %s! Paying daily silver profits." % s_name
			)
			enterprise_hb.add_child(b_ws)
			enterprise_hb.add_child(b_cv)
			vb.add_child(enterprise_hb)
		"smithy":
			var hdr_s := Label.new()
			hdr_s.text = "%s · MODULAR WEAPON SMITHY" % s_name.to_upper()
			UITokens.style_display_label(hdr_s, 16, UITokens.INK_DARK)
			vb.add_child(hdr_s)
			var preview: Dictionary = SmithingSystem.compute_weapon_stats("bld_longsword", "grd_sovereign", "grp_bastard_wire", "pml_garamov_wolf", 1.05, CampaignState.smithing_sys.smithing_skill)
			status_lbl.text = "Smithing Skill %d | Stamina %.0f%% | Steel: %d | Charcoal: %d\nPreview Blade: Reach %.2fm · Mass %.2fkg · Speed %.2f · Cut %.0f · Value %d SM" % [
				CampaignState.smithing_sys.smithing_skill, CampaignState.smithing_sys.smithing_stamina,
				int(CampaignState.smithing_sys.materials.get("blackthorne_steel", 0)),
				int(CampaignState.smithing_sys.materials.get("charcoal", 0)),
				float(preview["reach_m"]), float(preview["mass_kg"]), float(preview["swing_speed"]),
				float(preview["cut_damage"]), int(preview["value_sm"])
			]
			vb.add_child(status_lbl)
			var b_forge := _make_action_btn("Forge Custom Sovereign Bastard Sword", true)
			b_forge.pressed.connect(func() -> void:
				var fr: Dictionary = CampaignState.smithing_sys.forge_custom_weapon("Dawnbreaker of %s" % s_name, "bld_longsword", "grd_sovereign", "grp_bastard_wire", "pml_garamov_wolf", 1.05)
				if bool(fr.get("ok", false)):
					CampaignState.add_chronicle("Forged custom masterwork blade '%s' at %s." % [str((fr["weapon"] as Dictionary)["name"]), s_name])
					status_lbl.text = "Forged '%s'! Total forged blades: %d (Skill %d)." % [str((fr["weapon"] as Dictionary)["name"]), CampaignState.smithing_sys.forged_weapons.size(), CampaignState.smithing_sys.smithing_skill]
			)
			var b_smelt := _make_action_btn("Smelt Looted Gear (+Steel/Iron)", false)
			b_smelt.pressed.connect(func() -> void:
				var sr: Dictionary = CampaignState.smithing_sys.smelt_looted_weapon(2)
				if bool(sr.get("ok", false)):
					status_lbl.text = "Smelted captured arms (+%d Wrought Iron, +%d Blackthorne Steel)." % [int(sr["wrought_iron"]), int(sr["blackthorne_steel"])]
			)
			vb.add_child(b_forge)
			vb.add_child(b_smelt)
		"tournament":
			var hdr_t := Label.new()
			hdr_t.text = "%s · GRAND ARENA TOURNAMENT (4v4 → 2v2 → 1v1)" % s_name.to_upper()
			UITokens.style_display_label(hdr_t, 16, UITokens.INK_DARK)
			vb.add_child(hdr_t)
			status_lbl.text = "Enter the multi-round Grand Tournament with a 200 SM wager for 1,200 SM purse + renown + prize helm."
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
			hdr_sg.text = "%s · SIEGE CAMP & FORTIFICATION ASSAULT" % s_name.to_upper()
			UITokens.style_display_label(hdr_sg, 16, UITokens.INK_DARK)
			vb.add_child(hdr_sg)
			if not CampaignState.siege_sim.active or CampaignState.siege_sim.target_settlement_id != settlement_id:
				CampaignState.siege_sim.begin_siege(settlement_id, CampaignState.black_banner_active, 140, 10.0)
			var st: Dictionary = CampaignState.siege_sim.get_status()
			status_lbl.text = "Garrison: %d | Food: %.1f days | Left Wall: %.0f HP | Right Wall: %.0f HP | Gate: %.0f HP | Built Engines: %s" % [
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
			var b_ram := _make_action_btn("Build Battering Ram & Bombard Day", true)
			b_ram.pressed.connect(func() -> void:
				CampaignState.siege_sim.queue_engine("battering_ram")
				var ns: Dictionary = CampaignState.siege_sim.step_siege_day()
				status_lbl.text = "Siege Day %d · Garrison %d · Food %.1fd · Wall Left %.0f HP" % [int(ns["days_besieged"]), int(ns["defender_garrison"]), float(ns["defender_food_days"]), float(ns["wall_hp_left"])]
			)
			vb.add_child(b_treb)
			vb.add_child(b_ram)
		_:
			var hdr_o := Label.new()
			hdr_o.text = "%s · %s" % [s_name.to_upper(), action_id.to_upper()]
			UITokens.style_display_label(hdr_o, 16, UITokens.INK_DARK)
			vb.add_child(hdr_o)
			if action_id == "alleyway":
				status_lbl.text = "Challenge local criminal syndicates in %s and install a companion as alley boss (+85 SM/day)." % s_name
				var b_al := _make_action_btn("Seize Back-Alley Syndicate", true)
				b_al.pressed.connect(func() -> void:
					var ar: Dictionary = CampaignState.activities_sim.resolve_alleyway_takeover(settlement_id, "tavian_rusk", true)
					if bool(ar.get("taken", false)):
						status_lbl.text = "Alleyway seized in %s! Tavian Rusk now remits +85 SM/day." % s_name
				)
				vb.add_child(status_lbl)
				vb.add_child(b_al)
			else:
				status_lbl.text = "%s Tavern: Recruit local cultural notables, ransom captives, or gather trade rumors." % s_name
				var b_rec := _make_action_btn("Recruit 6 Regional Levy (-180 SM)", true)
				b_rec.pressed.connect(func() -> void:
					if CampaignState.treasury_sm >= 180:
						CampaignState.treasury_sm -= 180
						CampaignState.black_banner_active += 6
						CampaignState.state_changed.emit()
						status_lbl.text = "Recruited 6 regional warriors at %s! Active host: %d." % [s_name, CampaignState.black_banner_active]
				)
				vb.add_child(status_lbl)
				vb.add_child(b_rec)

	return sheet

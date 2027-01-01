extends RefCounted
## SandboxDailyTick — Daily economy/kingdom/cohesion/dynasty/siege tick, living world movement, encounters, and ordinary frontier dispatches.

const _Chronicle := preload("res://src/core/campaign_modules/chronicle_ledger.gd")
const _Logistics := preload("res://src/world_sim/supply_logistics_sim.gd")

static func step_supply_logistics_preview(cs: Node, logistics: RefCounted) -> Dictionary:
	return logistics.call(
		"step_daily_logistics",
		int(cs.campaign_day),
		str(cs.season),
		int(cs.black_banner_active),
		cs.deep_reach_survey_pct as Array,
		int(cs.watch_station_readiness)
	) as Dictionary

static func step_daily_ledgers(cs: Node) -> Dictionary:
	var econ_res: Dictionary = cs.economy_sim.step_daily_economy(cs.is_winter) if cs.economy_sim != null else {}
	var king_res: Dictionary = cs.kingdom_sim.step_daily_kingdom() if cs.kingdom_sim != null else {}
	var conflict_lines: Array = king_res.get("conflict_events", []) as Array
	for cl_v: Variant in conflict_lines:
		cs.add_chronicle(str(cl_v))
	var army_res: Dictionary = cs.army_cohesion_sim.call("step_daily_cohesion") as Dictionary if cs.army_cohesion_sim != null else {}
	var alley_sm: int = cs.activities_sim.step_daily_alley_income() if cs.activities_sim != null else 0
	if cs.smithing_sys != null:
		cs.smithing_sys.rest_daily_stamina()
	var dyn_res: Dictionary = cs.dynasty_mgr.step_calendar_days(1) if cs.dynasty_mgr != null else {}
	var siege_res: Dictionary = cs.siege_sim.step_siege_day() if (cs.siege_sim != null and cs.siege_sim.active) else {}
	var net_sm: int = int(econ_res.get("total_net_sm", 0)) + int(king_res.get("tax_income_sm", 0)) + int(king_res.get("mercenary_pay_sm", 0)) + alley_sm
	cs.treasury_sm = maxi(0, int(cs.treasury_sm) + net_sm)
	return {
		"economy": econ_res,
		"kingdom": king_res,
		"army": army_res,
		"alley_sm": alley_sm,
		"dynasty": dyn_res,
		"siege": siege_res,
		"net_sm": net_sm
	}

static func compute_travel_speed_mult(cs: Node) -> float:
	var mult: float = 1.0
	if bool(cs.is_winter):
		mult *= 0.74
	if not str(cs.march_target_id).is_empty() and cs.party_manager != null and cs.party_manager.is_road_contested(cs.player_location_id, cs.march_target_id):
		mult *= 0.80
	if float(cs.party_fatigue) > 65.0:
		mult *= 0.82
	if cs.army_cohesion_sim != null:
		mult *= float(cs.army_cohesion_sim.call("get_speed_penalty_mult"))
	return clampf(mult, 0.45, 1.25)

static func resolve_world_encounter(cs: Node, party_id: String, action: String) -> void:
	if cs.party_manager == null:
		return
	var target: Dictionary = {}
	for p: Dictionary in cs.party_manager.parties:
		if str(p.get("id", "")) == party_id:
			target = p
			break
	if target.is_empty():
		return
	var pname: String = str(target.get("name", "Road Party"))
	cs.party_manager.set_party_cooldown(party_id, 14.0)
	match action:
		"escort_trade":
			if int(cs.treasury_sm) >= 450:
				cs.treasury_sm -= 450
				cs.winter_grain_t += 120
				cs.add_chronicle("Black Banner escorted %s; acquired +120 t dry winter grain (-450 SM)." % pname)
			else:
				cs.add_chronicle("Black Banner escorted %s safely through the pass." % pname)
			AudioManager.play_sfx("wax-seal")
		"intel":
			cs.watch_station_readiness = mini(100, int(cs.watch_station_readiness) + 2)
			cs.add_chronicle("Scoutmasters gathered fresh road intelligence from %s (Watch Readiness %d%%)." % [pname, int(cs.watch_station_readiness)])
			AudioManager.play_sfx("parchment-unfold")
		"parley_yield":
			cs.treasury_sm += 320
			cs.party_manager.remove_party(party_id)
			cs.add_chronicle("%s yielded under Eldar Garamov's authority without bloodshed (+320 SM seized)." % pname)
			AudioManager.play_sfx("wax-seal")
		"evade":
			cs.add_chronicle("Black Banner outriders broke contact with %s and held the road." % pname)
	cs.state_changed.emit()

static func on_new_day(cs: Node) -> void:
	if (cs.polity_relations as Dictionary).is_empty():
		cs._init_strategy_state()
	var clim: Dictionary = _Chronicle.compute_climate_state(int(cs.campaign_day))
	cs.season = str(clim["season"])
	cs.is_winter = bool(clim["is_winter"])
	cs.winter_blend = float(clim["winter_blend"])
	cs._advance_northern_ecology()

	var yields: Dictionary = cs.strategy_engine.compute_daily_treaty_yields(cs.polity_relations)
	cs.treasury_sm = maxi(0, int(cs.treasury_sm) + 185 + int(yields.get("daily_sm", 0)))
	cs.winter_grain_t = maxi(0, int(cs.winter_grain_t) + int(yields.get("daily_grain", 0)))

	var attrition: Dictionary = cs.strategy_engine.evaluate_winter_attrition({
		"is_winter": cs.is_winter,
		"winter_blend": cs.winter_blend,
		"winter_grain_t": cs.winter_grain_t,
		"watch_station_readiness": cs.watch_station_readiness,
		"academy_training_level": cs.academy_training_level,
		"non_aggression_count": int(yields.get("non_aggression_count", 0))
	})
	var daily_grain: int = int(attrition.get("grain_consumption_t", 18 if bool(cs.is_winter) else 11))
	cs.winter_grain_t = maxi(0, int(cs.winter_grain_t) - daily_grain)
	cs.watch_station_readiness = clampi(int(attrition.get("next_readiness", cs.watch_station_readiness)), 0, 100)
	cs.strategy_engine.watch_station_readiness = cs.watch_station_readiness
	var cold_losses: int = int(attrition.get("troop_attrition", 0))
	if cold_losses > 0:
		cs.black_banner_active = maxi(40, int(cs.black_banner_active) - cold_losses)
	var attrition_note: String = str(attrition.get("summary", ""))
	if not attrition_note.is_empty():
		cs.add_chronicle(attrition_note)

	var world_dispatches: Array[String] = cs.strategy_engine.step_polities_daily(Vault.polities, {
		"campaign_day": cs.campaign_day,
		"season": cs.season,
		"is_winter": cs.is_winter,
		"winter_blend": cs.winter_blend,
		"treasury_sm": cs.treasury_sm,
		"winter_grain_t": cs.winter_grain_t,
		"electors_pledged": cs.electors_pledged,
		"watch_station_readiness": cs.watch_station_readiness,
		"academy_training_level": cs.academy_training_level,
		"polity_relations": cs.polity_relations
	})
	for d_line: String in world_dispatches:
		cs.add_chronicle(d_line)

	step_daily_ledgers(cs)
	_fire_kernel_pulses(cs)
	check_frontier_dispatches(cs)
	cs._offer_pre_campaign_story_dispatches()
	cs._offer_garamov_family_dispatch()

static func _fire_kernel_pulses(cs: Node) -> void:
	var day: int = int(cs.campaign_day)
	if cs.get("modifier_stack") != null:
		cs.modifier_stack.call("expire_for_day", day)
	var bus: RefCounted = cs.get("on_action_bus") as RefCounted
	if bus == null:
		return
	var scope: Dictionary = {
		"campaign_day": day,
		"season": str(cs.season),
		"is_winter": bool(cs.is_winter),
		"treasury_sm": int(cs.treasury_sm),
		"winter_grain_t": int(cs.winter_grain_t),
		"player_location_id": str(cs.player_location_id),
		"trigger_engine": cs.get("trigger_engine")
	}
	bus.call("fire_pulse", "on_daily", scope)
	if day > 1 and (day - 1) % 30 == 0:
		bus.call("fire_pulse", "on_monthly", scope)
	if day > 1 and (day - 1) % 365 == 0:
		bus.call("fire_pulse", "on_yearly", scope)

static func check_frontier_dispatches(cs: Node) -> void:
	match int(cs.campaign_day):
		2:
			cs.speed = 0
			cs.dispatch_offered.emit({
				"id": "frostgate_grain_audit",
				"title": "FROSTGATE GRANARY DISPATCH",
				"subtitle": "Campaign Day 2 · 31 Frontier Watch Stations",
				"body": "Frostgate Warden reports an unscheduled Goldmere sleigh caravan at the outer toll gate offering 260 tonnes of dry winter grain at frontier cost before the first snowstorm closes Greybridge.",
				"choices": [
					{ "label": "Seal Purchase (+260 t Grain · -900 SM)", "grain": 260, "sm": -900, "elector": "", "note": "Frostgate granaries reinforced by +260 t ahead of winter squalls." },
					{ "label": "Inspect & Levy Fair Toll (+380 SM)", "grain": 0, "sm": 380, "elector": "", "note": "Customs writ enforced along the northern pass (+380 SM)." }
				]
			})
		3:
			if str(cs.winter_ledger_choice).is_empty():
				cs.speed = 0
				cs.dispatch_offered.emit({
					"id": "winter_ledger_variance",
					"title": "WINTER LEDGER · THE ELEVEN-SACK VARIANCE",
					"subtitle": "Campaign Day 3 · Blackthorne Keep · Provisional Store Account",
					"body": "Mathias Wrenford's handover roll and the physical granary tally differ by eleven sacks. Garran Holt has restricted the store passage for a witnessed recount. The discrepancy is real; its cause is not established. Hugh Fenmere's estate-yield estimate is not stock physically held at Blackthorne. Ysabet Marlowe alone authorizes treasury expenditure; Benedict Crownhall's Banner pay register records individual disbursements and cannot fund or validate household procurement. An order, payment, delivery and received stock remain separate facts.",
					"choices": [
						{ "label": "Commission an Independent Reweigh (-12 SM)", "sm": -12, "winter_ledger_choice": "reweigh", "trust_character": "mathias_wrenford", "trust_delta": 2, "trust_reason": "Authorized an independent check rather than treating a discrepancy as guilt.", "note": "The Eleven-Sack Variance: an independent reweigh was commissioned (-12 SM). The count remains provisional until the result is received; no theft finding was made." },
						{ "label": "Place a 2 t Reserve Order (-18 SM · Delivery Pending)", "sm": -18, "winter_ledger_choice": "reserve_order", "note": "The Eleven-Sack Variance: a 2 t reserve order was placed (-18 SM); delivery remains pending and no unreceived grain was added to stores." },
						{ "label": "Hold the Provisional Account (No Immediate Cost)", "sm": 0, "winter_ledger_choice": "hold", "note": "The Eleven-Sack Variance: the provisional account remains open without immediate expenditure or an accusation." }
					]
				})
		4:
			cs.speed = 0
			cs.dispatch_offered.emit({
				"id": "elector_envoy_goldmere",
				"title": "SEALED ENVOY FROM HOUSE GOLDMERE",
				"subtitle": "Campaign Day 4 · High Throne Succession",
				"body": "Lady Elsbeth Goldmere's courier arrives under banner of truce, requesting Eldar Garamov's sworn guarantee of winter river-barge safety in exchange for her Elector voice.",
				"choices": [
					{ "label": "Guarantee Escort (Goldmere +18 Standing · -500 SM)", "grain": 0, "sm": -500, "elector": "goldmere", "note": "House Garamov guaranteed Goldmere grain barges; Elector standing surged." },
					{ "label": "Offer Lawful Mutual Compact (+200 SM)", "grain": 0, "sm": 200, "elector": "", "note": "Eldar affirmed Second Compact trade parity without draining winter reserves." }
				]
			})
		6:
			cs.speed = 0
			cs.dispatch_offered.emit({
				"id": "deep_reach_seam",
				"title": "DEEP REACH ENGINEERING REPORT",
				"subtitle": "Campaign Day 6 · Korvin Varga's Writ",
				"body": "Master Engineer Korvin Varga confirms a clean ironvein seam in Stratum III beneath Blackthorne — zero surface breach inside the Domain, fully compliant with the Lawful Writ.",
				"choices": [
					{ "label": "Fund Reinforced Timbering (+12% Stratum III · -450 SM)", "grain": 0, "sm": -450, "stratum": 2, "note": "Korvin Varga shored Stratum III Ironvein seam cleanly (+12%)." },
					{ "label": "Seal & Log into Great Survey Archive (+450 SM)", "grain": 0, "sm": 450, "note": "Seam charted in the Great Survey Archive; surplus ore minted (+450 SM)." }
				]
			})
		7:
			_emit_winter_ledger_followup(cs)
		9:
			cs.speed = 0
			cs.dispatch_offered.emit({
				"id": "household_empty_chair",
				"title": "THE EMPTY CHAIR · A QUESTION OF PRECEDENCE",
				"subtitle": "Campaign Day 9 · Blackthorne Keep · Receiving Room",
				"body": "A visiting household's mourning custom places its senior witness in the chair left empty beside the receiving table. Beatrice's printed precedence plan assigns that place to a younger representative. Ysoria notices that a verse copied onto the invitation has lost one word and now sounds like a boast rather than a statement of restraint. Nella has moved a damp cloak away from the vacant chair but has no authority to change the seating. The guest's intention is not yet known; neither a misquotation nor an empty place proves an insult.",
				"choices": [
					{ "label": "Ask Ysoria to Clarify the Custom Privately", "trust_character": "ysoria_vale", "trust_delta": 2, "trust_reason": "Sought cultural context before treating an uncertain sign as a deliberate slight.", "note": "Ysoria was asked to clarify the borrowed line privately. Its context was recorded as interpretation, not legal proof; Beatrice retains the formal seating decision and the guest's intention remains unconfirmed." },
					{ "label": "Have Beatrice Correct the Seating Openly", "trust_character": "beatrice_fenwick", "trust_delta": 2, "trust_reason": "Allowed the protocol officer to own and correct the public order rather than disguise an error.", "note": "Beatrice corrected the precedence order openly and accepted responsibility for the adjustment. The visitor remains free to accept or reject the explanation." },
					{ "label": "Leave the Chair Unassigned Until the Guest Confirms", "note": "The chair remained empty pending the guest's own explanation. The delay preserved uncertainty rather than turning a contested sign into an accusation." }
				]
			})
		10:
			cs.speed = 0
			cs.dispatch_offered.emit({
				"id": "household_missing_glove",
				"title": "THE MISSING GLOVE · MINUTES BEFORE THE BELL",
				"subtitle": "Campaign Day 10 · Blackthorne Keep · Inner Household",
				"body": "A visitor's glove seam splits before the receiving bell. No matching thread is available. Nella has ordinary linen thread and a needle; she can make a sound repair, but it will be visible. Beatrice controls the introduction sequence and can reorder the first greetings so the repair is not made a public spectacle. Nella cannot change the ceremony or disclose why the guest needs assistance. No spare clothing or perfect materials appear by decree.",
				"choices": [
					{ "label": "Let Nella Make the Visible, Serviceable Repair", "trust_character": "nella_reed", "trust_delta": 2, "trust_reason": "Trusted the attendant's practical judgment and accepted a visible repair over a false appearance of perfection.", "note": "Nella used the available linen thread and made a visible but secure repair. The glove was serviceable; its appearance was not made perfect, and the guest's response remains their own." },
					{ "label": "Let Beatrice Reorder the First Introductions", "trust_character": "beatrice_fenwick", "trust_delta": 2, "trust_reason": "Used formal protocol to protect a guest's dignity without claiming control over personal care.", "note": "Beatrice adjusted the order of the first introductions so Nella could finish the practical repair without displaying the guest's difficulty. The receiving ceremony continued under its existing authority." },
					{ "label": "Ask the Guest Which Option They Prefer", "note": "The guest was asked privately whether they preferred a visible repair or an adjusted introduction. Their choice, not the household's embarrassment, determined the next step." }
				]
			})
		12:
			cs.speed = 0
			cs.dispatch_offered.emit({
				"id": "academy_mark_will_not_move",
				"title": "THE MARK THAT WILL NOT MOVE · THE SECOND BOUT",
				"subtitle": "Campaign Day 12 · Blackthorne Ward · Academy Assessment",
				"body": "An Academy cadet has strong marks in eleven combat disciplines but remains below the required 91/100 threshold in the twelfth. Edran refuses to average away a failed standard or certify an oath that has not been earned. Darian asks for another public points bout after his recorded 3–2 exhibition against Ser Garrick Vane. Edran distinguishes a supervised family lesson from a cadet's formal qualification: Darian is thirteen, is not an Academy recruit and gains no Banner place from the earlier score. No examination result, recruit slot or sworn strength changes until the proper gate is passed.",
				"choices": [
					{ "label": "Keep the Standard; Retest the Cadet After Rest", "trust_character": "edran_thalen", "trust_delta": 2, "trust_reason": "Kept the independent qualification threshold intact rather than averaging away a failed discipline.", "note": "The cadet's failed discipline remains below 91/100 and the examination was deferred until rest and required equipment are available. No qualification or oath was granted." },
					{ "label": "Give Darian a Private Supervised Correction Session", "trust_character": "darian_garamov", "trust_delta": 2, "trust_reason": "Chose instruction over a public display and kept Darian's family lessons distinct from Banner recruitment.", "note": "Darian received a supervised private correction session with blunted practice equipment. It did not create an Academy recruit slot, qualify a Bannerman or alter the sworn roster." },
					{ "label": "Keep the 3–2 Result as a Points Exhibition Only", "note": "The recorded 3–2 bout remains a points exhibition under padded protection. It is not a combat-readiness verdict, Academy qualification or proof of adult mastery." }
				]
			})

	cs._offer_northern_frontier_dispatch()

static func _emit_winter_ledger_followup(cs: Node) -> void:
	var wlc: String = str(cs.winter_ledger_choice)
	if wlc.is_empty() or bool(cs.winter_ledger_followup_resolved):
		return
	cs.speed = 0
	match wlc:
		"reweigh":
			cs.dispatch_offered.emit({
				"id": "winter_ledger_followup",
				"title": "WINTER LEDGER · INDEPENDENT COUNT RETURNED",
				"subtitle": "Campaign Day 7 · Blackthorne Keep · Witnessed Reweigh",
				"body": "The independent reweigh confirms that the physical count is eleven sacks below the earlier handover entry. The report establishes a variance, not its cause. No evidence identifies theft, spoilage or a responsible person. The original handover entry remains preserved beside the new count.",
				"choices": [
					{ "label": "Enter the Verified Count; Leave Cause Unresolved", "winter_ledger_followup_resolved": true, "note": "The independent count was entered beside the original handover. The eleven-sack variance is confirmed; its cause remains undetermined and no one is accused." }
				]
			})
		"reserve_order":
			cs.dispatch_offered.emit({
				"id": "winter_ledger_followup",
				"title": "WINTER LEDGER · RESERVE DELIVERY RECEIVED",
				"subtitle": "Campaign Day 7 · Blackthorne Keep · Goods Received and Counted",
				"body": "The two-tonne reserve order arrives. Existing store hands count and inspect the delivery under Garran Holt's access procedure; Mathias Wrenford records the signed receipt. The order is now a physical delivery, not merely an authorization. Its receipt does not explain the earlier eleven-sack variance.",
				"choices": [
					{ "label": "Accept the Inspected Delivery (+2 t Grain)", "grain": 2, "winter_ledger_followup_resolved": true, "note": "The inspected two-tonne reserve delivery was received and added to the grain stores. The earlier eleven-sack variance remains a separate unresolved matter." }
				]
			})
		"hold":
			cs.dispatch_offered.emit({
				"id": "winter_ledger_followup",
				"title": "WINTER LEDGER · PROVISIONAL ACCOUNT STILL OPEN",
				"subtitle": "Campaign Day 7 · Blackthorne Keep · No Independent Inspection",
				"body": "No independent reweigh or reserve purchase was authorized. The old and new entries remain unreconciled. The account can be kept provisionally open, but neither Mathias Wrenford nor Garran Holt can honestly certify a cause that has not been established.",
				"choices": [
					{ "label": "Keep the Discrepancy Provisional; Make No Accusation", "winter_ledger_followup_resolved": true, "note": "The eleven-sack variance remains unresolved in the provisional account. No expenditure, inventory adjustment or accusation was made." }
				]
			})

static func offer_iron_trinity_dispatch(cs: Node) -> void:
	if not str((cs.rivalry_state as Dictionary).get("response", "")).is_empty():
		return
	cs.speed = 0
	cs.dispatch_offered.emit({
		"id": "iron_trinity_road_dossier",
		"title": "THE IRON TRINITY · THE SEALED ROAD DOSSIER",
		"subtitle": "Campaign Day 13 · Blackthorne Keep · Odran Voss's Intelligence Ledger",
		"body": "Odran Voss submits a sealed account of six winters of rivalry between Emperor Darius Varkhan and Duke Roderic Vael, with Eldar Garamov repeatedly refusing to let either man's authority cross the Compact boundary. The file separates the Winter Axle dispute, rival military musters, a fatal but incompletely documented frontier clash, the disputed Broken Standards reports and the established Frostgate standoff. One death is confirmed in the old crossing return; the wider casualty accounts do not reconcile. No responsible commander, sponsor or secret order is proved. The 10,000-person Frostgate coalition and House Vael's 5,500-veteran core remain distinct. The later Ashen campaign (Day 35) and Vael claimant campaign (Day 58) remain ahead. You must decide how Blackthorne answers the road dispute now.",
		"choices": [
			{ "label": "Open a Sealed Joint Evidence Review (-150 SM)", "sm": -150, "rivalry_choice": "joint_inquiry", "note": "The Iron Trinity: Eldar funded a bounded joint evidence review (-150 SM), preserving the original Ashen, Vael and Garamov copies. The inquiry does not identify a killer, decide a jurisdictional claim or settle the future campaigns." },
			{ "label": "Secure Existing Frontier Watch Rotations (-260 SM · +4 Readiness)", "sm": -260, "readiness_delta": 4, "rivalry_choice": "secure_frontier", "note": "The Iron Trinity: Eldar funded inspection, stores and a limited rotation across existing watch stations (-260 SM · +4 readiness). No new soldiers were recruited, no foreign force admitted and no campaign outcome selected." },
			{ "label": "Reject Both Unilateral Command Claims", "rivalry_choice": "compact_refusal", "note": "The Iron Trinity: Eldar rejected both unilateral command claims and restated the Compact boundary. No silver was spent, no troop movement authorized and no High Throne or war outcome decided." }
		]
	})

static func offer_odran_nhal_dispatch(cs: Node) -> void:
	var response: String = str((cs.rivalry_state as Dictionary).get("odran_nhal_response", ""))
	if not response.is_empty():
		return
	var choices: Array = []
	if int(cs.treasury_sm) >= 60:
		choices.append({
			"label": "Fund a Sealed Original-and-Custody Comparison (-60 SM)",
			"sm": -60, "odran_nhal_choice": "sealed_audit",
			"trust_character": "odran_voss", "trust_delta": 2,
			"trust_reason": "Funded an independent provenance check without demanding a premature source accusation.",
			"note": "Counter-Watch: an independent comparison of the surviving originals, dates and custody marks was funded (-60 SM). The reports' common-origin risk was recorded; no source was named and no legal finding was made."
		})
	if int(cs.treasury_sm) >= 25:
		choices.append({
			"label": "Refer the Custody Question to the Competent Court (-25 SM)",
			"sm": -25, "odran_nhal_choice": "court_review",
			"trust_character": "odran_voss", "trust_delta": 1,
			"trust_reason": "Kept intelligence assessment separate from judicial authority and requested a narrow lawful review.",
			"note": "Counter-Watch: the narrow custody question was referred for lawful review (-25 SM). The court's authority was respected; no verdict, source identity or guilt finding was entered."
		})
	choices.append({
		"label": "Preserve the Warning Provisionally (No Expenditure)",
		"odran_nhal_choice": "hold_provisional",
		"note": "Counter-Watch: both report versions were preserved and the warning remained provisional. No accusation, source identification, expenditure or judicial finding was made."
	})
	cs.speed = 0
	cs.dispatch_offered.emit({
		"id": "odran_nhal_counterwatch",
		"title": "COUNTER-WATCH · THE SAME SOURCE TWICE",
		"subtitle": "Campaign Day 14 · Blackthorne Keep · Master Odran Voss",
		"body": "Odran lays two reports beside a creased carrier copy. Their phrasing and sequence may indicate a common origin rather than independent corroboration. The papers are not necessarily false, but copies of one account cannot become two witnesses by being carried through different hands. A narrow review can compare the originals, dates and custody marks; it cannot name an unseen source or establish a legal finding. Odran recommends preserving the originals while the proper authority decides whether the record is sufficient.",
		"choices": choices
	})

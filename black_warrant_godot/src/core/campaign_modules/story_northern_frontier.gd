extends RefCounted
## NorthernFrontierStory — post-opening contact, ecological stewardship and frontier diplomacy.
## This is an authored five-stage campaign arc; it does not create map geometry or a new polity.

const FIRST_OFFER_DAY: int = 24
const STAGE_INTERVAL_DAYS: int = 3
const LAST_STAGE: int = 5
const VALID_ENDINGS: Array[String] = ["three_harbours_treaty", "broken_chain", "divided_hearths"]

static func default_state() -> Dictionary:
	return {
		"stage": 0,
		"pending_stage": -1,
		"next_offer_day": FIRST_OFFER_DAY,
		"last_offer_day": 0,
		"last_resolved_day": 0,
		"contact_authenticated": false,
		"moot_standing": 0,
		"herd_protection": 0,
		"field_evidence": 0,
		"iron_accountability": 0,
		"war_pressure": 0,
		"ivory_pressure": 0,
		"moot_outcome": "",
		"ending": "",
		"grain_aid_t": 0,
		"silver_spent": 0,
		"whiteback_condition": 70,
		"migration_phase": "unreported",
		"last_ecology_day": 0,
		"choice_history": []
	}

static func sanitize_state(raw: Variant) -> Dictionary:
	var clean: Dictionary = default_state()
	if not raw is Dictionary:
		return clean
	var src: Dictionary = raw as Dictionary
	clean["stage"] = clampi(int(src.get("stage", 0)), 0, LAST_STAGE)
	clean["pending_stage"] = clampi(int(src.get("pending_stage", -1)), -1, LAST_STAGE - 1)
	if int(clean["pending_stage"]) != int(clean["stage"]):
		clean["pending_stage"] = -1
	clean["next_offer_day"] = 0 if int(clean["stage"]) >= LAST_STAGE else maxi(FIRST_OFFER_DAY, int(src.get("next_offer_day", FIRST_OFFER_DAY)))
	clean["last_offer_day"] = maxi(0, int(src.get("last_offer_day", 0)))
	clean["last_resolved_day"] = maxi(0, int(src.get("last_resolved_day", 0)))
	clean["contact_authenticated"] = bool(src.get("contact_authenticated", false))
	for key: String in ["moot_standing", "herd_protection", "field_evidence", "iron_accountability", "war_pressure", "ivory_pressure"]:
		clean[key] = clampi(int(src.get(key, 0)), -5, 10)
	var moot_outcome: String = str(src.get("moot_outcome", ""))
	clean["moot_outcome"] = moot_outcome if moot_outcome in ["recognized", "bilateral", "contested"] else ""
	var ending: String = str(src.get("ending", ""))
	clean["ending"] = ending if VALID_ENDINGS.has(ending) else ""
	clean["grain_aid_t"] = clampi(int(src.get("grain_aid_t", 0)), 0, 10000)
	clean["silver_spent"] = clampi(int(src.get("silver_spent", 0)), 0, 100000000)
	clean["whiteback_condition"] = clampi(int(src.get("whiteback_condition", 70)), 0, 100)
	var migration_phase: String = str(src.get("migration_phase", "unreported"))
	clean["migration_phase"] = migration_phase if migration_phase in ["unreported", "Long Fells summer grazing", "southbound autumn movement", "sheltered winter valleys", "northbound spring passage"] else "unreported"
	clean["last_ecology_day"] = maxi(0, int(src.get("last_ecology_day", 0)))
	var history: Array = []
	for item: Variant in src.get("choice_history", []) as Array:
		var clean_item: String = str(item).strip_edges()
		if not clean_item.is_empty():
			history.append(clean_item)
	if history.size() > 12:
		history = history.slice(history.size() - 12)
	clean["choice_history"] = history
	return clean


static func advance_ecology(cs: Node) -> void:
	var state: Dictionary = cs.northern_frontier as Dictionary
	if not bool(state.get("contact_authenticated", false)):
		return
	var day: int = int(cs.campaign_day)
	if day <= int(state.get("last_ecology_day", 0)):
		return
	var season: String = str(cs.season).to_lower()
	var phase: String = "southbound autumn movement"
	if season.contains("winter"):
		phase = "sheltered winter valleys"
	elif season.contains("spring"):
		phase = "northbound spring passage"
	elif season.contains("summer"):
		phase = "Long Fells summer grazing"
	var old_phase: String = str(state.get("migration_phase", "unreported"))
	var condition: int = int(state.get("whiteback_condition", 70))
	if phase == "sheltered winter valleys":
		if int(state.get("herd_protection", 0)) < 2:
			condition -= 1
	else:
		if int(state.get("herd_protection", 0)) > 0:
			condition += 1
	if int(state.get("ivory_pressure", 0)) > 0:
		condition -= 1
	state["whiteback_condition"] = clampi(condition, 0, 100)
	state["migration_phase"] = phase
	state["last_ecology_day"] = day
	if old_phase != "unreported" and old_phase != phase:
		cs.add_chronicle("Northern field reports place the Whiteback herds in %s. Recorded herd condition: %d/100; this is a witnessed regional estimate, not a headcount." % [phase, int(state["whiteback_condition"])])
	if day % 15 == 0 and int(state["whiteback_condition"]) <= 35:
		cs.add_chronicle("The Whiteback herd condition is deteriorating (%d/100). The Aeskar keepers report pressure on winter forage and migration access; no exact population total is claimed." % int(state["whiteback_condition"]))


static func offer_next_dispatch(cs: Node) -> void:
	var state: Dictionary = cs.northern_frontier as Dictionary
	if int(state.get("stage", 0)) >= LAST_STAGE:
		return
	if int(state.get("pending_stage", -1)) >= 0:
		return
	if int(cs.campaign_day) < int(state.get("next_offer_day", FIRST_OFFER_DAY)):
		return
	var stage: int = int(state.get("stage", 0))
	var payload: Dictionary = _build_dispatch(stage, cs.campaign_day)
	if payload.is_empty():
		return
	state["pending_stage"] = stage
	state["last_offer_day"] = int(cs.campaign_day)
	cs.speed = 0
	cs.dispatch_offered.emit(payload)


static func _build_dispatch(stage: int, campaign_day: int) -> Dictionary:
	var prefix: Dictionary = {
		"subtitle": "Campaign Day %d · Beyond the Monolith · Unmapped Northern Archipelago" % campaign_day
	}
	match stage:
		0:
			return {
				"id": "aeskar_first_contact",
				"title": "THE WINTER OF EMPTY NETS",
				"subtitle": str(prefix["subtitle"]),
				"body": "A small delegation arrives at the Monolith under a declared guest token and asks for a witnessed hearing. Its speaker names herself Runa Aeskar and describes a human confederacy beyond the ice frontier: the Whale Houses, White-Ridge, Stoneback, Salt-Coast and Farwake. She speaks a language no posted interpreter can yet render reliably, then offers a short Skeldic trade greeting. The first-contact report is corroborated by the gate watch and a second interpreter, but the coastline, population and political reach remain unsurveyed. Runa's authority is limited to a temporary mandate from a gathering she calls the Great Moot. Her people face poor fisheries and a hard winter; she requests a lawful channel for grain, iron and safe passage. The known Skeld Western Archipelago is not involved.",
				"choices": [
					{"label": "Receive the Delegation Under Witnessed Guest Right", "northern_frontier_stage": 0, "northern_frontier_choice": "welcome_envoy", "note": "The Monolith received Runa Aeskar's delegation under witnessed guest terms. The first human contact beyond the frontier is authenticated; no territorial claim or permanent treaty was accepted."},
					{"label": "Require a Second Interpreter and Separate Clan Testimony", "northern_frontier_stage": 0, "northern_frontier_choice": "require_witnesses", "note": "Contact itself is authenticated by the gate watch; the reach of Runa's mandate remains provisional pending independent interpretation and separate clan testimony. The Aeskar remain guests, not subjects or an enemy muster."},
					{"label": "Send a Modest Winter Provision Gift", "northern_frontier_stage": 0, "northern_frontier_choice": "send_provisions", "note": "A limited grain gift was dispatched to the delegation's receiving party. The quantity actually released is recorded from the existing stores; no new supply was created."}
				]
			}
		1:
			return {
				"id": "aeskar_broken_tusk",
				"title": "THE BROKEN TUSK",
				"subtitle": str(prefix["subtitle"]),
				"body": "A witnessed field party beyond the Monolith reports a living herd of immense shaggy elephants with curved tusks: the Aeskar call them Whitebacks. Multiple observers describe the animals independently, and fresh dung, tracks and browse marks support the report. A breeding female has been found dead with part of one tusk removed; her calf is missing. Ivara Korr identifies the herd's seasonal route, while Hadrun Korr warns that a single blocked grazing corridor can split a small breeding population. The cause of death and the calf's whereabouts are not established. No one has proved who took the ivory. The Whitebacks are social wild animals, not war mounts.",
				"choices": [
					{"label": "Protect the Migration Corridor and Forbid Ivory Taking", "northern_frontier_stage": 1, "northern_frontier_choice": "protect_corridor", "note": "The Whiteback migration corridor was given priority in the frontier record. The decision supports herd welfare and seasonal passage; it does not identify the person responsible for the dead female."},
					{"label": "Fund an Independent Witnessed Field Inquiry", "northern_frontier_stage": 1, "northern_frontier_choice": "field_inquiry", "note": "An independent field inquiry was authorized. Tracks, tusk evidence, witness accounts and the missing calf remain separate evidence items until examined."},
					{"label": "Permit a Limited Ivory Purchase Under Seal", "northern_frontier_stage": 1, "northern_frontier_choice": "buy_ivory", "note": "A limited ivory purchase was permitted under seal. The decision brings short-term silver but increases pressure on a rare breeding population and damages confidence among its keepers."}
				]
			}
		2:
			return {
				"id": "aeskar_iron_ledger",
				"title": "THE IRON LEDGER",
				"subtitle": str(prefix["subtitle"]),
				"body": "Sella Ashwake presents two cargo records and a damaged customs copy. They suggest that seized iron has moved from a southern frontier store into private hands before reappearing in northern markets. The entries overlap, but their custody is not yet complete: they establish a suspicious route, not the guilt of every named officer or broker. A separate instruction attributed to Lord Oswin Ironholt, Elector of Ironvale and Master of Foundries, calls for lawful ship fittings and harpoon-repair stock to be classified apart from weapons consignments. The instruction is not proof that Oswin approved contraband or that every named official acted unlawfully. Northern smiths say the restrictions leave boatyards unable to replace fittings and harpoons. Southern commanders argue that unrestricted weapons trade could strengthen raiders. The question is whether the frontier can distinguish lawful tools and repair stock from weapons consignments without making ordinary trade impossible.",
				"choices": [
					{"label": "Publish a Bounded, Independent Cargo Audit", "northern_frontier_stage": 2, "northern_frontier_choice": "publish_audit", "note": "A bounded cargo audit was opened using the two records and damaged copy. The source chain and each named consignment remain separately reviewable; no blanket guilt finding was entered."},
					{"label": "Negotiate a Sealed Repair-Iron Channel", "northern_frontier_stage": 2, "northern_frontier_choice": "repair_channel", "note": "A narrow repair-iron channel was negotiated in principle, separating ship fittings and working tools from weapons cargo. The arrangement remains subject to inspection and witnessed delivery."},
					{"label": "Confiscate the Cargo and Sell the Iron at Auction", "northern_frontier_stage": 2, "northern_frontier_choice": "seize_cargo", "note": "The disputed iron was confiscated for auction. The measure produces immediate revenue but deepens Aeskar suspicion and does not resolve the supply restrictions."}
				]
			}
		3:
			return {
				"id": "aeskar_nine_fires_moot",
				"title": "THE NINE FIRES MOOT",
				"subtitle": str(prefix["subtitle"]),
				"body": "A messenger returns with the Great Moot's answer. Nine witness fires have been lit: five speak for the Whale Houses, White-Ridge, Stoneback, Salt-Coast and Farwake; four cross-clan circles speak for harbourwrights, winter-store stewards, range-keepers and household witnesses. These are civic constituencies, not nine hereditary clans or equal population blocks. Runa Aeskar seeks recognition as Storm-Speaker for a limited term: she may negotiate safe passage and a common winter compact, but cannot command every clan or bind any household beyond that mandate. Torr Vask demands a harder response to southern inspections and argues that only armed resistance will protect the outer islands. The Stoneback keepers want the mammoth corridors protected before any fleet is promised. Whale House merchants want a stable market. Each fire can withhold assent; the Moot does not produce a single northern vote until its own procedure is satisfied.",
				"choices": [
					{"label": "Recognize the Moot's Limited Negotiating Mandate", "northern_frontier_stage": 3, "northern_frontier_choice": "recognize_moot", "note": "The Great Moot was recognized as a negotiating body for the limited matters stated in its witnessed mandate. No permanent northern crown, universal command or new polity was recognized."},
					{"label": "Back Torr Vask's Armed-Resistance Faction", "northern_frontier_stage": 3, "northern_frontier_choice": "back_torr", "note": "The frontier response strengthened Torr Vask's hard-line faction. The decision raises the risk of armed escalation and does not commit the Black Banner or Garam's Imperial Army."},
					{"label": "Negotiate Separately with the Coastal Clan Delegates", "northern_frontier_stage": 3, "northern_frontier_choice": "separate_clans", "note": "Separate talks were opened with the coastal delegates. Practical trade may proceed, but the confederacy's common mandate remains contested."}
				]
			}
		4:
			return {
				"id": "aeskar_last_passage",
				"title": "THE LAST PASSAGE",
				"subtitle": str(prefix["subtitle"]),
				"body": "The outer sea passage is closing under early ice and a succession of heavy storms. The Whale Houses report that two small settlements may not receive their winter grain unless a convoy is organized. Southern merchants demand guarantees before sailing; the Farwake captains warn that a blockade or confiscation will be treated as an act of war. Runa's mandate is nearing its end. Hadrun Korr asks that the Whiteback corridor remain protected whatever settlement is reached. Torr Vask argues that the north must break the Iron Teeth before another winter makes negotiation meaningless. The player must choose whether to secure a limited compact, authorize a hard frontier response, or accept that the Moot may divide.",
				"choices": [
					{"label": "Conclude the Three Harbours Winter Compact", "northern_frontier_stage": 4, "northern_frontier_choice": "three_harbours_treaty", "note": "The Three Harbours winter compact was offered as the settlement of the first Aeskar contact cycle. Its strength depends on the recorded Moot mandate, herd protection and iron-accountability choices."},
					{"label": "Break the Iron Teeth and Prepare for Open Conflict", "northern_frontier_stage": 4, "northern_frontier_choice": "broken_chain", "note": "The northern frontier moved toward open conflict. The decision raises readiness demands and war pressure; no battle, victory or territorial capture is presumed."},
					{"label": "Accept a Divided Moot and Separate Harbour Deals", "northern_frontier_stage": 4, "northern_frontier_choice": "divided_hearths", "note": "The first contact cycle ended with a divided Moot and separate harbour arrangements. Some trade may continue, but the northern mandate remains fractured."}
				]
			}
	return {}


static func resolve_choice(cs: Node, choice: Dictionary) -> bool:
	var state: Dictionary = cs.northern_frontier as Dictionary
	var stage: int = int(choice.get("northern_frontier_stage", -1))
	var choice_id: String = str(choice.get("northern_frontier_choice", ""))
	if stage < 0 or stage >= LAST_STAGE or stage != int(state.get("stage", 0)) or stage != int(state.get("pending_stage", -1)):
		return false
	var allowed: Array = [
		["welcome_envoy", "require_witnesses", "send_provisions"],
		["protect_corridor", "field_inquiry", "buy_ivory"],
		["publish_audit", "repair_channel", "seize_cargo"],
		["recognize_moot", "back_torr", "separate_clans"],
		["three_harbours_treaty", "broken_chain", "divided_hearths"]
	]
	if not (allowed[stage] as Array).has(choice_id):
		return false

	match choice_id:
		"welcome_envoy":
			state["contact_authenticated"] = true
			state["moot_standing"] = clampi(int(state["moot_standing"]) + 2, -5, 10)
		"require_witnesses":
			state["contact_authenticated"] = true
			state["field_evidence"] = clampi(int(state["field_evidence"]) + 1, -5, 10)
			state["moot_standing"] = clampi(int(state["moot_standing"]) + 1, -5, 10)
		"send_provisions":
			state["contact_authenticated"] = true
			var aid_t: int = mini(30, maxi(0, int(cs.winter_grain_t)))
			cs.winter_grain_t = maxi(0, int(cs.winter_grain_t) - aid_t)
			state["grain_aid_t"] = int(state["grain_aid_t"]) + aid_t
			state["moot_standing"] = clampi(int(state["moot_standing"]) + 2, -5, 10)
		"protect_corridor":
			state["herd_protection"] = clampi(int(state["herd_protection"]) + 2, -5, 10)
			state["whiteback_condition"] = clampi(int(state["whiteback_condition"]) + 8, 0, 100)
			state["moot_standing"] = clampi(int(state["moot_standing"]) + 1, -5, 10)
			cs.watch_station_readiness = clampi(int(cs.watch_station_readiness) + 1, 0, 100)
		"field_inquiry":
			state["field_evidence"] = clampi(int(state["field_evidence"]) + 2, -5, 10)
			state["herd_protection"] = clampi(int(state["herd_protection"]) + 1, -5, 10)
			state["whiteback_condition"] = clampi(int(state["whiteback_condition"]) + 3, 0, 100)
			var inquiry_cost: int = mini(120, maxi(0, int(cs.treasury_sm)))
			cs.treasury_sm = maxi(0, int(cs.treasury_sm) - inquiry_cost)
			state["silver_spent"] = int(state["silver_spent"]) + inquiry_cost
		"buy_ivory":
			state["ivory_pressure"] = clampi(int(state["ivory_pressure"]) + 2, -5, 10)
			state["herd_protection"] = clampi(int(state["herd_protection"]) - 2, -5, 10)
			state["whiteback_condition"] = clampi(int(state["whiteback_condition"]) - 12, 0, 100)
			state["moot_standing"] = clampi(int(state["moot_standing"]) - 2, -5, 10)
			cs.treasury_sm = maxi(0, int(cs.treasury_sm) + 180)
		"publish_audit":
			state["iron_accountability"] = clampi(int(state["iron_accountability"]) + 2, -5, 10)
			state["moot_standing"] = clampi(int(state["moot_standing"]) + 1, -5, 10)
			var audit_cost: int = mini(100, maxi(0, int(cs.treasury_sm)))
			cs.treasury_sm = maxi(0, int(cs.treasury_sm) - audit_cost)
			state["silver_spent"] = int(state["silver_spent"]) + audit_cost
		"repair_channel":
			state["iron_accountability"] = clampi(int(state["iron_accountability"]) + 1, -5, 10)
			state["moot_standing"] = clampi(int(state["moot_standing"]) + 1, -5, 10)
			var channel_cost: int = mini(40, maxi(0, int(cs.treasury_sm)))
			cs.treasury_sm = maxi(0, int(cs.treasury_sm) - channel_cost)
			state["silver_spent"] = int(state["silver_spent"]) + channel_cost
		"seize_cargo":
			state["iron_accountability"] = clampi(int(state["iron_accountability"]) - 1, -5, 10)
			state["war_pressure"] = clampi(int(state["war_pressure"]) + 1, -5, 10)
			state["moot_standing"] = clampi(int(state["moot_standing"]) - 1, -5, 10)
			cs.treasury_sm = maxi(0, int(cs.treasury_sm) + 220)
		"recognize_moot":
			state["moot_outcome"] = "recognized"
			state["moot_standing"] = clampi(int(state["moot_standing"]) + 2, -5, 10)
		"back_torr":
			state["moot_outcome"] = "contested"
			state["war_pressure"] = clampi(int(state["war_pressure"]) + 2, -5, 10)
			state["moot_standing"] = clampi(int(state["moot_standing"]) - 1, -5, 10)
		"separate_clans":
			state["moot_outcome"] = "bilateral"
			state["moot_standing"] = clampi(int(state["moot_standing"]) - 1, -5, 10)
		"three_harbours_treaty":
			var treaty_cost: int = mini(200, maxi(0, int(cs.treasury_sm)))
			var treaty_grain: int = mini(60, maxi(0, int(cs.winter_grain_t)))
			cs.treasury_sm = maxi(0, int(cs.treasury_sm) - treaty_cost)
			cs.winter_grain_t = maxi(0, int(cs.winter_grain_t) - treaty_grain)
			state["silver_spent"] = int(state["silver_spent"]) + treaty_cost
			state["grain_aid_t"] = int(state["grain_aid_t"]) + treaty_grain
			if int(state["moot_standing"]) >= 2 and int(state["herd_protection"]) >= 1 and int(state["iron_accountability"]) >= 1 and int(state["whiteback_condition"]) >= 65:
				state["ending"] = "three_harbours_treaty"
			else:
				state["ending"] = "divided_hearths"
			cs.watch_station_readiness = clampi(int(cs.watch_station_readiness) + 1, 0, 100)
		"broken_chain":
			var defence_cost: int = mini(150, maxi(0, int(cs.treasury_sm)))
			cs.treasury_sm = maxi(0, int(cs.treasury_sm) - defence_cost)
			state["silver_spent"] = int(state["silver_spent"]) + defence_cost
			state["war_pressure"] = clampi(int(state["war_pressure"]) + 3, -5, 10)
			cs.watch_station_readiness = clampi(int(cs.watch_station_readiness) + 5, 0, 100)
			state["ending"] = "broken_chain"
		"divided_hearths":
			state["moot_standing"] = clampi(int(state["moot_standing"]) - 2, -5, 10)
			state["ending"] = "divided_hearths"

	var next_stage: int = stage + 1
	state["choice_history"] = (state.get("choice_history", []) as Array).duplicate()
	(state["choice_history"] as Array).append(choice_id)
	state["stage"] = next_stage
	state["pending_stage"] = -1
	state["last_resolved_day"] = int(cs.campaign_day)
	state["next_offer_day"] = int(cs.campaign_day) + STAGE_INTERVAL_DAYS
	if next_stage >= LAST_STAGE:
		state["ending"] = str(state.get("ending", "divided_hearths"))
		state["next_offer_day"] = 0
	cs.watch_station_readiness = clampi(int(cs.watch_station_readiness), 0, 100)
	if cs.strategy_engine != null:
		cs.strategy_engine.watch_station_readiness = cs.watch_station_readiness
	var note: String = str(choice.get("note", "The northern frontier decision was recorded."))
	cs.add_chronicle(note)
	cs.state_changed.emit()
	return true


static func get_status_text(state: Dictionary) -> String:
	var stage: int = clampi(int(state.get("stage", 0)), 0, LAST_STAGE)
	if stage >= LAST_STAGE:
		match str(state.get("ending", "")):
			"three_harbours_treaty":
				return "The Three Harbours compact is the recorded outcome. Its terms remain subject to delivery, witnesses and enforcement."
			"broken_chain":
				return "The Broken Chain decision has placed the northern frontier on a path toward open conflict; no battle outcome is predetermined."
			_:
				return "The Great Moot remains divided; separate harbour arrangements and future negotiations are unresolved."
	var names: Array[String] = ["First contact", "The Broken Tusk", "The Iron Ledger", "The Nine Fires Moot", "The Last Passage"]
	var contact: String = "authenticated contact" if bool(state.get("contact_authenticated", false)) else "contact not yet authenticated"
	return "%s · %s · next dispatch Day %d · Whiteback condition %d/100 · %s" % [names[stage], contact, int(state.get("next_offer_day", FIRST_OFFER_DAY)), int(state.get("whiteback_condition", 70)), str(state.get("migration_phase", "unreported"))]

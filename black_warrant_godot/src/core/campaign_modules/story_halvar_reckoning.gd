extends RefCounted
## HalvarReckoning — Archived pre-opening Halvar reckoning story module.

const HALVAR_RECKONING_FIRST_DAY: int = 15
const HALVAR_RECKONING_STAGE_COUNT: int = 7
const HALVAR_UNPARDONED_TOTAL: int = 15

static func _default_halvar_reckoning_state() -> Dictionary:
	return {
		"started": false, "status": "not_started", "stage": 0,
		"next_offer_day": HALVAR_RECKONING_FIRST_DAY, "pending_stage": -1,
		"last_offer_day": 0, "last_resolved_day": 0,
		"trail_quality": 0, "evidence_fragments": 0, "witness_safety": 0,
		"patron_pressure": 0, "source_exposure": 0, "support_level": 0,
		"band_total": HALVAR_UNPARDONED_TOTAL, "band_fit": HALVAR_UNPARDONED_TOTAL,
		"band_wounded": 0, "band_separated": 0, "band_dead": 0,
		"halvar_wounded": false, "harrow_alive": true, "harrow_condition": "uninjured",
		"warden_status": "concealed", "halvar_treatment": "untreated",
		"rovan_tension": 0, "path": "", "resolved_events": []
	}

static func _sanitize_halvar_reckoning_state(raw: Variant) -> Dictionary:
	var state: Dictionary = _default_halvar_reckoning_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	state["started"] = bool(source.get("started", false))
	state["stage"] = clampi(int(source.get("stage", 0)), 0, HALVAR_RECKONING_STAGE_COUNT)
	state["status"] = "route_selected" if int(state["stage"]) >= HALVAR_RECKONING_STAGE_COUNT else ("active" if bool(state["started"]) else "not_started")
	state["next_offer_day"] = maxi(HALVAR_RECKONING_FIRST_DAY, int(source.get("next_offer_day", HALVAR_RECKONING_FIRST_DAY)))
	state["pending_stage"] = clampi(int(source.get("pending_stage", -1)), -1, HALVAR_RECKONING_STAGE_COUNT - 1)
	if int(state["pending_stage"]) != int(state["stage"]):
		state["pending_stage"] = -1
	state["last_offer_day"] = maxi(0, int(source.get("last_offer_day", 0)))
	state["last_resolved_day"] = maxi(0, int(source.get("last_resolved_day", 0)))
	for key: String in ["trail_quality", "evidence_fragments", "witness_safety", "patron_pressure", "source_exposure"]:
		state[key] = clampi(int(source.get(key, 0)), 0, 10)
	state["support_level"] = clampi(int(source.get("support_level", 0)), 0, HALVAR_RECKONING_STAGE_COUNT)
	var wounded: int = clampi(int(source.get("band_wounded", 0)), 0, HALVAR_UNPARDONED_TOTAL)
	var separated: int = clampi(int(source.get("band_separated", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded)
	var dead: int = clampi(int(source.get("band_dead", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded - separated)
	state["band_total"] = HALVAR_UNPARDONED_TOTAL
	state["band_wounded"] = wounded
	state["band_separated"] = separated
	state["band_dead"] = dead
	state["band_fit"] = HALVAR_UNPARDONED_TOTAL - wounded - separated - dead
	state["halvar_wounded"] = bool(source.get("halvar_wounded", false))
	state["harrow_alive"] = bool(source.get("harrow_alive", true))
	var harrow_condition: String = str(source.get("harrow_condition", "uninjured"))
	state["harrow_condition"] = harrow_condition if harrow_condition in ["uninjured", "severely_wounded_castration_survived"] else "uninjured"
	var warden_status: String = str(source.get("warden_status", "concealed"))
	state["warden_status"] = warden_status if warden_status in ["concealed", "unlocated_after_storehouse"] else "concealed"
	var treatment: String = str(source.get("halvar_treatment", "untreated"))
	state["halvar_treatment"] = treatment if treatment in ["untreated", "secured", "limited", "delayed"] else "untreated"
	state["rovan_tension"] = clampi(int(source.get("rovan_tension", 0)), -5, 5)
	var path: String = str(source.get("path", ""))
	state["path"] = path if path in ["", "unfinished_hunt", "evidence_reckoning", "personal_reckoning"] else ""
	var history_v: Variant = source.get("resolved_events", [])
	var history: Array = []
	if typeof(history_v) == TYPE_ARRAY:
		for event_v: Variant in history_v:
			if typeof(event_v) != TYPE_DICTIONARY:
				continue
			var event: Dictionary = event_v as Dictionary
			var event_stage: int = int(event.get("stage", -1))
			var event_day: int = int(event.get("day", 0))
			var event_choice: String = str(event.get("choice", ""))
			if event_stage >= 0 and event_stage < HALVAR_RECKONING_STAGE_COUNT and event_day > 0 and not event_choice.is_empty():
				history.append({"stage": event_stage, "day": event_day, "choice": event_choice})
	state["resolved_events"] = history.slice(maxi(0, history.size() - HALVAR_RECKONING_STAGE_COUNT), history.size())
	return state

static func get_halvar_reckoning_stage_name(stage: int) -> String:
	var names: Array[String] = [
		"The White Toll", "The House Without a Master", "The Nine Lanterns",
		"The Frozen Storehouse", "The Physician's Night", "Rimegard's Demand",
		"The Last Track"
	]
	if stage < 0 or stage >= names.size():
		return "Reckoning Complete"
	return names[stage]

static func offer_halvar_reckoning_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.halvar_reckoning.get("stage", 0))
	if cs.campaign_day < HALVAR_RECKONING_FIRST_DAY or stage >= HALVAR_RECKONING_STAGE_COUNT:
		return
	if cs.campaign_day < int(cs.halvar_reckoning.get("next_offer_day", HALVAR_RECKONING_FIRST_DAY)):
		return
	var pending_stage: int = int(cs.halvar_reckoning.get("pending_stage", -1))
	if pending_stage >= 0 and pending_stage != stage:
		return
	if not force_reoffer and int(cs.halvar_reckoning.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_halvar_reckoning_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.halvar_reckoning["started"] = true
	cs.halvar_reckoning["status"] = "active"
	cs.halvar_reckoning["pending_stage"] = stage
	cs.halvar_reckoning["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_halvar_reckoning_dispatch(cs: Node, stage: int) -> Dictionary:
	match stage:
		0:
			return {
				"id": "halvar_reckoning_white_toll",
				"title": "THE ICE-AND-BLOOD RECKONING · THE WHITE TOLL",
				"subtitle": "Campaign Day %d · Outer Wolfhaven–Rimegard Road · Covert Family Channel" % cs.campaign_day,
				"body": "A merchant's report reaches Blackthorne through an ordinary freight account. A horse has died beside an empty wagon; the replacement shoe is from a Rimegard forge used by former military suppliers. The load is ordinary winter food, lamp oil and repair stock. Halvar has not seized it. He is watching who comes to collect it. Eldar can quietly verify the supply trail without issuing a command, exposing the Unpardoned or crossing the Domain boundary.",
				"choices": [
					{"label": "Mark the Rimegard Horseshoe Route (−90 SM)", "sm": -90, "required_sm": 90, "halvar_stage": 0, "halvar_choice_id": "white_toll_marked_sacks", "halvar_delay_days": 3, "note": "The White Toll: Eldar paid for a second, independent route check. The marked freight is watched rather than looted; a trace is gained, not a confirmed Harrow location."},
					{"label": "Protect the Freight Workers (−50 SM)", "sm": -50, "required_sm": 50, "halvar_stage": 0, "halvar_choice_id": "white_toll_protect_workers", "halvar_delay_days": 3, "note": "The White Toll: discreet relief reached the freight workers. Their safety improved; no one was pressured to invent a statement."},
					{"label": "Observe Without Spending the Covert Purse", "sm": 0, "required_sm": 0, "halvar_stage": 0, "halvar_choice_id": "white_toll_wait", "halvar_delay_days": 3, "note": "The White Toll: Halvar kept the wagon under observation without Eldar's money. The route remains a lead, not proof."}
				]
			}
		1:
			return {
				"id": "halvar_reckoning_empty_house",
				"title": "THE ICE-AND-BLOOD RECKONING · THE HOUSE WITHOUT A MASTER",
				"subtitle": "Campaign Day %d · Rimegard Patron Network · Private Account" % cs.campaign_day,
				"body": "Halvar reaches a private residence connected to a retired Rimegard official. The household has been paid to remain silent, but the house is empty and Harrow has moved on. Different staff members saw different pieces of his stay; none can establish his present location. A ledger copy, a frightened housekeeper and a physician's invoice offer three different kinds of lead. Eldar can protect a source, preserve a record or accept that the trail will remain incomplete.",
				"choices": [
					{"label": "Preserve the Household Account Copy (−110 SM)", "sm": -110, "required_sm": 110, "halvar_stage": 1, "halvar_choice_id": "house_preserve_ledger", "halvar_delay_days": 3, "note": "The House Without a Master: a copy of the household account was preserved with its source and date. It connects a patron to expenditure, not to Harrow's exact whereabouts."},
					{"label": "Move the Housekeeper to Neutral Protection (−160 SM)", "sm": -160, "required_sm": 160, "halvar_stage": 1, "halvar_choice_id": "housekeeper_safe", "halvar_delay_days": 3, "note": "The House Without a Master: protection was arranged without promising immunity or a statement. A witness remains a person, not a disposable intelligence source."},
					{"label": "Leave the House Quiet; Follow the Invoice Later", "sm": 0, "required_sm": 0, "halvar_stage": 1, "halvar_choice_id": "house_wait_invoice", "halvar_delay_days": 3, "note": "The House Without a Master: the household was left undisturbed. The physician's invoice remains an unverified lead."}
				]
			}
		2:
			return {
				"id": "halvar_reckoning_nine_lanterns",
				"title": "THE ICE-AND-BLOOD RECKONING · THE NINE LANTERNS",
				"subtitle": "Campaign Day %d · Snow Road Observations · Conflicting Accounts" % cs.campaign_day,
				"body": "Reports place Harrow's retinue near several lanterns and an abandoned freight stop. The witnesses are not necessarily lying; each saw a different fragment of a deliberately confusing movement. A false safehouse may be intended to make Halvar divide his fifteen people. He refuses a blind pursuit. The Unpardoned can hold together and observe, split their watch at a real cost, or abandon the false trace to protect their sources.",
				"choices": [
					{"label": "Keep the Fifteen Together and Watch (−40 SM)", "sm": -40, "required_sm": 40, "halvar_stage": 2, "halvar_choice_id": "lantern_hold_together", "halvar_delay_days": 3, "note": "The Nine Lanterns: Halvar refused to split the band. Observation cost time and provisions, but no one was sent after a shadow on an unverified report."},
					{"label": "Fund Separate Road Observers (−80 SM)", "sm": -80, "required_sm": 80, "halvar_stage": 2, "halvar_choice_id": "lantern_split_observation", "halvar_delay_days": 3, "note": "The Nine Lanterns: separate observations narrowed the route, but the additional intermediaries increased the chance that Harrow could identify a source."},
					{"label": "Withdraw from the False Trace; Protect Sources", "sm": 0, "required_sm": 0, "halvar_stage": 2, "halvar_choice_id": "lantern_protect_sources", "halvar_delay_days": 3, "note": "The Nine Lanterns: the false trace was abandoned. No source was exposed, but Harrow's location remained uncertain for longer."}
				]
			}
		3:
			return {
				"id": "halvar_reckoning_frozen_storehouse",
				"title": "THE ICE-AND-BLOOD RECKONING · THE FROZEN STOREHOUSE",
				"subtitle": "Campaign Day %d · Freight Storehouse · Confirmed Contact" % cs.campaign_day,
				"body": "Halvar reaches Bastian Harrow. The encounter is close, chaotic and costly; Harrow's guards use concealed weapons, prepared exits and confusion rather than offer a fair duel. Halvar is injured and cuts away Harrow's testicles during the struggle. Harrow survives and is pulled from the storehouse by his retinue. The unnamed Bitterglass Custody Warden disappears in the confusion. Halvar chooses to free a trapped Unpardoned member instead of pursuing Harrow. One companion needs serious treatment; the band cannot be treated as fifteen untouched men after this night.",
				"choices": [
					{"label": "Fund the Quiet Extraction and Medical Provisions (−220 SM)", "sm": -220, "required_sm": 220, "halvar_stage": 3, "halvar_choice_id": "storehouse_extract", "halvar_delay_days": 2, "note": "The Frozen Storehouse: Eldar's covert channel paid for quiet extraction and treatment. Halvar and one Unpardoned companion are wounded; thirteen are fit for immediate field work. Harrow remains alive; the Warden is unlocated."},
					{"label": "Recover the Freight Books Before the Thaw (−140 SM)", "sm": -140, "required_sm": 140, "halvar_stage": 3, "halvar_choice_id": "storehouse_records", "halvar_delay_days": 2, "note": "The Frozen Storehouse: Halvar and one companion are wounded, and another member is separated. The freight record is a lead requiring corroboration, not proof of the Warden's identity or Harrow's current address."},
					{"label": "Keep Eldar's Covert Purse Closed; Halvar Withdraws Unaided", "sm": 0, "required_sm": 0, "halvar_stage": 3, "halvar_choice_id": "storehouse_unaided", "halvar_delay_days": 2, "note": "The Frozen Storehouse: Halvar and one companion are wounded; another Unpardoned member dies covering the unaided withdrawal. Harrow remains alive and the Warden remains unlocated."}
				]
			}
		4:
			return {
				"id": "halvar_reckoning_physicians_night",
				"title": "THE ICE-AND-BLOOD RECKONING · THE PHYSICIAN'S NIGHT",
				"subtitle": "Campaign Day %d · Separate Medical Needs · Patron Fracture" % cs.campaign_day,
				"body": "A delayed report says Harrow's injury requires treatment and that his remaining patrons disagree over the risk of keeping a wounded former Lord Marshal under their roofs. Some want him moved; others fear what he can disclose. Halvar's damaged lungs, missing fingers and old leg injury already limit him; the storehouse wound adds a temporary medical burden. Eldar can support the Unpardoned without taking command of them, protect a local medical source or keep the covert channel closed.",
				"choices": [
					{"label": "Send Halvar's Band a Discreet Medical Supply (−180 SM)", "sm": -180, "required_sm": 180, "halvar_stage": 4, "halvar_choice_id": "physician_supply", "halvar_delay_days": 3, "note": "The Physician's Night: discreet medical supplies reached Halvar's band. Treatment was secured without restoring any old injury or erasing the storehouse's costs."},
					{"label": "Protect the Local Physician and Staff (−90 SM)", "sm": -90, "required_sm": 90, "halvar_stage": 4, "halvar_choice_id": "physician_protection", "halvar_delay_days": 3, "note": "The Physician's Night: the medical source received protection and a lawful payment. Harrow's patrons remain divided; no medical witness has been promised a particular statement."},
					{"label": "Keep the Medical Channel Private; Accept Delay", "sm": 0, "required_sm": 0, "halvar_stage": 4, "halvar_choice_id": "physician_delay", "halvar_delay_days": 3, "note": "The Physician's Night: Eldar did not expose another contact. Halvar remains independent and treatment is delayed; the decision is not cost-free."}
				]
			}
		5:
			return {
				"id": "halvar_reckoning_rimegard_demand",
				"title": "THE ICE-AND-BLOOD RECKONING · RIMEGARD'S DEMAND",
				"subtitle": "Campaign Day %d · King Rovan III · Armed Peace Under Strain" % cs.campaign_day,
				"body": "Harrow's patrons circulate a version of the storehouse encounter that presents the Ash-Reaver as the only aggressor. Rimegard asks for an explanation. Eldar's anger is real, but Rovan III did not order Roderan's execution, the Ashen Hearth massacre or Elira's custody death. Eldar can send a redacted, evidence-bounded account that does not identify Halvar, continue discreet assistance at greater exposure, or restate the Compact boundary without making a military move.",
				"choices": [
					{"label": "Send Rovan a Redacted, Verified Brief (−160 SM)", "sm": -160, "required_sm": 160, "halvar_stage": 5, "halvar_choice_id": "rovan_redacted_brief", "halvar_delay_days": 3, "note": "Rimegard's Demand: Eldar separated Rovan III from Arveth-era crimes and sent only a redacted, sourced chronology. Halvar's location and the Unpardoned's command were not disclosed."},
					{"label": "Continue Covert Assistance (−120 SM)", "sm": -120, "required_sm": 120, "halvar_stage": 5, "halvar_choice_id": "covert_assistance", "halvar_delay_days": 3, "note": "Rimegard's Demand: Eldar continued to support Halvar secretly. The band remains independent; increased intermediaries raise the risk of exposing the channel."},
					{"label": "Restate the Compact Boundary; Name No One", "sm": 0, "required_sm": 0, "halvar_stage": 5, "halvar_choice_id": "compact_boundary", "halvar_delay_days": 3, "note": "Rimegard's Demand: Eldar restated the lawful boundary without identifying Halvar or authorizing troops. The armed peace remains strained, not broken."}
				]
			}
		6:
			return {
				"id": "halvar_reckoning_last_track",
				"title": "THE ICE-AND-BLOOD RECKONING · THE LAST TRACK",
				"subtitle": "Campaign Day %d · The Hunt's Next Direction" % cs.campaign_day,
				"body": "Harrow is alive, injured and increasingly costly for his patrons to shelter. The unnamed Warden remains unlocated; no testimony has been obtained. Halvar has not crossed the Domain boundary, and Eldar has not betrayed him. The immediate campaign chain can now continue along one of three directions. None kills Harrow, names the Warden or declares war automatically; each sets the evidence, assistance and political priorities for the next playable reckoning.",
				"choices": [
					{"label": "Continue the Hunt; Keep Halvar Independent", "sm": 0, "required_sm": 0, "halvar_stage": 6, "halvar_choice_id": "path_unfinished_hunt", "halvar_delay_days": 0, "note": "The Last Track: the hunt remains active beyond this chain. Halvar keeps his oath and independent command; no final confrontation is prewritten."},
					{"label": "Prepare the Custody Evidence Reckoning (Requires 2 Evidence Fragments)", "sm": 0, "required_sm": 0, "required_evidence": 2, "halvar_stage": 6, "halvar_choice_id": "path_evidence_reckoning", "halvar_delay_days": 0, "note": "The Last Track: Eldar prioritised a corroborated custody record and the Warden's potential testimony. The Warden remains unnamed and unlocated; no confession or legal finding is invented."},
					{"label": "Prepare a Personal Reckoning; Leave the Final Choice to Halvar", "sm": 0, "required_sm": 0, "halvar_stage": 6, "halvar_choice_id": "path_personal_reckoning", "halvar_delay_days": 0, "note": "The Last Track: Eldar prepared a private route toward a future personal confrontation. Halvar retains the final decision; Harrow's death is not recorded."}
				]
			}
	return {}

static func _can_resolve_halvar_reckoning_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("halvar_stage", -1))
	if stage < 0 or stage >= HALVAR_RECKONING_STAGE_COUNT:
		return false
	if stage != int(cs.halvar_reckoning.get("stage", 0)) or stage != int(cs.halvar_reckoning.get("pending_stage", -1)):
		return false
	if cs.treasury_sm < int(choice.get("required_sm", 0)) or cs.winter_grain_t < int(choice.get("required_grain", 0)):
		return false
	if int(cs.halvar_reckoning.get("evidence_fragments", 0)) < int(choice.get("required_evidence", 0)):
		return false
	return true

static func _reconcile_halvar_band_counts(cs: Node) -> void:
	var wounded: int = clampi(int(cs.halvar_reckoning.get("band_wounded", 0)), 0, HALVAR_UNPARDONED_TOTAL)
	var separated: int = clampi(int(cs.halvar_reckoning.get("band_separated", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded)
	var dead: int = clampi(int(cs.halvar_reckoning.get("band_dead", 0)), 0, HALVAR_UNPARDONED_TOTAL - wounded - separated)
	cs.halvar_reckoning["band_total"] = HALVAR_UNPARDONED_TOTAL
	cs.halvar_reckoning["band_wounded"] = wounded
	cs.halvar_reckoning["band_separated"] = separated
	cs.halvar_reckoning["band_dead"] = dead
	cs.halvar_reckoning["band_fit"] = HALVAR_UNPARDONED_TOTAL - wounded - separated - dead

static func _sync_halvar_reckoning_party_state(cs: Node) -> void:
	_reconcile_halvar_band_counts(cs)
	var fit: int = int(cs.halvar_reckoning.get("band_fit", HALVAR_UNPARDONED_TOTAL))
	var wounded: int = int(cs.halvar_reckoning.get("band_wounded", 0))
	var separated: int = int(cs.halvar_reckoning.get("band_separated", 0))
	var dead: int = int(cs.halvar_reckoning.get("band_dead", 0))
	var operational_status: String = "shadow_watch"
	if bool(cs.halvar_reckoning.get("halvar_wounded", false)):
		operational_status = "wounded_recovering"
	if int(cs.halvar_reckoning.get("stage", 0)) >= HALVAR_RECKONING_STAGE_COUNT:
		operational_status = "route_selected"
	if cs.party_manager != null:
		for party: Dictionary in cs.party_manager.parties:
			if str(party.get("id", "")) != "unpardoned_halvar":
				continue
			party["member_count"] = HALVAR_UNPARDONED_TOTAL
			party["strength"] = fit
			party["fit_count"] = fit
			party["wounded_count"] = wounded
			party["separated_count"] = separated
			party["dead_count"] = dead
			party["halvar_wounded"] = bool(cs.halvar_reckoning.get("halvar_wounded", false))
			party["operational_status"] = operational_status
			break
	for party_v: Variant in cs.world_parties_state:
		if typeof(party_v) != TYPE_DICTIONARY:
			continue
		var visual_party: Dictionary = party_v as Dictionary
		if str(visual_party.get("id", "")) != "raider_halvar_garamov":
			continue
		visual_party["member_count"] = HALVAR_UNPARDONED_TOTAL
		visual_party["strength"] = fit
		visual_party["fit_count"] = fit
		visual_party["wounded_count"] = wounded
		visual_party["separated_count"] = separated
		visual_party["dead_count"] = dead
		visual_party["halvar_wounded"] = bool(cs.halvar_reckoning.get("halvar_wounded", false))
		visual_party["operational_status"] = operational_status
		break

static func _apply_halvar_reckoning_effect(cs: Node, effect: String) -> void:
	match effect:
		"white_toll_marked_sacks":
			cs.halvar_reckoning["trail_quality"] = clampi(int(cs.halvar_reckoning.get("trail_quality", 0)) + 2, 0, 10)
			cs.halvar_reckoning["evidence_fragments"] = clampi(int(cs.halvar_reckoning.get("evidence_fragments", 0)) + 1, 0, 10)
			cs.halvar_reckoning["source_exposure"] = clampi(int(cs.halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
			cs.halvar_reckoning["support_level"] = clampi(int(cs.halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"white_toll_protect_workers":
			cs.halvar_reckoning["witness_safety"] = clampi(int(cs.halvar_reckoning.get("witness_safety", 0)) + 2, 0, 10)
			cs.halvar_reckoning["patron_pressure"] = clampi(int(cs.halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
			cs.halvar_reckoning["support_level"] = clampi(int(cs.halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"white_toll_wait":
			cs.halvar_reckoning["trail_quality"] = clampi(int(cs.halvar_reckoning.get("trail_quality", 0)) + 1, 0, 10)
		"house_preserve_ledger":
			cs.halvar_reckoning["evidence_fragments"] = clampi(int(cs.halvar_reckoning.get("evidence_fragments", 0)) + 2, 0, 10)
			cs.halvar_reckoning["patron_pressure"] = clampi(int(cs.halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
			cs.halvar_reckoning["support_level"] = clampi(int(cs.halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"housekeeper_safe":
			cs.halvar_reckoning["witness_safety"] = clampi(int(cs.halvar_reckoning.get("witness_safety", 0)) + 2, 0, 10)
			cs.halvar_reckoning["support_level"] = clampi(int(cs.halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
		"house_wait_invoice":
			cs.halvar_reckoning["trail_quality"] = clampi(int(cs.halvar_reckoning.get("trail_quality", 0)) + 1, 0, 10)
		"lantern_hold_together":
			cs.halvar_reckoning["trail_quality"] = clampi(int(cs.halvar_reckoning.get("trail_quality", 0)) + 2, 0, 10)
		"lantern_split_observation":
			cs.halvar_reckoning["trail_quality"] = clampi(int(cs.halvar_reckoning.get("trail_quality", 0)) + 2, 0, 10)
			cs.halvar_reckoning["source_exposure"] = clampi(int(cs.halvar_reckoning.get("source_exposure", 0)) + 2, 0, 10)
		"lantern_protect_sources":
			cs.halvar_reckoning["witness_safety"] = clampi(int(cs.halvar_reckoning.get("witness_safety", 0)) + 1, 0, 10)
		"storehouse_extract":
			cs.halvar_reckoning["halvar_wounded"] = true
			cs.halvar_reckoning["band_wounded"] = 2
			cs.halvar_reckoning["support_level"] = clampi(int(cs.halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
			cs.halvar_reckoning["harrow_alive"] = true
			cs.halvar_reckoning["harrow_condition"] = "severely_wounded_castration_survived"
			cs.halvar_reckoning["warden_status"] = "unlocated_after_storehouse"
		"storehouse_records":
			cs.halvar_reckoning["halvar_wounded"] = true
			cs.halvar_reckoning["band_wounded"] = 2
			cs.halvar_reckoning["band_separated"] = 1
			cs.halvar_reckoning["evidence_fragments"] = clampi(int(cs.halvar_reckoning.get("evidence_fragments", 0)) + 2, 0, 10)
			cs.halvar_reckoning["source_exposure"] = clampi(int(cs.halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
			cs.halvar_reckoning["harrow_alive"] = true
			cs.halvar_reckoning["harrow_condition"] = "severely_wounded_castration_survived"
			cs.halvar_reckoning["warden_status"] = "unlocated_after_storehouse"
		"storehouse_unaided":
			cs.halvar_reckoning["halvar_wounded"] = true
			cs.halvar_reckoning["band_wounded"] = 2
			cs.halvar_reckoning["band_dead"] = 1
			cs.halvar_reckoning["harrow_alive"] = true
			cs.halvar_reckoning["harrow_condition"] = "severely_wounded_castration_survived"
			cs.halvar_reckoning["warden_status"] = "unlocated_after_storehouse"
		"physician_supply":
			cs.halvar_reckoning["halvar_treatment"] = "secured"
			cs.halvar_reckoning["support_level"] = clampi(int(cs.halvar_reckoning.get("support_level", 0)) + 2, 0, HALVAR_RECKONING_STAGE_COUNT)
			cs.halvar_reckoning["source_exposure"] = clampi(int(cs.halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
		"physician_protection":
			cs.halvar_reckoning["halvar_treatment"] = "limited"
			cs.halvar_reckoning["witness_safety"] = clampi(int(cs.halvar_reckoning.get("witness_safety", 0)) + 2, 0, 10)
			cs.halvar_reckoning["patron_pressure"] = clampi(int(cs.halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
		"physician_delay":
			cs.halvar_reckoning["halvar_treatment"] = "delayed"
		"rovan_redacted_brief":
			cs.halvar_reckoning["rovan_tension"] = clampi(int(cs.halvar_reckoning.get("rovan_tension", 0)) - 1, -5, 5)
			cs.halvar_reckoning["source_exposure"] = clampi(int(cs.halvar_reckoning.get("source_exposure", 0)) + 1, 0, 10)
		"covert_assistance":
			cs.halvar_reckoning["support_level"] = clampi(int(cs.halvar_reckoning.get("support_level", 0)) + 1, 0, HALVAR_RECKONING_STAGE_COUNT)
			cs.halvar_reckoning["source_exposure"] = clampi(int(cs.halvar_reckoning.get("source_exposure", 0)) + 2, 0, 10)
			cs.halvar_reckoning["rovan_tension"] = clampi(int(cs.halvar_reckoning.get("rovan_tension", 0)) + 1, -5, 5)
		"compact_boundary":
			cs.halvar_reckoning["rovan_tension"] = clampi(int(cs.halvar_reckoning.get("rovan_tension", 0)) - 1, -5, 5)
			cs.halvar_reckoning["patron_pressure"] = clampi(int(cs.halvar_reckoning.get("patron_pressure", 0)) + 1, 0, 10)
		"path_unfinished_hunt":
			cs.halvar_reckoning["path"] = "unfinished_hunt"
		"path_evidence_reckoning":
			cs.halvar_reckoning["path"] = "evidence_reckoning"
		"path_personal_reckoning":
			cs.halvar_reckoning["path"] = "personal_reckoning"
	_reconcile_halvar_band_counts(cs)

static func _resolve_halvar_reckoning_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("halvar_stage", -1))
	var effect: String = str(choice.get("halvar_choice_id", ""))
	_apply_halvar_reckoning_effect(cs, effect)
	var history: Array = cs.halvar_reckoning.get("resolved_events", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice": effect})
	if history.size() > HALVAR_RECKONING_STAGE_COUNT:
		history.pop_front()
	cs.halvar_reckoning["resolved_events"] = history
	cs.halvar_reckoning["last_resolved_day"] = cs.campaign_day
	cs.halvar_reckoning["stage"] = stage + 1
	cs.halvar_reckoning["pending_stage"] = -1
	var delay_days: int = int(choice.get("halvar_delay_days", 3))
	if stage < HALVAR_RECKONING_STAGE_COUNT - 1:
		cs.halvar_reckoning["next_offer_day"] = cs.campaign_day + maxi(1, delay_days)
	else:
		cs.halvar_reckoning["next_offer_day"] = 0
		cs.halvar_reckoning["status"] = "route_selected"
	cs.halvar_reckoning["started"] = true
	_sync_halvar_reckoning_party_state(cs)

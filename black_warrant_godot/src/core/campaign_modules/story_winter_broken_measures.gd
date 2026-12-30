extends RefCounted
## WinterBrokenMeasures — Archived pre-opening winter restitution story module.

const WINTER_BROKEN_MEASURES_FIRST_DAY: int = 66
const WINTER_BROKEN_MEASURES_STAGE_COUNT: int = 5
const WINTER_BROKEN_MEASURES_INTERVAL_DAYS: int = 5
const WINTER_BROKEN_MEASURES_STAGE_LOCATIONS: Array = [
	"blackthorne_keep", "wolfcross", "frostgate_outer_hall", "whitebarrow", "blackthorne_keep"
]
const WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS: Array = [
	["commission_forage_audit", "mark_lot_disputed", "request_origin_rolls"],
	["commission_daylight_trace", "preserve_tracks_no_pursuit", "request_brenna_consent"],
	["fund_neutral_collation", "request_separate_terms", "decline_private_release"],
	["issue_capped_eight_tonnes", "maintain_public_claim", "record_offer_without_settlement"],
	["publish_verified_findings", "request_lawful_rimegard_channel", "seal_unverified_letter"]
]
const WINTER_BROKEN_MEASURES_STATUS_VALUES: Array = [
	"not_started", "forage_audit_ordered", "lot_disputed", "origin_rolls_requested",
	"daylight_trace_ordered", "tracks_preserved_no_pursuit", "tracker_consent_requested",
	"neutral_collation_funded", "separate_terms_requested", "private_release_declined",
	"restitution_dispatched_unreceived", "public_claim_maintained", "discount_offer_recorded",
	"verified_findings_published", "lawful_witness_channel_requested", "unverified_letter_sealed",
	"legacy_migrated_not_retroactive"
]

static func _default_winter_broken_measures_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": WINTER_BROKEN_MEASURES_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "road_choice": "", "diplomacy_choice": "",
		"restitution_choice": "", "final_choice": "", "released_tonnes": 0,
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

static func _sanitize_winter_broken_measures_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_winter_broken_measures_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if cs.campaign_day >= WINTER_BROKEN_MEASURES_FIRST_DAY:
			state["stage"] = WINTER_BROKEN_MEASURES_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, WINTER_BROKEN_MEASURES_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(WINTER_BROKEN_MEASURES_FIRST_DAY, int(source.get("next_offer_day", WINTER_BROKEN_MEASURES_FIRST_DAY)))
	state["pending_stage"] = int(source.get("pending_stage", -1)) if int(source.get("pending_stage", -1)) == stage and stage < WINTER_BROKEN_MEASURES_STAGE_COUNT else -1
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var field_names: Array[String] = ["opening_choice", "road_choice", "diplomacy_choice", "restitution_choice", "final_choice"]
	for stage_index: int in range(field_names.size()):
		var saved_choice: String = str(source.get(field_names[stage_index], ""))
		state[field_names[stage_index]] = saved_choice if (WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS[stage_index] as Array).has(saved_choice) else ""
	state["released_tonnes"] = clampi(int(source.get("released_tonnes", 0)), 0, 8)
	var saved_status: String = str(source.get("status", "not_started"))
	state["status"] = saved_status if WINTER_BROKEN_MEASURES_STATUS_VALUES.has(saved_status) else "not_started"

	var history: Array = []
	var seen_stages: Dictionary = {}
	var raw_history: Variant = source.get("choice_history", [])
	if typeof(raw_history) == TYPE_ARRAY:
		for record_v: Variant in raw_history:
			if typeof(record_v) != TYPE_DICTIONARY:
				continue
			var record: Dictionary = record_v as Dictionary
			var event_stage: int = int(record.get("stage", -1))
			var event_day: int = int(record.get("day", 0))
			var choice_id: String = str(record.get("choice_id", ""))
			if event_stage < 0 or event_stage >= stage or event_day < 1 or event_day > cs.campaign_day:
				continue
			if not (WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), history.size())

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > cs.campaign_day:
				continue
			obligations.append({"day": day, "counterparty": counterparty.substr(0, 96), "obligation": obligation.substr(0, 280)})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), obligations.size())
	return state

static func _winter_broken_measures_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String, sm_cost: int = 0, grain_cost: int = 0) -> Dictionary:
	var choice: Dictionary = {
		"label": label,
		"winter_broken_measures_stage": stage,
		"winter_broken_measures_choice": choice_id,
		"winter_broken_measures_counterparty": counterparty,
		"winter_broken_measures_obligation": obligation,
		"note": note
	}
	if sm_cost > 0:
		choice["sm"] = -sm_cost
		choice["required_sm"] = sm_cost
	if grain_cost > 0:
		choice["grain"] = -grain_cost
		choice["required_grain"] = grain_cost
	return choice

static func offer_winter_broken_measures_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.winter_broken_measures.get("stage", 0))
	if stage >= WINTER_BROKEN_MEASURES_STAGE_COUNT or cs.campaign_day < WINTER_BROKEN_MEASURES_FIRST_DAY:
		return
	if cs.campaign_day < int(cs.winter_broken_measures.get("next_offer_day", WINTER_BROKEN_MEASURES_FIRST_DAY)):
		return
	if int(cs.six_character_cycle.get("stage", 0)) < cs.SIX_CHARACTER_CYCLE_STAGE_COUNT or int(cs.six_character_cycle.get("pending_stage", -1)) >= 0:
		return
	if cs.player_location_id != str(WINTER_BROKEN_MEASURES_STAGE_LOCATIONS[stage]):
		return
	var other_pending: Array = [
		int(cs.halvar_reckoning.get("pending_stage", -1)),
		int(cs.eighth_measure.get("pending_stage", -1)),
		int(cs.valedorn_rivalry.get("pending_stage", -1)),
		int(cs.four_ledgers_state.get("pending_stage", -1)),
		int(cs.black_stair_rivalry.get("pending_stage", -1)),
		int(cs.sanctuary_cold_war.get("pending_stage", -1)),
		int(cs.weir_ford_state.get("pending_stage", -1)),
		int(cs.three_seal_crisis.get("pending_stage", -1)),
		int(cs.silver_thaw_state.get("pending_stage", -1)),
		int(cs.six_character_cycle.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(cs.winter_broken_measures.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.winter_broken_measures.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_winter_broken_measures_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.winter_broken_measures["pending_stage"] = stage
	cs.winter_broken_measures["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_winter_broken_measures_dispatch(cs: Node, stage: int) -> Dictionary:
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	var choices: Array = []
	match stage:
		0:
			title = "THE WINTER OF BROKEN MEASURES · THE BALE THAT BREATHES"
			subtitle = "Campaign Day %d · Blackthorne Keep · Forage condition and receiving records" % cs.campaign_day
			body = "A civilian restitution consignment has reached the Keep's ordinary receiving yard with its outer seal intact. A stablehand opens one bale after a mare refuses the feed: the outer layer is dry, but the centre is damp and warmer than the surrounding stack. The observation makes that bale suspect; it does not condemn every bale or prove deliberate spoilage. The manifest records gross weight but not moisture condition, storage interval or the handover between carriers. Grain, seed, fodder, payment, dispatch and usable receipt remain separate facts. Tristan can assess whether forage is fit for House Garamov's private riding mounts; he does not command Harlan Wycliffe's Banner transport or the 360–420 campaign-horse pool. The lot remains under the existing store officers' custody. Choose whether to fund a witnessed inspection, mark the inspected lot disputed without issuing it, or request the dated origin and handover rolls. No unreceived supply is added to the reserve."
			if cs.treasury_sm >= 16:
				choices.append(_winter_broken_measures_choice("Fund a Witnessed Forage-and-Load Audit (−16 SM)", stage, "commission_forage_audit", "Tristan Valehart and the existing receiving clerks", "Pay for a witnessed inspection of the opened bale, adjacent bales, binding, tare, gross weight and dated custody entries; do not infer the condition of uninspected cargo.", "The Winter of Broken Measures: a witnessed forage-and-load audit was funded (−16 SM). The opened bale remains the only confirmed suspect item; no shipment-wide spoilage or culprit was recorded.", 16))
			choices.append(_winter_broken_measures_choice("Mark the Inspected Lot Disputed; Keep It Out of Feed Issue", stage, "mark_lot_disputed", "The existing store officers and Tristan Valehart", "Keep the inspected lot outside feed issue pending an ordinary witnessed check; do not create a new store, inventory pool or assume that all forage is unsafe.", "The Winter of Broken Measures: the inspected lot was marked disputed and withheld from feed issue under existing custody. No cause, quantity or loss was invented."))
			choices.append(_winter_broken_measures_choice("Request the Dated Origin and Handover Rolls", stage, "request_origin_rolls", "The originating carrier and receiving clerks", "Request the dated dispatch, loading, carrier and receiving records before assigning a cause; a seal and a weight are not a quality certificate.", "The Winter of Broken Measures: the original dispatch and handover rolls were requested. The manifest remains a record of declared weight, not proof of usable delivery."))
		1:
			title = "THE WINTER OF BROKEN MEASURES · THE ROAD THAT CANNOT CARRY THE CLAIM"
			subtitle = "Campaign Day %d · Wolfcross · Local knowledge and patrol restraint" % cs.campaign_day
			var opening_context: String = "The opening lot remains disputed; no inspection result is presumed."
			match str(cs.winter_broken_measures.get("opening_choice", "")):
				"commission_forage_audit":
					opening_context = "The funded inspection confirms only the opened bale is suspect; uninspected forage is not condemned."
				"mark_lot_disputed":
					opening_context = "The inspected lot remains outside feed issue under existing custody; its condition has not been widened to the rest of the consignment."
				"request_origin_rolls":
					opening_context = "The origin and handover rolls have been requested, but no carrier copy has yet arrived; the request itself proves no diversion."
			body = opening_context + " Brenna Wolfwalker lays her carved tally beside the snow-marked route notes. It records scouts who did not return; it does not say how or why they failed to return. Fresh wheel-ruts narrow before the Longdark locality, but snowfall has softened their edges. Gareth can compare axle width, load marks and the known road's bearing; he cannot identify a carrier from a track alone. Brenna will not surrender every household trail to a permanent government register. Halric Voss advises against a night pursuit: a patrol sent into fog on an unverified route can become another absence on the tally. A smaller pack load may have travelled where a heavy wagon could not, but the evidence does not establish that it carried the missing goods. Choose a bounded daylight check, preserve the partial observations without pursuit, or ask Brenna for consent to a limited local account. No new road, scout formation or casualty is created."
			choices.append(_winter_broken_measures_choice("Commission a Paired Daylight Route-and-Bearing Comparison (−12 SM)", stage, "commission_daylight_trace", "Brenna Wolfwalker, Gareth Blackthorn and existing local patrol officers", "Fund a daylight comparison using existing patrol billets and consenting local guides; compare axle width, direction, load marks and weather limits without publishing private trails or assigning an outcome to missing scouts.", "The Winter of Broken Measures: a paired daylight route comparison was funded (−12 SM). It uses existing patrol billets and does not create a route, unit or casualty finding.", 12))
			choices.append(_winter_broken_measures_choice("Preserve the Tracks; Forbid an Unverified Night Pursuit", stage, "preserve_tracks_no_pursuit", "Halric Voss and the existing patrol commander", "Preserve dated observations, stand down the proposed night pursuit and require a verified bearing before any further movement; no patrol is sent into unconfirmed terrain.", "The Winter of Broken Measures: Halric's no-pursuit recommendation was accepted. The partial tracks remain evidence, not a route or a casualty list."))
			choices.append(_winter_broken_measures_choice("Request Brenna's Consent for an Attributed Local Account", stage, "request_brenna_consent", "Brenna Wolfwalker and the affected Wolfcross households", "Ask for a bounded, attributed account of customary access and what the trackers actually observed; no private trail is transferred by implication or silence.", "The Winter of Broken Measures: a limited local account was requested with Brenna's consent. No customary trail was made a public route."))
		2:
			title = "THE WINTER OF BROKEN MEASURES · THE POLITE KNIFE"
			subtitle = "Campaign Day %d · Frostgate Outer Hall · Diplomatic terms and public claims" % cs.campaign_day
			var road_context: String = "The daylight evidence remains partial; no carrier or missing load is identified."
			match str(cs.winter_broken_measures.get("road_choice", "")):
				"commission_daylight_trace":
					road_context = "The paired daylight comparison records axle width and a short bearing; snow obscures the continuation and no carrier is identified."
				"preserve_tracks_no_pursuit":
					road_context = "No night pursuit was sent. The remaining marks have softened further, and no contact or casualty is inferred."
				"request_brenna_consent":
					road_context = "Brenna provides an attributed account limited to what her trackers observed; private household trails remain outside the public register."
			body = road_context + " Lady Evelyne Marcell receives the restitution envoy at the existing Frostgate Outer Hall, outside the surveyed Domain boundary. The proposed receipt says that acceptance of the listed gross weight will discharge the payer's obligation in full; it says nothing about condition, receiving custody or what was actually made usable. Evelyne asks why a provisional handover is described as final satisfaction. Her rescue on the northern road created gratitude, not a right to speak for her or a duty to endorse a settlement. She will not sign the sovereign's name or claim authority over Whitebarrow's testimony. The envoy may be mistaken, self-interested or relying on a form prepared before the final load split; the paper alone does not establish fraud. Choose a neutral collation of the separate copies, request the terms be stated separately, or decline the private release while preserving lawful correspondence."
			if cs.treasury_sm >= 14:
				choices.append(_winter_broken_measures_choice("Fund Neutral Collation of Delivery, Dispatch and Receipt Copies (−14 SM)", stage, "fund_neutral_collation", "Evelyne Marcell and the existing Outer Hall record clerks", "Compare certified copies without transferring the originals or treating a shared seal as proof of quality; preserve discrepancies and the authorship of each entry.", "The Winter of Broken Measures: neutral collation was funded (−14 SM). The original instruments remain with their custodians; no finding of fraud or full satisfaction was entered.", 14))
			choices.append(_winter_broken_measures_choice("Request Separate Written Terms for Quantity, Condition and Receipt", stage, "request_separate_terms", "The restitution envoy and Evelyne Marcell", "Require the payer to state separately what was weighed, what condition was warranted, who held the goods and what event discharges the obligation; Evelyne's remit remains bounded.", "The Winter of Broken Measures: separate written terms were requested. Evelyne made no sovereign promise and did not endorse a final release."))
			choices.append(_winter_broken_measures_choice("Decline the Private Release; Keep the Public Claim Open", stage, "decline_private_release", "The Whitebarrow claimant and restitution envoy", "Refuse a release that merges gross delivery with usable receipt; keep the existing public claim available for evidence and negotiation.", "The Winter of Broken Measures: the proposed private release was declined. The restitution claim remains open and no compensation was presumed."))
		3:
			title = "THE WINTER OF BROKEN MEASURES · THE PUBLIC WEIGHING"
			subtitle = "Campaign Day %d · Whitebarrow · Grain, restitution and village consent" % cs.campaign_day
			var diplomacy_context: String = "The envoy's terms remain unresolved; no private release has been signed."
			match str(cs.winter_broken_measures.get("diplomacy_choice", "")):
				"fund_neutral_collation":
					diplomacy_context = "The copies agree on declared gross weight but contain no witnessed quality assessment or complete later handover; no author of a discrepancy is identified."
				"request_separate_terms":
					diplomacy_context = "The payer's reply separates gross delivery from any claim about condition; the release line remains unsigned."
				"decline_private_release":
					diplomacy_context = "The private release was declined; the public claim remains open without a finding against the envoy."
			body = diplomacy_context + " Reeve Aldous Barrowman places the delivered sacks beside the scorched foundation stone set into the rebuilt granary threshold. The Ash-Grain Cellar is not a seal of political loyalty; it is the village's memory of the burned winter store. At the First-Sack Tithe, the first barley sack is sealed before the village and is not part of casual issue. Aldous asks that the account distinguish declared weight, weighed quantity, quality, seed held back, household issue and the portion actually fit for use. The discounted-silver proposal from a defeated Lesser Crown is already part of the Whitebarrow restitution dispute; accepting a conversation about it cannot be recorded as coin received or as the families' full satisfaction. A capped relief issue can come only from the existing shared Domain reserve and remains dispatched, not delivered, until a receiving acknowledgement returns. Choose the remedy without inventing a new grain pool."
			if cs.winter_grain_t >= 8:
				choices.append(_winter_broken_measures_choice("Issue One Capped 8-tonne Restitution Dispatch (−8 t Existing Reserve)", stage, "issue_capped_eight_tonnes", "Aldous Barrowman and the existing Domain store officers", "Debit eight tonnes once from the live shared reserve; record only an authorized dispatch until Whitebarrow's actual receiving acknowledgement is returned. No central stock is replenished by a paper receipt.", "The Winter of Broken Measures: one capped 8-tonne relief load was authorized and debited from existing reserve. It is dispatched, not yet confirmed delivered; the public restitution claim remains open.", 0, 8))
			choices.append(_winter_broken_measures_choice("Maintain the Public Grain-Restitution Claim", stage, "maintain_public_claim", "Aldous Barrowman and the Whitebarrow households", "Keep the original claim open until the families' usable provision and the payer's actual performance are separately documented; no release or silver receipt is implied.", "The Winter of Broken Measures: Aldous's public restitution claim was maintained. No grain was released and no discounted silver was credited."))
			choices.append(_winter_broken_measures_choice("Record the Discounted-Silver Offer Without Closing the Claim", stage, "record_offer_without_settlement", "The existing Lesser Crown restitution envoy and Whitebarrow witnesses", "Record the offer as an offer only; no silver enters treasury, no family releases its claim, and no amount is treated as received without payment evidence.", "The Winter of Broken Measures: the discounted-silver proposal was recorded without acceptance or discharge. Treasury and grain balances did not change."))
		4:
			title = "THE WINTER OF BROKEN MEASURES · THE LETTER WITHOUT A FINDING"
			subtitle = "Campaign Day %d · Blackthorne Keep · Household security and Rimegard correspondence" % cs.campaign_day
			var restitution_context: String = "The restitution record remains open and no delivery beyond the verified entries is presumed."
			match str(cs.winter_broken_measures.get("restitution_choice", "")):
				"issue_capped_eight_tonnes":
					restitution_context = "The capped 8-tonne issue was debited from the existing reserve and dispatched; no receiving acknowledgement has yet returned."
				"maintain_public_claim":
					restitution_context = "Aldous maintained the public claim; no additional reserve issue or compensation was authorized."
				"record_offer_without_settlement":
					restitution_context = "The discounted-silver offer was recorded as an offer only; no payment reached treasury and no household claim was released."
			body = restitution_context + " A sealed request arrives through an ordinary diplomatic channel from one of the old noble patrons sheltering Bastian Harrow in Rimegard. It proposes that the disputed cargo account and any renewed questions about Harrow be handled privately. Harrow remains in Rimegard, stripped of command; this letter does not place him in the Domain, restore an army or prove that he arranged the cargo discrepancy. Roland Ashcombe logs the petitioner's request for access to the relevant yard records and refers any gate or archive decision to the officers who own those duties; no unauthorized entry occurred. A request is not an attempted breach. Evelyne's earlier questions, Aldous's testimony and the physical inspection remain separate sources. The player may publish only what has been corroborated, seek a lawful witness channel through Rimegard's proper authorities, or keep the unverified letter sealed. No meeting, confession, verdict or witness identity is supplied."
			choices = [
				_winter_broken_measures_choice("Publish the Verified Findings With Their Limits", stage, "publish_verified_findings", "The Whitebarrow witnesses, Outer Hall clerks and Keep record office", "Publish only corroborated weight, condition, custody and receipt findings; attribute uncertainty and do not state that Harrow caused the cargo problem.", "The Winter of Broken Measures: the verified findings were published with their limits. No criminal verdict, Rimegard entry or Harrow finding was created."),
				_winter_broken_measures_choice("Request a Lawful Rimegard Witness Channel", stage, "request_lawful_rimegard_channel", "King Rovan III's proper chancery and Harrow's noble patrons", "Request a voluntary, witnessed channel under Rimegard's jurisdiction; no forced entry, detention, testimony or transfer is authorized by the request.", "The Winter of Broken Measures: a lawful Rimegard witness channel was requested. No witness agreed, moved or gave testimony by this decision."),
				_winter_broken_measures_choice("Seal the Unverified Letter and Continue the Separate Accounts", stage, "seal_unverified_letter", "The Keep archive and the ordinary diplomatic sender", "Preserve the letter's seal, sender and receipt date without circulating an unverified allegation; keep the restitution and Harrow questions separate.", "The Winter of Broken Measures: the unverified letter was sealed and preserved. Neither Harrow's fate nor the restitution claim was decided.")
			]
	return {"id": "winter_broken_measures_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

static func _can_resolve_winter_broken_measures_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("winter_broken_measures_stage", -1))
	var choice_id: String = str(choice.get("winter_broken_measures_choice", ""))
	if stage < 0 or stage >= WINTER_BROKEN_MEASURES_STAGE_COUNT:
		return false
	if stage != int(cs.winter_broken_measures.get("stage", 0)) or stage != int(cs.winter_broken_measures.get("pending_stage", -1)):
		return false
	if not (WINTER_BROKEN_MEASURES_STAGE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	var expected_sm: int = 0
	var expected_grain: int = 0
	match choice_id:
		"commission_forage_audit":
			expected_sm = 16
		"commission_daylight_trace":
			expected_sm = 12
		"fund_neutral_collation":
			expected_sm = 14
		"issue_capped_eight_tonnes":
			expected_grain = 8
	if int(choice.get("sm", 0)) != -expected_sm or int(choice.get("grain", 0)) != -expected_grain:
		return false
	if (expected_sm > 0 and int(choice.get("required_sm", 0)) != expected_sm) or (expected_sm == 0 and choice.has("required_sm")):
		return false
	if (expected_grain > 0 and int(choice.get("required_grain", 0)) != expected_grain) or (expected_grain == 0 and choice.has("required_grain")):
		return false
	if cs.treasury_sm < expected_sm or cs.winter_grain_t < expected_grain:
		return false
	var permitted_keys: Array[String] = [
		"label", "winter_broken_measures_stage", "winter_broken_measures_choice",
		"winter_broken_measures_counterparty", "winter_broken_measures_obligation",
		"sm", "required_sm", "grain", "required_grain", "note"
	]
	for key_v: Variant in choice.keys():
		if not permitted_keys.has(str(key_v)):
			return false
	return not str(choice.get("winter_broken_measures_counterparty", "")).strip_edges().is_empty() and not str(choice.get("winter_broken_measures_obligation", "")).strip_edges().is_empty()

static func _resolve_winter_broken_measures_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("winter_broken_measures_stage", -1))
	var choice_id: String = str(choice.get("winter_broken_measures_choice", ""))
	var history: Array = cs.winter_broken_measures.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.winter_broken_measures["choice_history"] = history.slice(maxi(0, history.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), history.size())
	var obligations: Array = cs.winter_broken_measures.get("obligation_ledger", []) as Array
	obligations.append({
		"day": cs.campaign_day,
		"counterparty": str(choice.get("winter_broken_measures_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("winter_broken_measures_obligation", "")).strip_edges()
	})
	cs.winter_broken_measures["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - WINTER_BROKEN_MEASURES_STAGE_COUNT), obligations.size())

	var choice_fields: Array[String] = ["opening_choice", "road_choice", "diplomacy_choice", "restitution_choice", "final_choice"]
	cs.winter_broken_measures[choice_fields[stage]] = choice_id
	match choice_id:
		"commission_forage_audit":
			cs.winter_broken_measures["status"] = "forage_audit_ordered"
		"mark_lot_disputed":
			cs.winter_broken_measures["status"] = "lot_disputed"
		"request_origin_rolls":
			cs.winter_broken_measures["status"] = "origin_rolls_requested"
		"commission_daylight_trace":
			cs.winter_broken_measures["status"] = "daylight_trace_ordered"
		"preserve_tracks_no_pursuit":
			cs.winter_broken_measures["status"] = "tracks_preserved_no_pursuit"
		"request_brenna_consent":
			cs.winter_broken_measures["status"] = "tracker_consent_requested"
		"fund_neutral_collation":
			cs.winter_broken_measures["status"] = "neutral_collation_funded"
		"request_separate_terms":
			cs.winter_broken_measures["status"] = "separate_terms_requested"
		"decline_private_release":
			cs.winter_broken_measures["status"] = "private_release_declined"
		"issue_capped_eight_tonnes":
			cs.winter_broken_measures["released_tonnes"] = 8
			cs.winter_broken_measures["status"] = "restitution_dispatched_unreceived"
		"maintain_public_claim":
			cs.winter_broken_measures["status"] = "public_claim_maintained"
		"record_offer_without_settlement":
			cs.winter_broken_measures["status"] = "discount_offer_recorded"
		"publish_verified_findings":
			cs.winter_broken_measures["status"] = "verified_findings_published"
		"request_lawful_rimegard_channel":
			cs.winter_broken_measures["status"] = "lawful_witness_channel_requested"
		"seal_unverified_letter":
			cs.winter_broken_measures["status"] = "unverified_letter_sealed"

	cs.winter_broken_measures["stage"] = stage + 1
	cs.winter_broken_measures["pending_stage"] = -1
	cs.winter_broken_measures["last_resolved_day"] = cs.campaign_day
	cs.winter_broken_measures["next_offer_day"] = cs.campaign_day + WINTER_BROKEN_MEASURES_INTERVAL_DAYS if stage < WINTER_BROKEN_MEASURES_STAGE_COUNT - 1 else cs.campaign_day + 1
	if stage == WINTER_BROKEN_MEASURES_STAGE_COUNT - 1:
		cs.add_chronicle("The Winter of Broken Measures closed as %s. The recorded cargo findings remain separate from Harrow's Rimegard position; no Warden identity, criminal verdict or forced witness transfer was created." % str(cs.winter_broken_measures.get("status", "")))
	else:
		cs.add_chronicle("The Winter of Broken Measures advanced to stage %d as %s. Only the selected, funded cost was applied; outstanding delivery and evidence remain outstanding." % [stage + 2, str(cs.winter_broken_measures.get("status", ""))])

static func _winter_broken_measures_parley_reply(char_id: String) -> String:
	match char_id:
		"bastian_harrow":
			return "Harrow adjusts the cuff of his old court coat. \"A public account can be made to serve a private quarrel. I advise you to distinguish the two before you accuse a man who no longer holds command.\" He offers no admission and no proof that he knows anything about the cargo."
		"evelyne_marcell":
			return "Evelyne leaves the envoy's draft unsigned. \"I am grateful for the patrol that held the bridge. Gratitude is not a seal, and it does not authorize me to sign away another village's claim.\""
		"gareth_blackthorn":
			return "Gareth turns the axle sketch toward you. \"I can tell you what this road can carry and what a wheel has left behind. I cannot give a name to a man I never saw.\""
		"halric_voss":
			return "Halric keeps his gloves on. \"A night pursuit would spend men to answer a question the tracks cannot yet answer. We can go in daylight or we can wait. We do not need to pretend those are the same choice.\""
		"brenna_wolfwalker":
			return "Brenna touches the unfinished notch on her tally. \"These are the ones who did not come back. The wood does not tell you why. Do not make me carve your guess into it.\""
		"aldous_barrowman":
			return "Aldous rests a grain scoop against the scorched threshold stone. \"A sack weighed is not a sack fit to feed a household. I will sign what we can use, not what someone says arrived.\""
		"roland_ashcombe":
			return "Roland closes the visitor register. \"The request was entered. No one crossed a restricted door. I will not call a letter an assault simply because its sender is unwelcome.\""
		"tristan_valehart":
			return "Tristan breaks the damp bale's outer binding and lets the inner fibres fall. \"A good surface can hide a bad core. I will not send a private riding mount on feed I would not put before my own horse. The Banner's field remounts remain Harlan's concern.\""
		_:
			return "The Winter of Broken Measures remains a question of evidence, usable provision and obligations that have not yet been discharged."

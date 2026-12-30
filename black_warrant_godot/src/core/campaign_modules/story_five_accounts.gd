extends RefCounted
## FiveAccounts — Archived pre-opening five foreign accounts story module.

const FIVE_ACCOUNTS_FIRST_DAY: int = 380
const FIVE_ACCOUNTS_STAGE_COUNT: int = 5
const FIVE_ACCOUNTS_INTERVAL_DAYS: int = 5
const FIVE_ACCOUNTS_STAGE_LOCATIONS: Array = ["rimegard", "valedorn_city", "krakens_reach", "tiravel", "silvercross"]
const FIVE_ACCOUNTS_STAGE_CHOICE_IDS: Array = [
	["fund_grain_audit", "request_paired_tally", "preserve_provisional_claim"],
	["fund_charter_review", "withhold_forfeiture_recognition", "seek_neutral_arbitration"],
	["fund_payroll_audit", "mediate_verified_arrears", "decline_company_contract"],
	["fund_channel_survey", "negotiate_temporary_passage", "reserve_border_judgment"],
	["fund_archive_provenance", "exclude_confession_as_proof", "request_witness_protection"]
]
const FIVE_ACCOUNTS_STATUS_VALUES: Array = ["not_started", "active", "complete", "legacy_migrated_not_retroactive"]

static func _default_five_accounts_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": FIVE_ACCOUNTS_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

static func _sanitize_five_accounts_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_five_accounts_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if cs.campaign_day >= FIVE_ACCOUNTS_FIRST_DAY:
			state["stage"] = FIVE_ACCOUNTS_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, FIVE_ACCOUNTS_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(FIVE_ACCOUNTS_FIRST_DAY, int(source.get("next_offer_day", FIVE_ACCOUNTS_FIRST_DAY)))
	state["pending_stage"] = int(source.get("pending_stage", -1)) if int(source.get("pending_stage", -1)) == stage and stage < FIVE_ACCOUNTS_STAGE_COUNT else -1
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var saved_status: String = str(source.get("status", "not_started"))
	state["status"] = saved_status if FIVE_ACCOUNTS_STATUS_VALUES.has(saved_status) else "not_started"
	var history: Array = []
	var seen: Dictionary = {}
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
			if not (FIVE_ACCOUNTS_STAGE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - FIVE_ACCOUNTS_STAGE_COUNT), history.size())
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
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - FIVE_ACCOUNTS_STAGE_COUNT), obligations.size())
	return state

static func _five_accounts_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String, sm_cost: int = 0) -> Dictionary:
	var choice: Dictionary = {
		"label": label,
		"five_accounts_stage": stage,
		"five_accounts_choice": choice_id,
		"five_accounts_counterparty": counterparty,
		"five_accounts_obligation": obligation,
		"note": note
	}
	if sm_cost > 0:
		choice["sm"] = -sm_cost
		choice["required_sm"] = sm_cost
	return choice

static func _five_accounts_add_choice(cs: Node, choices: Array, choice: Dictionary) -> void:
	if int(choice.get("required_sm", 0)) <= cs.treasury_sm:
		choices.append(choice)

static func offer_five_accounts_dispatch(cs: Node) -> void:
	var stage: int = int(cs.five_accounts_state.get("stage", 0))
	if stage >= FIVE_ACCOUNTS_STAGE_COUNT or cs.campaign_day < FIVE_ACCOUNTS_FIRST_DAY:
		return
	if cs.campaign_day < int(cs.five_accounts_state.get("next_offer_day", FIVE_ACCOUNTS_FIRST_DAY)):
		return
	if stage < 0 or stage >= FIVE_ACCOUNTS_STAGE_LOCATIONS.size() or cs.player_location_id != str(FIVE_ACCOUNTS_STAGE_LOCATIONS[stage]):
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
		int(cs.six_character_cycle.get("pending_stage", -1)),
		int(cs.winter_broken_measures.get("pending_stage", -1)),
		int(cs.aliya_salt_mire.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	if cs._has_pending_ten_character_story():
		return
	if int(cs.five_accounts_state.get("pending_stage", -1)) >= 0 or int(cs.five_accounts_state.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_five_accounts_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.five_accounts_state["pending_stage"] = stage
	cs.five_accounts_state["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_five_accounts_dispatch(cs: Node, stage: int) -> Dictionary:
	if stage < 0 or stage >= FIVE_ACCOUNTS_STAGE_COUNT:
		return {}
	var title: String = "FIVE ACCOUNTS · FIVE JURISDICTIONS"
	var subtitle: String = "Campaign Day %d · %s · Independent legal and commercial inquiry" % [cs.campaign_day, str(FIVE_ACCOUNTS_STAGE_LOCATIONS[stage]).replace("_", " ").capitalize()]
	var body: String = ""
	var choices: Array = []
	var history: Array = cs.five_accounts_state.get("choice_history", []) as Array
	var prior_choice: String = ""
	if stage > 0 and not history.is_empty():
		prior_choice = str((history[-1] as Dictionary).get("choice_id", "")).replace("_", " ")
	var prior_note: String = ""
	if not prior_choice.is_empty():
		prior_note = " The previous case ended with the recorded decision to %s; it creates no authority in this separate jurisdiction." % prior_choice
	match stage:
		0:
			title = "I · THE MISSING MEASURE"
			body = "RIMEGARD — THE MISSING MEASURE. A clerk spills a grain sack across the receiving floor. The kernels roll beneath the scale; the declared weight and the physical delivery do not reconcile. Governor Rovan Kest says an earlier emergency diversion kept three hamlets alive and that later losses include damp storage and damaged sacks. Both explanations are plausible; neither accounts for every entry. Crown assessor Osric Vale was executed by flaying after refusing to certify Kest's amended total. One half of a paired wooden tally is held by the carrier and the matching half by the receiving clerk. Mara Venn's Redmill Market measure method is cited as a comparator, not evidence about this cargo. A match can establish what was recorded, not where every missing measure went. You have no verified loss total and no basis to condemn the whole reserve. At the door Kest tells the storekeeper, \"The hamlets remember who fed them.\" The clerk replies, \"They remember the empty bins, too.\""
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Fund a Witnessed Grain-and-Measure Audit (−18 SM)", stage, "fund_grain_audit", "Rimegard receiving clerks and the independent carrier", "Pay for a witnessed reweigh, tare check, sample inspection and comparison of the separately held tally halves; keep spoilage, diversion and theft as distinct hypotheses.", "Five Accounts: an independent grain-and-measure audit was funded (−18 SM). No total loss or culprit was presumed.", 18))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Request the Paired Tally and Original Store Returns", stage, "request_paired_tally", "The carrier, receiving clerk and provincial store office", "Obtain both tally halves and dated store returns before certifying the governor's amended total; a matched transaction is not proof of final usable stock.", "Five Accounts: the paired tally and original store returns were requested. The grain discrepancy remains unresolved."))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Preserve the Provisional Claim; Certify Nothing Yet", stage, "preserve_provisional_claim", "The Rimegard assessor's office and affected hamlets", "Keep the claim open while recording the earlier emergency diversion and later shortages separately; neither gratitude nor suspicion substitutes for an account.", "Five Accounts: the provisional claim was preserved without certifying the amended total or assigning guilt."))
		1:
			title = "II · THE INHERITANCE OF TREASON"
			body = "VALEDORN — THE INHERITANCE OF TREASON. Estate Regent Vaelor Drenn's tribunal condemned Lord Edric Marr for treason; the sentence of hanging, drawing and quartering was carried out. This is a provincial oath-lord, not the High Throne claimant Edric. Marr did privately negotiate with a rival authority to release captured bridge workers; the correspondence is genuine, but it does not by itself prove that he transferred allegiance. Drenn's household once relied on Marr family credit after a court default; no repayment appears in the estate accounts. His steward now inventories the toll bridge, mill, leases and household obligations. The forfeiture notice exists; the charter's effect on tenants, toll-workers and the heir remains unsettled. The new seal changes the paper owner, not the people waiting for orders at the bridge."
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Fund an Independent Charter and Estate Review (−24 SM)", stage, "fund_charter_review", "The Marr charter clerk, bridge tenants and Valedorn registrar", "Compare the original charter, forfeiture notice, debt accounts and tenant leases without deciding the treason charge or succession claim.", "Five Accounts: an independent charter and estate review was funded (−24 SM). No inheritance or forfeiture was validated.", 24))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Withhold Recognition of the Forfeiture Pending Proof", stage, "withhold_forfeiture_recognition", "Valedorn's competent registrar and the Marr estate", "Decline to recognize the transfer through Garamov-facing commercial records until the governing charter and lawful authority are established; do not claim power to annul Valedorn's sentence.", "Five Accounts: recognition of the estate transfer was withheld pending jurisdictional proof."))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Seek Neutral Arbitration on the Estate Obligations (−15 SM)", stage, "seek_neutral_arbitration", "The Valedorn registrar, Marr heir's representatives and affected tenants", "Offer a limited neutral hearing on toll, mill, lease and debt obligations; leave the separate treason judgment to its own jurisdiction.", "Five Accounts: a limited arbitration proposal was funded (−15 SM); no party has accepted it.", 15))
		2:
			title = "III · THE PRICE OF DISCIPLINE"
			body = "KRAKEN'S REACH — THE PRICE OF DISCIPLINE. Captain Harvek Sorn's mercenary company has gone two pay periods without confirmed wages. Its employer says the money was sent through a factor; the factor's receipt has not been produced. Standard-bearer Toman Elt kept one side of the company's pay tally and authorized an emergency withdrawal to feed wounded soldiers without Sorn's approval. That may be a breach of company orders, but it does not erase the arrears or establish the amount taken. A separate allowance entry benefits senior officers, but its authority and source remain disputed. Sorn ordered Elt's execution on the breaking wheel for mutiny. Commander Halric Voss marks the company as a foreign contract, not Black Banner strength. The men remain under their existing contract; they are not Garamov troops, and no mutiny or desertion is established."
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Fund a Paired Payroll and Factor Audit (−20 SM)", stage, "fund_payroll_audit", "The company treasurer, soldiers' pay clerk and contracting factor", "Compare the soldiers' retained pay tally with the company's roll and factor's independently held receipt; verify arrears before authorizing any payment.", "Five Accounts: a paired payroll and factor audit was funded (−20 SM). No wage total or mutiny outcome was assumed.", 20))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Offer Mediation Only for Verified Arrears (−14 SM)", stage, "mediate_verified_arrears", "The mercenary employer, company officers and enlisted representatives", "Fund a limited mediation over documented wages and the company's existing contract; do not pardon unauthorized withdrawals or treat a sentence as proof of guilt.", "Five Accounts: mediation was offered for verified arrears only (−14 SM); no contract was renewed.", 14))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Decline a New Company Contract", stage, "decline_company_contract", "The Skeld contracting office and existing mercenary employer", "Do not engage the company while its payroll and command dispute remain unresolved; make no claim over its men or equipment.", "Five Accounts: no new company contract was offered. The existing company's status remains outside Garamov command."))
		3:
			title = "IV · THE BOUNDARY OF BLOOD"
			body = "TIRAVEL — THE BOUNDARY OF BLOOD. Prince-Marshal Karsen Vey ordered the execution by impalement of captured scout Orrel Dane and described him as an intruder beyond the old river boundary. Dane was conducting reconnaissance, including observations of military movement; that fact is real, but it does not settle whether he crossed a recognized frontier or acted for an invading force. The river's present channel no longer follows the old marker after flood and gradual bank loss. Vey had promised merchants a reliable crossing; now patrols must defend the old marker while traders test the new ford. \"The map is dry,\" a ferry keeper says. \"The rope is under water.\" No single account resolves the political boundary."
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Fund a Witnessed Channel and Marker Survey (−22 SM)", stage, "fund_channel_survey", "The Ordel river surveyors, ferry keepers and neighbouring boundary clerks", "Pay for a dated survey of the present channel, old markers and observed crossing points; record the limits of each source without drawing a political boundary by survey alone.", "Five Accounts: a witnessed channel and marker survey was funded (−22 SM). No border or sovereignty change was made.", 22))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Negotiate Temporary Commercial Passage (−12 SM)", stage, "negotiate_temporary_passage", "The Tiravel toll office, ferry operators and affected merchants", "Fund a time-limited passage proposal under existing local authority while the boundary record is examined; it grants no permanent territorial recognition.", "Five Accounts: a temporary commercial-passage proposal was funded (−12 SM); no agreement or border change is presumed.", 12))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Reserve Judgment on the Border Claim", stage, "reserve_border_judgment", "The Ordel and neighbouring competent authorities", "Record that the present evidence cannot establish the political boundary; preserve the existing jurisdictional positions without endorsing Vey's account.", "Five Accounts: Garamov reserved judgment on the border claim. Trade and territorial status were not changed."))
		4:
			title = "V · THE TESTIMONY OF FEAR"
			body = "SILVERCROSS — THE TESTIMONY OF FEAR. Private interrogator Savel Drusk subjected archivist Enna Meret to an outlawed rat-torture method and produced a confession that she removed a sealed succession codicil. Enna did remove the document; she says she feared that the household would use it to turn a minor heir into a political instrument. Her motive is not yet independently established. Drusk's position depends on the patron who commissioned the interrogation. First Justiciar Halric Sorne sends a narrow note: Garamov's court can insist on evidence in its own proceedings, not command a Silvercross judge. The registrar refuses to sign the statement as a finding: \"A name supplied under coercion is not a witness returned to us.\" The registrar's receipt entry and a later copy survive, but neither authenticates the missing original or proves who last held it. The confession remains unsafe as proof."
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Fund an Independent Archive-Provenance Review (−24 SM)", stage, "fund_archive_provenance", "The Silvercross archive registrar, seal keeper and independent witnesses", "Compare the receipt register, seal descriptions, copy history and separate custody accounts; treat the confession as an investigative lead, not proof of the document's contents.", "Five Accounts: an independent archive-provenance review was funded (−24 SM). No confession or succession claim was validated.", 24))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Exclude the Coerced Confession as Proof", stage, "exclude_confession_as_proof", "The competent Silvercross court and archive registrar", "Ask that the confession not be used as proof of guilt or succession while independently verifiable custody evidence remains reviewable; do not decide Enna's liability.", "Five Accounts: the coerced confession was excluded as dispositive proof in the requested review. No verdict was issued."))
			_five_accounts_add_choice(cs, choices, _five_accounts_choice("Request Lawful Witness Protection (−12 SM)", stage, "request_witness_protection", "The Silvercross court and witnesses to the archive custody", "Fund a request for protection through the competent local authority; no detention, transfer, immunity or witness agreement is presumed.", "Five Accounts: a lawful witness-protection request was funded (−12 SM); no witness was moved or compelled.", 12))
	if stage > 0:
		body += prior_note
	return {"id": "five_accounts_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

static func _can_resolve_five_accounts_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("five_accounts_stage", -1))
	var choice_id: String = str(choice.get("five_accounts_choice", ""))
	if stage < 0 or stage >= FIVE_ACCOUNTS_STAGE_COUNT:
		return false
	if stage != int(cs.five_accounts_state.get("stage", 0)) or stage != int(cs.five_accounts_state.get("pending_stage", -1)):
		return false
	var dispatch: Dictionary = _build_five_accounts_dispatch(cs, stage)
	var expected: Dictionary = {}
	for choice_v: Variant in dispatch.get("choices", []) as Array:
		var candidate: Dictionary = choice_v as Dictionary
		if str(candidate.get("five_accounts_choice", "")) == choice_id:
			expected = candidate
			break
	if expected.is_empty() or choice != expected:
		return false
	return cs.treasury_sm >= int(expected.get("required_sm", 0))

static func _resolve_five_accounts_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("five_accounts_stage", -1))
	var choice_id: String = str(choice.get("five_accounts_choice", ""))
	var history: Array = cs.five_accounts_state.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.five_accounts_state["choice_history"] = history.slice(maxi(0, history.size() - FIVE_ACCOUNTS_STAGE_COUNT), history.size())
	var obligations: Array = cs.five_accounts_state.get("obligation_ledger", []) as Array
	obligations.append({
		"day": cs.campaign_day,
		"counterparty": str(choice.get("five_accounts_counterparty", "")).strip_edges(),
		"obligation": str(choice.get("five_accounts_obligation", "")).strip_edges()
	})
	cs.five_accounts_state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - FIVE_ACCOUNTS_STAGE_COUNT), obligations.size())
	cs.five_accounts_state["stage"] = stage + 1
	cs.five_accounts_state["pending_stage"] = -1
	cs.five_accounts_state["last_resolved_day"] = cs.campaign_day
	cs.five_accounts_state["next_offer_day"] = cs.campaign_day + FIVE_ACCOUNTS_INTERVAL_DAYS if stage < FIVE_ACCOUNTS_STAGE_COUNT - 1 else cs.campaign_day + 1
	cs.five_accounts_state["status"] = "complete" if stage == FIVE_ACCOUNTS_STAGE_COUNT - 1 else "active"
	if stage == FIVE_ACCOUNTS_STAGE_COUNT - 1:
		cs.add_chronicle("Five Accounts concluded with %s. The five jurisdictions remain separate; no criminal verdict, inheritance transfer, mutiny outcome, border change or succession result was created." % choice_id.replace("_", " "))
	else:
		cs.add_chronicle("Five Accounts advanced to case %d after %s. Only the selected treasury cost was applied; other jurisdictions and unresolved claims remain unchanged." % [stage + 2, choice_id.replace("_", " ")])

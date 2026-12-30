extends RefCounted
## ValedornRivalry — Archived pre-opening Isolde–Maerwynn rivalry module.

const VALEDORN_RIVALRY_FIRST_DAY: int = 36
const VALEDORN_RIVALRY_STAGE_COUNT: int = 5
const VALEDORN_RIVALRY_INTERVAL_DAYS: int = 270
const VALEDORN_RIVALRY_CHOICE_IDS: Array = [
	"bridge_audit", "bridge_relief", "bridge_noninterference",
	"salt_public_scales", "salt_conversion", "salt_preserve_contracts",
	"oath_muster_audit", "oath_dependant_relief", "oath_no_intervention",
	"widow_hearing", "widow_stay", "widow_noninterference",
	"copies_collation", "copies_public_schedule", "copies_preserve"
]

static func _default_valedorn_rivalry_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": VALEDORN_RIVALRY_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"choice_history": [], "debt_ledger": []
	}

static func _sanitize_valedorn_rivalry_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_valedorn_rivalry_state()
	if typeof(raw) != TYPE_DICTIONARY:
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, VALEDORN_RIVALRY_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(VALEDORN_RIVALRY_FIRST_DAY, int(source.get("next_offer_day", VALEDORN_RIVALRY_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < VALEDORN_RIVALRY_STAGE_COUNT else -1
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
			if not VALEDORN_RIVALRY_CHOICE_IDS.has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - VALEDORN_RIVALRY_STAGE_COUNT), history.size())
	var debt_ledger: Array = []
	var raw_ledger: Variant = source.get("debt_ledger", [])
	if typeof(raw_ledger) == TYPE_ARRAY:
		for entry_v: Variant in raw_ledger:
			if typeof(entry_v) != TYPE_DICTIONARY:
				continue
			var entry: Dictionary = entry_v as Dictionary
			var owner: String = str(entry.get("counterparty", "")).strip_edges()
			var obligation: String = str(entry.get("obligation", "")).strip_edges()
			var day: int = int(entry.get("day", 0))
			if owner.is_empty() or obligation.is_empty() or day < 1 or day > cs.campaign_day:
				continue
			debt_ledger.append({
				"day": day,
				"counterparty": owner.substr(0, 72),
				"obligation": obligation.substr(0, 240)
			})
	state["debt_ledger"] = debt_ledger.slice(maxi(0, debt_ledger.size() - VALEDORN_RIVALRY_STAGE_COUNT), debt_ledger.size())
	return state

static func _valedorn_rivalry_choice_at(cs: Node, stage: int) -> String:
	for record_v: Variant in cs.valedorn_rivalry.get("choice_history", []):
		if typeof(record_v) != TYPE_DICTIONARY:
			continue
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == stage:
			return str(record.get("choice_id", ""))
	return ""

static func offer_valedorn_rivalry_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.valedorn_rivalry.get("stage", 0))
	if cs.campaign_day < VALEDORN_RIVALRY_FIRST_DAY or cs.campaign_day < int(cs.valedorn_rivalry.get("next_offer_day", VALEDORN_RIVALRY_FIRST_DAY)):
		return
	if stage >= VALEDORN_RIVALRY_STAGE_COUNT:
		return
	# The earlier Day-15 family reckoning owns the dispatch channel until all seven of its stages are resolved.
	if int(cs.halvar_reckoning.get("stage", 0)) < cs.HALVAR_RECKONING_STAGE_COUNT or int(cs.halvar_reckoning.get("pending_stage", -1)) >= 0:
		return
	if int(cs.eighth_measure.get("stage", 0)) < cs.EIGHTH_MEASURE_STAGE_COUNT or int(cs.eighth_measure.get("pending_stage", -1)) >= 0:
		return
	var pending: int = int(cs.valedorn_rivalry.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.valedorn_rivalry.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_valedorn_rivalry_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.valedorn_rivalry["pending_stage"] = stage
	cs.valedorn_rivalry["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)

static func _build_valedorn_rivalry_dispatch(cs: Node, stage: int) -> Dictionary:
	var bridge_choice: String = _valedorn_rivalry_choice_at(cs, 0)
	var salt_choice: String = _valedorn_rivalry_choice_at(cs, 1)
	var oath_choice: String = _valedorn_rivalry_choice_at(cs, 2)
	var widow_choice: String = _valedorn_rivalry_choice_at(cs, 3)
	var body: String = ""
	var title: String = ""
	var subtitle: String = "Campaign Day %d · Valedorn succession correspondence" % cs.campaign_day
	var choices: Array = []
	match stage:
		0:
			title = "THE LION THRONE · THE BRIDGE ACCOUNT"
			subtitle = "Campaign Day %d · Crownland approach · Toll and maintenance" % cs.campaign_day
			body = "A freight bridge on an approach to Valedorn has been closed after an axle failure. Royal receipts show tolls collected; the maintenance roll shows gaps. Queen Isolde's officers have ordered the chain lowered while they assign the repair liability. House Solmere's advocate answers that the old grant joined the right to collect with a duty to maintain. Neither account, as delivered, proves who owes what. Wagons wait; no cargo loss is yet verified. Maerwynn offers to preserve her copy under a separate receipt. Eldar cannot command the bridge or decide Valedorn law. Blackthorne may fund a bounded comparison, offer relief without claiming a precedent, or remain outside the dispute."
			choices = [
				{"label": "Fund an Independent Toll-and-Maintenance Comparison (−70 SM)", "sm": -70, "required_sm": 70, "valedorn_rivalry_stage": 0, "valedorn_rivalry_choice": "bridge_audit", "valedorn_rivalry_counterparty": "bridge guild and Crownland accounts", "valedorn_rivalry_ledger": "The comparison must be returned to both sides; funding it admits no liability and creates no toll right.", "note": "The Bridge Account: Blackthorne funded an independent comparison of toll receipts and maintenance records (−70 SM). No liability, toll right or claimant's legal position was decided."},
				{"label": "Offer a One-Time Repair Grant Under Separate Receipt (−150 SM)", "sm": -150, "required_sm": 150, "valedorn_rivalry_stage": 0, "valedorn_rivalry_choice": "bridge_relief", "valedorn_rivalry_counterparty": "bridge users and repair contractor", "valedorn_rivalry_ledger": "The grant is one-time relief only; it does not renew the toll, admit Crown liability or bind future budgets.", "note": "The Bridge Account: Blackthorne offered a one-time repair grant (−150 SM), expressly without accepting a toll precedent or assuming future maintenance."},
				{"label": "Record the Dispute; Make No Commitment", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 0, "valedorn_rivalry_choice": "bridge_noninterference", "valedorn_rivalry_counterparty": "bridge users", "valedorn_rivalry_ledger": "No Blackthorne repair or audit promise was made; the bridge dispute remains with its competent Valedorn authorities.", "note": "The Bridge Account: Eldar kept Blackthorne outside the bridge dispute. The toll, repair duty and claimant positions remain unresolved."}
			]
		1:
			title = "THE LION THRONE · THE MEASURE OF SALT"
			subtitle = "Campaign Day %d · Market weights · Contract conversion" % cs.campaign_day
			var bridge_line: String = "No Blackthorne intervention is recorded in the earlier bridge dispute."
			if bridge_choice == "bridge_audit":
				bridge_line = "The bridge comparison was funded; its report is still an obligation to return, not a ruling."
			elif bridge_choice == "bridge_relief":
				bridge_line = "The one-time bridge grant was recorded separately from any admission of liability."
			body = "%s Several Valedorn markets have changed to the revised royal weight. Older supply contracts and guild books use a different measure. A few conversion tables reached private buyers before the official public schedule; one copy bears the mark of a Solmere intermediary, but its route and purpose are not established. Isolde orders a public conversion register. The register corrects a real administrative inconsistency, yet traders holding old-price contracts may still lose money during the change. Maerwynn can use the early table to strengthen private bargaining without proving that the Queen's measure is unlawful. Choose whether Blackthorne funds public scales, supports the published conversion or preserves the disputed contracts without taking a side." % bridge_line
			choices = [
				{"label": "Fund Dual-Calibration Public Scales (−45 SM)", "sm": -45, "required_sm": 45, "valedorn_rivalry_stage": 1, "valedorn_rivalry_choice": "salt_public_scales", "valedorn_rivalry_counterparty": "market guilds", "valedorn_rivalry_ledger": "The public scales must remain available to merchants using either contract measure; compensation is not promised.", "note": "The Measure of Salt: Blackthorne funded dual-calibrated public scales (−45 SM). The conversion became easier to verify; losses under old contracts were not automatically compensated."},
				{"label": "Fund Distribution of Isolde's Published Conversion Register (−25 SM)", "sm": -25, "required_sm": 25, "valedorn_rivalry_stage": 1, "valedorn_rivalry_choice": "salt_conversion", "valedorn_rivalry_counterparty": "royal market clerks and contract holders", "valedorn_rivalry_ledger": "The Crown's conversion schedule must be distributed with its assumptions and effective date visible.", "note": "The Measure of Salt: Blackthorne funded distribution of Isolde's published conversion register (−25 SM). Publication did not settle private contract compensation."},
				{"label": "Preserve Contract Copies; Decline to Finance Either Standard", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 1, "valedorn_rivalry_choice": "salt_preserve_contracts", "valedorn_rivalry_counterparty": "merchants holding older contracts", "valedorn_rivalry_ledger": "Original contract copies are to be preserved; no market loss or royal wrongdoing is presumed.", "note": "The Measure of Salt: Blackthorne preserved the disputed contract copies without financing either side. The measure conversion and claimed losses remain open."}
			]
		2:
			title = "THE LION THRONE · THE UNPAID OATH"
			subtitle = "Campaign Day %d · House Solmere · Muster and pay records" % cs.campaign_day
			var salt_line: String = "No prior Blackthorne-funded market intervention is recorded."
			if salt_choice == "salt_public_scales":
				salt_line = "Dual-calibrated scales were funded, but they did not compensate old-price contracts."
			elif salt_choice == "salt_conversion":
				salt_line = "The published conversion register was distributed; private contract losses remain separate."
			body = "%s A review of House Solmere's 1,600 sworn household men-at-arms begins after several pay receipts are challenged by dependants and creditors. The 1,600 is the household's sworn total, not a force assembled in one place or immediately deployable. Muster, present strength, leave, injury, arrears and a household's ability to pay are separate records. Isolde's administration offers a narrow verification process and a sealed appeal; it cannot take command of Solmere's men. Maerwynn resists allowing disputed receipts to be used as proof of mutiny, while a private creditor circulates a severe advance against future estate income. Its principal is not reliably identified. Choose whether to fund neutral verification, relief for verified dependants or no intervention." % salt_line
			choices = [
				{"label": "Fund an Independent Muster-and-Receipt Audit (−95 SM)", "sm": -95, "required_sm": 95, "valedorn_rivalry_stage": 2, "valedorn_rivalry_choice": "oath_muster_audit", "valedorn_rivalry_counterparty": "Solmere household pay claimants", "valedorn_rivalry_ledger": "The audit must distinguish sworn total, present muster, pay due and paid receipts; it cannot certify command readiness.", "note": "The Unpaid Oath: Blackthorne funded an independent comparison of the Solmere muster and pay receipts (−95 SM). The audit did not deploy troops, certify arrears or declare mutiny."},
				{"label": "Fund a Verified Dependants' Food Convoy (−140 SM)", "sm": -140, "required_sm": 140, "valedorn_rivalry_stage": 2, "valedorn_rivalry_choice": "oath_dependant_relief", "valedorn_rivalry_counterparty": "verified Solmere military dependants", "valedorn_rivalry_ledger": "Relief is limited to verified dependants and counted deliveries; it is not a wage settlement or promise of continuing support.", "note": "The Unpaid Oath: Blackthorne funded a one-time food convoy for verified Solmere dependants (−140 SM). No household payroll was assumed and no troop total changed."},
				{"label": "Leave Solmere's Household Accounts to Solmere", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 2, "valedorn_rivalry_choice": "oath_no_intervention", "valedorn_rivalry_counterparty": "House Solmere", "valedorn_rivalry_ledger": "Blackthorne assumed no payroll, relief or muster obligation; House Solmere retains its own accounts and command.", "note": "The Unpaid Oath: Eldar declined to intervene in House Solmere's pay and muster records. Its 1,600 sworn household total and actual readiness remain distinct."}
			]
		3:
			title = "THE LION THRONE · THE WIDOW'S THIRD"
			subtitle = "Campaign Day %d · Dower rights · Creditor's lien" % cs.campaign_day
			var oath_line: String = "No Blackthorne payment or audit obligation was accepted in the Solmere pay dispute."
			if oath_choice == "oath_muster_audit":
				oath_line = "The independent muster-and-receipt comparison was funded; no arrears or mutiny finding was made."
			elif oath_choice == "oath_dependant_relief":
				oath_line = "A one-time food convoy for verified dependants was funded; it did not settle military wages."
			body = "%s A widow's dower claim over an estate is challenged by a creditor's lien. The marriage settlement, rent accounts and loan schedule do not yet agree. A private factor offers to clear the debt in return for a share of future estate income; the offer uses details not present in the public notice. Its source is unproven. Maerwynn's intermediary argues that the estate should not be left to decay while the court deliberates. Isolde insists that the widow receive an independent hearing and that neither claimant use the estate as a proxy for an Elector's vote. The widow refuses to endorse either woman. Blackthorne can support a hearing, seek a temporary no-disposal order, or leave the claim to the court." % oath_line
			choices = [
				{"label": "Fund the Widow's Independent Dower Hearing (−55 SM)", "sm": -55, "required_sm": 55, "valedorn_rivalry_stage": 3, "valedorn_rivalry_choice": "widow_hearing", "valedorn_rivalry_counterparty": "the widow and the competent Valedorn court", "valedorn_rivalry_ledger": "The widow is owed a hearing, not a political pledge; the result remains with the court.", "note": "The Widow's Third: Blackthorne funded an independent dower hearing (−55 SM). The widow made no promise of support and the court's finding remains open."},
				{"label": "Fund a Temporary No-Disposal Filing (−80 SM)", "sm": -80, "required_sm": 80, "valedorn_rivalry_stage": 3, "valedorn_rivalry_choice": "widow_stay", "valedorn_rivalry_counterparty": "the widow's estate and existing tenants", "valedorn_rivalry_ledger": "The estate is protected from disposal only until the stated review date; the filing does not decide ownership or dower value.", "note": "The Widow's Third: Blackthorne funded a time-limited no-disposal filing (−80 SM). It did not decide the dower, validate the lien or secure an Elector's vote."},
				{"label": "Decline to Make the Widow a Political Instrument", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 3, "valedorn_rivalry_choice": "widow_noninterference", "valedorn_rivalry_counterparty": "the widow", "valedorn_rivalry_ledger": "No political support or legal promise was made; the widow remains free to pursue her own case.", "note": "The Widow's Third: Eldar declined to use the widow's dispute for either claimant. Her independent claim remains before the competent court."}
			]
		4:
			title = "THE LION THRONE · THREE COPIES, ONE QUESTION"
			subtitle = "Campaign Day %d · Royal Archives · Provenance and legal scope" % cs.campaign_day
			var widow_line: String = "No Blackthorne commitment is recorded in the widow's dower claim."
			if widow_choice == "widow_hearing":
				widow_line = "The independent hearing was funded; the widow's support was never pledged."
			elif widow_choice == "widow_stay":
				widow_line = "A temporary no-disposal filing was funded; ownership and dower value remain undecided."
			body = "%s A delayed archive reply identifies three relevant records in separate custody: the copy already submitted by House Solmere, a later confirmation kept in a royal collection, and an archival transcript whose relationship to the other two is not yet established. They are not three independent witnesses. Their wording, material, seals, dates, repair history and custody still require comparison. An authentic document would not by itself determine the full legal effect of the elder-line claim. Maerwynn asks that each item be returned to a named custody point after examination. Isolde's clerks agree to publish a schedule of what was compared, not a conclusion before the work is done. Four of seven Electors remain necessary for formal Recognition. Choose whether Blackthorne funds independent collation, pays for a public schedule or preserves the existing records without financing the review." % widow_line
			choices = [
				{"label": "Fund Independent Three-Record Collation (−120 SM)", "sm": -120, "required_sm": 120, "valedorn_rivalry_stage": 4, "valedorn_rivalry_choice": "copies_collation", "valedorn_rivalry_counterparty": "House Solmere and the Royal Archives", "valedorn_rivalry_ledger": "All three records must be returned to named custodians; collation is not authentication or political recognition.", "note": "Three Copies, One Question: Blackthorne funded an independent collation (−120 SM). The report remains evidentiary; it does not authenticate the charter, settle its legal effect or record a vote."},
				{"label": "Fund a Public Comparison Schedule (−65 SM)", "sm": -65, "required_sm": 65, "valedorn_rivalry_stage": 4, "valedorn_rivalry_choice": "copies_public_schedule", "valedorn_rivalry_counterparty": "the seven Elector offices and archive custodians", "valedorn_rivalry_ledger": "The public schedule must identify what was and was not compared without publishing protected source details.", "note": "Three Copies, One Question: Blackthorne funded a public schedule of the archive comparison (−65 SM). No record was declared genuine and no Elector vote was counted."},
				{"label": "Preserve Existing Copies; Finance No Further Review", "sm": 0, "required_sm": 0, "valedorn_rivalry_stage": 4, "valedorn_rivalry_choice": "copies_preserve", "valedorn_rivalry_counterparty": "House Solmere and the Royal Archives", "valedorn_rivalry_ledger": "The records remain in their current custody; no claim is made that silence proves authenticity or forgery.", "note": "Three Copies, One Question: Eldar preserved the existing records without funding further review. The charter's provenance and legal effect remain unresolved."}
			]
		_:
			return {}
	return {
		"id": "valedorn_rivalry_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

static func _can_resolve_valedorn_rivalry_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("valedorn_rivalry_stage", -1))
	var choice_id: String = str(choice.get("valedorn_rivalry_choice", ""))
	if stage < 0 or stage >= VALEDORN_RIVALRY_STAGE_COUNT:
		return false
	if stage != int(cs.valedorn_rivalry.get("stage", 0)) or stage != int(cs.valedorn_rivalry.get("pending_stage", -1)):
		return false
	if not VALEDORN_RIVALRY_CHOICE_IDS.has(choice_id):
		return false
	if cs.treasury_sm < int(choice.get("required_sm", 0)):
		return false
	return true

static func _resolve_valedorn_rivalry_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("valedorn_rivalry_stage", -1))
	var choice_id: String = str(choice.get("valedorn_rivalry_choice", ""))
	var history: Array = cs.valedorn_rivalry.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.valedorn_rivalry["choice_history"] = history.slice(maxi(0, history.size() - VALEDORN_RIVALRY_STAGE_COUNT), history.size())
	var counterparty: String = str(choice.get("valedorn_rivalry_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("valedorn_rivalry_ledger", "")).strip_edges()
	if not counterparty.is_empty() and not obligation.is_empty():
		var ledger: Array = cs.valedorn_rivalry.get("debt_ledger", []) as Array
		ledger.append({"day": cs.campaign_day, "counterparty": counterparty, "obligation": obligation})
		cs.valedorn_rivalry["debt_ledger"] = ledger.slice(maxi(0, ledger.size() - VALEDORN_RIVALRY_STAGE_COUNT), ledger.size())
		cs.add_chronicle("Valedorn obligation ledger · %s: %s" % [counterparty, obligation])
	cs.valedorn_rivalry["stage"] = stage + 1
	cs.valedorn_rivalry["pending_stage"] = -1
	cs.valedorn_rivalry["last_resolved_day"] = cs.campaign_day
	cs.valedorn_rivalry["next_offer_day"] = cs.campaign_day + VALEDORN_RIVALRY_INTERVAL_DAYS

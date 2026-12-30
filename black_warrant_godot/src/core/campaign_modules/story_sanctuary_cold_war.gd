extends RefCounted
## SanctuaryColdWar — Archived pre-opening Aurelian–Halric story module.

const SANCTUARY_COLD_WAR_FIRST_DAY: int = 116
const SANCTUARY_COLD_WAR_STAGE_COUNT: int = 3
const SANCTUARY_COLD_WAR_INTERVAL_DAYS: int = 15
const SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS: Array = [
	["offer_voluntary_deposition", "request_sanctuary_charter", "refer_to_independent_bench"],
	["affirm_judicial_independence", "acknowledge_aurelian_grief", "leave_private_exchange_untouched"],
	["maintain_formal_distance", "courtesy_without_retraction", "invite_conditional_audience"]
]
const SANCTUARY_COLD_WAR_STATUS_VALUES: Array = [
	"not_started", "sanctuary_claim_pending", "personal_cold_war",
	"formal_distance", "courtesy_without_retraction", "conditional_audience_pending",
	"legacy_migrated_not_retroactive"
]

static func _default_sanctuary_cold_war_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": SANCTUARY_COLD_WAR_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"opening_choice": "", "intervention_choice": "", "final_choice": "",
		"status": "not_started", "choice_history": [], "obligation_ledger": []
	}

static func _sanitize_sanctuary_cold_war_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_sanctuary_cold_war_state()
	if typeof(raw) != TYPE_DICTIONARY:
		# A pre-existing save must not be interrupted by a story that was not
		# present when the campaign had already passed its first eligible day.
		if cs.campaign_day >= SANCTUARY_COLD_WAR_FIRST_DAY:
			state["stage"] = SANCTUARY_COLD_WAR_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state

	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, SANCTUARY_COLD_WAR_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(SANCTUARY_COLD_WAR_FIRST_DAY, int(source.get("next_offer_day", SANCTUARY_COLD_WAR_FIRST_DAY)))
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var pending: int = int(source.get("pending_stage", -1))
	state["pending_stage"] = pending if pending == stage and stage < SANCTUARY_COLD_WAR_STAGE_COUNT else -1

	var opening: String = str(source.get("opening_choice", ""))
	state["opening_choice"] = opening if (SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[0] as Array).has(opening) else ""
	var intervention: String = str(source.get("intervention_choice", ""))
	state["intervention_choice"] = intervention if (SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[1] as Array).has(intervention) else ""
	var final_choice: String = str(source.get("final_choice", ""))
	state["final_choice"] = final_choice if (SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[2] as Array).has(final_choice) else ""
	var status: String = str(source.get("status", "not_started"))
	state["status"] = status if SANCTUARY_COLD_WAR_STATUS_VALUES.has(status) else "not_started"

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
			var allowed: Array = SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[event_stage] as Array
			if not allowed.has(choice_id) or seen_stages.has(event_stage):
				continue
			seen_stages[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), history.size())

	var obligations: Array = []
	var raw_obligations: Variant = source.get("obligation_ledger", [])
	if typeof(raw_obligations) == TYPE_ARRAY:
		for obligation_v: Variant in raw_obligations:
			if typeof(obligation_v) != TYPE_DICTIONARY:
				continue
			var obligation_record: Dictionary = obligation_v as Dictionary
			var counterparty: String = str(obligation_record.get("counterparty", "")).strip_edges()
			var obligation: String = str(obligation_record.get("obligation", "")).strip_edges()
			var day: int = int(obligation_record.get("day", 0))
			if counterparty.is_empty() or obligation.is_empty() or day < 1 or day > cs.campaign_day:
				continue
			obligations.append({
				"day": day,
				"counterparty": counterparty.substr(0, 96),
				"obligation": obligation.substr(0, 280)
			})
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), obligations.size())
	return state

static func offer_sanctuary_cold_war_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.sanctuary_cold_war.get("stage", 0))
	if cs.campaign_day < SANCTUARY_COLD_WAR_FIRST_DAY or cs.campaign_day < int(cs.sanctuary_cold_war.get("next_offer_day", SANCTUARY_COLD_WAR_FIRST_DAY)):
		return
	if stage >= SANCTUARY_COLD_WAR_STAGE_COUNT:
		return
	# Earlier chains retain the dispatch channel while a player decision is pending.
	var other_pending: Array = [
		int(cs.halvar_reckoning.get("pending_stage", -1)),
		int(cs.eighth_measure.get("pending_stage", -1)),
		int(cs.valedorn_rivalry.get("pending_stage", -1)),
		int(cs.four_ledgers_state.get("pending_stage", -1)),
		int(cs.black_stair_rivalry.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(cs.sanctuary_cold_war.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.sanctuary_cold_war.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_sanctuary_cold_war_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.sanctuary_cold_war["pending_stage"] = stage
	cs.sanctuary_cold_war["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_sanctuary_cold_war_dispatch(cs: Node, stage: int) -> Dictionary:
	var choices: Array = []
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	if stage == 0:
		title = "THE SANCTUARY AT FROSTGATE · A NAME UNDER PROTECTION"
		subtitle = "Campaign Day %d · Frostgate Outer Hall · Church and High Court" % cs.campaign_day
		body = "A physical courier brings a report from the existing Frostgate Outer Hall, beyond the surveyed Closed Frontier. A traveller has requested protection in a temporary prayer-room used by visiting Lumenhold clergy. The claimant invokes Church sanctuary, but the room's dedication, charter and the scope of any protection remain unverified. Wet wool hangs from a peg beside the door; a bowl of barley bread and a fresh basket of kindling have been set aside for the extra guest, drawing on the Outer Hall's finite overnight stores. The traveller offers a damaged fragment said to derive from Elira Garamov's Field Names Ledger: two old binding holes and two spellings of one settlement invite comparison, but the writing hand and chain of custody are not established. It refers to names, custody transfers and confiscated holdings; the surviving leaves are incomplete and not self-authenticating. Halric's sealed High Court preservation-and-appearance writ is addressed to the record's custodian and requests preservation plus voluntary testimony; it is not an order for armed seizure outside the Domain. Sanctuary would protect a person only to the extent the relevant Church charter actually provides; it does not authenticate the fragment or prove innocence. The writ does not settle extraterritorial enforcement. Halric will not decide a challenge to his own notice: the competent independent bench must determine the Court's jurisdiction. No one has entered the Domain, no entry permission is implied, and no guilt finding or Elector commitment exists. Choose a sovereign diplomatic step, not a judicial verdict."
		choices = [
			{
				"label": "Offer a Voluntary, Witnessed Deposition at the Outer Hall",
				"sanctuary_cold_war_stage": 0,
				"sanctuary_cold_war_choice": "offer_voluntary_deposition",
				"sanctuary_cold_war_counterparty": "the sanctuary claimant and the Church custodian",
				"sanctuary_cold_war_obligation": "Offer a neutral place for voluntary testimony and document inspection; no seizure, compulsion or presumption of guilt is authorised.",
				"note": "The Sanctuary at Frostgate: Blackthorne offered a voluntary, witnessed deposition at the existing Outer Hall. The claimant may refuse; sanctuary status, document provenance and guilt remain unresolved."
			},
			{
				"label": "Request the Church Charter and Custodian's Written Terms",
				"sanctuary_cold_war_stage": 0,
				"sanctuary_cold_war_choice": "request_sanctuary_charter",
				"sanctuary_cold_war_counterparty": "the Lumenhold Church custodian",
				"sanctuary_cold_war_obligation": "Request the sanctuary charter, the room's dedication and the custodian's written account; the request grants no Court access and assumes no immunity.",
				"note": "The Sanctuary at Frostgate: Blackthorne requested the Church's charter and the custodian's written terms. The claim remains protected from forcible interference only to the extent the applicable charter provides; no legal conclusion was entered."
			},
			{
				"label": "Refer the Jurisdiction Challenge to an Independent High Court Bench",
				"sanctuary_cold_war_stage": 0,
				"sanctuary_cold_war_choice": "refer_to_independent_bench",
				"sanctuary_cold_war_counterparty": "the competent independent High Court bench",
				"sanctuary_cold_war_obligation": "Ask the competent bench to determine jurisdiction and the writ's reach; the sovereign gives no direction on findings and Halric does not adjudicate his own notice.",
				"note": "The Sanctuary at Frostgate: the jurisdiction challenge was referred to the competent independent High Court bench. Halric's own notice is not self-validating; the bench's finding remains pending."
			}
		]
	elif stage == 1:
		title = "THE QUESTION BENEATH THE SANCTUARY"
		subtitle = "Campaign Day %d · Sealed correspondence · Aurelian IX and Halric Sorne" % cs.campaign_day
		body = "The next physical courier carries the private words Halric sent to Aurelian IX: \"Where was God when the people of Garamov suffered?\" Halric writes that he has carried the question for years; he does not claim to know the answer. Aurelian's reply is genuinely angry. He refuses to let the suffering of Garamov be used to call the dead people's prayers foolish, and warns that their pain must not become a weapon against those who still believe. Halric's answer is spare: \"I did not say their prayers were foolish. I asked where He was. I did not claim to know.\" The exchange is sealed private correspondence, not a public rebuke, disciplinary order or ecclesiastical sanction. Aurelian's anger is real; it does not change the standing of their peoples. Aurelian remains at Lumenhold and Halric at Blackthorne Keep; this is correspondence, not an invented instant journey or face-to-face meeting. The letter is not evidence, a doctrinal ruling, a miracle or a Court finding. The sanctuary claimant's case remains separate."
		choices = [
			{
				"label": "Affirm the Court's Independence; Do Not Direct Halric",
				"sanctuary_cold_war_stage": 1,
				"sanctuary_cold_war_choice": "affirm_judicial_independence",
				"sanctuary_cold_war_counterparty": "Aurelian IX and Halric Sorne",
				"sanctuary_cold_war_obligation": "Confirm that the sovereign will not discipline or direct the First Justiciar for a private question; Church and Court must answer through their own lawful channels.",
				"note": "The Question Beneath the Sanctuary: Eldar affirmed the High Court's independence and gave no instruction to Halric. Aurelian's anger and Halric's doubt remain personal; no jurisdiction or evidentiary finding followed."
			},
			{
				"label": "Acknowledge Aurelian's Pain Without Demanding a Retraction",
				"sanctuary_cold_war_stage": 1,
				"sanctuary_cold_war_choice": "acknowledge_aurelian_grief",
				"sanctuary_cold_war_counterparty": "Aurelian IX",
				"sanctuary_cold_war_obligation": "Send a private courtesy recognising the Pontiff-King's sincere faith and anger without asking Halric to withdraw an honest question.",
				"note": "The Question Beneath the Sanctuary: Eldar acknowledged Aurelian's personal hurt without asking Halric to recant. Courtesy did not settle theology, sanctuary or the Court's jurisdiction."
			},
			{
				"label": "Leave the Private Exchange Untouched; Answer Only the Writ",
				"sanctuary_cold_war_stage": 1,
				"sanctuary_cold_war_choice": "leave_private_exchange_untouched",
				"sanctuary_cold_war_counterparty": "the High Court and Lumenhold chancery",
				"sanctuary_cold_war_obligation": "Keep the private exchange out of the case file and send no sovereign judgment on either man's beliefs; answer only formal procedural correspondence.",
				"note": "The Question Beneath the Sanctuary: Eldar left the private exchange untouched and answered only the procedural correspondence. Silence was not treated as agreement, a threat or a verdict."
			}
		]
	else:
		var intervention: String = str(cs.sanctuary_cold_war.get("intervention_choice", ""))
		var interim_line: String = "No personal intervention was sent; the question remains between the two men."
		if intervention == "affirm_judicial_independence":
			interim_line = "The sovereign reaffirmed judicial independence and did not direct Halric; Aurelian received no promise of a preferred ruling."
		elif intervention == "acknowledge_aurelian_grief":
			interim_line = "Aurelian received a private courtesy that recognised his hurt without retracting Halric's question."
		elif intervention == "leave_private_exchange_untouched":
			interim_line = "The private exchange was kept outside the case file; only formal procedural correspondence continued."
		title = "THE COURTESY OF ENEMIES · NO ANSWER ENTERED"
		subtitle = "Campaign Day %d · Lumenhold and Blackthorne · Personal aftermath" % cs.campaign_day
		body = "%s The claimant's sanctuary and the High Court's reach remain separate questions. The Field Names fragment is still only a lead until its source, custody and contents are tested. No verdict has been supplied by the story, no one has crossed the Closed Frontier without permission, and the Church has made no Elector pledge. The personal cold war persists even if courtesy is restored. Choose how the sovereign leaves the two men to continue their duties. A future audience can be invited only on neutral ground, by mutual consent and when their actual itineraries permit; no one is moved by this choice." % interim_line
		choices = [
			{
				"label": "Maintain Formal Distance; Let Each Man Discharge His Office",
				"sanctuary_cold_war_stage": 2,
				"sanctuary_cold_war_choice": "maintain_formal_distance",
				"sanctuary_cold_war_counterparty": "the High Court and Lumenhold Church",
				"sanctuary_cold_war_obligation": "Keep future communication official and jurisdiction-specific; do not convert personal disagreement into institutional retaliation.",
				"note": "The Courtesy of Enemies: formal distance was maintained. Halric and Aurelian continue their offices; neither the personal question nor the sanctuary claim is resolved by silence."
			},
			{
				"label": "Send Courtesy Without Retracting the Question",
				"sanctuary_cold_war_stage": 2,
				"sanctuary_cold_war_choice": "courtesy_without_retraction",
				"sanctuary_cold_war_counterparty": "Aurelian IX and Halric Sorne",
				"sanctuary_cold_war_obligation": "Keep a channel for civil correspondence while leaving Halric free to retain his doubt and Aurelian free to retain his faith; no reconciliation is presumed.",
				"note": "The Courtesy of Enemies: a courtesy was sent without retracting Halric's question or demanding that Aurelian abandon his faith. Respect remains possible; reconciliation is not recorded."
			},
			{
				"label": "Invite a Future Neutral Audience, Subject to Both Men's Consent",
				"sanctuary_cold_war_stage": 2,
				"sanctuary_cold_war_choice": "invite_conditional_audience",
				"sanctuary_cold_war_counterparty": "Aurelian IX and Halric Sorne",
				"sanctuary_cold_war_obligation": "Offer a future audience at an existing neutral venue only if both men accept and their real travel schedules align; no entry right, journey or meeting is created.",
				"note": "The Courtesy of Enemies: a conditional neutral audience was invited. No travel, meeting, apology, relationship repair or institutional settlement is assumed."
			}
		]
	return {
		"id": "sanctuary_cold_war_%02d" % stage,
		"title": title,
		"subtitle": subtitle,
		"body": body,
		"choices": choices
	}

static func _can_resolve_sanctuary_cold_war_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("sanctuary_cold_war_stage", -1))
	var choice_id: String = str(choice.get("sanctuary_cold_war_choice", ""))
	if stage < 0 or stage >= SANCTUARY_COLD_WAR_STAGE_COUNT:
		return false
	if stage != int(cs.sanctuary_cold_war.get("stage", 0)) or stage != int(cs.sanctuary_cold_war.get("pending_stage", -1)):
		return false
	var allowed: Array = SANCTUARY_COLD_WAR_STAGE_CHOICE_IDS[stage] as Array
	if not allowed.has(choice_id):
		return false
	# This is a process and relationship-memory chain: it cannot mint costs,
	# votes, trust, units, readiness, evidence or jurisdiction by injected fields.
	if int(choice.get("sm", 0)) != 0 or int(choice.get("grain", 0)) != 0:
		return false
	for forbidden: String in [
		"elector", "trust_character", "trust_delta", "stratum", "readiness_delta", "cassian_evidence",
		"halvar_stage", "valedorn_rivalry_stage", "four_ledgers_stage", "black_stair_rivalry_stage",
		"eighth_measure_stage", "rivalry_choice", "odran_nhal_choice", "winter_ledger_choice",
		"winter_ledger_followup_resolved"
	]:
		if choice.has(forbidden):
			return false
	if choice.has("sanctuary_cold_war_counterparty") != choice.has("sanctuary_cold_war_obligation"):
		return false
	return true

static func _resolve_sanctuary_cold_war_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("sanctuary_cold_war_stage", -1))
	var choice_id: String = str(choice.get("sanctuary_cold_war_choice", ""))
	var history: Array = cs.sanctuary_cold_war.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.sanctuary_cold_war["choice_history"] = history.slice(maxi(0, history.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), history.size())
	var counterparty: String = str(choice.get("sanctuary_cold_war_counterparty", "")).strip_edges()
	var obligation: String = str(choice.get("sanctuary_cold_war_obligation", "")).strip_edges()
	if not counterparty.is_empty() and not obligation.is_empty():
		var ledger: Array = cs.sanctuary_cold_war.get("obligation_ledger", []) as Array
		ledger.append({"day": cs.campaign_day, "counterparty": counterparty, "obligation": obligation})
		cs.sanctuary_cold_war["obligation_ledger"] = ledger.slice(maxi(0, ledger.size() - SANCTUARY_COLD_WAR_STAGE_COUNT), ledger.size())

	if stage == 0:
		cs.sanctuary_cold_war["opening_choice"] = choice_id
		cs.sanctuary_cold_war["status"] = "sanctuary_claim_pending"
		cs.sanctuary_cold_war["stage"] = 1
		cs.sanctuary_cold_war["pending_stage"] = -1
		cs.sanctuary_cold_war["next_offer_day"] = cs.campaign_day + SANCTUARY_COLD_WAR_INTERVAL_DAYS
		cs.add_chronicle("The Sanctuary at Frostgate: the sovereign selected %s. No seizure, Domain entry, guilt finding or automatic sanctuary ruling was recorded." % choice_id)
	elif stage == 1:
		cs.sanctuary_cold_war["intervention_choice"] = choice_id
		cs.sanctuary_cold_war["status"] = "personal_cold_war"
		cs.sanctuary_cold_war["stage"] = 2
		cs.sanctuary_cold_war["pending_stage"] = -1
		cs.sanctuary_cold_war["next_offer_day"] = cs.campaign_day + SANCTUARY_COLD_WAR_INTERVAL_DAYS
		cs.add_chronicle("The Question Beneath the Sanctuary: Aurelian IX's anger and Halric Sorne's doubt remain personal. The sovereign's response was %s; no relationship score or judicial finding changed." % choice_id)
	else:
		cs.sanctuary_cold_war["final_choice"] = choice_id
		match choice_id:
			"maintain_formal_distance":
				cs.sanctuary_cold_war["status"] = "formal_distance"
			"courtesy_without_retraction":
				cs.sanctuary_cold_war["status"] = "courtesy_without_retraction"
			"invite_conditional_audience":
				cs.sanctuary_cold_war["status"] = "conditional_audience_pending"
		cs.sanctuary_cold_war["stage"] = SANCTUARY_COLD_WAR_STAGE_COUNT
		cs.sanctuary_cold_war["pending_stage"] = -1
		cs.add_chronicle("The Courtesy of Enemies closed as %s. The personal cold war remains; any future audience requires both men's consent and an actual shared itinerary. The sanctuary claim, provenance and Court jurisdiction remain undecided." % str(cs.sanctuary_cold_war.get("status", "")))
	cs.sanctuary_cold_war["last_resolved_day"] = cs.campaign_day

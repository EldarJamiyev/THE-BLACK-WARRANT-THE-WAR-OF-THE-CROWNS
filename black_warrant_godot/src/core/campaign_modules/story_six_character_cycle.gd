extends RefCounted
## SixCharacterCycle — Archived pre-opening six-character cycle module.

const SIX_CHARACTER_CYCLE_FIRST_DAY: int = 36
const SIX_CHARACTER_CYCLE_STAGE_COUNT: int = 6
const SIX_CHARACTER_CYCLE_INTERVAL_DAYS: int = 5
const SIX_CHARACTER_CYCLE_CHOICE_IDS: Array = [
	["audit_mount_readiness", "secure_steppe_access", "hold_heavy_lancers"],
	["separate_grain_claims", "publish_deliverable_register", "request_audited_trade"],
	["protect_live_witness", "verify_custody_name", "defer_name_until_corroborated", "allow_halvar_independent_hunt"],
	["audit_creditor_claims", "disclose_household_exposure", "negotiate_personal_repayment"],
	["survey_forest_blazes", "hear_local_route_claims", "enforce_tariffs_with_safe_access"],
	["protect_neutral_triage", "restore_linen_cycle", "publish_medical_shortage"]
]
const SIX_CHARACTER_CYCLE_STATUS_VALUES: Array = [
	"not_started", "seraphine_audit_recorded", "amara_grain_register_recorded",
	"warden_process_recorded", "corvin_account_recorded", "torren_frontier_recorded",
	"sela_medical_protocol_recorded", "complete", "legacy_migrated_not_retroactive"
]

static func _default_six_character_cycle_state() -> Dictionary:
	return {
		"stage": 0, "next_offer_day": SIX_CHARACTER_CYCLE_FIRST_DAY,
		"pending_stage": -1, "last_offer_day": 0, "last_resolved_day": 0,
		"status": "not_started", "warden_identity_known": false,
		"choice_history": [], "obligation_ledger": []
	}

static func _sanitize_six_character_cycle_state(cs: Node, raw: Variant) -> Dictionary:
	var state: Dictionary = _default_six_character_cycle_state()
	if typeof(raw) != TYPE_DICTIONARY:
		if cs.campaign_day >= SIX_CHARACTER_CYCLE_FIRST_DAY:
			state["stage"] = SIX_CHARACTER_CYCLE_STAGE_COUNT
			state["next_offer_day"] = cs.campaign_day + 1
			state["status"] = "legacy_migrated_not_retroactive"
		return state
	var source: Dictionary = raw as Dictionary
	var stage: int = clampi(int(source.get("stage", 0)), 0, SIX_CHARACTER_CYCLE_STAGE_COUNT)
	state["stage"] = stage
	state["next_offer_day"] = maxi(SIX_CHARACTER_CYCLE_FIRST_DAY, int(source.get("next_offer_day", SIX_CHARACTER_CYCLE_FIRST_DAY)))
	state["pending_stage"] = int(source.get("pending_stage", -1)) if int(source.get("pending_stage", -1)) == stage and stage < SIX_CHARACTER_CYCLE_STAGE_COUNT else -1
	state["last_offer_day"] = clampi(int(source.get("last_offer_day", 0)), 0, cs.campaign_day)
	state["last_resolved_day"] = clampi(int(source.get("last_resolved_day", 0)), 0, cs.campaign_day)
	var saved_status: String = str(source.get("status", "not_started"))
	state["status"] = saved_status if SIX_CHARACTER_CYCLE_STATUS_VALUES.has(saved_status) else "not_started"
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
			if not (SIX_CHARACTER_CYCLE_CHOICE_IDS[event_stage] as Array).has(choice_id) or seen.has(event_stage):
				continue
			seen[event_stage] = true
			history.append({"stage": event_stage, "day": event_day, "choice_id": choice_id})
	history.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("stage", 0)) < int(b.get("stage", 0)))
	state["choice_history"] = history.slice(maxi(0, history.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), history.size())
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
	state["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), obligations.size())
	var verified_name: bool = false
	for record_v: Variant in history:
		var record: Dictionary = record_v as Dictionary
		if int(record.get("stage", -1)) == 2 and str(record.get("choice_id", "")) == "verify_custody_name":
			verified_name = true
	state["warden_identity_known"] = bool(source.get("warden_identity_known", false)) and verified_name and stage >= 3
	return state

static func offer_six_character_cycle_dispatch(cs: Node, force_reoffer: bool = false) -> void:
	var stage: int = int(cs.six_character_cycle.get("stage", 0))
	if cs.campaign_day < SIX_CHARACTER_CYCLE_FIRST_DAY or cs.campaign_day < int(cs.six_character_cycle.get("next_offer_day", SIX_CHARACTER_CYCLE_FIRST_DAY)):
		return
	if stage >= SIX_CHARACTER_CYCLE_STAGE_COUNT:
		return
	if int(cs.halvar_reckoning.get("stage", 0)) < cs.HALVAR_RECKONING_STAGE_COUNT:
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
		int(cs.silver_thaw_state.get("pending_stage", -1))
	]
	for pending_v: Variant in other_pending:
		if int(pending_v) >= 0:
			return
	var pending: int = int(cs.six_character_cycle.get("pending_stage", -1))
	if pending >= 0 and pending != stage:
		return
	if not force_reoffer and pending == stage:
		return
	if not force_reoffer and int(cs.six_character_cycle.get("last_offer_day", 0)) == cs.campaign_day:
		return
	var dispatch: Dictionary = _build_six_character_cycle_dispatch(cs, stage)
	if dispatch.is_empty():
		return
	cs.six_character_cycle["pending_stage"] = stage
	cs.six_character_cycle["last_offer_day"] = cs.campaign_day
	cs.speed = 0
	cs.dispatch_offered.emit(dispatch)
	cs.state_changed.emit()

static func _build_six_character_cycle_dispatch(cs: Node, stage: int) -> Dictionary:
	var title: String = ""
	var subtitle: String = ""
	var body: String = ""
	var choices: Array = []
	match stage:
		0:
			title = "THE WINTER LEDGER · THE IRON HOOF"
			subtitle = "Campaign Day %d · Blackthorne · Seraphine Ashford" % cs.campaign_day
			body = "A riderless Black Banner campaign horse returns with its saddle fastened and one swollen forehoof. No body, route or attacker is identified. Seraphine asks why a horse has been counted as campaign-ready when it cannot safely march. The quartermaster's planning sheet groups 360–420 campaign mounts and estimates 3–4 tonnes of fodder per day; those are planning figures to audit, not a new troop pool or a debit from human winter grain. Roderic Vale still commands the cavalry arm and Aldwin Crowe retains field deployment. Seraphine commands her assigned heavy/shock company and may challenge the order, but cannot commit the whole arm. Khasar Tegin can trade space for fatigue with mobile remounts; Tumar Bek controls bargaining leverage over particular water and grazing access, not an unlimited horse reserve; Marshal Severan Korr prepares roads and trenches to make a heavy charge predictable. The gorge where Seraphine helped recover Eldar cannot become a universal cavalry doctrine. Choose what the command should verify before the next movement."
			choices = [
				_six_character_choice("Order a witnessed horse-by-horse readiness audit", stage, "audit_mount_readiness", "Seraphine Ashford and the cavalry quartermaster", "Separate fit, short-task, exhausted, reserve and transport mounts; reconcile feed estimates and actual days of endurance before a march order.", "Seraphine's mount-readiness audit was ordered. Campaign mount planning figures remain provisional until reconciled; no fodder or troop total changed."),
				_six_character_choice("Ask Tumar Bek to negotiate bounded water and grazing access", stage, "secure_steppe_access", "Tumar Bek and the relevant Steppe grazing custodians", "Request time-limited access terms with named sources, route limits and a review date; do not grant perpetual grazing rights or foreign command.", "A bounded Steppe access negotiation was requested. No water, grazing or safe-passage right is presumed until agreed."),
				_six_character_choice("Keep the heavy lancers back from prepared narrow ground", stage, "hold_heavy_lancers", "Roderic Vale, Aldwin Crowe and Seraphine Ashford", "Keep a reserve and support dismounted engineers where terrain is unsuitable; accept slower movement rather than commit exhausted mounts to a prepared pass.", "The heavy-lancer deployment was held pending terrain and readiness review. The decision trades speed for reduced exposure; no battle outcome is presumed.")
			]
		1:
			title = "THE WINTER LEDGER · THE GRANARY WITH TWO DOORS"
			subtitle = "Campaign Day %d · Rimegard · Princess Amara Garam" % cs.campaign_day
			body = "Princess Amara finds the imperial granary full while a district's request remains unmet. The ledgers disagree because grain is counted as stored, pledged against military obligations, reserved for seed, spoiled, or physically deliverable; the same expected harvest may appear in more than one institution's planning. No theft is established and no quantity is available merely because it appears in a ledger. Rimegard's old-regime patrons, including those who shelter Bastian Harrow, press Amara to treat the Second Garamov Compact as temporary after Rovan III. Lord Arcten Varr argues that northern security cannot be reduced to accounting. Emperor Darius Varkhan can offer Ashen charters and transport access whose price is long-term influence. Eldar and Serella are potential negotiating counterparts, not guaranteed suppliers. Choose an audit or a negotiation that names both the grain and the obligation attached to it."
			choices = [
				_six_character_choice("Separate stored, pledged, seed, spoiled and deliverable grain", stage, "separate_grain_claims", "Rimegard granary stewards and imperial auditors", "Reconcile physical sacks, ownership, prior pledges, seed reserve and transport capacity without releasing grain or rewriting the Second Compact.", "Amara's five-category grain audit was requested. No stock was released and no overlapping claim was declared fraudulent."),
				_six_character_choice("Publish a deliverable-supply register with uncertainty marked", stage, "publish_deliverable_register", "Princess Amara and the provincial storehouse stewards", "Publish only verified deliverable quantities and explicitly retain disputed, pledged and untransportable amounts as separate entries.", "A deliverable-supply register was requested. The imperial headline reserve is not treated as food already received by a district."),
				_six_character_choice("Request audited trade terms with the Domain before accepting an Ashen charter", stage, "request_audited_trade", "Princess Amara, House Garamov and the relevant grain carriers", "Compare price, transport, inspection, default and emergency clauses on both sides; do not promise a harvest, border right, alliance or military access.", "Amara's audited Domain-trade proposal was requested. No grain delivery, Compact amendment or Ashen charter was accepted by this choice.")
			]
		2:
			title = "THE WINTER LEDGER · THE MAN WHO SIGNED"
			subtitle = "Campaign Day %d · Rimegard · Bitterglass custody evidence" % cs.campaign_day
			body = "Odran Voss has a possible witness inside Harrow's retinue: the former Bitterglass Custody Warden, still concealed and not yet identified to the Domain. The Warden can explain an irregular transfer entry that he signed, but a signature does not prove who physically killed Elira, and a missing receipt is not a confession. Halvar's fifteen Unpardoned remain outside the border; his oath and independent command are not transferred to Odran. Odran requires a living witness, a protected source chain and at least two independently corroborated evidence fragments before asking the court to rely on a name. Harrow keeps the Warden close because the same signature that implicates the custody chain can expose the Warden's own knowing decision. Choose how to protect or verify the witness without treating capture as conviction."
			choices = [
				_six_character_choice("Protect the living witness and preserve a voluntary interview", stage, "protect_live_witness", "Master Odran Voss and the concealed custody witness", "Keep the witness alive, avoid coercion, record what he personally knows and protect the route by which the account can be independently checked.", "Odran was asked to prioritize the witness's survival and an uncoerced account. The Warden remains unidentified and no guilt finding is entered.")
			]
			if int(cs.halvar_reckoning.get("evidence_fragments", 0)) >= 2:
				choices.append(_six_character_choice("Match the custody transfer against an independent Rimegard duty return", stage, "verify_custody_name", "Master Odran Voss and the independent Rimegard record custodian", "Require at least two pre-existing evidence fragments and a separately held duty return before identifying the Warden; a name match does not prove murder or complete the case.", "The custody name check was authorized against independent records. Identity may be disclosed only after the second-source match; culpability and the killing act remain separate questions."))
			else:
				choices.append(_six_character_choice("Keep the name sealed until a second independent source is available", stage, "defer_name_until_corroborated", "Master Odran Voss and the concealed custody witness", "Preserve the existing fragments and seek an independent duty return; do not disclose a name or convert a single signature into a verdict.", "Odran deferred identification because the two-source threshold is not met. The Warden remains unnamed in the campaign record."))
			choices.append(_six_character_choice("Leave Halvar's independent hunt under its existing limits", stage, "allow_halvar_independent_hunt", "Halvar Garamov and the fifteen Unpardoned", "Do not send a false location or use the band as bait; preserve the border oath and keep witness capture separate from an execution order.", "Halvar's independent hunt remains his own decision. No target location, border crossing or successful capture is invented."))
		3:
			title = "THE WINTER LEDGER · THE COLLATERAL NAME"
			subtitle = "Campaign Day %d · House Garamov · Corvin's private account" % cs.campaign_day
			var warden_line: String = "The Rimegard roster does not yet support a reliable personal identification; the witness remains referred to by office."
			if bool(cs.six_character_cycle.get("warden_identity_known", false)):
				warden_line = "A second-source match names the former custodian as Zarek Shivergaol. The match identifies the man, not the hand that killed Elira; Zarek's signature and testimony still require independent corroboration."
			body = "Lord Corvin Garamov receives no repayment demand, only a notice that his private account has been assigned from Factor Osvan Pell to Master Severic Nhal. The original family crisis that Eldar helped him survive at twenty-two remains private; do not invent its nature, parentage or a new succession claim. Corvin is behind Serella in the registered line, not a rival heir by default. The creditors offer manageable extensions and recognition, hoping his wounded pride will make a family obligation look like a negotiable instrument. "+warden_line+" Eldar's old sacrifice cannot be repaid by another gift and cannot be turned into a claim against the Dynastic Register. Choose whether to expose the account, examine its provenance or make Corvin responsible for his own terms."
			choices = [
				_six_character_choice("Request independent authentication of the assigned creditor account", stage, "audit_creditor_claims", "Corvin Garamov, Factor Osvan Pell and Master Severic Nhal", "Compare the original notes, assignment chain, dates and notices through separate custodians; invent no principal, maturity or collateral not present in the documents.", "Corvin's creditor claims were referred for independent authentication. No debt amount, treason finding or succession change was entered."),
				_six_character_choice("Disclose the household exposure confidentially to the family register", stage, "disclose_household_exposure", "Corvin Garamov and Serella Garamov's register office", "Record only the verified assignment and conflict of interest; keep the private age-twenty-two crisis private unless Corvin chooses to disclose it.", "Corvin's verified creditor exposure was referred for confidential dynastic recording. His place in the registered succession line is unchanged."),
				_six_character_choice("Let Corvin negotiate and repay from his own household account", stage, "negotiate_personal_repayment", "Corvin Garamov and his lawful creditor", "Require written terms, a clear release and no claim on House assets or the succession register; no repayment is presumed without a funded instruction.", "Corvin was left responsible for negotiating his own documented obligation. No treasury debit or family guarantee was created.")
			]
		4:
			title = "THE WINTER LEDGER · THE BUCKLES ON THE CAIRN"
			subtitle = "Campaign Day %d · Crowglass Forest · Torren Reed" % cs.campaign_day
			body = "Torren Reed finds rusted patrol buckles stacked beside a boundary cairn. They were removed deliberately, but the buckles alone do not establish death, desertion or treason. Crowglass has two overlapping maps: the Domain's formal tariff and patrol survey, and older forestry, charcoal, salt and winter-access practices known to local households. Some blazes are illegal diversions tied to Factor Renna Vey's paymasters and Kharven Sorn's guides; others may mark lawful or tolerated access. Torren commands field reconnaissance, not Odran's political-source network. A patrol report is limited by fog, time and line of sight. Choose how to separate false markers, local necessity and paid sabotage without inventing a new road or adding scouts."
			choices = [
				_six_character_choice("Survey the blazes and cairn with a second independent patrol", stage, "survey_forest_blazes", "Torren Reed and the existing scout roster", "Record dated bearings, cut marks, weather and repeat observations; do not infer a route or casualty from a buckle alone.", "A paired Crowglass marker survey was ordered using existing scout billets. No route or patrol outcome is presumed."),
				_six_character_choice("Hear local timber and salt users before closing the track", stage, "hear_local_route_claims", "Torren Reed and the affected Crowglass households", "Record attributed claims, lawful rights and tariff evasion separately; do not promise immunity or legalize an unlicensed crossing by conversation.", "Local Crowglass route claims were referred for review. The patrol will distinguish winter necessity from paid diversion."),
				_six_character_choice("Enforce the existing tariff while preserving lawful winter access", stage, "enforce_tariffs_with_safe_access", "Torren Reed and the Frostgate Exchange Yard officers", "Apply existing toll rules consistently, mark verified customary access for legal review and do not create a new route or fee exemption.", "Existing frontier tariffs remain in force while lawful access claims are separately recorded. No boundary, road or garrison changed.")
			]
		5:
			title = "THE WINTER LEDGER · SEVEN LENGTHS"
			subtitle = "Campaign Day %d · Thornhall · Sela Fen" % cs.campaign_day
			body = "Sela Fen opens the linen chest and finds seven clean lengths. Two wounded patients from opposing houses need attention; their rank and feud do not change the severity of their injuries. Clean bandages are not the whole stock: used linen must be collected, washed, boiled, dried and inspected, consuming water, fuel, time and hands. Winter delays drying. Maelin Thornhart needs a record that does not turn treatment into a feud verdict; Garran Veld wants the wounded protected without pretending blood-feud obligations vanish; Aurelian IX can offer sanctuary support that also carries separate ecclesiastical interests. Sela cannot cure every patient or create supplies. Choose the medical protocol that can be maintained after the first tent is cleared."
			choices = [
				_six_character_choice("Keep triage impartial and separate medical notes from blame", stage, "protect_neutral_triage", "Sela Fen and the Thornwald field hospital", "Record injury, treatment, material use and transfer condition; do not disclose a patient's identity beyond lawful need or write a medical opinion as a verdict.", "Sela's impartial triage and restricted medical-record protocol was requested. No patient is declared saved by the order."),
				_six_character_choice("Restore the linen cycle before accepting more patients", stage, "restore_linen_cycle", "Sela Fen, the Thornhall laundry stewards and the hospital quartermaster", "Count clean, used, washing, boiling and drying stock separately; secure water, fuel and labor through existing stores without inventing a new medical stockpile.", "The linen-cycle audit was ordered. Clean lengths remain finite and no medical inventory was created."),
				_six_character_choice("Publish the shortage to Maelin, Garran and the Church separately", stage, "publish_medical_shortage", "Empress Maelin, Garran Veld and Pontiff-King Aurelian IX", "Send each authority the same verified shortage figures but ask each to answer only within its jurisdiction; no joint sanctuary, treatment order or feud settlement is presumed.", "Sela's verified medical shortage was reported to the three authorities separately. Their jurisdictions and the patients' outcomes remain distinct.")
			]
		_:
			return {}
	return {"id": "six_character_cycle_%02d" % stage, "title": title, "subtitle": subtitle, "body": body, "choices": choices}

static func _can_resolve_six_character_cycle_choice(cs: Node, choice: Dictionary) -> bool:
	var stage: int = int(choice.get("six_character_cycle_stage", -1))
	var choice_id: String = str(choice.get("six_character_cycle_choice", ""))
	if stage < 0 or stage >= SIX_CHARACTER_CYCLE_STAGE_COUNT:
		return false
	if stage != int(cs.six_character_cycle.get("stage", 0)) or stage != int(cs.six_character_cycle.get("pending_stage", -1)):
		return false
	if not (SIX_CHARACTER_CYCLE_CHOICE_IDS[stage] as Array).has(choice_id):
		return false
	if stage == 2 and choice_id == "verify_custody_name" and int(cs.halvar_reckoning.get("evidence_fragments", 0)) < 2:
		return false
	var permitted: Array[String] = ["label", "six_character_cycle_stage", "six_character_cycle_choice", "six_character_cycle_counterparty", "six_character_cycle_obligation", "note"]
	for key_v: Variant in choice.keys():
		if not permitted.has(str(key_v)):
			return false
	return not str(choice.get("six_character_cycle_counterparty", "")).strip_edges().is_empty() and not str(choice.get("six_character_cycle_obligation", "")).strip_edges().is_empty()

static func _resolve_six_character_cycle_choice(cs: Node, choice: Dictionary) -> void:
	var stage: int = int(choice.get("six_character_cycle_stage", -1))
	var choice_id: String = str(choice.get("six_character_cycle_choice", ""))
	var history: Array = cs.six_character_cycle.get("choice_history", []) as Array
	history.append({"stage": stage, "day": cs.campaign_day, "choice_id": choice_id})
	cs.six_character_cycle["choice_history"] = history.slice(maxi(0, history.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), history.size())
	var obligations: Array = cs.six_character_cycle.get("obligation_ledger", []) as Array
	obligations.append({"day": cs.campaign_day, "counterparty": str(choice.get("six_character_cycle_counterparty", "")).strip_edges(), "obligation": str(choice.get("six_character_cycle_obligation", "")).strip_edges()})
	cs.six_character_cycle["obligation_ledger"] = obligations.slice(maxi(0, obligations.size() - SIX_CHARACTER_CYCLE_STAGE_COUNT), obligations.size())
	if stage == 2 and choice_id == "verify_custody_name":
		cs.six_character_cycle["warden_identity_known"] = true
	var status_by_stage: Array[String] = [
		"seraphine_audit_recorded", "amara_grain_register_recorded", "warden_process_recorded",
		"corvin_account_recorded", "torren_frontier_recorded", "sela_medical_protocol_recorded"
	]
	cs.six_character_cycle["status"] = status_by_stage[stage]
	cs.six_character_cycle["stage"] = stage + 1
	cs.six_character_cycle["pending_stage"] = -1
	cs.six_character_cycle["last_resolved_day"] = cs.campaign_day
	cs.six_character_cycle["next_offer_day"] = cs.campaign_day + SIX_CHARACTER_CYCLE_INTERVAL_DAYS if stage < SIX_CHARACTER_CYCLE_STAGE_COUNT - 1 else cs.campaign_day + 1
	if stage == SIX_CHARACTER_CYCLE_STAGE_COUNT - 1:
		cs.six_character_cycle["status"] = "complete"
	var chronicle_line: String = str(choice.get("note", "The Winter Ledger decision was recorded."))
	if stage == 2 and choice_id == "verify_custody_name":
		chronicle_line += " A second-source roster match identifies Zarek Shivergaol; the match does not prove that he killed Elira or establish the whole custody chain."
	cs.add_chronicle(chronicle_line)

static func _six_character_cycle_parley_reply(cs: Node, char_id: String) -> String:
	match char_id:
		"seraphine_ashford":
			return "Seraphine sets one frosted bridle beside the readiness sheet. \"A mount on a list is not a mount fit for the pass. Roderic commands the arm, Aldwin assigns the field, and I will answer for the company actually given to me.\""
		"amara_garam":
			return "Amara turns the ledger so the column headings face you. \"Stored is not pledged; pledged is not deliverable; deliverable is not yet in a district's hands. I will not call a full granary a full winter.\""
		"odran_voss":
			if bool(cs.six_character_cycle.get("warden_identity_known", false)):
				return "Odran keeps the source register closed. \"The independent return supports the name Zarek Shivergaol. It does not tell us who struck the fatal blow. I need the living man's own account and corroboration before I ask a court to decide anything.\""
			return "Odran keeps the witness's location outside the open report. \"A name without a second source is a risk to a living man, not a finding. Keep the Warden alive; do not turn a rumor into an order.\""
		"zarek_shivergaol":
			if not bool(cs.six_character_cycle.get("warden_identity_known", false)):
				return "The former warden refuses to confirm his identity while the custody chain remains unverified."
			return "Zarek looks at the old transfer entry. \"I signed what I knew was irregular. I will not tell you I saw what I did not see. Ask me about the order, the register and my own hand. Do not ask me to invent the killing.\""
		"corvin_garamov":
			return "Corvin folds the creditor notice along its original crease. \"I do not need Eldar to pay it. I need the account examined without strangers deciding what his sacrifice meant to me.\""
		"torren_reed":
			return "Torren lays the buckle beside the cairn sketch. \"The men removed their insignia. That is an act. It is not yet a casualty list, a confession or a map.\""
		"sela_fen":
			return "Sela counts the clean lengths again. \"I can tell you what a wound needs and what the tent has left. I cannot promise the patient will live because a lord prefers the report.\""
		_:
			return "The matter remains open to the evidence and obligations recorded in the Winter Ledger."

static func _six_character_choice(label: String, stage: int, choice_id: String, counterparty: String, obligation: String, note: String) -> Dictionary:
	return {
		"label": label,
		"six_character_cycle_stage": stage,
		"six_character_cycle_choice": choice_id,
		"six_character_cycle_counterparty": counterparty,
		"six_character_cycle_obligation": obligation,
		"note": note
	}

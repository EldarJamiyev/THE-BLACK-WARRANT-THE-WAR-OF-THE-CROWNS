extends RefCounted
## ParleyArchiveReplies — Pre-opening archive parley reply notes.

static func _custody_rivalry_parley_reply(character_id: String, question: String) -> String:
	if character_id == "kerran_vale":
		if question.contains("field names") or question.contains("elira"):
			return "The Field Names fragment may be examined for its surviving entries, material condition and comparison with independent records. Its missing pages cannot be reconstructed by confidence, and a custody gap is not proof that the contents are false."
		if question.contains("compact") or question.contains("erased clause"):
			return "Scraping shows that writing was removed; it does not restore every missing word or establish which version was sealed. I can record the copy, the physical marks and the handovers actually observed. I will not certify the interval no witness saw."
		if question.contains("succession") or question.contains("writ"):
			return "While King Aldric lives, a contingency writ is not an active succession claim. I can record its receipt, seal and observed custody. I cannot certify an earlier handover that nobody witnessed, and the gap is not proof of forgery or guilt."
		if question.contains("private copy"):
			return "A copy does not acquire an original's authority because it is useful. Bring the item through a recorded submission and I can state what is observable from that point. I will not claim an earlier custody history I did not witness."
		return "I will certify what I observed: the item received, its condition, the seal present and each handover witnessed. The unobserved interval stays unobserved. I record it in the unresolved-custody schedule within my existing docket; it is not proof of forgery, treason or guilt."
	if character_id == "odran_voss":
		if question.contains("field names") or question.contains("elira"):
			return "The Field Names fragment is incomplete. I can explain what the surviving entries record and what they do not establish. I will not identify the human source or reconstruct a route from details that could expose that person; independent corroboration remains necessary."
		if question.contains("compact") or question.contains("erased clause"):
			return "The scraped Compact clause can be compared by its surviving text, material, folds, ruling and copies. A transcript may preserve a genuine phrase without proving which wording was sealed. Repeating one account through another copy does not create corroboration."
		if question.contains("succession") or question.contains("writ"):
			return "Aldric still holds the throne in the period you are asking about. These are dormant contingency papers, not an active succession case. I can assess provenance and source reliability; I cannot give a court's legal ruling or expose a protected source."
		return "I protect sources from unnecessary exposure, not evidence from scrutiny. I separate what is known, inferred and unresolved. Serella has supported that boundary openly and helped make restricted comparison possible; her support does not turn an unobserved handover into a witnessed one."
	if question.contains("field names") or question.contains("elira"):
		return "My mother's Field Names Ledger survives only in fragments. I will help compare what falls within my lawful register remit, but I will not call an incomplete record a complete proof or ask Odran to expose a source merely to make the room more comfortable."
	if question.contains("compact") or question.contains("erased clause"):
		return "The Compact copy deserves examination, not reverence. I support Odran's refusal to expose a protected source, and I support Kerran's right to state exactly what he did not observe. Neither position makes the scraped wording complete."
	return "I support Odran openly. I have made clerical time and a restricted comparison room available through the offices responsible for them, and I have asked the proper security officers to assess any protection needed. I do not command their guards or authorize treasury spending. I will not enter an unverified claim in the Dynastic Register."

static func _iron_trinity_parley_reply(cs: Node, character_id: String) -> String:
	var response: String = str(cs.rivalry_state.get("response", ""))
	if character_id == "darius_varkhan":
		match response:
			"joint_inquiry":
				return "Darius studies the sealed road file: \"You have ordered the records preserved. Good. A review must answer a question, not become a permanent veto over every movement the Empire is required to make.\""
			"secure_frontier":
				return "Darius regards the watch report without surprise: \"You have strengthened your boundary. That is your right; it does not settle the authority required for a common road.\""
			"compact_refusal":
				return "Darius closes the copy of the Compact: \"You have refused both articles. The Empire will record the refusal and measure the next request against the same boundary.\""
		return "Darius keeps one hand on the movement schedule: \"The road still requires an answer. I will not call an unverified accusation evidence, nor call a closed route an open one.\""
	if response == "joint_inquiry":
		return "Roderic taps the sealed copy: \"A hearing is useful only if the centre answers the same questions as every local commander: who pays, who inspects, who may challenge the order and when the authority expires.\""
	if response == "secure_frontier":
		return "Roderic studies the watch rotation: \"A guarded road is harder to seize, but a line of sentries is not a settlement. The command question remains.\""
	if response == "compact_refusal":
		return "Roderic looks at the returned articles: \"You have made your refusal public. Now the Compact must show how it protects the people who still depend on that road.\""
	return "Roderic places the draft order flat: \"The road cannot be governed by two contradictory commands. Show me the authority, the funding and the expiry clause.\""

static func _odran_nhal_parley_reply(cs: Node) -> String:
	var response: String = str(cs.rivalry_state.get("odran_nhal_response", ""))
	match response:
		"sealed_audit":
			return "Odran keeps one finger on the sealed comparison: \"We paid to compare originals and custody, not to purchase a name. The reports may share an origin. Until an independent source is established, I will not call repetition corroboration.\""
		"court_review":
			return "Odran folds the referral copy along its old crease: \"The custody question belongs before the competent court. My office can preserve provenance and assess sources; it cannot turn an intelligence report into a judgment.\""
		"hold_provisional":
			return "Odran leaves the two reports separate: \"The warning remains provisional. Delay has a cost, but an accusation made from one voice repeated twice can cost an innocent person far more.\""
	return "Odran studies the damp edge of the carrier copy: \"Nhal and I have tested each other's methods for more than a decade. He divides obligations and information; I follow provenance until the separate records either meet or fail to meet. I have outmanoeuvred him in direct evidentiary contests, but a warning is not a verdict and I will not name a source without proof.\""

static func _black_stair_followup_parley_reply(char_id: String) -> String:
	match char_id:
		"corvin_garamov":
			return "Corvin keeps the two creditor files separate: \"Pell's paper must prove its own principal and terms. Nhal's assignment must prove its own chain. Do not place either beside my family history and call the arrangement settled.\""
		"tristan_valehart":
			return "Tristan leaves the unsaddled bridle on its peg: \"I taught Eldar to judge a seat and discipline a blade when he was young; I will still inspect hoof, shoe, feed and rest before I name a mount fit. Harlan's Banner transport is not my private stable, and a list cannot make a tired animal sound.\""
		"isolde_fenwick":
			return "Isolde rinses her hands before answering: \"The Red Thaw camp fever taught me what careful observation can do; it did not teach me that every later fever is the same. My register is for the household. A case that needs the Banner infirmary goes to Elowen's established care. I can describe what I observed; I cannot promise the patient's course.\""
		"mathias_wrenford":
			return "Mathias closes the service roll without covering the correction: \"When Arveth II's governor fled, I kept the original service rolls rather than making the departures disappear. I can show the hours, the overlap and the missing entry. Garran decides the assignment. Ysabet decides the expenditure. My signature does neither.\""
		"seraphine_varkhan":
			return "Seraphine turns the map face down: \"A crown can demand an answer. It must still name the purse, the transport and the obligation that will wait while the answer is carried out.\""
		"nadir_varkhan":
			return "Nadir keeps the mandate beside the engineer's note: \"The order says open. It does not define whether the word means a courier, a pack train or a siege wagon. I will not pretend those loads are interchangeable.\""
		"orren_thornhart":
			return "Orren taps the muster roll once: \"A man cannot drive a cart and stand in the line at the same moment. Put the duty beside the name before you count him twice.\""
		"corin_avarenne":
			return "Corin studies the wet edge of the pass drawing: \"Drainage first. Then the retaining face, then the turning room. A road that survives one inspection may still fail under another season's water.\""
		"beatrice_fenwick":
			return "Beatrice sets the seating plan aside: \"Precedence is my office. I can identify the hours a request would consume; Garran must assign the work and Ysabet must approve its cost. Gratitude is not a wage.\""
		"ysoria_vale":
			return "Ysoria leaves one finger beside the altered phrase: \"The second copy says 'may enter'; the first says 'may request entry'. I can tell you what changed. I cannot make either sentence a writ.\""
		"nella_reed":
			return "Nella turns the glove so the split seam can be seen: \"This needs mending before the next cold ride. It tells me about this glove, not the whole store, and not a patient's wound.\""
		"rhela_taryn":
			return "Rhela keeps the landing petition open: \"A custom belongs to the people who can describe how they use it and to the authority that can hear them. Do not carry my Troutmarket mandate across a border and call it jurisdiction.\""
	return "The Black Stair reports must be read by their own source, location, date and authority. No character can make a physical limit disappear by naming it a political inconvenience."

static func _black_stair_rivalry_parley_reply(cs: Node, char_id: String) -> String:
	var stage: int = int(cs.black_stair_rivalry.get("stage", 0))
	var pending: int = int(cs.black_stair_rivalry.get("pending_stage", -1))
	var dialogue_stage: int = pending if pending >= 0 else stage - 1
	var mentor_disclosed: bool = bool(cs.black_stair_rivalry.get("mentor_disclosed", false))
	if dialogue_stage >= 6:
		return _black_stair_followup_parley_reply(char_id)
	if char_id == "mahir_qadren":
		match dialogue_stage:
			0:
				return "Mahir studies the Greybridge plan without looking up: \"The bridge's condition is a measurement. Its lawful use is a separate decision. I will not pretend one proves the other.\""
			1:
				return "Mahir turns the carrier schedule over: \"A charter can permit a journey. It cannot put grain in a cart or fodder in a stable. Count what has arrived, not what was promised.\""
			2:
				return "Mahir keeps the opening estimate beside the current tally: \"Sixteen weeks was a relation between a stock and an issue rate. It was never a guarantee that either would remain unchanged.\""
			3:
				return "Mahir marks the margin of the legal note: \"Veyne has learned to find the authority a clause does not grant. I would rather test the reasoning than attack the hand that taught it.\""
			4:
				return "Mahir leaves the district column visible: \"I have added the households, mills and carriers to the model. The figures are clearer. They have not told me which burden is just.\""
			5:
				return "Mahir closes the movement schedule: \"An unopened gate is not a defeated army. It is a decision whose cost has not disappeared.\""
		return "Mahir Qadren speaks without triumph: \"My calculations describe what an operation may achieve under stated conditions. They do not make those conditions permanent, or the people beneath them expendable.\""
	if mentor_disclosed and dialogue_stage >= 3:
		return "Lucien Veyne answers quietly: \"Vane Garamov taught me Compact jurisprudence, evidence standards and High Court procedure during the restoration. I have never claimed that his instruction gives me authority. It taught me to ask what the record actually permits.\""
	match dialogue_stage:
		0:
			return "Lucien places the bridge report beside the gate register: \"The structure may bear a load. The law may permit a crossing. Neither conclusion supplies the other.\""
		1:
			return "Lucien taps the separate manifests: \"A passenger, a cargo and an armed formation do not become the same thing because they share a road. Nor does a merchant's promise become received stock.\""
		2:
			return "Lucien checks the current granary tally: \"The opening sixteen-week forecast is not today's reserve. We must distinguish physical stock, earmarked obligations, issue and delivery.\""
		3:
			return "Lucien closes the private note: \"A useful lesson does not become public authority because an opponent recognises its quality. Judge the argument; do not turn a private history into leverage.\""
		4:
			return "Lucien sets the civilian-cost account beside Mahir's model: \"His arithmetic may be sound. The question is whether the people carrying its cost were allowed to appear in the calculation.\""
		5:
			return "Lucien rests a finger on the draft writ: \"The gate may be opened under a named, expiring permission. That is not an invitation to an army, nor a permanent right.\""
	return "Lucien Veyne keeps the private note closed: \"We can discuss the strategy and its costs. My private history is not a public premise.\""

static func _eighth_measure_parley_reply(cs: Node, char_id: String) -> String:
	var status: String = str(cs.eighth_measure.get("status", "not_started"))
	var released: int = int(cs.eighth_measure.get("released_tonnes", 0))
	if char_id == "aliya_jamiyeva":
		match status:
			"recipient_acknowledged":
				return "Aliya closes the civil return: \"The signed acknowledgement covers the single %d-tonne release. It does not tell me that every household's winter need is met, and I will not pretend otherwise.\"" % released
			"dispatched_unverified", "suspended_pending_receipt":
				return "Aliya keeps the next warrant unsigned: \"The %d tonnes left the shared reserve under a capped civil order. Until the recipient's acknowledgement returns, there will be no second release against the same account.\"" % released
			"counted_no_release", "recount_ordered":
				return "Aliya sets the petition beside the count: \"We know what was measured at the store. We do not yet know what reached the households. Those are different questions, and both matter.\""
			"held_pending_source", "source_review_requested":
				return "Aliya leaves the petition open: \"No grain was issued and no need was dismissed. I asked for the original period and receiving record because a civil promise must be deliverable.\""
		return "Aliya rests her hand on the provision docket: \"A reserve total is not a household's remaining days. I can issue a bounded civil warrant; I cannot turn a forecast or a dispatch copy into a receipt.\""
	if char_id == "serella_garamov":
		match status:
			"recipient_acknowledged":
				return "Serella places the signed copy beside the original docket: \"The recipient acknowledged the one %d-tonne load. I have entered that receipt and no wider conclusion. A household's full winter need remains a civil question, not an archival inference.\"" % released
			"dispatched_unverified", "suspended_pending_receipt":
				return "Serella keeps the line open: \"The record proves that %d tonnes were dispatched. It does not yet prove delivery. I can preserve the distinction without judging Aliya's decision to issue the warrant.\"" % released
			"counted_no_release", "recount_ordered":
				return "Serella turns the witnessed tally toward you: \"The count is evidence of what stood in the store at inspection. It cannot speak for the receiving table or for the cause of an earlier variance.\""
			"held_pending_source", "source_review_requested":
				return "Serella leaves the register unclosed: \"The source is still missing. I will preserve the provisional entry, not fill its blank with suspicion or a convenient explanation.\""
	return "Serella closes the Dynastic Register: \"The record will say exactly what was received, counted, dispatched and acknowledged. None of those verbs will be substituted for another.\""

static func _sanctuary_cold_war_parley_reply(cs: Node, char_id: String) -> String:
	var opening: String = str(cs.sanctuary_cold_war.get("opening_choice", ""))
	var intervention: String = str(cs.sanctuary_cold_war.get("intervention_choice", ""))
	var final_choice: String = str(cs.sanctuary_cold_war.get("final_choice", ""))
	var status: String = str(cs.sanctuary_cold_war.get("status", "not_started"))
	if char_id == "aurelian_ix":
		var sanctuary_line: String = "Aurelian keeps his answer measured: \"A sanctuary claim must rest on the room's actual charter. Shelter does not make a damaged document true, and a Court notice does not by itself confer a right to seize a guest.\""
		match opening:
			"offer_voluntary_deposition":
				sanctuary_line = "Aurelian answers the proposed voluntary deposition without surrendering the sanctuary claim: \"A guest may speak freely if he chooses. A deposition offered without compulsion is not a surrender of ecclesiastical protection.\""
			"request_sanctuary_charter":
				sanctuary_line = "Aurelian's reply is exact: \"The Church's charter and the custodian's terms will be stated in their own words. Do not mistake a request for the record as proof that the claimant is guilty.\""
			"refer_to_independent_bench":
				sanctuary_line = "Aurelian accepts the distinction between the Court's jurisdictions: \"An independent bench may determine the reach of its own writ. It cannot decide what the Church believes, and the Church cannot dictate its finding.\""
		if intervention == "affirm_judicial_independence" and final_choice.is_empty():
			return sanctuary_line + " He adds, still cold: \"The sovereign has rightly refused to direct his Justiciar. That does not make Halric's question less painful to hear.\""
		if intervention == "acknowledge_aurelian_grief" and final_choice.is_empty():
			return sanctuary_line + " Aurelian acknowledges the courtesy but does not soften the point: \"Your note recognised my hurt. It did not answer the question, and I did not ask you to make Halric recant.\""
		if intervention == "leave_private_exchange_untouched" and final_choice.is_empty():
			return sanctuary_line + " Aurelian keeps to formal address: \"The private exchange remains unanswered by your office. I will not turn that silence into a vote or a threat.\""
		if final_choice == "maintain_formal_distance":
			return "Aurelian continues to answer official Church correspondence: \"The sanctuary question must be decided on its own authority. My personal disagreement with the First Justiciar is not a warrant against his Court.\""
		if final_choice == "courtesy_without_retraction":
			return "Aurelian receives the courtesy but remains wounded: \"A civil word is not a retraction. I remain a man of faith, and Halric remains a man with a question. We are not reconciled by good manners.\""
		if final_choice == "invite_conditional_audience":
			return "Aurelian has received the conditional invitation: \"I will consider an audience if our duties and journeys bring us to the same neutral place. I will not promise travel, a meeting or forgiveness by letter.\""
		return sanctuary_line + " Aurelian's anger is sincere, but he does not claim that a divine sign has answered anyone."
	var court_line: String = "Halric keeps the questions separate: \"The claimant's protection, the document's provenance, the Court's jurisdiction and any eventual remedy are four different matters. None proves the others.\""
	match opening:
		"offer_voluntary_deposition":
			court_line = "Halric accepts the limit of a voluntary process: \"The witness may refuse. I asked that testimony be preserved, not that a sanctuary door be broken.\""
		"request_sanctuary_charter":
			court_line = "Halric waits for the written terms: \"The charter may define protection. It cannot authenticate the Field Names fragment or establish the truth of the names within it.\""
		"refer_to_independent_bench":
			court_line = "Halric confirms the boundary: \"I will not decide a challenge to my own notice. The competent bench must establish jurisdiction before the Court claims any remedy.\""
	if intervention == "affirm_judicial_independence" and final_choice.is_empty():
		return court_line + " He remains exact: \"The sovereign did not direct my office. That is as it should be. My doubt is not a judicial finding, and my question is not evidence.\""
	if intervention == "acknowledge_aurelian_grief" and final_choice.is_empty():
		return court_line + " Halric does not retract the question: \"I can recognise that he was hurt without pretending I have found an answer. His anger is not proof that I meant to insult the dead.\""
	if intervention == "leave_private_exchange_untouched" and final_choice.is_empty():
		return court_line + " Halric keeps the exchange private: \"The sovereign did not make my question a matter of policy. I will not make it one either.\""
	if final_choice == "maintain_formal_distance":
		return "Halric continues to address Lumenhold through formal channels: \"Aurelian's faith is his own. The Court must still examine only what falls within its jurisdiction and what the evidence can support.\""
	if final_choice == "courtesy_without_retraction":
		return "Halric accepts the courtesy but not a required confession: \"I can be civil without withdrawing an honest question. I will not use it to decide the claimant's case.\""
	if final_choice == "invite_conditional_audience":
		return "Halric will consider a neutral audience only if the invitation is accepted and the journeys actually meet: \"A conversation is not a hearing, and neither is a promise of agreement.\""
	if status == "personal_cold_war":
		return "Halric's answer remains spare: \"I did not say their prayers were foolish. I asked where He was. I did not claim to know.\""
	return court_line + " He does not convert private doubt into an accusation, a verdict or a campaign against the Church."

static func _valedorn_rivalry_parley_reply(cs: Node, char_id: String) -> String:
	var stage: int = int(cs.valedorn_rivalry.get("stage", 0))
	var pending: int = int(cs.valedorn_rivalry.get("pending_stage", -1))
	var dialogue_stage: int = pending if pending >= 0 else stage - 1
	if char_id == "isolde_valemont":
		match dialogue_stage:
			0:
				return "Queen Isolde keeps the toll receipt beside the maintenance roll: \"A right to collect is not proof that the road was maintained. I will not call a liability settled until the two accounts can be read together.\""
			1:
				return "Queen Isolde turns the revised market measure over in her hand: \"The standard may be sound and the notice still have failed. A correct conversion does not repay a merchant who was given the terms too late.\""
			2:
				return "Queen Isolde closes the payroll file: \"A sworn household total is not a muster in the field. A disputed receipt is not mutiny, and a verified claim is not yet a payment.\""
			3:
				return "Queen Isolde leaves the widow's petition open on the table: \"Her dower is not an Elector's pledge. The court must hear her as a rights-holder, not as a useful name in somebody else's argument.\""
			4:
				return "Queen Isolde marks five separate headings in the archive schedule: \"Custody, collation, authentication, legal effect and Recognition are not the same finding. Four of seven Electors are still required.\""
		return "Queen Isolde speaks with the measured restraint of an incumbent: \"The palace can keep its offices working. That does not make every royal record complete, or every constitutional question settled. Four of seven Electors are required for Recognition; the elder-line charter remains unresolved until the evidence and law are examined.\""
	if char_id == "maerwynn_solmere":
		match dialogue_stage:
			0:
				return "Lady Maerwynn Solmere studies the old grant without touching its seal: \"A claim is not strengthened by asking people to accept a paper they have not examined. Read the right beside the duty that accompanied it.\""
			1:
				return "Lady Maerwynn lays a conversion table beside an older contract: \"A measure written in a chamber does not tell a merchant what he will receive at the stall. Publish the terms before demanding obedience to them.\""
			2:
				return "Lady Maerwynn closes the pay book: \"My sworn total is not a parade-ground muster. Do not turn a disputed receipt into an accusation against men whose service you have not counted.\""
			3:
				return "Lady Maerwynn sets the creditor's offer aside: \"The widow's property is not an Elector's coin. She will speak for herself, whether her answer pleases the Crown or my House.\""
			4:
				return "Lady Maerwynn asks for the custody schedule: \"Three records are not three witnesses. Name the custodian of each, compare the language and return the originals before anyone announces a conclusion.\""
		return "Lady Maerwynn Solmere holds her copy by its unmarked edge: \"The elder-line claim must be examined, not dismissed and not declared proven for my convenience. Four of seven votes are required. I intend to make my case before them.\""
	return ""

static func _four_ledgers_parley_reply(cs: Node, char_id: String) -> String:
	var stage: int = int(cs.four_ledgers_state.get("stage", 0))
	var flow: int = int(cs.four_ledgers_state.get("route_flow", 35))
	var status: String = str(cs.four_ledgers_state.get("status", "manifest_disputed")).replace("_", " ")
	match char_id:
		"hakon_strom":
			if stage <= 1:
				return "High Admiral Hakon Strom keeps one finger on the harbour chart: \"A sea closed by every petty ruler is a sea owned by the strongest blockade. One certificate, one inspection standard, one authority that can enforce passage. Call it monopoly if you please; I call it the end of arbitrary closure.\""
			return "Hakon studies the recorded corridor flow (%d/100): \"A charter that cannot be enforced is a request. I will accept limits on Skeld's certificate only if no sovereign can close a route by whim.\"" % flow
		"elsbeth_goldmere":
			if stage <= 1:
				return "Countess Elsbeth of Goldmere checks the receiving weight against the warrant: \"A harvest forecast is not a store, and a seal is not a delivery. Skeld will not dictate where my grain may be sold while its admiral claims every waterway.\""
			return "Elsbeth closes the Goldmere writ book: \"The armistice ended the battle orders, not the claims. The current cargo is %s; no one will enter the Domain on the strength of a grain contract.\"" % status
		"ysra_hald":
			return "Sea-Empress Ysra Hald lays the pilot's original sounding beside the Admiralty chart: \"A raised boom can close a harbour. It cannot make a channel deep enough for a damaged hull, nor turn an unverified chart into a safe passage.\""
		"talia_ordel":
			return "Empress Talia Ordel taps the gauge column: \"A barge's declared draft, the river reading and the receiving weight are separate measures. The River Ledger will not certify a cargo merely because the toll was paid.\""
		"mina_pell":
			return "Mina Pell keeps the corrected manifest beside the original: \"I can show which copy changed. I cannot make a captain's receipt appear or certify cargo that has not been weighed.\""
		"verena_bargewell":
			return "Guildmistress Verena Bargewell turns the insurance clause toward you: \"A general-average claim is a claim to be examined, not a purse that opens itself. Name the sacrifice, the order and the receipt.\""
		"jorin_vass":
			return "River Marshal Jorin Vass points to the gauge mark: \"If the tide, draft and release hour do not agree, the barge waits. Delay costs money; a broken hull costs more.\""
	return "The four ledgers remain separate until their records can be reconciled."

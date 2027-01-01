class_name GaramovFamilyCampaign
extends RefCounted
## Player-led House Garamov family campaign; these are post-opening choices, not fixed pre-Day-1 history.
const FIRST_OFFER_DAY: int = 30
const INTERVAL_DAYS: int = 7
const LAST_STAGE: int = 6

static func default_state() -> Dictionary:
	return {"stage":0,"pending_stage":-1,"next_offer_day":FIRST_OFFER_DAY,"last_offer_day":0,"last_resolved_day":0,"choice_history":[]}

static func sanitize_state(raw: Variant) -> Dictionary:
	var clean: Dictionary = default_state()
	if not raw is Dictionary:
		return clean
	var src: Dictionary = raw as Dictionary
	clean["stage"] = clampi(int(src.get("stage",0)),0,LAST_STAGE)
	clean["pending_stage"] = clampi(int(src.get("pending_stage",-1)),-1,LAST_STAGE-1)
	if int(clean["pending_stage"]) != int(clean["stage"]):
		clean["pending_stage"] = -1
	clean["next_offer_day"] = 0 if int(clean["stage"]) >= LAST_STAGE else maxi(FIRST_OFFER_DAY,int(src.get("next_offer_day",FIRST_OFFER_DAY)))
	clean["last_offer_day"] = maxi(0,int(src.get("last_offer_day",0)))
	clean["last_resolved_day"] = maxi(0,int(src.get("last_resolved_day",0)))
	var history: Array[String] = []
	for item: Variant in src.get("choice_history",[]) as Array:
		var value: String = str(item).strip_edges()
		if not value.is_empty(): history.append(value)
	if history.size() > LAST_STAGE: history = history.slice(history.size()-LAST_STAGE)
	clean["choice_history"] = history
	return clean

static func offer_next_dispatch(cs: Node) -> void:
	var state: Dictionary = cs.garamov_family_campaign as Dictionary
	if int(state.get("stage",0)) >= LAST_STAGE or int(state.get("pending_stage",-1)) >= 0:
		return
	if int(cs.campaign_day) < int(state.get("next_offer_day",FIRST_OFFER_DAY)):
		return
	var stage: int = int(state.get("stage",0))
	var payload: Dictionary = _build_dispatch(stage,int(cs.campaign_day))
	if payload.is_empty(): return
	state["pending_stage"] = stage
	state["last_offer_day"] = int(cs.campaign_day)
	cs.speed = 0
	cs.dispatch_offered.emit(payload)

static func can_resolve_choice(cs: Node, choice: Dictionary) -> bool:
	var state: Dictionary = cs.garamov_family_campaign as Dictionary
	var stage: int = int(choice.get("garamov_family_stage",-1))
	if stage < 0 or stage >= LAST_STAGE or stage != int(state.get("stage",0)) or stage != int(state.get("pending_stage",-1)):
		return false
	return not _choice_effects(stage,str(choice.get("garamov_family_choice",""))).is_empty()

static func resolve_choice(cs: Node, choice: Dictionary) -> void:
	if not can_resolve_choice(cs,choice): return
	var stage: int = int(choice["garamov_family_stage"])
	var choice_id: String = str(choice["garamov_family_choice"])
	var effects: Dictionary = _choice_effects(stage,choice_id)
	cs.treasury_sm = maxi(0,int(cs.treasury_sm)+int(effects.get("sm",0)))
	cs.winter_grain_t = maxi(0,int(cs.winter_grain_t)+int(effects.get("grain",0)))
	cs.watch_station_readiness = clampi(int(cs.watch_station_readiness)+int(effects.get("readiness",0)),0,100)
	cs.strategy_engine.watch_station_readiness = cs.watch_station_readiness
	var trust: Dictionary = effects.get("trust",{}) as Dictionary
	for cid: Variant in trust.keys():
		cs.adjust_character_trust(str(cid),int(trust[cid]),"House Garamov family campaign: %s." % choice_id.replace("_"," "))
	var state: Dictionary = cs.garamov_family_campaign as Dictionary
	var history: Array = state.get("choice_history",[]) as Array
	history.append("Day %d · %s" % [cs.campaign_day,choice_id])
	state["choice_history"] = history
	state["stage"] = stage+1
	state["pending_stage"] = -1
	state["last_resolved_day"] = int(cs.campaign_day)
	state["next_offer_day"] = 0 if stage+1 >= LAST_STAGE else int(cs.campaign_day)+INTERVAL_DAYS
	cs.add_chronicle(str(effects.get("note","A House Garamov family decision was recorded.")))
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()

static func _build_dispatch(stage: int, day: int) -> Dictionary:
	var sub: String = "Campaign Day %d · House Garamov · Player-directed family council" % day
	match stage:
		0:
			return {"id":"garamov_iron_abacus","title":"THE IRON ABACUS","subtitle":sub,"body":"Gunay presents a winter-readiness model that consolidates reserve movements and improves response time. The arithmetic is consistent, but it concentrates risk on households unable to move quickly. Banu objects to the evacuation assumptions; Gunay insists the alternative is to lose time. No order has been issued. The model is a proposal, not a command.","choices":[{"label":"Pilot one sector with a public review","garamov_family_stage":0,"garamov_family_choice":"pilot_with_review"},{"label":"Apply the full plan under House oversight","garamov_family_stage":0,"garamov_family_choice":"full_plan"},{"label":"Commission a counter-study before acting","garamov_family_stage":0,"garamov_family_choice":"counter_study"}]}
		1:
			return {"id":"garamov_closed_gate","title":"THE CLOSED GATE","subtitle":sub,"body":"Damir finds a discrepancy between a gate register and night deliveries. Rashad says an informal route carried urgent stores when the official passage was delayed. The records establish a gap; they do not establish theft or guilt. Closing the route may reduce exposure while blocking people who rely on it.","choices":[{"label":"Open a sealed, independent inquiry","garamov_family_stage":1,"garamov_family_choice":"sealed_inquiry"},{"label":"Register the route under witnessed terms","garamov_family_stage":1,"garamov_family_choice":"register_route"},{"label":"Close the route pending inspection","garamov_family_stage":1,"garamov_family_choice":"close_route"}]}
		2:
			return {"id":"garamov_silver_winter","title":"THE SILVER WINTER","subtitle":sub,"body":"Zarifa brings a profitable grain contract whose delivery window conflicts with Nargiz's estimate of household need. The supplier can prove a cargo exists, but the price rises if the House reserves the whole load. No grain is added until a choice authorizes a witnessed purchase and receipt.","choices":[{"label":"Purchase cargo and earmark a household reserve","garamov_family_stage":2,"garamov_family_choice":"buy_and_earmark"},{"label":"Prioritize a smaller relief purchase","garamov_family_stage":2,"garamov_family_choice":"relief_first"},{"label":"Reject the terms and seek another supplier","garamov_family_stage":2,"garamov_family_choice":"reject_terms"}]}
		3:
			return {"id":"garamov_untouched_cup","title":"THE CUP LEFT UNTOUCHED","subtitle":sub,"body":"Shabnam notices that a medicine consignment's seal differs from the receiving copy. The cup remains untouched and the batch has not been administered. The discrepancy warrants care but proves neither poisoning nor an intended victim. Shabnam asks for samples and custody records; Nargiz asks whether the stock can be replaced. Mistress Elowen retains clinical authority.","choices":[{"label":"Preserve the seal, samples and custody chain","garamov_family_stage":3,"garamov_family_choice":"preserve_chain"},{"label":"Quarantine the batch and procure verified replacement","garamov_family_stage":3,"garamov_family_choice":"quarantine_replace"},{"label":"Issue a limited warning while facts are checked","garamov_family_stage":3,"garamov_family_choice":"limited_warning"}]}
		4:
			return {"id":"garamov_northern_wind","title":"THE NORTHERN WIND RETURNS","subtitle":sub,"body":"Farid returns from Valedorn with a foreign merchant house's invitation and a proposed maritime convoy arrangement. He has opened access, not negotiated a treaty. Zarifa finds the credit terms plausible but incomplete; Serella asks for authenticated guarantees. Eveline Rosenthal retains the principal envoy role.","choices":[{"label":"Negotiate witnessed terms through the principal envoy","garamov_family_stage":4,"garamov_family_choice":"negotiate_terms"},{"label":"Send a conditional counteroffer","garamov_family_stage":4,"garamov_family_choice":"counteroffer"},{"label":"Decline until guarantees are authenticated","garamov_family_stage":4,"garamov_family_choice":"decline"}]}
		5:
			return {"id":"garamov_thirty_one_watches","title":"THE THIRTY-ONE WATCHES","subtitle":sub,"body":"Banu and Gamar report exposed shelter approaches and a route whose condition no longer matches the last survey. Their findings do not prove a garrison failure or displace Damir's remit. Choose whether to repair access, prioritize readiness or commission an independent audit. No troops or watch stations are created.","choices":[{"label":"Repair shelter approaches and safe access","garamov_family_stage":5,"garamov_family_choice":"repair_shelters"},{"label":"Prioritize readiness on exposed approaches","garamov_family_stage":5,"garamov_family_choice":"prioritize_readiness"},{"label":"Commission a witnessed route and records audit","garamov_family_stage":5,"garamov_family_choice":"route_audit"}]}
	return {}

static func _choice_effects(stage: int, id: String) -> Dictionary:
	match stage:
		0:
			match id:
				"pilot_with_review": return {"sm":-350,"readiness":2,"trust":{"gunay_garamov":2,"banu_garamov":1},"note":"Gunay's winter model was piloted in one sector under public review; the rest of the Domain remains outside the trial."}
				"full_plan": return {"sm":-850,"readiness":4,"trust":{"gunay_garamov":2,"banu_garamov":-2},"note":"The House authorized Gunay's full winter plan under oversight; its concentration of household risk remains recorded."}
				"counter_study": return {"sm":-120,"trust":{"gunay_garamov":1,"banu_garamov":2},"note":"A counter-study was commissioned before the winter model could alter household movement."}
		1:
			match id:
				"sealed_inquiry": return {"sm":-120,"readiness":2,"trust":{"damir_garamov":2,"rashad_garamov":1},"note":"A sealed independent inquiry was opened into the gate-register discrepancy; no guilt finding was entered."}
				"register_route": return {"sm":-60,"trust":{"damir_garamov":-1,"rashad_garamov":3},"note":"The informal delivery route was brought into a witnessed temporary register, subject to lawful review."}
				"close_route": return {"readiness":1,"trust":{"damir_garamov":1,"rashad_garamov":-2},"note":"The disputed route was closed pending inspection; the register remains evidence of a gap, not proof of crime."}
		2:
			match id:
				"buy_and_earmark": return {"sm":-500,"grain":85,"trust":{"zarifa_garamov":2,"nargiz_garamov":1},"note":"A witnessed purchase brought 85 tonnes of grain into stores and earmarked a relief reserve (-500 SM)."}
				"relief_first": return {"sm":-280,"grain":35,"trust":{"nargiz_garamov":3,"zarifa_garamov":-1},"note":"A smaller witnessed purchase delivered 35 tonnes for winter relief (-280 SM)."}
				"reject_terms": return {"trust":{"nargiz_garamov":1,"zarifa_garamov":-1},"note":"The House rejected the grain contract; no silver was spent and no undelivered cargo was added to stores."}
		3:
			match id:
				"preserve_chain": return {"sm":-90,"trust":{"shabnam_garamov":2},"note":"Shabnam's sample and custody chain were preserved for clinical examination; the cup remains a clue, not a poisoning finding."}
				"quarantine_replace": return {"sm":-240,"readiness":1,"trust":{"shabnam_garamov":1,"nargiz_garamov":2},"note":"The medicine batch was quarantined and verified replacement stock procured; no diagnosis or culprit was assumed."}
				"limited_warning": return {"trust":{"shabnam_garamov":-1,"nargiz_garamov":1},"note":"A limited warning was issued while the batch remained sealed; no public accusation was made."}
		4:
			match id:
				"negotiate_terms": return {"sm":-80,"trust":{"farid_garamov":2,"zarifa_garamov":1},"note":"Farid's invitation became witnessed negotiating terms through the principal envoy; no treaty was presumed."}
				"counteroffer": return {"sm":-40,"trust":{"farid_garamov":1,"serella_garamov":1},"note":"The House sent a conditional counteroffer requiring authenticated guarantees and clear liability."}
				"decline": return {"trust":{"farid_garamov":-1,"serella_garamov":1},"note":"The House declined the invitation until its guarantees could be authenticated."}
		5:
			match id:
				"repair_shelters": return {"sm":-400,"readiness":1,"trust":{"banu_garamov":2,"gamar_garamov":2},"note":"Shelter approaches were repaired under a witnessed work order; no watch stations were created."}
				"prioritize_readiness": return {"sm":-180,"readiness":4,"trust":{"damir_garamov":2,"banu_garamov":-1},"note":"Readiness priorities shifted toward exposed approaches without altering force totals or command."}
				"route_audit": return {"sm":-140,"readiness":1,"trust":{"gamar_garamov":2,"damir_garamov":1},"note":"An independent route and records audit was commissioned; the survey remains open until field evidence returns."}
	return {}

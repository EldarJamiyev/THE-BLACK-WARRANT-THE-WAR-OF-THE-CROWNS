extends RefCounted
## StoryDispatchRouter — Dispatch choice validation & resolution router.

const CAMPAIGN_STORY_BOUNDARY_DAY: int = 1

static func _is_retired_fixed_story_choice(choice: Dictionary) -> bool:
	# These old fixed-day choices have no staged pending-state validator.
	return choice.has("cassian_evidence") or choice.has("rivalry_choice") or choice.has("odran_nhal_choice")

static func resolve_dispatch_choice(cs: Node, choice: Dictionary) -> void:
	# House Garamov sibling stories are a player-led post-opening campaign arc.
	if choice.has("garamov_family_stage"):
		if not cs._can_resolve_garamov_family_choice(choice):
			return
		cs._resolve_garamov_family_choice(choice)
		return
	# The northern frontier is an intentional post-opening campaign arc; old pre-campaign chains remain retired.
	if choice.has("northern_frontier_stage"):
		cs._resolve_northern_frontier_choice(choice)
		return
	# Story chains are never offered by the live Day-1+ campaign dispatcher.
	# Keep their per-arc pending-stage validators intact for archive/legacy integrity;
	# reject stale choices from the retired fixed Day-5/8/11/13/14 story slots.
	if cs.campaign_day >= CAMPAIGN_STORY_BOUNDARY_DAY and _is_retired_fixed_story_choice(choice):
		return
	if choice.has("halvar_stage") and not cs._can_resolve_halvar_reckoning_choice(choice):
		return
	if choice.has("valedorn_rivalry_stage") and not cs._can_resolve_valedorn_rivalry_choice(choice):
		return
	if choice.has("four_ledgers_stage") and not cs._can_resolve_four_ledgers_choice(choice):
		return
	if choice.has("weir_ford_stage") and not cs._can_resolve_weir_ford_choice(choice):
		return
	if choice.has("black_stair_rivalry_stage") and not cs._can_resolve_black_stair_rivalry_choice(choice):
		return
	if choice.has("eighth_measure_stage") and not cs._can_resolve_eighth_measure_choice(choice):
		return
	if choice.has("aliya_salt_mire_stage") and not cs._can_resolve_aliya_salt_mire_choice(choice):
		return
	if choice.has("sanctuary_cold_war_stage") and not cs._can_resolve_sanctuary_cold_war_choice(choice):
		return
	if choice.has("three_seal_crisis_stage") and not cs._can_resolve_three_seal_crisis_choice(choice):
		return
	if choice.has("silver_thaw_stage") and not cs._can_resolve_silver_thaw_choice(choice):
		return
	if choice.has("six_character_cycle_stage") and not cs._can_resolve_six_character_cycle_choice(choice):
		return
	if choice.has("winter_broken_measures_stage") and not cs._can_resolve_winter_broken_measures_choice(choice):
		return
	if choice.has("five_accounts_stage") and not cs._can_resolve_five_accounts_choice(choice):
		return
	if choice.has("ten_character_story_stage") and not cs._can_resolve_ten_character_story_choice(choice):
		return
	if choice.has("high_throne_decision"):
		var throne_decision: String = str(choice.get("high_throne_decision", ""))
		if throne_decision not in ["accept", "defer", "refuse"] or int(cs.electors_pledged) < int(cs.electors_required) or str(cs.high_throne_status) != "recognition_secured":
			return
	cs.treasury_sm = max(0, cs.treasury_sm + int(choice.get("sm", 0)))
	cs.winter_grain_t = max(0, cs.winter_grain_t + int(choice.get("grain", 0)))
	var el: String = str(choice.get("elector", ""))
	if not el.is_empty() and cs.elector_standings.has(el):
		var rec: Dictionary = cs.elector_standings[el]
		rec["standing"] = min(100, int(rec["standing"]) + 18)
		# Generic story context may improve diplomatic regard, but it is never
		# an Electoral petition or a formal decision by the office. Recognition
		# is recorded only through request_elector_recognition().

	if choice.has("stratum"):
		var sidx: int = int(choice["stratum"])
		if sidx >= 0 and sidx < cs.deep_reach_survey_pct.size():
			cs.deep_reach_survey_pct[sidx] = min(100, int(cs.deep_reach_survey_pct[sidx]) + 12)
	var ledger_choice: String = str(choice.get("winter_ledger_choice", ""))
	if ledger_choice in ["reweigh", "reserve_order", "hold"]:
		cs.winter_ledger_choice = ledger_choice
		cs.winter_ledger_followup_resolved = false
	if choice.has("trust_character") and int(choice.get("trust_delta", 0)) != 0:
		cs.adjust_character_trust(str(choice["trust_character"]), int(choice["trust_delta"]), str(choice.get("trust_reason", "Story decision recorded.")))
	if bool(choice.get("winter_ledger_followup_resolved", false)):
		cs.winter_ledger_followup_resolved = true
	if choice.has("valedorn_rivalry_stage"):
		cs._resolve_valedorn_rivalry_choice(choice)
	if choice.has("four_ledgers_stage"):
		cs._resolve_four_ledgers_choice(choice)
	if choice.has("weir_ford_stage"):
		cs._resolve_weir_ford_choice(choice)
	if choice.has("black_stair_rivalry_stage"):
		cs._resolve_black_stair_rivalry_choice(choice)
	if choice.has("eighth_measure_stage"):
		cs._resolve_eighth_measure_choice(choice)
	if choice.has("aliya_salt_mire_stage"):
		cs._resolve_aliya_salt_mire_choice(choice)
	if choice.has("sanctuary_cold_war_stage"):
		cs._resolve_sanctuary_cold_war_choice(choice)
	if choice.has("three_seal_crisis_stage"):
		cs._resolve_three_seal_crisis_choice(choice)
	if choice.has("silver_thaw_stage"):
		cs._resolve_silver_thaw_choice(choice)
	if choice.has("six_character_cycle_stage"):
		cs._resolve_six_character_cycle_choice(choice)
	if choice.has("winter_broken_measures_stage"):
		cs._resolve_winter_broken_measures_choice(choice)
	if choice.has("five_accounts_stage"):
		cs._resolve_five_accounts_choice(choice)
	if choice.has("ten_character_story_stage"):
		cs._resolve_ten_character_story_choice(choice)
	var throne_decision: String = str(choice.get("high_throne_decision", ""))
	if throne_decision == "accept":
		cs.high_throne_status = "investiture_accepted"
	elif throne_decision == "defer":
		cs.high_throne_status = "investiture_deferred"
	elif throne_decision == "refuse":
		cs.high_throne_status = "investiture_refused"
	var rivalry_choice: String = str(choice.get("rivalry_choice", ""))
	if rivalry_choice in ["joint_inquiry", "secure_frontier", "compact_refusal"]:
		cs.rivalry_state["response"] = rivalry_choice
	var odran_nhal_choice: String = str(choice.get("odran_nhal_choice", ""))
	if odran_nhal_choice in ["sealed_audit", "court_review", "hold_provisional"]:
		cs.rivalry_state["odran_nhal_response"] = odran_nhal_choice
	var readiness_delta: int = int(choice.get("readiness_delta", 0))
	if rivalry_choice == "secure_frontier" and readiness_delta > 0:
		cs.watch_station_readiness = clampi(cs.watch_station_readiness + readiness_delta, 0, 100)
		cs.strategy_engine.watch_station_readiness = cs.watch_station_readiness
	if choice.has("halvar_stage"):
		cs._resolve_halvar_reckoning_choice(choice)
	var evidence_v: Variant = choice.get("cassian_evidence", {})
	if typeof(evidence_v) == TYPE_DICTIONARY:
		var evidence: Dictionary = evidence_v as Dictionary
		cs.record_cassian_evidence(
			str(evidence.get("kind", "")),
			str(evidence.get("provenance", "")),
			float(evidence.get("confidence", 0.0)),
			bool(evidence.get("verified", false))
		)
	cs.add_chronicle(str(choice.get("note", "Sovereign decree sealed.")))
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()

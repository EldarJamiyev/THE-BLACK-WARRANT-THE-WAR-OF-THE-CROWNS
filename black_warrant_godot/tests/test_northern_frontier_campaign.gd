extends GutTest
## Regression coverage for the Aeskar discovery arc, ecological dossier and save-safe choices.

const _NorthernFrontier := preload("res://src/core/campaign_modules/story_northern_frontier.gd")

func test_northern_archipelago_supplement_joins_live_vault_without_new_map_or_polity() -> void:
	var region: Dictionary = Vault.northern_archipelago
	assert_eq(int(region.get("schemaVersion", 0)), 1)
	assert_eq(str((region.get("region", {}) as Dictionary).get("id", "")), "northern_archipelago")
	assert_eq(str((region.get("people", {}) as Dictionary).get("selfName", "")), "Aeskar")
	assert_eq((region.get("zones", []) as Array).size(), 4)
	assert_eq((region.get("characters", []) as Array).size(), 5)
	assert_eq((region.get("cards", []) as Array).size(), 6)
	assert_eq((region.get("mootCircles", []) as Array).size(), 9)

	assert_eq(Vault.characters.size(), 148)
	assert_eq(Vault.story_cards.size(), 1154)
	assert_eq(Vault.settlements.size(), 120)
	assert_eq(Vault.routes.size(), 190)
	assert_eq(Vault.polities.size(), 13)
	assert_false(Vault.polities_by_id.has("northern_archipelago"))
	assert_false(Vault.settlements_by_id.has("northern_archipelago"))

	var seen: Dictionary = {}
	for character_v: Variant in region.get("characters", []) as Array:
		var authored: Dictionary = character_v as Dictionary
		var character_id: String = str(authored.get("id", ""))
		assert_true(Vault.characters_by_id.has(character_id))
		assert_false(seen.has(character_id), "Northern character IDs must be unique.")
		seen[character_id] = true
		assert_false(bool(authored.get("atBlackthorneDay1", true)), "Aeskar figures are not present in the Day-1 Blackthorne court.")
		assert_true(str(authored.get("locationId", "")).is_empty(), "Unsurveyed northern people must not be placed on an existing map node.")
		assert_true(str(authored.get("primaryArchiveRecordId", "")).begins_with("ext_"))
		assert_eq(int(authored.get("dossierStatsReassessmentVersion", 0)), 3)
		assert_false((authored.get("stats", {}) as Dictionary).has("intelligence"))
		assert_eq((authored.get("dossierStats", {}) as Dictionary).size(), 8)
		assert_eq((authored.get("dossierStatsRationales", {}) as Dictionary).size(), 8)
		var archive_found: bool = false
		for card_v: Variant in Vault.story_cards:
			var card: Dictionary = card_v as Dictionary
			if str(card.get("id", "")) == str(authored.get("primaryArchiveRecordId", "")):
				archive_found = (card.get("entityIds", []) as Array).has(character_id)
				break
		assert_true(archive_found, "Every new person must have a linked public Archive record.")

	var fauna: Array = region.get("fauna", []) as Array
	var mammoth_found: bool = false
	var whitehorn_found: bool = false
	for fauna_v: Variant in fauna:
		var animal: Dictionary = fauna_v as Dictionary
		mammoth_found = mammoth_found or str(animal.get("id", "")) == "whiteback_mammoth"
		whitehorn_found = whitehorn_found or str(animal.get("id", "")) == "whitehorn_rhinoceros"
	assert_true(mammoth_found)
	assert_true(whitehorn_found)
	assert_false(str(fauna).to_lower().contains("tyrannosaurus"))
	assert_false(str(fauna).to_lower().contains("neanderthal"))

	var aeskar_language_found: bool = false
	for language_v: Variant in Vault.civilization_atlas.get("languages", []) as Array:
		if str((language_v as Dictionary).get("id", "")) == "aeskar_speech":
			aeskar_language_found = true
	assert_true(aeskar_language_found, "Aeskar Speech must be registered as a distinct regional language seed.")


func test_five_stage_northern_frontier_arc_changes_campaign_and_survives_save_load() -> void:
	var original_snapshot: Dictionary = CampaignState.serialize_state()
	var original_speed: int = CampaignState.speed
	var offers: Array[Dictionary] = []
	var capture: Callable = func(payload: Dictionary) -> void:
		offers.append(payload.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)

	CampaignState.northern_frontier = _NorthernFrontier.default_state()
	CampaignState.campaign_day = 23
	var original_grain: int = CampaignState.winter_grain_t
	var original_silver: int = CampaignState.treasury_sm
	CampaignState._check_frontier_dispatches()
	assert_eq(offers.size(), 0, "The northern arc must not alter the pre-contact Day-1 boundary.")

	for index: int in range(5):
		var offer_day: int = 24 + index * 3
		CampaignState.campaign_day = offer_day
		CampaignState._check_frontier_dispatches()
		assert_eq(offers.size(), index + 1, "Exactly one northern stage should be offered on each scheduled day.")
		var dispatch: Dictionary = offers.back()
		assert_true(str(dispatch.get("id", "")).begins_with("aeskar_"))
		var choices: Array = dispatch.get("choices", []) as Array
		assert_eq(choices.size(), 3)
		var selected: String = ["send_provisions", "protect_corridor", "publish_audit", "recognize_moot", "three_harbours_treaty"][index]
		var selected_choice: Dictionary = {}
		for choice_v: Variant in choices:
			var candidate: Dictionary = choice_v as Dictionary
			if str(candidate.get("northern_frontier_choice", "")) == selected:
				selected_choice = candidate
				break
		assert_false(selected_choice.is_empty(), "Expected choice must be present for stage %d." % index)
		var stale_choice: Dictionary = selected_choice.duplicate(true)
		stale_choice["northern_frontier_stage"] = index + 1
		CampaignState.resolve_dispatch_choice(stale_choice)
		assert_eq(int(CampaignState.northern_frontier.get("stage", -1)), index, "A stale stage must not advance the arc.")
		CampaignState.resolve_dispatch_choice(selected_choice)
		assert_eq(int(CampaignState.northern_frontier.get("stage", -1)), index + 1)
		if index == 0:
			CampaignState.campaign_day = 25
			CampaignState.season = "Summer"
			CampaignState._advance_northern_ecology()
			assert_eq(str(CampaignState.northern_frontier.get("migration_phase", "")), "Long Fells summer grazing")
			var summer_condition: int = int(CampaignState.northern_frontier.get("whiteback_condition", 0))
			CampaignState.campaign_day = 26
			CampaignState.season = "Winter"
			CampaignState._advance_northern_ecology()
			assert_eq(str(CampaignState.northern_frontier.get("migration_phase", "")), "sheltered winter valleys")
			assert_eq(int(CampaignState.northern_frontier.get("whiteback_condition", 0)), summer_condition - 1)

	assert_true(bool(CampaignState.northern_frontier.get("contact_authenticated", false)))
	assert_eq(str(CampaignState.northern_frontier.get("ending", "")), "three_harbours_treaty")
	assert_eq((CampaignState.northern_frontier.get("choice_history", []) as Array).size(), 5)
	assert_eq(int(CampaignState.northern_frontier.get("next_offer_day", -1)), 0, "Completed arc must retain its terminal no-more-offers state.")
	assert_eq(CampaignState.winter_grain_t, original_grain - 90, "Provision gift and treaty must use real existing stores.")
	assert_eq(CampaignState.treasury_sm, original_silver - 300, "Audit and compact costs must use the existing treasury.")
	assert_eq(int(CampaignState.northern_frontier.get("herd_protection", 0)), 2)
	assert_eq(int(CampaignState.northern_frontier.get("iron_accountability", 0)), 2)
	assert_gt(int(CampaignState.northern_frontier.get("whiteback_condition", 0)), 70, "Corridor protection must improve the living herd condition.")

	var snapshot: Dictionary = CampaignState.serialize_state()
	assert_eq(int(snapshot.get("save_version", 0)), CampaignState.SAVE_VERSION)
	assert_eq(str((snapshot.get("northern_frontier", {}) as Dictionary).get("ending", "")), "three_harbours_treaty")
	assert_gt(int((snapshot.get("northern_frontier", {}) as Dictionary).get("whiteback_condition", 0)), 70)
	CampaignState.northern_frontier = CampaignState._sanitize_northern_frontier_state({})
	assert_eq(int(CampaignState.northern_frontier.get("stage", -1)), 0)
	assert_true(CampaignState.deserialize_state(snapshot), "Northern arc state must restore from a v7 save.")
	assert_eq(str(CampaignState.northern_frontier.get("ending", "")), "three_harbours_treaty")
	assert_eq(CampaignState.northern_frontier.get("choice_history", []).size(), 5)

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(original_snapshot), "Restore CampaignState after the regression.")
	CampaignState.speed = original_speed


func test_northern_frontier_state_sanitizer_rejects_invalid_progress_and_endings() -> void:
	var clean: Dictionary = _NorthernFrontier.sanitize_state({
		"stage": 99,
		"pending_stage": 2,
		"next_offer_day": -100,
		"ending": "secret_victory",
		"moot_standing": 500,
		"choice_history": ["welcome_envoy", "", "broken_chain"]
	})
	assert_eq(int(clean.get("stage", -1)), 5)
	assert_eq(int(clean.get("pending_stage", 0)), -1)
	assert_eq(int(clean.get("next_offer_day", -1)), 0, "A completed arc cannot be rescheduled by save sanitization.")
	assert_eq(str(clean.get("ending", "")), "")
	assert_eq(int(clean.get("moot_standing", 0)), 10)
	assert_eq((clean.get("choice_history", []) as Array).size(), 2)

extends GutTest
## Regression coverage for player-facing dossier completeness and Archive integrity.

func test_roster_has_minimum_player_facing_identity() -> void:
	assert_eq(Vault.characters.size(), 128)
	assert_eq(Vault.story_cards.size(), 1064)
	var seen: Dictionary = {}
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		var cid: String = str(ch.get("id", ""))
		assert_false(cid.is_empty(), "Every character needs a stable ID")
		assert_false(seen.has(cid), "Character IDs must be unique: %s" % cid)
		seen[cid] = true
		assert_false(str(ch.get("summary", "")).strip_edges().is_empty(), "Every character needs a concise dossier identity: %s" % cid)
		assert_true(typeof(ch.get("dossierStats", null)) == TYPE_DICTIONARY, "Every character needs a dossier aptitude profile: %s" % cid)
		assert_true(typeof(ch.get("specialisms", null)) == TYPE_ARRAY, "Every character needs role-specific specialisms: %s" % cid)
		assert_false(str(ch.get("primaryArchiveRecordId", "")).is_empty(), "Every roster character needs an Archive record: %s" % cid)

func test_korvin_is_a_normal_roster_entry_with_his_approved_portrait() -> void:
	assert_true(Vault.characters_by_id.has("korvin_varga"))
	var korvin: Dictionary = Vault.characters_by_id["korvin_varga"] as Dictionary
	assert_eq(str(korvin.get("name", "")), "Korvin Varga")
	assert_eq(str(korvin.get("role", "")), "engineer")
	assert_eq(str(korvin.get("artPath", "")), "assets/art/characters/KORVIN VARGA — “THE FROST-LEDGER”.jpg")
	assert_eq(str(korvin.get("primaryArchiveRecordId", "")), "ext_1016")

func test_repaired_character_records_match_their_named_subjects() -> void:
	var expected: Dictionary = {
		"ext_1010": "TAVIAN RUSK — THE IRON THREAD.",
		"ext_1011": "ROLEPLAY GUIDE — TAVIAN RUSK",
		"ext_1012": "ARVEN TALM — THE HEARTH VOICE.",
		"ext_1013": "ROLEPLAY GUIDE — ARVEN TALM",
		"ext_1014": "KERRAN VALE — THE IRON WRIT.",
		"ext_1015": "ROLEPLAY GUIDE — KERRAN VALE",
		"ext_1016": "KORVIN VARGA — THE FROST-LEDGER.",
		"ext_1017": "TOĞRUL GARAMOV — THE BLACK THORN.",
		"ext_1018": "HALRIC SORNE — FIRST JUSTICIAR.",
		"ext_1019": "AVELINE DORR — SPEAKER OF THE SEVEN HEARTHS.",
		"ext_1020": "DORRIK VASK — FIRST MASTER OF THE IRONVEIN GUILDS.",
		"ext_1021": "BERRIC KEST — CAPTAIN OF THE GREY PENNON COMPANY."
	}
	for id_v: Variant in expected.keys():
		var found: bool = false
		for card_v: Variant in Vault.story_cards:
			var card: Dictionary = card_v as Dictionary
			if str(card.get("id", "")) == str(id_v):
				found = str(card.get("entry", "")).begins_with(str(expected[id_v]))
				break
		assert_true(found, "Expected record with correct named subject: %s" % str(id_v))

func test_archive_contains_a_registered_record_for_every_character() -> void:
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		var record_id: String = str(ch.get("primaryArchiveRecordId", ""))
		var found: bool = false
		for card_v: Variant in Vault.story_cards:
			var card: Dictionary = card_v as Dictionary
			if str(card.get("id", "")) == record_id and (card.get("entityIds", []) as Array).has(str(ch.get("id", ""))):
				found = true
				break
		assert_true(found, "Character %s must link to a correctly associated Archive entry" % str(ch.get("id", "")))

func test_archive_character_and_place_links_are_valid() -> void:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		for entity_v: Variant in card.get("entityIds", []):
			assert_true(Vault.characters_by_id.has(str(entity_v)), "Archive record %s links to unknown character %s" % [str(card.get("id", "")), str(entity_v)])
		for location_v: Variant in card.get("locationIds", []):
			assert_true(Vault.settlements_by_id.has(str(location_v)), "Archive record %s links to unknown location %s" % [str(card.get("id", "")), str(location_v)])

func test_archive_uses_record_specific_provenance_and_selectable_chronicle() -> void:
	var source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	assert_false(source.contains("Authenticated under the Black Warrant Seal"), "Archive must not authenticate every record with one blanket footer")
	assert_true(source.contains("_record_provenance_note"), "Archive must show record-specific provenance")
	assert_true(source.contains("_matches_category"), "Archive semantic filters must be implemented")
	assert_true(source.contains("_show_chronicle_entry"), "Chronicle entries must be individually selectable")

func test_togrul_personal_loyalty_remains_immutable_at_one_hundred() -> void:
	assert_eq(CampaignState.get_character_trust("togrul_garamov"), 100)
	CampaignState.adjust_character_trust("togrul_garamov", -30, "Regression test: attempted trust reduction")
	assert_eq(CampaignState.get_character_trust("togrul_garamov"), 100)
	var knowledge: Dictionary = CampaignState.get_character_epistemic("togrul_garamov")
	assert_true((knowledge.get("facts", []) as Array).size() >= 4, "Toğrul must have an individual epistemic profile")

func test_known_principal_ages_are_recorded_without_guessing_unknown_ages() -> void:
	assert_eq(int(Vault.characters_by_id["eldar_garamov"].get("age", 0)), 32)
	assert_eq(int(Vault.characters_by_id["togrul_garamov"].get("age", 0)), 28)
	assert_eq(Vault.characters_by_id["korvin_varga"].get("age", null), null)

func test_all_profiles_are_explicitly_classified_by_biography_depth() -> void:
	var source_backed: int = 0
	var identity_only: int = 0
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		match str(ch.get("biographyStatus", "")):
			"source-backed": source_backed += 1
			"identity-and-office-only": identity_only += 1
			_: assert_true(false, "Every profile must declare its biography evidence status: %s" % str(ch.get("id", "")))
	assert_eq(source_backed, 96)
	assert_eq(identity_only, 32)

func test_dossier_back_navigation_preserves_origin_context() -> void:
	var main_source: String = FileAccess.get_file_as_string("res://scripts/main_ui.gd")
	var book_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(main_source.contains("_restore_dossier_context"), "Dossier must restore its originating screen")
	assert_true(main_source.contains('"kind": "archive"'), "Archive-opened dossiers must return to the Archive")
	assert_true(main_source.contains('"kind": "domain"'), "Elector-opened dossiers must return to Foreign Crowns")
	assert_true(main_source.contains('"kind": "dossier"'), "Related-character dossiers must retain the parent dossier")
	assert_true(book_source.contains("signal back_requested()"), "Dossier must expose a generic back action")


func test_character_jurisdiction_topic_keeps_each_office_in_its_lane() -> void:
	var checks: Dictionary = {
		"garran_holt": "Keep operations",
		"mathias_wrenford": "service roll",
		"mistress_elowen": "institutional medicine",
		"isolde_fenwick": "Resident Physician",
		"seraphine_ashford": "heavy/shock cavalry",
		"roderic_vale": "cavalry arm",
		"ysabet_marlowe": "treasury",
		"benedict_crownhall": "payroll",
		"gareth_blackthorn": "martial",
		"edran_thalen": "Academy",
		"hadrik_stonehand": "forge",
		"corvin_steelwright": "armory",
		"cedric_ravenshield": "command continuity",
		"aldwin_crowe": "Field Marshal",
		"alistair_penrose": "Authentication",
		"serella_garamov": "Dynastic Register",
		"lucien_veyne": "Strategic synthesis",
		"odran_voss": "human intelligence",
		"torren_reed": "field scouts",
		"garrick_morn": "investigation",
		"halric_sorne": "High Court",
		"hugh_fenmere": "Rural estates",
		"tristan_valehart": "private stables",
		"beatrice_fenwick": "Formal household protocol",
		"ysoria_vale": "literary companionship",
		"nella_reed": "personal attendance",
		"malcolm_greymark": "Domain territorial",
		"roland_ashcombe": "close-protection",
		"togrul_garamov": "personal household champion",
		"edric_stoneward": "Banner field",
		"korvin_varga": "Deep Reach",
		"dorrik_vask": "Ironvein",
		"harlan_wycliffe": "quartermaster",
		"cassian_garamov": "Private court",
		"darian_garamov": "Acknowledged son",
		"eveline_rosenthal": "Principal Envoy"
	}
	for cid_v: Variant in checks.keys():
		var cid: String = str(cid_v)
		var scope: String = CampaignState.get_character_jurisdiction(cid)
		assert_false(scope.is_empty(), "Every registered office must have a player-readable boundary: %s" % cid)
		assert_true(scope.to_lower().contains(str(checks[cid]).to_lower()), "Unexpected jurisdiction for %s: %s" % [cid, scope])
	assert_true(CampaignState.get_character_jurisdiction("togrul_garamov").contains("100/100"), "Toğrul's personal loyalty must remain protected.")
	assert_true(CampaignState.get_character_jurisdiction("cassian_garamov").contains("Eveline Rosenthal"), "Cassian's court epithet must not become a formal envoy appointment.")
	assert_true(CampaignState.get_character_jurisdiction("darian_garamov").contains("no automatic succession"), "Acknowledged status must not invent a succession claim.")
	var odran_scope: String = CampaignState.get_character_jurisdiction("odran_voss")
	var torren_scope: String = CampaignState.get_character_jurisdiction("torren_reed")
	var lucien_scope: String = CampaignState.get_character_jurisdiction("lucien_veyne")
	var gareth_scope: String = CampaignState.get_character_jurisdiction("gareth_blackthorn")
	var aldwin_scope: String = CampaignState.get_character_jurisdiction("aldwin_crowe")
	assert_true(odran_scope.contains("source provenance") and odran_scope.contains("not physical courier escort"), "Odran authenticates sources but does not escort couriers.")
	assert_true(torren_scope.contains("physical route security and courier escort"), "Torren owns physical courier escort and route security.")
	assert_true(lucien_scope.contains("does not run either collection group"), "Lucien analyses and advises without owning source operations.")
	assert_true(gareth_scope.contains("Individual practical Banner martial instruction"), "Gareth owns individual martial instruction.")
	assert_true(aldwin_scope.contains("collective unit drills"), "Aldwin owns collective field drills and formation readiness.")
	var runtime_character_ids: Array[String] = []
	for character_v: Variant in Vault.characters:
		var character_record: Dictionary = character_v as Dictionary
		runtime_character_ids.append(str(character_record.get("id", "")))
	assert_false(runtime_character_ids.has("evelyne_marcell"), "Story-card-only Evelyne Marcell must not receive autonomous parley.")
	assert_false(runtime_character_ids.has("vane_garamov"), "Vane must not enter the runtime roster before his persistent-NPC feature is implemented.")

func test_winter_ledger_dispatch_choice_is_persisted_and_v4_saves_migrate() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var backup_speed: int = CampaignState.speed
	CampaignState.campaign_day = 3
	CampaignState.speed = 1
	CampaignState.winter_ledger_choice = ""
	var captured: Dictionary = {}
	var callback := func(dispatch: Dictionary) -> void:
		captured["dispatch"] = dispatch.duplicate(true)
	CampaignState.dispatch_offered.connect(callback)
	CampaignState._check_frontier_dispatches()
	CampaignState.dispatch_offered.disconnect(callback)
	var dispatch: Dictionary = captured.get("dispatch", {}) as Dictionary
	assert_eq(str(dispatch.get("id", "")), "winter_ledger_variance")
	var choices: Array = dispatch.get("choices", []) as Array
	assert_eq(choices.size(), 3)
	var first: Dictionary = choices[0] as Dictionary
	assert_eq(int(first.get("sm", 0)), -12)
	assert_eq(str(first.get("winter_ledger_choice", "")), "reweigh")
	assert_true(str(first.get("note", "")).contains("no theft finding"), "Do not turn an unexplained variance into an accusation.")
	var treasury_before: int = CampaignState.treasury_sm
	var trust_before: int = CampaignState.get_character_trust("mathias_wrenford")
	CampaignState.resolve_dispatch_choice(first)
	assert_eq(CampaignState.treasury_sm, treasury_before - 12)
	assert_eq(CampaignState.winter_ledger_choice, "reweigh")
	assert_true(CampaignState.get_character_trust("mathias_wrenford") >= trust_before)
	var snapshot: Dictionary = CampaignState.serialize_state()
	assert_eq(str(snapshot.get("winter_ledger_choice", "")), "reweigh")
	assert_true(CampaignState.deserialize_state(snapshot))
	assert_eq(CampaignState.winter_ledger_choice, "reweigh", "Selected branch must survive save/load.")
	CampaignState.campaign_day = 7
	var followup_capture: Dictionary = {}
	var followup_callback := func(dispatch: Dictionary) -> void:
		followup_capture["dispatch"] = dispatch.duplicate(true)
	CampaignState.dispatch_offered.connect(followup_callback)
	CampaignState._check_frontier_dispatches()
	CampaignState.dispatch_offered.disconnect(followup_callback)
	var followup: Dictionary = followup_capture.get("dispatch", {}) as Dictionary
	assert_eq(str(followup.get("id", "")), "winter_ledger_followup")
	var followup_choices: Array = followup.get("choices", []) as Array
	assert_eq(followup_choices.size(), 1)
	CampaignState.resolve_dispatch_choice(followup_choices[0] as Dictionary)
	assert_true(CampaignState.winter_ledger_followup_resolved)
	var legacy: Dictionary = snapshot.duplicate(true)
	legacy["save_version"] = 4
	legacy.erase("winter_ledger_choice")
	assert_true(CampaignState.deserialize_state(legacy), "Existing v4 saves must remain loadable.")
	assert_eq(CampaignState.winter_ledger_choice, "", "Pre-feature saves must not inherit an invented choice.")
	CampaignState.deserialize_state(backup)
	CampaignState.speed = backup_speed

func test_archive_has_the_cross_cast_jurisdiction_story_record() -> void:
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1054":
			found = str(card.get("entry", "")).contains("The Winter Ledger")
			assert_true((card.get("entityIds", []) as Array).has("mathias_wrenford"))
			assert_true((card.get("entityIds", []) as Array).has("halric_sorne"))
			assert_true((card.get("locationIds", []) as Array).has("blackthorne_keep"))
			break
	assert_true(found, "The shared story record must be accessible in the Sovereign Archive.")


func test_winter_ledger_reserve_delivery_changes_stock_only_on_receipt() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var backup_speed: int = CampaignState.speed
	CampaignState.campaign_day = 3
	CampaignState.speed = 1
	CampaignState.winter_ledger_choice = ""
	CampaignState.winter_ledger_followup_resolved = false
	var captured: Dictionary = {}
	var callback := func(dispatch: Dictionary) -> void:
		captured["dispatch"] = dispatch.duplicate(true)
	CampaignState.dispatch_offered.connect(callback)
	CampaignState._check_frontier_dispatches()
	CampaignState.dispatch_offered.disconnect(callback)
	var dispatch: Dictionary = captured.get("dispatch", {}) as Dictionary
	var choices: Array = dispatch.get("choices", []) as Array
	assert_eq(choices.size(), 3)
	var reserve_choice: Dictionary = choices[1] as Dictionary
	assert_eq(int(reserve_choice.get("sm", 0)), -18)
	var grain_before_order: int = CampaignState.winter_grain_t
	CampaignState.resolve_dispatch_choice(reserve_choice)
	assert_eq(CampaignState.winter_grain_t, grain_before_order, "An order is not physical grain.")
	assert_eq(CampaignState.winter_ledger_choice, "reserve_order")
	CampaignState.campaign_day = 7
	var receipt_capture: Dictionary = {}
	var receipt_callback := func(receipt: Dictionary) -> void:
		receipt_capture["dispatch"] = receipt.duplicate(true)
	CampaignState.dispatch_offered.connect(receipt_callback)
	CampaignState._check_frontier_dispatches()
	CampaignState.dispatch_offered.disconnect(receipt_callback)
	var receipt: Dictionary = receipt_capture.get("dispatch", {}) as Dictionary
	assert_eq(str(receipt.get("id", "")), "winter_ledger_followup")
	var receipt_choices: Array = receipt.get("choices", []) as Array
	assert_eq(int((receipt_choices[0] as Dictionary).get("grain", 0)), 2)
	CampaignState.resolve_dispatch_choice(receipt_choices[0] as Dictionary)
	assert_eq(CampaignState.winter_grain_t, grain_before_order + 2, "The stock ledger changes only when the delivery is received.")
	assert_true(CampaignState.winter_ledger_followup_resolved)
	CampaignState.deserialize_state(backup)
	CampaignState.speed = backup_speed

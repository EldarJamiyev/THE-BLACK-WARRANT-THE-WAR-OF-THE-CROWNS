extends GutTest
## Regression coverage for player-facing dossier completeness and Archive integrity.

func test_roster_has_minimum_player_facing_identity() -> void:
	assert_eq(Vault.characters.size(), 128)
	assert_eq(Vault.story_cards.size(), 1063)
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

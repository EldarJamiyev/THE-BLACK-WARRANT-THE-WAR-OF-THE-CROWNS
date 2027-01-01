extends GutTest
## Static character and Archive integration for Volume LXVII.

const EXPECTED: Dictionary = {
	"mirelle_ashcombe": "ext_1086",
	"corin_avarenne": "ext_1087",
	"cassander_ordel": "ext_1088",
	"arslan_temur": "ext_1089",
	"edran_sarven": "ext_1090",
	"tavren_sarven": "ext_1091"
}

func _archive_card(card_id: String) -> Dictionary:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == card_id:
			return card
	return {}

func test_six_existing_dossiers_have_expanded_biographies_and_correct_archive_links() -> void:
	assert_eq(Vault.characters.size(), 148)
	assert_eq(Vault.story_cards.size(), 1154)
	for character_id_v: Variant in EXPECTED.keys():
		var character_id: String = str(character_id_v)
		var record_id: String = str(EXPECTED[character_id])
		assert_true(Vault.characters_by_id.has(character_id), "Existing runtime character must remain present: %s" % character_id)
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_eq(str(character.get("biographyStatus", "")), "authored-development")
		assert_true(str(character.get("summary", "")).length() >= 60)
		assert_true(str(character.get("biography", "")).length() >= 900, "The dossier biography must be substantive: %s" % character_id)
		assert_true((character.get("archiveRecordIds", []) as Array).has(record_id))
		assert_false(str(character.get("primaryArchiveRecordId", "")).is_empty(), "Existing primary identity record is preserved.")
		var card: Dictionary = _archive_card(record_id)
		assert_false(card.is_empty(), "Missing public historical Archive record: %s" % record_id)
		assert_eq(str(card.get("recordKind", "")), "pre-campaign-character-history")
		assert_eq(str(card.get("type", "")), "Pre-Campaign Historical Account")
		assert_true((card.get("entityIds", []) as Array).has(character_id))
		assert_true((card.get("locationIds", []) as Array).is_empty(), "No unverified new location is introduced.")
		assert_false(str(card.get("entry", "")).contains("Tavren's exact motive"), "Private Sarven accounting motive must remain authorial-only.")
		assert_false(str(card.get("entry", "")).contains("precise oral terms"), "Private seasonal terms must remain authorial-only.")

func test_established_sarven_day_one_ages_are_restored_without_guessing_other_ages() -> void:
	var edran: Dictionary = Vault.characters_by_id["edran_sarven"] as Dictionary
	var tavren: Dictionary = Vault.characters_by_id["tavren_sarven"] as Dictionary
	assert_eq(int(edran.get("age", 0)), 31)
	assert_eq(int(tavren.get("age", 0)), 28)
	for character_id: String in ["mirelle_ashcombe", "corin_avarenne", "cassander_ordel", "arslan_temur"]:
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_eq(character.get("age", null), null, "Do not invent an exact age for %s" % character_id)

func test_public_archive_keeps_unrevealed_motives_out_and_preserves_save_contract() -> void:
	for record_id: String in EXPECTED.values():
		var card: Dictionary = _archive_card(str(record_id))
		var entry: String = str(card.get("entry", "")).to_lower()
		assert_false(entry.contains("tavren knew the source"))
		assert_false(entry.contains("private motive"))
		assert_false(entry.contains("one-season oral accommodation"))
	var campaign_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	assert_gte(CampaignState.SAVE_VERSION, 6)
	assert_false(campaign_source.contains("six_ledgers_beneath_the_crown"), "This is static dossier history, not a new campaign chain.")
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(dossier_source.contains('ch.get("archiveRecordIds", [])'), "Existing dossier navigation must expose linked historical records.")

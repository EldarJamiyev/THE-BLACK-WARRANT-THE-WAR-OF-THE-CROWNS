extends GutTest
## Static dossier and Royal Archive integration for Volume LXX.
## These retrospective biographies are readable player history, never campaign events or NPC memories.

const EXPECTED_RECORDS: Dictionary = {
	"ext_1094": ["berric_kest", "deren_kaust"],
	"ext_1095": ["albrecht_silvermint", "zahra_khalid"],
	"ext_1096": ["freya_skarsdottir"],
	"ext_1097": ["arven_talm"]
}

const EXPECTED_PRIMARY_RECORDS: Dictionary = {
	"berric_kest": "ext_1021",
	"deren_kaust": "ext_1004",
	"albrecht_silvermint": "ext_1043",
	"zahra_khalid": "ext_1053",
	"freya_skarsdottir": "ext_1050",
	"arven_talm": "ext_1012"
}

const EXPECTED_AGES: Dictionary = {
	"berric_kest": null,
	"deren_kaust": 40,
	"albrecht_silvermint": null,
	"zahra_khalid": null,
	"freya_skarsdottir": null,
	"arven_talm": 38
}

func _archive_card(card_id: String) -> Dictionary:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == card_id:
			return card
	return {}

func test_six_existing_dossiers_receive_expanded_biographies_without_identity_replacement() -> void:
	assert_eq(Vault.characters.size(), 134, "Volume LXX must not add a runtime character.")
	assert_eq(Vault.story_cards.size(), 1100, "The four public historical records plus Volume LXXI extend the combined Archive to 1,100 cards.")
	for character_id_v: Variant in EXPECTED_PRIMARY_RECORDS.keys():
		var character_id: String = str(character_id_v)
		assert_true(Vault.characters_by_id.has(character_id), "Existing character must remain registered: %s" % character_id)
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_eq(str(character.get("biographyStatus", "")), "authored-development")
		assert_true(str(character.get("biography", "")).length() >= 1000, "Dossier biography must be substantive: %s" % character_id)
		assert_eq(str(character.get("primaryArchiveRecordId", "")), str(EXPECTED_PRIMARY_RECORDS[character_id]), "Existing primary identity record must be preserved: %s" % character_id)
		assert_eq(character.get("age", null), EXPECTED_AGES[character_id], "Do not invent or alter an age: %s" % character_id)
		var expected_record: String = ""
		for record_id_v: Variant in EXPECTED_RECORDS.keys():
			if (EXPECTED_RECORDS[record_id_v] as Array).has(character_id):
				expected_record = str(record_id_v)
				break
		assert_false(expected_record.is_empty(), "Every target must have one historical Archive record.")
		assert_true((character.get("archiveRecordIds", []) as Array).has(expected_record), "Dossier must link its new historical record: %s" % character_id)

func test_four_public_historical_archive_records_link_only_existing_characters() -> void:
	for record_id_v: Variant in EXPECTED_RECORDS.keys():
		var record_id: String = str(record_id_v)
		var card: Dictionary = _archive_card(record_id)
		assert_false(card.is_empty(), "Missing Volume LXX Archive record: %s" % record_id)
		assert_eq(str(card.get("recordKind", "")), "historical-biography")
		assert_eq(str(card.get("visibility", "")), "public")
		assert_eq(str(card.get("type", "")), "Historical Biography · Pre-Campaign Past-History Collection")
		assert_eq(card.get("entityIds", []), EXPECTED_RECORDS[record_id])
		assert_true((card.get("locationIds", []) as Array).is_empty(), "No new location is created by retrospective history.")
		assert_false(card.has("choices"), "Historical biographies do not add player choices.")
		assert_false(card.has("stages"), "Historical biographies do not add campaign stages.")
		assert_false(card.has("dispatch"), "Historical biographies do not add campaign dispatches.")
		var entry: String = str(card.get("entry", ""))
		assert_true(entry.contains("retrospective") or entry.contains("Retrospective"), "Archive text must identify historical material.")
		for entity_v: Variant in card.get("entityIds", []):
			assert_true(Vault.characters_by_id.has(str(entity_v)), "Archive may link only existing characters.")

func test_volume_lxx_does_not_create_campaign_state_or_change_save_contract() -> void:
	assert_eq(CampaignState.SAVE_VERSION, 6, "Static biography integration must preserve the existing save contract.")
	var campaign_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	assert_false(campaign_source.to_lower().contains("volume_lxx"), "No new CampaignState controller or chain is permitted.")
	assert_false(campaign_source.to_lower().contains("ext_1094"), "Historical Archive IDs must not be campaign dispatch IDs.")
	assert_false(campaign_source.to_lower().contains("ext_1095"))
	assert_false(campaign_source.to_lower().contains("ext_1096"))
	assert_false(campaign_source.to_lower().contains("ext_1097"))
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(dossier_source.contains('ch.get("archiveRecordIds", [])'), "The existing dossier renderer must expose the linked records.")
	var manuscript_path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys/70-the-things-the-ledger-could-not-carry.md")
	var manuscript: String = FileAccess.get_file_as_string(manuscript_path)
	assert_true(manuscript.contains("No newly staged present-day scenes are written."), "The manuscript must remain retrospective biography.")
	assert_true(manuscript.contains("Edran Sarven and Tavren Sarven are intentionally not rewritten"), "Completed Volume LXVII Sarven histories must not be duplicated.")
	assert_true(manuscript.contains("No campaign dispatch, scene, quest, mission, standalone campaign event, player choice"), "The authoring contract must explicitly forbid campaign-state additions.")

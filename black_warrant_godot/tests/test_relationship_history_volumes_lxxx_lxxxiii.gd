extends GutTest
## Volumes LXXX–LXXXIII: retrospective histories, public Archive entries and existing dossier navigation.

const EXPECTED_RECORDS: Dictionary = {
	"ext_1107": ["maeron_dusk", "othric_pell", "beatrice_fenwick", "garran_holt", "lucien_veyne"],
	"ext_1108": ["sister_celeste_morn", "arch_prelate_solon", "aurelian_ix", "arven_talm", "sela_fen"],
	"ext_1109": ["brennan_oakhart", "rowena_briar", "mara_venn", "rellan_quist", "verena_bargewell", "dorrik_vask"],
	"ext_1110": ["helena_veyrmark", "othmar_veyrmark", "ilyan_serat", "albrecht_silvermint", "vaelora_varkhan"]
}
const MANUSCRIPTS: Array[String] = [
	"80-the-man-who-counted-the-doors.md",
	"81-the-faith-that-had-no-answer.md",
	"82-the-stewards-winter.md",
	"83-the-unsent-assurance.md"
]
const REQUIRED_HEADINGS: Array[String] = [
	"THE NAME ON THE LIST", "THE LIST OF THOSE WHO COULD BE HELPED",
	"THE WORK BEFORE THE FIRST FROST", "THE SEAL THAT DID NOT LEAVE THE DESK"
]
const EXPECTED_EDGES: Array[Array] = [
	["maeron_dusk", "othric_pell"], ["maeron_dusk", "beatrice_fenwick"], ["maeron_dusk", "lucien_veyne"], ["othric_pell", "beatrice_fenwick"],
	["beatrice_fenwick", "garran_holt"], ["garran_holt", "lucien_veyne"],
	["sister_celeste_morn", "arch_prelate_solon"], ["arch_prelate_solon", "aurelian_ix"],
	["sister_celeste_morn", "sela_fen"], ["brennan_oakhart", "rowena_briar"],
	["rowena_briar", "dorrik_vask"], ["mara_venn", "rellan_quist"],
	["mara_venn", "verena_bargewell"], ["helena_veyrmark", "ilyan_serat"],
	["othmar_veyrmark", "ilyan_serat"], ["othmar_veyrmark", "albrecht_silvermint"]
]

func _card(record_id: String) -> Dictionary:
	for value: Variant in Vault.story_cards:
		var card: Dictionary = value as Dictionary
		if str(card.get("id", "")) == record_id:
			return card
	return {}

func test_four_volumes_add_only_four_historical_archive_cards_and_no_characters() -> void:
	assert_eq(Vault.characters.size(), 134, "The relationship expansion must reuse the existing character registry.")
	assert_eq(Vault.story_cards.size(), 1131, "Four read-only Archive records extend the cumulative Archive to 1,131.")
	for record_id_v: Variant in EXPECTED_RECORDS.keys():
		var record_id: String = str(record_id_v)
		var card: Dictionary = _card(record_id)
		assert_false(card.is_empty(), "Missing historical Archive record %s" % record_id)
		assert_eq(str(card.get("recordKind", "")), "historical-biography")
		assert_eq(str(card.get("visibility", "")), "public")
		assert_false(card.has("stages"), "Retrospective material must not create story stages.")
		assert_false(card.has("choices"), "Retrospective material must not create choices.")
		assert_false(card.has("dispatch"), "Retrospective material must not create dispatches.")
		assert_true((card.get("locationIds", []) as Array).is_empty(), "No new location is added.")
		var expected: Array = EXPECTED_RECORDS[record_id] as Array
		assert_eq(card.get("entityIds", []), expected)
		for character_id_v: Variant in expected:
			var character_id: String = str(character_id_v)
			assert_true(Vault.characters_by_id.has(character_id), "Character must already be registered: %s" % character_id)
			var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
			assert_true((character.get("archiveRecordIds", []) as Array).has(record_id),
				"Existing dossier must expose %s: %s" % [record_id, character_id])

func test_manuscripts_are_pre_campaign_and_contain_the_four_distinct_histories() -> void:
	for file_name: String in MANUSCRIPTS:
		var path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys").path_join(file_name)
		assert_true(FileAccess.file_exists(path), "Missing retrospective manuscript: %s" % file_name)
		var source: String = FileAccess.get_file_as_string(path)
		assert_true(source.contains("pre-campaign") or source.contains("Pre-Campaign"))
		assert_true(source.contains("Read-only Godot presentation"))
		assert_true(source.contains("SAVE_VERSION"), "Each manuscript must preserve the save contract.")
	for heading: String in REQUIRED_HEADINGS:
		var found: bool = false
		for file_name: String in MANUSCRIPTS:
			var path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys").path_join(file_name)
			if FileAccess.get_file_as_string(path).to_upper().contains(heading):
				found = true
				break
		assert_true(found, "Missing required retrospective cycle: %s" % heading)

func test_descriptive_relationship_edges_navigate_only_existing_characters() -> void:
	for edge: Array in EXPECTED_EDGES:
		var from_id: String = str(edge[0])
		var target_id: String = str(edge[1])
		assert_true(Vault.characters_by_id.has(from_id))
		assert_true(Vault.characters_by_id.has(target_id))
		var from: Dictionary = Vault.characters_by_id[from_id] as Dictionary
		var linked: bool = false
		for relation_v: Variant in from.get("relationships", []):
			var relation: Dictionary = relation_v as Dictionary
			if str(relation.get("targetId", "")) == target_id:
				linked = true
				assert_false(str(relation.get("description", "")).strip_edges().is_empty())
				break
		assert_true(linked, "Relationship panel edge must exist: %s -> %s" % [from_id, target_id])
	assert_false(Vault.characters_by_id.has("ilyan_sorell"),
		"Ilyan Sorell must not be merged into the registered Ilyan Serat dossier.")

func test_public_archive_and_runtime_preserve_privacy_and_campaign_boundary() -> void:
	assert_gte(CampaignState.SAVE_VERSION, 6)
	var state_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	var archive_source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	assert_true(dossier_source.contains('ch.get("archiveRecordIds", [])'))
	assert_true(dossier_source.contains('ch.get("relationships", [])'))
	assert_true(archive_source.contains("_record_provenance_note"))
	for record_id: String in EXPECTED_RECORDS.keys():
		assert_false(state_source.contains(record_id), "Historical Archive ID must not become a campaign trigger: %s" % record_id)
	var unsent: Dictionary = _card("ext_1110")
	assert_true(str(unsent.get("entry", "")).contains("undispatched"))
	assert_false(str(unsent.get("entry", "")).contains("received or accepted"))
	assert_eq(Vault.characters.size(), 134)
	assert_eq(Vault.story_cards.size(), 1131)
	var celeste: Dictionary = Vault.characters_by_id["sister_celeste_morn"] as Dictionary
	var solon: Dictionary = Vault.characters_by_id["arch_prelate_solon"] as Dictionary
	assert_false(str(celeste.get("biography", "")).strip_edges().is_empty())
	assert_eq(str(celeste.get("biographyStatus", "")), "authored-development")
	assert_false(str(solon.get("biography", "")).strip_edges().is_empty())
	assert_eq(str(solon.get("biographyStatus", "")), "authored-development")
	assert_eq(str(celeste.get("primaryArchiveRecordId", "")), "ext_1026")
	assert_eq(str(solon.get("primaryArchiveRecordId", "")), "ext_1027")

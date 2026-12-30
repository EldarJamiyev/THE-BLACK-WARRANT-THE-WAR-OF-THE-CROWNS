extends GutTest
## Volumes LXXXIV–LXXXIX: pre-Day-1 biographies, public Archive records and dossier navigation.
## These histories are read-only. They do not become NPC memory or live campaign events.

const EXPECTED_RECORDS: Dictionary = {
	"ext_1130": ["aldric_iii", "marielle_valemont", "elenora_valemont", "isolde_valemont", "othric_pell", "edwyn_marr"],
	"ext_1131": ["rovan_iii", "hadran_keld", "torsten_frostmane", "severan_korr", "halric_voss", "oswin_ironholt"],
	"ext_1132": ["arslan_temur", "khasar_tegin", "tumar_bek", "edran_sarven", "saran_temur"],
	"ext_1133": ["darius_varkhan", "seraphine_varkhan", "vaelora_varkhan", "severic_nhal", "mira_solen", "veyra_sorn"],
	"ext_1134": ["yseld_avarenne", "caelia_varden", "corin_avarenne"],
	"ext_1135": ["edric_aldricson", "tomas_veyr", "roderic_vael", "maerwynn_solmere", "edrin_vale", "kerran_vale"]
}
const MANUSCRIPTS: Array[String] = [
	"84-the-crowns-last-ordinary-winter.md",
	"85-the-muster-that-arrived-on-paper.md",
	"86-the-well-was-shared-the-herds-were-not.md",
	"87-power-and-the-price-of-being-obeyed.md",
	"88-the-pass-that-could-not-be-owned.md",
	"89-the-name-before-the-claim.md"
]
const PRIMARY_IDS: Dictionary = {
	"aldric_iii": "ext_1039", "marielle_valemont": "ext_1040", "elenora_valemont": "ext_546",
	"isolde_valemont": "ext_506", "othric_pell": "ext_462", "edwyn_marr": "ext_1034",
	"rovan_iii": "ext_408", "hadran_keld": "ext_388", "torsten_frostmane": "ext_1038",
	"severan_korr": "ext_525", "halric_voss": "ext_460", "oswin_ironholt": "ext_473",
	"arslan_temur": "ext_1031", "khasar_tegin": "ext_396", "tumar_bek": "ext_385",
	"edran_sarven": "ext_1030", "saran_temur": "ext_386", "darius_varkhan": "ext_512",
	"seraphine_varkhan": "ext_544", "vaelora_varkhan": "ext_538", "severic_nhal": "ext_479",
	"mira_solen": "ext_1028", "veyra_sorn": "ext_529", "yseld_avarenne": "ext_384",
	"caelia_varden": "ext_395", "corin_avarenne": "ext_1047", "edric_aldricson": "ext_519",
	"tomas_veyr": "ext_522", "roderic_vael": "ext_520", "maerwynn_solmere": "ext_521",
	"edrin_vale": "ext_461", "kerran_vale": "ext_1014"
}
const EXPECTED_EDGES: Array[Array] = [
	["aldric_iii", "marielle_valemont"],
	["marielle_valemont", "isolde_valemont"],
	["elenora_valemont", "edric_aldricson"],
	["aldric_iii", "edric_aldricson"],
	["othric_pell", "edwyn_marr"],
	["rovan_iii", "hadran_keld"],
	["arslan_temur", "tumar_bek"],
	["darius_varkhan", "seraphine_varkhan"],
	["vaelora_varkhan", "darius_varkhan"],
	["yseld_avarenne", "corin_avarenne"],
	["yseld_avarenne", "caelia_varden"]
]

func _card(record_id: String) -> Dictionary:
	for value: Variant in Vault.story_cards:
		var card: Dictionary = value as Dictionary
		if str(card.get("id", "")) == record_id:
			return card
	return {}

func test_six_volumes_add_only_read_only_historical_cards_and_existing_dossiers() -> void:
	assert_eq(Vault.characters.size(), 134, "No new active character is introduced.")
	assert_eq(Vault.story_cards.size(), 1136, "Six public history records extend the Archive from 1,130 to 1,136.")
	for record_id_v: Variant in EXPECTED_RECORDS.keys():
		var record_id: String = str(record_id_v)
		var card: Dictionary = _card(record_id)
		assert_false(card.is_empty(), "Missing Archive record: %s" % record_id)
		assert_eq(str(card.get("recordKind", "")), "historical-biography")
		assert_eq(str(card.get("visibility", "")), "public")
		assert_eq(card.get("entityIds", []), EXPECTED_RECORDS[record_id])
		assert_true((card.get("locationIds", []) as Array).is_empty(), "No new location is introduced.")
		assert_false(card.has("stages"), "A retrospective biography has no stages.")
		assert_false(card.has("choices"), "A retrospective biography has no player choices.")
		assert_false(card.has("dispatch"), "A retrospective biography is not a campaign dispatch.")
		for character_id_v: Variant in EXPECTED_RECORDS[record_id]:
			var character_id: String = str(character_id_v)
			assert_true(Vault.characters_by_id.has(character_id), "Existing character required: %s" % character_id)
			var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
			assert_true((character.get("archiveRecordIds", []) as Array).has(record_id), "Dossier link missing: %s" % character_id)
			assert_eq(str(character.get("primaryArchiveRecordId", "")), str(PRIMARY_IDS[character_id]),
				"Preserve the existing primary Archive record: %s" % character_id)

func test_all_six_retrospective_manuscripts_are_complete_and_pre_day_one() -> void:
	for file_name: String in MANUSCRIPTS:
		var path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys").path_join(file_name)
		assert_true(FileAccess.file_exists(path), "Missing manuscript: %s" % file_name)
		var manuscript: String = FileAccess.get_file_as_string(path)
		assert_true(manuscript.contains("pre-campaign") or manuscript.contains("Pre-Campaign") or manuscript.contains("Before Campaign Day 1"),
			"Manuscript must be retrospective: %s" % file_name)
		assert_true(manuscript.contains("READ-ONLY GODOT PRESENTATION"), "Missing runtime boundary: %s" % file_name)
		assert_true(manuscript.contains("SAVE_VERSION = 7"), "Save schema must remain version 7: %s" % file_name)
		assert_true(manuscript.contains("No present-day") or manuscript.contains("No newly staged present-day"),
			"Present-day scenes are forbidden: %s" % file_name)
		assert_true(manuscript.contains("quest") and manuscript.contains("mission"), "Explicit narrative scope boundary is required.")

func test_targeted_dossier_biographies_and_primary_records_are_preserved() -> void:
	assert_eq(Vault.characters.size(), 134)
	for character_id_v: Variant in PRIMARY_IDS.keys():
		var character_id: String = str(character_id_v)
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_false(str(character.get("biography", "")).strip_edges().is_empty(), "Expanded biography required: %s" % character_id)
		assert_true((character.get("biography", "") as String).contains("HISTORICAL BIOGRAPHICAL ADDENDUM — VOLUME"),
			"New biographical material missing: %s" % character_id)
	assert_eq(str((Vault.characters_by_id["aldric_iii"] as Dictionary).get("biographyStatus", "")), "authored-development")
	assert_eq(str((Vault.characters_by_id["marielle_valemont"] as Dictionary).get("biographyStatus", "")), "authored-development")

func test_directed_descriptive_relationships_use_only_existing_character_ids() -> void:
	for edge: Array in EXPECTED_EDGES:
		var from_id: String = str(edge[0])
		var to_id: String = str(edge[1])
		assert_true(Vault.characters_by_id.has(from_id))
		assert_true(Vault.characters_by_id.has(to_id))
		var source: Dictionary = Vault.characters_by_id[from_id] as Dictionary
		var found: bool = false
		for relationship_v: Variant in source.get("relationships", []):
			var relationship: Dictionary = relationship_v as Dictionary
			if str(relationship.get("targetId", "")) == to_id:
				found = true
				assert_false(str(relationship.get("description", "")).strip_edges().is_empty())
				break
		assert_true(found, "Missing descriptive historical relationship: %s -> %s" % [from_id, to_id])

func test_no_campaign_state_or_relationship_score_mutation_and_existing_renderers_are_reused() -> void:
	assert_eq(CampaignState.SAVE_VERSION, 7, "Retrospective history must not change the save schema.")
	var state_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	for record_id_v: Variant in EXPECTED_RECORDS.keys():
		assert_false(state_source.contains(str(record_id_v)), "Archive ID must not become a campaign trigger.")
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	var archive_source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	assert_true(dossier_source.contains('ch.get("archiveRecordIds", [])'))
	assert_true(dossier_source.contains('ch.get("relationships", [])'))
	assert_true(archive_source.contains('declared == "historical-biography"'))
	assert_true(archive_source.contains("_record_provenance_note"))
	assert_false(Vault.characters_by_id.has("ilyan_sorell"), "Ilyan Serat must remain a separate identity from Ilyan Sorell.")
	assert_eq(Vault.characters.size(), 134)
	assert_eq(Vault.story_cards.size(), 1136)

extends GutTest
## Volumes LXXIV–LXXIX: retrospective-only histories, existing dossier links and relationship navigation.

const EXPECTED_RECORDS: Dictionary = {
	"ext_1101": ["korvin_varga", "edric_stoneward", "hadrik_stonehand", "harlan_wycliffe", "benedict_crownhall", "ysabet_marlowe"],
	"ext_1102": ["nella_reed", "mathias_wrenford", "serella_garamov", "ysabet_marlowe", "isolde_fenwick"],
	"ext_1103": ["oswin_fletcher", "torren_reed", "brynn_calder", "tavian_rusk", "cedric_ravenshield", "roderic_vale"],
	"ext_1104": ["amara_garam", "nadir_varkhan", "corin_avarenne", "saran_temur", "eira_hald", "orren_thornhart"],
	"ext_1105": ["elsbeth_goldmere", "othmar_veyrmark", "oswin_ironholt", "cedric_ashbourne", "valric_thornwall", "aurelian_ix", "lysa_quill"],
	"ext_1106": ["rellan_quist", "albrecht_silvermint", "mina_pell", "verena_bargewell", "dorrik_vask"]
}
const MANUSCRIPTS: Array[String] = [
	"74-the-weight-that-six-men-measured.md",
	"75-the-names-beneath-the-linen.md",
	"76-the-flag-that-was-read-sideways.md",
	"77-the-letters-that-never-became-an-alliance.md",
	"78-the-seven-refusals.md",
	"79-the-price-of-an-honest-invoice.md"
]
const REQUIRED_HEADINGS: Array[String] = [
	"THE LOAD UNDER RAIN", "THE KINDNESS OMITTED", "THE FLAG IN THE CROSSWIND",
	"THE QUESTION OF STORES", "THE SEVEN REFUSALS", "THE PRICE OF AN HONEST INVOICE"
]

func _card(record_id: String) -> Dictionary:
	for value: Variant in Vault.story_cards:
		var card: Dictionary = value as Dictionary
		if str(card.get("id", "")) == record_id:
			return card
	return {}

func test_six_volumes_add_only_six_historical_archive_cards_and_no_characters() -> void:
	assert_eq(Vault.characters.size(), 134, "The relationship expansion must reuse existing characters.")
	assert_eq(Vault.story_cards.size(), 1131, "Six read-only Archive records extend the vault to 1,131.")
	for record_id_v: Variant in EXPECTED_RECORDS.keys():
		var record_id: String = str(record_id_v)
		var card: Dictionary = _card(record_id)
		assert_false(card.is_empty(), "Missing historical Archive record %s" % record_id)
		assert_eq(str(card.get("recordKind", "")), "historical-biography")
		assert_eq(str(card.get("visibility", "")), "public")
		assert_false(card.has("stages"), "Retrospective history must not create story stages.")
		assert_false(card.has("choices"), "Retrospective history must not create choices.")
		assert_false(card.has("dispatch"), "Retrospective history must not create dispatches.")
		assert_true((card.get("locationIds", []) as Array).is_empty(), "No new location is added.")
		var expected: Array = EXPECTED_RECORDS[record_id] as Array
		assert_eq(card.get("entityIds", []), expected)
		for character_id_v: Variant in expected:
			var character_id: String = str(character_id_v)
			assert_true(Vault.characters_by_id.has(character_id))
			var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
			assert_true((character.get("archiveRecordIds", []) as Array).has(record_id),
				"Existing dossier must expose %s: %s" % [record_id, character_id])

func test_each_full_manuscript_is_present_and_contains_interlocking_history() -> void:
	for file_name: String in MANUSCRIPTS:
		var path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys").path_join(file_name)
		assert_true(FileAccess.file_exists(path), "Missing retrospective manuscript: %s" % file_name)
		var source: String = FileAccess.get_file_as_string(path)
		assert_true(source.contains("pre-campaign") or source.contains("Pre-Campaign"))
		assert_true(source.contains("Read-only Godot presentation"))
		assert_true(source.contains("SAVE_VERSION"), "Each manuscript must state its unchanged save contract.")
	for heading: String in REQUIRED_HEADINGS:
		var found: bool = false
		for file_name: String in MANUSCRIPTS:
			var path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys").path_join(file_name)
			if FileAccess.get_file_as_string(path).to_upper().contains(heading):
				found = true
				break
		assert_true(found, "A required historical cycle must be present: %s" % heading)

func test_new_dossier_relationships_use_existing_navigable_character_ids() -> void:
	var expected_edges: Array[Array] = [
		["korvin_varga", "edric_stoneward"],
		["nella_reed", "mathias_wrenford"],
		["oswin_fletcher", "torren_reed"],
		["amara_garam", "eira_hald"],
		["elsbeth_goldmere", "othmar_veyrmark"],
		["rellan_quist", "albrecht_silvermint"]
	]
	for edge: Array in expected_edges:
		var from: Dictionary = Vault.characters_by_id[str(edge[0])] as Dictionary
		var target_id: String = str(edge[1])
		var linked: bool = false
		for relation_v: Variant in from.get("relationships", []):
			var relation: Dictionary = relation_v as Dictionary
			if str(relation.get("targetId", "")) == target_id:
				linked = true
				assert_false(str(relation.get("description", "")).strip_edges().is_empty())
				break
		assert_true(linked, "Existing dossier must show a navigable historical relationship %s ↔ %s" % [str(edge[0]), target_id])
		assert_true(Vault.characters_by_id.has(target_id), "Relationship target must be a registered character.")

func test_historical_collection_does_not_change_campaign_or_save_contract() -> void:
	assert_gte(CampaignState.SAVE_VERSION, 6)
	var state_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	for record_id: String in EXPECTED_RECORDS.keys():
		assert_false(state_source.contains(record_id), "Archive-only ID must not become a CampaignState trigger: %s" % record_id)
	assert_eq(Vault.characters.size(), 134)
	assert_eq(Vault.story_cards.size(), 1131)

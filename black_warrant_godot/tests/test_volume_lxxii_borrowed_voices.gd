extends GutTest
## Static retrospective-history and Royal Archive integration for Volume LXXII.
## The public abstract is readable history; private authorial material never becomes NPC memory.

const RECORD_ID := "ext_1099"
const EXPECTED_IDS: Array[String] = [
	"aveline_dorr", "halric_sorne", "kerran_vale", "mira_solen", "edwyn_marr", "gideon_marches"
]
const PRIMARY_IDS: Dictionary = {
	"aveline_dorr": "ext_1019",
	"halric_sorne": "ext_1018",
	"kerran_vale": "ext_1014",
	"mira_solen": "ext_1028",
	"edwyn_marr": "ext_1034",
	"gideon_marches": "ext_1048"
}

func _archive_card() -> Dictionary:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == RECORD_ID:
			return card
	return {}

func test_volume_lxxii_links_only_six_existing_runtime_dossiers() -> void:
	assert_eq(Vault.characters.size(), 134, "Volume LXXII must not add a runtime character.")
	assert_eq(Vault.story_cards.size(), 1131, "The cumulative Archive includes Volume LXXIII and contains 1,131 records.")
	var card: Dictionary = _archive_card()
	assert_false(card.is_empty(), "Volume LXXII must have a Royal Archive record.")
	assert_eq(card.get("entityIds", []), EXPECTED_IDS)
	assert_eq(str(card.get("recordKind", "")), "historical-biography")
	assert_eq(str(card.get("visibility", "")), "public")
	assert_eq(str(card.get("type", "")), "Historical Biography · Six Existing Lives · Pre-Campaign Past-History Collection")
	assert_true((card.get("locationIds", []) as Array).is_empty())
	assert_false(card.has("stages"), "Retrospective biography must not create campaign stages.")
	assert_false(card.has("choices"), "Retrospective biography must not create player choices.")
	assert_false(card.has("dispatch"), "Retrospective biography must not create dispatches.")
	var entry: String = str(card.get("entry", ""))
	assert_true(entry.contains("THE LEDGER OF BORROWED VOICES"))
	assert_true(entry.contains("THE NAMES UNDER THE FOLD"))
	assert_true(entry.contains("THE COPY THAT WAS NOT A SECOND WITNESS"))
	assert_true(entry.contains("THE CONSENT THAT TRAVELLED WITHOUT ITS QUALIFICATION"))
	assert_true(entry.contains("THE SAME ERROR, SIX DIFFERENT COSTS"))
	assert_false(entry.to_lower().contains("private working copy"), "Kerran's private custody matter must not leak into the public abstract.")
	assert_false(entry.to_lower().contains("secret alliance"), "The private Mira–Gideon history must not leak into the public abstract.")
	for character_id: String in EXPECTED_IDS:
		assert_true(Vault.characters_by_id.has(character_id), "Existing dossier must remain: %s" % character_id)
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_eq(str(character.get("primaryArchiveRecordId", "")), str(PRIMARY_IDS[character_id]), "Preserve the primary character record: %s" % character_id)
		assert_true((character.get("archiveRecordIds", []) as Array).has(RECORD_ID), "Dossier must expose Volume LXXII: %s" % character_id)

func test_volume_lxxii_contains_six_biographies_four_cycles_and_strict_boundaries() -> void:
	var manuscript_path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys/72-the-ledger-of-borrowed-voices.md")
	assert_true(FileAccess.file_exists(manuscript_path), "The full Volume LXXII manuscript must be committed.")
	var manuscript: String = FileAccess.get_file_as_string(manuscript_path)
	for heading: String in [
		"## 1. Aveline Dorr", "## 2. Halric Sorne", "## 3. Kerran Vale",
		"## 4. Chancellor Lady Mira Solen", "## 5. High Justiciar Edwyn Marr",
		"## 6. Provost Gideon of the River Ford",
		"## CYCLE I — THE NAMES UNDER THE FOLD",
		"## CYCLE II — THE COPY THAT WAS NOT A SECOND WITNESS",
		"## CYCLE III — THE CONSENT THAT TRAVELLED WITHOUT ITS QUALIFICATION",
		"## CYCLE IV — THE SAME ERROR, SIX DIFFERENT COSTS",
		"# PART IV — MATERIAL, INFORMATION AND ADVERSARIAL STRESS TEST",
		"# PART V — STRICT CONTINUITY AND STATE INVARIANTS"
	]:
		assert_true(manuscript.contains(heading), "Missing Volume LXXII section: %s" % heading)
	assert_true(manuscript.contains("seven-axis"))
	assert_true(manuscript.contains("Unspoken debt"))
	assert_true(manuscript.contains("No campaign event"))
	assert_true(manuscript.contains("The Mira in Halric's family record is not Chancellor Lady Mira Solen"))

func test_volume_lxxii_private_history_does_not_enter_public_archive_or_campaign_state() -> void:
	var card: Dictionary = _archive_card()
	var public_entry: String = str(card.get("entry", "")).to_lower()
	assert_false(public_entry.contains("private working copy"))
	assert_false(public_entry.contains("secret alliance"))
	var campaign_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	assert_false(campaign_source.to_lower().contains("volume_lxxii"))
	assert_false(campaign_source.contains(RECORD_ID), "A retrospective Archive ID must not become a campaign-state key.")
	assert_gte(CampaignState.SAVE_VERSION, 6)

func test_existing_dossier_and_archive_renderers_expose_the_historical_record() -> void:
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(dossier_source.contains('ch.get("archiveRecordIds", [])'))
	var archive_source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	assert_true(archive_source.contains('declared == "historical-biography"'))
	assert_true(archive_source.contains('return "Historical biography"'))
	assert_true(archive_source.contains("_record_provenance_note"))

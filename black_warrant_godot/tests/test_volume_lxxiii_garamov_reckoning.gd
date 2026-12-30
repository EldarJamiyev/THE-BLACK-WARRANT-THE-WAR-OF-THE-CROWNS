extends GutTest
## Static retrospective-history and public Royal Archive integration for Volume LXXIII.
## The Archive is player-readable history, never NPC memory or a campaign event.

const RECORD_ID := "ext_1100"
const EXPECTED_IDS: Array[String] = ["eldar_garamov", "serella_garamov", "togrul_garamov"]
const PRIMARY_IDS: Dictionary = {
	"eldar_garamov": "ext_548",
	"serella_garamov": "ext_486",
	"togrul_garamov": "ext_1017"
}

func _archive_card() -> Dictionary:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == RECORD_ID:
			return card
	return {}

func test_volume_lxxiii_links_only_the_three_existing_garamov_dossiers() -> void:
	assert_eq(Vault.characters.size(), 134, "Volume LXXIII must not add runtime characters.")
	assert_eq(Vault.story_cards.size(), 1138, "The new read-only historical record extends the Archive to 1,138 cards.")
	var card: Dictionary = _archive_card()
	assert_false(card.is_empty(), "Volume LXXIII must have a Royal Archive record.")
	assert_eq(card.get("entityIds", []), EXPECTED_IDS)
	assert_eq(str(card.get("recordKind", "")), "historical-biography")
	assert_eq(str(card.get("visibility", "")), "public")
	assert_eq(str(card.get("type", "")), "Historical Biography · Three Garamov Dossiers · Pre-Campaign Past-History Collection")
	assert_true((card.get("locationIds", []) as Array).is_empty())
	assert_false(card.has("stages"), "Retrospective history must not create campaign stages.")
	assert_false(card.has("choices"), "Retrospective history must not create player choices.")
	assert_false(card.has("dispatch"), "Retrospective history must not create dispatches.")
	var entry: String = str(card.get("entry", ""))
	assert_true(entry.contains("THE LEFT HAND AND THE SECOND SIGNATURE"))
	assert_true(entry.contains("Serad Veyl"))
	assert_true(entry.contains("left hand was severed at the wrist"))
	assert_true(entry.contains("beheading"))
	assert_true(entry.contains("Bitterglass Custody Warden"))
	assert_true(entry.contains("Toğrul"))
	assert_true(entry.contains("hand used for the custody signatures"))
	assert_true(entry.contains("permanently impaired fine grip"), "The Warden’s injury must remain a lasting physical consequence.")
	assert_true(entry.contains("No present-day encounter"))
	assert_false(entry.contains("Zarek"), "The player-facing Archive must preserve the hidden Warden identity gate.")
	assert_false(str(card.get("keys", "")).contains("Zarek"), "Archive search keys must not leak the hidden Warden name.")
	for character_id: String in EXPECTED_IDS:
		assert_true(Vault.characters_by_id.has(character_id), "Existing dossier must remain: %s" % character_id)
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_eq(str(character.get("primaryArchiveRecordId", "")), str(PRIMARY_IDS[character_id]), "Preserve primary Archive identity: %s" % character_id)
		assert_true((character.get("archiveRecordIds", []) as Array).has(RECORD_ID), "Dossier must expose Volume LXXIII: %s" % character_id)

func test_volume_lxxiii_preserves_the_warden_gate_and_historical_state() -> void:
	var card: Dictionary = _archive_card()
	var entry: String = str(card.get("entry", ""))
	assert_false(entry.contains("Zarek Shivergaol"))
	assert_true(entry.contains("two-source"))
	assert_true(entry.contains("survived"))
	assert_true(entry.contains("Day 1"))
	assert_true(entry.contains("Day-32"))
	assert_gte(CampaignState.SAVE_VERSION, 6)
	var campaign_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	assert_false(campaign_source.to_lower().contains("volume_lxxiii"), "No new campaign controller or chain is permitted.")
	assert_false(campaign_source.contains(RECORD_ID), "The historical Archive ID must not become a dispatch or state key.")
	var manuscript_path: String = Vault.repo_root.path_join("manuscript/character-development/expanded-journeys/73-the-left-hand-and-the-second-signature.md")
	var manuscript: String = FileAccess.get_file_as_string(manuscript_path)
	assert_true(manuscript.contains("No newly staged scene is written."))
	assert_true(manuscript.contains("The Warden survived."))
	assert_true(manuscript.contains("Zarek Shivergaol"))
	assert_true(manuscript.contains("No exact date, site, route, witness, weapon, medical treatment or duration"))
	assert_true(manuscript.contains("SAVE_VERSION = 6"))
	var canon: String = FileAccess.get_file_as_string(Vault.repo_root.path_join("docs/GARAMOV_SECOND_FOUNDING_CANON.md"))
	assert_true(canon.contains("The sentence severed his left hand at the wrist"))
	assert_true(canon.contains("Toğrul assaulted him"))

func test_volume_lxxiii_reuses_existing_dossier_and_archive_renderers() -> void:
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(dossier_source.contains('ch.get("archiveRecordIds", [])'))
	var archive_source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	assert_true(archive_source.contains("_record_provenance_note"))

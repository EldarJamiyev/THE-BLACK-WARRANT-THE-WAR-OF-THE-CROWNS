extends GutTest
## Static retrospective-history and Royal Archive integration for Volume LXXI.
## The record is player-readable history; it must never become a campaign event or NPC memory.

const RECORD_ID := "ext_1098"
const EXPECTED_IDS: Array[String] = ["ysra_hald", "hakon_strom", "eira_hald", "freya_skarsdottir", "haldor_skarn"]
const PRIMARY_IDS: Dictionary = {"ysra_hald":"ext_379","hakon_strom":"ext_1033","eira_hald":"ext_378","freya_skarsdottir":"ext_1050","haldor_skarn":"ext_1037"}

func _archive_card() -> Dictionary:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == RECORD_ID:
			return card
	return {}

func test_volume_lxxi_links_only_the_five_existing_runtime_dossiers() -> void:
	assert_eq(Vault.characters.size(), 134, "Volume LXXI must not add a runtime character.")
	assert_eq(Vault.story_cards.size(), 1100, "Volume LXXII adds one read-only history to the cumulative Archive of 1,100 cards.")
	var card: Dictionary = _archive_card()
	assert_false(card.is_empty(), "Volume LXXI must have a Royal Archive record.")
	assert_eq(card.get("entityIds", []), EXPECTED_IDS)
	assert_eq(str(card.get("recordKind", "")), "historical-biography")
	assert_eq(str(card.get("visibility", "")), "public")
	assert_eq(str(card.get("type", "")), "Historical Biography · Seven Existing Lives · Pre-Campaign Past-History Collection")
	assert_true((card.get("locationIds", []) as Array).is_empty())
	assert_false(card.has("stages"), "Retrospective history must not create campaign stages.")
	assert_false(card.has("choices"), "Retrospective history must not create player choices.")
	assert_false(card.has("dispatch"), "Retrospective history must not create dispatches.")
	var entry: String = str(card.get("entry", ""))
	assert_true(entry.contains("THE SEA DOES NOT READ THE REGISTER"))
	assert_true(entry.contains("copy of the same sounding"))
	assert_true(entry.contains("No present-day scene"))
	assert_false(entry.contains("4,200 SM"))
	assert_false(entry.contains("Upper Keep"))
	for character_id: String in EXPECTED_IDS:
		assert_true(Vault.characters_by_id.has(character_id), "Existing dossier must remain: %s" % character_id)
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_eq(str(character.get("primaryArchiveRecordId", "")), str(PRIMARY_IDS[character_id]), "Preserve primary identity card: %s" % character_id)
		assert_true((character.get("archiveRecordIds", []) as Array).has(RECORD_ID), "Dossier must expose Volume LXXI: %s" % character_id)

func test_historical_supporting_figures_are_not_added_as_runtime_npcs() -> void:
	assert_false(Vault.characters_by_id.has("astrid_kelp_eye"), "Astrid remains a historical supporting figure in this volume.")
	assert_false(Vault.characters_by_id.has("torbjorn_saltbeard"), "Torbjorn remains a historical supporting figure in this volume.")
	var card: Dictionary = _archive_card()
	assert_true(str(card.get("keys", "")).contains("Astrid Kelp-Eye"))
	assert_true(str(card.get("keys", "")).contains("Torbjorn Saltbeard"))

func test_volume_lxxi_does_not_change_campaign_or_save_state() -> void:
	assert_eq(CampaignState.SAVE_VERSION, 6)
	var campaign_source: String = FileAccess.get_file_as_string("res://scripts/campaign_state.gd")
	assert_false(campaign_source.to_lower().contains("volume_lxxi"))
	assert_false(campaign_source.contains(RECORD_ID), "A historical Archive ID must not be used as a dispatch or campaign-state key.")
	var manuscript: String = FileAccess.get_file_as_string(Vault.repo_root.path_join("manuscript/character-development/expanded-journeys/71-the-sea-does-not-read-the-register.md"))
	assert_true(manuscript.contains("No new present-day scene or encounter is written."))
	assert_true(manuscript.contains("No present-day encounter, quest, mission, standalone campaign event"))
	assert_true(manuscript.contains("Eira's earlier chart history in Volume XXI remains"))
	assert_true(manuscript.contains("The earlier empty-berth episode is a separate formative history"))

func test_existing_archive_renderer_exposes_the_historical_record_from_each_dossier() -> void:
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(dossier_source.contains('ch.get("archiveRecordIds", [])'))
	var archive_source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	assert_true(archive_source.contains("_record_provenance_note"))

extends GutTest
## Regression coverage for player-facing dossier completeness and Archive integrity.

func test_roster_has_minimum_player_facing_identity() -> void:
	assert_eq(Vault.characters.size(), 148)
	assert_eq(Vault.story_cards.size(), 1154)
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
		if bool(ch.get("hiddenUntilEvidence", false)):
			assert_true(str(ch.get("primaryArchiveRecordId", "")).is_empty(), "Evidence-gated identities must not leak through a public Archive record: %s" % cid)
		else:
			assert_false(str(ch.get("primaryArchiveRecordId", "")).is_empty(), "Every public roster character needs an Archive record: %s" % cid)


func test_house_garamov_has_twelve_distinct_children_and_visible_day_one_placements() -> void:
	var expected: Array[String] = [
		"serella_garamov", "eldar_garamov", "banu_garamov", "gunay_garamov",
		"damir_garamov", "togrul_garamov", "zarifa_garamov", "rashad_garamov",
		"nargiz_garamov", "shabnam_garamov", "farid_garamov", "gamar_garamov"
	]
	var seen: Dictionary = {}
	for idx: int in range(expected.size()):
		var cid: String = expected[idx]
		var character: Dictionary = Vault.characters_by_id.get(cid, {}) as Dictionary
		assert_false(character.is_empty(), "Canonical sibling missing: %s" % cid)
		assert_eq(str(character.get("familyId", "")), "roderan_elira_children")
		assert_eq(int(character.get("familyOrder", 0)), idx + 1)
		assert_true(character.get("familyParents", []) == ["Roderan Garamov", "Elira Garamov"])
		assert_true(typeof(character.get("summary", null)) == TYPE_STRING)
		assert_true(typeof(character.get("traits", null)) == TYPE_ARRAY)
		if cid not in ["serella_garamov", "eldar_garamov", "togrul_garamov"]:
			assert_gt((character.get("traits", []) as Array).size(), 0, "New sibling must have individual authored traits: %s" % cid)
		assert_true(seen.has(cid) == false)
		seen[cid] = true
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1153"))
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1093"))
		var profile: Dictionary = Vault.get_character_narrative_profile(cid)
		assert_false(profile.is_empty(), "Every sibling needs a public dossier bearing: %s" % cid)
		var location_id: String = str(character.get("locationId", ""))
		var location: Dictionary = Vault.settlements_by_id.get(location_id, {}) as Dictionary
		assert_true((location.get("presentCharacters", []) as Array).has(cid), "Day-1 location must expose sibling %s." % cid)
	var family_archive_found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1153":
			family_archive_found = true
			assert_eq(str(card.get("recordKind", "")), "curated-family-record")
			assert_eq((card.get("entityIds", []) as Array).size(), 12)
	assert_true(family_archive_found, "The family register must be a public Archive record.")
	assert_eq(str(Vault.characters_by_id["gunay_garamov"].get("biographyStatus", "")), "authored-development")
	assert_eq(str(Vault.characters_by_id["gunay_garamov"].get("biography", "")).contains("permanent paralysis"), true)
	assert_false((Vault.characters_by_id["damir_garamov"].get("specialisms", []) as Array).is_empty())
	assert_true(str(Vault.characters_by_id["togrul_garamov"].get("title", "")).to_lower().contains("black thorn") or str(Vault.characters_by_id["togrul_garamov"].get("role", "")).to_lower().contains("champion"))

func test_dynasty_ui_shows_historical_sibling_roll_separately_from_player_heirs() -> void:
	var source: String = FileAccess.get_file_as_string("res://ui/screens/dynasty_tree_ui.gd")
	assert_true(source.contains("THE TWELVE OF HOUSE GARAMOV"))
	assert_true(source.contains("HISTORICAL HOUSEHOLD, NOT PLAYER HEIRS"))
	assert_true(source.contains("_build_household_sibling_roll"))
	var court_source: String = FileAccess.get_file_as_string("res://ui/screens/royal_court.gd")
	assert_true(court_source.contains("garamov_family"))
	assert_true(court_source.contains("familyId"))

func test_histories_beneath_the_seal_archive_record_links_existing_dossiers() -> void:
	var expected: Array[String] = [
		"eldar_garamov", "serella_garamov", "togrul_garamov", "banu_garamov", "gunay_garamov",
		"damir_garamov", "zarifa_garamov", "rashad_garamov", "nargiz_garamov", "shabnam_garamov",
		"farid_garamov", "gamar_garamov", "aliya_jamiyeva", "cassian_garamov", "odran_voss",
		"severic_nhal", "isolde_valemont", "maerwynn_solmere", "darius_varkhan", "roderic_vael",
		"veyra_sorn", "haldor_skarn", "harlan_wycliffe", "ysabet_marlowe", "ilyan_serat"
	]
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1093":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "historical-account")
		assert_eq(str(card.get("visibility", "")), "public")
		assert_true(str(card.get("type", "")).to_lower().contains("historical"))
		assert_eq((card.get("entityIds", []) as Array).size(), expected.size())
		assert_false(card.has("stages"), "Historical biography must not become a campaign chain.")
		assert_false(card.has("choices"), "Historical biography must not add player choices.")
		assert_false(str(card.get("entry", "")).contains("4,200 SM"), "Cassian's protected inquiry must remain private.")
		assert_false(str(card.get("entry", "")).contains("Upper Keep"), "Protected surety details must not leak into public Archive text.")
		for character_id: String in expected:
			assert_true((card.get("entityIds", []) as Array).has(character_id), "Volume LXIX must link %s" % character_id)
	assert_true(found, "Volume LXIX must have a public, read-only Archive record.")
	for character_id: String in expected:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1093"), "%s must expose Volume LXIX in its dossier.")

func test_korvin_is_a_normal_roster_entry_with_his_approved_portrait() -> void:
	assert_true(Vault.characters_by_id.has("korvin_varga"))
	var korvin: Dictionary = Vault.characters_by_id["korvin_varga"] as Dictionary
	assert_eq(str(korvin.get("name", "")), "Korvin Varga")
	assert_eq(str(korvin.get("role", "")), "engineer")
	assert_eq(str(korvin.get("artPath", "")), "assets/art/characters/KORVIN VARGA — “THE FROST-LEDGER”.jpg")
	assert_eq(str(korvin.get("primaryArchiveRecordId", "")), "ext_1016")

func test_requested_character_portraits_are_integrated_into_existing_gameplay() -> void:
	var expected: Dictionary = {
		"corvin_garamov": {"artPath": "assets/art/characters/Lord Corvin Garamov, a collateral noble of House Garamov and private political petitioner who holds no formal office, epithet, or military command.jpg", "locationId": "rimegard"},
		"bastian_harrow": {"artPath": "assets/art/characters/Bastian Harrow.jpg", "locationId": "rimegard"},
		"brenna_wolfwalker": {"artPath": "assets/art/characters/Matriarch Brenna Wolfwalker.jpg", "locationId": "wolfcross"},
		"aldous_barrowman": {"artPath": "assets/art/characters/Reeve Aldous Barrowman.jpg", "locationId": "whitebarrow"}
	}
	for id_v: Variant in expected.keys():
		var character_id: String = str(id_v)
		var spec: Dictionary = expected[id_v] as Dictionary
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_false(character.is_empty(), "The portrait subject must exist in the canonical roster: %s" % character_id)
		var art_path: String = str(spec.get("artPath", ""))
		assert_eq(str(character.get("artPath", "")), art_path, "The dossier must use the supplied canonical portrait: %s" % character_id)
		assert_true(FileAccess.file_exists(Vault.resolve_repo_asset(art_path)), "The canonical portrait file must be present: %s" % art_path)
		var portrait: Texture2D = Vault.load_art_texture(art_path)
		assert_true(portrait != null and portrait.get_width() > 0, "The existing gameplay portrait loader must load the image: %s" % character_id)
		var location_id: String = str(spec.get("locationId", ""))
		assert_eq(str(character.get("locationId", "")), location_id, "The character must remain accessible at the established location: %s" % character_id)
		var settlement: Dictionary = Vault.settlements_by_id.get(location_id, {}) as Dictionary
		assert_true((settlement.get("presentCharacters", []) as Array).has(character_id), "The location's present-notables registry must include %s." % character_id)
		var physically_present: bool = false
		for present_v: Variant in Vault.get_characters_at(location_id):
			if str((present_v as Dictionary).get("id", "")) == character_id:
				physically_present = true
				break
		assert_true(physically_present, "The in-game settlement inspector must be able to find %s." % character_id)
	assert_false(bool(Vault.characters_by_id["corvin_garamov"].get("atBlackthorneDay1", false)), "Corvin must remain outside the Blackthorne Day-1 court-facing roster.")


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
		if bool(ch.get("hiddenUntilEvidence", false)):
			assert_true(str(ch.get("primaryArchiveRecordId", "")).is_empty(), "Hidden identities must remain unlinked until corroborated: %s" % str(ch.get("id", "")))
			continue
		var record_id: String = str(ch.get("primaryArchiveRecordId", ""))
		var found: bool = false
		for card_v: Variant in Vault.story_cards:
			var card: Dictionary = card_v as Dictionary
			if str(card.get("id", "")) == record_id and (card.get("entityIds", []) as Array).has(str(ch.get("id", ""))):
				found = true
				break
		assert_true(found, "Character %s must link to a correctly associated Archive entry" % str(ch.get("id", "")))


func test_price_of_the_causeway_archive_record_links_the_ten_existing_banner_officers() -> void:
	var expected: Array[String] = ["brynn_calder", "benedict_crownhall", "garrick_morn", "corvin_steelwright", "tavian_rusk", "gareth_blackthorn", "oswin_fletcher", "edric_stoneward", "seraphine_ashford", "roderic_vale"]
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1083":
			found = true
			assert_eq(str(card.get("recordKind", "")), "campaign-arc")
			assert_eq((card.get("entityIds", []) as Array).size(), expected.size())
			for character_id: String in expected:
				assert_true((card.get("entityIds", []) as Array).has(character_id), "Causeway Archive record must link %s" % character_id)
	assert_true(found, "The Price of the Causeway must have a player-facing Archive record.")
	for character_id: String in expected:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1083"), "%s must expose the ensemble story in its dossier." % character_id)
		assert_true(str(character.get("biography", "")).contains("VOLUME LXIV"), "%s must carry the new biography direction." % character_id)

func test_nine_lives_archive_record_links_all_nine_existing_characters() -> void:
	var expected: Array[String] = ["torsten_frostmane", "hakon_strom", "verena_bargewell", "brennan_oakhart", "rowena_briar", "edwyn_marr", "helena_veyrmark", "mira_solen", "gideon_marches"]
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1084":
			found = true
			assert_eq(str(card.get("recordKind", "")), "campaign-arc")
			assert_eq((card.get("entityIds", []) as Array).size(), expected.size())
			for character_id: String in expected:
				assert_true((card.get("entityIds", []) as Array).has(character_id), "Volume LXV must link %s" % character_id)
	assert_true(found, "Volume LXV must have a player-facing Archive record.")
	for character_id: String in expected:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_eq(str(character.get("biographyStatus", "")), "authored-development")
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1084"))
		assert_true(str(character.get("biography", "")).contains("VOLUME LXV"), "%s must expose its conditional story direction." % character_id)

func test_evidence_gated_warden_name_is_not_in_public_archive_content() -> void:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		assert_false(str(card.get("entry", "")).contains("Zarek Shivergaol"), "The hidden Warden's personal name must not leak through public Archive text.")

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
			"authored-development": pass
			_: assert_true(false, "Every profile must declare its biography evidence status: %s" % str(ch.get("id", "")))
	var authored_development: int = 0
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		if str(ch.get("biographyStatus", "")) == "authored-development":
			authored_development += 1
	assert_eq(source_backed, 86)
	assert_eq(identity_only, 2)
	assert_eq(authored_development, 60, "Nine new House Garamov siblings add to the 51 existing authored-development dossiers.")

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
		"odran_voss": "Human-source collection",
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
	assert_true(runtime_character_ids.has("evelyne_marcell"), "Evelyne Marcell now has an authored dossier and bounded independent parley.")
	var evelyne: Dictionary = Vault.characters_by_id["evelyne_marcell"] as Dictionary
	var evelyne_reply: String = CampaignState.generate_offline_parley_reply(evelyne, "Discuss the Winter of Broken Measures", "winter_broken_measures")
	assert_true(evelyne_reply.contains("Gratitude is not a seal"), "Evelyne's registered dossier must expose her own voice without granting a new office.")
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
			found = str(card.get("entry", "")).to_lower().contains("the winter ledger")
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



func test_remaining_role_wording_and_authored_biographies_are_distinct() -> void:
	var odran: Dictionary = Vault.characters_by_id["odran_voss"] as Dictionary
	var lucien: Dictionary = Vault.characters_by_id["lucien_veyne"] as Dictionary
	var corvin: Dictionary = Vault.characters_by_id["corvin_steelwright"] as Dictionary
	var garran: Dictionary = Vault.characters_by_id["garran_holt"] as Dictionary
	assert_false(str(odran.get("biography", "")).contains("serves Lucien Veyne in intelligence coordination"))
	assert_true(str(odran.get("biography", "")).contains("supplies assessed reporting to Lucien"))
	assert_false(str(lucien.get("summary", "")).contains("coordinator of intelligence planning"))
	assert_true(str(lucien.get("biography", "")).contains("does not recruit, task or command either collection group"))
	assert_true(str(corvin.get("biography", "")).contains("central armory custodian"))
	assert_true(str(corvin.get("biography", "")).contains("Hadrik Stonehand"))
	assert_false(str(corvin.get("biography", "")).contains("forge craftsmen"))
	assert_true(str(garran.get("biography", "")).contains("administers gate procedures"))
	assert_true(str(garran.get("biography", "")).contains("does not command armed garrisons"))

	for cid: String in ["beatrice_fenwick", "ysoria_vale", "nella_reed"]:
		var ch: Dictionary = Vault.characters_by_id[cid] as Dictionary
		assert_eq(str(ch.get("biographyStatus", "")), "authored-development")
		assert_true(str(ch.get("biography", "")).contains("STORY CRUCIBLE"))
		assert_true(str(ch.get("biography", "")).contains("does not assert an undocumented"))
	var edran: Dictionary = Vault.characters_by_id["edran_thalen"] as Dictionary
	var darian: Dictionary = Vault.characters_by_id["darian_garamov"] as Dictionary
	assert_eq(int(edran.get("age", 0)), 56)
	assert_eq(str(edran.get("biographyStatus", "")), "source-backed")
	assert_true(str(edran.get("biography", "")).contains("poor coordination"))
	assert_true(str(edran.get("biography", "")).contains("does not humiliate a student for honest failure"))
	assert_eq(int(darian.get("age", 0)), 13)
	assert_eq(str(darian.get("biographyStatus", "")), "source-backed")
	assert_true(str(darian.get("biography", "")).contains("3–2 points sparring exhibition"))
	assert_true(str(darian.get("biography", "")).contains("Serella remains the established House heir"))

func test_cassian_public_identity_has_no_confidential_leak() -> void:
	var cassian: Dictionary = Vault.characters_by_id["cassian_garamov"] as Dictionary
	assert_eq(str(cassian.get("title", "")), "Cousin of House Garamov")
	var public_text: String = str(cassian.get("title", "")) + " " + str(cassian.get("summary", "")) + " " + str(cassian.get("biography", "")) + " " + str(cassian.get("specialisms", []))
	assert_false(public_text.to_lower().contains("veiled court"))
	assert_false(public_text.to_lower().contains("severic"))
	assert_false(public_text.to_lower().contains("4,200"))
	var severic: Dictionary = Vault.characters_by_id["severic_nhal"] as Dictionary
	var severic_public: String = str(severic.get("title", "")) + " " + str(severic.get("summary", "")) + " " + str(severic.get("biography", ""))
	assert_false(severic_public.to_lower().contains("cassian"), "Severic's public dossier must not identify his concealed contact.")
	assert_false(severic_public.to_lower().contains("4,200"))
	assert_false(severic_public.to_lower().contains("4,200"))
	assert_false(CampaignState.epistemic_ledger.has("cassian_garamov"), "Cassian's private knowledge must not appear as player-visible dossier knowledge by default.")
	assert_false(CampaignState.epistemic_ledger.has("severic_nhal"), "Severic's private knowledge must not appear as player-visible dossier knowledge by default.")
	var pre_gate_reply: String = CampaignState.generate_offline_parley_reply(cassian, "Tell me about Severic and the Veiled Court.")
	assert_false(pre_gate_reply.to_lower().contains("severic"))
	assert_false(pre_gate_reply.to_lower().contains("veiled court"))
	assert_false(pre_gate_reply.contains("4,200"))
	var public_ids: Array[String] = ["ext_485", "ext_603"]
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if public_ids.has(str(card.get("id", ""))):
			var entry: String = str(card.get("title", "")) + " " + str(card.get("keys", "")) + " " + str(card.get("entry", ""))
			assert_false(entry.to_lower().contains("veiled court"))
			assert_false(entry.to_lower().contains("severic"))
			assert_false(entry.to_lower().contains("4,200"))
		if str(card.get("id", "")) in ["ext_479", "ext_600", "ext_646", "ext_683", "ext_706", "ext_710", "ext_720", "ext_758", "ext_759", "ext_1057"]:
			assert_eq(str(card.get("visibility", "")), "confidential", "Cassian-linked investigation record must be hidden from ordinary Archive access.")

func test_household_and_academy_story_dispatches_are_playable_without_state_inflation() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var backup_speed: int = CampaignState.speed
	var cases: Array = [
		{"day": 9, "id": "household_empty_chair", "character": "ysoria_vale"},
		{"day": 10, "id": "household_missing_glove", "character": "nella_reed"},
		{"day": 12, "id": "academy_mark_will_not_move", "character": "edran_thalen"}
	]
	for case_v: Variant in cases:
		var case_data: Dictionary = case_v as Dictionary
		CampaignState.campaign_day = int(case_data["day"])
		CampaignState.speed = 1
		var captured: Dictionary = {}
		var callback := func(dispatch: Dictionary) -> void:
			captured["dispatch"] = dispatch.duplicate(true)
		CampaignState.dispatch_offered.connect(callback)
		CampaignState._check_frontier_dispatches()
		CampaignState.dispatch_offered.disconnect(callback)
		var dispatch: Dictionary = captured.get("dispatch", {}) as Dictionary
		assert_eq(str(dispatch.get("id", "")), str(case_data["id"]))
		var choices: Array = dispatch.get("choices", []) as Array
		assert_eq(choices.size(), 3)
		var treasury_before: int = CampaignState.treasury_sm
		var grain_before: int = CampaignState.winter_grain_t
		var banner_before: int = CampaignState.black_banner_active
		var trust_before: int = CampaignState.get_character_trust(str(case_data["character"]))
		CampaignState.resolve_dispatch_choice(choices[0] as Dictionary)
		assert_eq(CampaignState.get_character_trust(str(case_data["character"])), mini(100, trust_before + 2))
		assert_eq(CampaignState.treasury_sm, treasury_before, "Character story decisions must not invent or spend money.")
		assert_eq(CampaignState.winter_grain_t, grain_before, "Character story decisions must not create or consume grain.")
		assert_eq(CampaignState.black_banner_active, banner_before, "Character story decisions must not alter sworn strength.")
		assert_true(str((choices[0] as Dictionary).get("note", "")).length() > 20)
	var saved: Dictionary = CampaignState.serialize_state()
	assert_true((saved.get("chronicle", []) as Array).size() >= (backup.get("chronicle", []) as Array).size() + 3)
	CampaignState.deserialize_state(backup)
	CampaignState.speed = backup_speed

func test_new_character_story_cards_are_linked_to_the_correct_dossiers() -> void:
	var card_by_id: Dictionary = {}
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		card_by_id[str(card.get("id", ""))] = card
	assert_true(card_by_id.has("ext_1055"))
	assert_true(card_by_id.has("ext_1056"))
	assert_true(card_by_id.has("ext_1057"))
	var household_ids: Array[String] = ["beatrice_fenwick", "ysoria_vale", "nella_reed"]
	for cid: String in household_ids:
		var ch: Dictionary = Vault.characters_by_id[cid] as Dictionary
		assert_true((ch.get("archiveRecordIds", []) as Array).has("ext_1055"), "Household development card must be linked from %s." % cid)
	var academy_ids: Array[String] = ["edran_thalen", "darian_garamov"]
	for cid: String in academy_ids:
		var ch: Dictionary = Vault.characters_by_id[cid] as Dictionary
		assert_true((ch.get("archiveRecordIds", []) as Array).has("ext_1056"), "Academy/family story card must be linked from %s." % cid)
	var cassian: Dictionary = Vault.characters_by_id["cassian_garamov"] as Dictionary
	assert_true((cassian.get("archiveRecordIds", []) as Array).has("ext_1057"), "The confidential inquiry must be discoverable through Cassian's dossier after access is granted.")
	for pair: Array in [["ext_1055", household_ids], ["ext_1056", academy_ids]]:
		var card: Dictionary = card_by_id[str(pair[0])] as Dictionary
		var ids: Array = pair[1] as Array
		for cid_v: Variant in ids:
			assert_true((card.get("entityIds", []) as Array).has(str(cid_v)))

func test_cassian_inquiry_requires_two_independent_verified_evidence_kinds_and_saves() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var backup_speed: int = CampaignState.speed
	CampaignState.cassian_inquiry = { "evidence": [], "offered_days": [] }
	assert_false(CampaignState.has_cassian_inquiry_access())
	assert_eq(CampaignState.get_cassian_confidential_summary(), "", "The 4,200 SM surety and correspondence remain sealed before both independent sources are verified.")
	var unopened_cassian: Dictionary = Vault.characters_by_id.get("cassian_garamov", {}) as Dictionary
	var pre_evidence_reply: String = CampaignState.generate_offline_parley_reply(unopened_cassian, "Tell me about Severic and the surety", "cassian_inquiry").to_lower()
	assert_false(pre_evidence_reply.contains("4,200") or pre_evidence_reply.contains("2,100") or pre_evidence_reply.contains("forty-two bales"), "Ordinary parley must not disclose the hidden debt before the two-source gate.")
	assert_false(CampaignState.record_cassian_evidence("arbitrary_story_rumour", "a convenient unverified rumour", 0.99, true), "Only the two named independently authenticated evidence types may be accepted.")
	assert_false(CampaignState.record_cassian_evidence("factor_account_ledger", "fabricated factor ledger", 0.80, true), "An approved evidence label with invented provenance must not be accepted.")
	assert_false(CampaignState.record_cassian_evidence("factor_account_ledger", "Merchant-factor original account ledger cross-checked against a separately retained notarial duplicate; four promissory notes and their 4,200 SM total match.", 0.90, false))
	assert_false(CampaignState.record_cassian_evidence("factor_account_ledger", "Merchant-factor original account ledger cross-checked against a separately retained notarial duplicate; four promissory notes and their 4,200 SM total match.", 0.71, true))
	assert_true(CampaignState.record_cassian_evidence("factor_account_ledger", "Merchant-factor original account ledger cross-checked against a separately retained notarial duplicate; four promissory notes and their 4,200 SM total match.", 0.80, true))
	assert_false(CampaignState.has_cassian_inquiry_access(), "One source must not disclose the private file.")
	assert_false(CampaignState.record_cassian_evidence("factor_account_ledger", "a second copy of the same kind", 0.95, true), "Duplicate evidence kinds must not increase the threshold.")
	assert_false(CampaignState.record_cassian_evidence("carrier_correspondence_copy", "A carrier's forged dispatch copy", 0.78, true))
	assert_false(CampaignState.record_cassian_evidence("carrier_correspondence_copy", "A carrier's separately retained dispatch copy was matched to the independent gate-stamp register and the dated receipt sequence.", 0.70, true))
	assert_true(CampaignState.record_cassian_evidence("carrier_correspondence_copy", "A carrier's separately retained dispatch copy was matched to the independent gate-stamp register and the dated receipt sequence.", 0.78, true))
	assert_true(CampaignState.has_cassian_inquiry_access())
	var confidential_summary: String = CampaignState.get_cassian_confidential_summary()
	for required: String in ["four promissory instruments", "4,200 SM", "first two", "2,100 SM", "within thirty days", "forty-two bales", "Factor Hollen", "Factor Merrin", "12,000 SM", "1,900-tonne", "not proof that Merrin was Nhal's agent"]:
		assert_true(confidential_summary.to_lower().contains(required.to_lower()), "The sealed finding must distinguish the four-note maturity, blocked wool redemption and separate Merrin warning: %s" % required)
	var cassian: Dictionary = Vault.characters_by_id.get("cassian_garamov", {}) as Dictionary
	assert_false(cassian.is_empty())
	var evidence_reply: String = CampaignState.generate_offline_parley_reply(cassian, "Explain the surety and the creditor letters", "cassian_inquiry")
	for required: String in ["four instruments", "4,200 marks", "first pair", "2,100", "thirty days", "forty-two bales", "Merrin was part of that bargain"]:
		assert_true(evidence_reply.to_lower().contains(required.to_lower()), "Cassian's evidence-gated parley must address the verified sequence: %s" % required)
	var snapshot: Dictionary = CampaignState.serialize_state()
	assert_gte(int(snapshot.get("save_version", 0)), 6)
	assert_true(CampaignState.deserialize_state(snapshot))
	assert_true(CampaignState.has_cassian_inquiry_access(), "The two-source finding must survive save/load.")
	var forged: Dictionary = snapshot.duplicate(true)
	forged["cassian_inquiry"] = {
		"evidence": [
			{"kind": "fabricated_source_one", "provenance": "same story, first copy", "confidence": 0.99, "verified": true},
			{"kind": "fabricated_source_two", "provenance": "same story, second copy", "confidence": 0.99, "verified": true}
		],
		"offered_days": []
	}
	assert_true(CampaignState.deserialize_state(forged))
	assert_false(CampaignState.has_cassian_inquiry_access(), "A forged save containing unsupported evidence kinds must not unlock the secret.")
	var fabricated_provenance: Dictionary = snapshot.duplicate(true)
	fabricated_provenance["cassian_inquiry"] = {
		"evidence": [
			{"kind": "factor_account_ledger", "provenance": "fabricated factor ledger", "confidence": 0.80, "verified": true, "recorded_day": CampaignState.campaign_day},
			{"kind": "carrier_correspondence_copy", "provenance": "fabricated carrier copy", "confidence": 0.78, "verified": true, "recorded_day": CampaignState.campaign_day}
		],
		"offered_days": []
	}
	assert_true(CampaignState.deserialize_state(fabricated_provenance))
	assert_false(CampaignState.has_cassian_inquiry_access(), "A save with approved labels but fabricated provenance must not unlock the secret.")
	assert_true(CampaignState.deserialize_state(snapshot))
	assert_true(CampaignState.has_cassian_inquiry_access())
	var legacy: Dictionary = snapshot.duplicate(true)
	legacy["save_version"] = 5
	legacy.erase("cassian_inquiry")
	assert_true(CampaignState.deserialize_state(legacy), "Existing v5 saves must remain loadable.")
	assert_false(CampaignState.has_cassian_inquiry_access(), "Pre-inquiry saves must not inherit later evidence.")
	CampaignState.deserialize_state(backup)
	CampaignState.speed = backup_speed

func test_cassian_evidence_gate_is_preserved_without_postopening_dispatch() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var backup_speed: int = CampaignState.speed
	CampaignState.campaign_day = 1
	CampaignState.speed = 1
	CampaignState.cassian_inquiry = {"evidence": [], "offered_days": []}
	var chronicle_start: int = CampaignState.chronicle.size()
	for day: int in [5, 8, 11]:
		CampaignState.campaign_day = day
		var captured: Array[Dictionary] = []
		var callback := func(dispatch: Dictionary) -> void:
			captured.append(dispatch.duplicate(true))
		CampaignState.dispatch_offered.connect(callback)
		CampaignState._check_frontier_dispatches()
		CampaignState.dispatch_offered.disconnect(callback)
		assert_eq(captured.size(), 0, "The former Day-%d inquiry trigger is retired after the Day-1 opening." % day)
	CampaignState.campaign_day = 1
	assert_true(CampaignState.record_cassian_evidence(
		"factor_account_ledger",
		CampaignState.CASSIAN_EVIDENCE_PROVENANCE["factor_account_ledger"],
		0.80,
		true
	), "A correctly authenticated first source remains recordable.")
	assert_eq(CampaignState.cassian_inquiry_evidence_count(), 1)
	assert_false(CampaignState.has_cassian_inquiry_access(), "One source must not unlock confidential access.")
	assert_false(CampaignState.record_cassian_evidence(
		"factor_account_ledger",
		CampaignState.CASSIAN_EVIDENCE_PROVENANCE["factor_account_ledger"],
		0.80,
		true
	), "A duplicate source cannot count as independent corroboration.")
	assert_false(CampaignState.record_cassian_evidence(
		"carrier_correspondence_copy",
		"forged provenance",
		0.78,
		true
	), "A forged provenance string cannot unlock the second source.")
	assert_true(CampaignState.record_cassian_evidence(
		"carrier_correspondence_copy",
		CampaignState.CASSIAN_EVIDENCE_PROVENANCE["carrier_correspondence_copy"],
		0.78,
		true
	), "The independently authenticated second source remains recordable.")
	assert_true(CampaignState.has_cassian_inquiry_access(), "Confidential access still requires two distinct authenticated sources.")
	var summary: String = CampaignState.get_cassian_confidential_summary()
	assert_true(summary.contains("4,200 SM"))
	assert_false(summary.is_empty())
	var new_chronicle_entries: Array = CampaignState.chronicle.slice(chronicle_start)
	for entry_v: Variant in new_chronicle_entries:
		var public_chronicle: String = str(entry_v).to_lower()
		for forbidden: String in ["cassian", "severic", "veiled court", "4,200"]:
			assert_false(public_chronicle.contains(forbidden), "The private inquiry must not enter the public Chronicle: %s" % forbidden)
	var snapshot: Dictionary = CampaignState.serialize_state()
	assert_gte(int(snapshot.get("save_version", 0)), 6)
	assert_true(CampaignState.deserialize_state(snapshot))
	assert_true(CampaignState.has_cassian_inquiry_access(), "Both authenticated sources must survive save/load.")
	# A stale legacy inquiry choice after opening must not create evidence or spend silver.
	CampaignState.treasury_sm = 1000
	CampaignState.resolve_dispatch_choice({"cassian_evidence": "carrier_correspondence_copy", "sm": -12})
	assert_eq(CampaignState.treasury_sm, 1000)
	assert_eq(CampaignState.cassian_inquiry_evidence_count(), 2)
	CampaignState.deserialize_state(backup)
	CampaignState.speed = backup_speed

func test_cassian_confidential_archive_record_preserves_the_four_note_and_distinct_factor_roles() -> void:
	var sealed_record: Dictionary = {}
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1057":
			sealed_record = card
			break
	assert_false(sealed_record.is_empty(), "The existing confidential Cassian inquiry record must remain registered.")
	assert_eq(str(sealed_record.get("visibility", "")), "confidential", "The inquiry must remain hidden until the existing two-source gate.")
	assert_eq(str(sealed_record.get("recordKind", "")), "confidential-campaign-inquiry")
	var entry: String = str(sealed_record.get("entry", "")).to_lower()
	for required: String in ["four promissory instruments", "4,200 sm", "first two", "2,100 sm", "within thirty days", "factor hollen", "forty-two bales", "factor merrin", "12,000 sm", "1,900-tonne", "not proof that merrin was nhal's agent"]:
		assert_true(entry.contains(required), "The sealed Archive record must preserve the exact creditor chain and role distinction: %s" % required)
	assert_true((sealed_record.get("entityIds", []) as Array).has("cassian_garamov"))
	assert_true((sealed_record.get("entityIds", []) as Array).has("severic_nhal"))

func test_confidential_archive_and_character_topics_are_gated_and_connected() -> void:
	var archive_source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	var court_source: String = FileAccess.get_file_as_string("res://ui/screens/royal_court.gd")
	assert_true(archive_source.contains("has_cassian_inquiry_access"), "Archive list and card open paths must check confidential access.")
	assert_true(dossier_source.contains("has_cassian_inquiry_access"), "Character-linked confidential cards must check access.")
	assert_true(dossier_source.contains("authored-development"), "Dossiers must distinguish authored present-tense development from verified history.")
	assert_true(court_source.contains("household_story"))
	assert_true(court_source.contains("academy_lesson"))
	var household_reply: String = CampaignState.generate_offline_parley_reply(Vault.characters_by_id["beatrice_fenwick"], "Discuss a reception", "household_story")
	var academy_reply: String = CampaignState.generate_offline_parley_reply(Vault.characters_by_id["edran_thalen"], "Discuss lessons", "academy_lesson")
	assert_true(household_reply.to_lower().contains("precedence"))
	assert_true(academy_reply.contains("Eleven strong marks"))

func test_odran_severic_rivalry_card_is_public_safe_and_linked_to_both_dossiers() -> void:
	var rivalry_card: Dictionary = {}
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1059":
			rivalry_card = card
			break
	assert_false(rivalry_card.is_empty(), "The Odran–Severic rivalry must have a searchable Archive record.")
	assert_eq(str(rivalry_card.get("title", "")), "The Ledger War — Odran Voss and Severic Nhal")
	assert_eq(rivalry_card.get("entityIds", []), ["odran_voss", "severic_nhal"])
	var public_entry: String = str(rivalry_card.get("entry", "")).to_lower()
	for forbidden: String in ["cassian", "4,200", "surety", "upper keep", "promissory"]:
		assert_false(public_entry.contains(forbidden), "The public rivalry record must not expose the protected Cassian inquiry: %s" % forbidden)
	for cid: String in ["odran_voss", "severic_nhal"]:
		var character: Dictionary = Vault.characters_by_id[cid] as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1059"), "The rivalry dossier must be linked from %s." % cid)

func test_odran_severic_counter_watch_is_archive_only_and_public_safe() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var backup_speed: int = CampaignState.speed
	for day: int in [13, 14]:
		CampaignState.campaign_day = day
		CampaignState.speed = 1
		var captured: Array[Dictionary] = []
		var callback := func(dispatch: Dictionary) -> void:
			captured.append(dispatch.duplicate(true))
		CampaignState.dispatch_offered.connect(callback)
		CampaignState._check_frontier_dispatches()
		CampaignState.dispatch_offered.disconnect(callback)
		assert_eq(captured.size(), 0, "The former Day-%d Iron Trinity/Counter-Watch trigger is retired." % day)
	CampaignState.campaign_day = 1
	CampaignState.treasury_sm = 1000
	CampaignState.rivalry_state = {"response": "", "odran_nhal_response": ""}
	var trust_before: int = CampaignState.get_character_trust("odran_voss")
	CampaignState.resolve_dispatch_choice({
		"odran_nhal_choice": "sealed_audit",
		"sm": -60,
		"trust_character": "odran_voss",
		"trust_delta": 2
	})
	assert_eq(str(CampaignState.rivalry_state.get("odran_nhal_response", "")), "")
	assert_eq(CampaignState.treasury_sm, 1000, "A stale Counter-Watch choice cannot spend silver.")
	assert_eq(CampaignState.get_character_trust("odran_voss"), trust_before, "A stale story choice cannot alter directed trust.")
	assert_gte(int(CampaignState.serialize_state().get("save_version", 0)), 6, "No save-schema bump is required.")
	var snapshot: Dictionary = CampaignState.serialize_state()
	assert_true(CampaignState.deserialize_state(snapshot))
	assert_eq(str(CampaignState.rivalry_state.get("odran_nhal_response", "")), "")
	var odran: Dictionary = Vault.characters_by_id["odran_voss"] as Dictionary
	var reply: String = CampaignState.generate_offline_parley_reply(odran, "Explain the long rivalry with Severic Nhal", "odran_nhal_rivalry").to_lower()
	assert_true(reply.contains("severic") or reply.contains("odran"), "Odran's public parley must retain his existing rivalry context.")
	for forbidden: String in ["cassian", "4,200", "surety", "upper keep", "promissory"]:
		assert_false(reply.contains(forbidden), "Odran's public parley must not reveal the protected Cassian file: %s" % forbidden)
	CampaignState.deserialize_state(backup)
	CampaignState.speed = backup_speed

func test_ten_witnesses_archive_record_links_all_ten_characters() -> void:
	var expected: Array[String] = ["torvan_keld", "alistair_penrose", "hugh_fenmere", "edric_stoneward", "garrick_morn", "caelia_varden", "khasar_tegin", "dain_orrow", "haakon_greywake", "ilyan_serat"]
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1080":
			found = true
			assert_eq(str(card.get("recordKind", "")), "campaign-arc")
			for character_id: String in expected:
				assert_true((card.get("entityIds", []) as Array).has(character_id), "Ten Witnesses Archive record must link %s" % character_id)
	assert_true(found, "Ten Witnesses must have a player-facing Archive record.")



func test_salt_mire_archive_record_links_aliya_eldar_mara_and_existing_locations() -> void:
	var expected: Array[String] = ["aliya_jamiyeva", "eldar_garamov", "mara_venn"]
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1082":
			found = true
			assert_eq(str(card.get("recordKind", "")), "campaign-arc")
			assert_eq(card.get("locationIds", []), ["blackthorne_keep", "redmill_market"])
			for character_id: String in expected:
				assert_true((card.get("entityIds", []) as Array).has(character_id))
	assert_true(found, "The Salt-Mire inquiry must have a player-facing Archive record.")
	for character_id: String in expected:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1082"), "%s must link to the Salt-Mire inquiry." % character_id)


func test_unpaid_price_archive_record_links_ten_existing_characters_and_dossiers() -> void:
	var expected: Array[String] = [
		"mirena_vaust", "edric_aldricson", "zahra_khalid", "albrecht_silvermint", "valric_thornwall",
		"oswin_ironholt", "cedric_ashbourne", "lysa_quill", "hakon_strom", "seraphine_varkhan"
	]
	var expected_locations: Array[String] = ["valedorn_city", "aurevannis", "silvercross", "the_monolith", "ironvale", "krakens_reach"]
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1085":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "campaign-arc")
		assert_eq(card.get("entityIds", []), expected)
		assert_eq(card.get("locationIds", []), expected_locations)
	for character_id: String in expected:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1085"), "%s dossier must link to Volume LXVI." % character_id)
	assert_true(found, "The Unpaid Price of Power must have a player-facing Archive record.")


func test_unsettled_accounts_historical_collection_links_all_ten_dossiers() -> void:
	var expected: Array[String] = [
		"eldar_garamov", "cassian_garamov", "serella_garamov", "aliya_jamiyeva", "isolde_valemont",
		"maerwynn_solmere", "severic_nhal", "ysabet_marlowe", "rhela_taryn", "harlan_wycliffe"
	]
	var found_card: Dictionary = {}
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1092":
			found_card = card
			break
	assert_false(found_card.is_empty(), "The historical collection must have a player-facing Archive record.")
	assert_eq(str(found_card.get("recordKind", "")), "historical-biography")
	assert_eq(str(found_card.get("visibility", "")), "public")
	assert_eq(found_card.get("entityIds", []), expected)
	assert_false(found_card.has("locationIds"), "A retrospective biography must not invent a campaign location.")
	var entry: String = str(found_card.get("entry", ""))
	for required: String in ["THE HALF-TALLY", "THE CHARTER WITHOUT A WITNESS", "THE ROAD THAT REMEMBERS", "THE RIGHT TO SPEAK", "THE FAMILY THE REGISTER CANNOT CONTAIN"]:
		assert_true(entry.contains(required), "The Archive entry must contain the connected past-history cycle: %s" % required)
	for forbidden: String in ["4,200", "Upper Keep", "promissory notes"]:
		assert_false(entry.to_lower().contains(forbidden.to_lower()), "The public historical Archive must not disclose protected Cassian evidence: %s" % forbidden)
	for character_id: String in expected:
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1092"), "%s dossier must link to the historical collection." % character_id)
	var rhela: Dictionary = Vault.characters_by_id.get("rhela_taryn", {}) as Dictionary
	assert_eq(str(rhela.get("biographyStatus", "")), "source-backed")
	assert_true(str(rhela.get("biography", "")).contains("Troutmarket"), "Rhela's dossier must expose her existing source-backed biography.")


func test_ledger_of_borrowed_voices_archive_record_links_six_existing_dossiers() -> void:
	var expected: Array[String] = [
		"aveline_dorr", "halric_sorne", "kerran_vale", "mira_solen", "edwyn_marr", "gideon_marches"
	]
	var found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) != "ext_1099":
			continue
		found = true
		assert_eq(str(card.get("recordKind", "")), "historical-biography")
		assert_eq(str(card.get("visibility", "")), "public")
		assert_true(str(card.get("type", "")).to_lower().contains("historical"))
		assert_eq(card.get("entityIds", []), expected)
		assert_false(card.has("stages"), "Volume LXXII must not become a campaign chain.")
		assert_false(card.has("choices"), "Volume LXXII must not add player choices.")
		assert_false(card.has("dispatch"), "Volume LXXII must not add dispatches.")
		var entry: String = str(card.get("entry", ""))
		assert_true(entry.contains("THE LEDGER OF BORROWED VOICES"))
		assert_false(entry.to_lower().contains("private working copy"), "Private custody material must not leak into the public Archive abstract.")
		assert_false(entry.to_lower().contains("secret alliance"), "The private Mira–Gideon history must not leak into the public Archive abstract.")
		assert_true(entry.contains("No new character"))
	assert_true(found, "Volume LXXII must have one public, read-only Royal Archive record.")
	assert_eq(Vault.characters.size(), 148, "Volume LXXII must preserve the existing canonical roster.")
	for character_id: String in expected:
		assert_true(Vault.characters_by_id.has(character_id), "Existing dossier must remain: %s" % character_id)
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1099"), "%s must expose Volume LXXII in its dossier." % character_id)
		assert_false(str(character.get("primaryArchiveRecordId", "")).is_empty(), "Existing primary Archive identity must remain unchanged: %s" % character_id)

 
func test_black_warrant_epithet_and_doctrine_are_distinct_and_dossier_linked() -> void:
	var eldar: Dictionary = Vault.characters_by_id.get("eldar_garamov", {}) as Dictionary
	assert_false(eldar.is_empty(), "Eldar's canonical dossier must exist")
	assert_true((eldar.get("archiveRecordIds", []) as Array).has("ext_403"), "Eldar's dossier must expose the distinct Black Warrant doctrine record")
	assert_eq(str(eldar.get("primaryArchiveRecordId", "")), "ext_548", "Eldar's primary Archive identity must remain unchanged")

	var doctrine: Dictionary = {}
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_403":
			doctrine = card
			break
	assert_false(doctrine.is_empty(), "The sovereign Black Warrant doctrine must remain in the in-game Archive")
	assert_eq(str(doctrine.get("title", "")), "Black Warrant — Sovereign Wartime Doctrine")
	assert_eq(str(doctrine.get("type", "")), "World Lore / Doctrine")
	assert_true((doctrine.get("entityIds", []) as Array).has("eldar_garamov"), "The doctrine must be discoverable from Eldar's character record")
	var entry: String = str(doctrine.get("entry", ""))
	assert_true(entry.contains("public epithet"), "The character epithet and the sovereign order must be distinguished")
	assert_true(entry.contains("designated armed formations that continue fighting inside the Domain"), "No-quarter scope must remain limited to armed formations still fighting inside the Domain")
	assert_true(entry.contains("Civilians, unarmed persons and unrelated noncombatants are not targets"), "Civilians and noncombatants must remain protected")
	assert_true(entry.contains("those who surrender are disarmed, registered and protected under custody rules"), "Surrender must end active-target status and provide custody protection")
	assert_true(entry.contains("Ordinary service in the enemy host is not proof of individual guilt"), "Individual guilt must remain evidence-based")
	assert_true(entry.contains("1,000 sworn members"), "The doctrine must preserve the Banner's authorised strength limit")

	var dossier := CharacterDossierBook.new()
	var linked_cards: Array = dossier._find_character_archive_cards(eldar)
	dossier.free()
	var visible_doctrine: bool = false
	for card_v: Variant in linked_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_403":
			visible_doctrine = true
			break
	assert_true(visible_doctrine, "The existing in-game character dossier Archive renderer must expose the doctrine record")


func test_all_character_aptitudes_have_eight_explanations_and_a_calibration_class() -> void:
	var raw: String = FileAccess.get_file_as_string("res://data/characters.json")
	var parsed: Dictionary = JSON.parse_string(raw) as Dictionary
	var methodology: Dictionary = parsed.get("dossierStatMethodology", {}) as Dictionary
	assert_eq(int(methodology.get("schemaVersion", 0)), 3, "The complete eight-attribute reassessment methodology must be versioned.")
	assert_true(str(methodology.get("status", "")).contains("not campaign"), "The profile must be explicitly separated from campaign simulation.")
	var keys: Array[String] = ["honour", "command", "martial", "intelligence", "diplomacy", "intrigue", "stewardship", "resolve"]
	var aptitude_attributes: Dictionary = methodology.get("attributes", {}) as Dictionary
	var intelligence_definition: Dictionary = aptitude_attributes.get("intelligence", {}) as Dictionary
	assert_true(str(intelligence_definition.get("measures", "")).contains("reasoning"), "Intelligence must define cognitive reasoning.")
	assert_eq(Vault.characters.size(), 148)
	for ch_v: Variant in Vault.characters:
		var ch: Dictionary = ch_v as Dictionary
		var cid: String = str(ch.get("id", ""))
		var stats: Dictionary = ch.get("dossierStats", {}) as Dictionary
		var rationales: Dictionary = ch.get("dossierStatsRationales", {}) as Dictionary
		var runtime_stats: Dictionary = ch.get("stats", {}) as Dictionary
		assert_false(runtime_stats.has("intelligence"), "%s must keep Intelligence in dossierStats only, not campaign runtime stats." % cid)
		assert_eq(int(ch.get("dossierStatsReassessmentVersion", 0)), 3, "%s must be included in the complete v3 reassessment." % cid)
		assert_eq(stats.size(), keys.size(), "%s must have exactly eight editorial attributes." % cid)
		assert_eq(rationales.size(), keys.size(), "%s must explain all eight attributes." % cid)
		assert_true(["source-backed", "authored-development", "identity-and-office-only"].has(str(ch.get("dossierStatsEvidenceClass", ""))), "%s needs an evidence class." % cid)
		for key: String in keys:
			var score: int = int(stats.get(key, -1))
			assert_gte(score, 0, "%s.%s must be non-negative." % [cid, key])
			assert_lte(score, 99, "%s.%s must not exceed the established human ceiling." % [cid, key])
			var rationale: String = str(rationales.get(key, ""))
			assert_gte(rationale.length(), 150, "%s.%s needs a complete evidence-led explanation." % [cid, key])
			assert_true(rationale.begins_with("%d/100" % score), "%s.%s explanation must match its displayed score." % [cid, key])
			assert_true(rationale.contains("Subject: %s." % str(ch.get("name", ""))), "%s.%s must identify the assessed character." % [cid, key])
			assert_true(rationale.contains("Measure:") and rationale.contains("Evidence:") and rationale.contains("Why:") and rationale.contains("Confidence:"), "%s.%s must define, evidence and qualify its assessment." % [cid, key])
		if str(ch.get("dossierStatsEvidenceClass", "")) == "identity-and-office-only":
			for key: String in keys:
				assert_eq(int(stats.get(key, -1)), 50, "Office-only identities stay unassessed at the neutral midpoint.")
				assert_true(str(rationales.get(key, "")).contains("unassessed baseline"), "An unknown profile must explain its neutral baseline.")
	var eldar: Dictionary = Vault.characters_by_id.get("eldar_garamov", {}) as Dictionary
	for key: String in keys:
		assert_eq(int((eldar.get("dossierStats", {}) as Dictionary).get(key, -1)), 99, "Eldar's peak-human dossier canon must remain 99/100.")
	assert_eq((Vault.characters_by_id.get("vhalzareth", {}) as Dictionary).get("dossierStatsEvidenceClass", ""), "identity-and-office-only")
	assert_eq(int(((eldar.get("peakCanon", {}) as Dictionary).get("intelligence", -1))), 99, "Eldar's established peak-human Intelligence canon must remain 99/100.")
	assert_false((eldar.get("stats", {}) as Dictionary).has("intelligence"), "The new Intelligence assessment must stay out of campaign runtime stats.")
	assert_eq(int((eldar.get("dossierStats", {}) as Dictionary).get("intelligence", -1)), 99, "Eldar's dossier Intelligence must preserve his established 99/100 canon.")
	var aliya: Dictionary = Vault.characters_by_id.get("aliya_jamiyeva", {}) as Dictionary
	var aliya_stats: Dictionary = aliya.get("dossierStats", {}) as Dictionary
	assert_eq(int(aliya_stats.get("honour", -1)), 82, "Aliya's honour must reflect her recorded integrity and independence.")
	assert_eq(int(aliya_stats.get("command", -1)), 77, "Aliya's command must reflect her bounded civil-regency remit.")
	assert_eq(int(aliya_stats.get("martial", -1)), 50, "Aliya's martial rating must remain neutral without personal combat evidence.")
	assert_eq(int(aliya_stats.get("diplomacy", -1)), 76, "Aliya's diplomacy must reflect civil representation without claiming proven treaty mastery.")
	assert_eq(int(aliya_stats.get("intrigue", -1)), 55, "Aliya's intrigue must not be invented from discretion alone.")
	assert_eq(int(aliya_stats.get("stewardship", -1)), 78, "Aliya's stewardship must reflect her bounded accounts and stores remit.")
	assert_eq(int(aliya_stats.get("resolve", -1)), 78, "Aliya's resolve must reflect her documented patience and confidence.")
	assert_true(str((aliya.get("dossierStatsRationales", {}) as Dictionary).get("command", "")).to_lower().contains("first civil regent"), "Aliya's command rationale must cite her bounded civil-regency responsibility.")
	assert_true(str((aliya.get("dossierStatsRationales", {}) as Dictionary).get("martial", "")).contains("No direct martial feat"), "Aliya's neutral martial rating must not be presented as a weakness.")
	var odran: Dictionary = Vault.characters_by_id.get("odran_voss", {}) as Dictionary
	assert_eq(int((odran.get("dossierStats", {}) as Dictionary).get("intrigue", -1)), 96, "Odran's source-handling and counterintelligence profile must be recognised.")
	assert_eq(int((odran.get("dossierStats", {}) as Dictionary).get("martial", -1)), 35, "Odran's intelligence office must not be mistaken for personal combat mastery.")
	assert_eq(int((odran.get("dossierStats", {}) as Dictionary).get("intelligence", -1)), 89, "Odran's analytical source evaluation must be recognised separately from covert collection.")
	assert_true(str((odran.get("dossierStatsRationales", {}) as Dictionary).get("intelligence", "")).contains("analytical judgment"), "Odran's Intelligence rationale must explain cognitive assessment, not merely his office.")


func test_court_and_dossier_render_all_eight_aptitudes_with_explanations() -> void:
	var court_source: String = FileAccess.get_file_as_string("res://ui/screens/royal_court.gd")
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(court_source.contains("GridContainer.new()"), "The Court must lay out all seven stats without compressing them into five tiles.")
	assert_true(court_source.contains("dossierStatsRationales"), "The Court must use the character-specific explanation data.")
	assert_true(court_source.contains("INTELLIGENCE"), "The Royal Court must render Intelligence as the eighth aptitude.")
	assert_true(court_source.contains("_build_stats_explanation_text"), "The Court must expose readable score explanations.")
	assert_true(dossier_source.contains("_make_dossier_stat_assessment"), "The dossier must render the full assessment.")
	assert_true(dossier_source.contains("dossierStatsRationales"), "The dossier must show each character's rationale.")
	assert_true(dossier_source.contains("INTELLIGENCE"), "The character dossier must render the Intelligence evidence card.")
	assert_true(dossier_source.contains("III. Secrets & Intelligence"), "The dossier section order must remain sequential.")


func test_public_character_bearings_are_registered_and_do_not_mutate_campaign_state() -> void:
	var profiles: Dictionary = Vault.character_narrative_profiles_by_character
	assert_true(profiles.size() >= 65, "The priority cast and institutional leads need public-facing bearings.")
	var seen: Dictionary = {}
	for id_v: Variant in profiles.keys():
		var character_id: String = str(id_v)
		assert_false(seen.has(character_id), "Narrative profile IDs must be unique: %s" % character_id)
		seen[character_id] = true
		assert_true(Vault.characters_by_id.has(character_id), "Every bearing must resolve to a canonical character: %s" % character_id)
		var profile: Dictionary = Vault.get_character_narrative_profile(character_id)
		for field_name: String in ["publicMandate", "independentPriority", "visiblePressure", "decisionApproach"]:
			assert_false(str(profile.get(field_name, "")).strip_edges().is_empty(), "%s needs %s." % [character_id, field_name])
		for forbidden_field: String in ["secret", "privateSecret", "hiddenMotive", "futureOutcome", "authorOnly", "relationshipDelta", "campaignChoice"]:
			assert_false(profile.has(forbidden_field), "%s must not expose author-only or state-changing data." % character_id)

	var eldar: Dictionary = Vault.get_character_narrative_profile("eldar_garamov")
	assert_true(str(eldar.get("publicMandate", "")).contains("Compact"))
	assert_true(str(eldar.get("decisionApproach", "")).contains("evidence"))
	var togrul: Dictionary = Vault.get_character_narrative_profile("togrul_garamov")
	assert_true(str(togrul.get("publicMandate", "")).contains("household champion"))
	assert_eq(CampaignState.get_relationship_axis_value("togrul_garamov", "eldar_garamov", "loyalty"), 100)
	assert_eq(CampaignState.SAVE_VERSION, 7, "Read-only character bearings must not require a save migration.")

	var before: Dictionary = CampaignState.serialize_state()
	Vault.get_character_narrative_profile("aliya_jamiyeva")
	Vault.get_character_narrative_profile("severic_nhal")
	assert_eq(CampaignState.serialize_state(), before, "Reading character bearings must not mutate campaign state.")

	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	assert_true(dossier_source.contains("Character Bearings · Public Role & Priorities"))
	assert_true(dossier_source.contains("PUBLIC MANDATE"))
	assert_true(dossier_source.contains("INDEPENDENT PRIORITY"))


func test_public_character_bearings_personalize_generic_parley_without_mutating_campaign_state() -> void:
	var profiles: Dictionary = Vault.character_narrative_profiles_by_character
	assert_gte(profiles.size(), 65, "The priority cast and institutional leads need public-facing bearings.")
	var before: Dictionary = CampaignState.serialize_state()
	for id_v: Variant in profiles.keys():
		var character_id: String = str(id_v)
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		var profile: Dictionary = Vault.get_character_narrative_profile(character_id)
		assert_false(character.is_empty(), "The public-bearing test character must be registered: %s" % character_id)
		assert_false(profile.is_empty(), "The public-bearing profile must be present: %s" % character_id)
		var reply: String = CampaignState.generate_offline_parley_reply(character, "What is the matter you are weighing?", "")
		for field_name: String in ["publicMandate", "independentPriority", "visiblePressure", "decisionApproach"]:
			var public_value: String = str(profile.get(field_name, "")).strip_edges().trim_suffix(".")
			assert_false(public_value.is_empty(), "%s needs its approved public field %s." % [character_id, field_name])
			assert_true(reply.contains(public_value), "%s's ordinary parley must reflect %s." % [character_id, field_name])
		assert_false(reply.contains("4,200 SM"), "Public bearings must not disclose Cassian's protected surety.")
		assert_false(reply.contains("Veiled Court"), "Public bearings must not disclose protected source compartments.")
	assert_eq(CampaignState.serialize_state(), before, "Public-bearing parley must remain read-only.")

	var eldar: Dictionary = Vault.characters_by_id.get("eldar_garamov", {}) as Dictionary
	var eldar_opening: String = CampaignState.generate_offline_parley_reply(eldar, "", "")
	assert_true(eldar_opening.contains("Honour without vanity"), "Eldar's established Dawn Watch opening must remain intact.")
	var eldar_electoral: String = CampaignState.generate_offline_parley_reply(eldar, "What is the Electors' position?", "high_throne")
	assert_true(eldar_electoral.contains("Four of the Seven Elector offices"), "Eldar's specific political questions must reach the authored topic response.")

	var odran: Dictionary = Vault.characters_by_id.get("odran_voss", {}) as Dictionary
	var authored_reply: String = CampaignState.generate_offline_parley_reply(odran, "What can you say about the Field Names Ledger?", "custody_rivalry")
	assert_true(authored_reply.to_lower().contains("fragment is incomplete"), "Authored evidence-specific parley must retain priority over generic public bearings.")
	assert_false(authored_reply.contains("My public mandate:"), "Generic bearings must not replace authored topic responses.")
	assert_eq(CampaignState.SAVE_VERSION, 7, "Read-only bearings must not require a save migration.")


func test_valedorn_claim_docket_links_five_existing_cases_without_resolving_them() -> void:
	var before: Dictionary = CampaignState.serialize_state()
	var docket: Array[Dictionary] = DomainCrownsPanel.get_valedorn_claim_docket()
	assert_eq(docket.size(), 5)
	var expected_ids: Array[String] = [
		"isolde_valemont", "edric_aldricson", "roderic_vael", "maerwynn_solmere", "tomas_veyr"
	]
	var seen: Dictionary = {}
	for claim: Dictionary in docket:
		var character_id: String = str(claim.get("character_id", ""))
		assert_true(expected_ids.has(character_id), "Only the five established Valedorn claimant cases may appear.")
		assert_false(seen.has(character_id), "A claimant must appear only once.")
		seen[character_id] = true
		assert_true(Vault.characters_by_id.has(character_id), "Every claimant must link to an existing dossier.")
		for field_name: String in ["basis", "case", "test"]:
			assert_false(str(claim.get(field_name, "")).is_empty(), "Every claimant needs a distinct evidence test.")
	assert_eq(seen.size(), 5)

	var panel_source: String = FileAccess.get_file_as_string("res://ui/screens/domain_crowns_panel.gd") + "\n" + FileAccess.get_file_as_string("res://ui/screens/domain_panel_modules/crowns_dockets_builder.gd")
	assert_true(panel_source.contains("[\"Valedorn Claims\", \"valedorn\"]"))
	assert_true(panel_source.contains("build_valedorn_claims_view(vb"))
	assert_true(panel_source.contains("ALDRIC III'S LAST TESTAMENT"))
	assert_true(panel_source.contains("Four of seven formal recognitions apply to the continental High Throne"))
	assert_true(panel_source.contains("open_character_requested.emit(target_id)") or (panel_source.contains("open_char_sig.emit(target_id)") and panel_source.contains("open_character_requested")))
	assert_eq(CampaignState.serialize_state(), before, "Reading claimant docket data must not change campaign state.")


func test_story_evidence_docket_preserves_unknowns_and_is_read_only() -> void:
	var before: Dictionary = CampaignState.serialize_state()
	var docket: Array[Dictionary] = DomainCrownsPanel.get_story_evidence_docket()
	assert_eq(docket.size(), 10)
	for entry: Dictionary in docket:
		assert_false(str(entry.get("title", "")).is_empty())
		assert_false(str(entry.get("status", "")).is_empty())
		assert_false(str(entry.get("detail", "")).is_empty())
		for character_id_v: Variant in entry.get("character_ids", []) as Array:
			assert_true(Vault.characters_by_id.has(str(character_id_v)), "Evidence links must resolve to existing characters.")
		var location_id: String = str(entry.get("location_id", ""))
		if not location_id.is_empty():
			assert_true(Vault.settlements_by_id.has(location_id), "Locate links must resolve to existing mapped settlements: " + location_id)

	var panel_source: String = FileAccess.get_file_as_string("res://ui/screens/domain_crowns_panel.gd") + "\n" + FileAccess.get_file_as_string("res://ui/screens/domain_panel_modules/crowns_dockets_builder.gd")
	assert_true(panel_source.contains("[\"Story & Evidence\", \"evidence\"]"))
	assert_true(panel_source.contains("build_story_evidence_view(vb"))
	assert_true(panel_source.contains("Vhalzareth"))
	assert_true(panel_source.contains("Northern Archipelago"))
	assert_true(panel_source.contains("Master Garran Holt"))
	assert_true(panel_source.contains("Campaign Day 1"))
	assert_true(panel_source.contains("not an eighth empire"))
	assert_true(panel_source.contains("open_character_requested.emit(target_id)") or (panel_source.contains("open_char_sig.emit(target_id)") and panel_source.contains("open_character_requested")))
	var by_title: Dictionary = {}
	for entry: Dictionary in docket:
		by_title[str(entry.get("title", ""))] = entry
	var testament: Dictionary = by_title.get("THE LAST TESTAMENT · FIVE CLAIMS, NO AUTO-CORONATION", {}) as Dictionary
	assert_false(testament.is_empty(), "The in-game evidence view must distinguish the Testament from an automatic succession result.")
	var testament_detail: String = str(testament.get("detail", "")).to_lower()
	for required: String in ["edric aldricson", "four formal recognitions", "seven high throne offices", "legal effect"]:
		assert_true(testament_detail.contains(required), "The Testament docket must preserve the established succession boundary: %s" % required)
	var death_record: Dictionary = by_title.get("ALDRIC III · THE MISSING HOUR", {}) as Dictionary
	assert_false(death_record.is_empty())
	var death_detail: String = str(death_record.get("detail", "")).to_lower()
	for required: String in ["corvin hale", "cause", "does not prove murder", "named perpetrator"]:
		assert_true(death_detail.contains(required), "Aldric's final-watch evidence must retain its uncertainty: %s" % required)
	var western_archipelago: Dictionary = by_title.get("KRAKEN'S REACH · THE KNOWN WESTERN ARCHIPELAGO", {}) as Dictionary
	assert_false(western_archipelago.is_empty())
	var western_detail: String = str(western_archipelago.get("detail", "")).to_lower()
	for required: String in ["ysra hald", "35-island", "iron boom", "not the unverified northern archipelago"]:
		assert_true(western_detail.contains(required), "Known Skeld geography must remain distinct from the northern research horizon: %s" % required)

	var northern: Dictionary = by_title.get("NORTHERN ARCHIPELAGO · RESEARCH HORIZON", {}) as Dictionary
	assert_eq(str(northern.get("location_id", "")), "the_monolith", "The unverified northern horizon may only point to the existing Monolith frontier reference.")
	var western: Dictionary = by_title.get("KRAKEN'S REACH · THE KNOWN WESTERN ARCHIPELAGO", {}) as Dictionary
	assert_eq(str(western.get("location_id", "")), "krakens_reach", "The known 35-island Western Archipelago must remain a separate mapped geography.")
	var crimson_record: Dictionary = by_title.get("THE CRIMSON LETTER · SEPARATE FROM THE TESTAMENT", {}) as Dictionary
	assert_false(crimson_record.is_empty(), "The sealed letter must remain distinct from the Last Testament.")
	var crimson_detail: String = str(crimson_record.get("detail", "")).to_lower()
	for required: String in ["distinct from aldric's general testamentary papers", "instructions remain undisclosed", "does not prove a royal mandate", "has not received physical confirmation"]:
		assert_true(crimson_detail.contains(required), "The crimson letter must preserve its documentary limits: %s" % required)
	assert_false(Vault.settlements_by_id.has("northern_archipelago"), "Unverified geography must not become a map settlement.")
	assert_eq(Vault.characters.size(), 148)
	assert_eq(Vault.settlements.size(), 120)
	assert_eq(Vault.story_cards.size(), 1154)
	assert_eq(CampaignState.SAVE_VERSION, 7)

	assert_eq(CampaignState.serialize_state(), before, "Reading evidence docket data must not mutate campaign state.")


func test_four_schedule_testament_and_garran_household_dossier_are_integrated() -> void:
	var before: Dictionary = CampaignState.serialize_state()
	var testament: Dictionary = {}
	var court: Dictionary = {}
	var hollow: Dictionary = {}
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		match str(card.get("id", "")):
			"ext_535": testament = card
			"ext_515": court = card
			"ext_390": hollow = card
	assert_false(testament.is_empty())
	var testament_entry: String = str(testament.get("entry", "")).to_lower()
	for required: String in ["four schedules", "dynastic register", "continuity and recognition", "the crown's obligations", "custody and examination", "does not name an automatic successor", "not a fifth schedule"]:
		assert_true(testament_entry.contains(required), "The Last Testament must preserve its agreed structure: %s" % required)
	assert_true(str(court.get("entry", "")).contains("Neither institution is established as the other's master"))
	assert_true(str(hollow.get("entry", "")).contains("No authenticated chain of command links the Citadel"))
	var docket: Array[Dictionary] = DomainCrownsPanel.get_story_evidence_docket()
	var docket_testament: Dictionary = {}
	for entry: Dictionary in docket:
		if str(entry.get("title", "")) == "THE LAST TESTAMENT · FIVE CLAIMS, NO AUTO-CORONATION":
			docket_testament = entry
	assert_false(docket_testament.is_empty())
	assert_true(str(docket_testament.get("detail", "")).to_lower().contains("four schedules"))
	var aldric: Dictionary = Vault.characters_by_id.get("aldric_iii", {}) as Dictionary
	assert_eq(int(aldric.get("age", 0)), 55)
	assert_true(str(aldric.get("biography", "")).contains("THE CRIMSON-SEALED LETTER"))
	assert_true(str(aldric.get("biography", "")).contains("Natural illness remains a possible explanation"))
	var garran: Dictionary = Vault.characters_by_id.get("garran_holt", {}) as Dictionary
	assert_true(str(garran.get("summary", "")).contains("trusted, candid household voice"))
	assert_true(str(garran.get("biography", "")).contains("THE TRUSTED HOUSEHOLD VOICE"))
	var garran_profile: Dictionary = Vault.get_character_narrative_profile("garran_holt")
	assert_true(str(garran_profile.get("independentPriority", "")).contains("trusted, candid household voices"))
	assert_eq(Vault.characters.size(), 148)
	assert_eq(Vault.story_cards.size(), 1154)
	assert_eq(CampaignState.SAVE_VERSION, 7)
	assert_eq(CampaignState.serialize_state(), before, "The story/dossier expansion is read-only and must not mutate a live save.")

func test_fifteen_requested_portraits_are_registered_and_loadable() -> void:
	var expected: Dictionary = {
		"torr_vask": "assets/art/characters/Torr Vask — Captain of the Farwake Oars.jpg",
		"sella_ashwake": "assets/art/characters/Sella Ashwake — Iron Broker.jpg",
		"ivara_korr": "assets/art/characters/Ivara Korr — Whiteback Keeper.jpg",
		"hadrun_korr": "assets/art/characters/Hadrun Korr — Elder of the Stoneback Clans.jpg",
		"runa_aeskar": "assets/art/characters/Runa Aeskar — Storm-Speaker.jpg",
		"gamar_garamov": "assets/art/characters/Gamar Garamov — The Frontier Shadow.jpg",
		"farid_garamov": "assets/art/characters/Farid Garamov — The Northern Wind.jpg",
		"shabnam_garamov": "assets/art/characters/Shabnam Garamov — The White Glove.jpg",
		"zarifa_garamov": "assets/art/characters/Zarifa Garamov — The Silver Viper.jpg",
		"nargiz_garamov": "assets/art/characters/Nargiz Garamov — The Winter Mother.jpg",
		"rashad_garamov": "assets/art/characters/Rashad Garamov — Mad Rashad.jpg",
		"damir_garamov": "assets/art/characters/Damir Garamov — The Iron Fist.jpg",
		"banu_garamov": "assets/art/characters/Banu Garamov — The Snow Shield.jpg",
		"gunay_garamov": "assets/art/characters/Gunay Garamov — The Iron Abacus.jpg",
		"zarek_shivergaol": "assets/art/characters/Zarek Shivergaol — The Man Who Signed Twice.jpg"
	}
	var manifest_path: String = Vault.resolve_repo_asset("assets/art/manifest.json")
	var manifest_text: String = FileAccess.get_file_as_string(manifest_path)
	for id_v: Variant in expected.keys():
		var character_id: String = str(id_v)
		var art_path: String = str(expected[id_v])
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_false(character.is_empty(), "The portrait subject must exist in the canonical roster: %s" % character_id)
		assert_eq(str(character.get("artPath", "")), art_path, "The character must point to its supplied canonical portrait: %s" % character_id)
		assert_true(FileAccess.file_exists(Vault.resolve_repo_asset(art_path)), "The canonical portrait file must be present: %s" % art_path)
		assert_true(manifest_text.contains(art_path), "The art manifest must register the portrait: %s" % art_path)
		var image := Image.new()
		assert_eq(image.load(Vault.resolve_repo_asset(art_path)), OK, "The source image must decode: %s" % art_path)
		assert_false(image.is_empty(), "The source image must not be empty: %s" % art_path)
		var portrait: Texture2D = Vault.load_art_texture(art_path)
		assert_true(portrait != null and portrait.get_width() > 0, "The shared gameplay portrait loader must return a texture: %s" % character_id)
	var zarek: Dictionary = Vault.characters_by_id["zarek_shivergaol"] as Dictionary
	assert_true(bool(zarek.get("hiddenUntilEvidence", false)), "Zarek's identity must remain evidence-gated.")
	assert_true(str(zarek.get("primaryArchiveRecordId", "")).is_empty(), "Zarek must not gain a public Archive link from his portrait registration.")

func test_canonical_character_portraits_flow_through_court_dossier_dynasty_and_archive() -> void:
	var court_source: String = FileAccess.get_file_as_string("res://ui/screens/royal_court.gd")
	var dossier_source: String = FileAccess.get_file_as_string("res://ui/screens/character_dossier_book.gd")
	var dynasty_source: String = FileAccess.get_file_as_string("res://ui/screens/dynasty_tree_ui.gd")
	var archive_source: String = FileAccess.get_file_as_string("res://ui/screens/sovereign_archive.gd")
	assert_true(court_source.contains('ch.get("artPath", "")'), "Royal Court roster rows must consume canonical character artwork.")
	assert_true(dossier_source.contains('Vault.load_art_texture(str(ch.get("artPath", "")))'), "The dossier portrait plaque must use the canonical character artwork.")
	assert_true(dynasty_source.contains('get("artPath", "")'), "Dynasty medallions must fall back to the canonical character artwork.")
	assert_true(archive_source.contains('ch.get("artPath", "")'), "Related Archive entries must use a linked character's canonical artwork.")

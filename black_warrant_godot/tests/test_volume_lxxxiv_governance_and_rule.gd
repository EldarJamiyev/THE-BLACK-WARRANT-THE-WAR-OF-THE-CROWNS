extends GutTest
## Volume LXXXIV: source-bounded ruler governance, retrospective history and Realm Almanac integration.

const RECORD_ID := "ext_1130"
const EXPECTED_POLITIES: Array[String] = [
	"garamov_domain", "garam", "valedorn", "ashen", "steppe", "avarran",
	"ordel", "skeld", "thornwald", "veyrmark", "lumenhold", "marcher", "hollow_crown"
]
const EXPECTED_DIMENSIONS: Array[String] = [
	"lawful_authority", "consent_and_trust", "coercive_capacity", "administrative_performance",
	"elite_cohesion", "fiscal_resilience", "information_integrity", "social_grievance"
]
const EXPECTED_ARCHIVE_ENTITIES: Array[String] = [
	"eldar_garamov", "rovan_iii", "isolde_valemont", "darius_varkhan", "arslan_temur",
	"yseld_avarenne", "talia_ordel", "ysra_hald", "maelin_thornhart", "othmar_veyrmark",
	"aurelian_ix", "cedric_ashbourne", "vhalzareth", "haldor_skarn", "dragomir_vukovic",
	"edric_aldricson", "roderic_vael", "maerwynn_solmere", "tomas_veyr"
]

func _governance() -> Dictionary:
	return Vault.civilization_atlas.get("governanceAndSocialControl", {}) as Dictionary

func _profile_map() -> Dictionary:
	var result: Dictionary = {}
	for profile_v: Variant in _governance().get("profiles", []) as Array:
		if profile_v is Dictionary:
			var profile: Dictionary = profile_v as Dictionary
			result[str(profile.get("polityId", ""))] = profile
	return result

func _archive_card() -> Dictionary:
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == RECORD_ID:
			return card
	return {}

func test_all_thirteen_polities_have_source_bounded_governance_profiles() -> void:
	assert_eq(Vault.polities.size(), 13)
	var profiles: Array = _governance().get("profiles", []) as Array
	assert_eq(profiles.size(), 13, "The register must not create a fourteenth polity.")
	var by_polity: Dictionary = _profile_map()
	assert_eq(by_polity.size(), 13, "Governance profile IDs must be unique.")
	for polity_id: String in EXPECTED_POLITIES:
		assert_true(by_polity.has(polity_id), "Missing governance profile: %s" % polity_id)
	for polity_v: Variant in Vault.polities:
		var polity: Dictionary = polity_v as Dictionary
		var polity_id: String = str(polity.get("id", ""))
		var profile: Dictionary = by_polity.get(polity_id, {}) as Dictionary
		assert_eq(str(profile.get("rulerId", "")), str(polity.get("rulerId", "")), "Profile must match the existing ruler: %s" % polity_id)
		assert_true(Vault.characters_by_id.has(str(profile.get("rulerId", ""))))
		assert_true((profile.get("sourceReferences", []) as Array).size() > 0)
		assert_false(str(profile.get("evidenceStatus", "")).is_empty())

func test_eight_qualitative_governance_dimensions_are_distinct_and_non_numeric() -> void:
	var dimensions: Array = _governance().get("dimensions", []) as Array
	assert_eq(dimensions.size(), 8)
	var seen: Dictionary = {}
	for dimension_v: Variant in dimensions:
		var dimension: Dictionary = dimension_v as Dictionary
		var dimension_id: String = str(dimension.get("id", ""))
		assert_false(dimension_id.is_empty())
		assert_false(seen.has(dimension_id))
		seen[dimension_id] = true
		assert_true(EXPECTED_DIMENSIONS.has(dimension_id))
		assert_false(str(dimension.get("meaning", "")).is_empty())
	for dimension_id: String in EXPECTED_DIMENSIONS:
		assert_true(seen.has(dimension_id))
	for profile_v: Variant in _governance().get("profiles", []) as Array:
		var profile: Dictionary = profile_v as Dictionary
		assert_false(profile.has("fearScore"))
		assert_false(profile.has("popularityScore"))
		assert_false(profile.has("legitimacyScore"))
		assert_false(profile.has("publicOpinionScore"))
	assert_true(((_governance().get("gameplayRules", []) as Array).size()) >= 7)

func test_public_archive_links_existing_rulers_local_authorities_and_claimants() -> void:
	assert_eq(Vault.characters.size(), 134, "Volume LXXXIV reuses the existing roster.")
	assert_eq(Vault.story_cards.size(), 1138, "The governance history adds one read-only Archive card.")
	var card: Dictionary = _archive_card()
	assert_false(card.is_empty())
	assert_eq(str(card.get("recordKind", "")), "historical-biography")
	assert_eq(str(card.get("visibility", "")), "public")
	assert_eq(card.get("entityIds", []), EXPECTED_ARCHIVE_ENTITIES)
	assert_true(str(card.get("entry", "")).contains("Vhalzareth remains unconfirmed"))
	assert_false(card.has("stages"))
	assert_false(card.has("choices"))
	assert_false(card.has("dispatch"))
	assert_true((card.get("locationIds", []) as Array).is_empty())
	for character_id: String in EXPECTED_ARCHIVE_ENTITIES:
		assert_true(Vault.characters_by_id.has(character_id))
		var character: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has(RECORD_ID), "Dossier link missing: %s" % character_id)

func test_hollow_crown_and_local_authorities_keep_their_bounded_status() -> void:
	var hollow: Dictionary = _profile_map()["hollow_crown"] as Dictionary
	assert_eq(str(hollow.get("evidenceStatus", "")), "unconfirmed")
	assert_true((hollow.get("methods", []) as Array).is_empty())
	assert_true((hollow.get("constituencyLenses", []) as Array).is_empty())
	var locals: Array = _governance().get("localAuthorities", []) as Array
	assert_eq(locals.size(), 2)
	var local_ids: Array[String] = []
	for local_v: Variant in locals:
		local_ids.append(str((local_v as Dictionary).get("characterId", "")))
	assert_true(local_ids.has("haldor_skarn"))
	assert_true(local_ids.has("dragomir_vukovic"))

func test_existing_realm_almanac_exposes_governance_without_campaign_state_or_save_changes() -> void:
	var panel_source: String = (
		FileAccess.get_file_as_string("res://ui/screens/domain_crowns_panel.gd")
		+ "\n" + FileAccess.get_file_as_string("res://ui/screens/domain_panel_modules/crowns_almanac_builder.gd")
		+ "\n" + FileAccess.get_file_as_string("res://ui/screens/domain_panel_modules/atlas_registers_builder.gd")
	)
	assert_true(panel_source.contains("GOVERNANCE & SOCIAL CONTROL"))
	assert_true(panel_source.contains("_find_governance_profile"))
	assert_true(panel_source.contains("CONSTITUENCY LENSES"))
	assert_true(panel_source.contains("CURRENT POLITY RELATION · LIVE CAMPAIGN STATE"))
	assert_true(panel_source.contains("CampaignState.polity_relations"))
	assert_eq(CampaignState.SAVE_VERSION, 7)
	var state: Dictionary = CampaignState.serialize_state()
	assert_false(state.has("governanceAndSocialControl"))
	assert_false(state.has("publicOpinion"))
	assert_false(state.has("fearScore"))

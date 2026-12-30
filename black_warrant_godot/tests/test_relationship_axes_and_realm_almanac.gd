extends GutTest
## Regression coverage for canon-sourced directed relationship axes and the in-game realm almanac.

func test_relationship_axes_remain_directed_and_source_bounded() -> void:
	var engine: GrandStrategyEngine = GrandStrategyEngine.new()
	var state: Dictionary = engine.create_initial_relationship_state()

	assert_eq(engine.get_relationship_value(state, "halvar_garamov", "eldar_garamov", "trust"), 64)
	assert_eq(engine.get_relationship_value(state, "halvar_garamov", "eldar_garamov", "standing"), 15)
	assert_eq(engine.get_relationship_value(state, "halvar_garamov", "eldar_garamov", "deterrence"), 95)
	assert_eq(engine.get_relationship_value(state, "halvar_garamov", "eldar_garamov", "respect"), 92)
	assert_eq(engine.get_relationship_value(state, "halvar_garamov", "eldar_garamov", "loyalty"), 78)
	assert_eq(engine.get_relationship_value(state, "halvar_garamov", "eldar_garamov", "affection"), 74)
	assert_eq(engine.get_relationship_value(state, "halvar_garamov", "eldar_garamov", "resentment"), 58)
	assert_eq(engine.get_relationship_value(state, "eldar_garamov", "halvar_garamov", "trust"), -1, "The reverse direction must not inherit Halvar's values.")
	assert_eq(engine.get_relationship_value(state, "togrul_garamov", "eldar_garamov", "loyalty"), 100)
	assert_eq(engine.get_relationship_value(state, "togrul_garamov", "eldar_garamov", "affection"), -1, "Undocumented axes remain unrated.")
	assert_eq(engine.get_relationship_value(state, "eldar_garamov", "aliya_jamiyeva", "affection"), -1, "A deeply loving marriage does not establish an unsupported numeric score.")
	assert_eq(engine.get_relationship_value(state, "aliya_jamiyeva", "eldar_garamov", "affection"), -1, "The reverse direction is also unrated until a source supplies a numeric value.")

	var changed: Dictionary = engine.adjust_relationship_value(
		state, "halvar_garamov", "eldar_garamov", "respect", -4, 12,
		"A witnessed disagreement over the handling of an independent inquiry."
	)
	assert_true(bool(changed.get("ok", false)))
	assert_eq(int(changed.get("value", -1)), 88)
	assert_eq(engine.get_relationship_value(state, "eldar_garamov", "halvar_garamov", "respect"), -1)

	engine.adjust_relationship_value(
		state, "togrul_garamov", "eldar_garamov", "loyalty", -50, 13,
		"Regression attempt: immutable canon loyalty."
	)
	assert_eq(engine.get_relationship_value(state, "togrul_garamov", "eldar_garamov", "loyalty"), 100)


func test_live_relationship_axis_events_persist_without_save_version_change() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var saved_version: int = CampaignState.SAVE_VERSION
	var updated: int = CampaignState.adjust_relationship_axis(
		"eldar_garamov", "aliya_jamiyeva", "respect", 3,
		"A recorded private disagreement ended with both positions understood."
	)
	assert_eq(updated, 53, "A previously unrated runtime axis starts from the neutral 50 point.")
	assert_eq(CampaignState.get_relationship_axis_value("eldar_garamov", "aliya_jamiyeva", "respect"), 53)
	assert_eq(CampaignState.get_relationship_axis_value("aliya_jamiyeva", "eldar_garamov", "respect"), -1)

	var round_trip: Dictionary = CampaignState.serialize_state()
	assert_true(round_trip.has("directed_relationships"))
	assert_true(CampaignState.deserialize_state(round_trip))
	assert_eq(CampaignState.get_relationship_axis_value("eldar_garamov", "aliya_jamiyeva", "respect"), 53)
	assert_eq(CampaignState.SAVE_VERSION, saved_version, "The additive relationship store must not require a save migration.")

	# Older v6 saves have no directed_relationships field; they receive only canon-backed initial values.
	var legacy_v6: Dictionary = backup.duplicate(true)
	legacy_v6.erase("directed_relationships")
	assert_true(CampaignState.deserialize_state(legacy_v6))
	assert_eq(CampaignState.get_relationship_axis_value("halvar_garamov", "eldar_garamov", "deterrence"), 95)
	assert_eq(CampaignState.get_relationship_axis_value("togrul_garamov", "eldar_garamov", "loyalty"), 100)
	assert_true(CampaignState.deserialize_state(backup), "Restore the original campaign state after migration coverage.")


func test_realm_almanac_covers_thirteen_polities_without_reclassifying_them() -> void:
	assert_eq(Vault.realm_almanac.size(), 13)
	var seen: Dictionary = {}
	for realm_v: Variant in Vault.realm_almanac:
		var realm: Dictionary = realm_v as Dictionary
		var rid: String = str(realm.get("id", ""))
		assert_false(rid.is_empty())
		assert_false(seen.has(rid), "Realm almanac IDs must be unique: %s" % rid)
		seen[rid] = true
		assert_false(str(realm.get("regionalCharacter", "")).strip_edges().is_empty())
		assert_false(str(realm.get("civicCustoms", "")).strip_edges().is_empty())
		assert_false(str(realm.get("faithInstitutions", "")).strip_edges().is_empty())
		assert_gt((realm.get("sources", []) as Array).size(), 0, "Every almanac entry needs provenance: %s" % rid)

	var seven_empires: Array[String] = ["garam", "ashen", "steppe", "avarran", "ordel", "skeld", "thornwald"]
	for empire_id: String in seven_empires:
		assert_true(seen.has(empire_id), "The seven living empires must remain represented: %s" % empire_id)
	var valedorn: Dictionary = _find_realm("valedorn")
	assert_true(str(valedorn.get("politicalStatus", "")).to_lower().contains("kingdom"))
	assert_false(str(valedorn.get("politicalStatus", "")).to_lower().contains("one of the seven living empires"))
	var domain: Dictionary = _find_realm("garamov_domain")
	assert_true(str(domain.get("politicalStatus", "")).to_lower().contains("not an eighth empire"))
	var lumenhold: Dictionary = _find_realm("lumenhold")
	assert_true(str(lumenhold.get("faithInstitutions", "")).contains("Church of First Light"))


func test_all_four_existing_treaties_are_represented_with_canonical_costs() -> void:
	var engine: GrandStrategyEngine = GrandStrategyEngine.new()
	assert_eq(engine.get_available_treaty_types().size(), 4)
	assert_eq(int(engine.get_treaty_spec("trade_writ").get("cost_sm", 0)), 600)
	assert_eq(int(engine.get_treaty_spec("grain_compact").get("cost_sm", 0)), 750)
	assert_eq(int(engine.get_treaty_spec("non_aggression").get("cost_sm", 0)), 500)
	assert_eq(int(engine.get_treaty_spec("elector_pact").get("cost_sm", 0)), 1400)


func _find_realm(realm_id: String) -> Dictionary:
	for realm_v: Variant in Vault.realm_almanac:
		var realm: Dictionary = realm_v as Dictionary
		if str(realm.get("id", "")) == realm_id:
			return realm
	return {}

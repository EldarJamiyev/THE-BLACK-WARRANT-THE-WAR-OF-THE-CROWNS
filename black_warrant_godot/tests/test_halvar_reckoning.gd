extends GutTest
## Focused regression coverage for the Ice-and-Blood Reckoning and the external Unpardoned actor.

func test_reckoning_is_gated_persistent_and_resolves_all_seven_stages() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var offers: Array[Dictionary] = []
	var capture: Callable = func(payload: Dictionary) -> void:
		offers.append(payload)
	CampaignState.dispatch_offered.connect(capture)

	CampaignState.campaign_day = 13
	CampaignState.treasury_sm = 1000
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	CampaignState.offer_halvar_reckoning_dispatch()
	assert_eq(offers.size(), 0, "The Halvar chain must not overlap the Day 13 Iron Trinity dispatch.")

	CampaignState.campaign_day = 14
	CampaignState.offer_halvar_reckoning_dispatch()
	assert_eq(offers.size(), 0, "The Day 14 Counter-Watch dispatch must not be overwritten.")
	CampaignState.campaign_day = 15
	CampaignState.offer_halvar_reckoning_dispatch()
	assert_eq(offers.size(), 1, "The White Toll must be offered on Day 15, after Counter-Watch.")
	var first: Dictionary = offers.pop_back()
	assert_eq(str(first.get("id", "")), "halvar_reckoning_white_toll")
	assert_eq((first.get("choices", []) as Array).size(), 3)

	# A pending decision survives save/load and can be reopened without duplicating its stage.
	var pending_save: Dictionary = CampaignState.serialize_state()
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	assert_true(CampaignState.deserialize_state(pending_save))
	assert_eq(int(CampaignState.halvar_reckoning.get("pending_stage", -1)), 0)
	assert_eq(bool(CampaignState.halvar_reckoning.get("harrow_alive", false)), true)
	CampaignState.offer_halvar_reckoning_dispatch()
	assert_eq(offers.size(), 0, "The already-offered Day 14 event must not duplicate on the same day.")

	CampaignState.resolve_dispatch_choice((first.get("choices", []) as Array)[0] as Dictionary)
	assert_eq(int(CampaignState.halvar_reckoning.get("stage", 0)), 1)
	var silver_after_first: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice((first.get("choices", []) as Array)[0] as Dictionary)
	assert_eq(CampaignState.treasury_sm, silver_after_first, "A resolved stage choice must not be charged or applied twice.")

	var schedule: Array[Dictionary] = [
		{"day": 18, "choice": 0, "id": "halvar_reckoning_empty_house"},
		{"day": 21, "choice": 0, "id": "halvar_reckoning_nine_lanterns"},
		{"day": 24, "choice": 1, "id": "halvar_reckoning_frozen_storehouse"},
		{"day": 26, "choice": 0, "id": "halvar_reckoning_physicians_night"},
		{"day": 29, "choice": 0, "id": "halvar_reckoning_rimegard_demand"},
		{"day": 32, "choice": 1, "id": "halvar_reckoning_last_track"}
	]
	for scheduled: Dictionary in schedule:
		CampaignState.campaign_day = int(scheduled["day"])
		CampaignState.offer_halvar_reckoning_dispatch()
		assert_eq(offers.size(), 1, "Each next stage should arrive on its scheduled earliest day.")
		var dispatch: Dictionary = offers.pop_back()
		assert_eq(str(dispatch.get("id", "")), str(scheduled["id"]))
		var choices: Array = dispatch.get("choices", []) as Array
		CampaignState.resolve_dispatch_choice(choices[int(scheduled["choice"])] as Dictionary)

	assert_eq(CampaignState.treasury_sm, 280, "Only the six paid choices selected in this test should consume 720 SM.")
	assert_eq(int(CampaignState.halvar_reckoning.get("stage", 0)), 7)
	assert_eq(str(CampaignState.halvar_reckoning.get("status", "")), "route_selected")
	assert_eq(str(CampaignState.halvar_reckoning.get("path", "")), "evidence_reckoning")
	assert_true(bool(CampaignState.halvar_reckoning.get("halvar_wounded", false)), "The storehouse encounter must leave a new injury.")
	assert_eq(str(CampaignState.halvar_reckoning.get("halvar_treatment", "")), "secured")
	assert_true(bool(CampaignState.halvar_reckoning.get("harrow_alive", false)), "Harrow must survive this seven-event chain.")
	assert_eq(str(CampaignState.halvar_reckoning.get("harrow_condition", "")), "severely_wounded_castration_survived")
	assert_eq(str(CampaignState.halvar_reckoning.get("warden_status", "")), "unlocated_after_storehouse")
	assert_eq(int(CampaignState.halvar_reckoning.get("band_total", 0)), 15)
	assert_eq(int(CampaignState.halvar_reckoning.get("band_fit", 0)), 12)
	assert_eq(int(CampaignState.halvar_reckoning.get("band_wounded", 0)), 2, "Halvar's wound counts inside the fifteen-person band.")
	assert_eq(int(CampaignState.halvar_reckoning.get("band_separated", 0)), 1)
	assert_eq(int(CampaignState.halvar_reckoning.get("band_dead", 0)), 0)
	var actor_found: bool = false
	for actor: Dictionary in CampaignState.party_manager.parties:
		if str(actor.get("id", "")) == "unpardoned_halvar":
			actor_found = true
			assert_eq(int(actor.get("member_count", 0)), 15)
			assert_eq(int(actor.get("strength", 0)), 12, "The campaign map party strength reflects fit Unpardoned members.")
			assert_eq(int(actor.get("wounded_count", 0)), 2)
			assert_eq(int(actor.get("separated_count", 0)), 1)
			assert_true(bool(actor.get("halvar_wounded", false)))
	assert_true(actor_found, "The canonical external actor remains in the campaign party manager.")
	assert_eq((CampaignState.halvar_reckoning.get("resolved_events", []) as Array).size(), 7)

	var final_save: Dictionary = CampaignState.serialize_state()
	assert_eq(int(final_save.get("save_version", 0)), CampaignState.SAVE_VERSION, "The save schema must not be bumped for this additive field.")
	CampaignState.halvar_reckoning = CampaignState._default_halvar_reckoning_state()
	assert_true(CampaignState.deserialize_state(final_save))
	assert_eq(int(CampaignState.halvar_reckoning.get("stage", 0)), 7, "The complete branch must survive save/load.")
	assert_true(bool(CampaignState.halvar_reckoning.get("harrow_alive", false)))

	# Old saves have no Halvar field; migration must supply the Day-1-compatible default.
	var legacy_save: Dictionary = final_save.duplicate(true)
	legacy_save.erase("halvar_reckoning")
	assert_true(CampaignState.deserialize_state(legacy_save))
	assert_eq(int(CampaignState.halvar_reckoning.get("stage", -1)), 0)
	assert_eq(int(CampaignState.halvar_reckoning.get("band_total", 0)), 15)
	assert_true(bool(CampaignState.halvar_reckoning.get("harrow_alive", false)))
	assert_eq(str(CampaignState.halvar_reckoning.get("warden_status", "")), "concealed")

	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup), "Restore the autoload state after the test.")


func test_unpardoned_is_one_independent_fifteen_person_campaign_party() -> void:
	var manager := CampaignPartyManager.new()
	manager.initialize_default_parties(Vault.settlements_by_id, Vault.routes)
	assert_eq(manager.parties.size(), CampaignPartyManager.PARTY_COUNT_TARGET, "Replacing the old generic northern raider must not add an extra party.")

	var count: int = 0
	var canonical: Dictionary = {}
	for party: Dictionary in manager.parties:
		if str(party.get("id", "")) == "unpardoned_halvar":
			count += 1
			canonical = party
	assert_eq(count, 1, "The world campaign must contain exactly one Halvar actor.")
	assert_eq(int(canonical.get("member_count", 0)), 15)
	assert_eq(int(canonical.get("strength", 0)), 15)
	assert_false(bool(canonical.get("hostile", true)), "Halvar is not a generic hostile raider.")
	assert_true(bool(canonical.get("independent_actor", false)))
	assert_true(bool(canonical.get("domain_border_oath", false)))
	assert_false(bool(canonical.get("domain_entry_permit", true)))
	assert_eq(str(canonical.get("hunt_target_id", "")), "bastian_harrow")
	assert_eq(canonical.get("route", []), ["wolfhaven", "rimegard"])

	# Migrate a prior saved party record that used the old generic northern-raider ID.
	var old_save: Dictionary = manager.serialize()
	var old_parties: Array = old_save.get("parties", []) as Array
	for party_v: Variant in old_parties:
		if typeof(party_v) != TYPE_DICTIONARY:
			continue
		var party: Dictionary = party_v as Dictionary
		if str(party.get("id", "")) == "unpardoned_halvar":
			party["id"] = "raider_northern_pass"
			party["name"] = "Northern Border Raiders"
	manager.deserialize({"parties": old_parties, "contested_roads": old_save.get("contested_roads", {})}, Vault.settlements_by_id, Vault.routes)
	assert_eq(manager.parties.size(), CampaignPartyManager.PARTY_COUNT_TARGET)
	count = 0
	for party: Dictionary in manager.parties:
		if str(party.get("id", "")) == "unpardoned_halvar":
			count += 1
	assert_eq(count, 1, "Legacy save migration must restore one canonical Halvar party and preserve the party count.")


func _flat_height(_x: float, _z: float) -> float:
	return 1.0


func test_old_visual_map_duplicates_normalize_to_one_unpardoned_marker() -> void:
	var prior_world_state: Array = CampaignState.world_parties_state.duplicate(true)
	CampaignState.world_parties_state = []
	var sim_script: GDScript = load("res://src/overworld/world_party_sim.gd") as GDScript
	assert_not_null(sim_script, "WorldPartySim script must compile.")
	var sim: Node = sim_script.new() as Node
	var positions: Dictionary = {}
	for sid_v: Variant in Vault.settlements_by_id.keys():
		var sid: String = str(sid_v)
		var settlement: Dictionary = Vault.settlements_by_id[sid] as Dictionary
		var wx: float = (float(settlement.get("nx", 0.5)) - 0.5) * 320.0
		var wz: float = (float(settlement.get("ny", 0.5)) - 0.5) * 160.0
		positions[sid] = Vector3(wx, 1.0, wz)
	sim.call("setup", positions, Callable(self, "_flat_height"))
	assert_eq(CampaignState.world_parties_state.size(), (sim.get("parties") as Array).size(), "Initial visual parties must be included in the campaign save snapshot.")

	var old_markers: Array = sim.call("serialize_parties") as Array
	var legacy_halvar: Dictionary = {}
	for party_v: Variant in old_markers:
		var party: Dictionary = party_v as Dictionary
		if str(party.get("id", "")) == "raider_halvar_garamov":
			legacy_halvar = party.duplicate(true)
			break
	assert_false(legacy_halvar.is_empty())
	var legacy_duplicate: Dictionary = legacy_halvar.duplicate(true)
	legacy_duplicate["id"] = "raider_the_unpardoned"
	legacy_duplicate["name"] = "The Unpardoned Warband"
	old_markers.append(legacy_duplicate)
	sim.call("deserialize_parties", old_markers)

	var bands: int = 0
	var freight: int = 0
	var restored: Dictionary = {}
	for party_v: Variant in sim.get("parties") as Array:
		var party: Dictionary = party_v as Dictionary
		if str(party.get("faction", "")) == "unpardoned":
			bands += 1
			restored = party
		if str(party.get("id", "")) == "caravan_rimegard_freight_legacy":
			freight += 1
	assert_eq(bands, 1, "The visual world must show one Unpardoned marker after old-save migration.")
	assert_eq(freight, 1, "The obsolete duplicate becomes a neutral freight marker rather than another outlaw unit.")
	assert_eq(int(restored.get("member_count", 0)), 15)
	assert_false(bool(restored.get("is_hostile", true)))
	assert_eq(str(restored.get("from_id", "")), "wolfhaven")
	assert_eq(str(restored.get("to_id", "")), "rimegard")
	sim.free()
	CampaignState.world_parties_state = prior_world_state

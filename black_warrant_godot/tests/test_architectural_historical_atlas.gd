extends GutTest
## Regression coverage for the architectural atlas, Monolith ice-wall specification and retrospective biography register.
const _LandmarkSilhouettes := preload("res://src/overworld/landmark_silhouette_builder.gd")
const _DomainPanelScene: PackedScene = preload("res://ui/screens/domain_crowns_panel.tscn")
const _DomainPanelScript = preload("res://ui/screens/domain_crowns_panel.gd")

func test_architectural_profiles_reference_only_existing_settlements() -> void:
	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	assert_eq(int(atlas.get("schemaVersion", 0)), 1)
	var entries: Array = atlas.get("entries", []) as Array
	assert_true(entries.size() >= 27, "The Architectural Atlas must cover the expanded existing-location folios and subsites.")

	var seen: Dictionary = {}
	for entry_v: Variant in entries:
		assert_true(entry_v is Dictionary)
		var entry: Dictionary = entry_v as Dictionary
		var profile_id: String = str(entry.get("id", ""))
		assert_false(profile_id.is_empty())
		assert_false(seen.has(profile_id), "Architectural profile IDs must be unique.")
		seen[profile_id] = true
		assert_false(str(entry.get("architecturalThesis", "")).is_empty())
		assert_gt((entry.get("historicalLayers", []) as Array).size(), 0)
		assert_gt((entry.get("architecture", []) as Array).size(), 0)
		assert_gt((entry.get("sourceReferences", []) as Array).size(), 0)
		assert_gt((entry.get("gameplayConnections", []) as Array).size(), 0, "Every profile must identify its existing gameplay connection(s).")

		var settlement_id: String = str(entry.get("settlementId", ""))
		if not settlement_id.is_empty():
			assert_true(Vault.settlements_by_id.has(settlement_id), "Profile must resolve to an existing settlement.")
			var settlement: Dictionary = Vault.settlements_by_id.get(settlement_id, {}) as Dictionary
			assert_eq(str(settlement.get("architecturalProfileId", "")), profile_id)
		for linked_v: Variant in entry.get("linkedSettlementIds", []) as Array:
			assert_true(Vault.settlements_by_id.has(str(linked_v)), "A linked location must already exist.")

	assert_eq(Vault.settlements.size(), 120, "The architectural atlas must not create settlements.")
	assert_eq(Vault.routes.size(), 190, "The architectural atlas must not create route edges.")



func test_landmark_blueprints_cover_flagship_sites_without_creating_world_state() -> void:
	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	var entries: Array = atlas.get("entries", []) as Array
	assert_eq(entries.size(), 27, "Landmark expansion must use the bounded 27-profile atlas.")
	var required_ids: Array[String] = [
		"blackthorne_keep", "greybridge_bastion", "hollow_crown_citadel", "ordu_tengir",
		"silvercross", "valedorn_city", "falcrest", "goldmere", "krakens_reach",
		"the_monolith", "lumenhold", "quillspire", "ironvale", "rimegard",
		"island_of_exiles", "iron_tide", "solis_vane", "saints_rest_abbey",
		"altai_bazar", "aurevannis", "thornhall", "stags_leap"
	]
	assert_eq(required_ids.size(), 22, "Every flagship folio must receive a design charter.")
	for profile_id: String in required_ids:
		var profile: Dictionary = _find_architectural_profile(atlas, profile_id)
		assert_false(profile.is_empty(), "Required landmark profile must exist: " + profile_id)
		var program: Dictionary = profile.get("landmarkProgram", {}) as Dictionary
		assert_eq(int(program.get("schemaVersion", 0)), 1)
		assert_eq(str(program.get("status", "")), "DESIGN_BLUEPRINT_READ_ONLY")
		assert_eq((program.get("qualityAxes", []) as Array).size(), 10)
		assert_false(str(program.get("signatureVisual", "")).is_empty())
		assert_false(str(program.get("historicalMeaning", "")).is_empty())
		var decisions: Dictionary = program.get("designDecisions", {}) as Dictionary
		for decision_key: String in ["ADD", "DEEPEN", "ADAPT", "REJECT"]:
			assert_gt((decisions.get(decision_key, []) as Array).size(), 0, "%s must have %s decisions." % [profile_id, decision_key])
		assert_gt((program.get("existingGameplayHooks", []) as Array).size(), 0)
		assert_gt((program.get("canonGuardrails", []) as Array).size(), 0)
		assert_true(str(program.get("implementationBoundary", "")).contains("no save migration"))

	for settlement_id: String in ["greybridge", "quillspire", "island_of_exiles", "iron_tide", "solis_vane", "saints_rest", "altai_bazar", "aurevannis"]:
		assert_true(Vault.settlements_by_id.has(settlement_id), "New folio must link an existing settlement.")
		var settlement: Dictionary = Vault.settlements_by_id.get(settlement_id, {}) as Dictionary
		assert_false(str(settlement.get("architecturalProfileId", "")).is_empty())

	var monolith: Dictionary = _find_architectural_profile(atlas, "the_monolith")
	var monolith_program: Dictionary = monolith.get("landmarkProgram", {}) as Dictionary
	var frontier: Dictionary = monolith_program.get("frontierResearch", {}) as Dictionary
	assert_eq(str(frontier.get("status", "")), "UNVERIFIED_RESEARCH_DOSSIER")
	assert_true(str(frontier.get("contactStatus", "")).contains("not established"))
	assert_true(str(frontier.get("ecologicalStatus", "")).contains("No prehistoric species"))
	assert_gt((frontier.get("evidenceGates", []) as Array).size(), 0)

	assert_eq(Vault.settlements.size(), 120, "Landmark blueprints must not add settlements.")
	assert_eq(Vault.routes.size(), 190, "Landmark blueprints must not add route edges.")
	assert_eq(Vault.characters.size(), 134, "Landmark blueprints must not add characters.")
	assert_eq(CampaignState.SAVE_VERSION, 7, "The read-only design layer must not require a save migration.")


func test_landmark_live_context_reads_current_campaign_state_without_mutation() -> void:
	var panel: DomainCrownsPanel = _DomainPanelScene.instantiate() as DomainCrownsPanel
	var original_day: int = CampaignState.campaign_day
	var original_treasury: int = CampaignState.treasury_sm
	var original_grain: int = CampaignState.winter_grain_t
	var original_location: String = CampaignState.player_location_id
	var original_electors_pledged: int = CampaignState.electors_pledged

	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	var blackthorne: Dictionary = _find_architectural_profile(atlas, "blackthorne_keep")
	var keep_context: String = panel._format_landmark_campaign_context(blackthorne)
	assert_true(keep_context.contains("CAMPAIGN DAY"))
	assert_true(keep_context.contains("LIVE DOMAIN ACCOUNTS"))
	assert_true(keep_context.contains("BLACK BANNER"))
	assert_true(keep_context.contains(UITokens.format_int(original_treasury)))
	assert_true(keep_context.contains(UITokens.format_int(original_grain)))

	var valedorn: Dictionary = _find_architectural_profile(atlas, "valedorn_city")
	var valedorn_context: String = panel._format_landmark_campaign_context(valedorn)
	assert_true(valedorn_context.contains("HIGH THRONE RECOGNITION"))
	assert_true(valedorn_context.contains("%d / %d formal office recognitions" % [original_electors_pledged, CampaignState.electors_total]))

	assert_eq(CampaignState.campaign_day, original_day, "Landmark context must not advance the campaign clock.")
	assert_eq(CampaignState.treasury_sm, original_treasury, "Landmark context must not spend or mint currency.")
	assert_eq(CampaignState.winter_grain_t, original_grain, "Landmark context must not alter stores.")
	assert_eq(CampaignState.player_location_id, original_location, "Landmark context must not move the player.")
	assert_eq(CampaignState.electors_pledged, original_electors_pledged, "Landmark context must not alter pledges.")
	panel.free()


func test_monolith_is_a_grounded_thousand_foot_solid_ice_escapement() -> void:
	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	var monolith: Dictionary = _find_architectural_profile(atlas, "the_monolith")
	assert_false(monolith.is_empty())
	assert_eq(int(monolith.get("wallHeightFeet", 0)), 1000)
	assert_eq(int(monolith.get("defensiveLineMiles", 0)), 300)
	assert_true(bool(monolith.get("wallBodyIsSolidIce", false)))
	assert_false(bool(monolith.get("masonryCore", true)))
	assert_true(str(monolith.get("wallMaterial", "")).to_lower().contains("solid glacial ice"))
	assert_gt((monolith.get("engineeringConstraints", []) as Array).size(), 0)

	var settlement: Dictionary = Vault.settlements_by_id.get("the_monolith", {}) as Dictionary
	assert_false(settlement.is_empty())
	assert_true(str(settlement.get("description", "")).contains("1,000-foot"))
	assert_true(str(settlement.get("summary", "")).to_lower().contains("solid glacial ice"))
	assert_eq(int(settlement.get("garrison", 0)), 3200)
	assert_eq(int(settlement.get("population", 0)), 14000)


func test_bitterglass_remains_a_historical_subsite_not_a_map_node() -> void:
	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	var bitterglass: Dictionary = _find_architectural_profile(atlas, "bitterglass_custody_gallery")
	assert_false(bitterglass.is_empty())
	assert_true(str(bitterglass.get("settlementId", "")).is_empty())
	assert_eq((bitterglass.get("linkedSettlementIds", []) as Array).size(), 0)
	assert_false(Vault.settlements_by_id.has("bitterglass_custody_gallery"))
	var bitterglass_dependencies: Array = bitterglass.get("strategicDependencies", []) as Array
	assert_true(bitterglass_dependencies.has("No registered Deep Reach entrance"))


func test_volume_xci_is_retrospective_and_links_only_existing_characters() -> void:
	var history: Dictionary = Vault.historical_biographies
	assert_eq(int(history.get("schemaVersion", 0)), 1)
	assert_true(str(history.get("timelineBoundary", "")).contains("Campaign Day 1"))
	var collections: Array = history.get("collections", []) as Array
	var dossiers: Array = history.get("dossiers", []) as Array
	assert_eq(collections.size(), 11)
	assert_eq(dossiers.size(), 44)

	for dossier_v: Variant in dossiers:
		var dossier: Dictionary = dossier_v as Dictionary
		var character_id: String = str(dossier.get("characterId", ""))
		assert_true(Vault.characters_by_id.has(character_id), "No new runtime character may be created.")
		assert_true(str(dossier.get("publicBiography", "")).length() > 100)
		assert_true((dossier.get("collectionIds", []) as Array).size() > 0)
		var character: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		assert_true((character.get("archiveRecordIds", []) as Array).has("ext_1137"))
		assert_eq(str(dossier.get("archiveRecordId", "")), "ext_1137")

	var record_found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1137":
			record_found = true
			assert_eq(str(card.get("recordKind", "")), "historical-biography")
			assert_eq(str(card.get("visibility", "")), "public")
			assert_false(card.has("stages"))
			assert_false(card.has("choices"))
			assert_false(card.has("dispatch"))
	assert_true(record_found, "Volume XCI must be searchable through the existing Royal Archive.")
	assert_eq(Vault.characters.size(), 134, "The biography collection must not add runtime characters.")
	assert_eq(CampaignState.SAVE_VERSION, 7, "Retrospective lore must not require a save migration.")



func test_dramatic_evidence_docket_links_only_verified_existing_sites_and_people() -> void:
	var evidence: Array[Dictionary] = _DomainPanelScript.get_story_evidence_docket()
	var claims: Array[Dictionary] = _DomainPanelScript.get_valedorn_claim_docket()
	assert_eq(evidence.size(), 8)
	assert_eq(claims.size(), 5)
	assert_eq(Vault.characters.size(), 134)
	assert_eq(Vault.settlements.size(), 120)

	var found_archipelago: bool = false
	var found_warrant: bool = false
	var found_claims: bool = false
	for entry: Dictionary in evidence:
		var location_id: String = str(entry.get("location_id", ""))
		if not location_id.is_empty():
			assert_true(Vault.settlements_by_id.has(location_id), "Evidence Locate targets must use an existing map node: " + location_id)
		for character_v: Variant in entry.get("character_ids", []) as Array:
			assert_true(Vault.characters_by_id.has(str(character_v)), "Evidence dossiers must link existing roster IDs: " + str(character_v))
		var title: String = str(entry.get("title", ""))
		var detail: String = str(entry.get("detail", "")).to_lower()
		if title.contains("NORTHERN ARCHIPELAGO"):
			found_archipelago = true
			assert_eq(location_id, "the_monolith", "Locate must focus the established frontier reference, not invent an archipelago settlement.")
			assert_true(detail.contains("not a surveyed island chain"))
		if title.contains("TESTAMENT & THE CRIMSON SEAL"):
			found_warrant = true
			assert_true(detail.contains("not the general testament"))
			assert_true(detail.contains("exact text"))
			assert_true(detail.contains("has not received it"))
		if title.contains("FIVE CLAIMS"):
			found_claims = true
			assert_true(detail.contains("no predetermined successor"))
	assert_true(found_archipelago)
	assert_true(found_warrant)
	assert_true(found_claims)

	for claim: Dictionary in claims:
		assert_true(Vault.characters_by_id.has(str(claim.get("character_id", ""))))
	assert_false(Vault.settlements_by_id.has("northern_archipelago"), "The evidence UI must not create a settlement for unverified geography.")
	assert_false(Vault.characters_by_id.has("aveline_aldric"), "The proposed alternative heir must not replace the established claimants.")
	assert_eq(Vault.story_cards.size(), 1138)
	assert_eq(CampaignState.SAVE_VERSION, 7)


func test_native_landmark_silhouettes_use_existing_sites_and_low_draw_call_groups() -> void:
	var expected_ids: Array[String] = [
		"valedorn_city", "aurevannis", "blackthorne_ward", "rimegard", "falcrest",
		"grey_pass_bastion", "blackfen", "moat_ashcombe", "the_monolith",
		"frostspire_bastion", "greysea_rampart", "rimewatch_fort", "northmark_depot",
		"goldmere", "ironvale", "cinderforge", "ironcrag_hold", "quillspire",
		"lumenhold", "krakens_reach", "reefwatch_light", "five_mouths",
		"cloudbridge_city", "tiravel", "silvercross", "ordu_tengir", "altai_bazar",
		"thornhall", "stags_leap", "island_of_exiles", "elyrath_ruins",
		"saints_rest", "snowveil_abbey", "solis_vane", "iron_tide",
		"hollow_crown_citadel", "eagle_roost"
	]
	var original_settlements: int = Vault.settlements.size()
	var original_routes: int = Vault.routes.size()
	var original_characters: int = Vault.characters.size()
	var original_day: int = CampaignState.campaign_day
	var original_save_version: int = CampaignState.SAVE_VERSION
	var harness := Node3D.new()

	for settlement_id: String in expected_ids:
		assert_true(Vault.settlements_by_id.has(settlement_id), "Landmark must use an existing settlement: " + settlement_id)
		var seat := Node3D.new()
		harness.add_child(seat)
		var piece_count: int = _LandmarkSilhouettes.build(seat, settlement_id)
		assert_gt(piece_count, 0, "Landmark silhouette must produce visible geometry: " + settlement_id)
		var draw_groups: int = 0
		for child: Node in seat.get_children():
			assert_true(child is MultiMeshInstance3D, "Silhouette groups must use MultiMesh: " + settlement_id)
			var multi: MultiMesh = (child as MultiMeshInstance3D).multimesh
			assert_true(multi != null)
			assert_gt(multi.instance_count, 0)
			draw_groups += 1
		assert_true(draw_groups <= 5, "A landmark must use at most five grouped primitive/material draws: " + settlement_id)
		seat.free()

	harness.free()
	assert_eq(Vault.settlements.size(), original_settlements)
	assert_eq(Vault.routes.size(), original_routes)
	assert_eq(Vault.characters.size(), original_characters)
	assert_eq(CampaignState.campaign_day, original_day)
	assert_eq(CampaignState.SAVE_VERSION, original_save_version)


func test_landmark_context_surfaces_existing_route_politics_and_operational_data() -> void:
	var panel: DomainCrownsPanel = _DomainPanelScene.instantiate() as DomainCrownsPanel
	var original_relations: Dictionary = CampaignState.polity_relations.duplicate(true)
	var original_watch_readiness: int = CampaignState.watch_station_readiness
	var original_deep_reach_survey: Array = CampaignState.deep_reach_survey_pct.duplicate(true)
	var original_march_path: Array[String] = CampaignState.active_march_path.duplicate()
	var original_march_target: String = CampaignState.march_target_id
	var original_march_progress: float = CampaignState.march_progress

	CampaignState.polity_relations["garam"] = {
		"standing": -23,
		"stance": "guarded",
		"treaties": ["trade_writ", "non_aggression"]
	}
	CampaignState.watch_station_readiness = 87
	CampaignState.deep_reach_survey_pct = [80, 70, 60, 50, 40]
	CampaignState.active_march_path = ["crownbridge", "valedorn_city"]
	CampaignState.march_target_id = "crownbridge"
	CampaignState.march_progress = 0.5

	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	var rimegard: Dictionary = _find_architectural_profile(atlas, "rimegard")
	var rimegard_context: String = panel._format_landmark_campaign_context(rimegard)
	assert_true(rimegard_context.contains("LIVE POLITY RELATION"))
	assert_true(rimegard_context.contains("standing -23"))
	assert_true(rimegard_context.contains("guarded"))
	assert_true(rimegard_context.contains("2 treaties"))

	var blackthorne: Dictionary = _find_architectural_profile(atlas, "blackthorne_keep")
	var keep_context: String = panel._format_landmark_campaign_context(blackthorne)
	assert_true(keep_context.contains("Broken Crown 80%"))
	assert_true(keep_context.contains("Black Flumes 70%"))
	assert_true(keep_context.contains("Sunken Veins 60%"))
	assert_true(keep_context.contains("Iron Veins 50%"))
	assert_true(keep_context.contains("Crownless Deep 40%"))

	var monolith: Dictionary = _find_architectural_profile(atlas, "the_monolith")
	var monolith_context: String = panel._format_landmark_campaign_context(monolith)
	assert_true(monolith_context.contains("NORTHERN WATCH READINESS: 87%"))
	assert_true(monolith_context.contains("3,200 registered garrison"))
	assert_true(monolith_context.contains("14,000 residents"))

	var corridor: Dictionary = _find_architectural_profile(atlas, "northern_crown_corridor")
	var corridor_context: String = panel._format_landmark_campaign_context(corridor)
	assert_true(corridor_context.contains("REGISTERED ROUTE EDGES:"))
	assert_true(corridor_context.contains("ACTIVE MARCH: Crownbridge"))
	assert_true(corridor_context.contains("50% of current leg"))
	assert_true(corridor_context.contains("route hop(s) queued"))

	assert_eq(CampaignState.polity_relations["garam"], {
		"standing": -23,
		"stance": "guarded",
		"treaties": ["trade_writ", "non_aggression"]
	}, "Landmark presentation must read, not alter, the live polity ledger.")
	assert_eq(CampaignState.watch_station_readiness, 87)
	assert_eq(CampaignState.deep_reach_survey_pct, [80, 70, 60, 50, 40])
	assert_eq(CampaignState.active_march_path, ["crownbridge", "valedorn_city"])
	assert_eq(CampaignState.march_target_id, "crownbridge")
	assert_eq(CampaignState.march_progress, 0.5)

	CampaignState.polity_relations = original_relations
	CampaignState.watch_station_readiness = original_watch_readiness
	CampaignState.deep_reach_survey_pct = original_deep_reach_survey
	CampaignState.active_march_path = original_march_path
	CampaignState.march_target_id = original_march_target
	CampaignState.march_progress = original_march_progress
	panel.free()


func test_greybridge_folio_only_surfaces_its_two_black_stair_decisions() -> void:
	var panel: DomainCrownsPanel = _DomainPanelScene.instantiate() as DomainCrownsPanel
	var untouched: Dictionary = {"stage": 0, "pending_stage": -1, "choice_history": []}
	var untouched_context: String = panel._format_greybridge_campaign_context(untouched)
	assert_true(untouched_context.contains("No Greybridge-specific decision is recorded"))
	assert_false(untouched_context.contains("HISTORICAL THREAD"))

	var bridge_pending: Dictionary = {"stage": 0, "pending_stage": 0, "choice_history": []}
	var bridge_pending_context: String = panel._format_greybridge_campaign_context(bridge_pending)
	assert_true(bridge_pending_context.contains("GREYBRIDGE STRUCTURAL DECISION: Awaiting player resolution."))

	var mid_chain: Dictionary = {
		"stage": 4,
		"pending_stage": -1,
		"choice_history": [
			{"stage": 0, "choice_id": "bridge_low_load_trial"},
			{"stage": 1, "choice_id": "access_civilian_relief"},
			{"stage": 2, "choice_id": "grain_preserve"}
		]
	}
	var mid_chain_context: String = panel._format_greybridge_campaign_context(mid_chain)
	assert_true(mid_chain_context.contains("GREYBRIDGE STRUCTURAL DECISION: bounded low-load test authorized."))
	assert_false(mid_chain_context.contains("stage 4"))
	assert_false(mid_chain_context.contains("OPERATIONAL_FOLLOW_THROUGH"))

	var gate_pending: Dictionary = {
		"stage": 5,
		"pending_stage": 5,
		"choice_history": [{"stage": 0, "choice_id": "bridge_independent_audit"}]
	}
	var gate_pending_context: String = panel._format_greybridge_campaign_context(gate_pending)
	assert_true(gate_pending_context.contains("GREYBRIDGE STRUCTURAL DECISION: independent structural-and-traffic audit funded."))
	assert_true(gate_pending_context.contains("FROSTGATE / GREYBRIDGE GATE DECISION: Awaiting player resolution."))

	var completed: Dictionary = {
		"stage": 12,
		"pending_stage": -1,
		"choice_history": [
			{"stage": 0, "choice_id": "bridge_hold"},
			{"stage": 5, "choice_id": "gate_independent_review"},
			{"stage": 8, "choice_id": "corin_draining_plan"}
		]
	}
	var completed_context: String = panel._format_greybridge_campaign_context(completed)
	assert_true(completed_context.contains("GREYBRIDGE STRUCTURAL DECISION: existing crossing restriction retained."))
	assert_true(completed_context.contains("FROSTGATE / GREYBRIDGE GATE DECISION: independent gate review requested."))
	assert_false(completed_context.contains("stage 12"))
	assert_true(completed_context.contains("unrelated stages are not attributed to Greybridge"))
	panel.free()


func _find_architectural_profile(atlas: Dictionary, profile_id: String) -> Dictionary:
	for entry_v: Variant in atlas.get("entries", []) as Array:
		if entry_v is Dictionary and str((entry_v as Dictionary).get("id", "")) == profile_id:
			return entry_v as Dictionary
	return {}

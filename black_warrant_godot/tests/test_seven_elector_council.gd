extends GutTest
## Canonical seven-office Electoral Council coverage.

const _DomainPanelScene: PackedScene = preload("res://ui/screens/domain_crowns_panel.tscn")

const EXPECTED_HOLDERS: Dictionary = {
	"church_first_light": "aurelian_ix", "western_houses": "cedric_ashbourne",
	"northern_marches": "valric_thornwall", "goldmere": "elsbeth_goldmere",
	"veyrmark": "othmar_veyrmark", "ironvale": "oswin_ironholt",
	"chartered_cities": "lysa_quill"
}

func test_exact_seven_electoral_offices_and_holders_are_registered() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	assert_eq(CampaignState.electors_total, 7)
	assert_eq(CampaignState.electors_required, 4)
	assert_eq(CampaignState.electors_pledged, 0)
	assert_eq(CampaignState.high_throne_status, "contested")
	assert_eq(CampaignState.elector_standings.size(), 7)
	for office_id: String in EXPECTED_HOLDERS:
		assert_true(CampaignState.elector_standings.has(office_id))
		var rec: Dictionary = CampaignState.elector_standings[office_id] as Dictionary
		assert_eq(str(rec.get("holder_id", "")), str(EXPECTED_HOLDERS[office_id]))
		assert_false(bool(rec.get("petitioned", false)))
		assert_false(bool(rec.get("pledged", false)))
		assert_true(Vault.characters_by_id.has(str(EXPECTED_HOLDERS[office_id])))
	for invalid_id: String in ["garamov_domain", "valedorn", "garam", "marcher", "lumenhold"]:
		assert_false(CampaignState.elector_standings.has(invalid_id))
	assert_true(CampaignState.deserialize_state(backup))

func test_petition_and_standing_do_not_create_a_vote() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	CampaignState.treasury_sm = 5000
	var offers: Array[Dictionary] = []
	var capture: Callable = func(payload: Dictionary) -> void:
		offers.append(payload.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	CampaignState.dispatch_elector_envoy("western_houses")
	var rec: Dictionary = CampaignState.elector_standings["western_houses"] as Dictionary
	assert_eq(CampaignState.treasury_sm, 4200)
	assert_eq(int(rec.get("standing", 0)), 64)
	assert_true(bool(rec.get("petitioned", false)))
	assert_false(bool(rec.get("pledged", false)))
	assert_eq(CampaignState.electors_pledged, 0)
	assert_eq(offers.size(), 0)
	CampaignState.request_elector_recognition("western_houses")
	assert_false(bool(rec.get("pledged", false)), "Standing below 75 cannot receive a formal decision.")
	CampaignState.dispatch_elector_envoy("western_houses")
	assert_eq(CampaignState.treasury_sm, 3400)
	assert_eq(int(rec.get("standing", 0)), 78)
	assert_false(bool(rec.get("pledged", false)), "The standing threshold still is not a vote.")
	CampaignState.request_elector_recognition("western_houses")
	assert_true(bool(rec.get("pledged", false)))
	assert_eq(CampaignState.electors_pledged, 1)
	assert_eq(offers.size(), 0)
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_four_formal_recognitions_trigger_investiture_decision_and_persist() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	var offers: Array[Dictionary] = []
	var capture: Callable = func(payload: Dictionary) -> void:
		offers.append(payload.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	var selected: Array[String] = ["church_first_light", "western_houses", "northern_marches", "goldmere"]
	for office_id: String in selected:
		var rec: Dictionary = CampaignState.elector_standings[office_id] as Dictionary
		rec["petitioned"] = true
		rec["standing"] = 75
		CampaignState.request_elector_recognition(office_id)
	assert_eq(CampaignState.electors_pledged, 4)
	assert_eq(CampaignState.high_throne_status, "recognition_secured")
	assert_eq(offers.size(), 1)
	assert_eq(str(offers[0].get("id", "")), "high_throne_acclamation")
	var body: String = str(offers[0].get("body", ""))
	for office_id: String in selected:
		assert_true(body.contains(str((CampaignState.elector_standings[office_id] as Dictionary).get("office_name", ""))))
	assert_false(body.contains("Garamov Domain — House Garamov"))
	var treasury_before: int = CampaignState.treasury_sm
	var grain_before: int = CampaignState.winter_grain_t
	CampaignState.resolve_dispatch_choice({"high_throne_decision": "accept", "note": "Test investiture acceptance."})
	assert_eq(CampaignState.high_throne_status, "investiture_accepted")
	assert_eq(CampaignState.treasury_sm, treasury_before)
	assert_eq(CampaignState.winter_grain_t, grain_before)
	var saved: Dictionary = CampaignState.serialize_state()
	CampaignState.high_throne_status = "contested"
	assert_true(CampaignState.deserialize_state(saved))
	assert_eq(CampaignState.electors_pledged, 4)
	assert_eq(CampaignState.high_throne_status, "investiture_accepted")
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_legacy_save_discards_the_pseudo_elector_and_migrates_by_identity() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var legacy: Dictionary = backup.duplicate(true)
	legacy["electors_pledged"] = 1
	legacy["elector_standings"] = {
		"garamov_domain": {"name": "House Garamov (Blackthorne)", "standing": 100, "pledged": true},
		"goldmere": {"name": "Lady Elsbeth Goldmere", "standing": 64, "pledged": false},
		"veyrmark": {"name": "Duke Othmar of Veyrmark", "standing": 61, "pledged": false},
		"lumenhold": {"name": "Arch-Prelate Solon Vane", "standing": 49, "pledged": false},
		"valedorn": {"name": "Queen Isolde Valemont", "standing": 58, "pledged": false},
		"garam": {"name": "King Rovan III of Garam", "standing": 52, "pledged": false},
		"marcher": {"name": "Voivode Dragomir Vukovic", "standing": 56, "pledged": false}
	}
	legacy.erase("high_throne_status")
	assert_true(CampaignState.deserialize_state(legacy))
	assert_eq(CampaignState.electors_pledged, 0)
	assert_eq(CampaignState.elector_standings.size(), 7)
	assert_eq(int((CampaignState.elector_standings["goldmere"] as Dictionary).get("standing", 0)), 64)
	assert_eq(int((CampaignState.elector_standings["veyrmark"] as Dictionary).get("standing", 0)), 61)
	assert_eq(int((CampaignState.elector_standings["church_first_light"] as Dictionary).get("standing", 0)), 50)
	assert_eq(int((CampaignState.elector_standings["chartered_cities"] as Dictionary).get("standing", 0)), 50)
	assert_eq(CampaignState.high_throne_status, "contested")
	assert_true(CampaignState.deserialize_state(backup))

func test_malformed_canonical_office_identity_cannot_restore_a_forged_recognition() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	var malformed: Dictionary = backup.duplicate(true)
	var records: Dictionary = malformed.get("elector_standings", {}) as Dictionary
	var western: Dictionary = records.get("western_houses", {}) as Dictionary
	western["holder_id"] = "isolde_valemont"
	western["standing"] = 100
	western["petitioned"] = true
	western["pledged"] = true
	records["western_houses"] = western
	malformed["elector_standings"] = records
	malformed["electors_pledged"] = 4
	assert_true(CampaignState.deserialize_state(malformed))
	var restored: Dictionary = CampaignState.elector_standings["western_houses"] as Dictionary
	assert_eq(str(restored.get("holder_id", "")), "cedric_ashbourne")
	assert_eq(int(restored.get("standing", 0)), 50)
	assert_false(bool(restored.get("petitioned", false)))
	assert_false(bool(restored.get("pledged", false)))
	assert_eq(CampaignState.electors_pledged, 0)
	assert_true(CampaignState.deserialize_state(backup))

func test_unlanded_campaign_starts_without_elector_recognition() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_UNLANDED, "ashen")
	assert_eq(CampaignState.electors_total, 7)
	assert_eq(CampaignState.electors_required, 4)
	assert_eq(CampaignState.electors_pledged, 0)
	assert_eq(CampaignState.elector_standings.size(), 7)
	assert_true(CampaignState.deserialize_state(backup))

func test_generic_story_standing_delta_never_creates_a_vote_and_does_not_block_the_petition() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	var offers: Array[Dictionary] = []
	var capture: Callable = func(payload: Dictionary) -> void:
		offers.append(payload.duplicate(true))
	CampaignState.dispatch_offered.connect(capture)
	var rec: Dictionary = CampaignState.elector_standings["western_houses"] as Dictionary
	rec["standing"] = 85
	var treasury_before: int = CampaignState.treasury_sm
	CampaignState.resolve_dispatch_choice({"elector": "western_houses", "note": "A generic political reference changes only standing."})
	assert_eq(int(rec.get("standing", 0)), 100)
	assert_false(bool(rec.get("petitioned", false)))
	assert_false(bool(rec.get("pledged", false)), "Generic story standing is not a formal Electoral decision.")
	assert_eq(CampaignState.electors_pledged, 0)
	assert_eq(offers.size(), 0)
	CampaignState.dispatch_elector_envoy("western_houses")
	assert_true(bool(rec.get("petitioned", false)), "An office at 100 standing can still receive its first formal petition.")
	assert_eq(int(rec.get("standing", 0)), 100)
	assert_eq(CampaignState.treasury_sm, treasury_before - 800)
	assert_false(bool(rec.get("pledged", false)))
	assert_eq(CampaignState.electors_pledged, 0)
	CampaignState.dispatch_offered.disconnect(capture)
	assert_true(CampaignState.deserialize_state(backup))

func test_treaty_standing_bonus_does_not_create_an_elector_petition_or_vote() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	CampaignState.polity_relations = CampaignState.strategy_engine.create_initial_polity_relations(Vault.polities)
	var rec: Dictionary = CampaignState.elector_standings["veyrmark"] as Dictionary
	var initial_standing: int = int(rec.get("standing", 0))
	CampaignState.treasury_sm = 50000
	assert_true(CampaignState.negotiate_treaty("veyrmark", "non_aggression"))
	assert_eq(int(rec.get("standing", 0)), initial_standing + 6, "The existing treaty benefit still improves Veyrmark's diplomatic regard.")
	assert_false(bool(rec.get("petitioned", false)), "A treaty is not a sealed Electoral petition.")
	assert_false(bool(rec.get("pledged", false)), "A treaty and its standing bonus are not a formal recognition.")
	assert_eq(CampaignState.electors_pledged, 0)
	assert_true(CampaignState.deserialize_state(backup))


func test_valedorn_claims_panel_exposes_the_five_existing_claims_without_resolving_them() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	var panel: DomainCrownsPanel = _DomainPanelScene.instantiate() as DomainCrownsPanel
	add_child(panel)
	panel._crowns_tab = "valedorn"
	panel.show_crowns()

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
		assert_false(str(claim.get("basis", "")).is_empty())
		assert_false(str(claim.get("test", "")).is_empty())
	assert_eq(seen.size(), 5)

	var visible_text: PackedStringArray = PackedStringArray()
	_collect_docket_text(panel, visible_text)
	for character_id: String in expected_ids:
		var person: Dictionary = Vault.characters_by_id[character_id] as Dictionary
		assert_true(_contains_text(visible_text, str(person.get("name", "")).to_upper()), "The claimant's existing dossier name must be visible.")
	assert_true(_contains_text(visible_text, "ALDRIC III'S LAST TESTAMENT"))
	assert_true(_contains_text(visible_text, "Four of seven formal recognitions apply to the continental High Throne"))
	assert_true(_contains_text(visible_text, "Valedorn's separate royal succession"))
	assert_eq(CampaignState.campaign_day, 1)
	assert_eq(CampaignState.electors_pledged, 0)
	assert_eq(CampaignState.high_throne_status, "contested")
	panel.free()
	assert_true(CampaignState.deserialize_state(backup))


func test_story_evidence_panel_preserves_unknowns_and_does_not_mutate_campaign_state() -> void:
	var backup: Dictionary = CampaignState.serialize_state()
	CampaignState.start_new_campaign_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	var before: Dictionary = CampaignState.serialize_state()
	var panel: DomainCrownsPanel = _DomainPanelScene.instantiate() as DomainCrownsPanel
	add_child(panel)
	panel._crowns_tab = "evidence"
	panel.show_crowns()

	var docket: Array[Dictionary] = DomainCrownsPanel.get_story_evidence_docket()
	assert_eq(docket.size(), 6)
	var visible_text: PackedStringArray = PackedStringArray()
	_collect_docket_text(panel, visible_text)
	for required: String in [
		"HOLLOW CROWN", "unconfirmed", "THE VEILED COURT", "NORTHERN ARCHIPELAGO",
		"Master Garran Holt", "Campaign Day 1", "Roderic Vael", "not an eighth empire"
	]:
		assert_true(_contains_text(visible_text, required), "Evidence panel must expose the correct source boundary: " + required)
	for entry: Dictionary in docket:
		for character_id_v: Variant in entry.get("character_ids", []) as Array:
			assert_true(Vault.characters_by_id.has(str(character_id_v)), "Evidence links must resolve to existing characters.")
	assert_eq(CampaignState.serialize_state(), before, "Read-only evidence panels must not mutate saved campaign state.")
	panel.free()
	assert_true(CampaignState.deserialize_state(backup))


func _collect_docket_text(node: Node, output: PackedStringArray) -> void:
	if node is Label:
		output.append((node as Label).text)
	elif node is Button:
		output.append((node as Button).text)
	for child: Node in node.get_children():
		_collect_docket_text(child, output)


func _contains_text(values: PackedStringArray, needle: String) -> bool:
	for value: String in values:
		if value.contains(needle):
			return true
	return false

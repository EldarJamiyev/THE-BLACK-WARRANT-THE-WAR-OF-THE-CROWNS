extends GutTest
## Wave 5 GUT Verification — Modular Strangler-Fig CampaignState Facade & src/core/campaign_modules/.

const _SaveCodec := preload("res://src/core/campaign_modules/save_codec_v7.gd")
const _Chronicle := preload("res://src/core/campaign_modules/chronicle_ledger.gd")
const _Diplomacy := preload("res://src/core/campaign_modules/diplomacy_treaties.gd")
const _Domain := preload("res://src/core/campaign_modules/domain_deep_reach.gd")
const _DailyTick := preload("res://src/core/campaign_modules/sandbox_daily_tick.gd")
const _StoryEighth := preload("res://src/core/campaign_modules/story_eighth_measure.gd")
const _StoryHalvar := preload("res://src/core/campaign_modules/story_halvar_reckoning.gd")
const _StoryBlackStairA := preload("res://src/core/campaign_modules/story_black_stair_a.gd")
const _StoryThreeSeal := preload("res://src/core/campaign_modules/story_three_seal_crisis.gd")
const _TenCharCatalogA := preload("res://src/core/campaign_modules/ten_char_catalog_a.gd")
const _TenCharCatalogB := preload("res://src/core/campaign_modules/ten_char_catalog_b.gd")
const _NineLivesCatalogA := preload("res://src/core/campaign_modules/nine_lives_catalog_a.gd")
const _NineLivesCatalogB := preload("res://src/core/campaign_modules/nine_lives_catalog_b.gd")
const _ParleyJurisdiction := preload("res://src/core/campaign_modules/parley_jurisdictions.gd")

var _backup_state: Dictionary = {}

func before_each() -> void:
	_backup_state = CampaignState.serialize_state()

func after_each() -> void:
	if not _backup_state.is_empty():
		CampaignState.deserialize_state(_backup_state)

func test_chronicle_ledger_climate_calendar_and_cap() -> void:
	var c_autumn: Dictionary = _Chronicle.compute_climate_state(1)
	assert_false(bool(c_autumn["is_winter"]), "Day 1 must be Late Autumn.")
	assert_eq(str(c_autumn["season"]), "Late Autumn")
	var c_blackfrost: Dictionary = _Chronicle.compute_climate_state(25)
	assert_true(bool(c_blackfrost["is_winter"]), "Day 25 must be winter.")
	assert_eq(str(c_blackfrost["season"]), "Deep Winter (Blackfrost)")
	var entries: Array = []
	for i: int in range(1005):
		_Chronicle.append_entry(entries, 2, 6, "Entry %d" % i)
	assert_eq(entries.size(), _Chronicle.MAX_ENTRIES, "Chronicle must cap strictly at 1000 entries.")
	assert_true(str(entries[0]).contains("Entry 1004"), "Newest entry must sit at index 0.")
	var sanitized: String = _Chronicle.sanitize_complete_sentence("  \"northern ledger stays open\"  ")
	assert_eq(sanitized, "northern ledger stays open.")

func test_save_codec_v7_preserves_directed_relationships_and_halvar() -> void:
	CampaignState.adjust_relationship_axis("eldar_garamov", "isolde_valemont", "respect", 3, "Wave 5 save round-trip test.")
	var snap: Dictionary = _SaveCodec.build_snapshot(CampaignState)
	assert_eq(int(snap["save_version"]), 7, "SaveCodecV7 must emit SAVE_VERSION=7.")
	assert_true(snap.has("directed_relationships"), "Snapshot must persist directed_relationships.")
	assert_eq(str(snap["schema"]), "bw_godot_v7")
	var before_respect: int = CampaignState.get_relationship_axis_value("eldar_garamov", "isolde_valemont", "respect")
	var halvar_mock: Dictionary = {
		"parties": [{ "id": "unpardoned_halvar", "dir": -1, "progress": 0.42, "hop_idx": 2, "cooldown": 3.5, "speed": 0.08, "strength": 15 }]
	}
	var extracted: Dictionary = _SaveCodec.extract_halvar_party_record(halvar_mock)
	assert_almost_eq(float(extracted["progress"]), 0.42, 0.001, "Halvar progress must be extracted.")
	var target_parties: Array = [{ "id": "unpardoned_halvar", "dir": 1, "progress": 0.0, "hop_idx": 0, "cooldown": 0.0, "speed": 0.01, "strength": 10 }]
	_SaveCodec.restore_halvar_party_fields(target_parties, extracted)
	assert_eq(int((target_parties[0] as Dictionary)["hop_idx"]), 2, "Halvar hop_idx must be restored verbatim.")
	assert_eq(int((target_parties[0] as Dictionary)["dir"]), -1, "Halvar dir must be restored verbatim.")
	CampaignState.directed_relationships = {}
	assert_true(_SaveCodec.apply_snapshot(CampaignState, snap), "apply_snapshot must succeed.")
	assert_eq(CampaignState.get_relationship_axis_value("eldar_garamov", "isolde_valemont", "respect"), before_respect, "directed_relationships respect axis must survive round-trip.")

func test_diplomacy_domain_and_daily_tick_modules() -> void:
	var cost_summer: int = _Diplomacy.compute_march_grain_cost(90, false, 1)
	var cost_winter: int = _Diplomacy.compute_march_grain_cost(90, true, 1)
	assert_gt(cost_winter, cost_summer, "Winter march grain cost must exceed summer.")
	var wages: int = _Diplomacy.compute_daily_party_wages(CampaignState)
	assert_gt(wages, 0, "Active Black Banner daily wages must be positive.")
	var before_sm: int = CampaignState.treasury_sm
	var before_grain: int = CampaignState.winter_grain_t
	_Domain.procure_winter_grain(CampaignState)
	assert_eq(CampaignState.treasury_sm, before_sm - 1200, "procure_winter_grain must deduct 1200 SM.")
	assert_eq(CampaignState.winter_grain_t, before_grain + 320, "procure_winter_grain must add 320 t grain.")
	var stratum0_before: int = int(CampaignState.deep_reach_survey_pct[0])
	_Domain.fund_deep_reach_survey(CampaignState, 0)
	assert_eq(int(CampaignState.deep_reach_survey_pct[0]), mini(100, stratum0_before + 8), "Deep Reach survey must advance by +8%.")
	var tick_res: Dictionary = _DailyTick.step_daily_ledgers(CampaignState)
	assert_true(tick_res.has("economy") and tick_res.has("kingdom") and tick_res.has("dynasty"), "Daily tick must return all sandbox ledger results.")
	var spd_mult: float = _DailyTick.compute_travel_speed_mult(CampaignState)
	assert_between(spd_mult, 0.45, 1.25, "Travel speed multiplier must stay clamped.")

func test_extracted_story_catalog_and_parley_modules() -> void:
	var em_def: Dictionary = _StoryEighth._default_eighth_measure_state()
	assert_eq(str(em_def["status"]), "not_started")
	var hal_name: String = _StoryHalvar.get_halvar_reckoning_stage_name(0)
	assert_false(hal_name.is_empty(), "Halvar stage 0 name must resolve.")
	var bs_def: Dictionary = _StoryBlackStairA._default_black_stair_rivalry_state()
	assert_eq(str(bs_def["status"]), "not_started")
	var ts_def: Dictionary = _StoryThreeSeal._default_three_seal_crisis_state()
	assert_eq(int(ts_def["next_offer_day"]), 161, "Three-seal crisis start day must remain 161.")
	var tc_a: Dictionary = _TenCharCatalogA.stage_data(CampaignState, "torvan_keld", 0)
	assert_false(tc_a.is_empty(), "TenCharCatalogA must resolve torvan_keld stage 0.")
	assert_true(_TenCharCatalogA.stage_data(CampaignState, "causeway_price", 0).is_empty(), "TenCharCatalogA must return empty for slice-B arcs.")
	var tc_b: Dictionary = _TenCharCatalogB.stage_data(CampaignState, "causeway_price", 0)
	assert_false(tc_b.is_empty(), "TenCharCatalogB must resolve causeway_price stage 0.")
	var nl_a: Dictionary = _NineLivesCatalogA.stage_data(CampaignState, "torsten_frostmane", 0)
	assert_false(nl_a.is_empty(), "NineLivesCatalogA must resolve torsten_frostmane stage 0.")
	var nl_b: Dictionary = _NineLivesCatalogB.stage_data(CampaignState, "mirena_vaust", 0)
	assert_false(nl_b.is_empty(), "NineLivesCatalogB must resolve mirena_vaust stage 0.")
	var juris: String = _ParleyJurisdiction.get_character_jurisdiction("korvin_varga")
	assert_string_contains(juris, "Deep Reach", "Korvin Varga jurisdiction must cite Deep Reach engineering.")
	assert_eq(_ParleyJurisdiction.get_character_jurisdiction("eldar_garamov"), "", "Non-steward character returns empty lane note.")

func test_day1_narrative_boundary_and_zero_orphans() -> void:
	var before_count: int = CampaignState.chronicle.size()
	CampaignState.campaign_day = 5
	CampaignState.resolve_dispatch_choice({ "cassian_evidence": { "kind": "factor_account_ledger", "provenance": "x", "confidence": 0.9, "verified": true }, "note": "should be rejected" })
	assert_eq(CampaignState.chronicle.size(), before_count, "Retired fixed-day story choice must be rejected past Day 1 boundary.")
	assert_eq(CampaignState.SAVE_VERSION, 7, "CampaignState.SAVE_VERSION must remain 7.")
	assert_no_new_orphans("Wave 5 modular campaign checks must leave zero orphan nodes.")

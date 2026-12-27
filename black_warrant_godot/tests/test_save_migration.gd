extends GutTest
## Verifies Save/Load schema v3 round-trip and backward-compatible migration from save_version 1 & 2.

func test_save_v3_round_trip_and_v1_v2_migration() -> void:
	var backup: Dictionary = CampaignState.serialize_state()

	# Test v1 -> v3 migration
	var legacy_v1: Dictionary = {
		"schema": "bw_godot_v1",
		"campaign_day": 14,
		"treasury_sm": 42100,
		"winter_grain_t": 2150,
		"electors_pledged": 3,
		"player_location_id": "greybridge"
	}
	assert_true(CampaignState.deserialize_state(legacy_v1), "v1 payload must deserialize cleanly")
	assert_eq(CampaignState.campaign_day, 14)
	assert_eq(CampaignState.treasury_sm, 42100)
	assert_eq(CampaignState.equipped_right_weapon, "wpn_garamov_longsword", "v1 migration restores default longsword")
	assert_eq(CampaignState.watch_station_readiness, 92, "v1 migration initializes watch station readiness")
	assert_gte(CampaignState.polity_relations.size(), 13, "v1 migration initializes 13-polity relations")

	# Test v2 -> v3 migration
	var legacy_v2: Dictionary = {
		"save_version": 2,
		"schema": "bw_godot_v2",
		"campaign_day": 9,
		"treasury_sm": 39800,
		"equipped_right_weapon": "wpn_black_banner_halberd",
		"equipped_left_weapon": "wpn_heater_shield"
	}
	assert_true(CampaignState.deserialize_state(legacy_v2), "v2 payload must migrate cleanly to v3")
	assert_eq(CampaignState.equipped_right_weapon, "wpn_black_banner_halberd")
	assert_eq(CampaignState.academy_training_level, 1, "v2 migration initializes academy level")

	# Test v4 full round-trip (preserving v1/v2/v3 backward-compatible migration!)
	CampaignState.equipped_right_weapon = "wpn_black_banner_halberd"
	CampaignState.watch_station_readiness = 97
	CampaignState.academy_training_level = 3
	var snap_v4: Dictionary = CampaignState.serialize_state()
	assert_eq(int(snap_v4.get("save_version", 0)), CampaignState.SAVE_VERSION, "Current save_version must match CampaignState.SAVE_VERSION")
	assert_gte(int(snap_v4.get("save_version", 0)), 4, "Current save_version must be >= 4")
	CampaignState.equipped_right_weapon = "wpn_garamov_longsword"
	CampaignState.watch_station_readiness = 70
	CampaignState.academy_training_level = 1
	assert_true(CampaignState.deserialize_state(snap_v4), "v4 payload must round-trip cleanly")
	assert_eq(CampaignState.equipped_right_weapon, "wpn_black_banner_halberd")
	assert_eq(CampaignState.watch_station_readiness, 97)
	assert_eq(CampaignState.academy_training_level, 3)

	# Restore clean state
	CampaignState.deserialize_state(backup)

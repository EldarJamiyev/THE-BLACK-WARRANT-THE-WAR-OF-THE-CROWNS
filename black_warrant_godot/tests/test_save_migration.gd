extends GutTest
## Verifies Save/Load schema v2 round-trip and backward-compatible migration from save_version 1.

func test_save_v2_round_trip_and_v1_migration() -> void:
	var backup: Dictionary = CampaignState.serialize_state()

	# Test v1 -> v2 migration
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

	# Test v2 round-trip
	CampaignState.equipped_right_weapon = "wpn_black_banner_halberd"
	var snap_v2: Dictionary = CampaignState.serialize_state()
	assert_eq(int(snap_v2.get("save_version", 0)), 2)
	CampaignState.equipped_right_weapon = "wpn_garamov_longsword"
	assert_true(CampaignState.deserialize_state(snap_v2))
	assert_eq(CampaignState.equipped_right_weapon, "wpn_black_banner_halberd")

	# Restore clean state
	CampaignState.deserialize_state(backup)

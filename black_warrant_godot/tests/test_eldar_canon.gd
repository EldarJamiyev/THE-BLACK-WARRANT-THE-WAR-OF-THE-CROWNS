extends GutTest
## Verifies Eldar Garamov 100/100 Peak-Human Canon & Standalone Vault Integrity.

func test_eldar_garamov_100_peak_human_canon() -> void:
	assert_gte(Vault.characters.size(), 127, "At least 127 canonical characters required")
	assert_gte(Vault.settlements.size(), 120, "At least 120 canonical settlements required")
	assert_gte(Vault.polities.size(), 13, "At least 13 canonical polities required")
	assert_gte(Vault.story_cards.size(), 1025, "At least 1,025 Story Cards required")
	assert_gte(Vault.songs.size(), 40, "All 40 canonical MP3 songs required")

	var eldar: Dictionary = {}
	for c: Variant in Vault.characters:
		var d: Dictionary = c as Dictionary
		if str(d.get("id", "")) == "eldar_garamov":
			eldar = d
			break
	assert_false(eldar.is_empty(), "Eldar Garamov must exist in Vault.characters")
	var stats: Dictionary = eldar.get("stats", {}) as Dictionary
	for k: String in ["honour", "command", "martial", "diplomacy", "resolve"]:
		assert_eq(int(stats.get(k, 0)), 100, "Eldar Garamov stats.%s must be 100/100" % k)

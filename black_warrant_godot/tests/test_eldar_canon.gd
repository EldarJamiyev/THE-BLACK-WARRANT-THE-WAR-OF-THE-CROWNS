extends GutTest
## Verifies Eldar Garamov 99/100 Peak-Human Canon & Standalone Vault Integrity.

func test_eldar_garamov_99_peak_human_canon() -> void:
	assert_eq(Vault.characters.size(), 148, "Exactly 148 runtime character dossiers required, including nine House Garamov siblings and five post-opening Aeskar dossiers, including the established roster and four newly authored winter-arc dossiers")
	assert_eq(Vault.settlements.size(), 120, "Exactly 120 canonical settlements required")
	assert_eq(Vault.polities.size(), 13, "Exactly 13 canonical polities required")
	assert_eq(Vault.story_cards.size(), 1154, "Exactly 1,154 runtime Archive records required, including Volume LXXXIV ext_1130 and retrospective volumes ext_1131 through ext_1136")
	assert_eq(Vault.songs.size(), 40, "Exactly 40 canonical MP3 songs required")
	var volume_lxv_found: bool = false
	for card_v: Variant in Vault.story_cards:
		var card: Dictionary = card_v as Dictionary
		if str(card.get("id", "")) == "ext_1084":
			volume_lxv_found = true
			break
	assert_true(volume_lxv_found, "Volume LXV must be present without altering Eldar's canon")

	var eldar: Dictionary = {}
	for c: Variant in Vault.characters:
		var d: Dictionary = c as Dictionary
		if str(d.get("id", "")) == "eldar_garamov":
			eldar = d
			break
	assert_false(eldar.is_empty(), "Eldar Garamov must exist in Vault.characters")
	var stat_keys: Array[String] = ["honour", "command", "diplomacy", "intrigue", "stewardship", "martial", "resolve"]
	var stats: Dictionary = eldar.get("stats", {}) as Dictionary
	for k: String in stat_keys:
		assert_eq(int(stats.get(k, -1)), 99, "Eldar Garamov stats.%s must be 99/100" % k)
	assert_true(bool(stats.get("peakHuman", false)), "Eldar Garamov stats.peakHuman must be true")

	var peak_canon: Dictionary = eldar.get("peakCanon", {}) as Dictionary
	var peak_keys: Array[String] = ["honour", "intelligence", "strategicIntelligence", "courage", "strength", "speed", "endurance", "combatMastery", "tacticalJudgement", "memory", "composure", "willpower", "discipline", "leadership", "charisma", "authority", "resolve", "reputation"]
	for k: String in peak_keys:
		assert_eq(int(peak_canon.get(k, -1)), 99, "Eldar Garamov peakCanon.%s must be 99/100" % k)

	var dossier_stats: Dictionary = eldar.get("dossierStats", {}) as Dictionary
	for k: String in stat_keys:
		assert_eq(int(dossier_stats.get(k, -1)), 99, "Eldar Garamov dossierStats.%s must be 99/100" % k)

func test_aurevannis_canon_and_zero_ashenspire_references() -> void:
	assert_true(Vault.polities_by_id.has("ashen"), "Ashen Empire polity must exist in Vault.polities_by_id")
	var ashen_polity: Dictionary = Vault.polities_by_id.get("ashen", {}) as Dictionary
	assert_eq(str(ashen_polity.get("capitalId", "")), "aurevannis", "Ashen Empire capitalId must be aurevannis")

	assert_true(Vault.settlements_by_id.has("aurevannis"), "Aurevannis settlement must exist in Vault.settlements_by_id")
	var aurevannis: Dictionary = Vault.settlements_by_id.get("aurevannis", {}) as Dictionary
	assert_eq(str(aurevannis.get("name", "")), "Aurevannis", "Aurevannis canonical name must match")
	assert_eq(str(aurevannis.get("polityId", "")), "ashen", "Aurevannis must belong to Ashen Empire polity")
	assert_true(bool(aurevannis.get("isCapital", false)), "Aurevannis must be marked as capital")

	var ashenspire_settlement_hits: int = 0
	for s: Variant in Vault.settlements:
		var serialized_s: String = JSON.stringify(s).to_lower()
		if serialized_s.contains("ashenspire"):
			ashenspire_settlement_hits += 1
	assert_eq(ashenspire_settlement_hits, 0, "Forbidden name 'Ashenspire' must appear 0 times in Vault.settlements")

	var ashenspire_polity_hits: int = 0
	for p: Variant in Vault.polities:
		var serialized_p: String = JSON.stringify(p).to_lower()
		if serialized_p.contains("ashenspire"):
			ashenspire_polity_hits += 1
	assert_eq(ashenspire_polity_hits, 0, "Forbidden name 'Ashenspire' must appear 0 times in Vault.polities")

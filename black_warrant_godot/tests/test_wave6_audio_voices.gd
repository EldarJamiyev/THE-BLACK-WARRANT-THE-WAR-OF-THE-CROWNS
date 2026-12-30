extends GutTest
## test_wave6_audio_voices.gd — Wave 6 Verification Suite for Manifest-Driven Studio Foley,
## Non-Repeating Multi-Variant Shuffle, 24-Stream LRU Cap, VoiceCommanderBank Cooldown Gating,
## and 12-Loop Adaptive Biome/Weather Ambience Routing.

const _AudioDirectorScript := preload("res://src/audio/audio_director.gd")
const _SpatialFoleyScript := preload("res://src/audio/spatial_foley_bank.gd")
const _VoiceCommanderScript := preload("res://src/audio/voice_commander_bank.gd")


func test_spatial_foley_multivariant_shuffle_and_lru_cap_24() -> void:
	AudioManager.configure_audio_buses()
	var bank: Node = _SpatialFoleyScript.new()
	add_child_autofree(bank)
	assert_eq(int(bank.call("get_lru_cache_limit")), 24, "SpatialFoleyBank LRU cap must be 24 streams")
	assert_eq(_SpatialFoleyScript.normalize_foley_base_id("steel_clash_03"), "steel_clash", "Variant suffix strips cleanly")
	assert_eq(_SpatialFoleyScript.normalize_foley_base_id("footstep-stone-02"), "footstep_stone", "Hyphenated variant normalizes cleanly")

	# Non-repeating shuffle across 4 variants
	var prev_idx: int = -1
	var repeats: int = 0
	for _i: int in range(24):
		var pick: int = int(bank.call("pick_variant_index", "steel_clash", 4))
		assert_between(pick, 0, 3, "Variant index stays in [0, 3]")
		if pick == prev_idx:
			repeats += 1
		prev_idx = pick
	assert_eq(repeats, 0, "Consecutive foley variant picks must never repeat back-to-back")

	# Flood 32 synthetic IDs to confirm LRU strictly caps memory <= 24
	for i: int in range(32):
		var st: AudioStream = bank.call("get_stream_for_foley", "synthetic_probe_%02d" % i) as AudioStream
		assert_not_null(st, "Fallback PCM synthesizes missing foley ID")
	assert_lte(int(bank.call("get_cached_stream_count")), 24, "LRU cache must never exceed 24 loaded streams")

	bank.call("shutdown_and_release")
	assert_eq(int(bank.call("get_cached_stream_count")), 0, "shutdown_and_release releases all foley streams")
	assert_no_new_orphans()


func test_voice_commander_bank_clips_and_cooldown_gating() -> void:
	AudioManager.configure_audio_buses()
	var vb: Node = _VoiceCommanderScript.new()
	add_child_autofree(vb)
	assert_eq(vb.get_player_bus(), &"Voice", "VoiceCommanderBank must route strictly to Voice bus")
	var orders: Array[String] = vb.call("get_battle_order_ids") as Array[String]
	var greets: Array[String] = vb.call("get_court_greeting_ids") as Array[String]
	var heralds: Array[String] = vb.call("get_herald_call_ids") as Array[String]
	assert_gte(orders.size(), 4, "All 4 original battle order MP3s preserved")
	assert_gte(greets.size(), 6, "All 6 original court greeting MP3s preserved")
	assert_gte(heralds.size(), 1, "Original courier/herald MP3 preserved")

	# Verify deterministic >= 3.5s battle bark cooldown gating
	vb.call("set_clock_override_sec", 10.0)
	var first_ok: bool = bool(vb.call("play_battle_order", "charge"))
	assert_true(first_ok, "Initial battle order plays cleanly")
	vb.call("set_clock_override_sec", 11.2)
	var spam_blocked: bool = bool(vb.call("play_battle_order", "shieldwall"))
	assert_false(spam_blocked, "Battle bark within 3.5s cooldown must be suppressed")
	assert_eq(int(vb.get("suppressed_cooldown_count")), 1, "Cooldown suppression counter increments")
	vb.call("set_clock_override_sec", 13.6)
	var after_cd_ok: bool = bool(vb.call("play_battle_order", "volley"))
	assert_true(after_cd_ok, "Battle order allowed once >= 3.5s has elapsed")

	# Court greeting resolves full canonical IDs via first-name fallback
	assert_true(bool(vb.call("play_court_greeting", "aliya_jamiyeva")), "Aliya greeting resolves cleanly")
	assert_true(bool(vb.call("play_court_greeting", "eldar_garamov")), "Eldar greeting resolves cleanly")
	vb.call("shutdown_and_release")
	assert_eq(int(vb.call("get_cached_stream_count")), 0, "shutdown_and_release clears voice MP3 cache")
	assert_no_new_orphans()


func test_12_ambience_slots_and_interior_reverb_routing() -> void:
	AudioManager.configure_audio_buses()
	var slots: Array[String] = _AudioDirectorScript.get_ambience_slot_ids()
	assert_eq(slots.size(), 12, "Exactly 12 named ambience slots required")
	var rev_idx: int = AudioServer.get_bus_index("KeepReverb")
	var expected_interior: Array[String] = ["keep_hearth", "tavern_crowd", "cathedral_vault"]
	for slot_id: String in slots:
		var ok: bool = AudioManager.play_ambience_slot(slot_id, 0.25)
		assert_true(ok, "Ambience slot '%s' must resolve cleanly with canonical fallback" % slot_id)
		assert_eq(AudioManager.current_ambience_slot, slot_id, "Active slot matches request")
		var want_int: bool = slot_id in expected_interior
		assert_eq(AudioManager.interior_reverb_active, want_int, "Interior reverb state matches slot '%s'" % slot_id)
		assert_eq(AudioServer.is_bus_bypassing_effects(rev_idx), not want_int, "KeepReverb bypass matches slot '%s'" % slot_id)

	# Restore outdoor state so subsequent suites remain bypassed
	AudioManager.play_ambience_slot("autumn_wind", 0.25)
	assert_false(AudioManager.interior_reverb_active, "Outdoor slot leaves KeepReverb bypassed")
	assert_no_new_orphans()

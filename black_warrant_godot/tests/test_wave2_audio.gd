extends GutTest
## test_wave2_audio.gd — Wave 2 Verification Suite for Adaptive 40-MP3 Score Engine,
## AudioServer Bus/KeepReverb Topology & Pooled 3D Spatial Foley Bank.

const _AudioDirectorScript := preload("res://src/audio/audio_director.gd")
const _SpatialFoleyScript := preload("res://src/audio/spatial_foley_bank.gd")


func test_all_40_songs_mapped_across_6_playlists() -> void:
	var names: Array[String] = _AudioDirectorScript.get_playlist_names()
	assert_eq(names.size(), 6, "Must expose exactly 6 intensity playlists")
	var expected: Array[String] = ["KeepCourt", "OverworldMarch", "TensionParley", "DuelTension", "BattleClimax", "SiegeAndDirge"]
	var total_entries: int = 0
	var seen: Dictionary = {}
	for pname: String in expected:
		assert_has(names, pname, "Missing playlist: %s" % pname)
		var pool: Array[int] = _AudioDirectorScript.get_playlist_indices(pname)
		assert_gt(pool.size(), 0, "Playlist %s must be non-empty" % pname)
		for idx: int in pool:
			assert_between(idx, 0, 39, "Song index out of canonical 0..39 range")
			assert_false(seen.has(idx), "Duplicate song index %d in playlist %s" % [idx, pname])
			seen[idx] = pname
			total_entries += 1
	assert_eq(total_entries, 40, "All 40 canonical MP3 songs must be mapped exactly once")
	var missing: Array[int] = _AudioDirectorScript.get_unmapped_song_indices(40)
	assert_eq(missing.size(), 0, "Zero canonical songs may be orphaned")
	assert_eq(Vault.songs.size(), 40, "Vault must load 40 canonical songs")


func test_dual_deck_2_5s_crossfade_and_lpf_sweep() -> void:
	AudioManager.configure_audio_buses()
	var dir: Node = _AudioDirectorScript.new()
	add_child_autofree(dir)
	var first_pl: String = str(dir.call("set_intensity_state", "KeepCourt", 0.0, true))
	assert_eq(first_pl, "KeepCourt", "Initial intensity state resolves to KeepCourt")
	assert_true(bool(dir.get("crossfade_active")), "Starting a track initiates dual-deck crossfade")
	assert_almost_eq(float(dir.get("crossfade_duration")), 2.5, 0.01, "Crossfade duration must be 2.5s")

	# Advance halfway through 2.5s crossfade and check equal-power gains + LPF dip
	dir.call("step_crossfade", 1.25)
	var ga: float = float(dir.get("deck_a_gain_linear"))
	var gb: float = float(dir.get("deck_b_gain_linear"))
	assert_almost_eq(ga * ga + gb * gb, 1.0, 0.02, "Equal-power crossfade preserves power (ga^2 + gb^2 ~= 1)")
	var mid_cutoff: float = float(dir.get("current_lpf_cutoff_hz"))
	assert_lt(mid_cutoff, 16500.0, "LPF sweeps down during crossfade transition")

	# Complete crossfade to full lock: _process & LPF must shut down cleanly on BattleClimax/KeepCourt!
	dir.call("step_crossfade", 1.30)
	assert_false(bool(dir.get("crossfade_active")), "Crossfade finishes cleanly after 2.5s")
	assert_false(dir.is_processing(), "AudioDirector disables _process() when steady-state")
	var m_idx: int = AudioServer.get_bus_index("Music")
	assert_true(AudioServer.is_bus_bypassing_effects(m_idx), "Music bus LPF bypassed when steady-state on KeepCourt")

	# Escalate to BattleClimax with high combat heat
	var battle_pl: String = str(dir.call("update_from_scene", "Battle3D", 0.90))
	assert_eq(battle_pl, "BattleClimax", "Battle3D at high heat maps to BattleClimax")
	assert_true(bool(dir.get("crossfade_active")), "Scene escalation starts fresh crossfade")
	assert_true(dir.is_processing(), "AudioDirector wakes _process() during crossfade")
	dir.call("step_crossfade", 2.55)
	var battle_cutoff: float = float(dir.get("current_lpf_cutoff_hz"))
	assert_gt(battle_cutoff, 18000.0, "BattleClimax opens LPF wide for full clarity")
	assert_true(AudioServer.is_bus_bypassing_effects(m_idx), "BattleClimax steady-state bypasses LPF DSP")

	# Escalate to TensionParley and verify darker LPF contour enables filter
	var parley_pl: String = str(dir.call("update_from_scene", "parley", 0.0))
	assert_eq(parley_pl, "TensionParley", "Parley state maps to TensionParley")
	dir.call("step_crossfade", 2.6)
	assert_lt(float(dir.get("current_lpf_cutoff_hz")), 6000.0, "TensionParley narrows LPF for intimate tension")
	assert_false(AudioServer.is_bus_bypassing_effects(m_idx), "TensionParley enables LPF DSP")

	dir.call("shutdown_and_release")
	assert_eq(int(dir.call("get_cached_stream_count")), 0, "shutdown_and_release clears MP3 stream cache")
	assert_no_new_orphans()


func test_audio_bus_topology_and_keep_reverb_routing() -> void:
	AudioManager.configure_audio_buses()
	for bus_name: String in ["Master", "Music", "SFX", "SFX_World", "SFX_Combat", "Ambience", "Voice", "UI", "KeepReverb"]:
		var b_idx: int = AudioServer.get_bus_index(bus_name)
		assert_ne(b_idx, -1, "Required AudioBus missing: %s" % bus_name)

	# Confirm Master limiter and KeepReverb AudioEffectReverb exist
	var has_limiter: bool = false
	for i: int in range(AudioServer.get_bus_effect_count(0)):
		if AudioServer.get_bus_effect(0, i) is AudioEffectLimiter:
			has_limiter = true
	assert_true(has_limiter, "Master bus must have soft AudioEffectLimiter")

	var rev_idx: int = AudioServer.get_bus_index("KeepReverb")
	var has_reverb: bool = false
	for j: int in range(AudioServer.get_bus_effect_count(rev_idx)):
		if AudioServer.get_bus_effect(rev_idx, j) is AudioEffectReverb:
			has_reverb = true
	assert_true(has_reverb, "KeepReverb bus must include AudioEffectReverb")

	# Confirm automatic interior/exterior bus routing AND DSP bypass on AudioManager
	AudioManager.set_interior_mode(true)
	assert_eq(AudioManager.sfx_player.bus, &"KeepReverb", "Interior mode routes SFX through KeepReverb")
	assert_eq(AudioManager.ambient_player.bus, &"KeepReverb", "Interior mode routes Ambience through KeepReverb")
	assert_false(AudioServer.is_bus_bypassing_effects(rev_idx), "Interior mode enables KeepReverb DSP")
	assert_false(AudioServer.is_bus_mute(rev_idx), "Interior mode unmutes KeepReverb")
	AudioManager.set_interior_mode(false)
	assert_eq(AudioManager.sfx_player.bus, &"SFX_Combat", "Outdoor mode bypasses KeepReverb on SFX")
	assert_eq(AudioManager.ambient_player.bus, &"Ambience", "Outdoor mode bypasses KeepReverb on Ambience")
	assert_true(AudioServer.is_bus_bypassing_effects(rev_idx), "Outdoor mode bypasses KeepReverb DSP")
	assert_true(AudioServer.is_bus_mute(rev_idx), "Outdoor mode mutes KeepReverb bus")


func test_spatial_foley_bank_pool_synthesis_and_events() -> void:
	AudioManager.configure_audio_buses()
	var bank: Node = _SpatialFoleyScript.new()
	add_child_autofree(bank)
	var pool_sz: int = int(bank.call("get_pool_size"))
	assert_gte(pool_sz, 12, "SpatialFoleyBank must pre-allocate pooled AudioStreamPlayer3D nodes")

	# Every registered foley ID resolves to a non-null AudioStream (real MP3 or procedural WAV fallback)
	var ids: Array[String] = _SpatialFoleyScript.get_registered_foley_ids()
	assert_gte(ids.size(), 15, "Must cover all combat, bow, surface footstep, hoof, wind, horn & siege foley")
	for fid: String in ids:
		var st: AudioStream = bank.call("get_stream_for_foley", fid) as AudioStream
		assert_not_null(st, "Foley ID '%s' must resolve to playable AudioStream" % fid)

	# Zero-allocation reuse & interior/outdoor bus routing
	bank.call("set_interior_reverb", true)
	var em1: AudioStreamPlayer3D = bank.call("play_footstep", "stone", Vector3(1.0, 0.0, -2.0), 0.75) as AudioStreamPlayer3D
	assert_not_null(em1, "Footstep stone returns pooled emitter")
	assert_eq(em1.bus, &"KeepReverb", "Interior footsteps route through KeepReverb")
	assert_eq(int(bank.call("get_pool_size")), pool_sz, "Playing foley must never allocate new emitters")

	bank.call("set_interior_reverb", false)
	var em2: AudioStreamPlayer3D = bank.call("play_foley", "chamber_parry", Vector3(0.0, 1.5, 0.0), 1.0, "steel") as AudioStreamPlayer3D
	assert_not_null(em2, "Chamber parry returns pooled emitter")
	assert_eq(em2.bus, &"SFX_Combat", "Outdoor combat foley routes through SFX_Combat")
	assert_ne(em1, em2, "Consecutive plays advance ring-buffer pool cursor")

	# Verify Events signal wiring drives live foley without scene edits
	var plays_before: int = int(bank.get("total_plays"))
	Events.damage_dealt.emit(Vector3(2.0, 1.2, -3.0), 48.0, true, true)
	assert_eq(int(bank.get("total_plays")), plays_before + 1, "Events.damage_dealt triggers pooled spatial foley")
	assert_eq(str(bank.get("last_played_foley_id")), "chamber_parry", "Critical damage triggers chamber_parry chime")

	bank.call("shutdown_and_release")
	assert_eq(int(bank.call("get_cached_stream_count")), 0, "shutdown_and_release clears cached foley streams")
	assert_no_new_orphans()

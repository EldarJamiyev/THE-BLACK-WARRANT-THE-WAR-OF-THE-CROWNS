class_name AudioDirector
extends Node
## AudioDirector — Adaptive 40-MP3 Dual-Deck Score Engine.
## Maps all 40 canonical songs into 6 intensity playlists with beat-aligned 2.5s
## equal-power crossfades and low-pass filter sweeps reacting to scene & combat heat.

signal playlist_changed(playlist_name: String, track_index: int, track_title: String)

const CROSSFADE_DURATION_SEC: float = 2.5
const MAX_CUTOFF_HZ: float = 19500.0
const PARLEY_CUTOFF_HZ: float = 4200.0
const TRANSITION_DIP_CUTOFF_HZ: float = 1650.0
const TOTAL_CANONICAL_SONGS: int = 40
const EXPECTED_BEAT_SEC: float = 0.50 # 120 BPM alignment quantum for smooth entry phrasing

## Exhaustive partition of canonical song indices 0..39 across 6 intensity playlists (0 orphans, 0 duplicates).
const PLAYLIST_INDEX_MAP: Dictionary = {
	"KeepCourt": [0, 1, 4, 6, 8, 13, 14, 18, 27], "OverworldMarch": [7, 9, 10, 25, 26, 31, 36, 39],
	"TensionParley": [3, 5, 15, 19, 22, 24], "DuelTension": [2, 11, 12, 37, 38],
	"BattleClimax": [16, 17, 32, 33, 34, 35], "SiegeAndDirge": [20, 21, 23, 28, 29, 30],
}

const PLAYLIST_BASE_CUTOFF_HZ: Dictionary = {
	"KeepCourt": 19500.0, "OverworldMarch": 19500.0, "TensionParley": 4200.0,
	"DuelTension": 19500.0, "BattleClimax": 19500.0, "SiegeAndDirge": 6800.0,
}

const AMBIENCE_SLOT_IDS: Array[String] = [
	"keep_hearth", "winter_blizzard", "autumn_wind", "spring_rain",
	"summer_meadow", "greybridge_river", "forest_canopy", "steppe_wind",
	"siege_camp", "tavern_crowd", "alley_night", "cathedral_vault",
]
const INTERIOR_AMBIENCE_SLOTS: Array[String] = ["keep_hearth", "tavern_crowd", "cathedral_vault"]
const MAX_CACHED_STREAMS: int = 2
const LPF_ACTIVE_THRESHOLD_HZ: float = 18500.0

var deck_a: AudioStreamPlayer = null
var deck_b: AudioStreamPlayer = null
var active_deck_is_a: bool = true
var active_playlist: String = "KeepCourt"
var active_track_index: int = -1
var active_track_title: String = "Dawn Watch"
var combat_heat: float = 0.0
var muted: bool = false
var target_volume_db: float = -8.0

var crossfade_active: bool = false
var crossfade_elapsed: float = 0.0
var crossfade_duration: float = CROSSFADE_DURATION_SEC
var pending_beat_delay: float = 0.0
var current_lpf_cutoff_hz: float = MAX_CUTOFF_HZ
var deck_a_gain_linear: float = 1.0
var deck_b_gain_linear: float = 0.0

var _music_bus_idx: int = -1
var _lpf_effect_idx: int = -1
var _lpf_effect: AudioEffectLowPassFilter = null
var _song_stream_cache: Dictionary = {}
var _playlist_cursor: Dictionary = {}
var _vault_node: Node = null
var _events_node: Node = null
var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	_rng.randomize(); _cache_autoloads(); _ensure_music_bus_lpf(); _create_decks(); _connect_events(); set_process(false)

func _exit_tree() -> void:
	_disconnect_events(); shutdown_and_release()

func _cache_autoloads() -> void:
	if not is_inside_tree():
		return
	var r: Node = get_tree().root
	if _vault_node == null:
		_vault_node = r.get_node_or_null("Vault")
	if _events_node == null:
		_events_node = r.get_node_or_null("Events")

func _ensure_music_bus_lpf() -> void:
	_music_bus_idx = AudioServer.get_bus_index("Music")
	if _music_bus_idx == -1:
		return
	for i: int in range(AudioServer.get_bus_effect_count(_music_bus_idx)):
		var fx: AudioEffect = AudioServer.get_bus_effect(_music_bus_idx, i)
		if fx is AudioEffectLowPassFilter:
			_lpf_effect = fx as AudioEffectLowPassFilter; _lpf_effect_idx = i
			AudioServer.set_bus_effect_enabled(_music_bus_idx, _lpf_effect_idx, false); AudioServer.set_bus_bypass_effects(_music_bus_idx, true)
			return
	var lpf := AudioEffectLowPassFilter.new(); lpf.cutoff_hz = MAX_CUTOFF_HZ; lpf.resonance = 0.25
	_lpf_effect_idx = AudioServer.get_bus_effect_count(_music_bus_idx); AudioServer.add_bus_effect(_music_bus_idx, lpf)
	AudioServer.set_bus_effect_enabled(_music_bus_idx, _lpf_effect_idx, false); AudioServer.set_bus_bypass_effects(_music_bus_idx, true)
	_lpf_effect = lpf

func _create_decks() -> void:
	if deck_a == null:
		deck_a = AudioStreamPlayer.new(); deck_a.name = "ScoreDeckA"; deck_a.bus = &"Music"; deck_a.volume_db = target_volume_db
		deck_a.finished.connect(_on_deck_finished.bind(true)); add_child(deck_a)
	if deck_b == null:
		deck_b = AudioStreamPlayer.new(); deck_b.name = "ScoreDeckB"; deck_b.bus = &"Music"; deck_b.volume_db = -80.0
		deck_b.finished.connect(_on_deck_finished.bind(false)); add_child(deck_b)

func _connect_events() -> void:
	if _events_node == null:
		return
	for pair: Array in [["keep_mode_requested", _on_keep_mode_requested], ["parley_requested", _on_parley_requested], ["battle_requested", _on_battle_requested], ["duel_requested", _on_duel_requested], ["archive_requested", _on_archive_requested]]:
		var sig: String = str(pair[0]); var cb: Callable = pair[1] as Callable
		if _events_node.has_signal(sig) and not _events_node.is_connected(sig, cb):
			_events_node.connect(sig, cb)

func _disconnect_events() -> void:
	if _events_node == null or not is_instance_valid(_events_node):
		return
	for pair: Array in [["keep_mode_requested", _on_keep_mode_requested], ["parley_requested", _on_parley_requested], ["battle_requested", _on_battle_requested], ["duel_requested", _on_duel_requested], ["archive_requested", _on_archive_requested]]:
		var sig: String = str(pair[0]); var cb: Callable = pair[1] as Callable
		if _events_node.has_signal(sig) and _events_node.is_connected(sig, cb):
			_events_node.disconnect(sig, cb)

static func get_playlist_names() -> Array[String]:
	return ["KeepCourt", "OverworldMarch", "TensionParley", "DuelTension", "BattleClimax", "SiegeAndDirge"]

static func get_playlist_indices(playlist_name: String) -> Array[int]:
	var out: Array[int] = []
	var raw: Variant = PLAYLIST_INDEX_MAP.get(playlist_name, [])
	if raw is Array:
		for item: Variant in raw as Array:
			out.append(int(item))
	return out

static func get_all_mapped_indices() -> Array[int]:
	var out: Array[int] = []
	for pname: String in get_playlist_names():
		for idx: int in get_playlist_indices(pname):
			if not out.has(idx):
				out.append(idx)
	out.sort()
	return out

static func get_unmapped_song_indices(total_songs: int = TOTAL_CANONICAL_SONGS) -> Array[int]:
	var mapped: Array[int] = get_all_mapped_indices()
	var missing: Array[int] = []
	for i: int in range(total_songs):
		if not mapped.has(i):
			missing.append(i)
	return missing

static func find_playlist_for_track(song_index: int) -> String:
	for pname: String in get_playlist_names():
		if get_playlist_indices(pname).has(song_index):
			return pname
	return "OverworldMarch"

static func get_ambience_slot_ids() -> Array[String]:
	return AMBIENCE_SLOT_IDS.duplicate()

static func is_interior_ambience_slot(slot_id: String) -> bool:
	return slot_id.strip_edges().to_lower() in INTERIOR_AMBIENCE_SLOTS

static func resolve_ambience_slot(mood: String, season: String = "", biome: String = "") -> String:
	var m: String = mood.strip_edges().to_lower()
	if m in AMBIENCE_SLOT_IDS:
		return m
	var b: String = biome.strip_edges().to_lower()
	if m in ["court", "keep", "keep3d", "hall", "royal_court"]:
		return "keep_hearth"
	if m == "cathedral":
		return "cathedral_vault"
	if m == "tavern":
		return "tavern_crowd"
	if m in ["alley", "night_alley"]:
		return "alley_night"
	if m in ["siege", "siege3d", "war", "battle", "battle3d"]:
		return "siege_camp"
	if b.contains("river") or b.contains("greybridge") or b.contains("bridge"):
		return "greybridge_river"
	if b.contains("forest") or b.contains("pine") or b.contains("wood"):
		return "forest_canopy"
	if b.contains("steppe") or b.contains("desert") or b.contains("arid"):
		return "steppe_wind"
	match season.strip_edges().to_lower():
		"winter":
			return "winter_blizzard"
		"autumn", "late_autumn":
			return "autumn_wind"
		"spring":
			return "spring_rain"
		"summer":
			return "summer_meadow"
		_:
			return "winter_blizzard"

static func map_mood_to_playlist(mood: String, heat: float = 0.0) -> String:
	var m: String = mood.strip_edges().to_lower()
	if m in ["keepcourt", "overworldmarch", "tensionparley", "dueltension", "battleclimax", "siegeanddirge"]:
		for pname: String in get_playlist_names():
			if pname.to_lower() == m:
				return pname
	match m:
		"court", "keep", "keep3d", "hall", "royal_court", "archive":
			return "TensionParley" if heat >= 0.55 else "KeepCourt"
		"parley", "diplomacy", "intrigue", "title", "council":
			return "TensionParley"
		"duel", "duel3d", "spar":
			return "BattleClimax" if heat >= 0.80 else "DuelTension"
		"war", "battle", "battle3d", "combat":
			return "BattleClimax" if heat >= 0.35 else "DuelTension"
		"siege", "siege3d", "dirge", "defeat", "aftermath", "mourning":
			return "SiegeAndDirge"
		"campaign", "world", "world3d", "overworld", "march":
			return "BattleClimax" if heat >= 0.75 else ("TensionParley" if heat >= 0.45 else "OverworldMarch")
		_:
			return "OverworldMarch"

func update_from_scene(scene_name: String, new_heat: float = 0.0) -> String:
	return set_intensity_state(scene_name, new_heat, false)

func set_intensity_state(state_name: String, new_heat: float = 0.0, force_switch: bool = false) -> String:
	combat_heat = clampf(new_heat, 0.0, 1.0)
	var target_playlist: String = map_mood_to_playlist(state_name, combat_heat)
	if not force_switch and target_playlist == active_playlist and active_track_index >= 0:
		_apply_lpf_for_state(0.0)
		return active_playlist
	var chosen_idx: int = _pick_next_track_in_playlist(target_playlist)
	start_crossfade_to_track(chosen_idx, target_playlist, CROSSFADE_DURATION_SEC)
	return target_playlist

func _pick_next_track_in_playlist(playlist_name: String) -> int:
	var pool: Array[int] = get_playlist_indices(playlist_name)
	if pool.is_empty():
		return 0
	var cursor: int = int(_playlist_cursor.get(playlist_name, 0)) % pool.size()
	var chosen: int = pool[cursor]
	_playlist_cursor[playlist_name] = (cursor + 1) % pool.size()
	return chosen

func compute_beat_alignment_delay(deck_pos_sec: float) -> float:
	if deck_pos_sec <= 0.01:
		return 0.0
	var rem: float = fmod(deck_pos_sec, EXPECTED_BEAT_SEC)
	if rem < 0.04 or rem > (EXPECTED_BEAT_SEC - 0.04):
		return 0.0
	return EXPECTED_BEAT_SEC - rem

func start_crossfade_to_track(song_index: int, playlist_override: String = "", duration_sec: float = CROSSFADE_DURATION_SEC) -> bool:
	_cache_autoloads()
	_create_decks()
	var resolved_pl: String = playlist_override if not playlist_override.is_empty() else find_playlist_for_track(song_index)
	var out_deck: AudioStreamPlayer = deck_a if active_deck_is_a else deck_b
	var in_deck: AudioStreamPlayer = deck_b if active_deck_is_a else deck_a

	var stream_title: String = "Track %d" % song_index
	var loaded_stream: AudioStreamMP3 = _load_song_stream(song_index)
	if _vault_node != null:
		var songs_v: Variant = _vault_node.get("songs")
		if songs_v is Array:
			var songs_arr: Array = songs_v as Array
			if song_index >= 0 and song_index < songs_arr.size():
				var rec: Dictionary = songs_arr[song_index] as Dictionary
				stream_title = str(rec.get("title", stream_title))

	active_playlist = resolved_pl
	active_track_index = song_index
	active_track_title = stream_title
	crossfade_duration = maxf(0.15, duration_sec)
	crossfade_elapsed = 0.0
	crossfade_active = true
	pending_beat_delay = compute_beat_alignment_delay(out_deck.get_playback_position()) if (out_deck != null and out_deck.playing) else 0.0

	if in_deck != null and loaded_stream != null:
		in_deck.stream = loaded_stream
		in_deck.volume_db = -80.0
		if pending_beat_delay <= 0.001 and not DisplayServer.get_name() == "headless":
			in_deck.play()

	active_deck_is_a = not active_deck_is_a
	_apply_lpf_for_state(0.0)
	set_process(true)
	playlist_changed.emit(active_playlist, active_track_index, active_track_title)
	return loaded_stream != null

func _load_song_stream(song_index: int) -> AudioStreamMP3:
	if _song_stream_cache.has(song_index):
		return _song_stream_cache[song_index] as AudioStreamMP3
	if _vault_node == null:
		return null
	var songs_v: Variant = _vault_node.get("songs")
	if not (songs_v is Array):
		return null
	var songs_arr: Array = songs_v as Array
	if song_index < 0 or song_index >= songs_arr.size():
		return null
	var rec: Dictionary = songs_arr[song_index] as Dictionary
	var rel_path: String = str(rec.get("file", ""))
	if rel_path.is_empty():
		return null
	var abs_path: String = str(_vault_node.call("resolve_repo_asset", rel_path))
	if abs_path.is_empty() or not FileAccess.file_exists(abs_path):
		return null
	var stream: AudioStreamMP3 = AudioStreamMP3.load_from_file(abs_path)
	if stream != null:
		# Keep only active + incoming deck streams cached to minimize memory footprint
		if _song_stream_cache.size() >= MAX_CACHED_STREAMS:
			var oldest_key: Variant = _song_stream_cache.keys()[0]
			_song_stream_cache.erase(oldest_key)
		_song_stream_cache[song_index] = stream
	return stream

func _process(delta: float) -> void:
	if crossfade_active:
		step_crossfade(delta)

func step_crossfade(delta: float) -> void:
	if not crossfade_active:
		return
	if pending_beat_delay > 0.0:
		pending_beat_delay = maxf(0.0, pending_beat_delay - delta)
		if pending_beat_delay <= 0.0:
			var in_deck_start: AudioStreamPlayer = deck_a if active_deck_is_a else deck_b
			if in_deck_start != null and in_deck_start.stream != null and not in_deck_start.playing and DisplayServer.get_name() != "headless":
				in_deck_start.play()
		return

	crossfade_elapsed = minf(crossfade_duration, crossfade_elapsed + maxf(0.0, delta))
	var t: float = clampf(crossfade_elapsed / maxf(crossfade_duration, 0.01), 0.0, 1.0)
	var fade_in: float = sin(t * PI * 0.5)
	var fade_out: float = cos(t * PI * 0.5)

	deck_a_gain_linear = fade_in if active_deck_is_a else fade_out
	deck_b_gain_linear = fade_out if active_deck_is_a else fade_in

	_apply_deck_volumes()
	_apply_lpf_for_state(t)

	if t >= 1.0:
		crossfade_active = false
		set_process(false)
		_apply_lpf_for_state(1.0)
		var finished_out: AudioStreamPlayer = deck_b if active_deck_is_a else deck_a
		if finished_out != null and is_instance_valid(finished_out):
			finished_out.stop()
			finished_out.stream = null

func _apply_deck_volumes() -> void:
	if deck_a != null and is_instance_valid(deck_a):
		deck_a.volume_db = -80.0 if (muted or deck_a_gain_linear <= 0.001) else (target_volume_db + linear_to_db(deck_a_gain_linear))
	if deck_b != null and is_instance_valid(deck_b):
		deck_b.volume_db = -80.0 if (muted or deck_b_gain_linear <= 0.001) else (target_volume_db + linear_to_db(deck_b_gain_linear))

func _apply_lpf_for_state(fade_progress: float) -> void:
	var base_hz: float = float(PLAYLIST_BASE_CUTOFF_HZ.get(active_playlist, MAX_CUTOFF_HZ))
	var heat_boost: float = lerpf(0.0, 3200.0, combat_heat)
	var target_hz: float = clampf(base_hz + heat_boost, PARLEY_CUTOFF_HZ, MAX_CUTOFF_HZ)
	if crossfade_active:
		var dip_factor: float = sin(fade_progress * PI)
		current_lpf_cutoff_hz = lerpf(target_hz, TRANSITION_DIP_CUTOFF_HZ, dip_factor * 0.55)
	else:
		current_lpf_cutoff_hz = target_hz
	var want_lpf: bool = (not muted) and (crossfade_active or current_lpf_cutoff_hz < LPF_ACTIVE_THRESHOLD_HZ)
	if _lpf_effect != null:
		_lpf_effect.cutoff_hz = current_lpf_cutoff_hz
	if _music_bus_idx != -1 and _lpf_effect_idx != -1:
		AudioServer.set_bus_effect_enabled(_music_bus_idx, _lpf_effect_idx, want_lpf)
		AudioServer.set_bus_bypass_effects(_music_bus_idx, not want_lpf)

func set_muted(is_muted: bool) -> void:
	muted = is_muted
	_apply_deck_volumes()
	_apply_lpf_for_state(0.0)

func set_music_volume_db(vol_db: float) -> void:
	target_volume_db = clampf(vol_db, -60.0, 6.0)
	_apply_deck_volumes()

func get_cached_stream_count() -> int:
	return _song_stream_cache.size()

func get_active_deck() -> AudioStreamPlayer:
	return deck_a if active_deck_is_a else deck_b

func shutdown_and_release() -> void:
	crossfade_active = false
	set_process(false)
	for p_var: Variant in [deck_a, deck_b]:
		if is_instance_valid(p_var):
			var p: AudioStreamPlayer = p_var as AudioStreamPlayer
			p.stop()
			p.stream = null
	deck_a = null
	deck_b = null
	_song_stream_cache.clear()
	if _lpf_effect != null:
		_lpf_effect.cutoff_hz = MAX_CUTOFF_HZ
		_lpf_effect = null
	if _music_bus_idx != -1 and _lpf_effect_idx != -1:
		AudioServer.set_bus_effect_enabled(_music_bus_idx, _lpf_effect_idx, false)
		AudioServer.set_bus_bypass_effects(_music_bus_idx, true)

func _on_deck_finished(is_a: bool) -> void:
	if is_a != active_deck_is_a or crossfade_active:
		return
	var next_idx: int = _pick_next_track_in_playlist(active_playlist)
	start_crossfade_to_track(next_idx, active_playlist, CROSSFADE_DURATION_SEC)

func _on_keep_mode_requested(is_keep: bool) -> void:
	set_intensity_state("KeepCourt" if is_keep else "OverworldMarch", 0.0)
func _on_parley_requested(_character_id: String) -> void:
	set_intensity_state("TensionParley", 0.25)
func _on_battle_requested(_enemy_name: String) -> void:
	set_intensity_state("BattleClimax", 0.85)
func _on_duel_requested(_opponent_spec: Dictionary) -> void:
	set_intensity_state("DuelTension", 0.70)
func _on_archive_requested() -> void:
	set_intensity_state("TensionParley", 0.10)

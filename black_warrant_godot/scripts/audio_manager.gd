extends Node
## AudioManager — Adaptive 40-Track MP3 Soundtrack, 12-Slot Ambience, Bus Topology,
## Spatial Foley Host & Cooldown-Gated Voice Commander Integration.

signal track_changed(title: String, mood: String)

const _AudioDirectorScript := preload("res://src/audio/audio_director.gd")
const _SpatialFoleyScript := preload("res://src/audio/spatial_foley_bank.gd")
const _VoiceCommanderScript := preload("res://src/audio/voice_commander_bank.gd")
const UI_CLICK_COOLDOWN_MS: int = 85
const MAX_SFX_CACHE: int = 6

const AMBIENCE_SLOTS: Dictionary = {
	"keep_hearth": ["keep_hearth", "great-hall-hearth", "hearth"],
	"winter_blizzard": ["winter_blizzard", "mountain-blizzard", "winter-wind"],
	"autumn_wind": ["autumn_wind", "mountain-blizzard", "blackfen-marsh"],
	"spring_rain": ["spring_rain", "blackfen-marsh", "mountain-blizzard"],
	"summer_meadow": ["summer_meadow", "blackfen-marsh", "great-hall-hearth"],
	"greybridge_river": ["greybridge_river", "blackfen-marsh", "mountain-blizzard"],
	"forest_canopy": ["forest_canopy", "blackfen-marsh", "mountain-blizzard"],
	"steppe_wind": ["steppe_wind", "mountain-blizzard", "winter-wind"],
	"siege_camp": ["siege_camp", "battle-ambience", "mountain-blizzard"],
	"tavern_crowd": ["tavern_crowd", "great-hall-hearth", "hearth"],
	"alley_night": ["alley_night", "blackfen-marsh", "mountain-blizzard"],
	"cathedral_vault": ["cathedral_vault", "great-hall-hearth", "hearth"],
}

var music_player: AudioStreamPlayer
var ambient_player: AudioStreamPlayer
var sfx_player: AudioStreamPlayer
var ui_player: AudioStreamPlayer
var audio_director: Node = null
var spatial_foley: Node = null
var voice_bank: Node = null

var current_mood: String = "title"
var current_track_index: int = -1
var current_track_title: String = "Dawn Watch"
var current_ambience_id: String = ""
var current_ambience_slot: String = ""
var interior_reverb_active: bool = false
var muted: bool = false
var music_volume_db: float = -8.0
var ambient_volume_db: float = -16.0
var sfx_volume_db: float = -4.0
var ui_click_volume_db: float = -15.0

var _fade_tween: Tween = null
var _ambient_fade_tween: Tween = null
var _ui_click_stream: AudioStream = null
var _ui_click_checked: bool = false
var _last_ui_click_ms: int = 0
var _sfx_cache: Dictionary = {}
var _ambience_cache: Dictionary = {}
var _reverb_bus_idx: int = -1
var _reverb_effect_idx: int = -1
var _events_node: Node = null

func _ready() -> void:
	configure_audio_buses()
	_cache_reverb_bus()
	audio_director = _AudioDirectorScript.new()
	audio_director.name = "AudioDirector"
	add_child(audio_director)
	audio_director.connect("playlist_changed", _on_director_playlist_changed)
	spatial_foley = _SpatialFoleyScript.new()
	spatial_foley.name = "SpatialFoleyBank"
	add_child(spatial_foley)
	voice_bank = _VoiceCommanderScript.new()
	voice_bank.name = "VoiceCommanderBank"
	add_child(voice_bank)
	music_player = audio_director.get("deck_a") as AudioStreamPlayer

	ambient_player = AudioStreamPlayer.new()
	ambient_player.name = "AmbientPlayer"
	ambient_player.bus = &"Ambience"
	ambient_player.volume_db = ambient_volume_db
	add_child(ambient_player)
	sfx_player = AudioStreamPlayer.new()
	sfx_player.name = "SfxPlayer"
	sfx_player.bus = &"SFX_Combat"
	sfx_player.max_polyphony = 8
	sfx_player.volume_db = sfx_volume_db
	add_child(sfx_player)
	ui_player = AudioStreamPlayer.new()
	ui_player.name = "UiClickPlayer"
	ui_player.bus = &"UI"
	ui_player.max_polyphony = 4
	ui_player.volume_db = ui_click_volume_db
	add_child(ui_player)

	_events_node = get_tree().root.get_node_or_null("Events") if is_inside_tree() else null
	if _events_node != null and _events_node.has_signal("keep_mode_requested"):
		if not _events_node.is_connected("keep_mode_requested", set_interior_mode):
			_events_node.connect("keep_mode_requested", set_interior_mode)
	set_interior_mode(false)

func _cache_reverb_bus() -> void:
	_reverb_bus_idx = AudioServer.get_bus_index("KeepReverb")
	_reverb_effect_idx = -1
	if _reverb_bus_idx == -1:
		return
	for i: int in range(AudioServer.get_bus_effect_count(_reverb_bus_idx)):
		if AudioServer.get_bus_effect(_reverb_bus_idx, i) is AudioEffectReverb:
			_reverb_effect_idx = i
			return

func _exit_tree() -> void:
	if _events_node != null and is_instance_valid(_events_node) and _events_node.has_signal("keep_mode_requested"):
		if _events_node.is_connected("keep_mode_requested", set_interior_mode):
			_events_node.disconnect("keep_mode_requested", set_interior_mode)
	shutdown_and_release()

static func configure_audio_buses() -> void:
	AudioBusSetup.configure_buses()
	for spec: Array in [["SFX_World", "SFX"], ["SFX_Combat", "SFX"], ["Ambience", "Master"]]:
		var bname: String = str(spec[0])
		if AudioServer.get_bus_index(bname) == -1:
			var idx: int = AudioServer.bus_count
			AudioServer.add_bus(idx)
			AudioServer.set_bus_name(idx, bname)
			AudioServer.set_bus_send(idx, str(spec[1]))
	var rev_idx: int = AudioServer.get_bus_index("KeepReverb")
	if rev_idx != -1:
		var has_rev: bool = false
		for i: int in range(AudioServer.get_bus_effect_count(rev_idx)):
			if AudioServer.get_bus_effect(rev_idx, i) is AudioEffectReverb:
				has_rev = true
				break
		if not has_rev:
			var rev := AudioEffectReverb.new()
			rev.room_size = 0.68; rev.damping = 0.58; rev.wet = 0.28; rev.dry = 0.88; rev.hipass = 0.08
			AudioServer.add_bus_effect(rev_idx, rev)
		AudioServer.set_bus_effect_enabled(rev_idx, 0, false)
		AudioServer.set_bus_bypass_effects(rev_idx, true)
		AudioServer.set_bus_mute(rev_idx, true)

func set_interior_mode(is_interior: bool) -> void:
	interior_reverb_active = is_interior
	if _reverb_bus_idx == -1:
		_cache_reverb_bus()
	if _reverb_bus_idx != -1:
		if _reverb_effect_idx != -1:
			AudioServer.set_bus_effect_enabled(_reverb_bus_idx, _reverb_effect_idx, is_interior)
		AudioServer.set_bus_bypass_effects(_reverb_bus_idx, not is_interior)
		AudioServer.set_bus_mute(_reverb_bus_idx, not is_interior)
	if spatial_foley != null and spatial_foley.has_method("set_interior_reverb"):
		spatial_foley.call("set_interior_reverb", is_interior)
	if sfx_player != null:
		sfx_player.bus = &"KeepReverb" if is_interior else &"SFX_Combat"
	if ambient_player != null:
		ambient_player.bus = &"KeepReverb" if is_interior else &"Ambience"

func play_mood(mood: String) -> void:
	current_mood = mood
	var slot_id: String = _AudioDirectorScript.resolve_ambience_slot(mood)
	play_ambience_slot(slot_id, 1.5)
	if audio_director != null and audio_director.has_method("set_intensity_state"):
		audio_director.call("set_intensity_state", mood, 0.72 if mood == "war" else 0.0, true)

func play_ambience_for_mood(mood: String) -> void:
	play_ambience_slot(_AudioDirectorScript.resolve_ambience_slot(mood), 1.5)

func get_ambience_slot_ids() -> Array[String]:
	return _AudioDirectorScript.get_ambience_slot_ids()

func _resolve_ambience_file(key: String) -> String:
	if Vault.ambience_paths.has(key):
		var rel_path: String = str(Vault.ambience_paths.get(key, ""))
		if not rel_path.is_empty():
			var abs_v: String = Vault.resolve_repo_asset(rel_path)
			if not abs_v.is_empty() and FileAccess.file_exists(abs_v):
				return abs_v
	for ext: String in [".ogg", ".wav", ".mp3"]:
		var abs_p: String = Vault.resolve_repo_asset("assets/audio/ambience/" + key + ext)
		if not abs_p.is_empty() and FileAccess.file_exists(abs_p):
			return abs_p
	return ""

func _enable_loop(stream: AudioStream) -> void:
	if stream is AudioStreamMP3:
		(stream as AudioStreamMP3).loop = true
	elif stream is AudioStreamOggVorbis:
		(stream as AudioStreamOggVorbis).loop = true
	elif stream is AudioStreamWAV:
		(stream as AudioStreamWAV).loop_mode = AudioStreamWAV.LOOP_FORWARD

func play_ambience_slot(slot_id: String, fade_sec: float = 1.5) -> bool:
	if ambient_player == null:
		return false
	var norm_slot: String = slot_id.strip_edges().to_lower()
	if not AMBIENCE_SLOTS.has(norm_slot):
		norm_slot = _AudioDirectorScript.resolve_ambience_slot(norm_slot)
	set_interior_mode(_AudioDirectorScript.is_interior_ambience_slot(norm_slot))
	current_ambience_slot = norm_slot
	var chosen_key: String = ""
	var chosen_abs: String = ""
	var cands: Array = AMBIENCE_SLOTS.get(norm_slot, ["mountain-blizzard"]) as Array
	for key_v: Variant in cands:
		var k: String = str(key_v)
		var candidate_abs: String = _resolve_ambience_file(k)
		if not candidate_abs.is_empty():
			chosen_key = k
			chosen_abs = candidate_abs
			break
	if chosen_key.is_empty():
		if _ambient_fade_tween != null and _ambient_fade_tween.is_valid():
			_ambient_fade_tween.kill()
		if ambient_player.playing:
			ambient_player.stop()
		current_ambience_id = ""
		return false
	if chosen_key == current_ambience_id and ambient_player.playing:
		if muted:
			ambient_player.volume_db = -80.0
		return true
	var stream: AudioStream = _ambience_cache.get(chosen_key) as AudioStream
	if stream == null:
		stream = _SpatialFoleyScript.load_audio_stream_from_file(chosen_abs)
		if stream == null:
			return false
		_enable_loop(stream)
		_ambience_cache.clear()
		_ambience_cache[chosen_key] = stream
	current_ambience_id = chosen_key
	if _ambient_fade_tween != null and _ambient_fade_tween.is_valid():
		_ambient_fade_tween.kill()
	ambient_player.stream = stream
	if muted:
		ambient_player.volume_db = -80.0
		if DisplayServer.get_name() != "headless":
			ambient_player.play()
	else:
		ambient_player.volume_db = -42.0
		if DisplayServer.get_name() != "headless":
			ambient_player.play()
		_ambient_fade_tween = create_tween()
		_ambient_fade_tween.tween_property(ambient_player, "volume_db", ambient_volume_db, maxf(0.15, fade_sec))
	return true

func play_next_track() -> void:
	if Vault.songs.is_empty():
		return
	play_track_index((current_track_index + 1) % Vault.songs.size())

func play_track_index(idx: int) -> void:
	if idx < 0 or idx >= Vault.songs.size():
		return
	if audio_director != null and audio_director.has_method("start_crossfade_to_track"):
		audio_director.call("start_crossfade_to_track", idx, "", 2.5)
		music_player = audio_director.call("get_active_deck") as AudioStreamPlayer

func play_sfx(sfx_id: String) -> void:
	if muted or sfx_player == null:
		return
	var stream: AudioStream = _sfx_cache.get(sfx_id) as AudioStream
	if stream == null:
		var rel: String = str(Vault.sfx_paths.get(sfx_id, ""))
		if rel.is_empty():
			return
		stream = _SpatialFoleyScript.load_audio_stream_from_file(Vault.resolve_repo_asset(rel))
		if stream == null:
			return
		if _sfx_cache.size() >= MAX_SFX_CACHE:
			_sfx_cache.erase(_sfx_cache.keys()[0])
		_sfx_cache[sfx_id] = stream
	sfx_player.stream = stream
	sfx_player.pitch_scale = randf_range(0.95, 1.05)
	sfx_player.volume_db = sfx_volume_db
	if DisplayServer.get_name() != "headless":
		sfx_player.play()

func play_spatial_foley(foley_id: String, world_pos: Vector3, velocity_norm: float = 0.65, material_tag: String = "") -> AudioStreamPlayer3D:
	if muted or spatial_foley == null or not spatial_foley.has_method("play_foley"):
		return null
	return spatial_foley.call("play_foley", foley_id, world_pos, velocity_norm, material_tag) as AudioStreamPlayer3D

func play_battle_order(order_id: String, force_bypass_cooldown: bool = false) -> bool:
	if voice_bank == null or not voice_bank.has_method("play_battle_order"):
		return false
	return bool(voice_bank.call("play_battle_order", order_id, force_bypass_cooldown))

func play_court_greeting(char_id: String) -> bool:
	if voice_bank == null or not voice_bank.has_method("play_court_greeting"):
		return false
	return bool(voice_bank.call("play_court_greeting", char_id))

func play_herald_call(call_id: String) -> bool:
	if voice_bank == null or not voice_bank.has_method("play_herald_call"):
		return false
	return bool(voice_bank.call("play_herald_call", call_id))

func play_ui_click() -> void:
	if muted or ui_player == null:
		return
	var now_ms: int = Time.get_ticks_msec()
	if now_ms - _last_ui_click_ms < UI_CLICK_COOLDOWN_MS:
		return
	_last_ui_click_ms = now_ms
	if not _ui_click_checked:
		_ui_click_checked = true
		for key: String in ["wax-seal", "parchment-unfold"]:
			var rel: String = str(Vault.sfx_paths.get(key, ""))
			if rel.is_empty():
				continue
			_ui_click_stream = _SpatialFoleyScript.load_audio_stream_from_file(Vault.resolve_repo_asset(rel))
			if _ui_click_stream != null:
				break
	if _ui_click_stream == null:
		return
	ui_player.stream = _ui_click_stream
	ui_player.pitch_scale = randf_range(1.12, 1.22)
	ui_player.volume_db = ui_click_volume_db
	if DisplayServer.get_name() != "headless":
		ui_player.play()

func toggle_mute() -> bool:
	muted = not muted
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
	if _ambient_fade_tween != null and _ambient_fade_tween.is_valid():
		_ambient_fade_tween.kill()
	if audio_director != null and audio_director.has_method("set_muted"):
		audio_director.call("set_muted", muted)
	if spatial_foley != null:
		spatial_foley.set("muted", muted)
	if voice_bank != null and voice_bank.has_method("set_muted"):
		voice_bank.call("set_muted", muted)
	if ambient_player != null:
		ambient_player.volume_db = -80.0 if muted else ambient_volume_db
	return muted

func shutdown_and_release() -> void:
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
	_fade_tween = null
	if _ambient_fade_tween != null and _ambient_fade_tween.is_valid():
		_ambient_fade_tween.kill()
	_ambient_fade_tween = null
	for sub: Variant in [audio_director, spatial_foley, voice_bank]:
		if sub != null and is_instance_valid(sub) and (sub as Node).has_method("shutdown_and_release"):
			(sub as Node).call("shutdown_and_release")
	for p_var: Variant in [ambient_player, sfx_player, ui_player]:
		if is_instance_valid(p_var):
			var p: AudioStreamPlayer = p_var as AudioStreamPlayer
			p.stop()
			p.stream = null
	ambient_player = null; sfx_player = null; ui_player = null; music_player = null
	_ui_click_stream = null; _sfx_cache.clear(); _ambience_cache.clear()
	if _reverb_bus_idx != -1:
		if _reverb_effect_idx != -1:
			AudioServer.set_bus_effect_enabled(_reverb_bus_idx, _reverb_effect_idx, false)
		AudioServer.set_bus_bypass_effects(_reverb_bus_idx, true)
		AudioServer.set_bus_mute(_reverb_bus_idx, true)

func _on_director_playlist_changed(playlist_name: String, track_idx: int, track_title: String) -> void:
	current_track_index = track_idx
	current_track_title = track_title
	if audio_director != null and audio_director.has_method("get_active_deck"):
		music_player = audio_director.call("get_active_deck") as AudioStreamPlayer
	track_changed.emit(track_title, playlist_name)

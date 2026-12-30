extends Node
## AudioManager — Adaptive 40-Track MP3 Soundtrack, Dual-Layer Ambience, Bus Topology & Spatial Foley Host.
## Routes interior Keep/Cathedral SFX & ambience through KeepReverb automatically and releases all MP3 caches on exit.

signal track_changed(title: String, mood: String)

const _AudioDirectorScript := preload("res://src/audio/audio_director.gd")
const _SpatialFoleyScript := preload("res://src/audio/spatial_foley_bank.gd")
const UI_CLICK_COOLDOWN_MS: int = 85
const MAX_SFX_CACHE: int = 6

var music_player: AudioStreamPlayer
var ambient_player: AudioStreamPlayer
var sfx_player: AudioStreamPlayer
var ui_player: AudioStreamPlayer
var audio_director: Node = null
var spatial_foley: Node = null

var current_mood: String = "title"
var current_track_index: int = -1
var current_track_title: String = "Dawn Watch"
var current_ambience_id: String = ""
var interior_reverb_active: bool = false
var muted: bool = false
var music_volume_db: float = -8.0
var ambient_volume_db: float = -16.0
var sfx_volume_db: float = -4.0
var ui_click_volume_db: float = -15.0

var _fade_tween: Tween = null
var _ambient_fade_tween: Tween = null
var _ui_click_stream: AudioStreamMP3 = null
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

	# Keep music_player pointing at DeckA for 100% backward compatibility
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

	# Default to outdoor mode so KeepReverb AudioEffectReverb DSP is bypassed on boot/Title/World3D!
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

	# Add extended hierarchical buses required for clean spatial/reverb routing
	for spec: Array in [
		["SFX_World", "SFX"],
		["SFX_Combat", "SFX"],
		["Ambience", "Master"],
	]:
		var bname: String = str(spec[0])
		var send_to: String = str(spec[1])
		if AudioServer.get_bus_index(bname) == -1:
			var idx: int = AudioServer.bus_count
			AudioServer.add_bus(idx)
			AudioServer.set_bus_name(idx, bname)
			AudioServer.set_bus_send(idx, send_to)

	# Ensure subtle stone-hall AudioEffectReverb on KeepReverb
	var rev_idx: int = AudioServer.get_bus_index("KeepReverb")
	if rev_idx != -1:
		var has_rev: bool = false
		for i: int in range(AudioServer.get_bus_effect_count(rev_idx)):
			if AudioServer.get_bus_effect(rev_idx, i) is AudioEffectReverb:
				has_rev = true
				break
		if not has_rev:
			var rev := AudioEffectReverb.new()
			rev.room_size = 0.68
			rev.damping = 0.58
			rev.wet = 0.28
			rev.dry = 0.88
			rev.hipass = 0.08
			AudioServer.add_bus_effect(rev_idx, rev)
		# Keep stone-hall reverb bypassed until an interior scene explicitly activates it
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
	set_interior_mode(mood == "court" or mood == "keep" or mood == "cathedral")
	play_ambience_for_mood(mood)
	if audio_director != null and audio_director.has_method("set_intensity_state"):
		audio_director.call("set_intensity_state", mood, 0.72 if mood == "war" else 0.0, true)

func play_ambience_for_mood(mood: String) -> void:
	if ambient_player == null:
		return
	var candidates: Array[String] = _get_ambience_candidates_for_mood(mood)
	var chosen_key: String = ""
	var chosen_abs: String = ""
	for key: String in candidates:
		if Vault.ambience_paths.has(key):
			var rel_path: String = str(Vault.ambience_paths.get(key, ""))
			if rel_path.is_empty():
				continue
			var abs_path: String = Vault.resolve_repo_asset(rel_path)
			if not abs_path.is_empty() and FileAccess.file_exists(abs_path):
				chosen_key = key
				chosen_abs = abs_path
				break

	if chosen_key.is_empty():
		if _ambient_fade_tween != null and _ambient_fade_tween.is_valid():
			_ambient_fade_tween.kill()
		if ambient_player.playing:
			ambient_player.stop()
		current_ambience_id = ""
		return

	if chosen_key == current_ambience_id and ambient_player.playing:
		if muted:
			ambient_player.volume_db = -80.0
		return

	var stream: AudioStreamMP3 = _ambience_cache.get(chosen_key) as AudioStreamMP3
	if stream == null:
		stream = AudioStreamMP3.load_from_file(chosen_abs)
		if stream == null:
			return
		stream.loop = true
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
		_ambient_fade_tween.tween_property(ambient_player, "volume_db", ambient_volume_db, 1.5)

func _get_ambience_candidates_for_mood(mood: String) -> Array[String]:
	match mood:
		"court", "keep", "cathedral":
			return ["great-hall-hearth", "hearth", "hall"]
		"war", "battle", "siege":
			return ["battle-ambience", "battle", "blackfen-marsh", "mountain-blizzard"]
		"title", "campaign", "overworld":
			return ["mountain-blizzard", "winter-wind", "wind"]
		_:
			return ["mountain-blizzard", "great-hall-hearth", "blackfen-marsh"]

func play_next_track() -> void:
	if Vault.songs.is_empty():
		return
	var next_idx: int = (current_track_index + 1) % Vault.songs.size()
	play_track_index(next_idx)

func play_track_index(idx: int) -> void:
	if idx < 0 or idx >= Vault.songs.size():
		return
	if audio_director != null and audio_director.has_method("start_crossfade_to_track"):
		audio_director.call("start_crossfade_to_track", idx, "", 2.5)
		music_player = audio_director.call("get_active_deck") as AudioStreamPlayer

func play_sfx(sfx_id: String) -> void:
	if muted or sfx_player == null:
		return
	var stream: AudioStreamMP3 = _sfx_cache.get(sfx_id) as AudioStreamMP3
	if stream == null:
		var rel: String = str(Vault.sfx_paths.get(sfx_id, ""))
		if rel.is_empty():
			return
		var abs_path: String = Vault.resolve_repo_asset(rel)
		if abs_path.is_empty() or not FileAccess.file_exists(abs_path):
			return
		stream = AudioStreamMP3.load_from_file(abs_path)
		if stream == null:
			return
		if _sfx_cache.size() >= MAX_SFX_CACHE:
			var oldest_sfx: Variant = _sfx_cache.keys()[0]
			_sfx_cache.erase(oldest_sfx)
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

func play_ui_click() -> void:
	if muted or ui_player == null:
		return
	var now_ms: int = Time.get_ticks_msec()
	if now_ms - _last_ui_click_ms < UI_CLICK_COOLDOWN_MS:
		return
	_last_ui_click_ms = now_ms

	if not _ui_click_checked:
		_ui_click_checked = true
		var candidates: Array[String] = ["wax-seal", "parchment-unfold"]
		for key: String in candidates:
			var rel: String = str(Vault.sfx_paths.get(key, ""))
			if rel.is_empty():
				continue
			var abs_path: String = Vault.resolve_repo_asset(rel)
			if not abs_path.is_empty() and FileAccess.file_exists(abs_path):
				_ui_click_stream = AudioStreamMP3.load_from_file(abs_path)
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
	if audio_director != null and is_instance_valid(audio_director) and audio_director.has_method("shutdown_and_release"):
		audio_director.call("shutdown_and_release")
	if spatial_foley != null and is_instance_valid(spatial_foley) and spatial_foley.has_method("shutdown_and_release"):
		spatial_foley.call("shutdown_and_release")
	for p_var: Variant in [ambient_player, sfx_player, ui_player]:
		if is_instance_valid(p_var):
			var p: AudioStreamPlayer = p_var as AudioStreamPlayer
			p.stop()
			p.stream = null
	ambient_player = null
	sfx_player = null
	ui_player = null
	music_player = null
	_ui_click_stream = null
	_sfx_cache.clear()
	_ambience_cache.clear()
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

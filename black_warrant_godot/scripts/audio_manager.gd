extends Node
## AudioManager — Adaptive 40-Track MP3 Soundtrack, Dual-Layer Ambience & Grounded Medieval SFX Engine.

signal track_changed(title: String, mood: String)

const UI_CLICK_COOLDOWN_MS: int = 85

var music_player: AudioStreamPlayer
var ambient_player: AudioStreamPlayer
var sfx_player: AudioStreamPlayer
var ui_player: AudioStreamPlayer
var current_mood: String = "title"
var current_track_index: int = -1
var current_track_title: String = "Dawn Watch"
var current_ambience_id: String = ""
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

func _ready() -> void:
	AudioBusSetup.configure_buses()
	music_player = AudioStreamPlayer.new()
	music_player.name = "MusicPlayer"
	music_player.bus = &"Music"
	music_player.volume_db = music_volume_db
	music_player.finished.connect(_on_track_finished)
	add_child(music_player)

	ambient_player = AudioStreamPlayer.new()
	ambient_player.name = "AmbientPlayer"
	ambient_player.bus = &"SFX"
	ambient_player.volume_db = ambient_volume_db
	add_child(ambient_player)

	sfx_player = AudioStreamPlayer.new()
	sfx_player.name = "SfxPlayer"
	sfx_player.bus = &"SFX"
	sfx_player.max_polyphony = 8
	sfx_player.volume_db = sfx_volume_db
	add_child(sfx_player)

	ui_player = AudioStreamPlayer.new()
	ui_player.name = "UiClickPlayer"
	ui_player.bus = &"UI"
	ui_player.max_polyphony = 4
	ui_player.volume_db = ui_click_volume_db
	add_child(ui_player)

func play_mood(mood: String) -> void:
	current_mood = mood
	play_ambience_for_mood(mood)
	var pool: Array[int] = []
	for i: int in range(Vault.songs.size()):
		var entry: Dictionary = Vault.songs[i] as Dictionary
		if str(entry.get("mood", "")) == mood:
			pool.append(i)
	if pool.is_empty():
		for i: int in range(Vault.songs.size()):
			pool.append(i)
	if pool.is_empty():
		return
	var chosen: int = pool[randi() % pool.size()]
	play_track_index(chosen)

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

	var stream: AudioStreamMP3 = AudioStreamMP3.load_from_file(chosen_abs)
	if stream == null:
		return
	stream.loop = true
	current_ambience_id = chosen_key

	if _ambient_fade_tween != null and _ambient_fade_tween.is_valid():
		_ambient_fade_tween.kill()
	ambient_player.stream = stream
	if muted:
		ambient_player.volume_db = -80.0
		ambient_player.play()
	else:
		ambient_player.volume_db = -42.0
		ambient_player.play()
		_ambient_fade_tween = create_tween()
		_ambient_fade_tween.tween_property(ambient_player, "volume_db", ambient_volume_db, 1.5)

func _get_ambience_candidates_for_mood(mood: String) -> Array[String]:
	match mood:
		"court":
			return ["great-hall-hearth", "hearth", "hall"]
		"war":
			return ["battle-ambience", "battle", "blackfen-marsh", "mountain-blizzard"]
		"title", "campaign":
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
	var rec: Dictionary = Vault.songs[idx] as Dictionary
	var abs_path: String = Vault.resolve_repo_asset(str(rec.get("file", "")))
	if abs_path.is_empty() or not FileAccess.file_exists(abs_path):
		return
	var stream: AudioStreamMP3 = AudioStreamMP3.load_from_file(abs_path)
	if stream == null:
		return
	current_track_index = idx
	current_track_title = str(rec.get("title", "Sovereign Chronicle"))
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
	music_player.stream = stream
	if muted:
		music_player.volume_db = -80.0
		music_player.play()
	else:
		music_player.volume_db = -28.0
		music_player.play()
		_fade_tween = create_tween()
		_fade_tween.tween_property(music_player, "volume_db", music_volume_db, 1.1)
	track_changed.emit(current_track_title, str(rec.get("mood", "campaign")))

func play_sfx(sfx_id: String) -> void:
	if muted or sfx_player == null:
		return
	var rel: String = str(Vault.sfx_paths.get(sfx_id, ""))
	if rel.is_empty():
		return
	var abs_path: String = Vault.resolve_repo_asset(rel)
	if abs_path.is_empty() or not FileAccess.file_exists(abs_path):
		return
	var stream: AudioStreamMP3 = AudioStreamMP3.load_from_file(abs_path)
	if stream == null:
		return
	sfx_player.stream = stream
	sfx_player.pitch_scale = randf_range(0.95, 1.05)
	sfx_player.volume_db = sfx_volume_db
	sfx_player.play()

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
	ui_player.play()

func toggle_mute() -> bool:
	muted = not muted
	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()
	if _ambient_fade_tween != null and _ambient_fade_tween.is_valid():
		_ambient_fade_tween.kill()
	if music_player != null:
		music_player.volume_db = -80.0 if muted else music_volume_db
	if ambient_player != null:
		ambient_player.volume_db = -80.0 if muted else ambient_volume_db
	return muted

func _on_track_finished() -> void:
	play_mood(current_mood)

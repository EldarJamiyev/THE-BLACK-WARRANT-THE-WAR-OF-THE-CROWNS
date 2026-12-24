extends Node
## AudioManager — Adaptive 40-Track MP3 Soundtrack + Grounded Medieval SFX Engine.

signal track_changed(title: String, mood: String)

var music_player: AudioStreamPlayer
var sfx_player: AudioStreamPlayer
var current_mood: String = "title"
var current_track_index: int = -1
var current_track_title: String = "Dawn Watch"
var muted: bool = false
var music_volume_db: float = -8.0
var sfx_volume_db: float = -4.0

func _ready() -> void:
	AudioBusSetup.configure_buses()
	music_player = AudioStreamPlayer.new()
	music_player.bus = &"Music"
	music_player.volume_db = music_volume_db
	music_player.finished.connect(_on_track_finished)
	add_child(music_player)

	sfx_player = AudioStreamPlayer.new()
	sfx_player.bus = &"SFX"
	sfx_player.max_polyphony = 8
	sfx_player.volume_db = sfx_volume_db
	add_child(sfx_player)

func play_mood(mood: String) -> void:
	current_mood = mood
	var pool: Array = []
	for i in range(Vault.songs.size()):
		if str(Vault.songs[i].get("mood", "")) == mood:
			pool.append(i)
	if pool.is_empty():
		for i in range(Vault.songs.size()):
			pool.append(i)
	if pool.is_empty():
		return
	var chosen: int = pool[randi() % pool.size()]
	play_track_index(chosen)

func play_next_track() -> void:
	if Vault.songs.is_empty():
		return
	var next_idx := (current_track_index + 1) % Vault.songs.size()
	play_track_index(next_idx)

var _fade_tween: Tween = null

func play_track_index(idx: int) -> void:
	if idx < 0 or idx >= Vault.songs.size():
		return
	var rec: Dictionary = Vault.songs[idx]
	var abs_path := Vault.resolve_repo_asset(str(rec.get("file", "")))
	if not FileAccess.file_exists(abs_path):
		return
	var stream := AudioStreamMP3.load_from_file(abs_path)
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
	if muted:
		return
	var rel: String = str(Vault.sfx_paths.get(sfx_id, ""))
	if rel.is_empty():
		return
	var abs_path := Vault.resolve_repo_asset(rel)
	if not FileAccess.file_exists(abs_path):
		return
	var stream := AudioStreamMP3.load_from_file(abs_path)
	if stream == null:
		return
	sfx_player.stream = stream
	sfx_player.pitch_scale = randf_range(0.95, 1.05)
	sfx_player.volume_db = sfx_volume_db
	sfx_player.play()

func toggle_mute() -> bool:
	muted = not muted
	music_player.volume_db = -80.0 if muted else music_volume_db
	return muted

func _on_track_finished() -> void:
	play_mood(current_mood)

class_name VoiceCommanderBank
extends Node
## VoiceCommanderBank — Cooldown-Gated Tactical Orders, Court Greetings & Herald Calls.
## Preserves all 11 canonical clips under assets/audio/voices/ and layers Wave 6 clips from
## assets/audio/voices/battle_court/voice_manifest.json on the dedicated Voice AudioBus.

const _FoleyScript := preload("res://src/audio/spatial_foley_bank.gd")
const MIN_BATTLE_BARK_COOLDOWN_SEC: float = 3.5
const MAX_CACHED_STREAMS: int = 16
const WAVE6_VOICE_MANIFEST_REL: String = "assets/audio/voices/battle_court/voice_manifest.json"
const ORIG_VOICE_MAP: Dictionary = {
	"order:charge": "assets/audio/voices/order-charge.mp3",
	"order:retreat": "assets/audio/voices/order-retreat.mp3",
	"order:shieldwall": "assets/audio/voices/order-shieldwall.mp3",
	"order:volley": "assets/audio/voices/order-volley.mp3",
	"greeting:eldar_garamov": "assets/audio/voices/eldar-greeting.mp3",
	"greeting:aliya_jamiyeva": "assets/audio/voices/aliya-greeting.mp3",
	"greeting:cedric_ravenshield": "assets/audio/voices/cedric-greeting.mp3",
	"greeting:darius": "assets/audio/voices/darius-greeting.mp3",
	"greeting:isolde": "assets/audio/voices/isolde-greeting.mp3",
	"greeting:rovan": "assets/audio/voices/rovan-greeting.mp3",
	"herald:courier_frostgate": "assets/audio/voices/courier-frostgate.mp3",
}

var muted: bool = false
var volume_db: float = -3.0
var last_played_category: String = ""
var last_played_id: String = ""
var last_played_path: String = ""
var total_plays: int = 0
var suppressed_cooldown_count: int = 0
var suppressed_overlap_count: int = 0

var _player: AudioStreamPlayer = null
var _battle_orders: Dictionary = {}
var _court_greetings: Dictionary = {}
var _herald_calls: Dictionary = {}
var _stream_cache: Dictionary = {}
var _cache_order: Array[String] = []
var _last_battle_bark_sec: float = -999.0
var _clock_override_sec: float = -1.0
var _vault_node: Node = null
var _events_node: Node = null

func _ready() -> void:
	_cache_autoloads(); _ensure_player(); reload_manifest(); _connect_events()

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

func _ensure_player() -> void:
	if _player != null and is_instance_valid(_player):
		return
	_player = AudioStreamPlayer.new(); _player.name = "VoiceCommanderPlayer"
	_player.bus = &"Voice" if AudioServer.get_bus_index("Voice") != -1 else &"Master"
	_player.volume_db = volume_db; _player.max_polyphony = 1; add_child(_player)

func _connect_events() -> void:
	if _events_node == null:
		return
	for pair: Array in [["battle_requested", _on_battle_requested], ["parley_requested", _on_parley_requested], ["keep_mode_requested", _on_keep_mode_requested]]:
		var sig: String = str(pair[0]); var cb: Callable = pair[1] as Callable
		if _events_node.has_signal(sig) and not _events_node.is_connected(sig, cb):
			_events_node.connect(sig, cb)

func _disconnect_events() -> void:
	if _events_node == null or not is_instance_valid(_events_node):
		return
	for pair: Array in [["battle_requested", _on_battle_requested], ["parley_requested", _on_parley_requested], ["keep_mode_requested", _on_keep_mode_requested]]:
		var sig: String = str(pair[0]); var cb: Callable = pair[1] as Callable
		if _events_node.has_signal(sig) and _events_node.is_connected(sig, cb):
			_events_node.disconnect(sig, cb)

func _resolve_repo_path(rel_path: String) -> String:
	if _vault_node != null and _vault_node.has_method("resolve_repo_asset"):
		return str(_vault_node.call("resolve_repo_asset", rel_path))
	return ProjectSettings.globalize_path("res://").path_join("..").simplify_path().path_join(rel_path)

func _now_sec() -> float:
	return _clock_override_sec if _clock_override_sec >= 0.0 else float(Time.get_ticks_msec()) * 0.001

func set_clock_override_sec(sec: float) -> void:
	_clock_override_sec = sec

func reload_manifest() -> int:
	_battle_orders.clear(); _court_greetings.clear(); _herald_calls.clear()
	var loaded: int = 0
	for k_v: Variant in ORIG_VOICE_MAP.keys():
		var abs_p: String = _resolve_repo_path(str(ORIG_VOICE_MAP[k_v]))
		if not FileAccess.file_exists(abs_p):
			continue
		var sp: PackedStringArray = str(k_v).split(":")
		_register_entry(sp[0], sp[1], abs_p); loaded += 1
	var manifest_abs: String = _resolve_repo_path(WAVE6_VOICE_MANIFEST_REL)
	if FileAccess.file_exists(manifest_abs):
		var f: FileAccess = FileAccess.open(manifest_abs, FileAccess.READ)
		if f != null:
			var parsed: Variant = JSON.parse_string(f.get_as_text()); f.close()
			if parsed is Dictionary:
				loaded += _ingest_wave6_manifest(parsed as Dictionary)
	return loaded

func _ingest_wave6_manifest(root: Dictionary) -> int:
	var added: int = 0
	var clips_v: Variant = root.get("clips", root.get("voices", []))
	if clips_v is Array:
		for item_v: Variant in clips_v as Array:
			if not (item_v is Dictionary):
				continue
			var item: Dictionary = item_v as Dictionary
			var rel: String = str(item.get("path", item.get("file", "")))
			var abs_p: String = _resolve_repo_path(rel) if not rel.is_empty() else ""
			if abs_p.is_empty() or not FileAccess.file_exists(abs_p):
				continue
			var cat: String = str(item.get("category", "order")).strip_edges().to_lower()
			var cid: String = str(item.get("id", item.get("character_id", rel.get_file().get_basename()))).strip_edges().to_lower()
			_register_entry("greeting" if (cat.contains("greet") or cat.contains("court")) else ("herald" if (cat.contains("herald") or cat.contains("tourney")) else "order"), cid, abs_p)
			added += 1
	elif clips_v is Dictionary:
		for k_v: Variant in (clips_v as Dictionary).keys():
			var ck: String = str(k_v).to_lower()
			var sub: Variant = (clips_v as Dictionary)[k_v]
			if sub is Dictionary:
				for id_v: Variant in (sub as Dictionary).keys():
					var abs_p2: String = _resolve_repo_path(str((sub as Dictionary)[id_v]))
					if FileAccess.file_exists(abs_p2):
						_register_entry("greeting" if ck.contains("greet") else ("herald" if ck.contains("herald") else "order"), str(id_v).to_lower(), abs_p2)
						added += 1
	return added

func _register_entry(category: String, clip_id: String, abs_path: String) -> void:
	var key: String = clip_id.strip_edges().to_lower().replace("-", "_")
	match category:
		"greeting":
			_court_greetings[key] = abs_path
		"herald":
			_herald_calls[key] = abs_path
		_:
			_battle_orders[key] = abs_path

func _resolve_greeting_key(char_id: String) -> String:
	var key: String = char_id.strip_edges().to_lower().replace("-", "_")
	if _court_greetings.has(key):
		return key
	var first_tok: String = key.split("_")[0]
	return first_tok if _court_greetings.has(first_tok) else ""

func _touch_and_load(abs_path: String) -> AudioStream:
	if _stream_cache.has(abs_path):
		var hit: AudioStream = _stream_cache[abs_path] as AudioStream
		var idx: int = _cache_order.find(abs_path)
		if idx != -1:
			_cache_order.remove_at(idx)
		_cache_order.append(abs_path)
		return hit
	var loaded: AudioStream = _FoleyScript.load_audio_stream_from_file(abs_path)
	if loaded != null:
		_cache_order.append(abs_path); _stream_cache[abs_path] = loaded
		while _cache_order.size() > MAX_CACHED_STREAMS:
			var old_key: String = _cache_order[0]; _cache_order.remove_at(0); _stream_cache.erase(old_key)
	return loaded

func _play_clip(category: String, clip_id: String, abs_path: String) -> bool:
	_ensure_player()
	if muted or _player == null:
		return false
	if _player.playing:
		suppressed_overlap_count += 1
		return false
	var stream: AudioStream = _touch_and_load(abs_path)
	if stream == null:
		return false
	_player.bus = &"Voice" if AudioServer.get_bus_index("Voice") != -1 else &"Master"
	_player.volume_db = volume_db; _player.stream = stream
	if DisplayServer.get_name() != "headless":
		_player.play()
	last_played_category = category; last_played_id = clip_id; last_played_path = abs_path; total_plays += 1
	return true

func play_battle_order(order_id: String, force_bypass_cooldown: bool = false) -> bool:
	var key: String = order_id.strip_edges().to_lower().replace("-", "_")
	if not _battle_orders.has(key):
		return false
	var now: float = _now_sec()
	if not force_bypass_cooldown and (now - _last_battle_bark_sec) < MIN_BATTLE_BARK_COOLDOWN_SEC:
		suppressed_cooldown_count += 1
		return false
	var ok: bool = _play_clip("order", key, str(_battle_orders[key]))
	if ok:
		_last_battle_bark_sec = now
	return ok

func play_court_greeting(char_id: String) -> bool:
	var resolved: String = _resolve_greeting_key(char_id)
	return _play_clip("greeting", resolved, str(_court_greetings[resolved])) if not resolved.is_empty() else false

func play_herald_call(call_id: String) -> bool:
	var key: String = call_id.strip_edges().to_lower().replace("-", "_")
	return _play_clip("herald", key, str(_herald_calls[key])) if _herald_calls.has(key) else false

func _sorted_keys(d: Dictionary) -> Array[String]:
	var out: Array[String] = []
	for k_v: Variant in d.keys():
		out.append(str(k_v))
	out.sort()
	return out

func get_battle_order_ids() -> Array[String]:
	return _sorted_keys(_battle_orders)

func get_court_greeting_ids() -> Array[String]:
	return _sorted_keys(_court_greetings)

func get_herald_call_ids() -> Array[String]:
	return _sorted_keys(_herald_calls)

func get_player_bus() -> StringName:
	return _player.bus if (_player != null and is_instance_valid(_player)) else &"Voice"

func get_cached_stream_count() -> int:
	return _stream_cache.size()

func set_muted(is_muted: bool) -> void:
	muted = is_muted
	if _player != null and is_instance_valid(_player):
		_player.volume_db = -80.0 if muted else volume_db

func set_volume_db(vol_db: float) -> void:
	volume_db = clampf(vol_db, -60.0, 6.0)
	if _player != null and is_instance_valid(_player) and not muted:
		_player.volume_db = volume_db

func shutdown_and_release() -> void:
	if _player != null and is_instance_valid(_player):
		_player.stop(); _player.stream = null
	_stream_cache.clear(); _cache_order.clear()

func _on_battle_requested(_enemy_name: String) -> void:
	play_battle_order("charge")

func _on_parley_requested(character_id: String) -> void:
	play_court_greeting(character_id)

func _on_keep_mode_requested(is_keep: bool) -> void:
	if is_keep:
		play_court_greeting("eldar_garamov")

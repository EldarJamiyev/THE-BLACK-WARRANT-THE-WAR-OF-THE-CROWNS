class_name SpatialFoleyBank
extends Node
## SpatialFoleyBank — Zero-Allocation Pooled 3D AudioStreamPlayer3D Foley Engine.
## Manifest-driven CC0 WAV/OGG/MP3 loader with multi-variant non-repeating shuffle,
## bounded 24-stream LRU cache, deterministic PCM fallback & outdoor KeepReverb bypass.

const DEFAULT_POOL_SIZE: int = 16
const SAMPLE_RATE_HZ: int = 22050
const MAX_CACHED_STREAMS: int = 24
const WAVE6_MANIFEST_PATH: String = "res://data/asset_manifest_wave6.json"
const SFX_SCAN_REL_DIR: String = "assets/audio/sfx"

const REAL_SFX_ALIASES: Dictionary = {
	"shield_wood_thud": "shieldwall-clash",
	"steel_clash": "shieldwall-clash",
	"bow_release": "crossbow-volley",
	"hoof_gallop": "marching-hooves",
	"war_horn": "war-horn",
	"parchment_unfold": "parchment-unfold",
	"wax_seal": "wax-seal",
}

const ALL_FOLEY_IDS: Array[String] = [
	"steel_clash", "chamber_parry", "shield_wood_thud",
	"bow_draw", "bow_release", "arrow_whiz",
	"footstep_stone", "footstep_sand", "footstep_mud", "footstep_wood", "footstep_water",
	"hoof_gallop", "hearth_crackle", "wind_gust", "war_horn", "siege_gate_shatter",
]

const SURFACE_PITCH_MULT: Dictionary = {
	"stone": 1.08, "sand": 0.88, "mud": 0.78, "wood": 0.96, "water": 1.12,
}

var pool_size: int = DEFAULT_POOL_SIZE
var interior_reverb_active: bool = false
var muted: bool = false
var last_played_foley_id: String = ""
var last_played_variant_key: String = ""
var last_played_bus: StringName = &"SFX_Combat"
var total_plays: int = 0

var _emitters: Array[AudioStreamPlayer3D] = []
var _pool_cursor: int = 0
var _stream_cache: Dictionary = {}
var _cache_order: Array[String] = []
var _variant_map: Dictionary = {}
var _last_variant_idx: Dictionary = {}
var _manifest_loaded_count: int = 0
var _vault_node: Node = null
var _events_node: Node = null
var _has_reverb_bus: bool = false
var _has_world_bus: bool = false
var _has_combat_bus: bool = false
var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	_rng.seed = 420199
	_cache_autoloads()
	_cache_bus_flags()
	_allocate_pool(pool_size)
	reload_manifest()
	_connect_events()

func _cache_bus_flags() -> void:
	_has_reverb_bus = AudioServer.get_bus_index("KeepReverb") != -1
	_has_world_bus = AudioServer.get_bus_index("SFX_World") != -1
	_has_combat_bus = AudioServer.get_bus_index("SFX_Combat") != -1

func _exit_tree() -> void:
	_disconnect_events()
	shutdown_and_release()

func _cache_autoloads() -> void:
	if not is_inside_tree():
		return
	var r: Node = get_tree().root
	if _vault_node == null:
		_vault_node = r.get_node_or_null("Vault")
	if _events_node == null:
		_events_node = r.get_node_or_null("Events")

func _allocate_pool(count: int) -> void:
	if not _emitters.is_empty():
		return
	for i: int in range(maxi(4, count)):
		var p3 := AudioStreamPlayer3D.new()
		p3.name = "SpatialFoley_%02d" % i
		p3.bus = &"SFX_Combat"
		p3.unit_size = 7.5
		p3.max_distance = 72.0
		p3.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
		p3.max_polyphony = 1
		add_child(p3)
		_emitters.append(p3)

func _connect_events() -> void:
	if _events_node == null:
		return
	for pair: Array in [["damage_dealt", _on_damage_dealt], ["unit_killed", _on_unit_killed], ["weapon_equipped", _on_weapon_equipped], ["keep_mode_requested", _on_keep_mode_requested], ["battle_requested", _on_battle_requested], ["duel_requested", _on_duel_requested], ["location_entered", _on_location_entered]]:
		var sig: String = str(pair[0]); var cb: Callable = pair[1] as Callable
		if _events_node.has_signal(sig) and not _events_node.is_connected(sig, cb):
			_events_node.connect(sig, cb)

func _disconnect_events() -> void:
	if _events_node == null or not is_instance_valid(_events_node):
		return
	for pair: Array in [["damage_dealt", _on_damage_dealt], ["unit_killed", _on_unit_killed], ["weapon_equipped", _on_weapon_equipped], ["keep_mode_requested", _on_keep_mode_requested], ["battle_requested", _on_battle_requested], ["duel_requested", _on_duel_requested], ["location_entered", _on_location_entered]]:
		var sig: String = str(pair[0]); var cb: Callable = pair[1] as Callable
		if _events_node.has_signal(sig) and _events_node.is_connected(sig, cb):
			_events_node.disconnect(sig, cb)

static func load_audio_stream_from_file(abs_path: String) -> AudioStream:
	if abs_path.is_empty() or not FileAccess.file_exists(abs_path):
		return null
	var low: String = abs_path.to_lower()
	if low.ends_with(".ogg"):
		return AudioStreamOggVorbis.load_from_file(abs_path)
	if low.ends_with(".wav"):
		return AudioStreamWAV.load_from_file(abs_path)
	if low.ends_with(".mp3"):
		return AudioStreamMP3.load_from_file(abs_path)
	return null

static func normalize_foley_base_id(stem: String) -> String:
	var s: String = stem.strip_edges().to_lower().replace("-", "_")
	var parts: PackedStringArray = s.split("_")
	if parts.size() >= 2:
		var tail: String = parts[parts.size() - 1]
		if tail.is_valid_int() and tail.length() <= 3:
			parts.remove_at(parts.size() - 1)
			s = "_".join(parts)
	return s

func _resolve_repo_path(rel_path: String) -> String:
	if _vault_node != null and _vault_node.has_method("resolve_repo_asset"):
		return str(_vault_node.call("resolve_repo_asset", rel_path))
	return ProjectSettings.globalize_path("res://").path_join("..").simplify_path().path_join(rel_path)

func _register_variant(base_id: String, abs_path: String) -> void:
	if base_id.is_empty() or abs_path.is_empty():
		return
	if not _variant_map.has(base_id):
		_variant_map[base_id] = []
	var arr: Array = _variant_map[base_id] as Array
	if not arr.has(abs_path):
		arr.append(abs_path)
		_manifest_loaded_count += 1

func reload_manifest() -> int:
	_variant_map.clear()
	_last_variant_idx.clear()
	_manifest_loaded_count = 0

	var abs_manifest: String = ProjectSettings.globalize_path(WAVE6_MANIFEST_PATH)
	if FileAccess.file_exists(abs_manifest):
		var f: FileAccess = FileAccess.open(abs_manifest, FileAccess.READ)
		if f != null:
			var parsed: Variant = JSON.parse_string(f.get_as_text())
			f.close()
			if parsed is Dictionary:
				_ingest_manifest_dict(parsed as Dictionary)

	var scan_dir_abs: String = _resolve_repo_path(SFX_SCAN_REL_DIR)
	if DirAccess.dir_exists_absolute(scan_dir_abs):
		var da: DirAccess = DirAccess.open(scan_dir_abs)
		if da != null:
			var files: PackedStringArray = da.get_files()
			files.sort()
			for fname: String in files:
				var low: String = fname.to_lower()
				if not (low.ends_with(".ogg") or low.ends_with(".wav") or low.ends_with(".mp3")):
					continue
				var base_id: String = normalize_foley_base_id(fname.get_basename())
				_register_variant(base_id, scan_dir_abs.path_join(fname))
	return _manifest_loaded_count

func _ingest_manifest_dict(root: Dictionary) -> void:
	var raw_sfx: Variant = root.get("sfx", null)
	if raw_sfx == null and root.get("audio", null) is Dictionary:
		raw_sfx = (root.get("audio") as Dictionary).get("sfx", null)
	if raw_sfx is Array:
		for entry_v: Variant in raw_sfx as Array:
			if entry_v is Dictionary:
				var e: Dictionary = entry_v as Dictionary
				var rel: String = str(e.get("path", e.get("file", "")))
				if rel.is_empty():
					continue
				var bid: String = normalize_foley_base_id(str(e.get("event", e.get("id", rel.get_file().get_basename()))))
				var abs_p: String = _resolve_repo_path(rel)
				if FileAccess.file_exists(abs_p):
					_register_variant(bid, abs_p)
	elif raw_sfx is Dictionary:
		for k_v: Variant in (raw_sfx as Dictionary).keys():
			var bid: String = normalize_foley_base_id(str(k_v))
			var val: Variant = (raw_sfx as Dictionary)[k_v]
			if val is Array:
				for p_v: Variant in val as Array:
					var abs_p: String = _resolve_repo_path(str(p_v))
					if FileAccess.file_exists(abs_p):
						_register_variant(bid, abs_p)
			elif val is String:
				var abs_p2: String = _resolve_repo_path(str(val))
				if FileAccess.file_exists(abs_p2):
					_register_variant(bid, abs_p2)

func register_variant_paths_for_test(foley_id: String, paths: Array[String]) -> void:
	var bid: String = normalize_foley_base_id(foley_id)
	_variant_map[bid] = paths.duplicate()
	_last_variant_idx.erase(bid)

func get_variant_paths_for_foley(foley_id: String) -> Array[String]:
	var out: Array[String] = []
	var raw: Variant = _variant_map.get(normalize_foley_base_id(foley_id), [])
	if raw is Array:
		for item: Variant in raw as Array:
			out.append(str(item))
	return out

func pick_variant_index(foley_id: String, variant_count: int) -> int:
	if variant_count <= 1:
		return 0
	var last_idx: int = int(_last_variant_idx.get(foley_id, -1))
	var chosen: int = _rng.randi_range(0, variant_count - 1)
	if chosen == last_idx:
		chosen = (chosen + 1 + _rng.randi_range(0, variant_count - 2)) % variant_count
	_last_variant_idx[foley_id] = chosen
	return chosen

func get_pool_size() -> int:
	return _emitters.size()

func get_lru_cache_limit() -> int:
	return MAX_CACHED_STREAMS

func get_manifest_loaded_count() -> int:
	return _manifest_loaded_count

func get_active_emitter_count() -> int:
	var active_cnt: int = 0
	for p3: AudioStreamPlayer3D in _emitters:
		if is_instance_valid(p3) and p3.playing:
			active_cnt += 1
	return active_cnt

static func get_registered_foley_ids() -> Array[String]:
	return ALL_FOLEY_IDS.duplicate()

func set_interior_reverb(is_interior: bool) -> void:
	interior_reverb_active = is_interior

func _resolve_target_bus(foley_id: String) -> StringName:
	if interior_reverb_active and _has_reverb_bus:
		return &"KeepReverb"
	if foley_id.begins_with("footstep_") or foley_id in ["hoof_gallop", "hearth_crackle", "wind_gust"]:
		return &"SFX_World" if _has_world_bus else &"SFX"
	return &"SFX_Combat" if _has_combat_bus else &"SFX"

func play_foley(foley_id: String, world_pos: Vector3, velocity_norm: float = 0.65, material_tag: String = "") -> AudioStreamPlayer3D:
	if muted or _emitters.is_empty():
		return null
	var eff_id: String = foley_id
	if foley_id == "footstep" and not material_tag.is_empty():
		eff_id = "footstep_" + material_tag.to_lower()
	var norm_id: String = normalize_foley_base_id(eff_id)
	var variants: Array[String] = get_variant_paths_for_foley(norm_id)
	var chosen_key: String = norm_id
	var stream: AudioStream = null
	if not variants.is_empty():
		var v_idx: int = pick_variant_index(norm_id, variants.size())
		chosen_key = "%s#%d" % [norm_id, v_idx]
		stream = _get_or_load_cached_path(chosen_key, variants[v_idx])
	if stream == null:
		stream = get_stream_for_foley(eff_id)
		chosen_key = eff_id
	if stream == null:
		return null

	var emitter: AudioStreamPlayer3D = _emitters[_pool_cursor % _emitters.size()]
	_pool_cursor = (_pool_cursor + 1) % _emitters.size()
	if not is_instance_valid(emitter):
		return null
	var vel_c: float = clampf(velocity_norm, 0.10, 1.50)
	var mat_pitch: float = float(SURFACE_PITCH_MULT.get(material_tag.to_lower(), 1.0))
	var jitter: float = _rng.randf_range(0.92, 1.08)
	var target_bus: StringName = _resolve_target_bus(eff_id)
	emitter.bus = target_bus
	emitter.global_position = world_pos
	emitter.stream = stream
	emitter.pitch_scale = clampf(mat_pitch * lerpf(0.90, 1.12, clampf(vel_c, 0.0, 1.0)) * jitter, 0.55, 1.85)
	emitter.volume_db = clampf(lerpf(-18.0, -1.5, clampf(vel_c, 0.0, 1.0)), -30.0, 2.0)
	if DisplayServer.get_name() != "headless":
		emitter.play()
	last_played_foley_id = eff_id
	last_played_variant_key = chosen_key
	last_played_bus = target_bus
	total_plays += 1
	return emitter

func play_footstep(surface: String, world_pos: Vector3, speed_norm: float = 0.6) -> AudioStreamPlayer3D:
	var key: String = surface.strip_edges().to_lower()
	if not SURFACE_PITCH_MULT.has(key):
		key = "stone"
	return play_foley("footstep_" + key, world_pos, speed_norm, key)

func _touch_lru(cache_key: String, stream: AudioStream) -> void:
	var idx: int = _cache_order.find(cache_key)
	if idx != -1:
		_cache_order.remove_at(idx)
	_cache_order.append(cache_key)
	_stream_cache[cache_key] = stream
	while _cache_order.size() > MAX_CACHED_STREAMS:
		var evict_key: String = _cache_order[0]
		_cache_order.remove_at(0)
		_stream_cache.erase(evict_key)

func _get_or_load_cached_path(cache_key: String, abs_path: String) -> AudioStream:
	if _stream_cache.has(cache_key):
		var hit: AudioStream = _stream_cache[cache_key] as AudioStream
		_touch_lru(cache_key, hit)
		return hit
	var loaded: AudioStream = load_audio_stream_from_file(abs_path)
	if loaded != null:
		_touch_lru(cache_key, loaded)
	return loaded

func get_stream_for_foley(foley_id: String) -> AudioStream:
	if _stream_cache.has(foley_id):
		var hit: AudioStream = _stream_cache[foley_id] as AudioStream
		_touch_lru(foley_id, hit)
		return hit
	var stream: AudioStream = null
	var variants: Array[String] = get_variant_paths_for_foley(foley_id)
	if not variants.is_empty():
		stream = load_audio_stream_from_file(variants[0])
	if stream == null:
		var alias_key: String = str(REAL_SFX_ALIASES.get(foley_id, ""))
		if not alias_key.is_empty() and _vault_node != null:
			var sfx_map_v: Variant = _vault_node.get("sfx_paths")
			if sfx_map_v is Dictionary:
				var rel: String = str((sfx_map_v as Dictionary).get(alias_key, ""))
				if not rel.is_empty():
					stream = load_audio_stream_from_file(str(_vault_node.call("resolve_repo_asset", rel)))
	if stream == null:
		stream = _synthesize_foley_wav(foley_id)
	if stream != null:
		_touch_lru(foley_id, stream)
	return stream

func _synthesize_foley_wav(foley_id: String) -> AudioStreamWAV:
	var dur_sec: float = 0.24; var base_freq: float = 280.0; var noise_mix: float = 0.55; var decay: float = 9.0
	var synth_params: Dictionary = {
		"chamber_parry": [0.42, 1420.0, 0.22, 5.2], "steel_clash": [0.30, 860.0, 0.48, 7.5],
		"shield_wood_thud": [0.22, 135.0, 0.42, 11.0], "bow_draw": [0.36, 210.0, 0.30, 3.2],
		"bow_release": [0.18, 440.0, 0.35, 12.0], "arrow_whiz": [0.24, 920.0, 0.65, 6.5],
		"footstep_stone": [0.11, 190.0, 0.72, 22.0], "footstep_sand": [0.15, 540.0, 0.92, 14.0],
		"footstep_mud": [0.16, 120.0, 0.78, 13.0], "footstep_wood": [0.13, 165.0, 0.38, 18.0],
		"footstep_water": [0.22, 640.0, 0.90, 9.0], "hoof_gallop": [0.14, 155.0, 0.58, 19.0],
		"hearth_crackle": [0.28, 1120.0, 0.88, 10.0], "wind_gust": [0.55, 220.0, 0.95, 2.4],
		"war_horn": [0.65, 146.8, 0.08, 1.9], "siege_gate_shatter": [0.52, 92.0, 0.78, 4.6],
	}
	if synth_params.has(foley_id):
		var sp: Array = synth_params[foley_id] as Array
		dur_sec = float(sp[0]); base_freq = float(sp[1]); noise_mix = float(sp[2]); decay = float(sp[3])
	var sample_count: int = maxi(256, int(roundf(dur_sec * float(SAMPLE_RATE_HZ))))
	var bytes := PackedByteArray(); bytes.resize(sample_count * 2)
	var lp_state: float = 0.0
	var synth_rng := RandomNumberGenerator.new(); synth_rng.seed = abs(foley_id.hash()) + 17
	for i: int in range(sample_count):
		var t: float = float(i) / float(SAMPLE_RATE_HZ)
		var env: float = exp(-decay * t) * clampf(t * 160.0, 0.0, 1.0)
		var tone: float = sin(TAU * base_freq * t) * 0.65 + sin(TAU * (base_freq * 1.498) * t) * 0.35
		if foley_id == "chamber_parry":
			tone += sin(TAU * 2840.0 * t) * 0.28 * exp(-4.0 * t)
		elif foley_id == "siege_gate_shatter":
			tone += sin(TAU * 58.0 * t) * 0.55
		lp_state = lerpf(lp_state, synth_rng.randf_range(-1.0, 1.0), 0.28 if foley_id in ["wind_gust", "footstep_mud"] else 0.72)
		var sig: float = clampf((tone * (1.0 - noise_mix) + lp_state * noise_mix) * env * 0.65, -0.95, 0.95)
		bytes.encode_s16(i * 2, int(roundf(sig * 32767.0)))
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS; wav.mix_rate = SAMPLE_RATE_HZ; wav.stereo = false; wav.data = bytes
	return wav

func get_cached_stream_count() -> int:
	return _stream_cache.size()

func shutdown_and_release() -> void:
	for p3: AudioStreamPlayer3D in _emitters:
		if p3 != null and is_instance_valid(p3):
			p3.stop()
			p3.stream = null
	_stream_cache.clear()
	_cache_order.clear()

func _on_damage_dealt(target_pos: Vector3, amount: float, is_crit: bool, _from_friendly: bool) -> void:
	play_foley("chamber_parry" if is_crit else "steel_clash", target_pos, clampf(amount / 45.0, 0.35, 1.25))

func _on_unit_killed(_unit_name: String, _friendly: bool, world_pos: Vector3) -> void:
	play_foley("shield_wood_thud", world_pos, 0.95)

func _on_weapon_equipped(_weapon_id: String, _hand: String) -> void:
	play_foley("steel_clash", Vector3.ZERO, 0.45)

func _on_keep_mode_requested(is_keep: bool) -> void:
	set_interior_reverb(is_keep)

func _on_battle_requested(_enemy_name: String) -> void:
	set_interior_reverb(false)
	play_foley("war_horn", Vector3(0.0, 2.0, -8.0), 1.0)

func _on_duel_requested(_opponent_spec: Dictionary) -> void:
	set_interior_reverb(false)
	play_foley("steel_clash", Vector3(0.0, 1.4, 0.0), 0.72)

func _on_location_entered(location_id: String) -> void:
	var low: String = location_id.to_lower()
	set_interior_reverb(low.contains("keep") or low.contains("cathedral") or low.contains("hall"))

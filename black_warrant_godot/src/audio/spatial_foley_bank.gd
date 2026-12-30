class_name SpatialFoleyBank
extends Node
## SpatialFoleyBank — Zero-Allocation Pooled 3D AudioStreamPlayer3D Foley Engine.
## Uses canonical MP3 SFX under assets/audio/sfx/ where present and deterministic
## procedural AudioStreamWAV PCM synthesis for missing combat/surface/world variants.

const DEFAULT_POOL_SIZE: int = 16
const SAMPLE_RATE_HZ: int = 22050
const MAX_CACHED_STREAMS: int = 12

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
	"steel_clash",
	"chamber_parry",
	"shield_wood_thud",
	"bow_draw",
	"bow_release",
	"arrow_whiz",
	"footstep_stone",
	"footstep_sand",
	"footstep_mud",
	"footstep_wood",
	"footstep_water",
	"hoof_gallop",
	"hearth_crackle",
	"wind_gust",
	"war_horn",
	"siege_gate_shatter",
]

const SURFACE_PITCH_MULT: Dictionary = {
	"stone": 1.08,
	"sand": 0.88,
	"mud": 0.78,
	"wood": 0.96,
	"water": 1.12,
}

var pool_size: int = DEFAULT_POOL_SIZE
var interior_reverb_active: bool = false
var muted: bool = false
var last_played_foley_id: String = ""
var last_played_bus: StringName = &"SFX_Combat"
var total_plays: int = 0

var _emitters: Array[AudioStreamPlayer3D] = []
var _pool_cursor: int = 0
var _stream_cache: Dictionary = {}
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
	if _events_node.has_signal("damage_dealt") and not _events_node.is_connected("damage_dealt", _on_damage_dealt):
		_events_node.connect("damage_dealt", _on_damage_dealt)
	if _events_node.has_signal("unit_killed") and not _events_node.is_connected("unit_killed", _on_unit_killed):
		_events_node.connect("unit_killed", _on_unit_killed)
	if _events_node.has_signal("weapon_equipped") and not _events_node.is_connected("weapon_equipped", _on_weapon_equipped):
		_events_node.connect("weapon_equipped", _on_weapon_equipped)
	if _events_node.has_signal("keep_mode_requested") and not _events_node.is_connected("keep_mode_requested", _on_keep_mode_requested):
		_events_node.connect("keep_mode_requested", _on_keep_mode_requested)
	if _events_node.has_signal("battle_requested") and not _events_node.is_connected("battle_requested", _on_battle_requested):
		_events_node.connect("battle_requested", _on_battle_requested)
	if _events_node.has_signal("duel_requested") and not _events_node.is_connected("duel_requested", _on_duel_requested):
		_events_node.connect("duel_requested", _on_duel_requested)
	if _events_node.has_signal("location_entered") and not _events_node.is_connected("location_entered", _on_location_entered):
		_events_node.connect("location_entered", _on_location_entered)

func _disconnect_events() -> void:
	if _events_node == null or not is_instance_valid(_events_node):
		return
	for pair: Array in [
		["damage_dealt", _on_damage_dealt],
		["unit_killed", _on_unit_killed],
		["weapon_equipped", _on_weapon_equipped],
		["keep_mode_requested", _on_keep_mode_requested],
		["battle_requested", _on_battle_requested],
		["duel_requested", _on_duel_requested],
		["location_entered", _on_location_entered],
	]:
		var sig: String = str(pair[0])
		var cb: Callable = pair[1] as Callable
		if _events_node.has_signal(sig) and _events_node.is_connected(sig, cb):
			_events_node.disconnect(sig, cb)

func get_pool_size() -> int:
	return _emitters.size()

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
	var stream: AudioStream = get_stream_for_foley(eff_id)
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
	last_played_bus = target_bus
	total_plays += 1
	return emitter

func play_footstep(surface: String, world_pos: Vector3, speed_norm: float = 0.6) -> AudioStreamPlayer3D:
	var key: String = surface.strip_edges().to_lower()
	if not SURFACE_PITCH_MULT.has(key):
		key = "stone"
	return play_foley("footstep_" + key, world_pos, speed_norm, key)

func get_stream_for_foley(foley_id: String) -> AudioStream:
	if _stream_cache.has(foley_id):
		return _stream_cache[foley_id] as AudioStream

	var stream: AudioStream = null
	var alias_key: String = str(REAL_SFX_ALIASES.get(foley_id, ""))
	if not alias_key.is_empty() and _vault_node != null:
		var sfx_map_v: Variant = _vault_node.get("sfx_paths")
		if sfx_map_v is Dictionary:
			var rel: String = str((sfx_map_v as Dictionary).get(alias_key, ""))
			if not rel.is_empty():
				var abs_path: String = str(_vault_node.call("resolve_repo_asset", rel))
				if not abs_path.is_empty() and FileAccess.file_exists(abs_path):
					stream = AudioStreamMP3.load_from_file(abs_path)

	if stream == null:
		stream = _synthesize_foley_wav(foley_id)
	if stream != null:
		if _stream_cache.size() >= MAX_CACHED_STREAMS:
			var oldest_key: Variant = _stream_cache.keys()[0]
			_stream_cache.erase(oldest_key)
		_stream_cache[foley_id] = stream
	return stream

func _synthesize_foley_wav(foley_id: String) -> AudioStreamWAV:
	var dur_sec: float = 0.24
	var base_freq: float = 280.0
	var noise_mix: float = 0.55
	var decay: float = 9.0

	match foley_id:
		"chamber_parry":
			dur_sec = 0.42; base_freq = 1420.0; noise_mix = 0.22; decay = 5.2
		"steel_clash":
			dur_sec = 0.30; base_freq = 860.0; noise_mix = 0.48; decay = 7.5
		"shield_wood_thud":
			dur_sec = 0.22; base_freq = 135.0; noise_mix = 0.42; decay = 11.0
		"bow_draw":
			dur_sec = 0.36; base_freq = 210.0; noise_mix = 0.30; decay = 3.2
		"bow_release":
			dur_sec = 0.18; base_freq = 440.0; noise_mix = 0.35; decay = 12.0
		"arrow_whiz":
			dur_sec = 0.24; base_freq = 920.0; noise_mix = 0.65; decay = 6.5
		"footstep_stone":
			dur_sec = 0.11; base_freq = 190.0; noise_mix = 0.72; decay = 22.0
		"footstep_sand":
			dur_sec = 0.15; base_freq = 540.0; noise_mix = 0.92; decay = 14.0
		"footstep_mud":
			dur_sec = 0.16; base_freq = 120.0; noise_mix = 0.78; decay = 13.0
		"footstep_wood":
			dur_sec = 0.13; base_freq = 165.0; noise_mix = 0.38; decay = 18.0
		"footstep_water":
			dur_sec = 0.22; base_freq = 640.0; noise_mix = 0.90; decay = 9.0
		"hoof_gallop":
			dur_sec = 0.14; base_freq = 155.0; noise_mix = 0.58; decay = 19.0
		"hearth_crackle":
			dur_sec = 0.28; base_freq = 1120.0; noise_mix = 0.88; decay = 10.0
		"wind_gust":
			dur_sec = 0.55; base_freq = 220.0; noise_mix = 0.95; decay = 2.4
		"war_horn":
			dur_sec = 0.65; base_freq = 146.8; noise_mix = 0.08; decay = 1.9
		"siege_gate_shatter":
			dur_sec = 0.52; base_freq = 92.0; noise_mix = 0.78; decay = 4.6

	var sample_count: int = maxi(256, int(roundf(dur_sec * float(SAMPLE_RATE_HZ))))
	var bytes := PackedByteArray()
	bytes.resize(sample_count * 2)
	var lp_state: float = 0.0
	var local_seed: int = foley_id.hash()
	var synth_rng := RandomNumberGenerator.new()
	synth_rng.seed = abs(local_seed) + 17

	for i: int in range(sample_count):
		var t: float = float(i) / float(SAMPLE_RATE_HZ)
		var env: float = exp(-decay * t) * clampf(t * 160.0, 0.0, 1.0)
		var tone: float = sin(TAU * base_freq * t) * 0.65 + sin(TAU * (base_freq * 1.498) * t) * 0.35
		if foley_id == "chamber_parry":
			tone += sin(TAU * 2840.0 * t) * 0.28 * exp(-4.0 * t)
		elif foley_id == "siege_gate_shatter":
			tone += sin(TAU * 58.0 * t) * 0.55
		var raw_noise: float = synth_rng.randf_range(-1.0, 1.0)
		lp_state = lerpf(lp_state, raw_noise, 0.28 if foley_id in ["wind_gust", "footstep_mud"] else 0.72)
		var sig: float = clampf((tone * (1.0 - noise_mix) + lp_state * noise_mix) * env * 0.65, -0.95, 0.95)
		var pcm: int = int(roundf(sig * 32767.0))
		bytes.encode_s16(i * 2, pcm)

	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = SAMPLE_RATE_HZ
	wav.stereo = false
	wav.data = bytes
	return wav

func get_cached_stream_count() -> int:
	return _stream_cache.size()

func shutdown_and_release() -> void:
	for p3: AudioStreamPlayer3D in _emitters:
		if p3 != null and is_instance_valid(p3):
			p3.stop()
			p3.stream = null
	_stream_cache.clear()

func _on_damage_dealt(target_pos: Vector3, amount: float, is_crit: bool, _from_friendly: bool) -> void:
	var vel: float = clampf(amount / 45.0, 0.35, 1.25)
	play_foley("chamber_parry" if is_crit else "steel_clash", target_pos, vel)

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

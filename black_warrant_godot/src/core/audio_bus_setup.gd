class_name AudioBusSetup
extends RefCounted
## AudioBusSetup — Configures Master (Soft Limiter) <- Music, SFX, UI, Voice, KeepReverb buses (Rule #15).

static func configure_buses() -> void:
	# Ensure soft limiter on Master bus (index 0)
	var has_limiter: bool = false
	for i: int in range(AudioServer.get_bus_effect_count(0)):
		if AudioServer.get_bus_effect(0, i) is AudioEffectLimiter:
			has_limiter = true
			break
	if not has_limiter:
		var lim := AudioEffectLimiter.new()
		lim.ceiling_db = -0.5
		lim.threshold_db = -3.0
		AudioServer.add_bus_effect(0, lim)

	for bus_name: String in ["Music", "SFX", "UI", "Voice", "KeepReverb"]:
		if AudioServer.get_bus_index(bus_name) == -1:
			var idx: int = AudioServer.bus_count
			AudioServer.add_bus(idx)
			AudioServer.set_bus_name(idx, bus_name)
			AudioServer.set_bus_send(idx, "Master")

	var rev_idx: int = AudioServer.get_bus_index("KeepReverb")
	if rev_idx != -1 and AudioServer.get_bus_effect_count(rev_idx) == 0:
		var rev := AudioEffectReverb.new()
		rev.room_size = 0.62
		rev.damping = 0.55
		rev.wet = 0.24
		AudioServer.add_bus_effect(rev_idx, rev)

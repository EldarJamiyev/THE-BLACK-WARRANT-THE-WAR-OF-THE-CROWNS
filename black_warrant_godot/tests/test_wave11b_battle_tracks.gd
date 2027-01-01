extends GutTest
## GUT Suite — Wave 11B: TrackStampPool (64-Decal Ring Buffer Hoof/Boot Tracks),
## Decomposed Battle3D (< 900L), Soft Shadows, nordic_dawn.hdr Sky IBL & Safe PlanarWater Hook.

const TrackStampPoolScript := preload("res://src/visuals/track_stamp_pool.gd")
const BattleBiomeBuilderScript := preload("res://src/battle/battle_biome_builder.gd")

func test_track_stamp_pool_ring_buffer_hoof_boot_and_fade() -> void:
	var pool: Node3D = TrackStampPoolScript.new() as Node3D
	add_child_autofree(pool)
	assert_eq(pool.get_pool_capacity(), 64, "TrackStampPool must pre-allocate 64 pooled Decals")
	assert_eq(pool.get_active_count(), 0)

	# Stamp 68 hoof & boot prints to prove wrap-around ring buffer reuse with zero growth
	for i: int in range(34):
		pool.stamp_hoof(Vector3(float(i) * 0.6, 0.0, 0.0), Vector3.FORWARD, "snow")
		pool.stamp_boot(Vector3(float(i) * 0.6, 0.0, 1.0), Vector3.FORWARD, i % 2 == 0, "mud")
	assert_eq(pool.get_total_stamped(), 68)
	assert_eq(pool.get_active_count(), 64, "Active decal count must cap strictly at pool capacity (64)")
	assert_eq(pool.get_pool_capacity(), 64)

	# Fade progression retires old stamps cleanly
	pool.step_fade(12.0, 18.0)
	assert_eq(pool.get_active_count(), 64, "Stamps must remain visible at 12s/18s")
	pool.step_fade(7.0, 18.0)
	assert_eq(pool.get_active_count(), 0, "Stamps must retire cleanly past fade lifetime")
	pool.stamp_hoof(Vector3.ZERO, Vector3.RIGHT, "dirt")
	assert_eq(pool.get_active_count(), 1)
	pool.clear_all()
	assert_eq(pool.get_active_count(), 0)

func test_battle_biome_builder_math_and_soft_shadow_hdri() -> void:
	assert_almost_eq(BattleBiomeBuilderScript.river_center_z(0.0), 0.0, 0.01)
	assert_gt(BattleBiomeBuilderScript.compute_smooth_arch_y(0.0), BattleBiomeBuilderScript.compute_smooth_arch_y(9.6))
	assert_lt(BattleBiomeBuilderScript.gorge_height(0.0, 0.0), 0.0, "Gorge riverbed must carve below bridge deck")

	var b: Node3D = (load("res://scripts/battle_3d.gd") as GDScript).new() as Node3D
	add_child_autofree(b)
	assert_not_null(b.get("track_pool"), "Battle3D must mount TrackStampPool")
	assert_not_null(b.get("command_wheel"), "Battle3D must mount CommandWheel3D")
	assert_not_null(b.get("vat_crowd"), "Battle3D must mount VATCrowdRenderer")
	var sun: DirectionalLight3D = b.get("_battle_sun") as DirectionalLight3D
	assert_not_null(sun)
	assert_almost_eq(sun.light_angular_distance, 2.0, 0.05, "Soft shadow angular distance must be 2.0 deg")
	assert_almost_eq(sun.shadow_blur, 1.6, 0.05, "Soft shadow blur must be 1.6")
	assert_almost_eq(sun.shadow_normal_bias, 1.8, 0.05, "Soft shadow normal bias must be 1.8")
	var sky_env: WorldEnvironment = b.get("_sky_env") as WorldEnvironment
	if ResourceLoader.exists("res://assets/hdri/nordic_dawn.hdr"):
		assert_not_null(sky_env, "Battle3D must bind nordic_dawn.hdr WorldEnvironment sky")
		assert_eq(sky_env.environment.ambient_light_source, Environment.AMBIENT_SOURCE_SKY)

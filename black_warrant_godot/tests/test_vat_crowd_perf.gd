extends GutTest
## GUT test suite verifying Wave 2 baked VAT Crowd Pipeline, 35m LOD boundary,
## O(1) 2D Spatial Hash Grid, INSTANCE_CUSTOM 7-clip control, and SkeletonLODManager telemetry hook.

const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")


func test_vat_manifest_and_baked_assets_exist() -> void:
	var manifest_path: String = "res://assets/models/vat/vat_manifest.json"
	assert_true(FileAccess.file_exists(manifest_path), "VAT manifest must exist")
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(manifest_path))
	assert_true(parsed is Dictionary, "VAT manifest must parse as Dictionary")
	var archs: Dictionary = (parsed as Dictionary).get("archetypes", {}) as Dictionary
	assert_true(archs.has("black_banner_infantry"), "Friendly VAT archetype missing")
	assert_true(archs.has("hostile_vanguard"), "Enemy VAT archetype missing")
	var f_arch: Dictionary = archs["black_banner_infantry"] as Dictionary
	assert_true(FileAccess.file_exists(str(f_arch["lod_glb"])), "Friendly VAT LOD GLB missing")
	assert_true(FileAccess.file_exists(str(f_arch["vat_pos_tex"])), "Friendly VAT pos texture missing")
	var clips: Dictionary = f_arch.get("clips", {}) as Dictionary
	for req: String in ["idle", "walk", "run", "charge", "attack", "shield_raise", "death"]:
		assert_true(clips.has(req), "VAT manifest missing clip: %s" % req)


func test_300_soldier_crowd_spatial_hash_and_lod_telemetry() -> void:
	var vat: VATCrowdRenderer = VATCrowdRenderer.new()
	add_child_autofree(vat)
	vat.set_observer_position(Vector3(0.0, 4.0, 75.0))
	vat.spawn_large_battle_crowd(150, 150, "ashen")

	assert_eq(vat.units.size(), 300, "Must spawn 300 VAT soldiers")
	assert_eq(vat.NEAR_RIG_RADIUS_M, 35.0, "LOD threshold must be 35.0m")
	assert_gt(vat.get_active_vat_count(), 250, "Units >= 35m from observer must count as active VAT")
	assert_eq(_SkeletonLOD.get_vat_troop_count(), vat.get_active_vat_count(), "SkeletonLODManager must reflect live VAT count")

	var u0_pos: Vector3 = vat.units[0]["pos"] as Vector3
	var nbrs: Array[int] = vat.get_neighbor_ids(u0_pos, 4.0)
	assert_true(nbrs.has(0), "Spatial hash query must return querying unit")
	assert_gte(nbrs.size(), 2, "Spatial hash query must locate adjacent shieldwall neighbors")

	var z_before: float = (vat.units[0]["pos"] as Vector3).z
	vat.step_crowd(0.5)
	var z_after: float = (vat.units[0]["pos"] as Vector3).z
	assert_lt(z_after, z_before, "Friendly VAT formation must advance toward battle line")

	var damaged: bool = vat.apply_unit_damage(0, 999.0)
	assert_true(damaged, "apply_unit_damage must register lethal hit")
	var counts: Dictionary = vat.get_alive_counts()
	assert_eq(int(counts["friendly"]), 149, "Alive friendly count must decrement after death")
	assert_eq(int(vat.units[0]["clip"]), VATCrowdRenderer.AnimClip.DEATH, "Dead unit must switch to DEATH clip")
	assert_no_new_orphans()

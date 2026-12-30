extends GutTest
## Wave 8 GUT Suite: 6-Culture Multi-Archetype VAT Crowd Engine (350-500 soldiers, <= 6 DC,
## cultural PBR armor profiles, 7 clips, < 35m Skeleton3D handoff API, O(1) spatial hash).

const _SkeletonLOD := preload("res://src/rigging/skeleton_lod_manager.gd")


func test_vat_manifest_v2_has_6_distinct_cultural_archetypes() -> void:
	var raw: String = FileAccess.get_file_as_string("res://assets/models/vat/vat_manifest.json")
	var parsed: Variant = JSON.parse_string(raw)
	assert_true(parsed is Dictionary, "vat_manifest.json must parse")
	var root_d: Dictionary = parsed as Dictionary
	assert_eq(int(root_d.get("version", 0)), 2, "Manifest must be v2")
	var archs: Dictionary = root_d.get("archetypes", {}) as Dictionary
	assert_gte(archs.size(), 6, "Must expose all 6 cultural VAT archetypes (+ legacy alias)")

	var expected: Array[String] = [
		"black_banner_infantry", "black_banner_crossbow", "ashen_legionary",
		"steppe_horse_archer", "skeld_huscarl", "northern_levy"
	]
	var seen_colors: Array[String] = []
	for aid: String in expected:
		assert_true(archs.has(aid), "Missing archetype: %s" % aid)
		var ad: Dictionary = archs[aid] as Dictionary
		assert_true(FileAccess.file_exists(str(ad.get("lod_glb", ""))), "LOD GLB missing for %s" % aid)
		assert_true(FileAccess.file_exists(str(ad.get("vat_pos_tex", ""))), "VAT pos texture missing for %s" % aid)
		var bc_key: String = str(ad.get("base_color", []))
		assert_false(seen_colors.has(bc_key), "Distinct cultural base color required for %s" % aid)
		seen_colors.append(bc_key)
		var clips: Dictionary = ad.get("clips", {}) as Dictionary
		for cl: String in ["idle", "walk", "run", "charge", "attack", "shield_raise", "death"]:
			assert_true(clips.has(cl), "%s missing clip %s" % [aid, cl])


func test_420_soldier_6culture_crowd_uses_6_draw_calls_and_handoff_api() -> void:
	var vat := VATCrowdRenderer.new()
	add_child_autofree(vat)
	vat.set_observer_position(Vector3(0.0, 4.0, 72.0))
	vat.spawn_multi_culture_crowd({
		"black_banner_infantry": 80,
		"black_banner_crossbow": 60,
		"ashen_legionary": 80,
		"steppe_horse_archer": 60,
		"skeld_huscarl": 60,
		"northern_levy": 80
	})

	assert_eq(vat.units.size(), 420, "Must spawn 420 multi-culture soldiers")
	assert_eq(vat.get_archetype_draw_call_count(), 6, "6 archetypes must batch into <= 6 MultiMesh draw calls")
	assert_gt(vat.get_active_vat_count(), 350, "Distant >=35m soldiers must stay in active VAT pool")
	assert_eq(_SkeletonLOD.get_vat_troop_count(), vat.get_active_vat_count(), "SkeletonLODManager synced")

	var counts: Dictionary = vat.get_archetype_counts()
	assert_eq(int(counts["steppe_horse_archer"]), 60, "Steppe horse archer batch size matches")
	assert_eq(int(counts["skeld_huscarl"]), 60, "Skeld huscarl batch size matches")

	# Move observer inside battle line -> < 35.0m Skeleton3D handoff candidates populate cleanly
	vat.set_observer_position(Vector3(0.0, 2.0, 20.0))
	var near_cands: Array[int] = vat.get_near_rig_candidates(16)
	assert_gt(near_cands.size(), 0, "Near < 35m Skeleton3D handoff candidates must be returned")
	assert_lte(near_cands.size(), 16, "Near handoff candidate list respects max_count cap")

	vat.step_crowd(0.25)
	assert_true(vat.apply_unit_damage(near_cands[0], 999.0), "Damage applies cleanly across 6-culture pool")
	assert_eq(int(vat.units[near_cands[0]]["clip"]), VATCrowdRenderer.AnimClip.DEATH, "Slain soldier transitions to DEATH clip")
	assert_no_new_orphans()

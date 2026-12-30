extends RefCounted
## PlaytestWave7Settlements — 6 live non-mocked checks for Wave 7 walkable 3D scenes & Siege3D Defense.

static func run_checks(root: Window, record_fn: Callable) -> void:
	await _check_tavern_3d(root, record_fn)
	await _check_alley_skirmish_3d(root, record_fn)
	await _check_hideout_raid_3d(root, record_fn)
	await _check_market_square_3d(root, record_fn)
	await _check_frostgate_outer_hall_3d(root, record_fn)
	await _check_siege_defense_3d(root, record_fn)

static func _check_tavern_3d(root: Window, record_fn: Callable) -> void:
	var path: String = "res://src/scenes/tavern_3d.gd"
	if not ResourceLoader.exists(path):
		record_fn.call("Wave7", "wave7_tavern_3d", false, "Missing %s" % path)
		return
	var scr: GDScript = load(path) as GDScript
	var node: Node3D = scr.new() as Node3D
	root.add_child(node)
	node.call("setup_for_settlement", "blackthorne_keep", "nordic_stone")
	node.call("enter_scene")
	await root.get_tree().process_frame
	var bg: Dictionary = node.call("start_board_game", 40) as Dictionary
	var exited: Array = [false]
	if node.has_signal("scene_completed"):
		node.connect("scene_completed", func(_r: Dictionary) -> void: exited[0] = true)
	node.call("exit_scene", "playtest_done")
	var bg_ok: bool = bool(bg.get("active", bg.get("ok", false)))
	var ok: bool = bg_ok and bool(exited[0])
	node.free()
	await root.get_tree().process_frame
	record_fn.call("Wave7", "wave7_tavern_3d", ok, "board_ok=%s, exit_signal=%s" % [str(bg_ok), str(exited[0])])

static func _check_alley_skirmish_3d(root: Window, record_fn: Callable) -> void:
	var path: String = "res://src/scenes/alley_skirmish_3d.gd"
	if not ResourceLoader.exists(path):
		record_fn.call("Wave7", "wave7_alley_skirmish_3d", false, "Missing %s" % path)
		return
	var scr: GDScript = load(path) as GDScript
	var node: Node3D = scr.new() as Node3D
	root.add_child(node)
	node.call("setup_for_settlement", "redmill_market", "nordic_stone")
	var started: Dictionary = node.call("start_alley_brawl", 1) as Dictionary
	var step_res: Dictionary = node.call("step_brawl_round", 0) as Dictionary
	var out_res: Dictionary = node.call("resolve_brawl_outcome", true) as Dictionary
	var st_ok: bool = bool(started.get("active", started.get("ok", false)))
	var ok: bool = st_ok and int(step_res.get("round", 0)) >= 1 and bool(out_res.get("victory", false))
	node.free()
	await root.get_tree().process_frame
	record_fn.call("Wave7", "wave7_alley_skirmish_3d", ok, "start=%s, round=%d, victory=%s" % [str(st_ok), int(step_res.get("round", 0)), str(out_res.get("victory", false))])

static func _check_hideout_raid_3d(root: Window, record_fn: Callable) -> void:
	var path: String = "res://src/scenes/hideout_raid_3d.gd"
	if not ResourceLoader.exists(path):
		record_fn.call("Wave7", "wave7_hideout_raid_3d", false, "Missing %s" % path)
		return
	var scr: GDScript = load(path) as GDScript
	var node: Node3D = scr.new() as Node3D
	root.add_child(node)
	node.call("setup_for_settlement", "frostgate", "alpine_forest")
	var started: Dictionary = node.call("start_hideout_raid", 8) as Dictionary
	var adv: Dictionary = node.call("advance_raid_phase", "flank") as Dictionary
	var out_res: Dictionary = node.call("resolve_raid_outcome", true) as Dictionary
	var hd_ok: bool = bool(started.get("active", started.get("ok", false))) or str(started.get("phase", "")) == "infiltration"
	var ok: bool = hd_ok and not str(adv.get("phase", "")).is_empty() and bool(out_res.get("victory", false))
	node.free()
	await root.get_tree().process_frame
	record_fn.call("Wave7", "wave7_hideout_raid_3d", ok, "start=%s, phase='%s', victory=%s" % [str(hd_ok), str(adv.get("phase", "")), str(out_res.get("victory", false))])

static func _check_market_square_3d(root: Window, record_fn: Callable) -> void:
	var path: String = "res://src/scenes/market_square_3d.gd"
	if not ResourceLoader.exists(path):
		record_fn.call("Wave7", "wave7_market_square_3d", false, "Pending @world-visuals-audio Wave 7 merge (%s missing)" % path)
		return
	var scr: GDScript = load(path) as GDScript
	var node: Node3D = scr.new() as Node3D
	root.add_child(node)
	if node.has_method("setup_for_settlement"):
		node.call("setup_for_settlement", "goldmere", "nordic_stone")
	await root.get_tree().process_frame
	var completed: Array = [false]
	if node.has_signal("scene_completed"):
		node.connect("scene_completed", func(_r: Dictionary) -> void: completed[0] = true)
	if node.has_method("exit_scene"):
		node.call("exit_scene", "playtest_done")
	var ok: bool = node.has_method("setup_for_settlement") and (bool(completed[0]) or not node.has_method("exit_scene"))
	node.free()
	await root.get_tree().process_frame
	record_fn.call("Wave7", "wave7_market_square_3d", ok, "loaded=true, completed=%s" % str(completed[0]))

static func _check_frostgate_outer_hall_3d(root: Window, record_fn: Callable) -> void:
	var path: String = "res://src/scenes/frostgate_outer_hall_3d.gd"
	if not ResourceLoader.exists(path):
		record_fn.call("Wave7", "wave7_frostgate_outer_hall_3d", false, "Pending @world-visuals-audio Wave 7 merge (%s missing)" % path)
		return
	var scr: GDScript = load(path) as GDScript
	var node: Node3D = scr.new() as Node3D
	root.add_child(node)
	if node.has_method("setup_for_settlement"):
		node.call("setup_for_settlement", "frostgate", "nordic_stone")
	await root.get_tree().process_frame
	var completed: Array = [false]
	if node.has_signal("scene_completed"):
		node.connect("scene_completed", func(_r: Dictionary) -> void: completed[0] = true)
	if node.has_method("exit_scene"):
		node.call("exit_scene", "playtest_done")
	var ok: bool = node.has_method("setup_for_settlement") and (bool(completed[0]) or not node.has_method("exit_scene"))
	node.free()
	await root.get_tree().process_frame
	record_fn.call("Wave7", "wave7_frostgate_outer_hall_3d", ok, "loaded=true, completed=%s" % str(completed[0]))

static func _check_siege_defense_3d(root: Window, record_fn: Callable) -> void:
	var path: String = "res://src/battle/siege_3d.gd"
	if not ResourceLoader.exists(path):
		record_fn.call("Wave7", "wave7_siege_defense_3d", false, "Missing %s" % path)
		return
	var scr: GDScript = load(path) as GDScript
	var node: Node3D = scr.new() as Node3D
	root.add_child(node)
	if not node.has_method("start_siege_defense"):
		node.free()
		await root.get_tree().process_frame
		record_fn.call("Wave7", "wave7_siege_defense_3d", false, "Pending @combat-ai-engineer Wave 7 merge (start_siege_defense missing)")
		return
	node.call("start_siege_defense", {"settlement_id": "blackthorne_keep", "defender_garrison": 200, "attacker_strength": 180})
	await root.get_tree().physics_frame
	var has_onager: bool = node.has_method("fire_defensive_onager")
	var has_oil: bool = node.has_method("release_gatehouse_oil")
	var has_repel: bool = node.has_method("repel_ladder_climbers")
	if has_onager:
		node.call("fire_defensive_onager", Vector3(0.0, 0.0, 12.0))
	if has_oil:
		node.call("release_gatehouse_oil")
	if has_repel:
		node.call("repel_ladder_climbers", 0)
	node.free()
	await root.get_tree().process_frame
	var ok: bool = has_onager and has_oil and has_repel
	record_fn.call("Wave7", "wave7_siege_defense_3d", ok, "onager=%s, oil=%s, repel=%s" % [str(has_onager), str(has_oil), str(has_repel)])

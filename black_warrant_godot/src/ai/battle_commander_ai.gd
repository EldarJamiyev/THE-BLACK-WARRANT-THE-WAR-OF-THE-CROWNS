class_name BattleCommanderAI
extends RefCounted
## BattleCommanderAI — Macro-Battle Tactical Evaluator & Anti-Freeze Watchdog.
## Evaluates Greybridge choke points, ridge elevation advantage, flanking arcs & morale ratio;
## screens archers behind advancing Shieldwalls, routes cavalry onto enemy ranged flanks,
## commits reserves strategically, and prevents motionless north-bank bot stalls.

enum TacticalPosture { HOLD_CHOKE = 0, ADVANCE_WALL = 1, FLANK_PUSH = 2, COMMIT_RESERVES = 3, FALL_BACK = 4 }

const CHOKE_POINT_GREYBRIDGE := Vector3(0.0, 0.3, 0.0)
const ANTI_FREEZE_STALL_SEC: float = 1.4
const ANTI_FREEZE_MIN_MOVE_M: float = 0.25

var posture: TacticalPosture = TacticalPosture.HOLD_CHOKE
var morale_ratio: float = 1.0
var elevation_advantage: float = 0.0
var reserves_committed: bool = false
var anti_freeze_nudges: int = 0

var _last_positions: Dictionary = {}
var _stall_timers: Dictionary = {}

func reset() -> void:
	posture = TacticalPosture.HOLD_CHOKE
	morale_ratio = 1.0
	elevation_advantage = 0.0
	reserves_committed = false
	anti_freeze_nudges = 0
	_last_positions.clear()
	_stall_timers.clear()

func evaluate_battlefield(
	is_bridge_biome: bool,
	friendly_morale: float,
	enemy_morale: float,
	friendly_pos: Vector3,
	enemy_pos: Vector3,
	enemy_alive: int,
	enemy_starting: int,
	ranged_target_pos: Vector3 = Vector3.INF
) -> Dictionary:
	morale_ratio = friendly_morale / maxf(1.0, enemy_morale)
	elevation_advantage = clampf((friendly_pos.y - enemy_pos.y) * 0.25, -1.0, 1.0)
	var loss_ratio: float = 1.0 - (float(enemy_alive) / float(maxi(1, enemy_starting)))

	var prev_posture: TacticalPosture = posture
	if morale_ratio < 0.45:
		posture = TacticalPosture.FALL_BACK
	elif is_bridge_biome and absf(enemy_pos.z) < 8.5 and morale_ratio < 1.15:
		posture = TacticalPosture.HOLD_CHOKE
	elif loss_ratio >= 0.38 and not reserves_committed:
		reserves_committed = true
		posture = TacticalPosture.COMMIT_RESERVES
	elif morale_ratio >= 1.12 or elevation_advantage > 0.20:
		posture = TacticalPosture.FLANK_PUSH
	else:
		posture = TacticalPosture.ADVANCE_WALL
	if posture != prev_posture:
		var ml: MainLoop = Engine.get_main_loop()
		if ml is SceneTree:
			var am: Node = (ml as SceneTree).root.get_node_or_null("AudioManager")
			if am != null and am.has_method("play_battle_order"):
				am.call("play_battle_order", str(int(posture)))

	# Tactical unit directives
	var inf_order: String = "advance"
	var inf_fmt: String = "shieldwall"
	var inf_anchor: Vector3 = CHOKE_POINT_GREYBRIDGE + Vector3(0.0, 0.0, -3.5) if is_bridge_biome else friendly_pos.lerp(enemy_pos, 0.42)
	var arch_anchor: Vector3 = inf_anchor + Vector3(0.0, 0.0, -6.5) # Archers screen cleanly behind Shieldwall!
	var flank_side: float = 1.0 if (enemy_pos.x >= 0.0) else -1.0
	var cav_target: Vector3 = ranged_target_pos if ranged_target_pos != Vector3.INF else (enemy_pos + Vector3(flank_side * 10.5, 0.0, 0.0))

	match posture:
		TacticalPosture.HOLD_CHOKE:
			inf_order = "hold"
			inf_fmt = "shieldwall"
			inf_anchor = CHOKE_POINT_GREYBRIDGE + Vector3(0.0, 0.0, -1.6)
			arch_anchor = CHOKE_POINT_GREYBRIDGE + Vector3(0.0, 0.0, -9.2)
		TacticalPosture.FALL_BACK:
			inf_order = "fall_back"
			inf_fmt = "circle"
			inf_anchor = friendly_pos + Vector3(0.0, 0.0, -4.5)
			arch_anchor = inf_anchor + Vector3(0.0, 0.0, -5.0)
		TacticalPosture.COMMIT_RESERVES:
			inf_order = "charge"
			inf_fmt = "wedge"
			inf_anchor = enemy_pos
			arch_anchor = friendly_pos.lerp(enemy_pos, 0.35) + Vector3(0.0, 0.0, -5.5)
		TacticalPosture.FLANK_PUSH:
			inf_order = "advance"
			inf_fmt = "shieldwall"
			inf_anchor = friendly_pos.lerp(enemy_pos, 0.55)
			arch_anchor = inf_anchor + Vector3(0.0, 0.0, -6.8)
		_:
			inf_order = "advance"
			inf_fmt = "shieldwall"

	return {
		"posture": int(posture),
		"morale_ratio": morale_ratio,
		"elevation_advantage": elevation_advantage,
		"reserves_committed": reserves_committed,
		"infantry_order": inf_order,
		"infantry_formation": inf_fmt,
		"infantry_anchor": inf_anchor,
		"archer_anchor": arch_anchor,
		"cavalry_flank_target": cav_target
	}

func step_anti_freeze_watchdog(delta: float, unit_id: int, cur_pos: Vector3, is_alive: bool, is_engaged_in_melee: bool, target_pos: Vector3) -> Dictionary:
	## Detects motionless north-bank bots and forces an active repath nudge toward the engagement axis.
	if not is_alive or is_engaged_in_melee:
		_stall_timers.erase(unit_id)
		_last_positions[unit_id] = cur_pos
		return { "stalled": false, "nudge_target": target_pos }

	if not _last_positions.has(unit_id):
		_last_positions[unit_id] = cur_pos
		_stall_timers[unit_id] = 0.0
		return { "stalled": false, "nudge_target": target_pos }

	var prev_p: Vector3 = _last_positions[unit_id] as Vector3
	var moved_m: float = Vector2(cur_pos.x - prev_p.x, cur_pos.z - prev_p.z).length()
	if moved_m >= ANTI_FREEZE_MIN_MOVE_M:
		_last_positions[unit_id] = cur_pos
		_stall_timers[unit_id] = 0.0
		return { "stalled": false, "nudge_target": target_pos }

	var elapsed: float = float(_stall_timers.get(unit_id, 0.0)) + maxf(0.0, delta)
	_stall_timers[unit_id] = elapsed
	if elapsed >= ANTI_FREEZE_STALL_SEC:
		_stall_timers[unit_id] = 0.0
		_last_positions[unit_id] = cur_pos
		anti_freeze_nudges += 1
		var lateral: float = 2.6 if (unit_id % 2 == 0) else -2.6
		var nudge := Vector3(clampf(target_pos.x + lateral, -4.0, 4.0) if absf(cur_pos.z) < 10.5 else target_pos.x, target_pos.y, target_pos.z)
		return { "stalled": true, "nudge_target": nudge }
	return { "stalled": false, "nudge_target": target_pos }

func counter_player_formation(player_inf_formation: String, breached_gates: int = 0) -> Dictionary:
	## Adapts AI response: horse archers flank shieldwalls; reserves reinforce breached gates!
	var horse_archer_role: String = "flank_shieldwall" if player_inf_formation.to_lower() == "shieldwall" else "harass_front"
	var reserve_order: String = "reinforce_breach" if breached_gates > 0 else "hold_reserve"
	var inf_counter: String = "wedge" if player_inf_formation.to_lower() == "loose" else "shieldwall"
	return {
		"horse_archer_order": horse_archer_role,
		"reserve_order": reserve_order,
		"infantry_counter": inf_counter
	}

class_name DuelTacticalAI
extends RefCounted
## DuelTacticalAI — Skill-Scaled 1v1 Honor Duel Tactical Brain.
## Implements reaction delays (160ms elite Cedric/Togrul vs 320ms levy), directional block matching,
## feint-chains, footwork spacing, stamina-drain punishes & shield-bash guard-breaks.

enum SkillTier { LEVY = 0, VETERAN = 1, ELITE = 2 }

const REACTION_DELAY_ELITE: float = 0.160
const REACTION_DELAY_VETERAN: float = 0.240
const REACTION_DELAY_LEVY: float = 0.320

var skill_tier: SkillTier = SkillTier.VETERAN
var reaction_delay_sec: float = REACTION_DELAY_VETERAN
var block_match_prob: float = 0.72
var feint_prob: float = 0.20
var bash_prob: float = 0.24

var _pending_block_timer: float = -1.0
var _pending_block_dir: DirectionalCombatState.AttackDir = DirectionalCombatState.AttackDir.RIGHT
var _decision_timer: float = 0.45
var _block_hold_timer: float = 0.0
var _feint_cd: float = 2.0
var _chamber_hold_target: float = 0.44
var _strafe_sign: float = 1.0
var _feints_done: int = 0
var _blocks_matched: int = 0
var _bashes_triggered: int = 0
var _rng: RandomNumberGenerator = RandomNumberGenerator.new()

func configure_for_opponent(opponent_id: String, is_spar: bool = false, seed_val: int = 202609) -> void:
	_rng.seed = seed_val
	var low_id: String = opponent_id.to_lower()
	if low_id.contains("cedric") or low_id.contains("togrul") or low_id.contains("seraphine") or low_id.contains("varga") or low_id.contains("champion") or is_spar:
		skill_tier = SkillTier.ELITE
		reaction_delay_sec = REACTION_DELAY_ELITE
		block_match_prob = 0.86
		feint_prob = 0.34
		bash_prob = 0.32
	elif low_id.contains("levy") or low_id.contains("raider") or low_id.contains("bandit") or low_id.contains("conscript"):
		skill_tier = SkillTier.LEVY
		reaction_delay_sec = REACTION_DELAY_LEVY
		block_match_prob = 0.46
		feint_prob = 0.08
		bash_prob = 0.12
	else:
		skill_tier = SkillTier.VETERAN
		reaction_delay_sec = REACTION_DELAY_VETERAN
		block_match_prob = 0.70
		feint_prob = 0.20
		bash_prob = 0.22
	reset_timers()

func reset_timers() -> void:
	_pending_block_timer = -1.0
	_decision_timer = 0.45
	_block_hold_timer = 0.0
	_feint_cd = 1.8
	_chamber_hold_target = 0.44
	_strafe_sign = 1.0
	_feints_done = 0
	_blocks_matched = 0
	_bashes_triggered = 0

func get_reaction_delay_ms() -> int:
	return int(roundf(reaction_delay_sec * 1000.0))

func get_diagnostics() -> Dictionary:
	return {
		"tier": int(skill_tier),
		"reaction_ms": get_reaction_delay_ms(),
		"feints": _feints_done,
		"blocks_matched": _blocks_matched,
		"bashes": _bashes_triggered
	}

func step_decision(
	delta: float,
	ai_state: DirectionalCombatState,
	player_state: DirectionalCombatState,
	distance_m: float,
	to_player_dir: Vector3
) -> Dictionary:
	## Drives AI state machine and returns desired footwork move velocity + flags.
	var dt: float = maxf(0.0, delta)
	ai_state.step(dt)
	_decision_timer = maxf(0.0, _decision_timer - dt)
	_feint_cd = maxf(0.0, _feint_cd - dt)

	if _block_hold_timer > 0.0:
		_block_hold_timer = maxf(0.0, _block_hold_timer - dt)
		if _block_hold_timer <= 0.0 and ai_state.phase == DirectionalCombatState.CombatPhase.BLOCKING:
			ai_state.end_block()

	# 1. React to telegraphed player attacks with skill-scaled reaction delay (160ms..320ms)
	var player_threatening: bool = (
		player_state.phase == DirectionalCombatState.CombatPhase.CHAMBER
		or player_state.phase == DirectionalCombatState.CombatPhase.ACTIVE
	)
	if player_threatening and distance_m < 3.1 and ai_state.phase == DirectionalCombatState.CombatPhase.IDLE:
		if _pending_block_timer < 0.0 and _rng.randf() < block_match_prob:
			_pending_block_timer = reaction_delay_sec
			_pending_block_dir = player_state.active_dir
	elif not player_threatening:
		_pending_block_timer = -1.0

	if _pending_block_timer >= 0.0:
		_pending_block_timer -= dt
		if _pending_block_timer <= 0.0:
			_pending_block_timer = -1.0
			if ai_state.begin_block(_pending_block_dir):
				_block_hold_timer = 0.50 if skill_tier == SkillTier.ELITE else 0.44
				_blocks_matched += 1

	# 2. Stamina-drain punish & shield-bash guard-breaks against passive turtles
	if ai_state.phase == DirectionalCombatState.CombatPhase.IDLE and distance_m < 2.25 and _decision_timer <= 0.0:
		var player_low_stam: bool = player_state.stamina < 30.0
		if player_state.phase == DirectionalCombatState.CombatPhase.BLOCKING and (_rng.randf() < bash_prob or player_low_stam):
			if ai_state.trigger_shield_bash():
				_bashes_triggered += 1
				_decision_timer = 0.72
		elif distance_m < 2.65:
			var next_dir: DirectionalCombatState.AttackDir = _pick_attack_dir(player_state, player_low_stam)
			if ai_state.begin_chamber(next_dir):
				_chamber_hold_target = _rng.randf_range(0.36, 0.48) if skill_tier == SkillTier.ELITE else _rng.randf_range(0.42, 0.56)
				_strafe_sign = -_strafe_sign if _rng.randf() < 0.42 else _strafe_sign
				_decision_timer = _rng.randf_range(0.50, 0.85) if skill_tier == SkillTier.ELITE else _rng.randf_range(0.68, 1.08)

	# 3. Mid-chamber feint-chain when opponent raises guard early
	elif ai_state.phase == DirectionalCombatState.CombatPhase.CHAMBER:
		var early_block_bait: bool = player_state.phase == DirectionalCombatState.CombatPhase.BLOCKING and player_state.block_dir == ai_state.active_dir
		if _feint_cd <= 0.0 and ai_state.phase_time >= 0.18 and (early_block_bait or _rng.randf() < feint_prob * 0.35):
			if ai_state.cancel_feint(false):
				var alt_dir: DirectionalCombatState.AttackDir = ((int(ai_state.active_dir) + 1 + _rng.randi_range(0, 2)) % 4) as DirectionalCombatState.AttackDir
				ai_state.begin_chamber(alt_dir)
				_chamber_hold_target = 0.42
				_feint_cd = 2.8 if skill_tier == SkillTier.ELITE else 4.2
				_feints_done += 1
		elif ai_state.phase_time >= _chamber_hold_target:
			ai_state.release_swing()

	# 4. Footwork spacing: close to 1.85m duel distance, circle-strafe, back off when low stamina/staggered
	var move_vel := Vector3.ZERO
	if ai_state.phase != DirectionalCombatState.CombatPhase.STAGGERED:
		var fwd: Vector3 = Vector3(to_player_dir.x, 0.0, to_player_dir.z)
		fwd = fwd.normalized() if fwd.length_squared() > 0.0001 else Vector3.BACK
		var strafe: Vector3 = Vector3(-fwd.z, 0.0, fwd.x) * _strafe_sign
		var retreat_for_stam: bool = ai_state.stamina < 22.0 and player_state.stamina > 45.0
		if retreat_for_stam:
			move_vel = -fwd * 2.8 + strafe * 1.4
		elif distance_m > 2.30:
			move_vel = fwd * 3.9 + strafe * 0.65
		elif distance_m < 1.32:
			move_vel = -fwd * 2.2 + strafe * 1.35
		else:
			move_vel = strafe * 1.85

	return { "move_vel": move_vel, "stamina_retreat": ai_state.stamina < 22.0 }

func _pick_attack_dir(player_state: DirectionalCombatState, punish_low_stam: bool) -> DirectionalCombatState.AttackDir:
	if punish_low_stam:
		return DirectionalCombatState.AttackDir.OVERHEAD
	var options: Array[DirectionalCombatState.AttackDir] = [
		DirectionalCombatState.AttackDir.LEFT,
		DirectionalCombatState.AttackDir.RIGHT,
		DirectionalCombatState.AttackDir.OVERHEAD,
		DirectionalCombatState.AttackDir.THRUST
	]
	# Prefer directions not matching opponent's active block
	if player_state.phase == DirectionalCombatState.CombatPhase.BLOCKING:
		var non_match: Array[DirectionalCombatState.AttackDir] = []
		for d: DirectionalCombatState.AttackDir in options:
			if d != player_state.block_dir:
				non_match.append(d)
		if not non_match.is_empty():
			return non_match[_rng.randi() % non_match.size()]
	return options[_rng.randi() % options.size()]

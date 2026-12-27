extends GutTest
## Milestone 2A GUT Suite — Verifies tactical 4-Dir Melee Selection, Chamber/Feint Cancel,
## Shield Durability & 0.22s Perfect Parry Stagger, Shield Bash Guard-Break & Duel AI Transitions.

func test_four_direction_mouse_vector_selection() -> void:
	var cur: DirectionalCombatState.AttackDir = DirectionalCombatState.AttackDir.RIGHT
	assert_eq(DirectionalCombatState.select_direction_from_mouse(Vector2(-12.0, 2.0), cur), DirectionalCombatState.AttackDir.LEFT)
	assert_eq(DirectionalCombatState.select_direction_from_mouse(Vector2(14.0, -3.0), cur), DirectionalCombatState.AttackDir.RIGHT)
	assert_eq(DirectionalCombatState.select_direction_from_mouse(Vector2(1.5, -10.0), cur), DirectionalCombatState.AttackDir.OVERHEAD)
	assert_eq(DirectionalCombatState.select_direction_from_mouse(Vector2(-1.0, 11.0), cur), DirectionalCombatState.AttackDir.THRUST)
	# Sub-threshold jitter preserves current selected direction cleanly
	assert_eq(DirectionalCombatState.select_direction_from_mouse(Vector2(1.0, -1.0), DirectionalCombatState.AttackDir.OVERHEAD), DirectionalCombatState.AttackDir.OVERHEAD)

func test_chamber_feint_cancel_and_active_swing_release() -> void:
	var cs := DirectionalCombatState.new()
	cs.reset(160.0, true)
	assert_true(cs.begin_chamber(DirectionalCombatState.AttackDir.OVERHEAD))
	assert_eq(cs.phase, DirectionalCombatState.CombatPhase.CHAMBER)

	# RMB feint-cancel transitions cleanly out of chamber into block with zero stamina spent
	var stam_before: float = cs.stamina
	assert_true(cs.cancel_feint(true))
	assert_eq(cs.phase, DirectionalCombatState.CombatPhase.BLOCKING)
	assert_almost_eq(cs.stamina, stam_before, 0.01)
	cs.end_block()

	# Chamber -> hold minimum windup -> release -> active swing -> recovery -> idle
	assert_true(cs.begin_chamber(DirectionalCombatState.AttackDir.LEFT))
	cs.step(0.18)
	assert_true(cs.release_swing())
	assert_eq(cs.phase, DirectionalCombatState.CombatPhase.ACTIVE)
	assert_lt(cs.stamina, stam_before)
	var dmg_still: float = cs.compute_strike_damage(34.0, 0.0, DirectionalCombatState.AttackDir.OVERHEAD)
	var dmg_moving: float = cs.compute_strike_damage(34.0, 5.0, DirectionalCombatState.AttackDir.OVERHEAD)
	assert_gt(dmg_moving, dmg_still, "Forward footwork must increase strike damage")
	cs.step(0.30)
	assert_eq(cs.phase, DirectionalCombatState.CombatPhase.RECOVERY)
	cs.step(0.35)
	assert_eq(cs.phase, DirectionalCombatState.CombatPhase.IDLE)

func test_shield_block_durability_and_perfect_parry_window() -> void:
	var cs := DirectionalCombatState.new()
	cs.reset(160.0, true)
	# Fresh block within 0.22s triggers Perfect Parry (0 dmg, staggers attacker 0.85s)
	cs.begin_block(DirectionalCombatState.AttackDir.RIGHT)
	cs.step(0.10)
	var parry_res: Dictionary = cs.evaluate_incoming_hit(DirectionalCombatState.AttackDir.RIGHT, 30.0, true)
	assert_eq(str(parry_res["outcome"]), "perfect_parry")
	assert_almost_eq(float(parry_res["damage"]), 0.0, 0.01)
	assert_gt(float(parry_res["stagger_attacker"]), 0.7)

	# Sustained block after 0.22s performs regular shield block consuming shield durability
	cs.step(0.25)
	var sh_before: float = cs.shield_hp
	var blk_res: Dictionary = cs.evaluate_incoming_hit(DirectionalCombatState.AttackDir.LEFT, 28.0, true)
	assert_eq(str(blk_res["outcome"]), "blocked")
	assert_lt(cs.shield_hp, sh_before)
	assert_almost_eq(cs.hp, 160.0, 0.01)

	# Unshielded directional parry must match attacker direction
	cs.has_shield = false
	cs.shield_hp = 0.0
	cs.end_block()
	cs.begin_block(DirectionalCombatState.AttackDir.LEFT)
	cs.step(0.08)
	var wrong_dir: Dictionary = cs.evaluate_incoming_hit(DirectionalCombatState.AttackDir.OVERHEAD, 25.0, true)
	assert_eq(str(wrong_dir["outcome"]), "hit")
	assert_lt(cs.hp, 160.0)

func test_shield_bash_guard_break_and_stagger_recovery() -> void:
	var attacker := DirectionalCombatState.new()
	var defender := DirectionalCombatState.new()
	attacker.reset(160.0, true)
	defender.reset(140.0, true)

	defender.begin_block(DirectionalCombatState.AttackDir.RIGHT)
	assert_true(attacker.trigger_shield_bash())
	assert_eq(attacker.phase, DirectionalCombatState.CombatPhase.BASHING)
	assert_false(attacker.trigger_shield_bash(), "Bash cooldown must prevent immediate spam")

	var bash_res: Dictionary = defender.evaluate_incoming_bash(true)
	assert_eq(str(bash_res["outcome"]), "guard_broken")
	assert_eq(defender.phase, DirectionalCombatState.CombatPhase.STAGGERED)
	assert_false(defender.can_act())

	defender.step(1.05)
	assert_eq(defender.phase, DirectionalCombatState.CombatPhase.IDLE)
	assert_true(defender.can_act())

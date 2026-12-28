class_name MoraleRoutingFSM
extends RefCounted
## MoraleRoutingFSM — Battlefield morale, flanking shock, cavalry charge panic, rally horn recovery,
## routing state transitions, and reinforcement wave queue for 250-400+ soldier field & siege battles.

enum MoraleState { STEADY = 0, SHAKEN = 1, ROUTING = 2 }

const FLANK_MORALE_PENALTY: float = 18.0
const CHARGE_SHOCK_PENALTY: float = 14.0
const LEADER_DEATH_PENALTY: float = 25.0
const RALLY_HORN_BONUS: float = 22.0
const ROUT_THRESHOLD: float = 20.0
const SHAKEN_THRESHOLD: float = 48.0

var friendly_morale: float = 88.0
var enemy_morale: float = 76.0
var friendly_reserve_pool: int = 0
var enemy_reserve_pool: int = 0
var friendly_routed_count: int = 0
var enemy_routed_count: int = 0
var reinforcement_wave_size: int = 32

func reset(p_friendly_reserves: int = 0, p_enemy_reserves: int = 0, p_friendly_morale: float = 88.0, p_enemy_morale: float = 76.0) -> void:
	friendly_morale = clampf(p_friendly_morale, 10.0, 100.0)
	enemy_morale = clampf(p_enemy_morale, 10.0, 100.0)
	friendly_reserve_pool = maxi(0, p_friendly_reserves)
	enemy_reserve_pool = maxi(0, p_enemy_reserves)
	friendly_routed_count = 0
	enemy_routed_count = 0

func apply_casualty(was_friendly: bool, flanked: bool = false, cavalry_shock: bool = false, was_leader: bool = false) -> void:
	var loss: float = 2.4
	if flanked:
		loss += FLANK_MORALE_PENALTY * 0.25
	if cavalry_shock:
		loss += CHARGE_SHOCK_PENALTY * 0.30
	if was_leader:
		loss += LEADER_DEATH_PENALTY
	if was_friendly:
		friendly_morale = clampf(friendly_morale - loss, 0.0, 100.0)
		enemy_morale = clampf(enemy_morale + 1.2, 0.0, 100.0)
	else:
		enemy_morale = clampf(enemy_morale - loss, 0.0, 100.0)
		friendly_morale = clampf(friendly_morale + 1.4, 0.0, 100.0)

func apply_rally_horn(for_friendly: bool) -> void:
	if for_friendly:
		friendly_morale = clampf(friendly_morale + RALLY_HORN_BONUS, 0.0, 100.0)
	else:
		enemy_morale = clampf(enemy_morale + RALLY_HORN_BONUS * 0.7, 0.0, 100.0)

static func classify_state(morale_val: float) -> MoraleState:
	if morale_val <= ROUT_THRESHOLD:
		return MoraleState.ROUTING
	if morale_val <= SHAKEN_THRESHOLD:
		return MoraleState.SHAKEN
	return MoraleState.STEADY

func get_side_state(is_friendly: bool) -> MoraleState:
	return classify_state(friendly_morale if is_friendly else enemy_morale)

func is_flanked(defender_fwd: Vector3, attack_origin: Vector3, defender_pos: Vector3) -> bool:
	var to_atk: Vector3 = attack_origin - defender_pos
	to_atk.y = 0.0
	if to_atk.length_squared() < 0.001:
		return false
	return defender_fwd.normalized().dot(to_atk.normalized()) < -0.15

func pull_reinforcement_wave(is_friendly: bool, active_alive: int, max_on_field: int) -> int:
	var free_slots: int = maxi(0, max_on_field - active_alive)
	if free_slots < 8:
		return 0
	if is_friendly:
		var spawn_n: int = mini(mini(free_slots, reinforcement_wave_size), friendly_reserve_pool)
		friendly_reserve_pool -= spawn_n
		if spawn_n > 0:
			friendly_morale = clampf(friendly_morale + 8.0, 0.0, 100.0)
		return spawn_n
	var e_spawn: int = mini(mini(free_slots, reinforcement_wave_size), enemy_reserve_pool)
	enemy_reserve_pool -= e_spawn
	if e_spawn > 0:
		enemy_morale = clampf(enemy_morale + 6.0, 0.0, 100.0)
	return e_spawn

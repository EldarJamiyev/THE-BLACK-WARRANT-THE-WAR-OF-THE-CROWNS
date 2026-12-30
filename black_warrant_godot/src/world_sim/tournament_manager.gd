class_name TournamentManager
extends RefCounted
## TournamentManager — Multi-Round Arena Tournament Bracket (4v4 -> 2v2 -> 1v1) for Duel3D.
## Handles dynamic weapon loadouts, coin wagering + odds calculation, persistent continental
## leaderboard, renown scaling, and high-tier prize gear rewards.

const ROUND_FORMATS: Array[Dictionary] = [
	{"round": 0, "name": "4v4 Melee", "team_size": 4, "loadout_right": "wpn_garamov_longsword", "loadout_left": "wpn_kite_shield", "opp_hp": 180.0},
	{"round": 1, "name": "2v2 Pairs", "team_size": 2, "loadout_right": "wpn_black_banner_halberd", "loadout_left": "", "opp_hp": 210.0},
	{"round": 2, "name": "1v1 Championship Final", "team_size": 1, "loadout_right": "wpn_garamov_longsword", "loadout_left": "wpn_kite_shield", "opp_hp": 250.0}
]

const PRIZE_POOL: Array[Dictionary] = [
	{"id": "tourney_helm_gilded", "name": "Gilded Northern Tourney Helm", "value_sm": 950, "tier": "masterwork"},
	{"id": "tourney_blade_tempered", "name": "Tempered Tournament Longsword", "value_sm": 1100, "tier": "masterwork"},
	{"id": "tourney_shield_ashwood", "name": "Masterwork Ashwood Kite Shield", "value_sm": 820, "tier": "fine"},
	{"id": "tourney_halberd_sovereign", "name": "Sovereign Halberd of the Ring", "value_sm": 1250, "tier": "masterwork"}
]

var active_bracket: Dictionary = {}
var total_wagered_sm: int = 0
var total_winnings_sm: int = 0
var tournaments_won: int = 0
var leaderboard: Array[Dictionary] = [
	{"name": "Marshal Cedric Ravenshield", "wins": 7, "renown": 420},
	{"name": "Toğrul Garamov", "wins": 6, "renown": 385},
	{"name": "Dame Seraphine Ashford", "wins": 5, "renown": 310},
	{"name": "Ser Kael Draven", "wins": 4, "renown": 260}
]

static func compute_wager_odds(player_rating: float, opponent_rating: float) -> float:
	## Returns fair decimal payout multiplier [1.25 .. 4.00] based on martial skill ratings.
	var diff: float = clampf(opponent_rating - player_rating, -40.0, 50.0)
	return snappedf(clampf(1.85 + diff * 0.035, 1.25, 4.00), 0.05)

func start_tournament(settlement_id: String, opponent_id: String = "cedric_ravenshield", wager_sm: int = 0, treasury_sm: int = 0, player_martial: float = 99.0) -> Dictionary:
	var bet: int = clampi(wager_sm, 0, mini(1000, maxi(0, treasury_sm)))
	var opp_martial: float = 92.0 if opponent_id.contains("cedric") or opponent_id.contains("togrul") else 78.0
	var odds: float = compute_wager_odds(player_martial, opp_martial)
	var prize: Dictionary = PRIZE_POOL[absi(settlement_id.hash()) % PRIZE_POOL.size()] as Dictionary
	active_bracket = {
		"active": true,
		"settlement_id": settlement_id,
		"opponent_id": opponent_id,
		"round_idx": 0,
		"round_name": str((ROUND_FORMATS[0] as Dictionary)["name"]),
		"wager_sm": bet,
		"odds": odds,
		"prize_item": prize.duplicate(true),
		"rounds_won": 0
	}
	total_wagered_sm += bet
	return active_bracket.duplicate(true)

func build_duel_entry_spec() -> Dictionary:
	if active_bracket.is_empty() or not bool(active_bracket.get("active", false)):
		return {}
	var r_idx: int = clampi(int(active_bracket.get("round_idx", 0)), 0, ROUND_FORMATS.size() - 1)
	var rdef: Dictionary = ROUND_FORMATS[r_idx] as Dictionary
	return {
		"is_tournament": true,
		"is_spar": true,
		"settlement_id": str(active_bracket.get("settlement_id", "blackthorne_keep")),
		"opponent_id": str(active_bracket.get("opponent_id", "cedric_ravenshield")),
		"opponent_name": str(rdef["name"]),
		"opponent_hp": float(rdef["opp_hp"]),
		"round_idx": r_idx,
		"round_name": str(rdef["name"]),
		"team_size": int(rdef["team_size"]),
		"loadout_right": str(rdef["loadout_right"]),
		"loadout_left": str(rdef["loadout_left"])
	}

func resolve_round(player_won: bool, contestant_name: String = "Grand Duke Eldar Garamov") -> Dictionary:
	if active_bracket.is_empty() or not bool(active_bracket.get("active", false)):
		return {"ok": false}
	if not player_won:
		active_bracket["active"] = false
		return {
			"ok": true,
			"eliminated": true,
			"champion": false,
			"payout_sm": 0,
			"renown_gain": 6
		}
	active_bracket["rounds_won"] = int(active_bracket.get("rounds_won", 0)) + 1
	var next_r: int = int(active_bracket.get("round_idx", 0)) + 1
	if next_r >= ROUND_FORMATS.size():
		active_bracket["active"] = false
		tournaments_won += 1
		var bet: int = int(active_bracket.get("wager_sm", 0))
		var odds: float = float(active_bracket.get("odds", 1.85))
		var payout: int = 600 + int(roundf(float(bet) * odds))
		total_winnings_sm += payout
		_record_leaderboard_win(contestant_name, 35)
		return {
			"ok": true,
			"eliminated": false,
			"champion": true,
			"payout_sm": payout,
			"renown_gain": 35,
			"prize_item": (active_bracket.get("prize_item", {}) as Dictionary).duplicate(true)
		}
	active_bracket["round_idx"] = next_r
	active_bracket["round_name"] = str((ROUND_FORMATS[next_r] as Dictionary)["name"])
	return {
		"ok": true,
		"eliminated": false,
		"champion": false,
		"next_round": str(active_bracket["round_name"]),
		"next_round_idx": next_r
	}

func _record_leaderboard_win(contestant_name: String, renown_bonus: int) -> void:
	var found: bool = false
	for i: int in range(leaderboard.size()):
		var row: Dictionary = leaderboard[i]
		if str(row.get("name", "")) == contestant_name:
			row["wins"] = int(row.get("wins", 0)) + 1
			row["renown"] = int(row.get("renown", 0)) + renown_bonus
			leaderboard[i] = row
			found = true
			break
	if not found:
		leaderboard.append({"name": contestant_name, "wins": 1, "renown": renown_bonus})
	leaderboard.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return int(a.get("wins", 0)) > int(b.get("wins", 0))
	)

func get_leaderboard() -> Array[Dictionary]:
	return leaderboard.duplicate(true)

func serialize() -> Dictionary:
	return {
		"tournaments_won": tournaments_won,
		"total_wagered_sm": total_wagered_sm,
		"total_winnings_sm": total_winnings_sm,
		"leaderboard": leaderboard.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	tournaments_won = int(d.get("tournaments_won", 0))
	total_wagered_sm = int(d.get("total_wagered_sm", 0))
	total_winnings_sm = int(d.get("total_winnings_sm", 0))
	var lb: Variant = d.get("leaderboard", [])
	if lb is Array and not (lb as Array).is_empty():
		leaderboard.clear()
		for row: Variant in (lb as Array):
			if row is Dictionary:
				leaderboard.append((row as Dictionary).duplicate(true))

class_name SettlementActivitiesSim
extends RefCounted
## SettlementActivitiesSim — Arena Tournaments (4v4 -> 2v2 -> 1v1 + wagering + prize gear),
## Living Taverns (hire companions, mercenaries, prisoner ransoming), Criminal Alleyway Gang Takeovers
## (companion-led illicit daily revenue), and Night Bandit Hideout Raids culminating in a leader duel.

const TOURNAMENT_ROUNDS: Array[String] = ["4v4 Melee", "2v2 Pairs", "1v1 Championship Final"]

var active_tournament: Dictionary = {}
var tournament_leaderboard: Array[Dictionary] = [
	{"name": "Marshal Cedric Ravenshield", "wins": 7},
	{"name": "Toğrul Garamov", "wins": 6},
	{"name": "Sir Kael Draven", "wins": 4}
]
var owned_alleys: Array[Dictionary] = [] # {settlement_id, gang_name, boss_companion_id, daily_sm}
var cleared_hideouts: int = 0

func start_tournament(settlement_id: String, wager_sm: int, treasury_sm: int) -> Dictionary:
	var bet: int = clampi(wager_sm, 0, mini(500, treasury_sm))
	active_tournament = {
		"settlement_id": settlement_id,
		"round_idx": 0,
		"round_name": TOURNAMENT_ROUNDS[0],
		"wager_sm": bet,
		"active": true,
		"prize_name": "Gilded Northern Tourney Helm"
	}
	return active_tournament.duplicate(true)

func resolve_tournament_round(player_won: bool) -> Dictionary:
	if active_tournament.is_empty() or not bool(active_tournament.get("active", false)):
		return {"ok": false}
	if not player_won:
		active_tournament["active"] = false
		return {"ok": true, "eliminated": true, "champion": false, "payout_sm": 0, "renown_gain": 4}
	var next_r: int = int(active_tournament["round_idx"]) + 1
	if next_r >= TOURNAMENT_ROUNDS.size():
		active_tournament["active"] = false
		var bet: int = int(active_tournament.get("wager_sm", 0))
		var payout: int = 600 + bet * 3
		tournament_leaderboard.insert(0, {"name": "Grand Duke Eldar Garamov", "wins": 1})
		return {
			"ok": true,
			"eliminated": false,
			"champion": true,
			"payout_sm": payout,
			"renown_gain": 28,
			"prize_item": str(active_tournament.get("prize_name", "Tourney Blade"))
		}
	active_tournament["round_idx"] = next_r
	active_tournament["round_name"] = TOURNAMENT_ROUNDS[next_r]
	return {
		"ok": true,
		"eliminated": false,
		"champion": false,
		"next_round": TOURNAMENT_ROUNDS[next_r]
	}

func get_alleyway_takeover_restriction_reason(settlement_id: String) -> String:
	var settlement: Dictionary = Vault.settlements_by_id.get(settlement_id, {}) as Dictionary
	if settlement.is_empty():
		return "unknown_settlement"
	if str(settlement.get("polityId", "")) == "garamov_domain":
		return "The Garamov Domain's compact-protected civic order has no established organized criminal underworld; syndicate takeover is not available inside the Domain."
	return ""

func resolve_alleyway_takeover(settlement_id: String, boss_companion_id: String, player_won: bool) -> Dictionary:
	var restriction: String = get_alleyway_takeover_restriction_reason(settlement_id)
	if not restriction.is_empty():
		return {"ok": false, "taken": false, "reason": restriction}
	if not player_won:
		return {"ok": false, "taken": false}
	var alley: Dictionary = {
		"settlement_id": settlement_id,
		"gang_name": "%s Back-Alley Syndicate" % settlement_id.capitalize(),
		"boss_companion_id": boss_companion_id if not boss_companion_id.is_empty() else "tavian_rusk",
		"daily_sm": 85
	}
	owned_alleys.append(alley)
	return {"ok": true, "taken": true, "alley": alley}

func resolve_bandit_hideout_raid(hideout_name: String, boss_duel_won: bool) -> Dictionary:
	if not boss_duel_won:
		return {"ok": false, "cleared": false, "loot_sm": 0}
	cleared_hideouts += 1
	return {
		"ok": true,
		"cleared": true,
		"hideout": hideout_name,
		"loot_sm": 540,
		"renown_gain": 22,
		"prisoners_freed": 6
	}

func step_daily_alley_income() -> int:
	var total: int = 0
	for a: Dictionary in owned_alleys:
		total += int(a.get("daily_sm", 85))
	return total

func serialize() -> Dictionary:
	return {
		"owned_alleys": owned_alleys.duplicate(true),
		"cleared_hideouts": cleared_hideouts,
		"leaderboard": tournament_leaderboard.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	owned_alleys.clear()
	for a: Variant in (d.get("owned_alleys", []) as Array):
		if a is Dictionary:
			owned_alleys.append((a as Dictionary).duplicate(true))
	cleared_hideouts = int(d.get("cleared_hideouts", 0))

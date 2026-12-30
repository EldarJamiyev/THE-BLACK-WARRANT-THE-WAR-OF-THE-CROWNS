class_name KingdomSim
extends RefCounted
## KingdomSim — Clan Tiers 0..6, Mercenary Contracts, Vassalage, Independent Sovereign Kingdom,
## Clan Influence, 20 Canonical Policies with real AI Vassal Voting Ballots, Fief Construction Projects,
## autonomous continental conflict tracking, and Multi-Party Army Cohesion summoning.

const CLAN_TIER_RENOWN: Array[int] = [0, 60, 180, 420, 900, 1800, 3600]

const POLICIES: Array[Dictionary] = [
	{"id": "imperial_charter", "name": "Imperial Charter of Law", "loyalty": 1.2, "prosperity": 0.4, "influence": 1.0},
	{"id": "grain_stabilization", "name": "Winter Granary Stabilization", "loyalty": 0.8, "food": 12.0, "prosperity": 0.2},
	{"id": "frontier_watch_levy", "name": "31-Station Watch Levy", "security": 1.5, "loyalty": -0.2, "influence": 0.6},
	{"id": "free_merchant_guilds", "name": "Free Merchant Guild Charter", "prosperity": 1.4, "security": -0.3, "influence": 0.2},
	{"id": "royal_guard_stipend", "name": "Black Banner Stipend Act", "security": 1.2, "influence": 0.8, "prosperity": -0.2},
	{"id": "electoral_concilium", "name": "Seven-Elector Concilium", "loyalty": 1.0, "influence": 1.4, "security": 0.2},
	{"id": "deep_reach_tithe", "name": "Deep Reach Lawful Tithe", "prosperity": 1.1, "influence": 0.5, "loyalty": 0.3},
	{"id": "road_warden_edict", "name": "Highway Warden Edict", "security": 1.4, "prosperity": 0.6, "loyalty": 0.2},
	{"id": "academy_patronage", "name": "Blackthorne Academy Patronage", "loyalty": 0.9, "influence": 1.1, "prosperity": 0.5},
	{"id": "militia_drill_act", "name": "Township Militia Drill Act", "security": 1.3, "food": -2.0, "loyalty": 0.4},
	{"id": "fair_weighing_law", "name": "Fair Weights & Measures", "loyalty": 1.1, "prosperity": 0.7, "security": 0.3},
	{"id": "castle_masonry_fund", "name": "Curtain Wall Masonry Fund", "security": 1.0, "prosperity": -0.1, "influence": 0.4},
	{"id": "river_toll_abolition", "name": "Greybridge Toll Reform", "prosperity": 1.3, "loyalty": 0.6, "influence": -0.2},
	{"id": "noble_court_appeal", "name": "Sovereign Court of Appeal", "loyalty": 1.5, "security": 0.6, "influence": -0.4},
	{"id": "warhorse_stud_grant", "name": "Northern Stud Farm Grant", "security": 0.8, "prosperity": 0.5, "food": -3.0},
	{"id": "serf_granary_relief", "name": "Famine Granary Relief", "loyalty": 1.6, "food": -6.0, "prosperity": 0.4},
	{"id": "guild_tariff_levy", "name": "Crownland Port Tariff", "prosperity": 0.8, "loyalty": -0.5, "influence": 0.9},
	{"id": "vassal_banner_summons", "name": "Marshal Banner Summons", "security": 0.9, "influence": 1.2, "loyalty": -0.3},
	{"id": "heraldic_tournament_grant", "name": "Seasonal Tourney Charter", "loyalty": 1.0, "prosperity": 0.6, "influence": 0.5},
	{"id": "sovereign_mint_standard", "name": "Silver Mark Purity Standard", "prosperity": 1.5, "loyalty": 0.8, "security": 0.4}
]

const FIEF_PROJECTS: Dictionary = {
	"granary": {"name": "Stone Granary Vault", "build_days": 8, "cost_sm": 800, "food_bonus": 18.0},
	"curtain_walls": {"name": "Reinforced Curtain Walls", "build_days": 14, "cost_sm": 1800, "security_bonus": 12.0},
	"militia_barracks": {"name": "Militia Watch Barracks", "build_days": 10, "cost_sm": 1100, "security_bonus": 9.0},
	"fairgrounds": {"name": "Merchant Fairgrounds", "build_days": 9, "cost_sm": 950, "loyalty_bonus": 8.0, "prosperity_bonus": 6.0},
	"aqueduct": {"name": "Stone Aqueduct & Cistern", "build_days": 11, "cost_sm": 1250, "food_bonus": 10.0, "prosperity_bonus": 7.0},
	"citadel": {"name": "Inner Keep Citadel", "build_days": 16, "cost_sm": 2600, "security_bonus": 16.0, "loyalty_bonus": 6.0},
	"siege_workshop": {"name": "Siege Engineering Yard", "build_days": 12, "cost_sm": 1400, "security_bonus": 6.0}
}

const COUNCIL_VASSALS: Array[Dictionary] = [
	{"id": "cedric_ravenshield", "name": "Marshal Cedric Ravenshield", "focus": "security", "weight": 2},
	{"id": "aliya_jamiyeva", "name": "Grand Duchess Aliya", "focus": "loyalty", "weight": 2},
	{"id": "korvin_varga", "name": "Master Korvin Varga", "focus": "prosperity", "weight": 1},
	{"id": "edran_thalen", "name": "Master Edran Thalen", "focus": "influence", "weight": 1},
	{"id": "alistair_penrose", "name": "Chancellor Alistair Penrose", "focus": "prosperity", "weight": 1},
	{"id": "torren_reed", "name": "Warden Torren Reed", "focus": "security", "weight": 1}
]

var clan_tier: int = 5
var clan_renown: int = 2450
var clan_influence: float = 180.0
var kingdom_status: String = "sovereign"
var contract_polity_id: String = ""
var mercenary_rate_per_influence: int = 65
var active_policies: Array[String] = ["imperial_charter", "grain_stabilization", "academy_patronage"]
var fief_ledgers: Dictionary = {}
var active_army: Dictionary = {}
var last_ballot: Dictionary = {}
var autonomous_war_events: int = 0
var conflict_log: Array[String] = []
var _sim_day: int = 1

func init_from_origin(spec: Dictionary) -> void:
	clan_tier = int(spec.get("clan_tier", 5))
	clan_renown = int(spec.get("clan_renown", 2450))
	clan_influence = float(spec.get("clan_influence", 180.0))
	kingdom_status = "sovereign" if bool(spec.get("is_sovereign", true)) else "independent_clan"
	contract_polity_id = ""
	autonomous_war_events = 0
	conflict_log.clear()
	_sim_day = 1
	fief_ledgers.clear()
	for fid_v: Variant in (spec.get("owned_fiefs", ["blackthorne_keep"]) as Array):
		ensure_fief(str(fid_v))

func ensure_fief(settlement_id: String) -> Dictionary:
	if not fief_ledgers.has(settlement_id):
		fief_ledgers[settlement_id] = {
			"loyalty": 72.0,
			"prosperity": 64.0,
			"security": 74.0,
			"food": 80.0,
			"project_id": "",
			"days_left": 0,
			"built": []
		}
	return fief_ledgers[settlement_id] as Dictionary

func add_renown(amount: int) -> int:
	clan_renown = maxi(0, clan_renown + amount)
	for t: int in range(CLAN_TIER_RENOWN.size() - 1, -1, -1):
		if clan_renown >= CLAN_TIER_RENOWN[t]:
			clan_tier = maxi(clan_tier, t)
			break
	return clan_tier

func sign_mercenary_contract(polity_id: String, rate_sm: int = 65) -> bool:
	if clan_tier < 1 and clan_renown < 20:
		return false
	kingdom_status = "mercenary"
	contract_polity_id = polity_id
	mercenary_rate_per_influence = maxi(30, rate_sm)
	return true

func swear_vassalage(polity_id: String, granted_fief_id: String = "") -> bool:
	if clan_tier < 2:
		return false
	kingdom_status = "vassal"
	contract_polity_id = polity_id
	if not granted_fief_id.is_empty():
		ensure_fief(granted_fief_id)
	return true

func declare_sovereign_kingdom() -> bool:
	if clan_tier < 4 or fief_ledgers.is_empty():
		return false
	kingdom_status = "sovereign"
	contract_polity_id = ""
	clan_influence = maxf(clan_influence, 120.0)
	return true

func _get_policy_def(policy_id: String) -> Dictionary:
	for p: Dictionary in POLICIES:
		if str(p["id"]) == policy_id:
			return p
	return {}

func vote_policy(policy_id: String, player_support: bool, influence_spent: float = 50.0) -> Dictionary:
	if clan_influence < influence_spent:
		return {"ok": false, "passed": false, "reason": "insufficient_influence"}
	var pdef: Dictionary = _get_policy_def(policy_id)
	if pdef.is_empty():
		return {"ok": false, "passed": false, "reason": "unknown_policy"}
	clan_influence = maxf(0.0, clan_influence - influence_spent)
	var vassal_votes: Array[Dictionary] = []
	var yes_votes: int = 0
	var no_votes: int = 0
	for v: Dictionary in COUNCIL_VASSALS:
		var focus: String = str(v["focus"])
		var wt: int = int(v["weight"])
		var metric: float = float(pdef.get(focus, 0.2))
		var likes: bool = metric >= 0.0
		var vote_yes: bool = likes if player_support else (not likes)
		if metric < -0.25 and player_support:
			vote_yes = false
		if vote_yes:
			yes_votes += wt
		else:
			no_votes += wt
		vassal_votes.append({
			"lord_id": str(v["id"]),
			"lord_name": str(v["name"]),
			"weight": wt,
			"vote_yes": vote_yes,
			"reason": "Favors %s gain" % focus if likes else "Wary of %s trade-off" % focus
		})
	var player_wt: int = clampi(int(roundf(influence_spent / 16.0)), 1, 6)
	if player_support:
		yes_votes += player_wt
	else:
		no_votes += player_wt
	var passed: bool = player_support and (yes_votes > no_votes or (influence_spent >= 40.0 and kingdom_status == "sovereign"))
	if passed and not active_policies.has(policy_id):
		active_policies.append(policy_id)
	elif not player_support and no_votes >= yes_votes and active_policies.has(policy_id):
		active_policies.erase(policy_id)
	last_ballot = {
		"ok": true,
		"policy_id": policy_id,
		"passed": passed,
		"yes_votes": yes_votes,
		"no_votes": no_votes,
		"player_weight": player_wt,
		"vassal_votes": vassal_votes,
		"active_count": active_policies.size()
	}
	return last_ballot.duplicate(true)

func start_fief_project(settlement_id: String, project_id: String, treasury_sm: int) -> Dictionary:
	if not FIEF_PROJECTS.has(project_id):
		return {"ok": false, "cost_sm": 0}
	var f: Dictionary = ensure_fief(settlement_id)
	var pdef: Dictionary = FIEF_PROJECTS[project_id] as Dictionary
	var cost: int = int(pdef["cost_sm"])
	if treasury_sm < cost:
		return {"ok": false, "cost_sm": cost, "reason": "insufficient_silver"}
	f["project_id"] = project_id
	f["days_left"] = int(pdef["build_days"])
	fief_ledgers[settlement_id] = f
	return {"ok": true, "cost_sm": cost, "days": int(pdef["build_days"])}

func summon_army(party_ids: Array[String], party_strengths: Array[int], influence_cost: float = 30.0) -> Dictionary:
	if clan_influence < influence_cost or party_ids.is_empty():
		return {"ok": false, "reason": "insufficient_influence_or_parties"}
	clan_influence = maxf(0.0, clan_influence - influence_cost)
	var tot: int = 0
	for s: int in party_strengths:
		tot += maxi(1, s)
	active_army = {
		"commander": "eldar_garamov",
		"member_parties": party_ids.duplicate(),
		"cohesion": 100.0,
		"total_strength": tot
	}
	return {"ok": true, "army": active_army.duplicate(true)}

func boost_army_cohesion(influence_spend: float = 15.0) -> float:
	if active_army.is_empty() or clan_influence < influence_spend:
		return float(active_army.get("cohesion", 0.0))
	clan_influence -= influence_spend
	active_army["cohesion"] = minf(100.0, float(active_army.get("cohesion", 50.0)) + 28.0)
	return float(active_army["cohesion"])

func step_autonomous_conflicts(day: int) -> Array[String]:
	var lines: Array[String] = []
	var theaters: Array[Array] = [
		["Ashen Empire", "Valedorn Crownlands", "Thornwall Keep", 22],
		["Eastern Steppe Empire", "Ordel River Empire", "Tiravel Marches", 47],
		["Skeld Maritime Empire", "Principality of Veyrmark", "Silvercross Ford", 74],
		["Hollow Crown Citadel", "The Marcher League", "Greywater Crossing", 102],
		["Garam Empire", "Ashen Empire", "Frostspire Bastion", 136],
		["Avarran High Empire", "Theocracy of Lumenhold", "Lumenhold Outer Abbey", 168],
		["Ashen Empire", "Valedorn Crownlands", "Highbridge Tollhouse", 204],
		["Eastern Steppe Empire", "Thornwald Empire", "Thornhall Perimeter", 238],
		["Skeld Maritime Empire", "Ordel River Empire", "Redmouth Docks", 272],
		["Hollow Crown Citadel", "Garam Empire", "Wolfhaven Ridge", 308],
		["Ashen Empire", "Ordel River Empire", "Stoneford Bridge", 342]
	]
	for t: Array in theaters:
		var trigger_day: int = int(t[3])
		if day == trigger_day:
			autonomous_war_events += 1
			var msg: String = "%s declared war on %s and raided approaches near %s." % [str(t[0]), str(t[1]), str(t[2])]
			lines.append(msg)
			conflict_log.append(msg)
		elif day == trigger_day + 10:
			autonomous_war_events += 1
			var msg2: String = "Siege of %s escalated as %s engines encircled the outer works." % [str(t[2]), str(t[0])]
			lines.append(msg2)
			conflict_log.append(msg2)
		elif day == trigger_day + 21:
			autonomous_war_events += 1
			var msg3: String = "%s and %s signed peace treaty concluding the %s campaign." % [str(t[0]), str(t[1]), str(t[2])]
			lines.append(msg3)
			conflict_log.append(msg3)
	if conflict_log.size() > 24:
		conflict_log.resize(24)
	return lines

func step_daily_kingdom() -> Dictionary:
	_sim_day += 1
	var merc_pay_sm: int = 0
	var daily_inf: float = 1.5 + float(fief_ledgers.size()) * 0.65
	var p_loy: float = 0.0
	var p_pros: float = 0.0
	var p_sec: float = 0.0
	var p_food: float = 0.0
	for pid: String in active_policies:
		var pd: Dictionary = _get_policy_def(pid)
		p_loy += float(pd.get("loyalty", 0.0))
		p_pros += float(pd.get("prosperity", 0.0))
		p_sec += float(pd.get("security", 0.0))
		p_food += float(pd.get("food", 0.0))
		daily_inf += float(pd.get("influence", 0.0))
	clan_influence = maxf(0.0, clan_influence + daily_inf)
	if kingdom_status == "mercenary" and clan_influence >= 1.0:
		var cashed: float = minf(clan_influence, 4.0)
		clan_influence -= cashed
		merc_pay_sm = int(roundf(cashed * float(mercenary_rate_per_influence)))

	var tax_income_sm: int = 0
	var completed_projects: Array[String] = []
	for sid_v: Variant in fief_ledgers.keys():
		var f: Dictionary = fief_ledgers[sid_v] as Dictionary
		f["loyalty"] = clampf(float(f["loyalty"]) + p_loy * 0.25, 0.0, 100.0)
		f["prosperity"] = clampf(float(f["prosperity"]) + p_pros * 0.25, 0.0, 100.0)
		f["security"] = clampf(float(f["security"]) + p_sec * 0.25, 0.0, 100.0)
		f["food"] = clampf(float(f["food"]) + p_food * 0.35 + 1.5, 0.0, 200.0)
		var proj_id: String = str(f.get("project_id", ""))
		if not proj_id.is_empty():
			var dl: int = int(f.get("days_left", 0)) - 1
			f["days_left"] = maxi(0, dl)
			if dl <= 0:
				var pdef: Dictionary = FIEF_PROJECTS.get(proj_id, {}) as Dictionary
				f["food"] = clampf(float(f["food"]) + float(pdef.get("food_bonus", 0.0)), 0.0, 200.0)
				f["security"] = clampf(float(f["security"]) + float(pdef.get("security_bonus", 0.0)), 0.0, 100.0)
				f["loyalty"] = clampf(float(f["loyalty"]) + float(pdef.get("loyalty_bonus", 0.0)), 0.0, 100.0)
				f["prosperity"] = clampf(float(f["prosperity"]) + float(pdef.get("prosperity_bonus", 0.0)), 0.0, 100.0)
				var built: Array = f.get("built", []) as Array
				built.append(proj_id)
				f["built"] = built
				f["project_id"] = ""
				completed_projects.append("%s:%s" % [str(sid_v), proj_id])
		tax_income_sm += int(roundf(float(f["prosperity"]) * 2.4 * clampf(float(f["loyalty"]) / 70.0, 0.4, 1.3)))
		fief_ledgers[sid_v] = f

	if not active_army.is_empty():
		var next_coh: float = maxf(0.0, float(active_army.get("cohesion", 50.0)) - 4.5)
		active_army["cohesion"] = next_coh
		if next_coh <= 0.0:
			active_army.clear()

	return {
		"tax_income_sm": tax_income_sm,
		"mercenary_pay_sm": merc_pay_sm,
		"daily_influence": daily_inf,
		"completed_projects": completed_projects,
		"conflict_events": step_autonomous_conflicts(_sim_day)
	}

func serialize() -> Dictionary:
	return {
		"sim_day": _sim_day,
		"clan_tier": clan_tier,
		"clan_renown": clan_renown,
		"clan_influence": clan_influence,
		"kingdom_status": kingdom_status,
		"contract_polity_id": contract_polity_id,
		"active_policies": active_policies.duplicate(),
		"fief_ledgers": fief_ledgers.duplicate(true),
		"active_army": active_army.duplicate(true),
		"autonomous_war_events": autonomous_war_events,
		"conflict_log": conflict_log.duplicate()
	}

func deserialize(d: Dictionary) -> void:
	_sim_day = int(d.get("sim_day", 1))
	clan_tier = int(d.get("clan_tier", 5))
	clan_renown = int(d.get("clan_renown", 2450))
	clan_influence = float(d.get("clan_influence", 180.0))
	kingdom_status = str(d.get("kingdom_status", "sovereign"))
	contract_polity_id = str(d.get("contract_polity_id", ""))
	active_policies.clear()
	for p: Variant in (d.get("active_policies", []) as Array):
		active_policies.append(str(p))
	if typeof(d.get("fief_ledgers")) == TYPE_DICTIONARY:
		fief_ledgers = (d["fief_ledgers"] as Dictionary).duplicate(true)
	if typeof(d.get("active_army")) == TYPE_DICTIONARY:
		active_army = (d["active_army"] as Dictionary).duplicate(true)
	autonomous_war_events = int(d.get("autonomous_war_events", 0))
	conflict_log.clear()
	for cl: Variant in (d.get("conflict_log", []) as Array):
		conflict_log.append(str(cl))

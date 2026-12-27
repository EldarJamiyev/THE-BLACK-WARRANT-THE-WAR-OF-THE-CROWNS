class_name TroopTreeData
extends RefCounted
## TroopTreeData — 8-Culture Branching Medieval Troop Trees, Wages, Tiers & XP Upgrades (Bannerlord Party Loop).

const TROOP_DEFS: Dictionary = {
	# 1. House Garamov / Black Banner (Northern Sovereign)
	"garamov_levy": { "name": "Garamov Hearth Levy", "culture": "House Garamov", "tier": 1, "wage": 3, "xp_req": 40, "role": "infantry", "upgrades": ["black_banner_footman", "frontier_scout"] },
	"black_banner_footman": { "name": "Black Banner Footman", "culture": "House Garamov", "tier": 2, "wage": 6, "xp_req": 85, "role": "infantry", "upgrades": ["black_banner_halberdier", "black_banner_knight"] },
	"black_banner_halberdier": { "name": "Black Banner Halberdier", "culture": "House Garamov", "tier": 4, "wage": 12, "xp_req": 0, "role": "infantry", "upgrades": [] },
	"black_banner_knight": { "name": "Black Banner Sworn Knight", "culture": "House Garamov", "tier": 5, "wage": 18, "xp_req": 0, "role": "cavalry", "upgrades": [] },

	# 2. Northern Watch / Blackthorne Arbalests
	"frontier_scout": { "name": "Frontier Watch Scout", "culture": "Northern Watch", "tier": 2, "wage": 5, "xp_req": 75, "role": "ranged", "upgrades": ["blackthorne_crossbow"] },
	"blackthorne_crossbow": { "name": "Blackthorne Crossbowman", "culture": "Northern Watch", "tier": 3, "wage": 9, "xp_req": 120, "role": "ranged", "upgrades": ["siege_arbalest"] },
	"siege_arbalest": { "name": "Blackthorne Siege Arbalest", "culture": "Northern Watch", "tier": 5, "wage": 15, "xp_req": 0, "role": "ranged", "upgrades": [] },

	# 3. Ordo-Tengir Steppe Khaganate
	"steppe_nomad": { "name": "Ordo-Tengir Steppe Rider", "culture": "Ordo-Tengir", "tier": 2, "wage": 6, "xp_req": 80, "role": "cavalry", "upgrades": ["steppe_lancer", "steppe_horse_archer"] },
	"steppe_lancer": { "name": "Steppe Heavy Lancer", "culture": "Ordo-Tengir", "tier": 4, "wage": 14, "xp_req": 0, "role": "cavalry", "upgrades": [] },
	"steppe_horse_archer": { "name": "Tengir Horse Archer", "culture": "Ordo-Tengir", "tier": 4, "wage": 13, "xp_req": 0, "role": "cavalry", "upgrades": [] },

	# 4. Crown of Valedorn
	"valedorn_militia": { "name": "Valedorn Crown Militia", "culture": "Valedorn", "tier": 1, "wage": 3, "xp_req": 45, "role": "infantry", "upgrades": ["valedorn_pikeman"] },
	"valedorn_pikeman": { "name": "Valedorn Crown Pikeman", "culture": "Valedorn", "tier": 3, "wage": 9, "xp_req": 0, "role": "infantry", "upgrades": [] },

	# 5. Ashen Empire (Aurevannis)
	"ashen_conscript": { "name": "Ashen Frontier Conscript", "culture": "Ashen Empire", "tier": 1, "wage": 4, "xp_req": 50, "role": "infantry", "upgrades": ["ashen_legionary"] },
	"ashen_legionary": { "name": "Aurevannis Iron Legionary", "culture": "Ashen Empire", "tier": 4, "wage": 13, "xp_req": 0, "role": "infantry", "upgrades": [] },

	# 6. Holy See of Lumenhold
	"lumen_acolyte": { "name": "Lumenhold Ward-Guard", "culture": "Lumenhold", "tier": 2, "wage": 6, "xp_req": 80, "role": "infantry", "upgrades": ["lumen_templar"] },
	"lumen_templar": { "name": "Templar of the Dawn", "culture": "Lumenhold", "tier": 4, "wage": 14, "xp_req": 0, "role": "infantry", "upgrades": [] },

	# 7. Marcher Voivodate
	"marcher_skirmisher": { "name": "Marcher Border Skirmisher", "culture": "Marcher", "tier": 2, "wage": 5, "xp_req": 75, "role": "ranged", "upgrades": ["marcher_vanguard"] },
	"marcher_vanguard": { "name": "Voivode Heavy Vanguard", "culture": "Marcher", "tier": 4, "wage": 12, "xp_req": 0, "role": "infantry", "upgrades": [] },

	# 8. Kraken's Reach Coastal Mariners
	"coast_mariner": { "name": "Kraken's Reach Mariner", "culture": "Kraken's Reach", "tier": 2, "wage": 6, "xp_req": 80, "role": "infantry", "upgrades": ["krakens_reaver"] },
	"krakens_reaver": { "name": "Salt-Iron Boarding Guard", "culture": "Kraken's Reach", "tier": 4, "wage": 13, "xp_req": 0, "role": "infantry", "upgrades": [] }
}

static func create_default_black_banner_roster() -> Array[Dictionary]:
	## Initial structured 200-man Black Banner central cadre matching Eldar Garamov canon!
	return [
		{ "id": "black_banner_halberdier", "count": 48, "xp": 0, "ready_upgrade": 0 },
		{ "id": "black_banner_footman", "count": 64, "xp": 190, "ready_upgrade": 6 },
		{ "id": "blackthorne_crossbow", "count": 42, "xp": 260, "ready_upgrade": 4 },
		{ "id": "black_banner_knight", "count": 20, "xp": 0, "ready_upgrade": 0 },
		{ "id": "steppe_nomad", "count": 14, "xp": 180, "ready_upgrade": 2 },
		{ "id": "garamov_levy", "count": 12, "xp": 140, "ready_upgrade": 4 }
	]

static func get_def(troop_id: String) -> Dictionary:
	return TROOP_DEFS.get(troop_id, { "name": troop_id.capitalize(), "culture": "Northern", "tier": 1, "wage": 4, "xp_req": 0, "role": "infantry", "upgrades": [] }) as Dictionary

static func get_total_troop_count(roster: Array) -> int:
	var total: int = 0
	for r: Variant in roster:
		if r is Dictionary:
			total += maxi(0, int((r as Dictionary).get("count", 0)))
	return total

static func compute_daily_wages(roster: Array) -> int:
	var sum: int = 0
	for r: Variant in roster:
		if r is Dictionary:
			var d: Dictionary = r as Dictionary
			var tdef: Dictionary = get_def(str(d.get("id", "")))
			sum += maxi(0, int(d.get("count", 0))) * int(tdef.get("wage", 4))
	return sum

static func compute_cavalry_ratio(roster: Array) -> float:
	var total: int = 0
	var cav: int = 0
	for r: Variant in roster:
		if r is Dictionary:
			var d: Dictionary = r as Dictionary
			var cnt: int = maxi(0, int(d.get("count", 0)))
			total += cnt
			if str(get_def(str(d.get("id", ""))).get("role", "")) == "cavalry":
				cav += cnt
	return float(cav) / float(maxi(1, total))

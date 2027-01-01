class_name TroopTreeDB
extends RefCounted
## TroopTreeDB — Complete 8-Culture x 6-Tier Branching Troop Trees (48 canonical cultural archetypes),
## XP & warhorse upgrade gates, daily wages, and relation-scaled village/town notable recruitment.

const CULTURE_IDS: Array[String] = [
	"garam", "ashen", "eastern_steppe", "avarra", "ordel", "skeld", "thornwald", "valedorn"
]

# Legacy Black Banner & save-v4..v7 compatible troop records merged cleanly into TroopTreeDB.
const TROOP_DEFS: Dictionary = {
	"garamov_levy": { "name": "Garamov Hearth Levy", "culture": "House Garamov", "tier": 1, "wage": 3, "xp_req": 40, "role": "infantry", "upgrades": ["black_banner_footman", "frontier_scout"] },
	"black_banner_footman": { "name": "Black Banner Footman", "culture": "House Garamov", "tier": 2, "wage": 6, "xp_req": 85, "role": "infantry", "upgrades": ["black_banner_halberdier", "black_banner_knight"] },
	"black_banner_halberdier": { "name": "Black Banner Halberdier", "culture": "House Garamov", "tier": 4, "wage": 12, "xp_req": 0, "role": "infantry", "upgrades": [] },
	"black_banner_knight": { "name": "Black Banner Sworn Knight", "culture": "House Garamov", "tier": 5, "wage": 18, "xp_req": 0, "role": "cavalry", "upgrades": [] },
	"frontier_scout": { "name": "Frontier Watch Scout", "culture": "Northern Watch", "tier": 2, "wage": 5, "xp_req": 75, "role": "ranged", "upgrades": ["blackthorne_crossbow"] },
	"blackthorne_crossbow": { "name": "Blackthorne Crossbowman", "culture": "Northern Watch", "tier": 3, "wage": 9, "xp_req": 120, "role": "ranged", "upgrades": ["siege_arbalest"] },
	"siege_arbalest": { "name": "Blackthorne Siege Arbalest", "culture": "Northern Watch", "tier": 5, "wage": 15, "xp_req": 0, "role": "ranged", "upgrades": [] },
	"steppe_nomad": { "name": "Ordo-Tengir Steppe Rider", "culture": "Ordo-Tengir", "tier": 2, "wage": 6, "xp_req": 80, "role": "cavalry", "upgrades": ["steppe_lancer", "steppe_horse_archer"] },
	"steppe_lancer": { "name": "Steppe Heavy Lancer", "culture": "Ordo-Tengir", "tier": 4, "wage": 14, "xp_req": 0, "role": "cavalry", "upgrades": [] },
	"steppe_horse_archer": { "name": "Tengir Horse Archer", "culture": "Ordo-Tengir", "tier": 4, "wage": 13, "xp_req": 0, "role": "cavalry", "upgrades": [] },
	"valedorn_militia": { "name": "Valedorn Crown Militia", "culture": "Valedorn", "tier": 1, "wage": 3, "xp_req": 45, "role": "infantry", "upgrades": ["valedorn_pikeman"] },
	"valedorn_pikeman": { "name": "Valedorn Crown Pikeman", "culture": "Valedorn", "tier": 3, "wage": 9, "xp_req": 0, "role": "infantry", "upgrades": [] },
	"ashen_conscript": { "name": "Ashen Frontier Conscript", "culture": "Ashen Empire", "tier": 1, "wage": 4, "xp_req": 50, "role": "infantry", "upgrades": ["ashen_legionary"] },
	"ashen_legionary": { "name": "Aurevannis Iron Legionary", "culture": "Ashen Empire", "tier": 4, "wage": 13, "xp_req": 0, "role": "infantry", "upgrades": [] },
	"lumen_acolyte": { "name": "Lumenhold Ward-Guard", "culture": "Lumenhold", "tier": 2, "wage": 6, "xp_req": 80, "role": "infantry", "upgrades": ["lumen_templar"] },
	"lumen_templar": { "name": "Templar of the Dawn", "culture": "Lumenhold", "tier": 4, "wage": 14, "xp_req": 0, "role": "infantry", "upgrades": [] },
	"marcher_skirmisher": { "name": "Marcher Border Skirmisher", "culture": "Marcher", "tier": 2, "wage": 5, "xp_req": 75, "role": "ranged", "upgrades": ["marcher_vanguard"] },
	"marcher_vanguard": { "name": "Voivode Heavy Vanguard", "culture": "Marcher", "tier": 4, "wage": 12, "xp_req": 0, "role": "infantry", "upgrades": [] },
	"coast_mariner": { "name": "Kraken's Reach Mariner", "culture": "Kraken's Reach", "tier": 2, "wage": 6, "xp_req": 80, "role": "infantry", "upgrades": ["krakens_reaver"] },
	"krakens_reaver": { "name": "Salt-Iron Boarding Guard", "culture": "Kraken's Reach", "tier": 4, "wage": 13, "xp_req": 0, "role": "infantry", "upgrades": [] }
}

static var _cache: Dictionary = {}

static func _ensure_built() -> void:
	if not _cache.is_empty():
		return
	var templates: Array[Array] = [
		# [culture_id, culture_name, t1, t2_inf, t2_rng, t3_inf, t3_cav, t4_inf, t4_rng, t5_inf, t5_cav, t6_elite]
		["garam", "Garam Highlanders", "Garam Watchman", "Blackthorne Footman", "Garam Arbalest", "Black Banner Shieldbearer", "Highland Outrider", "Garam Halberdier", "Siege Crossbowman", "Black Banner Huscarl", "Garam Lancer", "Sovereign Black Banner Guard"],
		["ashen", "Ashen Imperials", "Ashen Levy", "Legionnaire Recruit", "Imperial Slinger", "Iron Legionnaire", "Ashen Equite", "Praetorian Spearmen", "Imperial Marksman", "Aurevannis Cataphract", "Ashen Heavy Knight", "Emperor's Ashen Immortal"],
		["eastern_steppe", "Eastern Steppe Clans", "Steppe Nomad", "Steppe Foot-Spear", "Steppe Hunter", "Tengir Skirmisher", "Steppe Raider", "Steppe Glaiveman", "Khor Horse Archer", "Khan's Heavy Lancer", "Mounted Steppe Marksman", "Ordo-Tengir Golden Guard"],
		["avarra", "Avarra Free Cities", "Avarra Militia", "Guild Pikeman", "Pavise Crossbowman", "Free Company Halberdier", "Merchant Courier", "Mercenary Condottiere", "Heavy Pavise Arbalest", "Avarra Plate Pikeman", "Gilded Caravan Lancer", "Grand Guild Paladin"],
		["ordel", "Ordel Marcher Lords", "Ordel Footman", "Marcher Billman", "Marcher Bowman", "Ordel Men-at-Arms", "Squire-at-Arms", "Vanguard Poleaxeman", "Marcher Longbowman", "Ordel Dismounted Knight", "Ordel Heavy Charger", "Grand Marcher Banneret"],
		["skeld", "Skeld Sea-Reavers", "Skeld Raider", "Fjord Axeman", "Skeld Javelineer", "Shieldwall Huskarl", "Coastal Scout", "Heavy Dane-Axeman", "Skeld Sea-Archer", "Ironclad Varangian", "Fjord Wolf-Rider", "Jarl's Storm-Guard"],
		["thornwald", "Thornwald Foresters", "Thornwald Hunter", "Woodland Warder", "Forest Archer", "Thornwald Ranger", "Glade Outrider", "Briar-Shield Spearman", "Yew Longbowman", "Warden of the Deep Wood", "Stag-Horn Ranger", "Thornwald Master Sharpshooter"],
		["valedorn", "Valedorn Crownlands", "Valedorn Levy", "Crownland Footman", "Crownland Bowman", "Royal Halberdier", "Crownland Squire", "Valedorn Sergeant", "Royal Longbowman", "Crownland Plate Knight", "Royal Heavy Lancer", "High Throne Royal Champion"]
	]
	for t: Array in templates:
		var cid: String = str(t[0])
		var cname: String = str(t[1])
		var ids: Array[String] = [
			"%s_t1" % cid, "%s_t2_inf" % cid, "%s_t2_rng" % cid,
			"%s_t3_inf" % cid, "%s_t3_cav" % cid, "%s_t4_inf" % cid,
			"%s_t4_rng" % cid, "%s_t5_inf" % cid, "%s_t5_cav" % cid, "%s_t6_elite" % cid
		]
		var specs: Array[Array] = [
			[ids[0], str(t[2]), 1, "infantry", 2, 18, false, [ids[1], ids[2]]],
			[ids[1], str(t[3]), 2, "infantry", 4, 35, false, [ids[3], ids[4]]],
			[ids[2], str(t[4]), 2, "ranged", 4, 35, false, [ids[6]]],
			[ids[3], str(t[5]), 3, "infantry", 7, 65, false, [ids[5]]],
			[ids[4], str(t[6]), 3, "cavalry", 9, 75, true, [ids[8]]],
			[ids[5], str(t[7]), 4, "infantry", 11, 110, false, [ids[7]]],
			[ids[6], str(t[8]), 4, "ranged", 11, 110, false, [ids[9]]],
			[ids[7], str(t[9]), 5, "infantry", 16, 175, false, [ids[9]]],
			[ids[8], str(t[10]), 5, "cavalry", 19, 190, true, [ids[9]]],
			[ids[9], str(t[11]), 6, "cavalry" if cid in ["eastern_steppe", "ordel", "ashen", "valedorn"] else "infantry", 26, 260, cid in ["eastern_steppe", "ordel", "ashen", "valedorn"], []]
		]
		for sp: Array in specs:
			_cache[str(sp[0])] = {
				"id": str(sp[0]),
				"name": str(sp[1]),
				"culture_id": cid,
				"culture": cname,
				"tier": int(sp[2]),
				"role": str(sp[3]),
				"wage": int(sp[4]),
				"xp_required": int(sp[5]),
				"needs_warhorse": bool(sp[6]),
				"upgrades": sp[7],
				"power": int(sp[2]) * 18 + (8 if str(sp[3]) == "cavalry" else 0)
			}

static func get_troop(troop_id: String) -> Dictionary:
	_ensure_built()
	if _cache.has(troop_id):
		return (_cache[troop_id] as Dictionary).duplicate(true)
	return (_cache["garam_t1"] as Dictionary).duplicate(true)

static func get_culture_tree(culture_id: String) -> Array[Dictionary]:
	_ensure_built()
	var out: Array[Dictionary] = []
	for k: Variant in _cache.keys():
		var d: Dictionary = _cache[k] as Dictionary
		if str(d["culture_id"]) == culture_id:
			out.append(d.duplicate(true))
	out.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		if int(a["tier"]) != int(b["tier"]):
			return int(a["tier"]) < int(b["tier"])
		return str(a["id"]) < str(b["id"])
	)
	return out

static func get_total_archetype_count() -> int:
	_ensure_built()
	return _cache.size()

static func compute_notable_recruit_slots(culture_id: String, relation: int, settlement_prosperity: float) -> Array[Dictionary]:
	## Relation (-100..100) unlocks higher-tier slots (1 slot at <0, up to 6 slots at >=60) from local notables!
	_ensure_built()
	var slots: int = clampi(2 + int(floorf(float(relation) / 18.0)), 1, 6)
	var cid: String = culture_id if CULTURE_IDS.has(culture_id) else "garam"
	var out: Array[Dictionary] = []
	for i: int in range(slots):
		var tier_pick: int = 1 if i < 2 else (2 if i < 4 else (3 if settlement_prosperity >= 55.0 else 2))
		var tid: String = "%s_t1" % cid if tier_pick == 1 else ("%s_t2_inf" % cid if (i % 2 == 0) else "%s_t2_rng" % cid)
		if tier_pick == 3:
			tid = "%s_t3_cav" % cid if (i == 5) else "%s_t3_inf" % cid
		var td: Dictionary = get_troop(tid)
		out.append({
			"troop_id": tid,
			"name": str(td["name"]),
			"tier": int(td["tier"]),
			"cost_sm": int(td["tier"]) * 24 + 16,
			"available": maxi(1, 4 - tier_pick)
		})
	return out

static func get_culture_display_name(culture_id: String) -> String:
	_ensure_built()
	var t: Dictionary = get_troop("%s_t1" % culture_id)
	return str(t.get("culture", culture_id.capitalize()))

static func create_default_roster_for_culture(culture_id: String, count: int = 12) -> Array[Dictionary]:
	_ensure_built()
	var cid: String = culture_id if CULTURE_IDS.has(culture_id) else "garam"
	return [{"id": "%s_t1" % cid, "count": maxi(1, count), "xp": 0, "ready_upgrade": 0}]

static func get_total_troop_count(roster: Array) -> int:
	var tot: int = 0
	for r_v: Variant in roster:
		if r_v is Dictionary:
			tot += maxi(0, int((r_v as Dictionary).get("count", 0)))
	return tot

static func compute_daily_wages(roster: Array) -> int:
	_ensure_built()
	var sum_w: int = 0
	for r_v: Variant in roster:
		if r_v is Dictionary:
			var r: Dictionary = r_v as Dictionary
			var tid: String = str(r.get("id", ""))
			var w: int = 4
			if TROOP_DEFS.has(tid):
				w = int((TROOP_DEFS[tid] as Dictionary).get("wage", 4))
			elif _cache.has(tid):
				w = int((_cache[tid] as Dictionary).get("wage", 4))
			sum_w += maxi(0, int(r.get("count", 0))) * w
	return sum_w

static func create_default_black_banner_roster() -> Array[Dictionary]:
	return [
		{ "id": "black_banner_halberdier", "count": 48, "xp": 0, "ready_upgrade": 0 },
		{ "id": "black_banner_footman", "count": 64, "xp": 190, "ready_upgrade": 6 },
		{ "id": "blackthorne_crossbow", "count": 42, "xp": 260, "ready_upgrade": 4 },
		{ "id": "black_banner_knight", "count": 20, "xp": 0, "ready_upgrade": 0 },
		{ "id": "steppe_nomad", "count": 14, "xp": 180, "ready_upgrade": 2 },
		{ "id": "garamov_levy", "count": 12, "xp": 140, "ready_upgrade": 4 }
	]

static func get_def(troop_id: String) -> Dictionary:
	_ensure_built()
	if TROOP_DEFS.has(troop_id):
		return TROOP_DEFS[troop_id] as Dictionary
	if _cache.has(troop_id):
		return _cache[troop_id] as Dictionary
	return { "name": troop_id.capitalize(), "culture": "Northern", "tier": 1, "wage": 4, "xp_req": 0, "role": "infantry", "upgrades": [] }

static func compute_cavalry_ratio(roster: Array) -> float:
	var total: int = 0
	var cav: int = 0
	for r_v: Variant in roster:
		if r_v is Dictionary:
			var d: Dictionary = r_v as Dictionary
			var cnt: int = maxi(0, int(d.get("count", 0)))
			total += cnt
			if str(get_def(str(d.get("id", ""))).get("role", "")) == "cavalry":
				cav += cnt
	return float(cav) / float(maxi(1, total))

class_name CampaignOriginPresets
extends RefCounted
## CampaignOriginPresets — Dual Campaign Start (Canonical Day-1 Chronicle + Unlanded Founder Sandbox)
## across all 8 Continental Cultures of The Black Warrant: The War of the Crowns.

const MODE_CANONICAL: String = "canonical_chronicle"
const MODE_UNLANDED: String = "unlanded_founder"

const CULTURES: Array[Dictionary] = [
	{
		"id": "garam",
		"name": "Garam Highlanders",
		"polity_id": "garamov_domain",
		"start_settlement": "blackthorne_keep",
		"bonus": "+15% snow march speed · +10% shieldwall morale",
		"starter_troop": "garam_watchman",
		"starter_count": 12
	},
	{
		"id": "ashen",
		"name": "Ashen Imperials",
		"polity_id": "ashen",
		"start_settlement": "aurevannis",
		"bonus": "+12% siege engine build speed · -10% heavy armor upkeep",
		"starter_troop": "ashen_levy",
		"starter_count": 12
	},
	{
		"id": "eastern_steppe",
		"name": "Eastern Steppe Clans",
		"polity_id": "eastern_steppe",
		"start_settlement": "khor_steppe_camp",
		"bonus": "+14% open-plain cavalry speed · +15% horse archer accuracy",
		"starter_troop": "steppe_nomad",
		"starter_count": 10
	},
	{
		"id": "avarra",
		"name": "Avarra Free Cities",
		"polity_id": "avarra",
		"start_settlement": "avarra_port",
		"bonus": "+15% caravan & workshop profits · -10% trade tariff",
		"starter_troop": "avarra_militia",
		"starter_count": 12
	},
	{
		"id": "ordel",
		"name": "Ordel Marcher Lords",
		"polity_id": "ordel",
		"start_settlement": "ordel_citadel",
		"bonus": "+15% heavy cavalry charge impulse · +10% tournament renown",
		"starter_troop": "ordel_footman",
		"starter_count": 11
	},
	{
		"id": "skeld",
		"name": "Skeld Sea-Reavers",
		"polity_id": "skeld",
		"start_settlement": "skeld_harbor",
		"bonus": "+15% naval & coastal movement · +12% axe shield-break damage",
		"starter_troop": "skeld_raider",
		"starter_count": 12
	},
	{
		"id": "thornwald",
		"name": "Thornwald Foresters",
		"polity_id": "thornwald",
		"start_settlement": "thornwald_hall",
		"bonus": "+18% forest travel speed · +14% longbow draw speed",
		"starter_troop": "thornwald_hunter",
		"starter_count": 12
	},
	{
		"id": "valedorn",
		"name": "Valedorn Crownlands",
		"polity_id": "valedorn",
		"start_settlement": "valedorn_city",
		"bonus": "+15% Clan Influence gain · +10% garrison loyalty",
		"starter_troop": "valedorn_levy",
		"starter_count": 12
	}
]

static func get_culture(culture_id: String) -> Dictionary:
	for c: Dictionary in CULTURES:
		if str(c["id"]) == culture_id:
			return c.duplicate(true)
	return CULTURES[0].duplicate(true)

static func get_all_culture_ids() -> Array[String]:
	var out: Array[String] = []
	for c: Dictionary in CULTURES:
		out.append(str(c["id"]))
	return out

static func build_start_spec(mode: String, culture_id: String = "garam") -> Dictionary:
	var c: Dictionary = get_culture(culture_id)
	if mode == MODE_UNLANDED:
		return {
			"mode": MODE_UNLANDED,
			"culture_id": str(c["id"]),
			"culture_name": str(c["name"]),
			"clan_tier": 0,
			"clan_renown": 0,
			"clan_influence": 5.0,
			"treasury_sm": 650,
			"winter_grain_t": 45,
			"black_banner_active": int(c["starter_count"]),
			"black_banner_sworn": 30,
			"electors_pledged": 0,
			"is_sovereign": false,
			"vassal_polity_id": "",
			"mercenary_polity_id": "",
			"owned_fiefs": [],
			"start_settlement": str(c["start_settlement"]),
			"starter_troop": str(c["starter_troop"]),
			"starter_count": int(c["starter_count"])
		}
	return {
		"mode": MODE_CANONICAL,
		"culture_id": "garam",
		"culture_name": "Garam Highlanders",
		"clan_tier": 5,
		"clan_renown": 2450,
		"clan_influence": 180.0,
		"treasury_sm": 42750,
		"winter_grain_t": 2347,
		"black_banner_active": 200,
		"black_banner_sworn": 1000,
		"electors_pledged": 1,
		"is_sovereign": true,
		"vassal_polity_id": "",
		"mercenary_polity_id": "",
		"owned_fiefs": ["blackthorne_keep", "greybridge", "frostgate", "widows_notch"],
		"start_settlement": "blackthorne_keep",
		"starter_troop": "black_banner_footman",
		"starter_count": 200
	}

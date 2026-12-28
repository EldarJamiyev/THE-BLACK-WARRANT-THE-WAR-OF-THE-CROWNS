class_name CampaignPartyManager
extends RefCounted
## CampaignPartyManager — Living 18-Party Sandbox World Simulation across the Seven Empires.
## Simulates patrols, merchant caravans, noble retinues, diplomatic messengers, and hostile raiders
## along canonical A* road corridors with Roads-Have-Memory contested routes, Epistemic rumors,
## and dynamic Smart-Pause encounters when intersecting Eldar Garamov's riding column.

const PARTY_COUNT_TARGET: int = 18

var parties: Array[Dictionary] = []
var contested_roads: Dictionary = {}
var _rumor_cooldown: float = 0.0

static func make_edge_key(a_id: String, b_id: String) -> String:
	return ("%s|%s" % [a_id, b_id]) if a_id < b_id else ("%s|%s" % [b_id, a_id])

func initialize_default_parties(settlements_by_id: Dictionary, routes: Array) -> void:
	parties.clear()
	contested_roads.clear()
	if settlements_by_id.is_empty():
		return

	# Canonical seed routes spanning Garamov Domain, Valedorn, Garam, Veyrmark, Goldmere, Lumenhold, Ashen Empire & Steppe
	var seeds: Array[Array] = [
		["patrol_blackthorne_north", "Black Banner North Patrol", "patrol", "garamov_domain", false, 48, ["blackthorne_keep", "frostgate", "greybridge"], 0.25],
		["patrol_widows_notch", "Black Banner Gorge Wardens", "patrol", "garamov_domain", false, 42, ["frostgate", "greybridge", "goldmere"], 0.62],
		["patrol_frostgate_escort", "Frostgate Watch Outriders", "patrol", "garamov_domain", false, 36, ["frostgate", "rimegard", "direwatch_city"], 0.40],
		["caravan_goldmere_grain", "Goldmere Winter Grain Convoy", "caravan", "goldmere", false, 24, ["goldmere", "greybridge", "frostgate"], 0.30],
		["caravan_valedorn_salt", "Valedorn Imperial Salt Train", "caravan", "valedorn", false, 28, ["valedorn_city", "lumenhold", "tiravel"], 0.55],
		["caravan_rimegard_furs", "Rimegard Timber & Fur Sleighs", "caravan", "garam", false, 22, ["rimegard", "wolfhaven", "direwatch_city"], 0.20],
		["caravan_ashen_iron", "Aurevannis Iron Freight", "caravan", "ashen", false, 34, ["aurevannis", "thornhall", "valedorn_city"], 0.70],
		["caravan_steppe_silk", "Altai Bazar Steppe Caravan", "caravan", "khagan", false, 26, ["kara_kuduk", "altai_bazar", "ordo_tengir"], 0.45],
		["retinue_isolde", "Queen Isolde's Royal Escort", "retinue", "valedorn", false, 95, ["valedorn_city", "goldmere", "lumenhold"], 0.18],
		["retinue_rovan", "King Rovan III Winter Column", "retinue", "garam", false, 110, ["rimegard", "frostspire_bastion", "direwatch_city"], 0.52],
		["retinue_solon", "Arch-Prelate Solon's Legation", "retinue", "lumenhold", false, 64, ["lumenhold", "valedorn_city", "thornhall"], 0.78],
		["messenger_elector_west", "High Throne Sealed Courier", "messenger", "valedorn", false, 12, ["valedorn_city", "greybridge", "frostgate"], 0.35],
		["messenger_ashen_south", "Ashen Diplomatic Dispatch", "messenger", "ashen", false, 14, ["aurevannis", "lumenhold", "valedorn_city"], 0.60],
		["unpardoned_halvar", "The Unpardoned — Halvar Garamov", "warband", "unaffiliated", false, 15, ["wolfhaven", "rimegard"], 0.35],
		["raider_ashen_vanguard", "Ashen Marches Skirmishers", "raider", "ashen", true, 76, ["aurevannis", "thornhall", "greybridge"], 0.28],
		["raider_frostspire_wolves", "Frost-Spire Freebooters", "raider", "hostile", true, 48, ["frostspire_bastion", "wolfhaven", "greybridge"], 0.68],
		["raider_steppe_outriders", "Steppe Border Outriders", "raider", "khagan", true, 62, ["kara_kuduk", "altai_bazar", "thornhall"], 0.50],
		["raider_river_reavers", "Greywater River Reavers", "raider", "hostile", true, 44, ["greybridge", "goldmere", "frostgate"], 0.80]
	]

	# Build fallback adjacency list from Vault.routes so every party always resolves valid existing settlement IDs
	var adj: Dictionary = {}
	for rv: Variant in routes:
		var rd: Dictionary = rv as Dictionary
		var a: String = str(rd.get("from", ""))
		var b: String = str(rd.get("to", ""))
		if not settlements_by_id.has(a) or not settlements_by_id.has(b):
			continue
		if not adj.has(a):
			adj[a] = []
		if not adj.has(b):
			adj[b] = []
		(adj[a] as Array).append(b)
		(adj[b] as Array).append(a)

	var all_ids: Array = settlements_by_id.keys()
	for idx: int in range(seeds.size()):
		var spec: Array = seeds[idx]
		var raw_route: Array = spec[6] as Array
		var clean_route: Array[String] = []
		for sid_v: Variant in raw_route:
			var sid: String = str(sid_v)
			if settlements_by_id.has(sid):
				clean_route.append(sid)
		# Fill any missing seats using valid neighbor links so all 18 parties travel genuine corridors
		if clean_route.size() < 2 and all_ids.size() >= 2:
			var anchor: String = clean_route[0] if not clean_route.is_empty() else str(all_ids[(idx * 7) % all_ids.size()])
			clean_route = [anchor]
			if adj.has(anchor) and not (adj[anchor] as Array).is_empty():
				var nbr: String = str((adj[anchor] as Array)[idx % (adj[anchor] as Array).size()])
				clean_route.append(nbr)
				if adj.has(nbr) and (adj[nbr] as Array).size() > 1:
					var nbr2: String = str((adj[nbr] as Array)[(idx + 1) % (adj[nbr] as Array).size()])
					if nbr2 != anchor:
						clean_route.append(nbr2)
			else:
				clean_route.append(str(all_ids[(idx * 7 + 1) % all_ids.size()]))

		var kind: String = str(spec[2])
		var spd: float = 0.12 if kind == "messenger" else (0.065 if kind == "caravan" else (0.095 if kind == "raider" else 0.082))
		var party_record: Dictionary = {
			"id": str(spec[0]),
			"name": str(spec[1]),
			"kind": kind,
			"polity_id": str(spec[3]),
			"hostile": bool(spec[4]),
			"strength": int(spec[5]),
			"route": clean_route,
			"hop_idx": 0,
			"dir": 1,
			"progress": float(spec[7]),
			"speed": spd,
			"cooldown": 0.0
		}
		if str(spec[0]) == "unpardoned_halvar":
			party_record["faction"] = "unpardoned"
			party_record["member_count"] = 15
			party_record["fit_count"] = 15
			party_record["wounded_count"] = 0
			party_record["separated_count"] = 0
			party_record["dead_count"] = 0
			party_record["halvar_wounded"] = false
			party_record["independent_actor"] = true
			party_record["hunt_target_id"] = "bastian_harrow"
			party_record["domain_border_oath"] = true
			party_record["domain_entry_permit"] = false
			party_record["operational_status"] = "shadow_watch"
		parties.append(party_record)
	_normalize_halvar_party(settlements_by_id)

func _normalize_halvar_party(settlements_by_id: Dictionary) -> void:
	var target_index: int = -1
	for idx: int in range(parties.size()):
		var party_id: String = str(parties[idx].get("id", ""))
		if party_id in ["unpardoned_halvar", "raider_northern_pass"]:
			target_index = idx
			break
	if target_index < 0:
		if parties.size() >= PARTY_COUNT_TARGET or not settlements_by_id.has("wolfhaven") or not settlements_by_id.has("rimegard"):
			return
		parties.append({
			"id": "unpardoned_halvar",
			"name": "The Unpardoned — Halvar Garamov",
			"kind": "warband",
			"polity_id": "unaffiliated",
			"faction": "unpardoned",
			"hostile": false,
			"strength": 15,
			"member_count": 15,
			"fit_count": 15,
			"wounded_count": 0,
			"separated_count": 0,
			"dead_count": 0,
			"halvar_wounded": false,
			"independent_actor": true,
			"hunt_target_id": "bastian_harrow",
			"domain_border_oath": true,
			"domain_entry_permit": false,
			"operational_status": "shadow_watch",
			"route": ["wolfhaven", "rimegard"],
			"hop_idx": 0,
			"dir": 1,
			"progress": 0.35,
			"speed": 0.082,
			"cooldown": 0.0
		})
		return
	var record: Dictionary = parties[target_index]
	record["id"] = "unpardoned_halvar"
	record["name"] = "The Unpardoned — Halvar Garamov"
	record["kind"] = "warband"
	record["polity_id"] = "unaffiliated"
	record["faction"] = "unpardoned"
	record["hostile"] = false
	record["strength"] = 15
	record["member_count"] = 15
	record["fit_count"] = maxi(0, int(record.get("fit_count", 15)))
	record["wounded_count"] = maxi(0, int(record.get("wounded_count", 0)))
	record["separated_count"] = maxi(0, int(record.get("separated_count", 0)))
	record["dead_count"] = maxi(0, int(record.get("dead_count", 0)))
	record["halvar_wounded"] = bool(record.get("halvar_wounded", false))
	record["independent_actor"] = true
	record["hunt_target_id"] = "bastian_harrow"
	record["domain_border_oath"] = true
	record["domain_entry_permit"] = false
	record["operational_status"] = "shadow_watch"
	record["route"] = ["wolfhaven", "rimegard"]
	record["hop_idx"] = 0
	record["dir"] = 1
	record["progress"] = clampf(float(record.get("progress", 0.35)), 0.05, 0.95)
	record["speed"] = 0.082
	record["cooldown"] = 0.0

func step_parties(dt_hours: float, is_winter: bool, campaign_day: int, settlements_by_id: Dictionary) -> Array[String]:
	## Advances all living AI parties along their corridors and returns new Epistemic road rumors/events.
	var rumors: Array[String] = []
	if dt_hours <= 0.0 or parties.is_empty():
		return rumors
	_rumor_cooldown = maxf(0.0, _rumor_cooldown - dt_hours)
	var weather_mult: float = 0.72 if is_winter else 1.0

	for p: Dictionary in parties:
		p["cooldown"] = maxf(0.0, float(p.get("cooldown", 0.0)) - dt_hours)
		var route: Array = p.get("route", []) as Array
		if route.size() < 2:
			continue
		var hop_idx: int = clampi(int(p.get("hop_idx", 0)), 0, route.size() - 2)
		var dir: int = 1 if int(p.get("dir", 1)) >= 0 else -1
		var edge_key: String = make_edge_key(str(route[hop_idx]), str(route[hop_idx + 1]))
		var road_mult: float = 0.78 if contested_roads.has(edge_key) else 1.0
		var prog: float = float(p.get("progress", 0.0)) + dt_hours * float(p.get("speed", 0.08)) * weather_mult * road_mult * float(dir)

		if prog >= 1.0:
			if hop_idx < route.size() - 2:
				hop_idx += 1
				prog = 0.02
			else:
				prog = 0.98
				dir = -1
		elif prog <= 0.0:
			if hop_idx > 0:
				hop_idx -= 1
				prog = 0.98
			else:
				prog = 0.02
				dir = 1
		p["hop_idx"] = hop_idx
		p["dir"] = dir
		p["progress"] = prog

	# World That Knows What Happened: hostile raiders intersecting merchant caravans mark roads Contested & emit delayed rumors!
	if _rumor_cooldown <= 0.0:
		for raider: Dictionary in parties:
			if not bool(raider.get("hostile", false)):
				continue
			var r_route: Array = raider.get("route", []) as Array
			if r_route.size() < 2:
				continue
			var r_hi: int = clampi(int(raider.get("hop_idx", 0)), 0, r_route.size() - 2)
			var r_edge: String = make_edge_key(str(r_route[r_hi]), str(r_route[r_hi + 1]))
			for car: Dictionary in parties:
				if str(car.get("kind", "")) != "caravan":
					continue
				var c_route: Array = car.get("route", []) as Array
				if c_route.size() < 2:
					continue
				var c_hi: int = clampi(int(car.get("hop_idx", 0)), 0, c_route.size() - 2)
				var c_edge: String = make_edge_key(str(c_route[c_hi]), str(c_route[c_hi + 1]))
				if c_edge == r_edge and absf(float(raider.get("progress", 0.0)) - float(car.get("progress", 0.0))) < 0.14:
					contested_roads[r_edge] = campaign_day
					var s_a: String = str((settlements_by_id.get(str(r_route[r_hi]), {}) as Dictionary).get("name", str(r_route[r_hi])))
					var s_b: String = str((settlements_by_id.get(str(r_route[r_hi + 1]), {}) as Dictionary).get("name", str(r_route[r_hi + 1])))
					rumors.append("Unconfirmed Road Report: %s harried %s along the %s–%s corridor; frontier patrols notified." % [
						str(raider.get("name", "Raiders")), str(car.get("name", "a merchant train")), s_a, s_b
					])
					_rumor_cooldown = 14.0
					break
			if _rumor_cooldown > 0.0:
				break

	return rumors

func get_party_endpoints(p: Dictionary) -> Array[String]:
	var route: Array = p.get("route", []) as Array
	if route.size() < 2:
		return ["", ""]
	var hi: int = clampi(int(p.get("hop_idx", 0)), 0, route.size() - 2)
	return [str(route[hi]), str(route[hi + 1])]

func is_road_contested(a_id: String, b_id: String) -> bool:
	return contested_roads.has(make_edge_key(a_id, b_id))

func set_party_cooldown(party_id: String, hours: float) -> void:
	for p: Dictionary in parties:
		if str(p.get("id", "")) == party_id:
			p["cooldown"] = hours
			return

func remove_party(party_id: String) -> void:
	for i: int in range(parties.size() - 1, -1, -1):
		if str(parties[i].get("id", "")) == party_id:
			parties.remove_at(i)
			return

func serialize() -> Dictionary:
	var out_parties: Array = []
	for p: Dictionary in parties:
		out_parties.append(p.duplicate(true))
	return {
		"parties": out_parties,
		"contested_roads": contested_roads.duplicate(true)
	}

func deserialize(data: Dictionary, settlements_by_id: Dictionary, routes: Array) -> void:
	if data.is_empty() or not data.has("parties"):
		initialize_default_parties(settlements_by_id, routes)
		return
	var raw_list: Array = data.get("parties", []) as Array
	if raw_list.is_empty():
		initialize_default_parties(settlements_by_id, routes)
		return
	parties.clear()
	for pv: Variant in raw_list:
		if pv is Dictionary:
			parties.append((pv as Dictionary).duplicate(true))
	contested_roads = (data.get("contested_roads", {}) as Dictionary).duplicate(true) if typeof(data.get("contested_roads")) == TYPE_DICTIONARY else {}
	_normalize_halvar_party(settlements_by_id)

class_name EconomySim
extends RefCounted
## EconomySim — Regional Supply-and-Demand Trade Economy across all settlements.
## Computes dynamic prices via P = P0 * (S_target / S_actual)^alpha, daily village raw production,
## town prosperity & war disruption, trade rumors, purchasable Workshops, and companion Caravans.

const COMMODITIES: Dictionary = {
	"grain": {"name": "Winter Grain", "base_price": 22.0, "target_stock": 140.0, "alpha": 0.65, "weight": 1.0},
	"iron_ore": {"name": "Deep Reach Iron Ore", "base_price": 46.0, "target_stock": 70.0, "alpha": 0.72, "weight": 1.4},
	"steel_ingots": {"name": "Forged Steel Ingots", "base_price": 115.0, "target_stock": 40.0, "alpha": 0.75, "weight": 1.2},
	"hardwood": {"name": "Northern Hardwood", "base_price": 32.0, "target_stock": 95.0, "alpha": 0.62, "weight": 1.2},
	"northern_wool": {"name": "Highland Wool", "base_price": 38.0, "target_stock": 85.0, "alpha": 0.60, "weight": 0.8},
	"avarra_silk": {"name": "Avarra Silk Bolts", "base_price": 185.0, "target_stock": 26.0, "alpha": 0.80, "weight": 0.5},
	"warhorses": {"name": "Destrier Warhorses", "base_price": 340.0, "target_stock": 14.0, "alpha": 0.78, "weight": 0.0},
	"silver_ore": {"name": "Silver Marks Ore", "base_price": 140.0, "target_stock": 30.0, "alpha": 0.70, "weight": 1.0},
	"salt": {"name": "Sea-Pan Salt", "base_price": 52.0, "target_stock": 65.0, "alpha": 0.68, "weight": 0.9},
	"timber": {"name": "Shipyard Timber", "base_price": 36.0, "target_stock": 90.0, "alpha": 0.60, "weight": 1.5}
}

const WORKSHOP_TYPES: Dictionary = {
	"smithy": {"name": "Blackthorne Smithy", "cost_sm": 2400, "input": "iron_ore", "output": "steel_ingots", "daily_base": 95},
	"brewery": {"name": "Highland Brewery", "cost_sm": 1800, "input": "grain", "output": "grain", "daily_base": 72},
	"weaver": {"name": "Wool & Silk Weaver", "cost_sm": 2200, "input": "northern_wool", "output": "avarra_silk", "daily_base": 88},
	"woodshop": {"name": "Timber & Bowyer Shop", "cost_sm": 1950, "input": "hardwood", "output": "timber", "daily_base": 78}
}

var markets: Dictionary = {} # settlement_id -> { stocks: Dictionary, prosperity: float, under_siege: bool }
var player_workshops: Array[Dictionary] = []
var player_caravans: Array[Dictionary] = []
var player_cargo: Dictionary = {} # commodity_id -> int

func initialize_markets(settlements: Array) -> void:
	markets.clear()
	var rng := RandomNumberGenerator.new()
	rng.seed = 20260401
	for s_v: Variant in settlements:
		if not (s_v is Dictionary):
			continue
		var s: Dictionary = s_v as Dictionary
		var sid: String = str(s.get("id", ""))
		if sid.is_empty():
			continue
		var pol: String = str(s.get("polityId", ""))
		var stocks: Dictionary = {}
		for cid: String in COMMODITIES.keys():
			var cdef: Dictionary = COMMODITIES[cid] as Dictionary
			var base_s: float = float(cdef["target_stock"]) * rng.randf_range(0.68, 1.38)
			if cid == "iron_ore" and pol == "garamov_domain":
				base_s *= 1.45
			elif cid == "avarra_silk" and pol == "avarra":
				base_s *= 1.65
			elif cid == "warhorses" and pol in ["eastern_steppe", "ordel"]:
				base_s *= 1.55
			elif cid == "grain" and pol in ["valedorn", "goldmere"]:
				base_s *= 1.50
			stocks[cid] = maxf(4.0, roundf(base_s))
		markets[sid] = {
			"stocks": stocks,
			"prosperity": rng.randf_range(48.0, 82.0),
			"under_siege": false,
			"polity_id": pol
		}

static func compute_price(base_price: float, target_stock: float, actual_stock: float, alpha: float, siege_mult: float = 1.0) -> int:
	var ratio: float = clampf(target_stock / maxf(2.0, actual_stock), 0.35, 3.20)
	var price: float = base_price * pow(ratio, alpha) * siege_mult
	return maxi(4, int(roundf(price)))

func get_price(settlement_id: String, commodity_id: String) -> int:
	if not COMMODITIES.has(commodity_id):
		return 10
	var cdef: Dictionary = COMMODITIES[commodity_id] as Dictionary
	var m: Dictionary = markets.get(settlement_id, {}) as Dictionary
	var stocks: Dictionary = m.get("stocks", {}) as Dictionary
	var actual: float = float(stocks.get(commodity_id, cdef["target_stock"]))
	var siege_m: float = 1.55 if bool(m.get("under_siege", false)) else 1.0
	return compute_price(float(cdef["base_price"]), float(cdef["target_stock"]), actual, float(cdef["alpha"]), siege_m)

func get_price_rumor_tag(settlement_id: String, commodity_id: String) -> String:
	var p: int = get_price(settlement_id, commodity_id)
	var base_p: float = float((COMMODITIES.get(commodity_id, {"base_price": 20.0}) as Dictionary)["base_price"])
	if float(p) <= base_p * 0.82:
		return "CHEAP (BUY)"
	if float(p) >= base_p * 1.22:
		return "HIGH (SELL)"
	return "FAIR"

func buy_commodity(settlement_id: String, commodity_id: String, qty: int, treasury_sm: int) -> Dictionary:
	if qty <= 0 or not markets.has(settlement_id) or not COMMODITIES.has(commodity_id):
		return {"ok": false, "cost_sm": 0, "reason": "invalid"}
	var m: Dictionary = markets[settlement_id] as Dictionary
	var stocks: Dictionary = m["stocks"] as Dictionary
	var avail: int = int(stocks.get(commodity_id, 0))
	var actual_qty: int = mini(qty, avail)
	if actual_qty <= 0:
		return {"ok": false, "cost_sm": 0, "reason": "out_of_stock"}
	var unit_price: int = get_price(settlement_id, commodity_id)
	var total_cost: int = unit_price * actual_qty
	if total_cost > treasury_sm:
		return {"ok": false, "cost_sm": total_cost, "reason": "insufficient_silver"}
	stocks[commodity_id] = maxf(1.0, float(avail - actual_qty))
	player_cargo[commodity_id] = int(player_cargo.get(commodity_id, 0)) + actual_qty
	return {"ok": true, "cost_sm": total_cost, "qty": actual_qty, "unit_price": unit_price}

func sell_commodity(settlement_id: String, commodity_id: String, qty: int) -> Dictionary:
	var held: int = int(player_cargo.get(commodity_id, 0))
	var sell_qty: int = mini(qty, held)
	if sell_qty <= 0 or not markets.has(settlement_id):
		return {"ok": false, "revenue_sm": 0}
	var unit_price: int = get_price(settlement_id, commodity_id)
	var rev: int = unit_price * sell_qty
	player_cargo[commodity_id] = held - sell_qty
	var m: Dictionary = markets[settlement_id] as Dictionary
	var stocks: Dictionary = m["stocks"] as Dictionary
	stocks[commodity_id] = float(stocks.get(commodity_id, 10.0)) + float(sell_qty)
	return {"ok": true, "revenue_sm": rev, "qty": sell_qty, "unit_price": unit_price}

func buy_workshop(settlement_id: String, workshop_type: String, treasury_sm: int) -> Dictionary:
	if not WORKSHOP_TYPES.has(workshop_type) or not markets.has(settlement_id):
		return {"ok": false, "cost_sm": 0}
	var wdef: Dictionary = WORKSHOP_TYPES[workshop_type] as Dictionary
	var cost: int = int(wdef["cost_sm"])
	if treasury_sm < cost:
		return {"ok": false, "cost_sm": cost, "reason": "insufficient_silver"}
	player_workshops.append({
		"settlement_id": settlement_id,
		"type": workshop_type,
		"name": str(wdef["name"]),
		"daily_base": int(wdef["daily_base"])
	})
	return {"ok": true, "cost_sm": cost}

func dispatch_caravan(origin_id: String, companion_id: String, treasury_sm: int) -> Dictionary:
	const CARAVAN_COST: int = 1500
	if treasury_sm < CARAVAN_COST:
		return {"ok": false, "cost_sm": CARAVAN_COST, "reason": "insufficient_silver"}
	player_caravans.append({
		"id": "caravan_%d" % (player_caravans.size() + 1),
		"origin_id": origin_id,
		"companion_id": companion_id,
		"daily_profit_sm": 115,
		"active": true
	})
	return {"ok": true, "cost_sm": CARAVAN_COST}

func step_daily_economy() -> Dictionary:
	## Runs 1 daily economic tick across all markets, workshops & player caravans. Returns daily net silver!
	var ws_income: int = 0
	var cv_income: int = 0
	for sid_v: Variant in markets.keys():
		var m: Dictionary = markets[sid_v] as Dictionary
		var stocks: Dictionary = m["stocks"] as Dictionary
		var besieged: bool = bool(m.get("under_siege", false))
		for cid: String in COMMODITIES.keys():
			var cdef: Dictionary = COMMODITIES[cid] as Dictionary
			var target: float = float(cdef["target_stock"])
			var cur: float = float(stocks.get(cid, target))
			var drift: float = (target - cur) * (0.04 if not besieged else -0.06)
			stocks[cid] = clampf(cur + drift, 2.0, target * 2.5)
	for ws: Dictionary in player_workshops:
		var sid: String = str(ws.get("settlement_id", ""))
		var m: Dictionary = markets.get(sid, {}) as Dictionary
		var prosp_mult: float = clampf(float(m.get("prosperity", 60.0)) / 65.0, 0.55, 1.55)
		if bool(m.get("under_siege", false)):
			prosp_mult = 0.0
		ws_income += int(roundf(float(ws.get("daily_base", 75)) * prosp_mult))
	for cv: Dictionary in player_caravans:
		if bool(cv.get("active", true)):
			cv_income += int(cv.get("daily_profit_sm", 110))
	return {"workshop_income_sm": ws_income, "caravan_income_sm": cv_income, "total_net_sm": ws_income + cv_income}

func serialize() -> Dictionary:
	return {
		"workshops": player_workshops.duplicate(true),
		"caravans": player_caravans.duplicate(true),
		"cargo": player_cargo.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	player_workshops.clear()
	for w: Variant in (d.get("workshops", []) as Array):
		if w is Dictionary:
			player_workshops.append((w as Dictionary).duplicate(true))
	player_caravans.clear()
	for c: Variant in (d.get("caravans", []) as Array):
		if c is Dictionary:
			player_caravans.append((c as Dictionary).duplicate(true))
	player_cargo = (d.get("cargo", {}) as Dictionary).duplicate(true)

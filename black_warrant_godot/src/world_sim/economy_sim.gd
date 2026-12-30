class_name EconomySim
extends RefCounted
## EconomySim — Regional Supply-and-Demand Trade Economy across all 120 settlements.
## Computes dynamic prices via P = P0 * clamp((S_target / S_actual)^alpha, 0.35, 3.20),
## daily production & seasonal drift, autonomous AI caravans completing physical trade runs,
## purchasable Workshops, and full bit-equivalent markets serialization.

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

var markets: Dictionary = {} # settlement_id -> { stocks: Dictionary, prosperity: float, under_siege: bool, polity_id: String }
var player_workshops: Array[Dictionary] = []
var player_caravans: Array[Dictionary] = []
var ai_caravans: Array[Dictionary] = []
var player_cargo: Dictionary = {} # commodity_id -> int
var completed_caravan_runs: int = 0
var _sim_day: int = 1

func initialize_markets(settlements: Array) -> void:
	markets.clear()
	ai_caravans.clear()
	completed_caravan_runs = 0
	_sim_day = 1
	var rng := RandomNumberGenerator.new()
	rng.seed = 20260401
	var sids: Array[String] = []
	for s_v: Variant in settlements:
		if not (s_v is Dictionary):
			continue
		var s: Dictionary = s_v as Dictionary
		var sid: String = str(s.get("id", ""))
		if sid.is_empty():
			continue
		sids.append(sid)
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
			"prosperity": snappedf(rng.randf_range(48.0, 82.0), 0.1),
			"under_siege": false,
			"polity_id": pol
		}
	_spawn_ai_caravans(sids)

func _spawn_ai_caravans(sids: Array[String]) -> void:
	ai_caravans.clear()
	if sids.size() < 2:
		return
	var comm_keys: Array[String] = []
	for ck: Variant in COMMODITIES.keys():
		comm_keys.append(str(ck))
	var count: int = mini(14, sids.size() / 2)
	for i: int in range(count):
		var origin_idx: int = (i * 5) % sids.size()
		var dest_idx: int = (origin_idx + 3 + (i % 7)) % sids.size()
		if dest_idx == origin_idx:
			dest_idx = (origin_idx + 1) % sids.size()
		ai_caravans.append({
			"id": "ai_cv_%02d" % (i + 1),
			"origin_id": sids[origin_idx],
			"dest_id": sids[dest_idx],
			"commodity_id": comm_keys[i % comm_keys.size()],
			"qty": 6 + (i % 5),
			"days_left": 2 + (i % 5),
			"route_days": 5 + (i % 4),
			"total_profit_sm": 0,
			"runs": 0
		})

static func compute_price(base_price: float, target_stock: float, actual_stock: float, alpha: float, siege_mult: float = 1.0) -> int:
	if is_nan(base_price) or is_inf(base_price) or is_nan(actual_stock) or is_inf(actual_stock):
		return maxi(4, int(roundf(maxf(4.0, base_price))))
	var ratio: float = clampf(target_stock / maxf(2.0, actual_stock), 0.35, 3.20)
	var price: float = base_price * pow(ratio, alpha) * siege_mult
	var lo: int = maxi(4, int(floorf(base_price * 0.35)))
	var hi: int = int(ceilf(base_price * 3.20 * maxf(1.0, siege_mult)))
	return clampi(int(roundf(price)), lo, hi)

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

func find_best_trade_destination(origin_id: String, commodity_id: String) -> Dictionary:
	var buy_p: int = get_price(origin_id, commodity_id)
	var best_sid: String = ""
	var best_price: int = buy_p
	for sid_v: Variant in markets.keys():
		var sid: String = str(sid_v)
		if sid == origin_id:
			continue
		var p: int = get_price(sid, commodity_id)
		if p > best_price:
			best_price = p
			best_sid = sid
	return {"settlement_id": best_sid, "sell_price": best_price, "margin_sm": best_price - buy_p}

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
	var trade: Dictionary = find_best_trade_destination(origin_id, "iron_ore")
	var dest_id: String = str(trade.get("settlement_id", ""))
	if dest_id.is_empty():
		dest_id = origin_id
	player_caravans.append({
		"id": "caravan_%d" % (player_caravans.size() + 1),
		"origin_id": origin_id,
		"dest_id": dest_id,
		"commodity_id": "iron_ore",
		"companion_id": companion_id,
		"daily_profit_sm": maxi(75, 95 + int(trade.get("margin_sm", 12)) * 2),
		"days_left": 5,
		"active": true
	})
	return {"ok": true, "cost_sm": CARAVAN_COST}

func record_caravan_delivery(origin_id: String, dest_id: String, commodity_id: String = "grain", qty: int = 6) -> int:
	if not COMMODITIES.has(commodity_id):
		commodity_id = "grain"
	var buy_p: int = get_price(origin_id, commodity_id)
	var sell_p: int = get_price(dest_id, commodity_id)
	var margin: int = maxi(8, sell_p - buy_p)
	if markets.has(origin_id):
		var os: Dictionary = (markets[origin_id] as Dictionary)["stocks"] as Dictionary
		os[commodity_id] = maxf(3.0, float(os.get(commodity_id, 40.0)) - float(qty) * 0.45)
	if markets.has(dest_id):
		var ds: Dictionary = (markets[dest_id] as Dictionary)["stocks"] as Dictionary
		var t_s: float = float((COMMODITIES[commodity_id] as Dictionary)["target_stock"])
		ds[commodity_id] = clampf(float(ds.get(commodity_id, 40.0)) + float(qty) * 0.45, 2.0, t_s * 2.5)
	completed_caravan_runs += 1
	return margin * qty

func step_daily_economy(is_winter: bool = false) -> Dictionary:
	_sim_day += 1
	var ws_income: int = 0
	var cv_income: int = 0
	var sids: Array[String] = []
	for sid_v: Variant in markets.keys():
		var sid: String = str(sid_v)
		sids.append(sid)
		var m: Dictionary = markets[sid] as Dictionary
		var stocks: Dictionary = m["stocks"] as Dictionary
		var besieged: bool = bool(m.get("under_siege", false))
		var seed_h: int = sid.hash() & 0xFF
		var season_wave: float = sin(float(_sim_day) * 0.085 + float(seed_h) * 0.13)
		for cid: String in COMMODITIES.keys():
			var cdef: Dictionary = COMMODITIES[cid] as Dictionary
			var target: float = float(cdef["target_stock"])
			var cur: float = float(stocks.get(cid, target))
			if is_nan(cur) or is_inf(cur):
				cur = target
			var consumption_bias: float = 0.0
			if cid == "grain":
				consumption_bias = -2.2 if is_winter else 0.9
			elif cid == "northern_wool" and is_winter:
				consumption_bias = -1.1
			var drift: float = (target - cur) * (0.035 if not besieged else -0.05) + season_wave * (target * 0.025) + consumption_bias
			stocks[cid] = snappedf(clampf(cur + drift, 2.0, target * 2.5), 0.1)
		var prosp: float = float(m.get("prosperity", 60.0))
		if is_nan(prosp) or is_inf(prosp):
			prosp = 60.0
		var prosp_drift: float = -0.35 if besieged else (0.05 * cos(float(_sim_day) * 0.04 + float(seed_h)))
		m["prosperity"] = snappedf(clampf(prosp + prosp_drift, 15.0, 100.0), 0.1)

	if ai_caravans.is_empty() and sids.size() >= 2:
		_spawn_ai_caravans(sids)

	var ai_runs_today: int = 0
	for i: int in range(ai_caravans.size()):
		var acv: Dictionary = ai_caravans[i]
		var dl: int = int(acv.get("days_left", 3)) - 1
		if dl <= 0:
			var orig: String = str(acv.get("origin_id", ""))
			var dest: String = str(acv.get("dest_id", ""))
			var comm: String = str(acv.get("commodity_id", "grain"))
			var qty: int = int(acv.get("qty", 6))
			var profit: int = record_caravan_delivery(orig, dest, comm, qty)
			acv["total_profit_sm"] = int(acv.get("total_profit_sm", 0)) + profit
			acv["runs"] = int(acv.get("runs", 0)) + 1
			acv["origin_id"] = dest
			acv["dest_id"] = orig
			acv["days_left"] = maxi(3, int(acv.get("route_days", 5)))
			ai_runs_today += 1
		else:
			acv["days_left"] = dl
		ai_caravans[i] = acv

	for ws: Dictionary in player_workshops:
		var sid: String = str(ws.get("settlement_id", ""))
		var m: Dictionary = markets.get(sid, {}) as Dictionary
		var prosp_mult: float = clampf(float(m.get("prosperity", 60.0)) / 65.0, 0.55, 1.55)
		if bool(m.get("under_siege", false)):
			prosp_mult = 0.0
		ws_income += int(roundf(float(ws.get("daily_base", 75)) * prosp_mult))

	for cv: Dictionary in player_caravans:
		if not bool(cv.get("active", true)):
			continue
		var dl_p: int = int(cv.get("days_left", 5)) - 1
		if dl_p <= 0:
			var profit_p: int = record_caravan_delivery(str(cv.get("origin_id", "")), str(cv.get("dest_id", "")), str(cv.get("commodity_id", "iron_ore")), 8)
			cv_income += maxi(int(cv.get("daily_profit_sm", 115)), profit_p)
			var tmp_o: String = str(cv.get("origin_id", ""))
			cv["origin_id"] = str(cv.get("dest_id", tmp_o))
			cv["dest_id"] = tmp_o
			cv["days_left"] = 5
		else:
			cv["days_left"] = dl_p
			cv_income += int(roundf(float(cv.get("daily_profit_sm", 115)) * 0.45))

	return {
		"workshop_income_sm": ws_income,
		"caravan_income_sm": cv_income,
		"ai_caravan_runs_today": ai_runs_today,
		"completed_caravan_runs": completed_caravan_runs,
		"total_net_sm": ws_income + cv_income
	}

func serialize() -> Dictionary:
	return {
		"sim_day": _sim_day,
		"completed_caravan_runs": completed_caravan_runs,
		"markets": markets.duplicate(true),
		"ai_caravans": ai_caravans.duplicate(true),
		"workshops": player_workshops.duplicate(true),
		"caravans": player_caravans.duplicate(true),
		"cargo": player_cargo.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	_sim_day = int(d.get("sim_day", 1))
	completed_caravan_runs = int(d.get("completed_caravan_runs", 0))
	if typeof(d.get("markets")) == TYPE_DICTIONARY and not (d["markets"] as Dictionary).is_empty():
		markets = (d["markets"] as Dictionary).duplicate(true)
	ai_caravans.clear()
	for ac: Variant in (d.get("ai_caravans", []) as Array):
		if ac is Dictionary:
			ai_caravans.append((ac as Dictionary).duplicate(true))
	player_workshops.clear()
	for w: Variant in (d.get("workshops", []) as Array):
		if w is Dictionary:
			player_workshops.append((w as Dictionary).duplicate(true))
	player_caravans.clear()
	for c: Variant in (d.get("caravans", []) as Array):
		if c is Dictionary:
			player_caravans.append((c as Dictionary).duplicate(true))
	player_cargo = (d.get("cargo", {}) as Dictionary).duplicate(true)

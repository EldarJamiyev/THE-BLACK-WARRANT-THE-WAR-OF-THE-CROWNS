class_name SupplyLogisticsSim
extends RefCounted
## SupplyLogisticsSim — Physical supply wagons, winter granary stress, pass attrition,
## raider line interception, and Deep Reach 5-stratum mineral/reserve integration.
## Strictly deterministic, Day-1 compliant, and Save-compatible via serialize()/deserialize().

const BASE_BLACKTHORNE_RESERVE_T: int = 1900
const WAGON_DEFAULT_CARGO_T: int = 65
const WAGON_SPEED_DAYS_PER_HOP: int = 1
const WINTER_DEMAND_MULT: float = 1.55
const SNOWSTORM_ATTRITION_BASE: float = 0.035

var active_wagons: Array[Dictionary] = []
var next_wagon_id: int = 1
var granary_reserve_t: int = BASE_BLACKTHORNE_RESERVE_T
var cumulative_delivered_t: int = 0
var cumulative_intercepted_t: int = 0
var winter_storm_active: bool = false
var last_daily_report: Dictionary = {}
var _history_days: int = 0

func reset_canonical(initial_grain_t: int = BASE_BLACKTHORNE_RESERVE_T) -> void:
	active_wagons.clear()
	next_wagon_id = 1
	granary_reserve_t = maxi(0, initial_grain_t)
	cumulative_delivered_t = 0
	cumulative_intercepted_t = 0
	winter_storm_active = false
	last_daily_report = {}
	_history_days = 0

func dispatch_supply_wagon(origin_id: String, target_id: String, cargo_tonnes: int = WAGON_DEFAULT_CARGO_T, hops: int = 2, escorted: bool = true) -> Dictionary:
	var tonnes: int = clampi(cargo_tonnes, 5, 250)
	if granary_reserve_t < tonnes:
		return {"ok": false, "reason": "insufficient_granary_reserve", "available_t": granary_reserve_t}
	granary_reserve_t -= tonnes
	var wid: String = "wagon_%04d" % next_wagon_id
	next_wagon_id += 1
	var w_rec: Dictionary = {
		"id": wid,
		"origin_id": origin_id,
		"target_id": target_id,
		"cargo_t": tonnes,
		"days_remaining": maxi(1, hops * WAGON_SPEED_DAYS_PER_HOP),
		"escorted": escorted,
		"status": "en_route",
		"risk_pct": 0.08 if escorted else 0.24
	}
	active_wagons.append(w_rec)
	return {"ok": true, "wagon": w_rec.duplicate(true)}

func intercept_wagon(wagon_id: String, raider_name: String = "Frontier Raiders") -> Dictionary:
	for i: int in range(active_wagons.size()):
		var w: Dictionary = active_wagons[i]
		if str(w.get("id", "")) == wagon_id and str(w.get("status", "")) == "en_route":
			var lost_t: int = int(w.get("cargo_t", 0))
			w["status"] = "intercepted"
			w["cargo_t"] = 0
			cumulative_intercepted_t += lost_t
			return {"ok": true, "wagon_id": wagon_id, "lost_t": lost_t, "raider": raider_name}
	return {"ok": false, "reason": "wagon_not_en_route"}

func compute_deep_reach_daily_yield(survey_pct: Array) -> Dictionary:
	var avg_pct: float = 0.0
	var count: int = 0
	for v: Variant in survey_pct:
		avg_pct += clampf(float(v), 0.0, 100.0)
		count += 1
	if count > 0:
		avg_pct /= float(count)
	var silver_yield_sm: int = int(roundf(18.0 + avg_pct * 0.42))
	var grain_preservation_t: int = int(roundf(avg_pct * 0.06))
	return {
		"avg_survey_pct": snappedf(avg_pct, 0.1),
		"daily_silver_sm": silver_yield_sm,
		"preserved_grain_t": grain_preservation_t,
		"surface_entrances": 0
	}

func step_daily_logistics(
	campaign_day: int,
	season: String,
	army_strength: int,
	deep_reach_survey_pct: Array,
	readiness_pct: int = 90
) -> Dictionary:
	_history_days += 1
	var is_winter: bool = season.to_lower().contains("winter")
	var is_deep_winter: bool = season.to_lower().contains("deep winter") or season.to_lower().contains("blackfrost")
	winter_storm_active = is_deep_winter and ((campaign_day % 7 == 0) or (campaign_day % 11 == 0))

	var delivered_today: int = 0
	var intercepted_today: int = 0
	var still_active: Array[Dictionary] = []

	for w: Dictionary in active_wagons:
		if str(w.get("status", "")) != "en_route":
			continue
		var risk: float = float(w.get("risk_pct", 0.10))
		if winter_storm_active:
			risk += 0.08
		if readiness_pct < 65:
			risk += 0.06
		var det_roll: float = float((campaign_day * 37 + int(str(w.get("id", "0")).substr(6).to_int()) * 17) % 100) / 100.0
		if not bool(w.get("escorted", true)) and det_roll < risk * 0.55:
			var lost_t: int = int(w.get("cargo_t", 0))
			cumulative_intercepted_t += lost_t
			intercepted_today += lost_t
			continue
		w["days_remaining"] = int(w.get("days_remaining", 1)) - 1
		if int(w["days_remaining"]) <= 0:
			var amt: int = int(w.get("cargo_t", 0))
			cumulative_delivered_t += amt
			delivered_today += amt
		else:
			still_active.append(w)
	active_wagons = still_active

	var dr: Dictionary = compute_deep_reach_daily_yield(deep_reach_survey_pct)
	var preserved_t: int = int(dr["preserved_grain_t"])
	var base_demand_t: float = maxf(2.0, float(maxi(0, army_strength)) * 0.045)
	var demand_mult: float = WINTER_DEMAND_MULT if is_winter else 1.0
	if winter_storm_active:
		demand_mult *= 1.30
	var total_demand_t: int = maxi(1, int(roundf(base_demand_t * demand_mult)))
	granary_reserve_t = maxi(0, granary_reserve_t + preserved_t - total_demand_t)

	var pass_attrition_pct: float = 0.0
	if is_winter:
		pass_attrition_pct = SNOWSTORM_ATTRITION_BASE * (1.8 if winter_storm_active else 0.65)
		pass_attrition_pct *= maxf(0.35, 1.0 - float(clampi(readiness_pct, 0, 100)) * 0.006)
	var starved: bool = granary_reserve_t <= 0
	var troop_attrition: int = 0
	if starved:
		troop_attrition = maxi(2, int(roundf(float(maxi(1, army_strength)) * 0.04)))
	elif pass_attrition_pct > 0.0:
		troop_attrition = int(roundf(float(maxi(0, army_strength)) * pass_attrition_pct * 0.25))

	var stress_label: String = "CRITICAL" if starved else ("STORM" if winter_storm_active else ("STRAINED" if granary_reserve_t < 450 else "STABLE"))
	last_daily_report = {
		"day": campaign_day,
		"is_winter": is_winter,
		"storm_active": winter_storm_active,
		"granary_reserve_t": granary_reserve_t,
		"demand_t": total_demand_t,
		"delivered_t": delivered_today,
		"intercepted_t": intercepted_today,
		"troop_attrition": troop_attrition,
		"deep_reach": dr,
		"stress_label": stress_label,
		"active_wagons": active_wagons.size()
	}
	return last_daily_report.duplicate(true)

func get_granary_days_remaining(army_strength: int, is_winter: bool) -> float:
	var daily_t: float = maxf(1.0, float(maxi(20, army_strength)) * 0.045 * (WINTER_DEMAND_MULT if is_winter else 1.0))
	return snappedf(float(granary_reserve_t) / daily_t, 0.1)

func serialize() -> Dictionary:
	var wagons_copy: Array = []
	for w: Dictionary in active_wagons:
		wagons_copy.append(w.duplicate(true))
	return {
		"active_wagons": wagons_copy,
		"next_wagon_id": next_wagon_id,
		"granary_reserve_t": granary_reserve_t,
		"cumulative_delivered_t": cumulative_delivered_t,
		"cumulative_intercepted_t": cumulative_intercepted_t,
		"winter_storm_active": winter_storm_active,
		"history_days": _history_days
	}

func deserialize(data: Dictionary) -> void:
	active_wagons.clear()
	for wv: Variant in (data.get("active_wagons", []) as Array):
		if wv is Dictionary:
			active_wagons.append((wv as Dictionary).duplicate(true))
	next_wagon_id = maxi(1, int(data.get("next_wagon_id", 1)))
	granary_reserve_t = maxi(0, int(data.get("granary_reserve_t", BASE_BLACKTHORNE_RESERVE_T)))
	cumulative_delivered_t = maxi(0, int(data.get("cumulative_delivered_t", 0)))
	cumulative_intercepted_t = maxi(0, int(data.get("cumulative_intercepted_t", 0)))
	winter_storm_active = bool(data.get("winter_storm_active", false))
	_history_days = maxi(0, int(data.get("history_days", 0)))

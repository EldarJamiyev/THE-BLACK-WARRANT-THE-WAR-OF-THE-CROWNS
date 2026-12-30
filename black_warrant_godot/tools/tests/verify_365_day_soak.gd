extends SceneTree
## res://tools/tests/verify_365_day_soak.gd — Wave 0 Dual-Start 365-Day Headless Campaign Soak Gate.
## Ticks CampaignState headless for 365 consecutive days across BOTH Dual-Start modes:
##   1. Canonical Day-1 Chronicle (Grand Duke Eldar Garamov)
##   2. Unlanded Tier-0 Founder Sandbox
##
## Asserts per mode:
##   - Zero NaNs / infinities in treasury, prices, populations/prosperity, morale
##   - >= 10 autonomous AI wars / sieges / peace treaties over 365 days
##   - Settlement prices fluctuate within [0.35x, 3.2x] base price without hyperinflation or zero-collapse
##   - AI caravans complete >= 100 profitable trade runs
##   - Characters age +1 year cleanly
##   - SAVE_VERSION == 7 save -> reload produces bit-equivalent SHA-256 ledger checksums
##
## Usage:
##   godot --headless --path black_warrant_godot --script res://tools/tests/verify_365_day_soak.gd [-- --json <out_path>]

const SOAK_DAYS: int = 365
const MIN_AI_CONFLICT_EVENTS: int = 10
const MIN_CARAVAN_TRADE_RUNS: int = 100

var _checks: Array[Dictionary] = []
var _json_out_path: String = ""


func _init() -> void:
	var uargs: PackedStringArray = OS.get_cmdline_user_args()
	for i: int in range(uargs.size()):
		if uargs[i] == "--json" and i + 1 < uargs.size():
			_json_out_path = uargs[i + 1]
	call_deferred("_run_all")


func _record(mode: String, check_id: String, passed: bool, detail: String, metrics: Dictionary = {}) -> void:
	_checks.append({
		"mode": mode,
		"id": check_id,
		"status": "PASS" if passed else "FAIL",
		"pass": passed,
		"detail": detail,
		"metrics": metrics
	})


func _run_all() -> void:
	await process_frame
	await physics_frame

	await _soak_mode(CampaignOriginPresets.MODE_CANONICAL, "garam")
	await _soak_mode(CampaignOriginPresets.MODE_UNLANDED, "garam")

	var pass_cnt: int = 0
	var fail_cnt: int = 0
	for c: Dictionary in _checks:
		if bool(c.get("pass", false)):
			pass_cnt += 1
		else:
			fail_cnt += 1

	var report: Dictionary = {
		"tool": "verify_365_day_soak.gd",
		"soak_days": SOAK_DAYS,
		"total_checks": _checks.size(),
		"passed": pass_cnt,
		"failed": fail_cnt,
		"all_pass": fail_cnt == 0,
		"checks": _checks
	}
	var json_str: String = JSON.stringify(report, "  ")
	if not _json_out_path.is_empty():
		var f: FileAccess = FileAccess.open(_json_out_path, FileAccess.WRITE)
		if f != null:
			f.store_string(json_str)
			f.close()

	print("SOAK_365_JSON_BEGIN")
	print(json_str)
	print("SOAK_365_JSON_END")
	quit(0 if fail_cnt == 0 else 1)


func _sha256_dict(d: Dictionary) -> String:
	var canonical: String = JSON.stringify(d, "", true)
	var hc := HashingContext.new()
	hc.start(HashingContext.HASH_SHA256)
	hc.update(canonical.to_utf8_buffer())
	return hc.finish().hex_encode()


func _is_bad_num(v: float) -> bool:
	return is_nan(v) or is_inf(v)


func _soak_mode(mode_id: String, culture_id: String) -> void:
	var camp: Node = root.get_node_or_null("CampaignState")
	var vault_node: Node = root.get_node_or_null("Vault")
	if camp == null or vault_node == null:
		_record(mode_id, "autoloads", false, "Missing CampaignState or Vault")
		return

	if not camp.has_method("start_new_campaign_mode"):
		_record(mode_id, "dual_start_supported", false, "CampaignState missing start_new_campaign_mode()")
		return

	camp.set("campaign_day", 1)
	camp.set("hour_of_day", 6)
	camp.set("speed", 0)
	var chron_arr: Array = camp.get("chronicle") as Array
	chron_arr.clear()
	camp.call("start_new_campaign_mode", mode_id, culture_id)

	var ksim: Object = camp.get("kingdom_sim") as Object
	var econ: Object = camp.get("economy_sim") as Object
	var dyn: Object = camp.get("dynasty_mgr") as Object
	var pmgr: Object = camp.get("party_manager") as Object

	# Verify mode initialization fidelity (Unlanded must start Tier 0, Canonical Tier 5)
	var expected_tier: int = 0 if mode_id == CampaignOriginPresets.MODE_UNLANDED else 5
	var actual_tier: int = int(ksim.get("clan_tier")) if ksim != null else -1
	_record(mode_id, "mode_init_tier", actual_tier == expected_tier,
		"clan_tier=%d (expected %d), treasury=%d" % [actual_tier, expected_tier, int(camp.get("treasury_sm"))],
		{"clan_tier": actual_tier, "expected_tier": expected_tier})

	var age_start: int = int(dyn.get("clan_head_age")) if dyn != null else -1
	var chron_start_len: int = (camp.get("chronicle") as Array).size()

	var nan_inf_count: int = 0
	var price_oob_count: int = 0
	var price_changed_samples: int = 0
	var initial_sample_prices: Dictionary = {}

	if econ != null:
		var mk0: Dictionary = econ.get("markets") as Dictionary
		var sample_i: int = 0
		for sid_v: Variant in mk0.keys():
			var sid: String = str(sid_v)
			initial_sample_prices[sid] = int(econ.call("get_price", sid, "grain"))
			sample_i += 1
			if sample_i >= 20:
				break

	# Tick 365 consecutive days using real CampaignState daily simulation
	for day_idx: int in range(SOAK_DAYS):
		if pmgr != null:
			pmgr.call("step_parties", 24.0, bool(camp.get("is_winter")), int(camp.get("campaign_day")), vault_node.get("settlements_by_id"))
		camp.set("campaign_day", int(camp.get("campaign_day")) + 1)
		camp.call("_on_new_day")

		# Validate numeric finiteness every day
		if _is_bad_num(float(camp.get("treasury_sm"))) or _is_bad_num(float(camp.get("winter_grain_t"))) or _is_bad_num(float(camp.get("party_morale"))):
			nan_inf_count += 1

		# Sample markets every 15 days + final day for price bounds & finiteness
		if econ != null and ((day_idx % 15 == 0) or day_idx == SOAK_DAYS - 1):
			var mk: Dictionary = econ.get("markets") as Dictionary
			for sid_v: Variant in mk.keys():
				var sid: String = str(sid_v)
				var mrec: Dictionary = mk[sid] as Dictionary
				if _is_bad_num(float(mrec.get("prosperity", 50.0))):
					nan_inf_count += 1
				var siege_mult: float = 1.55 if bool(mrec.get("under_siege", false)) else 1.0
				for cid: String in EconomySim.COMMODITIES.keys():
					var cdef: Dictionary = EconomySim.COMMODITIES[cid] as Dictionary
					var base_p: float = float(cdef["base_price"])
					var p_now: int = int(econ.call("get_price", sid, cid))
					if _is_bad_num(float(p_now)) or p_now <= 0:
						nan_inf_count += 1
					var lo_bound: int = maxi(4, int(floorf(base_p * 0.35)))
					var hi_bound: int = int(ceilf(base_p * 3.20 * siege_mult)) + 1
					if p_now < lo_bound or p_now > hi_bound:
						price_oob_count += 1

	# Check price movement on sampled settlements
	if econ != null:
		for sid_v: Variant in initial_sample_prices.keys():
			var sid: String = str(sid_v)
			var p_end: int = int(econ.call("get_price", sid, "grain"))
			if p_end != int(initial_sample_prices[sid]):
				price_changed_samples += 1

	# (1) Zero NaNs / infinities
	_record(mode_id, "zero_nan_inf", nan_inf_count == 0,
		"nan_inf_violations=%d over %d days" % [nan_inf_count, SOAK_DAYS],
		{"nan_inf_count": nan_inf_count})

	# (2) >= 10 autonomous AI wars / sieges / peace treaties
	var chron_end: Array = camp.get("chronicle") as Array
	var ai_war_events: int = 0
	for ci: int in range(chron_start_len, chron_end.size()):
		var line: String = str(chron_end[ci]).to_lower()
		if (
			line.contains("declared war")
			or line.contains("besieged")
			or line.contains("siege of")
			or line.contains("peace treaty")
			or line.contains("signed peace")
			or line.contains("armistice")
			or line.contains("raided")
			or line.contains("skirmish")
		):
			ai_war_events += 1
	# Also check if strategy_engine exposes an explicit autonomous_war_events counter
	var strat: Object = camp.get("strategy_engine") as Object
	if strat != null:
		for p: Dictionary in strat.get_property_list():
			var pn: String = str(p.get("name", ""))
			if pn == "autonomous_war_events" or pn == "war_siege_peace_count":
				ai_war_events = maxi(ai_war_events, int(strat.get(pn)))
	_record(mode_id, "ai_wars_sieges_peace_ge_10", ai_war_events >= MIN_AI_CONFLICT_EVENTS,
		"ai_conflict_events=%d (need >= %d)" % [ai_war_events, MIN_AI_CONFLICT_EVENTS],
		{"ai_conflict_events": ai_war_events})

	# (3) Settlement prices fluctuate within [0.35x, 3.2x] base price without freeze/collapse/hyperinflation
	var prices_ok: bool = price_oob_count == 0 and price_changed_samples > 0
	_record(mode_id, "economy_price_bounds_and_flux", prices_ok,
		"oob_prices=%d, fluctuating_samples=%d/%d" % [price_oob_count, price_changed_samples, initial_sample_prices.size()],
		{"price_oob_count": price_oob_count, "fluctuating_samples": price_changed_samples})

	# (4) AI caravans complete >= 100 profitable trade runs
	var caravan_runs: int = 0
	if econ != null:
		for p: Dictionary in econ.get_property_list():
			var pn: String = str(p.get("name", ""))
			if pn == "completed_caravan_runs" or pn == "ai_caravan_trade_runs":
				caravan_runs = maxi(caravan_runs, int(econ.get(pn)))
	if pmgr != null:
		for p: Dictionary in pmgr.get_property_list():
			var pn: String = str(p.get("name", ""))
			if pn == "completed_caravan_runs" or pn == "caravan_trade_runs":
				caravan_runs = maxi(caravan_runs, int(pmgr.get(pn)))
	_record(mode_id, "ai_caravans_ge_100_runs", caravan_runs >= MIN_CARAVAN_TRADE_RUNS,
		"completed_profitable_caravan_runs=%d (need >= %d)" % [caravan_runs, MIN_CARAVAN_TRADE_RUNS],
		{"caravan_runs": caravan_runs})

	# (5) Characters age +1 year cleanly after 365 days
	var age_end: int = int(dyn.get("clan_head_age")) if dyn != null else -1
	var age_delta: int = age_end - age_start
	_record(mode_id, "characters_age_plus_1_year", age_start > 0 and age_delta == 1,
		"clan_head_age %d -> %d (delta=%d, expected +1)" % [age_start, age_end, age_delta],
		{"age_start": age_start, "age_end": age_end, "age_delta": age_delta})

	# (6) SAVE_VERSION=7 save -> reload bit-equivalent ledger checksums (including economy markets!)
	var save_ver: int = int(camp.get("SAVE_VERSION"))
	var snap_before: Dictionary = camp.call("serialize_state") as Dictionary
	var markets_before: Dictionary = (econ.get("markets") as Dictionary).duplicate(true) if econ != null else {}
	var sha_before: String = _sha256_dict(snap_before)
	var sha_mk_before: String = _sha256_dict(markets_before)

	# Mutate live state before reload to prove deserialize restores everything cleanly
	camp.set("treasury_sm", 1)
	if econ != null:
		(econ.get("markets") as Dictionary).clear()
	var loaded_ok: bool = bool(camp.call("deserialize_state", snap_before))
	var snap_after: Dictionary = camp.call("serialize_state") as Dictionary
	var markets_after: Dictionary = (econ.get("markets") as Dictionary).duplicate(true) if econ != null else {}
	var sha_after: String = _sha256_dict(snap_after)
	var sha_mk_after: String = _sha256_dict(markets_after)

	var save_v7_ok: bool = (save_ver == 7) and loaded_ok and (sha_before == sha_after) and (sha_mk_before == sha_mk_after)
	_record(mode_id, "save_v7_bit_equivalent_checksum", save_v7_ok,
		"SAVE_VERSION=%d (need 7), state_sha_eq=%s, markets_sha_eq=%s" % [save_ver, str(sha_before == sha_after), str(sha_mk_before == sha_mk_after)],
		{
			"save_version": save_ver,
			"state_sha_eq": sha_before == sha_after,
			"markets_sha_eq": sha_mk_before == sha_mk_after,
			"sha_before": sha_before.substr(0, 16),
			"sha_after": sha_after.substr(0, 16)
		})

	# (7) Wave 9b Supply Logistics & Winter Granary Stress
	var logi_cls: GDScript = load("res://src/world_sim/supply_logistics_sim.gd") as GDScript
	if logi_cls != null:
		var logi: RefCounted = logi_cls.new() as RefCounted
		logi.call("reset_canonical", 1900)
		var disp: Dictionary = logi.call("dispatch_supply_wagon", "blackthorne_keep", "frostgate", 80, 2, true) as Dictionary
		var w_rep: Dictionary = {}
		var logi_nan: int = 0
		for d_i: int in range(30):
			w_rep = logi.call("step_daily_logistics", 18 + d_i, "Deep Winter (Blackfrost)", int(camp.get("black_banner_active")), camp.get("deep_reach_survey_pct"), int(camp.get("watch_station_readiness"))) as Dictionary
			if _is_bad_num(float(w_rep.get("granary_reserve_t", 0.0))) or _is_bad_num(float(w_rep.get("demand_t", 0.0))):
				logi_nan += 1
		var logi_snap: Dictionary = logi.call("serialize") as Dictionary
		var logi_ok: bool = bool(disp.get("ok", false)) and logi_nan == 0 and int(logi.get("cumulative_delivered_t")) >= 80 and logi_snap.has("granary_reserve_t")
		_record(mode_id, "supply_logistics_winter_stress", logi_ok,
			"wagon_ok=%s, delivered_t=%d, reserve_t=%d, nan=%d" % [str(disp.get("ok", false)), int(logi.get("cumulative_delivered_t")), int(w_rep.get("granary_reserve_t", -1)), logi_nan],
			{"delivered_t": int(logi.get("cumulative_delivered_t")), "reserve_t": int(w_rep.get("granary_reserve_t", -1)), "nan_count": logi_nan})
	await process_frame

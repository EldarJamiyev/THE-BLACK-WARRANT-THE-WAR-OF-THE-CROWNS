extends RefCounted
## Playtest probe for Wave 12A+12B Grand Strategy live state mutation.
## Ready to wire into verify_runtime_playtest.gd in Wave 12D.

const ModStackScr := preload("res://src/sim_kernel/modifier_stack.gd")
const TriggerScr := preload("res://src/sim_kernel/trigger_effect_engine.gd")
const BusScr := preload("res://src/sim_kernel/on_action_bus.gd")
const ClockScr := preload("res://src/sim_kernel/simulation_clock.gd")
const TitlesScr := preload("res://src/grand_sim/title_hierarchy_sim.gd")
const SuccScr := preload("res://src/grand_sim/succession_sim.gd")
const CharsScr := preload("res://src/grand_sim/character_sim.gd")
const IntrigueScr := preload("res://src/grand_sim/intrigue_hooks_sim.gd")
const SchemesScr := preload("res://src/grand_sim/schemes_sim.gd")
const PoliticsScr := preload("res://src/grand_sim/realm_politics_sim.gd")
const LifestylesScr := preload("res://src/grand_sim/lifestyles_dynasty_sim.gd")

static func _load_json(path: String) -> Dictionary:
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		return {}
	var txt: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(txt)
	return parsed as Dictionary if parsed is Dictionary else {}

static func _rec(check_name: String, ok: bool, detail: String) -> Dictionary:
	return {"name": check_name, "ok": ok, "detail": detail}

static func run_checks(_cs: Node) -> Array[Dictionary]:
	var results: Array[Dictionary] = []

	# 1. SimKernel: ModifierStack / TriggerEffectEngine / OnActionBus / SimulationClock
	var ms: RefCounted = ModStackScr.new()
	ms.call("add_modifier", "eldar_garamov", "martial", "probe_drill", 2.0, false, 5)
	var m_val: float = float(ms.call("evaluate", "eldar_garamov", "martial", 10.0))
	var te: RefCounted = TriggerScr.new()
	var scope: Dictionary = {"traits": ["brave"], "stress": 0}
	var t_ok: bool = bool(te.call("evaluate_trigger", {"has_trait": "brave"}, scope))
	te.call("execute_effects", [{"type": "add_stress", "value": 15}], scope)
	var bus: RefCounted = BusScr.new()
	bus.set("trigger_engine", te)
	var evs_core: Array = _load_json("res://data/grand_sim/events_core.json").get("events", [])
	bus.call("load_event_catalog", evs_core)
	var clk: RefCounted = ClockScr.new()
	clk.call("set_speed", 3)
	var step_days: int = int(clk.call("step_frame", 1.0))
	var k_ok: bool = is_equal_approx(m_val, 12.0) and t_ok and int(scope["stress"]) == 15 and int(bus.call("get_loaded_event_count")) >= 24 and step_days >= 1
	results.append(_rec("wave12_sim_kernel", k_ok, "mod=%.1f stress=%d events=%d days=%d" % [m_val, int(scope["stress"]), int(bus.call("get_loaded_event_count")), step_days]))

	# 2. TitleHierarchySim: grant/revoke
	var locs_raw: Variant = JSON.parse_string(FileAccess.open("res://data/locations.json", FileAccess.READ).get_as_text())
	var settlements: Array = locs_raw if locs_raw is Array else (locs_raw as Dictionary).get("settlements", [])
	var seen: Dictionary = {}
	var polities: Array = []
	for s_v: Variant in settlements:
		var pid: String = str((s_v as Dictionary).get("polityId", ""))
		if not pid.is_empty() and not seen.has(pid):
			seen[pid] = true
			polities.append({"id": pid, "name": pid})
	var ts: RefCounted = TitlesScr.new()
	ts.call("initialize_from_vault", polities, settlements)
	var c0: Dictionary = ts.call("get_county", "blackthorne_keep") as Dictionary
	var h0: String = str(c0.get("holder_id", ""))
	var granted: bool = bool(ts.call("grant_title", "c_blackthorne_keep", h0, "serella_garamov"))
	var rev_res: Dictionary = ts.call("revoke_title", "c_blackthorne_keep", "serella_garamov", true) as Dictionary
	results.append(_rec("wave12_title_hierarchy", granted and bool(rev_res.get("ok", false)), "counties=%d grant=%s revoke=%s" % [settlements.size(), str(granted), str(rev_res.get("ok", false))]))

	# 3. SuccessionSim: Serella canon heir
	var ss: RefCounted = SuccScr.new()
	ss.call("set_realm_law", "garamov_domain", "partition")
	ss.call("set_gender_law", "garamov_domain", "equal")
	var children: Array = [
		{"id": "serella_garamov", "gender": "female", "age": 18, "legitimate": true},
		{"id": "darian_garamov", "gender": "male", "age": 20, "legitimate": false}
	]
	var prev: Dictionary = ss.call("get_succession_preview", "eldar_garamov", "garamov_domain", children, ["c_blackthorne_keep", "c_greybridge"]) as Dictionary
	var heir: String = str(prev.get("primary_heir", ""))
	results.append(_rec("wave12_succession_canon", heir == "serella_garamov", "primary_heir=%s" % heir))

	# 4. CharacterSim: Eldar 99/100 & stress break
	var chs: RefCounted = CharsScr.new()
	var base_raw: Variant = JSON.parse_string(FileAccess.open("res://data/characters.json", FileAccess.READ).get_as_text())
	var all_chars: Array = (base_raw if base_raw is Array else (base_raw as Dictionary).get("characters", [])).duplicate()
	all_chars.append_array(_load_json("res://data/northern_archipelago.json").get("characters", []))
	chs.call("initialize_from_vault", all_chars, _load_json("res://data/grand_sim/traits.json").get("traits", []))
	var eldar_m: int = int(chs.call("get_skill", "eldar_garamov", "martial"))
	var sb: Dictionary = chs.call("add_stress", "eldar_garamov", 120, "playtest") as Dictionary
	results.append(_rec("wave12_character_sim", int(chs.call("get_character_count")) == 148 and eldar_m >= 15 and int(sb.get("stress", 0)) >= 100, "chars=%d eldar_martial=%d stress=%d" % [int(chs.call("get_character_count")), eldar_m, int(sb.get("stress", 0))]))

	# 5. IntrigueHooksSim: epistemic secret isolation
	var ih: RefCounted = IntrigueScr.new()
	var sec_id: String = str(ih.call("add_secret", "darian_garamov", "embezzlement", "probe", 1))
	var iso_ok: bool = (ih.call("get_known_secrets", "serella_garamov") as Array).is_empty() and bool(ih.call("discover_secret", "eldar_garamov", sec_id))
	results.append(_rec("wave12_intrigue_epistemic", iso_ok, "isolated=%s" % str(iso_ok)))

	# 6. SchemesSim: agent progress
	var sc: RefCounted = SchemesScr.new()
	sc.call("load_scheme_defs", _load_json("res://data/grand_sim/schemes.json").get("schemes", []))
	var sch: Dictionary = sc.call("start_scheme", "sway", "eldar_garamov", "serella_garamov", 1) as Dictionary
	var sch_id: String = str(sch.get("scheme_id", ""))
	var ag_ok: bool = bool(sc.call("add_agent", sch_id, "edran_thalen", "accomplice", 15, false))
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 9
	var _step: Array = sc.call("step_monthly", 30, rng) as Array
	results.append(_rec("wave12_schemes_agent", ag_ok and not sch_id.is_empty(), "scheme=%s agent=%s" % [sch_id, str(ag_ok)]))

	# 7. RealmPoliticsSim: faction ultimatum
	var rp: RefCounted = PoliticsScr.new()
	rp.call("join_faction", "garamov_domain", "claimant", "rebel_probe", 950, "darian_garamov")
	var ult: bool = false
	for _i: int in range(18):
		var fevs: Array = rp.call("step_monthly", "garamov_domain", 1000) as Array
		for fv: Variant in fevs:
			if str((fv as Dictionary).get("event", "")) == "faction_ultimatum":
				ult = true
				break
		if ult:
			break
	results.append(_rec("wave12_faction_ultimatum", ult, "ultimatum_fired=%s" % str(ult)))

	# 8. LifestylesDynastySim: perk + legacy unlock
	var ld: RefCounted = LifestylesScr.new()
	ld.call("load_catalogs", _load_json("res://data/grand_sim/lifestyles.json"), _load_json("res://data/grand_sim/dynasty_legacies.json"))
	ld.call("add_lifestyle_xp", "eldar_garamov", "diplomacy", 1200)
	var pk: Dictionary = ld.call("unlock_perk", "eldar_garamov", "diplomacy_statecraft_1") as Dictionary
	var lg: Dictionary = ld.call("unlock_legacy", "garamov", "blood", 1000) as Dictionary
	results.append(_rec("wave12_lifestyles_legacies", bool(pk.get("ok", false)) and bool(lg.get("ok", false)), "perk=%s legacy=%s" % [str(pk.get("ok", false)), str(lg.get("ok", false))]))

	return results

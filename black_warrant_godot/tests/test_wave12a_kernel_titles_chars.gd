extends GutTest
## Wave 12A Declarative Data Catalogs, Sim Kernel, Title Hierarchy, Succession, Character & Perf Suite.

const P_MOD_STACK: String = "res://src/sim_kernel/modifier_stack.gd"
const P_TRIGGER: String = "res://src/sim_kernel/trigger_effect_engine.gd"
const P_BUS: String = "res://src/sim_kernel/on_action_bus.gd"
const P_CLOCK: String = "res://src/sim_kernel/simulation_clock.gd"
const P_TITLES: String = "res://src/grand_sim/title_hierarchy_sim.gd"
const P_SUCC: String = "res://src/grand_sim/succession_sim.gd"
const P_CHARS: String = "res://src/grand_sim/character_sim.gd"
const P_GSE: String = "res://src/core/grand_strategy_engine.gd"
const P_SAVE: String = "res://src/core/campaign_modules/save_codec_v7.gd"

const J_TRAITS: String = "res://data/grand_sim/traits.json"
const J_BUILDINGS: String = "res://data/grand_sim/buildings.json"
const J_LAWS: String = "res://data/grand_sim/succession_laws.json"
const J_EVENTS: String = "res://data/grand_sim/events_core.json"

var _listener_hits: int = 0
var _custom_effect_hits: int = 0

func _load_json(path: String) -> Dictionary:
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		return {}
	var txt: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(txt)
	return parsed as Dictionary if parsed is Dictionary else {}

func _load_script_instance(path: String) -> RefCounted:
	assert_true(ResourceLoader.exists(path), "Missing required script: %s" % path)
	if not ResourceLoader.exists(path):
		return null
	var scr: GDScript = load(path) as GDScript
	assert_not_null(scr, "Failed to load script: %s" % path)
	return scr.new() as RefCounted if scr != null else null

func _load_vault_polities_and_settlements() -> Dictionary:
	var locs_raw: Variant = JSON.parse_string(FileAccess.open("res://data/locations.json", FileAccess.READ).get_as_text())
	var settlements: Array = locs_raw if locs_raw is Array else (locs_raw as Dictionary).get("settlements", [])
	var atlas: Dictionary = _load_json("res://data/civilization_atlas.json")
	var polities: Array = atlas.get("polities", [])
	if polities.is_empty():
		var seen: Dictionary = {}
		for s_v: Variant in settlements:
			var s: Dictionary = s_v as Dictionary
			var pid: String = str(s.get("polityId", ""))
			if not pid.is_empty() and not seen.has(pid):
				seen[pid] = true
				polities.append({"id": pid, "name": pid})
	return {"polities": polities, "settlements": settlements}

func _load_all_runtime_chars() -> Array:
	var out: Array = []
	var base_raw: Variant = JSON.parse_string(FileAccess.open("res://data/characters.json", FileAccess.READ).get_as_text())
	var base_arr: Array = base_raw if base_raw is Array else (base_raw as Dictionary).get("characters", [])
	out.append_array(base_arr)
	var na: Dictionary = _load_json("res://data/northern_archipelago.json")
	var na_chars: Array = na.get("characters", [])
	out.append_array(na_chars)
	return out

func _on_bus_listener(_pulse: String, _scope: Dictionary) -> void:
	_listener_hits += 1

func _on_custom_effect(_eff: Dictionary, _scope: Dictionary) -> void:
	_custom_effect_hits += 1

func test_json_catalogs_validity_and_canon() -> void:
	var traits_doc: Dictionary = _load_json(J_TRAITS)
	var traits: Array = traits_doc.get("traits", [])
	assert_eq(traits.size(), 90, "Expected 90 total traits")
	var cat_counts: Dictionary = {}
	for t_v: Variant in traits:
		var cat: String = str((t_v as Dictionary).get("category", ""))
		cat_counts[cat] = int(cat_counts.get(cat, 0)) + 1
	assert_eq(int(cat_counts.get("personality", 0)), 28)
	assert_eq(int(cat_counts.get("education", 0)), 20)
	assert_eq(int(cat_counts.get("congenital", 0)), 10)
	assert_eq(int(cat_counts.get("commander", 0)), 10)
	assert_eq(int(cat_counts.get("health", 0)), 10)
	assert_eq(int(cat_counts.get("coping", 0)), 6)
	assert_eq(int(cat_counts.get("fame", 0)), 6)

	var b_doc: Dictionary = _load_json(J_BUILDINGS)
	var htypes: Dictionary = b_doc.get("holding_types", {})
	for ht: String in ["castle", "city", "sanctuary", "frontier_watch"]:
		assert_true(htypes.has(ht), "Missing holding type: %s" % ht)
		assert_eq(((htypes[ht] as Dictionary).get("tiers", []) as Array).size(), 4)
	var monuments: Array = b_doc.get("special_monuments", [])
	assert_eq(monuments.size(), 6, "Expected 6 special monuments")
	var vs: Dictionary = _load_vault_polities_and_settlements()
	var valid_ids: Dictionary = {}
	for s_v: Variant in (vs["settlements"] as Array):
		valid_ids[str((s_v as Dictionary).get("id", ""))] = true
	for m_v: Variant in monuments:
		var sid: String = str((m_v as Dictionary).get("settlement_id", ""))
		assert_true(valid_ids.has(sid), "Monument mapped to non-canonical settlement_id: %s" % sid)

	var l_doc: Dictionary = _load_json(J_LAWS)
	assert_eq((l_doc.get("realm_laws", []) as Array).size(), 6)
	assert_eq((l_doc.get("gender_laws", []) as Array).size(), 3)
	assert_eq((l_doc.get("elective_laws", []) as Array).size(), 4)
	var canon: Dictionary = l_doc.get("canon_rules", {})
	assert_eq(str(canon.get("day_one_primary_heir", "")), "serella_garamov")
	assert_eq(int(canon.get("high_throne_elector_threshold", 0)), 4)

	var e_doc: Dictionary = _load_json(J_EVENTS)
	var events: Array = e_doc.get("events", [])
	assert_true(events.size() >= 24, "Expected >= 24 core events")
	var pulses_seen: Dictionary = {}
	for ev_v: Variant in events:
		pulses_seen[str((ev_v as Dictionary).get("pulse", ""))] = true
	for req_p: String in ["on_daily", "on_monthly", "on_yearly", "on_stress_break", "on_birth", "on_coming_of_age", "on_succession", "on_title_gain"]:
		assert_true(pulses_seen.has(req_p), "Missing events for pulse: %s" % req_p)

func test_modifier_stack_lifecycle_and_roundtrip() -> void:
	var ms: RefCounted = _load_script_instance(P_MOD_STACK)
	if ms == null:
		return
	ms.call("add_modifier", "eldar_garamov", "martial", "keep_drill", 3.0, false, 10)
	ms.call("add_modifier", "eldar_garamov", "martial", "winter_aura", 0.1, true, -1)
	var val: float = float(ms.call("evaluate", "eldar_garamov", "martial", 10.0))
	assert_true(val > 13.0, "Expected flat + mult modifier to exceed 13.0")
	var breakdown: Array = ms.call("get_breakdown", "eldar_garamov", "martial") as Array
	assert_eq(breakdown.size(), 2)
	var saved: Dictionary = ms.call("serialize") as Dictionary
	var expired: int = int(ms.call("expire_for_day", 10))
	assert_eq(expired, 1)
	ms.call("remove_source", "eldar_garamov", "winter_aura")
	assert_almost_eq(float(ms.call("evaluate", "eldar_garamov", "martial", 10.0)), 10.0, 0.01)
	ms.call("deserialize", saved)
	assert_true(float(ms.call("evaluate", "eldar_garamov", "martial", 10.0)) > 13.0)

func test_trigger_effect_engine_and_on_action_bus() -> void:
	var te: RefCounted = _load_script_instance(P_TRIGGER)
	var bus: RefCounted = _load_script_instance(P_BUS)
	if te == null or bus == null:
		return
	_custom_effect_hits = 0
	te.call("register_handler", "custom_ping", Callable(self, "_on_custom_effect"))
	var scope: Dictionary = {"traits": ["diligent"], "stress": 120, "at_war": false, "opinion": 0, "dread": 0, "legitimacy": 1, "prestige": 0, "piety": 0, "renown": 0, "hooks": []}
	var trig: Dictionary = {"all_of": [{"has_trait": "diligent"}, {"stress_gte": 100}, {"not": {"at_war": true}}]}
	assert_true(bool(te.call("evaluate_trigger", trig, scope)))
	var fx: Array = [
		{"type": "add_stress", "value": -20}, {"type": "add_opinion", "value": 10}, {"type": "add_dread", "value": 5},
		{"type": "add_legitimacy", "value": 1}, {"type": "add_trait", "trait_id": "calm"}, {"type": "add_hook", "hook_id": "h1"},
		{"type": "add_prestige", "value": 30}, {"type": "add_piety", "value": 15}, {"type": "add_renown", "value": 10},
		{"type": "custom_ping"}
	]
	te.call("execute_effects", fx, scope)
	assert_eq(int(scope["stress"]), 100)
	assert_eq(int(scope["opinion"]), 10)
	assert_eq(int(scope["dread"]), 5)
	assert_eq(int(scope["legitimacy"]), 2)
	assert_eq(int(scope["prestige"]), 30)
	assert_eq(_custom_effect_hits, 1)

	bus.set("trigger_engine", te)
	var events: Array = _load_json(J_EVENTS).get("events", [])
	bus.call("load_event_catalog", events)
	assert_eq(int(bus.call("get_loaded_event_count")), events.size())
	_listener_hits = 0
	bus.call("register_listener", "on_stress_break", Callable(self, "_on_bus_listener"))
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 42
	var fired: Array = bus.call("fire_pulse", "on_stress_break", scope, rng) as Array
	assert_eq(_listener_hits, 1)
	assert_true(fired.size() >= 1, "Expected at least one stress break event to trigger")

func test_simulation_clock_controls_and_roundtrip() -> void:
	var clk: RefCounted = _load_script_instance(P_CLOCK)
	if clk == null:
		return
	clk.call("set_speed", 3)
	assert_eq(int(clk.call("get_speed")), 3)
	assert_false(bool(clk.call("is_paused")))
	clk.call("set_auto_pause_flag", "on_war_declared", true)
	assert_true(bool(clk.call("should_auto_pause", "on_war_declared")))
	var days: int = int(clk.call("step_frame", 1.0))
	assert_true(days >= 1, "Expected >= 1 simulated day at speed 3 for 1.0s frame")
	clk.call("toggle_pause")
	assert_true(bool(clk.call("is_paused")))
	var saved: Dictionary = clk.call("serialize") as Dictionary
	clk.call("set_speed", 1)
	clk.call("deserialize", saved)
	assert_eq(int(clk.call("get_speed")), 0)
	assert_true(bool(clk.call("is_paused")))
	clk.call("toggle_pause")
	assert_eq(int(clk.call("get_speed")), 3)

func test_title_hierarchy_and_succession_sim() -> void:
	var ts: RefCounted = _load_script_instance(P_TITLES)
	var ss: RefCounted = _load_script_instance(P_SUCC)
	if ts == null or ss == null:
		return
	var vs: Dictionary = _load_vault_polities_and_settlements()
	ts.call("initialize_from_vault", vs["polities"], vs["settlements"])
	var county: Dictionary = ts.call("get_county", "blackthorne_keep") as Dictionary
	assert_false(county.is_empty(), "Missing canonical blackthorne_keep county")
	assert_true(int(ts.call("get_domain_limit", "eldar_garamov", 14, 4)) >= 3)
	var held: Array = ts.call("get_titles_held_by", str(county.get("holder_id", ""))) as Array
	assert_true(held.size() >= 1)
	ts.call("add_claim", "darian_garamov", "county_blackthorne_keep", "unpressed")
	var granted: bool = bool(ts.call("grant_title", "county_blackthorne_keep", str(county.get("holder_id", "")), "serella_garamov"))
	assert_true(granted, "grant_title should transfer county")
	var rev_res: Dictionary = ts.call("revoke_title", "county_blackthorne_keep", "serella_garamov", true) as Dictionary
	assert_true(bool(rev_res.get("ok", true)))
	var _cr: Dictionary = ts.call("create_title", "d_custom_test", "eldar_garamov", 1000) as Dictionary
	ts.call("step_monthly", 30)
	var t_saved: Dictionary = ts.call("serialize") as Dictionary
	ts.call("deserialize", t_saved)

	assert_true(bool(ss.call("set_realm_law", "garamov_domain", "partition")))
	assert_true(bool(ss.call("set_gender_law", "garamov_domain", "equal")))
	assert_true(bool(ss.call("set_title_elective", "high_throne", "seven_elector_high_throne")))
	var children: Array = [
		{"id": "serella_garamov", "gender": "female", "age": 18, "legitimate": true},
		{"id": "darian_garamov", "gender": "male", "age": 20, "legitimate": false}
	]
	var held_sample: Array[String] = ["county_blackthorne_keep", "county_greybridge"]
	var prev_part: Dictionary = ss.call("get_succession_preview", "eldar_garamov", "garamov_domain", children, held_sample) as Dictionary
	assert_eq(str(prev_part.get("primary_heir", "")), "serella_garamov", "Serella must be Day-1 canon heir")
	assert_true(bool(ss.call("set_realm_law", "garamov_domain", "primogeniture")))
	var prev_primo: Dictionary = ss.call("get_succession_preview", "eldar_garamov", "garamov_domain", children, held_sample) as Dictionary
	assert_eq(str(prev_primo.get("primary_heir", "")), "serella_garamov")
	var vote: Dictionary = ss.call("cast_elector_vote", "high_throne", "elector_1", "eldar_garamov", true) as Dictionary
	assert_true(bool(vote.get("hook_forced", false)) or bool(vote.get("ok", true)))
	var exec_res: Dictionary = ss.call("execute_succession", "eldar_garamov", "garamov_domain", children, ts) as Dictionary
	assert_eq(str(exec_res.get("primary_heir", "")), "serella_garamov")
	var s_saved: Dictionary = ss.call("serialize") as Dictionary
	ss.call("deserialize", s_saved)

func test_character_sim_eldar_canon_stress_dread_tyranny() -> void:
	var cs: RefCounted = _load_script_instance(P_CHARS)
	if cs == null:
		return
	var chars: Array = _load_all_runtime_chars()
	var traits: Array = _load_json(J_TRAITS).get("traits", [])
	cs.call("initialize_from_vault", chars, traits)
	assert_eq(int(cs.call("get_character_count")), 148, "Expected 148 runtime characters")
	var eldar: Dictionary = cs.call("get_character", "eldar_garamov") as Dictionary
	assert_false(eldar.is_empty(), "Eldar Garamov must exist")
	var eldar_skills: Dictionary = cs.call("get_all_skills", "eldar_garamov") as Dictionary
	assert_true(eldar_skills.has("martial") and int(cs.call("get_skill", "eldar_garamov", "martial")) >= 15)
	var pvec: Dictionary = cs.call("get_personality_vector", "eldar_garamov") as Dictionary
	assert_false(pvec.is_empty())
	assert_true(bool(cs.call("add_trait", "eldar_garamov", "winter_warden")))
	assert_true(bool(cs.call("remove_trait", "eldar_garamov", "winter_warden")))
	var sb: Dictionary = cs.call("add_stress", "eldar_garamov", 120, "test_break") as Dictionary
	assert_true(bool(sb.get("mental_break", false)) or int(sb.get("stress", 0)) >= 100)
	var dread_v: int = int(cs.call("add_dread", "eldar_garamov", 65))
	assert_true(dread_v >= 65)
	var dtier: String = str(cs.call("evaluate_dread_tier", "eldar_garamov", "darian_garamov"))
	assert_false(dtier.is_empty())
	var tyr_before: int = int(cs.call("add_tyranny", "eldar_garamov", 20))
	cs.call("add_legitimacy", "eldar_garamov", 1)
	cs.call("step_monthly_decay")
	var eldar_after: Dictionary = cs.call("get_character", "eldar_garamov") as Dictionary
	assert_true(int(eldar_after.get("tyranny", tyr_before)) < tyr_before, "Tyranny must decay monthly")
	var saved: Dictionary = cs.call("serialize") as Dictionary
	cs.call("deserialize", saved)

func test_gse_parity_save_codec_and_perf_budget() -> void:
	assert_true(ResourceLoader.exists(P_GSE), "grand_strategy_engine.gd missing")
	var gse_scr: GDScript = load(P_GSE) as GDScript
	assert_not_null(gse_scr)
	var gse: RefCounted = gse_scr.new() as RefCounted
	assert_true(gse.has_method("find_route"))
	assert_true(gse.has_method("create_initial_polity_relations"))
	assert_true(gse.has_method("step_polities_daily"))
	assert_true(gse.has_method("can_negotiate_treaty"))
	assert_true(gse.has_method("apply_treaty"))
	assert_true(gse.has_method("compute_daily_treaty_yields"))
	assert_true(ResourceLoader.exists(P_SAVE), "save_codec_v7.gd missing")
	var save_txt: String = FileAccess.open(P_SAVE, FileAccess.READ).get_as_text()
	assert_true(save_txt.contains("grand_sim"), "save_codec_v7 must persist additive grand_sim block")

	var ms: RefCounted = _load_script_instance(P_MOD_STACK)
	var bus: RefCounted = _load_script_instance(P_BUS)
	var cs: RefCounted = _load_script_instance(P_CHARS)
	if ms == null or bus == null or cs == null:
		return
	var chars: Array = _load_all_runtime_chars()
	cs.call("initialize_from_vault", chars, _load_json(J_TRAITS).get("traits", []))
	var t0: int = Time.get_ticks_usec()
	for d: int in range(30):
		ms.call("expire_for_day", d)
		bus.call("fire_pulse", "on_daily", {"at_war": false})
	var avg_ms: float = float(Time.get_ticks_usec() - t0) / (30.0 * 1000.0)
	assert_true(avg_ms < 1.2, "Daily sim tick exceeded 1.2 ms/day budget: %.3f ms" % avg_ms)

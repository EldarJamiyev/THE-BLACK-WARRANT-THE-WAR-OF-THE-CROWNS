extends GutTest
## Wave 12C Culture, Faith, GrandAIBrain, War/CB, Travel/Activities, Court/Artifacts/Plagues & 3D Bridge Suite.

const CultureSimScr := preload("res://src/grand_sim/culture_sim.gd")
const FaithSimScr := preload("res://src/grand_sim/faith_sim.gd")
const BrainScr := preload("res://src/grand_sim/grand_ai_brain.gd")
const WarScr := preload("res://src/grand_sim/war_casus_belli_sim.gd")
const TravelScr := preload("res://src/grand_sim/travel_activities_sim.gd")
const CourtScr := preload("res://src/grand_sim/court_artifacts_plague_sim.gd")
const TitlesScr := preload("res://src/grand_sim/title_hierarchy_sim.gd")
const CharsScr := preload("res://src/grand_sim/character_sim.gd")
const BridgeScr := preload("res://src/grand_sim/grand_sim_3d_bridge.gd")

func _load_json(path: String) -> Dictionary:
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		return {}
	var txt: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(txt)
	return parsed as Dictionary if parsed is Dictionary else {}

func test_wave12c_json_catalogs() -> void:
	var c_doc: Dictionary = _load_json("res://data/grand_sim/cultures_traditions.json")
	assert_eq((c_doc.get("cultures", []) as Array).size(), 14)
	assert_eq((c_doc.get("innovations", []) as Array).size(), 16)
	var f_doc: Dictionary = _load_json("res://data/grand_sim/faiths_doctrines.json")
	assert_eq((f_doc.get("faiths", []) as Array).size(), 5)
	assert_eq((_load_json("res://data/grand_sim/casus_belli.json").get("casusBelli", []) as Array).size(), 11)
	assert_eq((_load_json("res://data/grand_sim/men_at_arms.json").get("units", []) as Array).size(), 6)
	assert_eq((_load_json("res://data/grand_sim/activities.json").get("activities", []) as Array).size(), 6)
	assert_eq((_load_json("res://data/grand_sim/artifacts.json").get("artifacts", []) as Array).size(), 6)
	assert_eq((_load_json("res://data/grand_sim/epidemics.json").get("epidemics", []) as Array).size(), 5)

func test_culture_sim_and_faith_sim_roundtrips() -> void:
	var cs: RefCounted = CultureSimScr.new()
	var c_doc: Dictionary = _load_json("res://data/grand_sim/cultures_traditions.json")
	cs.call("load_catalog", c_doc)
	assert_eq(int(cs.call("get_culture_count")), 14)
	assert_true(int(cs.call("get_language_penalty", "garamov_domain", "ashen")) <= 0)
	cs.call("set_cultural_head", "garamov_domain", "eldar_garamov")
	assert_true(bool(cs.call("set_fascination", "garamov_domain", "cairn_beacons")))
	var _prog: Array = cs.call("step_monthly", {"garamov_domain": 14.0}) as Array
	assert_true(float(cs.call("adjust_acceptance", "garamov_domain", "valedorn", 45.0)) >= 40.0)
	var hyb: Dictionary = cs.call("hybridize_culture", "garamov_domain", "valedorn", "black_vale", "Black-Vale") as Dictionary
	assert_true(bool(hyb.get("ok", false)))
	var div: Dictionary = cs.call("diverge_culture", "garamov_domain", "iron_north", "Iron-North", "bellicose") as Dictionary
	assert_true(bool(div.get("ok", false)))
	var cs2: RefCounted = CultureSimScr.new()
	cs2.call("deserialize", cs.call("serialize") as Dictionary)
	assert_false((cs2.call("get_culture", "black_vale") as Dictionary).is_empty())

	var fs: RefCounted = FaithSimScr.new()
	fs.call("load_catalog", _load_json("res://data/grand_sim/faiths_doctrines.json"))
	assert_eq(int(fs.call("get_faith_count")), 5)
	assert_false(str(fs.call("get_hostility_tier", "lumenhold_orthodoxy", "northern_hearth_ways")).is_empty())
	assert_true(bool(fs.call("has_crime_cause", "lumenhold_orthodoxy", "heresy")))
	assert_true(float(fs.call("adjust_fervor", "northern_hearth_ways", 10.0)) >= 0.0)
	for act: String in ["request_silver", "request_claim", "seek_indulgence", "excommunicate", "great_holy_war"]:
		var r: Dictionary = fs.call("head_of_faith_action", "lumenhold_orthodoxy", "eldar_garamov", "darian_garamov", act, 1000) as Dictionary
		assert_true(r.has("ok"))
	var ref: Dictionary = fs.call("reform_faith", "northern_hearth_ways", "reformed_hearth", "Reformed Hearth", ["winter_vow", "hearth_law", "iron_oath"], {}, 1500) as Dictionary
	assert_true(bool(ref.get("ok", false)))
	var fs2: RefCounted = FaithSimScr.new()
	fs2.call("deserialize", fs.call("serialize") as Dictionary)
	assert_false((fs2.call("get_faith", "reformed_hearth") as Dictionary).is_empty())

func test_grand_ai_brain_epistemic_and_perf() -> void:
	var brain: RefCounted = BrainScr.new()
	var state: Dictionary = {
		"personality": {"boldness": 0.7, "compassion": -0.2, "energy": 0.5, "greed": 0.4, "honor": 0.1, "rationality": 0.6, "sociability": 0.2, "vengefulness": 0.3, "zeal": 0.1},
		"dread_tier": "neutral",
		"military_ratio": 1.3,
		"claims": ["c_greybridge"],
		"known_secret_count": 2
	}
	var dec: Dictionary = brain.call("evaluate_actor", "eldar_garamov", state) as Dictionary
	assert_true(dec.has("action") and not str(dec["action"]).is_empty())
	var actors: Array = ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11", "p12", "p13"]
	for _w: int in range(3):
		var _warm: Array = brain.call("step_daily_round_robin", actors, state, 4) as Array
	var t0: int = Time.get_ticks_usec()
	for _d: int in range(30):
		var _batch: Array = brain.call("step_daily_round_robin", actors, state, 4) as Array
	var avg_ms: float = float(Time.get_ticks_usec() - t0) / (30.0 * 1000.0)
	assert_true(avg_ms < 1.2, "GrandAIBrain exceeded 1.2 ms/day budget: %.3f ms" % avg_ms)
	assert_true((brain.call("get_decision_stats") as Dictionary).size() >= 1)
	var brain2: RefCounted = BrainScr.new()
	brain2.call("deserialize", brain.call("serialize") as Dictionary)

func test_war_travel_court_and_bridge() -> void:
	var ws: RefCounted = WarScr.new()
	ws.call("load_catalogs", _load_json("res://data/grand_sim/casus_belli.json"), _load_json("res://data/grand_sim/men_at_arms.json"))
	var dw: Dictionary = ws.call("declare_war", "claim", "eldar_garamov", "darian_garamov", "c_greybridge", 10) as Dictionary
	assert_true(bool(dw.get("ok", false)))
	var wid: String = str(dw.get("war_id", ""))
	var b1: Dictionary = ws.call("record_battle", wid, "attacker", 80) as Dictionary
	assert_eq(int(b1.get("battle_score", 0)), 50, "Battle warscore must cap at +50")
	var cap: Dictionary = ws.call("capture_character", "eldar_garamov", "darian_garamov", true, wid) as Dictionary
	assert_eq(int(cap.get("warscore_bonus", 0)), 100)
	var str_res: Dictionary = ws.call("compute_army_strength", {"footmen": 2, "crossbowmen": 1}, [{"id": "eldar_garamov", "prowess": 20}], "hills") as Dictionary
	assert_true(float(str_res.get("attack", 0.0)) > 0.0)
	var pa: Dictionary = ws.call("prisoner_action", "eldar_garamov", "darian_garamov", "ransom") as Dictionary
	assert_true(bool(pa.get("ok", false)))
	var rw: Dictionary = ws.call("resolve_war", wid, "enforce_demand", 120) as Dictionary
	assert_true(bool(rw.get("ok", false)))
	var blocked: Dictionary = ws.call("declare_war", "claim", "eldar_garamov", "darian_garamov", "c_greybridge", 200) as Dictionary
	assert_false(bool(blocked.get("ok", true)), "5yr truce must block immediate re-declaration")

	var tr: RefCounted = TravelScr.new()
	tr.call("load_activities", _load_json("res://data/grand_sim/activities.json"))
	var plan: Dictionary = tr.call("plan_travel", "eldar_garamov", ["blackthorne_keep", "greybridge"], {"greybridge": 40}, 20) as Dictionary
	assert_true(bool(plan.get("ok", false)))
	var _step: Dictionary = tr.call("step_travel_day", "eldar_garamov") as Dictionary
	tr.call("assign_regent", "garamov_domain", "aliya_garamov")
	assert_true(int(tr.call("shift_regency_power", "garamov_domain", 10)) >= 10)
	var act: Dictionary = tr.call("start_activity", "feast", "eldar_garamov", "blackthorne_keep", 500) as Dictionary
	assert_true(bool(act.get("ok", false)))
	var adv: Dictionary = tr.call("advance_activity_phase", str(act.get("activity_id", ""))) as Dictionary
	assert_true(bool(adv.get("ok", false)))

	var ct: RefCounted = CourtScr.new()
	ct.call("load_catalogs", _load_json("res://data/grand_sim/artifacts.json"), _load_json("res://data/grand_sim/epidemics.json"))
	assert_eq(int(ct.call("set_amenity", "garamov_domain", "food", 3)), 3)
	assert_true(float(ct.call("get_grandeur", "garamov_domain")) > 0.0)
	assert_true(bool(ct.call("assign_court_position", "garamov_domain", "physician", "edran_thalen", 85)))
	ct.call("queue_petitioner", "garamov_domain", {"name": "Reeve Hal", "issue": "bridge_toll"})
	var pr: Dictionary = ct.call("resolve_petitioner", "garamov_domain", 0) as Dictionary
	assert_true(bool(pr.get("ok", false)))
	assert_false(str(ct.call("grant_artifact", "eldar_garamov", {"name": "Black Warrant Blade", "slot": "weapon"})).is_empty())
	assert_false(str(ct.call("start_inspiration", "eldar_garamov", "edran_thalen", "book", 200)).is_empty())
	assert_false(str(ct.call("spawn_epidemic", "frost_fever", "blackthorne_keep", 30)).is_empty())
	var _spread: Array = ct.call("step_epidemic_monthly", {"blackthorne_keep": ["greybridge"]}, {"greybridge": 0.2}) as Array
	ct.call("set_plague_measure", "garamov_domain", "isolate_capital", true)

	# GrandSim3DBridge checks (all 8 map modes + battle/keep/duel bridges)
	var ts: RefCounted = TitlesScr.new()
	var locs_raw: Variant = JSON.parse_string(FileAccess.open("res://data/locations.json", FileAccess.READ).get_as_text())
	var settlements: Array = locs_raw if locs_raw is Array else (locs_raw as Dictionary).get("settlements", [])
	ts.call("initialize_from_vault", [{"id": "garamov_domain", "name": "Garamov"}], settlements)
	for mode_id: String in BridgeScr.MAP_MODES:
		var tints: Dictionary = BridgeScr.compute_map_mode_tints(mode_id, ts, {"at_war_polities": ["garamov_domain"], "infected_counties": {"blackthorne_keep": 0.8}})
		assert_eq(tints.size(), settlements.size(), "Map mode %s must tint all settlements" % mode_id)
	var bc: Dictionary = BridgeScr.build_battle_context(ws, {"footmen": 1}, [], "plains", true)
	assert_true(bool(bc.get("sabotaged_gates", false)))
	var kc: Dictionary = BridgeScr.build_keep_court_state(ct, "garamov_domain")
	assert_true(float(kc.get("grandeur", 0.0)) > 0.0)
	var chs: RefCounted = CharsScr.new()
	var base_raw: Variant = JSON.parse_string(FileAccess.open("res://data/characters.json", FileAccess.READ).get_as_text())
	chs.call("initialize_from_vault", base_raw if base_raw is Array else (base_raw as Dictionary).get("characters", []), _load_json("res://data/grand_sim/traits.json").get("traits", []))
	var dc: Dictionary = BridgeScr.build_duel_context(chs, "eldar_garamov", "darian_garamov", "honor")
	assert_true(float(dc.get("challenger_win_chance", 0.0)) > 0.5)

extends GutTest
## Wave 12B Intrigue/Hooks, Schemes, Realm Politics, Lifestyles/Dynasty & Catalog Suite.

const IntrigueHooksSimScript := preload("res://src/grand_sim/intrigue_hooks_sim.gd")
const SchemesSimScript := preload("res://src/grand_sim/schemes_sim.gd")
const RealmPoliticsSimScript := preload("res://src/grand_sim/realm_politics_sim.gd")
const LifestylesDynastySimScript := preload("res://src/grand_sim/lifestyles_dynasty_sim.gd")

const J_SCHEMES: String = "res://data/grand_sim/schemes.json"
const J_EVENTS_INTRIGUE: String = "res://data/grand_sim/events_intrigue.json"
const J_LIFESTYLES: String = "res://data/grand_sim/lifestyles.json"
const J_LEGACIES: String = "res://data/grand_sim/dynasty_legacies.json"
const J_CONTRACTS: String = "res://data/grand_sim/vassal_contracts.json"

func _load_json(path: String) -> Dictionary:
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		return {}
	var txt: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(txt)
	return parsed as Dictionary if parsed is Dictionary else {}

func test_wave12b_json_catalogs() -> void:
	var schemes_doc: Dictionary = _load_json(J_SCHEMES)
	var schemes: Array = schemes_doc.get("schemes", [])
	assert_eq(schemes.size(), 16, "Expected 16 scheme definitions")

	var ev_doc: Dictionary = _load_json(J_EVENTS_INTRIGUE)
	var evs: Array = ev_doc.get("events", [])
	assert_true(evs.size() >= 16, "Expected >= 16 intrigue events")

	var ls_doc: Dictionary = _load_json(J_LIFESTYLES)
	var lifestyles: Array = ls_doc.get("lifestyles", [])
	assert_eq(lifestyles.size(), 5, "Expected 5 lifestyles")
	var perk_count: int = 0
	var capstone_count: int = 0
	for ls_v: Variant in lifestyles:
		var trees: Array = (ls_v as Dictionary).get("trees", [])
		for tr_v: Variant in trees:
			var tr: Dictionary = tr_v as Dictionary
			perk_count += (tr.get("perks", []) as Array).size()
			if tr.has("capstone") or str(tr.get("capstone_id", "")) != "":
				capstone_count += 1
	assert_eq(perk_count, 135, "Expected 135 unique lifestyle perks")
	assert_eq(capstone_count, 15, "Expected 15 capstone traits")

	var leg_doc: Dictionary = _load_json(J_LEGACIES)
	var tracks: Array = leg_doc.get("tracks", [])
	assert_eq(tracks.size(), 7, "Expected 7 legacy tracks")
	var rank_total: int = 0
	for tk_v: Variant in tracks:
		rank_total += ((tk_v as Dictionary).get("ranks", []) as Array).size()
	assert_eq(rank_total, 35, "Expected 35 legacy ranks")

	var vc_doc: Dictionary = _load_json(J_CONTRACTS)
	assert_eq((vc_doc.get("specialClauses", []) as Array).size(), 9, "Expected 9 special clauses")
	assert_eq((vc_doc.get("crownAuthorityTiers", []) as Array).size(), 4, "Expected 4 crown authority tiers")
	assert_eq((vc_doc.get("councilTasks", []) as Array).size(), 9, "Expected 9 council tasks")

func test_intrigue_hooks_opinion_epistemic_secrets_and_roundtrip() -> void:
	var ih: RefCounted = IntrigueHooksSimScript.new()
	ih.call("set_bond", "eldar_garamov", "serella_garamov", "friend")
	var op: Dictionary = ih.call("compute_opinion", "serella_garamov", "eldar_garamov", {
		"axes": {"trust": 20, "respect": 15, "loyalty": 10},
		"trait_synergy": 5,
		"reign_years": 6,
		"tyranny": 0,
		"same_culture": true,
		"same_faith": true
	}) as Dictionary
	assert_true(op.has("score") and op.has("breakdown"))
	assert_true((op["breakdown"] as Array).size() >= 3)
	assert_true(int(op["score"]) > 0)

	# Epistemic-safe secret isolation: only owner knows until discovered.
	var sec_id: String = str(ih.call("add_secret", "darian_garamov", "embezzlement", "Skimmed salt duties", 1))
	assert_false(sec_id.is_empty())
	assert_eq((ih.call("get_known_secrets", "darian_garamov") as Array).size(), 1)
	assert_eq((ih.call("get_known_secrets", "serella_garamov") as Array).size(), 0, "Uninformed NPC must not know secret")
	assert_true(bool(ih.call("discover_secret", "eldar_garamov", sec_id)))
	assert_eq((ih.call("get_known_secrets", "eldar_garamov") as Array).size(), 1)
	assert_eq((ih.call("get_known_secrets", "serella_garamov") as Array).size(), 0, "Third party still must not know secret")

	# Weak & strong hooks grant, check, consume.
	var hk_weak: String = str(ih.call("grant_hook", "eldar_garamov", "darian_garamov", "favor", false, 30))
	assert_false(hk_weak.is_empty())
	assert_true(bool(ih.call("has_hook", "eldar_garamov", "darian_garamov", false, 10)))
	assert_false(bool(ih.call("has_hook", "eldar_garamov", "darian_garamov", true, 10)))
	var hk_strong: String = str(ih.call("grant_hook", "eldar_garamov", "darian_garamov", "blackmail", true, -1))
	assert_false(hk_strong.is_empty())
	assert_true(bool(ih.call("has_hook", "eldar_garamov", "darian_garamov", true, 10)))
	var consumed_strong: Dictionary = ih.call("consume_hook", "eldar_garamov", "darian_garamov", true, 10) as Dictionary
	assert_true(bool(consumed_strong.get("ok", false)))
	assert_true(bool((consumed_strong.get("hook", {}) as Dictionary).get("reusable", false)), "Strong hooks remain reusable")
	var consumed_weak: Dictionary = ih.call("consume_hook", "eldar_garamov", "darian_garamov", false, 10) as Dictionary
	assert_true(bool(consumed_weak.get("ok", false)))
	assert_true(bool(ih.call("has_hook", "eldar_garamov", "darian_garamov", true, 10)))

	var saved: Dictionary = ih.call("serialize") as Dictionary
	var ih2: RefCounted = IntrigueHooksSimScript.new()
	ih2.call("deserialize", saved)
	assert_eq((ih2.call("get_known_secrets", "eldar_garamov") as Array).size(), 1)
	assert_eq((ih2.call("get_known_secrets", "serella_garamov") as Array).size(), 0)
	assert_true(bool(ih2.call("has_hook", "eldar_garamov", "darian_garamov", false, 10)))

func test_schemes_sim_agents_countermeasures_and_roundtrip() -> void:
	var ss: RefCounted = SchemesSimScript.new()
	var defs: Array = _load_json(J_SCHEMES).get("schemes", [])
	ss.call("load_scheme_defs", defs)
	assert_eq(defs.size(), 16)

	var hostile: Dictionary = ss.call("start_scheme", "murder", "darian_garamov", "eldar_garamov", 1) as Dictionary
	var personal: Dictionary = ss.call("start_scheme", "sway", "eldar_garamov", "serella_garamov", 1) as Dictionary
	var political: Dictionary = ss.call("start_scheme", "influence_elector", "eldar_garamov", "korvin_varga", 1) as Dictionary
	var sid_h: String = str(hostile.get("scheme_id", ""))
	var sid_p: String = str(personal.get("scheme_id", ""))
	assert_false(sid_h.is_empty())
	assert_false(sid_p.is_empty())
	assert_false(str(political.get("scheme_id", "")).is_empty())

	# Recruit up to 5 agents including hook-forced.
	for i: int in range(5):
		var via_hook: bool = (i == 0)
		assert_true(bool(ss.call("add_agent", sid_h, "agent_%d" % i, "accomplice", 12, via_hook)))
	assert_false(bool(ss.call("add_agent", sid_h, "agent_overflow", "accomplice", 12, false)), "Should cap at 5 agents")

	ss.call("set_countermeasure", "eldar_garamov", "double_guards")
	assert_eq(str(ss.call("get_countermeasure", "eldar_garamov")), "double_guards")

	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 77
	var events_out: Array = []
	for m: int in range(1, 14):
		var res: Array = ss.call("step_monthly", m * 30, rng) as Array
		events_out.append_array(res)
	assert_true(events_out.size() >= 1, "Expected scheme progression or resolution events")

	var active_before_cancel: Array = ss.call("get_active_schemes", "") as Array
	if not active_before_cancel.is_empty():
		var first_id: String = str((active_before_cancel[0] as Dictionary).get("id", ""))
		assert_true(bool(ss.call("cancel_scheme", first_id)))

	var saved: Dictionary = ss.call("serialize") as Dictionary
	var ss2: RefCounted = SchemesSimScript.new()
	ss2.call("load_scheme_defs", defs)
	ss2.call("deserialize", saved)
	assert_eq(str(ss2.call("get_countermeasure", "eldar_garamov")), "double_guards")

func test_realm_politics_authority_contracts_council_factions() -> void:
	var rp: RefCounted = RealmPoliticsSimScript.new()
	var ca_res: Dictionary = rp.call("set_crown_authority", "garamov_domain", 3) as Dictionary
	assert_true(bool(ca_res.get("ok", false)))
	assert_eq(int(rp.call("get_crown_authority", "garamov_domain")), 3)

	# First edit free for ruler, second edit without hook incurs tyranny penalty.
	var vc1: Dictionary = rp.call("set_vassal_contract", "korvin_varga", 3, 2, ["march", "coinage_rights"], false, "eldar_garamov") as Dictionary
	assert_true(bool(vc1.get("ok", false)))
	assert_eq(int(vc1.get("tyranny_delta", 0)), 0)
	var vc2: Dictionary = rp.call("set_vassal_contract", "korvin_varga", 4, 3, ["march"], false, "eldar_garamov") as Dictionary
	assert_true(bool(vc2.get("ok", false)))
	assert_true(int(vc2.get("tyranny_delta", 0)) > 0, "Re-editing contract without hook must incur tyranny")
	var vc3: Dictionary = rp.call("set_vassal_contract", "korvin_varga", 2, 2, ["scutage"], true, "eldar_garamov") as Dictionary
	assert_eq(int(vc3.get("tyranny_delta", 0)), 0, "Hook-forced contract edit must incur zero tyranny")

	# 6 council seats + tasks + -40 powerful vassal penalty.
	assert_true(bool(rp.call("assign_councilor", "garamov_domain", "chancellor", "edran_thalen")))
	assert_true(bool(rp.call("assign_councilor", "garamov_domain", "marshal", "korvin_varga")))
	assert_true(bool(rp.call("set_council_task", "garamov_domain", "chancellor", "integrate_title", "d_northern_march")))
	assert_true(bool(rp.call("set_council_task", "garamov_domain", "marshal", "increase_control", "blackthorne_keep")))
	var pens: Dictionary = rp.call("get_powerful_vassal_penalties", "garamov_domain", ["korvin_varga", "darian_garamov"]) as Dictionary
	assert_eq(int(pens.get("korvin_varga", 0)), 0)
	assert_eq(int(pens.get("darian_garamov", 0)), -40)

	# 4 faction types + >= 80% power & >= 100 discontent ultimatum trigger.
	assert_false(str(rp.call("join_faction", "garamov_domain", "independence", "rebel_a", 500)).is_empty())
	assert_false(str(rp.call("join_faction", "garamov_domain", "liberty", "rebel_b", 200)).is_empty())
	assert_false(str(rp.call("join_faction", "garamov_domain", "claimant", "rebel_c", 900, "darian_garamov")).is_empty())
	assert_false(str(rp.call("join_faction", "garamov_domain", "populist", "rebel_d", 150)).is_empty())
	var triggered_ultimatum: bool = false
	for _m: int in range(18):
		var evs: Array = rp.call("step_monthly", "garamov_domain", 1000) as Array
		for ev_v: Variant in evs:
			if str((ev_v as Dictionary).get("event", "")) == "faction_ultimatum":
				triggered_ultimatum = true
				break
		if triggered_ultimatum:
			break
	assert_true(triggered_ultimatum, "Claimant faction at 90% power must fire ultimatum once discontent >= 100")

	var saved: Dictionary = rp.call("serialize") as Dictionary
	var rp2: RefCounted = RealmPoliticsSimScript.new()
	rp2.call("deserialize", saved)
	assert_eq(int(rp2.call("get_crown_authority", "garamov_domain")), 3)

func test_lifestyles_dynasty_perks_legacies_and_feuds() -> void:
	var ld: RefCounted = LifestylesDynastySimScript.new()
	ld.call("load_catalogs", _load_json(J_LIFESTYLES), _load_json(J_LEGACIES))
	assert_true(bool(ld.call("set_focus", "eldar_garamov", "diplomacy")))
	var xp_res: Dictionary = ld.call("add_lifestyle_xp", "eldar_garamov", "diplomacy", 1200) as Dictionary
	assert_true(bool(xp_res.get("ok", false)))
	assert_true(int(xp_res.get("points_gained", 0)) >= 1)

	var pk_res: Dictionary = ld.call("unlock_perk", "eldar_garamov", "diplomacy_statecraft_1") as Dictionary
	assert_true(bool(pk_res.get("ok", false)))
	assert_true((ld.call("get_unlocked_perks", "eldar_garamov") as Array).has("diplomacy_statecraft_1"))

	var leg_res: Dictionary = ld.call("unlock_legacy", "garamov", "blood", 1000) as Dictionary
	assert_true(bool(leg_res.get("ok", false)))

	var hh_res: Dictionary = ld.call("house_head_action", "eldar_garamov", "darian_garamov", "denounce") as Dictionary
	assert_true(bool(hh_res.get("ok", false)))

	var feud_id: String = str(ld.call("start_feud", "garamov", "varkhan", "border_raid"))
	assert_false(feud_id.is_empty())
	var fscore: Dictionary = ld.call("score_feud_action", feud_id, "garamov", 25) as Dictionary
	assert_true(bool(fscore.get("ok", false)))
	assert_true(bool(ld.call("resolve_feud", feud_id)))

	var saved: Dictionary = ld.call("serialize") as Dictionary
	var ld2: RefCounted = LifestylesDynastySimScript.new()
	ld2.call("load_catalogs", _load_json(J_LIFESTYLES), _load_json(J_LEGACIES))
	ld2.call("deserialize", saved)
	assert_true((ld2.call("get_unlocked_perks", "eldar_garamov") as Array).has("diplomacy_statecraft_1"))

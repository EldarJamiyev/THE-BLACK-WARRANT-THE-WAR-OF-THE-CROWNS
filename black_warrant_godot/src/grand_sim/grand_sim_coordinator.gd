class_name GrandSimCoordinator
extends RefCounted
## GrandSimCoordinator — Unified facade bootstrapping and stepping all Wave 12 grand-strategy engines.

const _ModifierStack := preload("res://src/sim_kernel/modifier_stack.gd")
const _TriggerEffectEngine := preload("res://src/sim_kernel/trigger_effect_engine.gd")
const _OnActionBus := preload("res://src/sim_kernel/on_action_bus.gd")
const _SimulationClock := preload("res://src/sim_kernel/simulation_clock.gd")

const _TitleHierarchySim := preload("res://src/grand_sim/title_hierarchy_sim.gd")
const _SuccessionSim := preload("res://src/grand_sim/succession_sim.gd")
const _CharacterSim := preload("res://src/grand_sim/character_sim.gd")
const _IntrigueHooksSim := preload("res://src/grand_sim/intrigue_hooks_sim.gd")
const _SchemesSim := preload("res://src/grand_sim/schemes_sim.gd")
const _RealmPoliticsSim := preload("res://src/grand_sim/realm_politics_sim.gd")
const _LifestylesDynastySim := preload("res://src/grand_sim/lifestyles_dynasty_sim.gd")
const _CultureSim := preload("res://src/grand_sim/culture_sim.gd")
const _FaithSim := preload("res://src/grand_sim/faith_sim.gd")
const _WarCasusBelliSim := preload("res://src/grand_sim/war_casus_belli_sim.gd")
const _TravelActivitiesSim := preload("res://src/grand_sim/travel_activities_sim.gd")
const _CourtArtifactsPlagueSim := preload("res://src/grand_sim/court_artifacts_plague_sim.gd")
const _GrandAIBrain := preload("res://src/grand_sim/grand_ai_brain.gd")
const _GrandSim3DBridge := preload("res://src/grand_sim/grand_sim_3d_bridge.gd")

const MAP_MODES: Array[String] = [
	"realms",
	"de_jure",
	"cultures",
	"faiths",
	"development",
	"control_opinion",
	"wars_diplomacy",
	"plagues_danger"
]

var modifier_stack: RefCounted = _ModifierStack.new()
var trigger_engine: RefCounted = _TriggerEffectEngine.new()
var on_action_bus: RefCounted = _OnActionBus.new()
var sim_clock: RefCounted = _SimulationClock.new()

var title_sim: RefCounted = _TitleHierarchySim.new()
var succession_sim: RefCounted = _SuccessionSim.new()
var character_sim: RefCounted = _CharacterSim.new()
var intrigue_sim: RefCounted = _IntrigueHooksSim.new()
var schemes_sim: RefCounted = _SchemesSim.new()
var politics_sim: RefCounted = _RealmPoliticsSim.new()
var lifestyles_sim: RefCounted = _LifestylesDynastySim.new()
var culture_sim: RefCounted = _CultureSim.new()
var faith_sim: RefCounted = _FaithSim.new()
var war_sim: RefCounted = _WarCasusBelliSim.new()
var travel_sim: RefCounted = _TravelActivitiesSim.new()
var court_sim: RefCounted = _CourtArtifactsPlagueSim.new()
var ai_brain: RefCounted = _GrandAIBrain.new()

var initialized: bool = false
var current_day: int = 1
var _polity_ids: Array[String] = []
var _last_alerts: Array[Dictionary] = []

func initialize_world(polities: Array, settlements: Array, characters: Array) -> void:
	on_action_bus.set("trigger_engine", trigger_engine)
	_polity_ids.clear()
	for p_v: Variant in polities:
		if typeof(p_v) == TYPE_DICTIONARY:
			var pid: String = str((p_v as Dictionary).get("id", ""))
			if not pid.is_empty():
				_polity_ids.append(pid)

	var traits_doc: Dictionary = _load_json_dict("res://data/grand_sim/traits.json")
	var traits_arr: Array = traits_doc.get("traits", []) as Array if typeof(traits_doc.get("traits")) == TYPE_ARRAY else []
	var events_core: Dictionary = _load_json_dict("res://data/grand_sim/events_core.json")
	var events_intrigue: Dictionary = _load_json_dict("res://data/grand_sim/events_intrigue.json")
	var schemes_doc: Dictionary = _load_json_dict("res://data/grand_sim/schemes.json")
	var lifestyles_doc: Dictionary = _load_json_dict("res://data/grand_sim/lifestyles.json")
	var legacies_doc: Dictionary = _load_json_dict("res://data/grand_sim/dynasty_legacies.json")
	var cultures_doc: Dictionary = _load_json_dict("res://data/grand_sim/cultures_traditions.json")
	var faiths_doc: Dictionary = _load_json_dict("res://data/grand_sim/faiths_doctrines.json")
	var cb_doc: Dictionary = _load_json_dict("res://data/grand_sim/casus_belli.json")
	var maa_doc: Dictionary = _load_json_dict("res://data/grand_sim/men_at_arms.json")
	var activities_doc: Dictionary = _load_json_dict("res://data/grand_sim/activities.json")
	var artifacts_doc: Dictionary = _load_json_dict("res://data/grand_sim/artifacts.json")
	var epidemics_doc: Dictionary = _load_json_dict("res://data/grand_sim/epidemics.json")

	on_action_bus.call("clear_catalog")
	if typeof(events_core.get("events")) == TYPE_ARRAY:
		on_action_bus.call("load_event_catalog", events_core["events"] as Array)
	if typeof(events_intrigue.get("events")) == TYPE_ARRAY:
		on_action_bus.call("load_event_catalog", events_intrigue["events"] as Array)

	title_sim.call("initialize_from_vault", polities, settlements)
	character_sim.call("initialize_from_vault", characters, traits_arr)
	if typeof(schemes_doc.get("schemes")) == TYPE_ARRAY:
		schemes_sim.call("load_scheme_defs", schemes_doc["schemes"] as Array)
	lifestyles_sim.call("load_catalogs", lifestyles_doc, legacies_doc)
	culture_sim.call("load_catalog", cultures_doc)
	faith_sim.call("load_catalog", faiths_doc)
	war_sim.call("load_catalogs", cb_doc, maa_doc)
	travel_sim.call("load_activities", activities_doc)
	court_sim.call("load_catalogs", artifacts_doc, epidemics_doc)

	# Day-1 canonical safeguards
	travel_sim.call("assign_regent", "garamov_domain", "aliya_garamov")
	politics_sim.call("set_crown_authority", "garamov_domain", 2)
	culture_sim.call("set_cultural_head", "garamov_domain", "eldar_garamov")

	current_day = 1
	initialized = true
	_last_alerts = get_situation_alerts("eldar_garamov")

func step_day(day: int) -> Dictionary:
	current_day = maxi(current_day, day)
	var expired_mods: int = int(modifier_stack.call("expire_for_day", current_day))
	intrigue_sim.call("expire_hooks", current_day)

	var travel_res: Dictionary = travel_sim.call("step_travel_day", "eldar_garamov") as Dictionary
	var ai_decisions: Array = []
	if not _polity_ids.is_empty():
		var ai_ctx: Dictionary = {
			"treasury_sm": 38500,
			"military_ratio": 1.0,
			"dread_tier": "unfazed"
		}
		ai_decisions = ai_brain.call("step_daily_round_robin", _polity_ids, ai_ctx, 4) as Array

	var scope: Dictionary = {
		"campaign_day": current_day,
		"treasury_sm": 38500,
		"at_war": false,
		"trigger_engine": trigger_engine
	}
	var daily_events: Array = on_action_bus.call("fire_pulse", "on_daily", scope) as Array
	var monthly_fired: bool = false
	var scheme_events: Array = []
	var faction_events: Array = []
	var culture_events: Array = []
	var epidemic_events: Array = []

	if current_day > 1 and (current_day - 1) % 30 == 0:
		monthly_fired = true
		title_sim.call("step_monthly", current_day)
		character_sim.call("step_monthly_decay")
		scheme_events = schemes_sim.call("step_monthly", current_day) as Array
		faction_events = politics_sim.call("step_monthly", "garamov_domain", 1000) as Array
		culture_events = culture_sim.call("step_monthly", {}) as Array
		epidemic_events = court_sim.call("step_epidemic_monthly", {}) as Array
		on_action_bus.call("fire_pulse", "on_monthly", scope)

	if current_day > 1 and (current_day - 1) % 365 == 0:
		on_action_bus.call("fire_pulse", "on_yearly", scope)

	_last_alerts = get_situation_alerts("eldar_garamov")
	return {
		"day": current_day,
		"expired_modifiers": expired_mods,
		"travel": travel_res,
		"ai_decisions": ai_decisions.size(),
		"daily_events": daily_events.size(),
		"monthly_fired": monthly_fired,
		"scheme_events": scheme_events.size(),
		"faction_events": faction_events.size(),
		"culture_events": culture_events.size(),
		"epidemic_events": epidemic_events.size(),
		"alert_count": _last_alerts.size()
	}

func get_situation_alerts(player_id: String = "eldar_garamov") -> Array[Dictionary]:
	var alerts: Array[Dictionary] = []
	var c: Dictionary = character_sim.call("get_character", player_id) as Dictionary
	var stress: int = int(c.get("stress", 0))
	if stress >= 100:
		alerts.append({ "id": "high_stress", "severity": "warn", "label": "Stress %d/300" % stress })
	var active_schemes: Array = schemes_sim.call("get_active_schemes", player_id) as Array
	if not active_schemes.is_empty():
		alerts.append({ "id": "active_schemes", "severity": "info", "label": "%d Active Scheme(s)" % active_schemes.size() })
	var held: Array = title_sim.call("get_titles_held_by", player_id) as Array
	var duchy_status: Dictionary = title_sim.call("get_duchy_limit_status", player_id) as Dictionary
	if bool(duchy_status.get("over_limit", false)):
		alerts.append({ "id": "duchy_limit", "severity": "warn", "label": "Too Many Duchies" })
	if held.is_empty():
		alerts.append({ "id": "domain_ready", "severity": "info", "label": "Crown Council Ready" })
	var grandeur: float = float(court_sim.call("get_grandeur", "garamov_domain"))
	if grandeur < 3.0:
		alerts.append({ "id": "court_grandeur", "severity": "info", "label": "Grandeur %.1f/10" % grandeur })
	return alerts

func get_map_mode_tints(mode_id: String) -> Dictionary:
	return _GrandSim3DBridge.compute_map_mode_tints(mode_id, title_sim)

func _load_json_dict(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var txt: String = FileAccess.get_file_as_string(path)
	var parsed: Variant = JSON.parse_string(txt)
	return parsed as Dictionary if typeof(parsed) == TYPE_DICTIONARY else {}

func serialize() -> Dictionary:
	return {
		"schema_rev": 1,
		"current_day": current_day,
		"initialized": initialized,
		"polity_ids": _polity_ids.duplicate(),
		"modifier_stack": modifier_stack.call("serialize"),
		"sim_clock": sim_clock.call("serialize"),
		"title_sim": title_sim.call("serialize"),
		"succession_sim": succession_sim.call("serialize"),
		"character_sim": character_sim.call("serialize"),
		"intrigue_sim": intrigue_sim.call("serialize"),
		"schemes_sim": schemes_sim.call("serialize"),
		"politics_sim": politics_sim.call("serialize"),
		"lifestyles_sim": lifestyles_sim.call("serialize"),
		"culture_sim": culture_sim.call("serialize"),
		"faith_sim": faith_sim.call("serialize"),
		"war_sim": war_sim.call("serialize"),
		"travel_sim": travel_sim.call("serialize"),
		"court_sim": court_sim.call("serialize"),
		"ai_brain": ai_brain.call("serialize")
	}

func deserialize(d: Dictionary) -> void:
	if d.is_empty():
		return
	current_day = maxi(1, int(d.get("current_day", 1)))
	initialized = bool(d.get("initialized", true))
	if typeof(d.get("polity_ids")) == TYPE_ARRAY:
		_polity_ids.clear()
		for pv: Variant in (d["polity_ids"] as Array):
			_polity_ids.append(str(pv))
	var pairs: Array = [
		["modifier_stack", modifier_stack], ["sim_clock", sim_clock],
		["title_sim", title_sim], ["succession_sim", succession_sim],
		["character_sim", character_sim], ["intrigue_sim", intrigue_sim],
		["schemes_sim", schemes_sim], ["politics_sim", politics_sim],
		["lifestyles_sim", lifestyles_sim], ["culture_sim", culture_sim],
		["faith_sim", faith_sim], ["war_sim", war_sim],
		["travel_sim", travel_sim], ["court_sim", court_sim],
		["ai_brain", ai_brain]
	]
	for pair_v: Variant in pairs:
		var pair: Array = pair_v as Array
		var key: String = str(pair[0])
		var sim: RefCounted = pair[1] as RefCounted
		if typeof(d.get(key)) == TYPE_DICTIONARY and sim != null:
			sim.call("deserialize", d[key] as Dictionary)
	_last_alerts = get_situation_alerts("eldar_garamov")

class_name GrandSim3DBridge
extends RefCounted
## Bridge connecting the 14 grand-strategy engines into live 3D battles, Keep court, duels & map modes.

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

const POLITY_PALETTE: Dictionary = {
	"garamov_domain": Color(0.28, 0.34, 0.42),
	"valedorn": Color(0.56, 0.44, 0.28),
	"garam": Color(0.45, 0.56, 0.64),
	"ashen": Color(0.48, 0.24, 0.24),
	"lumenhold": Color(0.68, 0.60, 0.36),
	"aeskar": Color(0.30, 0.48, 0.46)
}

static func build_battle_context(
	war_sim: RefCounted,
	maa_stacks: Dictionary,
	knights: Array,
	terrain: String,
	sabotaged_gates: bool = false
) -> Dictionary:
	var strength: Dictionary = {"total": 0.0, "maa_power": 0.0, "knight_power": 0.0}
	if war_sim != null and war_sim.has_method("compute_army_strength"):
		strength = war_sim.call("compute_army_strength", maa_stacks, knights, terrain) as Dictionary
	var gate_mult: float = 0.65 if sabotaged_gates else 1.0
	return {
		"terrain": terrain,
		"sabotaged_gates": sabotaged_gates,
		"defender_gate_mult": gate_mult,
		"army_strength": strength,
		"knight_count": knights.size(),
		"total_power": float(strength.get("attack", 0.0)) + float(strength.get("toughness", 0.0))
	}

static func apply_battle_result(
	war_sim: RefCounted,
	war_id: String,
	attacker_won: bool,
	killed_ratio: float
) -> Dictionary:
	var clamped_ratio: float = clampf(killed_ratio, 0.0, 1.0)
	var delta: int = maxi(5, int(round(clamped_ratio * 40.0)))
	var winner_side: String = "attacker" if attacker_won else "defender"
	if war_sim == null or not war_sim.has_method("record_battle"):
		return {"ok": false, "reason": "missing_war_sim"}
	var res: Dictionary = war_sim.call("record_battle", war_id, winner_side, delta) as Dictionary
	res["winner_side"] = winner_side
	res["applied_delta"] = delta
	return res

static func build_keep_court_state(court_sim: RefCounted, realm_id: String) -> Dictionary:
	if court_sim == null:
		return {"realm_id": realm_id, "grandeur": 0.0, "amenities": {}, "petitioner_count": 0, "positions": {}}
	var grandeur: float = float(court_sim.call("get_grandeur", realm_id)) if court_sim.has_method("get_grandeur") else 0.0
	var am_all: Variant = court_sim.get("amenities")
	var am_realm: Dictionary = (am_all as Dictionary).get(realm_id, {}) as Dictionary if am_all is Dictionary else {}
	var pet_all: Variant = court_sim.get("petitioners")
	var pet_q: Array = (pet_all as Dictionary).get(realm_id, []) as Array if pet_all is Dictionary else []
	var pos_all: Variant = court_sim.get("court_positions")
	var pos_realm: Dictionary = (pos_all as Dictionary).get(realm_id, {}) as Dictionary if pos_all is Dictionary else {}
	return {
		"realm_id": realm_id,
		"grandeur": grandeur,
		"amenities": am_realm.duplicate(true),
		"petitioner_count": pet_q.size(),
		"positions": pos_realm.duplicate(true)
	}

static func build_duel_context(
	char_sim: RefCounted,
	challenger_id: String,
	defender_id: String,
	stake: String = "honor"
) -> Dictionary:
	var c_prowess: int = 10
	var d_prowess: int = 10
	if char_sim != null and char_sim.has_method("get_skill"):
		c_prowess = int(char_sim.call("get_skill", challenger_id, "prowess"))
		d_prowess = int(char_sim.call("get_skill", defender_id, "prowess"))
	var diff: float = float(c_prowess - d_prowess)
	var win_prob: float = clampf(0.50 + diff * 0.025, 0.05, 0.95)
	return {
		"challenger_id": challenger_id,
		"defender_id": defender_id,
		"stake": stake,
		"challenger_prowess": c_prowess,
		"defender_prowess": d_prowess,
		"challenger_win_chance": win_prob
	}

static func compute_map_mode_tints(
	mode_id: String,
	title_sim: RefCounted,
	extra: Dictionary = {}
) -> Dictionary:
	var tints: Dictionary = {}
	if title_sim == null:
		return tints
	var counties_v: Variant = title_sim.get("counties")
	if not (counties_v is Dictionary):
		return tints
	var counties: Dictionary = counties_v as Dictionary
	var cultures: Dictionary = extra.get("cultures", {}) as Dictionary
	var faiths: Dictionary = extra.get("faiths", {}) as Dictionary
	var opinion_map: Dictionary = extra.get("opinions", {}) as Dictionary
	var war_realms: Array = extra.get("at_war_polities", []) as Array
	var infected: Dictionary = extra.get("infected_counties", {}) as Dictionary

	for sid_v: Variant in counties.keys():
		var sid: String = str(sid_v)
		var c: Dictionary = counties[sid_v] as Dictionary
		var pid: String = str(c.get("polity_id", ""))
		match mode_id:
			"realms":
				tints[sid] = _color_for_key(pid)
			"de_jure":
				tints[sid] = _color_for_key(str(c.get("de_jure_duchy", pid)))
			"cultures":
				tints[sid] = _color_for_key(str(cultures.get(sid, pid)))
			"faiths":
				tints[sid] = _color_for_key(str(faiths.get(sid, "northern_hearth_ways")))
			"development":
				var dev_t: float = clampf(float(c.get("development", 5.0)) / 30.0, 0.0, 1.0)
				tints[sid] = Color(0.22, 0.25, 0.30).lerp(Color(0.84, 0.68, 0.30), dev_t)
			"control_opinion":
				var ctrl: float = clampf(float(c.get("control", 100.0)) / 100.0, 0.0, 1.0)
				var op_n: float = clampf((float(opinion_map.get(sid, 0.0)) + 100.0) / 200.0, 0.0, 1.0)
				var mix_v: float = clampf(ctrl * 0.6 + op_n * 0.4, 0.0, 1.0)
				tints[sid] = Color(0.68, 0.24, 0.22).lerp(Color(0.28, 0.60, 0.36), mix_v)
			"wars_diplomacy":
				tints[sid] = Color(0.76, 0.22, 0.20) if war_realms.has(pid) else Color(0.32, 0.42, 0.50)
			"plagues_danger":
				var sev: float = clampf(float(infected.get(sid, 0.0)), 0.0, 1.0)
				tints[sid] = Color(0.36, 0.46, 0.36).lerp(Color(0.46, 0.16, 0.22), sev)
			_:
				tints[sid] = _color_for_key(pid)
	return tints

static func _color_for_key(key: String) -> Color:
	if POLITY_PALETTE.has(key):
		return POLITY_PALETTE[key] as Color
	var h: int = absi(key.hash())
	var hue: float = float(h % 360) / 360.0
	return Color.from_hsv(hue, 0.38, 0.62)

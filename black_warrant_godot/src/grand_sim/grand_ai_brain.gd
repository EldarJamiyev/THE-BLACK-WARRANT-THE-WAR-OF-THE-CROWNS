class_name GrandAIBrain
extends RefCounted
## GrandAIBrain — Staggered round-robin personality-driven Utility AI (strictly epistemic-safe).

const ACTIONS: Array[String] = [
	"declare_war",
	"start_scheme",
	"join_faction",
	"host_activity",
	"propose_marriage",
	"upgrade_holding",
	"vote_elector",
	"hold"
]

var _cursor: int = 0
var _decision_counts: Dictionary = {}
var _last_decisions: Dictionary = {}

func evaluate_actor(actor_id: String, state: Dictionary) -> Dictionary:
	if actor_id.is_empty():
		return { "actor_id": "", "action": "hold", "score": 0.0, "reason": "empty_actor" }

	var p: Dictionary = state.get("personality", {}) as Dictionary if typeof(state.get("personality")) == TYPE_DICTIONARY else {}
	var boldness: float = float(p.get("boldness", 0.0))
	var compassion: float = float(p.get("compassion", 0.0))
	var energy: float = float(p.get("energy", 0.0))
	var greed: float = float(p.get("greed", 0.0))
	var honor: float = float(p.get("honor", 0.0))
	var rationality: float = float(p.get("rationality", 0.0))
	var sociability: float = float(p.get("sociability", 0.0))
	var vengefulness: float = float(p.get("vengefulness", 0.0))
	var zeal: float = float(p.get("zeal", 0.0))

	var dread_tier: String = str(state.get("dread_tier", "unfazed"))
	var dread_mod: float = -0.35 if dread_tier == "terrified" else (-0.15 if dread_tier == "intimidated" else 0.0)
	var mil_ratio: float = float(state.get("military_ratio", 1.0))
	var has_claim: bool = bool(state.get("has_claim", false))
	var known_secrets: int = int(state.get("known_secret_count", 0))
	var stress: float = float(state.get("stress", 0.0))
	var treasury_sm: int = int(state.get("treasury_sm", 0))
	var is_elector: bool = bool(state.get("is_elector", false))
	var opinion_of_liege: float = float(state.get("opinion_of_liege", 0.0))
	var at_war: bool = bool(state.get("at_war", false))

	var scores: Dictionary = {
		"hold": 0.25,
		"declare_war": (-1.0 if at_war or not has_claim else (0.2 + boldness * 0.45 + (mil_ratio - 1.0) * 0.5 + zeal * 0.15 - compassion * 0.15 + dread_mod)),
		"start_scheme": 0.12 + float(known_secrets) * 0.22 + vengefulness * 0.30 - honor * 0.35 + greed * 0.15 + (dread_mod * 0.5),
		"join_faction": (0.10 + (-opinion_of_liege / 100.0) * 0.45 + boldness * 0.20 + dread_mod) if opinion_of_liege < -10.0 else -0.5,
		"host_activity": 0.15 + sociability * 0.35 + clampf(stress / 200.0, 0.0, 0.5) + energy * 0.10,
		"propose_marriage": 0.18 + rationality * 0.25 + sociability * 0.20 + energy * 0.10,
		"upgrade_holding": (0.20 + greed * 0.30 + rationality * 0.25 + energy * 0.15) if treasury_sm >= 400 else -0.4,
		"vote_elector": (0.45 + honor * 0.15 + rationality * 0.15) if is_elector else -1.0
	}

	var best_action: String = "hold"
	var best_score: float = float(scores["hold"])
	for act: String in ACTIONS:
		var sc: float = float(scores.get(act, -1.0))
		if sc > best_score:
			best_score = sc
			best_action = act

	var decision: Dictionary = {
		"actor_id": actor_id,
		"action": best_action,
		"score": snappedf(best_score, 0.001),
		"dread_tier": dread_tier
	}
	_decision_counts[best_action] = int(_decision_counts.get(best_action, 0)) + 1
	_last_decisions[actor_id] = decision
	return decision

func step_daily_round_robin(actor_ids: Array, state: Dictionary, batch_size: int = 4) -> Array[Dictionary]:
	var emitted: Array[Dictionary] = []
	var total: int = actor_ids.size()
	if total == 0:
		return emitted
	var count: int = mini(maxi(1, batch_size), total)
	var actors_state: Dictionary = state.get("actors", {}) as Dictionary if typeof(state.get("actors")) == TYPE_DICTIONARY else {}
	for i: int in range(count):
		var idx: int = (_cursor + i) % total
		var aid: String = str(actor_ids[idx])
		var actor_ctx: Dictionary = actors_state.get(aid, state) as Dictionary if typeof(actors_state.get(aid)) == TYPE_DICTIONARY else state
		emitted.append(evaluate_actor(aid, actor_ctx))
	_cursor = (_cursor + count) % total
	return emitted

func get_decision_stats() -> Dictionary:
	return _decision_counts.duplicate(true)

func serialize() -> Dictionary:
	return {
		"cursor": _cursor,
		"decision_counts": _decision_counts.duplicate(true),
		"last_decisions": _last_decisions.duplicate(true)
	}

func deserialize(d: Dictionary) -> void:
	_cursor = 0
	_decision_counts.clear()
	_last_decisions.clear()
	if d.is_empty():
		return
	_cursor = maxi(0, int(d.get("cursor", 0)))
	if typeof(d.get("decision_counts")) == TYPE_DICTIONARY:
		_decision_counts = (d["decision_counts"] as Dictionary).duplicate(true)
	if typeof(d.get("last_decisions")) == TYPE_DICTIONARY:
		_last_decisions = (d["last_decisions"] as Dictionary).duplicate(true)

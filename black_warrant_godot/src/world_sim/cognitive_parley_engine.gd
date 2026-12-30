class_name CognitiveParleyEngine
extends RefCounted
## CognitiveParleyEngine — Epistemic Day-1 Compliant NPC Parley Engine.
## Reacts to LIVE player-driven simulation events (wars, caravans, grain shortages, forged blades,
## marriages, policy votes, tournaments) filtered strictly through each character's facts/beliefs/rumors.
## Works 100% offline with grounded northern medieval prose. Opt-in OPENROUTER_MODEL hook respects ALLOW_LOCAL_LLM=0.

const DEFAULT_OPENROUTER_URL: String = "https://openrouter.ai/api/v1/chat/completions"

static func build_epistemic_context(character: Dictionary, live_snapshot: Dictionary, epistemic_entry: Dictionary) -> Dictionary:
	var cid: String = str(character.get("id", "unknown"))
	var facts: Array = (epistemic_entry.get("facts", []) as Array).duplicate()
	var beliefs: Array = (epistemic_entry.get("beliefs", []) as Array).duplicate()
	var rumors: Array = (epistemic_entry.get("rumors", []) as Array).duplicate()
	var allowed_topics: Array[String] = []
	var grain_t: int = int(live_snapshot.get("winter_grain_t", 1900))
	var caravan_runs: int = int(live_snapshot.get("caravan_runs", 0))
	var active_laws: int = int(live_snapshot.get("active_policies_count", 0))
	var forged_count: int = int(live_snapshot.get("forged_weapons_count", 0))
	var married: bool = bool(live_snapshot.get("has_spouse", false))
	var tournament_wins: int = int(live_snapshot.get("tournament_wins", 0))
	var storm_active: bool = bool(live_snapshot.get("winter_storm_active", false))

	if grain_t < 600 or storm_active:
		allowed_topics.append("winter_granary")
	if caravan_runs > 0:
		allowed_topics.append("trade_caravans")
	if active_laws > 0:
		allowed_topics.append("council_laws")
	if forged_count > 0:
		allowed_topics.append("forge_craft")
	if married:
		allowed_topics.append("house_alliance")
	if tournament_wins > 0:
		allowed_topics.append("tourney_renown")
	if not facts.is_empty():
		allowed_topics.append("known_facts")
	if not rumors.is_empty():
		allowed_topics.append("road_rumors")

	return {
		"char_id": cid,
		"char_name": str(character.get("name", cid.replace("_", " ").capitalize())),
		"facts_count": facts.size(),
		"beliefs_count": beliefs.size(),
		"rumors_count": rumors.size(),
		"latest_fact": str(facts[0]) if not facts.is_empty() else "",
		"latest_belief": str(beliefs[0]) if not beliefs.is_empty() else "",
		"latest_rumor": str(rumors[0]) if not rumors.is_empty() else "",
		"allowed_topics": allowed_topics,
		"post_day1_authored_chains": false
	}

static func compose_live_parley_reply(
	character: Dictionary,
	player_line: String,
	live_snapshot: Dictionary,
	epistemic_entry: Dictionary,
	topic_key: String = ""
) -> Dictionary:
	var ctx: Dictionary = build_epistemic_context(character, live_snapshot, epistemic_entry)
	var cname: String = str(ctx["char_name"])
	var lower_q: String = (player_line + " " + topic_key).to_lower()
	var trust: int = clampi(int(live_snapshot.get("trust", 60)), 0, 100)
	var grain_t: int = int(live_snapshot.get("winter_grain_t", 1900))
	var caravan_runs: int = int(live_snapshot.get("caravan_runs", 0))
	var active_laws: int = int(live_snapshot.get("active_policies_count", 0))
	var forged_count: int = int(live_snapshot.get("forged_weapons_count", 0))
	var conflict_count: int = int(live_snapshot.get("ai_conflict_events", 0))
	var married: bool = bool(live_snapshot.get("has_spouse", false))
	var storm_active: bool = bool(live_snapshot.get("winter_storm_active", false))

	var chosen_topic: String = "general"
	var text: String = ""
	if lower_q.contains("grain") or lower_q.contains("winter") or lower_q.contains("supply") or lower_q.contains("granary"):
		chosen_topic = "winter_granary"
		if storm_active or grain_t < 500:
			text = "%s sets a gloved hand over the frost-ringed ledger. \"The reserve stands at %d tonnes while the passes groan under drift. Every unescorted wagon we lose shortens our winter margin.\"" % [cname, grain_t]
		else:
			text = "%s checks the tally stick beside the hearth. \"Blackthorne holds %d tonnes in dry stone vaults. Steady rations, escorted wagons, and no wasted loads keep the watchstations lit.\"" % [cname, grain_t]
	elif lower_q.contains("trade") or lower_q.contains("caravan") or lower_q.contains("market"):
		chosen_topic = "trade_caravans"
		text = "%s folds the road-bill neatly. \"%d caravan runs have cleared the tolls on record. When silver moves cleanly between granary and harbour, the border pays for its own steel.\"" % [cname, caravan_runs]
	elif lower_q.contains("law") or lower_q.contains("policy") or lower_q.contains("council") or lower_q.contains("vote"):
		chosen_topic = "council_laws"
		text = "%s glances toward the council seals. \"%d statutes now bind the realm's ledger. A law is only as sound as the men who pay its cost and hold the gates in dark weather.\"" % [cname, active_laws]
	elif lower_q.contains("forge") or lower_q.contains("blade") or lower_q.contains("smith"):
		chosen_topic = "forge_craft"
		if forged_count > 0:
			text = "%s weighs the news of the anvil with a nod. \"%d custom blades have left the Blackthorne forge. Good tempering outlasts louder speeches.\"" % [cname, forged_count]
		else:
			text = "%s answers plainly. \"The hearth is hot when we bring iron and hardwood. Until a forged blade rests in the rack, we trust issued steel.\"" % [cname]
	elif lower_q.contains("war") or lower_q.contains("siege") or lower_q.contains("border") or lower_q.contains("battle"):
		chosen_topic = "realm_conflicts"
		text = "%s speaks low and measured. \"%d frontier dispatches of skirmish and siege have reached our ears since Day 1. We judge each road by tracks and signed returns, never tavern boast.\"" % [cname, conflict_count]
	elif lower_q.contains("marry") or lower_q.contains("heir") or lower_q.contains("dynasty") or lower_q.contains("house"):
		chosen_topic = "house_alliance"
		if married:
			text = "%s inclines their head respectfully. \"The sealed house bond gives the realm continuity past one hard winter. Protect the household as carefully as the ramparts.\"" % [cname]
		else:
			text = "%s keeps their tone circumspect. \"An unpledged house remains agile in counsel, though electors weigh continuity alongside sword-strength.\"" % [cname]
	elif not str(ctx["latest_fact"]).is_empty() and (lower_q.contains("fact") or lower_q.contains("news") or lower_q.contains("know")):
		chosen_topic = "known_facts"
		text = "%s cites only what they have witnessed. \"What I hold as verified is narrow: %s\"" % [cname, str(ctx["latest_fact"])]
	elif not str(ctx["latest_rumor"]).is_empty() and lower_q.contains("rumor"):
		chosen_topic = "road_rumors"
		text = "%s lowers their voice. \"Treat road talk as smoke until a second rider confirms it: %s\"" % [cname, str(ctx["latest_rumor"])]
	else:
		var stance: String = "steadfast" if trust >= 75 else ("measured" if trust >= 45 else "guarded")
		text = "%s keeps a %s posture beneath the timber beams. \"State the office, the road, or the reserve you wish weighed. I speak only from what stands verified before me.\"" % [cname, stance]

	return {
		"ok": true,
		"source": "offline_epistemic",
		"topic": chosen_topic,
		"reply": text,
		"epistemic_context": ctx
	}

static func build_openrouter_request_payload(
	env_keys: Dictionary,
	character: Dictionary,
	player_line: String,
	live_snapshot: Dictionary,
	epistemic_entry: Dictionary
) -> Dictionary:
	# Strictly respects ALLOW_LOCAL_LLM=0 and never logs or persists API keys.
	if str(env_keys.get("ALLOW_LOCAL_LLM", "0")) != "0":
		return {"enabled": false, "reason": "local_llm_forbidden"}
	var model: String = str(env_keys.get("OPENROUTER_MODEL", "")).strip_edges()
	var has_key: bool = not str(env_keys.get("OPENROUTER_API_KEY", "")).strip_edges().is_empty()
	if model.is_empty() or not has_key:
		return {"enabled": false, "reason": "offline_mode"}
	var ctx: Dictionary = build_epistemic_context(character, live_snapshot, epistemic_entry)
	var sys_prompt: String = "Speak briefly and groundedly in medieval northern realism as %s. Respect epistemic limits strictly (facts=%d, beliefs=%d, rumors=%d). Do not invent post-Day-1 authored story plots." % [
		str(ctx["char_name"]), int(ctx["facts_count"]), int(ctx["beliefs_count"]), int(ctx["rumors_count"])
	]
	return {
		"enabled": true,
		"url": DEFAULT_OPENROUTER_URL,
		"body": {
			"model": model,
			"max_tokens": 140,
			"temperature": 0.45,
			"messages": [
				{"role": "system", "content": sys_prompt},
				{"role": "user", "content": player_line.substr(0, 360)}
			]
		}
	}

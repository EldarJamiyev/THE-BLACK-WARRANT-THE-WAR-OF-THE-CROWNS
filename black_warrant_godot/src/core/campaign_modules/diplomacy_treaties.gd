extends RefCounted
## DiplomacyTreaties — Route logistics, march orders, treaty sealing, trust/relationship axes, and elector envoys.

static func compute_march_grain_cost(distance_km: int, is_winter: bool, academy_training_level: int) -> int:
	if distance_km <= 0:
		return 0
	var winter_mult: float = 1.45 if is_winter else 1.0
	var logistics_factor: float = maxf(0.75, 1.0 - float(academy_training_level - 1) * 0.06)
	return maxi(1, roundi((float(distance_km) / 30.0) * winter_mult * logistics_factor))

static func compute_daily_party_wages(cs: Node) -> int:
	if (cs.party_troops as Array).is_empty():
		cs.party_troops = TroopTreeData.create_default_black_banner_roster()
	return TroopTreeData.compute_daily_wages(cs.party_troops)

static func compute_party_speed_breakdown(cs: Node) -> Dictionary:
	var cav_r: float = TroopTreeData.compute_cavalry_ratio(cs.party_troops)
	var base_kmh: float = 4.8
	var cav_bonus: float = cav_r * 2.4
	var winter_pen: float = -1.1 if bool(cs.is_winter) else 0.0
	var pris_cnt: int = 0
	for p: Variant in (cs.party_prisoners as Array):
		if p is Dictionary:
			pris_cnt += int((p as Dictionary).get("count", 0))
	var pris_pen: float = -minf(0.8, float(pris_cnt) * 0.04)
	var total: float = clampf(base_kmh + cav_bonus + winter_pen + pris_pen, 3.0, 8.2)
	var note: String = "+%.1f Cav" % cav_bonus if cav_bonus >= 0.3 else ("Winter Slow" if bool(cs.is_winter) else "Balanced")
	return { "total_kmh": total, "cav_bonus": cav_bonus, "winter_pen": winter_pen, "pris_pen": pris_pen, "note": note }

static func get_route_preview(cs: Node, to_settlement_id: String) -> Dictionary:
	if cs.strategy_engine == null:
		cs._init_strategy_state()
	var path: Array[String] = cs.strategy_engine.find_route(
		cs.player_location_id,
		to_settlement_id,
		Vault.settlements_by_id,
		Vault.routes
	)
	var hops: int = maxi(0, path.size() - 1)
	var distance_km: int = cs.strategy_engine.compute_route_distance_km(path, Vault.settlements_by_id)
	var grain_cost: int = compute_march_grain_cost(distance_km, bool(cs.is_winter), int(cs.academy_training_level))
	return {
		"path": path,
		"hops": hops,
		"distance_km": distance_km,
		"grain_cost": grain_cost
	}

static func command_march_to(cs: Node, settlement_id: String) -> void:
	if not Vault.settlements_by_id.has(settlement_id):
		return
	if settlement_id == str(cs.player_location_id) and str(cs.march_target_id).is_empty():
		return
	var preview: Dictionary = get_route_preview(cs, settlement_id)
	var path: Array[String] = preview.get("path", []) as Array[String]
	(cs.active_march_path as Array).clear()
	if path.size() >= 2:
		for i: int in range(1, path.size()):
			cs.active_march_path.append(path[i])
		cs.march_target_id = cs.active_march_path[0]
	else:
		cs.active_march_path.append(settlement_id)
		cs.march_target_id = settlement_id
	cs.march_progress = 0.02
	if int(cs.speed) <= 0:
		cs.speed = 1
	var dest: Dictionary = Vault.settlements_by_id[settlement_id] as Dictionary
	var hops: int = int(preview.get("hops", 1))
	var dist_km: int = int(preview.get("distance_km", 40))
	cs.add_chronicle("Black Banner orders issued: march toward %s (%d hops · %d km along surveyed corridors)." % [
		str(dest.get("name", settlement_id)), hops, dist_km
	])
	AudioManager.play_sfx("marching-hooves")
	cs.march_started.emit(settlement_id)
	cs.state_changed.emit()

static func negotiate_treaty(cs: Node, polity_id: String, treaty_type: String) -> bool:
	if (cs.polity_relations as Dictionary).is_empty():
		cs._init_strategy_state()
	var check: Dictionary = cs.strategy_engine.can_negotiate_treaty(polity_id, treaty_type, cs.polity_relations, cs.treasury_sm)
	if not bool(check.get("ok", false)):
		cs.add_chronicle("Treaty declined: %s" % str(check.get("reason", "Diplomatic conditions unmet.")))
		return false
	var cost_sm: int = int(check.get("cost_sm", 0))
	cs.treasury_sm -= cost_sm
	var spec: Dictionary = cs.strategy_engine.apply_treaty(polity_id, treaty_type, cs.polity_relations)
	var pname: String = Vault.get_polity_name(polity_id)
	var tlabel: String = str(spec.get("label", treaty_type))
	var readiness_gain: int = int(spec.get("readiness_bonus", 0))
	if readiness_gain > 0:
		cs.watch_station_readiness = mini(100, int(cs.watch_station_readiness) + readiness_gain)
		cs.strategy_engine.watch_station_readiness = cs.watch_station_readiness
	var elector_gain: int = int(spec.get("elector_bonus", 0))
	if elector_gain > 0 and (cs.elector_standings as Dictionary).has(polity_id):
		var erec: Dictionary = cs.elector_standings[polity_id] as Dictionary
		erec["standing"] = mini(100, int(erec.get("standing", 50)) + elector_gain)
		if int(erec["standing"]) >= 75 and not bool(erec.get("pledged", false)):
			erec["pledged"] = true
			cs.electors_pledged += 1
			cs.add_chronicle("SEALED PLEDGE: %s pledged its Elector voice following our %s (%d / %d Electors)." % [
				str(erec.get("name", pname)), tlabel, int(cs.electors_pledged), int(cs.electors_total)
			])
	adjust_character_trust(cs, "alistair_penrose", 2, "Sealed %s with %s." % [tlabel, pname])
	var trust_targets: Dictionary = {
		"valedorn": ["isolde_valemont", 5, "isolde_valemont"],
		"garam": ["rovan_garam", 5, "rovan_iii"],
		"veyrmark": ["othmar_veyrmark", 5, "othmar_veyrmark"],
		"lumenhold": ["arch_prelate_solon", 4, "arch_prelate_solon"],
		"marcher": ["dragomir_vukovic", 5, "dragomir_vukovic"]
	}
	if trust_targets.has(polity_id):
		var entry: Array = trust_targets[polity_id] as Array
		adjust_character_trust(cs, str(entry[0]), int(entry[1]), "House Garamov sealed %s with %s." % [tlabel, pname])
		var counterpart_id: String = str(entry[2])
		if Vault.characters_by_id.has(counterpart_id):
			adjust_relationship_axis(cs, "eldar_garamov", counterpart_id, "standing", 1, "House Garamov and %s concluded %s." % [pname, tlabel])
			adjust_relationship_axis(cs, "eldar_garamov", counterpart_id, "respect", 2, "A negotiated %s was sealed with %s." % [tlabel, pname])
	var rel_rec: Dictionary = (cs.polity_relations as Dictionary).get(polity_id, {}) as Dictionary
	cs.add_chronicle("Treaty Sealed: %s concluded with %s (-%d SM · Standing %d · %s)." % [
		tlabel, pname, cost_sm, int(rel_rec.get("standing", 0)), str(rel_rec.get("stance", "Neutral"))
	])
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()
	return true

static func adjust_character_trust(cs: Node, char_id: String, delta: int, reason: String) -> void:
	if char_id.is_empty():
		return
	if (cs.character_trust as Dictionary).is_empty() or (cs.directed_relationships as Dictionary).is_empty():
		cs._init_strategy_state()
	if char_id == "eldar_garamov" or char_id == "togrul_garamov":
		cs.character_trust[char_id] = 100
		if not reason.is_empty():
			cs.strategy_engine.record_epistemic_entry(cs.epistemic_ledger, char_id, "facts", reason)
		cs.state_changed.emit()
		return
	var current_val: int = int((cs.character_trust as Dictionary).get(char_id, 50))
	var updated_val: int = clampi(current_val + delta, 0, 100)
	cs.character_trust[char_id] = updated_val
	var rel_target_id: String = "rovan_iii" if char_id in ["rovan_garam", "rovan_iii"] else char_id
	if cs.strategy_engine.get_relationship_value(cs.directed_relationships, "eldar_garamov", rel_target_id, "trust") < 0:
		cs.strategy_engine.set_relationship_value(cs.directed_relationships, "eldar_garamov", rel_target_id, "trust", current_val, cs.campaign_day, "")
	cs.strategy_engine.set_relationship_value(cs.directed_relationships, "eldar_garamov", rel_target_id, "trust", updated_val, cs.campaign_day, reason)
	if not reason.is_empty():
		cs.strategy_engine.record_epistemic_entry(cs.epistemic_ledger, char_id, "facts", reason)
		cs.strategy_engine.record_epistemic_entry(cs.epistemic_ledger, "eldar_garamov", "facts", reason)
	if char_id == "rovan_garam":
		cs.character_trust["rovan_iii"] = updated_val
		cs.strategy_engine.set_relationship_value(cs.directed_relationships, "eldar_garamov", "rovan_iii", "trust", updated_val, cs.campaign_day, reason)
		if not reason.is_empty():
			cs.strategy_engine.record_epistemic_entry(cs.epistemic_ledger, "rovan_iii", "facts", reason)
	elif char_id == "rovan_iii":
		cs.character_trust["rovan_garam"] = updated_val
		cs.strategy_engine.set_relationship_value(cs.directed_relationships, "eldar_garamov", "rovan_garam", "trust", updated_val, cs.campaign_day, reason)
		if not reason.is_empty():
			cs.strategy_engine.record_epistemic_entry(cs.epistemic_ledger, "rovan_garam", "facts", reason)
	cs.state_changed.emit()

static func get_relationship_axis_value(cs: Node, source_id: String, target_id: String, axis: String) -> int:
	if (cs.directed_relationships as Dictionary).is_empty():
		cs._init_strategy_state()
	var value: int = cs.strategy_engine.get_relationship_value(cs.directed_relationships, source_id, target_id, axis)
	if value >= 0:
		return value
	if source_id == "eldar_garamov" and source_id != target_id and axis == "trust":
		if target_id != "togrul_garamov" and (cs.character_trust as Dictionary).has(target_id):
			return clampi(int(cs.character_trust[target_id]), 0, 100)
	return -1

static func adjust_relationship_axis(cs: Node, source_id: String, target_id: String, axis: String, delta: int, reason: String) -> int:
	if source_id.is_empty() or target_id.is_empty() or reason.strip_edges().is_empty():
		return -1
	if (cs.directed_relationships as Dictionary).is_empty():
		cs._init_strategy_state()
	var result: Dictionary = cs.strategy_engine.adjust_relationship_value(
		cs.directed_relationships, source_id, target_id, axis, delta, cs.campaign_day, reason
	)
	if not bool(result.get("ok", false)):
		return -1
	var updated: int = int(result.get("value", -1))
	if bool(result.get("changed", false)):
		var source_name: String = str((Vault.characters_by_id.get(source_id, {}) as Dictionary).get("name", source_id.replace("_", " ").capitalize()))
		var target_name: String = str((Vault.characters_by_id.get(target_id, {}) as Dictionary).get("name", target_id.replace("_", " ").capitalize()))
		var memory: String = "%s's %s toward %s changed from %d to %d. Cause: %s" % [
			source_name, axis, target_name, int(result.get("previous", 50)), updated, reason
		]
		cs.strategy_engine.record_epistemic_entry(cs.epistemic_ledger, source_id, "facts", memory)
		cs.strategy_engine.record_epistemic_entry(cs.epistemic_ledger, target_id, "facts", memory)
		cs.add_chronicle("Relationship recorded: %s → %s · %s %d/100 (%s)." % [
			source_name, target_name, axis.capitalize(), updated, reason
		])
	cs.state_changed.emit()
	return updated

static func dispatch_elector_envoy(cs: Node, elector_id: String) -> void:
	if not (cs.elector_standings as Dictionary).has(elector_id):
		return
	if int(cs.treasury_sm) < 800:
		cs.add_chronicle("Insufficient treasury (800 SM required) to dispatch a sealed envoy.")
		return
	cs.treasury_sm -= 800
	var rec: Dictionary = cs.elector_standings[elector_id] as Dictionary
	rec["standing"] = mini(100, int(rec["standing"]) + 14)
	if int(rec["standing"]) >= 75 and not bool(rec["pledged"]):
		rec["pledged"] = true
		cs.electors_pledged += 1
		cs.add_chronicle("SEALED PLEDGE: %s now supports House Garamov's High Throne claim (%d / %d Electors)." % [rec["name"], int(cs.electors_pledged), int(cs.electors_total)])
		if int(cs.electors_pledged) >= int(cs.electors_required):
			cs.speed = 0
			cs.dispatch_offered.emit(build_high_throne_acclamation_dispatch())
	else:
		cs.add_chronicle("Sealed envoy dispatched to %s (Standing now %d/100)." % [rec["name"], int(rec["standing"])])
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()

static func build_high_throne_acclamation_dispatch() -> Dictionary:
	return {
		"id": "high_throne_acclamation",
		"title": "ACCLAMATION OF THE HIGH THRONE",
		"subtitle": "Four of Seven Electors Sworn · Lawful Mandate Achieved",
		"body": "Four of the Seven Electors have affixed their wax seals to Eldar Garamov's warrant. The northern bells of Blackthorne Keep ring across the closed frontier — Valedorn awaits your coronation.",
		"choices": [
			{ "label": "Accept the Crown in Lawful Order (+5,000 SM)", "grain": 0, "sm": 5000, "note": "Grand Duke Eldar Garamov accepted the lawful High Throne mandate by 4-of-7 Elector writ." },
			{ "label": "Continue Securing the Northern Marches (+500 t Grain)", "grain": 500, "sm": 0, "note": "Eldar deferred coronation pomp to reinforce northern winter granaries first (+500 t)." }
		]
	}

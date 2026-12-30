extends RefCounted
## DomainDeepReach — Domain economy actions, watch/academy drills, Deep Reach surveys, roster promotion, prisoners & battle outcomes.

static func commission_academy_drill(cs: Node) -> bool:
	if cs.strategy_engine == null:
		cs._init_strategy_state()
	if int(cs.treasury_sm) < 550:
		cs.add_chronicle("Insufficient treasury (550 SM required) to commission Blackthorne Academy winter drill.")
		return false
	cs.treasury_sm -= 550
	var outcome: Dictionary = cs.strategy_engine.compute_academy_drill_outcome(cs.academy_training_level, cs.watch_station_readiness)
	cs.academy_training_level = int(outcome.get("next_level", cs.academy_training_level))
	cs.watch_station_readiness = int(outcome.get("next_readiness", cs.watch_station_readiness))
	cs.black_banner_active = mini(int(cs.black_banner_sworn), int(cs.black_banner_active) + int(outcome.get("cadre_bonus", 10)))
	var total_cadets: int = int(outcome.get("cadets_trained_total", cs.strategy_engine.academy_cadets_trained))
	cs.adjust_character_trust("edran_thalen", 4, "Commissioned Blackthorne Academy Tier %d officer drill (%d cadets trained)." % [int(cs.academy_training_level), total_cadets])
	cs.adjust_character_trust("cedric_ravenshield", 2, "Blackthorne Academy reinforced Black Banner discipline.")
	cs.add_chronicle("Blackthorne Academy: Master Edran Thalen completed Tier %d officer drill (%d cadets trained · Watch Readiness %d%% · %d active cadre)." % [
		int(cs.academy_training_level), total_cadets, int(cs.watch_station_readiness), int(cs.black_banner_active)
	])
	AudioManager.play_sfx("war-horn")
	cs.state_changed.emit()
	return true

static func reinforce_watch_stations(cs: Node) -> bool:
	if cs.strategy_engine == null:
		cs._init_strategy_state()
	if int(cs.treasury_sm) < 650:
		cs.add_chronicle("Insufficient treasury (650 SM required) to reinforce the 31 frontier watch stations.")
		return false
	cs.treasury_sm -= 650
	var outcome: Dictionary = cs.strategy_engine.compute_watch_reinforcement_outcome(cs.watch_station_readiness)
	cs.watch_station_readiness = int(outcome.get("next_readiness", cs.watch_station_readiness))
	cs.adjust_character_trust("cedric_ravenshield", 3, "Reinforced the 31 frontier watch stations along the 565 km border.")
	cs.adjust_character_trust("torren_reed", 3, "Frontier patrol stations resupplied to %d%% readiness." % int(cs.watch_station_readiness))
	cs.add_chronicle("Closed Frontier Reinforced: All 31 watch stations along the 565 km border supplied to %d%% readiness (-650 SM)." % int(cs.watch_station_readiness))
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()
	return true

static func procure_winter_grain(cs: Node) -> void:
	if int(cs.treasury_sm) < 1200:
		cs.add_chronicle("Insufficient silver marks (1,200 SM required) for Goldmere winter grain convoy.")
		return
	cs.treasury_sm -= 1200
	cs.winter_grain_t += 320
	cs.add_chronicle("Goldmere Grain Exchange: procured +320 t winter grain delivered to Blackthorne vaults.")
	AudioManager.play_sfx("parchment-unfold")
	cs.state_changed.emit()

static func levy_banner_cadre(cs: Node, settlement_name: String) -> void:
	if int(cs.treasury_sm) < 700:
		cs.add_chronicle("Insufficient treasury (700 SM required) to muster additional Black Banner cadre.")
		return
	if int(cs.black_banner_active) >= int(cs.black_banner_sworn):
		cs.add_chronicle("Black Banner active host is already at full sworn muster (%d / %d)." % [int(cs.black_banner_active), int(cs.black_banner_sworn)])
		return
	cs.treasury_sm -= 700
	cs.black_banner_active = mini(int(cs.black_banner_sworn), int(cs.black_banner_active) + 30)
	cs.add_chronicle("Mustered +30 Black Banner veterans at %s (%d / %d active)." % [settlement_name, int(cs.black_banner_active), int(cs.black_banner_sworn)])
	AudioManager.play_sfx("war-horn")
	cs.state_changed.emit()

static func fortify_settlement(cs: Node, settlement_id: String) -> void:
	if int(cs.treasury_sm) < 900 or not Vault.settlements_by_id.has(settlement_id):
		return
	cs.treasury_sm -= 900
	var rec: Dictionary = Vault.settlements_by_id[settlement_id] as Dictionary
	rec["garrison"] = int(rec.get("garrison", 80)) + 40
	cs.add_chronicle("Watchworks fortified at %s: garrison expanded to %d men." % [str(rec.get("name", settlement_id)), int(rec["garrison"])])
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()

static func fund_deep_reach_survey(cs: Node, stratum_idx: int) -> void:
	var arr: Array = cs.deep_reach_survey_pct as Array
	if stratum_idx < 0 or stratum_idx >= arr.size():
		return
	if int(cs.treasury_sm) < 600:
		return
	cs.treasury_sm -= 600
	arr[stratum_idx] = mini(100, int(arr[stratum_idx]) + 8)
	cs.add_chronicle("Korvin Varga's Deep Reach engineers expanded Stratum %d survey to %d%% (zero Domain surface entrances)." % [stratum_idx + 1, int(arr[stratum_idx])])
	AudioManager.play_sfx("parchment-unfold")
	cs.state_changed.emit()

static func promote_troop(cs: Node, from_id: String, to_id: String, qty: int = 1) -> bool:
	if (cs.party_troops as Array).is_empty():
		cs.party_troops = TroopTreeData.create_default_black_banner_roster()
	var n: int = maxi(1, qty)
	var src_row: Dictionary = {}
	for r: Dictionary in (cs.party_troops as Array):
		if str(r.get("id", "")) == from_id:
			src_row = r
			break
	if src_row.is_empty():
		return false
	var avail_cnt: int = int(src_row.get("count", 0))
	var avail_up: int = int(src_row.get("ready_upgrade", 0))
	var actual: int = mini(n, mini(avail_cnt, avail_up))
	if actual <= 0:
		return false
	src_row["count"] = avail_cnt - actual
	src_row["ready_upgrade"] = avail_up - actual
	var found_dst: bool = false
	for r2: Dictionary in (cs.party_troops as Array):
		if str(r2.get("id", "")) == to_id:
			r2["count"] = int(r2.get("count", 0)) + actual
			found_dst = true
			break
	if not found_dst:
		cs.party_troops.append({ "id": to_id, "count": actual, "xp": 0, "ready_upgrade": 0 })
	cs.black_banner_active = TroopTreeData.get_total_troop_count(cs.party_troops)
	var dst_name: String = str(TroopTreeData.get_def(to_id).get("name", to_id))
	cs.add_chronicle("Promoted %d warrior(s) to %s." % [actual, dst_name])
	AudioManager.play_sfx("wax-seal")
	cs.state_changed.emit()
	return true

static func recruit_prisoner(cs: Node, prisoner_id: String) -> bool:
	var prisoners: Array = cs.party_prisoners as Array
	for i: int in range(prisoners.size() - 1, -1, -1):
		var pr: Dictionary = prisoners[i] as Dictionary
		if str(pr.get("id", "")) == prisoner_id and int(pr.get("count", 0)) > 0:
			pr["count"] = int(pr.get("count", 0)) - 1
			if int(pr["count"]) <= 0:
				prisoners.remove_at(i)
			var dst_id: String = prisoner_id if TroopTreeData.TROOP_DEFS.has(prisoner_id) else "garamov_levy"
			var merged: bool = false
			for r: Dictionary in (cs.party_troops as Array):
				if str(r.get("id", "")) == dst_id:
					r["count"] = int(r.get("count", 0)) + 1
					merged = true
					break
			if not merged:
				cs.party_troops.append({ "id": dst_id, "count": 1, "xp": 0, "ready_upgrade": 0 })
			cs.black_banner_active = TroopTreeData.get_total_troop_count(cs.party_troops)
			cs.party_morale = maxi(50, int(cs.party_morale) - 1)
			cs.add_chronicle("Recruited 1 sworn captive into the Black Banner roster.")
			cs.state_changed.emit()
			return true
	return false

static func ransom_prisoner(cs: Node, prisoner_id: String) -> int:
	var prisoners: Array = cs.party_prisoners as Array
	for i: int in range(prisoners.size() - 1, -1, -1):
		var pr: Dictionary = prisoners[i] as Dictionary
		if str(pr.get("id", "")) == prisoner_id and int(pr.get("count", 0)) > 0:
			var cnt: int = int(pr.get("count", 0))
			var payout: int = cnt * int(pr.get("ransom_sm", 70))
			cs.treasury_sm += payout
			prisoners.remove_at(i)
			cs.add_chronicle("Ransomed %d captive(s) (%s) for +%d SM." % [cnt, str(pr.get("name", prisoner_id)), payout])
			AudioManager.play_sfx("wax-seal")
			cs.state_changed.emit()
			return payout
	return 0

static func apply_battle_outcome(cs: Node, victory: bool, enemy_name: String, friendly_losses: int, enemy_losses: int) -> void:
	if (cs.party_troops as Array).is_empty():
		cs.party_troops = TroopTreeData.create_default_black_banner_roster()
	var rem_loss: int = maxi(0, friendly_losses)
	for r: Dictionary in (cs.party_troops as Array):
		if rem_loss <= 0:
			break
		var c: int = int(r.get("count", 0))
		if c > 4:
			var take: int = mini(rem_loss, c - 4)
			r["count"] = c - take
			r["ready_upgrade"] = mini(int(r.get("ready_upgrade", 0)), int(r["count"]))
			rem_loss -= take
	cs.black_banner_active = maxi(40, TroopTreeData.get_total_troop_count(cs.party_troops))
	var loot_sm: int = 0
	var xp_gained: int = 0
	var pris_cap: int = 0
	var ready_added: int = 0
	if victory:
		loot_sm = 1200 + enemy_losses * 45
		xp_gained = 160 + enemy_losses * 28
		pris_cap = clampi(int(enemy_losses / 3) + 1, 1, 5)
		cs.treasury_sm += loot_sm
		cs.party_morale = mini(100, int(cs.party_morale) + 3)
		for r2: Dictionary in (cs.party_troops as Array):
			var tdef: Dictionary = TroopTreeData.get_def(str(r2.get("id", "")))
			var ups: Array = tdef.get("upgrades", []) as Array
			if not ups.is_empty() and int(r2.get("count", 0)) > 0:
				var add_r: int = mini(2, int(r2.get("count", 0)) - int(r2.get("ready_upgrade", 0)))
				if add_r > 0:
					r2["ready_upgrade"] = int(r2.get("ready_upgrade", 0)) + add_r
					ready_added += add_r
		var p_id: String = "steppe_nomad" if enemy_name.to_lower().contains("steppe") else "ashen_conscript"
		var merged_p: bool = false
		for pr: Dictionary in (cs.party_prisoners as Array):
			if str(pr.get("id", "")) == p_id:
				pr["count"] = int(pr.get("count", 0)) + pris_cap
				merged_p = true
				break
		if not merged_p:
			cs.party_prisoners.append({ "id": p_id, "name": "%s Captive" % enemy_name.substr(0, 22), "count": pris_cap, "ransom_sm": 80 })
		cs.add_chronicle("VICTORY against %s! +%d SM spoils · +%d Troop XP (%d ready to promote) · %d prisoners captured." % [enemy_name, loot_sm, xp_gained, ready_added, pris_cap])
	else:
		cs.party_morale = maxi(45, int(cs.party_morale) - 4)
		cs.add_chronicle("Tactical withdrawal against %s. Friendly casualties: %d. Vanguard regroups at Blackthorne Keep." % [enemy_name, friendly_losses])
	cs.last_battle_spoils = { "loot_sm": loot_sm, "xp_gained": xp_gained, "prisoners": pris_cap, "ready_upgrade": ready_added }
	cs.state_changed.emit()

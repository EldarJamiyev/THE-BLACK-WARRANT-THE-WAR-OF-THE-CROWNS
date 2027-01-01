extends RefCounted
## LandmarkContextHelper — Northern Archipelago card & read-only landmark campaign context (from 79993613).

const _Registers := preload("res://ui/screens/domain_panel_modules/atlas_registers_builder.gd")

static func add_northern_archipelago_card(parent: VBoxContainer, locate_sig: Signal) -> void:
	var region: Dictionary = Vault.northern_archipelago
	if region.is_empty():
		return
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	parent.add_child(card)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 7)
	card.add_child(body)

	var title := Label.new()
	title.text = "THE NORTHERN ARCHIPELAGO"
	title.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(title, 20, UITokens.INK_DARK)
	body.add_child(title)
	var status := Label.new()
	status.text = "POST-OPENING FRONTIER CAMPAIGN · UNMAPPED GEOGRAPHY · NO NEW POLITY"
	status.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(status, 9, UITokens.INK_MUTED)
	body.add_child(status)

	var region_info: Dictionary = region.get("region", {}) as Dictionary
	_Registers.add_atlas_detail(body, "GEOGRAPHIC BOUNDARY", "%s\n%s\n%s" % [
		str(region_info.get("geography", "")),
		str(region_info.get("frontier", "")),
		str(region_info.get("mapPolicy", "No map geometry is registered."))
	])
	var people: Dictionary = region.get("people", {}) as Dictionary
	_Registers.add_atlas_detail(body, "THE AESKAR · HUMAN NORTHERN CONFEDERACY", "%s\nPolitical form: %s\nLanguage: %s\n%s" % [
		str(people.get("selfName", "Aeskar")),
		str(people.get("politicalForm", "")),
		str(people.get("language", "")),
		str(people.get("korr", ""))
	])
	var zones: Array = region.get("zones", []) as Array
	var zone_lines: PackedStringArray = PackedStringArray()
	for zone_v: Variant in zones:
		if zone_v is Dictionary:
			var zone: Dictionary = zone_v as Dictionary
			zone_lines.append("%s — %s" % [str(zone.get("name", "")), str(zone.get("description", ""))])
	_Registers.add_atlas_detail(body, "FOUR ECOLOGICAL REGIONS", "\n".join(zone_lines))
	var groups: Array = people.get("groups", []) as Array
	var group_lines: PackedStringArray = PackedStringArray()
	for group_v: Variant in groups:
		if group_v is Dictionary:
			var group: Dictionary = group_v as Dictionary
			group_lines.append("%s — %s" % [str(group.get("name", "")), str(group.get("role", ""))])
	_Registers.add_atlas_detail(body, "FIVE CULTURAL GROUPINGS", "\n".join(group_lines))
	var institutions: Array = region.get("institutions", []) as Array
	var institution_lines: PackedStringArray = PackedStringArray()
	for institution_v: Variant in institutions:
		if institution_v is Dictionary:
			var institution: Dictionary = institution_v as Dictionary
			institution_lines.append("%s — %s" % [str(institution.get("name", "")), str(institution.get("description", ""))])
	_Registers.add_atlas_detail(body, "THE GREAT MOOT & NORTHERN OFFICES", "\n".join(institution_lines))

	var moot_circles: Array = region.get("mootCircles", []) as Array
	var moot_lines: PackedStringArray = PackedStringArray()
	for circle_v: Variant in moot_circles:
		if circle_v is Dictionary:
			var circle: Dictionary = circle_v as Dictionary
			moot_lines.append("%s — %s" % [str(circle.get("name", "")), str(circle.get("mandate", ""))])
	_Registers.add_atlas_detail(body, "THE NINE FIRES · FIVE CULTURAL & FOUR CIVIC CIRCLES", "\n".join(moot_lines))
	var laws: Array = region.get("law", []) as Array
	var law_lines: PackedStringArray = PackedStringArray()
	for law_v: Variant in laws:
		if law_v is Dictionary:
			var law: Dictionary = law_v as Dictionary
			law_lines.append("%s — %s" % [str(law.get("name", "")), str(law.get("description", ""))])
	_Registers.add_atlas_detail(body, "AESKAR LAW & CUSTOM", "\n".join(law_lines))
	var fauna: Array = region.get("fauna", []) as Array
	var fauna_lines: PackedStringArray = PackedStringArray()
	for fauna_v: Variant in fauna:
		if fauna_v is Dictionary:
			var animal: Dictionary = fauna_v as Dictionary
			fauna_lines.append("%s · %s\n%s\n%s" % [
				str(animal.get("name", "")),
				str(animal.get("status", "")),
				str(animal.get("habitat", "")),
				str(animal.get("gameplay", animal.get("role", "")))
			])
	_Registers.add_atlas_detail(body, "NORTHERN FAUNA · HABITAT, FOOD WEB & GAMEPLAY", "\n\n".join(fauna_lines))
	var character_lines: PackedStringArray = PackedStringArray()
	for character_v: Variant in region.get("characters", []) as Array:
		if character_v is Dictionary:
			var character: Dictionary = character_v as Dictionary
			character_lines.append("%s — %s" % [str(character.get("name", "")), str(character.get("title", ""))])
	_Registers.add_atlas_detail(body, "PEOPLE FIRST ENCOUNTERED BEYOND THE MONOLITH", "\n".join(character_lines))
	var state: Dictionary = CampaignState.northern_frontier
	_Registers.add_atlas_detail(body, "LIVE CAMPAIGN STATE · SAVED", _northern_frontier_status(state))
	_Registers.add_atlas_detail(body, "CAMPAIGN ARC · THE IRON DEBT", str((region.get("storyArc", {}) as Dictionary).get("title", "The Iron Debt")) + "\nFive linked decisions govern first contact, herd protection, iron trade, the Great Moot and the Last Passage. The selected ending records a political direction, not a prewritten battle or territorial conquest.")


static func _northern_frontier_status(state: Dictionary) -> String:
	var stage: int = clampi(int(state.get("stage", 0)), 0, 5)
	if stage >= 5:
		match str(state.get("ending", "")):
			"three_harbours_treaty":
				return "The Three Harbours compact is the recorded outcome. Its terms remain subject to delivery, witnesses and enforcement."
			"broken_chain":
				return "The Broken Chain decision has placed the northern frontier on a path toward open conflict; no battle outcome is predetermined."
			_:
				return "The Great Moot remains divided; separate harbour arrangements and future negotiations are unresolved."
	var stage_names: Array[String] = ["Winter of Empty Nets", "The Broken Tusk", "The Iron Ledger", "The Nine Fires Moot", "The Last Passage"]
	var contact: String = "authenticated" if bool(state.get("contact_authenticated", false)) else "awaiting authenticated contact"
	return "%s · %s · next offer Day %d · Moot standing %d · herd protection %d · iron accountability %d · war pressure %d" % [
		stage_names[stage],
		contact,
		int(state.get("next_offer_day", 24)),
		int(state.get("moot_standing", 0)),
		int(state.get("herd_protection", 0)),
		int(state.get("iron_accountability", 0)),
		int(state.get("war_pressure", 0))
	] + " · Whiteback condition %d/100 · %s" % [int(state.get("whiteback_condition", 70)), str(state.get("migration_phase", "unreported"))]


static func format_landmark_campaign_context(entry: Dictionary) -> String:
	var lines: PackedStringArray = PackedStringArray()
	lines.append("CAMPAIGN DAY %d · %s · %02d:00" % [
		CampaignState.campaign_day,
		CampaignState.season,
		CampaignState.hour_of_day
	])

	var profile_settlement_id: String = str(entry.get("settlementId", ""))
	var linked_ids: Array = entry.get("linkedSettlementIds", []) as Array
	var site_ids: Array[String] = []
	if not profile_settlement_id.is_empty() and Vault.settlements_by_id.has(profile_settlement_id):
		site_ids.append(profile_settlement_id)
	else:
		for linked_v: Variant in linked_ids:
			var linked_id: String = str(linked_v)
			if Vault.settlements_by_id.has(linked_id) and not site_ids.has(linked_id):
				site_ids.append(linked_id)

	if site_ids.is_empty():
		lines.append("MAP POSITION: Unmapped historical subsite; no settlement or route is created by this folio.")
	else:
		var player_location_id: String = CampaignState.player_location_id
		if site_ids.has(player_location_id):
			lines.append("PLAYER POSITION: Present at this site.")
		else:
			var player_location: Dictionary = Vault.settlements_by_id.get(player_location_id, {}) as Dictionary
			lines.append("PLAYER POSITION: %s." % str(player_location.get("name", player_location_id)))
		if site_ids.has(CampaignState.selected_settlement_id):
			lines.append("STRATEGIC ATLAS: This site is currently selected.")
		lines.append("REGISTERED ROUTE EDGES: %d existing connection(s) touch this site or its linked locations." % _count_landmark_route_edges(site_ids))
		var polity_context: String = _format_landmark_polity_context(site_ids)
		if not polity_context.is_empty():
			lines.append(polity_context)

	match str(entry.get("id", "")):
		"blackthorne_keep":
			lines.append("LIVE DOMAIN ACCOUNTS: Treasury %s SM · winter grain %s t." % [
				UITokens.format_int(CampaignState.treasury_sm),
				UITokens.format_int(CampaignState.winter_grain_t)
			])
			lines.append("BLACK BANNER: %s active / %s sworn · DOMAIN WARDENS: %s." % [
				UITokens.format_int(CampaignState.black_banner_active),
				UITokens.format_int(CampaignState.black_banner_sworn),
				UITokens.format_int(CampaignState.domain_wardens)
			])
			var deep_reach_context: String = _format_deep_reach_survey_context()
			if not deep_reach_context.is_empty():
				lines.append("FIVE-STRATUM DEEP REACH SURVEY: %s." % deep_reach_context)
		"valedorn_city":
			lines.append("HIGH THRONE RECOGNITION: %d / %d formal office recognitions · %d required." % [
				CampaignState.electors_pledged,
				CampaignState.electors_total,
				CampaignState.electors_required
			])
		"goldmere":
			var goldmere_elector: Dictionary = CampaignState.elector_standings.get("goldmere", {}) as Dictionary
			if not goldmere_elector.is_empty():
				lines.append("GOLDMERE ELECTOR: %s · %d / 100 standing · %s." % [
					str(goldmere_elector.get("office_name", "Goldmere")),
					int(goldmere_elector.get("standing", 0)),
					"formal recognition recorded" if bool(goldmere_elector.get("pledged", false)) else ("petition received" if bool(goldmere_elector.get("petitioned", false)) else "no petition received")
				])
		"greybridge_bastion":
			lines.append(_format_greybridge_campaign_context(CampaignState.black_stair_rivalry))
		"krakens_reach":
			var harbour_ledger: Dictionary = CampaignState.four_ledgers_state
			var ledger_started: bool = int(harbour_ledger.get("stage", 0)) > 0 or int(harbour_ledger.get("pending_stage", -1)) >= 0 or int(harbour_ledger.get("last_offer_day", 0)) > 0
			if ledger_started:
				lines.append("FOUR LEDGERS · HARBOUR: %s · %s t delivered / %s t pending." % [
					str(harbour_ledger.get("status", "unrecorded")).replace("_", " ").to_upper(),
					UITokens.format_int(int(harbour_ledger.get("delivered_tonnes", 0))),
					UITokens.format_int(int(harbour_ledger.get("cargo_pending_t", 0)))
				])
			else:
				lines.append("FOUR LEDGERS · HARBOUR: No player decision is recorded in this save.")
		"the_monolith":
			var monolith_settlement: Dictionary = Vault.settlements_by_id.get(profile_settlement_id, {}) as Dictionary
			lines.append("NORTHERN WATCH READINESS: %d%% across 31 registered watch stations · %s registered garrison · %s residents." % [
				CampaignState.watch_station_readiness,
				UITokens.format_int(int(monolith_settlement.get("garrison", 0))),
				UITokens.format_int(int(monolith_settlement.get("population", 0)))
			])
			var frontier_program: Dictionary = (entry.get("landmarkProgram", {}) as Dictionary).get("frontierResearch", {}) as Dictionary
			if not frontier_program.is_empty():
				var frontier_state: Dictionary = CampaignState.northern_frontier
				var contact_label: String = "not yet authenticated" if not bool(frontier_state.get("contact_authenticated", false)) else "Aeskar contact authenticated through the campaign record"
				lines.append("NORTHERN ARCHIPELAGO: %s. Coastline remains unmapped; it is distinct from Skeld's known Western Archipelago." % contact_label)
				lines.append("FRONTIER STORY: %s" % _northern_frontier_status(frontier_state))
		"northern_crown_corridor":
			lines.append(_format_active_march_context())

	return "\n".join(lines)


static func _format_greybridge_campaign_context(crossing: Dictionary) -> String:
	var lines: PackedStringArray = PackedStringArray()
	var pending_stage: int = int(crossing.get("pending_stage", -1))
	var bridge_choice: String = _black_stair_choice_for_stage(crossing, 0)
	var gate_choice: String = _black_stair_choice_for_stage(crossing, 5)

	if pending_stage == 0:
		lines.append("BLACK STAIR · GREYBRIDGE STRUCTURAL DECISION: Awaiting player resolution.")
	elif not bridge_choice.is_empty():
		lines.append("BLACK STAIR · GREYBRIDGE STRUCTURAL DECISION: %s." % _format_greybridge_black_stair_choice(bridge_choice))
	else:
		lines.append("BLACK STAIR · GREYBRIDGE STRUCTURAL DECISION: No Greybridge-specific decision is recorded.")

	if pending_stage == 5:
		lines.append("BLACK STAIR · FROSTGATE / GREYBRIDGE GATE DECISION: Awaiting player resolution.")
	elif not gate_choice.is_empty():
		lines.append("BLACK STAIR · FROSTGATE / GREYBRIDGE GATE DECISION: %s." % _format_greybridge_black_stair_choice(gate_choice))

	lines.append("The wider Black Stair sequence also concerns other existing locations; unrelated stages are not attributed to Greybridge.")
	return "\n".join(lines)


static func _black_stair_choice_for_stage(crossing: Dictionary, target_stage: int) -> String:
	for history_v: Variant in crossing.get("choice_history", []) as Array:
		if not history_v is Dictionary:
			continue
		var history: Dictionary = history_v as Dictionary
		if int(history.get("stage", -1)) == target_stage:
			return str(history.get("choice_id", ""))
	return ""


static func _format_greybridge_black_stair_choice(choice_id: String) -> String:
	match choice_id:
		"bridge_independent_audit":
			return "independent structural-and-traffic audit funded"
		"bridge_low_load_trial":
			return "bounded low-load test authorized"
		"bridge_hold":
			return "existing crossing restriction retained"
		"gate_civilian_writ":
			return "bounded civilian writ issued"
		"gate_independent_review":
			return "independent gate review requested"
		"gate_remain_closed":
			return "gate remained closed"
		_:
			return "a recorded decision was retained without a public label"


static func _count_landmark_route_edges(site_ids: Array[String]) -> int:
	var site_lookup: Dictionary = {}
	for site_id: String in site_ids:
		site_lookup[site_id] = true
	var edge_count: int = 0
	for route_v: Variant in Vault.routes:
		if typeof(route_v) != TYPE_DICTIONARY:
			continue
		var route: Dictionary = route_v as Dictionary
		var from_id: String = str(route.get("from", ""))
		var to_id: String = str(route.get("to", ""))
		if site_lookup.has(from_id) or site_lookup.has(to_id):
			edge_count += 1
	return edge_count


static func _format_landmark_polity_context(site_ids: Array[String]) -> String:
	var seen_polities: Dictionary = {}
	var relation_parts: PackedStringArray = PackedStringArray()
	for site_id: String in site_ids:
		var settlement: Dictionary = Vault.settlements_by_id.get(site_id, {}) as Dictionary
		var polity_id: String = str(settlement.get("polityId", ""))
		if polity_id.is_empty() or seen_polities.has(polity_id):
			continue
		seen_polities[polity_id] = true
		var relation: Dictionary = CampaignState.polity_relations.get(polity_id, {}) as Dictionary
		if relation.is_empty():
			continue
		var polity_name: String = Vault.get_polity_name(polity_id)
		var treaties: Array = relation.get("treaties", []) as Array
		relation_parts.append("%s · standing %d · %s · %d treaties" % [
			polity_name,
			int(relation.get("standing", 0)),
			str(relation.get("stance", "unrecorded")),
			treaties.size()
		])
	if relation_parts.is_empty():
		return ""
	var heading: String = "LIVE POLITY RELATION: " if relation_parts.size() == 1 else "LIVE POLITY RELATIONS: "
	return heading + _join_landmark_parts(relation_parts, " | ")


static func _format_deep_reach_survey_context() -> String:
	var layer_names: Array[String] = [
		"Broken Crown", "Black Flumes", "Sunken Veins", "Iron Veins", "Crownless Deep"
	]
	var survey: Array = CampaignState.deep_reach_survey_pct
	var parts: PackedStringArray = PackedStringArray()
	for index: int in range(mini(layer_names.size(), survey.size())):
		parts.append("%s %d%%" % [layer_names[index], clampi(int(survey[index]), 0, 100)])
	return _join_landmark_parts(parts, " · ")


static func _join_landmark_parts(parts: PackedStringArray, delimiter: String) -> String:
	var combined: String = ""
	for index: int in range(parts.size()):
		if index > 0:
			combined += delimiter
		combined += parts[index]
	return combined


static func _format_active_march_context() -> String:
	var target_id: String = CampaignState.march_target_id
	if target_id.is_empty():
		return "ACTIVE MARCH: No movement order is currently underway."
	var target: Dictionary = Vault.settlements_by_id.get(target_id, {}) as Dictionary
	var target_name: String = str(target.get("name", target_id))
	var progress_pct: int = roundi(clampf(CampaignState.march_progress, 0.0, 1.0) * 100.0)
	return "ACTIVE MARCH: %s · %d%% of current leg · %d route hop(s) queued." % [
		target_name,
		progress_pct,
		CampaignState.active_march_path.size()
	]



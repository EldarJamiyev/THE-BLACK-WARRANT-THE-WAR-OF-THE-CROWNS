extends RefCounted
## ParleyOffline — Offline grounded parley response generator.

static func generate_offline_parley_reply(cs: Node, character: Dictionary, player_line: String, topic_key: String = "") -> String:
	if cs.polity_relations.is_empty():
		cs._init_strategy_state()
	var cid: String = str(character.get("id", ""))
	var cname: String = str(character.get("name", "Councilor")).strip_edges()
	var role_raw: String = str(character.get("title", character.get("role", "House Officer"))).strip_edges()
	var role: String = role_raw.replace("_", " ").capitalize() if not role_raw.contains(" ") else role_raw
	var polity_id: String = str(character.get("polityId", "garamov_domain"))
	var trust: int = cs.get_character_trust(cid)
	var q: String = player_line.strip_edges().to_lower()
	var key: String = topic_key.strip_edges().to_lower()

	if cid in ["darius_varkhan", "roderic_vael"] and (key == "iron_trinity" or q.contains("iron trinity") or q.contains("road mandate") or q.contains("rivalry")):
		return cs._iron_trinity_parley_reply(cid)

	if cid in ["aurelian_ix", "halric_sorne"] and (key == "sanctuary_cold_war" or q.contains("where was god") or q.contains("sanctuary") or q.contains("field names ledger")):
		return cs._sanctuary_cold_war_parley_reply(cid)
	if cid in ["maelin_thornhart", "othmar_veyrmark", "aurelian_ix"] and (key == "three_seal_crisis" or q.contains("three-seal crisis") or q.contains("three seal guarantee")):
		return cs._three_seal_crisis_parley_reply(cid)
	if cid == "odran_voss" and (key == "odran_nhal_rivalry" or q.contains("severic nhal") or q.contains("same source twice") or q.contains("ledger war")):
		return cs._odran_nhal_parley_reply()
	if cid in ["kerran_vale", "odran_voss", "serella_garamov"] and (
		key in ["custody_rivalry", "unobserved_handover"] or
		q.contains("unobserved handover") or q.contains("kerran vale") or
		q.contains("the iron writ") or q.contains("field names ledger") or
		q.contains("erased compact") or q.contains("dormant succession writ") or
		q.contains("why do you support odran") or q.contains("support odran")
	):
		return cs._custody_rivalry_parley_reply(cid, q)
	if cid in ["mahir_qadren", "lucien_veyne", "corvin_garamov", "tristan_valehart", "isolde_fenwick", "mathias_wrenford", "seraphine_varkhan", "nadir_varkhan", "orren_thornhart", "corin_avarenne", "beatrice_fenwick", "ysoria_vale", "nella_reed", "rhela_taryn"] and (key == "black_stair_rivalry" or q.contains("black stair") or q.contains("greybridge") or q.contains("ashen stair") or q.contains("frostgate") or q.contains("the sword that reads")):
		return cs._black_stair_rivalry_parley_reply(cid)
	if cid in ["aliya_jamiyeva", "serella_garamov"] and (key == "eighth_measure" or q.contains("the eighth measure") or q.contains("recipient receipt") or q.contains("hamlet provision")):
		return cs._eighth_measure_parley_reply(cid)
	if cid in ["aliya_jamiyeva", "eldar_garamov", "mara_venn"] and (key == "aliya_salt_mire" or q.contains("salt-mire") or q.contains("salt mire") or q.contains("red ford") or q.contains("red-ford") or q.contains("custody extract")):
		return cs._aliya_salt_mire_parley_reply(cid)
	if cid in ["isolde_valemont", "maerwynn_solmere"] and (key in ["valedorn_rivalry", "valedorn_succession"] or q.contains("the lion and the ledger war") or q.contains("rivalry") or q.contains("elder-line") or q.contains("solmere") or q.contains("maerwynn") or q.contains("isolde") or q.contains("valedorn")):
		return cs._valedorn_rivalry_parley_reply(cid)
	if cid in ["hakon_strom", "elsbeth_goldmere", "ysra_hald", "talia_ordel", "mina_pell", "verena_bargewell", "jorin_vass"] and (key == "four_ledgers" or q.contains("four ledgers") or q.contains("black certificate") or q.contains("grain blockade") or q.contains("iron boom") or q.contains("goldmere warrant")):
		return cs._four_ledgers_parley_reply(cid)

	if ["seraphine_ashford", "amara_garam", "odran_voss", "zarek_shivergaol", "corvin_garamov", "torren_reed", "sela_fen"].has(cid) and (key == "six_character_cycle" or q.contains("winter ledger") or q.contains("bitterglass warden") or q.contains("crowglass patrol") or q.contains("the iron hoof")):
		return cs._six_character_cycle_parley_reply(cid)
	if ["bastian_harrow", "evelyne_marcell", "gareth_blackthorn", "halric_voss", "brenna_wolfwalker", "aldous_barrowman", "roland_ashcombe", "tristan_valehart"].has(cid) and (key == "winter_broken_measures" or q.contains("winter of broken measures") or q.contains("damp hay") or q.contains("usable grain") or q.contains("whitebarrow restitution")):
		return cs._winter_broken_measures_parley_reply(cid)
	if cid == "cassian_garamov" and (key == "cassian_inquiry" or q.contains("severic") or q.contains("veiled court") or q.contains("promissory") or q.contains("4,200") or q.contains("surety") or q.contains("secret debt")):
		return cs._cassian_inquiry_parley_reply()
	if key == "household_story":
		match cid:
			"beatrice_fenwick": return "Beatrice checks the seating plan once more: \"Precedence should make a guest's place clear, not make a lesser guest feel lesser. If the order is wrong, I will correct it openly rather than disguise the error.\""
			"ysoria_vale": return "Ysoria closes the book with one finger marking the page: \"A line of poetry may change the temperature of a room. It cannot authenticate a charter or make a promise on behalf of the House.\""
			"nella_reed": return "Nella notices the loosened glove seam before the receiving bell: \"I can mend what is in my hands and ask for the minutes I need. I cannot make a physician's decision or change the order of the reception.\""
			"serella_garamov": return "Serella closes the register: \"Twelve names belong on the page. None is an office, and none owns another. I will distinguish what I saw at Frostgate from what I was told.\""
			"eldar_garamov": return "Eldar sets the family seal beside the map: \"My siblings may advise me, oppose my judgement and refuse my plan. Their names do not command the Banner; my office does not command their lives.\""
			"banu_garamov": return "Banu studies the road sketch: \"Tell me who cannot travel unaided before you count wagons. A safe road is only safe for the people it can carry.\""
			"gunay_garamov": return "Gunay taps the ledger: \"The arithmetic is correct. The assumption about who bears the risk is not. Recalculate it with the households included.\""
			"damir_garamov": return "Damir checks the gate receipt: \"I inspect readiness; I do not command the garrison. If the wall is sound, the measurements will show it without my title.\""
			"togrul_garamov": return "Toğrul lowers his voice: \"Gunay saved me. That is true. It does not mean she belongs to my guilt, and I know she would tell me so.\""
			"zarifa_garamov": return "Zarifa turns the contract over: \"The price is favourable. The delivery clause is not. Do not confuse a signed promise with grain already in the storehouse.\""
			"rashad_garamov": return "Rashad smiles without warmth: \"I can tell you which gate the rumour passed through. I cannot tell you whether the man who paid for it was honest.\""
			"nargiz_garamov": return "Nargiz rests a finger on the household list: \"A reserve is not relief until a family can reach it. Show me the route and the person responsible.\""
			"shabnam_garamov": return "Shabnam keeps the vial against the light: \"An altered seal is a question, not a verdict. Preserve the sample and let the physician examine it.\""
			"farid_garamov": return "Farid smiles: \"A meeting is not an agreement, and an invitation is not a treaty. Let me open the door; let the proper envoy seal the terms.\""
			"gamar_garamov": return "Gamar traces the ridge: \"The ink says the pass is open. The ground says it washed out yesterday. Verify it before the wagons move.\""
	if key == "academy_lesson":
		match cid:
			"edran_thalen": return "Edran sets the examination board flat: \"Eleven strong marks do not erase the twelfth. An honest weakness can be taught; a false pass only conceals it.\""
			"darian_garamov": return "Darian glances at the blunted practice sword: \"I won the points. I did not become Garrick Vane, and I know the difference. Show me the part of my footwork that still fails.\""

	# Preserve Eldar's established Dawn Watch opening without short-circuiting
	# authored topic replies or the public-safe bearings used for ordinary questions.
	if cid == "eldar_garamov" and q.is_empty() and key.is_empty():
		return "\"Honour without vanity. Strength without arrogance. Loyalty without blindness.\" Grand Duke Eldar Garamov reviews the 565-kilometer frontier ledger (Watch Readiness %d%% · Academy Tier %d) with unhurried precision." % [
			cs.watch_station_readiness, cs.academy_training_level
		]

	var tone_phrase: String = "with steadfast loyalty" if trust >= 80 else ("with measured respect" if trust >= 50 else "with guarded caution")
	var rel: Dictionary = cs.polity_relations.get(polity_id, {}) as Dictionary
	var treaties: Array = rel.get("treaties", []) as Array
	var treaty_summary: String = ""
	if not treaties.is_empty():
		var labels: Array[String] = []
		for t_var: Variant in treaties:
			var tspec: Dictionary = cs.strategy_engine.get_treaty_spec(str(t_var))
			labels.append(str(tspec.get("label", str(t_var))))
		treaty_summary = " Our sealed %s with %s remains in force." % [", ".join(labels), Vault.get_polity_name(polity_id)]

	# Clean complete-sentence helper (never dumps raw [Archive — ...] or cuts off mid-word!)
	var epistemic: Dictionary = cs.get_character_epistemic(cid)
	var facts: Array = epistemic.get("facts", []) as Array
	var beliefs: Array = epistemic.get("beliefs", []) as Array

	# Clean opening audience greeting (distinct sovereign voice for foreign monarchs & leaders — zero generic winter-grain copy-paste!)
	if q.is_empty() and key.is_empty():
		var clean_quote: String = cs._sanitize_complete_sentence(str(character.get("quote", "")))
		if not clean_quote.is_empty():
			return "%s inclines their head %s in the candlelight:\n\"%s\"" % [
				cname, tone_phrase, clean_quote
			]
		var pname_open: String = Vault.get_polity_name(polity_id)
		if cid.contains("darius") or cid.contains("varkhan") or polity_id == "ashen":
			return "%s regards Blackthorne's envoy from the iron throne of Aurevannis %s:\n\"The Ashen Empire measures northern dukes by frontier steel and treaties kept in ink—not courtly flatteries, Grand Duke Garamov.\"" % [cname, tone_phrase]
		elif polity_id == "valedorn":
			return "%s speaks from the vacant shadow of Valedorn's High Throne %s:\n\"With King Aldric III gone, every Elector seal carries the weight of succession. Speak plainly of what House Garamov intends.\"" % [cname, tone_phrase]
		elif polity_id == "garam":
			return "%s greets you %s beneath the pine-and-iron banners of Rimegard:\n\"Garam watches the northern passes closely this late autumn; open roads and kept oaths bind our two houses.\"" % [cname, tone_phrase]
		elif polity_id == "khagan" or polity_id.contains("steppe"):
			return "%s receives your dispatch %s from the eastern steppe roads:\n\"Caravans between Altai-Bazar and the western marches prize certainty over crowns. Name the compact you propose.\"" % [cname, tone_phrase]
		elif polity_id != "garamov_domain":
			return "%s meets your envoy %s on behalf of %s:\n\"Word of Blackthorne's closed frontier travels far. State the writ %s should weigh before winter seals the roads.\"" % [cname, tone_phrase, pname_open, pname_open]
		var raw_open: String = str(beliefs[0]) if not beliefs.is_empty() else (str(facts[0]) if not facts.is_empty() else "The candlelit chamber is yours, Your Sovereign Highness. Name the writ or ledger you wish examined.")
		return "%s greets you %s:\n\"%s\"" % [
			cname, tone_phrase, cs._sanitize_complete_sentence(raw_open)
		]

	# Explicit topic-chip routing (guarantees zero duplicate replies across distinct chips)
	if key == "jurisdiction":
		var office_scope: String = cs.get_character_jurisdiction(cid)
		if office_scope.is_empty():
			return "%s states that the current record grants no additional authority beyond the registered office." % cname
		return "%s states the boundary plainly: %s" % [cname, office_scope]
	if key == "winter_grain" or q.contains("grain") or q.contains("winter") or q.contains("supply") or q.contains("convoy"):
		return "%s sets a hand on the granary tally %s: \"Blackthorne vaults currently hold %s tonnes of winter grain against %s, while Goldmere convoys remain guarded along the southern road.%s\"" % [
			cname, tone_phrase, UITokens.format_int(cs.winter_grain_t), cs.season, treaty_summary
		] + cs._winter_ledger_parley_note(cid)
	if key == "high_throne" or q.contains("elector") or q.contains("throne") or q.contains("valedorn") or q.contains("crown"):
		return "%s answers %s before Eldar's stature: \"Four of the Seven Elector offices are required by law; %d formal recognitions are recorded, and petitions or diplomatic regard are not votes.%s Valedorn watches whether we bring lawful order rather than usurpation.\"" % [
			cname, tone_phrase, cs.electors_pledged, treaty_summary
		]
	if key == "deep_reach" or q.contains("deep reach") or q.contains("korvin") or q.contains("tunnel") or q.contains("strata"):
		return "%s lowers their voice %s: \"Master Engineer Korvin Varga keeps all five engineering strata disciplined and lawful under your writ—zero registered entrances inside our surveyed Domain, and Widow's Notch stays sealed stone.\"" % [
			cname, tone_phrase
		]
	if key == "black_banner" or q.contains("banner") or q.contains("readiness") or q.contains("watch") or q.contains("frontier") or q.contains("war") or q.contains("army"):
		return "%s meets Eldar's gaze %s: \"%d sworn men of the central Black Banner cadre stand ready at arms (%d sworn across the Domain), reinforced by %d Wardens across 31 watch stations at %d%% readiness and Blackthorne Academy Tier %d.\"" % [
			cname, tone_phrase, cs.black_banner_active, cs.black_banner_sworn, cs.domain_wardens, cs.watch_station_readiness, cs.academy_training_level
		]
	if q.contains("treaty") or q.contains("compact") or q.contains("diploma") or q.contains("trade") or q.contains("ashen") or q.contains("aurevannis"):
		var stance_txt: String = str(rel.get("stance", "Neutral"))
		return "%s speaks %s: \"%s currently stands %s toward Blackthorne while Aurevannis presses its own winter designs across the southern marches.%s\"" % [
			cname, tone_phrase, Vault.get_polity_name(polity_id), stance_txt, treaty_summary
		]
	if q.contains("academy") or q.contains("thalen") or q.contains("drill"):
		return "%s answers %s: \"Blackthorne Academy stands at Tier %d under Master Edran Thalen (%d cadets drilled), forging disciplined officers for our 565 km frontier.\"" % [
			cname, tone_phrase, cs.academy_training_level, cs.strategy_engine.academy_cadets_trained
		]
	var q_clean: String = q.replace("!", "").replace("?", "").replace(".", "").replace(",", "").strip_edges()
	var is_greeting: bool = (
		q_clean == "hi" or q_clean == "hii" or q_clean == "hiii" or q_clean == "hey" or q_clean == "heyy"
		or q_clean == "hello" or q_clean == "hail" or q_clean == "greetings"
		or q_clean.begins_with("hi ") or q_clean.begins_with("hey ") or q_clean.begins_with("hello ")
		or q_clean.begins_with("hail ") or q_clean.begins_with("greetings ")
		or q_clean.contains("good morning") or q_clean.contains("good morrow") or q_clean.contains("good evening")
	)
	if is_greeting:
		return "%s bows %s: \"Dawn Watch upon you, Your Sovereign Highness. The hour stands at %02d:00 on Day %d of %s—speak your command for Blackthorne Keep and it shall be carried out.\"" % [
			cname, tone_phrase, cs.hour_of_day, cs.campaign_day, cs.season
		]

	# Public-safe literary bearings personalize otherwise-unmatched parley without
	# exposing private motives, author-only material or untriggered story branches.
	var public_bearing: Dictionary = Vault.get_character_narrative_profile(cid)
	if not public_bearing.is_empty():
		var public_mandate: String = str(public_bearing.get("publicMandate", "")).strip_edges().trim_suffix(".")
		var independent_priority: String = str(public_bearing.get("independentPriority", "")).strip_edges().trim_suffix(".")
		var visible_pressure: String = str(public_bearing.get("visiblePressure", "")).strip_edges().trim_suffix(".")
		var decision_approach: String = str(public_bearing.get("decisionApproach", "")).strip_edges().trim_suffix(".")
		if not public_mandate.is_empty() and not independent_priority.is_empty() and not visible_pressure.is_empty() and not decision_approach.is_empty():
			return "%s considers the question %s: \"My public mandate: %s. My present priority: %s. The immediate pressure: %s. My decision approach: %s. Bring me a specific event or record, and I will answer within what can be established.\"" % [
				cname, tone_phrase, public_mandate, independent_priority, visible_pressure, decision_approach
			]

	# Preserve the established fallback for records without an approved public bearing.
	return "%s inclines their head %s over the parchment ledger: \"Your meaning on '%s' is unclear, Your Sovereign Highness—ask of winter grain, the Seven Electors, the Black Banner, treaties, or Korvin Varga's Deep Reach.\"" % [
		cname, tone_phrase, player_line.strip_edges().substr(0, 42)
	]

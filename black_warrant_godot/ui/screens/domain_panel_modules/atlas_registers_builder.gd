extends RefCounted
## AtlasRegistersBuilder — Append read-only encyclopedia/governance/calendar registers to Realm Almanac.

static func format_items(items: Array) -> String:
	var lines: PackedStringArray = PackedStringArray()
	for item: Variant in items:
		lines.append(str(item))
	return "\n".join(lines)

static func add_atlas_detail(parent: VBoxContainer, heading: String, detail: String) -> void:
	if detail.strip_edges().is_empty():
		return
	var lbl := Label.new()
	lbl.text = "%s\n%s" % [heading, detail]
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(lbl, 11, UITokens.INK_DARK)
	parent.add_child(lbl)

static func append_atlas_registers(parent: VBoxContainer) -> void:
	var atlas: Dictionary = Vault.civilization_atlas
	var calendar: Dictionary = atlas.get("calendar", {}) as Dictionary
	var month_names: Array = calendar.get("months", []) as Array
	var calendar_hdr := SectionHeader.new()
	parent.add_child(calendar_hdr)
	calendar_hdr.configure("CAMPAIGN RECKONING", "RELATIVE SIMULATION CALENDAR · NO ABSOLUTE HISTORICAL YEAR ASSIGNED", false)
	var calendar_lbl := Label.new()
	calendar_lbl.text = "%d-day campaign year · four %d-day seasons · %d named months and one intercalary day. Opening: %s %d · %s · %02d:00. The campaign clock does not rewrite historical dates, birthdays or pre-opening regnal years." % [
		int(calendar.get("daysPerYear", 365)), int(calendar.get("daysPerSeason", 91)), month_names.size(),
		str((calendar.get("openingDate", {}) as Dictionary).get("month", "Redleaf")),
		int((calendar.get("openingDate", {}) as Dictionary).get("day", 1)),
		str((calendar.get("openingDate", {}) as Dictionary).get("season", "Late Autumn")),
		int((calendar.get("openingDate", {}) as Dictionary).get("hour", 6))
	]
	calendar_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(calendar_lbl, 11, UITokens.INK_DARK, true)
	parent.add_child(calendar_lbl)

	var geography: Array = atlas.get("geographicFeatures", []) as Array
	var geo_hdr := SectionHeader.new()
	parent.add_child(geo_hdr)
	geo_hdr.configure("NAMED WATERWAYS & COASTAL FEATURES", "%d REGIONAL GAZETTEER ENTRIES · NO UNSURVEYED COORDINATES OR ROUTES CREATED" % geography.size(), false)
	for fv: Variant in geography:
		if typeof(fv) == TYPE_DICTIONARY:
			var f: Dictionary = fv as Dictionary
			var fl := Label.new()
			fl.text = "%s · %s / %s\n%s\n%s" % [str(f.get("name", "Unnamed feature")).to_upper(), str(f.get("type", "feature")).replace("_", " ").to_upper(), str(f.get("region", "region not recorded")), str(f.get("role", "")), str(f.get("geometryStatus", "No coordinate status recorded."))]
			fl.autowrap_mode = TextServer.AUTOWRAP_WORD
			UITokens.style_serif_label(fl, 11, UITokens.INK_DARK)
			parent.add_child(fl)

	var languages: Array = atlas.get("languages", []) as Array
	var lhdr := SectionHeader.new()
	parent.add_child(lhdr)
	lhdr.configure("LANGUAGES, DIALECTS & SCRIBAL REGISTERS", "%d DISTINCT LANGUAGE SEEDS · TRANSLATION UNCERTAINTY RETAINED" % languages.size(), false)
	for lv: Variant in languages:
		if typeof(lv) == TYPE_DICTIONARY:
			var ld: Dictionary = lv as Dictionary
			add_atlas_detail(parent, str(ld.get("name", "Uncatalogued tongue")) + " · " + str(ld.get("status", "")), str(ld.get("note", "")))

	var civic: Dictionary = atlas.get("smallfolkAndCivicLife", {}) as Dictionary
	var chdr := SectionHeader.new()
	parent.add_child(chdr)
	chdr.configure("SMALLFOLK, GUILDS & THE LIFE OF SETTLEMENTS", "CIVIC PRESSURES ARE GROUNDED IN LOCAL CONDITIONS · NO DEFAULT PUBLIC-OPINION SCORE", false)
	add_atlas_detail(parent, "OCCUPATIONS", str(civic.get("occupations", [])))
	add_atlas_detail(parent, "PRESSURE CHANNELS", str(civic.get("pressureChannels", [])))
	add_atlas_detail(parent, "SIMULATION RULE", str(civic.get("rule", "")))

	var maritime: Dictionary = atlas.get("maritimeDoctrine", {}) as Dictionary
	var mhdr := SectionHeader.new()
	parent.add_child(mhdr)
	mhdr.configure("SKELD & THE MARITIME REALMS · SEA LAW AND FLEETS", "VESSEL CLASSES, HARBOUR JURISDICTION & PHYSICAL NAVAL LIMITS", false)
	for vv: Variant in maritime.get("vesselTypes", []) as Array:
		if typeof(vv) == TYPE_DICTIONARY:
			var vd: Dictionary = vv as Dictionary
			add_atlas_detail(parent, str(vd.get("name", "Vessel")) + " · " + str(vd.get("role", "")), str(vd.get("limits", "")))
	add_atlas_detail(parent, "NAVAL COMBAT FACTORS", str(maritime.get("combatFactors", [])))
	add_atlas_detail(parent, "MARITIME LEGAL DISTINCTIONS", str(maritime.get("legalDistinctions", [])))
	add_atlas_detail(parent, "NAVAL GEOGRAPHY RULE", str(maritime.get("rule", "")))

	var institutions: Array = atlas.get("institutions", []) as Array
	var ihdr := SectionHeader.new()
	parent.add_child(ihdr)
	ihdr.configure("SCHOLARLY, CIVIC & HOUSEHOLD INSTITUTIONS", "%d SOURCE-BOUNDED INSTITUTIONAL ENTRIES" % institutions.size(), false)
	for iv: Variant in institutions:
		if typeof(iv) == TYPE_DICTIONARY:
			var inst: Dictionary = iv as Dictionary
			add_atlas_detail(parent, str(inst.get("name", "Institution")) + " · " + str(inst.get("type", "")), str(inst.get("scope", "")) + " LIMIT: " + str(inst.get("limits", "")) + " GAMEPLAY: " + str(inst.get("gameplayUse", "")))

	var laws: Array = atlas.get("legalCustoms", []) as Array
	var lawhdr := SectionHeader.new()
	parent.add_child(lawhdr)
	lawhdr.configure("MARRIAGE, GUEST RIGHT & LEGAL CUSTOMS", "%d CUSTOMS WITH EXPLICIT JURISDICTIONAL LIMITS" % laws.size(), false)
	for lawv: Variant in laws:
		if typeof(lawv) == TYPE_DICTIONARY:
			var law: Dictionary = lawv as Dictionary
			add_atlas_detail(parent, str(law.get("name", "Custom")), str(law.get("scope", "")) + " LIMIT: " + str(law.get("limits", "")))

	var houses: Array = atlas.get("minorHouses", []) as Array
	var hhdr := SectionHeader.new()
	parent.add_child(hhdr)
	hhdr.configure("MINOR HOUSES & HERALDRY", "%d HOUSE OR CLAN REFERENCES · NO UNREGISTERED SEATS OR TROOPS" % houses.size(), false)
	for hv: Variant in houses:
		if typeof(hv) == TYPE_DICTIONARY:
			var h: Dictionary = hv as Dictionary
			add_atlas_detail(parent, str(h.get("name", "House")) + " · " + str(h.get("rank", "")), "Words: " + str(h.get("words", "")) + " Arms: " + str(h.get("arms", "")) + " Seat: " + str(h.get("seatStatus", "")) + " " + str(h.get("limits", "")))

	var ballads: Array = atlas.get("ballads", []) as Array
	var shdr := SectionHeader.new()
	parent.add_child(shdr)
	shdr.configure("BALLADS & THE MEMORY OF THE REALMS", "%d ORIGINAL IN-WORLD SONG TRADITIONS · NO EXISTING MUSIC FILES REPLACED" % ballads.size(), false)
	for bv: Variant in ballads:
		if typeof(bv) == TYPE_DICTIONARY:
			var b: Dictionary = bv as Dictionary
			add_atlas_detail(parent, str(b.get("title", "Ballad")) + " · " + str(b.get("tradition", "")), str(b.get("use", "")) + " " + str(b.get("status", "")))

	var banking: Dictionary = atlas.get("bankingAndCredit", {}) as Dictionary
	var bhdr := SectionHeader.new()
	parent.add_child(bhdr)
	bhdr.configure("BANKING HOUSES, CREDIT & SOVEREIGN DEBT", "COMPETING INSTITUTIONS · NO CONTINENT-WIDE MONOPOLY", false)
	add_atlas_detail(parent, str(banking.get("title", "Banking and Credit")), str(banking.get("institutions", "")))
	add_atlas_detail(parent, "RECORDED INSTRUMENTS", str(banking.get("instruments", [])))
	add_atlas_detail(parent, "CREDIT RULES", str(banking.get("gameplayRules", [])))
	add_atlas_detail(parent, "FISCAL GUARDRAILS", str(banking.get("guardrails", "")))

	var intel: Dictionary = atlas.get("intelligenceAndEvidence", {}) as Dictionary
	var inhdr := SectionHeader.new()
	parent.add_child(inhdr)
	inhdr.configure("HUMAN INTELLIGENCE & EVIDENCE", "SOURCE ACCESS, MOTIVE, EXPOSURE AND INDEPENDENT CUSTODY", false)
	add_atlas_detail(parent, str(intel.get("title", "Intelligence and Evidence")), str(intel.get("sources", [])))
	add_atlas_detail(parent, "EVIDENCE RULES", str(intel.get("rules", [])))
	add_atlas_detail(parent, "EXISTING GAMEPLAY", str(intel.get("gameplayUse", "")))
	add_atlas_detail(parent, "INTELLIGENCE GUARDRAILS", str(intel.get("guardrails", "")))

	var health: Dictionary = atlas.get("publicHealthAndRecovery", {}) as Dictionary
	var hthdr := SectionHeader.new()
	parent.add_child(hthdr)
	hthdr.configure("MEDICINE, DISEASE & QUARANTINE", "PUBLIC HEALTH REFERENCE · NO OUTBREAK IS AUTOMATICALLY ACTIVE", false)
	add_atlas_detail(parent, str(health.get("title", "Public Health")), str(health.get("carePrinciples", [])))
	add_atlas_detail(parent, "OUTBREAK RULES", str(health.get("outbreakRules", [])))
	add_atlas_detail(parent, "GAMEPLAY BOUNDARY", str(health.get("gameplayUse", "")))
	add_atlas_detail(parent, "MEDICAL GUARDRAILS", str(health.get("guardrails", "")))

	var occ: Dictionary = atlas.get("warAndOccupation", {}) as Dictionary
	var ohdr := SectionHeader.new()
	parent.add_child(ohdr)
	ohdr.configure("WAR, SURRENDER & OCCUPATION", "VICTORY IS NOT THE SAME AS LAWFUL TERRITORIAL CONTROL", false)
	add_atlas_detail(parent, str(occ.get("title", "Occupation")), str(occ.get("stages", [])))
	add_atlas_detail(parent, "ADMINISTRATION PRINCIPLES", str(occ.get("principles", [])))
	add_atlas_detail(parent, "GAMEPLAY INTEGRATION", str(occ.get("gameplayUse", "")))
	add_atlas_detail(parent, "OCCUPATION GUARDRAILS", str(occ.get("guardrails", "")))

	var legit: Dictionary = atlas.get("legitimacyAndPublicConfidence", {}) as Dictionary
	var lghdr := SectionHeader.new()
	parent.add_child(lghdr)
	lghdr.configure("LEGITIMACY & PUBLIC CONFIDENCE", "LAWFUL TITLE, CONSENT, SUPPORT AND FEAR ARE DISTINCT", false)
	for mv: Variant in legit.get("distinctMeasures", []) as Array:
		if typeof(mv) == TYPE_DICTIONARY:
			var m: Dictionary = mv as Dictionary
			add_atlas_detail(parent, str(m.get("label", "Measure")), str(m.get("meaning", "")))
	add_atlas_detail(parent, "POLITICAL RULES", str(legit.get("rules", "")))
	add_atlas_detail(parent, "SUCCESSION GUARDRAILS", str(legit.get("guardrails", "")))

	var gov: Dictionary = atlas.get("governanceAndSocialControl", {}) as Dictionary
	var ghdr := SectionHeader.new()
	parent.add_child(ghdr)
	ghdr.configure("GOVERNANCE & SOCIAL CONTROL", "13 SOURCE-BOUNDED POLITY PROFILES · NO UNIVERSAL FEAR OR POPULARITY SCORE", false)
	add_atlas_detail(parent, str(gov.get("title", "The Measure of Rule")), str(gov.get("editorialStatus", "")))
	for dv: Variant in gov.get("dimensions", []) as Array:
		if dv is Dictionary:
			var d: Dictionary = dv as Dictionary
			add_atlas_detail(parent, str(d.get("label", "Governance dimension")), str(d.get("meaning", "")))
	var mechs: Array = gov.get("mechanisms", []) as Array
	var mchdr := SectionHeader.new()
	parent.add_child(mchdr)
	mchdr.configure("METHODS OF POWER & SOCIAL CONTROL", "%d DISTINCT MECHANISMS · SOURCE EVIDENCE REQUIRED" % mechs.size(), false)
	for mv2: Variant in mechs:
		if mv2 is Dictionary:
			var m2: Dictionary = mv2 as Dictionary
			add_atlas_detail(parent, str(m2.get("label", "Method")), str(m2.get("description", "")))
	add_atlas_detail(parent, "LIVE GAMEPLAY RULES", format_items(gov.get("gameplayRules", []) as Array))
	add_atlas_detail(parent, "GOVERNANCE GUARDRAILS", format_items(gov.get("guardrails", []) as Array))
	for locv: Variant in gov.get("localAuthorities", []) as Array:
		if locv is Dictionary:
			var loc: Dictionary = locv as Dictionary
			var lp: Dictionary = Vault.characters_by_id.get(str(loc.get("characterId", "")), {}) as Dictionary
			add_atlas_detail(parent, "BOUNDED LOCAL AUTHORITY · " + str(lp.get("name", "Existing local office")), str(loc.get("authorityStatus", "")) + "\n" + str(loc.get("methodSummary", "")) + "\nLIMITS: " + format_items(loc.get("limits", []) as Array))
	for clv: Variant in gov.get("politicalClaimants", []) as Array:
		if clv is Dictionary:
			var cl: Dictionary = clv as Dictionary
			var cp: Dictionary = Vault.characters_by_id.get(str(cl.get("characterId", "")), {}) as Dictionary
			add_atlas_detail(parent, "VALEDORN CLAIMANT · " + str(cp.get("name", "Existing claimant")), str(cl.get("status", "")) + "\n" + str(cl.get("politicalLogic", "")) + "\nLIMIT: " + str(cl.get("limit", "")))

	var hist: Dictionary = atlas.get("historicalMemory", {}) as Dictionary
	var hishdr := SectionHeader.new()
	parent.add_child(hishdr)
	hishdr.configure("HISTORICAL ENCYCLOPEDIA & COMPETING ACCOUNTS", "LIMITED VIEWPOINTS · PROVENANCE · DISPUTED INTERPRETATION", false)
	add_atlas_detail(parent, str(hist.get("title", "Historical Memory")), str(hist.get("traditions", [])))
	add_atlas_detail(parent, "EDITORIAL RULES", str(hist.get("editorialRules", [])))
	add_atlas_detail(parent, "ARCHIVE RELATIONSHIP", str(hist.get("gameplayUse", "")))
	add_atlas_detail(parent, "HISTORICAL GUARDRAIL", str(hist.get("guardrails", "")))

	var frontier: Dictionary = atlas.get("frontierScenario", {}) as Dictionary
	var frhdr := SectionHeader.new()
	parent.add_child(frhdr)
	frhdr.configure(str(frontier.get("title", "Northern Frontier Scenario")).to_upper(), str(frontier.get("status", "Unclassified")), false)
	add_atlas_detail(parent, "SCENARIO PREMISE", str(frontier.get("premise", "")) + " PRESSURES: " + str(frontier.get("possiblePressures", [])) + " SUPERNATURAL RULE: " + str(frontier.get("supernaturalRule", "")) + " ACTIVATION: " + str(frontier.get("activationRule", "")))

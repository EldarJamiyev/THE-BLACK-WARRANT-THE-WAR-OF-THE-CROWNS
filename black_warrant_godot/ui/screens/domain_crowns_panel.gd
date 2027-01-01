class_name DomainCrownsPanel
extends VBoxContainer

signal open_character_requested(character_id: String)
signal locate_settlement_requested(settlement_id: String)

const VALEDORN_CLAIM_DOCKET: Array[Dictionary] = [
	{"character_id":"isolde_valemont","basis":"Incumbency · continuity of palace office","case":"Queen Isolde holds the royal seat and the working machinery of the capital: palace offices, seals, magistracy and administration. Continuity gives her practical authority, but possession of the apparatus does not by itself settle the permanent succession.","test":"Distinguish lawful continuity of office from a final hereditary or constitutional title; establish the scope of each emergency act and the consent it requires."},
	{"character_id":"edric_aldricson","basis":"Direct hereditary claim · Last Testament","case":"Prince Edric is Aldric III's surviving legitimate son. His direct hereditary position is established; the legal effect of the King's Last Testament and the supporting evidence still require authentication and examination.","test":"Authenticate the document, its provenance, custody, seal and text; then determine its lawful effect. Parentage is not a substitute for document authentication or the recognition process."},
	{"character_id":"roderic_vael","basis":"Centralized order · enforceable authority","case":"Duke Roderic argues that divided command and competing jurisdictions leave Valedorn unable to defend itself or enforce common law. His model promises enforceable order while raising serious questions about consent and regional liberty.","test":"Separate military capacity from lawful title; define what authority would be centralized, who consents, what limits remain and how local rights can be enforced."},
	{"character_id":"maerwynn_solmere","basis":"Disputed elder line · archival charter","case":"Lady Maerwynn traces her descent to an older branch of the royal dynasty. Her supporters hold family records and an ancient charter, but scholars dispute the charter's provenance, authenticity and legal meaning.","test":"Examine the original evidence and chain of custody without treating an old seal, family tradition or copied text as self-authenticating."},
	{"character_id":"tomas_veyr","basis":"Civic reform · chartered towns and guilds","case":"Prince Tomas draws support from chartered towns, guilds, merchants, veterans and reform-minded nobles. Their common grievances do not mean they agree on every remedy, and his disputed cadet connection is separate from his civic programme.","test":"Establish who has granted each mandate, which constituencies are represented and whether proposed rights can be enforced beyond a public promise."}
]

const STORY_EVIDENCE_DOCKET: Array[Dictionary] = [
	{"title":"HOLLOW CROWN · THE UNCONFIRMED CASTELLAN","status":"Identity and present authority unconfirmed","detail":"Vhalzareth's entry remains unconfirmed and establishes no verified present ruler or chain of command. Hollow Crown Citadel is a stronghold historically associated with the ancient Ashen Host, not an eighth empire or a verified sovereign state. The record does not establish Vhalzareth's living identity, government, population, territorial sovereignty or control of the Veiled Court.","character_ids":["vhalzareth"],"location_id":"hollow_crown_citadel","location_label":"Hollow Crown Citadel · existing stronghold"},
	{"title":"THE VEILED COURT · COMPARTMENTED KNOWLEDGE","status":"Known association · upper hierarchy unresolved","detail":"Master Severic Nhal is associated with the Veiled Court, but its upper hierarchy and patrons remain unverified; no evidence establishes control by Hollow Crown or a single empire. Odran Voss runs a separate human-source network for Eldar. Cassian Garamov's documented collusion is a bounded private matter, not proof that his family, the Black Banner or every intermediary belongs to one hierarchy.","character_ids":["severic_nhal","odran_voss","cassian_garamov"]},
	{"title":"NORTHERN ARCHIPELAGO · RESEARCH HORIZON","status":"Unverified geography · no confirmed contact","detail":"The Northern Archipelago remains a research horizon beyond the Monolith's recorded frontier. Its outline, named islands, settlements, routes, polity and contact communities are unverified; no fleet, garrison, resource pool or surviving prehistoric species is established as a Campaign Day 1 fact. Do not confuse this horizon with Skeld's known 35-island Western Archipelago around Kraken's Reach.","character_ids":[],"location_id":"the_monolith","location_label":"The Monolith · existing frontier reference"},
	{"title":"BLACKTHORNE KEEP · THE HOUSEHOLD OFFICE","status":"Existing office · established responsibilities","detail":"Master Garran Holt is already Castellan of Blackthorne Keep and Chief Steward. He coordinates domestic service, chamberlain functions, guest rooms, audience schedules, kitchens, cellars, stables, access, watches and Keep maintenance. He is the established senior household anchor and trusted candid adviser; no duplicate butler, new office, command chain or troop total is required.","character_ids":["garran_holt"],"location_id":"blackthorne_keep","location_label":"Blackthorne Keep · household seat"},
	{"title":"ALDRIC III & ELDAR · THE OPENING BOUNDARY","status":"Established chronology · no prior confirmation","detail":"King Aldric III dies in Valedorn at Campaign Day 1 · Late Autumn · 06:00. At that instant Eldar is at Blackthorne Keep and has not received the courier's confirmation. No appointment of Eldar as King's Hand or First Warrant, Valedorn reconquest campaign or predetermined intervention is established. Do not turn the game title into an invented Aldric-issued mandate; later action remains player-directed.","character_ids":["eldar_garamov"],"location_id":"valedorn_city","location_label":"Valedorn · High Capital"},
	{"title":"THE REALMS · PRESSURE WITHOUT A SCRIPTED INVASION","status":"Distinct interests · player-directed diplomacy","detail":"Roderic Vael is one of five Valedorn claimants and advances a centralized-order argument; he is not the kingdom's sole defender. The seven living empires and thirteen political entities have distinct interests and constraints. No coordinated universal invasion or automatic Crownshield alliance is presumed. Use the live diplomacy, treaty, military, route and economy systems to determine pressure and response.","character_ids":["roderic_vael"],"location_id":"valedorn_city","location_label":"Valedorn · contested political centre"},
	{"title":"THE LAST TESTAMENT · FIVE CLAIMS, NO AUTO-CORONATION","status":"Four-schedule instrument · general papers entrusted to Edwyn Marr · authentication and legal effect unresolved","detail":"The adopted Testament has four schedules: (1) the dynastic register records Marielle Valemont as Aldric's first wife and mother of Isolde, and Elenora as his later wife, widow and mother of Edric; (2) continuity distinguishes Valedorn's domestic Crown from recognition of the continental High Sovereign; (3) Crown obligations preserve valid charters, warrants, recorded debts and lawful commitments with the office; (4) custody requires originals, copies, seals, endorsements and transfers to be examined. Prince Edric Aldricson's direct hereditary position is established, but the Testament does not name an automatic successor or erase Isolde's incumbent position. The five existing claimant arguments—Isolde, Edric, Roderic, Maerwynn and Tomas—remain distinct. The Lion Crown of Valedorn is not the Continental High Throne: the four formal recognitions required from the seven High Throne offices do not decide every question of domestic succession. General papers are entrusted to High Justiciar Edwyn Marr. The separate crimson-sealed letter to Eldar is not a fifth schedule or an appointment. Provenance, custody, completeness and legal effect still require examination; no unseen heir or final outcome is presumed.","character_ids":["aldric_iii","edric_aldricson","isolde_valemont","roderic_vael","maerwynn_solmere","tomas_veyr","edwyn_marr"],"location_id":"valedorn_city","location_label":"Valedorn · Lion Crown"},
	{"title":"ALDRIC III · THE MISSING HOUR","status":"Death recorded · cause and responsibility not established here","detail":"The campaign record places Aldric III's death at the Day 1 opening. Corvin Hale's Missing Hour material contains limited observations, not a complete account of the final watch. Medical observations, timing, cause and legal responsibility remain separate questions. The presently established record does not prove murder, poisoning, a forged medical convoy order or a named perpetrator; no diagnosis or culprit is invented by this docket.","character_ids":["aldric_iii","corvin_hale"],"location_id":"valedorn_city","location_label":"Valedorn · Royal Palace record"},
	{"title":"KRAKEN'S REACH · THE KNOWN WESTERN ARCHIPELAGO","status":"Established Skeld geography · distinct from the northern research horizon","detail":"Sea-Empress Ysra Hald governs Skeld's recorded 35-island Western Archipelago; Kraken's Reach is its mapped great northern harbour, protected by a stone breakwater and mechanically raised Iron Boom. This known maritime sphere is not the unverified Northern Archipelago beyond the Monolith. Its existing people, ports, ships and maritime systems must not be reassigned to an invented northern island chain.","character_ids":["ysra_hald","eira_hald","haakon_greywake","hakon_strom"],"location_id":"krakens_reach","location_label":"Kraken's Reach · known Western Archipelago"},
	{"title":"THE CRIMSON LETTER · SEPARATE FROM THE TESTAMENT","status":"Private communication referenced · text and legal effect unknown","detail":"The historical source records a separate crimson Lion-sealed letter entrusted to Last Physician Corvin Hale for a Royal Messenger Relay rider addressed to Eldar at Frostgate Outer Hall. It is distinct from Aldric's general testamentary papers assigned to High Justiciar Edwyn Marr. The chapter's dialogue calls the sealed communication the Black Warrant; that name does not prove a royal mandate, appointment, command or legal power, and its instructions remain undisclosed. The opening boundary remains unchanged: Eldar has not received physical confirmation. This reader-facing record does not grant the same knowledge to every character.","character_ids":["aldric_iii","corvin_hale","edwyn_marr","eldar_garamov"],"location_id":"valedorn_city","location_label":"Valedorn · Royal Palace record"}
]

static func get_valedorn_claim_docket() -> Array[Dictionary]:
	return VALEDORN_CLAIM_DOCKET.duplicate(true)

static func get_story_evidence_docket() -> Array[Dictionary]:
	return STORY_EVIDENCE_DOCKET.duplicate(true)


## DomainCrownsPanel — Crafted Royal Ledger matching domain.jpeg + Full 13-Polity Diplomacy Hall:
## Domain: 4 Dark-Slate Metric Cards, Aged Vellum 5-Stratum Deep Reach with Roman Medallions (I-V),
## Sepia Cutaway, 31 Watch Stations & Blackthorne Academy (Master Edran Thalen), Grain Convoy Footer.
## Crowns: 2-Tab Hall — Seven Electors (4/7 High Throne Mandate) + All 13 Polities & Treaties.

var _content_box: VBoxContainer
var _crowns_tab: String = "electors"
var _selected_elector_id: String = ""
var _elector_row_buttons: Dictionary = {}
var _elector_detail_title: Label = null
var _elector_detail_mods: Label = null
var _elector_detail_preview: Label = null
var _elector_detail_profile: Label = null
var _elector_profile_button: Button = null
var _elector_profile_character_id: String = ""

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 14)
	_content_box = VBoxContainer.new()
	_content_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_content_box.add_theme_constant_override("separation", 14)
	add_child(_content_box)

func show_domain() -> void:
	_clear()
	# Top 4 Dark-Slate Brass-Bordered Metric Cards
	var stats_hb := HBoxContainer.new()
	stats_hb.add_theme_constant_override("separation", 12)
	_content_box.add_child(stats_hb)

	var tiles: Array = [
		["war_table", "GARAMOV REALM", "18,240 km²"],
		["atlas", "CLOSED FRONTIER", "565 km · 31 Watch"],
		["supply", "WINTER GRAIN", "%s t" % UITokens.format_int(CampaignState.winter_grain_t)],
		["treasury", "TREASURY", "%s SM" % UITokens.format_int(CampaignState.treasury_sm)]
	]
	for t: Variant in tiles:
		var a: Array = t as Array
		var card := PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
		stats_hb.add_child(card)
		var sb := StatBlock.new()
		card.add_child(sb)
		sb.configure(str(a[0]), str(a[1]), str(a[2]), false)

	# Full-Width Aged Vellum Sheet (matching domain.jpeg)
	var vellum := PanelContainer.new()
	vellum.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	_content_box.add_child(vellum)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	vellum.add_child(vb)

	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE DEEP REACH · FIVE ENGINEERING STRATA", "LAWFUL WRIT OF ELDAR GARAMOV & KORVIN VARGA · ZERO DOMAIN SURFACE ENTRANCES", true)

	# 2-Column Body: Left = 5 Stratum Cards | Right = Architectural Cutaway + Watch & Academy Strip
	var split := HBoxContainer.new()
	split.size_flags_vertical = Control.SIZE_EXPAND_FILL
	split.add_theme_constant_override("separation", 16)
	vb.add_child(split)

	var left_vb := VBoxContainer.new()
	left_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_vb.size_flags_stretch_ratio = 1.12
	left_vb.add_theme_constant_override("separation", 7)
	split.add_child(left_vb)

	var names: Array[String] = [
		"Stratum I — Upper Stone Galleries",
		"Stratum II — Cistern & Drainage Conduits",
		"Stratum III — Ironvein Ore Veins",
		"Stratum IV — Deep Geothermal Vaults",
		"Stratum V — Sealed Northern Approaches (Widow's Notch Closed)"
	]
	var romans: Array[String] = ["I", "II", "III", "IV", "V"]
	for i: int in range(names.size()):
		var pct_val: int = int(CampaignState.deep_reach_survey_pct[i])
		var row_card := PanelContainer.new()
		row_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		left_vb.add_child(row_card)

		var rhb := HBoxContainer.new()
		rhb.add_theme_constant_override("separation", 12)
		row_card.add_child(rhb)

		var med := TextureRect.new()
		med.texture = UITokens.icon("roman_%d" % (i + 1))
		med.custom_minimum_size = Vector2(38, 38)
		med.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		med.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var rlbl := Label.new()
		rlbl.text = romans[i]
		rlbl.set_anchors_preset(Control.PRESET_FULL_RECT)
		rlbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		rlbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		UITokens.style_display_label(rlbl, 14, UITokens.BRASS_BRIGHT)
		med.add_child(rlbl)
		rhb.add_child(med)

		var mid_vb := VBoxContainer.new()
		mid_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		mid_vb.add_theme_constant_override("separation", 3)
		rhb.add_child(mid_vb)

		var l := Label.new()
		l.text = names[i]
		UITokens.style_serif_label(l, 14, UITokens.INK_DARK)
		mid_vb.add_child(l)

		var bar_hb := HBoxContainer.new()
		bar_hb.add_theme_constant_override("separation", 8)
		mid_vb.add_child(bar_hb)

		bar_hb.add_child(UITokens.make_brass_progress_bar(float(pct_val)))

		var pct_lbl := Label.new()
		pct_lbl.text = "%d%%" % pct_val
		pct_lbl.custom_minimum_size = Vector2(40, 0)
		UITokens.style_mono_label(pct_lbl, 13, UITokens.INK_DARK)
		bar_hb.add_child(pct_lbl)

		var b := Button.new()
		b.text = "Survey (600 SM)"
		b.custom_minimum_size = Vector2(126, 32)
		b.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
		b.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
		b.add_theme_color_override("font_color", Color("#F5ECD8"))
		b.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		var idx_cap: int = i
		b.pressed.connect(func() -> void:
			CampaignState.fund_deep_reach_survey(idx_cap)
			show_domain()
		)
		rhb.add_child(b)

	# Right Column: Brass-Framed Cutaway + Northern Watch & Blackthorne Academy Institutions
	var right_vb := VBoxContainer.new()
	right_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_vb.size_flags_stretch_ratio = 0.92
	right_vb.add_theme_constant_override("separation", 8)
	split.add_child(right_vb)

	var cut_frame := PanelContainer.new()
	cut_frame.custom_minimum_size = Vector2(0, 175)
	cut_frame.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cut_frame.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	right_vb.add_child(cut_frame)

	var cut_tex := TextureRect.new()
	cut_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	cut_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var cut_res: String = "res://assets/ui/deep_reach_cutaway.png"
	if ResourceLoader.exists(cut_res):
		cut_tex.texture = ResourceLoader.load(cut_res) as Texture2D
	else:
		var abs_p: String = ProjectSettings.globalize_path(cut_res)
		if FileAccess.file_exists(abs_p):
			var im := Image.new()
			if im.load(abs_p) == OK:
				cut_tex.texture = ImageTexture.create_from_image(im)
	cut_frame.add_child(cut_tex)

	# Compact Northern Institutions Strip strictly bounded below cutaway (zero overlap at 1080p & 768p!)
	var inst_hb := HBoxContainer.new()
	inst_hb.size_flags_vertical = Control.SIZE_SHRINK_END
	inst_hb.custom_minimum_size = Vector2(0, 92)
	inst_hb.add_theme_constant_override("separation", 8)
	right_vb.add_child(inst_hb)

	var watch_ready: int = int(CampaignState.get("watch_station_readiness")) if CampaignState.get("watch_station_readiness") != null else 92
	var watch_card := PanelContainer.new()
	watch_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	watch_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	inst_hb.add_child(watch_card)
	var wv := VBoxContainer.new()
	wv.add_theme_constant_override("separation", 4)
	watch_card.add_child(wv)
	var wl := Label.new()
	wl.text = "31 WATCH STATIONS · %d%%" % watch_ready
	UITokens.style_ui_label(wl, 11, UITokens.INK_DARK)
	wv.add_child(wl)
	wv.add_child(UITokens.make_brass_progress_bar(float(watch_ready)))
	var wb := Button.new()
	wb.text = "Reinforce Watch (650 SM)"
	wb.add_theme_font_size_override("font_size", 12)
	wb.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	wb.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
	wb.add_theme_color_override("font_color", Color("#FFF8EA"))
	wb.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	wb.pressed.connect(func() -> void:
		if CampaignState.has_method("reinforce_watch_stations"):
			CampaignState.call("reinforce_watch_stations")
		show_domain()
	)
	wv.add_child(wb)

	var acad_lvl: int = int(CampaignState.get("academy_training_level")) if CampaignState.get("academy_training_level") != null else 1
	var acad_card := PanelContainer.new()
	acad_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	acad_card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	inst_hb.add_child(acad_card)
	var av := VBoxContainer.new()
	av.add_theme_constant_override("separation", 4)
	acad_card.add_child(av)
	var al := Label.new()
	al.text = "BLACKTHORNE ACADEMY · TIER %d" % acad_lvl
	UITokens.style_ui_label(al, 11, UITokens.INK_DARK)
	av.add_child(al)
	var asub := Label.new()
	asub.text = "Master Edran Thalen"
	UITokens.style_serif_label(asub, 11, Color("#3A2E24"), true)
	av.add_child(asub)
	var ab := Button.new()
	ab.text = "Officer Drill (550 SM)"
	ab.add_theme_font_size_override("font_size", 12)
	ab.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	ab.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
	ab.add_theme_color_override("font_color", Color("#FFF8EA"))
	ab.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	ab.pressed.connect(func() -> void:
		if CampaignState.has_method("commission_academy_drill"):
			CampaignState.call("commission_academy_drill")
		show_domain()
	)
	av.add_child(ab)

	# Bottom Supply Status + Wax Crimson Grain Convoy CTA (pinned cleanly at bottom with separation rule)
	var sep_rule := ColorRect.new()
	sep_rule.color = UITokens.BRASS_MUTED
	sep_rule.custom_minimum_size = Vector2(0, 1)
	vb.add_child(sep_rule)

	var foot := HBoxContainer.new()
	foot.custom_minimum_size = Vector2(0, 42)
	foot.size_flags_vertical = Control.SIZE_SHRINK_END
	foot.add_theme_constant_override("separation", 10)
	vb.add_child(foot)

	var s_ic := TextureRect.new()
	s_ic.texture = UITokens.icon("supply")
	s_ic.modulate = UITokens.INK_DARK
	s_ic.custom_minimum_size = Vector2(20, 20)
	s_ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	s_ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	foot.add_child(s_ic)

	var sup_lbl := Label.new()
	sup_lbl.text = "SUPPLY STATUS: OPERATIONAL · GOLDMERE SUPPLY ROUTE SECURED"
	sup_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sup_lbl.clip_text = true
	sup_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	UITokens.style_ui_label(sup_lbl, 12, UITokens.INK_DARK)
	foot.add_child(sup_lbl)

	var b_council := Button.new()
	b_council.text = "Kingdom Council (20 Laws)"
	UITokens.apply_dilemma_button_style(b_council, false)
	b_council.pressed.connect(func() -> void:
		_clear()
		_content_box.add_child(KingdomCouncilUI.new())
	)
	foot.add_child(b_council)

	var b_dynasty := Button.new()
	b_dynasty.text = "House Dynasty"
	UITokens.apply_dilemma_button_style(b_dynasty, false)
	b_dynasty.pressed.connect(func() -> void:
		_clear()
		_content_box.add_child(DynastyTreeUI.new())
	)
	foot.add_child(b_dynasty)

	var b_grain := Button.new()
	b_grain.text = "  Procure Goldmere Grain Convoy (+320 t · 1,200 SM)"
	b_grain.icon = UITokens.icon("supply")
	b_grain.add_theme_font_size_override("font_size", 13)
	b_grain.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
	b_grain.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 1))
	b_grain.add_theme_color_override("font_color", Color("#FFF8EA"))
	b_grain.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	b_grain.pressed.connect(func() -> void:
		CampaignState.procure_winter_grain()
		show_domain()
	)
	foot.add_child(b_grain)

func show_crowns() -> void:
	_clear()
	var vellum := PanelContainer.new()
	vellum.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	_content_box.add_child(vellum)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	vellum.add_child(vb)

	# Top Sub-Tab Strip: Seven Electors vs All 13 Polities & Treaties
	var tab_hb := HBoxContainer.new()
	tab_hb.add_theme_constant_override("separation", 8)
	vb.add_child(tab_hb)
	for spec: Array in [
		["Electors (%d / %d)" % [CampaignState.electors_pledged, CampaignState.electors_total], "electors"],
		["13 Polities & Treaties", "polities"],
		["Valedorn Claims", "valedorn"],
		["Story & Evidence", "evidence"],
		["Cultures & Faiths", "almanac"],
		["Architecture & Landmarks", "architecture"]
	]:
		var tb := Button.new()
		tb.text = str(spec[0])
		tb.custom_minimum_size = Vector2(176, 34)
		var tid: String = str(spec[1])
		if tid == _crowns_tab:
			tb.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			tb.add_theme_color_override("font_color", UITokens.IVORY)
		else:
			tb.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			tb.add_theme_color_override("font_color", UITokens.INK_DARK)
		tb.pressed.connect(func() -> void:
			_crowns_tab = tid
			show_crowns()
		)
		tab_hb.add_child(tb)

	if _crowns_tab == "electors":
		_build_electors_view(vb)
	elif _crowns_tab == "polities":
		_build_polities_treaties_view(vb)
	elif _crowns_tab == "valedorn":
		_build_valedorn_claims_view(vb)
	elif _crowns_tab == "evidence":
		_build_story_evidence_view(vb)
	elif _crowns_tab == "architecture":
		_build_architectural_atlas_view(vb)
	else:
		_build_realm_almanac_view(vb)


func _build_valedorn_claims_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE LION CROWN · FIVE DISTINCT CLAIMS", "VALEDORN SUCCESSION REMAINS UNRESOLVED · NO CLAIMANT OR OUTCOME IS PRESELECTED", true)

	var introduction := Label.new()
	introduction.text = "These five cases make different arguments and require different kinds of proof. Incumbency, bloodline, military capacity, archival inheritance and civic mandate are not interchangeable forms of legitimacy."
	introduction.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(introduction, 12, UITokens.INK_DARK, true)
	vb.add_child(introduction)

	var testament_hdr := SectionHeader.new()
	vb.add_child(testament_hdr)
	testament_hdr.configure("ALDRIC III'S LAST TESTAMENT", "AUTHENTICATION & LEGAL EFFECT OPEN · EVIDENCE MUST BE EXAMINED", false)
	var testament_note := Label.new()
	testament_note.text = "The Testament matters directly to Edric's hereditary case, but its text, provenance, custody, seal and legal effect must be tested as separate questions. A witness's recollection is not the document; a seal is not proof that every clause is valid; no reading of this panel authenticates it."
	testament_note.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(testament_note, 11, UITokens.INK_DARK)
	vb.add_child(testament_note)

	var claims_scroll := ScrollContainer.new()
	claims_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	claims_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vb.add_child(claims_scroll)
	var claims_grid := GridContainer.new()
	claims_grid.columns = 2
	claims_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	claims_grid.add_theme_constant_override("h_separation", 12)
	claims_grid.add_theme_constant_override("v_separation", 10)
	claims_scroll.add_child(claims_grid)

	for claim: Dictionary in get_valedorn_claim_docket():
		var character_id: String = str(claim.get("character_id", ""))
		var person: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
		var card := PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		claims_grid.add_child(card)

		var content := VBoxContainer.new()
		content.add_theme_constant_override("separation", 6)
		card.add_child(content)

		var person_name: String = str(person.get("name", character_id))
		var title := Label.new()
		title.text = person_name.to_upper()
		title.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_display_label(title, 14, UITokens.INK_DARK)
		content.add_child(title)

		var basis := Label.new()
		basis.text = str(claim.get("basis", "Claim basis not indexed"))
		basis.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(basis, 10, UITokens.WAX_CRIMSON)
		content.add_child(basis)

		var case_label := Label.new()
		case_label.text = str(claim.get("case", ""))
		case_label.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(case_label, 11, UITokens.INK_DARK)
		content.add_child(case_label)

		var test_label := Label.new()
		test_label.text = "WHAT MUST BE TESTED\n" + str(claim.get("test", ""))
		test_label.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(test_label, 10, UITokens.INK_DARK, true)
		content.add_child(test_label)

		if not person.is_empty():
			var dossier_button := Button.new()
			dossier_button.text = "Open %s dossier" % person_name
			dossier_button.custom_minimum_size = Vector2(0, 30)
			var target_id: String = character_id
			dossier_button.pressed.connect(func() -> void:
				open_character_requested.emit(target_id)
			)
			content.add_child(dossier_button)

	var distinction := Label.new()
	distinction.text = "CONSTITUTIONAL DISTINCTION: Four of seven formal recognitions apply to the continental High Throne. They do not decide Valedorn's separate royal succession. The panel records each case; it does not cast a vote, authenticate the Testament, select an heir or settle the Crown."
	distinction.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(distinction, 11, UITokens.INK_DARK, true)
	vb.add_child(distinction)


func _build_story_evidence_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("STORY & EVIDENCE · KNOWN, UNKNOWN, AND DISPUTED", "PUBLIC-SAFE REFERENCE · SOURCE LIMITS · CAMPAIGN DAY 1 BOUNDARY", true)

	var introduction := Label.new()
	introduction.text = "Political mysteries must remain evidence-led. A recorded title is not proof of present power; an association is not a hierarchy; a rumour is not a surveyed place; a historical document is not automatically shared knowledge."
	introduction.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(introduction, 12, UITokens.INK_DARK, true)
	vb.add_child(introduction)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vb.add_child(scroll)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 10)
	scroll.add_child(list)

	for entry: Dictionary in get_story_evidence_docket():
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list.add_child(card)
		var content := VBoxContainer.new()
		content.add_theme_constant_override("separation", 5)
		card.add_child(content)

		var title := Label.new()
		title.text = str(entry.get("title", "EVIDENCE DOCKET"))
		title.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_display_label(title, 13, UITokens.INK_DARK)
		content.add_child(title)

		var status := Label.new()
		status.text = str(entry.get("status", "Status not established"))
		status.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(status, 10, UITokens.WAX_CRIMSON)
		content.add_child(status)

		var detail := Label.new()
		detail.text = str(entry.get("detail", ""))
		detail.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(detail, 11, UITokens.INK_DARK)
		content.add_child(detail)

		var location_id: String = str(entry.get("location_id", ""))
		if not location_id.is_empty() and Vault.settlements_by_id.has(location_id):
			var settlement: Dictionary = Vault.settlements_by_id.get(location_id, {}) as Dictionary
			var locate_button := Button.new()
			locate_button.text = "LOCATE · %s" % str(entry.get("location_label", settlement.get("name", location_id))).to_upper()
			locate_button.custom_minimum_size = Vector2(0, 30)
			locate_button.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			locate_button.add_theme_color_override("font_color", UITokens.INK_DARK)
			var focus_id: String = location_id
			locate_button.pressed.connect(func() -> void:
				locate_settlement_requested.emit(focus_id)
			)
			content.add_child(locate_button)

		var linked_ids: Array = entry.get("character_ids", []) as Array
		if not linked_ids.is_empty():
			var link_row := HBoxContainer.new()
			link_row.add_theme_constant_override("separation", 6)
			content.add_child(link_row)
			for character_id_v: Variant in linked_ids:
				var target_id: String = str(character_id_v)
				var person: Dictionary = Vault.characters_by_id.get(target_id, {}) as Dictionary
				if person.is_empty():
					continue
				var dossier_button := Button.new()
				dossier_button.text = str(person.get("name", target_id)) + " · Dossier"
				dossier_button.custom_minimum_size = Vector2(0, 28)
				dossier_button.pressed.connect(func() -> void:
					open_character_requested.emit(target_id)
				)
				link_row.add_child(dossier_button)


func _build_electors_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure(
		"THE SEVEN ELECTORAL OFFICES",
		"FORMAL RECOGNITIONS: %d / 7  ·  FOUR REQUIRED  ·  THRONE: %s" % [
			CampaignState.electors_pledged,
			str(CampaignState.high_throne_status).replace("_", " ").to_upper()
		],
		true
	)

	_elector_row_buttons.clear()
	var keys: Array = CampaignState.elector_standings.keys()
	if (_selected_elector_id.is_empty() or not CampaignState.elector_standings.has(_selected_elector_id)) and not keys.is_empty():
		_selected_elector_id = str(keys[0])

	var list_scroll := ScrollContainer.new()
	list_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	list_scroll.size_flags_stretch_ratio = 1.45
	vb.add_child(list_scroll)
	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 6)
	list_scroll.add_child(list_vb)

	for eid_v: Variant in keys:
		var eid: String = str(eid_v)
		var rec: Dictionary = CampaignState.elector_standings[eid] as Dictionary
		var pledged: bool = bool(rec.get("pledged", false))
		var petitioned: bool = bool(rec.get("petitioned", false))
		var standing: int = int(rec.get("standing", 50))
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)
		card.add_child(row)

		var sel_btn := Button.new()
		sel_btn.text = str(rec.get("office_name", eid))
		sel_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		sel_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		sel_btn.add_theme_font_override("font", UITokens.font_serif())
		sel_btn.add_theme_font_size_override("font_size", 15)
		var eid_cap: String = eid
		sel_btn.pressed.connect(func() -> void: select_elector(eid_cap))
		row.add_child(sel_btn)
		_elector_row_buttons[eid] = sel_btn

		var bar: ProgressBar = UITokens.make_brass_progress_bar(float(standing))
		bar.custom_minimum_size = Vector2(120, 10)
		bar.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(bar)

		var st_lbl := Label.new()
		var status_text: String = "RECOGNIZED" if pledged else ("PETITION RECEIVED · NOT A VOTE" if petitioned else "UNAPPROACHED")
		st_lbl.text = "%d/100 · %s" % [standing, status_text]
		st_lbl.custom_minimum_size = Vector2(210, 0)
		UITokens.style_mono_label(st_lbl, 12, UITokens.STATUS_READY_VELLUM if pledged else UITokens.WAX_CRIMSON)
		row.add_child(st_lbl)

		if not pledged:
			var envoy_btn := Button.new()
			envoy_btn.text = "Send Follow-up Envoy (800 SM)" if petitioned else "Send Sealed Petition (800 SM)"
			envoy_btn.disabled = standing >= 100 and petitioned
			envoy_btn.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			envoy_btn.pressed.connect(func() -> void:
				_selected_elector_id = eid_cap
				CampaignState.dispatch_elector_envoy(eid_cap)
				show_crowns()
			)
			row.add_child(envoy_btn)

			if petitioned:
				var decision_btn := Button.new()
				decision_btn.text = "Request Formal Decision"
				decision_btn.disabled = standing < 75
				decision_btn.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
				decision_btn.add_theme_color_override("font_color", UITokens.INK_DARK)
				decision_btn.pressed.connect(func() -> void:
					_selected_elector_id = eid_cap
					CampaignState.request_elector_recognition(eid_cap)
					show_crowns()
				)
				row.add_child(decision_btn)

	var detail := PanelContainer.new()
	detail.custom_minimum_size = Vector2(0, 170)
	detail.size_flags_vertical = Control.SIZE_SHRINK_END
	detail.add_theme_stylebox_override("panel", UITokens.make_oak_bar_style(false))
	vb.add_child(detail)
	var dhb := HBoxContainer.new()
	dhb.add_theme_constant_override("separation", 16)
	detail.add_child(dhb)
	var crest := TextureRect.new()
	crest.texture = UITokens.icon("garamov_crest")
	crest.custom_minimum_size = Vector2(54, 62)
	crest.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	crest.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	crest.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	dhb.add_child(crest)
	var dvb := VBoxContainer.new()
	dvb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dvb.add_theme_constant_override("separation", 5)
	dhb.add_child(dvb)
	_elector_detail_title = Label.new()
	UITokens.style_display_label(_elector_detail_title, 15, UITokens.BRASS_BRIGHT)
	dvb.add_child(_elector_detail_title)
	_elector_detail_mods = Label.new()
	_elector_detail_mods.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_elector_detail_mods, 13, Color("#E8DFCE"))
	dvb.add_child(_elector_detail_mods)
	_elector_detail_preview = Label.new()
	_elector_detail_preview.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_elector_detail_preview, 12, Color("#D8C7A6"), true)
	dvb.add_child(_elector_detail_preview)
	_elector_detail_profile = Label.new()
	_elector_detail_profile.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(_elector_detail_profile, 12, Color("#E8DFCE"))
	dvb.add_child(_elector_detail_profile)
	_elector_profile_button = Button.new()
	_elector_profile_button.text = "Open full character dossier"
	_elector_profile_button.custom_minimum_size = Vector2(0, 28)
	_elector_profile_button.pressed.connect(_open_selected_elector_profile)
	dvb.add_child(_elector_profile_button)
	select_elector(_selected_elector_id)

func select_elector(eid: String) -> void:
	if not CampaignState.elector_standings.has(eid):
		return
	_selected_elector_id = eid
	for k: String in _elector_row_buttons.keys():
		var sb: Button = _elector_row_buttons[k] as Button
		if not is_instance_valid(sb):
			continue
		if k == eid:
			sb.add_theme_stylebox_override("normal", UITokens.make_crimson_button_style())
			sb.add_theme_stylebox_override("hover", UITokens.make_button_style(UITokens.WAX_CRIMSON_HOV, UITokens.BRASS_BRIGHT, 2))
			sb.add_theme_color_override("font_color", Color("#FFF8E8"))
			sb.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
		else:
			sb.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			sb.add_theme_stylebox_override("hover", UITokens.make_button_style(Color(0.24, 0.18, 0.14, 0.94), UITokens.BRASS_BRIGHT, 1))
			sb.add_theme_color_override("font_color", UITokens.INK_DARK)
			sb.add_theme_color_override("font_hover_color", Color("#FFF8E8"))
	var rec: Dictionary = CampaignState.elector_standings[eid] as Dictionary
	var office_name: String = str(rec.get("office_name", eid))
	var holder_name: String = str(rec.get("holder_name", ""))
	var standing: int = int(rec.get("standing", 50))
	var recognized: bool = bool(rec.get("pledged", false))
	var petitioned: bool = bool(rec.get("petitioned", false))
	var petition_day: int = int(rec.get("last_petition_day", 0))
	var recognition_day: int = int(rec.get("recognition_day", 0))
	if _elector_detail_title != null:
		_elector_detail_title.text = "ELECTOR DOSSIER · %s" % office_name.to_upper()
	if _elector_detail_mods != null:
		_elector_detail_mods.text = "OFFICE HOLDER: %s\n\nPUBLIC CONSIDERATION\n%s\n\nDiplomatic standing measures regard; it is not a vote. Only a separately recorded formal recognition counts toward the four-of-seven requirement." % [
			holder_name,
			str(rec.get("public_concern", "No separate public consideration is indexed for this office."))
		]
	if _elector_detail_preview != null:
		if recognized:
			_elector_detail_preview.text = "FORMAL RECOGNITION RECORDED · Campaign Day %d." % recognition_day
		elif not petitioned:
			_elector_detail_preview.text = "No petition has been delivered. A sealed envoy costs 800 SM and raises diplomatic standing by 14; it does not create a vote."
		elif standing >= 75:
			_elector_detail_preview.text = "PETITION RECEIVED · Campaign Day %d. The office may now be asked for a formal decision; recognition remains separate from standing." % petition_day
		else:
			_elector_detail_preview.text = "PETITION RECEIVED · Campaign Day %d. Standing is %d/100; reach 75/100 before requesting a formal decision. Follow-up envoys cost 800 SM each." % [petition_day, standing]
	var holder_id: String = str(rec.get("holder_id", ""))
	_elector_profile_character_id = holder_id
	var person: Dictionary = Vault.characters_by_id.get(holder_id, {}) as Dictionary
	if _elector_detail_profile != null:
		_elector_detail_profile.text = str(person.get("summary", "No linked character biography is indexed for this Elector.")) if not person.is_empty() else "No linked character profile is indexed for this Elector."
	if _elector_profile_button != null:
		_elector_profile_button.visible = not person.is_empty()

func _open_selected_elector_profile() -> void:
	if not _elector_profile_character_id.is_empty():
		open_character_requested.emit(_elector_profile_character_id)

func get_active_elector_dossier_title() -> String:
	return _elector_detail_title.text if _elector_detail_title != null else ""

func _build_polities_treaties_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THIRTEEN POLITIES OF THE REALM", "LIVE DIPLOMATIC RELATIONS, WINTER GRAIN COMPACTS & TRADE WRITS", true)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 6)
	scroll.add_child(list_vb)

	var rel_map: Dictionary = {}
	var rel_v: Variant = CampaignState.get("polity_relations")
	if typeof(rel_v) == TYPE_DICTIONARY:
		rel_map = rel_v as Dictionary

	for pv: Variant in Vault.polities:
		var pol: Dictionary = pv as Dictionary
		var pid: String = str(pol.get("id", ""))
		var pname: String = str(pol.get("name", pid))
		var pcol: Color = Vault.get_polity_color(pid)
		var rdata: Dictionary = rel_map.get(pid, { "standing": 100 if pid == "garamov_domain" else 12, "treaties": [], "stance": "Sovereign" if pid == "garamov_domain" else "Watchful" }) as Dictionary
		var standing: int = int(rdata.get("standing", 10))
		var treaties: Array = rdata.get("treaties", []) as Array
		var stance: String = str(rdata.get("stance", "Watchful"))

		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)

		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		card.add_child(row)

		var swatch := ColorRect.new()
		swatch.color = pcol
		swatch.custom_minimum_size = Vector2(10, 34)
		row.add_child(swatch)

		var info_vb := VBoxContainer.new()
		info_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info_vb.add_theme_constant_override("separation", 1)
		row.add_child(info_vb)

		var l_nm := Label.new()
		l_nm.text = pname
		UITokens.style_serif_label(l_nm, 15, UITokens.INK_DARK)
		info_vb.add_child(l_nm)

		var tr_txt: String = "No active treaties" if treaties.is_empty() else ("Treaties: " + ", ".join(treaties))
		var l_sub := Label.new()
		l_sub.text = "Standing %+d · %s" % [standing, tr_txt]
		UITokens.style_ui_label(l_sub, 11, Color("#4A3F35"))
		info_vb.add_child(l_sub)

		# Color-coded Diplomatic Status Pill (Allied / Neutral / Rival / Treaty Active)
		var pill := PanelContainer.new()
		var pill_col: Color = Color(0.16, 0.34, 0.20, 0.95) if (standing >= 35 or not treaties.is_empty()) else (Color(0.46, 0.14, 0.14, 0.95) if standing < -10 else Color(0.24, 0.22, 0.18, 0.95))
		pill.add_theme_stylebox_override("panel", UITokens.make_button_style(pill_col, UITokens.BRASS, 1))
		var plbl := Label.new()
		plbl.text = ("TREATY ACTIVE" if not treaties.is_empty() else stance.to_upper())
		UITokens.style_mono_label(plbl, 10, UITokens.IVORY)
		pill.add_child(plbl)
		row.add_child(pill)

		if pid != "garamov_domain":
			var treaty_options: Array = [
				["Trade Writ · 600 SM", "trade_writ"],
				["Winter Grain · 750 SM", "grain_compact"],
				["Non-Aggression · 500 SM", "non_aggression"],
				["Elector Pact · 1,400 SM", "elector_pact"]
			]
			for tspec: Array in treaty_options:
				var tkey: String = str(tspec[1])
				if tkey == "elector_pact" and not CampaignState.elector_standings.has(pid):
					continue
				var has_t: bool = treaties.has(tkey)
				var check: Dictionary = CampaignState.strategy_engine.can_negotiate_treaty(pid, tkey, rel_map, CampaignState.treasury_sm)
				var can_offer: bool = bool(check.get("ok", false))
				var tb := Button.new()
				tb.text = "Signed" if has_t else (str(tspec[0]) if can_offer else "Unavailable")
				tb.disabled = has_t or not can_offer
				tb.tooltip_text = "Already sealed." if has_t else str(check.get("reason", "Diplomatic terms not met."))
				tb.custom_minimum_size = Vector2(126, 32)
				tb.add_theme_font_size_override("font_size", 11)
				if has_t:
					tb.add_theme_stylebox_override("disabled", UITokens.make_button_style(Color(0.16, 0.28, 0.18, 0.90), UITokens.BRASS_MUTED, 1))
					tb.add_theme_color_override("font_disabled_color", Color("#D8E6D4"))
				elif can_offer:
					tb.add_theme_stylebox_override("normal", UITokens.make_button_style(Color(0.16, 0.14, 0.12, 0.98), UITokens.BRASS, 1))
					tb.add_theme_stylebox_override("hover", UITokens.make_crimson_button_style())
					tb.add_theme_color_override("font_color", UITokens.IVORY)
					tb.pressed.connect(func() -> void:
						if CampaignState.has_method("negotiate_treaty"):
							CampaignState.call("negotiate_treaty", pid, tkey)
						show_crowns()
					)
				row.add_child(tb)


func _build_realm_almanac_view(vb: VBoxContainer) -> void:
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE REALM ALMANAC", "SEVEN LIVING EMPIRES · DISTINCT CROWNS, CULTURES & RECORDED FAITH INSTITUTIONS", true)

	var intro := Label.new()
	intro.text = "Source-bounded entries. An unrecorded realm-wide faith or custom is marked as unspecified, never treated as proof that local practice does not exist. Valedorn is a kingdom; the Garamov Domain is a protected jurisdiction inside Garam."
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(intro, 12, UITokens.INK_DARK, true)
	vb.add_child(intro)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)

	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 8)
	scroll.add_child(list_vb)

	for realm_v: Variant in Vault.realm_almanac:
		if typeof(realm_v) != TYPE_DICTIONARY:
			continue
		var realm: Dictionary = realm_v as Dictionary
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)

		var body := VBoxContainer.new()
		body.add_theme_constant_override("separation", 4)
		card.add_child(body)

		var title_lbl := Label.new()
		title_lbl.text = str(realm.get("name", "Uncatalogued Realm"))
		title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_display_label(title_lbl, 16, UITokens.INK_DARK)
		body.add_child(title_lbl)

		var capital_name: String = str(realm.get("capital", "")).strip_edges()
		var preview_settlement: Dictionary = {}
		if not capital_name.is_empty():
			for settlement_v: Variant in Vault.settlements:
				if typeof(settlement_v) != TYPE_DICTIONARY:
					continue
				var settlement_candidate: Dictionary = settlement_v as Dictionary
				if str(settlement_candidate.get("name", "")).strip_edges().to_lower() == capital_name.to_lower():
					preview_settlement = settlement_candidate
					break
		var preview_art_path: String = str(preview_settlement.get("artPath", "")).strip_edges()
		var preview_resource_path: String = "res://" + preview_art_path if not preview_art_path.is_empty() else ""
		if not preview_resource_path.is_empty() and ResourceLoader.exists(preview_resource_path):
			var preview_image := TextureRect.new()
			preview_image.texture = load(preview_resource_path) as Texture2D
			preview_image.custom_minimum_size = Vector2(0, 156)
			preview_image.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			preview_image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			preview_image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			preview_image.mouse_filter = Control.MOUSE_FILTER_IGNORE
			body.add_child(preview_image)

		var status_lbl := Label.new()
		status_lbl.text = "%s  ·  CAPITAL / SEAT: %s" % [
			str(realm.get("politicalStatus", "Status not recorded")),
			str(realm.get("capital", "Not recorded"))
		]
		status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(status_lbl, 10, UITokens.INK_MUTED)
		body.add_child(status_lbl)

		var geography_lbl := Label.new()
		geography_lbl.text = "REGIONAL CHARACTER\n%s" % str(realm.get("regionalCharacter", "No summary recorded."))
		geography_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(geography_lbl, 12, UITokens.INK_DARK)
		body.add_child(geography_lbl)

		var customs_lbl := Label.new()
		customs_lbl.text = "CIVIC LIFE & CUSTOM\n%s" % str(realm.get("civicCustoms", "No summary recorded."))
		customs_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(customs_lbl, 12, UITokens.INK_DARK)
		body.add_child(customs_lbl)

		var faith_lbl := Label.new()
		faith_lbl.text = "FAITH & RELIGIOUS INSTITUTIONS\n%s" % str(realm.get("faithInstitutions", "No institution is recorded."))
		faith_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(faith_lbl, 12, UITokens.INK_DARK, true)
		body.add_child(faith_lbl)

		var sources: Array = realm.get("sources", []) as Array
		var source_lbl := Label.new()
		source_lbl.text = "SOURCES · " + " · ".join(sources)
		source_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(source_lbl, 9, UITokens.INK_MUTED)
		body.add_child(source_lbl)

		var cultural: Dictionary = _find_civilization_realm(str(realm.get("id", "")))
		if not cultural.is_empty():
			_add_atlas_detail(body, "LANGUAGE & SCRIPT", str(cultural.get("language", "")))
			_add_atlas_detail(body, "RITES, BURIAL & MEMORY", str(cultural.get("rites", "")))
			_add_atlas_detail(body, "LAW, HOUSEHOLD & INHERITANCE", str(cultural.get("lawAndKinship", "")))
			_add_atlas_detail(body, "HISTORICAL PRESSURES", str(cultural.get("historicalTensions", "")))

		var governance_profile: Dictionary = _find_governance_profile(str(realm.get("id", "")))
		if not governance_profile.is_empty():
			var ruler_id: String = str(governance_profile.get("rulerId", ""))
			var ruler: Dictionary = Vault.characters_by_id.get(ruler_id, {}) as Dictionary
			_add_atlas_detail(body, "RULER & AUTHORITY", "%s · %s\n%s" % [
				str(ruler.get("name", "Unconfirmed ruler")),
				str(ruler.get("title", "Office not established")),
				str(governance_profile.get("authorityForm", "Authority not established."))
			])
			_add_atlas_detail(body, "LEGITIMACY & METHODS OF RULE", str(governance_profile.get("legitimacyBasis", "")) + "\n" + _format_governance_items(governance_profile.get("methods", []) as Array))
			_add_atlas_detail(body, "STRENGTHS & STRUCTURAL VULNERABILITIES", "Strengths: " + _format_governance_items(governance_profile.get("strengths", []) as Array) + "\nLimits: " + _format_governance_items(governance_profile.get("vulnerabilities", []) as Array))
			var lens_lines: Array = []
			for lens_v: Variant in governance_profile.get("constituencyLenses", []) as Array:
				if lens_v is Dictionary:
					var lens: Dictionary = lens_v as Dictionary
					lens_lines.append("%s — %s" % [str(lens.get("group", "Constituency")), str(lens.get("pressure", ""))])
			_add_atlas_detail(body, "CONSTITUENCY LENSES · NOT A UNIVERSAL OPINION", _format_governance_items(lens_lines))
			_add_atlas_detail(body, "GOVERNANCE LIMIT", str(governance_profile.get("abuseBoundary", "")))
			_add_atlas_detail(body, "EXISTING GAMEPLAY CONNECTION", str(governance_profile.get("gameplayImplications", "")))
			var current_relation: Dictionary = CampaignState.polity_relations.get(str(realm.get("id", "")), {}) as Dictionary
			if not current_relation.is_empty():
				var live_treaties: Array = current_relation.get("treaties", []) as Array
				var treaty_summary: String = "No treaty recorded." if live_treaties.is_empty() else _format_governance_items(live_treaties)
				_add_atlas_detail(body, "CURRENT POLITY RELATION · LIVE CAMPAIGN STATE", "Standing: %d · %s\nTreaties: %s" % [
					int(current_relation.get("standing", 0)),
					str(current_relation.get("stance", "Unrecorded")),
					treaty_summary
				])

	_append_atlas_registers(list_vb)


func _build_architectural_atlas_view(vb: VBoxContainer) -> void:
	var atlas: Dictionary = Vault.civilization_atlas.get("architecturalAtlas", {}) as Dictionary
	var entries: Array = atlas.get("entries", []) as Array
	var hdr := SectionHeader.new()
	vb.add_child(hdr)
	hdr.configure("THE ARCHITECTURAL & STRATEGIC ATLAS", "%d EXISTING SETTLEMENTS, LANDMARKS & HISTORICAL SUBSITES · READ-ONLY CANON REGISTER" % entries.size(), true)

	var intro := Label.new()
	intro.text = "Architecture is recorded through its materials, historical layers, maintenance burden, jurisdiction and dependencies. Named precincts are descriptive subareas unless an existing settlement record says otherwise. Selecting a mapped site focuses the existing strategic atlas; no coordinates or routes are created here."
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(intro, 12, UITokens.INK_DARK, true)
	vb.add_child(intro)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(scroll)
	var list_vb := VBoxContainer.new()
	list_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vb.add_theme_constant_override("separation", 9)
	scroll.add_child(list_vb)

	for entry_v: Variant in entries:
		if typeof(entry_v) != TYPE_DICTIONARY:
			continue
		var entry: Dictionary = entry_v as Dictionary
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		list_vb.add_child(card)
		var body := VBoxContainer.new()
		body.add_theme_constant_override("separation", 5)
		card.add_child(body)

		var title_lbl := Label.new()
		title_lbl.text = str(entry.get("name", "Uncatalogued Structure"))
		title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_display_label(title_lbl, 17, UITokens.INK_DARK)
		body.add_child(title_lbl)

		var profile_settlement_id: String = str(entry.get("settlementId", ""))
		var preview_settlement: Dictionary = {}
		if not profile_settlement_id.is_empty():
			preview_settlement = Vault.settlements_by_id.get(profile_settlement_id, {}) as Dictionary
		else:
			for linked_preview_v: Variant in entry.get("linkedSettlementIds", []) as Array:
				var linked_preview: Dictionary = Vault.settlements_by_id.get(str(linked_preview_v), {}) as Dictionary
				if not linked_preview.is_empty():
					preview_settlement = linked_preview
					break
		var preview_art_path: String = str(preview_settlement.get("artPath", "")).strip_edges()
		var preview_resource_path: String = "res://" + preview_art_path if not preview_art_path.is_empty() else ""
		if not preview_resource_path.is_empty() and ResourceLoader.exists(preview_resource_path):
			var preview_image := TextureRect.new()
			preview_image.texture = load(preview_resource_path) as Texture2D
			preview_image.custom_minimum_size = Vector2(0, 156)
			preview_image.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			preview_image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			preview_image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			preview_image.mouse_filter = Control.MOUSE_FILTER_IGNORE
			body.add_child(preview_image)

		var status_lbl := Label.new()
		var status_detail: String = "HISTORICAL / NETWORK SUBSITE"
		if not profile_settlement_id.is_empty():
			status_detail = "EXISTING SETTLEMENT · " + profile_settlement_id.to_upper()
		status_lbl.text = "%s  ·  %s" % [
			str(entry.get("classification", "architectural reference")).replace("_", " ").to_upper(),
			status_detail
		]
		status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_mono_label(status_lbl, 9, UITokens.INK_MUTED)
		body.add_child(status_lbl)

		var live_lines: PackedStringArray = PackedStringArray()
		if not profile_settlement_id.is_empty():
			var live_settlement: Dictionary = Vault.settlements_by_id.get(profile_settlement_id, {}) as Dictionary
			if not live_settlement.is_empty():
				live_lines.append("Population: %s · Registered garrison: %s · Polity: %s" % [
					UITokens.format_int(int(live_settlement.get("population", 0))),
					UITokens.format_int(int(live_settlement.get("garrison", 0))),
					Vault.get_polity_name(str(live_settlement.get("polityId", "")))
				])
		else:
			for linked_v: Variant in entry.get("linkedSettlementIds", []) as Array:
				var linked_settlement: Dictionary = Vault.settlements_by_id.get(str(linked_v), {}) as Dictionary
				if not linked_settlement.is_empty():
					live_lines.append("%s · %s residents · %s garrison" % [
						str(linked_settlement.get("name", linked_v)),
						UITokens.format_int(int(linked_settlement.get("population", 0))),
						UITokens.format_int(int(linked_settlement.get("garrison", 0)))
					])
		if not live_lines.is_empty():
			_add_atlas_detail(body, "EXISTING SETTLEMENT REGISTER · READ-ONLY", "\n".join(live_lines))

		var campaign_context: String = _format_landmark_campaign_context(entry)
		if not campaign_context.is_empty():
			_add_atlas_detail(body, "LIVE CAMPAIGN CONTEXT · READ-ONLY", campaign_context)

		_add_atlas_detail(body, "ARCHITECTURAL IDENTITY", str(entry.get("architecturalThesis", "")))
		_add_atlas_detail(body, "VISUAL LANGUAGE", str(entry.get("visualIdentity", "")))
		_add_atlas_detail(body, "HISTORICAL LAYERS", _format_governance_items(entry.get("historicalLayers", []) as Array))
		_add_atlas_detail(body, "LANDMARKS & STRUCTURES", _format_governance_items(entry.get("architecture", []) as Array))
		var districts: Array = entry.get("districts", []) as Array
		if not districts.is_empty():
			_add_atlas_detail(body, "PRECINCTS · NOT NEW SETTLEMENTS", _format_governance_items(districts))
		_add_atlas_detail(body, "INSTITUTIONS & RESPONSIBILITY", _format_governance_items(entry.get("institutions", []) as Array))
		_add_atlas_detail(body, "STRATEGIC DEPENDENCIES", _format_governance_items(entry.get("strategicDependencies", []) as Array))
		_add_atlas_detail(body, "EXISTING GAMEPLAY CONNECTIONS", _format_governance_items(entry.get("gameplayConnections", []) as Array))
		_add_atlas_detail(body, "PHYSICAL & POLITICAL LIMITS", _format_governance_items(entry.get("physicalAndPoliticalLimits", []) as Array))
		var landmark_program: Dictionary = entry.get("landmarkProgram", {}) as Dictionary
		if not landmark_program.is_empty():
			_add_landmark_program(body, landmark_program)

		var settlement_id: String = str(entry.get("settlementId", ""))
		var linked_ids: Array = entry.get("linkedSettlementIds", []) as Array
		var button_ids: Array[String] = []
		if not settlement_id.is_empty() and Vault.settlements_by_id.has(settlement_id):
			button_ids.append(settlement_id)
		else:
			for linked_v: Variant in linked_ids:
				var linked_id: String = str(linked_v)
				if Vault.settlements_by_id.has(linked_id) and not button_ids.has(linked_id):
					button_ids.append(linked_id)
		for target_id: String in button_ids:
			var focus_id: String = target_id
			var target: Dictionary = Vault.settlements_by_id.get(focus_id, {}) as Dictionary
			var focus_btn := Button.new()
			focus_btn.text = "LOCATE · %s" % str(target.get("name", focus_id)).to_upper()
			focus_btn.custom_minimum_size = Vector2(0, 34)
			focus_btn.add_theme_stylebox_override("normal", UITokens.make_vellum_well_style())
			focus_btn.add_theme_color_override("font_color", UITokens.INK_DARK)
			focus_btn.pressed.connect(func() -> void:
				locate_settlement_requested.emit(focus_id)
			)
			body.add_child(focus_btn)

		var sources: Array = entry.get("sourceReferences", []) as Array
		_add_atlas_detail(body, "CANON SOURCES", _format_governance_items(sources))

	_add_northern_archipelago_card(list_vb)

	if entries.is_empty():
		var empty := Label.new()
		empty.text = "No architectural records are loaded. Existing settlement data remains unchanged."
		empty.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(empty, 12, UITokens.INK_MUTED)
		list_vb.add_child(empty)



func _add_northern_archipelago_card(parent: VBoxContainer) -> void:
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
	_add_atlas_detail(body, "GEOGRAPHIC BOUNDARY", "%s\n%s\n%s" % [
		str(region_info.get("geography", "")),
		str(region_info.get("frontier", "")),
		str(region_info.get("mapPolicy", "No map geometry is registered."))
	])
	var people: Dictionary = region.get("people", {}) as Dictionary
	_add_atlas_detail(body, "THE AESKAR · HUMAN NORTHERN CONFEDERACY", "%s\nPolitical form: %s\nLanguage: %s\n%s" % [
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
	_add_atlas_detail(body, "FOUR ECOLOGICAL REGIONS", "\n".join(zone_lines))
	var groups: Array = people.get("groups", []) as Array
	var group_lines: PackedStringArray = PackedStringArray()
	for group_v: Variant in groups:
		if group_v is Dictionary:
			var group: Dictionary = group_v as Dictionary
			group_lines.append("%s — %s" % [str(group.get("name", "")), str(group.get("role", ""))])
	_add_atlas_detail(body, "FIVE CULTURAL GROUPINGS", "\n".join(group_lines))
	var institutions: Array = region.get("institutions", []) as Array
	var institution_lines: PackedStringArray = PackedStringArray()
	for institution_v: Variant in institutions:
		if institution_v is Dictionary:
			var institution: Dictionary = institution_v as Dictionary
			institution_lines.append("%s — %s" % [str(institution.get("name", "")), str(institution.get("description", ""))])
	_add_atlas_detail(body, "THE GREAT MOOT & NORTHERN OFFICES", "\n".join(institution_lines))

	var moot_circles: Array = region.get("mootCircles", []) as Array
	var moot_lines: PackedStringArray = PackedStringArray()
	for circle_v: Variant in moot_circles:
		if circle_v is Dictionary:
			var circle: Dictionary = circle_v as Dictionary
			moot_lines.append("%s — %s" % [str(circle.get("name", "")), str(circle.get("mandate", ""))])
	_add_atlas_detail(body, "THE NINE FIRES · FIVE CULTURAL & FOUR CIVIC CIRCLES", "\n".join(moot_lines))
	var laws: Array = region.get("law", []) as Array
	var law_lines: PackedStringArray = PackedStringArray()
	for law_v: Variant in laws:
		if law_v is Dictionary:
			var law: Dictionary = law_v as Dictionary
			law_lines.append("%s — %s" % [str(law.get("name", "")), str(law.get("description", ""))])
	_add_atlas_detail(body, "AESKAR LAW & CUSTOM", "\n".join(law_lines))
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
	_add_atlas_detail(body, "NORTHERN FAUNA · HABITAT, FOOD WEB & GAMEPLAY", "\n\n".join(fauna_lines))
	var character_lines: PackedStringArray = PackedStringArray()
	for character_v: Variant in region.get("characters", []) as Array:
		if character_v is Dictionary:
			var character: Dictionary = character_v as Dictionary
			character_lines.append("%s — %s" % [str(character.get("name", "")), str(character.get("title", ""))])
	_add_atlas_detail(body, "PEOPLE FIRST ENCOUNTERED BEYOND THE MONOLITH", "\n".join(character_lines))
	var state: Dictionary = CampaignState.northern_frontier
	_add_atlas_detail(body, "LIVE CAMPAIGN STATE · SAVED", _northern_frontier_status(state))
	_add_atlas_detail(body, "CAMPAIGN ARC · THE IRON DEBT", str((region.get("storyArc", {}) as Dictionary).get("title", "The Iron Debt")) + "\nFive linked decisions govern first contact, herd protection, iron trade, the Great Moot and the Last Passage. The selected ending records a political direction, not a prewritten battle or territorial conquest.")


func _northern_frontier_status(state: Dictionary) -> String:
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


func _format_landmark_campaign_context(entry: Dictionary) -> String:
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


func _format_greybridge_campaign_context(crossing: Dictionary) -> String:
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


func _black_stair_choice_for_stage(crossing: Dictionary, target_stage: int) -> String:
	for history_v: Variant in crossing.get("choice_history", []) as Array:
		if not history_v is Dictionary:
			continue
		var history: Dictionary = history_v as Dictionary
		if int(history.get("stage", -1)) == target_stage:
			return str(history.get("choice_id", ""))
	return ""


func _format_greybridge_black_stair_choice(choice_id: String) -> String:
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


func _count_landmark_route_edges(site_ids: Array[String]) -> int:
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


func _format_landmark_polity_context(site_ids: Array[String]) -> String:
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


func _format_deep_reach_survey_context() -> String:
	var layer_names: Array[String] = [
		"Broken Crown", "Black Flumes", "Sunken Veins", "Iron Veins", "Crownless Deep"
	]
	var survey: Array = CampaignState.deep_reach_survey_pct
	var parts: PackedStringArray = PackedStringArray()
	for index: int in range(mini(layer_names.size(), survey.size())):
		parts.append("%s %d%%" % [layer_names[index], clampi(int(survey[index]), 0, 100)])
	return _join_landmark_parts(parts, " · ")


func _join_landmark_parts(parts: PackedStringArray, delimiter: String) -> String:
	var combined: String = ""
	for index: int in range(parts.size()):
		if index > 0:
			combined += delimiter
		combined += parts[index]
	return combined


func _format_active_march_context() -> String:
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


func _add_landmark_program(parent: VBoxContainer, program: Dictionary) -> void:
	var charter := PanelContainer.new()
	charter.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	parent.add_child(charter)
	var charter_body := VBoxContainer.new()
	charter_body.add_theme_constant_override("separation", 5)
	charter.add_child(charter_body)

	var eyebrow := Label.new()
	eyebrow.text = "LANDMARK DEVELOPMENT CHARTER · DESIGN INTENT"
	eyebrow.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(eyebrow, 9, UITokens.INK_MUTED)
	charter_body.add_child(eyebrow)

	var signature := Label.new()
	signature.text = str(program.get("signatureVisual", "Signature visual not recorded."))
	signature.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_display_label(signature, 13, UITokens.INK_DARK)
	charter_body.add_child(signature)

	_add_atlas_detail(charter_body, "HISTORICAL MEANING", str(program.get("historicalMeaning", "")))
	var decisions: Dictionary = program.get("designDecisions", {}) as Dictionary
	for decision_key: String in ["ADD", "DEEPEN", "ADAPT", "REJECT"]:
		var items: Array = decisions.get(decision_key, []) as Array
		if not items.is_empty():
			_add_atlas_detail(charter_body, decision_key + " · DEVELOPMENT DECISION", _format_governance_items(items))

	_add_atlas_detail(charter_body, "EXISTING LIVE GAMEPLAY CONNECTIONS", _format_governance_items(program.get("existingGameplayHooks", []) as Array))
	_add_atlas_detail(charter_body, "CANON GUARDRAILS", _format_governance_items(program.get("canonGuardrails", []) as Array))

	var frontier: Dictionary = program.get("frontierResearch", {}) as Dictionary
	if not frontier.is_empty():
		_add_atlas_detail(charter_body, "NORTHERN FRONTIER · DAY-1 EVIDENCE BOUNDARY", "%s\nContact: %s\nEcology: %s" % [
			str(frontier.get("geographicBoundary", "")),
			str(frontier.get("contactStatus", "")),
			str(frontier.get("ecologicalStatus", ""))
		])
		_add_atlas_detail(charter_body, "EVIDENCE GATES", _format_governance_items(frontier.get("evidenceGates", []) as Array))
		_add_atlas_detail(charter_body, "CAMPAIGN ECOLOGY · REGIONAL SPECIES DOSSIER", _format_governance_items(frontier.get("inspirationGroups", []) as Array))

	var boundary := Label.new()
	boundary.text = str(program.get("implementationBoundary", "Design reference only."))
	boundary.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(boundary, 9, UITokens.INK_MUTED)
	charter_body.add_child(boundary)


func _format_governance_items(items: Array) -> String:
	var lines: PackedStringArray = PackedStringArray()
	for item: Variant in items:
		lines.append(str(item))
	return "\n".join(lines)

func _find_governance_profile(polity_id: String) -> Dictionary:
	var governance: Dictionary = Vault.civilization_atlas.get("governanceAndSocialControl", {}) as Dictionary
	for profile_v: Variant in governance.get("profiles", []) as Array:
		if not profile_v is Dictionary:
			continue
		var profile: Dictionary = profile_v as Dictionary
		if str(profile.get("polityId", "")) == polity_id:
			return profile
	return {}

func _find_civilization_realm(realm_id: String) -> Dictionary:
	for realm_v: Variant in Vault.civilization_atlas.get("realms", []) as Array:
		if typeof(realm_v) != TYPE_DICTIONARY:
			continue
		var realm: Dictionary = realm_v as Dictionary
		if str(realm.get("id", "")) == realm_id:
			return realm
	return {}

func _add_atlas_detail(parent: VBoxContainer, heading: String, detail: String) -> void:
	if detail.strip_edges().is_empty():
		return
	var lbl := Label.new()
	lbl.text = "%s\n%s" % [heading, detail]
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(lbl, 11, UITokens.INK_DARK)
	parent.add_child(lbl)

func _append_atlas_registers(parent: VBoxContainer) -> void:
	var atlas: Dictionary = Vault.civilization_atlas
	var calendar: Dictionary = atlas.get("calendar", {}) as Dictionary
	var month_names: Array = calendar.get("months", []) as Array
	var calendar_hdr := SectionHeader.new()
	parent.add_child(calendar_hdr)
	calendar_hdr.configure("CAMPAIGN RECKONING", "RELATIVE SIMULATION CALENDAR · NO ABSOLUTE HISTORICAL YEAR ASSIGNED", false)
	var calendar_lbl := Label.new()
	calendar_lbl.text = "%d-day campaign year · four %d-day seasons · %d named months and one intercalary day. Opening: %s %d · %s · %02d:00. The campaign clock does not rewrite historical dates, birthdays or pre-opening regnal years." % [
		int(calendar.get("daysPerYear", 365)),
		int(calendar.get("daysPerSeason", 91)),
		month_names.size(),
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
	for feature_v: Variant in geography:
		if typeof(feature_v) != TYPE_DICTIONARY:
			continue
		var feature: Dictionary = feature_v as Dictionary
		var label := Label.new()
		label.text = "%s · %s / %s\n%s\n%s" % [
			str(feature.get("name", "Unnamed feature")).to_upper(),
			str(feature.get("type", "feature")).replace("_", " ").to_upper(),
			str(feature.get("region", "region not recorded")),
			str(feature.get("role", "")),
			str(feature.get("geometryStatus", "No coordinate status recorded."))
		]
		label.autowrap_mode = TextServer.AUTOWRAP_WORD
		UITokens.style_serif_label(label, 11, UITokens.INK_DARK)
		parent.add_child(label)

	var languages: Array = atlas.get("languages", []) as Array
	var language_hdr := SectionHeader.new()
	parent.add_child(language_hdr)
	language_hdr.configure("LANGUAGES, DIALECTS & SCRIBAL REGISTERS", "%d DISTINCT LANGUAGE SEEDS · TRANSLATION UNCERTAINTY RETAINED" % languages.size(), false)
	for language_v: Variant in languages:
		if typeof(language_v) != TYPE_DICTIONARY:
			continue
		var language: Dictionary = language_v as Dictionary
		_add_atlas_detail(parent, str(language.get("name", "Uncatalogued tongue")) + " · " + str(language.get("status", "")), str(language.get("note", "")))

	var civic: Dictionary = atlas.get("smallfolkAndCivicLife", {}) as Dictionary
	var civic_hdr := SectionHeader.new()
	parent.add_child(civic_hdr)
	civic_hdr.configure("SMALLFOLK, GUILDS & THE LIFE OF SETTLEMENTS", "CIVIC PRESSURES ARE GROUNDED IN LOCAL CONDITIONS · NO DEFAULT PUBLIC-OPINION SCORE", false)
	_add_atlas_detail(parent, "OCCUPATIONS", str(civic.get("occupations", [])))
	_add_atlas_detail(parent, "PRESSURE CHANNELS", str(civic.get("pressureChannels", [])))
	_add_atlas_detail(parent, "SIMULATION RULE", str(civic.get("rule", "")))

	var maritime: Dictionary = atlas.get("maritimeDoctrine", {}) as Dictionary
	var maritime_hdr := SectionHeader.new()
	parent.add_child(maritime_hdr)
	maritime_hdr.configure("SKELD & THE MARITIME REALMS · SEA LAW AND FLEETS", "VESSEL CLASSES, HARBOUR JURISDICTION & PHYSICAL NAVAL LIMITS", false)
	for vessel_v: Variant in maritime.get("vesselTypes", []) as Array:
		if typeof(vessel_v) != TYPE_DICTIONARY:
			continue
		var vessel: Dictionary = vessel_v as Dictionary
		_add_atlas_detail(parent, str(vessel.get("name", "Vessel")) + " · " + str(vessel.get("role", "")), str(vessel.get("limits", "")))
	_add_atlas_detail(parent, "NAVAL COMBAT FACTORS", str(maritime.get("combatFactors", [])))
	_add_atlas_detail(parent, "MARITIME LEGAL DISTINCTIONS", str(maritime.get("legalDistinctions", [])))
	_add_atlas_detail(parent, "NAVAL GEOGRAPHY RULE", str(maritime.get("rule", "")))

	var institutions: Array = atlas.get("institutions", []) as Array
	var inst_hdr := SectionHeader.new()
	parent.add_child(inst_hdr)
	inst_hdr.configure("SCHOLARLY, CIVIC & HOUSEHOLD INSTITUTIONS", "%d SOURCE-BOUNDED INSTITUTIONAL ENTRIES" % institutions.size(), false)
	for institution_v: Variant in institutions:
		if typeof(institution_v) != TYPE_DICTIONARY:
			continue
		var institution: Dictionary = institution_v as Dictionary
		_add_atlas_detail(parent, str(institution.get("name", "Institution")) + " · " + str(institution.get("type", "")), str(institution.get("scope", "")) + " LIMIT: " + str(institution.get("limits", "")) + " GAMEPLAY: " + str(institution.get("gameplayUse", "")))

	var laws: Array = atlas.get("legalCustoms", []) as Array
	var law_hdr := SectionHeader.new()
	parent.add_child(law_hdr)
	law_hdr.configure("MARRIAGE, GUEST RIGHT & LEGAL CUSTOMS", "%d CUSTOMS WITH EXPLICIT JURISDICTIONAL LIMITS" % laws.size(), false)
	for law_v: Variant in laws:
		if typeof(law_v) != TYPE_DICTIONARY:
			continue
		var law: Dictionary = law_v as Dictionary
		_add_atlas_detail(parent, str(law.get("name", "Custom")), str(law.get("scope", "")) + " LIMIT: " + str(law.get("limits", "")))

	var houses: Array = atlas.get("minorHouses", []) as Array
	var houses_hdr := SectionHeader.new()
	parent.add_child(houses_hdr)
	houses_hdr.configure("MINOR HOUSES & HERALDRY", "%d HOUSE OR CLAN REFERENCES · NO UNREGISTERED SEATS OR TROOPS" % houses.size(), false)
	for house_v: Variant in houses:
		if typeof(house_v) != TYPE_DICTIONARY:
			continue
		var house: Dictionary = house_v as Dictionary
		_add_atlas_detail(parent, str(house.get("name", "House")) + " · " + str(house.get("rank", "")), "Words: " + str(house.get("words", "")) + " Arms: " + str(house.get("arms", "")) + " Seat: " + str(house.get("seatStatus", "")) + " " + str(house.get("limits", "")))

	var ballads: Array = atlas.get("ballads", []) as Array
	var songs_hdr := SectionHeader.new()
	parent.add_child(songs_hdr)
	songs_hdr.configure("BALLADS & THE MEMORY OF THE REALMS", "%d ORIGINAL IN-WORLD SONG TRADITIONS · NO EXISTING MUSIC FILES REPLACED" % ballads.size(), false)
	for ballad_v: Variant in ballads:
		if typeof(ballad_v) != TYPE_DICTIONARY:
			continue
		var ballad: Dictionary = ballad_v as Dictionary
		_add_atlas_detail(parent, str(ballad.get("title", "Ballad")) + " · " + str(ballad.get("tradition", "")), str(ballad.get("use", "")) + " " + str(ballad.get("status", "")))

	var banking: Dictionary = atlas.get("bankingAndCredit", {}) as Dictionary
	var banking_hdr := SectionHeader.new()
	parent.add_child(banking_hdr)
	banking_hdr.configure("BANKING HOUSES, CREDIT & SOVEREIGN DEBT", "COMPETING INSTITUTIONS · NO CONTINENT-WIDE MONOPOLY", false)
	_add_atlas_detail(parent, str(banking.get("title", "Banking and Credit")), str(banking.get("institutions", "")))
	_add_atlas_detail(parent, "RECORDED INSTRUMENTS", str(banking.get("instruments", [])))
	_add_atlas_detail(parent, "CREDIT RULES", str(banking.get("gameplayRules", [])))
	_add_atlas_detail(parent, "FISCAL GUARDRAILS", str(banking.get("guardrails", "")))

	var intelligence: Dictionary = atlas.get("intelligenceAndEvidence", {}) as Dictionary
	var intelligence_hdr := SectionHeader.new()
	parent.add_child(intelligence_hdr)
	intelligence_hdr.configure("HUMAN INTELLIGENCE & EVIDENCE", "SOURCE ACCESS, MOTIVE, EXPOSURE AND INDEPENDENT CUSTODY", false)
	_add_atlas_detail(parent, str(intelligence.get("title", "Intelligence and Evidence")), str(intelligence.get("sources", [])))
	_add_atlas_detail(parent, "EVIDENCE RULES", str(intelligence.get("rules", [])))
	_add_atlas_detail(parent, "EXISTING GAMEPLAY", str(intelligence.get("gameplayUse", "")))
	_add_atlas_detail(parent, "INTELLIGENCE GUARDRAILS", str(intelligence.get("guardrails", "")))

	var health: Dictionary = atlas.get("publicHealthAndRecovery", {}) as Dictionary
	var health_hdr := SectionHeader.new()
	parent.add_child(health_hdr)
	health_hdr.configure("MEDICINE, DISEASE & QUARANTINE", "PUBLIC HEALTH REFERENCE · NO OUTBREAK IS AUTOMATICALLY ACTIVE", false)
	_add_atlas_detail(parent, str(health.get("title", "Public Health")), str(health.get("carePrinciples", [])))
	_add_atlas_detail(parent, "OUTBREAK RULES", str(health.get("outbreakRules", [])))
	_add_atlas_detail(parent, "GAMEPLAY BOUNDARY", str(health.get("gameplayUse", "")))
	_add_atlas_detail(parent, "MEDICAL GUARDRAILS", str(health.get("guardrails", "")))

	var occupation: Dictionary = atlas.get("warAndOccupation", {}) as Dictionary
	var occupation_hdr := SectionHeader.new()
	parent.add_child(occupation_hdr)
	occupation_hdr.configure("WAR, SURRENDER & OCCUPATION", "VICTORY IS NOT THE SAME AS LAWFUL TERRITORIAL CONTROL", false)
	_add_atlas_detail(parent, str(occupation.get("title", "Occupation")), str(occupation.get("stages", [])))
	_add_atlas_detail(parent, "ADMINISTRATION PRINCIPLES", str(occupation.get("principles", [])))
	_add_atlas_detail(parent, "GAMEPLAY INTEGRATION", str(occupation.get("gameplayUse", "")))
	_add_atlas_detail(parent, "OCCUPATION GUARDRAILS", str(occupation.get("guardrails", "")))

	var legitimacy: Dictionary = atlas.get("legitimacyAndPublicConfidence", {}) as Dictionary
	var legitimacy_hdr := SectionHeader.new()
	parent.add_child(legitimacy_hdr)
	legitimacy_hdr.configure("LEGITIMACY & PUBLIC CONFIDENCE", "LAWFUL TITLE, CONSENT, SUPPORT AND FEAR ARE DISTINCT", false)
	for measure_v: Variant in legitimacy.get("distinctMeasures", []) as Array:
		if typeof(measure_v) != TYPE_DICTIONARY:
			continue
		var measure: Dictionary = measure_v as Dictionary
		_add_atlas_detail(parent, str(measure.get("label", "Measure")), str(measure.get("meaning", "")))
	_add_atlas_detail(parent, "POLITICAL RULES", str(legitimacy.get("rules", "")))
	_add_atlas_detail(parent, "SUCCESSION GUARDRAILS", str(legitimacy.get("guardrails", "")))

	var governance: Dictionary = atlas.get("governanceAndSocialControl", {}) as Dictionary
	var governance_hdr := SectionHeader.new()
	parent.add_child(governance_hdr)
	governance_hdr.configure("GOVERNANCE & SOCIAL CONTROL", "13 SOURCE-BOUNDED POLITY PROFILES · NO UNIVERSAL FEAR OR POPULARITY SCORE", false)
	_add_atlas_detail(parent, str(governance.get("title", "The Measure of Rule")), str(governance.get("editorialStatus", "")))
	for dimension_v: Variant in governance.get("dimensions", []) as Array:
		if dimension_v is Dictionary:
			var dimension: Dictionary = dimension_v as Dictionary
			_add_atlas_detail(parent, str(dimension.get("label", "Governance dimension")), str(dimension.get("meaning", "")))
	var mechanism_hdr := SectionHeader.new()
	parent.add_child(mechanism_hdr)
	var mechanisms: Array = governance.get("mechanisms", []) as Array
	mechanism_hdr.configure("METHODS OF POWER & SOCIAL CONTROL", "%d DISTINCT MECHANISMS · SOURCE EVIDENCE REQUIRED" % mechanisms.size(), false)
	for mechanism_v: Variant in mechanisms:
		if mechanism_v is Dictionary:
			var mechanism: Dictionary = mechanism_v as Dictionary
			_add_atlas_detail(parent, str(mechanism.get("label", "Method")), str(mechanism.get("description", "")))
	_add_atlas_detail(parent, "LIVE GAMEPLAY RULES", _format_governance_items(governance.get("gameplayRules", []) as Array))
	_add_atlas_detail(parent, "GOVERNANCE GUARDRAILS", _format_governance_items(governance.get("guardrails", []) as Array))
	for local_v: Variant in governance.get("localAuthorities", []) as Array:
		if local_v is Dictionary:
			var local: Dictionary = local_v as Dictionary
			var local_person: Dictionary = Vault.characters_by_id.get(str(local.get("characterId", "")), {}) as Dictionary
			_add_atlas_detail(parent, "BOUNDED LOCAL AUTHORITY · " + str(local_person.get("name", "Existing local office")), str(local.get("authorityStatus", "")) + "\n" + str(local.get("methodSummary", "")) + "\nLIMITS: " + _format_governance_items(local.get("limits", []) as Array))
	for claimant_v: Variant in governance.get("politicalClaimants", []) as Array:
		if claimant_v is Dictionary:
			var claimant: Dictionary = claimant_v as Dictionary
			var claimant_person: Dictionary = Vault.characters_by_id.get(str(claimant.get("characterId", "")), {}) as Dictionary
			_add_atlas_detail(parent, "VALEDORN CLAIMANT · " + str(claimant_person.get("name", "Existing claimant")), str(claimant.get("status", "")) + "\n" + str(claimant.get("politicalLogic", "")) + "\nLIMIT: " + str(claimant.get("limit", "")))

	var history: Dictionary = atlas.get("historicalMemory", {}) as Dictionary
	var history_hdr := SectionHeader.new()
	parent.add_child(history_hdr)
	history_hdr.configure("HISTORICAL ENCYCLOPEDIA & COMPETING ACCOUNTS", "LIMITED VIEWPOINTS · PROVENANCE · DISPUTED INTERPRETATION", false)
	_add_atlas_detail(parent, str(history.get("title", "Historical Memory")), str(history.get("traditions", [])))
	_add_atlas_detail(parent, "EDITORIAL RULES", str(history.get("editorialRules", [])))
	_add_atlas_detail(parent, "ARCHIVE RELATIONSHIP", str(history.get("gameplayUse", "")))
	_add_atlas_detail(parent, "HISTORICAL GUARDRAIL", str(history.get("guardrails", "")))

	var frontier: Dictionary = atlas.get("frontierScenario", {}) as Dictionary
	var frontier_hdr := SectionHeader.new()
	parent.add_child(frontier_hdr)
	frontier_hdr.configure(str(frontier.get("title", "Northern Frontier Scenario")).to_upper(), str(frontier.get("status", "Unclassified")), false)
	_add_atlas_detail(parent, "SCENARIO PREMISE", str(frontier.get("premise", "")) + " PRESSURES: " + str(frontier.get("possiblePressures", [])) + " SUPERNATURAL RULE: " + str(frontier.get("supernaturalRule", "")) + " ACTIVATION: " + str(frontier.get("activationRule", "")))

func _clear() -> void:
	for c: Node in _content_box.get_children():
		c.queue_free()

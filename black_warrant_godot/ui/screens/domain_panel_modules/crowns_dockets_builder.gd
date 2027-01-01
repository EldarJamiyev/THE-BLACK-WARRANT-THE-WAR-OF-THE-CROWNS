extends RefCounted
## CrownsDocketsBuilder — Valedorn Claim Docket & Story Evidence Archive views (from 79993613).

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


static func build_valedorn_claims_view(vb: VBoxContainer, open_char_sig: Signal) -> void:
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
				open_char_sig.emit(target_id)
			)
			content.add_child(dossier_button)

	var distinction := Label.new()
	distinction.text = "CONSTITUTIONAL DISTINCTION: Four of seven formal recognitions apply to the continental High Throne. They do not decide Valedorn's separate royal succession. The panel records each case; it does not cast a vote, authenticate the Testament, select an heir or settle the Crown."
	distinction.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(distinction, 11, UITokens.INK_DARK, true)
	vb.add_child(distinction)



static func build_story_evidence_view(vb: VBoxContainer, open_char_sig: Signal, locate_sig: Signal) -> void:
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
				locate_sig.emit(focus_id)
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
					open_char_sig.emit(target_id)
				)
				link_row.add_child(dossier_button)



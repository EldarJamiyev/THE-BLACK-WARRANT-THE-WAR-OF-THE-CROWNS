class_name CouncilCourtDrawer
extends PanelContainer
## Portrait-first right-hand Council & Court drawer, using the six canonical KingdomSim council holders.

signal close_requested()
signal inspect_character_requested(character_id: String)
signal task_requested(character_id: String, task_id: String)
signal dossier_requested(character_id: String)

const MEMBERS: Array[Dictionary] = [
	{"id":"alistair_penrose","role":"CHANCELLOR","focus":"diplomacy","task":"Laws & Electoral Council","metric":"electors"},
	{"id":"aliya_jamiyeva","role":"FIRST CIVIL REGENT","focus":"loyalty","task":"Civil Regency & Household","metric":"regency"},
	{"id":"cedric_ravenshield","role":"MARSHAL","focus":"security","task":"Black Banner Command","metric":"banner"},
	{"id":"korvin_varga","role":"MASTER OF WORKS","focus":"prosperity","task":"Domain & Deep Reach","metric":"deep_reach"},
	{"id":"edran_thalen","role":"ACADEMY MASTER","focus":"influence","task":"Academy & Officer Training","metric":"academy"},
	{"id":"torren_reed","role":"FRONTIER WARDEN","focus":"security","task":"31-Station Frontier Watch","metric":"watch"}
]
var _cards: Dictionary = {}
var _rings: Dictionary = {}
var _status: Label

func _ready() -> void:
	name = "CouncilCourtDrawer"
	if not CampaignState.state_changed.is_connected(refresh):
		CampaignState.state_changed.connect(refresh)
	custom_minimum_size = Vector2(410, 0)
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	mouse_filter = Control.MOUSE_FILTER_STOP
	add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 8)
	add_child(root)
	_build_header(root)
	_build_eldar_hero(root)
	var scroll := ScrollContainer.new()
	scroll.name = "CouncilRosterScroll"
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.mouse_filter = Control.MOUSE_FILTER_STOP
	root.add_child(scroll)
	var roster := VBoxContainer.new()
	roster.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	roster.add_theme_constant_override("separation", 6)
	scroll.add_child(roster)
	var title := Label.new()
	title.text = "THE SIX OFFICES · CURRENT CANONICAL HOLDERS"
	UITokens.style_display_label(title, 11, UITokens.BRASS_BRIGHT)
	roster.add_child(title)
	var quick_actions := HBoxContainer.new()
	quick_actions.add_theme_constant_override("separation", 6)
	root.add_child(quick_actions)
	var scheme_button := Button.new()
	scheme_button.text = "INTRIGUE & SCHEMES"
	scheme_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scheme_button.pressed.connect(func() -> void: task_requested.emit("eldar_garamov", "scheme"))
	quick_actions.add_child(scheme_button)
	var dynasty_button := Button.new()
	dynasty_button.text = "DYNASTY & SUCCESSION"
	dynasty_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dynasty_button.pressed.connect(func() -> void: task_requested.emit("eldar_garamov", "dynasty"))
	quick_actions.add_child(dynasty_button)

	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 7)
	grid.add_theme_constant_override("v_separation", 7)
	roster.add_child(grid)
	for spec: Dictionary in MEMBERS:
		var card := _build_member_card(spec)
		grid.add_child(card)
		_cards[str(spec["id"])] = card
	_status = Label.new()
	_status.text = "OFFICE ACTIONS OPEN THEIR NATIVE WORKSPACES · CANONICAL SEATS ARE NOT FREELY REASSIGNED."
	_status.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(_status, 9, UITokens.IVORY_MUTED)
	root.add_child(_status)
	refresh()

func _build_header(parent: VBoxContainer) -> void:
	var header := PanelContainer.new()
	header.add_theme_stylebox_override("panel", UITokens.make_walnut_header_style())
	parent.add_child(header)
	var row := HBoxContainer.new()
	header.add_child(row)
	var titles := VBoxContainer.new()
	titles.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(titles)
	var title := Label.new()
	title.text = "COUNCIL & COURT"
	UITokens.style_display_label(title, 17, UITokens.BRASS_BRIGHT)
	titles.add_child(title)
	var subtitle := Label.new()
	subtitle.text = "THE GARAMOV HOUSEHOLD · SIX OFFICES"
	UITokens.style_ui_label(subtitle, 9, UITokens.IVORY_MUTED)
	titles.add_child(subtitle)
	var close := Button.new()
	close.text = "×"
	close.custom_minimum_size = Vector2(34, 32)
	close.pressed.connect(func() -> void: close_requested.emit())
	row.add_child(close)

func _build_eldar_hero(parent: VBoxContainer) -> void:
	var ch: Dictionary = Vault.characters_by_id.get("eldar_garamov", {}) as Dictionary
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	parent.add_child(card)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	card.add_child(row)
	row.add_child(_portrait("eldar_garamov", 88, 106))
	var details := VBoxContainer.new()
	details.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(details)
	var name := Label.new()
	name.text = "ELDAR GARAMOV"
	UITokens.style_display_label(name, 15, UITokens.INK_DARK)
	details.add_child(name)
	var title := Label.new()
	title.text = "GRAND DUKE · HOUSE GARAMOV"
	title.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(title, 10, UITokens.INK_MUTED)
	details.add_child(title)
	var traits := Label.new()
	var trait_list: Array = ch.get("traits", []) as Array
	traits.text = " · ".join(PackedStringArray(trait_list.slice(0, mini(3, trait_list.size())))) if not trait_list.is_empty() else "The Black Warrant"
	traits.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(traits, 11, UITokens.INK_DARK)
	details.add_child(traits)
	var open := Button.new()
	open.text = "OPEN FULL DOSSIER BOOK"
	UITokens.apply_dilemma_button_style(open, true)
	open.pressed.connect(func() -> void: dossier_requested.emit("eldar_garamov"))
	details.add_child(open)

func _build_member_card(spec: Dictionary) -> PanelContainer:
	var cid: String = str(spec.get("id", ""))
	var ch: Dictionary = Vault.characters_by_id.get(cid, {}) as Dictionary
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	card.custom_minimum_size = Vector2(0, 168)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 4)
	card.add_child(body)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	body.add_child(row)
	row.add_child(_portrait(cid, 48, 58))
	var identity := VBoxContainer.new()
	identity.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(identity)
	var name := Label.new()
	name.text = str(ch.get("name", cid.replace("_", " ").capitalize()))
	name.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(name, 11, UITokens.IVORY)
	identity.add_child(name)
	var role := Label.new()
	role.text = str(spec.get("role", "OFFICE")).to_upper()
	role.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_ui_label(role, 9, UITokens.BRASS_BRIGHT)
	identity.add_child(role)
	var stats: Dictionary = ch.get("dossierStats", ch.get("stats", {})) as Dictionary
	var focus_key: String = str(spec.get("focus", "intelligence"))
	var rating: int = int(stats.get(focus_key, 50))
	var footer := HBoxContainer.new()
	footer.alignment = BoxContainer.ALIGNMENT_CENTER
	footer.add_theme_constant_override("separation", 4)
	body.add_child(footer)
	var ring := TaskProgressRing.new()
	ring.progress = _task_progress(str(spec.get("metric", "")))
	ring.custom_minimum_size = Vector2(30, 30)
	footer.add_child(ring)
	_rings[cid] = ring
	var rating_label := Label.new()
	rating_label.text = "%d · %s" % [rating, str(spec.get("task", ""))]
	rating_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rating_label.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_mono_label(rating_label, 9, UITokens.IVORY)
	footer.add_child(rating_label)
	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 3)
	body.add_child(actions)
	var inspect := Button.new()
	inspect.text = "INSPECT"
	inspect.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	inspect.custom_minimum_size = Vector2(0, 26)
	inspect.pressed.connect(func() -> void: inspect_character_requested.emit(cid))
	actions.add_child(inspect)
	var duty := Button.new()
	duty.text = "DUTY"
	duty.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	duty.custom_minimum_size = Vector2(0, 26)
	var task_id: String = str(spec.get("metric", ""))
	duty.pressed.connect(func() -> void: task_requested.emit(cid, task_id))
	actions.add_child(duty)
	var parley := Button.new()
	parley.text = "PARLEY"
	parley.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	parley.custom_minimum_size = Vector2(0, 26)
	parley.pressed.connect(func() -> void: inspect_character_requested.emit(cid))
	actions.add_child(parley)
	return card

func _portrait(character_id: String, width: float, height: float) -> Control:
	var frame := PanelContainer.new()
	frame.custom_minimum_size = Vector2(width, height)
	frame.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
	var ch: Dictionary = Vault.characters_by_id.get(character_id, {}) as Dictionary
	var path: String = str(ch.get("artPath", ""))
	var texture: Texture2D = Vault.load_art_texture(path) if not path.is_empty() else null
	if texture != null:
		var image := TextureRect.new()
		image.texture = texture
		image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		image.custom_minimum_size = Vector2(width - 8, height - 8)
		frame.add_child(image)
	else:
		var fallback := Label.new()
		fallback.text = _initials_from_id(character_id)
		fallback.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		fallback.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		UITokens.style_display_label(fallback, 16, UITokens.INK_DARK)
		frame.add_child(fallback)
	return frame

func _exit_tree() -> void:
	if CampaignState != null and CampaignState.state_changed.is_connected(refresh):
		CampaignState.state_changed.disconnect(refresh)

func _task_progress(metric: String) -> float:
	match metric:
		"electors":
			return clampf(float(CampaignState.electors_pledged) / float(maxi(1, CampaignState.electors_required)), 0.0, 1.0)
		"regency":
			return clampf(float(CampaignState.get_character_trust("aliya_jamiyeva")) / 100.0, 0.0, 1.0)
		"banner":
			return clampf(float(CampaignState.black_banner_active) / float(maxi(1, CampaignState.black_banner_sworn)), 0.0, 1.0)
		"deep_reach":
			var sum: int = 0
			for value: Variant in CampaignState.deep_reach_survey_pct:
				sum += int(value)
			return clampf(float(sum) / 500.0, 0.0, 1.0)
		"academy":
			return clampf(float(CampaignState.academy_training_level) / 5.0, 0.0, 1.0)
		"watch":
			return clampf(float(CampaignState.watch_station_readiness) / 100.0, 0.0, 1.0)
	return 0.0

func refresh() -> void:
	for cid: Variant in _rings.keys():
		var ring: TaskProgressRing = _rings[cid] as TaskProgressRing
		if is_instance_valid(ring):
			for member: Dictionary in MEMBERS:
				if str(member.get("id", "")) == str(cid):
					ring.progress = _task_progress(str(member.get("metric", "")))
					break

func _initials_from_id(character_id: String) -> String:
	var initials: String = ""
	for part: String in character_id.replace("_", " ").split(" "):
		if not part.is_empty() and initials.length() < 2:
			initials += part.substr(0, 1).to_upper()
	return initials if not initials.is_empty() else "?"

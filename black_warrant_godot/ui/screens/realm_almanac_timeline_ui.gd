class_name RealmAlmanacTimelineUI
extends VBoxContainer
## RealmAlmanacTimelineUI — Interactive Campaign Chronicle Timeline scrubber filtering
## entries by campaign day, season, and category with strict WCAG >= 4.5:1 northern contrast.

const CATEGORIES: Array[String] = ["All", "War", "Trade", "Council", "Winter", "Dynasty"]
const SEASONS: Array[String] = ["All Seasons", "Late Autumn", "Early Winter", "Deep Winter"]

var _slider_day: HSlider = null
var _lbl_day: Label = null
var _opt_season: OptionButton = null
var _active_category: String = "All"
var _cat_buttons: Dictionary = {}
var _entries_box: VBoxContainer = null
var _lbl_count: Label = null
var _custom_entries: Array = []

func _ready() -> void:
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_theme_constant_override("separation", 10)

	var header_card := PanelContainer.new()
	header_card.add_theme_stylebox_override("panel", UITokens.make_slate_card_style())
	add_child(header_card)
	var hvb := VBoxContainer.new()
	hvb.add_theme_constant_override("separation", 6)
	header_card.add_child(hvb)

	var title_lbl := Label.new()
	title_lbl.text = "REALM ALMANAC · CHRONICLE TIMELINE"
	UITokens.style_display_label(title_lbl, 15, UITokens.BRASS_BRIGHT)
	hvb.add_child(title_lbl)

	var controls_hb := HBoxContainer.new()
	controls_hb.add_theme_constant_override("separation", 10)
	hvb.add_child(controls_hb)

	_lbl_day = Label.new()
	_lbl_day.custom_minimum_size = Vector2(145, 0)
	UITokens.style_mono_label(_lbl_day, 12, UITokens.IVORY)
	controls_hb.add_child(_lbl_day)

	_slider_day = HSlider.new()
	_slider_day.min_value = 1.0
	_slider_day.max_value = float(maxi(2, CampaignState.campaign_day))
	_slider_day.step = 1.0
	_slider_day.value = _slider_day.max_value
	_slider_day.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_slider_day.value_changed.connect(func(_v: float) -> void: refresh())
	controls_hb.add_child(_slider_day)

	_opt_season = OptionButton.new()
	_opt_season.custom_minimum_size = Vector2(150, 30)
	for s_name: String in SEASONS:
		_opt_season.add_item(s_name)
	_opt_season.item_selected.connect(func(_i: int) -> void: refresh())
	controls_hb.add_child(_opt_season)

	var cat_hb := HBoxContainer.new()
	cat_hb.add_theme_constant_override("separation", 6)
	hvb.add_child(cat_hb)
	for cat_name: String in CATEGORIES:
		var cb := Button.new()
		cb.text = cat_name
		cb.custom_minimum_size = Vector2(78, 28)
		var cap_cat: String = cat_name
		cb.pressed.connect(func() -> void: set_category_filter(cap_cat))
		cat_hb.add_child(cb)
		_cat_buttons[cat_name] = cb

	var vellum := PanelContainer.new()
	vellum.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vellum.add_theme_stylebox_override("panel", UITokens.make_vellum_sheet_style())
	add_child(vellum)
	var vvb := VBoxContainer.new()
	vvb.add_theme_constant_override("separation", 6)
	vellum.add_child(vvb)

	_lbl_count = Label.new()
	UITokens.style_ui_label(_lbl_count, 12, UITokens.INK_DARK)
	vvb.add_child(_lbl_count)

	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vvb.add_child(scroll)
	_entries_box = VBoxContainer.new()
	_entries_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_entries_box.add_theme_constant_override("separation", 4)
	scroll.add_child(_entries_box)

	refresh()

func set_category_filter(cat_name: String) -> void:
	_active_category = cat_name if CATEGORIES.has(cat_name) else "All"
	refresh()

func set_entries_override(entries: Array) -> void:
	_custom_entries = entries.duplicate()
	if _slider_day != null:
		var max_d: int = maxi(2, CampaignState.campaign_day)
		for e_v: Variant in _custom_entries:
			max_d = maxi(max_d, extract_day_number(str(e_v)))
		_slider_day.max_value = float(max_d)
		_slider_day.value = float(max_d)
	refresh()

static func extract_day_number(line: String) -> int:
	var idx: int = line.find("Day ")
	if idx < 0:
		return 1
	var rest: String = line.substr(idx + 4)
	var digits: String = ""
	for i: int in range(rest.length()):
		var ch: String = rest.substr(i, 1)
		if ch >= "0" and ch <= "9":
			digits += ch
		else:
			break
	return maxi(1, digits.to_int()) if not digits.is_empty() else 1

static func classify_entry(line: String) -> String:
	var low: String = line.to_lower()
	if low.contains("siege") or low.contains("battle") or low.contains("victory") or low.contains("war") or low.contains("raid"):
		return "War"
	if low.contains("caravan") or low.contains("grain") or low.contains("market") or low.contains("trade") or low.contains("ransom") or low.contains("sm"):
		return "Trade"
	if low.contains("treaty") or low.contains("elector") or low.contains("council") or low.contains("law") or low.contains("pledge") or low.contains("statute"):
		return "Council"
	if low.contains("winter") or low.contains("frost") or low.contains("snow") or low.contains("storm") or low.contains("deep reach"):
		return "Winter"
	if low.contains("marriage") or low.contains("heir") or low.contains("born") or low.contains("dynasty") or low.contains("spouse"):
		return "Dynasty"
	return "All"

static func filter_entries(entries: Array, max_day: int, category: String, season_filter: String) -> Array[String]:
	var out: Array[String] = []
	var s_low: String = season_filter.to_lower()
	for e_v: Variant in entries:
		var line: String = str(e_v)
		var d: int = extract_day_number(line)
		if d > max_day:
			continue
		if category != "All" and classify_entry(line) != category:
			continue
		if season_filter != "All Seasons":
			var inferred_season: String = "deep winter" if d >= 18 else ("early winter" if d >= 8 else "late autumn")
			if not line.to_lower().contains(s_low) and inferred_season != s_low:
				continue
		out.append(line)
	return out

func get_filtered_count() -> int:
	return _entries_box.get_child_count() if _entries_box != null else 0

func refresh() -> void:
	if _slider_day == null or _entries_box == null:
		return
	var max_d: int = int(roundf(_slider_day.value))
	var season_f: String = SEASONS[_opt_season.selected] if (_opt_season != null and _opt_season.selected >= 0) else "All Seasons"
	_lbl_day.text = "Through Day %d" % max_d
	for cat_k: Variant in _cat_buttons.keys():
		var cb: Button = _cat_buttons[cat_k] as Button
		UITokens.apply_dilemma_button_style(cb, str(cat_k) == _active_category)

	var source: Array = _custom_entries if not _custom_entries.is_empty() else CampaignState.chronicle
	var filtered: Array[String] = filter_entries(source, max_d, _active_category, season_f)
	_lbl_count.text = "Showing %d of %d chronicle entries · Filter: %s · %s" % [filtered.size(), source.size(), _active_category, season_f]
	for c: Node in _entries_box.get_children():
		_entries_box.remove_child(c)
		c.queue_free()
	var shown: int = mini(60, filtered.size())
	for i: int in range(shown):
		var line: String = filtered[i]
		var card := PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITokens.make_vellum_well_style())
		var l := Label.new()
		l.autowrap_mode = TextServer.AUTOWRAP_WORD
		l.text = line
		UITokens.style_serif_label(l, 12, UITokens.INK_DARK)
		card.add_child(l)
		_entries_box.add_child(card)

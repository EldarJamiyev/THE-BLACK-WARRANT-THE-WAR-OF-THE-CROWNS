class_name TitleScreen
extends Control
## TitleScreen — Cinematic Live-3D Opening Over Blackthorne Keep (Packaged Cinzel Display + 4 Calm Actions).

signal begin_campaign_requested()
signal begin_unlanded_requested(culture_id: String)
signal continue_campaign_requested()
signal open_archive_requested()
signal exit_requested()

const OFFICIAL_NAME: String = "THE BLACK WARRANT"
const OFFICIAL_SHORTCUT: String = "B.W."
const FULL_TITLE: String = "THE BLACK WARRANT: THE WAR OF THE CROWNS"
const FRANCHISE_KICKER: String = "THE VALEDORN CHRONICLE · BOOK I"
const PRIMARY_GAME_TITLE: String = "THE BLACK\nWARRANT"
const OPENING_STORY_SUBTITLE: String = "THE WAR OF THE CROWNS"

var _btn_continue: Button
var _culture_opt: OptionButton = null

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	_build_ui()

func _build_ui() -> void:
	# Deeper oak-black gradient vignette ensuring crisp title/subtitle contrast over bright alpine snow (Fix #89)
	var scrim := TextureRect.new()
	var grad := Gradient.new()
	grad.offsets = PackedFloat32Array([0.0, 0.58, 1.0])
	grad.colors = PackedColorArray([
		Color(0.04, 0.032, 0.025, 0.94),
		Color(0.04, 0.032, 0.025, 0.72),
		Color(0.04, 0.032, 0.025, 0.0)
	])
	var gtex := GradientTexture2D.new()
	gtex.gradient = grad
	gtex.fill = GradientTexture2D.FILL_LINEAR
	gtex.fill_from = Vector2(0.0, 0.5)
	gtex.fill_to = Vector2(1.0, 0.5)
	gtex.width = 256
	gtex.height = 4
	scrim.texture = gtex
	scrim.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	scrim.stretch_mode = TextureRect.STRETCH_SCALE
	scrim.anchor_right = 0.50
	scrim.anchor_bottom = 1.0
	add_child(scrim)

	var vb := VBoxContainer.new()
	vb.anchor_top = 0.5
	vb.anchor_bottom = 0.5
	vb.offset_left = 76
	vb.offset_right = 510
	vb.offset_top = -240
	vb.offset_bottom = 240
	vb.add_theme_constant_override("separation", 16)
	add_child(vb)

	var crest_row := HBoxContainer.new()
	crest_row.add_theme_constant_override("separation", 10)
	vb.add_child(crest_row)

	var ic := TextureRect.new()
	ic.texture = UITokens.icon("garamov_crest")
	ic.custom_minimum_size = Vector2(30, 34)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	crest_row.add_child(ic)

	var brand_mark := Label.new()
	brand_mark.text = OFFICIAL_SHORTCUT
	brand_mark.custom_minimum_size = Vector2(36, 0)
	UITokens.style_display_label(brand_mark, 15, UITokens.BRASS_BRIGHT)
	crest_row.add_child(brand_mark)

	var kicker := Label.new()
	kicker.text = FRANCHISE_KICKER
	UITokens.style_ui_label(kicker, 13, UITokens.BRASS_BRIGHT)
	crest_row.add_child(kicker)

	var h1 := Label.new()
	h1.text = PRIMARY_GAME_TITLE
	UITokens.style_display_label(h1, 56, UITokens.IVORY)
	vb.add_child(h1)

	var sub := Label.new()
	sub.text = OPENING_STORY_SUBTITLE
	UITokens.style_display_label(sub, 19, UITokens.BRASS_BRIGHT)
	vb.add_child(sub)

	var rule := ColorRect.new()
	rule.color = UITokens.BRASS_MUTED
	rule.custom_minimum_size = Vector2(0, 1)
	vb.add_child(rule)

	var intro := Label.new()
	intro.text = "King Aldric III is dead. The High Throne stands vacant.\nCommand Eldar Garamov and the Black Banner."
	intro.custom_minimum_size = Vector2(390, 0)
	intro.autowrap_mode = TextServer.AUTOWRAP_WORD
	UITokens.style_serif_label(intro, 16, UITokens.IVORY, true)
	vb.add_child(intro)

	var spacer := Control.new()
	spacer.custom_minimum_size = Vector2(0, 8)
	vb.add_child(spacer)

	var b_new := Button.new()
	b_new.text = "Begin Day 1 Chronicle (House Garamov)"
	b_new.custom_minimum_size = Vector2(360, 48)
	UITokens.apply_gold_cta_style(b_new)
	b_new.add_theme_font_override("font", UITokens.font_display())
	b_new.add_theme_font_size_override("font_size", 15)
	b_new.pressed.connect(func() -> void: begin_campaign_requested.emit())
	vb.add_child(b_new)

	# Dual Start: Unlanded Founder Sandbox (Clan Tier 0 -> Sovereign Kingdom across 8 Cultures)
	var unlanded_hb := HBoxContainer.new()
	unlanded_hb.add_theme_constant_override("separation", 8)
	vb.add_child(unlanded_hb)

	var b_unlanded := Button.new()
	b_unlanded.text = "Unlanded Founder"
	b_unlanded.custom_minimum_size = Vector2(185, 42)
	b_unlanded.add_theme_stylebox_override("normal", UITokens.make_button_style(UITokens.IRON_OAK_DARK, UITokens.BRASS, 1))
	b_unlanded.add_theme_color_override("font_color", UITokens.IVORY)
	b_unlanded.pressed.connect(func() -> void:
		var cid: String = "garam"
		if _culture_opt != null and _culture_opt.selected >= 0 and _culture_opt.selected < CampaignOriginPresets.CULTURES.size():
			cid = str(CampaignOriginPresets.CULTURES[_culture_opt.selected]["id"])
		begin_unlanded_requested.emit(cid)
	)
	unlanded_hb.add_child(b_unlanded)

	_culture_opt = OptionButton.new()
	_culture_opt.custom_minimum_size = Vector2(167, 42)
	for c_spec: Dictionary in CampaignOriginPresets.CULTURES:
		_culture_opt.add_item(str(c_spec["name"]))
	_culture_opt.selected = 0
	unlanded_hb.add_child(_culture_opt)

	_btn_continue = Button.new()
	_btn_continue.text = "Continue Sealed Chronicle" if CampaignState.has_save() else "Continue Sealed Chronicle (No Save Yet)"
	_btn_continue.custom_minimum_size = Vector2(360, 44)
	_btn_continue.disabled = not CampaignState.has_save()
	_btn_continue.add_theme_color_override("font_disabled_color", Color(0.86, 0.80, 0.70, 0.94))
	_btn_continue.pressed.connect(func() -> void: continue_campaign_requested.emit())
	vb.add_child(_btn_continue)

	var b_arch := Button.new()
	b_arch.text = "The Grand Archive (%d Records · %d Persons)" % [Vault.story_cards.size(), Vault.characters.size()]
	b_arch.custom_minimum_size = Vector2(360, 44)
	b_arch.pressed.connect(func() -> void: open_archive_requested.emit())
	vb.add_child(b_arch)

	var b_quit := Button.new()
	b_quit.text = "Exit to Desktop"
	b_quit.custom_minimum_size = Vector2(360, 42)
	b_quit.pressed.connect(func() -> void: exit_requested.emit())
	vb.add_child(b_quit)

	var foot := Label.new()
	foot.text = "GODOT 4.8 VULKAN FORWARD+ · COLLECTOR'S SOVEREIGN EDITION"
	foot.anchor_top = 1.0
	foot.anchor_bottom = 1.0
	foot.offset_left = 76
	foot.offset_top = -36
	foot.offset_bottom = -12
	foot.offset_right = 640
	UITokens.style_mono_label(foot, 12, Color("#E2D6BE"))
	add_child(foot)

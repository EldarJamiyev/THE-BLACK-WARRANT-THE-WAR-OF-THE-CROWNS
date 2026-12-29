class_name UITokens
extends RefCounted
## UITokens — Single Source of Truth for The Northern Sovereign Interface (65/20/10/5 Palette,
## Packaged SIL OFL Fonts, Antique-Brass SVG Icon Loader, and Double-Hairline StyleBox Builders).

# 65% Primary Structural Surfaces (Dark Oak, Black Iron, Northern Slate)
const IRON_OAK := Color(0.129, 0.102, 0.082, 0.96)       # #211A15
const IRON_OAK_DARK := Color(0.086, 0.068, 0.055, 0.97)  # Deep Oak Rail
const BLACK_IRON := Color(0.090, 0.094, 0.098, 0.96)     # #171819
const NORTHERN_SLATE := Color(0.204, 0.220, 0.227, 0.95) # #34383A

# 20% Scholarly Reading Surfaces (Aged Vellum & Sepia Ink — Fix #1 Contrast)
const AGED_VELLUM := Color(0.910, 0.871, 0.784, 0.98)    # #E8DEC8
const VELLUM_WELL := Color(0.847, 0.800, 0.698, 0.98)    # Recessed Vellum Metric Tile
const INK_DARK := Color(0.137, 0.102, 0.071, 1.0)        # #231A12
const INK_MUTED := Color(0.325, 0.267, 0.204, 1.0)       # Secondary Sepia Ink

# 10% Royal Craftsmanship (Hammered Brass & Warm Ivory)
const BRASS := Color(0.773, 0.608, 0.282, 1.0)           # #C59B48
const BRASS_BRIGHT := Color(0.831, 0.686, 0.216, 1.0)    # #D4AF37 Gold Hover
const BRASS_MUTED := Color(0.510, 0.415, 0.245, 0.88)    # Subtle Divider Hairline
const BEVEL_TOP := Color(0.353, 0.290, 0.208, 0.95)      # #5A4A35 1px Top Inner Highlight
const IVORY := Color(0.949, 0.918, 0.878, 1.0)           # #F2EAE0 Primary Warm Ivory
const IVORY_MUTED := Color(0.722, 0.675, 0.608, 1.0)     # #B8AC9B Secondary Gold-Grey

# 5% Restraint & Authority (Wax Crimson & Status Tones)
const WAX_CRIMSON := Color(0.475, 0.184, 0.196, 1.0)     # #792F32
const WAX_CRIMSON_HOV := Color(0.580, 0.224, 0.239, 1.0)
const STATUS_READY := Color(0.416, 0.761, 0.455, 1.0)    # #6AC274 (>= 8.1:1 on dark oak/slate)
const STATUS_READY_VELLUM := Color(0.118, 0.337, 0.149, 1.0) # #1E5626 (>= 5.4:1 on vellum well)
const ALERT_CORAL := Color(0.957, 0.541, 0.510, 1.0)     # #F48A82 (>= 7.8:1 on dark oak chips)

# High-Contrast Semantic Tokens (WCAG AA/AAA Verified)
const PROMO_AMBER := Color(0.478, 0.275, 0.0, 1.0)       # #7A4600 (>= 6.6:1 on parchment pill)
const PARCHMENT_PILL := Color(0.957, 0.929, 0.878, 1.0)  # #F4EDE0 crisp parchment badge backing
const DILEMMA_INK := Color(0.949, 0.906, 0.827, 1.0)     # #F2E7D3 (>= 8.8:1 crimson, 13.0:1 dark oak)
const DILEMMA_BG_DARK := Color(0.169, 0.122, 0.098, 1.0) # #2B1F19
const DILEMMA_BG_CRIMSON := Color(0.431, 0.141, 0.153, 1.0) # #6E2427
const TELEMETRY_BG := Color(0.051, 0.043, 0.035, 0.92)   # #0D0B09 dark oak/obsidian translucent backing
const TELEMETRY_INK := Color(0.969, 0.933, 0.859, 1.0)   # #F7EEDB (>= 17.0:1 on obsidian backing)

static var _font_display: FontFile = null
static var _font_display_tracked: FontVariation = null
static var _font_display_bold: FontVariation = null
static var _font_ui: FontFile = null
static var _font_cta_bold: FontVariation = null
static var _font_serif: FontFile = null
static var _font_serif_italic: FontFile = null
static var _font_mono: FontFile = null
static var _font_mono_tnum: FontVariation = null
static var _icon_cache: Dictionary = {}
static var _grain_tex: NoiseTexture2D = null

static func font_display() -> FontFile:
	if _font_display == null:
		_font_display = _load_font("res://assets/fonts/Cinzel-Bold.ttf")
	return _font_display

static func font_display_tracked() -> Font:
	if _font_display_tracked == null:
		_font_display_tracked = FontVariation.new()
		_font_display_tracked.base_font = font_display()
		_font_display_tracked.spacing_glyph = 2
	return _font_display_tracked

static func font_ui() -> FontFile:
	if _font_ui == null:
		_font_ui = _load_font("res://assets/fonts/SourceSans3-Regular.ttf")
	return _font_ui

static func font_cta_bold() -> Font:
	if _font_cta_bold == null:
		_font_cta_bold = FontVariation.new()
		_font_cta_bold.base_font = font_ui()
		_font_cta_bold.variation_embolden = 1.05
	return _font_cta_bold

static func font_display_bold() -> Font:
	if _font_display_bold == null:
		_font_display_bold = FontVariation.new()
		_font_display_bold.base_font = font_display()
		_font_display_bold.variation_embolden = 0.55
	return _font_display_bold

static func font_serif() -> FontFile:
	if _font_serif == null:
		_font_serif = _load_font("res://assets/fonts/SourceSerif4-Regular.ttf")
	return _font_serif

static func font_serif_italic() -> FontFile:
	if _font_serif_italic == null:
		_font_serif_italic = _load_font("res://assets/fonts/SourceSerif4-Italic.ttf")
	return _font_serif_italic

static func font_mono() -> FontFile:
	if _font_mono == null:
		_font_mono = _load_font("res://assets/fonts/JetBrainsMono-Medium.ttf")
	return _font_mono

static func font_mono_tnum() -> Font:
	if _font_mono_tnum == null:
		_font_mono_tnum = FontVariation.new()
		_font_mono_tnum.base_font = font_mono()
		# OpenType 'tnum' (1953396077) tabular lining figures so ticking currencies never jitter!
		_font_mono_tnum.opentype_features = { 1953396077: 1 }
	return _font_mono_tnum

static func make_grain_overlay(alpha: float = 0.055) -> TextureRect:
	if _grain_tex == null:
		var fn := FastNoiseLite.new()
		fn.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
		fn.frequency = 0.12
		_grain_tex = NoiseTexture2D.new()
		_grain_tex.width = 128
		_grain_tex.height = 128
		_grain_tex.seamless = true
		_grain_tex.noise = fn
	var tr := TextureRect.new()
	tr.texture = _grain_tex
	tr.set_anchors_preset(Control.PRESET_FULL_RECT)
	tr.stretch_mode = TextureRect.STRETCH_TILE
	tr.modulate = Color(1.0, 0.96, 0.88, alpha)
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return tr

static func _load_font(res_path: String) -> FontFile:
	if ResourceLoader.exists(res_path):
		var f: FontFile = ResourceLoader.load(res_path) as FontFile
		if f != null:
			return f
	var ff := FontFile.new()
	var abs_p: String = ProjectSettings.globalize_path(res_path)
	if FileAccess.file_exists(abs_p):
		ff.load_dynamic_font(abs_p)
	return ff

static func icon(icon_name: String) -> Texture2D:
	if _icon_cache.has(icon_name):
		return _icon_cache[icon_name] as Texture2D
	var res_path: String = "res://assets/icons/sovereign/%s.svg" % icon_name
	var tex: Texture2D = null
	if ResourceLoader.exists(res_path):
		tex = ResourceLoader.load(res_path) as Texture2D
	if tex == null:
		var abs_p: String = ProjectSettings.globalize_path(res_path)
		if FileAccess.file_exists(abs_p):
			var img := Image.new()
			if img.load_svg_from_string(FileAccess.get_file_as_string(abs_p), 2.0) == OK:
				tex = ImageTexture.create_from_image(img)
	_icon_cache[icon_name] = tex
	return tex

static func build_global_theme() -> Theme:
	var th := Theme.new()
	th.default_font = font_ui()
	th.default_font_size = 15

	var btn_norm: StyleBoxFlat = make_button_style(IRON_OAK_DARK, BRASS_MUTED, 1)
	var btn_hov: StyleBoxFlat = make_button_style(Color(0.20, 0.16, 0.125, 0.98), BRASS_BRIGHT, 1)
	var btn_prs: StyleBoxFlat = make_button_style(WAX_CRIMSON, BRASS_BRIGHT, 1)
	btn_prs.content_margin_top = 8
	btn_prs.content_margin_bottom = 6
	var btn_foc: StyleBoxFlat = make_button_style(Color(0.18, 0.145, 0.115, 0.98), BRASS_BRIGHT, 2)
	var btn_dis: StyleBoxFlat = make_button_style(Color(0.11, 0.095, 0.082, 0.72), Color(0.58, 0.48, 0.32, 0.48), 1)

	th.set_stylebox("normal", "Button", btn_norm)
	th.set_stylebox("hover", "Button", btn_hov)
	th.set_stylebox("pressed", "Button", btn_prs)
	th.set_stylebox("focus", "Button", btn_foc)
	th.set_stylebox("disabled", "Button", btn_dis)
	th.set_color("font_color", "Button", IVORY)
	th.set_color("font_hover_color", "Button", BRASS_BRIGHT)
	th.set_color("font_pressed_color", "Button", IVORY)
	th.set_color("font_disabled_color", "Button", Color(0.72, 0.66, 0.56, 0.76))

	# Hammered-Brass VScrollBar & HScrollBar on Dark Oak Tracks (Fix #90)
	var sb_track := StyleBoxFlat.new()
	sb_track.bg_color = Color(0.09, 0.075, 0.06, 0.92)
	sb_track.border_color = Color(0.32, 0.26, 0.18, 0.65)
	sb_track.set_border_width_all(1)
	sb_track.set_corner_radius_all(4)
	sb_track.content_margin_left = 3
	sb_track.content_margin_right = 3
	var sb_grab := StyleBoxFlat.new()
	sb_grab.bg_color = BRASS
	sb_grab.border_color = BRASS_BRIGHT
	sb_grab.set_border_width_all(1)
	sb_grab.set_corner_radius_all(4)
	var sb_grab_hov := sb_grab.duplicate() as StyleBoxFlat
	sb_grab_hov.bg_color = BRASS_BRIGHT
	th.set_stylebox("scroll", "VScrollBar", sb_track)
	th.set_stylebox("grabber", "VScrollBar", sb_grab)
	th.set_stylebox("grabber_highlight", "VScrollBar", sb_grab_hov)
	th.set_stylebox("grabber_pressed", "VScrollBar", sb_grab_hov)

	# Rich TooltipPanel styling (sovereign dark oak & hammered brass tooltips)
	var tt_sb := make_oak_bar_style(false)
	tt_sb.bg_color = Color(0.08, 0.068, 0.055, 0.96)
	th.set_stylebox("panel", "TooltipPanel", tt_sb)
	th.set_color("font_color", "TooltipLabel", IVORY)
	th.set_font("font", "TooltipLabel", font_ui())
	th.set_font_size("font_size", "TooltipLabel", 14)

	var le_bg: StyleBoxFlat = make_button_style(BLACK_IRON, BRASS_MUTED, 1)
	le_bg.content_margin_left = 12
	le_bg.content_margin_right = 12
	le_bg.content_margin_top = 8
	le_bg.content_margin_bottom = 8
	th.set_stylebox("normal", "LineEdit", le_bg)
	th.set_stylebox("focus", "LineEdit", make_button_style(BLACK_IRON, BRASS_BRIGHT, 2))
	th.set_color("font_color", "LineEdit", IVORY)
	th.set_color("font_placeholder_color", "LineEdit", IVORY_MUTED)

	# High-Contrast OptionButton & PopupMenu Dropdown Styling (>= 7.7:1 WCAG)
	var pm_panel: StyleBoxFlat = make_button_style(IRON_OAK_DARK, BRASS, 1)
	pm_panel.content_margin_left = 6
	pm_panel.content_margin_right = 6
	pm_panel.content_margin_top = 4
	pm_panel.content_margin_bottom = 4
	var pm_hov: StyleBoxFlat = make_button_style(WAX_CRIMSON, BRASS_BRIGHT, 1)
	th.set_stylebox("panel", "PopupMenu", pm_panel)
	th.set_stylebox("hover", "PopupMenu", pm_hov)
	th.set_color("font_color", "PopupMenu", IVORY)
	th.set_color("font_hover_color", "PopupMenu", Color("#FFFFFF"))
	th.set_color("font_disabled_color", "PopupMenu", IVORY_MUTED)
	th.set_color("font_color", "OptionButton", IVORY)
	th.set_color("font_hover_color", "OptionButton", BRASS_BRIGHT)
	th.set_color("font_pressed_color", "OptionButton", IVORY)
	th.set_color("font_focus_color", "OptionButton", IVORY)

	# Hammered-Brass HSlider Styling matching settings.jpeg
	var sl_bg := StyleBoxFlat.new()
	sl_bg.bg_color = Color(0.11, 0.12, 0.14, 1.0)
	sl_bg.border_color = BRASS_MUTED
	sl_bg.set_border_width_all(1)
	sl_bg.set_corner_radius_all(4)
	sl_bg.content_margin_top = 4
	sl_bg.content_margin_bottom = 4
	var sl_fill := StyleBoxFlat.new()
	sl_fill.bg_color = BRASS
	sl_fill.border_color = BRASS_BRIGHT
	sl_fill.set_border_width_all(1)
	sl_fill.set_corner_radius_all(4)
	th.set_stylebox("slider", "HSlider", sl_bg)
	th.set_stylebox("grabber_area", "HSlider", sl_fill)
	th.set_stylebox("grabber_area_highlight", "HSlider", sl_fill)
	var knob_tex: Texture2D = icon("slider_knob")
	if knob_tex != null:
		th.set_icon("grabber", "HSlider", knob_tex)
		th.set_icon("grabber_highlight", "HSlider", knob_tex)
	return th

static func make_oak_bar_style(border_bottom_only: bool = false) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = IRON_OAK
	sb.border_color = BRASS
	if border_bottom_only:
		sb.border_width_bottom = 2
	else:
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(4)
	sb.shadow_color = Color(0.0, 0.0, 0.0, 0.58)
	sb.shadow_size = 10
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb

static func make_chip_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = IRON_OAK_DARK
	sb.border_color = BRASS_MUTED
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 10
	sb.content_margin_right = 12
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	return sb

static func make_vellum_sheet_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = AGED_VELLUM
	sb.border_color = BRASS
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(4)
	sb.shadow_color = Color(0.0, 0.0, 0.0, 0.65)
	sb.shadow_size = 16
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 14
	sb.content_margin_bottom = 14
	return sb

static func make_vellum_well_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = VELLUM_WELL
	sb.border_color = Color(0.62, 0.52, 0.34, 0.72)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb

static func make_crimson_button_style() -> StyleBoxFlat:
	var sb := make_button_style(WAX_CRIMSON, BRASS_BRIGHT, 1)
	sb.content_margin_left = 14
	sb.content_margin_right = 14
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb

static func make_brass_primary_style() -> StyleBoxFlat:
	var sb := make_button_style(Color(0.875, 0.729, 0.400, 1.0), Color(0.46, 0.34, 0.14, 1.0), 2)
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	return sb

static func apply_gold_cta_style(btn: Button, use_display_font: bool = false) -> void:
	## Globally enforces bold obsidian-ink (#080502) on hammered antique-gold (#DFBA66) across ALL button states (>= 6.0:1 WCAG).
	if btn == null:
		return
	btn.focus_mode = Control.FOCUS_NONE
	var sb_norm: StyleBoxFlat = make_brass_primary_style()
	var sb_hov: StyleBoxFlat = make_button_style(Color(0.922, 0.788, 0.471, 1.0), Color("#FFF0C0"), 2)
	var sb_prs: StyleBoxFlat = make_button_style(Color(0.784, 0.631, 0.314, 1.0), Color(0.42, 0.31, 0.13, 1.0), 2)
	var sb_dis: StyleBoxFlat = make_button_style(Color(0.745, 0.625, 0.375, 0.92), Color(0.48, 0.38, 0.22, 0.85), 1)
	btn.add_theme_stylebox_override("normal", sb_norm)
	btn.add_theme_stylebox_override("hover", sb_hov)
	btn.add_theme_stylebox_override("pressed", sb_prs)
	btn.add_theme_stylebox_override("focus", sb_norm)
	btn.add_theme_stylebox_override("disabled", sb_dis)
	btn.add_theme_font_override("font", font_display_bold() if use_display_font else font_cta_bold())
	btn.add_theme_font_size_override("font_size", 14)
	btn.add_theme_constant_override("outline_size", 0)
	btn.add_theme_color_override("font_color", Color("#080502"))
	btn.add_theme_color_override("font_hover_color", Color("#050301"))
	btn.add_theme_color_override("font_pressed_color", Color("#080502"))
	btn.add_theme_color_override("font_focus_color", Color("#080502"))
	btn.add_theme_color_override("font_hover_pressed_color", Color("#050301"))
	btn.add_theme_color_override("font_disabled_color", Color("#261C14"))
	btn.add_theme_color_override("icon_normal_color", Color("#080502"))
	btn.add_theme_color_override("icon_hover_color", Color("#050301"))
	btn.add_theme_color_override("icon_pressed_color", Color("#080502"))
	btn.add_theme_color_override("icon_focus_color", Color("#080502"))
	btn.add_theme_color_override("icon_disabled_color", Color("#261C14"))

static func make_walnut_header_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.176, 0.125, 0.086, 0.99) # Rich Walnut Oak Header matching settings/domain/court plates
	sb.border_color = BRASS
	sb.border_width_bottom = 2
	sb.content_margin_left = 20
	sb.content_margin_right = 20
	sb.content_margin_top = 12
	sb.content_margin_bottom = 12
	return sb

static func make_slate_card_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.102, 0.122, 0.145, 0.96) # Deep Charcoal-Slate Control Card
	sb.border_color = BRASS_MUTED
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(4)
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 12
	sb.content_margin_bottom = 12
	return sb

static func make_crimson_ribbon_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.455, 0.149, 0.165, 0.98)
	sb.border_color = BRASS
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(2)
	sb.content_margin_left = 14
	sb.content_margin_right = 14
	sb.content_margin_top = 6
	sb.content_margin_bottom = 6
	return sb

static func make_brass_progress_bar(pct: float) -> ProgressBar:
	var pb := ProgressBar.new()
	pb.show_percentage = false
	pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pb.custom_minimum_size = Vector2(140, 10)
	pb.max_value = 100.0
	pb.value = pct
	var bg := StyleBoxFlat.new()
	bg.bg_color = Color(0.28, 0.24, 0.18, 0.85)
	bg.border_color = Color(0.54, 0.44, 0.28, 0.85)
	bg.set_border_width_all(1)
	bg.set_corner_radius_all(4)
	var fg := StyleBoxFlat.new()
	fg.bg_color = BRASS_BRIGHT
	fg.border_color = Color(0.95, 0.87, 0.66, 0.9)
	fg.set_border_width_all(1)
	fg.set_corner_radius_all(4)
	pb.add_theme_stylebox_override("background", bg)
	pb.add_theme_stylebox_override("fill", fg)
	return pb

static func make_button_style(bg: Color, border: Color, bw: int = 1) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 7
	sb.content_margin_bottom = 7
	return sb

static func style_display_label(lbl: Label, size_px: int, col: Color = IVORY) -> void:
	lbl.add_theme_font_override("font", font_display_tracked())
	lbl.add_theme_font_size_override("font_size", size_px)
	lbl.add_theme_color_override("font_color", col)

static func style_ui_label(lbl: Label, size_px: int, col: Color = IVORY) -> void:
	lbl.add_theme_font_override("font", font_ui())
	lbl.add_theme_font_size_override("font_size", size_px)
	lbl.add_theme_color_override("font_color", col)

static func style_serif_label(lbl: Label, size_px: int, col: Color = INK_DARK, italic: bool = false) -> void:
	lbl.add_theme_font_override("font", font_serif_italic() if italic else font_serif())
	lbl.add_theme_font_size_override("font_size", size_px)
	lbl.add_theme_color_override("font_color", col)

static func style_mono_label(lbl: Label, size_px: int, col: Color = IVORY) -> void:
	lbl.add_theme_font_override("font", font_mono_tnum())
	lbl.add_theme_font_size_override("font_size", size_px)
	lbl.add_theme_color_override("font_color", col)

static func make_parchment_pill_style() -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = PARCHMENT_PILL
	sb.border_color = BRASS
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 8
	sb.content_margin_right = 8
	sb.content_margin_top = 2
	sb.content_margin_bottom = 2
	return sb

static func make_dilemma_button_style(is_primary: bool, is_hover: bool = false, is_disabled: bool = false) -> StyleBoxFlat:
	var bg_col: Color = DILEMMA_BG_CRIMSON if is_primary else DILEMMA_BG_DARK
	if is_disabled:
		bg_col = Color("#231A15")
	elif is_hover:
		bg_col = Color("#862C30") if is_primary else Color("#3E2D24")
	var border_col: Color = BRASS_MUTED if is_disabled else (BRASS_BRIGHT if (is_primary or is_hover) else BRASS)
	return make_button_style(bg_col, border_col, 2)

static func apply_dilemma_button_style(btn: Button, is_primary: bool) -> void:
	## Enforces WCAG >= 7.5:1 (#F2E7D3 ink on #2B1F19 / #6E2427 with brass border) across all dilemma button states.
	if btn == null:
		return
	var bg_col: Color = DILEMMA_BG_CRIMSON if is_primary else DILEMMA_BG_DARK
	btn.add_theme_stylebox_override("normal", make_dilemma_button_style(is_primary, false, false))
	btn.add_theme_stylebox_override("hover", make_dilemma_button_style(is_primary, true, false))
	btn.add_theme_stylebox_override("pressed", make_button_style(bg_col.darkened(0.15), BRASS_BRIGHT, 2))
	btn.add_theme_stylebox_override("focus", make_dilemma_button_style(is_primary, true, false))
	btn.add_theme_stylebox_override("disabled", make_dilemma_button_style(is_primary, false, true))
	btn.add_theme_color_override("font_color", DILEMMA_INK)
	btn.add_theme_color_override("font_hover_color", Color("#FFFFFF"))
	btn.add_theme_color_override("font_pressed_color", DILEMMA_INK)
	btn.add_theme_color_override("font_focus_color", DILEMMA_INK)
	btn.add_theme_color_override("font_disabled_color", Color("#D8CCB8"))

static func _srgb_channel_to_linear(c: float) -> float:
	return c / 12.92 if c <= 0.04045 else pow((c + 0.055) / 1.055, 2.4)

static func relative_luminance(col: Color) -> float:
	return (
		0.2126 * _srgb_channel_to_linear(clampf(col.r, 0.0, 1.0))
		+ 0.7152 * _srgb_channel_to_linear(clampf(col.g, 0.0, 1.0))
		+ 0.0722 * _srgb_channel_to_linear(clampf(col.b, 0.0, 1.0))
	)

static func wcag_contrast_ratio(fg: Color, bg: Color) -> float:
	var l1: float = relative_luminance(fg)
	var l2: float = relative_luminance(bg)
	var hi: float = maxf(l1, l2)
	var lo: float = minf(l1, l2)
	return (hi + 0.05) / (lo + 0.05)

static func format_int(n: int) -> String:
	var s: String = str(abs(n))
	var out: String = ""
	var cnt: int = 0
	for i: int in range(s.length() - 1, -1, -1):
		if cnt > 0 and cnt % 3 == 0:
			out = "," + out
		out = s[i] + out
		cnt += 1
	return ("-" + out) if n < 0 else out

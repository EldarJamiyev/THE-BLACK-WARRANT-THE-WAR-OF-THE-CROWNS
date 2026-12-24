extends GutTest
## Verifies Northern Sovereign Interface packaged SIL OFL FontFiles, 14 SVG icons, and UITokens integrity.

func test_packaged_fonts_and_14_svg_icons_load() -> void:
	assert_not_null(UITokens.font_display(), "Cinzel display font must load")
	assert_not_null(UITokens.font_ui(), "Source Sans 3 UI font must load")
	assert_not_null(UITokens.font_serif(), "Source Serif 4 narrative font must load")
	assert_not_null(UITokens.font_mono(), "JetBrains Mono tabular font must load")

	var icons: Array[String] = [
		"war_table", "realm", "court", "host", "diplomacy", "treasury", "supply",
		"characters", "chronicle", "atlas", "keep", "settings", "save", "audio"
	]
	for ic: String in icons:
		var tex: Texture2D = UITokens.icon(ic)
		assert_not_null(tex, "SVG icon must load cleanly: %s" % ic)

	assert_eq(UITokens.format_int(38500), "38,500", "Tabular integer formatting must include thousand separator")

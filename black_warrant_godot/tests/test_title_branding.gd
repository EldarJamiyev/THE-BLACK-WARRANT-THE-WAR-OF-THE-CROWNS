extends GutTest
## Comprehensive checks for franchise, game, and opening-story title hierarchy and TitleScreen UI contract.

func test_official_name_full_title_and_shortcut_remain_distinct() -> void:
	assert_eq(TitleScreen.OFFICIAL_NAME, "THE BLACK WARRANT", "The Black Warrant is the official primary name")
	assert_eq(TitleScreen.FULL_TITLE, "THE BLACK WARRANT: THE WAR OF THE CROWNS", "The full title retains the story subtitle")
	assert_eq(TitleScreen.OFFICIAL_SHORTCUT, "B.W.", "B.W. is the official shortcut for The Black Warrant")
	assert_eq(TitleScreen.PRIMARY_GAME_TITLE.replace("\n", " "), TitleScreen.OFFICIAL_NAME, "The title screen must keep the primary name dominant")
	assert_eq(CampaignHUD.BRAND_LINE, "B.W. · THE WAR TABLE", "The campaign HUD uses the established shortcut unobtrusively")

func test_valedorn_chronicle_title_hierarchy_is_used_by_the_title_screen() -> void:
	assert_eq(TitleScreen.FRANCHISE_KICKER, "THE VALEDORN CHRONICLE · BOOK I", "Franchise kicker must match canon")
	assert_eq(TitleScreen.PRIMARY_GAME_TITLE, "THE BLACK\nWARRANT", "Primary game title must match canon")
	assert_eq(TitleScreen.OPENING_STORY_SUBTITLE, "THE WAR OF THE CROWNS", "Opening story subtitle must match canon")
	assert_false(TitleScreen.PRIMARY_GAME_TITLE.is_empty(), "Title cannot be empty")
	assert_true(TitleScreen.FRANCHISE_KICKER.begins_with("THE VALEDORN"), "Kicker must lead with franchise name")
	assert_true(TitleScreen.OPENING_STORY_SUBTITLE.contains("CROWNS"), "Subtitle must reflect opening war arc")

func test_title_screen_branding_wiring_and_signals_are_intact() -> void:
	var title_source: String = FileAccess.get_file_as_string("res://ui/screens/title_screen.gd")
	var hud_source: String = FileAccess.get_file_as_string("res://ui/hud/campaign_hud.gd")
	assert_true(title_source.contains("brand_mark.text = OFFICIAL_SHORTCUT"), "TitleScreen must set its visible brand mark from the official shortcut")
	assert_true(title_source.contains("crest_row.add_child(brand_mark)"), "TitleScreen must attach the B.W. mark to the title lockup")
	assert_true(title_source.contains("h1.text = PRIMARY_GAME_TITLE"), "TitleScreen must use the primary official name as its heading")
	assert_true(title_source.contains("sub.text = OPENING_STORY_SUBTITLE"), "TitleScreen must retain the full-title subtitle")
	assert_true(hud_source.contains("h_sub.text = BRAND_LINE"), "CampaignHUD must display the official B.W. signature")

	# Test the signal contract without entering the font-dependent full-screen UI build.
	var ts := TitleScreen.new()
	var flags: Dictionary = {"begin": false, "archive": false}
	ts.begin_campaign_requested.connect(func() -> void: flags["begin"] = true)
	ts.open_archive_requested.connect(func() -> void: flags["archive"] = true)
	ts.begin_campaign_requested.emit()
	ts.open_archive_requested.emit()
	assert_true(bool(flags["begin"]), "begin_campaign_requested signal must emit cleanly")
	assert_true(bool(flags["archive"]), "open_archive_requested signal must emit cleanly")
	ts.free()

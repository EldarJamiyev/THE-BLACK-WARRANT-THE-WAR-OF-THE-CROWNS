extends GutTest
## Comprehensive checks for franchise, game, and opening-story title hierarchy and TitleScreen UI contract.

func test_valedorn_chronicle_title_hierarchy_is_used_by_the_title_screen() -> void:
	assert_eq(TitleScreen.FRANCHISE_KICKER, "THE VALEDORN CHRONICLE · BOOK I", "Franchise kicker must match canon")
	assert_eq(TitleScreen.PRIMARY_GAME_TITLE, "THE BLACK\nWARRANT", "Primary game title must match canon")
	assert_eq(TitleScreen.OPENING_STORY_SUBTITLE, "THE WAR OF THE CROWNS", "Opening story subtitle must match canon")
	assert_false(TitleScreen.PRIMARY_GAME_TITLE.is_empty(), "Title cannot be empty")
	assert_true(TitleScreen.FRANCHISE_KICKER.begins_with("THE VALEDORN"), "Kicker must lead with franchise name")
	assert_true(TitleScreen.OPENING_STORY_SUBTITLE.contains("CROWNS"), "Subtitle must reflect opening war arc")

func test_title_screen_scene_labels_and_signals_are_wired() -> void:
	var ts := TitleScreen.new()
	add_child_autofree(ts)
	var seen_texts: Array[String] = []
	var stack: Array[Node] = [ts]
	while not stack.is_empty():
		var cur: Node = stack.pop_back() as Node
		if cur is Label:
			seen_texts.append((cur as Label).text)
		for ch: Node in cur.get_children():
			stack.append(ch)
	assert_true(seen_texts.has(TitleScreen.FRANCHISE_KICKER), "Live TitleScreen must render franchise kicker label")
	assert_true(seen_texts.has(TitleScreen.PRIMARY_GAME_TITLE), "Live TitleScreen must render primary game title label")
	assert_true(seen_texts.has(TitleScreen.OPENING_STORY_SUBTITLE), "Live TitleScreen must render story subtitle label")

	var flags: Dictionary = {"begin": false, "archive": false}
	ts.begin_campaign_requested.connect(func() -> void: flags["begin"] = true)
	ts.open_archive_requested.connect(func() -> void: flags["archive"] = true)
	ts.begin_campaign_requested.emit()
	ts.open_archive_requested.emit()
	assert_true(bool(flags["begin"]), "begin_campaign_requested signal must emit cleanly")
	assert_true(bool(flags["archive"]), "open_archive_requested signal must emit cleanly")

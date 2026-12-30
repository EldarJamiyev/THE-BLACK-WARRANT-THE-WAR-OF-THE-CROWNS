extends GutTest
## Focused checks for the franchise, game and opening-story title hierarchy.

func test_valedorn_chronicle_title_hierarchy_is_used_by_the_title_screen() -> void:
	assert_eq(TitleScreen.FRANCHISE_KICKER, "THE VALEDORN CHRONICLE · BOOK I")
	assert_eq(TitleScreen.PRIMARY_GAME_TITLE, "THE BLACK\nWARRANT")
	assert_eq(TitleScreen.OPENING_STORY_SUBTITLE, "THE WAR OF THE CROWNS")

extends RefCounted
## TenCharMeta — Ten Witnesses arc IDs, start days, locations, prerequisites & choice builder.

static func _ten_character_story_arc_ids() -> Array[String]:
	return ["torvan_keld", "alistair_penrose", "hugh_fenmere", "edric_stoneward", "garrick_morn", "caelia_varden", "khasar_tegin", "dain_orrow", "haakon_greywake", "ilyan_serat", "severan_korr", "garran_veld", "malcolm_greymark", "gareth_blackthorn", "roderic_vale", "benedict_crownhall", "oswin_fletcher", "brynn_calder", "hadran_keld", "haldor_skarn", "causeway_price", "torsten_frostmane", "hakon_strom", "verena_bargewell", "brennan_oakhart", "rowena_briar", "edwyn_marr", "helena_veyrmark", "mira_solen", "gideon_marches", "mirena_vaust", "edric_aldricson", "zahra_khalid", "albrecht_silvermint", "valric_thornwall", "oswin_ironholt", "cedric_ashbourne", "lysa_quill", "hakon_beacon", "seraphine_varkhan"]

static func _ten_character_story_first_day(arc_id: String) -> int:
	match arc_id:
		"torvan_keld": return 190
		"alistair_penrose": return 194
		"hugh_fenmere": return 198
		"edric_stoneward": return 202
		"garrick_morn": return 206
		"caelia_varden": return 210
		"khasar_tegin": return 214
		"dain_orrow": return 218
		"haakon_greywake": return 222
		"ilyan_serat": return 226
		"severan_korr": return 238
		"garran_veld": return 250
		"malcolm_greymark": return 262
		"gareth_blackthorn": return 274
		"roderic_vale": return 286
		"benedict_crownhall": return 298
		"oswin_fletcher": return 310
		"brynn_calder": return 322
		"hadran_keld": return 334
		"haldor_skarn": return 346
		"causeway_price": return 358
		"torsten_frostmane": return 370
		"hakon_strom": return 382
		"verena_bargewell": return 394
		"brennan_oakhart": return 406
		"rowena_briar": return 418
		"edwyn_marr": return 430
		"helena_veyrmark": return 442
		"mira_solen": return 454
		"gideon_marches": return 466
		"mirena_vaust": return 478
		"edric_aldricson": return 490
		"zahra_khalid": return 502
		"albrecht_silvermint": return 514
		"valric_thornwall": return 526
		"oswin_ironholt": return 538
		"cedric_ashbourne": return 550
		"lysa_quill": return 562
		"hakon_beacon": return 574
		"seraphine_varkhan": return 586
	return 9999

static func _ten_character_story_location(arc_id: String, stage: int) -> String:
	match arc_id:
		"torvan_keld": return "rimegard"
		"alistair_penrose", "garrick_morn", "hugh_fenmere": return "blackthorne_keep"
		"edric_stoneward": return "greybridge" if stage == 1 else "blackthorne_keep"
		"caelia_varden": return "falcrest"
		"khasar_tegin": return "ordu_tengir"
		"dain_orrow": return "tiravel"
		"haakon_greywake": return "krakens_reach"
		"ilyan_serat": return "silvercross"
		"severan_korr": return "frostgate" if stage == 0 else "greybridge"
		"garran_veld": return "thornhall" if stage != 1 else "stags_leap"
		"malcolm_greymark": return "blackthorne_keep" if stage != 1 else "wolfcross"
		"gareth_blackthorn": return "blackthorne_keep"
		"roderic_vale": return "frostgate" if stage == 1 else "blackthorne_keep"
		"benedict_crownhall": return "blackthorne_keep"
		"oswin_fletcher": return "wolfcross" if stage == 1 else "blackthorne_keep"
		"brynn_calder": return "blackthorne_keep" if stage == 0 else ("frostgate" if stage == 1 else "greybridge")
		"hadran_keld": return "rimegard"
		"haldor_skarn": return "seawolf_cove"
		"causeway_price": return "grimwater" if stage == 0 else ("greybridge" if stage == 1 else "blackthorne_keep")
		"torsten_frostmane": return "frostspire_bastion"
		"hakon_strom": return "krakens_reach"
		"verena_bargewell": return "five_mouths"
		"brennan_oakhart": return "stags_leap"
		"rowena_briar": return "thornhall"
		"edwyn_marr": return "valedorn_city"
		"helena_veyrmark": return "silvercross"
		"mira_solen": return "falcrest"
		"gideon_marches": return "thornwall_keep"
		"mirena_vaust", "edric_aldricson", "cedric_ashbourne", "lysa_quill": return "valedorn_city"
		"zahra_khalid", "seraphine_varkhan": return "aurevannis"
		"albrecht_silvermint": return "silvercross"
		"valric_thornwall": return "the_monolith"
		"oswin_ironholt": return "ironvale"
		"hakon_beacon": return "krakens_reach"
	return ""

static func _ten_character_story_prerequisite_met(cs: Node, arc_id: String) -> bool:
	match arc_id:
		"khasar_tegin":
			return int(cs.weir_ford_state.get("stage", 0)) >= cs.WEIR_FORD_STAGE_COUNT
		"dain_orrow", "haakon_greywake":
			return int(cs.four_ledgers_state.get("stage", 0)) >= cs.FOUR_LEDGERS_STAGE_COUNT
	return true

static func _ten_character_story_choice(choice_id: String, label: String, cost_sm: int, holder: String, obligation: String, note: String) -> Dictionary:
	return {
		"label": label, "sm": cost_sm, "required_sm": absi(cost_sm),
		"ten_character_story_choice_id": choice_id,
		"ten_character_story_counterparty": holder,
		"ten_character_story_obligation": obligation,
		"note": note
	}

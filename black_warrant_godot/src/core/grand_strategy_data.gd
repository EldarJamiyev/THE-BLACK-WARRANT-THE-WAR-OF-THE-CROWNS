class_name GrandStrategyData
extends RefCounted
## GrandStrategyData — Static treaty catalog, 13-polity baselines, and canonical Day-1 trust/relationship/epistemic seeders.

const TREATY_CATALOG: Dictionary = {
	"trade_writ": {
		"id": "trade_writ",
		"label": "Trade Writ",
		"cost_sm": 600,
		"min_standing": 20,
		"daily_sm": 95,
		"daily_grain": 0,
		"standing_bonus": 8,
		"elector_standing_bonus": 4,
		"readiness_bonus": 0,
		"description": "Customs-sealed caravan passage; +95 SM daily treasury yield."
	},
	"grain_compact": {
		"id": "grain_compact",
		"label": "Winter Grain Compact",
		"cost_sm": 750,
		"min_standing": 30,
		"daily_sm": -25,
		"daily_grain": 14,
		"standing_bonus": 10,
		"elector_standing_bonus": 5,
		"readiness_bonus": 0,
		"description": "Guaranteed winter granary barges; +14 t daily grain (-25 SM upkeep)."
	},
	"non_aggression": {
		"id": "non_aggression",
		"label": "Frontier Non-Aggression",
		"cost_sm": 500,
		"min_standing": 15,
		"daily_sm": 0,
		"daily_grain": 0,
		"standing_bonus": 12,
		"elector_standing_bonus": 6,
		"readiness_bonus": 2,
		"description": "Sworn frontier truce easing border strain across the 31 watch stations."
	},
	"elector_pact": {
		"id": "elector_pact",
		"label": "Elector Succession Pact",
		"cost_sm": 1400,
		"min_standing": 55,
		"daily_sm": -30,
		"daily_grain": 0,
		"standing_bonus": 18,
		"elector_standing_bonus": 16,
		"readiness_bonus": 0,
		"description": "Succession compact that improves diplomatic standing; it does not itself create a petition or formal Electoral recognition."
	}
}

const POLITY_BASELINES: Dictionary = {
	"garamov_domain": {
		"name": "Garamov Domain",
		"capital": "Blackthorne Keep",
		"standing": 100,
		"grain_need": 0.40,
		"aggression": 0.00,
		"trade_focus": 0.65,
		"throne_focus": 1.00
	},
	"valedorn": {
		"name": "Valedorn Crownlands",
		"capital": "Valedorn City",
		"standing": 28,
		"grain_need": 0.62,
		"aggression": 0.30,
		"trade_focus": 0.72,
		"throne_focus": 0.95
	},
	"garam": {
		"name": "Garam Empire",
		"capital": "Rimegard",
		"standing": 18,
		"grain_need": 0.74,
		"aggression": 0.42,
		"trade_focus": 0.58,
		"throne_focus": 0.78
	},
	"ashen": {
		"name": "Ashen Empire",
		"capital": "Aurevannis",
		"standing": -32,
		"grain_need": 0.48,
		"aggression": 0.84,
		"trade_focus": 0.35,
		"throne_focus": 0.66
	},
	"steppe": {
		"name": "Eastern Steppe Empire",
		"capital": "Ordu Tengir",
		"standing": -18,
		"grain_need": 0.56,
		"aggression": 0.72,
		"trade_focus": 0.42,
		"throne_focus": 0.35
	},
	"avarran": {
		"name": "Avarran High Empire",
		"capital": "Falcrest",
		"standing": 12,
		"grain_need": 0.44,
		"aggression": 0.45,
		"trade_focus": 0.68,
		"throne_focus": 0.54
	},
	"ordel": {
		"name": "Ordel River Empire",
		"capital": "Tiravel",
		"standing": 26,
		"grain_need": 0.38,
		"aggression": 0.24,
		"trade_focus": 0.86,
		"throne_focus": 0.46
	},
	"skeld": {
		"name": "Skeld Maritime Empire",
		"capital": "Kraken's Reach",
		"standing": 14,
		"grain_need": 0.52,
		"aggression": 0.48,
		"trade_focus": 0.80,
		"throne_focus": 0.32
	},
	"thornwald": {
		"name": "Thornwald Empire",
		"capital": "Thornhall",
		"standing": 20,
		"grain_need": 0.60,
		"aggression": 0.34,
		"trade_focus": 0.64,
		"throne_focus": 0.50
	},
	"veyrmark": {
		"name": "Principality of Veyrmark",
		"capital": "Silvercross",
		"standing": 34,
		"grain_need": 0.58,
		"aggression": 0.22,
		"trade_focus": 0.76,
		"throne_focus": 0.72
	},
	"lumenhold": {
		"name": "Theocracy of Lumenhold",
		"capital": "Lumenhold",
		"standing": 6,
		"grain_need": 0.46,
		"aggression": 0.36,
		"trade_focus": 0.50,
		"throne_focus": 0.80
	},
	"marcher": {
		"name": "The Marcher League",
		"capital": "Thornwall Keep",
		"standing": 24,
		"grain_need": 0.64,
		"aggression": 0.40,
		"trade_focus": 0.56,
		"throne_focus": 0.68
	},
	"hollow_crown": {
		"name": "Hollow Crown Citadel",
		"capital": "Hollow Crown Citadel",
		"standing": -58,
		"grain_need": 0.70,
		"aggression": 0.90,
		"trade_focus": 0.14,
		"throne_focus": 0.60
	}
}

static func create_initial_character_trust() -> Dictionary:
	return {
		"eldar_garamov": 100,
		"togrul_garamov": 100,
		"aliya_jamiyeva": 96,
		"cedric_ravenshield": 94,
		"korvin_varga": 92,
		"edran_thalen": 91,
		"torren_reed": 90,
		"alistair_penrose": 88,
		"eveline_rosenthal": 85,
		"cassian_garamov": 66,
		"elsbeth_goldmere": 64,
		"othmar_veyrmark": 61,
		"dragomir_vukovic": 58,
		"isolde_valemont": 54,
		"rovan_garam": 52,
		"rovan_iii": 52,
		"arch_prelate_solon": 48
	}

static func create_initial_relationship_state() -> Dictionary:
	## Only source-backed directed values are seeded. Missing axes stay unrated until an event.
	return {
		"halvar_garamov|eldar_garamov": {
			"source_id": "halvar_garamov",
			"target_id": "eldar_garamov",
			"axes": {
				"trust": 64,
				"standing": 15,
				"deterrence": 95,
				"respect": 92,
				"loyalty": 78,
				"affection": 74,
				"resentment": 58
			},
			"basis": "HALVAR_GARAMOV_ASH_REAVER_CANON.md §8 — initial directed values, Halvar to Eldar.",
			"history": []
		},
		"togrul_garamov|eldar_garamov": {
			"source_id": "togrul_garamov",
			"target_id": "eldar_garamov",
			"axes": {"loyalty": 100},
			"basis": "ELDAR_GARAMOV_CANON.md — Toğrul's immutable directed personal loyalty to Eldar.",
			"history": []
		},
	}

static func create_initial_epistemic_ledger() -> Dictionary:
	var rovan_mem: Dictionary = {
		"facts": [
			"King Rovan III rules the Garam Empire from Rimegard and holds an Elector voice.",
			"King Aldric III is dead, leaving the High Throne of Valedorn vacant."
		],
		"beliefs": [
			"Winter trade passes must remain open to Garam furs and timber regardless of Valedorn's succession."
		],
		"rumors": [
			"House Garamov's closed frontier conceals deeper iron seams than the Great Survey reports."
		]
	}
	return {
		"eldar_garamov": {
			"facts": [
				"King Aldric III is dead; 4 of 7 Elector seals are required for lawful High Throne succession.",
				"Garamov Domain spans 18,240 km2, 565 km closed frontier, 31,600 residents, 121 pillars, 387 cairns, and 31 watch stations.",
				"200 active central cadre of the 1,000 sworn Black Banner hold Day-1 readiness at Blackthorne Keep.",
				"Korvin Varga directs the lawful 5-stratum Deep Reach with 0 registered surface entrances inside the Domain.",
				"Aurevannis is the imperial capital of the Ashen Empire."
			],
			"beliefs": [
				"Honour, granary discipline, and frontier readiness decide winter campaigns before steel is drawn."
			],
			"rumors": [
				"Ashen couriers from Aurevannis are sounding southern Valedorn toll-keepers."
			]
		},
		"togrul_garamov": {
			"facts": [
				"Toğrul Garamov is Eldar's full younger brother, four years younger and twenty-eight at Campaign Day 1.",
				"Toğrul is House Garamov's personal household champion, not a sworn Black Banner member or independent commander.",
				"His directed personal loyalty to Eldar is established at 100/100.",
				"Toğrul and Kael Draven first met at Widow's Notch when Eldar was twenty-four, Toğrul twenty and Kael twenty-seven."
			],
			"beliefs": [],
			"rumors": []
		},
		"aliya_jamiyeva": {
			"facts": [
				"Blackthorne Winter Reserve Granaries sustain 31,600 Domain residents through Blackfrost.",
				"First Civil Regent holds civil ledger authority whenever Eldar leads the vanguard."
			],
			"beliefs": [
				"Securing Goldmere winter grain barges before Blackfrost safeguards northern morale."
			],
			"rumors": [
				"Valedorn courtiers wager House Garamov will march south without legal Elector backing."
			]
		},
		"cedric_ravenshield": {
			"facts": [
				"200 active central cadre of the 1,000 sworn Black Banner stand ready alongside 700 Domain Wardens.",
				"31 watch stations guard the 565 km closed frontier and Frostgate Watershed."
			],
			"beliefs": [
				"Holding Greybridge and Frostgate prevents winter encirclement."
			],
			"rumors": [
				"Unmarked heavy sleighs were sighted along the Hollow Crown marches."
			]
		},
		"korvin_varga": {
			"facts": [
				"All 5 Deep Reach strata operate under Eldar Garamov's Lawful Writ with 0 Domain surface entrances.",
				"Widow's Notch remains sealed stone."
			],
			"beliefs": [
				"Reinforcing Stratum III ironvein timbering strengthens winter arms without risking frontier breach."
			],
			"rumors": [
				"Foreign surveyors questioned miners near outer watershed inns."
			]
		},
		"alistair_penrose": {
			"facts": [
				"Four of Seven Electors must affix wax seals for lawful High Throne acclamation.",
				"House Garamov holds 1 sworn Elector seat at Campaign Day 1."
			],
			"beliefs": [
				"Formal trade writs and grain compacts win wavering Electors more durably than coercion."
			],
			"rumors": [
				"Arch-Prelate Solon Vane is delaying Lumenhold's declaration until grain prices peak."
			]
		},
		"edran_thalen": {
			"facts": [
				"Blackthorne Academy drills Black Banner officer cadets in winter logistics, topography, and command.",
				"24 cadets stand in the Day-1 winter cohort."
			],
			"beliefs": [
				"Disciplined officer training directly preserves readiness across all 31 watch stations during Blackfrost."
			],
			"rumors": [
				"Young Veyrmark captains requested guest instruction at Blackthorne Academy."
			]
		},
		"eveline_rosenthal": {
			"facts": [
				"Frostgate Outer Hall is the sole authorized envoy hall outside the closed frontier."
			],
			"beliefs": [
				"Documented Second Compact parity disarms southern suspicion of House Garamov."
			],
			"rumors": [
				"Aurevannis envoys exaggerate Ashen winter mobilization to rattle Valedorn houses."
			]
		},
		"isolde_valemont": {
			"facts": [
				"Valedorn City faces contested succession following King Aldric III's death."
			],
			"beliefs": [
				"Eldar Garamov commands unmatched northern discipline and cannot be ignored by the Elector council."
			],
			"rumors": [
				"King Rovan III of Garam is negotiating conditional border tariffs."
			]
		},
		"rovan_garam": rovan_mem.duplicate(true),
		"rovan_iii": rovan_mem.duplicate(true),
		"elsbeth_goldmere": {
			"facts": [
				"House Goldmere holds an Elector seat and oversees critical winter river grain barges."
			],
			"beliefs": [
				"A sworn escort guarantee through Early Winter earns Goldmere's diplomatic trust."
			],
			"rumors": [
				"Unlicensed toll-collectors near Greybridge stopped two southbound grain barges."
			]
		}
	}

static func default_epistemic_entry() -> Dictionary:
	return {
		"facts": [
			"King Aldric III is dead and the High Throne of Valedorn stands vacant.",
			"Eldar Garamov governs the closed northern Garamov Domain from Blackthorne Keep."
		],
		"beliefs": [
			"Winter grain reserves and lawful Elector seals will decide the coming season."
		],
		"rumors": [
			"Couriers ride hard between Valedorn City, Rimegard, and Aurevannis."
		]
	}

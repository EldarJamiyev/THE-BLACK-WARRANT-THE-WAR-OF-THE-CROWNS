/**
 * Persistent, attributed decision ledger for the seven imperial courts,
 * Valedorn's incumbent government, and the Seven Electors.
 * This records player choices; it does not create votes, treaties, offices,
 * troops, money, jurisdiction, or automatic relationship changes.
 */
export const SOVEREIGN_ELECTOR_TRACKS = Object.freeze([
  {
    "id": "rovan_iii",
    "stream": "sovereigns",
    "name": "King Rovan III",
    "title": "Garam · Northern Watch & Compact",
    "counters": [
      [
        "rovan_watch_evidence_decisions",
        "Watch evidence decisions"
      ],
      [
        "rovan_levy_burden_decisions",
        "Levy burden decisions"
      ],
      [
        "rovan_northern_cost_decisions",
        "Northern cost decisions"
      ]
    ]
  },
  {
    "id": "darius_varkhan",
    "stream": "sovereigns",
    "name": "Emperor Darius Varkhan",
    "title": "Ashen · Provincial Capacity & Imperial Order",
    "counters": [
      [
        "darius_provincial_capacity_decisions",
        "Provincial capacity decisions"
      ],
      [
        "darius_local_schedule_decisions",
        "Local schedule decisions"
      ],
      [
        "darius_decree_audit_decisions",
        "Decree audit decisions"
      ]
    ]
  },
  {
    "id": "arslan_temur",
    "stream": "sovereigns",
    "name": "Great Khan Arslan Temur",
    "title": "Eastern Steppe · Clan Water & Seasonal Shares",
    "counters": [
      [
        "arslan_cistern_access_decisions",
        "Cistern access decisions"
      ],
      [
        "arslan_seasonal_share_decisions",
        "Seasonal share decisions"
      ],
      [
        "arslan_clan_record_decisions",
        "Clan record decisions"
      ],
      [
        "arslan_winter_salt_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "arslan_winter_salt_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "arslan_winter_salt_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "yseld_avarenne",
    "stream": "sovereigns",
    "name": "Empress Yseld Avarenne",
    "title": "Avarra · Pass Council & Maintenance",
    "counters": [
      [
        "yseld_pass_inspection_decisions",
        "Pass inspection decisions"
      ],
      [
        "yseld_maintenance_duty_decisions",
        "Maintenance duty decisions"
      ],
      [
        "yseld_toll_charter_decisions",
        "Toll charter decisions"
      ],
      [
        "yseld_boundary_stones_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "yseld_boundary_stones_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "yseld_boundary_stones_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "talia_ordel",
    "stream": "sovereigns",
    "name": "Empress Talia Ordel",
    "title": "Ordel · River Allocation & Cargo Records",
    "counters": [
      [
        "talia_gauge_manifest_decisions",
        "Gauge/manifest decisions"
      ],
      [
        "talia_downstream_allocation_decisions",
        "Downstream allocation decisions"
      ],
      [
        "talia_cargo_receipt_decisions",
        "Cargo receipt decisions"
      ],
      [
        "talia_gate_mechanics_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "talia_gate_mechanics_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "talia_gate_mechanics_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "ysra_hald",
    "stream": "sovereigns",
    "name": "Sea-Empress Ysra Hald",
    "title": "Skeld · Pilot Evidence & Maritime Articles",
    "counters": [
      [
        "ysra_pilot_warning_decisions",
        "Pilot warning decisions"
      ],
      [
        "ysra_crew_readiness_decisions",
        "Crew readiness decisions"
      ],
      [
        "ysra_articles_hearing_decisions",
        "Articles hearing decisions"
      ],
      [
        "ysra_headland_beacon_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "ysra_headland_beacon_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "ysra_headland_beacon_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "maelin_thornhart",
    "stream": "sovereigns",
    "name": "Empress Maelin Thornhart",
    "title": "Thornwald · Guest Right & Wayhouse Duty",
    "counters": [
      [
        "maelin_guest_right_decisions",
        "Guest Right decisions"
      ],
      [
        "maelin_wayhouse_capacity_decisions",
        "Wayhouse capacity decisions"
      ],
      [
        "maelin_guest_protection_decisions",
        "Guest protection decisions"
      ],
      [
        "maelin_fallen_oak_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "maelin_fallen_oak_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "maelin_fallen_oak_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "isolde_valemont",
    "stream": "sovereigns",
    "name": "Queen Isolde Valemont",
    "title": "Valedorn · Incumbent Government & Public Record",
    "counters": [
      [
        "isolde_crownlands_duty_decisions",
        "Crownlands duty decisions"
      ],
      [
        "isolde_palace_command_decisions",
        "Palace command decisions"
      ],
      [
        "isolde_public_notice_decisions",
        "Public notice decisions"
      ]
    ]
  },
  {
    "id": "aurelian_ix",
    "stream": "electors",
    "name": "Pontiff-King Aurelian IX",
    "title": "Church of First Light · Sanctuary & Charter",
    "counters": [
      [
        "aurelian_sanctuary_decisions",
        "Sanctuary decisions"
      ],
      [
        "aurelian_charter_compliance_decisions",
        "Charter compliance decisions"
      ],
      [
        "aurelian_recognition_process_decisions",
        "Recognition process decisions"
      ],
      [
        "aurelian_bell_foundry_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "aurelian_bell_foundry_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "aurelian_bell_foundry_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "cedric_ashbourne",
    "stream": "electors",
    "name": "Lord Paramount Cedric Ashbourne",
    "title": "Western Houses · Mandate & Shield Obligations",
    "counters": [
      [
        "cedric_western_mandate_decisions",
        "Western mandate decisions"
      ],
      [
        "cedric_house_obligation_decisions",
        "House obligation decisions"
      ],
      [
        "cedric_shield_authorization_decisions",
        "Shield authorization decisions"
      ],
      [
        "cedric_wardship_estate_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "cedric_wardship_estate_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "cedric_wardship_estate_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "valric_thornwall",
    "stream": "electors",
    "name": "Marquess Valric Thornwall",
    "title": "Northern Marches · Village Protection & Patrol",
    "counters": [
      [
        "valric_village_petition_decisions",
        "Village petition decisions"
      ],
      [
        "valric_patrol_capacity_decisions",
        "Patrol capacity decisions"
      ],
      [
        "valric_northern_mandate_decisions",
        "Northern mandate decisions"
      ],
      [
        "valric_pannage_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "valric_pannage_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "valric_pannage_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "elsbeth_goldmere",
    "stream": "electors",
    "name": "Countess Elsbeth Goldmere",
    "title": "Goldmere · Grain Access & Convoy Accounting",
    "counters": [
      [
        "elsbeth_grain_access_decisions",
        "Grain access decisions"
      ],
      [
        "elsbeth_contract_reserve_decisions",
        "Contract/reserve decisions"
      ],
      [
        "elsbeth_convoy_release_decisions",
        "Convoy release decisions"
      ],
      [
        "elsbeth_coin_weight_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "elsbeth_coin_weight_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "elsbeth_coin_weight_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "othmar_veyrmark",
    "stream": "electors",
    "name": "Grand Duke Othmar",
    "title": "Veyrmark · Enforceable Neutrality",
    "counters": [
      [
        "othmar_guarantee_decisions",
        "Guarantee decisions"
      ],
      [
        "othmar_neutrality_enforcement_decisions",
        "Neutrality enforcement decisions"
      ],
      [
        "othmar_elector_mandate_decisions",
        "Elector mandate decisions"
      ],
      [
        "othmar_wool_measure_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "othmar_wool_measure_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "othmar_wool_measure_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "oswin_ironholt",
    "stream": "electors",
    "name": "Lord Oswin Ironholt",
    "title": "Ironvale · Fuel, Labour & Foundry Delivery",
    "counters": [
      [
        "oswin_fuel_capacity_decisions",
        "Fuel capacity decisions"
      ],
      [
        "oswin_foundry_workforce_decisions",
        "Foundry workforce decisions"
      ],
      [
        "oswin_industrial_contract_decisions",
        "Industrial contract decisions"
      ],
      [
        "oswin_apprentice_pattern_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "oswin_apprentice_pattern_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "oswin_apprentice_pattern_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  },
  {
    "id": "lysa_quill",
    "stream": "electors",
    "name": "Magister Lysa Quill",
    "title": "Chartered Cities · Municipal Mandate & Trade Law",
    "counters": [
      [
        "lysa_city_mandate_decisions",
        "City mandate decisions"
      ],
      [
        "lysa_charter_enforcement_decisions",
        "Charter enforcement decisions"
      ],
      [
        "lysa_public_vote_record_decisions",
        "Public vote record decisions"
      ],
      [
        "lysa_court_calendar_stage_1_decisions",
        "Volume XLIV stage 1 decisions"
      ],
      [
        "lysa_court_calendar_stage_2_decisions",
        "Volume XLIV stage 2 decisions"
      ],
      [
        "lysa_court_calendar_stage_3_decisions",
        "Volume XLIV stage 3 decisions"
      ]
    ]
  }
].map(track => Object.freeze({
  ...track,
  counters: Object.freeze(track.counters.map(([key, label]) => Object.freeze([key, label])))
})));

const STREAM_KEYS = Object.freeze(Object.fromEntries(
  ['sovereigns', 'electors'].map(stream => [stream, new Set(
    SOVEREIGN_ELECTOR_TRACKS
      .filter(track => track.stream === stream)
      .flatMap(track => track.counters.map(([key]) => key))
  )])
));

export function createInitialSovereignElectorLedger() {
  return {
    version: 1,
    sequence: 0,
    streams: Object.fromEntries(Object.entries(STREAM_KEYS).map(([stream, keys]) => [
      stream, Object.fromEntries([...keys].map(key => [key, 0]))
    ])),
    history: []
  };
}

export function ensureSovereignElectorLedger(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.politics || typeof state.politics !== 'object') state.politics = {};
  let ledger = state.politics.sovereignElectorLedger;
  if (!ledger || typeof ledger !== 'object' || ledger.version !== 1) {
    ledger = state.politics.sovereignElectorLedger = createInitialSovereignElectorLedger();
  }
  if (!ledger.streams || typeof ledger.streams !== 'object') ledger.streams = {};
  for (const [stream, keys] of Object.entries(STREAM_KEYS)) {
    if (!ledger.streams[stream] || typeof ledger.streams[stream] !== 'object') ledger.streams[stream] = {};
    for (const key of keys) {
      if (!Number.isFinite(Number(ledger.streams[stream][key]))) ledger.streams[stream][key] = 0;
    }
  }
  if (!Array.isArray(ledger.history)) ledger.history = [];
  if (!Number.isFinite(Number(ledger.sequence)) || Number(ledger.sequence) < 0) ledger.sequence = 0;
  return ledger;
}

export function applySovereignElectorDelta(state, delta, context = {}) {
  const ledger = ensureSovereignElectorLedger(state);
  if (!ledger || !delta || !Object.hasOwn(STREAM_KEYS, delta.stream)) return { applied:false, reason:'invalid_stream' };
  const allowed = STREAM_KEYS[delta.stream];
  const track = SOVEREIGN_ELECTOR_TRACKS.find(item => item.id === delta.characterId && item.stream === delta.stream);
  if (!track) return { applied:false, reason:'invalid_character' };
  const appliedCounters = {};
  for (const [key, rawValue] of Object.entries(delta.counters || {})) {
    if (!allowed.has(key) || !track.counters.some(([known]) => known === key)) continue;
    const amount = Math.max(0, Math.min(1000, Math.trunc(Number(rawValue) || 0)));
    if (!amount) continue;
    ledger.streams[delta.stream][key] = Math.min(1000000, ledger.streams[delta.stream][key] + amount);
    appliedCounters[key] = amount;
  }
  if (!Object.keys(appliedCounters).length) return { applied:false, reason:'no_valid_counters' };
  ledger.sequence = Number(ledger.sequence || 0) + 1;
  const record = {
    id: 'sovereign_elector_' + String(context.eventId || 'event') + '_' + ledger.sequence,
    day: Math.max(1, Math.floor(Number(context.day) || 1)),
    stream: delta.stream,
    characterId: track.id,
    characterName: track.name,
    location: String(context.location || '').slice(0, 100) || null,
    eventId: String(context.eventId || 'event').slice(0, 100),
    title: String(context.title || '').slice(0, 180),
    choiceLabel: String(context.choiceLabel || '').slice(0, 180),
    summary: String(delta.summary || '').slice(0, 260),
    counters: appliedCounters
  };
  ledger.history.unshift(record);
  if (ledger.history.length > 80) ledger.history.length = 80;
  return { applied:true, record };
}

export function getSovereignElectorLedger(state) {
  return ensureSovereignElectorLedger(state) || createInitialSovereignElectorLedger();
}

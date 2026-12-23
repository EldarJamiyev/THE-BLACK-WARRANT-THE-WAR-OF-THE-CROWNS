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
        "rovan_watch_reports_verified",
        "Watch reports verified"
      ],
      [
        "rovan_levy_burdens_reviewed",
        "Levy burdens reviewed"
      ],
      [
        "rovan_northern_cost_accounts",
        "Northern cost accounts"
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
        "darius_provincial_capacity_reviews",
        "Provincial capacity reviews"
      ],
      [
        "darius_local_schedule_authorizations",
        "Local schedule authorizations"
      ],
      [
        "darius_decree_implementation_audits",
        "Decree implementation audits"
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
        "arslan_cistern_access_hearings",
        "Cistern access hearings"
      ],
      [
        "arslan_seasonal_water_shares",
        "Seasonal water shares"
      ],
      [
        "arslan_clan_review_records",
        "Clan review records"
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
        "yseld_pass_condition_reviews",
        "Pass condition reviews"
      ],
      [
        "yseld_maintenance_duty_schedules",
        "Maintenance duty schedules"
      ],
      [
        "yseld_toll_charter_safeguards",
        "Toll charter safeguards"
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
        "talia_gauge_manifest_reconciliations",
        "Gauge/manifest reconciliations"
      ],
      [
        "talia_downstream_allocation_reviews",
        "Downstream allocation reviews"
      ],
      [
        "talia_cargo_receipt_audits",
        "Cargo receipt audits"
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
        "ysra_pilot_warning_reviews",
        "Pilot warning reviews"
      ],
      [
        "ysra_crew_readiness_audits",
        "Crew readiness audits"
      ],
      [
        "ysra_articles_hearings",
        "Articles hearings"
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
        "maelin_guest_right_hearings",
        "Guest Right hearings"
      ],
      [
        "maelin_wayhouse_condition_reviews",
        "Wayhouse condition reviews"
      ],
      [
        "maelin_guest_protection_audits",
        "Guest protection audits"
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
        "isolde_crownlands_duty_reviews",
        "Crownlands duty reviews"
      ],
      [
        "isolde_palace_command_scope_reviews",
        "Palace command-scope reviews"
      ],
      [
        "isolde_public_notice_audits",
        "Public notice audits"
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
        "aurelian_sanctuary_reviews",
        "Sanctuary reviews"
      ],
      [
        "aurelian_charter_compliance_reviews",
        "Charter compliance reviews"
      ],
      [
        "aurelian_recognition_independence_records",
        "Recognition independence records"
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
        "cedric_western_mandate_hearings",
        "Western mandate hearings"
      ],
      [
        "cedric_house_obligation_reviews",
        "House obligation reviews"
      ],
      [
        "cedric_shield_authorization_checks",
        "Shield authorization checks"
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
        "valric_village_petition_hearings",
        "Village petition hearings"
      ],
      [
        "valric_patrol_capacity_reviews",
        "Patrol capacity reviews"
      ],
      [
        "valric_northern_mandate_records",
        "Northern mandate records"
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
        "elsbeth_grain_access_reviews",
        "Grain access reviews"
      ],
      [
        "elsbeth_contract_reserve_reconciliations",
        "Contract/reserve reconciliations"
      ],
      [
        "elsbeth_convoy_release_audits",
        "Convoy release audits"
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
        "othmar_guarantee_reviews",
        "Guarantee reviews"
      ],
      [
        "othmar_neutrality_enforcement_audits",
        "Neutrality enforcement audits"
      ],
      [
        "othmar_elector_mandate_records",
        "Elector mandate records"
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
        "oswin_fuel_capacity_reviews",
        "Fuel capacity reviews"
      ],
      [
        "oswin_foundry_workforce_audits",
        "Foundry workforce audits"
      ],
      [
        "oswin_industrial_contract_reviews",
        "Industrial contract reviews"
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
        "lysa_city_mandate_hearings",
        "City mandate hearings"
      ],
      [
        "lysa_charter_enforcement_reviews",
        "Charter enforcement reviews"
      ],
      [
        "lysa_public_vote_records",
        "Public vote records"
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
  const record = {
    id: 'sovereign_elector_' + String(context.eventId || 'event') + '_' + (ledger.history.length + 1),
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

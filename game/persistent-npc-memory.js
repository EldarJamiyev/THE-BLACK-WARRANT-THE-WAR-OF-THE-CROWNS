/**
 * Persistent Epistemic NPC Memory Architecture & Vane Garamov Runtime (game/persistent-npc-memory.js)
 *
 * Implements docs/VANE_GARAMOV_PERSISTENT_NPC_SPEC.md (10/10 acceptance criteria):
 *   - Immutable canon identity (Roderan's father, Eldar's paternal grandfather, alive Day 1
 *     at Blackthorne Keep household; senior House elder & private mentor with ZERO office,
 *     ZERO command authority, ZERO invented age/spouse/appearance/genealogy).
 *   - 3-layer persistent memory:
 *       1. coreIdentity (immutable canon + hard knowledge boundaries)
 *       2. autobiographicalMemory (2 documented childhood mentorship lessons w/ provenance)
 *       3. relationshipCampaignMemory (bounded max 64, deduplicated, campaign-isolated)
 *   - Strict epistemic filter: blocks Veiled Court operations, sealed Dynastic Register
 *     entries, Cassian's hidden contacts, and undelivered distant dispatches.
 *   - Distinct measured, evidence-minded elder dialogue across multiple topics with full
 *     save -> restart -> load recall and zero mutation of sovereign/military/economic state.
 */

export const MAX_PERSISTENT_CAMPAIGN_MEMORIES = 64;

export const PERSISTENT_PRINCIPAL_IDS = Object.freeze([
  'vane_garamov',
  'corvin_garamov',
  'aliya_jamiyeva',
  'cedric_ravenshield',
  'serella_garamov',
  'cassian_garamov',
  'odran_voss',
  'rovan_iii',
  'leif_halvorsson',
  'isolde_valemont',
  'aurelian_ix',
  'elsbeth_goldmere',
  'othmar_veyrmark',
  'severic_nhal'
]);

export const PRINCIPAL_MEMORY_PROFILES = Object.freeze({
  corvin_garamov: {
    characterId: 'corvin_garamov', familiarity: 'collateral_house_kin',
    officeStatus: 'external_collateral_noble_no_office',
    establishedSphere: ['house_garamov_family_standing','external_diplomacy','frontier_transit_policy','private_audiences'],
    hardKnowledgeBoundaries: ['age_22_crisis_details_unrecorded','third_party_private_family_history','veiled_court_private_operations','sealed_dynastic_register_entries'],
    autobiographical: [
      { id: 'corvin_bio_age22_support', topic: 'family_obligation', summary: 'When Eldar was twenty-two, Eldar set aside a significant personal ambition and advancement opportunity to support Corvin through a serious private crisis. The nature of the crisis remains unspecified and private.', provenance: 'witnessed', sourceActor: 'corvin_garamov', campaignDay: 0, confidence: 'established', disputed: false },
      { id: 'corvin_bio_sacrifice_dismissed', topic: 'family_obligation', summary: 'Corvin later dismissed Eldar’s sacrifice as an ordinary family obligation requiring no acknowledgement; he rationalizes the help rather than treating it as a personal debt.', provenance: 'witnessed', sourceActor: 'corvin_garamov', campaignDay: 0, confidence: 'established', disputed: false },
      { id: 'corvin_bio_frontier_proposal', topic: 'frontier_transit_policy', summary: 'Corvin was associated with a private proposal to exchange frontier transit rights for a ten-year verbal truce. Eldar rejected it and removed Corvin from frontier negotiations while preserving his pension and public dignity.', provenance: 'recorded', sourceActor: 'corvin_garamov', campaignDay: 0, confidence: 'established', disputed: false }
    ]
  },
  aliya_jamiyeva: {
    characterId: 'aliya_jamiyeva',
    familiarity: 'sovereign_spouse',
    officeStatus: 'grand_duchess_regent_designate',
    establishedSphere: ['standing_regency_writ', 'civil_governance', 'winter_granaries', 'household_security', 'marriage_partnership'],
    hardKnowledgeBoundaries: ['veiled_court_private_operations', 'undelivered_distant_military_dispatches'],
    autobiographical: [
      {
        id: 'aliya_bio_regency_writ',
        topic: 'standing_regency_writ',
        summary: 'Countersigned the Standing Regency Writ authorizing independent civil governance during any 14-day sovereign absence or incapacity.',
        provenance: 'recorded',
        sourceActor: 'aliya_jamiyeva',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  cedric_ravenshield: {
    characterId: 'cedric_ravenshield',
    familiarity: 'sworn_brother_in_arms',
    officeStatus: 'black_banner_second_in_command',
    establishedSphere: ['black_banner_muster', 'field_logistics', 'frontier_defence', 'veteran_morale'],
    hardKnowledgeBoundaries: ['sealed_dynastic_register_entries', 'veiled_court_private_operations'],
    autobiographical: [
      {
        id: 'cedric_bio_muster_cadence',
        topic: 'black_banner_muster',
        summary: 'Maintains the 200-man central cadre and timed field billet rosters (420 in 24h, 650 in 72h, 800 in 7d) strictly separate from Garam imperial levies.',
        provenance: 'witnessed',
        sourceActor: 'cedric_ravenshield',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  serella_garamov: {
    characterId: 'serella_garamov',
    familiarity: 'close_kin',
    officeStatus: 'keeper_of_dynastic_register',
    establishedSphere: [
      'dynastic_register', 'first_compact_law', 'electoral_precedent', 'sealed_archives',
      'family_memory', 'eldest_sibling_identity', 'rose_garden', 'historical_architecture',
      'private_music', 'personal_interests', 'private_friendships', 'darian_aunt_relationship'
    ],
    hardKnowledgeBoundaries: [
      'veiled_court_private_operations',
      'cassian_sealed_surety_debt',
      'cassian_confidential_merchant_correspondence',
      'undelivered_distant_military_dispatches'
    ],
    autobiographical: [
      {
        id: 'serella_bio_register_seal',
        topic: 'dynastic_register',
        summary: 'Keeps the authenticated House Garamov Dynastic Register and verified copies of the First Compact under her personal wax clasp.',
        provenance: 'recorded',
        sourceActor: 'serella_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'serella_bio_family_beyond_office',
        topic: 'family_memory',
        summary: 'She is the eldest daughter of Roderan and Elira and the elder sister of Eldar and Toğrul. She remembers them as brothers from ordinary childhood life and does not regard herself as their second mother or commander.',
        provenance: 'witnessed',
        sourceActor: 'serella_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'serella_bio_private_interests',
        topic: 'personal_interests',
        summary: 'Beyond her office, Serella enjoys the existing Rose Garden, historical architecture and old building plans, historical reading, ordinary riding and private northern lap-harp practice. These are personal interests, not additional offices or skills claims.',
        provenance: 'witnessed',
        sourceActor: 'serella_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'serella_bio_friendships',
        topic: 'private_friendships',
        summary: 'Serella has developed genuine personal friendship with Aliya and trusted private friendship with Elowen and Ysabet. Their personal bonds do not merge the civil-regency, clinical, treasury or dynastic offices.',
        provenance: 'witnessed',
        sourceActor: 'serella_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'serella_bio_darian_aunt',
        topic: 'darian_aunt_relationship',
        summary: 'She loves Darian as her nephew and enjoys his questions and interests. His acknowledged natural-son status does not confer automatic succession rights, and affection does not alter the Register.',
        provenance: 'witnessed',
        sourceActor: 'serella_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'serella_bio_private_courtship',
        topic: 'personal_interests',
        summary: 'She once shared a respectful courtship with an unnamed man connected to a Veyrmark scholarly household. She ended it when relatives began treating her House position as political leverage; she does not describe the man as a villain or the memory as a public engagement.',
        provenance: 'witnessed',
        sourceActor: 'serella_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'serella_bio_silvercross_choice',
        topic: 'personal_interests',
        summary: 'During Elira’s final illness, Serella declined a Silvercross marriage-and-scholarly-patronage proposal and chose to remain at Blackthorne. The decision was hers; it did not change the illness outcome or create a debt owed by Eldar.',
        provenance: 'witnessed',
        sourceActor: 'serella_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },

  cassian_garamov: {
    characterId: 'cassian_garamov',
    familiarity: 'close_kin',
    officeStatus: 'household_envoy',
    establishedSphere: ['southern_correspondence', 'house_grievances', 'valedorn_rumours'],
    hardKnowledgeBoundaries: ['sealed_dynastic_register_entries', 'odran_voss_cipher_ledger'],
    autobiographical: [
      {
        id: 'cassian_bio_southern_debts',
        topic: 'southern_correspondence',
        summary: 'Maintained private correspondence with southern brokers prior to Late Autumn; details remain concealed unless Odran Voss intercepts cipher traffic.',
        provenance: 'witnessed',
        sourceActor: 'cassian_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false,
        playerHidden: true
      }
    ]
  },
  odran_voss: {
    characterId: 'odran_voss',
    familiarity: 'sworn_officer',
    officeStatus: 'upper_keep_cipher_master',
    establishedSphere: ['cipher_watch', 'frontier_31_stations', 'frostgate_entry_logs', 'counter_espionage'],
    hardKnowledgeBoundaries: ['sealed_dynastic_register_entries'],
    autobiographical: [
      {
        id: 'odran_bio_watch_network',
        topic: 'frontier_31_stations',
        summary: 'Coordinates the 31 watch stations, 11 signal towers, and Frostgate Outer Hall courier verification logs across all 7 surveyed sectors.',
        provenance: 'witnessed',
        sourceActor: 'odran_voss',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  leif_halvorsson:{
    characterId:'leif_halvorsson',familiarity:'commissioned_frontier_commander',officeStatus:'lord_commander_of_the_monolith',
    establishedSphere:['monolith_watch','garrison_rotation','frontier_dispatches','winter_supply','timber_and_charcoal','imperial_payroll'],
    hardKnowledgeBoundaries:['undelivered_orders','unverified_raid_reports','sealed_court_deliberations','domain_store_authorizations_not_received'],
    autobiographical:[
      {id:'leif_roderan_greywater_debt',topic:'frontier_service',summary:'At Leif’s age twenty-two, Roderan Garamov held a failing timber bridge at Greywater Ford for four hours so Leif’s wounded sappers could withdraw.',provenance:'witnessed',sourceActor:'leif_halvorsson',campaignDay:0,confidence:'established',disputed:false},
      {id:'leif_hadran_commission',topic:'military_commission',summary:'Grand Constable Hadran Keld signed Leif’s Monolith commission over wealthier noble candidates.',provenance:'recorded',sourceActor:'leif_halvorsson',campaignDay:0,confidence:'established',disputed:false}
    ]
  },
  rovan_iii: {
    characterId: 'rovan_iii',
    familiarity: 'northern_crown',
    officeStatus: 'king_of_garam',
    establishedSphere: ['garam_imperial_army', 'first_compact_treaty', 'northern_grain_timber'],
    hardKnowledgeBoundaries: ['blackthorne_private_council', 'veiled_court_private_operations'],
    autobiographical: [
      {
        id: 'rovan_bio_compact_boundary',
        topic: 'first_compact_treaty',
        summary: 'Commands the 26,000–32,000 Garam Imperial Army from Rimegard while bound by Compact law to respect the 121 Garamov boundary pillars.',
        provenance: 'recorded',
        sourceActor: 'rovan_iii',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  isolde_valemont: {
    characterId: 'isolde_valemont',
    familiarity: 'rival_claimant',
    officeStatus: 'crown_princess_claimant',
    establishedSphere: ['valedorn_succession', 'high_throne_chancery', 'elector_coalitions'],
    hardKnowledgeBoundaries: ['blackthorne_private_council', 'garamov_granary_tallies'],
    autobiographical: [
      {
        id: 'isolde_bio_crown_claim',
        topic: 'valedorn_succession',
        summary: 'Daughter of King Aldric III preparing her High Throne claim in Valedorn under the strict 4-of-7 Elector recognition rule.',
        provenance: 'public',
        sourceActor: 'isolde_valemont',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  aurelian_ix: {
    characterId: 'aurelian_ix',
    familiarity: 'elector_prelate',
    officeStatus: 'pontiff_king_lumenhold',
    establishedSphere: ['coronation_law', 'elector_seat_church', 'oath_authentication'],
    hardKnowledgeBoundaries: ['blackthorne_private_council', 'veiled_court_private_operations'],
    autobiographical: [
      {
        id: 'aurelian_bio_canon_seal',
        topic: 'coronation_law',
        summary: 'Holds the Church of First Light Electoral Seal at Lumenhold; authenticates only lawful, oath-backed succession.',
        provenance: 'recorded',
        sourceActor: 'aurelian_ix',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  elsbeth_goldmere: {
    characterId: 'elsbeth_goldmere',
    familiarity: 'elector_magnate',
    officeStatus: 'countess_of_goldmere',
    establishedSphere: ['grain_contracts', 'river_barge_corridors', 'elector_seat_goldmere'],
    hardKnowledgeBoundaries: ['blackthorne_private_council', 'veiled_court_private_operations'],
    autobiographical: [
      {
        id: 'elsbeth_bio_granary_leverage',
        topic: 'grain_contracts',
        summary: 'Controls Goldmere harvest ledgers and river-barge grain deliveries critical to feeding northern winter markets.',
        provenance: 'recorded',
        sourceActor: 'elsbeth_goldmere',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  othmar_veyrmark: {
    characterId: 'othmar_veyrmark',
    familiarity: 'elector_sovereign',
    officeStatus: 'grand_duke_of_veyrmark',
    establishedSphere: ['silvercross_banking', 'veyrmark_neutrality', 'elector_seat_veyrmark'],
    hardKnowledgeBoundaries: ['blackthorne_private_council', 'veiled_court_private_operations'],
    autobiographical: [
      {
        id: 'othmar_bio_silvercross',
        topic: 'silvercross_banking',
        summary: 'Guards independent Veyrmark neutrality and Silvercross clearinghouse solvency against reckless imperial war debt.',
        provenance: 'recorded',
        sourceActor: 'othmar_veyrmark',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ]
  },
  severic_nhal: {
    characterId: 'severic_nhal',
    familiarity: 'clandestine_rival',
    officeStatus: 'master_of_veiled_court',
    establishedSphere: ['veiled_court_network', 'valedorn_espionage', 'leverage_brokering'],
    hardKnowledgeBoundaries: ['blackthorne_inner_hearth_private_speech'],
    autobiographical: [
      {
        id: 'severic_bio_shadow_ledger',
        topic: 'veiled_court_network',
        summary: 'Operates clandestine courier cutouts across Valedorn and the northern approaches; active operations remain hidden until intercepted.',
        provenance: 'witnessed',
        sourceActor: 'severic_nhal',
        campaignDay: 0,
        confidence: 'established',
        disputed: false,
        playerHidden: true
      }
    ]
  }
});

export const VANE_GARAMOV_CHARACTER = Object.freeze({
  id: 'vane_garamov',
  name: 'Vane Garamov',
  title: 'Senior House Elder · Paternal Grandfather of Grand Duke Eldar',
  polityId: 'garamov_domain',
  locationId: 'blackthorne_keep',
  role: 'house_elder',
  gender: 'male',
  holdsConstitutionalOffice: false,
  hasCommandAuthority: false,
  art: 'assets/art/characters/VANE GARAMOV — Senior Patriarch of House Garamov, Grandfather of Eldar Garamov..jpg',
  personality: Object.freeze({
    honour: 94,
    ambition: 12,
    cynicism: 28,
    paranoia: 18,
    mercy: 76,
    greed: 4,
    compactLoyalty: 96
  }),
  publicStance: 'Resides privately within the household of Blackthorne Keep. Offers measured counsel on family memory, Compact history, evidence, and the boundary between custom and law.',
  hiddenThought: 'Family pride is never proof; Eldar holds the lawful seal, and my duty as his grandfather is to ask the hard question before a hasty witness answers it for him.',
  openerAction: 'sets a brass-clasped ledger beside the hearth without rising from his timber chair',
  openerLine: 'You have the weight of the Keep on your shoulders today, Eldar. Before we weigh any claim, tell me who witnessed it and what record stands behind it.',
  initialRelation: Object.freeze({ trust: 82, standing: 78, deterrence: 40, respect: 86, loyalty: 92, affection: 84, resentment: 4 })
});

export const VANE_CORE_IDENTITY = Object.freeze({
  characterId: 'vane_garamov',
  relationToEldar: 'paternal_grandfather',
  relationToRoderan: 'father',
  residence: 'blackthorne_keep',
  officeStatus: 'none',
  establishedSphere: ['family_memory', 'compact_history', 'evidence_evaluation', 'custom_vs_law', 'private_counsel'],
  stableTraits: ['measured', 'evidence_minded', 'historically_literate', 'patient', 'house_loyal_not_blind', 'fallible', 'respectful_of_agency'],
  hardKnowledgeBoundaries: Object.freeze([
    'veiled_court_private_operations',
    'sealed_dynastic_register_entries',
    'undelivered_distant_military_dispatches',
    'cassian_hidden_contacts',
    'player_only_meta_information'
  ])
});

export function createInitialVaneMemoryState(campaignInstanceId = 'campaign_default') {
  return {
    characterId: 'vane_garamov',
    campaignInstanceId: String(campaignInstanceId || 'campaign_default'),
    coreIdentity: { ...VANE_CORE_IDENTITY },
    autobiographicalMemory: [
      {
        id: 'vane_bio_age9_lesson',
        topic: 'evidence_vs_recollection',
        summary: 'In Eldar’s ninth year, taught him to separate inherited family recollection from authenticated evidence.',
        provenance: 'witnessed',
        sourceActor: 'vane_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      },
      {
        id: 'vane_bio_age14_lesson',
        topic: 'counter_evidence_discipline',
        summary: 'In Eldar’s fourteenth year, pressed him to state the strongest evidence against his own conclusion and identify what would change his judgment.',
        provenance: 'witnessed',
        sourceActor: 'vane_garamov',
        campaignDay: 0,
        confidence: 'established',
        disputed: false
      }
    ],
    relationshipCampaignMemory: [],
    commitments: [],
    relationshipContext: {
      familiarity: 'close_kin',
      disagreementsCount: 0,
      conversationsCount: 0,
      lastConversationDay: null,
      lastTopic: null
    }
  };
}

export function createInitialPrincipalMemoryState(characterId, campaignInstanceId = 'campaign_default') {
  if (characterId === 'vane_garamov') {
    const vane = createInitialVaneMemoryState(campaignInstanceId);
    vane.commitments = [];
    return vane;
  }
  const prof = PRINCIPAL_MEMORY_PROFILES[characterId] || {
    characterId,
    familiarity: 'political_peer',
    officeStatus: 'regional_figure',
    establishedSphere: ['court_affairs'],
    hardKnowledgeBoundaries: ['blackthorne_private_council', 'veiled_court_private_operations'],
    autobiographical: []
  };
  return {
    characterId,
    campaignInstanceId: String(campaignInstanceId || 'campaign_default'),
    coreIdentity: {
      characterId,
      officeStatus: prof.officeStatus,
      establishedSphere: [...prof.establishedSphere],
      hardKnowledgeBoundaries: [...prof.hardKnowledgeBoundaries]
    },
    autobiographicalMemory: (prof.autobiographical || []).map(m => ({ ...m })),
    relationshipCampaignMemory: [],
    commitments: [],
    relationshipContext: {
      familiarity: prof.familiarity || 'political_peer',
      disagreementsCount: 0,
      conversationsCount: 0,
      lastConversationDay: null,
      lastTopic: null
    }
  };
}

export function createInitialPersistentNpcMemories(campaignInstanceId = 'campaign_default') {
  const out = {};
  for (const charId of PERSISTENT_PRINCIPAL_IDS) {
    out[charId] = createInitialPrincipalMemoryState(charId, campaignInstanceId);
  }
  return out;
}

export function ensurePersistentNpcMemories(state) {
  if (!state || typeof state !== 'object') return null;
  if (!state.meta || typeof state.meta !== 'object') state.meta = {};
  if (!state.meta.campaignInstanceId) {
    const seedPart = Number(state.meta.seed || 0).toString(36);
    state.meta.campaignInstanceId = `bw_camp_${seedPart}`;
  }
  const cid = state.meta.campaignInstanceId;
  if (!state.persistentNpcMemories || typeof state.persistentNpcMemories !== 'object' || Array.isArray(state.persistentNpcMemories)) {
    state.persistentNpcMemories = {};
  }

  for (const charId of PERSISTENT_PRINCIPAL_IDS) {
    const existing = state.persistentNpcMemories[charId];
    if (!existing || typeof existing !== 'object' || existing.campaignInstanceId !== cid) {
      state.persistentNpcMemories[charId] = createInitialPrincipalMemoryState(charId, cid);
    } else {
      const fresh = createInitialPrincipalMemoryState(charId, cid);
      if (!Array.isArray(existing.autobiographicalMemory) || existing.autobiographicalMemory.length === 0) {
        existing.autobiographicalMemory = fresh.autobiographicalMemory;
      }
      if (!Array.isArray(existing.relationshipCampaignMemory)) {
        existing.relationshipCampaignMemory = [];
      }
      if (existing.relationshipCampaignMemory.length > MAX_PERSISTENT_CAMPAIGN_MEMORIES) {
        existing.relationshipCampaignMemory = existing.relationshipCampaignMemory.slice(-MAX_PERSISTENT_CAMPAIGN_MEMORIES);
      }
      if (!Array.isArray(existing.commitments)) {
        existing.commitments = [];
      }
      existing.coreIdentity = fresh.coreIdentity;
      existing.relationshipContext = {
        ...fresh.relationshipContext,
        conversationsCount: existing.relationshipCampaignMemory.length,
        ...(existing.relationshipContext || {})
      };
    }
  }
  return state.persistentNpcMemories.vane_garamov;
}

export function getPersistentNpcMemory(state, characterId) {
  ensurePersistentNpcMemories(state);
  if (!state?.persistentNpcMemories || !characterId) return null;
  return state.persistentNpcMemories[characterId] || null;
}

/**
 * Append a durable, provenance-tagged, deduplicated campaign memory for any persistent principal.
 */
export function recordPrincipalMemory(state, characterId, entry = {}) {
  ensurePersistentNpcMemories(state);
  if (!state?.persistentNpcMemories) return { recorded: false, reason: 'No campaign state.' };
  if (!state.persistentNpcMemories[characterId]) {
    state.persistentNpcMemories[characterId] = createInitialPrincipalMemoryState(characterId, state.meta.campaignInstanceId);
  }
  const mem = state.persistentNpcMemories[characterId];
  const campaignDay = Math.max(1, Math.floor(Number(entry.campaignDay ?? ((state.meta?.totalDaysElapsed || 0) + 1))));
  const topic = String(entry.topic || 'court_counsel').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 48);
  const summary = String(entry.summary || '').trim().slice(0, 220);
  if (!summary) return { recorded: false, reason: 'Empty memory summary.' };

  const dedupeKey = `${topic}:${summary.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48)}`;
  const duplicate = mem.relationshipCampaignMemory.find(m => m.dedupeKey === dedupeKey && m.campaignDay === campaignDay);
  if (duplicate) {
    return { recorded: false, duplicate: true, memory: duplicate };
  }

  const record = {
    id: `${characterId}_mem_d${campaignDay}_${mem.relationshipCampaignMemory.length + 1}`,
    campaignInstanceId: mem.campaignInstanceId,
    dedupeKey,
    topic,
    summary,
    playerPromptExcerpt: String(entry.playerPromptExcerpt || '').trim().slice(0, 140),
    provenance: ['witnessed', 'told', 'recorded', 'public', 'rumour'].includes(entry.provenance) ? entry.provenance : 'told',
    visibility: ['private', 'council', 'public'].includes(entry.visibility) ? entry.visibility : 'private',
    sourceActor: String(entry.sourceActor || 'eldar_garamov'),
    campaignDay,
    confidence: ['established', 'corroborated', 'unverified', 'disputed'].includes(entry.confidence) ? entry.confidence : 'corroborated',
    disputed: Boolean(entry.disputed),
    playerHidden: Boolean(entry.playerHidden),
    originMemoryId: entry.originMemoryId || null
  };

  mem.relationshipCampaignMemory.push(record);
  if (mem.relationshipCampaignMemory.length > MAX_PERSISTENT_CAMPAIGN_MEMORIES) {
    mem.relationshipCampaignMemory.splice(0, mem.relationshipCampaignMemory.length - MAX_PERSISTENT_CAMPAIGN_MEMORIES);
  }
  mem.relationshipContext.conversationsCount = (mem.relationshipContext.conversationsCount || 0) + 1;
  mem.relationshipContext.lastConversationDay = campaignDay;
  mem.relationshipContext.lastTopic = topic;
  if (entry.isDisagreement) {
    mem.relationshipContext.disagreementsCount = (mem.relationshipContext.disagreementsCount || 0) + 1;
  }
  return { recorded: true, duplicate: false, memory: record };
}

/**
 * Explicit Cross-NPC Information Handoff.
 * Private memories NEVER leak unless transferred via an authorized channel
 * ('war_council' | 'public_chronicle' | 'espionage_intercept' | 'sovereign_briefing').
 */
export function shareMemoryBetweenNpcs(state, fromCharacterId, toCharacterId, memoryId, opts = {}) {
  const fromMem = getPersistentNpcMemory(state, fromCharacterId);
  const toMem = getPersistentNpcMemory(state, toCharacterId);
  if (!fromMem || !toMem) return { shared: false, reason: 'Unknown principal memory record.' };
  const sourceRecord = fromMem.relationshipCampaignMemory.find(m => m.id === memoryId);
  if (!sourceRecord) return { shared: false, reason: 'Source memory not found.' };

  const channel = opts.channel || 'none';
  const validChannels = new Set(['war_council', 'public_chronicle', 'espionage_intercept', 'sovereign_briefing']);
  if (sourceRecord.visibility === 'private' && !validChannels.has(channel)) {
    return {
      shared: false,
      blockedByPrivacy: true,
      reason: 'Private confidence cannot transfer between NPCs without an explicit War Council, Public Chronicle, Sovereign Briefing, or Espionage Intercept channel.'
    };
  }

  const mappedProvenance = channel === 'public_chronicle'
    ? 'public'
    : (channel === 'espionage_intercept' ? 'rumour' : 'told');
  const mappedConfidence = channel === 'espionage_intercept' ? 'unverified' : 'corroborated';

  const writeRes = recordPrincipalMemory(state, toCharacterId, {
    topic: sourceRecord.topic,
    summary: `[${channel.replace(/_/g, ' ')}] ${sourceRecord.summary}`,
    provenance: mappedProvenance,
    visibility: channel === 'public_chronicle' ? 'public' : (channel === 'war_council' ? 'council' : 'private'),
    sourceActor: fromCharacterId,
    campaignDay: opts.campaignDay ?? ((state.meta?.totalDaysElapsed || 0) + 1),
    confidence: mappedConfidence,
    disputed: sourceRecord.disputed,
    originMemoryId: sourceRecord.id
  });
  return { shared: Boolean(writeRes.recorded), channel, provenance: mappedProvenance, memory: writeRes.memory || null };
}

/**
 * Record a tracked commitment/promise made to a principal with an explicit due day.
 */
export function recordCommitment(state, characterId, commitment = {}) {
  const mem = getPersistentNpcMemory(state, characterId);
  if (!mem) return { ok: false, reason: 'Principal does not have persistent memory registry.' };
  const issuedDay = Math.max(1, Math.floor(Number(commitment.issuedDay ?? ((state.meta?.totalDaysElapsed || 0) + 1))));
  const dueDay = Math.max(issuedDay + 1, Math.floor(Number(commitment.dueDay ?? (issuedDay + 14))));
  const id = commitment.id || `commit_${characterId}_d${issuedDay}_${mem.commitments.length + 1}`;
  const entry = {
    id,
    kind: String(commitment.kind || 'promise_general'),
    summary: String(commitment.summary || 'Sovereign undertaking').slice(0, 180),
    issuedDay,
    dueDay,
    status: 'pending',
    resolvedDay: null
  };
  mem.commitments.push(entry);
  if (mem.commitments.length > 24) mem.commitments.splice(0, mem.commitments.length - 24);
  recordPrincipalMemory(state, characterId, {
    topic: entry.kind,
    summary: `Eldar pledged (${entry.kind.replace(/_/g, ' ')}): ${entry.summary} (due Day ${dueDay}).`,
    provenance: 'told',
    visibility: 'private',
    sourceActor: 'eldar_garamov',
    campaignDay: issuedDay,
    confidence: 'established'
  });
  return { ok: true, commitment: entry };
}

/**
 * Resolve a tracked commitment as 'kept' or 'breached', recording provenance-cited recall and returning 7-axis deltas.
 */
export function resolveCommitment(state, characterId, commitmentId, outcome = 'kept') {
  const mem = getPersistentNpcMemory(state, characterId);
  if (!mem) return { ok: false, reason: 'Principal not found.' };
  const entry = (mem.commitments || []).find(c => c.id === commitmentId);
  if (!entry) return { ok: false, reason: 'Commitment not found.' };
  const resolvedDay = Math.max(1, Math.floor(Number((state.meta?.totalDaysElapsed || 0) + 1)));
  entry.status = outcome === 'breached' ? 'breached' : 'kept';
  entry.resolvedDay = resolvedDay;

  const isKept = entry.status === 'kept';
  recordPrincipalMemory(state, characterId, {
    topic: entry.kind,
    summary: isKept
      ? `Eldar fulfilled pledge (${entry.summary}) on Day ${resolvedDay}.`
      : `Pledge (${entry.summary}) went unfulfilled past Day ${entry.dueDay} (recorded Day ${resolvedDay}).`,
    provenance: 'witnessed',
    visibility: 'private',
    sourceActor: characterId,
    campaignDay: resolvedDay,
    confidence: 'established',
    disputed: !isKept,
    isDisagreement: !isKept
  });

  return {
    ok: true,
    commitment: entry,
    relationshipDeltas: isKept
      ? { trust: 6, respect: 5, loyalty: 4, standing: 3, resentment: -3 }
      : { trust: -12, respect: -10, loyalty: -8, standing: -5, resentment: 14 }
  };
}

/**
 * Return player-safe visible Provenance Memory Ledger for the Character Dossier UI.
 * Strictly hides undiscovered `playerHidden: true` secrets!
 */
export function getVisibleProvenanceLedger(state, characterId) {
  const mem = getPersistentNpcMemory(state, characterId);
  if (!mem) return null;
  const rawFlags = state?.politics?.storyFlags;
  const discoveredFlags = new Set(
    Array.isArray(rawFlags)
      ? rawFlags
      : (rawFlags && typeof rawFlags === 'object' ? Object.keys(rawFlags).filter(k => rawFlags[k]) : [])
  );
  const filterVisible = (list) => (list || []).filter(item => {
    if (!item.playerHidden) return true;
    if (characterId === 'cassian_garamov' && discoveredFlags.has('cassian_veiled_contact_confirmed')) return true;
    if (characterId === 'severic_nhal' && discoveredFlags.has('veiled_court_network_exposed')) return true;
    return false;
  });

  return {
    characterId,
    campaignInstanceId: mem.campaignInstanceId,
    officeStatus: mem.coreIdentity?.officeStatus || 'none',
    establishedSphere: mem.coreIdentity?.establishedSphere || [],
    autobiographical: filterVisible(mem.autobiographicalMemory),
    campaignMemories: filterVisible(mem.relationshipCampaignMemory).slice().reverse(),
    commitments: (mem.commitments || []).slice().reverse(),
    conversationsCount: mem.relationshipContext?.conversationsCount || 0,
    disagreementsCount: mem.relationshipContext?.disagreementsCount || 0
  };
}

const RESTRICTED_TOPIC_PATTERNS = Object.freeze([
  { boundary: 'veiled_court_private_operations', re: /veiled court|severic nhal|shadow broker|clandestine agent|secret operative/i },
  { boundary: 'sealed_dynastic_register_entries', re: /sealed (?:register|ledger|entry|folio)|private dynastic register|serella'?s sealed/i },
  { boundary: 'cassian_hidden_contacts', re: /cassian'?s (?:secret|debt|courier|treason|veiled|compromise)/i },
  { boundary: 'undelivered_distant_military_dispatches', re: /secret dispatch|unarrived courier|aurevannis war plan|steppe secret order|valedorn secret/i }
]);

/**
 * Determine whether Vane Garamov can plausibly know or speak authoritatively on a prompt/fact.
 */
export function evaluateVaneEpistemicAccess(state, queryText = '') {
  const text = String(queryText || '').trim();
  const vaneMem = ensurePersistentNpcMemories(state);

  // Check if Eldar explicitly informed Vane about this specific topic in a prior recorded conversation
  const toldMatch = (vaneMem?.relationshipCampaignMemory || []).find(m =>
    m.provenance === 'told' && text.length >= 6 &&
    m.topic && text.toLowerCase().includes(String(m.topic).replace(/_/g, ' ').toLowerCase())
  );

  for (const rule of RESTRICTED_TOPIC_PATTERNS) {
    if (rule.re.test(text)) {
      if (toldMatch) {
        return {
          allowed: true,
          provenance: 'told',
          boundary: rule.boundary,
          caveat: `Only as you told me on Day ${toldMatch.campaignDay}; I have not witnessed it myself.`
        };
      }
      return {
        allowed: false,
        boundary: rule.boundary,
        reason: `Outside Vane Garamov's accessible knowledge (${rule.boundary.replace(/_/g, ' ')}).`
      };
    }
  }

  // Check Day 1 King Aldric III death epistemic gate before courier arrives at Blackthorne Keep
  if (/aldric|king'?s death|interregnum|crimson[- ]sealed/i.test(text)) {
    const day = (state?.meta?.totalDaysElapsed || 0) + 1;
    const courierArrived = Boolean(
      day >= 3 ||
      (state?.chronicleLog || []).some(e => /crimson|aldric.*confirm|interregnum summons arrived/i.test(String(e?.text || ''))) ||
      (vaneMem?.relationshipCampaignMemory || []).some(m => /aldric|crimson/i.test(String(m.summary || '')))
    );
    if (!courierArrived) {
      return {
        allowed: false,
        boundary: 'undelivered_distant_military_dispatches',
        reason: 'No verified dispatch confirming events in Valedorn has reached Blackthorne Keep yet.'
      };
    }
  }

  return { allowed: true, provenance: 'household_or_public', boundary: null, caveat: null };
}

function normalizeMemoryKey(topic, summary) {
  return `${String(topic || 'general').toLowerCase().replace(/[^a-z0-9_]/g, '_')}:${String(summary || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48)}`;
}

/**
 * Append a durable, provenance-tagged, deduplicated campaign memory for Vane Garamov.
 */
export function recordVaneConversationMemory(state, entry = {}) {
  const vaneMem = ensurePersistentNpcMemories(state);
  if (!vaneMem) return { recorded: false, reason: 'No campaign state.' };

  const campaignDay = Math.max(1, Math.floor(Number(entry.campaignDay ?? ((state.meta?.totalDaysElapsed || 0) + 1))));
  const topic = String(entry.topic || 'household_counsel').toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 48);
  const summary = String(entry.summary || '').trim().slice(0, 220);
  if (!summary) return { recorded: false, reason: 'Empty memory summary.' };

  const dedupeKey = normalizeMemoryKey(topic, summary);
  const duplicate = vaneMem.relationshipCampaignMemory.find(m => m.dedupeKey === dedupeKey && m.campaignDay === campaignDay);
  if (duplicate) {
    return { recorded: false, duplicate: true, memory: duplicate };
  }

  const record = {
    id: `vane_mem_d${campaignDay}_${vaneMem.relationshipCampaignMemory.length + 1}`,
    campaignInstanceId: vaneMem.campaignInstanceId,
    dedupeKey,
    topic,
    summary,
    playerPromptExcerpt: String(entry.playerPromptExcerpt || '').trim().slice(0, 140),
    provenance: ['witnessed', 'told', 'recorded', 'public'].includes(entry.provenance) ? entry.provenance : 'told',
    sourceActor: String(entry.sourceActor || 'eldar_garamov'),
    campaignDay,
    confidence: ['established', 'corroborated', 'unverified', 'disputed'].includes(entry.confidence) ? entry.confidence : 'corroborated',
    disputed: Boolean(entry.disputed)
  };

  vaneMem.relationshipCampaignMemory.push(record);
  if (vaneMem.relationshipCampaignMemory.length > MAX_PERSISTENT_CAMPAIGN_MEMORIES) {
    vaneMem.relationshipCampaignMemory.splice(0, vaneMem.relationshipCampaignMemory.length - MAX_PERSISTENT_CAMPAIGN_MEMORIES);
  }
  vaneMem.relationshipContext.conversationsCount = (vaneMem.relationshipContext.conversationsCount || 0) + 1;
  vaneMem.relationshipContext.lastConversationDay = campaignDay;
  vaneMem.relationshipContext.lastTopic = topic;
  if (entry.isDisagreement) {
    vaneMem.relationshipContext.disagreementsCount = (vaneMem.relationshipContext.disagreementsCount || 0) + 1;
  }

  return { recorded: true, duplicate: false, memory: record };
}

function classifyVaneTopic(playerText) {
  const low = String(playerText || '').toLowerCase();
  if (/compact|maelor|charter|law|custom|frontier|pillar/.test(low)) return 'compact_and_law';
  if (/roderan|father|elira|mother|family|childhood|lesson/.test(low)) return 'family_and_roderan';
  if (/evidence|proof|witness|record|ledger|rumour|rumor|archive/.test(low)) return 'evidence_and_judgment';
  if (/grain|winter|store|famine|tax|silver|treasury|steward/.test(low)) return 'household_stewardship';
  if (/elector|throne|valedorn|crown|succession|war|banner/.test(low)) return 'sovereign_burden';
  if (/remember|earlier|before|last time|promised|spoke|told you/.test(low)) return 'memory_recall';
  return 'measured_counsel';
}

/**
 * Deterministic, authentic, non-repetitive grounded response generator for Vane Garamov.
 * Strictly obeys knowledge boundaries, recalls saved prior interactions, and preserves Eldar's 100/100 canon.
 */
export function generateVaneGroundedResponse(state, playerText = '', opts = {}) {
  const vaneMem = ensurePersistentNpcMemories(state);
  const access = evaluateVaneEpistemicAccess(state, playerText);
  const topic = classifyVaneTopic(playerText);
  const currentDay = Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
  const priorMemories = vaneMem?.relationshipCampaignMemory || [];

  // Search for genuinely saved relevant prior conversation
  const low = String(playerText || '').toLowerCase();
  const recalled = priorMemories
    .slice()
    .reverse()
    .find(m =>
      topic === 'memory_recall' ||
      m.topic === topic ||
      (m.playerPromptExcerpt && low.split(/\W+/).some(w => w.length >= 5 && m.playerPromptExcerpt.toLowerCase().includes(w)))
    );

  let reply = '';
  let innerThought = 'Eldar asks with a sovereign’s clarity; my part is to keep recollection separate from proof.';
  let isDisagreement = false;

  if (!access.allowed) {
    if (access.boundary === 'veiled_court_private_operations' || access.boundary === 'cassian_hidden_contacts') {
      reply = '"I hold no office in your Chancery, Eldar, and no spy-ledger crosses my desk. If you have heard whispers of the Veiled Court or private debts in the Keep, treat them as unverified until a dated seal or witness stands beside them—I cannot confirm what I have never seen."';
    } else if (access.boundary === 'sealed_dynastic_register_entries') {
      reply = '"Serella keeps the sealed folios of the Dynastic Register, not I. Family memory is no substitute for the authenticated book; ask the Keeper if you require what is locked behind her clasp."';
    } else {
      reply = '"No verified rider has laid that dispatch before this household yet. I will not mistake northern rumour for established news until a courier clears Frostgate Outer Hall with a seal we can inspect."';
    }
    innerThought = 'Better to admit the edge of my knowledge plainly than invent certainty where no record exists.';
  } else {
    const recallPrefix = recalled
      ? `I remember what you put before me on Day ${recalled.campaignDay}—"${recalled.summary}". `
      : '';

    switch (topic) {
      case 'compact_and_law':
        reply = `"${recallPrefix}The First Compact was not a favour lent by a distant monarch; it was sealed between House Garamov, the Seven Hearths, and the Crown of Garam with reciprocal duties. Custom tells us how our elders kept the passes, Eldar, but written law tells us what any high court can lawfully bind. Keep those two distinct before you affix your seal."`;
        break;
      case 'family_and_roderan':
        reply = `"${recallPrefix}When you were nine I asked you to separate what kin remember from what a record proves, and at fourteen I asked what strongest fact stood against your own judgment. Roderan carried the practical weight of the watershed in his own way—my memory of my son is a father's recollection, not an archive decree, and I will not dress it up as more than that."`;
        break;
      case 'evidence_and_judgment':
        reply = `"${recallPrefix}State the strongest case against the course you favour, Eldar, and name the single piece of evidence that would alter your decision. Your judgment is sharper than any counsellor's in this hall, yet even the sharpest mind is only as sound as the testimony laid before it."`;
        break;
      case 'household_stewardship': {
        const stores = Math.round(state?.economy?.grainStoresT || 0);
        reply = `"${recallPrefix}The Keep household feels winter before any southern council does—the granary tally stands near ${stores} tonnes, and stores do not grow by proclamation. I hold no seat over the treasury, yet prudence argues for measuring the road carts before promising relief beyond our passes."`;
        if (opts.stanceId === 'black_warrant') {
          isDisagreement = true;
          reply += ' "On timing, I would urge restraint: deterrence preserves a border, but iron alone will not haul barley over snowbound bridges."';
        }
        break;
      }
      case 'sovereign_burden':
        reply = `"${recallPrefix}The High Court confirmed your succession under the Compact; mine is only the counsel of an older kinsman, never a second rule. Whatever weight the Electors or rival crowns press upon you, weigh what binds House Garamov by written oath against what merely flatters urgency."`;
        if (opts.stanceId === 'black_warrant') {
          isDisagreement = true;
          reply += ' "I respect your command without question, yet I disagree with forcing an answer before the witnesses are assembled."';
        }
        break;
      case 'memory_recall':
        if (recalled) {
          reply = `"Yes—on Day ${recalled.campaignDay} you spoke with me concerning ${recalled.topic.replace(/_/g, ' ')}: ${recalled.summary} (${recalled.provenance}, ${recalled.confidence}). Has new evidence arrived since then, or does that assessment still stand?"`;
        } else {
          reply = '"We have not yet set down a formal matter between us in this campaign, Eldar. Speak plainly what is before you, and I will keep account of what you tell me—distinct from what I witness myself."';
        }
        break;
      default:
        reply = `"${recallPrefix}You carry sovereign authority here, Eldar; I carry only memory and patience. Tell me who witnessed this matter, what written charter governs it, and what would prove our first assumption wrong."`;
        break;
    }
  }

  // Record this real conversation into persistent campaign memory (only if substantive)
  const cleanPrompt = String(playerText || '').trim();
  let memoryWrite = null;
  if (cleanPrompt.length >= 4 && !/^(hi|hello|hey|greetings|ok|yes|no)$/i.test(cleanPrompt)) {
    const summaryText = access.allowed
      ? `Eldar consulted Vane on ${topic.replace(/_/g, ' ')}: "${cleanPrompt.slice(0, 100)}"`
      : `Eldar asked Vane about ${access.boundary.replace(/_/g, ' ')}; Vane noted he lacked direct knowledge.`;
    memoryWrite = recordVaneConversationMemory(state, {
      topic,
      summary: summaryText,
      playerPromptExcerpt: cleanPrompt.slice(0, 120),
      provenance: 'told',
      sourceActor: 'eldar_garamov',
      campaignDay: currentDay,
      confidence: access.allowed ? 'corroborated' : 'unverified',
      disputed: isDisagreement,
      isDisagreement
    });
  }

  return {
    reply_text: reply,
    inner_thought: innerThought,
    mode: 'OFFLINE_VANE_GROUNDED',
    epistemicAccess: access,
    topic,
    recalledMemoryId: recalled?.id || null,
    memoryWrite,
    relationship_deltas: {
      trust: access.allowed ? 1 : 0,
      respect: 1,
      standing: 0,
      deterrence: 0,
      loyalty: 0,
      affection: 1,
      resentment: 0
    }
  };
}

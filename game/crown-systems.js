/**
 * Crown Systems — grounded dynastic statecraft and grand strategy.
 *
 * All mechanics mutate authoritative campaign state, use existing economy / Living Realm
 * records, and preserve courier-delayed knowledge. No supernatural effects or hidden
 * instant intelligence are introduced.
 */
import { CANON_CHARACTERS, CANON_SETTLEMENTS, POLITIES } from './canon-data.js';
import { getNpcEpistemicView, getDirectedRelationship, queueEpistemicEvent, recordCorridorDamage, recordPermitChangeCausalImpact } from './living-realm.js';
import { recalculateBudgetProjection } from './economy.js';

const COUNCIL_SEATS = Object.freeze([
  'aliya_jamiyeva',
  'cedric_ravenshield',
  'serella_garamov',
  'odran_voss',
  'cassian_garamov',
  'lucien_veyne'
]);
const MOTION_TYPES = new Set([
  'war_declaration', 'mobilization', 'domain_law', 'compact_amendment',
  'succession', 'treaty_ratification', 'intelligence_authorization',
  'infrastructure_charter', 'doctrine_reform'
]);
const MOTION_SCOPES = new Set(['war_council', 'seven_electors']);
const COMPOSITION_KEYS = Object.freeze(['shieldbearers', 'mountainScouts', 'crossbowmen', 'sappers']);

export const PROVINCIAL_INFRASTRUCTURE_CATALOG = Object.freeze({
  winter_granary: { id: 'winter_granary', label: 'Winter Granary', costSM: 1800, buildDays: 14, slots: 1, effect: 'food' },
  signal_tower: { id: 'signal_tower', label: 'Signal Tower', costSM: 1600, buildDays: 12, slots: 1, effect: 'watch' },
  mountain_spur_road: { id: 'mountain_spur_road', label: 'Mountain Spur Road', costSM: 2100, buildDays: 18, slots: 1, effect: 'trade' },
  foundry_expansion: { id: 'foundry_expansion', label: 'Foundry Expansion', costSM: 2600, buildDays: 21, slots: 1, effect: 'industry' },
  infirmary_annex: { id: 'infirmary_annex', label: 'Infirmary Annex', costSM: 1900, buildDays: 15, slots: 1, effect: 'civic' }
});

export const STATE_DOCTRINES = Object.freeze({
  winter_semaphore_relays: {
    id: 'winter_semaphore_relays',
    label: 'Winter Semaphore Relays',
    costSM: 2400,
    days: 12,
    prerequisites: [],
    summary: 'Improves dispatch preparation and regional watch coordination; courier travel remains 55 km/day.'
  },
  standardized_quartermaster_ledgers: {
    id: 'standardized_quartermaster_ledgers',
    label: 'Standardized Quartermaster Ledgers',
    costSM: 2800,
    days: 14,
    prerequisites: [],
    summary: 'Reduces supply-accounting leakage in the Black Banner procurement and campaign ledger.'
  },
  alpine_pontoon_engineering: {
    id: 'alpine_pontoon_engineering',
    label: 'Alpine Pontoon Engineering',
    costSM: 3200,
    days: 18,
    prerequisites: ['standardized_quartermaster_ledgers'],
    summary: 'Improves recorded bridge-repair throughput and temporary crossing readiness.'
  },
  compact_legal_codification: {
    id: 'compact_legal_codification',
    label: 'Compact Legal Codification',
    costSM: 2600,
    days: 16,
    prerequisites: [],
    summary: 'Improves charter consistency and the evidentiary standing of sealed legal instruments.'
  }
});

export const POLITY_GOVERNMENT_RULES = Object.freeze({
  steppe: {
    government: 'Clan Confederation',
    institution: 'Kurultai',
    campaignConstraint: 'A Great Khan requires recorded clan-assembly consent before a major host is committed.',
    preferredWarfare: 'Seasonal migration, mounted campaigning and pasture security.'
  },
  garam: {
    government: 'Imperial Feudal Crown',
    institution: 'High Fealty Court',
    campaignConstraint: 'Royal levy and oath obligations shape the size and timing of every major host.',
    preferredWarfare: 'Feudal levies, fortified crown roads and layered field armies.'
  },
  avarran: {
    government: 'Elective Noble Crown',
    institution: 'Council of Banner Lords',
    campaignConstraint: 'A major overseas or imperial campaign requires recorded council consent.',
    preferredWarfare: 'Heavy cavalry, noble retinues and negotiated military obligations.'
  },
  ordel: {
    government: 'Riverine Trade Crown',
    institution: 'River Customs Chancery',
    campaignConstraint: 'River campaigns depend on open navigable corridors and customs-controlled crossings.',
    preferredWarfare: 'Barge supply, bridge control and river customs leverage.'
  },
  thornwald: {
    government: 'Marcher Crown',
    institution: 'Northern March Captains',
    campaignConstraint: 'Extended campaigns depend on maintained march garrisons and frontier depots.',
    preferredWarfare: 'Watchtower networks, defensive marches and fortified causeways.'
  },
  skeld: {
    government: 'Maritime League',
    institution: 'Harbour Compacts',
    campaignConstraint: 'Sea-lane control, harbour customs and blockade capacity take precedence over inland sieges.',
    preferredWarfare: 'Harbour closure, convoy interdiction and coastal leverage.'
  },
  ashen: {
    government: 'Imperial Bureaucracy',
    institution: 'Road and Depot Chancery',
    campaignConstraint: 'Long campaigns depend on maintained roads and functioning supply depots.',
    preferredWarfare: 'Road-building, magazines and sustained supply columns.'
  },
  veyrmark: {
    government: 'Chartered Banking Principality',
    institution: 'Neutrality Articles',
    campaignConstraint: 'Neutrality remains binding unless a documented treaty breach or formal revocation is recorded.',
    preferredWarfare: 'Credit, mercenary brokerage, arbitration and neutrality enforcement.'
  },
  garamov_domain: {
    government: 'Sovereign Mountain Compact',
    institution: 'Domain Charter and Seven Electors',
    campaignConstraint: 'The Closed Frontier and 4-of-7 succession threshold remain binding.',
    preferredWarfare: 'Pass defence, depots, winter logistics and chartered mobilization.'
  }
});

function clamp(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
}
function cleanId(value) {
  return typeof value === 'string' ? value.trim().slice(0, 96) : '';
}
function currentDay(state) {
  return Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
}
function currentLocation(state) {
  return state?.logistics?.playerParty?.locationId || state?.logistics?.playerParty?.currentNodeId || 'blackthorne_keep';
}
function deepCopy(value) {
  return JSON.parse(JSON.stringify(value));
}
function electorCharacterId(elector) {
  return cleanId(elector?.characterId || elector?.npcId || elector?.holderId || elector?.id);
}
function isKnownNpc(state, npcId) {
  return Boolean(
    npcId === 'eldar_garamov' ||
    CANON_CHARACTERS.some(character => character.id === npcId) ||
    state?.livingRealm?.npcAgents?.[npcId] ||
    state?.livingRealm?.epistemicKnowledge?.[npcId]
  );
}
function pushBounded(list, value, max = 120) {
  list.unshift(value);
  if (list.length > max) list.length = max;
}
function findMotion(state, motionId) {
  return ensureCrownSystems(state).council.motions.find(m => m.id === motionId) || null;
}
function motionThreshold(motion) {
  return motion.scope === 'seven_electors' ? 4 : Math.floor(motion.voterIds.length / 2) + 1;
}
function canVoterReceiveMotion(state, voterId, eventId) {
  const view = getNpcEpistemicView(state, voterId, currentDay(state));
  return [...(view.knownFacts || []), ...(view.knownRumors || [])].some(item => item.eventId === eventId);
}
function hasQueuedOrDeliveredEvent(state, npcId, eventId) {
  const view = getNpcEpistemicView(state, npcId, currentDay(state));
  if ([...(view.knownFacts || []), ...(view.knownRumors || []), ...(view.knownSecrets || [])].some(item => item.eventId === eventId)) return true;
  return (state.livingRealm?.pendingDispatches || []).some(dispatch =>
    dispatch.npcId === npcId && dispatch.payload?.eventId === eventId
  );
}

export function createInitialCrownSystemsState() {
  return {
    schemaVersion: 1,
    sequence: 0,
    council: { motions: [], favors: [], nextMotionNumber: 1, nextFavorNumber: 1 },
    coalitions: [],
    intelligenceOperations: [],
    domainLaws: {
      frontierTariffPct: 3,
      reservistCallUpPct: 100,
      regencyAuthority: 'compact_bound',
      compactGrainReserve: 'distributed',
      amendmentCount: 0
    },
    houseChronicles: [],
    dynasticRenown: 0,
    physicalAssets: [
      {
        id: 'nightfall',
        name: 'Nightfall — Ancestral Greatsword',
        category: 'heirloom',
        currentLocationId: 'blackthorne_keep',
        custodianId: 'eldar_garamov',
        provenance: 'canon_starting_equipment',
        status: 'held',
        lastVerifiedDay: 1
      },
      {
        id: 'aldric_crimson_letter',
        name: 'King Aldric III’s Crimson-Sealed Letter',
        category: 'state_document',
        currentLocationId: null,
        custodianId: null,
        provenance: 'canon_historical_reference',
        status: 'location_unverified',
        lastVerifiedDay: null
      },
      ...[1, 2, 3].map(copyNumber => ({
        id: `garamov_survey_copy_${copyNumber}`,
        name: `Authenticated Garamov Domain Survey — Copy ${copyNumber}`,
        category: 'survey_document',
        currentLocationId: null,
        custodianId: null,
        provenance: 'canon_authenticated_copy',
        status: 'location_unverified',
        lastVerifiedDay: null
      })),
      {
        id: 'seven_seals_archive_components',
        name: 'Seven Seals of Vhalzareth — Physical Charter Components',
        category: 'legal_evidence',
        componentCount: 7,
        currentLocationId: null,
        custodianId: null,
        provenance: 'canon_named_evidence',
        status: 'locations_unverified',
        lastVerifiedDay: null,
        supernaturalProperties: false
      }
    ],
    wars: [],
    peaceDrafts: [],
    companyLoadouts: {
      c1: { shieldbearers: 60, mountainScouts: 10, crossbowmen: 20, sappers: 10 },
      c2: { shieldbearers: 70, mountainScouts: 0, crossbowmen: 10, sappers: 20 },
      c3: { shieldbearers: 15, mountainScouts: 65, crossbowmen: 15, sappers: 5 },
      c4: { shieldbearers: 15, mountainScouts: 30, crossbowmen: 50, sappers: 5 },
      c5: { shieldbearers: 25, mountainScouts: 15, crossbowmen: 15, sappers: 45 }
    },
    infrastructure: {},
    doctrine: {
      unlocked: [],
      queue: [],
      effects: {
        dispatchPreparationDays: 0,
        supplyAccountingEfficiencyPct: 0,
        bridgeRepairBonusPerDay: 0,
        charterEvidenceStanding: 0
      }
    },
    diplomaticDispatches: [],
    insurgencies: [],
    governmentConditions: {
      steppe: { kurultaiConsent: false, lastAssemblyDay: null },
      avarran: { councilConsent: false, lastAssemblyDay: null },
      skeld: { activeSeaLaneBlockades: 0 },
      ashen: { functioningSupplyRoutes: 0 },
      veyrmark: { neutralityActive: true, documentedBreaches: 0 }
    },
    lastDailyTick: 0
  };
}

export function ensureCrownSystems(state) {
  if (!state || typeof state !== 'object') return createInitialCrownSystemsState();
  if (!state.politics || typeof state.politics !== 'object') state.politics = {};
  const defaults = createInitialCrownSystemsState();
  const existing = state.politics.crownSystems && typeof state.politics.crownSystems === 'object'
    ? state.politics.crownSystems
    : {};
  state.politics.crownSystems = {
    ...defaults,
    ...existing,
    council: { ...defaults.council, ...(existing.council || {}) },
    domainLaws: { ...defaults.domainLaws, ...(existing.domainLaws || {}) },
    doctrine: {
      ...defaults.doctrine,
      ...(existing.doctrine || {}),
      effects: { ...defaults.doctrine.effects, ...(existing.doctrine?.effects || {}) },
      unlocked: Array.isArray(existing.doctrine?.unlocked) ? [...existing.doctrine.unlocked] : [],
      queue: Array.isArray(existing.doctrine?.queue) ? existing.doctrine.queue.map(x => ({ ...x })) : []
    },
    companyLoadouts: { ...defaults.companyLoadouts, ...(existing.companyLoadouts || {}) },
    governmentConditions: {
      ...defaults.governmentConditions,
      ...(existing.governmentConditions || {}),
      steppe: { ...defaults.governmentConditions.steppe, ...(existing.governmentConditions?.steppe || existing.governmentConditions?.eastern_steppe || {}) },
      avarran: { ...defaults.governmentConditions.avarran, ...(existing.governmentConditions?.avarran || {}) },
      skeld: { ...defaults.governmentConditions.skeld, ...(existing.governmentConditions?.skeld || {}) },
      ashen: { ...defaults.governmentConditions.ashen, ...(existing.governmentConditions?.ashen || {}) },
      veyrmark: { ...defaults.governmentConditions.veyrmark, ...(existing.governmentConditions?.veyrmark || {}) }
    },
    councilMigrationsApplied: true
  };
  const cs = state.politics.crownSystems;
  for (const key of ['motions', 'favors']) if (!Array.isArray(cs.council[key])) cs.council[key] = [];
  for (const key of ['coalitions', 'intelligenceOperations', 'houseChronicles', 'physicalAssets', 'wars', 'peaceDrafts', 'diplomaticDispatches', 'insurgencies']) {
    if (!Array.isArray(cs[key])) cs[key] = deepCopy(defaults[key]);
  }
  if (!cs.infrastructure || typeof cs.infrastructure !== 'object') cs.infrastructure = {};
  cs.dynasticRenown = clamp(cs.dynasticRenown || 0, 0, 100);
  return cs;
}

export function createCouncilMotion(state, graph, {
  title,
  type = 'domain_law',
  scope = 'war_council',
  summary = '',
  targetPolityId = null,
  proposedBy = 'eldar_garamov'
} = {}) {
  const cs = ensureCrownSystems(state);
  if (!MOTION_TYPES.has(type)) return { ok: false, message: `Unsupported council motion type: ${type}.` };
  if (!MOTION_SCOPES.has(scope)) return { ok: false, message: 'Choose War Council or Seven Electors as the voting chamber.' };
  const day = currentDay(state);
  if (scope === 'seven_electors' && day < 5) {
    return { ok: false, blockedByEpistemicGate: true, message: 'The Seven Electors cannot open a formal roll call before the Great Gathering summons reach Blackthorne Keep on Day 5.' };
  }
  if (scope === 'war_council' && currentLocation(state) !== 'blackthorne_keep') {
    return { ok: false, message: 'A binding War Council motion must be opened at Blackthorne Keep with the sovereign physically present.' };
  }
  const voterIds = scope === 'seven_electors'
    ? (state.politics.electors || []).map(electorCharacterId).filter(id => isKnownNpc(state, id))
    : COUNCIL_SEATS.filter(id => isKnownNpc(state, id));
  if (scope === 'seven_electors' && voterIds.length !== 7) {
    return { ok: false, message: `The roll call requires all seven authenticated Elector records; only ${voterIds.length} linked living records are available.` };
  }
  if (scope === 'war_council' && voterIds.length < 4) {
    return { ok: false, message: 'The War Council cannot sit without at least four authenticated office-holder records.' };
  }
  const cleanTitle = String(title || '').trim().slice(0, 140);
  if (!cleanTitle) return { ok: false, message: 'A written motion title is required.' };
  const number = cs.council.nextMotionNumber++;
  const id = `council_motion_${currentDay(state)}_${number}`;
  const eventId = `epistemic_${id}`;
  const originNodeId = currentLocation(state);
  queueEpistemicEvent(state, graph, {
    eventId,
    summary: `A sealed charter ballot requests a vote on “${cleanTitle}”. ${String(summary || '').trim().slice(0, 100)}`.trim(),
    originNodeId,
    source: 'Blackthorne Keep — Sealed Council Ballot',
    kind: 'fact',
    confidence: 0.94,
    tags: ['council_motion', type, scope],
    targetNpcIds: voterIds
  });
  if (voterIds.some(id => !hasQueuedOrDeliveredEvent(state, id, eventId))) {
    return { ok: false, message: 'No authenticated courier ballot could be queued for the selected chamber.' };
  }
  const motion = {
    id, number, title: cleanTitle, summary: String(summary || '').trim().slice(0, 320),
    type, scope, targetPolityId: targetPolityId || null, proposedBy,
    proposedDay: day, originNodeId, ballotEventId: eventId,
    voterIds: [...voterIds], votes: [], quorumRequired: scope === 'seven_electors' ? 4 : Math.floor(voterIds.length / 2) + 1,
    status: 'ballots_in_transit', result: null, resolvedDay: null
  };
  pushBounded(cs.council.motions, motion, 60);
  return { ok: true, motion, message: `Sealed motion ${number} entered. Ballots are travelling through the Living Realm courier network; no vote is counted before delivery.` };
}

export function castCouncilVote(state, motionId, voterId, vote, { source = 'recorded_ballot' } = {}) {
  const motion = findMotion(state, motionId);
  const id = cleanId(voterId);
  const choice = vote === true || vote === 'yes' ? 'yes' : vote === false || vote === 'no' ? 'no' : null;
  if (!motion || motion.status === 'passed' || motion.status === 'rejected' || motion.status === 'withdrawn') {
    return { ok: false, message: 'The motion is missing or already resolved.' };
  }
  if (!choice || !motion.voterIds.includes(id)) return { ok: false, message: 'The ballot is invalid or the voter has no seat in this chamber.' };
  if (!canVoterReceiveMotion(state, id, motion.ballotEventId)) return { ok: false, message: 'The voter cannot cast a binding ballot before the sealed motion physically reaches them.' };
  if (motion.votes.some(ballot => ballot.voterId === id)) return { ok: false, message: 'This voter has already cast a binding ballot on the motion.' };
  motion.votes.push({ voterId: id, vote: choice, day: currentDay(state), source });
  motion.status = 'voting';
  resolveCouncilMotion(state, motion);
  return { ok: true, motion, message: `${id} cast a binding ${choice.toUpperCase()} ballot on “${motion.title}”.` };
}

export function purchasePoliticalFavor(state, graph, {
  obligorId,
  favorType = 'council_vote',
  paidSM = 0,
  grainT = 0,
  transitPermitPolityId = null,
  writtenTerms = 'A sealed favor owed to House Garamov.'
} = {}) {
  const cs = ensureCrownSystems(state);
  const id = cleanId(obligorId);
  const isElector = (state.politics.electors || []).some(e => electorCharacterId(e) === id);
  const isCouncilor = COUNCIL_SEATS.includes(id) && isKnownNpc(state, id);
  if (!isElector && !isCouncilor) return { ok: false, message: 'A favor can only be registered against an authenticated Elector or seated War Council officer.' };
  const sm = Math.max(0, Math.round(Number(paidSM) || 0));
  const grain = Math.max(0, Math.round(Number(grainT) || 0));
  const permitId = cleanId(transitPermitPolityId);
  const permitPolity = permitId ? POLITIES.find(p => p.id === permitId && p.id !== 'garamov_domain') : null;
  if (permitId && !permitPolity) return { ok: false, message: 'The transit concession must identify a recognized foreign polity.' };
  if (permitId && (state.politics.domainPermits || []).includes(permitId)) return { ok: false, message: 'That polity already holds an active Domain entry permit; no duplicate concession was recorded.' };
  if (sm === 0 && grain === 0 && !permitId) return { ok: false, message: 'A written favor must carry recorded consideration in Silver Marks, grain or a new lawful transit permit.' };
  if ((state.economy?.treasurySM || 0) < sm || (state.economy?.grainStoresT || 0) < grain) {
    return { ok: false, message: 'The Treasury or granaries cannot cover the stated favor consideration.' };
  }
  state.economy.treasurySM -= sm;
  state.economy.grainStoresT -= grain;
  if (permitId) {
    if (!Array.isArray(state.politics.domainPermits)) state.politics.domainPermits = [];
    state.politics.domainPermits.push(permitId);
    recordPermitChangeCausalImpact(state, graph, permitId, true);
  }
  const n = cs.council.nextFavorNumber++;
  const favor = {
    id: `favor_${currentDay(state)}_${n}`,
    obligorId: id,
    obligeeId: 'eldar_garamov',
    favorType,
    consideration: { paidSM: sm, grainT: grain, transitPermitPolityId: permitId || null },
    writtenTerms: String(writtenTerms || '').trim().slice(0, 240),
    issuedDay: currentDay(state),
    expiresDay: currentDay(state) + 180,
    status: 'owed',
    calledOnMotionId: null
  };
  pushBounded(cs.council.favors, favor, 80);
  return { ok: true, favor, message: `Written favor secured from ${id}; consideration recorded: ${sm.toLocaleString()} SM, ${grain} t grain${permitId ? ` and a Domain entry warrant for ${permitPolity.name}` : ''}.` };
}

export function callPoliticalFavor(state, favorId, motionId) {
  const cs = ensureCrownSystems(state);
  const favor = cs.council.favors.find(f => f.id === favorId);
  const motion = findMotion(state, motionId);
  if (!favor || favor.status !== 'owed' || favor.expiresDay < currentDay(state)) {
    return { ok: false, message: 'The favor is missing, expired, or already called.' };
  }
  if (!motion || !motion.voterIds.includes(favor.obligorId)) {
    return { ok: false, message: 'The obligor has no seat in this motion.' };
  }
  const vote = castCouncilVote(state, motion.id, favor.obligorId, 'yes', { source: 'called_written_favor' });
  if (!vote.ok) return vote;
  favor.status = 'called';
  favor.calledOnMotionId = motion.id;
  favor.calledDay = currentDay(state);
  return { ok: true, favor, motion, message: `The written favor was called; ${favor.obligorId} delivered the promised affirmative ballot.` };
}

export function resolveCouncilMotion(state, motionOrId) {
  const motion = typeof motionOrId === 'string' ? findMotion(state, motionOrId) : motionOrId;
  if (!motion || motion.status === 'passed' || motion.status === 'rejected') return motion;
  const yes = motion.votes.filter(v => v.vote === 'yes').length;
  const no = motion.votes.filter(v => v.vote === 'no').length;
  const threshold = motion.quorumRequired || motionThreshold(motion);
  const day = currentDay(state);
  if (yes >= threshold) {
    motion.status = 'passed';
    motion.result = 'passed';
    motion.resolvedDay = day;
  } else if (no > motion.voterIds.length - threshold || (day >= motion.proposedDay + 14 && motion.votes.length >= threshold)) {
    motion.status = 'rejected';
    motion.result = 'rejected';
    motion.resolvedDay = day;
  }
  return motion;
}

function csDynasticRenown(state) { return clamp(state.politics?.crownSystems?.dynasticRenown || 0, 0, 100); }

function determineNpcVote(state, motion, voterId) {
  if (motion.scope === 'seven_electors') {
    const elector = (state.politics.electors || []).find(e => electorCharacterId(e) === voterId);
    const support = Number(elector?.eldarSupport || 0);
    const leaning = String(elector?.leaning || elector?.backing || '').toLowerCase();
    let threshold = motion.type === 'war_declaration' ? 76 : 58;
    threshold = Math.max(40, threshold - Math.floor(csDynasticRenown(state) / 10));
    if (motion.type === 'grain_reserve' || motion.type === 'domain_law') threshold -= 4;
    if (motion.type === 'succession') threshold = 70;
    return support >= threshold || leaning.includes('eldar');
  }
  const supportByRole = {
    aliya_jamiyeva: ['domain_law', 'compact_amendment', 'infrastructure_charter', 'succession', 'treaty_ratification'],
    cedric_ravenshield: ['war_declaration', 'mobilization', 'infrastructure_charter', 'doctrine_reform'],
    serella_garamov: ['domain_law', 'compact_amendment', 'succession', 'treaty_ratification'],
    odran_voss: ['intelligence_authorization', 'war_declaration', 'compact_amendment'],
    cassian_garamov: ['domain_law', 'treaty_ratification'],
    lucien_veyne: ['compact_amendment', 'treaty_ratification', 'domain_law']
  };
  const favored = supportByRole[voterId] || [];
  if (favored.includes(motion.type)) return true;
  return motion.type === 'mobilization' && voterId === 'aliya_jamiyeva'
    ? Number(state.dynasty?.aliyaBond || 0) >= 75
    : motion.type === 'war_declaration' && voterId === 'serella_garamov'
      ? Number(state.morality?.legality || 0) >= 72
      : false;
}

export function startIntelligenceOperation(state, graph, {
  targetId,
  operationType = 'counter_espionage',
  agentId = 'odran_voss'
} = {}) {
  const cs = ensureCrownSystems(state);
  const target = cleanId(targetId);
  const net = (state.roguery?.spyNetworks || []).find(n => n.targetId === target);
  if (!net || !graph?.getNode?.(target)) return { ok: false, message: 'An intelligence operation requires a known, mapped spy-network station.' };
  if (cs.intelligenceOperations.some(op => op.targetId === target && op.status === 'active')) {
    return { ok: false, message: 'An operation is already active against this station.' };
  }
  const costSM = operationType === 'infiltrate_court' ? 1200 : 800;
  if ((state.economy?.treasurySM || 0) < costSM) return { ok: false, message: `The Chancery requires ${costSM.toLocaleString()} SM to fund this operation.` };
  state.economy.treasurySM -= costSM;
  net.active = true;
  const day = currentDay(state);
  const operation = {
    id: `intel_op_${day}_${cs.intelligenceOperations.length + 1}`,
    targetId: target,
    operationType,
    agentId: cleanId(agentId) || 'odran_voss',
    originNodeId: currentLocation(state),
    costSM,
    startedDay: day,
    durationDays: operationType === 'intercept_couriers' ? 21 : 14,
    status: 'active',
    reportEventId: null,
    completedDay: null,
    deliveredDay: null
  };
  pushBounded(cs.intelligenceOperations, operation, 40);
  return { ok: true, operation, message: `Odran’s operation is active. It requires ${operation.durationDays} days of field work before a report can be sent by courier.` };
}

export function sendDiplomaticDispatch(state, graph, {
  targetPolityId,
  dispatchType = 'non_aggression',
  message = ''
} = {}) {
  const cs = ensureCrownSystems(state);
  const polity = POLITIES.find(p => p.id === targetPolityId);
  if (!polity || !polity.rulerId) return { ok: false, message: 'The dispatch requires a recognized polity and a recorded sovereign recipient.' };
  const knownRecipient = isKnownNpc(state, polity.rulerId);
  if (!knownRecipient) return { ok: false, message: `No authenticated Living Realm recipient record exists for ${polity.name}’s ruler.` };
  const day = currentDay(state);
  const id = `diplomatic_dispatch_${day}_${cs.diplomaticDispatches.length + 1}`;
  const body = String(message || '').trim().slice(0, 240);
  const defaultTerms = {
    non_aggression: 'proposes a time-limited non-aggression pact',
    grain_security: 'proposes a grain-for-security compact',
    neutrality_guarantee: 'requests a guaranteed neutrality pact',
    frontier_patrol: 'proposes joint frontier patrols',
    truce: 'proposes a formal truce'
  };
  if (!defaultTerms[dispatchType]) return { ok: false, message: 'Unsupported diplomatic dispatch type.' };
  const summary = `House Garamov ${defaultTerms[dispatchType]} to ${polity.name}.${body ? ` Terms: ${body}` : ''}`;
  queueEpistemicEvent(state, graph, {
    eventId: id,
    summary,
    originNodeId: currentLocation(state),
    source: 'House Garamov — Sealed Diplomatic Dispatch',
    kind: 'fact',
    confidence: 0.96,
    tags: ['diplomacy', dispatchType, targetPolityId],
    targetNpcIds: [polity.rulerId]
  });
  const recipientView = getNpcEpistemicView(state, polity.rulerId, day);
  const deliveredLocally = [...(recipientView.knownFacts || []), ...(recipientView.knownRumors || [])].some(item => item.eventId === id);
  const courierQueued = (state.livingRealm?.pendingDispatches || []).some(item => item.npcId === polity.rulerId && item.payload?.eventId === id);
  if (!deliveredLocally && !courierQueued) return { ok: false, message: 'The Living Realm could not verify either local delivery or an active physical courier for this dispatch.' };
  const dispatch = {
    id, targetPolityId, recipientId: polity.rulerId, dispatchType, message: body,
    summary, issuedDay: day, status: deliveredLocally ? 'delivered' : 'courier_queued',
    deliveredDay: deliveredLocally ? day : null,
    eventId: id, response: null
  };
  pushBounded(cs.diplomaticDispatches, dispatch, 60);
  return { ok: true, dispatch, message: `Sealed ${dispatchType.replace(/_/g, ' ')} dispatch sent to ${polity.name}; the recipient receives it only when the courier network delivers the record.` };
}

export function setDomainLaw(state, { councilMotionId, lawId, value } = {}) {
  const cs = ensureCrownSystems(state);
  const motion = findMotion(state, councilMotionId);
  if (!motion || motion.status !== 'passed' || !['domain_law', 'compact_amendment'].includes(motion.type)) {
    return { ok: false, message: 'A passed Domain Law or Compact Amendment motion is required before a charter can be changed.' };
  }
  if (lawId === 'frontierTariffPct') {
    const pct = Number(value);
    if (!Number.isFinite(pct) || pct < 2 || pct > 4) return { ok: false, message: 'The Closed-Frontier customs tariff must remain within the canonical 2%–4% range.' };
    cs.domainLaws.frontierTariffPct = Math.round(pct * 10) / 10;
    state.economy.cargoTollPct = cs.domainLaws.frontierTariffPct;
  } else if (lawId === 'reservistCallUpPct') {
    const pct = Number(value);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return { ok: false, message: 'Reservist call-up obligation must be between 0% and 100%.' };
    cs.domainLaws.reservistCallUpPct = Math.round(pct);
    if (state.logistics?.domainForces) {
      const forces = state.logistics.domainForces;
      forces.reservistCallUpObligationPct = cs.domainLaws.reservistCallUpPct;
      forces.reservistCallUpMax = Math.floor(Math.max(0, Number(forces.reservistsMax || 0)) * cs.domainLaws.reservistCallUpPct / 100);
      if (Number(forces.reservistsCalled || 0) > forces.reservistCallUpMax) {
        forces.reservistsCalled = forces.reservistCallUpMax;
        recalculateBudgetProjection(state.economy, state.logistics);
      }
    }
  } else if (lawId === 'regencyAuthority') {
    if (!['compact_bound', 'emergency_charter'].includes(value)) return { ok: false, message: 'Regency authority must remain compact-bound or be granted by a passed emergency charter.' };
    cs.domainLaws.regencyAuthority = value;
  } else if (lawId === 'compactGrainReserve') {
    if (!['distributed', 'centralized'].includes(value)) return { ok: false, message: 'Choose a distributed or centralized Compact grain reserve.' };
    cs.domainLaws.compactGrainReserve = value;
  } else {
    return { ok: false, message: 'Unknown charter provision.' };
  }
  cs.domainLaws.amendmentCount++;
  return { ok: true, message: `Charter provision ${lawId} amended under passed motion ${motion.number}.` };
}

export function recordHouseChronicle(state, {
  eventId, title, detail = '', evidenceRef, category = 'House Chronicle'
} = {}) {
  const cs = ensureCrownSystems(state);
  const id = cleanId(eventId);
  const proof = cleanId(evidenceRef);
  if (!id || !proof) return { ok: false, message: 'A House Chronicle entry requires a unique event and a verifiable evidence reference.' };
  const evidenceExists = Boolean(
    state.meta?.appliedBattleIds?.includes(proof) ||
    (state.politics?.activeTreaties || []).some(treaty => treaty.id === proof) ||
    cs.peaceDrafts.some(draft => draft.id === proof && draft.status === 'sealed') ||
    cs.wars.some(war => war.id === proof || (war.battleResults || []).some(battle => battle.battleId === proof))
  );
  if (!evidenceExists) return { ok: false, message: 'The evidence reference does not match an applied battle, sealed treaty or verified campaign ledger; the Chronicle refuses an unsupported deed.' };
  if (cs.houseChronicles.some(entry => entry.eventId === id)) return { ok: true, duplicate: true, entry: cs.houseChronicles.find(entry => entry.eventId === id) };
  const entry = {
    id: `house_chronicle_${id}`,
    eventId: id,
    title: String(title || 'Recorded House Deed').trim().slice(0, 120),
    detail: String(detail || '').trim().slice(0, 360),
    category,
    evidenceRef: proof,
    verifiedDay: currentDay(state),
    standingAnchor: true
  };
  pushBounded(cs.houseChronicles, entry, 120);
  cs.dynasticRenown = clamp(cs.dynasticRenown + 3, 0, 100);
  return { ok: true, entry, message: `Verified House Chronicle entry recorded: ${entry.title}.` };
}

export function movePhysicalAsset(state, {
  assetId, newCustodianId, evidenceRef = ''
} = {}) {
  const cs = ensureCrownSystems(state);
  const asset = cs.physicalAssets.find(item => item.id === assetId);
  const locationId = currentLocation(state);
  if (!asset) return { ok: false, message: 'Unknown physical asset.' };
  if (!asset.currentLocationId || asset.status === 'location_unverified') return { ok: false, message: 'The asset’s current location is unverified; it cannot be moved or transferred by remote assumption.' };
  if (asset.currentLocationId !== locationId) return { ok: false, message: `The asset is recorded at ${asset.currentLocationId}; Eldar is currently at ${locationId}.` };
  if (!cleanId(newCustodianId)) return { ok: false, message: 'A named custodian is required.' };
  asset.custodianId = cleanId(newCustodianId);
  asset.lastVerifiedDay = currentDay(state);
  asset.status = 'held';
  asset.lastCustodyEvidence = cleanId(evidenceRef) || `custody_transfer_day_${currentDay(state)}`;
  return { ok: true, asset, message: `${asset.name} custody was recorded at ${locationId}; its physical location did not change.` };
}

export function presentPhysicalAsset(state, { assetId, recipientId } = {}) {
  const cs = ensureCrownSystems(state);
  const asset = cs.physicalAssets.find(item => item.id === assetId);
  const locationId = currentLocation(state);
  if (!asset || asset.status === 'location_unverified' || asset.status === 'locations_unverified' || !asset.currentLocationId) {
    return { ok: false, message: 'The original’s custody/location has not been verified; the archive will not treat a rumour as physical evidence.' };
  }
  if (asset.currentLocationId !== locationId) return { ok: false, message: `The original is at ${asset.currentLocationId}, not ${locationId}; no remote presentation is permitted.` };
  const presentation = {
    id: `evidence_presentation_${currentDay(state)}_${cs.physicalAssets.length}_${asset.id}`,
    assetId: asset.id,
    recipientId: cleanId(recipientId),
    locationId,
    day: currentDay(state),
    evidenceWeight: asset.provenance === 'canon_starting_equipment' || asset.provenance === 'canon_authenticated_copy' ? 'authenticated_physical_record' : 'provenance_requires_review',
    charterStandingModifier: Math.max(0, Number(cs.doctrine.effects.charterEvidenceStanding || 0))
  };
  if (!Array.isArray(cs.evidencePresentations)) cs.evidencePresentations = [];
  pushBounded(cs.evidencePresentations, presentation, 50);
  return { ok: true, presentation, message: `Physical item presented at ${locationId}; its custody and provenance were added to the evidentiary ledger.` };
}

function marketPrice(economy, commodityId) {
  const value = Number(economy?.prices?.[commodityId]);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function setCompanyLoadout(state, { companyId, composition } = {}) {
  const cs = ensureCrownSystems(state);
  const company = (state.logistics?.blackBanner?.companies || []).find(c => c.id === companyId);
  if (!company) return { ok: false, message: 'Unknown Black Banner field company.' };
  const next = {};
  for (const key of COMPOSITION_KEYS) {
    const value = Number(composition?.[key]);
    if (!Number.isFinite(value) || value < 0 || value > 100) return { ok: false, message: `Invalid ${key} allocation.` };
    next[key] = Math.round(value);
  }
  if (COMPOSITION_KEYS.reduce((sum, key) => sum + next[key], 0) !== 100) {
    return { ok: false, message: 'Company composition must total exactly 100% across the four equipment roles.' };
  }
  const strength = Math.max(0, Number(company.sworn || company.strength || 0));
  const iron = marketPrice(state.economy, 'smelted_steel') ?? marketPrice(state.economy, 'iron_ore');
  const timber = marketPrice(state.economy, 'timber');
  const leather = marketPrice(state.economy, 'leather') ?? marketPrice(state.economy, 'hides');
  const fodder = marketPrice(state.economy, 'fodder');
  const rations = marketPrice(state.economy, 'grain');
  if ([iron, timber, leather, fodder, rations].some(p => p === null)) return { ok: false, message: 'The market ledger lacks a current iron, timber, leather, fodder or grain/rations price; no fictitious procurement charge was made.' };
  const scale = strength / 160;
  const materialUnits = {
    iron: Math.ceil(scale * (next.shieldbearers * 0.42 + next.crossbowmen * 0.18 + next.sappers * 0.55)),
    timber: Math.ceil(scale * (next.crossbowmen * 0.24 + next.sappers * 0.48)),
    leather: Math.ceil(scale * (next.shieldbearers * 0.16 + next.mountainScouts * 0.34)),
    fodder: Math.ceil(scale * (next.mountainScouts * 0.38 + next.crossbowmen * 0.05)),
    rations: Math.ceil(scale * (strength * 0.10))
  };
  const rawProcurementSM = Math.ceil(materialUnits.iron * iron + materialUnits.timber * timber + materialUnits.leather * leather + materialUnits.fodder * fodder + materialUnits.rations * rations);
  const accountingEfficiency = clamp(cs.doctrine.effects.supplyAccountingEfficiencyPct || 0, 0, 15);
  const procurementSM = Math.ceil(rawProcurementSM * (1 - accountingEfficiency / 100));
  if ((state.economy?.treasurySM || 0) < procurementSM) return { ok: false, message: `Insufficient Treasury for the current market-priced company loadout (${procurementSM.toLocaleString()} SM required).` };
  state.economy.treasurySM -= procurementSM;
  cs.companyLoadouts[companyId] = next;
  company.composition = { ...next };
  company.lastLoadoutDay = currentDay(state);
  company.procurementSM = procurementSM;
  company.procurementMaterials = materialUnits;
  return { ok: true, composition: next, procurementSM, materialUnits, message: `${company.name} loadout issued at current market prices for ${procurementSM.toLocaleString()} SM.` };
}

export function computeCompanyLoadoutModifiers(state) {
  const cs = ensureCrownSystems(state);
  const companies = state.logistics?.blackBanner?.companies || [];
  const totalStrength = companies.reduce((sum, c) => sum + Math.max(0, Number(c.strength || 0)), 0) || 1;
  const weighted = { shieldbearers: 0, mountainScouts: 0, crossbowmen: 0, sappers: 0 };
  for (const company of companies) {
    const loadout = cs.companyLoadouts[company.id] || company.composition;
    if (!loadout) continue;
    for (const key of COMPOSITION_KEYS) weighted[key] += (Number(loadout[key] || 0) / 100) * Math.max(0, Number(company.strength || 0)) / totalStrength;
  }
  return {
    compositionPct: Object.fromEntries(COMPOSITION_KEYS.map(key => [key, Math.round(weighted[key] * 10000) / 100])),
    shieldWallDefensePct: Math.round(weighted.shieldbearers * 18 * 100) / 100,
    mountainScoutingPct: Math.round(weighted.mountainScouts * 16 * 100) / 100,
    rangedSupportPct: Math.round(weighted.crossbowmen * 20 * 100) / 100,
    engineeringSupportPct: Math.round(weighted.sappers * 22 * 100) / 100
  };
}

export function queueProvincialInfrastructure(state, {
  locationId, buildingId
} = {}) {
  const cs = ensureCrownSystems(state);
  const locId = cleanId(locationId);
  const building = PROVINCIAL_INFRASTRUCTURE_CATALOG[buildingId];
  if (!building) return { ok: false, message: 'Unknown provincial infrastructure project.' };
  if (!CANON_SETTLEMENTS.some(s => s.id === locId) && !state.worldExpansion?.generatedLocations?.some(s => s.id === locId)) {
    return { ok: false, message: 'Construction must target a surveyed strategic location.' };
  }
  if (currentLocation(state) !== locId) return { ok: false, message: 'A provincial works charter must be issued by the sovereign or steward physically present at the selected site.' };
  if (!cs.infrastructure[locId]) cs.infrastructure[locId] = { completed: [], queue: [], slots: 3 };
  const site = cs.infrastructure[locId];
  if (site.completed.some(x => x.buildingId === buildingId) || site.queue.some(x => x.buildingId === buildingId)) {
    return { ok: false, message: 'This site already has that completed or active project.' };
  }
  if (site.completed.length + site.queue.length >= site.slots) return { ok: false, message: 'All three provincial infrastructure slots are occupied.' };
  if ((state.economy?.treasurySM || 0) < building.costSM) return { ok: false, message: `The Treasury requires ${building.costSM.toLocaleString()} SM for this work.` };
  state.economy.treasurySM -= building.costSM;
  site.queue.push({
    id: `provincial_work_${currentDay(state)}_${locId}_${buildingId}`,
    buildingId,
    locationId: locId,
    startedDay: currentDay(state),
    daysRemaining: building.buildDays,
    totalDays: building.buildDays,
    costSM: building.costSM,
    status: 'building'
  });
  return { ok: true, project: site.queue[site.queue.length - 1], message: `${building.label} construction began at ${locId} (${building.buildDays} days).` };
}

export function researchStateDoctrine(state, { doctrineId } = {}) {
  const cs = ensureCrownSystems(state);
  const doctrine = STATE_DOCTRINES[doctrineId];
  if (!doctrine) return { ok: false, message: 'Unknown state doctrine.' };
  if (cs.doctrine.unlocked.includes(doctrineId) || cs.doctrine.queue.some(q => q.doctrineId === doctrineId)) {
    return { ok: false, message: 'This doctrine is already researched or under study.' };
  }
  if (doctrine.prerequisites.some(id => !cs.doctrine.unlocked.includes(id))) {
    return { ok: false, message: `Prerequisite missing: ${doctrine.prerequisites.filter(id => !cs.doctrine.unlocked.includes(id)).join(', ')}.` };
  }
  if ((state.economy?.treasurySM || 0) < doctrine.costSM) return { ok: false, message: `The Chancery requires ${doctrine.costSM.toLocaleString()} SM to fund this institutional reform.` };
  state.economy.treasurySM -= doctrine.costSM;
  cs.doctrine.queue.push({
    doctrineId, startedDay: currentDay(state), daysRemaining: doctrine.days,
    totalDays: doctrine.days, costSM: doctrine.costSM
  });
  return { ok: true, message: `${doctrine.label} entered the research and ratification queue (${doctrine.days} days).` };
}

function routeTouchesPolity(route, polityId, graph = null) {
  if (route.polityId === polityId || route.ownerPolityId === polityId) return true;
  return (route.nodes || []).some(nodeId => graph?.getNode?.(nodeId)?.polityId === polityId);
}

function deriveGovernmentConditions(state, graph = null) {
  const cs = ensureCrownSystems(state);
  const routes = state.livingRealm?.tradeRoutes || [];
  cs.governmentConditions.skeld.activeSeaLaneBlockades = routes.filter(r =>
    (r.tier === 'sea' || r.type === 'sea') && r.status === 'blockaded' && routeTouchesPolity(r, 'skeld', graph)
  ).length;
  cs.governmentConditions.ashen.functioningSupplyRoutes = routes.filter(r =>
    r.status === 'open' && (r.currentFlowRatio ?? 1) >= 0.7 && routeTouchesPolity(r, 'ashen', graph)
  ).length;
  const neutralityPacts = (state.livingRealm?.diplomaticPacts || []).filter(p =>
    p.status === 'active' && (p.type === 'non_aggression' || p.type === 'neutrality')
  );
  cs.governmentConditions.veyrmark.neutralityActive = neutralityPacts.some(p => p.polityId === 'veyrmark' || p.targetPolityId === 'veyrmark')
    || Number(cs.governmentConditions.veyrmark.documentedBreaches || 0) === 0;
}

export function evaluateGovernmentConstraint(state, polityId, actionType, options = {}) {
  const rules = POLITY_GOVERNMENT_RULES[polityId];
  if (!rules) return { allowed: true, reason: null };
  const cs = ensureCrownSystems(state);
  const functioningAshenRoutes = (state.livingRealm?.tradeRoutes || []).filter(route =>
    route.status === 'open' && (route.currentFlowRatio ?? 1) >= 0.7 && routeTouchesPolity(route, 'ashen', options.graph)
  ).length;
  if (polityId === 'steppe' && actionType === 'major_campaign' && !cs.governmentConditions.steppe.kurultaiConsent) {
    return { allowed: false, reason: 'The Kurultai has not recorded clan consent for a major seasonal campaign.' };
  }
  if (polityId === 'skeld' && actionType === 'inland_siege' && !options.hasCoastalSupply) {
    return { allowed: false, reason: 'Skeld’s maritime league doctrine requires sea-lane supply or a harbour objective before an inland siege.' };
  }
  if (polityId === 'ashen' && actionType === 'extended_campaign' && functioningAshenRoutes < 2) {
    return { allowed: false, reason: 'The Ashen bureaucracy lacks two functioning supply corridors for an extended campaign.' };
  }
  if (polityId === 'avarran' && actionType === 'major_campaign' && cs.governmentConditions.avarran.councilConsent !== true) {
    return { allowed: false, reason: 'A major Avarran campaign requires an authenticated Council of Banner Lords consent record.' };
  }
  if (polityId === 'ordel' && actionType === 'river_campaign' && !(state.livingRealm?.tradeRoutes || []).some(route => (route.tier === 'river' || route.type === 'river') && route.status === 'open' && routeTouchesPolity(route, 'ordel', options.graph))) {
    return { allowed: false, reason: 'The Ordel River Customs Chancery has no open surveyed river supply corridor.' };
  }
  const thornwaldGarrisons = Object.entries(state.livingRealm?.settlementStates || {}).filter(([locationId, site]) =>
    (site.ownerPolityId || graphPolityAt(options.graph, locationId, site.polityId)) === 'thornwald' && Number(site.garrisonReadiness || 0) >= 60
  ).length;
  if (polityId === 'thornwald' && actionType === 'extended_campaign' && thornwaldGarrisons < 2) {
    return { allowed: false, reason: 'Thornwald cannot sustain an extended march without two recorded regional garrisons.' };
  }
  if (polityId === 'veyrmark' && actionType === 'declare_war' && cs.governmentConditions.veyrmark.neutralityActive) {
    return { allowed: false, reason: 'Veyrmark’s chartered neutrality remains in force; a documented breach or formal revocation is required.' };
  }
  return { allowed: true, reason: null };
}

function graphPolityAt(graph, locationId, fallback = null) { return graph?.getNode?.(locationId)?.polityId || fallback; }

export function recordAvarranCouncilDecision(state, { consented, assemblyRecord } = {}) {
  const cs = ensureCrownSystems(state);
  if (typeof consented !== 'boolean' || !String(assemblyRecord || '').trim()) return { ok: false, message: 'A Council of Banner Lords decision requires authenticated minutes and an explicit consent result.' };
  cs.governmentConditions.avarran.councilConsent = consented;
  cs.governmentConditions.avarran.lastAssemblyDay = currentDay(state);
  cs.governmentConditions.avarran.lastAssemblyRecord = String(assemblyRecord).trim().slice(0, 240);
  return { ok: true, message: `Avarran Council of Banner Lords decision recorded: ${consented ? 'consent granted' : 'campaign withheld'}.` };
}

export function recordKurultaiDecision(state, { consented, assemblyRecord } = {}) {
  const cs = ensureCrownSystems(state);
  if (typeof consented !== 'boolean' || !String(assemblyRecord || '').trim()) {
    return { ok: false, message: 'A Kurultai decision requires a recorded assembly minute and an explicit consent result.' };
  }
  cs.governmentConditions.steppe.kurultaiConsent = consented;
  cs.governmentConditions.steppe.lastAssemblyDay = currentDay(state);
  cs.governmentConditions.steppe.lastAssemblyRecord = String(assemblyRecord).trim().slice(0, 240);
  return { ok: true, message: `Kurultai assembly decision recorded: ${consented ? 'consent granted' : 'campaign withheld'}.` };
}

export function calculateWarScore(state, graph, warId) {
  const cs = ensureCrownSystems(state);
  const war = cs.wars.find(w => w.id === warId);
  if (!war) return { ok: false, score: 0, components: {}, message: 'Unknown campaign ledger.' };
  const battles = war.battleResults || [];
  const victories = battles.filter(b => b.winnerPolityId === war.attackerPolityId).length;
  const defeats = battles.filter(b => b.winnerPolityId === war.defenderPolityId).length;
  const siegeRecords = Object.entries(state.logistics?.activeSieges || {})
    .filter(([locationId, siege]) => {
      const node = graph?.getNode?.(locationId);
      return siege && siege.active !== false &&
        (siege.polityId === war.defenderPolityId || node?.polityId === war.defenderPolityId);
    });
  let siegeScore = 0;
  let heldFortifications = 0;
  for (const [locationId, siege] of siegeRecords) {
    const progress = clamp(Math.max(
      Number(siege.progressPct ?? siege.progress ?? siege.siegeProgressPct ?? 0),
      100 - Number(siege.wallIntegrityPct ?? 100),
      Number(siege.timberSiegeWorksPct || 0)
    ), 0, 100);
    siegeScore += Math.round(progress * 0.18);
    if (progress >= 75) heldFortifications++;
    const loc = state.livingRealm?.settlementStates?.[locationId];
    if (loc?.underSiege) siegeScore += 2;
  }
  const blockadedRoutes = (state.livingRealm?.tradeRoutes || []).filter(route => {
    if (route.status !== 'blockaded') return false;
    return (route.nodes || []).some(nodeId => graph?.getNode?.(nodeId)?.polityId === war.defenderPolityId);
  }).length;
  const occupiedLocations = Object.entries(state.livingRealm?.settlementStates || {})
    .filter(([, site]) => site?.occupationPolityId === war.attackerPolityId && site?.ownerPolityId === war.defenderPolityId)
    .map(([locationId]) => locationId);
  war.occupiedLocations = [...new Set([...(war.occupiedLocations || []), ...occupiedLocations])];
  const capturedDepots = occupiedLocations.length;
  const components = {
    verifiedBattles: victories * 12 - defeats * 8,
    siegeProgress: siegeScore,
    occupiedDepots: capturedDepots * 10,
    blockadedRoutes: blockadedRoutes * 8,
    heldFortifications
  };
  const raw = components.verifiedBattles + components.siegeProgress + components.occupiedDepots + components.blockadedRoutes;
  const score = clamp(Math.round(raw), 0, 100);
  war.lastWarScore = score;
  war.scoreComponents = components;
  war.scoreDay = currentDay(state);
  return { ok: true, score, components, message: `Verified leverage: ${score}/100 (battles ${components.verifiedBattles}, siege works ${siegeScore}, depots ${capturedDepots}, blockaded routes ${blockadedRoutes}).` };
}

export function declareCampaign(state, graph, {
  targetPolityId, councilMotionId, casusBelli = 'defence_of_charter'
} = {}) {
  const cs = ensureCrownSystems(state);
  const target = POLITIES.find(p => p.id === targetPolityId);
  const motion = findMotion(state, councilMotionId);
  if (!target || targetPolityId === 'garamov_domain') return { ok: false, message: 'Select a foreign polity as the campaign target.' };
  if (!motion || motion.status !== 'passed' || motion.type !== 'war_declaration') return { ok: false, message: 'A passed binding War Council or Seven Elector war-declaration motion is required.' };
  const actionByGovernment = {
    steppe: 'major_campaign', avarran: 'major_campaign', ashen: 'extended_campaign',
    thornwald: 'extended_campaign', ordel: 'river_campaign', skeld: 'inland_siege',
    veyrmark: 'declare_war'
  };
  const hasCoastalSupply = (state.livingRealm?.tradeRoutes || []).some(route =>
    route.status === 'open' && (route.tier === 'sea' || route.type === 'sea') && routeTouchesPolity(route, targetPolityId, graph)
  );
  const governmentCheck = evaluateGovernmentConstraint(
    state, targetPolityId, actionByGovernment[targetPolityId] || 'declare_war', { hasCoastalSupply, graph }
  );
  if (!governmentCheck.allowed) return { ok: false, message: governmentCheck.reason };
  const current = cs.wars.find(w => w.defenderPolityId === targetPolityId && w.status === 'active');
  if (current) return { ok: false, message: 'An active campaign ledger already exists against this polity.' };
  const priorTruce = cs.wars.find(w => w.defenderPolityId === targetPolityId && w.status === 'peace_signed' && Number(w.truceUntilDay || 0) >= currentDay(state));
  if (priorTruce) return { ok: false, message: `A sealed truce remains binding through Day ${priorTruce.truceUntilDay}.` };
  const war = {
    id: `campaign_${currentDay(state)}_${targetPolityId}_${cs.wars.length + 1}`,
    attackerPolityId: 'garamov_domain',
    defenderPolityId: targetPolityId,
    casusBelli: String(casusBelli || 'defence_of_charter').slice(0, 120),
    declaredDay: currentDay(state),
    councilMotionId,
    status: 'active',
    battleResults: [],
    occupiedLocations: [],
    hostageExchanges: [],
    lastWarScore: 0,
    scoreComponents: {}
  };
  pushBounded(cs.wars, war, 20);
  return { ok: true, war, message: `Campaign ledger opened against ${target.name} under passed motion ${motion.number}; leverage will be calculated only from recorded battle, siege, depot and blockade evidence.` };
}

export function recordCampaignBattleResult(state, {
  warId, battleId, winnerPolityId, locationId, evidenceRef
} = {}) {
  const cs = ensureCrownSystems(state);
  const war = cs.wars.find(w => w.id === warId && w.status === 'active');
  if (!war) return { ok: false, message: 'No active campaign matches this battle result.' };
  const id = cleanId(battleId);
  const proof = cleanId(evidenceRef);
  if (!id || !proof || proof !== id || !Array.isArray(state.meta?.appliedBattleIds) || !state.meta.appliedBattleIds.includes(id) || ![war.attackerPolityId, war.defenderPolityId].includes(winnerPolityId)) {
    return { ok: false, message: 'A battle result requires a unique ID already recorded by the tactical aftermath engine, a valid belligerent, and the matching evidence reference.' };
  }
  if (war.battleResults.some(b => b.battleId === id)) return { ok: false, message: 'This battle is already recorded in the campaign ledger.' };
  war.battleResults.push({ battleId: id, winnerPolityId, locationId: cleanId(locationId), evidenceRef: proof, day: currentDay(state) });
  return { ok: true, message: 'Verified battle result added to the campaign ledger.' };
}

function peaceDemandCost(state, graph, war, demand) {
  if (!demand || typeof demand !== 'object') return { ok: false, reason: 'Malformed peace demand.' };
  if (demand.type === 'reparations') {
    const amount = Math.max(0, Math.round(Number(demand.amountSM || 0)));
    if (amount <= 0 || amount > 20000) return { ok: false, reason: 'Reparations must be between 1 and 20,000 SM.' };
    const reserve = Number(state.politics?.factionPostures?.[war.defenderPolityId]?.treasuryReserve || 0);
    if (reserve < amount) return { ok: false, reason: `The opposing treasury has only ${Math.round(reserve).toLocaleString()} SM recorded.` };
    return { ok: true, cost: Math.max(1, Math.ceil(amount / 500)), normalized: { type: 'reparations', amountSM: amount } };
  }
  if (demand.type === 'cede_location') {
    const locationId = cleanId(demand.locationId);
    if (!locationId || locationId === 'widows_notch') return { ok: false, reason: 'The condemned Widow’s Notch cannot be ceded, opened or used as a war objective.' };
    const node = graph?.getNode?.(locationId);
    const siege = state.logistics?.activeSieges?.[locationId];
    const progress = clamp(siege?.progressPct ?? siege?.progress ?? siege?.siegeProgressPct ?? 0, 0, 100);
    const settlement = state.livingRealm?.settlementStates?.[locationId];
    const physicallyOccupied = settlement?.occupationPolityId === war.attackerPolityId;
    if (!node || node.polityId !== war.defenderPolityId || progress < 75 || !physicallyOccupied) {
      return { ok: false, reason: 'Territorial cession requires a surveyed opposing holding, a siege with 75% recorded progress, and an existing physical occupation record for the attacking polity.' };
    }
    return { ok: true, cost: 35, normalized: { type: 'cede_location', locationId } };
  }
  if (demand.type === 'military_access') {
    const routeId = cleanId(demand.routeId);
    const route = (state.livingRealm?.tradeRoutes || []).find(r => r.id === routeId);
    if (!route || route.status !== 'open' || !(route.nodes || []).length || route.nodes.includes('widows_notch')) return { ok: false, reason: 'Military access must name an existing open surveyed corridor and cannot include Widow’s Notch.' };
    return { ok: true, cost: 15, normalized: { type: 'military_access', routeId } };
  }
  if (demand.type === 'hostage_exchange') {
    const personId = cleanId(demand.personId);
    const exists = Boolean(state.livingRealm?.characterLives?.[personId] || state.livingRealm?.npcAgents?.[personId]);
    if (!exists) return { ok: false, reason: 'A hostage exchange must name a recorded living person; no invented persons are accepted.' };
    return { ok: true, cost: 15, normalized: { type: 'hostage_exchange', personId } };
  }
  if (demand.type === 'claim_recognition') {
    const claimantId = cleanId(demand.claimantId);
    if (!claimantId || !(state.livingRealm?.characterLives?.[claimantId] || state.livingRealm?.npcAgents?.[claimantId])) return { ok: false, reason: 'Claim recognition requires an authenticated living claimant record.' };
    return { ok: true, cost: 22, normalized: { type: 'claim_recognition', claimantId } };
  }
  if (demand.type === 'truce') {
    const days = Math.round(clamp(demand.days || 30, 7, 180));
    return { ok: true, cost: 6, normalized: { type: 'truce', days } };
  }
  return { ok: false, reason: `Unsupported peace demand: ${demand.type || 'unknown'}.` };
}

export function draftPeaceTreaty(state, graph, { warId, demands = [] } = {}) {
  const cs = ensureCrownSystems(state);
  const war = cs.wars.find(w => w.id === warId && w.status === 'active');
  if (!war) return { ok: false, message: 'No active campaign matches the peace draft.' };
  if (!Array.isArray(demands) || demands.length === 0) return { ok: false, message: 'Select at least one concrete peace demand.' };
  const score = calculateWarScore(state, graph, warId);
  const normalized = [];
  let points = 0;
  for (const demand of demands) {
    const checked = peaceDemandCost(state, graph, war, demand);
    if (!checked.ok) return { ok: false, message: checked.reason };
    points += checked.cost;
    normalized.push(checked.normalized);
  }
  if (points > score.score) return { ok: false, message: `The selected demands cost ${points} leverage; only ${score.score} verified War Score is available.`, score: score.score, required: points };
  const draft = {
    id: `peace_draft_${currentDay(state)}_${cs.peaceDrafts.length + 1}`,
    warId, targetPolityId: war.defenderPolityId, demands: normalized,
    leverageCost: points, warScoreAtDraft: score.score, draftedDay: currentDay(state), status: 'pending_ratification'
  };
  pushBounded(cs.peaceDrafts, draft, 30);
  return { ok: true, draft, message: `Peace draft prepared: ${points} of ${score.score} verified leverage committed to ${normalized.length} enforceable term(s).` };
}

export function sealPeaceTreaty(state, graph, { draftId } = {}) {
  const cs = ensureCrownSystems(state);
  const draft = cs.peaceDrafts.find(d => d.id === draftId && d.status === 'pending_ratification');
  if (!draft) return { ok: false, message: 'No pending peace draft matches this instrument.' };
  const war = cs.wars.find(w => w.id === draft.warId && w.status === 'active');
  if (!war) return { ok: false, message: 'The underlying campaign is no longer active.' };
  const refreshed = calculateWarScore(state, graph, war.id);
  if (refreshed.score < draft.leverageCost) return { ok: false, message: 'War Score fell below the amount committed in this draft; renegotiate the terms.' };
  for (const demand of draft.demands) {
    if (demand.type === 'reparations') {
      const posture = state.politics?.factionPostures?.[war.defenderPolityId];
      if (!posture || Number(posture.treasuryReserve || 0) < demand.amountSM) return { ok: false, message: 'The opposing treasury can no longer meet the reparations amount.' };
    }
    if (demand.type === 'military_access') {
      const route = (state.livingRealm?.tradeRoutes || []).find(item => item.id === demand.routeId);
      if (!route || route.status !== 'open' || !(route.nodes || []).length || route.nodes.includes('widows_notch')) return { ok: false, message: 'Military-access route is no longer open and surveyed; renegotiate the treaty term.' };
    }
    if (demand.type === 'cede_location') {
      const siege = state.logistics?.activeSieges?.[demand.locationId];
      const progress = clamp(Math.max(Number(siege?.progressPct ?? siege?.progress ?? siege?.siegeProgressPct ?? 0), 100 - Number(siege?.wallIntegrityPct ?? 100), Number(siege?.timberSiegeWorksPct || 0)), 0, 100);
      const site = state.livingRealm?.settlementStates?.[demand.locationId];
      if (progress < 75 || graph?.getNode?.(demand.locationId)?.polityId !== war.defenderPolityId || site?.occupationPolityId !== war.attackerPolityId) return { ok: false, message: 'Territorial cession lost its required siege or physical occupation evidence; renegotiate the demand.' };
    }
  }
  for (const demand of draft.demands) {
    if (demand.type === 'reparations') {
      state.politics.factionPostures[war.defenderPolityId].treasuryReserve -= demand.amountSM;
      state.economy.treasurySM = (state.economy.treasurySM || 0) + demand.amountSM;
    } else if (demand.type === 'cede_location') {
      const site = state.livingRealm?.settlementStates?.[demand.locationId];
      if (site) {
        site.ownerPolityId = war.attackerPolityId;
        site.polityId = war.attackerPolityId;
        site.underOccupation = false;
        site.occupationPolityId = null;
        site.lastTerritorialTransferDay = currentDay(state);
        site.lastTerritorialTransferTreatyId = draft.id;
        if (!war.occupiedLocations.includes(demand.locationId)) war.occupiedLocations.push(demand.locationId);
      }
      const transferredNode = graph?.getNode?.(demand.locationId);
      if (transferredNode) {
        transferredNode.polityId = war.attackerPolityId;
        transferredNode.ownerPolityId = war.attackerPolityId;
      }
      const generatedLocation = state.worldExpansion?.generatedLocations?.find(location => location.id === demand.locationId);
      if (generatedLocation) {
        generatedLocation.polityId = war.attackerPolityId;
        generatedLocation.ownerPolityId = war.attackerPolityId;
      }
    } else if (demand.type === 'military_access') {
      const route = (state.livingRealm?.tradeRoutes || []).find(item => item.id === demand.routeId);
      if (!route) return { ok: false, message: 'Military-access route record disappeared before ratification.' };
      war.treatyRights = Array.isArray(war.treatyRights) ? war.treatyRights : [];
      war.treatyRights.push({ type: 'military_access', routeId: demand.routeId, grantedDay: currentDay(state), treatyId: draft.id });
      route.militaryAccessPolities = Array.isArray(route.militaryAccessPolities) ? route.militaryAccessPolities : [];
      if (!route.militaryAccessPolities.includes(war.attackerPolityId)) route.militaryAccessPolities.push(war.attackerPolityId);
      route.militaryAccessTreatyId = draft.id;
    } else if (demand.type === 'hostage_exchange') {
      war.hostageExchanges.push({ personId: demand.personId, recordedDay: currentDay(state), status: 'awaiting_physical_exchange' });
    } else if (demand.type === 'claim_recognition') {
      state.politics.claimRecognitions = Array.isArray(state.politics.claimRecognitions) ? state.politics.claimRecognitions : [];
      state.politics.claimRecognitions.push({ claimantId: demand.claimantId, recognizedBy: war.defenderPolityId, day: currentDay(state), treatyId: draft.id });
    } else if (demand.type === 'truce') {
      war.truceUntilDay = currentDay(state) + demand.days;
    }
  }
  draft.status = 'sealed';
  draft.sealedDay = currentDay(state);
  war.status = 'peace_signed';
  war.peaceTreatyId = draft.id;
  const treaty = {
    id: draft.id,
    targetPolityId: war.defenderPolityId,
    status: 'active',
    signedDay: currentDay(state),
    source: 'campaign_peace_engine',
    clauses: deepCopy(draft.demands),
    leverageSpent: draft.leverageCost
  };
  if (!Array.isArray(state.politics.activeTreaties)) state.politics.activeTreaties = [];
  state.politics.activeTreaties.push(treaty);
  recordHouseChronicle(state, {
    eventId: draft.id,
    title: 'Treaty of Campaign Peace Ratified',
    detail: `A formal peace instrument settled the campaign against ${war.defenderPolityId} with ${draft.demands.length} recorded term(s).`,
    evidenceRef: draft.id,
    category: 'Treaty and Charter'
  });
  return { ok: true, treaty, message: `Peace instrument sealed with ${draft.demands.length} enforceable clause(s); the campaign ledger is closed.` };
}

export function suppressInsurgency(state, { locationId, method = 'warden_patrol' } = {}) {
  const cs = ensureCrownSystems(state);
  const cell = cs.insurgencies.find(item => item.locationId === locationId && item.status === 'active');
  const settlement = state.livingRealm?.settlementStates?.[locationId];
  if (!cell || !settlement) return { ok: false, message: 'No active insurgent cell is recorded at this settlement.' };
  const costSM = method === 'grain_pacification' ? 300 : Math.max(250, Math.round(cell.estimatedStrength * 0.12));
  if ((state.economy?.treasurySM || 0) < costSM) return { ok: false, message: `Pacification requires ${costSM.toLocaleString()} SM.` };
  if (method === 'grain_pacification') {
    const grainT = Math.min(100, Math.max(0, Number(state.economy.grainStoresT || 0) - 100));
    if (grainT < 40) return { ok: false, message: 'At least 40 t of releasable grain is required; the 100 t reserve floor is protected.' };
    state.economy.grainStoresT -= grainT;
    settlement.foodBalanceT = Math.max(0, Number(settlement.foodBalanceT || 0) + grainT);
    settlement.scarcityLevel = clamp((settlement.scarcityLevel || 0) - 18, 0, 100);
  } else if (method !== 'warden_patrol') {
    return { ok: false, message: 'Choose a real Warden patrol or grain pacification operation.' };
  }
  state.economy.treasurySM -= costSM;
  settlement.unrest = clamp((settlement.unrest || 0) - (method === 'grain_pacification' ? 16 : 9), 0, 100);
  settlement.garrisonReadiness = clamp((settlement.garrisonReadiness || 0) + (method === 'warden_patrol' ? 4 : 1), 0, 100);
  cell.status = 'contained';
  cell.containedDay = currentDay(state);
  cell.suppressionMethod = method;
  cell.lastDocumentedEffect = { unrest: settlement.unrest, scarcityLevel: settlement.scarcityLevel, costSM };
  return { ok: true, message: `The ${method.replace(/_/g, ' ')} operation contained the cell at ${settlement.name}; treasury, grain and local unrest were updated.` };
}

export function distributeEmergencyGrain(state, { locationId, tonnes = 40 } = {}) {
  const settlement = state.livingRealm?.settlementStates?.[locationId];
  if (!settlement) return { ok: false, message: 'Unknown surveyed settlement.' };
  const qty = Math.max(10, Math.min(200, Math.round(Number(tonnes) || 0)));
  if ((state.economy?.grainStoresT || 0) - qty < 100) return { ok: false, message: 'The relief order would breach the protected 100 t Domain reserve floor.' };
  state.economy.grainStoresT -= qty;
  settlement.foodBalanceT = Math.max(0, Number(settlement.foodBalanceT || 0) + qty);
  settlement.scarcityLevel = clamp((settlement.scarcityLevel || 0) - Math.max(2, Math.round(qty / 8)), 0, 100);
  settlement.unrest = clamp((settlement.unrest || 0) - Math.max(2, Math.round(qty / 10)), 0, 100);
  return { ok: true, tonnes: qty, message: `Delivered ${qty} t of recorded Domain grain to ${settlement.name}; regional food balance, scarcity and unrest were recalculated.` };
}

function dailyTickCoalitions(state, graph, events) {
  const cs = ensureCrownSystems(state);
  const day = currentDay(state);
  const settlements = Object.values(state.livingRealm?.settlementStates || {});
  for (const settlement of settlements) {
    const unrest = clamp(settlement.unrest || 0, 0, 100);
    if (unrest < 48) continue;
    let coalition = cs.coalitions.find(c => c.locationId === settlement.id && c.status !== 'resolved');
    if (!coalition) {
      coalition = {
        id: `coalition_${settlement.id}`,
        locationId: settlement.id,
        polityId: settlement.ownerPolityId,
        name: settlement.ownerPolityId === 'valedorn' ? 'People’s Rising' : settlement.ownerPolityId === 'marcher' ? 'Marcher League' : `Local Charter Coalition — ${settlement.name}`,
        knownLeaderId: settlement.ownerPolityId === 'valedorn' ? 'veyra_sorn' : null,
        grievance: unrest >= 68 ? 'tax_and_grain' : 'local_grievance',
        firstRecordedDay: day,
        unrestMeter: unrest,
        recruitmentEstimate: 0,
        ultimatumEventId: null,
        status: 'organizing',
        lastSabotageDay: null
      };
      pushBounded(cs.coalitions, coalition, 120);
    }
    coalition.unrestMeter = unrest;
    const localAgents = Object.values(state.livingRealm?.npcAgents || {}).filter(agent =>
      agent.locationId === settlement.id && agent.id !== 'eldar_garamov'
    );
    const relationshipReadings = localAgents.map(agent => {
      const edge = getDirectedRelationship(state, agent.id, 'eldar_garamov') || {};
      const memory = state.npcMemories?.[agent.id] || {};
      const axes = [
        100 - Number(edge.trust ?? 50),
        100 - Number(edge.loyalty ?? 50),
        100 - Number(edge.affection ?? 50),
        100 - Number(edge.respect ?? 50),
        Number(edge.rivalry ?? 50),
        Number(memory.resentment ?? edge.rivalry ?? 50),
        100 - Number(memory.deterrence ?? 50)
      ];
      const rawGrievance = axes.reduce((sum, value) => sum + value, 0) / axes.length;
      return {
        npcId: agent.id,
        grievancePressure: clamp(rawGrievance * (1 - clamp(edge.fear ?? 0, 0, 100) / 180), 0, 100)
      };
    });
    const averageRelationshipGrievance = relationshipReadings.length
      ? relationshipReadings.reduce((sum, item) => sum + item.grievancePressure, 0) / relationshipReadings.length
      : 50;
    coalition.relationshipGrievance = Math.round(averageRelationshipGrievance);
    coalition.recruitingNpcIds = relationshipReadings
      .filter(item => item.grievancePressure >= 52)
      .map(item => item.npcId);
    coalition.recruitmentEstimate = Math.round(
      Math.max(0, Number(settlement.manpowerPool || 0)) * (unrest / 100) * 0.18 *
      (0.75 + averageRelationshipGrievance / 200)
    );
    if (averageRelationshipGrievance >= 62) coalition.grievance = 'relationship_and_tax_and_grain';
    if (unrest >= 72 && !coalition.ultimatumEventId) {
      const eventId = `ultimatum_${coalition.id}_d${day}`;
      const recipients = ['eldar_garamov'].filter(id => isKnownNpc(state, id));
      queueEpistemicEvent(state, graph, {
        eventId,
        summary: `${coalition.name} at ${settlement.name} has assembled a formal ultimatum over ${coalition.grievance.replace(/_/g, ' ')}. Estimated local recruitment pool: ${coalition.recruitmentEstimate}; terms await physical delivery and parley.`,
        originNodeId: settlement.id,
        source: `${settlement.name} — Regional Courier`,
        kind: 'fact',
        confidence: 0.9,
        tags: ['coalition_ultimatum', settlement.ownerPolityId],
        targetNpcIds: recipients
      });
      if (recipients.length && hasQueuedOrDeliveredEvent(state, 'eldar_garamov', eventId)) {
        coalition.ultimatumEventId = eventId;
        coalition.status = 'ultimatum_in_transit';
        coalition.ultimatumIssuedDay = day;
        events.push(`${coalition.name} issued an ultimatum at ${settlement.name}; a courier has been dispatched.`);
      }
    }
    if (coalition.ultimatumEventId) {
      const delivered = getNpcEpistemicView(state, 'eldar_garamov', day).knownFacts.some(item => item.eventId === coalition.ultimatumEventId);
      if (delivered && coalition.status === 'ultimatum_in_transit') {
        coalition.status = 'ultimatum_delivered';
        coalition.deliveredDay = day;
        events.push(`${coalition.name} ultimatum reached Blackthorne Keep through the courier network.`);
      }
    }
    let cell = cs.insurgencies.find(item => item.locationId === settlement.id && item.status === 'active');
    if (unrest >= 68 && !cell) {
      cell = {
        id: `insurgency_${settlement.id}_d${day}`,
        locationId: settlement.id,
        polityId: settlement.ownerPolityId,
        estimatedStrength: coalition.recruitmentEstimate,
        status: 'active',
        formedDay: day,
        sabotageCount: 0,
        lastSabotageDay: null
      };
      pushBounded(cs.insurgencies, cell, 120);
      events.push(`An insurgent cell organized at ${settlement.name}; its estimated strength derives from the local manpower pool and unrest.`);
    }
    if (cell && unrest >= 84 && (!cell.lastSabotageDay || day - cell.lastSabotageDay >= 14)) {
      const node = graph?.getNode?.(settlement.id);
      if (node) {
        recordCorridorDamage(state, graph, settlement.id, 12, `Documented insurgent sabotage near ${settlement.name}`);
        cell.sabotageCount++;
        cell.lastSabotageDay = day;
        events.push(`Insurgent saboteurs damaged a surveyed corridor near ${settlement.name}; repair and trade systems now carry the damage record.`);
      }
    }
  }
}

function dailyTickWorksAndDoctrine(state, events) {
  const cs = ensureCrownSystems(state);
  const day = currentDay(state);
  for (const [locationId, site] of Object.entries(cs.infrastructure)) {
    const remaining = [];
    for (const project of site.queue || []) {
      project.daysRemaining = Math.max(0, Number(project.daysRemaining || 0) - 1);
      if (project.daysRemaining > 0) { remaining.push(project); continue; }
      const definition = PROVINCIAL_INFRASTRUCTURE_CATALOG[project.buildingId];
      if (definition) {
        site.completed.push({ buildingId: project.buildingId, completedDay: day, costSM: project.costSM });
        const settlement = state.livingRealm?.settlementStates?.[locationId];
        if (settlement) {
          if (definition.effect === 'food') {
            settlement.foodBufferCapacityT = Math.max(0, Number(settlement.foodBufferCapacityT || 0) + 180);
          } else if (definition.effect === 'watch') {
            settlement.garrisonReadiness = clamp((settlement.garrisonReadiness || 0) + 8, 0, 100);
          } else if (definition.effect === 'trade') {
            settlement.tradeIntegrity = clamp((settlement.tradeIntegrity || 0) + 12, 0, 100);
          } else if (definition.effect === 'industry') {
            settlement.commercialActivity = clamp((settlement.commercialActivity || 0) + 10, 0, 150);
          } else if (definition.effect === 'civic') {
            settlement.unrest = clamp((settlement.unrest || 0) - 6, 0, 100);
          }
        }
        events.push(`${definition.label} completed at ${locationId}; the settlement ledger now reflects its verified effect.`);
      }
    }
    site.queue = remaining;
  }
  const queue = [];
  for (const project of cs.doctrine.queue || []) {
    project.daysRemaining = Math.max(0, Number(project.daysRemaining || 0) - 1);
    if (project.daysRemaining > 0) { queue.push(project); continue; }
    if (!cs.doctrine.unlocked.includes(project.doctrineId)) cs.doctrine.unlocked.push(project.doctrineId);
    const id = project.doctrineId;
    if (id === 'winter_semaphore_relays') cs.doctrine.effects.dispatchPreparationDays = 1;
    if (id === 'standardized_quartermaster_ledgers') cs.doctrine.effects.supplyAccountingEfficiencyPct = 4;
    if (id === 'alpine_pontoon_engineering') cs.doctrine.effects.bridgeRepairBonusPerDay = 1;
    if (id === 'compact_legal_codification') cs.doctrine.effects.charterEvidenceStanding = 3;
    if (id === 'alpine_pontoon_engineering') {
      for (const damage of Object.values(state.livingRealm?.corridorDamage || {})) {
        damage.repairPerDay = Math.max(2, Number(damage.repairPerDay || 2)) + 1;
      }
    }
    events.push(`State doctrine ratified: ${STATE_DOCTRINES[id]?.label || id}.`);
  }
  cs.doctrine.queue = queue;
}

function dailyTickIntelligence(state, graph, events) {
  const cs = ensureCrownSystems(state);
  const day = currentDay(state);
  for (const operation of cs.intelligenceOperations) {
    if (operation.status === 'active' && day - operation.startedDay >= operation.durationDays) {
      const network = (state.roguery?.spyNetworks || []).find(n => n.targetId === operation.targetId);
      const flagged = (state.intelligence?.anomalies || []).filter(a => a.targetId === operation.targetId || a.locationId === operation.targetId).length;
      const report = network
        ? `Odran Voss’s ${operation.operationType.replace(/_/g, ' ')} at ${operation.targetId} completed after ${operation.durationDays} days. Recorded network strength: ${network.strength}; related flagged anomalies: ${flagged}. This report contains only the records currently held by the Chancery.`
        : `Odran Voss’s operation at ${operation.targetId} ended without a surviving network record; no finding is asserted.`;
      const eventId = `intel_report_${operation.id}`;
      const queued = queueEpistemicEvent(state, graph, {
        eventId,
        summary: report,
        originNodeId: operation.targetId,
        source: 'Odran Voss — Sealed Intelligence Report',
        kind: 'fact',
        confidence: 0.94,
        tags: ['intelligence_operation', operation.operationType],
        targetNpcIds: ['eldar_garamov'].filter(id => isKnownNpc(state, id))
      });
      operation.reportEventId = eventId;
      operation.completedDay = day;
      operation.status = queued > 0 ? 'report_in_transit' : 'report_local';
      events.push(`Intelligence operation at ${operation.targetId} completed; the report entered the courier-delayed knowledge ledger.`);
    }
    if (operation.status === 'report_in_transit' || operation.status === 'report_local') {
      const delivered = getNpcEpistemicView(state, 'eldar_garamov', day).knownFacts.some(item => item.eventId === operation.reportEventId);
      if (delivered) {
        operation.status = 'delivered';
        operation.deliveredDay = day;
        events.push(`Odran Voss’s intelligence report from ${operation.targetId} reached Eldar.`);
      }
    }
  }
  for (const dispatch of cs.diplomaticDispatches) {
    if (dispatch.status !== 'courier_queued') continue;
    const delivered = getNpcEpistemicView(state, dispatch.recipientId, day).knownFacts.some(item => item.eventId === dispatch.eventId);
    if (delivered) {
      dispatch.status = 'delivered';
      dispatch.deliveredDay = day;
      events.push(`Diplomatic dispatch ${dispatch.id} reached its named recipient through the courier network.`);
    }
  }
}

export function tickCrownSystemsDaily(state, graph) {
  const cs = ensureCrownSystems(state);
  const day = currentDay(state);
  if (cs.lastDailyTick === day) return [];
  cs.lastDailyTick = day;
  const events = [];

  for (const motion of cs.council.motions) {
    if (motion.status === 'passed' || motion.status === 'rejected' || motion.status === 'withdrawn') continue;
    for (const voterId of motion.voterIds) {
      if (motion.votes.some(vote => vote.voterId === voterId)) continue;
      if (!canVoterReceiveMotion(state, voterId, motion.ballotEventId)) continue;
      castCouncilVote(state, motion.id, voterId, determineNpcVote(state, motion, voterId) ? 'yes' : 'no', { source: 'delivered_autonomous_ballot' });
    }
    const previousStatus = motion.status;
    resolveCouncilMotion(state, motion);
    if (motion.status !== previousStatus && (motion.status === 'passed' || motion.status === 'rejected')) {
      events.push(`Council motion “${motion.title}” was ${motion.status} after ${motion.votes.length}/${motion.voterIds.length} delivered ballots.`);
    }
  }

  dailyTickIntelligence(state, graph, events);
  dailyTickCoalitions(state, graph, events);
  dailyTickWorksAndDoctrine(state, events);
  deriveGovernmentConditions(state, graph);

  for (const coalition of cs.coalitions) {
    if (coalition.status === 'ultimatum_delivered' && day - Number(coalition.deliveredDay || day) >= 7) {
      coalition.status = 'awaiting_sovereign_response';
    }
  }
  return events;
}

export function crownSystemsSummary(state, graph = null) {
  const cs = ensureCrownSystems(state);
  const activeWars = cs.wars.filter(w => w.status === 'active').map(w => ({
    ...w,
    warScore: calculateWarScore(state, graph, w.id).score
  }));
  return {
    openMotions: cs.council.motions.filter(m => !['passed', 'rejected', 'withdrawn'].includes(m.status)),
    favorCount: cs.council.favors.filter(f => f.status === 'owed').length,
    activeCoalitions: cs.coalitions.filter(c => !['resolved'].includes(c.status)),
    activeIntelligence: cs.intelligenceOperations.filter(op => !['delivered', 'abandoned'].includes(op.status)),
    activeWars,
    activeInsurgencies: cs.insurgencies.filter(cell => cell.status === 'active'),
    infrastructureProjects: Object.values(cs.infrastructure).flatMap(site => site.queue || []),
    doctrineQueue: cs.doctrine.queue,
    unlockedDoctrines: cs.doctrine.unlocked,
    latestChronicles: cs.houseChronicles.slice(0, 8),
    dynasticRenown: cs.dynasticRenown,
    physicalAssets: cs.physicalAssets,
    domainLaws: cs.domainLaws,
    governmentRules: POLITY_GOVERNMENT_RULES
  };
}

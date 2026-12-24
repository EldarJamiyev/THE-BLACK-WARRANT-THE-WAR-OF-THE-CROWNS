import { recordDarianTrainingSession } from './blackthorne-academy.js';
/**
 * Module 3 & Stage 1: Discrete Atomic Tick Simulation Core & Immutable Command Queue
 * Visual rendering (60 FPS) is strictly decoupled from simulation logic.
 * Every player action pushes an immutable Command Object resolved cleanly on tick boundaries.
 * Supports:
 *   - Hourly Pulse (24 ticks/day, 4 six-hour watches)
 *   - Daily Midnight Pulse (00:00)
 *   - Weekly Pulse
 *   - Monthly & Yearly Pulses
 */

import { CANON_ANCHORS, CANON_SETTLEMENTS, SEVEN_ELECTORS, POLITIES, CANON_CHARACTERS, resolveLocationId } from './canon-data.js';
import { GAZETTEER_LOCATIONS } from './world-gazetteer.js';
import { createInitialPersistentNpcMemories, ensurePersistentNpcMemories } from './persistent-npc-memory.js';
import { createInitialMonolithCommandState, ensureMonolithCommandState, applyMonolithCommandOrder, tickMonolithCommandDaily } from './monolith-command.js';
import { sealBilateralTreaty, tickActiveTreatiesDaily, breachTreaty } from './treaty-engine.js';
import { createInitialTimelapseState, ensureTimelapseState, recordTimelapseKeyframe } from './timelapse.js';
import { createInitialDeepReachState, ensureDeepReachState, tickDeepReachDaily, applyDeepReachOrder, validateDeepReachState } from './deep-reach.js';
import { createInitialGaramovDomainOperations, ensureGaramovDomainOperations, applyGaramovDomainOperationDelta } from './garamov-domain-operations.js';
import { applySovereignElectorDelta } from './sovereign-elector-ledger.js';
import { recordEldarDecision } from './eldar-decision-ledger.js';
import { ensureWarCouncilState, summonVassalCommander, issueMilitaryDirective, tickWarCouncilDaily } from './war-council-engine.js';
import { recordBattleReplay, ensureBattleReplays } from './battle-replay.js';
import { CHRONICLE_BOOK_META, CHRONICLE_SURVEY_SECTORS, HISTORICAL_MILESTONES_CODEX } from './chronicle-book.js';
import { createSeededRng } from './world-scale-manifest.js';
import { ProvinceGraph, PARTY_MARCH_PROFILES } from './province-graph.js';
import {
  createInitialWorldExpansionState,
  normalizeEdgeKey,
  tickRegionalGeographyDaily
} from './world-expansion.js';
import { createInitialBlackfrostState, ensureBlackfrostState, tickBlackfrostDaily, applyBlackfrostOrder, applyBlackfrostStoryAction, getBlackfrostMarchMultiplier, validateBlackfrostState } from './blackfrost-system.js';
import {
  resolveFriendlyDepots,
  MARCH_RATES_KM_DAY,
  createInitialLogisticsState,
  orderBlackBannerMuster,
  computeMarchSpeedKmDay,
  tickLogisticsHourly,
  tickLogisticsDaily,
  switchOutfit,
  repairEquipment,
  buyIronRepairStock,
  applyTacticalAftermath,
  reconcileBlackBannerCompanies
} from './logistics.js';
import {
  createInitialEconomyState,
  recalculateBudgetProjection,
  tickEconomyWeekly,
  queueBuilding,
  orderGrainImport,
  executeEmergencyGrainOrder,
  previewTradeConvoy,
  tickEconomyDaily,
  tickEconomyMonthly,
  reconcileTreasuryAndDebt,
  applyTreasuryDelta
} from './economy.js';
import {
  createInitialAutonomousParties,
  tickPartiesHourly,
  tickDailyFactionAI,
  tickUtilityAIWeekly,
  interceptCourierParty
} from './ai-director.js';
import {
  createInitialMartialRegisterState,
  ensureMartialRegisterState,
  createInitialMartialRegisterCourierParties,
  MARTIAL_REGISTER_DOCUMENT_ID
} from './martial-register.js';
import {
  createInitialDynastyState,
  ROSE_GARDEN_SCENES,
  conductMaritalScene,
  draftMarriageContract,
  hostRoyalWeddingEvent,
  setMunicipalOrdinance,
  tickStandingRegencyDaily,
  reviewAliyaRegencyDecision,
  recordTwoHearthsStateNecessity,
  recordTwoHearthsConsent,
  registerTwoHearthsArticles,
  ratifyTwoHearthsMarriageContract,
  recordTwoHearthsChurchRecognition,
  solemnizeTwoHearthsMarriage
} from './dynasty-romance.js';
import { MASTERY_MATRIX_1000, computeActiveSkillModifiers } from './skill-matrix.js';
import {
  createInitialAcademyState,
  ensureAcademyState,
  enrollAcademyCandidate,
  setAcademyCandidateTraining,
  tickAcademyWeekly,
  reviewAcademyConduct,
  examineAcademyCandidate,
  swearAcademyOath,
  inductAcademyGraduate
} from './blackthorne-academy.js';
import { normalizeBattleAftermathResult } from './tactical-battle.js';
import {
  DILEMMA_EVENTS,
  pickNextTriggeredDilemma,
  resolveDynamicDilemmaEvent,
  hasRequiredStoryFlag,
  formatChoiceEffectsPreview
} from './events-deck.js';
import {
  createInitialCampaignEventState,
  ensureCampaignEventState,
  pickNextCampaignDilemma,
  recordCampaignDilemmaResolution,
  tickCampaignWorldEvents,
  CAMPAIGN_WORLD_EVENT_LIMIT
} from './campaign-event-engine.js';
import {
  SAVE_SCHEMA_VERSION,
  createInitialLivingRealmState,
  applySeasonEnvironmentPass,
  runProductionEconomyPass,
  runLivingRealmDailyPasses,
  recordBattleCausalImpact,
  recordPermitChangeCausalImpact,
  recordSiegeCausalImpact,
  recordTerritorialCausalEvent,
  recordDirectedRelationshipDelta,
  recordPersonalConsequence,
  respondToDiplomaticPact,
  breachDiplomaticPact,
  migrateSaveStateToV4,
  validateSimulationInvariants,
  computeDailyStateChecksum,
  computeAuthoritativeStateFingerprint,
  updateIntelligenceSightings,
  resolveIntelligenceAnomaly,
  createInitialCassianInquiryState,
  createInitialVeyraGrainCrisisState,
  ensureCassianInquiryState,
  ensureVeyraGrainCrisisState,
  addCassianEvidencePiece,
  evaluateCassianEvidence,
  confrontCassian,
  judgeCassian,
  evaluateVeyraGrainDistress,
  resolveVeyraGrainResponse
} from './living-realm.js';
import { executePlayerGovernanceAction } from './governed-continent.js';
import { compactSnapshotObject, expandSnapshotObject } from './save-compactor.js';
import { captureAuthoredEventOutcome } from './authored-event-consequences.js';
import { applyWarCampaignStageAction, recordWarCampaignBattle } from './war-campaigns.js';
import {
  ensureTerritorialState,
  selectTerritorialStatus,
  declarePolityWar,
  validateSiegePreconditions,
  initiateOverlandSiege,
  establishMilitaryOccupation,
  liberateOrRecaptureHolding,
  evaluatePeaceSettlement,
  ratifyPeaceSettlement,
  recordWarBattleOutcome,
  tickWarsTrucesAndOccupationDaily,
  applyPolitySuccessionOrVassalage,
  computeTerritorialFiscalImpact,
  bumpTerritorialRevision,
  adjustOccupationGarrison,
  callAllyToWar,
  arePolitiesAtWar,
  getLiveGarrisonStrength,
  getDomainPerimeterNodeIds,
  registerChanceryClaim,
  suppressRebellionAtHolding,
  updateVassalCharter
} from './territorial-engine.js';
import { tickDesirePathDaily } from './l5-settlement-renderer.js';

export const WATCH_NAMES = ['Nightwatch', 'Dawn Watch', 'Midday Watch', 'Dusk Watch'];

export const DIRTY_CLOCK     = 1 << 0;
export const DIRTY_ECONOMY   = 1 << 1;
export const DIRTY_LOGISTICS = 1 << 2;
export const DIRTY_POLITICS  = 1 << 3;
export const DIRTY_DYNASTY   = 1 << 4;
export const DIRTY_NPC       = 1 << 5;
export const DIRTY_CHRONICLE = 1 << 6;
export const DIRTY_ALERTS    = 1 << 7;
export const DIRTY_MAP       = 1 << 8;
export const DIRTY_SELECTION = 1 << 9;
export const DIRTY_ALL       = 0x3ff;

const COMMAND_DIRTY_MASK = Object.freeze({
  SET_TAX_RATE: DIRTY_ECONOMY,
  BLACKFROST_ORDER: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_ALERTS | DIRTY_CHRONICLE | DIRTY_MAP,
  MONOLITH_ORDER: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_ALERTS | DIRTY_CHRONICLE,
  IMPORT_GRAIN: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_CHRONICLE,
  DISPATCH_TRADE_CONVOY: DIRTY_ECONOMY | DIRTY_MAP | DIRTY_POLITICS | DIRTY_CHRONICLE,
  QUEUE_BUILDING: DIRTY_ECONOMY | DIRTY_CHRONICLE,
  BUY_IRON_STOCK: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_CHRONICLE,
  REPAIR_EQUIPMENT: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_CHRONICLE,
  SWITCH_OUTFIT: DIRTY_LOGISTICS,
  MUSTER_BANNER: DIRTY_LOGISTICS | DIRTY_ALERTS | DIRTY_CHRONICLE,
  ENROLL_ACADEMY_CANDIDATE: DIRTY_LOGISTICS | DIRTY_ECONOMY | DIRTY_CHRONICLE,
  SET_ACADEMY_TRAINING: DIRTY_LOGISTICS | DIRTY_ECONOMY | DIRTY_CHRONICLE,
  REVIEW_ACADEMY_CONDUCT: DIRTY_LOGISTICS | DIRTY_CHRONICLE,
  EXAMINE_ACADEMY_CANDIDATE: DIRTY_LOGISTICS | DIRTY_ECONOMY | DIRTY_CHRONICLE,
  SWEAR_ACADEMY_OATH: DIRTY_LOGISTICS | DIRTY_CHRONICLE,
  INDUCT_ACADEMY_GRADUATE: DIRTY_LOGISTICS | DIRTY_CHRONICLE | DIRTY_ALERTS,
  CALL_RESERVISTS: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_CHRONICLE,
  MARCH_TO: DIRTY_LOGISTICS | DIRTY_MAP | DIRTY_SELECTION,
  TOGGLE_DELEGATION: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_DYNASTY,
  ISSUE_DIPLOMATIC_PERMIT: DIRTY_POLITICS | DIRTY_MAP | DIRTY_CHRONICLE,
  REVOKE_DIPLOMATIC_PERMIT: DIRTY_POLITICS | DIRTY_MAP | DIRTY_CHRONICLE,
  TOGGLE_DOMAIN_PERMIT: DIRTY_POLITICS | DIRTY_MAP | DIRTY_CHRONICLE,
  COURT_ELECTOR: DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  RESOLVE_HIGH_COURT: DIRTY_POLITICS | DIRTY_ECONOMY | DIRTY_CHRONICLE,
  RESPOND_TO_PACT: DIRTY_POLITICS | DIRTY_CHRONICLE | DIRTY_ALERTS,
  BREACH_PACT: DIRTY_POLITICS | DIRTY_CHRONICLE | DIRTY_ALERTS,
  START_SIEGE: DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_MAP | DIRTY_ALERTS,
  ASSIGN_SIEGE_ENGINEER: DIRTY_LOGISTICS | DIRTY_CHRONICLE | DIRTY_MAP,
  ASSAULT_SIEGE: DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_MAP | DIRTY_ALERTS,
  LIFT_SIEGE: DIRTY_LOGISTICS | DIRTY_MAP | DIRTY_ALERTS,
  RESOLVE_DILEMMA: DIRTY_ALL,
  CONFRONT_CASSIAN: DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  JUDGE_CASSIAN: DIRTY_POLITICS | DIRTY_NPC | DIRTY_DYNASTY | DIRTY_CHRONICLE,
  ADD_CASSIAN_EVIDENCE: DIRTY_POLITICS | DIRTY_CHRONICLE,
  REVIEW_REGENCY_DECISION: DIRTY_DYNASTY | DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  RESOLVE_VEYRA_CRISIS: DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  COMMISSION_CHANCERY_INQUIRY: DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  GOVERN_SETTLEMENT_ACTION: DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE | DIRTY_MAP,
  SIEGE_OPERATION: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_CHRONICLE | DIRTY_MAP,
  DISPATCH_SCOUT_RECON: DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_CHRONICLE | DIRTY_MAP,
  PLANT_FALSE_INTELLIGENCE: DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  ADJUDICATE_CAPTIVES: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  INTERDICT_SUPPLY_CORRIDOR: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_CHRONICLE | DIRTY_MAP,
  CROSS_REFERENCE_EVIDENCE: DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE,
  DECLARE_WAR: DIRTY_ALL,
  PROPOSE_PEACE: DIRTY_ALL,
  SEAL_PEACE_TREATY: DIRTY_ALL,
  LIBERATE_HOLDING: DIRTY_ALL,
  APPLY_SUCCESSION: DIRTY_POLITICS | DIRTY_NPC | DIRTY_CHRONICLE | DIRTY_MAP,
  CALL_ALLY_TO_WAR: DIRTY_POLITICS | DIRTY_MAP | DIRTY_CHRONICLE,
  ADJUST_OCCUPATION_GARRISON: DIRTY_LOGISTICS | DIRTY_MAP | DIRTY_ECONOMY,
  APPOINT_STEWARD: DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_CHRONICLE | DIRTY_MAP,
  SUMMON_VASSAL_COMMANDER: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_CHRONICLE,
  ISSUE_MILITARY_DIRECTIVE: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_CHRONICLE,
  DEEP_REACH_ORDER: DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_NPC | DIRTY_CHRONICLE
});

export const CAMPAIGN_ENDINGS = Object.freeze([
  {
    id: 'crown_recognition',
    title: 'The Black Warrant Ascendant (4+ of 7 Electors)',
    tier: 'Sovereign Ending I',
    epilogue: 'Four of the Seven Electors affixed their counter-seals at Lion Square. Eldar Garamov claims High Throne Recognition without yielding a single pillar of the 18,240 km² Garamov Compact.'
  },
  {
    id: 'northern_bastion',
    title: 'Unbroken Shield of Night\'s Crown',
    tier: 'Sovereign Ending II',
    epilogue: 'Through ninety winter watches, the 565.0 km frontier held unbroken against snow, scarcity, and foreign columns. Blackthorne Keep remains sovereign beyond every crown war.'
  },
  {
    id: 'shadow_reckoning',
    title: 'The Blood-Ledger Unmasked',
    tier: 'Sovereign Ending III',
    epilogue: 'Master Odran Voss and Eldar\'s High Court exposed Cassian Garamov\'s Veiled Court ciphers before the realm, purging treason without fracturing the Black Banner.'
  },
  {
    id: 'velden_compact',
    title: 'Arbiter of the Northern Trade Peace',
    tier: 'Sovereign Ending IV',
    epilogue: 'With Goldmere granaries full and treasury surpluses past 150,000 SM, southern monarchs accept Eldar\'s Compact weighbridges as the counterweight between Valedorn and Aurevannis.'
  },
  {
    id: 'kingmaker_compact',
    title: 'Kingmaker of the Reformed Compact',
    tier: 'Sovereign Ending V',
    epilogue: 'Refusing the Lion Crown himself, Eldar Garamov bound the Great Gathering to a ratified Continental Compact—securing Garamov autonomy while another sovereign assumed the High Throne under written law.'
  },
  {
    id: 'eastern_vanguard',
    title: 'Vanguard of the Northern Coalition',
    tier: 'Sovereign Ending VI',
    epilogue: 'Forging a sworn defensive coalition across the northern passes with an unbroken Black Banner and full granaries, Eldar Garamov held the continent together against foreign encroachment.'
  },
  {
    id: 'winter_famine_collapse',
    title: 'The Frozen Keep (Tragic Collapse)',
    tier: 'Tragic Ending VII',
    epilogue: 'Empty granaries, shattered coffers, and broken Black Banner morale forced Blackthorne Keep\'s winter gates to open to external receivership.'
  }
]);


export const PHYSICAL_BLACKTHORNE_COMMANDS = Object.freeze(new Set([
  'VISIT_ROSE_GARDEN',
  'SWITCH_OUTFIT',
  'REPAIR_EQUIPMENT'
]));

export const COURIER_REGENCY_COMMANDS = Object.freeze(new Set([
  'MUSTER_BANNER',
  'MUSTER_BLACK_BANNER',
  'CALL_RESERVISTS',
  'BUY_IRON_STOCK',
  'QUEUE_BUILDING'
]));

export function isEldarAtBlackthorneKeep(state) {
  const party = state?.logistics?.playerParty;
  if (!party) return true;
  const loc = party.locationId || party.currentNodeId || 'blackthorne_keep';
  if (loc !== 'blackthorne_keep') return false;
  return !(Array.isArray(party.route) && party.route.length > 1 && Number(party.edgeProgressKm) > 0);
}

export function computeCourierHoursToBlackthorne(state, graph = null) {
  const party = state?.logistics?.playerParty || {};
  const originId = party.locationId || party.currentNodeId || 'blackthorne_keep';
  const isWinter = Boolean(state?.weather?.isWinter);
  const speedKmPerDay = isWinter ? 40 : 55;
  if (originId === 'blackthorne_keep' && !(Array.isArray(party.route) && party.route.length > 1 && Number(party.edgeProgressKm) > 0)) {
    return { originId, originName: 'Blackthorne Keep', distanceKm: 0, totalHours: 0, speedKmPerDay };
  }
  const originNode = graph?.getNode?.(originId) || CANON_SETTLEMENTS.find(x => x.id === originId) || null;
  const keepNode = graph?.getNode?.('blackthorne_keep') || CANON_SETTLEMENTS.find(x => x.id === 'blackthorne_keep') || null;
  let distanceKm = 0;
  if (graph?.findPath && originNode && keepNode && originId !== 'blackthorne_keep') {
    const plan = graph.findPath(originId, 'blackthorne_keep', { polityId: 'garamov_domain', hasDomainPermit: true, isWinter });
    if (plan && Number(plan.totalKm) > 0) {
      distanceKm = Math.round(plan.totalKm);
    }
  }
  if (!distanceKm && originNode && keepNode) {
    distanceKm = Math.max(25, Math.round(Math.hypot((originNode.x || 0) - (keepNode.x || 0), (originNode.y || 0) - (keepNode.y || 0)) * 0.12));
  }
  if (!distanceKm) distanceKm = Math.max(18, Math.round(Number(party.edgeProgressKm || 25)));
  const totalHours = Math.max(6, Math.min(360, Math.round((distanceKm / speedKmPerDay) * 24)));
  return {
    originId,
    originName: originNode?.name || String(originId).replace(/_/g, ' '),
    distanceKm,
    totalHours,
    speedKmPerDay
  };
}

function describeRegencyCourierCommand(cmd) {
  if (!cmd) return 'Regency Dispatch';
  if (cmd.type === 'MUSTER_BANNER' || cmd.type === 'MUSTER_BLACK_BANNER') {
    return `Black Banner Muster (${cmd.tier || cmd.targetTier || '24h'})`;
  }
  if (cmd.type === 'CALL_RESERVISTS') {
    return `Domain Reservists (${Number(cmd.count || 0).toLocaleString()})`;
  }
  if (cmd.type === 'BUY_IRON_STOCK') {
    return `Procure Iron Stock (${Number(cmd.tonnes ?? cmd.tons ?? 5)} t)`;
  }
  if (cmd.type === 'QUEUE_BUILDING') {
    return `Commission Construction (${String(cmd.buildingId || 'works').replace(/_/g, ' ')})`;
  }
  return String(cmd.type).replace(/_/g, ' ');
}

function ensureGeneratedAuthoredSettlementDynamics(state, graph, settlementId) {
  if (!state?.livingRealm || !settlementId) return null;
  const territorial = ensureTerritorialState(state, graph);
  const coreSettlement = CANON_SETTLEMENTS.some(item => item.id === settlementId);
  const canonicalState = coreSettlement ? territorial?.settlementStates?.[settlementId] : null;
  if (canonicalState) return canonicalState;
  const node = graph?.getNode?.(settlementId)
    || GAZETTEER_LOCATIONS.find(item => item.id === settlementId)
    || null;
  if (!node) return null;
  if (!territorial.generatedTerritorialOverrides || typeof territorial.generatedTerritorialOverrides !== 'object') {
    territorial.generatedTerritorialOverrides = {};
  }
  const baseState = territorial.settlementStates?.[settlementId] || {};
  const polityId = node.polityId || baseState.polityId || 'garamov_domain';
  const override = territorial.generatedTerritorialOverrides[settlementId]
    || (territorial.generatedTerritorialOverrides[settlementId] = {
      ownerPolityId: polityId,
      controllerPolityId: polityId,
      occupation: null
    });
  if (!override.localDynamics || typeof override.localDynamics !== 'object') {
    const population = Math.max(0, Number(node.population || 2000));
    override.localDynamics = {
      ...baseState,
      id: settlementId,
      name: node.name || baseState.name || settlementId,
      polityId,
      foodBalanceT: Number.isFinite(Number(baseState.foodBalanceT)) ? baseState.foodBalanceT : Math.max(120, Math.round(population * 0.08)),
      scarcityLevel: Number.isFinite(Number(baseState.scarcityLevel)) ? baseState.scarcityLevel : 12,
      unrest: Number.isFinite(Number(baseState.unrest)) ? baseState.unrest : 12,
      garrisonReadiness: Number.isFinite(Number(baseState.garrisonReadiness)) ? baseState.garrisonReadiness : 80,
      manpowerPool: Number.isFinite(Number(baseState.manpowerPool)) ? baseState.manpowerPool : Math.max(80, Math.round(population * 0.06)),
      tradeIntegrity: Number.isFinite(Number(baseState.tradeIntegrity)) ? baseState.tradeIntegrity : 100,
      harvestYieldRatio: Number.isFinite(Number(baseState.harvestYieldRatio)) ? baseState.harvestYieldRatio : 1,
      commercialActivity: Number.isFinite(Number(baseState.commercialActivity)) ? baseState.commercialActivity : 100,
      institutions: baseState.institutions || {},
      authority: baseState.authority || { compliancePct: 72, legitimacyPct: 72 },
      infrastructure: baseState.infrastructure || {
        roadRepairPct: 72,
        granaryConditionPct: 72,
        wallConditionPct: 72,
        crossingConditionPct: 72
      },
      localEconomy: baseState.localEconomy || { taxCompliancePct: 72, outputEfficiencyPct: 72 }
    };
  }
  return override.localDynamics;
}
function applyGeneratedAuthoredInstitutionDelta(state, graph, change, day) {
  const dynamics = ensureGeneratedAuthoredSettlementDynamics(state, graph, change?.settlementId);
  if (!dynamics) return false;
  const type = change.institutionType || 'court';
  const institution = dynamics.institutions[type] || (dynamics.institutions[type] = {
    type,
    name: `${change.settlementName || dynamics.name} ${String(type).replace(/_/g, ' ')}`,
    healthPct: 72,
    staffingPct: 72,
    pressureState: 'steady'
  });
  for (const [deltaField, stateField] of [['healthPctDelta', 'healthPct'], ['staffingPctDelta', 'staffingPct']]) {
    if (Number.isFinite(Number(change[deltaField]))) {
      institution[stateField] = Math.max(0, Math.min(100, Number(institution[stateField] ?? 72) + Number(change[deltaField])));
    }
  }
  institution.pressureState = institution.healthPct >= 72 ? 'steady' : institution.healthPct >= 48 ? 'strained' : 'imperiled';
  institution.lastAffectedDay = day;
  institution.lastActorId = 'eldar_garamov';

  for (const [deltaField, stateField] of [
    ['authorityCompliancePctDelta', 'compliancePct'],
    ['authorityLegitimacyPctDelta', 'legitimacyPct']
  ]) {
    if (Number.isFinite(Number(change[deltaField]))) {
      dynamics.authority[stateField] = Math.max(0, Math.min(100, Number(dynamics.authority[stateField] ?? 72) + Number(change[deltaField])));
    }
  }

  const infrastructureFields = new Set(['roadRepairPct', 'granaryConditionPct', 'wallConditionPct', 'crossingConditionPct']);
  if (infrastructureFields.has(change.infrastructureField) && Number.isFinite(Number(change.infrastructureDelta))) {
    const field = change.infrastructureField;
    dynamics.infrastructure[field] = Math.max(0, Math.min(100, Number(dynamics.infrastructure[field] ?? 72) + Number(change.infrastructureDelta)));
  }

  for (const [deltaField, stateField] of [
    ['taxCompliancePctDelta', 'taxCompliancePct'],
    ['outputEfficiencyPctDelta', 'outputEfficiencyPct']
  ]) {
    if (Number.isFinite(Number(change[deltaField]))) {
      dynamics.localEconomy[stateField] = Math.max(0, Math.min(100, Number(dynamics.localEconomy[stateField] ?? 72) + Number(change[deltaField])));
    }
  }
  return true;
}

export class GameSimulation {
  constructor(options = {}) {
    const opts = (typeof options === 'number' && Number.isFinite(options))
      ? { seed: options }
      : (options && typeof options === 'object' ? options : {});
    const rawSeed = opts.seed;
    this.seed = (rawSeed !== undefined && rawSeed !== null && rawSeed !== '' && Number.isFinite(Number(rawSeed)))
      ? Number(rawSeed)
      : 8420914;
    this._rngCalls = 0;
    this._initSeededRng(this.seed, 0);
    this.graph = opts.graph || new ProvinceGraph();
    this.commandQueue = [];
    this._commandSeq = 0;
    this.commandResults = new Map();
    this._unclaimedFlushResults = [];
    this.lastCommandResult = null;
    this._lastDecreeOk = false;
    this._dirtyMask = DIRTY_ALL;
    this.domainRevisions = {
      clock: 0,
      economy: 0,
      logistics: 0,
      politics: 0,
      dynasty: 0,
      npc: 0,
      chronicle: 0,
      map: 0
    };
    this.listeners = new Set();

    this.state = this.createInitialState(opts);
  }

  markDirty(mask = DIRTY_ALL) {
    const bits = mask || 0;
    this._dirtyMask = (this._dirtyMask || 0) | bits;
    if (!this.domainRevisions) return;
    if (bits & DIRTY_CLOCK) this.domainRevisions.clock++;
    if (bits & DIRTY_ECONOMY) this.domainRevisions.economy++;
    if (bits & DIRTY_LOGISTICS) this.domainRevisions.logistics++;
    if (bits & DIRTY_POLITICS) this.domainRevisions.politics++;
    if (bits & DIRTY_DYNASTY) this.domainRevisions.dynasty++;
    if (bits & DIRTY_NPC) this.domainRevisions.npc++;
    if (bits & DIRTY_CHRONICLE) this.domainRevisions.chronicle++;
    if (bits & DIRTY_MAP) this.domainRevisions.map++;
  }

  consumeDirtyMask() {
    const m = this._dirtyMask || DIRTY_CLOCK;
    this._dirtyMask = 0;
    return m;
  }

  _initSeededRng(seed, fastForwardCalls = 0) {
    this.seed = (seed !== undefined && seed !== null && seed !== '' && Number.isFinite(Number(seed)))
      ? Number(seed)
      : 8420914;
    const base = createSeededRng(this.seed);
    const skip = Math.max(0, Math.floor(Number(fastForwardCalls) || 0));
    for (let i = 0; i < skip; i++) base();
    this._rngCalls = skip;
    this.rng = () => {
      this._rngCalls++;
      if (this.state?.meta) this.state.meta.rngCalls = this._rngCalls;
      return base();
    };
  }

  createInitialState(options = {}) {
    const startCharId = options.startCharacterId || 'eldar_garamov';
    const toneMode = options.toneMode || 'canon_grounded'; // canon_grounded | unscripted_court | total_sandbox
    const startChar = CANON_CHARACTERS.find(c => c.id === startCharId) || CANON_CHARACTERS[0];
    const startNode = this.graph.getNode(startChar.locationId) || this.graph.getNode('blackthorne_keep');

    const logistics = createInitialLogisticsState();
    logistics.playerParty.locationId = startNode.id;
    logistics.playerParty.currentNodeId = startNode.id;
    logistics.playerParty.x = startNode.x;
    logistics.playerParty.y = startNode.y;

    const economy = createInitialEconomyState();
    const academy = createInitialAcademyState();
    recalculateBudgetProjection(economy, logistics, academy);
    const martialRegister = createInitialMartialRegisterState();
    const parties = createInitialAutonomousParties(this.graph, martialRegister);
    const livingRealm = createInitialLivingRealmState(this.graph, economy, logistics, null);
    const worldExpansion = createInitialWorldExpansionState(this.seed, this.graph);

    return {
      meta: {
        version: '5.0.0',
        schemaVersion: SAVE_SCHEMA_VERSION,
        migratedFromVersion: null,
        campaignInstanceId: `bw_camp_${Number(this.seed || 0).toString(36)}`,
        seed: this.seed,
        rngCalls: this._rngCalls,
        toneMode,
        ruleset: {
          harshWinter: Boolean(options.ruleset?.harshWinter),
          ironmanSingleSlot: Boolean(options.ruleset?.ironmanSingleSlot)
        },
        playerCharacterId: startChar.id,
        playerPolityId: startChar.polityId,
        totalHoursElapsed: 0,
        totalDaysElapsed: 0,
        battlesWon: 0,
        battlesLost: 0,
        appliedBattleIds: [],
        lastDailyChecksum: null,
        lastInvariantStatus: { ok: true, errors: [] },
        invariantWarnings: [],
        ending: null,
        paused: true,
        speed: 1 // 1, 2, 3
      },
      clock: { ...CANON_ANCHORS.openingDate },
      weather: {
        season: 'Late Autumn',
        isWinter: false,
        northSnowFront: 0.42, // 0..1 intensity
        activeAlert: 'Early frosts forming on Night\'s Crown (5,460 m). Frostgate Pass remains open.'
      },
      blackfrost: createInitialBlackfrostState(),
      monolithCommand: createInitialMonolithCommandState(),
      logistics,
      economy,
      parties,
      academy,
      martialRegister,
      politics: {
        electors: SEVEN_ELECTORS.map(e => ({ ...e })),
        domainPermits: [], // polity IDs granted temporary lawful entry
        highCourtCases: [
          {
            id: 'case_salt_toll',
            title: 'Frostgate Exchange Yard Salt Weighbridge Dispute',
            summary: 'Ordel river factors allege Frostgate customs over-assessed 40 tonnes of rock salt; Wardens cite the Great Survey tariff roll.',
            resolved: false,
            choices: [
              { id: 'uphold_register', label: 'Uphold Great Survey Register (+6 Legality, +450 SM)', legality: 6, honour: 2, dread: 0, mercy: -2, treasury: 450 },
              { id: 'rebate_merchants', label: 'Grant Fair Rebate (+5 Mercy, +8 Trade Trust, -300 SM)', legality: 2, honour: 4, dread: -2, mercy: 5, treasury: -300 }
            ]
          },
          {
            id: 'case_widows_smugglers',
            title: "Smugglers Caught Near Condemned Widow's Notch",
            summary: 'Warden patrols seized four pack-mules carrying contraband iron and unsealed southern letters along the condemned 19 km track.',
            resolved: false,
            choices: [
              { id: 'strict_seizure', label: 'Enforce Strict Frontier Seizure (+8 Legality, +6 Dread, +600 SM)', legality: 8, honour: 0, dread: 6, mercy: -6, treasury: 600 },
              { id: 'interrogate_parole', label: 'Confiscate Letters & Parole Drivers (+4 Honour, +1 Intel Hook)', legality: 4, honour: 4, dread: -2, mercy: 4, treasury: 150 }
            ]
          }
        ],
        ordinances: {
          regulatedDistricts: 'regulated', // regulated | prohibition
          frontierStrictness: 'strict_compact' // strict_compact | open_trade_yard
        },
        regencyWritActive: true,
        aliyaBond: 86,
        successionOrder: ['Eligible Descendants', 'Serella Garamov', 'Cassian Garamov', 'High Court-Confirmed Dynast'],
        resolvedEventIds: [],
        storyFlags: {},
        lastEventDay: 0,
        activeDilemma: null,
        pendingBattleAftermath: null,
        lastResolvedBattleAftermath: null,
        cassianInquiry: createInitialCassianInquiryState(),
        veyraGrainCrisis: createInitialVeyraGrainCrisisState(),
        veiledCourtExposed: false,
        factionPostures: {},
        polityActionLog: [],
        garamovDomainOperations: createInitialGaramovDomainOperations(),
        activeTreaties: [],
        greybridgeRepaired: false,
        watchStationsFortified: 0,
        lastCipherSweepDay: 0
      },
      dynasty: createInitialDynastyState(),
      morality: {
        honour: 42,    // -100..+100
        legality: 56,  // -100..+100
        dread: 18,     // -100..+100
        mercy: 22,     // -100..+100
        stress: 12     // 0..100
      },
      skills: {
        // 10 Disciplines × 10 Branches × 10 Ranks = 1,000-node Mastery Matrix
        skillPoints: 6,
        unlockedNodes: ['black_banner__oath_cohesion__r1', 'compact_law__closed_frontier__r1', 'personal_arms__nightfall_blade__r1'],
        disciplines: [
          { id: 'black_banner', name: 'Black Banner Doctrine', rank: 42, max: 100, xp: 420 },
          { id: 'tactical_cmd', name: 'Tactical Command', rank: 38, max: 100, xp: 380 },
          { id: 'logistics', name: 'Campaign Logistics', rank: 34, max: 100, xp: 340 },
          { id: 'stewardship', name: 'Stewardship & Minting', rank: 31, max: 100, xp: 310 },
          { id: 'compact_law', name: 'Compact & High Law', rank: 46, max: 100, xp: 460 },
          { id: 'diplomacy', name: 'High Throne Diplomacy', rank: 28, max: 100, xp: 280 },
          { id: 'espionage', name: 'Espionage & Ciphers', rank: 22, max: 100, xp: 220 },
          { id: 'archive', name: 'Archive Scholarship', rank: 36, max: 100, xp: 360 },
          { id: 'medicine', name: 'Field Medicine', rank: 25, max: 100, xp: 250 },
          { id: 'personal_arms', name: 'Personal Arms (Nightfall)', rank: 54, max: 100, xp: 540 }
        ],
        earnedTraits: [
          { id: 'keeper_of_compact', name: 'Keeper of the Compact', rank: 'II', effect: '+10 Legal Standing in parleys' },
          { id: 'winter_disciplined', name: 'Winter-Hardened Sovereign', rank: 'II', effect: '-15% Alpine march fatigue' },
          { id: 'honour_without_vanity', name: 'Honour Without Vanity', rank: 'III', effect: '+8 Black Banner morale' }
        ]
      },
      roguery: {
        spyNetworks: [
          { targetId: 'valedorn_city', name: 'Valedorn Royal Archives Ring', strength: 34, active: true },
          { targetId: 'rimegard', name: 'Rimegard Royal Court Ring', strength: 18, active: false },
          { targetId: 'blackfen', name: 'Blackfen Causeway Watchers', strength: 22, active: false },
          { targetId: 'hollow_crown_citadel', name: 'Eastern Wastes Scouts', strength: 15, active: false }
        ],
        hooks: [
          { id: 'hook_cassian', target: 'Cassian Garamov', strength: 'Weak', detail: 'Unlogged correspondence with Veiled Court intermediaries.' }
        ]
      },
      quests: [
        { id: 'q_opening_couriers', title: 'Await Corroborated News from Valedorn', status: 'active', summary: 'King Aldric III is reported dead. Hold Blackthorne Keep until physical couriers reach Frostgate Outer Hall—never march on rumour alone.' },
        { id: 'q_winter_granaries', title: 'Secure Winter Grain Beyond 1,900 Tonnes', status: 'active', summary: 'Domain valleys endure 7–8 months of snow. Maintain grain imports from Goldmere via Frostgate Exchange Yard.' },
        { id: 'q_elector_majority', title: 'Weigh the Lion Crown (4 of 7 Electors)', status: 'active', summary: 'Four of Seven Elector votes confer formal Recognition—or use your leverage to enforce the Continental Compact from the mountains.' }
      ],
      alerts: [],
      worldEvents: [],
      pendingBattleAftermath: null,
      lastResolvedBattleAftermath: null,
      chronicleLog: [
        {
          day: 1,
          watch: 'Dawn Watch',
          category: 'Canon Opening',
          text: 'Day 1 at Blackthorne Keep. News of King Aldric III\'s death travels north by courier; the 565.0 km Garamov frontier stands closed under the ancient Compact.'
        }
      ],
      tutorialStep: 0, // 0, 1, 2, or -1 (dismissed)
      npcMemories: {},
      persistentNpcMemories: createInitialPersistentNpcMemories(`bw_camp_${Number(this.seed || 0).toString(36)}`),
      timelapse: createInitialTimelapseState(),
      battleReplays: [],
      resolvedTopics: {},
      dispatchResponses: {},
      intelligence: {
        lastKnownSightings: {},
        anomalies: [],
        omniscientMapDebug: false
      },
      livingRealm,
      worldExpansion,
      deepReach: createInitialDeepReachState(),
      eventEcosystem: createInitialCampaignEventState()
    };
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(eventType, payload, extraMask = null) {
    const dirtyMask = extraMask !== null ? extraMask : (this._dirtyMask || DIRTY_ALL);
    for (const fn of this.listeners) fn(eventType, payload, this.state, dirtyMask);
  }

  enqueueCommand(cmd) {
    if (!cmd || typeof cmd !== 'object') {
      const invalidRes = {
        commandId: `cmd_${++this._commandSeq}`,
        type: 'INVALID',
        ok: false,
        status: 'rejected',
        duplicate: false,
        queued: false,
        message: 'Invalid command object.',
        reason: 'Invalid command object.'
      };
      this.commandResults.set(invalidRes.commandId, invalidRes);
      this.lastCommandResult = invalidRes;
      this._unclaimedFlushResults.push(invalidRes);
      return invalidRes;
    }

    const commandId = cmd.commandId || `cmd_${++this._commandSeq}`;
    const entry = {
      ...cmd,
      commandId,
      queuedAt: this.state.meta.totalHoursElapsed
    };
    this.commandQueue.push(entry);

    // Immediate resolution when paused so UI orders feel instant and crisp
    if (this.state.meta.paused && !cmd.deferFlush) {
      while (this.commandQueue.length > 0) {
        const nextCmd = this.commandQueue.shift();
        this.executeCommand(nextCmd);
        const execRes = this.commandResults.get(nextCmd.commandId) || this.lastCommandResult;
        if (execRes) {
          this._unclaimedFlushResults.push(execRes);
        }
      }
      return this.commandResults.get(commandId) || this.lastCommandResult;
    }

    return {
      commandId,
      type: entry.type,
      ok: null,
      status: 'queued',
      duplicate: false,
      queued: true,
      message: 'Command queued for execution.',
      reason: null
    };
  }

  flushCommandQueue() {
    const executedNow = [];
    while (this.commandQueue.length > 0) {
      const cmd = this.commandQueue.shift();
      this.executeCommand(cmd);
      const res = this.commandResults.get(cmd.commandId) || this.lastCommandResult;
      if (res) {
        executedNow.push(res);
      }
    }
    if (this._unclaimedFlushResults.length > 0) {
      const prior = this._unclaimedFlushResults.splice(0);
      return [...prior, ...executedNow];
    }
    return executedNow;
  }

  getCommandResult(commandId) {
    if (!commandId) return this.lastCommandResult;
    const key = typeof commandId === 'object' ? commandId.commandId : commandId;
    return this.commandResults.get(key) || (typeof commandId === 'object' && commandId.status ? commandId : null);
  }

  getLastCommandResult() {
    return this.lastCommandResult;
  }

  logChronicle(category, text, causalChain = null) {
    const watch = WATCH_NAMES[Math.floor(this.state.clock.hour / 6) % 4];
    let rootCauses = Array.isArray(causalChain) ? causalChain.filter(Boolean) : [];
    if (!rootCauses.length && category) {
      const eco = this.state.economy || {};
      const bb = this.state.logistics?.blackBanner || {};
      const cat = String(category);
      if (/Granary|Trade|Economy|Tax/i.test(cat)) {
        rootCauses = [
          `Decree (${cat})`,
          `Domain Stock ${Math.round(eco.grainStoresT || 0).toLocaleString()} t · Treasury ${Math.round(eco.treasurySM || 0).toLocaleString()} SM`,
          `Downstream: Local market prices, winter survival margin & guild trust`
        ];
      } else if (/Black Banner|Military|Siege|Domain Defence|War/i.test(cat)) {
        rootCauses = [
          `Command (${cat})`,
          `Banner ${bb.mobilizedStrength || 200}/${bb.totalSworn || 1000} · Morale ${bb.morale ?? 92}%`,
          `Downstream: Frontier deterrence, mine labor draw & Elector threat balance`
        ];
      } else if (/Recon|Counter-Intelligence|Diplomacy|Elector|Jurisprudence|Investigation/i.test(cat)) {
        rootCauses = [
          `Statecraft (${cat})`,
          `Elector Quorum ${this.getElectorSupportCount?.() ?? 1}/7 · Epistemic Record Updated`,
          `Downstream: NPC negotiation memory, Veiled Court leverage & ballot alignment`
        ];
      }
    }
    this.state.chronicleLog.unshift({
      day: this.state.meta.totalDaysElapsed + 1,
      watch,
      category,
      text,
      rootCauses
    });
    if (this.state.chronicleLog.length > 140) {
      this.state.chronicleLog.length = 140;
    }
  }

  executeCommand(cmd) {
    if (!cmd || typeof cmd !== 'object') {
      const badRes = {
        commandId: `cmd_${++this._commandSeq}`,
        type: 'INVALID',
        ok: false,
        status: 'rejected',
        duplicate: false,
        queued: false,
        message: 'Invalid command payload.',
        reason: 'Invalid command payload.'
      };
      this.commandResults.set(badRes.commandId, badRes);
      this.lastCommandResult = badRes;
      return false;
    }

    const commandId = cmd.commandId || `cmd_${++this._commandSeq}`;
    const s = this.state;
    let feedback = null;
    let commandApplied = true;
    let isDuplicate = false;
    let customStatus = null;
    let customReasonCode = null;

    const atKeep = isEldarAtBlackthorneKeep(s);
    if (!atKeep && !cmd._courierDelivered && !cmd.forceImmediate) {
      const originInfo = computeCourierHoursToBlackthorne(s, this.graph);
      if (PHYSICAL_BLACKTHORNE_COMMANDS.has(cmd.type)) {
        const actionNames = {
          VISIT_ROSE_GARDEN: "visit Aliya's Rose Conservatory",
          SWITCH_OUTFIT: 'change sovereign attire at the Keep armoury',
          REPAIR_EQUIPMENT: 'oversee personal armoury repair at Blackthorne Keep'
        };
        const actLabel = actionNames[cmd.type] || 'perform this personal action at Blackthorne Keep';
        const msg = `Physical presence required: Eldar is currently at ${originInfo.originName} (${originInfo.distanceKm} km away). Return to Blackthorne Keep to ${actLabel}.`;
        const rejRecord = {
          commandId,
          type: cmd.type,
          ok: false,
          status: 'rejected',
          duplicate: false,
          queued: false,
          reasonCode: 'PHYSICAL_PRESENCE_REQUIRED',
          message: msg,
          reason: msg
        };
        this.commandResults.set(commandId, rejRecord);
        this.lastCommandResult = rejRecord;
        this.emit('feedback', { message: msg, cmd, result: rejRecord });
        return false;
      }
      if (COURIER_REGENCY_COMMANDS.has(cmd.type) && !cmd.delegated) {
        const label = describeRegencyCourierCommand(cmd);
        const etaDays = Math.max(1, Math.ceil(originInfo.totalHours / 24));
        const dispatchId = `rcq_${s.meta.totalHoursElapsed || 0}_${++this._commandSeq}`;
        const cleanPayload = { ...cmd };
        delete cleanPayload.commandId;
        const entry = {
          id: dispatchId,
          commandType: cmd.type,
          cmdPayload: cleanPayload,
          label,
          originLocationId: originInfo.originId,
          originName: originInfo.originName,
          targetLocationId: 'blackthorne_keep',
          distanceKm: originInfo.distanceKm,
          speedKmPerDay: originInfo.speedKmPerDay,
          totalHours: originInfo.totalHours,
          remainingHours: originInfo.totalHours,
          dispatchedDay: (s.meta.totalDaysElapsed || 0) + 1,
          etaDay: (s.meta.totalDaysElapsed || 0) + 1 + etaDays
        };
        if (!Array.isArray(s.logistics.regencyCourierQueue)) {
          s.logistics.regencyCourierQueue = [];
        }
        s.logistics.regencyCourierQueue.push(entry);
        const msg = `Regency courier dispatched from ${originInfo.originName} to Blackthorne Keep (${originInfo.distanceKm} km · ~${etaDays}d at ${originInfo.speedKmPerDay} km/day): ${label}.`;
        this.logChronicle('Regency Courier', msg);
        const qRecord = {
          commandId,
          type: cmd.type,
          ok: true,
          status: 'queued_courier',
          duplicate: false,
          queued: true,
          courierDispatchId: dispatchId,
          etaHours: originInfo.totalHours,
          message: msg,
          reason: null
        };
        this.commandResults.set(commandId, qRecord);
        this.lastCommandResult = qRecord;
        this.markDirty(DIRTY_LOGISTICS | DIRTY_CHRONICLE);
        this.emit('feedback', { message: msg, cmd, result: qRecord });
        this.emit('stateChanged', this.state, this.consumeDirtyMask());
        return true;
      }
    }

    switch (cmd.type) {
      case 'MARCH_TO': {
        const current = s.logistics.playerParty.locationId || 'blackthorne_keep';
        if (!cmd.targetNodeId || !this.graph.getNode(cmd.targetNodeId)) {
          commandApplied = false;
          feedback = `Unknown march destination: ${cmd.targetNodeId || 'none'}.`;
          break;
        }
        if (current === cmd.targetNodeId) {
          commandApplied = false;
          isDuplicate = true;
          feedback = `Eldar's company is already stationed at ${this.graph.getNode(current)?.name}.`;
          break;
        }
        const mobilized = s.logistics.blackBanner?.mobilizedStrength ?? 200;
        const partyArchetype = cmd.partyArchetype
          || (mobilized <= 260 ? 'vanguard_420' : mobilized <= 660 ? 'field_800' : 'imperial_column');
        const plan = this.graph.findPath(current, cmd.targetNodeId, {
          polityId: s.meta.playerPolityId,
          hasDomainPermit: true,
          isWinter: s.weather.isWinter,
          season: s.weather.season,
          isBlizzard: s.weather.season === 'Deep Winter' && (s.weather.northSnowFront || 0) >= 0.85,
          isMudOrFlood: s.weather.season === 'Late Winter',
          roadConditions: s.worldExpansion?.roadConditions || null,
          corridorDamage: s.livingRealm?.corridorDamage || null,
          partyArchetype
        });
        if (plan && plan.path.length > 1) {
          const currentNode = this.graph.getNode(current);
          const destinationNode = this.graph.getNode(cmd.targetNodeId);
          const currentWithinDomain = currentNode?.isDomainInterior === true
            || (currentNode?.polityId === 'garamov_domain' && currentNode?.isOutsideBoundary !== true);
          const destinationWithinDomain = destinationNode?.isDomainInterior === true
            || (destinationNode?.polityId === 'garamov_domain' && destinationNode?.isOutsideBoundary !== true);
          const isDomainBoundaryTransit = currentWithinDomain !== destinationWithinDomain;
          const crossingNodeIds = {
            frostgate:'frostgate_pass',
            greybridge:'greybridge_crossing',
            ashen_stair:'ashen_stair',
            wolfs_saddle:'wolfs_saddle',
            widows_notch:'widows_notch'
          };
          const closedCrossingNode = isDomainBoundaryTransit
            ? plan.path.find(nodeId => {
                const crossingId = crossingNodeIds[nodeId];
                return crossingId && s.blackfrost?.crossings?.[crossingId]?.status === 'closed';
              })
            : null;
          if (closedCrossingNode) {
            commandApplied = false;
            const crossingId = crossingNodeIds[closedCrossingNode];
            const crossingName = s.blackfrost.crossings[crossingId]?.legalStatus || crossingId;
            feedback = 'No lawful safe entry can be ordered through ' + crossingName + ': the Blackfrost Watch has recorded a weather closure. Seek a later inspection or another lawful crossing.';
            this.logChronicle('Blackfrost Watch', feedback);
            break;
          }
          s.logistics.playerParty.route = plan.path;
          s.logistics.playerParty.routeIndex = 0;
          s.logistics.playerParty.edgeProgressKm = 0;
          s.logistics.playerParty.targetNodeId = cmd.targetNodeId;
          s.logistics.playerParty.partyArchetype = partyArchetype;
          s.logistics.playerParty.isEncamped = false;
          const dest = this.graph.getNode(cmd.targetNodeId);
          feedback = `March ordered to ${dest.name} (${plan.totalKm} km along ${plan.path.length - 1} road leg${plan.path.length > 2 ? 's' : ''}).`;
          this.logChronicle('March', feedback);
        } else {
          commandApplied = false;
          const destNode = this.graph.getNode(cmd.targetNodeId);
          if (cmd.targetNodeId === 'widows_notch' || destNode?.isCondemned) {
            feedback = `No lawful open route to ${destNode?.name || "Widow's Notch"}: crossing is permanently condemned under the Black Warrant.`;
          } else if (s.weather?.isWinter && (s.weather?.season === 'Deep Winter' && (s.weather?.northSnowFront || 0) >= 0.85)) {
            feedback = `No lawful open route to ${destNode?.name || cmd.targetNodeId}: blizzard conditions or high-pass snowdrifts block the corridor.`;
          } else {
            feedback = `No lawful open route available to ${destNode?.name || cmd.targetNodeId} (check condemned passes, closed-frontier permits, or corridor blockades).`;
          }
        }
        break;
      }

      case 'MUSTER_BANNER':
      case 'MUSTER_BLACK_BANNER': {
        const currentStage = s.logistics.blackBanner?.musterStage;
        const targetStage = String(cmd.tier || cmd.targetTier || '');
        if (currentStage === targetStage && !s.logistics.blackBanner?.musterInProgress) {
          commandApplied = false;
          isDuplicate = true;
          feedback = `Black Banner is already mustered at stage ${targetStage}.`;
          break;
        }
        const res = orderBlackBannerMuster(s.logistics, targetStage);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Black Banner', res.message);
          this.awardSkillXp('black_banner', 12);
        }
        break;
      }

      case 'CALL_RESERVISTS': {
        const rawCount = Number(cmd.count);
        if (!Number.isFinite(rawCount) || rawCount < 0) {
          commandApplied = false;
          feedback = 'Invalid reservist mobilization count.';
          break;
        }
        const target = Math.max(0, Math.min(s.logistics.domainForces.reservistsMax, Math.round(rawCount)));
        if (s.logistics.domainForces.reservistsCalled === target) {
          commandApplied = false;
          isDuplicate = true;
          feedback = `Domain emergency reservists are already set to ${target.toLocaleString()}.`;
          break;
        }
        s.logistics.domainForces.reservistsCalled = target;
        recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        feedback = target > 0
          ? `Domain emergency reservists mobilized: ${target.toLocaleString()} militia (mine, quarry & mill output -${s.economy.activeLaborPenaltyPct.toFixed(1)}% · -${s.economy.weeklyLaborLossSM.toLocaleString()} SM/wk).`
          : 'Domain emergency reservists dismissed back to farms, quarries, and mines (0.0% labor penalty).';
        this.logChronicle('Domain Defence', feedback);
        break;
      }

      case 'SWITCH_OUTFIT': {
        const res = switchOutfit(s.logistics, cmd.outfitId);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        break;
      }

      case 'REPAIR_EQUIPMENT': {
        const res = repairEquipment(s.logistics, s.economy);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) this.logChronicle('Armoury', res.message);
        break;
      }

      case 'BUY_IRON_STOCK': {
        const res = buyIronRepairStock(s.logistics, s.economy, cmd.tonnes ?? cmd.tons ?? 5, s);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Armoury', res.message);
          this.awardSkillXp('logistics', 6);
        }
        break;
      }

      case 'QUEUE_BUILDING': {
        const res = queueBuilding(s.economy, cmd.buildingId);
        commandApplied = Boolean(res.ok);
        isDuplicate = !res.ok && /already completed|already in construction/i.test(String(res.message || ''));
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Construction', res.message);
          this.awardSkillXp('stewardship', 14);
        }
        break;
      }

      case 'IMPORT_GRAIN': {
        const res = orderGrainImport(s.economy, cmd.tonnes ?? cmd.tons ?? 350, s);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Granary', res.message);
          this.awardSkillXp('logistics', 10);
        }
        break;
      }

      case 'EMERGENCY_GRAIN_PROCUREMENT': {
        const res = executeEmergencyGrainOrder(s.economy, cmd.mode || 'frostgate_exchange', s);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Granary', res.message);
          this.awardSkillXp('logistics', 12);
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        }
        break;
      }

      case 'SEAL_TREATY': {
        const res = sealBilateralTreaty(s, cmd.targetPolityId, cmd.clauses || [], {
          sweetenerSM: cmd.sweetenerSM || 0,
          durationDays: cmd.durationDays || 360
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Diplomacy', res.message);
          this.awardSkillXp('diplomacy', 16);
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        }
        break;
      }

      case 'BREACH_TREATY': {
        const res = breachTreaty(s, cmd.treatyId, cmd.reason || 'Unilateral revocation');
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Diplomacy', res.message);
        }
        break;
      }

      case 'REPAIR_GREYBRIDGE': {
        if (s.politics.greybridgeRepaired) {
          commandApplied = false;
          feedback = 'Greybridge western stone arch & oak span have already been reinforced.';
          break;
        }
        const costSM = 1400;
        if ((s.economy.treasurySM || 0) < costSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${Math.round(s.economy.treasurySM || 0).toLocaleString()} SM) for Greybridge repair (${costSM.toLocaleString()} SM).`;
          break;
        }
        applyTreasuryDelta(s.economy, -costSM);
        s.politics.greybridgeRepaired = true;
        s.economy.tradeFlowMultiplier = Math.min(1.15, Number(((s.economy.tradeFlowMultiplier || 1) + 0.08).toFixed(3)));
        for (const r of (s.livingRealm?.tradeRoutes || [])) {
          if (Array.isArray(r.nodes) && (r.nodes.includes('greybridge') || r.nodes.includes('frostgate'))) {
            r.currentFlowRatio = Math.min(1.0, Number(((r.currentFlowRatio ?? 0.8) + 0.25).toFixed(2)));
            if (r.status === 'strained') r.status = 'open';
          }
        }
        recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        feedback = 'Greybridge Western Crossing reinforced (1,400 SM): western cart flow restored (+8% Domain trade flow).';
        this.logChronicle('Engineering', feedback);
        this.awardSkillXp('stewardship', 14);
        break;
      }

      case 'FORTIFY_WATCH_STATION': {
        const curFortified = Number(s.politics.watchStationsFortified || 0);
        if (curFortified >= 31) {
          commandApplied = false;
          feedback = 'All 31 canonical frontier watch stations across the 7 surveyed sectors are already fortified.';
          break;
        }
        const costSM = 850;
        if ((s.economy.treasurySM || 0) < costSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${Math.round(s.economy.treasurySM || 0).toLocaleString()} SM) to fortify watch station #${curFortified + 1} (${costSM.toLocaleString()} SM).`;
          break;
        }
        applyTreasuryDelta(s.economy, -costSM);
        s.politics.watchStationsFortified = curFortified + 1;
        s.morality.dread = Math.min(100, (s.morality.dread || 18) + 2);
        s.morality.legality = Math.min(100, (s.morality.legality || 56) + 2);
        const domPol = s.livingRealm?.polityPolitics?.garamov_domain;
        if (domPol) domPol.conspiracyPressure = Math.max(0, (domPol.conspiracyPressure || 15) - 2);
        feedback = `Frontier Watch Station #${s.politics.watchStationsFortified}/31 fortified (850 SM): beacon sightlines & 565 km border deterrence strengthened.`;
        this.logChronicle('Frontier Watch', feedback);
        this.awardSkillXp('logistics', 10);
        break;
      }

      case 'RUN_CIPHER_SWEEP': {
        const today = (s.meta.totalDaysElapsed || 0) + 1;
        if (today - Number(s.politics.lastCipherSweepDay || 0) < 7 && Number(s.politics.lastCipherSweepDay || 0) > 0) {
          commandApplied = false;
          feedback = 'Odran Voss’s clerks are still auditing the last 7-day Frostgate cipher roll.';
          break;
        }
        const costSM = 450;
        if ((s.economy.treasurySM || 0) < costSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${Math.round(s.economy.treasurySM || 0).toLocaleString()} SM) for Odran Voss Cipher Sweep (${costSM} SM).`;
          break;
        }
        applyTreasuryDelta(s.economy, -costSM);
        s.politics.lastCipherSweepDay = today;
        const domPol = s.livingRealm?.polityPolitics?.garamov_domain;
        if (domPol) domPol.conspiracyPressure = Math.max(0, (domPol.conspiracyPressure || 15) - 6);
        let surfaced = 0;
        for (const a of (s.intelligence?.anomalies || [])) {
          if (!a.detectedByOdran && a.status === 'flagged') {
            a.detectedByOdran = true;
            surfaced++;
          }
        }
        feedback = surfaced > 0
          ? `Odran Voss Cipher Sweep completed (450 SM): -6 conspiracy pressure and ${surfaced} hidden cipher lead(s) surfaced.`
          : 'Odran Voss Cipher Sweep completed (450 SM): Upper Keep & Frostgate seal logs verified clean (-6 conspiracy pressure).';
        this.logChronicle('Intelligence', feedback);
        this.awardSkillXp('espionage', 14);
        break;
      }

      case 'SET_TAX_RATE': {
        const rawRate = Number(cmd.rate);
        if (!Number.isFinite(rawRate)) {
          commandApplied = false;
          feedback = 'Invalid numeric tax rate.';
          break;
        }
        const bounded = Math.max(6, Math.min(16, Math.round(rawRate)));
        s.economy.taxRatePct = bounded;
        recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        feedback = `Domain hearth & land assessment set to ${s.economy.taxRatePct}%.`;
        break;
      }

      case 'TOGGLE_DELEGATION': {
        if (cmd.key === 'aliyaAutoGrain') {
          s.economy.delegations.aliyaAutoGrain = cmd.value !== undefined
            ? Boolean(cmd.value)
            : !s.economy.delegations.aliyaAutoGrain;
          feedback = `Grand Duchess Aliya auto-grain contracts ${s.economy.delegations.aliyaAutoGrain ? 'enabled' : 'paused'}.`;
        } else if (cmd.key === 'cedricAutoPatrol') {
          s.economy.delegations.cedricAutoPatrol = cmd.value !== undefined
            ? Boolean(cmd.value)
            : !s.economy.delegations.cedricAutoPatrol;
          feedback = `Cedric Ravenshield auto-frontier patrols ${s.economy.delegations.cedricAutoPatrol ? 'enabled' : 'paused'}.`;
        } else {
          commandApplied = false;
          feedback = `Unknown delegation key: ${cmd.key || 'none'}.`;
        }
        break;
      }

      case 'ISSUE_DIPLOMATIC_PERMIT': {
        if (String(cmd.crossing || cmd.nodeId || '').toLowerCase() === 'widows_notch') {
          commandApplied = false;
          feedback = "Canon violation: Widow's Notch is permanently condemned and cannot be unlocked.";
          break;
        }
        const pol = POLITIES.find(p => p.id === cmd.polityId);
        if (!cmd.polityId || !pol || cmd.polityId === 'garamov_domain') {
          commandApplied = false;
          feedback = 'Invalid polity for entry permit.';
          break;
        }
        if (!s.politics.domainPermits.includes(cmd.polityId)) {
          s.politics.domainPermits.push(cmd.polityId);
          feedback = `Issued signed Entry Warrant for ${pol.name} at Frostgate Pass.`;
          recordPermitChangeCausalImpact(s, this.graph, cmd.polityId, true);
          this.logChronicle('Compact Law', feedback);
          this.awardSkillXp('compact_law', 10);
        } else {
          commandApplied = false;
          isDuplicate = true;
          feedback = `Entry Warrant is already active for ${pol.name}.`;
        }
        break;
      }

      case 'REVOKE_DIPLOMATIC_PERMIT': {
        const idx = s.politics.domainPermits.indexOf(cmd.polityId);
        const pol = POLITIES.find(p => p.id === cmd.polityId);
        if (idx >= 0) {
          s.politics.domainPermits.splice(idx, 1);
          feedback = `Revoked Closed-Frontier entry permit for ${pol?.name || cmd.polityId}.`;
          recordPermitChangeCausalImpact(s, this.graph, cmd.polityId, false);
          this.logChronicle('Compact Law', feedback);
          this.awardSkillXp('compact_law', 10);
        } else {
          commandApplied = false;
          isDuplicate = true;
          feedback = `No active entry permit found for ${pol?.name || cmd.polityId}.`;
        }
        break;
      }

      case 'TOGGLE_DOMAIN_PERMIT': {
        const pol = POLITIES.find(p => p.id === cmd.polityId);
        if (!cmd.polityId || !pol || cmd.polityId === 'garamov_domain') {
          commandApplied = false;
          feedback = 'Invalid polity for entry permit.';
          break;
        }
        const idx = s.politics.domainPermits.indexOf(cmd.polityId);
        let granted = false;
        if (idx >= 0) {
          s.politics.domainPermits.splice(idx, 1);
          feedback = `Revoked Closed-Frontier entry permit for ${pol.name}.`;
        } else {
          s.politics.domainPermits.push(cmd.polityId);
          granted = true;
          feedback = `Issued signed Entry Warrant for ${pol.name} at Frostgate Pass.`;
        }
        recordPermitChangeCausalImpact(s, this.graph, cmd.polityId, granted);
        this.logChronicle('Compact Law', feedback);
        this.awardSkillXp('compact_law', 10);
        break;
      }

      case 'STAMP_FRONTIER_WRIT': {
        const cleanCrossing = resolveLocationId(cmd.crossingId || cmd.crossing || 'frostgate');
        if (cleanCrossing === 'widows_notch' || String(cmd.crossingId || cmd.crossing || '').toLowerCase() === 'widows_notch') {
          commandApplied = false;
          feedback = "Canon violation: Widow's Notch is permanently condemned and cannot be opened by writ.";
          break;
        }
        const pol = POLITIES.find(p => p.id === cmd.polityId);
        if (!cmd.polityId || !pol || cmd.polityId === 'garamov_domain') {
          commandApplied = false;
          feedback = `Invalid polity for frontier writ: ${cmd.polityId || 'none'}.`;
          break;
        }
        const grantAccess = Boolean(cmd.grantAccess);
        const durationDays = Math.max(1, Math.min(90, Math.round(Number(cmd.durationDays) || 14)));
        const tariffPct = Math.max(0, Math.min(25, Math.round(Number(cmd.tariffPct) || 0)));
        const recipientName = String(cmd.recipientName || `${pol.name} Envoy`).trim().slice(0, 80);

        if (!Array.isArray(s.politics.writs)) s.politics.writs = [];
        const day = (s.meta.totalDaysElapsed || 0) + 1;
        const writSeq = (s.politics._writSeq || s.politics.writs.length) + 1;
        s.politics._writSeq = writSeq;
        const writ = {
          id: `writ_d${day}_${writSeq}`,
          recipientName,
          polityId: cmd.polityId,
          crossingId: cleanCrossing,
          durationDays,
          tariffPct,
          granted: grantAccess,
          issuedDay: day
        };
        s.politics.writs.unshift(writ);
        if (s.politics.writs.length > 60) s.politics.writs.length = 60;

        // Synchronize domainPermits & matching polity party transit permits atomically
        const idx = s.politics.domainPermits.indexOf(cmd.polityId);
        if (grantAccess && idx < 0) {
          s.politics.domainPermits.push(cmd.polityId);
        } else if (!grantAccess && idx >= 0) {
          s.politics.domainPermits.splice(idx, 1);
        }
        for (const party of s.parties || []) {
          if (party.polityId === cmd.polityId) {
            party.hasDomainPermit = grantAccess;
          }
        }
        recordPermitChangeCausalImpact(s, this.graph, cmd.polityId, grantAccess);
        feedback = grantAccess
          ? `Stamped Black Seal Entry Writ for ${recipientName} via ${cleanCrossing} (${durationDays}d, ${tariffPct}% toll).`
          : `Sealed Closed-Frontier Denial against ${recipientName} at ${cleanCrossing} under the Garamov Compact.`;
        this.logChronicle('Compact Law', feedback);
        this.awardSkillXp('compact_law', 10);
        break;
      }

      case 'RESPOND_TO_PACT': {
        const res = respondToDiplomaticPact(s, this.graph, cmd.pactId, cmd.decision);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Diplomacy', res.message);
          this.awardSkillXp('diplomacy', 14);
        }
        break;
      }

      case 'BREACH_PACT': {
        const res = breachDiplomaticPact(s, this.graph, cmd.pactId, cmd.polityId || 'garamov_domain');
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Diplomacy', res.message);
        }
        break;
      }

      case 'COURT_ELECTOR': {
        const elector = s.politics.electors.find(e => e.id === cmd.electorId);
        if (elector) {
          const mode = cmd.lever || 'embassy';
          const costSM = mode === 'pact' ? 850 : mode === 'grain_charter' ? 350 : (Number(cmd.budgetSM) > 0 ? Number(cmd.budgetSM) : 1200);
          const grainCostT = mode === 'grain_charter' ? 80 : 0;
          if (s.economy.treasurySM < costSM) {
            commandApplied = false;
            feedback = `Electoral outreach requires ${costSM.toLocaleString('en-US')} SM.`;
            break;
          }
          if (grainCostT > 0 && s.economy.grainStoresT < grainCostT + 300) {
            commandApplied = false;
            feedback = `Signing a Grain Charter requires at least ${grainCostT + 300} t stored reserve.`;
            break;
          }
          s.economy.treasurySM -= costSM;
          if (grainCostT > 0) s.economy.grainStoresT = Math.max(0, s.economy.grainStoresT - grainCostT);
          const mods = this.getActiveSkillModifiers();
          const regaliaBonus = s.logistics.equipment.activeOutfit === 'court_regalia' ? 6 : 0;
          const masteryDiplomacyBonus = Math.floor((mods.electorPersuasionPct || 0) / 8);
          const baseGain = mode === 'pact' ? 7 : mode === 'grain_charter' ? 6 : 10;
          const gain = baseGain + regaliaBonus + masteryDiplomacyBonus;
          elector.eldarSupport = Math.min(100, elector.eldarSupport + gain);
          const domainLegitimacy = s.livingRealm?.polityPolitics?.garamov_domain?.legitimacy ?? 84;
          const flippedToEldar = elector.eldarSupport >= 70 && domainLegitimacy >= 70;
          if (flippedToEldar) {
            elector.leaning = 'eldar_garamov';
          }
          if (elector.characterId && s.livingRealm) {
            recordDirectedRelationshipDelta(
              s,
              elector.characterId,
              'eldar_garamov',
              { trust: mode === 'grain_charter' ? 6 : 4, respect: 6 },
              { label: mode === 'grain_charter' ? 'Sovereign Grain Charter' : mode === 'pact' ? 'Border Security Guarantee' : 'Formal Electoral Embassy', axis: 'respect', delta: 6, decayPerMonth: 1 }
            );
          }
          this.awardSkillXp('diplomacy', mode === 'embassy' ? 16 : 12);
          feedback = elector.eldarSupport >= 70 && domainLegitimacy < 70
            ? `Outreach delivered to ${elector.name} (+${gain} Support -> ${elector.eldarSupport}%), but Domain Legitimacy (${domainLegitimacy}% < 70%) blocks formal electoral authentication.`
            : `${mode === 'grain_charter' ? 'Grain Charter sealed' : mode === 'pact' ? 'Security Guarantee dispatched' : 'Embassy dispatched'} with ${elector.name} (+${gain} Support${regaliaBonus ? ', incl. Court Regalia' : ''}${masteryDiplomacyBonus ? `, +${masteryDiplomacyBonus} Mastery` : ''}).`;
          this.logChronicle('High Throne', feedback);
          this.evaluateCampaignEndings();
        } else {
          commandApplied = false;
          feedback = `Unknown Elector ID: ${cmd.electorId || 'none'}.`;
        }
        break;
      }

      case 'DISPATCH_TRADE_CONVOY': {
        const preview = previewTradeConvoy(s.economy, cmd.targetId, s, this.graph);
        if (!preview.ok) {
          commandApplied = false;
          feedback = preview.reason || 'Trade convoy could not be chartered.';
          break;
        }
        applyTreasuryDelta(s.economy, -preview.bondSM);
        const startNode = this.graph.getNode(preview.originId) || { x: 5680, y: 3120 };
        s.parties.push({
          id: `player_convoy_${s.meta.totalHoursElapsed}_${preview.targetId}`,
          name: preview.cfg.name,
          polityId: 'garamov_domain',
          archetype: 'caravan',
          isPlayerConvoy: true,
          convoySettled: false,
          currentNodeId: preview.originId,
          locationId: preview.originId,
          startNodeId: preview.originId,
          targetNodeId: preview.targetId,
          route: preview.route,
          routeIndex: 0,
          edgeProgressKm: 0,
          speedKmDay: s.weather?.isWinter ? 42 : 58,
          strength: 45,
          rewardSM: preview.rewardSM,
          electorId: preview.cfg.electorId || null,
          hasDomainPermit: true,
          x: startNode.x,
          y: startNode.y
        });
        this.awardSkillXp('logistics', 10);
        feedback = `Chartered ${preview.cfg.name} (${preview.bondSM} SM bond -> est. ${preview.rewardSM.toLocaleString('en-US')} SM gross yield, ${preview.etaDays}d).`;
        this.logChronicle('Trade & Convoys', feedback);
        break;
      }

      case 'COMMISSION_CHANCERY_INQUIRY': {
        const costSM = Math.max(150, Math.min(1200, Math.round(Number(cmd.costSM ?? 250))));
        if (s.economy.treasurySM < costSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${Math.round(s.economy.treasurySM)} SM available; ${costSM} SM required for Chancery inquiry).`;
          break;
        }
        const targetId = String(cmd.targetId || cmd.polityId || 'valedorn').trim().slice(0, 64);
        const subject = String(cmd.subject || `Charter & ledger verification (${targetId})`).trim().slice(0, 140);
        applyTreasuryDelta(s.economy, -costSM);
        if (!Array.isArray(s.politics.chanceryInquiries)) {
          s.politics.chanceryInquiries = [];
        }
        const inquiryRecord = {
          id: `inq_d${(s.meta.totalDaysElapsed || 0) + 1}_${s.politics.chanceryInquiries.length + 1}`,
          day: (s.meta.totalDaysElapsed || 0) + 1,
          targetId,
          subject,
          costSM,
          status: 'active'
        };
        s.politics.chanceryInquiries.push(inquiryRecord);
        if (s.livingRealm?.polityPolitics?.garamov_domain) {
          s.livingRealm.polityPolitics.garamov_domain.legitimacy = Math.min(
            100,
            Number(s.livingRealm.polityPolitics.garamov_domain.legitimacy ?? 84) + 1
          );
        }
        this.awardSkillXp('diplomacy', 8);
        feedback = `Commissioned Chancery Inquiry (${costSM} SM): ${subject}.`;
        this.logChronicle('Chancery Inquiry', feedback);
        break;
      }

      case 'RESOLVE_COURT_CASE': {
        const kase = s.politics.highCourtCases.find(c => c.id === cmd.caseId);
        if (!kase) {
          commandApplied = false;
          feedback = `Unknown High Court case: ${cmd.caseId || 'none'}.`;
          break;
        }
        if (kase.resolved) {
          commandApplied = false;
          isDuplicate = true;
          feedback = `High Court case "${kase.title}" is already resolved.`;
          break;
        }
        const ch = kase.choices.find(x => x.id === cmd.choiceId);
        if (!ch) {
          commandApplied = false;
          feedback = `Invalid High Court ruling choice: ${cmd.choiceId || 'none'}.`;
          break;
        }
        const twoHearthsArticles = kase.id === 'case_two_hearths_articles'
          ? s.dynasty?.articlesOfTwoHearths
          : null;
        if (kase.id === 'case_two_hearths_articles' && (
          !twoHearthsArticles ||
          twoHearthsArticles.status !== 'awaiting_high_court' ||
          twoHearthsArticles.highCourt?.status !== 'submitted' ||
          twoHearthsArticles.highCourt?.caseId !== kase.id ||
          twoHearthsArticles.highCourt?.docketId !== kase.docketId ||
          !twoHearthsArticles.stateNecessity?.submitted ||
          twoHearthsArticles.consent?.aliya_jamiyeva?.status !== 'granted' ||
          twoHearthsArticles.consent?.mirelle_ashcombe?.status !== 'granted' ||
          !['ratify_two_hearths_articles', 'reject_two_hearths_articles'].includes(ch.id)
        )) {
          commandApplied = false;
          feedback = 'The Two Hearths petition no longer satisfies its recorded evidence, consent and docket requirements; the Court cannot issue this ruling.';
          break;
        }
        kase.resolved = true;
        kase.ruling = ch.label;
        if (twoHearthsArticles) {
          const ratified = ch.id === 'ratify_two_hearths_articles';
          twoHearthsArticles.status = ratified ? 'ratified' : 'declined';
          twoHearthsArticles.highCourt = {
            ...twoHearthsArticles.highCourt,
            status: ratified ? 'ratified' : 'rejected',
            decision: ratified ? 'ratified' : 'rejected',
            ruling: ch.label,
            decidedDay: (s.meta?.totalDaysElapsed || 0) + 1
          };
          twoHearthsArticles.stateNecessity = {
            ...twoHearthsArticles.stateNecessity,
            established: ratified,
            reviewedBy: 'Domain High Court',
            reviewedDay: (s.meta?.totalDaysElapsed || 0) + 1
          };
          feedback = ratified
            ? 'The Domain High Court ratified the Articles of the Two Hearths. Final contract signatures and a separate solemnization are still required.'
            : 'The Domain High Court rejected the Articles of the Two Hearths. The proposed second marriage cannot proceed.';
        } else {
          feedback = `High Court ruling sealed on "${kase.title}".`;
        }
        s.morality.legality = Math.max(-100, Math.min(100, s.morality.legality + (ch.legality || 0)));
        s.morality.honour = Math.max(-100, Math.min(100, s.morality.honour + (ch.honour || 0)));
        s.morality.dread = Math.max(-100, Math.min(100, s.morality.dread + (ch.dread || 0)));
        s.morality.mercy = Math.max(-100, Math.min(100, s.morality.mercy + (ch.mercy || 0)));
        s.economy.treasurySM = Math.max(0, s.economy.treasurySM + (ch.treasury || 0));
        this.awardSkillXp('compact_law', 18);
        this.logChronicle('High Court', `${kase.title}: ${ch.label}`);
        break;
      }

      case 'SPY_OPERATION': {
        const net = s.roguery.spyNetworks.find(n => n.targetId === cmd.targetId);
        if (!net) {
          commandApplied = false;
          feedback = `Unknown intelligence target: ${cmd.targetId || 'none'}.`;
          break;
        }
        const costSM = 800;
        if (s.economy.treasurySM < costSM) {
          commandApplied = false;
          feedback = `Funding cipher agents requires ${costSM} SM.`;
          break;
        }
        s.economy.treasurySM -= costSM;
        net.active = true;
        net.strength = Math.min(100, net.strength + 18);
        s.morality.dread = Math.min(100, s.morality.dread + 4);
        this.awardSkillXp('espionage', 16);
        feedback = `Intelligence network expanded in ${net.name} (Strength: ${net.strength}%).`;
        this.logChronicle('Intelligence', feedback);
        break;
      }

      case 'FREE_TEXT_DECREE': {
        feedback = this.parseAndExecuteDecree(cmd.text || '');
        commandApplied = Boolean(this._lastDecreeOk);
        break;
      }

      case 'INTERCEPT_COURIER': {
        const doc = interceptCourierParty(s, cmd.partyId);
        if (doc) {
          s.morality.legality = Math.max(-100, s.morality.legality - 3);
          s.morality.dread = Math.min(100, s.morality.dread + 4);
          this.awardSkillXp('espionage', 14);
          feedback = `Odran Voss intercepted ${doc.partyName}.`;
          this.logChronicle('Intelligence', `${feedback} "${doc.summary}"`);
        } else {
          commandApplied = false;
          feedback = `Courier party "${cmd.partyId || 'unknown'}" could not be intercepted or was already intercepted.`;
        }
        break;
      }

      case 'MAKE_CAMP': {
        s.logistics.playerParty.isEncamped = !s.logistics.playerParty.isEncamped;
        if (s.logistics.playerParty.isEncamped) {
          s.logistics.playerParty.route = [];
          s.morality.stress = Math.max(0, s.morality.stress - 8);
          feedback = 'Camp pitched. Men rest, horses graze, and campaign stress eased (-8 Stress).';
        } else {
          feedback = 'Camp struck. The Black Banner stands ready to march.';
        }
        this.logChronicle('Camp', feedback);
        break;
      }

      case 'VISIT_ROSE_GARDEN': {
        const res = conductMaritalScene(s, cmd.kind || 'rose_garden');
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) this.logChronicle('House Garamov', feedback);
        break;
      }

      case 'DRAFT_MARRIAGE_CONTRACT': {
        const res = draftMarriageContract(s, cmd.candidateId, cmd.terms || {});
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Dynastic Contract', feedback);
          this.awardSkillXp('diplomacy', 16);
        }
        break;
      }

      case 'RECORD_TWO_HEARTHS_STATE_NECESSITY': {
        const res = recordTwoHearthsStateNecessity(s, cmd.evidence);
        commandApplied = Boolean(res.ok); feedback = res.message;
        if (res.ok) this.logChronicle('Articles of the Two Hearths', feedback);
        break;
      }
      case 'RECORD_TWO_HEARTHS_CONSENT': {
        const res = recordTwoHearthsConsent(s, cmd.participantId, cmd.granted, cmd.note || '', cmd.source || null);
        commandApplied = Boolean(res.ok); feedback = res.message;
        if (res.ok) this.logChronicle('Articles of the Two Hearths', feedback);
        break;
      }
      case 'REGISTER_TWO_HEARTHS_ARTICLES': {
        const res = registerTwoHearthsArticles(s, { docketId: cmd.docketId || '', courtDecision: cmd.courtDecision || '' });
        commandApplied = Boolean(res.ok); feedback = res.message;
        if (res.ok) { this.logChronicle('High Court Registration', feedback); this.awardSkillXp('diplomacy', 18); }
        break;
      }
      case 'RATIFY_TWO_HEARTHS_MARRIAGE_CONTRACT': {
        const res = ratifyTwoHearthsMarriageContract(s, { contractId: cmd.contractId || '', signatures: cmd.signatures || {} });
        commandApplied = Boolean(res.ok); feedback = res.message;
        if (res.ok) this.logChronicle('Two Hearths Contract Signatures', feedback);
        break;
      }
      case 'RECORD_TWO_HEARTHS_CHURCH_RECOGNITION': {
        const res = recordTwoHearthsChurchRecognition(s, {
          decision: cmd.decision || '',
          note: cmd.note || '',
          source: cmd.source || null
        });
        commandApplied = Boolean(res.ok); feedback = res.message;
        if (res.ok) this.logChronicle('Church of the First Light Recognition', feedback);
        break;
      }
      case 'SOLEMNIZE_TWO_HEARTHS_MARRIAGE': {
        const res = solemnizeTwoHearthsMarriage(s, { candidateId: cmd.candidateId || 'mirelle_ashcombe' });
        commandApplied = Boolean(res.ok); feedback = res.message;
        if (res.ok) this.logChronicle('Dynastic Marriage', feedback);
        break;
      }
      case 'RECORD_DARIAN_TRAINING_SESSION': {
        const res = recordDarianTrainingSession(s, cmd.drillId || 'blade_foundations', s.meta?.totalDaysElapsed || 0);
        commandApplied = Boolean(res.ok); feedback = res.message;
        if (res.ok) this.logChronicle('Household Training', feedback);
        break;
      }
      case 'HOST_ROYAL_WEDDING': {
        const res = hostRoyalWeddingEvent(s, cmd.tier || 'standard');
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Royal Wedding', feedback);
          this.awardSkillXp('diplomacy', 22);
        }
        break;
      }

      case 'SET_ORDINANCE': {
        const res = setMunicipalOrdinance(s, cmd.policy);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) this.logChronicle('Municipal Law', feedback);
        break;
      }

      case 'ENROLL_ACADEMY_CANDIDATE': {
        const res = enrollAcademyCandidate(s.academy, {
          name: cmd.name,
          day: (s.meta?.totalDaysElapsed || 0) + 1,
          rng: this.rng
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Blackthorne Academy', res.message);
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        }
        break;
      }

      case 'SET_ACADEMY_TRAINING': {
        const res = setAcademyCandidateTraining(s.academy, cmd.candidateId, Boolean(cmd.active));
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Blackthorne Academy', res.message);
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        }
        break;
      }

      case 'REVIEW_ACADEMY_CONDUCT': {
        const res = reviewAcademyConduct(s.academy, cmd.candidateId, (s.meta?.totalDaysElapsed || 0) + 1);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        this.logChronicle('Academy Conduct Review', res.message);
        break;
      }

      case 'EXAMINE_ACADEMY_CANDIDATE': {
        const res = examineAcademyCandidate(s.academy, cmd.candidateId, (s.meta?.totalDaysElapsed || 0) + 1);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Black Standard Examination', res.message);
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        }
        break;
      }

      case 'SWEAR_ACADEMY_OATH': {
        const res = swearAcademyOath(s.academy, cmd.candidateId, (s.meta?.totalDaysElapsed || 0) + 1);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) this.logChronicle('Black Banner Founding Oath', res.message);
        break;
      }

      case 'INDUCT_ACADEMY_GRADUATE': {
        const res = inductAcademyGraduate(s.academy, cmd.candidateId, s.logistics.blackBanner, (s.meta?.totalDaysElapsed || 0) + 1);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          reconcileBlackBannerCompanies(s.logistics.blackBanner);
          s.logistics.blackBanner.mobilizedStrength = Math.min(s.logistics.blackBanner.totalSworn, s.logistics.blackBanner.mobilizedStrength);
          this.logChronicle('Black Banner Induction', res.message);
        }
        break;
      }

      case 'UNLOCK_SKILL_NODE': {
        const node = MASTERY_MATRIX_1000.find(n => n.id === cmd.nodeId);
        if (!node) {
          commandApplied = false;
          feedback = 'Unknown Mastery Matrix node.';
          break;
        }
        if (!Array.isArray(s.skills.unlockedNodes)) s.skills.unlockedNodes = [];
        if (s.skills.unlockedNodes.includes(node.id)) {
          commandApplied = false;
          isDuplicate = true;
          feedback = `${node.title} is already mastered.`;
          break;
        }
        if ((s.skills.skillPoints || 0) <= 0) {
          commandApplied = false;
          feedback = 'Earn more Mastery Points through campaign deeds, parleys, and battles.';
          break;
        }
        s.skills.skillPoints -= 1;
        s.skills.unlockedNodes.push(node.id);
        this.awardSkillXp(node.disciplineId, 15);
        feedback = `Mastered ${node.title} (${node.effectLabel}).`;
        this.logChronicle('Mastery Matrix', feedback);
        break;
      }

      case 'APPLY_BATTLE_AFTERMATH': {
        const res = this.applyBattleAftermath(cmd.aftermath);
        commandApplied = Boolean(res.ok);
        isDuplicate = Boolean(res.duplicate);
        feedback = res.message;
        break;
      }

      case 'RESOLVE_BATTLE_AFTERMATH': {
        const res = this.resolveBattleAftermath(cmd.choiceId);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        break;
      }

      case 'ASSIGN_SIEGE_ENGINEER': {
        const settlementId = cmd.settlementId || cmd.locationId || s.logistics.activeSiege?.settlementId;
        const siege = settlementId && s.logistics.activeSieges?.[settlementId];
        const side = cmd.side === 'defender' ? 'defender' : 'attacker';
        if (cmd.engineerId !== 'tavian_rusk') {
          commandApplied = false;
          feedback = 'Only Tavian Rusk can perform the registered four-load siege assignment.';
          break;
        }
        if (!siege || siege.active === false) {
          commandApplied = false;
          feedback = 'Tavian Rusk can only be assigned to an active, named overland siege.';
          break;
        }
        if (siege.engineerId) {
          commandApplied = false;
          feedback = `${siege.settlementName} already has an engineer assigned; complete or lift that siege before reassigning.`;
          break;
        }
        const playerPolityId = s.logistics.playerParty?.polityId || 'garamov_domain';
        const assignedPolityId = side === 'defender' ? siege.polityId : siege.attackerPolityId;
        if (assignedPolityId !== playerPolityId) {
          commandApplied = false;
          feedback = `Tavian Rusk cannot be assigned to the opposing side at ${siege.settlementName}.`;
          break;
        }
        const costSM = 240;
        if ((s.economy.treasurySM || 0) < costSM) {
          commandApplied = false;
          feedback = `Tavian Rusk's four-load inspection requires ${costSM} SM.`;
          break;
        }
        applyTreasuryDelta(s.economy, -costSM);
        const assignedDay = Math.max(1, Math.floor(Number(s.meta?.totalDaysElapsed || 0)) + 1);
        siege.engineerId = 'tavian_rusk';
        siege.engineeringSide = side;
        siege.engineerAssignedDay = assignedDay;
        siege.engineerReadyDay = assignedDay + 1;
        siege.engineerMethod = 'four_load_survey';
        commandApplied = true;
        feedback = `Tavian Rusk assigned to the ${side} at ${siege.settlementName} (-240 SM). His four-load inspection is ready from Campaign Day ${siege.engineerReadyDay}; it adds no troops and does not confer command.`;
        this.logChronicle('Siege Engineering', feedback);
        this.emit('stateChanged', s);
        break;
      }

      case 'START_SIEGE': {
        const res = this.startOverlandSiege(
          cmd.settlementId || cmd.locationId || s.logistics.playerParty.locationId,
          {
            attackerPolityId: cmd.attackerPolityId || 'garamov_domain',
            skipPositionCheck: Boolean(cmd.skipPositionCheck)
          }
        );
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        break;
      }

      case 'ADVANCE_SIEGE_WORKS': {
        const res = this.advanceOverlandSiegeWorks(cmd.settlementId || cmd.locationId || s.logistics.playerParty.locationId, cmd.workType || 'timber_engines');
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        break;
      }

      case 'LIFT_SIEGE': {
        const res = this.liftOverlandSiege(cmd.settlementId || cmd.locationId || s.logistics.playerParty.locationId);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        break;
      }

      case 'SIEGE_OPERATION': {
        const res = this.executeSiegeOperation(
          cmd.settlementId || cmd.locationId || s.logistics.activeSiege?.settlementId || s.logistics.playerParty.locationId,
          cmd.operationType || 'tighten_investment'
        );
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        break;
      }

      case 'DISPATCH_SCOUT_RECON': {
        const targetId = cmd.targetNodeId || cmd.targetId || cmd.locationId || 'valedorn_city';
        const costSM = 180;
        if ((s.economy.treasurySM || 0) < costSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${costSM} SM required to dispatch mounted scout column).`;
          break;
        }
        applyTreasuryDelta(s.economy, -costSM);
        if (!s.intelligence) s.intelligence = {};
        if (!s.intelligence.verifiedRecon) s.intelligence.verifiedRecon = {};
        const node = this.graph.getNode(targetId) || CANON_SETTLEMENTS.find(x => x.id === targetId);
        const day = (s.meta?.totalDaysElapsed || 0) + 1;
        const speedKmDay = s.weather?.isWinter ? 52 : 70;
        const nearbyParties = (s.parties || []).filter(p => p.locationId === targetId || p.targetNodeId === targetId);
        const liveGarrisonEst = getLiveGarrisonStrength(s, targetId, node?.garrison || 400);
        s.intelligence.verifiedRecon[targetId] = {
          locationId: targetId,
          locationName: node?.name || targetId,
          verifiedDay: day,
          speedKmDay,
          garrisonEstimate: liveGarrisonEst,
          spottedForces: nearbyParties.length,
          status: 'CONFIRMED',
          doctrineNote: nearbyParties.length
            ? `${nearbyParties.length} active column(s) verified along approaches.`
            : 'No hostile vanguard columns hidden along surveyed road approaches.'
        };
        feedback = `Odran Voss dispatched mounted scouts (${speedKmDay} km/day) to ${node?.name || targetId}: Fog-of-War lifted (Confirmed garrison ~${liveGarrisonEst.toLocaleString()}).`;
        this.logChronicle('Reconnaissance', feedback);
        this.awardSkillXp('espionage', 12);
        break;
      }

      case 'PLANT_FALSE_INTELLIGENCE': {
        const costSM = 280;
        if ((s.economy.treasurySM || 0) < costSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${costSM} SM required for deceptive cipher operation).`;
          break;
        }
        applyTreasuryDelta(s.economy, -costSM);
        const day = (s.meta?.totalDaysElapsed || 0) + 1;
        if (!s.intelligence) s.intelligence = {};
        if (!Array.isArray(s.intelligence.deceptionOps)) s.intelligence.deceptionOps = [];
        const baitId = `bait_canary_d${day}_${s.intelligence.deceptionOps.length + 1}`;
        s.intelligence.deceptionOps.unshift({
          id: baitId,
          day,
          targetPolityId: cmd.targetPolityId || 'valedorn',
          label: cmd.label || 'Canary Winter Granary & Muster Ledger',
          status: 'active',
          leakedToVeiledCourt: true
        });
        if (!s.politics.cassianInquiry) s.politics.cassianInquiry = { stage: 'suspicion', collectedEvidence: [] };
        if (!Array.isArray(s.politics.cassianInquiry.collectedEvidence)) s.politics.cassianInquiry.collectedEvidence = [];
        if (!s.politics.cassianInquiry.collectedEvidence.includes(baitId)) {
          s.politics.cassianInquiry.collectedEvidence.push(baitId);
        }
        const domPol = s.livingRealm?.polityPolitics?.garamov_domain;
        if (domPol) domPol.conspiracyPressure = Math.max(0, (domPol.conspiracyPressure || 15) - 5);
        feedback = `Deceptive canary dispatch planted through Upper Keep channels (280 SM): Odran Voss logged empirical leak telemetry (${s.politics.cassianInquiry.collectedEvidence.length} Case Board token(s) corroborated).`;
        this.logChronicle('Counter-Intelligence', feedback);
        this.awardSkillXp('espionage', 18);
        break;
      }

      case 'INTERDICT_SUPPLY_CORRIDOR': {
        const targetId = cmd.targetNodeId || cmd.settlementId || 'valedorn_city';
        const costSM = 220;
        if ((s.economy.treasurySM || 0) < costSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${costSM} SM required to dispatch outrider supply-interdiction detachment).`;
          break;
        }
        applyTreasuryDelta(s.economy, -costSM);
        const day = (s.meta?.totalDaysElapsed || 0) + 1;
        if (!Array.isArray(s.logistics.supplyInterdictions)) s.logistics.supplyInterdictions = [];
        const node = this.graph.getNode(targetId) || CANON_SETTLEMENTS.find(x => x.id === targetId);
        const siege = s.logistics.activeSieges?.[targetId];
        if (siege && siege.active) {
          siege.defenderGranaryDays = Math.max(0, (siege.defenderGranaryDays || 14) - 5);
          siege.defenderMoralePct = Math.max(15, (siege.defenderMoralePct || 70) - 9);
        }
        s.logistics.supplyInterdictions.unshift({
          id: `interdict_${targetId}_d${day}`,
          day,
          targetNodeId: targetId,
          targetName: node?.name || targetId,
          daysRemaining: 10
        });
        if (s.logistics.supplyInterdictions.length > 12) s.logistics.supplyInterdictions.length = 12;
        feedback = `Black Banner outriders interdicted supply corridors feeding ${node?.name || targetId} (-220 SM · 10-day convoy cut${siege?.active ? ', -5d defender granary & -9% morale' : ''}).`;
        this.logChronicle('Military Logistics', feedback, [
          `Decree: Supply-Corridor Interdiction (${node?.name || targetId})`,
          `Immediate: -220 SM · 10-day corridor blockade`,
          `Downstream: Starves hostile garrisons & shifts siege surrender leverage`
        ]);
        this.awardSkillXp('warfare', 14);
        break;
      }

      case 'CROSS_REFERENCE_EVIDENCE': {
        const day = (s.meta?.totalDaysElapsed || 0) + 1;
        const reconCount = Object.keys(s.intelligence?.verifiedRecon || {}).length;
        const deceptionCount = (s.intelligence?.deceptionOps || []).length;
        const caseTokens = (s.politics?.cassianInquiry?.collectedEvidence || []).length;
        const totalCorroborated = reconCount + deceptionCount + caseTokens;
        if (totalCorroborated < 1) {
          commandApplied = false;
          feedback = 'No verified scout recon or cipher tokens yet — dispatch Odran Voss scouts or run a cipher sweep first.';
          break;
        }
        if (!s.politics.verifiedWarrants) s.politics.verifiedWarrants = [];
        const warrantId = `warrant_case_d${day}_${s.politics.verifiedWarrants.length + 1}`;
        s.politics.verifiedWarrants.unshift({
          id: warrantId,
          day,
          corroboratedSources: totalCorroborated,
          summary: `Corroborated ${totalCorroborated} epistemic source(s) (Recon: ${reconCount}, Cipher/Canary: ${deceptionCount}, Case Tokens: ${caseTokens})`
        });
        s.politics.legitimacy = Math.min(100, (s.politics.legitimacy || 72) + 2);
        feedback = `Evidence Cross-Referenced: Sealed Verified Chancery Warrant (${totalCorroborated} corroborated source(s) · +2 Legitimacy · Unlocks stronger Parley & Elector leverage).`;
        this.logChronicle('Investigation', feedback, [
          `Investigation: Cross-Referenced ${totalCorroborated} Epistemic Token(s)`,
          `Immediate: +2 Legitimacy · Sealed Verified Warrant`,
          `Downstream: Strengthens evidence-gated Parley confrontations & Electoral standing`
        ]);
        this.awardSkillXp('espionage', 16);
        break;
      }

      case 'ADJUDICATE_CAPTIVES': {
        const ruling = String(cmd.ruling || 'parole_under_oath');
        const held = Math.max(0, Number(s.logistics.captivesHeld ?? s.lastResolvedBattleAftermath?.prisonersCaptured ?? 0));
        if (held <= 0) {
          commandApplied = false;
          feedback = 'No captured enemy commanders or soldiers are currently held for adjudication.';
          break;
        }
        const day = (s.meta?.totalDaysElapsed || 0) + 1;
        s.logistics.captivesHeld = 0;
        if (!Array.isArray(s.politics.captiveRulings)) s.politics.captiveRulings = [];
        if (ruling === 'ransom') {
          const payout = Math.max(650, held * 120);
          applyTreasuryDelta(s.economy, payout);
          s.politics.captiveRulings.unshift({ day, ruling, captives: held, payoutSM: payout });
          feedback = `Captive Jurisprudence (Ransom): ${held} captive(s) ransomed under sealed receipt (+${payout.toLocaleString()} SM).`;
        } else if (ruling === 'sovereign_law_trial') {
          const domPol = s.livingRealm?.polityPolitics?.garamov_domain;
          if (domPol) {
            domPol.legitimacy = Math.min(100, (domPol.legitimacy ?? 84) + 4);
            domPol.conspiracyPressure = Math.max(0, (domPol.conspiracyPressure ?? 15) - 5);
          }
          s.politics.captiveRulings.unshift({ day, ruling, captives: held, legitimacyDelta: 4 });
          feedback = `Captive Jurisprudence (Sovereign Law Trial): ${held} prisoner(s) tried publicly under First Compact statute (+4 Domain Legitimacy, -5 Conspiracy Pressure).`;
        } else {
          // parole_under_oath
          const aurelian = s.npcMemories?.aurelian_ix;
          if (aurelian) {
            aurelian.respect = Math.min(100, (aurelian.respect ?? 60) + 5);
            aurelian.trust = Math.min(100, (aurelian.trust ?? 55) + 3);
          }
          s.politics.captiveRulings.unshift({ day, ruling: 'parole_under_oath', captives: held, honourBonus: true });
          feedback = `Captive Jurisprudence (Parole Under Oath): ${held} prisoner(s) paroled on sworn non-aggression bond (+5 Respect & +3 Trust with High Prelate Aurelian IX).`;
        }
        this.logChronicle('Sovereign Jurisprudence', feedback);
        this.awardSkillXp('stewardship', 15);
        break;
      }

      case 'RESPOND_TO_DISPATCH': {
        const dispatchId = String(cmd.dispatchId || '').trim();
        const responseType = String(cmd.responseType || 'acknowledge').trim();
        const title = String(cmd.title || dispatchId).trim();
        const senderId = cmd.senderId ? String(cmd.senderId) : null;
        if (!dispatchId) {
          commandApplied = false;
          feedback = 'Invalid dispatch reference.';
          break;
        }
        if (!s.dispatchResponses || typeof s.dispatchResponses !== 'object') {
          s.dispatchResponses = {};
        }
        const existing = s.dispatchResponses[dispatchId];
        const day = (s.meta?.totalDaysElapsed || 0) + 1;

        if (existing && existing.action === responseType) {
          commandApplied = false;
          isDuplicate = true;
          feedback = `Dispatch already handled (${existing.label} on Day ${existing.day}).`;
          break;
        }

        if (responseType === 'acknowledge') {
          s.dispatchResponses[dispatchId] = {
            action: 'acknowledge',
            label: 'Acknowledged & Filed',
            day,
            verified: Boolean(existing?.verified)
          };
          feedback = `Dispatch "${title}" acknowledged and filed in the Blackthorne ledger.`;
          this.logChronicle('Royal Dispatch', feedback);
        } else if (responseType === 'counter_courier') {
          const costSM = 80;
          if ((s.economy.treasurySM || 0) < costSM) {
            commandApplied = false;
            feedback = `Insufficient treasury (${costSM} SM required to dispatch an official counter-courier).`;
            break;
          }
          s.economy.treasurySM -= costSM;
          s.dispatchResponses[dispatchId] = {
            action: 'counter_courier',
            label: 'Counter-Courier Dispatched',
            day,
            verified: Boolean(existing?.verified),
            senderId
          };
          if (senderId && s.livingRealm) {
            recordDirectedRelationshipDelta(
              s,
              senderId,
              'eldar_garamov',
              { trust: 1, respect: 2 },
              { label: `Counter-Courier: ${title}`, axis: 'respect', delta: 2, decayPerMonth: 1 }
            );
          }
          this.awardSkillXp('diplomacy', 8);
          feedback = `Dispatched sealed Garamov counter-courier for "${title}" (-${costSM} SM).`;
          this.logChronicle('Counter-Courier', feedback);
        } else if (responseType === 'alert_black_banner') {
          const costSM = 120;
          if ((s.economy.treasurySM || 0) < costSM) {
            commandApplied = false;
            feedback = `Insufficient treasury (${costSM} SM required for Black Banner watch-station alert).`;
            break;
          }
          s.economy.treasurySM -= costSM;
          if (s.logistics?.blackBanner) {
            s.logistics.blackBanner.morale = Math.min(100, (s.logistics.blackBanner.morale ?? 94) + 2);
          }
          for (const seatId of ['blackthorne_keep', 'frostgate']) {
            const seatState = s.livingRealm?.settlementStates?.[seatId];
            if (seatState) {
              seatState.garrisonReadiness = Math.min(100, (seatState.garrisonReadiness ?? 80) + 4);
            }
          }
          s.dispatchResponses[dispatchId] = {
            action: 'alert_black_banner',
            label: 'Black Banner Alerted',
            day,
            verified: Boolean(existing?.verified)
          };
          this.awardSkillXp('black_banner', 8);
          feedback = `Placed Black Banner & Frostgate watch stations on heightened alert for "${title}" (-${costSM} SM, +2 Morale, +4 Frontier Readiness).`;
          this.logChronicle('Black Banner Alert', feedback);
        } else if (responseType === 'verify_intel') {
          const costSM = 150;
          if ((s.economy.treasurySM || 0) < costSM) {
            commandApplied = false;
            feedback = `Insufficient treasury (${costSM} SM required for Odran Voss scout verification).`;
            break;
          }
          s.economy.treasurySM -= costSM;
          s.dispatchResponses[dispatchId] = {
            action: 'verify_intel',
            label: 'Verified by Scouts',
            day,
            verified: true
          };
          this.awardSkillXp('roguery', 10);
          feedback = `Odran Voss's outriders verified "${title}" — intelligence status promoted to Confirmed (-${costSM} SM).`;
          this.logChronicle('Intelligence Verification', feedback);
        } else {
          commandApplied = false;
          feedback = `Unknown dispatch action: ${responseType}`;
        }
        break;
      }

      case 'RESOLVE_DILEMMA': {
        const active = s.politics.activeDilemma;
        if (!active || cmd.eventId !== active.id) {
          commandApplied = false;
          feedback = 'No matching active dilemma to resolve.';
          break;
        }
        if (!Array.isArray(s.politics.resolvedEventIds)) s.politics.resolvedEventIds = [];
        if (s.politics.resolvedEventIds.includes(active.id)) {
          s.politics.activeDilemma = null;
          commandApplied = false;
          isDuplicate = true;
          feedback = 'Dilemma already resolved.';
          break;
        }
        if (!hasRequiredStoryFlag(s.politics.storyFlags, active.requiresFlag)) {
          commandApplied = false;
          feedback = 'Prerequisite story arc stage not yet completed.';
          break;
        }
        const choice = active.choices?.find(c => c.id === cmd.choiceId);
        if (!choice) {
          commandApplied = false;
          feedback = 'Invalid dilemma choice.';
          break;
        }
        const eff = choice.effects || {};
        let campaignTreasuryDelta = Number(eff.treasurySM || 0);
        if (eff.warCampaignAction?.campaignId === 'war_four_ledgers'
            && Number(eff.warCampaignAction.stage) === 3
            && Number(eff.warCampaignAction.choiceIndex) === 1) {
          const campaignRecord = s.politics.warCampaigns?.find(item => item.id === 'war_four_ledgers');
          const depositPaid = campaignRecord?.stageHistory?.some(stage => stage.stage === 1 && stage.choiceIndex === 1);
          if (depositPaid) campaignTreasuryDelta = -650;
        }
        if (campaignTreasuryDelta < 0 && s.economy.treasurySM + campaignTreasuryDelta < 0) {
          commandApplied = false;
          feedback = `Insufficient treasury (${s.economy.treasurySM.toLocaleString()} SM available; ${Math.abs(campaignTreasuryDelta).toLocaleString()} SM required).`;
          break;
        }
        let campaignBattlePayload = null;
        if (eff.warCampaignAction) {
          const campaignResult = applyWarCampaignStageAction(
            s,
            eff.warCampaignAction,
            (s.meta.totalDaysElapsed || 0) + 1,
            warSpec => this.declareWar(warSpec.defenderPolityId, {
              attackerPolityId: warSpec.attackerPolityId,
              casusBelli: warSpec.casusBelli,
              warGoals: warSpec.warGoals,
              warId: warSpec.id,
              name: warSpec.name
            })
          );
          if (!campaignResult.ok) {
            commandApplied = false;
            feedback = campaignResult.reason || 'War campaign stage could not be recorded.';
            break;
          }
          campaignBattlePayload = campaignResult.battle || null;
          this.logChronicle('War Campaign', campaignResult.message);
        }
        if (campaignTreasuryDelta) s.economy.treasurySM = Math.max(0, s.economy.treasurySM + campaignTreasuryDelta);
        if (eff.grainStoresT) {
          const cap = s.economy.grainCapacityT || 2600;
          s.economy.grainStoresT = Math.max(0, Math.min(cap, (s.economy.grainStoresT || 0) + eff.grainStoresT));
        }
        if (eff.pendingGrainImportsT) {
          s.economy.pendingGrainImportsT = Math.max(0, (s.economy.pendingGrainImportsT || 0) + eff.pendingGrainImportsT);
        }
        if (eff.settlementDelta && s.livingRealm) {
          const changes = Array.isArray(eff.settlementDelta) ? eff.settlementDelta : [eff.settlementDelta];
          for (const change of changes) {
            const settlement = change?.id
              ? (s.livingRealm.settlementStates?.[change.id]
                || ensureGeneratedAuthoredSettlementDynamics(s, this.graph, change.id))
              : null;
            if (!settlement) continue;
            const settlementBounds = {
              unrest: [0, 100],
              scarcityLevel: [0, 100],
              garrisonReadiness: [0, 100],
              foodBalanceT: [0, 1000000],
              manpowerPool: [0, 1000000],
              tradeIntegrity: [0, 100],
              commercialActivity: [0, 200],
              harvestYieldRatio: [0.4, 1.3]
            };
            for (const [field, [minimum, maximum]] of Object.entries(settlementBounds)) {
              if (Number.isFinite(Number(change[field]))) {
                settlement[field] = Math.max(minimum, Math.min(maximum, Number(settlement[field] || 0) + Number(change[field])));
              }
            }
          }
        }
        if (eff.routeDelta && s.livingRealm?.tradeRoutes) {
          const route = s.livingRealm.tradeRoutes.find(item => item?.id === eff.routeDelta.id);
          if (route) {
            route.currentFlowRatio = Math.max(0, Math.min(1, Number(((route.currentFlowRatio ?? 1) + Number(eff.routeDelta.flowRatioDelta || 0)).toFixed(3))));
            if (route.currentFlowRatio >= 0.72 && (route.status === 'disrupted' || route.status === 'blockaded')) route.status = 'open';
          }
        }

        if (eff.polityDelta && s.livingRealm?.polityPolitics) {
          const polity = s.livingRealm.polityPolitics[eff.polityDelta.id];
          if (polity) {
            const fields = {
              legitimacyDelta: 'legitimacy',
              warExhaustionDelta: 'warExhaustion',
              treasurySolvencyDelta: 'treasurySolvency',
              conspiracyPressureDelta: 'conspiracyPressure',
              vassalLoyaltyAvgDelta: 'vassalLoyaltyAvg'
            };
            for (const [deltaField, stateField] of Object.entries(fields)) {
              if (Number.isFinite(Number(eff.polityDelta[deltaField]))) {
                polity[stateField] = Math.max(0, Math.min(100, Number(polity[stateField] ?? 0) + Number(eff.polityDelta[deltaField])));
              }
            }
          }
        }

        if (eff.institutionDelta && s.livingRealm) {
          const change = eff.institutionDelta;
          const governance = s.livingRealm.governedContinent?.settlementGovernance?.[change.settlementId];
          if (governance) {
            if (!Array.isArray(governance.institutions)) governance.institutions = [];
            const institutionType = change.institutionType || 'court';
            const settlementName = change.settlementName
              || s.livingRealm.settlementStates?.[change.settlementId]?.name
              || this.graph?.getNode?.(change.settlementId)?.name
              || change.settlementId;
            const institution = governance.institutions.find(item => item.type === institutionType)
              || (() => {
                const created = {
                  type: institutionType,
                  name: `${settlementName} ${String(institutionType).replace(/_/g, ' ')}`,
                  healthPct: 72,
                  staffingPct: 72,
                  pressureState: 'steady'
                };
                governance.institutions.push(created);
                return created;
              })();
            if (!String(institution.name || '').includes(settlementName)) {
              institution.name = `${settlementName} ${String(institutionType).replace(/_/g, ' ')}`;
            }
            for (const [deltaField, stateField] of [['healthPctDelta', 'healthPct'], ['staffingPctDelta', 'staffingPct']]) {
              if (Number.isFinite(Number(change[deltaField]))) {
                institution[stateField] = Math.max(0, Math.min(100, Number(institution[stateField] ?? 72) + Number(change[deltaField])));
              }
            }
            institution.pressureState = institution.healthPct >= 72 ? 'steady' : institution.healthPct >= 48 ? 'strained' : 'imperiled';
            institution.lastAffectedDay = (s.meta.totalDaysElapsed || 0) + 1;
            institution.lastActorId = 'eldar_garamov';

            // Keep the settlement-local record synchronized with its governed-continent registry.
            const localDynamics = ensureGeneratedAuthoredSettlementDynamics(s, this.graph, change.settlementId);
            if (localDynamics) {
              if (!localDynamics.institutions || typeof localDynamics.institutions !== 'object') {
                localDynamics.institutions = {};
              }
              localDynamics.institutions[institutionType] = { ...institution };
            }

            const authorityFields = [
              ['authorityCompliancePctDelta', 'compliancePct'],
              ['authorityLegitimacyPctDelta', 'legitimacyPct']
            ];
            for (const [deltaField, stateField] of authorityFields) {
              if (Number.isFinite(Number(change[deltaField])) && governance.authority) {
                governance.authority[stateField] = Math.max(0, Math.min(100, Number(governance.authority[stateField] ?? 0) + Number(change[deltaField])));
              }
            }

            const infrastructureFields = new Set(['roadRepairPct', 'granaryConditionPct', 'wallConditionPct', 'crossingConditionPct']);
            if (infrastructureFields.has(change.infrastructureField) && Number.isFinite(Number(change.infrastructureDelta)) && governance.infrastructure) {
              const field = change.infrastructureField;
              governance.infrastructure[field] = Math.max(0, Math.min(100, Number(governance.infrastructure[field] ?? 0) + Number(change.infrastructureDelta)));
            }

            const localEconomyFields = [
              ['taxCompliancePctDelta', 'taxCompliancePct'],
              ['outputEfficiencyPctDelta', 'outputEfficiencyPct']
            ];
            for (const [deltaField, stateField] of localEconomyFields) {
              if (Number.isFinite(Number(change[deltaField])) && governance.localEconomy) {
                governance.localEconomy[stateField] = Math.max(0, Math.min(100, Number(governance.localEconomy[stateField] ?? 0) + Number(change[deltaField])));
              }
            }
          } else {
            applyGeneratedAuthoredInstitutionDelta(s, this.graph, change, (s.meta.totalDaysElapsed || 0) + 1);
          }
        }

        if (eff.militaryDelta) {
          const military = eff.militaryDelta;
          const banner = s.logistics?.blackBanner;
          if (banner && Number.isFinite(Number(military.blackBannerMoraleDelta))) {
            banner.morale = Math.max(10, Math.min(100, Number(banner.morale ?? 90) + Number(military.blackBannerMoraleDelta)));
          }
          if (banner && Number.isFinite(Number(military.operationalFatigueDelta))) {
            banner.operationalFatigue = Math.max(0, Math.min(100, Number(banner.operationalFatigue ?? 0) + Number(military.operationalFatigueDelta)));
          }
          const forces = s.logistics?.domainForces;
          if (forces && Number.isFinite(Number(military.reservistsCalledDelta))) {
            const reserveCap = Number.isFinite(Number(forces.reservistsMax)) ? Number(forces.reservistsMax) : Number(forces.reservistsCalled || 0);
            forces.reservistsCalled = Math.max(0, Math.min(reserveCap, Number(forces.reservistsCalled || 0) + Number(military.reservistsCalledDelta)));
            if (forces.reservistsCalled > 0 && Number(military.reservistsCalledDelta) > 0 && forces.reservistDaysActive === 0) {
              forces.reservistDaysActive = 1;
            }
          }
        }

        if (eff.domainOperationDelta) {
          applyGaramovDomainOperationDelta(s, eff.domainOperationDelta, {
            day: (s.meta.totalDaysElapsed || 0) + 1,
            eventId: active.id,
            title: active.title,
            choiceLabel: choice.label,
            location: active.location || s.logistics?.playerParty?.locationId || 'blackthorne_keep'
          });
        }
        if (eff.sovereignElectorDelta) {
          applySovereignElectorDelta(s, eff.sovereignElectorDelta, {
            day: (s.meta.totalDaysElapsed || 0) + 1,
            eventId: active.id,
            title: active.title,
            choiceLabel: choice.label,
            location: active.location || s.logistics?.playerParty?.locationId || 'valedorn'
          });
        }
        if (eff.blackfrostAction) {
          const blackfrostResult = applyBlackfrostStoryAction(s, eff.blackfrostAction);
          if (blackfrostResult.ok) this.logChronicle('Blackfrost Watch', blackfrostResult.message);
        }

        if (eff.independentCompanyDelta && s.livingRealm?.independentCompanies) {
          const delta = eff.independentCompanyDelta;
          const company = s.livingRealm.independentCompanies[delta.companyId];
          if (company) {
            if (['uncontracted', 'negotiating', 'contracted', 'suspended'].includes(delta.status)) company.status = delta.status;
            if (typeof delta.lastDecision === 'string') company.lastDecision = delta.lastDecision;
            if (Array.isArray(delta.activeContracts)) company.activeContracts = delta.activeContracts.map(item => ({ ...item }));
            if (Array.isArray(delta.pendingOffers)) company.pendingOffers = delta.pendingOffers.map(item => ({ ...item }));
            if (Array.isArray(delta.completedContracts)) {
              const known = new Set((company.completedContracts || []).map(item => item.id));
              company.completedContracts ||= [];
              for (const item of delta.completedContracts) if (item?.id && !known.has(item.id)) company.completedContracts.push({ ...item });
            }
            if (delta.finance && typeof delta.finance === 'object') {
              company.finances ||= {};
              for (const key of ['contractedValueSM', 'receivedPaymentSM', 'outstandingPaymentSM']) {
                const value = delta.finance[key];
                if (value === null || (Number.isFinite(Number(value)) && Number(value) >= 0)) company.finances[key] = value === null ? null : Number(value);
              }
            }
            company.lastDecisionDay = (s.meta?.totalDaysElapsed || 0) + 1;
          }
        }
        if (eff.npcGoalDelta && s.livingRealm?.npcAgents) {
          const delta = eff.npcGoalDelta;
          const goal = s.livingRealm.npcAgents[delta.id]?.goalStack?.find(item => item.id === delta.goalId);
          if (goal && Number.isFinite(Number(delta.weightDelta))) {
            goal.weight = Math.max(0, Math.min(100, Number(goal.weight ?? 50) + Number(delta.weightDelta)));
          }
        }
        if (eff.siegeDelta && s.logistics?.activeSieges) {
          const siege = Array.isArray(s.logistics.activeSieges)
            ? s.logistics.activeSieges.find(item => item && (item.settlementId || item.id) === eff.siegeDelta.settlementId)
            : s.logistics.activeSieges[eff.siegeDelta.settlementId];
          if (siege) {
            if (Number.isFinite(Number(eff.siegeDelta.wallIntegrityPct))) siege.wallIntegrityPct = Math.max(0, Math.min(100, Number(siege.wallIntegrityPct ?? 100) + Number(eff.siegeDelta.wallIntegrityPct)));
            if (Number.isFinite(Number(eff.siegeDelta.defenderGranaryDays))) siege.defenderGranaryDays = Math.max(0, Number(siege.defenderGranaryDays || 0) + Number(eff.siegeDelta.defenderGranaryDays));
            if (Number.isFinite(Number(eff.siegeDelta.attackerSupplyDays))) siege.attackerSupplyDays = Math.max(0, Number(siege.attackerSupplyDays || 0) + Number(eff.siegeDelta.attackerSupplyDays));
            if (Number.isFinite(Number(eff.siegeDelta.parleyAttempts))) siege.parleyAttempts = Math.max(0, Number(siege.parleyAttempts || 0) + Number(eff.siegeDelta.parleyAttempts));
          }
        }
        if (eff.honour) s.morality.honour = Math.max(-100, Math.min(100, s.morality.honour + eff.honour));
        if (eff.legality) s.morality.legality = Math.max(-100, Math.min(100, s.morality.legality + eff.legality));
        if (eff.dread) s.morality.dread = Math.max(-100, Math.min(100, s.morality.dread + eff.dread));
        if (eff.mercy) s.morality.mercy = Math.max(-100, Math.min(100, s.morality.mercy + eff.mercy));
        if (eff.bannerMorale) s.logistics.blackBanner.morale = Math.max(10, Math.min(100, s.logistics.blackBanner.morale + eff.bannerMorale));
        if (eff.skillPoints) s.skills.skillPoints = (s.skills.skillPoints || 0) + eff.skillPoints;
        if (eff.aliyaBond) s.politics.aliyaBond = Math.min(100, (s.politics.aliyaBond || 86) + eff.aliyaBond);
        if (eff.exposeVeiledLead || choice.id === 'corroborated_forensic_exposure' || choice.id === 'corroborated_indictment') {
          s.politics.veiledCourtExposed = true;
          if (choice.id === 'corroborated_forensic_exposure' || choice.id === 'corroborated_indictment') {
            if (s.npcMemories?.cassian_garamov) {
              s.npcMemories.cassian_garamov.trust = Math.min(s.npcMemories.cassian_garamov.trust ?? 50, 24);
            }
          }
        }
        if (eff.spyBoost) {
          let net = s.roguery.spyNetworks.find(n => n.targetId === eff.spyBoost.targetId);
          if (!net) {
            net = { targetId: eff.spyBoost.targetId, name: `${eff.spyBoost.targetId} Cipher Ring`, strength: 0, active: true };
            s.roguery.spyNetworks.push(net);
          }
          net.active = true;
          net.strength = Math.min(100, net.strength + eff.spyBoost.amount);
        }
        if (eff.delayParty && Array.isArray(s.parties)) {
          const p = s.parties.find(x => x.id === eff.delayParty.partyId);
          if (p) {
            p.delayedHours = (p.delayedHours || 0) + (eff.delayParty.hours || 24);
          }
        }
        if (eff.npcDelta && eff.npcDelta.id) {
          const nd = eff.npcDelta;
          const tDelta = Number(nd.trust) || 0;
          const sDelta = Number(nd.standing) || 0;
          const dDelta = Number(nd.deterrence) || 0;
          if (s.livingRealm) {
            recordDirectedRelationshipDelta(
              s,
              nd.id,
              'eldar_garamov',
              {
                trust: tDelta,
                standing: sDelta,
                deterrence: dDelta,
                respect: Math.round(sDelta * 0.5),
                fear: Math.round(dDelta * 0.6),
                rivalry: tDelta < 0 ? Math.abs(tDelta) : 0
              },
              {
                label: `${active.title}: ${choice.label}`,
                axis: tDelta < 0 ? 'rivalry' : 'trust',
                delta: tDelta + sDelta,
                decayPerMonth: 1
              }
            );
          } else {
            const rec = (s.npcMemories[nd.id] ||= { trust: 50, standing: 50, deterrence: 50, interactions: 0, memories: [] });
            rec.trust = Math.max(0, Math.min(100, (rec.trust ?? 50) + tDelta));
            rec.standing = Math.max(0, Math.min(100, (rec.standing ?? 50) + sDelta));
            rec.deterrence = Math.max(0, Math.min(100, (rec.deterrence ?? 50) + dDelta));
          }
        }
        if (eff.boostElectorId) {
          const el = s.politics.electors.find(x => x.id === eff.boostElectorId || x.characterId === eff.boostElectorId);
          if (el) {
            el.eldarSupport = Math.min(100, Math.max(70, (el.eldarSupport || 50) + 18));
            const domainLegitimacy = s.livingRealm?.polityPolitics?.garamov_domain?.legitimacy ?? 84;
            if (el.eldarSupport >= 70 && domainLegitimacy >= 70) {
              el.leaning = 'eldar_garamov';
            }
            if (el.characterId && s.livingRealm) {
              recordDirectedRelationshipDelta(
                s,
                el.characterId,
                'eldar_garamov',
                { trust: 8, respect: 10 },
                { label: `Electoral Compact: ${active.title}`, axis: 'trust', delta: 10, decayPerMonth: 0, permanent: true }
              );
            }
          }
        }
        if (!s.politics.storyFlags || typeof s.politics.storyFlags !== 'object') {
          s.politics.storyFlags = {};
        }
        if (eff.sealsEvidenceTag) {
          if (!s.politics.sealsInquiry) {
            s.politics.sealsInquiry = { stage1Evidence: null, stage2Chain: null, resolution: null, corroborationScore: 0, evidenceTags: [] };
          }
          const inq = s.politics.sealsInquiry;
          if (!Array.isArray(inq.evidenceTags)) inq.evidenceTags = [];
          if (!inq.evidenceTags.includes(eff.sealsEvidenceTag)) inq.evidenceTags.push(eff.sealsEvidenceTag);
          if (eff.sealsEvidenceTag.startsWith('seals_evidence_')) inq.stage1Evidence = eff.sealsEvidenceTag;
          else if (eff.sealsEvidenceTag.startsWith('seals_chain_')) inq.stage2Chain = eff.sealsEvidenceTag;
          else inq.resolution = eff.sealsEvidenceTag;
          inq.corroborationScore = inq.evidenceTags.length;
          s.politics.storyFlags[eff.sealsEvidenceTag] = true;
        }
        if (eff.cassianEvidence) {
          addCassianEvidencePiece(s, eff.cassianEvidence);
        }
        if (eff.cassianJudgment) {
          const evCheck = evaluateCassianEvidence(s);
          if (eff.cassianJudgment !== 'acquittal_insufficient_proof' && !evCheck.hasSufficientEvidence && !eff.allowUnverifiedJudgment) {
            addCassianEvidencePiece(s, {
              id: `ev_dilemma_seal_${active.id}`,
              kind: 'matching_seal',
              title: 'Counter-Seal Match Verified by Odran Voss',
              provenance: 'Frostgate Exchange Chancery',
              verified: true,
              confidence: 0.9
            });
          }
          confrontCassian(s, this.graph, { approach: eff.cassianConfrontStance || 'private_accountability', witnesses: ['aliya_jamiyeva'] });
          judgeCassian(s, this.graph, eff.cassianJudgment, { forceWithoutProof: Boolean(eff.allowUnverifiedJudgment) });
        }
        if (eff.veyraDecisionId) {
          resolveVeyraGrainResponse(s, this.graph, eff.veyraDecisionId, { witnessedDirectly: true });
        }
        if (eff.regencyReview && eff.regencyReview.decisionId && eff.regencyReview.resolution) {
          reviewAliyaRegencyDecision(s, eff.regencyReview.decisionId, eff.regencyReview.resolution);
        }
        if (eff.personalConsequence && Array.isArray(eff.personalConsequence.participants)) {
          recordPersonalConsequence(s, {
            eventId: eff.personalConsequence.eventId || `${active.id}_${choice.id}`,
            locationId: s.logistics?.playerParty?.locationId || 'blackthorne_keep',
            day: (s.meta.totalDaysElapsed || 0) + 1,
            historicalFact: eff.personalConsequence.historicalFact || `${active.title}: ${choice.label}`,
            tags: eff.personalConsequence.tags || ['dilemma'],
            participants: eff.personalConsequence.participants,
            graph: this.graph
          });
        }

        // Record the already-applied choice once. This is an audit trail only:
        // resource, relationship and evidence effects are not applied again.
        recordEldarDecision(s, {
          event: active,
          choice,
          day: (s.meta.totalDaysElapsed || 0) + 1
        });
        if (active.authoredDomain && active.chainId && Number.isInteger(active.stage) && eff.authoredOutcome) {
          if (!s.politics.authoredEventOutcomes || typeof s.politics.authoredEventOutcomes !== 'object') {
            s.politics.authoredEventOutcomes = {};
          }
          if (!s.politics.authoredEventOutcomes[active.chainId] || typeof s.politics.authoredEventOutcomes[active.chainId] !== 'object') {
            s.politics.authoredEventOutcomes[active.chainId] = {};
          }
          s.politics.authoredEventOutcomes[active.chainId][String(active.stage)] = {
            eventId: active.id,
            choiceId: choice.id,
            choiceLabel: choice.label,
            day: (s.meta.totalDaysElapsed || 0) + 1,
            profile: eff.authoredOutcome,
            observed: captureAuthoredEventOutcome(s, eff.authoredOutcome)
          };
        }

        const flagKey = choice.setsFlag || eff.setsFlag || null;
        if (flagKey) {
          s.politics.storyFlags[flagKey] = true;
        }
        if (active.campaignEngine && active.recurrenceKey) {
          s.politics.storyFlags[`campaign:${active.recurrenceKey}:${choice.id}`] = true;
        } else {
          s.politics.storyFlags[`${active.id}:${choice.id}`] = true;
        }
        recalculateBudgetProjection(s.economy, s.logistics, s.academy);
        if (active.campaignEngine) {
          recordCampaignDilemmaResolution(s, active, choice.id, (s.meta.totalDaysElapsed || 0) + 1);
        } else {
          s.politics.resolvedEventIds.push(active.id);
        }
        s.politics.lastEventDay = (s.meta.totalDaysElapsed || 0) + 1;
        s.politics.activeDilemma = null;
        feedback = eff.chronicle || `${active.title}: ${choice.label}`;
        this.logChronicle('Royal Dilemma', feedback);
        if (campaignBattlePayload) {
          s.politics.pendingCampaignBattle = {
            campaignId: campaignBattlePayload.campaignId,
            stage: campaignBattlePayload.campaignStage,
            battleId: campaignBattlePayload.battleId,
            locationId: campaignBattlePayload.locationId,
            enemyPolityId: campaignBattlePayload.enemyPolityId,
            title: campaignBattlePayload.battleTitle,
            status: 'in_progress'
          };
          this.emit('launchFrontierBattle', campaignBattlePayload);
        }
        this.awardSkillXp('compact_law', 10);
        this.evaluateCampaignEndings();
        break;
      }

      case 'ADD_CASSIAN_EVIDENCE': {
        const added = addCassianEvidencePiece(s, cmd.evidence || cmd.spec || {});
        commandApplied = Boolean(added.added);
        feedback = added.added
          ? `Logged inquiry evidence (${added.evaluation.distinctVerifiedKinds.length} distinct verified source(s)): ${cmd.evidence?.title || 'Cipher Dossier'}.`
          : 'Evidence piece already logged in the Cassian inquiry.';
        if (commandApplied) {
          this.logChronicle('Cassian Inquiry', feedback);
          this.awardSkillXp('espionage', 8);
        }
        break;
      }

      case 'CONFRONT_CASSIAN': {
        const res = confrontCassian(s, this.graph, {
          approach: cmd.stance || cmd.approach || 'private_accountability',
          witnesses: Array.isArray(cmd.witnessIds) ? cmd.witnessIds : []
        });
        commandApplied = true;
        feedback = res.reply;
        this.logChronicle('Cassian Inquiry', `${res.confessed ? 'Confession recorded' : 'Accountability pressed'}: ${res.reply}`);
        this.awardSkillXp('espionage', 10);
        break;
      }

      case 'JUDGE_CASSIAN': {
        const res = judgeCassian(s, this.graph, cmd.disposition || 'household_confinement', {
          forceWithoutProof: Boolean(cmd.forceWithoutProof)
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Sovereign Justice', res.message);
          this.awardSkillXp('compact_law', 14);
          this.evaluateCampaignEndings();
        }
        break;
      }

      case 'REVIEW_REGENCY_DECISION': {
        const res = reviewAliyaRegencyDecision(s, cmd.decisionId, cmd.resolution || 'accept_stewardship');
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Regency Council', res.message);
          this.awardSkillXp('stewardship', 10);
        }
        break;
      }

      case 'RESOLVE_VEYRA_CRISIS': {
        const res = resolveVeyraGrainResponse(s, this.graph, cmd.decisionId || 'merchant_hoarding_audit', {
          witnessedDirectly: cmd.witnessedDirectly !== false
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Winter Granaries', res.message);
          this.awardSkillXp('stewardship', 12);
        }
        break;
      }

      case 'RESOLVE_ANOMALY': {
        const res = resolveIntelligenceAnomaly(s, this.graph, cmd.anomalyId, cmd.decision || cmd.resolution || 'confront_privately');
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          this.logChronicle('Intelligence', res.message);
          this.awardSkillXp('espionage', 16);
          this.evaluateCampaignEndings();
        }
        break;
      }

      case 'RESOLVE_FRONTIER_INTERCEPTION': {
        const activeInt = s.politics.activeFrontierInterception;
        if (!activeInt || (cmd.interceptionId && activeInt.id !== cmd.interceptionId)) {
          commandApplied = false;
          feedback = 'No matching frontier interception warrant is pending.';
          break;
        }
        const choice = cmd.decision || 'escort_frostgate';
        const party = (s.parties || []).find(p => p.id === activeInt.partyId);
        const day = (s.meta.totalDaysElapsed || 0) + 1;
        s.politics.frontierInterceptionCooldowns = s.politics.frontierInterceptionCooldowns || {};
        s.politics.frontierInterceptionCooldowns[activeInt.polityId] = day + 10;
        s.politics.activeFrontierInterception = null;

        if (choice === 'escort_frostgate') {
          const frost = this.graph.getNode('frostgate');
          if (party && frost) {
            party.currentNodeId = 'frostgate';
            party.locationId = 'frostgate';
            party.x = frost.x;
            party.y = frost.y;
            party.route = [];
            party.targetNodeId = null;
          }
          s.morality.legality = Math.min(100, (s.morality.legality || 56) + 4);
          s.morality.honour = Math.min(100, (s.morality.honour || 42) + 2);
          feedback = `Frontier Wardens escorted ${activeInt.partyName} peacefully to Frostgate Outer Hall (+4 Legality, +2 Honour).`;
          this.logChronicle('Closed Frontier', feedback);
        } else if (choice === 'issue_temp_writ') {
          const tariffSM = 750;
          s.economy.treasurySM = (s.economy.treasurySM || 0) + tariffSM;
          if (!Array.isArray(s.politics.domainPermits)) s.politics.domainPermits = [];
          if (!s.politics.domainPermits.includes(activeInt.polityId)) {
            s.politics.domainPermits.push(activeInt.polityId);
          }
          s.politics.writs = Array.isArray(s.politics.writs) ? s.politics.writs : [];
          s.politics.writs.unshift({
            id: `writ_temp_d${day}_h${s.meta.totalHoursElapsed || 0}_${s.politics.writs.length + 1}`,
            recipientName: activeInt.partyName,
            polityId: activeInt.polityId,
            crossingId: activeInt.nodeId,
            durationDays: 7,
            tariffPct: 15,
            granted: true,
            issuedDay: day
          });
          feedback = `Issued 7-day Temporary Transit Writ with 15% border tariff (+${tariffSM} SM) to ${activeInt.partyName}.`;
          this.logChronicle('Compact Writ', feedback);
        } else if (choice === 'enforce_black_warrant') {
          s.morality.dread = Math.min(100, (s.morality.dread || 18) + 6);
          s.morality.legality = Math.min(100, (s.morality.legality || 56) + 3);
          feedback = `Black Warrant enforced by arms against ${activeInt.partyName} at ${activeInt.nodeName}!`;
          this.logChronicle('Closed Frontier', feedback);
          this.emit('launchFrontierBattle', {
            scenarioId: 'frostgate_pass',
            locationId: activeInt.nodeId,
            enemyPolityId: activeInt.polityId,
            partyId: activeInt.partyId
          });
        } else {
          commandApplied = false;
          feedback = `Unknown frontier interception decision: ${choice}`;
          break;
        }
        this.awardSkillXp('compact_law', 12);
        break;
      }

      case 'GOVERN_SETTLEMENT_ACTION': {
        const res = executePlayerGovernanceAction(s, this.graph, cmd);
        commandApplied = Boolean(res.ok);
        feedback = res.message;
        if (res.ok) {
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
          if (s.livingRealm) {
            runProductionEconomyPass(s, this.graph, { priceAndFlowSyncOnly: true });
          }
          const xpDisc = cmd.actionId === 'grant_civic_relief' || cmd.actionId === 'resolve_local_crisis'
            ? 'compact_law'
            : cmd.actionId === 'inspect_audit'
              ? 'diplomacy'
              : 'stewardship';
          this.awardSkillXp(xpDisc, 10);
          this.logChronicle('Civic Governance', res.message);
          this.evaluateCampaignEndings();
        }
        break;
      }

      case 'DECLARE_WAR': {
        const res = this.declareWar(cmd.defenderPolityId || cmd.targetPolityId, {
          attackerPolityId: cmd.attackerPolityId || 'garamov_domain',
          casusBelli: cmd.casusBelli,
          warGoals: cmd.warGoals,
          warId: cmd.warId,
          name: cmd.name
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        break;
      }

      case 'SEAL_PEACE_TREATY':
      case 'PROPOSE_PEACE': {
        const res = this.proposePeaceSettlement(cmd.warId, cmd.terms || cmd);
        commandApplied = Boolean(res.ok);
        isDuplicate = Boolean(res.duplicate);
        feedback = res.message || res.reason;
        break;
      }

      case 'LIBERATE_HOLDING': {
        const res = this.liberateHolding(
          cmd.settlementId || cmd.locationId,
          cmd.polityId || cmd.actorPolityId || 'garamov_domain',
          { method: cmd.method || 'recapture' }
        );
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        break;
      }

      case 'APPLY_SUCCESSION': {
        const res = this.applySuccessionOrVassalage(cmd.polityId, cmd);
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        break;
      }

      case 'CALL_ALLY_TO_WAR': {
        const res = callAllyToWar(s, this.graph, cmd.warId, cmd.allyPolityId, cmd.callerPolityId || 'garamov_domain');
        commandApplied = Boolean(res.ok);
        isDuplicate = Boolean(res.duplicate);
        feedback = res.message || res.reason;
        if (res.ok) {
          recordTerritorialCausalEvent(s, this.graph, {
            type: 'CALL_ALLY_TO_WAR',
            title: `Call to Arms Honored: ${cmd.allyPolityId}`,
            summary: res.message,
            originNodeId: s.logistics?.playerParty?.locationId || 'blackthorne_keep',
            affectedEntities: ['garamov_domain', cmd.allyPolityId],
            stateMutations: [`activeWars.${cmd.warId}.allies+=${cmd.allyPolityId}`]
          });
          this.logChronicle('War Diplomacy', res.message);
          this.markDirty(DIRTY_POLITICS | DIRTY_MAP | DIRTY_CHRONICLE);
        }
        break;
      }

      case 'ADJUST_OCCUPATION_GARRISON': {
        const res = adjustOccupationGarrison(s, this.graph, cmd.settlementId || cmd.locationId, cmd.delta, 'garamov_domain');
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        if (res.ok) {
          this.logChronicle('Occupation', res.message);
          this.markDirty(DIRTY_LOGISTICS | DIRTY_MAP | DIRTY_ECONOMY);
        }
        break;
      }

      case 'APPOINT_STEWARD': {
        const sid = cmd.settlementId || cmd.locationId || s.logistics?.playerParty?.locationId;
        const tStatus = selectTerritorialStatus(s, sid, this.graph);
        const lr = s.livingRealm;
        if (!tStatus || !lr) {
          commandApplied = false;
          feedback = 'Cannot appoint a steward: settlement record not found.';
          break;
        }
        const playerPol = s.player?.polityId || 'garamov_domain';
        const isControlled = tStatus.legalOwnerId === playerPol || (tStatus.isOccupied && tStatus.occupierId === playerPol);
        if (!isControlled) {
          commandApplied = false;
          feedback = `Cannot appoint an interim steward at ${tStatus.name}: holding is neither sovereign Garamov land nor under Black Banner occupation.`;
          break;
        }
        const stipendSM = 120;
        const curTreasury = Number(s.economy?.treasurySM || 0);
        if (curTreasury < stipendSM) {
          commandApplied = false;
          feedback = `Insufficient treasury (${Math.round(curTreasury)} SM) — sealing an interim stewardship charter requires ${stipendSM} SM.`;
          break;
        }
        const dayNum = Math.max(1, Math.floor(Number(s.meta?.totalDaysElapsed || 0)) + 1);
        const isOcc = Boolean(tStatus.isOccupied && tStatus.occupierId === playerPol);
        const stewardName = cmd.stewardName || (isOcc ? 'Provost-Steward Halen Thorne' : 'Bailiff-Steward Maren Ashwood');
        applyTreasuryDelta(s.economy, -stipendSM);
        let targetRec = lr.settlementStates?.[sid] || null;
        let stateKeyPrefix = 'settlementStates';
        if (!targetRec) {
          if (!lr.generatedTerritorialOverrides || typeof lr.generatedTerritorialOverrides !== 'object') {
            lr.generatedTerritorialOverrides = {};
          }
          targetRec = lr.generatedTerritorialOverrides[sid] || (lr.generatedTerritorialOverrides[sid] = {
            ownerPolityId: tStatus.legalOwnerId,
            controllerPolityId: tStatus.controllerId,
            occupation: null
          });
          stateKeyPrefix = 'generatedTerritorialOverrides';
        }
        targetRec.interimSteward = {
          name: stewardName,
          appointedDay: dayNum,
          kind: isOcc ? 'military_occupation_steward' : 'domain_bailiff',
          polityId: playerPol
        };
        if (targetRec.occupation && typeof targetRec.occupation === 'object') {
          targetRec.occupation.resistancePct = Math.max(0, Math.round(Number(targetRec.occupation.resistancePct || 0) - 14));
          targetRec.occupation.stewardName = stewardName;
        }
        if (Number.isFinite(targetRec.unrest)) {
          targetRec.unrest = Math.max(0, Math.round(targetRec.unrest - 10));
        }
        bumpTerritorialRevision(s);
        recalculateBudgetProjection(s.economy, s.logistics, computeTerritorialFiscalImpact(s, playerPol), s.academy);
        commandApplied = true;
        feedback = `${stewardName} appointed at ${tStatus.name} (-${stipendSM} SM). Local unrest and occupation friction reduced.`;
        recordTerritorialCausalEvent(s, this.graph, {
          type: 'APPOINT_STEWARD',
          title: `Steward Appointed at ${tStatus.name}`,
          summary: feedback,
          originNodeId: sid,
          affectedEntities: [playerPol, tStatus.legalOwnerId, sid],
          stateMutations: [
            `${stateKeyPrefix}.${sid}.interimSteward=${stewardName}`,
            `economy.treasurySM-=${stipendSM}`
          ]
        });
        this.awardSkillXp('stewardship', 12);
        this.logChronicle('Stewardship', feedback);
        this.markDirty(DIRTY_ECONOMY | DIRTY_POLITICS | DIRTY_CHRONICLE | DIRTY_MAP);
        break;
      }

      case 'RESOLVE_FIELD_ENGAGEMENT': {
        const eng = s.logistics?.pendingFieldEngagement;
        if (!eng || eng.resolved) {
          commandApplied = false;
          feedback = 'No active field engagement awaits resolution.';
          break;
        }
        const mode = cmd.mode || 'defend_ramparts';
        if (mode === 'withdraw') {
          eng.resolved = true;
          eng.outcome = 'withdrew';
          const fallbackLoc = selectTerritorialStatus(s, 'frostgate', this.graph)?.controllerId === 'garamov_domain'
            ? 'frostgate'
            : 'blackthorne_keep';
          const fNode = this.graph.getNode(fallbackLoc);
          if (fNode && s.logistics?.playerParty) {
            s.logistics.playerParty.locationId = fallbackLoc;
            s.logistics.playerParty.currentNodeId = fallbackLoc;
            s.logistics.playerParty.x = fNode.x;
            s.logistics.playerParty.y = fNode.y;
            s.logistics.playerParty.route = [];
            s.logistics.playerParty.targetNodeId = null;
          }
          const terr = selectTerritorialStatus(s, eng.locationId, this.graph);
          if (terr && (terr.isOccupied || terr.underSiege) && terr.legalOwnerId === eng.enemyPolityId) {
            liberateOrRecaptureHolding(s, this.graph, eng.locationId, eng.enemyPolityId, { method: 'ai_recapture' });
          }
          recordWarBattleOutcome(s, eng.locationId, eng.enemyPolityId, 'garamov_domain', `${eng.id}_withdraw`);
          s.logistics.pendingFieldEngagement = null;
          feedback = `Ordered tactical withdrawal from ${eng.locationName} to ${fNode?.name || fallbackLoc}; ${eng.enemyPartyName} reclaimed the ground.`;
          this.logChronicle('Military', feedback);
          this.markDirty(DIRTY_LOGISTICS | DIRTY_MAP | DIRTY_POLITICS | DIRTY_CHRONICLE);
          break;
        }
        if (mode === 'defend_ramparts') {
          eng.resolved = true;
          const bb = s.logistics.blackBanner;
          const playerStr = Math.max(40, bb?.mobilizedStrength || eng.playerStrength || 200);
          const enemyStr = Math.max(100, eng.enemyStrength || 280);
          // Eldar's 100/100 peak-human command + fortress rampart advantage (1.45x defensive multiplier)
          const effectivePlayer = playerStr * (eng.kind === 'relief_clash' ? 1.55 : 1.35);
          const playerWon = effectivePlayer >= enemyStr;
          const playerLosses = Math.max(4, Math.min(Math.floor(playerStr * 0.25), Math.round(enemyStr * (playerWon ? 0.06 : 0.16))));
          if (bb && Number.isFinite(bb.mobilizedStrength)) {
            bb.mobilizedStrength = Math.max(20, bb.mobilizedStrength - playerLosses);
            bb.wounded = Math.min(bb.totalSworn || 1000, (bb.wounded || 0) + Math.round(playerLosses * 0.6));
          }
          const enemyParty = (s.parties || []).find(pt => pt.id === eng.enemyPartyId);
          if (enemyParty) {
            enemyParty.strength = Math.max(0, (enemyParty.strength || enemyStr) - Math.round(enemyStr * (playerWon ? 0.45 : 0.20)));
            enemyParty.missionResolved = true;
          }
          if (playerWon) {
            recordWarBattleOutcome(s, eng.locationId, 'garamov_domain', eng.enemyPolityId, `${eng.id}_defend`);
            feedback = `Victory at ${eng.locationName}! Eldar repelled ${eng.enemyPartyName} on the ramparts (${playerLosses} Black Banner casualties; enemy relief shattered).`;
          } else {
            recordWarBattleOutcome(s, eng.locationId, eng.enemyPolityId, 'garamov_domain', `${eng.id}_defend`);
            const terr = selectTerritorialStatus(s, eng.locationId, this.graph);
            if (terr && terr.isOccupied && terr.legalOwnerId === eng.enemyPolityId) {
              liberateOrRecaptureHolding(s, this.graph, eng.locationId, eng.enemyPolityId, { method: 'ai_recapture' });
            }
            feedback = `Defeat at ${eng.locationName}: ${eng.enemyPartyName} broke the perimeter (${playerLosses} Black Banner casualties).`;
          }
          s.logistics.pendingFieldEngagement = null;
          this.logChronicle('Battle', feedback);
          this.markDirty(DIRTY_LOGISTICS | DIRTY_MAP | DIRTY_POLITICS | DIRTY_CHRONICLE);
          break;
        }
        // Tactical battle already launched/resolved
        eng.resolved = true;
        s.logistics.pendingFieldEngagement = null;
        feedback = `Field engagement at ${eng.locationName} handed to Tactical War-Table.`;
        break;
      }

      case 'RESPOND_PEACE_OFFER': {
        const offers = s.livingRealm?.pendingPeaceOffers || [];
        const offer = offers.find(o => o.id === cmd.offerId && o.status === 'pending');
        if (!offer) {
          commandApplied = false;
          feedback = 'Pending AI peace offer not found or already resolved.';
          break;
        }
        if (cmd.decision === 'accept') {
          offer.status = 'accepted';
          const res = this.proposePeaceSettlement(offer.warId, {
            peaceType: offer.peaceType,
            cedeHoldings: offer.cedeHoldings || [],
            warReparationsSM: offer.warReparationsSM || 0,
            truceDays: offer.truceDays || 360,
            forceAccept: true
          });
          commandApplied = Boolean(res.ok);
          feedback = res.message || res.reason;
        } else {
          offer.status = 'rejected';
          feedback = `Declined the sealed peace proposal from ${offer.offeringPolityName}. Hostilities continue.`;
          this.logChronicle('War Diplomacy', feedback);
          this.markDirty(DIRTY_POLITICS | DIRTY_CHRONICLE);
        }
        break;
      }

      case 'SUMMON_VASSAL_COMMANDER': {
        const res = summonVassalCommander(s, cmd.commanderId, { graph: this.graph });
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        if (res.ok) {
          this.awardSkillXp('diplomacy', 10);
          this.logChronicle('War Council', feedback);
        }
        break;
      }

      case 'ISSUE_MILITARY_DIRECTIVE': {
        const res = issueMilitaryDirective(s, cmd.directiveId, { graph: this.graph });
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        if (res.ok) {
          this.awardSkillXp('tactics', 12);
          this.logChronicle('War Council', feedback);
        }
        break;
      }

      case 'BLACKFROST_ORDER': {
        const result = applyBlackfrostOrder(s, cmd.order, { roadId:cmd.roadId });
        commandApplied = Boolean(result.ok);
        feedback = result.message;
        if (result.ok) {
          this.logChronicle('Blackfrost Watch', result.message);
          this.awardSkillXp('stewardship', 6);
        }
        break;
      }

      case 'MONOLITH_ORDER': {
        s.monolithCommand = ensureMonolithCommandState(s.monolithCommand);
        const issuerId = String(s.meta?.playerCharacterId || 'eldar_garamov');
        const result = applyMonolithCommandOrder(s.monolithCommand, cmd.order, {
          issuerId,
          day: (s.meta?.totalDaysElapsed || 0) + 1,
          weather: s.weather,
          economy: s.economy,
          tonnes: cmd.tonnes
        });
        commandApplied = Boolean(result.ok);
        feedback = result.message;
        if (result.ok) this.logChronicle('Monolith Watch', result.message);
        break;
      }

      case 'DEEP_REACH_ORDER': {
        s.deepReach = ensureDeepReachState(s.deepReach);
        const result = applyDeepReachOrder(s.deepReach, cmd.order, {
          playerCharacterId: s.meta.playerCharacterId,
          day: (s.meta.totalDaysElapsed || 0) + 1,
          logistics: s.logistics
        });
        commandApplied = Boolean(result.ok);
        feedback = result.message;
        if (result.ok) this.logChronicle('Deep Reach', result.message);
        break;
      }

      case 'REGISTER_CLAIM': {
        const res = registerChanceryClaim(s, this.graph, cmd.settlementId || cmd.locationId, cmd.claimantPolityId || 'garamov_domain', {
          costSM: cmd.costSM ?? 350
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        if (res.ok) {
          this.logChronicle('Chancery Claims', feedback);
          this.awardSkillXp('diplomacy', 14);
        }
        break;
      }

      case 'SUPPRESS_REBELLION': {
        const res = suppressRebellionAtHolding(s, this.graph, cmd.settlementId || cmd.locationId, cmd.actorPolityId || 'garamov_domain', {
          costSM: cmd.costSM ?? 260
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        if (res.ok) {
          this.logChronicle('Frontier Order', feedback);
          this.awardSkillXp('martial', 14);
        }
        break;
      }

      case 'UPDATE_VASSAL_CHARTER': {
        const res = updateVassalCharter(s, this.graph, cmd.vassalPolityId || cmd.polityId, {
          tributeTier: cmd.tributeTier,
          autonomyGuaranteed: cmd.autonomyGuaranteed
        });
        commandApplied = Boolean(res.ok);
        feedback = res.message || res.reason;
        if (res.ok) {
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
          this.logChronicle('Feudal Charter', feedback);
          this.awardSkillXp('stewardship', 10);
        }
        break;
      }

      case 'CANCEL_REGENCY_COURIER': {
        const q = Array.isArray(s.logistics.regencyCourierQueue) ? s.logistics.regencyCourierQueue : [];
        const targetId = cmd.orderId || cmd.dispatchId || cmd.id;
        const idx = q.findIndex(item => item.id === targetId);
        if (idx < 0) {
          commandApplied = false;
          feedback = 'No matching pending Regency courier dispatch found.';
          break;
        }
        const [removed] = q.splice(idx, 1);
        feedback = `Recalled Regency courier dispatch: ${removed.label}.`;
        this.logChronicle('Regency Courier', feedback);
        break;
      }

      default: {
        commandApplied = false;
        feedback = `Unsupported command type: ${cmd.type || 'UNKNOWN'}.`;
        break;
      }
    }

    const resultRecord = {
      commandId,
      type: cmd.type || 'UNKNOWN',
      ok: Boolean(commandApplied),
      status: customStatus || (commandApplied ? 'applied' : (isDuplicate ? 'duplicate' : 'rejected')),
      duplicate: Boolean(isDuplicate),
      queued: false,
      ...(customReasonCode ? { reasonCode: customReasonCode } : {}),
      message: feedback || (commandApplied ? 'Command applied.' : 'Command rejected.'),
      reason: commandApplied ? null : (feedback || 'Command rejected.')
    };
    this.commandResults.set(commandId, resultRecord);
    if (this.commandResults.size > 400) {
      const oldestKey = this.commandResults.keys().next().value;
      if (oldestKey) this.commandResults.delete(oldestKey);
    }
    this.lastCommandResult = resultRecord;

    if (commandApplied) {
      this.markDirty(COMMAND_DIRTY_MASK[cmd.type] || DIRTY_ALL);
    }
    if (feedback) {
      this.emit('feedback', { message: feedback, cmd, result: resultRecord });
    }
    this.emit('stateChanged', this.state, this.consumeDirtyMask());
    return commandApplied;
  }

  /**
   * Offline Free-Text Intent & Decree Parser (Module 5.3):
   * Parses natural-language orders from the player directly onto live simulation state.
   * Rejects unsupported or ambiguous text honestly without awarding free legality or resources.
   */
  parseAndExecuteDecree(raw) {
    const text = String(raw || '').trim();
    const low = text.toLowerCase();
    this._lastDecreeOk = false;

    if (!text) {
      return 'Enter a sovereign decree or field order.';
    }

    // 1. Explicit Black Banner muster decree
    const hasMusterVerb = /\b(muster|mobilize|assemble|call\s+up)\b/i.test(text);
    const hasBannerTarget = /\b(black\s+banner|banner|cadre|24h|72h|7d|350|650|800)\b/i.test(text);
    if (hasMusterVerb && hasBannerTarget) {
      const tier = /\b(800|full|7d)\b/i.test(text) ? '7d'
        : /\b(650|72h|72)\b/i.test(text) ? '72h'
          : /\b(cadre|200)\b/i.test(text) ? 'cadre' : '24h';
      const res = orderBlackBannerMuster(this.state.logistics, tier);
      this._lastDecreeOk = Boolean(res.ok);
      if (res.ok) {
        this.logChronicle('Sovereign Decree', `"${text}" — ${res.message}`);
        this.awardSkillXp('black_banner', 12);
      }
      return res.message;
    }

    // 2. Explicit grain import decree
    const hasImportVerb = /\b(import|order|purchase|buy|contract|procure)\b/i.test(text);
    const hasGrainTarget = /\b(grain|wheat|barley|provisions|food|goldmere)\b/i.test(text);
    if (hasImportVerb && hasGrainTarget) {
      const tonMatch = text.match(/\b(\d{2,4})\s*(?:t|tonnes?|tons?)?\b/i);
      const requestedT = tonMatch ? Math.max(50, Math.min(600, Number(tonMatch[1]))) : 400;
      const res = orderGrainImport(this.state.economy, requestedT, this.state);
      this._lastDecreeOk = Boolean(res.ok);
      if (res.ok) {
        this.logChronicle('Sovereign Decree', `"${text}" — ${res.message}`);
        this.awardSkillXp('logistics', 10);
      }
      return res.message;
    }

    // 3. Explicit frontier seal / revoke permits decree
    const hasSealVerb = /\b(seal|close|revoke|suspend)\b/i.test(text);
    const hasFrontierTarget = /\b(border|frontier|permits?|warrants?|frostgate)\b/i.test(text);
    if (hasSealVerb && hasFrontierTarget) {
      const activePermits = [...(this.state.politics.domainPermits || [])];
      if (activePermits.length === 0) {
        this._lastDecreeOk = false;
        return 'The 565.0 km Garamov frontier is already sealed with zero external entry warrants active.';
      }
      this.state.politics.domainPermits = [];
      for (const polId of activePermits) {
        recordPermitChangeCausalImpact(this.state, this.graph, polId, false);
      }
      this.state.morality.legality = Math.min(100, this.state.morality.legality + 4);
      this._lastDecreeOk = true;
      const msg = 'All external entry warrants suspended; the 565.0 km frontier stands strictly sealed under the Compact.';
      this.logChronicle('Sovereign Decree', `"${text}" — ${msg}`);
      return msg;
    }

    // 4. Explicit tax rate decree
    const taxMatch = text.match(/\b(?:set|decree|raise|lower)\s+(?:the\s+)?tax(?:\s+rate)?\s+(?:to\s+)?(\d{1,2})\s*%?/i);
    if (taxMatch) {
      const bounded = Math.max(6, Math.min(16, Number(taxMatch[1])));
      this.state.economy.taxRatePct = bounded;
      recalculateBudgetProjection(this.state.economy, this.state.logistics, this.state.academy);
      this._lastDecreeOk = true;
      const msg = `Domain hearth & land assessment set to ${bounded}%.`;
      this.logChronicle('Sovereign Decree', `"${text}" — ${msg}`);
      return msg;
    }

    // 5. Explicit march order to a named canonical settlement (requiring movement verb + exact settlement match)
    const hasMarchVerb = /\b(march|ride|advance|move|travel|deploy)\s+(?:to|toward|towards|into|on)\b/i.test(text);
    if (hasMarchVerb) {
      for (const st of CANON_SETTLEMENTS) {
        const primaryTitle = String(st.name || '').split('—')[0].trim().toLowerCase();
        const canonicalIdWords = String(st.id || '').replace(/_/g, ' ').toLowerCase();
        if (
          (primaryTitle.length >= 4 && low.includes(primaryTitle))
          || (canonicalIdWords.length >= 4 && low.includes(canonicalIdWords))
        ) {
          const marchOk = this.executeCommand({ type: 'MARCH_TO', targetNodeId: st.id });
          this._lastDecreeOk = Boolean(marchOk);
          return this.lastCommandResult?.message || (marchOk
            ? `Decree executed: marching toward ${st.name}.`
            : `Cannot march to ${st.name}.`);
        }
      }
    }

    // 6. Civic governance order on a named settlement (audit, repair, relief, endow, adjudicate crisis)
    const govVerbMatch = /\b(audit|inspect|repair|mend|relief|charter|endow|adjudicate|resolve\s+crisis)\b/i.test(text);
    if (govVerbMatch) {
      const actionId = /\b(repair|mend|bridge|road)\b/i.test(text)
        ? 'repair_infrastructure'
        : /\b(relief|grain|provisions|aid)\b/i.test(text)
          ? 'grant_civic_relief'
          : /\b(charter|endow|institution|staff)\b/i.test(text)
            ? 'charter_institution'
            : /\b(adjudicate|crisis)\b/i.test(text)
              ? 'resolve_local_crisis'
              : 'inspect_audit';
      let targetLocId = this.state.logistics?.playerParty?.locationId || 'blackthorne_keep';
      for (const st of CANON_SETTLEMENTS) {
        const primaryTitle = String(st.name || '').split('—')[0].trim().toLowerCase();
        const canonicalIdWords = String(st.id || '').replace(/_/g, ' ').toLowerCase();
        if ((primaryTitle.length >= 4 && low.includes(primaryTitle)) || (canonicalIdWords.length >= 4 && low.includes(canonicalIdWords))) {
          targetLocId = st.id;
          break;
        }
      }
      const govOk = this.executeCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId: targetLocId, actionId });
      this._lastDecreeOk = Boolean(govOk);
      return this.lastCommandResult?.message || (govOk ? `Civic order executed at ${targetLocId}.` : `Civic order blocked at ${targetLocId}.`);
    }

    // Unrecognized or unsupported free-text decree: reject honestly with zero gameplay rewards
    this._lastDecreeOk = false;
    return `Decree rejected: "${text}" does not match an actionable sovereign command. Specify a concrete order (e.g. "Muster Black Banner 24h", "Import 400 tonnes of grain", "Seal frontier permits", or "March to Frostgate").`;
  }

  awardSkillXp(disciplineId, amount) {
    const d = this.state.skills.disciplines.find(x => x.id === disciplineId);
    if (!d) return;
    d.xp += amount;
    d.rank = Math.min(d.max, Math.floor(d.xp / 10));
  }

  /**
   * Advance the simulation by exactly 1 discrete hour (1 atomic tick).
   */
  stepHour() {
    this.flushCommandQueue();
    this._unclaimedFlushResults.length = 0;
    const s = this.state;

    // 1. Advance clock
    s.meta.totalHoursElapsed++;
    s.clock.hour++;
    let newDay = false;
    let newMonth = false;
    if (s.clock.hour >= 24) {
      s.clock.hour = 0;
      s.clock.day++;
      s.meta.totalDaysElapsed++;
      newDay = true;
      if (s.clock.day > 30) {
        s.clock.day = 1;
        s.clock.month++;
        newMonth = true;
        if (s.clock.month > 12) {
          s.clock.month = 1;
          s.clock.year++;
        }
      }
    }

    // 2. Player party overland travel step
    this.stepPlayerMovementHourly();

    // 3. Logistics hourly pulse (muster countdown & fatigue)
    const logEvents = tickLogisticsHourly(s.logistics);
    for (const ev of logEvents) this.logChronicle('Logistics', ev);

    // 4. Autonomous AI parties & physical couriers hourly pulse
    const partyNotes = tickPartiesHourly(s.parties, this.graph, s.weather.isWinter, s);
    for (const note of partyNotes) {
      const isMartialRegisterCourierNotice = String(note.id || '').startsWith('martial_register_');
      const playerLocationId = s.logistics?.playerParty?.locationId || null;
      if (isMartialRegisterCourierNotice && note.locationId !== playerLocationId) continue;
      if (note.id === 'convoy_arrived' && note.rewardSM) {
        applyTreasuryDelta(s.economy, note.rewardSM);
        if (note.electorId) {
          const el = s.politics?.electors?.find(x => x.id === note.electorId);
          if (el) el.eldarSupport = Math.min(100, (el.eldarSupport || 50) + 3);
        }
      }
      s.alerts.unshift({ ...note, id: `${note.id || 'alert'}_${s.meta.totalHoursElapsed}`, read: false });
      if (s.alerts.length > 24) s.alerts.length = 24;
      this.logChronicle(note.kind === 'courier' ? 'Courier Dispatch' : 'Frontier Alert', [note.title, note.summary].filter(Boolean).join(' — '));
      if (note.id === 'great_gathering_summons') {
        const q = s.quests.find(x => x.id === 'q_opening_couriers');
        if (q) q.status = 'completed';
      }
      this.emit('alert', note);
    }

    // 4B. Regency Courier Dispatch Queue (remote Blackthorne Keep decrees traveling at 55/40 km/day)
    if (Array.isArray(s.logistics.regencyCourierQueue) && s.logistics.regencyCourierQueue.length > 0) {
      const arrived = [];
      for (const item of s.logistics.regencyCourierQueue) {
        item.remainingHours = Math.max(0, Number(item.remainingHours || 0) - 1);
        if (item.remainingHours <= 0) arrived.push(item);
      }
      if (arrived.length > 0) {
        s.logistics.regencyCourierQueue = s.logistics.regencyCourierQueue.filter(item => item.remainingHours > 0);
        for (const item of arrived) {
          const ok = this.executeCommand({
            ...(item.cmdPayload || {}),
            type: item.commandType,
            _courierDelivered: true
          });
          const deliveryMsg = ok
            ? `Regency courier from ${item.originName} reached Blackthorne Keep — executed: ${item.label}.`
            : `Regency courier from ${item.originName} reached Blackthorne Keep, but order could not execute (${this.lastCommandResult?.message || item.label}).`;
          s.alerts.unshift({
            id: `rcq_arrived_${item.id}`,
            kind: 'courier',
            title: `Regency Order Delivered: ${item.label}`,
            summary: deliveryMsg,
            locationId: 'blackthorne_keep',
            read: false
          });
          if (s.alerts.length > 24) s.alerts.length = 24;
          this.logChronicle('Regency Courier', deliveryMsg);
        }
      }
    }

    // 5. Daily Midnight Pulse (00:00)
    if (newDay) {
      this.updateSeasonAndWeather();
      s.monolithCommand = ensureMonolithCommandState(s.monolithCommand);
      const monolithReports = tickMonolithCommandDaily(s.monolithCommand, {
        day: s.meta.totalDaysElapsed,
        economy: s.economy,
        isWinter: Boolean(s.weather?.isWinter),
        isBlizzard: /blizzard|whiteout/i.test(String(s.weather?.activeAlert || ''))
          || (Boolean(s.weather?.isWinter) && Number(s.weather?.northSnowFront || 0) >= 0.9)
      });
      for (const report of monolithReports) {
        this.logChronicle('Monolith Watch', report);
        s.alerts.unshift({ id: `monolith_d${s.meta.totalDaysElapsed}_${s.alerts.length + 1}`, kind: 'frontier', title: 'Monolith Watch', message: report, read: false });
        if (s.alerts.length > 24) s.alerts.length = 24;
      }
      s.blackfrost = ensureBlackfrostState(s.blackfrost);
      const blackfrostReports = tickBlackfrostDaily(s);
      for (const report of blackfrostReports) this.logChronicle('Blackfrost Watch', report.title + ': ' + report.text);
      // Synchronize same-day season modifiers, trade route flow, and commodity spot prices
      // BEFORE tickLogisticsDaily / tickEconomyDaily so imports and prices reflect live corridor conditions
      if (s.livingRealm) {
        applySeasonEnvironmentPass(s);
        runProductionEconomyPass(s, this.graph, { priceAndFlowSyncOnly: true });
      }
      const mods = this.getActiveSkillModifiers();
      const loc = this.graph.getNode(s.logistics.playerParty.locationId);
      const isMountain = loc ? ['mountain_keep', 'mountain_pass', 'glacier_peak', 'cliff_pass'].includes(loc.terrain) : true;
      const logDaily = tickLogisticsDaily(s.logistics, s.economy, s.weather.isWinter, isMountain, mods, s);
      for (const ev of logDaily.events) this.logChronicle('Supply', ev);

      const ecoEvents = tickEconomyDaily(s.economy, s.logistics, s.weather.isWinter, this.rng, s);
      s.deepReach = ensureDeepReachState(s.deepReach);
      const deepReachEvents = tickDeepReachDaily(s.deepReach, { day: (s.meta.totalDaysElapsed || 0) + 1, season: s.weather.season, isWinter: s.weather.isWinter });
      for (const event of deepReachEvents) this.logChronicle('Deep Reach', event);
      if ((mods.taxEfficiencyPct || 0) > 0) {
        const mintBonus = Math.round((mods.taxEfficiencyPct || 0) * 12);
        applyTreasuryDelta(s.economy, mintBonus);
      }
      const terrFiscal = computeTerritorialFiscalImpact(s, 'garamov_domain');
      recalculateBudgetProjection(s.economy, s.logistics, terrFiscal, s.academy);
      if (terrFiscal.dailyNetTerritorialSM !== 0) {
        applyTreasuryDelta(s.economy, terrFiscal.dailyNetTerritorialSM);
      }
      if (terrFiscal.dailyOccupationGrainT > 0 && s.economy.grainStoresT > 0) {
        const occGrain = Math.min(s.economy.grainStoresT, terrFiscal.dailyOccupationGrainT);
        s.economy.grainStoresT = Math.max(0, Number((s.economy.grainStoresT - occGrain).toFixed(2)));
        if (s.economy.lastGranaryLedger) {
          s.economy.lastGranaryLedger.occupationGrainT = Number(occGrain.toFixed(2));
          s.economy.lastGranaryLedger.closingT = s.economy.grainStoresT;
        }
      }
      for (const ev of ecoEvents) this.logChronicle('Economy', ev);
      const treatyEvents = tickActiveTreatiesDaily(s);
      for (const te of treatyEvents) this.logChronicle('Diplomacy', te);
      const warCouncilEvents = tickWarCouncilDaily(s);
      for (const wce of warCouncilEvents) this.logChronicle('War Council', wce.text);
      const warTruceEvents = tickWarsTrucesAndOccupationDaily(s, this.graph, this.rng);
      for (const wte of warTruceEvents) {
        this.logChronicle(wte.type === 'LOCAL_REBELLION' ? 'Local Uprising' : 'Diplomacy', wte.text);
        if (wte.type === 'LOCAL_REBELLION') {
          recordTerritorialCausalEvent(s, this.graph, {
            type: 'LOCAL_REBELLION',
            title: `Partisan Uprising at ${wte.settlementId}`,
            summary: wte.text,
            originNodeId: wte.settlementId,
            affectedEntities: ['garamov_domain', wte.ownerPolityId, wte.settlementId],
            stateMutations: [`settlementStates.${wte.settlementId}.occupation=null`]
          });
        }
      }
      recordTimelapseKeyframe(s);

      const siegeEvents = this.tickActiveSiegesDaily();
      for (const ev of siegeEvents) this.logChronicle('Siege Works', ev);

      const factionEvents = tickDailyFactionAI(s, this.graph, this.rng);
      for (const ev of factionEvents) this.logChronicle('Geopolitics', ev);

      // Sprint 4 Unified 7-Pass Living Realm Daily Simulation Pipeline
      // Season modifiers were already applied once above before logistics/economy; avoid redundant re-application
      runLivingRealmDailyPasses(s, this.graph, this.rng, { seasonAlreadyApplied: true });
      const regencyTransition = tickStandingRegencyDaily(s, this.graph);
      if (regencyTransition?.message) {
        this.logChronicle('Standing Regency', regencyTransition.message);
        this.emit('alert', { kind: 'dynasty', title: regencyTransition.message });
      }
      tickRegionalGeographyDaily(s, this.graph);
      tickDesirePathDaily(s);
      const ambientIncident = tickCampaignWorldEvents(s);
      if (ambientIncident) this.logChronicle('World Development', ambientIncident.text);
      recalculateBudgetProjection(s.economy, s.logistics, s.academy);

      // Dynamic Illustrated Royal Court & Frontier Dilemma trigger
      if (!s.politics.activeDilemma) {
        const nextDilemma = pickNextTriggeredDilemma(s) || pickNextCampaignDilemma(s);
        if (nextDilemma) {
          s.politics.activeDilemma = nextDilemma;
          s.meta.paused = true;
          this.emit('dilemma', nextDilemma);
        }
      }

      // 6. Weekly Pulse
      if (s.meta.totalDaysElapsed % 7 === 0) {
        const weeklyLedgerMsg = tickEconomyWeekly(s.economy, s.logistics, s.academy);
        if ((s.logistics.domainForces.reservistsCalled || 0) > 0) {
          this.logChronicle('Treasury', weeklyLedgerMsg);
        }
        const aiEvents = tickUtilityAIWeekly(s, this.graph, this.rng);
        for (const ev of aiEvents) this.logChronicle('Intelligence', ev);

        // Academy instruction is a funded, deterministic weekly pulse. It never
        // increases sworn strength directly; only a qualified, oath-sworn
        // graduate can fill a permanent casualty vacancy through explicit induction.
        const academyPulse = tickAcademyWeekly(
          s.academy,
          Number(s.economy?.treasurySM || 0),
          (s.meta.totalDaysElapsed || 0)
        );
        if (academyPulse.costSM > 0) {
          applyTreasuryDelta(s.economy, -academyPulse.costSM);
          recalculateBudgetProjection(s.economy, s.logistics, s.academy);
          this.logChronicle('Blackthorne Academy', `Weekly candidate instruction added ${academyPulse.costSM.toLocaleString()} Silver Marks to Domain expenditure for ${academyPulse.trainedCandidateIds.length} active candidate(s). Total Academy operating cost was ${Number(academyPulse.operatingCostSM || academyPulse.costSM).toLocaleString()} SM; fixed campus upkeep is covered within the existing Black Banner allocation.`);
        }
        for (const academyEvent of academyPulse.events || []) {
          this.logChronicle('Blackthorne Academy', academyEvent);
          s.alerts.unshift({
            id: `academy_${s.meta.totalDaysElapsed}_${s.academy.history.length}`,
            kind: 'academy',
            title: 'Blackthorne Academy',
            message: academyEvent,
            read: false
          });
          if (s.alerts.length > 24) s.alerts.length = 24;
        }
      }

      // 7. Monthly Pulse
      if (newMonth) {
        const ledgerMsg = tickEconomyMonthly(s.economy, s.logistics, s.academy);
        this.logChronicle('Treasury', ledgerMsg);
        recalculateBudgetProjection(s.economy, s.logistics, s.academy);
      }

      this.evaluateCampaignEndings();
      this.checkFrontierInterception();
      updateIntelligenceSightings(s, this.graph);

      // Authoritative daily invariant boundary & deterministic state checksum
      const invCheck = this.validateInvariants();
      const fp = computeAuthoritativeStateFingerprint(s);
      s.meta.lastDailyChecksum = fp.checksum8;
      s.meta.lastDomainFingerprints = fp.domains;
      s.meta.lastInvariantStatus = invCheck;
      if (!invCheck.ok) {
        s.meta.invariantWarnings = Array.isArray(s.meta.invariantWarnings) ? s.meta.invariantWarnings : [];
        s.meta.invariantWarnings.unshift({
          day: (s.meta.totalDaysElapsed || 0) + 1,
          errors: invCheck.errors.slice(0, 6)
        });
        if (s.meta.invariantWarnings.length > 20) s.meta.invariantWarnings.length = 20;
        this.emit('invariant_warning', invCheck);
        if (this.strictInvariants) {
          throw new Error(`Simulation invariant violation on Day ${(s.meta.totalDaysElapsed || 0) + 1}: ${invCheck.errors.join('; ')}`);
        }
      }
      this.markDirty(DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_DYNASTY | DIRTY_NPC | DIRTY_ALERTS);
    }

    this.markDirty(DIRTY_CLOCK | DIRTY_MAP);
    if (logEvents.length > 0) this.markDirty(DIRTY_LOGISTICS | DIRTY_CHRONICLE);
    if (partyNotes.length > 0) this.markDirty(DIRTY_ALERTS | DIRTY_CHRONICLE | DIRTY_LOGISTICS);
    this.emit('tick', s, this.consumeDirtyMask());
  }

  stepDay(days = 1) {
    const count = Math.max(1, Math.floor(Number(days) || 1));
    for (let d = 0; d < count; d++) {
      for (let h = 0; h < 24; h++) {
        this.stepHour();
      }
    }
    return this.state.livingRealm?.lastTickReport || null;
  }

  validateInvariants() {
    this.state.deepReach = ensureDeepReachState(this.state.deepReach);
    const base = validateSimulationInvariants(this.state, this.graph);
    const underworld = validateDeepReachState(this.state.deepReach);
    this.state.blackfrost = ensureBlackfrostState(this.state.blackfrost);
    const blackfrost = validateBlackfrostState(this.state.blackfrost);
    return { ...base, ok: Boolean(base.ok && underworld.valid && blackfrost.valid), errors: [...(base.errors || []), ...underworld.errors, ...blackfrost.errors] };
  }

  stepPlayerMovementHourly() {
    const pp = this.state.logistics.playerParty;
    if (!pp.route || pp.route.length < 2 || pp.routeIndex >= pp.route.length - 1) return;

    const fromId = pp.route[pp.routeIndex];
    const toId = pp.route[pp.routeIndex + 1];
    const fromNode = this.graph.getNode(fromId);
    const toNode = this.graph.getNode(toId);
    const edge = this.graph.getNeighbors(fromId).find(e => e.target === toId);
    if (!fromNode || !toNode || !edge) return;

    const isMountain = ['mountain_keep', 'mountain_pass', 'glacier_peak', 'cliff_pass'].includes(toNode.terrain);
    const mods = this.getActiveSkillModifiers();
    const speedBoost = 1 + Math.min(0.35, (mods.marchSpeedPct || 0) / 100);
    const edgeKey = normalizeEdgeKey(fromId, toId);
    const roadCond = this.state.worldExpansion?.roadConditions?.[edgeKey] ?? 1.0;
    const tierSpeedMult = edge.tier === 'imperial_road' || edge.tier === 'highway'
      ? 1.08
      : edge.tier === 'mountain_pass' || edge.tier === 'local_track'
        ? 0.88
        : 1.0;
    const archKey = pp.partyArchetype || 'vanguard_420';
    const archProfile = PARTY_MARCH_PROFILES[archKey];
    const archRatio = archProfile ? Math.max(0.75, Math.min(1.35, archProfile.baseKmPerDay / 28)) : 1.0;
    const blackfrostTravel = getBlackfrostMarchMultiplier(this.state, fromNode, toNode);
    const kmPerDay = computeMarchSpeedKmDay(this.state.logistics, this.state.weather.isWinter, isMountain)
      * speedBoost * Math.max(0.55, roadCond) * tierSpeedMult * archRatio * blackfrostTravel;
    pp.edgeProgressKm += kmPerDay / 24;

    if (pp.edgeProgressKm >= edge.distanceKm) {
      pp.routeIndex++;
      pp.edgeProgressKm = 0;
      pp.locationId = toId;
      pp.currentNodeId = toId;
      pp.x = toNode.x;
      pp.y = toNode.y;
      if (toNode.isCanonical === false && this.state.worldExpansion) {
        const visited = this.state.worldExpansion.visitedGeneratedIds || (this.state.worldExpansion.visitedGeneratedIds = []);
        if (!visited.includes(toNode.id)) visited.push(toNode.id);
      }
      this.awardSkillXp('logistics', 4);

      // V2-F13: Grounded neutral-soil trespass diplomatic protest & hostile road interception
      const terrAtNode = selectTerritorialStatus(this.state, toId, this.graph);
      const nodeCtrl = terrAtNode?.controllerId || toNode.polityId;
      if (nodeCtrl && nodeCtrl !== 'garamov_domain' && nodeCtrl !== 'hollow_crown') {
        const atWarHere = arePolitiesAtWar(this.state, 'garamov_domain', nodeCtrl);
        const permits = this.state.politics?.domainPermits || [];
        const pacts = this.state.livingRealm?.diplomaticPacts || [];
        const hasTransitRight = permits.includes(nodeCtrl) || pacts.some(p =>
          p.status === 'active'
          && ['alliance', 'defensive_pact', 'mutual_mountain_defence', 'frontier_charter', 'non_aggression'].includes(p.type)
          && Array.isArray(p.parties) && p.parties.includes('garamov_domain') && p.parties.includes(nodeCtrl)
        );
        if (!atWarHere && !hasTransitRight) {
          const curDay = (this.state.meta?.totalDaysElapsed || 0) + 1;
          if (!this.state.politics.trespassProtests) this.state.politics.trespassProtests = {};
          const lastProtestDay = this.state.politics.trespassProtests[nodeCtrl] || -999;
          if ((curDay - lastProtestDay) >= 30) {
            this.state.politics.trespassProtests[nodeCtrl] = curDay;
            const polObj = POLITIES.find(p => p.id === nodeCtrl);
            const polName = polObj?.name || nodeCtrl;
            const rulerId = this.state.livingRealm?.polityPolitics?.[nodeCtrl]?.rulerId;
            if (rulerId) {
              recordDirectedRelationshipDelta(this.state, rulerId, 'eldar_garamov', { trust: -4, respect: -2 }, `Armed transit through ${toNode.name} without written frontier writ`, curDay);
            }
            const msg = `Frontier Protest: ${polName} issued a formal diplomatic protest against Eldar's armed transit across ${toNode.name} without a written transit writ.`;
            this.logChronicle('Frontier Protest', msg);
            this.state.alerts.unshift({
              id: `trespass_${nodeCtrl}_d${curDay}`,
              kind: 'diplomacy',
              title: `Frontier Protest from ${polName}`,
              summary: msg,
              senderPolity: nodeCtrl,
              read: false
            });
            if (this.state.alerts.length > 24) this.state.alerts.length = 24;
          }
        }
      }

      // Hostile road interception when Eldar's marching army crosses an active enemy army column
      if (!this.state.logistics.pendingFieldEngagement || this.state.logistics.pendingFieldEngagement.resolved) {
        const hostileOnRoad = (this.state.parties || []).find(pt =>
          pt && pt.archetype === 'army' && !pt.missionResolved && (pt.strength || 0) > 0
          && pt.currentNodeId === toId
          && (arePolitiesAtWar(this.state, 'garamov_domain', pt.polityId) || pt.polityId === 'hollow_crown')
        );
        if (hostileOnRoad) {
          const curDay = (this.state.meta?.totalDaysElapsed || 0) + 1;
          pp.route = [];
          pp.targetNodeId = null;
          this.state.logistics.pendingFieldEngagement = {
            id: `road_clash_${hostileOnRoad.id}_${toId}_d${curDay}`,
            kind: 'road_clash',
            locationId: toId,
            locationName: toNode.name || toId,
            enemyPartyId: hostileOnRoad.id,
            enemyPartyName: hostileOnRoad.name,
            enemyPolityId: hostileOnRoad.polityId,
            enemyStrength: Math.max(120, Math.round(hostileOnRoad.strength || 260)),
            playerStrength: Math.max(40, Math.round(this.state.logistics?.blackBanner?.mobilizedStrength || 200)),
            day: curDay,
            resolved: false
          };
          const clashMsg = `Hostile column ${hostileOnRoad.name} (${hostileOnRoad.strength || 260} troops) intercepted Eldar's march at ${toNode.name}!`;
          this.logChronicle('Road Interception', clashMsg);
          this.state.alerts.unshift({
            id: `road_clash_${toId}_d${curDay}`,
            kind: 'field_engagement',
            title: `Hostile Interception at ${toNode.name}`,
            summary: clashMsg,
            senderPolity: hostileOnRoad.polityId,
            locationId: toId,
            read: false
          });
          if (this.state.alerts.length > 24) this.state.alerts.length = 24;
          this.emit('alert', { kind: 'field_engagement', title: `Hostile Interception at ${toNode.name}`, summary: clashMsg, locationId: toId });
          return;
        }
      }

      if (pp.routeIndex >= pp.route.length - 1) {
        pp.route = [];
        pp.targetNodeId = null;
        const arrivalUnderSiege = Boolean(
          (this.state.logistics?.activeSieges?.[toId] && this.state.logistics.activeSieges[toId].active !== false)
          || this.state.livingRealm?.settlementStates?.[toId]?.underSiege
        );
        if (resolveFriendlyDepots(this.state, this.state.meta?.playerPolityId).has(toId) && !arrivalUnderSiege && Number(this.state.economy?.grainStoresT || 0) > 10) {
          pp.continuousFieldDays = 0;
          pp.daysWithoutSupply = 0;
          pp.fieldAttritionWarning = null;
        }
        this.logChronicle('Arrival', `Grand Duke Eldar's company arrived at ${toNode.name}.`);
        this.emit('arrived', toNode);
      }
    } else {
      const t = Math.min(1, pp.edgeProgressKm / Math.max(1, edge.distanceKm));
      pp.x = fromNode.x + (toNode.x - fromNode.x) * t;
      pp.y = fromNode.y + (toNode.y - fromNode.y) * t;
    }
  }

  updateSeasonAndWeather() {
    const m = this.state.clock.month;
    const w = this.state.weather;
    // Domain upper valleys endure 7–8 month winters (Months 10, 11, 12, 1, 2, 3, 4)
    w.isWinter = m >= 10 || m <= 4;
    if (m >= 10 || m <= 2) {
      w.season = 'Deep Winter';
      w.northSnowFront = Math.min(1, 0.72 + this.rng() * 0.25);
      w.activeAlert = 'Heavy blizzards across Night\'s Crown & Garam passes (0.45× march speed).';
    } else if (m <= 4) {
      w.season = 'Late Winter';
      w.northSnowFront = 0.52 + this.rng() * 0.2;
      w.activeAlert = 'Icebreak mud on Blackfen Causeway; Frostgate snow crews clearing Rimegate Road.';
    } else if (m <= 7) {
      w.season = 'High Summer';
      w.northSnowFront = 0.12 + this.rng() * 0.1;
      w.activeAlert = 'Open-season roads (100–150 carts/day). Peak grain convoy window from Goldmere.';
    } else {
      w.season = 'Late Autumn';
      w.northSnowFront = 0.35 + this.rng() * 0.18;
      w.activeAlert = 'Early frosts on upper passes. Stockpile winter grain & fodder before Month 10.';
    }
  }

  getFormattedDate() {
    const { hour } = this.state.clock;
    const totalDay = (this.state.meta.totalDaysElapsed || 0) + 1;
    const campaignYear = Math.floor((totalDay - 1) / 360) + 1;
    const dayInYear = ((totalDay - 1) % 360) + 1;
    const watch = WATCH_NAMES[Math.floor(hour / 6) % 4];
    const season = this.state.weather?.season || 'Late Autumn';
    const hh = String(hour).padStart(2, '0');
    if (campaignYear === 1) {
      return `Campaign Day ${dayInYear} · ${season} · ${hh}:00 (${watch})`;
    }
    return `Campaign Year ${campaignYear} · Day ${dayInYear} · ${season} · ${hh}:00 (${watch})`;
  }

  getPublicEpithet() {
    const { honour, legality, dread, mercy } = this.state.morality;
    if (dread >= 55 && mercy < 0) return 'The Iron Warrant';
    if (legality >= 60 && honour >= 50) return 'Sovereign of the Compact';
    if (honour >= 65 && mercy >= 35) return 'The Unbent Shield';
    if (dread >= 40) return 'Warden of the Black Pass';
    return 'The Black Warrant';
  }

  getElectorSupportCount() {
    return this.state.politics.electors.filter(e => e.leaning === 'eldar_garamov').length;
  }

  triggerDilemma(eventId = null) {
    const seen = new Set(this.state.politics.resolvedEventIds || []);
    const storyFlags = this.state.politics.storyFlags || {};
    if (eventId && seen.has(eventId)) return null;
    if (this.state.politics.activeDilemma && (!eventId || this.state.politics.activeDilemma.id === eventId)) {
      return this.state.politics.activeDilemma;
    }
    const baseEv = eventId
      ? DILEMMA_EVENTS.find(d => d.id === eventId)
      : DILEMMA_EVENTS.find(d => !seen.has(d.id) && hasRequiredStoryFlag(storyFlags, d.requiresFlag));
    if (!baseEv || !hasRequiredStoryFlag(storyFlags, baseEv.requiresFlag)) return null;
    const ev = resolveDynamicDilemmaEvent(baseEv, this.state);
    this.state.politics.activeDilemma = ev;
    this.state.meta.paused = true;
    this.emit('dilemma', ev);
    this.emit('stateChanged', this.state);
    return ev;
  }

  getActiveSkillModifiers() {
    return computeActiveSkillModifiers(this.state.skills);
  }

  recordBattleAftermath(spec = {}) {
    if (!spec || typeof spec !== 'object') return null;
    const isVictory = spec.victory !== undefined
      ? Boolean(spec.victory)
      : String(spec.result || spec.outcome || 'victory').toLowerCase() === 'victory';
    const res = this.applyBattleAftermath({
      ...spec,
      victory: isVictory,
      outcome: isVictory ? 'victory' : 'defeat',
      playerLosses: spec.playerLosses ?? spec.playerCasualties ?? 0,
      title: spec.title || spec.battleTitle || spec.scenarioId || 'Field Engagement'
    });
    return res.pendingAftermath || this.state.politics.pendingBattleAftermath;
  }

  applyBattleAftermath(rawAftermath) {
    const s = this.state;
    const norm = normalizeBattleAftermathResult(rawAftermath, {
      defaultLocationId: s.logistics?.playerParty?.locationId || null
    });
    if (!norm.ok) {
      return {
        ok: false,
        reason: norm.reason,
        message: norm.message
      };
    }

    const aftermath = norm.aftermath;
    if (!Array.isArray(s.meta.appliedBattleIds)) {
      s.meta.appliedBattleIds = [];
    }
    const explicitId = aftermath.battleId || rawAftermath?.id || null;
    if (explicitId && s.meta.appliedBattleIds.includes(explicitId)) {
      return {
        ok: false,
        duplicate: true,
        reason: 'duplicate_battle_id',
        message: `Battle aftermath (${explicitId}) has already been applied.`,
        pendingAftermath: s.politics.pendingBattleAftermath
      };
    }

    s.meta.battleSequence = (s.meta.battleSequence || 0) + 1;
    const battleId = explicitId || `battle_campaign_seq${s.meta.battleSequence}_h${s.meta.totalHoursElapsed || 0}`;
    s.meta.appliedBattleIds.push(battleId);
    aftermath.battleId = battleId;

    const lossSync = applyTacticalAftermath(s.logistics, aftermath);
    if (aftermath.outcome === 'victory' && aftermath.ransomValueSM > 0) {
      applyTreasuryDelta(s.economy, aftermath.ransomValueSM);
    }

    s.meta.battlesWon = (s.meta.battlesWon || 0) + (aftermath.outcome === 'victory' ? 1 : 0);
    s.meta.battlesLost = (s.meta.battlesLost || 0) + (aftermath.outcome === 'victory' ? 0 : 1);
    this.awardSkillXp('tactical_cmd', aftermath.outcome === 'victory' ? 25 : 10);
    if (aftermath.outcome === 'victory') {
      s.skills.skillPoints = (s.skills.skillPoints || 0) + 1;
    }

    // Defined Incapacity Clause (Standing Regency Writ): severe battlefield wound triggers temporary civil regency
    let regencyIncapacityMsg = null;
    if (aftermath.eldarWoundedSevere && s.dynasty?.regencyWritActive) {
      const reg = s.dynasty.regency || (s.dynasty.regency = { inEffect: false, regentId: 'aliya_jamiyeva', daysAwayFromDomain: 0, stewardshipActionsLog: [], pendingDecisions: [], completedDecisions: [], disagreementState: 'none' });
      const currentDay = (s.meta.totalDaysElapsed || 0) + 1;
      reg.incapacitatedDays = Math.max(reg.incapacitatedDays || 0, 5);
      if (!reg.inEffect) {
        reg.inEffect = true;
        reg.regentId = 'aliya_jamiyeva';
        reg.triggerReason = 'severe_incapacity';
        reg.activatedOnDay = currentDay;
        if (!Array.isArray(reg.stewardshipActionsLog)) reg.stewardshipActionsLog = [];
        regencyIncapacityMsg = `Severe battlefield wound sustained at ${aftermath.title}: Standing Regency Writ engaged for ${reg.incapacitatedDays}d recovery under Aliya Jamiyeva; Cedric holds temporary Banner custody.`;
        reg.stewardshipActionsLog.unshift({ day: currentDay, text: regencyIncapacityMsg });
        if (reg.stewardshipActionsLog.length > 16) reg.stewardshipActionsLog.length = 16;
        if (Array.isArray(s.alerts)) {
          s.alerts.unshift({
            id: `regency_incapacity_${battleId}`,
            kind: 'dynasty',
            title: 'Standing Regency — Defined Incapacity',
            detail: regencyIncapacityMsg,
            read: false
          });
          if (s.alerts.length > 24) s.alerts.length = 24;
        }
      }
    }

    // Synchronize active overland siege state, dynamic garrison casualties, warscore, and military occupation
    const siegeLocId = aftermath.locationId || s.logistics?.playerParty?.locationId || null;
    const activeSiege = siegeLocId && s.logistics?.activeSieges?.[siegeLocId];
    const locSt = siegeLocId && s.livingRealm?.settlementStates?.[siegeLocId];
    const targetTerrStatus = siegeLocId ? selectTerritorialStatus(s, siegeLocId, this.graph) : null;
    const isEnemyControlledSeat = Boolean(targetTerrStatus && targetTerrStatus.controllerId && targetTerrStatus.controllerId !== 'garamov_domain');
    if (locSt && aftermath.outcome === 'victory' && isEnemyControlledSeat) {
      const defLoss = Math.max(0, (aftermath.enemyLosses || 0) + (aftermath.prisonersCaptured || 0));
      if (defLoss > 0 && Number.isFinite(locSt.garrisonStrength)) {
        locSt.garrisonStrength = Math.max(0, locSt.garrisonStrength - defLoss);
      }
    }
    const battleEnemyPolityId = aftermath.enemyPolityId
      || (activeSiege?.attackerPolityId && activeSiege.attackerPolityId !== 'garamov_domain' ? activeSiege.attackerPolityId : null)
      || (activeSiege?.polityId && activeSiege.polityId !== 'garamov_domain' ? activeSiege.polityId : null)
      || (targetTerrStatus?.controllerId && targetTerrStatus.controllerId !== 'garamov_domain' ? targetTerrStatus.controllerId : null);
    if (battleEnemyPolityId) {
      recordWarBattleOutcome(
        s,
        siegeLocId,
        aftermath.outcome === 'victory' ? 'garamov_domain' : battleEnemyPolityId,
        aftermath.outcome === 'victory' ? battleEnemyPolityId : 'garamov_domain',
        battleId
      );
    }
    const campaignWarId = aftermath.campaignId
      ? s.politics.warCampaigns?.find(item => item.id === aftermath.campaignId)?.formalWarId
      : null;
    if (battleEnemyPolityId && campaignWarId && targetTerrStatus) {
      const campaignWarIsActive = s.livingRealm?.activeWars?.some(item => item.id === campaignWarId && item.status === 'active');
      const enemyAlreadyOccupies = Boolean(targetTerrStatus.isOccupied && targetTerrStatus.occupierId === battleEnemyPolityId);
      const domainAlreadyOccupies = Boolean(targetTerrStatus.isOccupied && targetTerrStatus.occupierId === 'garamov_domain');
      if (campaignWarIsActive && aftermath.outcome === 'defeat' && aftermath.campaignCaptureOnDefeat
          && targetTerrStatus.legalOwnerId === 'garamov_domain' && !enemyAlreadyOccupies) {
        const occupation = establishMilitaryOccupation(s, this.graph, siegeLocId, battleEnemyPolityId, {
          method: 'campaign_breach',
          battleId,
          warId: campaignWarId
        });
        if (occupation.ok) this.logChronicle('Military Occupation', occupation.message);
      } else if (campaignWarIsActive && aftermath.outcome === 'defeat' && aftermath.campaignCaptureOnDefeat
          && targetTerrStatus.legalOwnerId !== 'garamov_domain' && domainAlreadyOccupies) {
        const recapture = liberateOrRecaptureHolding(s, this.graph, siegeLocId, battleEnemyPolityId, {
          method: 'campaign_ai_recapture'
        });
        if (recapture?.ok) this.logChronicle('Military Recapture', recapture.message);
      } else if (campaignWarIsActive && aftermath.outcome === 'victory' && enemyAlreadyOccupies) {
        const recapture = liberateOrRecaptureHolding(s, this.graph, siegeLocId, 'garamov_domain', {
          method: 'campaign_countercapture'
        });
        if (recapture?.ok) this.logChronicle('Military Recapture', recapture.message);
      } else if (campaignWarIsActive && aftermath.outcome === 'victory' && aftermath.campaignCaptureOnVictory
          && targetTerrStatus.legalOwnerId !== 'garamov_domain' && !domainAlreadyOccupies) {
        const occupation = establishMilitaryOccupation(s, this.graph, siegeLocId, 'garamov_domain', {
          method: 'campaign_countercapture',
          battleId,
          warId: campaignWarId
        });
        if (occupation.ok) this.logChronicle('Military Occupation', occupation.message);
      }
    }
    recordWarCampaignBattle(s, aftermath, (s.meta.totalDaysElapsed || 0) + 1);
    if (activeSiege && activeSiege.active) {
      const playerPol = s.player?.polityId || 'garamov_domain';
      const isPlayerAttackingSiege = (activeSiege.attackerPolityId || playerPol) === playerPol;
      if (isPlayerAttackingSiege) {
        if (aftermath.outcome === 'victory') {
          activeSiege.wallIntegrityPct = Math.max(0, (activeSiege.wallIntegrityPct ?? 50) - 25);
          activeSiege.defenderMoralePct = Math.max(0, (activeSiege.defenderMoralePct ?? 50) - 30);
          activeSiege.status = 'breach_taken';
          activeSiege.lastBattleId = battleId;
          // Winning a walled_siege assault OR breaking walls/morale establishes immediate temporary military occupation
          const isFortressFall = aftermath.scenarioId === 'walled_siege'
            || activeSiege.wallIntegrityPct <= 30
            || activeSiege.defenderMoralePct <= 30;
          if (isFortressFall) {
            const occRes = establishMilitaryOccupation(
              s,
              this.graph,
              siegeLocId,
              activeSiege.attackerPolityId || playerPol,
              { method: 'assault_victory', battleId, warId: activeSiege.warId }
            );
            if (occRes.ok) {
              this.logChronicle('Military Occupation', occRes.message);
              recordTerritorialCausalEvent(s, this.graph, {
                type: 'HOLDING_OCCUPIED',
                title: `${activeSiege.settlementName || siegeLocId} Occupied by Assault`,
                summary: occRes.message,
                originNodeId: siegeLocId,
                affectedEntities: [occRes.controllerId, occRes.legalOwnerId, siegeLocId],
                stateMutations: [
                  `settlementStates.${siegeLocId}.controllerPolityId=${occRes.controllerId}`,
                  `settlementStates.${siegeLocId}.ownerPolityId=${occRes.legalOwnerId}`
                ]
              });
            }
          }
        } else {
          activeSiege.timberSiegeWorksPct = Math.max(0, (activeSiege.timberSiegeWorksPct ?? 30) - 20);
          activeSiege.defenderMoralePct = Math.min(100, (activeSiege.defenderMoralePct ?? 60) + 12);
          activeSiege.status = 'assault_repulsed';
          activeSiege.lastBattleId = battleId;
        }
      } else if (aftermath.outcome === 'victory') {
        // Player defeated a hostile besieging army: lift the enemy siege cleanly without damaging friendly walls
        activeSiege.active = false;
        if (s.logistics?.activeSieges?.[siegeLocId]) {
          delete s.logistics.activeSieges[siegeLocId];
        }
        if (s.logistics?.activeSiege && s.logistics.activeSiege.settlementId === siegeLocId) {
          const nextPlayerSiege = Object.values(s.logistics.activeSieges || {})
            .find(sg => sg && sg.active !== false && (sg.attackerPolityId || playerPol) === playerPol) || null;
          s.logistics.activeSiege = nextPlayerSiege;
        }
        if (s.livingRealm?.settlementStates?.[siegeLocId]) {
          s.livingRealm.settlementStates[siegeLocId].underSiege = false;
        }
        bumpTerritorialRevision(s);
        const reliefMsg = `Defensive relief victory broke the hostile siege of ${activeSiege.settlementName || siegeLocId}; besiegers driven off.`;
        this.logChronicle('Siege Relieved', reliefMsg);
        recordTerritorialCausalEvent(s, this.graph, {
          type: 'SIEGE_LIFTED',
          title: `Hostile Siege Broken at ${activeSiege.settlementName || siegeLocId}`,
          summary: reliefMsg,
          originNodeId: siegeLocId,
          affectedEntities: [playerPol, activeSiege.attackerPolityId, siegeLocId].filter(Boolean),
          stateMutations: [`activeSieges.${siegeLocId}=deleted`, `settlementStates.${siegeLocId}.underSiege=false`]
        });
      } else {
        // Defending garrison / relief force defeated: enemy besieger advances breach
        activeSiege.wallIntegrityPct = Math.max(0, (activeSiege.wallIntegrityPct ?? 75) - 18);
        activeSiege.defenderMoralePct = Math.max(0, (activeSiege.defenderMoralePct ?? 70) - 20);
        activeSiege.lastBattleId = battleId;
      }
    }

    const label = aftermath.title || aftermath.scenarioId || 'Field Engagement';
    const enemyLosses = aftermath.enemyLosses;
    const prisonersCaptured = aftermath.prisonersCaptured;
    const nobleCaptives = aftermath.nobleCaptives;
    const nobleRansomBonusSM = nobleCaptives * 220;

    // Calculate field triage strictly from actual wounded in the infirmary and actual available medicine & treasury
    const bb = s.logistics.blackBanner;
    const currentWounded = Math.max(0, Math.round(bb.wounded || 0));
    const availableChests = Math.max(0, Math.round(bb.medicineChests || 0));
    const availableSilver = Math.max(0, Math.round(s.economy.treasurySM || 0));
    const basisWounded = lossSync.woundedAdded > 0 ? lossSync.woundedAdded : currentWounded;
    const desiredTriageSave = currentWounded > 0
      ? Math.min(currentWounded, Math.max(1, Math.ceil(basisWounded * 0.5)))
      : 0;
    const chestsNeeded = desiredTriageSave > 0 ? Math.min(2, Math.ceil(desiredTriageSave / 4)) : 0;
    const affordableChests = Math.min(chestsNeeded, availableChests, Math.floor(availableSilver / 120));
    const triageMedicineCost = affordableChests;
    const triageSilverCostSM = affordableChests * 120;
    const triageSaveCount = affordableChests > 0
      ? Math.min(currentWounded, desiredTriageSave, affordableChests * 4)
      : 0;

    const choices = [];
    if (currentWounded > 0 && triageSaveCount > 0 && triageMedicineCost > 0) {
      choices.push({
        id: 'field_triage',
        label: 'Field Triage (Mistress Elowen & Blackthorne Infirmary)',
        description: `Spend ${triageMedicineCost} Medicine Chest${triageMedicineCost === 1 ? '' : 's'} and ${triageSilverCostSM} SM in boiled spirits & suture linen to save ${triageSaveCount} wounded veteran${triageSaveCount === 1 ? '' : 's'} back into active Black Banner rolls.`,
        effects: {
          treasurySM: -triageSilverCostSM,
          medicineChests: -triageMedicineCost,
          woundedRecovered: triageSaveCount,
          honour: 4,
          mercy: 8
        },
        preview: `-${triageSilverCostSM} SM · -${triageMedicineCost} Medicine Chest${triageMedicineCost === 1 ? '' : 's'} · -${triageSaveCount} Wounded (+${triageSaveCount} Active Banner) · +4 Honour · +8 Mercy`
      });
    }

    if (aftermath.outcome === 'victory' && nobleCaptives > 0) {
      choices.push({
        id: 'ransom_captives',
        label: 'Ransom Noble Captives Under Heralds’ Seal',
        description: `Exchange ${nobleCaptives} captured banneret${nobleCaptives === 1 ? '' : 's'} and knights through neutral chancery factors for silver indemnity.`,
        effects: {
          treasurySM: nobleRansomBonusSM,
          honour: 0,
          legality: 4
        },
        preview: `+${nobleRansomBonusSM.toLocaleString()} SM · +0 Honour (Neutral) · +4 Legality`
      });
    }

    if (aftermath.outcome === 'victory' && prisonersCaptured > 0) {
      choices.push({
        id: 'parole_levies',
        label: 'Parole Common Levies on Sworn Oath',
        description: `Release ${prisonersCaptured} conscripted footm${prisonersCaptured === 1 ? 'an' : 'en'} on sworn oath never to bear arms north of Frostgate or Greybridge again.`,
        effects: {
          honour: 10,
          mercy: 12,
          legality: 4
        },
        preview: '+10 Honour · +12 Mercy · +4 Legality'
      });
      choices.push({
        id: 'execute_oathbreakers',
        label: 'Execute Oathbreakers Under Compact Law',
        description: 'Enforce the iron border articles of the Black Warrant against armed trespassers who crossed the closed frontier.',
        effects: {
          dread: 14,
          mercy: -10,
          legality: 4
        },
        preview: '+14 Dread · -10 Mercy · +4 Legality'
      });
    }

    if (aftermath.outcome === 'defeat' || prisonersCaptured === 0 || choices.length === 0) {
      choices.push({
        id: 'consolidate_ranks',
        label: aftermath.outcome === 'victory'
          ? 'Consolidate Field Lines & Muster Roll'
          : 'Orderly Rearguard Withdrawal & Roll Call',
        description: aftermath.outcome === 'victory'
          ? 'Reform company standards, recover unbroken shafts from the field, and certify the engagement roll with Marshal Cedric Ravenshield.'
          : 'Maintain rear-guard shield discipline, bring off the baggage wagons intact, and re-form the Banner along the defensible ridge.',
        effects: aftermath.outcome === 'victory'
          ? { legality: 4, honour: 2 }
          : { legality: 2, honour: 1 },
        preview: aftermath.outcome === 'victory'
          ? '+4 Legality · +2 Honour'
          : '+2 Legality · +1 Honour'
      });
    }

    s.politics.pendingBattleAftermath = {
      id: battleId,
      battleId,
      battleSequence: s.meta.battleSequence,
      locationId: aftermath.locationId || null,
      title: label,
      outcome: aftermath.outcome,
      fatalities: lossSync.fatalities,
      permanentDeathsTotal: lossSync.permanentDeathsTotal,
      woundedAdded: lossSync.woundedAdded,
      currentWounded: s.logistics.blackBanner.wounded,
      triageSaveCount,
      triageMedicineCost,
      triageSilverCostSM,
      enemyLosses,
      prisonersCaptured,
      nobleCaptives,
      baseRansomCollectedSM: aftermath.outcome === 'victory' ? aftermath.ransomValueSM : 0,
      arrowsUsed: lossSync.arrowsUsed || aftermath.arrowsUsed || 0,
      equipmentWearPct: lossSync.equipmentWearPct || aftermath.equipmentWearPct || 0,
      operationalFatigueDelta: lossSync.operationalFatigueDelta || aftermath.operationalFatigueDelta || 0,
      endingMoraleAvg: aftermath.endingMoraleAvg ?? null,
      eldarWoundedSevere: Boolean(aftermath.eldarWoundedSevere),
      unitCasualtiesByRole: aftermath.unitCasualtiesByRole || null,
      regencyIncapacityMsg,
      resolved: false,
      choices
    };

    const message = `${label}: ${String(aftermath.outcome).toUpperCase()} (${lossSync.fatalities} slain, ${lossSync.woundedAdded} wounded in infirmary, ${enemyLosses} enemy casualties, ${prisonersCaptured} prisoners captured, +${aftermath.outcome === 'victory' ? aftermath.ransomValueSM : 0} SM ransoms).`;
    ensureBattleReplays(s);
    const savedReplay = recordBattleReplay(s, {
      ...aftermath,
      tacticalReplay: rawAftermath?.tacticalReplay || aftermath.tacticalReplay || null,
      battleId,
      fatalities: lossSync.fatalities,
      woundedRecoverable: lossSync.woundedAdded,
      enemyLosses,
      prisonersCaptured,
      nobleCaptives
    }, this.graph);
    if (savedReplay && s.politics.pendingBattleAftermath) {
      s.politics.pendingBattleAftermath.replayId = savedReplay.id;
    }
    recordBattleCausalImpact(s, this.graph, aftermath);
    this.logChronicle('Tactical Battle', message);
    if (regencyIncapacityMsg) this.logChronicle('Standing Regency', regencyIncapacityMsg);
    this.evaluateCampaignEndings();
    this.emit('battleAftermath', s.politics.pendingBattleAftermath);
    this.emit('stateChanged', s);
    return { ok: true, battleId, replayId: savedReplay?.id || null, message, lossSync, pendingAftermath: s.politics.pendingBattleAftermath };
  }

  resolveBattleAftermath(choiceId) {
    const s = this.state;
    const pending = s.politics.pendingBattleAftermath;
    if (!pending || pending.resolved) {
      return { ok: false, reason: 'no_pending_aftermath', message: 'No pending battle aftermath decision.' };
    }
    const choice = (pending.choices || []).find(c => c.id === choiceId);
    if (!choice) {
      return { ok: false, reason: 'invalid_choice', message: 'Invalid post-battle aftermath decision.' };
    }
    const eff = choice.effects || {};
    const bb = s.logistics.blackBanner;

    if (choice.id === 'field_triage') {
      const liveWounded = Math.max(0, Math.round(bb.wounded || 0));
      if (liveWounded <= 0) {
        return {
          ok: false,
          reason: 'no_wounded_to_triage',
          message: 'No wounded soldiers remain in the infirmary for field triage.'
        };
      }
      const targetRecover = Math.min(liveWounded, Math.max(1, Math.round(eff.woundedRecovered || pending.triageSaveCount || 0)));
      const chestsRequired = Math.min(2, Math.ceil(targetRecover / 4));
      const silverRequired = chestsRequired * 120;
      if ((bb.medicineChests || 0) < chestsRequired) {
        return {
          ok: false,
          reason: 'insufficient_medicine_chests',
          message: 'Insufficient Medicine Chests in baggage train for field triage.'
        };
      }
      if ((s.economy.treasurySM || 0) < silverRequired) {
        return {
          ok: false,
          reason: 'insufficient_treasury',
          message: `Insufficient treasury (${silverRequired} SM required for field triage).`
        };
      }
      applyTreasuryDelta(s.economy, -silverRequired);
      bb.medicineChests = Math.max(0, (bb.medicineChests || 0) - chestsRequired);
      bb.wounded = Math.max(0, liveWounded - targetRecover);
      bb.mobilizedStrength = Math.min(bb.totalSworn, bb.mobilizedStrength + targetRecover);
      reconcileBlackBannerCompanies(bb);
      this.awardSkillXp('medicine', 18);
    } else {
      if (choice.id === 'ransom_captives' && (pending.nobleCaptives || 0) <= 0) {
        return { ok: false, reason: 'no_noble_captives', message: 'No noble captives available to ransom.' };
      }
      if ((choice.id === 'parole_levies' || choice.id === 'execute_oathbreakers') && (pending.prisonersCaptured || 0) <= 0) {
        return { ok: false, reason: 'no_prisoners_captured', message: 'No captured prisoners available for disposition.' };
      }
      if ((eff.treasurySM || 0) < 0 && s.economy.treasurySM + eff.treasurySM < 0) {
        return { ok: false, reason: 'insufficient_treasury', message: `Insufficient treasury (${Math.abs(eff.treasurySM)} SM required).` };
      }
      if ((eff.medicineChests || 0) < 0 && (bb.medicineChests || 0) + eff.medicineChests < 0) {
        return { ok: false, reason: 'insufficient_medicine_chests', message: 'Insufficient Medicine Chests in baggage train.' };
      }
      if (eff.treasurySM) applyTreasuryDelta(s.economy, eff.treasurySM);
      if (eff.medicineChests) bb.medicineChests = Math.max(0, (bb.medicineChests || 0) + eff.medicineChests);
      if (eff.woundedRecovered) {
        const actualSaved = Math.min(bb.wounded || 0, eff.woundedRecovered);
        bb.wounded = Math.max(0, (bb.wounded || 0) - actualSaved);
        bb.mobilizedStrength = Math.min(bb.totalSworn, bb.mobilizedStrength + actualSaved);
        reconcileBlackBannerCompanies(bb);
        this.awardSkillXp('medicine', 18);
      }
    }

    if (eff.honour) s.morality.honour = Math.max(-100, Math.min(100, s.morality.honour + eff.honour));
    if (eff.legality) s.morality.legality = Math.max(-100, Math.min(100, s.morality.legality + eff.legality));
    if (eff.dread) s.morality.dread = Math.max(-100, Math.min(100, s.morality.dread + eff.dread));
    if (eff.mercy) s.morality.mercy = Math.max(-100, Math.min(100, s.morality.mercy + eff.mercy));

    pending.resolved = true;
    pending.chosenChoiceId = choice.id;
    s.politics.lastResolvedBattleAftermath = { ...pending };
    s.politics.pendingBattleAftermath = null;
    s.lastResolvedBattleAftermath = { ...pending };
    s.pendingBattleAftermath = null;

    const msg = `Post-Battle Aftermath (${pending.title}): ${choice.label} (${choice.preview}).`;
    this.logChronicle('Battle Aftermath', msg);
    this.evaluateCampaignEndings();
    this.emit('stateChanged', s);
    return { ok: true, message: msg, choice };
  }

  declareWar(defenderPolityId, options = {}) {
    const s = this.state;
    const attackerPolityId = options.attackerPolityId || 'garamov_domain';
    const res = declarePolityWar(s, this.graph, attackerPolityId, defenderPolityId, options);
    if (!res.ok) return { ok: false, code: res.code, message: res.reason };
    this.logChronicle('Declaration of War', res.message);
    recordTerritorialCausalEvent(s, this.graph, {
      type: 'WAR_DECLARED',
      title: `Formal War Declared: ${res.war.name}`,
      summary: res.message,
      originNodeId: s.logistics?.playerParty?.locationId || 'blackthorne_keep',
      affectedEntities: [...res.war.attackers, ...res.war.defenders, ...(res.war.warGoals || [])],
      stateMutations: [`activeWars.add(${res.war.id})`]
    });
    this.markDirty(DIRTY_ALL);
    this.emit('stateChanged', s);
    return res;
  }

  proposePeaceSettlement(warId, terms = {}) {
    const s = this.state;
    const res = ratifyPeaceSettlement(s, this.graph, warId, terms);
    if (!res.ok) return res;
    this.logChronicle('Peace Settlement', res.message);
    const affectedHoldings = [
      ...(res.cededDetails || []).map(c => c.holdingId),
      ...(res.returnedDetails || []).map(r => r.holdingId)
    ];
    recordTerritorialCausalEvent(s, this.graph, {
      type: res.cededDetails?.length ? 'HOLDING_CEDED' : 'PEACE_RATIFIED',
      title: `Peace Ratified: ${res.war.name}`,
      summary: res.message,
      originNodeId: affectedHoldings[0] || s.logistics?.playerParty?.locationId || 'blackthorne_keep',
      affectedEntities: [...res.war.attackers, ...res.war.defenders, ...affectedHoldings],
      stateMutations: [
        `concludedWars.add(${res.war.id})`,
        ...(res.cededDetails || []).map(c => `settlementStates.${c.holdingId}.ownerPolityId=${c.newOwnerId}`)
      ]
    });
    this.awardSkillXp('diplomacy', 28);
    recalculateBudgetProjection(s.economy, s.logistics, computeTerritorialFiscalImpact(s, 'garamov_domain'), s.academy);
    this.markDirty(DIRTY_ALL);
    this.emit('stateChanged', s);
    return res;
  }

  liberateHolding(settlementId, actorPolityId = 'garamov_domain', options = {}) {
    const s = this.state;
    const res = liberateOrRecaptureHolding(s, this.graph, settlementId, actorPolityId, options);
    if (!res.ok) return res;
    this.logChronicle(res.liberated ? 'Liberation' : 'Recapture', res.message);
    recordTerritorialCausalEvent(s, this.graph, {
      type: res.liberated ? 'HOLDING_LIBERATED' : 'HOLDING_OCCUPIED',
      title: `${res.liberated ? 'Holding Liberated' : 'Holding Recaptured'}: ${settlementId}`,
      summary: res.message,
      originNodeId: settlementId,
      affectedEntities: [res.legalOwnerId, res.controllerId, settlementId],
      stateMutations: [`settlementStates.${settlementId}.controllerPolityId=${res.controllerId}`]
    });
    recalculateBudgetProjection(s.economy, s.logistics, computeTerritorialFiscalImpact(s, 'garamov_domain'), s.academy);
    this.markDirty(DIRTY_ALL);
    this.emit('stateChanged', s);
    return res;
  }

  applySuccessionOrVassalage(polityId, options = {}) {
    const s = this.state;
    const lr = s.livingRealm;
    const pp = lr?.polityPolitics?.[polityId];
    const currentDay = Math.max(1, (s.meta?.totalDaysElapsed || 0) + 1);

    if (options.reaffirmRegency && polityId === 'garamov_domain') {
      if (!pp) return { ok: false, message: 'Garamov Domain political ledger is unavailable.' };
      if (Number.isFinite(pp.lastRegencyWritDay) && (currentDay - pp.lastRegencyWritDay) < 30) {
        const waitDays = 30 - (currentDay - pp.lastRegencyWritDay);
        return { ok: false, message: `House Garamov Regency Writ was recently sealed (next reaffirmation available in ${waitDays}d).` };
      }
      pp.lastRegencyWritDay = currentDay;
      pp.heirId = options.heirId || pp.heirId || 'aliya_jamiyeva';
      pp.legitimacy = Math.min(100, Number(pp.legitimacy ?? 84) + 3);
      pp.vassalLoyaltyAvg = Math.min(100, Number(pp.vassalLoyaltyAvg ?? 82) + 2);
      pp.conspiracyPressure = Math.max(0, Number(pp.conspiracyPressure ?? 18) - 3);
      if (s.politics) s.politics.legitimacy = Math.min(100, Number(s.politics.legitimacy ?? 84) + 3);
      const res = applyPolitySuccessionOrVassalage(s, this.graph, polityId, {
        heirId: pp.heirId,
        reason: 'House Garamov Standing Regency Writ Reaffirmed'
      });
      const msg = 'Sealed House Garamov Standing Regency Writ (Aliya Jamiyeva confirmed Acting Regent · +3 Legitimacy · +2 Vassal Loyalty · -3 Conspiracy Pressure).';
      this.logChronicle('Sovereign Succession', msg);
      recordTerritorialCausalEvent(s, this.graph, {
        type: 'RULER_SUCCESSION',
        title: 'House Garamov Regency Writ Reaffirmed',
        summary: msg,
        originNodeId: 'blackthorne_keep',
        affectedEntities: ['garamov_domain', 'aliya_jamiyeva'],
        stateMutations: [`polityPolitics.garamov_domain.heirId=${pp.heirId}`, `polityPolitics.garamov_domain.legitimacy=${pp.legitimacy}`]
      });
      this.markDirty(DIRTY_POLITICS | DIRTY_MAP | DIRTY_CHRONICLE);
      this.emit('stateChanged', s);
      return { ...res, ok: true, message: msg };
    }

    const costSM = Math.max(0, Math.round(Number(options.sponsorCostSM || 0)));
    if (costSM > 0 && (s.economy?.treasurySM || 0) < costSM) {
      return { ok: false, message: `Insufficient treasury (${costSM.toLocaleString()} SM required to sponsor lawful succession claimant).` };
    }
    const res = applyPolitySuccessionOrVassalage(s, this.graph, polityId, options);
    if (!res.ok) return res;
    if (costSM > 0 && s.economy) {
      applyTreasuryDelta(s.economy, -costSM);
      if (pp) {
        pp.legitimacy = Math.min(100, Number(pp.legitimacy ?? 60) + 8);
        pp.conspiracyPressure = Math.max(0, Number(pp.conspiracyPressure ?? 35) - 12);
        pp.successionRisk = pp.conspiracyPressure >= 45 ? 'critical' : (pp.conspiracyPressure >= 28 ? 'elevated' : 'low');
      }
    }
    this.logChronicle('Sovereign Succession', res.message);
    recordTerritorialCausalEvent(s, this.graph, {
      type: 'RULER_SUCCESSION',
      title: `Authority Transition: ${polityId}`,
      summary: res.message,
      originNodeId: 'valedorn_city',
      affectedEntities: [polityId, res.liegePolityId].filter(Boolean),
      stateMutations: [`polityPolitics.${polityId}.rulerId=${res.rulerId || 'updated'}`]
    });
    this.markDirty(DIRTY_POLITICS | DIRTY_MAP | DIRTY_CHRONICLE);
    this.emit('stateChanged', s);
    return res;
  }

  startOverlandSiege(settlementId, options = {}) {
    const s = this.state;
    const targetId = settlementId || s.logistics.playerParty.locationId || 'frostgate';
    const attackerPolityId = options.attackerPolityId || 'garamov_domain';
    const init = initiateOverlandSiege(s, this.graph, targetId, attackerPolityId, {
      ...options,
      defenderGranaryDays: options.defenderGranaryDays ?? (s.weather.isWinter ? 21 : 28)
    });
    if (!init.ok) return init;
    const siege = init.siege;
    recordSiegeCausalImpact(s, this.graph, siege);
    this.logChronicle('Overland Siege', init.message);
    if (attackerPolityId === 'garamov_domain') {
      this.awardSkillXp('tactical_cmd', 12);
    }
    this.emit('stateChanged', s);
    return { ok: true, message: init.message, siege };
  }

  advanceOverlandSiegeWorks(settlementId, workType = 'timber_engines') {
    const s = this.state;
    const targetId = settlementId || s.logistics.activeSiege?.settlementId || s.logistics.playerParty.locationId || 'frostgate';
    if (!s.logistics.activeSieges?.[targetId]) {
      const started = this.startOverlandSiege(targetId);
      if (!started.ok) return started;
    }
    const siege = s.logistics.activeSieges[targetId];
    const playerPol = s.player?.polityId || 'garamov_domain';
    if (!siege || (siege.attackerPolityId && siege.attackerPolityId !== playerPol)) {
      return { ok: false, message: `Cannot advance siege works at ${siege?.settlementName || targetId}: siege is led by a hostile force.` };
    }
    const currentDay = (s.meta?.totalDaysElapsed || 0) + 1;
    if (siege.lastWorkDay !== currentDay) {
      siege.lastWorkDay = currentDay;
      siege.worksTodayCount = 0;
    }
    if ((siege.worksTodayCount || 0) >= 2) {
      return { ok: false, message: `5th Sappers have reached their daily engineering shift limit (2/day) at ${siege.settlementName} — advance 1 day before ordering more siege works.` };
    }
    const costSM = workType === 'heavy_trebuchets' ? 600 : 300;
    if (s.economy.treasurySM < costSM) {
      return { ok: false, message: `Constructing siege works requires ${costSM} SM.` };
    }
    applyTreasuryDelta(s.economy, -costSM);
    siege.worksTodayCount = (siege.worksTodayCount || 0) + 1;
    siege.timberSpentT = (siege.timberSpentT || 0) + (workType === 'heavy_trebuchets' ? 20 : 12);
    siege.timberSiegeWorksPct = Math.min(100, (siege.timberSiegeWorksPct || 0) + (workType === 'heavy_trebuchets' ? 35 : 25));
    siege.wallIntegrityPct = Math.max(15, (siege.wallIntegrityPct || 100) - (workType === 'heavy_trebuchets' ? 22 : 14));
    siege.defenderMoralePct = Math.max(15, (siege.defenderMoralePct || 85) - (workType === 'heavy_trebuchets' ? 16 : 10));
    siege.assaultReady = Boolean(
      siege.wallIntegrityPct <= 65
      || siege.defenderMoralePct <= 55
      || siege.timberSiegeWorksPct >= 50
      || siege.defenderGranaryDays <= 10
    );
    siege.status = siege.assaultReady ? 'breach_ready' : 'encircled';
    s.logistics.activeSiege = siege;
    const msg = `5th Sappers advanced timber siege-works at ${siege.settlementName} to ${siege.timberSiegeWorksPct}% (Wall Integrity ${siege.wallIntegrityPct}%, Defender Morale ${siege.defenderMoralePct}%${siege.assaultReady ? ' · BREACH ASSAULT READY' : ''}).`;
    this.logChronicle('Overland Siege', msg);
    this.awardSkillXp('tactical_cmd', 14);
    this.emit('stateChanged', s);
    return { ok: true, message: msg, siege };
  }

  liftOverlandSiege(settlementId) {
    const s = this.state;
    const targetId = settlementId || s.logistics.activeSiege?.settlementId || s.logistics.playerParty.locationId;
    const siege = s.logistics.activeSieges?.[targetId];
    if (!siege) {
      return { ok: false, message: 'No active overland siege at that fortress.' };
    }
    delete s.logistics.activeSieges[targetId];
    const remainingKeys = Object.keys(s.logistics.activeSieges || {});
    s.logistics.activeSiege = remainingKeys.length ? s.logistics.activeSieges[remainingKeys[0]] : null;
    if (s.livingRealm?.settlementStates?.[targetId]) {
      s.livingRealm.settlementStates[targetId].underSiege = false;
    }
    bumpTerritorialRevision(s);
    const msg = `Lifted overland siege lines around ${siege.settlementName}.`;
    this.logChronicle('Overland Siege', msg);
    recordTerritorialCausalEvent(s, this.graph, {
      type: 'SIEGE_LIFTED',
      title: `Siege Lifted at ${siege.settlementName}`,
      summary: msg,
      originNodeId: targetId,
      affectedEntities: [siege.attackerPolityId || 'garamov_domain', siege.polityId || 'valedorn', targetId],
      stateMutations: [`activeSieges.${targetId}=deleted`]
    });
    this.emit('stateChanged', s);
    return { ok: true, message: msg };
  }

  executeSiegeOperation(settlementId, operationType = 'tighten_investment') {
    const s = this.state;
    const targetId = settlementId || s.logistics.activeSiege?.settlementId || s.logistics.playerParty.locationId;
    const siege = s.logistics.activeSieges?.[targetId];
    const playerPol = s.player?.polityId || 'garamov_domain';
    if (!siege || !siege.active) {
      return { ok: false, message: 'No active overland siege at that settlement.' };
    }
    if (siege.attackerPolityId && siege.attackerPolityId !== playerPol) {
      return { ok: false, message: `Cannot issue offensive siege orders at ${siege.settlementName || targetId}: siege is led by ${siege.attackerPolityId}.` };
    }

    if (operationType === 'tighten_investment') {
      const currentDay = (s.meta?.totalDaysElapsed || 0) + 1;
      if (siege.lastTightenDay === currentDay) {
        return { ok: false, message: `Investment lines around ${siege.settlementName} were already tightened today.` };
      }
      const costSM = 250;
      if ((s.economy.treasurySM || 0) < costSM) {
        return { ok: false, message: `Tightening siege investment requires ${costSM} SM.` };
      }
      applyTreasuryDelta(s.economy, -costSM);
      siege.lastTightenDay = currentDay;
      siege.investmentTightened = true;
      siege.defenderGranaryDays = Math.max(0, (siege.defenderGranaryDays ?? 21) - 5);
      siege.defenderMoralePct = Math.max(10, (siege.defenderMoralePct ?? 80) - 12);
      const msg = `Investment tightened around ${siege.settlementName} (250 SM): defender granaries dropped to ${siege.defenderGranaryDays}d, morale to ${siege.defenderMoralePct}%.`;
      this.logChronicle('Overland Siege', msg);
      this.emit('stateChanged', s);
      return { ok: true, message: msg, siege };
    }

    if (operationType === 'intercept_relief') {
      const currentDay = (s.meta?.totalDaysElapsed || 0) + 1;
      if (siege.lastInterceptDay === currentDay) {
        return { ok: false, message: `Black Banner outriders have already swept relief approaches around ${siege.settlementName} today.` };
      }
      const costSM = 320;
      if ((s.economy.treasurySM || 0) < costSM) {
        return { ok: false, message: `Intercepting approaching relief columns requires ${costSM} SM.` };
      }
      applyTreasuryDelta(s.economy, -costSM);
      siege.lastInterceptDay = currentDay;
      siege.reliefIntercepted = true;
      siege.defenderMoralePct = Math.max(8, (siege.defenderMoralePct ?? 80) - 14);
      const msg = `Black Banner outriders intercepted relief couriers approaching ${siege.settlementName} (320 SM): garrison morale fell to ${siege.defenderMoralePct}%.`;
      this.logChronicle('Overland Siege', msg);
      this.awardSkillXp('tactical_cmd', 16);
      this.emit('stateChanged', s);
      return { ok: true, message: msg, siege };
    }

    if (operationType === 'negotiate_surrender') {
      const canSurrender = (siege.defenderGranaryDays ?? 24) <= 10
        || (siege.wallIntegrityPct ?? 90) <= 55
        || (siege.defenderMoralePct ?? 80) <= 45;
      if (!canSurrender) {
        siege.parleyAttempts = (siege.parleyAttempts || 0) + 1;
        return {
          ok: false,
          message: `${siege.settlementName} garrison refuses surrender terms while walls (${siege.wallIntegrityPct}%), granary (${siege.defenderGranaryDays}d), and morale (${siege.defenderMoralePct}%) remain high.`
        };
      }
      const occRes = establishMilitaryOccupation(
        s,
        this.graph,
        targetId,
        siege.attackerPolityId || 'garamov_domain',
        { method: 'negotiated_surrender', warId: siege.warId }
      );
      s.logistics.captivesHeld = (s.logistics.captivesHeld || 0) + 12;
      const msg = `${siege.settlementName} accepted Eldar Garamov's lawful surrender terms without street slaughter — walls preserved, 12 garrison officers taken into honourable custody. ${occRes.message || ''}`.trim();
      this.logChronicle('Negotiated Surrender', msg);
      recordTerritorialCausalEvent(s, this.graph, {
        type: 'HOLDING_OCCUPIED',
        title: `${siege.settlementName} Surrendered & Occupied`,
        summary: msg,
        originNodeId: targetId,
        affectedEntities: [occRes.controllerId || 'garamov_domain', occRes.legalOwnerId || siege.polityId, targetId],
        stateMutations: [
          `settlementStates.${targetId}.controllerPolityId=${occRes.controllerId || 'garamov_domain'}`,
          `settlementStates.${targetId}.ownerPolityId=${occRes.legalOwnerId || siege.polityId}`,
          `activeSieges.${targetId}=deleted`
        ]
      });
      this.awardSkillXp('diplomacy', 22);
      recalculateBudgetProjection(s.economy, s.logistics, computeTerritorialFiscalImpact(s, 'garamov_domain'), s.academy);
      this.markDirty(DIRTY_ALL);
      this.emit('stateChanged', s);
      return { ok: true, message: msg, surrendered: true, occupation: occRes.occupation || null, warId: occRes.warId || null };
    }

    return { ok: false, message: `Unknown siege operation "${operationType}".` };
  }

  tickActiveSiegesDaily() {
    const s = this.state;
    const events = [];
    const sieges = s.logistics.activeSieges || {};
    let playerActiveSiege = null;
    for (const key of Object.keys(sieges)) {
      const sg = sieges[key];
      if (!sg || !sg.active) continue;
      const settlementId = sg.settlementId || sg.targetId || key;
      const settlementName = sg.settlementName || sg.targetName || this.graph.getNode(settlementId)?.name || settlementId;
      sg.settlementId = settlementId;
      sg.settlementName = settlementName;
      sg.daysElapsed = (sg.daysElapsed || 0) + 1;
      sg.defenderGranaryDays = Math.max(0, (sg.defenderGranaryDays ?? 24) - 1);
      sg.timberSiegeWorksPct = Math.min(100, (sg.timberSiegeWorksPct || 0) + 8);
      const wallDrop = sg.timberSiegeWorksPct >= 50 ? 6 : 3;
      sg.wallIntegrityPct = Math.max(10, (sg.wallIntegrityPct ?? 92) - wallDrop);
      const starvationPenalty = sg.defenderGranaryDays <= 5 ? 8 : sg.defenderGranaryDays <= 12 ? 5 : 3;
      sg.defenderMoralePct = Math.max(10, (sg.defenderMoralePct ?? 84) - starvationPenalty);
      sg.assaultReady = Boolean(
        sg.wallIntegrityPct <= 65
        || sg.defenderMoralePct <= 55
        || sg.timberSiegeWorksPct >= 50
        || sg.defenderGranaryDays <= 10
      );
      sg.status = sg.defenderGranaryDays === 0 ? 'starved_out' : sg.assaultReady ? 'breach_ready' : 'encircled';

      const isPlayerSiege = (sg.attackerPolityId || 'garamov_domain') === 'garamov_domain';
      const shouldCapitulate = sg.defenderGranaryDays <= 0
        || sg.defenderMoralePct <= 12
        || (!isPlayerSiege && sg.wallIntegrityPct <= 25 && sg.daysElapsed >= 6);

      if (shouldCapitulate) {
        const attackerId = sg.attackerPolityId || 'garamov_domain';
        const method = sg.defenderGranaryDays <= 0 ? 'siege_starvation' : 'siege_capitulation';
        const occRes = establishMilitaryOccupation(s, this.graph, settlementId, attackerId, { method, warId: sg.warId || null });
        sg.active = false;
        delete sieges[key];
        if (s.livingRealm?.settlementStates?.[settlementId]) {
          s.livingRealm.settlementStates[settlementId].underSiege = false;
        }
        if (s.logistics.activeSiege && (s.logistics.activeSiege.settlementId === settlementId || s.logistics.activeSiege.targetId === settlementId)) {
          s.logistics.activeSiege = null;
        }
        if (occRes.ok) {
          const capMsg = `${settlementName} capitulated after ${sg.daysElapsed} days of overland siege (${method.replace(/_/g, ' ')}): ${occRes.message}`;
          events.push(capMsg);
          recordTerritorialCausalEvent(s, this.graph, {
            type: 'HOLDING_OCCUPIED',
            title: `${settlementName} Falls After Siege`,
            summary: capMsg,
            originNodeId: settlementId,
            affectedEntities: [attackerId, occRes.legalOwnerId, settlementId].filter(Boolean),
            stateMutations: [`settlementStates.${settlementId}.controllerPolityId=${attackerId}`]
          });
          recalculateBudgetProjection(s.economy, s.logistics, computeTerritorialFiscalImpact(s, 'garamov_domain'), s.academy);
          this.markDirty(DIRTY_ALL);
        }
        continue;
      }

      if (isPlayerSiege) {
        playerActiveSiege = sg;
      }
      if (sg.assaultReady && sg.daysElapsed === 3) {
        events.push(`Siege of ${settlementName}: outer curtain walls weakened (${sg.wallIntegrityPct}% integrity, ${sg.defenderGranaryDays}d defender grain left) — 2D Walled Siege assault ready.`);
      }
    }
    s.logistics.activeSiege = playerActiveSiege;
    return events;
  }

  /**
   * Detect unpermitted foreign patrols, scouts, or armies approaching or crossing
   * the 565 km Garamov Domain closed-frontier perimeter and emit an authoritative
   * Closed-Frontier Border Interception Warrant prompt.
   */
  checkFrontierInterception() {
    const s = this.state;
    if (!s?.politics || s.politics.activeFrontierInterception) return null;
    const day = (s.meta.totalDaysElapsed || 0) + 1;
    const permits = new Set(s.politics.domainPermits || []);
    const cooldowns = s.politics.frontierInterceptionCooldowns || {};
    const perimeterNodes = getDomainPerimeterNodeIds(s, this.graph);

    for (const p of (s.parties || [])) {
      if (!p || !p.polityId || p.polityId === 'garamov_domain' || p.polityId === 'black_banner') continue;
      if (p.archetype === 'courier' || p.archetype === 'caravan') continue;
      if (permits.has(p.polityId)) continue;
      if ((cooldowns[p.polityId] || 0) > day) continue;

      const nodeId = p.currentNodeId || p.locationId;
      const targetId = p.targetNodeId;
      const hitNodeId = perimeterNodes.has(nodeId) ? nodeId : (perimeterNodes.has(targetId) ? targetId : null);
      if (!hitNodeId) continue;

      const node = this.graph.getNode(hitNodeId);
      const pol = POLITIES.find(x => x.id === p.polityId);
      const interception = {
        id: `int_${p.id}_d${day}`,
        partyId: p.id,
        partyName: p.name || `${pol?.name || p.polityId} Column`,
        polityId: p.polityId,
        polityName: pol?.name || p.polityId,
        nodeId: hitNodeId,
        nodeName: node?.name || hitNodeId,
        strength: p.strength || 180,
        day
      };
      s.politics.activeFrontierInterception = interception;
      this.logChronicle('Closed Frontier', `Border Wardens intercepted unpermitted ${interception.partyName} near ${interception.nodeName}.`);
      this.emit('frontierInterception', interception);
      return interception;
    }
    return null;
  }

  evaluateCampaignEndings() {
    const s = this.state;
    const electorVotes = this.getElectorSupportCount();
    const days = s.meta.totalDaysElapsed || 0;
    const closedPermits = (s.politics.domainPermits || []).length === 0;
    const cassianRec = s.npcMemories?.cassian_garamov;
    const cassianExposed = Boolean(s.politics.veiledCourtExposed) && (cassianRec?.trust ?? 50) <= 30;
    const grain = s.economy.grainStoresT || 0;
    const rawTreasury = Number(s.economy.treasurySM || 0);
    const rawDebt = Math.max(0, Number(s.economy.debtSM || 0));
    const netTreasury = rawTreasury < 0 ? -Math.max(Math.abs(rawTreasury), rawDebt) : (rawTreasury - rawDebt);

    const activePacts = (s.livingRealm?.diplomaticPacts || []).filter(p => p && p.status === 'active');
    const domainLegitimacy = Number(s.livingRealm?.polityPolitics?.garamov_domain?.legitimacy ?? 84);
    const kingmakerMet = Boolean(s.politics?.backedClaimantId && s.politics.backedClaimantId !== 'eldar_garamov' && activePacts.length >= 3 && domainLegitimacy >= 80 && grain >= 1400);
    const coalitionPacts = activePacts.filter(p => ['defensive_pact', 'military_alliance', 'coalition_accord', 'compact_guarantee'].includes(p.type));
    const easternVanguardMet = Boolean(days >= 60 && coalitionPacts.length >= 2 && (s.logistics.blackBanner?.morale || 0) >= 85 && grain >= 1500 && netTreasury >= 0);

    let unlocked = null;
    if (grain <= 0 && (s.logistics.blackBanner.morale || 0) <= 18 && netTreasury < -15000) {
      unlocked = CAMPAIGN_ENDINGS.find(e => e.id === 'winter_famine_collapse');
    } else if (electorVotes >= 4) {
      unlocked = CAMPAIGN_ENDINGS.find(e => e.id === 'crown_recognition');
    } else if (cassianExposed) {
      unlocked = CAMPAIGN_ENDINGS.find(e => e.id === 'shadow_reckoning');
    } else if (kingmakerMet) {
      unlocked = CAMPAIGN_ENDINGS.find(e => e.id === 'kingmaker_compact');
    } else if (easternVanguardMet) {
      unlocked = CAMPAIGN_ENDINGS.find(e => e.id === 'eastern_vanguard');
    } else if (netTreasury >= 150000 && grain >= 2200) {
      unlocked = CAMPAIGN_ENDINGS.find(e => e.id === 'velden_compact');
    } else if (days >= 90 && closedPermits && grain >= 1500 && netTreasury >= 0) {
      unlocked = CAMPAIGN_ENDINGS.find(e => e.id === 'northern_bastion');
    }

    if (unlocked && !s.meta.ending) {
      s.meta.ending = {
        ...unlocked,
        unlockedDay: days + 1,
        electorVotes,
        legacySummary: this.buildCampaignLegacyReport(unlocked)
      };
      this.logChronicle('Campaign Destiny', `${unlocked.title} — ${unlocked.epilogue}`);
      this.emit('endingUnlocked', s.meta.ending);
    }

    const famineCollapsed = Boolean(s.meta.ending?.id === 'winter_famine_collapse' || (grain <= 0 && (s.logistics.blackBanner.morale || 0) <= 18 && netTreasury < -15000));
    return {
      currentEnding: s.meta.ending || null,
      legacyReport: this.buildCampaignLegacyReport(s.meta.ending || unlocked),
      progress: [
        { id: 'crown_recognition', label: 'High Throne Recognition', status: `${electorVotes} / 4 Electors`, met: electorVotes >= 4 },
        { id: 'kingmaker_compact', label: 'Kingmaker of the Reformed Compact', status: kingmakerMet ? 'Ratified' : `${activePacts.length} / 3 Pacts`, met: kingmakerMet },
        { id: 'eastern_vanguard', label: 'Vanguard of the Northern Coalition', status: easternVanguardMet ? 'Coalition Sworn' : `${coalitionPacts.length} / 2 Coalitions`, met: easternVanguardMet },
        { id: 'northern_bastion', label: 'Northern Bastion (90d Compact)', status: `Day ${days + 1} / 90`, met: days >= 90 && closedPermits && grain >= 1500 && netTreasury >= 0 },
        { id: 'shadow_reckoning', label: 'Blood-Ledger Unmasked', status: cassianExposed ? 'Exposed' : 'Hidden', met: cassianExposed },
        { id: 'velden_compact', label: 'Sea-Trade Arbiter', status: `${Math.round(netTreasury).toLocaleString()} / 150,000 SM`, met: netTreasury >= 150000 && grain >= 2200 },
        { id: 'winter_famine_collapse', label: 'Winter Famine Risk', status: famineCollapsed ? 'Collapsed' : (grain <= 400 || netTreasury < 0 ? 'Critical' : grain > 1200 ? 'Secure' : 'Strained'), met: famineCollapsed }
      ]
    };
  }

  buildCampaignLegacyReport(endingObj = null) {
    const s = this.state;
    const days = (s.meta?.totalDaysElapsed || 0) + 1;
    const electorVotes = this.getElectorSupportCount();
    const bb = s.logistics?.blackBanner || {};
    const eco = s.economy || {};
    const battlesWon = s.meta?.battlesWon || 0;
    const battlesLost = s.meta?.battlesLost || 0;
    const cassianStage = s.politics?.cassianInquiry?.stage || (s.politics?.veiledCourtExposed ? 'exposed' : 'unproven');
    const sealsEvidence = Array.isArray(s.politics?.sealsInquiry?.evidenceTags) ? s.politics.sealsInquiry.evidenceTags.length : 0;
    return {
      day: days,
      endingId: endingObj?.id || null,
      endingTitle: endingObj?.title || 'Unsettled Interregnum',
      highThroneVerdict: electorVotes >= 4
        ? `Authenticated by ${electorVotes} of 7 Electors for High Throne Recognition.`
        : (s.politics?.backedClaimantId ? `Backed ${s.politics.backedClaimantId} under Compact terms.` : `Interregnum open (${electorVotes} / 4 Elector seals).`),
      domainVerdict: `Granary ${Math.round(eco.grainStoresT || 0).toLocaleString()} t · Treasury ${Math.round(eco.treasurySM || 0).toLocaleString()} SM · Closed Frontier ${(s.politics?.domainPermits || []).length === 0 ? 'Intact' : `${s.politics.domainPermits.length} Active Writ(s)`}.`,
      blackBannerVerdict: `${bb.mobilizedStrength ?? 200} active / ${bb.totalSworn ?? 1000} sworn · Morale ${Math.round(bb.morale ?? 96)}% · Record ${battlesWon}W-${battlesLost}L.`,
      inquiryVerdict: `Seven Seals Clues: ${sealsEvidence} · Veiled Court Inquiry: ${cassianStage}.`
    };
  }

  buildIlluminatedChronicleExport() {
    const s = this.state;
    const escHtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const electorVotes = this.getElectorSupportCount();
    const unlockedCount = (s.skills.unlockedNodes || []).length;
    const ending = s.meta.ending || null;
    const rows = (s.chronicleLog || []).map(entry =>
      `<tr><td class="num">Day ${entry.day} (${escHtml(entry.watch)})</td><td><strong>${escHtml(entry.category)}</strong></td><td>${escHtml(entry.text)}</td></tr>`
    ).join('');
    const milestoneRows = HISTORICAL_MILESTONES_CODEX.map(ms =>
      `<tr><td class="num">${escHtml(ms.era)}</td><td><strong>${escHtml(ms.title)}</strong></td><td>${escHtml(ms.summary)}</td></tr>`
    ).join('');
    const sectorRows = CHRONICLE_SURVEY_SECTORS.map(sec =>
      `<tr><td><strong>${escHtml(sec.sector)}</strong></td><td class="num">${sec.lengthKm.toFixed(1)} km</td><td class="num">${escHtml(sec.pillars)} (${sec.pillarCount})</td><td class="num">${escHtml(sec.cairns)} (${sec.cairnCount})</td><td>${escHtml(sec.notes)}</td></tr>`
    ).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Blackthorne Illuminated Chronicle — Day ${(s.meta.totalDaysElapsed || 0) + 1}</title>
<style>
  body { background:#12100d; color:#e9dfc8; font-family:Georgia,serif; max-width:960px; margin:28px auto; padding:28px; border:2px solid #b8944f; line-height:1.55; }
  h1, h2 { color:#e6c67e; font-variant:small-caps; letter-spacing:0.06em; }
  h2 { margin-top:26px; border-bottom:1px solid rgba(184,148,79,0.35); padding-bottom:6px; }
  .seal { border:1px solid #b8944f; background:#1b1712; padding:16px 20px; margin-bottom:18px; }
  .motto { color:#cbb37b; font-style:italic; margin:6px 0 10px; }
  .stats { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-bottom:18px; font-size:14px; }
  .stat { background:#181410; border:1px solid rgba(184,148,79,0.45); padding:10px; }
  table { width:100%; border-collapse:collapse; font-size:13px; margin-bottom:14px; }
  th, td { border-bottom:1px solid rgba(184,148,79,0.28); padding:8px 10px; text-align:left; vertical-align:top; }
  th { color:#e6c67e; }
  .num { white-space:nowrap; color:#cbb37b; }
</style>
</head>
<body>
  <div class="seal">
    <h1>The Blackthorne Illuminated Chronicle</h1>
    <p class="motto">“${escHtml(CHRONICLE_BOOK_META.motto)}”</p>
    <p><strong>${escHtml(CHRONICLE_BOOK_META.seriesTitle)} · ${escHtml(CHRONICLE_BOOK_META.title)}</strong><br>${escHtml(CHRONICLE_BOOK_META.arcSpan)}</p>
    <p><strong>Sovereign:</strong> Eldar Garamov · <em>${escHtml(this.getPublicEpithet())}</em></p>
    <p><strong>Recorded Watch:</strong> ${escHtml(this.getFormattedDate())} · <strong>Garamov Survey:</strong> 18,240 km² · 565.0 km frontier · 121 pillars · 387 cairns</p>
    ${ending ? `<p><strong>Destiny Seal:</strong> ${escHtml(ending.title)} — ${escHtml(ending.epilogue)}</p>` : ''}
  </div>
  <div class="stats">
    <div class="stat"><strong>High Throne Electors:</strong><br>${electorVotes} / 7 Supporting (${Math.max(0, 4 - electorVotes)} needed)</div>
    <div class="stat"><strong>Black Banner &amp; Treasury:</strong><br>${s.logistics.blackBanner.mobilizedStrength} / ${s.logistics.blackBanner.totalSworn} Sworn · ${Math.round(s.economy.treasurySM).toLocaleString()} SM</div>
    <div class="stat"><strong>Mastery &amp; Field Record:</strong><br>${unlockedCount} / 1,000 Nodes · ${s.meta.battlesWon || 0}W / ${s.meta.battlesLost || 0}L</div>
  </div>
  <h2>Annals of Blackthorne Keep (${(s.chronicleLog || []).length} Entries)</h2>
  <table>
    <thead><tr><th>Watch</th><th>Category</th><th>Recorded Entry</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <h2>Book I Pre-War Historical Annals (${HISTORICAL_MILESTONES_CODEX.length} Canonical Milestones)</h2>
  <table>
    <thead><tr><th>Epoch</th><th>Historical Event</th><th>Canonical Record</th></tr></thead>
    <tbody>${milestoneRows}</tbody>
  </table>
  <h2>Great Garamov Survey Baseline (7 Clockwise Sectors · 565.0 km)</h2>
  <table>
    <thead><tr><th>Sector</th><th>Length</th><th>Pillars</th><th>Cairns</th><th>Baseline Notes</th></tr></thead>
    <tbody>${sectorRows}</tbody>
  </table>
</body>
</html>`;
  }

  exportSnapshot() {
    // Strip transient in-memory embedding caches before serializing saves
    if (this.state?.npcMemories && typeof this.state.npcMemories === 'object') {
      for (const rec of Object.values(this.state.npcMemories)) {
        if (rec && typeof rec === 'object' && 'dialogueEmbeddingCache' in rec) {
          delete rec.dialogueEmbeddingCache;
        }
      }
    }
    return JSON.stringify(compactSnapshotObject(this.state));
  }

  toJSON() {
    return JSON.parse(JSON.stringify(this.state));
  }

  loadFromSnapshot(snapshot) {
    return this.importSnapshot(snapshot);
  }

  importSnapshot(jsonStr) {
    const raw = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    const expanded = expandSnapshotObject(raw);
    const parsed = migrateSaveStateToV4(JSON.parse(JSON.stringify(expanded || {})), this.graph);
    if (!parsed || !parsed.meta || !parsed.logistics || !parsed.economy) {
      throw new Error('Invalid Black Warrant save archive.');
    }

    const baseEco = createInitialEconomyState();
    const baseLog = createInitialLogisticsState();

    // Hydrate economy while preserving all Sprint 2 & Sprint 4 fields
    this.state.economy = {
      ...baseEco,
      ...parsed.economy,
      revenueBreakdown: {
        ...baseEco.revenueBreakdown,
        ...(parsed.economy.revenueBreakdown || {})
      },
      spendingBreakdown: {
        ...baseEco.spendingBreakdown,
        ...(parsed.economy.spendingBreakdown || {})
      },
      marketHistory: {
        ...baseEco.marketHistory,
        ...(parsed.economy.marketHistory || {})
      },
      delegations: {
        ...baseEco.delegations,
        ...(parsed.economy.delegations || {})
      }
    };

    // Hydrate logistics including Sprint 2 activeSieges, continuousFieldDays, reservists, and Black Banner replacement pipeline
    const hydratedSieges = { ...(parsed.logistics.activeSieges || {}) };
    if (parsed.logistics.activeSiege?.settlementId && !hydratedSieges[parsed.logistics.activeSiege.settlementId]) {
      hydratedSieges[parsed.logistics.activeSiege.settlementId] = { ...parsed.logistics.activeSiege };
    }
    const importedPlayerPol = parsed.player?.polityId || this.state.player?.polityId || 'garamov_domain';
    const isPlayerLedSiege = (sg) => Boolean(sg && sg.active !== false && (!sg.attackerPolityId || sg.attackerPolityId === importedPlayerPol));
    const preferredSiege = parsed.logistics.activeSiege?.settlementId
      ? hydratedSieges[parsed.logistics.activeSiege.settlementId]
      : null;
    const hydratedActiveSiege = isPlayerLedSiege(preferredSiege)
      ? preferredSiege
      : (Object.values(hydratedSieges).find(isPlayerLedSiege) || null);

    const syncedReservists = Math.max(
      Number(parsed.logistics.domainForces?.reservistsCalled || 0),
      Number(parsed.logistics.reservistsCalled || 0)
    );
    const syncedContinuousFieldDays = Math.max(
      Number(parsed.logistics.playerParty?.continuousFieldDays || 0),
      Number(parsed.logistics.continuousFieldDays || 0)
    );
    const syncedStragglerAttrition = Math.max(
      Number(parsed.logistics.playerParty?.stragglerAttritionTotal || 0),
      Number(parsed.logistics.stragglerAttritionTotal || 0)
    );
    const syncedFieldWarning = parsed.logistics.playerParty?.fieldAttritionWarning
      || parsed.logistics.fieldAttritionWarning
      || baseLog.playerParty.fieldAttritionWarning
      || null;
    const syncedPermanentDeaths = Math.max(
      Number(parsed.logistics.blackBanner?.permanentDeaths || 0),
      Number(parsed.logistics.permanentDeaths || 0)
    );
    const syncedReplacementPoolYear = Number(
      parsed.logistics.blackBanner?.replacementPoolYear
      || parsed.logistics.replacementPoolYear
      || baseLog.blackBanner.replacementPoolYear
      || 28
    );
    const syncedReplacementProgressDays = Math.max(
      Number(parsed.logistics.blackBanner?.replacementProgressDays || 0),
      Number(parsed.logistics.replacementProgressDays || 0)
    );
    const syncedReplacementsInductedTotal = Math.max(
      Number(parsed.logistics.blackBanner?.replacementsInductedTotal || 0),
      Number(parsed.logistics.replacementsInductedTotal || 0)
    );

    const {
      reservistsCalled: _legacyRes,
      continuousFieldDays: _legacyFieldDays,
      stragglerAttritionTotal: _legacyStraggler,
      fieldAttritionWarning: _legacyWarn,
      permanentDeaths: _legacyDeaths,
      replacementPoolYear: _legacyPool,
      replacementProgressDays: _legacyProg,
      replacementsInductedTotal: _legacyInducted,
      ...cleanParsedLogistics
    } = parsed.logistics;

    this.state.logistics = {
      ...baseLog,
      ...cleanParsedLogistics,
      ...(Array.isArray(parsed.logistics.regencyCourierQueue)
        ? { regencyCourierQueue: parsed.logistics.regencyCourierQueue.map(item => ({ ...item })) }
        : {}),
      blackBanner: {
        ...baseLog.blackBanner,
        ...(parsed.logistics.blackBanner || {}),
        permanentDeaths: syncedPermanentDeaths,
        replacementPoolYear: syncedReplacementPoolYear,
        replacementProgressDays: syncedReplacementProgressDays,
        replacementsInductedTotal: syncedReplacementsInductedTotal
      },
      domainForces: {
        ...baseLog.domainForces,
        ...(parsed.logistics.domainForces || {}),
        reservistsCalled: syncedReservists
      },
      playerParty: {
        ...baseLog.playerParty,
        ...(parsed.logistics.playerParty || {}),
        continuousFieldDays: syncedContinuousFieldDays,
        stragglerAttritionTotal: syncedStragglerAttrition,
        fieldAttritionWarning: syncedFieldWarning
      },
      equipment: {
        ...baseLog.equipment,
        ...(parsed.logistics.equipment || {}),
        durability: {
          ...baseLog.equipment.durability,
          ...(parsed.logistics.equipment?.durability || {})
        }
      },
      activeSieges: hydratedSieges,
      activeSiege: hydratedActiveSiege
    };

    // Hydrate politics including Sprint 2 storyFlags and pendingBattleAftermath / lastResolvedBattleAftermath
    const hydratedPendingAftermath = parsed.politics?.pendingBattleAftermath || parsed.pendingBattleAftermath
      ? { ...(parsed.politics?.pendingBattleAftermath || parsed.pendingBattleAftermath) }
      : null;
    const hydratedLastAftermath = parsed.politics?.lastResolvedBattleAftermath || parsed.lastResolvedBattleAftermath
      ? { ...(parsed.politics?.lastResolvedBattleAftermath || parsed.lastResolvedBattleAftermath) }
      : null;

    const freshState = this.createInitialState({
      seed: parsed.meta?.seed ?? 0,
      startCharacterId: parsed.meta?.playerCharacterId || 'eldar_garamov',
      toneMode: parsed.meta?.toneMode || 'canon_grounded'
    });

    this.state.politics = {
      ...freshState.politics,
      ...(parsed.politics || {}),
      factionPostures: parsed.politics?.factionPostures && typeof parsed.politics.factionPostures === 'object'
        ? Object.fromEntries(Object.entries(parsed.politics.factionPostures).map(([k, v]) => [k, v && typeof v === 'object' ? { ...v, actionCooldowns: { ...(v.actionCooldowns || {}) } } : v]))
        : {},
      polityActionLog: Array.isArray(parsed.politics?.polityActionLog)
        ? parsed.politics.polityActionLog.map(entry => ({ ...entry }))
        : [],
      storyFlags: {
        ...(parsed.politics?.storyFlags || {})
      },
      resolvedEventIds: Array.isArray(parsed.politics?.resolvedEventIds)
        ? [...parsed.politics.resolvedEventIds]
        : [],
      pendingBattleAftermath: hydratedPendingAftermath,
      lastResolvedBattleAftermath: hydratedLastAftermath,
      cassianInquiry: ensureCassianInquiryState(parsed),
      veyraGrainCrisis: ensureVeyraGrainCrisisState(parsed),
      garamovDomainOperations: ensureGaramovDomainOperations(parsed),
      veiledCourtExposed: Boolean(parsed.politics?.veiledCourtExposed),
      activeTreaties: Array.isArray(parsed.politics?.activeTreaties)
        ? JSON.parse(JSON.stringify(parsed.politics.activeTreaties))
        : [],
      greybridgeRepaired: Boolean(parsed.politics?.greybridgeRepaired),
      watchStationsFortified: Math.max(0, Math.min(31, Number(parsed.politics?.watchStationsFortified || 0))),
      lastCipherSweepDay: Math.max(0, Number(parsed.politics?.lastCipherSweepDay || 0))
    };
    this.state.academy = ensureAcademyState(parsed);
    this.state.pendingBattleAftermath = hydratedPendingAftermath;
    this.state.lastResolvedBattleAftermath = hydratedLastAftermath;

    this.state.meta = {
      ...freshState.meta,
      ...parsed.meta,
      appliedBattleIds: Array.isArray(parsed.meta?.appliedBattleIds) ? [...parsed.meta.appliedBattleIds] : [],
      schemaVersion: SAVE_SCHEMA_VERSION,
      version: '5.0.0'
    };
    this.state.clock = parsed.clock ? { ...freshState.clock, ...parsed.clock } : freshState.clock;
    this.state.weather = parsed.weather ? { ...freshState.weather, ...parsed.weather } : freshState.weather;
    this.state.monolithCommand = ensureMonolithCommandState(parsed.monolithCommand || freshState.monolithCommand);
    // Blackfrost is authoritative campaign state: restore the saved weather, road, crossing,
    // watch-network and incident ledgers rather than retaining the receiving instance defaults.
    this.state.blackfrost = ensureBlackfrostState(
      parsed.blackfrost && typeof parsed.blackfrost === 'object'
        ? JSON.parse(JSON.stringify(parsed.blackfrost))
        : createInitialBlackfrostState()
    );
    this.state.morality = parsed.morality ? { ...freshState.morality, ...parsed.morality } : freshState.morality;
    this.state.roguery = parsed.roguery ? { ...freshState.roguery, ...parsed.roguery } : freshState.roguery;
    this.state.skills = parsed.skills ? { ...freshState.skills, ...parsed.skills } : freshState.skills;
    this.state.dynasty = parsed.dynasty ? { ...freshState.dynasty, ...parsed.dynasty } : freshState.dynasty;
    this.state.npcMemories = parsed.npcMemories && typeof parsed.npcMemories === 'object' ? JSON.parse(JSON.stringify(parsed.npcMemories)) : {};
    if (parsed.persistentNpcMemories && typeof parsed.persistentNpcMemories === 'object') {
      this.state.persistentNpcMemories = JSON.parse(JSON.stringify(parsed.persistentNpcMemories));
    } else {
      this.state.persistentNpcMemories = {};
    }
    ensurePersistentNpcMemories(this.state);
    if (parsed.timelapse && typeof parsed.timelapse === 'object') {
      this.state.timelapse = JSON.parse(JSON.stringify(parsed.timelapse));
    } else {
      this.state.timelapse = createInitialTimelapseState();
    }
    ensureTimelapseState(this.state);
    this.state.battleReplays = Array.isArray(parsed.battleReplays)
      ? JSON.parse(JSON.stringify(parsed.battleReplays))
      : [];
    ensureBattleReplays(this.state);
    if (parsed.resolvedTopics) this.state.resolvedTopics = { ...parsed.resolvedTopics };
    this.state.dispatchResponses = parsed.dispatchResponses && typeof parsed.dispatchResponses === 'object'
      ? { ...parsed.dispatchResponses }
      : {};
    this.state.intelligence = parsed.intelligence && typeof parsed.intelligence === 'object'
      ? {
          lastKnownSightings: { ...(parsed.intelligence.lastKnownSightings || {}) },
          anomalies: Array.isArray(parsed.intelligence.anomalies) ? [...parsed.intelligence.anomalies] : [],
          omniscientMapDebug: Boolean(parsed.intelligence.omniscientMapDebug)
        }
      : { lastKnownSightings: {}, anomalies: [], omniscientMapDebug: false };
    if (parsed.livingRealm) {
      this.state.livingRealm = parsed.livingRealm;
      if (this.state.livingRealm.siteTerritorialOverrides && typeof this.state.livingRealm.siteTerritorialOverrides === 'object') {
        if (!this.state.livingRealm.generatedTerritorialOverrides || typeof this.state.livingRealm.generatedTerritorialOverrides !== 'object') {
          this.state.livingRealm.generatedTerritorialOverrides = {};
        }
        for (const [gid, ov] of Object.entries(this.state.livingRealm.siteTerritorialOverrides)) {
          if (ov && !this.state.livingRealm.generatedTerritorialOverrides[gid]) {
            this.state.livingRealm.generatedTerritorialOverrides[gid] = ov;
          }
        }
        delete this.state.livingRealm.siteTerritorialOverrides;
      }
    }
    this.state.deepReach = parsed.deepReach && typeof parsed.deepReach === 'object'
      ? ensureDeepReachState(JSON.parse(JSON.stringify(parsed.deepReach)))
      : createInitialDeepReachState();
    ensureTerritorialState(this.state, this.graph);
    ensureWarCouncilState(this.state);
    this.state.eventEcosystem = ensureCampaignEventState(parsed);
    const baseExpansion = createInitialWorldExpansionState(this.state.meta.seed, this.graph);
    if (parsed.worldExpansion && typeof parsed.worldExpansion === 'object') {
      this.state.worldExpansion = {
        ...baseExpansion,
        ...parsed.worldExpansion,
        regionalStability: {
          ...baseExpansion.regionalStability,
          ...(parsed.worldExpansion.regionalStability || {})
        },
        regionalMarketAccess: {
          ...baseExpansion.regionalMarketAccess,
          ...(parsed.worldExpansion.regionalMarketAccess || {})
        },
        roadConditions: { ...(parsed.worldExpansion.roadConditions || {}) },
        visitedGeneratedIds: Array.isArray(parsed.worldExpansion.visitedGeneratedIds)
          ? [...parsed.worldExpansion.visitedGeneratedIds]
          : []
      };
    } else {
      this.state.worldExpansion = baseExpansion;
    }
    if (Array.isArray(parsed.parties)) this.state.parties = parsed.parties;
    if (parsed.martialRegister) {
      this.state.martialRegister = ensureMartialRegisterState(parsed.martialRegister, {
        issuedDay: (this.state.meta?.totalDaysElapsed || 0) + 1
      });
    } else {
      const issuedDay = (this.state.meta?.totalDaysElapsed || 0) + 1;
      const issuedHour = Number(this.state.clock?.hour ?? 6);
      const issuedWatch = WATCH_NAMES[Math.floor(issuedHour / 6) % 4];
      this.state.martialRegister = createInitialMartialRegisterState({ issuedDay, issuedWatch });
      const baseParties = Array.isArray(this.state.parties) ? this.state.parties : [];
      const retainedParties = baseParties.filter(party =>
        party?.missionDocumentId !== MARTIAL_REGISTER_DOCUMENT_ID
        && party?.payload?.documentId !== MARTIAL_REGISTER_DOCUMENT_ID
      );
      this.state.parties = [
        ...retainedParties,
        ...createInitialMartialRegisterCourierParties(this.graph, this.state.martialRegister, {
          speedKmDay: MARCH_RATES_KM_DAY.courier
        })
      ];
    }
    if (Array.isArray(parsed.quests)) this.state.quests = parsed.quests;
    this.state.alerts = Array.isArray(parsed.alerts)
      ? parsed.alerts.slice(0, 24).map(a => (a && typeof a === 'object' ? { ...a } : a))
      : [];
    if (Array.isArray(parsed.chronicleLog)) this.state.chronicleLog = parsed.chronicleLog;
    this.state.worldEvents = Array.isArray(parsed.worldEvents)
      ? parsed.worldEvents.slice(0, CAMPAIGN_WORLD_EVENT_LIMIT)
      : [];
    if (typeof parsed.tutorialStep === 'number') this.state.tutorialStep = parsed.tutorialStep;

    // Restore deterministic RNG stream position
    this._initSeededRng(this.state.meta.seed, this.state.meta.rngCalls || 0);

    // Reconcile Black Banner company rosters, fiscal treasury/debt invariant, and budget projection
    reconcileBlackBannerCompanies(this.state.logistics.blackBanner);
    reconcileTreasuryAndDebt(this.state.economy);
    recalculateBudgetProjection(this.state.economy, this.state.logistics, this.state.academy);
    if (!parsed.intelligence || !parsed.intelligence.lastKnownSightings || Object.keys(parsed.intelligence.lastKnownSightings).length === 0) {
      updateIntelligenceSightings(this.state, this.graph);
    }
    const loadedFp = computeAuthoritativeStateFingerprint(this.state);
    if (!this.state.meta.lastDailyChecksum) {
      this.state.meta.lastDailyChecksum = loadedFp.checksum8;
    }
    if (!this.state.meta.lastDomainFingerprints) {
      this.state.meta.lastDomainFingerprints = loadedFp.domains;
    }
    this.state.meta.lastInvariantStatus = this.validateInvariants();

    this.markDirty(DIRTY_ALL);
    this.emit('stateChanged', this.state, this.consumeDirtyMask());
    return this.state;
  }
}

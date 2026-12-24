import { createInitialIndependentCompanyState } from './independent-companies.js';
import { ACADEMY_COMBAT_SKILLS, BLACK_BANNER_QUALIFICATION_FLOOR } from './blackthorne-academy.js';
/**
 * Sprint 4: THE LIVING REALM — Unified Deterministic World Simulation Spine
 *
 * Single cohesive simulation core coupling:
 *   - 7-Pass Deterministic Daily Tick Pipeline (Season -> Economy/Trade -> Military/Supply ->
 *     Politics/Legitimacy -> Epistemic & Autonomous NPC Utility AI -> Causal Consequences -> Chronicle)
 *   - Epistemic Boundary & Physical Courier Propagation (~55 km/day over ProvinceGraph)
 *   - Directed Pairwise Relationship Graph (A -> B independent of B -> A) with active opinion modifiers
 *   - Autonomous NPC Trait Vectors, Voice/Register Profiles, Ranked Goal Stacks & Utility AI
 *   - Predicate -> Event -> Consequence Engine with rootCauses[], cooldowns & deduplication
 *   - Save Schema v4 Migration & State-Invariant Validator
 */

import { CANON_ANCHORS, CANON_SETTLEMENTS, POLITIES, CANON_CHARACTERS } from './canon-data.js';
import { GARAMOV_FOUR_AUTONOMOUS_AGENT_PROFILES, GARAMOV_FOUR_INITIAL_DIRECTED_EDGES } from './garamov-four-character-canon.js';
import { BLACKTHORNE_HOUSEHOLD_INITIAL_DIRECTED_EDGES } from './blackthorne-household-canon.js';
import { BLACKTHORNE_COURT_AUTONOMOUS_AGENT_PROFILES, BLACKTHORNE_COURT_INITIAL_DIRECTED_EDGES } from './blackthorne-court-cast.js';
import { TOGRUL_GARAMOV_CANON } from './togrul-garamov-canon.js';
import {
  REGIONAL_LEADERS_12,
  ALL_COGNITIVE_NPCS,
  SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY,
  getAuthoritativeCharacter,
  buildIndividualCharacterSchedule,
  isDeceasedHistoricalCharacter,
  buildCharacterCognitiveIdentity
} from './npc-dossiers.js';
import { reconcileBlackBannerCompanies } from './logistics.js';
import { expandSnapshotObject } from './save-compactor.js';
import { recordTogrulKaelSharedExperience } from './togrul-kael-brotherhood.js';
import { computeReservistLaborPenalty, getTotalDomainPopulation } from './economy.js';
import {
  GOVERNED_LOG_MAX,
  GOVERNED_GENERATED_OVERRIDES_MAX,
  createInitialGovernedContinentState,
  ensureGovernedContinentState,
  tickGovernedContinentDaily,
  applyNpcCivicDecision
} from './governed-continent.js';
import {
  ensureTerritorialState,
  getDynamicSupplyDepotsForPolity,
  arePolitiesAtWar
} from './territorial-engine.js';

export const SAVE_SCHEMA_VERSION = 5;

export const GOAL_ARCHETYPES = Object.freeze([
  'survival',
  'dynastic_security',
  'territorial_expansion',
  'wealth',
  'vengeance',
  'loyalty_duty',
  'romantic_bond',
  'usurpation'
]);

const CANON_TRADE_CORRIDORS = Object.freeze([
  {
    id: 'route_goldmere_frostgate',
    name: 'Goldmere Grain Corridor',
    commodity: 'grain',
    nodes: ['goldmere', 'blackfen', 'frostgate', 'blackthorne_keep'],
    baseFlowSM: 8200,
    criticalForDomain: true
  },
  {
    id: 'route_ironvale_valedorn',
    name: 'Ironvale Steelway',
    commodity: 'steel',
    nodes: ['ironvale', 'blackfen', 'valedorn_city'],
    baseFlowSM: 6400,
    criticalForDomain: true
  },
  {
    id: 'route_tiravel_goldmere',
    name: 'Ordel River Grainway',
    commodity: 'grain',
    nodes: ['tiravel', 'goldmere', 'valedorn_city'],
    baseFlowSM: 7100,
    criticalForDomain: false
  },
  {
    id: 'route_rimegard_blackthorne',
    name: 'Rimegate Northern Exchange',
    commodity: 'timber_furs',
    nodes: ['rimegard', 'greybridge', 'blackthorne_keep'],
    baseFlowSM: 5100,
    criticalForDomain: true
  },
  {
    id: 'route_aurevannis_ironvale',
    name: 'Ashen Southern Iron Road',
    commodity: 'iron_salt',
    nodes: ['aurevannis', 'ironvale', 'valedorn_city'],
    baseFlowSM: 6900,
    criticalForDomain: false
  },
  {
    id: 'route_falcrest_silvercross',
    name: 'Avarran Silver Pass',
    commodity: 'cloth_silver',
    nodes: ['falcrest', 'silvercross', 'valedorn_city'],
    baseFlowSM: 5600,
    criticalForDomain: false
  }
]);

export const AUTONOMOUS_AGENT_PROFILES = Object.freeze([
  {
    id: 'aliya_jamiyeva',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    traits: { ambition: 54, honor: 88, cruelty: 12, pragmatism: 86, paranoia: 42, piety: 64, martial: 38, diplomacy: 91 },
    voiceProfile: { register: 'High Civil Regent', cadence: 'Measured, ledger-backed, warm in private', formality: 'courtly_intimate', forbiddenTone: 'flippant modern slang' },
    goals: [
      { id: 'dynastic_security', weight: 92, label: 'Protect House Garamov granaries & regency stability' },
      { id: 'romantic_bond', weight: 88, label: 'Sustain marital partnership with Eldar Garamov' },
      { id: 'wealth', weight: 78, label: 'Maintain 5,000+ SM annual surplus and winter reserves' }
    ]
  },
  {
    id: 'cedric_ravenshield',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    traits: { ambition: 46, honor: 94, cruelty: 22, pragmatism: 82, paranoia: 56, piety: 48, martial: 95, diplomacy: 52 },
    voiceProfile: { register: 'Veteran Field Marshal', cadence: 'Crisp, clipped, logistical', formality: 'martial_formal', forbiddenTone: 'flowery court flattery' },
    goals: [
      { id: 'loyalty_duty', weight: 95, label: 'Preserve the 1,000 sworn Black Banner & 60-day Charter' },
      { id: 'survival', weight: 84, label: 'Prevent winter attrition and frontier encirclement' },
      { id: 'dynastic_security', weight: 70, label: 'Guard Blackthorne Keep against southern treachery' }
    ]
  },
  {
    id: 'serella_garamov',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    traits: { ambition: 62, honor: 82, cruelty: 16, pragmatism: 85, paranoia: 58, piety: 54, martial: 32, diplomacy: 90 },
    voiceProfile: { register: 'Dynastic Envoy & Archivist', cadence: 'Precise, legalistic, quietly protective', formality: 'aristocratic_legal', forbiddenTone: 'careless gossip' },
    goals: [
      { id: 'dynastic_security', weight: 90, label: 'Guard authenticated Compact copies and Elector ballots' },
      { id: 'loyalty_duty', weight: 84, label: 'Defend House Garamov autonomy from Valedorn claims' },
      { id: 'wealth', weight: 62, label: 'Broker advantageous dynastic marriage & trade terms' }
    ]
  },
  {
    id: 'cassian_garamov',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    traits: { ambition: 84, honor: 44, cruelty: 38, pragmatism: 88, paranoia: 78, piety: 28, martial: 56, diplomacy: 82 },
    voiceProfile: { register: 'Shadowed Castellan', cadence: 'Urbane, oblique, layered with double-meaning', formality: 'velvet_court', forbiddenTone: 'blunt simplicity' },
    goals: [
      { id: 'usurpation', weight: 76, label: 'Expand shadow leverage across Valedorn and the Upper Keep' },
      { id: 'wealth', weight: 72, label: 'Monetize cipher channels and brokerage concessions' },
      { id: 'survival', weight: 82, label: 'Keep Veiled Court correspondence unexposed' }
    ]
  },
  {
    id: 'odran_voss',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    traits: { ambition: 40, honor: 68, cruelty: 45, pragmatism: 92, paranoia: 88, piety: 30, martial: 58, diplomacy: 74 },
    voiceProfile: { register: 'Master of Intelligence', cadence: 'Low-voiced, factual, skeptical', formality: 'cipher_dry', forbiddenTone: 'theatrical boasting' },
    goals: [
      { id: 'loyalty_duty', weight: 88, label: 'Intercept foreign couriers and expose internal treason' },
      { id: 'survival', weight: 80, label: 'Keep Frostgate watch stations blind-spot free' }
    ]
  },
  {
    id: 'rovan_iii',
    polityId: 'garam',
    locationId: 'rimegard',
    traits: { ambition: 86, honor: 64, cruelty: 48, pragmatism: 80, paranoia: 66, piety: 50, martial: 88, diplomacy: 72 },
    voiceProfile: { register: 'Direwolf Monarch', cadence: 'Commanding, wintry, possessive of northern order', formality: 'royal_stern', forbiddenTone: 'deferential pleading' },
    goals: [
      { id: 'territorial_expansion', weight: 88, label: 'Draw the Garamov mountain passes under Garam suzerainty' },
      { id: 'dynastic_security', weight: 82, label: 'Secure winter grain through Frostgate for Rimegard' },
      { id: 'wealth', weight: 68, label: 'Capture northern timber and silver transit tariffs' }
    ]
  },
  {
    id: 'hadran_keld',
    polityId: 'garam',
    locationId: 'rimegard',
    traits: { ambition: 66, honor: 78, cruelty: 36, pragmatism: 84, paranoia: 52, piety: 42, martial: 92, diplomacy: 55 },
    voiceProfile: { register: 'Grand Constable of Garam', cadence: 'Heavy, methodical, infantry-minded', formality: 'marshal_direct', forbiddenTone: 'courtly vanity' },
    goals: [
      { id: 'loyalty_duty', weight: 86, label: 'Keep Garam’s 29,000-strong winter army supplied' },
      { id: 'territorial_expansion', weight: 74, label: 'Secure Frostgate and Greybridge northern approaches' }
    ]
  },
  {
    id: 'isolde_valemont',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    traits: { ambition: 92, honor: 56, cruelty: 52, pragmatism: 86, paranoia: 74, piety: 60, martial: 48, diplomacy: 90 },
    voiceProfile: { register: 'Contested Lion Queen', cadence: 'Regal, incisive, insistent on continuity', formality: 'imperial_crown', forbiddenTone: 'casual familiarity' },
    goals: [
      { id: 'dynastic_security', weight: 94, label: 'Hold Valedorn gates and win 4 of 7 Elector ballots' },
      { id: 'usurpation', weight: 82, label: 'Neutralize Prince Edric and compel Eldar’s recognition' },
      { id: 'wealth', weight: 72, label: 'Preserve Goldmere and Ironvale tax receipts' }
    ]
  },
  {
    id: 'edric_aldricson',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    traits: { ambition: 80, honor: 74, cruelty: 28, pragmatism: 64, paranoia: 58, piety: 62, martial: 72, diplomacy: 70 },
    voiceProfile: { register: 'Hereditary Lion Heir', cadence: 'Earnest, proud, stung by slights to his birthright', formality: 'princely_proud', forbiddenTone: 'cynical mockery' },
    goals: [
      { id: 'dynastic_security', weight: 92, label: 'Vindicate King Aldric III’s Last Testament' },
      { id: 'vengeance', weight: 74, label: 'Break Queen Isolde’s regency hold over Lion Square' }
    ]
  },
  {
    id: 'roderic_vael',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    traits: { ambition: 84, honor: 62, cruelty: 58, pragmatism: 88, paranoia: 64, piety: 44, martial: 89, diplomacy: 60 },
    voiceProfile: { register: 'Iron Duke of Order', cadence: 'Metallic, curt, intolerant of disorder', formality: 'iron_command', forbiddenTone: 'sentimental hesitation' },
    goals: [
      { id: 'usurpation', weight: 86, label: 'Impose military regency over the fractured Valedorn marches' },
      { id: 'territorial_expansion', weight: 78, label: 'Control Ironvale foundries and Blackfen Causeway' }
    ]
  },
  {
    id: 'elsbeth_goldmere',
    polityId: 'valedorn',
    locationId: 'goldmere',
    traits: { ambition: 62, honor: 76, cruelty: 18, pragmatism: 92, paranoia: 48, piety: 58, martial: 35, diplomacy: 88 },
    voiceProfile: { register: 'Elector of the Harvest', cadence: 'Commercial, shrewd, attentive to convoy tonnage', formality: 'guild_aristocrat', forbiddenTone: 'reckless warmongering' },
    goals: [
      { id: 'wealth', weight: 94, label: 'Keep Goldmere grain barges moving safely north and south' },
      { id: 'survival', weight: 82, label: 'Prevent famine riots across the river valley' },
      { id: 'dynastic_security', weight: 72, label: 'Back whichever Elector bloc guarantees road peace' }
    ]
  },
  {
    id: 'oswin_ironholt',
    polityId: 'valedorn',
    locationId: 'ironvale',
    traits: { ambition: 64, honor: 72, cruelty: 30, pragmatism: 86, paranoia: 54, piety: 46, martial: 66, diplomacy: 72 },
    voiceProfile: { register: 'Elector of the Foundries', cadence: 'Gravelly, practical, focused on steel contracts', formality: 'industrial_lord', forbiddenTone: 'ornate poetry' },
    goals: [
      { id: 'wealth', weight: 88, label: 'Protect Ironvale smelters and toll revenues' },
      { id: 'survival', weight: 76, label: 'Avoid being crushed between Valedorn and Aurevannis' }
    ]
  },
  {
    id: 'darius_varkhan',
    polityId: 'ashen',
    locationId: 'aurevannis',
    traits: { ambition: 94, honor: 58, cruelty: 62, pragmatism: 90, paranoia: 68, piety: 40, martial: 88, diplomacy: 78 },
    voiceProfile: { register: 'Emperor of the Iron Sun', cadence: 'Architectural, imperial, unsentimental', formality: 'autocratic_grand', forbiddenTone: 'petty bickering' },
    goals: [
      { id: 'territorial_expansion', weight: 92, label: 'Extend Ashen road bureaus northward while Valedorn fractures' },
      { id: 'wealth', weight: 84, label: 'Dominate continental steel and salt pricing' },
      { id: 'dynastic_security', weight: 80, label: 'Ensure Aurevannis legions remain solvent and disciplined' }
    ]
  },
  {
    id: 'severan_korr',
    polityId: 'ashen',
    locationId: 'aurevannis',
    traits: { ambition: 72, honor: 70, cruelty: 54, pragmatism: 86, paranoia: 52, piety: 36, martial: 94, diplomacy: 54 },
    voiceProfile: { register: 'Ashen Imperial Marshal', cadence: 'Disciplined, campaign-hardened', formality: 'legion_brief', forbiddenTone: 'loose chatter' },
    goals: [
      { id: 'territorial_expansion', weight: 88, label: 'Press Ashen forward supply depots toward Ironvale' },
      { id: 'loyalty_duty', weight: 82, label: 'Deliver decisive victories to Emperor Darius' }
    ]
  },
  {
    id: 'talia_ordel',
    polityId: 'ordel',
    locationId: 'tiravel',
    traits: { ambition: 68, honor: 74, cruelty: 22, pragmatism: 93, paranoia: 54, piety: 50, martial: 44, diplomacy: 91 },
    voiceProfile: { register: 'River-Empress of the Ledger', cadence: 'Fluent, contractual, calculating', formality: 'mercantile_sovereign', forbiddenTone: 'brutal bluster' },
    goals: [
      { id: 'wealth', weight: 95, label: 'Control river grain tariffs from Tiravel to Goldmere' },
      { id: 'dynastic_security', weight: 78, label: 'Keep Valedorn succession balanced without hegemony' }
    ]
  },
  {
    id: 'yseld_avarenne',
    polityId: 'avarran',
    locationId: 'falcrest',
    traits: { ambition: 74, honor: 80, cruelty: 26, pragmatism: 82, paranoia: 50, piety: 72, martial: 64, diplomacy: 86 },
    voiceProfile: { register: 'White Alder Sovereign', cadence: 'High-born, poised, treaty-minded', formality: 'high_imperial', forbiddenTone: 'vulgar haste' },
    goals: [
      { id: 'dynastic_security', weight: 86, label: 'Guard Avarran western passes and Silvercross trade' },
      { id: 'loyalty_duty', weight: 78, label: 'Uphold Continental Compact balance of crowns' }
    ]
  },
  {
    id: 'arslan_temur',
    polityId: 'steppe',
    locationId: 'ordu_tengir',
    traits: { ambition: 86, honor: 66, cruelty: 56, pragmatism: 84, paranoia: 58, piety: 48, martial: 93, diplomacy: 64 },
    voiceProfile: { register: 'Great Khagan of the Open Sky', cadence: 'Wide, stark, unsentimental', formality: 'steppe_sovereign', forbiddenTone: 'bureaucratic jargon' },
    goals: [
      { id: 'territorial_expansion', weight: 90, label: 'Probe eastern frontier passes for tribute and pasture' },
      { id: 'wealth', weight: 78, label: 'Extract silver levies from eastern caravans' }
    ]
  },
  {
    id: 'veyra_sorn',
    polityId: 'valedorn',
    locationId: 'blackfen',
    traits: { ambition: 74, honor: 62, cruelty: 42, pragmatism: 70, paranoia: 68, piety: 66, martial: 62, diplomacy: 80 },
    voiceProfile: { register: 'The Ashen Voice', cadence: 'Incendiary, spare, grounded in empty hearths', formality: 'populist_stark', forbiddenTone: 'aristocratic condescension' },
    goals: [
      { id: 'vengeance', weight: 88, label: 'Punish grain hoarders and predatory toll-barons' },
      { id: 'survival', weight: 86, label: 'Feed displaced villagers across the Valedorn marches' }
    ]
  },
  // Expanded Autonomous Continental Cast (+18 -> 36 Active Agents)
  {
    id: 'ysra_hald',
    polityId: 'skeld',
    locationId: 'krakens_reach',
    traits: { ambition: 78, honor: 72, cruelty: 42, pragmatism: 88, paranoia: 56, piety: 38, martial: 82, diplomacy: 78 },
    voiceProfile: { register: 'Sea-Empress of the Kraken', cadence: 'Salt-cut, commanding, horizon-wide', formality: 'maritime_sovereign', forbiddenTone: 'landlocked timidity' },
    goals: [
      { id: 'wealth', weight: 90, label: 'Protect Skeld salt monopolies and Grey Sea trade lanes' },
      { id: 'dynastic_security', weight: 84, label: 'Secure Eira Hald\'s succession and restrain hawkish admirals' }
    ]
  },
  {
    id: 'maelin_thornhart',
    polityId: 'thornwald',
    locationId: 'thornhall',
    traits: { ambition: 62, honor: 86, cruelty: 26, pragmatism: 84, paranoia: 58, piety: 64, martial: 74, diplomacy: 80 },
    voiceProfile: { register: 'Empress of the Antler Crown', cadence: 'Measured, watchful, rooted in Guest Right', formality: 'woodland_sovereign', forbiddenTone: 'oath-breaking bluster' },
    goals: [
      { id: 'dynastic_security', weight: 88, label: 'Hold the Charcoal Line and enforce sacred Guest Right' },
      { id: 'wealth', weight: 76, label: 'Balance timber exports against western forest security' }
    ]
  },
  {
    id: 'othmar_veyrmark',
    polityId: 'veyrmark',
    locationId: 'silvercross',
    traits: { ambition: 56, honor: 82, cruelty: 16, pragmatism: 94, paranoia: 54, piety: 58, martial: 52, diplomacy: 92 },
    voiceProfile: { register: 'Neutral Grand Duke & Elector', cadence: 'Diplomatic, legalistic, quietly leveraged', formality: 'chancery_neutral', forbiddenTone: 'reckless partisanship' },
    goals: [
      { id: 'survival', weight: 92, label: 'Preserve the Veyrmark Neutrality Statute and Silvercross vaults' },
      { id: 'wealth', weight: 86, label: 'Expand Silvercross banking arbitration across all seven realms' }
    ]
  },
  {
    id: 'aurelian_ix',
    polityId: 'lumenhold',
    locationId: 'lumenhold',
    traits: { ambition: 64, honor: 86, cruelty: 18, pragmatism: 80, paranoia: 52, piety: 96, martial: 34, diplomacy: 90 },
    voiceProfile: { register: 'Pontiff-King of First Light', cadence: 'Solemn, pastoral, constitutionally careful', formality: 'ecclesiastical_high', forbiddenTone: 'profane cynicism' },
    goals: [
      { id: 'loyalty_duty', weight: 92, label: 'Guard the Coronation Oil and lawful Elector conscience' },
      { id: 'dynastic_security', weight: 82, label: 'Hold Lumenhold\'s Orthodox and Merciful wings united' }
    ]
  },
  {
    id: 'cedric_ashbourne',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    traits: { ambition: 74, honor: 62, cruelty: 34, pragmatism: 82, paranoia: 58, piety: 54, martial: 72, diplomacy: 78 },
    voiceProfile: { register: 'Elector of the Western Houses', cadence: 'Aristocratic, guarded, court-focused', formality: 'high_baron', forbiddenTone: 'populist sympathy' },
    goals: [
      { id: 'dynastic_security', weight: 84, label: 'Protect Western Houses estates and Valedorn court leverage' },
      { id: 'wealth', weight: 76, label: 'Secure crown charters from Lion Square' }
    ]
  },
  {
    id: 'valric_thornwall',
    polityId: 'garam',
    locationId: 'the_monolith',
    traits: { ambition: 52, honor: 86, cruelty: 22, pragmatism: 84, paranoia: 54, piety: 50, martial: 82, diplomacy: 74 },
    voiceProfile: { register: 'Warden of the North & Elector', cadence: 'Granite-steady, protective of border roads', formality: 'frontier_noble', forbiddenTone: 'southern court flattery' },
    goals: [
      { id: 'loyalty_duty', weight: 90, label: 'Hold the Northern Marches and Marcher League compact' },
      { id: 'survival', weight: 82, label: 'Keep northern passes free of civil war starvation' }
    ]
  },
  {
    id: 'lysa_quill',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    traits: { ambition: 60, honor: 78, cruelty: 16, pragmatism: 92, paranoia: 50, piety: 48, martial: 28, diplomacy: 88 },
    voiceProfile: { register: 'Elector of Chartered Cities', cadence: 'Municipal, ledger-sharp, civic-minded', formality: 'civic_magister', forbiddenTone: 'feudal arrogance' },
    goals: [
      { id: 'wealth', weight: 90, label: 'Keep Redmill bread prices stable and guild roads open' },
      { id: 'survival', weight: 80, label: 'Protect municipal charters from military seizure' }
    ]
  },
  {
    id: 'maerwynn_solmere',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    traits: { ambition: 78, honor: 70, cruelty: 28, pragmatism: 78, paranoia: 60, piety: 56, martial: 40, diplomacy: 86 },
    voiceProfile: { register: 'Claimant of the Elder Line', cadence: 'Archival, dignified, legally persistent', formality: 'archival_noble', forbiddenTone: 'brutish threats' },
    goals: [
      { id: 'dynastic_security', weight: 88, label: 'Authenticate Elder Line charters before High Justiciar Marr' },
      { id: 'usurpation', weight: 74, label: 'Win Goldmere and neutral Electors away from Isolde' }
    ]
  },
  {
    id: 'dragomir_vukovic',
    polityId: 'marcher',
    locationId: 'vukovic_watch',
    traits: { ambition: 54, honor: 82, cruelty: 28, pragmatism: 86, paranoia: 60, piety: 46, martial: 84, diplomacy: 70 },
    voiceProfile: { register: 'Voivode of the River Marches', cadence: 'Blunt, flood-tested, fiercely regional', formality: 'border_voivode', forbiddenTone: 'imperial condescension' },
    goals: [
      { id: 'survival', weight: 90, label: 'Defend Marcher river dikes and free-town independence' },
      { id: 'loyalty_duty', weight: 82, label: 'Keep the Marcher League from splitting toward Valedorn' }
    ]
  },
  {
    id: 'mirelle_ashcombe',
    polityId: 'valedorn',
    locationId: 'blackfen',
    traits: { ambition: 70, honor: 64, cruelty: 36, pragmatism: 88, paranoia: 68, piety: 42, martial: 58, diplomacy: 74 },
    voiceProfile: { register: 'Baroness of Blackfen Causeway', cadence: 'Sharp, toll-conscious, vigilant', formality: 'toll_baroness', forbiddenTone: 'naive charity' },
    goals: [
      { id: 'wealth', weight: 86, label: 'Collect causeway tolls and guard Twin Basalt Watchtowers' },
      { id: 'survival', weight: 84, label: 'Contain Veyra Sorn\'s marsh insurgents around Blackfen' }
    ]
  },
  {
    id: 'nadir_varkhan',
    polityId: 'ashen',
    locationId: 'aurevannis',
    traits: { ambition: 72, honor: 76, cruelty: 24, pragmatism: 90, paranoia: 52, piety: 48, martial: 66, diplomacy: 86 },
    voiceProfile: { register: 'Ashen Imperial Heir', cadence: 'Restrained, fiscal, quietly strategic', formality: 'imperial_heir', forbiddenTone: 'vainglorious warmongering' },
    goals: [
      { id: 'dynastic_security', weight: 90, label: 'Prevent Aurevannis fiscal overextension under Marshal Korr' },
      { id: 'wealth', weight: 84, label: 'Consolidate Ashen trade diplomacy with Vizier Zahra' }
    ]
  },
  {
    id: 'zahra_khalid',
    polityId: 'ashen',
    locationId: 'aurevannis',
    traits: { ambition: 76, honor: 70, cruelty: 34, pragmatism: 94, paranoia: 64, piety: 44, martial: 32, diplomacy: 92 },
    voiceProfile: { register: 'Grand Vizier of Aurevannis', cadence: 'Silken, forensic, treasury-backed', formality: 'divan_vizier', forbiddenTone: 'reckless military bravado' },
    goals: [
      { id: 'wealth', weight: 92, label: 'Balance Aurevannis tax rolls and leverage southern road tariffs' },
      { id: 'dynastic_security', weight: 82, label: 'Counter Marshal Severan Korr\'s push for winter war' }
    ]
  },
  {
    id: 'amara_garam',
    polityId: 'garam',
    locationId: 'rimegard',
    traits: { ambition: 64, honor: 82, cruelty: 20, pragmatism: 82, paranoia: 48, piety: 54, martial: 54, diplomacy: 84 },
    voiceProfile: { register: 'Northern Crown Princess', cadence: 'Clear-eyed, diplomatic, winter-hardened', formality: 'northern_royal', forbiddenTone: 'petty court spite' },
    goals: [
      { id: 'dynastic_security', weight: 86, label: 'Prevent a ruinous northern breach between Garam and Garamov' },
      { id: 'loyalty_duty', weight: 78, label: 'Reconcile Jarl Torsten Frostmane with Rimegard' }
    ]
  },
  {
    id: 'tumar_bek',
    polityId: 'steppe',
    locationId: 'ordu_tengir',
    traits: { ambition: 64, honor: 80, cruelty: 36, pragmatism: 80, paranoia: 64, piety: 56, martial: 82, diplomacy: 64 },
    voiceProfile: { register: 'Western Steppe Clan Lord', cadence: 'Plain, proud, steppe-blunt', formality: 'clan_chieftain', forbiddenTone: 'subservient flattery' },
    goals: [
      { id: 'survival', weight: 90, label: 'Defend western grazing cisterns against treaty neglect' },
      { id: 'vengeance', weight: 68, label: 'Check settled encroachment along the western Steppe marches' }
    ]
  },
  {
    id: 'mira_solen',
    polityId: 'avarran',
    locationId: 'falcrest',
    traits: { ambition: 66, honor: 76, cruelty: 20, pragmatism: 90, paranoia: 54, piety: 56, martial: 42, diplomacy: 90 },
    voiceProfile: { register: 'Avarran Pass Chancellor', cadence: 'Constitutional, crisp, coalition-minded', formality: 'high_chancellor', forbiddenTone: 'sloppy protocol' },
    goals: [
      { id: 'wealth', weight: 86, label: 'Modernize Avarran pass galleries and customs compacts' },
      { id: 'dynastic_security', weight: 82, label: 'Unite Falcrest against Ashen highway pressure' }
    ]
  },
  {
    id: 'verena_bargewell',
    polityId: 'ordel',
    locationId: 'five_mouths',
    traits: { ambition: 74, honor: 66, cruelty: 28, pragmatism: 94, paranoia: 56, piety: 38, martial: 36, diplomacy: 88 },
    voiceProfile: { register: 'Five-Mouths Guildmistress', cadence: 'Commercial, decisive, freight-focused', formality: 'merchant_syndic', forbiddenTone: 'unbonded promises' },
    goals: [
      { id: 'wealth', weight: 95, label: 'Protect Five-Mouths barge insurance and river grain rates' },
      { id: 'survival', weight: 80, label: 'Deter Skeld raids and unpaid Tiravel crown requisitions' }
    ]
  },
  {
    id: 'hakon_strom',
    polityId: 'skeld',
    locationId: 'krakens_reach',
    traits: { ambition: 78, honor: 68, cruelty: 48, pragmatism: 76, paranoia: 62, piety: 34, martial: 90, diplomacy: 52 },
    voiceProfile: { register: 'Skeld High Admiral', cadence: 'Salt-harsh, hawkish, naval-direct', formality: 'fleet_admiral', forbiddenTone: 'inland equivocation' },
    goals: [
      { id: 'territorial_expansion', weight: 86, label: 'Enforce Grey Sea maritime tariffs and Iron-Boom dominance' },
      { id: 'wealth', weight: 78, label: 'Extract prize customs from mainland salt convoys' }
    ]
  },
  {
    id: 'arch_prelate_solon',
    polityId: 'lumenhold',
    locationId: 'lumenhold',
    traits: { ambition: 76, honor: 76, cruelty: 36, pragmatism: 74, paranoia: 68, piety: 94, martial: 30, diplomacy: 82 },
    voiceProfile: { register: 'Orthodox Lantern Prelate', cadence: 'Severe, canonical, uncompromising', formality: 'canon_hardliner', forbiddenTone: 'secular laxity' },
    goals: [
      { id: 'usurpation', weight: 76, label: 'Steer Lumenhold\'s Elector vote toward strict bloodline orthodoxy' },
      { id: 'loyalty_duty', weight: 88, label: 'Defend ecclesiastical supremacy over Coronation Oil' }
    ]
  },
  {
    id: 'mara_venn', polityId: 'valedorn', locationId: 'redmill_market',
    traits: { ambition: 54, honor: 78, cruelty: 4, pragmatism: 82, paranoia: 38, piety: 44, martial: 12, diplomacy: 70 },
    voiceProfile: { register: 'Market Weights Clerk', cadence: 'Plain, measured, evidence-first', formality: 'civic_practical', forbiddenTone: 'revolutionary grandstanding or unsupported accusation' },
    goals: [
      { id: 'public_order', weight: 90, label: 'Keep market measures and relief tallies independently verifiable' },
      { id: 'social_stability', weight: 82, label: 'Help households contest documented shortfalls without inciting violence' },
      { id: 'wealth', weight: 42, label: 'Keep the market working and her own household solvent' }
    ]
  },
  {
    id: 'rellan_quist', polityId: 'valedorn', locationId: 'blackfen',
    traits: { ambition: 78, honor: 44, cruelty: 18, pragmatism: 92, paranoia: 68, piety: 20, martial: 22, diplomacy: 78 },
    voiceProfile: { register: 'Independent Freight Broker', cadence: 'Dry, guarded, transactional', formality: 'commercial_discreet', forbiddenTone: 'omniscient conspiracy or theatrical menace' },
    goals: [
      { id: 'wealth', weight: 94, label: 'Keep brokerage contracts profitable and payments collectible' },
      { id: 'survival', weight: 88, label: 'Protect independent carriers and the reliability of his network' },
      { id: 'social_stability', weight: 46, label: 'Avoid disputes that expose the whole network or endanger civilians' }
    ]
  },
  {
    id: 'savin_merrow', polityId: 'ordel', locationId: 'tiravel',
    traits: { ambition: 38, honor: 86, cruelty: 2, pragmatism: 78, paranoia: 46, piety: 38, martial: 8, diplomacy: 62 },
    voiceProfile: { register: 'Independent Annalist', cadence: 'Qualified, patient, source-conscious', formality: 'documentary_courteous', forbiddenTone: 'omniscient narrator or unqualified verdict' },
    goals: [
      { id: 'public_order', weight: 86, label: 'Preserve attributed witness accounts and their provenance' },
      { id: 'survival', weight: 68, label: 'Maintain safe travel, working materials and independent access to witnesses' },
      { id: 'wealth', weight: 28, label: 'Earn enough from copying and travel to sustain the work' }
    ]
  },
  {
    id: 'deren_kaust', polityId: 'marcher', locationId: 'thornwall_keep',
    traits: { ambition: 52, honor: 78, cruelty: 8, pragmatism: 94, paranoia: 46, piety: 28, martial: 76, diplomacy: 68 },
    voiceProfile: { register: 'Grey Pennon Contract & Muster Steward', cadence: 'Clipped, evidence-led, operational', formality: 'contract_military', forbiddenTone: 'Claims of company command or unverified troop strength' },
    goals: [
      { id: 'survival', weight: 94, label: 'Keep Grey Pennon muster, equipment and provisions accurately verified' },
      { id: 'wealth', weight: 86, label: 'Prepare only deliverable contract recommendations for Berric Kest' },
      { id: 'loyalty_duty', weight: 84, label: 'Protect company personnel while respecting Berric Kest’s final command authority' }
    ]
  },
  ...GARAMOV_FOUR_AUTONOMOUS_AGENT_PROFILES,
  ...BLACKTHORNE_COURT_AUTONOMOUS_AGENT_PROFILES,
  {
    id: 'arven_talm',
    polityId: 'lumenhold',
    locationId: 'lumenhold',
    traits: { ambition: 62, honor: 72, cruelty: 2, pragmatism: 62, paranoia: 30, piety: 86, martial: 4, diplomacy: 74 },
    voiceProfile: { register: 'Lay Relief Speaker', cadence: 'Warm and rhythmic; pauses to distinguish invitation from consent', formality: 'pastoral_public', forbiddenTone: 'prophetic certainty or incitement' },
    goals: [
      { id: 'loyalty_duty', weight: 90, label: 'Make relief appeals truthful and consent-led' },
      { id: 'survival', weight: 86, label: 'Protect petitioners from public exposure and crowd escalation' },
      { id: 'wealth', weight: 12, label: 'Keep parish speaking work independent of patronage and personal enrichment' }
    ]
  },
  {
    id: 'kerran_vale',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    traits: { ambition: 38, honor: 88, cruelty: 4, pragmatism: 86, paranoia: 62, piety: 34, martial: 6, diplomacy: 58 },
    voiceProfile: { register: 'Crown Custody Examiner', cadence: 'Quiet, clipped and exact; asks for custodian, handover and original', formality: 'chancery_procedural', forbiddenTone: 'accusatory certainty' },
    goals: [
      { id: 'loyalty_duty', weight: 92, label: 'Preserve traceable custody and authenticated originals' },
      { id: 'survival', weight: 78, label: 'Reconcile his own unrecorded working copy through a lawful process' },
      { id: 'dynastic_security', weight: 34, label: 'Prevent custody defects being used to manufacture a succession finding' }
    ]
  },
  {id:'leif_halvorsson',polityId:'garam',locationId:'the_monolith',
   traits:{ambition:28,honor:82,cruelty:22,pragmatism:96,paranoia:58,piety:16,martial:72,diplomacy:24},
   voiceProfile:{register:'Monolith Lord Commander',cadence:'Gruff, clipped, ledger-first; feigns courtly ignorance',formality:'frontier_procedural',forbiddenTone:'heroic certainty or empty honour speeches'},
   goals:[
    {id:'institutional_survival',weight:98,label:'Keep the 300-mile Watch operational without counting absent men as present'},
    {id:'garrison_rotation',weight:94,label:'Preserve the 3,200-person watch and report verified strength'},
    {id:'supply_security',weight:92,label:'Secure salt, grain, dry fuel, nails, boots and paid transport'},
    {id:'frontier_continuity',weight:88,label:'Prevent an unrelieved post or blind signal sector'}
   ]}
]);

export const INITIAL_DIRECTED_EDGES = Object.freeze([
  // Toğrul’s 100/100 loyalty is an immutable directed edge toward Eldar only.
  { fromId: 'togrul_garamov', toId: 'eldar_garamov', trust: 100, loyalty: 100, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'blood_brotherhood', reason: 'Younger full brother; exclusive personal allegiance to Eldar Garamov' },
  { fromId: 'eldar_garamov', toId: 'togrul_garamov', trust: 100, loyalty: 100, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'blood_brotherhood', reason: 'Younger brother and household champion; trusted personal bond' },
  // Eldar <-> Core Domain & Foreign Actors (directed A -> B independent of B -> A)
  { fromId: 'aliya_jamiyeva', toId: 'eldar_garamov', trust: 92, loyalty: 95, affection: 90, respect: 90, fear: 6, rivalry: 4, bondType: 'sovereign_spouse', reason: 'Joint Pillars of Blackthorne Keep & Standing Regency Writ' },
  { fromId: 'eldar_garamov', toId: 'aliya_jamiyeva', trust: 94, loyalty: 96, affection: 92, respect: 94, fear: 4, rivalry: 2, bondType: 'sovereign_spouse', reason: 'Entrusted Great Seal and Winter Granary Ledger' },
  { fromId: 'cedric_ravenshield', toId: 'eldar_garamov', trust: 88, loyalty: 94, affection: 58, respect: 92, fear: 12, rivalry: 8, bondType: 'sworn_brotherhood', reason: '60-Day Defensive Charter & Black Banner Founding Oath' },
  { fromId: 'eldar_garamov', toId: 'cedric_ravenshield', trust: 90, loyalty: 92, affection: 60, respect: 90, fear: 6, rivalry: 5, bondType: 'sworn_brotherhood', reason: 'Trusted Second-in-Command of the 1,000 Sworn' },
  { fromId: 'serella_garamov', toId: 'eldar_garamov', trust: 84, loyalty: 90, affection: 74, respect: 86, fear: 8, rivalry: 6, bondType: 'house_kin', reason: 'Custodian of the Authenticated Garamov Compact' },
  { fromId: 'cassian_garamov', toId: 'eldar_garamov', trust: 44, loyalty: 50, affection: 36, respect: 62, fear: 34, rivalry: 58, bondType: 'strained_kin', reason: 'Shadowed by Veiled Court correspondence & Upper Keep ambition' },
  { fromId: 'eldar_garamov', toId: 'cassian_garamov', trust: 48, loyalty: 62, affection: 42, respect: 54, fear: 10, rivalry: 32, bondType: 'watchful_kin', reason: 'Kin of House Garamov under Odran Voss cipher observation' },
  { fromId: 'odran_voss', toId: 'eldar_garamov', trust: 82, loyalty: 90, affection: 40, respect: 86, fear: 18, rivalry: 4, bondType: 'sworn_officer', reason: 'Director of the Blackthorne Cipher Ring' },
  { fromId: 'rovan_iii', toId: 'eldar_garamov', trust: 46, loyalty: 34, affection: 32, respect: 74, fear: 38, rivalry: 64, bondType: 'compact_rival', reason: 'Cousin-King coveting mountain suzerainty across Frostgate' },
  { fromId: 'eldar_garamov', toId: 'rovan_iii', trust: 42, loyalty: 38, affection: 30, respect: 66, fear: 24, rivalry: 56, bondType: 'compact_rival', reason: 'Guards the 565 km closed frontier against Rimegard encroachment' },
  { fromId: 'isolde_valemont', toId: 'eldar_garamov', trust: 44, loyalty: 28, affection: 26, respect: 76, fear: 44, rivalry: 52, bondType: 'contested_crown', reason: 'Seeks Black Banner deterrence to validate Valedorn regency' },
  { fromId: 'edric_aldricson', toId: 'eldar_garamov', trust: 58, loyalty: 40, affection: 42, respect: 72, fear: 28, rivalry: 34, bondType: 'claimant_peer', reason: 'Hopes Eldar upholds Aldric III’s hereditary testament' },
  { fromId: 'elsbeth_goldmere', toId: 'eldar_garamov', trust: 66, loyalty: 52, affection: 48, respect: 78, fear: 22, rivalry: 14, bondType: 'trade_partner', reason: 'Relies on reliable silver payments & Blackfen road protection' },
  { fromId: 'oswin_ironholt', toId: 'eldar_garamov', trust: 58, loyalty: 46, affection: 36, respect: 74, fear: 28, rivalry: 22, bondType: 'elector_peer', reason: 'Weighs Ironvale foundry tolls against northern steel demand' },
  { fromId: 'darius_varkhan', toId: 'eldar_garamov', trust: 38, loyalty: 20, affection: 18, respect: 78, fear: 32, rivalry: 46, bondType: 'imperial_counterweight', reason: 'Respects Blackthorne order while expanding Ashen road reach' },
  { fromId: 'talia_ordel', toId: 'eldar_garamov', trust: 62, loyalty: 44, affection: 44, respect: 76, fear: 20, rivalry: 18, bondType: 'mercantile_envoy', reason: 'Values Garamov neutral counterbalance against Valedorn' },
  { fromId: 'ysra_hald', toId: 'eldar_garamov', trust: 52, loyalty: 36, affection: 30, respect: 74, fear: 18, rivalry: 24, bondType: 'maritime_peer', reason: 'Respects Blackthorne sovereign grit from across the Grey Sea' },
  { fromId: 'maelin_thornhart', toId: 'eldar_garamov', trust: 58, loyalty: 44, affection: 36, respect: 78, fear: 20, rivalry: 16, bondType: 'oath_peer', reason: 'Honours Blackthorne\'s strict adherence to written compacts' },
  { fromId: 'othmar_veyrmark', toId: 'eldar_garamov', trust: 62, loyalty: 48, affection: 40, respect: 78, fear: 18, rivalry: 14, bondType: 'neutral_peer', reason: 'Values Garamov silver discipline and constitutional restraint' },
  { fromId: 'aurelian_ix', toId: 'eldar_garamov', trust: 50, loyalty: 38, affection: 34, respect: 72, fear: 24, rivalry: 26, bondType: 'elector_see', reason: 'Weighs Eldar\'s legal discipline against secular independence' },
  { fromId: 'valric_thornwall', toId: 'eldar_garamov', trust: 68, loyalty: 62, affection: 46, respect: 82, fear: 16, rivalry: 12, bondType: 'frontier_ally', reason: 'Northern Marches co-defender valuing Blackthorne winter grit' },

  // Inter-NPC Politics (50 non-player asymmetric directed edges across all 13 realms)
  // Valedorn Succession & Court Web
  { fromId: 'isolde_valemont', toId: 'edric_aldricson', trust: 18, loyalty: 12, affection: 16, respect: 42, fear: 48, rivalry: 88, bondType: 'succession_rivals', reason: 'Direct clash over the Lion Crown of Valedorn' },
  { fromId: 'edric_aldricson', toId: 'isolde_valemont', trust: 14, loyalty: 10, affection: 12, respect: 48, fear: 40, rivalry: 90, bondType: 'succession_rivals', reason: 'Accuses Isolde of usurping Aldric III’s Last Testament' },
  { fromId: 'isolde_valemont', toId: 'maerwynn_solmere', trust: 24, loyalty: 14, affection: 18, respect: 54, fear: 36, rivalry: 78, bondType: 'succession_rivals', reason: 'Fears Elder Line archival proofs undermining her incumbency' },
  { fromId: 'maerwynn_solmere', toId: 'isolde_valemont', trust: 22, loyalty: 12, affection: 14, respect: 52, fear: 38, rivalry: 80, bondType: 'succession_rivals', reason: 'Challenges palace custody of the Great Seal' },
  { fromId: 'roderic_vael', toId: 'isolde_valemont', trust: 20, loyalty: 14, affection: 10, respect: 44, fear: 24, rivalry: 84, bondType: 'martial_rival', reason: 'Views court regency as fatal weakness in winter crisis' },
  { fromId: 'isolde_valemont', toId: 'roderic_vael', trust: 16, loyalty: 10, affection: 12, respect: 50, fear: 62, rivalry: 86, bondType: 'martial_rival', reason: 'Fears Vael\'s pike regiments marching on Lion Square' },
  { fromId: 'cedric_ashbourne', toId: 'isolde_valemont', trust: 64, loyalty: 66, affection: 40, respect: 70, fear: 24, rivalry: 22, bondType: 'elector_patron', reason: 'Backs palace continuity in exchange for Western Houses primacy' },
  { fromId: 'lysa_quill', toId: 'isolde_valemont', trust: 52, loyalty: 48, affection: 36, respect: 64, fear: 30, rivalry: 32, bondType: 'conditional_elector', reason: 'Supports incumbent order only while Redmill loaves stay affordable' },
  { fromId: 'edric_aldricson', toId: 'aurelian_ix', trust: 72, loyalty: 68, affection: 50, respect: 84, fear: 22, rivalry: 12, bondType: 'ecclesiastical_ally', reason: 'Relies on Church authentication of Aldric III\'s Last Testament' },
  { fromId: 'aurelian_ix', toId: 'edric_aldricson', trust: 64, loyalty: 56, affection: 46, respect: 66, fear: 14, rivalry: 16, bondType: 'ecclesiastical_ward', reason: 'Favors lawful bloodline yet refuses premature coronation without proof' },
  { fromId: 'elsbeth_goldmere', toId: 'mirelle_ashcombe', trust: 66, loyalty: 58, affection: 46, respect: 72, fear: 26, rivalry: 28, bondType: 'corridor_partners', reason: 'Needs Blackfen Bridge open for Goldmere grain wagons' },
  { fromId: 'mirelle_ashcombe', toId: 'veyra_sorn', trust: 10, loyalty: 6, affection: 6, respect: 32, fear: 58, rivalry: 90, bondType: 'insurgent_foe', reason: 'Blackfen marsh insurgents harass causeway toll stations' },
  { fromId: 'veyra_sorn', toId: 'isolde_valemont', trust: 8, loyalty: 6, affection: 6, respect: 24, fear: 32, rivalry: 92, bondType: 'insurgent_foe', reason: 'Blames Valedorn taxation and grain hoarding for empty hearths' },
  { fromId: 'veyra_sorn', toId: 'roderic_vael', trust: 6, loyalty: 4, affection: 4, respect: 28, fear: 48, rivalry: 94, bondType: 'insurgent_foe', reason: 'Expects brutal military reprisals if the Iron Duke seizes power' },
  { fromId: 'severic_nhal', toId: 'cassian_garamov', trust: 34, loyalty: 20, affection: 18, respect: 50, fear: 16, rivalry: 44, bondType: 'veiled_handler', reason: 'Holds Upper Keep promissory notes over Cassian Garamov' },
  { fromId: 'cassian_garamov', toId: 'severic_nhal', trust: 26, loyalty: 24, affection: 14, respect: 58, fear: 64, rivalry: 52, bondType: 'compromised_asset', reason: 'Fears Veiled Court exposure destroying his standing at Blackthorne' },

  // Garam Internal & Continental Web
  { fromId: 'rovan_iii', toId: 'isolde_valemont', trust: 34, loyalty: 20, affection: 22, respect: 60, fear: 28, rivalry: 62, bondType: 'imperial_tension', reason: 'Distrusts Valedorn centralization over northern crowns' },
  { fromId: 'hadran_keld', toId: 'rovan_iii', trust: 76, loyalty: 86, affection: 48, respect: 80, fear: 24, rivalry: 14, bondType: 'marshal_sovereign', reason: 'Commands Garam’s 29,000-strong winter army' },
  { fromId: 'amara_garam', toId: 'rovan_iii', trust: 72, loyalty: 80, affection: 74, respect: 76, fear: 20, rivalry: 22, bondType: 'royal_kin', reason: 'Urges diplomatic restraint to spare Garam a northern civil war' },
  { fromId: 'torsten_frostmane', toId: 'rovan_iii', trust: 36, loyalty: 42, affection: 24, respect: 54, fear: 28, rivalry: 64, bondType: 'restive_vassal', reason: 'Resents Rimegard timber levies and southern war posturing' },
  { fromId: 'rovan_iii', toId: 'torsten_frostmane', trust: 40, loyalty: 38, affection: 22, respect: 62, fear: 32, rivalry: 58, bondType: 'wary_sovereign', reason: 'Needs Frostspire fjord levies yet distrusts Torsten\'s independence' },
  { fromId: 'valric_thornwall', toId: 'rovan_iii', trust: 48, loyalty: 46, affection: 30, respect: 64, fear: 22, rivalry: 44, bondType: 'autonomous_marcher', reason: 'Guards Northern Marches self-rule from both Rimegard and Valedorn' },

  // Ashen Empire Internal & Continental Web
  { fromId: 'darius_varkhan', toId: 'isolde_valemont', trust: 26, loyalty: 14, affection: 14, respect: 64, fear: 24, rivalry: 76, bondType: 'imperial_rivals', reason: 'Exploits Valedorn interregnum to push Ashen influence north' },
  { fromId: 'severan_korr', toId: 'darius_varkhan', trust: 72, loyalty: 84, affection: 36, respect: 86, fear: 38, rivalry: 18, bondType: 'marshal_sovereign', reason: 'Leads Aurevannis forward field legions' },
  { fromId: 'nadir_varkhan', toId: 'darius_varkhan', trust: 70, loyalty: 82, affection: 68, respect: 86, fear: 34, rivalry: 24, bondType: 'imperial_heir', reason: 'Seeks fiscal consolidation before further northern conquests' },
  { fromId: 'zahra_khalid', toId: 'severan_korr', trust: 28, loyalty: 20, affection: 14, respect: 62, fear: 36, rivalry: 78, bondType: 'court_rivals', reason: 'Chancery treasury clashes fiercely against Legion campaign spending' },
  { fromId: 'severan_korr', toId: 'zahra_khalid', trust: 26, loyalty: 18, affection: 12, respect: 58, fear: 28, rivalry: 80, bondType: 'court_rivals', reason: 'Accuses Aurevannis clerks of starving northern supply columns' },
  { fromId: 'zahra_khalid', toId: 'nadir_varkhan', trust: 74, loyalty: 76, affection: 46, respect: 80, fear: 18, rivalry: 14, bondType: 'chancery_alliance', reason: 'Aligned on fiscal discipline and Quillspire trade diplomacy' },
  { fromId: 'darius_varkhan', toId: 'talia_ordel', trust: 32, loyalty: 18, affection: 18, respect: 74, fear: 22, rivalry: 68, bondType: 'imperial_rivals', reason: 'Contests southern grain and river customs hegemony' },
  { fromId: 'darius_varkhan', toId: 'yseld_avarenne', trust: 30, loyalty: 16, affection: 16, respect: 70, fear: 24, rivalry: 66, bondType: 'imperial_rivals', reason: 'Ashen highway pressure collides with Avarran mountain pass tolls' },

  // Eastern Steppe Internal & Frontier Web
  { fromId: 'arslan_temur', toId: 'tumar_bek', trust: 36, loyalty: 32, affection: 22, respect: 66, fear: 26, rivalry: 68, bondType: 'clan_friction', reason: 'Resents western Grazing League defying Ordu-Tengir treaties' },
  { fromId: 'tumar_bek', toId: 'arslan_temur', trust: 30, loyalty: 36, affection: 20, respect: 68, fear: 40, rivalry: 72, bondType: 'clan_friction', reason: 'Accuses Ordu-Tengir court of neglecting western cistern rights' },
  { fromId: 'tumar_bek', toId: 'dragomir_vukovic', trust: 22, loyalty: 12, affection: 12, respect: 58, fear: 30, rivalry: 78, bondType: 'border_rivals', reason: 'Pasture-vs-dike friction along the Ordel-Steppe river bend' },

  // Avarran Pass Council Web
  { fromId: 'yseld_avarenne', toId: 'mira_solen', trust: 80, loyalty: 84, affection: 58, respect: 86, fear: 14, rivalry: 14, bondType: 'crown_chancellor', reason: 'Relies on Chancellor Solen to keep the Pass Council united' },
  { fromId: 'mira_solen', toId: 'davin_cragborn', trust: 38, loyalty: 34, affection: 22, respect: 56, fear: 24, rivalry: 64, bondType: 'council_friction', reason: 'Clashes with Grey Pass toll conservatism over Renna Vale\'s roadworks' },
  { fromId: 'yseld_avarenne', toId: 'ysra_hald', trust: 38, loyalty: 24, affection: 24, respect: 72, fear: 34, rivalry: 60, bondType: 'coastal_tension', reason: 'Skeld naval tariffs squeeze Avarra\'s Cliffhaven western port' },

  // Ordel River & Guild Web
  { fromId: 'talia_ordel', toId: 'verena_bargewell', trust: 56, loyalty: 50, affection: 38, respect: 78, fear: 34, rivalry: 48, bondType: 'crown_guild_tension', reason: 'Needs Five-Mouths hulls yet resents guild tariff autonomy' },
  { fromId: 'verena_bargewell', toId: 'talia_ordel', trust: 52, loyalty: 48, affection: 34, respect: 76, fear: 36, rivalry: 50, bondType: 'crown_guild_tension', reason: 'Protects merchant insurance against imperial barge requisitions' },
  { fromId: 'talia_ordel', toId: 'elsbeth_goldmere', trust: 74, loyalty: 62, affection: 56, respect: 80, fear: 16, rivalry: 18, bondType: 'grain_alliance', reason: 'Co-governs the river-to-granary wheat corridor feeding Valedorn' },

  // Skeld Admiralty & Shipwrights Web
  { fromId: 'ysra_hald', toId: 'hakon_strom', trust: 54, loyalty: 60, affection: 30, respect: 78, fear: 32, rivalry: 54, bondType: 'sovereign_admiral', reason: 'Values Strom\'s Iron-Boom fleet while curbing reckless blockade urges' },
  { fromId: 'hakon_strom', toId: 'freya_skarsdottir', trust: 34, loyalty: 30, affection: 18, respect: 62, fear: 24, rivalry: 68, bondType: 'naval_faction_split', reason: 'Hawks clash against Saltspire shipwrights over mainland timber risk' },
  { fromId: 'hakon_strom', toId: 'verena_bargewell', trust: 20, loyalty: 12, affection: 12, respect: 56, fear: 20, rivalry: 78, bondType: 'sea_river_rivals', reason: 'Skeld salt tariffs collide directly with Ordel delta shipping' },

  // Thornwald Forest Moot Web
  { fromId: 'maelin_thornhart', toId: 'brennan_oakhart', trust: 56, loyalty: 62, affection: 36, respect: 72, fear: 24, rivalry: 46, bondType: 'crown_vassal', reason: 'Balances Stag\'s Leap woodland isolationism against guild revenue' },
  { fromId: 'maelin_thornhart', toId: 'darius_varkhan', trust: 22, loyalty: 12, affection: 12, respect: 66, fear: 40, rivalry: 80, bondType: 'imperial_rivals', reason: 'Charcoal Trenches stand as Thornwald\'s living rampart against Ashen expansion' },
  { fromId: 'freya_skarsdottir', toId: 'rowena_briar', trust: 74, loyalty: 64, affection: 52, respect: 80, fear: 14, rivalry: 12, bondType: 'timber_compact', reason: 'Vital cross-realm hull-oak supply contract linking Thornhall to Saltspire' },

  // Veyrmark Neutrality & Banking Web
  { fromId: 'othmar_veyrmark', toId: 'helena_veyrmark', trust: 88, loyalty: 90, affection: 82, respect: 88, fear: 8, rivalry: 6, bondType: 'ducal_partnership', reason: 'Co-architects of the Silvercross Neutrality Chancery' },
  { fromId: 'othmar_veyrmark', toId: 'aurelian_ix', trust: 70, loyalty: 58, affection: 48, respect: 82, fear: 18, rivalry: 18, bondType: 'elector_accord', reason: 'Two sovereign swing Electors coordinating constitutional restraint' },
  { fromId: 'albrecht_silvermint', toId: 'isolde_valemont', trust: 34, loyalty: 22, affection: 18, respect: 54, fear: 26, rivalry: 52, bondType: 'creditor_skepticism', reason: 'Discounts Valedorn war notes due to succession insolvency risk' },

  // Lumenhold Ecclesiastical Wing Split
  { fromId: 'aurelian_ix', toId: 'arch_prelate_solon', trust: 52, loyalty: 56, affection: 34, respect: 74, fear: 32, rivalry: 56, bondType: 'church_faction_split', reason: 'Balances Solon\'s hardline Orthodox bloc against pastoral prudence' },
  { fromId: 'arch_prelate_solon', toId: 'sister_celeste_morn', trust: 32, loyalty: 36, affection: 20, respect: 58, fear: 24, rivalry: 70, bondType: 'doctrinal_rivalry', reason: 'Strict canon orthodoxy clashes with Saint\'s Rest almonry autonomy' },

  // Marcher League Internal Web
  { fromId: 'valric_thornwall', toId: 'dragomir_vukovic', trust: 78, loyalty: 80, affection: 56, respect: 84, fear: 14, rivalry: 14, bondType: 'league_cofounders', reason: 'Co-founders defending Marcher League frontier autonomy' },
  { fromId: 'dragomir_vukovic', toId: 'cedric_ashbourne', trust: 36, loyalty: 34, affection: 22, respect: 54, fear: 26, rivalry: 64, bondType: 'league_fracture', reason: 'Distrusts Ashbourne\'s growing alignment with Queen Isolde at Valedorn' },

  // Grey Pennon command relationship: Berric retains company command; Deren verifies and recommends.
  { fromId: 'deren_kaust', toId: 'berric_kest', trust: 76, loyalty: 82, affection: 18, respect: 86, fear: 8, rivalry: 6, bondType: 'company_second_in_command', reason: 'Deren is Grey Pennon’s senior contract and muster officer; Berric retains final contract and deployment authority' },
  { fromId: 'berric_kest', toId: 'deren_kaust', trust: 78, loyalty: 70, affection: 18, respect: 84, fear: 6, rivalry: 4, bondType: 'company_commander_muster_steward', reason: 'Berric relies on Deren’s verified muster and contract reviews while retaining command of Grey Pennon' },
  ...GARAMOV_FOUR_INITIAL_DIRECTED_EDGES,
  ...BLACKTHORNE_HOUSEHOLD_INITIAL_DIRECTED_EDGES,
  ...BLACKTHORNE_COURT_INITIAL_DIRECTED_EDGES,

  // New specialist relationships; trust is directed and does not grant command or office.
  { fromId: 'tavian_rusk', toId: 'renna_vale', trust: 62, loyalty: 24, affection: 18, respect: 78, fear: 6, rivalry: 32, bondType: 'engineering_review', reason: 'Structural safety and route urgency require both disciplines.' },
  { fromId: 'renna_vale', toId: 'tavian_rusk', trust: 66, loyalty: 26, affection: 20, respect: 80, fear: 4, rivalry: 28, bondType: 'engineering_review', reason: 'She values his foundation checks but disputes unnecessary delay.' },
  { fromId: 'tavian_rusk', toId: 'hadrik_stonehand', trust: 70, loyalty: 28, affection: 24, respect: 84, fear: 4, rivalry: 18, bondType: 'craft_peer', reason: 'A material specialist and a siege engineer compare timber, iron and stone limits.' },
  { fromId: 'hadrik_stonehand', toId: 'tavian_rusk', trust: 68, loyalty: 26, affection: 22, respect: 82, fear: 4, rivalry: 20, bondType: 'craft_peer', reason: 'Their technical disagreements remain specific and evidence-based.' },
  { fromId: 'tavian_rusk', toId: 'caelia_varden', trust: 58, loyalty: 18, affection: 16, respect: 72, fear: 8, rivalry: 14, bondType: 'fortification_advice', reason: 'Her defensive decisions depend on engineering limits, not his command.' },
  { fromId: 'caelia_varden', toId: 'tavian_rusk', trust: 60, loyalty: 20, affection: 18, respect: 76, fear: 4, rivalry: 12, bondType: 'fortification_advice', reason: 'She values honest structural limits and retains field command.' },
  { fromId: 'arven_talm', toId: 'sister_celeste_morn', trust: 66, loyalty: 38, affection: 52, respect: 76, fear: 2, rivalry: 8, bondType: 'relief_speaking', reason: 'He speaks publicly; she understands the daily limits of relief work.' },
  { fromId: 'sister_celeste_morn', toId: 'arven_talm', trust: 68, loyalty: 42, affection: 54, respect: 78, fear: 2, rivalry: 6, bondType: 'relief_speaking', reason: 'She supports truthful appeals but will not let a crowd substitute for consent.' },
  { fromId: 'arven_talm', toId: 'arch_prelate_solon', trust: 36, loyalty: 18, affection: 12, respect: 54, fear: 8, rivalry: 46, bondType: 'public_doctrine_tension', reason: 'Popular moral speech and ordained doctrinal authority must remain distinct.' },
  { fromId: 'arch_prelate_solon', toId: 'arven_talm', trust: 42, loyalty: 24, affection: 12, respect: 58, fear: 6, rivalry: 40, bondType: 'public_doctrine_tension', reason: 'Solon questions the risks of public speech without declaring it heresy.' },
  { fromId: 'arven_talm', toId: 'veyra_sorn', trust: 58, loyalty: 34, affection: 32, respect: 66, fear: 4, rivalry: 12, bondType: 'civic_relief_voice', reason: 'He can amplify a grievance only when the affected people authorize it.' },
  { fromId: 'veyra_sorn', toId: 'arven_talm', trust: 62, loyalty: 36, affection: 34, respect: 68, fear: 4, rivalry: 10, bondType: 'civic_relief_voice', reason: 'She insists that public rhetoric does not replace local testimony.' },
  { fromId: 'kerran_vale', toId: 'edwyn_marr', trust: 66, loyalty: 30, affection: 16, respect: 82, fear: 8, rivalry: 12, bondType: 'custody_review', reason: 'He records custody; Edwyn determines legal questions within his judicial remit.' },
  { fromId: 'edwyn_marr', toId: 'kerran_vale', trust: 68, loyalty: 34, affection: 18, respect: 84, fear: 6, rivalry: 10, bondType: 'custody_review', reason: 'Judicial review depends on traceable custody, not an examiner’s verdict.' },
  { fromId: 'kerran_vale', toId: 'maeron_dusk', trust: 54, loyalty: 20, affection: 12, respect: 66, fear: 12, rivalry: 28, bondType: 'access_and_custody', reason: 'Security access and document custody overlap but neither office owns the other.' },
  { fromId: 'maeron_dusk', toId: 'kerran_vale', trust: 56, loyalty: 22, affection: 12, respect: 68, fear: 10, rivalry: 26, bondType: 'access_and_custody', reason: 'Guard access must remain lawful and recorded.' },
  { fromId: 'kerran_vale', toId: 'mirena_vaust', trust: 38, loyalty: 14, affection: 8, respect: 58, fear: 18, rivalry: 30, bondType: 'protected_source_boundary', reason: 'Custody review cannot demand disclosure of Mirena’s protected informants.' },
  { fromId: 'mirena_vaust', toId: 'kerran_vale', trust: 42, loyalty: 16, affection: 8, respect: 62, fear: 16, rivalry: 26, bondType: 'protected_source_boundary', reason: 'She insists that source protection and chain-of-custody review have separate scopes.' },
  { fromId: 'kerran_vale', toId: 'savin_merrow', trust: 62, loyalty: 24, affection: 16, respect: 76, fear: 4, rivalry: 18, bondType: 'provenance_practice', reason: 'Both preserve the distinction between original, copy, testimony and inference.' },
  { fromId: 'savin_merrow', toId: 'kerran_vale', trust: 64, loyalty: 26, affection: 18, respect: 78, fear: 4, rivalry: 16, bondType: 'provenance_practice', reason: 'They can compare custody methods without treating either record as self-authenticating.' },
  { fromId: 'elenora_valemont', toId: 'edric_aldricson', trust: 92, loyalty: 100, affection: 96, respect: 82, fear: 10, rivalry: 6, bondType: 'mother_and_heir', reason: 'Maternal protection and Edric’s hereditary claim; affection does not erase his independent judgement.' },
  { fromId: 'edric_aldricson', toId: 'elenora_valemont', trust: 76, loyalty: 88, affection: 86, respect: 70, fear: 18, rivalry: 14, bondType: 'mother_and_heir', reason: 'He loves his mother but must be allowed to decide which counsel he accepts.' },
  { fromId: 'mirelle_ashcombe', toId: 'eldar_garamov', trust: 96, loyalty: 62, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'mutual_adult_love_prospective_dynastic_match', reason: 'Mutual adult love and admiration; no marriage, jurisdiction transfer or obligation is presumed.' },
  { fromId: 'eldar_garamov', toId: 'mirelle_ashcombe', trust: 96, loyalty: 62, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'mutual_adult_love_prospective_dynastic_match', reason: 'Mutual adult love and admiration; a second marriage remains conditional on both women’s consent and High Court registration.' },
  { fromId: 'darian_garamov', toId: 'eldar_garamov', trust: 100, loyalty: 100, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'acknowledged_father_and_son', reason: 'Darian’s family loyalty and affection are directed toward his father; obedience remains a family disposition, not a waiver of conscience.' },
  { fromId: 'eldar_garamov', toId: 'darian_garamov', trust: 100, loyalty: 100, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'acknowledged_father_and_son', reason: 'Eldar’s acknowledged son is loved, protected and personally educated; his welfare is not a military asset.' },
  { fromId: 'darian_garamov', toId: 'eveline_rosenthal', trust: 100, loyalty: 100, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'mother_and_son', reason: 'Darian’s affection and loyalty toward his mother are secure and independent of court politics.' },
  { fromId: 'eveline_rosenthal', toId: 'darian_garamov', trust: 100, loyalty: 100, affection: 100, respect: 100, fear: 0, rivalry: 0, bondType: 'mother_and_son', reason: 'Eveline’s priority is Darian’s welfare, privacy and age-appropriate development.' },
  { fromId: 'darian_garamov', toId: 'aliya_jamiyeva', trust: 88, loyalty: 82, affection: 90, respect: 92, fear: 0, rivalry: 0, bondType: 'father_wife_and_son_household_family', reason: 'Aliya is Darian’s father’s wife and a trusted adult in the household, not his biological mother.' },
  { fromId: 'aliya_jamiyeva', toId: 'darian_garamov', trust: 90, loyalty: 88, affection: 92, respect: 94, fear: 0, rivalry: 0, bondType: 'stepfamily_care_and_respect', reason: 'Aliya chooses a warm, respectful relationship with Darian without replacing Eveline or being assigned involuntary motherhood.' },
  { fromId: 'darian_garamov', toId: 'serella_garamov', trust: 82, loyalty: 84, affection: 86, respect: 96, fear: 0, rivalry: 0, bondType: 'dynastic_aunt_and_nephew', reason: 'Serella protects the register and lawful heir order while treating Darian as family.' },
  { fromId: 'serella_garamov', toId: 'darian_garamov', trust: 84, loyalty: 88, affection: 88, respect: 96, fear: 0, rivalry: 0, bondType: 'dynastic_aunt_and_nephew', reason: 'Serella recognizes Darian’s acknowledged status without surrendering her office or succession responsibility.' },
  { fromId: 'darian_garamov', toId: 'garrick_vane', trust: 82, loyalty: 20, affection: 28, respect: 96, fear: 0, rivalry: 12, bondType: 'supervised_sparring_respect', reason: 'Darian won one supervised 3–2 points exhibition; Garrick remains the more experienced champion.' },
  { fromId: 'garrick_vane', toId: 'darian_garamov', trust: 90, loyalty: 28, affection: 42, respect: 96, fear: 0, rivalry: 8, bondType: 'supervised_sparring_respect', reason: 'Garrick acknowledges a promising technical point-win, not a battlefield superiority claim.' },,
  {fromId:'leif_halvorsson',toId:'hadran_keld',trust:76,loyalty:84,affection:18,respect:90,fear:8,rivalry:12,bondType:'commissioned_command',reason:'Hadran signed Leif’s commission over wealthier candidates; obedience is strong but not blind to logistics.'},
  {fromId:'hadran_keld',toId:'leif_halvorsson',trust:78,loyalty:88,affection:22,respect:92,fear:6,rivalry:10,bondType:'commissioned_command',reason:'Hadran chose Leif for the Monolith after weighing capability over noble wealth.'},
  {fromId:'leif_halvorsson',toId:'valric_thornwall',trust:48,loyalty:24,affection:10,respect:68,fear:4,rivalry:42,bondType:'jurisdictional_friction',reason:'Leif controls the watch; Valric controls forestry rights, levies and marcher political authority.'},
  {fromId:'valric_thornwall',toId:'leif_halvorsson',trust:44,loyalty:20,affection:8,respect:72,fear:4,rivalry:38,bondType:'jurisdictional_friction',reason:'Valric requires Monolith timber demand to be measured and negotiated against regional rights.'},
  {fromId:'leif_halvorsson',toId:'roderan_garamov',trust:96,loyalty:72,affection:44,respect:98,fear:0,rivalry:0,bondType:'unspoken_life_debt',reason:'Roderan held the failing Greywater Ford bridge for four hours so Leif’s wounded sappers could withdraw.'},
  {fromId:'leif_halvorsson',toId:'eldar_garamov',trust:64,loyalty:28,affection:16,respect:78,fear:4,rivalry:8,bondType:'inherited_debt_not_fealty',reason:'Gratitude to Roderan does not create a command oath to Eldar or the Domain.'},
  {fromId:'eldar_garamov',toId:'leif_halvorsson',trust:52,loyalty:12,affection:10,respect:74,fear:0,rivalry:6,bondType:'frontier_counterparty',reason:'Eldar may choose a voluntary Domain grain dispatch; Leif remains outside Eldar’s command.'}
]);

const INITIAL_DIPLOMATIC_PACTS = Object.freeze([
  {
    id: 'pact_garamov_compact',
    label: 'Ancient Garamov Compact: 565 km closed frontier & mutual non-encroachment.',
    parties: ['garamov_domain', 'garam'],
    type: 'non_aggression',
    status: 'active',
    signedDay: 1,
    expiresDay: 365,
    breachedBy: null,
    terms: 'Ancient Garamov Compact: 565 km closed frontier & mutual non-encroachment.'
  },
  {
    id: 'pact_goldmere_grain_charter',
    label: 'River-and-Pass Grain Charter guaranteeing silver settlement at Frostgate Yard.',
    parties: ['garamov_domain', 'ordel'],
    type: 'alliance',
    status: 'active',
    signedDay: 1,
    expiresDay: 180,
    breachedBy: null,
    terms: 'River-and-Pass Grain Charter guaranteeing silver settlement at Frostgate Yard.'
  },
  {
    id: 'pact_valedorn_ashen_rivalry',
    label: 'Contested Ironvale & Southern March tariff rivalry following Aldric III’s death.',
    parties: ['valedorn', 'ashen'],
    type: 'rivalry',
    status: 'active',
    signedDay: 1,
    expiresDay: 365,
    breachedBy: null,
    terms: 'Contested Ironvale & Southern March tariff rivalry following Aldric III’s death.'
  },
  {
    id: 'pact_garam_valedorn_tension',
    label: 'Northern Crowns dispute Valedorn regency summons during winter interregnum.',
    parties: ['garam', 'valedorn'],
    type: 'rivalry',
    status: 'active',
    signedDay: 1,
    expiresDay: 365,
    breachedBy: null,
    terms: 'Northern Crowns dispute Valedorn regency summons during winter interregnum.'
  },
  {
    id: 'pact_veiled_court_conspiracy',
    label: 'Unverified Veiled Court back-channel touching Upper Keep ciphers (Odran Voss watch).',
    parties: ['garamov_domain', 'valedorn'],
    type: 'secret_conspiracy',
    status: 'active',
    signedDay: 1,
    expiresDay: 120,
    breachedBy: null,
    terms: 'Unverified Veiled Court back-channel touching Upper Keep ciphers (Odran Voss watch).'
  }
]);

export const AUTONOMOUS_ACTION_EFFECT_SPECS = Object.freeze({
  TRADE_EMBARGO: Object.freeze({
    solvencyDelta: -3,
    trustDelta: -4,
    rivalryDelta: 5,
    durationDays: 24,
    cooldownDays: 22
  }),
  PROPOSE_PACT: Object.freeze({
    trustDelta: 2,
    respectDelta: 2,
    durationDays: 60,
    responseWindowDays: 14,
    cooldownDays: 20
  }),
  FOMENT_CONSPIRACY: Object.freeze({
    conspiracyDelta: 6,
    cassianLoyaltyDelta: -4,
    cassianRivalryDelta: 4,
    cooldownDays: 18
  }),
  RALLY_GARRISON: Object.freeze({
    readinessDelta: 6,
    unrestDelta: -4,
    cooldownDays: 18
  }),
  DEMAND_LEVERAGE: Object.freeze({
    leverageDelta: 4,
    respectDelta: 2,
    cedricLoyaltyDelta: 1,
    otherLoyaltyDelta: -2,
    cooldownDays: 20
  }),
  PRESSURE_RIVAL_COURT: Object.freeze({
    actorTrustDelta: -3,
    actorRivalryDelta: 4,
    targetTrustDelta: -2,
    targetRivalryDelta: 3,
    cooldownDays: 20
  }),
  BROKER_COALITION: Object.freeze({
    actorTrustDelta: 3,
    actorLoyaltyDelta: 2,
    actorRespectDelta: 2,
    targetTrustDelta: 2,
    targetRespectDelta: 2,
    cooldownDays: 22
  }),
  CIVIC_RELIEF_GRANT: Object.freeze({
    scarcityDelta: -10,
    unrestDelta: -7,
    institutionDelta: 9,
    cooldownDays: 18
  }),
  REPAIR_LOCAL_WORKS: Object.freeze({
    infrastructureDelta: 12,
    institutionDelta: 10,
    cooldownDays: 18
  }),
  AUDIT_LOCAL_GUILD: Object.freeze({
    complianceDelta: 7,
    tradeIntegrityDelta: 6,
    institutionDelta: 8,
    cooldownDays: 20
  }),
  EXPLOIT_LOCAL_TOLLS: Object.freeze({
    unrestDelta: 6,
    tradeIntegrityDelta: -7,
    institutionDelta: -8,
    cooldownDays: 22
  })
});

function clamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function round1(val) {
  return Math.round((Number(val) || 0) * 10) / 10;
}

export function makeDirectedEdgeKey(fromId, toId) {
  return `${fromId}->${toId}`;
}

/**
 * Single authoritative party location resolver used across movement, trade routes,
 * military supply reachability, AI routing, and invariant validation.
 * Keeps `currentNodeId` and `locationId` synchronized whenever a party object is inspected.
 */
export function resolvePartyLocation(party) {
  if (!party || typeof party !== 'object') {
    return {
      nodeId: null,
      fromNodeId: null,
      toNodeId: null,
      targetNodeId: null,
      inTransit: false,
      atNode: false,
      edgeProgressKm: 0
    };
  }
  const nodeId = party.currentNodeId || party.locationId || party.startNodeId || null;
  if (nodeId) {
    party.currentNodeId = nodeId;
    party.locationId = nodeId;
  }
  const route = Array.isArray(party.route) ? party.route : [];
  const routeIndex = Number.isFinite(party.routeIndex) ? party.routeIndex : 0;
  const inTransit = route.length >= 2 && routeIndex >= 0 && routeIndex < route.length - 1;
  const fromNodeId = inTransit ? (route[routeIndex] || nodeId) : nodeId;
  const toNodeId = inTransit ? (route[routeIndex + 1] || null) : null;
  const targetNodeId = party.targetNodeId || (inTransit ? route[route.length - 1] : null);
  const edgeProgressKm = Number(party.edgeProgressKm || 0);
  return {
    nodeId,
    fromNodeId,
    toNodeId,
    targetNodeId,
    inTransit,
    atNode: Boolean(nodeId) && (!inTransit || edgeProgressKm <= 0.01),
    edgeProgressKm
  };
}

/**
 * Determine whether two polities are actively hostile (war, Hollow Crown raiders,
 * or active embargo when includeEmbargo is true). Peaceful or rival polities without
 * an active war pact are NOT treated as automatically militarily hostile.
 */
export function arePolitiesHostile(state, polityA, polityB, includeEmbargo = false) {
  if (!polityA || !polityB || polityA === polityB) return false;
  if (polityA === 'hollow_crown' || polityB === 'hollow_crown') return true;
  if (arePolitiesAtWar(state, polityA, polityB)) return true;
  const pacts = state?.livingRealm?.diplomaticPacts || [];
  for (const p of pacts) {
    if (p.status !== 'active' || !Array.isArray(p.parties)) continue;
    if (!p.parties.includes(polityA) || !p.parties.includes(polityB)) continue;
    if (p.type === 'war') return true;
    if (includeEmbargo && p.type === 'trade_embargo') return true;
  }
  return false;
}

/**
 * Determine whether a world party is hostile to a given polity or node jurisdiction.
 * Peaceful foreign armies outside closed-frontier violations do NOT trigger false hostility.
 */
export function isPartyHostileToPolity(state, party, targetPolityId = 'garamov_domain', options = {}) {
  if (!party || typeof party !== 'object') return false;
  if (party.archetype === 'raider' || party.stance === 'hostile' || party.polityId === 'hollow_crown') {
    return true;
  }
  const partyPolity = party.polityId || null;
  if (!partyPolity || partyPolity === targetPolityId) return false;
  if (arePolitiesHostile(state, partyPolity, targetPolityId, Boolean(options.includeEmbargo))) {
    return true;
  }
  // Foreign military column trespassing inside the closed Garamov Domain without a lawful permit
  if (
    targetPolityId === 'garamov_domain' &&
    party.archetype === 'army' &&
    options.isDomainNode &&
    !(state?.politics?.domainPermits || []).includes(partyPolity)
  ) {
    return true;
  }
  return false;
}

/**
 * Shared authoritative computation of blocked/hostile ProvinceGraph nodes for a polity.
 * Used identically by military supply reachability (runMilitaryLogisticsPass) and
 * autonomous AI movement planning (tickUtilityAIWeekly).
 */
export function computeHostileBlockedNodesForPolity(state, graph, polityId = 'garamov_domain', currentPartyNodeId = null) {
  const blocked = new Set();
  if (!state) return blocked;
  const activeSieges = state.logistics?.activeSieges || {};
  const settlementStates = state.livingRealm?.settlementStates || {};
  const permits = state.politics?.domainPermits || [];
  const parties = state.parties || [];

  // 1. Active siege lines block transit and supply through that node (except leaving current node)
  for (const [sid, siege] of Object.entries(activeSieges)) {
    if (siege && siege.active !== false && sid !== currentPartyNodeId) {
      blocked.add(sid);
    }
  }

  // 2. Settlements controlled (legally or by active military occupation) by hostile polities
  //    (plus closed-frontier interior for unauthorized foreign polities)
  for (const [sid, st] of Object.entries(settlementStates)) {
    if (sid === currentPartyNodeId) continue;
    const effectiveController = st?.occupation?.occupierPolityId || st?.controllerPolityId || st?.ownerPolityId || null;
    if (effectiveController && effectiveController !== polityId && arePolitiesHostile(state, polityId, effectiveController, false)) {
      blocked.add(sid);
    }
    if (
      polityId !== 'garamov_domain' &&
      !permits.includes(polityId) &&
      graph?.getNode?.(sid)?.isDomainInterior &&
      effectiveController === 'garamov_domain'
    ) {
      blocked.add(sid);
    }
  }

  // 3. Nodes occupied by an active hostile army or raider band
  for (const pt of parties) {
    if (!pt || (pt.archetype !== 'army' && pt.archetype !== 'raider' && pt.stance !== 'hostile')) continue;
    const nodeId = pt.currentNodeId || pt.locationId || pt.startNodeId || null;
    if (!nodeId || nodeId === currentPartyNodeId) continue;
    const seatRec = settlementStates[nodeId];
    const seatController = seatRec
      ? (seatRec.occupation?.occupierPolityId || seatRec.controllerPolityId || seatRec.ownerPolityId)
      : graph?.getNode?.(nodeId)?.polityId;
    const isDomainNode = seatController === 'garamov_domain';
    if (isPartyHostileToPolity(state, pt, polityId, { isDomainNode })) {
      blocked.add(nodeId);
    }
  }

  // 4. For non-player polities hostile to Garamov Domain, Eldar's Black Banner position also blocks enemy supply/transit
  if (polityId !== 'garamov_domain') {
    const pp = state.logistics?.playerParty;
    const ppNodeId = pp?.locationId || pp?.currentNodeId || null;
    if (
      ppNodeId &&
      ppNodeId !== currentPartyNodeId &&
      (arePolitiesHostile(state, polityId, 'garamov_domain', false) || polityId === 'hollow_crown')
    ) {
      blocked.add(ppNodeId);
    }
  }

  return blocked;
}

function computeDistanceKm(graph, fromNodeId, toNodeId) {
  if (!fromNodeId || !toNodeId || fromNodeId === toNodeId) return 0;
  if (graph && typeof graph.getStaticDistanceKm === 'function') {
    const km = graph.getStaticDistanceKm(fromNodeId, toNodeId);
    if (Number.isFinite(km)) return Math.round(km);
  }
  if (graph && typeof graph.findPath === 'function') {
    const res = graph.findPath(fromNodeId, toNodeId, { hasDomainPermit: true, forceViolation: true });
    if (res && Number.isFinite(res.totalKm)) return Math.round(res.totalKm);
    const a = graph.getNode?.(fromNodeId);
    const b = graph.getNode?.(toNodeId);
    if (a && b) return Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 0.18);
  }
  const sa = CANON_SETTLEMENTS.find(s => s.id === fromNodeId);
  const sb = CANON_SETTLEMENTS.find(s => s.id === toNodeId);
  if (sa && sb && Number.isFinite(sa.x) && Number.isFinite(sb.x)) {
    return Math.round(Math.hypot(sa.x - sb.x, sa.y - sb.y) * 0.18);
  }
  return 320;
}

/**
 * Create the complete, canonical Sprint 4 Living Realm state coupled to
 * ProvinceGraph, Economy, Logistics, and Politics.
 */
export function createInitialLivingRealmState(graph, economy, logistics, politics) {
  const tradeRoutes = CANON_TRADE_CORRIDORS.map(r => {
    const edges = [];
    for (let i = 0; i < r.nodes.length - 1; i++) {
      edges.push([r.nodes[i], r.nodes[i + 1]]);
    }
    return {
      id: r.id,
      name: r.name,
      commodity: r.commodity,
      nodes: [...r.nodes],
      edges,
      baseFlowSM: r.baseFlowSM,
      currentFlowRatio: 1.0,
      status: 'open', // open | strained | disrupted | blockaded
      disruptionReason: null,
      disruptedDays: 0,
      pricePressurePct: 0,
      criticalForDomain: r.criticalForDomain
    };
  });

  const settlementStates = {};
  for (const s of CANON_SETTLEMENTS) {
    const baseScarcity = s.id === 'blackfen' ? 18 : s.id === 'valedorn_city' ? 14 : s.polityId === 'garamov_domain' ? 8 : 12;
    const baseUnrest = s.id === 'valedorn_city' ? 24 : s.id === 'blackfen' ? 20 : s.polityId === 'garamov_domain' ? 6 : 12;
    settlementStates[s.id] = {
      id: s.id,
      name: s.name,
      ownerPolityId: s.polityId,
      foodBalanceT: s.polityId === 'garamov_domain'
        ? Math.round((economy?.grainStoresT || 1900) / 3)
        : Math.max(120, Math.round((s.population || 2000) * 0.08)),
      scarcityLevel: baseScarcity,
      unrest: baseUnrest,
      garrisonReadiness: s.polityId === 'garamov_domain' ? 92 : 80,
      manpowerPool: s.id === 'blackthorne_keep'
        ? 1900
        : Math.max(80, Math.round((s.population || 1500) * 0.06)),
      tradeIntegrity: 100,
      harvestYieldRatio: 1.0,
      commercialActivity: 100,
      underSiege: false
    };
  }

  const polityPolitics = {};
  for (const pol of POLITIES) {
    const isDomain = pol.id === 'garamov_domain';
    const isValedorn = pol.id === 'valedorn';
    polityPolitics[pol.id] = {
      polityId: pol.id,
      name: pol.name,
      legitimacy: isDomain ? 84 : isValedorn ? 52 : pol.id === 'garam' ? 76 : pol.id === 'ashen' ? 80 : 72,
      warExhaustion: isValedorn ? 22 : pol.id === 'hollow_crown' ? 10 : 6,
      treasurySolvency: isDomain ? 86 : isValedorn ? 62 : 76,
      conspiracyPressure: isValedorn ? 46 : isDomain ? 18 : 16,
      vassalLoyaltyAvg: isDomain ? 84 : isValedorn ? 54 : 74,
      successionRisk: isValedorn ? 'elevated' : 'low', // low | elevated | critical
      commanderLeverage: isDomain
        ? { cedric_ravenshield: 46 }
        : pol.id === 'garam'
          ? { hadran_keld: 52 }
          : pol.id === 'ashen'
            ? { severan_korr: 50 }
            : isValedorn
              ? { garrick_vane: 44 }
              : {}
    };
  }

  const diplomaticPacts = INITIAL_DIPLOMATIC_PACTS.map(p => ({
    ...p,
    parties: [...p.parties]
  }));

  const directedRelationships = {};
  for (const e of INITIAL_DIRECTED_EDGES) {
    const key = makeDirectedEdgeKey(e.fromId, e.toId);
    directedRelationships[key] = {
      fromId: e.fromId,
      toId: e.toId,
      trust: e.trust,
      loyalty: e.loyalty,
      affection: e.affection,
      respect: e.respect,
      fear: e.fear,
      rivalry: e.rivalry,
      bondType: e.bondType,
      activeModifiers: [
        {
          id: `init_${e.fromId}_${e.toId}`,
          label: e.reason,
          axis: 'trust',
          delta: e.trust >= 60 ? 12 : -8,
          decayPerMonth: 0,
          permanent: true,
          sourceEventId: 'ev_canon_dawn_watch'
        }
      ]
    };
  }

  const npcAgents = {};
  const epistemicKnowledge = {};
  for (const prof of AUTONOMOUS_AGENT_PROFILES) {
    npcAgents[prof.id] = {
      id: prof.id,
      polityId: prof.polityId,
      locationId: prof.locationId,
      traitVector: { ...prof.traits },
      voiceProfile: { ...prof.voiceProfile },
      goalStack: prof.goals.map((g, idx) => ({ ...g, priority: idx + 1 })),
      lastAction: null,
      lastActionDay: 0,
      leverageScore: prof.id === 'leif_halvorsson' ? 68 : prof.id === 'cedric_ravenshield' ? 46 : prof.id === 'hadran_keld' ? 52 : prof.id === 'severan_korr' ? 50 : 35
    };
    epistemicKnowledge[prof.id] = {
      knownFacts: [
        {
          id: `fact_dawn_${prof.id}`,
          eventId: 'ev_canon_dawn_watch',
          summary: prof.id === 'leif_halvorsson'
            ? 'Campaign Day 1 Dawn Watch: the Monolith has 3,200 authorized garrison across a 300-mile network; local agricultural surplus is zero and the nearest river depot is an eighteen-day wagon journey.'
            : prof.polityId === 'garamov_domain'
              ? 'Campaign Day 1 Dawn Watch: Eldar Garamov holds Blackthorne Keep with 200 active Black Banner cadre and 1,900 t winter grain.'
            : (prof.locationId === 'valedorn_city' || prof.locationId === 'valedorn')
              ? 'King Aldric III has died in Valedorn at Dawn Watch; four of seven Elector votes are required for High Throne recognition.'
              : `Campaign Day 1 Dawn Watch at ${String(prof.locationId || prof.polityId || 'regional seat').replace(/_/g, ' ')}; awaiting sealed couriers from Valedorn and the continental roads.`,
          source: prof.id === 'leif_halvorsson'
            ? 'Monolith Watch and Granary Ledger'
            : prof.polityId === 'garamov_domain'
              ? 'Blackthorne Keep Ledger'
            : (prof.locationId === 'valedorn_city' || prof.locationId === 'valedorn')
              ? 'Valedorn Palace Watch'
              : 'Local Seat Ledger',
          tick: 0,
          day: 1,
          confidence: 0.98,
          originNodeId: prof.locationId,
          tags: prof.id === 'leif_halvorsson' ? ['canon_opening','frontier_watch','logistics','local_garrison'] : ['canon_opening','succession']
        }
      ],
      knownRumors: prof.id === 'odran_voss' || prof.id === 'cassian_garamov'
        ? [
          {
            id: `rumor_veiled_${prof.id}`,
            eventId: 'ev_veiled_whispers',
            summary: 'Unsealed Veiled Court ciphers are circulating between Valedorn and the northern toll-houses.',
            source: 'Cipher Informant',
            tick: 0,
            day: 1,
            confidence: 0.62,
            originNodeId: 'valedorn_city',
            tags: ['intrigue', 'conspiracy']
          }
        ]
        : [],
      knownSecrets: prof.id === 'cassian_garamov'
        ? [
          {
            id: 'secret_cassian_veiled',
            eventId: 'ev_veiled_whispers',
            summary: 'Cassian Garamov exchanged unsigned letters with Severic Nhal regarding Upper Keep brokerage.',
            source: 'Firsthand',
            tick: 0,
            day: 1,
            confidence: 1.0,
            originNodeId: 'blackthorne_keep',
            tags: ['secret', 'leverage']
          }
        ]
        : []
    };
  }

  const independentCompanies = createInitialIndependentCompanyState();
  const characterLives = createInitialCharacterLivesState(graph, npcAgents);
  const governedContinent = createInitialGovernedContinentState(graph, economy, logistics, {
    settlementStates,
    polityPolitics,
    characterLives
  });

  const initialLr = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    tickCounter: 0,
    eventSequence: 1,
    territorialRevision: 1,
    generatedTerritorialOverrides: {},
    activeWars: [],
    concludedWars: [],
    activeTruces: [],
    warCouncil: {
      summonedCommanders: {},
      activeDirectives: {},
      directiveHistory: []
    },
    seasonModifiers: {
      season: 'Late Autumn',
      harvestYieldMult: 1.0,
      roadAttritionMult: 1.0,
      campaignSupplyCostMult: 1.0
    },
    tradeRoutes,
    corridorDamage: {},
    settlementStates,
    polityPolitics,
    diplomaticPacts,
    directedRelationships,
    epistemicKnowledge,
    pendingDispatches: [],
    pendingPersonalConsequences: [],
    deliveredPersonalConsequenceIds: [],
    rejectedEpistemicDispatches: [],
    npcAgents,
    independentCompanies,
    characterLives,
    governedContinent,
    socialEncounterLog: [],
    causalEvents: [
      {
        id: 'ev_canon_dawn_watch',
        type: 'SUCCESSION_OPENING',
        day: 1,
        tick: 0,
        title: 'Death of King Aldric III at Dawn Watch',
        summary: 'Valedorn’s High Throne falls vacant at 06:00 while Grand Duke Eldar Garamov stands at Blackthorne Keep with 200 sworn cadre.',
        causeEventId: null,
        rootCauses: [],
        consequenceIds: [],
        affectedDomains: ['politics', 'succession'],
        provenance: 'canonical_opening',
        confidence: 1.0,
        affectedEntities: ['valedorn', 'garamov_domain', 'garam', 'ashen'],
        stateMutations: ['polityPolitics.valedorn.legitimacy=52', 'polityPolitics.valedorn.conspiracyPressure=46'],
        cooldownKey: 'opening_dawn_watch'
      }
    ],
    archivedCausalEventIndex: {},
    crisisBacklogDays: {},
    eventCooldowns: { opening_dawn_watch: 9999 },
    lastTickReport: {
      day: 1,
      passesExecuted: [],
      disruptedRoutes: 0,
      highUnrestSettlements: 0,
      npcDecisionsMade: 0,
      causalEventsEmitted: 0,
      dispatchesDelivered: 0,
      governedActiveCrises: governedContinent.lastDailySummary?.activeCrisisCount ?? 2,
      supplyLineIntact: true
    }
  };
  ensureTerritorialState({ livingRealm: initialLr }, graph);
  return initialLr;
}

/**
 * Ensure an NPC has a living-realm agent profile & epistemic record even if not in the initial 18.
 */
export function ensureNpcEpistemicRecord(state, npcId) {
  const lr = state?.livingRealm;
  if (!lr || !npcId) return null;
  if (!lr.epistemicKnowledge[npcId]) {
    const ch = getAuthoritativeCharacter(npcId);
    const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
    const atValedorn = ch?.locationId === 'valedorn_city' || ch?.locationId === 'valedorn';
    const isDomain = ch?.polityId === 'garamov_domain';
    const knowsAldricYet = atValedorn || currentDay >= 4;
    lr.epistemicKnowledge[npcId] = {
      knownFacts: [
        {
          id: `fact_init_${npcId}`,
          eventId: 'ev_canon_dawn_watch',
          summary: knowsAldricYet
            ? 'King Aldric III is dead; Valedorn’s High Throne awaits four of seven Elector votes.'
            : isDomain
              ? 'Campaign Day 1 Dawn Watch at Blackthorne Keep: the 565 km closed frontier holds and no courier from Valedorn has yet reached Frostgate.'
              : `Standing late-autumn watch at ${String(ch?.locationId || 'regional seat').replace(/_/g, ' ')}; awaiting sealed couriers from Valedorn.`,
          source: atValedorn ? 'Valedorn Palace Watch' : (knowsAldricYet ? 'Regional Herald' : 'Local Watch Ledger'),
          tick: lr.tickCounter || 0,
          day: currentDay,
          confidence: 0.9,
          originNodeId: ch?.locationId || 'valedorn_city',
          tags: ['succession']
        }
      ],
      knownRumors: [],
      knownSecrets: npcId === 'severic_nhal' || npcId === 'cassian_garamov'
        ? [
          {
            id: 'secret_cassian_veiled',
            eventId: 'ev_veiled_whispers',
            summary: 'Cassian Garamov exchanged unsigned letters with Severic Nhal regarding Upper Keep brokerage.',
            source: 'Firsthand',
            tick: lr.tickCounter || 0,
            day: 1,
            confidence: 1.0,
            originNodeId: npcId === 'severic_nhal' ? 'valedorn_city' : 'blackthorne_keep',
            tags: ['secret', 'leverage']
          }
        ]
        : []
    };
  }
  return lr.epistemicKnowledge[npcId];
}

export function getNpcEpistemicView(state, npcId, currentDayOverride = null) {
  const rec = ensureNpcEpistemicRecord(state, npcId);
  if (!rec) return { knownFacts: [], knownRumors: [], knownSecrets: [] };
  const currentDay = (currentDayOverride !== null && currentDayOverride !== undefined && Number.isFinite(Number(currentDayOverride)))
    ? Number(currentDayOverride)
    : ((state?.meta?.totalDaysElapsed || 0) + 1);
  const isVisibleNow = (item) => Boolean(item) && Number(item.day ?? 1) <= currentDay;
  return {
    knownFacts: (rec.knownFacts || []).filter(isVisibleNow),
    knownRumors: (rec.knownRumors || []).filter(isVisibleNow),
    knownSecrets: (rec.knownSecrets || []).filter(isVisibleNow)
  };
}

/**
 * Authoritative memory visibility filter:
 * Enforces both temporal horizon (no future or undiscovered memories before currentDay)
 * and fail-closed secret provenance checks.
 */
export function isNpcMemoryVisible(state, npcId, mem, knownSecretIds = null, currentDayOverride = null) {
  if (!mem || typeof mem !== 'object') return false;
  const currentDay = (currentDayOverride !== null && currentDayOverride !== undefined && Number.isFinite(Number(currentDayOverride)))
    ? Number(currentDayOverride)
    : ((state?.meta?.totalDaysElapsed || 0) + 1);
  const memDay = Number(mem.day ?? mem.issuedDay ?? 1);
  const discoveredDay = Number(mem.discoveredDay ?? memDay);
  if (memDay > currentDay || discoveredDay > currentDay) return false;

  const isSecret = (Array.isArray(mem.tags) && mem.tags.some(t => String(t).toLowerCase() === 'secret'))
    || mem.epistemicStatus === 'secret'
    || String(mem.kind || '').toUpperCase() === 'SECRET';
  if (!isSecret) return true;

  let secretIds = knownSecretIds;
  if (!(secretIds instanceof Set)) {
    const ep = state ? getNpcEpistemicView(state, npcId, currentDay) : null;
    secretIds = new Set((ep?.knownSecrets || []).map(s => s.eventId).filter(Boolean));
  }
  if (mem.sourceEventId && secretIds.has(mem.sourceEventId)) return true;
  if (mem.eventId && secretIds.has(mem.eventId)) return true;
  if (mem.secretAccessVerified === true && mem.disclosedTo === npcId) return true;
  return false;
}

/**
 * Retrieve directed pairwise relationship A -> B (strictly independent of B -> A).
 */
export function getDirectedRelationship(state, fromId, toId) {
  const lr = state?.livingRealm;
  if (!lr || !fromId || !toId) return null;
  const key = makeDirectedEdgeKey(fromId, toId);
  if (lr.directedRelationships[key]) {
    if (fromId === 'togrul_garamov' && toId === 'eldar_garamov') lr.directedRelationships[key].loyalty = 100;
    return lr.directedRelationships[key];
  }

  // Lazily derive from authoritative 100-character registry without overwriting reverse direction
  const ch = getAuthoritativeCharacter(fromId);
  const mem = toId === 'eldar_garamov' ? state.npcMemories?.[fromId] : null;
  const baseTrust = mem?.trust ?? ch?.initialRelation?.trust ?? 50;
  const baseStanding = mem?.standing ?? ch?.initialRelation?.standing ?? 50;
  const baseDet = mem?.deterrence ?? ch?.initialRelation?.deterrence ?? 50;

  lr.directedRelationships[key] = {
    fromId,
    toId,
    trust: baseTrust,
    loyalty: fromId === 'togrul_garamov'
      ? (toId === 'eldar_garamov' ? 100 : (mem?.loyalty ?? ch?.initialRelation?.loyalty ?? 42))
      : (mem?.loyalty ?? ch?.initialRelation?.loyalty ?? (ch?.polityId === 'garamov_domain' ? 76 : 42)),
    affection: mem?.affection ?? ch?.initialRelation?.affection ?? (fromId === 'aliya_jamiyeva' ? 90 : 42),
    respect: mem?.respect ?? ch?.initialRelation?.respect ?? Math.round((baseTrust + baseStanding) * 0.5),
    fear: toId === 'togrul_garamov'
      ? (fromId === 'eldar_garamov' ? 0 : TOGRUL_GARAMOV_CANON.reputation.firstContactFear)
      : (mem?.fear ?? ch?.initialRelation?.fear ?? Math.round(baseDet * 0.55)),
    rivalry: Math.max(0, Math.min(100, mem?.rivalry ?? ch?.initialRelation?.resentment ?? ch?.initialRelation?.rivalry ?? (60 - Math.round(baseTrust * 0.6)))),
    bondType: ch?.polityId === 'garamov_domain' ? 'sworn_household' : 'diplomatic_peer',
    activeModifiers: [
      {
        id: `base_${fromId}_${toId}`,
        label: ch?.polityId === 'garamov_domain' ? 'Sworn Household Oath' : 'Continental Compact Standing',
        axis: 'trust',
        delta: ch?.polityId === 'garamov_domain' ? 10 : 4,
        decayPerMonth: 0,
        permanent: true,
        sourceEventId: 'ev_canon_dawn_watch'
      }
    ]
  };
  return lr.directedRelationships[key];
}

/**
 * Mutate a directed relationship edge A -> B and attach an auditable active modifier.
 * Also syncs downward into state.npcMemories[fromId] when toId === 'eldar_garamov'.
 */
export function recordDirectedRelationshipDelta(state, fromId, toId, deltas = {}, modifier = null) {
  if (!state || !fromId || !toId) return null;

  // Ensure player-facing npcMemories record exists BEFORE getDirectedRelationship reads it
  // so lazy edge creation starts from the pre-delta baseline rather than double-applying.
  let rec = null;
  if (toId === 'eldar_garamov') {
    if (!state.npcMemories || typeof state.npcMemories !== 'object') {
      state.npcMemories = {};
    }
    const ch = getAuthoritativeCharacter(fromId);
    const initRel = ch?.initialRelation || { trust: 50, standing: 50, deterrence: 50 };
    if (!state.npcMemories[fromId]) {
      state.npcMemories[fromId] = {
        trust: initRel.trust ?? 50,
        standing: initRel.standing ?? 50,
        deterrence: initRel.deterrence ?? 50,
        respect: initRel.respect ?? Math.round(((initRel.trust ?? 50) + (initRel.standing ?? 50)) * 0.5),
        loyalty: initRel.loyalty ?? (ch?.polityId === 'garamov_domain' ? 76 : 42),
        affection: initRel.affection ?? (fromId === 'aliya_jamiyeva' ? 90 : 42),
        fear: initRel.fear ?? Math.round((initRel.deterrence ?? 50) * 0.55),
        resentment: initRel.resentment ?? Math.max(0, 60 - Math.round((initRel.trust ?? 50) * 0.6)),
        interactions: 0,
        memories: [],
        shortTerm: [],
        episodic: [],
        semanticMemories: [],
        archiveLog: [],
        longTermSummary: '',
        turnCount: 0,
        opinionModifiers: []
      };
    }
    rec = state.npcMemories[fromId];
  }

  const edge = getDirectedRelationship(state, fromId, toId);
  if (!edge) return null;

  // Enforce betrayal persistence & strict 7-axis separation:
  // 1. A betrayed NPC does not bounce back to original trust from a single polite conversation.
  // 2. High rivalry prevents political agreements from automatically generating personal affection.
  // 3. Fear/deterrence never automatically converts into respect or affection.
  const hasActiveBetrayal = Boolean(
    edge.betrayalMemory?.count > 0 ||
    (edge.activeModifiers || []).some(m => m.isBetrayal || /oath-breach|betray|broken/i.test(m.label || ''))
  );
  const rawTrustDelta = Number.isFinite(deltas.trust) ? deltas.trust : 0;
  const effectiveTrustDelta = (rawTrustDelta > 0 && hasActiveBetrayal)
    ? Math.max(1, Math.floor(rawTrustDelta * 0.5))
    : rawTrustDelta;
  const rawAffectionDelta = Number.isFinite(deltas.affection) ? deltas.affection : 0;
  const effectiveAffectionDelta = (rawAffectionDelta > 0 && (edge.rivalry || 0) >= 65)
    ? Math.max(0, Math.floor(rawAffectionDelta * 0.4))
    : rawAffectionDelta;

  const derivedRespectDelta = Number.isFinite(deltas.respect)
    ? deltas.respect
    : (Number.isFinite(deltas.standing) ? Math.round(deltas.standing * 0.5) : 0);
  const derivedFearDelta = Number.isFinite(deltas.fear)
    ? deltas.fear
    : (Number.isFinite(deltas.deterrence) ? Math.round(deltas.deterrence * 0.6) : 0);

  const effectiveDeltas = {
    trust: effectiveTrustDelta,
    loyalty: Number.isFinite(deltas.loyalty) ? deltas.loyalty : 0,
    affection: effectiveAffectionDelta,
    respect: derivedRespectDelta,
    fear: derivedFearDelta,
    rivalry: Number.isFinite(deltas.rivalry) ? deltas.rivalry : (Number.isFinite(deltas.resentment) ? deltas.resentment : 0)
  };

  const axes = ['trust', 'loyalty', 'affection', 'respect', 'fear', 'rivalry'];
  for (const ax of axes) {
    if (Number.isFinite(effectiveDeltas[ax]) && effectiveDeltas[ax] !== 0) {
      edge[ax] = clamp(Math.round(edge[ax] + effectiveDeltas[ax]), 0, 100);
    }
  }
  if (fromId === 'togrul_garamov' && toId === 'eldar_garamov') {
    edge.loyalty = 100;
    if (rec) rec.loyalty = 100;
  }
  if (Number.isFinite(deltas.resentment) && deltas.resentment !== 0) {
    edge.resentment = clamp(Math.round((edge.resentment ?? edge.rivalry ?? 10) + deltas.resentment), 0, 100);
  }
  if (modifier && modifier.label) {
    const isBetrayalMod = Boolean(modifier.isBetrayal || /oath-breach|betray|broken oath|broken promise/i.test(modifier.label));
    if (isBetrayalMod) {
      edge.betrayalMemory = {
        count: (edge.betrayalMemory?.count || 0) + 1,
        lastDay: (state.meta?.totalDaysElapsed || 0) + 1,
        reason: String(modifier.label).slice(0, 110)
      };
    }
    const modId = modifier.id || `mod_${fromId}_${toId}_${state.meta?.totalDaysElapsed || 0}_${edge.activeModifiers.length}`;
    const existing = edge.activeModifiers.find(m => m.label === modifier.label);
    if (existing) {
      existing.delta = clamp(existing.delta + (modifier.delta || 0), -50, 50);
      if (isBetrayalMod) existing.isBetrayal = true;
    } else {
      edge.activeModifiers.unshift({
        id: modId,
        label: String(modifier.label).slice(0, 110),
        axis: modifier.axis || 'trust',
        delta: Math.round(Number(modifier.delta) || 0),
        decayPerMonth: Number.isFinite(modifier.decayPerMonth) ? modifier.decayPerMonth : (isBetrayalMod ? 0.25 : 1),
        permanent: Boolean(modifier.permanent),
        isBetrayal: isBetrayalMod,
        sourceEventId: modifier.sourceEventId || null
      });
      if (edge.activeModifiers.length > 10) edge.activeModifiers.length = 10;
    }
  }

  // Keep player-facing npcMemories synchronized when an NPC's attitude toward Eldar changes
  if (toId === 'eldar_garamov' && rec) {
    rec.trust = edge.trust;
    if (Number.isFinite(deltas.standing) && deltas.standing !== 0) {
      rec.standing = clamp(Math.round((rec.standing ?? 50) + deltas.standing), 0, 100);
    }
    if (Number.isFinite(deltas.deterrence) && deltas.deterrence !== 0) {
      rec.deterrence = clamp(Math.round((rec.deterrence ?? 50) + deltas.deterrence), 0, 100);
    }
    rec.loyalty = edge.loyalty;
    rec.affection = edge.affection;
    rec.respect = edge.respect;
    rec.fear = edge.fear;
    if (Number.isFinite(deltas.resentment) && deltas.resentment !== 0) {
      rec.resentment = clamp((rec.resentment ?? 10) + Math.round(deltas.resentment), 0, 100);
    } else if (Number.isFinite(effectiveDeltas.rivalry) && effectiveDeltas.rivalry !== 0) {
      rec.resentment = clamp((rec.resentment ?? 10) + Math.round(effectiveDeltas.rivalry * 0.7), 0, 100);
    }
    if (modifier && modifier.label) {
      if (!Array.isArray(rec.opinionModifiers)) rec.opinionModifiers = [];
      const existingOp = rec.opinionModifiers.find(m => m.label === modifier.label);
      if (existingOp) {
        existingOp.value = clamp((existingOp.value ?? existingOp.delta ?? 0) + (modifier.delta || 0), -50, 50);
      } else {
        rec.opinionModifiers.unshift({
          label: modifier.label,
          value: Math.round(Number(modifier.delta) || 0),
          decayPerMonth: Number.isFinite(modifier.decayPerMonth) ? modifier.decayPerMonth : 1
        });
        if (rec.opinionModifiers.length > 8) rec.opinionModifiers.length = 8;
      }
    }
  }
  return edge;
}

function classifyMemoryTopicCategory(kind = '', summary = '', tags = []) {
  const hay = `${kind} ${summary} ${(tags || []).join(' ')}`.toLowerCase();
  if (/\b(oath|promise|pledge|vow|swear|sworn|word|compact|covenant|betray|breach|broken)\b/.test(hay)) {
    return 'oath_and_promises';
  }
  if (/\b(grain|wheat|barley|convoy|caravan|tariff|toll|market|merchant|trade|silver|sm|loan|debt|storehouse|famine)\b/.test(hay)) {
    return 'trade_and_grain';
  }
  if (/\b(border|frontier|treaty|permit|pact|embargo|truce|corridor|crossing|watchtower)\b/.test(hay)) {
    return 'border_and_treaty';
  }
  if (/\b(siege|battle|march|garrison|banner|levy|sortie|ambush|relief|casualt|army)\b/.test(hay)) {
    return 'martial_campaign';
  }
  if (/\b(marriage|betrothal|heir|bloodline|kin|cousin|aliyah|aliya|dynast|house)\b/.test(hay)) {
    return 'dynastic_bond';
  }
  if (/\b(elector|crown|throne|vote|cipher|secret|spy|veiled|court|legitimacy|warrant)\b/.test(hay)) {
    return 'court_intrigue';
  }
  return 'general_campaign';
}

const COMMITMENT_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'onto', 'over', 'under', 'about', 'after', 'before',
  'eldar', 'garamov', 'house', 'grand', 'duke', 'lord', 'lady', 'king', 'queen', 'prince', 'count', 'countess',
  'promise', 'promised', 'pledge', 'pledged', 'vow', 'vowed', 'oath', 'swear', 'swore', 'sworn', 'keep', 'kept',
  'open', 'close', 'broke', 'broken', 'breach', 'breached', 'violate', 'violated', 'fulfill', 'fulfilled',
  'honor', 'honored', 'honour', 'honoured', 'delivered', 'failed', 'will', 'would', 'shall', 'should', 'their',
  'they', 'them', 'your', 'ours', 'have', 'been', 'were', 'being', 'there', 'here', 'against', 'toward', 'towards'
]);

function normalizePropToken(tok) {
  let t = String(tok || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (t.length >= 6 && t.endsWith('ies')) t = `${t.slice(0, -3)}y`;
  else if (t.length >= 6 && t.endsWith('ing')) t = t.slice(0, -3);
  else if (t.length >= 5 && t.endsWith('ed')) t = t.slice(0, -2);
  else if (t.length >= 5 && t.endsWith('es')) t = t.slice(0, -2);
  else if (t.length >= 4 && t.endsWith('s') && !t.endsWith('ss')) t = t.slice(0, -1);
  return t;
}

function extractCommitmentSubjectTokens(summary = '', subject = '', tags = [], locationId = '') {
  const raw = `${subject || ''} ${summary || ''} ${locationId || ''}`;
  const rawTokens = raw.toLowerCase().split(/[^a-z0-9_]+/).filter(w => w.length >= 3);
  const out = new Set();
  for (const w of rawTokens) {
    const clean = w.replace(/_/g, '');
    if (COMMITMENT_STOP_WORDS.has(clean)) continue;
    const norm = normalizePropToken(clean);
    if (norm.length >= 3 && !COMMITMENT_STOP_WORDS.has(norm)) {
      out.add(norm);
    }
  }
  for (const tg of (Array.isArray(tags) ? tags : [])) {
    const norm = normalizePropToken(String(tg).replace(/_/g, ''));
    if (norm.length >= 3 && !COMMITMENT_STOP_WORDS.has(norm) && !['promise', 'oath', 'campaign', 'parley', 'trade', 'world'].includes(norm)) {
      out.add(norm);
    }
  }
  return [...out].sort();
}

function buildCommitmentId(promisorId, promiseeId, subjectTokens = [], locationId = '') {
  const sig = [...subjectTokens.slice(0, 4), locationId || ''].filter(Boolean).join('_') || 'general';
  return `cmt_${promisorId}_${promiseeId}_${sig}`.slice(0, 96);
}

function classifyEpistemicStatus(kind = '', summary = '', tags = [], explicitStatus = null) {
  if (explicitStatus) return String(explicitStatus);
  const k = String(kind || '').toUpperCase();
  const tagSet = new Set((tags || []).map(t => String(t).toLowerCase()));
  const low = `${k} ${summary}`.toLowerCase();
  if (k === 'SECRET' || tagSet.has('secret')) return 'secret';
  if (k === 'RUMOR' || k === 'RUMOUR' || tagSet.has('rumor') || tagSet.has('rumour') || /\b(rumour|rumor|whispered|gossip|unverified)\b/.test(low)) {
    return 'rumor';
  }
  if (k === 'CLAIM' || k === 'ACCUSATION' || k === 'ALLEGATION' || tagSet.has('claim')
    || /\b(accused|claimed|alleged|asserted|insisted|charged that)\b/.test(low)) {
    return 'claim';
  }
  if (k === 'SUSPICION' || tagSet.has('suspicion') || /\b(suspects?|suspicion|doubts? whether)\b/.test(low)) {
    return 'suspicion';
  }
  if (k === 'INTERPRETATION' || tagSet.has('interpretation')) return 'interpretation';
  if (k === 'PROMISE' || k === 'BROKEN_PROMISE' || k === 'PROMISE_FULFILLED' || k === 'EXCHANGE' || k === 'PARLEY') {
    return 'direct_experience';
  }
  return 'confirmed_fact';
}

function findMatchingUnresolvedPromise(unresolvedPromises, candidate) {
  if (!Array.isArray(unresolvedPromises) || unresolvedPromises.length === 0) return null;

  // 1. Exact commitmentId / targetCommitmentId match
  const explicitTargetId = candidate.targetCommitmentId || candidate.explicitCommitmentId || null;
  if (explicitTargetId) {
    return unresolvedPromises.find(p => p.commitmentId === explicitTargetId || p.id === explicitTargetId) || null;
  }

  // 2. Proposition-level matching: require same promisor, non-conflicting location, and real subject token overlap.
  // NEVER fall back blindly to unresolvedPromises[0] or broad topicCategory alone.
  const candTokens = new Set(candidate.subjectTokens || []);
  let best = null;
  let bestScore = 0;

  for (const p of unresolvedPromises) {
    const pPromisor = p.promisorId || (Array.isArray(p.actorIds) ? p.actorIds[0] : 'eldar_garamov');
    if (candidate.promisorId && pPromisor && candidate.promisorId !== pPromisor) continue;
    if (candidate.locationId && p.locationId && candidate.locationId !== p.locationId) continue;

    const pTokens = Array.isArray(p.subjectTokens) && p.subjectTokens.length
      ? p.subjectTokens
      : extractCommitmentSubjectTokens(p.summary, p.subject, p.tags, p.locationId);
    if (pTokens.length === 0 || candTokens.size === 0) continue;

    let shared = 0;
    for (const tok of pTokens) {
      if (candTokens.has(tok)) shared++;
    }
    if (shared === 0) continue;

    const unionSize = new Set([...pTokens, ...candTokens]).size;
    const jaccard = shared / Math.max(1, unionSize);
    const sameCategory = p.topicCategory === candidate.topicCategory;
    const isShortCoreMatch = shared >= 1 && Math.min(pTokens.length, candTokens.size) <= 2 && jaccard >= 0.45 && sameCategory;
    const isStrongMatch = shared >= 2 && jaccard >= 0.25;

    if (isStrongMatch || isShortCoreMatch) {
      const score = shared * 2 + jaccard + (sameCategory ? 0.5 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    }
  }

  return best;
}

/**
 * Write a structured, bounded two-tier episodic memory directly into an NPC's record
 * and consolidate related experiences, proposition-matched promise resolutions, claims,
 * and contradictions into semanticMemories[].
 */
export function writeNpcEpisodicMemory(state, npcId, entry) {
  if (!state || !npcId || !entry?.summary) return null;
  if (!state.npcMemories || typeof state.npcMemories !== 'object') {
    state.npcMemories = {};
  }
  if (!state.npcMemories[npcId]) {
    const ch = getAuthoritativeCharacter(npcId);
    const initRel = ch?.initialRelation || { trust: 50, standing: 50, deterrence: 50 };
    state.npcMemories[npcId] = {
      id: npcId,
      trust: initRel.trust ?? 50,
      standing: initRel.standing ?? 50,
      deterrence: initRel.deterrence ?? 50,
      respect: Math.round(((initRel.trust ?? 50) + (initRel.standing ?? 50)) * 0.5),
      loyalty: ch?.polityId === 'garamov_domain' ? 76 : 42,
      affection: npcId === 'aliya_jamiyeva' ? 90 : 42,
      fear: Math.round((initRel.deterrence ?? 50) * 0.55),
      resentment: Math.max(0, 60 - Math.round((initRel.trust ?? 50) * 0.6)),
      interactions: 0,
      memories: [],
      shortTerm: [],
      episodic: [],
      semanticMemories: [],
      archiveLog: [],
      archiveIndex: {},
      archiveStemIndex: {},
      longTermSummary: '',
      turnCount: 0,
      opinionModifiers: []
    };
  }
  const rec = state.npcMemories[npcId];
  if (!Array.isArray(rec.episodic)) rec.episodic = [];
  if (!Array.isArray(rec.semanticMemories)) rec.semanticMemories = [];
  if (!Array.isArray(rec.memories)) rec.memories = [];

  const currentDayNow = (state.meta?.totalDaysElapsed || 0) + 1;
  const day = entry.day ?? currentDayNow;
  const discoveredDay = Number.isFinite(Number(entry.discoveredDay)) ? Number(entry.discoveredDay) : day;
  const tick = entry.tick ?? (state.livingRealm?.tickCounter || 0);
  const salience = clamp(Number(entry.salience ?? 0.65), 0.1, 1.0);
  const emotionalImpact = clamp(Number(entry.emotionalImpact ?? 0), -1.0, 1.0);
  const kind = String(entry.kind || 'WORLD_EVENT').toUpperCase();
  const tags = Array.isArray(entry.tags) ? [...entry.tags] : ['campaign'];
  const summary = String(entry.summary).slice(0, 220);
  const topicCategory = entry.topicCategory || classifyMemoryTopicCategory(kind, summary, tags);
  const epistemicStatus = classifyEpistemicStatus(kind, summary, tags, entry.epistemicStatus);

  const promisorId = String(entry.promisorId || (Array.isArray(entry.actorIds) && entry.actorIds[0]) || 'eldar_garamov');
  const promiseeId = String(entry.promiseeId || npcId);
  const locationId = entry.locationId ? String(entry.locationId) : null;
  const subject = entry.subject ? String(entry.subject).slice(0, 100) : null;
  const subjectTokens = extractCommitmentSubjectTokens(summary, subject, tags, locationId || '');

  const lowSum = `${kind} ${summary}`.toLowerCase();
  const isClaimOrRumor = ['claim', 'rumor', 'suspicion', 'interpretation'].includes(epistemicStatus);
  const isBreachEvent = !isClaimOrRumor && (
    ['BROKEN_PROMISE', 'BETRAYAL', 'DIPLOMATIC_PACT_BREACHED', 'FRONTIER_PERMIT_REVOKED', 'AUTONOMOUS_EMBARGO'].includes(kind)
    || (emotionalImpact <= -0.25 && /\b(broke|broken|breach|betray|renege|violat|revok|embargo|failed to keep|abandoned)\b/.test(lowSum))
  );
  const isFulfilledEvent = !isClaimOrRumor && (
    ['PROMISE_FULFILLED', 'PROMISE_KEPT', 'TREATY_HONORED', 'OATH_KEPT'].includes(kind)
    || (emotionalImpact >= 0.2 && /\b(fulfilled|kept oath|honored promise|honoured promise|delivered as promised|kept promise)\b/.test(lowSum))
  );

  // Resolve matching prior unresolved PROMISE ONLY via explicit commitmentId or strong proposition overlap
  let resolvedPriorPromise = null;
  if (isBreachEvent || isFulfilledEvent) {
    const unresolvedPromises = rec.episodic.filter(e => String(e.kind || '').toUpperCase() === 'PROMISE' && !e.resolved);
    resolvedPriorPromise = findMatchingUnresolvedPromise(unresolvedPromises, {
      explicitCommitmentId: entry.commitmentId || null,
      targetCommitmentId: entry.targetCommitmentId || null,
      promisorId,
      promiseeId,
      locationId,
      topicCategory,
      subjectTokens
    });
  }

  const commitmentId = resolvedPriorPromise?.commitmentId
    || entry.commitmentId
    || entry.targetCommitmentId
    || ((kind === 'PROMISE' || isBreachEvent || isFulfilledEvent)
      ? buildCommitmentId(promisorId, promiseeId, subjectTokens, locationId || '')
      : null);

  const beliefKey = entry.beliefKey
    || (commitmentId ? `${npcId}_commit_${commitmentId}` : `${npcId}_${topicCategory}_${epistemicStatus === 'claim' ? 'claim' : 'core'}`);

  const memObj = {
    id: entry.id || `ep_${npcId}_d${day}_${rec.episodic.length + 1}`,
    eventId: entry.eventId || entry.sourceEventId || null,
    tick,
    day,
    issuedDay: day,
    discoveredDay,
    witnessedDirectly: entry.witnessedDirectly !== undefined
      ? Boolean(entry.witnessedDirectly)
      : !['rumor', 'claim', 'suspicion'].includes(epistemicStatus),
    kind,
    topicCategory,
    beliefKey,
    epistemicStatus,
    provenance: entry.provenance || (entry.sourceEventId ? `event:${entry.sourceEventId}` : (entry.sourceActorId ? `claim_by:${entry.sourceActorId}` : 'direct')),
    sourceActorId: entry.sourceActorId || (epistemicStatus === 'claim' ? promisorId : null),
    confidence: clamp(Number(entry.confidence ?? (epistemicStatus === 'confirmed_fact' ? 0.92 : epistemicStatus === 'direct_experience' ? 0.88 : epistemicStatus === 'claim' ? 0.45 : epistemicStatus === 'rumor' ? 0.35 : 0.65)), 0.1, 1.0),
    commitmentId,
    promisorId: (kind === 'PROMISE' || isBreachEvent || isFulfilledEvent) ? promisorId : null,
    promiseeId: (kind === 'PROMISE' || isBreachEvent || isFulfilledEvent) ? promiseeId : null,
    subject,
    subjectTokens,
    locationId,
    deadlineDay: Number.isFinite(Number(entry.deadlineDay)) ? Number(entry.deadlineDay) : null,
    conditions: entry.conditions ? String(entry.conditions).slice(0, 140) : null,
    actorIds: Array.isArray(entry.actorIds) ? [...entry.actorIds] : ['eldar_garamov'],
    historicalFact: entry.historicalFact ? String(entry.historicalFact).slice(0, 220) : summary,
    interpretation: entry.interpretation ? String(entry.interpretation).slice(0, 220) : null,
    summary,
    emotionalImpact,
    emotionalSignificance: Number.isFinite(Number(entry.emotionalSignificance))
      ? clamp(Number(entry.emotionalSignificance), 0.05, 1.0)
      : clamp(Math.abs(emotionalImpact) * 0.65 + salience * 0.35, 0.1, 1.0),
    salience,
    importance: salience,
    decayRate: clamp(Number(entry.decayRate ?? 0.04), 0.0, 0.25),
    tags,
    supportingEvidenceIds: Array.isArray(entry.supportingEvidenceIds) ? [...entry.supportingEvidenceIds] : [],
    sourceEventId: entry.sourceEventId || entry.eventId || null,
    secretAccessVerified: Boolean(entry.secretAccessVerified),
    disclosedTo: entry.disclosedTo || null,
    brokenPledge: Boolean(entry.brokenPledge || isBreachEvent),
    fulfilledPledge: Boolean(entry.fulfilledPledge || isFulfilledEvent),
    unresolved: entry.unresolved !== undefined ? Boolean(entry.unresolved) : (kind === 'PROMISE' ? !entry.resolved : false),
    resolved: Boolean(entry.resolved),
    resolutionStatus: entry.resolutionStatus || (kind === 'PROMISE' ? 'pending' : null)
  };

  if (resolvedPriorPromise) {
    resolvedPriorPromise.resolved = true;
    resolvedPriorPromise.unresolved = false;
    resolvedPriorPromise.resolutionStatus = isBreachEvent ? 'broken' : 'fulfilled';
    resolvedPriorPromise.resolvedDay = day;
    resolvedPriorPromise.resolutionEventId = memObj.id;
    resolvedPriorPromise.resolutionEvidence = memObj.sourceEventId || memObj.summary.slice(0, 120);
  }

  // Deduplicate by exact (sourceEventId + kind) or identical summary so distinct updates to the same event never clash silently
  if (!rec.episodic.some(e => (memObj.sourceEventId && e.sourceEventId === memObj.sourceEventId && e.kind === memObj.kind) || e.summary === memObj.summary)) {
    rec.episodic.unshift(memObj);
    if (epistemicStatus !== 'secret' && day <= currentDayNow && discoveredDay <= currentDayNow) {
      rec.memories.unshift(`[Day ${day}] ${memObj.summary.slice(0, 150)}`);
    }
  }

  // True semantic consolidation: combine related experiences by exact beliefKey / commitmentId
  // so distinct commitments in the same category never collide, and unverified claims stay claims.
  const relatedEpisodic = rec.episodic.filter(e =>
    (commitmentId && e.commitmentId === commitmentId)
    || (!commitmentId && (e.beliefKey === beliefKey || (e.topicCategory === topicCategory && e.epistemicStatus === epistemicStatus)))
  );
  const sameTopicCount = relatedEpisodic.length;
  const shouldConsolidate = salience >= 0.72 || kind === 'PROMISE' || isBreachEvent || isFulfilledEvent || epistemicStatus === 'claim' || sameTopicCount >= 2;

  if (shouldConsolidate && epistemicStatus !== 'secret') {
    const polarity = emotionalImpact < -0.15 || isBreachEvent ? -1 : emotionalImpact > 0.15 || isFulfilledEvent || kind === 'PROMISE' ? 1 : 0;
    const existingBelief = rec.semanticMemories.find(sm =>
      (commitmentId && sm.commitmentId === commitmentId)
      || sm.beliefKey === beliefKey
    );
    const semSummary = `[${memObj.kind}] ${memObj.summary}`;

    if (existingBelief) {
      const priorPositive = (existingBelief.polarity ?? 0) > 0 || ['vow', 'promise', 'trusted_pact', 'fulfilled_oath'].includes(existingBelief.beliefType);
      const priorNegative = (existingBelief.polarity ?? 0) < 0 || ['grudge', 'broken_oath'].includes(existingBelief.beliefType);
      existingBelief.evidenceCount = (existingBelief.evidenceCount || 1) + 1;
      existingBelief.lastUpdatedDay = day;
      existingBelief.day = day;
      existingBelief.sourceEventId = memObj.sourceEventId || existingBelief.sourceEventId;

      if (isClaimOrRumor) {
        // Claims & rumors never overwrite confirmed facts as truth; record as conflicting report if opposing polarity
        if (!Array.isArray(existingBelief.conflictingReports)) existingBelief.conflictingReports = [];
        if ((priorPositive && polarity < 0) || (priorNegative && polarity > 0) || existingBelief.epistemicStatus === 'confirmed_fact') {
          existingBelief.conflictingReports.unshift({
            day,
            epistemicStatus,
            sourceActorId: memObj.sourceActorId,
            summary: memObj.summary
          });
          if (existingBelief.conflictingReports.length > 5) existingBelief.conflictingReports.length = 5;
          existingBelief.hasConflictingReports = true;
        }
      } else if ((priorPositive && (isBreachEvent || emotionalImpact <= -0.3)) || (resolvedPriorPromise && isBreachEvent)) {
        existingBelief.contradicted = true;
        existingBelief.contradictedOnDay = day;
        existingBelief.resolutionStatus = 'broken';
        existingBelief.beliefType = 'broken_oath';
        existingBelief.epistemicStatus = 'contradicted';
        existingBelief.polarity = -1;
        existingBelief.confidence = clamp((existingBelief.confidence || 0.75) + 0.12, 0.2, 0.99);
        existingBelief.salience = clamp(Math.max(existingBelief.salience || 0.78, salience, 0.86), 0.1, 1.0);
        existingBelief.summary = `[BROKEN_OATH · Contradicts Day ${existingBelief.originDay || existingBelief.day}] ${memObj.summary}`;
      } else if (isFulfilledEvent && (resolvedPriorPromise || existingBelief.beliefType === 'vow' || existingBelief.beliefType === 'promise')) {
        existingBelief.contradicted = false;
        existingBelief.resolutionStatus = 'fulfilled';
        existingBelief.beliefType = 'fulfilled_oath';
        existingBelief.epistemicStatus = 'direct_experience';
        existingBelief.polarity = 1;
        existingBelief.confidence = clamp((existingBelief.confidence || 0.78) + 0.1, 0.2, 0.99);
        existingBelief.salience = clamp(Math.max(existingBelief.salience || 0.76, salience, 0.82), 0.1, 1.0);
        existingBelief.summary = `[FULFILLED_OATH] ${memObj.summary}`;
      } else if (priorNegative && emotionalImpact >= 0.35) {
        existingBelief.contradicted = true;
        existingBelief.contradictedOnDay = day;
        existingBelief.beliefType = 'reconciled_turning_point';
        existingBelief.polarity = 1;
        existingBelief.confidence = clamp((existingBelief.confidence || 0.72) + 0.08, 0.2, 0.98);
        existingBelief.salience = clamp(Math.max(existingBelief.salience || 0.74, salience), 0.1, 1.0);
        existingBelief.summary = `[REVERSAL · Day ${day}] ${memObj.summary}`;
      } else {
        existingBelief.confidence = clamp((existingBelief.confidence || 0.72) + 0.07, 0.2, 0.99);
        existingBelief.salience = clamp(Math.max(existingBelief.salience || 0.72, salience) + 0.04, 0.1, 1.0);
        if (existingBelief.summary !== semSummary) {
          existingBelief.summary = `[${memObj.kind} · ${existingBelief.evidenceCount}x] ${memObj.summary}`;
        }
      }
    } else if (!rec.semanticMemories.some(sm => sm.summary === semSummary)) {
      const beliefType = isClaimOrRumor
        ? (epistemicStatus === 'claim' ? 'unverified_claim' : epistemicStatus === 'rumor' ? 'unverified_rumor' : 'suspicion')
        : isBreachEvent
          ? 'broken_oath'
          : isFulfilledEvent
            ? 'fulfilled_oath'
            : kind === 'PROMISE'
              ? 'vow'
              : emotionalImpact < -0.35
                ? 'grudge'
                : emotionalImpact > 0.35
                  ? 'vow'
                  : sameTopicCount >= 2
                    ? 'consolidated_pattern'
                    : 'turning_point';
      rec.semanticMemories.unshift({
        id: `sem_${memObj.id}`,
        beliefKey,
        commitmentId,
        category: topicCategory,
        epistemicStatus,
        sourceActorId: memObj.sourceActorId,
        originDay: day,
        day,
        discoveredDay,
        lastUpdatedDay: day,
        beliefType,
        polarity,
        confidence: isClaimOrRumor ? clamp(memObj.confidence, 0.2, 0.65) : clamp(0.68 + salience * 0.22 + (sameTopicCount >= 2 ? 0.06 : 0), 0.2, 0.99),
        evidenceCount: Math.max(1, sameTopicCount),
        contradicted: Boolean(isBreachEvent && resolvedPriorPromise),
        hasConflictingReports: false,
        conflictingReports: [],
        resolutionStatus: isBreachEvent ? 'broken' : isFulfilledEvent ? 'fulfilled' : (kind === 'PROMISE' ? 'pending' : null),
        summary: sameTopicCount >= 2 ? `[${memObj.kind} · ${sameTopicCount}x] ${memObj.summary}` : semSummary,
        salience: clamp(Math.max(salience, sameTopicCount >= 2 ? 0.76 : salience), 0.1, 1.0),
        sourceEventId: memObj.sourceEventId
      });
    }
  }

  // Keep memory arrays strictly bounded (salience-pruned, preserving unresolved promises)
  if (rec.episodic.length > 40) {
    rec.episodic.sort((a, b) => {
      const aProm = String(a.kind || '').toUpperCase() === 'PROMISE' && !a.resolved ? 1 : 0;
      const bProm = String(b.kind || '').toUpperCase() === 'PROMISE' && !b.resolved ? 1 : 0;
      if (bProm !== aProm) return bProm - aProm;
      return (b.salience ?? b.importance ?? 0.5) - (a.salience ?? a.importance ?? 0.5) || (b.day ?? 0) - (a.day ?? 0);
    });
    rec.episodic.length = 40;
  }
  if (rec.semanticMemories.length > 24) {
    rec.semanticMemories.sort((a, b) => (b.salience ?? 0.7) - (a.salience ?? 0.7) || (b.day ?? 0) - (a.day ?? 0));
    rec.semanticMemories.length = 24;
  }
  if (rec.memories.length > 40) {
    rec.memories.length = 40;
  }
  return memObj;
}

function isKnownLivingRealmCharacter(state, npcId) {
  if (!npcId || typeof npcId !== 'string') return false;
  if (getAuthoritativeCharacter(npcId)) return true;
  if (state?.livingRealm?.npcAgents?.[npcId]) return true;
  return false;
}

/**
 * Deliver a single scheduled (or immediate) personal consequence into an NPC's episodic memory
 * and 7-axis directed relationship ledger exactly once (idempotent).
 */
export function deliverPersonalConsequence(state, entry, deliveryDay = null) {
  if (!state || !entry || !entry.npcId) return null;
  const lr = state.livingRealm;
  const p = entry.participant || {};
  const currentDay = (deliveryDay !== null && deliveryDay !== undefined && Number.isFinite(Number(deliveryDay)))
    ? Number(deliveryDay)
    : ((state.meta?.totalDaysElapsed || 0) + 1);

  if (lr) {
    if (!Array.isArray(lr.deliveredPersonalConsequenceIds)) lr.deliveredPersonalConsequenceIds = [];
    if (lr.deliveredPersonalConsequenceIds.includes(entry.id)) return null;
  }
  const existingRec = state.npcMemories?.[entry.npcId];
  if (existingRec?.episodic?.some(e => e.eventId === entry.eventId && e.kind === String(entry.kind || 'PERSONAL_CONSEQUENCE').toUpperCase())) {
    if (lr && !lr.deliveredPersonalConsequenceIds.includes(entry.id)) {
      lr.deliveredPersonalConsequenceIds.push(entry.id);
    }
    return null;
  }

  const isDirect = Boolean(entry.witnessedDirectly);
  const summaryText = String(p.summary || p.interpretation || entry.historicalFact || '').slice(0, 220);
  const mem = writeNpcEpisodicMemory(state, entry.npcId, {
    eventId: entry.eventId,
    sourceEventId: entry.eventId,
    locationId: entry.locationId,
    day: entry.eventDay,
    discoveredDay: currentDay,
    witnessedDirectly: isDirect,
    kind: p.kind || entry.kind || 'PERSONAL_CONSEQUENCE',
    epistemicStatus: p.epistemicStatus || (isDirect ? 'direct_experience' : 'confirmed_fact'),
    provenance: p.provenance || (isDirect ? 'direct_witness' : (entry.delayBasis || 'delayed_discovery')),
    confidence: p.confidence ?? (isDirect ? 0.94 : 0.78),
    historicalFact: entry.historicalFact || summaryText,
    interpretation: p.interpretation || summaryText,
    summary: summaryText,
    emotionalImpact: p.emotionalImpact ?? 0,
    emotionalSignificance: p.emotionalSignificance ?? 0.75,
    salience: p.salience ?? 0.82,
    actorIds: Array.isArray(entry.actorIds) && entry.actorIds.length ? entry.actorIds : ['eldar_garamov', entry.npcId],
    supportingEvidenceIds: p.supportingEvidenceIds || [],
    brokenPledge: Boolean(p.brokenPledge),
    fulfilledPledge: Boolean(p.fulfilledPledge),
    unresolved: Boolean(p.unresolved),
    secretAccessVerified: Boolean(p.secretAccessVerified),
    disclosedTo: p.disclosedTo || null,
    tags: Array.isArray(entry.tags) ? [...entry.tags] : ['campaign']
  });

  if (lr && entry.eventId && summaryText) {
    const epStatus = p.epistemicStatus || (isDirect ? 'direct_experience' : 'confirmed_fact');
    const epKind = epStatus === 'secret' ? 'secret' : (epStatus === 'rumor' ? 'rumor' : 'fact');
    if (epKind !== 'secret' || (p.secretAccessVerified && p.disclosedTo === entry.npcId)) {
      deliverEpistemicItem(state, entry.npcId, epKind, {
        id: `epk_pcon_${entry.eventId}_${entry.npcId}`,
        eventId: entry.eventId,
        summary: summaryText,
        source: isDirect ? 'Firsthand' : 'Confirmed Courier Dispatch',
        tick: lr.tickCounter || 0,
        day: currentDay,
        confidence: p.confidence ?? (isDirect ? 0.94 : 0.82),
        originNodeId: entry.locationId || 'blackthorne_keep',
        tags: Array.isArray(entry.tags) ? [...entry.tags] : ['campaign']
      });
    }
  }

  if (p.relationDeltas && typeof p.relationDeltas === 'object') {
    const d = p.relationDeltas;
    const modId = `conseq_${entry.eventId}_${entry.npcId}`;
    const targetId = entry.targetId || p.targetId || 'eldar_garamov';
    const existingEdge = lr?.directedRelationships?.[makeDirectedEdgeKey(entry.npcId, targetId)];
    const alreadyAppliedMod = Boolean(existingEdge?.activeModifiers?.some(m => m.id === modId));
    if (!alreadyAppliedMod) {
      const totalMod = (Number(d.trust) || 0) + (Number(d.respect) || 0) + (Number(d.affection) || 0) - (Number(d.resentment) || 0);
      recordDirectedRelationshipDelta(
        state,
        entry.npcId,
        targetId,
        d,
        {
          id: modId,
          label: p.modifierLabel || `${p.interpretation || entry.historicalFact}`.slice(0, 100),
          axis: (d.resentment || 0) > 0 && (d.trust || 0) < 0 ? 'rivalry' : 'trust',
          delta: totalMod,
          decayPerMonth: p.decayPerMonth ?? 0.5,
          permanent: Boolean(p.permanent),
          isBetrayal: Boolean(p.brokenPledge),
          sourceEventId: entry.eventId
        }
      );
    }
  }

  if (lr) {
    lr.deliveredPersonalConsequenceIds.push(entry.id);
    if (lr.deliveredPersonalConsequenceIds.length > 800) {
      lr.deliveredPersonalConsequenceIds.splice(0, lr.deliveredPersonalConsequenceIds.length - 800);
    }
  }
  return mem;
}

/**
 * Record a shared historical event as distinct, structured personal consequences across participating NPCs.
 * Respects direct witnesses vs genuine delayed discovery (`discoveredDay`, `discoveryDelayDays`,
 * or physical `ProvinceGraph` courier travel at ~55 km/day) with zero premature mutations.
 */
export function recordPersonalConsequence(state, {
  eventId,
  locationId = 'blackthorne_keep',
  day = null,
  historicalFact = '',
  kind = 'PERSONAL_CONSEQUENCE',
  tags = ['campaign'],
  participants = [],
  graph = null
} = {}) {
  if (!state || !eventId || !Array.isArray(participants)) return [];
  const lr = state.livingRealm || null;
  if (lr) {
    if (!Array.isArray(lr.pendingPersonalConsequences)) lr.pendingPersonalConsequences = [];
    if (!Array.isArray(lr.deliveredPersonalConsequenceIds)) lr.deliveredPersonalConsequenceIds = [];
  }
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const effectiveDay = Number.isFinite(Number(day)) ? Math.max(1, Math.round(Number(day))) : currentDay;
  const participantIds = participants.map(p => p?.npcId).filter(id => isKnownLivingRealmCharacter(state, id));
  const actorIds = ['eldar_garamov', ...participantIds];
  const recorded = [];

  for (const p of participants) {
    if (!p?.npcId || !isKnownLivingRealmCharacter(state, p.npcId)) continue;
    const isDirect = p.witnessedDirectly !== undefined ? Boolean(p.witnessedDirectly) : true;
    const ch = getAuthoritativeCharacter(p.npcId);
    const agent = lr?.npcAgents?.[p.npcId];
    const npcLoc = p.npcLocationId || agent?.locationId || ch?.locationId || 'valedorn_city';

    const hasExplicitDiscoveredDay = p.discoveredDay !== null && p.discoveredDay !== undefined && Number.isFinite(Number(p.discoveredDay));
    const hasExplicitDelayDays = p.discoveryDelayDays !== null && p.discoveryDelayDays !== undefined && Number.isFinite(Number(p.discoveryDelayDays));
    let deliverOnDay = effectiveDay;
    let delayBasis = 'direct_witness';
    if (hasExplicitDiscoveredDay) {
      deliverOnDay = Math.max(effectiveDay, Math.round(Number(p.discoveredDay)));
      delayBasis = 'explicit_discovered_day';
    } else if (hasExplicitDelayDays) {
      const delay = Math.max(0, Math.round(Number(p.discoveryDelayDays)));
      deliverOnDay = effectiveDay + delay;
      delayBasis = 'configured_delay_days';
    } else if (!isDirect) {
      const distKm = computeDistanceKm(graph, locationId, npcLoc);
      const travelDays = distKm <= 25 ? 0 : Math.min(18, Math.max(1, Math.ceil(distKm / 55)));
      deliverOnDay = effectiveDay + travelDays;
      delayBasis = 'physical_courier';
    }

    const pconId = `pcon_${eventId}_${p.npcId}`;
    if (lr && (lr.deliveredPersonalConsequenceIds.includes(pconId) || lr.pendingPersonalConsequences.some(c => c.id === pconId))) {
      recorded.push({ npcId: p.npcId, status: 'already_recorded', deliverOnDay, delayBasis, memory: null });
      continue;
    }

    const entry = {
      id: pconId,
      eventId,
      npcId: p.npcId,
      targetId: p.targetId || 'eldar_garamov',
      locationId,
      eventDay: effectiveDay,
      deliverOnDay,
      delayBasis,
      witnessedDirectly: isDirect,
      historicalFact: String(historicalFact || '').slice(0, 220),
      kind: String(p.kind || kind || 'PERSONAL_CONSEQUENCE'),
      tags: [...new Set([...(Array.isArray(tags) ? tags : []), ...(Array.isArray(p.tags) ? p.tags : [])])],
      actorIds,
      participant: {
        npcId: p.npcId,
        targetId: p.targetId || 'eldar_garamov',
        kind: p.kind || null,
        summary: p.summary || null,
        interpretation: p.interpretation || null,
        epistemicStatus: p.epistemicStatus || null,
        provenance: p.provenance || null,
        confidence: p.confidence ?? null,
        emotionalImpact: p.emotionalImpact ?? 0,
        emotionalSignificance: p.emotionalSignificance ?? 0.75,
        salience: p.salience ?? 0.82,
        supportingEvidenceIds: Array.isArray(p.supportingEvidenceIds) ? [...p.supportingEvidenceIds] : [],
        brokenPledge: Boolean(p.brokenPledge),
        fulfilledPledge: Boolean(p.fulfilledPledge),
        unresolved: Boolean(p.unresolved),
        secretAccessVerified: Boolean(p.secretAccessVerified),
        disclosedTo: p.disclosedTo || null,
        relationDeltas: p.relationDeltas && typeof p.relationDeltas === 'object' ? { ...p.relationDeltas } : null,
        modifierLabel: p.modifierLabel || null,
        decayPerMonth: p.decayPerMonth ?? 0.5,
        permanent: Boolean(p.permanent)
      }
    };

    const shouldDeliverImmediately = (isDirect && !hasExplicitDiscoveredDay && !hasExplicitDelayDays)
      || (deliverOnDay <= currentDay && effectiveDay <= currentDay);
    if (shouldDeliverImmediately) {
      const mem = deliverPersonalConsequence(state, entry, isDirect && !hasExplicitDiscoveredDay && !hasExplicitDelayDays ? Math.min(deliverOnDay, currentDay) : currentDay);
      recorded.push({ npcId: p.npcId, status: 'delivered', deliverOnDay, delayBasis, memory: mem });
    } else if (lr) {
      lr.pendingPersonalConsequences.push(entry);
      if (lr.pendingPersonalConsequences.length > 600) {
        lr.pendingPersonalConsequences.sort((a, b) => a.deliverOnDay - b.deliverOnDay);
        lr.pendingPersonalConsequences.length = 600;
      }
      recorded.push({ npcId: p.npcId, status: 'pending', deliverOnDay, delayBasis, memory: null });
    }
  }
  return recorded;
}

/**
 * Broadcast an event into the epistemic propagation layer.
 * Local NPCs at originNodeId learn immediately (0-day delay).
 * Distant NPCs learn ONLY when a physical courier reaches their node (~55 km/day).
 * Secret dispatches FAIL CLOSED unless an explicit, non-empty authorized recipient list is supplied.
 */
export function queueEpistemicEvent(state, graph, {
  eventId,
  summary,
  originNodeId = 'blackthorne_keep',
  source = 'Campaign Dispatch',
  kind = 'fact', // fact | rumor | secret
  confidence = 0.92,
  tags = [],
  targetNpcIds = null,
  secretHolders = null
}) {
  const lr = state?.livingRealm;
  if (!lr || !summary) return 0;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const tick = lr.tickCounter || 0;
  if (!Array.isArray(lr.rejectedEpistemicDispatches)) lr.rejectedEpistemicDispatches = [];

  const recordRejection = (reason, extra = {}) => {
    lr.rejectedEpistemicDispatches.unshift({
      day: currentDay,
      tick,
      eventId: eventId || null,
      kind,
      reason,
      ...extra
    });
    if (lr.rejectedEpistemicDispatches.length > 24) lr.rejectedEpistemicDispatches.length = 24;
  };

  let rawRecipients = null;
  if (kind === 'secret') {
    const hasExplicitTargets = Array.isArray(targetNpcIds);
    const hasExplicitHolders = Array.isArray(secretHolders);
    if (!hasExplicitTargets && !hasExplicitHolders) {
      recordRejection('secret_missing_authorization_list');
      return 0;
    }
    if (hasExplicitTargets && hasExplicitHolders) {
      if (targetNpcIds.length === 0 || secretHolders.length === 0) {
        recordRejection('secret_empty_authorization_list');
        return 0;
      }
      const holderSet = new Set(secretHolders);
      rawRecipients = targetNpcIds.filter(id => holderSet.has(id));
    } else if (hasExplicitTargets) {
      if (targetNpcIds.length === 0) {
        recordRejection('secret_empty_target_list');
        return 0;
      }
      rawRecipients = targetNpcIds;
    } else {
      if (secretHolders.length === 0) {
        recordRejection('secret_empty_holder_list');
        return 0;
      }
      rawRecipients = secretHolders;
    }
  } else if (Array.isArray(targetNpcIds)) {
    rawRecipients = targetNpcIds;
  } else if (targetNpcIds !== null && targetNpcIds !== undefined) {
    recordRejection('invalid_target_npc_list');
    return 0;
  } else {
    rawRecipients = Object.keys(lr.npcAgents);
  }

  const validRecipients = [];
  const rejectedIds = [];
  const seenRecipients = new Set();
  for (const id of rawRecipients) {
    if (typeof id !== 'string' || !id || seenRecipients.has(id)) continue;
    seenRecipients.add(id);
    if (isKnownLivingRealmCharacter(state, id)) {
      validRecipients.push(id);
    } else {
      rejectedIds.push(id);
    }
  }
  if (rejectedIds.length > 0) {
    recordRejection('unknown_recipient_ids', { rejectedIds });
  }
  if (validRecipients.length === 0) {
    if (kind === 'secret' && rejectedIds.length === 0) {
      recordRejection('secret_no_valid_recipients');
    }
    return 0;
  }

  const normalizedSummary = String(summary).slice(0, 220);
  const resolvedEventId = eventId || `ev_manual_${tick}`;
  const existingPendingNpcs = new Set();
  for (let i = 0; i < lr.pendingDispatches.length; i++) {
    const d = lr.pendingDispatches[i];
    if (
      d.kind === kind &&
      d.payload?.eventId === resolvedEventId &&
      d.payload?.summary === normalizedSummary
    ) {
      existingPendingNpcs.add(d.npcId);
    }
  }

  let queuedCount = 0;
  for (const npcId of validRecipients) {
    const agent = lr.npcAgents[npcId];
    const ch = getAuthoritativeCharacter(npcId);
    const npcLoc = agent?.locationId || ch?.locationId || 'valedorn_city';
    const distKm = computeDistanceKm(graph, originNodeId, npcLoc);
    const travelDays = distKm <= 25 ? 0 : Math.min(18, Math.max(1, Math.ceil(distKm / 55)));

    const payload = {
      id: `epk_${eventId || tick}_${npcId}_${kind}`,
      eventId: resolvedEventId,
      summary: normalizedSummary,
      source,
      tick,
      day: currentDay + travelDays,
      confidence: clamp(confidence - travelDays * 0.02, 0.35, 1.0),
      originNodeId,
      tags: Array.isArray(tags) ? [...tags] : []
    };

    const isTargeted = Boolean(
      kind === 'secret' ||
      Array.isArray(targetNpcIds) ||
      Array.isArray(secretHolders) ||
      confidence >= 0.94
    );
    if (travelDays === 0) {
      deliverEpistemicItem(state, npcId, kind, payload);
    } else if (!existingPendingNpcs.has(npcId)) {
      existingPendingNpcs.add(npcId);
      lr.pendingDispatches.push({
        id: `disp_${payload.id}`,
        npcId,
        kind,
        isTargeted,
        deliverOnDay: currentDay + travelDays,
        distanceKm: distKm,
        payload
      });
      queuedCount++;
    }
  }
  // Cap dispatch queue while protecting targeted/secret/high-priority couriers from broadcast eviction
  if (lr.pendingDispatches.length > 280) {
    lr.pendingDispatches.sort((a, b) => {
      const aPrio = (a.kind === 'secret' ? 3 : a.isTargeted ? 2 : 0);
      const bPrio = (b.kind === 'secret' ? 3 : b.isTargeted ? 2 : 0);
      if (aPrio !== bPrio) return bPrio - aPrio;
      return (a.deliverOnDay || 0) - (b.deliverOnDay || 0);
    });
    lr.pendingDispatches.length = 280;
  }
  return queuedCount;
}

export function deliverEpistemicItem(state, npcId, kind, payload) {
  if (!isKnownLivingRealmCharacter(state, npcId) || !payload || !payload.summary) return false;
  const rec = ensureNpcEpistemicRecord(state, npcId);
  if (!rec) return false;
  const bucket = kind === 'secret' ? rec.knownSecrets : kind === 'rumor' ? rec.knownRumors : rec.knownFacts;
  if (bucket.some(x => x.eventId === payload.eventId && x.summary === payload.summary)) return false;
  bucket.unshift(payload);
  const maxBucket = kind === 'secret' ? 32 : 24;
  if (bucket.length > maxBucket) {
    let evictIdx = -1;
    for (let i = bucket.length - 1; i >= 0; i--) {
      if (String(bucket[i]?.eventId || '').includes('polity_strategic_action')) {
        evictIdx = i;
        break;
      }
    }
    if (evictIdx >= 0) bucket.splice(evictIdx, 1);
    else bucket.length = maxBucket;
  }
  return true;
}

export const VALID_PACT_STATUSES = Object.freeze([
  'proposed',
  'pending_response',
  'accepted',
  'active',
  'rejected',
  'expired',
  'breached',
  'cancelled'
]);

/**
 * Pure read check: returns true if a causal cooldown key is still active on the current campaign day.
 * Callers MUST check this BEFORE mutating simulation state so rejected/cooled-down events never leak partial mutations.
 */
export function isEventOnCooldown(state, cooldownKey) {
  const lr = state?.livingRealm;
  if (!lr || !cooldownKey) return false;
  const day = (state.meta?.totalDaysElapsed || 0) + 1;
  return day < (lr.eventCooldowns?.[cooldownKey] || 0);
}

export function lookupCausalEventById(state, eventId) {
  if (!eventId || !state?.livingRealm) return null;
  const lr = state.livingRealm;
  const active = (lr.causalEvents || []).find(e => e.id === eventId);
  if (active) return active;
  if (lr.archivedCausalEventIndex && lr.archivedCausalEventIndex[eventId]) {
    return lr.archivedCausalEventIndex[eventId];
  }
  return null;
}

/**
 * Find an eligible upstream causal parent event by checking:
 *   1. Event type compatibility (`allowedTypes`)
 *   2. Chronological order (`ev.day <= currentDay` and age `<= maxAgeDays`)
 *   3. Entity / location / route overlap (`requiredEntities` or `locationId`)
 * If no upstream event satisfies all criteria, returns null so the downstream
 * event honestly records `causeEventId: null` rather than fabricating a false link.
 */
export function findEligibleCausalParent(state, criteria = {}) {
  const lr = state?.livingRealm;
  if (!lr) return null;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const allowedTypes = Array.isArray(criteria.allowedTypes) && criteria.allowedTypes.length
    ? new Set(criteria.allowedTypes)
    : null;
  const requiredEntities = Array.isArray(criteria.requiredEntities)
    ? criteria.requiredEntities.filter(Boolean)
    : [];
  const locationId = criteria.locationId || null;
  const maxAgeDays = Number.isFinite(criteria.maxAgeDays) ? criteria.maxAgeDays : 45;
  const candidateIds = Array.isArray(criteria.candidateIds)
    ? criteria.candidateIds.filter(Boolean)
    : [];

  const matchesCriteria = (ev) => {
    if (!ev || !ev.id) return false;
    const evDay = Number(ev.day || 1);
    if (evDay > currentDay || currentDay - evDay > maxAgeDays) return false;
    if (allowedTypes && !allowedTypes.has(ev.type)) return false;
    if (requiredEntities.length > 0 || locationId) {
      const affected = new Set(Array.isArray(ev.affectedEntities) ? ev.affectedEntities : []);
      if (ev.originNodeId) affected.add(ev.originNodeId);
      let hasOverlap = false;
      if (locationId && affected.has(locationId)) {
        hasOverlap = true;
      }
      if (!hasOverlap && requiredEntities.length > 0) {
        hasOverlap = requiredEntities.some(ent => affected.has(ent));
      }
      if (!hasOverlap) return false;
    }
    return true;
  };

  // First check explicit candidate IDs (e.g., from an NPC's epistemic facts/rumors)
  for (const cid of candidateIds) {
    const candidate = lookupCausalEventById(state, cid);
    if (matchesCriteria(candidate)) return candidate;
  }

  // Non-omniscient callers (e.g., distant autonomous NPCs) must never fall back to global unreceived events
  if (criteria.strictCandidateIdsOnly) return null;

  // Otherwise search recent active causal events in reverse-chronological order
  for (const ev of (lr.causalEvents || [])) {
    if (matchesCriteria(ev)) return ev;
  }
  return null;
}

function resolveCauseEventId(state, candidateEventIds = [], criteria = {}) {
  const match = findEligibleCausalParent(state, {
    ...criteria,
    candidateIds: candidateEventIds
  });
  return match ? match.id : null;
}

function hasCausalAncestorCycle(state, startParentId, newEventId) {
  if (!startParentId) return false;
  const visited = new Set([newEventId]);
  let cursor = startParentId;
  let depth = 0;
  while (cursor && depth++ < 256) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    const ev = lookupCausalEventById(state, cursor);
    cursor = ev?.causeEventId || null;
  }
  return depth >= 256;
}

function collectCausalAncestors(state, startParentId, maxDepth = 32) {
  const ancestors = [];
  const visited = new Set();
  let cursor = startParentId;
  let depth = 0;
  while (cursor && depth++ < maxDepth) {
    if (visited.has(cursor)) break;
    visited.add(cursor);
    const ev = lookupCausalEventById(state, cursor);
    if (!ev) break;
    ancestors.push(ev.id);
    cursor = ev.causeEventId || null;
  }
  return ancestors;
}

export function appendCausalEvent(state, graph, ev) {
  const lr = state.livingRealm;
  const day = (state.meta?.totalDaysElapsed || 0) + 1;
  const currentTick = lr.tickCounter || 0;
  const key = ev.cooldownKey || `${ev.type}_${ev.primaryEntityId || 'realm'}`;
  if (isEventOnCooldown(state, key)) return null;

  if (!lr.archivedCausalEventIndex || typeof lr.archivedCausalEventIndex !== 'object') {
    lr.archivedCausalEventIndex = {};
  }

  const nextSeq = (lr.eventSequence || 1) + 1;
  const id = `ev_d${day}_${nextSeq}_${ev.type.toLowerCase()}`;
  if (lr.causalEvents.some(existing => existing.id === id) || lr.archivedCausalEventIndex[id]) return null;
  lr.eventSequence = nextSeq;

  const parentEv = ev.causeEventId ? lookupCausalEventById(state, ev.causeEventId) : null;
  const parentChronological = Boolean(
    parentEv
    && parentEv.id !== id
    && (parentEv.day || 1) <= day
    && ((parentEv.day || 1) < day || (parentEv.tick ?? 0) <= currentTick)
    && !hasCausalAncestorCycle(state, parentEv.id, id)
  );
  const resolvedCauseId = parentChronological ? parentEv.id : null;
  const ancestorChain = resolvedCauseId ? collectCausalAncestors(state, resolvedCauseId, 6) : [];
  const ancestorSet = new Set(ancestorChain);
  const rawRoots = Array.isArray(ev.rootCauses) && ev.rootCauses.length
    ? ev.rootCauses.filter(cid => {
        if (!cid || cid === id) return false;
        if (resolvedCauseId && ancestorSet.size > 0 && !ancestorSet.has(cid)) {
          // Allow only verified existing chronological events when explicitly provided alongside no conflicting ancestor
          const rootEv = lookupCausalEventById(state, cid);
          return Boolean(
            rootEv
            && (rootEv.day || 1) <= day
            && ((rootEv.day || 1) < day || (rootEv.tick ?? 0) <= currentTick)
            && !hasCausalAncestorCycle(state, rootEv.id, id)
          );
        }
        const rootEv = lookupCausalEventById(state, cid);
        return Boolean(
          rootEv
          && (rootEv.day || 1) <= day
          && ((rootEv.day || 1) < day || (rootEv.tick ?? 0) <= currentTick)
          && !hasCausalAncestorCycle(state, rootEv.id, id)
        );
      })
    : ancestorChain.slice(0, 3);
  const dedupRoots = [...new Set(rawRoots)];

  const inferredDomains = Array.isArray(ev.affectedDomains) && ev.affectedDomains.length
    ? [...ev.affectedDomains]
    : (() => {
        const t = String(ev.type || '').toUpperCase();
        const doms = [];
        if (/TRADE|GRAIN|HARVEST|TAX|EMBARGO|SCARCITY|ECONOM/.test(t)) doms.push('economy');
        if (/SIEGE|BATTLE|GARRISON|DEPOT|CORRIDOR|LOGISTICS|MILITARY|COMMANDER/.test(t)) doms.push('military');
        if (/PACT|PERMIT|POLIT|LEGIT|CONSPIR|ELECTOR|RIVALRY|COALITION|SUCCESSION/.test(t)) doms.push('politics');
        return doms.length ? doms : ['realm'];
      })();

  const fullEvent = {
    id,
    type: ev.type,
    day,
    tick: currentTick,
    title: ev.title,
    summary: ev.summary,
    originNodeId: ev.originNodeId || 'blackthorne_keep',
    causeEventId: resolvedCauseId,
    attributionStatus: ev.attributionStatus || (resolvedCauseId ? 'verified_parent' : 'root_event'),
    rootCauses: dedupRoots,
    consequenceIds: [],
    affectedDomains: inferredDomains,
    provenance: ev.provenance || ev.source || 'living_realm_simulation',
    confidence: Number.isFinite(ev.confidence) ? clamp(ev.confidence, 0.1, 1.0) : 0.9,
    affectedEntities: Array.isArray(ev.affectedEntities) ? [...ev.affectedEntities] : [],
    stateMutations: Array.isArray(ev.stateMutations) ? [...ev.stateMutations] : [],
    cooldownKey: key
  };

  if (parentChronological && parentEv) {
    if (!Array.isArray(parentEv.consequenceIds)) parentEv.consequenceIds = [];
    if (!parentEv.consequenceIds.includes(id)) {
      parentEv.consequenceIds.push(id);
    }
  }

  lr.causalEvents.unshift(fullEvent);
  while (lr.causalEvents.length > 120) {
    const pruned = lr.causalEvents.pop();
    if (pruned && pruned.id) {
      lr.archivedCausalEventIndex[pruned.id] = {
        id: pruned.id,
        type: pruned.type,
        day: pruned.day,
        tick: pruned.tick,
        title: pruned.title,
        originNodeId: pruned.originNodeId || null,
        affectedEntities: Array.isArray(pruned.affectedEntities) ? [...pruned.affectedEntities] : [],
        affectedDomains: Array.isArray(pruned.affectedDomains) ? [...pruned.affectedDomains] : [],
        causeEventId: pruned.causeEventId || null,
        rootCauses: Array.isArray(pruned.rootCauses) ? [...pruned.rootCauses] : [],
        consequenceIds: Array.isArray(pruned.consequenceIds) ? [...pruned.consequenceIds] : []
      };
    }
  }
  const archKeys = Object.keys(lr.archivedCausalEventIndex);
  if (archKeys.length > 420) {
    // Protect every direct reference from active events before following older
    // ancestry. The former single 360-node walk could stop before processing
    // later direct rootCauses, while an unbounded transitive walk could grow
    // across the entire five-year event history. Keep direct references first,
    // then retain only enough ancestors to reach a bounded protection target.
    const protectedIds = new Set();
    const stack = [];
    for (const activeEv of lr.causalEvents) {
      if (activeEv?.causeEventId) {
        protectedIds.add(activeEv.causeEventId);
        stack.push(activeEv.causeEventId);
      }
      if (Array.isArray(activeEv?.rootCauses)) {
        for (const rc of activeEv.rootCauses) {
          if (!rc) continue;
          protectedIds.add(rc);
          stack.push(rc);
        }
      }
    }
    const protectionLimit = Math.max(360, protectedIds.size);
    const visited = new Set();
    while (stack.length > 0 && protectedIds.size < protectionLimit) {
      const refId = stack.pop();
      if (!refId || visited.has(refId)) continue;
      visited.add(refId);
      const arch = lr.archivedCausalEventIndex[refId];
      if (arch) {
        const ancestors = [arch.causeEventId, ...(Array.isArray(arch.rootCauses) ? arch.rootCauses : [])];
        for (const ancestorId of ancestors) {
          if (!ancestorId || visited.has(ancestorId)) continue;
          protectedIds.add(ancestorId);
          stack.push(ancestorId);
          if (protectedIds.size >= protectionLimit) break;
        }
      }
    }
    const evictable = archKeys
      .filter(k => !protectedIds.has(k))
      .sort((a, b) => {
        const ea = lr.archivedCausalEventIndex[a];
        const eb = lr.archivedCausalEventIndex[b];
        return ((ea?.day || 0) - (eb?.day || 0)) || ((ea?.tick || 0) - (eb?.tick || 0));
      });
    const protectedArchivedCount = [...protectedIds].reduce(
      (count, id) => count + (lr.archivedCausalEventIndex[id] ? 1 : 0),
      0
    );
    const targetArchiveCount = Math.max(360, protectedArchivedCount);
    let excess = archKeys.length - targetArchiveCount;
    for (let i = 0; i < evictable.length && excess > 0; i++, excess--) {
      delete lr.archivedCausalEventIndex[evictable[i]];
    }
  }
  lr.eventCooldowns[key] = day + (ev.cooldownDays || 10);

  // Propagate to NPC epistemic knowledge over ProvinceGraph
  queueEpistemicEvent(state, graph, {
    eventId: id,
    summary: `${fullEvent.title}: ${fullEvent.summary}`,
    originNodeId: ev.originNodeId || 'blackthorne_keep',
    source: ev.source || 'Campaign Courier',
    kind: ev.epistemicKind || 'fact',
    confidence: ev.confidence ?? 0.9,
    tags: [ev.type.toLowerCase(), ...(ev.tags || [])]
  });

  // Record salient episodic memory for directly affected NPCs
  for (const npcId of (ev.notifyNpcs || [])) {
    writeNpcEpisodicMemory(state, npcId, {
      day,
      tick: lr.tickCounter || 0,
      kind: ev.type,
      actorIds: ev.affectedEntities || ['eldar_garamov'],
      summary: `${fullEvent.title}: ${fullEvent.summary}`,
      emotionalImpact: ev.emotionalImpact ?? 0,
      salience: ev.salience ?? 0.78,
      tags: [ev.type.toLowerCase()],
      sourceEventId: id
    });
  }

  return fullEvent;
}

// ---------------------------------------------------------------------------
// EXPLICIT 7-PASS DETERMINISTIC SIMULATION PIPELINE
// ---------------------------------------------------------------------------

/**
 * Pass 1: Season & Environment Pass
 */
export function applySeasonEnvironmentPass(state) {
  const lr = state.livingRealm;
  const w = state.weather || {};
  const season = w.season || 'Late Autumn';
  const isWinter = Boolean(w.isWinter);
  const snow = Number(w.northSnowFront ?? 0.42);

  const harvestYieldMult = season === 'High Summer' ? 1.18 : season === 'Late Autumn' ? 0.96 : isWinter ? 0.62 : 0.85;
  const baseRoadAttritionMult = isWinter ? round1(1.35 + snow * 0.45) : round1(1.0 + snow * 0.15);
  const baseCampaignSupplyCostMult = isWinter ? round1(1.30 + snow * 0.35) : 1.0;
  const blackfrostSeverity = clamp(Number(state.blackfrost?.overallSeverity || 0),0,100);
  const blackfrostRoads = Object.values(state.blackfrost?.roads || {});
  const blackfrostClosedRoads = blackfrostRoads.filter(road => road.status === 'closed' || road.status === 'seasonal_closed').length;
  const blackfrostRestrictedRoads = blackfrostRoads.filter(road => ['ice_restricted','convoy_only','pack_only','seasonal'].includes(road.status)).length;
  const blackfrostRoadStress = Math.min(1.48,1 + blackfrostSeverity / 100 * 0.22 + blackfrostClosedRoads * 0.018 + blackfrostRestrictedRoads * 0.008);
  const blackfrostSupplyStress = Math.min(1.36,1 + blackfrostSeverity / 100 * 0.16 + blackfrostClosedRoads * 0.014 + blackfrostRestrictedRoads * 0.006);
  const roadAttritionMult = round1(baseRoadAttritionMult * blackfrostRoadStress);
  const campaignSupplyCostMult = round1(baseCampaignSupplyCostMult * blackfrostSupplyStress);

  lr.seasonModifiers = {
    season,
    harvestYieldMult: round1(harvestYieldMult),
    roadAttritionMult,
    campaignSupplyCostMult,
    blackfrostSeverity,
    blackfrostClosedRoads,
    blackfrostRestrictedRoads
  };
  return lr.seasonModifiers;
}

/**
 * Record physical bridge or roadway damage on a strategic corridor node.
 * Propagates causally into trade throughput, caravan transport capacity, depot replenishment, and Chronicle.
 */
export function recordCorridorDamage(state, graph, nodeId, severityPct = 45, reason = 'Damaged bridge & roadway') {
  const lr = state?.livingRealm;
  if (!lr || !nodeId) return null;
  if (!lr.corridorDamage || typeof lr.corridorDamage !== 'object') {
    lr.corridorDamage = {};
  }
  const day = (state.meta?.totalDaysElapsed || 0) + 1;
  const severity = clamp(Math.round(Number(severityPct) || 40), 10, 100);
  lr.corridorDamage[nodeId] = {
    nodeId,
    severity,
    reason: String(reason || 'Damaged bridge & roadway').slice(0, 110),
    day,
    repairPerDay: 2
  };
  const affectedRoutes = (lr.tradeRoutes || []).filter(r => r.nodes.includes(nodeId)).map(r => r.id);
  const ev = appendCausalEvent(state, graph, {
    type: 'CORRIDOR_INFRASTRUCTURE_DAMAGED',
    title: `Corridor Infrastructure Damaged at ${lr.settlementStates?.[nodeId]?.name || nodeId}`,
    summary: `${reason} reduced transport capacity through ${nodeId} (${severity}% damage), threatening caravans and depot resupply.`,
    affectedEntities: [nodeId, ...affectedRoutes],
    affectedDomains: ['military', 'economy'],
    provenance: 'corridor_infrastructure',
    stateMutations: [`corridorDamage.${nodeId}.severity=${severity}`],
    cooldownKey: `corridor_dmg_${nodeId}`,
    cooldownDays: 7,
    originNodeId: nodeId,
    notifyNpcs: ['aliya_jamiyeva', 'cedric_ravenshield', 'elsbeth_goldmere'],
    emotionalImpact: -0.35,
    salience: 0.78
  });
  return { damage: lr.corridorDamage[nodeId], event: ev };
}

/**
 * Pass 2: Production, Trade Routes & Scarcity Economy Pass
 */
export function runProductionEconomyPass(state, graph, options = {}) {
  const lr = state.livingRealm;
  const eco = state.economy;
  const activeSieges = state.logistics?.activeSieges || {};
  const parties = state.parties || [];
  const permits = state.politics?.domainPermits || [];
  const winterPenalty = state.weather?.isWinter ? 0.12 : 0;
  const priceAndFlowSyncOnly = Boolean(options.priceAndFlowSyncOnly);

  // Normalize all party locations once so currentNodeId and locationId stay unified
  const resolvedParties = parties.map(pt => ({
    party: pt,
    loc: resolvePartyLocation(pt)
  }));
  const playerLoc = resolvePartyLocation(state.logistics?.playerParty);

  // Build sets of active embargoes/wars AND active trade/non-aggression treaties (pending proposals grant zero treaty effects!)
  const warOrRivalryPairs = new Set();
  const activeTreatyPairs = new Set();
  for (const p of lr.diplomaticPacts) {
    if (p.status !== 'active' || !Array.isArray(p.parties) || p.parties.length < 2) continue;
    if (p.type === 'war' || p.type === 'trade_embargo') {
      warOrRivalryPairs.add(`${p.parties[0]}::${p.parties[1]}`);
      warOrRivalryPairs.add(`${p.parties[1]}::${p.parties[0]}`);
    } else if (p.type === 'non_aggression' || p.type === 'trade_treaty' || p.type === 'convoy_charter') {
      activeTreatyPairs.add(`${p.parties[0]}::${p.parties[1]}`);
      activeTreatyPairs.add(`${p.parties[1]}::${p.parties[0]}`);
    }
  }

  let disruptedCount = 0;
  let domainTradeRatioSum = 0;
  let domainRouteCount = 0;

  for (const route of lr.tradeRoutes) {
    let flow = 1.0 - winterPenalty;
    let reason = winterPenalty > 0 ? 'Winter snowdrift slowing wagon relays' : null;
    const countedHostilePartyIds = new Set();

    // 1. Inspect each node on this real ProvinceGraph corridor (sieges, unrest, bridge/road damage, hostiles)
    const corridorDmgMap = lr.corridorDamage || {};
    for (const nodeId of route.nodes) {
      if (activeSieges[nodeId] && activeSieges[nodeId].active !== false) {
        flow -= 0.55;
        reason = `Active siege at ${activeSieges[nodeId].settlementName || nodeId}`;
      }
      const dmg = corridorDmgMap[nodeId];
      if (dmg && dmg.severity > 0) {
        const dmgPenalty = round1((dmg.severity / 100) * 0.45);
        flow -= dmgPenalty;
        if (!reason) reason = `${dmg.reason || 'Damaged bridge'} at ${nodeId} (${Math.round(dmg.severity)}% damage)`;
      }
      const st = lr.settlementStates[nodeId];
      if (st && st.unrest >= 55) {
        flow -= 0.22;
        if (!reason) reason = `Civil unrest at ${st.name} (${Math.round(st.unrest)}%)`;
      }

      const nodeOwner = st?.ownerPolityId || 'garamov_domain';
      const isDomainNode = nodeOwner === 'garamov_domain';
      const hasFriendlyEscort = (playerLoc.nodeId === nodeId) || resolvedParties.some(({ party, loc }) =>
        loc.nodeId === nodeId &&
        party.archetype === 'patrol' &&
        (party.polityId === nodeOwner || party.polityId === 'garamov_domain')
      );

      // Raiders or genuinely hostile armies at this node disrupt caravans (peaceful foreign armies do not!)
      for (const { party, loc } of resolvedParties) {
        if (loc.nodeId !== nodeId || countedHostilePartyIds.has(party.id)) continue;
        if (isPartyHostileToPolity(state, party, nodeOwner, { isDomainNode, includeEmbargo: false })) {
          countedHostilePartyIds.add(party.id);
          const penalty = hasFriendlyEscort ? 0.14 : 0.28;
          flow -= penalty;
          if (!reason) {
            reason = hasFriendlyEscort
              ? `Hostile force (${party.name}) near ${nodeId} (partially checked by patrol escorts)`
              : `Hostile force (${party.name}) harassing ${nodeId}`;
          }
        }
      }
    }

    // 2. Inspect road segments between consecutive corridor nodes for hostile parties in transit
    for (let i = 0; i < route.nodes.length - 1; i++) {
      const u = route.nodes[i];
      const v = route.nodes[i + 1];
      const segOwner = lr.settlementStates[u]?.ownerPolityId || lr.settlementStates[v]?.ownerPolityId || 'garamov_domain';
      const isDomainSeg = segOwner === 'garamov_domain' || lr.settlementStates[v]?.ownerPolityId === 'garamov_domain';
      const hasSegmentPatrol = resolvedParties.some(({ party, loc }) =>
        party.archetype === 'patrol' &&
        (party.polityId === segOwner || party.polityId === 'garamov_domain') &&
        ((loc.nodeId === u || loc.nodeId === v) || (loc.inTransit && ((loc.fromNodeId === u && loc.toNodeId === v) || (loc.fromNodeId === v && loc.toNodeId === u))))
      );

      for (const { party, loc } of resolvedParties) {
        if (!loc.inTransit || countedHostilePartyIds.has(party.id)) continue;
        const onSegment = (loc.fromNodeId === u && loc.toNodeId === v) || (loc.fromNodeId === v && loc.toNodeId === u);
        if (!onSegment) continue;
        if (isPartyHostileToPolity(state, party, segOwner, { isDomainNode: isDomainSeg, includeEmbargo: false })) {
          countedHostilePartyIds.add(party.id);
          const penalty = hasSegmentPatrol ? 0.12 : 0.24;
          flow -= penalty;
          if (!reason) {
            reason = `Hostile column (${party.name}) operating on the ${u}–${v} road segment`;
          }
        }
      }
    }

    // 3. Check explicit trade embargoes or wars vs signed active treaties between endpoint polities
    const startSt = lr.settlementStates[route.nodes[0]];
    const endSt = lr.settlementStates[route.nodes[route.nodes.length - 1]];
    if (startSt && endSt) {
      const pairKey = `${startSt.ownerPolityId}::${endSt.ownerPolityId}`;
      if (warOrRivalryPairs.has(pairKey)) {
        flow -= 0.42;
        reason = `Active war/embargo between ${startSt.ownerPolityId} and ${endSt.ownerPolityId}`;
      } else if (activeTreatyPairs.has(pairKey)) {
        flow += 0.06;
      }
    }

    // 4. Closed frontier check for Garam -> Blackthorne northern exchange
    if (route.id === 'route_rimegard_blackthorne' && !permits.includes('garam')) {
      flow = Math.min(flow, 0.76);
      if (!reason) reason = 'Closed-Frontier inspections at Greybridge/Frostgate';
    }

    // 5. Regional agricultural harvest shock on breadbasket endpoints (Goldmere -> Grain Corridor -> Blackfen/Domain)
    if (route.id === 'route_goldmere_frostgate') {
      const goldmereSt = lr.settlementStates?.goldmere;
      if (goldmereSt) {
        const gmYield = Number(goldmereSt.harvestYieldRatio ?? 1.0);
        if (gmYield < 0.85) {
          const harvestDrag = round1((0.85 - gmYield) * 0.65);
          flow -= harvestDrag;
          if (!reason) reason = `Poor Goldmere harvest (${Math.round(gmYield * 100)}% yield) constraining grain exports`;
        } else if ((goldmereSt.foodBalanceT ?? 400) < 180) {
          flow -= 0.16;
          if (!reason) reason = `Depleted Goldmere grain stores (${goldmereSt.foodBalanceT} t) throttling export wagons`;
        }
      }
    }

    flow = clamp(round1(flow), 0.15, 1.0);
    route.currentFlowRatio = flow;
    route.status = flow <= 0.35 ? 'blockaded' : flow <= 0.62 ? 'disrupted' : flow <= 0.85 ? 'strained' : 'open';
    route.disruptionReason = route.status === 'open' ? null : reason;
    if (!priceAndFlowSyncOnly) {
      route.disruptedDays = (route.status === 'disrupted' || route.status === 'blockaded')
        ? (route.disruptedDays || 0) + 1
        : 0;
    }
    route.pricePressurePct = Math.round((1 - flow) * 48);

    if (route.status === 'disrupted' || route.status === 'blockaded') disruptedCount++;
    if (route.criticalForDomain) {
      domainTradeRatioSum += flow;
      domainRouteCount++;
    }
  }

  // Feed trade flow directly into Economy live trade multiplier & commodity spot prices (single authoritative price driver)
  const domainTradeFlowMult = domainRouteCount > 0 ? round1(domainTradeRatioSum / domainRouteCount) : 1.0;
  eco.tradeFlowMultiplier = domainTradeFlowMult;

  const grainRoute = lr.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  const steelRoute = lr.tradeRoutes.find(r => r.id === 'route_ironvale_valedorn');
  const grainScarcityAdd = (eco.grainStoresT || 0) < 900 ? Math.round((900 - (eco.grainStoresT || 0)) / 180) : 0;
  const goldmereSt = lr.settlementStates?.goldmere;
  const goldmereHarvestSurcharge = goldmereSt && Number(goldmereSt.harvestYieldRatio ?? 1.0) < 0.85
    ? Math.round((0.85 - Number(goldmereSt.harvestYieldRatio)) * 28)
    : 0;
  if (grainRoute) {
    const baseGrain = state.weather?.isWinter ? 23 : 18;
    const pressureAdd = Math.round((1 - grainRoute.currentFlowRatio) * 14) + grainScarcityAdd + goldmereHarvestSurcharge;
    eco.marketHistory.goldmereGrainPrice = clamp(baseGrain + pressureAdd, 12, 54);
    if (eco.prices) eco.prices.grain = eco.marketHistory.goldmereGrainPrice;
  }
  if (steelRoute) {
    const pressureAdd = Math.round((1 - steelRoute.currentFlowRatio) * 28);
    eco.marketHistory.ironvaleSteelPrice = clamp(68 + pressureAdd, 48, 130);
    if (eco.prices) {
      eco.prices.smelted_steel = eco.marketHistory.ironvaleSteelPrice;
    }
  }
  if (eco.prices) {
    const roadPenalty = Math.round((1 - domainTradeFlowMult) * 10);
    eco.prices.timber = clamp(12 + Math.round(roadPenalty * 0.5) + (state.weather?.isWinter ? 2 : 0), 9, 28);
    eco.prices.salt = clamp(24 + roadPenalty, 18, 48);
  }
  const btHarvest = lr.settlementStates?.blackthorne_keep?.harvestYieldRatio;
  if (Number.isFinite(btHarvest)) {
    eco.localHarvestMultiplier = clamp(btHarvest, 0.4, 1.3);
  }

  if (priceAndFlowSyncOnly) {
    return { disruptedCount, domainTradeFlowMult };
  }

  // Gradual autonomous crew repair of unbesieged corridor infrastructure damage
  if (lr.corridorDamage && typeof lr.corridorDamage === 'object') {
    for (const [nid, dmg] of Object.entries(lr.corridorDamage)) {
      if (!dmg || dmg.severity <= 0) {
        delete lr.corridorDamage[nid];
        continue;
      }
      if (!(activeSieges[nid] && activeSieges[nid].active !== false)) {
        dmg.severity = Math.max(0, dmg.severity - (dmg.repairPerDay || 2));
        if (dmg.severity <= 0) delete lr.corridorDamage[nid];
      }
    }
  }

  // Update each settlement's food balance, commercial activity, trade integrity, and scarcity level
  const harvestMult = lr.seasonModifiers.harvestYieldMult || 1.0;
  for (const st of Object.values(lr.settlementStates)) {
    const touchingRoutes = lr.tradeRoutes.filter(r => r.nodes.includes(st.id));
    const avgRouteFlow = touchingRoutes.length
      ? touchingRoutes.reduce((sum, r) => sum + r.currentFlowRatio, 0) / touchingRoutes.length
      : 0.9;
    st.tradeIntegrity = Math.round(avgRouteFlow * 100);
    st.commercialActivity = clamp(Math.round(avgRouteFlow * 100 - (st.unrest >= 45 ? 12 : 0) - (st.underSiege ? 35 : 0)), 10, 100);
    st.underSiege = Boolean(activeSieges[st.id] && activeSieges[st.id].active !== false);
    const localYield = Number.isFinite(st.harvestYieldRatio) ? st.harvestYieldRatio : 1.0;
    const effectiveHarvest = harvestMult * localYield;

    if (st.ownerPolityId === 'garamov_domain') {
      const grainRatio = clamp((eco.grainStoresT || 0) / 1400, 0, 1.4);
      const importPricePressure = eco.marketHistory?.goldmereGrainPrice > 24
        ? Math.round((eco.marketHistory.goldmereGrainPrice - 24) * 0.9)
        : 0;
      const targetScarcity = clamp(Math.round((1 - Math.min(1, grainRatio)) * 70 + (1 - avgRouteFlow) * 32 + importPricePressure + (st.underSiege ? 28 : 0)), 0, 100);
      st.scarcityLevel = clamp(Math.round(st.scarcityLevel * 0.7 + targetScarcity * 0.3), 0, 100);
      st.foodBalanceT = Math.round((eco.grainStoresT || 0) / 3);
    } else {
      const foodDelta = Math.round((effectiveHarvest * avgRouteFlow - 0.88) * 14) - (st.underSiege ? 18 : 0);
      st.foodBalanceT = clamp(st.foodBalanceT + foodDelta, 0, 1600);
      const lowFoodPenalty = st.foodBalanceT < 160 ? Math.round((160 - st.foodBalanceT) * 0.25) : 0;
      const harvestPenalty = localYield < 0.8 ? Math.round((0.8 - localYield) * 45) : 0;
      const targetScarcity = clamp(Math.round((1 - avgRouteFlow) * 55 + lowFoodPenalty + harvestPenalty + (st.underSiege ? 30 : 0)), 0, 100);
      st.scarcityLevel = clamp(Math.round(st.scarcityLevel * 0.72 + targetScarcity * 0.28), 0, 100);
    }
  }

  return { disruptedCount, domainTradeFlowMult };
}

/**
 * Pass 3: Military, Supply Reachability, Manpower & Commander Leverage Pass
 */
export function runMilitaryLogisticsPass(state, graph) {
  const lr = state.livingRealm;
  const pp = state.logistics?.playerParty || {};
  const bb = state.logistics?.blackBanner || {};
  const eco = state.economy;
  const activeSieges = state.logistics?.activeSieges || {};

  const playerLoc = resolvePartyLocation(pp);
  const playerNodeId = playerLoc.nodeId;
  const playerPolityId = state.meta?.playerPolityId || 'garamov_domain';
  const blockedForPlayer = computeHostileBlockedNodesForPolity(state, graph, playerPolityId, playerNodeId);

  // Dynamic multi-source depot supply field (owned + occupied + allied-access depots)
  const dynamicDepots = getDynamicSupplyDepotsForPolity(state, playerPolityId);
  const allFriendlyDepots = dynamicDepots;
  const unbesiegedDomainDepots = [];
  for (const depotId of allFriendlyDepots) {
    if (!(activeSieges[depotId] && activeSieges[depotId].active !== false)) {
      unbesiegedDomainDepots.push(depotId);
    }
  }
  let supplyLineIntact = Boolean(
    playerNodeId &&
    allFriendlyDepots.has(playerNodeId) &&
    !(activeSieges[playerNodeId] && activeSieges[playerNodeId].active !== false)
  );
  let nearestDepotKm = supplyLineIntact ? 0 : Infinity;
  const maxSupplyReachKm = state.weather?.isWinter ? 680 : 980;
  if (!supplyLineIntact && graph && playerNodeId && unbesiegedDomainDepots.length) {
    // Check shortest unblocked distance to any friendly/occupied depot (prevents infinite unpermitted foreign-soil supply)
    for (const depotId of unbesiegedDomainDepots) {
      const dKm = computeDistanceKm(graph, playerNodeId, depotId);
      if (dKm < nearestDepotKm) nearestDepotKm = dKm;
    }
    if (nearestDepotKm <= maxSupplyReachKm) {
      if (typeof graph.computeSupplyReachableSet === 'function') {
        const playerReachable = graph.computeSupplyReachableSet(unbesiegedDomainDepots, {
          polityId: playerPolityId,
          hasDomainPermit: true,
          blockedNodes: blockedForPlayer
        });
        if (playerReachable.has(playerNodeId)) {
          supplyLineIntact = true;
        } else {
          const adj = graph.adj?.get(playerNodeId) || [];
          for (let i = 0; i < adj.length; i++) {
            if (!adj[i].sealed && playerReachable.has(adj[i].target)) {
              supplyLineIntact = true;
              break;
            }
          }
        }
      } else {
        for (const depotId of unbesiegedDomainDepots) {
          const path = graph.findPath(playerNodeId, depotId, {
            polityId: playerPolityId,
            hasDomainPermit: true,
            isWinter: Boolean(state.weather?.isWinter),
            blockedNodes: blockedForPlayer
          });
          if (path && path.path?.length && !path.path.some(nid => nid !== playerNodeId && blockedForPlayer.has(nid))) {
            supplyLineIntact = true;
            break;
          }
        }
      }
    }
  }
  pp.supplyLineIntact = supplyLineIntact;
  pp.nearestDepotKm = Number.isFinite(nearestDepotKm) ? Math.round(nearestDepotKm) : null;
  pp.supplyCutReason = supplyLineIntact
    ? null
    : (nearestDepotKm > maxSupplyReachKm
      ? `Overextended beyond ${maxSupplyReachKm} km supply-train radius (${Math.round(nearestDepotKm)} km from nearest friendly or occupied depot).`
      : 'Supply corridor blocked by hostile territory, active siege, or enemy column.');

  // Evaluate supply reachability for autonomous field armies using per-polity memoized BFS fields
  const politySupplyFieldCache = new Map();
  for (const pt of (state.parties || [])) {
    if (!pt || pt.archetype !== 'army') continue;
    const ptLoc = resolvePartyLocation(pt);
    const homeNode = pt.homeNodeId || pt.startNodeId || ptLoc.nodeId;
    if (!graph || !ptLoc.nodeId || !homeNode) {
      pt.supplyLineIntact = true;
      continue;
    }
    if (ptLoc.nodeId === homeNode) {
      pt.supplyLineIntact = !(activeSieges[homeNode] && activeSieges[homeNode].active !== false);
      continue;
    }
    const fieldKey = `${pt.polityId || 'indep'}::${homeNode}`;
    let field = politySupplyFieldCache.get(fieldKey);
    if (!field) {
      const blockedForArmy = computeHostileBlockedNodesForPolity(state, graph, pt.polityId, null);
      const hasPermit = pt.polityId === 'garamov_domain' || (state.politics?.domainPermits || []).includes(pt.polityId);
      const homeActive = !(activeSieges[homeNode] && activeSieges[homeNode].active !== false);
      field = (homeActive && typeof graph.computeSupplyReachableSet === 'function')
        ? graph.computeSupplyReachableSet([homeNode], {
            polityId: pt.polityId,
            hasDomainPermit: hasPermit,
            blockedNodes: blockedForArmy
          })
        : new Set();
      politySupplyFieldCache.set(fieldKey, field);
    }
    if (field.has(ptLoc.nodeId)) {
      pt.supplyLineIntact = true;
    } else {
      let adjLinked = false;
      const adj = graph.adj?.get(ptLoc.nodeId) || [];
      for (let i = 0; i < adj.length; i++) {
        if (!adj[i].sealed && field.has(adj[i].target)) {
          adjLinked = true;
          break;
        }
      }
      pt.supplyLineIntact = adjLinked;
    }
  }

  // Apply winter & cut-supply attrition scaled by force size, duration isolated, and season
  const isAtDepot = Boolean(playerNodeId && allFriendlyDepots.has(playerNodeId));
  const mobilized = Number(bb.mobilizedStrength || 200);
  const forceScale = mobilized >= 700 ? 1.5 : mobilized >= 400 ? 1.2 : 1.0;
  const winterMult = state.weather?.isWinter ? 1.45 : 1.0;
  if (!supplyLineIntact) {
    pp.daysIsolated = (pp.daysIsolated || 0) + 1;
    const extraRationDrain = round1((mobilized / 200) * 1.15 * winterMult);
    if (pp.rationsDays !== undefined) {
      pp.rationsDays = Math.max(0, round1(pp.rationsDays - extraRationDrain));
    }
    if (pp.daysIsolated >= 3 || (pp.continuousFieldDays || 0) > 5) {
      const moraleLoss = Math.max(1, Math.round(forceScale * winterMult * (pp.daysIsolated >= 8 ? 2 : 1)));
      bb.morale = clamp((bb.morale ?? 90) - moraleLoss, 15, 100);
      bb.operationalFatigue = clamp((bb.operationalFatigue || 0) + Math.round(3 * forceScale * winterMult), 0, 100);
      const domainPol = lr.polityPolitics.garamov_domain;
      if (domainPol) domainPol.warExhaustion = clamp(domainPol.warExhaustion + (pp.daysIsolated >= 6 ? 2 : 1), 0, 100);
    }
  } else {
    pp.daysIsolated = 0;
    if (isAtDepot && (bb.operationalFatigue || 0) > 0) {
      bb.operationalFatigue = clamp(bb.operationalFatigue - 6, 0, 100);
    }
  }

  // Regional manpower draw from mobilized reservists & Black Banner active strength
  const reservists = Number(state.logistics?.domainForces?.reservistsCalled || 0);
  const bt = lr.settlementStates.blackthorne_keep;
  if (bt) {
    bt.manpowerPool = clamp(Math.round(1900 - reservists * 0.65 - (bb.permanentDeaths || 0) * 2), 200, 2200);
  }

  // Treasury solvency & military upkeep pressure for Garamov Domain
  const domainPol = lr.polityPolitics.garamov_domain;
  if (domainPol) {
    const reserveScore = clamp(Math.round(((eco.treasurySM || 0) / 42000) * 100), 5, 100);
    const netRatio = (eco.annualReceiptsSM || 137000) >= (eco.annualSpendingSM || 132000) ? 10 : -12;
    domainPol.treasurySolvency = clamp(Math.round(reserveScore * 0.8 + (70 + netRatio) * 0.2), 0, 100);

    // Commander political leverage tracks mobilization + victories + prestige
    const wins = state.meta?.battlesWon || 0;
    const cedricLev = clamp(Math.round(42 + (bb.mobilizedStrength || 200) / 36 + wins * 8 + (bb.morale > 85 ? 4 : -4)), 15, 100);
    domainPol.commanderLeverage.cedric_ravenshield = cedricLev;
    if (lr.npcAgents.cedric_ravenshield) {
      lr.npcAgents.cedric_ravenshield.leverageScore = cedricLev;
    }
  }

  // Corridor damage on supply bridges delays supply caravans & reduces depot replenishment
  const supplyNodes = ['greybridge_cross', 'blackfen', 'frostgate', 'blackthorne_keep', 'goldmere'];
  let maxBridgeDmg = 0;
  let damagedSupplyNode = null;
  for (const nid of supplyNodes) {
    const dmg = lr.corridorDamage?.[nid];
    if (dmg && dmg.severity > maxBridgeDmg) {
      maxBridgeDmg = dmg.severity;
      damagedSupplyNode = nid;
    }
  }
  const caravanDelayPct = Math.round(maxBridgeDmg * 0.75);
  if (state.logistics) {
    state.logistics.supplyCaravanDelayPct = caravanDelayPct;
    state.logistics.damagedSupplyNodeId = damagedSupplyNode;
  }
  if (caravanDelayPct >= 25) {
    // Damaged supply bridge throttles depot replenishment & increases readiness strain on forward garrisons
    const depots = state.logistics?.depots;
    if (depots && typeof depots === 'object') {
      for (const dep of Object.values(depots)) {
        if (dep && Number.isFinite(dep.grainT) && dep.grainT > 5) {
          dep.grainT = Math.max(0, round1(dep.grainT - Math.round(caravanDelayPct / 20)));
        }
      }
    }
    if (!isAtDepot) {
      bb.operationalFatigue = clamp((bb.operationalFatigue || 0) + Math.max(1, Math.round(caravanDelayPct / 25)), 0, 100);
    }
  }

  // Update garrison readiness across settlements based on scarcity, siege state & supply corridor damage
  for (const st of Object.values(lr.settlementStates)) {
    const bridgePenalty = lr.corridorDamage?.[st.id]?.severity >= 35 ? 2 : 0;
    const drain = (st.scarcityLevel >= 45 ? 2 : 0) + (st.underSiege ? 4 : 0) + (st.unrest >= 60 ? 2 : 0) + bridgePenalty;
    const recover = drain === 0 ? 1 : 0;
    st.garrisonReadiness = clamp(st.garrisonReadiness - drain + recover, 20, 100);
  }

  return { supplyLineIntact, supplyCaravanDelayPct: caravanDelayPct };
}

/**
 * Pass 4: Politics, Stability, Legitimacy & Conspiracy Pressure Pass
 */
export function runPoliticsStabilityPass(state) {
  const lr = state.livingRealm;
  const eco = state.economy;
  const taxRate = Number(eco.taxRatePct || 10);
  const taxStrain = Math.max(0, (taxRate - 10) * 5);
  let highUnrestCount = 0;

  // 1. Settlement unrest derived from scarcity, tax strain, and war exhaustion
  for (const st of Object.values(lr.settlementStates)) {
    const pol = lr.polityPolitics[st.ownerPolityId];
    const polTax = st.ownerPolityId === 'garamov_domain' ? taxStrain : 4;
    const warExh = pol ? pol.warExhaustion * 0.35 : 5;
    const targetUnrest = clamp(Math.round(st.scarcityLevel * 0.65 + polTax + warExh + (st.underSiege ? 16 : 0)), 0, 100);
    st.unrest = clamp(Math.round(st.unrest * 0.78 + targetUnrest * 0.22), 0, 100);
    if (st.unrest >= 50) highUnrestCount++;
  }

  // 2. Polity legitimacy, vassal loyalty, and conspiracy pressure
  for (const pol of Object.values(lr.polityPolitics)) {
    const owned = Object.values(lr.settlementStates).filter(s => s.ownerPolityId === pol.polityId);
    const avgUnrest = owned.length ? owned.reduce((sum, s) => sum + s.unrest, 0) / owned.length : 15;
    const avgScarcity = owned.length ? owned.reduce((sum, s) => sum + s.scarcityLevel, 0) / owned.length : 15;

    if (pol.polityId === 'garamov_domain') {
      const m = state.morality || {};
      const wins = state.meta?.battlesWon || 0;
      const losses = state.meta?.battlesLost || 0;
      const moralAnchor = 68 + Math.round(((m.honour || 0) + (m.legality || 0)) * 0.14);
      const targetLeg = clamp(Math.round(moralAnchor + wins * 5 - losses * 12 - avgUnrest * 0.4 - pol.warExhaustion * 0.25), 10, 100);
      pol.legitimacy = clamp(Math.round(pol.legitimacy * 0.8 + targetLeg * 0.2), 10, 100);

      // Derive vassal/household loyalty from directed edges toward Eldar
      const houseEdges = ['aliya_jamiyeva', 'cedric_ravenshield', 'serella_garamov', 'cassian_garamov', 'odran_voss']
        .map(id => getDirectedRelationship(state, id, 'eldar_garamov'))
        .filter(Boolean);
      const avgLoy = houseEdges.length ? houseEdges.reduce((s, e) => s + e.loyalty, 0) / houseEdges.length : 80;
      pol.vassalLoyaltyAvg = clamp(Math.round(avgLoy - avgScarcity * 0.12), 10, 100);

      const cassianEdge = getDirectedRelationship(state, 'cassian_garamov', 'eldar_garamov');
      const cassianFactor = cassianEdge ? Math.max(0, 65 - cassianEdge.loyalty) * 0.5 : 10;
      const targetConsp = clamp(Math.round(cassianFactor + avgUnrest * 0.35 + (100 - pol.legitimacy) * 0.35), 5, 100);
      pol.conspiracyPressure = clamp(Math.round(pol.conspiracyPressure * 0.82 + targetConsp * 0.18), 5, 100);
    } else {
      const targetLeg = clamp(Math.round(pol.legitimacy - (avgUnrest > 35 ? 1 : 0) + (avgUnrest < 18 && pol.warExhaustion < 15 ? 0.5 : 0)), 15, 98);
      pol.legitimacy = clamp(Math.round(targetLeg), 15, 98);
      pol.vassalLoyaltyAvg = clamp(Math.round(pol.legitimacy * 0.72 + (100 - avgUnrest) * 0.28), 15, 98);
      pol.conspiracyPressure = clamp(Math.round((100 - pol.legitimacy) * 0.55 + avgUnrest * 0.35), 5, 98);
    }

    pol.successionRisk = pol.conspiracyPressure >= 65 || pol.legitimacy <= 38
      ? 'critical'
      : pol.conspiracyPressure >= 40 || pol.legitimacy <= 58
        ? 'elevated'
        : 'low';
  }

  // 3. Class-specific POP strata pressure derived from actual food scarcity, trade flow, tax strain, and war exhaustion
  const btState = lr.settlementStates.blackthorne_keep;
  const btUnrest = btState?.unrest ?? 8;
  const btScarcity = btState?.scarcityLevel ?? 8;
  const grainPrice = eco.marketHistory?.goldmereGrainPrice ?? 18;
  const tradeFlow = Number(eco.tradeFlowMultiplier ?? 1.0);
  const domainPolForPops = lr.polityPolitics.garamov_domain;
  const warExhDomain = domainPolForPops?.warExhaustion ?? 6;
  const solvencyDomain = domainPolForPops?.treasurySolvency ?? 86;

  if (Array.isArray(eco.pops)) {
    for (const pop of eco.pops) {
      const stratumKey = `${pop.id || ''} ${pop.name || ''} ${pop.role || ''}`.toLowerCase();
      let delta = 0;
      if (/merchant|trader|artisan|smith|guild|craft|burgher|mint/.test(stratumKey)) {
        // Commercial & craft strata respond to trade flow, tariffs/taxes, and unrest
        if (tradeFlow < 0.72) delta -= 2;
        else if (tradeFlow < 0.85) delta -= 1;
        if (taxRate >= 15) delta -= 1;
        if (tradeFlow >= 0.92 && taxRate <= 11 && pop.satisfaction < 84) delta += 1;
      } else if (/banner|retainer|guard|watch|soldier|knight|garrison|noble|steward/.test(stratumKey)) {
        // Martial & administrative strata respond to war exhaustion, solvency, and legitimacy
        if (warExhDomain >= 35 || solvencyDomain < 45) delta -= 2;
        else if (btUnrest >= 40) delta -= 1;
        if (warExhDomain < 18 && solvencyDomain >= 65 && pop.satisfaction < 85) delta += 1;
      } else {
        // Agrarian, mining, forestry, and commoner strata respond to grain scarcity, food prices, and tax burden
        if (btScarcity >= 35 || grainPrice >= 28 || (eco.famineDays || 0) > 0) delta -= 2;
        else if (btUnrest >= 35 || taxRate >= 15) delta -= 1;
        else if (btUnrest <= 15 && btScarcity <= 20 && taxRate <= 12 && pop.satisfaction < 82) delta += 1;
      }
      if (delta !== 0) {
        pop.satisfaction = clamp(pop.satisfaction + delta, 20, 98);
      }
    }
  }

  // 4. Couple Elector sympathy to real trade corridors, economic contracts, honour, and diplomatic integrity
  // Note: Passive drift warms sympathy up to 68 but NEVER auto-flips formal endorsement (leaning = 'eldar_garamov').
  // Formal endorsement requires explicit political commitment (COURT_ELECTOR / compact / dilemma) plus legitimacy >= 70.
  const domainPol = lr.polityPolitics.garamov_domain;
  const grainRoute = lr.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  const steelRoute = lr.tradeRoutes.find(r => r.id === 'route_ironvale_valedorn');
  const recentDomainBreach = (lr.diplomaticPacts || []).some(
    p => p.status === 'breached' && p.breachedBy === 'garamov_domain' && ((state.meta?.totalDaysElapsed || 0) + 1 - (p.breachedDay || 0)) <= 30
  );
  if (Array.isArray(state.politics?.electors) && domainPol) {
    const elsbeth = state.politics.electors.find(e => e.characterId === 'elsbeth_goldmere');
    if (elsbeth && grainRoute) {
      if (grainRoute.status === 'disrupted' || grainRoute.status === 'blockaded') {
        elsbeth.eldarSupport = clamp(elsbeth.eldarSupport - 1, 15, 100);
        if (elsbeth.leaning === 'eldar_garamov' && elsbeth.eldarSupport < 58) {
          elsbeth.leaning = 'undecided';
        }
      } else if (domainPol.legitimacy >= 82 && (state.meta?.totalDaysElapsed || 0) % 10 === 0 && elsbeth.eldarSupport < 68) {
        elsbeth.eldarSupport = clamp(elsbeth.eldarSupport + 1, 15, 68);
      }
    }
    const oswin = state.politics.electors.find(e => e.characterId === 'oswin_ironholt');
    if (oswin && steelRoute) {
      if (steelRoute.status === 'disrupted' || steelRoute.status === 'blockaded') {
        oswin.eldarSupport = clamp(oswin.eldarSupport - 1, 15, 100);
      }
    }
    if (recentDomainBreach && (state.meta?.totalDaysElapsed || 0) % 7 === 0) {
      for (const el of state.politics.electors) {
        if (el.id === 'church_first_light' || el.id === 'western_houses') {
          el.eldarSupport = clamp(el.eldarSupport - 1, 15, 100);
          if (el.leaning === 'eldar_garamov' && el.eldarSupport < 58) {
            el.leaning = 'undecided';
          }
        }
      }
    }
  }

  return { highUnrestCount };
}

/**
 * Pass 5: Epistemic Courier Delivery & Autonomous NPC Utility AI Pass
 * Strictly respects each NPC's epistemic boundary (knownFacts, knownRumors, knownSecrets).
 */
export function runAutonomousNpcDecisionPass(state, graph, rng) {
  const lr = state.livingRealm;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;

  // 5a. Deliver physical dispatches & delayed personal consequences whose travel time has elapsed
  let deliveredCount = 0;
  const remaining = [];
  for (const disp of lr.pendingDispatches) {
    if (currentDay >= disp.deliverOnDay) {
      if (deliverEpistemicItem(state, disp.npcId, disp.kind, disp.payload)) {
        deliveredCount++;
      }
    } else {
      remaining.push(disp);
    }
  }
  lr.pendingDispatches = remaining;

  if (Array.isArray(lr.pendingPersonalConsequences) && lr.pendingPersonalConsequences.length > 0) {
    const remainingConsequences = [];
    for (const pcon of lr.pendingPersonalConsequences) {
      if (currentDay >= (pcon.deliverOnDay || 1)) {
        if (deliverPersonalConsequence(state, pcon, currentDay)) {
          deliveredCount++;
        }
      } else {
        remainingConsequences.push(pcon);
      }
    }
    lr.pendingPersonalConsequences = remainingConsequences;
  }

  // 5b. Autonomous Utility-Scored Decisions (evaluated on a deterministic staggered cadence so every NPC acts meaningfully without spam)
  let decisionsMade = 0;
  const emittedEvents = [];
  const agents = Object.values(lr.npcAgents);

  // Pre-index non-Eldar outgoing directed relationships once per pass (avoids O(agents * edges) inner scans)
  const outgoingByFromId = new Map();
  for (const edge of Object.values(lr.directedRelationships || {})) {
    if (!edge || edge.toId === 'eldar_garamov') continue;
    let bucket = outgoingByFromId.get(edge.fromId);
    if (!bucket) {
      bucket = [];
      outgoingByFromId.set(edge.fromId, bucket);
    }
    bucket.push(edge);
  }

  for (let i = 0; i < agents.length; i++) {
    const agent = agents[i];
    // Evaluate each agent every 5 days (staggered by index) so 30-50 tick runs produce crisp emergent decisions
    if ((currentDay + i) % 5 !== 0) continue;
    if (currentDay - (agent.lastActionDay || 0) < 4) continue;

    const ep = getNpcEpistemicView(state, agent.id);
    const knownText = [
      ...ep.knownFacts.map(f => f.summary),
      ...ep.knownRumors.map(r => r.summary),
      ...ep.knownSecrets.map(s => s.summary)
    ].join(' ').toLowerCase();

    const traits = agent.traitVector;
    const pol = lr.polityPolitics[agent.polityId];
    const relToEldar = getDirectedRelationship(state, agent.id, 'eldar_garamov');
    const localSettlement = lr.settlementStates[agent.locationId];

    // Score candidate actions strictly from agent traits, ranked goals, resources, local conditions, active pacts, commitments, and epistemic knowledge
    const candidates = [];
    const ineligibleCandidates = [];
    const goalWeight = (gid) => (agent.goalStack.find(g => g.id === gid)?.weight ?? 30);
    const recentHistory = Array.isArray(agent.actionHistory) ? agent.actionHistory : [];
    const repeatPenalty = (actionType) => {
      const immediateRepeat = agent.lastActionType === actionType ? 14 : 0;
      const recentCount = recentHistory.filter(h => h.actionType === actionType && (currentDay - (h.day || 0)) <= 30).length;
      return immediateRepeat + Math.max(0, recentCount - 1) * 6;
    };
    // Commitment hysteresis: prevent oscillating between hostile & cooperative postures on consecutive decisions
    const postureOscillationPenalty = (actionType) => {
      if (!agent.lastActionType) return 0;
      const hostile = new Set(['TRADE_EMBARGO', 'FOMENT_CONSPIRACY', 'PRESSURE_RIVAL_COURT']);
      const coop = new Set(['PROPOSE_PACT', 'BROKER_COALITION']);
      if ((hostile.has(agent.lastActionType) && coop.has(actionType)) || (coop.has(agent.lastActionType) && hostile.has(actionType))) {
        return 10;
      }
      return 0;
    };
    const traitHonor = traits.honor ?? 50;
    const traitAmbition = traits.ambition ?? 50;
    const traitPragmatism = traits.pragmatism ?? 50;
    const traitParanoia = traits.paranoia ?? 40;
    const traitPiety = traits.piety ?? 50;
    const traitMartial = traits.martial ?? 50;
    const traitDiplomacy = traits.diplomacy ?? 50;
    const traitCruelty = traits.cruelty ?? 30;
    const agentLeverage = agent.leverageScore ?? 0;
    const polSolvency = pol ? (pol.treasurySolvency ?? 60) : 60;
    const polLegitimacy = pol ? (pol.legitimacy ?? 70) : 70;
    const polWarExhaustion = pol ? (pol.warExhaustion ?? 0) : 0;
    const polConspiracy = pol ? (pol.conspiracyPressure ?? 20) : 20;
    const localUnrest = localSettlement ? (localSettlement.unrest ?? 0) : 0;
    const localScarcity = localSettlement ? (localSettlement.scarcityLevel ?? 0) : 0;
    const localReadiness = localSettlement ? (localSettlement.garrisonReadiness ?? 80) : 80;
    const isReligiousAuthority = agent.polityId === 'lumenhold' || traitPiety >= 75;
    const isForeignRuler = agent.polityId !== 'garamov_domain' && POLITIES.some(p => p.id === agent.polityId && p.rulerId === agent.id);
    const ownRealmStrained = Boolean(isForeignRuler && (polLegitimacy < 55 || polWarExhaustion >= 48 || localUnrest >= 32 || localScarcity >= 32));

    const hasActiveTreatyWithDomain = lr.diplomaticPacts.some(
      p => (p.type === 'non_aggression' || p.type === 'trade_treaty' || p.type === 'convoy_charter') &&
        p.status === 'active' &&
        p.parties.includes(agent.polityId) &&
        p.parties.includes('garamov_domain')
    );
    const priorPactRebuffed = lr.diplomaticPacts.some(
      p => (p.proposedBy === agent.id || p.proposedPolityId === agent.polityId) &&
        (p.status === 'rejected' || p.status === 'breached')
    );
    const priorEmbargoSolvencyStrain = Boolean(
      pol && polSolvency < 48 &&
      (agent.lastActionType === 'TRADE_EMBARGO' || recentHistory.some(h => h.actionType === 'TRADE_EMBARGO'))
    );
    const betrayedByDomain = Boolean(
      relToEldar?.betrayalMemory?.count > 0 ||
      (relToEldar?.activeModifiers || []).some(m => m.isBetrayal)
    );
    const honorRestraint = hasActiveTreatyWithDomain && traitHonor >= 68 ? 24 : 0;
    const paranoiaThreatSignal = traitParanoia >= 65 && (knownText.includes('conspiracy') || knownText.includes('betray') || knownText.includes('siege') || knownText.includes('incursion') || knownText.includes('leak'))
      ? 12
      : 0;
    const paranoidCovertPreference = traitParanoia >= 72 && traitAmbition >= 65 ? 8 : 0;

    // Action 1: TRADE_EMBARGO (ambitious rival with known frontier tension or rivalry; blocked if insolvent, on cooldown, or embargo active)
    const embargoCooldownKey = `embargo_${agent.polityId}`;
    const hasExistingEmbargo = lr.diplomaticPacts.some(
      p => p.type === 'trade_embargo' && p.status === 'active' && p.parties.includes(agent.polityId)
    );
    if (
      agent.polityId !== 'garamov_domain' &&
      !hasExistingEmbargo &&
      !isEventOnCooldown(state, embargoCooldownKey) &&
      (!pol || polSolvency >= 28) &&
      relToEldar &&
      ((relToEldar.rivalry ?? 0) >= 52 || (relToEldar.trust ?? 50) <= 44 || betrayedByDomain || priorPactRebuffed)
    ) {
      const knowsTension = knownText.includes('siege') || knownText.includes('defeat') || knownText.includes('permit') || knownText.includes('rivalry') || knownText.includes('disrupt');
      const warStrainPenalty = pol && polWarExhaustion >= 55 ? 10 : 0;
      const pragmaticSolvencyCaution = traitPragmatism >= 70 && pol && polSolvency < 50 ? 12 : 0;
      const embargoStrainPenalty = priorEmbargoSolvencyStrain ? 10 : 0;
      const doctrinePenalty = isReligiousAuthority && !betrayedByDomain ? 14 : 0;
      const ownRealmCaution = ownRealmStrained ? 12 : 0;
      const betrayalPush = betrayedByDomain ? 14 : 0;
      const rebuffPivotPush = priorPactRebuffed ? 8 : 0;
      const score = goalWeight('territorial_expansion') * 0.45 + traitAmbition * 0.35 + (relToEldar.rivalry ?? 0) * 0.45 + (knowsTension ? 16 : 0) + betrayalPush + rebuffPivotPush + paranoiaThreatSignal - traitHonor * 0.22 - honorRestraint - warStrainPenalty - pragmaticSolvencyCaution - embargoStrainPenalty - doctrinePenalty - ownRealmCaution - repeatPenalty('TRADE_EMBARGO') - postureOscillationPenalty('TRADE_EMBARGO');
      candidates.push({
        type: 'TRADE_EMBARGO',
        score,
        cooldownKey: embargoCooldownKey,
        factors: [
          `ambition:${traitAmbition}`,
          `rivalry:${Math.round(relToEldar.rivalry ?? 0)}`,
          knowsTension ? 'epistemic_tension' : 'baseline_posture',
          betrayedByDomain ? 'prior_betrayal' : null,
          priorPactRebuffed ? 'pivoted_after_pact_rebuff' : null,
          priorEmbargoSolvencyStrain ? 'prior_embargo_solvency_strain' : null,
          honorRestraint ? 'honor_restraint' : null,
          doctrinePenalty ? 'ecclesiastical_doctrine_restraint' : null,
          ownRealmCaution ? 'own_realm_priority' : null
        ].filter(Boolean)
      });
    } else {
      const embargoReason = agent.polityId === 'garamov_domain'
        ? 'internal_domain_actor'
        : hasExistingEmbargo
          ? 'active_embargo'
          : isEventOnCooldown(state, embargoCooldownKey)
            ? 'cooldown_active'
            : (pol && polSolvency < 28)
              ? 'insufficient_solvency'
              : 'insufficient_rivalry_or_high_trust';
      ineligibleCandidates.push({ actionType: 'TRADE_EMBARGO', reason: embargoReason });
    }

    // Action 2: PROPOSE_PACT (pragmatic/diplomatic actor proposing a pending treaty — NOT immediately active!)
    const pactCooldownKey = `pact_prop_${agent.id}`;
    const hasActiveOrPendingPact = lr.diplomaticPacts.some(
      p => (p.type === 'non_aggression' || p.type === 'trade_treaty' || p.type === 'convoy_charter') &&
        (p.status === 'active' || p.status === 'pending_response' || p.status === 'proposed') &&
        p.parties.includes(agent.polityId) &&
        p.parties.includes('garamov_domain')
    );
    const economicPressureForPact = Boolean((pol && polSolvency < 55) || localScarcity >= 30);
    const pragmaticMerchantOverride = !betrayedByDomain && traitPragmatism >= 70 && goalWeight('wealth') >= 55 && economicPressureForPact;
    const minPactTrust = betrayedByDomain ? 62 : (pragmaticMerchantOverride ? 38 : 50);
    if (
      agent.polityId !== 'garamov_domain' &&
      !hasActiveOrPendingPact &&
      !isEventOnCooldown(state, pactCooldownKey) &&
      relToEldar &&
      (relToEldar.trust ?? 50) >= minPactTrust
    ) {
      const knowsScarcity = knownText.includes('grain') || knownText.includes('scarcity') || knownText.includes('winter') || knownText.includes('succession') || knownText.includes('harvest');
      const solvencyUrgency = pol && polSolvency < 55 ? 12 : 0;
      const embargoRecoveryBonus = priorEmbargoSolvencyStrain && traitPragmatism >= 60 ? 10 : 0;
      const localScarcityUrgency = localScarcity >= 32 && traitPragmatism >= 65 ? 10 : 0;
      const honorBonus = traitHonor >= 72 ? 8 : 0;
      const doctrineCovenantBonus = isReligiousAuthority && !betrayedByDomain && traitHonor >= 65 ? 8 : 0;
      // Proud martial commanders resist concessions to leaders they do not respect
      const martialPridePenalty = traitMartial >= 75 && traitHonor >= 65 && (relToEldar.respect ?? 50) < 50 ? 16 : 0;
      const rebuffPenalty = priorPactRebuffed ? 14 : 0;
      const score = goalWeight('wealth') * 0.45 + traitDiplomacy * 0.45 + traitPragmatism * 0.34 + (knowsScarcity ? 14 : 0) + solvencyUrgency + embargoRecoveryBonus + localScarcityUrgency + honorBonus + doctrineCovenantBonus - martialPridePenalty - rebuffPenalty - (relToEldar.rivalry ?? 0) * 0.32 - (betrayedByDomain ? 16 : 0) - repeatPenalty('PROPOSE_PACT') - postureOscillationPenalty('PROPOSE_PACT');
      candidates.push({
        type: 'PROPOSE_PACT',
        score,
        cooldownKey: pactCooldownKey,
        factors: [
          `diplomacy:${traitDiplomacy}`,
          `pragmatism:${traitPragmatism}`,
          knowsScarcity ? 'epistemic_scarcity' : 'commercial_interest',
          solvencyUrgency ? 'treasury_need' : null,
          embargoRecoveryBonus ? 'solvency_recovery_pivot' : null,
          priorPactRebuffed ? 'prior_pact_rebuffed' : null,
          pragmaticMerchantOverride && (relToEldar.trust ?? 50) < 50 ? 'pragmatic_trade_override' : null,
          martialPridePenalty ? 'martial_pride_resists_concession' : null,
          doctrineCovenantBonus ? 'ecclesiastical_covenant_preference' : null
        ].filter(Boolean)
      });
    } else {
      const pactReason = agent.polityId === 'garamov_domain'
        ? 'internal_domain_actor'
        : hasActiveOrPendingPact
          ? 'active_treaty_or_pending_pact'
          : isEventOnCooldown(state, pactCooldownKey)
            ? 'cooldown_active'
            : 'trust_threshold_not_met';
      ineligibleCandidates.push({ actionType: 'PROPOSE_PACT', reason: pactReason });
    }

    // Action 3: FOMENT_CONSPIRACY (high ambition/paranoia or usurpation goal when knowing weakness/scarcity)
    const conspCooldownKey = `consp_${agent.id}`;
    if (!isEventOnCooldown(state, conspCooldownKey) && (goalWeight('usurpation') >= 65 || traitAmbition >= 80)) {
      const knowsWeakness = knownText.includes('defeat') || knownText.includes('scarcity') || knownText.includes('unrest') || knownText.includes('veiled') || (pol && polConspiracy >= 35);
      // Loyal advisers with low trust express principled dissent rather than plotting betrayal
      const loyalDissentRestraint = agent.polityId === 'garamov_domain' && relToEldar && (relToEldar.loyalty ?? 50) >= 65 ? 20 : 0;
      const ecclesiasticalRestraint = isReligiousAuthority && traitHonor >= 60 ? 18 : 0;
      const score = goalWeight('usurpation') * 0.55 + traitAmbition * 0.35 + (knowsWeakness ? 20 : 0) + paranoiaThreatSignal + paranoidCovertPreference - traitHonor * 0.45 - honorRestraint - loyalDissentRestraint - ecclesiasticalRestraint - repeatPenalty('FOMENT_CONSPIRACY');
      candidates.push({
        type: 'FOMENT_CONSPIRACY',
        score,
        cooldownKey: conspCooldownKey,
        factors: [
          `ambition:${traitAmbition}`,
          `honor:${traitHonor}`,
          knowsWeakness ? 'epistemic_weakness' : 'court_intrigue',
          paranoidCovertPreference ? 'paranoid_covert_preference' : null,
          loyalDissentRestraint ? 'loyal_dissent_restraint' : null,
          ecclesiasticalRestraint ? 'ecclesiastical_doctrine_restraint' : null
        ].filter(Boolean)
      });
    } else {
      ineligibleCandidates.push({
        actionType: 'FOMENT_CONSPIRACY',
        reason: isEventOnCooldown(state, conspCooldownKey) ? 'cooldown_active' : 'insufficient_ambition_or_usurpation_drive'
      });
    }

    // Action 4: RALLY_GARRISON (loyal marshal/defender or foreign ruler stabilizing strained seat)
    const rallyCooldownKey = `rally_${agent.id}`;
    if (!isEventOnCooldown(state, rallyCooldownKey) && (traitMartial >= 60 || goalWeight('loyalty_duty') >= 75 || ownRealmStrained)) {
      const localThreat = localUnrest >= 22 || localScarcity >= 22 || knownText.includes('siege') || knownText.includes('raider') || knownText.includes('damaged');
      const readinessNeed = localSettlement && localReadiness < 82 ? 12 : 0;
      const ownRealmStabilizeBonus = ownRealmStrained ? 14 : 0;
      const score = goalWeight('loyalty_duty') * 0.48 + traitMartial * 0.4 + (localThreat ? 22 : 4) + readinessNeed + ownRealmStabilizeBonus + Math.round(paranoiaThreatSignal * 0.6) - repeatPenalty('RALLY_GARRISON');
      candidates.push({
        type: 'RALLY_GARRISON',
        score,
        cooldownKey: rallyCooldownKey,
        factors: [
          `martial:${traitMartial}`,
          `duty:${goalWeight('loyalty_duty')}`,
          localThreat ? 'local_or_epistemic_threat' : 'watch_drill',
          ownRealmStabilizeBonus ? 'own_realm_priority' : null
        ].filter(Boolean)
      });
    } else {
      ineligibleCandidates.push({
        actionType: 'RALLY_GARRISON',
        reason: isEventOnCooldown(state, rallyCooldownKey) ? 'cooldown_active' : 'insufficient_martial_or_duty_drive'
      });
    }

    // Action 5: DEMAND_LEVERAGE (high-leverage commander or claimant pressing political concessions)
    const leverageCooldownKey = `leverage_${agent.id}`;
    if (!isEventOnCooldown(state, leverageCooldownKey) && agentLeverage >= 54 && agent.id !== 'aliya_jamiyeva') {
      const score = agentLeverage * 0.8 + traitAmbition * 0.35 + (knownText.includes('victory') ? 16 : 0) - traitHonor * 0.2 - repeatPenalty('DEMAND_LEVERAGE');
      candidates.push({
        type: 'DEMAND_LEVERAGE',
        score,
        cooldownKey: leverageCooldownKey,
        factors: [`leverage:${agentLeverage}`, `ambition:${traitAmbition}`]
      });
    } else {
      ineligibleCandidates.push({
        actionType: 'DEMAND_LEVERAGE',
        reason: agent.id === 'aliya_jamiyeva'
          ? 'protected_sovereign_consort'
          : isEventOnCooldown(state, leverageCooldownKey)
            ? 'cooldown_active'
            : 'insufficient_leverage'
      });
    }

    // Action 6: PRESSURE_RIVAL_COURT (inter-NPC court rivalry / continental tension independent of Eldar)
    const outgoingEdges = outgoingByFromId.get(agent.id) || [];
    const topRivalEdge = outgoingEdges
      .filter(e => (e.rivalry ?? 0) >= 52 && !isEventOnCooldown(state, `npc_rival_${agent.id}_${e.toId}`))
      .sort((a, b) => (b.rivalry ?? 0) - (a.rivalry ?? 0))[0] || null;
    if (topRivalEdge) {
      const score = (topRivalEdge.rivalry ?? 0) * 0.62 + traitAmbition * 0.32 + (traitPragmatism * 0.14) - repeatPenalty('PRESSURE_RIVAL_COURT');
      candidates.push({
        type: 'PRESSURE_RIVAL_COURT',
        score,
        targetId: topRivalEdge.toId,
        cooldownKey: `npc_rival_${agent.id}_${topRivalEdge.toId}`,
        factors: [`rival:${topRivalEdge.toId}`, `rivalry:${Math.round(topRivalEdge.rivalry ?? 0)}`]
      });
    }

    // Action 7: BROKER_COALITION (inter-NPC diplomatic alignment independent of Eldar)
    let topAllyEdge = null;
    for (let ei = 0; ei < outgoingEdges.length; ei++) {
      const e = outgoingEdges[ei];
      if ((e.trust ?? 0) >= 54 && (e.rivalry ?? 0) <= 42 && !isEventOnCooldown(state, `npc_ally_${agent.id}_${e.toId}`)) {
        if (!topAllyEdge || (e.trust ?? 0) > (topAllyEdge.trust ?? 0)) topAllyEdge = e;
      }
    }
    if (topAllyEdge && (traitDiplomacy >= 68 || isReligiousAuthority)) {
      const ownRealmCoalitionBonus = ownRealmStrained ? 10 : 0;
      const ecclesiasticalBonus = isReligiousAuthority ? 8 : 0;
      const score = (topAllyEdge.trust ?? 0) * 0.55 + traitDiplomacy * 0.38 + goalWeight('dynastic_security') * 0.18 + ownRealmCoalitionBonus + ecclesiasticalBonus - repeatPenalty('BROKER_COALITION');
      candidates.push({
        type: 'BROKER_COALITION',
        score,
        targetId: topAllyEdge.toId,
        cooldownKey: `npc_ally_${agent.id}_${topAllyEdge.toId}`,
        factors: [
          `ally:${topAllyEdge.toId}`,
          `diplomacy:${traitDiplomacy}`,
          ownRealmCoalitionBonus ? 'own_realm_priority' : null,
          ecclesiasticalBonus ? 'ecclesiastical_coalition' : null
        ].filter(Boolean)
      });
    }

    // Action 8: CIVIC_RELIEF_GRANT / REPAIR_LOCAL_WORKS / AUDIT_LOCAL_GUILD / EXPLOIT_LOCAL_TOLLS (Governed Continent institutional influence)
    const activeLocId = lr.characterLives?.[agent.id]?.locationId || agent.locationId;
    const localGov = activeLocId && activeLocId !== 'widows_notch'
      ? lr.governedContinent?.settlementGovernance?.[activeLocId]
      : null;
    if (localGov) {
      const hasGrainCrisis = (localGov.activeCrises || []).some(c => c.type === 'grain_shortage' || c.type === 'winter_exposure_strain');
      const hasBridgeCrisis = (localGov.activeCrises || []).some(c => c.type === 'bridge_work_strain');
      const hasTollOrPetitionCrisis = (localGov.activeCrises || []).some(c => c.type === 'bandit_toll_squeeze' || c.type === 'unrest_petition');
      const civicSolvent = !pol || polSolvency >= 40;
      const civicSolvencyCaution = pol && polSolvency < 55 ? 10 : 0;

      const reliefKey = `npc_civic_relief_${localGov.id}`;
      if (civicSolvent && (localScarcity >= 22 || hasGrainCrisis) && traitCruelty < 68 && !isEventOnCooldown(state, reliefKey)) {
        const score = traitHonor * 0.3 + traitDiplomacy * 0.16 + localScarcity * 0.55 + (hasGrainCrisis ? 20 : 0) + (isReligiousAuthority ? 8 : 0) - civicSolvencyCaution - repeatPenalty('CIVIC_RELIEF_GRANT');
        candidates.push({
          type: 'CIVIC_RELIEF_GRANT',
          score,
          targetId: localGov.id,
          cooldownKey: reliefKey,
          factors: [`seat:${localGov.id}`, `scarcity:${Math.round(localScarcity)}`, hasGrainCrisis ? 'active_grain_crisis' : 'preventive_aid']
        });
      } else if (!civicSolvent) {
        ineligibleCandidates.push({ actionType: 'CIVIC_RELIEF_GRANT', reason: 'insufficient_solvency' });
      }

      const repairKey = `npc_civic_repair_${localGov.id}`;
      const roadPct = localGov.infrastructure?.roadRepairPct ?? 80;
      if (civicSolvent && (roadPct <= 78 || hasBridgeCrisis) && !isEventOnCooldown(state, repairKey)) {
        const score = traitPragmatism * 0.35 + (100 - roadPct) * 0.72 + (hasBridgeCrisis ? 22 : 0) - civicSolvencyCaution - repeatPenalty('REPAIR_LOCAL_WORKS');
        candidates.push({
          type: 'REPAIR_LOCAL_WORKS',
          score,
          targetId: localGov.id,
          cooldownKey: repairKey,
          factors: [`seat:${localGov.id}`, `road_pct:${Math.round(roadPct)}`, hasBridgeCrisis ? 'bridge_work_strain' : 'corridor_upkeep']
        });
      } else if (!civicSolvent) {
        ineligibleCandidates.push({ actionType: 'REPAIR_LOCAL_WORKS', reason: 'insufficient_solvency' });
      }

      const auditKey = `npc_civic_audit_${localGov.id}`;
      const compPct = localGov.authority?.compliancePct ?? 80;
      if (civicSolvent && (compPct <= 78 || hasTollOrPetitionCrisis) && (traitHonor >= 45 || traitPragmatism >= 55) && !isEventOnCooldown(state, auditKey)) {
        const score = traitPragmatism * 0.3 + traitHonor * 0.28 + (100 - compPct) * 0.65 + (hasTollOrPetitionCrisis ? 18 : 0) - civicSolvencyCaution - repeatPenalty('AUDIT_LOCAL_GUILD');
        candidates.push({
          type: 'AUDIT_LOCAL_GUILD',
          score,
          targetId: localGov.id,
          cooldownKey: auditKey,
          factors: [`seat:${localGov.id}`, `compliance:${Math.round(compPct)}`, hasTollOrPetitionCrisis ? 'active_guild_crisis' : 'weighhouse_audit']
        });
      } else if (!civicSolvent) {
        ineligibleCandidates.push({ actionType: 'AUDIT_LOCAL_GUILD', reason: 'insufficient_solvency' });
      }

      const tollKey = `npc_civic_toll_${localGov.id}`;
      if (agent.polityId !== 'garamov_domain' && traitHonor < 65 && (traitCruelty >= 55 || (traitAmbition >= 72 && traitHonor <= 42)) && !isEventOnCooldown(state, tollKey)) {
        const score = traitAmbition * 0.38 + traitCruelty * 0.42 - traitHonor * 0.25 + (polSolvency < 55 ? 14 : 0) - repeatPenalty('EXPLOIT_LOCAL_TOLLS');
        candidates.push({
          type: 'EXPLOIT_LOCAL_TOLLS',
          score,
          targetId: localGov.id,
          cooldownKey: tollKey,
          factors: [`seat:${localGov.id}`, `cruelty:${traitCruelty}`, `ambition:${traitAmbition}`]
        });
      }
    }

    const competingGoals = (agent.goalStack || [])
      .slice()
      .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0))
      .slice(0, 3)
      .map(g => ({ id: g.id, label: g.label || g.id, weight: g.weight ?? 0 }));
    const knownFactCount = (ep.knownFacts?.length || 0) + (ep.knownRumors?.length || 0);
    const resourceContext = {
      politySolvency: pol ? Math.round(polSolvency) : null,
      localUnrest: localSettlement ? Math.round(localUnrest) : null,
      localScarcity: localSettlement ? Math.round(localScarcity) : null,
      activeTreatyWithDomain: hasActiveTreatyWithDomain
    };

    // Proposition-specific epistemic confidence evaluator:
    // filters facts/rumors/secrets by subject relevance, scores direct provenance, recency,
    // independent corroboration, and contradictory signals instead of counting unrelated facts.
    const DOMAIN_RELEVANCE = {
      TRADE_EMBARGO: /trade|grain|harvest|corridor|embargo|tariff|customs|scarcity|solvency|frontier|winter|convoy|silver/i,
      PROPOSE_PACT: /trade|grain|harvest|corridor|pact|treaty|charter|scarcity|solvency|winter|convoy|diplom|succession/i,
      FOMENT_CONSPIRACY: /conspir|veiled|cipher|leak|treason|usurp|succession|legitim|unrest|defeat|betray/i,
      RALLY_GARRISON: /siege|raider|unrest|scarcity|garrison|bridge|damaged|incursion|winter|defeat|patrol/i,
      DEMAND_LEVERAGE: /victory|battle|muster|leverage|council|succession|prestige|banner|command/i,
      PRESSURE_RIVAL_COURT: /rival|court|succession|embargo|conspir|treaty|diplom|dispute|betray/i,
      BROKER_COALITION: /coalition|ally|pact|treaty|diplom|succession|winter|corridor|legitim|council/i,
      CIVIC_RELIEF_GRANT: /grain|scarcity|winter|granary|hunger|unrest|relief|harvest/i,
      REPAIR_LOCAL_WORKS: /bridge|road|crossing|corridor|damaged|timber|repair|convoy/i,
      AUDIT_LOCAL_GUILD: /guild|weigh|toll|tariff|unrest|petition|charter|audit|silver/i,
      EXPLOIT_LOCAL_TOLLS: /toll|tariff|customs|solvency|corridor|caravan|silver/i,
      WAIT_AND_OBSERVE: /./i
    };
    const isItemRelevant = (item, actionType, targetId = null) => {
      if (!item) return false;
      const hay = `${item.summary || ''} ${(item.tags || []).join(' ')} ${item.originNodeId || ''}`.toLowerCase();
      if (targetId && hay.includes(String(targetId).toLowerCase())) return true;
      if (actionType === 'RALLY_GARRISON' && item.originNodeId === agent.locationId) return true;
      const re = DOMAIN_RELEVANCE[actionType] || /./i;
      return re.test(hay);
    };
    const computeDecisionConfidence = (actionType, targetId = null) => {
      const relevantFacts = (ep.knownFacts || []).filter(f => isItemRelevant(f, actionType, targetId));
      const relevantSecrets = (ep.knownSecrets || []).filter(s => isItemRelevant(s, actionType, targetId));
      const relevantRumors = (ep.knownRumors || []).filter(r => isItemRelevant(r, actionType, targetId));
      const verifiedItems = [...relevantFacts, ...relevantSecrets];

      let weightedEvidence = 0;
      let staleCount = 0;
      const distinctSources = new Set();
      let hasPositiveSignal = false;
      let hasHostileSignal = false;

      for (const item of verifiedItems) {
        const ageDays = Math.max(0, currentDay - (item.day ?? currentDay));
        const recencyMult = ageDays <= 14 ? 1.0 : (ageDays <= 30 ? 0.72 : 0.42);
        if (ageDays > 30) staleCount++;
        const isDirect = item.source === 'Firsthand' || item.originNodeId === agent.locationId || (item.confidence ?? 0.8) >= 0.92;
        const provMult = isDirect ? 1.15 : 0.85;
        weightedEvidence += 0.11 * recencyMult * provMult;
        if (item.source) distinctSources.add(item.source);
        const text = String(item.summary || '').toLowerCase();
        if (/pact|treaty|charter|victory|open|coalition|peace/.test(text)) hasPositiveSignal = true;
        if (/embargo|betray|conspir|siege|defeat|blockade|disrupt/.test(text)) hasHostileSignal = true;
      }

      let rumorWeight = 0;
      for (const r of relevantRumors) {
        const ageDays = Math.max(0, currentDay - (r.day ?? currentDay));
        const recencyMult = ageDays <= 14 ? 0.85 : 0.45;
        rumorWeight += 0.04 * recencyMult;
        const text = String(r.summary || '').toLowerCase();
        if (/embargo|betray|conspir|siege|defeat|blockade|disrupt/.test(text)) hasHostileSignal = true;
        if (/pact|treaty|charter|victory|open|coalition|peace/.test(text)) hasPositiveSignal = true;
      }

      const corroborated = distinctSources.size >= 2;
      const contradictionPenalty = (hasPositiveSignal && hasHostileSignal && relevantRumors.length > 0) ? 0.09 : 0;
      const rumorDominancePenalty = relevantRumors.length > verifiedItems.length ? 0.08 : 0;
      const localAnchorBonus = (actionType === 'RALLY_GARRISON' || actionType === 'WAIT_AND_OBSERVE') && localSettlement ? 0.1 : 0.04;
      const stalePenalty = (staleCount > 0 && staleCount === verifiedItems.length) ? 0.06 : 0;

      const rawConf = 0.40 + Math.min(0.36, weightedEvidence) + Math.min(0.06, rumorWeight) + (corroborated ? 0.08 : 0) + localAnchorBonus - contradictionPenalty - rumorDominancePenalty - stalePenalty;
      const confidence = Math.round(clamp(rawConf, 0.35, 0.95) * 100) / 100;
      return {
        confidence,
        relevantFactCount: verifiedItems.length,
        relevantRumorCount: relevantRumors.length,
        corroborated,
        stalePenaltyApplied: stalePenalty > 0,
        contradictionPenaltyApplied: contradictionPenalty > 0,
        provenanceBasis: verifiedItems.length === 0
          ? (relevantRumors.length > 0 ? 'rumor_only' : 'local_baseline_only')
          : (corroborated ? 'corroborated_sources' : 'single_source_verified')
      };
    };

    // Unified mechanics-grounded outcome model using AUTONOMOUS_ACTION_EFFECT_SPECS
    // (same constants that drive state mutations when the chosen action executes).
    const evaluateActionOutcomeModel = (actionType, targetId = null) => {
      const readinessDeficit = localSettlement ? Math.max(0, 100 - localReadiness) : 15;
      const rivalry = relToEldar?.rivalry ?? 20;
      const trust = relToEldar?.trust ?? 50;
      const confInfo = computeDecisionConfidence(actionType, targetId);
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS[actionType] || null;

      switch (actionType) {
        case 'TRADE_EMBARGO': {
          // Exact mechanics: solvencyDelta (-3), rivalryDelta (+5), trustDelta (-4), 24-day embargo
          const immediate = round1(Math.max(-12, (spec.rivalryDelta * 1.4) + (rivalry * 0.14) + (spec.solvencyDelta * (polSolvency < 45 ? 3.2 : 1.4))));
          const longTerm = round1(polSolvency < 50 ? -9.5 : (rivalry >= 65 ? 8.5 : 2.5) - (polWarExhaustion >= 50 ? 4.5 : 0));
          const retaliationRisk = round1(hasActiveTreatyWithDomain ? 11 : (polSolvency < 45 ? 8.5 : 4.5));
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'solvency_vs_customs_leverage' };
        }
        case 'PROPOSE_PACT': {
          // Exact mechanics: trustDelta (+2), respectDelta (+2), 60-day winter convoy charter (pending ratification)
          const immediate = round1((spec.trustDelta + spec.respectDelta) + (localScarcity * 0.18) + (polSolvency < 55 ? 5.5 : 1.5));
          const longTerm = round1(13 + (trust * 0.16) + (traitHonor >= 70 ? 4 : 0) - (betrayedByDomain ? 10 : 0));
          const retaliationRisk = round1(betrayedByDomain ? 9 : 1.5);
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: '60d_corridor_charter_payoff' };
        }
        case 'FOMENT_CONSPIRACY': {
          // Exact mechanics: conspiracyDelta (+6), high exposure/honor risk
          const immediate = round1(spec.conspiracyDelta + (polConspiracy * 0.12));
          const longTerm = round1((traitAmbition * 0.16) - (traitHonor * 0.16) - (honorRestraint > 0 ? 8 : 0) - (isReligiousAuthority ? 8 : 0));
          const retaliationRisk = round1(8.5 + (traitHonor >= 70 ? 4 : 0));
          const adjustedConf = Math.round(Math.max(0.35, confInfo.confidence - 0.08) * 100) / 100;
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk, confidence: adjustedConf, confidenceEvidence: { ...confInfo, confidence: adjustedConf }, expectedEffects: spec, basis: 'conspiracy_pressure_vs_exposure_risk' };
        }
        case 'RALLY_GARRISON': {
          // Exact mechanics: readinessDelta (+6), unrestDelta (-4)
          const immediate = round1(spec.readinessDelta + Math.min(8, Math.abs(spec.unrestDelta) * (localUnrest >= 20 ? 1.5 : 0.7)));
          const longTerm = round1(4 + Math.min(12, readinessDeficit * 0.25) + (localScarcity >= 25 ? 3.5 : 0));
          const retaliationRisk = 0.5;
          const adjustedConf = Math.round(Math.min(0.95, confInfo.confidence + 0.06) * 100) / 100;
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk, confidence: adjustedConf, confidenceEvidence: { ...confInfo, confidence: adjustedConf }, expectedEffects: spec, basis: 'garrison_readiness_and_unrest_delta' };
        }
        case 'DEMAND_LEVERAGE': {
          // Exact mechanics: leverageDelta (+4), respectDelta (+2)
          const immediate = round1(spec.leverageDelta + (agentLeverage * 0.08));
          const longTerm = round1(5.5 + (traitAmbition * 0.12) - (traitHonor >= 75 ? 3 : 0));
          const retaliationRisk = round1(agent.id === 'cedric_ravenshield' ? 1.5 : 5.0);
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'council_leverage_projection' };
        }
        case 'PRESSURE_RIVAL_COURT': {
          // Exact mechanics: actorRivalryDelta (+4), targetRivalryDelta (+3), actorTrustDelta (-3)
          const immediate = round1(spec.actorRivalryDelta + (traitAmbition * 0.08));
          const longTerm = round1(3.5 + (traitPragmatism * 0.06) - 3);
          const retaliationRisk = 5.5;
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'inter_court_rivalry_shift' };
        }
        case 'BROKER_COALITION': {
          // Exact mechanics: actorTrustDelta (+3), actorLoyaltyDelta (+2), actorRespectDelta (+2)
          const immediate = round1(spec.actorTrustDelta + spec.actorRespectDelta + (traitDiplomacy * 0.06));
          const longTerm = round1(10.5 + (traitDiplomacy * 0.12) + (ownRealmStrained ? 4 : 0));
          const retaliationRisk = 1.0;
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'inter_court_coalition_stability' };
        }
        case 'CIVIC_RELIEF_GRANT': {
          const immediate = round1(Math.abs(spec.scarcityDelta) + Math.abs(spec.unrestDelta) * 0.8);
          const longTerm = round1(spec.institutionDelta + (localScarcity * 0.25));
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk: 0.4, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'civic_granary_and_unrest_relief' };
        }
        case 'REPAIR_LOCAL_WORKS': {
          const immediate = round1(spec.infrastructureDelta * 0.85);
          const longTerm = round1(spec.institutionDelta + 5);
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk: 0.3, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'road_and_crossing_infrastructure_recovery' };
        }
        case 'AUDIT_LOCAL_GUILD': {
          const immediate = round1(spec.complianceDelta + spec.tradeIntegrityDelta);
          const longTerm = round1(spec.institutionDelta + 4);
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk: 1.5, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'weighhouse_compliance_and_trade_integrity' };
        }
        case 'EXPLOIT_LOCAL_TOLLS': {
          const immediate = round1(traitAmbition * 0.12 + 4);
          const longTerm = round1(-6 - (traitHonor * 0.08));
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk: 7.5, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: spec, basis: 'irregular_toll_extraction_vs_unrest' };
        }
        case 'WAIT_AND_OBSERVE':
        default: {
          // Zero immediate disruption; positive conservation value when solvency is strained or treaty honor applies
          const immediate = round1(polSolvency < 45 ? 4.5 : 0);
          const longTerm = round1((honorRestraint > 0 ? 12 : 4) + (polSolvency < 50 ? 6 : 2));
          return { immediateOutcome: immediate, longTermOutcome: longTerm, retaliationRisk: 0, confidence: confInfo.confidence, confidenceEvidence: confInfo, expectedEffects: null, basis: 'capital_and_treaty_conservation' };
        }
      }
    };

    // Unify candidate ranking with risk-adjusted expected outcomes BEFORE selecting chosen action
    const longHorizonWeight = clamp(0.45 + (traitPragmatism * 0.0025) + (traitHonor * 0.0015) - (traitCruelty * 0.001), 0.35, 0.72);
    const immediateWeight = round1(1 - longHorizonWeight);
    let chosen = null;
    for (let ci = 0; ci < candidates.length; ci++) {
      const c = candidates[ci];
      const outcome = evaluateActionOutcomeModel(c.type, c.targetId || null);
      const weightedOutcome = (outcome.immediateOutcome * immediateWeight) + (outcome.longTermOutcome * longHorizonWeight);
      const expectedNetUtility = (weightedOutcome * outcome.confidence) - (outcome.retaliationRisk * 0.6);
      const outcomeAdjustment = round1(clamp(expectedNetUtility * 0.45, -18, 22));
      c.baseScore = round1(c.score);
      c.outcome = outcome;
      c.outcomeAdjustment = outcomeAdjustment;
      c.score = round1(c.baseScore + outcomeAdjustment + (rng ? rng() * 3 : 0));
      if (!chosen || c.score > chosen.score) chosen = c;
    }

    // Deliberate restraint: record auditable WAIT_AND_OBSERVE reasoning instead of silently skipping
    const RESTRAINT_THRESHOLD = 58;
    if (!candidates.length || !chosen || chosen.score < RESTRAINT_THRESHOLD) {
      let restraintReason = 'no_eligible_actions';
      if (chosen && chosen.score < RESTRAINT_THRESHOLD) {
        if (honorRestraint > 0 && hasActiveTreatyWithDomain) {
          restraintReason = 'honor_restraint_under_active_treaty';
        } else if (pol && polSolvency < 45) {
          restraintReason = 'low_polity_solvency';
        } else {
          restraintReason = 'top_candidate_below_action_threshold';
        }
      } else if (ineligibleCandidates.some(ic => ic.reason === 'insufficient_solvency')) {
        restraintReason = 'low_polity_solvency';
      } else if (ineligibleCandidates.some(ic => ic.reason === 'active_treaty_or_pending_pact')) {
        restraintReason = 'bound_by_existing_diplomatic_commitment';
      } else if (ineligibleCandidates.every(ic => ic.reason === 'cooldown_active')) {
        restraintReason = 'awaiting_prior_action_consequences';
      }

      const restraintModel = evaluateActionOutcomeModel('WAIT_AND_OBSERVE');
      agent.lastActionType = 'WAIT_AND_OBSERVE';
      agent.lastDecisionReasoning = {
        actionType: 'WAIT_AND_OBSERVE',
        chosenAction: 'WAIT_AND_OBSERVE',
        score: chosen ? chosen.score : 0,
        restraintThreshold: RESTRAINT_THRESHOLD,
        restraintReason,
        factors: chosen?.factors ? [`held_below_threshold:${chosen.type}`, ...chosen.factors] : [restraintReason],
        immediateBenefit: restraintModel.immediateOutcome,
        longTermBenefit: restraintModel.longTermOutcome,
        confidence: restraintModel.confidence,
        confidenceEvidence: restraintModel.confidenceEvidence,
        outcomeBasis: restraintModel.basis,
        outcomeAdjustment: 0,
        resourceImpact: 'conserve_treasury_and_political_capital',
        politicalRisk: 'minimal',
        competingGoals,
        knownFactCount,
        epistemicBasis: {
          knownFactCount: (ep.knownFacts || []).length,
          knownSecretCount: (ep.knownSecrets || []).length,
          knownRumorCount: (ep.knownRumors || []).length,
          causalAnchorId: null
        },
        resourceContext,
        expectedConsequence: 'Conserve resources, honor standing obligations, and monitor incoming dispatches before committing.',
        consideredCandidates: candidates.map(c => ({
          actionType: c.type,
          baseScore: c.baseScore,
          outcomeAdjustment: c.outcomeAdjustment,
          score: c.score,
          immediateOutcome: c.outcome?.immediateOutcome ?? 0,
          longTermOutcome: c.outcome?.longTermOutcome ?? 0,
          confidence: c.outcome?.confidence ?? 0.5,
          factors: Array.isArray(c.factors) ? c.factors : []
        })),
        ineligibleCandidates,
        rejectedAlternatives: candidates.map(c => ({
          actionType: c.type,
          score: c.score,
          marginBelowThreshold: round1(RESTRAINT_THRESHOLD - c.score)
        })),
        day: currentDay,
        eventId: null
      };
      continue;
    }

    // Atomic cooldown guard BEFORE any world-state mutation
    if (chosen.cooldownKey && isEventOnCooldown(state, chosen.cooldownKey)) continue;

    const ch = getAuthoritativeCharacter(agent.id);
    const npcName = ch?.name || agent.id;
    // Non-omniscient causal attribution: autonomous NPCs may ONLY link to events present in their own epistemic knowledge!
    const knownCandidateIds = [
      ...ep.knownFacts.map(f => f.eventId),
      ...ep.knownRumors.map(r => r.eventId)
    ].filter(Boolean);
    const realCauseId = resolveCauseEventId(
      state,
      knownCandidateIds,
      {
        requiredEntities: [agent.id, agent.polityId, agent.locationId, 'garamov_domain'].filter(Boolean),
        maxAgeDays: 45,
        strictCandidateIdsOnly: true
      }
    );
    let actionSummary = '';
    let emitted = null;

    if (chosen.type === 'TRADE_EMBARGO') {
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS.TRADE_EMBARGO;
      actionSummary = `${npcName} ordered a customs embargo targeting northern exchange caravans.`;
      emitted = appendCausalEvent(state, graph, {
        type: 'AUTONOMOUS_EMBARGO',
        title: `${npcName} Imposes Customs Embargo`,
        summary: actionSummary,
        causeEventId: realCauseId,
        affectedEntities: [agent.id, agent.polityId, 'garamov_domain'],
        stateMutations: [`diplomaticPacts.add(trade_embargo:${agent.polityId})`, `rel(${agent.id}->eldar).rivalry+${spec.rivalryDelta}`],
        cooldownKey: chosen.cooldownKey,
        cooldownDays: spec.cooldownDays,
        originNodeId: agent.locationId,
        notifyNpcs: [agent.id, 'aliya_jamiyeva', 'elsbeth_goldmere'],
        emotionalImpact: -0.45,
        salience: 0.76
      });
      if (emitted) {
        if (pol) {
          pol.treasurySolvency = clamp((pol.treasurySolvency ?? 60) + spec.solvencyDelta, 0, 100);
        }
        lr.diplomaticPacts.unshift({
          id: `pact_embargo_${agent.polityId}_d${currentDay}`,
          label: `${npcName} Customs Embargo (${agent.polityId})`,
          parties: [agent.polityId, 'garamov_domain'],
          type: 'trade_embargo',
          status: 'active',
          proposedBy: agent.id,
          proposedPolityId: agent.polityId,
          proposedDay: currentDay,
          signedDay: currentDay,
          expiresDay: currentDay + spec.durationDays,
          breachedBy: null,
          sourceEventId: emitted.id,
          terms: `${npcName} imposed tariff inspections & embargo pressure on northern exchange caravans.`
        });
        recordDirectedRelationshipDelta(state, agent.id, 'eldar_garamov', { trust: spec.trustDelta, rivalry: spec.rivalryDelta }, {
          label: 'Imposed customs embargo',
          axis: 'rivalry',
          delta: spec.rivalryDelta,
          decayPerMonth: 1
        });
        const polPosture = state.politics?.factionPostures?.[agent.polityId];
        if (polPosture) {
          polPosture.marketModifier = Math.round(clamp((polPosture.marketModifier ?? 0) - 2.5, -12, 14) * 100) / 100;
        }
      }
    } else if (chosen.type === 'PROPOSE_PACT') {
      // Proposals enter 'pending_response' — NEVER silently marked 'active' without acceptance
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS.PROPOSE_PACT;
      const pactId = `pact_prop_${agent.polityId}_d${currentDay}`;
      actionSummary = `${npcName} dispatched envoys proposing a ${spec.durationDays}-day winter convoy & non-aggression charter (awaiting Blackthorne seal).`;
      emitted = appendCausalEvent(state, graph, {
        type: 'AUTONOMOUS_PACT_PROPOSAL',
        title: `${npcName} Proposes Winter Convoy Charter`,
        summary: actionSummary,
        causeEventId: realCauseId,
        affectedEntities: [agent.id, agent.polityId, 'garamov_domain'],
        stateMutations: [`diplomaticPacts.propose(${pactId}:pending_response)`, `rel(${agent.id}->eldar).trust+${spec.trustDelta}`],
        cooldownKey: chosen.cooldownKey,
        cooldownDays: spec.cooldownDays,
        originNodeId: agent.locationId,
        notifyNpcs: [agent.id, 'aliya_jamiyeva', 'serella_garamov'],
        emotionalImpact: 0.3,
        salience: 0.72
      });
      if (emitted) {
        lr.diplomaticPacts.unshift({
          id: pactId,
          label: `${npcName} Winter Convoy Charter`,
          parties: [agent.polityId, 'garamov_domain'],
          type: 'non_aggression',
          status: 'pending_response',
          proposedBy: agent.id,
          proposedPolityId: agent.polityId,
          proposedDay: currentDay,
          responseDeadlineDay: currentDay + spec.responseWindowDays,
          signedDay: null,
          respondedDay: null,
          expiresDay: currentDay + spec.durationDays,
          breachedBy: null,
          sourceEventId: emitted.id,
          terms: `${npcName} proposes a ${spec.durationDays}-day winter convoy & non-aggression charter protecting mutual trade corridors.`
        });
        recordDirectedRelationshipDelta(state, agent.id, 'eldar_garamov', { trust: spec.trustDelta, respect: spec.respectDelta }, {
          label: 'Dispatched winter convoy charter proposal',
          axis: 'trust',
          delta: spec.trustDelta,
          decayPerMonth: 1
        });
      }
    } else if (chosen.type === 'FOMENT_CONSPIRACY') {
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS.FOMENT_CONSPIRACY;
      actionSummary = `${npcName} quietly expanded back-channel faction correspondence (${pol?.name || agent.polityId} conspiracy pressure +${spec.conspiracyDelta}).`;
      emitted = appendCausalEvent(state, graph, {
        type: 'AUTONOMOUS_CONSPIRACY_MOVE',
        title: `Court Whisper-Ring Shifts Around ${npcName}`,
        summary: actionSummary,
        causeEventId: resolveCauseEventId(
          state,
          [ep.knownRumors[0]?.eventId, ep.knownFacts[0]?.eventId],
          {
            requiredEntities: [agent.id, agent.polityId, agent.locationId].filter(Boolean),
            maxAgeDays: 45
          }
        ),
        affectedEntities: [agent.id, agent.polityId],
        stateMutations: [`polityPolitics.${agent.polityId}.conspiracyPressure+${spec.conspiracyDelta}`],
        cooldownKey: chosen.cooldownKey,
        cooldownDays: spec.cooldownDays,
        originNodeId: agent.locationId,
        epistemicKind: 'rumor',
        confidence: 0.66,
        notifyNpcs: ['odran_voss', agent.id],
        emotionalImpact: -0.4,
        salience: 0.75
      });
      if (emitted) {
        if (pol) pol.conspiracyPressure = clamp((pol.conspiracyPressure ?? 20) + spec.conspiracyDelta, 0, 100);
        if (agent.id === 'cassian_garamov') {
          recordDirectedRelationshipDelta(state, 'cassian_garamov', 'eldar_garamov', { loyalty: spec.cassianLoyaltyDelta, rivalry: spec.cassianRivalryDelta }, {
            label: 'Expanded Upper Keep back-channels',
            axis: 'loyalty',
            delta: spec.cassianLoyaltyDelta,
            decayPerMonth: 1
          });
        }
      }
    } else if (chosen.type === 'RALLY_GARRISON') {
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS.RALLY_GARRISON;
      const locName = localSettlement?.name || agent.locationId;
      actionSummary = `${npcName} drilled local watch garrisons at ${locName} (+${spec.readinessDelta} readiness, ${spec.unrestDelta} unrest).`;
      emitted = appendCausalEvent(state, graph, {
        type: 'AUTONOMOUS_GARRISON_RALLY',
        title: `${npcName} Drills ${locName} Garrison`,
        summary: actionSummary,
        causeEventId: realCauseId,
        affectedEntities: [agent.id, agent.locationId, agent.polityId],
        stateMutations: [`settlement(${agent.locationId}).garrisonReadiness+${spec.readinessDelta}`, `settlement(${agent.locationId}).unrest${spec.unrestDelta}`],
        cooldownKey: chosen.cooldownKey,
        cooldownDays: spec.cooldownDays,
        originNodeId: agent.locationId,
        notifyNpcs: [agent.id, 'cedric_ravenshield'],
        emotionalImpact: 0.25,
        salience: 0.62
      });
      if (emitted && localSettlement) {
        localSettlement.garrisonReadiness = clamp((localSettlement.garrisonReadiness ?? 80) + spec.readinessDelta, 0, 100);
        localSettlement.unrest = clamp((localSettlement.unrest ?? 0) + spec.unrestDelta, 0, 100);
        const polPosture = state.politics?.factionPostures?.[agent.polityId];
        if (polPosture && Number.isFinite(polPosture.readiness)) {
          polPosture.readiness = Math.round(clamp(polPosture.readiness + 0.02, 0.2, 1.0) * 1000) / 1000;
        }
      }
    } else if (chosen.type === 'DEMAND_LEVERAGE') {
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS.DEMAND_LEVERAGE;
      const nextLeverage = clamp(agentLeverage + spec.leverageDelta, 0, 100);
      actionSummary = `${npcName} leveraged field prestige to claim greater voice in the war council (Leverage ${nextLeverage}).`;
      emitted = appendCausalEvent(state, graph, {
        type: 'AUTONOMOUS_LEVERAGE_DEMAND',
        title: `${npcName} Presses War Council Leverage`,
        summary: actionSummary,
        causeEventId: realCauseId,
        affectedEntities: [agent.id, agent.polityId],
        stateMutations: [`npcAgent(${agent.id}).leverageScore=${nextLeverage}`],
        cooldownKey: chosen.cooldownKey,
        cooldownDays: spec.cooldownDays,
        originNodeId: agent.locationId,
        notifyNpcs: [agent.id, 'aliya_jamiyeva'],
        emotionalImpact: 0.15,
        salience: 0.66
      });
      if (emitted) {
        agent.leverageScore = nextLeverage;
        recordDirectedRelationshipDelta(state, agent.id, 'eldar_garamov', { respect: spec.respectDelta, loyalty: agent.id === 'cedric_ravenshield' ? spec.cedricLoyaltyDelta : spec.otherLoyaltyDelta }, {
          label: 'Pressed command council leverage',
          axis: 'respect',
          delta: spec.respectDelta,
          decayPerMonth: 1
        });
      }
    } else if (chosen.type === 'PRESSURE_RIVAL_COURT' && chosen.targetId) {
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS.PRESSURE_RIVAL_COURT;
      const targetCh = getAuthoritativeCharacter(chosen.targetId);
      const targetName = targetCh?.name || chosen.targetId;
      actionSummary = `${npcName} pressed rival court leverage against ${targetName} (inter-NPC rivalry +${spec.actorRivalryDelta}, trust ${spec.actorTrustDelta}).`;
      emitted = appendCausalEvent(state, graph, {
        type: 'INTER_NPC_RIVALRY_SHIFT',
        title: `${npcName} Pressures ${targetName}`,
        summary: actionSummary,
        causeEventId: realCauseId,
        affectedEntities: [agent.id, chosen.targetId, agent.polityId],
        stateMutations: [`rel(${agent.id}->${chosen.targetId}).rivalry+${spec.actorRivalryDelta}`, `rel(${chosen.targetId}->${agent.id}).rivalry+${spec.targetRivalryDelta}`],
        cooldownKey: chosen.cooldownKey,
        cooldownDays: spec.cooldownDays,
        originNodeId: agent.locationId,
        notifyNpcs: [agent.id, chosen.targetId],
        emotionalImpact: -0.32,
        salience: 0.68
      });
      if (emitted) {
        recordDirectedRelationshipDelta(state, agent.id, chosen.targetId, { trust: spec.actorTrustDelta, rivalry: spec.actorRivalryDelta }, {
          label: `Diplomatic & faction pressure against ${targetName}`,
          axis: 'rivalry',
          delta: spec.actorRivalryDelta,
          decayPerMonth: 1
        });
        recordDirectedRelationshipDelta(state, chosen.targetId, agent.id, { trust: spec.targetTrustDelta, rivalry: spec.targetRivalryDelta }, {
          label: `Resented court pressure from ${npcName}`,
          axis: 'rivalry',
          delta: spec.targetRivalryDelta,
          decayPerMonth: 1
        });
      }
    } else if (chosen.type === 'BROKER_COALITION' && chosen.targetId) {
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS.BROKER_COALITION;
      const targetCh = getAuthoritativeCharacter(chosen.targetId);
      const targetName = targetCh?.name || chosen.targetId;
      actionSummary = `${npcName} exchanged coalition guarantees with ${targetName} (inter-NPC trust +${spec.actorTrustDelta}, respect +${spec.actorRespectDelta}).`;
      emitted = appendCausalEvent(state, graph, {
        type: 'INTER_NPC_COALITION_MOVE',
        title: `${npcName} Aligns With ${targetName}`,
        summary: actionSummary,
        causeEventId: realCauseId,
        affectedEntities: [agent.id, chosen.targetId, agent.polityId],
        stateMutations: [`rel(${agent.id}->${chosen.targetId}).trust+${spec.actorTrustDelta}`, `rel(${chosen.targetId}->${agent.id}).trust+${spec.targetTrustDelta}`],
        cooldownKey: chosen.cooldownKey,
        cooldownDays: spec.cooldownDays,
        originNodeId: agent.locationId,
        notifyNpcs: [agent.id, chosen.targetId],
        emotionalImpact: 0.28,
        salience: 0.64
      });
      if (emitted) {
        recordDirectedRelationshipDelta(state, agent.id, chosen.targetId, { trust: spec.actorTrustDelta, loyalty: spec.actorLoyaltyDelta, respect: spec.actorRespectDelta }, {
          label: `Brokered winter coalition dispatch with ${targetName}`,
          axis: 'trust',
          delta: spec.actorTrustDelta,
          decayPerMonth: 1
        });
        recordDirectedRelationshipDelta(state, chosen.targetId, agent.id, { trust: spec.targetTrustDelta, respect: spec.targetRespectDelta }, {
          label: `Reciprocated coalition guarantees with ${npcName}`,
          axis: 'trust',
          delta: spec.targetTrustDelta,
          decayPerMonth: 1
        });
      }
    } else if (
      chosen.type === 'CIVIC_RELIEF_GRANT' ||
      chosen.type === 'REPAIR_LOCAL_WORKS' ||
      chosen.type === 'AUDIT_LOCAL_GUILD' ||
      chosen.type === 'EXPLOIT_LOCAL_TOLLS'
    ) {
      const spec = AUTONOMOUS_ACTION_EFFECT_SPECS[chosen.type];
      const civicResult = applyNpcCivicDecision(state, graph, agent, chosen.type);
      if (civicResult) {
        actionSummary = civicResult.summary;
        const isExploit = chosen.type === 'EXPLOIT_LOCAL_TOLLS';
        emitted = appendCausalEvent(state, graph, {
          type: isExploit ? 'NPC_PREDATORY_TOLL' : 'NPC_CIVIC_INTERVENTION',
          title: `${npcName}: ${civicResult.label} (${civicResult.locationName})`,
          summary: civicResult.summary,
          causeEventId: realCauseId,
          affectedEntities: [agent.id, agent.polityId, civicResult.targetCanonId].filter(Boolean),
          stateMutations: [`governed(${civicResult.targetCanonId}).${chosen.type}`],
          cooldownKey: chosen.cooldownKey,
          cooldownDays: spec.cooldownDays,
          originNodeId: civicResult.targetCanonId,
          notifyNpcs: [agent.id, 'aliya_jamiyeva'],
          emotionalImpact: isExploit ? -0.35 : 0.28,
          salience: isExploit ? 0.68 : 0.62
        });
      }
    }

    if (emitted && actionSummary) {
      emittedEvents.push(emitted);
      agent.lastAction = `${chosen.type}: ${actionSummary}`;
      agent.lastActionType = chosen.type;
      agent.lastActionDay = currentDay;
      if (!Array.isArray(agent.actionHistory)) agent.actionHistory = [];
      agent.actionHistory.push({
        actionType: chosen.type,
        day: currentDay,
        polSolvency: pol ? Math.round(polSolvency) : null,
        score: chosen.score
      });
      if (agent.actionHistory.length > 5) {
        agent.actionHistory.splice(0, agent.actionHistory.length - 5);
      }
      const resourceImpactByAction = {
        TRADE_EMBARGO: 'polity_solvency_-3_tariff_friction',
        PROPOSE_PACT: 'corridor_flow_bonus_pending_ratification',
        FOMENT_CONSPIRACY: 'conspiracy_pressure_+6',
        RALLY_GARRISON: 'local_readiness_+6_unrest_-4',
        DEMAND_LEVERAGE: 'council_leverage_+4',
        PRESSURE_RIVAL_COURT: 'inter_npc_rivalry_+4',
        BROKER_COALITION: 'inter_npc_trust_+3',
        CIVIC_RELIEF_GRANT: 'local_scarcity_-10_granary_+9',
        REPAIR_LOCAL_WORKS: 'local_roads_+12_works_+10',
        AUDIT_LOCAL_GUILD: 'local_compliance_+7_trade_+6',
        EXPLOIT_LOCAL_TOLLS: 'local_unrest_+6_guild_-8'
      };
      const riskByAction = {
        TRADE_EMBARGO: 'high',
        PROPOSE_PACT: 'low',
        FOMENT_CONSPIRACY: 'high',
        RALLY_GARRISON: 'low',
        DEMAND_LEVERAGE: 'moderate',
        PRESSURE_RIVAL_COURT: 'moderate',
        BROKER_COALITION: 'low',
        CIVIC_RELIEF_GRANT: 'low',
        REPAIR_LOCAL_WORKS: 'low',
        AUDIT_LOCAL_GUILD: 'low',
        EXPLOIT_LOCAL_TOLLS: 'high'
      };
      const expectedConsequenceByAction = {
        TRADE_EMBARGO: 'Restrict northern caravan flow, raise grain tariff pressure, and signal court hostility.',
        PROPOSE_PACT: 'Invite Blackthorne seal on a 60-day winter convoy & non-aggression charter.',
        FOMENT_CONSPIRACY: 'Expand whisper-ring alignment and elevate succession pressure.',
        RALLY_GARRISON: 'Raise local watch readiness and dampen settlement unrest.',
        DEMAND_LEVERAGE: 'Increase personal bargaining leverage in war council deliberations.',
        PRESSURE_RIVAL_COURT: 'Deepen inter-court rivalry and contest rival influence.',
        BROKER_COALITION: 'Strengthen mutual inter-court trust and winter diplomatic coordination.',
        CIVIC_RELIEF_GRANT: 'Ease local scarcity and unrest while reinforcing the settlement granary.',
        REPAIR_LOCAL_WORKS: 'Mend damaged roads and bridges, reducing corridor friction across the county.',
        AUDIT_LOCAL_GUILD: 'Verify guild weighhouse tallies, curb informal tolls, and raise compliance.',
        EXPLOIT_LOCAL_TOLLS: 'Extract irregular road surcharges at the cost of merchant confidence and unrest.'
      };
      const actionModel = chosen.outcome || evaluateActionOutcomeModel(chosen.type, chosen.targetId || null);
      const chosenTargetChar = chosen.targetId ? getAuthoritativeCharacter(chosen.targetId) : null;
      const decisionProvenance = {
        actorId: agent.id,
        polityId: agent.polityId,
        decisionId: chosen.type,
        label: emitted.title || chosen.type,
        motivatingConditions: Array.isArray(chosen.factors) ? chosen.factors : [],
        resourcesConsumed: resourceImpactByAction[chosen.type] || 'neutral',
        stateAffected: Array.isArray(emitted.stateMutations) ? emitted.stateMutations : [],
        consequences: actionSummary,
        executedDay: currentDay,
        executedHour: state.meta?.totalHoursElapsed || 0,
        causalEventId: emitted.id,
        epistemicDelivery: 'courier_queued'
      };
      if (agent.actionHistory.length > 0) {
        agent.actionHistory[agent.actionHistory.length - 1].provenance = decisionProvenance;
      }
      agent.lastDecisionReasoning = {
        actionType: chosen.type,
        chosenAction: chosen.type,
        targetId: chosen.targetId || null,
        targetName: chosenTargetChar?.name || chosen.targetId || null,
        baseScore: chosen.baseScore ?? chosen.score,
        outcomeAdjustment: chosen.outcomeAdjustment ?? 0,
        score: chosen.score,
        factors: Array.isArray(chosen.factors) ? chosen.factors : [],
        immediateBenefit: actionModel.immediateOutcome,
        longTermBenefit: actionModel.longTermOutcome,
        retaliationRisk: actionModel.retaliationRisk ?? 0,
        confidence: actionModel.confidence,
        confidenceEvidence: actionModel.confidenceEvidence || null,
        expectedEffects: actionModel.expectedEffects || null,
        outcomeBasis: actionModel.basis,
        resourceImpact: resourceImpactByAction[chosen.type] || 'neutral',
        politicalRisk: riskByAction[chosen.type] || 'moderate',
        competingGoals,
        knownFactCount,
        epistemicBasis: {
          knownFactCount: (ep.knownFacts || []).length,
          knownSecretCount: (ep.knownSecrets || []).length,
          knownRumorCount: (ep.knownRumors || []).length,
          causalAnchorId: realCauseId || null
        },
        resourceContext,
        expectedConsequence: expectedConsequenceByAction[chosen.type] || actionSummary,
        provenance: decisionProvenance,
        consideredCandidates: candidates.map(c => ({
          actionType: c.type,
          baseScore: c.baseScore,
          outcomeAdjustment: c.outcomeAdjustment,
          score: c.score,
          immediateOutcome: c.outcome?.immediateOutcome ?? 0,
          longTermOutcome: c.outcome?.longTermOutcome ?? 0,
          confidence: c.outcome?.confidence ?? 0.5,
          factors: Array.isArray(c.factors) ? c.factors : []
        })),
        ineligibleCandidates,
        rejectedAlternatives: candidates
          .filter(c => c !== chosen)
          .map(c => ({
            actionType: c.type,
            score: c.score,
            marginBelowChosen: round1(chosen.score - c.score)
          })),
        day: currentDay,
        eventId: emitted.id
      };
      decisionsMade++;
    }
  }

  // Expire outdated active pacts AND unanswered diplomatic proposals past their deadline
  for (const p of lr.diplomaticPacts) {
    if (p.status === 'active' && Number.isFinite(p.expiresDay) && currentDay > p.expiresDay) {
      p.status = 'expired';
    } else if (
      (p.status === 'pending_response' || p.status === 'proposed') &&
      Number.isFinite(p.responseDeadlineDay) &&
      currentDay > p.responseDeadlineDay
    ) {
      p.status = 'expired';
    }
  }

  // Bound historic inactive pacts (expired/rejected/cancelled) to keep multi-year saves compact while keeping all live/breached treaties
  if (lr.diplomaticPacts.length > 48) {
    let inactiveKept = 0;
    lr.diplomaticPacts = lr.diplomaticPacts.filter(p => {
      if (p && (p.status === 'expired' || p.status === 'rejected' || p.status === 'cancelled')) {
        if (inactiveKept >= 24) return false;
        inactiveKept++;
      }
      return true;
    });
  }

  return { deliveredCount, decisionsMade, emittedEvents };
}

/**
 * Pure non-mutating evaluator to inspect an NPC's utility candidate ranking under current world state.
 */
export function evaluateNpcUtilityCandidates(state, agentId, graph = null) {
  const lr = state?.livingRealm;
  if (!lr || !lr.npcAgents?.[agentId]) return null;
  const clone = JSON.parse(JSON.stringify(state));
  const cloneAgents = Object.values(clone.livingRealm.npcAgents);
  const idx = cloneAgents.findIndex(a => a.id === agentId);
  if (idx < 0) return null;
  const agent = cloneAgents[idx];
  const baseDay = Math.max(5, (clone.meta?.totalDaysElapsed || 0) + 1);
  const alignedDay = baseDay + ((5 - ((baseDay + idx) % 5)) % 5);
  clone.meta.totalDaysElapsed = alignedDay - 1;
  agent.lastActionDay = -10;
  runAutonomousNpcDecisionPass(clone, graph, () => 0.5);
  return agent.lastDecisionReasoning || null;
}

/**
 * Authoritative Diplomatic Pact Lifecycle Transitions
 * Separates pending proposals from active signed treaties and enforces breach consequences.
 */
export function respondToDiplomaticPact(state, graph, pactId, decision = 'accept') {
  const lr = state?.livingRealm;
  if (!lr) return { ok: false, message: 'Living Realm simulation not initialized.' };
  const pact = (lr.diplomaticPacts || []).find(p => p.id === pactId);
  if (!pact) return { ok: false, message: `Diplomatic pact "${pactId}" not found.` };
  if (pact.status !== 'pending_response' && pact.status !== 'proposed') {
    return { ok: false, message: `Pact "${pact.label || pact.id}" is already ${pact.status} and cannot be answered.` };
  }

  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const accepted = String(decision).toLowerCase() === 'accept';
  const proposerId = pact.proposedBy || null;
  const otherPolity = (pact.parties || []).find(pid => pid !== 'garamov_domain') || pact.proposedPolityId || 'valedorn';
  const proposerChar = proposerId ? getAuthoritativeCharacter(proposerId) : null;
  const proposerName = proposerChar?.name || otherPolity;

  pact.respondedDay = currentDay;
  if (accepted) {
    pact.status = 'active';
    pact.signedDay = currentDay;
    if (!Number.isFinite(pact.expiresDay) || pact.expiresDay <= currentDay) {
      pact.expiresDay = currentDay + 60;
    }
    if (proposerId) {
      recordDirectedRelationshipDelta(state, proposerId, 'eldar_garamov', { trust: 7, respect: 4, rivalry: -5 }, {
        label: `Sealed ${pact.label || pact.type}`,
        axis: 'trust',
        delta: 7,
        decayPerMonth: 1
      });
    }
    const ev = appendCausalEvent(state, graph, {
      type: 'DIPLOMATIC_PACT_ACCEPTED',
      title: `Sealed Pact With ${proposerName}`,
      summary: `Blackthorne ratified ${pact.label || pact.type} with ${proposerName} (active until Day ${pact.expiresDay}).`,
      causeEventId: pact.sourceEventId || null,
      affectedEntities: ['garamov_domain', otherPolity, ...(proposerId ? [proposerId] : [])],
      stateMutations: [`diplomaticPact(${pact.id}).status=active`],
      cooldownKey: `pact_accept_${pact.id}`,
      cooldownDays: 1,
      originNodeId: 'blackthorne_keep',
      notifyNpcs: [proposerId, 'aliya_jamiyeva', 'serella_garamov'].filter(Boolean),
      emotionalImpact: 0.45,
      salience: 0.8
    });
    return { ok: true, message: `Ratified ${pact.label || pact.type} with ${proposerName}.`, pact, event: ev };
  }

  pact.status = 'rejected';
  if (proposerId) {
    recordDirectedRelationshipDelta(state, proposerId, 'eldar_garamov', { trust: -4, rivalry: 3 }, {
      label: `Rejected ${pact.label || pact.type}`,
      axis: 'trust',
      delta: -4,
      decayPerMonth: 1
    });
  }
  const ev = appendCausalEvent(state, graph, {
    type: 'DIPLOMATIC_PACT_REJECTED',
    title: `Declined Pact From ${proposerName}`,
    summary: `Grand Duke Eldar declined ${proposerName}'s proposal (${pact.label || pact.type}).`,
    causeEventId: pact.sourceEventId || null,
    affectedEntities: ['garamov_domain', otherPolity, ...(proposerId ? [proposerId] : [])],
    stateMutations: [`diplomaticPact(${pact.id}).status=rejected`],
    cooldownKey: `pact_reject_${pact.id}`,
    cooldownDays: 1,
    originNodeId: 'blackthorne_keep',
    notifyNpcs: [proposerId, 'aliya_jamiyeva'].filter(Boolean),
    emotionalImpact: -0.25,
    salience: 0.68
  });
  return { ok: true, message: `Declined ${pact.label || pact.type} from ${proposerName}.`, pact, event: ev };
}

export function breachDiplomaticPact(state, graph, pactId, breacherPolityId = 'garamov_domain') {
  const lr = state?.livingRealm;
  if (!lr) return { ok: false, message: 'Living Realm simulation not initialized.' };
  const pact = (lr.diplomaticPacts || []).find(p => p.id === pactId);
  if (!pact) return { ok: false, message: `Diplomatic pact "${pactId}" not found.` };
  if (pact.status !== 'active') {
    return { ok: false, message: `Only active pacts can be breached (current status: ${pact.status}).` };
  }

  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  pact.status = 'breached';
  pact.breachedBy = breacherPolityId;
  pact.breachedDay = currentDay;

  const wrongedPolity = (pact.parties || []).find(pid => pid !== breacherPolityId) || 'valedorn';
  const wrongedChar = (pact.proposedBy && getAuthoritativeCharacter(pact.proposedBy))
    || ALL_COGNITIVE_NPCS.find(c => c.polityId === wrongedPolity)
    || null;

  if (breacherPolityId === 'garamov_domain') {
    if (state.morality) {
      state.morality.honour = clamp((state.morality.honour ?? 42) - 10, -100, 100);
      state.morality.legality = clamp((state.morality.legality ?? 56) - 12, -100, 100);
    }
    const domainPol = lr.polityPolitics.garamov_domain;
    if (domainPol) domainPol.legitimacy = clamp(domainPol.legitimacy - 6, 10, 100);
  }
  if (wrongedChar) {
    recordDirectedRelationshipDelta(state, wrongedChar.id, 'eldar_garamov', { trust: -16, respect: -8, rivalry: 14 }, {
      label: `Oath-breach of ${pact.label || pact.type}`,
      axis: 'rivalry',
      delta: 14,
      decayPerMonth: 0.25,
      isBetrayal: true
    });
  }

  const ev = appendCausalEvent(state, graph, {
    type: 'DIPLOMATIC_PACT_BREACHED',
    title: `Treaty Breached: ${pact.label || pact.type}`,
    summary: `${breacherPolityId} broke ${pact.label || pact.type}, inflicting lasting honour, legality, and trust penalties with ${wrongedChar?.name || wrongedPolity}.`,
    causeEventId: pact.sourceEventId || null,
    affectedEntities: [breacherPolityId, wrongedPolity, ...(wrongedChar ? [wrongedChar.id] : [])],
    stateMutations: [`diplomaticPact(${pact.id}).status=breached`, 'morality.honour-10', 'morality.legality-12'],
    cooldownKey: `pact_breach_${pact.id}`,
    cooldownDays: 1,
    originNodeId: 'blackthorne_keep',
    notifyNpcs: [wrongedChar?.id, 'aliya_jamiyeva', 'cedric_ravenshield', 'elsbeth_goldmere'].filter(Boolean),
    emotionalImpact: -0.8,
    salience: 0.92
  });
  return { ok: true, message: `Breached ${pact.label || pact.type}; oath-breach consequences recorded.`, pact, event: ev };
}

/**
 * Direct Causal Hook: Overland Siege Declaration links into Trade Disruption & Scarcity chains.
 */
export function recordSiegeCausalImpact(state, graph, siege) {
  if (!state?.livingRealm || !siege?.settlementId) return null;
  const st = state.livingRealm.settlementStates?.[siege.settlementId];
  return appendCausalEvent(state, graph, {
    type: 'SIEGE_DECLARED',
    title: `Overland Siege Established at ${siege.settlementName || siege.settlementId}`,
    summary: `Circumvallation lines cut supply roads through ${siege.settlementName || siege.settlementId} (${siege.defenderGranaryDays ?? 24}d defender stores).`,
    causeEventId: null,
    affectedEntities: ['garamov_domain', siege.polityId || st?.ownerPolityId || 'valedorn', siege.settlementId],
    stateMutations: [`activeSieges.${siege.settlementId}=active`],
    cooldownKey: `siege_decl_${siege.settlementId}`,
    cooldownDays: 10,
    originNodeId: siege.settlementId,
    notifyNpcs: ['cedric_ravenshield', 'aliya_jamiyeva', 'elsbeth_goldmere', 'isolde_valemont'],
    emotionalImpact: -0.65,
    salience: 0.88
  });
}

/**
 * Direct Causal & Epistemic Hook for all authoritative territorial transitions:
 * WAR_DECLARED, HOLDING_OCCUPIED, HOLDING_LIBERATED, PEACE_RATIFIED, HOLDING_CEDED,
 * LOCAL_REBELLION, and RULER_SUCCESSION. Respects real courier transit & epistemic boundaries.
 */
export function recordTerritorialCausalEvent(state, graph, spec = {}) {
  if (!state?.livingRealm || !spec?.type) return null;
  const originNodeId = spec.originNodeId || spec.settlementId || 'blackthorne_keep';
  const defaultRecipients = [
    'cedric_ravenshield',
    'aliya_jamiyeva',
    'serella_garamov',
    'odran_voss',
    'isolde_valemont',
    'darius_varkhan',
    'rovan_iii',
    'elsbeth_goldmere'
  ];
  const notifyNpcs = Array.isArray(spec.notifyNpcs) && spec.notifyNpcs.length
    ? spec.notifyNpcs
    : defaultRecipients;
  return appendCausalEvent(state, graph, {
    type: spec.type,
    title: spec.title || 'Territorial State Change',
    summary: spec.summary || '',
    causeEventId: spec.causeEventId || null,
    affectedEntities: Array.isArray(spec.affectedEntities) ? spec.affectedEntities : [originNodeId],
    stateMutations: Array.isArray(spec.stateMutations) ? spec.stateMutations : [],
    cooldownKey: spec.cooldownKey || null,
    cooldownDays: spec.cooldownDays ?? 0,
    originNodeId,
    notifyNpcs,
    emotionalImpact: spec.emotionalImpact ?? -0.25,
    salience: spec.salience ?? 0.92
  });
}

/**
 * Pass 6: Causal Predicate -> Event -> Consequence Engine
 * Links upstream disruptions/defeats/breaches to auditable downstream consequences with rootCauses[].
 * Strictly checks cooldowns BEFORE mutating any state (zero mutation-before-cooldown leaks).
 */
export function runCausalConsequencePass(state, graph) {
  const lr = state.livingRealm;
  const triggered = [];
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  if (!lr.crisisBacklogDays || typeof lr.crisisBacklogDays !== 'object') {
    lr.crisisBacklogDays = {};
  }
  const MAX_CRISES_PER_CATEGORY = 2;

  // Deterministic severity + backlog-age selector so concurrent crises are NEVER starved by array ordering
  const selectFairCrises = (items, getKey, getSeverity) => {
    const activeKeys = new Set();
    const scored = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const key = getKey(item);
      activeKeys.add(key);
      if (lr.crisisBacklogDays[key] === undefined) {
        lr.crisisBacklogDays[key] = currentDay;
      }
      const backlogAge = Math.max(0, currentDay - lr.crisisBacklogDays[key]);
      const severity = getSeverity(item);
      scored.push({ item, key, priority: severity + backlogAge * 4 });
    }
    scored.sort((a, b) => (b.priority - a.priority) || a.key.localeCompare(b.key));
    return scored.slice(0, MAX_CRISES_PER_CATEGORY);
  };

  // 1. Disrupted Trade Routes -> Downstream Regional Scarcity -> Unrest & Tax Shortfall
  const eligibleRoutes = lr.tradeRoutes.filter(
    r => (r.status === 'disrupted' || r.status === 'blockaded') && !isEventOnCooldown(state, `route_disrupt_${r.id}`)
  );
  const selectedRoutes = selectFairCrises(
    eligibleRoutes,
    r => `route_disrupt_${r.id}`,
    r => (r.status === 'blockaded' ? 30 : 15) + Math.round((1 - (r.currentFlowRatio ?? 1)) * 40) + (r.criticalForDomain ? 12 : 0)
  );
  for (const { item: disruptedRoute, key } of selectedRoutes) {
    const startOwner = lr.settlementStates[disruptedRoute.nodes[0]]?.ownerPolityId || null;
    const endOwner = lr.settlementStates[disruptedRoute.nodes[disruptedRoute.nodes.length - 1]]?.ownerPolityId || null;
    const embargoOrSiegeEvent = findEligibleCausalParent(state, {
      allowedTypes: ['AUTONOMOUS_EMBARGO', 'SIEGE_DECLARED', 'FRONTIER_PERMIT_REVOKED'],
      requiredEntities: [disruptedRoute.id, ...disruptedRoute.nodes, startOwner, endOwner].filter(Boolean),
      maxAgeDays: 30
    });
    const causeId = embargoOrSiegeEvent?.id || null;
    const ev = appendCausalEvent(state, graph, {
      type: 'TRADE_ROUTE_DISRUPTED',
      title: `${disruptedRoute.name} Disrupted (${disruptedRoute.status.toUpperCase()})`,
      summary: `${disruptedRoute.disruptionReason || 'Corridor constriction'} cut throughput to ${Math.round(disruptedRoute.currentFlowRatio * 100)}%, driving +${disruptedRoute.pricePressurePct}% commodity pressure.`,
      causeEventId: causeId,
      attributionStatus: causeId ? 'verified_parent' : 'unresolved_root_cause',
      rootCauses: embargoOrSiegeEvent ? [embargoOrSiegeEvent.id, ...(embargoOrSiegeEvent.rootCauses || []).slice(0, 2)] : [],
      affectedEntities: [disruptedRoute.id, ...disruptedRoute.nodes],
      stateMutations: [`tradeRoute(${disruptedRoute.id}).flow=${disruptedRoute.currentFlowRatio}`, `pricePressure=+${disruptedRoute.pricePressurePct}%`],
      cooldownKey: key,
      cooldownDays: 14,
      originNodeId: disruptedRoute.nodes[1] || disruptedRoute.nodes[0],
      notifyNpcs: ['aliya_jamiyeva', 'elsbeth_goldmere', 'oswin_ironholt'],
      emotionalImpact: -0.5,
      salience: 0.82
    });
    if (ev) {
      delete lr.crisisBacklogDays[key];
      triggered.push(ev);
    }
  }

  // 2. Regional Scarcity -> Unrest & Garrison Degradation (fair severity + backlog, atomic cooldown check)
  const eligibleScarce = Object.values(lr.settlementStates).filter(
    st => (st.scarcityLevel ?? 0) >= 38 && !isEventOnCooldown(state, `scarcity_unrest_${st.id}`)
  );
  const selectedScarce = selectFairCrises(
    eligibleScarce,
    st => `scarcity_unrest_${st.id}`,
    st => (st.scarcityLevel ?? 0) + (st.unrest ?? 0) * 0.4 + (st.ownerPolityId === 'garamov_domain' ? 10 : 0)
  );
  for (const { item: scarceSettlement, key } of selectedScarce) {
    const routeEv = findEligibleCausalParent(state, {
      allowedTypes: ['TRADE_ROUTE_DISRUPTED', 'SIEGE_DECLARED', 'AUTONOMOUS_EMBARGO'],
      requiredEntities: [scarceSettlement.id, scarceSettlement.ownerPolityId],
      locationId: scarceSettlement.id,
      maxAgeDays: 30
    });
    const causeId = routeEv?.id || null;
    const nextUnrest = clamp((scarceSettlement.unrest ?? 0) + 7, 0, 100);
    const nextReadiness = clamp((scarceSettlement.garrisonReadiness ?? 80) - 5, 20, 100);
    const ev = appendCausalEvent(state, graph, {
      type: 'REGIONAL_SCARCITY_UNREST',
      title: `Scarcity & Grain Unrest in ${scarceSettlement.name}`,
      summary: `Sustained scarcity (${scarceSettlement.scarcityLevel}%) raised unrest in ${scarceSettlement.name} to ${nextUnrest}% and reduced garrison readiness to ${nextReadiness}%.`,
      causeEventId: causeId,
      attributionStatus: causeId ? 'verified_parent' : 'unresolved_root_cause',
      rootCauses: routeEv ? [routeEv.id, ...(routeEv.rootCauses || []).slice(0, 2)] : [],
      affectedEntities: [scarceSettlement.id, scarceSettlement.ownerPolityId],
      stateMutations: [`settlement(${scarceSettlement.id}).unrest+7`, `settlement(${scarceSettlement.id}).garrisonReadiness-5`],
      cooldownKey: key,
      cooldownDays: 15,
      originNodeId: scarceSettlement.id,
      notifyNpcs: ['aliya_jamiyeva', 'veyra_sorn', 'elsbeth_goldmere'],
      emotionalImpact: -0.6,
      salience: 0.84
    });
    if (ev) {
      scarceSettlement.unrest = nextUnrest;
      scarceSettlement.garrisonReadiness = nextReadiness;
      delete lr.crisisBacklogDays[key];
      triggered.push(ev);
    }
  }

  // 3. Legitimacy / Conspiracy Threshold -> Vassal Defiance (fair severity + backlog, atomic cooldown check)
  const eligibleCrisisPolities = Object.values(lr.polityPolitics).filter(
    p => ((p.conspiracyPressure ?? 0) >= 58 || (p.legitimacy ?? 70) <= 44) && !isEventOnCooldown(state, `crisis_${p.polityId}`)
  );
  const selectedPolities = selectFairCrises(
    eligibleCrisisPolities,
    p => `crisis_${p.polityId}`,
    p => (p.conspiracyPressure ?? 0) + Math.max(0, 60 - (p.legitimacy ?? 70))
  );
  for (const { item: crisisPolity, key } of selectedPolities) {
    const conspEv = findEligibleCausalParent(state, {
      allowedTypes: ['AUTONOMOUS_CONSPIRACY_MOVE', 'MILITARY_DEFEAT_SHOCK', 'REGIONAL_SCARCITY_UNREST', 'DIPLOMATIC_PACT_BREACHED'],
      requiredEntities: [crisisPolity.polityId],
      maxAgeDays: 35
    });
    const causeId = conspEv?.id || null;
    const nextLoyalty = clamp((crisisPolity.vassalLoyaltyAvg ?? 70) - 4, 10, 100);
    const ev = appendCausalEvent(state, graph, {
      type: 'LEGITIMACY_CONSPIRACY_CRISIS',
      title: `Conspiracy & Vassal Strain in ${crisisPolity.name}`,
      summary: `${crisisPolity.name} legitimacy (${crisisPolity.legitimacy}%) and conspiracy pressure (${crisisPolity.conspiracyPressure}%) triggered open vassal defiance (Loyalty ${nextLoyalty}%).`,
      causeEventId: causeId,
      attributionStatus: causeId ? 'verified_parent' : 'unresolved_root_cause',
      rootCauses: conspEv ? [conspEv.id, ...(conspEv.rootCauses || []).slice(0, 2)] : [],
      affectedEntities: [crisisPolity.polityId],
      stateMutations: [`polity(${crisisPolity.polityId}).vassalLoyaltyAvg-4`, `polity(${crisisPolity.polityId}).successionRisk=${crisisPolity.successionRisk}`],
      cooldownKey: key,
      cooldownDays: 16,
      originNodeId: crisisPolity.polityId === 'garamov_domain' ? 'blackthorne_keep' : 'valedorn_city',
      notifyNpcs: ['isolde_valemont', 'edric_aldricson', 'cassian_garamov', 'odran_voss'],
      emotionalImpact: -0.55,
      salience: 0.85
    });
    if (ev) {
      crisisPolity.vassalLoyaltyAvg = nextLoyalty;
      delete lr.crisisBacklogDays[key];
      triggered.push(ev);
    }
  }

  // 4. Victorious Commander Ascendant (High Commander Leverage)
  const domainPol = lr.polityPolitics.garamov_domain;
  const cedricLev = domainPol?.commanderLeverage?.cedric_ravenshield ?? 0;
  if (cedricLev >= 64 && !isEventOnCooldown(state, 'cedric_ascendant')) {
    const winEv = findEligibleCausalParent(state, {
      allowedTypes: ['BATTLE_VICTORY_PRESTIGE', 'AUTONOMOUS_LEVERAGE_DEMAND'],
      requiredEntities: ['cedric_ravenshield', 'garamov_domain'],
      maxAgeDays: 45
    });
    const causeId = winEv?.id || null;
    const ev = appendCausalEvent(state, graph, {
      type: 'COMMANDER_LEVERAGE_ASCENDANT',
      title: 'Cedric Ravenshield’s Field Prestige Reshapes Council',
      summary: `Black Banner mobilization and battlefield prestige lifted Cedric Ravenshield’s political leverage to ${cedricLev}%, strengthening Banner bargaining weight.`,
      causeEventId: causeId,
      attributionStatus: causeId ? 'verified_parent' : 'unresolved_root_cause',
      rootCauses: winEv ? [winEv.id] : [],
      affectedEntities: ['cedric_ravenshield', 'garamov_domain'],
      stateMutations: [`commanderLeverage.cedric_ravenshield=${cedricLev}`],
      cooldownKey: 'cedric_ascendant',
      cooldownDays: 25,
      originNodeId: 'blackthorne_keep',
      notifyNpcs: ['cedric_ravenshield', 'aliya_jamiyeva', 'cassian_garamov'],
      emotionalImpact: 0.35,
      salience: 0.78
    });
    if (ev) triggered.push(ev);
  }

  // 5. Regional Agricultural Harvest Failure -> Grain Price Surge -> Export Contraction (fair concurrent handling)
  const eligibleHarvestFailures = Object.values(lr.settlementStates).filter(
    st => (Number(st.harvestYieldRatio ?? 1.0) <= 0.72 || (st.id === 'goldmere' && (st.foodBalanceT ?? 200) <= 150)) &&
      !isEventOnCooldown(state, `harvest_fail_${st.id}`)
  );
  const selectedHarvestFailures = selectFairCrises(
    eligibleHarvestFailures,
    st => `harvest_fail_${st.id}`,
    st => Math.round((1 - Number(st.harvestYieldRatio ?? 1.0)) * 100) + (st.id === 'goldmere' ? 20 : 0)
  );
  for (const { item: failedHarvestSt, key } of selectedHarvestFailures) {
    const grainSpot = state.economy?.marketHistory?.goldmereGrainPrice ?? 18;
    const ev = appendCausalEvent(state, graph, {
      type: 'REGIONAL_HARVEST_FAILURE',
      title: `Poor Harvest Strains Grain Reserves at ${failedHarvestSt.name}`,
      summary: `Harvest yield in ${failedHarvestSt.name} fell to ${Math.round((failedHarvestSt.harvestYieldRatio ?? 0.7) * 100)}%, lifting Goldmere spot grain to ${grainSpot} SM/t and tightening regional supply.`,
      attributionStatus: 'environmental_shock',
      affectedEntities: [failedHarvestSt.id, failedHarvestSt.ownerPolityId, 'route_goldmere_frostgate'],
      affectedDomains: ['economy', 'trade'],
      provenance: 'agricultural_pass',
      stateMutations: [
        `settlement(${failedHarvestSt.id}).harvestYieldRatio=${failedHarvestSt.harvestYieldRatio}`,
        `economy.goldmereGrainPrice=${grainSpot}`
      ],
      cooldownKey: key,
      cooldownDays: 18,
      originNodeId: failedHarvestSt.id,
      notifyNpcs: ['elsbeth_goldmere', 'aliya_jamiyeva', 'veyra_sorn'],
      emotionalImpact: -0.45,
      salience: 0.84
    });
    if (ev) {
      delete lr.crisisBacklogDays[key];
      triggered.push(ev);
    }
  }

  // 6. Corridor Damage / Isolated Supply -> Depot Replenishment Shortfall -> Readiness Deterioration
  const delayPct = Number(state.logistics?.supplyCaravanDelayPct || 0);
  const isolatedDays = Number(state.logistics?.playerParty?.daysIsolated || 0);
  if ((delayPct >= 25 || isolatedDays >= 3) && !isEventOnCooldown(state, 'depot_replenishment_shortfall')) {
    const dmgNode = state.logistics?.damagedSupplyNodeId || state.logistics?.playerParty?.locationId || 'frostgate';
    const causeEv = (delayPct >= 25
      ? findEligibleCausalParent(state, {
          allowedTypes: ['CORRIDOR_INFRASTRUCTURE_DAMAGED'],
          requiredEntities: [dmgNode, 'frostgate', 'blackfen', 'greybridge_cross', 'blackthorne_keep', 'route_goldmere_frostgate'],
          maxAgeDays: 30
        })
      : null) || findEligibleCausalParent(state, {
      allowedTypes: ['CORRIDOR_INFRASTRUCTURE_DAMAGED', 'SIEGE_DECLARED', 'TRADE_ROUTE_DISRUPTED'],
      requiredEntities: [dmgNode, 'frostgate', 'blackfen', 'greybridge_cross', 'blackthorne_keep', 'route_goldmere_frostgate'],
      maxAgeDays: 30
    });
    const ev = appendCausalEvent(state, graph, {
      type: 'DEPOT_REPLENISHMENT_SHORTFALL',
      title: 'Supply Caravan Delays Erode Field Depot Replenishment',
      summary: delayPct >= 25
        ? `Damaged approaches near ${dmgNode} delayed supply caravans by ${delayPct}%, reducing depot stores and increasing Black Banner field fatigue.`
        : `Black Banner column isolated from Domain depots for ${isolatedDays} days, accelerating ration drain and morale attrition.`,
      causeEventId: causeEv?.id || null,
      rootCauses: causeEv ? [causeEv.id, ...(causeEv.rootCauses || []).slice(0, 2)] : [],
      affectedEntities: [dmgNode, 'garamov_domain', 'black_banner'],
      affectedDomains: ['military', 'logistics'],
      provenance: 'military_logistics_pass',
      stateMutations: [
        `logistics.supplyCaravanDelayPct=${delayPct}`,
        `blackBanner.operationalFatigue=${state.logistics?.blackBanner?.operationalFatigue ?? 0}`
      ],
      cooldownKey: 'depot_replenishment_shortfall',
      cooldownDays: 14,
      originNodeId: dmgNode,
      notifyNpcs: ['cedric_ravenshield', 'aliya_jamiyeva', 'edric_stoneward'],
      emotionalImpact: -0.42,
      salience: 0.81
    });
    if (ev) triggered.push(ev);
  }

  // 7. Excessive Taxation -> Household Financial Pressure -> Organized Resistance & Legitimacy Strain
  const taxRate = Number(state.economy?.taxRatePct || 10);
  const pops = Array.isArray(state.economy?.pops) ? state.economy.pops : [];
  const avgPopSat = pops.length ? pops.reduce((s, p) => s + (p.satisfaction ?? 75), 0) / pops.length : 75;
  if (taxRate >= 16 && avgPopSat <= 62 && !isEventOnCooldown(state, 'tax_burden_unrest')) {
    const btSt = lr.settlementStates.blackthorne_keep;
    const nextUnrest = btSt ? clamp(btSt.unrest + 6, 0, 100) : 20;
    const nextLeg = domainPol ? clamp(domainPol.legitimacy - 3, 10, 100) : 75;
    const ev = appendCausalEvent(state, graph, {
      type: 'TAX_BURDEN_UNREST',
      title: 'Heavy Tax Levy Sparks Guild & Commoner Petitions',
      summary: `Sustained ${taxRate}% taxation lowered Domain household satisfaction to ${Math.round(avgPopSat)}%, raising Blackthorne unrest to ${nextUnrest}% and straining legitimacy (${nextLeg}%).`,
      affectedEntities: ['blackthorne_keep', 'garamov_domain'],
      affectedDomains: ['economy', 'politics'],
      provenance: 'politics_stability_pass',
      stateMutations: [
        `settlement(blackthorne_keep).unrest+6`,
        `polity(garamov_domain).legitimacy-3`
      ],
      cooldownKey: 'tax_burden_unrest',
      cooldownDays: 16,
      originNodeId: 'blackthorne_keep',
      notifyNpcs: ['aliya_jamiyeva', 'serella_garamov', 'veyra_sorn'],
      emotionalImpact: -0.38,
      salience: 0.79
    });
    if (ev) {
      if (btSt) btSt.unrest = nextUnrest;
      if (domainPol) domainPol.legitimacy = nextLeg;
      triggered.push(ev);
    }
  }

  // 8. Winter Granaries Distress Evaluation (live-coupled to economy grainStoresT & settlement scarcity)
  const grainStores = Number(state.economy?.grainStoresT ?? 1900);
  const anyScarceSeat = Object.values(lr.settlementStates || {}).some(st => st && ((st.scarcityLevel || 0) >= 25 || (st.unrest || 0) >= 28));
  if (grainStores < 1350 || anyScarceSeat) {
    evaluateVeyraGrainDistress(state);
  }

  return triggered;
}

/**
 * Pass 7: Causal Chronicle & Telemetry Snapshot Pass
 */
export function runChronicleSnapshotPass(state, passStats) {
  const lr = state.livingRealm;
  const day = (state.meta?.totalDaysElapsed || 0) + 1;
  const allNewEvents = [
    ...(passStats.npcEvents || []),
    ...(passStats.causalEvents || [])
  ];

  // Append causally linked entries to state.chronicleLog
  for (const ev of allNewEvents) {
    const rootTitles = (ev.rootCauses || [])
      .map(cid => lookupCausalEventById(state, cid)?.title || cid)
      .slice(0, 2);
    state.chronicleLog.unshift({
      day,
      watch: 'Nightwatch',
      category: 'Living Realm',
      text: `${ev.title} — ${ev.summary}`,
      eventId: ev.id,
      causeEventId: ev.causeEventId,
      rootCauses: rootTitles
    });
  }
  if (state.chronicleLog.length > 140) state.chronicleLog.length = 140;

  lr.lastTickReport = {
    day,
    passesExecuted: [
      '1_season_environment',
      '2_production_economy',
      '3_military_logistics',
      '4_politics_stability',
      '5_epistemic_npc_decisions',
      '6_causal_consequences',
      '7_chronicle_snapshot'
    ],
    disruptedRoutes: passStats.disruptedCount || 0,
    highUnrestSettlements: passStats.highUnrestCount || 0,
    npcDecisionsMade: passStats.decisionsMade || 0,
    causalEventsEmitted: allNewEvents.length,
    dispatchesDelivered: passStats.deliveredCount || 0,
    governedActiveCrises: passStats.governedPass?.activeCrisisCount ?? 0,
    supplyLineIntact: Boolean(passStats.supplyLineIntact)
  };

  return lr.lastTickReport;
}

/**
 * Master Deterministic 7-Pass Daily Orchestrator
 */
export function runLivingRealmDailyPasses(state, graph, rng, options = {}) {
  if (!state.livingRealm) {
    state.livingRealm = createInitialLivingRealmState(graph, state.economy, state.logistics, state.politics);
  }
  const lr = state.livingRealm;
  lr.tickCounter = (lr.tickCounter || 0) + 1;
  if (graph && typeof graph.clearDailyPathCache === 'function') {
    graph.clearDailyPathCache();
  }

  if (!options.seasonAlreadyApplied) {
    applySeasonEnvironmentPass(state);
  }
  const ecoPass = runProductionEconomyPass(state, graph);
  const milPass = runMilitaryLogisticsPass(state, graph);
  const polPass = runPoliticsStabilityPass(state);
  const npcPass = runAutonomousNpcDecisionPass(state, graph, rng);
  const lifePass = runCharacterLifeDailyPass(state, graph, rng);
  const socialPass = runNpcSocialSimulationPass(state, graph, rng);
  const governedPass = tickGovernedContinentDaily(state, graph, rng);
  const causalEvents = runCausalConsequencePass(state, graph);
  tickCassianEspionageLoopDaily(state, graph);
  const proactiveAudiences = evaluateProactiveAudiences(state);
  const newCoalition = runOffScreenRivalCoalitionPass(state);

  return runChronicleSnapshotPass(state, {
    disruptedCount: ecoPass.disruptedCount,
    supplyLineIntact: milPass.supplyLineIntact,
    highUnrestCount: polPass.highUnrestCount,
    deliveredCount: npcPass.deliveredCount,
    decisionsMade: npcPass.decisionsMade,
    npcEvents: npcPass.emittedEvents,
    characterLifeUpdates: lifePass.updatedCount,
    socialEncounters: socialPass.encountersCount,
    governedPass,
    causalEvents,
    proactiveAudiencesCount: proactiveAudiences.length
  });
}

/**
 * Phase 3 — Proactive NPC-Initiated Audiences (Offline-Resilient Cast Agency).
 * Scans living NPCs' grievances, trust fractures, overdue promises, rumor distortions,
 * and severe local crises; queues grounded audience requests so characters seek Eldar out.
 */
export function evaluateProactiveAudiences(state) {
  const lr = state?.livingRealm;
  if (!lr) return [];
  const currentDay = Math.max(1, Number(state.meta?.totalDaysElapsed || 0) + 1);
  const memories = state.npcMemories || {};
  const lives = lr.characterLives || {};
  const audiences = [];

  for (const ch of ALL_COGNITIVE_NPCS) {
    if (ch.id === 'eldar_garamov' || isDeceasedHistoricalCharacter(ch)) continue;
    const mem = memories[ch.id];
    const life = lives[ch.id];
    if (!mem || life?.tier === 'historical_record') continue;

    const epistemic = getNpcEpistemicView(state, ch.id);
    const overdue = (mem.episodic || []).find(ep =>
      String(ep.kind || '').toUpperCase() === 'PROMISE' &&
      !ep.resolved &&
      Number.isFinite(Number(ep.dueDay)) &&
      currentDay > Number(ep.dueDay)
    );

    if (overdue) {
      audiences.push({
        id: `aud_promise_${ch.id}_d${currentDay}`,
        characterId: ch.id,
        characterName: ch.name,
        polityId: ch.polityId,
        locationId: life?.locationId || ch.locationId || 'blackthorne_keep',
        reasonType: 'overdue_pledge',
        epistemicTag: 'WITNESSED',
        urgency: 92,
        day: currentDay,
        headline: `${ch.name} demands answer on an overdue pledge`,
        summary: `A sworn commitment ("${String(overdue.summary || 'Compact pledge').slice(0, 90)}") passed Day ${overdue.dueDay} unfulfilled.`
      });
      continue;
    }

    const resentment = Number(mem.resentment ?? 8);
    const trust = Number(mem.trust ?? 50);
    if (resentment >= 52) {
      audiences.push({
        id: `aud_grievance_${ch.id}_d${currentDay}`,
        characterId: ch.id,
        characterName: ch.name,
        polityId: ch.polityId,
        locationId: life?.locationId || ch.locationId || 'blackthorne_keep',
        reasonType: 'grievance_redress',
        epistemicTag: 'WITNESSED',
        urgency: 75 + Math.min(20, Math.round(resentment - 52)),
        day: currentDay,
        headline: `${ch.name} seeks urgent audience over mounting grievance`,
        summary: `Resentment reached ${Math.round(resentment)}/100; ${ch.name} warns that silence will cost political backing.`
      });
    } else if (trust <= 36 && (ch.polityId === 'garamov_domain' || ch.role === 'elector')) {
      audiences.push({
        id: `aud_trust_${ch.id}_d${currentDay}`,
        characterId: ch.id,
        characterName: ch.name,
        polityId: ch.polityId,
        locationId: life?.locationId || ch.locationId || 'blackthorne_keep',
        reasonType: 'loyalty_clarification',
        epistemicTag: 'WITNESSED',
        urgency: 72,
        day: currentDay,
        headline: `${ch.name} requests private counsel on fractured trust`,
        summary: `Trust fell to ${Math.round(trust)}/100; ${ch.name} asks for written assurances before committing further.`
      });
    } else if (epistemic?.knownRumors?.length > 0 && ch.polityId === 'garamov_domain') {
      const r = epistemic.knownRumors[0];
      audiences.push({
        id: `aud_rumor_${ch.id}_d${currentDay}`,
        characterId: ch.id,
        characterName: ch.name,
        polityId: ch.polityId,
        locationId: life?.locationId || ch.locationId || 'blackthorne_keep',
        reasonType: 'rumor_verification',
        epistemicTag: 'HEARSAY',
        urgency: 58,
        day: currentDay,
        headline: `${ch.name} brings an unverified courier rumor`,
        summary: `Hearsay report (${Math.round((r.confidence ?? 0.55) * 100)}% certainty): ${String(r.summary || 'Unverified movement on the roads').slice(0, 110)}`
      });
    }
  }

  audiences.sort((a, b) => b.urgency - a.urgency || a.characterId.localeCompare(b.characterId));
  lr.pendingAudiences = audiences.slice(0, 4);
  return lr.pendingAudiences;
}

// ============================================================================
// LIVING WORLD II — FULL-CAST CHARACTER LIFE, PHYSICAL PRESENCE & SOCIAL ENGINE
// ============================================================================

export function resolveTimeBlockForHour(hour = 6) {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  if (h >= 6 && h < 12) return 'dawn';
  if (h >= 12 && h < 17) return 'midday';
  if (h >= 17 && h < 21) return 'dusk';
  return 'night';
}

function resolveCanonicalValidNode(graph, candidateId, fallbackId = 'valedorn_city') {
  if (candidateId && graph?.getNode?.(candidateId)) return candidateId;
  if (candidateId && CANON_SETTLEMENTS.some(s => s.id === candidateId)) return candidateId;
  return fallbackId;
}

export function createInitialCharacterLivesState(graph, npcAgents = {}) {
  const lives = {};
  for (let i = 0; i < ALL_COGNITIVE_NPCS.length; i++) {
    const ch = ALL_COGNITIVE_NPCS[i];
    const isEldar = ch.id === 'eldar_garamov';
    const isDeceased = isDeceasedHistoricalCharacter(ch);
    const isStrategic = Boolean(npcAgents?.[ch.id]);
    const tier = isEldar
      ? 'player_sovereign'
      : isDeceased
        ? 'historical_record'
        : isStrategic
          ? 'strategic_actor'
          : 'independent_character';
    const cognitive = buildCharacterCognitiveIdentity(ch, {});
    const schedule = buildIndividualCharacterSchedule(ch, {}, cognitive);
    const homeLocationId = resolveCanonicalValidNode(
      graph,
      npcAgents?.[ch.id]?.locationId || ch.locationId,
      ch.polityId === 'garamov_domain' ? 'blackthorne_keep' : 'valedorn_city'
    );
    const dawnBlock = schedule.find(b => b.timeBlock === 'dawn') || schedule[0] || {
      timeBlock: 'dawn',
      activity: 'Morning Duties',
      purpose: 'Attend to daily obligations.',
      availability: 'available',
      obligation: 'Stewardship of office'
    };

    lives[ch.id] = {
      id: ch.id,
      name: ch.name,
      role: ch.role || 'official',
      polityId: ch.polityId || 'independent',
      archetype: cognitive.archetype,
      tier,
      autonomouslyControlled: !isEldar && !isDeceased,
      homeLocationId,
      locationId: homeLocationId,
      lastKnownLocationId: homeLocationId,
      intendedDestinationId: null,
      travelStatus: isEldar ? 'player_controlled' : isDeceased ? 'archived' : 'stationary',
      travelRoute: [],
      travelProgressKm: 0,
      travelNextLegKm: 0,
      travelPurpose: null,
      travelEscortIds: [],
      visitStayUntilDay: 0,
      schedule,
      currentTimeBlock: 'dawn',
      currentActivity: dawnBlock.activity,
      currentPurpose: dawnBlock.purpose || '',
      currentObligation: dawnBlock.obligation || '',
      availability: isEldar ? 'player_controlled' : isDeceased ? 'deceased_historical' : (dawnBlock.availability || 'available'),
      interruptedBy: null,
      lastCompletedActivity: null,
      emotionalState: isDeceased ? 'archived' : (ch.personality?.paranoia >= 70 ? 'vigilant' : ch.personality?.ambition >= 75 ? 'driven' : 'composed'),
      recentActivities: [],
      socialEncounters: [],
      personalHistory: isDeceased
        ? []
        : [
          {
            id: `ph_open_${ch.id}`,
            day: 1,
            epistemicKind: (ch.polityId === 'valedorn' || homeLocationId === 'valedorn_city' || homeLocationId === 'valedorn') ? 'direct_experience' : 'direct_experience',
            category: 'world_turning_point',
            summary: ch.polityId === 'garamov_domain'
              ? `Stood Dawn Watch at ${homeLocationId.replace(/_/g, ' ')} under the closed 565 km frontier before southern couriers reached Frostgate.`
              : (ch.polityId === 'valedorn' || homeLocationId === 'valedorn_city' || homeLocationId === 'valedorn')
                ? `Witnessed the Dawn Watch bells in Valedorn announcing King Aldric III's death and the High Throne vacancy.`
                : `Kept late-autumn duties at ${homeLocationId.replace(/_/g, ' ')}, awaiting sealed couriers from Valedorn.`,
            source: (ch.polityId === 'valedorn' || homeLocationId === 'valedorn_city' || homeLocationId === 'valedorn') ? 'Witnessed at Valedorn' : 'Local Seat Watch',
            involvedIds: []
          }
        ],
      personalCommitments: [],
      staggerBucket: i % 5,
      lastUpdatedDay: 1
    };
  }
  return lives;
}

export function recordCharacterPersonalHistory(state, charId, entry = {}) {
  const life = state?.livingRealm?.characterLives?.[charId];
  if (!life || life.tier === 'historical_record' || !entry.summary) return null;
  if (!Array.isArray(life.personalHistory)) life.personalHistory = [];
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const summary = String(entry.summary).slice(0, 220);
  if (life.personalHistory.some(h => h.summary === summary && Math.abs((h.day || 0) - currentDay) <= 2)) {
    return null;
  }
  const rec = {
    id: entry.id || `ph_d${currentDay}_${charId}_${life.personalHistory.length + 1}`,
    day: entry.day ?? currentDay,
    epistemicKind: entry.epistemicKind || 'direct_experience', // direct_experience | verified_knowledge | rumor | private_knowledge
    category: entry.category || 'personal_event',
    summary,
    source: entry.source || (entry.epistemicKind === 'direct_experience' ? 'Firsthand Experience' : 'Verified Report'),
    involvedIds: Array.isArray(entry.involvedIds) ? entry.involvedIds.slice(0, 4) : []
  };
  life.personalHistory.unshift(rec);
  if (life.personalHistory.length > 12) life.personalHistory.length = 12;
  return rec;
}

function buildPolityConditionFlags(state) {
  const lr = state?.livingRealm;
  const disruptedPolities = new Set();
  const disruptedNodes = new Set();
  for (const r of (lr?.tradeRoutes || [])) {
    if (r.status === 'disrupted' || r.status === 'blockaded') {
      for (const n of (r.nodes || [])) disruptedNodes.add(n);
      if (r.criticalForDomain) disruptedPolities.add('garamov_domain');
      if (r.nodes?.includes('goldmere')) disruptedPolities.add('valedorn');
      if (r.nodes?.includes('rimegard')) disruptedPolities.add('garam');
      if (r.nodes?.includes('tiravel')) disruptedPolities.add('ordel');
    }
  }
  const warPolities = new Set();
  const postures = state?.politics?.factionPostures || {};
  for (const [pid, pos] of Object.entries(postures)) {
    if (pos?.lastActionCategory === 'military' || Number(pos?.readiness || 0) >= 0.84) {
      warPolities.add(pid);
    }
  }
  for (const p of (lr?.diplomaticPacts || [])) {
    if (p.status === 'active' && (p.type === 'war' || p.type === 'hostility')) {
      for (const party of (p.parties || [])) warPolities.add(party);
    }
  }
  const valedornLegit = lr?.polityPolitics?.valedorn?.legitimacy ?? 52;
  const domainAlert = Boolean(
    state?.politics?.frontierAlert ||
    (lr?.polityPolitics?.garamov_domain?.conspiracyPressure ?? 0) >= 55 ||
    (state?.politics?.cassianInquiry?.stage && state.politics.cassianInquiry.stage !== 'latent')
  );
  const regencyActive = Boolean(state?.politics?.regencyActive || (state?.meta?.daysOutsideDomain || 0) >= 14);
  const veiledExposed = Boolean(state?.politics?.veiledCourtExposed);
  return {
    disruptedPolities,
    disruptedNodes,
    warPolities,
    successionCrisis: valedornLegit <= 55,
    domainAlert,
    regencyActive,
    veiledExposed
  };
}

export function evaluateDynamicScheduleForCharacter(state, life, hour = null, cachedFlags = null) {
  if (!life || life.tier === 'historical_record') return null;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const timeBlock = resolveTimeBlockForHour(hour ?? state.meta?.hour ?? 6);
  const baseBlock = (life.schedule || []).find(b => b.timeBlock === timeBlock) || life.schedule?.[0] || {
    timeBlock,
    activity: 'Stewardship & Correspondence',
    locationId: life.homeLocationId,
    purpose: 'Attend to daily responsibilities.',
    participants: [],
    availability: 'available',
    obligation: 'Institutional duty',
    interruptionTriggers: []
  };

  if (life.tier === 'player_sovereign') {
    const ppNode = state?.logistics?.playerParty?.currentNodeId || 'blackthorne_keep';
    life.locationId = ppNode;
    life.lastKnownLocationId = ppNode;
    life.currentTimeBlock = timeBlock;
    life.currentActivity = baseBlock.activity;
    life.currentPurpose = baseBlock.purpose;
    life.currentObligation = baseBlock.obligation;
    life.availability = 'player_controlled';
    life.travelStatus = 'player_controlled';
    life.lastUpdatedDay = currentDay;
    return life;
  }

  const prevActivity = life.currentActivity;
  const flags = cachedFlags || buildPolityConditionFlags(state);
  const polPol = state?.livingRealm?.polityPolitics?.[life.polityId] || {};
  const triggers = new Set(baseBlock.interruptionTriggers || []);

  // Priority 1: Active Physical Travel overrides static routine
  if (life.travelStatus === 'traveling' && life.intendedDestinationId) {
    const destName = CANON_SETTLEMENTS.find(s => s.id === life.intendedDestinationId)?.name || life.intendedDestinationId.replace(/_/g, ' ');
    life.currentTimeBlock = timeBlock;
    life.currentActivity = `In Transit to ${destName}${life.travelPurpose ? ` (${life.travelPurpose})` : ''}`;
    life.currentPurpose = life.travelPurpose || `Journeying along established roads to ${destName}.`;
    life.availability = 'unavailable_travel';
    life.interruptedBy = {
      trigger: 'active_travel',
      reason: `Traveling to ${destName}`,
      sinceDay: life.interruptedBy?.trigger === 'active_travel' ? life.interruptedBy.sinceDay : currentDay,
      overrideActivity: life.currentActivity
    };
    if (prevActivity && prevActivity !== life.currentActivity) {
      life.lastCompletedActivity = prevActivity;
    }
    life.lastUpdatedDay = currentDay;
    return life;
  }

  // Priority 2: Real Campaign Crises dynamically alter character schedule
  let interruption = null;
  if (life.id === 'aliya_jamiyeva' && flags.regencyActive) {
    interruption = {
      trigger: 'regency_duty',
      reason: 'Standing Regency Writ active while Eldar campaigns outside the Domain',
      overrideActivity: 'Civil Regent Chancery — Directing Domain Granaries, Courts & Frontier Writs',
      overridePurpose: 'Exercise lawful civil regency of Blackthorne Keep during Eldar’s absence.',
      availability: 'busy_audience_by_writ',
      emotionalState: 'resolute'
    };
  } else if (triggers.has('conspiracy_alert') && ((polPol.conspiracyPressure || 0) >= 58 || flags.veiledExposed || (life.polityId === 'garamov_domain' && flags.domainAlert))) {
    interruption = {
      trigger: 'conspiracy_alert',
      reason: 'Elevated cipher and conspiracy pressure in realm chanceries',
      overrideActivity: 'Emergency Counter-Conspiracy Audit & Sealed Informant Interrogation',
      overridePurpose: 'Trace compromised seals and protect institutional security.',
      availability: 'busy_audience_by_writ',
      emotionalState: 'vigilant'
    };
  } else if (triggers.has('trade_disruption') && (flags.disruptedNodes.has(life.locationId) || flags.disruptedNodes.has(life.homeLocationId) || flags.disruptedPolities.has(life.polityId))) {
    interruption = {
      trigger: 'trade_disruption',
      reason: 'Disrupted winter trade corridor threatening grain and silver flow',
      overrideActivity: 'Crisis Convoy Rerouting & Emergency Granary Tally',
      overridePurpose: 'Secure road escorts and renegotiate stalled winter deliveries.',
      availability: 'busy_audience_by_writ',
      emotionalState: 'strained'
    };
  } else if (triggers.has('frontier_alert') && (flags.domainAlert || flags.warPolities.has(life.polityId))) {
    interruption = {
      trigger: 'frontier_alert',
      reason: 'Heightened frontier readiness and border patrol alert',
      overrideActivity: 'Forward Watch-Station Inspection & Perimeter Readiness Drill',
      overridePurpose: 'Reinforce exposed watch posts and verify sealed crossings.',
      availability: 'field_duty',
      emotionalState: 'alert'
    };
  } else if (triggers.has('war_crisis') && flags.warPolities.has(life.polityId)) {
    interruption = {
      trigger: 'war_crisis',
      reason: 'Active military mobilization or heightened hostilities',
      overrideActivity: 'War-Room Muster & Threatened Garrison Logistics Review',
      overridePurpose: 'Coordinate supply wagons, winter forage, and defensive deployments.',
      availability: 'field_duty',
      emotionalState: 'tense'
    };
  } else if (triggers.has('religious_dispute') && ((polPol.legitimacy || 70) < 58 || (polPol.unrest || 15) >= 35)) {
    interruption = {
      trigger: 'religious_dispute',
      reason: 'Institutional and doctrinal dispute across regional parishes',
      overrideActivity: 'Extraordinary Chapter Synod & Canonical Mediation',
      overridePurpose: 'Defend ecclesiastical authority and calm parish unrest.',
      availability: 'busy_audience_by_writ',
      emotionalState: 'stern'
    };
  } else if (triggers.has('succession_crisis') && flags.successionCrisis && (life.role === 'elector' || life.role === 'claimant' || life.polityId === 'valedorn')) {
    interruption = {
      trigger: 'succession_crisis',
      reason: 'Contested High Throne interregnum in Valedorn (4 of 7 Electors unresolved)',
      overrideActivity: 'Urgent Electoral Caucus & Compact Precedent Bargaining',
      overridePurpose: 'Test rival claims and secure binding guarantees before winter locks roads.',
      availability: 'busy_audience_by_writ',
      emotionalState: 'calculating'
    };
  }

  life.currentTimeBlock = timeBlock;
  if (interruption) {
    life.currentActivity = interruption.overrideActivity;
    life.currentPurpose = interruption.overridePurpose;
    life.currentObligation = baseBlock.obligation;
    life.availability = interruption.availability;
    life.emotionalState = interruption.emotionalState;
    const sameTrigger = life.interruptedBy?.trigger === interruption.trigger;
    life.interruptedBy = {
      trigger: interruption.trigger,
      reason: interruption.reason,
      sinceDay: sameTrigger ? life.interruptedBy.sinceDay : currentDay,
      overrideActivity: interruption.overrideActivity
    };
  } else {
    life.currentActivity = baseBlock.activity;
    life.currentPurpose = baseBlock.purpose;
    life.currentObligation = baseBlock.obligation;
    life.availability = life.travelStatus === 'visiting' ? 'busy_audience_by_writ' : (baseBlock.availability || 'available');
    life.interruptedBy = null;
  }

  if (prevActivity && prevActivity !== life.currentActivity) {
    life.lastCompletedActivity = prevActivity;
    if (!Array.isArray(life.recentActivities)) life.recentActivities = [];
    life.recentActivities.unshift({
      day: currentDay,
      timeBlock,
      locationId: life.locationId,
      activity: life.currentActivity,
      interruptedBy: life.interruptedBy?.trigger || null
    });
    if (life.recentActivities.length > 8) life.recentActivities.length = 8;
  }
  life.lastUpdatedDay = currentDay;
  return life;
}

/**
 * Initiate route-validated physical travel for an autonomous character along ProvinceGraph.
 * Respects Closed-Frontier Law, never teleports, and refuses to move Eldar or deceased figures.
 */
export function initiateCharacterTravel(state, graph, charId, destinationNodeId, options = {}) {
  const lr = state?.livingRealm;
  const life = lr?.characterLives?.[charId];
  if (!life || !life.autonomouslyControlled || life.tier === 'player_sovereign' || life.tier === 'historical_record') {
    return { ok: false, reason: 'character_not_autonomous' };
  }
  if (!destinationNodeId || destinationNodeId === life.locationId) {
    return { ok: false, reason: 'already_at_destination' };
  }
  if (!graph || typeof graph.findPath !== 'function') {
    return { ok: false, reason: 'missing_world_graph' };
  }
  const hasDomainPermit = Boolean(options.hasDomainPermit || life.polityId === 'garamov_domain');
  const plan = graph.findPath(life.locationId, destinationNodeId, {
    polityId: life.polityId,
    hasDomainPermit,
    isWinter: Boolean(state?.weather?.isWinter)
  });
  if (!plan || !Array.isArray(plan.path) || plan.path.length < 2) {
    return { ok: false, reason: 'no_lawful_route' };
  }
  if (plan.violatesClosedFrontier && !hasDomainPermit) {
    return { ok: false, reason: 'blocked_by_closed_frontier' };
  }

  const nextNode = plan.path[1];
  const legKm = Math.max(18, computeDistanceKm(graph, life.locationId, nextNode) || 55);
  life.intendedDestinationId = destinationNodeId;
  life.travelRoute = plan.path.slice(1);
  life.travelProgressKm = 0;
  life.travelNextLegKm = legKm;
  life.travelStatus = 'traveling';
  life.travelPurpose = options.purpose || 'Diplomatic or institutional mission';
  life.travelEscortIds = Array.isArray(options.escortIds) ? options.escortIds.slice(0, 3) : [];
  life.availability = 'unavailable_travel';
  life.visitStayUntilDay = Number(options.stayDays || 3);

  const destName = graph.getNode?.(destinationNodeId)?.name || destinationNodeId;
  recordCharacterPersonalHistory(state, charId, {
    epistemicKind: 'direct_experience',
    category: 'travel_departure',
    summary: `Departed ${graph.getNode?.(life.locationId)?.name || life.locationId} for ${destName} (${life.travelPurpose}).`,
    source: 'Personal Travel Log',
    involvedIds: life.travelEscortIds
  });

  evaluateDynamicScheduleForCharacter(state, life);
  return { ok: true, route: plan.path, totalKm: plan.totalKm };
}

export function advanceCharacterTravelDaily(state, graph, life) {
  if (!life || !life.autonomouslyControlled) return false;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;

  if (life.travelStatus === 'visiting' && life.locationId !== life.homeLocationId) {
    if (currentDay >= (life.visitStayUntilDay || 0)) {
      initiateCharacterTravel(state, graph, life.id, life.homeLocationId, {
        purpose: 'Returning to seat of office',
        stayDays: 0
      });
    }
    return false;
  }

  if (life.travelStatus !== 'traveling' || !Array.isArray(life.travelRoute) || life.travelRoute.length === 0) {
    return false;
  }

  const dailyRideKm = state?.weather?.isWinter ? 46 : 64;
  life.travelProgressKm = (life.travelProgressKm || 0) + dailyRideKm;
  let moved = false;

  while (life.travelRoute.length > 0 && life.travelProgressKm >= Math.max(18, life.travelNextLegKm || 55)) {
    life.travelProgressKm -= Math.max(18, life.travelNextLegKm || 55);
    const nextNodeId = life.travelRoute.shift();
    if (!nextNodeId) break;
    life.locationId = nextNodeId;
    life.lastKnownLocationId = nextNodeId;
    if (state.livingRealm?.npcAgents?.[life.id]) {
      state.livingRealm.npcAgents[life.id].locationId = nextNodeId;
    }
    moved = true;

    if (life.travelRoute.length > 0) {
      life.travelNextLegKm = Math.max(18, computeDistanceKm(graph, life.locationId, life.travelRoute[0]) || 55);
    } else {
      const arrivedAtHome = life.locationId === life.homeLocationId;
      const arrivedName = graph?.getNode?.(life.locationId)?.name || life.locationId;
      life.travelStatus = arrivedAtHome ? 'stationary' : 'visiting';
      life.visitStayUntilDay = arrivedAtHome ? 0 : currentDay + Math.max(2, Number(life.visitStayUntilDay || 3));
      life.intendedDestinationId = null;
      life.travelProgressKm = 0;
      life.travelNextLegKm = 0;
      life.availability = arrivedAtHome ? 'available' : 'busy_audience_by_writ';
      recordCharacterPersonalHistory(state, life.id, {
        epistemicKind: 'direct_experience',
        category: 'travel_arrival',
        summary: `Arrived at ${arrivedName}${life.travelPurpose ? ` for ${life.travelPurpose}` : ''}.`,
        source: 'Personal Travel Log',
        involvedIds: life.travelEscortIds || []
      });
      life.travelPurpose = null;
      life.travelEscortIds = [];
      break;
    }
  }
  return moved;
}

const AUTONOMOUS_TRAVEL_CIRCUITS = Object.freeze({
  elsbeth_goldmere: { dest: 'valedorn_city', purpose: 'Electoral grain contract negotiations', minDay: 4, interval: 18 },
  cedric_ravenshield: { dest: 'frostgate', purpose: 'Frostgate Citadel garrison inspection', minDay: 3, interval: 14 },
  hadrik_stonehand: { dest: 'blackthorne_keep', purpose: 'Closed-Frontier watch-station audit', minDay: 6, interval: 16 },
  odran_voss: { dest: 'frostgate', purpose: 'Exchange Yard cipher & manifest inspection', minDay: 5, interval: 15 },
  othmar_veyrmark: { dest: 'valedorn_city', purpose: 'Compact neutrality arbitration session', minDay: 7, interval: 20 },
  mirelle_ashcombe: { dest: 'goldmere', purpose: 'Blackfen causeway escort coordination', minDay: 3, interval: 14 },
  oswin_ironholt: { dest: 'valedorn_city', purpose: 'Ironvale steel charter verification', minDay: 8, interval: 19 },
  hadran_keld: { dest: 'the_monolith', purpose: 'Monolith winter garrison supply inspection', minDay: 4, interval: 15 },
  // Generation II Extended Inter-Keep Officer, Warden & Rival Claimant Circuits
  kael_draven: { dest: 'greybridge', purpose: 'Black Banner western arch patrol & bridge watch inspection', minDay: 4, interval: 12 },
  aldwin_crowe: { dest: 'widows_notch', purpose: 'Condemned sealfort perimeter security audit', minDay: 6, interval: 16 },
  seraphine_ashford: { dest: 'rimewatch_fort', purpose: 'Alpine signal-beacon readiness inspection', minDay: 5, interval: 14 },
  lucien_veyne: { dest: 'frostgate', purpose: 'Frontier envoy reception & Compact legal briefing', minDay: 7, interval: 15 },
  odran_voss: { dest: 'frostgate_outer_hall', purpose: 'Courier seal verification & cipher ledger audit', minDay: 5, interval: 13 },
  harlan_wycliffe: { dest: 'blackthorne_keep', purpose: 'Ironvein quarterly steel & winter-coal tally report', minDay: 9, interval: 18 },
  hadrik_stonehand: { dest: 'grimwater', purpose: 'Grimwater mill grain-escort & crossing audit', minDay: 8, interval: 17 },
  elsbeth_goldmere: { dest: 'blackfen', purpose: 'Goldmere grain convoy escort & causeway toll parley', minDay: 6, interval: 16 },
  roderic_vael: { dest: 'ironholt', purpose: 'Iron-corridor military coalition muster', minDay: 7, interval: 18 },
  severic_nhal: { dest: 'goldmere', purpose: 'Unmarked Veiled Court intermediary dispatch', minDay: 8, interval: 19 },
  mahir_qadren: { dest: 'valedorn_city', purpose: 'Ashen Imperial customs delegation', minDay: 9, interval: 21 },
  caelia_varden: { dest: 'silvercross', purpose: 'Avarran pass-toll arbitration', minDay: 10, interval: 20 },
  haakon_greywake: { dest: 'tiravel', purpose: 'Skeld winter salt-fish harbour trade charter', minDay: 11, interval: 22 },
  garran_veld: { dest: 'silvercross', purpose: 'Thornwald timber caravan escort', minDay: 10, interval: 19 }
});

/**
 * Generation II — Off-Screen Rival Coalition & Factional Plotting Pass.
 * Rival claimants and Veiled Court operators evaluate shared interests when co-located
 * or allied, logging real geopolitical counter-blocs even without Eldar's presence.
 */
export function runOffScreenRivalCoalitionPass(state) {
  const lr = state?.livingRealm;
  if (!lr) return null;
  const currentDay = Math.max(1, Number(state.meta?.totalDaysElapsed || 0) + 1);
  if (currentDay % 10 !== 0) return null;
  if (!Array.isArray(lr.rivalCoalitions)) lr.rivalCoalitions = [];
  const valLegit = Number(lr.polityPolitics?.valedorn?.legitimacy ?? 52);
  const eldarElectors = (state.politics?.electors || []).filter(e => e.leaning === 'eldar_garamov').length;

  if (eldarElectors >= 2 && !lr.rivalCoalitions.some(c => c.id === 'coalition_iron_lion')) {
    const entry = {
      id: 'coalition_iron_lion',
      day: currentDay,
      members: ['roderic_vael', 'isolde_valemont'],
      title: 'Iron-Lion Electoral Counter-Bloc',
      summary: 'Alarmed by House Garamov’s growing Electoral momentum, Iron Duke Roderic Vael and Queen-Regent Isolde coordinate Valedorn chancery lobbying.'
    };
    lr.rivalCoalitions.unshift(entry);
    return entry;
  }
  if (valLegit < 48 && !lr.rivalCoalitions.some(c => c.id === 'coalition_veiled_customs')) {
    const entry = {
      id: 'coalition_veiled_customs',
      day: currentDay,
      members: ['severic_nhal', 'darius_varkhan'],
      title: 'Ashen–Veiled Customs Leverage Channel',
      summary: 'Exploiting Valedorn’s low legitimacy, Veiled Court intermediaries and Aurevannis customs agents squeeze southern grain corridors.'
    };
    lr.rivalCoalitions.unshift(entry);
    return entry;
  }
  return null;
}

export function runCharacterLifeDailyPass(state, graph, rng = null) {
  const lr = state?.livingRealm;
  if (!lr) return { updatedCount: 0, movedCount: 0 };
  if (!lr.characterLives || typeof lr.characterLives !== 'object') {
    lr.characterLives = createInitialCharacterLivesState(graph, lr.npcAgents);
  }
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const hour = state.meta?.hour ?? 6;
  const flags = buildPolityConditionFlags(state);
  let updatedCount = 0;
  let movedCount = 0;

  for (const life of Object.values(lr.characterLives)) {
    if (!life || life.tier === 'historical_record') continue;

    // Sync Eldar read-only from player party (never autonomously operated)
    if (life.tier === 'player_sovereign') {
      evaluateDynamicScheduleForCharacter(state, life, hour, flags);
      continue;
    }

    // Advance ongoing route-validated travel every day
    if (life.travelStatus === 'traveling' || life.travelStatus === 'visiting') {
      if (advanceCharacterTravelDaily(state, graph, life)) {
        movedCount++;
      }
      evaluateDynamicScheduleForCharacter(state, life, hour, flags);
      updatedCount++;
      continue;
    }

    // Sync strategic actor locations if moved externally
    const agentLoc = lr.npcAgents?.[life.id]?.locationId;
    if (agentLoc && agentLoc !== life.locationId && life.travelStatus === 'stationary') {
      life.locationId = agentLoc;
      life.lastKnownLocationId = agentLoc;
    }

    // Trigger purposeful, route-valid travel missions on deterministic schedule
    const circuit = AUTONOMOUS_TRAVEL_CIRCUITS[life.id];
    if (
      circuit &&
      currentDay >= circuit.minDay &&
      (currentDay - circuit.minDay) % circuit.interval === 0 &&
      life.locationId === life.homeLocationId &&
      life.travelStatus === 'stationary'
    ) {
      const res = initiateCharacterTravel(state, graph, life.id, circuit.dest, {
        purpose: circuit.purpose,
        stayDays: 3
      });
      if (res.ok) {
        updatedCount++;
        continue;
      }
    }

    // Staggered daily evaluation for supporting cast (strategic actors + bucket-matched supporting cast + crisis-triggered)
    const isStaggeredTurn = life.tier === 'strategic_actor' || (currentDay % 5 === life.staggerBucket) || currentDay <= 2;
    if (isStaggeredTurn) {
      evaluateDynamicScheduleForCharacter(state, life, hour, flags);
      updatedCount++;
    }
  }

  return { updatedCount, movedCount };
}

function classifySocialInteraction(edgeAB, edgeBA, lifeA, lifeB, flags) {
  const trustAB = edgeAB?.trust ?? 50;
  const trustBA = edgeBA?.trust ?? 50;
  const rivalryAB = edgeAB?.rivalry ?? 25;
  const rivalryBA = edgeBA?.rivalry ?? 25;
  const maxRivalry = Math.max(rivalryAB, rivalryBA);
  const avgTrust = (trustAB + trustBA) * 0.5;

  if (maxRivalry >= 62 || avgTrust <= 32) {
    return {
      kind: 'disagreement',
      label: 'Tense Dispute',
      deltaAB: { trust: -2, rivalry: +3 },
      deltaBA: { trust: -3, rivalry: +2 },
      significant: maxRivalry >= 72
    };
  }
  if (flags.disruptedPolities.has(lifeA.polityId) || flags.disruptedPolities.has(lifeB.polityId)) {
    if (lifeA.archetype === 'mercantile' || lifeB.archetype === 'mercantile' || lifeA.polityId === lifeB.polityId) {
      return {
        kind: 'assistance_request',
        label: 'Emergency Supply Coordination',
        deltaAB: { trust: +2, respect: +2 },
        deltaBA: { trust: +1, respect: +2 },
        significant: false
      };
    }
  }
  if (avgTrust >= 64) {
    return {
      kind: 'cooperation',
      label: 'Strategic Counsel & Pact Alignment',
      deltaAB: { trust: +2, loyalty: +1, respect: +1 },
      deltaBA: { trust: +1, loyalty: +1, respect: +2 },
      significant: false
    };
  }
  if (lifeA.archetype === 'spymaster' || lifeB.archetype === 'spymaster') {
    return {
      kind: 'cautious_probe',
      label: 'Guarded Information Exchange',
      deltaAB: { respect: +1, trust: 0 },
      deltaBA: { respect: +1, rivalry: +1 },
      significant: false
    };
  }
  return {
    kind: 'negotiation',
    label: 'Measured Diplomatic Parley',
    deltaAB: { respect: +1, trust: trustAB >= 50 ? +1 : -1 },
    deltaBA: { respect: +1, trust: trustBA >= 50 ? +1 : 0 },
    significant: false
  };
}

/**
 * Authentic NPC-to-NPC Social Intelligence Pass:
 * Runs strictly between co-located living characters (or established diplomatic channel pairs),
 * mutates directed relationships asymmetrically, exchanges genuinely known epistemic facts,
 * and logs bounded personal history & causal events without omniscient leaks.
 */
export function runNpcSocialSimulationPass(state, graph, rng = null) {
  const lr = state?.livingRealm;
  if (!lr || !lr.characterLives) return { encountersCount: 0, encounters: [] };
  if (!Array.isArray(lr.socialEncounterLog)) lr.socialEncounterLog = [];

  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const flags = buildPolityConditionFlags(state);

  // Group stationary/visiting autonomous living characters by actual physical settlement
  const byLocation = new Map();
  for (const life of Object.values(lr.characterLives)) {
    if (!life || !life.autonomouslyControlled || life.travelStatus === 'traveling') continue;
    if (!byLocation.has(life.locationId)) byLocation.set(life.locationId, []);
    byLocation.get(life.locationId).push(life);
  }

  // Deterministic sorted locations with 2+ co-located characters
  const activeLocs = [...byLocation.entries()]
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => a[0].localeCompare(b[0]));

  if (activeLocs.length === 0) return { encountersCount: 0, encounters: [] };

  const maxEncountersToday = Math.min(3, activeLocs.length);
  const encounters = [];
  const startOffset = (currentDay * 3) % activeLocs.length;

  for (let i = 0; i < maxEncountersToday; i++) {
    const [locId, occupants] = activeLocs[(startOffset + i) % activeLocs.length];
    const sorted = [...occupants].sort((a, b) => a.id.localeCompare(b.id));
    const idxA = (currentDay + i) % sorted.length;
    const idxB = (idxA + 1 + ((currentDay + i * 2) % (sorted.length - 1))) % sorted.length;
    const lifeA = sorted[idxA];
    const lifeB = sorted[idxB];
    if (!lifeA || !lifeB || lifeA.id === lifeB.id) continue;

    const edgeAB = getDirectedRelationship(state, lifeA.id, lifeB.id);
    const edgeBA = getDirectedRelationship(state, lifeB.id, lifeA.id);
    const outcome = classifySocialInteraction(edgeAB, edgeBA, lifeA, lifeB, flags);

    const locName = graph?.getNode?.(locId)?.name || CANON_SETTLEMENTS.find(s => s.id === locId)?.name || locId.replace(/_/g, ' ');
    const encId = `soc_d${currentDay}_${lifeA.id}_${lifeB.id}`;

    // Apply asymmetric directional relationship deltas
    recordDirectedRelationshipDelta(state, lifeA.id, lifeB.id, outcome.deltaAB, {
      id: `${encId}_ab`,
      label: `${outcome.label} at ${locName}`,
      axis: outcome.kind === 'disagreement' ? 'rivalry' : 'trust',
      delta: outcome.kind === 'disagreement' ? (outcome.deltaAB.rivalry || 2) : (outcome.deltaAB.trust || 1),
      decayPerMonth: 1,
      permanent: false,
      sourceEventId: encId
    });
    recordDirectedRelationshipDelta(state, lifeB.id, lifeA.id, outcome.deltaBA, {
      id: `${encId}_ba`,
      label: `${outcome.label} with ${lifeA.name} at ${locName}`,
      axis: outcome.kind === 'disagreement' ? 'rivalry' : 'trust',
      delta: outcome.kind === 'disagreement' ? (outcome.deltaBA.rivalry || 2) : (outcome.deltaBA.trust || 1),
      decayPerMonth: 1,
      permanent: false,
      sourceEventId: encId
    });

    // Epistemically valid information exchange: A can only share a verified fact A genuinely possesses
    let sharedFactSummary = null;
    if (outcome.kind !== 'disagreement') {
      const aFacts = lr.epistemicKnowledge?.[lifeA.id]?.knownFacts || [];
      const bRec = ensureNpcEpistemicRecord(state, lifeB.id);
      const bKnownIds = new Set((bRec?.knownFacts || []).map(f => f.eventId));
      const shareable = aFacts.find(f => f.eventId && !bKnownIds.has(f.eventId));
      if (shareable && bRec) {
        deliverEpistemicItem(state, lifeB.id, 'fact', {
          ...shareable,
          id: `epk_soc_${currentDay}_${lifeB.id}_${shareable.eventId}`,
          source: `In-person counsel from ${lifeA.name} at ${locName}`,
          day: currentDay,
          confidence: clamp((shareable.confidence || 0.85) - 0.04, 0.45, 0.98)
        });
        sharedFactSummary = shareable.summary;
      }
    }

    const isChosenBrotherhoodPair = [lifeA.id, lifeB.id].includes('togrul_garamov') && [lifeA.id, lifeB.id].includes('kael_draven');
    const summary = isChosenBrotherhoodPair
      ? (outcome.kind === 'disagreement'
          ? `${lifeA.name} and ${lifeB.name} disagreed at ${locName}; Kael’s dry provocation received no visible reaction from Toğrul, and neither mistook silence for surrender.`
          : `Kael Draven met Toğrul Garamov at ${locName}; a dry provocation received no visible reaction, and the two continued in familiar silence.`)
      : outcome.kind === 'disagreement'
        ? `${lifeA.name} and ${lifeB.name} clashed during a ${outcome.label.toLowerCase()} at ${locName} over competing priorities.`
        : sharedFactSummary
          ? `${lifeA.name} met ${lifeB.name} at ${locName} for ${outcome.label.toLowerCase()} and shared verified dispatches.`
          : `${lifeA.name} and ${lifeB.name} held a ${outcome.label.toLowerCase()} at ${locName}.`;

    const encounterRecord = {
      id: encId,
      day: currentDay,
      locationId: locId,
      locationName: locName,
      channel: 'co_located_meeting',
      participantIds: [lifeA.id, lifeB.id],
      participantNames: [lifeA.name, lifeB.name],
      kind: outcome.kind,
      label: outcome.label,
      summary,
      sharedFact: sharedFactSummary ? sharedFactSummary.slice(0, 140) : null,
      deltaAB: outcome.deltaAB,
      deltaBA: outcome.deltaBA
    };

    // Update participant personal histories & bounded social encounter logs (strictly epistemic — only participants witness directly)
    for (const [selfLife, otherLife] of [[lifeA, lifeB], [lifeB, lifeA]]) {
      if (!Array.isArray(selfLife.socialEncounters)) selfLife.socialEncounters = [];
      selfLife.socialEncounters.unshift(encounterRecord);
      if (selfLife.socialEncounters.length > 8) selfLife.socialEncounters.length = 8;

      recordCharacterPersonalHistory(state, selfLife.id, {
        id: `ph_${encId}_${selfLife.id}`,
        day: currentDay,
        epistemicKind: 'direct_experience',
        category: outcome.kind === 'disagreement' ? 'social_friction' : 'social_counsel',
        summary,
        source: `Direct Meeting with ${otherLife.name} at ${locName}`,
        involvedIds: [otherLife.id]
      });

      if (outcome.kind === 'cooperation' || outcome.kind === 'assistance_request') {
        if (!Array.isArray(selfLife.personalCommitments)) selfLife.personalCommitments = [];
        const commitText = `Coordinated ${outcome.label.toLowerCase()} with ${otherLife.name} at ${locName}.`;
        if (!selfLife.personalCommitments.some(c => c.withId === otherLife.id && c.status === 'active')) {
          selfLife.personalCommitments.unshift({
            id: `pcm_${encId}_${selfLife.id}`,
            withId: otherLife.id,
            withName: otherLife.name,
            day: currentDay,
            status: 'active',
            summary: commitText
          });
          if (selfLife.personalCommitments.length > 6) selfLife.personalCommitments.length = 6;
        }
      }
    }

    lr.socialEncounterLog.unshift(encounterRecord);
    if (lr.socialEncounterLog.length > 48) lr.socialEncounterLog.length = 48;

    if (isChosenBrotherhoodPair) {
      recordTogrulKaelSharedExperience(state, {
        eventId: encounterRecord.id,
        day: encounterRecord.day,
        kind: outcome.kind === 'disagreement' ? 'shared_disagreement' : 'shared_social_encounter',
        summary: encounterRecord.summary,
        source: 'living_realm_social_simulation',
        provenance: 'direct_experience',
        participantIds: encounterRecord.participantIds
      });
    }

    // Emit causal event + localized epistemic dispatch only on major ruptures
    if (outcome.significant) {
      const ev = appendCausalEvent(state, graph, {
        type: 'NPC_SOCIAL_RUPTURE',
        title: `${lifeA.name} & ${lifeB.name}: ${outcome.label}`,
        summary,
        primaryEntityId: lifeA.id,
        affectedEntities: [lifeA.id, lifeB.id, locId],
        affectedDomains: ['politics', 'social'],
        stateMutations: [`directedRelationships.${lifeA.id}->${lifeB.id}.rivalry+${outcome.deltaAB.rivalry || 0}`],
        cooldownKey: `soc_rupture_${lifeA.id}_${lifeB.id}`
      });
      if (ev?.id) {
        queueEpistemicEvent(state, graph, {
          eventId: ev.id,
          summary,
          originNodeId: locId,
          source: `${locName} Court Witness`,
          kind: 'rumor',
          confidence: 0.72,
          tags: ['social', 'rivalry', lifeA.polityId],
          targetNpcIds: sorted.map(s => s.id)
        });
      }
    }

    encounters.push(encounterRecord);
  }

  return { encountersCount: encounters.length, encounters };
}

export function getCharacterLifeSnapshot(state, charId) {
  const lr = state?.livingRealm;
  if (!lr || !charId) return null;
  if (!lr.characterLives || !lr.characterLives[charId]) {
    const ch = getAuthoritativeCharacter(charId);
    if (!ch) return null;
    const lives = createInitialCharacterLivesState(null, lr.npcAgents || {});
    return lives[charId] || null;
  }
  return lr.characterLives[charId];
}

export function createInitialCassianInquiryState() {
  return {
    stage: 'latent', // latent | leak_active | human_cost_realized | evidence_gathering | confronted | judged
    compelledByDebtSM: 4200,
    leaksCount: 0,
    leakedPatrolCost: {
      intelExposurePct: 0,
      patrolCasualties: 0,
      supplyInterceptedT: 0,
      affectedEvents: []
    },
    evidence: [],
    corroborationScore: 0,
    verifiedEvidenceCount: 0,
    rumorOnlyAccusations: 0,
    secretProtected: true,
    authorizedSecretHolders: ['cassian_garamov', 'severic_nhal'],
    confrontations: [],
    judgment: null
  };
}

export function ensureCassianInquiryState(state) {
  if (!state) return createInitialCassianInquiryState();
  if (!state.politics || typeof state.politics !== 'object') state.politics = {};
  const base = createInitialCassianInquiryState();
  if (!state.politics.cassianInquiry || typeof state.politics.cassianInquiry !== 'object') {
    state.politics.cassianInquiry = base;
    return state.politics.cassianInquiry;
  }
  const inq = state.politics.cassianInquiry;
  if (!inq.leakedPatrolCost || typeof inq.leakedPatrolCost !== 'object') inq.leakedPatrolCost = { ...base.leakedPatrolCost };
  if (!Array.isArray(inq.leakedPatrolCost.affectedEvents)) inq.leakedPatrolCost.affectedEvents = [];
  if (!Array.isArray(inq.evidence)) inq.evidence = [];
  if (!Array.isArray(inq.authorizedSecretHolders)) inq.authorizedSecretHolders = [...base.authorizedSecretHolders];
  if (!Array.isArray(inq.confrontations)) inq.confrontations = [];
  if (typeof inq.secretProtected !== 'boolean') inq.secretProtected = true;
  return inq;
}

export function createInitialVeyraGrainCrisisState() {
  return {
    stage: 'latent', // latent | distress_reported | hoarding_audited | compact_negotiated | suppressed | stabilized
    distressLevel: 0,
    rootCauseAddressed: false,
    suppressiveActionsCount: 0,
    reliefActionsCount: 0,
    merchantHoardingExposed: false,
    affectedSettlements: [],
    history: []
  };
}

export function ensureVeyraGrainCrisisState(state) {
  if (!state) return createInitialVeyraGrainCrisisState();
  if (!state.politics || typeof state.politics !== 'object') state.politics = {};
  const base = createInitialVeyraGrainCrisisState();
  if (!state.politics.veyraGrainCrisis || typeof state.politics.veyraGrainCrisis !== 'object') {
    state.politics.veyraGrainCrisis = base;
    return state.politics.veyraGrainCrisis;
  }
  const vg = state.politics.veyraGrainCrisis;
  if (!Array.isArray(vg.affectedSettlements)) vg.affectedSettlements = [];
  if (!Array.isArray(vg.history)) vg.history = [];
  return vg;
}

export function evaluateVeyraGrainDistress(state) {
  const vg = ensureVeyraGrainCrisisState(state);
  const eco = state?.economy || {};
  const lr = state?.livingRealm || {};
  const grainStoresT = Math.round(Number(eco.grainStoresT ?? 1900));
  const grainCapacityT = Math.round(Number(eco.grainCapacityT ?? 2400));
  const treasurySM = Math.round(Number(eco.treasurySM ?? 18500));

  const grainRoutes = (lr.tradeRoutes || []).filter(
    r => r && (r.commodity === 'grain' || r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate'))))
  );
  const disruptedGrainRoutes = grainRoutes.filter(r => r.status === 'blockaded' || r.status === 'disrupted' || (r.currentFlowRatio ?? 1) < 0.72);

  const watchSeats = ['blackfen', 'frostgate', 'blackthorne_keep', 'ironvein', 'goldmere'];
  const highScarcitySeats = [];
  for (const sid of watchSeats) {
    const st = lr.settlementStates?.[sid];
    if (st && ((st.scarcityLevel || 0) >= 24 || (st.unrest || 0) >= 28)) {
      highScarcitySeats.push({
        id: sid,
        name: st.name || sid,
        scarcityLevel: Math.round(st.scarcityLevel || 0),
        unrest: Math.round(st.unrest || 0)
      });
    }
  }

  let distressLevel = 0;
  if (grainStoresT < 1500) distressLevel += Math.min(45, Math.round((1500 - grainStoresT) / 22));
  if (disruptedGrainRoutes.length > 0) distressLevel += Math.min(30, disruptedGrainRoutes.length * 14);
  if (highScarcitySeats.length > 0) {
    const avgScarcity = highScarcitySeats.reduce((s, x) => s + x.scarcityLevel, 0) / highScarcitySeats.length;
    distressLevel += Math.min(35, Math.round(avgScarcity * 0.65));
  }
  if (vg.rootCauseAddressed) distressLevel = Math.max(0, distressLevel - 22);
  distressLevel = clamp(distressLevel, 0, 100);

  vg.distressLevel = distressLevel;
  vg.affectedSettlements = highScarcitySeats.map(x => x.id);
  if (distressLevel >= 24 && vg.stage === 'latent') {
    vg.stage = 'distress_reported';
  }

  return {
    stage: vg.stage,
    distressLevel,
    grainStoresT,
    grainCapacityT,
    treasurySM,
    disruptedGrainRoutes: disruptedGrainRoutes.map(r => ({
      id: r.id,
      name: r.name,
      status: r.status,
      flowPct: Math.round((r.currentFlowRatio ?? 1) * 100)
    })),
    highScarcitySeats,
    affectedSettlements: vg.affectedSettlements,
    rootCauseAddressed: Boolean(vg.rootCauseAddressed),
    merchantHoardingExposed: Boolean(vg.merchantHoardingExposed),
    suppressiveActionsCount: Number(vg.suppressiveActionsCount || 0),
    reliefActionsCount: Number(vg.reliefActionsCount || 0)
  };
}

export function resolveVeyraGrainResponse(state, graph = null, decisionId = 'merchant_hoarding_audit', options = {}) {
  const vg = ensureVeyraGrainCrisisState(state);
  const eco = state?.economy || {};
  const lr = state?.livingRealm || {};
  const currentDay = (state?.meta?.totalDaysElapsed || 0) + 1;
  const grainCap = Math.max(2000, Number(eco.grainCapacityT || 2600));
  const treasurySM = Number(eco.treasurySM || 0);
  const grainStoresT = Number(eco.grainStoresT || 0);

  const adjustSeats = (scarcityDelta, unrestDelta, targetIds = ['blackfen', 'frostgate', 'blackthorne_keep']) => {
    for (const sid of targetIds) {
      const st = lr.settlementStates?.[sid];
      if (st) {
        st.scarcityLevel = clamp((st.scarcityLevel || 0) + scarcityDelta, 0, 100);
        st.unrest = clamp((st.unrest || 0) + unrestDelta, 0, 100);
      }
    }
  };

  let label = '';
  let interpretationVeyra = '';
  let veyraDeltas = {};
  let extraParticipants = [];
  let message = '';
  let rootFixed = false;
  let suppressed = false;

  if (decisionId === 'military_escort') {
    const costSM = 350;
    if (treasurySM < costSM) {
      return { ok: false, message: `Escorting winter grain convoys requires ${costSM} SM.` };
    }
    eco.treasurySM = Math.max(0, treasurySM - costSM);
    eco.pendingGrainImportsT = (eco.pendingGrainImportsT || 0) + 160;
    for (const r of (lr.tradeRoutes || [])) {
      if (r && (r.commodity === 'grain' || r.criticalForDomain)) {
        r.currentFlowRatio = Math.min(1, Number(((r.currentFlowRatio ?? 0.6) + 0.22).toFixed(2)));
        if (r.currentFlowRatio >= 0.72 && r.status !== 'open') r.status = 'open';
      }
    }
    adjustSeats(-8, -6);
    state.morality.honour = clamp((state.morality.honour || 42) + 4, -100, 100);
    vg.reliefActionsCount += 1;
    label = 'Escorted Grain Convoys Along Blackfen Causeway';
    interpretationVeyra = 'Eldar sent riders to protect the actual grain wagons instead of cracking village heads.';
    veyraDeltas = { trust: 5, respect: 7, resentment: -4 };
    extraParticipants.push({
      npcId: 'elsbeth_goldmere',
      interpretation: 'Black Banner escorts kept Goldmere barley axles rolling past Blackfen bridge.',
      emotionalImpact: 0.4,
      relationDeltas: { trust: 6, respect: 6 }
    });
    message = `Black Banner escorts cleared the grain causeway (+160 t pending grain, -${costSM} SM).`;
  } else if (decisionId === 'negotiated_distribution') {
    const shareT = Math.min(Math.max(40, Math.round(grainStoresT * 0.12)), 140);
    if (grainStoresT < 120) {
      return { ok: false, message: `Granaries hold only ${Math.round(grainStoresT)} t; cannot release negotiated bulk relief without risking starvation.` };
    }
    eco.grainStoresT = Math.max(0, grainStoresT - shareT);
    adjustSeats(-14, -12);
    state.morality.mercy = clamp((state.morality.mercy || 22) + 10, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) + 6, -100, 100);
    vg.reliefActionsCount += 1;
    rootFixed = true;
    vg.stage = 'compact_negotiated';
    label = `Opened ${shareT}t Negotiated Granary Distribution`;
    interpretationVeyra = `Eldar opened ${shareT} t of real Domain barley at regulated tally instead of hoarding behind stone.`;
    veyraDeltas = { trust: 11, respect: 10, loyalty: 6, resentment: -10 };
    extraParticipants.push({
      npcId: 'mirelle_ashcombe',
      interpretation: 'Regulated northern relief undercuts Blackfen factor price margins.',
      emotionalImpact: -0.25,
      relationDeltas: { trust: -4, resentment: 5 }
    });
    message = `Released ${shareT} t of regulated winter grain across distressed parishes (-${shareT} t stores, parish scarcity reduced).`;
  } else if (decisionId === 'emergency_purchase') {
    const unitP = Number(eco.marketHistory?.goldmereGrainPrice || 18);
    const tonnes = 200;
    const costSM = Math.round(tonnes * unitP);
    if (treasurySM < costSM) {
      return { ok: false, message: `Emergency grain purchase of ${tonnes} t requires ${costSM.toLocaleString()} SM.` };
    }
    eco.treasurySM = Math.max(0, treasurySM - costSM);
    eco.grainStoresT = Math.min(grainCap, grainStoresT + tonnes);
    adjustSeats(-10, -8);
    state.morality.honour = clamp((state.morality.honour || 42) + 4, -100, 100);
    vg.reliefActionsCount += 1;
    label = `Purchased ${tonnes}t Emergency Relief Grain (${costSM.toLocaleString()} SM)`;
    interpretationVeyra = 'Hard silver bought new sacks before the cold broke the river mills.';
    veyraDeltas = { trust: 7, respect: 6, resentment: -6 };
    message = `Purchased ${tonnes} t emergency Goldmere grain for distressed stores (-${costSM.toLocaleString()} SM).`;
  } else if (decisionId === 'merchant_hoarding_audit') {
    const recoveredT = Math.min(140, Math.max(60, grainCap - Math.round(grainStoresT)));
    const fineSM = 450;
    eco.treasurySM = treasurySM + fineSM;
    eco.grainStoresT = Math.min(grainCap, grainStoresT + recoveredT);
    adjustSeats(-16, -12);
    state.morality.legality = clamp((state.morality.legality || 56) + 8, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) + 5, -100, 100);
    vg.merchantHoardingExposed = true;
    rootFixed = true;
    vg.reliefActionsCount += 1;
    vg.stage = 'hoarding_audited';
    label = `Audited Merchant Hoarding (+${recoveredT}t Recovered, +${fineSM} SM Fines)`;
    interpretationVeyra = 'Eldar went after the locked speculator warehouses in Blackfen and Frostgate, not the people pounding on them.';
    veyraDeltas = { trust: 14, respect: 14, loyalty: 8, resentment: -12 };
    extraParticipants.push({
      npcId: 'elsbeth_goldmere',
      interpretation: 'Auditing crooked middlemen keeps legitimate Goldmere grain contracts honest.',
      emotionalImpact: 0.35,
      relationDeltas: { trust: 4, respect: 6 }
    });
    message = `Merchant warehouse audit broke speculator hoarding: recovered ${recoveredT} t grain and levied ${fineSM} SM in statutory fines.`;
  } else if (decisionId === 'labor_for_food_compact') {
    if (grainStoresT < 110) {
      return { ok: false, message: 'Insufficient granary reserves (<110 t) to back a winter labor-for-grain compact.' };
    }
    eco.grainStoresT = Math.max(0, grainStoresT - 110);
    eco.treasurySM = treasurySM + 600;
    adjustSeats(-15, -14);
    state.morality.honour = clamp((state.morality.honour || 42) + 8, -100, 100);
    state.morality.legality = clamp((state.morality.legality || 56) + 5, -100, 100);
    rootFixed = true;
    vg.reliefActionsCount += 1;
    vg.stage = 'compact_negotiated';
    label = 'Signed Winter Labor-for-Grain Compact (-110t Stores, +600 SM Roadworks)';
    interpretationVeyra = 'He offered honest winter wages in weighed barley for clearing passes and dykes—work without begging.';
    veyraDeltas = { trust: 12, respect: 12, loyalty: 10, resentment: -10 };
    message = 'Ratified Labor-for-Grain Compact: -110 t grain feeds displaced families clearing winter roads (+600 SM works value).';
  } else if (decisionId === 'conditional_amnesty') {
    adjustSeats(-4, -9);
    state.morality.mercy = clamp((state.morality.mercy || 22) + 8, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) + 4, -100, 100);
    vg.reliefActionsCount += 1;
    label = 'Granted Conditional Amnesty to Hungry Village Councils';
    interpretationVeyra = 'Pardons stop the gallows, though empty sacks will test peace again unless wheat reaches the yard.';
    veyraDeltas = { trust: 7, respect: 5, resentment: -6 };
    message = 'Issued conditional Compact amnesty to non-violent grain protesters (-9 parish unrest).';
  } else if (decisionId === 'arrest_organizers') {
    suppressed = true;
    vg.suppressiveActionsCount += 1;
    vg.stage = 'suppressed';
    // Symptom suppression: temporarily drops open street unrest slightly while real scarcity stays untouched or rises!
    adjustSeats(4, -5);
    state.morality.dread = clamp((state.morality.dread || 18) + 10, -100, 100);
    state.morality.mercy = clamp((state.morality.mercy || 22) - 8, -100, 100);
    label = 'Arrested Grain-Council Organizers Under Curfew';
    interpretationVeyra = 'Eldar answered starving mill-hands with iron manacles while the speculator barns stayed locked—symptom suppression, nothing solved.';
    veyraDeltas = { trust: -16, respect: -8, loyalty: -12, fear: 12, resentment: 18 };
    message = 'Enforced curfew and arrested Ashen Voice organizers—granary scarcity remains unaddressed.';
  } else {
    return { ok: false, message: `Unknown Veyra grain crisis action: ${decisionId}` };
  }

  if (rootFixed) vg.rootCauseAddressed = true;
  vg.history.unshift({
    day: currentDay,
    decisionId,
    label,
    grainStoresAfterT: Math.round(eco.grainStoresT || 0),
    rootCauseAddressed: rootFixed,
    suppressive: suppressed
  });
  if (vg.history.length > 16) vg.history.length = 16;

  recordPersonalConsequence(state, {
    eventId: `veyra_grain_${decisionId}_d${currentDay}`,
    locationId: 'blackfen',
    day: currentDay,
    historicalFact: `During winter grain distress (${Math.round(eco.grainStoresT || 0)} t Domain stores), Eldar enacted: ${label}.`,
    tags: ['veyra', 'grain', rootFixed ? 'root_cause' : suppressed ? 'suppression' : 'relief'],
    participants: [
      {
        npcId: 'veyra_sorn',
        witnessedDirectly: Boolean(options.witnessedDirectly ?? true),
        interpretation: interpretationVeyra,
        emotionalImpact: suppressed ? -0.82 : (rootFixed ? 0.72 : 0.42),
        salience: 0.9,
        unresolved: suppressed,
        relationDeltas: veyraDeltas,
        modifierLabel: label
      },
      ...extraParticipants
    ]
  });

  const evalPost = evaluateVeyraGrainDistress(state);
  if (evalPost.distressLevel < 20 && rootFixed) {
    vg.stage = 'stabilized';
  }
  return { ok: true, decisionId, label, message, evaluation: evalPost, crisis: vg };
}

export function addCassianEvidencePiece(state, spec = {}) {
  const inq = ensureCassianInquiryState(state);
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const evId = spec.id || `ev_cassian_${inq.evidence.length + 1}_d${currentDay}`;
  if (inq.evidence.some(e => e.id === evId)) {
    return { added: false, inquiry: inq, evaluation: evaluateCassianEvidence(state) };
  }
  const kind = String(spec.kind || 'cipher_stub');
  const verified = spec.verified !== undefined ? Boolean(spec.verified) : (Number(spec.confidence ?? 0.7) >= 0.72 && kind !== 'rumor');
  const piece = {
    id: evId,
    kind,
    title: String(spec.title || 'Intercepted Ledger Fragment').slice(0, 120),
    provenance: String(spec.provenance || 'Odran Voss Counter-Watch').slice(0, 120),
    acquiredVia: String(spec.acquiredVia || 'counter_intelligence').slice(0, 80),
    confidence: clamp(Number(spec.confidence ?? (verified ? 0.85 : 0.42)), 0.1, 1.0),
    verified,
    day: Number(spec.day ?? currentDay),
    sourceAnomalyId: spec.sourceAnomalyId || null,
    summary: String(spec.summary || '').slice(0, 220)
  };
  inq.evidence.push(piece);
  const distinctVerifiedKinds = new Set(inq.evidence.filter(e => e.verified && e.confidence >= 0.72).map(e => e.kind));
  inq.verifiedEvidenceCount = inq.evidence.filter(e => e.verified && e.confidence >= 0.72).length;
  inq.corroborationScore = distinctVerifiedKinds.size + (inq.verifiedEvidenceCount >= 2 ? 1 : 0);
  if (piece.verified && piece.confidence >= 0.72) {
    const newHolders = new Set(Array.isArray(inq.authorizedSecretHolders) ? inq.authorizedSecretHolders : ['cassian_garamov', 'severic_nhal']);
    if (/\bodran\b/i.test(piece.provenance) || piece.acquiredVia === 'counter_intelligence' || piece.acquiredVia === 'cipher_interception') {
      newHolders.add('odran_voss');
    }
    if (spec.acquiredBy && typeof spec.acquiredBy === 'string') {
      newHolders.add(spec.acquiredBy);
    }
    if (Array.isArray(spec.authorizedHolderIds)) {
      for (const hid of spec.authorizedHolderIds) {
        if (hid && typeof hid === 'string') newHolders.add(hid);
      }
    }
    if (distinctVerifiedKinds.size >= 2 && inq.verifiedEvidenceCount >= 2) {
      newHolders.add('eldar_garamov');
    }
    inq.authorizedSecretHolders = [...newHolders];
  }
  if (inq.stage === 'latent' || inq.stage === 'leak_active' || inq.stage === 'human_cost_realized') {
    inq.stage = 'evidence_gathering';
  }
  return { added: true, piece, inquiry: inq, evaluation: evaluateCassianEvidence(state) };
}

export function evaluateCassianEvidence(state) {
  const inq = ensureCassianInquiryState(state);
  const verified = inq.evidence.filter(e => e.verified && Number(e.confidence || 0) >= 0.72);
  const unverified = inq.evidence.filter(e => !e.verified || Number(e.confidence || 0) < 0.72);
  const distinctKinds = new Set(verified.map(e => e.kind));
  // Single uncorroborated rumor OR single standalone document cannot legally prove guilt
  const hasSufficientEvidence = verified.length >= 2 && distinctKinds.size >= 2;
  const rumorOnly = verified.length === 0 && unverified.length > 0;
  return {
    hasSufficientEvidence,
    verifiedEvidenceCount: verified.length,
    unverifiedCount: unverified.length,
    distinctVerifiedKinds: [...distinctKinds],
    corroborationScore: inq.corroborationScore,
    rumorOnly,
    reason: hasSufficientEvidence
      ? `Corroborated across ${verified.length} verified records (${[...distinctKinds].join(', ')}).`
      : verified.length === 1
        ? 'Single uncorroborated record is insufficient under Sovereign Law; require a second independent source (ledger, matching seal, courier log, or witness).'
        : 'Only unverified rumour exists; no authenticated proof connects Cassian Garamov to Severic Nhal.'
  };
}

export function recordCassianLeakImpact(state, graphOrOpts = null, maybeOpts = {}) {
  const isGraph = graphOrOpts && typeof graphOrOpts.getNode === 'function';
  const graph = isGraph ? graphOrOpts : null;
  const opts = isGraph ? (maybeOpts || {}) : (graphOrOpts && typeof graphOrOpts === 'object' ? graphOrOpts : {});
  const leakKind = opts.leakKind || 'patrol_schedule';
  const patrolCasualties = opts.patrolCasualties ?? opts.patrolLoss ?? 3;
  const supplyInterceptedT = opts.supplyInterceptedT ?? opts.supplyLossT ?? 18;
  const targetNode = opts.targetNode || 'blackfen';
  const detail = opts.detail || opts.summary || '';
  const inq = ensureCassianInquiryState(state);
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  inq.leaksCount += 1;
  inq.leakedPatrolCost.intelExposurePct = Math.min(100, inq.leakedPatrolCost.intelExposurePct + (opts.exposurePct || 12));
  inq.leakedPatrolCost.patrolCasualties += Math.max(0, Number(patrolCasualties) || 0);
  inq.leakedPatrolCost.supplyInterceptedT += Math.max(0, Number(supplyInterceptedT) || 0);
  const impactSummary = detail || `Leaked ${leakKind.replace(/_/g, ' ')} near ${targetNode}: ${patrolCasualties} patrol riders ambushed, ${supplyInterceptedT} t baggage lost.`;
  inq.leakedPatrolCost.affectedEvents.unshift({ day: currentDay, leakKind, targetNode, patrolCasualties, supplyInterceptedT, summary: impactSummary });
  if (inq.leakedPatrolCost.affectedEvents.length > 10) inq.leakedPatrolCost.affectedEvents.length = 10;

  if (inq.stage === 'latent' || inq.stage === 'leak_active') {
    inq.stage = inq.leakedPatrolCost.patrolCasualties > 0 ? 'human_cost_realized' : 'leak_active';
  }

  // Real campaign consequences: small patrol losses & foreign penetration on Garamov
  if (state.logistics?.blackBanner && patrolCasualties > 0) {
    const bb = state.logistics.blackBanner;
    const actualLoss = Math.min(patrolCasualties, Math.max(0, (bb.mobilizedStrength || 200) - 50));
    if (actualLoss > 0) {
      bb.wounded = Math.min((bb.totalSworn || 1000) - (bb.permanentDeaths || 0), (bb.wounded || 0) + actualLoss);
      bb.morale = Math.max(25, (bb.morale || 95) - 2);
      reconcileBlackBannerCompanies(bb);
    }
  }
  if (state.roguery) {
    if (!state.roguery.foreignPenetrationOnGaramov) state.roguery.foreignPenetrationOnGaramov = {};
    state.roguery.foreignPenetrationOnGaramov.valedorn = Math.min(100, (state.roguery.foreignPenetrationOnGaramov.valedorn || 12) + 8);
  }

  // Cassian feels the unintended human cost of what he thought were "controlled" ledger leaks, while keeping it secret
  writeNpcEpisodicMemory(state, 'cassian_garamov', {
    eventId: `cassian_cost_d${currentDay}_${inq.leaksCount}`,
    locationId: 'blackthorne_keep',
    day: currentDay,
    kind: 'SECRET',
    epistemicStatus: 'secret',
    secretAccessVerified: true,
    disclosedTo: 'cassian_garamov',
    historicalFact: impactSummary,
    interpretation: 'I only sold Severic harmless muster delays to cover my debts—never meant for northern riders to bleed on the road.',
    summary: `Cassian carries secret guilt over patrol losses (${patrolCasualties} wounded) following his leaked cipher.`,
    emotionalImpact: -0.72,
    salience: 0.9,
    supportingEvidenceIds: inq.evidence.map(e => e.id).slice(-2),
    tags: ['secret', 'cassian', 'guilt']
  });

  // Deliver confirmed intel to Severic Nhal over ProvinceGraph courier delay (never instant omniscience!)
  if (graph && state.livingRealm) {
    queueEpistemicEvent(state, graph, {
      eventId: `veiled_packet_d${currentDay}_${inq.leaksCount}`,
      summary: `Upper Keep informant transmitted ${leakKind.replace(/_/g, ' ')} schedule around ${targetNode}.`,
      originNodeId: 'blackthorne_keep',
      source: 'Veiled Court Courier',
      kind: 'secret',
      confidence: 0.88,
      targetNpcIds: ['severic_nhal'],
      tags: ['secret', 'veiled', 'cipher']
    });
  }

  return inq;
}

export function confrontCassian(state, graphOrOpts = null, maybeOpts = {}) {
  const isGraph = graphOrOpts && typeof graphOrOpts.getNode === 'function';
  const graph = isGraph ? graphOrOpts : null;
  const opts = isGraph ? (maybeOpts || {}) : (graphOrOpts && typeof graphOrOpts === 'object' ? graphOrOpts : {});
  const approach = opts.approach || opts.stance || 'evidence_backed';
  const presentedEvidenceIds = Array.isArray(opts.presentedEvidenceIds) ? opts.presentedEvidenceIds : [];
  const claimOnly = Boolean(opts.claimOnly);
  const witnesses = Array.isArray(opts.witnesses) ? opts.witnesses : (Array.isArray(opts.witnessIds) ? opts.witnessIds : []);
  const inq = ensureCassianInquiryState(state);
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const evalRes = evaluateCassianEvidence(state);
  const selectedPieces = Array.isArray(presentedEvidenceIds) && presentedEvidenceIds.length > 0
    ? inq.evidence.filter(e => presentedEvidenceIds.includes(e.id) && e.verified)
    : inq.evidence.filter(e => e.verified);
  const distinctPresentedKinds = new Set(selectedPieces.map(e => e.kind));
  const corroboratedConfrontation = !claimOnly && selectedPieces.length >= 2 && distinctPresentedKinds.size >= 2;

  if (!corroboratedConfrontation) {
    inq.rumorOnlyAccusations += 1;
    const outcome = selectedPieces.length === 1 ? 'single_doc_deflected' : 'insufficient_proof_denied';
    inq.confrontations.push({ day: currentDay, approach, outcome, corroborated: false, evidenceCount: selectedPieces.length });

    recordPersonalConsequence(state, {
      eventId: `cassian_unproven_confront_d${currentDay}_${inq.confrontations.length}`,
      locationId: 'blackthorne_keep',
      day: currentDay,
      historicalFact: `Eldar confronted Cassian Garamov (${approach}) without two corroborated sources.`,
      tags: ['cassian', 'inquiry'],
      participants: [
        {
          npcId: 'cassian_garamov',
          witnessedDirectly: true,
          interpretation: selectedPieces.length === 1
            ? 'Eldar waved one half-matched paper; if he had real corroboration, I would already be in irons.'
            : 'My cousin accused me on tavern whisper alone—fear and wounded pride now sit between us.',
          emotionalImpact: -0.55,
          salience: 0.84,
          supportingEvidenceIds: selectedPieces.map(e => e.id),
          relationDeltas: { trust: -10, resentment: 12, respect: -4, fear: 4 },
          modifierLabel: 'Unverified Accusation Against House Kin'
        }
      ]
    });

    return {
      ok: true,
      confessed: false,
      corroborated: false,
      stage: inq.stage,
      inquiry: inq,
      outcome,
      secretProtected: inq.secretProtected,
      reply: selectedPieces.length === 1
        ? '*Cassian inspects the solitary sheet without blinking, folding his hands behind his back.* "One unsigned slip proves sloppy clerks, Eldar—not treason. Sovereign Law requires two independent proofs before you stain your own cousin\'s name."'
        : '*Cassian\'s easy smile vanishes, replaced by tight wounded pride.* "So Blackthorne tries its own blood on alley whispers now? Bring sworn ledgers or matching seals, cousin—not unverified suspicion."'
    };
  }

  // Corroborated confrontation: Cassian cracks under authentic proof, admits Severic Nhal's promissory notes,
  // and his secret is unlocked strictly for authorized participants (staying secret from outsiders until public tribunal).
  inq.stage = 'confronted';
  inq.secretProtected = true;
  if (!state.politics.storyFlags) state.politics.storyFlags = {};
  state.politics.storyFlags.cassian_confronted = true;

  const authorizedViewers = [...new Set([...(inq.authorizedSecretHolders || []), 'eldar_garamov', 'cassian_garamov', 'severic_nhal', ...witnesses])];
  inq.authorizedSecretHolders = authorizedViewers;
  inq.confrontations.push({
    day: currentDay,
    approach,
    outcome: 'corroborated_admission',
    corroborated: true,
    evidenceIds: selectedPieces.map(e => e.id),
    witnesses: [...witnesses]
  });

  // Unlock verified secret epistemic record strictly for authorized viewers
  for (const viewerId of authorizedViewers) {
    if (viewerId === 'eldar_garamov') continue;
    deliverEpistemicItem(state, viewerId, 'secret', {
      id: `secret_cassian_proved_${viewerId}`,
      eventId: 'ev_veiled_whispers',
      summary: `Confirmed in evidentiary confrontation: Cassian Garamov passed cipher schedules to Severic Nhal to cover 4,200 SM in surety debts.`,
      source: 'Blackthorne Vault Confrontation',
      tick: state.livingRealm?.tickCounter || 0,
      day: currentDay,
      confidence: 0.96,
      originNodeId: 'blackthorne_keep',
      tags: ['secret', 'cassian', 'corroborated']
    });
  }

  const respectfulApproach = approach === 'quiet_kinship' || approach === 'remorse_appeal' || approach === 'evidence_backed';
  recordPersonalConsequence(state, {
    eventId: `cassian_confronted_d${currentDay}`,
    locationId: 'blackthorne_keep',
    day: currentDay,
    historicalFact: `Eldar confronted Cassian Garamov with ${selectedPieces.length} corroborated records linking his desk to Severic Nhal.`,
    tags: ['cassian', 'veiled', 'evidence'],
    participants: [
      {
        npcId: 'cassian_garamov',
        witnessedDirectly: true,
        interpretation: respectfulApproach
          ? 'He brought ink, seal, and tally instead of shouting in the courtyard—I told him about Severic\'s 4,200 SM promissory notes and what those road leaks cost.'
          : 'He cornered me with cold iron and ledgers; my name at Blackthorne hangs entirely on what Sovereign Law he chooses next.',
        emotionalImpact: -0.82,
        salience: 0.95,
        supportingEvidenceIds: selectedPieces.map(e => e.id),
        unresolved: true,
        secretAccessVerified: true,
        disclosedTo: 'cassian_garamov',
        relationDeltas: respectfulApproach
          ? { trust: -16, respect: 8, fear: 12, resentment: 6, loyalty: 4 }
          : { trust: -26, fear: 20, resentment: 18, loyalty: -8 },
        modifierLabel: 'Corroborated Vault Confrontation'
      }
    ]
  });

  if (state.npcMemories?.cassian_garamov) {
    state.npcMemories.cassian_garamov.trust = Math.min(state.npcMemories.cassian_garamov.trust ?? 50, respectfulApproach ? 30 : 22);
  }

  return {
    ok: true,
    confessed: true,
    corroborated: true,
    stage: inq.stage,
    inquiry: inq,
    outcome: 'corroborated_admission',
    secretProtected: inq.secretProtected,
    evidenceUsed: selectedPieces.map(e => e.title),
    reply: respectfulApproach
      ? '*Cassian\'s shoulders drop beside the cold slate table as he looks from the decoded cylinder to his own matching tallow seal.* "You audited the Upper Keep blotters after all... Listen to me, Eldar: Severic Nhal holds four thousand two hundred Silver Marks of my old Valedorn surety notes. I thought I was selling harmless delays until riders died near Blackfen. Judge me by Sovereign Law—I will not run."'
      : '*Cassian goes pale beneath the vault lamps, fingers gripping the desk edge as every corroborating ledger lines up.* "Keep the guards outside the door, cousin. Nhal bought my debts in Valedorn before Dawn Watch—if you strike my neck in Lion Square, he simply collects his ledger from another desperate clerk."'
  };
}

export function judgeCassian(state, graphOrJudgment = null, judgmentOrOpts = 'household_confinement', maybeOpts = {}) {
  const isGraph = graphOrJudgment && typeof graphOrJudgment.getNode === 'function';
  const graph = isGraph ? graphOrJudgment : null;
  const judgmentId = typeof graphOrJudgment === 'string'
    ? graphOrJudgment
    : (typeof judgmentOrOpts === 'string' ? judgmentOrOpts : 'household_confinement');
  const options = typeof graphOrJudgment === 'string'
    ? (judgmentOrOpts && typeof judgmentOrOpts === 'object' ? judgmentOrOpts : {})
    : (maybeOpts && typeof maybeOpts === 'object' ? maybeOpts : {});
  const inq = ensureCassianInquiryState(state);
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const evalRes = evaluateCassianEvidence(state);
  const hasProof = evalRes.hasSufficientEvidence || inq.stage === 'confronted';

  if (inq.judgment && !options.allowAmend) {
    return { ok: false, duplicate: true, message: `Cassian Garamov's judgment already stands recorded (${inq.judgment.label}).`, judgment: inq.judgment };
  }

  const VALID_JUDGMENTS = {
    public_tribunal: { label: 'Public Tribunal & Prosecution under Sovereign Law', punitive: true },
    military_confinement: { label: 'Military Confinement Pending Full Inquiry', punitive: true },
    household_confinement: { label: 'Restricted Household Confinement at Blackthorne', punitive: true },
    negotiated_exile: { label: 'Exile from Garamov Domain Under Terms', punitive: true },
    remove_clearance: { label: 'Removed from Sensitivity Clearance & Chancery Desk', punitive: true },
    conditional_pardon: { label: 'Conditional Pardon Under Strict Surety & Debt Settlement', punitive: false },
    monitored_double_courier: { label: 'Quiet Containment as Monitored Double-Courier', punitive: false },
    private_reconciliation: { label: 'Private Reconciliation & Restitution Under Restored Oath', punitive: false },
    acquittal_insufficient_proof: { label: 'Acquittal for Insufficient Evidence Under Sovereign Law', punitive: false }
  };

  const spec = VALID_JUDGMENTS[judgmentId];
  if (!spec) {
    return { ok: false, message: `Unknown judicial disposition: ${judgmentId}` };
  }

  if (spec.punitive && !hasProof && !options.forceWithoutProof) {
    return {
      ok: false,
      insufficientEvidence: true,
      message: 'Sovereign Law blocks punitive condemnation without two corroborated sources or formal admission. Acquit, hold inquiry, or gather corroborating evidence first.'
    };
  }

  const legallySound = !spec.punitive || hasProof;
  if (!state.politics.storyFlags) state.politics.storyFlags = {};
  inq.stage = 'judged';
  inq.secretProtected = judgmentId !== 'public_tribunal';
  inq.judgment = {
    outcomeId: judgmentId,
    disposition: judgmentId,
    label: spec.label,
    day: currentDay,
    legallySound,
    evidenceCount: evalRes.verifiedEvidenceCount,
    corroborationScore: evalRes.corroborationScore
  };

  const cassianAgent = state.livingRealm?.npcAgents?.cassian_garamov;
  const participants = [];
  let bannerMoraleDelta = 0;

  if (judgmentId === 'acquittal_insufficient_proof') {
    state.politics.storyFlags.cassian_acquitted = true;
    state.morality.legality = clamp((state.morality.legality || 56) + 8, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) + 5, -100, 100);
    participants.push({
      npcId: 'cassian_garamov',
      interpretation: 'Eldar refused to condemn family without two authenticated proofs—Sovereign Law protected even me.',
      emotionalImpact: 0.45,
      relationDeltas: { trust: 8, respect: 12, loyalty: 10, resentment: -8 },
      modifierLabel: 'Acquitted Under Sovereign Evidentiary Law'
    });
    participants.push({
      npcId: 'serella_garamov',
      interpretation: 'Respecting evidentiary thresholds kept Blackthorne law untainted by rumour.',
      emotionalImpact: 0.35,
      relationDeltas: { trust: 5, respect: 8 },
      modifierLabel: 'Sovereign Law Held Over Rumour'
    });
  } else if (!legallySound && options.forceWithoutProof) {
    // Forced arbitrary punishment without corroborated proof shakes lawful pillars & household trust
    state.politics.storyFlags.cassian_confronted = true;
    state.politics.storyFlags.cassian_arbitrary_punishment = true;
    state.morality.legality = clamp((state.morality.legality || 56) - 12, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) - 8, -100, 100);
    state.morality.dread = clamp((state.morality.dread || 18) + 12, -100, 100);
    bannerMoraleDelta = -6;
    participants.push({
      npcId: 'cassian_garamov',
      interpretation: 'Condemned by Eldar without corroborated proof; blood and law both proved hollow.',
      emotionalImpact: -0.95,
      relationDeltas: { trust: -30, loyalty: -28, respect: -18, fear: 24, resentment: 34 },
      modifierLabel: 'Condemned Without Corroborated Proof'
    });
    participants.push({
      npcId: 'aliya_jamiyeva',
      interpretation: 'He punished kin before proof stood firm—even I worry what fear replaces law.',
      emotionalImpact: -0.45,
      relationDeltas: { trust: -8, respect: -8, resentment: 8 },
      modifierLabel: 'Arbitrary Family Sentence'
    });
    participants.push({
      npcId: 'serella_garamov',
      interpretation: 'A Grand Duke who waives two-source proof weakens the very Compact he invokes.',
      emotionalImpact: -0.5,
      relationDeltas: { trust: -10, respect: -12, resentment: 10 },
      modifierLabel: 'Compact Evidentiary Breach'
    });
  } else if (judgmentId === 'public_tribunal' || judgmentId === 'military_confinement') {
    state.politics.storyFlags.cassian_confronted = true;
    state.politics.storyFlags.veiled_court_indicted = true;
    state.politics.veiledCourtExposed = true;
    state.morality.legality = clamp((state.morality.legality || 56) + 12, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) + 6, -100, 100);
    state.morality.dread = clamp((state.morality.dread || 18) + 8, -100, 100);
    bannerMoraleDelta = 6;
    if (cassianAgent) cassianAgent.clearanceRevoked = true;
    if (state.livingRealm?.polityPolitics?.garamov_domain) {
      state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure = Math.max(4, state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure - 18);
    }
    participants.push(
      {
        npcId: 'cassian_garamov',
        interpretation: 'Eldar placed Blackthorne law above shared blood; I face judgment in the cold light of verified rolls.',
        emotionalImpact: -0.85,
        relationDeltas: { trust: -22, loyalty: -12, respect: 10, fear: 22, resentment: 20 },
        modifierLabel: spec.label
      },
      {
        npcId: 'aliya_jamiyeva',
        interpretation: 'Hard medicine, cleanly proven—better a bruised name than rotten beams inside the keep.',
        emotionalImpact: 0.4,
        relationDeltas: { trust: 8, respect: 10 },
        modifierLabel: 'Unflinching Lawful Tribunal'
      },
      {
        npcId: 'cedric_ravenshield',
        interpretation: 'Black Banner men see no noble cousin sits above patrol blood.',
        emotionalImpact: 0.55,
        relationDeltas: { trust: 10, respect: 12, loyalty: 8 },
        modifierLabel: 'Vindicated Patrol Blood Under Law'
      },
      {
        npcId: 'severic_nhal',
        witnessedDirectly: false,
        interpretation: 'Garamov burned our Upper Keep debt-lever openly; Severic Nhal must sever that courier cell immediately.',
        emotionalImpact: -0.7,
        relationDeltas: { trust: -14, deterrence: 14, rivalry: 18 },
        modifierLabel: 'Exposed Veiled Asset in Public Tribunal'
      }
    );
  } else if (judgmentId === 'negotiated_exile') {
    state.politics.storyFlags.cassian_confronted = true;
    state.politics.storyFlags.cassian_exiled = true;
    state.politics.storyFlags.veiled_leak_sealed = true;
    state.morality.legality = clamp((state.morality.legality || 56) + 8, -100, 100);
    state.morality.mercy = clamp((state.morality.mercy || 22) + 4, -100, 100);
    if (cassianAgent) {
      cassianAgent.locationId = 'silvercross';
      cassianAgent.clearanceRevoked = true;
    }
    participants.push(
      {
        npcId: 'cassian_garamov',
        interpretation: 'Exiled past Frostgate stones under signed terms—alive, stripped of keep keys, carrying only shame.',
        emotionalImpact: -0.7,
        relationDeltas: { trust: -12, respect: 6, loyalty: -8, fear: 12, resentment: 10 },
        modifierLabel: 'Exiled Under Compact Terms'
      },
      {
        npcId: 'serella_garamov',
        interpretation: 'Clean separation spares House Garamov a blood-scaffold while removing his seal from the chancery.',
        emotionalImpact: 0.35,
        relationDeltas: { trust: 6, respect: 8 },
        modifierLabel: 'Orderly Collateral Exile'
      }
    );
  } else if (judgmentId === 'household_confinement' || judgmentId === 'remove_clearance') {
    state.politics.storyFlags.cassian_confronted = true;
    state.politics.storyFlags.veiled_leak_sealed = true;
    state.morality.legality = clamp((state.morality.legality || 56) + 8, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) + 5, -100, 100);
    if (cassianAgent) cassianAgent.clearanceRevoked = true;
    participants.push(
      {
        npcId: 'cassian_garamov',
        interpretation: 'Confined to the inner court without cipher keys—still breathing, still watched every hour.',
        emotionalImpact: -0.5,
        relationDeltas: { trust: -10, respect: 8, fear: 10, resentment: 6 },
        modifierLabel: spec.label
      },
      {
        npcId: 'aliya_jamiyeva',
        interpretation: 'His desk keys and wax stamps are locked away without tearing the house apart in Lion Square.',
        emotionalImpact: 0.45,
        relationDeltas: { trust: 8, respect: 8, affection: 2 },
        modifierLabel: 'Measured Household Containment'
      }
    );
  } else {
    // conditional_pardon | monitored_double_courier | private_reconciliation
    state.politics.storyFlags.cassian_confronted = true;
    if (judgmentId === 'monitored_double_courier') {
      state.politics.storyFlags.veiled_leak_turned = true;
      const valRing = state.roguery?.spyNetworks?.find(n => n.targetId === 'valedorn_city');
      if (valRing) {
        valRing.active = true;
        valRing.strength = Math.min(100, (valRing.strength || 34) + 14);
      }
    } else {
      state.politics.storyFlags.veiled_leak_sealed = true;
    }
    state.morality.mercy = clamp((state.morality.mercy || 22) + 10, -100, 100);
    state.morality.honour = clamp((state.morality.honour || 42) + 4, -100, 100);
    bannerMoraleDelta = -2;
    participants.push(
      {
        npcId: 'cassian_garamov',
        interpretation: 'Eldar paid my burden with mercy instead of steel; I owe Blackthorne a real debt now, not Severic.',
        emotionalImpact: 0.55,
        relationDeltas: { trust: 10, loyalty: 14, respect: 12, affection: 6, resentment: -10 },
        modifierLabel: spec.label
      },
      {
        npcId: 'odran_voss',
        interpretation: 'Keeping a compromised cousin inside the wall demands strict watch—yet a turned channel can blind Nhal.',
        emotionalImpact: 0.15,
        relationDeltas: { trust: 4, respect: 6 },
        modifierLabel: 'Controlled Intelligence Mercy'
      },
      {
        npcId: 'aliya_jamiyeva',
        interpretation: 'I respect the mercy behind it, though I will still count every dispatch leaving the upper ward myself.',
        emotionalImpact: 0.1,
        relationDeltas: { affection: 2, trust: -2, respect: 4 },
        modifierLabel: 'Guarded Acceptance of Pardon'
      }
    );
  }

  if (bannerMoraleDelta && state.logistics?.blackBanner) {
    state.logistics.blackBanner.morale = clamp((state.logistics.blackBanner.morale || 95) + bannerMoraleDelta, 15, 100);
  }

  recordPersonalConsequence(state, {
    eventId: `cassian_judgment_${judgmentId}_d${currentDay}`,
    locationId: 'blackthorne_keep',
    day: currentDay,
    historicalFact: `Grand Duke Eldar pronounced judgment on Cassian Garamov: ${spec.label}.`,
    tags: ['cassian', 'judgment', 'sovereign_law'],
    participants,
    graph
  });

  return {
    ok: true,
    judgment: inq.judgment,
    legallySound,
    message: `Judgment sealed (${spec.label}).`
  };
}

/**
 * Traceable Cassian Garamov -> Severic Nhal -> Odran Voss Counter-Intelligence Loop.
 * Generates verifiable cipher anomaly packets over ProvinceGraph routes until confronted/sealed/turned.
 */
export function tickCassianEspionageLoopDaily(state, graph = null) {
  if (!state?.politics) return null;
  const inq = ensureCassianInquiryState(state);
  const flags = state.politics.storyFlags || {};
  if (flags.cassian_confronted || flags.veiled_leak_sealed || flags.veiled_leak_turned || inq.stage === 'judged') {
    return null;
  }
  if (!state.intelligence || typeof state.intelligence !== 'object') {
    state.intelligence = { lastKnownSightings: {}, anomalies: [], omniscientMapDebug: false };
  }
  if (!Array.isArray(state.intelligence.anomalies)) state.intelligence.anomalies = [];

  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const lastAnomalyDay = state.intelligence.anomalies[0]?.day || 0;
  if (currentDay < 5 || (lastAnomalyDay > 0 && (currentDay - lastAnomalyDay) < 8)) return null;

  const valSpy = state.roguery?.spyNetworks?.find(n => n.targetId === 'valedorn_city')?.strength || 0;
  const espRank = state.skills?.disciplines?.find(d => d.id === 'espionage')?.rank || 22;
  const detectedByOdran = valSpy >= 28 || espRank >= 24;

  const isSmelterLeak = currentDay % 16 === 0;
  const anomaly = {
    id: `anom_cassian_d${currentDay}`,
    day: currentDay,
    suspectId: 'cassian_garamov',
    recipientId: 'severic_nhal',
    originNode: 'blackthorne_keep',
    targetNode: 'valedorn_city',
    routeHint: isSmelterLeak ? 'Upper Keep Ledger Archive -> Southern Smelter Relay' : 'Frostgate Exchange Pouch -> Blackfen Toll Factors',
    cipherHash: `CASS-D${currentDay}-${(currentDay * 97 + valSpy * 13) % 997}`,
    detectedByOdran,
    status: detectedByOdran ? 'flagged' : 'latent',
    summary: detectedByOdran
      ? `Odran Voss intercepted an unlogged cipher stub dispatched toward Severic Nhal (${isSmelterLeak ? 'smelter tally leak' : 'muster roster excerpt'}).`
      : 'Unlogged correspondence slipped south past Frostgate outer clerks.'
  };
  state.intelligence.anomalies.unshift(anomaly);
  if (state.intelligence.anomalies.length > 12) state.intelligence.anomalies.length = 12;

  if (inq.stage === 'latent') inq.stage = 'leak_active';

  // Tie active leaks to real patrol/supply cost (Stage B: The Human Cost)
  recordCassianLeakImpact(state, graph, {
    leakKind: isSmelterLeak ? 'smelter_escort_schedule' : 'patrol_roster',
    patrolCasualties: isSmelterLeak ? 2 : 3,
    supplyInterceptedT: isSmelterLeak ? 14 : 20,
    targetNode: isSmelterLeak ? 'ironvein' : 'blackfen',
    detail: `Following cipher ${anomaly.cipherHash}, raiders struck a Blackthorne patrol near ${isSmelterLeak ? 'Ironvein' : 'Blackfen'}.`
  });

  if (detectedByOdran) {
    addCassianEvidencePiece(state, {
      id: `ev_stub_${anomaly.id}`,
      kind: isSmelterLeak ? 'payment_ledger' : 'cipher_stub',
      title: `Odran Intercept (${anomaly.cipherHash})`,
      provenance: 'Odran Voss Counter-Watch',
      acquiredVia: 'cipher_interception',
      confidence: 0.84,
      verified: true,
      day: currentDay,
      sourceAnomalyId: anomaly.id,
      summary: anomaly.summary
    });

    state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure = Math.min(100, (state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure || 18) + 2);
    if (Array.isArray(state.alerts)) {
      state.alerts.unshift({
        id: `odran_lead_${currentDay}`,
        kind: 'intrigue',
        title: `Odran Voss: Cipher Anomaly (${anomaly.cipherHash})`,
        detail: anomaly.summary,
        read: false
      });
      if (state.alerts.length > 24) state.alerts.length = 24;
    }
    queueEpistemicEvent(state, graph, {
      eventId: anomaly.id,
      summary: anomaly.summary,
      originNodeId: 'blackthorne_keep',
      source: 'Odran Voss Counter-Watch',
      kind: 'secret',
      confidence: 0.92,
      secretHolders: [...inq.authorizedSecretHolders, 'odran_voss'],
      tags: ['cassian', 'veiled', 'cipher']
    });
  }
  return anomaly;
}

export function resolveIntelligenceAnomaly(state, graph, anomalyId, decision = 'confront_privately') {
  const anom = state?.intelligence?.anomalies?.find(a => a.id === anomalyId);
  if (!anom || anom.status === 'resolved') {
    return { ok: false, message: 'Counter-intelligence anomaly already resolved or unavailable.' };
  }
  if (!state.politics.storyFlags) state.politics.storyFlags = {};
  anom.status = 'resolved';
  anom.resolution = decision;

  if (decision === 'turn_disinfo') {
    state.politics.storyFlags.veiled_leak_turned = true;
    const valRing = state.roguery?.spyNetworks?.find(n => n.targetId === 'valedorn_city');
    if (valRing) {
      valRing.active = true;
      valRing.strength = Math.min(100, (valRing.strength || 34) + 18);
    }
    recordDirectedRelationshipDelta(state, 'odran_voss', 'eldar_garamov', { trust: 6, respect: 8 }, {
      label: `Turned Cassian Channel (${anom.cipherHash})`,
      axis: 'respect',
      delta: 8
    });
    return { ok: true, message: `Odran Voss seeded fabricated muster figures down ${anom.cipherHash} (+18% Valedorn Spy Penetration).` };
  }

  if (decision === 'seal_archives') {
    state.politics.storyFlags.veiled_leak_sealed = true;
    state.morality.legality = Math.min(100, (state.morality.legality || 56) + 6);
    state.morality.dread = Math.min(100, (state.morality.dread || 18) + 4);
    if (state.livingRealm?.polityPolitics?.garamov_domain) {
      state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure = Math.max(6, state.livingRealm.polityPolitics.garamov_domain.conspiracyPressure - 8);
    }
    return { ok: true, message: `Sealed Upper Keep cipher locks and revoked exterior courier stamps (-8% Conspiracy Pressure, +6 Legality).` };
  }

  if (decision === 'public_indictment') {
    const inq = ensureCassianInquiryState(state);
    if (!inq.evidence.some(e => e.sourceAnomalyId === anom.id && e.kind !== 'matching_seal')) {
      addCassianEvidencePiece(state, {
        id: `ev_stub_${anom.id}`,
        kind: 'cipher_stub',
        title: `Intercepted Anomaly Stub (${anom.cipherHash || anom.id})`,
        provenance: 'Odran Voss Counter-Watch',
        acquiredVia: 'anomaly_trace',
        confidence: 0.85,
        verified: true,
        sourceAnomalyId: anom.id,
        summary: anom.summary || `Flagged courier packet ${anom.cipherHash || anom.id}.`
      });
    }
    addCassianEvidencePiece(state, {
      id: `ev_match_${anom.id}`,
      kind: 'matching_seal',
      title: `Sealed Courier Trace (${anom.cipherHash})`,
      provenance: 'Blackthorne Gate & Chancery Audit',
      acquiredVia: 'forensic_audit',
      confidence: 0.9,
      verified: true,
      sourceAnomalyId: anom.id,
      summary: `Verified seal match tying ${anom.cipherHash} to Cassian Garamov's study.`
    });
    confrontCassian(state, graph, { approach: 'evidence_backed' });
    const jRes = judgeCassian(state, graph, 'public_tribunal');
    return { ok: true, exposedVeiledCourt: true, judgment: jRes.judgment, message: `Publicly indicted the Veiled Court blood-ledger (${anom.cipherHash}), exposing Cassian Garamov's channel before the High Court.` };
  }

  // confront_privately
  const inqPriv = ensureCassianInquiryState(state);
  if (!inqPriv.evidence.some(e => e.sourceAnomalyId === anom.id && e.kind !== 'matching_seal')) {
    addCassianEvidencePiece(state, {
      id: `ev_stub_${anom.id}`,
      kind: 'cipher_stub',
      title: `Intercepted Anomaly Stub (${anom.cipherHash || anom.id})`,
      provenance: 'Odran Voss Counter-Watch',
      acquiredVia: 'anomaly_trace',
      confidence: 0.85,
      verified: true,
      sourceAnomalyId: anom.id,
      summary: anom.summary || `Flagged courier packet ${anom.cipherHash || anom.id}.`
    });
  }
  addCassianEvidencePiece(state, {
    id: `ev_match_${anom.id}`,
    kind: 'matching_seal',
    title: `Sealed Courier Trace (${anom.cipherHash})`,
    provenance: 'Odran Voss Vault Audit',
    acquiredVia: 'forensic_audit',
    confidence: 0.88,
    verified: true,
    sourceAnomalyId: anom.id,
    summary: `Verified cipher blotter trace tying ${anom.cipherHash} to Cassian Garamov.`
  });
  const confRes = confrontCassian(state, graph, { approach: 'quiet_kinship' });
  const jRes = judgeCassian(state, graph, 'household_confinement');
  return { ok: true, exposedVeiledCourt: true, confrontation: confRes, judgment: jRes.judgment, message: `Confronted Cassian Garamov privately with ${anom.cipherHash}; unmasked and sealed the Veiled Court leak.` };
}

/**
 * Explainable Per-Elector Decision Model:
 * Computes live weighted criteria, leaning classification, exact points to flip,
 * and concrete actionable vote levers for each of the Seven Electors.
 */
export function computeElectorDecisionBreakdown(state, electorId) {
  const el = state?.politics?.electors?.find(x => x.id === electorId || x.characterId === electorId);
  if (!el) return null;

  const eco = state.economy || {};
  const mor = state.morality || {};
  const pol = state.politics || {};
  const lr = state.livingRealm || {};
  const rel = getDirectedRelationship(state, el.characterId, 'eldar_garamov') || { trust: 50, standing: 50, respect: 50 };
  const relTrust = rel.trust ?? 50;
  const relRespect = rel.respect ?? 50;
  const domainLegit = lr.polityPolitics?.garamov_domain?.legitimacy ?? 84;
  const grainOk = (eco.grainStoresT ?? 0) >= 1400;
  const permitsCount = (pol.domainPermits || []).length;
  const flags = pol.storyFlags || {};

  const factors = [
    { label: 'Personal Trust & Respect', score: Math.round((relTrust + relRespect) * 0.25), max: 50 },
    { label: 'Domain Legitimacy & Compact', score: Math.round((domainLegit / 100) * 20), max: 20 }
  ];
  const levers = [];

  if (el.id === 'goldmere_elector') {
    const flow = Math.round(((lr.tradeRoutes?.find(r => r.id === 'route_goldmere_frostgate')?.currentFlowRatio) ?? 0.9) * 20);
    factors.push({ label: 'Goldmere Grain Corridor Flow', score: flow, max: 20 });
    factors.push({ label: 'Frostgate Granary Contracts', score: grainOk ? 10 : 4, max: 10 });
    if (flow < 16) levers.push({ label: 'Escort & Secure Goldmere–Blackfen Corridor', action: 'open-drawer', target: 'trade' });
    if (!grainOk) levers.push({ label: 'Contract Goldmere Grain Beyond 1,400 t', action: 'import-grain', tonnes: 350 });
    levers.push({ label: 'Parley with Countess Elsbeth on Grain & River Accords', action: 'open-parley', target: el.characterId });
  } else if (el.id === 'ironvale_elector') {
    const steelBonus = (state.logistics?.equipment?.ironRepairStockT ?? 0) >= 10 ? 15 : 6;
    const deterrenceBonus = Math.min(15, Math.round(((mor.dread ?? 18) + 30) * 0.2));
    factors.push({ label: 'Ironvale Foundry & Steel Contracts', score: steelBonus, max: 15 });
    factors.push({ label: 'Northern Military Deterrence', score: deterrenceBonus, max: 15 });
    if (steelBonus < 15) levers.push({ label: 'Procure Ironvale Repair Iron at Exchange Market', action: 'buy-iron-stock', tonnes: 5 });
    levers.push({ label: 'Parley with Lord Oswin on Foundry Tariffs', action: 'open-parley', target: el.characterId });
  } else if (el.id === 'church_first_light') {
    const honourBonus = Math.min(18, Math.round(((mor.honour ?? 42) + 20) * 0.18));
    const sealsBonus = flags.flag_seals_stage_3 ? 12 : flags.flag_seals_stage_1 ? 5 : 0;
    factors.push({ label: 'Honour Without Vanity & Law', score: honourBonus, max: 18 });
    factors.push({ label: 'Seven Seals Forensic Integrity', score: sealsBonus, max: 12 });
    if (!flags.flag_seals_stage_3) levers.push({ label: 'Publish Corroborated Seven Seals Inquiry Dossier', action: 'open-drawer', target: 'chronicle' });
    levers.push({ label: 'Parley with Pontiff-King Aurelian IX', action: 'open-parley', target: el.characterId });
  } else if (el.id === 'western_houses') {
    const legalBonus = Math.min(15, Math.round(((mor.legality ?? 56) + 20) * 0.15));
    const valedornPacts = (lr.diplomaticPacts || []).filter(p => p.status === 'active' && p.parties?.includes('garamov_domain') && (p.parties?.includes('valedorn') || p.type === 'defensive_pact')).length;
    const orderBonus = Math.min(15, 6 + valedornPacts * 4 + (domainLegit >= 75 ? 5 : 0));
    factors.push({ label: 'Constitutional Quorum Legality', score: legalBonus, max: 15 });
    factors.push({ label: 'Western Peerage & Succession Order', score: orderBonus, max: 15 });
    levers.push({ label: 'Cite Law of the Seven Electors with Lord Ashbourne', action: 'open-parley', target: el.characterId });
    levers.push({ label: 'Send Formal Embassy (1,200 SM)', action: 'court-elector', target: el.id });
  } else if (el.id === 'chartered_cities') {
    const tradeBonus = Math.min(18, Math.round((eco.tradeFlowMultiplier ?? 1) * 14));
    const solvencyScore = (eco.debtSM ?? 0) === 0 && (eco.treasurySM ?? 0) >= 20000 ? 12 : (eco.debtSM ?? 0) === 0 ? 8 : 3;
    factors.push({ label: 'Continental Chartered Trade Flow', score: tradeBonus, max: 18 });
    factors.push({ label: 'Bursar Solvency & Debt Covenant', score: solvencyScore, max: 12 });
    if ((eco.tradeFlowMultiplier ?? 1) < 0.9) levers.push({ label: 'Protect Chartered Trade Corridors', action: 'open-drawer', target: 'trade' });
    levers.push({ label: 'Parley with Magister Lysa Quill on Tariffs & Solvency', action: 'open-parley', target: el.characterId });
  } else if (el.id === 'northern_marches') {
    const mobilized = state.logistics?.blackBanner?.mobilizedStrength ?? 200;
    const bannerMorale = state.logistics?.blackBanner?.morale ?? 94;
    const readinessScore = Math.min(15, Math.round((mobilized / 800) * 8 + (bannerMorale / 100) * 7));
    const frontierScore = permitsCount <= 1 ? 15 : 8;
    factors.push({ label: 'Black Banner Frontier Readiness', score: readinessScore, max: 15 });
    factors.push({ label: 'Closed-Frontier Mountain Covenant', score: frontierScore, max: 15 });
    if (mobilized < 420) levers.push({ label: 'Muster Black Banner Field Billets', action: 'open-drawer', target: 'logistics' });
    levers.push({ label: 'Parley with Marquess Valric Thornwall', action: 'open-parley', target: el.characterId });
  } else if (el.id === 'veyrmark_elector') {
    const silvercrossSt = lr.settlementStates?.silvercross;
    const roadRoute = lr.tradeRoutes?.find(r => Array.isArray(r.nodes) && r.nodes.includes('silvercross'));
    const crossroadsScore = Math.min(15, Math.round(((roadRoute?.currentFlowRatio ?? 0.85) * 10) + ((silvercrossSt && !silvercrossSt.underSiege && (silvercrossSt.unrest ?? 10) < 35) ? 5 : 1)));
    const pactCount = (lr.diplomaticPacts || []).filter(p => p.status === 'active' && p.parties?.includes('garamov_domain')).length;
    const accordsScore = Math.min(15, 5 + pactCount * 4);
    factors.push({ label: 'Silvercross Crossroads Security', score: crossroadsScore, max: 15 });
    factors.push({ label: 'Active Crownland Accords', score: accordsScore, max: 15 });
    levers.push({ label: 'Parley with Grand Duke Othmar of Veyrmark', action: 'open-parley', target: el.characterId });
    levers.push({ label: 'Send Formal Embassy (1,200 SM)', action: 'court-elector', target: el.id });
  } else {
    const pactCount = (lr.diplomaticPacts || []).filter(p => p.status === 'active' && p.parties?.includes('garamov_domain')).length;
    factors.push({ label: 'Closed-Frontier Covenant Peace', score: permitsCount <= 1 ? 15 : 8, max: 15 });
    factors.push({ label: 'Active Crownland Accords', score: Math.min(15, pactCount * 5 + 5), max: 15 });
    levers.push({ label: `Open Parley with ${el.holder.split(' (')[0]}`, action: 'open-parley', target: el.characterId });
    levers.push({ label: 'Send Formal Embassy (1,200 SM)', action: 'court-elector', target: el.id });
  }

  const domainBreaches = (lr.diplomaticPacts || []).filter(p => p.status === 'breached' && p.breachedBy === 'garamov_domain');
  if (domainBreaches.length > 0) {
    factors.push({
      label: 'Oath-Breach Credibility Penalty',
      score: -Math.min(18, domainBreaches.length * 9),
      max: 0
    });
  }

  // Explicit zero support must remain 0 (never clobbered into 50 via `||`)
  const support = Math.round(el.eldarSupport ?? 50);
  const pointsToFlip = el.leaning === 'eldar_garamov' ? 0 : Math.max(0, 70 - support);
  const currentLeaning = el.leaning === 'eldar_garamov'
    ? 'Pledged to Eldar'
    : support >= 62
      ? 'Leaning Eldar'
      : support >= 46
        ? 'Undecided'
        : `Backing ${String(el.leaning || 'Rival').replace(/_/g, ' ')}`;

  // Explicitly distinguish public support, private preference, formal commitment, and authenticated legal ballot.
  // A large army creates deterrence influence, never automatic legal recognition without legitimacy >= 70.
  const privateAffinity = Math.round((relTrust * 0.55) + (relRespect * 0.45) - domainBreaches.length * 8);
  const privatePreference = privateAffinity >= 64
    ? 'eldar_garamov'
    : privateAffinity <= 42
      ? (el.leaning && el.leaning !== 'eldar_garamov' ? el.leaning : 'rival_claimant')
      : 'undecided';
  const formalCommitment = Boolean(el.leaning === 'eldar_garamov' && support >= 70);
  const authenticatedBallot = Boolean(formalCommitment && domainLegit >= 70);

  return {
    id: el.id,
    name: el.name,
    holder: el.holder,
    characterId: el.characterId,
    support,
    publicSupport: support,
    privatePreference,
    formalCommitment,
    authenticatedBallot,
    currentLeaning,
    pointsToFlip,
    factors,
    topActionableLevers: levers.slice(0, 2)
  };
}

/**
 * Direct Causal Hook: Tactical Battle Victory / Defeat impacts Legitimacy,
 * Commander Leverage, War Exhaustion, Directed Relationships, and Epistemic Dispatches.
 */
export function recordBattleCausalImpact(state, graph, aftermath = {}) {
  if (!state?.livingRealm) return null;
  const lr = state.livingRealm;
  const isVictory = String(aftermath.outcome || 'victory').toLowerCase() === 'victory';
  const domainPol = lr.polityPolitics.garamov_domain;
  const locId = state.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const title = aftermath.title || aftermath.scenarioId || 'Field Engagement';

  if (domainPol) {
    if (isVictory) {
      domainPol.legitimacy = clamp(domainPol.legitimacy + 6, 10, 100);
      domainPol.commanderLeverage.cedric_ravenshield = clamp((domainPol.commanderLeverage.cedric_ravenshield || 46) + 9, 15, 100);
      if (lr.npcAgents.cedric_ravenshield) lr.npcAgents.cedric_ravenshield.leverageScore = domainPol.commanderLeverage.cedric_ravenshield;
    } else {
      domainPol.legitimacy = clamp(domainPol.legitimacy - 11, 10, 100);
      domainPol.warExhaustion = clamp(domainPol.warExhaustion + 10, 0, 100);
      domainPol.conspiracyPressure = clamp(domainPol.conspiracyPressure + 8, 5, 100);
    }
  }

  recordDirectedRelationshipDelta(
    state,
    'cedric_ravenshield',
    'eldar_garamov',
    isVictory ? { respect: 6, loyalty: 4, trust: 3 } : { respect: -4, fear: 4 },
    {
      label: isVictory ? `Victory at ${title}` : `Costly defeat at ${title}`,
      axis: 'respect',
      delta: isVictory ? 6 : -4,
      decayPerMonth: 1
    }
  );
  recordDirectedRelationshipDelta(
    state,
    'rovan_iii',
    'eldar_garamov',
    isVictory ? { fear: 7, respect: 5 } : { fear: -6, rivalry: 6 },
    {
      label: isVictory ? `Black Banner triumph at ${title}` : `Banner setback at ${title}`,
      axis: 'fear',
      delta: isVictory ? 7 : -6,
      decayPerMonth: 1
    }
  );

  return appendCausalEvent(state, graph, {
    type: isVictory ? 'BATTLE_VICTORY_PRESTIGE' : 'MILITARY_DEFEAT_SHOCK',
    title: isVictory ? `Banner Victory at ${title}` : `Banner Setback at ${title}`,
    summary: isVictory
      ? `Grand Duke Eldar’s victory at ${title} raised Domain legitimacy to ${domainPol?.legitimacy}% and Cedric Ravenshield’s leverage to ${domainPol?.commanderLeverage?.cedric_ravenshield}%.`
      : `Defeat at ${title} cut Domain legitimacy to ${domainPol?.legitimacy}% and raised conspiracy pressure to ${domainPol?.conspiracyPressure}%.`,
    causeEventId: null,
    affectedEntities: ['eldar_garamov', 'cedric_ravenshield', 'garamov_domain', locId],
    stateMutations: isVictory
      ? ['polityPolitics.garamov_domain.legitimacy+6', 'commanderLeverage.cedric_ravenshield+9']
      : ['polityPolitics.garamov_domain.legitimacy-11', 'polityPolitics.garamov_domain.conspiracyPressure+8'],
    cooldownKey: `battle_${aftermath.battleId || `${isVictory ? 'win' : 'loss'}_${state.meta?.battlesWon || 0}_${state.meta?.battlesLost || 0}`}`,
    cooldownDays: 1,
    originNodeId: locId,
    notifyNpcs: ['cedric_ravenshield', 'aliya_jamiyeva', 'rovan_iii', 'isolde_valemont'],
    emotionalImpact: isVictory ? 0.65 : -0.75,
    salience: 0.9
  });
}

/**
 * Direct Causal Hook: Permit revocation or diplomatic breach triggers Oath-Breach retaliation
 */
export function recordPermitChangeCausalImpact(state, graph, polityId, granted) {
  if (!state?.livingRealm || !polityId) return null;
  const rulerByPolity = {
    garam: 'rovan_iii',
    valedorn: 'isolde_valemont',
    ashen: 'darius_varkhan',
    ordel: 'talia_ordel',
    avarran: 'yseld_avarenne',
    steppe: 'arslan_temur'
  };
  const rulerId = rulerByPolity[polityId];
  if (!rulerId) return null;
  const cooldownKey = `permit_${polityId}_${granted ? 'on' : 'off'}`;
  if (isEventOnCooldown(state, cooldownKey)) return null;

  const ev = appendCausalEvent(state, graph, {
    type: granted ? 'FRONTIER_PERMIT_GRANTED' : 'FRONTIER_PERMIT_REVOKED',
    title: granted ? `Entry Warrant Issued to ${polityId}` : `Closed Frontier Sealed Against ${polityId}`,
    summary: granted
      ? `Eldar issued a lawful Compact entry warrant for ${polityId} via Frostgate.`
      : `Eldar revoked ${polityId}’s entry warrant, raising border friction along the northern corridor.`,
    causeEventId: null,
    affectedEntities: ['garamov_domain', polityId, rulerId],
    stateMutations: [granted ? `rel(${rulerId}->eldar).trust+5` : `rel(${rulerId}->eldar).rivalry+7`],
    cooldownKey,
    cooldownDays: 4,
    originNodeId: 'frostgate',
    notifyNpcs: [rulerId, 'aliya_jamiyeva', 'cedric_ravenshield'],
    emotionalImpact: granted ? 0.3 : -0.45,
    salience: 0.72
  });
  if (ev) {
    recordDirectedRelationshipDelta(
      state,
      rulerId,
      'eldar_garamov',
      granted ? { trust: 5, respect: 3, rivalry: -4 } : { trust: -6, rivalry: 7 },
      {
        label: granted ? 'Granted Frostgate entry warrant' : 'Revoked Closed-Frontier entry permit',
        axis: granted ? 'trust' : 'rivalry',
        delta: granted ? 5 : 7,
        decayPerMonth: 1
      }
    );
  }
  return ev;
}

// ---------------------------------------------------------------------------
// SCHEMA V4 MIGRATION & STATE-INVARIANT VALIDATOR
// ---------------------------------------------------------------------------

/**
 * Cleanly migrate legacy Sprint 1–3 saves (missing schemaVersion or < 4) into Schema v4.
 */
export function migrateSaveStateToV4(rawParsed, graph) {
  if (!rawParsed || typeof rawParsed !== 'object') {
    throw new Error('Cannot migrate empty save payload.');
  }
  const parsed = rawParsed._bwCompact ? expandSnapshotObject(rawParsed) : rawParsed;
  const rawVer = parsed.meta?.schemaVersion ?? parsed.schemaVersion;
  if (rawVer !== undefined && rawVer !== null) {
    const sv = Number(rawVer);
    if (!Number.isFinite(sv) || sv < 1 || sv > SAVE_SCHEMA_VERSION) {
      throw new Error(`Unsupported save schema version (${rawVer}); supported versions are 1–${SAVE_SCHEMA_VERSION}.`);
    }
  }
  const srcVersion = Number(rawVer || 3);
  const baseLiving = createInitialLivingRealmState(graph, parsed.economy, parsed.logistics, parsed.politics);

  if (!parsed.livingRealm || srcVersion < SAVE_SCHEMA_VERSION) {
    // Hydrate livingRealm coherently from legacy Sprint 3 state
    const migrated = {
      ...baseLiving,
      ...(parsed.livingRealm || {}),
      schemaVersion: SAVE_SCHEMA_VERSION
    };
    migrated.tradeRoutes = Array.isArray(parsed.livingRealm?.tradeRoutes) && parsed.livingRealm.tradeRoutes.length
      ? parsed.livingRealm.tradeRoutes
      : baseLiving.tradeRoutes;
    migrated.settlementStates = {
      ...baseLiving.settlementStates,
      ...(parsed.livingRealm?.settlementStates || {})
    };
    migrated.polityPolitics = {
      ...baseLiving.polityPolitics,
      ...(parsed.livingRealm?.polityPolitics || {})
    };
    migrated.diplomaticPacts = Array.isArray(parsed.livingRealm?.diplomaticPacts)
      ? parsed.livingRealm.diplomaticPacts
      : baseLiving.diplomaticPacts;
    migrated.directedRelationships = {
      ...baseLiving.directedRelationships,
      ...(parsed.livingRealm?.directedRelationships || {})
    };
    migrated.epistemicKnowledge = {
      ...baseLiving.epistemicKnowledge,
      ...(parsed.livingRealm?.epistemicKnowledge || {})
    };
    migrated.npcAgents = {
      ...baseLiving.npcAgents,
      ...(parsed.livingRealm?.npcAgents || {})
    };
    migrated.independentCompanies = {
      ...baseLiving.independentCompanies,
      ...(parsed.livingRealm?.independentCompanies || {})
    };
    migrated.characterLives = {
      ...baseLiving.characterLives,
      ...(parsed.livingRealm?.characterLives || {})
    };
    migrated.socialEncounterLog = Array.isArray(parsed.livingRealm?.socialEncounterLog)
      ? parsed.livingRealm.socialEncounterLog
      : [];
    migrated.causalEvents = Array.isArray(parsed.livingRealm?.causalEvents) && parsed.livingRealm.causalEvents.length
      ? parsed.livingRealm.causalEvents
      : baseLiving.causalEvents;
    migrated.archivedCausalEventIndex = {
      ...(baseLiving.archivedCausalEventIndex || {}),
      ...(parsed.livingRealm?.archivedCausalEventIndex || {})
    };
    migrated.pendingDispatches = Array.isArray(parsed.livingRealm?.pendingDispatches)
      ? parsed.livingRealm.pendingDispatches
      : [];
    migrated.pendingPersonalConsequences = Array.isArray(parsed.livingRealm?.pendingPersonalConsequences)
      ? parsed.livingRealm.pendingPersonalConsequences
      : [];
    migrated.deliveredPersonalConsequenceIds = Array.isArray(parsed.livingRealm?.deliveredPersonalConsequenceIds)
      ? parsed.livingRealm.deliveredPersonalConsequenceIds
      : [];
    migrated.rejectedEpistemicDispatches = Array.isArray(parsed.livingRealm?.rejectedEpistemicDispatches)
      ? parsed.livingRealm.rejectedEpistemicDispatches
      : [];
    migrated.eventCooldowns = {
      ...baseLiving.eventCooldowns,
      ...(parsed.livingRealm?.eventCooldowns || {})
    };
    migrated.lastTickReport = {
      ...baseLiving.lastTickReport,
      ...(parsed.livingRealm?.lastTickReport || {})
    };

    // Derive Sprint 4 state coherently from legacy Sprint 3 (<v4) battlesWon/battlesLost ONLY (never double-apply on v4->v5 migration!)
    if (srcVersion < 4 && migrated.polityPolitics.garamov_domain) {
      const wins = Number(parsed.meta?.battlesWon || 0);
      const losses = Number(parsed.meta?.battlesLost || 0);
      migrated.polityPolitics.garamov_domain.legitimacy = clamp(
        migrated.polityPolitics.garamov_domain.legitimacy + wins * 4 - losses * 8,
        15,
        100
      );
    }
    if (parsed.npcMemories && typeof parsed.npcMemories === 'object') {
      for (const [npcId, mem] of Object.entries(parsed.npcMemories)) {
        const key = makeDirectedEdgeKey(npcId, 'eldar_garamov');
        if (migrated.directedRelationships[key] && mem) {
          if (Number.isFinite(mem.trust)) migrated.directedRelationships[key].trust = clamp(mem.trust, 0, 100);
          if (Number.isFinite(mem.loyalty)) migrated.directedRelationships[key].loyalty = clamp(mem.loyalty, 0, 100);
          if (Number.isFinite(mem.respect)) migrated.directedRelationships[key].respect = clamp(mem.respect, 0, 100);
        }
      }
    }

    parsed.livingRealm = migrated;
  } else if (!parsed.livingRealm.archivedCausalEventIndex || typeof parsed.livingRealm.archivedCausalEventIndex !== 'object') {
    parsed.livingRealm.archivedCausalEventIndex = {};
  }

  // Add the independent-company ledger to existing schema-v4 saves without resetting any recorded contracts.
  if (parsed.livingRealm) {
    const baseCompanies = baseLiving.independentCompanies || {};
    const savedCompanies = parsed.livingRealm.independentCompanies || {};
    parsed.livingRealm.independentCompanies = { ...baseCompanies, ...savedCompanies };
    const baseGreyPennon = baseCompanies.grey_pennon_company;
    const savedGreyPennon = savedCompanies.grey_pennon_company || {};
    if (baseGreyPennon) {
      parsed.livingRealm.independentCompanies.grey_pennon_company = {
        ...baseGreyPennon,
        ...savedGreyPennon,
        personnel: { ...baseGreyPennon.personnel, ...(savedGreyPennon.personnel || {}) },
        finances: { ...baseGreyPennon.finances, ...(savedGreyPennon.finances || {}) },
        activeContracts: Array.isArray(savedGreyPennon.activeContracts) ? savedGreyPennon.activeContracts : baseGreyPennon.activeContracts,
        pendingOffers: Array.isArray(savedGreyPennon.pendingOffers) ? savedGreyPennon.pendingOffers : baseGreyPennon.pendingOffers,
        completedContracts: Array.isArray(savedGreyPennon.completedContracts) ? savedGreyPennon.completedContracts : baseGreyPennon.completedContracts
      };
    }
  }
  // Ensure new schema-v4 causal fields (corridorDamage, harvestYieldRatio, commercialActivity, consequenceIds) always exist after load/migration
  if (parsed.livingRealm) {
    if (!parsed.livingRealm.corridorDamage || typeof parsed.livingRealm.corridorDamage !== 'object') {
      parsed.livingRealm.corridorDamage = {};
    }
    if (!parsed.livingRealm.crisisBacklogDays || typeof parsed.livingRealm.crisisBacklogDays !== 'object') {
      parsed.livingRealm.crisisBacklogDays = {};
    }
    if (!Array.isArray(parsed.livingRealm.pendingPersonalConsequences)) {
      parsed.livingRealm.pendingPersonalConsequences = [];
    }
    if (!Array.isArray(parsed.livingRealm.deliveredPersonalConsequenceIds)) {
      parsed.livingRealm.deliveredPersonalConsequenceIds = [];
    }
    if (!Array.isArray(parsed.livingRealm.rejectedEpistemicDispatches)) {
      parsed.livingRealm.rejectedEpistemicDispatches = [];
    }
    if (!parsed.livingRealm.characterLives || typeof parsed.livingRealm.characterLives !== 'object') {
      parsed.livingRealm.characterLives = baseLiving.characterLives;
    }
    if (!Array.isArray(parsed.livingRealm.socialEncounterLog)) {
      parsed.livingRealm.socialEncounterLog = [];
    }
    if (parsed.livingRealm.settlementStates && typeof parsed.livingRealm.settlementStates === 'object') {
      for (const st of Object.values(parsed.livingRealm.settlementStates)) {
        if (st && !Number.isFinite(st.harvestYieldRatio)) st.harvestYieldRatio = 1.0;
        if (st && !Number.isFinite(st.commercialActivity)) st.commercialActivity = st.tradeIntegrity ?? 100;
      }
    }
    if (Array.isArray(parsed.livingRealm.causalEvents)) {
      for (const ev of parsed.livingRealm.causalEvents) {
        if (ev && !Array.isArray(ev.consequenceIds)) ev.consequenceIds = [];
      }
    }
    if (!parsed.livingRealm.warCouncil || typeof parsed.livingRealm.warCouncil !== 'object') {
      parsed.livingRealm.warCouncil = {
        summonedCommanders: {},
        activeDirectives: {},
        directiveHistory: []
      };
    } else {
      if (!parsed.livingRealm.warCouncil.summonedCommanders || typeof parsed.livingRealm.warCouncil.summonedCommanders !== 'object') {
        parsed.livingRealm.warCouncil.summonedCommanders = {};
      }
      if (!parsed.livingRealm.warCouncil.activeDirectives || typeof parsed.livingRealm.warCouncil.activeDirectives !== 'object') {
        parsed.livingRealm.warCouncil.activeDirectives = {};
      }
      if (!Array.isArray(parsed.livingRealm.warCouncil.directiveHistory)) {
        parsed.livingRealm.warCouncil.directiveHistory = [];
      }
    }
  }

  // Normalize party locations across save payloads so currentNodeId and locationId match
  if (parsed.logistics?.playerParty) {
    resolvePartyLocation(parsed.logistics.playerParty);
  }
  if (Array.isArray(parsed.parties)) {
    for (const pt of parsed.parties) resolvePartyLocation(pt);
  }

  // Normalize diplomatic pact lifecycle fields for all saves (v3 & v4)
  if (Array.isArray(parsed.livingRealm?.diplomaticPacts)) {
    parsed.livingRealm.diplomaticPacts = parsed.livingRealm.diplomaticPacts.map((p, idx) => ({
      ...p,
      id: p.id || `pact_migrated_${idx}`,
      label: p.label || p.terms || `${p.type || 'treaty'} (${(p.parties || []).join(' / ')})`,
      status: VALID_PACT_STATUSES.includes(p.status) ? p.status : 'active',
      parties: Array.isArray(p.parties) ? [...p.parties] : []
    }));
  }

  parsed.politics = parsed.politics || {};
  if (!Array.isArray(parsed.politics.polityActionLog)) parsed.politics.polityActionLog = [];
  if (!parsed.politics.factionPostures || typeof parsed.politics.factionPostures !== 'object') {
    parsed.politics.factionPostures = {};
  }
  if (!Array.isArray(parsed.wars)) parsed.wars = [];
  if (!Array.isArray(parsed.warHistory)) parsed.warHistory = [];
  if (!Array.isArray(parsed.truces)) parsed.truces = [];
  if (!Array.isArray(parsed.claims)) parsed.claims = [];
  if (!Array.isArray(parsed.battleHistory)) {
    parsed.battleHistory = Array.isArray(parsed.chronicle?.battleHistory)
      ? [...parsed.chronicle.battleHistory]
      : [];
  }
  if (parsed.chronicle && !Array.isArray(parsed.chronicle)) {
    delete parsed.chronicle;
  }
  if (parsed.npcMemories && typeof parsed.npcMemories === 'object') {
    for (const rec of Object.values(parsed.npcMemories)) {
      if (!rec || typeof rec !== 'object' || !rec.conversationThread || typeof rec.conversationThread !== 'object') continue;
      if (!Array.isArray(rec.conversationThread.unresolvedGrievances)) {
        rec.conversationThread.unresolvedGrievances = [];
      }
    }
  }
  ensureCassianInquiryState(parsed);
  ensureVeyraGrainCrisisState(parsed);
  ensureGovernedContinentState(parsed, null);
  if (parsed.dynasty?.regency) {
    if (!Array.isArray(parsed.dynasty.regency.pendingDecisions)) parsed.dynasty.regency.pendingDecisions = [];
    if (!Array.isArray(parsed.dynasty.regency.completedDecisions)) parsed.dynasty.regency.completedDecisions = [];
    if (!parsed.dynasty.regency.disagreementState) parsed.dynasty.regency.disagreementState = 'none';
  }

  parsed.meta = {
    ...(parsed.meta || {}),
    schemaVersion: SAVE_SCHEMA_VERSION,
    version: '5.0.0',
    migratedFromVersion: srcVersion < SAVE_SCHEMA_VERSION ? srcVersion : (parsed.meta?.migratedFromVersion ?? null),
    rngCalls: Number.isFinite(parsed.meta?.rngCalls) ? parsed.meta.rngCalls : 0,
    appliedBattleIds: Array.isArray(parsed.meta?.appliedBattleIds) ? [...parsed.meta.appliedBattleIds] : []
  };

  return parsed;
}

export const migrateSaveStateToLatest = migrateSaveStateToV4;

const TRANSIENT_STATE_KEYS = new Set([
  '_cache',
  'dirtyMask',
  'selectorCache',
  'uiFilters',
  'renderCache',
  'omniscientMapDebug',
  'lastDailyChecksum',
  'lastDomainFingerprints',
  'lastInvariantStatus',
  'invariantWarnings',
  'savedAt',
  'timestamp',
  'guidanceLevel'
]);

function fnv1a32Hex(str, seed = 0x811c9dc5) {
  let hash = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function fnv1a64Hex(str) {
  const hi = fnv1a32Hex(str, 0x811c9dc5);
  const lo = fnv1a32Hex(str, 0x9e3779b1);
  return `${hi}${lo}`;
}

/**
 * Canonical, deterministic value normalizer for authoritative simulation state.
 * Sorts object keys lexicographically, strips transient presentation caches,
 * normalizes -0 / NaN / Infinity / typed arrays cleanly, and avoids circular hangs.
 */
export function canonicalizeAuthoritativeValue(value, seen = new WeakSet()) {
  if (value === null || value === undefined) return null;
  const t = typeof value;
  if (t === 'boolean' || t === 'string') return value;
  if (t === 'number') {
    if (Number.isNaN(value)) return '__NAN__';
    if (value === Infinity) return '__POS_INF__';
    if (value === -Infinity) return '__NEG_INF__';
    // Preserve full IEEE-754 finite precision (only normalize -0 -> 0) so sub-1e-4 drift is never masked
    return Object.is(value, -0) ? 0 : value;
  }
  if (t === 'function' || t === 'symbol') return null;
  if (value instanceof Set) {
    if (seen.has(value)) return '__CIRCULAR__';
    seen.add(value);
    const items = Array.from(value, v => canonicalizeAuthoritativeValue(v, seen))
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    seen.delete(value);
    return { __type: 'Set', values: items };
  }
  if (value instanceof Map) {
    if (seen.has(value)) return '__CIRCULAR__';
    seen.add(value);
    const entries = Array.from(value.entries(), ([k, v]) => [canonicalizeAuthoritativeValue(k, seen), canonicalizeAuthoritativeValue(v, seen)])
      .sort((a, b) => JSON.stringify(a[0]).localeCompare(JSON.stringify(b[0])));
    seen.delete(value);
    return { __type: 'Map', entries };
  }
  if (ArrayBuffer.isView(value)) {
    return Array.from(value, v => {
      if (typeof v !== 'number') return v;
      if (Number.isNaN(v)) return '__NAN__';
      if (v === Infinity) return '__POS_INF__';
      if (v === -Infinity) return '__NEG_INF__';
      return Object.is(v, -0) ? 0 : v;
    });
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) return '__CIRCULAR__';
    seen.add(value);
    const out = new Array(value.length);
    for (let i = 0; i < value.length; i++) {
      out[i] = canonicalizeAuthoritativeValue(value[i], seen);
    }
    seen.delete(value);
    return out;
  }
  if (t === 'object') {
    if (seen.has(value)) return '__CIRCULAR__';
    seen.add(value);
    const keys = Object.keys(value).sort();
    const out = {};
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (TRANSIENT_STATE_KEYS.has(k) || k.startsWith('_')) continue;
      const v = value[k];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      out[k] = canonicalizeAuthoritativeValue(v, seen);
    }
    seen.delete(value);
    return out;
  }
  return null;
}

/**
 * Extract the 6 authoritative simulation domains from unified campaign state,
 * excluding transient presentation/UI caches (paused, speed, tutorialStep, debug flags, UI alerts).
 */
export function extractAuthoritativeDomains(rawState) {
  if (!rawState || typeof rawState !== 'object') {
    return {
      campaign: null,
      economy: null,
      military: null,
      politics: null,
      livingRealm: null,
      npcMemories: null
    };
  }
  const state = rawState._bwCompact ? expandSnapshotObject(rawState) : rawState;
  const meta = state.meta || {};
  const lr = state.livingRealm || null;
  return {
    campaign: canonicalizeAuthoritativeValue({
      meta: {
        seed: meta.seed ?? 0,
        rngCalls: meta.rngCalls ?? 0,
        toneMode: meta.toneMode || 'canon_grounded',
        playerCharacterId: meta.playerCharacterId || 'eldar_garamov',
        playerPolityId: meta.playerPolityId || 'garamov_domain',
        totalDaysElapsed: meta.totalDaysElapsed ?? 0,
        totalHoursElapsed: meta.totalHoursElapsed ?? 0,
        battlesWon: meta.battlesWon ?? 0,
        battlesLost: meta.battlesLost ?? 0,
        battleSequence: meta.battleSequence ?? 0,
        appliedBattleIds: meta.appliedBattleIds || [],
        ending: meta.ending || null,
        schemaVersion: meta.schemaVersion ?? SAVE_SCHEMA_VERSION
      },
      clock: state.clock || null,
      weather: state.weather || null,
      blackfrost: state.blackfrost || null,
      deepReach: state.deepReach || null,
      morality: state.morality || null,
      dynasty: state.dynasty || null,
      skills: state.skills || null,
      roguery: state.roguery || null,
      quests: state.quests || [],
      chronicleLog: state.chronicleLog || [],
      timelapse: state.timelapse || null,
      battleReplays: state.battleReplays || []
    }),
    economy: canonicalizeAuthoritativeValue(state.economy || null),
    military: canonicalizeAuthoritativeValue({
      logistics: state.logistics || null,
      parties: state.parties || [],
      martialRegister: state.martialRegister || null
    }),
    politics: canonicalizeAuthoritativeValue({
      politics: state.politics || null,
      dispatchResponses: state.dispatchResponses || {},
      worldEvents: state.worldEvents || [],
      eventEcosystem: state.eventEcosystem || null
    }),
    livingRealm: canonicalizeAuthoritativeValue({
      livingRealm: lr && lr.desirePaths
        ? (() => {
            const { desirePaths: _cosmeticDesirePaths, ...authoritativeLr } = lr;
            return authoritativeLr;
          })()
        : lr,
      worldExpansion: state.worldExpansion || null,
      intelligence: state.intelligence
        ? {
            lastKnownSightings: state.intelligence.lastKnownSightings || {},
            anomalies: state.intelligence.anomalies || []
          }
        : null
    }),
    npcMemories: canonicalizeAuthoritativeValue({
      npcMemories: state.npcMemories || {},
      persistentNpcMemories: state.persistentNpcMemories || {},
      resolvedTopics: state.resolvedTopics || {}
    })
  };
}

function hashDualStep(pair, code) {
  pair[0] = Math.imul(pair[0] ^ (code & 0xffff), 0x01000193) >>> 0;
  pair[1] = Math.imul(pair[1] ^ ((code + 0x9e37) & 0xffff), 0x01000193) >>> 0;
}

function hashDualStr(pair, str) {
  let h0 = Math.imul(pair[0] ^ (str.length & 0xffff), 0x01000193) >>> 0;
  let h1 = Math.imul(pair[1] ^ ((str.length + 0x9e37) & 0xffff), 0x01000193) >>> 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h0 = Math.imul(h0 ^ c, 0x01000193) >>> 0;
    h1 = Math.imul(h1 ^ (c + (i & 0xff)), 0x01000193) >>> 0;
  }
  pair[0] = h0;
  pair[1] = h1;
}

function hashAuthoritativePair(pair, value, seen = new WeakSet()) {
  if (value === null || value === undefined) { hashDualStep(pair, 0x10); return; }
  const t = typeof value;
  if (t === 'boolean') { hashDualStep(pair, value ? 0x11 : 0x12); return; }
  if (t === 'number') {
    if (Number.isNaN(value)) { hashDualStep(pair, 0x13); return; }
    if (value === Infinity) { hashDualStep(pair, 0x14); return; }
    if (value === -Infinity) { hashDualStep(pair, 0x15); return; }
    const norm = Object.is(value, -0) ? 0 : value;
    if (Number.isInteger(norm) && norm >= -2147483648 && norm <= 2147483647) {
      hashDualStep(pair, 0x16);
      const u = norm >>> 0;
      pair[0] = Math.imul(pair[0] ^ u, 0x01000193) >>> 0;
      pair[1] = Math.imul(pair[1] ^ ((u >>> 16) | ((u & 0xffff) << 16)), 0x01000193) >>> 0;
      return;
    }
    hashDualStep(pair, 0x26);
    hashDualStr(pair, String(norm));
    return;
  }
  if (t === 'string') {
    hashDualStep(pair, 0x17);
    hashDualStr(pair, value);
    return;
  }
  if (t === 'function' || t === 'symbol') { hashDualStep(pair, 0x10); return; }
  if (value instanceof Set) {
    if (seen.has(value)) { hashDualStep(pair, 0x1f); return; }
    seen.add(value);
    const items = Array.from(value, v => canonicalizeAuthoritativeValue(v, seen))
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    hashDualStep(pair, 0x18 + items.length);
    for (let i = 0; i < items.length; i++) hashAuthoritativePair(pair, items[i], seen);
    seen.delete(value);
    return;
  }
  if (value instanceof Map) {
    if (seen.has(value)) { hashDualStep(pair, 0x1f); return; }
    seen.add(value);
    const entries = Array.from(value.entries(), ([k, v]) => [canonicalizeAuthoritativeValue(k, seen), canonicalizeAuthoritativeValue(v, seen)])
      .sort((a, b) => JSON.stringify(a[0]).localeCompare(JSON.stringify(b[0])));
    hashDualStep(pair, 0x19 + entries.length);
    for (let i = 0; i < entries.length; i++) {
      hashAuthoritativePair(pair, entries[i][0], seen);
      hashAuthoritativePair(pair, entries[i][1], seen);
    }
    seen.delete(value);
    return;
  }
  if (ArrayBuffer.isView(value)) {
    hashDualStep(pair, 0x1a + value.length);
    for (let i = 0; i < value.length; i++) hashAuthoritativePair(pair, value[i], seen);
    return;
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) { hashDualStep(pair, 0x1f); return; }
    seen.add(value);
    hashDualStep(pair, 0x1b + value.length);
    for (let i = 0; i < value.length; i++) hashAuthoritativePair(pair, value[i], seen);
    seen.delete(value);
    return;
  }
  if (t === 'object') {
    if (seen.has(value)) { hashDualStep(pair, 0x1f); return; }
    seen.add(value);
    const keys = Object.keys(value).sort();
    hashDualStep(pair, 0x1c);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (TRANSIENT_STATE_KEYS.has(k) || k.startsWith('_')) continue;
      const v = value[k];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      hashDualStr(pair, k);
      hashAuthoritativePair(pair, v, seen);
    }
    seen.delete(value);
    return;
  }
  hashDualStep(pair, 0x10);
}

function hashDomain64(rawObj) {
  const pair = [0x811c9dc5, 0x9e3779b1];
  hashAuthoritativePair(pair, rawObj);
  return `${pair[0].toString(16).padStart(8, '0')}${pair[1].toString(16).padStart(8, '0')}`;
}

/**
 * Compute comprehensive 64-bit authoritative state fingerprint across all 6 simulation domains
 * using a zero-clone, zero-JSON-stringify streaming FNV-1a accumulator.
 */
export function computeAuthoritativeStateFingerprint(rawState) {
  if (!rawState || typeof rawState !== 'object') {
    const emptyHash = hashDomain64(null);
    const domains = { campaign: emptyHash, economy: emptyHash, military: emptyHash, politics: emptyHash, livingRealm: emptyHash, npcMemories: emptyHash };
    const composite = `${emptyHash}|${emptyHash}|${emptyHash}|${emptyHash}|${emptyHash}|${emptyHash}`;
    return { fullHash: fnv1a64Hex(composite), checksum8: fnv1a32Hex(composite), domains };
  }
  const state = rawState._bwCompact ? expandSnapshotObject(rawState) : rawState;
  const meta = state.meta || {};
  const lr = state.livingRealm || null;
  const campaignRaw = {
    meta: {
      seed: meta.seed ?? 0,
      rngCalls: meta.rngCalls ?? 0,
      toneMode: meta.toneMode || 'canon_grounded',
      playerCharacterId: meta.playerCharacterId || 'eldar_garamov',
      playerPolityId: meta.playerPolityId || 'garamov_domain',
      totalDaysElapsed: meta.totalDaysElapsed ?? 0,
      totalHoursElapsed: meta.totalHoursElapsed ?? 0,
      battlesWon: meta.battlesWon ?? 0,
      battlesLost: meta.battlesLost ?? 0,
      battleSequence: meta.battleSequence ?? 0,
      appliedBattleIds: meta.appliedBattleIds || [],
      ending: meta.ending || null,
      schemaVersion: meta.schemaVersion ?? SAVE_SCHEMA_VERSION
    },
    clock: state.clock || null,
    weather: state.weather || null,
    blackfrost: state.blackfrost || null,
    deepReach: state.deepReach || null,
    morality: state.morality || null,
    dynasty: state.dynasty || null,
    skills: state.skills || null,
    roguery: state.roguery || null,
    quests: state.quests || [],
    chronicleLog: state.chronicleLog || [],
    timelapse: state.timelapse || null,
    battleReplays: state.battleReplays || []
  };
  const domainHashes = {
    campaign: hashDomain64(campaignRaw),
    economy: hashDomain64(state.economy || null),
    military: hashDomain64({ logistics: state.logistics || null, parties: state.parties || [], martialRegister: state.martialRegister || null }),
    politics: hashDomain64({ politics: state.politics || null, dispatchResponses: state.dispatchResponses || {}, worldEvents: state.worldEvents || [], eventEcosystem: state.eventEcosystem || null }),
    livingRealm: hashDomain64({
      livingRealm: lr && lr.desirePaths
        ? (() => {
            const { desirePaths: _cosmeticDesirePaths, ...authoritativeLr } = lr;
            return authoritativeLr;
          })()
        : lr,
      worldExpansion: state.worldExpansion || null,
      intelligence: state.intelligence
        ? { lastKnownSightings: state.intelligence.lastKnownSightings || {}, anomalies: state.intelligence.anomalies || [] }
        : null
    }),
    npcMemories: hashDomain64({ npcMemories: state.npcMemories || {}, persistentNpcMemories: state.persistentNpcMemories || {}, resolvedTopics: state.resolvedTopics || {} })
  };
  const composite = [
    domainHashes.campaign,
    domainHashes.economy,
    domainHashes.military,
    domainHashes.politics,
    domainHashes.livingRealm,
    domainHashes.npcMemories
  ].join('|');
  return {
    fullHash: fnv1a64Hex(composite),
    checksum8: fnv1a32Hex(composite),
    domains: domainHashes
  };
}

function findFirstJsonDiff(a, b, path = '') {
  if (a === b) return null;
  if (a === null || b === null || typeof a !== typeof b) {
    return { path: path || '$', valueA: a, valueB: b };
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      return { path: path || '$', valueA: a, valueB: b };
    }
    const maxLen = Math.max(a.length, b.length);
    for (let i = 0; i < maxLen; i++) {
      if (i >= a.length) return { path: `${path}[${i}]`, valueA: undefined, valueB: b[i] };
      if (i >= b.length) return { path: `${path}[${i}]`, valueA: a[i], valueB: undefined };
      const sub = findFirstJsonDiff(a[i], b[i], `${path}[${i}]`);
      if (sub) return sub;
    }
    return null;
  }
  if (typeof a === 'object') {
    const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).sort();
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const nextPath = path ? `${path}.${k}` : k;
      if (!(k in a)) return { path: nextPath, valueA: undefined, valueB: b[k] };
      if (!(k in b)) return { path: nextPath, valueA: a[k], valueB: undefined };
      const sub = findFirstJsonDiff(a[k], b[k], nextPath);
      if (sub) return sub;
    }
    return null;
  }
  return { path: path || '$', valueA: a, valueB: b };
}

/**
 * Compare two campaign states across all 6 authoritative domains and pinpoint the exact
 * first divergent domain and nested property path when any discrepancy occurs.
 */
export function diffAuthoritativeStates(stateA, stateB) {
  const domA = extractAuthoritativeDomains(stateA);
  const domB = extractAuthoritativeDomains(stateB);
  const fpA = computeAuthoritativeStateFingerprint(stateA);
  const fpB = computeAuthoritativeStateFingerprint(stateB);
  const domainOrder = ['campaign', 'economy', 'military', 'politics', 'livingRealm', 'npcMemories'];

  if (fpA.fullHash === fpB.fullHash) {
    return {
      identical: true,
      dayA: (stateA?.meta?.totalDaysElapsed || 0) + 1,
      dayB: (stateB?.meta?.totalDaysElapsed || 0) + 1,
      firstDivergentDomain: null,
      firstDivergentPath: null,
      valueA: null,
      valueB: null,
      divergentDomains: [],
      domainHashesA: fpA.domains,
      domainHashesB: fpB.domains,
      summary: 'Authoritative gameplay states are bit-for-bit identical across all 6 domains.'
    };
  }

  const divergentDomains = domainOrder.filter(d => fpA.domains[d] !== fpB.domains[d]);
  const firstDomain = divergentDomains[0] || domainOrder[0];
  const diff = findFirstJsonDiff(domA[firstDomain], domB[firstDomain], firstDomain);
  return {
    identical: false,
    dayA: (stateA?.meta?.totalDaysElapsed || 0) + 1,
    dayB: (stateB?.meta?.totalDaysElapsed || 0) + 1,
    firstDivergentDomain: firstDomain,
    firstDivergentPath: diff?.path || firstDomain,
    valueA: diff?.valueA,
    valueB: diff?.valueB,
    divergentDomains,
    domainHashesA: fpA.domains,
    domainHashesB: fpB.domains,
    summary: `Divergence detected in domain "${firstDomain}" at "${diff?.path || firstDomain}" (Day ${((stateA?.meta?.totalDaysElapsed || 0) + 1)} vs Day ${((stateB?.meta?.totalDaysElapsed || 0) + 1)}).`
  };
}

/**
 * Deterministic 32-bit FNV-1a checksum (8-char hex) computed over ALL 6 authoritative
 * simulation domain fingerprints (campaign, economy, military, politics, livingRealm, npcMemories).
 */
export function computeDailyStateChecksum(state) {
  if (!state || typeof state !== 'object') return '00000000';
  return computeAuthoritativeStateFingerprint(state).checksum8;
}

/**
 * Update Last-Known Intelligence sightings for foreign world parties based on
 * Garamov Domain watch stations, Eldar's scouting radius, and active spy networks.
 */
export function updateIntelligenceSightings(state, graph = null) {
  if (!state) return;
  if (!state.intelligence || typeof state.intelligence !== 'object') {
    state.intelligence = { lastKnownSightings: {}, anomalies: [], omniscientMapDebug: false };
  }
  if (!state.intelligence.lastKnownSightings) state.intelligence.lastKnownSightings = {};
  const intel = state.intelligence.lastKnownSightings;
  const pp = state.logistics?.playerParty || { x: 5680, y: 3120 };
  const isWinter = Boolean(state.weather?.isWinter);
  const scoutRadius = isWinter ? 1150 : 1480;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const currentHour = state.meta?.totalHoursElapsed || 0;

  const watchCenters = [
    { id: 'blackthorne_keep', x: 5680, y: 3120, r: 920 },
    { id: 'frostgate', x: 5250, y: 3420, r: 780 },
    { id: 'ironvein', x: 5980, y: 3040, r: 680 }
  ];
  if (graph) {
    for (const s of CANON_SETTLEMENTS) {
      if (s.polityId === 'garamov_domain') {
        const n = graph.getNode(s.id);
        if (n && !watchCenters.some(w => w.id === s.id)) {
          watchCenters.push({ id: s.id, x: n.x, y: n.y, r: 620 });
        }
      }
    }
  }

  const spyRings = (state.roguery?.spyNetworks || [])
    .filter(r => (r.strength || 0) >= 40)
    .map(r => {
      const n = graph?.getNode?.(r.targetId);
      return n ? { id: r.targetId, x: n.x, y: n.y, r: 640 } : null;
    })
    .filter(Boolean);

  for (const pt of (state.parties || [])) {
    if (!pt || pt.polityId === 'garamov_domain' || pt.polityId === 'black_banner') continue;
    let source = null;
    if (Math.hypot((pt.x || 0) - (pp.x || 0), (pt.y || 0) - (pp.y || 0)) <= scoutRadius) {
      source = 'player_scouts';
    } else if (watchCenters.some(w => Math.hypot((pt.x || 0) - w.x, (pt.y || 0) - w.y) <= w.r)) {
      source = 'watch_station';
    } else if (spyRings.some(sr => Math.hypot((pt.x || 0) - sr.x, (pt.y || 0) - sr.y) <= sr.r)) {
      source = 'spy_network';
    }

    if (source) {
      intel[pt.id] = {
        partyId: pt.id,
        name: pt.name,
        polityId: pt.polityId,
        archetype: pt.archetype,
        x: Math.round(pt.x || 0),
        y: Math.round(pt.y || 0),
        locationId: resolvePartyLocation(pt).nodeId || null,
        strengthEstimate: Math.round((pt.strength || 120) / 10) * 10,
        spottedDay: currentDay,
        spottedHour: currentHour,
        source
      };
    }
  }
}

/**
 * State-Invariant Validator:
 * Asserts zero NaN/Infinity, zero duplicate causal event IDs, valid causal references,
 * valid diplomatic pact statuses/parties, valid pending dispatches, valid active parties,
 * valid polity ownership IDs, valid graph node IDs, and bounded gauges across the unified state.
 */
export function validateSimulationInvariants(state, graph = null) {
  const errors = [];
  if (!state || typeof state !== 'object') {
    return { ok: false, errors: ['State object is missing.'] };
  }

  const checkNum = (val, label, min = -Infinity, max = Infinity) => {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      errors.push(`Non-finite number at ${label}: ${val}`);
    } else if (val < min || val > max) {
      errors.push(`Out-of-bounds value at ${label}: ${val} (expected ${min}..${max})`);
    }
  };

  // Core dates, economy & logistics bounds
  checkNum(state.meta?.totalDaysElapsed ?? 0, 'meta.totalDaysElapsed', 0);
  checkNum(state.meta?.totalHoursElapsed ?? 0, 'meta.totalHoursElapsed', 0);
  checkNum(state.economy?.treasurySM, 'economy.treasurySM');
  checkNum(state.economy?.debtSM ?? 0, 'economy.debtSM', 0);
  if ((state.economy?.treasurySM ?? 0) < 0 && (state.economy?.debtSM ?? 0) < Math.abs(state.economy.treasurySM)) {
    errors.push(`Fiscal invariant violated: treasurySM (${state.economy.treasurySM}) is negative but debtSM (${state.economy.debtSM}) is smaller than |treasurySM|.`);
  }
  const grainCap = Math.max(2000, Number(state.economy?.grainCapacityT || 2600));
  checkNum(state.economy?.grainStoresT, 'economy.grainStoresT', 0, grainCap * 1.25);
  checkNum(state.economy?.annualReceiptsSM, 'economy.annualReceiptsSM', 0);
  checkNum(state.economy?.annualSpendingSM, 'economy.annualSpendingSM', 0);
  checkNum(state.logistics?.equipment?.ironRepairStockT ?? 14.5, 'logistics.equipment.ironRepairStockT', 0, 200);

  // 10-POP strata census non-negativity & sum consistency
  if (Array.isArray(state.economy?.pops) && state.economy.pops.length > 0) {
    let popSum = 0;
    for (const pop of state.economy.pops) {
      checkNum(pop.count, `economy.pops(${pop.id}).count`, 0, 100000);
      popSum += Number(pop.count || 0);
    }
    const reportedPop = getTotalDomainPopulation(state.economy);
    if (reportedPop !== popSum) {
      errors.push(`Population census mismatch: sum(pops)=${popSum} !== getTotalDomainPopulation=${reportedPop}`);
    }
  }

  // Reservist bounds & workforce penalty alignment
  if (state.logistics?.domainForces) {
    const df = state.logistics.domainForces;
    const maxRes = Number(df.reservistsMax || CANON_ANCHORS.domainReservistsMax || 1800);
    checkNum(df.reservistsCalled ?? 0, 'logistics.domainForces.reservistsCalled', 0, maxRes);
    const expectedPen = computeReservistLaborPenalty(state.logistics);
    if (state.economy?.activeLaborPenaltyPct !== undefined) {
      const diff = Math.abs(Number(state.economy.activeLaborPenaltyPct) - expectedPen.penaltyPct);
      if (diff > 0.25) {
        errors.push(`Reservist labor penalty mismatch: stored=${state.economy.activeLaborPenaltyPct}% expected=${expectedPen.penaltyPct}%`);
      }
    }
  }

  // Standing Regency consistency (allows either 14-day unreachable absence or active severe_incapacity wound confinement)
  const reg = state.dynasty?.regency;
  if (reg && reg.inEffect === true) {
    if (reg.regentId !== 'aliya_jamiyeva') {
      errors.push(`Regency invariant violated: regentId must be aliya_jamiyeva, got "${reg.regentId}".`);
    }
    const validAbsenceTrigger = (reg.daysAwayFromDomain || 0) >= (state.dynasty.regencyTriggerDaysUnreachable || 14);
    const validIncapacityTrigger = reg.triggerReason === 'severe_incapacity' && (reg.incapacitatedDays || 0) > 0;
    if (!validAbsenceTrigger && !validIncapacityTrigger) {
      errors.push(`Regency invariant violated: active regency with only ${reg.daysAwayFromDomain || 0} days away and incapacitatedDays=${reg.incapacitatedDays || 0}.`);
    }
  }

  const totalSworn = state.logistics?.blackBanner?.totalSworn ?? 1000;
  checkNum(state.logistics?.blackBanner?.mobilizedStrength, 'logistics.blackBanner.mobilizedStrength', 0, totalSworn);
  checkNum(state.logistics?.blackBanner?.wounded ?? 0, 'logistics.blackBanner.wounded', 0, totalSworn);
  checkNum(state.logistics?.blackBanner?.morale, 'logistics.blackBanner.morale', 0, 100);

  // Completed building IDs uniqueness & canonical check
  if (Array.isArray(state.economy?.completedBuildingIds)) {
    const seenBuildings = new Set();
    for (const bid of state.economy.completedBuildingIds) {
      if (seenBuildings.has(bid)) {
        errors.push(`Duplicate completedBuildingId "${bid}" in economy.completedBuildingIds.`);
      }
      seenBuildings.add(bid);
    }
  }

  // Applied battle IDs uniqueness check
  if (Array.isArray(state.meta?.appliedBattleIds)) {
    const seenBattles = new Set();
    for (const bid of state.meta.appliedBattleIds) {
      if (seenBattles.has(bid)) {
        errors.push(`Duplicate battleId "${bid}" in meta.appliedBattleIds.`);
      }
      seenBattles.add(bid);
    }
  }

  // Blackthorne Academy: individual combat floors and oath/induction continuity.
  // Legacy raw migration fixtures may omit Academy state; live GameSimulation loads
  // hydrate it before this validator runs.
  const academy = state.academy;
  if (academy && typeof academy === 'object') {
    if (Number(academy.openingRegister?.certifiedSwornAtCampaignStart) !== 1000) {
      errors.push('Academy invariant violated: opening register must recognize exactly 1,000 already-certified sworn graduates.');
    }
    const seenCandidates = new Set();
    for (const candidate of (Array.isArray(academy.candidates) ? academy.candidates : [])) {
      if (!candidate?.id || seenCandidates.has(candidate.id)) {
        errors.push(`Academy invariant violated: missing or duplicate candidate ID "${candidate?.id || 'unknown'}".`);
        continue;
      }
      seenCandidates.add(candidate.id);
      for (const skill of ACADEMY_COMBAT_SKILLS) {
        checkNum(candidate.skills?.[skill.id], `academy.candidate(${candidate.id}).skills.${skill.id}`, 0, 100);
      }
      const hasAllCombatThresholds = ACADEMY_COMBAT_SKILLS.every(skill =>
        Number(candidate.skills?.[skill.id] || 0) >= BLACK_BANNER_QUALIFICATION_FLOOR
      );
      if (['qualified', 'oath_sworn', 'sworn'].includes(candidate.status)) {
        if (!hasAllCombatThresholds || candidate.examination?.passed !== true) {
          errors.push(`Academy invariant violated: ${candidate.id} has advanced beyond training without all twelve ${BLACK_BANNER_QUALIFICATION_FLOOR}+ combat scores and a passed examination.`);
        }
      }
      if (['qualified', 'oath_sworn', 'sworn'].includes(candidate.status)
        && (candidate.conductRecord?.reviewed !== true || candidate.conductRecord?.reviewStatus !== 'passed')) {
        errors.push(`Academy invariant violated: ${candidate.id} advanced without a passed, separately recorded conduct review.`);
      }
      if (['oath_sworn', 'sworn'].includes(candidate.status) && candidate.oathAccepted !== true) {
        errors.push(`Academy invariant violated: ${candidate.id} advanced without freely accepting the Founding Oath.`);
      }
      if (candidate.status === 'sworn' && !candidate.blackBannerRegisterEntry) {
        errors.push(`Academy invariant violated: sworn graduate ${candidate.id} has no induction register entry.`);
      }
    }
    const registeredGraduateIds = new Set();
    for (const graduate of (Array.isArray(academy.graduates) ? academy.graduates : [])) {
      if (!graduate?.candidateId || registeredGraduateIds.has(graduate.candidateId)) {
        errors.push(`Academy invariant violated: missing or duplicate graduate register entry "${graduate?.candidateId || 'unknown'}".`);
      }
      registeredGraduateIds.add(graduate?.candidateId);
    }
  }

  // Black Banner 5-company sworn & billet consistency check
  const bb = state.logistics?.blackBanner;
  if (bb) checkNum(bb.totalSworn, 'logistics.blackBanner.totalSworn', 200, 1000);
  if (bb && Array.isArray(bb.companies) && bb.companies.length === 5 && bb.companies.every(c => typeof c.sworn === 'number')) {
    const swornSum = bb.companies.reduce((s, c) => s + (c.sworn || 0), 0);
    const expectedFieldBillets = Math.max(0, (bb.totalSworn || 1000) - (bb.centralCadre || 200));
    if (swornSum !== expectedFieldBillets) {
      errors.push(`Black Banner company sworn sum (${swornSum}) does not match fieldBillets (${expectedFieldBillets}).`);
    }
  }

  const lr = state.livingRealm;
  if (!lr) {
    errors.push('Missing livingRealm state.');
    return { ok: false, errors };
  }

  const validPolityIds = new Set(POLITIES.map(p => p.id));
  const validCharacterIds = new Set([
    ...CANON_CHARACTERS.map(c => c.id),
    ...REGIONAL_LEADERS_12.map(c => c.id),
    ...Object.keys(SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY || {}),
    ...Object.keys(lr.npcAgents || {}),
    ...Object.keys(lr.epistemicKnowledge || {})
  ]);

  // Trade routes & graph node validity
  for (const r of (lr.tradeRoutes || [])) {
    checkNum(r.currentFlowRatio, `tradeRoute(${r.id}).currentFlowRatio`, 0, 1);
    checkNum(r.pricePressurePct, `tradeRoute(${r.id}).pricePressurePct`, 0, 200);
    for (const nid of (r.nodes || [])) {
      if (graph && !graph.getNode(nid)) {
        errors.push(`Orphaned graph node "${nid}" in trade route "${r.id}".`);
      }
    }
  }

  // Settlements ownership, occupation & bounded gauges
  for (const [sid, st] of Object.entries(lr.settlementStates || {})) {
    if (!validPolityIds.has(st.ownerPolityId)) {
      errors.push(`Invalid ownerPolityId "${st.ownerPolityId}" on settlement "${sid}".`);
    }
    if (st.controllerPolityId && !validPolityIds.has(st.controllerPolityId)) {
      errors.push(`Invalid controllerPolityId "${st.controllerPolityId}" on settlement "${sid}".`);
    }
    if (st.occupation) {
      if (!validPolityIds.has(st.occupation.occupierPolityId)) {
        errors.push(`Invalid occupation.occupierPolityId "${st.occupation.occupierPolityId}" on settlement "${sid}".`);
      }
      if (st.occupation.occupierPolityId === st.ownerPolityId) {
        errors.push(`Settlement "${sid}" cannot be occupied by its own legal owner "${st.ownerPolityId}".`);
      }
    }
    if (graph && !graph.getNode(sid)) {
      errors.push(`Orphaned settlement node "${sid}" not in ProvinceGraph.`);
    }
    checkNum(st.scarcityLevel, `settlement(${sid}).scarcityLevel`, 0, 100);
    checkNum(st.unrest, `settlement(${sid}).unrest`, 0, 100);
    checkNum(st.garrisonReadiness, `settlement(${sid}).garrisonReadiness`, 0, 100);
    checkNum(st.foodBalanceT, `settlement(${sid}).foodBalanceT`, 0);
    if (st.manpowerPool !== undefined) checkNum(st.manpowerPool, `settlement(${sid}).manpowerPool`, 0);
    if (st.garrisonStrength !== undefined) checkNum(st.garrisonStrength, `settlement(${sid}).garrisonStrength`, 0);
  }

  // Active wars & truces referential validation
  const seenWarIds = new Set();
  for (const w of (lr.activeWars || [])) {
    if (!w?.id) {
      errors.push('Active war missing id.');
    } else if (seenWarIds.has(w.id)) {
      errors.push(`Duplicate active war ID: ${w.id}`);
    } else {
      seenWarIds.add(w.id);
    }
    for (const pid of [...(w.attackers || []), ...(w.defenders || [])]) {
      if (!validPolityIds.has(pid)) {
        errors.push(`Invalid belligerent polity "${pid}" in war "${w.id}".`);
      }
    }
  }
  for (const tr of (lr.activeTruces || [])) {
    for (const pid of (tr?.parties || [])) {
      if (!validPolityIds.has(pid)) {
        errors.push(`Invalid truce polity "${pid}" in truce "${tr.id}".`);
      }
    }
  }

  // Polity gauges
  for (const [pid, pol] of Object.entries(lr.polityPolitics || {})) {
    if (!validPolityIds.has(pid)) {
      errors.push(`Orphaned polity ID "${pid}" in polityPolitics.`);
    }
    if (pol.rulerId && !validCharacterIds.has(pol.rulerId)) {
      errors.push(`Unknown rulerId "${pol.rulerId}" on polityPolitics("${pid}").`);
    }
    if (pol.heirId && !validCharacterIds.has(pol.heirId)) {
      errors.push(`Unknown heirId "${pol.heirId}" on polityPolitics("${pid}").`);
    }
    checkNum(pol.legitimacy, `polity(${pid}).legitimacy`, 0, 100);
    checkNum(pol.warExhaustion, `polity(${pid}).warExhaustion`, 0, 100);
    checkNum(pol.treasurySolvency, `polity(${pid}).treasurySolvency`, 0, 100);
    checkNum(pol.conspiracyPressure, `polity(${pid}).conspiracyPressure`, 0, 100);
    checkNum(pol.vassalLoyaltyAvg, `polity(${pid}).vassalLoyaltyAvg`, 0, 100);
  }

  // Directed relationships bounded [0..100] & valid character IDs
  for (const [edgeKey, edge] of Object.entries(lr.directedRelationships || {})) {
    if (edge.fromId && !validCharacterIds.has(edge.fromId)) {
      errors.push(`Unknown fromId "${edge.fromId}" on directedRelationship "${edgeKey}".`);
    }
    if (edge.toId && !validCharacterIds.has(edge.toId)) {
      errors.push(`Unknown toId "${edge.toId}" on directedRelationship "${edgeKey}".`);
    }
    checkNum(edge.trust, `rel(${edgeKey}).trust`, 0, 100);
    checkNum(edge.loyalty, `rel(${edgeKey}).loyalty`, 0, 100);
    checkNum(edge.affection, `rel(${edgeKey}).affection`, 0, 100);
    checkNum(edge.respect, `rel(${edgeKey}).respect`, 0, 100);
    checkNum(edge.fear, `rel(${edgeKey}).fear`, 0, 100);
    checkNum(edge.rivalry, `rel(${edgeKey}).rivalry`, 0, 100);
  }

  // Diplomatic pacts lifecycle & polity validation
  const seenPactIds = new Set();
  for (const p of (lr.diplomaticPacts || [])) {
    if (!p.id) {
      errors.push('Diplomatic pact missing id.');
    } else if (seenPactIds.has(p.id)) {
      errors.push(`Duplicate diplomatic pact ID: ${p.id}`);
    } else {
      seenPactIds.add(p.id);
    }
    if (!VALID_PACT_STATUSES.includes(p.status)) {
      errors.push(`Invalid diplomatic pact status "${p.status}" on pact "${p.id}".`);
    }
    if (!Array.isArray(p.parties) || p.parties.length < 2) {
      errors.push(`Diplomatic pact "${p.id}" must declare at least 2 polity parties.`);
    } else {
      for (const pid of p.parties) {
        if (!validPolityIds.has(pid)) {
          errors.push(`Invalid polity "${pid}" in diplomatic pact "${p.id}".`);
        }
      }
    }
  }

  // Pending epistemic dispatches & delayed personal consequences validation
  for (const d of (lr.pendingDispatches || [])) {
    if (!d.npcId || !validCharacterIds.has(d.npcId)) {
      errors.push(`Invalid recipient npcId "${d.npcId}" in pendingDispatch "${d.id}".`);
    }
    checkNum(d.deliverOnDay, `pendingDispatch(${d.id}).deliverOnDay`, 1);
  }
  for (const pc of (lr.pendingPersonalConsequences || [])) {
    if (!pc.npcId || !validCharacterIds.has(pc.npcId)) {
      errors.push(`Invalid recipient npcId "${pc.npcId}" in pendingPersonalConsequence "${pc.id}".`);
    }
    checkNum(pc.deliverOnDay, `pendingPersonalConsequence(${pc.id}).deliverOnDay`, 1);
  }

  // Active world parties & playerParty location validation
  if (state.logistics?.playerParty) {
    const ppLoc = resolvePartyLocation(state.logistics.playerParty);
    if (graph && ppLoc.nodeId && !graph.getNode(ppLoc.nodeId)) {
      errors.push(`Invalid location "${ppLoc.nodeId}" on playerParty.`);
    }
  }
  for (const pt of (state.parties || [])) {
    if (pt.polityId && !validPolityIds.has(pt.polityId)) {
      errors.push(`Invalid polityId "${pt.polityId}" on active party "${pt.id}".`);
    }
    const loc = resolvePartyLocation(pt).nodeId;
    if (graph && loc && !graph.getNode(loc)) {
      errors.push(`Invalid location "${loc}" on active party "${pt.id}".`);
    }
  }

  // Causal events unique IDs & valid causal reference chain (including archivedCausalEventIndex)
  const seenEvents = new Map();
  const archivedIndex = lr.archivedCausalEventIndex || {};
  const eventsList = lr.causalEvents || [];
  for (const ev of eventsList) {
    if (!ev.id) {
      errors.push('Causal event missing id.');
    } else if (seenEvents.has(ev.id)) {
      errors.push(`Duplicate causal event ID: ${ev.id}`);
    } else {
      seenEvents.set(ev.id, ev);
    }
    checkNum(ev.day ?? 1, `causalEvent(${ev.id}).day`, 1);
  }
  const hasKnownEventId = (cid) => seenEvents.has(cid) || Boolean(archivedIndex[cid]);
  const getKnownEventDay = (cid) => {
    const active = seenEvents.get(cid);
    if (active) return active.day ?? 1;
    const arch = archivedIndex[cid];
    return arch ? (arch.day ?? 1) : null;
  };
  for (const ev of eventsList) {
    if (ev.causeEventId) {
      if (ev.causeEventId === ev.id) {
        errors.push(`Causal event "${ev.id}" cannot reference itself as causeEventId.`);
      } else if (!hasKnownEventId(ev.causeEventId)) {
        errors.push(`Causal event "${ev.id}" references missing causeEventId "${ev.causeEventId}".`);
      } else {
        const parentDay = getKnownEventDay(ev.causeEventId);
        if (parentDay !== null && parentDay > (ev.day ?? 1)) {
          errors.push(`Causal event "${ev.id}" (day ${ev.day}) references future causeEventId "${ev.causeEventId}" (day ${parentDay}).`);
        }
        // Full DAG cycle check across active + archived events
        const visited = new Set([ev.id]);
        let cursor = ev.causeEventId;
        let depth = 0;
        while (cursor && depth++ < 256) {
          if (visited.has(cursor)) {
            errors.push(`Causal cycle detected involving "${ev.id}" and "${cursor}".`);
            break;
          }
          visited.add(cursor);
          const node = seenEvents.get(cursor) || archivedIndex[cursor];
          cursor = node?.causeEventId || null;
        }
      }
    }
    for (const rc of (ev.rootCauses || [])) {
      if (rc === ev.id) {
        errors.push(`Causal event "${ev.id}" contains self-referential rootCause.`);
      } else if (!hasKnownEventId(rc)) {
        errors.push(`Causal event "${ev.id}" references missing rootCause "${rc}".`);
      }
    }
  }

  // Governed Continent (Peak-State III) bounded collections & metric sanity
  const gc = lr.governedContinent;
  if (gc) {
    if (Array.isArray(gc.civicActionLog) && gc.civicActionLog.length > GOVERNED_LOG_MAX) {
      errors.push(`governedContinent.civicActionLog exceeds bounded max (${gc.civicActionLog.length} > ${GOVERNED_LOG_MAX}).`);
    }
    const ovKeys = gc.generatedOverrides ? Object.keys(gc.generatedOverrides) : [];
    if (ovKeys.length > GOVERNED_GENERATED_OVERRIDES_MAX) {
      errors.push(`governedContinent.generatedOverrides exceeds bounded max (${ovKeys.length} > ${GOVERNED_GENERATED_OVERRIDES_MAX}).`);
    }
    for (const [sid, rec] of Object.entries(gc.settlementGovernance || {})) {
      if (rec?.authority) {
        checkNum(rec.authority.legitimacyPct, `governed(${sid}).authority.legitimacyPct`, 0, 100);
        checkNum(rec.authority.compliancePct, `governed(${sid}).authority.compliancePct`, 0, 100);
      }
      if (rec?.infrastructure) {
        checkNum(rec.infrastructure.roadRepairPct, `governed(${sid}).roadRepairPct`, 0, 100);
        checkNum(rec.infrastructure.granaryConditionPct, `governed(${sid}).granaryConditionPct`, 0, 100);
      }
      for (const inst of (rec?.institutions || [])) {
        checkNum(inst.healthPct, `governed(${sid}).inst(${inst.type}).healthPct`, 0, 100);
        checkNum(inst.staffingPct, `governed(${sid}).inst(${inst.type}).staffingPct`, 0, 100);
      }
      if (Array.isArray(rec?.activeCrises) && rec.activeCrises.length > 2) {
        errors.push(`governed(${sid}).activeCrises exceeded cap (${rec.activeCrises.length} > 2).`);
      }
    }
    for (const [cid, cRec] of Object.entries(gc.countyLedger || {})) {
      checkNum(cRec.infrastructurePct, `county(${cid}).infrastructurePct`, 0, 100);
      checkNum(cRec.institutionHealthPct, `county(${cid}).institutionHealthPct`, 0, 100);
      checkNum(cRec.economicOutputPct, `county(${cid}).economicOutputPct`, 0, 100);
      checkNum(cRec.civicCompliancePct, `county(${cid}).civicCompliancePct`, 0, 100);
    }
  }

  return { ok: errors.length === 0, errors };
}

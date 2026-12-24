/**
 * Maelor Garamov — historical legacy, archive dossier and campaign dilemmas.
 *
 * Maelor is a historical founder, not a living Campaign Day 1 NPC. The archive
 * separates binding history from editorial interpretation. The dilemmas below
 * let present-day players encounter the practical obligations implied by the
 * First Compact without simulating Maelor himself or changing the founding
 * chronology, survey baseline, population, map or military establishment.
 */
import { formatChoiceEffectsPreview } from './events-deck.js';
import { formatCanonicalNumber } from './i18n.js';

const currentDay = state => Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
const values = object => Object.entries(object && typeof object === 'object' ? object : {});

function makeChoice(id, label, effects) {
  return { id, label, effects, preview: formatChoiceEffectsPreview(effects) };
}

function highestSettlement(state, field, threshold) {
  return values(state?.livingRealm?.settlementStates)
    .map(([id, settlement]) => ({ id, ...(settlement || {}) }))
    .filter(item => Number(item[field] || 0) >= threshold)
    .sort((a, b) => Number(b[field] || 0) - Number(a[field] || 0) || a.id.localeCompare(b.id))[0] || null;
}

function compactSourceNote() {
  return 'Maelor Garamov was a bonded mountain labourer, leader of a defensive rising during the War of the Broken Passes, architect of the reciprocal First Garamov Compact, and commissioner of the original Great Garamov Survey. The First Compact depended on three institutional assents: House Garamov, the Seven Hearths and the Crown of Garam.';
}

export const MAELOR_GARAMOV_LEGACY = Object.freeze({
  id: 'maelor_garamov',
  name: 'Maelor Garamov',
  popularEpithet: 'The Chain-Breaker',
  constitutionalEpithet: 'The Measure-Keeper',
  status: 'Historical founder · pre-campaign · no active NPC',
  bindingFacts: Object.freeze([
    'Maelor was a bonded mountain labourer assigned to dangerous quarry, road and pass works.',
    'During the War of the Broken Passes he organized fellow labourers, miners, road crews and valley households into a defensive rising; the uprising opposed forced labour, arbitrary seizure and the treatment of mountain settlements as expendable military stores, and did not seek the Garam throne.',
    'The First Garamov Compact was a reciprocal settlement among House Garamov, the Seven Hearths and the Crown of Garam.',
    'Maelor negotiated for House Garamov; First Speaker Ysara Venn carried the community assembly’s assent; Crown plenipotentiary Lord Chancellor Odran Vaust authenticated the Crown’s undertaking.',
    'The Compact protected bounded self-government, customary rights, lawful passage, courts, common defence and limits on requisition. It was not a personal royal grant or unlimited authority.',
    'Maelor commissioned the original Great Garamov Survey: 18,240 km², 121 principal pillars and 387 subsidiary cairns.',
    'Later Crown occupation breached the First Compact and dissolved self-government in practice; it did not lawfully repeal the Compact.',
    'Eldar’s restoration later remeasured, reconciled and reauthenticated surviving records and physical markers. Present-day frontier, population and watch-station figures are not Maelor-era facts.'
  ]),
  editorialInterpretation: Object.freeze({
    coreContradiction: 'A man who opposed arbitrary authority had to help build an authority strong enough to protect communities, yet limited enough not to reproduce the system he resisted.',
    flaw: 'He can over-trust accurate measurement and written obligation as safeguards against manipulation, forgetting that people still control records, interpretation and enforcement.',
    sevenAxes: Object.freeze([
      'Justice over revenge: resist collective punishment even when personal injury makes vengeance emotionally understandable.',
      'Control versus uncertainty: rely on records without pretending that incomplete information is certainty.',
      'Trust versus suspicion: value demonstrated competence while allowing allies to disagree.',
      'Pride versus humility: accept responsibility without claiming to embody the whole movement.',
      'Courage versus fear: distinguish necessary risk from wasteful refusal to retreat.',
      'Compassion versus severity: protect households while acknowledging that scarce resources force painful priorities.',
      'Patience versus urgency: recognize both the cost of premature resistance and the cost of waiting.'
    ]),
    voice: 'Practical, economical and observant. Maelor asks who recorded an obligation, who bears its cost, which authority can enforce it and what happens when the road closes. He does not deliver modern political lectures.',
    status: 'Source-supported literary interpretation, not a recovered private diary or binding psychological record.'
  }),
  unresolved: Object.freeze([
    'Exact birth date, lifespan, death date and absolute calendar years.',
    'Maelor’s parentage, spouse, descendants and full genealogy to Vane Garamov.',
    'Exact war dates, full belligerent roster, casualty totals and detailed battle sequence.',
    'Exact date, location, copyist and ceremony of the First Compact.',
    'The occupation’s exact date, monarch, campaign, garrison sequence and administrative process.',
    'The complete custody chain of the First Compact Scroll during the occupation.',
    'Unrecorded private relationships, personal possessions, physical appearance and medical history.'
  ]),
  invariants: Object.freeze({
    originalSurveyAreaKm2: 18240,
    principalPillars: 121,
    subsidiaryCairns: 387,
    currentRestoredFrontierKm: 565,
    currentPopulation: 31600,
    currentWatchStations: 31,
    chronology: 'relative only; no absolute dates inferred',
    campaignPresence: 'historical figure; never add Maelor to the living NPC roster or Day-1 location presence',
    genealogy: 'unresolved from Maelor to Vane',
    supernatural: false
  })
});

export const MAELOR_GARAMOV_ARCHIVE_DOSSIER = Object.freeze({
  id: 'maelor-chain-breaker',
  portrait: 'assets/art/characters/Maelor Garamov, the legendary founder of the Garamov Domain known as The Chain-Breaker and The Measure-Keeper, a rugged, broad-shouldered former bonded mountain labourer turned founding leader.jpg',
  category: 'History & Dynasties',
  title: 'Maelor Garamov — The Chain-Breaker and Measure-Keeper',
  subtitle: 'The War of the Broken Passes · The Three Hands · The First Compact',
  status: 'Binding historical foundation · personal biography incomplete',
  summary: compactSourceNote(),
  chronology: 'Founding era before Eldar’s lifetime. Exact years, Maelor’s lifespan and the occupation sequence remain unresolved.',
  sections: [
    {
      heading: 'I. The man before the epithet',
      paragraphs: [
        'Maelor Garamov was a bonded mountain labourer assigned to dangerous quarry, road and pass works. His social origin matters: he encountered coercive power as a worker whose time, safety and labour could be claimed by others. He did not begin as a sovereign, an inherited lord or a claimant to the Garam throne.',
        'Popular memory calls him the Chain-Breaker. Constitutional records also call him the Measure-Keeper, associating the name with recorded stores, measured obligations and accountable public authority. The two names describe different parts of the same historical achievement.'
      ]
    },
    {
      heading: 'II. The defensive rising',
      paragraphs: [
        'During the War of the Broken Passes, Maelor organized fellow labourers, miners, road crews and valley households into a defensive rising. Its object was to end forced labour, arbitrary seizure and the treatment of mountain settlements as expendable military stores. It was not a campaign for the Garam throne.',
        'The mountain country was a connected system of valleys, mines, pasture communities, headwaters, roads and defensible passes. Food, timber, iron, transport, weather, labour and information were finite. A defensive league could not protect every road, household and store at once; cooperation had to be organized rather than assumed.'
      ]
    },
    {
      heading: 'III. The Three Hands',
      paragraphs: [
        'The First Garamov Compact was reciprocal. Maelor negotiated for House Garamov. First Speaker Ysara Venn carried the community assembly’s assent. Lord Chancellor Odran Vaust authenticated the Crown of Garam’s undertaking.',
        'The three institutional seals were indispensable: House Garamov, the Seven Hearths and the Crown of Garam. The settlement protected bounded self-government, customary rights, lawful passage, courts, common defence and limits on requisition. Maelor was its principal architect, not its sole source of legitimacy.',
        'The Compact did not turn victory into ownership of the valleys or their inhabitants. It tied stewardship to duties and placed limits on the authority exercised in the House’s name.'
      ]
    },
    {
      heading: 'IV. The Great Garamov Survey',
      paragraphs: [
        'Maelor commissioned the original Great Garamov Survey, establishing the 18,240 km² outline through 121 principal survey pillars and 387 subsidiary cairns. The markers gave the settlement a physical and documentary form; they were surveyed boundary points and supporting markers, not an unbroken wall.',
        'The original survey must be distinguished from the later restoration record. After Crown occupation broke practical self-government, Eldar’s administration remeasured, reconciled and reauthenticated surviving records and physical markers. The present 565 km frontier condition, 31,600 residents and 31 watch stations belong to the restored administration, not to Maelor’s lifetime.'
      ]
    },
    {
      heading: 'V. What the later generations inherited',
      paragraphs: [
        'In later generations the Crown imposed military occupation and dissolved the Domain’s self-government in practice. That occupation breached the First Compact; it did not lawfully repeal it. The First Compact Scroll survived as a contested legal relic, but its complete custody chain through the occupation is not established.',
        'The full genealogy connecting Maelor to Vane Garamov remains unproven. The Garamov name survived as a family name and memory of the Compact, not as proof of uninterrupted hereditary sovereignty. Eldar’s restoration was a later political and constitutional achievement, not an automatic inheritance from Maelor.'
      ]
    },
    {
      heading: 'VI. Reading the Measure-Keeper',
      paragraphs: [
        'A source-supported literary interpretation sees Maelor’s central contradiction in the distance between breaking coercive power and building legitimate authority. Records, weights, limits and courts can make obligations visible, but no ledger can enforce itself. People still control evidence, interpretation, access and remedy.',
        'This interpretation is not a recovered private diary, a documented diagnosis or a claim that Maelor possessed perfect foresight. It is a character-development lens for dramatizing uncertainty, material scarcity, disagreement and the cost of institutional responsibility.'
      ]
    }
  ],
  related: ['Ysara Venn', 'Lord Chancellor Odran Vaust', 'The Seven Hearths', 'House Garamov', 'The First Garamov Compact', 'The Great Garamov Survey', 'Eldar Garamov'],
  sources: [
    { title: 'The Second Founding of the Garamov Domain', path: 'docs/GARAMOV_SECOND_FOUNDING_CANON.md' },
    { title: 'The Founding and Restoration of the Garamov Domain', path: 'docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md' },
    { title: 'The Three Hands of the First Garamov Compact', path: 'docs/THREE_HANDS_OF_THE_FIRST_COMPACT.md' },
    { title: 'The First Generations of House Garamov', path: 'docs/FIRST_GENERATIONS_HOUSE_GARAMOV.md' },
    { title: 'The Chain and the Measure', path: 'manuscript/maelor-garamov/the-chain-and-the-measure.md' }
  ]
});

/**
 * These one-shot present-day dilemmas expose the practical cost of the First
 * Compact. They are driven by live settlement, treasury and route state, and
 * apply the existing campaign effect vocabulary. No Maelor NPC is spawned.
 */
export const MAELOR_LEGACY_EVENT_TEMPLATES = Object.freeze([
  {
    key: 'maelor_measured_requisition',
    domain: 'economic',
    priority: 126,
    cooldownDays: 3650,
    oneShot: true,
    inspect(state) {
      const day = currentDay(state);
      if ((state?.meta?.playerPolityId || 'garamov_domain') !== 'garamov_domain' || day < 2) return null;
      const settlement = highestSettlement(state, 'scarcityLevel', 34);
      if (!settlement) return null;
      return {
        bucket: settlement.id + '_scarcity_' + Math.floor(Number(settlement.scarcityLevel || 0) / 10),
        settlementId: settlement.id,
        settlementName: settlement.name || settlement.id,
        scarcity: Math.round(Number(settlement.scarcityLevel || 0)),
        unrest: Math.round(Number(settlement.unrest || 0))
      };
    },
    build(state, facts) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      const unitPrice = Math.max(1, Number(state?.economy?.marketHistory?.goldmereGrainPrice || 18));
      const tonnes = Math.min(20, Math.max(8, Math.ceil((facts.scarcity - 20) / 2)));
      const cost = Math.round(tonnes * unitPrice);
      const choices = [];
      if (treasury >= cost) {
        choices.push(makeChoice(
          'maelor_buy_measured_relief',
          'Fund an authenticated import order of ' + tonnes + ' tonnes at ' + formatCanonicalNumber(cost) + ' SM; record delivery separately from the order.',
          { treasurySM: -cost, pendingGrainImportsT: tonnes, honour: 2, legality: 3, mercy: 2 }
        ));
      }
      choices.push(makeChoice(
        'maelor_publish_ration_and_appeal',
        'Publish household stock returns, a bounded ration schedule and an appeal route; do not claim undelivered grain as present relief.',
        { legality: 5, honour: 2, mercy: 1, settlementDelta: { id: facts.settlementId, unrest: -3 } }
      ));
      choices.push(makeChoice(
        'maelor_enforce_unverified_quota',
        'Impose an unverified emergency quota on the pressured settlement; immediate compliance is demanded without a completed household audit.',
        { dread: 4, mercy: -5, legality: -4, settlementDelta: { id: facts.settlementId, unrest: 6, tradeIntegrity: -3 } }
      ));
      return {
        title: 'The Measure Without a Chain',
        category: 'Compact, Stores & Public Obligations',
        summary: facts.settlementName + ' reports scarcity at ' + facts.scarcity + '/100 and unrest at ' + facts.unrest + '/100. The chancery proposes an emergency quota. The First Compact’s measure is not whether a demand can be issued, but whether its purpose, quantity, authority and household cost can be recorded and challenged. An import order is not counted as delivered grain.',
        subjectId: facts.settlementId,
        choices
      };
    }
  },
  {
    key: 'maelor_open_public_hearing',
    domain: 'social',
    priority: 124,
    cooldownDays: 3650,
    oneShot: true,
    inspect(state) {
      const day = currentDay(state);
      if ((state?.meta?.playerPolityId || 'garamov_domain') !== 'garamov_domain' || day < 3) return null;
      const settlement = highestSettlement(state, 'unrest', 46);
      if (!settlement) return null;
      return {
        bucket: settlement.id + '_unrest_' + Math.floor(Number(settlement.unrest || 0) / 10),
        settlementId: settlement.id,
        settlementName: settlement.name || settlement.id,
        unrest: Math.round(Number(settlement.unrest || 0)),
        scarcity: Math.round(Number(settlement.scarcityLevel || 0))
      };
    },
    build(state, facts) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      const hearingCost = 80;
      const hearing = treasury >= hearingCost
        ? makeChoice('maelor_fund_open_hearing', 'Spend 80 SM on clerks, local notice, witnesses and an open district hearing; publish the ruling and appeal route.', {
            treasurySM: -hearingCost, legality: 6, honour: 3, mercy: 2,
            settlementDelta: { id: facts.settlementId, unrest: -8, tradeIntegrity: 2 }
          })
        : makeChoice('maelor_schedule_local_hearing', 'Register the petition and schedule the next hearing with existing local clerks; delay other circuit business rather than spend unavailable silver.', {
            legality: 3, honour: 2, settlementDelta: { id: facts.settlementId, unrest: -2 }
          });
      const executive = makeChoice(
        'maelor_issue_unreviewed_order',
        'Issue an immediate executive order without hearing the disputed household evidence.',
        { dread: 6, legality: -5, mercy: -5, settlementDelta: { id: facts.settlementId, unrest: 7 } }
      );
      return {
        title: 'The Petition That Cannot Be Weighed Away',
        category: 'Courts, Custom & Local Authority',
        summary: facts.settlementName + ' has reached unrest ' + facts.unrest + '/100. The dispute concerns who may demand work or stores, what was previously supplied and which customary rights apply. Maelor’s constitutional legacy does not make the petition automatically correct; it requires a real hearing, evidence and a route of appeal. The hearing consumes funds or administrative time, while an unreviewed order risks turning urgency into arbitrary authority.',
        subjectId: facts.settlementId,
        choices: [hearing, executive]
      };
    }
  },
  {
    key: 'maelor_pass_repair_compact',
    domain: 'economic',
    priority: 122,
    cooldownDays: 3650,
    oneShot: true,
    inspect(state) {
      if ((state?.meta?.playerPolityId || 'garamov_domain') !== 'garamov_domain') return null;
      const settlementStates = state?.livingRealm?.settlementStates || {};
      const routes = (state?.livingRealm?.tradeRoutes || [])
        .filter(route => route && (
          ['closed', 'disrupted', 'blockaded'].includes(route.status) ||
          Number(route.currentFlowRatio ?? 1) < 0.70
        ))
        .sort((a, b) => Number(a.currentFlowRatio ?? 1) - Number(b.currentFlowRatio ?? 1));
      for (const route of routes) {
        const nodes = [
          ...(Array.isArray(route.nodes) ? route.nodes : []),
          route.originSettlementId,
          route.destinationSettlementId,
          route.fromSettlementId,
          route.toSettlementId
        ].filter(Boolean);
        const settlementId = nodes.find(id => settlementStates[id]);
        if (!settlementId) continue;
        const settlement = settlementStates[settlementId] || {};
        return {
          bucket: String(route.id || 'route') + '_' + settlementId + '_' + Math.floor(Number(route.currentFlowRatio ?? 0) * 10),
          routeId: String(route.id || 'unnamed_route'),
          routeName: route.name || route.id || 'the pass road',
          routeStatus: route.status || 'restricted',
          routeFlowPct: Math.round(Number(route.currentFlowRatio ?? 0) * 100),
          settlementId,
          settlementName: settlement.name || settlementId
        };
      }
      return null;
    },
    build(state, facts) {
      const treasury = Number(state?.economy?.treasurySM || 0);
      const choices = [];
      if (treasury >= 240) {
        const repair = makeChoice(
          'maelor_fund_measured_pass_repair',
          'Commit 240 SM to measured road and bridge repair; reduce local commercial activity for forty-five days while crews work.',
          { treasurySM: -240, honour: 2, legality: 2, settlementDelta: { id: facts.settlementId, commercialActivity: -8, tradeIntegrity: 2 } }
        );
        repair.domainLocationProject = {
          id: 'maelor_' + facts.routeId.replace(/[^a-z0-9_-]/gi, '_') + '_repair',
          settlementId: facts.settlementId,
          durationDays: 45,
          restoreDelta: { commercialActivity: 8 },
          completionDelta: { tradeIntegrity: 5, unrest: -2 },
          completionRouteDelta: { id: facts.routeId, flowRatioDelta: 0.28 }
        };
        choices.push(repair);
      }
      choices.push(makeChoice(
        'maelor_publish_safe_closure',
        'Publish the measured closure, protect remaining stores and defer unfunded repairs; do not declare the pass open by decree.',
        { legality: 4, honour: 2, settlementDelta: { id: facts.settlementId, commercialActivity: -4, tradeIntegrity: -2, unrest: 1 } }
      ));
      return {
        title: 'A Road Cannot Be Commanded Open',
        category: 'Roads, Labour & Winter Access',
        summary: facts.routeName + ' is ' + facts.routeStatus + ' at ' + facts.routeFlowPct + '% recorded flow near ' + facts.settlementName + '. Repair requires finite silver, labour and time. A funded project temporarily reduces local commercial activity, then restores output and improves trade integrity on completion. Deferral preserves treasury but extends the economic cost of the closure.',
        subjectId: facts.settlementId,
        choices
      };
    }
  }
]);

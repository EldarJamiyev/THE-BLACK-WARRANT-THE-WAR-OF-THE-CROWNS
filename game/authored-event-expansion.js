import { ART_ASSETS } from './canon-data.js';
import { buildAuthoredEventConsequenceProfile } from './authored-event-consequences.js';
import { POLITICAL_EVENT_SEEDS } from './authored-events/political.js';
import { MILITARY_EVENT_SEEDS } from './authored-events/military.js';
import { ECONOMIC_EVENT_SEEDS } from './authored-events/economic.js';
import { DIPLOMATIC_EVENT_SEEDS } from './authored-events/diplomatic.js';
import { SOCIAL_EVENT_SEEDS } from './authored-events/social.js';
import { DYNASTIC_EVENT_SEEDS } from './authored-events/dynastic.js';
import { PERSONAL_EVENT_SEEDS } from './authored-events/personal.js';
import { GARAMOV_FOUR_SOCIAL_EVENT_SEEDS, GARAMOV_FOUR_POLITICAL_EVENT_SEEDS, GARAMOV_FOUR_ECONOMIC_EVENT_SEEDS, GARAMOV_FOUR_MILITARY_EVENT_SEEDS } from './authored-events/garamov-four.js';
import { getWarCampaignStageSpec } from './war-campaigns.js';

const CHOICE_SUFFIXES = Object.freeze(['charter', 'balance', 'force']);

const DOMAIN_CONFIG = Object.freeze({
  political: {
    label: 'Political & Constitutional',
    art: ART_ASSETS.factions.sevenElectors || ART_ASSETS.factions.householdKeep,
    effects: [
      scale => ({ legality: 3 * scale, honour: 2 * scale }),
      scale => ({ treasurySM: -75 * scale, legality: scale }),
      scale => ({ dread: 3 * scale, legality: -scale, mercy: -scale })
    ],
    relationship: [
      scale => ({ trust: 3 * scale, standing: 2 * scale }),
      scale => ({ trust: scale, standing: scale }),
      scale => ({ trust: -3 * scale, standing: -scale, deterrence: 2 * scale })
    ]
  },
  military: {
    label: 'Military & Frontier',
    art: ART_ASSETS.factions.blackBanner || ART_ASSETS.locations.rimegard,
    effects: [
      scale => ({ treasurySM: -100 * scale, bannerMorale: 3 * scale, honour: scale }),
      scale => ({ bannerMorale: scale, skillPoints: 1, legality: scale }),
      scale => ({ dread: 3 * scale, bannerMorale: scale, mercy: -2 * scale })
    ],
    relationship: [
      scale => ({ trust: 2 * scale, standing: 3 * scale }),
      scale => ({ trust: scale, standing: scale }),
      scale => ({ trust: -2 * scale, standing: -scale, deterrence: 3 * scale })
    ]
  },
  economic: {
    label: 'Economic & Trade',
    art: ART_ASSETS.locations.goldmere || ART_ASSETS.locations.garamovDomain,
    effects: [
      scale => ({ treasurySM: -90 * scale, legality: scale, honour: scale }),
      scale => ({ treasurySM: 120 * scale, legality: -scale }),
      scale => ({ treasurySM: -50 * scale, legality: scale, mercy: scale })
    ],
    relationship: [
      scale => ({ trust: 2 * scale, standing: 2 * scale }),
      scale => ({ trust: scale, standing: scale }),
      scale => ({ trust: -2 * scale, standing: -scale, deterrence: scale })
    ]
  },
  diplomatic: {
    label: 'Diplomacy & Treaties',
    art: ART_ASSETS.factions.sevenElectors || ART_ASSETS.locations.goldmere,
    effects: [
      scale => ({ legality: 2 * scale, honour: scale }),
      scale => ({ treasurySM: -80 * scale, honour: scale }),
      scale => ({ dread: 2 * scale, legality: -scale })
    ],
    relationship: [
      scale => ({ trust: 3 * scale, standing: 2 * scale }),
      scale => ({ trust: 2 * scale, standing: scale }),
      scale => ({ trust: -3 * scale, standing: -scale, deterrence: 2 * scale })
    ]
  },
  social: {
    label: 'Society & Local Order',
    art: ART_ASSETS.locations.blackfen || ART_ASSETS.locations.goldmere,
    effects: [
      scale => ({ mercy: 3 * scale, honour: scale }),
      scale => ({ treasurySM: -60 * scale, mercy: 4 * scale }),
      scale => ({ dread: 2 * scale, mercy: -3 * scale })
    ],
    relationship: [
      scale => ({ trust: 3 * scale, standing: 2 * scale }),
      scale => ({ trust: 2 * scale, standing: scale }),
      scale => ({ trust: -2 * scale, standing: -scale, deterrence: scale })
    ]
  },
  dynastic: {
    label: 'Dynasty & Succession',
    art: ART_ASSETS.characters.eldarAliya || ART_ASSETS.factions.householdKeep,
    effects: [
      scale => ({ honour: 2 * scale, legality: scale }),
      scale => ({ legality: 2 * scale, mercy: scale }),
      scale => ({ dread: 2 * scale, mercy: -scale })
    ],
    relationship: [
      scale => ({ trust: 3 * scale, standing: 2 * scale }),
      scale => ({ trust: scale, standing: 2 * scale }),
      scale => ({ trust: -3 * scale, standing: -scale, deterrence: scale })
    ]
  },
  personal: {
    label: 'Personal & Household',
    art: ART_ASSETS.characters.eldarAliya || ART_ASSETS.factions.blackBanner,
    effects: [
      scale => ({ honour: 2 * scale, mercy: scale }),
      scale => ({ skillPoints: 1, legality: scale }),
      scale => ({ dread: 2 * scale, mercy: -scale })
    ],
    relationship: [
      scale => ({ trust: 4 * scale, standing: scale }),
      scale => ({ trust: 2 * scale, standing: scale }),
      scale => ({ trust: -3 * scale, standing: -scale, deterrence: scale })
    ]
  }
});

function withDomainOperationDeltas(rows, stream, characterId, byStage) {
  return rows.map(row => {
    const stage = Number(row[8] || 0);
    const choices = byStage[stage];
    if (!choices) return row;
    const extended = [...row];
    while (extended.length < 11) extended.push(null);
    extended[11] = choices.map(choice => ({
      stream,
      characterId,
      counters: choice.counters,
      summary: choice.summary
    }));
    return extended;
  });
}

const GARAMOV_CIVIC_WITH_OPERATIONS = withDomainOperationDeltas(
  GARAMOV_FOUR_SOCIAL_EVENT_SEEDS, 'civic', 'aveline_dorr', {
    1: [
      { counters:{auditedContributionSchedules:1}, summary:'A household-specific contribution schedule is recorded for review.' },
      { counters:{provisionalContributionPlans:1}, summary:'A provisional contribution plan is recorded pending review.' },
      { counters:{coerciveRequisitions:1}, summary:'A blanket contribution route is recorded with its coercive cost visible.' }
    ],
    2: [
      { counters:{seedSafeguards:1}, summary:'A verified seed reserve safeguard is added to the contribution record.' },
      { counters:{compensationPlans:1}, summary:'A smaller in-kind contribution and review are recorded.' },
      { counters:{unreviewedContributionOrders:1}, summary:'A disputed reserve is collected before independent review.' }
    ],
    3: [
      { counters:{appealRoutes:1}, summary:'A published petition review and appeal route is recorded.' },
      { counters:{appealRoutes:1}, summary:'Local review is retained with referral to the High Court.' },
      { counters:{unreviewedContributionOrders:1}, summary:'The register is closed without a further administrative appeal route.' }
    ]
  }
);
const GARAMOV_COURT_WITH_OPERATIONS = withDomainOperationDeltas(
  GARAMOV_FOUR_POLITICAL_EVENT_SEEDS, 'court', 'halric_sorne', {
    1: [
      { counters:{customaryClaimsReviewed:1}, summary:'The customary claim enters a reasoned High Court review.' },
      { counters:{temporaryAccessOrders:1}, summary:'Temporary shared access is ordered pending inspection.' },
      { counters:{routeClosureOrders:1}, summary:'The disputed route is closed pending a later hearing.' }
    ],
    2: [
      { counters:{independentSurveys:1}, summary:'An independent boundary inspection is commissioned.' },
      { counters:{witnessHearings:1}, summary:'Witness testimony is heard and disagreement remains visible.' },
      { counters:{proceduralFindings:1}, summary:'A narrow finding is entered while documentary uncertainty remains.' }
    ],
    3: [
      { counters:{reasonedPrecedents:1}, summary:'A reasoned precedent defines passage, timing and review.' },
      { counters:{compensationJudgements:1}, summary:'A controlled arrangement includes a funded alternative route.' },
      { counters:{emergencyRestrictions:1}, summary:'A restrictive security remedy is recorded for later review.' }
    ]
  }
);
const GARAMOV_INDUSTRY_WITH_OPERATIONS = withDomainOperationDeltas(
  GARAMOV_FOUR_ECONOMIC_EVENT_SEEDS, 'industry', 'dorrik_vask', {
    1: [
      { counters:{galleryInspections:1,protectiveClosures:1}, summary:'An inspection is commissioned and the affected gallery is suspended.' },
      { counters:{continuedExtractionOrders:1}, summary:'Limited extraction continues under temporary supports.' },
      { counters:{continuedExtractionOrders:1,productionPressureOrders:1}, summary:'Production continues while structural questions remain unresolved.' }
    ],
    2: [
      { counters:{repairPrograms:1}, summary:'Staged repair and temporary wage arrangements are recorded.' },
      { counters:{alternativeWorkPlans:1}, summary:'Available surface and repair work is scheduled.' },
      { counters:{productionPressureOrders:1}, summary:'An accelerated output order is recorded without a funded repair settlement.' }
    ],
    3: [
      { counters:{safetyCertifications:1}, summary:'Independent inspection and a dated follow-up are required before reopening.' },
      { counters:{guildArbitrations:1}, summary:'A staged reopening uses joint guild and Domain inspection records.' },
      { counters:{emergencyOutputOrders:1}, summary:'Full output is restored on guild assurance before review is complete.' }
    ]
  }
);
const GARAMOV_FIELD_WITH_OPERATIONS = withDomainOperationDeltas(
  GARAMOV_FOUR_MILITARY_EVENT_SEEDS, 'field', 'tavian_rusk', {
    1: [
      { counters:{fieldRollVerifications:1,limitedRecoveryPlans:1}, summary:'The NCO-led contact and recovery plan is recorded against the verified field roll.' },
      { counters:{fieldRollVerifications:1}, summary:'The last dispatch is checked before additional movement is ordered.' },
      { counters:{alarmEscalations:1}, summary:'A full alarm is recorded despite unresolved field status.' }
    ],
    2: [
      { counters:{returningLineProtocolsPublished:1}, summary:'The Returning Line is added to NCO training under the existing readiness programme.' },
      { counters:{ncoRotationReviews:1}, summary:'A limited company pilot and NCO rotation review are recorded.' },
      { counters:{limitedRecoveryPlans:1}, summary:'Local rally practice remains optional under existing company procedure.' }
    ],
    3: [
      { counters:{fieldRollAudits:1}, summary:'The field roll is checked before families receive verified notices.' },
      { counters:{fieldRollVerifications:1}, summary:'Confirmed names are released with a clearly marked supplement process.' },
      { counters:{prematureVictoryDispatches:1}, summary:'The victory dispatch precedes completion of family status checks.' }
    ]
  }
);

const DOMAIN_SEEDS = Object.freeze([
  ['political', [...POLITICAL_EVENT_SEEDS, ...GARAMOV_COURT_WITH_OPERATIONS]],
  ['military', [...MILITARY_EVENT_SEEDS, ...GARAMOV_FIELD_WITH_OPERATIONS]],
  ['economic', [...ECONOMIC_EVENT_SEEDS, ...GARAMOV_INDUSTRY_WITH_OPERATIONS]],
  ['diplomatic', DIPLOMATIC_EVENT_SEEDS],
  ['social', [...SOCIAL_EVENT_SEEDS, ...GARAMOV_CIVIC_WITH_OPERATIONS]],
  ['dynastic', DYNASTIC_EVENT_SEEDS],
  ['personal', PERSONAL_EVENT_SEEDS]
]);

const flatSeeds = DOMAIN_SEEDS.flatMap(([domain, seeds]) =>
  seeds.map((row, index) => ({ domain, row, index }))
);

function eventIdFor(domain, index) {
  return `evt_authored_${domain}_${String(index + 1).padStart(3, '0')}`;
}

function choiceFlag(arcId, stage, choiceIndex) {
  return `flag_authored_${arcId}_s${stage}_${CHOICE_SUFFIXES[choiceIndex]}`;
}


const malformedSeed = flatSeeds.find(({ row }) => !Array.isArray(row));
if (malformedSeed) {
  const economicIndex = malformedSeed.domain === 'economic' ? malformedSeed.index : -1;
  const economicProbe = economicIndex >= 0 ? {
    length: ECONOMIC_EVENT_SEEDS.length,
    hasOwn: Object.prototype.hasOwnProperty.call(ECONOMIC_EVENT_SEEDS, economicIndex),
    value: ECONOMIC_EVENT_SEEDS[economicIndex],
    prototypeHasOwn: Object.prototype.hasOwnProperty.call(Array.prototype, economicIndex),
    prototypeValue: Array.prototype[economicIndex],
    mapIsNative: ECONOMIC_EVENT_SEEDS.map === Array.prototype.map,
    keysAround: Object.keys(ECONOMIC_EVENT_SEEDS).filter(key => Number(key) >= economicIndex - 2 && Number(key) <= economicIndex + 2)
  } : null;
  throw new TypeError(`Authored event seed row must be an array: ${malformedSeed.domain}[${malformedSeed.index}] => ${JSON.stringify({ row: malformedSeed.row, economicProbe })}`);
}

const chains = new Map();
for (const { row } of flatSeeds) {
  const [title, summary, npcId, location, scale, choiceLabels, arcId, arcTitle, stage] = row;
  if (!arcId) continue;
  if (!chains.has(arcId)) chains.set(arcId, { id: arcId, title: arcTitle, stages: new Map() });
  const chain = chains.get(arcId);
  const stageNumber = Number(stage);
  if (!Number.isInteger(stageNumber) || stageNumber < 1 || stageNumber > 3 || chain.stages.has(stageNumber)) {
    throw new Error(`Invalid or duplicated authored story stage: ${arcId} / ${stage}`);
  }
  chain.stages.set(stageNumber, { title, summary, npcId, location, scale, choiceLabels });
}

for (const chain of chains.values()) {
  const stageNumbers = [...chain.stages.keys()].sort((a, b) => a - b);
  if (stageNumbers.length !== 3 || stageNumbers.some((stage, index) => stage !== index + 1)) {
    throw new Error(`Authored story arc must contain stages 1, 2 and 3: ${chain.id}`);
  }
  for (const stage of stageNumbers) {
    const source = chain.stages.get(stage);
    if (!Array.isArray(source.choiceLabels) || source.choiceLabels.length !== 3) {
      throw new Error(`Authored story stage must contain exactly three choices: ${chain.id} / ${stage}`);
    }
  }
}

function buildAuthoredChoice({ domain, eventId, title, summary, location, npcId, choiceLabel, choiceIndex, scale, arcId, stage, companyDelta = null, operationDelta = null }) {
  const config = DOMAIN_CONFIG[domain];
  const choiceId = `${eventId}_${CHOICE_SUFFIXES[choiceIndex]}`;
  const effectProfile = config.effects[choiceIndex](scale);
  const relationship = config.relationship[choiceIndex](scale);
  const consequence = buildAuthoredEventConsequenceProfile({ domain, eventId, title, summary, location, npcId, choiceLabel, choiceIndex, scale });
  const choiceFlagKey = arcId && stage < 3 ? choiceFlag(arcId, stage, choiceIndex) : null;
  const completionFlag = arcId && stage === 3 ? `flag_authored_${arcId}_complete` : null;
  const effects = {
    ...effectProfile,
    ...consequence.effects,
    authoredOutcome: consequence.outcome,
    npcDelta: {
      id: npcId,
      ...relationship
    },
    personalConsequence: {
      eventId: `${eventId}:${choiceId}`,
      historicalFact: `${title}: Eldar chose "${choiceLabel}".`.slice(0, 220),
      kind: 'AUTHORED_DILEMMA',
      tags: ['authored-dilemma', domain, ...(arcId ? [arcId] : [])],
      participants: [{
        npcId,
        witnessedDirectly: true,
        kind: 'AUTHORED_DILEMMA',
        summary: `Eldar chose "${choiceLabel}" in "${title}".`,
        interpretation: choiceIndex === 0
          ? 'The decision was perceived as a cooperative or principled response.'
          : choiceIndex === 1
            ? 'The decision was perceived as a measured compromise.'
            : 'The decision was perceived as a hard or coercive response.',
        epistemicStatus: 'direct_witness',
        provenance: `Campaign event: ${eventId}`,
        confidence: 1,
        emotionalImpact: choiceIndex === 0 ? 0.18 : choiceIndex === 1 ? 0.08 : -0.22,
        emotionalSignificance: 0.72,
        salience: 0.78
      }]
    },
    ...(companyDelta ? { independentCompanyDelta: companyDelta } : {}),
    ...(operationDelta ? { domainOperationDelta: operationDelta } : {}),
    ...(arcId && arcId.startsWith('war_') ? { warCampaignAction: { campaignId: arcId, stage, choiceIndex, choiceLabel } } : {}),
    chronicle: `${title}: ${choiceLabel}.`,
    ...(choiceFlagKey ? { setsFlag: choiceFlagKey } : {}),
    ...(completionFlag ? { setsFlag: completionFlag } : {})
  };

  if (arcId === 'war_four_ledgers') {
    const policy = stage === 1
      ? [
        { flowRatioDelta: -0.05, grainT: 0, treasurySM: 0 },
        { flowRatioDelta: 0.12, grainT: 0, treasurySM: -450 },
        { flowRatioDelta: -0.28, grainT: 0, treasurySM: 0 }
      ][choiceIndex]
      : stage === 3
        ? [
          { flowRatioDelta: 0.28, grainT: 640, treasurySM: 0 },
          { flowRatioDelta: 0.42, grainT: 640, treasurySM: -1100 },
          { flowRatioDelta: -0.22, grainT: 0, treasurySM: 0 }
        ][choiceIndex]
        : null;
    if (policy) {
      effects.treasurySM = policy.treasurySM;
      effects.pendingGrainImportsT = Number(effects.pendingGrainImportsT || 0) + policy.grainT;
      effects.routeDelta = {
        id: 'route_goldmere_frostgate',
        flowRatioDelta: policy.flowRatioDelta
      };
    }
  }

  return Object.freeze({
    id: choiceId,
    label: choiceLabel,
    setsFlag: choiceFlagKey || completionFlag,
    effects: Object.freeze(effects),
    preview: null
  });
}

function buildAuthoredEvent(seed, expansionIndex) {
  const [title, summary, npcId, location, rawScale, choiceLabels, arcId = null, arcTitle = null, rawStage = 0, rawMinDay = null, companyDeltas = null, operationDeltas = null] = seed.row;
  const domain = seed.domain;
  const config = DOMAIN_CONFIG[domain];
  if (!config) throw new Error(`Unknown authored event domain: ${domain}`);
  if (!title || !summary || !npcId || !location || !Array.isArray(choiceLabels) || choiceLabels.length !== 3) {
    throw new Error(`Malformed authored event seed in ${domain} at index ${seed.index}`);
  }
  const scale = Math.max(1, Math.min(5, Number(rawScale) || 1));
  const minDay = rawMinDay == null ? 29 + expansionIndex * 2 : Number(rawMinDay);
  if (!Number.isInteger(minDay) || minDay < 29) {
    throw new Error(`Invalid authored event minimum day in ${domain} at index ${seed.index}: ${rawMinDay}`);
  }
  const id = eventIdFor(domain, seed.index);
  const stage = arcId ? Number(rawStage) : 0;
  const campaignStage = arcId && arcId.startsWith('war_') ? getWarCampaignStageSpec(arcId, stage) : null;
  const priorStage = arcId && stage > 1 ? chains.get(arcId)?.stages.get(stage - 1) : null;
  const requiresFlag = priorStage
    ? Object.freeze(priorStage.choiceLabels.map((_, choiceIndex) => choiceFlag(arcId, stage - 1, choiceIndex)))
    : null;
  const followUpContexts = priorStage
    ? Object.freeze(priorStage.choiceLabels.map((priorChoice, choiceIndex) => Object.freeze({
      requiresFlag: choiceFlag(arcId, stage - 1, choiceIndex),
      summary: `The court returns to this matter after the earlier decision to "${priorChoice}". `
    })))
    : Object.freeze([]);

  const choices = Object.freeze(choiceLabels.map((choiceLabel, choiceIndex) =>
    buildAuthoredChoice({ domain, eventId: id, title, summary, location, npcId, choiceLabel, choiceIndex, scale, arcId, stage, companyDelta: Array.isArray(companyDeltas) ? companyDeltas[choiceIndex] : null, operationDelta: Array.isArray(operationDeltas) ? operationDeltas[choiceIndex] : null })
  ));

  return Object.freeze({
    id,
    chainId: arcId,
    stage: arcId ? stage : null,
    title,
    category: config.label,
    art: config.art,
    minDay,
    summary: `${summary} The matter unfolds at ${location}.`,
    location,
    campaignId: campaignStage ? arcId : null,
    requiredLocationId: campaignStage?.battle?.locationId || (stage > 1 ? campaignStage?.locationId || null : null),
    authoredDomain: domain,
    requiresFlag,
    followUpContexts,
    choices
  });
}

export const AUTHORED_EVENT_EXPANSION = Object.freeze(
  flatSeeds.map((seed, index) => buildAuthoredEvent(seed, index))
);

export const AUTHORED_STORY_ARCS = Object.freeze(
  [...chains.values()].map(chain => Object.freeze({
    id: chain.id,
    title: chain.title,
    stages: Object.freeze(
      AUTHORED_EVENT_EXPANSION
        .filter(event => event.chainId === chain.id)
        .sort((a, b) => a.stage - b.stage)
        .map(event => event.id)
    )
  }))
);

export const AUTHORED_EVENT_EXPANSION_STATS = Object.freeze({
  total: AUTHORED_EVENT_EXPANSION.length,
  byDomain: Object.freeze(Object.fromEntries(
    DOMAIN_SEEDS.map(([domain, seeds]) => [domain, seeds.length])
  )),
  storyArcs: AUTHORED_STORY_ARCS.length,
  storyArcStages: AUTHORED_EVENT_EXPANSION.filter(event => event.chainId).length
});

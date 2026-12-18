import { CANON_SETTLEMENTS, CANON_CHARACTERS } from './canon-data.js';
import { GAZETTEER_LOCATIONS } from './world-gazetteer.js';

const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const SETTLEMENTS_BY_ID = new Map([
  ...GAZETTEER_LOCATIONS.map(item => [item.id, item]),
  ...CANON_SETTLEMENTS.map(item => [item.id, item])
]);
const AUTHORED_SETTLEMENTS = [...SETTLEMENTS_BY_ID.values()];
const SETTLEMENT_IDS = new Set(SETTLEMENTS_BY_ID.keys());

const LOCATION_ALIASES = Object.freeze({
  'blackthorne armoury': 'blackthorne_keep',
  'blackthorne muster grounds': 'blackthorne_keep',
  'black banner muster grounds': 'blackthorne_keep',
  'black banner training field': 'blackthorne_keep',
  'blackthorne ward': 'blackthorne_ward',
  'frostgate exchange yard': 'frostgate',
  'frostgate outer hall': 'frostgate',
  'blackfen causeway': 'blackfen',
  'hollow crown approaches': 'hollow_crown_citadel',
  'hollow crown': 'hollow_crown_citadel',
  'valedorn': 'valedorn_city',
  'goldmere exchange': 'goldmere',
  'ironvale foundry': 'ironvale',
  'ironvale smelter': 'ironvale',
  'ordel river': 'tiravel',
  'krakens reach': 'krakens_reach',
  'night crown': 'nights_crown'
});

const ROUTES_BY_SETTLEMENT = Object.freeze({
  goldmere: 'route_goldmere_frostgate',
  blackfen: 'route_goldmere_frostgate',
  frostgate: 'route_goldmere_frostgate',
  blackthorne_keep: 'route_goldmere_frostgate',
  ironvale: 'route_ironvale_valedorn',
  valedorn_city: 'route_ironvale_valedorn',
  tiravel: 'route_tiravel_goldmere',
  rimegard: 'route_rimegard_blackthorne',
  greybridge: 'route_rimegard_blackthorne',
  aurevannis: 'route_aurevannis_ironvale',
  falcrest: 'route_falcrest_silvercross',
  silvercross: 'route_falcrest_silvercross'
});

const INSTITUTION_FOR_TOPIC = Object.freeze({
  grain: 'granary',
  infrastructure: 'roads',
  military: 'watchworks',
  trade: 'guild',
  intelligence: 'court',
  dynastic: 'court',
  social: 'infirmary',
  governance: 'court'
});

function availableInstitutionTypes(settlement) {
  const types = ['court', 'granary'];
  const terrain = String(settlement?.terrain || '').toLowerCase();
  const description = `${settlement?.kind || ''} ${settlement?.name || ''} ${settlement?.infrastructure || ''} ${settlement?.economicRole || ''}`.toLowerCase();
  if (settlement?.fortLevel >= 3 || settlement?.garrison >= 300 || /fort|keep|bastion|watch|gate|citadel|redoubt/.test(description)) types.push('watchworks');
  if (settlement?.isPort || settlement?.tier === 'port' || /port|harb|quay|ferry|barge|bridge|ford|crossing/.test(description) || terrain.includes('port') || terrain.includes('coastal')) types.push('harbor');
  if (/market|trade|guild|mint|weigh|exchange|foundry|forge|smelt|granary|mine|mining/.test(description) || settlement?.tier === 'capital' || (settlement?.population || 0) >= 6000) types.push('guild');
  if (/road|bridge|causeway|pass|ramp|ford|gate|switchback/.test(description) || settlement?.tier === 'crossing') types.push('roads');
  if (/infirmary|hospice|abbey|sanctuary|keep|ward/.test(description) || settlement?.tier === 'capital' || settlement?.polityId === 'garamov_domain') types.push('infirmary');
  if (types.length < 3) types.push('roads');
  return [...new Set(types)].slice(0, 5);
}

function resolveInstitutionType(topic, settlement) {
  const preferred = INSTITUTION_FOR_TOPIC[topic] || 'court';
  const available = availableInstitutionTypes(settlement);
  return available.includes(preferred) ? preferred : 'court';
}

function resolveSettlement(location, npcId, domain) {
  const wanted = normalize(location);
  const alias = LOCATION_ALIASES[wanted];
  if (alias && SETTLEMENTS_BY_ID.has(alias)) return SETTLEMENTS_BY_ID.get(alias);

  const exact = AUTHORED_SETTLEMENTS.find(item =>
    item.id === String(location || '').toLowerCase().replace(/[^a-z0-9]+/g, '_')
    || normalize(item.name) === wanted
    || normalize(item.shortName) === wanted
  );
  if (exact) return exact;

  const partial = AUTHORED_SETTLEMENTS
    .filter(item => {
      const name = normalize(item.name);
      const shortName = normalize(item.shortName);
      return wanted && (wanted.includes(name) || name.includes(wanted)
        || (shortName && (wanted.includes(shortName) || shortName.includes(wanted))));
    })
    .sort((a, b) => normalize(b.name).length - normalize(a.name).length)[0];
  if (partial) return partial;

  const character = CANON_CHARACTERS.find(item => item.id === npcId);
  const npcLocation = character?.locationId;
  if (npcLocation && SETTLEMENT_IDS.has(npcLocation)) {
    return SETTLEMENTS_BY_ID.get(npcLocation);
  }

  const fallbackId = domain === 'military' ? 'blackthorne_keep'
    : domain === 'economic' ? 'frostgate'
      : domain === 'social' ? 'blackfen'
        : domain === 'political' || domain === 'diplomatic' ? 'valedorn_city'
          : 'blackthorne_keep';
  return SETTLEMENTS_BY_ID.get(fallbackId) || CANON_SETTLEMENTS[0];
}

function classifyTopic(domain, title, summary, location) {
  const text = normalize([title, summary, location].join(' '));
  if (/grain|harvest|seed|granary|ration|crop|mill|food|barley|flour|sack/.test(text)) return 'grain';
  if (/bridge|road|ferry|beacon|pass|foundry|wall|gate|crossing|drainage|ramp|repair|engineer|timber work/.test(text)) return 'infrastructure';
  if (/patrol|garrison|army|company|banner|veteran|muster|watch|siege|weapon|armour|soldier|scout|frontier|formation|captain|guard/.test(text)) return 'military';
  if (/merchant|caravan|toll|trade|market|exchange|weighhouse|bond|cargo|customs|convoy|price|barge|ore|mine|revenue|fee|smelter/.test(text)) return 'trade';
  if (/cipher|secret|spy|rumour|leak|intercept|intelligence|informant|evidence|inquiry|archive custody/.test(text)) return 'intelligence';
  if (/marriage|heir|dynast|family|succession|regency|household|inheritance|lineage|benefice/.test(text)) return 'dynastic';
  if (/tenant|widow|household|infirmary|hospice|sick|petition|village|parish|market day|family/.test(text)) return 'social';
  if (domain === 'military') return 'military';
  if (domain === 'economic') return 'trade';
  if (domain === 'social') return 'social';
  if (domain === 'dynastic' || domain === 'personal') return 'dynastic';
  return 'governance';
}

function classifyTone(label, index) {
  const text = normalize(label);
  if (/arrest|punish|seize|confiscate|remove|force|enforce|deny|reject|declare|impose|compel|prosecute|ban|destroy|suppress|unrestricted/.test(text)) return 'coercive';
  if (/repair|fund|pay|purchase|grant|release|dispatch|supply|build|charter|escort|commission|reserve|establish|appoint|replace|adopt|restore|reinforce/.test(text)) return 'investment';
  if (/negotiate|temporary|provisional|conditional|share|split|allow|accept|offer|settle|transitional|limited|schedule|pair|exchange/.test(text)) return 'compromise';
  if (/audit|verify|inspect|reconcile|authenticate|publish|record|survey|test|review|certify|measure|witness|investigate|hold|trace|compare|register/.test(text)) return 'procedural';
  return ['procedural', 'compromise', 'coercive'][index] || 'procedural';
}

function deltasFor(topic, tone, scale, choiceIndex, institutionType) {
  const direction = tone === 'coercive' ? -1 : 1;
  const magnitude = tone === 'investment' ? 1.35 : tone === 'compromise' ? 0.85 : tone === 'coercive' ? 1.15 : 0.6;
  const n = factor => Math.max(1, Math.round(factor * scale * magnitude));
  const base = { unrest: 0, scarcityLevel: 0, garrisonReadiness: 0, foodBalanceT: 0, manpowerPool: 0, tradeIntegrity: 0, commercialActivity: 0 };
  if (topic === 'grain') {
    base.foodBalanceT = direction * n(10);
    base.scarcityLevel = -direction * n(2);
    base.unrest = -direction * n(1.5);
  } else if (topic === 'infrastructure') {
    base.tradeIntegrity = direction * n(2.1);
    base.commercialActivity = direction * n(1.6);
    base.garrisonReadiness = tone === 'coercive' ? n(1.2) : 0;
  } else if (topic === 'military') {
    base.garrisonReadiness = tone === 'coercive' ? n(3.2) : direction * n(2.3);
    base.manpowerPool = tone === 'investment' ? n(5) : tone === 'coercive' ? -n(3) : n(1);
    base.unrest = tone === 'coercive' ? n(1.2) : -n(0.5);
  } else if (topic === 'trade') {
    base.tradeIntegrity = direction * n(2.4);
    base.commercialActivity = direction * n(2.8);
    base.unrest = tone === 'coercive' ? n(1.2) : -n(0.5);
  } else if (topic === 'intelligence') {
    base.unrest = tone === 'coercive' ? n(1.3) : -n(0.5);
    base.garrisonReadiness = tone === 'investment' ? n(1.1) : 0;
  } else if (topic === 'dynastic') {
    base.unrest = tone === 'coercive' ? n(1.5) : -n(0.8);
    base.tradeIntegrity = tone === 'coercive' ? -n(0.5) : n(0.8);
  } else if (topic === 'social') {
    base.unrest = -direction * n(2.3);
    base.scarcityLevel = tone === 'investment' ? -n(1.1) : 0;
  } else {
    base.unrest = tone === 'coercive' ? n(1.1) : -n(1);
    base.tradeIntegrity = tone === 'coercive' ? -n(0.6) : n(0.8);
  }

  // Every option has a deterministic branch-specific impact even when its wording
  // falls into the same response family as another option.
  const branchOffset = choiceIndex - 1;
  if (topic === 'grain') base.foodBalanceT += branchOffset * 2;
  else if (topic === 'infrastructure') {
    base.tradeIntegrity += branchOffset;
    base.commercialActivity += branchOffset;
  } else if (topic === 'military' || topic === 'intelligence') base.garrisonReadiness += branchOffset;
  else if (topic === 'trade') base.commercialActivity += branchOffset;
  else base.unrest -= branchOffset;

  // Even a procedurally neutral option must make a real, reversible settlement change.
  if (!Object.values(base).some(value => Number(value) !== 0)) {
    base.unrest = choiceIndex === 0 ? -1 : choiceIndex === 1 ? 1 : 2;
  }

  const polityDirection = tone === 'coercive' ? -1 : 1;
  const institutionSign = tone === 'coercive' ? -1 : 1;
  const goalId = topic === 'grain' ? 'survival'
    : topic === 'military' ? 'loyalty_duty'
      : topic === 'trade' ? 'wealth'
        : topic === 'intelligence' ? 'survival'
          : topic === 'dynastic' ? 'dynastic_security'
            : topic === 'social' ? 'loyalty_duty'
              : 'loyalty_duty';

  const infrastructureField = institutionType === 'roads' ? 'roadRepairPct'
    : institutionType === 'granary' ? 'granaryConditionPct'
      : institutionType === 'watchworks' ? 'wallConditionPct'
        : institutionType === 'harbor' ? 'crossingConditionPct'
          : null;

  return {
    settlement: base,
    polity: {
      legitimacyDelta: polityDirection * n(topic === 'dynastic' || topic === 'governance' ? 1.1 : 0.6) + branchOffset,
      warExhaustionDelta: topic === 'military' ? (tone === 'coercive' ? n(1.1) : -n(0.7)) : 0,
      treasurySolvencyDelta: topic === 'trade' || topic === 'grain' ? (tone === 'investment' ? -n(0.7) : n(0.3)) : 0,
      conspiracyPressureDelta: topic === 'intelligence' ? (tone === 'coercive' ? -n(1) : -n(0.4)) : 0,
      vassalLoyaltyAvgDelta: polityDirection * n(topic === 'dynastic' || topic === 'social' ? 1 : 0.5) + branchOffset
    },
    institution: {
      type: institutionType,
      healthPctDelta: institutionSign * n(topic === 'military' && tone === 'investment' ? 2.4 : 1.5) + branchOffset,
      staffingPctDelta: tone === 'investment' ? n(1.2) : tone === 'coercive' ? -n(0.8) : n(0.4),
      authorityCompliancePctDelta: (tone === 'coercive' ? -n(1.3) : n(1.1)) + branchOffset,
      authorityLegitimacyPctDelta: polityDirection * n(0.8),
      infrastructureField,
      infrastructureDelta: infrastructureField ? institutionSign * n(1.1) : 0,
      taxCompliancePctDelta: topic === 'trade' || topic === 'governance' ? polityDirection * n(0.9) : 0,
      outputEfficiencyPctDelta: topic === 'trade' || topic === 'grain' ? institutionSign * n(0.8) : 0
    },
    goalId,
    goalWeightDelta: (choiceIndex - 1) * (n(2) + 2) + (tone === 'coercive' ? -n(1) : tone === 'investment' ? n(1) : tone === 'compromise' ? 1 : 0),
    military: topic === 'military' ? {
      blackBannerMoraleDelta: tone === 'coercive' ? n(1.1) : n(0.7),
      operationalFatigueDelta: tone === 'coercive' ? n(1.2) : -n(0.8),
      reservistsCalledDelta: tone === 'coercive' ? n(2.5) : 0
    } : null,
    routeFlowRatioDelta: ['trade', 'infrastructure'].includes(topic)
      ? (tone === 'coercive' ? -1 : 1) * Number((0.006 * scale * (tone === 'investment' ? 2 : tone === 'compromise' ? 1.2 : 0.8)).toFixed(3))
      : 0
  };
}

export function buildAuthoredEventConsequenceProfile({ domain, title, summary, location, npcId, choiceLabel, choiceIndex, scale }) {
  const settlement = resolveSettlement(location, npcId, domain);
  const topic = npcId === 'maelin_rusk' || npcId === 'avenor_thale' || npcId === 'orren_dask'
    ? 'governance'
    : npcId === 'selyne_korr' ? 'trade' : classifyTopic(domain, title, summary, location);
  const tone = classifyTone(choiceLabel, choiceIndex);
  const institutionType = npcId === 'maelin_rusk' ? 'civic'
    : npcId === 'avenor_thale' ? 'court'
      : npcId === 'selyne_korr' ? 'guild'
        : npcId === 'orren_dask' ? 'watchworks'
          : resolveInstitutionType(topic, settlement);
  const delta = deltasFor(topic, tone, scale, choiceIndex, institutionType);
  // The four Domain institutional actors never issue orders to Black Banner units.
  if (['maelin_rusk','avenor_thale','selyne_korr','orren_dask'].includes(npcId) || domain === 'domain_security') delta.military = null;
  const polityId = settlement?.polityId || 'garamov_domain';
  const character = CANON_CHARACTERS.find(item => item.id === npcId);
  const npcName = character?.name || character?.displayName || npcId;
  const goalId = delta.goalId;
  const routeId = ROUTES_BY_SETTLEMENT[settlement?.id] || null;
  const choiceText = normalize(choiceLabel);
  const grainStoreDelta = topic === 'grain'
    ? (/seize|confiscate|recover|reclaim|impound|collect/.test(choiceText) ? Math.max(1, Math.round(scale * 3))
      : /release|ration|issue|distribut|supply|dispatch|feed|seed|deliver|draw|import/.test(choiceText) ? -Math.max(1, Math.round(scale * 3))
        : 0)
    : 0;
  const profile = {
    topic,
    tone,
    settlementId: settlement?.id || null,
    settlementName: settlement?.name || location,
    polityId,
    polityName: settlement?.polityName || polityId.replace(/_/g, ' '),
    institutionType: delta.institution.type,
    npcId,
    npcName,
    goalId,
    routeId,
    summary: `${title}: ${tone} response to the ${topic} matter affecting ${settlement?.name || location}.`
  };

  const effects = {
    ...(grainStoreDelta ? { grainStoresT: grainStoreDelta } : {}),
    settlementDelta: { id: profile.settlementId, ...delta.settlement },
    polityDelta: { id: polityId, ...delta.polity },
    institutionDelta: {
      settlementId: profile.settlementId,
      settlementName: profile.settlementName,
      institutionType: delta.institution.type,
      healthPctDelta: delta.institution.healthPctDelta,
      staffingPctDelta: delta.institution.staffingPctDelta,
      authorityCompliancePctDelta: delta.institution.authorityCompliancePctDelta,
      authorityLegitimacyPctDelta: delta.institution.authorityLegitimacyPctDelta,
      infrastructureField: delta.institution.infrastructureField,
      infrastructureDelta: delta.institution.infrastructureDelta,
      taxCompliancePctDelta: delta.institution.taxCompliancePctDelta,
      outputEfficiencyPctDelta: delta.institution.outputEfficiencyPctDelta
    },
    npcGoalDelta: { id: npcId, goalId, weightDelta: delta.goalWeightDelta },
    ...(delta.military ? { militaryDelta: delta.military } : {}),
    ...(routeId && delta.routeFlowRatioDelta ? { routeDelta: { id: routeId, flowRatioDelta: delta.routeFlowRatioDelta } } : {})
  };

  return { effects, outcome: profile };
}

function readFinite(record, field) {
  const value = record?.[field];
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

export function captureAuthoredEventOutcome(state, profile) {
  const livingRealm = state?.livingRealm || {};
  const generatedDynamics = livingRealm.generatedTerritorialOverrides?.[profile?.settlementId]?.localDynamics || null;
  const settlement = generatedDynamics || livingRealm.settlementStates?.[profile?.settlementId] || null;
  const polity = livingRealm.polityPolitics?.[profile?.polityId] || null;
  const generatedGovernance = generatedDynamics ? {
    authority: generatedDynamics.authority,
    institutions: Object.values(generatedDynamics.institutions || {}),
    infrastructure: generatedDynamics.infrastructure,
    localEconomy: generatedDynamics.localEconomy
  } : null;
  const governance = livingRealm.governedContinent?.settlementGovernance?.[profile?.settlementId] || generatedGovernance;
  const settlementInstitutions = Array.isArray(settlement?.institutions)
    ? settlement.institutions
    : Object.values(settlement?.institutions || {});
  const institution = governance?.institutions?.find(item => item.type === profile?.institutionType)
    || settlementInstitutions.find(item => item?.type === profile?.institutionType)
    || null;
  const npcGoal = livingRealm.npcAgents?.[profile?.npcId]?.goalStack?.find(item => item.id === profile?.goalId) || null;
  const route = livingRealm.tradeRoutes?.find(item => item.id === profile?.routeId) || null;
  const outcome = {
    settlement: settlement ? {
      id: settlement.id,
      name: settlement.name,
      foodBalanceT: readFinite(settlement, 'foodBalanceT'),
      scarcityLevel: readFinite(settlement, 'scarcityLevel'),
      unrest: readFinite(settlement, 'unrest'),
      garrisonReadiness: readFinite(settlement, 'garrisonReadiness'),
      manpowerPool: readFinite(settlement, 'manpowerPool'),
      tradeIntegrity: readFinite(settlement, 'tradeIntegrity'),
      commercialActivity: readFinite(settlement, 'commercialActivity')
    } : null,
    polity: polity ? {
      id: polity.polityId,
      name: polity.name,
      legitimacy: readFinite(polity, 'legitimacy'),
      warExhaustion: readFinite(polity, 'warExhaustion'),
      treasurySolvency: readFinite(polity, 'treasurySolvency'),
      conspiracyPressure: readFinite(polity, 'conspiracyPressure'),
      vassalLoyaltyAvg: readFinite(polity, 'vassalLoyaltyAvg')
    } : null,
    institution: institution ? {
      type: institution.type,
      name: institution.name,
      healthPct: readFinite(institution, 'healthPct'),
      staffingPct: readFinite(institution, 'staffingPct'),
      pressureState: institution.pressureState || null
    } : null,
    authority: governance?.authority ? {
      compliancePct: readFinite(governance.authority, 'compliancePct'),
      legitimacyPct: readFinite(governance.authority, 'legitimacyPct')
    } : null,
    infrastructure: governance?.infrastructure ? {
      roadRepairPct: readFinite(governance.infrastructure, 'roadRepairPct'),
      granaryConditionPct: readFinite(governance.infrastructure, 'granaryConditionPct'),
      wallConditionPct: readFinite(governance.infrastructure, 'wallConditionPct'),
      crossingConditionPct: readFinite(governance.infrastructure, 'crossingConditionPct')
    } : null,
    localEconomy: governance?.localEconomy ? {
      taxCompliancePct: readFinite(governance.localEconomy, 'taxCompliancePct'),
      outputEfficiencyPct: readFinite(governance.localEconomy, 'outputEfficiencyPct')
    } : null,
    npcGoal: npcGoal ? {
      id: profile.npcId,
      goalId: npcGoal.id,
      label: npcGoal.label || npcGoal.id,
      weight: readFinite(npcGoal, 'weight')
    } : null,
    route: route ? {
      id: route.id,
      status: route.status || null,
      currentFlowRatio: readFinite(route, 'currentFlowRatio')
    } : null,
    resources: {
      treasurySM: readFinite(state?.economy, 'treasurySM'),
      grainStoresT: readFinite(state?.economy, 'grainStoresT'),
      pendingGrainImportsT: readFinite(state?.economy, 'pendingGrainImportsT')
    },
    military: {
      blackBannerMorale: readFinite(state?.logistics?.blackBanner, 'morale'),
      operationalFatigue: readFinite(state?.logistics?.blackBanner, 'operationalFatigue'),
      reservistsCalled: readFinite(state?.logistics?.domainForces, 'reservistsCalled')
    }
  };
  return outcome;
}

export function formatCapturedAuthoredEventOutcome(record) {
  const outcome = record?.observed || record || {};
  const parts = [];
  const settlement = outcome.settlement;
  if (settlement) {
    const values = [];
    if (settlement.foodBalanceT !== null) values.push(`food ${Math.round(settlement.foodBalanceT)} t`);
    if (settlement.scarcityLevel !== null) values.push(`scarcity ${Math.round(settlement.scarcityLevel)}%`);
    if (settlement.unrest !== null) values.push(`unrest ${Math.round(settlement.unrest)}%`);
    if (settlement.garrisonReadiness !== null) values.push(`readiness ${Math.round(settlement.garrisonReadiness)}%`);
    if (settlement.tradeIntegrity !== null) values.push(`trade integrity ${Math.round(settlement.tradeIntegrity)}%`);
    if (values.length) parts.push(`${settlement.name} records ${values.join(', ')}`);
  }
  if (outcome.institution?.healthPct !== null && outcome.institution?.healthPct !== undefined) {
    parts.push(`${outcome.institution.name || outcome.institution.type} health ${Math.round(outcome.institution.healthPct)}%`);
  }
  if (outcome.authority?.compliancePct !== null && outcome.authority?.compliancePct !== undefined) {
    parts.push(`local compliance ${Math.round(outcome.authority.compliancePct)}%`);
  }
  if (outcome.polity?.legitimacy !== null && outcome.polity?.legitimacy !== undefined) {
    parts.push(`${outcome.polity.name || outcome.polity.id} legitimacy ${Math.round(outcome.polity.legitimacy)}%`);
  }
  if (outcome.npcGoal?.weight !== null && outcome.npcGoal?.weight !== undefined) {
    parts.push(`${outcome.npcGoal.label} ambition weight ${Math.round(outcome.npcGoal.weight)}`);
  }
  if (outcome.route?.currentFlowRatio !== null && outcome.route?.currentFlowRatio !== undefined) {
    parts.push(`${outcome.route.id.replace(/_/g, ' ')} flow ${Math.round(outcome.route.currentFlowRatio * 100)}%`);
  }
  return parts.length ? parts.join('; ') + '.' : 'The previous choice was recorded, but no matching live world record was available for a measured follow-up.';
}

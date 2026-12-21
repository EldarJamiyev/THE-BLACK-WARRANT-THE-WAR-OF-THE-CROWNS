/**
 * PEAK-STATE III: THE GOVERNED LIVING CONTINENT (game/governed-continent.js)
 *
 * Pure deterministic zero-dependency simulation layer turning the 13 polities,
 * 68 administrative regions, 420 counties, and ~1,080 navigable strategic locations
 * into an interconnected, interactive civic civilization:
 *
 *   1. Functioning Local Institutions (Granary, Court/Chancery, Watchworks, Guild Weighhouse,
 *      Road & Bridge Works, Infirmary/Hospice, Harbour/Ferry Admiralty)
 *   2. Local Authority & Deputized Stewardship (coupled to CharacterLives travel state)
 *   3. Local Economies & Infrastructure (wear, winter strain, repair, tax/output integrity)
 *   4. Deterministic Civic Crises & Downstream Consequences (coupled to scarcity, trade, sieges)
 *   5. Autonomous NPC Institutional Influence (relief, repairs, audits, predatory tolls)
 *   6. Eldar's Sovereign & Field Governance Gameplay (audit, repair, relief, endow, resolve crisis)
 *      with strict Garamov Compact / Closed-Frontier / Widow's Notch canon enforcement.
 */

import { POLITIES, CANON_SETTLEMENTS, CANON_CHARACTERS, resolveLocationId } from './canon-data.js';
import { ALL_COGNITIVE_NPCS } from './npc-dossiers.js';
import { getPolityHouses, getPolityInstitutions } from './political-registry.js';
import { getDefaultExpandedWorld } from './world-expansion.js';
import { selectTerritorialStatus } from './territorial-engine.js';

export const GOVERNED_LOG_MAX = 40;
export const GOVERNED_GENERATED_OVERRIDES_MAX = 80;

export const GOVERNANCE_ACTION_CATALOG = Object.freeze({
  inspect_audit: {
    id: 'inspect_audit',
    label: 'Chancery & Weighhouse Audit',
    costSM: 180,
    grainCostT: 0,
    ironCostT: 0,
    summary: 'Inspect tax ledgers, grain weights, and guild toll receipts; raises civic compliance and institution health.'
  },
  repair_infrastructure: {
    id: 'repair_infrastructure',
    label: 'Dispatch Royal Engineers',
    costSM: 280,
    grainCostT: 0,
    ironCostT: 0.4,
    summary: 'Repair bridge timbers, road aprons, granary roofs, or gateworks; reduces trade drag and road-wear crises.'
  },
  grant_civic_relief: {
    id: 'grant_civic_relief',
    label: 'Issue Sovereign Relief Measure',
    costSM: 160,
    grainCostT: 35,
    ironCostT: 0,
    summary: 'Distribute audited winter provisions and hearth relief; eases local scarcity, unrest, and exposure crises.'
  },
  charter_institution: {
    id: 'charter_institution',
    label: 'Endow Local Institution',
    costSM: 240,
    grainCostT: 0,
    ironCostT: 0,
    summary: 'Fund staffing and stores for the weakest civic institution, raising its health and long-term output.'
  },
  resolve_local_crisis: {
    id: 'resolve_local_crisis',
    label: 'Adjudicate Active Crisis',
    costSM: 220,
    grainCostT: 0,
    ironCostT: 0,
    summary: 'Exercise lawful sovereign intervention on-site or by accredited writ to close an active local crisis.'
  }
});

export const LOCAL_CRISIS_CATALOG = Object.freeze({
  grain_shortage: {
    type: 'grain_shortage',
    title: 'Granary Depletion & Ration Strain',
    severityLabel: 'Supply Crisis',
    affectedInstitution: 'granary',
    causeNote: 'Measured winter reserves fell behind household & garrison draw.',
    consequenceNote: 'Raises local scarcity, unrest pressure, and grain corridor surcharge.'
  },
  bridge_work_strain: {
    type: 'bridge_work_strain',
    title: 'Road & Crossing Structural Wear',
    severityLabel: 'Infrastructure Crisis',
    affectedInstitution: 'roads',
    causeNote: 'Heavy timber-cart loads, frost heave, or corridor damage weakened approaches.',
    consequenceNote: 'Slows caravans, depresses county market access, and strains depot resupply.'
  },
  unrest_petition: {
    type: 'unrest_petition',
    title: 'Guild & Hearth Assessment Friction',
    severityLabel: 'Civic Unrest',
    affectedInstitution: 'court',
    causeNote: 'Delayed stipends, heavy assessments, or disputed bailiff rulings sparked petitions.',
    consequenceNote: 'Lowers tax compliance and commercial throughput until lawfully audited.'
  },
  bandit_toll_squeeze: {
    type: 'bandit_toll_squeeze',
    title: 'Irregular Toll & Caravan Squeeze',
    severityLabel: 'Trade Disorder',
    affectedInstitution: 'guild',
    causeNote: 'Opportunistic roadmen or unverified factors levied unlawful corridor charges.',
    consequenceNote: 'Throttles commercial exchange and erodes merchant confidence.'
  },
  winter_exposure_strain: {
    type: 'winter_exposure_strain',
    title: 'Winter Cold & Infirmary Overload',
    severityLabel: 'Public Health Strain',
    affectedInstitution: 'infirmary',
    causeNote: 'Freezing weather and scarce firewood strained local hospice beds and water.',
    consequenceNote: 'Slows garrison recovery and depresses local labour efficiency.'
  },
  garrison_understrength: {
    type: 'garrison_understrength',
    title: 'Under-Manned Watch & Patrol Gap',
    severityLabel: 'Security Strain',
    affectedInstitution: 'watchworks',
    causeNote: 'Prolonged field attrition or unpaid watch rotations thinned perimeter patrols.',
    consequenceNote: 'Raises frontier vulnerability and slows local intelligence reporting.'
  }
});

const INSTITUTION_DEFS = Object.freeze({
  court: { type: 'court', name: 'Chancery & Magistrate Court', role: 'Law, petitions & charters' },
  granary: { type: 'granary', name: 'Winter Reserve Granary', role: 'Measured grain & seed stores' },
  watchworks: { type: 'watchworks', name: 'Garrison & Watchworks', role: 'Gate inspection & patrol discipline' },
  guild: { type: 'guild', name: 'Weighhouse & Merchant Guild', role: 'Caravan assays, tolls & contracts' },
  roads: { type: 'roads', name: 'Road & Bridge Works', role: 'Causeway, apron & crossing repair' },
  infirmary: { type: 'infirmary', name: 'Civic Infirmary & Hospice', role: 'Wounded care & winter relief' },
  harbor: { type: 'harbor', name: 'Port Admiralty & Quay', role: 'Berths, barges & river soundings' }
});

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function round1(v) {
  return Math.round((Number(v) || 0) * 10) / 10;
}

function resolveJurisdictionType(polityId, settlement) {
  if (polityId === 'garamov_domain') return 'sovereign_compact';
  if (polityId === 'lumenhold') return 'ecclesiastical_sanctuary';
  if (polityId === 'steppe') return 'steppe_kurultai';
  if (polityId === 'skeld' || polityId === 'ordel') return 'maritime_guild_charter';
  if (polityId === 'ashen') return 'imperial_prefecture';
  if (polityId === 'valedorn' && settlement?.tier === 'elector_seat') return 'elector_charter';
  if (polityId === 'marcher' || polityId === 'veyrmark') return 'marcher_warden';
  return 'royal_stewardship';
}

function resolveAuthorityTitle(polityId, settlement) {
  if (settlement?.id === 'blackthorne_keep') return 'Grand Duke & Compact Chancery';
  if (settlement?.id === 'blackthorne_ward') return 'Ward Magistrate & Mint Warden';
  if (settlement?.id === 'frostgate') return 'Frostgate Castellan & Border Warden';
  if (settlement?.id === 'widows_notch') return 'Condemned Sealfort Watch (Sealed Writ)';
  if (polityId === 'garamov_domain') return 'Domain Bailiff & Survey Warden';
  if (polityId === 'lumenhold') return 'Prior & Sanctuary Chapter';
  if (polityId === 'ashen') return 'Ashen Imperial Prefect';
  if (polityId === 'garam') return 'Northern Jarl-Constable';
  if (polityId === 'steppe') return 'Tumen Kurultai Elder';
  if (polityId === 'skeld') return 'Admiralty Captain & Port Thing';
  if (polityId === 'ordel') return 'Syndic & River Weighmaster';
  if (polityId === 'valedorn' && (settlement?.tier === 'capital' || settlement?.fortLevel >= 4)) return 'Crown Reeve & Garrison Marshal';
  return settlement?.isPort || settlement?.tier === 'port' ? 'Harbour Master & Reeve' : 'Shire Reeve & Council';
}

function selectInstitutionTypesForSettlement(settlement) {
  const types = ['court', 'granary'];
  const terr = String(settlement?.terrain || '').toLowerCase();
  const text = `${settlement?.kind || ''} ${settlement?.name || ''} ${settlement?.infrastructure || ''} ${settlement?.economicRole || ''}`.toLowerCase();
  if (settlement?.fortLevel >= 3 || settlement?.garrison >= 300 || /fort|keep|bastion|watch|gate|citadel|redoubt/.test(text)) {
    types.push('watchworks');
  }
  if (settlement?.isPort || settlement?.tier === 'port' || /port|harb|quay|ferry|barge|bridge|ford|crossing/.test(text) || terr.includes('port') || terr.includes('coastal')) {
    types.push('harbor');
  }
  if (/market|trade|guild|mint|weigh|exchange|foundry|smelt|granary/.test(text) || settlement?.tier === 'capital' || (settlement?.population || 0) >= 6000) {
    types.push('guild');
  }
  if (/road|bridge|causeway|pass|ramp|ford|gate|switchback/.test(text) || settlement?.tier === 'crossing') {
    types.push('roads');
  }
  if (/infirmary|hospice|abbey|sanctuary|keep|ward/.test(text) || settlement?.tier === 'capital' || settlement?.polityId === 'garamov_domain') {
    types.push('infirmary');
  }
  if (types.length < 3) types.push('roads');
  return Array.from(new Set(types)).slice(0, 5);
}

function pickLocalGovernorId(settlement) {
  if (!settlement) return null;
  if (Array.isArray(settlement.presentCharacters) && settlement.presentCharacters.length) {
    const firstValid = settlement.presentCharacters.find(id =>
      ALL_COGNITIVE_NPCS.some(c => c.id === id) || CANON_CHARACTERS.some(c => c.id === id)
    );
    if (firstValid) return firstValid;
  }
  const byNpcLoc = ALL_COGNITIVE_NPCS.find(c => c.locationId === settlement.id);
  if (byNpcLoc) return byNpcLoc.id;
  const houses = getPolityHouses(settlement.polityId);
  const seated = houses.find(h => h.seatId === settlement.id && h.headId);
  if (seated) return seated.headId;
  const pol = POLITIES.find(p => p.id === settlement.polityId);
  return pol?.rulerId || null;
}

function buildInitialInstitutionsForSettlement(settlement, baseHealth) {
  const types = selectInstitutionTypesForSettlement(settlement);
  const condemned = settlement.id === 'widows_notch';
  return types.map((type, idx) => {
    const def = INSTITUTION_DEFS[type] || INSTITUTION_DEFS.court;
    const h = condemned
      ? (type === 'watchworks' ? 76 : 38)
      : clamp(baseHealth - (idx % 2 === 0 ? 0 : 4) + (settlement.polityId === 'garamov_domain' ? 6 : 0), 32, 96);
    return {
      type,
      name: def.name,
      role: def.role,
      healthPct: h,
      staffingPct: condemned && type !== 'watchworks' ? 35 : clamp(h - 2, 30, 98),
      pressureState: h >= 72 ? 'steady' : h >= 48 ? 'strained' : 'imperiled',
      lastAffectedDay: 1,
      lastActorId: null
    };
  });
}

function deriveSpecializationCommodity(settlement) {
  const res = Array.isArray(settlement?.resources) ? settlement.resources : [];
  if (res.length) return String(res[0]);
  const pid = settlement?.polityId;
  if (pid === 'ashen') return 'iron_ore';
  if (pid === 'garam' || pid === 'thornwald') return 'timber';
  if (pid === 'skeld') return 'fish_salt';
  if (pid === 'steppe') return 'horses_hides';
  return 'grain';
}

export function createInitialGovernedContinentState(graph = null, economy = null, logistics = null, livingRealm = null) {
  const expanded = graph?.expandedWorld || getDefaultExpandedWorld();
  const settlementGovernance = {};
  const countyLedger = {};

  // 1. Seed all 120 canonical settlements with full civic authority, institutions, infrastructure & economy
  for (const s of CANON_SETTLEMENTS) {
    const isDomain = s.polityId === 'garamov_domain';
    const isValedorn = s.polityId === 'valedorn';
    const isCondemned = s.id === 'widows_notch';
    const liveSt = livingRealm?.settlementStates?.[s.id] || null;
    const baseHealth = isDomain ? 84 : isValedorn ? 62 : s.polityId === 'ashen' ? 78 : s.polityId === 'whispering_wastes' ? 48 : 71;
    const hier = expanded.canonicalHierarchyById?.[s.id] || {};
    const governorId = pickLocalGovernorId(s);
    const govChar = governorId ? (CANON_CHARACTERS.find(c => c.id === governorId) || ALL_COGNITIVE_NPCS.find(c => c.id === governorId)) : null;
    const polInst = getPolityInstitutions(s.polityId);

    const activeCrises = [];
    if (s.id === 'blackfen') {
      activeCrises.push({
        id: `crisis_${s.id}_bridge_wear`,
        type: 'bridge_work_strain',
        title: LOCAL_CRISIS_CATALOG.bridge_work_strain.title,
        severity: 44,
        startedDay: 1,
        daysActive: 1,
        source: 'Baseline autumn freight traffic across Blackfen Causeway',
        affectedInstitution: 'roads',
        status: 'active'
      });
    } else if (s.id === 'valedorn_city') {
      activeCrises.push({
        id: `crisis_${s.id}_petition`,
        type: 'unrest_petition',
        title: LOCAL_CRISIS_CATALOG.unrest_petition.title,
        severity: 48,
        startedDay: 1,
        daysActive: 1,
        source: 'Succession dispute following King Aldric III’s death',
        affectedInstitution: 'court',
        status: 'active'
      });
    }

    settlementGovernance[s.id] = {
      id: s.id,
      polityId: s.polityId,
      regionId: hier.regionId || null,
      countyId: hier.countyId || null,
      jurisdictionType: resolveJurisdictionType(s.polityId, s),
      authority: {
        title: resolveAuthorityTitle(s.polityId, s),
        governorId,
        governorName: govChar?.name || (polInst?.governingBody || 'Local Reeve'),
        governorStatus: 'on_station', // on_station | traveling | deputized
        actingDeputy: isDomain ? 'Steward Bailiff' : 'Deputy Reeve',
        legitimacyPct: isDomain ? 88 : isValedorn ? 56 : 74,
        compliancePct: isDomain ? 91 : isValedorn ? 64 : 76,
        lastAuditDay: 1
      },
      institutions: buildInitialInstitutionsForSettlement(s, baseHealth),
      infrastructure: {
        roadRepairPct: s.id === 'blackfen' ? 62 : isDomain ? 88 : isValedorn ? 70 : 75,
        granaryConditionPct: isDomain ? 90 : isValedorn ? 68 : 74,
        wallConditionPct: isCondemned ? 68 : clamp(58 + (s.fortLevel || 1) * 7, 50, 96),
        crossingConditionPct: s.id === 'blackfen' ? 60 : s.id === 'greybridge' ? 84 : 78
      },
      localEconomy: {
        specialty: deriveSpecializationCommodity(s),
        outputEfficiencyPct: isDomain ? 94 : clamp(Math.round(baseHealth + (liveSt ? -(liveSt.unrest * 0.2) : 0)), 38, 100),
        taxCompliancePct: isDomain ? 92 : isValedorn ? 66 : 78,
        localPriceIndexPct: s.id === 'blackfen' ? 112 : isValedorn ? 108 : 100,
        lastAidDay: 0
      },
      activeCrises,
      resolvedCrisisCount: 0,
      lastPlayerActionDay: 0,
      lastNpcInfluenceDay: 0
    };
  }

  // 2. Seed compact governance ledger for all 420 Counties
  for (const cnt of expanded.counties) {
    const isDomain = cnt.polityId === 'garamov_domain';
    const isValedorn = cnt.polityId === 'valedorn';
    const seatGov = cnt.seatId ? settlementGovernance[cnt.seatId] : null;
    countyLedger[cnt.id] = {
      id: cnt.id,
      polityId: cnt.polityId,
      regionId: cnt.regionId,
      seatId: cnt.seatId || null,
      infrastructurePct: seatGov ? seatGov.infrastructure.roadRepairPct : (isDomain ? 86 : isValedorn ? 68 : 73),
      institutionHealthPct: seatGov ? Math.round(seatGov.institutions.reduce((a, b) => a + b.healthPct, 0) / seatGov.institutions.length) : (isDomain ? 85 : 70),
      economicOutputPct: seatGov ? seatGov.localEconomy.outputEfficiencyPct : (isDomain ? 92 : 74),
      civicCompliancePct: seatGov ? seatGov.authority.compliancePct : (isDomain ? 90 : 74),
      activeCrisisType: seatGov?.activeCrises?.[0]?.type || null,
      lastUpdatedDay: 1
    };
  }

  return {
    version: 1,
    settlementGovernance,
    countyLedger,
    generatedOverrides: {}, // Sparse overrides only for generated locations actually visited/interacted/struck
    civicActionLog: [],
    lastDailySummary: {
      day: 1,
      activeCrisisCount: 2,
      strainedInstitutionsCount: 0,
      avgInfrastructurePct: 76,
      avgInstitutionHealthPct: 74,
      npcInfluencesApplied: 0
    }
  };
}

export function ensureGovernedContinentState(state, graph = null) {
  if (!state) return null;
  if (!state.livingRealm) return null;
  if (!state.livingRealm.governedContinent || typeof state.livingRealm.governedContinent !== 'object') {
    state.livingRealm.governedContinent = createInitialGovernedContinentState(
      graph,
      state.economy,
      state.logistics,
      state.livingRealm
    );
  }
  const gc = state.livingRealm.governedContinent;
  if (!gc.settlementGovernance || typeof gc.settlementGovernance !== 'object') gc.settlementGovernance = {};
  if (!gc.countyLedger || typeof gc.countyLedger !== 'object') gc.countyLedger = {};
  if (!gc.generatedOverrides || typeof gc.generatedOverrides !== 'object') gc.generatedOverrides = {};
  if (!Array.isArray(gc.civicActionLog)) gc.civicActionLog = [];
  if (!gc.lastDailySummary || typeof gc.lastDailySummary !== 'object') {
    gc.lastDailySummary = {
      day: (state.meta?.totalDaysElapsed || 0) + 1,
      activeCrisisCount: 0,
      strainedInstitutionsCount: 0,
      avgInfrastructurePct: 75,
      avgInstitutionHealthPct: 74,
      npcInfluencesApplied: 0
    };
  }
  return gc;
}

function appendCivicLog(gc, entry) {
  gc.civicActionLog.unshift(entry);
  if (gc.civicActionLog.length > GOVERNED_LOG_MAX) {
    gc.civicActionLog.length = GOVERNED_LOG_MAX;
  }
}

function recomputeInstitutionPressure(inst) {
  inst.healthPct = clamp(Math.round(inst.healthPct), 12, 100);
  inst.staffingPct = clamp(Math.round(inst.staffingPct), 12, 100);
  inst.pressureState = inst.healthPct >= 72 ? 'steady' : inst.healthPct >= 48 ? 'strained' : 'imperiled';
}

function getOrCreateGeneratedOverride(gc, loc, countyRec) {
  if (gc.generatedOverrides[loc.id]) return gc.generatedOverrides[loc.id];
  const keys = Object.keys(gc.generatedOverrides);
  if (keys.length >= GOVERNED_GENERATED_OVERRIDES_MAX) {
    // Evict oldest untouched entry deterministically
    keys.sort((a, b) => (gc.generatedOverrides[a].lastActionDay || 0) - (gc.generatedOverrides[b].lastActionDay || 0));
    delete gc.generatedOverrides[keys[0]];
  }
  const baseHealth = countyRec?.institutionHealthPct ?? 72;
  const infraBase = countyRec?.infrastructurePct ?? 72;
  const ov = {
    id: loc.id,
    infrastructureBonus: 0,
    institutionBonus: 0,
    reliefCredit: 0,
    auditedDay: 0,
    resolvedCrisisCount: 0,
    clearedCrisisType: null,
    lastActionDay: 0,
    baseHealthSnapshot: baseHealth,
    baseInfraSnapshot: infraBase
  };
  gc.generatedOverrides[loc.id] = ov;
  return ov;
}

/**
 * Pure O(1) resolution of live civic governance dossier for ANY of the ~1,080 navigable locations
 * (120 canonical settlements + ~960 generated strategic holdings).
 */
export function resolveLocationGovernanceProfile(state, graph, locationId) {
  const expanded = graph?.expandedWorld || getDefaultExpandedWorld();
  const resolvedId = resolveLocationId(locationId);
  const canonSet = CANON_SETTLEMENTS.find(s => s.id === locationId || s.id === resolvedId) || null;
  const node = canonSet || graph?.getNode?.(locationId) || expanded.getLocation(locationId) || null;
  if (!node) return null;

  const isCanonical = Boolean(canonSet || node.isCanonical !== false);
  const gc = ensureGovernedContinentState(state, graph);
  const lr = state?.livingRealm || {};
  const we = state?.worldExpansion || {};
  const county = node.countyId
    ? expanded.countyById.get(node.countyId)
    : expanded.resolveCountyForCoord(node.polityId, node.x, node.y);
  const region = node.regionId
    ? expanded.regionById.get(node.regionId)
    : expanded.resolveRegionForCoord(node.polityId, node.x, node.y);
  const countyRec = county ? (gc?.countyLedger?.[county.id] || null) : null;
  const regMarket = region && we.regionalMarketAccess?.[region.id] != null ? Math.round(we.regionalMarketAccess[region.id]) : 72;
  const regStab = region && we.regionalStability?.[region.id] != null ? Math.round(we.regionalStability[region.id]) : 72;

  let authority;
  let institutions;
  let infrastructure;
  let localEconomy;
  let activeCrises;
  let resolvedCrisisCount = 0;

  if (isCanonical && gc?.settlementGovernance?.[node.id]) {
    const rec = gc.settlementGovernance[node.id];
    const govLife = rec.authority.governorId ? lr.characterLives?.[rec.authority.governorId] : null;
    const isGovAway = Boolean(govLife && (govLife.travelStatus === 'traveling' || govLife.locationId !== node.id));
    authority = {
      ...rec.authority,
      governorStatus: isGovAway ? 'deputized' : 'on_station',
      governorCurrentLocationId: govLife?.locationId || node.id
    };
    institutions = rec.institutions.map(i => ({ ...i }));
    infrastructure = { ...rec.infrastructure };
    localEconomy = { ...rec.localEconomy };
    activeCrises = rec.activeCrises.map(c => ({ ...c }));
    resolvedCrisisCount = rec.resolvedCrisisCount || 0;
  } else {
    // Deterministic live synthesis for ~960 generated strategic holdings from County Ledger + Region + Sparse Overrides
    const ov = gc?.generatedOverrides?.[node.id] || null;
    const parentGov = node.parentCanonId ? gc?.settlementGovernance?.[node.parentCanonId] : null;
    const baseHealth = clamp((countyRec?.institutionHealthPct ?? Math.round((regMarket + regStab) * 0.5)) + (ov?.institutionBonus || 0), 22, 98);
    const infraPct = clamp((countyRec?.infrastructurePct ?? Math.round(regMarket * 0.85 + 12)) + (ov?.infrastructureBonus || 0), 20, 99);
    const compliancePct = clamp((countyRec?.civicCompliancePct ?? regStab) + (ov?.auditedDay ? 8 : 0), 24, 99);
    const effPct = clamp((countyRec?.economicOutputPct ?? regMarket) + (ov?.reliefCredit || 0), 20, 100);
    const instTypes = selectInstitutionTypesForSettlement(node).slice(0, 3);

    authority = {
      title: resolveAuthorityTitle(node.polityId, node),
      governorId: parentGov?.authority?.governorId || null,
      governorName: `${node.name} Bailiff` + (county ? ` (${county.name})` : ''),
      governorStatus: 'on_station',
      actingDeputy: 'Shire Bailiff',
      legitimacyPct: regStab,
      compliancePct,
      lastAuditDay: ov?.auditedDay || 0
    };
    institutions = instTypes.map((type, idx) => {
      const def = INSTITUTION_DEFS[type] || INSTITUTION_DEFS.court;
      const h = clamp(baseHealth - idx * 3, 22, 98);
      return {
        type,
        name: def.name,
        role: def.role,
        healthPct: h,
        staffingPct: clamp(h - 2, 20, 98),
        pressureState: h >= 72 ? 'steady' : h >= 48 ? 'strained' : 'imperiled',
        lastAffectedDay: ov?.lastActionDay || 1,
        lastActorId: null
      };
    });
    infrastructure = {
      roadRepairPct: infraPct,
      granaryConditionPct: clamp(baseHealth + 2, 24, 98),
      wallConditionPct: clamp(50 + (node.fortLevel || 1) * 8 + Math.round((ov?.infrastructureBonus || 0) * 0.5), 40, 96),
      crossingConditionPct: infraPct
    };
    localEconomy = {
      specialty: deriveSpecializationCommodity(node),
      outputEfficiencyPct: effPct,
      taxCompliancePct: compliancePct,
      localPriceIndexPct: clamp(100 + Math.max(0, 75 - regMarket), 88, 165),
      lastAidDay: ov?.lastActionDay || 0
    };
    activeCrises = [];
    const inheritedCrisis = countyRec?.activeCrisisType || null;
    if (inheritedCrisis && ov?.clearedCrisisType !== inheritedCrisis && LOCAL_CRISIS_CATALOG[inheritedCrisis]) {
      const tmpl = LOCAL_CRISIS_CATALOG[inheritedCrisis];
      activeCrises.push({
        id: `crisis_${node.id}_${inheritedCrisis}`,
        type: inheritedCrisis,
        title: tmpl.title,
        severity: clamp(Math.round(88 - infraPct * 0.5), 25, 85),
        startedDay: countyRec?.lastUpdatedDay || 1,
        daysActive: Math.max(1, ((state?.meta?.totalDaysElapsed || 0) + 1) - (countyRec?.lastUpdatedDay || 1)),
        source: `County-wide strain in ${county?.name || region?.name || node.polityId}`,
        affectedInstitution: tmpl.affectedInstitution,
        status: 'active'
      });
    }
    resolvedCrisisCount = ov?.resolvedCrisisCount || 0;
  }

  const avgInstitutionHealthPct = institutions.length
    ? Math.round(institutions.reduce((s, i) => s + i.healthPct, 0) / institutions.length)
    : 70;
  const avgInfrastructurePct = Math.round(
    (infrastructure.roadRepairPct + infrastructure.granaryConditionPct + infrastructure.wallConditionPct + infrastructure.crossingConditionPct) / 4
  );

  const terr = selectTerritorialStatus(state, node.id, graph);
  const liveOwnerId = terr?.legalOwnerId || node.polityId;
  const liveControllerId = terr?.controllerId || liveOwnerId;
  const isOccupied = Boolean(terr?.isOccupied);

  if (authority && liveOwnerId !== node.polityId) {
    authority = {
      ...authority,
      title: resolveAuthorityTitle(liveOwnerId, node)
    };
  }
  if (authority && isOccupied) {
    authority = {
      ...authority,
      title: `Military Administration (${terr.controllerName} Occupation)`
    };
  }

  const playerNodeId = state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const permits = state?.politics?.domainPermits || [];
  const pacts = lr.diplomaticPacts || [];
  const hasTreatyWithPolity = pacts.some(p =>
    p.status === 'active' &&
    (p.type === 'trade_treaty' || p.type === 'non_aggression' || p.type === 'convoy_charter') &&
    Array.isArray(p.parties) && p.parties.includes('garamov_domain') && p.parties.includes(liveControllerId)
  );
  const isHostileSiege = Boolean(state?.logistics?.activeSieges?.[node.id] && liveControllerId !== 'garamov_domain');
  const isDomain = liveOwnerId === 'garamov_domain' && !isOccupied;
  const isDomainOccupier = isOccupied && liveControllerId === 'garamov_domain';
  const isOccupiedByEnemy = liveOwnerId === 'garamov_domain' && isOccupied;
  const isStationedHere = playerNodeId === node.id;
  const inJurisdiction = !isOccupiedByEnemy && (isDomain || isDomainOccupier || isStationedHere || hasTreatyWithPolity || permits.includes(liveControllerId));
  const isCondemned = node.id === 'widows_notch';

  // Compute interactive governance actions with exact costs & legality gating
  const treasurySM = Number(state?.economy?.treasurySM ?? 0);
  const grainStoresT = Number(state?.economy?.grainStoresT ?? 0);
  const ironStockT = Number(state?.logistics?.equipment?.ironRepairStockT ?? 0);
  const recentCivicActions = (gc?.civicActionLog || [])
    .filter(l => l.locationId === node.id || (county && l.countyId === county.id))
    .slice(0, 6);

  const actions = Object.values(GOVERNANCE_ACTION_CATALOG).map(act => {
    let available = true;
    let blockedReason = '';

    if (isCondemned && (act.id === 'charter_institution' || act.id === 'grant_civic_relief')) {
      available = false;
      blockedReason = 'Widow’s Notch is permanently sealed and condemned under the Garamov Compact.';
    } else if (isOccupiedByEnemy) {
      available = false;
      blockedReason = `${node.name} is temporarily occupied by ${terr.controllerName}; liberate or conclude peace to restore civil administration.`;
    } else if (isDomainOccupier && act.id === 'charter_institution') {
      available = false;
      blockedReason = 'Law of Occupation: permanent civic institution charters require ratified legal ownership by peace treaty.';
    } else if (isHostileSiege) {
      available = false;
      blockedReason = 'Hostile settlement is currently under active overland siege.';
    } else if (!inJurisdiction) {
      available = false;
      blockedReason = `No Domain charter or active diplomatic treaty at ${node.name}; march here or ratify a pact first.`;
    } else if (act.id === 'resolve_local_crisis' && activeCrises.length === 0) {
      available = false;
      blockedReason = 'No active civic crisis requires adjudication here today.';
    } else if (treasurySM < act.costSM) {
      available = false;
      blockedReason = `Insufficient treasury (${act.costSM} SM required).`;
    } else if (act.grainCostT > 0 && grainStoresT < act.grainCostT + 150) {
      available = false;
      blockedReason = `Winter reserve floor protected (${act.grainCostT + 150} t minimum needed).`;
    } else if (act.ironCostT > 0 && ironStockT < act.ironCostT) {
      available = false;
      blockedReason = `Requires ${act.ironCostT} t iron stock (${ironStockT.toFixed(1)} t held).`;
    }

    return {
      id: act.id,
      label: act.label,
      costSM: act.costSM,
      grainCostT: act.grainCostT,
      ironCostT: act.ironCostT,
      summary: act.summary,
      available,
      blockedReason
    };
  });

  return {
    locationId: node.id,
    locationName: node.name,
    isCanonical,
    polityId: liveOwnerId,
    controllerPolityId: liveControllerId,
    isOccupied,
    isDomainOccupier,
    regionId: region?.id || null,
    regionName: region?.name || node.region || liveOwnerId,
    countyId: county?.id || null,
    countyName: county?.name || '',
    jurisdictionType: isOccupied ? 'Temporary Military Occupation' : resolveJurisdictionType(liveOwnerId, node),
    isStationedHere,
    inJurisdiction,
    authority,
    institutions,
    infrastructure,
    localEconomy,
    activeCrises,
    resolvedCrisisCount,
    avgInstitutionHealthPct,
    avgInfrastructurePct,
    recentCivicActions,
    actions
  };
}

/**
 * Deterministic Daily Pass for the Governed Living Continent.
 * Couples all 120 canonical settlements and 420 counties to live weather,
 * trade corridor flow, corridor damage, active sieges, scarcity & unrest.
 */
export function tickGovernedContinentDaily(state, graph = null, _rng = null) {
  const gc = ensureGovernedContinentState(state, graph);
  if (!gc) return null;
  const lr = state.livingRealm;
  const expanded = graph?.expandedWorld || getDefaultExpandedWorld();
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const isWinter = Boolean(state.weather?.isWinter);
  const isDeepWinter = state.weather?.season === 'Deep Winter';
  const activeSieges = state.logistics?.activeSieges || {};
  const corridorDamage = lr.corridorDamage || {};
  const we = state.worldExpansion || {};

  let totalCrises = 0;
  let strainedInst = 0;
  let infraSum = 0;
  let instSum = 0;
  let domainEffSum = 0;
  let domainCount = 0;

  // 1. Update all 120 canonical settlement governance states
  for (const s of CANON_SETTLEMENTS) {
    const rec = gc.settlementGovernance[s.id];
    if (!rec) continue;
    const st = lr.settlementStates?.[s.id];
    const unrest = Number(st?.unrest ?? 10);
    const scarcity = Number(st?.scarcityLevel ?? 10);
    const tradeInt = Number(st?.tradeIntegrity ?? 90);
    const readiness = Number(st?.garrisonReadiness ?? 80);
    const dmg = corridorDamage[s.id];
    const underSiege = Boolean(activeSieges[s.id] && activeSieges[s.id].active !== false);

    // Sync governor travel/station status with Living World II CharacterLives
    const govId = rec.authority.governorId;
    if (govId && lr.characterLives?.[govId]) {
      const life = lr.characterLives[govId];
      rec.authority.governorStatus = (life.travelStatus === 'traveling' || life.locationId !== s.id)
        ? 'deputized'
        : 'on_station';
    }

    // Infrastructure passive wear vs maintenance recovery
    const winterWear = isDeepWinter ? 0.8 : isWinter ? 0.35 : 0;
    const roadTargetDelta = dmg && dmg.severity > 0
      ? -Math.max(1, Math.round(dmg.severity * 0.08))
      : (underSiege ? -2.2 : tradeInt >= 82 && !isDeepWinter ? 0.45 : -winterWear);
    rec.infrastructure.roadRepairPct = clamp(round1(rec.infrastructure.roadRepairPct + roadTargetDelta), 18, 99);
    rec.infrastructure.crossingConditionPct = clamp(
      round1(rec.infrastructure.crossingConditionPct + (dmg ? -1.4 : isDeepWinter ? -0.5 : 0.35)),
      18,
      99
    );
    rec.infrastructure.granaryConditionPct = clamp(
      round1(rec.infrastructure.granaryConditionPct + (scarcity >= 50 ? -0.6 : 0.2)),
      22,
      99
    );
    rec.infrastructure.wallConditionPct = clamp(
      round1(rec.infrastructure.wallConditionPct + (underSiege ? -2.4 : 0.15)),
      15,
      98
    );

    // Institution health & staffing coupling
    let instLocalSum = 0;
    for (const inst of rec.institutions) {
      let target = 76;
      if (inst.type === 'granary') {
        target = clamp(94 - scarcity * 0.85, 22, 98);
      } else if (inst.type === 'court') {
        target = clamp(88 - unrest * 0.75 + (rec.authority.governorStatus === 'on_station' ? 4 : -3), 24, 98);
      } else if (inst.type === 'watchworks') {
        target = clamp(readiness - (underSiege ? 16 : 0), 20, 98);
      } else if (inst.type === 'guild' || inst.type === 'harbor') {
        target = clamp(Math.round(tradeInt * 0.85 + 12 - unrest * 0.25), 22, 98);
      } else if (inst.type === 'roads') {
        target = clamp(Math.round(rec.infrastructure.roadRepairPct), 20, 98);
      } else if (inst.type === 'infirmary') {
        target = clamp(Math.round(86 - scarcity * 0.4 - (isDeepWinter ? 14 : isWinter ? 6 : 0) - (underSiege ? 16 : 0)), 22, 98);
      }
      inst.healthPct = Math.round(inst.healthPct * 0.82 + target * 0.18);
      inst.staffingPct = Math.round(inst.staffingPct * 0.84 + (inst.healthPct - (unrest >= 55 ? 6 : 0)) * 0.16);
      recomputeInstitutionPressure(inst);
      if (st?.institutions && st.institutions[inst.type]) {
        st.institutions[inst.type] = {
          ...st.institutions[inst.type],
          name: inst.name,
          healthPct: inst.healthPct,
          staffingPct: inst.staffingPct,
          pressureState: inst.pressureState
        };
      }
      instLocalSum += inst.healthPct;
      if (inst.pressureState !== 'steady') strainedInst++;
    }

    // Settlement-local and continent-level ledgers can represent the same institutions.
    // Synchronize their values explicitly so the relationship survives JSON save/reload,
    // which intentionally does not preserve shared object identity.
    if (st?.institutions && typeof st.institutions === 'object' && !Array.isArray(st.institutions)) {
      for (const inst of rec.institutions) st.institutions[inst.type] = { ...inst };
    }

    const avgInst = rec.institutions.length ? instLocalSum / rec.institutions.length : 74;
    const avgInfra = (rec.infrastructure.roadRepairPct + rec.infrastructure.granaryConditionPct + rec.infrastructure.wallConditionPct + rec.infrastructure.crossingConditionPct) / 4;
    infraSum += avgInfra;
    instSum += avgInst;

    // Local economy & tax compliance
    const crisisDrag = rec.activeCrises.length * 7;
    rec.localEconomy.outputEfficiencyPct = clamp(
      Math.round((avgInst * 0.5 + avgInfra * 0.3 + tradeInt * 0.2) - crisisDrag - (underSiege ? 28 : 0)),
      15,
      100
    );
    rec.localEconomy.taxCompliancePct = clamp(
      Math.round(rec.authority.compliancePct * 0.65 + (100 - unrest) * 0.35 - crisisDrag * 0.6),
      20,
      99
    );
    rec.localEconomy.localPriceIndexPct = clamp(
      Math.round(96 + scarcity * 0.55 + Math.max(0, 85 - tradeInt) * 0.45 + rec.activeCrises.length * 6),
      85,
      180
    );

    const liveOwnerId = st?.ownerPolityId || s.polityId;
    const liveCtrlId = st?.occupation?.occupierPolityId || st?.controllerPolityId || liveOwnerId;
    if (liveOwnerId === 'garamov_domain' && liveCtrlId === 'garamov_domain') {
      domainEffSum += rec.localEconomy.outputEfficiencyPct;
      domainCount++;
    }

    // Crisis lifecycle: advance existing crises, auto-retire cured crises, or emerge at most 2 bounded crises per settlement
    const nextCrises = [];
    for (const c of rec.activeCrises) {
      let resolved = false;
      if (c.type === 'grain_shortage' && scarcity <= 16) resolved = true;
      else if (c.type === 'bridge_work_strain' && rec.infrastructure.roadRepairPct >= 78 && !dmg) resolved = true;
      else if (c.type === 'unrest_petition' && unrest <= 18) resolved = true;
      else if (c.type === 'bandit_toll_squeeze' && tradeInt >= 86) resolved = true;
      else if (c.type === 'winter_exposure_strain' && !isWinter && scarcity <= 22) resolved = true;
      else if (c.type === 'garrison_understrength' && readiness >= 80) resolved = true;

      if (!resolved) {
        c.daysActive = (c.daysActive || 1) + 1;
        c.severity = clamp(Math.round(c.severity + (underSiege ? 2 : 0.4)), 20, 96);
        nextCrises.push(c);
      } else {
        rec.resolvedCrisisCount = (rec.resolvedCrisisCount || 0) + 1;
      }
    }

    if (nextCrises.length < 2 && s.id !== 'widows_notch') {
      const hasType = (t) => nextCrises.some(x => x.type === t);
      let spawnType = null;
      let spawnSource = '';
      if (scarcity >= 38 && !hasType('grain_shortage')) {
        spawnType = 'grain_shortage';
        spawnSource = `Local scarcity climbed to ${Math.round(scarcity)}%`;
      } else if ((rec.infrastructure.roadRepairPct <= 54 || (dmg && dmg.severity >= 32)) && !hasType('bridge_work_strain')) {
        spawnType = 'bridge_work_strain';
        spawnSource = dmg ? (dmg.reason || 'Corridor structural damage') : 'Seasonal timber & road wear';
      } else if (unrest >= 44 && !hasType('unrest_petition')) {
        spawnType = 'unrest_petition';
        spawnSource = `Unrest reached ${Math.round(unrest)}% across local strata`;
      } else if (tradeInt <= 58 && !hasType('bandit_toll_squeeze')) {
        spawnType = 'bandit_toll_squeeze';
        spawnSource = `Trade integrity degraded to ${Math.round(tradeInt)}%`;
      } else if (isDeepWinter && scarcity >= 28 && !hasType('winter_exposure_strain')) {
        spawnType = 'winter_exposure_strain';
        spawnSource = 'Deep Winter frost and tight fuel reserves';
      } else if (readiness <= 58 && !hasType('garrison_understrength')) {
        spawnType = 'garrison_understrength';
        spawnSource = `Watch readiness dropped to ${Math.round(readiness)}%`;
      }

      if (spawnType && LOCAL_CRISIS_CATALOG[spawnType]) {
        const tmpl = LOCAL_CRISIS_CATALOG[spawnType];
        nextCrises.push({
          id: `crisis_${s.id}_${spawnType}_d${currentDay}`,
          type: spawnType,
          title: tmpl.title,
          severity: clamp(Math.round(Math.max(scarcity, unrest, 100 - tradeInt, 38)), 30, 88),
          startedDay: currentDay,
          daysActive: 1,
          source: spawnSource,
          affectedInstitution: tmpl.affectedInstitution,
          status: 'active'
        });
      }
    }
    rec.activeCrises = nextCrises;
    totalCrises += nextCrises.length;

    // Downstream consequence: unresolved crises gently erode settlement stability & trade integrity
    if (st && nextCrises.length > 0 && currentDay % 3 === 0) {
      for (const c of nextCrises) {
        if (c.type === 'grain_shortage' || c.type === 'unrest_petition') {
          st.unrest = clamp(Math.round(st.unrest + 1), 0, 100);
        }
        if (c.type === 'bridge_work_strain' || c.type === 'bandit_toll_squeeze') {
          st.tradeIntegrity = clamp(Math.round(st.tradeIntegrity - 2), 15, 100);
        }
      }
    }
  }

  // 2. Sync all 420 Counties deterministically with region health + county seat governance
  for (const cnt of expanded.counties) {
    const cRec = gc.countyLedger[cnt.id];
    if (!cRec) continue;
    const seatGov = cnt.seatId ? gc.settlementGovernance[cnt.seatId] : null;
    const regMarket = we.regionalMarketAccess?.[cnt.regionId] ?? 74;
    const regStab = we.regionalStability?.[cnt.regionId] ?? 74;

    if (seatGov) {
      const seatInfra = Math.round(
        (seatGov.infrastructure.roadRepairPct + seatGov.infrastructure.granaryConditionPct + seatGov.infrastructure.crossingConditionPct) / 3
      );
      const seatInst = Math.round(
        seatGov.institutions.reduce((a, b) => a + b.healthPct, 0) / Math.max(1, seatGov.institutions.length)
      );
      cRec.infrastructurePct = clamp(Math.round(seatInfra * 0.65 + regMarket * 0.35), 18, 99);
      cRec.institutionHealthPct = clamp(Math.round(seatInst * 0.65 + regStab * 0.35), 20, 99);
      cRec.economicOutputPct = clamp(Math.round(seatGov.localEconomy.outputEfficiencyPct * 0.6 + regMarket * 0.4), 18, 100);
      cRec.civicCompliancePct = clamp(Math.round(seatGov.localEconomy.taxCompliancePct * 0.6 + regStab * 0.4), 20, 99);
      cRec.activeCrisisType = seatGov.activeCrises?.[0]?.type || null;
    } else {
      const winterPenalty = isDeepWinter ? 6 : isWinter ? 2 : 0;
      cRec.infrastructurePct = clamp(Math.round(cRec.infrastructurePct * 0.8 + (regMarket - winterPenalty) * 0.2), 20, 98);
      cRec.institutionHealthPct = clamp(Math.round(cRec.institutionHealthPct * 0.8 + regStab * 0.2), 22, 98);
      cRec.economicOutputPct = clamp(Math.round(regMarket * 0.62 + regStab * 0.38 - winterPenalty), 20, 100);
      cRec.civicCompliancePct = clamp(Math.round(regStab * 0.75 + regMarket * 0.25), 22, 99);
      cRec.activeCrisisType = regMarket < 48
        ? 'bridge_work_strain'
        : regStab < 44
          ? 'unrest_petition'
          : null;
    }
    cRec.lastUpdatedDay = currentDay;
  }

  // Feed gentle governed economic output modifier into Garamov Domain economy without distorting Day 1 canon
  if (state.economy && domainCount > 0) {
    const avgDomainEff = Math.round(domainEffSum / domainCount);
    state.economy.governedEfficiencyPct = avgDomainEff;
  }

  const count = Math.max(1, CANON_SETTLEMENTS.length);
  gc.lastDailySummary = {
    day: currentDay,
    activeCrisisCount: totalCrises,
    strainedInstitutionsCount: strainedInst,
    avgInfrastructurePct: Math.round(infraSum / count),
    avgInstitutionHealthPct: Math.round(instSum / count),
    npcInfluencesApplied: gc.lastDailySummary?.npcInfluencesApplied || 0
  };
  return gc.lastDailySummary;
}

/**
 * Autonomous NPC Institutional Influence (called from runAutonomousNpcDecisionPass).
 * Lets strategic actors stabilize, repair, audit, or exploit real settlements & counties.
 */
export function applyNpcCivicDecision(state, graph, agent, actionType) {
  const gc = ensureGovernedContinentState(state, graph);
  if (!gc || !agent) return null;
  const lr = state.livingRealm;
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const life = lr.characterLives?.[agent.id];
  const locId = life?.locationId || agent.locationId || 'blackthorne_keep';
  const node = graph?.getNode?.(locId) || CANON_SETTLEMENTS.find(s => s.id === locId);
  if (!node || locId === 'widows_notch') return null;

  // Prefer canonical seat at or governing agent's current location
  const targetCanonId = gc.settlementGovernance[locId]
    ? locId
    : (node.parentCanonId && gc.settlementGovernance[node.parentCanonId] ? node.parentCanonId : null);
  const rec = targetCanonId ? gc.settlementGovernance[targetCanonId] : null;
  if (!rec) return null;

  const st = lr.settlementStates?.[targetCanonId];
  const charMeta = CANON_CHARACTERS.find(c => c.id === agent.id) || ALL_COGNITIVE_NPCS.find(c => c.id === agent.id);
  const agentName = charMeta?.name || agent.id;
  let summary = '';
  let label = '';

  if (actionType === 'CIVIC_RELIEF_GRANT') {
    label = 'Granted Civic Relief';
    if (st) {
      st.scarcityLevel = clamp(Math.round(st.scarcityLevel - 10), 0, 100);
      st.unrest = clamp(Math.round(st.unrest - 7), 0, 100);
      st.foodBalanceT = Math.min(1600, (st.foodBalanceT || 120) + 28);
    }
    const granary = rec.institutions.find(i => i.type === 'granary') || rec.institutions[0];
    if (granary) {
      granary.healthPct = clamp(granary.healthPct + 9, 15, 100);
      granary.staffingPct = clamp(granary.staffingPct + 7, 15, 100);
      granary.lastAffectedDay = currentDay;
      granary.lastActorId = agent.id;
      recomputeInstitutionPressure(granary);
    }
    rec.authority.legitimacyPct = clamp(rec.authority.legitimacyPct + 3, 15, 100);
    rec.activeCrises = rec.activeCrises.filter(c => {
      if (c.type === 'grain_shortage' || c.type === 'winter_exposure_strain') {
        c.severity -= 30;
        if (c.severity <= 18) {
          rec.resolvedCrisisCount = (rec.resolvedCrisisCount || 0) + 1;
          return false;
        }
      }
      return true;
    });
    summary = `${agentName} opened civic provisions and granary stores in ${node.name}, easing scarcity and restoring ${granary?.name || 'local stores'}.`;
  } else if (actionType === 'REPAIR_LOCAL_WORKS') {
    label = 'Repaired Bridges & Approaches';
    rec.infrastructure.roadRepairPct = clamp(round1(rec.infrastructure.roadRepairPct + 12), 18, 99);
    rec.infrastructure.crossingConditionPct = clamp(round1(rec.infrastructure.crossingConditionPct + 12), 18, 99);
    if (lr.corridorDamage?.[targetCanonId]) {
      lr.corridorDamage[targetCanonId].severity = Math.max(0, lr.corridorDamage[targetCanonId].severity - 22);
      if (lr.corridorDamage[targetCanonId].severity <= 0) delete lr.corridorDamage[targetCanonId];
    }
    const roads = rec.institutions.find(i => i.type === 'roads') || rec.institutions[0];
    if (roads) {
      roads.healthPct = clamp(roads.healthPct + 10, 15, 100);
      roads.lastAffectedDay = currentDay;
      roads.lastActorId = agent.id;
      recomputeInstitutionPressure(roads);
    }
    rec.activeCrises = rec.activeCrises.filter(c => {
      if (c.type === 'bridge_work_strain') {
        c.severity -= 32;
        if (c.severity <= 18) {
          rec.resolvedCrisisCount = (rec.resolvedCrisisCount || 0) + 1;
          return false;
        }
      }
      return true;
    });
    summary = `${agentName} funded road and crossing repairs at ${node.name}, raising infrastructure integrity to ${Math.round(rec.infrastructure.roadRepairPct)}%.`;
  } else if (actionType === 'AUDIT_LOCAL_GUILD') {
    label = 'Audited Civic Weighhouse';
    rec.authority.compliancePct = clamp(rec.authority.compliancePct + 7, 15, 100);
    rec.authority.lastAuditDay = currentDay;
    const courtOrGuild = rec.institutions.find(i => i.type === 'guild' || i.type === 'court') || rec.institutions[0];
    if (courtOrGuild) {
      courtOrGuild.healthPct = clamp(courtOrGuild.healthPct + 8, 15, 100);
      courtOrGuild.lastAffectedDay = currentDay;
      courtOrGuild.lastActorId = agent.id;
      recomputeInstitutionPressure(courtOrGuild);
    }
    if (st) {
      st.tradeIntegrity = clamp(Math.round(st.tradeIntegrity + 6), 15, 100);
    }
    rec.activeCrises = rec.activeCrises.filter(c => {
      if (c.type === 'bandit_toll_squeeze' || c.type === 'unrest_petition') {
        c.severity -= 26;
        if (c.severity <= 18) {
          rec.resolvedCrisisCount = (rec.resolvedCrisisCount || 0) + 1;
          return false;
        }
      }
      return true;
    });
    summary = `${agentName} audited weighhouse tallies and toll receipts in ${node.name}, curbing irregular charges.`;
  } else if (actionType === 'EXPLOIT_LOCAL_TOLLS') {
    label = 'Imposed Irregular Surcharge';
    rec.authority.compliancePct = clamp(rec.authority.compliancePct - 6, 15, 100);
    const guild = rec.institutions.find(i => i.type === 'guild' || i.type === 'court') || rec.institutions[0];
    if (guild) {
      guild.healthPct = clamp(guild.healthPct - 8, 15, 100);
      guild.lastAffectedDay = currentDay;
      guild.lastActorId = agent.id;
      recomputeInstitutionPressure(guild);
    }
    if (st) {
      st.unrest = clamp(Math.round(st.unrest + 6), 0, 100);
      st.tradeIntegrity = clamp(Math.round(st.tradeIntegrity - 7), 15, 100);
    }
    if (rec.activeCrises.length < 2 && !rec.activeCrises.some(c => c.type === 'bandit_toll_squeeze')) {
      rec.activeCrises.push({
        id: `crisis_${targetCanonId}_tolls_d${currentDay}`,
        type: 'bandit_toll_squeeze',
        title: LOCAL_CRISIS_CATALOG.bandit_toll_squeeze.title,
        severity: 46,
        startedDay: currentDay,
        daysActive: 1,
        source: `${agentName} exacted irregular road surcharges`,
        affectedInstitution: 'guild',
        status: 'active'
      });
    }
    summary = `${agentName} imposed heavy informal transit surcharges near ${node.name}, straining merchant guilds and stirring unrest.`;
  } else {
    return null;
  }

  rec.lastNpcInfluenceDay = currentDay;
  gc.lastDailySummary.npcInfluencesApplied = (gc.lastDailySummary.npcInfluencesApplied || 0) + 1;
  appendCivicLog(gc, {
    id: `civic_npc_d${currentDay}_${agent.id}_${targetCanonId}`,
    day: currentDay,
    actorId: agent.id,
    actorName: agentName,
    isPlayer: false,
    actionType,
    label,
    locationId: targetCanonId,
    locationName: node.name,
    countyId: rec.countyId || null,
    polityId: rec.polityId,
    summary
  });

  return { targetCanonId, locationName: node.name, actionType, label, summary };
}

/**
 * Execute Eldar's Sovereign or Field Governance Action on any accessible location (~1,080 holdings).
 */
export function executePlayerGovernanceAction(state, graph, cmd = {}) {
  const gc = ensureGovernedContinentState(state, graph);
  if (!gc) return { ok: false, message: 'Governed continent layer is not initialized.' };

  const rawLocId = cmd.locationId || state.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const locId = resolveLocationId(rawLocId);
  const expanded = graph?.expandedWorld || getDefaultExpandedWorld();
  const node = graph?.getNode?.(locId) || expanded.getLocation(locId) || graph?.getNode?.(rawLocId);
  if (!node) {
    return { ok: false, message: `Unknown location "${rawLocId}".` };
  }

  const actionId = String(cmd.actionId || 'inspect_audit').trim();
  const spec = GOVERNANCE_ACTION_CATALOG[actionId];
  if (!spec) {
    return { ok: false, message: `Unknown civic action "${actionId}".` };
  }

  const profile = resolveLocationGovernanceProfile(state, graph, node.id);
  if (!profile) {
    return { ok: false, message: `Could not resolve civic profile for ${node.name}.` };
  }
  const actionRule = profile.actions.find(a => a.id === actionId);
  if (actionRule && !actionRule.available) {
    return { ok: false, message: actionRule.blockedReason || `Action "${spec.label}" is not permitted at ${node.name}.` };
  }

  const eco = state.economy;
  const logi = state.logistics;
  if ((eco.treasurySM || 0) < spec.costSM) {
    return { ok: false, message: `Insufficient treasury (${spec.costSM} SM required).` };
  }
  if (spec.grainCostT > 0 && (eco.grainStoresT || 0) < spec.grainCostT + 150) {
    return { ok: false, message: `Cannot draw ${spec.grainCostT} t grain below the 150 t winter emergency reserve.` };
  }
  if (spec.ironCostT > 0 && (logi?.equipment?.ironRepairStockT ?? 0) < spec.ironCostT) {
    return { ok: false, message: `Requires ${spec.ironCostT} t iron repair stock.` };
  }

  // Deduct real campaign costs
  eco.treasurySM = Math.round((eco.treasurySM - spec.costSM) * 100) / 100;
  if (spec.grainCostT > 0) {
    eco.grainStoresT = Math.max(0, Math.round((eco.grainStoresT - spec.grainCostT) * 10) / 10);
  }
  if (spec.ironCostT > 0 && logi?.equipment) {
    logi.equipment.ironRepairStockT = Math.max(0, round1(logi.equipment.ironRepairStockT - spec.ironCostT));
  }

  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const isCanonical = Boolean(gc.settlementGovernance[node.id]);
  const st = state.livingRealm?.settlementStates?.[node.id] || null;
  const county = profile.countyId ? gc.countyLedger[profile.countyId] : null;
  let resultDetail = '';

  if (isCanonical) {
    const rec = gc.settlementGovernance[node.id];
    rec.lastPlayerActionDay = currentDay;
    if (actionId === 'inspect_audit') {
      rec.authority.compliancePct = clamp(rec.authority.compliancePct + 8, 15, 100);
      rec.authority.legitimacyPct = clamp(rec.authority.legitimacyPct + 4, 15, 100);
      rec.authority.lastAuditDay = currentDay;
      for (const inst of rec.institutions) {
        inst.healthPct = clamp(inst.healthPct + 5, 15, 100);
        inst.lastAffectedDay = currentDay;
        inst.lastActorId = 'eldar_garamov';
        recomputeInstitutionPressure(inst);
      }
      if (st) st.tradeIntegrity = clamp(Math.round(st.tradeIntegrity + 6), 15, 100);
      resultDetail = `Chancery audit in ${node.name} raised civic compliance to ${rec.authority.compliancePct}% and verified storehouses.`;
    } else if (actionId === 'repair_infrastructure') {
      rec.infrastructure.roadRepairPct = clamp(round1(rec.infrastructure.roadRepairPct + 16), 18, 99);
      rec.infrastructure.crossingConditionPct = clamp(round1(rec.infrastructure.crossingConditionPct + 16), 18, 99);
      rec.infrastructure.wallConditionPct = clamp(round1(rec.infrastructure.wallConditionPct + 8), 18, 98);
      if (state.livingRealm?.corridorDamage?.[node.id]) {
        state.livingRealm.corridorDamage[node.id].severity = Math.max(0, state.livingRealm.corridorDamage[node.id].severity - 35);
        if (state.livingRealm.corridorDamage[node.id].severity <= 0) delete state.livingRealm.corridorDamage[node.id];
      }
      const roadInst = rec.institutions.find(i => i.type === 'roads' || i.type === 'harbor') || rec.institutions[0];
      if (roadInst) {
        roadInst.healthPct = clamp(roadInst.healthPct + 12, 15, 100);
        recomputeInstitutionPressure(roadInst);
      }
      rec.activeCrises = rec.activeCrises.filter(c => {
        if (c.type === 'bridge_work_strain') {
          rec.resolvedCrisisCount = (rec.resolvedCrisisCount || 0) + 1;
          return false;
        }
        return true;
      });
      resultDetail = `Royal engineers reinforced roads & crossings at ${node.name} (road condition ${Math.round(rec.infrastructure.roadRepairPct)}%).`;
    } else if (actionId === 'grant_civic_relief') {
      if (st) {
        st.scarcityLevel = clamp(Math.round(st.scarcityLevel - 16), 0, 100);
        st.unrest = clamp(Math.round(st.unrest - 12), 0, 100);
        st.foodBalanceT = Math.min(1600, (st.foodBalanceT || 120) + 45);
      }
      rec.infrastructure.granaryConditionPct = clamp(round1(rec.infrastructure.granaryConditionPct + 6), 20, 99);
      const granInst = rec.institutions.find(i => i.type === 'granary' || i.type === 'infirmary') || rec.institutions[0];
      if (granInst) {
        granInst.healthPct = clamp(granInst.healthPct + 10, 15, 100);
        recomputeInstitutionPressure(granInst);
      }
      rec.localEconomy.lastAidDay = currentDay;
      rec.activeCrises = rec.activeCrises.filter(c => {
        if (c.type === 'grain_shortage' || c.type === 'winter_exposure_strain') {
          rec.resolvedCrisisCount = (rec.resolvedCrisisCount || 0) + 1;
          return false;
        }
        return true;
      });
      if (state.morality) state.morality.mercy = clamp((state.morality.mercy || 70) + 2, -100, 100);
      resultDetail = `Delivered ${spec.grainCostT} t audited relief provisions to ${node.name}, cutting scarcity and winter strain.`;
    } else if (actionId === 'charter_institution') {
      const sorted = [...rec.institutions].sort((a, b) => a.healthPct - b.healthPct);
      const targetInst = sorted[0];
      if (targetInst) {
        targetInst.healthPct = clamp(targetInst.healthPct + 16, 15, 100);
        targetInst.staffingPct = clamp(targetInst.staffingPct + 16, 15, 100);
        targetInst.lastAffectedDay = currentDay;
        targetInst.lastActorId = 'eldar_garamov';
        recomputeInstitutionPressure(targetInst);
        resultDetail = `Endowed ${targetInst.name} in ${node.name}, lifting operational health to ${targetInst.healthPct}%.`;
      }
    } else if (actionId === 'resolve_local_crisis') {
      const targetCrisis = rec.activeCrises[0];
      if (!targetCrisis) {
        return { ok: false, message: `No active crisis remains at ${node.name}.` };
      }
      rec.activeCrises = rec.activeCrises.slice(1);
      rec.resolvedCrisisCount = (rec.resolvedCrisisCount || 0) + 1;
      rec.authority.legitimacyPct = clamp(rec.authority.legitimacyPct + 6, 15, 100);
      if (st) {
        st.unrest = clamp(Math.round(st.unrest - 10), 0, 100);
        st.scarcityLevel = clamp(Math.round(st.scarcityLevel - 8), 0, 100);
        st.tradeIntegrity = clamp(Math.round(st.tradeIntegrity + 8), 15, 100);
      }
      if (state.morality) state.morality.legality = clamp((state.morality.legality || 80) + 2, -100, 100);
      resultDetail = `Adjudicated "${targetCrisis.title}" at ${node.name} under lawful record, stabilizing local governance.`;
    }
  } else {
    // Generated strategic holding (~960 sites) via bounded generatedOverrides + county propagation
    const ov = getOrCreateGeneratedOverride(gc, node, county);
    ov.lastActionDay = currentDay;
    if (actionId === 'inspect_audit') {
      ov.auditedDay = currentDay;
      ov.institutionBonus = clamp((ov.institutionBonus || 0) + 6, 0, 28);
      if (county) county.civicCompliancePct = clamp(county.civicCompliancePct + 4, 20, 99);
      resultDetail = `Audited shire tallies at ${node.name} (${profile.countyName}), raising county compliance.`;
    } else if (actionId === 'repair_infrastructure') {
      ov.infrastructureBonus = clamp((ov.infrastructureBonus || 0) + 14, 0, 32);
      if (county) county.infrastructurePct = clamp(county.infrastructurePct + 6, 20, 99);
      resultDetail = `Repaired local bridge & trackworks at ${node.name}, strengthening ${profile.countyName} links.`;
    } else if (actionId === 'grant_civic_relief') {
      ov.reliefCredit = clamp((ov.reliefCredit || 0) + 12, 0, 30);
      if (county) county.economicOutputPct = clamp(county.economicOutputPct + 5, 20, 100);
      if (state.morality) state.morality.mercy = clamp((state.morality.mercy || 70) + 2, -100, 100);
      resultDetail = `Issued ${spec.grainCostT} t sovereign grain relief at ${node.name}, steadying ${profile.countyName}.`;
    } else if (actionId === 'charter_institution') {
      ov.institutionBonus = clamp((ov.institutionBonus || 0) + 14, 0, 28);
      if (county) county.institutionHealthPct = clamp(county.institutionHealthPct + 5, 20, 99);
      resultDetail = `Chartered & staffed local works at ${node.name}, boosting regional readiness.`;
    } else if (actionId === 'resolve_local_crisis') {
      const active = profile.activeCrises[0];
      if (!active) return { ok: false, message: `No active crisis remains at ${node.name}.` };
      ov.clearedCrisisType = active.type;
      ov.resolvedCrisisCount = (ov.resolvedCrisisCount || 0) + 1;
      if (county && county.activeCrisisType === active.type) county.activeCrisisType = null;
      resultDetail = `Adjudicated county strain ("${active.title}") at ${node.name}.`;
    }
  }

  // Update regional stability slightly for verified positive governance inside that region
  if (profile.regionId && state.worldExpansion?.regionalStability?.[profile.regionId] != null) {
    state.worldExpansion.regionalStability[profile.regionId] = Math.min(
      98,
      Math.round((state.worldExpansion.regionalStability[profile.regionId] + 1.5) * 10) / 10
    );
  }

  // Also improve standing with foreign polity slightly if Eldar acts constructively under treaty
  if (profile.polityId !== 'garamov_domain' && state.livingRealm?.polityPolitics?.[profile.polityId]) {
    const pp = state.livingRealm.polityPolitics[profile.polityId];
    pp.legitimacy = clamp(pp.legitimacy + 1, 15, 98);
  }

  appendCivicLog(gc, {
    id: `civic_eldar_d${currentDay}_${actionId}_${node.id}`,
    day: currentDay,
    actorId: 'eldar_garamov',
    actorName: 'Grand Duke Eldar Garamov',
    isPlayer: true,
    actionType: actionId,
    label: spec.label,
    locationId: node.id,
    locationName: node.name,
    countyId: profile.countyId || null,
    polityId: profile.polityId,
    summary: resultDetail
  });

  return {
    ok: true,
    locationId: node.id,
    actionId,
    message: resultDetail
  };
}

/**
 * Module 4 & Stage 2: Economy, Budget Ledger, 36 Commodities, 10 POP Strata & Fief Construction
 * Hard-locked Garamov Domain operating baseline:
 *   - Annual receipts: 137,000 SM | Annual spending: 132,000 SM | Representative surplus: +5,000 SM
 *   - Starting cash reserve: 38,500 SM
 *   - Annual grain need: 5,800–6,800 t (stores: 1,900 t; normal imports: 2,000–3,100 t)
 *   - Fodder stores: 2,300 t | Open-season road capacity: 100–150 carts/day
 *   - Domain census: 31,600 residents across 10 POP strata
 */

import { CANON_ANCHORS, COMMODITIES } from './canon-data.js';
import { getPeakWorldPresence } from './eldar-sovereign-canon.js';
import { createInitialCivicOccupationState, ensureCivicOccupationState } from './civic-occupations.js';

export const BUILDING_CATALOG = [
  { id: 'granary_vault', name: 'Winter Reserve Granary Vault', costSM: 2400, buildDays: 14, effect: '+350 t grain storage & -8% spoilage', category: 'Food' },
  { id: 'exchange_yard', name: 'Frostgate Exchange Yard Annex', costSM: 2800, buildDays: 18, effect: '+14% external trade customs without violating Closed Frontier', category: 'Trade' },
  { id: 'ironvein_sluice', name: 'Ironvein Smelting Sluice', costSM: 3200, buildDays: 21, effect: '+18% mine & steel royalty output', category: 'Industry' },
  { id: 'rimegate_crews', name: 'Rimegate Road Winter Crews', costSM: 1900, buildDays: 10, effect: '+25 carts/day open road throughput & faster snow clearance', category: 'Infrastructure' },
  { id: 'signal_beacon', name: 'Border Signal Tower Upgrade', costSM: 1600, buildDays: 12, effect: '+35% Frontier watch sight radius & faster incursion alerts', category: 'Defence' },
  { id: 'herb_infirmary', name: 'Blackthorn Infirmary Expansion', costSM: 2100, buildDays: 15, effect: '+40% wounded recovery rate & +4 medicine chests/month', category: 'Civic' },
  { id: 'mint_scales', name: 'Garamov Mint Assay Scales', costSM: 2600, buildDays: 16, effect: '+1,800 SM/year coinage & weighhouse fees', category: 'Finance' },
  { id: 'banner_barracks', name: 'Black Banner Training Yard', costSM: 3500, buildDays: 20, effect: '+15% Banner muster speed & +8% tactical discipline', category: 'Military' }
];

export const BUILDING_ALIAS_MAP = Object.freeze({
  granary_vault: 'granary_vault',
  winter_granary: 'granary_vault',
  'winter reserve granary vault': 'granary_vault',
  exchange_yard: 'exchange_yard',
  frostgate_exchange_annex: 'exchange_yard',
  'frostgate exchange yard annex': 'exchange_yard',
  ironvein_sluice: 'ironvein_sluice',
  'ironvein smelting sluice': 'ironvein_sluice',
  rimegate_crews: 'rimegate_crews',
  'rimegate road winter crews': 'rimegate_crews',
  signal_beacon: 'signal_beacon',
  signal_tower: 'signal_beacon',
  'border signal tower upgrade': 'signal_beacon',
  herb_infirmary: 'herb_infirmary',
  infirmary_expansion: 'herb_infirmary',
  'blackthorn infirmary expansion': 'herb_infirmary',
  mint_scales: 'mint_scales',
  'garamov mint assay scales': 'mint_scales',
  banner_barracks: 'banner_barracks',
  banner_training_yard: 'banner_barracks',
  'black banner training yard': 'banner_barracks'
});

export function resolveCanonicalBuildingId(idOrName) {
  if (!idOrName) return null;
  const raw = String(idOrName).trim();
  const low = raw.toLowerCase();
  if (BUILDING_ALIAS_MAP[raw]) return BUILDING_ALIAS_MAP[raw];
  if (BUILDING_ALIAS_MAP[low]) return BUILDING_ALIAS_MAP[low];
  const byCatalog = BUILDING_CATALOG.find(b => b.id === raw || b.name.toLowerCase() === low);
  return byCatalog ? byCatalog.id : null;
}

export function ensureCompletedBuildingIds(economy) {
  if (!economy) return [];
  if (!Array.isArray(economy.buildingsCompleted)) {
    economy.buildingsCompleted = ['Winter Reserve Granaries', 'Frostgate Gateworks', 'Great Survey Archive', 'Garamov Mint'];
  }
  if (!Array.isArray(economy.completedBuildingIds)) {
    economy.completedBuildingIds = [];
  }
  for (const entry of economy.buildingsCompleted) {
    const cid = resolveCanonicalBuildingId(entry);
    if (cid && !economy.completedBuildingIds.includes(cid)) {
      economy.completedBuildingIds.push(cid);
    }
  }
  for (const cid of [...economy.completedBuildingIds]) {
    const canon = resolveCanonicalBuildingId(cid);
    if (canon && canon !== cid) {
      const idx = economy.completedBuildingIds.indexOf(cid);
      if (idx >= 0) economy.completedBuildingIds.splice(idx, 1);
      if (!economy.completedBuildingIds.includes(canon)) economy.completedBuildingIds.push(canon);
    }
    const bp = BUILDING_CATALOG.find(b => b.id === (canon || cid));
    if (bp && !economy.buildingsCompleted.includes(bp.name)) {
      economy.buildingsCompleted.push(bp.name);
    }
  }
  return economy.completedBuildingIds;
}

export function hasCompletedBuilding(economy, idOrAlias) {
  if (!economy || !idOrAlias) return false;
  const completedIds = ensureCompletedBuildingIds(economy);
  const canon = resolveCanonicalBuildingId(idOrAlias);
  if (canon && completedIds.includes(canon)) return true;
  const bp = canon ? BUILDING_CATALOG.find(b => b.id === canon) : null;
  if (bp && Array.isArray(economy.buildingsCompleted) && economy.buildingsCompleted.includes(bp.name)) {
    return true;
  }
  return Array.isArray(economy.buildingsCompleted) && economy.buildingsCompleted.includes(String(idOrAlias));
}

export function createInitialEconomyState() {
  const prices = {};
  for (const item of [...COMMODITIES.raw, ...COMMODITIES.crafted]) {
    prices[item.id] = item.basePrice;
  }

  const eco = {
    treasurySM: CANON_ANCHORS.startingCashReserveSM, // 38,500 SM
    treasuryPresenceProfileId: 'garamov_treasury',
    treasuryPresenceDescriptors: [...getPeakWorldPresence('garamov_treasury').descriptors],
    treasuryPresenceSummary: getPeakWorldPresence('garamov_treasury').groundedExpression,
    civicOccupations: createInitialCivicOccupationState(),
    annualReceiptsSM: CANON_ANCHORS.annualReceiptsSM, // 137,000 SM
    annualSpendingSM: CANON_ANCHORS.annualSpendingSM, // 132,000 SM
    taxRatePct: 10, // Standard assessment 8–12%
    cargoTollPct: 3, // Declared cargo toll 2–4%
    grainStoresT: CANON_ANCHORS.startingGrainStoresT, // 1,900 t
    grainCapacityT: 2600,
    fodderStoresT: CANON_ANCHORS.startingFodderStoresT, // 2,300 t
    annualGrainNeedT: 6200, // 5,800–6,800 t range
    roadCartCapacityDay: 128, // 100–150 loaded carts/day open season
    debtSM: 0,
    revenueBreakdown: {
      landHearth: 39730,
      mineRoyalties: 34250,
      tradeCrossings: 21920,
      forestryMills: 19180,
      courtMintFees: 9590,
      grantsIndemnities: 2740,
      miscRents: 9590
    },
    spendingBreakdown: {
      blackBanner: 40000,
      domainForces: 26000,
      roadsMines: 20000,
      importsReserves: 21000,
      civilCourts: 16000,
      archivesDiplomacy: 9000
    },
    pops: [
      { id: 'farmers', name: 'Farmers & Herders', count: 7500, satisfaction: 78, taxShare: 0.29 },
      { id: 'miners', name: 'Miners & Smelters', count: 2400, satisfaction: 74, taxShare: 0.25 },
      { id: 'laborers', name: 'Road & Seasonal Laborers', count: 2050, satisfaction: 72, taxShare: 0.08 },
      { id: 'artisans', name: 'Artisans & Smiths', count: 1450, satisfaction: 80, taxShare: 0.11 },
      { id: 'merchants', name: 'Exchange Yard Merchants', count: 850, satisfaction: 76, taxShare: 0.12 },
      { id: 'scholars', name: 'Surveyors & Archivists', count: 310, satisfaction: 86, taxShare: 0.03 },
      { id: 'clergy', name: 'Keepers & Healers', count: 290, satisfaction: 82, taxShare: 0.02 },
      { id: 'freeholders', name: 'Chartered Freeholders', count: 15800, satisfaction: 79, taxShare: 0.06 },
      { id: 'nobility', name: 'House & Estate Stewards', count: 250, satisfaction: 81, taxShare: 0.04 },
      { id: 'soldiers', name: 'Domain Wardens & Watch', count: 700, satisfaction: 88, taxShare: 0.00 }
    ], // Sum = 31,600 exact Domain census!
    prices,
    marketHistory: {
      goldmereGrainPrice: 18,
      ironvaleSteelPrice: 68,
      baskets: {}
    },
    buildingsCompleted: ['Winter Reserve Granaries', 'Frostgate Gateworks', 'Great Survey Archive', 'Garamov Mint'],
    completedBuildingIds: [],
    constructionQueue: [],
    delegations: {
      aliyaAutoGrain: true,
      cedricAutoPatrol: true
    },
    pendingGrainImportsT: 0,
    tradeFlowMultiplier: 1.0,
    activeLaborPenaltyPct: 0,
    weeklyLaborLossSM: 0,
    weeklyReceiptsSM: Math.round(CANON_ANCHORS.annualReceiptsSM / 52),
    lastMonthlyNetSM: Math.round(5000 / 12),
    lastMonthlyInterestSM: 0,
    famineDays: 0,
    famineStage: 'none',
    lastGranaryLedger: null
  };
  updateCommodityMarketBaskets(eco, null, false, null, null);
  return eco;
}

export const MARKET_BASKETS_8 = Object.freeze([
  { id: 'grain',           label: 'Staple Grain',     priceKeys: ['grain'],                       winterMult: 1.24, disruptionWeight: 0.45 },
  { id: 'steel_iron',      label: 'Steel & Iron',     priceKeys: ['smelted_steel', 'iron_ore'],   winterMult: 1.06, disruptionWeight: 0.35 },
  { id: 'timber',          label: 'Timber & Siege',   priceKeys: ['timber', 'charcoal'],          winterMult: 1.14, disruptionWeight: 0.30 },
  { id: 'salt_provisions', label: 'Salt & Smoked',    priceKeys: ['salt', 'fish'],                winterMult: 1.18, disruptionWeight: 0.40 },
  { id: 'wool_furs',       label: 'Wool & Furs',      priceKeys: ['wool', 'fur', 'hides'],        winterMult: 1.32, disruptionWeight: 0.25 },
  { id: 'horses_fodder',   label: 'Mounts & Fodder',  priceKeys: ['warhorses', 'fodder'],         winterMult: 1.26, disruptionWeight: 0.30 },
  { id: 'charcoal_coal',   label: 'Fuel & Coal',      priceKeys: ['coal', 'hemp'],                winterMult: 1.28, disruptionWeight: 0.28 },
  { id: 'stone_masonry',   label: 'Masonry & Slate',  priceKeys: ['stone', 'clay'],               winterMult: 0.94, disruptionWeight: 0.18 }
]);

export function updateCommodityMarketBaskets(economy, logistics, isWinter, rng = null, state = null) {
  if (!economy?.prices) return;
  const flowRatio = Number.isFinite(economy.tradeFlowMultiplier) ? Math.max(0.25, economy.tradeFlowMultiplier) : 1.0;
  const disruptionPenalty = Math.max(0, 1 - flowRatio);
  const laborPenalty = Number(economy.activeLaborPenaltyPct || 0) / 100;
  const grainStoresT = Number(economy.grainStoresT ?? 1900);
  const localGrainScarcity = grainStoresT < 900 ? Math.min(0.28, ((900 - grainStoresT) / 900) * 0.28) : 0;
  const activeSieges = logistics?.activeSieges || {};
  const hasActiveSiege = Object.values(activeSieges).some(sg => sg && sg.active !== false)
    || Boolean(logistics?.activeSiege && logistics.activeSiege.active !== false);
  const siegeStrain = hasActiveSiege ? 0.14 : 0;
  const pacts = state?.livingRealm?.diplomaticPacts || [];
  const activeEmbargoes = pacts.filter(p => p.type === 'trade_embargo' && p.status === 'active').length;
  const activeTreaties = pacts.filter(p => (p.type === 'trade_treaty' || p.type === 'convoy_charter' || p.type === 'non_aggression') && p.status === 'active').length;
  const diplomaticStrain = Math.min(0.18, activeEmbargoes * 0.08) - Math.min(0.08, activeTreaties * 0.03);
  const ledger = economy.marketBaskets || {};

  for (const basket of MARKET_BASKETS_8) {
    const firstKey = basket.priceKeys[0];
    const baseDef = [...COMMODITIES.raw, ...COMMODITIES.crafted].find(c => c.id === firstKey);
    const basePrice = Number(baseDef?.basePrice || economy.prices[firstKey] || 20);
    const seasonMult = isWinter ? basket.winterMult : 1.0;
    const basketScarcity = (basket.id === 'grain' || basket.id === 'salt_provisions') ? localGrainScarcity : 0;
    const basketSiege = (basket.id === 'grain' || basket.id === 'steel_iron' || basket.id === 'timber') ? siegeStrain : siegeStrain * 0.5;
    const supplyStrain = Math.max(
      0.85,
      1 + disruptionPenalty * basket.disruptionWeight + laborPenalty * 0.25 + basketScarcity + basketSiege + diplomaticStrain
    );
    // Strict deterministic market spread: zero Math.random() fallback; bounded ±2% when seeded rng is passed
    const spread = typeof rng === 'function' ? (0.98 + rng() * 0.04) : 1.0;
    const nextPrice = Math.max(2, Math.round(basePrice * seasonMult * supplyStrain * spread));
    for (const k of basket.priceKeys) {
      if (economy.prices[k] !== undefined) {
        const kDef = [...COMMODITIES.raw, ...COMMODITIES.crafted].find(c => c.id === k);
        const kBase = Number(kDef?.basePrice || nextPrice);
        economy.prices[k] = Math.max(2, Math.round(kBase * seasonMult * supplyStrain * spread));
      }
    }
    const drivers = [];
    if (isWinter && basket.winterMult !== 1.0) {
      const pct = Math.round((basket.winterMult - 1) * 100);
      drivers.push(`Winter ${pct >= 0 ? '+' : ''}${pct}%`);
    }
    if (disruptionPenalty >= 0.1) {
      drivers.push(`Corridor strain +${Math.round(disruptionPenalty * basket.disruptionWeight * 100)}%`);
    }
    if (laborPenalty >= 0.04) {
      drivers.push(`Reservist labour -${Math.round(laborPenalty * 100)}%`);
    }
    if (basketScarcity >= 0.04) {
      drivers.push(`Granary scarcity +${Math.round(basketScarcity * 100)}%`);
    }
    if (basketSiege >= 0.07) {
      drivers.push(`Active siege +${Math.round(basketSiege * 100)}%`);
    }
    if (activeEmbargoes > 0) {
      drivers.push(`Embargo pressure +${Math.round(Math.min(0.18, activeEmbargoes * 0.08) * 100)}%`);
    } else if (activeTreaties > 0) {
      drivers.push(`Trade treaties -${Math.round(Math.min(0.08, activeTreaties * 0.03) * 100)}%`);
    }
    if (drivers.length === 0) drivers.push('Normal open-season equilibrium');

    const prevBasket = ledger[basket.id];
    const dayTag = state?.meta?.totalDaysElapsed ?? 0;
    let history = Array.isArray(prevBasket?.history) ? [...prevBasket.history] : [];
    if (history.length === 0) {
      history.push(nextPrice);
    } else if (state !== null && prevBasket?._lastDayTag !== dayTag) {
      history.push(nextPrice);
      if (history.length > 30) history = history.slice(history.length - 30);
    }
    if (!economy.marketHistory || typeof economy.marketHistory !== 'object') economy.marketHistory = {};
    if (!economy.marketHistory.baskets || typeof economy.marketHistory.baskets !== 'object') economy.marketHistory.baskets = {};
    economy.marketHistory.baskets[basket.id] = history;

    ledger[basket.id] = {
      id: basket.id,
      label: basket.label,
      spotPrice: nextPrice,
      basePrice,
      changePct: Math.round(((nextPrice - basePrice) / Math.max(1, basePrice)) * 100),
      supplyIndex: Math.max(25, Math.min(120, Math.round(100 * flowRatio * (1 - laborPenalty * 0.4) * (1 - basketSiege * 0.5)))),
      drivers,
      history,
      _lastDayTag: dayTag
    };
  }
  economy.marketBaskets = ledger;
  return ledger;
}

export const CONVOY_CHARTER_TARGETS = Object.freeze({
  ironvale: { id: 'ironvale', name: 'Ironvale Foundry Convoy', bondSM: 650, baseYieldSM: 1080, basketId: 'steel_iron', electorId: 'ironvale_elector' },
  goldmere: { id: 'goldmere', name: 'Goldmere Granary Convoy', bondSM: 650, baseYieldSM: 1020, basketId: 'grain', electorId: 'river_elector' },
  valedorn_city: { id: 'valedorn_city', name: 'Valedorn Royal Fair Caravan', bondSM: 750, baseYieldSM: 1260, basketId: 'wool_furs', electorId: null }
});

export function previewTradeConvoy(economy, targetId, state, graph) {
  const cfg = CONVOY_CHARTER_TARGETS[targetId] || CONVOY_CHARTER_TARGETS.goldmere;
  const originId = 'blackthorne_keep';
  const bondSM = cfg.bondSM;
  if (!economy || Number(economy.treasurySM || 0) < bondSM) {
    return { ok: false, targetId: cfg.id, cfg, reason: `Requires ${bondSM} SM escort bond.` };
  }
  const activeConvoys = (state?.parties || []).filter(p => p.isPlayerConvoy && !p.convoySettled).length;
  if (activeConvoys >= 2) {
    return { ok: false, targetId: cfg.id, cfg, reason: 'Maximum 2 active Domain trade convoys in transit.' };
  }
  const plan = graph?.findPath ? graph.findPath(originId, cfg.id, { polityId: 'garamov_domain', hasDomainPermit: true, isWinter: Boolean(state?.weather?.isWinter) }) : null;
  const distanceKm = Math.max(85, Math.round(plan?.totalKm || plan?.distanceKm || 260));
  const basketMult = Number(economy.marketBaskets?.[cfg.basketId]?.spotPrice || 20) / Math.max(1, Number(economy.marketBaskets?.[cfg.basketId]?.basePrice || 20));
  const flow = Math.max(0.55, Number(economy.tradeFlowMultiplier ?? 1.0));
  const rewardSM = Math.round(cfg.baseYieldSM * Math.max(0.85, Math.min(1.45, basketMult)) * (0.7 + 0.3 * flow));
  return {
    ok: true,
    targetId: cfg.id,
    originId,
    cfg,
    route: plan?.path || [originId, cfg.id],
    distanceKm,
    bondSM,
    rewardSM,
    netProfitSM: rewardSM - bondSM,
    etaDays: Math.max(1, Math.ceil(distanceKm / (state?.weather?.isWinter ? 42 : 58)))
  };
}

/**
 * Compute proportional Domain workforce penalty when emergency reservists (0–1,800) are called away
 * from surveyed mines, quarries, farms, and timber/cart teams (up to -22% at 1,800 reservists).
 */
export function computeReservistLaborPenalty(logistics) {
  const maxRes = Number(logistics?.domainForces?.reservistsMax || 1800);
  const called = Math.max(0, Math.min(maxRes, Number(logistics?.domainForces?.reservistsCalled || 0)));
  const penaltyRatio = (called / 1800) * 0.22;
  const penaltyPct = Math.round(penaltyRatio * 1000) / 10;
  const multiplier = Math.max(0.78, 1 - penaltyRatio);
  // Deterministic allocation across the 4 primary Domain working strata
  const strataImpact = {
    miners: Math.round(called * 0.32),
    quarrymen: Math.round(called * 0.22),
    highlandFarmers: Math.round(called * 0.28),
    cartersTeamsters: Math.max(0, called - Math.round(called * 0.32) - Math.round(called * 0.22) - Math.round(called * 0.28))
  };
  const cartCapacityPenaltyPct = Math.round((strataImpact.cartersTeamsters / 360) * 18 * 10) / 10;
  return { called, penaltyRatio, penaltyPct, multiplier, strataImpact, cartCapacityPenaltyPct };
}

/**
 * Pure, non-mutating early supply warning ladder (nominal -> advisory_14d -> alert_5d -> attrition_0d).
 * Surfaces concrete physical logistics bottlenecks (grain runway, fodder, baggage load, winter/corridor drag)
 * before catastrophic campaign attrition hits.
 */
export function computeSupplyWarningTier(economy, logistics, isWinter = false) {
  const forecast = compute30DayForecast(economy, logistics, isWinter);
  const daysToGrainShortage = forecast.daysUntilGrainDeficit;
  const fodderT = Number(economy?.fodderStoresT ?? 2300);
  const horses = Number(logistics?.blackBanner?.mobilizedStrength ?? 200) * 0.35 + 180;
  const fodderDailyT = Math.max(1, horses * 0.012 * (isWinter ? 1.35 : 1.0));
  const fodderDaysRemaining = Math.floor(fodderT / fodderDailyT);
  const carriedGrainT = Number(logistics?.blackBanner?.carriedGrainT ?? 24);
  const maxBaggageT = Math.max(12, Number(logistics?.blackBanner?.baggageCapacityT ?? 32));
  const baggageOverloadPct = carriedGrainT > maxBaggageT
    ? Math.round(((carriedGrainT - maxBaggageT) / maxBaggageT) * 100)
    : 0;
  const partyFatigue = Number(logistics?.playerParty?.fatigue ?? 0);

  const reasons = [];
  if (daysToGrainShortage !== null && daysToGrainShortage <= 0) {
    reasons.push('Domain granaries exhausted — active winter/civilian attrition');
  } else if (daysToGrainShortage !== null && daysToGrainShortage <= 5) {
    reasons.push(`Critical granary reserve: ${daysToGrainShortage}d remaining`);
  } else if (daysToGrainShortage !== null && daysToGrainShortage <= 14) {
    reasons.push(`Low granary runway: ${daysToGrainShortage}d remaining`);
  }
  if (fodderDaysRemaining <= 14) {
    reasons.push(`Low fodder stores (${fodderDaysRemaining}d for mounts & draft oxen)`);
  }
  if (baggageOverloadPct > 0) {
    reasons.push(`Baggage train overloaded (+${baggageOverloadPct}% over cart rating)`);
  }
  if (forecast.corridorFlowPct < 70) {
    reasons.push(`Supply corridor degraded (${forecast.corridorFlowPct}% flow · ${forecast.effectiveCartsDay} carts/d)`);
  }
  if (partyFatigue >= 75) {
    reasons.push(`Column march fatigue elevated (${Math.round(partyFatigue)}%)`);
  }

  let tier = 'nominal';
  if ((daysToGrainShortage !== null && daysToGrainShortage <= 0) || fodderDaysRemaining <= 0) {
    tier = 'attrition_0d';
  } else if ((daysToGrainShortage !== null && daysToGrainShortage <= 5) || fodderDaysRemaining <= 5 || baggageOverloadPct >= 25) {
    tier = 'alert_5d';
  } else if ((daysToGrainShortage !== null && daysToGrainShortage <= 14) || fodderDaysRemaining <= 14 || baggageOverloadPct > 0 || forecast.corridorFlowPct < 70 || partyFatigue >= 75) {
    tier = 'advisory_14d';
  }

  return {
    tier,
    daysToGrainShortage,
    fodderDaysRemaining,
    baggageOverloadPct,
    corridorFlowPct: forecast.corridorFlowPct,
    effectiveCartsDay: forecast.effectiveCartsDay,
    primaryShortageCause: forecast.primaryShortageCause,
    reasons
  };
}

/**
 * Causal Emergency Winter Grain Procurement levers.
 * Strictly grounded in market silver, Frostgate Exchange capacity, Elector Elsbeth barges, or livestock culling.
 */
export function executeEmergencyGrainOrder(economy, mode = 'frostgate_exchange', state = null) {
  if (!economy) return { ok: false, message: 'Domain economy state unavailable.' };
  const spotPrice = Number(economy.marketHistory?.goldmereGrainPrice || 8.5);
  const spaceLeft = Math.max(0, Math.round((economy.grainCapacityT || 2600) - (economy.grainStoresT || 0) - (economy.pendingGrainImportsT || 0)));

  if (mode === 'winter_herd_culling') {
    if ((economy.fodderStoresT || 0) < 120) {
      return { ok: false, message: 'Herd fodder stocks too low for winter culling triage.' };
    }
    if (spaceLeft < 20) {
      return { ok: false, message: 'Domain granaries are already at capacity; emergency winter herd culling is unnecessary.' };
    }
    const gainedT = Math.min(160, Math.max(20, Math.round(spaceLeft)));
    economy.fodderStoresT = Math.max(0, (economy.fodderStoresT || 0) - 180);
    economy.grainStoresT = Math.min(economy.grainCapacityT || 2600, (economy.grainStoresT || 0) + gainedT);
    for (const pop of (economy.pops || [])) {
      if (pop.id === 'farmers' || pop.id === 'freeholders') {
        pop.satisfaction = Math.max(15, (pop.satisfaction ?? 75) - 6);
      }
    }
    return {
      ok: true,
      mode,
      tonnesAdded: gainedT,
      costSM: 0,
      message: `Winter Herd Culling enacted: +${gainedT} t immediate provisions salted into Blackthorne Keep (-180 t fodder, -6 pastoral satisfaction).`
    };
  }

  if (mode === 'elsbeth_barge') {
    const elsbeth = (state?.politics?.electors || []).find(e => e.id === 'goldmere_elector');
    const friendly = (elsbeth?.eldarSupport ?? 50) >= 55;
    const tonnes = Math.min(450, Math.max(120, spaceLeft || 450));
    const premium = friendly ? 1.08 : 1.28;
    const costSM = Math.round(tonnes * spotPrice * premium);
    if ((economy.treasurySM || 0) < costSM) {
      return { ok: false, message: `Insufficient treasury (${Math.round(economy.treasurySM || 0).toLocaleString()} SM) for Elsbeth Emergency Barge (${costSM.toLocaleString()} SM).` };
    }
    applyTreasuryDelta(economy, -costSM);
    economy.pendingGrainImportsT = (economy.pendingGrainImportsT || 0) + tonnes;
    if (elsbeth) elsbeth.eldarSupport = Math.min(100, (elsbeth.eldarSupport || 50) + 2);
    return {
      ok: true,
      mode,
      tonnesQueued: tonnes,
      costSM,
      message: `Elsbeth Emergency River Barge chartered: +${tonnes} t queued via Goldmere river factors for ${costSM.toLocaleString()} SM (+2 Goldmere trade standing).`
    };
  }

  // Default: frostgate_exchange
  const tonnes = Math.min(240, Math.max(100, spaceLeft || 240));
  const costSM = Math.round(tonnes * spotPrice * 1.15);
  if ((economy.treasurySM || 0) < costSM) {
    return { ok: false, message: `Insufficient treasury (${Math.round(economy.treasurySM || 0).toLocaleString()} SM) for Frostgate Exchange Charter (${costSM.toLocaleString()} SM).` };
  }
  applyTreasuryDelta(economy, -costSM);
  economy.pendingGrainImportsT = (economy.pendingGrainImportsT || 0) + tonnes;
  return {
    ok: true,
    mode: 'frostgate_exchange',
    tonnesQueued: tonnes,
    costSM,
    message: `Frostgate Exchange Charter sealed: +${tonnes} t priority mountain grain queued for ${costSM.toLocaleString()} SM.`
  };
}

/**
 * Pure, non-mutating budget projection calculation.
 * Used by both compute30DayForecast() (without mutating live state) and recalculateBudgetProjection().
 */
function isAcademyStateArg(val) {
  return Boolean(val && typeof val === 'object' && (Array.isArray(val.candidates) || val.openingRegister || val.recruitment));
}

export function computeBudgetProjection(economy, logistics, academy = null) {
  const penalty = computeReservistLaborPenalty(logistics);
  const taxMult = (economy?.taxRatePct ?? 10) / 10;
  const tollMult = (economy?.cargoTollPct ?? 3) / 3;
  const tradeFlowMult = Number.isFinite(economy?.tradeFlowMultiplier)
    ? Math.max(0.25, Math.min(1.15, economy.tradeFlowMultiplier))
    : 1.0;
  const rev = economy?.revenueBreakdown || {};
  const spend = economy?.spendingBreakdown || {};
  const baseMineQuarryMillSM = (rev.mineRoyalties ?? 34250) + (rev.forestryMills ?? 19180);
  const penalizedMineQuarryMillSM = Math.round(baseMineQuarryMillSM * penalty.multiplier);
  const annualLaborLossSM = Math.max(0, baseMineQuarryMillSM - penalizedMineQuarryMillSM);
  const weeklyLaborLossSM = Math.round(annualLaborLossSM / 52);

  const annualReceipts = Math.round(
    (rev.landHearth ?? 39730) * taxMult +
    penalizedMineQuarryMillSM +
    (rev.tradeCrossings ?? 21920) * tollMult * tradeFlowMult +
    (rev.courtMintFees ?? 9590) +
    (rev.grantsIndemnities ?? 2740) +
    (rev.miscRents ?? 9590)
  );

  const reservistExtraSpend = penalty.called * 12;
  // Academy campus upkeep is already covered by the canonical Black Banner
  // operating allocation. Only active candidate instruction is incremental.
  const academyTrainingPlaces = Array.isArray(academy?.candidates)
    ? academy.candidates.filter(candidate => candidate?.status === 'training').length
    : 0;
  const academyTrainingWeeklySM = academyTrainingPlaces
    * Math.max(0, Number(academy?.recruitment?.weeklyCostPerCandidateSM ?? 2));
  const annualAcademyTrainingSM = Math.round(academyTrainingWeeklySM * 52);
  const annualSpending = Math.round(
    (spend.blackBanner ?? 40000) +
    (spend.domainForces ?? 26000) +
    (spend.roadsMines ?? 20000) +
    (spend.importsReserves ?? 21000) +
    (spend.civilCourts ?? 16000) +
    (spend.archivesDiplomacy ?? 9000) +
    reservistExtraSpend +
    annualAcademyTrainingSM
  );

  return {
    ...penalty,
    annualLaborLossSM,
    weeklyLaborLossSM,
    annualReceipts,
    annualSpending,
    annualAcademyTrainingSM,
    academyTrainingPlaces,
    academyTrainingWeeklySM,
    weeklyReceiptsSM: Math.round(annualReceipts / 52)
  };
}

/**
 * Recalculate annual & weekly SM receipts and spending accounting for active reservist workforce penalty
 * and live ProvinceGraph trade corridor integrity.
 * Supports both (economy, logistics, academy) and (economy, logistics, territorialFiscal, academy).
 */
export function recalculateBudgetProjection(economy, logistics, territorialFiscalOrAcademy = null, academyArg = null) {
  ensureCompletedBuildingIds(economy);
  const academy = academyArg || (isAcademyStateArg(territorialFiscalOrAcademy) ? territorialFiscalOrAcademy : null);
  const territorialFiscal = isAcademyStateArg(territorialFiscalOrAcademy) ? null : territorialFiscalOrAcademy;
  const proj = computeBudgetProjection(economy, logistics, academy);
  economy.activeLaborPenaltyPct = proj.penaltyPct;
  economy.weeklyLaborLossSM = proj.weeklyLaborLossSM;
  economy.annualReceiptsSM = proj.annualReceipts;
  economy.annualSpendingSM = proj.annualSpending;
  economy.weeklyReceiptsSM = proj.weeklyReceiptsSM;
  economy.academyTrainingPlaces = proj.academyTrainingPlaces;
  economy.academyTrainingWeeklySM = proj.academyTrainingWeeklySM;
  economy.annualAcademyTrainingSM = proj.annualAcademyTrainingSM;
  if (territorialFiscal && typeof territorialFiscal === 'object') {
    const dailyNet = Number(territorialFiscal.dailyNetTerritorialSM || 0);
    const dailyRev = Math.max(0, Number(territorialFiscal.dailyOwnedTaxSM || territorialFiscal.dailyAnnexedTaxSM || (dailyNet > 0 ? dailyNet : 0)));
    const dailyCost = Math.max(0, Number(territorialFiscal.dailyOccupationUpkeepSM || (dailyNet < 0 ? Math.abs(dailyNet) : 0)));
    economy.territorialDailyNetSM = Number(dailyNet.toFixed(2));
    economy.territorialDailyGrainT = Number(Math.max(0, Number(territorialFiscal.dailyOccupationGrainT || 0)).toFixed(2));
    economy.territorialAnnualReceiptsSM = Math.round(dailyRev * 365);
    economy.territorialAnnualSpendingSM = Math.round(dailyCost * 365);
  }
  return proj;
}

/**
 * Authoritative, pure, non-mutating single-day granary transition calculation.
 * Shared by tickEconomyDaily() and compute30DayForecast() so daily simulation and forecast never diverge.
 */
export function computeDailyGranaryTransition(economy, logistics, isWinter = false, overrides = {}) {
  const openingT = Number(Math.max(0, Number(overrides.grainStoresT ?? economy?.grainStoresT ?? 0)).toFixed(2));
  const pendingImportsT = Number(Math.max(0, Number(overrides.pendingGrainImportsT ?? economy?.pendingGrainImportsT ?? 0)).toFixed(2));
  const annualNeedT = Number(economy?.annualGrainNeedT || 6200);
  const civilianConsumptionT = Number((annualNeedT / 365).toFixed(2));
  const harvestMod = Math.max(0.4, Math.min(1.3, Number(overrides.localHarvestMultiplier ?? economy?.localHarvestMultiplier ?? 1.0)));
  const localProductionT = Number(((isWinter ? civilianConsumptionT * 0.18 : civilianConsumptionT * 0.62) * harvestMod).toFixed(2));

  const completedList = Array.isArray(economy?.completedBuildingIds)
    ? economy.completedBuildingIds
    : (Array.isArray(economy?.buildingsCompleted) ? economy.buildingsCompleted : []);
  const hasGranaryVault = completedList.some(x => resolveCanonicalBuildingId(x) === 'granary_vault');
  const hasRimegateCrews = completedList.some(x => resolveCanonicalBuildingId(x) === 'rimegate_crews');

  const spoilageRate = hasGranaryVault ? (isWinter ? 0.0002 : 0.0001) : (isWinter ? 0.0008 : 0.0004);
  const spoilageT = Number((openingT * spoilageRate).toFixed(2));
  const reservistsCalledEarly = Number(logistics?.domainForces?.reservistsCalled ?? 0);
  const reservistDailyTEarly = Number((reservistsCalledEarly * 0.0005).toFixed(2));
  const rawAfterLocal = Number((openingT + localProductionT - civilianConsumptionT - reservistDailyTEarly - spoilageT).toFixed(2));
  const unmetDemandT = rawAfterLocal < 0 ? Number(Math.abs(rawAfterLocal).toFixed(2)) : 0;
  const postLocalT = Math.max(0, rawAfterLocal);

  const econFlow = Number(overrides.tradeFlowMultiplier ?? economy?.tradeFlowMultiplier ?? 1.0);
  const supplyFlow = Number(logistics?.supplyLineFlowRatio ?? 1.0);
  const corridorFlow = Math.max(0.15, Math.min(1.0, Math.min(econFlow, supplyFlow)));
  const winterFactor = isWinter ? (hasRimegateCrews ? 0.48 : 0.35) : 1.0;
  const activeSieges = logistics?.activeSieges || {};
  const singleSiegeId = logistics?.activeSiege?.active !== false ? logistics?.activeSiege?.settlementId : null;
  const frostgateBesieged = Boolean(
    (activeSieges.frostgate && activeSieges.frostgate.active !== false)
    || singleSiegeId === 'frostgate'
  );
  const keepBesieged = Boolean(
    (activeSieges.blackthorne_keep && activeSieges.blackthorne_keep.active !== false)
    || singleSiegeId === 'blackthorne_keep'
  );
  const siegeFactor = (frostgateBesieged && keepBesieged)
    ? 0
    : ((frostgateBesieged || keepBesieged) ? 0.15 : 1.0);

  const roadCartCapacityDay = Number(economy?.roadCartCapacityDay || 128);
  const seasonalCarts = Math.round(roadCartCapacityDay * winterFactor);
  const effectiveCarts = siegeFactor === 0 ? 0 : Math.max(1, Math.round(seasonalCarts * corridorFlow * siegeFactor));
  const maxDailyImportDeliveryT = Number((effectiveCarts * 0.8).toFixed(2));
  const importDeliveryT = (pendingImportsT > 0 && effectiveCarts > 0)
    ? Math.min(pendingImportsT, maxDailyImportDeliveryT)
    : 0;
  const remainingPendingImportsT = Math.max(0, Number((pendingImportsT - importDeliveryT).toFixed(2)));

  const grainCapacityT = Number(economy?.grainCapacityT || 2600);
  const rawAfterImport = Number((postLocalT + importDeliveryT).toFixed(2));
  const capacityCapLossT = rawAfterImport > grainCapacityT
    ? Number((rawAfterImport - grainCapacityT).toFixed(2))
    : 0;
  const closingT = Number(Math.min(grainCapacityT, rawAfterImport).toFixed(2));

  const bannerMobilized = Number(logistics?.blackBanner?.mobilizedStrength ?? 200);
  const reservistsCalled = Number(logistics?.domainForces?.reservistsCalled ?? 0);
  // Accounting boundary:
  // - militaryBannerDailyT is drawn from carried field rations (bb.carriedGrainT); only topped up from Domain granaries at unbesieged friendly depots.
  // - reservists are already inside the 31,600 civilian resident census (civilianConsumptionT); mobilized garrison duty adds an incremental +0.5 kg/man/day ration margin.
  const militaryBannerDailyT = Number(((bannerMobilized * 1.0) / 1000).toFixed(2));
  const reservistDailyT = Number((reservistsCalled * 0.0005).toFixed(2));
  const partyLocId = logistics?.playerParty?.locationId || logistics?.playerParty?.currentNodeId || 'blackthorne_keep';
  const liveSeat = overrides.state?.livingRealm?.settlementStates?.[partyLocId];
  const liveCtrl = liveSeat ? (liveSeat.occupation?.occupierPolityId || liveSeat.controllerPolityId || liveSeat.ownerPolityId) : null;
  const isFriendlyNode = overrides.friendlyDepots
    ? (overrides.friendlyDepots instanceof Set ? overrides.friendlyDepots.has(partyLocId) : overrides.friendlyDepots.includes(partyLocId))
    : (liveCtrl ? liveCtrl === 'garamov_domain' : ['blackthorne_keep', 'frostgate', 'north_watch', 'greybridge'].includes(partyLocId));
  const atFriendlyDepot = Boolean(
    isFriendlyNode
    && (!logistics?.playerParty?.route || logistics.playerParty.route.length === 0)
    && !(activeSieges[partyLocId] && activeSieges[partyLocId].active !== false)
    && logistics?.playerParty?.supplyLineIntact !== false
  );
  const depotMilitaryResupplyT = atFriendlyDepot ? militaryBannerDailyT : 0;

  return {
    openingT,
    localProductionT,
    civilianConsumptionT,
    spoilageT,
    unmetDemandT,
    importDeliveryT,
    remainingPendingImportsT,
    maxDailyImportDeliveryT,
    capacityCapLossT,
    closingT,
    corridorFlow,
    winterFactor,
    siegeFactor,
    siegeThrottled: siegeFactor < 1.0,
    frostgateBesieged,
    keepBesieged,
    effectiveCarts,
    harvestMod,
    militaryBannerDailyT,
    reservistDailyT,
    depotMilitaryResupplyT,
    atFriendlyDepot
  };
}

/**
 * Deterministic, non-mutating 30-day Treasury SM and Winter Grain runway forecast.
 * Steps the exact daily granary transition forward 30 days without mutating live campaign state.
 * Distinguishes observed baseline projection, explicit assumptions, military carried-ration boundary,
 * and an adverse-condition stress projection (winter + 50% corridor disruption).
 */
export function compute30DayForecast(economy, logistics, isWinter = false, territorialFiscal = null, academy = null) {
  const proj = computeBudgetProjection(economy, logistics, academy);
  const netAnnualSM = (proj.annualReceipts || 0) - (proj.annualSpending || 0);
  const dailyTerrSM = Number(territorialFiscal?.dailyNetTerritorialSM || 0);
  const dailyTerrGrainT = Math.max(0, Number(territorialFiscal?.dailyOccupationGrainT || 0));
  const dailyCashDeltaSM = Number(((netAnnualSM / 365) + dailyTerrSM).toFixed(2));
  const projectedTreasury30d = Math.round((economy?.treasurySM || 0) + dailyCashDeltaSM * 30);
  const daysUntilTreasuryDeficit = dailyCashDeltaSM < 0 && (economy?.treasurySM || 0) > 0
    ? Math.floor((economy.treasurySM || 0) / Math.abs(dailyCashDeltaSM))
    : ((economy?.treasurySM || 0) <= 0 ? 0 : null);

  const day1 = computeDailyGranaryTransition(economy, logistics, isWinter);
  // Granary net daily change reconciles strictly with tickEconomyDaily + territorial occupation grain upkeep
  const granaryDailyBurnT = day1.civilianConsumptionT + day1.spoilageT + dailyTerrGrainT;
  const grossBurnT = granaryDailyBurnT + day1.depotMilitaryResupplyT + day1.reservistDailyT;
  const netDailyGrainT = Number((day1.localProductionT - granaryDailyBurnT).toFixed(2));

  // Step 30 days using the authoritative daily granary transition (non-mutating)
  let simStoresT = day1.openingT;
  let simPendingT = Number(Math.max(0, Number(economy?.pendingGrainImportsT || 0)).toFixed(2));
  let totalImported30dT = 0;
  let totalSpoilage30dT = 0;
  let totalCapLoss30dT = 0;
  let totalUnmetDemand30dT = 0;
  let minProjectedGrain30d = simStoresT;
  let simFamineDays = Math.max(0, Number(economy?.famineDays || 0));
  let expectedFamineOnsetDay = simFamineDays >= 7 ? 0 : null;
  let deficitDay = simStoresT <= 0 ? 0 : null;

  for (let d = 1; d <= 30; d++) {
    const step = computeDailyGranaryTransition(economy, logistics, isWinter, {
      grainStoresT: simStoresT,
      pendingGrainImportsT: simPendingT
    });
    simStoresT = Math.max(0, Number((step.closingT - dailyTerrGrainT).toFixed(2)));
    simPendingT = step.remainingPendingImportsT;
    totalImported30dT += step.importDeliveryT;
    totalSpoilage30dT += step.spoilageT;
    totalCapLoss30dT += step.capacityCapLossT;
    totalUnmetDemand30dT += step.unmetDemandT;
    if (simStoresT < minProjectedGrain30d) {
      minProjectedGrain30d = simStoresT;
    }
    if (deficitDay === null && simStoresT <= 0) {
      deficitDay = d;
    }
    if (simStoresT <= 0) {
      simFamineDays = Number((simFamineDays + 1).toFixed(2));
      if (expectedFamineOnsetDay === null && simFamineDays >= 7) {
        expectedFamineOnsetDay = d;
      }
    } else if (simStoresT < 250) {
      simFamineDays = Math.max(0, Number((simFamineDays - 0.25).toFixed(2)));
    } else if (simStoresT < 600) {
      simFamineDays = Math.max(0, Number((simFamineDays - 0.5).toFixed(2)));
    } else {
      simFamineDays = Math.max(0, Number((simFamineDays - 1).toFixed(2)));
    }
  }

  const projectedGrain30d = Math.max(0, Math.round(simStoresT));
  const minimumProjectedGrain30d = Math.max(0, Math.round(minProjectedGrain30d));
  let daysUntilGrainDeficit = deficitDay;
  if (daysUntilGrainDeficit === null && netDailyGrainT < 0) {
    const post30Runway = Math.floor((simStoresT + simPendingT) / Math.abs(netDailyGrainT));
    daysUntilGrainDeficit = 30 + Math.max(0, post30Runway);
  }
  const firstShortageDay = deficitDay;

  // Adverse-condition 30-day stress test (non-mutating): models winter demand + 50% trade corridor shock
  let advStoresT = day1.openingT;
  let advPendingT = Number(Math.max(0, Number(economy?.pendingGrainImportsT || 0)).toFixed(2));
  let advDeficitDay = advStoresT <= 0 ? 0 : null;
  const advFlow = Math.min(day1.corridorFlow, 0.45);
  const advDay1 = computeDailyGranaryTransition(economy, logistics, true, {
    grainStoresT: advStoresT,
    pendingGrainImportsT: advPendingT,
    tradeFlowMultiplier: advFlow
  });
  for (let d = 1; d <= 30; d++) {
    const step = computeDailyGranaryTransition(economy, logistics, true, {
      grainStoresT: advStoresT,
      pendingGrainImportsT: advPendingT,
      tradeFlowMultiplier: advFlow
    });
    advStoresT = Math.max(0, Number((step.closingT - dailyTerrGrainT).toFixed(2)));
    advPendingT = step.remainingPendingImportsT;
    if (advDeficitDay === null && advStoresT <= 0) advDeficitDay = d;
  }
  const advNetDailyT = Number((advDay1.localProductionT - advDay1.civilianConsumptionT - advDay1.spoilageT - dailyTerrGrainT).toFixed(2));
  let advDaysUntilDeficit = advDeficitDay;
  if (advDaysUntilDeficit === null && advNetDailyT < 0) {
    advDaysUntilDeficit = 30 + Math.max(0, Math.floor((advStoresT + advPendingT) / Math.abs(advNetDailyT)));
  }
  const adverseScenario = {
    label: 'Adverse Shock (Deep Winter + 45% Corridor Flow)',
    projectedGrain30d: Math.max(0, Math.round(advStoresT)),
    netDailyGrainT: advNetDailyT,
    daysUntilGrainDeficit: advDaysUntilDeficit,
    shortageRisk: (advDaysUntilDeficit !== null && advDaysUntilDeficit <= 25) || advStoresT < 350
      ? 'critical'
      : ((advDaysUntilDeficit !== null && advDaysUntilDeficit <= 60) || advStoresT < 900 ? 'rationing' : 'watch')
  };

  // Attribute primary cause of grain strain / shortage
  const agriculturalDeficitT = Number(Math.max(0, day1.civilianConsumptionT - day1.localProductionT).toFixed(2));
  const militaryDrawT = Number((day1.depotMilitaryResupplyT + day1.reservistDailyT).toFixed(2));
  const importThrottlePct = Math.round((1 - day1.corridorFlow * day1.winterFactor * day1.siegeFactor) * 100);
  let primaryShortageCause = 'none';
  if (day1.siegeThrottled) {
    primaryShortageCause = 'active_siege';
  } else if (day1.corridorFlow <= 0.55) {
    primaryShortageCause = 'corridor_blockade';
  } else if (day1.harvestMod < 0.85) {
    primaryShortageCause = 'harvest_failure';
  } else if (isWinter && day1.winterFactor < 0.5) {
    primaryShortageCause = 'winter_seasonal_deficit';
  } else if (militaryDrawT >= 1.5) {
    primaryShortageCause = 'military_mobilization';
  } else if (netDailyGrainT < 0) {
    primaryShortageCause = 'structural_import_dependence';
  }

  const shortageRisk = (daysUntilGrainDeficit !== null && daysUntilGrainDeficit <= 25) || day1.openingT < 350
    ? 'critical'
    : ((daysUntilGrainDeficit !== null && daysUntilGrainDeficit <= 60) || day1.openingT < 900
      ? 'rationing'
      : ((daysUntilGrainDeficit !== null && daysUntilGrainDeficit <= 120) || day1.openingT < 1350
        ? 'watch'
        : 'none'));

  const assumptions = {
    modelType: 'static_baseline',
    note: 'Baseline assumes current season, corridor flow, and garrison posture remain steady; future weather shifts, sieges, or embargoes can alter outcomes.',
    seasonCondition: isWinter ? 'Winter (0.18× local harvest, snow-restricted carts)' : 'Open Season (0.62× local harvest, full carts)',
    corridorFlowPct: Math.round(day1.corridorFlow * 100),
    siegeRestricted: day1.siegeThrottled,
    pendingImportsIncludedT: Number(economy?.pendingGrainImportsT || 0),
    militaryAccountingNote: day1.atFriendlyDepot
      ? `Black Banner (${day1.militaryBannerDailyT} t/d) resupplies from Domain depot stores; carried baggage holds ${Number(logistics?.blackBanner?.carriedGrainT ?? 24).toFixed(1)} t.`
      : `Black Banner (${day1.militaryBannerDailyT} t/d) is drawing from carried field wagons (${Number(logistics?.blackBanner?.carriedGrainT ?? 24).toFixed(1)} t), not Domain granaries.`
  };

  return {
    dailyCashDeltaSM,
    dailyTerritorialNetSM: dailyTerrSM,
    dailyOccupationGrainT: dailyTerrGrainT,
    territorialFiscal: territorialFiscal || null,
    projectedTreasury30d,
    daysUntilTreasuryDeficit,
    currentGrainT: day1.openingT,
    grossDailyGrainBurnT: Number(grossBurnT.toFixed(2)),
    granaryDailyBurnT: Number(granaryDailyBurnT.toFixed(2)),
    localDailyHarvestT: day1.localProductionT,
    netDailyGrainT,
    day1ClosingGrainT: day1.closingT,
    day1ImportDeliveryT: day1.importDeliveryT,
    day1SpoilageT: day1.spoilageT,
    maxDailyImportDeliveryT: day1.maxDailyImportDeliveryT,
    projectedGrain30d,
    minimumProjectedGrain30d,
    daysUntilGrainDeficit,
    firstShortageDay,
    expectedFamineOnsetDay,
    unmetDemand30dT: Number(totalUnmetDemand30dT.toFixed(2)),
    pendingGrainImportsT: Number(economy?.pendingGrainImportsT || 0),
    deliveredImports30dT: Number(totalImported30dT.toFixed(2)),
    spoilage30dT: Number(totalSpoilage30dT.toFixed(2)),
    capacityOverflowLoss30dT: Number(totalCapLoss30dT.toFixed(2)),
    corridorFlowPct: Math.round(day1.corridorFlow * 100),
    effectiveCartsDay: day1.effectiveCarts,
    fieldMilitaryBurnDailyT: day1.militaryBannerDailyT,
    depotMilitaryResupplyT: day1.depotMilitaryResupplyT,
    reservistExtraRationDailyT: day1.reservistDailyT,
    carriedMilitaryGrainT: Number(Number(logistics?.blackBanner?.carriedGrainT ?? 0).toFixed(2)),
    shortageRisk,
    primaryShortageCause,
    assumptions,
    adverseScenario,
    shortageAttribution: {
      agriculturalDeficitT,
      spoilageLossT: day1.spoilageT,
      militaryDrawT,
      importThrottlePct,
      blockaded: day1.corridorFlow <= 0.35,
      siegeThrottled: day1.siegeThrottled,
      winterThrottled: Boolean(isWinter),
      harvestMultiplier: day1.harvestMod
    }
  };
}

export function getTotalDomainPopulation(economy) {
  return economy.pops.reduce((sum, p) => sum + p.count, 0);
}

export function applyCompletedBuildingEffects(economy, logistics, buildingId) {
  const canonId = resolveCanonicalBuildingId(buildingId) || buildingId;
  const bp = BUILDING_CATALOG.find(b => b.id === canonId);
  ensureCompletedBuildingIds(economy);
  if (canonId && !economy.completedBuildingIds.includes(canonId)) {
    economy.completedBuildingIds.push(canonId);
  }
  if (bp && !economy.buildingsCompleted.includes(bp.name)) {
    economy.buildingsCompleted.push(bp.name);
  }

  if (canonId === 'granary_vault') {
    economy.grainCapacityT = Math.max(2950, (economy.grainCapacityT || 2600) + 350);
  } else if (canonId === 'rimegate_crews') {
    economy.roadCartCapacityDay = Math.min(180, (economy.roadCartCapacityDay || 128) + 25);
  } else if (canonId === 'mint_scales') {
    economy.revenueBreakdown.courtMintFees = (economy.revenueBreakdown.courtMintFees || 9590) + 1800;
  } else if (canonId === 'ironvein_sluice') {
    economy.revenueBreakdown.mineRoyalties = Math.round((economy.revenueBreakdown.mineRoyalties || 34250) * 1.18);
  } else if (canonId === 'exchange_yard') {
    economy.revenueBreakdown.tradeCrossings = Math.round((economy.revenueBreakdown.tradeCrossings || 21920) * 1.14);
  } else if (canonId === 'signal_beacon') {
    economy.signalTowerBonusPct = 35;
    if (logistics?.domainForces) {
      logistics.domainForces.signalSightBonusPct = 35;
    }
  } else if (canonId === 'herb_infirmary') {
    economy.infirmaryBonusPct = 40;
    if (logistics?.blackBanner) {
      logistics.blackBanner.medicineChests = (logistics.blackBanner.medicineChests || 18) + 4;
      logistics.blackBanner.infirmaryRecoveryBonusPct = 40;
    }
  } else if (canonId === 'banner_barracks') {
    economy.bannerTrainingBonus = true;
    if (logistics?.blackBanner) {
      logistics.blackBanner.musterSpeedBonusPct = 15;
      logistics.blackBanner.tacticalDisciplineBonus = 0.08;
      logistics.blackBanner.replacementPoolYear = Math.min(35, (logistics.blackBanner.replacementPoolYear || 28) + 4);
    }
  }
}

export function queueBuilding(economy, buildingId) {
  ensureCompletedBuildingIds(economy);
  const canonId = resolveCanonicalBuildingId(buildingId);
  const bp = BUILDING_CATALOG.find(b => b.id === (canonId || buildingId));
  if (!bp) return { ok: false, message: 'Unknown building project.' };
  if (hasCompletedBuilding(economy, bp.id)) {
    return { ok: false, message: `${bp.name} is already completed.` };
  }
  if ((economy.constructionQueue || []).some(q => resolveCanonicalBuildingId(q.id || q.name) === bp.id)) {
    return { ok: false, message: `${bp.name} is already under construction.` };
  }
  if (economy.treasurySM < bp.costSM) {
    return { ok: false, message: `Insufficient treasury (${economy.treasurySM.toLocaleString()} SM / ${bp.costSM.toLocaleString()} SM required).` };
  }
  economy.treasurySM -= bp.costSM;
  economy.constructionQueue.push({
    id: bp.id,
    name: bp.name,
    daysRemaining: bp.buildDays,
    totalDays: bp.buildDays,
    effect: bp.effect
  });
  return { ok: true, message: `Charter issued: ${bp.name} begun (${bp.buildDays} days, ${bp.costSM.toLocaleString()} SM).` };
}

/**
 * Authoritative non-mutating preview for a Goldmere / emergency mountain grain contract.
 * Shared across orderGrainImport(), AI action validation, and War Council motion previews
 * so projected tonnage, blockade caps (120 t), 1.65× tariff, and Silver Mark cost never diverge.
 */
export function previewGrainImportOrder(economy, tonnes = 350, state = null) {
  const qty = Number(tonnes);
  const treasurySM = Math.round(Number(economy?.treasurySM ?? 0));
  const currentGrainT = Number(economy?.grainStoresT ?? 0);
  const pendingImportsT = Number(economy?.pendingGrainImportsT ?? 0);
  const grainCapacityT = Number(economy?.grainCapacityT ?? 2600);
  if (!Number.isFinite(qty) || qty <= 0) {
    return {
      ok: false,
      requestedTonnes: 0,
      effectiveTonnes: 0,
      baseUnitPrice: Number(economy?.marketHistory?.goldmereGrainPrice || economy?.prices?.grain || 18),
      unitPrice: Number(economy?.marketHistory?.goldmereGrainPrice || economy?.prices?.grain || 18),
      blockadeTariffMult: 1.0,
      costSM: 0,
      treasurySM,
      affordable: false,
      allBlockaded: false,
      corridorFlowPct: 100,
      currentGrainT,
      pendingImportsT,
      grainCapacityT,
      projectedAfterDeliveryT: Math.round(currentGrainT + pendingImportsT),
      overflowRiskT: Math.max(0, Math.round(currentGrainT + pendingImportsT - grainCapacityT)),
      reason: 'Grain order quantity must be a positive tonnage.'
    };
  }
  const requestedTonnes = Math.min(800, Math.round(qty));
  const routes = state?.livingRealm?.tradeRoutes || [];
  const grainRoutes = routes.filter(r => r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate'))));
  const allBlockaded = grainRoutes.length > 0 && grainRoutes.every(r => r.status === 'blockaded' || (r.currentFlowRatio ?? 1) <= 0.15);
  const corridorFlowRatio = grainRoutes.length > 0
    ? grainRoutes.reduce((acc, r) => acc + Number(r.currentFlowRatio ?? 1), 0) / grainRoutes.length
    : Number(economy?.tradeFlowMultiplier ?? 1);
  const corridorFlowPct = Math.round(Math.max(0, Math.min(1, corridorFlowRatio)) * 100);
  const effectiveTonnes = allBlockaded ? Math.min(requestedTonnes, 120) : requestedTonnes;
  const blockadeTariffMult = allBlockaded ? 1.65 : 1.0;
  const baseUnitPrice = Number(economy?.marketHistory?.goldmereGrainPrice || economy?.prices?.grain || 18);
  const unitPrice = Number((baseUnitPrice * blockadeTariffMult).toFixed(2));
  const costSM = Math.round(effectiveTonnes * (baseUnitPrice * blockadeTariffMult));
  const affordable = treasurySM >= costSM;
  const projectedAfterDeliveryT = Math.round(currentGrainT + pendingImportsT + effectiveTonnes);
  const overflowRiskT = Math.max(0, projectedAfterDeliveryT - grainCapacityT);
  return {
    ok: affordable,
    requestedTonnes,
    effectiveTonnes,
    baseUnitPrice,
    unitPrice,
    blockadeTariffMult,
    costSM,
    treasurySM,
    affordable,
    allBlockaded,
    corridorFlowPct,
    currentGrainT,
    pendingImportsT,
    grainCapacityT,
    projectedAfterDeliveryT,
    overflowRiskT,
    reason: affordable
      ? null
      : `Insufficient funds for ${effectiveTonnes} t Goldmere grain (${costSM.toLocaleString()} SM needed, ${treasurySM.toLocaleString()} SM available).`
  };
}

export function orderGrainImport(economy, tonnes = 350, state = null) {
  const preview = previewGrainImportOrder(economy, tonnes, state);
  if (!preview.ok) {
    return {
      ok: false,
      tonnes: preview.effectiveTonnes,
      costSM: preview.costSM,
      blockaded: preview.allBlockaded,
      message: preview.reason || 'Grain order could not be executed.'
    };
  }
  economy.treasurySM -= preview.costSM;
  economy.pendingGrainImportsT += preview.effectiveTonnes;
  return {
    ok: true,
    tonnes: preview.effectiveTonnes,
    costSM: preview.costSM,
    blockaded: preview.allBlockaded,
    unitPrice: preview.unitPrice,
    message: preview.allBlockaded
      ? `Major grain corridors blockaded — smuggled ${preview.effectiveTonnes} t mule-train grain via mountain tracks (${preview.costSM.toLocaleString()} SM at 1.65× emergency tariff).`
      : `Contracted ${preview.effectiveTonnes} t grain from Goldmere via Frostgate Exchange Yard (${preview.costSM.toLocaleString()} SM).`
  };
}

/**
 * Compute authoritative net fiscal position from treasurySM and debtSM without double-counting.
 * - When treasurySM >= 0: net position is treasurySM - debtSM.
 * - When treasurySM < 0: the negative balance already reflects deficit; true liability is max(debtSM, |treasurySM|).
 */
export function getNetTreasuryPosition(economy) {
  if (!economy) return 0;
  const t = Math.round(Number(economy.treasurySM || 0));
  const d = Math.max(0, Math.round(Number(economy.debtSM || 0)));
  if (t < 0) {
    return -Math.max(d, Math.abs(t));
  }
  return t - d;
}

/**
 * Synchronize net treasurySM and debtSM after any fiscal change.
 * Guarantees debtSM is NEVER silently reduced when treasurySM < 0 and debtSM > |treasurySM|.
 */
export function reconcileTreasuryAndDebt(economy) {
  if (!economy) return 0;
  const currentTreasury = Math.round(Number(economy.treasurySM || 0));
  const currentDebt = Math.max(0, Math.round(Number(economy.debtSM || 0)));

  if (currentTreasury < 0) {
    const unifiedDebt = Math.max(currentDebt, Math.abs(currentTreasury));
    economy.debtSM = unifiedDebt;
    economy.treasurySM = -unifiedDebt;
    return -unifiedDebt;
  }
  economy.treasurySM = currentTreasury;
  economy.debtSM = currentDebt;
  return currentTreasury - currentDebt;
}

/**
 * Apply a signed Silver Mark delta while preserving exact treasury/debt accounting.
 * Deductions against an insolvent state increase debtSM; credits reduce debtSM first before building positive cash.
 */
export function applyTreasuryDelta(economy, deltaSM) {
  if (!economy) return 0;
  const delta = Math.round(Number(deltaSM || 0));
  const t = Math.round(Number(economy.treasurySM || 0));
  const d = Math.max(0, Math.round(Number(economy.debtSM || 0)));

  if (t < 0) {
    const netAfter = -Math.max(d, Math.abs(t)) + delta;
    if (netAfter >= 0) {
      economy.treasurySM = netAfter;
      economy.debtSM = 0;
    } else {
      economy.treasurySM = netAfter;
      economy.debtSM = Math.abs(netAfter);
    }
    return netAfter;
  }

  // Solvent cash >= 0 (possibly with separate legacy debtSM > 0)
  const cashAfter = t + delta;
  if (cashAfter >= 0) {
    economy.treasurySM = cashAfter;
    economy.debtSM = d;
    return cashAfter - d;
  }
  // Cash crossed below 0: roll new shortfall into existing debtSM
  const totalDebt = d + Math.abs(cashAfter);
  economy.treasurySM = -totalDebt;
  economy.debtSM = totalDebt;
  return -totalDebt;
}

/**
 * Daily midnight economy tick:
 * - Explicit granary inventory ledger (opening + localProduction - consumption - spoilage + importDelivery - capLoss === closing)
 * - Staged famine pressure & gradual recovery
 * - Road cart throughput adjustment by season, Rimegate crews, trade corridor status & Frostgate/Blackthorne siege status
 * - Construction queue countdown & authoritative building effects
 * - Dynamic Goldmere/Ironvale commodity pricing
 */
export function tickEconomyDaily(economy, logistics, isWinter, rng, state = null) {
  const events = [];
  ensureCivicOccupationState(economy);
  ensureCompletedBuildingIds(economy);
  recalculateBudgetProjection(economy, logistics, null, state?.academy || null);

  // Sync passive completed building bonuses onto logistics if completed prior to this tick
  if (hasCompletedBuilding(economy, 'signal_beacon') && logistics?.domainForces) {
    economy.signalTowerBonusPct = 35;
    logistics.domainForces.signalSightBonusPct = 35;
  }
  if (hasCompletedBuilding(economy, 'herb_infirmary') && logistics?.blackBanner) {
    economy.infirmaryBonusPct = 40;
    logistics.blackBanner.infirmaryRecoveryBonusPct = 40;
  }
  if (hasCompletedBuilding(economy, 'banner_barracks') && logistics?.blackBanner) {
    economy.bannerTrainingBonus = true;
    logistics.blackBanner.musterSpeedBonusPct = 15;
    logistics.blackBanner.tacticalDisciplineBonus = 0.08;
  }

  // Authoritative daily granary transition (shared with compute30DayForecast)
  const step = computeDailyGranaryTransition(economy, logistics, isWinter, state ? { state } : {});
  economy.grainStoresT = step.closingT;
  economy.pendingGrainImportsT = step.remainingPendingImportsT;
  economy.lastGranaryLedger = {
    openingT: step.openingT,
    localProductionT: step.localProductionT,
    civilianConsumptionT: step.civilianConsumptionT,
    spoilageT: step.spoilageT,
    unmetDemandT: step.unmetDemandT,
    importDeliveryT: step.importDeliveryT,
    capacityCapLossT: step.capacityCapLossT,
    closingT: step.closingT,
    corridorFlow: step.corridorFlow,
    siegeThrottled: step.siegeThrottled,
    effectiveCarts: step.effectiveCarts,
    depotMilitaryResupplyT: step.depotMilitaryResupplyT,
    fieldMilitaryBurnDailyT: step.militaryBannerDailyT
  };

  // Staged famine pressure & gradual recovery
  economy.famineDays = Number(economy.famineDays || 0);
  if (economy.grainStoresT <= 0) {
    economy.famineDays = Number((economy.famineDays + 1).toFixed(2));
    economy.famineStage = economy.famineDays >= 7 ? 'famine' : 'shortage';
    const satHit = economy.famineStage === 'famine' ? 3 : 2;
    for (const pop of (economy.pops || [])) {
      pop.satisfaction = Math.max(10, pop.satisfaction - satHit);
    }
    if (logistics?.blackBanner) {
      const atKeepDepot = (state?.logistics?.playerParty?.locationId || 'blackthorne_keep') === 'blackthorne_keep';
      const moraleFloor = atKeepDepot ? 20 : 12;
      logistics.blackBanner.morale = Math.max(moraleFloor, (logistics.blackBanner.morale ?? 90) - (atKeepDepot ? 1 : 2));
    }
  } else if (economy.grainStoresT < 250) {
    economy.famineDays = Math.max(0, Number((economy.famineDays - 0.25).toFixed(2)));
    economy.famineStage = 'rationing';
    if (economy.grainStoresT < 120) {
      for (const pop of (economy.pops || [])) {
        pop.satisfaction = Math.max(12, pop.satisfaction - 1);
      }
    }
  } else if (economy.grainStoresT < 600) {
    economy.famineDays = Math.max(0, Number((economy.famineDays - 0.5).toFixed(2)));
    economy.famineStage = 'strain';
  } else {
    economy.famineDays = Math.max(0, Number((economy.famineDays - 1).toFixed(2)));
    economy.famineStage = economy.famineDays > 0 ? 'recovering' : 'none';
  }

  // Fodder consumption & grazing
  const fodderDelta = isWinter ? -9.5 : 4.2;
  economy.fodderStoresT = Math.max(0, Math.min(2800, economy.fodderStoresT + fodderDelta));

  // Aliya's Auto-Grain Import Delegation (uses unified 30-day forecast & respects live corridor blockades via state)
  const fcAfterStep = compute30DayForecast(economy, logistics, isWinter);
  const emergencyGrainThreshold = economy.grainStoresT < 700 || (fcAfterStep.daysUntilGrainDeficit !== null && fcAfterStep.daysUntilGrainDeficit <= 28);
  const minWorkingCashSM = emergencyGrainThreshold ? 800 : 5000;
  const targetOrderT = emergencyGrainThreshold ? 450 : 350;
  if (
    economy.delegations.aliyaAutoGrain &&
    (economy.grainStoresT < 1650 || (fcAfterStep.daysUntilGrainDeficit !== null && fcAfterStep.daysUntilGrainDeficit <= 50)) &&
    economy.pendingGrainImportsT < 350 &&
    economy.treasurySM > minWorkingCashSM
  ) {
    const res = orderGrainImport(economy, targetOrderT, state);
    if (res.ok) events.push(`Grand Duchess Aliya executed standing granary contract: ${res.message}`);
  } else if (
    economy.delegations.aliyaAutoGrain &&
    economy.grainStoresT < 120 &&
    economy.fodderStoresT >= 320 &&
    economy.pendingGrainImportsT < 120
  ) {
    const cull = executeEmergencyGrainOrder(economy, 'winter_herd_culling', state);
    if (cull.ok) events.push(`Grand Duchess Aliya enacted emergency granary triage: ${cull.message}`);
  }

  // Update 8 active regional commodity market baskets by seasonal demand, corridor flow, scarcity & diplomatic pacts
  updateCommodityMarketBaskets(economy, logistics, isWinter, rng, state);

  // Fallback baseline price initialization if Living Realm pass has not yet run today
  if (!Number.isFinite(economy.marketHistory?.goldmereGrainPrice)) {
    const winterGrainBump = isWinter ? 1.24 : 0.96;
    const jitter = 0.95 + rng() * 0.1;
    economy.prices.grain = Math.max(12, Math.min(34, Math.round(18 * winterGrainBump * jitter)));
    economy.marketHistory.goldmereGrainPrice = economy.prices.grain;
  }
  if (!Number.isFinite(economy.marketHistory?.ironvaleSteelPrice)) {
    economy.prices.smelted_steel = Math.max(52, Math.min(96, Math.round(68 * (0.94 + rng() * 0.14))));
    economy.marketHistory.ironvaleSteelPrice = economy.prices.smelted_steel;
  }

  // Construction progress
  for (let i = economy.constructionQueue.length - 1; i >= 0; i--) {
    const item = economy.constructionQueue[i];
    item.daysRemaining--;
    if (item.daysRemaining <= 0) {
      applyCompletedBuildingEffects(economy, logistics, item.id);
      events.push(`Construction completed: ${item.name} (${item.effect}).`);
      economy.constructionQueue.splice(i, 1);
    }
  }

  return events;
}

/**
 * Weekly workforce & mine/quarry/mill receipt pulse.
 * Authoritative weekly deduction of reservist labor loss; recorded on economy.monthlyLaborDeductedSM
 * so tickEconomyMonthly() never double-deducts the same workforce penalty.
 * Allows treasurySM to enter deficit and records unpaid shortfalls in debtSM rather than silently clamping to 0.
 */
export function tickEconomyWeekly(economy, logistics, academy = null) {
  const proj = recalculateBudgetProjection(economy, logistics, null, academy);
  if (logistics?.equipment) {
    const baseWeeklyIronT = hasCompletedBuilding(economy, 'ironvein_sluice') ? 0.65 : 0.35;
    const laborMult = Math.max(0.5, 1 - (proj.penaltyPct || 0) / 100);
    const smeltedT = Number((baseWeeklyIronT * laborMult).toFixed(2));
    logistics.equipment.ironRepairStockT = Number(Math.min(180, (logistics.equipment.ironRepairStockT || 0) + smeltedT).toFixed(2));
  }
  if (proj.called > 0 && proj.weeklyLaborLossSM > 0) {
    applyTreasuryDelta(economy, -proj.weeklyLaborLossSM);
    economy.monthlyLaborDeductedSM = (economy.monthlyLaborDeductedSM || 0) + proj.weeklyLaborLossSM;
    return `Weekly Workforce Assize: ${proj.called.toLocaleString()} mobilized reservists reduced mine, quarry & mill receipts by -${proj.penaltyPct}% (-${proj.weeklyLaborLossSM.toLocaleString()} SM this week).`;
  }
  return null;
}

/**
 * Monthly budget reconciliation (137,000 SM annual receipts vs 132,000 SM spending baseline).
 * Credits back any weeklyLaborLossSM already deducted during the month so reservist labor cost is counted exactly once.
 * Enforces a single unified treasury/debt model:
 *   - Never overwrites or shrinks existing debtSM when treasurySM < 0 and debtSM > |treasurySM|.
 *   - Accrues 3% monthly interest strictly on actual outstanding debt principal.
 *   - Retires debt out of positive cash surplus cleanly without double-counting.
 */
export function tickEconomyMonthly(economy, logistics, academy = null) {
  const proj = recalculateBudgetProjection(economy, logistics, null, academy);
  const alreadyDeducted = Number(economy.monthlyLaborDeductedSM || 0);
  economy.monthlyLaborDeductedSM = 0;
  const rawMonthlyNet = Math.round((proj.annualReceipts - proj.annualSpending) / 12);
  // Candidate instruction is already paid as a weekly treasury debit. Keep its
  // annualized amount in the budget projection and reverse the full forecast share
  // at month-end, so the same projected expense is not charged a second time.
  const academyTrainingDirectDebitOffsetSM = Math.round(Number(proj.annualAcademyTrainingSM || 0) / 12);
  const monthlyNet = rawMonthlyNet + alreadyDeducted + academyTrainingDirectDebitOffsetSM;
  economy.lastMonthlyNetSM = rawMonthlyNet;

  // Monthly Infirmary supply resupply if Blackthorn Infirmary Expansion is completed
  if (hasCompletedBuilding(economy, 'herb_infirmary') && logistics?.blackBanner) {
    logistics.blackBanner.medicineChests = Math.min(48, (logistics.blackBanner.medicineChests || 18) + 4);
  }

  const t0 = Math.round(Number(economy.treasurySM || 0));
  const d0 = Math.max(0, Math.round(Number(economy.debtSM || 0)));
  const startingPrincipalDebt = t0 < 0 ? Math.max(d0, Math.abs(t0)) : d0;
  const startingNet = t0 < 0 ? -startingPrincipalDebt : (t0 - d0);

  const postNetBeforeInterest = startingNet + monthlyNet;
  const interestBase = Math.max(
    startingPrincipalDebt,
    postNetBeforeInterest < 0 ? Math.abs(postNetBeforeInterest) : 0
  );
  const interestSM = interestBase > 0 ? Math.max(1, Math.round(interestBase * 0.03)) : 0;
  const finalNet = postNetBeforeInterest - interestSM;

  if (finalNet >= 0) {
    economy.treasurySM = finalNet;
    economy.debtSM = 0;
  } else {
    economy.treasurySM = finalNet;
    economy.debtSM = Math.abs(finalNet);
  }
  economy.lastMonthlyInterestSM = interestSM;
  economy.lastMonthlyReconciliation = {
    startingNet,
    startingPrincipalDebt,
    rawMonthlyNet,
    appliedNet: monthlyNet,
    academyTrainingDirectDebitOffsetSM,
    interestSM,
    closingTreasurySM: economy.treasurySM,
    closingDebtSM: economy.debtSM
  };

  // Monthly tax, winter-granary, and fiscal insolvency confidence check
  const grainOk = economy.grainStoresT > 800;
  const insolventPenalty = (economy.treasurySM < 0 || economy.debtSM > 0) ? -2 : 0;
  const satDelta = (economy.taxRatePct <= 10 ? 1 : -1) + (grainOk ? 0 : -2) + insolventPenalty;
  if (satDelta !== 0) {
    for (const pop of economy.pops) {
      pop.satisfaction = Math.max(10, Math.min(98, pop.satisfaction + satDelta));
    }
  }
  if ((economy.treasurySM < -5000 || economy.debtSM > 5000) && logistics?.blackBanner) {
    logistics.blackBanner.morale = Math.max(20, (logistics.blackBanner.morale ?? 90) - 3);
  }

  const debtClause = economy.debtSM > 0 ? ` · Debt: ${economy.debtSM.toLocaleString()} SM (Interest -${interestSM.toLocaleString()} SM)` : '';
  const academyOffsetClause = academyTrainingDirectDebitOffsetSM > 0
    ? ` · Academy instruction forecast share ${academyTrainingDirectDebitOffsetSM.toLocaleString()} SM excluded from monthly debit (instruction is paid weekly)`
    : '';
  return `Monthly Domain Ledger reconciled: ${rawMonthlyNet >= 0 ? '+' : ''}${rawMonthlyNet.toLocaleString()} SM (Treasury: ${economy.treasurySM.toLocaleString()} SM${debtClause}${proj.penaltyPct > 0 ? ` · Reservist Labor Penalty -${proj.penaltyPct}%` : ''}${academyOffsetClause}).`;
}

/**
 * Trace the complete causal chain behind Domain grain conditions:
 * root cause -> earliest/most-strained settlements -> market price impact -> treasury impact -> actionable remedies.
 */
export function traceGrainEconomics(state) {
  const eco = state?.economy;
  const log = state?.logistics;
  const lr = state?.livingRealm;
  if (!eco) return null;

  const isWinter = Boolean(state?.weather?.isWinter);
  const forecast = compute30DayForecast(eco, log, isWinter);
  const routes = lr?.tradeRoutes || [];
  const grainRoutes = routes.filter(r => r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate'))));
  const allGrainBlocked = grainRoutes.length > 0 && grainRoutes.every(r => r.status === 'blockaded' || (r.currentFlowRatio ?? 1) <= 0.15);
  const disruptedRoutes = routes
    .filter(r => r.status === 'blockaded' || r.status === 'disrupted' || (r.currentFlowRatio ?? 1) < 0.7)
    .map(r => ({
      id: r.id,
      name: r.name,
      status: r.status,
      flowPct: Math.round((r.currentFlowRatio ?? 1) * 100),
      reason: r.disruptionReason || 'Corridor pressure'
    }));

  const affectedSettlements = Object.values(lr?.settlementStates || {})
    .filter(st => (st.scarcityLevel || 0) >= 18 || (st.foodBalanceT || 0) < 0)
    .sort((a, b) => (b.scarcityLevel || 0) - (a.scarcityLevel || 0))
    .slice(0, 5)
    .map(st => ({
      id: st.id,
      name: st.name || st.id,
      polityId: st.polityId || null,
      scarcityLevel: Math.round(st.scarcityLevel || 0),
      unrest: Math.round(st.unrest || 0),
      foodBalanceT: Number((st.foodBalanceT || 0).toFixed(1))
    }));

  const causeLabels = {
    active_siege: 'Active siege throttling Frostgate/depot grain deliveries',
    corridor_blockade: 'Disrupted or blockaded Goldmere grain corridors restricting caravan flow',
    harvest_failure: 'Regional harvest shock reducing local Domain grain output',
    winter_seasonal_deficit: 'Winter harvest drop (0.18×) and snow-restricted road cart capacity',
    military_mobilization: 'Supplemental garrison/reservist rations adding daily granary draw',
    structural_import_dependence: 'Structural mountain-domain harvest deficit requiring Goldmere grain contracts',
    none: 'Granaries and corridors balanced under current conditions'
  };

  const hasCriticalBlockade = grainRoutes.some(r => r.status === 'blockaded' || r.status === 'disrupted' || (r.currentFlowRatio ?? 1) < 0.7);
  const effectivePrimaryCause = forecast.primaryShortageCause === 'active_siege'
    ? 'active_siege'
    : (hasCriticalBlockade
        ? 'corridor_blockade'
        : forecast.primaryShortageCause);

  const grainBasket = eco.marketBaskets?.grain || null;
  const baseSpotPrice = eco.marketHistory?.goldmereGrainPrice || grainBasket?.spotPrice || 18;
  const corridorFlowRatio = grainRoutes.length
    ? grainRoutes.reduce((acc, r) => acc + (r.currentFlowRatio ?? 1), 0) / grainRoutes.length
    : 1;
  const blockadePressurePct = hasCriticalBlockade
    ? Math.max(8, Math.round((1 - Math.min(1, corridorFlowRatio)) * 65))
    : 0;
  const spotPrice = Math.round(baseSpotPrice * (1 + blockadePressurePct / 100));
  const spotPremiumPct = Math.max(0, Math.round(((spotPrice - 18) / 18) * 100));
  const orderTonnes = allGrainBlocked ? 120 : 350;
  const orderCostSM = Math.round(orderTonnes * spotPrice * (allGrainBlocked ? 1.65 : 1));
  const blockadeTariffLossDailySM = disruptedRoutes.reduce(
    (sum, r) => sum + Math.round((1 - Math.min(1, r.flowPct / 100)) * 280),
    0
  );

  const remedies = [];
  if (forecast.shortageAttribution?.siegeThrottled) {
    remedies.push({
      id: 'relieve_siege',
      label: 'Relieve the besieged Domain crossing',
      effect: 'Restores blocked Frostgate wagon deliveries and cuts siege price pressure.'
    });
  }
  if (disruptedRoutes.length > 0) {
    remedies.push({
      id: 'restore_corridor',
      label: `Restore flow on ${disruptedRoutes[0].name} (${disruptedRoutes[0].flowPct}% flow)`,
      effect: 'Lifts blockade tariffs and restores full daily cart throughput.'
    });
  }
  if ((eco.grainStoresT || 0) < 1500 && (eco.treasurySM || 0) >= orderCostSM) {
    remedies.push({
      id: 'import_grain',
      label: allGrainBlocked
        ? `Smuggle ${orderTonnes} t emergency grain (${orderCostSM.toLocaleString()} SM at 1.65× tariff)`
        : `Contract ${orderTonnes} t Goldmere grain (${orderCostSM.toLocaleString()} SM)`,
      effect: `Queues +${orderTonnes} t into Frostgate Exchange Yard transit.`
    });
  }
  if ((log?.domainForces?.reservistsCalled || 0) > 0) {
    remedies.push({
      id: 'stand_down_reservists',
      label: `Stand down ${log.domainForces.reservistsCalled.toLocaleString()} mobilized reservists`,
      effect: `Removes -${Number(eco.activeLaborPenaltyPct || 0).toFixed(1)}% workforce penalty and supplemental garrison ration draw.`
    });
  }
  if (!remedies.length) {
    remedies.push({
      id: 'maintain_reserves',
      label: 'Maintain 1,600+ t winter granary buffer before Deep Winter',
      effect: 'Protects against sudden snow closures or Goldmere embargoes.'
    });
  }

  return {
    primaryCause: effectivePrimaryCause,
    causeLabel: causeLabels[effectivePrimaryCause] || causeLabels.none,
    shortageRisk: forecast.shortageRisk,
    granaryStoresT: Math.round(eco.grainStoresT || 0),
    granaryCapacityT: eco.grainCapacityT || 2600,
    pendingImportsT: Math.round(eco.pendingGrainImportsT || 0),
    netDailyGrainT: forecast.netDailyGrainT,
    daysUntilGrainDeficit: forecast.daysUntilGrainDeficit,
    disruptedRoutes,
    affectedSettlements,
    priceImpact: {
      grainSpotPrice: spotPrice,
      goldmereGrainPriceSM: spotPrice,
      spotPremiumPct,
      grainChangePct: grainBasket?.changePct ?? blockadePressurePct,
      supplyIndex: grainBasket?.supplyIndex ?? Math.round(corridorFlowRatio * 100),
      drivers: grainBasket?.drivers ? [...grainBasket.drivers] : (hasCriticalBlockade ? ['Corridor blockade restricting grain caravans'] : ['Normal open-season equilibrium'])
    },
    treasuryImpact: {
      treasurySM: Math.round(eco.treasurySM || 0),
      debtSM: Math.round(eco.debtSM || 0),
      dailyCashDeltaSM: forecast.dailyCashDeltaSM,
      nextImportTonnes: orderTonnes,
      nextImportCostSM: orderCostSM,
      blockadeTariffActive: allGrainBlocked || hasCriticalBlockade,
      blockadeTariffLossDailySM
    },
    remedies
  };
}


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

export function createInitialEconomyState() {
  const prices = {};
  for (const item of [...COMMODITIES.raw, ...COMMODITIES.crafted]) {
    prices[item.id] = item.basePrice;
  }

  return {
    treasurySM: CANON_ANCHORS.startingCashReserveSM, // 38,500 SM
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
      ironvaleSteelPrice: 68
    },
    buildingsCompleted: ['Winter Reserve Granaries', 'Frostgate Gateworks', 'Great Survey Archive', 'Garamov Mint'],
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
    lastMonthlyNetSM: Math.round(5000 / 12)
  };
}

/**
 * Compute proportional Domain workforce penalty when emergency reservists (0–1,800) are called away
 * from surveyed mines, quarries, and timber mills (up to -22% at 1,800 reservists).
 */
export function computeReservistLaborPenalty(logistics) {
  const maxRes = Number(logistics?.domainForces?.reservistsMax || 1800);
  const called = Math.max(0, Math.min(maxRes, Number(logistics?.domainForces?.reservistsCalled || 0)));
  const penaltyRatio = (called / 1800) * 0.22;
  const penaltyPct = Math.round(penaltyRatio * 1000) / 10;
  const multiplier = Math.max(0.78, 1 - penaltyRatio);
  return { called, penaltyRatio, penaltyPct, multiplier };
}

/**
 * Recalculate annual & weekly SM receipts and spending accounting for active reservist workforce penalty
 * and live ProvinceGraph trade corridor integrity.
 */
export function recalculateBudgetProjection(economy, logistics) {
  const penalty = computeReservistLaborPenalty(logistics);
  const taxMult = (economy.taxRatePct || 10) / 10;
  const tollMult = (economy.cargoTollPct || 3) / 3;
  const tradeFlowMult = Number.isFinite(economy.tradeFlowMultiplier)
    ? Math.max(0.25, Math.min(1.15, economy.tradeFlowMultiplier))
    : 1.0;
  const baseMineQuarryMillSM = (economy.revenueBreakdown.mineRoyalties || 34250) + (economy.revenueBreakdown.forestryMills || 19180);
  const penalizedMineQuarryMillSM = Math.round(baseMineQuarryMillSM * penalty.multiplier);
  const annualLaborLossSM = Math.max(0, baseMineQuarryMillSM - penalizedMineQuarryMillSM);
  const weeklyLaborLossSM = Math.round(annualLaborLossSM / 52);

  const annualReceipts = Math.round(
    economy.revenueBreakdown.landHearth * taxMult +
    penalizedMineQuarryMillSM +
    economy.revenueBreakdown.tradeCrossings * tollMult * tradeFlowMult +
    economy.revenueBreakdown.courtMintFees +
    economy.revenueBreakdown.grantsIndemnities +
    economy.revenueBreakdown.miscRents
  );

  const reservistExtraSpend = penalty.called * 12;
  const annualSpending = Math.round(
    economy.spendingBreakdown.blackBanner +
    economy.spendingBreakdown.domainForces +
    economy.spendingBreakdown.roadsMines +
    economy.spendingBreakdown.importsReserves +
    economy.spendingBreakdown.civilCourts +
    economy.spendingBreakdown.archivesDiplomacy +
    reservistExtraSpend
  );

  economy.activeLaborPenaltyPct = penalty.penaltyPct;
  economy.weeklyLaborLossSM = weeklyLaborLossSM;
  economy.annualReceiptsSM = annualReceipts;
  economy.annualSpendingSM = annualSpending;
  economy.weeklyReceiptsSM = Math.round(annualReceipts / 52);

  return {
    ...penalty,
    annualLaborLossSM,
    weeklyLaborLossSM,
    annualReceipts,
    annualSpending,
    weeklyReceiptsSM: economy.weeklyReceiptsSM
  };
}

export function getTotalDomainPopulation(economy) {
  return economy.pops.reduce((sum, p) => sum + p.count, 0);
}

export function queueBuilding(economy, buildingId) {
  const bp = BUILDING_CATALOG.find(b => b.id === buildingId);
  if (!bp) return { ok: false, message: 'Unknown building project.' };
  if (economy.buildingsCompleted.includes(bp.name)) {
    return { ok: false, message: `${bp.name} is already completed.` };
  }
  if (economy.constructionQueue.some(q => q.id === bp.id)) {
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

export function orderGrainImport(economy, tonnes = 350) {
  const unitPrice = economy.marketHistory.goldmereGrainPrice || 18;
  const costSM = Math.round(tonnes * unitPrice);
  if (economy.treasurySM < costSM) {
    return { ok: false, message: `Insufficient funds for ${tonnes} t Goldmere grain (${costSM.toLocaleString()} SM needed).` };
  }
  economy.treasurySM -= costSM;
  economy.pendingGrainImportsT += tonnes;
  return { ok: true, message: `Contracted ${tonnes} t grain from Goldmere via Frostgate Exchange Yard (${costSM.toLocaleString()} SM).` };
}

/**
 * Daily midnight economy tick:
 * - Domain civilian grain & livestock fodder consumption
 * - Construction queue countdown
 * - Road cart throughput adjustment by season
 * - Dynamic Goldmere/Ironvale commodity pricing
 */
export function tickEconomyDaily(economy, logistics, isWinter, rng) {
  const events = [];
  recalculateBudgetProjection(economy, logistics);

  // Daily civilian grain consumption (6,200 t/yr = ~17.0 t/day; local harvest supplies ~62% in open season, 18% in winter)
  const dailyNeedT = economy.annualGrainNeedT / 365;
  const localProductionT = isWinter ? dailyNeedT * 0.18 : dailyNeedT * 0.62;
  // Granary storage spoilage (~0.08% daily in winter/damp unless mitigated by Winter Reserve Granary Vault)
  const hasGranaryVault = Array.isArray(economy.buildingsCompleted) && economy.buildingsCompleted.some(b => /granary/i.test(b));
  const spoilageRate = hasGranaryVault ? 0.0002 : (isWinter ? 0.0008 : 0.0004);
  const dailySpoilageT = Number((economy.grainStoresT * spoilageRate).toFixed(2));
  const netGrainDelta = localProductionT - dailyNeedT - dailySpoilageT;
  economy.grainStoresT = Math.max(0, Math.min(economy.grainCapacityT, economy.grainStoresT + netGrainDelta));

  // Fodder consumption & grazing
  const fodderDelta = isWinter ? -9.5 : 4.2;
  economy.fodderStoresT = Math.max(0, Math.min(2800, economy.fodderStoresT + fodderDelta));

  // Deliver contracted grain imports gradually respecting road cart capacity (0.8 t/cart), winter snows, AND live trade corridor throughput
  const corridorFlow = Math.max(0.15, Math.min(1.0, Number(economy.tradeFlowMultiplier ?? 1.0)));
  const seasonalCarts = isWinter
    ? Math.round(economy.roadCartCapacityDay * 0.35)
    : economy.roadCartCapacityDay;
  const effectiveCarts = Math.max(2, Math.round(seasonalCarts * corridorFlow));
  if (economy.pendingGrainImportsT > 0) {
    const delivered = Math.min(economy.pendingGrainImportsT, Number((effectiveCarts * 0.8).toFixed(1)));
    economy.pendingGrainImportsT = Math.max(0, Number((economy.pendingGrainImportsT - delivered).toFixed(1)));
    economy.grainStoresT = Math.min(economy.grainCapacityT, Number((economy.grainStoresT + delivered).toFixed(1)));
  }

  // Aliya's Auto-Grain Import Delegation (keeps reserves healthy above 1,350 t)
  if (economy.delegations.aliyaAutoGrain && economy.grainStoresT < 1350 && economy.pendingGrainImportsT < 100 && economy.treasurySM > 9000) {
    const res = orderGrainImport(economy, 300);
    if (res.ok) events.push(`Grand Duchess Aliya executed standing granary contract: ${res.message}`);
  }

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
      economy.buildingsCompleted.push(item.name);
      if (item.id === 'granary_vault') economy.grainCapacityT += 350;
      if (item.id === 'rimegate_crews') economy.roadCartCapacityDay = Math.min(180, economy.roadCartCapacityDay + 25);
      if (item.id === 'mint_scales') economy.revenueBreakdown.courtMintFees += 1800;
      if (item.id === 'ironvein_sluice') economy.revenueBreakdown.mineRoyalties = Math.round(economy.revenueBreakdown.mineRoyalties * 1.18);
      if (item.id === 'exchange_yard') economy.revenueBreakdown.tradeCrossings = Math.round(economy.revenueBreakdown.tradeCrossings * 1.14);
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
 */
export function tickEconomyWeekly(economy, logistics) {
  const proj = recalculateBudgetProjection(economy, logistics);
  if (proj.called > 0 && proj.weeklyLaborLossSM > 0) {
    economy.treasurySM = Math.max(0, economy.treasurySM - proj.weeklyLaborLossSM);
    economy.monthlyLaborDeductedSM = (economy.monthlyLaborDeductedSM || 0) + proj.weeklyLaborLossSM;
    return `Weekly Workforce Assize: ${proj.called.toLocaleString()} mobilized reservists reduced mine, quarry & mill receipts by -${proj.penaltyPct}% (-${proj.weeklyLaborLossSM.toLocaleString()} SM this week).`;
  }
  return null;
}

/**
 * Monthly budget reconciliation (137,000 SM annual receipts vs 132,000 SM spending baseline).
 * Credits back any weeklyLaborLossSM already deducted during the month so reservist labor cost is counted exactly once.
 */
export function tickEconomyMonthly(economy, logistics) {
  const proj = recalculateBudgetProjection(economy, logistics);
  const alreadyDeducted = Number(economy.monthlyLaborDeductedSM || 0);
  economy.monthlyLaborDeductedSM = 0;
  const rawMonthlyNet = Math.round((proj.annualReceipts - proj.annualSpending) / 12);
  const monthlyNet = rawMonthlyNet + alreadyDeducted;
  economy.lastMonthlyNetSM = rawMonthlyNet;
  economy.treasurySM = Math.max(0, economy.treasurySM + monthlyNet);

  // Monthly tax & winter-granary fiscal confidence check (bounded so daily unrest coupling doesn't double-penalize)
  const grainOk = economy.grainStoresT > 800;
  const satDelta = (economy.taxRatePct <= 10 ? 1 : -1) + (grainOk ? 0 : -2);
  if (satDelta !== 0) {
    for (const pop of economy.pops) {
      pop.satisfaction = Math.max(20, Math.min(98, pop.satisfaction + satDelta));
    }
  }

  return `Monthly Domain Ledger reconciled: ${rawMonthlyNet >= 0 ? '+' : ''}${rawMonthlyNet.toLocaleString()} SM (Treasury: ${economy.treasurySM.toLocaleString()} SM${proj.penaltyPct > 0 ? ` · Reservist Labor Penalty -${proj.penaltyPct}%` : ''}).`;
}

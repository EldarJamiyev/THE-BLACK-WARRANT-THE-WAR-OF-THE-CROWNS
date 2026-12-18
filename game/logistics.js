/**
 * Module 4 & Stage 2: Logistics, Black Banner Muster, Supply Physics & 3-Outfit Paper-Doll
 * Strictly enforces the three separate military systems:
 *   1. Black Banner: 1,000 sworn (5 × 160 field + 200 central cadre; readiness 420/24h, 650/72h, 800/7d)
 *   2. Domain Permanent Territorial Security: 700 permanent + 1,200–1,800 emergency reservists
 *   3. Garam Imperial Army: 26,000–32,000 under King Rovan III / Grand Constable Hadran Keld (separate!)
 */

import { CANON_ANCHORS } from './canon-data.js';
import { getPeakWorldPresence } from './eldar-sovereign-canon.js';

export const MARCH_RATES_KM_DAY = Object.freeze({
  courier: 55,
  vanguard_420: 36,
  field_force_800: 26,
  imperial_column: 16,
  caravan: 24
});

export const OUTFITS = Object.freeze({
  war_harness: {
    id: 'war_harness',
    name: 'Black Warrant War Harness',
    shortName: 'War Harness',
    armor: 92,
    legalStandingBonus: 0,
    coldAttritionMult: 1.0,
    courtAllowed: false,
    description: 'Blackened plate & Nightfall blade. Maximum personal combat resilience; barred in neutral royal courts.'
  },
  court_regalia: {
    id: 'court_regalia',
    name: 'Sovereign Court Regalia',
    shortName: 'Court Regalia',
    armor: 10,
    legalStandingBonus: 15,
    coldAttritionMult: 1.25,
    courtAllowed: true,
    description: 'Heraldic velvet, Compact seal chain & silver clasp. +15% Legal Standing & Elector persuasion; zero combat armor.'
  },
  winter_cloak: {
    id: 'winter_cloak',
    name: 'Frontier Winter Cloak',
    shortName: 'Winter Cloak',
    armor: 44,
    legalStandingBonus: 4,
    coldAttritionMult: 0.5,
    courtAllowed: true,
    description: 'Fur-lined alpine harness built for Night\'s Crown (5,460 m). -50% mountain cold attrition.'
  }
});

export const FRIENDLY_DEPOTS = Object.freeze(new Set([
  'blackthorne_keep',
  'blackthorne_ward',
  'frostgate',
  'ironvein',
  'grimwater',
  'greybridge',
  'thornwell',
  'north_watch',
  'high_crag_quarry',
  'deepvein_camp'
]));

/**
 * Dynamic friendly supply depot resolver honoring live territorial annexations & enemy occupations.
 */
export function resolveFriendlyDepots(state, playerPolityId = 'garamov_domain') {
  const lrSeats = state?.livingRealm?.settlementStates;
  const tcSeats = state?.territorialControl?.settlements;
  const depots = new Set();
  if (lrSeats && typeof lrSeats === 'object' && Object.keys(lrSeats).length > 0) {
    for (const [seatId, rec] of Object.entries(lrSeats)) {
      if (!rec) continue;
      const effective = rec.occupation?.occupierPolityId || rec.controllerPolityId || rec.ownerPolityId;
      if (effective === playerPolityId) depots.add(seatId);
    }
  } else if (tcSeats && typeof tcSeats === 'object' && Object.keys(tcSeats).length > 0) {
    for (const [seatId, rec] of Object.entries(tcSeats)) {
      if (!rec) continue;
      const effective = rec.occupierPolityId || rec.sovereignPolityId;
      if (effective === playerPolityId) depots.add(seatId);
    }
  } else {
    return new Set(FRIENDLY_DEPOTS);
  }
  if (depots.size === 0) {
    for (const id of FRIENDLY_DEPOTS) depots.add(id);
  }
  return depots;
}

/**
 * Reconcile the 5 Black Banner field companies (c1..c5, 160 max each = 800 field billets)
 * and the 200-strong central cadre with aggregate totalSworn, permanentDeaths, wounded, and mobilizedStrength.
 */
export function reconcileBlackBannerCompanies(bb) {
  if (!bb || !Array.isArray(bb.companies) || bb.companies.length === 0) return bb;
  const cadreMax = CANON_ANCHORS.blackBannerCentralCadre; // 200
  const maxSworn = CANON_ANCHORS.blackBannerSworn; // 1000
  bb.permanentDeaths = Math.max(0, Math.min(800, Math.round(bb.permanentDeaths || 0)));
  bb.totalSworn = Math.max(cadreMax, maxSworn - bb.permanentDeaths);
  bb.centralCadre = cadreMax;
  bb.fieldBillets = Math.max(0, bb.totalSworn - cadreMax);
  bb.wounded = Math.max(0, Math.min(bb.totalSworn - 40, Math.round(bb.wounded || 0)));

  // 1. Reconcile company sworn billets so sum(co.sworn) === bb.fieldBillets
  const companies = bb.companies;
  for (const co of companies) {
    co.max = co.max || 160;
    if (typeof co.sworn !== 'number' || !Number.isFinite(co.sworn)) {
      co.sworn = Math.max(10, Math.min(co.max, Number(co.strength ?? co.max)));
    } else {
      co.sworn = Math.max(10, Math.min(co.max, Math.round(co.sworn)));
    }
  }
  let swornSum = companies.reduce((s, c) => s + c.sworn, 0);
  let guard = 0;
  while (swornSum > bb.fieldBillets && guard++ < 1000) {
    // Deduct from the company with highest sworn count first
    let best = null;
    for (const co of companies) {
      if (co.sworn > 10 && (!best || co.sworn > best.sworn)) best = co;
    }
    if (!best) break;
    best.sworn--;
    swornSum--;
  }
  while (swornSum < bb.fieldBillets && guard++ < 2000) {
    // Add to the company with lowest sworn count below max
    let best = null;
    for (const co of companies) {
      if (co.sworn < co.max && (!best || co.sworn < best.sworn)) best = co;
    }
    if (!best) break;
    best.sworn++;
    swornSum++;
  }

  // 2. Reconcile company wounded so sum(co.wounded) === min(bb.wounded, maxFieldWounded)
  const maxFieldWounded = companies.reduce((s, c) => s + Math.max(0, c.sworn - 10), 0);
  const targetFieldWounded = Math.min(bb.wounded, maxFieldWounded);
  for (const co of companies) {
    co.wounded = Math.max(0, Math.min(Math.max(0, co.sworn - 10), Math.round(co.wounded || 0)));
  }
  let woundedSum = companies.reduce((s, c) => s + c.wounded, 0);
  guard = 0;
  while (woundedSum < targetFieldWounded && guard++ < 1000) {
    let best = null;
    for (const co of companies) {
      const cap = Math.max(0, co.sworn - 10);
      if (co.wounded < cap && (!best || (co.sworn - co.wounded) > (best.sworn - best.wounded))) {
        best = co;
      }
    }
    if (!best) break;
    best.wounded++;
    woundedSum++;
  }
  while (woundedSum > targetFieldWounded && guard++ < 1000) {
    let best = null;
    for (const co of companies) {
      if (co.wounded > 0 && (!best || co.wounded > best.wounded)) best = co;
    }
    if (!best) break;
    best.wounded--;
    woundedSum--;
  }
  bb.centralCadreWounded = Math.max(0, bb.wounded - woundedSum);

  // 3. Recompute each company's fit strength (co.strength = co.sworn - co.wounded) and active mobilized share
  for (const co of companies) {
    co.strength = Math.max(10, co.sworn - co.wounded);
  }
  const fitFieldTotal = companies.reduce((s, c) => s + c.strength, 0);
  const fitCadre = Math.max(40, cadreMax - bb.centralCadreWounded);
  const rawMobilized = Math.max(40, Math.min(bb.totalSworn, Math.round(bb.mobilizedStrength || cadreMax)));
  bb.mobilizedStrength = rawMobilized;

  let fieldMobilizedRemaining = Math.max(0, Math.min(fitFieldTotal, rawMobilized - fitCadre));
  for (const co of companies) {
    const alloc = Math.min(co.strength, fieldMobilizedRemaining);
    co.mobilized = alloc;
    fieldMobilizedRemaining -= alloc;
    co.readiness = alloc > 0 ? 'ready' : (bb.musterHoursRemaining > 0 ? 'mustering' : 'standby');
  }
  bb.centralCadreMobilized = Math.max(0, rawMobilized - companies.reduce((s, c) => s + (c.mobilized || 0), 0));
  return bb;
}

export function createInitialLogisticsState() {
  const state = {
    blackBanner: {
      presenceProfileId: 'the_black_banner',
      presenceDescriptors: [...getPeakWorldPresence('the_black_banner').descriptors],
      presenceSummary: getPeakWorldPresence('the_black_banner').groundedExpression,
      totalSworn: CANON_ANCHORS.blackBannerSworn, // 1000
      fieldBillets: CANON_ANCHORS.blackBannerFieldBillets, // 800
      centralCadre: CANON_ANCHORS.blackBannerCentralCadre, // 200
      companies: [
        { id: 'c1', name: '1st Ironwatch Company', strength: 160, sworn: 160, wounded: 0, mobilized: 0, max: 160, role: 'Close Infantry & Vanguard', readiness: 'ready' },
        { id: 'c2', name: '2nd Nightfall Company', strength: 160, sworn: 160, wounded: 0, mobilized: 0, max: 160, role: 'Heavy Infantry & Breach', readiness: 'ready' },
        { id: 'c3', name: '3rd Ravenshield Company', strength: 160, sworn: 160, wounded: 0, mobilized: 0, max: 160, role: 'Cavalry & Outriders', readiness: 'standby' },
        { id: 'c4', name: '4th Frostbow Company', strength: 160, sworn: 160, wounded: 0, mobilized: 0, max: 160, role: 'Archers & Scouts', readiness: 'standby' },
        { id: 'c5', name: '5th Sappers & Banner Guard', strength: 160, sworn: 160, wounded: 0, mobilized: 0, max: 160, role: 'Engineers & Signals', readiness: 'standby' }
      ],
      mobilizedStrength: CANON_ANCHORS.blackBannerCentralCadre, // 200 standing central cadre ready at Blackthorne Keep on Day 1
      targetMuster: CANON_ANCHORS.blackBannerCentralCadre,
      musterStage: 'cadre', // cadre | 24h | 72h | 7d
      musterHoursRemaining: 0,
      mounts: 390, // 360–420 campaign-horse pool
      arrowsStock: 18000,
      baggageCarts: 24,
      carriedGrainT: 22.0,
      carriedFodderT: 38.0,
      medicineChests: 18,
      morale: 94,
      fatigue: 8,
      wounded: 0,
      permanentDeaths: 0,
      replacementPoolYear: 28, // Slow canon replacement pipeline: 20–35 sworn/year (~1 recruit every 13 days)
      replacementProgressDays: 0,
      replacementsInductedTotal: 0
    },
    domainForces: {
      presenceProfileId: 'garamov_military',
      presenceDescriptors: [...getPeakWorldPresence('garamov_military').descriptors],
      presenceSummary: getPeakWorldPresence('garamov_military').groundedExpression,
      permanentSecurity: CANON_ANCHORS.domainPermanentSecurity, // 700
      wardens: 270,
      fortGarrisons: 250,
      engineersSignals: 100,
      householdGuards: 80,
      reservistsCalled: 0,
      reservistsMax: CANON_ANCHORS.domainReservistsMax, // 1800
      reservistDaysActive: 0
    },
    equipment: {
      activeOutfit: 'winter_cloak',
      durability: {
        war_harness: 98,
        court_regalia: 100,
        winter_cloak: 95
      },
      ironRepairStockT: 14.5
    },
    playerParty: {
      locationId: CANON_ANCHORS.openingLocationId, // Hard-locked Day 1 at Blackthorne Keep!
      currentNodeId: CANON_ANCHORS.openingLocationId,
      targetNodeId: null,
      route: [],
      routeIndex: 0,
      edgeProgressKm: 0,
      x: 5680,
      y: 3120,
      isEncamped: false,
      inSupply: true,
      daysWithoutSupply: 0,
      continuousFieldDays: 0,
      stragglerAttritionTotal: 0,
      fieldAttritionWarning: null
    },
    activeSieges: {},
    activeSiege: null
  };
  reconcileBlackBannerCompanies(state.blackBanner);
  return state;
}

/**
 * Trigger Black Banner muster (24h -> 420, 72h -> 650, 7d -> 800) or Stand Down.
 */
export function orderBlackBannerMuster(logistics, tier) {
  const bb = logistics.blackBanner;
  if (tier === 'stand_down') {
    bb.musterStage = 'cadre';
    bb.targetMuster = CANON_ANCHORS.blackBannerCentralCadre;
    bb.mobilizedStrength = bb.targetMuster;
    bb.musterHoursRemaining = 0;
    reconcileBlackBannerCompanies(bb);
    return { ok: true, message: 'Black Banner stood down to 200 central cadre at Blackthorne Bastion.' };
  }
  const presets = {
    '24h': { target: CANON_ANCHORS.blackBannerReadiness24h, hours: 24, label: '24h Vanguard (420 sworn)' },
    '72h': { target: CANON_ANCHORS.blackBannerReadiness72h, hours: 72, label: '72h Field Force (650 sworn)' },
    '7d': { target: CANON_ANCHORS.blackBannerReadiness7d, hours: 168, label: '7-Day Full Field Force (800 sworn)' }
  };
  const cfg = presets[tier];
  if (!cfg) return { ok: false, message: 'Unknown muster tier.' };
  const speedBonusPct = Math.max(0, Math.min(40, Number(bb.musterSpeedBonusPct || 0)));
  const effectiveHours = speedBonusPct > 0
    ? Math.max(4, Math.round(cfg.hours * (1 - speedBonusPct / 100)))
    : cfg.hours;
  bb.musterStage = tier;
  bb.targetMuster = Math.min(cfg.target, bb.fieldBillets);
  bb.musterHoursRemaining = effectiveHours;
  bb.musterTotalHours = effectiveHours;
  reconcileBlackBannerCompanies(bb);
  return { ok: true, message: `War-horn sounded: Black Banner mustering to ${cfg.label}.` };
}

/**
 * Compute daily march rate in km/day accounting for force size, baggage overload (-40%), and winter snows (0.25x-0.5x).
 */
export function computeMarchSpeedKmDay(logistics, isWinter = false, isMountain = false) {
  const bb = logistics.blackBanner;
  const men = bb.mobilizedStrength;
  let base = men <= 420 ? MARCH_RATES_KM_DAY.vanguard_420 : MARCH_RATES_KM_DAY.field_force_800;

  // Baggage cart capacity check: 0.8 tonnes per cart; overload cuts speed by 40%
  const carriedTonnes = bb.carriedGrainT + bb.carriedFodderT;
  const maxCapacityT = Math.max(1, bb.baggageCarts) * 0.8;
  const overloaded = carriedTonnes > maxCapacityT * 2.5; // Field wagons + pack animals
  if (overloaded) base *= 0.6;

  // Winter / Mountain modifiers
  if (isWinter && isMountain) base *= 0.45;
  else if (isWinter) base *= 0.72;
  else if (isMountain) base *= 0.82;

  return Math.max(6, Math.round(base * 10) / 10);
}

/**
 * Hourly logistics pulse: advance Black Banner muster timer and fatigue recovery.
 */
export function tickLogisticsHourly(logistics) {
  const bb = logistics.blackBanner;
  const events = [];

  if (bb.musterHoursRemaining > 0) {
    bb.musterHoursRemaining = Math.max(0, bb.musterHoursRemaining - 1);
    const defaultHours = bb.musterStage === '24h' ? 24 : bb.musterStage === '72h' ? 72 : 168;
    const totalHours = Math.max(1, Number(bb.musterTotalHours || defaultHours));
    const progress = 1 - bb.musterHoursRemaining / totalHours;
    const baseline = CANON_ANCHORS.blackBannerCentralCadre;
    bb.mobilizedStrength = Math.min(
      bb.targetMuster,
      Math.max(bb.mobilizedStrength, Math.round(baseline + (bb.targetMuster - baseline) * progress))
    );
    if (bb.musterHoursRemaining === 0) {
      bb.mobilizedStrength = bb.targetMuster;
      events.push(`Black Banner muster complete: ${bb.mobilizedStrength} sworn fighters ready under Cedric Ravenshield.`);
    }
    reconcileBlackBannerCompanies(bb);
  }

  if (logistics.playerParty.isEncamped || logistics.playerParty.route.length === 0) {
    bb.fatigue = Math.max(0, bb.fatigue - 0.6);
  } else {
    bb.fatigue = Math.min(100, bb.fatigue + 0.35);
  }

  return events;
}

/**
 * Daily midnight logistics pulse (00:00):
 * - Grain consumption: 1.0 kg/man/day
 * - Fodder consumption: 4.5 kg/animal/day
 * - Depot resupply & full recovery even after crossing the >30d (>18d winter) field attrition threshold
 * - Winter cold attrition (mitigated -50% by Frontier Winter Cloak)
 * - Reservist economic-strain tracker (>30 days disrupts farms/mines)
 */
export function tickLogisticsDaily(logistics, economy, isWinter = false, isMountain = false, skillMods = {}, territorialStateOrControl = null) {
  const bb = logistics.blackBanner;
  const df = logistics.domainForces;
  const pp = logistics.playerParty;
  const events = [];

  const activeMen = bb.mobilizedStrength;
  const activeAnimals = Math.round(bb.mounts * (activeMen / 800));
  const dailyGrainNeedT = (activeMen * 1.0) / 1000;
  const dailyFodderNeedT = (activeAnimals * 4.5) / 1000;

  const partyNodeId = pp.locationId || pp.currentNodeId;
  const depotSource = territorialStateOrControl
    ? ((territorialStateOrControl.livingRealm || territorialStateOrControl.territorialControl)
        ? territorialStateOrControl
        : { territorialControl: territorialStateOrControl })
    : null;
  const liveDepots = depotSource
    ? resolveFriendlyDepots(depotSource, 'garamov_domain')
    : FRIENDLY_DEPOTS;
  const depotUnderSiege = Boolean(
    partyNodeId && (
      (logistics.activeSieges?.[partyNodeId] && logistics.activeSieges[partyNodeId].active !== false)
      || (logistics.activeSiege && logistics.activeSiege.active !== false && logistics.activeSiege.settlementId === partyNodeId)
    )
  );
  const stationedAtUnbesiegedLiveDepot = Boolean(
    partyNodeId
    && liveDepots.has(partyNodeId)
    && (!pp.route || pp.route.length === 0)
    && !depotUnderSiege
  );
  if (stationedAtUnbesiegedLiveDepot && pp.supplyLineIntact === false) {
    pp.supplyLineIntact = true;
    pp.supplyCutReason = null;
  }
  const atFriendlyDepot = Boolean(
    stationedAtUnbesiegedLiveDepot
    && pp.supplyLineIntact !== false
  );
  const maxSafeFieldDays = isWinter ? 18 : 30;

  // Resupply from Domain stores whenever stationed at an unbesieged friendly depot with intact supply
  // (including when returning after >30 continuous field days!)
  if (atFriendlyDepot && (economy?.grainStoresT ?? 0) > 20) {
    const grainTopUp = Math.min(24 - bb.carriedGrainT, Math.max(0, economy.grainStoresT - 60));
    if (grainTopUp > 0.1) {
      bb.carriedGrainT += grainTopUp;
      economy.grainStoresT -= grainTopUp;
    }
    const fodderTopUp = Math.min(40 - bb.carriedFodderT, Math.max(0, economy.fodderStoresT - 80));
    if (fodderTopUp > 0.1) {
      bb.carriedFodderT += fodderTopUp;
      economy.fodderStoresT -= fodderTopUp;
    }
    pp.continuousFieldDays = 0;
    pp.daysWithoutSupply = 0;
    pp.fieldAttritionWarning = null;
  } else {
    if (depotUnderSiege && liveDepots.has(partyNodeId)) {
      events.push(`Depot resupply blocked: ${partyNodeId} is under active siege.`);
    }
    pp.continuousFieldDays = Math.max(pp.continuousFieldDays || 0, pp.daysWithoutSupply || 0) + 1;
    pp.daysWithoutSupply = pp.continuousFieldDays;
  }

  bb.carriedGrainT = Math.max(0, bb.carriedGrainT - dailyGrainNeedT);
  bb.carriedFodderT = Math.max(0, bb.carriedFodderT - dailyFodderNeedT);

  if (bb.carriedGrainT <= 0.01) {
    pp.inSupply = false;
    pp.daysWithoutSupply = Math.max(pp.daysWithoutSupply || 0, 1);
    const shortageDrop = atFriendlyDepot ? 2 : 6;
    const moraleFloor = atFriendlyDepot ? 20 : 15;
    bb.morale = Math.max(moraleFloor, bb.morale - shortageDrop);
    events.push(atFriendlyDepot
      ? 'Winter garrison rationing: Black Banner on short depot rations (-2 morale).'
      : 'Supply shortage: Black Banner field rations depleted; morale dropping.');
  } else {
    pp.inSupply = true;
    if (pp.continuousFieldDays <= maxSafeFieldDays) {
      bb.morale = Math.min(100, bb.morale + 1);
    }
  }

  // >30-day field march attrition (>18 days in winter) without resupplying at a friendly depot/settlement
  if (pp.continuousFieldDays > maxSafeFieldDays) {
    const moraleDrop = isWinter ? 5 : 3;
    bb.morale = Math.max(15, bb.morale - moraleDrop);
    const stragglerLoss = Math.min(Math.max(0, bb.mobilizedStrength - 40), isWinter ? 4 : 2);
    if (stragglerLoss > 0) {
      bb.mobilizedStrength -= stragglerLoss;
      bb.wounded = (bb.wounded || 0) + stragglerLoss;
      pp.stragglerAttritionTotal = (pp.stragglerAttritionTotal || 0) + stragglerLoss;
    }
    pp.fieldAttritionWarning = `Extended field march warning: Black Banner has marched ${pp.continuousFieldDays} continuous days without depot resupply (limit ${maxSafeFieldDays}d in ${isWinter ? 'winter' : 'open season'}) — morale -${moraleDrop}%/day, ${stragglerLoss} stragglers fell behind.`;
    events.push(pp.fieldAttritionWarning);
  }

  // Winter cold attrition & gear wear when marching in high peaks
  if (isWinter && isMountain && pp.route.length > 0) {
    const outfit = OUTFITS[logistics.equipment.activeOutfit] || OUTFITS.winter_cloak;
    const wear = 1.6 * outfit.coldAttritionMult;
    logistics.equipment.durability[outfit.id] = Math.max(10, logistics.equipment.durability[outfit.id] - wear);
    if (outfit.id !== 'winter_cloak' && activeMen > 50) {
      bb.wounded = Math.min(activeMen - 10, bb.wounded + 2);
      events.push('Alpine frostbite: marching in winter without Frontier Winter Cloak caused 2 cold casualties.');
    }
  }

  // Infirmary wounded recovery under Mistress Elowen, Field Medicine Mastery & Blackthorn Infirmary Expansion
  // Requires intact supply and medicine chests for full triage; depleted medicine limits recovery to minimal depot rest.
  if (bb.wounded > 0 && pp.inSupply && pp.continuousFieldDays <= maxSafeFieldDays) {
    const inKeep = partyNodeId === 'blackthorne_keep' && !depotUnderSiege;
    const medicineAvailable = Math.max(0, Number(bb.medicineChests || 0));
    const infirmaryBonusPct = Number(economy?.infirmaryBonusPct || bb.infirmaryRecoveryBonusPct || 0);
    const totalRecoveryPct = (skillMods?.woundedRecoveryPct || 0) + infirmaryBonusPct;
    const triageBonus = Math.floor(totalRecoveryPct / 10);
    let dailyHeal = 0;
    if (medicineAvailable > 0) {
      dailyHeal = Math.min(bb.wounded, 2 + (inKeep ? 2 : 0) + triageBonus);
      bb.medicineUseAccumulator = (bb.medicineUseAccumulator || 0) + dailyHeal;
      while (bb.medicineUseAccumulator >= 8 && bb.medicineChests > 0) {
        bb.medicineUseAccumulator -= 8;
        bb.medicineChests = Math.max(0, bb.medicineChests - 1);
      }
    } else if (atFriendlyDepot) {
      dailyHeal = Math.min(bb.wounded, 1);
      events.push('Blackthorne Infirmary reports medicine chests exhausted — wounded recovery slowed to basic rest.');
    }
    if (dailyHeal > 0) {
      bb.wounded = Math.max(0, bb.wounded - dailyHeal);
      bb.mobilizedStrength = Math.min(bb.totalSworn, bb.mobilizedStrength + dailyHeal);
      if (dailyHeal >= 3) {
        events.push(`Blackthorne Infirmary returned ${dailyHeal} recovered veterans to active Banner rolls.`);
      }
    }
  }

  // Black Banner Replacement Pipeline: permanent veteran deaths enter a slow canon pipeline (20–35 sworn/year, ~1 recruit every 13 days)
  if ((bb.permanentDeaths || 0) > 0 && bb.totalSworn < CANON_ANCHORS.blackBannerSworn) {
    const basePool = Number(bb.replacementPoolYear || 28);
    const trainingBonus = (economy?.bannerTrainingBonus && basePool <= 28) ? 4 : 0;
    const ratePerYear = Math.max(20, Math.min(35, basePool + trainingBonus));
    const daysPerRecruit = Math.max(10, Math.round(365 / ratePerYear)); // 13 days at 28/yr (11 days with Training Yard)
    bb.replacementProgressDays = (bb.replacementProgressDays || 0) + 1;
    if (bb.replacementProgressDays >= daysPerRecruit) {
      bb.replacementProgressDays -= daysPerRecruit;
      bb.permanentDeaths = Math.max(0, bb.permanentDeaths - 1);
      bb.totalSworn = Math.min(CANON_ANCHORS.blackBannerSworn, bb.totalSworn + 1);
      bb.fieldBillets = Math.min(
        CANON_ANCHORS.blackBannerFieldBillets,
        Math.max(0, bb.totalSworn - CANON_ANCHORS.blackBannerCentralCadre)
      );
      bb.replacementsInductedTotal = (bb.replacementsInductedTotal || 0) + 1;
      const depletedCo = (bb.companies || []).find(c => (c.sworn ?? c.strength ?? 0) < (c.max || 160));
      if (depletedCo) {
        depletedCo.sworn = Math.min(depletedCo.max || 160, (depletedCo.sworn ?? depletedCo.strength ?? 0) + 1);
      }
      if (bb.replacementsInductedTotal % 5 === 0 || bb.permanentDeaths === 0) {
        events.push(`Black Banner Replacement Pipeline: Probationary sworn recruit inducted (${ratePerYear}/yr cadence · ${bb.permanentDeaths} fallen veteran billets remaining).`);
      }
    }
  }

  reconcileBlackBannerCompanies(bb);

  // Track reservist disruption beyond 30 days (per World Atlas canon)
  if (df.reservistsCalled > 0) {
    df.reservistDaysActive++;
    if (df.reservistDaysActive === 31) {
      events.push('Steward Garran Holt warns: Domain reservists kept from farms and mines beyond 30 days are cutting Domain revenue.');
    }
  } else {
    df.reservistDaysActive = 0;
  }

  // Post-battle operational fatigue recovery & high-fatigue strain
  if (typeof bb.operationalFatigue === 'number' && bb.operationalFatigue > 0) {
    const recovery = (atFriendlyDepot || pp.isEncamped) ? 6 : 2;
    bb.operationalFatigue = Math.max(0, bb.operationalFatigue - recovery);
    if (bb.operationalFatigue >= 55 && !atFriendlyDepot && !pp.isEncamped) {
      bb.morale = Math.max(15, bb.morale - 2);
      events.push(`Post-battle exhaustion (${bb.operationalFatigue}% operational fatigue) weighs on Black Banner ranks.`);
    }
  }

  return { dailyGrainNeedT, dailyFodderNeedT, events };
}

export function switchOutfit(logistics, outfitId) {
  if (!OUTFITS[outfitId]) return { ok: false, message: 'Unknown outfit.' };
  logistics.equipment.activeOutfit = outfitId;
  return { ok: true, message: `Eldar equipped ${OUTFITS[outfitId].name}.` };
}

/**
 * Sync Tactical War-Table casualties, infirmary wounded, and company muster rolls
 * directly back into campaign logistics.
 * Permanent veteran deaths are recorded separately from wounded and enter the slow canon replacement pipeline (20–35 sworn/yr).
 */
export function applyTacticalAftermath(logistics, aftermath) {
  const bb = logistics.blackBanner;
  const hasExplicitLosses = aftermath?.playerLosses != null || aftermath?.playerCasualties != null;
  const hasExplicitKilled = aftermath?.fatalities != null || aftermath?.playerKilled != null;
  const hasExplicitWounded = aftermath?.woundedRecoverable != null || aftermath?.playerWounded != null;

  const explicitKilled = hasExplicitKilled ? Math.max(0, Math.round(Number(aftermath.fatalities ?? aftermath.playerKilled))) : null;
  const explicitWounded = hasExplicitWounded ? Math.max(0, Math.round(Number(aftermath.woundedRecoverable ?? aftermath.playerWounded))) : null;

  let totalLosses = 0;
  if (hasExplicitLosses) {
    totalLosses = Math.max(0, Math.round(Number(aftermath.playerLosses ?? aftermath.playerCasualties)));
  } else if (explicitKilled !== null || explicitWounded !== null) {
    totalLosses = (explicitKilled ?? 0) + (explicitWounded ?? 0);
  }

  let recoverable = 0;
  let fatalities = 0;
  if (explicitWounded !== null && explicitKilled !== null) {
    recoverable = explicitWounded;
    fatalities = explicitKilled;
    totalLosses = Math.max(totalLosses, recoverable + fatalities);
  } else if (explicitWounded !== null) {
    recoverable = Math.max(0, Math.min(totalLosses, explicitWounded));
    fatalities = Math.max(0, totalLosses - recoverable);
  } else if (explicitKilled !== null) {
    fatalities = Math.max(0, Math.min(totalLosses, explicitKilled));
    recoverable = Math.max(0, totalLosses - fatalities);
  } else {
    recoverable = totalLosses > 0 ? Math.max(0, Math.min(totalLosses, Math.round(totalLosses * 0.7))) : 0;
    fatalities = Math.max(0, totalLosses - recoverable);
  }

  // Deduct permanent fatalities across companies proportionally (preserving >= 40 cadre minimum)
  const minFloor = 40;
  const maxDeduct = Math.max(0, bb.mobilizedStrength - minFloor);
  const actualDeduct = Math.min(fatalities, maxDeduct);
  bb.mobilizedStrength = Math.max(minFloor, bb.mobilizedStrength - actualDeduct);

  // Record permanent veteran deaths separately from wounded; they cannot be refilled instantly with gold
  bb.permanentDeaths = (bb.permanentDeaths || 0) + actualDeduct;
  bb.totalSworn = Math.max(
    CANON_ANCHORS.blackBannerCentralCadre,
    CANON_ANCHORS.blackBannerSworn - bb.permanentDeaths
  );
  bb.fieldBillets = Math.max(0, bb.totalSworn - CANON_ANCHORS.blackBannerCentralCadre);

  let remainingToDeduct = actualDeduct;
  for (const co of (bb.companies || [])) {
    if (remainingToDeduct <= 0) break;
    const currentSworn = co.sworn ?? co.strength ?? 160;
    const take = Math.min(Math.max(0, currentSworn - 10), Math.ceil(remainingToDeduct / 2));
    co.sworn = Math.max(10, currentSworn - take);
    remainingToDeduct -= take;
  }

  bb.wounded = (bb.wounded || 0) + recoverable;
  reconcileBlackBannerCompanies(bb);

  bb.morale = aftermath?.outcome === 'victory'
    ? Math.min(100, bb.morale + 7)
    : Math.max(15, bb.morale - 10);

  // Persist post-battle operational fatigue, arrow stock expenditure, and combat equipment wear
  const arrowsUsed = Math.max(0, Math.round(Number(aftermath?.arrowsUsed || 0)));
  if (arrowsUsed > 0) {
    if (typeof logistics.arrowsStock === 'number') {
      logistics.arrowsStock = Math.max(0, Math.round(logistics.arrowsStock - arrowsUsed));
    } else if (typeof bb.arrowsStock === 'number') {
      bb.arrowsStock = Math.max(0, Math.round(bb.arrowsStock - arrowsUsed));
    }
  }
  const fatigueAdded = aftermath?.outcome === 'victory' ? 14 : 22;
  const opFatigueDelta = Number.isFinite(Number(aftermath?.operationalFatigueDelta))
    ? Math.max(0, Math.round(Number(aftermath.operationalFatigueDelta)))
    : (aftermath?.outcome === 'victory' ? 12 : 20);
  bb.fatigue = Math.min(100, (bb.fatigue || 0) + fatigueAdded);
  bb.operationalFatigue = Math.min(100, (bb.operationalFatigue || 0) + opFatigueDelta);
  const wear = Number.isFinite(Number(aftermath?.equipmentWearPct))
    ? Math.max(0, Math.round(Number(aftermath.equipmentWearPct)))
    : (aftermath?.outcome === 'victory' ? 4 : 7);
  if (logistics.equipment?.durability && logistics.equipment.activeOutfit) {
    const activeOutfit = logistics.equipment.activeOutfit;
    logistics.equipment.durability[activeOutfit] = Math.max(10, (logistics.equipment.durability[activeOutfit] ?? 100) - wear);
  }

  return {
    fatalities: actualDeduct,
    permanentDeathsTotal: bb.permanentDeaths,
    woundedAdded: recoverable,
    remainingStrength: bb.mobilizedStrength,
    fatigueAdded,
    operationalFatigueDelta: opFatigueDelta,
    operationalFatigue: bb.operationalFatigue,
    arrowsUsed,
    equipmentWearPct: wear,
    eldarWoundedSevere: Boolean(aftermath?.eldarWoundedSevere),
    unitCasualtiesByRole: aftermath?.unitCasualtiesByRole || null
  };
}

/**
 * Pure non-mutating combat readiness & effective strength calculator.
 * Accounts for fit mobilized strength, infirmary wounded, fatigue/operationalFatigue,
 * morale, and equipped gear durability without counting unmobilized billets.
 */
export function computeEffectiveCombatPower(logistics) {
  const bb = logistics?.blackBanner || {};
  const mobilized = Math.max(0, Math.round(Number(bb.mobilizedStrength ?? 200)));
  const wounded = Math.max(0, Math.round(Number(bb.wounded ?? 0)));
  const fitStrength = Math.max(0, mobilized);
  const fatigue = Math.max(0, Math.min(100, Number(bb.fatigue ?? 0)));
  const opFatigue = Math.max(0, Math.min(100, Number(bb.operationalFatigue ?? 0)));
  const combinedFatigue = Math.min(100, fatigue * 0.45 + opFatigue * 0.55);
  const morale = Math.max(10, Math.min(100, Number(bb.morale ?? 90)));
  const eq = logistics?.equipment;
  const activeOutfit = eq?.activeOutfit || 'winter_cloak';
  const outfitDurability = Math.max(10, Math.min(100, Number(eq?.durability?.[activeOutfit] ?? 100)));

  const fatigueMult = Math.max(0.55, 1 - (combinedFatigue * 0.0042));
  const moraleMult = Math.max(0.6, 0.72 + (morale / 100) * 0.34);
  const gearMult = Math.max(0.75, 0.8 + (outfitDurability / 100) * 0.2);
  const effectivePower = Math.max(0, Math.round(fitStrength * fatigueMult * moraleMult * gearMult));
  const readinessPct = Math.max(0, Math.min(100, Math.round(fatigueMult * moraleMult * gearMult * 100)));

  return {
    mobilizedStrength: mobilized,
    wounded,
    permanentDeaths: Math.max(0, Math.round(Number(bb.permanentDeaths ?? 0))),
    totalSworn: Math.max(0, Math.round(Number(bb.totalSworn ?? 1000))),
    morale: Math.round(morale),
    operationalFatigue: Math.round(opFatigue),
    outfitDurability: Math.round(outfitDurability),
    readinessPct,
    effectivePower
  };
}

export function repairEquipment(logistics, economy) {
  const eq = logistics?.equipment;
  if (!eq || !economy) return { ok: false, message: 'Armoury state unavailable.' };
  const active = eq.activeOutfit;
  const durability = Number(eq.durability?.[active] ?? 100);
  const missing = Math.max(0, 100 - durability);
  if (missing <= 1) return { ok: false, message: 'Equipment is already in serviceable condition.' };

  const costSM = Math.ceil(missing * 4);
  const ironNeededT = Number(Math.max(0.2, missing * 0.04).toFixed(2));
  const availableIronT = Number((eq.ironRepairStockT || 0).toFixed(2));

  if (availableIronT < ironNeededT) {
    return {
      ok: false,
      reason: 'insufficient_iron',
      requiredSM: costSM,
      requiredIronT: ironNeededT,
      availableIronT,
      message: `Requires ${ironNeededT.toFixed(1)} t Ironvale smelted iron (only ${availableIronT.toFixed(1)} t in armoury stock).`
    };
  }
  if ((economy.treasurySM || 0) < costSM) {
    return {
      ok: false,
      reason: 'insufficient_treasury',
      requiredSM: costSM,
      requiredIronT: ironNeededT,
      availableIronT,
      message: `Requires ${costSM} SM and ${ironNeededT.toFixed(1)} t Ironvale smelted iron to repair.`
    };
  }

  economy.treasurySM = Number((economy.treasurySM - costSM).toFixed(2));
  eq.ironRepairStockT = Number(Math.max(0, availableIronT - ironNeededT).toFixed(2));
  eq.durability[active] = 100;
  return {
    ok: true,
    costSM,
    ironUsedT: ironNeededT,
    remainingIronT: eq.ironRepairStockT,
    message: `Ironvale smiths restored ${OUTFITS[active].shortName} to 100% for ${costSM} SM and ${ironNeededT.toFixed(1)} t smelted iron (${eq.ironRepairStockT.toFixed(1)} t iron left).`
  };
}

export function buyIronRepairStock(logistics, economy, tonnes = 5, state = null) {
  const eq = logistics?.equipment;
  if (!eq || !economy) return { ok: false, message: 'Armoury state unavailable.' };
  const amt = Math.max(1, Math.min(25, Math.round(Number(tonnes) || 5)));
  const unitPrice = Number(economy.marketHistory?.ironvaleSteelPrice || 68);
  const routes = state?.livingRealm?.tradeRoutes || [];
  const ironCorridor = routes.find(r => r.id === 'route_ironvale_blackthorne' || (Array.isArray(r.nodes) && r.nodes.includes('ironvale')));
  const disrupted = Boolean(ironCorridor && (ironCorridor.status === 'blockaded' || ironCorridor.currentFlowRatio < 0.35));
  const multiplier = disrupted ? 1.45 : 1.0;
  const costSM = Math.round(amt * unitPrice * multiplier);
  if ((economy.treasurySM || 0) < costSM) {
    return { ok: false, reason: 'insufficient_treasury', costSM, message: `Insufficient treasury for ${amt} t Ironvale iron (${costSM.toLocaleString()} SM required).` };
  }
  economy.treasurySM = Number((economy.treasurySM - costSM).toFixed(2));
  eq.ironRepairStockT = Number(Math.min(180, (eq.ironRepairStockT || 0) + amt).toFixed(2));
  return {
    ok: true,
    tonnes: amt,
    costSM,
    disrupted,
    ironRepairStockT: eq.ironRepairStockT,
    message: `Procured ${amt} t Ironvale repair iron for ${costSM.toLocaleString()} SM${disrupted ? ' (detour surcharge)' : ''} — stock now ${eq.ironRepairStockT.toFixed(1)} t.`
  };
}

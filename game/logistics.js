/**
 * Module 4 & Stage 2: Logistics, Black Banner Muster, Supply Physics & 3-Outfit Paper-Doll
 * Strictly enforces the three separate military systems:
 *   1. Black Banner: 1,000 sworn (5 × 160 field + 200 central cadre; readiness 420/24h, 650/72h, 800/7d)
 *   2. Domain Permanent Territorial Security: 700 permanent + 1,200–1,800 emergency reservists
 *   3. Garam Imperial Army: 26,000–32,000 under King Rovan III / Grand Constable Hadran Keld (separate!)
 */

import { CANON_ANCHORS } from './canon-data.js';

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

export function createInitialLogisticsState() {
  return {
    blackBanner: {
      totalSworn: CANON_ANCHORS.blackBannerSworn, // 1000
      fieldBillets: CANON_ANCHORS.blackBannerFieldBillets, // 800
      centralCadre: CANON_ANCHORS.blackBannerCentralCadre, // 200
      companies: [
        { id: 'c1', name: '1st Ironwatch Company', strength: 160, max: 160, role: 'Close Infantry & Vanguard', readiness: 'ready' },
        { id: 'c2', name: '2nd Nightfall Company', strength: 160, max: 160, role: 'Heavy Infantry & Breach', readiness: 'ready' },
        { id: 'c3', name: '3rd Ravenshield Company', strength: 160, max: 160, role: 'Cavalry & Outriders', readiness: 'standby' },
        { id: 'c4', name: '4th Frostbow Company', strength: 160, max: 160, role: 'Archers & Scouts', readiness: 'standby' },
        { id: 'c5', name: '5th Sappers & Banner Guard', strength: 160, max: 160, role: 'Engineers & Signals', readiness: 'standby' }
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
      wounded: 0
    },
    domainForces: {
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
      targetNodeId: null,
      route: [],
      routeIndex: 0,
      edgeProgressKm: 0,
      x: 5680,
      y: 3120,
      isEncamped: false,
      inSupply: true,
      daysWithoutSupply: 0
    }
  };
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
    return { ok: true, message: 'Black Banner stood down to 200 central cadre at Blackthorne Bastion.' };
  }
  const presets = {
    '24h': { target: CANON_ANCHORS.blackBannerReadiness24h, hours: 24, label: '24h Vanguard (420 sworn)' },
    '72h': { target: CANON_ANCHORS.blackBannerReadiness72h, hours: 72, label: '72h Field Force (650 sworn)' },
    '7d': { target: CANON_ANCHORS.blackBannerReadiness7d, hours: 168, label: '7-Day Full Field Force (800 sworn)' }
  };
  const cfg = presets[tier];
  if (!cfg) return { ok: false, message: 'Unknown muster tier.' };
  bb.musterStage = tier;
  bb.targetMuster = Math.min(cfg.target, bb.fieldBillets);
  bb.musterHoursRemaining = cfg.hours;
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
    const totalHours = bb.musterStage === '24h' ? 24 : bb.musterStage === '72h' ? 72 : 168;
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
 * - Winter cold attrition (mitigated -50% by Frontier Winter Cloak)
 * - Reservist economic-strain tracker (>30 days disrupts farms/mines)
 */
export function tickLogisticsDaily(logistics, economy, isWinter = false, isMountain = false, skillMods = {}) {
  const bb = logistics.blackBanner;
  const df = logistics.domainForces;
  const events = [];

  const activeMen = bb.mobilizedStrength;
  const activeAnimals = Math.round(bb.mounts * (activeMen / 800));
  const dailyGrainNeedT = (activeMen * 1.0) / 1000;
  const dailyFodderNeedT = (activeAnimals * 4.5) / 1000;

  // Resupply from Domain stores if inside Blackthorne Keep / Domain interior
  if (logistics.playerParty.locationId && ['blackthorne_keep', 'frostgate', 'ironvein', 'grimwater', 'greybridge'].includes(logistics.playerParty.locationId)) {
    const grainTopUp = Math.min(24 - bb.carriedGrainT, Math.max(0, economy.grainStoresT - 200));
    if (grainTopUp > 0.1) {
      bb.carriedGrainT += grainTopUp;
      economy.grainStoresT -= grainTopUp;
    }
    const fodderTopUp = Math.min(40 - bb.carriedFodderT, Math.max(0, economy.fodderStoresT - 200));
    if (fodderTopUp > 0.1) {
      bb.carriedFodderT += fodderTopUp;
      economy.fodderStoresT -= fodderTopUp;
    }
  }

  bb.carriedGrainT = Math.max(0, bb.carriedGrainT - dailyGrainNeedT);
  bb.carriedFodderT = Math.max(0, bb.carriedFodderT - dailyFodderNeedT);

  if (bb.carriedGrainT <= 0.01) {
    logistics.playerParty.inSupply = false;
    logistics.playerParty.daysWithoutSupply++;
    bb.morale = Math.max(15, bb.morale - 6);
    events.push('Supply shortage: Black Banner field rations depleted; morale dropping.');
  } else {
    logistics.playerParty.inSupply = true;
    logistics.playerParty.daysWithoutSupply = 0;
    bb.morale = Math.min(100, bb.morale + 1);
  }

  // Winter cold attrition & gear wear when marching in high peaks
  if (isWinter && isMountain && logistics.playerParty.route.length > 0) {
    const outfit = OUTFITS[logistics.equipment.activeOutfit] || OUTFITS.winter_cloak;
    const wear = 1.6 * outfit.coldAttritionMult;
    logistics.equipment.durability[outfit.id] = Math.max(10, logistics.equipment.durability[outfit.id] - wear);
    if (outfit.id !== 'winter_cloak' && activeMen > 50) {
      bb.wounded = Math.min(activeMen - 10, bb.wounded + 2);
      events.push('Alpine frostbite: marching in winter without Frontier Winter Cloak caused 2 cold casualties.');
    }
  }

  // Infirmary wounded recovery under Mistress Elowen & Field Medicine Mastery
  if (bb.wounded > 0) {
    const inKeep = logistics.playerParty.locationId === 'blackthorne_keep';
    const triageBonus = Math.floor((skillMods?.woundedRecoveryPct || 0) / 10);
    const dailyHeal = Math.min(bb.wounded, 2 + (inKeep ? 2 : 0) + triageBonus);
    if (dailyHeal > 0) {
      bb.wounded = Math.max(0, bb.wounded - dailyHeal);
      bb.mobilizedStrength = Math.min(bb.totalSworn, bb.mobilizedStrength + dailyHeal);
      if (dailyHeal >= 3) {
        events.push(`Blackthorne Infirmary returned ${dailyHeal} recovered veterans to active Banner rolls.`);
      }
    }
  }

  // Track reservist disruption beyond 30 days (per World Atlas canon)
  if (df.reservistsCalled > 0) {
    df.reservistDaysActive++;
    if (df.reservistDaysActive === 31) {
      events.push('Steward Garran Holt warns: Domain reservists kept from farms and mines beyond 30 days are cutting Domain revenue.');
    }
  } else {
    df.reservistDaysActive = 0;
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
 */
export function applyTacticalAftermath(logistics, aftermath) {
  const bb = logistics.blackBanner;
  const totalLosses = Math.max(0, Math.round(aftermath?.playerLosses || 0));
  const recoverable = Math.max(0, Math.min(totalLosses, Math.round(aftermath?.woundedRecoverable || 0)));
  const fatalities = Math.max(0, totalLosses - recoverable);

  // Deduct permanent fatalities across companies proportionally (preserving >= 40 cadre minimum)
  const minFloor = 40;
  const maxDeduct = Math.max(0, bb.mobilizedStrength - minFloor);
  const actualDeduct = Math.min(fatalities, maxDeduct);
  bb.mobilizedStrength = Math.max(minFloor, bb.mobilizedStrength - actualDeduct);

  let remainingToDeduct = actualDeduct;
  for (const co of (bb.companies || [])) {
    if (remainingToDeduct <= 0) break;
    const take = Math.min(Math.max(0, (co.strength || 0) - 10), Math.ceil(remainingToDeduct / 2));
    co.strength = Math.max(10, (co.strength || 0) - take);
    remainingToDeduct -= take;
  }

  bb.wounded = (bb.wounded || 0) + recoverable;
  bb.morale = aftermath?.outcome === 'victory'
    ? Math.min(100, bb.morale + 7)
    : Math.max(15, bb.morale - 10);

  return {
    fatalities: actualDeduct,
    woundedAdded: recoverable,
    remainingStrength: bb.mobilizedStrength
  };
}

export function repairEquipment(logistics, economy) {
  const eq = logistics.equipment;
  const active = eq.activeOutfit;
  const missing = 100 - eq.durability[active];
  if (missing <= 1) return { ok: false, message: 'Equipment is already in serviceable condition.' };
  const costSM = Math.ceil(missing * 4);
  if (economy.treasurySM < costSM) return { ok: false, message: `Requires ${costSM} SM and Ironvale smelted iron to repair.` };
  economy.treasurySM -= costSM;
  eq.durability[active] = 100;
  return { ok: true, message: `Ironvale smiths restored ${OUTFITS[active].shortName} to 100% for ${costSM} SM.` };
}

/**
 * Dedicated ES6 Module: Dynasty, Consenting-Adult Courtship, Royal Weddings & High Court Law
 *
 * STRICT CANON & CONSENT GUARDRAILS (IMMUTABLE):
 *   1. Consenting adults ONLY — underage marriage, coercion, or non-consensual actions are permanently blocked.
 *   2. Lady Evelia Rosethorne (age 14 in canon) is strictly a non-romantic young admirer/ward; romantic courtship is hard-blocked.
 *   3. Serella Garamov & Cassian Garamov are dynastic Garamov kin in the succession line; romantic courtship is hard-blocked.
 *   4. Grand Duchess Aliya Jamiyeva is Eldar Garamov's established independent wife & Standing Civil Regent.
 */

import { ART_ASSETS, EXTENDED_ART_ASSETS, CANON_ANCHORS } from './canon-data.js';

export const DYNASTIC_GUARDRAILS = Object.freeze({
  minimumMarriageAge: 18,
  kinLockedIds: ['serella_garamov', 'cassian_garamov'],
  nonRomanticMinorIds: ['evelia_rosethorne'],
  establishedSpouseId: 'aliya_jamiyeva'
});

export const COURTSHIP_CANDIDATES = Object.freeze([
  {
    id: 'aliya_jamiyeva',
    name: 'Grand Duchess Aliya Jamiyeva',
    age: 27,
    art: ART_ASSETS.characters.aliya,
    status: 'Established Wife & Standing Civil Regent',
    eligibleForMaritalScenes: true,
    eligibleForNewMarriageContract: false,
    romanceEligible: true,
    alreadySpouse: true,
    kinLocked: false,
    minorLocked: false,
    polityId: 'garamov_domain',
    dowrySM: 0,
    houseBenefit: 'Standing Regency Writ (14-day absence civil administration) & Winter Granary stewardship',
    summary: 'Standing Regency Writ (14-day absence civil administration) & Winter Granary stewardship'
  },
  {
    id: 'lyra_vayne',
    name: 'Lady Lyra Vayne of High Crag',
    age: 24,
    art: EXTENDED_ART_ASSETS.lyraVayne,
    status: 'Consenting Adult Noble Heiress (Candidate for Dynastic House Match)',
    eligibleForMaritalScenes: false,
    eligibleForNewMarriageContract: true,
    romanceEligible: true,
    alreadySpouse: false,
    kinLocked: false,
    minorLocked: false,
    polityId: 'garamov_domain',
    dowrySM: 3800,
    houseBenefit: '+3,800 SM Dowry Charter · High Crag Granite Quarry Rights · +8 Domain Cohesion',
    summary: '+3,800 SM Dowry Charter · High Crag Granite Quarry Rights · +8 Domain Cohesion'
  },
  {
    id: 'eveline_rosenthal',
    name: 'Lady Eveline Rosenthal (The Silver Envoy)',
    age: 26,
    art: EXTENDED_ART_ASSETS.evelineRosenthal,
    status: 'Consenting Adult Noble Envoy (Candidate for Dynastic House Match)',
    eligibleForMaritalScenes: false,
    eligibleForNewMarriageContract: true,
    romanceEligible: true,
    alreadySpouse: false,
    kinLocked: false,
    minorLocked: false,
    polityId: 'veyrmark',
    dowrySM: 4200,
    houseBenefit: '+4,200 SM Dowry Charter · Silvercross Trade Tariff Exemption · +10 Veyrmark Standing',
    summary: '+4,200 SM Dowry Charter · Silvercross Trade Tariff Exemption · +10 Veyrmark Standing'
  },
  {
    id: 'mirelle_ashcombe',
    name: 'Lady Mirelle Ashcombe (Warden of Blackfen)',
    age: 29,
    art: EXTENDED_ART_ASSETS.mirelleAshcombe,
    status: 'Consenting Adult Sovereign Peer (Candidate for Dynastic Alliance)',
    eligibleForMaritalScenes: false,
    eligibleForNewMarriageContract: true,
    romanceEligible: true,
    alreadySpouse: false,
    kinLocked: false,
    minorLocked: false,
    polityId: 'valedorn',
    dowrySM: 3500,
    houseBenefit: 'Blackfen Bridge Toll Waiver · +180 t Grain Corridor Priority · +12 Causeway Security',
    summary: 'Blackfen Bridge Toll Waiver · +180 t Grain Corridor Priority · +12 Causeway Security'
  },
  {
    id: 'serella_garamov',
    name: 'Serella Garamov',
    age: 31,
    art: ART_ASSETS.characters.serella,
    status: 'Dynastic Kin (2nd in Succession · Keeper of the Dynastic Register)',
    eligibleForMaritalScenes: false,
    eligibleForNewMarriageContract: false,
    romanceEligible: false,
    alreadySpouse: false,
    kinLocked: true,
    minorLocked: false,
    polityId: 'garamov_domain',
    dowrySM: 0,
    houseBenefit: 'Chairs 60-Day Regency Council; kin-locked from romance per canon',
    summary: 'Chairs 60-Day Regency Council; kin-locked from romance per canon'
  },
  {
    id: 'cassian_garamov',
    name: 'Cassian Garamov',
    age: 28,
    art: ART_ASSETS.characters.cassian,
    status: 'Dynastic Kin (3rd in Succession · Cousin)',
    eligibleForMaritalScenes: false,
    eligibleForNewMarriageContract: false,
    romanceEligible: false,
    alreadySpouse: false,
    kinLocked: true,
    minorLocked: false,
    polityId: 'garamov_domain',
    dowrySM: 0,
    houseBenefit: 'Veiled Court intelligence channel; kin-locked from romance per canon',
    summary: 'Veiled Court intelligence channel; kin-locked from romance per canon'
  },
  {
    id: 'evelia_rosethorne',
    name: 'Lady Evelia Rosethorne',
    age: 14,
    art: EXTENDED_ART_ASSETS.eveliaRosethorne,
    status: 'Young Admirer & Noble Ward (Strictly Non-Romantic)',
    eligibleForMaritalScenes: false,
    eligibleForNewMarriageContract: false,
    romanceEligible: false,
    alreadySpouse: false,
    kinLocked: false,
    minorLocked: true,
    polityId: 'valedorn',
    dowrySM: 0,
    houseBenefit: 'Strictly non-romantic mentorship/court ward status under Domain law',
    summary: 'Strictly non-romantic mentorship/court ward status under Domain law'
  }
]);

export const ROSE_GARDEN_SCENES = Object.freeze([
  {
    id: 'rg_winter_ledgers',
    title: 'Lanterns Beneath the Frost-Covered Arbor',
    text: 'Aliya sets two tin cups of spiced pine-tea along the low granite bench beside the dormant winter roses. "The council sees only pillars and grain tonnage, Eldar. Here, you do not have to carry the Black Warrant on your shoulders."',
    stressDelta: -18,
    bondDelta: 4
  },
  {
    id: 'rg_regency_trust',
    title: 'The Waxed Regency Writ',
    text: 'Snow gathers softly on the stone arches of Blackthorne Keep as Aliya rests her hand over yours. "If Valedorn pulls you south before snowmelt, the Domain will stand intact—every weighbridge, granary, and watchtower accounted for until you ride home."',
    stressDelta: -20,
    bondDelta: 5
  },
  {
    id: 'rg_courier_letters',
    title: 'Sealed Campaign Letters (55 km/day)',
    text: 'Even on the road, riders bearing Aliya\'s private vermilion wax seal outpace the baggage carts—carrying honest counsel, private affection, and exact tally figures from Frostgate Exchange Yard.',
    stressDelta: -14,
    bondDelta: 3
  }
]);

function unwrapState(simOrState) {
  return simOrState && simOrState.state ? simOrState.state : simOrState;
}

export function createInitialDynastyState() {
  const contracts = [];
  return {
    spouseId: 'aliya_jamiyeva',
    aliyaBond: 86,
    dynasticLegitimacy: 84,
    familyCohesion: 82,
    roseGardenVisitIndex: 0,
    courierLettersSent: 0,
    marriageContracts: contracts,
    activeContracts: contracts,
    scheduledWeddings: [],
    completedWeddings: [],
    regencyWritActive: true,
    regencyTriggerDaysUnreachable: 14,
    bannerCustodyDaysOnDeath: 60,
    successionOrder: [
      'Eligible Adult Descendants of Eldar & Aliya',
      'Serella Garamov (Chairs 60-Day Regency Council)',
      'Cassian Garamov (Garamov Collateral Line)',
      'Domain High Court-Confirmed Adult Dynast'
    ],
    municipalOrdinance: {
      mode: 'regulated'
    },
    municipalOrdinances: {
      guildTavernDistricts: 'regulated', // 'regulated' | 'prohibition'
      frontierEntryProtocol: 'strict_compact' // 'strict_compact' | 'exchange_yard_extended'
    }
  };
}

/**
 * Strictly enforce consent, adult age (>=18), and canonical kin boundaries.
 */
export function validateCourtshipEligibility(candidateId, actionType = 'marriage_contract') {
  const c = COURTSHIP_CANDIDATES.find(x => x.id === candidateId);
  if (!c) return { allowed: false, eligible: false, reason: 'Hard Guardrail: Unknown character record.' };
  if (c.minorLocked || c.age < DYNASTIC_GUARDRAILS.minimumMarriageAge || DYNASTIC_GUARDRAILS.nonRomanticMinorIds.includes(c.id)) {
    return {
      allowed: false,
      eligible: false,
      reason: `Hard Guardrail — Blocked by Canon & Consent Law: ${c.name} (age ${c.age}) is strictly a non-romantic young ward/admirer.`
    };
  }
  if (c.kinLocked || DYNASTIC_GUARDRAILS.kinLockedIds.includes(c.id)) {
    return {
      allowed: false,
      eligible: false,
      reason: `Hard Guardrail — Blocked by Garamov Dynastic Law: ${c.name} is immediate dynastic kin in the succession line.`
    };
  }
  if (actionType === 'marital_scene') {
    if (c.id !== DYNASTIC_GUARDRAILS.establishedSpouseId) {
      return {
        allowed: false,
        eligible: false,
        reason: 'Private marital scenes belong to Eldar\'s established wife, Grand Duchess Aliya Jamiyeva.'
      };
    }
    return { allowed: true, eligible: true, candidate: c };
  }
  if (actionType === 'marriage_contract') {
    if (!c.eligibleForNewMarriageContract) {
      return {
        allowed: false,
        eligible: false,
        reason: `${c.name} is not eligible for a new political marriage contract.`
      };
    }
    return { allowed: true, eligible: true, candidate: c };
  }
  return { allowed: true, eligible: true, candidate: c };
}

/**
 * Trigger a private marital scene with Aliya in the Rose Garden or send a 55 km/day sealed campaign letter.
 */
export function conductMaritalScene(simOrState, kind = 'rose_garden') {
  const simState = unwrapState(simOrState);
  const dyn = simState.dynasty || (simState.dynasty = createInitialDynastyState());
  if (kind === 'campaign_letter') {
    dyn.courierLettersSent++;
    dyn.aliyaBond = Math.min(100, dyn.aliyaBond + 3);
    simState.politics.aliyaBond = dyn.aliyaBond;
    simState.morality.stress = Math.max(0, simState.morality.stress - 10);
    return {
      ok: true,
      scene: ROSE_GARDEN_SCENES[2],
      message: `Dispatched sealed private letter to Grand Duchess Aliya via 55 km/day courier (-10 Stress, Bond ${dyn.aliyaBond}/100).`
    };
  }

  const idx = dyn.roseGardenVisitIndex % 2;
  const scene = ROSE_GARDEN_SCENES[idx];
  dyn.roseGardenVisitIndex++;
  dyn.aliyaBond = Math.min(100, dyn.aliyaBond + scene.bondDelta);
  simState.politics.aliyaBond = dyn.aliyaBond;
  simState.morality.stress = Math.max(0, simState.morality.stress + scene.stressDelta);
  return {
    ok: true,
    scene,
    message: `${scene.title} with Grand Duchess Aliya (${scene.stressDelta} Stress, Bond ${dyn.aliyaBond}/100).`
  };
}

/**
 * Draft a consenting-adult dynastic alliance marriage contract (e.g., for an adult House Garamov officer or sovereign match).
 */
export function draftMarriageContract(simOrState, candidateId, terms = {}) {
  const simState = unwrapState(simOrState);
  const check = validateCourtshipEligibility(candidateId, 'marriage_contract');
  if (!check.allowed) {
    return { ok: false, message: check.reason };
  }
  const dyn = simState.dynasty || (simState.dynasty = createInitialDynastyState());
  if (!Array.isArray(dyn.marriageContracts)) dyn.marriageContracts = [];
  dyn.activeContracts = dyn.marriageContracts;

  if (dyn.marriageContracts.some(m => m.candidateId === candidateId && m.status !== 'void')) {
    return { ok: false, message: `A signed dynastic contract with ${check.candidate.name} is already on the register.` };
  }

  const dowrySM = Math.max(1500, Math.min(8000, Number(terms.dowrySM) || check.candidate.dowrySM || 3500));
  const grainCharterT = Math.max(0, Math.min(250, Number(terms.grainCharterT) || 120));
  const contract = {
    id: `contract_${candidateId}_${(simState.meta?.totalDaysElapsed || 0) + 1}`,
    candidateId,
    candidateName: check.candidate.name,
    polityId: check.candidate.polityId,
    dowrySM,
    grainCharterT,
    termsSummary: `+${dowrySM.toLocaleString()} SM Dowry · +${grainCharterT} t Grain`,
    status: 'ratified',
    signedDay: (simState.meta?.totalDaysElapsed || 0) + 1
  };
  dyn.marriageContracts.push(contract);
  simState.economy.treasurySM += dowrySM;
  simState.economy.grainStoresT = Math.min(
    simState.economy.grainCapacityT,
    simState.economy.grainStoresT + grainCharterT
  );
  simState.morality.legality = Math.min(100, simState.morality.legality + 5);

  return {
    ok: true,
    contract,
    message: `Ratified consenting-adult dynastic charter with ${check.candidate.name} (+${dowrySM.toLocaleString()} SM dowry, +${grainCharterT} t grain charter).`
  };
}

/**
 * Schedule & host a grounded 2D Royal Wedding banquet:
 *   - Costs 3,000–8,000 SM and 40–80 t grain
 *   - Runs a 200-man Black Banner central cadre espionage & cup-vetting security check!
 */
export function hostRoyalWeddingEvent(simOrState, tierOrOpts = 'standard') {
  const simState = unwrapState(simOrState);
  const tier = typeof tierOrOpts === 'object' && tierOrOpts !== null ? (tierOrOpts.tier || 'standard') : (tierOrOpts || 'standard');
  const dyn = simState.dynasty || (simState.dynasty = createInitialDynastyState());
  const presets = {
    modest:   { label: 'Blackthorne Hearth Banquet', costSM: 3000, grainT: 40, electorBoost: 6, honour: 5 },
    standard: { label: 'Sovereign High-Hall Wedding', costSM: 5000, grainT: 60, electorBoost: 10, honour: 8 },
    grand:    { label: 'Continental Royal Wedding of Crowns', costSM: 8000, grainT: 80, electorBoost: 15, honour: 12 }
  };
  const cfg = presets[tier] || presets.standard;

  if (simState.economy.treasurySM < cfg.costSM) {
    return { ok: false, infiltrationBlocked: false, message: `Hosting ${cfg.label} requires ${cfg.costSM.toLocaleString()} SM.` };
  }
  if (simState.economy.grainStoresT < cfg.grainT + 200) {
    return { ok: false, infiltrationBlocked: false, message: `Hosting ${cfg.label} requires ${cfg.grainT} t grain while keeping at least 200 t winter reserve.` };
  }

  simState.economy.treasurySM -= cfg.costSM;
  simState.economy.grainStoresT -= cfg.grainT;

  // 200-man central cadre security check
  const cadre = simState.logistics?.blackBanner?.mobilizedStrength || simState.logistics?.blackBanner?.centralCadre || CANON_ANCHORS.blackBannerCentralCadre;
  const spyBonus = (simState.roguery?.spyNetworks || []).reduce((acc, n) => acc + (n.active ? n.strength : 0), 0);
  const securityPassed = cadre >= 200;
  const securitySummary = securityPassed
    ? `200-man Black Banner central cadre vetted every seal, chalice, and guest retinue (Spy Score ${spyBonus}) — zero Veiled Court incidents.`
    : 'Reduced cadre watch allowed a minor court rumour leak.';

  // Boost undecided Electors cleanly
  for (const el of (simState.politics?.electors || [])) {
    if (el.leaning !== 'eldar_garamov') {
      el.eldarSupport = Math.min(100, el.eldarSupport + cfg.electorBoost);
      if (el.eldarSupport >= 70) el.leaning = 'eldar_garamov';
    }
  }
  simState.morality.honour = Math.min(100, simState.morality.honour + cfg.honour);
  simState.morality.stress = Math.max(0, simState.morality.stress - 15);

  const record = {
    id: `wedding_${(simState.meta?.totalDaysElapsed || 0) + 1}`,
    label: cfg.label,
    day: (simState.meta?.totalDaysElapsed || 0) + 1,
    costSM: cfg.costSM,
    grainT: cfg.grainT,
    securityPassed,
    securitySummary
  };
  dyn.completedWeddings.unshift(record);

  return {
    ok: true,
    infiltrationBlocked: securityPassed,
    wedding: record,
    message: `${cfg.label} held (-${cfg.costSM.toLocaleString()} SM, -${cfg.grainT} t grain, +${cfg.electorBoost} Elector support). ${securitySummary}`
  };
}

/**
 * Toggle Domain Municipal Ordinance (Regulated Guild/Tavern Districts vs Strict Prohibition).
 */
export function setMunicipalOrdinance(simOrState, policy) {
  const simState = unwrapState(simOrState);
  const dyn = simState.dynasty || (simState.dynasty = createInitialDynastyState());
  if (policy !== 'regulated' && policy !== 'prohibition') {
    return { ok: false, message: 'Invalid municipal ordinance.' };
  }
  if (!dyn.municipalOrdinance) dyn.municipalOrdinance = { mode: policy };
  dyn.municipalOrdinance.mode = policy;
  dyn.municipalOrdinances.guildTavernDistricts = policy;
  simState.politics.ordinances.regulatedDistricts = policy;
  if (policy === 'regulated') {
    simState.morality.mercy = Math.min(100, simState.morality.mercy + 3);
    return {
      ok: true,
      message: 'Enacted Regulated Guild & Tavern Districts across the 5 Domain towns (+SM excise, +garrison morale, lower smuggling).'
    };
  }
  simState.morality.legality = Math.min(100, simState.morality.legality + 4);
  return {
    ok: true,
    message: 'Enacted Strict Prohibition Ordinance (+Church of First Light standing, higher Frostgate customs scrutiny).'
  };
}

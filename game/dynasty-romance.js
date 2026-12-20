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
import { recordPersonalConsequence, recordDirectedRelationshipDelta } from './living-realm.js';
import { getPeakWorldPresence } from './eldar-sovereign-canon.js';
import { createInitialHouseholdAdministrationState, ensureHouseholdAdministrationState } from './household-office-registry.js';

export const DYNASTIC_GUARDRAILS = Object.freeze({
  minimumMarriageAge: 18,
  kinLockedIds: ['serella_garamov', 'cassian_garamov', 'darian_garamov'],
  nonRomanticMinorIds: ['evelia_rosethorne', 'darian_garamov'],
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
    age: 31,
    art: EXTENDED_ART_ASSETS.evelineRosenthal,
    status: 'Acknowledged Natural Son’s Mother & Enduring Adult Companion (Not a Wife)',
    eligibleForMaritalScenes: false,
    eligibleForNewMarriageContract: false,
    romanceEligible: true,
    alreadySpouse: false,
    kinLocked: false,
    minorLocked: false,
    polityId: 'veyrmark',
    dowrySM: 0,
    houseBenefit: 'Enduring mutual affection and acknowledged co-parenting; no new marriage contract',
    summary: 'Adult former companion and Darian’s mother; not a current or prospective wife'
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
    houseBenefit: 'Blackfen Bridge Toll Waiver · +180 t Grain Corridor Priority · +12 Causeway Security; marriage remains conditional on the Articles of the Two Hearths',
    summary: 'Prospective adult dynastic match; Blackfen jurisdiction remains independent'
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
  },
]);

export const ROSE_GARDEN_SCENES = Object.freeze([
  {
    id: 'rg_winter_ledgers',
    title: 'Lanterns Beneath the Frost-Covered Arbor',
    text: 'Aliya sets two tin cups of spiced pine-tea along the low granite bench beside the dormant winter roses. "The council sees only pillars and grain tonnage, Eldar. Here, you do not have to carry the Black Warrant on your shoulders."',
    stressDelta: -18,
    bondDelta: 4,
    affectionDelta: 4
  },
  {
    id: 'rg_regency_trust',
    title: 'The Waxed Regency Writ',
    text: 'Snow gathers softly on the stone arches of Blackthorne Keep as Aliya rests her hand over yours. "If Valedorn pulls you south before snowmelt, the Domain will stand intact—every weighbridge, granary, and watchtower accounted for until you ride home."',
    stressDelta: -20,
    bondDelta: 5,
    affectionDelta: 5
  },
  {
    id: 'rg_courier_letters',
    title: 'Sealed Campaign Letters (55 km/day)',
    text: 'Even on the road, riders bearing Aliya\'s private vermilion wax seal outpace the baggage carts—carrying honest counsel, private affection, and exact tally figures from Frostgate Exchange Yard.',
    stressDelta: -14,
    bondDelta: 3,
    affectionDelta: 3
  },
  {
    id: 'quiet_hearth_reconciliation',
    title: 'Cold Slate & Quiet Pine Smoke After Council',
    text: 'After the clerks clear out, Aliya does not reach for her regency ring; she warms her fingers near the peat coals beside yours. "We can disagree about silver marks and levies in the daylight, Eldar. What I cannot bear is you treating my seal as a clerk\'s stamp while we pretend nothing sits between us."',
    stressDelta: -16,
    bondDelta: 4,
    affectionDelta: 6,
    resentmentDelta: -8
  },
  {
    id: 'winter_lamp_audit',
    title: 'Shared Quiet Over the Midnight Granary Tally',
    text: 'One tallow candle burns down beside the open reserve rolls. Neither of you asks for victory speeches tonight—only enough honest oats to keep the nine mine kitchens smoking till thaw.',
    stressDelta: -15,
    bondDelta: 4,
    affectionDelta: 5
  },
  {
    id: 'after_heavy_judgment',
    title: 'Silence Beside the Unbolted Vault Door',
    text: 'You set Nightfall against the wall and sit without taking off your snow-damp cloak. Aliya pours warm honeyed barley water without preaching. "Law leaves bruises on the hand that holds the seal too, husband. Drink first; the morning watch can wait four hours."',
    stressDelta: -22,
    bondDelta: 5,
    affectionDelta: 6
  }
]);

function unwrapState(simOrState) {
  return simOrState && simOrState.state ? simOrState.state : simOrState;
}

export function createInitialDynastyState() {
  const contracts = [];
  return {
    housePresenceProfileId: 'house_garamov',
    housePresenceDescriptors: [...getPeakWorldPresence('house_garamov').descriptors],
    householdPresenceProfileId: 'garamov_household',
    householdPresenceDescriptors: [...getPeakWorldPresence('garamov_household').descriptors],
    householdPresenceSummary: getPeakWorldPresence('garamov_household').groundedExpression,
    householdAdministration: createInitialHouseholdAdministrationState(),
    spouseId: 'aliya_jamiyeva',
    spouseIds: ['aliya_jamiyeva'],
    children: ['darian_garamov'],
    darianTraining: {
      instructorId: 'edran_thalen', supervised: true, blackBannerCandidate: false, blackBannerMember: false,
      trainingSessions: [], bladeTechnique: 67, footwork: 79, horsemanship: 73, tacticalReading: 84,
      rhetoric: 88, rogueryKnowledge: 86, practicalRoguery: 24,
      potential: { overall: 99, martial: 97, intelligence: 96, horsemanship: 94, rogueryKnowledge: 92 },
      familyDisposition: { loyaltyToEldar: 100, obedienceToDirectParentalInstruction: 100, familyFirst: true, protective: true },
      sparringRecord: { opponentId: 'garrick_vane', result: 'darian_narrow_supervised_points_win', score: '3–2', instructorId: 'edran_thalen', conditions: 'Supervised exhibition with blunted practice weapons and padded protection. A narrow technical win only; Garrick retains the greater experience and battlefield ability. No injury or rank change.' }
    },
    articlesOfTwoHearths: {
      status: 'proposed', candidateId: 'mirelle_ashcombe',
      stateNecessity: { submitted: false, established: false, evidence: null, recordedDay: null, reviewedBy: null, reviewedDay: null },
      consent: { aliya_jamiyeva: { status: 'pending', recordedDay: null, note: null }, mirelle_ashcombe: { status: 'pending', recordedDay: null, note: null } },
      highCourt: { status: 'pending', docketId: null, decision: null, registeredDay: null },
      churchRecognition: { status: 'unresolved', authority: 'Church of the First Light' },
      articlesVersion: 1
    },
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
    regency: {
      inEffect: false,
      regentId: 'aliya_jamiyeva',
      daysAwayFromDomain: 0,
      activatedOnDay: null,
      lastAuditDay: null,
      stewardshipActionsLog: [],
      pendingDecisions: [],
      completedDecisions: [],
      disagreementState: 'none', // none | active_divergence | awaiting_council_review | reconciled | estranged_over_authority
      lastReturnSummary: null
    },
    bannerCustodyDaysOnDeath: 60,
    successionOrder: [
      'Legally eligible descendants under High Court-confirmed succession law; acknowledged natural children have no automatic claim',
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
      reason: `Hard Guardrail — Blocked by Canon & Consent Law: ${c.name} is under the minimum marriage age or explicitly protected as non-romantic.`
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
  const day = (simState.meta?.totalDaysElapsed || 0) + 1;

  if (kind === 'campaign_letter') {
    dyn.courierLettersSent++;
    dyn.aliyaBond = Math.min(100, dyn.aliyaBond + 3);
    simState.politics.aliyaBond = dyn.aliyaBond;
    simState.morality.stress = Math.max(0, simState.morality.stress - 10);
    if (simState.livingRealm) {
      recordDirectedRelationshipDelta(simState, 'aliya_jamiyeva', 'eldar_garamov', { affection: 3, trust: 1 }, {
        label: 'Sealed 55 km/day Campaign Letter',
        axis: 'affection',
        delta: 3,
        decayPerMonth: 0.5
      });
    }
    return {
      ok: true,
      scene: ROSE_GARDEN_SCENES[2],
      message: `Dispatched sealed private letter to Grand Duchess Aliya via 55 km/day courier (-10 Stress, Bond ${dyn.aliyaBond}/100).`
    };
  }

  const namedScene = ROSE_GARDEN_SCENES.find(s => s.id === kind);
  const idx = dyn.roseGardenVisitIndex % 2;
  const scene = namedScene || ROSE_GARDEN_SCENES[idx];
  if (!namedScene) dyn.roseGardenVisitIndex++;
  dyn.aliyaBond = Math.min(100, dyn.aliyaBond + scene.bondDelta);
  simState.politics.aliyaBond = dyn.aliyaBond;
  simState.morality.stress = Math.max(0, simState.morality.stress + scene.stressDelta);

  if (simState.livingRealm) {
    const deltas = {
      affection: scene.affectionDelta || 4,
      trust: kind === 'quiet_hearth_reconciliation' ? 4 : 1,
      resentment: scene.resentmentDelta || 0
    };
    if (kind === 'quiet_hearth_reconciliation' && dyn.regency && dyn.regency.disagreementState !== 'none') {
      dyn.regency.disagreementState = 'reconciled';
    }
    recordPersonalConsequence(simState, {
      eventId: `aliya_scene_${scene.id}_d${day}_${dyn.roseGardenVisitIndex}`,
      locationId: 'blackthorne_keep',
      day,
      historicalFact: `Eldar and Aliya shared a private quiet hour (${scene.title}).`,
      tags: ['dynasty', 'aliya', 'quiet_scene'],
      participants: [
        {
          npcId: 'aliya_jamiyeva',
          witnessedDirectly: true,
          interpretation: scene.id === 'quiet_hearth_reconciliation'
            ? 'Political friction still marks our council ledgers, yet tonight we spoke as husband and wife without false smiles.'
            : `${scene.title}: quiet warmth preserved beside the weight of winter governance.`,
          emotionalImpact: 0.55,
          salience: 0.78,
          relationDeltas: deltas,
          modifierLabel: scene.title
        }
      ]
    });
  }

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
  ensureTwoHearthsState(dyn);
  if (candidateId === 'mirelle_ashcombe' && dyn.articlesOfTwoHearths.status !== 'ratified') {
    return { ok: false, message: 'The Articles of the Two Hearths must be ratified before a second marriage contract with Lady Mirelle Ashcombe can be drafted.' };
  }
  if (!Array.isArray(dyn.marriageContracts)) dyn.marriageContracts = [];
  dyn.activeContracts = dyn.marriageContracts;

  if (dyn.marriageContracts.some(m => m.candidateId === candidateId && m.status !== 'void')) {
    return { ok: false, message: `A signed dynastic contract with ${check.candidate.name} is already on the register.` };
  }

  const isTwoHearths = candidateId === 'mirelle_ashcombe';
  const dowrySM = isTwoHearths
    ? Math.max(0, Math.min(8000, Number(terms.dowrySM) || 0))
    : Math.max(1500, Math.min(8000, Number(terms.dowrySM) || check.candidate.dowrySM || 3500));
  const grainCharterT = isTwoHearths
    ? Math.max(0, Math.min(250, Number(terms.grainCharterT) || 0))
    : Math.max(0, Math.min(250, Number(terms.grainCharterT) || 120));
  const proposedDay = (simState.meta?.totalDaysElapsed || 0) + 1;
  const contract = {
    id: `contract_${candidateId}_${proposedDay}`,
    candidateId,
    candidateName: check.candidate.name,
    polityId: check.candidate.polityId,
    dowrySM,
    grainCharterT,
    termsSummary: isTwoHearths
      ? `Proposed terms · ${dowrySM.toLocaleString()} SM · ${grainCharterT} t grain · separate signatures required`
      : `+${dowrySM.toLocaleString()} SM Dowry · +${grainCharterT} t Grain`,
    status: isTwoHearths ? 'drafted' : 'ratified',
    draftedDay: proposedDay,
    signedDay: isTwoHearths ? null : proposedDay,
    ...(isTwoHearths ? { signatures: { eldar_garamov: false, aliya_jamiyeva: false, mirelle_ashcombe: false } } : {})
  };
  dyn.marriageContracts.push(contract);
  if (!isTwoHearths) {
    simState.economy.treasurySM += dowrySM;
    simState.economy.grainStoresT = Math.min(
      simState.economy.grainCapacityT,
      simState.economy.grainStoresT + grainCharterT
    );
    simState.morality.legality = Math.min(100, simState.morality.legality + 5);
  }

  return {
    ok: true,
    contract,
    message: isTwoHearths
      ? `Drafted a proposed marriage contract with ${check.candidate.name}. No dowry, grain or authority is transferred; Eldar, Aliya and Mirelle must separately accept the final terms.`
      : `Ratified consenting-adult dynastic charter with ${check.candidate.name} (+${dowrySM.toLocaleString()} SM dowry, +${grainCharterT} t grain charter).`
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



/** Migrate dynasty saves while preserving Aliya as Eldar's established primary wife. */
export function ensureTwoHearthsState(dynasty) {
  if (!dynasty || typeof dynasty !== 'object') return null;
  if (!Array.isArray(dynasty.spouseIds)) dynasty.spouseIds = [dynasty.spouseId || 'aliya_jamiyeva'];
  if (!dynasty.spouseIds.includes('aliya_jamiyeva')) dynasty.spouseIds.unshift('aliya_jamiyeva');
  dynasty.spouseId = 'aliya_jamiyeva';
  if (!Array.isArray(dynasty.children)) dynasty.children = ['darian_garamov'];
  if (!dynasty.children.includes('darian_garamov')) dynasty.children.push('darian_garamov');
  const existing = dynasty.articlesOfTwoHearths && typeof dynasty.articlesOfTwoHearths === 'object'
    ? dynasty.articlesOfTwoHearths : {};
  const defaults = {
    status: 'proposed',
    candidateId: 'mirelle_ashcombe',
    stateNecessity: { submitted: false, established: false, evidence: null, recordedDay: null, reviewedBy: null, reviewedDay: null },
    consent: {
      aliya_jamiyeva: { status: 'pending', recordedDay: null, note: null },
      mirelle_ashcombe: { status: 'pending', recordedDay: null, note: null }
    },
    highCourt: { status: 'pending', docketId: null, decision: null, registeredDay: null },
    churchRecognition: { status: 'unresolved', authority: 'Church of the First Light' },
    articlesVersion: 1
  };
  dynasty.articlesOfTwoHearths = {
    ...defaults,
    ...existing,
    stateNecessity: {
      ...defaults.stateNecessity,
      ...(existing.stateNecessity || {}),
      submitted: existing.stateNecessity?.submitted ?? Boolean(existing.stateNecessity?.evidence),
      established: existing.stateNecessity?.reviewedBy === 'Domain High Court' && existing.stateNecessity?.established === true
    },
    consent: {
      aliya_jamiyeva: { ...defaults.consent.aliya_jamiyeva, ...(existing.consent?.aliya_jamiyeva || {}) },
      mirelle_ashcombe: { ...defaults.consent.mirelle_ashcombe, ...(existing.consent?.mirelle_ashcombe || {}) }
    },
    highCourt: { ...defaults.highCourt, ...(existing.highCourt || {}) },
    churchRecognition: { ...defaults.churchRecognition, ...(existing.churchRecognition || {}) }
  };
  return dynasty.articlesOfTwoHearths;
}
function unwrapDynastySimulation(simOrState) { return simOrState?.state && typeof simOrState.state === 'object' ? simOrState.state : simOrState; }
export function recordTwoHearthsStateNecessity(simOrState, evidence) {
  const state = unwrapDynastySimulation(simOrState);
  if (!state || typeof state !== 'object') return { ok: false, message: 'Missing campaign state.' };
  const dyn = state.dynasty || (state.dynasty = createInitialDynastyState());
  const articles = ensureTwoHearthsState(dyn);
  const text = String(evidence || '').trim();
  if (text.length < 40) return { ok: false, message: 'Record a specific, verifiable state necessity of at least forty characters.' };
  if (['ratified', 'solemnized', 'declined'].includes(articles.status)) return { ok: false, message: articles.status === 'declined' ? 'A recorded refusal ends this proposal; a new lawful proposal requires a separately reviewed process.' : 'Registered Articles cannot be rewritten through the proposal step.' };
  if (['aliya_jamiyeva', 'mirelle_ashcombe'].some(id => articles.consent[id]?.status !== 'pending')) {
    return { ok: false, message: 'The evidence record is locked once either woman has responded; a new proposal requires a separate reviewed process.' };
  }
  articles.stateNecessity = { submitted: true, established: false, evidence: text, recordedDay: (state.meta?.totalDaysElapsed || 0) + 1, reviewedBy: null, reviewedDay: null };
  articles.status = 'awaiting_consent';
  return { ok: true, articles, message: 'The public-necessity statement is submitted as an exhibit for High Court review; it is not yet a judicial finding and does not compel either woman to consent.' };
}
export function recordTwoHearthsConsent(simOrState, participantId, granted, note = '', source = null) {
  const state = unwrapDynastySimulation(simOrState);
  if (!state || typeof state !== 'object') return { ok: false, message: 'Missing campaign state.' };
  const dyn = state.dynasty || (state.dynasty = createInitialDynastyState());
  const articles = ensureTwoHearthsState(dyn);
  if (!['aliya_jamiyeva', 'mirelle_ashcombe'].includes(participantId)) return { ok: false, message: 'Only Aliya or Mirelle may record their own consent.' };
  const expectedDecision = granted === true ? 'GRANTED' : 'DECLINED';
  if (
    source?.type !== 'private_parley' ||
    source?.participantId !== participantId ||
    source?.authority !== 'roleplay_engine' ||
    source?.decision !== expectedDecision
  ) {
    return { ok: false, message: 'Consent can only be recorded from that participant’s own explicit private Parley decision.' };
  }
  if (['ratified', 'solemnized'].includes(articles.status)) return { ok: false, message: 'Registered Articles require a lawful amendment or dissolution process.' };
  if (articles.status === 'declined') return { ok: false, message: 'A recorded refusal ends this proposal; no later consent entry can overwrite it.' };
  if (!articles.stateNecessity?.submitted) return { ok: false, message: 'A public-necessity exhibit must be submitted before asking for consent.' };
  const recordedDay = (state.meta?.totalDaysElapsed || 0) + 1;
  articles.consent[participantId] = {
    status: granted === true ? 'granted' : 'declined',
    recordedDay,
    note: String(note || '').trim().slice(0, 1200),
    source: {
      type: source.type,
      authority: source.authority,
      participantId,
      decision: source.decision,
      recordedDay
    }
  };
  if (granted !== true) articles.status = 'declined';
  else articles.status = articles.consent.aliya_jamiyeva.status === 'granted' && articles.consent.mirelle_ashcombe.status === 'granted' ? 'awaiting_high_court' : 'awaiting_other_consent';
  return { ok: true, articles, message: granted === true ? 'Her explicit private Parley consent is recorded; the other woman’s decision and High Court review remain outstanding.' : 'She declined. The proposed second marriage cannot proceed.' };
}
export function registerTwoHearthsArticles(simOrState, { docketId = '' } = {}) {
  const state = unwrapDynastySimulation(simOrState);
  if (!state || typeof state !== 'object') return { ok: false, message: 'Missing campaign state.' };
  const dyn = state.dynasty || (state.dynasty = createInitialDynastyState());
  const articles = ensureTwoHearthsState(dyn);
  if (['ratified', 'solemnized', 'declined'].includes(articles.status)) return { ok: false, message: 'These Articles have already been resolved and cannot be re-registered.' };
  if (articles.status !== 'awaiting_high_court') return { ok: false, message: 'Both separately recorded consents are required before High Court registration.' };
  if (!articles.stateNecessity?.submitted) return { ok: false, message: 'Registration requires a submitted public-necessity exhibit for the Court to review.' };
  if (articles.consent?.aliya_jamiyeva?.status !== 'granted' || articles.consent?.mirelle_ashcombe?.status !== 'granted') return { ok: false, message: 'Registration requires Aliya’s and Mirelle’s separately recorded consent.' };
  const docket = String(docketId || '').trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{5,79}$/.test(docket)) return { ok: false, message: 'Enter a valid High Court docket reference of 6–80 letters, numbers or docket separators.' };

  const politics = state.politics || (state.politics = {});
  const highCourtCases = Array.isArray(politics.highCourtCases) ? politics.highCourtCases : (politics.highCourtCases = []);
  const caseId = 'case_two_hearths_articles';
  if (articles.highCourt?.status === 'submitted' || highCourtCases.some(kase => kase.id === caseId || kase.docketId === docket)) {
    return { ok: false, message: 'The Articles already have a High Court docket entry; resolve that case before taking another step.' };
  }

  highCourtCases.unshift({
    id: caseId,
    docketId: docket,
    title: 'Articles of the Two Hearths — High Court Petition',
    summary: `Docket ${docket}. Submitted public-necessity exhibit: ${articles.stateNecessity.evidence}. The Court must examine this claim and the separate consent of Grand Duchess Aliya and Lady Mirelle. A ruling cannot alter Serella’s established heir status, Aliya’s Regency Writ or Blackfen jurisdiction.`,
    resolved: false,
    choices: [
      { id: 'ratify_two_hearths_articles', label: 'Ratify the Articles after review of necessity and both consents', legality: 2, honour: 2, dread: 0, mercy: 1, treasury: 0 },
      { id: 'reject_two_hearths_articles', label: 'Reject the petition; the proposed second marriage cannot proceed', legality: 1, honour: 2, dread: 0, mercy: 1, treasury: 0 }
    ]
  });

  articles.highCourt = {
    status: 'submitted',
    docketId: docket,
    decision: null,
    registeredDay: (state.meta?.totalDaysElapsed || 0) + 1,
    caseId
  };
  return {
    ok: true,
    articles,
    message: `Petition ${docket} filed. The Articles remain unratified until the Domain High Court records its ruling in the Realm docket.`
  };
}
/** Record the Church's formal recognition outcome only from Pontiff-King Aurelian IX's private Parley. */
export function recordTwoHearthsChurchRecognition(simOrState, { decision = '', note = '', source = null } = {}) {
  const state = unwrapDynastySimulation(simOrState);
  if (!state || typeof state !== 'object') return { ok: false, message: 'Missing campaign state.' };
  const dyn = state.dynasty || (state.dynasty = createInitialDynastyState());
  const articles = ensureTwoHearthsState(dyn);
  const allowed = ['recognized', 'not_recognized', 'no_jurisdiction'];
  if (!allowed.includes(decision)) return { ok: false, message: 'The Church outcome must be recognized, not recognized or no jurisdiction.' };
  const expectedMarker = decision.toUpperCase();
  if (
    source?.type !== 'private_parley' ||
    source?.participantId !== 'aurelian_ix' ||
    source?.authority !== 'roleplay_engine' ||
    source?.decision !== expectedMarker
  ) {
    return { ok: false, message: 'Church recognition can only be recorded from Pontiff-King Aurelian IX’s own explicit private Parley ruling.' };
  }
  if (articles.status !== 'ratified' || articles.highCourt?.status !== 'ratified' || articles.stateNecessity?.established !== true) {
    return { ok: false, message: 'The High Court must first ratify the Articles and establish the submitted public necessity.' };
  }
  if (articles.consent?.aliya_jamiyeva?.status !== 'granted' || articles.consent?.mirelle_ashcombe?.status !== 'granted') {
    return { ok: false, message: 'Both women’s independently recorded private Parley consents are required before ecclesiastical review.' };
  }
  const finalContract = dyn.marriageContracts?.find(contract =>
    contract.candidateId === 'mirelle_ashcombe' &&
    contract.status === 'ratified' &&
    ['eldar_garamov', 'aliya_jamiyeva', 'mirelle_ashcombe'].every(id => contract.signatures?.[id] === true)
  );
  if (!finalContract) return { ok: false, message: 'A separately signed final marriage contract is required before the Church issues its recognition outcome.' };
  if (articles.churchRecognition?.status !== 'unresolved') {
    return { ok: false, message: 'The Church has already recorded its outcome; a new ruling requires a separate ecclesiastical appeal.' };
  }
  const recordedDay = (state.meta?.totalDaysElapsed || 0) + 1;
  articles.churchRecognition = {
    status: decision,
    authority: 'Church of the First Light',
    participantId: 'aurelian_ix',
    authorityName: 'Pontiff-King Aurelian IX',
    recordedBy: 'roleplay_engine',
    recordedDay,
    ruling: String(note || '').trim().slice(0, 1600),
    source: {
      type: source.type,
      authority: source.authority,
      participantId: source.participantId,
      decision: source.decision,
      recordedDay
    }
  };
  return {
    ok: true,
    articles,
    message: decision === 'recognized'
      ? 'Pontiff-King Aurelian IX has recorded the Church of the First Light’s recognition. The separate wedding action is now available.'
      : decision === 'not_recognized'
        ? 'Pontiff-King Aurelian IX has declined ecclesiastical recognition. A secular marriage remains a separate legal question and cannot be described as Church-recognized.'
        : 'Pontiff-King Aurelian IX has declared no ecclesiastical jurisdiction over this proposed marriage. The secular legal status must remain distinct from Church recognition.'
  };
}

/** Final terms require separate affirmative signatures from Eldar, Aliya and Mirelle. */
export function ratifyTwoHearthsMarriageContract(simOrState, { contractId = '', signatures = {} } = {}) {
  const state = unwrapDynastySimulation(simOrState);
  if (!state || typeof state !== 'object') return { ok: false, message: 'Missing campaign state.' };
  const dyn = state.dynasty || (state.dynasty = createInitialDynastyState());
  const articles = ensureTwoHearthsState(dyn);
  if (articles.status !== 'ratified') return { ok: false, message: 'The Articles of the Two Hearths must be High-Court registered before final contract signatures.' };
  if (articles.consent?.aliya_jamiyeva?.status !== 'granted' || articles.consent?.mirelle_ashcombe?.status !== 'granted') {
    return { ok: false, message: 'The separate prior consent record from Aliya and Mirelle is required.' };
  }
  const contract = dyn.marriageContracts?.find(item => item.id === contractId && item.candidateId === 'mirelle_ashcombe');
  if (!contract || contract.status !== 'drafted') return { ok: false, message: 'A current draft of the Mirelle marriage contract is required.' };
  const requiredSignatures = ['eldar_garamov', 'aliya_jamiyeva', 'mirelle_ashcombe'];
  if (!requiredSignatures.every(id => signatures[id] === true)) {
    return { ok: false, message: 'Final contract ratification requires separate affirmative signatures from Eldar, Aliya and Mirelle.' };
  }
  contract.signatures = Object.fromEntries(requiredSignatures.map(id => [id, true]));
  contract.status = 'ratified';
  contract.ratifiedDay = (state.meta?.totalDaysElapsed || 0) + 1;
  contract.signedDay = contract.ratifiedDay;
  return {
    ok: true,
    contract,
    message: 'The final contract terms are separately accepted by Eldar, Aliya and Mirelle. No dowry, grain, title or jurisdiction is transferred by signature alone; a separate wedding action is still required.'
  };
}

export function solemnizeTwoHearthsMarriage(simOrState, { candidateId = 'mirelle_ashcombe' } = {}) {
  const state = unwrapDynastySimulation(simOrState);
  if (!state || typeof state !== 'object') return { ok: false, message: 'Missing campaign state.' };
  const dyn = state.dynasty || (state.dynasty = createInitialDynastyState());
  const articles = ensureTwoHearthsState(dyn);
  if (candidateId !== 'mirelle_ashcombe' || articles.status !== 'ratified') return { ok: false, message: 'The Articles must be ratified before a wedding can be solemnized.' };
  if (articles.consent.aliya_jamiyeva.status !== 'granted' || articles.consent.mirelle_ashcombe.status !== 'granted') return { ok: false, message: 'Both women’s recorded consent is required.' };
  if (!['recognized', 'not_recognized', 'no_jurisdiction'].includes(articles.churchRecognition?.status)) {
    return { ok: false, message: 'The Church of the First Light recognition question remains unresolved. The wedding cannot be recorded until its competent authority issues an outcome.' };
  }
  const finalContract = dyn.marriageContracts?.find(contract => contract.candidateId === candidateId && contract.status === 'ratified');
  if (!finalContract || !['eldar_garamov', 'aliya_jamiyeva', 'mirelle_ashcombe'].every(id => finalContract.signatures?.[id] === true)) {
    return { ok: false, message: 'A final adult contract with separate Eldar, Aliya and Mirelle signatures is required first.' };
  }
  if (!Array.isArray(dyn.spouseIds)) dyn.spouseIds = ['aliya_jamiyeva'];
  if (!dyn.spouseIds.includes(candidateId)) dyn.spouseIds.push(candidateId);
  dyn.spouseId = 'aliya_jamiyeva';
  articles.status = 'solemnized';
  dyn.completedWeddings ||= [];
  dyn.completedWeddings.unshift({ id: `two_hearths_wedding_${(state.meta?.totalDaysElapsed || 0) + 1}`, label: 'The Articles of the Two Hearths — Marriage to Lady Mirelle Ashcombe', day: (state.meta?.totalDaysElapsed || 0) + 1, costSM: 0, grainT: 0, securityPassed: false, securitySummary: 'No military strength is created or changed.' });
  return { ok: true, message: 'Mirelle is recorded as a second wife. Aliya remains first wife and Standing Civil Regent; Mirelle retains Blackfen jurisdiction.' };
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

function ensureRegencyStructure(dyn) {
  ensureHouseholdAdministrationState(dyn);
  if (!dyn.regency) {
    dyn.regency = {
      inEffect: false,
      regentId: 'aliya_jamiyeva',
      daysAwayFromDomain: 0,
      incapacitatedDays: 0,
      triggerReason: null,
      activatedOnDay: null,
      lastAuditDay: null,
      stewardshipActionsLog: [],
      pendingDecisions: [],
      completedDecisions: [],
      disagreementState: 'none',
      lastReturnSummary: null
    };
  }
  const reg = dyn.regency;
  if (!Number.isFinite(Number(reg.incapacitatedDays))) reg.incapacitatedDays = 0;
  if (reg.triggerReason === undefined) reg.triggerReason = null;
  if (!Array.isArray(reg.stewardshipActionsLog)) reg.stewardshipActionsLog = [];
  if (!Array.isArray(reg.pendingDecisions)) reg.pendingDecisions = [];
  if (!Array.isArray(reg.completedDecisions)) reg.completedDecisions = [];
  if (!reg.disagreementState) reg.disagreementState = 'none';
  return reg;
}

/**
 * Standing Regency Writ Daily Execution:
 * Tracks consecutive days Grand Duke Eldar spends outside Garamov Domain or recovering from
 * defined battlefield incapacity (`incapacitatedDays > 0`).
 * After regencyTriggerDaysUnreachable (14 days) or severe incapacity, formally transfers civil Domain
 * administration to Grand Duchess Aliya Jamiyeva, who makes real grounded fiscal,
 * grain, and rationing decisions from live Domain numbers and preserves them for
 * council review upon Eldar's recovery or return.
 */
export function tickStandingRegencyDaily(simOrState, graph = null) {
  const s = unwrapState(simOrState);
  if (!s) return null;
  const dyn = s.dynasty || (s.dynasty = createInitialDynastyState());
  const reg = ensureRegencyStructure(dyn);
  const threshold = Number(dyn.regencyTriggerDaysUnreachable || 14);
  const currentDay = (s.meta?.totalDaysElapsed || 0) + 1;
  const locId = s.logistics?.playerParty?.locationId || 'blackthorne_keep';
  const locPolity = graph?.getNode?.(locId)?.polityId
    || (s.livingRealm?.settlementStates?.[locId]?.ownerPolityId)
    || 'garamov_domain';
  const insideDomain = locPolity === 'garamov_domain' || locId === 'blackthorne_keep' || locId === 'frostgate';

  if ((reg.incapacitatedDays || 0) > 0) {
    reg.incapacitatedDays = Math.max(0, (reg.incapacitatedDays || 0) - 1);
  }
  const stillIncapacitated = (reg.incapacitatedDays || 0) > 0;

  if (insideDomain && !stillIncapacitated) {
    let returnSummary = null;
    if (reg.inEffect) {
      const actions = reg.stewardshipActionsLog?.length || 0;
      const pendingCount = reg.pendingDecisions.length;
      const hasConflict = reg.pendingDecisions.some(d => d.clashesWithEldarPledge);
      const wasIncapacity = reg.triggerReason === 'severe_incapacity';
      reg.inEffect = false;
      reg.triggerReason = null;
      reg.lastAuditDay = currentDay;
      if (hasConflict) {
        reg.disagreementState = 'awaiting_council_review';
        returnSummary = `Standing Regency concluded on Eldar's ${wasIncapacity ? 'recovery' : 'return'} (Day ${currentDay}): Aliya handed back civil seals with ${pendingCount} enacted decree(s) awaiting council review—and stands behind her numbers.`;
      } else {
        s.politics.aliyaBond = Math.min(100, (s.politics.aliyaBond || 86) + 3);
        returnSummary = `Standing Regency concluded cleanly on Eldar's ${wasIncapacity ? 'recovery' : 'return'} (Day ${currentDay}): Grand Duchess Aliya surrendered civil seals with ${actions} audited stewardship decrees.`;
      }
      reg.lastReturnSummary = returnSummary;
      reg.stewardshipActionsLog.unshift({ day: currentDay, text: 'Formal return of civil seals to Grand Duke Eldar.' });
      if (reg.stewardshipActionsLog.length > 16) reg.stewardshipActionsLog.length = 16;
    }
    reg.daysAwayFromDomain = 0;
    return returnSummary ? { transitioned: 'ended', message: returnSummary, pendingDecisions: reg.pendingDecisions } : null;
  }

  if (insideDomain) {
    reg.daysAwayFromDomain = 0;
  } else {
    reg.daysAwayFromDomain = (reg.daysAwayFromDomain || 0) + 1;
  }

  if (!reg.inEffect && dyn.regencyWritActive && (reg.daysAwayFromDomain >= threshold || stillIncapacitated)) {
    reg.inEffect = true;
    reg.regentId = 'aliya_jamiyeva';
    reg.triggerReason = stillIncapacitated ? 'severe_incapacity' : 'unreachable_14d';
    reg.activatedOnDay = currentDay;
    const msg = stillIncapacitated
      ? `Standing Regency Writ Invoked (Day ${currentDay}): Eldar incapacitated (${reg.incapacitatedDays}d recovery); Grand Duchess Aliya Jamiyeva assumes civil Domain stewardship.`
      : `Standing Regency Writ Invoked (Day ${currentDay}): Eldar absent ${reg.daysAwayFromDomain} days; Grand Duchess Aliya Jamiyeva assumes civil Domain stewardship.`;
    reg.stewardshipActionsLog.unshift({ day: currentDay, text: 'Civil seals assumed under Standing Regency Writ.' });
    if (Array.isArray(s.alerts)) {
      s.alerts.unshift({
        id: `regency_active_${currentDay}`,
        kind: 'dynasty',
        title: 'Standing Regency Active — Aliya Governs Blackthorne',
        detail: msg,
        read: false
      });
      if (s.alerts.length > 24) s.alerts.length = 24;
    }
    return { transitioned: 'activated', message: msg };
  }

  if (reg.inEffect) {
    // Civil Domain unrest stabilization (+1.2/day across Garamov seats)
    const settlements = s.livingRealm?.settlementStates || {};
    for (const st of Object.values(settlements)) {
      if (st && st.ownerPolityId === 'garamov_domain' && st.unrest > 0) {
        st.unrest = Math.max(0, Number((st.unrest - 1.2).toFixed(1)));
      }
    }

    const eco = s.economy;
    const flags = s.politics?.storyFlags || {};
    const hasPendingOrDone = (kind) => reg.pendingDecisions.some(d => d.kind === kind) || reg.completedDecisions.some(d => d.kind === kind);

    // 1. Emergency Frostgate granary tender if reserves dip dangerously while solvent
    if (eco && eco.grainStoresT < 1350 && (eco.pendingGrainImportsT || 0) < 120 && eco.treasurySM > 6000) {
      const unitP = Number(eco.marketHistory?.goldmereGrainPrice || 18);
      const costSM = 250 * unitP;
      if (eco.treasurySM >= costSM) {
        eco.treasurySM -= costSM;
        eco.pendingGrainImportsT = (eco.pendingGrainImportsT || 0) + 250;
        const text = `Aliya contracted 250 t emergency grain at Frostgate Yard (${costSM.toLocaleString()} SM).`;
        reg.stewardshipActionsLog.unshift({ day: currentDay, text });
        if (reg.stewardshipActionsLog.length > 16) reg.stewardshipActionsLog.length = 16;
        if (!hasPendingOrDone('emergency_grain_contract')) {
          reg.pendingDecisions.push({
            id: `reg_grain_d${currentDay}`,
            kind: 'emergency_grain_contract',
            title: 'Frostgate Emergency Granary Contract',
            day: currentDay,
            rationale: `Stores dipped to ${Math.round(eco.grainStoresT)} t (below 1,350 t winter safety floor); contracted 250 t at ${unitP} SM/t (${costSM.toLocaleString()} SM).`,
            figures: { grainStoresT: Math.round(eco.grainStoresT), tonnes: 250, unitPriceSM: unitP, costSM, treasuryAfterSM: Math.round(eco.treasurySM) },
            clashesWithEldarPledge: true,
            status: 'enacted_pending_review'
          });
        }
      }
    }

    // 2. Grounded Regency Fiscal Decision: Winter Levy when treasury < 24,000 SM or mine labor strained
    const reservistsCalled = Number(s.logistics?.domainForces?.reservistsCalled || 0);
    const treasuryLow = eco && eco.treasurySM < 24000;
    const taxStrained = eco && ((eco.activeLaborPenaltyPct || 0) >= 4 || treasuryLow);
    if (eco && taxStrained && !hasPendingOrDone('winter_levy')) {
      const prevTax = Number(eco.taxRatePct || 10);
      const newTax = Math.min(15, Math.max(prevTax + 2, 12));
      const levyYieldSM = 1400;
      const hadReliefPledge = Boolean(flags['evt_aliya_seal_council:tax_relief']);
      eco.taxRatePct = newTax;
      eco.treasurySM += levyYieldSM;
      if (settlements.ironvein) settlements.ironvein.unrest = Math.min(100, (settlements.ironvein.unrest || 10) + 4);
      const decision = {
        id: `reg_winter_levy_d${currentDay}`,
        kind: 'winter_levy',
        title: hadReliefPledge ? 'Winter Excise & Mining Assessment (Overrides Tax Relief)' : 'Emergency Winter Coinage & Excise Levy',
        day: currentDay,
        rationale: `Treasury stood at ${Math.round(eco.treasurySM - levyYieldSM).toLocaleString()} SM${reservistsCalled > 0 ? ` with ${reservistsCalled} reservists pulled from mines` : ''}; raised assessment from ${prevTax}% to ${newTax}% (+${levyYieldSM.toLocaleString()} SM) to keep frost-watch payrolls solvent.`,
        figures: {
          previousTaxPct: prevTax,
          newTaxPct: newTax,
          treasuryRaisedSM: levyYieldSM,
          treasuryAfterSM: Math.round(eco.treasurySM),
          reservistsCalled
        },
        clashesWithEldarPledge: true,
        status: 'enacted_pending_review'
      };
      reg.pendingDecisions.push(decision);
      reg.disagreementState = 'active_divergence';
      reg.stewardshipActionsLog.unshift({ day: currentDay, text: `Aliya enacted Winter Levy (${prevTax}% -> ${newTax}%, +${levyYieldSM.toLocaleString()} SM) under regency.` });
      if (reg.stewardshipActionsLog.length > 16) reg.stewardshipActionsLog.length = 16;

      if (s.livingRealm) {
        recordPersonalConsequence(s, {
          eventId: decision.id,
          locationId: 'blackthorne_keep',
          day: currentDay,
          historicalFact: `While Eldar was absent beyond the Domain, Regent Aliya enacted a ${newTax}% Winter Levy (+${levyYieldSM} SM).`,
          tags: ['regency', 'aliya', 'winter_levy'],
          participants: [
            {
              npcId: 'aliya_jamiyeva',
              witnessedDirectly: true,
              interpretation: `Treasury dropped to ${Math.round(eco.treasurySM - levyYieldSM).toLocaleString()} SM; the miners grumble, yet winter soldiers cannot eat sympathy.`,
              emotionalImpact: -0.25,
              salience: 0.88,
              unresolved: true,
              relationDeltas: { respect: 2 },
              modifierLabel: 'Enacted Unpopular Winter Levy as Regent'
            }
          ]
        });
      }
    }

    // 3. Southern Campaign Supply vs Civilian Hearth Rationing
    const mobilized = Number(s.logistics?.blackBanner?.mobilizedStrength || 200);
    if (eco && mobilized >= 420 && eco.grainStoresT < 1750 && !hasPendingOrDone('southern_campaign_ration')) {
      const heldT = 180;
      const decision = {
        id: `reg_southern_ration_d${currentDay}`,
        kind: 'southern_campaign_ration',
        title: 'Held Civilian Hearth Reserve Against Southern Baggage Requisition',
        day: currentDay,
        rationale: `With ${mobilized} Banner troops drawing field supply and only ${Math.round(eco.grainStoresT)} t stored for 7-8 winter months, Aliya withheld ${heldT} t from southern expedition wagons to guarantee Blackthorne & 18 village kitchens.`,
        figures: { mobilizedStrength: mobilized, grainStoresT: Math.round(eco.grainStoresT), protectedHearthT: heldT },
        clashesWithEldarPledge: true,
        status: 'enacted_pending_review'
      };
      reg.pendingDecisions.push(decision);
      if (reg.disagreementState === 'none') reg.disagreementState = 'active_divergence';
      reg.stewardshipActionsLog.unshift({ day: currentDay, text: `Aliya locked ${heldT} t civilian hearth grain in Frostgate vaults against southern field draw.` });
      if (reg.stewardshipActionsLog.length > 16) reg.stewardshipActionsLog.length = 16;
    }
  }
  return null;
}

/**
 * Review, accept, compromise on, or unilaterally reverse an independent regency decision enacted by Aliya Jamiyeva.
 * Preserves emotional separation: reversing unilaterally damages trust & raises resentment without wiping affection.
 */
export function reviewAliyaRegencyDecision(simOrState, decisionId = null, resolution = 'accept_stewardship') {
  const s = unwrapState(simOrState);
  if (!s) return { ok: false, message: 'Missing simulation state.' };
  const dyn = s.dynasty || (s.dynasty = createInitialDynastyState());
  const reg = ensureRegencyStructure(dyn);
  const currentDay = (s.meta?.totalDaysElapsed || 0) + 1;

  if (resolution === 'private_reconciliation') {
    reg.disagreementState = 'reconciled';
    s.morality.stress = Math.max(0, (s.morality.stress || 12) - 14);
    dyn.aliyaBond = Math.min(100, (dyn.aliyaBond || 86) + 4);
    s.politics.aliyaBond = dyn.aliyaBond;
    if (s.livingRealm) {
      recordPersonalConsequence(s, {
        eventId: `aliya_reconcile_d${currentDay}`,
        locationId: 'blackthorne_keep',
        day: currentDay,
        historicalFact: 'Eldar and Aliya held a candid private reconciliation over the regency ledgers.',
        tags: ['regency', 'aliya', 'reconciliation'],
        participants: [
          {
            npcId: 'aliya_jamiyeva',
            witnessedDirectly: true,
            interpretation: 'He did not force me to unsay my arithmetic, and I saw the strain behind his crown. Marriage survives honest dispute.',
            emotionalImpact: 0.65,
            salience: 0.88,
            fulfilledPledge: true,
            relationDeltas: { affection: 6, trust: 7, respect: 5, resentment: -10 },
            modifierLabel: 'Private Regency Reconciliation'
          }
        ]
      });
    }
    return {
      ok: true,
      resolution,
      disagreementState: reg.disagreementState,
      message: 'Shared an honest reconciliation with Grand Duchess Aliya; council tension healed without erasing either partner\'s ledger record.'
    };
  }

  const idx = decisionId
    ? reg.pendingDecisions.findIndex(d => d.id === decisionId || d.kind === decisionId)
    : 0;
  if (idx < 0 || !reg.pendingDecisions[idx]) {
    return { ok: false, message: 'No matching pending regency decision awaiting review.' };
  }
  const decision = reg.pendingDecisions[idx];
  const eco = s.economy || {};
  let summaryMsg = '';
  let aliyaInterpretation = '';
  let aliyaDeltas = {};
  let unresolved = false;

  if (resolution === 'accept_stewardship') {
    decision.status = 'accepted';
    decision.resolvedDay = currentDay;
    s.morality.legality = Math.min(100, (s.morality.legality || 56) + 4);
    s.morality.honour = Math.min(100, (s.morality.honour || 42) + 3);
    aliyaInterpretation = `Eldar stood behind my ${decision.title} in open council rather than scapegoating his regent.`;
    aliyaDeltas = { trust: 8, respect: 10, affection: 3, resentment: -6 };
    summaryMsg = `Confirmed Aliya's regency act ("${decision.title}") with full sovereign seal.`;
  } else if (resolution === 'negotiate_compromise') {
    decision.status = 'compromised';
    decision.resolvedDay = currentDay;
    if (decision.kind === 'winter_levy' && eco) {
      eco.taxRatePct = Math.max(8, (decision.figures?.newTaxPct || eco.taxRatePct || 12) - 1);
      if (eco.treasurySM >= 450) eco.treasurySM -= 450;
      const iv = s.livingRealm?.settlementStates?.ironvein;
      if (iv) iv.unrest = Math.max(0, (iv.unrest || 10) - 3);
    } else if (decision.kind === 'southern_campaign_ration' && eco) {
      eco.pendingGrainImportsT = (eco.pendingGrainImportsT || 0) + 90;
    }
    s.morality.honour = Math.min(100, (s.morality.honour || 42) + 5);
    s.morality.mercy = Math.min(100, (s.morality.mercy || 22) + 4);
    aliyaInterpretation = `We adjusted "${decision.title}" together over real numbers—neither pride nor mine-work paid the whole cost alone.`;
    aliyaDeltas = { trust: 6, respect: 9, affection: 4, resentment: -6 };
    summaryMsg = `Negotiated a balanced council compromise on "${decision.title}".`;
  } else if (resolution === 'reverse_unilaterally') {
    decision.status = 'reversed_unilaterally';
    decision.resolvedDay = currentDay;
    unresolved = true;
    if (decision.kind === 'winter_levy' && eco) {
      eco.taxRatePct = decision.figures?.previousTaxPct ?? 10;
      const rebate = Math.min(eco.treasurySM || 0, Math.round((decision.figures?.treasuryRaisedSM || 1400) * 0.6));
      eco.treasurySM = Math.max(0, (eco.treasurySM || 0) - rebate);
    } else if (decision.kind === 'emergency_grain_contract' && eco) {
      // Cannot undo contracted grain already dispatched, only freeze future tenders (Aliya notes futility)
    }
    reg.disagreementState = 'estranged_over_authority';
    s.morality.dread = Math.min(100, (s.morality.dread || 18) + 4);
    // Preserve affection independently while trust drops & resentment rises!
    aliyaInterpretation = `Eldar struck down "${decision.title}" by fiat after my regency carried Blackthorne through ${reg.activatedOnDay ? 'his absence' : 'the crisis'}. Love does not blind me to being overruled.`;
    aliyaDeltas = { trust: -12, respect: -8, resentment: 15, affection: 0 };
    summaryMsg = `Unilaterally reversed Aliya's regency act ("${decision.title}"); she yields the seal with open fiscal dissent.`;
  } else {
    return { ok: false, message: `Unknown regency review resolution: ${resolution}` };
  }

  reg.pendingDecisions.splice(idx, 1);
  reg.completedDecisions.unshift(decision);
  if (reg.completedDecisions.length > 20) reg.completedDecisions.length = 20;
  if (resolution !== 'reverse_unilaterally' && reg.pendingDecisions.length === 0) {
    reg.disagreementState = 'reconciled';
  }
  reg.stewardshipActionsLog.unshift({ day: currentDay, text: summaryMsg });
  if (reg.stewardshipActionsLog.length > 16) reg.stewardshipActionsLog.length = 16;

  if (s.livingRealm) {
    recordPersonalConsequence(s, {
      eventId: `regency_review_${decision.id}_${resolution}`,
      locationId: 'blackthorne_keep',
      day: currentDay,
      historicalFact: `Grand Duke Eldar reviewed Regent Aliya's decree (${decision.title}) with resolution: ${resolution}.`,
      tags: ['regency', 'aliya', resolution],
      participants: [
        {
          npcId: 'aliya_jamiyeva',
          witnessedDirectly: true,
          interpretation: aliyaInterpretation,
          emotionalImpact: resolution === 'reverse_unilaterally' ? -0.68 : 0.45,
          salience: 0.9,
          unresolved,
          relationDeltas: aliyaDeltas,
          modifierLabel: `Regency Review: ${resolution.replace(/_/g, ' ')}`
        }
      ]
    });
  }

  return {
    ok: true,
    resolution,
    decision,
    disagreementState: reg.disagreementState,
    pendingCount: reg.pendingDecisions.length,
    message: summaryMsg
  };
}

// Courtship eligibility and present consent are separate decisions.
export function getAdultDialogueEligibility(speaker = {}) {
  const candidate = COURTSHIP_CANDIDATES.find(c => c.id === speaker.id);
  const age = speaker.age ?? speaker.ageAtCampaignStart ?? candidate?.age;
  if (speaker.minorLocked || candidate?.minorLocked || !Number.isFinite(age) || age < DYNASTIC_GUARDRAILS.minimumMarriageAge || DYNASTIC_GUARDRAILS.nonRomanticMinorIds.includes(speaker.id)) return { eligible: false, reason: 'age_or_unknown' };
  if (candidate?.kinLocked || DYNASTIC_GUARDRAILS.kinLockedIds.includes(speaker.id) || ['togrul_garamov', 'vane_garamov', 'roderan_garamov', 'elira_garamov'].includes(speaker.id)) return { eligible: false, reason: 'kinship' };
  if (candidate && !candidate.romanceEligible) return { eligible: false, reason: 'canon' };
  return { eligible: true, reason: null };
}

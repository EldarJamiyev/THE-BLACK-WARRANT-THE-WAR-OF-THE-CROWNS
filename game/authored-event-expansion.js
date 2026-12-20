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
import {
  WHITEBARROW_PROCEEDINGS_SEEDS,
  FROST_LEDGER_SURVEY_SEEDS,
  FRONTIER_WATCH_VERIFICATION_SEEDS,
  COURIER_ACCESS_REVIEW_SEEDS,
  DYNASTIC_REGISTER_FAMILY_SEEDS,
  REGENCY_CONTINUITY_DRILL_SEEDS,
  BLACK_BANNER_READINESS_GATES_SEEDS,
  BLACKTHORNE_ACADEMY_QUALIFICATION_SEEDS,
  IRONVEIN_ARMOUR_CHAIN_SEEDS,
  GREYBRIDGE_WINTER_GRAIN_SEEDS
} from './authored-events/garamov-domain-integration.js';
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

const WHITEBARROW_WITH_OPERATIONS = withDomainOperationDeltas(
  WHITEBARROW_PROCEEDINGS_SEEDS, 'court', 'halric_sorne', {
    1: [
      { counters:{whitebarrowRestitutionReviews:1}, summary:'The Whitebarrow restitution file enters an independent Court review.' },
      { counters:{whitebarrowRestitutionReviews:1}, summary:'The submitted schedule is provisionally registered for later review.' },
      { counters:{whitebarrowRestitutionReviews:1,unreviewedRestitutionSchedules:1}, summary:'The submitted total is carried forward without a completed evidentiary review.' }
    ],
    2: [
      { counters:{indemnityTaxSeparations:1,treasuryReceiptReconciliations:1}, summary:'Indemnity and ordinary Domain tax entries are kept in separate ledgers.' },
      { counters:{indemnityTaxSeparations:1}, summary:'The tax and restitution accounts remain legally distinct during provisional cross-reference.' },
      { counters:{unreviewedRestitutionSchedules:1}, summary:'A provisional credit is carried without final proof of the underlying receipt.' }
    ],
    3: [
      { counters:{commandResponsibilityFindings:1,reasonedPrecedents:1}, summary:'The published account separates established command responsibility from unresolved individual conduct.' },
      { counters:{commandResponsibilityFindings:1,witnessHearings:1}, summary:'Household testimony is appended to a narrow finding with unresolved figures marked.' },
      { counters:{proceduralFindings:1}, summary:'The public statement is restricted pending further authentication.' }
    ]
  }
);
const FROST_LEDGER_WITH_OPERATIONS = withDomainOperationDeltas(
  FROST_LEDGER_SURVEY_SEEDS, 'field', 'harlan_wycliffe', {
    1: [
      { counters:{surveySheetReconciliations:1}, summary:'The fourteen district sheets are reconciled against their principal pillar ledgers.' },
      { counters:{surveySheetReconciliations:1}, summary:'A provisional survey comparison is recorded with unresolved sheets marked.' },
      { counters:{surveySheetReconciliations:1}, summary:'The survey reconciliation is deferred pending a second review.' }
    ],
    2: [
      { counters:{externalPassageVerifications:1}, summary:'Only verified external Deep Reach passages enter the operational annex.' },
      { counters:{externalPassageVerifications:1}, summary:'The external index is published without coordinates or a surface-map inference.' },
      { counters:{externalPassageVerifications:1}, summary:'The least-corroborated external references are suspended from operational use.' }
    ],
    3: [
      { counters:{pillarLedgerAudits:1}, summary:'The closed-frontier survey is published without an internal Deep Reach entrance.' },
      { counters:{pillarLedgerAudits:1}, summary:'The provisional report keeps unverified approaches visibly excluded.' },
      { counters:{pillarLedgerAudits:1}, summary:'The surface survey remains open without changing the sealed frontier.' }
    ]
  }
);
const FRONTIER_WATCH_WITH_OPERATIONS = withDomainOperationDeltas(
  FRONTIER_WATCH_VERIFICATION_SEEDS, 'field', 'torren_reed', {
    1: [
      { counters:{watchSignalVerifications:1}, summary:'A rotating watch report is held until the original station log and relief witness arrive.' },
      { counters:{watchSignalVerifications:1}, summary:'Odran's second-source check is requested without moving the watch.' },
      { counters:{alarmEscalations:1,watchSignalVerifications:1}, summary:'A general readiness notice is raised while the signal remains unverified.' }
    ],
    2: [
      { counters:{watchRelayCrossChecks:1}, summary:'The beacon and outer signal books are compared against an independent road observation.' },
      { counters:{watchRelayCrossChecks:1}, summary:'The standing sequence is retained while Rimegate Bend receives an independent check.' },
      { counters:{watchRelayCrossChecks:1}, summary:'The central copy is checked against the local witness before the discrepancy is closed.' }
    ],
    3: [
      { counters:{frontierRegisterChecks:1}, summary:'The current post and historic Sealfort battle remain separate register entries.' },
      { counters:{frontierRegisterChecks:1}, summary:'A lawful-observation maintenance inspection is recorded; the condemned track remains sealed.' },
      { counters:{frontierRegisterChecks:1}, summary:'The old register is retained with a dated independent watch check.' }
    ]
  }
);
const COURIER_ACCESS_WITH_OPERATIONS = withDomainOperationDeltas(
  COURIER_ACCESS_REVIEW_SEEDS, 'civic', 'odran_voss', {
    1: [
      { counters:{accessScheduleReviews:1}, summary:'The Keep schedule is reconciled against the original and the key register.' },
      { counters:{accessScheduleReviews:1}, summary:'Schedule circulation is narrowed to the offices that require it.' },
      { counters:{accessScheduleReviews:1,unreviewedAccessChanges:1}, summary:'Unexplained annotations are carried into a procedural review.' }
    ],
    2: [
      { counters:{courierHandoverAudits:1}, summary:'The sealed dispatch remains unopened until the handover is confirmed.' },
      { counters:{courierHandoverAudits:1}, summary:'Restricted custody is retained until a second receipt is signed.' },
      { counters:{courierHandoverAudits:1}, summary:'The packet is returned through the verified courier chain unopened.' }
    ],
    3: [
      { counters:{counterWatchProceduralFindings:1}, summary:'A limited procedural finding preserves source identities and avoids an unsupported accusation.' },
      { counters:{counterWatchProceduralFindings:1}, summary:'A compartmentalised follow-up review is assigned an explicit evidentiary threshold.' },
      { counters:{counterWatchProceduralFindings:1}, summary:'The review closes as inconclusive while the original records remain available.' }
    ]
  }
);
const FAMILY_REGISTER_WITH_OPERATIONS = withDomainOperationDeltas(
  DYNASTIC_REGISTER_FAMILY_SEEDS, 'civic', 'serella_garamov', {
    1: [
      { counters:{dynasticSourceChecks:1}, summary:'Darian's acknowledged parentage is recorded without creating an automatic succession claim.' },
      { counters:{dynasticSourceChecks:1}, summary:'Family context is added separately from the legal heir record.' },
      { counters:{dynasticSourceChecks:1}, summary:'Any proposed legal change is referred to the High Court without altering the current entry.' }
    ],
    2: [
      { counters:{familyCorrespondenceChecks:1}, summary:'Eveline's correspondence is compared with the authenticated House entry.' },
      { counters:{familyCorrespondenceChecks:1}, summary:'The copy is filed as family correspondence, not a new succession instrument.' },
      { counters:{familyCorrespondenceChecks:1}, summary:'The correspondence is returned for a clearer provenance statement.' }
    ],
    3: [
      { counters:{householdBoundaryReviews:1}, summary:'The household arrangement is recorded separately from succession law.' },
      { counters:{householdBoundaryReviews:1}, summary:'Eveline's written view is invited without treating her as a political asset.' },
      { counters:{householdBoundaryReviews:1}, summary:'Only a genuine legal dispute is referred to the High Court.' }
    ]
  }
);
const REGENCY_DRILL_WITH_OPERATIONS = withDomainOperationDeltas(
  REGENCY_CONTINUITY_DRILL_SEEDS, 'civic', 'aliya_jamiyeva', {
    1: [
      { counters:{regencyTriggerExercises:1}, summary:'The fourteen-day civil trigger is rehearsed as a non-operative tabletop case.' },
      { counters:{regencyTriggerExercises:1}, summary:'Civil accounts and court handovers are tested without activating the Writ.' },
      { counters:{regencyTriggerExercises:1}, summary:'The rehearsal is deferred until deputy copies are checked.' }
    ],
    2: [
      { counters:{commandContinuityExercises:1}, summary:'The ordinary absence response and post-death sixty-day defensive boundary are recorded separately.' },
      { counters:{commandContinuityExercises:1}, summary:'The defensive Bastion handover is rehearsed without issuing a live order.' },
      { counters:{commandContinuityExercises:1}, summary:'The Charter wording is referred for legal review.' }
    ],
    3: [
      { counters:{continuityDrillRecordAudits:1}, summary:'The hypothetical date is removed from live chronology and retained only in the drill file.' },
      { counters:{continuityDrillRecordAudits:1}, summary:'A clearly labelled training copy is preserved with civil and military acknowledgements.' },
      { counters:{continuityDrillRecordAudits:1}, summary:'The exercise record is held until original and corrected copies are reconciled.' }
    ]
  }
);
const READINESS_WITH_OPERATIONS = withDomainOperationDeltas(
  BLACK_BANNER_READINESS_GATES_SEEDS, 'field', 'aldwin_crowe', {
    1: [
      { counters:{readiness24hReviews:1}, summary:'The 420-person twenty-four-hour readiness gate is checked against named rolls and inspected equipment.' },
      { counters:{readiness24hReviews:1}, summary:'A provisional count excludes disputed or uninspected entries.' },
      { counters:{readiness24hReviews:1}, summary:'The gate report is held until company and central-cadre records agree.' }
    ],
    2: [
      { counters:{readiness72hMusters:1,returningLineRollAudits:1}, summary:'The 650-person seventy-two-hour report is checked against the NCO recovery roll.' },
      { counters:{readiness72hMusters:1,returningLineRollAudits:1}, summary:'Confirmed names are reported while unresolved statuses remain attached.' },
      { counters:{readiness72hMusters:1,returningLineRollAudits:1}, summary:'An alarm is raised without changing any absent person's status.' }
    ],
    3: [
      { counters:{readiness7dMusters:1,mountPoolInspections:1}, summary:'The 800 field billets are checked against the existing 360–420 campaign-horse planning pool.' },
      { counters:{readiness7dMusters:1,mountPoolInspections:1}, summary:'A lower immediately supportable mounted contingent is recorded.' },
      { counters:{readiness7dMusters:1,mountPoolInspections:1}, summary:'The seven-day report is deferred until feed, tack, handlers and wagons are reconciled.' }
    ]
  }
);
const ACADEMY_WITH_OPERATIONS = withDomainOperationDeltas(
  BLACKTHORNE_ACADEMY_QUALIFICATION_SEEDS, 'field', 'edran_thalen', {
    1: [
      { counters:{academyQualificationAssessments:1}, summary:'All twelve skill marks are recorded separately against the 91/100 floor.' },
      { counters:{academyQualificationAssessments:1}, summary:'A supervised re-examination is scheduled for the skill below threshold.' },
      { counters:{academyQualificationAssessments:1}, summary:'The candidate remains outside the oath process until every threshold is met.' }
    ],
    2: [
      { counters:{mountedAssessmentReviews:1}, summary:'The rider's mark remains separate from the stable condition report.' },
      { counters:{mountedAssessmentReviews:1}, summary:'Tristan's condition report is attached without changing the exam score.' },
      { counters:{mountedAssessmentReviews:1}, summary:'The mounted assessment is postponed until the horse and equipment are fit.' }
    ],
    3: [
      { counters:{armouryServiceabilityReviews:1}, summary:'Equipment is inspected while combat qualification and conduct remain with the Academy.' },
      { counters:{armouryServiceabilityReviews:1}, summary:'A repair list is scheduled without creating an additional equipment allotment.' },
      { counters:{armouryServiceabilityReviews:1}, summary:'The serviceability sign-off is withheld until defects are corrected.' }
    ]
  }
);
const IRONVEIN_WITH_OPERATIONS = withDomainOperationDeltas(
  IRONVEIN_ARMOUR_CHAIN_SEEDS, 'industry', 'dorrik_vask', {
    1: [
      { counters:{forgeBatchReconciliations:1}, summary:'Inspected ore, stock and accepted contracts are reconciled before the forge schedule.' },
      { counters:{forgeBatchReconciliations:1}, summary:'Military priority is recorded alongside delayed civilian deliveries.' },
      { counters:{forgeBatchReconciliations:1}, summary:'Uninspected output remains outside the military order.' }
    ],
    2: [
      { counters:{mineSafetyStopWorkOrders:1,fuelReceiptVerifications:1}, summary:'The hazardous Coldflame section remains closed pending inspection; only received fuel is counted.' },
      { counters:{fuelReceiptVerifications:1}, summary:'A smaller batch is scheduled around verified fuel and safe workings.' },
      { counters:{mineSafetyStopWorkOrders:1,fuelReceiptVerifications:1}, summary:'The batch is deferred until mine and fuel records are reconciled.' }
    ],
    3: [
      { counters:{armourServiceabilityInspections:1}, summary:'Inspected armour and weapons are reconciled with paid and delivered records.' },
      { counters:{armourServiceabilityInspections:1}, summary:'A partial batch is accepted with unavailable pieces marked for repair.' },
      { counters:{armourServiceabilityInspections:1}, summary:'The batch remains unaccepted until smith, quartermaster and treasurer agree.' }
    ]
  }
);
const GREYBRIDGE_WITH_OPERATIONS = withDomainOperationDeltas(
  GREYBRIDGE_WINTER_GRAIN_SEEDS, 'civic', 'harlan_wycliffe', {
    1: [
      { counters:{grainCorridorReconciliations:1}, summary:'Dispatch weights are checked against the crossing ledger and receiving receipt.' },
      { counters:{grainCorridorReconciliations:1}, summary:'The confirmed portion is separated from disputed deliveries.' },
      { counters:{grainCorridorReconciliations:1}, summary:'The full manifest is held until seals and receiving marks are checked.' }
    ],
    2: [
      { counters:{winterGrainNeedReviews:1}, summary:'The 1,900-tonne opening store is distinguished from annual need and expected imports.' },
      { counters:{winterGrainNeedReviews:1}, summary:'Reserve margin is published with expected cargo excluded from received stock.' },
      { counters:{winterGrainNeedReviews:1}, summary:'Projected harvest and imports remain forecasts until their receipts are confirmed.' }
    ],
    3: [
      { counters:{householdDeliveryNotices:1}, summary:'A household-facing delivery schedule uses only grain physically received and allocated.' },
      { counters:{householdDeliveryNotices:1}, summary:'The confirmed portion is issued with an appeal route for the remaining households.' },
      { counters:{householdDeliveryNotices:1}, summary:'The shortage notice and local appeal route are recorded for review.' }
    ]
  }
);

const INTEGRATED_GARAMOV_DOMAIN_SEEDS = Object.freeze({
  political: [...WHITEBARROW_WITH_OPERATIONS, ...COURIER_ACCESS_WITH_OPERATIONS],
  military: [...FROST_LEDGER_WITH_OPERATIONS, ...FRONTIER_WATCH_WITH_OPERATIONS, ...READINESS_WITH_OPERATIONS],
  economic: [...IRONVEIN_WITH_OPERATIONS, ...GREYBRIDGE_WITH_OPERATIONS],
  dynastic: [...FAMILY_REGISTER_WITH_OPERATIONS, ...REGENCY_DRILL_WITH_OPERATIONS],
  personal: ACADEMY_WITH_OPERATIONS
});

const DOMAIN_SEEDS = Object.freeze([
  ['political', [...POLITICAL_EVENT_SEEDS, ...GARAMOV_COURT_WITH_OPERATIONS, ...INTEGRATED_GARAMOV_DOMAIN_SEEDS.political]],
  ['military', [...MILITARY_EVENT_SEEDS, ...GARAMOV_FIELD_WITH_OPERATIONS, ...INTEGRATED_GARAMOV_DOMAIN_SEEDS.military]],
  ['economic', [...ECONOMIC_EVENT_SEEDS, ...GARAMOV_INDUSTRY_WITH_OPERATIONS, ...INTEGRATED_GARAMOV_DOMAIN_SEEDS.economic]],
  ['diplomatic', DIPLOMATIC_EVENT_SEEDS],
  ['social', [...SOCIAL_EVENT_SEEDS, ...GARAMOV_CIVIC_WITH_OPERATIONS]],
  ['dynastic', [...DYNASTIC_EVENT_SEEDS, ...INTEGRATED_GARAMOV_DOMAIN_SEEDS.dynastic]],
  ['personal', [...PERSONAL_EVENT_SEEDS, ...INTEGRATED_GARAMOV_DOMAIN_SEEDS.personal]]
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

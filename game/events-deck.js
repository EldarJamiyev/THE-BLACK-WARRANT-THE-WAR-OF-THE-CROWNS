/**
 * Track D: Illustrated Royal Court & Frontier Dilemma Engine (game/events-deck.js)
 *
 * Provides 551 canon-grounded campaign dilemmas, augmented by a separate state-driven procedural engine. Events are triggered by days elapsed, winter/autumn shifts,
 * frontier security, elector diplomacy, and espionage hooks. Every choice's `effects` object
 * is the single source of truth that deterministically generates its UI `preview` string.
 */
import { ART_ASSETS, EXTENDED_ART_ASSETS } from './canon-data.js';
import { AUTHORED_EVENT_EXPANSION, AUTHORED_STORY_ARCS } from './authored-event-expansion.js';
import { evaluateCassianEvidence, evaluateVeyraGrainDistress } from './living-realm.js';
import { formatCapturedAuthoredEventOutcome } from './authored-event-consequences.js';

const SPY_TARGET_LABELS = {
  valedorn_city: 'Valedorn',
  blackfen: 'Blackfen',
  hollow_crown_citadel: 'Hollow Crown',
  rimegard: 'Rimegard'
};

const ELECTOR_SHORT_LABELS = {
  church_first_light: 'Church of First Light',
  western_houses: 'Western Houses',
  northern_marches: 'Northern Marches',
  goldmere_elector: 'Goldmere',
  veyrmark_elector: 'Veyrmark',
  ironvale_elector: 'Ironvale',
  chartered_cities: 'Chartered Cities',
  aurelian_ix: 'Church of First Light'
};

const NPC_SHORT_LABELS = {
  rovan_iii: 'Rovan III',
  cassian_garamov: 'Cassian',
  serella_garamov: 'Serella',
  elsbeth_goldmere: 'Elsbeth',
  harlan_wycliffe: 'Harlan',
  isolde_valemont: 'Isolde',
  darius_varkhan: 'Darius',
  aurelian_ix: 'Aurelian IX',
  ysra_hald: 'Ysra Hald',
  edric_aldricson: 'Edric',
  yseld_avarenne: 'Yseld',
  maelin_thornhart: 'Maelin',
  valric_thornwall: 'Valric',
  lysa_quill: 'Lysa Quill',
  hadran_keld: 'Hadran Keld',
  seraphine_varkhan: 'Seraphine',
  nadir_varkhan: 'Nadir',
  zahra_khalid: 'Zahra',
  roderic_vael: 'Roderic Vael',
  maerwynn_solmere: 'Maerwynn',
  arslan_temur: 'Arslan',
  talia_ordel: 'Talia',
  mahir_qadren: 'Mahir',
  odran_voss: 'Odran Voss',
  severic_nhal: 'Severic Nhal',
  corvin_hale: 'Corvin Hale',
  corvin_garamov: 'Corvin Garamov',
  maeron_dusk: 'Maeron Dusk',
  othric_pell: 'Othric Pell',
  mirelle_ashcombe: 'Mirelle Ashcombe',
  cedric_ashbourne: 'Ashbourne',
  oswin_ironholt: 'Ironholt',
  othmar_veyrmark: 'Othmar',
  veyra_sorn: 'Veyra Sorn',
  aliya_jamiyeva: 'Aliya',
  cedric_ravenshield: 'Cedric',
  aveline_dorr: 'Aveline Dorr',
  halric_sorne: 'Halric Sorne',
  dorrik_vask: 'Dorrik Vask',
  tavian_rusk: 'Tavian Rusk',
  mara_venn: 'Mara Venn',
  rellan_quist: 'Rellan Quist',
  savin_merrow: 'Savin Merrow',
  deren_kaust: 'Deren Kaust',
  garran_holt: 'Garran Holt',
  mistress_elowen: 'Mistress Elowen',
  korvin_varga: 'Korvin Varga',
  torren_reed: 'Torren Reed',
  halvar_garamov: 'Halvar Garamov',
  darian_garamov: 'Darian Garamov'
};

const STORY_FLAG_LABELS = {
  flag_crimson_stage_1: 'Unlocks Conclave Challenge (Stage II)',
  flag_crimson_stage_2: 'Unlocks Elector Caucus Vote (Stage III)',
  flag_crimson_stage_3: 'Concludes Crimson Letter Arc',
  flag_cipher_stage_1: 'Unlocks Voss Cipher Trace (Stage II)',
  flag_cipher_stage_2: 'Unlocks Shadow Reckoning (Stage III)',
  flag_cipher_stage_3: 'Concludes Shadow Cipher Arc',
  flag_seals_stage_1: 'Unlocks Royal Archives Check (Stage II)',
  flag_seals_stage_2: 'Unlocks Corroborated Finding (Stage III)',
  flag_seals_stage_3: 'Concludes Seven Seals Inquiry',
  flag_blackfen_stage_1: 'Unlocks Winter Convoy Escort (Stage II)',
  flag_blackfen_stage_2: 'Unlocks Mid-Winter Granary Leverage (Stage III)',
  flag_blackfen_stage_3: 'Concludes Blackfen Granary Arc',
  flag_corvin_audience_heard: 'Records a private, non-binding Corvin audience',
  flag_corvin_audience_written: 'Records Corvin’s written petition',
  flag_corvin_audience_declined: 'Records the declined Corvin audience',
  flag_corvin_terms_compact: 'Reaffirms the Compact boundary',
  flag_corvin_terms_written: 'Receives a non-binding written case',
  flag_corvin_terms_review: 'Refers the legal principle for review',
  flag_corvin_outcome_closed: 'Closes the Corvin transit matter',
  flag_corvin_outcome_review_only: 'Allows only a future non-binding review',
  flag_corvin_outcome_rejected: 'Rejects further transit consideration',
  flag_authored_marcher_mandate_and_riverwatch_s1_charter: 'Marcher League mandate and river-watch · Stage 1 · full mandate',
  flag_authored_marcher_mandate_and_riverwatch_s1_balance: 'Marcher League mandate and river-watch · Stage 1 · bounded compromise',
  flag_authored_marcher_mandate_and_riverwatch_s1_force: 'Marcher League mandate and river-watch · Stage 1 · coercive shortcut',
  flag_authored_marcher_mandate_and_riverwatch_s2_charter: 'Marcher League mandate and river-watch · Stage 2 · full mandate',
  flag_authored_marcher_mandate_and_riverwatch_s2_balance: 'Marcher League mandate and river-watch · Stage 2 · bounded compromise',
  flag_authored_marcher_mandate_and_riverwatch_s2_force: 'Marcher League mandate and river-watch · Stage 2 · coercive shortcut',
  flag_authored_marcher_mandate_and_riverwatch_complete: 'Marcher League mandate and river-watch · completed branch record',
  flag_authored_steppe_cistern_and_remount_share_s1_charter: 'Steppe cistern and remount share · Stage 1 · full mandate',
  flag_authored_steppe_cistern_and_remount_share_s1_balance: 'Steppe cistern and remount share · Stage 1 · bounded compromise',
  flag_authored_steppe_cistern_and_remount_share_s1_force: 'Steppe cistern and remount share · Stage 1 · coercive shortcut',
  flag_authored_steppe_cistern_and_remount_share_s2_charter: 'Steppe cistern and remount share · Stage 2 · full mandate',
  flag_authored_steppe_cistern_and_remount_share_s2_balance: 'Steppe cistern and remount share · Stage 2 · bounded compromise',
  flag_authored_steppe_cistern_and_remount_share_s2_force: 'Steppe cistern and remount share · Stage 2 · coercive shortcut',
  flag_authored_steppe_cistern_and_remount_share_complete: 'Steppe cistern and remount share · completed branch record',
  flag_authored_avarran_passchain_maintenance_s1_charter: 'Avarran pass-chain maintenance · Stage 1 · full mandate',
  flag_authored_avarran_passchain_maintenance_s1_balance: 'Avarran pass-chain maintenance · Stage 1 · bounded compromise',
  flag_authored_avarran_passchain_maintenance_s1_force: 'Avarran pass-chain maintenance · Stage 1 · coercive shortcut',
  flag_authored_avarran_passchain_maintenance_s2_charter: 'Avarran pass-chain maintenance · Stage 2 · full mandate',
  flag_authored_avarran_passchain_maintenance_s2_balance: 'Avarran pass-chain maintenance · Stage 2 · bounded compromise',
  flag_authored_avarran_passchain_maintenance_s2_force: 'Avarran pass-chain maintenance · Stage 2 · coercive shortcut',
  flag_authored_avarran_passchain_maintenance_complete: 'Avarran pass-chain maintenance · completed branch record',
  flag_authored_ordel_gauge_and_cargo_receipts_s1_charter: 'Ordel gauge and cargo receipts · Stage 1 · full mandate',
  flag_authored_ordel_gauge_and_cargo_receipts_s1_balance: 'Ordel gauge and cargo receipts · Stage 1 · bounded compromise',
  flag_authored_ordel_gauge_and_cargo_receipts_s1_force: 'Ordel gauge and cargo receipts · Stage 1 · coercive shortcut',
  flag_authored_ordel_gauge_and_cargo_receipts_s2_charter: 'Ordel gauge and cargo receipts · Stage 2 · full mandate',
  flag_authored_ordel_gauge_and_cargo_receipts_s2_balance: 'Ordel gauge and cargo receipts · Stage 2 · bounded compromise',
  flag_authored_ordel_gauge_and_cargo_receipts_s2_force: 'Ordel gauge and cargo receipts · Stage 2 · coercive shortcut',
  flag_authored_ordel_gauge_and_cargo_receipts_complete: 'Ordel gauge and cargo receipts · completed branch record',
  flag_authored_skeld_harbour_readiness_s1_charter: 'Skeld harbour readiness · Stage 1 · full mandate',
  flag_authored_skeld_harbour_readiness_s1_balance: 'Skeld harbour readiness · Stage 1 · bounded compromise',
  flag_authored_skeld_harbour_readiness_s1_force: 'Skeld harbour readiness · Stage 1 · coercive shortcut',
  flag_authored_skeld_harbour_readiness_s2_charter: 'Skeld harbour readiness · Stage 2 · full mandate',
  flag_authored_skeld_harbour_readiness_s2_balance: 'Skeld harbour readiness · Stage 2 · bounded compromise',
  flag_authored_skeld_harbour_readiness_s2_force: 'Skeld harbour readiness · Stage 2 · coercive shortcut',
  flag_authored_skeld_harbour_readiness_complete: 'Skeld harbour readiness · completed branch record',
  flag_authored_thornwald_guest_right_and_charcoal_s1_charter: 'Thornwald Guest Right and charcoal · Stage 1 · full mandate',
  flag_authored_thornwald_guest_right_and_charcoal_s1_balance: 'Thornwald Guest Right and charcoal · Stage 1 · bounded compromise',
  flag_authored_thornwald_guest_right_and_charcoal_s1_force: 'Thornwald Guest Right and charcoal · Stage 1 · coercive shortcut',
  flag_authored_thornwald_guest_right_and_charcoal_s2_charter: 'Thornwald Guest Right and charcoal · Stage 2 · full mandate',
  flag_authored_thornwald_guest_right_and_charcoal_s2_balance: 'Thornwald Guest Right and charcoal · Stage 2 · bounded compromise',
  flag_authored_thornwald_guest_right_and_charcoal_s2_force: 'Thornwald Guest Right and charcoal · Stage 2 · coercive shortcut',
  flag_authored_thornwald_guest_right_and_charcoal_complete: 'Thornwald Guest Right and charcoal · completed branch record',
  flag_authored_veyrmark_neutral_credit_and_safeconduct_s1_charter: 'Veyrmark neutral credit and safe-conduct · Stage 1 · full mandate',
  flag_authored_veyrmark_neutral_credit_and_safeconduct_s1_balance: 'Veyrmark neutral credit and safe-conduct · Stage 1 · bounded compromise',
  flag_authored_veyrmark_neutral_credit_and_safeconduct_s1_force: 'Veyrmark neutral credit and safe-conduct · Stage 1 · coercive shortcut',
  flag_authored_veyrmark_neutral_credit_and_safeconduct_s2_charter: 'Veyrmark neutral credit and safe-conduct · Stage 2 · full mandate',
  flag_authored_veyrmark_neutral_credit_and_safeconduct_s2_balance: 'Veyrmark neutral credit and safe-conduct · Stage 2 · bounded compromise',
  flag_authored_veyrmark_neutral_credit_and_safeconduct_s2_force: 'Veyrmark neutral credit and safe-conduct · Stage 2 · coercive shortcut',
  flag_authored_veyrmark_neutral_credit_and_safeconduct_complete: 'Veyrmark neutral credit and safe-conduct · completed branch record',
  flag_authored_lumenhold_sanctuary_and_winter_almonry_s1_charter: 'Lumenhold sanctuary and winter almonry · Stage 1 · full mandate',
  flag_authored_lumenhold_sanctuary_and_winter_almonry_s1_balance: 'Lumenhold sanctuary and winter almonry · Stage 1 · bounded compromise',
  flag_authored_lumenhold_sanctuary_and_winter_almonry_s1_force: 'Lumenhold sanctuary and winter almonry · Stage 1 · coercive shortcut',
  flag_authored_lumenhold_sanctuary_and_winter_almonry_s2_charter: 'Lumenhold sanctuary and winter almonry · Stage 2 · full mandate',
  flag_authored_lumenhold_sanctuary_and_winter_almonry_s2_balance: 'Lumenhold sanctuary and winter almonry · Stage 2 · bounded compromise',
  flag_authored_lumenhold_sanctuary_and_winter_almonry_s2_force: 'Lumenhold sanctuary and winter almonry · Stage 2 · coercive shortcut',
  flag_authored_lumenhold_sanctuary_and_winter_almonry_complete: 'Lumenhold sanctuary and winter almonry · completed branch record',
  flag_authored_garam_winter_watch_and_provisioning_s1_charter: 'Garam winter watch and provisioning · Stage 1 · full mandate',
  flag_authored_garam_winter_watch_and_provisioning_s1_balance: 'Garam winter watch and provisioning · Stage 1 · bounded compromise',
  flag_authored_garam_winter_watch_and_provisioning_s1_force: 'Garam winter watch and provisioning · Stage 1 · coercive shortcut',
  flag_authored_garam_winter_watch_and_provisioning_s2_charter: 'Garam winter watch and provisioning · Stage 2 · full mandate',
  flag_authored_garam_winter_watch_and_provisioning_s2_balance: 'Garam winter watch and provisioning · Stage 2 · bounded compromise',
  flag_authored_garam_winter_watch_and_provisioning_s2_force: 'Garam winter watch and provisioning · Stage 2 · coercive shortcut',
  flag_authored_garam_winter_watch_and_provisioning_complete: 'Garam winter watch and provisioning · completed branch record',
  flag_authored_ashen_provincial_receipts_and_road_repair_s1_charter: 'Ashen provincial receipts and road repair · Stage 1 · full mandate',
  flag_authored_ashen_provincial_receipts_and_road_repair_s1_balance: 'Ashen provincial receipts and road repair · Stage 1 · bounded compromise',
  flag_authored_ashen_provincial_receipts_and_road_repair_s1_force: 'Ashen provincial receipts and road repair · Stage 1 · coercive shortcut',
  flag_authored_ashen_provincial_receipts_and_road_repair_s2_charter: 'Ashen provincial receipts and road repair · Stage 2 · full mandate',
  flag_authored_ashen_provincial_receipts_and_road_repair_s2_balance: 'Ashen provincial receipts and road repair · Stage 2 · bounded compromise',
  flag_authored_ashen_provincial_receipts_and_road_repair_s2_force: 'Ashen provincial receipts and road repair · Stage 2 · coercive shortcut',
  flag_authored_ashen_provincial_receipts_and_road_repair_complete: 'Ashen provincial receipts and road repair · completed branch record',
};

function fmtSigned(n, unit = '') {
  const sign = n > 0 ? '+' : '';
  return `${sign}${n}${unit}`;
}

/**
 * Single source of truth: deterministically derives choice preview copy directly from `effects`.
 */
export function formatChoiceEffectsPreview(effectsOrChoice = {}) {
  const effects = (effectsOrChoice && typeof effectsOrChoice === 'object' && effectsOrChoice.effects && typeof effectsOrChoice.effects === 'object')
    ? effectsOrChoice.effects
    : (effectsOrChoice || {});
  const parts = [];
  if (effects.treasurySM) {
    const sign = effects.treasurySM > 0 ? '+' : '';
    parts.push(`${sign}${effects.treasurySM.toLocaleString()} SM`);
  }
  if (effects.grainStoresT) parts.push(`${fmtSigned(effects.grainStoresT, ' t')} Grain`);
  if (effects.pendingGrainImportsT) parts.push(`${fmtSigned(effects.pendingGrainImportsT, ' t')} Grain Delivery`);
  if (effects.honour) parts.push(`${fmtSigned(effects.honour)} Honour`);
  if (effects.legality) parts.push(`${fmtSigned(effects.legality)} Legality`);
  if (effects.dread) parts.push(`${fmtSigned(effects.dread)} Dread`);
  if (effects.mercy) parts.push(`${fmtSigned(effects.mercy)} Mercy`);
  if (effects.bannerMorale) parts.push(`${fmtSigned(effects.bannerMorale)} Banner Morale`);
  if (effects.skillPoints) parts.push(`${fmtSigned(effects.skillPoints)} Skill ${Math.abs(effects.skillPoints) === 1 ? 'Pt' : 'Pts'}`);
  if (effects.aliyaBond) parts.push(`${fmtSigned(effects.aliyaBond)} Aliya Bond`);
  if (effects.exposeVeiledLead) parts.push('Expose Veiled Lead');
  if (effects.spyBoost && effects.spyBoost.amount) {
    const label = SPY_TARGET_LABELS[effects.spyBoost.targetId] || effects.spyBoost.targetId;
    parts.push(`+${effects.spyBoost.amount}% ${label} Spy`);
  }
  if (effects.delayParty && effects.delayParty.hours) {
    parts.push(`Delay Envoy ${effects.delayParty.hours}h`);
  }
  if (effects.boostElectorId) {
    const elName = ELECTOR_SHORT_LABELS[effects.boostElectorId] || effects.boostElectorId;
    parts.push(`+1 Elector (${elName})`);
  }
  if (effects.sovereignElectorDelta) {
    const delta = effects.sovereignElectorDelta;
    const office = delta.stream === 'electors' ? 'Elector-office record' : 'Sovereign-office record';
    parts.push(`${office}: ${delta.summary || 'Player decision recorded'} (no vote or authority is changed)`);
  }
  if (effects.npcDelta) {
    const nd = effects.npcDelta;
    const sub = [];
    if (nd.trust) sub.push(`${fmtSigned(nd.trust)} Trust`);
    if (nd.standing) sub.push(`${fmtSigned(nd.standing)} Standing`);
    if (nd.deterrence) sub.push(`${fmtSigned(nd.deterrence)} Deterrence`);
    if (sub.length) {
      const who = NPC_SHORT_LABELS[nd.id] || nd.id;
      parts.push(`${who}: ${sub.join(', ')}`);
    }
  }
  if (effects.cassianJudgment) {
    parts.push(`Cassian Disposition: ${String(effects.cassianJudgment).replace(/_/g, ' ')}`);
  }
  if (effects.veyraDecisionId) {
    parts.push(`Granary Action: ${String(effects.veyraDecisionId).replace(/_/g, ' ')}`);
  }
  if (effects.settlementDelta) {
    const changes = Array.isArray(effects.settlementDelta) ? effects.settlementDelta : [effects.settlementDelta];
    for (const change of changes) {
      if (!change) continue;
      const fields = [
        ['foodBalanceT', 'Food'],
        ['scarcityLevel', 'Scarcity'],
        ['unrest', 'Unrest'],
        ['garrisonReadiness', 'Garrison readiness'],
        ['manpowerPool', 'Manpower'],
        ['tradeIntegrity', 'Trade integrity'],
        ['commercialActivity', 'Commercial activity'],
        ['harvestYieldRatio', 'Harvest yield']
      ];
      const deltas = fields.filter(([field]) => Number.isFinite(Number(change[field])) && Number(change[field]) !== 0)
        .map(([field, label]) => `${fmtSigned(change[field])} ${label}`);
      if (deltas.length) parts.push(`${change.id || 'Settlement'}: ${deltas.join(', ')}`);
    }
  }
  if (effects.polityDelta) {
    const labels = [
      ['legitimacyDelta', 'Legitimacy'],
      ['warExhaustionDelta', 'War exhaustion'],
      ['treasurySolvencyDelta', 'Treasury solvency'],
      ['conspiracyPressureDelta', 'Conspiracy pressure'],
      ['vassalLoyaltyAvgDelta', 'Vassal loyalty']
    ];
    const deltas = labels.filter(([field]) => Number.isFinite(Number(effects.polityDelta[field])) && Number(effects.polityDelta[field]) !== 0)
      .map(([field, label]) => `${fmtSigned(effects.polityDelta[field])} ${label}`);
    if (deltas.length) parts.push(`${effects.polityDelta.id || 'Polity'}: ${deltas.join(', ')}`);
  }
  if (effects.institutionDelta) {
    const delta = effects.institutionDelta;
    const changes = [
      ['healthPctDelta', 'health'],
      ['staffingPctDelta', 'staffing'],
      ['authorityCompliancePctDelta', 'compliance'],
      ['authorityLegitimacyPctDelta', 'authority legitimacy'],
      ['infrastructureDelta', delta.infrastructureField || 'infrastructure'],
      ['taxCompliancePctDelta', 'tax compliance'],
      ['outputEfficiencyPctDelta', 'output efficiency']
    ].filter(([field]) => Number.isFinite(Number(delta[field])) && Number(delta[field]) !== 0)
      .map(([field, label]) => `${fmtSigned(delta[field])} ${label}`);
    if (changes.length) parts.push(`${delta.institutionType || 'Local institution'}: ${changes.join(', ')}`);
  }
  if (effects.militaryDelta) {
    const delta = effects.militaryDelta;
    const changes = [
      ['blackBannerMoraleDelta', 'Banner morale'],
      ['operationalFatigueDelta', 'operational fatigue'],
      ['reservistsCalledDelta', 'reservists called']
    ].filter(([field]) => Number.isFinite(Number(delta[field])) && Number(delta[field]) !== 0)
      .map(([field, label]) => `${fmtSigned(delta[field])} ${label}`);
    if (changes.length) parts.push(changes.join(', '));
  }
  if (effects.npcGoalDelta) {
    const delta = effects.npcGoalDelta;
    const who = NPC_SHORT_LABELS[delta.id] || delta.id;
    if (Number.isFinite(Number(delta.weightDelta)) && Number(delta.weightDelta) !== 0) {
      parts.push(`${who}: ${delta.goalId.replace(/_/g, ' ')} ambition ${fmtSigned(delta.weightDelta)}`);
    }
  }
  if (effects.routeDelta && Number(effects.routeDelta.flowRatioDelta)) {
    parts.push(`${effects.routeDelta.id.replace(/_/g, ' ')} flow ${fmtSigned(effects.routeDelta.flowRatioDelta * 100, ' pts')}`);
  }
  if (effects.authoredOutcome?.topic) {
    parts.push(`Event consequence: ${effects.authoredOutcome.topic} / ${effects.authoredOutcome.tone}`);
  }
  const flagKey = effects.setsFlag || effectsOrChoice?.setsFlag;
  if (flagKey) {
    parts.push(STORY_FLAG_LABELS[flagKey] || `Flag: ${flagKey}`);
  }
  return parts.length ? parts.join(' · ') : 'Hold Current Position';
}

export const buildChoicePreview = formatChoiceEffectsPreview;

export function hasRequiredStoryFlag(storyFlags = {}, requiresFlag = null) {
  if (!requiresFlag) return true;
  if (Array.isArray(requiresFlag)) {
    return requiresFlag.some(f => Boolean(storyFlags && storyFlags[f]));
  }
  return Boolean(storyFlags && storyFlags[requiresFlag]);
}

const RAW_DILEMMA_EVENTS = [
  {
    id: 'evt_corvin_measure_1_audience',
    chainId: 'corvin_measure_of_access',
    stage: 1,
    requiresFlag: null,
    title: 'Corvin Garamov — A Conversation, Not a Gate',
    category: 'Collateral Family & Frontier Policy',
    art: ART_ASSETS.locations.rimegard,
    location: 'Rimegard',
    requiredLocationId: 'rimegard',
    minDay: 1,
    summary: 'At Rimegard, Lord Corvin Garamov asks for a private hearing. He is a collateral petitioner, not an accredited envoy or Domain negotiator. His family name can justify an audience; it cannot grant frontier entry, a commission, or authority to bind the Compact.',
    choices: [
      {
        id: 'hear_private_petition',
        label: 'Hear Corvin privately, limiting the audience to non-binding discussion',
        setsFlag: 'flag_corvin_audience_heard',
        effects: {
          npcDelta: { id: 'corvin_garamov', trust: 3, standing: 2 },
          setsFlag: 'flag_corvin_audience_heard',
          chronicle: 'Eldar heard Lord Corvin Garamov privately at Rimegard, expressly limiting the audience to non-binding discussion and granting no office, commission, or frontier access.'
        }
      },
      {
        id: 'require_written_petition',
        label: 'Require a written petition so the request and its limits are formally recorded',
        setsFlag: 'flag_corvin_audience_written',
        effects: {
          legality: 2,
          npcDelta: { id: 'corvin_garamov', trust: 1, standing: 1 },
          setsFlag: 'flag_corvin_audience_written',
          chronicle: 'Required Lord Corvin Garamov to place his request in writing; the record grants no negotiating authority or change to Closed-Frontier law.'
        }
      },
      {
        id: 'decline_corvin_audience',
        label: 'Decline the audience while leaving his preserved pension and public dignity untouched',
        setsFlag: 'flag_corvin_audience_declined',
        effects: {
          legality: 2,
          npcDelta: { id: 'corvin_garamov', trust: -3, standing: -1 },
          setsFlag: 'flag_corvin_audience_declined',
          chronicle: 'Declined Corvin Garamov’s request for an audience at Rimegard. His existing pension and preserved public dignity remain untouched; no frontier right is reopened.'
        }
      }
    ]
  },
  {
    id: 'evt_corvin_measure_2_verbal_truce',
    chainId: 'corvin_measure_of_access',
    stage: 2,
    requiresFlag: [
      'flag_corvin_audience_heard',
      'flag_corvin_audience_written',
      'flag_corvin_audience_declined'
    ],
    followUpContexts: [
      { requiresFlag: 'flag_corvin_audience_heard', summary: 'Corvin was heard privately, but received no commission. The old proposal now has to be judged by its terms, not by the courtesy of the audience. ' },
      { requiresFlag: 'flag_corvin_audience_written', summary: 'Corvin’s written petition is on record; it gives him no authority to negotiate or promise passage. ' },
      { requiresFlag: 'flag_corvin_audience_declined', summary: 'The earlier audience was declined. The old proposal is considered only as a question of law and precedent, not as a renewed mandate for Corvin. ' }
    ],
    title: 'The Ten-Year Verbal Truce — What Could It Bind?',
    category: 'Collateral Family & Frontier Policy',
    art: ART_ASSETS.locations.rimegard,
    location: 'Rimegard',
    requiredLocationId: 'rimegard',
    minDay: 5,
    summary: 'The record returns to Corvin’s earlier private back-channel proposal: frontier transit rights in exchange for a ten-year verbal truce. The proposal was rejected and Corvin was relieved of frontier negotiations. A verbal assurance cannot itself transfer a lawful right, authorize entry, or replace a written instrument issued by competent authority.',
    choices: [
      {
        id: 'record_compact_boundary',
        label: 'Record that a verbal truce cannot replace the Compact or transfer frontier rights',
        setsFlag: 'flag_corvin_terms_compact',
        effects: {
          honour: 3,
          legality: 5,
          npcDelta: { id: 'corvin_garamov', trust: -2, standing: -1 },
          setsFlag: 'flag_corvin_terms_compact',
          chronicle: 'Recorded that Corvin’s earlier ten-year verbal-truce proposal could not transfer frontier rights or displace the written Compact; the Closed Frontier remains in force.'
        }
      },
      {
        id: 'request_written_case',
        label: 'Invite a non-binding written case without restoring Corvin’s negotiating authority',
        setsFlag: 'flag_corvin_terms_written',
        effects: {
          legality: 2,
          npcDelta: { id: 'corvin_garamov', trust: 3, standing: 2 },
          setsFlag: 'flag_corvin_terms_written',
          chronicle: 'Invited Corvin to submit a non-binding written statement of his reasoning. He received no commission, right of entry, or authority to negotiate for the Domain.'
        }
      },
      {
        id: 'refer_terms_to_lawful_review',
        label: 'Refer the principle to competent legal review, excluding any informal promise as authority',
        setsFlag: 'flag_corvin_terms_review',
        effects: {
          legality: 4,
          npcDelta: { id: 'corvin_garamov', trust: 1, standing: 1 },
          setsFlag: 'flag_corvin_terms_review',
          chronicle: 'Referred the legal principle behind Corvin’s proposal for review by competent authority; no transit permission, negotiation commission, or territorial change followed.'
        }
      }
    ]
  },
  {
    id: 'evt_corvin_measure_3_cost_and_authority',
    chainId: 'corvin_measure_of_access',
    stage: 3,
    requiresFlag: [
      'flag_corvin_terms_compact',
      'flag_corvin_terms_written',
      'flag_corvin_terms_review'
    ],
    followUpContexts: [
      { requiresFlag: 'flag_corvin_terms_compact', summary: 'The Compact boundary was expressly recorded. The final decision concerns whether any future request should be considered at all. ' },
      { requiresFlag: 'flag_corvin_terms_written', summary: 'Corvin’s written reasoning was received without restoring his commission. Any next step must remain separate from his private petition. ' },
      { requiresFlag: 'flag_corvin_terms_review', summary: 'The legal principle was referred for review. No finding or transit authority is presumed before the review is completed. ' }
    ],
    title: 'The Measure of Access — Who Pays, Who Permits, Who Maintains?',
    category: 'Collateral Family & Frontier Policy',
    art: ART_ASSETS.locations.rimegard,
    location: 'Rimegard',
    requiredLocationId: 'rimegard',
    minDay: 9,
    summary: 'Any future transit request must be tested as a real material undertaking: verified land rights, local consent, route or crossing condition, seasonal capacity, maintenance labor, security, toll distribution, time, and total cost. No survey, construction, expenditure, route-state change, or permission is implied by this hearing.',
    choices: [
      {
        id: 'close_corvin_transit_file',
        label: 'Close the matter and preserve the existing frontier rights and closed-frontier rules',
        setsFlag: 'flag_corvin_outcome_closed',
        effects: {
          honour: 3,
          legality: 5,
          npcDelta: { id: 'corvin_garamov', trust: -2, standing: -1 },
          setsFlag: 'flag_corvin_outcome_closed',
          chronicle: 'Closed the Corvin transit matter without transferring rights, changing the frontier, issuing a writ, or restoring Corvin’s negotiating role. Existing pension and dignity protections remain.'
        }
      },
      {
        id: 'authorize_nonbinding_costed_review',
        label: 'Allow only a future written request to receive a non-binding, fully costed legal and physical review',
        setsFlag: 'flag_corvin_outcome_review_only',
        effects: {
          legality: 5,
          npcDelta: { id: 'corvin_garamov', trust: 4, standing: 3 },
          setsFlag: 'flag_corvin_outcome_review_only',
          chronicle: 'Allowed only the possibility of a future non-binding review. Any later submission must verify land rights, local consent, route condition, seasonal capacity, labor, maintenance, security, toll distribution, time, total cost, and competent written authority; no route, treasury, frontier, or permit state changed.'
        }
      },
      {
        id: 'reject_future_transit_consideration',
        label: 'Reject further transit consideration while retaining Corvin’s existing pension and dignity',
        setsFlag: 'flag_corvin_outcome_rejected',
        effects: {
          legality: 3,
          npcDelta: { id: 'corvin_garamov', trust: -4, standing: -2 },
          setsFlag: 'flag_corvin_outcome_rejected',
          chronicle: 'Rejected further consideration of Corvin’s transit proposal. His existing pension and public dignity remain preserved; no map, route, or frontier permission changed.'
        }
      }
    ]
  },
  {
    id: 'evt_rovan_winter_ultimatum',
    title: 'King Rovan III’s Sealed Winter Dispatch',
    category: 'Northern Compact & Sovereignty',
    art: ART_ASSETS.locations.rimegard,
    minDay: 2,
    summary: 'Two Direwolf outriders wait beyond Frostgate Outer Hall bearing Rovan III’s crimson scroll: Garam offers 160 tonnes of winter salt-provisions & grain at the Goldmere 18 SM/t benchmark via Frostgate Exchange Yard, or asks Eldar to open the 565 km perimeter to two northern royal legions "for winter exercise."',
    choices: [
      {
        id: 'cite_compact',
        label: 'Cite the Ancient Garamov Compact (Refuse Passage)',
        effects: {
          legality: 8,
          honour: 4,
          npcDelta: { id: 'rovan_iii', trust: -6, standing: 6, deterrence: 8 },
          chronicle: 'Eldar refused Rovan III’s passage request under the closed-frontier articles of the ancient Garamov Compact.'
        }
      },
      {
        id: 'exchange_levy',
        label: 'Buy 160 t Provisions at Goldmere Market Rate (18 SM/t, Sealed Yard Relay)',
        effects: {
          treasurySM: -2880,
          pendingGrainImportsT: 160,
          honour: 4,
          legality: 3,
          chronicle: 'Contracted 160 tonnes of winter provisions strictly at Frostgate Exchange Yard without foreign entry (2,880 SM at 18 SM/t benchmark).'
        }
      },
      {
        id: 'secret_counter',
        label: 'Delay Envoys & Disperse Counter-Ciphers in Rimegard',
        effects: {
          dread: 6,
          legality: -2,
          spyBoost: { targetId: 'rimegard', amount: 12 },
          delayParty: { partyId: 'courier_rovan_envoy', hours: 48 },
          skillPoints: 2,
          chronicle: 'Detained Rovan III’s envoy at Frostgate Outer Hall for 48 hours while seeding Blackthorne counter-ciphers into Rimegard.'
        }
      }
    ]
  },
  {
    id: 'evt_veiled_court_cipher',
    title: 'Intercepted Seal in the Blackthorne Archives',
    category: 'Household Intrigue',
    art: ART_ASSETS.factions.householdKeep,
    minDay: 3,
    summary: 'Lady Ysabet Marlowe and Lucien Veyne bring a scorched ledger leaf pulled from the hearth flue: unsigned ciphers routing southern silver through Ironvale toward the Veiled Court.',
    choices: [
      {
        id: 'quiet_audit',
        label: 'Audit the Smelters Quietly & Question Cassian Alone',
        effects: {
          legality: 6,
          treasurySM: 500,
          exposeVeiledLead: true,
          npcDelta: { id: 'cassian_garamov', trust: -10, standing: 4, deterrence: 6 },
          chronicle: 'Audited Ironvale ciphers privately, cornering the Veiled Court ring.'
        }
      },
      {
        id: 'public_purge',
        label: 'Seize Suspects Before the Morning Assembly',
        effects: {
          dread: 10,
          mercy: -4,
          treasurySM: 1100,
          bannerMorale: 3,
          chronicle: 'Publicly purged suspect factors before Blackthorne’s assembled banner.'
        }
      },
      {
        id: 'feed_disinfo',
        label: 'Let Master Lucien Feed False Routes Southward',
        effects: {
          treasurySM: -300,
          spyBoost: { targetId: 'valedorn_city', amount: 18 },
          skillPoints: 1,
          chronicle: 'Seeded fabricated muster numbers into southern cipher channels.'
        }
      }
    ]
  },
  {
    id: 'evt_goldmere_grain_convoy',
    title: 'Blocked Grain Barges Below Blackfen Bridge',
    category: 'Logistics & Winter Stores',
    art: ART_ASSETS.locations.goldmere,
    minDay: 4,
    summary: 'Countess Elsbeth’s grain barges from Goldmere stalled outside the Twin Basalt Watchtowers under rising Ordel marsh mist while mercenary toll-collectors demand Crown tribute.',
    choices: [
      {
        id: 'escort_vanguard',
        label: 'Send Black Banner Riders to Clear the Flagstone Span',
        effects: {
          grainStoresT: 220,
          treasurySM: -400,
          honour: 6,
          npcDelta: { id: 'elsbeth_goldmere', trust: 10, standing: 8, deterrence: 4 },
          chronicle: 'Escorted Goldmere’s grain barges safely over Blackfen Bridge.'
        }
      },
      {
        id: 'buy_charter',
        label: 'Pay Out the River Toll & Secure Priority Barge Writs',
        effects: {
          treasurySM: -1800,
          grainStoresT: 280,
          legality: 5,
          chronicle: 'Secured uninterrupted winter grain charters at Goldmere.'
        }
      },
      {
        id: 'confiscate_toll',
        label: 'Arrest Toll Collectors & Levy Wagons for Blackthorne',
        effects: {
          grainStoresT: 180,
          treasurySM: 650,
          dread: 8,
          mercy: -5,
          chronicle: 'Cleared Blackfen toll gangs with iron confiscation.'
        }
      }
    ]
  },
  {
    id: 'evt_elector_harlan_missive',
    title: 'Great Survey Keeper Harlan Wycliffe’s Constitutional Query',
    category: 'High Throne & Electors',
    art: ART_ASSETS.factions.sevenElectors,
    minDay: 5,
    summary: 'Lord Quartermaster Harlan Wycliffe delivers sealed briefs from Valedorn’s Western Houses: will House Garamov recognize Queen Isolde’s temporary regency lock on the Lion Gates, or demand a lawful Four-of-Seven Elector Conclave?',
    choices: [
      {
        id: 'demand_conclave',
        label: 'Demand Full Seven-Elector Verification Under Law',
        effects: {
          legality: 10,
          honour: 4,
          npcDelta: { id: 'harlan_wycliffe', trust: 8, standing: 10, deterrence: 4 },
          boostElectorId: 'western_houses',
          chronicle: 'Demanded strict Seven-Elector quorum at Valedorn under Compact Law, winning Western Houses support.'
        }
      },
      {
        id: 'caution_isolde',
        label: 'Issue Neutrality Until Four Claims Are Examined',
        effects: {
          honour: 6,
          mercy: 4,
          npcDelta: { id: 'isolde_valemont', trust: 6, standing: 4 },
          chronicle: 'Held neutral sovereign arbitration while Valedorn’s succession stalled.'
        }
      },
      {
        id: 'intimidate_valedorn',
        label: 'Publish the 1,000-Man Black Banner Muster Ledger',
        effects: {
          dread: 8,
          npcDelta: { id: 'isolde_valemont', trust: -6, standing: 2, deterrence: 10 },
          bannerMorale: 5,
          chronicle: 'Reminded Valedorn’s Regency Council that 1,000 veterans guard Night’s Crown.'
        }
      }
    ]
  },
  {
    id: 'evt_nights_crown_avalanche',
    title: 'Rockslide Above Pillar P-048 on Night’s Crown',
    category: 'Domain Frontier',
    art: ART_ASSETS.locations.garamovDomain,
    minDay: 6,
    summary: 'Master Hadrik Stonehand reports frost-heave cracked the upper retaining buttresses near Pillar P-048 above the Western Timber Sledge-Ramp.',
    choices: [
      {
        id: 'full_corvee',
        label: 'Dispatch Mason Crews & Reserve Silver Immediately',
        effects: {
          treasurySM: -950,
          mercy: 6,
          honour: 4,
          skillPoints: 1,
          chronicle: 'Repaired Pillar P-048 alpine retaining wall before blizzard lock.'
        }
      },
      {
        id: 'cadre_labor',
        label: 'Order Black Banner Cadre & Garrison Pioneers Up Slope',
        effects: {
          treasurySM: -200,
          bannerMorale: 5,
          honour: 5,
          chronicle: 'Eldar’s central cadre cleared Pillar P-048 beside Domain engineers.'
        }
      },
      {
        id: 'seal_sledge',
        label: 'Divert Timber Train & Harden Seasonal Watch Post',
        effects: {
          treasurySM: 400,
          legality: 4,
          mercy: -2,
          chronicle: 'Rerouted high-pass traffic and saved winter repair silver.'
        }
      }
    ]
  },
  {
    id: 'evt_black_banner_vet_dispute',
    title: 'Oath Challenge at the Black Banner Muster Grounds',
    category: 'Black Banner Discipline',
    art: ART_ASSETS.factions.blackBanner,
    minDay: 7,
    summary: 'Two squad leaders from Ser Kael Draven’s Vanguard nearly drew steel over double-ration billets during freezing dawn drill in Blackthorne Ward.',
    choices: [
      {
        id: 'eldar_spar',
        label: 'Step Into the Ring Yourself With Wooden Practice Blades',
        effects: {
          bannerMorale: 10,
          honour: 8,
          skillPoints: 1,
          chronicle: 'Settled the Vanguard billet dispute personally on Blackthorne’s frost yard.'
        }
      },
      {
        id: 'quartermaster_audit',
        label: 'Order Quartermaster Harlan’s Scale Check on Every Ration',
        effects: {
          legality: 8,
          grainStoresT: 120,
          bannerMorale: 4,
          chronicle: 'Audited Blackthorne winter granary scales, recovering 120 tonnes of misweighed oats and ending billet grievances.'
        }
      },
      {
        id: 'double_watch',
        label: 'Assign Both Companies Extra Signal-Tower Watches',
        effects: {
          dread: 6,
          legality: 6,
          chronicle: 'Turned barracks rivalry into doubled alpine frontier patrols.'
        }
      }
    ]
  },
  {
    id: 'evt_aliya_seal_council',
    title: 'Aliya’s Winter Mint & Tax Assize Proposal',
    category: 'Domain Governance',
    art: ART_ASSETS.characters.eldarAliya,
    minDay: 8,
    summary: 'Grand Duchess Aliya lays three inked parchment schedules across the oak table: mountain mining levies at Ironvale vs Frostgate merchant tariffs.',
    choices: [
      {
        id: 'tax_merchants',
        label: 'Raise Foreign Merchant Tariffs at Frostgate Yard (8%)',
        effects: {
          treasurySM: 2400,
          legality: 6,
          chronicle: 'Enacted an 8% winter customs tariff on external caravans at Frostgate.'
        }
      },
      {
        id: 'tax_relief',
        label: 'Cut Peasant Hearth-Tax Across Mountain Hamlets',
        effects: {
          treasurySM: -900,
          mercy: 12,
          honour: 6,
          aliyaBond: 5,
          chronicle: 'Granted winter hearth-tax relief across the 18 chartered villages.'
        }
      },
      {
        id: 'smelter_share',
        label: 'Jointly Charter Ironvein Steel & Armour Billets',
        effects: {
          treasurySM: -600,
          bannerMorale: 8,
          skillPoints: 1,
          aliyaBond: 4,
          chronicle: 'Co-signed Aliya’s Ironvein Steel Charter for the Black Banner.'
        }
      }
    ]
  },
  {
    id: 'evt_hollow_crown_omen',
    title: 'Ashen-Skinned Scouts Past the Monolith',
    category: 'Ancient Threat (Card #9)',
    art: ART_ASSETS.locations.hollowCrown,
    minDay: 10,
    summary: 'Riders returning from the eastern marches report blackened obsidian cairns rebuilt overnight—silent patrols loyal neither to Aurevannis nor Valedorn, bearing Vhalzareth’s broken-crown sigil.',
    choices: [
      {
        id: 'dispatch_outriders',
        label: 'Dispatch Fast Outriders to Map Every Ruined Spur',
        effects: {
          treasurySM: -500,
          spyBoost: { targetId: 'hollow_crown_citadel', amount: 15 },
          honour: 5,
          chronicle: 'Mapped Hollow Crown Citadel approaches without committing main banners.'
        }
      },
      {
        id: 'warn_darius',
        label: 'Transmit Sealed Survey Warning to Aurevannis',
        effects: {
          honour: 8,
          legality: 4,
          npcDelta: { id: 'darius_varkhan', trust: 8, standing: 8, deterrence: 4 },
          chronicle: 'Warned Emperor Darius Varkhan of Vhalzareth’s distinct movements east.'
        }
      },
      {
        id: 'harden_eastern_gate',
        label: 'Reinforce Ashen Stair Fort With Iron Caldera Beacons',
        effects: {
          treasurySM: -1100,
          bannerMorale: 4,
          dread: 6,
          chronicle: 'Double-garrisoned Ashen Stair Fort against eastern encroachments.'
        }
      }
    ]
  },
  {
    id: 'evt_lumenhold_relic_loan',
    title: 'Lumenhold Pontiff-King’s Coronation Loan Request',
    category: 'Ecclesiastical Politics',
    art: EXTENDED_ART_ASSETS.aurelianIX,
    minDay: 11,
    summary: 'Emissaries of Pontiff-King Aurelian IX quietly ask whether House Garamov would underwrite sacred cathedral lamp-oil & silver vestments prior to the Valedorn Conclave.',
    choices: [
      {
        id: 'fund_lantern',
        label: 'Commit 2,200 SM With Signed Recognition Pledge',
        effects: {
          treasurySM: -2200,
          npcDelta: { id: 'aurelian_ix', trust: 10, standing: 12 },
          boostElectorId: 'church_first_light',
          chronicle: 'Underwrote Lumenhold cathedral stores in exchange for Church of First Light Elector goodwill.'
        }
      },
      {
        id: 'polite_refusal',
        label: 'Respond That Alpine Granaries Claim Every Crown Piece',
        effects: {
          legality: 5,
          honour: 4,
          chronicle: 'Declined Lumenhold’s loan cleanly citing winter grain obligations.'
        }
      },
      {
        id: 'request_scriptorium',
        label: 'Trade Archive Authentication Instead of Gold',
        effects: {
          skillPoints: 1,
          npcDelta: { id: 'aurelian_ix', trust: 5, standing: 6, deterrence: 2 },
          chronicle: 'Exchanged Three-Survey legal seals with Lumenhold’s scriptorium.'
        }
      }
    ]
  },
  {
    id: 'evt_ironvale_forge_breakthrough',
    title: 'Crossbow Torsion-Lathe Discovery at Ironvale',
    category: 'Military Foundry',
    art: ART_ASSETS.factions.warCouncil,
    minDay: 12,
    summary: 'Master Hadrik presents an improved winter-greased steel stirrup prod that resists cold snap fracture even below -20°C at Night’s Crown.',
    choices: [
      {
        id: 'rearm_rangers',
        label: 'Refit 4th Frostbow Archers & Frontier Stations',
        effects: {
          treasurySM: -1200,
          bannerMorale: 10,
          skillPoints: 1,
          chronicle: 'Issued cold-forged torsion crossbows across Blackthorne’s 4th Company.'
        }
      },
      {
        id: 'sell_surplus',
        label: 'Auction Non-Military Smelting Ingots at Frostgate',
        effects: {
          treasurySM: 1900,
          legality: 4,
          chronicle: 'Sold surplus Ironvale steel billets to chartered guildsmiths.'
        }
      },
      {
        id: 'hold_monopoly',
        label: 'Seal Foundry Specifications Inside the Keep Vault',
        effects: {
          legality: 6,
          dread: 4,
          chronicle: 'Restricted cold-tempered prod tooling strictly under Black Banner lock.'
        }
      }
    ]
  },
  {
    id: 'evt_skeld_sea_contraband',
    title: 'Skeld Longship Anchored Below Greybridge Fjord',
    category: 'Western Frontier',
    art: ART_ASSETS.locations.seaWallKrakensReach,
    minDay: 14,
    summary: 'Captain Greywake’s ice-prowed galley dropped anchor in western coastal waters carrying salted herring, ambergris, and a veiled demand for safe fjord timber.',
    choices: [
      {
        id: 'barter_salt_fish',
        label: 'Barter Timber Offcuts for Salted Herring Stocks',
        effects: {
          treasurySM: -300,
          grainStoresT: 240,
          npcDelta: { id: 'ysra_hald', trust: 8, standing: 6, deterrence: 2 },
          chronicle: 'Bartered deadfall timber for 240 tonnes of Skeld salted fish.'
        }
      },
      {
        id: 'fire_warning_ballista',
        label: 'Signal Warning Shots Under Coastal Perimeter Clause',
        effects: {
          dread: 8,
          legality: 5,
          npcDelta: { id: 'ysra_hald', trust: -5, standing: 2, deterrence: 10 },
          chronicle: 'Held western coastal cliffs shut against unchartered Skeld landings.'
        }
      },
      {
        id: 'parley_captain',
        label: 'Invite Skeld Helmsman to Frostgate Neutral Hall',
        effects: {
          honour: 4,
          grainStoresT: 140,
          spyBoost: { targetId: 'valedorn_city', amount: 8 },
          chronicle: 'Learned southern fleet movements from Skeld winter sailors.'
        }
      }
    ]
  },
  {
    id: 'evt_edric_forged_seal_rumor',
    title: 'Pamphlets Alleging a Forged Royal Testament',
    category: 'Succession Crisis',
    art: ART_ASSETS.factions.otherClaimants,
    minDay: 16,
    summary: 'Broadsheets circulating at Lion Square accuse Prince Edric’s retinue of fabricating King Aldric III’s codicil—while Duke Roderic Vael’s pikemen march closer to the gates.',
    choices: [
      {
        id: 'publish_seal_check',
        label: 'Dispatch Blackthorne Archivist Roll to Authenticate Ink',
        effects: {
          legality: 8,
          honour: 6,
          treasurySM: -400,
          chronicle: 'Sent Blackthorne wax-impression benchmarks to Valedorn’s Conclave.'
        }
      },
      {
        id: 'back_edric_quietly',
        label: 'Send Secret Assurance to Prince Edric’s Camp',
        effects: {
          npcDelta: { id: 'edric_aldricson', trust: 12, standing: 6, deterrence: 2 },
          chronicle: 'Signaled conditional House Garamov legal backing to Prince Edric.'
        }
      },
      {
        id: 'watch_vael',
        label: 'Keep Valedorn Claims Divided & Muster Gold Reserves',
        effects: {
          treasurySM: 1500,
          dread: 6,
          chronicle: 'Profited from southern trade instability while holding northern neutrality.'
        }
      }
    ]
  },
  {
    id: 'evt_steppe_pony_remounts',
    title: 'Khazarian Remount Train at Ordu-Tengir Pass',
    category: 'Cavalry Remounts',
    art: ART_ASSETS.locations.sunDialCitadel,
    minDay: 18,
    summary: 'Steppe horse-breeders drive 180 hardy steppe ponies near the eastern exchange valley—unmatched for carrying lancers through freezing alpine slush.',
    choices: [
      {
        id: 'buy_chargers',
        label: 'Purchase Full Remount Herd for 3rd Lancers',
        effects: {
          treasurySM: -1600,
          bannerMorale: 12,
          skillPoints: 1,
          chronicle: 'Mounted Ravenshield Lancers on winter-hardy steppe remounts.'
        }
      },
      {
        id: 'trade_iron_ingots',
        label: 'Barter Ironvale Ingots for Saddle-Stock & Wool',
        effects: {
          treasurySM: -400,
          bannerMorale: 6,
          npcDelta: { id: 'arslan_temur', trust: 6, standing: 8, deterrence: 2 },
          chronicle: 'Completed silver-free iron barter with Khazarian drovers.'
        }
      },
      {
        id: 'inspect_and_tax',
        label: 'Levy Exchange Quarantine Fee Only',
        effects: {
          treasurySM: 900,
          legality: 4,
          chronicle: 'Collected customs levy on eastern horse-traders cleanly.'
        }
      }
    ]
  },
  {
    id: 'evt_elowen_herb_blight',
    title: 'Mistress Elowen’s Winter Fever Triage',
    category: 'Infirmary & Domain POPs',
    art: ART_ASSETS.characters.elowen,
    minDay: 20,
    summary: 'Frostbite and barracks lung-cough strike twelve timber-haulers in Thornwell Valley; Mistress Elowen needs boiled elderberry wine and wool blankets from keep stores.',
    choices: [
      {
        id: 'open_keep_cellars',
        label: 'Open Sovereign Cellars & Double Infirmary Ration',
        effects: {
          treasurySM: -600,
          grainStoresT: -80,
          mercy: 14,
          honour: 8,
          chronicle: 'Opened Blackthorne’s royal stores to cure winter cough across Thornwell.'
        }
      },
      {
        id: 'requisition_taverns',
        label: 'Requisition Merchant Brandy Casks at Cost',
        effects: {
          treasurySM: -200,
          mercy: 6,
          legality: 4,
          chronicle: 'Requisitioned medicinal spirits fairly for Elowen’s infirmary.'
        }
      },
      {
        id: 'strict_quarantine',
        label: 'Enforce Strict Snow-Line Quarantine Between Wards',
        effects: {
          legality: 6,
          dread: 4,
          mercy: -6,
          chronicle: 'Prevented ward contagion via iron cordon around Thornwell.'
        }
      }
    ]
  },
  {
    id: 'evt_broken_arch_ambassadors',
    title: 'Thalassocracy Toll Treaty at Tiravel',
    category: 'River Trade',
    art: ART_ASSETS.locations.brokenArchTiravel,
    minDay: 22,
    summary: 'Archon-Queen Talia Ordel’s guild clerks offer mutual duty immunity for Blackthorne furs and Ironvale iron down the Ordel Estuary.',
    choices: [
      {
        id: 'sign_river_accord',
        label: 'Ratify Balanced River-Mountain Tariff Accord',
        effects: {
          treasurySM: 1800,
          honour: 4,
          npcDelta: { id: 'talia_ordel', trust: 8, standing: 10 },
          chronicle: 'Ratified northern fur-and-iron trade schedules with Tiravel.'
        }
      },
      {
        id: 'demand_grain_quote',
        label: 'Insist Half Payment Arrive as Barged Wheat',
        effects: {
          grainStoresT: 260,
          treasurySM: 800,
          legality: 4,
          chronicle: 'Secured 260 tonnes of Ordel wheat via river tariff barter.'
        }
      },
      {
        id: 'retain_sovereign_duties',
        label: 'Keep Full Frostgate Tolls & Decline Reciprocity',
        effects: {
          legality: 8,
          treasurySM: 600,
          chronicle: 'Preserved unilateral Blackthorne customs supremacy at Frostgate.'
        }
      }
    ]
  },
  {
    id: 'evt_seven_challengers_echo',
    title: 'Echoes of the Seven Champions of the Empires',
    category: 'Martial Legend (Card #6)',
    art: ART_ASSETS.factions.sevenChallengers,
    minDay: 25,
    summary: 'Rumours arrive from Rimegard and Aurevannis: champions of all seven realms—Mahir Qadren, Khasar Tegin, Dame Caelia, Haakon Greywake—measure House Garamov’s northern drills.',
    choices: [
      {
        id: 'invite_tourney_drill',
        label: 'Hold Formal Martial Exhibition Before Foreign Observers',
        effects: {
          treasurySM: -700,
          bannerMorale: 10,
          honour: 6,
          npcDelta: { id: 'mahir_qadren', trust: 6, standing: 8, deterrence: 10 },
          chronicle: 'Displayed Black Banner pike-and-blade discipline before foreign observers.'
        }
      },
      {
        id: 'nightfall_meditation',
        label: 'Keep Nightfall Sheathed & Inspect Passes Quietly',
        effects: {
          legality: 8,
          skillPoints: 1,
          chronicle: 'Chose quiet readiness over pageantry beneath Night’s Crown.'
        }
      },
      {
        id: 'issue_challenge_writ',
        label: 'Send Sealed Duelling Gauntlet Pledge for High Compact',
        effects: {
          honour: 8,
          dread: 8,
          bannerMorale: 6,
          chronicle: 'Let every rival champion know House Garamov answers challenges in steel.'
        }
      }
    ]
  },

  // ============================================================================
  // CHAIN A: THE CRIMSON-SEALED LETTER & ELECTOR CONCLAVE (3 STAGES)
  // ============================================================================
  {
    id: 'evt_chain_crimson_1_courier',
    chainId: 'crimson_letter_conclave',
    stage: 1,
    requiresFlag: null,
    title: 'Arc I · Stage I: The Crimson-Sealed Letter at Frostgate',
    category: 'Crimson-Sealed Letter & Conclave',
    art: EXTENDED_ART_ASSETS.aldricIII,
    minDay: 3,
    summary: 'Exhausted Royal Herald Edwyn Marr arrives at Frostgate Outer Hall bearing King Aldric III’s Crimson-Sealed Letter and the duplicate Continuity Charter countersigned before Dawn Watch. Queen Isolde’s riders pursue two leagues behind to reclaim or suppress the packet.',
    choices: [
      {
        id: 'authenticate_vault_wax',
        label: 'Authenticate the Crimson Seal Against Blackthorne’s Vault Exemplar',
        setsFlag: 'flag_crimson_stage_1',
        effects: {
          legality: 8,
          honour: 6,
          npcDelta: { id: 'serella_garamov', trust: 6, standing: 8 },
          setsFlag: 'flag_crimson_stage_1',
          chronicle: 'Lady Serella verified King Aldric III’s Crimson Seal impression against Blackthorne Keep’s constitutional register.'
        }
      },
      {
        id: 'shelter_royal_herald',
        label: 'Grant Herald Edwyn Marr Armed Sanctuary Inside Blackthorne Keep',
        setsFlag: 'flag_crimson_stage_1',
        effects: {
          treasurySM: -400,
          honour: 8,
          bannerMorale: 4,
          npcDelta: { id: 'isolde_valemont', trust: -6, standing: 4, deterrence: 8 },
          setsFlag: 'flag_crimson_stage_1',
          chronicle: 'Granted armed sanctuary at Blackthorne Keep to the royal courier bearing Aldric III’s final dispatch.'
        }
      },
      {
        id: 'transcribe_seven_copies',
        label: 'Have Scriptorium Strike Seven Certified Vellum Copies for the Electors',
        setsFlag: 'flag_crimson_stage_1',
        effects: {
          treasurySM: -600,
          legality: 10,
          skillPoints: 1,
          setsFlag: 'flag_crimson_stage_1',
          chronicle: 'Dispatched certified notarized transcripts of the Crimson-Sealed Letter to all Seven Electors.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_crimson_2_challenge',
    chainId: 'crimson_letter_conclave',
    stage: 2,
    requiresFlag: 'flag_crimson_stage_1',
    title: 'Arc I · Stage II: The Valedorn Legitimacy Challenge',
    category: 'Crimson-Sealed Letter & Conclave',
    art: ART_ASSETS.factions.oathOfCrowns,
    minDay: 6,
    summary: 'At Lion Square in Valedorn, Queen Isolde Valemont and Duke Roderic Vael challenge the Crimson-Sealed Letter’s Continuity Charter, arguing that an absent northern Grand Duke cannot claim Regency or Recognition without surrendering the 200-man Black Banner cadre to High Throne command.',
    choices: [
      {
        id: 'invoke_continuity_charter',
        label: 'Present the Unbroken Continuity Charter & Refuse Banner Subordination',
        setsFlag: 'flag_crimson_stage_2',
        effects: {
          legality: 10,
          honour: 6,
          npcDelta: { id: 'cedric_ashbourne', trust: 8, standing: 10 },
          setsFlag: 'flag_crimson_stage_2',
          chronicle: 'Upheld both the Crimson-Sealed Continuity Charter and the autonomous Black Banner articles before Lion Square.'
        }
      },
      {
        id: 'pledge_winter_grain_bond',
        label: 'Back the Legal Brief with a 1,200 SM Winter Security Bond for Neutral Electors',
        setsFlag: 'flag_crimson_stage_2',
        effects: {
          treasurySM: -1200,
          legality: 6,
          npcDelta: { id: 'othmar_veyrmark', trust: 10, standing: 8 },
          setsFlag: 'flag_crimson_stage_2',
          chronicle: 'Posted a 1,200 SM constitutional surety with Veyrmark’s chancery to anchor the Conclave docket.'
        }
      },
      {
        id: 'expose_vael_garrison_orders',
        label: 'Produce Intercepted Pike-Muster Writs Showing Vael’s Coercion of the Docket',
        setsFlag: 'flag_crimson_stage_2',
        effects: {
          dread: 6,
          legality: 6,
          npcDelta: { id: 'roderic_vael', trust: -8, standing: -4, deterrence: 10 },
          setsFlag: 'flag_crimson_stage_2',
          chronicle: 'Exposed Duke Roderic Vael’s attempt to pack the outer court gates prior to the Elector caucus.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_crimson_3_caucus',
    chainId: 'crimson_letter_conclave',
    stage: 3,
    requiresFlag: 'flag_crimson_stage_2',
    title: 'Arc I · Stage III: The Elector Caucus Vote at Valedorn',
    category: 'Crimson-Sealed Letter & Conclave',
    art: EXTENDED_ART_ASSETS.greatGathering,
    minDay: 10,
    summary: 'With the Crimson-Sealed Letter authenticated on the Conclave table, the Western Houses and neutral Electors convene in closed caucus to cast their preliminary recognition ballot toward the four-of-seven constitutional threshold.',
    choices: [
      {
        id: 'seal_western_houses_compact',
        label: 'Ratify the Constitutional Recognition Protocol with Lord Ashbourne',
        setsFlag: 'flag_crimson_stage_3',
        effects: {
          legality: 10,
          honour: 8,
          boostElectorId: 'western_houses',
          npcDelta: { id: 'cedric_ashbourne', trust: 10, standing: 12 },
          setsFlag: 'flag_crimson_stage_3',
          chronicle: 'Secured the Western Houses Elector vote through strict adherence to the Crimson-Sealed Continuity Charter.'
        }
      },
      {
        id: 'underwrite_veyrmark_neutrality',
        label: 'Guarantee Veyrmark’s Silvercross Toll Immunity for Grand Duke Othmar’s Vote',
        setsFlag: 'flag_crimson_stage_3',
        effects: {
          treasurySM: -1500,
          legality: 6,
          boostElectorId: 'veyrmark_elector',
          npcDelta: { id: 'othmar_veyrmark', trust: 12, standing: 10 },
          setsFlag: 'flag_crimson_stage_3',
          chronicle: 'Won Veyrmark’s Elector ballot at the Conclave caucus by guaranteeing Silvercross border neutrality.'
        }
      },
      {
        id: 'demand_ironvale_charter_audit',
        label: 'Bind Ironvale’s Elector Vote via Joint Foundry & Escort Guarantees',
        setsFlag: 'flag_crimson_stage_3',
        effects: {
          treasurySM: -900,
          honour: 6,
          boostElectorId: 'ironvale_elector',
          npcDelta: { id: 'oswin_ironholt', trust: 10, standing: 10 },
          setsFlag: 'flag_crimson_stage_3',
          chronicle: 'Locked in Lord Oswin Ironholt’s Elector ballot through a joint frontier foundry protection covenant.'
        }
      }
    ]
  },

  // ============================================================================
  // CHAIN B: THE SHADOW CIPHER (3 STAGES)
  // ============================================================================
  {
    id: 'evt_chain_cipher_1_intercept',
    chainId: 'shadow_cipher',
    stage: 1,
    requiresFlag: null,
    title: 'Arc II · Stage I: The Shadow Cipher in the Upper Keep',
    category: 'The Shadow Cipher',
    art: ART_ASSETS.characters.odran,
    minDay: 4,
    summary: 'Master of Intelligence Odran Voss intercepts a double-salted tallow cylinder leaving Blackthorne’s upper rookery. The parchment inside uses a transposed seven-column numeral cipher reporting Black Banner patrol rotations and Frostgate gatehouse shifts.',
    choices: [
      {
        id: 'silent_book_key_audit',
        label: 'Authorize Odran Voss to Run a Silent Ink & Book-Key Audit',
        setsFlag: 'flag_cipher_stage_1',
        effects: {
          treasurySM: -500,
          spyBoost: { targetId: 'valedorn_city', amount: 10 },
          npcDelta: { id: 'odran_voss', trust: 8, standing: 8 },
          setsFlag: 'flag_cipher_stage_1',
          chronicle: 'Ordered Odran Voss to trace the seven-column tallow cipher without alerting the Upper Keep.'
        }
      },
      {
        id: 'seed_canary_schedule',
        label: 'Replace the Cylinder with a Canary Patrol Schedule to Trap the Handler',
        setsFlag: 'flag_cipher_stage_1',
        effects: {
          legality: 4,
          skillPoints: 1,
          spyBoost: { targetId: 'blackfen', amount: 8 },
          setsFlag: 'flag_cipher_stage_1',
          chronicle: 'Planted marked patrol tables inside the outgoing cylinder to identify the southern relay desk.'
        }
      },
      {
        id: 'double_keep_night_watch',
        label: 'Place 200 Central Cadre Sentries on Every Scriptorium & Rookery Stair',
        setsFlag: 'flag_cipher_stage_1',
        effects: {
          dread: 6,
          bannerMorale: 4,
          legality: 4,
          setsFlag: 'flag_cipher_stage_1',
          chronicle: 'Locked down Blackthorne Keep’s upper corridors while Odran Voss decoded the intercepted cylinder.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_cipher_2_trace',
    chainId: 'shadow_cipher',
    stage: 2,
    requiresFlag: 'flag_cipher_stage_1',
    title: 'Arc II · Stage II: Odran Voss Traces Cassian & Master Severic Nhal',
    category: 'The Shadow Cipher',
    art: ART_ASSETS.characters.serellaCassian,
    minDay: 8,
    summary: 'Odran Voss lays two matching ink-blotter impressions before Eldar: the canary numerals passed from Lord Cassian Garamov’s private study to a Veiled Court debt-broker in Valedorn run by Master Severic Nhal, who holds Cassian’s old gaming and surety notes.',
    choices: [
      {
        id: 'turn_channel_against_nhal',
        label: 'Feed Severic Nhal Forged Frostgate Weakness Reports Through Cassian’s Desk',
        setsFlag: 'flag_cipher_stage_2',
        effects: {
          spyBoost: { targetId: 'valedorn_city', amount: 12 },
          npcDelta: { id: 'severic_nhal', trust: -6, standing: -4, deterrence: 10 },
          skillPoints: 1,
          cassianEvidence: {
            id: 'ev_cipher_trace_matching_seal',
            kind: 'matching_seal',
            title: 'Canary Ink & Counter-Seal Blotter Match',
            provenance: 'Odran Voss Upper Keep Scriptorium Trace',
            verified: true,
            confidence: 0.88
          },
          setsFlag: 'flag_cipher_stage_2',
          chronicle: 'Turned Severic Nhal’s cipher conduit into a controlled deception channel under Odran Voss.'
        }
      },
      {
        id: 'seize_nhal_debt_ledgers',
        label: 'Dispatch Cipher Agents to Buy Out & Seize Nhal’s Debt Ledgers in Valedorn',
        setsFlag: 'flag_cipher_stage_2',
        effects: {
          treasurySM: -1100,
          legality: 6,
          exposeVeiledLead: true,
          npcDelta: { id: 'odran_voss', trust: 10, standing: 8 },
          cassianEvidence: {
            id: 'ev_cipher_trace_debt_ledger',
            kind: 'debt_ledger',
            title: 'Seized Valedorn Debt Bond (4,200 SM)',
            provenance: 'Valedorn Chancellery Archive Purchase',
            verified: true,
            confidence: 0.92
          },
          setsFlag: 'flag_cipher_stage_2',
          chronicle: 'Seized Master Severic Nhal’s Valedorn debt book to sever Veiled Court leverage over House Garamov.'
        }
      },
      {
        id: 'summon_serella_witness',
        label: 'Bring Lady Serella & Grand Duchess Aliya to Witness the Cipher Proof',
        setsFlag: 'flag_cipher_stage_2',
        effects: {
          legality: 8,
          honour: 6,
          aliyaBond: 6,
          npcDelta: { id: 'serella_garamov', trust: 8, standing: 8 },
          cassianEvidence: {
            id: 'ev_cipher_trace_family_witness',
            kind: 'family_witness',
            title: 'Signed Household Registry Seal Audit',
            provenance: 'Aliya Jamiyeva & Serella Garamov Sworn Attestation',
            verified: true,
            confidence: 0.86
          },
          setsFlag: 'flag_cipher_stage_2',
          chronicle: 'Convened a sealed family evidentiary review with Aliya and Serella before confronting Cassian.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_cipher_3_reckoning',
    chainId: 'shadow_cipher',
    stage: 3,
    requiresFlag: 'flag_cipher_stage_2',
    title: 'Arc II · Stage III: Confrontation or Quiet Containment in the Vault',
    category: 'The Shadow Cipher',
    art: ART_ASSETS.characters.cassian,
    minDay: 13,
    summary: 'Summoned beneath the iron lamps of Blackthorne’s Vault Chamber, Lord Cassian Garamov pales as Odran Voss sets the decoded tallow cylinder and Master Severic Nhal’s counter-signet upon the slate table.',
    choices: [
      {
        id: 'formal_compact_tribunal',
        label: 'Strip Cassian’s Signet in Open Family Council & Blacklist Severic Nhal',
        setsFlag: 'flag_cipher_stage_3',
        effects: {
          legality: 10,
          honour: 8,
          dread: 6,
          exposeVeiledLead: true,
          cassianJudgment: 'household_confinement',
          npcDelta: { id: 'cassian_garamov', trust: -10, standing: -8, deterrence: 14 },
          setsFlag: 'flag_cipher_stage_3',
          chronicle: 'Placed Cassian under formal Blackthorne ward supervision and broke Severic Nhal’s spy ring.'
        }
      },
      {
        id: 'quiet_containment_double_agent',
        label: 'Spare Cassian Public Ruin on Oath to Serve as Voss’s Monitored Double-Courier',
        setsFlag: 'flag_cipher_stage_3',
        effects: {
          mercy: 8,
          honour: 4,
          spyBoost: { targetId: 'valedorn_city', amount: 14 },
          cassianJudgment: 'monitored_double_courier',
          npcDelta: { id: 'cassian_garamov', trust: 14, standing: 6, deterrence: 8 },
          setsFlag: 'flag_cipher_stage_3',
          chronicle: 'Contained the Upper Keep leak quietly, binding a repentant Cassian under Odran Voss’s counter-cipher watch.'
        }
      },
      {
        id: 'ransom_nhal_network',
        label: 'Roll Up Nhal’s Valedorn Factors & Confiscate Their Silver Escrow',
        setsFlag: 'flag_cipher_stage_3',
        effects: {
          treasurySM: 1800,
          dread: 8,
          legality: 4,
          cassianJudgment: 'remove_clearance',
          npcDelta: { id: 'severic_nhal', trust: -12, standing: -10, deterrence: 14 },
          setsFlag: 'flag_cipher_stage_3',
          chronicle: 'Confiscated 1,800 SM from Master Severic Nhal’s Valedorn escrow while shutting down his courier drop.'
        }
      }
    ]
  },

  // ============================================================================
  // CHAIN C: THE SEVEN SEALS INQUIRY (3 STAGES)
  // ============================================================================
  {
    id: 'evt_chain_seals_1_anomaly',
    chainId: 'seven_seals_inquiry',
    stage: 1,
    requiresFlag: null,
    title: 'Arc III · Stage I: Master Corvin Hale’s Medical & Archive Anomaly',
    category: 'The Seven Seals Inquiry',
    art: ART_ASSETS.locations.hollowCrown,
    minDay: 5,
    summary: 'Royal Physician Master Corvin Hale smuggles his private infirmary ledger out of Valedorn: King Aldric III’s final night-draught contained grey ash-salts matching mineral residue catalogued in the pre-imperial Seven Seals survey rolls.',
    choices: [
      {
        id: 'commission_elowen_assay',
        label: 'Have Mistress Elowen & Corvin Hale Run a Chemical Assay in Blackthorne Infirmary',
        setsFlag: 'flag_seals_stage_1',
        effects: {
          treasurySM: -500,
          legality: 6,
          honour: 6,
          sealsEvidenceTag: 'seals_evidence_assay',
          npcDelta: { id: 'corvin_hale', trust: 10, standing: 8 },
          setsFlag: 'flag_seals_stage_1',
          chronicle: 'Commissioned a grounded apothecary assay of Aldric III’s cup residue with Master Corvin Hale and Mistress Elowen.'
        }
      },
      {
        id: 'compare_three_lanterns_folio',
        label: 'Cross-Reference Hale’s Notes Against Blackthorne’s First Compact Survey Plates',
        setsFlag: 'flag_seals_stage_1',
        effects: {
          legality: 8,
          skillPoints: 1,
          sealsEvidenceTag: 'seals_evidence_plates',
          npcDelta: { id: 'corvin_hale', trust: 6, standing: 8 },
          setsFlag: 'flag_seals_stage_1',
          chronicle: 'Matched the mineral salts in Corvin Hale’s medical notes to the eastern basalt strata beyond the Monolith.'
        }
      },
      {
        id: 'seal_medical_deposition',
        label: 'Record Corvin Hale’s Sworn Deposition Under High Court Evidentiary Lock',
        setsFlag: 'flag_seals_stage_1',
        effects: {
          legality: 10,
          honour: 4,
          dread: 4,
          sealsEvidenceTag: 'seals_evidence_deposition',
          setsFlag: 'flag_seals_stage_1',
          chronicle: 'Placed Master Corvin Hale’s medical deposition under witnessed High Court seal at Blackthorne Keep.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_seals_2_archives',
    chainId: 'seven_seals_inquiry',
    stage: 2,
    requiresFlag: 'flag_seals_stage_1',
    title: 'Arc III · Stage II: The Royal Archives Cross-Check',
    category: 'The Seven Seals Inquiry',
    art: ART_ASSETS.locations.theMonolith,
    minDay: 9,
    summary: 'Archivist Maeron Dusk and Keeper Othric Pell uncover a missing folio index in the Royal Archives: three frontier boundary tablets from the Seven Seals survey were quietly requisitioned by eastern caravan factors six weeks before King Aldric III fell ill.',
    choices: [
      {
        id: 'fund_archive_collation',
        label: 'Fund Maeron Dusk & Othric Pell to Reconstruct the Requisition Chain',
        setsFlag: 'flag_seals_stage_2',
        effects: {
          treasurySM: -800,
          legality: 8,
          sealsEvidenceTag: 'seals_chain_archives',
          npcDelta: { id: 'maeron_dusk', trust: 10, standing: 8 },
          setsFlag: 'flag_seals_stage_2',
          chronicle: 'Reconstructed the Royal Archives requisition ledger with Archivist Maeron Dusk and Keeper Othric Pell.'
        }
      },
      {
        id: 'dispatch_hollow_crown_scouts',
        label: 'Send 4th Frostbow Outriders to Audit the Eastern Cairn & Monolith Passes',
        setsFlag: 'flag_seals_stage_2',
        effects: {
          bannerMorale: 6,
          sealsEvidenceTag: 'seals_chain_scouts',
          spyBoost: { targetId: 'hollow_crown_citadel', amount: 12 },
          npcDelta: { id: 'othric_pell', trust: 8, standing: 6 },
          setsFlag: 'flag_seals_stage_2',
          chronicle: 'Verified physical survey tamper marks along the eastern boundary stones facing Hollow Crown Citadel.'
        }
      },
      {
        id: 'subpoena_customs_manifests',
        label: 'Match Archive Requisition Dates Against Frostgate & Goldmere Wagon Manifests',
        setsFlag: 'flag_seals_stage_2',
        effects: {
          legality: 8,
          skillPoints: 1,
          sealsEvidenceTag: 'seals_chain_manifests',
          spyBoost: { targetId: 'valedorn_city', amount: 8 },
          setsFlag: 'flag_seals_stage_2',
          chronicle: 'Linked the missing Seven Seals survey tablets to an unlicensed eastern baggage train.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_seals_3_finding',
    chainId: 'seven_seals_inquiry',
    stage: 3,
    requiresFlag: 'flag_seals_stage_2',
    title: 'Arc III · Stage III: Corroborated Finding of the Seven Seals Inquiry',
    category: 'The Seven Seals Inquiry',
    art: ART_ASSETS.factions.sevenElectors,
    minDay: 15,
    summary: 'Without rumour or superstition, Master Corvin Hale, Maeron Dusk, and Mistress Elowen deliver a fully corroborated evidentiary dossier: the Seven Seals tablets are engineered geological pass-keys and aqueduct survey markers, and the poison that killed Aldric III came from eastern pass contraband.',
    choices: [
      {
        id: 'publish_corroborated_dossier',
        label: 'Publish the Corroborated Medical & Survey Dossier Before the Seven Electors',
        setsFlag: 'flag_seals_stage_3',
        effects: {
          legality: 12,
          honour: 10,
          boostElectorId: 'church_first_light',
          npcDelta: { id: 'corvin_hale', trust: 12, standing: 12 },
          setsFlag: 'flag_seals_stage_3',
          chronicle: 'Published the corroborated Seven Seals forensic dossier, winning constitutional credibility across Valedorn.'
        }
      },
      {
        id: 'fortify_eastern_survey_locks',
        label: 'Use the Reconstructed Survey Coordinates to Reinforce the 31 Frontier Watch Stations',
        setsFlag: 'flag_seals_stage_3',
        effects: {
          treasurySM: -900,
          bannerMorale: 10,
          skillPoints: 1,
          spyBoost: { targetId: 'hollow_crown_citadel', amount: 14 },
          setsFlag: 'flag_seals_stage_3',
          chronicle: 'Used the corroborated Seven Seals survey maps to harden Blackthorne’s eastern pass defenses.'
        }
      },
      {
        id: 'leverage_dossier_in_chancery',
        label: 'Hold the Signed Original in Blackthorne’s Vault as Constitutional Leverage',
        setsFlag: 'flag_seals_stage_3',
        effects: {
          legality: 8,
          dread: 8,
          skillPoints: 1,
          npcDelta: { id: 'maeron_dusk', trust: 8, standing: 10, deterrence: 8 },
          setsFlag: 'flag_seals_stage_3',
          chronicle: 'Archived the corroborated Seven Seals inquiry under sovereign lock as unassailable legal leverage.'
        }
      }
    ]
  },

  // ============================================================================
  // CHAIN D: BLACKFEN & THE WINTER GRANARY (3 STAGES)
  // ============================================================================
  {
    id: 'evt_chain_blackfen_1_toll',
    chainId: 'blackfen_winter_granary',
    stage: 1,
    requiresFlag: null,
    title: 'Arc IV · Stage I: Baroness Mirelle Ashcombe’s Causeway Toll Dispute',
    category: 'Blackfen & The Winter Granary',
    art: EXTENDED_ART_ASSETS.mirelleAshcombe,
    minDay: 4,
    summary: 'At the Twin Basalt Watchtowers of Blackfen Causeway, Baroness Mirelle Ashcombe imposes an emergency 14% axle-weight surcharge on Goldmere grain wagons bound for Frostgate, claiming southern pike requisitions have stripped her marsh causeway repair fund.',
    choices: [
      {
        id: 'negotiate_compact_rebate',
        label: 'Cite the Three-Survey Road Charter & Offer Ironvale Bridge-Spikes in Lieu of Coin',
        setsFlag: 'flag_blackfen_stage_1',
        effects: {
          treasurySM: -400,
          legality: 8,
          honour: 4,
          npcDelta: { id: 'mirelle_ashcombe', trust: 8, standing: 8 },
          setsFlag: 'flag_blackfen_stage_1',
          chronicle: 'Settled the Blackfen Causeway toll dispute with Baroness Mirelle Ashcombe using Ironvale hardware and charter precedent.'
        }
      },
      {
        id: 'prepay_sealed_transit_bond',
        label: 'Pre-Pay a 1,100 SM Priority Transit Bond for Unhindered Grain Convoys',
        setsFlag: 'flag_blackfen_stage_1',
        effects: {
          treasurySM: -1100,
          pendingGrainImportsT: 120,
          npcDelta: { id: 'mirelle_ashcombe', trust: 10, standing: 6 },
          setsFlag: 'flag_blackfen_stage_1',
          chronicle: 'Secured priority grain lane passage across Blackfen Causeway before the first marsh freeze.'
        }
      },
      {
        id: 'audit_blackfen_weighhouse',
        label: 'Send Harlan Wycliffe’s Weigh-Clerks to Audit Blackfen’s Custom Scales',
        setsFlag: 'flag_blackfen_stage_1',
        effects: {
          legality: 6,
          dread: 6,
          npcDelta: { id: 'mirelle_ashcombe', trust: -4, standing: 4, deterrence: 10 },
          setsFlag: 'flag_blackfen_stage_1',
          chronicle: 'Enforced strict weighbill audits at Blackfen’s Twin Basalt Watchtowers under Harlan Wycliffe.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_blackfen_2_convoy',
    chainId: 'blackfen_winter_granary',
    stage: 2,
    requiresFlag: 'flag_blackfen_stage_1',
    title: 'Arc IV · Stage II: The Late-Autumn Grain Convoy Escort & Reroute',
    category: 'Blackfen & The Winter Granary',
    art: ART_ASSETS.locations.blackfen,
    minDay: 7,
    summary: 'Early sleet slicks the flagstone causeway north of Goldmere as a 280-tonne grain convoy approaches the marsh crossings. Outriders report desperate foraging bands and unbadged toll-collectors shadowing the rear wagons.',
    choices: [
      {
        id: 'escort_with_ravenshield_lancers',
        label: 'Detail 3rd Ravenshield Outriders to Escort the Convoy Directly to Frostgate Yard',
        setsFlag: 'flag_blackfen_stage_2',
        effects: {
          treasurySM: -500,
          grainStoresT: 240,
          bannerMorale: 6,
          honour: 6,
          setsFlag: 'flag_blackfen_stage_2',
          chronicle: 'Escorted 240 tonnes of Goldmere grain safely into Blackthorne’s granaries without a single lost sack.'
        }
      },
      {
        id: 'reroute_via_greybridge_barges',
        label: 'Reroute the Heavy Wagons Over Greybridge’s Stone Arches Under Armed Relay',
        setsFlag: 'flag_blackfen_stage_2',
        effects: {
          treasurySM: -700,
          pendingGrainImportsT: 280,
          legality: 6,
          npcDelta: { id: 'harlan_wycliffe', trust: 8, standing: 8 },
          setsFlag: 'flag_blackfen_stage_2',
          chronicle: 'Rerouted the 280-tonne winter grain convoy safely across Greybridge under Quartermaster Harlan Wycliffe.'
        }
      },
      {
        id: 'joint_ashcombe_marsh_patrol',
        label: 'Share Escort Duties with Baroness Mirelle Ashcombe’s Causeway Wardens',
        setsFlag: 'flag_blackfen_stage_2',
        effects: {
          treasurySM: -350,
          grainStoresT: 180,
          npcDelta: { id: 'mirelle_ashcombe', trust: 10, standing: 10 },
          setsFlag: 'flag_blackfen_stage_2',
          chronicle: 'Established a joint Blackfen-Frostgate convoy patrol with Baroness Mirelle Ashcombe.'
        }
      }
    ]
  },
  {
    id: 'evt_chain_blackfen_3_granary',
    chainId: 'blackfen_winter_granary',
    stage: 3,
    requiresFlag: 'flag_blackfen_stage_2',
    title: 'Arc IV · Stage III: Mid-Winter Granary Rationing or Surplus Leverage',
    category: 'Blackfen & The Winter Granary',
    art: ART_ASSETS.locations.goldmere,
    minDay: 12,
    summary: 'Deep snows lock the high passes while Blackthorne’s stone granaries stand tallied by Grand Duchess Aliya and Harlan Wycliffe. Food-short southern marches and Goldmere factors petition for either emergency winter relief or binding Elector supply covenants.',
    choices: [
      {
        id: 'leverage_surplus_for_goldmere_vote',
        label: 'Sign a Binding Winter Buffer Covenant with Countess Elsbeth of Goldmere',
        setsFlag: 'flag_blackfen_stage_3',
        effects: {
          grainStoresT: -150,
          treasurySM: 1600,
          boostElectorId: 'goldmere_elector',
          npcDelta: { id: 'elsbeth_goldmere', trust: 12, standing: 12 },
          setsFlag: 'flag_blackfen_stage_3',
          chronicle: 'Leveraged Blackthorne’s secured winter granary buffer into a formal Elector compact with Countess Elsbeth of Goldmere.'
        }
      },
      {
        id: 'double_domain_hearth_reserves',
        label: 'Commit the Granary Surplus to Domain Villages, Mine Kitchens & Banner Depots',
        setsFlag: 'flag_blackfen_stage_3',
        effects: {
          grainStoresT: 160,
          mercy: 12,
          honour: 8,
          bannerMorale: 8,
          aliyaBond: 6,
          setsFlag: 'flag_blackfen_stage_3',
          chronicle: 'Fortified all 5 towns, 18 villages, and 9 mine kitchens with guaranteed mid-winter grain rations.'
        }
      },
      {
        id: 'charter_blackfen_winter_staple',
        label: 'Establish a Permanent Regulated Winter Staple Yard with Baroness Ashcombe',
        setsFlag: 'flag_blackfen_stage_3',
        effects: {
          treasurySM: 2100,
          legality: 8,
          npcDelta: { id: 'mirelle_ashcombe', trust: 10, standing: 12 },
          setsFlag: 'flag_blackfen_stage_3',
          chronicle: 'Chartered a lucrative winter staple exchange between Blackfen Causeway and Frostgate Yard (+2,100 SM).'
        }
      }
    ]
  }
];

export const STORY_ARC_CHAINS = Object.freeze([
  {
    id: 'crimson_letter_conclave',
    title: 'The Crimson-Sealed Letter & Elector Conclave',
    stages: ['evt_chain_crimson_1_courier', 'evt_chain_crimson_2_challenge', 'evt_chain_crimson_3_caucus']
  },
  {
    id: 'shadow_cipher',
    title: 'The Shadow Cipher',
    stages: ['evt_chain_cipher_1_intercept', 'evt_chain_cipher_2_trace', 'evt_chain_cipher_3_reckoning']
  },
  {
    id: 'seven_seals_inquiry',
    title: 'The Seven Seals Inquiry',
    stages: ['evt_chain_seals_1_anomaly', 'evt_chain_seals_2_archives', 'evt_chain_seals_3_finding']
  },
  {
    id: 'blackfen_winter_granary',
    title: 'Blackfen & The Winter Granary',
    stages: ['evt_chain_blackfen_1_toll', 'evt_chain_blackfen_2_convoy', 'evt_chain_blackfen_3_granary']
  },
  {
    id: 'corvin_measure_of_access',
    title: 'Corvin Garamov — The Measure of Access',
    stages: ['evt_corvin_measure_1_audience', 'evt_corvin_measure_2_verbal_truce', 'evt_corvin_measure_3_cost_and_authority']
  },
  ...AUTHORED_STORY_ARCS
]);

const ALL_RAW_DILEMMA_EVENTS = [...RAW_DILEMMA_EVENTS, ...AUTHORED_EVENT_EXPANSION];

export const DILEMMA_EVENTS = Object.freeze(
  ALL_RAW_DILEMMA_EVENTS.map(ev => Object.freeze({
    ...ev,
    requiresFlag: ev.requiresFlag || null,
    choices: Object.freeze(
      ev.choices.map(ch => {
        const flag = ch.setsFlag || ch.effects?.setsFlag || null;
        const normalizedEffects = flag && !ch.effects?.setsFlag
          ? Object.freeze({ ...ch.effects, setsFlag: flag })
          : Object.freeze({ ...ch.effects });
        return Object.freeze({
          ...ch,
          setsFlag: flag,
          effects: normalizedEffects,
          preview: formatChoiceEffectsPreview(normalizedEffects)
        });
      })
    )
  }))
);

export function buildVeyraGrainCrisisDilemma(simState) {
  const dist = evaluateVeyraGrainDistress(simState);
  const seatsLabel = dist.highScarcitySeats.length
    ? dist.highScarcitySeats.map(s => `${s.name} (scarcity ${s.scarcityLevel}%)`).join(', ')
    : 'Frostgate & Blackfen out-parishes';
  const makeChoice = (id, label, effects) => Object.freeze({
    id,
    label,
    setsFlag: null,
    effects: Object.freeze(effects),
    preview: formatChoiceEffectsPreview(effects)
  });

  const choices = [
    makeChoice('audit_hoarding_factors', 'Audit Speculator & Factor Grain Warehouses Under Compact Law', {
      veyraDecisionId: 'merchant_hoarding_audit',
      chronicle: `Ordered Veyra Sorn and Frostgate clerks to audit hoarded factor bins (${dist.grainStoresT} t baseline).`
    }),
    makeChoice('sign_labor_grain_compact', 'Offer Winter Road-Clearing Wages Paid in Regulated Barley', {
      veyraDecisionId: 'labor_for_food_compact',
      chronicle: 'Opened winter labor-for-grain tallies for displaced families.'
    }),
    makeChoice('release_regulated_granary_share', 'Open Regulated Granary Relief Rations Directly to Parish Wardens', {
      veyraDecisionId: 'negotiated_distribution',
      chronicle: 'Distributed weighed winter grain directly across distressed parishes.'
    }),
    makeChoice('grant_protester_amnesty', 'Grant Conditional Amnesty While Escorting New Convoys', {
      veyraDecisionId: 'conditional_amnesty',
      chronicle: 'Issued amnesty to hungry village councils pending river wagon arrivals.'
    }),
    makeChoice('arrest_grain_organizers', 'Enforce Curfew & Arrest Veyra’s Grain-Council Organizers', {
      veyraDecisionId: 'arrest_organizers',
      chronicle: 'Suppressed parish grain protests by arrest without resolving underlying scarcity.'
    })
  ];

  return Object.freeze({
    id: 'evt_veyra_broken_granaries',
    chainId: 'veyra_winter_granaries',
    stage: 1,
    requiresFlag: null,
    title: 'Veyra Sorn & The Winter of Broken Granaries',
    category: 'Granary Distress',
    art: EXTENDED_ART_ASSETS.veyraSorn || ART_ASSETS.locations.frostgate,
    minDay: 4,
    summary: `Veyra Sorn steps before the frost-line gatehouse with snow-caked flour sacks and parish tallies. Domain granaries hold ${dist.grainStoresT.toLocaleString()} t (${dist.grainCapacityT.toLocaleString()} t cap), distress stands at ${dist.distressLevel}/100, and scarcity bites hardest across ${seatsLabel}.`,
    choices: Object.freeze(choices)
  });
}

export function resolveDynamicDilemmaEvent(ev, simState) {
  if (!ev || !simState) return ev;
  const followUpContext = ev.followUpContexts?.find(context =>
    hasRequiredStoryFlag(simState?.politics?.storyFlags, context.requiresFlag)
  );
  if (followUpContext) {
    const previousOutcome = ev.chainId && Number(ev.stage) > 1
      ? simState?.politics?.authoredEventOutcomes?.[ev.chainId]?.[String(Number(ev.stage) - 1)]
      : null;
    const outcomeText = previousOutcome
      ? `Recorded world outcome from "${previousOutcome.choiceLabel}": ${formatCapturedAuthoredEventOutcome(previousOutcome)} `
      : '';
    ev = Object.freeze({ ...ev, summary: followUpContext.summary + outcomeText + ev.summary });
  }
  const inq = simState?.politics?.sealsInquiry || null;
  const cassianInq = simState?.politics?.cassianInquiry || null;

  if (ev.id === 'evt_chain_cipher_2_trace' && cassianInq) {
    const cost = cassianInq.leakedPatrolCost || {};
    const costParts = [];
    if (cost.intelExposurePct) costParts.push(`${cost.intelExposurePct}% patrol route exposure`);
    if (cost.patrolCasualties) costParts.push(`${cost.patrolCasualties} Black Banner casualties`);
    if (cost.supplyInterceptedT) costParts.push(`${cost.supplyInterceptedT} t intercepted grain`);
    const costLead = costParts.length
      ? `Real leak cost tallied by Cedric Ravenshield: ${costParts.join(', ')}. Cassian's hidden surety stands at ${(cassianInq.compelledByDebtSM || 4200).toLocaleString()} SM.`
      : `Voss warns that Cassian carries ${(cassianInq.compelledByDebtSM || 4200).toLocaleString()} SM in private surety notes held by Severic Nhal.`;
    return Object.freeze({
      ...ev,
      summary: `${costLead} ${ev.summary}`
    });
  }

  if (ev.id === 'evt_chain_cipher_3_reckoning') {
    const evEval = evaluateCassianEvidence(simState);
    const proofBanner = evEval.hasSufficientEvidence
      ? `Sovereign Law Corroboration Met (${evEval.distinctVerifiedKinds.length} distinct verified sources: ${evEval.distinctVerifiedKinds.join(', ')}).`
      : `Sovereign Law Warning: only ${evEval.distinctVerifiedKinds.length} verified source(s) logged; two distinct verified sources are required before stripping a dynastic kinsman.`;
    const extraChoices = [];
    if (!evEval.hasSufficientEvidence) {
      const holdEffects = Object.freeze({
        legality: 6,
        honour: 4,
        cassianJudgment: 'acquittal_insufficient_proof',
        setsFlag: 'flag_cipher_stage_3',
        chronicle: 'Withheld sentence under Sovereign Law until two distinct verified evidence sources corroborate the ledger.'
      });
      extraChoices.push(Object.freeze({
        id: 'acquittal_insufficient_proof',
        label: '[Sovereign Law] Stay Sentence — Insufficient Corroborated Proof',
        setsFlag: 'flag_cipher_stage_3',
        effects: holdEffects,
        preview: formatChoiceEffectsPreview(holdEffects)
      }));
    }
    return Object.freeze({
      ...ev,
      summary: `${proofBanner} ${ev.summary}`,
      choices: Object.freeze([...ev.choices, ...extraChoices])
    });
  }

  if (ev.id === 'evt_chain_blackfen_3_granary') {
    const dist = evaluateVeyraGrainDistress(simState);
    if (dist.distressLevel >= 24) {
      const veyraEffects = Object.freeze({
        veyraDecisionId: 'merchant_hoarding_audit',
        setsFlag: 'flag_blackfen_stage_3',
        chronicle: `Paired winter granary settlement with Veyra Sorn's hoarding audit (${dist.grainStoresT} t live stores).`
      });
      const veyraChoice = Object.freeze({
        id: 'veyra_hoarding_audit_settlement',
        label: '[Veyra Sorn] Audit Speculator Hoarding & Open Parish Relief Tallies',
        setsFlag: 'flag_blackfen_stage_3',
        effects: veyraEffects,
        preview: formatChoiceEffectsPreview(veyraEffects)
      });
      return Object.freeze({
        ...ev,
        summary: `Live Granary Tally: ${dist.grainStoresT.toLocaleString()} t stored (Distress ${dist.distressLevel}/100). ${ev.summary}`,
        choices: Object.freeze([...ev.choices, veyraChoice])
      });
    }
  }

  if (!inq) return ev;

  if (ev.id === 'evt_chain_seals_2_archives' && inq.stage1Evidence) {
    const leadNote = inq.stage1Evidence === 'seals_evidence_assay'
      ? 'Mistress Elowen\'s apothecary assay isolated Eastern-Basalt ash-salts in Aldric III\'s final cup.'
      : inq.stage1Evidence === 'seals_evidence_plates'
        ? 'The First Compact Survey Plates trace those mineral veins directly to the eastern Monolith aqueduct stones.'
        : 'Master Corvin Hale\'s sworn High Court deposition fixes exact custody times at the royal sickroom.';
    return Object.freeze({
      ...ev,
      summary: `${leadNote} Now ${ev.summary}`
    });
  }

  if (ev.id === 'evt_chain_seals_3_finding' && (inq.stage1Evidence || inq.stage2Chain)) {
    const s1 = inq.stage1Evidence;
    const s2 = inq.stage2Chain;
    let specializedChoice = null;
    if (s1 === 'seals_evidence_assay' && s2 === 'seals_chain_manifests') {
      const effects = Object.freeze({
        legality: 14,
        honour: 12,
        boostElectorId: 'goldmere_elector',
        setsFlag: 'flag_seals_stage_3',
        sealsEvidenceTag: 'corroborated_forensic_contraband',
        chronicle: 'Matched Elowen\'s chemical assay to Frostgate wagon manifests — exposing eastern contraband factors across every Elector court.'
      });
      specializedChoice = Object.freeze({
        id: 'corroborated_forensic_exposure',
        label: '[Corroborated Proof] Pair Cup Assay with Contraband Manifests Before Electors',
        setsFlag: 'flag_seals_stage_3',
        effects,
        preview: formatChoiceEffectsPreview(effects)
      });
    } else if (s1 === 'seals_evidence_plates' && s2 === 'seals_chain_scouts') {
      const effects = Object.freeze({
        bannerMorale: 12,
        legality: 10,
        skillPoints: 2,
        spyBoost: { targetId: 'hollow_crown_citadel', amount: 18 },
        setsFlag: 'flag_seals_stage_3',
        sealsEvidenceTag: 'corroborated_geodetic_passkeys',
        chronicle: 'Fused First Compact survey plates with 4th Frostbow pass scouting — locking every eastern Seven Seals cistern and watch-post.'
      });
      specializedChoice = Object.freeze({
        id: 'corroborated_geodetic_lock',
        label: '[Corroborated Proof] Pair Survey Plates with Scout Audits to Lock Eastern Passes',
        setsFlag: 'flag_seals_stage_3',
        effects,
        preview: formatChoiceEffectsPreview(effects)
      });
    } else if (s1 && s2) {
      const effects = Object.freeze({
        legality: 15,
        honour: 10,
        boostElectorId: 'church_first_light',
        boostElectorId2: 'western_houses',
        setsFlag: 'flag_seals_stage_3',
        sealsEvidenceTag: 'corroborated_high_court_indictment',
        chronicle: 'Delivered a corroborated High Court evidentiary brief under Corvin Hale & Maeron Dusk\'s joint seals, shifting Pontiff-King Aurelian IX.'
      });
      specializedChoice = Object.freeze({
        id: 'corroborated_indictment',
        label: '[Corroborated Proof] File Joint Medical-Archive Indictment Under High Court Seal',
        setsFlag: 'flag_seals_stage_3',
        effects,
        preview: formatChoiceEffectsPreview(effects)
      });
    }
    if (specializedChoice) {
      return Object.freeze({
        ...ev,
        summary: `Forensic Corroboration Chain (${s1.replace('seals_evidence_', '').toUpperCase()} + ${s2.replace('seals_chain_', '').toUpperCase()}): ${ev.summary}`,
        choices: Object.freeze([...ev.choices, specializedChoice])
      });
    }
  }
  return ev;
}

export function pickNextTriggeredDilemma(simState) {
  const days = (simState?.meta?.totalDaysElapsed || 0) + 1;
  const seen = new Set(simState?.politics?.resolvedEventIds || []);
  const storyFlags = simState?.politics?.storyFlags || {};
  const lastDay = simState?.politics?.lastEventDay || 0;
  // Never spam player: space organic events by >= 2 days, unless triggered cleanly
  if (days - lastDay < 2 && lastDay > 0) return null;
  if (!seen.has('evt_veyra_broken_granaries') && days >= 4) {
    const dist = evaluateVeyraGrainDistress(simState);
    if (dist.distressLevel >= 30) {
      return buildVeyraGrainCrisisDilemma(simState);
    }
  }
  for (const ev of DILEMMA_EVENTS) {
    const locationReady = !ev.requiredLocationId || simState?.logistics?.playerParty?.locationId === ev.requiredLocationId;
    if (!seen.has(ev.id) && days >= ev.minDay && locationReady && hasRequiredStoryFlag(storyFlags, ev.requiresFlag)) {
      return resolveDynamicDilemmaEvent(ev, simState);
    }
  }
  return null;
}

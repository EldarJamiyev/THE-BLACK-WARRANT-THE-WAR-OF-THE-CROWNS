import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GameSimulation } from '../game/engine-core.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import {
  SAVE_SCHEMA_VERSION,
  computeAuthoritativeStateFingerprint,
  migrateSaveStateToV4
} from '../game/living-realm.js';
import { DILEMMA_EVENTS, STORY_ARC_CHAINS } from '../game/events-deck.js';
import { AUTHORED_STORY_ARCS, AUTHORED_EVENT_EXPANSION_STATS } from '../game/authored-event-expansion.js';
import {
  CAMPAIGN_EVENT_HISTORY_LIMIT,
  CAMPAIGN_WORLD_EVENT_LIMIT,
  CAMPAIGN_EVENT_TEMPLATES,
  evaluateCampaignEventCandidates,
  pickNextCampaignDilemma,
  recordCampaignDilemmaResolution,
  tickCampaignWorldEvents
} from '../game/campaign-event-engine.js';
import { loadGameSlot, saveGameSlot } from '../game/storage.js';
import {
  MultiChannelAudioEngine,
  SOUNDSCAPE_LAYER_SPECS,
  SOUNDSCAPE_PRESET_LAYERS
} from '../game/audio.js';
import {
  sha256,
  captureMultiDomainObservability,
  resolveChoiceWithCausalAttribution,
  getPhase22bReportPath,
  writeJsonArtifact
} from './phase-2-2b-audit-lib.mjs';

const EXPERIMENT_SEED = 424242;

const experimentsEvidence = {
  harness: 'Phase 2.2B controlled experiments, story-arc, recurrence, persistence & UI audio/timeline audit',
  seed: EXPERIMENT_SEED,
  gateA: null,
  controlledExperiments: [],
  storyArcAudit: null,
  recurrenceAudit: null,
  persistenceCompatibility: null
};

function runControlledPairExperiment({
  name,
  domain,
  event,
  choiceA,
  choiceB,
  seed = EXPERIMENT_SEED,
  baseDays = 5,
  checkpointOffsets = [30, 90],
  uninformedNpcCheck = null
}) {
  const baseSim = new GameSimulation({ seed });
  for (let d = 0; d < baseDays; d++) {
    for (let h = 0; h < 24; h++) baseSim.stepHour();
  }
  baseSim.state.politics.activeDilemma = null;
  const startingSnapshot = baseSim.exportSnapshot();
  const startingFp = computeAuthoritativeStateFingerprint(baseSim.state);

  const simA = new GameSimulation({ seed });
  const simB = new GameSimulation({ seed });
  assert.ok(simA.loadFromSnapshot(startingSnapshot));
  assert.ok(simB.loadFromSnapshot(startingSnapshot));

  // Verify identical pre-decision state
  assert.equal(
    computeAuthoritativeStateFingerprint(simA.state).fullHash,
    startingFp.fullHash
  );
  assert.equal(
    computeAuthoritativeStateFingerprint(simB.state).fullHash,
    startingFp.fullHash
  );

  // Capture uninformed NPC baseline before decision if requested
  const uninformedBefore = uninformedNpcCheck
    ? {
      npcId: uninformedNpcCheck,
      goalStackA: JSON.stringify(simA.state.livingRealm?.npcAgents?.[uninformedNpcCheck]?.goalStack || []),
      goalStackB: JSON.stringify(simB.state.livingRealm?.npcAgents?.[uninformedNpcCheck]?.goalStack || []),
      knownFactsA: (simA.state.livingRealm?.npcAgents?.[uninformedNpcCheck]?.knownFacts || []).length,
      knownFactsB: (simB.state.livingRealm?.npcAgents?.[uninformedNpcCheck]?.knownFacts || []).length
    }
    : null;

  simA.state.politics.activeDilemma = structuredClone(event);
  simB.state.politics.activeDilemma = structuredClone(event);

  const resA = resolveChoiceWithCausalAttribution(simA, event, choiceA, { scenario: `${name}_A`, domain });
  const resB = resolveChoiceWithCausalAttribution(simB, event, choiceB, { scenario: `${name}_B`, domain });
  assert.equal(resA.applied, true, `${name} Option A (${choiceA.id}) rejected: ${resA.result?.message}`);
  assert.equal(resB.applied, true, `${name} Option B (${choiceB.id}) rejected: ${resB.result?.message}`);

  const immediateFpA = computeAuthoritativeStateFingerprint(simA.state);
  const immediateFpB = computeAuthoritativeStateFingerprint(simB.state);
  const immediateObsA = captureMultiDomainObservability(simA, false);
  const immediateObsB = captureMultiDomainObservability(simB, false);

  let epistemicIsolation = null;
  if (uninformedBefore) {
    const afterGoalA = JSON.stringify(simA.state.livingRealm?.npcAgents?.[uninformedBefore.npcId]?.goalStack || []);
    const afterGoalB = JSON.stringify(simB.state.livingRealm?.npcAgents?.[uninformedBefore.npcId]?.goalStack || []);
    epistemicIsolation = {
      uninformedNpcId: uninformedBefore.npcId,
      sameDayGoalUnchangedA: afterGoalA === uninformedBefore.goalStackA,
      sameDayGoalUnchangedB: afterGoalB === uninformedBefore.goalStackB
    };
    assert.equal(epistemicIsolation.sameDayGoalUnchangedA, true, `Uninformed NPC ${uninformedBefore.npcId} goalStack mutated immediately in branch A`);
    assert.equal(epistemicIsolation.sameDayGoalUnchangedB, true, `Uninformed NPC ${uninformedBefore.npcId} goalStack mutated immediately in branch B`);
  }

  // Step both branches forward cleanly through +30d and +90d checkpoints without injecting synthetic state
  const checkpoints = [];
  let elapsedOffset = 0;
  for (const offset of checkpointOffsets) {
    const deltaDays = offset - elapsedOffset;
    for (let d = 0; d < deltaDays; d++) {
      for (let h = 0; h < 24; h++) {
        simA.stepHour();
        simB.stepHour();
      }
      assert.equal(simA.validateInvariants().ok, true, `${name} A failed invariants at +${elapsedOffset + d + 1}d`);
      assert.equal(simB.validateInvariants().ok, true, `${name} B failed invariants at +${elapsedOffset + d + 1}d`);
    }
    elapsedOffset = offset;
    const obsA = captureMultiDomainObservability(simA, true);
    const obsB = captureMultiDomainObservability(simB, true);
    const divergedDomains = Object.keys(obsA.ecosystemAndPersistence.fingerprint.domains).filter(
      k => obsA.ecosystemAndPersistence.fingerprint.domains[k] !== obsB.ecosystemAndPersistence.fingerprint.domains[k]
    );
    checkpoints.push({
      offsetDays: offset,
      campaignDay: obsA.day,
      fullHashDiverged: obsA.ecosystemAndPersistence.fingerprint.fullHash !== obsB.ecosystemAndPersistence.fingerprint.fullHash,
      divergedDomains,
      branchA: {
        treasurySM: obsA.economy.treasurySM,
        grainStoresT: obsA.economy.grainStoresT,
        domainLegitimacy: obsA.politics.domainLegitimacy,
        institutionHealthAvg: obsA.politics.institutionHealthAvg,
        morality: obsA.politics.morality,
        blackBannerMorale: obsA.military.blackBannerMorale,
        blackBannerFatigue: obsA.military.blackBannerFatigue,
        reservistsCalled: obsA.military.reservistsCalled,
        unrestAvg: obsA.settlementsAndRoutes.unrestAvg,
        routeFlowAvg: obsA.settlementsAndRoutes.routeFlowAvg,
        autonomousActions: obsA.npcs.autonomousActionsRecorded
      },
      branchB: {
        treasurySM: obsB.economy.treasurySM,
        grainStoresT: obsB.economy.grainStoresT,
        domainLegitimacy: obsB.politics.domainLegitimacy,
        institutionHealthAvg: obsB.politics.institutionHealthAvg,
        morality: obsB.politics.morality,
        blackBannerMorale: obsB.military.blackBannerMorale,
        blackBannerFatigue: obsB.military.blackBannerFatigue,
        reservistsCalled: obsB.military.reservistsCalled,
        unrestAvg: obsB.settlementsAndRoutes.unrestAvg,
        routeFlowAvg: obsB.settlementsAndRoutes.routeFlowAvg,
        autonomousActions: obsB.npcs.autonomousActionsRecorded
      }
    });
  }

  return {
    simA,
    simB,
    record: {
      experiment: name,
      domain,
      seed,
      startingDay: baseDays,
      startingFullHash: startingFp.fullHash,
      eventId: event.id,
      eventTitle: event.title,
      optionA: {
        choiceId: choiceA.id,
        label: choiceA.label,
        attribution: resA.attribution
      },
      optionB: {
        choiceId: choiceB.id,
        label: choiceB.label,
        attribution: resB.attribution
      },
      immediateDivergedDomains: Object.keys(immediateFpA.domains).filter(k => immediateFpA.domains[k] !== immediateFpB.domains[k]),
      immediateSummary: {
        branchA: {
          treasurySM: immediateObsA.economy.treasurySM,
          grainStoresT: immediateObsA.economy.grainStoresT,
          morality: immediateObsA.politics.morality,
          blackBannerMorale: immediateObsA.military.blackBannerMorale,
          blackBannerFatigue: immediateObsA.military.blackBannerFatigue,
          reservistsCalled: immediateObsA.military.reservistsCalled
        },
        branchB: {
          treasurySM: immediateObsB.economy.treasurySM,
          grainStoresT: immediateObsB.economy.grainStoresT,
          morality: immediateObsB.politics.morality,
          blackBannerMorale: immediateObsB.military.blackBannerMorale,
          blackBannerFatigue: immediateObsB.military.blackBannerFatigue,
          reservistsCalled: immediateObsB.military.reservistsCalled
        }
      },
      epistemicIsolation,
      checkpoints
    }
  };
}

test('Phase 2.2B Gate A: Event library verified (767/2301/104), save schema v5, and Eldar Garamov peak-human canon', () => {
  assert.equal(DILEMMA_EVENTS.length, 767, 'Deck must contain all 767 events');
  const totalChoices = DILEMMA_EVENTS.reduce((sum, e) => sum + (e.choices?.length || 0), 0);
  assert.equal(totalChoices, 2301, 'Deck must contain all 2,301 choices');
  assert.equal(AUTHORED_STORY_ARCS.length, 104, "Authored story arcs must include the current 104 three-stage arcs");
  for (const arc of AUTHORED_STORY_ARCS) {
    assert.equal(arc.stages.length, 3, `Arc ${arc.id} must have 3 ordered stages`);
  }
  assert.equal(SAVE_SCHEMA_VERSION, 5, 'Save schema must match active version 5');

  const eldar = CANON_CHARACTERS.find(c => c.id === 'eldar_garamov');
  assert.ok(eldar, 'Eldar Garamov must exist in CANON_CHARACTERS');
  assert.equal(eldar.attributes?.honour, 100);
  assert.equal(eldar.personality?.honour, 100);

  experimentsEvidence.gateA = {
    eventCount: DILEMMA_EVENTS.length,
    choiceCount: totalChoices,
    storyArcCount: AUTHORED_STORY_ARCS.length,
    saveSchemaVersion: SAVE_SCHEMA_VERSION,
    eldarHonourAttribute: eldar.attributes.honour,
    eldarHonourPersonality: eldar.personality.honour,
    passed: true
  };
});

test('Phase 2.2B Section 4: Four controlled player-decision experiments from identical snapshots (Economic, Political, Military, NPC Ambition)', () => {
  const probe = new GameSimulation({ seed: EXPERIMENT_SEED });

  // 1. Economic Experiment: real standalone deck event with contrasting treasury / grain / settlement economic choices
  const econEvent = DILEMMA_EVENTS.find(e => {
    if (e.requiresFlag) return false;
    const relief = e.choices?.find(c => (Number(c.effects?.treasurySM || 0) < 0 && Number(c.effects?.grainStoresT || 0) > 0)
      || (Number(c.effects?.settlementDelta?.unrest || 0) < 0 && Number(c.effects?.treasurySM || 0) < 0));
    const extract = e.choices?.find(c => Number(c.effects?.treasurySM || 0) > 0);
    return Boolean(relief && extract && relief.id !== extract.id);
  }) || DILEMMA_EVENTS.find(e =>
    !e.requiresFlag
    && e.choices?.some(c => Number(c.effects?.treasurySM || 0) > 0)
    && e.choices?.some(c => Number(c.effects?.treasurySM || 0) < 0)
  );
  assert.ok(econEvent, 'Deck must provide a real economic contrast event');
  const econChoiceA = econEvent.choices.find(c => Number(c.effects?.treasurySM || 0) < 0);
  const econChoiceB = econEvent.choices.find(c => Number(c.effects?.treasurySM || 0) > 0);

  const econExp = runControlledPairExperiment({
    name: 'economic_relief_vs_extraction',
    domain: 'economic',
    event: econEvent,
    choiceA: econChoiceA,
    choiceB: econChoiceB
  });
  assert.notEqual(
    econExp.record.immediateSummary.branchA.treasurySM,
    econExp.record.immediateSummary.branchB.treasurySM,
    'Economic experiment must produce immediate treasury divergence'
  );
  assert.ok(
    econExp.record.checkpoints[1].fullHashDiverged,
    'Economic experiment divergence must persist through +90d checkpoint'
  );
  experimentsEvidence.controlledExperiments.push(econExp.record);

  // 2. Political / Institutional Experiment: real standalone deck event with contrasting legality/institution/polity vs coercive/dread choices
  const polEvent = DILEMMA_EVENTS.find(e => {
    if (e.requiresFlag) return false;
    const consultative = e.choices?.find(c =>
      Number(c.effects?.legality || 0) > 0 && Boolean(c.effects?.institutionDelta) && Boolean(c.effects?.polityDelta)
    );
    const coercive = e.choices?.find(c =>
      Number(c.effects?.dread || 0) > 0 && Boolean(c.effects?.institutionDelta)
    );
    return Boolean(consultative && coercive && consultative.id !== coercive.id);
  });
  assert.ok(polEvent, 'Deck must provide a real political/institutional contrast event');
  const polChoiceA = polEvent.choices.find(c => Number(c.effects?.legality || 0) > 0 && Boolean(c.effects?.institutionDelta));
  const polChoiceB = polEvent.choices.find(c => Number(c.effects?.dread || 0) > 0 && Boolean(c.effects?.institutionDelta));

  const polExp = runControlledPairExperiment({
    name: 'political_consultative_vs_coercive',
    domain: 'political',
    event: polEvent,
    choiceA: polChoiceA,
    choiceB: polChoiceB
  });
  assert.ok(
    polExp.record.immediateSummary.branchA.morality.legality !== polExp.record.immediateSummary.branchB.morality.legality
      || polExp.record.immediateSummary.branchA.morality.dread !== polExp.record.immediateSummary.branchB.morality.dread,
    'Political experiment must produce immediate morality/constitutional divergence'
  );
  assert.ok(
    polExp.record.checkpoints[1].fullHashDiverged,
    'Political experiment divergence must persist through +90d checkpoint'
  );
  experimentsEvidence.controlledExperiments.push(polExp.record);

  // 3. Military / Logistical Experiment: real standalone deck event contrasting militaryDelta fatigue/morale/reservists
  const milEvent = DILEMMA_EVENTS.find(e => {
    if (e.requiresFlag) return false;
    const choicesWithMil = (e.choices || []).filter(c => c.effects?.militaryDelta);
    if (choicesWithMil.length < 2) return false;
    const hasDiff = choicesWithMil.some((a, i) => choicesWithMil.slice(i + 1).some(b =>
      Number(a.effects.militaryDelta.operationalFatigueDelta || 0) !== Number(b.effects.militaryDelta.operationalFatigueDelta || 0)
      || Number(a.effects.militaryDelta.blackBannerMoraleDelta || 0) !== Number(b.effects.militaryDelta.blackBannerMoraleDelta || 0)
      || Number(a.effects.militaryDelta.reservistsCalledDelta || 0) !== Number(b.effects.militaryDelta.reservistsCalledDelta || 0)
    ));
    return hasDiff;
  });
  assert.ok(milEvent, 'Deck must provide a real military/logistical contrast event');
  const milChoices = milEvent.choices.filter(c => c.effects?.militaryDelta);
  const milChoiceA = milChoices[0];
  const milChoiceB = milChoices.find(c =>
    Number(c.effects.militaryDelta.operationalFatigueDelta || 0) !== Number(milChoiceA.effects.militaryDelta.operationalFatigueDelta || 0)
    || Number(c.effects.militaryDelta.blackBannerMoraleDelta || 0) !== Number(milChoiceA.effects.militaryDelta.blackBannerMoraleDelta || 0)
    || Number(c.effects.militaryDelta.reservistsCalledDelta || 0) !== Number(milChoiceA.effects.militaryDelta.reservistsCalledDelta || 0)
  );

  const milExp = runControlledPairExperiment({
    name: 'military_restrained_vs_mobilization',
    domain: 'military',
    event: milEvent,
    choiceA: milChoiceA,
    choiceB: milChoiceB
  });
  assert.ok(
    milExp.record.optionA.attribution.directMutationCount > 0 || milExp.record.optionB.attribution.directMutationCount > 0,
    'Military experiment must apply real authoritative state mutations'
  );
  assert.ok(
    milExp.record.checkpoints[1].fullHashDiverged,
    'Military experiment divergence must persist through +90d checkpoint'
  );
  experimentsEvidence.controlledExperiments.push(milExp.record);

  // 4. NPC Ambition Experiment + Epistemic Isolation + Save/Load persistence
  const npcEvent = DILEMMA_EVENTS.find(e => {
    if (e.requiresFlag) return false;
    const pos = e.choices?.find(c => Number(c.effects?.npcGoalDelta?.weightDelta || 0) > 0);
    const neg = e.choices?.find(c => Number(c.effects?.npcGoalDelta?.weightDelta || 0) < 0);
    if (!pos || !neg) return false;
    const d = pos.effects.npcGoalDelta;
    return d.id === neg.effects?.npcGoalDelta?.id
      && d.goalId === neg.effects?.npcGoalDelta?.goalId
      && Boolean(probe.state.livingRealm?.npcAgents?.[d.id]?.goalStack?.some(g => g.id === d.goalId));
  });
  assert.ok(npcEvent, 'Deck must include a real NPC ambition contrast event targeting a live npcAgent goalStack');
  const npcPosChoice = npcEvent.choices.find(c => Number(c.effects?.npcGoalDelta?.weightDelta || 0) > 0);
  const npcNegChoice = npcEvent.choices.find(c => Number(c.effects?.npcGoalDelta?.weightDelta || 0) < 0);
  const targetNpcId = npcPosChoice.effects.npcGoalDelta.id;
  const targetGoalId = npcPosChoice.effects.npcGoalDelta.goalId;
  const uninformedNpcId = targetNpcId === 'darius_varkhan' ? 'arslan_temur' : 'darius_varkhan';

  const npcExp = runControlledPairExperiment({
    name: 'npc_ambition_support_vs_frustrate',
    domain: 'npcAmbition',
    event: npcEvent,
    choiceA: npcPosChoice,
    choiceB: npcNegChoice,
    uninformedNpcCheck: uninformedNpcId
  });

  const goalWeightA = npcExp.simA.state.livingRealm.npcAgents[targetNpcId].goalStack.find(g => g.id === targetGoalId)?.weight;
  const goalWeightB = npcExp.simB.state.livingRealm.npcAgents[targetNpcId].goalStack.find(g => g.id === targetGoalId)?.weight;
  assert.ok(Number.isFinite(goalWeightA) && Number.isFinite(goalWeightB) && goalWeightA > goalWeightB,
    `NPC ambition goal ${targetNpcId}.${targetGoalId} must remain higher in supportive branch (${goalWeightA} > ${goalWeightB})`);

  // Verify save/load preserves NPC ambition goalStack and memories
  const reloadedNpcSim = new GameSimulation({ seed: EXPERIMENT_SEED });
  assert.ok(reloadedNpcSim.loadFromSnapshot(npcExp.simA.exportSnapshot()));
  assert.deepEqual(
    reloadedNpcSim.state.livingRealm.npcAgents[targetNpcId].goalStack,
    npcExp.simA.state.livingRealm.npcAgents[targetNpcId].goalStack,
    'Save/load must preserve mutated NPC goalStack'
  );
  npcExp.record.npcTarget = {
    npcId: targetNpcId,
    goalId: targetGoalId,
    finalWeightBranchA: goalWeightA,
    finalWeightBranchB: goalWeightB,
    saveLoadGoalPreserved: true
  };
  experimentsEvidence.controlledExperiments.push(npcExp.record);

  // 5. Phase 1.3 Autonomous NPC Reasoning & Consequential Action Divergence Experiment
  // Proves that changing an NPC's priorities & relationship standing produces genuinely different autonomous
  // actions selected by runAutonomousNpcDecisionPass (not merely isolated goal-weight deltas) and measurable
  // downstream cross-system consequences recorded in actionHistory and causalEvents.
  const autoCooperative = new GameSimulation({ seed: EXPERIMENT_SEED });
  const autoHostile = new GameSimulation({ seed: EXPERIMENT_SEED });
  const focusNpcId = 'darius_varkhan';
  const coopAgent = autoCooperative.state.livingRealm.npcAgents[focusNpcId];
  const hostAgent = autoHostile.state.livingRealm.npcAgents[focusNpcId];
  assert.ok(coopAgent && hostAgent, `Focus NPC ${focusNpcId} must exist in livingRealm.npcAgents`);

  // Branch A: Cooperative diplomatic posture & strong standing with Eldar
  for (const g of coopAgent.goalStack) {
    if (g.id === 'dynastic_security' || g.id === 'wealth') g.weight = 96;
    if (g.id === 'usurp_throne' || g.id === 'conquest' || g.id === 'vengeance') g.weight = 15;
  }
  const coopEdge = autoCooperative.state.livingRealm.directedRelationships?.[`${focusNpcId}->eldar_garamov`];
  if (coopEdge) { coopEdge.trust = 88; coopEdge.standing = 84; coopEdge.rivalry = 10; coopEdge.grievance = 4; }
  // Branch B: Hostile usurpation/expansion posture & high rivalry with Eldar
  for (const g of hostAgent.goalStack) {
    if (g.id === 'usurp_throne' || g.id === 'conquest' || g.id === 'vengeance') g.weight = 98;
    if (g.id === 'dynastic_security' || g.id === 'wealth') g.weight = 20;
  }
  const hostEdge = autoHostile.state.livingRealm.directedRelationships?.[`${focusNpcId}->eldar_garamov`];
  if (hostEdge) { hostEdge.trust = 12; hostEdge.standing = 16; hostEdge.rivalry = 92; hostEdge.grievance = 88; }

  autoCooperative.stepDay(45);
  autoHostile.stepDay(45);

  const coopHist = (autoCooperative.state.livingRealm.npcAgents[focusNpcId].actionHistory || []);
  const hostHist = (autoHostile.state.livingRealm.npcAgents[focusNpcId].actionHistory || []);
  assert.ok(coopHist.length > 0 && hostHist.length > 0, 'Both branches must execute autonomous NPC decisions over 45 days');
  const coopActionTypes = coopHist.map(h => h.actionType);
  const hostActionTypes = hostHist.map(h => h.actionType);
  assert.notEqual(
    coopActionTypes.join(','),
    hostActionTypes.join(','),
    'Contrasting NPC priorities & relationships must select genuinely different autonomous actions'
  );
  assert.ok(
    coopHist.every(h => h.provenance && Array.isArray(h.provenance.motivatingConditions) && h.provenance.motivatingConditions.length > 0 && typeof h.provenance.consequences === 'string' && h.provenance.consequences.length > 0),
    'Autonomous NPC decisions must carry structured provenance (motivatingConditions & consequences)'
  );
  assert.ok(
    hostHist.some(h => Array.isArray(h.provenance?.stateAffected) && h.provenance.stateAffected.length > 0 && h.provenance?.causalEventId),
    'Hostile autonomous NPC decisions must link real stateAffected mutations and causalEventId'
  );

  // Confirm downstream cross-system causal divergence across politics/economy/livingRealm
  const fpAutoCoop = computeAuthoritativeStateFingerprint(autoCooperative.state);
  const fpAutoHost = computeAuthoritativeStateFingerprint(autoHostile.state);
  assert.notEqual(fpAutoCoop.fullHash, fpAutoHost.fullHash, 'Autonomous NPC action divergence must produce distinct downstream authoritative state');

  // Verify autonomous NPC actionHistory & directed relationships survive save/load round-trip
  const reloadedAuto = new GameSimulation({ seed: EXPERIMENT_SEED });
  assert.ok(reloadedAuto.loadFromSnapshot(autoHostile.exportSnapshot()));
  assert.deepEqual(
    reloadedAuto.state.livingRealm.npcAgents[focusNpcId].actionHistory,
    hostHist,
    'Autonomous NPC actionHistory must persist intact across save/load'
  );

  experimentsEvidence.autonomousNpcBehaviorExperiment = {
    npcId: focusNpcId,
    horizonDays: 45,
    cooperativeActions: coopActionTypes,
    hostileActions: hostActionTypes,
    actionSequencesDiverged: coopActionTypes.join(',') !== hostActionTypes.join(','),
    causalEventsCoopCount: (autoCooperative.state.livingRealm.causalEvents || []).length,
    causalEventsHostileCount: (autoHostile.state.livingRealm.causalEvents || []).length,
    divergedDomains: Object.keys(fpAutoCoop.domains).filter(k => fpAutoCoop.domains[k] !== fpAutoHost.domains[k]),
    actionHistoryPreservedAcrossReload: true
  };
});

test('Phase 2.2B Section 6: Exhaustive audit of all 104 ordered 3-stage authored story arcs and recurring campaign templates', () => {
  // Part A: All 104 ordered 3-stage AUTHORED_STORY_ARCS
  const eventById = new Map(DILEMMA_EVENTS.map(e => [e.id, e]));
  const arcAuditRecords = [];

  for (const arc of AUTHORED_STORY_ARCS) {
    assert.equal(arc.stages.length, 3);
    const stageEvents = arc.stages.map(st => eventById.get(typeof st === 'string' ? st : st.eventId));
    assert.ok(stageEvents.every(Boolean), `All 3 stage events must exist for arc ${arc.id}`);
    const [stage1, stage2, stage3] = stageEvents;

    // 1. Prerequisite enforcement before Stage 1 is resolved
    const preSim = new GameSimulation({ seed: EXPERIMENT_SEED });
    preSim.state.politics.activeDilemma = structuredClone(stage2);
    assert.equal(
      preSim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage2.id, choiceId: stage2.choices[0].id }),
      false,
      `Arc ${arc.id} stage 2 must fail when prerequisite flag ${stage2.requiresFlag} is missing`
    );

    // 2. Missing prerequisite must NOT be bypassed after reload
    const preReload = new GameSimulation({ seed: EXPERIMENT_SEED });
    assert.ok(preReload.loadFromSnapshot(preSim.exportSnapshot()));
    preReload.state.politics.activeDilemma = structuredClone(stage2);
    assert.equal(
      preReload.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage2.id, choiceId: stage2.choices[0].id }),
      false,
      `Arc ${arc.id} stage 2 prerequisite must remain enforced after save/load`
    );

    // 3. Paired runs selecting 2 genuinely different Stage-1 choices
    const branchA = new GameSimulation({ seed: EXPERIMENT_SEED });
    const branchB = new GameSimulation({ seed: EXPERIMENT_SEED });
    branchA.state.economy.treasurySM = 250000;
    branchB.state.economy.treasurySM = 250000;

    branchA.state.politics.activeDilemma = structuredClone(stage1);
    branchB.state.politics.activeDilemma = structuredClone(stage1);
    for (const flag of stage1.requiresFlag || []) {
      branchA.state.politics.storyFlags[flag] = true;
      branchB.state.politics.storyFlags[flag] = true;
    }
    const c1A = stage1.choices[0];
    const c1B = stage1.choices[1];
    assert.notEqual(c1A.id, c1B.id);
    assert.equal(branchA.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage1.id, choiceId: c1A.id }), true);
    assert.equal(branchB.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage1.id, choiceId: c1B.id }), true);

    // Duplicate resolution rejection
    branchA.state.politics.activeDilemma = structuredClone(stage1);
    assert.equal(branchA.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage1.id, choiceId: c1A.id }), false);
    assert.equal(branchA.getLastCommandResult()?.status, 'duplicate');

    // Stage 2 & Stage 3 with save/load round-trip between Stage 1 and Stage 2 preserving observed outcomes
    const branchAReloaded = new GameSimulation({ seed: EXPERIMENT_SEED });
    assert.ok(branchAReloaded.loadFromSnapshot(branchA.exportSnapshot()));
    const observedBefore = branchA.state.politics.authoredEventOutcomes?.[arc.id]?.['1'];
    const observedAfter = branchAReloaded.state.politics.authoredEventOutcomes?.[arc.id]?.['1'];
    assert.ok(observedBefore, `Arc ${arc.id} stage 1 must record observed outcome`);
    assert.deepEqual(observedAfter, observedBefore, `Arc ${arc.id} observed outcome must survive save/load`);

    branchAReloaded.state.politics.activeDilemma = structuredClone(stage2);
    assert.equal(branchAReloaded.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage2.id, choiceId: stage2.choices[0].id }), true);
    branchAReloaded.state.politics.activeDilemma = structuredClone(stage3);
    assert.equal(branchAReloaded.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage3.id, choiceId: stage3.choices[0].id }), true);

    // Duplicate Stage 3 rejection
    branchAReloaded.state.politics.activeDilemma = structuredClone(stage3);
    assert.equal(branchAReloaded.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage3.id, choiceId: stage3.choices[0].id }), false);

    arcAuditRecords.push({
      arcId: arc.id,
      stagesVerified: 3,
      prereqEnforcedPreAndPostReload: true,
      distinctStage1Choices: [c1A.id, c1B.id],
      stage1OutcomeDiverged: branchA.state.politics.authoredEventOutcomes?.[arc.id]?.['1']?.choiceId
        !== branchB.state.politics.authoredEventOutcomes?.[arc.id]?.['1']?.choiceId,
      observedOutcomePersistedAcrossReload: true,
      duplicateRejected: true
    });
  }

  // Part A2: Reconcile all 109 three-stage chains (5 legacy + 104 authored = 109)
  const authoredIds = new Set(AUTHORED_STORY_ARCS.map(a => a.id));
  const legacyChains = STORY_ARC_CHAINS.filter(c => !authoredIds.has(c.id));
  assert.equal(STORY_ARC_CHAINS.length, 109, 'STORY_ARC_CHAINS must contain 5 legacy + 104 authored chains.');
  assert.equal(legacyChains.length, 5, 'Exactly 5 legacy 3-stage chains must accompany the 104 authored story arcs');
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.total, 736, 'Live registry must confirm 736 authored expansions.');

  const legacyChainAuditRecords = [];
  for (const chain of legacyChains) {
    assert.equal(chain.stages.length, 3, `Legacy chain ${chain.id} must have 3 ordered stages`);
    const stageEvents = chain.stages.map(st => eventById.get(st));
    assert.ok(stageEvents.every(Boolean), `All 3 stage events must exist for legacy chain ${chain.id}`);
    const [stage1, stage2, stage3] = stageEvents;

    // Prerequisite enforcement pre- and post-reload
    const preSim = new GameSimulation({ seed: EXPERIMENT_SEED });
    preSim.state.politics.activeDilemma = structuredClone(stage2);
    assert.equal(
      preSim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage2.id, choiceId: stage2.choices[0].id }),
      false,
      `Legacy chain ${chain.id} stage 2 must enforce prerequisite flag`
    );

    const runSim = new GameSimulation({ seed: EXPERIMENT_SEED });
    runSim.state.economy.treasurySM = 250000;
    runSim.state.politics.activeDilemma = structuredClone(stage1);
    assert.equal(runSim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage1.id, choiceId: stage1.choices[0].id }), true);

    // Duplicate stage-1 rejection
    runSim.state.politics.activeDilemma = structuredClone(stage1);
    assert.equal(runSim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage1.id, choiceId: stage1.choices[0].id }), false);

    // Reload between stage 1 and stage 2
    const reloaded = new GameSimulation({ seed: EXPERIMENT_SEED });
    assert.ok(reloaded.loadFromSnapshot(runSim.exportSnapshot()));
    reloaded.state.politics.activeDilemma = structuredClone(stage2);
    assert.equal(reloaded.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage2.id, choiceId: stage2.choices[0].id }), true);
    reloaded.state.politics.activeDilemma = structuredClone(stage3);
    assert.equal(reloaded.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage3.id, choiceId: stage3.choices[0].id }), true);

    // Duplicate stage-3 rejection
    reloaded.state.politics.activeDilemma = structuredClone(stage3);
    assert.equal(reloaded.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: stage3.id, choiceId: stage3.choices[0].id }), false);

    legacyChainAuditRecords.push({
      chainId: chain.id,
      source: 'legacy',
      stagesVerified: 3,
      prereqEnforced: true,
      reloadContinuityPassed: true,
      duplicateRejected: true
    });
  }

  experimentsEvidence.storyArcAudit = {
    totalEventsInDeck: DILEMMA_EVENTS.length,
    totalChoicesInDeck: DILEMMA_EVENTS.reduce((acc, ev) => acc + (ev.choices?.length || 0), 0),
    authoredExpansionsConfirmed: AUTHORED_EVENT_EXPANSION_STATS.total,
    legacyEventsConfirmed: DILEMMA_EVENTS.length - AUTHORED_EVENT_EXPANSION_STATS.total,
    totalThreeStageChainsReconciled: STORY_ARC_CHAINS.length,
    authoredArcsAudited: arcAuditRecords.length,
    legacyChainsAudited: legacyChainAuditRecords.length,
    totalArcsAudited: arcAuditRecords.length + legacyChainAuditRecords.length,
    allPassed: arcAuditRecords.length === 16 && legacyChainAuditRecords.length === 5,
    arcs: arcAuditRecords,
    legacyChains: legacyChainAuditRecords
  };

  // Part B: All recurring CAMPAIGN_EVENT_TEMPLATES
  const recurringSim = new GameSimulation({ seed: EXPERIMENT_SEED });
  const rs = recurringSim.state;
  // Create high-stress eligible conditions so every conditional recurring template can be evaluated
  rs.economy.grainStoresT = 90;
  rs.economy.treasurySM = 220;
  rs.economy.debtSM = 4500;
  rs.weather.isWinter = true;
  rs.weather.season = 'Deep Winter';
  rs.logistics.blackBanner.morale = 48;
  rs.logistics.blackBanner.operationalFatigue = 72;
  for (const st of Object.values(rs.livingRealm.settlementStates)) {
    st.unrest = 68;
    st.scarcityLevel = 66;
    st.tradeIntegrity = 35;
  }
  for (const r of (rs.livingRealm.tradeRoutes || [])) {
    r.currentFlowRatio = 0.42;
    r.status = 'disrupted';
  }
  for (const g of Object.values(rs.livingRealm.governedContinent?.settlementGovernance || {})) {
    if (g.authority) {
      g.authority.compliancePct = 42;
      g.authority.legitimacyPct = 45;
    }
    if (g.infrastructure) {
      g.infrastructure.roadRepairPct = 38;
      g.infrastructure.granaryConditionPct = 40;
    }
    for (const inst of (g.institutions || [])) {
      inst.healthPct = 40;
      inst.pressureState = 'imperiled';
    }
  }

  const templateResults = [];
  const recurrenceKeysSeen = new Set();
  for (const tpl of CAMPAIGN_EVENT_TEMPLATES) {
    const testDay = 10;
    rs.meta.totalDaysElapsed = testDay;
    const candsBefore = evaluateCampaignEventCandidates(rs);
    const matched = candsBefore.find(c => c.template?.key === tpl.key);
    if (!matched) {
      templateResults.push({
        templateKey: tpl.key,
        domain: tpl.domain,
        eligibleUnderStressFixture: false,
        note: 'Template requires specific additional runtime state predicate beyond generic stress fixture.'
      });
      continue;
    }

    const rKey = tpl.key;
    recurrenceKeysSeen.add(rKey);
    const built = tpl.build(rs, matched.facts);
    const eventObj = {
      id: `campaign_${rKey}_${testDay}`,
      title: built.title || rKey,
      category: built.category || tpl.domain,
      choices: built.choices,
      campaignEngine: true,
      recurrenceKey: rKey,
      conditionFingerprint: matched.fingerprint,
      domain: tpl.domain
    };

    const res1 = recordCampaignDilemmaResolution(rs, eventObj, built.choices[0].id, testDay);
    const cooldownDays = Number(tpl.cooldownDays || 30);
    const stableCooldownKey = `dilemma:${rKey}`;
    assert.equal(rs.eventEcosystem.cooldowns[stableCooldownKey], testDay + cooldownDays,
      `Template ${rKey} must store stable cooldown key ${stableCooldownKey}`);

    // Mid-cooldown suppression
    rs.meta.totalDaysElapsed = testDay + Math.max(1, Math.floor(cooldownDays / 2));
    const candsDuring = evaluateCampaignEventCandidates(rs);
    const suppressedDuringCooldown = !candsDuring.some(c => c.template?.key === rKey);

    // Post-cooldown re-eligibility
    rs.meta.totalDaysElapsed = testDay + cooldownDays + 5;
    const candsAfter = evaluateCampaignEventCandidates(rs);
    const reEligibleAfterCooldown = candsAfter.some(c => c.template?.key === rKey);

    // One-shot templates stay permanently locked; recurring templates can resolve another occurrence.
    // Both policies must reuse the same bounded cooldown key without key proliferation.
    const cooldownKeyCountBefore = Object.keys(rs.eventEcosystem.cooldowns).length;
    const repeatedResolution = recordCampaignDilemmaResolution(
      rs,
      { ...eventObj, id: `campaign_${rKey}_second` },
      built.choices[0].id,
      testDay + cooldownDays + 5
    );
    const cooldownKeyCountAfter = Object.keys(rs.eventEcosystem.cooldowns).length;
    assert.equal(cooldownKeyCountAfter, cooldownKeyCountBefore,
      `Repeated resolution of ${rKey} must reuse stable cooldown key without key proliferation`);
    assert.equal(repeatedResolution, tpl.oneShot !== true,
      tpl.oneShot === true
        ? `One-shot template ${rKey} must reject a duplicate resolution`
        : `Recurring template ${rKey} must accept its next occurrence after cooldown`);

    templateResults.push({
      templateKey: rKey,
      domain: tpl.domain,
      eligibleUnderStressFixture: true,
      oneShot: tpl.oneShot === true,
      cooldownDays,
      stableCooldownKey,
      suppressedDuringCooldown,
      reEligibleAfterCooldown,
      recorded: Boolean(res1),
      duplicateResolutionAccepted: repeatedResolution
    });
    assert.equal(suppressedDuringCooldown, true, `Template ${rKey} must be suppressed during cooldown`);
    assert.equal(
      reEligibleAfterCooldown,
      tpl.oneShot !== true,
      tpl.oneShot === true
        ? `One-shot template ${rKey} must remain ineligible after cooldown expiry`
        : `Recurring template ${rKey} must become re-eligible after cooldown expiry`
    );
  }

  // Same-day idempotency + bounded history verification under sustained ticks
  rs.meta.totalDaysElapsed = 200;
  for (let d = 200; d < 520; d++) {
    rs.meta.totalDaysElapsed = d;
    const firstTick = tickCampaignWorldEvents(rs);
    const secondTick = tickCampaignWorldEvents(rs);
    assert.equal(Array.isArray(secondTick) ? secondTick.length : 0, 0,
      `Same-day second tickCampaignWorldEvents call on day ${d} must be idempotent`);
    void firstTick;
  }
  assert.ok((rs.eventEcosystem?.history?.length || 0) <= CAMPAIGN_EVENT_HISTORY_LIMIT);
  assert.ok((rs.eventEcosystem?.worldEvents?.length || 0) <= CAMPAIGN_WORLD_EVENT_LIMIT);

  experimentsEvidence.recurrenceAudit = {
    totalTemplatesRegistered: CAMPAIGN_EVENT_TEMPLATES.length,
    templatesExercised: templateResults.filter(t => t.eligibleUnderStressFixture).length,
    oneShotTemplatesExercised: templateResults.filter(t => t.eligibleUnderStressFixture && t.oneShot).length,
    recurringTemplatesExercised: templateResults.filter(t => t.eligibleUnderStressFixture && !t.oneShot).length,
    uniqueStableRecurrenceKeys: recurrenceKeysSeen.size,
    historyBoundCap: CAMPAIGN_EVENT_HISTORY_LIMIT,
    worldEventsBoundCap: CAMPAIGN_WORLD_EVENT_LIMIT,
    observedHistoryCount: rs.eventEcosystem?.history?.length || 0,
    observedWorldEventsCount: rs.eventEcosystem?.worldEvents?.length || 0,
    sameDayIdempotencyVerified: true,
    templates: templateResults
  };
});

test('Phase 2.2B Section 7B: Legacy schema-v4 hydration and fail-closed rejection of malformed / future schema-v5 saves', async () => {
  const sim = new GameSimulation({ seed: EXPERIMENT_SEED });
  sim.stepDay(3);
  const rawV4 = JSON.parse(sim.exportSnapshot());
  // Simulate an older v4 save lacking optional newer keys
  delete rawV4.eventEcosystem;
  delete rawV4.politics.authoredEventOutcomes;
  const hydrated = migrateSaveStateToV4(structuredClone(rawV4));
  assert.equal(hydrated.meta.schemaVersion, SAVE_SCHEMA_VERSION);

  const restoredLegacy = new GameSimulation({ seed: EXPERIMENT_SEED });
  assert.ok(restoredLegacy.loadFromSnapshot(JSON.stringify(rawV4)), 'Legacy v4 save must hydrate cleanly');
  assert.equal(restoredLegacy.validateInvariants().ok, true);

  // Malformed JSON must fail closed
  const malformedSim = new GameSimulation({ seed: EXPERIMENT_SEED });
  assert.throws(() => malformedSim.loadFromSnapshot('{not valid json'), /SyntaxError|JSON|Unexpected/);

  // Unsupported future schema (v6) must fail closed
  const futureVersion = SAVE_SCHEMA_VERSION + 1;
  const futureSave = JSON.parse(sim.exportSnapshot());
  futureSave.meta.schemaVersion = futureVersion;
  const v5Result = await saveGameSlot('phase22b_v5_probe', 'Future Schema Probe', futureSave);
  const v5Load = await loadGameSlot('phase22b_v5_probe');
  let loadFromFutureRejected = false;
  try {
    const fSim = new GameSimulation({ seed: EXPERIMENT_SEED });
    const loaded = fSim.loadFromSnapshot(JSON.stringify(futureSave));
    loadFromFutureRejected = !loaded || fSim.state.meta.schemaVersion !== futureVersion;
  } catch {
    loadFromFutureRejected = true;
  }
  assert.equal(loadFromFutureRejected, true, 'Future schema save must fail closed');

  // Section 8 Regression: Unread alerts & serialized snapshot bit-for-bit parity across save/load continuation
  const parityA = new GameSimulation({ seed: EXPERIMENT_SEED });
  parityA.stepDay(14);
  parityA.state.alerts.unshift({
    id: 'reg_unread_alert_p22b',
    title: 'Cipher Anomaly Regression Probe',
    body: 'Unread alerts must survive exportSnapshot -> loadFromSnapshot.',
    read: false
  });
  const snapMid = parityA.exportSnapshot();
  const parityB = new GameSimulation({ seed: EXPERIMENT_SEED });
  assert.ok(parityB.loadFromSnapshot(snapMid), 'Mid-run snapshot must restore cleanly');
  assert.ok(
    parityB.state.alerts.some(a => a.id === 'reg_unread_alert_p22b' && a.read === false),
    'Unread alert must survive importSnapshot without silent loss'
  );
  parityA.stepDay(14);
  parityB.stepDay(14);
  const hashA = sha256(parityA.exportSnapshot());
  const hashB = sha256(parityB.exportSnapshot());
  assert.equal(hashB, hashA, 'Serialized snapshot SHA-256 must match bit-for-bit after save/load continuation');

  experimentsEvidence.persistenceCompatibility = {
    legacyV4HydrationPassed: true,
    malformedJsonFailClosed: true,
    futureSchemaV5FailClosed: loadFromFutureRejected,
    unreadAlertsPreservedAcrossReload: true,
    serializedSnapshotContinuationParity: hashB === hashA,
    storageProbeResult: { savedOk: Boolean(v5Result?.ok), loadedOk: Boolean(v5Load?.ok) }
  };

  writeJsonArtifact(getPhase22bReportPath('phase-2-2b-experiments-results.json'), experimentsEvidence);
});

test('Deliverable 1 Unit Checks: Independent soundscape layer volume/frequency controls & timeline House/Region filters', () => {
  const engine = new MultiChannelAudioEngine();
  assert.equal(SOUNDSCAPE_LAYER_SPECS.length, 4);
  assert.deepEqual(SOUNDSCAPE_LAYER_SPECS.map(s => s.id), ['wind', 'lute', 'chatter', 'drums']);

  // Default wind-and-lute preset matches canonical layer defaults
  engine.setSoundscapePreset('wind-and-lute');
  let layers = engine.getSoundscapeLayers();
  assert.equal(layers.wind.volume, SOUNDSCAPE_PRESET_LAYERS['wind-and-lute'].wind.volume);
  assert.equal(layers.lute.volume, SOUNDSCAPE_PRESET_LAYERS['wind-and-lute'].lute.volume);
  assert.equal(layers.chatter.volume, 0);
  assert.equal(layers.drums.volume, 0);

  // Independent adjustments clamp properly & don't overwrite unrelated layers
  layers = engine.setSoundscapeLayer('chatter', { volume: 0.64, frequency: 720 });
  assert.equal(layers.chatter.volume, 0.64);
  assert.equal(layers.chatter.frequency, 720);
  assert.equal(layers.wind.volume, SOUNDSCAPE_PRESET_LAYERS['wind-and-lute'].wind.volume);

  layers = engine.setSoundscapeLayer('drums', { volume: 1.8, frequency: 12 });
  assert.equal(layers.drums.volume, 1);
  assert.equal(layers.drums.frequency, 55, 'Drums frequency must clamp to minFreq 55 Hz');

  layers = engine.setSoundscapeLayer('wind', { volume: -0.4, frequency: 2400 });
  assert.equal(layers.wind.volume, 0);
  assert.equal(layers.wind.frequency, 900, 'Wind frequency must clamp to maxFreq 900 Hz');

  // Switching to tavern loads tavern defaults cleanly
  engine.setSoundscapePreset('tavern');
  const snap = engine.getStatusSnapshot();
  assert.equal(snap.soundscapePreset, 'tavern');
  assert.equal(snap.soundscapeLayers.chatter.volume, SOUNDSCAPE_PRESET_LAYERS.tavern.chatter.volume);

  // Reset restores active preset defaults
  engine.setSoundscapeLayer('lute', { volume: 0.12, frequency: 300 });
  const resetLayers = engine.resetSoundscapeLayers();
  assert.equal(resetLayers.lute.volume, SOUNDSCAPE_PRESET_LAYERS.tavern.lute.volume);
  assert.equal(resetLayers.lute.frequency, SOUNDSCAPE_PRESET_LAYERS.tavern.lute.frequency);

  // Verify index.html wires both independent soundscape customizer & timeline House/Region selects
  const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.ok(indexHtml.includes('id="soundscapeCustomizer"'), 'index.html must include soundscapeCustomizer panel');
  assert.ok(indexHtml.includes('id="timelineHouseFilter"'), 'index.html must include Imperial House timeline filter');
  assert.ok(indexHtml.includes('id="timelineRegionFilter"'), 'index.html must include Region timeline filter');
  assert.ok(indexHtml.includes('data-timeline-reset="1"'), 'index.html must include empty-state timeline filter reset button');
  assert.ok(!indexHtml.includes('842 AC') && !indexHtml.includes('Frostveil'), 'index.html must preserve neutral canon dates');
});

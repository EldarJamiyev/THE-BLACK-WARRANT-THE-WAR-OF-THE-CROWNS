import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { getDirectedRelationship } from '../game/living-realm.js';
import { formatCapturedAuthoredEventOutcome } from '../game/authored-event-consequences.js';
import { getAuthoritativeCharacter } from '../game/npc-dossiers.js';
import { getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import {
  AUTHORED_EVENT_EXPANSION,
  AUTHORED_EVENT_EXPANSION_STATS,
  AUTHORED_STORY_ARCS
} from '../game/authored-event-expansion.js';
import {
  DILEMMA_EVENTS,
  STORY_ARC_CHAINS,
  pickNextTriggeredDilemma,
  resolveDynamicDilemmaEvent
} from '../game/events-deck.js';

const EXPECTED_DOMAIN_COUNTS = Object.freeze({
  political: 124,
  military: 115,
  economic: 118,
  diplomatic: 90,
  social: 93,
  dynastic: 65,
  personal: 86,
  sovereign: 45
});

test('authored expansion contains 736 new entries and the complete 767-event deck', () => {
  assert.equal(AUTHORED_EVENT_EXPANSION.length, 736);
  assert.equal(DILEMMA_EVENTS.length, 767);
  assert.deepEqual(AUTHORED_EVENT_EXPANSION_STATS.byDomain, EXPECTED_DOMAIN_COUNTS);
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.total, 736);
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.storyArcs, 104);
  assert.equal(AUTHORED_EVENT_EXPANSION_STATS.storyArcStages, 312);

  const ids = DILEMMA_EVENTS.map(event => event.id);
  const titles = DILEMMA_EVENTS.map(event => event.title);
  assert.equal(new Set(ids).size, ids.length, 'event IDs must be globally unique');
  assert.equal(new Set(titles).size, titles.length, 'event titles must be globally distinct');

  for (const [domain, expectedCount] of Object.entries(EXPECTED_DOMAIN_COUNTS)) {
    const events = AUTHORED_EVENT_EXPANSION.filter(event => event.authoredDomain === domain);
    assert.equal(events.length, expectedCount, domain + ' event count');
  }
});

test('every authored event has three meaningful options and real NPC consequence records', () => {
  for (const event of AUTHORED_EVENT_EXPANSION) {
    assert.ok(event.id.startsWith('evt_authored_'));
    assert.ok(getAuthoritativeCharacter(event.choices[0].effects.npcDelta.id), event.id + ' must reference a canonical living NPC');
    assert.ok(event.title && event.summary && event.category && event.art);
    assert.equal(event.choices.length, 3, event.id + ' must offer exactly three choices');
    assert.equal(new Set(event.choices.map(choice => choice.id)).size, 3);
    assert.ok(Number.isInteger(event.minDay) && event.minDay >= 29);

    for (const choice of event.choices) {
      assert.ok(choice.label.length >= 20, event.id + ' choice labels must be decision-specific');
      assert.ok(choice.effects && Object.keys(choice.effects).length > 0);
      assert.equal(choice.effects.npcDelta?.id, event.choices[0].effects.npcDelta.id);
      assert.ok(choice.effects.personalConsequence);
      assert.equal(choice.effects.personalConsequence.participants.length, 1);
      assert.equal(
        choice.effects.personalConsequence.participants[0].npcId,
        choice.effects.npcDelta.id
      );
      assert.ok(choice.effects.chronicle);
    }
  }
});

test('every authored arc has three ordered stages with branch-specific prerequisites', () => {
  assert.equal(AUTHORED_STORY_ARCS.length, 104);
  assert.equal(STORY_ARC_CHAINS.length, 109);
  assert.equal(new Set(STORY_ARC_CHAINS.map(chain => chain.id)).size, 109);

  for (const chain of AUTHORED_STORY_ARCS) {
    assert.equal(chain.stages.length, 3, chain.id);
    const stages = chain.stages.map(id => DILEMMA_EVENTS.find(event => event.id === id));
    assert.ok(stages.every(Boolean), chain.id + ' must reference existing events');
    assert.deepEqual(stages.map(event => event.stage), [1, 2, 3]);
    assert.deepEqual(stages[0].requiresFlag, chain.id === 'eldar_valedorn_claimants_hearing' ? ['flag_crimson_stage_1'] : null);
    assert.equal(stages[1].requiresFlag.length, 3);
    assert.equal(stages[2].requiresFlag.length, 3);

    for (let stageIndex = 1; stageIndex < stages.length; stageIndex++) {
      const previousFlags = new Set(stages[stageIndex - 1].choices.map(choice => choice.setsFlag));
      for (const requiredFlag of stages[stageIndex].requiresFlag) {
        assert.ok(previousFlags.has(requiredFlag), chain.id + ' follow-up must require a real previous-stage branch');
      }
      assert.equal(stages[stageIndex].followUpContexts.length, 3);
    }
  }
});


test('the nineteen Garamov Domain integration arcs preserve their named institutions, numerical thresholds and knowledge boundaries', () => {
  const ids = [
    'whitebarrow_restitution_audit',
    'frost_ledger_survey_reconciliation',
    'frontier_watch_signal_chain',
    'keep_courier_compartmentalization',
    'dynastic_register_and_household_boundaries',
    'standing_regency_and_command_continuity_drill',
    'black_banner_readiness_and_returning_line',
    'blackthorne_academy_twelve_skill_qualification',
    'ironvein_armour_and_contract_chain',
    'greybridge_winter_grain_corridor',
    'mara_market_measure_and_relief',
    'rellan_freight_bond_and_delivery',
    'savin_testimony_provenance_and_public_record',
    'deren_grey_pennon_muster_and_contract',
    'garran_keep_access_and_household_routine',
    'elowen_clinical_recovery_and_supply',
    'garamov_estate_road_and_crossing_maintenance',
    'deep_reach_five_measure_safe_work',
    'widows_wall_memorial_and_sealed_route_inspection'
  ];
  for (const id of ids) {
    const chain = AUTHORED_STORY_ARCS.find(item => item.id === id);
    assert.ok(chain, 'missing Garamov Domain story arc: ' + id);
    assert.equal(chain.stages.length, 3);
    const stages = chain.stages.map(eventId => DILEMMA_EVENTS.find(event => event.id === eventId));
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
    assert.ok(stages.every(event => event.choices.length === 3));
    assert.ok(stages.every(event => event.minDay >= 41));
    assert.ok(stages.every(event => event.choices.every(choice =>
      getAuthoritativeCharacter(choice.effects.npcDelta.id)
    )), id + ' must attribute player choices to registered NPCs');
  }

  const byChain = id => AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === id);
  const firstStageLocation = id => byChain(id).find(event => event.stage === 1)?.location;
  assert.equal(firstStageLocation('mara_market_measure_and_relief'), 'Redmill Market',
    'Mara retains her established Redmill Market workplace');
  assert.equal(firstStageLocation('rellan_freight_bond_and_delivery'), 'Blackfen',
    'Rellan retains his established Blackfen base');
  assert.equal(firstStageLocation('deren_grey_pennon_muster_and_contract'), 'Thornwall Keep',
    'Deren retains his established Grey Pennon muster site');
  const whitebarrow = byChain('whitebarrow_restitution_audit');
  assert.ok(whitebarrow.some(event => /surviving administrations|indemnity/i.test(event.summary + ' ' + event.title)));
  assert.ok(whitebarrow.every(event => !/final restitution total|fixed indemnity sum/i.test(event.summary)));

  const survey = byChain('frost_ledger_survey_reconciliation').map(event => event.summary).join(' ');
  assert.match(survey, /G-01/);
  assert.match(survey, /P-001/);
  assert.match(survey, /external/i);
  assert.match(survey, /entrance/i);

  const courier = byChain('keep_courier_compartmentalization');
  assert.ok(courier.every(event => !/Cassian|Severic|Veiled Court/i.test(event.title + ' ' + event.summary)),
    'ordinary courier reviews must not disclose Cassian’s protected compromise');

  const family = byChain('dynastic_register_and_household_boundaries').map(event => event.summary).join(' ');
  assert.match(family, /Darian Garamov/);
  assert.match(family, /Eveline Rosenthal/);
  assert.match(family, /Serella remains the established House heir/i);

  const continuity = byChain('standing_regency_and_command_continuity_drill').map(event => event.summary).join(' ');
  assert.match(continuity, /fourteen/i);
  assert.match(continuity, /sixty/i);
  assert.match(continuity, /does not activate regency|non-operative/i);

  const readiness = byChain('black_banner_readiness_and_returning_line').map(event => event.summary).join(' ');
  for (const figure of ['420','650','800','200','360–420']) assert.ok(readiness.includes(figure), 'readiness must preserve ' + figure);

  const academy = byChain('blackthorne_academy_twelve_skill_qualification').map(event => event.summary + ' ' + event.title).join(' ');
  assert.match(academy, /91\/100/);
  assert.match(academy, /twelve/i);
  assert.match(academy, /conduct review/i);

  const grain = byChain('greybridge_winter_grain_corridor').map(event => event.summary).join(' ');
  assert.match(grain, /1,900/);
  assert.match(grain, /5,800–6,800/);
});

test('Toğrul restraint arc is a live three-stage chain with persistent loyalty and explicit command limits', () => {
  const chain = AUTHORED_STORY_ARCS.find(item => item.id === 'togrul_restraint_order');
  assert.ok(chain, "Toğrul's original restraint journey must remain registered");
  assert.equal(chain.stages.length, 3);

  const stages = chain.stages.map(id => DILEMMA_EVENTS.find(event => event.id === id));
  assert.ok(stages.every(Boolean));
  assert.deepEqual(stages.map(event => event.stage), [1, 2, 3]);
  assert.deepEqual(stages.map(event => event.choices[0].effects.npcDelta.id), [
    'togrul_garamov', 'cedric_ravenshield', 'togrul_garamov'
  ]);
  assert.deepEqual(stages.map(event => event.minDay), [211, 213, 215]);
  assert.ok(stages[1].requiresFlag.every(flag => flag.startsWith('flag_authored_togrul_restraint_order_s1_')));
  assert.ok(stages[2].requiresFlag.every(flag => flag.startsWith('flag_authored_togrul_restraint_order_s2_')));

  const sim = new GameSimulation({ seed: 20261215 });
  const firstStage = stages[0];
  const selected = firstStage.choices[0];
  sim.state.politics.activeDilemma = firstStage;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== firstStage.id);

  const result = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: firstStage.id,
    choiceId: selected.id
  });
  assert.equal(result.ok, true);
  assert.equal(sim.state.politics.storyFlags[selected.setsFlag], true);
  assert.equal(getDirectedRelationship(sim.state, 'togrul_garamov', 'eldar_garamov').loyalty, 100);
  assert.equal(sim.state.npcMemories.togrul_garamov.loyalty, 100);

  const contextual = resolveDynamicDilemmaEvent(stages[1], sim.state);
  assert.ok(contextual.summary.includes(selected.label));
});

test('follow-up summary reflects the actual prior branch selected by the player', () => {
  const chain = AUTHORED_STORY_ARCS[0];
  const firstStage = DILEMMA_EVENTS.find(event => event.id === chain.stages[0]);
  const secondStage = DILEMMA_EVENTS.find(event => event.id === chain.stages[1]);
  const priorChoice = firstStage.choices[1];
  const state = {
    politics: {
      storyFlags: { [priorChoice.setsFlag]: true }
    }
  };

  const contextual = resolveDynamicDilemmaEvent(secondStage, state);
  assert.ok(contextual.summary.includes(priorChoice.label));
  assert.notEqual(contextual.summary, secondStage.summary);
});

test('authored dilemmas enter the existing daily selection path after the legacy deck', () => {
  const sim = new GameSimulation({ seed: 90731 });
  sim.state.meta.totalDaysElapsed = 28;
  sim.state.politics.lastEventDay = 0;
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS
    .filter(event => !event.authoredDomain)
    .map(event => event.id);
  sim.state.politics.resolvedEventIds.push('evt_veyra_broken_granaries');

  const first = pickNextTriggeredDilemma(sim.state);
  assert.equal(first?.id, AUTHORED_EVENT_EXPANSION[0].id);
  assert.equal(first?.chainId, AUTHORED_EVENT_EXPANSION[0].chainId);

  const selectedBranch = first.choices[2];
  sim.state.politics.resolvedEventIds.push(first.id);
  sim.state.politics.storyFlags[selectedBranch.setsFlag] = true;
  sim.state.meta.totalDaysElapsed = first.minDay + 1;
  sim.state.politics.lastEventDay = first.minDay - 1;

  const next = pickNextTriggeredDilemma(sim.state);
  assert.equal(next?.id, AUTHORED_EVENT_EXPANSION[1].id);
  assert.ok(next.summary.includes(selectedBranch.label));
});

test('a real authored choice applies through RESOLVE_DILEMMA and persists an NPC memory', () => {
  const sim = new GameSimulation({ seed: 90732 });
  const event = AUTHORED_EVENT_EXPANSION.find(item =>
    item.authoredDomain === 'personal' && !item.chainId
  );
  assert.ok(event);

  const choice = event.choices[0];
  const npcId = choice.effects.npcDelta.id;
  const initialHonour = sim.state.morality.honour;
  sim.state.politics.activeDilemma = event;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);

  const result = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: choice.id
  });

  assert.equal(result.ok, true);
  assert.equal(sim.state.politics.activeDilemma, null);
  assert.equal(sim.state.politics.resolvedEventIds.includes(event.id), true);
  assert.equal(sim.state.morality.honour, Math.max(-100, Math.min(100, initialHonour + choice.effects.honour)));
  assert.ok(sim.state.npcMemories[npcId], 'the NPC relationship record must be updated');

  const consequenceEventId = choice.effects.personalConsequence.eventId;
  const expectedMemoryId = 'pcon_' + consequenceEventId + '_' + npcId;
  assert.ok(
    sim.state.livingRealm.deliveredPersonalConsequenceIds.includes(expectedMemoryId)
      || sim.state.livingRealm.pendingPersonalConsequences.some(item => item.id === expectedMemoryId),
    'the choice must persist its personal consequence in the living-realm memory pipeline'
  );

  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 90732 });
  restored.importSnapshot(snapshot);
  assert.ok(restored.state.politics.resolvedEventIds.includes(event.id));
  assert.ok(restored.state.livingRealm.deliveredPersonalConsequenceIds.includes(expectedMemoryId)
    || restored.state.livingRealm.pendingPersonalConsequences.some(item => item.id === expectedMemoryId));
});


test('all 736 authored events provide three deterministic, event-targeted consequence profiles', () => {
  const sim = new GameSimulation({ seed: 90733 });
  for (const event of AUTHORED_EVENT_EXPANSION) {
    assert.equal(event.choices.length, 3, event.id);
    const goalDeltas = [];
    for (const choice of event.choices) {
      const effects = choice.effects;
      const profile = effects.authoredOutcome;
      assert.ok(profile?.topic, event.id + ' must classify its mechanical subject');
      assert.ok(profile?.tone, event.id + ' must classify the selected response');
      assert.ok(profile?.settlementId, event.id + ' must resolve to a canonical settlement');
      assert.equal(effects.settlementDelta?.id, profile.settlementId);
      assert.equal(effects.polityDelta?.id, profile.polityId);
      assert.equal(effects.institutionDelta?.settlementId, profile.settlementId);
      assert.ok(effects.institutionDelta?.institutionType, event.id + ' needs a local institution target');
      assert.equal(effects.npcGoalDelta?.id, profile.npcId);
      assert.equal(effects.npcGoalDelta?.goalId, profile.goalId);
      assert.ok(Number.isFinite(effects.npcGoalDelta?.weightDelta));
      assert.ok(Object.keys(effects.settlementDelta).some(key => key !== 'id' && Number(effects.settlementDelta[key]) !== 0));
      assert.ok(effects.personalConsequence?.participants?.length);
      assert.ok(effects.chronicle);
      goalDeltas.push(effects.npcGoalDelta.weightDelta);
    }
    assert.equal(new Set(goalDeltas).size, 3, event.id + ' must make all three options mechanically distinct for NPC ambition');
    if (event.choices[0].effects.authoredOutcome.topic === 'military') {
      assert.ok(event.choices.every(choice => choice.effects.militaryDelta), event.id + ' must affect the real military readiness state');
    }
  }
  assert.equal(DILEMMA_EVENTS.length, 767, 'consequence profiles must not change the 767-event deck size');
  assert.equal(sim.state.meta.schemaVersion, 5, 'consequence profiles must align with active save schema version 5');
});

test('different authored choices change the targeted live settlement, polity, institution and NPC goal', () => {
  const probe = new GameSimulation({ seed: 90734 });
  const event = AUTHORED_EVENT_EXPANSION.find(candidate => {
    if (candidate.chainId) return false;
    const effects = candidate.choices[0].effects;
    const npc = probe.state.livingRealm.npcAgents?.[effects.npcGoalDelta?.id];
    const goal = npc?.goalStack?.find(item => item.id === effects.npcGoalDelta.goalId);
    const governance = probe.state.livingRealm.governedContinent?.settlementGovernance?.[effects.institutionDelta?.settlementId];
    const institution = governance?.institutions?.find(item => item.type === effects.institutionDelta.institutionType);
    return goal && Number(goal.weight) > 25 && Number(goal.weight) < 75 && institution;
  });
  assert.ok(event, 'the authored catalog must include a live NPC/institution target suitable for a state-transition test');

  const runChoice = choiceIndex => {
    const sim = new GameSimulation({ seed: 90734 });
    const choice = event.choices[choiceIndex];
    sim.state.politics.activeDilemma = event;
    sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);
    const effects = choice.effects;
    const settlementId = effects.settlementDelta.id;
    const polityId = effects.polityDelta.id;
    const institutionType = effects.institutionDelta.institutionType;
    const npcId = effects.npcGoalDelta.id;
    const goalId = effects.npcGoalDelta.goalId;
    const result = sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: event.id, choiceId: choice.id });
    assert.equal(result.ok, true, event.id + ' / ' + choice.id + ' must resolve');
    const governance = sim.state.livingRealm.governedContinent.settlementGovernance[settlementId];
    return {
      sim,
      settlement: { ...sim.state.livingRealm.settlementStates[settlementId] },
      polity: { ...sim.state.livingRealm.polityPolitics[polityId] },
      institution: { ...governance.institutions.find(item => item.type === institutionType) },
      authority: { ...governance.authority },
      npcGoal: { ...sim.state.livingRealm.npcAgents[npcId].goalStack.find(item => item.id === goalId) }
    };
  };

  const first = runChoice(0);
  const third = runChoice(2);
  const effects = event.choices[0].effects;
  const settlementFields = Object.keys(effects.settlementDelta).filter(key => key !== 'id' && Number(effects.settlementDelta[key]) !== 0);
  assert.ok(settlementFields.some(field => first.settlement[field] !== third.settlement[field]));
  assert.notEqual(first.polity.legitimacy, third.polity.legitimacy);
  assert.notEqual(first.institution.healthPct, third.institution.healthPct);
  assert.notEqual(first.authority.compliancePct, third.authority.compliancePct);
  assert.notEqual(first.npcGoal.weight, third.npcGoal.weight);
});

test('story-arc follow-ups use persisted observed outcomes after save/load, not only choice labels', () => {
  const chain = AUTHORED_STORY_ARCS[0];
  const firstStage = DILEMMA_EVENTS.find(event => event.id === chain.stages[0]);
  const secondStage = DILEMMA_EVENTS.find(event => event.id === chain.stages[1]);
  const sim = new GameSimulation({ seed: 90735 });
  const selectedChoice = firstStage.choices[2];
  sim.state.politics.activeDilemma = firstStage;
  const result = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: firstStage.id,
    choiceId: selectedChoice.id
  });
  assert.equal(result.ok, true);
  const stored = sim.state.politics.authoredEventOutcomes?.[chain.id]?.['1'];
  assert.ok(stored?.observed?.settlement, 'the resolution must persist an observed live settlement record');
  assert.equal(stored.choiceLabel, selectedChoice.label);

  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 90735 });
  restored.importSnapshot(snapshot);
  const contextual = resolveDynamicDilemmaEvent(secondStage, restored.state);
  const measuredOutcome = formatCapturedAuthoredEventOutcome(stored);
  assert.ok(contextual.summary.includes('Recorded world outcome'));
  assert.ok(contextual.summary.includes(measuredOutcome));
  assert.ok(contextual.summary.includes(stored.observed.settlement.name));

  // A schema-v4 save from before this optional ledger existed must still hydrate and migrate to v5.
  const legacySnapshot = JSON.parse(sim.exportSnapshot());
  legacySnapshot.meta.schemaVersion = 4;
  delete legacySnapshot.politics.authoredEventOutcomes;
  const legacyRestored = new GameSimulation({ seed: 90735 });
  legacyRestored.importSnapshot(legacySnapshot);
  assert.equal(legacyRestored.state.politics.activeDilemma, null);
  assert.equal(legacyRestored.state.meta.schemaVersion, 5);
});

test('authored consequence resolution is deterministic and duplicate application is rejected', () => {
  const event = AUTHORED_EVENT_EXPANSION.find(candidate => !candidate.chainId);
  const choice = event.choices[1];
  const resolveOnce = () => {
    const sim = new GameSimulation({ seed: 90736 });
    sim.state.politics.activeDilemma = event;
    const result = sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: event.id, choiceId: choice.id });
    assert.equal(result.ok, true);
    return sim;
  };
  const first = resolveOnce();
  const replay = resolveOnce();
  assert.deepEqual(first.state.politics.authoredEventOutcomes, replay.state.politics.authoredEventOutcomes);
  assert.deepEqual(first.state.livingRealm.settlementStates, replay.state.livingRealm.settlementStates);
  assert.deepEqual(first.state.livingRealm.polityPolitics, replay.state.livingRealm.polityPolitics);

  const before = JSON.stringify({
    settlementStates: first.state.livingRealm.settlementStates,
    polityPolitics: first.state.livingRealm.polityPolitics,
    authoredEventOutcomes: first.state.politics.authoredEventOutcomes
  });
  first.state.politics.activeDilemma = event;
  first.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: event.id, choiceId: choice.id });
  const after = JSON.stringify({
    settlementStates: first.state.livingRealm.settlementStates,
    polityPolitics: first.state.livingRealm.polityPolitics,
    authoredEventOutcomes: first.state.politics.authoredEventOutcomes
  });
  assert.equal(after, before, 'a previously resolved authored event must not apply its mechanical effects twice');
  assert.equal(first.state.politics.resolvedEventIds.filter(id => id === event.id).length, 1);
});


test('Volume XXIX character and Elenora arcs have three branch-specific stages', () => {
  const arcIds = [
    'tavian_rusk_counter_siege',
    'arven_talm_hearth_voice',
    'kerran_vale_custody_record',
    'elenora_valemont_maternal_power'
  ];
  for (const id of arcIds) {
    const chain = AUTHORED_STORY_ARCS.find(item => item.id === id);
    assert.ok(chain, 'missing authored story arc ' + id);
    const stages = chain.stages.map(eventId => DILEMMA_EVENTS.find(event => event.id === eventId));
    assert.equal(stages.length, 3);
    assert.deepEqual(stages.map(event => event.stage), [1, 2, 3]);
    assert.ok(stages.every(event => event.minDay >= 29));
    assert.ok(stages.every(event => event.choices.length === 3));
    assert.equal(stages[0].choices[0].effects.npcDelta.id, stages[0].choices[1].effects.npcDelta.id);
  }
});

test('Toğrul witness-consequence arc is branch-dependent and preserves his fixed loyalty', () => {
  const arc = AUTHORED_STORY_ARCS.find(item => item.id === 'togrul_witness_consequence');
  assert.ok(arc, 'Toğrul must have a second authored story arc about the consequences of intimidation');
  assert.equal(arc.stages.length, 3);
  const stages = arc.stages.map(id => DILEMMA_EVENTS.find(event => event.id === id));
  assert.ok(stages.every(Boolean));
  assert.deepEqual(stages.map(event => event.stage), [1, 2, 3]);
  assert.deepEqual(stages.map(event => event.minDay), [217, 219, 221]);
  assert.ok(stages.every(event => event.choices.every(choice => choice.effects.npcDelta.id === 'togrul_garamov')));
  assert.ok(stages[1].requiresFlag.every(flag => flag.startsWith('flag_authored_togrul_witness_consequence_s1_')));
  assert.ok(stages[2].requiresFlag.every(flag => flag.startsWith('flag_authored_togrul_witness_consequence_s2_')));

  const sim = new GameSimulation({ seed: 20261220 });
  const selected = stages[0].choices[2];
  sim.state.politics.activeDilemma = stages[0];
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== stages[0].id);
  const result = sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: stages[0].id, choiceId: selected.id });
  assert.equal(result.ok, true);
  assert.equal(sim.state.politics.storyFlags[selected.setsFlag], true);
  assert.equal(getDirectedRelationship(sim.state, 'togrul_garamov', 'eldar_garamov').loyalty, 100);
  assert.equal(sim.state.npcMemories.togrul_garamov.loyalty, 100);
  const followUp = resolveDynamicDilemmaEvent(stages[1], sim.state);
  assert.ok(followUp.summary.includes(selected.label));
});


test('the five Volume XXXIX wider-universe story chains are live and retain their institutional boundaries', () => {
  const expected = {
    garamov_seven_at_the_threshold: ['serella_garamov','aliya_jamiyeva','cedric_ravenshield'],
    northern_compact_courtesy: ['rovan_iii','torvan_keld','lucien_veyne'],
    central_order_without_annexation: ['roderic_vael','harlan_wycliffe','lucien_veyne'],
    valedorn_custody_before_recognition: ['kerran_vale','maerwynn_solmere','isolde_valemont'],
    ash_voice_public_record: ['veyra_sorn','lucien_veyne','odran_voss']
  };
  for (const [id, participants] of Object.entries(expected)) {
    const chain = AUTHORED_STORY_ARCS.find(item => item.id === id);
    assert.ok(chain, 'missing Volume XXXIX chain: ' + id);
    const stages = chain.stages.map(eventId => AUTHORED_EVENT_EXPANSION.find(event => event.id === eventId));
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
    assert.ok(stages.every(event => event.choices.length === 3));
    assert.ok(stages.every(event => event.minDay >= 180));
    assert.deepEqual(stages.map(event => event.choices[0].effects.npcDelta.id), participants);
    assert.ok(stages[1].requiresFlag.length === 3 && stages[2].requiresFlag.length === 3);
  }
  const central = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'central_order_without_annexation').map(event => event.summary).join(' ');
  assert.match(central, /jurisdiction|local knowledge|Compact/i);
  const custody = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'valedorn_custody_before_recognition').map(event => event.summary).join(' ');
  assert.match(custody, /four.of.seven/i);
  const ash = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'ash_voice_public_record').map(event => event.summary).join(' ');
  assert.match(ash, /source|provenance|inference/i);
});

test('the six Peak Six personal-life arcs are live, branch-dependent and authority-bounded', () => {
  const expected = {
    peak_six_ilyan_two_ledger_record: ['ilyan_serat','Silvercross'],
    peak_six_haldor_bounded_delegation: ['haldor_skarn','Sea-Wolf Cove'],
    peak_six_rhela_household_mandate: ['rhela_taryn','Troutmarket'],
    peak_six_berric_contract_return: ['berric_kest','Thornwall Keep'],
    peak_six_tavren_household_credit: ['tavren_sarven','Ordu-Tengir'],
    peak_six_edran_fosterage_and_mandate: ['edran_sarven','Ordu-Tengir']
  };
  for (const [id, [participant, location]] of Object.entries(expected)) {
    const chain = AUTHORED_STORY_ARCS.find(item => item.id === id);
    assert.ok(chain, 'missing Peak Six life arc: ' + id);
    const stages = chain.stages.map(eventId => AUTHORED_EVENT_EXPANSION.find(event => event.id === eventId));
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
    assert.ok(stages.every(event => event.minDay >= 37));
    assert.ok(stages.every(event => event.location === location));
    assert.ok(stages.every(event => event.choices.length === 3));
    assert.ok(stages.every(event => event.choices.every(choice => choice.effects.npcDelta.id === participant)));
    assert.deepEqual(stages[0].requiresFlag, arcId === 'eldar_valedorn_claimants_hearing' ? ['flag_crimson_stage_1'] : null);
    assert.equal(stages[1].requiresFlag.length, 3);
    assert.equal(stages[2].requiresFlag.length, 3);
  }
});


test('Volume XLI regional polity arcs are live, branch-specific and preserve local authority', () => {
  const expected = {
    marcher_mandate_and_riverwatch: ['dragomir_vukovic','sorin_blackwater','gideon_marches'],
    steppe_cistern_and_remount_share: ['tumar_bek','saran_temur','arslan_temur'],
    avarran_passchain_maintenance: ['renna_vale','corin_avarenne','yseld_avarenne'],
    ordel_gauge_and_cargo_receipts: ['jorin_vass','cassander_ordel','talia_ordel'],
    skeld_harbour_readiness: ['freya_skarsdottir','hakon_strom','ysra_hald'],
    thornwald_guest_right_and_charcoal: ['rowena_briar','brennan_oakhart','maelin_thornhart'],
    veyrmark_neutral_credit_and_safeconduct: ['albrecht_silvermint','helena_veyrmark','othmar_veyrmark'],
    lumenhold_sanctuary_and_winter_almonry: ['sister_celeste_morn','arch_prelate_solon','aurelian_ix'],
    garam_winter_watch_and_provisioning: ['torvan_keld','hadran_keld','rovan_iii'],
    ashen_provincial_receipts_and_road_repair: ['zahra_khalid','nadir_varkhan','darius_varkhan']
  };
  for (const [id, participants] of Object.entries(expected)) {
    const chain = AUTHORED_STORY_ARCS.find(item => item.id === id);
    assert.ok(chain, 'missing regional polity arc: ' + id);
    assert.equal(chain.stages.length, 3);
    const stages = chain.stages.map(eventId => AUTHORED_EVENT_EXPANSION.find(event => event.id === eventId));
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
    assert.deepEqual(stages.map(event => event.choices[0].effects.npcDelta.id), participants);
    assert.ok(stages.every(event => event.choices.length === 3));
    assert.ok(stages.every(event => event.minDay >= 249));
    assert.ok(stages.every(event => event.choices.every(choice => {
      const effects = choice.effects;
      return effects.personalConsequence?.participants?.length === 1
        && effects.chronicle
        && effects.authoredOutcome?.settlementId
        && effects.settlementDelta?.id === effects.authoredOutcome.settlementId
        && effects.polityDelta?.id === effects.authoredOutcome.polityId
        && effects.institutionDelta?.settlementId === effects.authoredOutcome.settlementId;
    })), id + ' must use the existing persistent consequence pipeline');
    assert.ok(stages[1].requiresFlag.length === 3 && stages[2].requiresFlag.length === 3);
  }

  const sim = new GameSimulation({ seed: 20261224 });
  const first = AUTHORED_EVENT_EXPANSION.find(event => event.chainId === 'marcher_mandate_and_riverwatch' && event.stage === 1);
  const selected = first.choices[1];
  sim.state.politics.activeDilemma = first;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== first.id);
  const resolved = sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: first.id, choiceId: selected.id });
  assert.equal(resolved.ok, true);
  assert.equal(sim.state.politics.storyFlags[selected.setsFlag], true);
  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 20261224 });
  restored.importSnapshot(snapshot);
  const second = AUTHORED_EVENT_EXPANSION.find(event => event.chainId === 'marcher_mandate_and_riverwatch' && event.stage === 2);
  const contextual = resolveDynamicDilemmaEvent(second, restored.state);
  assert.ok(contextual.summary.includes(selected.label));
  assert.ok(restored.state.politics.authoredEventOutcomes?.marcher_mandate_and_riverwatch?.['1']);
});


test('five additional power figures receive distinct three-stage, branch-gated campaigns without political authority', () => {
  const expected = [
    ['edric_aldricson_the_name_beneath_the_claim','edric_aldricson','dynastic'],
    ['hadran_keld_the_winter_population','hadran_keld','military'],
    ['seraphine_varkhan_the_second_court','seraphine_varkhan','political'],
    ['nadir_varkhan_the_human_column','nadir_varkhan','economic'],
    ['zahra_khalid_the_treaty_that_holds','zahra_khalid','diplomatic']
  ];
  for (const [arcId, characterId, domain] of expected) {
    const arc = AUTHORED_STORY_ARCS.find(item => item.id === arcId);
    assert.ok(arc, 'missing power-figure arc: ' + arcId);
    assert.equal(arc.stages.length, 3);
    const stages = arc.stages.map(id => DILEMMA_EVENTS.find(event => event.id === id));
    assert.ok(stages.every(Boolean));
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
    assert.ok(stages.every(event => event.authoredDomain === domain));
    assert.deepEqual(stages.map(event => event.minDay), [73,89,105]);
    for (const event of stages) {
      assert.equal(event.choices.length, 3);
      for (const choice of event.choices) {
        assert.equal(choice.effects.npcDelta?.id, characterId);
        assert.equal(choice.effects.personalConsequence?.participants?.[0]?.npcId, characterId);
        assert.equal(choice.effects.sovereignElectorDelta, undefined);
        assert.equal(choice.effects.warCampaignAction, undefined);
        assert.equal(choice.effects.domainOperationDelta, undefined);
        assert.equal(choice.effects.independentCompanyDelta, undefined);
      }
    }
    assert.deepEqual(stages[0].requiresFlag, arcId === 'eldar_valedorn_claimants_hearing' ? ['flag_crimson_stage_1'] : null);
    assert.equal(stages[1].requiresFlag.length, 3);
    assert.equal(stages[2].requiresFlag.length, 3);
    const firstFlags = new Set(stages[0].choices.map(choice => choice.setsFlag));
    const secondFlags = new Set(stages[1].choices.map(choice => choice.setsFlag));
    assert.ok(stages[1].requiresFlag.every(flag => firstFlags.has(flag)));
    assert.ok(stages[2].requiresFlag.every(flag => secondFlags.has(flag)));
  }
});


test('Volume XLIV Eldar relationship arcs are branch-gated, directed and canon-bounded', () => {
  const expected = {
    eldar_halvar_gate_parley: ['halvar_garamov','halvar_garamov','halvar_garamov'],
    eldar_bitterglass_custody_record: ['odran_voss','halvar_garamov','odran_voss'],
    eldar_vane_family_account: ['serella_garamov','serella_garamov','serella_garamov'],
    eldar_rovan_winter_obligation: ['rovan_iii','rovan_iii','rovan_iii'],
    eldar_darius_inspection_terms: ['darius_varkhan','darius_varkhan','darius_varkhan'],
    eldar_roderic_two_laws: ['roderic_vael','harlan_wycliffe','roderic_vael'],
    eldar_valedorn_claimants_hearing: ['isolde_valemont','edric_aldricson','maerwynn_solmere'],
    eldar_two_hearths_causeway: ['mirelle_ashcombe','aliya_jamiyeva','mirelle_ashcombe'],
    eldar_darian_dispatch_lesson: ['darian_garamov','darian_garamov','darian_garamov']
  };
  for (const [arcId, participants] of Object.entries(expected)) {
    const arc = AUTHORED_STORY_ARCS.find(item => item.id === arcId);
    assert.ok(arc, 'missing Volume XLIV relationship arc: ' + arcId);
    assert.equal(arc.stages.length, 3);
    const stages = arc.stages.map(id => AUTHORED_EVENT_EXPANSION.find(event => event.id === id));
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
    assert.deepEqual(stages.map(event => event.choices[0].effects.npcDelta.id), participants);
    assert.ok(stages.every(event => event.minDay >= 260));
    assert.ok(stages.every(event => event.choices.length === 3));
    assert.ok(stages.every(event => event.choices.every(choice => {
      const effects = choice.effects;
      return effects.personalConsequence?.participants?.length === 1
        && effects.personalConsequence.participants[0].npcId === effects.npcDelta.id
        && effects.chronicle
        && effects.sovereignElectorDelta === undefined
        && effects.warCampaignAction === undefined
        && effects.domainOperationDelta === undefined
        && effects.independentCompanyDelta === undefined;
    })), arcId + ' must use the existing attributed consequence pipeline');
    assert.deepEqual(stages[0].requiresFlag, arcId === 'eldar_valedorn_claimants_hearing' ? ['flag_crimson_stage_1'] : null);
    assert.equal(stages[1].requiresFlag.length, 3);
    assert.equal(stages[2].requiresFlag.length, 3);
    const firstFlags = new Set(stages[0].choices.map(choice => choice.setsFlag));
    const secondFlags = new Set(stages[1].choices.map(choice => choice.setsFlag));
    assert.ok(stages[1].requiresFlag.every(flag => firstFlags.has(flag)));
    assert.ok(stages[2].requiresFlag.every(flag => secondFlags.has(flag)));
  }
  const custody = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'eldar_bitterglass_custody_record').map(event => event.summary).join(' ');
  assert.match(custody, /unnamed|unknown|unresolved/i);
  assert.doesNotMatch(custody, /Custody Warden [A-Z][a-z]+|Warden reveals|Warden confesses/i);
  const claimant = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'eldar_valedorn_claimants_hearing').map(event => event.summary).join(' ');
  assert.match(claimant, /four of seven|four-of-seven/i);
  const family = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'eldar_vane_family_account').map(event => event.summary).join(' ');
  assert.match(family, /two established lessons|two Vane-led|exactly two/i);
});

test('Volume XLIV is discoverable through existing character journey references', () => {
  const path = 'manuscript/character-development/expanded-journeys/44-the-people-who-knew-him-before-crowns.md';
  const ids = [
    'eldar_garamov','halvar_garamov','serella_garamov','aliya_jamiyeva','darian_garamov',
    'mirelle_ashcombe','rovan_iii','darius_varkhan','roderic_vael','isolde_valemont',
    'edric_aldricson','maerwynn_solmere','odran_voss','harlan_wycliffe','togrul_garamov'
  ];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, 'missing existing journey for ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(path));
    assert.ok(journey.supplementalStoryCycleDocuments.includes(path));
  }
});

test('Valedorn claimant hearing cannot surface before the Crimson-Sealed Letter is resolved', () => {
  const arc = AUTHORED_STORY_ARCS.find(item => item.id === 'eldar_valedorn_claimants_hearing');
  assert.ok(arc);
  const first = AUTHORED_EVENT_EXPANSION.find(event => event.id === arc.stages[0]);
  const courier = DILEMMA_EVENTS.find(event => event.id === 'evt_chain_crimson_1_courier');
  assert.ok(courier);
  assert.deepEqual(first.requiresFlag, ['flag_crimson_stage_1']);
  assert.ok(courier.choices.every(choice =>
    choice.effects?.setsFlag === 'flag_crimson_stage_1'
    || choice.setsFlag === 'flag_crimson_stage_1'
  ), 'Each courier decision must resolve the existing confirmation prerequisite.');
});

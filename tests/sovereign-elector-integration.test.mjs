import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { AUTHORED_EVENT_EXPANSION, AUTHORED_STORY_ARCS } from '../game/authored-event-expansion.js';
import { SOVEREIGN_ELECTOR_TRACKS, applySovereignElectorDelta, getSovereignElectorLedger } from '../game/sovereign-elector-ledger.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';
import { renderRoyalCourtDashboardHTML } from '../game/ui/court-dashboard.js';
import { getExpandedCharacterJourney } from '../game/character-journey-weave.js';
import { formatChoiceEffectsPreview } from '../game/events-deck.js';

const EXPECTED_ARCS = [
  ['rovan_northern_watch_and_levy','rovan_iii','sovereigns'],
  ['darius_provincial_capacity_and_decree','darius_varkhan','sovereigns'],
  ['arslan_cistern_access_and_clan_share','arslan_temur','sovereigns'],
  ['yseld_pass_council_and_maintenance','yseld_avarenne','sovereigns'],
  ['talia_river_allocation_and_cargo_receipt','talia_ordel','sovereigns'],
  ['ysra_maritime_articles_and_pilot_evidence','ysra_hald','sovereigns'],
  ['maelin_guest_right_and_wayhouse_duty','maelin_thornhart','sovereigns'],
  ['isolde_incumbent_government_and_public_record','isolde_valemont','sovereigns'],
  ['aurelian_sanctuary_and_recognition_separation','aurelian_ix','electors'],
  ['cedric_ashbourne_western_mandate_and_shields','cedric_ashbourne','electors'],
  ['valric_thornwall_northern_village_and_patrol_mandate','valric_thornwall','electors'],
  ['elsbeth_goldmere_grain_access_and_convoy_account','elsbeth_goldmere','electors'],
  ['othmar_veyrmark_enforceable_neutrality','othmar_veyrmark','electors'],
  ['oswin_ironholt_fuel_labour_and_foundry_delivery','oswin_ironholt','electors'],
  ['lysa_quill_city_mandate_and_charter_enforcement','lysa_quill','electors']
];

test('all fifteen sovereign and Elector arcs have three staged choices attributed to the correct office', () => {
  assert.equal(EXPECTED_ARCS.length, 15);
  for (const [arcId, characterId, stream] of EXPECTED_ARCS) {
    const stages = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === arcId).sort((a,b) => a.stage - b.stage);
    assert.equal(stages.length, 3, arcId);
    assert.deepEqual(stages.map(event => event.stage), [1,2,3]);
    const track = SOVEREIGN_ELECTOR_TRACKS.find(item => item.id === characterId);
    assert.ok(track, 'missing ledger track for ' + characterId);
    for (let stageIndex=0; stageIndex<stages.length; stageIndex++) {
      const event = stages[stageIndex];
      assert.equal(event.choices.length, 3);
      for (const choice of event.choices) {
        const delta = choice.effects.sovereignElectorDelta;
        assert.equal(delta?.stream, stream, event.id);
        assert.equal(delta?.characterId, characterId, event.id);
        assert.deepEqual(Object.keys(delta?.counters || {}), [track.counters[stageIndex][0]], event.id);
        assert.equal(delta.counters[track.counters[stageIndex][0]], 1);
        assert.ok(choice.effects.personalConsequence, event.id + ' retains the witnessed personal-consequence path');
        const preview = formatChoiceEffectsPreview(choice);
        assert.match(preview, /Sovereign-office record|Elector-office record/, event.id + ' must disclose its attributed record in the choice preview');
        assert.match(preview, /no vote or authority is changed/i, event.id + ' must distinguish the record from an automatic political outcome');
        assert.equal(choice.effects.personalConsequence.participants[0].npcId, characterId);
      }
    }
  }
  assert.equal(AUTHORED_STORY_ARCS.filter(arc => EXPECTED_ARCS.some(([id]) => id === arc.id)).length, 15);
});

test('player choices persist attributed sovereign and Elector records without changing votes or force totals', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  sim.state.meta.paused = true;
  const votesBefore = (sim.state.politics.electors || []).map(item => ({ id:item.id, leaning:item.leaning, support:item.eldarSupport }));
  const forcesBefore = JSON.stringify(sim.state.logistics?.domainForces || {});
  for (const [arcId, characterId, stream] of EXPECTED_ARCS) {
    const event = AUTHORED_EVENT_EXPANSION.find(item => item.chainId === arcId && item.stage === 1);
    assert.ok(event, 'missing stage one: ' + arcId);
    sim.state.politics.activeDilemma = event;
    sim.state.politics.resolvedEventIds = (sim.state.politics.resolvedEventIds || []).filter(id => id !== event.id);
    const result = sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:event.choices[0].id });
    assert.equal(result.ok, true, 'choice should resolve: ' + arcId);
    const ledger = getSovereignElectorLedger(sim.state);
    const track = SOVEREIGN_ELECTOR_TRACKS.find(item => item.id === characterId);
    assert.equal(ledger.streams[stream][track.counters[0][0]], 1, arcId);
    const record = ledger.history.find(item => item.eventId === event.id);
    assert.ok(record, 'missing attributed record for ' + arcId);
    assert.equal(record.characterId, characterId);
    assert.equal(record.stream, stream);
    assert.ok(record.title && record.choiceLabel && record.summary);
  }
  assert.deepEqual((sim.state.politics.electors || []).map(item => ({ id:item.id, leaning:item.leaning, support:item.eldarSupport })), votesBefore);
  assert.equal(JSON.stringify(sim.state.logistics?.domainForces || {}), forcesBefore);
  const restored = expandSnapshotObject(JSON.parse(JSON.stringify(compactSnapshotObject(sim.state))));
  assert.deepEqual(getSovereignElectorLedger(restored), getSovereignElectorLedger(sim.state));
  assert.equal(getSovereignElectorLedger(sim.state).history.length, 15);
});

test('the campaign dashboard exposes sovereign and Elector decision records and dossier links', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  sim.state.meta.paused = true;
  const event = AUTHORED_EVENT_EXPANSION.find(item => item.chainId === 'othmar_veyrmark_enforceable_neutrality' && item.stage === 1);
  sim.state.politics.activeDilemma = event;
  sim.state.politics.resolvedEventIds = (sim.state.politics.resolvedEventIds || []).filter(id => id !== event.id);
  assert.equal(sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:event.choices[0].id }).ok, true);
  const html = renderRoyalCourtDashboardHTML(sim, { courtTab:'realm_intel' });
  assert.match(html, /sovereign-elector-decisions/);
  assert.match(html, /Empire &amp; Crown Rulers/);
  assert.match(html, /The Seven Electors/);
  assert.match(html, /Grand Duke Othmar/);
  assert.match(html, /Othmar/);
  assert.match(html, /enforceable neutrality/i);
  assert.match(html, /Rovan III/);
  assert.match(html, /Magister Lysa Quill/);
});


test('all fifteen political identities route Volume XL through their character dossier journey', () => {
  const document = 'manuscript/character-development/expanded-journeys/40-the-sovereign-debts-and-seven-electoral-vows.md';
  for (const [arcId, characterId] of EXPECTED_ARCS) {
    const journey = getExpandedCharacterJourney(characterId);
    assert.ok(journey, 'missing journey for ' + characterId);
    assert.ok(journey.supplementalHistoryDocuments.includes(document), 'missing supplemental-history route for ' + characterId);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(document), 'missing story-cycle route for ' + characterId);
  }
});


test('the bounded decision ledger retains unique IDs after its 80-record history window', () => {
  const state = { politics:{} };
  const track = SOVEREIGN_ELECTOR_TRACKS.find(item => item.id === 'rovan_iii');
  const counter = track.counters[0][0];
  for (let index=0; index<85; index++) {
    const result = applySovereignElectorDelta(state, {
      stream:'sovereigns',
      characterId:'rovan_iii',
      counters:{[counter]:1},
      summary:'A distinct player decision is attributed.'
    }, {
      day:index+1,
      eventId:'ledger-retention-' + index,
      title:'Ledger retention test',
      choiceLabel:'Record a bounded decision',
      location:'Rimegard'
    });
    assert.equal(result.applied, true);
  }
  const ledger = getSovereignElectorLedger(state);
  assert.equal(ledger.history.length, 80);
  assert.equal(ledger.sequence, 85);
  assert.equal(new Set(ledger.history.map(item => item.id)).size, 80);
  assert.equal(ledger.streams.sovereigns[counter], 85);
});


test('Volume XLII routes all seventeen underwritten power figures through existing dossiers as author-only history', () => {
  const document = 'manuscript/character-development/expanded-journeys/42-the-people-beneath-the-seal.md';
  const ids = [
    'arslan_temur','yseld_avarenne','talia_ordel','ysra_hald','maelin_thornhart',
    'aurelian_ix','cedric_ashbourne','valric_thornwall','elsbeth_goldmere',
    'othmar_veyrmark','oswin_ironholt','lysa_quill','edric_aldricson',
    'hadran_keld','seraphine_varkhan','nadir_varkhan','zahra_khalid'
  ];
  for (const id of ids) {
    const journey = getExpandedCharacterJourney(id);
    assert.ok(journey, 'missing existing journey for ' + id);
    assert.ok(journey.supplementalHistoryDocuments.includes(document), 'missing Volume XLII history route for ' + id);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(document), 'missing Volume XLII story route for ' + id);
    assert.match(journey.runtimeGuidance, /Volume XLII is author-only/);
    assert.equal(journey.biographicalManuscriptDocument, null, 'supplementary cycle must not masquerade as a completed biography: ' + id);
  }
});

test('the five additional power-figure branches persist without changing Elector votes or force totals', () => {
  const arcs = [
    ['edric_aldricson_the_name_beneath_the_claim','edric_aldricson'],
    ['hadran_keld_the_winter_population','hadran_keld'],
    ['seraphine_varkhan_the_second_court','seraphine_varkhan'],
    ['nadir_varkhan_the_human_column','nadir_varkhan'],
    ['zahra_khalid_the_treaty_that_holds','zahra_khalid']
  ];
  for (const [arcId, characterId] of arcs) {
    const sim = new GameSimulation({ seed: 20261224 });
    sim.state.meta.paused = true;
    const votesBefore = (sim.state.politics.electors || []).map(item => ({ id:item.id, leaning:item.leaning, eldarSupport:item.eldarSupport }));
    const forcesBefore = JSON.stringify(sim.state.logistics?.domainForces || {});
    const first = AUTHORED_EVENT_EXPANSION.find(event => event.chainId === arcId && event.stage === 1);
    assert.ok(first, 'missing first stage: ' + arcId);
    sim.state.politics.activeDilemma = first;
    sim.state.politics.resolvedEventIds = (sim.state.politics.resolvedEventIds || []).filter(id => id !== first.id);
    const selected = first.choices[1];
    const result = sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:first.id, choiceId:selected.id });
    assert.equal(result.ok, true, arcId);
    assert.equal(sim.state.politics.storyFlags[selected.setsFlag], true, arcId + ' selected branch flag');
    assert.deepEqual((sim.state.politics.electors || []).map(item => ({ id:item.id, leaning:item.leaning, eldarSupport:item.eldarSupport })), votesBefore, arcId + ' must not change votes');
    assert.equal(JSON.stringify(sim.state.logistics?.domainForces || {}), forcesBefore, arcId + ' must not create or alter forces');
    const restored = expandSnapshotObject(JSON.parse(JSON.stringify(compactSnapshotObject(sim.state))));
    assert.equal(restored.politics.storyFlags[selected.setsFlag], true, arcId + ' branch flag survives save/load');
    assert.deepEqual(restored.npcMemories?.[characterId], sim.state.npcMemories?.[characterId], arcId + ' participant memory survives save/load');
  }
});


test('Volume XLIII routes Rovan and Darius as author-only supplementary histories', () => {
  const document = 'manuscript/character-development/expanded-journeys/43-the-crown-and-the-measure.md';
  for (const characterId of ['rovan_iii','darius_varkhan']) {
    const journey = getExpandedCharacterJourney(characterId);
    assert.ok(journey, 'missing existing journey for ' + characterId);
    assert.ok(journey.supplementalHistoryDocuments.includes(document), 'missing Volume XLIII history route for ' + characterId);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(document), 'missing Volume XLIII story-cycle route for ' + characterId);
    assert.match(journey.runtimeGuidance, /Volume XLIII is author-only/);
    assert.equal(journey.biographicalManuscriptDocument, null, 'supplementary cycle must not masquerade as a completed biography');
  }
});

test('Rovan and Darius material crises deepen their existing stages without adding arcs or outcomes', () => {
  const rovan = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'rovan_northern_watch_and_levy').sort((a,b) => a.stage - b.stage);
  const darius = AUTHORED_EVENT_EXPANSION.filter(event => event.chainId === 'darius_provincial_capacity_and_decree').sort((a,b) => a.stage - b.stage);
  assert.equal(rovan.length, 3);
  assert.equal(darius.length, 3);
  assert.deepEqual(rovan.map(event => event.stage), [1,2,3]);
  assert.deepEqual(darius.map(event => event.stage), [1,2,3]);

  assert.match(rovan[0].summary, /ferry keeper restricts loaded crossings/i);
  assert.match(rovan[0].summary, /sabotage is not established/i);
  assert.match(rovan[1].summary, /one matched ox team and fitted yoke/i);
  assert.match(rovan[1].summary, /not proven fraud/i);
  assert.match(rovan[2].summary, /net usable quantity uncertain/i);
  assert.match(rovan[2].summary, /three local readings differ/i);
  assert.match(darius[0].summary, /bell cracked on the first test stroke/i);
  assert.match(darius[1].summary, /seasonal shepherds and labourers/i);
  assert.match(darius[1].summary, /does not distinguish them/i);
  assert.match(darius[2].summary, /lime mortar is still curing/i);
  assert.match(darius[2].summary, /receives no northern complaint/i);

  for (const event of [...rovan, ...darius]) {
    assert.equal(event.choices.length, 3, event.id);
    assert.ok(event.choices.every(choice => choice.effects.sovereignElectorDelta), event.id + ' retains the existing attributed choice ledger');
    assert.ok(event.choices.every(choice => choice.effects.personalConsequence), event.id + ' retains the witnessed consequence path');
  }
  assert.equal(AUTHORED_STORY_ARCS.filter(arc => ['rovan_northern_watch_and_levy','darius_provincial_capacity_and_decree'].includes(arc.id)).length, 2);
});

test('the shared weight remains two evidence-limited sovereign records with no automatic vote, force or jurisdiction change', () => {
  const rovan = AUTHORED_EVENT_EXPANSION.find(event => event.chainId === 'rovan_northern_watch_and_levy' && event.stage === 3);
  const darius = AUTHORED_EVENT_EXPANSION.find(event => event.chainId === 'darius_provincial_capacity_and_decree' && event.stage === 3);
  assert.ok(rovan && darius);
  assert.match(rovan.summary, /foreign-looking impression into proof/i);
  assert.match(darius.summary, /no northern complaint/i);
  assert.match(rovan.summary, /neither the mark nor the readings establish fraud/i);
  assert.match(darius.summary, /do not establish its present calibration or authority/i);

  for (const [event, characterId, counterIndex] of [[rovan,'rovan_iii',2],[darius,'darius_varkhan',2]]) {
    const sim = new GameSimulation({ seed: 20261224 });
    sim.state.meta.paused = true;
    const votesBefore = (sim.state.politics.electors || []).map(item => ({ id:item.id, leaning:item.leaning, support:item.eldarSupport }));
    const forcesBefore = JSON.stringify(sim.state.logistics?.domainForces || {});
    sim.state.politics.activeDilemma = event;
    sim.state.politics.resolvedEventIds = (sim.state.politics.resolvedEventIds || []).filter(id => id !== event.id);
    for (const flag of event.requiresFlag || []) sim.state.politics.storyFlags[flag] = true;
    const choice = event.choices[0];
    const result = sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:choice.id });
    assert.equal(result.ok, true, event.id);
    const track = SOVEREIGN_ELECTOR_TRACKS.find(item => item.id === characterId);
    const ledger = getSovereignElectorLedger(sim.state);
    assert.equal(ledger.streams.sovereigns[track.counters[counterIndex][0]], 1, event.id);
    assert.deepEqual((sim.state.politics.electors || []).map(item => ({ id:item.id, leaning:item.leaning, support:item.eldarSupport })), votesBefore);
    assert.equal(JSON.stringify(sim.state.logistics?.domainForces || {}), forcesBefore);
    const restored = expandSnapshotObject(JSON.parse(JSON.stringify(compactSnapshotObject(sim.state))));
    assert.deepEqual(getSovereignElectorLedger(restored), ledger, event.id + ' ledger survives save/load');
    assert.deepEqual(restored.npcMemories?.[characterId], sim.state.npcMemories?.[characterId], event.id + ' participant memory survives save/load');
  }
});


test('Volume XLIV routes all seventeen living figures and Aldric III through the existing dossier registry', () => {
  const document = 'manuscript/character-development/expanded-journeys/44-the-prices-without-a-master.md';
  const ids = [
    'arslan_temur','yseld_avarenne','talia_ordel','ysra_hald','maelin_thornhart',
    'aurelian_ix','cedric_ashbourne','valric_thornwall','elsbeth_goldmere',
    'othmar_veyrmark','oswin_ironholt','lysa_quill','edric_aldricson',
    'hadran_keld','seraphine_varkhan','nadir_varkhan','zahra_khalid','aldric_iii'
  ];
  for (const characterId of ids) {
    const journey = getExpandedCharacterJourney(characterId);
    assert.ok(journey, 'missing existing dossier journey: ' + characterId);
    assert.ok(journey.supplementalHistoryDocuments.includes(document), 'missing authorial history route: ' + characterId);
    assert.ok(journey.supplementalStoryCycleDocuments.includes(document), 'missing story-cycle route: ' + characterId);
    assert.match(journey.runtimeGuidance, /Volume XLIV/);
  }
  assert.equal(getExpandedCharacterJourney('aldric_iii').biographicalManuscriptDocument, null,
    'the historical supplement must not impersonate a completed full-length biography');
});

test('Volume XLIV registers seventeen three-stage arcs with branch gates and record-only consequences', () => {
  const sovereign = [
    ['arslan_winter_salt_and_herd_reserve','arslan_temur','sovereigns'],
    ['yseld_boundary_stones_and_survey','yseld_avarenne','sovereigns'],
    ['talia_gate_mechanics_and_river_service','talia_ordel','sovereigns'],
    ['ysra_headland_beacon_and_oil','ysra_hald','sovereigns'],
    ['maelin_fallen_oak_and_woodland_rights','maelin_thornhart','sovereigns'],
    ['aurelian_bell_foundry_and_sanctuary','aurelian_ix','electors'],
    ['cedric_wardship_and_estate_keys','cedric_ashbourne','electors'],
    ['valric_pannage_and_woodland_mast','valric_thornwall','electors'],
    ['elsbeth_coin_weight_and_local_acceptance','elsbeth_goldmere','electors'],
    ['othmar_wool_measure_and_contract','othmar_veyrmark','electors'],
    ['oswin_apprentice_pattern_and_casting','oswin_ironholt','electors'],
    ['lysa_court_calendar_and_deadline','lysa_quill','electors']
  ];
  const personal = [
    ['edric_stable_gift_and_patronage','edric_aldricson'],
    ['hadran_signal_standard_and_field_command','hadran_keld'],
    ['seraphine_ceremonial_textile_and_court_status','seraphine_varkhan'],
    ['nadir_labour_dues_and_household_cost','nadir_varkhan'],
    ['zahra_caravan_risk_and_public_exposure','zahra_khalid']
  ];
  const forbiddenWorldEffects = [
    'treasurySM','grainStoresT','pendingGrainImportsT','routeDelta','militaryDelta',
    'settlementDelta','polityDelta','institutionDelta','independentCompanyDelta',
    'domainOperationDelta','warCampaignAction'
  ];

  for (const [arcId,characterId,stream] of sovereign) {
    const arc = AUTHORED_STORY_ARCS.find(item => item.id === arcId);
    assert.ok(arc, 'missing Volume XLIV sovereign/Elector arc: ' + arcId);
    assert.equal(arc.stages.length, 3, arcId);
    const events = arc.stages.map(id => AUTHORED_EVENT_EXPANSION.find(item => item.id === id));
    assert.deepEqual(events.map(event => event.stage), [1,2,3], arcId);
    assert.deepEqual(events.map(event => event.minDay), [77,93,109], arcId);
    assert.equal(events[0].requiresFlag, null, arcId);
    assert.equal(events[1].requiresFlag.length, 3, arcId);
    assert.equal(events[2].requiresFlag.length, 3, arcId);
    const track = SOVEREIGN_ELECTOR_TRACKS.find(item => item.id === characterId && item.stream === stream);
    assert.ok(track, 'missing existing attributed track: ' + characterId);
    for (const event of events) {
      for (const choice of event.choices) {
        assert.equal(choice.effects.sovereignElectorDelta?.stream, stream, event.id);
        assert.equal(choice.effects.sovereignElectorDelta?.characterId, characterId, event.id);
        const key = track.counters[3 + event.stage - 1][0];
        assert.deepEqual(choice.effects.sovereignElectorDelta?.counters, {[key]:1}, event.id);
        assert.ok(choice.effects.personalConsequence, event.id);
        assert.ok(choice.effects.chronicle, event.id);
        for (const effect of forbiddenWorldEffects) {
          assert.equal(Object.hasOwn(choice.effects, effect), false, event.id + ' cannot apply ' + effect);
        }
      }
    }
  }

  for (const [arcId,characterId] of personal) {
    const arc = AUTHORED_STORY_ARCS.find(item => item.id === arcId);
    assert.ok(arc, 'missing Volume XLIV senior-figure arc: ' + arcId);
    assert.equal(arc.stages.length, 3, arcId);
    for (const id of arc.stages) {
      const event = AUTHORED_EVENT_EXPANSION.find(item => item.id === id);
      assert.ok(event, id);
      assert.ok(event.minDay >= 77, id);
      assert.equal(event.choices.length, 3, id);
      for (const choice of event.choices) {
        assert.equal(choice.effects.npcDelta?.id, characterId, id);
        assert.equal(choice.effects.sovereignElectorDelta, undefined, id + ' must not acquire an Electoral or sovereign office');
        assert.ok(choice.effects.personalConsequence, id);
        assert.ok(choice.effects.chronicle, id);
        for (const effect of forbiddenWorldEffects) {
          assert.equal(Object.hasOwn(choice.effects, effect), false, id + ' cannot apply ' + effect);
        }
      }
    }
  }
});

test('Volume XLIV first-stage choices persist through the live command path without casting votes or creating resources', () => {
  const arcs = [
    ['arslan_winter_salt_and_herd_reserve','arslan_temur'],
    ['yseld_boundary_stones_and_survey','yseld_avarenne'],
    ['talia_gate_mechanics_and_river_service','talia_ordel'],
    ['ysra_headland_beacon_and_oil','ysra_hald'],
    ['maelin_fallen_oak_and_woodland_rights','maelin_thornhart'],
    ['aurelian_bell_foundry_and_sanctuary','aurelian_ix'],
    ['cedric_wardship_and_estate_keys','cedric_ashbourne'],
    ['valric_pannage_and_woodland_mast','valric_thornwall'],
    ['elsbeth_coin_weight_and_local_acceptance','elsbeth_goldmere'],
    ['othmar_wool_measure_and_contract','othmar_veyrmark'],
    ['oswin_apprentice_pattern_and_casting','oswin_ironholt'],
    ['lysa_court_calendar_and_deadline','lysa_quill'],
    ['edric_stable_gift_and_patronage','edric_aldricson'],
    ['hadran_signal_standard_and_field_command','hadran_keld'],
    ['seraphine_ceremonial_textile_and_court_status','seraphine_varkhan'],
    ['nadir_labour_dues_and_household_cost','nadir_varkhan'],
    ['zahra_caravan_risk_and_public_exposure','zahra_khalid']
  ];
  for (const [arcId,characterId] of arcs) {
    const sim = new GameSimulation({ seed:20261224 });
    sim.state.meta.paused = true;
    const votesBefore = (sim.state.politics.electors || []).map(item => ({
      id:item.id, leaning:item.leaning, eldarSupport:item.eldarSupport
    }));
    const forcesBefore = JSON.stringify(sim.state.logistics?.domainForces || {});
    const treasuryBefore = sim.state.economy?.treasurySM;
    const event = AUTHORED_EVENT_EXPANSION.find(item => item.chainId === arcId && item.stage === 1);
    assert.ok(event, 'missing first-stage event: ' + arcId);
    sim.state.politics.activeDilemma = event;
    sim.state.politics.resolvedEventIds = (sim.state.politics.resolvedEventIds || []).filter(id => id !== event.id);
    const choice = event.choices[0];
    const result = sim.enqueueCommand({ type:'RESOLVE_DILEMMA', eventId:event.id, choiceId:choice.id });
    assert.equal(result.ok, true, arcId);
    assert.equal(sim.state.politics.storyFlags[choice.setsFlag], true, arcId + ' branch is recorded');
    assert.deepEqual((sim.state.politics.electors || []).map(item => ({
      id:item.id, leaning:item.leaning, eldarSupport:item.eldarSupport
    })), votesBefore, arcId + ' cannot cast or alter an Elector vote');
    assert.equal(JSON.stringify(sim.state.logistics?.domainForces || {}), forcesBefore, arcId + ' cannot alter force totals');
    assert.equal(sim.state.economy?.treasurySM, treasuryBefore, arcId + ' cannot silently alter the treasury');
    const restored = expandSnapshotObject(JSON.parse(JSON.stringify(compactSnapshotObject(sim.state))));
    assert.equal(restored.politics.storyFlags[choice.setsFlag], true, arcId + ' selected branch survives save/load');
    assert.deepEqual(restored.npcMemories?.[characterId], sim.state.npcMemories?.[characterId], arcId + ' participant memory survives save/load');
  }
});

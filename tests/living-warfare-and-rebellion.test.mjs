import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { declarePolityWar } from '../game/territorial-engine.js';
import { tickPartiesHourly, tickDailyFactionAI } from '../game/ai-director.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';

test('Phase 2: rebel_band actively raids target holding and routes to next vulnerable seat', () => {
  const sim = new GameSimulation();
  const s = sim.state;
  const startNode = sim.graph.getNode('blackfen');
  assert.ok(startNode);
  const beforeUnrest = s.livingRealm.settlementStates.blackfen.unrest;

  s.parties.push({
    id: 'rebel_test_valedorn',
    name: 'Valedorn Tax Insurgents',
    archetype: 'rebel_band',
    polityId: 'hollow_crown',
    originPolityId: 'valedorn',
    color: '#cf4e4e',
    strength: 220,
    speedKmDay: 24,
    x: startNode.x,
    y: startNode.y,
    currentNodeId: 'blackfen',
    locationId: 'blackfen',
    targetNodeId: 'blackfen',
    route: ['blackfen'],
    routeIndex: 0,
    edgeProgressKm: 0,
    inSupply: true
  });

  tickPartiesHourly(s.parties, sim.graph, false, s);
  const afterUnrest = s.livingRealm.settlementStates.blackfen.unrest;
  const rebel = s.parties.find(p => p.id === 'rebel_test_valedorn');

  assert.ok(afterUnrest > beforeUnrest, 'Expected rebel band to raise unrest when raiding holding');
  assert.ok(rebel.route.length > 1, 'Expected rebel band to plot route to next vulnerable holding');
  assert.notEqual(rebel.targetNodeId, 'blackfen');
});

test('Phase 2: AI-vs-AI wars dispatch bounded columns and conclude peace upon war exhaustion', () => {
  const sim = new GameSimulation();
  const s = sim.state;
  const warRes = declarePolityWar(s, sim.graph, 'garam', 'valedorn', 'border_claim');
  assert.equal(warRes.ok, true);

  // Jump to Day 10 so AI-vs-AI column dispatch triggers
  s.meta.totalDaysElapsed = 9; // currentDay = 10
  tickDailyFactionAI(s, sim.graph, sim.rng);
  const aiCol = s.parties.find(p => p.id.startsWith('ai_war_'));
  assert.ok(aiCol, 'Expected bounded AI-vs-AI field column to be dispatched');

  // Jump past Day 46 with elevated war exhaustion -> AI-vs-AI peace resolves cleanly
  s.meta.totalDaysElapsed = 50;
  s.livingRealm.polityPolitics.valedorn.warExhaustion = 72;
  tickDailyFactionAI(s, sim.graph, sim.rng);
  const stillActive = s.livingRealm.activeWars.find(w => w.id === warRes.war.id && w.status === 'active');
  assert.equal(stillActive, undefined, 'Expected exhausted AI-vs-AI war to ratify peace');
});

test('Phase 2: buildCognitivePromptPacket reads authoritative livingRealm wars/cessions with zero shadow duplicates', () => {
  const sim = new GameSimulation();
  const s = sim.state;
  const warRes = sim.declareWar('valedorn', 'border_claim', ['blackfen']);
  assert.equal(warRes.ok, true);

  // Inject legacy shadow duplicate to verify deduplication against livingRealm
  s.wars = [{ id: warRes.war.id, name: warRes.war.name, attackerPolityId: 'garamov_domain', defenderPolityId: 'valedorn', status: 'active' }];
  s.territorialControl = {
    territorialTransfers: [{ settlementId: 'blackfen', type: 'peace_cession', fromPolityId: 'valedorn', toPolityId: 'garamov_domain', day: 1 }]
  };

  const packet = buildCognitivePromptPacket({
    character: { id: 'aliya_jamiyeva', polityId: 'garamov_domain' },
    simState: s,
    graph: sim.graph,
    playerPrompt: 'Report on the war.'
  });
  const warMatches = (packet.worldContext?.activeWarsSummary || []).filter(w => w.id === warRes.war.id);
  assert.equal(warMatches.length, 1, 'Expected exactly one authoritative war record in NPC reasoning packet');
  assert.equal(
    (packet.worldContext?.territorialTransfersSummary || []).some(tr => tr.settlementId === 'blackfen' && tr.type === 'peace_cession'),
    false,
    'Legacy shadow territorialControl transfers must not leak when livingRealm is active'
  );
});

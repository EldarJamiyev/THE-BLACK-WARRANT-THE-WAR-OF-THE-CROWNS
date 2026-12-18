import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GameSimulation } from '../game/engine-core.js';
import { establishMilitaryOccupation } from '../game/territorial-engine.js';
import { buildCognitivePromptPacket } from '../game/gemini-bridge.js';
import { TerrainChunkBaker } from '../game/terrain-baker.js';
import { generateWorldScaleManifest, getPolityIndexById } from '../game/world-scale-manifest.js';
import {
  collectCampaignBattles,
  buildBattleLogText,
  buildBattleLogFilename,
  buildSovereignAnnalsMarkdown
} from '../game/annals-exporter.js';

test('F-05: Epistemic filter blocks uninvolved distant NPCs from same-day war/occupation leaks while informing belligerents', () => {
  const sim = new GameSimulation({ seed: 9101 });
  const warRes = sim.enqueueCommand({
    type: 'DECLARE_WAR',
    defenderPolityId: 'valedorn',
    casusBelli: 'border_claim',
    warGoals: ['blackfen']
  });
  assert.equal(warRes.ok, true);
  assert.doesNotMatch(warRes.message, /War ID:/i, 'F-10: Player-facing war message must not expose raw internal War ID');

  const war = sim.state.livingRealm.activeWars.find(w => w.defenders.includes('valedorn'));
  const occ = establishMilitaryOccupation(sim.state, sim.graph, 'blackfen', 'garamov_domain', {
    warId: war.id,
    garrisonCommitted: 50
  });
  assert.equal(occ.ok, true);

  // Uninvolved distant NPC in Aurevannis on Day 1 must NOT see the unconfirmed same-day occupation
  const darius = { id: 'darius_varkhan', name: 'Emperor Darius Varkhan', polityId: 'ashen', locationId: 'aurevannis' };
  const distantPacket = buildCognitivePromptPacket({
    character: darius,
    simState: sim.state,
    graph: sim.graph,
    playerMessage: 'Any news from the northern marches?'
  });
  assert.equal(
    distantPacket.worldContext.territorialTransfersSummary.some(t => t.settlementId === 'blackfen'),
    false,
    'Distant uninvolved sovereign must not receive same-day occupation prior to courier arrival'
  );
  assert.equal(
    distantPacket.worldContext.activeWarsSummary.some(w => w.id === war.id),
    false,
    'Distant uninvolved sovereign must not immediately know of same-day war prior to courier arrival'
  );

  // Direct belligerent in Valedorn MUST see both the war and occupation
  const isolde = { id: 'isolde_valemont', name: 'Queen Isolde Valemont', polityId: 'valedorn', locationId: 'valedorn_city' };
  const belligerentPacket = buildCognitivePromptPacket({
    character: isolde,
    simState: sim.state,
    graph: sim.graph,
    playerMessage: 'How stands the front?'
  });
  assert.ok(belligerentPacket.worldContext.activeWarsSummary.some(w => w.id === war.id));
  assert.ok(belligerentPacket.worldContext.territorialTransfersSummary.some(t => t.settlementId === 'blackfen'));
});

test('F-06 & F-07: Generated regional holding overrides update TerrainBaker, and supply/vision caches use ProvinceGraph & multi-source sight', () => {
  const sim = new GameSimulation({ seed: 9102 });
  const world = generateWorldScaleManifest();
  const baker = new TerrainChunkBaker(world);

  // Find a non-Garamov generated regional holding in sim.graph
  const genNode = Array.from(sim.graph.nodes.values()).find(
    n => n && !n.isCanonical && n.polityId && n.polityId !== 'garamov_domain' && Number.isFinite(n.x) && Number.isFinite(n.y)
  );
  assert.ok(genNode, 'Must locate a generated regional holding');

  // Find closest world location cell to genNode
  let bestLoc = -1;
  let bestD = Infinity;
  for (let i = 0; i < world.totalLocations; i++) {
    const dx = world.locX[i] - genNode.x;
    const dy = world.locY[i] - genNode.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestD) { bestD = dSq; bestLoc = i; }
  }
  assert.ok(bestLoc >= 0 && bestD < 215 * 215, 'Must find a world cell inside generated holding radius');

  // Record a generated territorial override (military occupation by garamov_domain)
  sim.state.livingRealm.generatedTerritorialOverrides[genNode.id] = {
    ownerPolityId: genNode.polityId,
    controllerPolityId: 'garamov_domain',
    occupation: { active: true, occupierPolityId: 'garamov_domain', legalOwnerId: genNode.polityId, occupiedDay: 2 }
  };
  sim.state.livingRealm.territorialRevision = (sim.state.livingRealm.territorialRevision || 1) + 1;

  const dyn = baker.resolveDynamicPolityForLoc(bestLoc, sim);
  assert.equal(dyn.occIdx, getPolityIndexById('garamov_domain'), 'TerrainBaker must resolve live occupation on generated regional holding');
  assert.ok(dyn.genOverride && dyn.genOverride.id === genNode.id);

  // Supply reachability uses cached ProvinceGraph network and shrinks in winter
  const autumnReach = baker.getCachedSupplyReach(sim, 'garamov_domain');
  assert.ok(autumnReach.depots.has('blackthorne_keep'));
  assert.ok(autumnReach.reachableKm.size >= 5, 'Graph supply reach must cover connected regional nodes');
  assert.ok(autumnReach.supplyEdges.length >= 4, 'Graph supply reach must emit road corridor edges');
  assert.equal(baker.getCachedSupplyReach(sim, 'garamov_domain'), autumnReach, 'Supply reach must be cached across calls');

  sim.state.weather.isWinter = true;
  const winterReach = baker.getCachedSupplyReach(sim, 'garamov_domain');
  assert.equal(winterReach.maxReachKm, 680);
  assert.ok(winterReach.maxReachKm < autumnReach.maxReachKm);

  // Vision sources include more than just playerParty
  const sources = baker.getCachedVisionSources(sim);
  assert.ok(sources.length >= 4, 'Multi-source Fog of War must aggregate player party + owned strongholds/watch stations');
});

test('F-12: Campaign Battle Log (.txt) exporter unifies battle sources, deduplicates, and formats clean plain-text output', () => {
  const sim = new GameSimulation({ seed: 9103 });
  const emptyLog = buildBattleLogText(sim.state);
  assert.match(emptyLog, /CAMPAIGN BATTLE LOG/);
  assert.match(emptyLog, /Total Battles Recorded:\s+0/);
  assert.match(emptyLog, /No field battles or tactical engagements have been fought yet/);

  const fname = buildBattleLogFilename(sim.state);
  assert.match(fname, /^black-warrant-battle-log-[A-Za-z0-9_-]+-day-1\.txt$/);

  sim.state.battleAftermaths = [
    {
      id: 'battle_widows_notch_day4',
      day: 4,
      season: 'Late Autumn',
      title: "Ambush at Widow's Notch",
      settlementName: "Widow's Notch",
      enemyFaction: 'Hollow Crown Raiders',
      enemyCommander: 'Vhalzareth Outrider Captain',
      outcome: 'Decisive Victory',
      playerCasualties: 7,
      playerWounded: 19,
      enemyCasualties: 142,
      captivesTaken: 18,
      lootSM: 640,
      warScoreDelta: 14,
      summary: 'Black Banner vanguard shattered the raiding column in the narrow mountain defile.'
    }
  ];
  sim.state.battleHistory = [
    {
      id: 'battle_widows_notch_day4',
      day: 4,
      settlementName: "Widow's Notch",
      outcome: 'Decisive Victory',
      summary: 'Duplicate legacy mirror should be deduplicated.'
    },
    {
      id: 'battle_blackfen_day9',
      day: 9,
      settlementName: 'Blackfen',
      attackerPolity: 'Garamov Domain',
      defenderPolity: 'Valedorn',
      outcome: 'Victory',
      friendlyCasualties: 22,
      enemyCasualties: 185,
      summary: 'Secured the Blackfen river crossing under autumn fog.'
    }
  ];

  const unified = collectCampaignBattles(sim.state);
  assert.equal(unified.length, 2, 'Duplicate ID/day/location records must deduplicate cleanly');
  assert.equal(unified[0].day, 4);
  assert.equal(unified[1].day, 9);

  const txt = buildBattleLogText(sim.state);
  assert.match(txt, /Total Battles Recorded:\s+2/);
  assert.match(txt, /Recorded Victories:\s+2/);
  assert.match(txt, /Friendly Casualties:\s+29/);
  assert.match(txt, /Opposing Casualties:\s+327/);
  assert.match(txt, /Ambush at Widow's Notch/);
  assert.match(txt, /Blackfen/);

  // Annals markdown must also reflect unified battles (F-08)
  const annalsMd = buildSovereignAnnalsMarkdown(sim.state);
  assert.match(annalsMd, /## Recorded Field Battles \(2\)/);
  assert.match(annalsMd, /Widow's Notch/);
});

test('F-13: Landing page .realm-strip banner SVGs expose smooth hover transitions and reduced-motion safeguards', () => {
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.match(html, /@keyframes realmBannerSway/);
  assert.match(html, /@keyframes realmBannerHover/);
  assert.match(html, /\.realm-banner-svg\{[^}]*transition:transform 280ms/);
  assert.match(html, /\.realm:hover \.realm-banner-svg[^}]*animation:realmBannerHover/);
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
});

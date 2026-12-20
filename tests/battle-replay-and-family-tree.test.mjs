import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GameSimulation } from '../game/engine-core.js';
import { TacticalBattleEngine } from '../game/tactical-battle.js';
import {
  buildSyntheticBattleReplay,
  getAvailableBattleReplays,
  sampleReplayAtTime,
  projectReplayPointToWorld,
  recordBattleReplay,
  HISTORICAL_REFERENCE_REPLAYS
} from '../game/battle-replay.js';
import { buildFamilyTreeModel, classifyClaimLegitimacy } from '../game/family-tree.js';
import { renderBattleReplayDockHTML } from '../game/ui/battle-replay-viewer.js';
import { renderFamilyTreeModalHTML } from '../game/ui/family-tree-modal.js';

test('TacticalBattleEngine captures bounded unit movement frames & casualty roster and persists into sim.state.battleReplays', () => {
  const sim = new GameSimulation();
  const battle = new TacticalBattleEngine({
    scenarioId: 'frostgate_pass',
    locationId: 'frostgate',
    enemyPolityId: 'garam',
    playerStrength: 200
  });
  battle.startBattle();
  for (let i = 0; i < 40; i++) {
    battle.step(0.25);
    if (battle.phase === 'victory' || battle.phase === 'defeat') break;
  }
  if (battle.phase !== 'victory' && battle.phase !== 'defeat') {
    battle.finishBattle('victory');
  }

  assert.ok(battle.aftermath?.tacticalReplay, 'finishBattle must attach tacticalReplay payload');
  assert.ok(battle.aftermath.tacticalReplay.frames.length >= 2, 'Replay must contain at least start and end frames');
  assert.ok(battle.aftermath.tacticalReplay.roster.length >= 4, 'Replay must record per-division roster');

  const applied = sim.applyBattleAftermath(battle.aftermath);
  assert.equal(applied.ok, true);
  assert.ok(applied.replayId, 'applyBattleAftermath must return saved replayId');
  assert.equal(sim.state.battleReplays.length, 1);
  assert.equal(sim.state.battleReplays[0].recordedLive, true);
  assert.equal(sim.state.battleReplays[0].locationId, 'frostgate');

  const available = getAvailableBattleReplays(sim.state, sim.graph);
  assert.equal(available[0].id, applied.replayId, 'Newest live battle replay must appear first');
  assert.ok(available.length >= 1 + HISTORICAL_REFERENCE_REPLAYS.length);
});

test('Post-battle tactical replay interpolation produces monotonic casualties and accurate campaign-map projection', () => {
  const sim = new GameSimulation();
  const replay = buildSyntheticBattleReplay(HISTORICAL_REFERENCE_REPLAYS[0], sim.graph);
  assert.equal(replay.locationId, 'frostgate');
  assert.ok(Number.isFinite(replay.worldX) && Number.isFinite(replay.worldY));

  const t0 = sampleReplayAtTime(replay, 0);
  const tMid = sampleReplayAtTime(replay, replay.durationSec * 0.55);
  const tEnd = sampleReplayAtTime(replay, replay.durationSec);

  assert.equal(t0.playerLossesSoFar, 0);
  assert.equal(t0.enemyLossesSoFar, 0);
  assert.ok(tMid.playerLossesSoFar >= t0.playerLossesSoFar);
  assert.ok(tEnd.playerLossesSoFar >= tMid.playerLossesSoFar);
  assert.equal(tEnd.playerLossesSoFar, replay.summary.playerLosses);
  assert.equal(tEnd.enemyLossesSoFar, replay.summary.enemyLosses);

  const worldCenter = projectReplayPointToWorld(replay, 0.5, 0.5);
  assert.equal(worldCenter.x, replay.worldX);
  assert.equal(worldCenter.y, replay.worldY);

  const dockHtml = renderBattleReplayDockHTML([replay], replay, { timeSec: replay.durationSec * 0.5, playing: false, speed: 1 });
  assert.ok(dockHtml.includes('data-testid="battle-replay-dock"'));
  assert.ok(dockHtml.includes('data-testid="battle-replay-casualties"'));
  assert.ok(dockHtml.includes('1st Ironwatch Shieldwall'));
});

test('Family Tree & Succession Line model preserves Eldar canon, Aliya Regency, Darian non-automatic claim, and live marriage pact drafting', () => {
  const sim = new GameSimulation();
  const model = buildFamilyTreeModel(sim);

  assert.ok(model.lineages.garamov.nodes.length >= 9);
  assert.ok(model.lineages.valedorn.nodes.length >= 5);

  const eldar = model.lineages.garamov.nodes.find(n => n.id === 'eldar_garamov');
  const aliya = model.lineages.garamov.nodes.find(n => n.id === 'aliya_jamiyeva');
  const serella = model.lineages.garamov.nodes.find(n => n.id === 'serella_garamov');
  const darian = model.lineages.garamov.nodes.find(n => n.id === 'darian_garamov');

  assert.ok(eldar && eldar.claim.score >= 90, 'Eldar must hold peak constitutional legitimacy');
  assert.ok(aliya && aliya.claim.code === 'regent', 'Aliya must be classified under Standing Civil Regency');
  assert.ok(serella && serella.guardrail.includes('Kin-Locked'), 'Serella must show kin-lock guardrail');
  assert.ok(darian && darian.claim.score === 0 && darian.claim.code === 'barred', 'Darian must hold zero automatic succession claim');
  assert.equal(classifyClaimLegitimacy(0, 'no_automatic_claim').tier, 'No Automatic Claim');

  // Verify consenting-adult marriage pact drafting updates the live Family Tree model
  const lyraBefore = model.marriagePacts.find(p => p.candidateId === 'lyra_vayne');
  assert.equal(lyraBefore.status, 'available');
  const draftRes = sim.enqueueCommand({ type: 'DRAFT_MARRIAGE_CONTRACT', candidateId: 'lyra_vayne' });
  assert.equal(draftRes.ok, true);

  const modelAfter = buildFamilyTreeModel(sim);
  const lyraAfter = modelAfter.marriagePacts.find(p => p.candidateId === 'lyra_vayne');
  assert.equal(lyraAfter.status, 'ratified');

  // Verify HTML rendering of both Tree and Marriage Pacts views
  const treeHtml = renderFamilyTreeModalHTML(modelAfter, { lineageId: 'garamov', tab: 'tree', selectedNodeId: 'serella_garamov' });
  assert.ok(treeHtml.includes('data-testid="family-tree-modal"'));
  assert.ok(treeHtml.includes('data-testid="family-tree-canvas"'));
  assert.ok(treeHtml.includes('data-testid="family-succession-line"'));
  assert.ok(treeHtml.includes('Lady Serella Garamov'));

  const pactsHtml = renderFamilyTreeModalHTML(modelAfter, { lineageId: 'garamov', tab: 'pacts' });
  assert.ok(pactsHtml.includes('data-testid="family-marriage-pacts"'));
  assert.ok(pactsHtml.includes('Articles of the Two Hearths'));
  assert.ok(pactsHtml.includes('Ratified Dynastic Charter'));
});

test('UI entry points and campaign-map replay wiring exist in game.html, game/main.js, and game/map-renderer.js', () => {
  const html = fs.readFileSync(new URL('../game.html', import.meta.url), 'utf8');
  const mainJs = fs.readFileSync(new URL('../game/main.js', import.meta.url), 'utf8');
  const rendererJs = fs.readFileSync(new URL('../game/map-renderer.js', import.meta.url), 'utf8');
  assert.ok(html.includes('id="battleReplayHost"'));
  assert.ok(mainJs.includes('openBattleReplayViewer('));
  assert.ok(mainJs.includes('openFamilyTreeModal('));
  assert.ok(rendererJs.includes('renderBattleReplayOnCampaignMap('));
});

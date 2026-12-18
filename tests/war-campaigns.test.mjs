import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { TacticalBattleEngine } from '../game/tactical-battle.js';
import {
  DILEMMA_EVENTS,
  pickNextTriggeredDilemma
} from '../game/events-deck.js';
import {
  WAR_CAMPAIGN_CATALOG,
  applyWarCampaignStageAction,
  recordWarCampaignBattle
} from '../game/war-campaigns.js';

test('four named war campaigns have three fixed, ordered campaign-day stages', () => {
  assert.deepEqual(
    Object.keys(WAR_CAMPAIGN_CATALOG).sort(),
    ['war_black_stair', 'war_crown_compact', 'war_four_ledgers', 'war_northern_pastures'].sort()
  );
  for (const campaign of Object.values(WAR_CAMPAIGN_CATALOG)) {
    assert.equal(campaign.stages.length, 3, campaign.id);
    assert.deepEqual(campaign.stages.map(stage => stage.number), [1, 2, 3], campaign.id);
    assert.ok(Number.isInteger(campaign.openingDay), campaign.id + ' needs a fixed opening day');
    assert.ok(campaign.leaders.length >= 3, campaign.id + ' must identify its principal leaders');
    assert.ok(campaign.opposingForce.length > 60, campaign.id + ' must identify its opposing force');
    for (const stage of campaign.stages) {
      assert.ok(Number.isInteger(stage.day) && stage.day >= campaign.openingDay, campaign.id + ' stage day');
      assert.ok(stage.title && stage.summary, campaign.id + ' stage narrative');
    }
  }
});

test('campaign battle stages carry named enemy commanders, polity identity, theatre and force composition', () => {
  const battleStages = Object.values(WAR_CAMPAIGN_CATALOG).flatMap(campaign =>
    campaign.stages.filter(stage => stage.battle).map(stage => ({ campaign, stage }))
  );
  assert.equal(battleStages.length, 6);
  for (const { campaign, stage } of battleStages) {
    const battle = stage.battle;
    assert.ok(battle.battleId && battle.locationId && battle.scenarioId, campaign.id + ' battle identity');
    assert.ok(battle.enemyPolityId && battle.enemyName && battle.enemyCommanderName, campaign.id + ' named opposition');
    const composition = battle.enemyComposition;
    assert.ok(composition, campaign.id + ' must define an army doctrine');
    const total = composition.infantry + composition.heavyInfantry + composition.cavalry + composition.archers;
    assert.ok(Math.abs(total - 1) < 0.001, campaign.id + ' enemy force percentages must sum to 1');
  }
});

test('battle stage does not appear until the player reaches its named theatre', () => {
  const sim = new GameSimulation({ seed: 20261218 });
  const battleEvent = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_black_stair' && event.stage === 2
  );
  const openingEvent = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_black_stair' && event.stage === 1
  );
  assert.ok(battleEvent && openingEvent);
  assert.equal(battleEvent.requiredLocationId, 'frostgate');

  sim.state.meta.totalDaysElapsed = battleEvent.minDay - 1;
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS
    .filter(event => event.id !== battleEvent.id)
    .map(event => event.id);
  sim.state.politics.storyFlags[openingEvent.choices[0].setsFlag] = true;
  sim.state.politics.lastEventDay = 0;
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';
  assert.equal(pickNextTriggeredDilemma(sim.state), null, 'the field order must not appear while the Banner is elsewhere');

  sim.state.logistics.playerParty.locationId = 'frostgate';
  assert.equal(pickNextTriggeredDilemma(sim.state)?.id, battleEvent.id);
});

test('resolving the Ashen field order declares the named formal war and opens its pending battlefield', () => {
  const sim = new GameSimulation({ seed: 20261219 });
  const event = DILEMMA_EVENTS.find(candidate =>
    candidate.chainId === 'war_black_stair' && candidate.stage === 2
  );
  const opening = DILEMMA_EVENTS.find(candidate =>
    candidate.chainId === 'war_black_stair' && candidate.stage === 1
  );
  assert.ok(event && opening);
  sim.state.meta.totalDaysElapsed = event.minDay - 1;
  sim.state.logistics.playerParty.locationId = 'frostgate';
  sim.state.politics.storyFlags[opening.choices[1].setsFlag] = true;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== event.id);
  sim.state.politics.activeDilemma = event;

  const result = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: event.id,
    choiceId: event.choices[0].id
  });

  assert.equal(result.ok, true);
  const war = sim.state.livingRealm.activeWars.find(item => item.id === 'war_black_stair_ashen_vs_garamov');
  assert.ok(war, 'the Ashen Empire must enter the authoritative territorial war engine');
  assert.deepEqual(war.attackers, ['ashen']);
  assert.deepEqual(war.defenders, ['garamov_domain']);
  const campaign = sim.state.politics.warCampaigns.find(item => item.id === 'war_black_stair');
  assert.ok(campaign);
  assert.equal(campaign.formalWarId, war.id);
  assert.equal(campaign.stageHistory.at(-1).day, event.minDay);
  assert.equal(sim.state.politics.pendingCampaignBattle.battleId, 'campaign_war_black_stair_battle_01');
  assert.equal(sim.state.politics.pendingCampaignBattle.enemyPolityId, 'ashen');
});

test('campaign tactical battle preserves commander, enemy polity, stage identity and casualty result', () => {
  const battle = new TacticalBattleEngine({
    scenarioId: 'steppe_open_plains',
    locationId: 'eastwind_beacon',
    playerPolityId: 'black_banner',
    enemyPolityId: 'steppe',
    enemyName: 'Khasar Tegin’s Steppe Expeditionary Tumens',
    enemyCommanderName: 'Khasar Tegin',
    enemyComposition: { infantry: 0.08, heavyInfantry: 0.06, cavalry: 0.56, archers: 0.30 },
    enemyCountScale: 2.25,
    playerStrength: 400,
    battleId: 'campaign_war_northern_pastures_battle_01',
    campaignId: 'war_northern_pastures',
    campaignStage: 2,
    campaignCaptureOnDefeat: true,
    campaignCaptureOnVictory: true,
    battleTitle: 'The Red Grass Field Clash',
    battleSubtitle: 'Campaign Day 114 · Khasar Tegin commands the forward tumens.'
  });
  assert.equal(battle.enemyPolityId, 'steppe');
  assert.equal(battle.enemyCommanderName, 'Khasar Tegin');
  assert.ok(battle.units.find(unit => unit.side === 'enemy').name.includes('Khasar Tegin'));
  battle.finishBattle('victory');
  assert.equal(battle.aftermath.enemyPolityId, 'steppe');
  assert.equal(battle.aftermath.campaignId, 'war_northern_pastures');
  assert.equal(battle.aftermath.campaignStage, 2);
  assert.equal(battle.aftermath.campaignCaptureOnVictory, true);
  assert.equal(battle.aftermath.campaignCaptureOnDefeat, true);
  assert.ok(battle.aftermath.enemyLosses >= 0);
});

test('campaign casualty register is persistent and duplicate battle aftermath is idempotent', () => {
  const state = { politics: {} };
  const opened = applyWarCampaignStageAction(
    state,
    { campaignId: 'war_four_ledgers', stage: 1, choiceIndex: 1, choiceLabel: 'Pay the verified fees' },
    82,
    () => ({ ok: true })
  );
  assert.equal(opened.ok, true);
  const aftermath = {
    battleId: 'campaign_war_four_ledgers_battle_01',
    campaignId: 'war_four_ledgers',
    campaignStage: 2,
    title: 'The Iron Boom Convoy Engagement',
    locationId: 'krakens_reach',
    enemyPolityId: 'skeld',
    outcome: 'victory',
    playerLosses: 31,
    fatalities: 10,
    woundedRecoverable: 21,
    enemyLosses: 188,
    prisonersCaptured: 36
  };
  recordWarCampaignBattle(state, aftermath, 89);
  recordWarCampaignBattle(state, aftermath, 89);
  const campaign = state.politics.warCampaigns[0];
  assert.equal(campaign.battles.length, 1);
  assert.equal(campaign.totalDomainFatalities, 10);
  assert.equal(campaign.totalDomainWounded, 21);
  assert.equal(campaign.totalEnemyLosses, 188);
  assert.equal(state.politics.pendingCampaignBattle, null);
});

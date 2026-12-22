import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { TacticalBattleEngine } from '../game/tactical-battle.js';
import { AUTHORED_EVENT_EXPANSION } from '../game/authored-event-expansion.js';
import { renderWorldChronicleDrawerHTML } from '../game/ui/world-chronicle.js';
import { renderChronicleBookModalHTML } from '../game/ui-book-reader.js';
import { CHRONICLE_BOOK_CHAPTERS, HISTORICAL_MILESTONES_CODEX } from '../game/chronicle-book.js';
import { StoryCardBridge } from '../game/story-card-bridge.js';
import { ELDAR_BIOGRAPHICAL_CHRONOLOGY, ELDAR_VALUED_PEOPLE, ELDAR_ENEMIES_AND_RIVALS } from '../game/eldar-sovereign-canon.js';
import {
  DILEMMA_EVENTS,
  pickNextTriggeredDilemma
} from '../game/events-deck.js';
import {
  WAR_CAMPAIGN_CATALOG,
  HISTORICAL_CAMPAIGN_REGISTER,
  getHistoricalCampaignRecord,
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
      assert.ok(stage.title && (stage.summary || stage.battle?.battleSubtitle), campaign.id + ' stage narrative');
    }
  }
});

test('Red Thaw is a completed historical campaign, fully searchable and visible without entering the live war engine', () => {
  const record = getHistoricalCampaignRecord('historical_red_thaw_frostgate');
  assert.ok(record);
  assert.equal(record.status, 'completed_pre_campaign');
  assert.equal(record.era, 'Eldar age 25 · Late winter · Seven years before Campaign Day 1');
  assert.equal(record.outcome.enemyInitialStrength, 14000);
  assert.equal(record.outcome.enemyKilled + record.outcome.enemySurrendered, 14000);
  assert.equal(record.outcome.enemyKilled, 5200);
  assert.equal(record.outcome.enemySurrendered, 8800);
  assert.equal(record.casualtyAccounting.status, 'provisional_estimate');
  assert.equal(record.outcome.blackBannerMobilized, 650);
  assert.equal(record.outcome.blackBannerKilled + record.outcome.blackBannerWounded + record.outcome.blackBannerNoKilledOrWoundedEntry, 650);
  assert.equal(record.outcome.domainDefendersMobilized, 400);
  assert.equal(record.outcome.domainDefendersKilled + record.outcome.domainDefendersNotRecordedKilled, 400);
  assert.equal(record.deepReachOperation.name, 'Frost-Ledger Closure');
  assert.equal(record.deepReachOperation.commander, 'Korvin Varga');
  assert.match(record.deepReachOperation.scope, /External Deep Reach/);
  assert.equal(record.outcome.blackBannerKilled, 34);
  assert.equal(record.outcome.blackBannerWounded, 71);
  assert.equal(record.outcome.domainDefendersKilled, 48);
  assert.deepEqual(record.domainDefenderComposition, { total: 400, wardensAndBoundaryPatrols: 270, fortGarrison: 130 });
  assert.equal(record.domainDefenderComposition.wardensAndBoundaryPatrols + record.domainDefenderComposition.fortGarrison, record.domainDefenderComposition.total);
  assert.equal(record.outcome.domainWounded, null);
  assert.equal(record.outcome.civilianCasualties, null);
  assert.equal(HISTORICAL_CAMPAIGN_REGISTER.length, 1);
  const lifetime = ELDAR_BIOGRAPHICAL_CHRONOLOGY;
  const age24 = lifetime.findIndex(event => event.id === 'widows_notch');
  const age25 = lifetime.findIndex(event => event.id === 'red_thaw_frostgate');
  const age26 = lifetime.findIndex(event => event.id === 'unforgiven_mistake');
  assert.ok(age24 >= 0 && age24 < age25 && age25 < age26, 'Red Thaw must sit between the age-24 and age-26 events');
  assert.equal(lifetime[age25].age, 25);
  assert.equal(WAR_CAMPAIGN_CATALOG[record.id], undefined,
    'a completed age-25 war must not become a redeclarable Day 1 campaign');

  const ids = CHRONICLE_BOOK_CHAPTERS.map(chapter => chapter.id);
  assert.ok(ids.indexOf('ch_11') < ids.indexOf('ch_11a'));
  assert.ok(ids.indexOf('ch_11a') < ids.indexOf('ch_12'));
  const interlude = CHRONICLE_BOOK_CHAPTERS.find(chapter => chapter.id === 'ch_11a');
  assert.equal(interlude.number, 11.5);
  assert.ok(interlude.entities.some(entity => entity.includes('King Arveth II')));
  assert.ok(interlude.entities.includes('King Rovan III'));
  assert.ok(HISTORICAL_MILESTONES_CODEX.some(milestone =>
    milestone.id === 'ms_red_thaw_frostgate' && milestone.era === 'Eldar Age 25'
  ));

  const bookHTML = renderChronicleBookModalHTML({ tab: 'novel', chapterNum: 11.5 });
  assert.ok(bookHTML.includes('The Red Thaw of Frostgate'));
  assert.ok(bookHTML.includes('INTERLUDE XI-A'));
  assert.ok(bookHTML.includes('Entry 12 of 19'));

  const archive = new StoryCardBridge().politicalRegisterCards;
  const archiveCard = archive.find(card => card.id === 'pol_red_thaw_frostgate');
  assert.ok(archiveCard);
  assert.ok(archiveCard.searchText.includes('whitebarrow'));
  assert.ok(archiveCard.searchText.includes('korvin varga'));

  const rovan = ELDAR_VALUED_PEOPLE.find(person => person.id === 'rovan_iii');
  assert.equal(rovan?.name, 'King Rovan III');
  assert.ok(!rovan?.title?.includes('Crown Heir'));
  assert.ok(ELDAR_ENEMIES_AND_RIVALS.some(enemy => enemy.id === 'rovan_iii_predecessor'));

  const sim = new GameSimulation({ seed: 20261220 });
  const chronicleHTML = renderWorldChronicleDrawerHTML(sim);
  assert.ok(chronicleHTML.includes('historical-campaign-register'));
  assert.ok(chronicleHTML.includes('Pre-Campaign Historical Conflicts'));
  assert.ok(chronicleHTML.includes('5,200 provisionally estimated dead'));
  assert.ok(chronicleHTML.includes('Provisional historical accounting'));
  assert.ok(chronicleHTML.includes('Frost-Ledger Closure'));
  assert.ok(chronicleHTML.includes('650 mobilized'));
  assert.ok(chronicleHTML.includes('400 deployed'));
  assert.ok(chronicleHTML.includes('8,800 surrendered'));
  assert.ok(chronicleHTML.includes('270 Wardens/boundary patrols + 130 fort-garrison personnel (400 total)'));
  assert.ok(chronicleHTML.includes('not active wars') || chronicleHTML.includes('Not active wars'));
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
  const steppeBattleEvent = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_northern_pastures' && event.stage === 2
  );
  const steppeOpeningEvent = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_northern_pastures' && event.stage === 1
  );
  assert.ok(steppeBattleEvent && steppeOpeningEvent);
  assert.equal(steppeOpeningEvent.requiredLocationId, null);
  assert.equal(steppeBattleEvent.requiredLocationId, 'eastwind_beacon');
  assert.equal(steppeBattleEvent.choices[0].effects.authoredOutcome.settlementId, 'eastwind_beacon',
    'the Eastwind battle event must target the expanded Steppe gazetteer node, not a fallback Domain settlement');

  sim.state.meta.totalDaysElapsed = battleEvent.minDay - 1;
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS
    .filter(event => event.id !== battleEvent.id)
    .map(event => event.id);
  sim.state.politics.resolvedEventIds.push('evt_veyra_broken_granaries');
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
  assert.deepEqual(war.defenders, ['garamov_domain', 'ordel'], 'Ordel joins the defender coalition under the existing alliance; the Domain remains the primary defender.');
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
    battleTitle: 'The Red Grass Field Clash at Eastwind Ridge',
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


test('Four Wells stage declares the Steppe war before the player marches to its relay fort', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const opening = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_northern_pastures' && event.stage === 1
  );
  const battleEvent = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_northern_pastures' && event.stage === 2
  );
  assert.ok(opening && battleEvent);
  sim.state.meta.totalDaysElapsed = opening.minDay - 1;
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';
  sim.state.politics.activeDilemma = opening;

  const result = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: opening.id,
    choiceId: opening.choices[0].id
  });

  assert.equal(result.ok, true);
  const war = sim.state.livingRealm.activeWars.find(item => item.id === 'war_northern_pastures_steppe_vs_garamov');
  assert.ok(war, 'the formal Steppe war must begin before the march into Eastwind Ridge');
  assert.deepEqual(war.attackers, ['steppe']);
  assert.deepEqual(war.defenders, ['garamov_domain', 'ordel'], 'Ordel joins the defender coalition under the existing alliance; the Domain remains the primary defender.');
  assert.deepEqual(war.warGoals, ['eastwind_beacon']);
  assert.equal(sim.state.politics.warCampaigns.find(item => item.id === 'war_northern_pastures').formalWarId, war.id);
  assert.equal(battleEvent.requiredLocationId, 'eastwind_beacon');
});

test('Four Ledgers charges one deposit, one balance and imports exactly 640 tonnes', () => {
  const sim = new GameSimulation({ seed: 20261221 });
  const first = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_four_ledgers' && event.stage === 1
  );
  const second = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_four_ledgers' && event.stage === 2
  );
  const third = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_four_ledgers' && event.stage === 3
  );
  assert.ok(first && second && third);
  const initialTreasury = sim.state.economy.treasurySM;
  sim.state.meta.totalDaysElapsed = first.minDay - 1;
  sim.state.politics.activeDilemma = first;
  const deposit = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: first.id,
    choiceId: first.choices[1].id
  });
  assert.equal(deposit.ok, true);
  assert.equal(initialTreasury - sim.state.economy.treasurySM, 450);
  assert.equal(sim.state.economy.pendingGrainImportsT || 0, 0);
  const campaign = sim.state.politics.warCampaigns.find(item => item.id === 'war_four_ledgers');
  assert.equal(campaign.stageHistory[0].choiceIndex, 1);

  sim.state.logistics.playerParty.locationId = 'frostgate';
  sim.state.politics.storyFlags[second.choices[0].setsFlag] = true;
  sim.state.politics.lastEventDay = 0;
  sim.state.meta.totalDaysElapsed = third.minDay - 1;
  sim.state.politics.activeDilemma = third;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== third.id);
  const settlement = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: third.id,
    choiceId: third.choices[1].id
  });
  assert.equal(settlement.ok, true);
  assert.equal(initialTreasury - sim.state.economy.treasurySM, 1100,
    'the 450 SM deposit must be credited against the 1,100 SM final convoy bill');
  assert.equal(sim.state.economy.pendingGrainImportsT, 640,
    'the eleven-barge cargo must be counted exactly once');
  const route = sim.state.livingRealm.tradeRoutes.find(item => item.id === 'route_goldmere_frostgate');
  assert.ok(route);
  assert.ok(route.currentFlowRatio > 0);
  assert.equal(campaign.stageHistory.length, 2);
});

test('World Chronicle renders named war formations, campaign stages and actual casualty totals', () => {
  const sim = new GameSimulation({ seed: 20261222 });
  sim.state.politics.warCampaigns = [{
    id: 'war_black_stair',
    name: 'The War of the Black Stair',
    theatre: 'Ashen Stair · Frostgate · Greybridge',
    cause: 'The Ashen Empire demands a permanent frontier garrison.',
    belligerents: ['Garamov Domain', 'Ashen Empire'],
    leaders: ['Grand Duke Eldar Garamov', 'Marshal Severan Korr', 'Mahir Qadren'],
    opposingForce: 'First Cinder Legion · Black Anvil Assault Cohort · Sable Spur Cavalry Wing',
    stageHistory: [{ stage: 2, day: 41, title: 'First Blood at the Ashen Stair', choiceLabel: 'Hold the Frostgate pass' }],
    battles: [{
      battleId: 'battle-register-test',
      day: 41,
      title: 'First Blood at the Ashen Stair',
      locationId: 'frostgate',
      enemyPolityId: 'ashen',
      enemyName: 'Ashen Imperial Northern Expeditionary Host',
      enemyCommanderName: 'Marshal Severan Korr',
      outcome: 'victory',
      fatalities: 11,
      wounded: 22,
      enemyLosses: 310,
      prisonersCaptured: 54
    }],
    totalDomainFatalities: 11,
    totalDomainWounded: 22,
    totalEnemyLosses: 310
  }];
  const html = renderWorldChronicleDrawerHTML(sim);
  assert.ok(html.includes('war-campaign-register'));
  assert.ok(html.includes('First Cinder Legion'));
  assert.ok(html.includes('Marshal Severan Korr'));
  assert.ok(html.includes('11'));
  assert.ok(html.includes('310'));
  assert.ok(html.includes('The War of the Black Stair'));
});


test('Steppe campaign opens the formal war at Blackthorne before the Eastwind march and applies local fort consequences', () => {
  const sim = new GameSimulation({ seed: 20261223 });
  const opening = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_northern_pastures' && event.stage === 1
  );
  const steppeStage = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_northern_pastures' && event.stage === 2
  );
  const authoredStage = AUTHORED_EVENT_EXPANSION.find(event =>
    event.chainId === 'war_northern_pastures' && event.stage === 2
  );
  assert.ok(opening && steppeStage && authoredStage);
  assert.equal(opening.requiredLocationId, null);
  assert.equal(steppeStage.requiredLocationId, 'eastwind_beacon');
  assert.equal(authoredStage.choices[0].effects.authoredOutcome.settlementId, 'eastwind_beacon');
  assert.equal(authoredStage.choices[0].effects.authoredOutcome.settlementName, 'Eastwind Ridge');

  sim.state.meta.totalDaysElapsed = opening.minDay - 1;
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';
  sim.state.politics.activeDilemma = opening;
  const openingResult = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: opening.id,
    choiceId: opening.choices[0].id
  });
  assert.equal(openingResult.ok, true);
  const war = sim.state.livingRealm.activeWars.find(item => item.id === 'war_northern_pastures_steppe_vs_garamov');
  assert.ok(war, 'the Steppe war must be declared before crossing into its relay fort');
  assert.deepEqual(war.attackers, ['steppe']);
  assert.deepEqual(war.defenders, ['garamov_domain', 'ordel'], 'Ordel joins the defender coalition under the existing alliance; the Domain remains the primary defender.');
  assert.deepEqual(war.warGoals, ['eastwind_beacon']);

  sim.state.logistics.playerParty.locationId = 'eastwind_beacon';
  sim.state.meta.totalDaysElapsed = steppeStage.minDay - 1;
  sim.state.politics.storyFlags[opening.choices[0].setsFlag] = true;
  sim.state.politics.activeDilemma = steppeStage;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== steppeStage.id);
  const stageResult = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: steppeStage.id,
    choiceId: steppeStage.choices[0].id
  });
  assert.equal(stageResult.ok, true);
  const dynamics = sim.state.livingRealm.generatedTerritorialOverrides?.eastwind_beacon?.localDynamics
    || sim.state.livingRealm.settlementStates?.eastwind_beacon;
  assert.ok(dynamics, 'Eastwind Ridge must retain its consequence in the canonical or generated persistent local-state store');
  assert.equal(dynamics.name, 'Eastwind Ridge');
  assert.ok(dynamics.garrisonReadiness !== 80 || dynamics.unrest !== 12,
    'the authored stage must alter the actual Eastwind Ridge local state');
  const outcome = sim.state.politics.authoredEventOutcomes?.war_northern_pastures?.['2'];
  assert.equal(outcome?.observed?.settlement?.name, 'Eastwind Ridge');
  assert.ok(outcome?.observed?.institution?.name?.includes('Eastwind Ridge'));
});

test('Four Ledgers accounts for the 450 SM deposit once and queues exactly 640 tonnes at settlement', () => {
  const sim = new GameSimulation({ seed: 20261224 });
  const first = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_four_ledgers' && event.stage === 1
  );
  const second = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_four_ledgers' && event.stage === 2
  );
  const third = DILEMMA_EVENTS.find(event =>
    event.chainId === 'war_four_ledgers' && event.stage === 3
  );
  assert.ok(first && second && third);
  const initialTreasury = sim.state.economy.treasurySM;
  sim.state.meta.totalDaysElapsed = first.minDay - 1;
  sim.state.politics.activeDilemma = first;
  const deposit = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: first.id,
    choiceId: first.choices[1].id
  });
  assert.equal(deposit.ok, true);
  assert.equal(initialTreasury - sim.state.economy.treasurySM, 450);
  assert.equal(sim.state.economy.pendingGrainImportsT || 0, 0);
  const campaign = sim.state.politics.warCampaigns.find(item => item.id === 'war_four_ledgers');
  assert.equal(campaign.stageHistory[0].choiceIndex, 1);

  sim.state.logistics.playerParty.locationId = 'frostgate';
  sim.state.politics.storyFlags[second.choices[0].setsFlag] = true;
  sim.state.politics.lastEventDay = 0;
  sim.state.meta.totalDaysElapsed = third.minDay - 1;
  sim.state.politics.activeDilemma = third;
  sim.state.politics.resolvedEventIds = sim.state.politics.resolvedEventIds.filter(id => id !== third.id);
  const settlement = sim.enqueueCommand({
    type: 'RESOLVE_DILEMMA',
    eventId: third.id,
    choiceId: third.choices[1].id
  });
  assert.equal(settlement.ok, true);
  assert.equal(initialTreasury - sim.state.economy.treasurySM, 1100,
    'the 450 SM deposit must be credited against the 1,100 SM final convoy bill');
  assert.equal(sim.state.economy.pendingGrainImportsT, 640,
    'the eleven-barge cargo must be counted exactly once');
  const route = sim.state.livingRealm.tradeRoutes.find(item => item.id === 'route_goldmere_frostgate');
  assert.ok(route);
  assert.ok(route.currentFlowRatio > 0);
  assert.equal(campaign.stageHistory.length, 2);
});

test('World Chronicle renders named war formations, campaign stages and actual casualty totals', () => {
  const sim = new GameSimulation({ seed: 20261225 });
  sim.state.politics.warCampaigns = [{
    id: 'war_black_stair',
    name: 'The War of the Black Stair',
    theatre: 'Ashen Stair · Frostgate · Greybridge',
    cause: 'The Ashen Empire demands a permanent frontier garrison.',
    belligerents: ['Garamov Domain', 'Ashen Empire'],
    leaders: ['Grand Duke Eldar Garamov', 'Marshal Severan Korr', 'Mahir Qadren'],
    opposingForce: 'First Cinder Legion · Black Anvil Assault Cohort · Sable Spur Cavalry Wing',
    stageHistory: [{ stage: 2, day: 41, title: 'First Blood at the Ashen Stair', choiceLabel: 'Hold the Frostgate pass' }],
    battles: [{
      battleId: 'battle-register-test',
      day: 41,
      title: 'First Blood at the Ashen Stair',
      locationId: 'frostgate',
      enemyPolityId: 'ashen',
      enemyName: 'Ashen Imperial Northern Expeditionary Host',
      enemyCommanderName: 'Marshal Severan Korr',
      outcome: 'victory',
      fatalities: 11,
      wounded: 22,
      enemyLosses: 310,
      prisonersCaptured: 54
    }],
    totalDomainFatalities: 11,
    totalDomainWounded: 22,
    totalEnemyLosses: 310
  }];
  const html = renderWorldChronicleDrawerHTML(sim);
  assert.ok(html.includes('war-campaign-register'));
  assert.ok(html.includes('First Cinder Legion'));
  assert.ok(html.includes('Marshal Severan Korr'));
  assert.ok(html.includes('The War of the Black Stair'));
  assert.ok(html.includes('310'));
});

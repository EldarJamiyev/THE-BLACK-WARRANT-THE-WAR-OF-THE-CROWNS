import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation } from '../game/engine-core.js';
import {
  BLACKFROST_SECTORS, BLACKFROST_ROADS, BLACKFROST_CROSSINGS,
  createInitialBlackfrostState, ensureBlackfrostState, tickBlackfrostDaily,
  applyBlackfrostOrder, getBlackfrostMarchMultiplier, validateBlackfrostState, getBlackfrostPhenomena
} from '../game/blackfrost-system.js';
import { renderBlackfrostDrawerHTML } from '../game/ui/blackfrost-drawer.js';
import { CAMPAIGN_EVENT_TEMPLATES } from '../game/campaign-event-engine.js';
import { compactSnapshotObject, expandSnapshotObject } from '../game/save-compactor.js';

test('Blackfrost register exactly preserves the surveyed sectors, road distances and sealed route', () => {
  assert.equal(BLACKFROST_SECTORS.length,7);
  assert.equal(BLACKFROST_SECTORS.reduce((sum,item)=>sum+item.lengthKm,0),565);
  assert.equal(BLACKFROST_ROADS.length,9);
  assert.equal(BLACKFROST_ROADS.filter(item=>item.id!=='widows_notch_track').reduce((sum,item)=>sum+item.lengthKm,0),488);
  assert.equal(BLACKFROST_CROSSINGS.length,5);
  const state = createInitialBlackfrostState();
  assert.equal(state.roads.widows_notch_track.status,'sealed');
  assert.equal(state.crossings.widows_notch.status,'sealed');
  state.activeBlackfrost = true;
  assert.equal(ensureBlackfrostState(state).condition,'Blackfrost');
  assert.equal(state.watchNetwork.permanentTowers,11);
  assert.equal(state.watchNetwork.seasonalPosts,20);
  assert.equal(validateBlackfrostState(state).valid,true);
});

test('daily weather is deterministic, sector-specific, bounded and produces persistent reports', () => {
  const makeRoot = () => ({
    meta:{totalDaysElapsed:1,seed:9124,rngCalls:37}, clock:{month:12}, weather:{season:'Deep Winter',isWinter:true,northSnowFront:0.7,activeAlert:''},
    economy:{treasurySM:1000}, blackfrost:createInitialBlackfrostState(), alerts:[], worldEvents:[]
  });
  const a=makeRoot(), b=makeRoot();
  tickBlackfrostDaily(a); tickBlackfrostDaily(b);
  assert.deepEqual(a.blackfrost.sectors,b.blackfrost.sectors);
  assert.equal(a.meta.rngCalls,37,'Blackfrost must not consume the main campaign random stream.');
  assert.ok(a.blackfrost.overallSeverity>=0 && a.blackfrost.overallSeverity<=100);
  assert.equal(a.blackfrost.history.length,a.alerts.length);
  assert.ok(a.blackfrost.sectors.crown_of_night.windKph > a.blackfrost.sectors.wolfs_teeth.windKph);
  assert.equal(a.blackfrost.crossings.widows_notch.status,'sealed');
  assert.equal(validateBlackfrostState(a.blackfrost).valid,true);
});

test('road crews cost treasury, improve road serviceability and never unseal Widow’s Notch', () => {
  const root={meta:{totalDaysElapsed:4},economy:{treasurySM:500},blackfrost:createInitialBlackfrostState()};
  root.blackfrost.roads.rimegate_road.serviceabilityPct=72;
  const result=applyBlackfrostOrder(root,'dispatch_road_crews',{roadId:'rimegate_road'});
  assert.equal(result.ok,true);
  assert.equal(root.economy.treasurySM,320);
  assert.equal(root.blackfrost.roads.rimegate_road.serviceabilityPct,86);
  assert.equal(applyBlackfrostOrder(root,'dispatch_road_crews',{roadId:'widows_notch_track'}).ok,false);
  assert.equal(root.blackfrost.roads.widows_notch_track.status,'sealed');
});

test('severe Blackfrost conditions materially slow Domain mountain travel but not distant foreign routes', () => {
  const state={blackfrost:{overallSeverity:90,roads:{rimegate_road:{status:'closed'},iron_road:{status:'closed'},grimwater_causeway:{status:'closed'}}}};
  const multiplier=getBlackfrostMarchMultiplier(state,{polityId:'garamov_domain',terrain:'mountain_keep'},{polityId:'garamov_domain',terrain:'mountain_pass'});
  assert.ok(multiplier>=0.52 && multiplier<0.8);
  assert.equal(getBlackfrostMarchMultiplier(state,{polityId:'garam',terrain:'winter_city'},{polityId:'garam',terrain:'winter_city'}),1);
});

test('campaign command and in-game frontier drawer expose the persistent subsystem', () => {
  const sim=new GameSimulation({seed:99121});
  assert.ok(sim.state.blackfrost);
  const html=renderBlackfrostDrawerHTML(sim);
  assert.match(html,/THE BLACKFROST WATCH/);
  assert.match(html,/Night's Crown|Crown of Night/);
  assert.match(html,/Rimegate Road/);
  assert.match(html,/Widow's Notch Track/);
  assert.match(html,/data-action="blackfrost-order"/);
  const before=sim.state.economy.treasurySM;
  const accepted=sim.executeCommand({type:'BLACKFROST_ORDER',order:'relieve_watch_network'});
  assert.equal(accepted,true);
  assert.equal(sim.state.economy.treasurySM,before-220);
  assert.ok(sim.state.blackfrost.watchNetwork.readinessPct>92);
});

test('severe regional conditions produce an inspectable campaign story with consequential choices', () => {
  const sim=new GameSimulation({seed:9124});
  sim.state.blackfrost=ensureBlackfrostState(sim.state.blackfrost);
  sim.state.blackfrost.overallSeverity=84;
  sim.state.meta.totalDaysElapsed=20;
  const template=CAMPAIGN_EVENT_TEMPLATES.find(item=>item.key==='blackfrost_assessment');
  assert.ok(template);
  const facts=template.inspect(sim.state);
  assert.ok(facts);
  const event=template.build(sim.state,facts);
  assert.match(event.title,/Blackfrost Assessment/);
  assert.ok(event.choices.some(item=>item.effects?.blackfrostAction?.order==='relieve_watch_network'));
});

test("legacy hydration preserves the permanent Widow's Notch closure and all seven names are condition-derived", () => {
  const state = createInitialBlackfrostState();
  state.roads.widows_notch_track.status = 'open';
  state.crossings.widows_notch.status = 'open';
  ensureBlackfrostState(state);
  assert.equal(state.roads.widows_notch_track.status,'sealed');
  assert.equal(state.crossings.widows_notch.status,'sealed');

  const s = state.sectors;
  s.crown_of_night.visibilityKm=1.2; s.crown_of_night.severityIndex=90;
  s.graveglass_wall.temperatureC=-3; s.graveglass_wall.snowDepthCm=45;
  s.frostwall.snowDepthCm=80; s.frostwall.windKph=60;
  s.crown_of_night.temperatureC=-15; s.frostgate_watershed.temperatureC=-2;
  s.blackfang_ridge.windKph=65;
  s.wolfs_teeth.snowDepthCm=55; s.wolfs_teeth.visibilityKm=4;
  s.widows_wall.visibilityKm=4; s.widows_wall.windKph=35;
  const names = getBlackfrostPhenomena(state).map(item=>item.name);
  for (const name of ['The White Silence','The Black Thaw','The Hanging Snow','The Divided Seasons','The Black Wind','The Forest Without Tracks','The Blind Fog']) {
    assert.ok(names.includes(name), 'Expected active phenomenon: ' + name);
  }
});

test('Blackfrost state survives compacted campaign save snapshots without loss', () => {
  const blackfrost = createInitialBlackfrostState();
  blackfrost.overallSeverity = 73;
  blackfrost.condition = 'Hostile';
  blackfrost.sectors.crown_of_night.visibilityKm = 1.7;
  blackfrost.roads.rimegate_road.status = 'ice_restricted';
  const snapshot = { meta:{totalDaysElapsed:19}, blackfrost };
  const restored = expandSnapshotObject(compactSnapshotObject(snapshot));
  assert.deepEqual(restored,snapshot);
});

test('Blackfrost weather, road and watch state survives the authoritative GameSimulation save/load path', () => {
  const original = new GameSimulation({ seed:0 });
  original.stepDay(8);
  original.state.blackfrost.roads.rimegate_road.serviceabilityPct = 73;
  original.state.blackfrost.roads.rimegate_road.status = 'ice_restricted';
  original.state.blackfrost.watchNetwork.reliefSupplyDays = 4;
  original.state.blackfrost.history.unshift({
    day:8, type:'road_inspection', id:'blackfrost-save-reload-test',
    title:'Recorded Rimegate inspection', text:'A saved road inspection remains in the campaign.'
  });
  const snapshot = original.exportSnapshot();
  const restored = new GameSimulation({ seed:999999 });
  assert.ok(restored.loadFromSnapshot(snapshot));
  assert.deepEqual(restored.state.blackfrost,original.state.blackfrost);
  assert.equal(restored.state.blackfrost.roads.rimegate_road.serviceabilityPct,73);
  original.stepDay(4);
  restored.stepDay(4);
  assert.equal(restored.state.meta.lastDailyChecksum,original.state.meta.lastDailyChecksum,
    'Blackfrost state and future campaign outcomes must remain deterministic after load.');
});

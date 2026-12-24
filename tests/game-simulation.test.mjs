import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { PEAK_WORLD_PRESENCE_PROFILES, getPeakWorldPresence, ELDAR_SOVEREIGN_AI_CONTEXT, ELDAR_FORMATIVE_BETRAYALS, ELDAR_FORMATIVE_BETRAYAL_CONTEXT, ELDAR_BIOGRAPHICAL_CHRONOLOGY, ELDAR_GARAMOV_BIOGRAPHY, ELDAR_GARAMOV_BIOGRAPHY_CONTEXT, ELDAR_GARAMOV_COMPLETE_LIFE_CONTEXT, ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT, ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT, ELDAR_PEAK_HUMAN_ATTRIBUTES, ELDAR_ANIMALS, ELDAR_TRAUMAS_AND_SCARS, ELDAR_FEATS_AND_MILESTONES, ELDAR_CHARACTER_MATRIX } from '../game/eldar-sovereign-canon.js';
import {
  ART_ASSETS,
  EXTENDED_ART_ASSETS,
  EXTENDED_CHARACTER_PORTRAITS,
  NEW_20_CHARACTER_ARTWORKS,
  FACTION_NEW_ART_ASSETS,
  CHARACTER_28_ART_ASSETS,
  COMPANION_ANIMALS,
  LOCATION_50_ART_ASSETS,
  NEW_50_LOCATION_ARTWORKS,
  LOCATION_50_IDS,
  LOCATION_62_ART_ASSETS,
  NEW_62_LOCATION_ARTWORKS,
  LOCATION_62_IDS,
  LOCATION_112_ART_ASSETS,
  formatArtUrl,
  CANON_ANCHORS,
  CORE_CHARACTERS_72,
  EXPANDED_POLITICAL_CAST_15,
  CANON_CHARACTERS,
  STORY_CARDS,
  POLITIES,
  SEVEN_ELECTORS,
  CANON_SETTLEMENTS,
  DOMAIN_SURVEY_REGISTRY,
  COMMODITIES,
  resolvePolityId,
  resolveLocationId,
  getPortraitTier,
  getCharacterPortraitMarkup,
  generateHeraldicPortraitSVG
} from '../game/canon-data.js';
import { GAZETTEER_LOCATIONS } from '../game/world-gazetteer.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  CHUNKS_X,
  CHUNKS_Y,
  TOTAL_LOCATIONS,
  SKELD_ARCHIPELAGO_ISLANDS,
  MAJOR_RIVERS,
  encodeLocationIdToRGB,
  decodeRGBToLocationId,
  generateWorldScaleManifest
} from '../game/world-scale-manifest.js';
import {
  ProvinceGraph,
  ROUTE_EDGES,
  computeCurvedEdgeControlPoints,
  sampleEdgeCurve
} from '../game/province-graph.js';
import {
  TerrainChunkBaker,
  computeAnalyticalHillshade,
  BAKED_TEXTURE_PATHS,
  BAKED_SPRITE_PATHS,
  BATTLEFIELD_PLATE_PATHS
} from '../game/terrain-baker.js';
import {
  AUDIO_PACK,
  SOUNDTRACK_LICENSE_NOTICE,
  SOUNDTRACK_16,
  resolveContextualMusicTrack,
  MultiChannelAudioEngine,
  audio,
  selectBestBrowserVoice,
  attachTimbreToUtterance
} from '../game/audio.js';
import {
  DILEMMA_EVENTS,
  STORY_ARC_CHAINS,
  pickNextTriggeredDilemma,
  formatChoiceEffectsPreview,
  buildChoicePreview,
  hasRequiredStoryFlag
} from '../game/events-deck.js';
import {
  createInitialLogisticsState,
  orderBlackBannerMuster,
  tickLogisticsHourly,
  tickLogisticsDaily,
  switchOutfit,
  computeMarchSpeedKmDay
} from '../game/logistics.js';
import {
  createInitialEconomyState,
  getTotalDomainPopulation,
  computeReservistLaborPenalty,
  recalculateBudgetProjection,
  tickEconomyWeekly
} from '../game/economy.js';
import { GameSimulation, CAMPAIGN_ENDINGS } from '../game/engine-core.js';
import { TacticalBattleEngine, mapLocationToTacticalSpec } from '../game/tactical-battle.js';
import { RoleplayEngine } from '../game/roleplay-engine.js';
import { storyCardBridge, chunkCardText, getCardExcerpt } from '../game/story-card-bridge.js';
import { renderEntityChronicleHistoryHTML, getRelatedChronicleChapters } from '../game/ui/chronicle-history.js';
import {
  MASTERY_MATRIX_1000,
  EARNED_TRAITS_220,
  COMPANY_VETERAN_HONOURS,
  searchMasteryNodes,
  computeActiveSkillModifiers
} from '../game/skill-matrix.js';
import {
  createInitialDynastyState,
  COURTSHIP_CANDIDATES,
  validateCourtshipEligibility,
  draftMarriageContract,
  hostRoyalWeddingEvent,
  setMunicipalOrdinance
} from '../game/dynasty-romance.js';
import {
  getGeminiBridgeStatus,
  generateCognitiveResponse,
  buildCognitivePromptPacket,
  assembleCognitiveContextPacket,
  validateCognitiveResponsePayload,
  configureGeminiBridge,
  filterKnownEventsForNPC,
  synthesizeOfflineDialogue,
  testLiveAiAndVoiceConnection,
  saveAIEngineSettings,
  getAIEngineSettings
} from '../game/gemini-bridge.js';
import {
  SAVE_SCHEMA_VERSION,
  AUTONOMOUS_AGENT_PROFILES,
  INITIAL_DIRECTED_EDGES,
  getDirectedRelationship,
  recordDirectedRelationshipDelta,
  queueEpistemicEvent,
  getNpcEpistemicView,
  writeNpcEpisodicMemory,
  validateSimulationInvariants
} from '../game/living-realm.js';
import {
  DYNASTIES_AND_HOUSES,
  POLITY_INSTITUTIONS,
  CHARACTER_LINEAGE_MAP,
  POLITICAL_ARCHIVE_CARDS,
  getHouseById,
  getPolityHouses,
  getPolityInstitutions,
  getCharacterPoliticalProfile,
  getCharacterKinLinks
} from '../game/political-registry.js';
import {
  CHRONICLE_BOOK_META,
  CHRONICLE_BOOK_PARTS,
  CHRONICLE_BOOK_CHAPTERS,
  CHRONICLE_DRAMATIS_PERSONAE,
  CHRONICLE_CONTINENTAL_GAZETTEER,
  CHRONICLE_SURVEY_SECTORS,
  HISTORICAL_MILESTONES_CODEX,
  DOMAIN_AND_CONTINENTAL_LANDMARKS,
  getChronicleChapter,
  searchChronicleChapters,
  searchDramatisPersonae,
  getChronicleContextForEntity,
  getChronicleBookStats
} from '../game/chronicle-book.js';
import { ALL_COGNITIVE_NPCS, SUPPLEMENTAL_COGNITIVE_NPCS, REGIONAL_LEADERS_12, VOICE_PROFILES, VOICE_CAST_POOLS, FEMALE_CHARACTER_IDS, getFullCharacterProfile } from '../game/npc-dossiers.js';
import {
  server,
  getApiAuthToken,
  isAllowedLlmBaseUrl,
  ALLOWED_CLOUD_LLM_HOSTS,
  normalizeOpenAIBaseUrl,
  safeParseJsonText,
  queryProvidersWithFailover,
  resolveTtsVoiceForCharacter,
  synthesizeSpeechWithFailover,
  resetSmartCooldowns,
  isAiPolicyRefusal,
  OPENROUTER_FREE_MODELS
} from '../server.mjs';
import {
  splitProseSegments,
  chunkSpeechText,
  stripMarkdownForSpeech,
  TTS_PROVIDER_CHOICES
} from '../game/voice-narrator.js';
import {
  AI_ENGINE_PRESETS,
  OPENROUTER_FREE_MODEL_CHOICES
} from '../game/gemini-bridge.js';
import { CognitiveNPCBrain } from '../game/npc-brain.js';
import { selectSettlementPresence } from '../game/selectors/world-intelligence.js';
import { validateAndExecuteAIActions } from '../game/ai-action-validator.js';
import { computeResponsiveZoomLimits, MAP_LENSES } from '../game/map-renderer.js';
import {
  ALL_18_CANON_JPG_CODEX,
  ALL_77_CANON_JPG_CODEX,
  NEW_20_CHARACTER_ART_CODEX,
  ALL_97_CANON_JPG_CODEX,
  NEW_50_LOCATION_ART_CODEX,
  ALL_147_CANON_JPG_CODEX,
  NEW_28_CHARACTER_ART_CODEX,
  NEW_1_FACTION_ART_CODEX,
  NEW_62_LOCATION_ART_CODEX,
  ALL_238_CANON_JPG_CODEX,
  BOTTOM_DOCK,
  LEFT_DRAWERS,
  renderDrawerContent,
  renderSettlementHubHTML,
  renderLocationBrowserPanelHTML,
  renderChronicleBookModalHTML,
  renderBattleAftermathModalHTML,
  renderOverlandSiegeModalHTML,
  renderAISettingsModalHTML
} from '../game/ui-hud.js';

test('1. Organized Artwork Manifest & All 240 Original Artworks + 77 Derived WebPs Exist and Are Used in UI Codex', () => {
  const manifest = JSON.parse(fs.readFileSync('assets/art/manifest.json', 'utf8'));
  const entries = [
    ...Object.values(manifest.characters || {}),
    ...Object.values(manifest.locations || {}),
    ...Object.values(manifest.factions || {})
  ];
  assert.equal(entries.length, 240, 'Expected all 240 original artworks (108 char + 123 loc + 9 fac)');
  let webpCount = 0;
  for (const item of entries) {
    assert.ok(fs.existsSync(item.path), `Missing artwork file: ${item.path}`);
    assert.ok(item.path.startsWith('assets/art/'), `Artwork must live inside assets/art/: ${item.path}`);
    if (item.webp) {
      assert.ok(fs.existsSync(item.webp), `Missing WebP variant: ${item.webp}`);
      webpCount++;
    }
  }
  assert.equal(webpCount, 77, 'Expected 77 derived WebP variants (58 portrait thumbs + 11 location + 8 faction)');
  const assetPaths = [
    ...Object.values(ART_ASSETS.characters),
    ...Object.values(ART_ASSETS.locations),
    ...Object.values(ART_ASSETS.factions)
  ];
  assert.equal(assetPaths.length, 61, 'Expected all 61 current UI artwork entries');
  for (const rel of assetPaths) {
    const clean = rel.replace(/^\.\//, '');
    assert.ok(fs.existsSync(clean), `ART_ASSETS entry missing on disk: ${clean}`);
  }
  assert.equal(ALL_18_CANON_JPG_CODEX.length, 52, 'UI core codex showcases 52 core JPG artworks');
  assert.equal(ALL_77_CANON_JPG_CODEX.length, 77, 'UI Complete Illustrated Codex showcases all 77 JPG artworks');
});

test('2. Verified Canon Hard-Locks (Aurevannis Capital, Neutral Clock, Day 1 200/1000 Cadre, Survey, POPs)', () => {
  assert.equal(STORY_CARDS.length, 10, 'Exactly 10 canonical Core Story Cards');
  assert.equal(CANON_ANCHORS.domainAreaKm2, 18240);
  assert.equal(CANON_ANCHORS.domainFrontierKm, 565);
  assert.equal(CANON_ANCHORS.domainResidents, 31600);
  assert.equal(CANON_ANCHORS.blackBannerSworn, 1000);
  assert.equal(CANON_ANCHORS.blackBannerCentralCadre, 200);
  assert.equal(CANON_ANCHORS.electorRecognitionThreshold, 4);
  assert.equal(CANON_ANCHORS.electorTotal, 7);

  // Darius Varkhan capital is Aurevannis everywhere (never Ashenspire)
  const ashenPolity = POLITIES.find(p => p.id === 'ashen');
  assert.equal(ashenPolity.capital, 'Aurevannis');
  const darius = CANON_CHARACTERS.find(c => c.id === 'darius_varkhan');
  assert.ok(darius.startSummary.includes('Aurevannis'));
  assert.ok(!darius.startSummary.includes('Ashenspire'));

  // Day 1 starts at Blackthorne Keep with 200 / 1000 active central cadre and neutral Campaign Day 1 clock
  const sim = new GameSimulation();
  assert.equal(sim.state.logistics.playerParty.locationId, 'blackthorne_keep');
  assert.equal(sim.state.logistics.blackBanner.mobilizedStrength, 200, 'Day 1 active Black Banner must be 200 central cadre');
  assert.equal(sim.state.logistics.blackBanner.totalSworn, 1000);
  const dateReadout = sim.getFormattedDate();
  assert.equal(dateReadout, 'Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)');
  assert.ok(!dateReadout.includes('842 AC') && !dateReadout.includes('Frostveil'));

  const openingQuest = sim.state.quests.find(q => q.id === 'q_opening_couriers');
  assert.equal(openingQuest.status, 'active', 'Day 1 starts before Valedorn courier arrives');

  // Exact 31,600 POP sum across 10 strata
  const econ = createInitialEconomyState();
  assert.equal(econ.pops.length, 10);
  assert.equal(getTotalDomainPopulation(econ), 31600);
  assert.equal(econ.treasurySM, 38500);
  assert.equal(econ.grainStoresT, 1900);

  // 36 commodities (18 raw + 18 crafted)
  assert.equal(COMMODITIES.raw.length, 18);
  assert.equal(COMMODITIES.crafted.length, 18);

  // Seven living empires + Valedorn + Garamov Domain + eastern polities
  assert.ok(POLITIES.length >= 10);
  assert.ok(CANON_SETTLEMENTS.length >= 20);
});

test('2A. Peak-presence profiles are wired into grounded gameplay and remain strictly non-supernatural', () => {
  assert.equal(Object.keys(PEAK_WORLD_PRESENCE_PROFILES).length, 25);
  for (const profile of Object.values(PEAK_WORLD_PRESENCE_PROFILES)) {
    assert.equal(profile.descriptors.length, 5, profile.id + ' must define five descriptors');
    assert.ok(profile.descriptors.every(word => word.startsWith('Peak ')), profile.id + ' descriptor prefix');
    assert.ok(profile.groundedExpression.length > 40, profile.id + ' grounded interpretation');
  }
  assert.deepEqual(getPeakWorldPresence('Night\'s Crown').descriptors, ['Peak Towering', 'Peak Majestic', 'Peak Frozen', 'Peak Breathtaking', 'Peak Dominant']);
  assert.equal(getPeakWorldPresence('frostgate').id, 'frostgate_citadel');
  assert.match(ELDAR_SOVEREIGN_AI_CONTEXT, /THE WORLD IS STRICTLY NON-SUPERNATURAL/);
  assert.match(ELDAR_SOVEREIGN_AI_CONTEXT, /never as confirmed supernatural facts/);
  assert.match(ELDAR_SOVEREIGN_AI_CONTEXT, /GLOBAL PEAK PRESENCE REGISTER/);
  assert.equal(ELDAR_FORMATIVE_BETRAYALS.length, 10);
  assert.equal(new Set(ELDAR_FORMATIVE_BETRAYALS.map(item => item.id)).size, 10);
  for (const label of ['The Trusted Friend', 'The Abandoned Promise', 'The Stolen Achievement', 'The Family Disappointment', "The Mentor's Betrayal", 'The Loyalty Test', 'The Unanswered Call', 'The False Accusation', 'The Lost Brotherhood', 'The Unforgiven Mistake']) assert.ok(ELDAR_FORMATIVE_BETRAYAL_CONTEXT.includes(label), label + ' must be canonical');

  const eldar = CANON_CHARACTERS.find(character => character.id === 'eldar_garamov');
  assert.ok(eldar.presenceDescriptors.includes('Peak Godlike'));
  assert.equal(eldar.attributes.honour, 100);
  assert.equal(eldar.personality.cynicism, 0);
  assert.equal(eldar.personality.paranoia, 0);
  assert.equal(eldar.formativeBetrayals.length, 10);
  assert.equal(eldar.attributes.intelligence, 100);
  assert.equal(createInitialEconomyState().treasuryPresenceProfileId, 'garamov_treasury');
  assert.ok(createInitialEconomyState().treasuryPresenceDescriptors.includes('Peak Substantial'));
  const dynastyState = createInitialDynastyState();
  assert.equal(dynastyState.housePresenceProfileId, 'house_garamov');
  assert.equal(dynastyState.householdPresenceProfileId, 'garamov_household');
  assert.ok(dynastyState.householdPresenceDescriptors.includes('Peak Distinguished'));
  for (const sector of DOMAIN_SURVEY_REGISTRY.sectors) assert.equal(sector.presenceDescriptors.length, 5, sector.id + ' survey sector profile');
  assert.ok(DOMAIN_SURVEY_REGISTRY.sectors.find(sector => sector.id === 'crown_of_night').relatedPresenceProfiles.some(profile => profile.id === 'nights_crown'));

  const logisticsState = createInitialLogisticsState();
  assert.equal(logisticsState.blackBanner.presenceProfileId, 'the_black_banner');
  assert.ok(logisticsState.blackBanner.presenceDescriptors.includes('Peak Peerless'));
  assert.equal(logisticsState.domainForces.presenceProfileId, 'garamov_military');
  assert.ok(logisticsState.domainForces.presenceDescriptors.includes('Peak Professional'));

  const domain = POLITIES.find(polity => polity.id === 'garamov_domain');
  assert.ok(domain.presenceDescriptors.includes('Peak Majestic'));
  assert.ok(domain.relatedPresenceProfiles.some(profile => profile.id === 'garamov_treasury'));
  assert.ok(CANON_SETTLEMENTS.find(item => item.id === 'blackthorne_keep').presenceDescriptors.includes('Peak Magnificent'));
  assert.ok(CANON_SETTLEMENTS.find(item => item.id === 'frostgate_outer_hall').relatedPresenceProfiles.some(profile => profile.id === 'frostgate_exchange_yard'));
  for (const id of ['blackthorne_keep', 'blackthorne_ward', 'frostgate', 'frostgate_outer_hall', 'widows_notch', 'greybridge']) {
    assert.ok(GAZETTEER_LOCATIONS.find(item => item.id === id).presenceDescriptors.length > 0, id + ' must expose the world presence profile');
  }
  assert.ok(STORY_CARDS[0].presenceDescriptors.includes('Peak Godlike'));
  assert.ok(STORY_CARDS[1].presenceDescriptors.includes('Peak Majestic'));
  assert.ok(STORY_CARDS[2].presenceDescriptors.includes('Peak Elite'));

  const extended = JSON.parse(fs.readFileSync('adventure-USN2mtkSgpdm-story-cards-548.json', 'utf8'));
  assert.equal(extended.length, 1015);
  for (const [index, id] of [[0, 'garamov_domain'], [309, 'the_black_banner'], [547, 'eldar_garamov'], [967, 'nights_crown'], [982, 'the_black_banner']]) {
    assert.ok(extended[index].value.includes('[PEAK PRESENCE: ' + id + ']'));
  }
});

test('3. 24,000-Location TypedArray World Manifest (< 5 MB RAM, 512 Spatial Chunks)', () => {
  const world = generateWorldScaleManifest(8420914);
  assert.equal(world.width, WORLD_WIDTH);
  assert.equal(world.height, WORLD_HEIGHT);
  assert.equal(world.totalLocations, TOTAL_LOCATIONS);
  assert.equal(world.totalLocations, 24000);
  assert.equal(world.chunks.length, CHUNKS_X * CHUNKS_Y);
  assert.equal(world.chunks.length, 512);
  assert.ok(world.estimatedBytes < 5_000_000, `Expected < 5 MB TypedArray RAM, got ${world.estimatedBytes}`);
  assert.equal(world.garamovSurvey.vertices.length, 121, '121 principal boundary pillars');
  assert.equal(world.garamovSurvey.watchStations.length, 31, '31 watch stations (11 signal towers + 20 seasonal posts)');
  assert.equal(typeof world.findNearestLocation, 'function', 'world manifest must expose findNearestLocation');
  const btLocId = world.locIdBySettlementId.get('blackthorne_keep');
  assert.ok(btLocId >= 0);
  const nearestBt = world.findNearestLocation(world.locX[btLocId], world.locY[btLocId]);
  assert.equal(nearestBt, btLocId, 'findNearestLocation at exact Blackthorne Keep coordinates must return its locId');
  assert.equal(world.findNearestLocation(NaN, 100), -1, 'findNearestLocation must reject non-finite coordinates');
});

test('4. A* Route Graph Enforces Closed-Frontier Law & Sealed Widow\'s Notch Track', () => {
  const graph = new ProvinceGraph();

  // Unauthorized Garam Imperial force CANNOT route into Blackthorne Keep
  const blocked = graph.findPath('rimegard', 'blackthorne_keep', {
    polityId: 'garam_empire',
    hasDomainPermit: false,
    forceViolation: false
  });
  assert.equal(blocked, null, 'Unauthorized foreign party must be blocked by Closed-Frontier Law');

  // Permitted envoy CAN route into Blackthorne Keep without violation
  const permitted = graph.findPath('rimegard', 'blackthorne_keep', {
    polityId: 'garam_empire',
    hasDomainPermit: true,
    forceViolation: false
  });
  assert.ok(permitted && permitted.path.length >= 2);
  assert.equal(permitted.violatesClosedFrontier, false);

  // Forced incursion is flagged as a Closed-Frontier violation
  const incursion = graph.findPath('rimegard', 'blackthorne_keep', {
    polityId: 'garam_empire',
    hasDomainPermit: false,
    forceViolation: true
  });
  assert.ok(incursion && incursion.path.length >= 2);
  assert.equal(incursion.violatesClosedFrontier, true);

  // Widow's Notch Track is permanently condemned/sealed
  const sealedEdges = ROUTE_EDGES.filter(e => e.sealed);
  assert.ok(sealedEdges.length >= 1, 'Condemned Widow\'s Notch Track must exist and be sealed');
});

test('5. Logistics: Day 1 200-Man Cadre, 24h/72h/7d Muster Timers, March Physics & 3-Outfit Paper-Doll', () => {
  const logistics = createInitialLogisticsState();
  const economy = createInitialEconomyState();

  assert.equal(logistics.blackBanner.mobilizedStrength, 200, 'Day 1 starts at 200 central cadre');

  // 24h muster reaches 420 mobilized
  orderBlackBannerMuster(logistics, '24h');
  for (let h = 0; h < 24; h++) tickLogisticsHourly(logistics);
  assert.equal(logistics.blackBanner.mobilizedStrength, 420);

  // 72h muster reaches 650 mobilized
  orderBlackBannerMuster(logistics, '72h');
  for (let h = 0; h < 72; h++) tickLogisticsHourly(logistics);
  assert.equal(logistics.blackBanner.mobilizedStrength, 650);

  // 7d muster reaches 800 mobilized
  orderBlackBannerMuster(logistics, '7d');
  for (let h = 0; h < 168; h++) tickLogisticsHourly(logistics);
  assert.equal(logistics.blackBanner.mobilizedStrength, 800);

  // Stand down returns to 200 central cadre
  orderBlackBannerMuster(logistics, 'stand_down');
  assert.equal(logistics.blackBanner.mobilizedStrength, 200);

  // Daily consumption draws grain & fodder
  const grainBefore = economy.grainStoresT;
  tickLogisticsDaily(logistics, economy, true, true);
  assert.ok(economy.grainStoresT < grainBefore, 'Daily army tick must consume grain');

  // Winter mountain speed is slower than clear lowland speed
  const clearSpeed = computeMarchSpeedKmDay(logistics, false, false);
  const winterMtnSpeed = computeMarchSpeedKmDay(logistics, true, true);
  assert.ok(winterMtnSpeed < clearSpeed, 'Winter alpine march must be slower than clear lowland march');

  // 3-Outfit Paper-Doll switching
  switchOutfit(logistics, 'court_regalia');
  assert.equal(logistics.equipment.activeOutfit, 'court_regalia');
  switchOutfit(logistics, 'winter_cloak');
  assert.equal(logistics.equipment.activeOutfit, 'winter_cloak');
  switchOutfit(logistics, 'war_harness');
  assert.equal(logistics.equipment.activeOutfit, 'war_harness');
});

test('6. Pure-2D Tactical War-Table: Terrain, Orders & Encircled Starvation Debuff', () => {
  const battle = new TacticalBattleEngine({
    scenarioId: 'blackfen_bridge',
    playerStrength: 420,
    enemyEncircled: true
  });

  // Tile codes: 1 = deep_mud, 3 = stone_bridge
  let hasBridge = false;
  let hasMud = false;
  for (let i = 0; i < battle.terrain.length; i++) {
    if (battle.terrain[i] === 3) hasBridge = true;
    if (battle.terrain[i] === 1) hasMud = true;
  }
  assert.ok(hasBridge && hasMud, 'Blackfen Causeway must have stone bridge (3) and marsh mud (1) tiles');

  battle.startBattle();
  battle.selectDivision(1);
  battle.issueOrder('F5'); // Shieldwall
  battle.selectDivision(0);
  battle.issueOrder('F3'); // Charge

  // Run up to 120 simulated seconds at fixed 0.05s dt
  for (let i = 0; i < 2400 && battle.phase === 'active'; i++) {
    battle.step(0.05);
  }
  assert.ok(battle.phase === 'victory' || battle.phase === 'defeat', `Battle should resolve cleanly, got ${battle.phase}`);
  assert.equal(battle.phase, 'victory', 'Black Banner should decisively defeat an encircled force on Blackfen Causeway');
  assert.ok(battle.aftermath && typeof battle.aftermath.playerLosses === 'number');
});

test('7. Cognitive NPC Anti-Loop Topic Registry & Story Card #2 Confrontation', () => {
  const sim = new GameSimulation();
  const rp = new RoleplayEngine(sim);

  const parley = rp.openParley('aliya_jamiyeva');
  assert.equal(parley.availableTopics.length, 5);

  // Resolving a topic permanently removes it from availableTopics (anti-loop guarantee)
  const res = rp.resolveStanceChoice('aliya_jamiyeva', 'topic_compact', 'sovereign_law');
  assert.equal(res.remainingTopics.length, 4);
  assert.ok(!res.remainingTopics.some(t => t.id === 'topic_compact'));

  // Present Story Card #2 (Great Garamov Survey)
  const ev1 = rp.presentEvidenceCard('aliya_jamiyeva', 2);
  assert.ok(ev1 && !ev1.alreadyPresented);
  assert.ok(ev1.reply.includes('565-kilometre') || ev1.reply.includes('121-pillar'));

  // Duplicate presentation returns alreadyPresented: true instead of farming infinite standing
  const ev2 = rp.presentEvidenceCard('aliya_jamiyeva', 2);
  assert.equal(ev2.alreadyPresented, true);
});

test('8. 3-Tier Portrait Fallback Chain (Local JPG -> GitHub Pages SVG with Fallback -> Heraldic SVG)', () => {
  // Tier 1: Mapped local JPG (Eldar Garamov + Darius Varkhan)
  const eldar = CANON_CHARACTERS.find(c => c.id === 'eldar_garamov');
  assert.equal(getPortraitTier(eldar), 1);
  const tier1Html = getCharacterPortraitMarkup(eldar);
  assert.ok(tier1Html.includes(formatArtUrl(ART_ASSETS.characters.eldar)));
  assert.ok(tier1Html.includes('data-portrait-tier="1"'));

  const darius = CANON_CHARACTERS.find(c => c.id === 'darius_varkhan');
  assert.equal(getPortraitTier(darius), 1);
  assert.ok(getCharacterPortraitMarkup(darius).includes('assets/art/characters/darius-varkhan.jpg'));

  // Tier 1: Claimants & regional lords now resolve cleanly from official assets/art/characters/*.jpg
  for (const cid of ['edric_aldricson', 'roderic_vael', 'maerwynn_solmere', 'elsbeth_goldmere', 'oswin_ironholt', 'mirelle_ashcombe', 'cedric_ashbourne']) {
    const ch = CANON_CHARACTERS.find(c => c.id === cid);
    assert.ok(ch, `Missing canon character: ${cid}`);
    assert.equal(getPortraitTier(ch), 1, `${cid} must use Tier 1 official assets/art/characters/*.jpg portrait`);
    assert.ok(getCharacterPortraitMarkup(ch).includes('assets/art/characters/'));
  }

  // Tier 1 check for Lady Evelia Rosethorne (now wired to her dedicated canonical JPG)
  const evelia = CANON_CHARACTERS.find(c => c.id === 'evelia_rosethorne');
  assert.equal(getPortraitTier(evelia), 1);
  assert.ok(getCharacterPortraitMarkup(evelia).includes('Lady Evelia Rosethorne'));

  // Generation III Zero-Legacy-SVG Contract: Partial character stub without .art auto-resolves to Tier-1 assets/art/characters/* (NEVER assets/character-portraits/*.svg)
  const unmappedWithCard = { ...evelia, art: null };
  assert.equal(getPortraitTier(unmappedWithCard), 1);
  const resolvedStubHtml = getCharacterPortraitMarkup(unmappedWithCard);
  assert.ok(!resolvedStubHtml.includes('character-portraits'), 'Gameplay must never load legacy assets/character-portraits/*.svg');
  assert.ok(resolvedStubHtml.includes('data-portrait-tier="1"'));
  assert.ok(resolvedStubHtml.includes('Lady Evelia Rosethorne'));

  // Tier 3: Arbitrary procedural minor lord with no JPG and no cardId falls back directly to generateHeraldicPortraitSVG()
  const minor = { name: 'Captain Vorn of Greybridge', polityId: 'garamov' };
  assert.equal(getPortraitTier(minor), 3);
  const tier3Html = getCharacterPortraitMarkup(minor);
  assert.ok(tier3Html.startsWith('<svg'));
  assert.equal(tier3Html, generateHeraldicPortraitSVG(minor));
});

test('9. Full 1,015-Card Story Card Ingestion, Survey Pillar/Gateway Indexing & Search', () => {
  const raw548 = JSON.parse(fs.readFileSync('adventure-USN2mtkSgpdm-story-cards-548.json', 'utf8'));
  assert.equal(raw548.length, 1015);
  const count = storyCardBridge.ingestArray(raw548);
  assert.equal(count, 1015);
  assert.equal(storyCardBridge.extendedCount, 1015);
  assert.equal(storyCardBridge.totalCount, 1025, '10 Constitutional Core + 1,015 Extended Story Cards');

  // Verify survey pillars (P-001) and gateways (G-01) and character matching
  const p001 = storyCardBridge.getSurveyMarkerCard('P-001');
  assert.ok(p001 && p001.title.includes('P-001'), 'Must index principal boundary pillar P-001');
  const g01 = storyCardBridge.getSurveyMarkerCard('G-01');
  assert.ok(g01 && (g01.title.includes('G-01') || g01.keys.includes('G-01')), 'Must index frontier gateway G-01');

  const rovanCards = storyCardBridge.getCardsForEntity('Rovan III', 8);
  assert.ok(rovanCards.length >= 2, 'Must retrieve relevant Story Cards for King Rovan III');
});

test('10. 1,000-Node Grounded Mastery Matrix (10 × 10 × 10), 220 Earned Traits & Node Unlock', () => {
  assert.equal(MASTERY_MATRIX_1000.length, 1000, 'Exact 1,000 grounded skill nodes');
  assert.equal(EARNED_TRAITS_220.length, 220, 'Exact 220 action-earned Rank I-V traits');
  assert.equal(COMPANY_VETERAN_HONOURS.length, 5, 'Exact 5 Black Banner company veteran honours');

  const capstones = searchMasteryNodes({ onlyCapstones: true });
  assert.equal(capstones.length, 100, '10 disciplines × 10 branches = 100 Rank X Capstones');

  const sim = new GameSimulation();
  const targetNode = MASTERY_MATRIX_1000.find(n => !sim.state.skills.unlockedNodes.includes(n.id));
  const beforeCount = sim.state.skills.unlockedNodes.length;
  sim.enqueueCommand({ type: 'UNLOCK_SKILL_NODE', nodeId: targetNode.id });
  sim.flushCommandQueue();
  assert.equal(sim.state.skills.unlockedNodes.length, beforeCount + 1);

  const mods = computeActiveSkillModifiers(sim.state.skills.unlockedNodes);
  assert.ok(Object.keys(mods).length >= 1);
});

test('11. Dynasty, Consenting-Adult Courtship, Marriage Contracts, Royal Weddings & Hard Guardrails', () => {
  // Hard block on 14-year-old minor Evelia Rosethorne
  const minorCheck = validateCourtshipEligibility('evelia_rosethorne');
  assert.equal(minorCheck.eligible, false);
  assert.ok(minorCheck.reason.includes('Hard Guardrail'));

  // Hard block on close kin Serella and Cassian Garamov
  assert.equal(validateCourtshipEligibility('serella_garamov').eligible, false);
  assert.equal(validateCourtshipEligibility('cassian_garamov').eligible, false);

  // Eligible consenting adult contract
  const adultCheck = validateCourtshipEligibility('lyra_vayne');
  assert.equal(adultCheck.eligible, true);

  const sim = new GameSimulation();
  const contractRes = draftMarriageContract(sim, 'lyra_vayne');
  assert.equal(contractRes.ok, true);
  assert.equal(sim.state.dynasty.activeContracts.length, 1);

  // Royal Wedding with 200-man Black Banner central cadre on duty succeeds securely
  const weddingRes = hostRoyalWeddingEvent(sim, { tier: 'standard' });
  assert.equal(weddingRes.ok, true);
  assert.equal(weddingRes.infiltrationBlocked, true, '200-man central cadre must block banquet infiltration');

  // Municipal ordinance toggle
  const ordRes = setMunicipalOrdinance(sim, 'prohibition');
  assert.equal(ordRes.ok, true);
  assert.equal(sim.state.dynasty.municipalOrdinance.mode, 'prohibition');
});

test('12. Cognitive Dialogue Bridge Operates 100% Free & Offline by Default', async () => {
  const status = getGeminiBridgeStatus();
  assert.equal(status.onlineConfigured, false);
  assert.ok(status.label.includes('100% Offline'));

  const character = CANON_CHARACTERS.find(c => c.id === 'rovan_iii');
  const result = await generateCognitiveResponse({
    character,
    record: { trust: 38, standing: 52, deterrence: 74, memories: [] },
    stance: { id: 'sovereign_law', label: 'Sovereign Law' },
    topic: { id: 'topic_compact', label: 'The 565 km Closed Frontier' },
    worldStateSummary: { day: 1, bannerMobilized: 200, electorVotes: 1 },
    coreCards: STORY_CARDS.slice(0, 3),
    extendedCards: storyCardBridge.getCardsForEntity('Rovan III', 3),
    baselineReply: '"Frostgate stands on our border, Cousin," Rovan says.'
  });
  assert.equal(result.source, 'offline_cognitive_engine');
  assert.ok(result.reply.includes('Frostgate'));
});

test('13. Headless 365-Day Simulation Stress Test (8,760 Hourly Ticks + Snapshot Round-Trip)', () => {
  const sim = new GameSimulation({ seed: 8420914 });

  // Activate Aliya auto-grain & Cedric auto-patrol delegation
  sim.enqueueCommand({ type: 'TOGGLE_DELEGATION', key: 'aliyaAutoGrain', value: true });
  sim.enqueueCommand({ type: 'TOGGLE_DELEGATION', key: 'cedricAutoPatrol', value: true });
  sim.flushCommandQueue();

  // Run 365 full days (8,760 hourly ticks)
  for (let h = 0; h < 365 * 24; h++) {
    sim.stepHour();
  }

  assert.equal(sim.state.meta.totalDaysElapsed, 365, '365 full days elapsed');
  assert.ok(sim.state.chronicleLog.length > 5, 'Autonomous world events and couriers logged over 365 days');
  assert.ok(Number.isFinite(sim.state.economy.treasurySM), 'Treasury must remain finite');
  assert.ok(Number.isFinite(sim.state.economy.grainStoresT), 'Grain stores must remain finite');
  assert.ok(Number.isFinite(sim.state.morality.stress), 'Stress must remain finite');

  const totalPop = getTotalDomainPopulation(sim.state.economy);
  assert.ok(Number.isFinite(totalPop) && totalPop > 20000 && totalPop < 50000, `POPs stayed bounded: ${totalPop}`);

  // Snapshot export/import exact round-trip
  const exported = sim.exportSnapshot();
  const restored = new GameSimulation();
  restored.importSnapshot(exported);
  assert.equal(restored.state.meta.totalDaysElapsed, sim.state.meta.totalDaysElapsed);
  assert.equal(restored.state.economy.treasurySM, sim.state.economy.treasurySM);
  assert.equal(restored.state.chronicleLog.length, sim.state.chronicleLog.length);
});

test('14. Stage A: Zero Root Bloat, 95+ Tier-2 SVG Portraits, Baked 2D Textures/Sprites & Pre-Baked Voice/Ambience/SFX Pack', () => {
  // 1. Zero loose root JPGs or duplicate root PDF
  const rootEntries = fs.readdirSync('.');
  const looseRootJpgs = rootEntries.filter(f => f.toLowerCase().endsWith('.jpg'));
  assert.equal(looseRootJpgs.length, 0, `Expected 0 loose .jpg files in root, found: ${looseRootJpgs.join(', ')}`);
  assert.ok(!fs.existsSync('The Black Warrant — 2D Game Architecture & Execution Plan.pdf'), 'Duplicate root PDF must be removed');

  // 2. All 95 numbered Tier-2 SVG portraits exist on disk so Tier 2 never 404s
  for (let id = 1; id <= 95; id++) {
    assert.ok(fs.existsSync(`assets/character-portraits/${id}.svg`), `Missing Tier-2 SVG portrait: assets/character-portraits/${id}.svg`);
  }

  // 3. Baked 2D seamless textures (6 PNG + 6 WebP + manifest)
  const texManifest = JSON.parse(fs.readFileSync('assets/textures/manifest.json', 'utf8'));
  const texList = Object.values(texManifest.textures || {});
  assert.equal(texList.length, 6);
  for (const t of texList) {
    assert.ok(fs.existsSync(t.png), `Missing texture PNG: ${t.png}`);
    assert.ok(fs.existsSync(t.webp), `Missing texture WebP: ${t.webp}`);
  }
  assert.equal(Object.keys(BAKED_TEXTURE_PATHS).length, 6);

  // 4. Baked 2D transparent map & UI sprites (22 SVGs + manifest)
  const spriteManifest = JSON.parse(fs.readFileSync('assets/sprites/manifest.json', 'utf8'));
  const spriteList = Object.values(spriteManifest.sprites || {});
  assert.equal(spriteList.length, 22);
  for (const s of spriteList) {
    const p = s.svg || s.path;
    assert.ok(fs.existsSync(p), `Missing baked 2D sprite: ${p}`);
  }
  assert.equal(Object.keys(BAKED_SPRITE_PATHS).length, 12);

  // 5. Baked voice acting, seasonal ambience & foley SFX pack
  const audioManifest = JSON.parse(fs.readFileSync('assets/audio/manifest.json', 'utf8'));
  const voiceList = Object.values(audioManifest.voices || {});
  const ambienceList = Object.values(audioManifest.ambience || {});
  const sfxList = Object.values(audioManifest.sfx || {});
  assert.equal(voiceList.length, 11);
  assert.equal(ambienceList.length, 3);
  assert.equal(sfxList.length, 6);
  for (const v of voiceList) assert.ok(fs.existsSync(v.path), `Missing voice file: ${v.path}`);
  for (const a of ambienceList) assert.ok(fs.existsSync(a.path), `Missing ambience file: ${a.path}`);
  for (const s of sfxList) assert.ok(fs.existsSync(s.path), `Missing sfx file: ${s.path}`);
  assert.equal(Object.keys(AUDIO_PACK.voices).length, 11);
});

test('15. Stage B: Studio-Grade 2D Cartography (38-Island Skeld Archipelago, Analytical NW Hillshading, 24-Bit RGB Picking & Cubic Bezier Routes)', () => {
  assert.ok(SKELD_ARCHIPELAGO_ISLANDS.length >= 35, `Expected >= 35 Skeld islands, got ${SKELD_ARCHIPELAGO_ISLANDS.length}`);
  assert.ok(MAJOR_RIVERS.length >= 5, `Expected >= 5 major river/delta channels, got ${MAJOR_RIVERS.length}`);

  // 24-bit RGB Color-ID round-trip across 24,000 baronies
  for (const testId of [0, 1, 19, 420, 12345, 23999]) {
    const { r, g, b } = encodeLocationIdToRGB(testId);
    assert.equal(decodeRGBToLocationId(r, g, b), testId);
  }
  assert.equal(decodeRGBToLocationId(0, 0, 0), -1);

  // Analytical 315-degree NW hillshading produces bounded [0..1] relief around Night's Crown (5700, 3100)
  const world = generateWorldScaleManifest(8420914);
  const baker = new TerrainChunkBaker(world);
  const nwSlopeLight = computeAnalyticalHillshade(5580, 2980, 42);
  const seSlopeLight = computeAnalyticalHillshade(5820, 3220, 42);
  assert.ok(nwSlopeLight >= 0 && nwSlopeLight <= 1 && seSlopeLight >= 0 && seSlopeLight <= 1);
  assert.notEqual(nwSlopeLight, seSlopeLight, 'Analytical 315° hillshading must differentiate NW vs SE alpine slopes');

  // O(1) 24-bit RGB Color-ID lookup at Blackthorne Keep coordinates (5640, 3150)
  const pickedLocId = baker.lookupLocationIdAtWorld(5640, 3150);
  assert.ok(pickedLocId >= 0 && pickedLocId < TOTAL_LOCATIONS, `Expected valid location ID at Blackthorne Keep, got ${pickedLocId}`);

  // Cubic Bezier curved road control points are non-collinear
  const graph = new ProvinceGraph();
  const sampleEdge = ROUTE_EDGES[0];
  const curve = graph.getCurvedControlPoints(sampleEdge.from, sampleEdge.to);
  assert.ok(curve && curve.cp1 && typeof curve.cp1.x === 'number');
  const midPt = graph.sampleRoutePosition(sampleEdge.from, sampleEdge.to, 0.5);
  const aNode = graph.getNode(sampleEdge.from);
  const bNode = graph.getNode(sampleEdge.to);
  const linearMidX = (aNode.x + bNode.x) * 0.5;
  const linearMidY = (aNode.y + bNode.y) * 0.5;
  const offsetDist = Math.hypot(midPt.x - linearMidX, midPt.y - linearMidY);
  assert.ok(offsetDist > 0.5, 'Road/river edge must follow a natural cubic Bezier curve rather than a ruler-straight line');
});

test('16. 120-Location Continental Gazetteer, Keep/Ward & Outer Hall Separation', () => {
  assert.equal(CANON_SETTLEMENTS.length, 120, 'Continental gazetteer must contain exactly 120 strategic nodes');
  const ids = new Set();
  for (const s of CANON_SETTLEMENTS) {
    assert.ok(s.id && !ids.has(s.id), `Duplicate or missing location ID: ${s.id}`);
    ids.add(s.id);
    assert.ok(s.x >= 0 && s.x <= WORLD_WIDTH && s.y >= 0 && s.y <= WORLD_HEIGHT, `Out-of-bounds coords for ${s.id}`);
  }
  const keep = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const ward = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_ward');
  const outer = CANON_SETTLEMENTS.find(s => s.id === 'frostgate_outer_hall');
  assert.ok(keep && ward && keep.id !== ward.id, 'Blackthorne Keep and Blackthorne Ward must be separate nodes');
  assert.ok(outer && outer.isDomainInterior === false && outer.isOutsideBoundary === true, 'Frostgate Outer Hall must sit strictly outside Closed Frontier');
});

test('17. 190-Corridor ProvinceGraph Connectivity, Zero Orphans & Sealed Widow\'s Notch', () => {
  assert.equal(ROUTE_EDGES.length, 190, 'ProvinceGraph must contain all 190 typed transport corridors');
  const graph = new ProvinceGraph();
  for (const s of CANON_SETTLEMENTS) {
    assert.ok(graph.getNeighbors(s.id).length >= 1, `Orphan node detected: ${s.id}`);
  }
  const visited = new Set();
  const stack = ['blackthorne_keep'];
  while (stack.length) {
    const cur = stack.pop();
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const e of graph.getNeighbors(cur)) stack.push(e.target);
  }
  assert.equal(visited.size, graph.nodes.size, 'All expanded continental locations must form a connected graph');
  const visitedCanonCount = CANON_SETTLEMENTS.filter(s => visited.has(s.id)).length;
  assert.equal(visitedCanonCount, 120, 'All 120 canonical settlements must remain connected in the continental graph');

  // Widow's Notch is permanently sealed even with a Domain permit
  const sealedPath = graph.findPath('blackthorne_keep', 'widows_notch', { polityId: 'garamov_domain', hasDomainPermit: true });
  assert.equal(sealedPath, null, 'Sealed Widow\'s Notch Track must remain impassable');

  // Unauthorized Garam force CAN reach Frostgate Outer Hall (outside boundary) but CANNOT enter Frostgate Citadel or Blackthorne Keep
  const outerPath = graph.findPath('rimegard', 'frostgate_outer_hall', { polityId: 'garam', hasDomainPermit: false });
  assert.ok(outerPath && outerPath.path.length >= 2, 'Envoys without writ may still reach Frostgate Outer Hall outside boundary');
  const denied = graph.findPath('rimegard', 'frostgate', { polityId: 'garam', hasDomainPermit: false });
  assert.equal(denied, null, 'Unauthorized foreign army must be blocked at Closed Frontier');
});

test('18. Responsive Fit-to-World Viewport Math & 4-Tier LOD (411×823 Mobile & 1920×1080 Desktop)', () => {
  const mobile = computeResponsiveZoomLimits(411, 823);
  assert.ok(mobile.fitZoom < 0.03 && mobile.minZoom < mobile.fitZoom, 'Mobile 411px must allow full continent fit (< 0.03 zoom)');
  assert.ok(WORLD_WIDTH * mobile.fitZoom <= 411, '100% continent width must fit inside 411px mobile viewport');

  const desktop = computeResponsiveZoomLimits(1920, 1080);
  assert.ok(desktop.fitZoom > 0.10 && desktop.fitZoom < 0.13, 'Desktop 1920x1080 fitZoom must match ~0.11');
  assert.ok(WORLD_WIDTH * desktop.fitZoom <= 1920 && WORLD_HEIGHT * desktop.fitZoom <= 1080, '100% continent fits 1920x1080 desktop');
  assert.ok(desktop.tiers.continentalMax < desktop.tiers.regionalMax && desktop.tiers.regionalMax < desktop.tiers.localMax);
});

test('19. 138 Cognitive NPCs (72 Core + Toğrul + 15 Expanded + 6 Peak Six + 18 Blackthorne Main Cast + 12 Regional Leaders), Cassian Secret Guard & 3-Tier Memory Round-Trip', () => {
  assert.equal(CORE_CHARACTERS_72.length, 72, 'All 72 core characters preserved intact');
  assert.equal(EXPANDED_POLITICAL_CAST_15.length, 15, '15 new political characters across underrepresented realms');
  assert.equal(REGIONAL_LEADERS_12.length, 12, 'All 12 regional leaders preserved intact');
  assert.equal(ALL_COGNITIVE_NPCS.length, 139, '127 canonical characters + 12 regional leaders = 139 cognitive brains, including Master Edran Thalen, the three existing household professionals and 18 Blackthorne main-cast characters');
  const sim = new GameSimulation();
  const brain = new CognitiveNPCBrain(sim.state);

  const aliya = brain.getCharacter('aliya_jamiyeva');
  const rovan = brain.getCharacter('rovan_iii');
  const darius = brain.getCharacter('darius_varkhan');
  const cassian = brain.getCharacter('cassian_garamov');
  const edric = brain.getCharacter('edric_aldricson');
  assert.equal(aliya.traitCount, 24);
  assert.equal(edric.traitCount, 24);
  assert.notEqual(aliya.voice, rovan.voice);
  assert.notEqual(rovan.voice, darius.voice);
  assert.notEqual(edric.voice, darius.voice);
  assert.ok(cassian.coreSecret.includes('REDACTED'), 'Cassian Veiled Court secret must stay protected without verified exposure');

  // 14 turns push shortTerm (max 8) into longTermSummary + preserve episodic promises across Save/Load
  for (let i = 1; i <= 14; i++) {
    brain.recordExchange('aliya_jamiyeva', {
      playerText: `Turn ${i}: hold Frostgate grain reserves`,
      npcReply: `Noted for turn ${i}`,
      day: i,
      episodicWrites: i === 1 ? [{ kind: 'PROMISE', summary: 'Deliver 200t Ironvein tools', deadline_days: 30, importance: 0.9 }] : []
    });
  }
  const rec = brain.getRecord('aliya_jamiyeva');
  assert.equal(rec.shortTerm.length, 8, 'Short-term memory buffer must stay capped at 8 verbatim turns');
  assert.ok(rec.longTermSummary.length > 20, 'Long-term rolling summary must compress evicted turns');
  assert.equal(rec.episodic[0].kind, 'PROMISE');

  const snapshot = sim.exportSnapshot();
  const restoredSim = new GameSimulation();
  restoredSim.importSnapshot(snapshot);
  const restoredBrain = new CognitiveNPCBrain(restoredSim.state);
  const restoredRec = restoredBrain.getRecord('aliya_jamiyeva');
  assert.equal(restoredRec.shortTerm.length, 8);
  assert.equal(restoredRec.episodic[0].summary, 'Deliver 200t Ironvein tools');
  assert.equal(restoredRec.longTermSummary, rec.longTermSummary);
});


test('Blackthorne household professionals are live Officers & Court with separate civilian remits', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const keep = CANON_SETTLEMENTS.find(entry => entry.id === 'blackthorne_keep');
  assert.ok(keep, 'Blackthorne Keep must remain a canonical settlement');

  const expected = [
    ['mathias_wrenford', 'Lord Mathias Wrenford', 'household_seneschal'],
    ['isolde_fenwick', 'Mistress Isolde Fenwick', 'household_physician'],
    ['tristan_valehart', 'Ser Tristan Valehart', 'household_stablemaster']
  ];
  const presence = selectSettlementPresence(sim, 'blackthorne_keep');

  for (const [id, name, role] of expected) {
    const character = CANON_CHARACTERS.find(entry => entry.id === id);
    assert.ok(character, id + ' must be in CANON_CHARACTERS');
    assert.equal(character.name, name);
    assert.equal(character.role, role);
    assert.equal(character.locationId, 'blackthorne_keep');
    assert.ok(ALL_COGNITIVE_NPCS.some(entry => entry.id === id), id + ' must be a cognitive NPC');
    assert.ok(keep.presentCharacters.includes(id), id + ' must be in Blackthorne Keep static presence');
    
    const life = sim.state.livingRealm.characterLives[id];
    assert.ok(life, id + ' must receive a campaign-start character-life record');
    assert.equal(life.homeLocationId, 'blackthorne_keep');
    assert.equal(life.locationId, 'blackthorne_keep');
    assert.equal(life.tier, 'independent_character', id + ' is household staff, not a strategic ruler or military commander');
    assert.equal(life.autonomouslyControlled, true);
    assert.equal(life.travelStatus, 'stationary');
    assert.deepEqual(life.schedule.map(block => block.timeBlock), ['dawn', 'midday', 'dusk', 'night']);
    assert.ok(life.schedule.every(block => block.locationId === 'blackthorne_keep'), id + ' must have a valid local daily schedule');
    assert.ok(presence.present.some(entry => entry.id === id), id + ' must appear in live location presence');
    assert.ok(presence.officersAndCourt.some(entry => entry.id === id), id + ' must be classified under Officers & Court');
    assert.ok(!presence.innerCircle.some(entry => entry.id === id), id + ' must not be promoted into the sovereign inner circle');
    assert.ok(getFullCharacterProfile(character), id + ' must resolve to a full cognitive dossier');
  }

  assert.ok(presence.innerCircle.some(entry => entry.id === 'garran_holt'), 'Garran retains his established inner-circle priority');
  assert.ok(presence.officersAndCourt.some(entry => entry.id === 'mistress_elowen'), 'Elowen remains in the Officers & Court group');
  assert.ok(FEMALE_CHARACTER_IDS.has('isolde_fenwick'), 'Isolde must resolve to the female voice cast');

  const mathias = CANON_CHARACTERS.find(entry => entry.id === 'mathias_wrenford');
  const isolde = CANON_CHARACTERS.find(entry => entry.id === 'isolde_fenwick');
  const tristan = CANON_CHARACTERS.find(entry => entry.id === 'tristan_valehart');
  assert.match(mathias.officeBoundaries, /Garran Holt remains Castellan/);
  assert.match(mathias.officeBoundaries, /Ysabet Marlowe retains treasury/);
  assert.match(isolde.officeBoundaries, /Elowen remains Blackthorne’s Chief Physician/);
  assert.match(isolde.officeBoundaries, /cannot command the infirmary/);
  assert.match(tristan.officeBoundaries, /Seraphine Ashford retains command/);
  assert.match(tristan.officeBoundaries, /separate from the Black Banner campaign horse pool/);
});

test('20. Knowledge Fog-of-War Blocks Undelivered Distant News Until Courier Travel Time Elapses', () => {
  const sim = new GameSimulation();
  sim.state.worldEvents = [
    { id: 'ev_aurevannis_edict', title: 'Ashen Road Tax Edict', summary: 'Darius raised bridge tolls in Aurevannis.', originNodeId: 'aurevannis', timestampHour: 0, reliability: 'VERIFIED_DOCUMENT' }
  ];
  // On Hour 1, Rovan III at Rimegard cannot yet know about an Aurevannis event
  const early = filterKnownEventsForNPC('rimegard', sim.state, sim.graph);
  assert.equal(early.length, 0, 'Distant event must NOT leak before physical courier arrives');

  // After 720 hours (~30 days at 55 km/day), the courier has crossed the continent
  sim.state.meta.totalHoursElapsed = 720;
  const later = filterKnownEventsForNPC('rimegard', sim.state, sim.graph);
  assert.equal(later.length, 1, 'Event becomes known once courier travel hours elapse');
});

test('21. Deterministic AI Action Validator Rejects Compact Violations & Executes Lawful Commands', () => {
  const sim = new GameSimulation();
  const outcome = validateAndExecuteAIActions(sim, [
    { command: 'ISSUE_DIPLOMATIC_PERMIT', params: { crossing: 'widows_notch', party: 'garam' } },
    { command: 'BYPASS_COMPACT_ILLEGALLY', params: {} },
    { command: 'ORDER_GRAIN_IMPORT', params: { tonnes: 999999 } }, // Too large, capped at 600 -> costs 13,200 SM
    { command: 'MUSTER_BANNER', params: { tier: '24h' } }
  ], 'garamov_domain');

  assert.equal(outcome.rejected.length, 2, 'Widow\'s Notch unlock & non-whitelisted commands must be rejected');
  assert.equal(outcome.accepted.length, 2, 'Lawful grain import & 24h muster execute cleanly');
  assert.equal(sim.state.logistics.blackBanner.musterStage, '24h');
});

test('22. 13-Polity Daily Faction AI, Courier Intercept & 30-Day Autonomous Stability', () => {
  const sim = new GameSimulation({ seed: 8420914 });
  for (let h = 0; h < 30 * 24; h++) {
    sim.stepHour();
  }
  assert.equal(Object.keys(sim.state.politics.factionPostures).length, 13, 'All 13 polities must update autonomous strategic postures');
  sim.enqueueCommand({ type: 'INTERCEPT_COURIER', partyId: 'courier_valedorn_gathering' });
  sim.flushCommandQueue();
  assert.equal(sim.state.politics.interceptedDispatches.length, 1, 'Courier intercept must capture physical VERIFIED_DOCUMENT evidence');
});

test('23. Unified 13-Polity Registry, 1,025-Card Reconciliation & Bidirectional ID Alias Bridge', () => {
  assert.equal(POLITIES.length, 13, 'Unified registry must contain exactly 13 polities (7 empires + 6 polities)');
  assert.ok(POLITIES.some(p => p.id === 'lumenhold' && p.rulerId === 'aurelian_ix'), 'Lumenhold separated from Valedorn');
  assert.ok(POLITIES.some(p => p.id === 'marcher'), 'Marcher League included as distinct polity');
  assert.equal(Object.keys(EXTENDED_ART_ASSETS).length, 45, 'All 45 extended artworks (25 original + 20 new character plates) integrated across characters/factions');
  for (const [k, p] of Object.entries(EXTENDED_ART_ASSETS)) {
    assert.ok(fs.existsSync(p), `Extended artwork missing: ${p}`);
    if (k !== 'greatGathering') {
      assert.ok(p.startsWith('assets/art/characters/'), `Character artwork must live in assets/art/characters/: ${p}`);
    }
  }
  assert.equal(ALL_77_CANON_JPG_CODEX.length, 77, 'Complete Illustrated Codex base set must include all 77 JPG artworks');
  assert.equal(ALL_97_CANON_JPG_CODEX.length, 97, 'Legacy 97-item Illustrated Codex export preserved for compatibility');
  assert.equal(ALL_238_CANON_JPG_CODEX.length, 238, 'Complete Illustrated Codex must include all 238 artworks (106 char + 123 loc + 9 fac)');
  // Every JPG/JPEG inside assets/art/ must be referenced by the canonical art registries (zero unused files)
  const isImg = f => /\.(jpe?g)$/i.test(f);
  const diskImgs = [
    ...fs.readdirSync('assets/art/characters').filter(isImg).map(f => `assets/art/characters/${f}`),
    ...fs.readdirSync('assets/art/locations').filter(isImg).map(f => `assets/art/locations/${f}`),
    ...fs.readdirSync('assets/art/factions').filter(isImg).map(f => `assets/art/factions/${f}`)
  ];
  const artworkManifest = JSON.parse(fs.readFileSync('assets/art/manifest.json', 'utf8'));
  const allMappedPaths = new Set([
    ...Object.values(ART_ASSETS.characters),
    ...Object.values(ART_ASSETS.locations),
    ...Object.values(ART_ASSETS.factions),
    ...Object.values(EXTENDED_ART_ASSETS),
    ...Object.values(EXTENDED_CHARACTER_PORTRAITS),
    ...Object.values(CHARACTER_28_ART_ASSETS),
    ...Object.values(FACTION_NEW_ART_ASSETS),
    ...Object.values(LOCATION_112_ART_ASSETS),
    ...Object.values(artworkManifest.characters || {}).flatMap(entry => [entry.path, ...(entry.alternatePaths || [])]),
    ...Object.values(artworkManifest.locations || {}).flatMap(entry => [entry.path, ...(entry.alternatePaths || [])]),
    ...Object.values(artworkManifest.factions || {}).flatMap(entry => [entry.path, ...(entry.alternatePaths || [])]),
    ...Object.values(artworkManifest.supplementalCharacterPortraits || {}).map(entry => entry.path),
    ...Object.values(artworkManifest.additionalCharacterPortraits || {}).map(entry => entry.path)
  ]);
  assert.equal(diskImgs.length, 254 + Object.keys(artworkManifest.additionalCharacterPortraits || {}).length, 'Protected originals and separately catalogued portraits must be accounted for');
  for (const dp of diskImgs) {
    assert.ok(allMappedPaths.has(dp), `Unused or unreferenced artwork on disk: ${dp}`);
  }

  // Bidirectional ID Alias Bridge maps master_world_data.json IDs <-> legacy simulation IDs
  assert.equal(resolvePolityId('GARAM_DOMAIN'), 'garamov_domain');
  assert.equal(resolvePolityId('ASHEN'), 'ashen');
  assert.equal(resolvePolityId('LUMENHOLD'), 'lumenhold');
  assert.equal(resolvePolityId('MARCHER'), 'marcher');
  assert.equal(resolvePolityId('HOLLOW'), 'hollow_crown');
  assert.equal(resolveLocationId('loc_blackthorne_keep'), 'blackthorne_keep');
  assert.equal(resolveLocationId('loc_frostgate_citadel'), 'frostgate');
  assert.equal(resolveLocationId('loc_valedorn'), 'valedorn_city');
  assert.equal(resolveLocationId('loc_hollow_crown'), 'hollow_crown_citadel');
});

test('24. 120-Node Geography Tactical Sync, Mastery Stat Modifiers, Infirmary Recovery & 7 Campaign Endings', () => {
  assert.equal(CAMPAIGN_ENDINGS.length, 7);
  assert.equal(mapLocationToTacticalSpec('blackfen').terrainType, 'blackfen_bridge');
  assert.equal(mapLocationToTacticalSpec('frostgate').terrainType, 'frostgate_pass');
  assert.equal(mapLocationToTacticalSpec('aurevannis').terrainType, 'walled_siege');
  assert.equal(mapLocationToTacticalSpec('valedorn_city').terrainType, 'valedorn_field');

  const sim = new GameSimulation();
  const mods = sim.getActiveSkillModifiers();
  assert.ok(mods.unlockedNodeCount >= 3, 'Mastery Matrix modifiers compute live from active skills');

  // muster to 420 then apply a battle aftermath with 40 total losses (30 recoverable, 10 slain)
  sim.enqueueCommand({ type: 'MUSTER_BANNER', tier: '24h' });
  sim.flushCommandQueue();
  for (let h = 0; h < 24; h++) sim.stepHour();

  const battle = new TacticalBattleEngine({
    locationId: 'frostgate',
    playerStrength: sim.state.logistics.blackBanner.mobilizedStrength,
    skillModifiers: { ...mods, tacticalDefensePct: 20, bannerMoralePct: 12, personalProwess: 5, woundedRecoveryPct: 20 }
  });
  assert.ok(battle.scenario.title.includes('Frostgate'), 'Battle inherits 120-node settlement geography title');
  assert.ok(battle.units[0].defense > 30, 'tacticalDefensePct Mastery modifier strengthens shieldwall');

  const preMen = sim.state.logistics.blackBanner.mobilizedStrength;
  const preGold = sim.state.economy.treasurySM;
  sim.applyBattleAftermath({
    outcome: 'victory',
    scenarioId: 'frostgate_pass',
    locationId: 'frostgate',
    title: 'Frostgate Pass — Frontier Defence',
    playerLosses: 40,
    woundedRecoverable: 30,
    enemyLosses: 140,
    ransomValueSM: 700
  });
  assert.equal(sim.state.logistics.blackBanner.mobilizedStrength, preMen - 40, 'Fatalities and infirmary wounded deduct cleanly from active Banner line');
  assert.equal(sim.state.logistics.blackBanner.wounded, 30, 'Recoverable wounded placed in infirmary');
  assert.equal(sim.state.economy.treasurySM, preGold + 700, 'Ransom silver credited to treasury');
  assert.equal(sim.state.meta.battlesWon, 1);

  // Infirmary heals wounded over daily ticks
  for (let h = 0; h < 24 * 3; h++) sim.stepHour();
  assert.ok(sim.state.logistics.blackBanner.wounded < 30, 'Daily infirmary tick heals Banner wounded');

  // Test 4-of-7 Elector ending + Illuminated Chronicle export
  for (let i = 0; i < 4; i++) {
    sim.state.politics.electors[i].leaning = 'eldar_garamov';
    sim.state.politics.electors[i].eldarSupport = 80;
  }
  const destiny = sim.evaluateCampaignEndings();
  assert.equal(destiny.currentEnding?.id, 'crown_recognition', '4 of 7 Electors unlocks Crown Recognition ending');

  const html = sim.buildIlluminatedChronicleExport();
  assert.ok(html.includes('The Blackthorne Illuminated Chronicle') && html.includes('18,240 km²') && html.includes('crown_recognition') === false, 'Chronicle contains canon title & survey figures');
  assert.ok(html.includes('The Black Warrant Ascendant'), 'Chronicle embeds unlocked ending title');
});

test('25. Unique Per-Character Voices/Openers Across All 139 NPCs & Character.AI / AI-Dungeon Reactive RP Chat', async () => {
  assert.equal(ALL_COGNITIVE_NPCS.length, 139);
  const voices = new Set();
  const openers = new Set();
  for (const base of ALL_COGNITIVE_NPCS) {
    const profile = VOICE_PROFILES[base.id];
    assert.ok(profile, `Missing dedicated VOICE_PROFILES entry for ${base.id}`);
    assert.ok(profile.toneTag && profile.pitchHz && profile.openerAction && profile.openerLine, `Incomplete voice fields on ${base.id}`);
    voices.add(profile.voice);
    openers.add(profile.openerLine);
  }
  assert.equal(voices.size, 139, 'All 139 NPCs must have unique voice descriptions');
  assert.equal(openers.size, 139, 'All 139 NPCs must have unique opening speeches');

  const sim = new GameSimulation();
  const rp = new RoleplayEngine(sim);
  const pairs = ['edric_aldricson', 'roderic_vael', 'maerwynn_solmere', 'veyra_sorn', 'aurelian_ix', 'vhalzareth'];
  const parleySpeeches = new Set(pairs.map(id => rp.openParley(id).speech));
  assert.equal(parleySpeeches.size, pairs.length, 'Every character must open Parley with unique scene & speech');

  const stanceReplies = new Set(pairs.map(id => rp.resolveStanceChoice(id, 'topic_compact', 'sovereign_law').reply));
  assert.equal(stanceReplies.size, pairs.length, 'Stance responses must be voiced uniquely per character rather than shared boilerplate');

  // Character.AI / AI-Dungeon RP modes: *Do* emote + Say + Story narration + Regenerate variation
  const actReply = await rp.submitPlayerMessage('roderic_vael', '*tosses Black Banner company slates onto the war map* Count carefully.', [], 'black_warrant', { rpMode: 'do', variationSeed: 0 });
  const altReply = await rp.submitPlayerMessage('roderic_vael', '*tosses Black Banner company slates onto the war map* Count carefully.', [], 'black_warrant', { rpMode: 'do', variationSeed: 1 });
  const storyReply = await rp.submitPlayerMessage('maerwynn_solmere', 'A Valedorn courier bursts in with torn Lion seals.', [], 'archive_evidence', { rpMode: 'narrate' });
  assert.ok(actReply.reply.includes('*'), 'RP response includes *action beat* prose formatting');
  assert.ok(actReply.emotionalState?.primary, 'Emotional state mood tag attached');
  assert.ok(Array.isArray(actReply.followUpHooks) && actReply.followUpHooks.length >= 2);
  assert.notEqual(actReply.reply, storyReply.reply);
  assert.ok(altReply.reply.length > 25);
  assert.ok(!actReply.reply.includes('[Archive cross-check:'), 'Dialogue prose never injects raw debug citation suffixes');
});

test('26. OpenAI-Compatible Universal Adapter, OpenRouter Priority, Unlimited Archive Memory & Error Handling', async () => {
  assert.equal(normalizeOpenAIBaseUrl('https://openrouter.ai'), 'https://openrouter.ai/api/v1');
  assert.equal(normalizeOpenAIBaseUrl('https://api.mistral.ai'), 'https://api.mistral.ai/v1');
  assert.equal(normalizeOpenAIBaseUrl('http://localhost:8129/v1'), 'http://localhost:8129/v1');
  assert.equal(normalizeOpenAIBaseUrl('http://localhost:11434'), 'http://localhost:11434/v1');
  assert.ok(OPENROUTER_FREE_MODELS.length >= 4 && OPENROUTER_FREE_MODEL_CHOICES.length >= 4);
  assert.equal(AI_ENGINE_PRESETS.locally_uncensored.baseUrl, 'http://localhost:8129/v1');
  assert.equal(AI_ENGINE_PRESETS.ollama.baseUrl, 'http://localhost:11434/v1');
  assert.equal(AI_ENGINE_PRESETS.mistral.baseUrl, 'https://api.mistral.ai/v1');
  assert.equal(AI_ENGINE_PRESETS.openrouter_roleplay.baseUrl, 'https://openrouter.ai/api/v1');

  // Verify JSON stripping for <think> blocks and markdown code fences + simplified OpenAI keys
  const fenced = safeParseJsonText('<think>internal monologue</think>\n```json\n{"dialogue":"Steel stays dry.","trustDelta":4,"legalDelta":2,"whisperAdvice":"Hold the toll bar."}\n```');
  assert.equal(fenced.dialogue, 'Steel stays dry.');
  assert.equal(fenced.trustDelta, 4);

  // Mock fetch to verify OPENROUTER_API_KEY takes priority over Gemini and auto-rotates on 429
  const origFetch = globalThis.fetch;
  const calledUrls = [];
  const calledModels = [];
  const capturedPayloads = [];
  const capturedHeaders = [];
  try {
    let callIdx = 0;
    globalThis.fetch = async (url, init) => {
      calledUrls.push(String(url));
      const body = JSON.parse(init?.body || '{}');
      calledModels.push(body.model);
      capturedPayloads.push(body);
      capturedHeaders.push(init?.headers || {});
      callIdx++;
      if (callIdx === 1) {
        return new Response(JSON.stringify({ error: { message: 'rate limited' } }), { status: 429 });
      }
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: '```json\n{"reply_text":"*nods slowly* \\"Count your barley carts before speaking of Valedorn.\\"","trustDelta":3,"legalDelta":5,"memorySummary":"Pledged winter grain escort"}\n```'
          }
        }]
      }), { status: 200 });
    };

    const res = await queryProvidersWithFailover(
      { speaker: { id: 'elsbeth_goldmere', name: 'Countess Elsbeth', title: 'Elector of Goldmere' }, playerPrompt: 'Keep wagons moving.' },
      null,
      { OPENROUTER_API_KEY: 'mock-openrouter-key', OPENROUTER_MODEL: OPENROUTER_FREE_MODELS[0], GEMINI_API_KEY: 'mock-gemini-key-unused' }
    );
    assert.equal(res.mode, 'LIVE_OPENROUTER');
    assert.equal(res.provider, 'openrouter');
    assert.equal(res.relationship_deltas.standing, 5);
    assert.ok(calledUrls.every(u => u.includes('openrouter.ai/api/v1/chat/completions')), 'Must prioritize OpenRouter ahead of Gemini');
    assert.ok(calledModels.length >= 2, '429 triggers automatic rotation to next :free model');

    // Verify optional Mistral backup routing when selected explicitly
    calledUrls.length = 0;
    const mistralRes = await queryProvidersWithFailover(
      { speaker: { id: 'elsbeth_goldmere', name: 'Countess Elsbeth', title: 'Elector of Goldmere' }, playerPrompt: 'Verify grain ledgers.' },
      null,
      { MISTRAL_API_KEY: 'mock-mistral-key', OPENROUTER_API_KEY: 'mock-openrouter-key' },
      { preset: 'mistral', model: 'mistral-small-latest' }
    );
    assert.equal(mistralRes.mode, 'LIVE_MISTRAL');
    assert.equal(mistralRes.provider, 'mistral');
    assert.ok(calledUrls.some(u => u.includes('api.mistral.ai/v1/chat/completions')));

    // Verify Locally Uncensored (8129) sends thinking-off kwargs, max_tokens <= 420 & Bearer token
    capturedPayloads.length = 0;
    capturedHeaders.length = 0;
    const localRes = await queryProvidersWithFailover(
      { speaker: { id: 'aliya_jamiyeva', name: 'Aliya Jamiyeva', title: 'Grand Duchess', role: 'companion_spouse' }, playerPrompt: 'Step closer by the hearth.' },
      null,
      { LOCAL_LLM_API_KEY: 'mock-local-token', ALLOW_LOCAL_LLM: '1' },
      { preset: 'locally_uncensored', baseUrl: 'http://localhost:8129/v1', model: 'qwen-3.5-9b-abliterated', strictEndpoint: true }
    );
    assert.equal(localRes.mode, 'LIVE_LOCAL');
    assert.equal(capturedPayloads[0].chat_template_kwargs?.enable_thinking, false);
    assert.ok(capturedPayloads[0].max_tokens <= 420);
    assert.equal(capturedHeaders[0].Authorization, 'Bearer mock-local-token');

    // Verify OR Roleplay custom slug sends reasoning.effort = 'none'
    capturedPayloads.length = 0;
    const rpRes = await queryProvidersWithFailover(
      { speaker: { id: 'aliya_jamiyeva', name: 'Aliya Jamiyeva', title: 'Grand Duchess', role: 'companion_spouse' }, playerPrompt: 'Speak candidly.' },
      null,
      { OPENROUTER_API_KEY: 'mock-openrouter-key' },
      { preset: 'openrouter_roleplay', openrouterCustomModel: 'cognitivecomputations/dolphin-mistral-24b-venice-edition', strictEndpoint: true }
    );
    assert.equal(rpRes.mode, 'LIVE_OPENROUTER');
    assert.equal(capturedPayloads[0].model, 'cognitivecomputations/dolphin-mistral-24b-venice-edition');
    assert.equal(capturedPayloads[0].reasoning?.effort, 'none');
  } finally {
    globalThis.fetch = origFetch;
  }

  // Unlimited archiveLog memory recall across > 25 turns + 1-click Reset Memory
  const sim = new GameSimulation();
  const rp = new RoleplayEngine(sim);
  rp.brain.recordExchange('aliya_jamiyeva', { playerText: 'Store amethyst ring at Ironvein vault for winter bailout', npcReply: 'Locked beneath deep vault stone.', day: 1 });
  for (let d = 2; d <= 25; d++) {
    rp.brain.recordExchange('aliya_jamiyeva', { playerText: `Routine turn ${d}`, npcReply: `Routine reply ${d}`, day: d });
  }
  const rec = rp.brain.getRecord('aliya_jamiyeva');
  assert.equal(rec.shortTerm.length, 8, 'shortTerm window remains clean at 8');
  assert.equal(rec.archiveLog.length, 25, 'archiveLog stores unlimited turns without truncation');
  const recalled = rp.brain.getRelevantMemories('aliya_jamiyeva', 'Where is the amethyst ring vault?');
  assert.ok(recalled.some(line => line.includes('amethyst ring')), 'Relevant past memory from Day 1 recalled after 25 turns');

  const cleared = rp.resetParleyMemory('aliya_jamiyeva');
  assert.equal(cleared.shortTerm.length, 0);
  assert.equal(cleared.archiveLog.length, 0);
  assert.equal(cleared.trust, 84);
});

test('27. Cloud Neural TTS Proxy, 138-NPC Strict Gender Casting, Non-Robotic Browser Fallback & LRU Cache', async () => {
  assert.ok(TTS_PROVIDER_CHOICES.length >= 5);
  assert.equal(stripMarkdownForSpeech('*nods* **Hold** the [pass](#x).'), 'nods Hold the pass.');

  // Default CRPG dialogue mode keeps speech unified (never switches to male narrator mid-reply)
  const unifiedSegs = splitProseSegments('*sets down the brass weighbills* "Hold the Blackfen gate, Eldar."', { id: 'aliya_jamiyeva', name: 'Aliya Jamiyeva', gender: 'female', pitchHz: 214 });
  assert.equal(unifiedSegs.length, 1);
  assert.equal(unifiedSegs[0].voiceRole, 'character');
  assert.equal(unifiedSegs[0].gender, 'female');
  assert.equal(unifiedSegs[0].text, 'Hold the Blackfen gate, Eldar.');

  // Explicit narrateActions: true preserves *narration* (narrator) + spoken line (character)
  const splitSegs = splitProseSegments('*sets down the brass weighbills* "Hold the Blackfen gate, Eldar."', { id: 'aliya_jamiyeva', name: 'Aliya Jamiyeva', gender: 'female', pitchHz: 214 }, { narrateActions: true });
  assert.equal(splitSegs.length, 2);
  assert.equal(splitSegs[0].voiceRole, 'narrator');
  assert.equal(splitSegs[0].characterId, 'narrator');
  assert.equal(splitSegs[1].voiceRole, 'character');
  assert.equal(splitSegs[1].characterId, 'aliya_jamiyeva');

  // Strict 138-NPC gender audit: zero misgendered rulers or expanded political cast
  assert.equal(FEMALE_CHARACTER_IDS.size, 48);
  for (const npc of ALL_COGNITIVE_NPCS) {
    const prof = getFullCharacterProfile(npc);
    const expectFemale = FEMALE_CHARACTER_IDS.has(prof.id);
    assert.equal(prof.gender, expectFemale ? 'female' : 'male', `${prof.id} gender mismatch`);
    const pool = expectFemale ? VOICE_CAST_POOLS.female : VOICE_CAST_POOLS.male;
    assert.ok(pool.gemini.includes(prof.voiceCast.gemini), `${prof.id} Gemini voice ${prof.voiceCast.gemini} must belong strictly to ${prof.gender} pool`);
    assert.ok(pool.groq.includes(prof.voiceCast.groq), `${prof.id} Groq voice ${prof.voiceCast.groq} must belong strictly to ${prof.gender} pool`);
    assert.ok(pool.elevenlabs.includes(prof.voiceCast.elevenlabs), `${prof.id} ElevenLabs voice must belong strictly to ${prof.gender} pool`);
    assert.ok(prof.voiceStyle && prof.voiceStyle.length > 12, `${prof.id} missing acting voiceStyle`);
  }
  for (const femId of ['aliya_jamiyeva', 'ysra_hald', 'maelin_thornhart', 'elsbeth_goldmere', 'vaelora_varkhan', 'lysa_quill', 'mirena_vaust']) {
    const cast = resolveTtsVoiceForCharacter({ characterId: femId });
    assert.equal(cast.isFemale, true, `${femId} must resolve as female`);
  }

  // Non-robotic gender-matched browser fallback selection & human pitch clamping
  const mockVoices = [
    { name: 'Microsoft David - English (United States)', lang: 'en-US' },
    { name: 'Microsoft Zira - English (United States)', lang: 'en-US' },
    { name: 'Microsoft Sonia Online (Natural) - English (United Kingdom)', lang: 'en-GB' },
    { name: 'Microsoft Ryan Online (Natural) - English (United Kingdom)', lang: 'en-GB' }
  ];
  assert.match(selectBestBrowserVoice(mockVoices, 'female', 'aliya_jamiyeva').name, /Sonia/i);
  assert.match(selectBestBrowserVoice(mockVoices, 'male', 'rovan_iii').name, /Ryan/i);
  const utt = attachTimbreToUtterance({ pitch: 1, rate: 1 }, { id: 'evelia_rosethorne', gender: 'female', pitchHz: 242 }, mockVoices);
  assert.ok(utt.pitch >= 0.92 && utt.pitch <= 1.12, `Browser fallback pitch ${utt.pitch} must stay natural, never chipmunk 1.45x`);

  // Sentence chunking respects maxLen
  const longDossier = Array.from({ length: 10 }, (_, i) => `Compact Survey clause paragraph ${i + 1} confirms House Garamov borders cleanly.`).join(' ');
  const chunks = chunkSpeechText(longDossier, 220);
  assert.ok(chunks.length >= 4 && chunks.every(c => c.length <= 220));

  // Distinct gender/role voice mapping
  const narVoice = resolveTtsVoiceForCharacter({ characterId: 'narrator', voiceRole: 'narrator' });
  const aliyaVoice = resolveTtsVoiceForCharacter({ characterId: 'aliya_jamiyeva', pitchHz: 214 });
  const rovanVoice = resolveTtsVoiceForCharacter({ characterId: 'rovan_iii', pitchHz: 112 });
  assert.equal(narVoice.gemini, 'Charon');
  assert.notEqual(aliyaVoice.gemini, rovanVoice.gemini);
  assert.equal(aliyaVoice.isFemale, true);
  assert.equal(rovanVoice.isFemale, false);

  // Mocked Gemini PCM -> RIFF WAV synthesis + LRU Cache hit + Groq failover
  const origFetch = globalThis.fetch;
  let fetchCount = 0;
  try {
    const pcmSample = Buffer.alloc(64, 1);
    globalThis.fetch = async (url) => {
      fetchCount++;
      if (String(url).includes('generativelanguage.googleapis.com')) {
        return new Response(JSON.stringify({
          candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: pcmSample.toString('base64') } }] } }]
        }), { status: 200 });
      }
      return new Response(new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0]), { status: 200 });
    };

    const first = await synthesizeSpeechWithFailover(
      { text: 'Unique TTS cache test sentence one.', characterId: 'aliya_jamiyeva', pitchHz: 214 },
      { GEMINI_API_KEY: 'mock-tts-gemini' }
    );
    assert.equal(first.provider, 'gemini_tts');
    assert.equal(first.cached, false);
    assert.equal(first.buffer.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(fetchCount, 1);

    const second = await synthesizeSpeechWithFailover(
      { text: 'Unique TTS cache test sentence one.', characterId: 'aliya_jamiyeva', pitchHz: 214 },
      { GEMINI_API_KEY: 'mock-tts-gemini' }
    );
    assert.equal(second.cached, true);
    assert.equal(fetchCount, 1, 'Repeated line must hit LRU cache with 0 API calls');

    // Groq fallback when Gemini absent
    const groqOut = await synthesizeSpeechWithFailover(
      { text: 'Test Groq speech failover sentence.', characterId: 'rovan_iii', pitchHz: 112 },
      { GROQ_API_KEY: 'mock-tts-groq' }
    );
    assert.equal(groqOut.provider, 'groq_tts');
    assert.equal(groqOut.contentType, 'audio/wav');

    // Smart Auto Cooldown & Policy Refusal Bypass
    resetSmartCooldowns();
    assert.equal(isAiPolicyRefusal("I'm sorry, but I cannot engage in explicit roleplay."), true);
    assert.equal(isAiPolicyRefusal('*draws gloves tight* "Hold the Blackfen gate."'), false);

    const hitModels = [];
    globalThis.fetch = async (url, init) => {
      const b = JSON.parse(init?.body || '{}');
      if (String(url).includes('openrouter.ai')) {
        hitModels.push(b.model);
        if (b.model === OPENROUTER_FREE_MODELS[0]) {
          return new Response(JSON.stringify({ error: { message: '429 limit' } }), { status: 429 });
        }
        return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ reply_text: '*nods* "Pass opens at dawn."' }) } }] }), { status: 200 });
      }
      return new Response(new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0]), { status: 200 });
    };

    const envMock = { OPENROUTER_API_KEY: 'mock-or-key', GROQ_API_KEY: 'mock-groq-key' };
    await queryProvidersWithFailover(
      { speaker: { id: 'rovan_iii', name: 'Rovan III' }, playerPrompt: 'Hold the gate.' },
      null,
      envMock,
      { preset: 'auto', useCooldowns: true }
    );
    hitModels.length = 0;
    await queryProvidersWithFailover(
      { speaker: { id: 'rovan_iii', name: 'Rovan III' }, playerPrompt: 'Confirm watch.' },
      null,
      envMock,
      { preset: 'auto', useCooldowns: true }
    );
    assert.ok(!hitModels.includes(OPENROUTER_FREE_MODELS[0]), 'Cooled-down 429 model must be skipped automatically on next turn');

    // Verify TTS Smart Auto tries Gemini 30-Voice Studio first, promotes Groq Orpheus on 429, and keeps cooldown active
    resetSmartCooldowns();
    const ttsProvidersCalled = [];
    globalThis.fetch = async (url) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        ttsProvidersCalled.push('gemini');
        return new Response('rate limit', { status: 429 });
      }
      ttsProvidersCalled.push('groq');
      return new Response(new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0]), { status: 200 });
    };
    const autoTts1 = await synthesizeSpeechWithFailover(
      { text: 'Auto failover speech one.', characterId: 'aliya_jamiyeva', ttsConfig: { provider: 'auto', useCooldowns: true } },
      { GROQ_API_KEY: 'mock-g', GEMINI_API_KEY: 'mock-gem' }
    );
    assert.equal(autoTts1.provider, 'groq_tts');
    assert.ok(ttsProvidersCalled.includes('gemini') && ttsProvidersCalled.includes('groq'));
    ttsProvidersCalled.length = 0;
    const autoTts2 = await synthesizeSpeechWithFailover(
      { text: 'Auto failover speech two.', characterId: 'aliya_jamiyeva', ttsConfig: { provider: 'auto', useCooldowns: true } },
      { GROQ_API_KEY: 'mock-g', GEMINI_API_KEY: 'mock-gem' }
    );
    assert.equal(autoTts2.provider, 'groq_tts');
    resetSmartCooldowns();
  } finally {
    resetSmartCooldowns();
    globalThis.fetch = origFetch;
  }
});

test('28. Studio Perfection Audit: 2K Battlefields, Flanking/Abilities, 791 Dilemma Events, WebP Portrait Thumbs & Adaptive Music', () => {
  // 1) All 4 Blender Cycles battlefields exist & are non-empty
  for (const [id, url] of Object.entries(BATTLEFIELD_PLATE_PATHS)) {
    const rel = url.replace(/^\.\//, '');
    assert.ok(fs.existsSync(rel), `Missing Blender battlefield WebP plate (${id}): ${rel}`);
    assert.ok(fs.statSync(rel).size > 8000, `Battlefield plate unexpectedly small: ${rel}`);
  }

  // 2) Instant 160x160 portrait WebP thumbnails exist & wire cleanly on thumb classes with .jpg fallback
  const edric = CANON_CHARACTERS.find(c => c.id === 'edric_aldricson');
  const thumbHtml = getCharacterPortraitMarkup(edric, 'portrait-thumb');
  assert.ok(thumbHtml.includes('assets/art/thumbs/prince-edric-aldricson.webp'));
  assert.ok(thumbHtml.includes("onerror="), 'Thumb markup must keep automatic JPG fallback');
  assert.ok(fs.existsSync('assets/art/thumbs/mahir-qadren.webp'), 'Missing fast WebP thumb for Mahir Qadren');

  // 3) Tactical Battle Commander Abilities & Directional Flanking Shock
  const battle = new TacticalBattleEngine({ scenarioId: 'valedorn_field', playerStrength: 400 });
  battle.startBattle();
  assert.equal(battle.triggerAbility('rally'), true, 'Banner Rally ability must trigger on active engagement');
  assert.equal(battle.triggerAbility('rally'), false, 'Cooldown must prevent double trigger');
  assert.equal(battle.triggerAbility('brace'), true, 'Ironwatch Brace ability must trigger');
  assert.equal(battle.triggerAbility('volley'), true, 'Bolt Storm Volley ability must trigger');
  assert.equal(battle.triggerAbility('wedge'), true, 'Lancer Wedge ability must trigger');
  assert.ok(battle.units.some(u => u.side === 'player' && u.bracedSec > 0 && u.wedgeSec > 0));

  // Verify Rear Shock flanking bonus cuts enemy morale faster than frontal hit
  const enemy = battle.units.find(u => u.side === 'enemy');
  const playerInf = battle.units.find(u => u.side === 'player' && u.type === 'infantry');
  enemy.facing = 0; // facing East (+X)
  playerInf.x = enemy.x - 30; // positioned West (-X = directly behind enemy!)
  playerInf.y = enemy.y;
  playerInf.attackCooldown = 0;
  const moraleBefore = enemy.morale;
  battle.step(0.04);
  assert.ok(enemy.morale < moraleBefore - 8, `Expected rear attack shock morale drop, got ${moraleBefore} -> ${enemy.morale}`);

  // 4) 791 Illustrated Dilemma Events (31 base + 760 authored expansion) & Deterministic Trigger/Resolution
  assert.equal(DILEMMA_EVENTS.length, 791, 'Expected the current 791-event Royal Court, Frontier & Multi-Stage Arc deck');
  for (const ev of DILEMMA_EVENTS) {
    assert.ok(fs.existsSync(ev.art), `Missing canonical art for dilemma ${ev.id}: ${ev.art}`);
    assert.equal(ev.choices.length, 3, `Dilemma ${ev.id} must offer 3 choices`);
  }
  const sim = new GameSimulation();
  sim.state.meta.totalDaysElapsed = 2; // Day 3
  const nextEv = pickNextTriggeredDilemma(sim.state);
  assert.ok(nextEv && nextEv.id === 'evt_rovan_winter_ultimatum', 'Day 3 must trigger Rovan dispatch dilemma cleanly');
  const triggered = sim.triggerDilemma('evt_goldmere_grain_convoy');
  assert.ok(triggered && sim.state.politics.activeDilemma?.id === 'evt_goldmere_grain_convoy');
  const grainBefore = sim.state.economy.grainStoresT;
  sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: 'evt_goldmere_grain_convoy', choiceId: 'escort_vanguard' });
  assert.equal(sim.state.economy.grainStoresT, grainBefore + 220);
  assert.equal(sim.state.politics.activeDilemma, null);
  assert.ok(sim.state.politics.resolvedEventIds.includes('evt_goldmere_grain_convoy'));

  // 5) Adaptive Music Mood setter
  audio.setMusicMood('parley');
  assert.equal(audio.musicMood, 'parley');
  audio.setMusicMood('battle');
  assert.equal(audio.musicMood, 'battle');
  audio.setMusicMood('world');
  assert.equal(audio.musicMood, 'world');
});

test('29. P0 Server Security: 127.0.0.1 Bind, Per-Launch Token, Origin/Referer Gate, SSRF Allowlist & Cache-Control', async () => {
  // 1) Default host bind invariant & URL allowlist checks
  const serverSource = fs.readFileSync('server.mjs', 'utf8');
  assert.ok(serverSource.includes("ALLOW_LAN ? (process.env.HOST || '0.0.0.0') : '127.0.0.1'"));
  assert.ok(ALLOWED_CLOUD_LLM_HOSTS.includes('openrouter.ai') && ALLOWED_CLOUD_LLM_HOSTS.includes('api.groq.com'));

  assert.equal(isAllowedLlmBaseUrl('https://openrouter.ai/api/v1'), true);
  assert.equal(isAllowedLlmBaseUrl('https://api.groq.com/openai/v1'), true);
  assert.equal(isAllowedLlmBaseUrl('http://openrouter.ai/api/v1'), false, 'Non-HTTPS cloud URL must be rejected');
  assert.equal(isAllowedLlmBaseUrl('https://169.254.169.254/latest/meta-data'), false, 'Cloud metadata IP must be rejected');
  assert.equal(isAllowedLlmBaseUrl('https://evil.attacker.invalid/v1'), false, 'Unlisted host must be rejected');
  assert.equal(isAllowedLlmBaseUrl('https://user:pass@openrouter.ai/api/v1'), false, 'Embedded credentials must be rejected');
  assert.equal(isAllowedLlmBaseUrl('http://127.0.0.1:8129/v1'), false, 'Local LLM URL disabled unless explicitly opted in');
  assert.equal(isAllowedLlmBaseUrl('http://127.0.0.1:8129/v1', { allowLocal: true }), true);
  assert.equal(isAllowedLlmBaseUrl('http://localhost:11434/v1', { allowLocal: true }), true);

  // Local URL query must return 403 when ALLOW_LOCAL_LLM is unset
  const blockedLocal = await queryProvidersWithFailover(
    { speaker: { id: 'rovan_iii', name: 'Rovan III' }, playerPrompt: 'Hold the gate.' },
    null,
    { LOCAL_LLM_API_KEY: 'tok' },
    { preset: 'locally_uncensored', baseUrl: 'http://localhost:8129/v1', strictEndpoint: true }
  );
  assert.equal(blockedLocal.error, true);
  assert.equal(blockedLocal.errorCode, 403);

  // 2) Live HTTP checks on ephemeral loopback port
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}`;
    const token = getApiAuthToken();
    assert.ok(token && token.length >= 32, 'Per-launch auth token must be cryptographically random');

    const htmlRes = await fetch(`${base}/game.html`);
    assert.equal(htmlRes.status, 200);
    assert.equal(htmlRes.headers.get('cache-control'), 'no-store');
    const htmlBody = await htmlRes.text();
    assert.ok(htmlBody.includes(`<meta name="bw-token" content="${token}">`), 'Served HTML injects per-launch auth token');

    for (const mediaPath of [
      '/assets/art/thumbs/eldar-garamov.webp',
      '/assets/audio/voices/cedric-greeting.mp3',
      '/assets/character-portraits/28.svg',
      '/assets/art/locations/blackthorne-keep.jpg'
    ]) {
      const mRes = await fetch(`${base}${mediaPath}`);
      assert.equal(mRes.status, 200, `Media failed: ${mediaPath}`);
      assert.equal(mRes.headers.get('cache-control'), 'public, max-age=86400', `Missing cache-control on ${mediaPath}`);
      await mRes.arrayBuffer();
    }

    for (const endpoint of ['/api/npc/converse', '/api/cognitive-dialogue', '/api/tts', '/api/sim/rpc']) {
      // Missing token with valid origin -> 401
      const noTok = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: base },
        body: JSON.stringify({ packet: {}, text: 'hi', jsonrpc: '2.0', id: 1, method: 'ping' })
      });
      assert.equal(noTok.status, 401, `${endpoint} must return 401 without X-BW-Token`);
      await noTok.arrayBuffer();

      // Wrong token -> 401
      const badTok = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: base, 'X-BW-Token': 'wrong-token' },
        body: JSON.stringify({ packet: {}, text: 'hi', jsonrpc: '2.0', id: 1, method: 'ping' })
      });
      assert.equal(badTok.status, 401, `${endpoint} must return 401 with invalid X-BW-Token`);
      await badTok.arrayBuffer();

      // Disallowed Origin even with valid token -> 403
      const badOrigin = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example', 'X-BW-Token': token },
        body: JSON.stringify({ packet: {}, text: 'hi', jsonrpc: '2.0', id: 1, method: 'ping' })
      });
      assert.equal(badOrigin.status, 403, `${endpoint} must return 403 for disallowed Origin`);
      await badOrigin.arrayBuffer();

      // Cross-site Sec-Fetch-Site -> 403
      const crossSite = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: base, 'Sec-Fetch-Site': 'cross-site', 'X-BW-Token': token },
        body: JSON.stringify({ packet: {}, text: 'hi', jsonrpc: '2.0', id: 1, method: 'ping' })
      });
      assert.equal(crossSite.status, 403, `${endpoint} must return 403 for Sec-Fetch-Site: cross-site`);
      await crossSite.arrayBuffer();

      // Missing Origin & Referer even with valid token -> 403
      const noOrigin = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-BW-Token': token },
        body: JSON.stringify({ packet: {}, text: 'hi', jsonrpc: '2.0', id: 1, method: 'ping' })
      });
      assert.equal(noOrigin.status, 403, `${endpoint} must return 403 when Origin & Referer are absent`);
      await noOrigin.arrayBuffer();

      // Valid Origin + valid X-BW-Token passes auth (returns non-401/403 status)
      const validReq = await fetch(`${base}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: base, 'X-BW-Token': token },
        body: JSON.stringify({ packet: {}, text: '', jsonrpc: '2.0', id: 1, method: 'ping' })
      });
      assert.ok(validReq.status !== 401 && validReq.status !== 403, `${endpoint} must allow valid token + same-origin (got ${validReq.status})`);
      if (endpoint === '/api/sim/rpc') {
        assert.equal(validReq.status, 200);
        const rpcJson = await validReq.json();
        assert.equal(rpcJson.result?.ok, true);
        assert.equal(rpcJson.result?.domFree, true);
      } else {
        await validReq.arrayBuffer();
      }
    }
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('30. P1 Dilemma Idempotency, 2,373-Choice Effect-to-Preview Parity & Rovan Winter Dispatch Integrity', () => {
  // 1) 100% deterministic preview-to-effect parity across all 791 dilemmas / 2,373 choices
  assert.equal(DILEMMA_EVENTS.length, 725);
  let choiceCount = 0;
  for (const ev of DILEMMA_EVENTS) {
    assert.equal(ev.choices.length, 3);
    for (const ch of ev.choices) {
      choiceCount++;
      assert.equal(
        ch.preview,
        formatChoiceEffectsPreview(ch.effects),
        `Preview drift on ${ev.id}.${ch.id}`
      );
      assert.equal(
        ch.preview,
        buildChoicePreview(ch.effects),
        `buildChoicePreview drift on ${ev.id}.${ch.id}`
      );
    }
  }
  assert.equal(choiceCount, 2373);

  // 2) Rovan's Winter Dispatch fixes (no Clause IV, aligned cost/cart grain import, Rimegard counter-ciphers + 48h envoy delay + 2 Skill Pts)
  const rovanEv = DILEMMA_EVENTS.find(e => e.id === 'evt_rovan_winter_ultimatum');
  assert.ok(rovanEv);
  const rovanCorpus = JSON.stringify(rovanEv);
  assert.ok(!/Clause\s+IV/i.test(rovanCorpus), 'Rovan event must not cite invented Clause IV');
  assert.ok(rovanEv.choices[0].label.includes('Garamov Compact'), 'Choice 1 cites canonical Garamov Compact');
  assert.equal(rovanEv.choices[1].effects.treasurySM, -2880);
  assert.equal(rovanEv.choices[1].effects.pendingGrainImportsT, 160);
  assert.equal(rovanEv.choices[2].effects.spyBoost.targetId, 'rimegard');
  assert.equal(rovanEv.choices[2].effects.delayParty.partyId, 'courier_rovan_envoy');
  assert.equal(rovanEv.choices[2].effects.delayParty.hours, 48);
  assert.equal(rovanEv.choices[2].effects.skillPoints, 2);

  // 3) Idempotency, active event mismatch, invalid choiceId, affordability & granary clamp
  const sim = new GameSimulation();
  assert.ok(sim.triggerDilemma('evt_rovan_winter_ultimatum'));

  // Wrong eventId rejected while keeping active dilemma intact
  const wrongEvRes = sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: 'evt_blackfen_toll_dispute', choiceId: 'pay_toll' });
  assert.equal(wrongEvRes, false);
  assert.equal(sim.state.politics.activeDilemma?.id, 'evt_rovan_winter_ultimatum');

  // Invalid choiceId rejected
  const badChoiceRes = sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: 'evt_rovan_winter_ultimatum', choiceId: 'nonexistent_choice' });
  assert.equal(badChoiceRes, false);
  assert.equal(sim.state.politics.activeDilemma?.id, 'evt_rovan_winter_ultimatum');

  // Unaffordable treasurySM choice rejected cleanly
  sim.state.economy.treasurySM = 100;
  const unaffordableRes = sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: 'evt_rovan_winter_ultimatum', choiceId: 'exchange_levy' });
  assert.equal(unaffordableRes, false);
  assert.equal(sim.state.economy.treasurySM, 100);
  assert.equal(sim.state.politics.activeDilemma?.id, 'evt_rovan_winter_ultimatum');

  // Resolve Choice 3 (secret_counter): boosts Rimegard spy network (+12%), delays envoy 48h, grants +2 Skill Pts
  const spBefore = sim.state.skills.skillPoints;
  const rimegardBefore = sim.state.roguery.spyNetworks.find(n => n.targetId === 'rimegard')?.strength || 0;
  const okRes = sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: 'evt_rovan_winter_ultimatum', choiceId: 'secret_counter' });
  assert.equal(okRes, true);
  assert.equal(sim.state.politics.activeDilemma, null);
  assert.equal(sim.state.skills.skillPoints, spBefore + 2);
  const rimegardNet = sim.state.roguery.spyNetworks.find(n => n.targetId === 'rimegard');
  assert.equal(rimegardNet.strength, rimegardBefore + 12);
  assert.equal(rimegardNet.active, true);
  const envoy = sim.state.parties.find(p => p.id === 'courier_rovan_envoy');
  assert.equal(envoy.delayedHours, 48);

  // Double-resolution strictly rejected & triggerDilemma on already-resolved ID returns null
  const spAfterResolve = sim.state.skills.skillPoints;
  assert.equal(sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: 'evt_rovan_winter_ultimatum', choiceId: 'secret_counter' }), false);
  assert.equal(sim.state.skills.skillPoints, spAfterResolve, 'Duplicate dilemma resolution must not stack skill points');
  assert.equal(sim.triggerDilemma('evt_rovan_winter_ultimatum'), null, 'Already resolved eventId must not re-trigger');

  // Grain reward clamps strictly to grainCapacityT
  sim.state.economy.treasurySM = 2000;
  sim.state.economy.grainStoresT = sim.state.economy.grainCapacityT - 40;
  assert.ok(sim.triggerDilemma('evt_goldmere_grain_convoy'));
  assert.equal(sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: 'evt_goldmere_grain_convoy', choiceId: 'escort_vanguard' }), true);
  assert.equal(sim.state.economy.grainStoresT, sim.state.economy.grainCapacityT, 'Positive grain reward must clamp to granary capacity');

  // When all 16 dilemmas are resolved, triggerDilemma() returns null rather than cycling fallback
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(e => e.id);
  assert.equal(sim.triggerDilemma(), null);
});

test('31. Forensic Asset Integrity (MPEG-Only Unique MP3s, Rich SVGs, Scene WebPs & Normalized 1,009 Extended Story Cards)', () => {
  // 1) All 20 audio MP3s are valid MPEG Layer III (no RIFF WAV stubs) and have unique SHA-256 & sizes
  const audioManifest = JSON.parse(fs.readFileSync('assets/audio/manifest.json', 'utf8'));
  const allAudio = [
    ...Object.values(audioManifest.voices || {}),
    ...Object.values(audioManifest.ambience || {}),
    ...Object.values(audioManifest.sfx || {})
  ];
  assert.equal(allAudio.length, 20);
  const hashes = new Set();
  const sizes = new Set();
  for (const a of allAudio) {
    const buf = fs.readFileSync(a.path);
    assert.notEqual(buf.subarray(0, 4).toString('ascii'), 'RIFF', `WAV stub disguised as MP3: ${a.path}`);
    hashes.add(crypto.createHash('sha256').update(buf).digest('hex'));
    sizes.add(buf.length);
  }
  assert.equal(hashes.size, 20, 'All 20 audio tracks must have distinct audio payloads');
  assert.equal(sizes.size, 20, 'All 20 audio tracks must have distinct file sizes');

  // 2) Rich character SVGs (>= 4 KB) & Evelia Rosethorne portrait synchronization
  for (let id = 1; id <= 95; id++) {
    assert.ok(fs.statSync(`assets/character-portraits/${id}.svg`).size >= 4000, `Undersized SVG: ${id}.svg`);
  }
  const svg28 = fs.readFileSync('assets/character-portraits/28.svg', 'utf8');
  const svgEvelia = fs.readFileSync('assets/character-portraits/evelia_rosethorne.svg', 'utf8');
  assert.equal(svg28, svgEvelia, '28.svg and evelia_rosethorne.svg must be synchronized');
  assert.ok(svgEvelia.includes('Lady Evelia Rosethorne') && svgEvelia.includes('#f7df94') && !svgEvelia.includes('>LE<'));

  // 3) Normalized Story Card types & smart excerpting/chunking for Eldar's 26k card
  const raw548 = JSON.parse(fs.readFileSync('adventure-USN2mtkSgpdm-story-cards-548.json', 'utf8'));
  assert.equal(raw548.length, 1015);
  const exactTypes = new Set(raw548.map(c => c.type));
  const lowerTypes = new Set(raw548.map(c => String(c.type || '').toLowerCase()));
  assert.equal(exactTypes.size, lowerTypes.size, 'Story Card types must have zero case collisions');
  assert.ok(![...exactTypes].some(t => t.includes('_')), 'Story Card types must not contain raw snake_case underscores');

  storyCardBridge.ingestArray(raw548);
  const eldarCard = storyCardBridge.extendedCards.find(c => c.title.startsWith('Eldar Garamov — The Black Warrant'));
  assert.ok(eldarCard && eldarCard.isOversized === true && eldarCard.chunks.length >= 6);
  assert.ok(eldarCard.chunks.every(ch => ch.length <= 3500), 'Every chunk stays within 3,500 chars');
  assert.equal(chunkCardText(eldarCard.entry, 3500).join('\n\n').replace(/\s+/g, ' '), eldarCard.entry.replace(/\s+/g, ' '));
  const excerpt = getCardExcerpt(eldarCard, 'Blackthorne sovereign survey', 320);
  assert.ok(excerpt.length <= 325 && excerpt.endsWith('…'));
});

test('32a. Dossier History & Chronicle renders full source records and navigable Book I chapters', () => {
  const chapters = getRelatedChronicleChapters('Eldar Garamov');
  assert.ok(chapters.length > 0, 'Eldar must resolve to real Book I chapters');
  assert.ok(chapters.every(ch => CHRONICLE_BOOK_CHAPTERS.includes(ch)));

  const html = renderEntityChronicleHistoryHTML({
    entityName: 'Eldar Garamov',
    cards: [{
      id: 'TEST-HISTORY-1',
      title: 'Eldar Garamov — Verified Historical Record',
      source: 'extended_archive',
      type: 'Character Dossier',
      excerpt: 'A short verified preview…',
      entry: 'Full archival passage, preserved without truncation.\n\nSecond paragraph with the complete record.'
    }]
  });
  assert.ok(html.includes('Full archival passage, preserved without truncation.'));
  assert.ok(html.includes('Second paragraph with the complete record.'));
  assert.ok(html.includes('Read complete archival record'));
  assert.ok(html.includes('data-action="open-chronicle-chapter"'));
  assert.ok(html.includes('data-chapter="'));
});

test('32. Complete Book I Integration (19 Entries: 18 Numbered Chapters + 1 Interlude, 6 Parts, Appendices I & II Survey Totals, AI Recall & Chronicle Export)', () => {
  const stats = getChronicleBookStats();
  assert.equal(CHRONICLE_BOOK_PARTS.length, 6);
  assert.equal(CHRONICLE_BOOK_CHAPTERS.length, 19);
  assert.equal(stats.chapters, 19);
  assert.equal(CHRONICLE_BOOK_CHAPTERS[11].id, 'ch_11a');
  assert.equal(CHRONICLE_BOOK_CHAPTERS[11].number, 11.5);
  assert.equal(CHRONICLE_BOOK_CHAPTERS[12].number, 12);
  assert.equal(stats.parts, 6);
  assert.equal(HISTORICAL_MILESTONES_CODEX.length, 27); // includes the seven newly registered Garamov founding, occupation and family-history milestones
  for (const id of ['ms_two_queens_under_one_roof', 'ms_unbent_lion_account', 'ms_frostgate_armed_peace', 'ms_road_without_consent']) {
    assert.ok(HISTORICAL_MILESTONES_CODEX.some(milestone => milestone.id === id), `Missing historical milestone ${id}`);
  }
  assert.equal(DOMAIN_AND_CONTINENTAL_LANDMARKS.length, 8);
  assert.equal(CHRONICLE_CONTINENTAL_GAZETTEER.length, 10);
  assert.equal(CHRONICLE_SURVEY_SECTORS.length, 7);

  // Appendix II Great Garamov Survey totals: 565.0 km, 121 pillars, 387 cairns
  assert.equal(stats.surveyKm, 565.0);
  assert.equal(stats.surveyPillars, 121);
  assert.equal(stats.surveyCairns, 387);

  // Every chapter I-XVIII has non-empty epigraph, entity anchors, and multiple full prose paragraphs
  for (let n = 1; n <= 18; n++) {
    const ch = getChronicleChapter(n);
    assert.ok(ch, `Missing Chapter ${n}`);
    assert.ok(ch.epigraph && ch.epigraph.length >= 12);
    assert.ok(Array.isArray(ch.paragraphs) && ch.paragraphs.length >= 11, `Chapter ${n} must retain full narrative paragraphs`);
    assert.ok(ch.paragraphs.join('').length >= 4000, `Chapter ${n} must retain full narrative text`);
    assert.ok(Array.isArray(ch.entities) && ch.entities.length >= 3);
  }

  // Verify every named Book I historical element is preserved verbatim across chapters/appendices
  const fullCorpus = [
    CHRONICLE_BOOK_META.motto,
    CHRONICLE_BOOK_META.editionNote,
    ...CHRONICLE_BOOK_PARTS.map(p => `${p.title} ${p.subtitle} ${p.epigraph}`),
    ...CHRONICLE_BOOK_CHAPTERS.map(c => `${c.title} ${c.epigraph} ${c.paragraphs.join(' ')}`),
    ...CHRONICLE_DRAMATIS_PERSONAE.flatMap(g => g.entries.map(e => `${e.name} ${e.summary}`)),
    ...HISTORICAL_MILESTONES_CODEX.map(m => `${m.title} ${m.summary}`),
    ...DOMAIN_AND_CONTINENTAL_LANDMARKS.map(l => `${l.name} ${l.note}`)
  ].join('\n');

  for (const requiredTerm of [
    'Orren of the Low Fords',
    'Frostgate Relief',
    'Greybridge Supply Operation',
    'Master Corvin Hale',
    'Captain Maeron Dusk',
    'Battle of Three Lanterns',
    'Ser Garrick Vane',
    'Standing Regency Writ',
    'Command Continuity Charter',
    'Retreat at Grey Pass',
    'Winter of Empty Hearths',
    'Great Flood of the River Marches',
    'Winter of Broken Granaries',
    'Roderan Garamov',
    'Elira Garamov',
    'Othric Pell',
    'Storehouse Oath',
    'Chronicle of Fallen Names',
    'First Confirmed Incursion',
    'Night’s Crown'
  ]) {
    assert.ok(fullCorpus.includes(requiredTerm), `Missing Book I canonical anchor: ${requiredTerm}`);
  }

  // Verify search helpers & Story Card Bridge Book I injection
  assert.ok(searchChronicleChapters('Greybridge').some(c => c.number === 12));
  assert.ok(searchDramatisPersonae('Corvin Hale').length >= 1);
  const hits = getChronicleContextForEntity('Aliya Jamiyeva', 'Greybridge bridge', 3);
  assert.ok(hits.length >= 1 && hits.some(h => h.includes('[Book I ·')));
  const combinedSnippet = storyCardBridge.getGroundedCanonSnippet('Blackthorne Keep', 'Widow Notch Chronicle');
  assert.ok(Array.isArray(combinedSnippet) && combinedSnippet.some(s => s.includes('[Book I ·')));

  // Verify Offline AI Dialogue weaves Book I historical memory naturally
  const npc = ALL_COGNITIVE_NPCS.find(c => c.id === 'cedric_ravenshield') || ALL_COGNITIVE_NPCS[0];
  const sim = new GameSimulation();
  const packet = buildCognitivePromptPacket({
    character: npc,
    simState: sim.state,
    stanceId: 'sovereign_law',
    playerPrompt: 'Tell me the history of Elyrath and the Battle of Three Lanterns.'
  });
  assert.ok(packet.canonSnippets.some(s => s.includes('[Book I ·')));
  const rpRes = synthesizeOfflineDialogue(packet);
  assert.ok(rpRes && rpRes.emotional_state?.primary === 'reflective' && rpRes.reply.includes('chronicle ledger'));

  // Verify Illuminated Chronicle export embeds Book I Pre-War Milestones & 7-Sector Survey
  const exported = sim.buildIlluminatedChronicleExport();
  assert.ok(exported.includes('Book I Pre-War Historical Annals') && exported.includes('Crown of Night') && exported.includes('565.0 km'));
});

test('33. Sprint 1 Audit: Modular HUD Barrel, [P]/[O] Hotkey Separation, Elector Wiring & Unique Portrait IDs', () => {
  // 1) Barrel re-exports & modular submodules intact
  assert.equal(LEFT_DRAWERS.length, 15);
  assert.ok(LEFT_DRAWERS.some(drawer => drawer.id === 'academy'), 'Blackthorne Academy must have a dedicated statecraft drawer');
  assert.ok(LEFT_DRAWERS.some(drawer => drawer.id === 'underworld'), 'The Deep Reach must have a dedicated statecraft drawer');
  assert.ok(LEFT_DRAWERS.some(drawer => drawer.id === 'frontier'), 'The Blackfrost Watch must have a dedicated statecraft drawer');
  assert.equal(typeof renderDrawerContent, 'function');
  assert.equal(typeof renderSettlementHubHTML, 'function');
  assert.equal(typeof renderChronicleBookModalHTML, 'function');

  // 2) [P] / [O] hotkey conflict resolved cleanly
  const militaryDock = BOTTOM_DOCK.find(b => b.id === 'military');
  const parchmentLens = MAP_LENSES.find(l => l.id === 'parchment_atlas');
  assert.equal(militaryDock?.key, 'P', 'Black Banner dock shortcut must be [P]');
  assert.equal(parchmentLens?.key, 'O', 'Parchment lens shortcut must be [O] (not conflicting with [P])');

  // 3) Elector wiring & zero duplicate portraitSvgId across CANON_CHARACTERS
  const northElector = SEVEN_ELECTORS.find(e => e.id === 'northern_marches');
  const cityElector = SEVEN_ELECTORS.find(e => e.id === 'chartered_cities');
  assert.equal(northElector?.characterId, 'valric_thornwall', 'Northern Marches Elector must wire to Marquess Valric Thornwall');
  assert.equal(cityElector?.characterId, 'lysa_quill', 'Chartered Cities Elector must wire to Magister Lysa Quill');

  const svgIds = CANON_CHARACTERS.map(c => c.portraitSvgId ?? c.cardId).filter(v => v != null);
  assert.equal(new Set(svgIds).size, svgIds.length, 'Every CANON_CHARACTERS portraitSvgId must be strictly unique');
  for (let n = 38; n <= 58; n++) {
    assert.ok(svgIds.includes(n), `Missing updated/new portraitSvgId ${n}`);
    assert.ok(fs.statSync(`assets/character-portraits/${n}.svg`).size >= 4000, `Missing rich SVG ${n}.svg`);
  }

  // 4) Settlement Hub renders ALL_COGNITIVE_NPCS including regional leaders & newly added Book I NPCs
  const sim = new GameSimulation();
  const valedornHtml = renderSettlementHubHTML(CANON_SETTLEMENTS.find(s => s.id === 'valedorn_city'), 'lords_hall', sim);
  assert.ok(valedornHtml.includes('Master Corvin Hale') && valedornHtml.includes('High Justiciar Edwyn Marr'));
  const wolfhavenHtml = renderSettlementHubHTML(CANON_SETTLEMENTS.find(s => s.id === 'wolfhaven'), 'lords_hall', sim);
  assert.ok(wolfhavenHtml.includes('Castellan Boren Kael'), 'Settlement Hub must also display 12 regional leaders');
});

test('34. Sprint 2 Audit: Reservist Labor Trade-Off, >30-Day Field Attrition, Black Banner Replacement Pipeline, 117 Multi-Stage Story Chains & Post-Battle Aftermath / Overland Siege', () => {
  // 1) Reservist Workforce Trade-Off (0-1,800 reservists -> up to -22% mine/quarry/mill receipts + visible in Budget & Military drawers)
  const sim = new GameSimulation();
  assert.equal(sim.state.economy.activeLaborPenaltyPct, 0);
  const baseAnnualReceipts = sim.state.economy.annualReceiptsSM;
  const baseWeeklyReceipts = sim.state.economy.weeklyReceiptsSM;

  sim.executeCommand({ type: 'CALL_RESERVISTS', count: 1200 });
  assert.equal(sim.state.logistics.domainForces.reservistsCalled, 1200);
  assert.ok(Math.abs(sim.state.economy.activeLaborPenaltyPct - 14.7) <= 0.1, `Expected ~14.7% penalty at 1,200 reservists, got ${sim.state.economy.activeLaborPenaltyPct}`);
  assert.ok(sim.state.economy.annualReceiptsSM < baseAnnualReceipts, 'Mobilizing reservists must reduce annual receipts');
  assert.ok(sim.state.economy.weeklyLaborLossSM > 0, 'Weekly labor loss SM must be positive when reservists are mobilized');

  sim.executeCommand({ type: 'CALL_RESERVISTS', count: 1800 });
  assert.equal(sim.state.logistics.domainForces.reservistsCalled, 1800);
  assert.equal(sim.state.economy.activeLaborPenaltyPct, 22, 'Full 1,800 reservist callout must apply exact -22.0% labor penalty');
  assert.ok(sim.state.economy.weeklyReceiptsSM < baseWeeklyReceipts);

  const budgetHtml = renderDrawerContent('budget', sim);
  const militaryHtml = renderDrawerContent('military', sim);
  assert.ok(budgetHtml.includes('-22.0%') && budgetHtml.includes('Reservist Workforce Penalty'), 'Budget drawer must display exact active labor penalty');
  assert.ok(militaryHtml.includes('-22.0%') && militaryHtml.includes('Permanent Vacancies / Academy Inductions'), 'Military drawer must display active labor penalty & Academy induction boundary');

  const treasuryBeforeWeek = sim.state.economy.treasurySM;
  const expectedLoss = sim.state.economy.weeklyLaborLossSM;
  const weekMsg = tickEconomyWeekly(sim.state.economy, sim.state.logistics);
  assert.ok(weekMsg && weekMsg.includes('-22%'));
  assert.equal(sim.state.economy.treasurySM, treasuryBeforeWeek - expectedLoss);

  // 2) >30-Day Field March Attrition (and >18-Day Winter threshold) + Live NPC Parley Warning Injection
  const marchSim = new GameSimulation();
  const pp = marchSim.state.logistics.playerParty;
  pp.locationId = 'valedorn_city'; // outside FRIENDLY_DEPOTS
  pp.continuousFieldDays = 30;
  const moraleBeforeAttrition = marchSim.state.logistics.blackBanner.morale;
  const strengthBeforeAttrition = marchSim.state.logistics.blackBanner.mobilizedStrength;

  tickLogisticsDaily(marchSim.state.logistics, marchSim.state.economy, false);
  assert.equal(pp.continuousFieldDays, 31);
  assert.ok(marchSim.state.logistics.blackBanner.morale < moraleBeforeAttrition, 'Exceeding 30 continuous field days must reduce Black Banner morale');
  assert.ok(marchSim.state.logistics.blackBanner.mobilizedStrength < strengthBeforeAttrition, 'Exceeding 30 continuous field days must cause straggler attrition');
  assert.ok(pp.stragglerAttritionTotal >= 1);
  assert.ok(pp.fieldAttritionWarning && pp.fieldAttritionWarning.includes('31 continuous days'));

  const npc = ALL_COGNITIVE_NPCS.find(c => c.id === 'cedric_ravenshield') || ALL_COGNITIVE_NPCS[0];
  const promptPacket = buildCognitivePromptPacket({
    character: npc,
    simState: marchSim.state,
    stanceId: 'marshal_discipline',
    playerPrompt: 'Report on the column.'
  });
  assert.equal(promptPacket.worldContext.continuousFieldDays, 31);
  assert.ok(promptPacket.worldContext.logisticsWarning.includes('31 continuous days'));
  assert.ok(promptPacket.canonSnippets[0].startsWith('[LOGISTICS_ATTRITION_WARNING]'), 'Parley context must inject live field attrition warning');

  // Resupplying at a friendly depot resets continuousFieldDays and clears warning
  pp.locationId = 'blackthorne_keep';
  pp.continuousFieldDays = 5;
  pp.daysWithoutSupply = 5;
  tickLogisticsDaily(marchSim.state.logistics, marchSim.state.economy, false);
  assert.equal(pp.continuousFieldDays, 0);
  assert.equal(pp.fieldAttritionWarning, null);

  // 3) Black Banner Replacement Pipeline & 5) Post-Battle Aftermath Modal (Permanent veteran deaths vs wounded, 28/yr = 1 recruit per 13 days)
  const pipeSim = new GameSimulation();
  const bb = pipeSim.state.logistics.blackBanner;
  assert.equal(bb.permanentDeaths, 0);
  assert.equal(bb.replacementPoolYear, 28);

  pipeSim.applyBattleAftermath({
    victory: true,
    playerCasualties: 10, // 3 permanent deaths (30%), 7 wounded
    enemyCasualties: 140,
    enemyPrisoners: 35,
    nobleCaptives: 2,
    battleTitle: 'Vanguard Clash at Red Fords'
  });
  assert.equal(bb.permanentDeaths, 3, 'Permanent veteran deaths must be recorded separately from wounded');
  assert.equal(bb.wounded, 7, 'Recoverable wounded must be recorded separately from permanent deaths');
  assert.equal(bb.totalSworn, 997);

  // Verify Post-Battle Aftermath Modal & Field Triage before daily ticks
  assert.ok(pipeSim.state.politics.pendingBattleAftermath, 'Completing a battle must populate pendingBattleAftermath');
  assert.equal(pipeSim.state.politics.pendingBattleAftermath.choices.length, 4);
  const aftermathHtml = renderBattleAftermathModalHTML(pipeSim);
  assert.ok(
    aftermathHtml.includes('Field Triage') &&
    aftermathHtml.includes('Ransom Noble Captives') &&
    aftermathHtml.includes('Parole Common Levies on Sworn Oath') &&
    aftermathHtml.includes('Execute Oathbreakers Under Compact Law'),
    'Post-Battle Aftermath Modal must render all 4 grounded decisions with previews'
  );

  const woundedBeforeTriage = pipeSim.state.logistics.blackBanner.wounded;
  const activeBeforeTriage = pipeSim.state.logistics.blackBanner.mobilizedStrength;
  assert.equal(pipeSim.executeCommand({ type: 'RESOLVE_BATTLE_AFTERMATH', choiceId: 'field_triage' }), true);
  assert.equal(pipeSim.state.politics.pendingBattleAftermath, null, 'Resolving aftermath clears pendingBattleAftermath');
  assert.ok(pipeSim.state.logistics.blackBanner.wounded < woundedBeforeTriage, 'Field Triage must return wounded veterans to active duty');
  assert.ok(pipeSim.state.logistics.blackBanner.mobilizedStrength > activeBeforeTriage);

  for (let d = 0; d < 13; d++) {
    tickLogisticsDaily(pipeSim.state.logistics, pipeSim.state.economy, false);
  }
  assert.equal(bb.permanentDeaths, 3, 'A vacancy remains until a Blackthorne Academy graduate passes every qualification and oath step');
  assert.equal(bb.replacementsInductedTotal, 0, 'The retired automatic replacement timer must never create a sworn member');
  assert.equal(bb.totalSworn, 997, 'The sworn roll must not refill without an Academy induction');
  assert.equal(bb.replacementProgressDays, 13, 'The legacy counter now records open-vacancy duration only');

  // 4) 117 Multi-Part Branching Story Chains (5 legacy + 112 authored arcs)
  const originalArcIds = new Set(['crimson_letter_conclave', 'shadow_cipher', 'seven_seals_inquiry', 'blackfen_winter_granary']);
  assert.equal(STORY_ARC_CHAINS.length, 117);
  assert.equal(STORY_ARC_CHAINS.filter(chain => originalArcIds.has(chain.id)).length, 4);
  for (const chain of STORY_ARC_CHAINS) {
    assert.equal(chain.stages.length, 3, `Story chain ${chain.id} must have 3 linked stages`);
  }

  const arcSim = new GameSimulation();
  // Stage 2 must be blocked before Stage 1 sets its flag
  assert.equal(arcSim.triggerDilemma('evt_chain_crimson_2_challenge'), null, 'Stage 2 must not trigger before Stage 1 flag is set');
  assert.ok(arcSim.triggerDilemma('evt_chain_crimson_1_courier'), 'Stage 1 must trigger when no flag is required');
  assert.equal(
    arcSim.executeCommand({
      type: 'RESOLVE_DILEMMA',
      eventId: 'evt_chain_crimson_1_courier',
      choiceId: 'authenticate_vault_wax'
    }),
    true
  );
  assert.equal(arcSim.state.politics.storyFlags.flag_crimson_stage_1, true, 'Resolving Stage 1 must persist setsFlag in storyFlags');

  // Now Stage 2 unlocks via hasRequiredStoryFlag
  assert.equal(
    hasRequiredStoryFlag(
      arcSim.state.politics.storyFlags,
      DILEMMA_EVENTS.find(e => e.id === 'evt_chain_crimson_2_challenge').requiresFlag
    ),
    true
  );
  assert.ok(arcSim.triggerDilemma('evt_chain_crimson_2_challenge'), 'Stage 2 must unlock after Stage 1 flag is set');
  assert.equal(
    arcSim.executeCommand({
      type: 'RESOLVE_DILEMMA',
      eventId: 'evt_chain_crimson_2_challenge',
      choiceId: 'invoke_continuity_charter'
    }),
    true
  );
  assert.equal(arcSim.state.politics.storyFlags.flag_crimson_stage_2, true);
  assert.ok(arcSim.triggerDilemma('evt_chain_crimson_3_caucus'), 'Stage 3 must unlock after Stage 2 flag is set');

  // 6) Overland Fortress Siege State & Modal UI
  const siegeSim = new GameSimulation();
  siegeSim.state.logistics.playerParty.locationId = 'hollow_crown_citadel';
  assert.equal(siegeSim.executeCommand({ type: 'START_SIEGE', locationId: 'hollow_crown_citadel' }), true);
  const siege = siegeSim.state.logistics.activeSieges.hollow_crown_citadel;
  assert.ok(siege && siege.settlementId === 'hollow_crown_citadel');
  const initialWalls = siege.wallIntegrityPct;
  const initialGranary = siege.defenderGranaryDays;

  assert.equal(siegeSim.executeCommand({ type: 'ADVANCE_SIEGE_WORKS', locationId: 'hollow_crown_citadel' }), true);
  assert.equal(siege.timberSiegeWorksPct, 40);
  assert.ok(siege.wallIntegrityPct < initialWalls, 'Advancing siege-works must weaken wall integrity');

  siegeSim.tickActiveSiegesDaily();
  assert.equal(siege.daysElapsed, 1);
  assert.ok(siege.defenderGranaryDays < initialGranary, 'Daily siege tick must deplete defender granary days');

  const siegeModalHtml = renderOverlandSiegeModalHTML(siegeSim, 'hollow_crown_citadel');
  assert.ok(
    siegeModalHtml.includes('Overland Fortress Siege') &&
    siegeModalHtml.includes('Defender Granary Days Remaining') &&
    siegeModalHtml.includes('Timber Siege-Works Progress'),
    'Overland Siege Modal must render defender granary days, timber siege-works, and wall integrity'
  );

  assert.equal(siegeSim.executeCommand({ type: 'LIFT_SIEGE', locationId: 'hollow_crown_citadel' }), true);
  assert.equal(siegeSim.state.logistics.activeSieges.hollow_crown_citadel, undefined);
});

test('35. Sprint 3: Full Save/Load Round-Trip for Sprint 2 State, Cognitive Context Injection, 20 Character Artworks, 16 Soundtrack MP3s & Live AI/TTS Diagnostic', async () => {
  // 1) Full Save/Load Round-Trip (exportSnapshot/importSnapshot & toJSON/loadFromSnapshot)
  const sourceSim = new GameSimulation();
  sourceSim.declareWar('valedorn', { attackerPolityId: 'garamov_domain', casusBelli: 'border_claim' });
  sourceSim.state.logistics.playerParty.locationId = 'blackfen';
  sourceSim.state.logistics.playerParty.currentNodeId = 'blackfen';
  sourceSim.executeCommand({ type: 'START_SIEGE', locationId: 'blackfen' });
  sourceSim.executeCommand({ type: 'ADVANCE_SIEGE_WORKS', locationId: 'blackfen' });
  sourceSim.tickActiveSiegesDaily();

  sourceSim.state.logistics.reservistsCalled = 1800;
  recalculateBudgetProjection(sourceSim.state.economy, sourceSim.state.logistics);
  sourceSim.state.logistics.continuousFieldDays = 34;
  sourceSim.state.logistics.stragglerAttritionTotal = 19;
  sourceSim.state.logistics.fieldAttritionWarning = 'EXTENDED MARCH ATTRITION: 34 continuous days in the field without depot resupply (-6 stragglers, -2.5 morale/day).';
  sourceSim.state.logistics.permanentDeaths = 14;
  sourceSim.state.logistics.replacementPoolYear = 28;
  sourceSim.state.logistics.replacementProgressDays = 9.5;
  sourceSim.state.logistics.replacementsInductedTotal = 3;

  sourceSim.state.politics.storyFlags = {
    flag_crimson_stage_1: true,
    flag_crimson_stage_2: true,
    flag_seals_stage_1: true,
    flag_ashen_stage_1: true,
    flag_compact_stage_1: true
  };

  sourceSim.recordBattleAftermath({
    scenarioId: 'frostgate_pass',
    locationId: 'frostgate',
    result: 'VICTORY',
    summary: 'Lord Eldar held the basalt gorge against Varkhan vanguard.',
    friendlyForces: [
      { id: 'f1', count: 165, maxCount: 200, routing: false },
      { id: 'f2', count: 140, maxCount: 160, routing: false }
    ],
    enemyForces: [
      { id: 'e1', count: 60, maxCount: 220, routing: true }
    ]
  });

  const sourceSiegeWorksPct = sourceSim.state.logistics.activeSieges.blackfen.timberSiegeWorksPct;
  const snapshotJson = sourceSim.toJSON();
  const restoredSim = new GameSimulation();
  assert.ok(restoredSim.loadFromSnapshot(snapshotJson), 'loadFromSnapshot must succeed cleanly');

  // Assert zero schema loss across all Sprint 2 fields
  assert.ok(restoredSim.state.logistics.activeSieges.blackfen, 'Active blackfen siege must survive save/load round-trip');
  assert.equal(restoredSim.state.logistics.activeSieges.blackfen.timberSiegeWorksPct, sourceSiegeWorksPct);
  assert.equal(restoredSim.state.logistics.activeSieges.blackfen.daysElapsed, 1);
  assert.equal(restoredSim.state.logistics.activeSiege?.settlementId, 'blackfen');
  assert.equal(restoredSim.state.logistics.domainForces.reservistsCalled, 1800);
  assert.equal(restoredSim.state.economy.activeLaborPenaltyPct, 22);
  assert.ok(restoredSim.state.economy.weeklyLaborLossSM > 0, 'Weekly labor loss SM must be preserved/recomputed on load');
  assert.equal(restoredSim.state.logistics.playerParty.continuousFieldDays, 34);
  assert.equal(restoredSim.state.logistics.playerParty.stragglerAttritionTotal, 19);
  assert.ok(restoredSim.state.logistics.playerParty.fieldAttritionWarning.includes('34 continuous days'));
  assert.equal(restoredSim.state.logistics.blackBanner.permanentDeaths, 14);
  assert.equal(restoredSim.state.logistics.blackBanner.replacementPoolYear, 28);
  assert.equal(restoredSim.state.logistics.blackBanner.replacementProgressDays, 9.5);
  assert.equal(restoredSim.state.logistics.blackBanner.replacementsInductedTotal, 3);
  assert.equal(restoredSim.state.politics.storyFlags.flag_crimson_stage_2, true);
  assert.equal(restoredSim.state.politics.storyFlags.flag_seals_stage_1, true);
  assert.equal(restoredSim.state.politics.storyFlags.flag_ashen_stage_1, true);
  assert.equal(restoredSim.state.politics.storyFlags.flag_compact_stage_1, true);
  assert.ok(restoredSim.state.politics.pendingBattleAftermath, 'pendingBattleAftermath must survive save/load round-trip');
  assert.equal(restoredSim.state.politics.pendingBattleAftermath.outcome, 'victory');
  assert.equal(restoredSim.state.politics.pendingBattleAftermath.prisonersCaptured > 0, true);

  // 2) Inject Sprint 2 World State into Cognitive NPC Context
  const packet = buildCognitivePromptPacket({
    npc: CANON_CHARACTERS.find(c => c.id === 'corvin_ashcroft'),
    mode: 'say',
    playerInput: 'Give me the ledger assessment on our siege works, reservist labor penalty, and permanent Banner casualties.',
    simState: restoredSim.state
  });
  assert.ok(Array.isArray(packet.worldContext.activeSieges) && packet.worldContext.activeSieges.length === 1);
  assert.equal(packet.worldContext.activeSieges[0].settlementId, 'blackfen');
  assert.equal(packet.worldContext.reservistsCalled, 1800);
  assert.equal(packet.worldContext.reservistLaborPenaltyPct, 22);
  assert.equal(packet.worldContext.continuousFieldDays, 34);
  assert.equal(packet.worldContext.permanentBannerDeaths, 14);
  assert.ok(packet.worldContext.resolvedStoryFlags.includes('flag_crimson_stage_2'));
  assert.ok(
    packet.canonSnippets.some(s => s.includes('[SPRINT2_CAMPAIGN_STATE]') && s.includes('-22%') && s.includes('14 permanent veteran deaths')),
    'Cognitive prompt packet canonSnippets must inject [SPRINT2_CAMPAIGN_STATE] with labor penalty, sieges, casualties, and story flags'
  );

  // 3) All 20 New Character Artworks Exist on Disk & Are Wired Across Rosters + 97-Item Codex
  assert.equal(NEW_20_CHARACTER_ARTWORKS.length, 20, 'Expected all 20 new character artworks');
  assert.equal(NEW_20_CHARACTER_ART_CODEX.length, 20, 'Expected 20 entries in NEW_20_CHARACTER_ART_CODEX');
  assert.equal(ALL_97_CANON_JPG_CODEX.length, 97, 'Expected 77 + 20 = 97 entries in ALL_97_CANON_JPG_CODEX');
  for (const item of NEW_20_CHARACTER_ARTWORKS) {
    const artPath = typeof item === 'string' ? item : (item.path || item.src);
    assert.ok(artPath && fs.existsSync(artPath), `Missing new character artwork file on disk: ${artPath}`);
    const stat = fs.statSync(artPath);
    assert.ok(stat.size > 10_000, `Character artwork file unexpectedly small: ${artPath}`);
  }
  const newlyWiredCanonIds = [
    'evelia_rosethorne', 'valric_thornwall', 'lysa_quill', 'edwyn_marr',
    'corvin_hale', 'mirena_vaust', 'maeron_dusk', 'othric_pell',
    'edrin_vale', 'severic_nhal', 'dragomir_vukovic', 'tumar_bek',
    'renna_vale', 'jorin_vass', 'mina_pell', 'sela_fen'
  ];
  for (const cid of newlyWiredCanonIds) {
    const ch = CANON_CHARACTERS.find(c => c.id === cid);
    assert.ok(ch && ch.art && fs.existsSync(ch.art), `Canon character ${cid} must be wired to an existing JPG portrait`);
    assert.equal(getPortraitTier(ch), 1, `Canon character ${cid} must resolve as Tier 1 portrait`);
  }
  const maren = REGIONAL_LEADERS_12.find(c => c.id === 'maren_coldwell');
  assert.ok(maren && maren.art && fs.existsSync(maren.art), 'Maren Coldwell in REGIONAL_LEADERS_12 must resolve her dedicated JPG');
  for (const cand of COURTSHIP_CANDIDATES) {
    assert.ok(cand.art && fs.existsSync(cand.art), `Courtship candidate ${cand.id} must have a valid Tier-1 JPG portrait`);
  }
  const invHtml = renderDrawerContent('inventory', restoredSim);
  assert.ok(invHtml.includes('NIGHTFALL%20AND%20THE%20BLACK%20WARRANT%20ARMOR') || invHtml.includes('NIGHTFALL AND THE BLACK WARRANT ARMOR'), 'Inventory drawer must feature Nightfall Armor of House Garamov plate');
  const encHtml = renderDrawerContent('encyclopedia', restoredSim);
  assert.ok(encHtml.includes('97-Artwork Illustrated Canon Codex'), 'Encyclopedia drawer must advertise all 97 canonical artworks');

  // 4) All 16 Contextual Soundtrack MP3s Exist on Disk & Resolve Contextually
  assert.ok(SOUNDTRACK_LICENSE_NOTICE.includes('assets/songs/') && SOUNDTRACK_LICENSE_NOTICE.includes('Adrian von Ziegler'), 'Soundtrack license notice must document assets/songs/ licensing');
  assert.equal(SOUNDTRACK_16.length, 16, 'Expected all 16 contextual soundtrack tracks');
  for (const track of SOUNDTRACK_16) {
    const diskPath = track.path.replace(/^\.\//, '');
    assert.ok(fs.existsSync(diskPath), `Missing soundtrack MP3 on disk: ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 50_000, `Soundtrack MP3 unexpectedly small (<50KB): ${diskPath}`);
  }
  assert.equal(resolveContextualMusicTrack({ characterId: 'aliya_jamiyeva' }).id, 'lady_of_the_dawn');
  assert.equal(resolveContextualMusicTrack({ characterId: 'darius_varkhan' }).id, 'salems_secret');
  assert.equal(resolveContextualMusicTrack({ characterId: 'vhalzareth' }).id, 'goetia_dark_magic');
  assert.equal(resolveContextualMusicTrack({ characterId: 'aldric_iii' }).id, 'for_the_king');
  assert.equal(resolveContextualMusicTrack({ eventType: 'battle' }).id, 'the_wolf_and_the_moon');
  assert.equal(resolveContextualMusicTrack({ eventType: 'overland_siege' }).id, 'the_wolf_and_the_moon');
  assert.equal(resolveContextualMusicTrack({ eventType: 'battle_aftermath' }).id, 'realm_of_the_fallen_king');
  assert.equal(resolveContextualMusicTrack({ eventType: 'book_reader' }).id, 'realm_of_the_fallen_king');
  assert.equal(resolveContextualMusicTrack({ eventType: 'dilemma' }).id, 'prophecy');

  // 5) One-Click Live AI & Voice Connection Diagnostic (honest failure & schema verification)
  const aiModalHtml = renderAISettingsModalHTML();
  assert.ok(aiModalHtml.includes('data-action="test-ai-connection"'));
  assert.ok(aiModalHtml.includes('Test Live AI &amp; Voice Connection'));

  // When mode is offline, testLiveAiAndVoiceConnection must honestly report ok: false (never fabricate success)
  saveAIEngineSettings({ preset: 'offline', mode: 'offline' });
  const offlineDiag = await testLiveAiAndVoiceConnection();
  assert.equal(offlineDiag.ok, false, 'Offline mode must never fabricate live AI connection success');
  assert.equal(offlineDiag.schemaValid, false);
  assert.equal(typeof offlineDiag.ttsReady, 'boolean');

  // When a live provider returns HTTP 200 with valid JSON schema, diagnostic reports ok: true & schemaValid: true
  const origFetch = globalThis.fetch;
  try {
    saveAIEngineSettings({
      preset: 'openrouter_free',
      mode: 'custom_cloud',
      baseUrl: 'https://openrouter.ai/api/v1',
      model: 'google/gemma-4-31b-it:free',
      apiKey: 'sk-or-test-key'
    });
    globalThis.fetch = async (url) => {
      if (String(url).includes('/api/tts-status') || String(url).includes('/api/status')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            providers: { gemini: true, elevenlabs: false, openai: false, groq: false },
            ttsProviders: { geminiTts: true, elevenlabs: false, openaiTts: false, groqTts: false },
            activeTtsChain: ['gemini_tts', 'web_speech_synth']
          })
        };
      }
      const payload = {
        model: 'google/gemma-4-31b-it:free',
        provider: 'openrouter_free',
        reply_text: 'The ledgers at Blackthorne Keep are balanced to the last silver mark.',
        emotional_state: { primary: 'measured', intensity: 0.65 },
        choices: [{
          message: {
            content: JSON.stringify({
              speech: 'The ledgers at Blackthorne Keep are balanced to the last silver mark.',
              actionBeat: 'touches the iron seal at his collar',
              tone: 'measured',
              intent: 'CONFIDENTIAL_COUNSEL',
              stanceDelta: 1,
              trustDelta: 1
            })
          }
        }]
      };
      return {
        ok: true,
        status: 200,
        json: async () => payload,
        text: async () => JSON.stringify(payload)
      };
    };
    const liveDiag = await testLiveAiAndVoiceConnection();
    assert.equal(liveDiag.ok, true);
    assert.equal(liveDiag.httpStatus, 200);
    assert.equal(liveDiag.schemaValid, true);
    assert.equal(liveDiag.ttsReady, true);
    assert.ok(liveDiag.latencyMs >= 0);
  } finally {
    globalThis.fetch = origFetch;
    saveAIEngineSettings({ preset: 'auto_free', mode: 'auto' });
  }
});

test('36. Sprint 4 Living Realm: Deterministic 40-Day Soak Test, Identical Seed Replay & Emergent Causal Chain', () => {
  // 1) Determinism & 40-Day Soak across two identically seeded simulations
  const simA = new GameSimulation({ seed: 424242 });
  const simB = new GameSimulation({ seed: 424242 });
  simA.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);
  simB.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);

  simA.stepDay(40);
  simB.stepDay(40);

  const invA = simA.validateInvariants();
  assert.equal(invA.ok, true, `Invariant violations after 40-day soak: ${invA.errors.join('; ')}`);
  assert.equal(simA.state.livingRealm.tickCounter, 40);
  assert.equal(simA.state.livingRealm.lastTickReport.passesExecuted.length, 7);

  // Bit-for-bit deterministic replay on same seed
  assert.equal(simA.state.economy.treasurySM, simB.state.economy.treasurySM);
  assert.equal(simA.state.economy.grainStoresT, simB.state.economy.grainStoresT);
  assert.equal(simA.state.livingRealm.causalEvents.length, simB.state.livingRealm.causalEvents.length);
  assert.equal(
    simA.state.livingRealm.polityPolitics.garamov_domain.legitimacy,
    simB.state.livingRealm.polityPolitics.garamov_domain.legitimacy
  );
  assert.deepEqual(
    simA.state.livingRealm.tradeRoutes.map(r => ({ id: r.id, status: r.status, flow: r.currentFlowRatio })),
    simB.state.livingRealm.tradeRoutes.map(r => ({ id: r.id, status: r.status, flow: r.currentFlowRatio }))
  );

  // Autonomous NPCs executed concrete utility-scored decisions during the 40-day soak
  const actedAgents = Object.values(simA.state.livingRealm.npcAgents).filter(a => Boolean(a.lastAction));
  assert.ok(actedAgents.length >= 4, `Expected >=4 autonomous NPCs to act over 40 days, got ${actedAgents.length}`);

  // 2) Cross-System Emergent Causal Chain: Siege on Blackfen -> Disrupted Grain Corridor -> Price Spike & Unrest -> Causal Chronicle
  const simC = new GameSimulation({ seed: 919191 });
  simC.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);
  const initialGrainPrice = simC.state.economy.marketHistory.goldmereGrainPrice;
  const initialReceipts = simC.state.economy.annualReceiptsSM;
  simC.declareWar('valedorn', { casusBelli: 'border_claim', warGoals: ['blackfen'] });
  simC.state.logistics.playerParty.locationId = 'blackfen';
  simC.startOverlandSiege('blackfen');
  simC.stepDay(8);

  const grainRoute = simC.state.livingRealm.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  assert.ok(['disrupted', 'blockaded'].includes(grainRoute.status), `Expected Blackfen siege to disrupt Goldmere Grain Corridor, got ${grainRoute.status}`);
  assert.ok(simC.state.economy.marketHistory.goldmereGrainPrice > initialGrainPrice, 'Disrupted grain route must raise Goldmere grain spot price');
  assert.ok(simC.state.economy.tradeFlowMultiplier < 1.0, 'Disrupted corridor must lower economy tradeFlowMultiplier');
  assert.ok(simC.state.economy.annualReceiptsSM < initialReceipts, 'Lower tradeFlowMultiplier must visibly reduce annual SM receipts');

  const routeDisruptEv = simC.state.livingRealm.causalEvents.find(e => e.type === 'TRADE_ROUTE_DISRUPTED');
  assert.ok(routeDisruptEv, 'Must emit TRADE_ROUTE_DISRUPTED causal event');
  assert.ok(Array.isArray(routeDisruptEv.rootCauses) && routeDisruptEv.rootCauses.length >= 1, 'Causal event must preserve rootCauses[]');

  // Verify battle outcome couples directly to legitimacy and Cedric Ravenshield political leverage
  const levBefore = simC.state.livingRealm.polityPolitics.garamov_domain.commanderLeverage.cedric_ravenshield;
  simC.recordBattleAftermath({ title: 'Skirmish at Blackfen Causeway', outcome: 'victory', enemyLosses: 140, playerLosses: 8, ransomValueSM: 450 });
  const levAfter = simC.state.livingRealm.polityPolitics.garamov_domain.commanderLeverage.cedric_ravenshield;
  assert.ok(levAfter > levBefore, 'Battle victory must elevate commander political leverage');

  // Verify Living Realm UI drawers render new systemic data without errors
  const tradeHtml = renderDrawerContent('trade', simC);
  const dipHtml = renderDrawerContent('diplomacy', simC);
  const milHtml = renderDrawerContent('military', simC);
  const chronHtml = renderDrawerContent('chronicle', simC);
  assert.ok(tradeHtml.includes('Continental Trade Corridors') && tradeHtml.includes('Goldmere Grain Corridor'));
  assert.ok(dipHtml.includes('Sovereign Legitimacy, Conspiracy'));
  assert.ok(milHtml.includes('Supply Line Reachability') && milHtml.includes('Political Leverage'));
  assert.ok(chronHtml.includes('Causal Campaign Chronicle Ledger') && chronHtml.includes('Causal Chain:'));
});

test('37. Sprint 4 Epistemic Isolation, Two-Tier Salience Memory & Directed Relationship Asymmetry', () => {
  const sim = new GameSimulation({ seed: 7331 });
  const rp = new RoleplayEngine(sim);

  // 1) Directed relationship asymmetry: A -> B is strictly independent of B -> A
  const rovanToEldarBefore = getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov').trust;
  const eldarToRovanBefore = getDirectedRelationship(sim.state, 'eldar_garamov', 'rovan_iii').trust;
  recordDirectedRelationshipDelta(sim.state, 'rovan_iii', 'eldar_garamov', { trust: -15, rivalry: 12 }, {
    label: 'Refused Rimegard pass demand',
    axis: 'rivalry',
    delta: 12
  });
  assert.equal(getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov').trust, rovanToEldarBefore - 15);
  assert.equal(getDirectedRelationship(sim.state, 'eldar_garamov', 'rovan_iii').trust, eldarToRovanBefore, 'Reverse edge B -> A must not be mutated');

  // 2) Epistemic Isolation: Event at Blackthorne Keep is known locally immediately, NOT known at Aurevannis until courier arrives
  queueEpistemicEvent(sim.state, sim.graph, {
    eventId: 'ev_secret_frostgate_bridge',
    summary: 'Frostgate inner portcullis winch snapped during night watch inspection.',
    originNodeId: 'blackthorne_keep',
    source: 'Blackthorne Watch',
    kind: 'fact',
    confidence: 0.96,
    tags: ['frostgate', 'fortification']
  });

  const aliyaKnownDay1 = getNpcEpistemicView(sim.state, 'aliya_jamiyeva');
  const dariusKnownDay1 = getNpcEpistemicView(sim.state, 'darius_varkhan');
  assert.ok(aliyaKnownDay1.knownFacts.some(f => f.eventId === 'ev_secret_frostgate_bridge'), 'Local NPC at Blackthorne Keep must know immediately');
  assert.equal(dariusKnownDay1.knownFacts.some(f => f.eventId === 'ev_secret_frostgate_bridge'), false, 'Distant NPC in Aurevannis must NOT know before courier travel');

  // Verify Context Assembler respects epistemic boundary (does NOT leak Frostgate winch event to Darius on Day 1)
  const dariusChar = rp.brain.getCharacter('darius_varkhan');
  const dariusPacketDay1 = assembleCognitiveContextPacket({
    character: dariusChar,
    record: rp.brain.getRecord('darius_varkhan'),
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'What do you hear from Frostgate?'
  });
  assert.equal(
    dariusPacketDay1.epistemicContext.knownFacts.some(f => f.eventId === 'ev_secret_frostgate_bridge'),
    false,
    'Context Assembler must enforce epistemic isolation for distant NPC'
  );

  // Advance enough days for physical courier (~55 km/day) to reach Aurevannis
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);
  sim.stepDay(25);
  const dariusKnownAfterTravel = getNpcEpistemicView(sim.state, 'darius_varkhan');
  assert.ok(
    dariusKnownAfterTravel.knownFacts.some(f => f.eventId === 'ev_secret_frostgate_bridge'),
    'Distant NPC in Aurevannis must receive fact once courier travel days elapse'
  );

  // 3) Two-Tier Bounded Salience Memory Consolidation & Save/Load Persistence
  for (let i = 0; i < 48; i++) {
    writeNpcEpisodicMemory(sim.state, 'aliya_jamiyeva', {
      day: i + 1,
      kind: i === 47 ? 'VOW' : 'NOTE',
      summary: i === 47 ? 'Eldar swore an unbreakable winter granary vow with Aliya.' : `Routine ledger audit #${i}`,
      emotionalImpact: i === 47 ? 0.85 : 0.1,
      salience: i === 47 ? 0.96 : 0.35
    });
  }
  const aliyaRec = rp.brain.getRecord('aliya_jamiyeva');
  assert.ok(aliyaRec.episodic.length <= 40, 'Episodic memory must stay strictly bounded <= 40');
  assert.ok(aliyaRec.semanticMemories.length <= 24, 'Semantic memory must stay strictly bounded <= 24');
  assert.ok(aliyaRec.semanticMemories.some(sm => sm.summary.includes('unbreakable winter granary vow')), 'High-salience vow must consolidate into semanticMemories');

  const rovanTrustBeforeSave = getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov').trust;
  assert.ok(rovanTrustBeforeSave <= rovanToEldarBefore - 15, 'Rovan trust must retain or deepen negative shift over 25 days');
  const snap = sim.exportSnapshot();
  const simRestored = new GameSimulation({ seed: 1 });
  simRestored.importSnapshot(snap);
  const restoredAliya = simRestored.state.npcMemories.aliya_jamiyeva;
  assert.ok(restoredAliya.semanticMemories.some(sm => sm.summary.includes('unbreakable winter granary vow')), 'Semantic memories must survive save/load');
  assert.equal(getDirectedRelationship(simRestored.state, 'rovan_iii', 'eldar_garamov').trust, rovanTrustBeforeSave);
});

test('38. Sprint 4 Legacy Sprint 3 Save Migration -> Tick -> Serialize -> Deserialize Lossless Equality', () => {
  // Construct a genuine legacy Sprint 3 save (no schemaVersion, version 1.0.0, no livingRealm)
  const baseSim = new GameSimulation({ seed: 551199 });
  const legacyObj = JSON.parse(baseSim.exportSnapshot());
  delete legacyObj.livingRealm;
  delete legacyObj.meta.schemaVersion;
  delete legacyObj.meta.rngCalls;
  legacyObj.meta.version = '1.0.0';
  legacyObj.meta.battlesWon = 2;
  legacyObj.politics.storyFlags = { s2_chain_winter_ledger_1: true };
  legacyObj.logistics.domainForces.reservistsCalled = 600;

  const migratedSim = new GameSimulation({ seed: 1 });
  migratedSim.importSnapshot(JSON.stringify(legacyObj));

  assert.equal(migratedSim.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(migratedSim.state.meta.version, '5.0.0');
  assert.equal(migratedSim.state.meta.migratedFromVersion, 3);
  assert.ok(migratedSim.state.livingRealm && migratedSim.state.livingRealm.tradeRoutes.length === 6);
  assert.equal(migratedSim.validateInvariants().ok, true);

  // Tick 10 days, serialize, restore into a second simulation, then tick both 5 more days -> identical deterministic continuation
  migratedSim.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);
  migratedSim.stepDay(10);
  const v4Snapshot = migratedSim.exportSnapshot();

  const continuedSim = new GameSimulation({ seed: 1 });
  continuedSim.importSnapshot(v4Snapshot);
  assert.equal(continuedSim.validateInvariants().ok, true);

  migratedSim.stepDay(5);
  continuedSim.stepDay(5);

  assert.equal(migratedSim.state.economy.treasurySM, continuedSim.state.economy.treasurySM);
  assert.equal(migratedSim.state.economy.grainStoresT, continuedSim.state.economy.grainStoresT);
  assert.equal(migratedSim.state.livingRealm.tickCounter, continuedSim.state.livingRealm.tickCounter);
  assert.equal(migratedSim.state.livingRealm.causalEvents.length, continuedSim.state.livingRealm.causalEvents.length);
  assert.equal(
    migratedSim.state.livingRealm.polityPolitics.garamov_domain.legitimacy,
    continuedSim.state.livingRealm.polityPolitics.garamov_domain.legitimacy
  );
});

test('39. Sprint 4 Offline Zero-Network Default vs Live AI Strict Schema Validation & Graceful Fallback', async () => {
  const sim = new GameSimulation({ seed: 8080 });
  const rp = new RoleplayEngine(sim);
  const aliya = rp.brain.getCharacter('aliya_jamiyeva');
  const aliyaRec = rp.brain.getRecord('aliya_jamiyeva');

  // 1) Offline mode makes ZERO network calls
  saveAIEngineSettings({ preset: 'offline' });
  configureGeminiBridge({ mode: 'offline_local', endpointUrl: null });
  let networkCalls = 0;
  const spyFetch = async () => {
    networkCalls++;
    throw new Error('Network must not be called in offline mode');
  };
  const offlineRes = await generateCognitiveResponse({
    character: aliya,
    record: aliyaRec,
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'How do our winter granaries hold?',
    fetchImpl: spyFetch
  });
  assert.equal(networkCalls, 0, 'Offline mode must make zero network calls');
  assert.equal(offlineRes.mode, 'OFFLINE_FALLBACK');
  assert.ok(offlineRes.reply_text && offlineRes.reply_text.length > 20);

  // 2) Strict schema validator rejects malformed / empty payloads
  assert.equal(validateCognitiveResponsePayload(null).valid, false);
  assert.equal(validateCognitiveResponsePayload({ foo: 'bar' }).valid, false);
  assert.equal(validateCognitiveResponsePayload({ reply_text: '' }).valid, false);
  assert.equal(validateCognitiveResponsePayload({ reply_text: 'Hold the pass.', relationship_deltas: { trust: 99 } }).normalized.relationship_deltas.trust, 12);

  // 3) Live mode with malformed JSON & HTTP 502 gracefully degrades when allowOfflineFallback is true
  saveAIEngineSettings({ preset: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'sk-test-only' });
  configureGeminiBridge({ endpointUrl: '/api/npc/converse', model: 'google/gemma-4-31b-it:free' });

  const malformedFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ unexpected_key: 123 })
  });
  const degradedMalformed = await generateCognitiveResponse({
    character: aliya,
    record: aliyaRec,
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Report the Frostgate customs roll.',
    allowOfflineFallback: true,
    fetchImpl: malformedFetch
  });
  assert.equal(degradedMalformed.mode, 'OFFLINE_FALLBACK');
  assert.equal(degradedMalformed.degradedFromLive, true);
  assert.ok(degradedMalformed.reply_text.length > 15);

  const error502Fetch = async () => ({
    ok: false,
    status: 502,
    json: async () => ({ errorMessage: 'Bad Gateway' })
  });
  const strictErr = await generateCognitiveResponse({
    character: aliya,
    record: aliyaRec,
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Report the Frostgate customs roll.',
    allowOfflineFallback: false,
    fetchImpl: error502Fetch
  });
  assert.equal(strictErr.ok, false);
  assert.equal(strictErr.mode, 'LIVE_ERROR');
  assert.equal(strictErr.errorCode, 502);

  // Reset bridge cleanly to offline default
  saveAIEngineSettings({ preset: 'offline' });
  configureGeminiBridge({ mode: 'offline_local', endpointUrl: null });
});

test('40. Sprint 5 Intelligence Selectors: Real State Binding, Command Separation & Graceful Unavailable Empty States', async () => {
  const {
    selectDailyBriefing,
    selectRoyalDispatches,
    selectPoliticalSituation,
    selectEconomicSituation,
    selectMilitarySituation,
    selectAtlasLayerState,
    selectLocationDossier
  } = await import('../game/selectors/world-intelligence.js');

  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  const beforeSnap = JSON.stringify(sim.state);

  const briefing = selectDailyBriefing(sim);
  assert.equal(briefing.available, true);
  assert.equal(briefing.day, 1);
  assert.ok(Array.isArray(briefing.shifts) && briefing.shifts.length >= 1);

  const dispatches = selectRoyalDispatches(sim);
  assert.equal(dispatches.available, true);
  assert.ok(dispatches.items.length >= 1);
  for (const d of dispatches.items) {
    assert.ok(['Confirmed', 'Reported', 'Unverified Rumor'].includes(d.reliability), `Invalid dispatch reliability tag: ${d.reliability}`);
  }

  const pol = selectPoliticalSituation(sim);
  assert.equal(pol.available, true);
  assert.equal(pol.electorsRequired, 4);
  assert.equal(pol.electorsTotal, 7);
  assert.ok(pol.polities.some(p => p.id === 'garamov_domain'));
  assert.ok(pol.polities.some(p => p.id === 'valedorn'));

  const eco = selectEconomicSituation(sim);
  assert.equal(eco.available, true);
  assert.equal(eco.treasurySM, 38500);
  assert.equal(eco.grainStoresT, 1900);
  assert.ok(eco.routes.length >= 6);

  // Strict canonical command separation: Black Banner (Eldar/Cedric) vs Garam Imperial Army (Rovan/Hadran)
  const mil = selectMilitarySituation(sim);
  assert.equal(mil.available, true);
  assert.equal(mil.blackBannerCommand.mobilizedStrength, 200);
  assert.equal(mil.blackBannerCommand.totalSworn, 1000);
  assert.equal(mil.blackBannerCommand.secondInCommandId, 'cedric_ravenshield');
  assert.equal(mil.garamImperialCommand.commanderId, 'hadran_keld');
  assert.equal(mil.garamImperialCommand.exactFieldStrength.available, false, 'Untracked foreign Imperial muster strength must return unavailable instead of fabricated numbers');
  assert.ok(mil.garamImperialCommand.exactFieldStrength.reason.length > 5);

  const atlas = selectAtlasLayerState(sim);
  assert.equal(atlas.available, true);
  assert.ok(atlas.counts.settlements >= 15);
  assert.ok(atlas.counts.disputedFrontiers >= 2);

  const btDossier = selectLocationDossier(sim, 'blackthorne_keep');
  assert.equal(btDossier.available, true);
  assert.equal(btDossier.id, 'blackthorne_keep');
  assert.ok(btDossier.connections.length >= 1);
  assert.ok(btDossier.presentCharacters.some(c => c.id === 'aliya_jamiyeva'));

  // Graceful unavailable states on missing/untracked entities (zero fabricated fallbacks)
  assert.equal(selectDailyBriefing(null).available, false);
  assert.equal(selectLocationDossier(sim, 'nonexistent_keep_xyz').available, false);

  // Selectors must remain strictly read-only (zero state mutation)
  assert.equal(JSON.stringify(sim.state), beforeSnap, 'Read-only intelligence selectors must never mutate simulation state');
});

test('41. Sprint 5 Unified Entity Deep-Linking (EntityNavigator) Across Dashboard, Dossier, Atlas & Chronicle', async () => {
  const { EntityNavigator } = await import('../game/ui/entity-navigation.js');
  const visits = [];
  const nav = new EntityNavigator({
    onOpenCharacterDossier: (id, meta) => visits.push({ kind: 'dossier', id, canGoBack: meta.canGoBack }),
    onFocusLocation: (id) => visits.push({ kind: 'location', id }),
    onFocusPolity: (id) => visits.push({ kind: 'polity', id }),
    onOpenChronicle: (filters, opts) => visits.push({ kind: 'chronicle', filters, highlightEventId: opts.highlightEventId }),
    onOpenCourtDashboard: (section) => visits.push({ kind: 'court', section }),
    onOpenParley: (id) => visits.push({ kind: 'parley', id })
  });

  nav.openCourtDashboard('briefing');
  nav.openCharacterDossier('aliya_jamiyeva');
  nav.openCharacterDossier('rovan_iii');
  nav.focusLocation('blackfen');
  nav.openChronicle({ characterId: 'rovan_iii' }, { highlightEventId: 'ev_canon_dawn_watch' });

  assert.equal(nav.canGoBack(), true);
  assert.equal(visits.length, 5);
  assert.equal(visits[1].kind, 'dossier');
  assert.equal(visits[1].id, 'aliya_jamiyeva');
  assert.equal(visits[2].id, 'rovan_iii');
  assert.equal(visits[2].canGoBack, true);
  assert.equal(visits[3].kind, 'location');
  assert.equal(visits[3].id, 'blackfen');
  assert.equal(visits[4].kind, 'chronicle');
  assert.equal(visits[4].highlightEventId, 'ev_canon_dawn_watch');

  // Back-navigation stack unwinds cleanly
  assert.equal(nav.goBack(), true);
  assert.equal(visits[visits.length - 1].kind, 'location');
  assert.equal(visits[visits.length - 1].id, 'blackfen');

  assert.equal(nav.goBack(), true);
  assert.equal(visits[visits.length - 1].kind, 'dossier');
  assert.equal(visits[visits.length - 1].id, 'rovan_iii');
});

test('42. Sprint 5 Interactive NPC Character Dossiers: Directed A->B vs B->A Edges, Epistemic Separation & Memory Ledger', async () => {
  const { selectCharacterDossier } = await import('../game/selectors/world-intelligence.js');
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');
  const { recordDirectedRelationshipDelta } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  recordDirectedRelationshipDelta(sim.state, 'rovan_iii', 'eldar_garamov', { trust: -14, rivalry: +12 }, {
    id: 'test_frontier_clash',
    label: 'Frostgate transit denied',
    axis: 'trust',
    delta: -14,
    sourceEventId: 'ev_test'
  });

  const rovanDossier = selectCharacterDossier(sim, 'rovan_iii');
  assert.equal(rovanDossier.available, true);
  assert.equal(rovanDossier.id, 'rovan_iii');
  const eldarRel = rovanDossier.relationships.find(r => r.otherId === 'eldar_garamov');
  assert.ok(eldarRel, 'Rovan dossier must include directed relationship with Eldar');
  assert.notEqual(eldarRel.outgoing.trust, eldarRel.incoming.trust, 'Bidirectional A->B vs B->A trust values must remain independent');

  assert.ok(Array.isArray(rovanDossier.epistemic.establishedFacts) && rovanDossier.epistemic.establishedFacts.length >= 1);
  assert.ok(Array.isArray(rovanDossier.epistemic.characterBeliefs) && rovanDossier.epistemic.characterBeliefs.length >= 1);
  assert.equal(rovanDossier.epistemic.rumors.available, false);

  const odranDossier = selectCharacterDossier(sim, 'odran_voss');
  assert.ok(Array.isArray(odranDossier.epistemic.rumors) && odranDossier.epistemic.rumors.length >= 1);

  assert.equal(selectCharacterDossier(sim, 'unknown_npc_999').available, false);

  const html = renderCharacterDossierModalHTML(sim, 'rovan_iii', { canGoBack: true });
  assert.ok(html.includes('Established Facts'));
  assert.ok(html.includes('Character Beliefs'));
  assert.ok(html.includes('Rumors / Unverified Intelligence'));
  assert.ok(html.includes('data-action="open-dossier"'));
  assert.ok(html.includes('data-action="nav-back"'));
  assert.ok(html.includes('No Verified Reports'));
});

test('43. Sprint 5 Searchable & Filterable World Chronicle: Multi-Facet Filtering, Causal Links & Empty State', async () => {
  const { selectFilteredChronicle } = await import('../game/selectors/world-intelligence.js');
  const { renderWorldChronicleDrawerHTML } = await import('../game/ui/world-chronicle.js');

  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  sim.declareWar('valedorn', { casusBelli: 'border_claim', warGoals: ['blackfen'] });
  sim.state.logistics.playerParty.locationId = 'blackfen';
  sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'blackfen' });
  sim.stepDay(6);

  const allFeed = selectFilteredChronicle(sim, {});
  assert.equal(allFeed.available, true);
  assert.ok(allFeed.totalCount >= 2);
  assert.equal(allFeed.matchedCount, allFeed.totalCount);

  const searchAldric = selectFilteredChronicle(sim, { query: 'Aldric' });
  assert.ok(searchAldric.matchedCount >= 1);
  assert.ok(searchAldric.entries.every(e => `${e.title} ${e.text} ${(e.rootCauses || []).join(' ')}`.toLowerCase().includes('aldric')));

  const econOnly = selectFilteredChronicle(sim, { category: 'Economic' });
  assert.ok(econOnly.entries.every(e => e.category === 'Economic'));

  const confirmedOnly = selectFilteredChronicle(sim, { verificationStatus: 'Confirmed' });
  assert.ok(confirmedOnly.matchedCount >= 1);
  assert.ok(confirmedOnly.entries.every(e => e.verificationStatus === 'Confirmed'));

  const valOnly = selectFilteredChronicle(sim, { polityId: 'valedorn' });
  assert.ok(valOnly.matchedCount >= 1);
  assert.ok(valOnly.entries.every(e => e.polityIds.includes('valedorn')));

  const emptyHtml = renderWorldChronicleDrawerHTML(sim, { chronicleQuery: 'zzzz_no_such_chronicle_term_999' });
  assert.ok(emptyHtml.includes('No Verified Reports match the selected filters.'));

  const fullHtml = renderWorldChronicleDrawerHTML(sim, {});
  assert.ok(fullHtml.includes('id="chronicleSearchInput"'));
  assert.ok(fullHtml.includes('id="chronicleCategorySelect"'));
  assert.ok(fullHtml.includes('id="chronicleVerificationSelect"'));
  assert.ok(fullHtml.includes('data-action="open-dossier"') || fullHtml.includes('data-action="focus-polity"'));
});

test('44. Sprint 5 Parley Context/Error UI, Court Dashboard Render & 1,000+10 Story Cards + Save/Load Integrity', async () => {
  const { selectParleyContextCue } = await import('../game/selectors/world-intelligence.js');
  const { renderDialogueStageHTML, renderRoyalCourtDashboardHTML, renderAtlasOverlayControlsHTML, renderLocationDossierPanelHTML } = await import('../game/ui-hud.js');
  const { RoleplayEngine } = await import('../game/roleplay-engine.js');
  const { STORY_CARDS } = await import('../game/canon-data.js');
  const { storyCardBridge } = await import('../game/story-card-bridge.js');

  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  const rp = new RoleplayEngine(sim);
  const parley = rp.openParley('aliya_jamiyeva');

  const offlineCue = selectParleyContextCue(sim, 'aliya_jamiyeva', { modeBadge: 'OFFLINE_FALLBACK' });
  assert.equal(offlineCue.available, true);
  assert.equal(offlineCue.posture, 'Receptive / Loyal');
  assert.equal(offlineCue.providerStatus.isOffline, true);
  assert.equal(offlineCue.providerStatus.hasError, false);

  const parleyErrHtml = renderDialogueStageHTML(parley, 'sovereign_law', [parley.speech], null, {
    sim,
    modeBadge: 'LIVE_OPENROUTER',
    lastError: { code: 'HTTP_502', message: 'Upstream provider timed out.' }
  });
  assert.ok(parleyErrHtml.includes('parley-context-strip'));
  assert.ok(parleyErrHtml.includes('Standing: Receptive / Loyal'));
  assert.ok(parleyErrHtml.includes('Live AI Notice (HTTP_502)'));
  assert.ok(parleyErrHtml.includes('data-action="offline-turn-fallback"'));
  assert.ok(parleyErrHtml.includes('data-action="open-dossier"'));

  const courtBriefHtml = renderRoyalCourtDashboardHTML(sim, { courtTab: 'briefing' });
  const courtDispHtml = renderRoyalCourtDashboardHTML(sim, { courtTab: 'dispatches' });
  const courtRealmHtml = renderRoyalCourtDashboardHTML(sim, { courtTab: 'realm_intel' });
  assert.ok(courtBriefHtml.includes('Royal Court Intelligence Hub'));
  assert.ok(courtDispHtml.includes('Royal Dispatches'));
  assert.ok(courtRealmHtml.includes('Black Banner &amp; Garamov Domain'));
  assert.ok(courtRealmHtml.includes('Garam Imperial Army'));

  const overlayHtml = renderAtlasOverlayControlsHTML(sim);
  const locHtml = renderLocationDossierPanelHTML(sim, 'blackthorne_keep');
  assert.ok(overlayHtml.includes('data-action="toggle-atlas-overlay"'));
  assert.ok(locHtml.includes('Blackthorne Keep'));
  assert.ok(locHtml.includes('data-action="open-settlement-hub"'));

  sim.stepDay(4);
  const snap = sim.exportSnapshot();
  const sim2 = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  sim2.importSnapshot(snap);
  assert.equal(sim2.state.meta.totalDaysElapsed, sim.state.meta.totalDaysElapsed);
  assert.equal(sim2.state.livingRealm.schemaVersion, SAVE_SCHEMA_VERSION);

  assert.equal(STORY_CARDS.length, 10, 'All 10 runtime constitutional Story Cards must remain intact');
  const raw548 = JSON.parse(fs.readFileSync(new URL('../adventure-USN2mtkSgpdm-story-cards-548.json', import.meta.url), 'utf8'));
  const cardCount548 = Array.isArray(raw548) ? raw548.length : (Array.isArray(raw548.cards) ? raw548.cards.length : 0);
  assert.equal(cardCount548, 1015, 'All 1,015 Extended Story Cards must remain intact');
  storyCardBridge.ingestArray(Array.isArray(raw548) ? raw548 : raw548.cards);
  assert.equal(storyCardBridge.extendedCount, 1015);
});

test('45. Sprint 5B Actionable Intelligence: Dispatch Responses, Persistence, Specialist Drawer Bridges & Atlas Actions', async () => {
  const { selectRoyalDispatches } = await import('../game/selectors/world-intelligence.js');
  const { renderRoyalCourtDashboardHTML } = await import('../game/ui/court-dashboard.js');
  const { renderLocationDossierPanelHTML } = await import('../game/ui/atlas-overlays.js');
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');

  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  const initialDispatches = selectRoyalDispatches(sim);
  assert.equal(initialDispatches.available, true);
  assert.ok(initialDispatches.pendingCount >= 1);

  const target = initialDispatches.items[0];
  const startTreasury = sim.state.economy.treasurySM;
  const startMorale = sim.state.logistics.blackBanner.morale;
  const startFrostgateReadiness = sim.state.livingRealm.settlementStates.frostgate.garrisonReadiness;

  // 1. Dispatch Counter-Courier deducts 80 SM, logs Chronicle, and updates pendingCount
  sim.enqueueCommand({
    type: 'RESPOND_TO_DISPATCH',
    dispatchId: target.id,
    responseType: 'counter_courier',
    title: target.title,
    senderId: target.senderId || 'isolde_valemont'
  });
  assert.equal(sim.state.economy.treasurySM, startTreasury - 80);
  assert.equal(sim.state.dispatchResponses[target.id].action, 'counter_courier');

  // Idempotency: repeating the same action on the same dispatch must not double-charge
  sim.enqueueCommand({
    type: 'RESPOND_TO_DISPATCH',
    dispatchId: target.id,
    responseType: 'counter_courier',
    title: target.title
  });
  assert.equal(sim.state.economy.treasurySM, startTreasury - 80);

  // 2. Alert Black Banner deducts 120 SM and increases Black Banner readiness (+4, capped 100)
  const target2 = initialDispatches.items[1] || target;
  sim.enqueueCommand({
    type: 'RESPOND_TO_DISPATCH',
    dispatchId: target2.id,
    responseType: 'alert_black_banner',
    title: target2.title
  });
  assert.equal(sim.state.economy.treasurySM, startTreasury - 200);
  assert.equal(sim.state.logistics.blackBanner.morale, Math.min(100, startMorale + 2));
  assert.equal(sim.state.livingRealm.settlementStates.frostgate.garrisonReadiness, Math.min(100, startFrostgateReadiness + 4));

  // 3. Verify via Scouts promotes an unconfirmed dispatch to Confirmed
  const unconfirmed = initialDispatches.items.find(d => d.reliability !== 'Confirmed') || target;
  sim.enqueueCommand({
    type: 'RESPOND_TO_DISPATCH',
    dispatchId: unconfirmed.id,
    responseType: 'verify_intel',
    title: unconfirmed.title
  });
  const afterVerify = selectRoyalDispatches(sim);
  const verifiedItem = afterVerify.items.find(d => d.id === unconfirmed.id);
  assert.equal(verifiedItem.reliability, 'Confirmed');

  // 4. Save/Load round-trip preserves dispatchResponses cleanly
  const snap = sim.exportSnapshot();
  const sim2 = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  sim2.importSnapshot(snap);
  assert.deepEqual(sim2.state.dispatchResponses, sim.state.dispatchResponses);

  // 5. UI surfaces render real actionable buttons & specialist drawer bridges
  const dispHtml = renderRoyalCourtDashboardHTML(sim2, { courtTab: 'dispatches' });
  assert.ok(dispHtml.includes('data-action="respond-dispatch"'));
  assert.ok(dispHtml.includes('dispatch-acted-stamp'));
  assert.ok(dispHtml.includes('data-action="open-drawer" data-drawer="intrigue"'));

  const realmHtml = renderRoyalCourtDashboardHTML(sim2, { courtTab: 'realm_intel' });
  assert.ok(realmHtml.includes('data-action="import-grain"'));
  assert.ok(realmHtml.includes('data-action="open-drawer" data-drawer="diplomacy"'));
  assert.ok(realmHtml.includes('data-action="open-drawer" data-drawer="military"'));

  const distantLocHtml = renderLocationDossierPanelHTML(sim2, 'frostgate');
  assert.ok(distantLocHtml.includes('data-action="march-to-settlement"'));

  const dossierHtml = renderCharacterDossierModalHTML(sim2, 'isolde_valemont');
  assert.ok(dossierHtml.includes('data-action="open-writ-drafter"'));
  assert.ok(dossierHtml.includes('data-action="open-drawer" data-drawer="intrigue"'));
});

test('46. All 112 Location JPEGs + 7 Anchors (119/120 Illustrated) Integrated 1-to-1 Across Canon DB, Gazetteer, Selectors & UI', async () => {
  const { selectLocationDossier, selectLocationsBrowser } = await import('../game/selectors/world-intelligence.js');
  const { renderLocationDossierPanelHTML } = await import('../game/ui/atlas-overlays.js');

  // 1) All 112 .jpeg files on disk in assets/art/locations/ are mapped 1-to-1 with zero duplicates or missing files
  const diskJpegs = fs.readdirSync('assets/art/locations')
    .filter(f => /\.jpeg$/i.test(f))
    .map(f => `assets/art/locations/${f}`)
    .sort();
  assert.equal(diskJpegs.length, 112, 'Expected 112 unique .jpeg location plates on disk (50 + 62 new)');
  assert.equal(NEW_50_LOCATION_ARTWORKS.length, 50);
  assert.equal(LOCATION_50_IDS.length, 50);
  assert.equal(NEW_62_LOCATION_ARTWORKS.length, 62);
  assert.equal(LOCATION_62_IDS.length, 62);
  const all112Paths = Object.values(LOCATION_112_ART_ASSETS);
  assert.equal(all112Paths.length, 112);
  assert.equal(new Set(all112Paths).size, 112);
  assert.deepEqual([...all112Paths].sort(), diskJpegs);
  for (const rel of diskJpegs) {
    assert.ok(fs.existsSync(rel), `Missing location JPEG on disk: ${rel}`);
    assert.ok(fs.statSync(rel).size > 10_000, `Location JPEG unexpectedly small: ${rel}`);
  }

  // 2) CANON_SETTLEMENTS and GAZETTEER_LOCATIONS preserve 120-node counts, zero duplicates, and wire all 112 JPEG + 7 JPG plates (119/120)
  assert.equal(CANON_SETTLEMENTS.length, 120);
  assert.equal(GAZETTEER_LOCATIONS.length, 120);
  assert.equal(NEW_50_LOCATION_ART_CODEX.length, 50);
  assert.equal(NEW_62_LOCATION_ART_CODEX.length, 62);
  assert.equal(ALL_147_CANON_JPG_CODEX.length, 147);
  assert.equal(ALL_238_CANON_JPG_CODEX.length, 238);

  for (const [id, expectedArt] of Object.entries(LOCATION_112_ART_ASSETS)) {
    const settlement = CANON_SETTLEMENTS.find(s => s.id === id);
    const gaz = GAZETTEER_LOCATIONS.find(g => g.id === id);
    assert.ok(settlement, `Missing settlement ${id} in CANON_SETTLEMENTS`);
    assert.ok(gaz, `Missing location ${id} in GAZETTEER_LOCATIONS`);
    assert.equal(settlement.hasIllustratedPlate, true, `${id} must have hasIllustratedPlate: true`);
    assert.equal(gaz.hasIllustratedPlate, true, `${id} in gazetteer must have hasIllustratedPlate: true`);
    assert.equal(settlement.art, expectedArt, `${id} art mismatch in CANON_SETTLEMENTS`);
    assert.equal(gaz.art, expectedArt, `${id} art mismatch in GAZETTEER_LOCATIONS`);
  }

  // 3) Alias resolution & formatArtUrl Unicode/punctuation encoding without double-encoding
  assert.equal(resolveLocationId('vukovic_riverwatch'), 'vukovic_watch');
  assert.equal(resolveLocationId('the_island_of_exiles'), 'island_of_exiles');
  assert.equal(resolveLocationId('frostgate_citadel'), 'frostgate');
  assert.equal(resolveLocationId('sluicehaven'), 'crown_sluice');
  const encodedVukovic = formatArtUrl(LOCATION_50_ART_ASSETS.vukovic_watch);
  assert.ok(encodedVukovic.includes('Vukovi%C4%87'), 'Unicode ć in Vuković must be safely URL-encoded');
  assert.ok(encodedVukovic.includes('%E2%80%94'), 'Em-dash must be safely URL-encoded');
  assert.equal(formatArtUrl(encodedVukovic), encodedVukovic, 'formatArtUrl must not double-encode');

  // 4) Selectors & UI panels expose all 119 illustrated location plates (leaving only saints_rest on fallback), metadata & actions
  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  const browserIllustrated = selectLocationsBrowser(sim, { illustratedOnly: true });
  const browser120 = selectLocationsBrowser(sim, { illustratedOnly: false });
  assert.equal(browserIllustrated.available, true);
  assert.equal(browserIllustrated.matchedCount, 119);
  assert.equal(browser120.matchedCount, 120);

  const ordelLoc = selectLocationsBrowser(sim, { illustratedOnly: true, polityId: 'ordel', query: 'Sluicehaven' });
  assert.equal(ordelLoc.matchedCount, 1);
  assert.equal(ordelLoc.locations[0].id, 'crown_sluice');

  const dossierVuk = selectLocationDossier(sim, 'vukovic_riverwatch');
  assert.equal(dossierVuk.available, true);
  assert.equal(dossierVuk.id, 'vukovic_watch');
  assert.equal(dossierVuk.hasIllustratedPlate, true);
  assert.equal(dossierVuk.art, LOCATION_50_ART_ASSETS.vukovic_watch);

  const panelHtml = renderLocationDossierPanelHTML(sim, 'quillspire');
  assert.ok(panelHtml.includes('loc-dossier-plate'));
  assert.ok(panelHtml.includes('Illustrated Seat'));
  assert.ok(panelHtml.includes('Quillspire'));
  assert.ok(panelHtml.includes('Key Works:'));

  const browserHtml = renderLocationBrowserPanelHTML(sim, { illustratedOnly: true, query: 'Frostgate' }, 'frostgate');
  assert.ok(browserHtml.includes('Frostgate'));
  assert.ok(browserHtml.includes('loc-browser-thumb'));

  const ironveinNode = CANON_SETTLEMENTS.find(s => s.id === 'ironvein');
  const hubHtml = renderSettlementHubHTML(ironveinNode, 'lords_hall', sim);
  assert.ok(hubHtml.includes('Ironvein'));
  assert.ok(hubHtml.includes('Canon Region'));
  assert.ok(hubHtml.includes('Surveyed Works'));
  assert.ok(hubHtml.includes('Ironvein%20Redoubt'));

  const encHtml = renderDrawerContent('encyclopedia', sim, [], { encLocationPolity: 'garamov_domain', encLocationIllustratedOnly: true });
  assert.ok(encHtml.includes('Illustrated Continental Gazetteer'));
  assert.ok(encHtml.includes('Complete 240-Artwork Illustrated Canon Codex'));
  assert.ok(encHtml.includes('Frostgate'));
});

test('47. Territorial Canon Calibration, Dynasties & Institutions Registry, 138-NPC Cast Consistency & Inter-NPC Living World', async () => {
  const { selectCharacterDossier, selectContinentalHousesAndInstitutions } = await import('../game/selectors/world-intelligence.js');
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');
  const { renderRoyalCourtDashboardHTML } = await import('../game/ui/court-dashboard.js');

  // 1) Lumenhold canon area & population + Seven Great Empires preserved (never 8th empire)
  const lumen = POLITIES.find(p => p.id === 'lumenhold');
  assert.ok(lumen, 'Lumenhold polity present');
  assert.ok(lumen.areaKm2 >= 10000 && lumen.areaKm2 <= 20000, `Lumenhold canon area ${lumen.areaKm2} must lie within 10,000–20,000 km²`);
  assert.ok(lumen.population >= 250000 && lumen.population <= 450000, `Lumenhold canon population ${lumen.population} must lie within 250,000–450,000`);
  const greatEmpires = POLITIES.filter(p => String(p.kind || '').startsWith('Constituent Empire'));
  assert.equal(greatEmpires.length, 7, 'Exactly Seven Great Empires preserved');

  // 2) Cast expansion integrity: zero duplicate IDs, valid locationId & polityId, fixed mismatches
  assert.equal(CORE_CHARACTERS_72.length, 72);
  assert.equal(EXPANDED_POLITICAL_CAST_15.length, 15);
  assert.equal(CANON_CHARACTERS.length, 127);
  assert.equal(ALL_COGNITIVE_NPCS.length, 139);
  const allIds = new Set(ALL_COGNITIVE_NPCS.map(c => c.id));
  assert.equal(allIds.size, 139, 'Zero duplicate IDs across all 139 cognitive NPCs');
  const validSettlementIds = new Set(CANON_SETTLEMENTS.map(s => s.id));
  const validPolityIds = new Set(POLITIES.map(p => p.id));
  for (const npc of ALL_COGNITIVE_NPCS) {
    assert.ok(validSettlementIds.has(npc.locationId), `Invalid locationId ${npc.locationId} on ${npc.id}`);
    assert.ok(validPolityIds.has(npc.polityId), `Invalid polityId ${npc.polityId} on ${npc.id}`);
  }
  const veyra = CANON_CHARACTERS.find(c => c.id === 'veyra_sorn');
  assert.equal(veyra.polityId, 'valedorn', 'Veyra Sorn polity mismatch resolved to valedorn');
  const rodericCanon = CANON_CHARACTERS.find(c => c.id === 'roderic_vael');
  const rodericAgent = AUTONOMOUS_AGENT_PROFILES.find(a => a.id === 'roderic_vael');
  assert.equal(rodericCanon.locationId, 'valedorn_city');
  assert.equal(rodericAgent.locationId, 'valedorn_city', 'Roderic Vael location mismatch resolved to valedorn_city');

  // All 15 expanded characters now resolve Tier-1 portraits (.jpg / .jpeg) cleanly via formatArtUrl
  for (const c of EXPANDED_POLITICAL_CAST_15) {
    const tier = getPortraitTier(c);
    assert.equal(tier, 1, `Expanded cast member ${c.id} must resolve as Tier-1 portrait`);
    assert.ok(c.art && fs.existsSync(c.art), `Expanded cast portrait missing on disk for ${c.id}: ${c.art}`);
    const markup = getCharacterPortraitMarkup(c, 'portrait-thumb');
    assert.ok(markup.includes('<img') && markup.includes('data-portrait-tier="1"'), `Tier-1 img markup renders cleanly for ${c.id}`);
  }

  // 3) Dynasties, Houses, Clans, Guilds & Institutions registry covers all 13 polities & lineage status discipline
  assert.ok(DYNASTIES_AND_HOUSES.length >= 25, 'Structured noble houses/dynasties/clans/guilds registry populated');
  assert.equal(Object.keys(POLITY_INSTITUTIONS).length, 13, 'Institutional governance profiles cover all 13 polities');
  for (const p of POLITIES) {
    assert.ok(getPolityHouses(p.id).length >= 1, `Polity ${p.id} has at least 1 house/clan/institution entry`);
    const inst = getPolityInstitutions(p.id);
    assert.ok(inst && inst.governanceModel && inst.militaryCommand, `Polity ${p.id} has complete institutional model`);
  }
  const lumenInst = getPolityInstitutions('lumenhold');
  assert.ok(
    lumenInst.religiousHierarchy.includes('Three Wings') &&
    lumenInst.religiousHierarchy.includes('Constitutional Center') &&
    lumenInst.religiousHierarchy.includes('Strict Orthodox') &&
    lumenInst.religiousHierarchy.includes('Almoners'),
    'Lumenhold explicitly documents 3-wing Church of First Light'
  );

  // Verify every kin/patron reference in CHARACTER_LINEAGE_MAP points to a valid character or house & status labels are disciplined
  const validHouseIds = new Set(DYNASTIES_AND_HOUSES.map(h => h.id));
  // Roderan and Elira are deceased, established parents in Garamov family canon,
  // not autonomous Day-1 NPCs; lineage may reference these historical family identities.
  const historicalLineageIds = new Set(['roderan_garamov', 'elira_garamov', 'vane_garamov', 'tovin_halvar', 'eydis_halvar']);
  const validLineageIds = new Set([...allIds, ...historicalLineageIds, ...SUPPLEMENTAL_COGNITIVE_NPCS.map(npc => npc.id)]);
  const allowedStatuses = new Set(['confirmed_canon', 'expanded_canon', 'inferred_surname', 'unresolved', 'new_character']);
  for (const [charId, lin] of Object.entries(CHARACTER_LINEAGE_MAP)) {
    assert.ok(validLineageIds.has(charId), `Lineage map key ${charId} must match a registered or supplemental character`);
    assert.ok(allowedStatuses.has(lin.lineageStatus), `Invalid lineageStatus ${lin.lineageStatus} on ${charId}`);
    if (lin.houseId) assert.ok(validHouseIds.has(lin.houseId), `Invalid houseId ${lin.houseId} on ${charId}`);
    for (const relId of [...(lin.parents || []), ...(lin.spouses || []), ...(lin.siblings || []), ...(lin.children || []), ...(lin.cousins || [])]) {
      assert.ok(validLineageIds.has(relId), `Lineage relation ${relId} on ${charId} must be a registered or explicitly historical family identity`);
    }
    if (lin.patronageId) assert.ok(validLineageIds.has(lin.patronageId), `Patronage ID ${lin.patronageId} on ${charId} must be valid`);
  }
  // Confirm canon vs unresolved/inferred distinction
  assert.equal(getCharacterPoliticalProfile('eldar_garamov').lineageStatus, 'confirmed_canon');
  assert.equal(getCharacterPoliticalProfile('mina_pell').lineageStatus, 'inferred_surname');
  assert.equal(getCharacterPoliticalProfile('renna_vale').lineageStatus, 'unresolved');
  assert.equal(getCharacterPoliticalProfile('corin_avarenne').lineageStatus, 'expanded_canon');
  assert.ok(getCharacterKinLinks('mira_solen').length >= 1);
  assert.ok(getHouseById('house_garamov')?.name.includes('Garamov'));

  // 4) Regional Leaders archival integration preserves Story Card counts (10 Core + 1,015 Extended = 1,025)
  const raw548 = JSON.parse(fs.readFileSync('adventure-USN2mtkSgpdm-story-cards-548.json', 'utf8'));
  storyCardBridge.ingestArray(Array.isArray(raw548) ? raw548 : raw548.cards);
  assert.equal(storyCardBridge.coreCount, 10, '10 Core Story Cards untouched');
  assert.equal(storyCardBridge.extendedCount, 1015, 'All 1,015 extended Story Cards remain indexed');
  assert.equal(storyCardBridge.totalCount, 1025, '10 core cards plus 1,015 extended cards remain indexed');
  assert.ok(POLITICAL_ARCHIVE_CARDS.length >= 18);
  const borenCards = storyCardBridge.getCardsForEntity('Boren Kael');
  assert.ok(borenCards.some(c => c.source === 'political_register'), 'Regional Leader Boren Kael surfaces archival political card');

  // 5) Living-World Autonomous Cast (64 agents) & Inter-NPC Directed Graph (>60% non-Eldar edges)
  assert.equal(AUTONOMOUS_AGENT_PROFILES.length, 64, 'The four established Garamov additions and 18 Blackthorne main-cast characters are autonomous agents; Evelyne remains story-card-only');
  for (const keyRuler of ['ysra_hald', 'maelin_thornhart', 'othmar_veyrmark', 'aurelian_ix', 'cedric_ashbourne', 'valric_thornwall', 'mira_solen', 'hakon_strom']) {
    assert.ok(AUTONOMOUS_AGENT_PROFILES.some(a => a.id === keyRuler), `${keyRuler} promoted to active autonomous agent`);
  }
  assert.ok(INITIAL_DIRECTED_EDGES.length >= 68, `Expected >=68 starting directed edges, got ${INITIAL_DIRECTED_EDGES.length}`);
  const nonEldarEdges = INITIAL_DIRECTED_EDGES.filter(e => e.fromId !== 'eldar_garamov' && e.toId !== 'eldar_garamov');
  const interNpcRatio = nonEldarEdges.length / INITIAL_DIRECTED_EDGES.length;
  assert.ok(interNpcRatio >= 0.60, `Expected >=60% inter-NPC edges, got ${(interNpcRatio * 100).toFixed(1)}%`);

  // 6) Deterministic 25-day simulation proves inter-NPC autonomous actions & Save/Load lossless round-trip
  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  const initialEdgeCount = Object.keys(sim.state.livingRealm.directedRelationships).length;
  assert.ok(initialEdgeCount >= 68);
  sim.stepDay(25);
  const inv = validateSimulationInvariants(sim.state);
  assert.equal(inv.ok, true, `Invariants must hold after 25-day 64-agent run: ${inv.errors?.join('; ')}`);

  const agentsList = Object.values(sim.state.livingRealm.npcAgents || {});
  assert.equal(agentsList.length, 64, 'All 64 autonomous agents instantiated in live state');
  const interNpcEvents = (sim.state.livingRealm.causalEvents || []).filter(
    c => c.type === 'INTER_NPC_RIVALRY_SHIFT' || c.type === 'INTER_NPC_COALITION_MOVE'
  );
  assert.ok(interNpcEvents.length >= 1, 'Non-Eldar autonomous actors execute inter-NPC rivalry/coalition actions leaving causal Chronicle records');
  const activeInterNpcAgents = agentsList.filter(
    a => typeof a.lastAction === 'string' && (a.lastAction.startsWith('PRESSURE_RIVAL_COURT:') || a.lastAction.startsWith('BROKER_COALITION:'))
  );
  assert.ok(activeInterNpcAgents.length >= 1, 'At least one autonomous agent recorded an inter-NPC action on lastAction');

  // Round-trip save/load preserves 36-agent state, causal events & directed relationships identically
  const savedJson = sim.exportSnapshot();
  const simRestored = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  simRestored.importSnapshot(savedJson);
  assert.deepEqual(
    simRestored.state.livingRealm.directedRelationships,
    sim.state.livingRealm.directedRelationships,
    'Directed relationship graph survives JSON save/load identically'
  );
  assert.deepEqual(
    simRestored.state.livingRealm.npcAgents,
    sim.state.livingRealm.npcAgents,
    'All 46 autonomous agent states survive JSON save/load identically'
  );
  assert.deepEqual(
    simRestored.state.livingRealm.causalEvents,
    sim.state.livingRealm.causalEvents,
    'Causal Chronicle events survive JSON save/load identically'
  );

  // 7) UI Integration: Character Dossier, Royal Court realm_intel, Dynasty drawer
  const dossierData = selectCharacterDossier(simRestored, 'aurelian_ix');
  assert.equal(dossierData.available, true);
  assert.ok(dossierData.politicalStanding?.house?.name.includes('First Light'));
  const dossierHtml = renderCharacterDossierModalHTML(simRestored, 'aurelian_ix');
  assert.ok(dossierHtml.includes('data-testid="dossier-house-lineage"'));
  assert.ok(dossierHtml.includes('First Light'));
  assert.ok(dossierHtml.includes('House, Lineage &amp; Institutional Standing'));

  const miraDossier = selectCharacterDossier(simRestored, 'mira_solen');
  assert.ok(miraDossier.politicalStanding?.kinLinks.length >= 1);
  const miraDossierHtml = renderCharacterDossierModalHTML(simRestored, 'mira_solen');
  assert.ok(miraDossierHtml.includes('data-testid="dossier-house-lineage"'));
  assert.ok(miraDossierHtml.includes('Avarran Pass Council'));
  assert.ok(miraDossierHtml.includes('data-action="open-dossier"'));

  const housesData = selectContinentalHousesAndInstitutions(simRestored, 'all');
  assert.equal(housesData.realms.length, 13);
  assert.ok(housesData.totalHouses >= 25);

  const courtHtml = renderRoyalCourtDashboardHTML(simRestored, { courtTab: 'realm_intel' });
  assert.ok(courtHtml.includes('data-testid="court-houses-institutions"'));
  assert.ok(courtHtml.includes('Continental Houses, Clans, Guilds &amp; Institutions'));

  const dynastyHtml = renderDrawerContent('dynasty', simRestored, [], {});
  assert.ok(dynastyHtml.includes('data-testid="dynasty-continental-houses"'));
  assert.ok(dynastyHtml.includes('House Garamov'));
});

test('Soundtrack ownership prevents stale media promises and events from overlapping tracks', async () => {
  const previousWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const previousAudioDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'Audio');

  class FakeAudio {
    static instances = [];
    constructor(src) {
      this.src = src;
      this.volume = 1;
      this.muted = false;
      this.loop = false;
      this.preload = '';
      this.paused = true;
      this.currentTime = 0;
      this.listeners = new Map();
      FakeAudio.instances.push(this);
    }
    addEventListener(type, listener, options = {}) {
      const entries = this.listeners.get(type) || [];
      entries.push({ listener, once: Boolean(options.once) });
      this.listeners.set(type, entries);
    }
    emit(type) {
      const entries = this.listeners.get(type) || [];
      this.listeners.set(type, entries.filter(entry => !entry.once));
      for (const entry of entries) entry.listener();
    }
    play() {
      this.paused = false;
      return new Promise((resolve, reject) => {
        this.resolvePlay = resolve;
        this.rejectPlay = reject;
      });
    }
    pause() {
      this.paused = true;
    }
  }

  try {
    Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: {} });
    Object.defineProperty(globalThis, 'Audio', { configurable: true, writable: true, value: FakeAudio });

    const engine = new MultiChannelAudioEngine();
    engine.setMusicTrack('for_the_king');
    const obsoleteAudio = FakeAudio.instances[0];
    engine.setMusicTrack('the_sealed_kingdom');
    const currentAudio = FakeAudio.instances[1];

    assert.equal(FakeAudio.instances.length, 2, 'Switching tracks should create exactly one replacement player');
    assert.equal(obsoleteAudio.paused, true, 'The previous soundtrack must be paused immediately');
    assert.equal(engine.activeMusicEl, currentAudio, 'Only the latest track may own the active music reference');

    obsoleteAudio.rejectPlay(new Error('Playback request was superseded'));
    await Promise.resolve();
    obsoleteAudio.emit('ended');

    assert.equal(engine.activeMusicEl, currentAudio, 'A stale rejected play() promise or ended event must not clear the current track');
    assert.equal(currentAudio.paused, false, 'The current soundtrack must remain playing');
    assert.equal(FakeAudio.instances.length, 2, 'A stale ended event must not start a third soundtrack');

    engine.stopMusic();
    assert.equal(currentAudio.paused, true, 'stopMusic() must stop the active soundtrack');
    assert.equal(engine.activeMusicEl, null, 'stopMusic() must clear soundtrack ownership');
  } finally {
    if (previousWindowDescriptor) Object.defineProperty(globalThis, 'window', previousWindowDescriptor);
    else delete globalThis.window;
    if (previousAudioDescriptor) Object.defineProperty(globalThis, 'Audio', previousAudioDescriptor);
    else delete globalThis.Audio;
  }
});

test('49. All 91 New Artworks (28 Char/Animal + 62 Location + 1 Faction), Companion UI & 3:4 / 16:9 CSS Aspect Ratios', async () => {
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');

  // 1) All 28 newly added character/animal assets exist on disk and wire all 138/138 cognitive NPCs to Tier 1
  const char28Paths = Object.values(CHARACTER_28_ART_ASSETS);
  assert.equal(char28Paths.length, 28);
  assert.equal(new Set(char28Paths).size, 28);
  for (const rel of char28Paths) {
    assert.ok(fs.existsSync(rel), `Missing new character/animal image on disk: ${rel}`);
    assert.ok(fs.statSync(rel).size > 10_000, `Character/animal image unexpectedly small: ${rel}`);
  }

  for (const npc of ALL_COGNITIVE_NPCS) {
    assert.equal(getPortraitTier(npc), 1, `Cognitive NPC ${npc.id} must resolve as Tier-1 portrait`);
    assert.ok(npc.art && fs.existsSync(npc.art), `Cognitive NPC ${npc.id} portrait file missing: ${npc.art}`);
  }
  for (const jpegCharId of ['cassander_ordel', 'helena_veyrmark', 'zahra_khalid']) {
    const c = CANON_CHARACTERS.find(x => x.id === jpegCharId);
    assert.ok(c && /\.jpeg$/i.test(c.art), `${jpegCharId} uses .jpeg file`);
    assert.equal(getPortraitTier(c), 1, `.jpeg character ${jpegCharId} must resolve Tier 1`);
  }

  // 2) Companion animals Mortuus & Vargan render in Eldar Garamov's dossier and in Codex
  assert.equal(COMPANION_ANIMALS.length, 2);
  const sim = new GameSimulation({ startCharacterId: 'eldar_garamov', toneMode: 'canon_grounded' });
  const eldarDossierHtml = renderCharacterDossierModalHTML(sim, 'eldar_garamov');
  assert.ok(eldarDossierHtml.includes('data-testid="dossier-companions"'));
  assert.ok(eldarDossierHtml.includes('Mortuus'));
  assert.ok(eldarDossierHtml.includes('Vargan'));
  assert.ok(eldarDossierHtml.includes('Mortuus.jpg'));
  assert.ok(eldarDossierHtml.includes('Vargan.jpg'));

  // 3) Aurevannis modern Ashen Empire faction seat wired across POLITIES, CANON_SETTLEMENTS, and Codex
  assert.ok(fs.existsSync(FACTION_NEW_ART_ASSETS.aurevannisModern));
  const ashenPolity = POLITIES.find(p => p.id === 'ashen');
  const aurevannisNode = CANON_SETTLEMENTS.find(s => s.id === 'aurevannis');
  assert.equal(ashenPolity.art, FACTION_NEW_ART_ASSETS.aurevannisModern);
  assert.equal(aurevannisNode.art, FACTION_NEW_ART_ASSETS.aurevannisModern);
  assert.equal(aurevannisNode.hasIllustratedPlate, true);
  assert.equal(NEW_28_CHARACTER_ART_CODEX.length, 28);
  assert.equal(NEW_1_FACTION_ART_CODEX.length, 1);
  assert.equal(NEW_62_LOCATION_ART_CODEX.length, 62);
  assert.equal(ALL_238_CANON_JPG_CODEX.length, 238);

  // 4) Encyclopedia Codex differentiates 3:4 portrait cards vs 16:9 location cards
  const encHtml = renderDrawerContent('encyclopedia', sim, [], {});
  assert.ok(encHtml.includes('codex-art-card is-portrait'));
  assert.ok(encHtml.includes('codex-art-card is-location'));
  assert.ok(encHtml.includes('119 Illustrated'));

  // 5) CSS rules enforce 3:4 portraits & 16:9 location/banner frames without stale 4:5 portrait rules
  const gameCss = fs.readFileSync('game/game.css', 'utf8');
  const chronicleCss = fs.readFileSync('chronicle-tools.css', 'utf8');
  assert.ok(!gameCss.includes('aspect-ratio: 4 / 5'), 'game/game.css must not use stale 4/5 portrait ratio');
  assert.ok(!chronicleCss.includes('aspect-ratio:4/5') && !chronicleCss.includes('aspect-ratio: 4 / 5'), 'chronicle-tools.css must not use stale 4/5 portrait ratio');
  assert.ok(gameCss.includes('aspect-ratio: 3 / 4'), 'game/game.css enforces 3:4 portrait aspect ratio');
  assert.ok(gameCss.includes('aspect-ratio: 16 / 9'), 'game/game.css enforces 16:9 location/banner aspect ratio');
  assert.ok(chronicleCss.includes('aspect-ratio:3/4'), 'chronicle-tools.css enforces 3:4 portrait aspect ratio');
});

test('50. Priority 1 Atomic World-State Transitions, Cooldown Guards & Honest Causal Root Attribution', async () => {
  const { isEventOnCooldown, appendCausalEvent, runLivingRealmDailyPasses } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 901234 });
  const s = sim.state;
  const lr = s.livingRealm;

  // 1) Cooldown guard prevents partial state mutation when an event key is on cooldown
  const evFirst = appendCausalEvent(s, sim.graph, {
    type: 'RELIEF_CONVOY_DISPATCHED',
    title: 'Relief Convoy Dispatched',
    summary: 'Initial relief convoy dispatched.',
    primaryEntityId: 'blackthorne_keep',
    involvedPolityIds: ['garamov_domain'],
    involvedCharacterIds: ['aliya_jamiyeva'],
    involvedLocationIds: ['blackthorne_keep'],
    cooldownKey: 'npc_act:aliya_jamiyeva:SEND_RELIEF_CONVOY:blackthorne_keep',
    cooldownDays: 6
  });
  assert.ok(evFirst && evFirst.id);
  assert.equal(isEventOnCooldown(s, 'npc_act:aliya_jamiyeva:SEND_RELIEF_CONVOY:blackthorne_keep'), true);

  // Blocked appendCausalEvent returns null and adds zero duplicate causal events
  const beforeCount = lr.causalEvents.length;
  const evBlocked = appendCausalEvent(s, sim.graph, {
    type: 'RELIEF_CONVOY_DISPATCHED',
    title: 'Blocked Relief Convoy',
    summary: 'Blocked duplicate relief convoy.',
    primaryEntityId: 'blackthorne_keep',
    involvedPolityIds: ['garamov_domain'],
    involvedCharacterIds: ['aliya_jamiyeva'],
    involvedLocationIds: ['blackthorne_keep'],
    cooldownKey: 'npc_act:aliya_jamiyeva:SEND_RELIEF_CONVOY:blackthorne_keep',
    cooldownDays: 6
  });
  assert.equal(evBlocked, null);
  assert.equal(lr.causalEvents.length, beforeCount);

  // 2) Pre-seed cooldowns for causal consequence passes and verify zero partial state mutation occurs while on cooldown
  const day = (s.meta.totalDaysElapsed || 0) + 1;
  const bf = lr.settlementStates.blackfen;
  bf.scarcityLevel = 80;
  bf.unrest = 72;
  lr.eventCooldowns['consequence:bread_riot:blackfen'] = day + 10;
  lr.eventCooldowns['consequence:garrison_mutiny:blackfen'] = day + 10;
  const loyaltyBefore = lr.polityPolitics.valedorn.vassalLoyaltyAvg;
  runLivingRealmDailyPasses(s, sim.graph, sim.rng, (cat, txt) => sim.logChronicle(cat, txt));
  assert.equal(
    lr.causalEvents.some(e => e.type === 'BREAD_RIOT' && (e.involvedLocationIds || []).includes('blackfen')),
    false,
    'On-cooldown bread riot must not emit or partially mutate state'
  );
  assert.ok(lr.polityPolitics.valedorn.vassalLoyaltyAvg >= loyaltyBefore - 1, 'Polity vassal loyalty must not suffer bread-riot penalty while on cooldown');

  // 3) Causal events without a matching upstream trigger have causeEventId === null rather than a fabricated ev_canon_dawn_watch link
  const orphanEvents = lr.causalEvents.filter(e => e.id !== 'ev_canon_dawn_watch' && e.causeEventId === 'ev_canon_dawn_watch');
  assert.equal(orphanEvents.length, 0, 'Non-opening events must never fall back blindly to ev_canon_dawn_watch');
});

test('51. Priorities 2 & 3 Diplomatic Pact Lifecycle & Elector Endorsement Protection', async () => {
  const { VALID_PACT_STATUSES } = await import('../game/living-realm.js');

  assert.deepEqual(VALID_PACT_STATUSES, [
    'proposed',
    'pending_response',
    'accepted',
    'active',
    'rejected',
    'expired',
    'breached',
    'cancelled'
  ]);

  const sim = new GameSimulation({ seed: 774411 });
  const s = sim.state;
  const lr = s.livingRealm;

  // 1) Inject a pending_response pact proposal from Skeld to Garamov Domain
  lr.diplomaticPacts.push({
    id: 'pact_skeld_garamov_day_2',
    type: 'trade_accord',
    label: 'Northern Timber-Salt Accord (Skeld Maritime Confederacy / Garamov Domain)',
    parties: ['skeld', 'garamov_domain'],
    proposedBy: 'ysra_hald',
    proposedDay: 2,
    responseDeadlineDay: 8,
    expiresDay: 62,
    terms: 'Mutual tariff relief and convoy safe-conduct along shared trade corridors (+4% corridor efficiency while active).',
    status: 'pending_response'
  });

  // Verify Court Dashboard renders Ratify / Decline buttons for pending_response pact involving player
  const courtHtmlBefore = renderDrawerContent('court', sim, [], { courtTab: 'realm_intel' });
  assert.ok(courtHtmlBefore.includes('data-action="respond-pact"'));
  assert.ok(courtHtmlBefore.includes('data-pact-id="pact_skeld_garamov_day_2"'));

  // 2) Ratify the pact via EngineCore RESPOND_TO_PACT command -> status becomes 'active'
  sim.enqueueCommand({ type: 'RESPOND_TO_PACT', pactId: 'pact_skeld_garamov_day_2', decision: 'accept' });
  sim.flushCommandQueue();
  const ratifiedPact = lr.diplomaticPacts.find(p => p.id === 'pact_skeld_garamov_day_2');
  assert.equal(ratifiedPact.status, 'active');
  assert.ok(lr.causalEvents.some(e => e.type === 'DIPLOMATIC_PACT_ACCEPTED'));

  // 3) Breach the active pact via EngineCore BREACH_PACT command -> status becomes 'breached' with honour/legality/trust penalties
  const honourBefore = s.morality.honour;
  const legalityBefore = s.morality.legality;
  sim.enqueueCommand({ type: 'BREACH_PACT', pactId: 'pact_skeld_garamov_day_2', polityId: 'garamov_domain' });
  sim.flushCommandQueue();
  assert.equal(ratifiedPact.status, 'breached');
  assert.ok(s.morality.honour < honourBefore, 'Breaching an active pact must reduce Honour');
  assert.ok(s.morality.legality < legalityBefore, 'Breaching an active pact must reduce Legality');
  assert.ok(lr.causalEvents.some(e => e.type === 'DIPLOMATIC_PACT_BREACHED'));

  // 4) Unanswered proposal expires automatically after responseDeadlineDay
  lr.diplomaticPacts.push({
    id: 'pact_ordel_garamov_unanswered',
    type: 'trade_accord',
    label: 'Unanswered Ordel River Proposal',
    parties: ['ordel', 'garamov_domain'],
    proposedBy: 'matthias_ordel',
    proposedDay: 1,
    responseDeadlineDay: 1,
    expiresDay: 45,
    terms: 'River grain toll reduction.',
    status: 'pending_response'
  });
  sim.stepDay(2);
  const expiredProposal = lr.diplomaticPacts.find(p => p.id === 'pact_ordel_garamov_unanswered');
  assert.equal(expiredProposal.status, 'expired');

  // 5) Elector endorsement protection: casual parley, free-chat, and single evidence card clicks never auto-flip leaning to eldar_garamov
  const rp = new RoleplayEngine(sim);
  const targetElector = s.politics.electors.find(e => e.leaning !== 'eldar_garamov' && e.characterId);
  assert.ok(targetElector, 'Found non-pledged Elector with characterId');
  const charId = targetElector.characterId;
  for (let i = 0; i < 6; i++) {
    rp.resolveStanceChoice(charId, 'opening_counsel', 'compact_law');
    rp.presentEvidenceCard(charId, 1);
  }
  assert.ok(targetElector.eldarSupport <= 68, `Casual parley/evidence must cap unpledged Elector sympathy at 68 (got ${targetElector.eldarSupport})`);
  assert.notEqual(targetElector.leaning, 'eldar_garamov', 'Casual parley/evidence must never flip Elector leaning to eldar_garamov');

  // Formal COURT_ELECTOR embassy with sufficient support & legitimacy does flip leaning
  s.economy.treasurySM = 25000;
  targetElector.eldarSupport = 64;
  sim.enqueueCommand({ type: 'COURT_ELECTOR', electorId: targetElector.id });
  sim.flushCommandQueue();
  assert.ok(targetElector.eldarSupport >= 70);
  assert.equal(targetElector.leaning, 'eldar_garamov');
});

test('52. Priority 4 Complete AI Action Validator & Multi-Tier NPC Memory Ranking / Clean Reset', async () => {
  const { ALLOWED_AI_COMMANDS, validateAndExecuteAIActions } = await import('../game/ai-action-validator.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');

  assert.deepEqual(ALLOWED_AI_COMMANDS, [
    'ISSUE_DIPLOMATIC_PERMIT',
    'REVOKE_DIPLOMATIC_PERMIT',
    'MUSTER_BANNER',
    'ORDER_GRAIN_IMPORT',
    'COURT_ELECTOR',
    'SET_ORDINANCE',
    'RESPOND_TO_PACT',
    'DISPATCH_TRADE_CONVOY',
    'COMMISSION_CHANCERY_INQUIRY',
    'GOVERN_SETTLEMENT_ACTION'
  ]);

  const sim = new GameSimulation({ seed: 662288 });
  sim.state.economy.treasurySM = 30000;
  sim.state.livingRealm.diplomaticPacts.push({
    id: 'pact_test_ai_ratify',
    type: 'trade_accord',
    label: 'Test AI Ratification Accord',
    parties: ['ordel', 'garamov_domain'],
    status: 'pending_response'
  });

  const pendingBefore = sim.state.economy.pendingGrainImportsT || 0;
  const res = validateAndExecuteAIActions(sim, [
    { command: 'ISSUE_DIPLOMATIC_PERMIT', params: { party: 'ordel', crossing: 'frostgate' } },
    { command: 'ORDER_GRAIN_IMPORT', params: { tonnes: 150 } },
    { command: 'SET_ORDINANCE', params: { taxRatePct: 12 } },
    { command: 'RESPOND_TO_PACT', params: { pactId: 'pact_test_ai_ratify', decision: 'accept' } },
    { command: 'REVOKE_DIPLOMATIC_PERMIT', params: { party: 'ordel' } }
  ]);
  assert.equal(res.accepted.length, 5);
  assert.equal(res.rejected.length, 0);
  assert.equal(sim.state.economy.pendingGrainImportsT, pendingBefore + 150, 'ORDER_GRAIN_IMPORT must enqueue IMPORT_GRAIN and increment pendingGrainImportsT');
  assert.equal(sim.state.economy.taxRatePct, 12);
  assert.equal(sim.state.politics.domainPermits.includes('ordel'), false, 'REVOKE_DIPLOMATIC_PERMIT must remove the permit via EngineCore');
  assert.equal(sim.state.livingRealm.diplomaticPacts.find(p => p.id === 'pact_test_ai_ratify').status, 'active');

  // Multi-Tier NPC Memory Ranking & Epistemic Filtering via CognitiveNPCBrain
  sim.state.meta.totalDaysElapsed = 1; // Day 2
  const brain = new CognitiveNPCBrain(sim.state);
  brain.recordExchange('rovan_iii', {
    playerText: 'I pledge 200 tonnes of iron ore by winter watch.',
    npcReply: 'Rimegard will remember that winter iron oath, Eldar.',
    day: 2,
    episodicWrites: [
      {
        kind: 'PROMISE',
        summary: 'Eldar promised 200 tonnes of iron ore by winter watch.',
        salience: 0.92,
        tags: ['promise', 'oath', 'trade']
      }
    ]
  });
  const ranked = brain.getRelevantMemories('rovan_iii', 'winter iron promise oath', 6);
  assert.ok(ranked.length >= 1, 'getRelevantMemories must return scored episodic/semantic/archive memories');
  assert.ok(ranked.some(m => m.includes('promised 200 tonnes of iron ore')), 'Highest-salience promise memory must be retrieved');

  // Clean Reset via clearCharacterMemory
  brain.adjustRelations('rovan_iii', { trust: 10, standing: 6 }, 'Iron Oath');
  brain.clearCharacterMemory('rovan_iii');
  const recAfter = sim.state.npcMemories.rovan_iii;
  assert.equal(recAfter.episodic.length, 0);
  assert.equal(recAfter.semanticMemories.length, 0);
  assert.equal(recAfter.archiveLog.length, 0);
  const edgeAfter = sim.state.livingRealm.directedRelationships['rovan_iii->eldar_garamov'];
  assert.equal(edgeAfter.activeModifiers.length, 0, 'clearCharacterMemory must clear directedRelationship activeModifiers');
});

test('53. Priorities 5 & 6 Economic Corridor Coupling, Single Reservist Labor Deduction & Post-Battle Operational Fatigue', async () => {
  const { tickEconomyDaily, tickEconomyMonthly } = await import('../game/economy.js');
  const { applyTacticalAftermath } = await import('../game/logistics.js');

  // 1) Disrupted tradeFlowMultiplier reduces daily grain delivery
  const simOpen = new GameSimulation({ seed: 112233 });
  const simDisrupted = new GameSimulation({ seed: 112233 });
  simOpen.state.economy.pendingGrainImportsT = 300;
  simDisrupted.state.economy.pendingGrainImportsT = 300;
  simOpen.state.economy.tradeFlowMultiplier = 1.0;
  simDisrupted.state.economy.tradeFlowMultiplier = 0.35;

  tickEconomyDaily(simOpen.state.economy, simOpen.state.logistics, false, simOpen.rng);
  tickEconomyDaily(simDisrupted.state.economy, simDisrupted.state.logistics, false, simDisrupted.rng);
  const deliveredOpen = 300 - simOpen.state.economy.pendingGrainImportsT;
  const deliveredDisrupted = 300 - simDisrupted.state.economy.pendingGrainImportsT;
  assert.ok(deliveredDisrupted < deliveredOpen, `Disrupted tradeFlowMultiplier must reduce daily grain cart delivery (${deliveredDisrupted} < ${deliveredOpen})`);

  // 2) Weekly + monthly ticks do not double-deduct reservist labor loss
  const simRes = new GameSimulation({ seed: 445566 });
  simRes.state.logistics.domainForces.reservistsCalled = 900;
  recalculateBudgetProjection(simRes.state.economy, simRes.state.logistics);
  const beforeSM = simRes.state.economy.treasurySM;
  for (let w = 0; w < 4; w++) {
    tickEconomyWeekly(simRes.state.economy, simRes.state.logistics);
  }
  tickEconomyMonthly(simRes.state.economy, simRes.state.logistics);
  const expectedSingleDeductNet = Math.round((simRes.state.economy.annualReceiptsSM - simRes.state.economy.annualSpendingSM) / 12);
  assert.equal(
    simRes.state.economy.treasurySM,
    beforeSM + expectedSingleDeductNet,
    '4 weekly ticks + 1 monthly tick must deduct reservist labor loss exactly once across the month'
  );

  // 3) Post-battle operational fatigue and equipment wear persist after battle victory and recover when encamped/at depot
  const log = simRes.state.logistics;
  const durBefore = log.equipment.durability[log.equipment.activeOutfit];
  const sync = applyTacticalAftermath(log, { outcome: 'victory', playerLosses: 18, woundedRecoverable: 12 });
  assert.ok(sync.operationalFatigue >= 12, 'Battle victory must still add operationalFatigue');
  assert.ok(log.blackBanner.fatigue >= 14, 'Battle victory must add campaign fatigue');
  assert.ok(log.equipment.durability[log.equipment.activeOutfit] < durBefore, 'Battle must apply combat equipment durability wear');

  const opFatigueBeforeRest = log.blackBanner.operationalFatigue;
  tickLogisticsDaily(log, simRes.state.economy, false, false, {});
  assert.ok(log.blackBanner.operationalFatigue < opFatigueBeforeRest, 'operationalFatigue must recover when stationed at a friendly depot');
});

test('54. Priorities 7 & 8 Tactical Determinism & Strict Battle Aftermath Idempotency', () => {
  const tacticalSrc = fs.readFileSync('game/tactical-battle.js', 'utf8');
  assert.equal(tacticalSrc.includes('Math.random('), false, 'game/tactical-battle.js must contain zero Math.random() calls');

  const sim = new GameSimulation({ seed: 334455 });
  const battle = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', locationId: 'frostgate' });
  battle.finishBattle('victory');
  assert.ok(battle.aftermath && battle.aftermath.battleId, 'finishBattle must attach a deterministic battleId');

  const treasuryBefore = sim.state.economy.treasurySM;
  const strengthBefore = sim.state.logistics.blackBanner.mobilizedStrength;
  const winsBefore = sim.state.meta.battlesWon;
  const spBefore = sim.state.skills.skillPoints;

  const customAftermath = {
    ...battle.aftermath,
    playerLosses: 20,
    woundedRecoverable: 14,
    ransomValueSM: 500
  };

  // First application succeeds
  const firstRes = sim.applyBattleAftermath(customAftermath);
  assert.equal(firstRes.ok, true);
  assert.equal(sim.state.meta.battlesWon, winsBefore + 1);
  assert.equal(sim.state.economy.treasurySM, treasuryBefore + 500);
  assert.equal(sim.state.skills.skillPoints, spBefore + 1);
  const strengthAfterFirst = sim.state.logistics.blackBanner.mobilizedStrength;
  assert.ok(strengthAfterFirst < strengthBefore);

  // Second application with identical battleId is rejected as duplicate and mutates nothing
  const secondRes = sim.applyBattleAftermath(customAftermath);
  assert.equal(secondRes.ok, false);
  assert.equal(secondRes.duplicate, true);
  assert.equal(sim.state.meta.battlesWon, winsBefore + 1, 'Duplicate battle aftermath must not increment battlesWon twice');
  assert.equal(sim.state.economy.treasurySM, treasuryBefore + 500, 'Duplicate battle aftermath must not award ransom SM twice');
  assert.equal(sim.state.skills.skillPoints, spBefore + 1, 'Duplicate battle aftermath must not award skill points twice');
  assert.equal(sim.state.logistics.blackBanner.mobilizedStrength, strengthAfterFirst, 'Duplicate battle aftermath must not deduct casualties twice');
});

test('55. Priorities 9 & 10 Save/Load Quota & Parse Failure Handling + Extended Simulation Invariant Checks', async () => {
  const { saveGameSlot, loadGameSlot } = await import('../game/storage.js');
  const { validateSimulationInvariants } = await import('../game/living-realm.js');

  // 1) QuotaExceededError during saveGameSlot returns { ok: false, error } instead of throwing
  const quotaMockStorage = {
    getItem() { return null; },
    setItem() {
      const err = new Error('QuotaExceededError: localStorage quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    }
  };
  const saveFailRes = await saveGameSlot('slot_1', 'Quota Test', '{"meta":{},"economy":{},"logistics":{}}', { storageOverride: quotaMockStorage });
  assert.equal(saveFailRes.ok, false);
  assert.ok(saveFailRes.error.includes('QuotaExceededError'));

  // 2) Corrupted JSON in loadGameSlot returns { ok: false, error } without fabricating a default state
  const corruptMockStorage = {
    getItem() { return '{corrupted_json:::'; },
    setItem() {}
  };
  const loadFailRes = await loadGameSlot('slot_1', { storageOverride: corruptMockStorage });
  assert.equal(loadFailRes.ok, false);
  assert.equal(loadFailRes.record, null);
  assert.ok(loadFailRes.error.includes('Corrupted save data'));

  // 3) Extended validateSimulationInvariants catches invalid pact status, invalid causal causeEventId, and out-of-bounds manpower
  const sim = new GameSimulation({ seed: 998877 });
  assert.equal(validateSimulationInvariants(sim.state, sim.graph).ok, true);

  const brokenState = JSON.parse(sim.exportSnapshot());
  brokenState.livingRealm.diplomaticPacts.push({
    id: 'bad_pact',
    status: 'invalid_fabricated_status',
    parties: ['unknown_polity']
  });
  brokenState.livingRealm.causalEvents.push({
    id: 'ev_bad_ref',
    day: 1,
    causeEventId: 'ev_non_existent_parent',
    rootCauses: ['ev_non_existent_root']
  });
  brokenState.logistics.blackBanner.mobilizedStrength = 2500; // exceeds 1,000 sworn cap

  const invRes = validateSimulationInvariants(brokenState, sim.graph);
  assert.equal(invRes.ok, false);
  assert.ok(invRes.errors.some(e => e.includes('Invalid diplomatic pact status "invalid_fabricated_status"')));
  assert.ok(invRes.errors.some(e => e.includes('missing causeEventId "ev_non_existent_parent"')));
  assert.ok(invRes.errors.some(e => e.includes('logistics.blackBanner.mobilizedStrength')));
});

test('56. Authoritative Command Execution, Strict Decree Parsing, Unified Relationship Deltas & AI Actor Permissions', async () => {
  const { validateAndApplyProposedActions } = await import('../game/ai-action-validator.js');
  const { getDirectedRelationship } = await import('../game/living-realm.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');

  const sim = new GameSimulation({ seed: 112233 });
  const brain = new CognitiveNPCBrain(sim.state);

  // 1) Immediate execution when paused records authoritative result and does NOT double-execute on stepHour()
  sim.state.meta.paused = true;
  const taxCmdId = sim.enqueueCommand({ type: 'SET_TAX_RATE', rate: 11 });
  const taxRes = sim.getCommandResult(taxCmdId);
  assert.ok(taxRes && taxRes.ok === true && taxRes.status === 'applied');
  assert.equal(sim.state.economy.taxRatePct, 11);
  assert.equal(sim.commandQueue.length, 0, 'Immediate execution when paused must not leave duplicate command in queue');
  sim.stepHour();
  assert.equal(sim.state.economy.taxRatePct, 11);

  // 2) Strict ISSUE_DECREE / FREE_TEXT_DECREE parsing rejects invalid targets ("the" prefix no longer matches "The Monolith") and unrecognized decrees do not award +2 legality
  const legalityBefore = sim.state.morality.legality;
  const badMarchRes = sim.enqueueCommand({ type: 'FREE_TEXT_DECREE', text: 'march to the' });
  assert.equal(badMarchRes.ok, false, '"march to the" must not match "The Monolith" via 3-letter prefix');
  assert.equal(sim._lastDecreeOk, false);
  const unknownDecreeRes = sim.enqueueCommand({ type: 'FREE_TEXT_DECREE', text: 'proclaim a festival of purple Turnips' });
  assert.equal(unknownDecreeRes.ok, false, 'Unrecognized decree must return ok: false');
  assert.equal(sim.state.morality.legality, legalityBefore, 'Unrecognized decree must not award +2 legality');

  const validTaxDecree = sim.enqueueCommand({ type: 'FREE_TEXT_DECREE', text: 'set tax rate to 9%' });
  assert.equal(validTaxDecree.ok, true);
  assert.equal(sim.state.economy.taxRatePct, 9);

  // 3) Unified relationship updates keep directedRelationships and npcMemories synchronized
  brain.adjustRelations('cedric_ravenshield', { trust: 6, standing: 4, loyalty: 5 }, 'Marshal Consultation');
  const cedricEdge = getDirectedRelationship(sim.state, 'cedric_ravenshield', 'eldar_garamov');
  assert.equal(cedricEdge.trust, sim.state.npcMemories.cedric_ravenshield.trust);
  assert.equal(cedricEdge.loyalty, sim.state.npcMemories.cedric_ravenshield.loyalty);

  // 4) AI Action Validator enforces actor-specific permissions across all 7 whitelisted commands
  const unauthorizedActions = [
    { type: 'MUSTER_BANNER', tier: '24h' }, // Foreign envoy cannot muster Black Banner
    { type: 'ORDER_GRAIN', tonnes: 200 },  // Foreign envoy cannot spend Blackthorne treasury on grain
    { type: 'QUEUE_BUILDING', buildingId: 'mint_scales' } // Foreign envoy cannot queue Domain buildings
  ];
  const foreignCheck = validateAndApplyProposedActions(sim, unauthorizedActions, {
    speakerId: 'isolde_valemont',
    speakerPolityId: 'valedorn',
    trust: 85
  });
  assert.equal(foreignCheck.applied.length, 0);
  assert.equal(foreignCheck.rejected.length, 3);

  // Cedric Ravenshield (Black Banner Marshal, high trust) CAN muster the Black Banner
  const marshalCheck = validateAndApplyProposedActions(sim, [{ type: 'MUSTER_BANNER', tier: '24h' }], {
    speakerId: 'cedric_ravenshield',
    speakerPolityId: 'garamov_domain',
    trust: 85
  });
  assert.equal(marshalCheck.applied.length, 1);
  assert.equal(sim.state.logistics.blackBanner.musterStage, '24h');
});

test('57. Unified Party Topology, Road-Segment Transit Disruption, Patrol Escort Mitigation & Same-Day Pre-Economy Sync', async () => {
  const {
    resolvePartyLocation,
    runProductionEconomyPass,
    computeHostileBlockedNodesForPolity
  } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 445566 });

  // 1) resolvePartyLocation synchronizes currentNodeId and locationId and detects road-segment transit
  const raider = sim.state.parties.find(p => p.archetype === 'raider') || sim.state.parties[0];
  raider.archetype = 'raider';
  raider.polityId = 'free_steppe';
  raider.currentNodeId = 'goldmere';
  raider.locationId = 'goldmere';
  raider.route = ['goldmere', 'frostgate'];
  raider.routeIndex = 0;
  raider.edgeProgressKm = 12;
  const loc = resolvePartyLocation(raider);
  assert.equal(loc.nodeId, 'goldmere');
  assert.equal(loc.inTransit, true);
  assert.equal(loc.fromNodeId, 'goldmere');
  assert.equal(loc.toNodeId, 'frostgate');

  // 2) Hostile raider in transit on a corridor segment reduces flow; friendly patrol escort partially mitigates the penalty
  const grainRoute = sim.state.livingRealm.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  // Place raider in transit on the first segment of grainRoute
  raider.currentNodeId = grainRoute.nodes[0];
  raider.locationId = grainRoute.nodes[0];
  raider.route = [grainRoute.nodes[0], grainRoute.nodes[1]];
  raider.routeIndex = 0;
  raider.edgeProgressKm = 10;

  // Move any friendly patrol off those nodes first
  for (const pt of sim.state.parties) {
    if (pt.archetype === 'patrol') {
      pt.currentNodeId = 'ironvein';
      pt.locationId = 'ironvein';
      pt.route = [];
    }
  }
  runProductionEconomyPass(sim.state, sim.graph);
  const unescortedFlow = grainRoute.currentFlowRatio;

  // Now deploy a friendly Domain patrol on that segment and verify flow improves
  const patrol = sim.state.parties.find(p => p.archetype === 'patrol');
  if (patrol) {
    patrol.polityId = 'garamov_domain';
    patrol.currentNodeId = grainRoute.nodes[0];
    patrol.locationId = grainRoute.nodes[0];
    runProductionEconomyPass(sim.state, sim.graph);
    assert.ok(grainRoute.currentFlowRatio > unescortedFlow, `Patrol escort must mitigate corridor disruption (${unescortedFlow} -> ${grainRoute.currentFlowRatio})`);
  }

  // 3) computeHostileBlockedNodesForPolity blocks hostile nodes but never blocks a peaceful foreign army
  const blocked = computeHostileBlockedNodesForPolity(sim.state, sim.graph, 'garamov_domain', 'blackthorne_keep');
  assert.equal(blocked.has(grainRoute.nodes[0]), true, 'Node occupied by hostile raider must be marked blocked for supply/pathing');
});

test('58. Causal DAG Parent Validation & Archived Event Header Retention Across >120 Pruned Events', async () => {
  const {
    appendCausalEvent,
    findEligibleCausalParent,
    lookupCausalEventById,
    validateSimulationInvariants
  } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 778899 });

  // Create an initial root event on Day 1 at frostgate
  const rootEv = appendCausalEvent(sim.state, sim.graph, {
    type: 'CORRIDOR_DISRUPTED',
    title: 'Early Frostgate Blockade',
    summary: 'Caravans halted at Frostgate.',
    originNodeId: 'frostgate',
    affectedEntities: ['frostgate', 'route_goldmere_frostgate'],
    cooldownKey: 'test_root_ev_unique'
  });
  assert.ok(rootEv && rootEv.id);

  // findEligibleCausalParent matches when type, chronology, and entity overlap match, and returns null when type is incompatible
  const matchedParent = findEligibleCausalParent(sim.state, {
    allowedTypes: ['CORRIDOR_DISRUPTED'],
    requiredEntities: ['frostgate'],
    maxAgeDays: 30
  });
  assert.equal(matchedParent?.id, rootEv.id);

  const mismatchedParent = findEligibleCausalParent(sim.state, {
    allowedTypes: ['NOBLE_BETROTHAL_SIGNED'],
    requiredEntities: ['frostgate'],
    maxAgeDays: 30
  });
  assert.equal(mismatchedParent, null, 'Incompatible event type must not be fabricated as causal parent');

  // Append 130 events so rootEv is pruned out of active causalEvents (>120 cap) into archivedCausalEventIndex
  let childReferencingRoot = null;
  for (let i = 1; i <= 130; i++) {
    sim.state.meta.totalDaysElapsed = i;
    const ev = appendCausalEvent(sim.state, sim.graph, {
      type: 'MARKET_PRICE_SHOCK',
      title: `Shock #${i}`,
      summary: `Market adjustment #${i}`,
      originNodeId: 'frostgate',
      causeEventId: i === 5 ? rootEv.id : null,
      rootCauses: [rootEv.id],
      affectedEntities: ['frostgate'],
      cooldownKey: `test_prune_ev_${i}`
    });
    if (i === 125) childReferencingRoot = ev;
  }

  assert.equal(sim.state.livingRealm.causalEvents.length, 120);
  assert.equal(sim.state.livingRealm.causalEvents.some(e => e.id === rootEv.id), false, 'Oldest event must be pruned from active causalEvents array');
  assert.ok(sim.state.livingRealm.archivedCausalEventIndex[rootEv.id], 'Pruned event header must be preserved in archivedCausalEventIndex');
  assert.equal(lookupCausalEventById(sim.state, rootEv.id)?.id, rootEv.id);
  assert.ok(childReferencingRoot);

  const inv = validateSimulationInvariants(sim.state, sim.graph);
  assert.equal(inv.ok, true, `Causal references to archived events must pass invariant validation: ${inv.errors.join('; ')}`);
});

test('59. Semantic Memory Consolidation, Contradiction Detection, O(1) Archive Index, Transcript-Only Clear & Epistemic Corridor Filter', async () => {
  const { writeNpcEpisodicMemory } = await import('../game/living-realm.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');
  const { buildCognitivePromptPacket, synthesizeOfflineDialogue } = await import('../game/gemini-bridge.js');

  const sim = new GameSimulation({ seed: 246810 });
  const brain = new CognitiveNPCBrain(sim.state);
  const charId = 'isolde_valemont';

  // 1) Record a PROMISE on Day 2, then a BROKEN_PROMISE on Day 5 in the same topic category -> semantic belief marks contradicted & broken_oath
  sim.state.meta.totalDaysElapsed = 1; // Day 2
  writeNpcEpisodicMemory(sim.state, charId, {
    day: 2,
    kind: 'PROMISE',
    summary: 'Eldar pledged to keep frontier grain tariffs open for Valedorn convoys.',
    emotionalImpact: 0.45,
    salience: 0.82
  });
  const rec = brain.getRecord(charId);
  const promiseEntry = rec.episodic.find(e => e.kind === 'PROMISE');
  assert.ok(promiseEntry && promiseEntry.resolved === false);

  // Unresolved promise is boosted into getRelevantMemories even when query does not mention grain
  const relWithUnresolved = brain.getRelevantMemories(charId, 'tell me about winter weather', 4);
  assert.ok(relWithUnresolved.some(line => line.includes('Unresolved Promise')), 'Unresolved promise must surface in top relevant memories');

  sim.state.meta.totalDaysElapsed = 4; // Day 5
  writeNpcEpisodicMemory(sim.state, charId, {
    day: 5,
    kind: 'BROKEN_PROMISE',
    summary: 'Eldar broke his grain tariff pledge and impounded the Valedorn convoy.',
    emotionalImpact: -0.75,
    salience: 0.90
  });
  assert.equal(promiseEntry.resolved, true);
  assert.equal(promiseEntry.resolutionStatus, 'broken');
  const brokenBelief = rec.semanticMemories.find(sm => sm.contradicted && sm.beliefType === 'broken_oath');
  assert.ok(brokenBelief, 'Semantic consolidation must detect contradiction and mark beliefType === "broken_oath"');
  assert.ok(brokenBelief.evidenceCount >= 2);

  // 2) O(1) archiveIndex indexes verbatim turns and recalls rare keywords without scanning unindexed entries
  sim.state.meta.totalDaysElapsed = 5; // Day 6
  brain.recordExchange(charId, {
    day: 6,
    playerText: 'We must discuss the obsidian astrolabe hidden at Nightfall.',
    npcReply: 'That obsidian astrolabe belongs to the royal observatory.'
  });
  assert.ok(Array.isArray(rec.archiveIndex.astrolabe) && rec.archiveIndex.astrolabe.includes(0));
  const astrolabeRecall = brain.getRelevantMemories(charId, 'astrolabe', 4);
  assert.ok(astrolabeRecall.some(line => line.toLowerCase().includes('astrolabe')));

  // 3) clearCharacterMemory({ scope: 'transcript_only' }) clears shortTerm & archiveLog while preserving episodic & semanticMemories
  brain.clearCharacterMemory(charId, { scope: 'transcript_only' });
  assert.equal(rec.shortTerm.length, 0);
  assert.equal(rec.archiveLog.length, 0);
  assert.ok(rec.episodic.length >= 2, 'transcript_only reset must preserve world-earned episodic memories');
  assert.ok(rec.semanticMemories.length >= 1, 'transcript_only reset must preserve semantic beliefs');

  // 4) Epistemic filter for disruptedCorridors: distant foreign NPC does not automatically know about a disrupted corridor just because knownEventIds.size > 0
  const route = sim.state.livingRealm.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  route.status = 'blockaded';
  route.currentFlowRatio = 0.25;
  const distantNpc = brain.getCharacter('tumar_bek'); // Eastern Steppe leader far from Frostgate
  const distantPacket = buildCognitivePromptPacket({
    character: distantNpc,
    simState: sim.state,
    playerPrompt: 'How goes the steppe?'
  });
  assert.equal(
    distantPacket.worldContext.disruptedCorridors.some(c => c.includes(route.name)),
    false,
    'Distant NPC without epistemic knowledge of Frostgate must not leak disrupted corridor awareness'
  );

  // 5) Offline dialogue synthesis reflects speaker archetype and references broken oath when present
  const isoldeChar = brain.getCharacter(charId);
  const isoldePacket = buildCognitivePromptPacket({
    character: isoldeChar,
    simState: sim.state,
    playerPrompt: 'What is your counsel?'
  });
  const synth = synthesizeOfflineDialogue(isoldePacket);
  assert.equal(synth.archetype, 'sovereign');
  assert.ok(synth.reply_text.includes('broken pledge'), 'Offline synthesis must surface contradicted/broken oath in dialogue');
});

test('60. Canonical Building IDs & Effects, Fiscal Debt/Insolvency & Famine Collapse, Depot Recovery After >30d, 5-Company Roster Reconciliation & Fixed-Step Tactical Determinism', async () => {
  const {
    queueBuilding,
    hasCompletedBuilding,
    tickEconomyDaily,
    tickEconomyMonthly
  } = await import('../game/economy.js');
  const {
    tickLogisticsDaily,
    reconcileBlackBannerCompanies,
    applyTacticalAftermath
  } = await import('../game/logistics.js');

  const sim = new GameSimulation({ seed: 135791 });

  // 1) Building aliases & duplicate prevention + real effects for signal_tower, infirmary_expansion, banner_training_yard, winter_granary
  const q1 = queueBuilding(sim.state.economy, 'winter_granary');
  assert.equal(q1.ok, true);
  const qDup = queueBuilding(sim.state.economy, 'granary_vault');
  assert.equal(qDup.ok, false, 'Canonical alias must prevent queuing the same building twice');

  queueBuilding(sim.state.economy, 'signal_tower');
  queueBuilding(sim.state.economy, 'infirmary_expansion');
  queueBuilding(sim.state.economy, 'banner_training_yard');

  for (let d = 0; d < 21; d++) {
    tickEconomyDaily(sim.state.economy, sim.state.logistics, true, () => 0.5);
  }
  assert.equal(hasCompletedBuilding(sim.state.economy, 'granary_vault'), true);
  assert.equal(hasCompletedBuilding(sim.state.economy, 'signal_beacon'), true);
  assert.equal(hasCompletedBuilding(sim.state.economy, 'herb_infirmary'), true);
  assert.equal(hasCompletedBuilding(sim.state.economy, 'banner_barracks'), true);
  assert.ok(sim.state.economy.grainCapacityT >= 2950);
  assert.equal(sim.state.economy.signalTowerBonusPct, 35);
  assert.equal(sim.state.economy.infirmaryBonusPct, 40);
  assert.equal(sim.state.logistics.blackBanner.musterSpeedBonusPct, 15);

  // 2) Fiscal deficit & debtSM interest + reachable winter_famine_collapse ending
  sim.state.economy.treasurySM = -16000;
  sim.state.economy.debtSM = 16000;
  tickEconomyMonthly(sim.state.economy, sim.state.logistics);
  assert.ok(sim.state.economy.treasurySM < -16000, 'Monthly reconciliation must accrue 3% debt interest instead of clamping negative treasury to 0');
  assert.ok(sim.state.economy.debtSM > 16000);

  sim.state.economy.grainStoresT = 0;
  sim.state.logistics.blackBanner.morale = 15;
  const endEval = sim.evaluateCampaignEndings();
  assert.equal(endEval.currentEnding?.id, 'winter_famine_collapse', 'winter_famine_collapse ending must be genuinely reachable when grain=0, morale<=18, and net treasury < -15,000 SM');

  // 3) Friendly depot recovery works even after continuousFieldDays > 30
  const pp = sim.state.logistics.playerParty;
  sim.state.economy.grainStoresT = 1500;
  pp.locationId = 'valedorn_city';
  pp.currentNodeId = 'valedorn_city';
  pp.continuousFieldDays = 35;
  pp.daysWithoutSupply = 35;
  tickLogisticsDaily(sim.state.logistics, sim.state.economy, false);
  assert.equal(pp.continuousFieldDays, 36);

  // Return to Blackthorne Keep and verify continuousFieldDays resets to 0
  pp.locationId = 'blackthorne_keep';
  pp.currentNodeId = 'blackthorne_keep';
  pp.route = [];
  pp.supplyLineIntact = true;
  tickLogisticsDaily(sim.state.logistics, sim.state.economy, false);
  assert.equal(pp.continuousFieldDays, 0, 'Returning to an unbesieged friendly depot must reset continuousFieldDays to 0 even after >30 field days');
  assert.equal(pp.fieldAttritionWarning, null);

  // 4) Black Banner 5-company roster reconciliation with permanentDeaths, fieldBillets, and wounded
  applyTacticalAftermath(sim.state.logistics, { outcome: 'victory', playerLosses: 25, woundedRecoverable: 15 });
  const bb = sim.state.logistics.blackBanner;
  reconcileBlackBannerCompanies(bb);
  const companySwornSum = bb.companies.reduce((s, c) => s + c.sworn, 0);
  const companyWoundedSum = bb.companies.reduce((s, c) => s + c.wounded, 0);
  assert.equal(companySwornSum, bb.fieldBillets, '5 field companies sworn sum must equal fieldBillets');
  assert.equal(companySwornSum + bb.centralCadre, bb.totalSworn, '5 field companies + 200 central cadre must equal totalSworn');
  assert.equal(companyWoundedSum + (bb.centralCadreWounded || 0), bb.wounded, 'Company wounded + cadre wounded must equal total wounded');

  // 5) Framerate-independent fixed-step TacticalBattleEngine.step(dt) + unique battleSequence IDs
  const bA = new TacticalBattleEngine({ scenarioId: 'blackfen_bridge', playerStrength: 420 });
  const bB = new TacticalBattleEngine({ scenarioId: 'blackfen_bridge', playerStrength: 420 });
  bA.startBattle();
  bB.startBattle();

  // Step bA with 20 steps of 0.05s (= 1.00s) and bB with 40 steps of 0.025s (= 1.00s)
  for (let i = 0; i < 20; i++) bA.step(0.05);
  for (let i = 0; i < 40; i++) bB.step(0.025);

  assert.equal(bA.fixedStepsExecuted, 100);
  assert.equal(bB.fixedStepsExecuted, 100);
  assert.equal(bA.elapsedSec, bB.elapsedSec);
  for (let u = 0; u < bA.units.length; u++) {
    assert.equal(bA.units[u].x, bB.units[u].x, `Unit ${u} X position must be identical across 20 FPS and 40 FPS frame steps`);
    assert.equal(bA.units[u].y, bB.units[u].y, `Unit ${u} Y position must be identical across 20 FPS and 40 FPS frame steps`);
    assert.equal(bA.units[u].men, bB.units[u].men, `Unit ${u} men count must be identical across frame rates`);
  }

  bA.finishBattle('victory');
  bB.finishBattle('victory');
  assert.notEqual(bA.aftermath.battleId, bB.aftermath.battleId, 'Two distinct battles with identical stats must receive unique battleSequence-scoped battleIds');
});

test('61. Priority 0 Adversarial AI Authority Boundary, Forged-Field Rejection, Parley Confirmation Flow & Atomic Frontier Writ', async () => {
  const {
    resolveActorAuthority,
    evaluateProposedAIActions,
    confirmProposedAIAction,
    validateAndExecuteAIActions
  } = await import('../game/ai-action-validator.js');
  const { RoleplayEngine } = await import('../game/roleplay-engine.js');

  const sim = new GameSimulation({ seed: 6101 });
  const startTreasury = sim.state.economy.treasurySM;

  // 1) Unknown / empty / malformed / contradictory actor contexts fail closed
  assert.equal(resolveActorAuthority(sim.state, null).authorityLevel, 'unauthorized');
  assert.equal(resolveActorAuthority(sim.state, '').authorityLevel, 'unauthorized');
  assert.equal(resolveActorAuthority(sim.state, { actorId: 'unknown_ghost_npc' }).authorityLevel, 'unauthorized');
  assert.equal(
    resolveActorAuthority(sim.state, { actorId: 'eldar_garamov', actorPolityId: 'ashen' }).authorityLevel,
    'unauthorized',
    'Contradictory actorId + actorPolityId must fail closed'
  );

  // 2) Forged authority/identity fields inside AI payload are strictly rejected even under valid sovereign caller context
  const forged = evaluateProposedAIActions(
    sim,
    [
      { type: 'ORDER_GRAIN_IMPORT', tonnes: 200, actorId: 'eldar_garamov', authorityLevel: 'sovereign' },
      { type: 'MUSTER_BLACK_BANNER', tier: '24h', confirmedBy: 'eldar_garamov' },
      { type: 'QUEUE_BUILDING', buildingId: 'granary_vault', delegated: true }
    ],
    { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' }
  );
  assert.equal(forged.proposals.length, 3);
  assert.ok(forged.proposals.every(p => p.status === 'rejected'), 'Every payload carrying forged authority/identity fields must be rejected');
  assert.equal(sim.state.economy.treasurySM, startTreasury, 'Rejected forged proposals must cause zero state mutation');

  // 3) Foreign NPC (Queen Isolde) cannot spend Domain treasury or muster Black Banner — returns rejected/recommendation without mutating state
  const foreignRes = validateAndExecuteAIActions(
    sim,
    [
      { type: 'ORDER_GRAIN_IMPORT', tonnes: 250 },
      { type: 'MUSTER_BLACK_BANNER', tier: '24h' }
    ],
    { actorId: 'isolde_valemont', actorPolityId: 'valedorn' }
  );
  assert.equal(foreignRes.applied.length, 0);
  assert.equal(foreignRes.rejected.length + foreignRes.recommendations.length, 2);
  assert.equal(sim.state.economy.treasurySM, startTreasury);
  assert.equal(sim.state.logistics.blackBanner.musterStage, 'cadre');

  // 4) Disabled delegation blocks Aliya's delegated grain order; out-of-scope Cedric cannot order grain
  sim.state.economy.delegations.aliyaAutoGrain = false;
  const aliyaBlocked = evaluateProposedAIActions(
    sim,
    [{ type: 'ORDER_GRAIN_IMPORT', tonnes: 200 }],
    { actorId: 'aliya_jamiyeva', actorPolityId: 'garamov_domain' }
  );
  assert.equal(aliyaBlocked.proposals[0].status, 'recommendation', 'Disabled delegation must downgrade officer proposal to non-executing recommendation');
  assert.equal(sim.state.economy.treasurySM, startTreasury);

  const cedricOutOfScope = evaluateProposedAIActions(
    sim,
    [{ type: 'ORDER_GRAIN_IMPORT', tonnes: 200 }],
    { actorId: 'cedric_ravenshield', actorPolityId: 'garamov_domain' }
  );
  assert.equal(cedricOutOfScope.proposals[0].status, 'recommendation');

  // 5) Explicit confirmation flow: proposal stays pending_confirmation (zero mutation) until Eldar confirms; duplicate confirmation rejected
  const evalPending = evaluateProposedAIActions(
    sim,
    [{ type: 'ORDER_GRAIN_IMPORT', tonnes: 200 }],
    { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' }
  );
  assert.equal(evalPending.proposals[0].status, 'pending_confirmation');
  assert.equal(sim.state.economy.treasurySM, startTreasury, 'evaluateProposedAIActions must be purely non-mutating');

  const wrongConfirmer = confirmProposedAIAction(sim, evalPending.proposals[0], { actorId: 'isolde_valemont', actorPolityId: 'valedorn' });
  assert.equal(wrongConfirmer.ok, false, 'Non-sovereign actor cannot confirm a pending Domain order');
  assert.equal(sim.state.economy.treasurySM, startTreasury);

  const confirmed = confirmProposedAIAction(sim, evalPending.proposals[0], { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' });
  assert.equal(confirmed.ok, true);
  assert.equal(evalPending.proposals[0].status, 'executed');
  assert.ok(sim.state.economy.treasurySM < startTreasury, 'Confirmed order must execute through EngineCore and deduct cost');
  assert.equal(sim.state.economy.pendingGrainImportsT, 200);

  const dupConfirm = confirmProposedAIAction(sim, evalPending.proposals[0], { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' });
  assert.equal(dupConfirm.ok, false, 'Already-executed proposal must reject duplicate confirmation');

  // 6) RoleplayEngine.stampFrontierWrit routes atomically via STAMP_FRONTIER_WRIT and hard-locks widows_notch
  const rp = new RoleplayEngine(sim, null);
  const blockedWidows = rp.stampFrontierWrit({ polityId: 'valedorn', crossingId: 'widows_notch', durationDays: 14 });
  assert.equal(blockedWidows.ok, false, 'Widows Notch must remain hard-locked against foreign passage');

  const goodWrit = rp.stampFrontierWrit({ polityId: 'valedorn', crossingId: 'frostgate', durationDays: 14 });
  assert.equal(goodWrit.ok, true);
  assert.ok(sim.state.politics.domainPermits.includes('valedorn'));
  assert.ok(sim.state.politics.writs.length >= 1);
  assert.match(sim.state.politics.writs[0].id, /^writ_d\d+_\d+$/, 'Writ ID must be deterministic (never Date.now)');
});

test('62. Priority 1 NPC Commitment Identity, Epistemic Claims, Fail-Closed Secrets, O(1) Stem Recall, Anti-Farming & Offline Personality Differentiation', async () => {
  const { writeNpcEpisodicMemory } = await import('../game/living-realm.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');
  const { buildCognitivePromptPacket, synthesizeOfflineDialogue } = await import('../game/gemini-bridge.js');
  const { RoleplayEngine } = await import('../game/roleplay-engine.js');

  const sim = new GameSimulation({ seed: 6202 });
  const brain = new CognitiveNPCBrain(sim.state);

  // 1) Two separate trade promises stay independent (no blind fallback to unresolvedPromises[0])
  writeNpcEpisodicMemory(sim.state, 'elsbeth_goldmere', {
    day: 2,
    kind: 'PROMISE',
    summary: 'Eldar promised to escort Goldmere grain barges across Blackfen Bridge.',
    commitmentId: 'commit_grain_barges',
    subject: 'escort goldmere grain barges blackfen bridge',
    locationId: 'blackfen',
    tags: ['trade', 'grain', 'promise'],
    salience: 0.85
  });
  writeNpcEpisodicMemory(sim.state, 'elsbeth_goldmere', {
    day: 3,
    kind: 'PROMISE',
    summary: 'Eldar promised to lower silver timber tolls at Frostgate Exchange Yard.',
    commitmentId: 'commit_timber_tolls',
    subject: 'lower silver timber tolls frostgate exchange',
    locationId: 'frostgate',
    tags: ['trade', 'tolls', 'promise'],
    salience: 0.85
  });

  // Fulfill ONLY the timber tolls promise — grain barges promise must remain unresolved!
  writeNpcEpisodicMemory(sim.state, 'elsbeth_goldmere', {
    day: 4,
    kind: 'PROMISE_KEPT',
    summary: 'Eldar lowered silver timber tolls at Frostgate Exchange Yard.',
    subject: 'lower silver timber tolls frostgate exchange',
    locationId: 'frostgate',
    tags: ['trade', 'tolls']
  });

  const elsbethMem = sim.state.npcMemories.elsbeth_goldmere;
  const openPromises = (elsbethMem.episodic || []).filter(e => e.kind === 'PROMISE' && !e.resolved);
  assert.equal(openPromises.length, 1, 'Only the matching timber-tolls promise may be resolved');
  assert.equal(openPromises[0].commitmentId, 'commit_grain_barges', 'Unrelated grain-barge promise must remain open');

  // 2) Unverified claim/accusation stays epistemicStatus='claim' with conflictingReports and never overwrites a confirmed fact
  writeNpcEpisodicMemory(sim.state, 'rovan_iii', {
    day: 2,
    kind: 'DIPLOMACY',
    summary: 'Confirmed treaty ledger: Frostgate granaries held 1,900 tonnes at winter muster.',
    beliefKey: 'frostgate_granary_audit',
    epistemicStatus: 'confirmed_fact',
    salience: 0.82
  });
  writeNpcEpisodicMemory(sim.state, 'rovan_iii', {
    day: 4,
    kind: 'CLAIM',
    summary: 'Rumor claim: Blackthorne secretly burned its own Frostgate granaries.',
    beliefKey: 'frostgate_granary_audit',
    epistemicStatus: 'claim',
    salience: 0.75
  });
  const rovanMem = sim.state.npcMemories.rovan_iii;
  const auditBelief = rovanMem.semanticMemories.find(b => b.beliefKey === 'frostgate_granary_audit');
  assert.ok(auditBelief);
  assert.equal(auditBelief.epistemicStatus, 'confirmed_fact', 'Unverified claim must NOT overwrite confirmed_fact belief');
  assert.ok((auditBelief.conflictingReports || []).length >= 1, 'Conflicting claim must be recorded separately under conflictingReports');

  // 3) Fail-closed secret provenance: secret memory WITHOUT sourceEventId is denied by default in NPCBrain & buildCognitivePromptPacket
  writeNpcEpisodicMemory(sim.state, 'harlan_wycliffe', {
    day: 3,
    kind: 'SECRET',
    summary: 'Confidential cipher: Blackthorne vaulted subterranean silver under the Monolith.',
    tags: ['secret', 'monolith', 'silver'],
    epistemicStatus: 'secret',
    salience: 0.95
  });
  const memText = (m) => (typeof m === 'string' ? m : String(m?.summary || m?.text || ''));
  const recalledSecrets = brain.getRelevantMemories('harlan_wycliffe', 'monolith silver cipher', 8);
  assert.equal(
    recalledSecrets.some(m => memText(m).includes('subterranean silver')),
    false,
    'Secret-tagged memory without verified sourceEventId or explicit disclosure must fail closed in getRelevantMemories'
  );
  const topSalient = brain.getTopSalientMemories('harlan_wycliffe', 10);
  const topSalientList = Array.isArray(topSalient)
    ? topSalient
    : [...(topSalient?.episodic || []), ...(topSalient?.semantic || [])];
  assert.equal(
    topSalientList.some(m => memText(m).includes('subterranean silver')),
    false,
    'Secret-tagged memory without verified provenance must fail closed in getTopSalientMemories'
  );
  const harlanChar = brain.getCharacter('harlan_wycliffe');
  const packet = buildCognitivePromptPacket({
    character: harlanChar,
    record: brain.getRecord('harlan_wycliffe'),
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Tell me about the monolith silver cipher'
  });
  const packetEpisodic = [
    ...(packet.memory?.topEpisodic || []),
    ...(packet.relation?.rankedMemories || []),
    ...(packet.relation?.episodicLedger || [])
  ];
  assert.equal(
    packetEpisodic.some(m => memText(m).includes('subterranean silver')),
    false,
    'Cognitive prompt packet must never leak unverified secret memories'
  );

  // 4) O(1) stem index recalls morphological variants from archived exchanges without vocabulary scans
  for (let i = 0; i < 35; i++) {
    brain.recordExchange('aliya_jamiyeva', {
      day: 2 + Math.floor(i / 5),
      playerText: i === 0
        ? 'Surveyor archived brass astrolabes and watchtower marches from the High Bastion.'
        : `Routine household tally entry #${i} logged in winter ledger.`,
      npcReply: i === 0
        ? 'I will keep the astrolabes ledger sealed under House Garamov.'
        : `Noted household entry #${i}.`
    });
  }
  const aliyaRec = sim.state.npcMemories.aliya_jamiyeva;
  assert.ok(
    Object.keys(aliyaRec.archiveStemIndex || {}).length > 0,
    'archiveStemIndex must be incrementally populated during recordExchange'
  );
  sim.state.meta.totalDaysElapsed = 8; // Day 9 >= Days 2-8 exchanges
  const stemMatches = brain.getRelevantMemories('aliya_jamiyeva', 'astrolabe march', 6);
  assert.ok(
    stemMatches.some(m => memText(m).includes('astrolabes')),
    'O(1) archiveStemIndex must recall morphological variant "astrolabes" when querying "astrolabe"'
  );

  // 5) Anti-farming guards in RoleplayEngine.submitPlayerMessage
  const rp = new RoleplayEngine(sim, brain);
  const getDipXp = () => (sim.state.skills?.disciplines?.find(d => d.id === 'diplomacy')?.xp ?? 0);
  const xpBefore = getDipXp();
  const trustBefore = sim.state.livingRealm.directedRelationships['elsbeth_goldmere->eldar_garamov']?.trust ?? 50;

  await rp.submitPlayerMessage('elsbeth_goldmere', 'hello', [], 'sovereign_law', { allowOfflineFallback: true });
  await rp.submitPlayerMessage('elsbeth_goldmere', '', [], 'sovereign_law', { allowOfflineFallback: true, allowEmptyContinue: true });
  assert.equal(getDipXp(), xpBefore, 'Trivial greeting and empty continuation must grant 0 XP');
  assert.equal(
    sim.state.livingRealm.directedRelationships['elsbeth_goldmere->eldar_garamov']?.trust ?? 50,
    trustBefore,
    'Trivial greetings/continuations must not farm trust'
  );

  await rp.submitPlayerMessage('elsbeth_goldmere', 'We shall protect the Goldmere grain barges under the Garamov Compact.', [], 'sovereign_law', { allowOfflineFallback: true });
  const xpAfterFirst = getDipXp();
  assert.ok(xpAfterFirst > xpBefore, 'First substantive parley turn should award XP');
  await rp.submitPlayerMessage('elsbeth_goldmere', 'We shall protect the Goldmere grain barges under the Garamov Compact.', [], 'sovereign_law', { allowOfflineFallback: true });
  assert.equal(getDipXp(), xpAfterFirst, 'Duplicate substantive prompt must award 0 XP (anti-farming)');

  // 6) Distinct NPC trait archetypes produce genuinely distinct offline dialogue on identical input
  const rovanPacket = buildCognitivePromptPacket({
    character: brain.getCharacter('rovan_iii'),
    record: brain.getRecord('rovan_iii'),
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Will you recognize our frontier compact before winter?'
  });
  const aliyaPacket = buildCognitivePromptPacket({
    character: brain.getCharacter('aliya_jamiyeva'),
    record: brain.getRecord('aliya_jamiyeva'),
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Will you recognize our frontier compact before winter?'
  });
  const rovanReply = synthesizeOfflineDialogue(rovanPacket);
  const aliyaReply = synthesizeOfflineDialogue(aliyaPacket);
  assert.ok(rovanReply.reply_text && aliyaReply.reply_text, 'Offline synthesis must emit non-empty dialogue');
  assert.notEqual(rovanReply.reply_text, aliyaReply.reply_text, 'Distinct NPC archetypes must produce distinct dialogue');
  assert.ok(rovanReply.hidden_thought && aliyaReply.hidden_thought, 'Offline synthesis must emit non-empty hidden thoughts');
  assert.notEqual(rovanReply.hidden_thought, aliyaReply.hidden_thought, 'Distinct NPC archetypes must produce distinct inner thoughts');
});

test('63. Priority 3 Fiscal Debt Accounting, Granary Ledger Reconciliation, Besieged Depot & Medicine-Backed Recovery', async () => {
  const {
    createInitialEconomyState,
    getNetTreasuryPosition,
    reconcileTreasuryAndDebt,
    applyTreasuryDelta,
    tickEconomyDaily,
    tickEconomyWeekly,
    tickEconomyMonthly
  } = await import('../game/economy.js');
  const {
    createInitialLogisticsState,
    tickLogisticsDaily,
    reconcileBlackBannerCompanies
  } = await import('../game/logistics.js');

  // 1) All fiscal accounting edge cases — critically negative treasury (-2000) with larger debt (10000)
  const eco = createInitialEconomyState();
  const log = createInitialLogisticsState();

  eco.treasurySM = -2000;
  eco.debtSM = 10000;
  assert.equal(getNetTreasuryPosition(eco), -10000);
  reconcileTreasuryAndDebt(eco);
  assert.equal(eco.debtSM, 10000, 'reconcileTreasuryAndDebt must NEVER erase larger existing debtSM down to |treasurySM|');
  assert.equal(eco.treasurySM, -10000);

  // Test tickEconomyMonthly starting directly from (-2000, 10000) with zero net monthly surplus
  eco.treasurySM = -2000;
  eco.debtSM = 10000;
  eco.annualReceiptsSM = 132000;
  eco.revenueBreakdown.landHearth -= 5000;
  tickEconomyMonthly(eco, log);
  assert.ok(eco.debtSM >= 10200, `Monthly reconciliation from (-2000, 10000) must preserve >=10,000 principal + 3% interest (got debtSM=${eco.debtSM})`);
  assert.equal(eco.treasurySM, -eco.debtSM);

  // Positive treasury + separate debt pays down debt cleanly out of surplus
  const ecoPay = createInitialEconomyState();
  ecoPay.treasurySM = 5000;
  ecoPay.debtSM = 3000;
  tickEconomyMonthly(ecoPay, log);
  assert.equal(ecoPay.debtSM, 0, 'Positive cash surplus must cleanly retire smaller debtSM');
  assert.ok(ecoPay.treasurySM > 2000 && ecoPay.treasurySM < 2600);

  // Weekly reservist deduction when treasury is 0 and debt is 10000 increases debt instead of silently dropping it
  const ecoWk = createInitialEconomyState();
  const logWk = createInitialLogisticsState();
  ecoWk.treasurySM = 0;
  ecoWk.debtSM = 10000;
  logWk.domainForces.reservistsCalled = 900;
  tickEconomyWeekly(ecoWk, logWk);
  assert.ok(ecoWk.debtSM > 10000, 'Weekly shortfall with existing debt must increase debtSM');
  assert.equal(ecoWk.treasurySM, -ecoWk.debtSM);

  // applyTreasuryDelta exactness
  const ecoDelta = createInitialEconomyState();
  ecoDelta.treasurySM = -4000;
  ecoDelta.debtSM = 4000;
  applyTreasuryDelta(ecoDelta, 6000);
  assert.equal(ecoDelta.treasurySM, 2000);
  assert.equal(ecoDelta.debtSM, 0);

  // 2) Explicit daily granary inventory ledger exact reconciliation & siege-throttled imports
  const ecoGr = createInitialEconomyState();
  const logGr = createInitialLogisticsState();
  ecoGr.grainStoresT = 1200;
  ecoGr.pendingGrainImportsT = 200;
  tickEconomyDaily(ecoGr, logGr, false, () => 0.5);
  const led = ecoGr.lastGranaryLedger;
  assert.ok(led, 'tickEconomyDaily must emit lastGranaryLedger');
  const expectedClosing = Number((led.openingT + led.localProductionT - led.civilianConsumptionT - led.spoilageT + led.unmetDemandT + led.importDeliveryT - led.capacityCapLossT).toFixed(2));
  assert.ok(Math.abs(expectedClosing - led.closingT) <= 0.05, `Granary ledger must reconcile (${expectedClosing} vs ${led.closingT})`);
  assert.equal(led.siegeThrottled, false);

  // Besieging Frostgate severely throttles import delivery
  const ecoSiege = createInitialEconomyState();
  const logSiege = createInitialLogisticsState();
  ecoSiege.grainStoresT = 1200;
  ecoSiege.pendingGrainImportsT = 200;
  logSiege.activeSieges.frostgate = { settlementId: 'frostgate', active: true };
  tickEconomyDaily(ecoSiege, logSiege, false, () => 0.5);
  assert.equal(ecoSiege.lastGranaryLedger.siegeThrottled, true);
  assert.ok(ecoSiege.lastGranaryLedger.importDeliveryT < led.importDeliveryT, 'Besieged Frostgate must sharply throttle daily grain import delivery');

  // 3) Staged famine progression & gradual recovery
  ecoGr.grainStoresT = 0;
  ecoGr.pendingGrainImportsT = 0;
  ecoGr.delegations.aliyaAutoGrain = false;
  for (let d = 0; d < 8; d++) tickEconomyDaily(ecoGr, logGr, true, () => 0.5);
  assert.equal(ecoGr.famineStage, 'famine');
  assert.ok(ecoGr.famineDays >= 7);
  ecoGr.grainStoresT = 900;
  tickEconomyDaily(ecoGr, logGr, false, () => 0.5);
  assert.equal(ecoGr.famineStage, 'recovering', 'Restoring grain reserves should transition famine into gradual recovery');

  // 4) Besieged depot blocks resupply; medicine chests govern wounded recovery; permanentDeaths preserved
  const logMed = createInitialLogisticsState();
  const ecoMed = createInitialEconomyState();
  logMed.playerParty.locationId = 'blackthorne_keep';
  logMed.playerParty.currentNodeId = 'blackthorne_keep';
  logMed.activeSieges.blackthorne_keep = { settlementId: 'blackthorne_keep', active: true };
  logMed.blackBanner.carriedGrainT = 5;
  const resSiegeDepot = tickLogisticsDaily(logMed, ecoMed, false);
  assert.ok(resSiegeDepot.events.some(e => e.includes('Depot resupply blocked')), 'Besieged friendly depot must block resupply');
  assert.ok(logMed.blackBanner.carriedGrainT <= 5, 'Besieged depot must not top up carried grain');

  // Unbesieged keep with 0 medicine chests heals much slower than with medicine chests
  delete logMed.activeSieges.blackthorne_keep;
  logMed.playerParty.continuousFieldDays = 0;
  logMed.blackBanner.carriedGrainT = 20;
  logMed.blackBanner.wounded = 20;
  logMed.blackBanner.medicineChests = 0;
  tickLogisticsDaily(logMed, ecoMed, false);
  assert.equal(logMed.blackBanner.wounded, 19, 'Depleted medicine chests should cap depot recovery to 1/day');

  logMed.blackBanner.medicineChests = 10;
  tickLogisticsDaily(logMed, ecoMed, false);
  assert.equal(logMed.blackBanner.wounded, 15, 'Stocked medicine chests at Blackthorne Keep should restore 4/day');

  // permanentDeaths preserved across reconciliation
  logMed.blackBanner.permanentDeaths = 17;
  reconcileBlackBannerCompanies(logMed.blackBanner);
  assert.equal(logMed.blackBanner.permanentDeaths, 17);
  assert.equal(logMed.blackBanner.totalSworn, 983);
});

test('64. Priority 2 Causal DAG Cycle/Future Rejection, Non-Omniscient Attribution & Mid-Campaign Save/Reload Replay Determinism', async () => {
  const {
    appendCausalEvent,
    findEligibleCausalParent,
    validateSimulationInvariants
  } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 6404 });

  // 1) Future-dated parent event is rejected cleanly by appendCausalEvent
  sim.state.livingRealm.causalEvents.unshift({
    id: 'ev_future_d99',
    type: 'TEST_FUTURE',
    day: 99,
    tick: 99,
    title: 'Future Event',
    summary: 'Cannot be a cause on day 1.',
    originNodeId: 'blackthorne_keep',
    causeEventId: null,
    rootCauses: [],
    affectedEntities: ['garamov_domain'],
    stateMutations: []
  });
  const child = appendCausalEvent(sim.state, sim.graph, {
    type: 'TEST_CHILD',
    title: 'Day 1 Event',
    summary: 'Should drop future causeEventId.',
    causeEventId: 'ev_future_d99',
    affectedEntities: ['garamov_domain'],
    cooldownKey: 'test_future_child'
  });
  assert.ok(child);
  assert.equal(child.causeEventId, null, 'Future-dated causeEventId must be rejected');

  // Remove synthetic future event and verify DAG cycle detection catches corrupted cycles in validateSimulationInvariants
  sim.state.livingRealm.causalEvents = sim.state.livingRealm.causalEvents.filter(e => e.id !== 'ev_future_d99');
  const evA = appendCausalEvent(sim.state, sim.graph, {
    type: 'TEST_A', title: 'A', summary: 'A', affectedEntities: ['garamov_domain'], cooldownKey: 'cyc_a'
  });
  const evB = appendCausalEvent(sim.state, sim.graph, {
    type: 'TEST_B', title: 'B', summary: 'B', causeEventId: evA.id, affectedEntities: ['garamov_domain'], cooldownKey: 'cyc_b'
  });
  evA.causeEventId = evB.id;
  const cycleCheck = validateSimulationInvariants(sim.state, sim.graph);
  assert.equal(cycleCheck.ok, false, 'validateSimulationInvariants must detect causal DAG cycles');
  assert.ok(cycleCheck.errors.some(err => err.includes('Causal cycle detected')));
  evA.causeEventId = null;

  // 2) Non-omniscient strictCandidateIdsOnly refuses global unreceived events
  const unreceived = findEligibleCausalParent(sim.state, {
    candidateIds: [],
    requiredEntities: ['garamov_domain'],
    strictCandidateIdsOnly: true
  });
  assert.equal(unreceived, null, 'strictCandidateIdsOnly must never fall back to global unreceived events');

  // 3) Mid-campaign Save -> Reload -> Continue determinism matches uninterrupted run identically (including rejected commands between valid ones)
  const uninterrupted = new GameSimulation({ seed: 6410 });
  const splitRun = new GameSimulation({ seed: 6410 });

  const runFirstHalf = (engine) => {
    engine.executeCommand({ type: 'IMPORT_GRAIN', tonnes: 150 });
    engine.executeCommand({ type: 'STAMP_FRONTIER_WRIT', polityId: 'valedorn', crossingId: 'widows_notch', durationDays: 10 });
    for (let h = 0; h < 6 * 24; h++) engine.stepHour();
  };
  const runSecondHalf = (engine) => {
    engine.executeCommand({ type: 'MUSTER_BANNER', tier: '24h' });
    for (let h = 0; h < 6 * 24; h++) engine.stepHour();
  };

  runFirstHalf(uninterrupted);
  runSecondHalf(uninterrupted);

  runFirstHalf(splitRun);
  const midSnap = splitRun.exportSnapshot();
  const reloaded = new GameSimulation({ seed: 1 });
  reloaded.importSnapshot(midSnap);
  runSecondHalf(reloaded);

  assert.equal(reloaded.state.meta.totalDaysElapsed, uninterrupted.state.meta.totalDaysElapsed);
  assert.equal(reloaded.state.meta.rngCalls, uninterrupted.state.meta.rngCalls, 'Mid-campaign save/reload must keep exact RNG stream position');
  assert.equal(reloaded.state.economy.treasurySM, uninterrupted.state.economy.treasurySM);
  assert.equal(reloaded.state.economy.grainStoresT, uninterrupted.state.economy.grainStoresT);
  assert.equal(reloaded.state.logistics.blackBanner.mobilizedStrength, uninterrupted.state.logistics.blackBanner.mobilizedStrength);
  assert.equal(reloaded.state.livingRealm.causalEvents.length, uninterrupted.state.livingRealm.causalEvents.length);
  assert.equal(reloaded.state.livingRealm.causalEvents[0]?.id, uninterrupted.state.livingRealm.causalEvents[0]?.id);
  assert.equal(validateSimulationInvariants(reloaded.state, reloaded.graph).ok, true);
});

test('65. Priority 4 Tactical Pause/Resume Determinism, Passable Terrain Bounds, Flanking/Cover Combat & Single-Apply Aftermath', async () => {
  const { TacticalBattleEngine, BATTLE_W, BATTLE_H } = await import('../game/tactical-battle.js');

  // 1) Pause/resume determinism & ability cooldown freeze while paused
  const b1 = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', playerStrength: 420, battleSequence: 901 });
  const b2 = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', playerStrength: 420, battleSequence: 901 });
  b1.startBattle();
  b2.startBattle();

  assert.equal(b1.triggerAbility('rally'), true);
  assert.equal(b2.triggerAbility('rally'), true);
  const cdAtTrigger = b2.abilities.rally.cd;

  b2.paused = true;
  for (let i = 0; i < 50; i++) b2.step(0.1);
  assert.equal(b2.abilities.rally.cd, cdAtTrigger, 'Ability cooldown must NEVER drain while battle is paused');
  assert.equal(b2.triggerAbility('brace'), false, 'Abilities must be blocked while paused');
  b2.paused = false;

  for (let i = 0; i < 30; i++) b1.step(0.05);
  for (let i = 0; i < 60; i++) b2.step(0.025);

  assert.equal(b1.elapsedSec, b2.elapsedSec);
  assert.equal(b1.abilities.rally.cd, b2.abilities.rally.cd);
  for (let i = 0; i < b1.units.length; i++) {
    assert.equal(b1.units[i].x, b2.units[i].x);
    assert.equal(b1.units[i].y, b2.units[i].y);
    assert.equal(b1.units[i].men, b2.units[i].men);
    assert.ok(b1.units[i].x >= 40 && b1.units[i].x <= BATTLE_W - 40);
    assert.ok(b1.units[i].y >= 40 && b1.units[i].y <= BATTLE_H - 40);
  }

  // 2) Deployment onto impassable alpine cliff in frostgate_pass snaps safely to passable tile
  const bDep = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', playerStrength: 420 });
  bDep.selectDivision(1);
  bDep.moveSelectedTo(300, 40);
  const p1 = bDep.units.find(u => u.id === 'p_1');
  assert.equal(bDep.isPassable(p1.x, p1.y), true, 'Deployment must never place a unit onto impassable cliff/water terrain');

  // 3) Authoritative single-apply aftermath linkage into EngineCore + Logistics + Save/Load idempotency
  const sim = new GameSimulation({ seed: 6505 });
  b1.finishBattle('victory');
  const firstApply = sim.applyBattleAftermath(b1.aftermath);
  assert.equal(firstApply.ok, true);
  assert.equal(Boolean(firstApply.duplicate), false);
  const deathsAfterFirst = sim.state.logistics.blackBanner.permanentDeaths;
  const woundedAfterFirst = sim.state.logistics.blackBanner.wounded;

  const dupBeforeSave = sim.applyBattleAftermath(b1.aftermath);
  assert.equal(dupBeforeSave.duplicate, true);
  assert.equal(sim.state.logistics.blackBanner.permanentDeaths, deathsAfterFirst);

  const snap = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 1 });
  restored.importSnapshot(snap);
  const dupAfterLoad = restored.applyBattleAftermath(b1.aftermath);
  assert.equal(dupAfterLoad.duplicate, true, 'Applied battleId must remain idempotent across save/load');
  assert.equal(restored.state.logistics.blackBanner.permanentDeaths, deathsAfterFirst);
  assert.equal(restored.state.logistics.blackBanner.wounded, woundedAfterFirst);
});

test('66. Priority 5 Events/Dilemmas, 4-of-7 Elector Rule, Eldar-Aliya Canon & Full Save/Load + Malformed Save Rejection', async () => {
  const { DILEMMA_EVENTS, formatChoiceEffectsPreview } = await import('../game/events-deck.js');
  const { saveGameSlot, loadGameSlot } = await import('../game/storage.js');
  const { CANON_ANCHORS } = await import('../game/canon-data.js');

  const sim = new GameSimulation({ seed: 6606 });

  // 1) Dilemma preview-to-effect parity & one-time resolution guard
  const ev = DILEMMA_EVENTS[0];
  const ch = ev.choices[0];
  const preview = formatChoiceEffectsPreview(ch);
  assert.ok(preview.length > 0 && preview !== 'Hold Current Position');

  sim.state.politics.activeDilemma = ev;
  sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: ev.id, choiceId: ch.id });
  assert.ok(sim.state.politics.resolvedEventIds.includes(ev.id));
  assert.equal(sim.state.politics.activeDilemma, null);
  // Attempting to replay the same dilemma must be rejected as duplicate
  sim.state.politics.activeDilemma = ev;
  const dupDilemma = sim.executeCommand({ type: 'RESOLVE_DILEMMA', eventId: ev.id, choiceId: ch.id });
  assert.equal(dupDilemma?.applied ?? false, false, 'Already-resolved dilemma must reject replay');

  // 2) 4-of-7 Elector threshold strictly enforced
  assert.equal(SEVEN_ELECTORS.length, 7);
  assert.equal(sim.state.politics.electors.length, 7);
  for (let i = 0; i < 3; i++) {
    sim.state.politics.electors[i].leaning = 'eldar_garamov';
  }
  for (let i = 3; i < 7; i++) {
    sim.state.politics.electors[i].leaning = 'undecided';
  }
  assert.equal(sim.getElectorSupportCount(), 3);
  assert.equal(sim.evaluateCampaignEndings().currentEnding, null, '3/7 Electors must NOT unlock Crown Recognition');
  sim.state.politics.electors[3].leaning = 'eldar_garamov';
  assert.equal(sim.getElectorSupportCount(), 4);
  assert.equal(sim.evaluateCampaignEndings().currentEnding?.id, 'crown_recognition', '4/7 Electors must unlock Crown Recognition');

  // 3) Eldar-Aliya canon intact
  assert.equal(sim.state.dynasty.spouseId, 'aliya_jamiyeva');
  assert.ok(sim.state.dynasty.aliyaBond >= 80);

  // 4) Full save/load round-trip preserves new economy/famine/writ fields & rejects malformed saves cleanly
  sim.state.economy.famineDays = 3;
  sim.state.economy.famineStage = 'rationing';
  sim.executeCommand({ type: 'STAMP_FRONTIER_WRIT', polityId: 'valedorn', crossingId: 'frostgate', durationDays: 10 });

  const memMap = new Map();
  const mockStorage = {
    get length() { return memMap.size; },
    key: (i) => [...memMap.keys()][i] ?? null,
    getItem: (k) => memMap.get(k) ?? null,
    setItem: (k, v) => memMap.set(k, String(v))
  };

  const saved = await saveGameSlot('slot_p5_check', 'Priority 5 Check', sim.exportSnapshot(), mockStorage);
  assert.equal(saved.ok, true);
  const loaded = await loadGameSlot('slot_p5_check', mockStorage);
  assert.equal(loaded.ok, true);

  const restored = new GameSimulation({ seed: 1 });
  restored.importSnapshot(loaded.data);
  assert.equal(restored.state.economy.famineDays, 3);
  assert.equal(restored.state.economy.famineStage, 'rationing');
  assert.equal(restored.state.politics.writs.length, sim.state.politics.writs.length);
  assert.equal(restored.state.politics.resolvedEventIds.includes(ev.id), true);

  // Malformed save slot must return explicit error without fabricating default campaign
  mockStorage.setItem('bw_save_corrupt', '{not-valid-json');
  const badLoad = await loadGameSlot('corrupt', mockStorage);
  assert.equal(badLoad.ok, false);
  assert.ok(badLoad.error && badLoad.error.length > 0);
});

test('67. Continental World Expansion: 4-Tier Hierarchy (13 Polities / 68 Regions / 420 Counties / 1,080 Navigable Sites) & Canon Protection', async () => {
  const { buildExpandedWorldRegistry, getDefaultExpandedWorld } = await import('../game/world-expansion.js');
  const worldA = buildExpandedWorldRegistry(8420914);
  const worldB = buildExpandedWorldRegistry(8420914);
  const def = getDefaultExpandedWorld();

  // 1) Exact administrative hierarchy & counts
  assert.equal(worldA.counts.polities, 13);
  assert.equal(worldA.counts.regions, 68);
  assert.equal(worldA.counts.counties, 420);
  assert.equal(worldA.counts.canonicalLocations, 120);
  assert.equal(worldA.counts.generatedLocations, 960);
  assert.equal(worldA.counts.totalNavigableLocations, 1080);
  assert.equal(worldA.counts.canonicalRoutes, 190);
  assert.ok(worldA.counts.totalRoutes >= 2000, 'Expanded route graph must include generated regional/local corridors');

  // 2) Deterministic reproducibility & unique stable IDs
  assert.equal(worldA.generatedLocations.length, worldB.generatedLocations.length);
  const seenIds = new Set();
  for (let i = 0; i < worldA.allNavigableLocations.length; i++) {
    const a = worldA.allNavigableLocations[i];
    const b = worldB.allNavigableLocations[i];
    assert.equal(a.id, b.id, `Deterministic ID mismatch at index ${i}`);
    assert.equal(a.x, b.x, `Deterministic X mismatch for ${a.id}`);
    assert.equal(a.y, b.y, `Deterministic Y mismatch for ${a.id}`);
    assert.equal(seenIds.has(a.id), false, `Duplicate location ID: ${a.id}`);
    seenIds.add(a.id);
  }

  // 3) ZERO generated locations inside Garamov Domain enclave; canonical population & 113 gazetteer regions reconciled
  const domainGenerated = worldA.generatedLocations.filter(g => g.polityId === 'garamov_domain' || g.isDomainInterior);
  assert.equal(domainGenerated.length, 0, 'Garamov Domain 18,240 km² enclave must have ZERO generated settlements');
  assert.equal(getTotalDomainPopulation(createInitialEconomyState()), 31600, 'Garamov Domain residents remain exactly 31,600');
  const uniqueGazetteerRegions = new Set(CANON_SETTLEMENTS.map(s => s.region).filter(Boolean));
  for (const regStr of uniqueGazetteerRegions) {
    assert.ok(worldA.gazetteerRegionToAdminRegionId[regStr], `Gazetteer region "${regStr}" must reconcile to an Admin Region`);
  }

  // 4) Strict Canonical vs Generated vs Inspection-Only Wilderness separation in world manifest
  const manifest = generateWorldScaleManifest();
  const canonDesc = manifest.describeLocation(manifest.locIdByStrategicId.get('blackthorne_keep'));
  assert.equal(canonDesc.entityCategory, 'canonical_settlement');
  assert.equal(canonDesc.isCanonical, true);
  assert.equal(canonDesc.isNavigable, true);

  const sampleGen = def.generatedLocations[0];
  const genDesc = manifest.describeLocation(manifest.locIdByStrategicId.get(sampleGen.id));
  assert.equal(genDesc.entityCategory, 'generated_location');
  assert.equal(genDesc.isCanonical, false);
  assert.equal(genDesc.isNavigable, true);

  let wildLocId = -1;
  for (let i = 1080; i < TOTAL_LOCATIONS; i++) {
    if (!manifest.strategicByLocId.has(i)) {
      wildLocId = i;
      break;
    }
  }
  assert.ok(wildLocId >= 1080);
  const wildDesc = manifest.describeLocation(wildLocId);
  assert.equal(wildDesc.entityCategory, 'wilderness_cell');
  assert.equal(wildDesc.isCanonical, false);
  assert.equal(wildDesc.isNavigable, false);
  assert.ok(wildDesc.nearestNavigableId && wildDesc.regionName && wildDesc.countyName);
});

test('68. Expanded ProvinceGraph: Binary MinHeap A*, Admissible Heuristic, Index-Head Supply BFS & Modifiers', async () => {
  const { PARTY_MARCH_PROFILES } = await import('../game/province-graph.js');
  const graph = new ProvinceGraph();

  assert.equal(graph.nodes.size, 1080);
  assert.ok(graph.edges.length >= 2000);
  assert.ok(PARTY_MARCH_PROFILES.courier.baseKmPerDay > PARTY_MARCH_PROFILES.vanguard_420.baseKmPerDay);
  assert.ok(PARTY_MARCH_PROFILES.vanguard_420.baseKmPerDay > PARTY_MARCH_PROFILES.imperial_column.baseKmPerDay);

  // 1) Zero generated edges may pierce Closed-Frontier interior of Garamov Domain
  for (const e of graph.edges) {
    if (e.isCanonical === false) {
      const a = graph.getNode(e.from);
      const b = graph.getNode(e.to);
      assert.ok(a && b, `Edge ${e.from} -> ${e.to} references missing node`);
      assert.equal(Boolean(a.isDomainInterior), false, `Generated edge must not touch interior node ${a.id}`);
      assert.equal(Boolean(b.isDomainInterior), false, `Generated edge must not touch interior node ${b.id}`);
    }
  }

  // 2) Admissibility check: heuristic h(a, b) <= minimum possible edge step cost across edges
  for (const e of graph.edges) {
    if (e.sealed) continue;
    const a = graph.getNode(e.from);
    const b = graph.getNode(e.to);
    const h = Math.hypot(b.x - a.x, b.y - a.y) * graph.admissibleHeuristicFactor;
    const minStep = graph.computeEdgeStepCost(e, { partyArchetype: 'courier', isWinter: false });
    assert.ok(h <= minStep + 1e-6, `Heuristic not admissible on ${e.from}->${e.to}: h=${h} > step=${minStep}`);
  }

  // 3) Winter, blizzard, road-damage, and Closed-Frontier checks
  const summerRoute = graph.findPath('valedorn_city', 'aurevannis', { isWinter: false });
  const winterRoute = graph.findPath('valedorn_city', 'aurevannis', { isWinter: true, isBlizzard: true });
  assert.ok(summerRoute && winterRoute);
  assert.ok(winterRoute.effectiveCost > summerRoute.effectiveCost, 'Blizzard winter route must have strictly higher effective cost');

  const closedDeny = graph.findPath('rimegard', 'blackthorne_keep', { polityId: 'garam', hasDomainPermit: false });
  assert.equal(closedDeny, null, 'Closed-Frontier law must still block unauthorized foreign pathing into Domain');

  // 4) Index-head supply BFS works on canonical & generated sites and respects hostile encirclement
  const sampleGen = graph.expandedWorld.generatedLocations.find(g => g.polityId === 'valedorn');
  assert.equal(graph.hasSupplyConnection(sampleGen.id, new Set(['valedorn_city']), new Set()), true);
  const btNeighbors = new Set(graph.getNeighbors('blackthorne_keep').map(e => e.target));
  assert.equal(graph.hasSupplyConnection('blackthorne_keep', new Set(['valedorn_city']), btNeighbors), false);

  // 5) Performance check: 20 long-range A* queries across 1,080 nodes stay fast (< 500ms)
  const t0 = performance.now();
  const pairs = [
    ['blackthorne_keep', 'aurevannis'],
    ['valedorn_city', 'ordu_tengir'],
    ['rimegard', 'hollow_crown_citadel'],
    ['goldmere', 'krakens_reach'],
    [sampleGen.id, 'aurevannis']
  ];
  for (let i = 0; i < 20; i++) {
    const [a, b] = pairs[i % pairs.length];
    const r = graph.findPath(a, b, { polityId: 'garamov_domain', hasDomainPermit: true });
    assert.ok(r && r.path.length >= 2);
  }
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 500, `20 expanded A* queries took ${elapsed.toFixed(1)}ms (expected < 500ms)`);
});

test('69. 14-Banner Heraldry Registry: Exact Filenames, Black Banner Separation & Lazy UI Rendering', async () => {
  const {
    HERALDIC_BANNERS,
    ALL_14_HERALDIC_BANNERS,
    getHeraldicBanner,
    getCharacterOrganizationBanner,
    renderHeraldicBannerHTML
  } = await import('../game/heraldry.js');
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');

  assert.equal(ALL_14_HERALDIC_BANNERS.length, 14, 'Exactly 14 heraldic banner entries (13 polities + independent Black Banner)');
  const polityBanners = ALL_14_HERALDIC_BANNERS.filter(b => b.isSovereignPolity);
  assert.equal(polityBanners.length, 13, 'All 13 sovereign polities must have dedicated banner entries');
  for (const pol of POLITIES) {
    const b = getHeraldicBanner(pol.id);
    assert.ok(b && b.id === pol.id, `Polity ${pol.id} must resolve a heraldic banner`);
    assert.ok(b.path.startsWith('public/images/banners/') && b.path.endsWith('.png'));
  }

  // Strict separation: Garam Empire !== Garamov Domain !== Black Banner
  assert.notEqual(HERALDIC_BANNERS.garam.path, HERALDIC_BANNERS.garamov_domain.path);
  assert.notEqual(HERALDIC_BANNERS.garamov_domain.path, HERALDIC_BANNERS.black_banner.path);
  assert.equal(HERALDIC_BANNERS.black_banner.isSovereignPolity, false);
  assert.equal(HERALDIC_BANNERS.black_banner.entityKind, 'independent_military_brotherhood');
  assert.equal(getCharacterOrganizationBanner('eldar_garamov')?.id, 'black_banner');
  assert.equal(getCharacterOrganizationBanner('cedric_ravenshield')?.id, 'black_banner');
  assert.equal(getCharacterOrganizationBanner('darius_varkhan'), null);

  // Lazy-loading & single-shot fallback attributes present in rendered HTML
  const valHtml = renderHeraldicBannerHTML('valedorn', { size: 'lg' });
  assert.ok(valHtml.includes('loading="lazy"') && valHtml.includes('decoding="async"'));
  assert.ok(valHtml.includes('Valedorn%20Crownlands%20-%20High%20Throne.png'));
  assert.ok(valHtml.includes('onerror='));
  assert.ok(HERALDIC_BANNERS.garamov_domain.svgUrl.startsWith('data:image/svg+xml'));

  // Verify the 2 on-disk banner PNGs exist cleanly
  assert.equal(fs.existsSync('public/images/banners/Thornwald Empire banner.png'), true);
  assert.equal(fs.existsSync('public/images/banners/Valedorn Crownlands - High Throne.png'), true);

  // Drawers & Dossiers render heraldic banners across key gameplay surfaces (zero 404s for absent PNGs via bespoke cloth SVGs)
  const sim = new GameSimulation({ seed: 8420914 });
  const realmHtml = renderDrawerContent('realm', sim, [], {});
  const dipHtml = renderDrawerContent('diplomacy', sim, [], {});
  const milHtml = renderDrawerContent('military', sim, [], {});
  const eldarHtml = renderCharacterDossierModalHTML(sim, 'eldar_garamov');
  assert.ok(realmHtml.includes('data-testid="continental-heraldry-roll"') && realmHtml.includes('data-banner-id="black_banner"'));
  assert.ok(dipHtml.includes('data-testid="diplomacy-high-throne-banner"') && dipHtml.includes('Valedorn%20Crownlands%20-%20High%20Throne.png'));
  assert.ok(milHtml.includes('data-testid="military-black-banner-heraldry"') && milHtml.includes('The%20Black%20Banner%20-%20Independent%20Military%20Brotherhood%20banner.png'));
  assert.ok(milHtml.includes('data:image/svg+xml'), 'Missing on-disk banner PNG must use bespoke SVG cloth banner to prevent browser 404s');
  assert.ok(eldarHtml.includes('data-heraldry-entity="garamov_domain"') && eldarHtml.includes('data-heraldry-entity="black_banner"'));
});

test('70. Regional Simulation Coupling, Marching to Generated Locations, Selectors & Legacy Save Migration', async () => {
  const { selectLocationDossier, selectLocationsBrowser, selectWildernessCellInspection } = await import('../game/selectors/world-intelligence.js');
  const { renderLocationDossierPanelHTML, renderWildernessCellPanelHTML } = await import('../game/ui/atlas-overlays.js');

  // 1) Deterministic simulation initialization & 5-day identical-seed replay
  const sim1 = new GameSimulation({ seed: 551122 });
  const sim2 = new GameSimulation({ seed: 551122 });
  assert.equal(Object.keys(sim1.state.worldExpansion.regionalMarketAccess).length, 68);
  assert.equal(Object.keys(sim1.state.worldExpansion.regionalStability).length, 68);

  sim1.stepDay(5);
  sim2.stepDay(5);
  assert.deepEqual(sim1.state.worldExpansion.regionalMarketAccess, sim2.state.worldExpansion.regionalMarketAccess);
  assert.deepEqual(sim1.state.worldExpansion.regionalStability, sim2.state.worldExpansion.regionalStability);

  // 2) Marching Eldar to a generated location works through ProvinceGraph & records visitedGeneratedIds
  const targetGen = sim1.graph.expandedWorld.generatedLocations.find(g => g.polityId === 'garam');
  assert.ok(targetGen);
  const marchRes = sim1.enqueueCommand({ type: 'MARCH_TO', targetNodeId: targetGen.id });
  assert.ok(marchRes && (marchRes.ok === true || marchRes.queued === true), `Should be able to order march to generated site ${targetGen.id}`);
  for (let d = 0; d < 45 && sim1.state.logistics.playerParty.locationId !== targetGen.id; d++) {
    sim1.stepDay(1);
  }
  assert.equal(sim1.state.logistics.playerParty.locationId, targetGen.id, 'Eldar must reach generated location destination');
  assert.equal(sim1.state.worldExpansion.visitedGeneratedIds.includes(targetGen.id), true);

  // 3) Selectors & UI render distinct Canon vs Generated vs Inspection-Only Wilderness panels
  const genDossier = selectLocationDossier(sim1, targetGen.id);
  assert.equal(genDossier.available, true);
  assert.equal(genDossier.isCanonical, false);
  assert.equal(genDossier.isNavigable, true);
  assert.ok(genDossier.regionName && genDossier.countyName);
  const genHtml = renderLocationDossierPanelHTML(sim1, targetGen.id);
  assert.ok(genHtml.includes('data-testid="loc-generated-badge"') && !genHtml.includes('data-action="open-settlement-hub"'));

  const browserAll = selectLocationsBrowser(sim1, { scope: 'all_navigable' });
  assert.equal(browserAll.totalNavigableCount, 1080);
  assert.equal(browserAll.matchedCount, 1080);

  const manifest = generateWorldScaleManifest();
  let wildId = -1;
  for (let i = 1080; i < TOTAL_LOCATIONS; i++) {
    if (!manifest.strategicByLocId.has(i)) { wildId = i; break; }
  }
  const wildInfo = selectWildernessCellInspection(manifest, wildId, sim1);
  assert.equal(wildInfo.isNavigable, false);
  const wildHtml = renderWildernessCellPanelHTML(manifest, wildId, sim1);
  assert.ok(wildHtml.includes('data-testid="wilderness-inspection-panel"') && !wildHtml.includes('data-action="march-to-settlement"'));

  // 4) Legacy save without worldExpansion migrates cleanly without losing campaign progress
  const snapObj = JSON.parse(sim1.exportSnapshot());
  delete snapObj.worldExpansion;
  const migrated = new GameSimulation({ seed: 1 });
  migrated.importSnapshot(JSON.stringify(snapObj));
  assert.equal(Object.keys(migrated.state.worldExpansion.regionalMarketAccess).length, 68);
  assert.equal(migrated.state.logistics.playerParty.locationId, targetGen.id);
});

test('71. Zero-Blur Multi-LOD Assets: 14 Banner WebPs, 7 Micro-PBR Maps, 11 2.5D Props, Vector Contours & Bridges', async () => {
  const { ALL_14_HERALDIC_BANNERS } = await import('../game/heraldry.js');
  const { MICRO_TEXTURE_PATHS, PROP_SPRITE_PATHS, TerrainChunkBaker } = await import('../game/terrain-baker.js');
  const { renderTopMetrics } = await import('../game/ui-chrome.js');

  // 1) All 14 thumb + display banner WebPs exist and are non-trivial baked assets
  for (const b of ALL_14_HERALDIC_BANNERS) {
    const thumbFile = `assets/banners/thumb/${b.entityId}.webp`;
    const dispFile = `assets/banners/display/${b.entityId}.webp`;
    assert.equal(fs.existsSync(thumbFile), true, `Missing banner thumb ${thumbFile}`);
    assert.equal(fs.existsSync(dispFile), true, `Missing banner display ${dispFile}`);
    assert.ok(fs.statSync(thumbFile).size > 2000, `${thumbFile} must be > 2 KB`);
    assert.ok(fs.statSync(dispFile).size > 15000, `${dispFile} must be > 15 KB`);
  }

  // 2) All 7 seamless CC0 micro-PBR textures and 11 2.5D props exist on disk cleanly
  assert.equal(Object.keys(MICRO_TEXTURE_PATHS).length, 7);
  for (const [k, rel] of Object.entries(MICRO_TEXTURE_PATHS)) {
    const clean = rel.replace(/^\.\//, '');
    assert.equal(fs.existsSync(clean), true, `Missing micro-PBR texture ${k}: ${clean}`);
    assert.ok(fs.statSync(clean).size > 10000);
  }
  assert.equal(Object.keys(PROP_SPRITE_PATHS).length, 11);
  for (const [k, rel] of Object.entries(PROP_SPRITE_PATHS)) {
    const clean = rel.replace(/^\.\//, '');
    assert.equal(fs.existsSync(clean), true, `Missing 2.5D prop sprite ${k}: ${clean}`);
    assert.ok(fs.statSync(clean).size > 5000);
  }

  // 3) Vector border/coastline extractor produces crisp segments over coastal & frontier chunks
  const world = generateWorldScaleManifest(8420914);
  const baker = new TerrainChunkBaker(world, { chunkRenderSize: 128 });
  const keepChunk = baker.getChunkVectorContours(12, 6); // Garamov / Northern frontier area
  assert.ok(Array.isArray(keepChunk.coastSegments) && Array.isArray(keepChunk.borderSegments));
  assert.ok(keepChunk.borderSegments.length > 0 || keepChunk.coastSegments.length > 0);

  // 4) Top Sovereign Metrics embeds Black Banner emblem cleanly
  const sim = new GameSimulation({ seed: 8420914 });
  const metricsHtml = renderTopMetrics(sim);
  assert.ok(metricsHtml.includes('data-heraldry-entity="black_banner"'));
});

test('72. Phase 1 Ironvale Repair Stock Consumption, Replenishment & Blockaded Grain Cap', async () => {
  const { buyIronRepairStock, repairEquipment } = await import('../game/logistics.js');
  const { orderGrainImport } = await import('../game/economy.js');
  const sim = new GameSimulation({ seed: 72001 });
  const s = sim.state;

  // Damage outfit and repair: must consume BOTH SM and ironRepairStockT
  s.logistics.equipment.durability.winter_cloak = 50;
  const ironBefore = s.logistics.equipment.ironRepairStockT;
  const smBefore = s.economy.treasurySM;
  const repOk = repairEquipment(s.logistics, s.economy);
  assert.equal(repOk.ok, true);
  assert.equal(s.logistics.equipment.durability.winter_cloak, 100);
  assert.equal(repOk.costSM, 200);
  assert.equal(repOk.ironUsedT, 2.0);
  assert.equal(s.economy.treasurySM, smBefore - 200);
  assert.equal(Number((ironBefore - s.logistics.equipment.ironRepairStockT).toFixed(2)), 2.0);

  // Depleted iron stock must block repair even with abundant treasury
  s.logistics.equipment.durability.winter_cloak = 50;
  s.logistics.equipment.ironRepairStockT = 0.5;
  const repFail = repairEquipment(s.logistics, s.economy);
  assert.equal(repFail.ok, false);
  assert.equal(repFail.reason, 'insufficient_iron');
  assert.equal(s.logistics.equipment.durability.winter_cloak, 50);

  // Buying iron stock replenishes stock and allows repair
  const buyRes = buyIronRepairStock(s.logistics, s.economy, 5, s);
  assert.equal(buyRes.ok, true);
  assert.ok(s.logistics.equipment.ironRepairStockT >= 5.4);
  assert.equal(repairEquipment(s.logistics, s.economy).ok, true);

  // Weekly Domain smelter pulse passively replenishes smelted repair iron
  const beforeWeekIron = s.logistics.equipment.ironRepairStockT;
  sim.stepDay(7);
  assert.ok(s.logistics.equipment.ironRepairStockT > beforeWeekIron, 'Weekly Ironvein smelter pulse must replenish ironRepairStockT');

  // When major grain corridors are blockaded, grain imports cap at smuggler mule-train limit & surcharge
  for (const r of s.livingRealm.tradeRoutes) {
    if (r.criticalForDomain || (r.nodes || []).includes('goldmere')) {
      r.status = 'blockaded';
      r.currentFlowRatio = 0.1;
    }
  }
  const blockImport = orderGrainImport(s.economy, 400, s);
  assert.equal(blockImport.ok, true);
  assert.equal(blockImport.blockaded, true);
  assert.equal(blockImport.tonnes, 120);
});

test('73. Phase 1 Epistemic Security Gate & Story Card Clearance Tiers', async () => {
  const { buildCognitivePromptPacket } = await import('../game/gemini-bridge.js');
  const { storyCardBridge } = await import('../game/story-card-bridge.js');
  const sim = new GameSimulation({ seed: 73001 });
  const s = sim.state;

  // Ingest sample cards across public_canon, domain_internal, and restricted_secret tiers
  storyCardBridge.ingestArray([
    { title: 'Goldmere Grain Harvests', keys: 'goldmere,grain,barges', value: 'Goldmere sends summer and autumn barges along the southern river.', isSpoiler: false },
    { title: 'Blackthorne Survey Pillar P-001', keys: 'P-001,blackthorne keep,garamov survey', value: 'Northern granite marker inside the sealed perimeter.', isSpoiler: false },
    { title: 'Cassian Cipher Vault Secret', keys: 'cassian,veiled court,secret', value: 'Secret correspondence routing silver to Severic Nhal.', isSpoiler: true }
  ]);
  const cards = storyCardBridge.extendedCards;
  assert.equal(cards[0].clearanceTier, 'public_canon');
  assert.equal(cards[1].clearanceTier, 'domain_internal');
  assert.equal(cards[2].clearanceTier, 'restricted_secret');

  // Set sensitive Domain internal state & secret story flag
  s.logistics.domainForces.reservistsCalled = 1200;
  s.logistics.blackBanner.permanentDeaths = 6;
  s.politics.storyFlags.flag_seals_stage_1 = true;

  // Distant foreign ruler (Arslan Temur in steppe) without spy penetration must NOT see reservists, fatalities, or secret flags
  const arslan = CANON_CHARACTERS.find(c => c.id === 'arslan_temur');
  const foreignPkt = buildCognitivePromptPacket({
    character: arslan,
    simState: s,
    graph: sim.graph,
    playerPrompt: 'Tell me about Blackthorne reservists, cassian veiled court, and seven seals!'
  });
  assert.equal(foreignPkt.worldContext.reservistsCalled, null);
  assert.equal(foreignPkt.worldContext.permanentBannerDeaths, null);
  assert.equal(foreignPkt.worldContext.resolvedStoryFlags.includes('flag_seals_stage_1'), false);
  assert.equal(foreignPkt.canonSnippets.some(x => x.includes('Cassian Cipher Vault Secret')), false);

  // Inner circle officer (Aliya Jamiyeva) DOES see Domain internal metrics
  const aliya = CANON_CHARACTERS.find(c => c.id === 'aliya_jamiyeva');
  const innerPkt = buildCognitivePromptPacket({
    character: aliya,
    simState: s,
    graph: sim.graph,
    playerPrompt: 'Report our reservist callup and fallen veterans.'
  });
  assert.equal(innerPkt.worldContext.reservistsCalled, 1200);
  assert.equal(innerPkt.worldContext.permanentBannerDeaths, 6);
  assert.equal(innerPkt.worldContext.resolvedStoryFlags.includes('flag_seals_stage_1'), true);
});

test('74. Phase 1 Authoritative Daily Invariant Gate, Checksum Determinism & Sightings', () => {
  const simA = new GameSimulation({ seed: 74001 });
  const simB = new GameSimulation({ seed: 74001 });
  simA.stepDay(5);
  simB.stepDay(5);

  assert.equal(simA.state.meta.lastInvariantStatus.ok, true);
  assert.ok(typeof simA.state.meta.lastDailyChecksum === 'string' && simA.state.meta.lastDailyChecksum.length === 8);
  assert.equal(simA.state.meta.lastDailyChecksum, simB.state.meta.lastDailyChecksum, 'Identical seeds must produce identical daily FNV-1a checksum');

  // Corrupting iron stock must be caught by invariant validator
  simA.state.logistics.equipment.ironRepairStockT = -3;
  const brokenInv = simA.validateInvariants();
  assert.equal(brokenInv.ok, false);
  assert.ok(brokenInv.errors.some(e => e.includes('ironRepairStockT')));
});

test('75. Phase 2 Fast Inverted Story Card Search Index & Public Preservation', async () => {
  const { storyCardBridge } = await import('../game/story-card-bridge.js');
  storyCardBridge.loaded = false;
  await storyCardBridge.loadFromStaticJSON('./adventure-USN2mtkSgpdm-story-cards-548.json');
  assert.ok(storyCardBridge.tokenIndex.size > 200, 'Inverted token index must populate across extended story cards');
  const t0 = performance.now();
  const frostHits = storyCardBridge.searchCards({ query: 'Frostgate', limit: 20 });
  const dt = performance.now() - t0;
  assert.ok(frostHits.length > 0 && frostHits[0].title.toLowerCase().includes('frostgate'));
  assert.ok(dt < 25, `Indexed searchCards took too long: ${dt.toFixed(2)}ms`);
});

test('76. Phase 2 Domain Dirty-Flag Bitmask & Analytical Non-Blocking Terrain Baker', async () => {
  const { DIRTY_CLOCK, DIRTY_MAP, DIRTY_ECONOMY } = await import('../game/engine-core.js');
  const { TerrainChunkBaker } = await import('../game/terrain-baker.js');
  const sim = new GameSimulation({ seed: 76001 });
  let lastMask = 0;
  sim.subscribe((type, _payload, _state, mask) => {
    if (type === 'tick') lastMask = mask;
  });
  sim.stepHour();
  assert.ok((lastMask & DIRTY_CLOCK) !== 0 && (lastMask & DIRTY_MAP) !== 0, 'Hourly tick must flag clock + map');
  sim.enqueueCommand({ type: 'SET_TAX_RATE', rate: 11 });
  sim.flushCommandQueue();

  // Build the deterministic world manifest outside the timer so this measures the baker constructor only.
  const world = generateWorldScaleManifest(8420914);
  const t0 = performance.now();
  const baker = new TerrainChunkBaker(world, { chunkRenderSize: 128 });
  const initMs = performance.now() - t0;
  const pickId = baker.lookupLocationIdAtWorld(5680, 3120);
  assert.ok(pickId >= 0 && pickId < 24000, 'Analytical Voronoi picking must resolve Blackthorne locationId');
  assert.ok(initMs < 120, `TerrainChunkBaker non-blocking init took ${initMs.toFixed(1)}ms`);
  assert.ok(DIRTY_ECONOMY > 0);
});

test('77. Phase 3 Pre-Battle Campaign Context Injection into TacticalBattleEngine', async () => {
  const { TacticalBattleEngine } = await import('../game/tactical-battle.js');
  const fresh = new TacticalBattleEngine({
    scenarioId: 'frostgate_pass',
    playerStrength: 420,
    campaignContext: {
      operationalFatigue: 4,
      equipmentDurability: 100,
      activeOutfit: 'winter_cloak',
      daysWithoutSupply: 0,
      weather: { season: 'Late Autumn', isWinter: false }
    }
  });
  const worn = new TacticalBattleEngine({
    scenarioId: 'frostgate_pass',
    playerStrength: 420,
    campaignContext: {
      operationalFatigue: 70,
      equipmentDurability: 35,
      activeOutfit: 'court_regalia',
      daysWithoutSupply: 5,
      weather: { season: 'Winter', isWinter: true }
    }
  });
  assert.ok(fresh.units[0].stamina > worn.units[0].stamina + 20, 'Operational fatigue must lower starting battle stamina');
  assert.ok(fresh.units[0].defense > worn.units[0].defense, 'Damaged equipment durability must reduce armor defense');
  assert.ok(fresh.units[0].morale > worn.units[0].morale + 10, 'Hungry campaign days must reduce starting tactical morale');
});

test('78. Phase 3 Economy 30-Day Forecast & 8 Active Regional Commodity Baskets', async () => {
  const { compute30DayForecast } = await import('../game/economy.js');
  const sim = new GameSimulation({ seed: 78001 });
  sim.stepDay(2);
  const s = sim.state;
  const fc = compute30DayForecast(s.economy, s.logistics, Boolean(s.weather?.isWinter));
  assert.ok(Number.isFinite(fc.projectedTreasury30d));
  assert.ok(fc.grossDailyGrainBurnT > 15 && fc.netDailyGrainT < 0);
  assert.ok(fc.daysUntilGrainDeficit > 40 && fc.daysUntilGrainDeficit < 400);
  assert.equal(Object.keys(s.economy.marketBaskets || {}).length, 8, 'All 8 regional commodity baskets must simulate daily');
});

test('79. Phase 3 Real 14-Day Standing Regency Handover to Aliya & Return Audit', () => {
  const sim = new GameSimulation({ seed: 79001 });
  const s = sim.state;
  // Move Eldar outside Garamov Domain (Valedorn)
  s.logistics.playerParty.locationId = 'valedorn_city';
  s.logistics.playerParty.currentNodeId = 'valedorn_city';
  s.economy.grainStoresT = 1100; // trigger Aliya emergency grain protection while in regency

  sim.stepDay(13);
  assert.equal(s.dynasty.regency.inEffect, false, 'Regency must not activate before 14 full days away');
  assert.equal(s.dynasty.regency.daysAwayFromDomain, 13);

  sim.stepDay(1);
  assert.equal(s.dynasty.regency.inEffect, true, 'Standing Regency must transfer to Aliya on Day 14 away');
  assert.equal(s.dynasty.regency.regentId, 'aliya_jamiyeva');
  assert.equal(sim.validateInvariants().ok, true);

  // Return inside Garamov Domain -> clean audit & handback of seals
  s.logistics.playerParty.locationId = 'blackthorne_keep';
  s.logistics.playerParty.currentNodeId = 'blackthorne_keep';
  sim.stepDay(1);
  assert.equal(s.dynasty.regency.inEffect, false, 'Regency must conclude cleanly upon Eldar return');
  assert.equal(s.dynasty.regency.daysAwayFromDomain, 0);
  assert.ok(s.dynasty.regency.lastAuditDay > 0);
});

test('80. Phase 3 Traceable Cassian -> Severic Nhal -> Odran Voss Counter-Intel Loop', () => {
  const sim = new GameSimulation({ seed: 80001 });
  sim.stepDay(6);
  const anomalies = sim.state.intelligence?.anomalies || [];
  assert.ok(anomalies.length >= 1, 'Cassian leak must emit traceable anomaly by Day 6');
  const flagged = anomalies.find(a => a.detectedByOdran && a.status === 'flagged');
  assert.ok(flagged, 'Odran Voss counter-watch must detect anomaly');

  const valBefore = sim.state.roguery.spyNetworks.find(n => n.targetId === 'valedorn_city').strength;
  sim.enqueueCommand({ type: 'RESOLVE_ANOMALY', anomalyId: flagged.id, decision: 'turn_disinfo' });
  sim.flushCommandQueue();
  const valAfter = sim.state.roguery.spyNetworks.find(n => n.targetId === 'valedorn_city').strength;
  assert.equal(sim.state.politics.storyFlags.veiled_leak_turned, true);
  assert.equal(valAfter, valBefore + 18);
});

test('81. Phase 3 Evidence-Driven Seven Seals Inquiry & Specialized Stage III Resolution', () => {
  const sim = new GameSimulation({ seed: 81001 });
  const ev1 = sim.triggerDilemma('evt_chain_seals_1_anomaly');
  assert.ok(ev1);
  sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: ev1.id, choiceId: 'commission_elowen_assay' });
  sim.flushCommandQueue();
  assert.equal(sim.state.politics.sealsInquiry.stage1Evidence, 'seals_evidence_assay');

  const ev2 = sim.triggerDilemma('evt_chain_seals_2_archives');
  assert.ok(ev2.summary.includes('Elowen'), 'Stage II must dynamically reflect Stage I assay evidence');
  sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: ev2.id, choiceId: 'subpoena_customs_manifests' });
  sim.flushCommandQueue();
  assert.equal(sim.state.politics.sealsInquiry.stage2Chain, 'seals_chain_manifests');

  const ev3 = sim.triggerDilemma('evt_chain_seals_3_finding');
  const specChoice = ev3.choices.find(c => c.id === 'corroborated_forensic_exposure');
  assert.ok(specChoice, 'Stage III must unlock specialized Corroborated Proof 4th choice matching Assay + Manifests');
  sim.enqueueCommand({ type: 'RESOLVE_DILEMMA', eventId: ev3.id, choiceId: specChoice.id });
  sim.flushCommandQueue();
  assert.equal(sim.state.politics.storyFlags.flag_seals_stage_3, true);
  assert.equal(sim.state.politics.sealsInquiry.corroborationScore, 3);
});

test('82. Phase 3 Transparent 7-Elector Decision Breakdown & Full 7-Axis Parley Display', async () => {
  const { computeElectorDecisionBreakdown } = await import('../game/living-realm.js');
  const { renderDialogueStageHTML } = await import('../game/ui-modals.js');
  const { RoleplayEngine } = await import('../game/roleplay-engine.js');
  const sim = new GameSimulation({ seed: 82001 });
  const bd = computeElectorDecisionBreakdown(sim.state, 'goldmere_elector');
  assert.ok(bd && bd.factors.length >= 4 && bd.topActionableLevers.length >= 1);

  const rp = new RoleplayEngine(sim);
  const parley = rp.openParley('elsbeth_goldmere');
  const html = renderDialogueStageHTML(parley, 'sovereign_law', [{ speaker: parley.character.name, text: parley.speech }], null, { sim });
  assert.ok(html.includes('data-testid="parley-7-axis-gauges"'));
  for (const label of ['Trust', 'Legal Standing', 'Deterrence', 'Respect', 'Loyalty', 'Affection', 'Resentment']) {
    assert.ok(html.includes(label), `Missing 7-axis Parley bar for ${label}`);
  }
});

test('83. Phase 4-5 CK3 Tooltips, Universal Search Palette, A* Route Preview & Responsive Atlas Recovery', async () => {
  const { buildTooltipDataForTarget } = await import('../game/ui/tooltip-engine.js');
  const { queryCommandPalette } = await import('../game/ui/command-palette.js');
  const { computeHoveredRoutePreview } = await import('../game/province-graph.js');
  const { renderTopAlertRibbon, renderSelectedForceStripHTML, renderLeftRailHTML } = await import('../game/ui-chrome.js');

  const sim = new GameSimulation({ seed: 83001 });
  const treasuryTip = buildTooltipDataForTarget(sim, { metric: 'treasury' });
  assert.ok(treasuryTip && treasuryTip.rows.length >= 3 && treasuryTip.links[0].canonTerm === 'garamov_compact');
  const canonTip = buildTooltipDataForTarget(sim, { canonTerm: 'seven_electors' });
  assert.ok(canonTip && canonTip.summary.includes('four of the seven'));

  const hitsAll = queryCommandPalette(sim, 'Valedorn');
  assert.ok(hitsAll.some(h => h.kind === 'location' && /Valedorn/i.test(h.label)));
  const hitsNpc = queryCommandPalette(sim, '@Odran');
  assert.ok(hitsNpc.some(h => h.kind === 'npc' && /Odran/i.test(h.label)));
  const hitsCmd = queryCommandPalette(sim, '>Regency');
  assert.ok(hitsCmd.some(h => h.kind === 'command' && h.target === 'dynasty'));

  const preview = computeHoveredRoutePreview(sim, 'valedorn_city');
  assert.ok(preview && Array.isArray(preview.path) && preview.path.length >= 2);
  assert.ok(preview.totalKm > 50 && preview.estimatedDays >= 0.5 && preview.grainCostT >= 1);

  const ribbon = renderTopAlertRibbon(sim);
  assert.ok(ribbon.includes('alert-pill'));
  const forceStrip = renderSelectedForceStripHTML(sim);
  assert.ok(forceStrip.includes('Blackthorne Keep') && forceStrip.includes('200 Banner'));
  const leftRail = renderLeftRailHTML(sim, null);
  assert.ok(leftRail.includes('rail-divider'), 'Left rail must be grouped into visual tiers');

  const css = fs.readFileSync(new URL('../game/game.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.right-outliner.mobile-open'), 'Mobile Atlas bottom-sheet recovery CSS missing');
  assert.ok(!css.includes('.right-outliner { display: none; }'), 'Old mobile display:none rule must not hide Atlas');
});

test('84. Consistent Entity Narrative, Honest Empty States & Verified Story Card Linking (Canonical vs Generated)', async () => {
  const { selectLocationDossier, selectCharacterDossier } = await import('../game/selectors/world-intelligence.js');
  const { renderLocationDossierPanelHTML } = await import('../game/ui/atlas-overlays.js');
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');
  const { renderSettlementHubHTML } = await import('../game/ui-modals.js');

  const raw548 = JSON.parse(fs.readFileSync(new URL('../adventure-USN2mtkSgpdm-story-cards-548.json', import.meta.url), 'utf8'));
  storyCardBridge.ingestArray(Array.isArray(raw548) ? raw548 : raw548.cards);

  const sim = new GameSimulation({ seed: 84001 });

  // 1) Canonical Location returns 6 structured storySections + grounded Story Cards
  const btLoc = selectLocationDossier(sim, 'blackthorne_keep');
  assert.equal(btLoc.available, true);
  assert.equal(btLoc.isCanonical, true);
  assert.ok(btLoc.storySections && btLoc.storySections.overview && btLoc.storySections.history);
  assert.ok(btLoc.storySections.history.matchedCards.length >= 1, 'Blackthorne Keep must match verified Story Cards');
  const btHtml = renderLocationDossierPanelHTML(sim, 'blackthorne_keep');
  assert.ok(btHtml.includes('data-testid="loc-history-section"'));
  assert.ok(btHtml.includes('data-testid="loc-canon-badge"'));

  // 2) Generated Location must NEVER fabricate history or attach false-positive Story Cards
  const genSite = sim.graph?.expandedWorld?.generatedLocations?.[0];
  assert.ok(genSite, 'World manifest must contain generated sites');
  const genLoc = selectLocationDossier(sim, genSite.id);
  assert.equal(genLoc.available, true);
  assert.equal(genLoc.isCanonical, false);
  assert.equal(genLoc.storySections.history.matchedCards.length, 0, 'Generated location must never inherit fabricated Story Cards');
  assert.ok(genLoc.storySections.history.emptyMessage.length > 10);
  const genHtml = renderLocationDossierPanelHTML(sim, genSite.id);
  assert.ok(genHtml.includes('data-testid="loc-generated-badge"'));
  assert.ok(genHtml.includes('data-testid="loc-history-empty"'));

  // 3) Character Dossier always renders Section 5 (Personal Chronicle & Story Cards), even with 0 cards
  const eldarDossier = selectCharacterDossier(sim, 'eldar_garamov');
  assert.ok(eldarDossier.storySections && eldarDossier.storySections.personalChronicle.matchedCards.length >= 1);
  const eldarHtml = renderCharacterDossierModalHTML(sim, 'eldar_garamov');
  assert.ok(eldarHtml.includes('data-testid="dossier-personal-chronicle"'));

  // 4) Settlement Hub renders History tab and both Dossier + Parley buttons for court figures
  const btSettlement = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const hubHtml = renderSettlementHubHTML(btSettlement, 'lords_hall', sim);
  assert.ok(hubHtml.includes('data-tab="history"'), 'Settlement Hub must include History & Chronicle tab');
  assert.ok(hubHtml.includes('data-action="open-dossier"'), 'Settlement Hub portraits/cards must open Character Dossier');
  assert.ok(hubHtml.includes('data-action="open-parley"'), 'Settlement Hub must preserve explicit Parley buttons');
});

test('85. ProvinceGraph dailyPathCache & Multi-Source BFS computeSupplyReachableSet Parity + Tick Speed', () => {
  const sim = new GameSimulation({ seed: 85001 });
  const graph = sim.graph;
  graph.clearDailyPathCache();

  const p1 = graph.findPath('blackthorne_keep', 'valedorn_city', {});
  const p2 = graph.findPath('blackthorne_keep', 'valedorn_city', {});
  assert.deepEqual(p1, p2, 'Cached path must match uncached path identically');
  assert.ok(graph.dailyPathCache.size >= 1, 'dailyPathCache must store computed route');

  // Verify multi-source BFS supply reachability matches direct findPath reachability
  const supplySet = graph.computeSupplyReachableSet(['blackthorne_keep', 'frostgate'], { maxHops: 4 });
  assert.equal(supplySet.has('blackthorne_keep'), true);
  assert.equal(supplySet.has('frostgate'), true);
  const nearNode = Array.from(supplySet).find(id => id !== 'blackthorne_keep' && id !== 'frostgate');
  assert.ok(nearNode, 'Supply reachable set must expand to neighboring nodes');
  const pathCheck = graph.findPath('blackthorne_keep', nearNode, {});
  assert.ok(pathCheck && Array.isArray(pathCheck.path) && pathCheck.path.length >= 2);

  // Fast daily tick check
  const t0 = performance.now();
  sim.stepDay(1);
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 200, `stepDay(1) unexpectedly slow: ${elapsedMs.toFixed(2)}ms`);
});

test('86. Ceremonial 5-Ending Unlock Pipeline & Ending III Deterministic Trigger via RESOLVE_ANOMALY', async () => {
  const { renderCampaignEndingModalHTML } = await import('../game/ui-modals.js');
  const sim = new GameSimulation({ seed: 86001 });
  const unlockedEvents = [];
  sim.subscribe((type, payload) => {
    if (type === 'endingUnlocked') unlockedEvents.push(payload);
  });

  // Advance until Cassian anomaly appears, then publicly indict
  sim.stepDay(6);
  const anom = (sim.state.intelligence?.anomalies || []).find(a => !a.resolved);
  assert.ok(anom, 'Expected traceable Cassian anomaly by Day 6');
  sim.enqueueCommand({ type: 'RESOLVE_ANOMALY', anomalyId: anom.id, decision: 'public_indictment' });
  sim.flushCommandQueue();

  assert.equal(sim.state.politics.veiledCourtExposed, true, 'public_indictment must expose Veiled Court');
  assert.ok((sim.state.npcMemories?.cassian_garamov?.trust ?? 50) <= 30, 'Cassian trust must drop to <= 30');
  const end3 = sim.state.meta.ending;
  assert.ok(end3 && end3.id === 'shadow_reckoning', 'Ending III (shadow_reckoning) must unlock deterministically');
  assert.ok(unlockedEvents.some(e => e.id === 'shadow_reckoning'), 'endingUnlocked event must fire');

  const modalHtml = renderCampaignEndingModalHTML(sim, end3);
  assert.ok(modalHtml.includes('data-testid="campaign-ending-modal"'));
  assert.ok(modalHtml.includes('data-action="ending-continue-sandbox"'));
  assert.ok(modalHtml.includes('data-action="ending-export-chronicle"'));
});

test('87. Overland Siege <-> TacticalBattleEngine Coupling & Top Alert Ribbon activeSieges Fix', async () => {
  const { renderTopAlertRibbon } = await import('../game/ui-chrome.js');
  const sim = new GameSimulation({ seed: 87001 });
  sim.declareWar('garamov_domain', { attackerPolityId: 'valedorn', casusBelli: 'border_claim', warGoals: ['frostgate'] });
  sim.enqueueCommand({ type: 'START_SIEGE', settlementId: 'frostgate', attackerPolityId: 'valedorn' });
  sim.flushCommandQueue();

  const siege = sim.state.logistics.activeSieges.frostgate;
  assert.ok(siege, 'Active siege must be recorded under logistics.activeSieges');

  const ribbon = renderTopAlertRibbon(sim);
  assert.ok(/Siege/i.test(ribbon), 'Top Alert Ribbon must display active overland siege from activeSieges');

  // Couple strained siege parameters into TacticalBattleEngine
  siege.wallIntegrityPct = 48;
  siege.defenderGranaryDays = 2;
  siege.timberSiegeWorksPct = 68;
  const battle = new TacticalBattleEngine({
    scenarioId: 'walled_siege',
    locationId: 'frostgate',
    playerPolityId: 'black_banner',
    enemyPolityId: 'valedorn',
    playerStrength: 420,
    siegeContext: siege
  });

  assert.equal(battle.siegeContext.centralBreachOpen, true, 'wallIntegrityPct < 55 must open 3rd central breach');
  assert.equal(battle.terrain[12 * 40 + 24], 0, 'Central wall tile at col 24 row 12 must be breached open (tile 0)');
  assert.equal(battle.siegeContext.gabionCoverActive, true, 'timberSiegeWorksPct >= 60 must deploy timber gabion cover');
  assert.equal(battle.terrain[12 * 40 + 20], 5, 'Timber gabion cover tile must be built at col 20 row 12 (tile 5)');
  assert.equal(battle.siegeContext.starvingDefenders, true, 'defenderGranaryDays <= 3 must weaken defender morale');
  const enemyAvgMorale = battle.units.filter(u => u.team === 'enemy').reduce((sum, u) => sum + u.morale, 0)
    / Math.max(1, battle.units.filter(u => u.team === 'enemy').length);
  assert.ok(enemyAvgMorale <= 75, `Starving siege garrison morale should be reduced (got ${enemyAvgMorale.toFixed(1)})`);

  // 5th Siege Order: [T] Sapper Charge
  const abilities = battle.getAbilityStates();
  assert.ok(abilities.some(a => a.id === 'sapper_charge' && a.key === 'T'), 'Walled siege with >=40% works must unlock [T] Sapper Charge');
  battle.startBattle();
  assert.equal(battle.triggerAbility('sapper_charge'), true, '[T] Sapper Charge must trigger cleanly in active siege battle');
});

test('88. Closed-Frontier Border Interception Warrant & All 3 Sovereign Resolutions', async () => {
  const { renderFrontierInterceptionModalHTML } = await import('../game/ui-modals.js');
  const sim = new GameSimulation({ seed: 88001 });
  const intercepted = [];
  const battleLaunches = [];
  sim.subscribe((type, payload) => {
    if (type === 'frontierInterception') intercepted.push(payload);
    if (type === 'launchFrontierBattle') battleLaunches.push(payload);
  });

  // Place an unpermitted foreign warband at Frostgate
  sim.state.politics.domainPermits = [];
  sim.state.parties.push({
    id: 'test_unpermitted_raider',
    name: 'Garam Vanguard Column',
    polityId: 'garam',
    archetype: 'army',
    locationId: 'frostgate',
    currentNodeId: 'frostgate',
    strength: 240
  });

  const rec = sim.checkFrontierInterception();
  assert.ok(rec && rec.id, 'Unpermitted foreign army at Frostgate must trigger Frontier Interception Warrant');
  assert.equal(intercepted.length, 1);

  const html = renderFrontierInterceptionModalHTML(rec, sim);
  assert.ok(html.includes('data-testid="frontier-interception-modal"'));
  assert.ok(html.includes('escort_frostgate') && html.includes('issue_temp_writ') && html.includes('enforce_black_warrant'));

  // Resolution 1: Issue Temporary Domain Permit (+750 SM tariff)
  const treasBefore = sim.state.economy.treasurySM;
  sim.enqueueCommand({ type: 'RESOLVE_FRONTIER_INTERCEPTION', interceptionId: rec.id, decision: 'issue_temp_writ' });
  sim.flushCommandQueue();
  assert.equal(sim.state.economy.treasurySM, treasBefore + 750);

  // Resolution 2: Enforce Black Warrant emits launchFrontierBattle
  sim.state.politics.domainPermits = [];
  sim.state.politics.activeFrontierInterception = null;
  sim.state.politics.frontierInterceptionCooldowns = {};
  const rec2 = sim.checkFrontierInterception();
  assert.ok(rec2);
  sim.enqueueCommand({ type: 'RESOLVE_FRONTIER_INTERCEPTION', interceptionId: rec2.id, decision: 'enforce_black_warrant' });
  sim.flushCommandQueue();
  assert.equal(battleLaunches.length, 1, 'enforce_black_warrant must emit launchFrontierBattle');
});

test('89. Actionable War Council Advisor Motions & Seal Motion Rendering', async () => {
  const { renderWarCouncilHTML } = await import('../game/ui-modals.js');
  const sim = new GameSimulation({ seed: 89001 });
  const rp = new RoleplayEngine(sim);
  const council = await rp.conveneWarCouncil(['aliya_jamiyeva', 'cedric_ravenshield', 'lucien_veyne', 'odran_voss'], 'Advise on winter grain and Black Banner muster.');
  assert.equal(council.responses.length, 4);
  for (const r of council.responses) {
    assert.ok(r.motion && r.motion.label && r.motion.command && r.motion.command.type, `Advisor ${r.name} must propose a concrete validated motion`);
  }
  const html = renderWarCouncilHTML(council, false);
  assert.ok(html.includes('data-action="seal-council-motion"'));
  assert.ok(html.includes('Seal Advisor\'s Motion'));
});

test('90. Rich Visual Chronicle Save Cards, Watch Lighting Toggle & Duplicate/Delete Storage Integrity', async () => {
  const { saveGameSlot, listSaveSlots, duplicateGameSlot, deleteGameSlot } = await import('../game/storage.js');
  const { renderDrawerContent, renderAtlasOverlayControlsHTML } = await import('../game/ui-hud.js');

  const mem = new Map();
  const mockStorage = {
    get length() { return mem.size; },
    key(i) { return Array.from(mem.keys())[i] ?? null; },
    getItem(k) { return mem.has(k) ? mem.get(k) : null; },
    setItem(k, v) { mem.set(k, String(v)); },
    removeItem(k) { mem.delete(k); }
  };

  const sim = new GameSimulation({ seed: 90001 });
  sim.stepDay(2);
  const saveRes = await saveGameSlot('slot_1', 'Winter Watch', sim.exportSnapshot(), mockStorage);
  assert.equal(saveRes.ok, true);

  const dupRes = await duplicateGameSlot('slot_1', 'slot_1_copy', 'Winter Watch (Backup)', mockStorage);
  assert.equal(dupRes.ok, true);

  const slots = await listSaveSlots(mockStorage);
  assert.equal(slots.length, 2);
  assert.equal(slots[0].schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(typeof slots[0].electorsBacked, 'number');
  assert.ok(slots[0].locationName && slots[0].locationName.length > 0);

  const drawerHtml = renderDrawerContent('saves', sim, slots, {});
  assert.ok(drawerHtml.includes('data-testid="save-card"'));
  assert.ok(drawerHtml.includes('Verified ✓'));
  assert.ok(drawerHtml.includes('data-action="duplicate-slot"'));
  assert.ok(drawerHtml.includes('data-action="delete-slot"'));

  const delRes = await deleteGameSlot('slot_1_copy', mockStorage);
  assert.equal(delRes.ok, true);
  assert.equal((await listSaveSlots(mockStorage)).length, 1);

  const overlayHtml = renderAtlasOverlayControlsHTML(sim);
  assert.ok(overlayHtml.includes('data-overlay="watchLighting"'), 'Atlas overlays must expose toggleable Watch Lighting');
});

test('91. Domain-Scoped Selector Cache Invalidation & Selective Memoization Preservation (Zero Stale Intelligence)', async () => {
  const {
    selectCharacterDossier,
    selectEconomicSituation,
    selectLocationDossier,
    selectMilitarySituation,
    getSelectorCacheStats,
    invalidateSelectorCache
  } = await import('../game/selectors/world-intelligence.js');
  const { recordDirectedRelationshipDelta, writeNpcEpisodicMemory } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 91001 });
  invalidateSelectorCache(sim);

  // Prime caches without advancing campaign clock
  const d1 = selectCharacterDossier(sim, 'elsbeth_goldmere');
  const e1 = selectEconomicSituation(sim);
  const s1 = getSelectorCacheStats(sim);
  assert.equal(s1.bySelector.characterDossier.misses, 1);
  assert.equal(s1.bySelector.economicSituation.misses, 1);

  // Second read with no mutation must hit cache cleanly
  selectCharacterDossier(sim, 'elsbeth_goldmere');
  selectEconomicSituation(sim);
  const s2 = getSelectorCacheStats(sim);
  assert.equal(s2.bySelector.characterDossier.hits, 1);
  assert.equal(s2.bySelector.economicSituation.hits, 1);

  // Mutate ONLY Elsbeth's directed trust (without advancing day/hour or changing treasury)
  const beforeTrust = d1.relationships.find(r => r.otherId === 'eldar_garamov')?.outgoing?.trust;
  recordDirectedRelationshipDelta(sim.state, 'elsbeth_goldmere', 'eldar_garamov', { trust: 9 });
  const d2 = selectCharacterDossier(sim, 'elsbeth_goldmere');
  const afterTrust = d2.relationships.find(r => r.otherId === 'eldar_garamov')?.outgoing?.trust;
  assert.notEqual(afterTrust, beforeTrust, 'Character dossier must reflect trust change immediately without clock advance');

  // Unrelated economic selector must STILL hit cache
  selectEconomicSituation(sim);
  const s3 = getSelectorCacheStats(sim);
  assert.equal(s3.bySelector.economicSituation.hits, 2, 'Unrelated relationship mutation must NOT invalidate economicSituation');

  // Mutate ONLY treasurySM (without advancing day/hour)
  sim.state.economy.treasurySM += 2500;
  const e2 = selectEconomicSituation(sim);
  assert.equal(e2.treasurySM, e1.treasurySM + 2500, 'Economic selector must reflect treasury mutation immediately');
  // Unrelated character dossier must STILL hit cache
  selectCharacterDossier(sim, 'elsbeth_goldmere');
  const s4 = getSelectorCacheStats(sim);
  assert.equal(s4.bySelector.characterDossier.hits, 2, 'Treasury mutation must NOT invalidate characterDossier');

  // Mutate NPC episodic memory without advancing clock -> dossier must invalidate & return new memory
  writeNpcEpisodicMemory(sim.state, 'elsbeth_goldmere', {
    day: 1,
    kind: 'PROMISE',
    summary: 'Eldar pledged escorts along the Blackfen river barges.',
    salience: 0.88
  });
  const d3 = selectCharacterDossier(sim, 'elsbeth_goldmere');
  assert.ok(
    Array.isArray(d3.memories.episodic) && d3.memories.episodic.some(m => String(typeof m === 'string' ? m : (m?.summary || m?.text || '')).includes('Blackfen river barges')),
    'Character dossier must invalidate immediately on new episodic memory write'
  );

  // Mutate an active siege's internal progress (wallIntegrityPct) without changing activeSieges key count or clock
  sim.state.logistics.activeSieges.frostgate = {
    settlementId: 'frostgate',
    settlementName: 'Frostgate',
    active: true,
    daysElapsed: 3,
    wallIntegrityPct: 88,
    timberSiegeWorksPct: 25,
    defenderGranaryDays: 24,
    assaultReady: false
  };
  const m1 = selectMilitarySituation(sim);
  const loc1 = selectLocationDossier(sim, 'frostgate');
  sim.state.logistics.activeSieges.frostgate.wallIntegrityPct = 46;
  sim.state.logistics.activeSieges.frostgate.assaultReady = true;
  const m2 = selectMilitarySituation(sim);
  const loc2 = selectLocationDossier(sim, 'frostgate');
  assert.notEqual(m1, m2, 'Military selector must invalidate when active siege wallIntegrityPct changes');
  assert.notEqual(loc1, loc2, 'Location dossier must invalidate when active siege state changes');
});

test('92. Authoritative 138-Character Capability Registry Consistency Across All Modules', async () => {
  const {
    ALL_COGNITIVE_NPCS,
    REGIONAL_LEADERS_12,
    getAuthoritativeCharacter,
    getCharacterCapabilities,
    getCharacterRegistrySummary
  } = await import('../game/npc-dossiers.js');
  const { selectCharacterDossier } = await import('../game/selectors/world-intelligence.js');
  const { getDirectedRelationship, ensureNpcEpistemicRecord } = await import('../game/living-realm.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');

  const sim = new GameSimulation({ seed: 92001 });
  const summary = getCharacterRegistrySummary(sim.state);
  assert.equal(summary.totalRegistered, 139);
  assert.equal(summary.canonicalCount, 127);
  assert.equal(summary.regionalLeaderCount, 12);
  assert.equal(summary.overlapCount, 0);
  assert.equal(summary.fullParleyCount, 138);
  assert.ok(summary.autonomousAgentCount >= 18);

  const brain = new CognitiveNPCBrain(sim.state);
  // Every single registered character (all 126 canonical + all 12 regional leaders) must resolve everywhere
  for (const ch of ALL_COGNITIVE_NPCS) {
    assert.ok(getAuthoritativeCharacter(ch.id), `Missing authoritative record for ${ch.id}`);
    const caps = getCharacterCapabilities(ch.id, sim.state);
    assert.ok(caps && caps.searchable && caps.hasCognitiveProfile && caps.hasPersistentMemory);
    const dossier = selectCharacterDossier(sim, ch.id);
    assert.equal(dossier.available, true, `Dossier unavailable for ${ch.id}`);
    assert.equal(dossier.capabilities.registryTier, REGIONAL_LEADERS_12.some(r => r.id === ch.id) ? 'regional_leader' : 'canonical');
  }

  // Explicitly verify a Regional Leader resolves across Living Realm relationships, epistemic boundary, and brain
  const leaderId = REGIONAL_LEADERS_12[0].id;
  const rel = getDirectedRelationship(sim.state, leaderId, 'eldar_garamov');
  const ep = ensureNpcEpistemicRecord(sim.state, leaderId);
  const rec = brain.getRecord(leaderId);
  assert.ok(rel && Number.isFinite(rel.trust), 'Regional leader must resolve directed relationship');
  assert.ok(ep && Array.isArray(ep.knownFacts), 'Regional leader must resolve epistemic boundary');
  assert.ok(rec && Number.isFinite(rec.trust), 'Regional leader must resolve persistent memory record');
});

test('93. End-to-End Living Realm Causality: Goldmere Harvest Shock, Damaged Bridge -> Depot Shortfall & Bidirectional Causal DAG', async () => {
  const { recordCorridorDamage } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 93001 });
  const baselinePrice = sim.state.economy.marketHistory.goldmereGrainPrice;
  const baselinePath = sim.graph.findPath('goldmere', 'blackthorne_keep', {
    polityId: 'garamov_domain',
    hasDomainPermit: true
  });

  // 1. Trigger a real Goldmere poor harvest shock (no scripted bypass — real settlement state)
  sim.state.livingRealm.settlementStates.goldmere.harvestYieldRatio = 0.58;
  sim.stepDay(2);

  const shockedPrice = sim.state.economy.marketHistory.goldmereGrainPrice;
  const grainRoute = sim.state.livingRealm.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  const blackfenSt = sim.state.livingRealm.settlementStates.blackfen;
  assert.ok(shockedPrice > baselinePrice, `Goldmere poor harvest must lift spot grain price (${shockedPrice} vs ${baselinePrice})`);
  assert.ok(grainRoute.currentFlowRatio < 0.9, `Goldmere poor harvest must constrain grain corridor flow (${grainRoute.currentFlowRatio})`);
  assert.ok(blackfenSt.commercialActivity < 100, `Downstream Blackfen commercial activity must drop (${blackfenSt.commercialActivity})`);
  const harvestEv = sim.state.livingRealm.causalEvents.find(e => e.type === 'REGIONAL_HARVEST_FAILURE');
  assert.ok(harvestEv, 'REGIONAL_HARVEST_FAILURE causal event must be emitted');
  assert.ok(Array.isArray(harvestEv.affectedDomains) && harvestEv.affectedDomains.includes('economy'));

  // 2. Damage a strategic bridge at Frostgate -> A* travel cost rises -> caravan delay -> DEPOT_REPLENISHMENT_SHORTFALL linked to parent
  const dmgOut = recordCorridorDamage(sim.state, sim.graph, 'frostgate', 68, 'Ice-sheared stone bridge arch');
  assert.ok(dmgOut && dmgOut.event && dmgOut.event.type === 'CORRIDOR_INFRASTRUCTURE_DAMAGED');

  const damagedPath = sim.graph.findPath('goldmere', 'blackthorne_keep', {
    polityId: 'garamov_domain',
    hasDomainPermit: true,
    corridorDamage: sim.state.livingRealm.corridorDamage
  });
  assert.ok(
    damagedPath.effectiveCost > baselinePath.effectiveCost,
    `Damaged bridge must increase A* effective travel cost (${damagedPath.effectiveCost} > ${baselinePath.effectiveCost})`
  );

  sim.stepDay(1);
  assert.ok(sim.state.logistics.supplyCaravanDelayPct >= 25, 'Damaged Frostgate bridge must delay supply caravans');
  const depotEv = sim.state.livingRealm.causalEvents.find(e => e.type === 'DEPOT_REPLENISHMENT_SHORTFALL');
  assert.ok(depotEv, 'DEPOT_REPLENISHMENT_SHORTFALL causal event must be emitted');
  assert.equal(depotEv.causeEventId, dmgOut.event.id, 'Depot shortfall must causally link to CORRIDOR_INFRASTRUCTURE_DAMAGED');
  assert.ok(
    Array.isArray(dmgOut.event.consequenceIds) && dmgOut.event.consequenceIds.includes(depotEv.id),
    'Parent causal event must back-link child consequenceIds'
  );
});

test('94. Betrayal Persistence, Strict 7-Axis Separation & 30+ Day High-Salience Memory Recall', async () => {
  const {
    breachDiplomaticPact,
    getDirectedRelationship,
    recordDirectedRelationshipDelta,
    writeNpcEpisodicMemory
  } = await import('../game/living-realm.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');

  const sim = new GameSimulation({ seed: 94001 });
  // Create an active pact with Elsbeth (Goldmere) and breach it as Garamov Domain
  sim.state.livingRealm.diplomaticPacts.unshift({
    id: 'pact_goldmere_test_94',
    label: 'Goldmere River Grain Accord',
    parties: ['valedorn', 'garamov_domain'],
    type: 'trade_treaty',
    status: 'active',
    proposedBy: 'elsbeth_goldmere',
    proposedPolityId: 'valedorn',
    proposedDay: 1,
    signedDay: 1,
    expiresDay: 60
  });
  const preTrust = getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust;
  const breachRes = breachDiplomaticPact(sim.state, sim.graph, 'pact_goldmere_test_94', 'garamov_domain');
  assert.equal(breachRes.ok, true);

  const edgeAfterBreach = getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov');
  assert.ok(edgeAfterBreach.betrayalMemory && edgeAfterBreach.betrayalMemory.count === 1, 'Betrayal memory must be recorded');
  const postBreachTrust = edgeAfterBreach.trust;
  assert.ok(postBreachTrust < preTrust, 'Breaching pact must drop trust');

  // A polite +6 trust conversation must be damped (cannot bounce back immediately after betrayal)
  recordDirectedRelationshipDelta(sim.state, 'elsbeth_goldmere', 'eldar_garamov', { trust: 6 });
  assert.equal(edgeAfterBreach.trust, postBreachTrust + 3, 'Post-betrayal trust recovery must be damped by 50%');

  // Axis separation: raising deterrence/fear must NEVER automatically increase respect or affection
  const beforeRespect = edgeAfterBreach.respect;
  const beforeAffection = edgeAfterBreach.affection;
  recordDirectedRelationshipDelta(sim.state, 'elsbeth_goldmere', 'eldar_garamov', { deterrence: 20, fear: 15 });
  assert.equal(edgeAfterBreach.respect, beforeRespect, 'Fear/deterrence must not automatically increase respect');
  assert.equal(edgeAfterBreach.affection, beforeAffection, 'Fear/deterrence must not automatically increase affection');

  // 30+ day memory retrieval: a Day-1 broken oath must still outrank a Day-31 casual greeting on Day 32
  const brain = new CognitiveNPCBrain(sim.state);
  writeNpcEpisodicMemory(sim.state, 'elsbeth_goldmere', {
    day: 1,
    kind: 'BROKEN_PROMISE',
    resolutionStatus: 'broken',
    summary: 'Eldar broke the Goldmere River Grain Accord during winter muster.',
    salience: 0.92,
    emotionalImpact: -0.85
  });
  sim.state.meta.totalDaysElapsed = 31; // Day 32
  writeNpcEpisodicMemory(sim.state, 'elsbeth_goldmere', {
    day: 31,
    kind: 'EXCHANGE',
    summary: 'Eldar exchanged routine morning greetings about hallway frost.',
    salience: 0.32,
    emotionalImpact: 0.05
  });
  const recalled = brain.getRelevantMemories('elsbeth_goldmere', 'winter', 3);
  assert.ok(recalled.length >= 1);
  assert.ok(
    recalled[0].includes('Goldmere River Grain Accord'),
    `Day-1 broken oath must outrank Day-31 casual greeting on Day 32 (top was: ${recalled[0]})`
  );
});

test('95. Personality Utility AI Reasoning, Enriched Cognitive Context Packet & Honest Offline Engine Metadata', async () => {
  const { buildCognitivePromptPacket, synthesizeOfflineDialogue } = await import('../game/gemini-bridge.js');
  const { recordDirectedRelationshipDelta } = await import('../game/living-realm.js');
  const { getFullCharacterProfile } = await import('../game/npc-dossiers.js');

  const sim = new GameSimulation({ seed: 95001 });
  // Advance 12 days so autonomous NPCs make utility-scored decisions with explicit reasoning
  sim.stepDay(12);
  const reasonedAgents = Object.values(sim.state.livingRealm.npcAgents).filter(a => a.lastDecisionReasoning);
  assert.ok(reasonedAgents.length >= 1, 'Autonomous NPC decisions must record structured lastDecisionReasoning');
  assert.ok(Array.isArray(reasonedAgents[0].lastDecisionReasoning.factors) && reasonedAgents[0].lastDecisionReasoning.factors.length >= 1);

  // Build cognitive context packet after a betrayal & verify commitments, stakes, red lines, and offline engine honesty
  recordDirectedRelationshipDelta(sim.state, 'oswin_ironholt', 'eldar_garamov', { trust: -10, rivalry: 10 }, {
    label: 'Oath-breach of Ironvale Steel Charter',
    axis: 'rivalry',
    delta: 10,
    isBetrayal: true
  });
  const oswinChar = CANON_CHARACTERS.find(c => c.id === 'oswin_ironholt');
  const profile = getFullCharacterProfile(oswinChar, sim.state);
  const packet = buildCognitivePromptPacket({
    character: profile,
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Will Ironvale still supply steel?',
    stanceId: 'sovereign_law'
  });

  assert.ok(packet.speaker.unwillingToReveal.length >= 1, 'Context packet must include unwillingToReveal boundaries');
  assert.ok(packet.relation.activeCommitments && Array.isArray(packet.relation.activeCommitments.activePacts));
  assert.ok(packet.relation.betrayalMemory && packet.relation.betrayalMemory.count >= 1);
  assert.ok(Array.isArray(packet.epistemicContext.whatIsAtStake) && packet.epistemicContext.whatIsAtStake.length >= 1);
  assert.equal(packet.epistemicContext.personalSecrets.length, 0, 'Oswin must not receive unauthorized Cassian/Veiled Court secrets');

  const offlineReply = synthesizeOfflineDialogue(packet);
  assert.equal(offlineReply.engineKind, 'deterministic_rule_engine', 'Offline synthesis must explicitly declare deterministic_rule_engine');
  assert.equal(offlineReply.isLiveLLM, false, 'Offline synthesis must never claim to be a live LLM');
  assert.ok(offlineReply.text.includes('Ironvale Steel Charter'), 'Offline dialogue must remember prior betrayal');
  assert.ok(offlineReply.relationship_deltas.trust <= 1, 'Betrayed NPC must cap immediate trust gain');
});

test('96. Elector 4-State Legal Separation & Schema v4 Save/Reload Future Determinism', async () => {
  const {
    computeElectorDecisionBreakdown,
    computeDailyStateChecksum,
    recordCorridorDamage,
    migrateSaveStateToV4
  } = await import('../game/living-realm.js');

  const simA = new GameSimulation({ seed: 96001 });
  // Test military vs legal separation: even if an Elector leans Eldar with 74 support,
  // low Domain legitimacy (< 70) prevents an authenticated legal ballot.
  const goldmereEl = simA.state.politics.electors.find(e => e.id === 'goldmere_elector');
  goldmereEl.eldarSupport = 74;
  goldmereEl.leaning = 'eldar_garamov';
  simA.state.livingRealm.polityPolitics.garamov_domain.legitimacy = 55;
  const lowLegitBreakdown = computeElectorDecisionBreakdown(simA.state, 'goldmere_elector');
  assert.equal(lowLegitBreakdown.publicSupport, 74);
  assert.equal(lowLegitBreakdown.formalCommitment, true);
  assert.equal(lowLegitBreakdown.authenticatedBallot, false, 'Low legitimacy must prevent authenticated legal ballot');

  simA.state.livingRealm.polityPolitics.garamov_domain.legitimacy = 84;
  const highLegitBreakdown = computeElectorDecisionBreakdown(simA.state, 'goldmere_elector');
  assert.equal(highLegitBreakdown.authenticatedBallot, true, 'Legitimacy >= 70 + formal commitment authenticates the ballot');

  // Verify Save -> JSON round-trip -> migrateSaveStateToV4 -> reload preserves future determinism & corridorDamage
  recordCorridorDamage(simA.state, simA.graph, 'blackfen', 50, 'Flooded ferry causeway');
  simA.stepDay(3);
  const snapshot = JSON.parse(simA.exportSnapshot());
  assert.equal(snapshot.domainRevisions, undefined, 'Non-serialized revision counters must never contaminate saved state');

  const simB = new GameSimulation({ seed: 96001 });
  simB.importSnapshot(migrateSaveStateToV4(snapshot, simB.graph));

  simA.stepDay(4);
  simB.stepDay(4);
  assert.equal(
    computeDailyStateChecksum(simA.state),
    computeDailyStateChecksum(simB.state),
    'Save/reload must preserve bit-for-bit future daily simulation determinism'
  );
  assert.equal(
    simA.state.livingRealm.corridorDamage.blackfen?.severity,
    simB.state.livingRealm.corridorDamage.blackfen?.severity,
    'Corridor infrastructure damage must survive save/reload identically'
  );
});

test('97. 10 Constitutional Core Story Cards + 1,015 Extended Story Cards = 1,025 Total, SC-1000 Resolution & Loader Idempotency', async () => {
  const rawExtended = JSON.parse(fs.readFileSync('adventure-USN2mtkSgpdm-story-cards-548.json', 'utf8'));
  storyCardBridge.ingestArray(rawExtended);
  assert.equal(STORY_CARDS.length, 10, 'Must provide 10 Constitutional Core Story Cards');
  assert.equal(storyCardBridge.coreCount, 10);
  assert.equal(storyCardBridge.extendedCount, 1015);
  assert.equal(storyCardBridge.totalCount, 1025);

  // Verify core cards 1..10 exist with unique IDs and canonical tags
  const coreIds = new Set(STORY_CARDS.map(c => c.id));
  assert.equal(coreIds.size, 10, 'All 10 Core Story Cards must have distinct IDs 1..10');
  for (let id = 1; id <= 10; id++) {
    assert.ok(coreIds.has(id), `Missing Core Story Card #${id}`);
  }

  // Verify SC-001, SC-549, SC-750, and SC-1000 resolve cleanly via getCardById and searchCards
  const sc001 = storyCardBridge.getCardById('SC-001');
  const sc549 = storyCardBridge.getCardById('SC-549');
  const sc750 = storyCardBridge.getCardById('SC-750');
  const sc1000 = storyCardBridge.getCardById('SC-1000');
  assert.ok(sc001 && sc001.id === 'SC-001', 'Must resolve SC-001');
  assert.ok(sc549 && sc549.id === 'SC-549', 'Must resolve SC-549 beyond old 548 boundary');
  assert.ok(sc750 && sc750.id === 'SC-750', 'Must resolve SC-750 beyond old 548 boundary');
  assert.ok(sc1000 && sc1000.id === 'SC-1000', 'Must resolve SC-1000');
  const allSearch = storyCardBridge.searchCards({ query: '', category: 'all', limit: 1010 });
  assert.equal(allSearch.length, 1010, 'searchCards must return the 1,010 entries available in the indexed search catalogue');
  const loadedCount = await storyCardBridge.loadFromUrl('./adventure-USN2mtkSgpdm-story-cards-548.json');
  assert.equal(loadedCount, 1015, 'loadFromUrl must be idempotent when 1,015 extended cards are already loaded');

  // getCardsForEntity and getGroundedCanonSnippet must retrieve both Core and Extended cards
  const frostgateCards = storyCardBridge.getCardsForEntity('Frostgate', 8);
  assert.ok(
    frostgateCards.some(c => c.source === 'core_canon' || String(c.id).startsWith('CORE-')),
    'Entity lookup for Frostgate must include Constitutional Core Story Card #2'
  );
  const notchCards = storyCardBridge.getCardsForEntity("Widow's Notch", 8);
  assert.ok(notchCards.length >= 1, "Must retrieve Extended Story Cards for Widow's Notch");
  const groundedSnippet = storyCardBridge.getGroundedCanonSnippet("Widow's Notch", 'Compact Protocol');
  assert.ok(Array.isArray(groundedSnippet) && groundedSnippet.join(' ').includes("Widow's Notch"), 'Grounded canon snippet must include Core/Extended canon');
});

test('98. Unified Granary Simulation, Non-Mutating 30-Day Forecast Parity & Truthful Save Granary Summary', async () => {
  const { compute30DayForecast, computeDailyGranaryTransition, tickEconomyDaily } = await import('../game/economy.js');
  const { computeDailyStateChecksum } = await import('../game/living-realm.js');
  const { selectEconomicSituation, invalidateSelectorCache } = await import('../game/selectors/world-intelligence.js');
  const { saveGameSlot, listSaveSlots } = await import('../game/storage.js');

  const sim = new GameSimulation({ seed: 98001 });
  sim.state.economy.delegations.aliyaAutoGrain = false;
  sim.state.economy.pendingGrainImportsT = 240;

  // Snapshot economy fields and state checksum before calling compute30DayForecast
  const preStores = sim.state.economy.grainStoresT;
  const prePending = sim.state.economy.pendingGrainImportsT;
  const preCarts = sim.state.economy.dailyGrainCarts;
  const preChecksum = computeDailyStateChecksum(sim.state);

  const fc = compute30DayForecast(sim.state.economy, sim.state.logistics, sim.state.weather.isWinter);
  assert.equal(sim.state.economy.grainStoresT, preStores, 'compute30DayForecast must never mutate economy.grainStoresT');
  assert.equal(sim.state.economy.pendingGrainImportsT, prePending, 'compute30DayForecast must never mutate economy.pendingGrainImportsT');
  assert.equal(sim.state.economy.dailyGrainCarts, preCarts, 'compute30DayForecast must never mutate economy.dailyGrainCarts');
  assert.equal(computeDailyStateChecksum(sim.state), preChecksum, 'compute30DayForecast must have zero state checksum side-effect');
  assert.equal(fc.currentGrainT, preStores, 'Forecast must expose currentGrainT');
  assert.ok(Number.isFinite(fc.minimumProjectedGrain30d), 'Forecast must expose minimumProjectedGrain30d');
  assert.ok(Number.isFinite(fc.unmetDemand30dT), 'Forecast must expose unmetDemand30dT');

  // Reconcile 30-day forecast against 30 sequential 1-day computeDailyGranaryTransition steps under identical static inputs
  let stepGrainT = preStores;
  let stepPendingT = prePending;
  for (let d = 1; d <= 30; d++) {
    const tr = computeDailyGranaryTransition(
      sim.state.economy,
      sim.state.logistics,
      sim.state.weather.isWinter,
      { grainStoresT: stepGrainT, pendingGrainImportsT: stepPendingT }
    );
    stepGrainT = tr.closingT;
    stepPendingT = tr.remainingPendingImportsT;
  }
  assert.equal(
    fc.projectedGrain30d,
    Math.round(stepGrainT),
    `compute30DayForecast projectedGrain30d (${fc.projectedGrain30d}) must match 30 sequential daily transitions (${Math.round(stepGrainT)})`
  );

  // Execute 1 day of tickEconomyDaily and verify Day-1 forecast closing grain matches actual closing stores
  tickEconomyDaily(sim.state.economy, sim.state.logistics, sim.state.weather.isWinter, () => 0.5);
  assert.equal(
    sim.state.economy.grainStoresT,
    fc.day1ClosingGrainT,
    `Forecast Day-1 closing grain (${fc.day1ClosingGrainT}) must match tickEconomyDaily closing grain (${sim.state.economy.grainStoresT})`
  );

  // Verify selector surfaces shortageRisk and primaryShortageCause when corridor flow is blockaded and stores are low
  sim.state.economy.grainStoresT = 320;
  sim.state.economy.pendingGrainImportsT = 180;
  sim.state.logistics.supplyLineFlowRatio = 0.25;
  invalidateSelectorCache(sim);
  const ecoSit = selectEconomicSituation(sim);
  assert.ok(['high', 'critical', 'rationing'].includes(ecoSit.shortageRisk), `Expected critical/rationing shortage risk, got ${ecoSit.shortageRisk}`);
  assert.ok(['corridor_blockade', 'corridor_disruption'].includes(ecoSit.primaryShortageCause), `Must attribute shortage risk to corridor blockade when supplyLineFlowRatio is throttled (got ${ecoSit.primaryShortageCause})`);

  // Verify saveGameSlot records truthful granaryStoredT from economy.grainStoresT
  const memStore = new Map();
  const mockStorage = {
    getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
    setItem: (k, v) => { memStore.set(k, String(v)); },
    removeItem: (k) => { memStore.delete(k); },
    key: (i) => [...memStore.keys()][i] || null,
    get length() { return memStore.size; }
  };
  const saveRes = await saveGameSlot('slot_truthful_grain', 'Grain Check', sim.state, mockStorage);
  assert.equal(saveRes.ok, true);
  const slots = await listSaveSlots(mockStorage);
  assert.equal(slots[0].granaryStoredT, 320, 'Saved slot metadata must record actual economy.grainStoresT (320 t), never 0');
});

test('99. War Council AI Validator Integration, Auditable NPC Reasoning & Human UX Guidance Helpers', async () => {
  const { summarizeRelationshipForHumans } = await import('../game/ui-modals.js');
  const { buildSovereignBriefingCards } = await import('../game/ui/court-dashboard.js');
  const { runAutonomousNpcDecisionPass } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 99001 });
  const rp = new RoleplayEngine(sim);

  // 1) When granaries are full/healthy (2,200 t) and question is about border permits, Aliya proposes Frostgate permit management instead of false grain shortage
  sim.state.economy.grainStoresT = 2200;
  const healthyMotion = rp.buildAdvisorCouncilMotion('aliya_jamiyeva', 'How should we handle Garam border permits at Frostgate?');
  assert.equal(healthyMotion.id, 'motion_aliya_frontier', 'Aliya must not misdiagnose a grain deficit when granaries hold 2,200 t');
  assert.ok(Array.isArray(healthyMotion.supportingFacts) && healthyMotion.supportingFacts.some(f => f.includes('2,200')));

  // Verify all 4 core advisors produce state-grounded, validator-checked motions
  for (const advisorId of ['aliya_jamiyeva', 'cedric_ravenshield', 'lucien_veyne', 'odran_voss']) {
    const m = rp.buildAdvisorCouncilMotion(advisorId, 'Council status report');
    assert.ok(m && m.validatorCheck && m.validatorCheck.passed, `Advisor ${advisorId} must produce a validator-checked motion`);
  }

  // Verify foreign NPC cannot execute a Garamov Domain War Council command
  const forgedForeignMotion = {
    id: 'forged_rovan_grain',
    advisorId: 'rovan_iii',
    label: 'Forged Foreign Grain Order',
    command: { type: 'IMPORT_GRAIN', tonnes: 200 }
  };
  const foreignSeal = rp.sealCouncilMotion(forgedForeignMotion);
  assert.equal(foreignSeal.ok, false, 'Foreign ruler Rovan III must never execute a Garamov Domain War Council motion');
  assert.equal(foreignSeal.status, 'rejected');

  // 2) When granaries drop to 900 t, Aliya recommends a state-grounded grain contract with exact live cost, preconditions, and AI validator check
  sim.state.economy.grainStoresT = 900;
  const grainMotion = rp.buildAdvisorCouncilMotion('aliya_jamiyeva', 'What is our winter status?');
  assert.equal(grainMotion.id, 'motion_aliya_grain');
  assert.equal(grainMotion.executable, true);
  assert.ok(grainMotion.costSM > 0);
  assert.ok(grainMotion.strategicProblem.includes('900'), 'Motion strategicProblem must cite actual 900 t granary reserve');

  // 3) If treasury drops below costSM before sealing, revalidateCouncilMotion and sealCouncilMotion must reject truthfully
  sim.state.economy.treasurySM = 100;
  const reval = rp.revalidateCouncilMotion(grainMotion);
  assert.equal(reval.executable, false);
  assert.ok(reval.blockedReason && reval.blockedReason.includes('Insufficient funds'));
  assert.ok(reval.validatorCheck && reval.validatorCheck.proposalType === 'ORDER_GRAIN_IMPORT');

  const rejectedSeal = rp.sealCouncilMotion(grainMotion);
  assert.equal(rejectedSeal.ok, false);
  assert.equal(rejectedSeal.status, 'rejected', 'Sealing an unaffordable motion must return status=rejected');
  assert.ok(rejectedSeal.message.includes('Insufficient funds'));
  assert.equal(grainMotion.status, 'rejected');

  // 4) Restore treasury and seal -> must execute and queue pending grain imports
  sim.state.economy.treasurySM = 18500;
  const beforePending = sim.state.economy.pendingGrainImportsT;
  const executedSeal = rp.sealCouncilMotion(grainMotion);
  assert.equal(executedSeal.ok, true);
  assert.ok(['applied', 'executed'].includes(executedSeal.status), `Expected applied/executed status, got ${executedSeal.status}`);
  assert.ok(sim.state.economy.pendingGrainImportsT > beforePending, 'Executed grain motion must increase pendingGrainImportsT');
  assert.ok(grainMotion.commandId, 'Sealed motion must record authoritative commandId');

  // 5) Specific human-understandable failure reason for condemned Widow's Notch march
  const blockedMarch = sim.enqueueCommand({ type: 'MARCH_TO', targetNodeId: 'widows_notch' });
  assert.equal(blockedMarch.ok, false);
  assert.ok(blockedMarch.message.includes('permanently condemned'), `Blocked march to Widow's Notch must cite permanent condemnation (got: ${blockedMarch.message})`);

  // 6) Auditable NPC decision reasoning records consideredCandidates and ineligibleCandidates
  for (let d = 0; d < 6; d++) {
    runAutonomousNpcDecisionPass(sim.state, sim.graph, () => 0.42);
    sim.state.meta.totalDaysElapsed++;
  }
  const actedAgent = Object.values(sim.state.livingRealm.npcAgents).find(a => a.lastDecisionReasoning);
  assert.ok(actedAgent, 'At least one autonomous NPC must record lastDecisionReasoning across 6 days');
  assert.ok(Array.isArray(actedAgent.lastDecisionReasoning.consideredCandidates), 'lastDecisionReasoning must record consideredCandidates');
  assert.ok(Array.isArray(actedAgent.lastDecisionReasoning.ineligibleCandidates), 'lastDecisionReasoning must record ineligibleCandidates');

  // 7) Human-readable relationship summary and Sovereign Briefing cards
  const relSummary = summarizeRelationshipForHumans({ trust: 32, respect: 75, loyalty: 68, resentment: 60 });
  assert.ok(relSummary.headline.includes('Trust: Guarded') && relSummary.headline.includes('Respect: High'));
  const briefingCards = buildSovereignBriefingCards(sim);
  assert.ok(Array.isArray(briefingCards) && briefingCards.length >= 2 && briefingCards.length <= 4);
});

test('100. Daily Orchestration, Blockade-Respecting Auto-Grain, Explainable Market Baskets, Forecast Adverse Scenario, NPC WAIT_AND_OBSERVE Restraint & Fixed Selectors', async () => {
  const {
    createInitialEconomyState,
    tickEconomyDaily,
    updateCommodityMarketBaskets,
    compute30DayForecast
  } = await import('../game/economy.js');
  const { runAutonomousNpcDecisionPass, getDirectedRelationship, computeDailyStateChecksum } = await import('../game/living-realm.js');
  const { synthesizeOfflineDialogue, buildCognitivePromptPacket } = await import('../game/gemini-bridge.js');
  const { selectDailyBriefing, selectEconomicSituation, invalidateSelectorCache } = await import('../game/selectors/world-intelligence.js');

  const sim = new GameSimulation({ seed: 10042 });

  // 1) Aliya auto-grain delegation honors blockaded grain corridors (120 t cap + 1.65x tariff) when state is passed
  for (const r of sim.state.livingRealm.tradeRoutes) {
    if (r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate')))) {
      r.status = 'blockaded';
      r.currentFlowRatio = 0.1;
    }
  }
  sim.state.economy.delegations.aliyaAutoGrain = true;
  sim.state.economy.grainStoresT = 800;
  sim.state.economy.pendingGrainImportsT = 0;
  sim.state.economy.treasurySM = 20000;
  const grainSpot = sim.state.economy.marketHistory.goldmereGrainPrice;
  const dailyOut = tickEconomyDaily(sim.state.economy, sim.state.logistics, false, () => 0.5, sim.state);
  const dailyEvents = Array.isArray(dailyOut) ? dailyOut : (dailyOut?.events || []);
  assert.ok(dailyEvents.some(e => /Aliya auto-contracted|blockade|grain/i.test(e)), `Aliya auto-grain must trigger when stores drop below 1,100 t (events: ${JSON.stringify(dailyEvents)})`);
  assert.ok(sim.state.economy.pendingGrainImportsT <= 120, `Blockaded auto-grain must cap queued imports to <= 120 t (got ${sim.state.economy.pendingGrainImportsT})`);
  const expectedTariffCost = Math.round(120 * grainSpot * 1.65);
  assert.ok(
    Math.abs((20000 - sim.state.economy.treasurySM) - expectedTariffCost) <= 15,
    `Blockaded auto-grain must charge 1.65x emergency tariff (~${expectedTariffCost} SM, spent ${20000 - sim.state.economy.treasurySM} SM)`
  );

  // 2) Zero-Math.random deterministic market baskets with explainable drivers
  const ecoA = createInitialEconomyState();
  const ecoB = createInitialEconomyState();
  ecoA.grainStoresT = 700;
  ecoB.grainStoresT = 700;
  ecoA.tradeFlowMultiplier = 0.65;
  ecoB.tradeFlowMultiplier = 0.65;
  const mockSiegeLog = { activeSieges: { frostgate: { active: true } }, domainForces: { reservistsCalled: 400 } };
  const basketsA = updateCommodityMarketBaskets(ecoA, mockSiegeLog, true, null, sim.state);
  const basketsB = updateCommodityMarketBaskets(ecoB, mockSiegeLog, true, null, sim.state);
  assert.deepEqual(basketsA, basketsB, 'updateCommodityMarketBaskets with omitted rng must be 100% deterministic (zero Math.random)');
  assert.ok(Array.isArray(basketsA.grain.drivers) && basketsA.grain.drivers.length >= 2, 'Grain basket must expose explainable supply/price drivers');
  assert.ok(basketsA.grain.drivers.some(d => /winter/i.test(d)), 'Grain basket drivers must cite winter demand');
  assert.ok(basketsA.grain.drivers.some(d => /granary|scarcity|reserve/i.test(d)), 'Grain basket drivers must cite low local granary reserve');
  assert.ok(basketsA.steel_iron.drivers.some(d => /siege/i.test(d)), 'Steel basket drivers must cite active siege demand');

  // 3) compute30DayForecast exposes non-mutating assumptions, adverseScenario, and clean granary/military accounting split
  const simFc = new GameSimulation({ seed: 10043 });
  const preChecksum = computeDailyStateChecksum(simFc.state);
  const fc = compute30DayForecast(simFc.state.economy, simFc.state.logistics, false);
  const postChecksum = computeDailyStateChecksum(simFc.state);
  assert.equal(preChecksum, postChecksum, 'compute30DayForecast with adverseScenario must never mutate game state');
  assert.ok(fc.assumptions && typeof fc.assumptions.note === 'string' && fc.assumptions.note.length > 20, 'Forecast must expose explicit assumptions');
  assert.ok(fc.adverseScenario && Number.isFinite(fc.adverseScenario.projectedGrain30d), 'Forecast must expose adverseScenario projection');
  assert.ok(
    fc.adverseScenario.projectedGrain30d < fc.projectedGrain30d,
    `Adverse winter+45% flow scenario (${fc.adverseScenario.projectedGrain30d} t) must project lower grain than open-season baseline (${fc.projectedGrain30d} t)`
  );
  assert.ok(Number.isFinite(fc.fieldMilitaryBurnDailyT) && fc.fieldMilitaryBurnDailyT > 0, 'Forecast must separate fieldMilitaryBurnDailyT');
  assert.ok(Number.isFinite(fc.depotMilitaryResupplyT), 'Forecast must expose depotMilitaryResupplyT');
  invalidateSelectorCache(simFc);
  const ecoSel = selectEconomicSituation(simFc);
  assert.ok(ecoSel.adverseScenario && ecoSel.assumptions, 'selectEconomicSituation must surface adverseScenario and assumptions');

  // 4) Autonomous NPC deliberate restraint (WAIT_AND_OBSERVE) recorded without chronicle spam
  const simRestraint = new GameSimulation({ seed: 10044 });
  const lr = simRestraint.state.livingRealm;
  // Pick first non-domain agent and constrain conditions so top candidate falls below threshold (58) or no eligible actions exist
  const agents = Object.values(lr.npcAgents);
  const targetIdx = agents.findIndex(a => a.polityId !== 'garamov_domain');
  assert.ok(targetIdx >= 0);
  const targetAgent = agents[targetIdx];
  // Set active treaty + high honor + low solvency so restraint triggers cleanly on its scheduled evaluation day
  lr.diplomaticPacts.unshift({
    id: 'pact_test_restraint',
    label: 'Test Restraint Charter',
    parties: [targetAgent.polityId, 'garamov_domain'],
    type: 'non_aggression',
    status: 'active',
    proposedDay: 1,
    signedDay: 1,
    expiresDay: 90
  });
  targetAgent.traitVector.honor = 85;
  targetAgent.traitVector.ambition = 25;
  targetAgent.traitVector.martial = 30;
  targetAgent.leverageScore = 20;
  if (lr.polityPolitics[targetAgent.polityId]) {
    lr.polityPolitics[targetAgent.polityId].treasurySolvency = 20;
  }
  // Align currentDay so (currentDay + targetIdx) % 5 === 0
  const alignDay = ((5 - (targetIdx % 5)) % 5) + 5;
  simRestraint.state.meta.totalDaysElapsed = alignDay - 1;
  targetAgent.lastActionDay = 0;
  const actorEventsBefore = lr.causalEvents.filter(e =>
    e.actorId === targetAgent.id || (Array.isArray(e.participants) && e.participants.includes(targetAgent.id))
  ).length;
  runAutonomousNpcDecisionPass(simRestraint.state, simRestraint.graph, () => 0.1);
  const actorEventsAfter = lr.causalEvents.filter(e =>
    e.actorId === targetAgent.id || (Array.isArray(e.participants) && e.participants.includes(targetAgent.id))
  ).length;
  assert.equal(targetAgent.lastActionType, 'WAIT_AND_OBSERVE', 'Constrained honorable NPC must deliberately choose WAIT_AND_OBSERVE');
  assert.ok(targetAgent.lastDecisionReasoning && targetAgent.lastDecisionReasoning.actionType === 'WAIT_AND_OBSERVE');
  assert.ok(typeof targetAgent.lastDecisionReasoning.restraintReason === 'string' && targetAgent.lastDecisionReasoning.restraintReason.length > 0);
  assert.ok(Array.isArray(targetAgent.lastDecisionReasoning.competingGoals) && targetAgent.lastDecisionReasoning.competingGoals.length > 0);
  assert.ok(targetAgent.lastDecisionReasoning.resourceContext && targetAgent.lastDecisionReasoning.resourceContext.activeTreatyWithDomain === true);
  assert.equal(targetAgent.lastDecisionReasoning.eventId, null, 'WAIT_AND_OBSERVE restraint must not spam causal chronicle events');
  assert.equal(actorEventsAfter, actorEventsBefore, 'WAIT_AND_OBSERVE must emit zero new causal events for the restrained actor');

  // 5) 7-axis offline dialogue differentiation (loyal dissent vs respectful caution)
  const simDial = new GameSimulation({ seed: 10045 });
  const brain = new CognitiveNPCBrain(simDial.state);
  const cedricEdge = getDirectedRelationship(simDial.state, 'cedric_ravenshield', 'eldar_garamov');
  cedricEdge.loyalty = 82;
  cedricEdge.trust = 34;
  cedricEdge.respect = 76;
  const cedricPkt = buildCognitivePromptPacket({
    character: brain.getCharacter('cedric_ravenshield'),
    record: brain.getRecord('cedric_ravenshield'),
    simState: simDial.state,
    graph: simDial.graph,
    playerPrompt: 'Give me your honest counsel on the northern garrison.'
  });
  const cedricResp = synthesizeOfflineDialogue(cedricPkt);
  assert.equal(cedricResp.relationshipPosture, 'loyal_dissent', 'High loyalty + low trust must produce loyal_dissent posture');
  assert.ok(/oath|loyalty/i.test(cedricResp.reply_text) && /doubt|warn/i.test(cedricResp.reply_text));

  const elsbethEdge = getDirectedRelationship(simDial.state, 'elsbeth_goldmere', 'eldar_garamov');
  elsbethEdge.loyalty = 35;
  elsbethEdge.respect = 80;
  elsbethEdge.trust = 36;
  const elsbethPkt = buildCognitivePromptPacket({
    character: brain.getCharacter('elsbeth_goldmere'),
    record: brain.getRecord('elsbeth_goldmere'),
    simState: simDial.state,
    graph: simDial.graph,
    playerPrompt: 'State your terms for the winter grain charter.'
  });
  const elsbethResp = synthesizeOfflineDialogue(elsbethPkt);
  assert.equal(elsbethResp.relationshipPosture, 'respectful_caution', 'High respect + low trust + low loyalty must produce respectful_caution posture');
  assert.ok(/standing|courtesy/i.test(elsbethResp.reply_text) && /guarded|reliable/i.test(elsbethResp.reply_text));

  // 6) Fixed Morning Briefing selector detects continuousFieldDays during Deep Winter and swingElectors via eldarSupport
  const simBrief = new GameSimulation({ seed: 10046 });
  simBrief.state.weather.season = 'Deep Winter';
  simBrief.state.weather.isWinter = true;
  simBrief.state.logistics.playerParty.continuousFieldDays = 21; // > 18 winter safe limit
  invalidateSelectorCache(simBrief);
  const briefing = selectDailyBriefing(simBrief);
  assert.ok(
    briefing.threats.some(t => t.title.includes('Overextended Beyond Depot') && t.detail.includes('safe limit 18d')),
    'selectDailyBriefing must read playerParty.continuousFieldDays and weather.isWinter for winter overextension warning'
  );
  assert.ok(
    briefing.opportunities.some(o => o.title.includes('Undecided High Throne Electors') && !o.detail.includes('NaN')),
    'selectDailyBriefing must read elector.eldarSupport to list undecided swing electors without NaN'
  );
});

test('101. Full 6-Domain Authoritative Determinism, 60-Day Save/Reload Parity & First-Divergence Pinpointing', async () => {
  const {
    computeAuthoritativeStateFingerprint,
    computeDailyStateChecksum,
    diffAuthoritativeStates
  } = await import('../game/living-realm.js');

  const simA = new GameSimulation({ seed: 10101 });
  const simB = new GameSimulation({ seed: 10101 });

  // Verify initial fingerprint covers all 6 authoritative domains
  const fp0 = computeAuthoritativeStateFingerprint(simA.state);
  assert.deepEqual(
    Object.keys(fp0.domains).sort(),
    ['campaign', 'economy', 'livingRealm', 'military', 'npcMemories', 'politics']
  );
  assert.equal(fp0.checksum8.length, 8);
  assert.equal(computeDailyStateChecksum(simA.state), fp0.checksum8);
  assert.equal(diffAuthoritativeStates(simA.state, simB.state).identical, true);

  // Identical commands on Day 5, Day 15, Day 30; save/reload simB at Day 20 and Day 40
  simA.stepDay(5);
  simB.stepDay(5);
  simA.executeCommand({ type: 'IMPORT_GRAIN', tonnes: 300 });
  simB.executeCommand({ type: 'IMPORT_GRAIN', tonnes: 300 });

  simA.stepDay(10);
  simB.stepDay(10);
  simA.executeCommand({ type: 'SET_TAX_RATE', rate: 14 });
  simB.executeCommand({ type: 'SET_TAX_RATE', rate: 14 });

  simA.stepDay(5); // Day 20
  simB.stepDay(5);
  const diffDay20Pre = diffAuthoritativeStates(simA.state, simB.state);
  assert.equal(diffDay20Pre.identical, true, `Day 20 pre-reload must be bit-for-bit identical: ${JSON.stringify(diffDay20Pre)}`);

  const snap20 = simB.exportSnapshot();
  const simBReload20 = new GameSimulation({ seed: 99999 });
  simBReload20.importSnapshot(snap20);
  const diffDay20Post = diffAuthoritativeStates(simA.state, simBReload20.state);
  assert.equal(diffDay20Post.identical, true, `Day 20 post-reload must match across all 6 domains: ${JSON.stringify(diffDay20Post)}`);
  assert.equal(simA.state.meta.rngCalls, simBReload20.state.meta.rngCalls, 'RNG call counter must survive save/reload');

  simA.stepDay(10); // Day 30
  simBReload20.stepDay(10);
  simA.executeCommand({ type: 'MARCH_TO', targetNodeId: 'frostgate' });
  simBReload20.executeCommand({ type: 'MARCH_TO', targetNodeId: 'frostgate' });

  simA.stepDay(10); // Day 40
  simBReload20.stepDay(10);
  const snap40 = simBReload20.exportSnapshot();
  const simBReload40 = new GameSimulation({ seed: 77777 });
  simBReload40.importSnapshot(snap40);

  simA.stepDay(20); // Day 60
  simBReload40.stepDay(20);

  const diffDay60 = diffAuthoritativeStates(simA.state, simBReload40.state);
  assert.equal(diffDay60.identical, true, `60-day campaign with two save/reload checkpoints must preserve 6-domain parity: ${JSON.stringify(diffDay60)}`);
  assert.equal(computeDailyStateChecksum(simA.state), computeDailyStateChecksum(simBReload40.state));
  assert.equal(simA.state.meta.rngCalls, simBReload40.state.meta.rngCalls);

  // Pinpoint first divergence when a single deep livingRealm field is mutated
  const edgeKey = Object.keys(simBReload40.state.livingRealm.directedRelationships)[0];
  const origTrust = simBReload40.state.livingRealm.directedRelationships[edgeKey].trust;
  simBReload40.state.livingRealm.directedRelationships[edgeKey].trust = origTrust + 3;
  const relDiff = diffAuthoritativeStates(simA.state, simBReload40.state);
  assert.equal(relDiff.identical, false, 'Mutating directed relationship trust must break 6-domain parity');
  assert.equal(relDiff.firstDivergentDomain, 'livingRealm');
  assert.ok(relDiff.firstDivergentPath.includes('directedRelationships') && relDiff.firstDivergentPath.includes(edgeKey));
  assert.notEqual(
    computeDailyStateChecksum(simA.state),
    computeDailyStateChecksum(simBReload40.state),
    'computeDailyStateChecksum must detect livingRealm relationship mutation'
  );
  // Restore and test npcMemories divergence detection
  simBReload40.state.livingRealm.directedRelationships[edgeKey].trust = origTrust;
  writeNpcEpisodicMemory(simBReload40.state, 'cedric_ravenshield', {
    day: 60,
    type: 'synthetic_divergence_probe',
    summary: 'Divergence probe memory',
    salience: 50
  });
  const memDiff = diffAuthoritativeStates(simA.state, simBReload40.state);
  assert.equal(memDiff.identical, false, 'Mutating npcMemories must break 6-domain parity');
  assert.equal(memDiff.firstDivergentDomain, 'npcMemories');
  assert.ok(memDiff.firstDivergentPath.includes('cedric_ravenshield'));
});

test('102. Mechanics-Grounded NPC Outcome Reasoning (Zero 55/45 Split) & Personality Differentiation', async () => {
  const {
    runAutonomousNpcDecisionPass,
    getDirectedRelationship
  } = await import('../game/living-realm.js');

  // 1) Verify autonomous decisions compute independent immediate/long-term outcomes + epistemic confidence (not 55/45 split)
  const sim = new GameSimulation({ seed: 10202 });
  sim.stepDay(12);
  const reasonedAgents = Object.values(sim.state.livingRealm.npcAgents).filter(
    a => a.lastDecisionReasoning && Number.isFinite(a.lastDecisionReasoning.immediateBenefit)
  );
  assert.ok(reasonedAgents.length >= 3, 'At least 3 autonomous agents must record outcome reasoning within 12 days');
  let nonStaticRatioCount = 0;
  for (const ag of reasonedAgents) {
    const r = ag.lastDecisionReasoning;
    assert.ok(Number.isFinite(r.confidence) && r.confidence >= 0.35 && r.confidence <= 0.95, `Confidence must be bounded [0.35, 0.95], got ${r.confidence}`);
    assert.ok(typeof r.outcomeBasis === 'string' && r.outcomeBasis.length > 10, 'Decision reasoning must include concrete outcomeBasis');
    const bestScore = r.consideredCandidates?.[0]?.score || r.score || 0;
    if (bestScore > 0) {
      const fakeImm = Math.round(bestScore * 0.55 * 10) / 10;
      const fakeLong = Math.round(bestScore * 0.45 * 10) / 10;
      if (Math.abs(r.immediateBenefit - fakeImm) > 0.2 || Math.abs(r.longTermBenefit - fakeLong) > 0.2) {
        nonStaticRatioCount++;
      }
    }
  }
  assert.ok(nonStaticRatioCount >= 2, 'Immediate/long-term outcomes must be derived from game mechanics, not a static 55%/45% score split');

  // 2) Pragmatic Merchant vs Proud Martial Commander vs Loyal Domain Adviser differentiation
  const simDiff = new GameSimulation({ seed: 10203 });
  const lr = simDiff.state.livingRealm;
  const agents = Object.values(lr.npcAgents);

  // Pick a non-domain merchant/pragmatic actor and a proud martial actor
  const merchantIdx = agents.findIndex(a => a.polityId !== 'garamov_domain');
  const martialIdx = agents.findIndex((a, i) => i !== merchantIdx && a.polityId !== 'garamov_domain');
  const adviserIdx = agents.findIndex(a => a.polityId === 'garamov_domain');
  assert.ok(merchantIdx >= 0 && martialIdx >= 0 && adviserIdx >= 0);

  const merchant = agents[merchantIdx];
  merchant.traitVector.pragmatism = 88;
  merchant.traitVector.wealth = 82;
  merchant.traitVector.honor = 45;
  merchant.traitVector.martial = 30;
  merchant.leverageScore = 60;
  if (lr.polityPolitics[merchant.polityId]) {
    lr.polityPolitics[merchant.polityId].treasurySolvency = 38;
  }
  const mEdge = getDirectedRelationship(simDiff.state, merchant.id, 'eldar_garamov');
  mEdge.trust = 42; // Below normal 50 floor, above pragmatic merchant 38 floor
  mEdge.respect = 60;
  mEdge.grievance = 10;
  // Remove any existing active pact with merchant polity so PROPOSE_PACT is eligible
  lr.diplomaticPacts = lr.diplomaticPacts.filter(p => !(p.parties.includes(merchant.polityId) && p.parties.includes('garamov_domain')));
  simDiff.state.meta.totalDaysElapsed = (((5 - (merchantIdx % 5)) % 5) + 5) - 1;
  merchant.lastActionDay = 0;
  runAutonomousNpcDecisionPass(simDiff.state, simDiff.graph, () => 0.5);
  assert.ok(
    merchant.lastDecisionReasoning?.consideredCandidates?.some(o => o.actionType === 'PROPOSE_PACT'),
    'Pragmatic wealthy merchant under solvency stress must evaluate PROPOSE_PACT at guarded trust (42)'
  );
  const merchantPactCand = merchant.lastDecisionReasoning.consideredCandidates.find(o => o.actionType === 'PROPOSE_PACT');
  assert.ok(
    merchantPactCand?.factors?.some(f => f.includes('pragmatic_trade_override')),
    'Pragmatic merchant PROPOSE_PACT candidate must tag pragmatic_trade_override'
  );

  // Proud martial commander with low respect applies martial_pride_resists_concession
  const martial = agents[martialIdx];
  martial.traitVector.martial = 90;
  martial.traitVector.honor = 82;
  martial.traitVector.pragmatism = 30;
  const kEdge = getDirectedRelationship(simDiff.state, martial.id, 'eldar_garamov');
  kEdge.trust = 56;
  kEdge.respect = 32; // Low respect triggers martial pride penalty on PROPOSE_PACT
  kEdge.grievance = 12;
  lr.diplomaticPacts = lr.diplomaticPacts.filter(p => !(p.parties.includes(martial.polityId) && p.parties.includes('garamov_domain')));
  simDiff.state.meta.totalDaysElapsed = (((5 - (martialIdx % 5)) % 5) + 10) - 1;
  martial.lastActionDay = 0;
  runAutonomousNpcDecisionPass(simDiff.state, simDiff.graph, () => 0.5);
  const martialPactCand = martial.lastDecisionReasoning?.consideredCandidates?.find(o => o.actionType === 'PROPOSE_PACT');
  assert.ok(
    martialPactCand?.factors?.some(f => f.includes('martial_pride_resists_concession')),
    'Proud martial commander with low respect must record martial_pride_resists_concession'
  );

  // Loyal domain adviser with high ambition & low trust resists fomenting conspiracy via loyal_dissent_restraint
  const adviser = agents[adviserIdx];
  adviser.traitVector.ambition = 84;
  adviser.traitVector.honor = 65;
  const aEdge = getDirectedRelationship(simDiff.state, adviser.id, 'eldar_garamov');
  aEdge.loyalty = 82;
  aEdge.trust = 30;
  aEdge.grievance = 48;
  lr.polityPolitics.garamov_domain.conspiracyPressure = 45;
  simDiff.state.meta.totalDaysElapsed = (((5 - (adviserIdx % 5)) % 5) + 15) - 1;
  adviser.lastActionDay = 0;
  runAutonomousNpcDecisionPass(simDiff.state, simDiff.graph, () => 0.5);
  assert.notEqual(adviser.lastActionType, 'FOMENT_CONSPIRACY', 'Loyal domain adviser (loyalty 82) must not betray Eldar into conspiracy');
  const adviserConspCand = adviser.lastDecisionReasoning?.consideredCandidates?.find(o => o.actionType === 'FOMENT_CONSPIRACY');
  assert.ok(
    adviserConspCand?.factors?.some(f => f.includes('loyal_dissent_restraint')) ||
    adviser.lastDecisionReasoning?.factors?.some(f => f.includes('loyal_dissent_restraint')),
    'Loyal adviser reasoning must record loyal_dissent_restraint'
  );
});

test('103. Causal Grain Trace, Fixed Military Readiness Diagnostics, Role-Adaptive Dossiers & Battle Ransom Debt Reconciliation', async () => {
  const { traceGrainEconomics } = await import('../game/economy.js');
  const {
    selectDailyBriefing,
    selectEconomicSituation,
    selectMilitarySituation,
    selectLocationDossier,
    invalidateSelectorCache
  } = await import('../game/selectors/world-intelligence.js');
  const { getDefaultExpandedWorld } = await import('../game/world-expansion.js');
  const { renderLocationDossierPanelHTML } = await import('../game/ui/atlas-overlays.js');

  // 1) Causal Grain Economics Trace (blockaded corridor -> affected settlements -> price & treasury impact -> remedies)
  const sim = new GameSimulation({ seed: 10303 });
  const corridor = sim.state.livingRealm.tradeRoutes.find(r => r.criticalForDomain) || sim.state.livingRealm.tradeRoutes[0];
  corridor.status = 'blockaded';
  corridor.currentFlowRatio = 0.25;
  corridor.disruptionReason = 'Ashvale frontier customs blockade';
  sim.state.economy.grainStoresT = 720;
  sim.state.livingRealm.settlementStates.blackthorne_keep.scarcityLevel = 48;
  sim.state.livingRealm.settlementStates.frostgate.scarcityLevel = 54;
  invalidateSelectorCache(sim);

  const trace = traceGrainEconomics(sim.state);
  assert.equal(trace.primaryCause, 'corridor_blockade', 'Blockaded critical corridor must be identified as primary grain cause');
  assert.ok(trace.disruptedRoutes.some(r => r.id === corridor.id), 'Trace must list the blockaded trade corridor');
  assert.ok(trace.affectedSettlements.some(s => s.id === 'frostgate'), 'Trace must identify scarce settlements');
  assert.ok(trace.priceImpact.spotPremiumPct > 0, 'Blockade must increase Goldmere grain spot premium');
  assert.ok(trace.treasuryImpact.blockadeTariffLossDailySM > 0, 'Blockade must quantify daily customs/tariff loss');
  assert.ok(trace.remedies.length >= 2, 'Trace must provide concrete actionable remedies');

  const ecoSel = selectEconomicSituation(sim);
  assert.equal(ecoSel.grainTrace.primaryCause, 'corridor_blockade', 'selectEconomicSituation must expose grainTrace');

  // 2) Fixed selectMilitarySituation bugs + operational readiness bottlenecks + briefing surfacing
  sim.state.weather.season = 'Deep Winter';
  sim.state.weather.isWinter = true;
  sim.state.logistics.playerParty.continuousFieldDays = 22;
  sim.state.logistics.playerParty.fatigue = 78;
  sim.state.logistics.equipment.durability.winter_cloak = 42;
  sim.state.logistics.blackBanner.carriedGrainT = 1.6;
  sim.state.logistics.blackBanner.wounded = 28;
  sim.state.logistics.domainForces.reservistsCalled = 450;
  sim.state.politics.domainPermits = ['garam'];
  invalidateSelectorCache(sim);

  const mil = selectMilitarySituation(sim);
  assert.equal(mil.blackBannerCommand.continuousFieldDays, 22, 'selectMilitarySituation must read playerParty.continuousFieldDays');
  assert.equal(mil.blackBannerCommand.safeFieldDays, 18, 'selectMilitarySituation must use weather.isWinter for 18d winter limit');
  assert.equal(mil.blackBannerCommand.mobilizedReservists, 450, 'selectMilitarySituation must read domainForces.reservistsCalled');
  assert.equal(mil.garamImperialCommand.frontierPermitStatus, 'Transit Writ Active', 'selectMilitarySituation must check domainPermits array via includes()');
  assert.equal(mil.readinessDiagnostics.status, 'critical', 'Multiple critical bottlenecks must set readinessDiagnostics to critical');
  const bnIds = new Set(mil.readinessDiagnostics.bottlenecks.map(b => b.id));
  for (const req of ['fatigue', 'equipment', 'carried_supply', 'wounded', 'field_overextension']) {
    assert.ok(bnIds.has(req), `readinessDiagnostics must flag bottleneck "${req}"`);
  }

  const briefing = selectDailyBriefing(sim);
  assert.ok(
    briefing.threats.some(t => t.title.includes('Winter Grain') && t.detail.includes(trace.causeLabel)),
    'selectDailyBriefing grain warning must explain the causal grain driver'
  );
  assert.ok(
    briefing.threats.some(t => t.title === 'Black Banner Readiness Strain' && t.detail.includes('fatigue 78%') && t.detail.includes('kit durability 42%')),
    'selectDailyBriefing must surface Black Banner readiness strain bottlenecks'
  );

  // 3) Role-Adaptive Location Dossiers + Honest Unrecorded Fields
  const frostDossier = selectLocationDossier(sim, 'frostgate');
  const goldDossier = selectLocationDossier(sim, 'goldmere');
  const lumenDossier = selectLocationDossier(sim, 'lumenhold');
  const btDossier = selectLocationDossier(sim, 'blackthorne_keep');
  assert.equal(frostDossier.roleEmphasis.profile, 'fortress', 'Frostgate must classify as fortress');
  assert.equal(goldDossier.roleEmphasis.profile, 'commercial_hub', 'Goldmere must classify as commercial_hub');
  assert.equal(lumenDossier.roleEmphasis.profile, 'ecclesiastical_seat', 'Lumenhold must classify as ecclesiastical_seat');
  assert.equal(btDossier.roleEmphasis.profile, 'capital', 'Blackthorne Keep must classify as capital');

  const world = getDefaultExpandedWorld();
  const villageSite = world.generatedLocations.find(l => l.tier === 'village' && !l.isPort && !/fort|keep|citadel|watch|gate|port|market|granary|abbey|temple|depot|trade/i.test(`${l.kind || ''} ${l.name || ''} ${l.economicRole || ''}`));
  assert.ok(villageSite, 'Expanded world must contain a generated regional village holding');
  const villageDossier = selectLocationDossier(sim, villageSite.id);
  assert.equal(villageDossier.roleEmphasis.profile, 'village_holding');
  assert.ok(villageDossier.unrecordedFields.includes('historical_chronicle'), 'Generated village holding must explicitly mark unrecorded historical_chronicle');
  const goldHtml = renderLocationDossierPanelHTML(sim, 'goldmere');
  assert.ok(goldHtml.includes('data-testid="loc-role-emphasis"') && goldHtml.includes('data-role-profile="commercial_hub"'), 'Location dossier HTML must render roleEmphasis strip');

  // 4) Battle Ransom Reconciliation through applyTreasuryDelta (retires deficit debt cleanly & remains idempotent)
  const simBat = new GameSimulation({ seed: 10304 });
  simBat.state.economy.treasurySM = -1200;
  simBat.state.economy.debtSM = 1200;
  const aftermathPayload = {
    battleId: 'battle_ransom_reconcile_103',
    outcome: 'victory',
    playerSurvivors: 192,
    playerWounded: 6,
    playerKilled: 2,
    moraleDelta: 5,
    ransomValueSM: 1500
  };
  const r1 = simBat.applyBattleAftermath(aftermathPayload);
  assert.equal(r1.ok, true);
  assert.equal(simBat.state.economy.debtSM, 0, '1,500 SM battle ransom must fully retire 1,200 SM deficit debt via applyTreasuryDelta');
  assert.equal(simBat.state.economy.treasurySM, 300, 'Remaining 300 SM surplus after retiring -1,200 SM deficit must credit treasury (-1200 + 1500 = 300 SM)');
  // Duplicate battleId must be rejected idempotently without double-crediting ransom
  const r2 = simBat.applyBattleAftermath(aftermathPayload);
  assert.equal(r2.duplicate, true, 'Duplicate battleId must be ignored idempotently');
  assert.equal(simBat.state.economy.treasurySM, 300, 'Duplicate battle aftermath must not double-credit ransom');
});

test('104. Full-Precision Authoritative Canonicalization & Explicit Zero Semantics (Electors, Economy, Tactical Battle)', async () => {
  const {
    canonicalizeAuthoritativeValue,
    diffAuthoritativeStates,
    computeElectorDecisionBreakdown,
    getDirectedRelationship
  } = await import('../game/living-realm.js');
  const { computeBudgetProjection, computeDailyGranaryTransition } = await import('../game/economy.js');
  const { TacticalBattleEngine } = await import('../game/tactical-battle.js');

  // 1) Full-precision canonicalizer detects sub-1e-4 drift and handles special JS types deterministically
  assert.notEqual(
    canonicalizeAuthoritativeValue(1.00001),
    canonicalizeAuthoritativeValue(1.00004),
    'canonicalizeAuthoritativeValue must preserve full float precision without 4-decimal rounding'
  );
  assert.equal(canonicalizeAuthoritativeValue(-0), 0, '-0 must normalize to +0');
  assert.equal(canonicalizeAuthoritativeValue(Number.NaN), '__NAN__');
  assert.equal(canonicalizeAuthoritativeValue(Number.POSITIVE_INFINITY), '__POS_INF__');
  assert.equal(canonicalizeAuthoritativeValue(Number.NEGATIVE_INFINITY), '__NEG_INF__');
  const setCanon = canonicalizeAuthoritativeValue(new Set(['b', 'a']));
  assert.deepEqual(setCanon, { __type: 'Set', values: ['a', 'b'] }, 'Set must canonicalize into tagged sorted object');
  const mapCanon = canonicalizeAuthoritativeValue(new Map([['z', 2], ['a', 1]]));
  assert.deepEqual(mapCanon, { __type: 'Map', entries: [['a', 1], ['z', 2]] }, 'Map must canonicalize into tagged sorted entries');

  // 2) diffAuthoritativeStates catches sub-1e-4 economy drift and chronicleLog mutation in campaign domain
  const simA = new GameSimulation({ seed: 10401 });
  const simB = new GameSimulation({ seed: 10401 });
  simB.state.economy.tradeFlowMultiplier = (simA.state.economy.tradeFlowMultiplier ?? 1) + 0.00002;
  const diffFloat = diffAuthoritativeStates(simA.state, simB.state);
  assert.equal(diffFloat.identical, false, 'Sub-1e-4 economy drift must not be masked by canonicalizer');
  assert.equal(diffFloat.firstDivergentDomain, 'economy');

  const simC = new GameSimulation({ seed: 10401 });
  simC.state.chronicleLog.push({ day: 1, text: 'Divergent chronicle entry' });
  const diffChronicle = diffAuthoritativeStates(simA.state, simC.state);
  assert.equal(diffChronicle.identical, false, 'chronicleLog must be covered inside authoritative campaign domain');
  assert.equal(diffChronicle.firstDivergentDomain, 'campaign');

  // 3) Explicit zero semantics in computeElectorDecisionBreakdown (never || 50)
  const simEl = new GameSimulation({ seed: 10402 });
  const elector = simEl.state.politics.electors.find(e => e.characterId === 'elsbeth_goldmere');
  assert.ok(elector, 'Elector elsbeth_goldmere must exist');
  elector.eldarSupport = 0;
  const elsbethRel = getDirectedRelationship(simEl.state, 'elsbeth_goldmere', 'eldar_garamov');
  Object.assign(elsbethRel, { trust: 0, respect: 0, loyalty: 0, fear: 0, rivalry: 0, grievance: 0, obligation: 0 });
  simEl.state.morality.honour = 0;
  simEl.state.morality.dread = 0;
  simEl.state.morality.legality = 0;
  const brk = computeElectorDecisionBreakdown(simEl.state, elector.id);
  assert.equal(brk.support, 0, 'Explicit eldarSupport = 0 must remain 0 (not fallback to 50)');
  const relFactor = brk.factors.find(f => f.label === 'Personal Trust & Respect');
  assert.equal(relFactor.score, 0, 'Explicit trust=0 and respect=0 must yield score 0, not 25 from || 50 fallback');

  // 4) Explicit zero semantics in Economy (taxRatePct=0, cargoTollPct=0, bannerMobilized=0)
  const ecoZero = JSON.parse(JSON.stringify(simA.state.economy));
  const logZero = JSON.parse(JSON.stringify(simA.state.logistics));
  ecoZero.taxRatePct = 0;
  ecoZero.cargoTollPct = 0;
  logZero.blackBanner.mobilizedStrength = 0;
  const zeroProj = computeBudgetProjection(ecoZero, logZero);
  const baseProj = computeBudgetProjection(simA.state.economy, simA.state.logistics);
  assert.ok(
    zeroProj.annualReceipts < baseProj.annualReceipts - 50000,
    `Setting taxRatePct=0 and cargoTollPct=0 must remove landHearth & tradeCrossings receipts (${zeroProj.annualReceipts} vs ${baseProj.annualReceipts})`
  );
  const zeroGranary = computeDailyGranaryTransition(ecoZero, logZero, false);
  assert.equal(zeroGranary.militaryBannerDailyT, 0, 'Explicit mobilizedStrength=0 must yield 0 t/day Banner ration draw');

  // 5) Explicit zero semantics in TacticalBattleEngine (playerStrength=0, arrowsStock=0)
  const zeroBattle = new TacticalBattleEngine({
    battleType: 'field',
    playerStrength: 0,
    enemyStrength: 200,
    campaignContext: { arrowsStock: 0 }
  });
  const totalPlayerMen = zeroBattle.units.filter(u => u.side === 'player').reduce((sum, u) => sum + u.men, 0);
  const playerArchers = zeroBattle.units.find(u => u.side === 'player' && u.type === 'archers');
  assert.equal(totalPlayerMen, 0, 'Explicit playerStrength=0 must spawn 0 player troops (not 420)');
  assert.equal(playerArchers.ammo, 0, 'Explicit arrowsStock=0 must yield 0 archer ammo (not 18,000)');

  const defaultBattle = new TacticalBattleEngine({ battleType: 'field', enemyStrength: 200 });
  const defaultPlayerMen = defaultBattle.units.filter(u => u.side === 'player').reduce((sum, u) => sum + u.men, 0);
  assert.equal(defaultPlayerMen, 420, 'Omitting playerStrength must still default to 420');
});

test('105. Unified Outcome-Driven NPC Ranking, Shared Effect Specs, Proposition-Specific Confidence & Archetype Differentiation', async () => {
  const {
    AUTONOMOUS_ACTION_EFFECT_SPECS,
    runAutonomousNpcDecisionPass,
    deliverEpistemicItem,
    getDirectedRelationship
  } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 10501 });
  const lr = sim.state.livingRealm;

  // 1) Verify shared effect spec + outcome adjustment + exact applied mutation on RALLY_GARRISON
  const agents = Object.values(lr.npcAgents);
  const rovanIdx = agents.findIndex(a => a.id === 'rovan_iii');
  assert.ok(rovanIdx >= 0, 'Foreign ruler rovan_iii must exist in npcAgents');
  const rovan = agents[rovanIdx];
  const rovanPol = lr.polityPolitics[rovan.polityId];
  const rovanLoc = lr.settlementStates[rovan.locationId];
  assert.ok(rovanPol && rovanLoc, 'rovan_iii polity and home settlement must exist');

  // Put Garam under domestic strain so Rovan prioritizes his own realm's garrison stabilization
  rovanPol.legitimacy = 46;
  rovanPol.warExhaustion = 54;
  rovanLoc.unrest = 48;
  rovanLoc.scarcityLevel = 38;
  rovanLoc.garrisonReadiness = 58;
  rovan.lastActionDay = -10;
  // Set currentDay so (currentDay + rovanIdx) % 5 === 0 and isolate co-located agents so we measure rovan_iii's exact delta
  const targetDayRovan = 50 - (rovanIdx % 5);
  sim.state.meta.totalDaysElapsed = targetDayRovan - 1;
  for (const ag of agents) {
    if (ag.id !== 'rovan_iii' && ag.locationId === rovan.locationId) {
      ag.lastActionDay = targetDayRovan;
    }
  }
  // Give Rovan direct corroborated defense facts
  deliverEpistemicItem(sim.state, 'rovan_iii', 'fact', {
    id: 'fact_rovan_unrest_1',
    day: targetDayRovan - 1,
    source: 'direct_observation',
    reliability: 0.94,
    locationId: rovan.locationId,
    summary: `Garrison readiness fell and unrest spiked across ${rovan.locationId} during mobilization.`
  });
  deliverEpistemicItem(sim.state, 'rovan_iii', 'fact', {
    id: 'fact_rovan_unrest_2',
    day: targetDayRovan - 2,
    source: 'rimegard_watch_captain',
    reliability: 0.88,
    locationId: rovan.locationId,
    summary: `Border garrison inspection confirmed supply strain and unrest in ${rovan.locationId}.`
  });

  const preReadiness = rovanLoc.garrisonReadiness;
  const preUnrest = rovanLoc.unrest;
  runAutonomousNpcDecisionPass(sim.state, sim.graph, () => 0.5);

  const rr = rovan.lastDecisionReasoning;
  assert.ok(rr, 'rovan_iii must record auditable lastDecisionReasoning');
  assert.equal(rr.chosenAction, 'RALLY_GARRISON', `Strained foreign ruler rovan_iii should choose RALLY_GARRISON, got ${rr.chosenAction}`);
  const rallyCand = rr.consideredCandidates.find(c => c.actionType === 'RALLY_GARRISON');
  assert.ok(rallyCand, 'RALLY_GARRISON must be present in consideredCandidates');
  assert.equal(typeof rallyCand.baseScore, 'number');
  assert.equal(typeof rallyCand.outcomeAdjustment, 'number');
  assert.ok(rallyCand.outcomeAdjustment > 0, 'Positive expected outcome must boost RALLY_GARRISON before selection');
  assert.ok(rallyCand.factors.includes('own_realm_priority'), 'Strained foreign ruler must tag own_realm_priority factor');
  assert.deepEqual(rr.expectedEffects, AUTONOMOUS_ACTION_EFFECT_SPECS.RALLY_GARRISON, 'expectedEffects must match shared AUTONOMOUS_ACTION_EFFECT_SPECS');
  assert.equal(
    rovanLoc.garrisonReadiness,
    preReadiness + AUTONOMOUS_ACTION_EFFECT_SPECS.RALLY_GARRISON.readinessDelta,
    'Applied garrisonReadiness delta must exactly match shared AUTONOMOUS_ACTION_EFFECT_SPECS'
  );
  assert.equal(
    rovanLoc.unrest,
    preUnrest + AUTONOMOUS_ACTION_EFFECT_SPECS.RALLY_GARRISON.unrestDelta,
    'Applied unrest delta must exactly match shared AUTONOMOUS_ACTION_EFFECT_SPECS'
  );

  // 2) Proposition-specific epistemic confidence: irrelevant facts must NOT raise trade confidence,
  // while corroborated trade facts MUST raise it and conflicting rumors must lower it
  const simConfA = new GameSimulation({ seed: 10502 });
  const simConfB = new GameSimulation({ seed: 10502 });
  const simConfC = new GameSimulation({ seed: 10502 });
  const setupEmbargoActor = (s) => {
    const ags = Object.values(s.state.livingRealm.npcAgents);
    const idx = ags.findIndex(a => a.id === 'darius_varkhan');
    const a = ags[idx];
    const day = 40 - (idx % 5);
    s.state.meta.totalDaysElapsed = day - 1;
    a.lastActionDay = -10;
    const rel = getDirectedRelationship(s.state, 'darius_varkhan', 'eldar_garamov');
    Object.assign(rel, { trust: 25, rivalry: 78, respect: 55 });
    return { a, day };
  };
  const { a: dA, day: dayConf } = setupEmbargoActor(simConfA);
  const { a: dB } = setupEmbargoActor(simConfB);
  const { a: dC } = setupEmbargoActor(simConfC);

  // Inject 10 completely unrelated distant poetry/ceremony facts into simConfA
  for (let k = 0; k < 10; k++) {
    deliverEpistemicItem(simConfA.state, 'darius_varkhan', 'fact', {
      id: `unrelated_${k}`,
      day: dayConf - 1,
      source: `bard_${k}`,
      reliability: 0.95,
      locationId: 'saints_rest',
      summary: `Festival lantern choir sang ancient ballads in distant abbey #${k}.`
    });
  }
  // Inject 2 corroborated recent trade/caravan facts from distinct sources into simConfB
  deliverEpistemicItem(simConfB.state, 'darius_varkhan', 'fact', {
    id: 'trade_corrob_1',
    day: dayConf - 1,
    source: 'direct_observation',
    reliability: 0.92,
    locationId: dB.locationId,
    summary: 'Northern grain caravan tariffs and customs exchange receipts rose along the frontier.'
  });
  deliverEpistemicItem(simConfB.state, 'darius_varkhan', 'fact', {
    id: 'trade_corrob_2',
    day: dayConf - 2,
    source: 'imperial_customs_clerk',
    reliability: 0.9,
    locationId: dB.locationId,
    summary: 'Customs ledger confirmed embargo leverage on northern grain trade routes.'
  });
  // Inject 3 conflicting unverified trade rumors into simConfC
  for (let k = 0; k < 3; k++) {
    deliverEpistemicItem(simConfC.state, 'darius_varkhan', 'rumor', {
      id: `trade_rumor_${k}`,
      day: dayConf - 1,
      source: `tavern_${k}`,
      reliability: 0.35,
      locationId: dC.locationId,
      summary: `Unverified whisper claims grain customs embargo and caravan tariffs shifted (${k}).`
    });
  }

  runAutonomousNpcDecisionPass(simConfA.state, simConfA.graph, () => 0.5);
  runAutonomousNpcDecisionPass(simConfB.state, simConfB.graph, () => 0.5);
  runAutonomousNpcDecisionPass(simConfC.state, simConfC.graph, () => 0.5);

  const embA = dA.lastDecisionReasoning?.consideredCandidates?.find(c => c.actionType === 'TRADE_EMBARGO');
  const embB = dB.lastDecisionReasoning?.consideredCandidates?.find(c => c.actionType === 'TRADE_EMBARGO');
  const embC = dC.lastDecisionReasoning?.consideredCandidates?.find(c => c.actionType === 'TRADE_EMBARGO');
  assert.ok(embA && embB && embC, 'TRADE_EMBARGO must be evaluated across all three epistemic confidence variants');
  assert.ok(
    embB.confidence > embA.confidence + 0.12,
    `Corroborated trade facts (${embB.confidence}) must yield significantly higher confidence than 10 unrelated facts (${embA.confidence})`
  );
  assert.ok(
    embC.confidence < embB.confidence - 0.15,
    `Unverified conflicting rumors (${embC.confidence}) must score lower confidence than corroborated trade facts (${embB.confidence})`
  );

  // 3) Religious Authority differentiation (Pontiff-King Aurelian IX of Lumenhold applies ecclesiastical doctrine restraint)
  const simRel = new GameSimulation({ seed: 10503 });
  const relAgents = Object.values(simRel.state.livingRealm.npcAgents);
  const aurIdx = relAgents.findIndex(a => a.id === 'aurelian_ix');
  assert.ok(aurIdx >= 0, 'aurelian_ix must exist in npcAgents');
  const aur = relAgents[aurIdx];
  aur.traitVector.ambition = 84;
  aur.traitVector.honor = 76;
  aur.traitVector.piety = 92;
  aur.lastActionDay = -10;
  const aurRel = getDirectedRelationship(simRel.state, 'aurelian_ix', 'eldar_garamov');
  Object.assign(aurRel, { trust: 56, respect: 64, rivalry: 56 });
  const aurDay = 45 - (aurIdx % 5);
  simRel.state.meta.totalDaysElapsed = aurDay - 1;
  runAutonomousNpcDecisionPass(simRel.state, simRel.graph, () => 0.5);
  const aurReason = aur.lastDecisionReasoning;
  assert.ok(aurReason, 'aurelian_ix must record auditable reasoning');
  const aurEmbargo = aurReason.consideredCandidates.find(c => c.actionType === 'TRADE_EMBARGO');
  const aurConsp = aurReason.consideredCandidates.find(c => c.actionType === 'FOMENT_CONSPIRACY');
  assert.ok(
    aurEmbargo?.factors?.includes('ecclesiastical_doctrine_restraint') || aurConsp?.factors?.includes('ecclesiastical_doctrine_restraint'),
    'Religious Authority aurelian_ix must apply ecclesiastical_doctrine_restraint on aggressive/covert options'
  );
  assert.notEqual(aurReason.chosenAction, 'FOMENT_CONSPIRACY', 'High-piety high-honor Pontiff-King must resist FOMENT_CONSPIRACY');
});

test('106. Fair Concurrent Crisis Handling (Zero Starvation via Backlog Aging & Explicit Causal Attribution)', async () => {
  const { runCausalConsequencePass, appendCausalEvent } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 10601 });
  const lr = sim.state.livingRealm;

  // Create 3 simultaneous blockaded trade routes with distinct severities
  assert.ok(lr.tradeRoutes.length >= 3, 'Need at least 3 trade routes');
  const [r0, r1, r2] = lr.tradeRoutes.slice(0, 3);
  r0.status = 'blockaded'; r0.currentFlowRatio = 0.05; r0.pricePressurePct = 42; r0.criticalForDomain = true;
  r1.status = 'blockaded'; r1.currentFlowRatio = 0.15; r1.pricePressurePct = 34; r1.criticalForDomain = false;
  r2.status = 'disrupted'; r2.currentFlowRatio = 0.45; r2.pricePressurePct = 18; r2.criticalForDomain = false;

  // Create a verified parent embargo for r0 ONLY (scoped to r0.id so r1 remains unattributed)
  appendCausalEvent(sim.state, sim.graph, {
    type: 'AUTONOMOUS_EMBARGO',
    title: 'Test Parent Embargo',
    summary: 'Verified embargo parent for r0',
    affectedEntities: [r0.id],
    originNodeId: r0.nodes[0],
    cooldownKey: 'test_parent_embargo_r0',
    cooldownDays: 20
  });

  // Create 3 simultaneous high-scarcity settlements
  const settlements = Object.values(lr.settlementStates).slice(0, 3);
  settlements[0].scarcityLevel = 76; settlements[0].unrest = 40;
  settlements[1].scarcityLevel = 62; settlements[1].unrest = 32;
  settlements[2].scarcityLevel = 46; settlements[2].unrest = 20;

  // Day 1 pass: up to 2 routes and 2 settlements processed (not starved to 1), 3rd backlogged
  sim.state.meta.totalDaysElapsed = 0;
  const day1Events = runCausalConsequencePass(sim.state, sim.graph);
  const day1Routes = day1Events.filter(e => e.type === 'TRADE_ROUTE_DISRUPTED');
  const day1Scarce = day1Events.filter(e => e.type === 'REGIONAL_SCARCITY_UNREST');
  assert.equal(day1Routes.length, 2, 'Day 1 must process top 2 concurrent disrupted routes (no single-.find() bottleneck)');
  assert.equal(day1Scarce.length, 2, 'Day 1 must process top 2 concurrent scarce settlements');

  const r0Ev = day1Routes.find(e => e.affectedEntities.includes(r0.id));
  const r1Ev = day1Routes.find(e => e.affectedEntities.includes(r1.id));
  assert.ok(r0Ev && r1Ev, 'Top 2 highest-severity routes r0 and r1 must fire on Day 1');
  assert.equal(r0Ev.attributionStatus, 'verified_parent', 'Route with matching embargo parent must record verified_parent');
  assert.equal(r1Ev.attributionStatus, 'unresolved_root_cause', 'Route without parent event must record unresolved_root_cause');
  assert.ok(lr.crisisBacklogDays[`route_disrupt_${r2.id}`] !== undefined, 'Deferred 3rd route must be tracked in crisisBacklogDays');
  assert.ok(lr.crisisBacklogDays[`scarcity_unrest_${settlements[2].id}`] !== undefined, 'Deferred 3rd settlement must be tracked in crisisBacklogDays');

  // Day 2 pass: 3rd backlogged route & 3rd settlement MUST be processed immediately, while Day 1 crises stay on cooldown
  sim.state.meta.totalDaysElapsed = 1;
  const day2Events = runCausalConsequencePass(sim.state, sim.graph);
  const day2Routes = day2Events.filter(e => e.type === 'TRADE_ROUTE_DISRUPTED');
  const day2Scarce = day2Events.filter(e => e.type === 'REGIONAL_SCARCITY_UNREST');
  assert.equal(day2Routes.length, 1, 'Day 2 must process the previously backlogged 3rd route without re-firing Day 1 routes');
  assert.ok(day2Routes[0].affectedEntities.includes(r2.id), 'Backlogged 3rd route r2 must fire on Day 2 (zero starvation)');
  assert.equal(day2Scarce.length, 1, 'Day 2 must process the previously backlogged 3rd settlement');
  assert.ok(day2Scarce[0].affectedEntities.includes(settlements[2].id), 'Backlogged 3rd settlement must fire on Day 2');
  assert.equal(lr.crisisBacklogDays[`route_disrupt_${r2.id}`], undefined, 'Resolved backlog entry must be cleared after firing');
});

test('107. Storage Failure & Schema Hardening, 30-Day Forecast Parity & 90-Day Long-Run Stability', async () => {
  const { saveGameSlot, loadGameSlot } = await import('../game/storage.js');
  const { compute30DayForecast } = await import('../game/economy.js');
  const { validateSimulationInvariants } = await import('../game/living-realm.js');

  // 1) Truthful storage failure & schema validation across edge cases
  const mem = new Map();
  const mockStore = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
    get length() { return mem.size; },
    key: (i) => Array.from(mem.keys())[i] ?? null
  };
  const quotaStore = {
    ...mockStore,
    setItem: () => {
      const err = new Error('Storage quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    }
  };

  const simSave = new GameSimulation({ seed: 10701 });
  simSave.state.logistics.blackBanner.mobilizedStrength = 0; // verify explicit 0 preserved in save metadata
  const quotaRes = await saveGameSlot('slot_q', 'Quota', simSave.exportSnapshot(), quotaStore);
  assert.equal(quotaRes.ok, false, 'QuotaExceededError must return { ok: false }');
  assert.ok(quotaRes.error && quotaRes.error.includes('QuotaExceededError'));

  const okSave = await saveGameSlot('slot_zero', 'Zero Banner', simSave.exportSnapshot(), mockStore);
  assert.equal(okSave.ok, true);
  const loadedZero = await loadGameSlot('slot_zero', mockStore);
  assert.equal(loadedZero.ok, true);
  assert.equal(loadedZero.bannerMobilized, 0, 'Save metadata must preserve explicit 0 mobilizedStrength (never || 200)');

  // Corrupt JSON, incomplete schema (missing economy/logistics), and unsupported future schemaVersion
  mem.set('bw_save_bad_json', '{not valid json');
  const badJsonRes = await loadGameSlot('bad_json', mockStore);
  assert.equal(badJsonRes.ok, false);
  assert.equal(badJsonRes.corrupt, true);

  mem.set('bw_save_missing_econ', JSON.stringify({ slotId: 'missing_econ', stateJson: JSON.stringify({ meta: { schemaVersion: 4 } }) }));
  const missingEconRes = await loadGameSlot('missing_econ', mockStore);
  assert.equal(missingEconRes.ok, false);
  assert.equal(missingEconRes.corrupt, true);

  mem.set('bw_save_future_schema', JSON.stringify({
    slotId: 'future_schema',
    stateJson: JSON.stringify({ meta: { schemaVersion: 99 }, economy: {}, logistics: {} })
  }));
  const futureSchemaRes = await loadGameSlot('future_schema', mockStore);
  assert.equal(futureSchemaRes.ok, false);
  assert.equal(futureSchemaRes.corrupt, false);
  assert.equal(futureSchemaRes.unsupportedSchema, true);
  assert.match(futureSchemaRes.error, /Unsupported.*save schema version/i);

  // 2) 30-day forecast parity against controlled open-season progression (auto-grain off to isolate pure forecast)
  const simFc = new GameSimulation({ seed: 10702 });
  simFc.state.economy.delegations.aliyaAutoGrain = false;
  simFc.state.economy.pendingGrainImportsT = 150;
  const forecast30 = compute30DayForecast(simFc.state.economy, simFc.state.logistics, false);
  assert.ok(Number.isFinite(forecast30.projectedGrain30d) && Number.isFinite(forecast30.projectedTreasury30d));
  assert.ok(forecast30.adverseScenario.projectedGrain30d < forecast30.projectedGrain30d, 'Adverse winter shock must project lower grain than open-season baseline');

  // 3) 90-day long-run campaign stability: invariants hold, bounded buffers, valid save/reload
  const sim90 = new GameSimulation({ seed: 10703 });
  sim90.stepDay(90);
  const inv90 = validateSimulationInvariants(sim90.state, sim90.graph);
  assert.equal(inv90.ok, true, `90-day simulation invariants must pass cleanly: ${JSON.stringify(inv90.violations || [])}`);
  assert.ok(Number.isFinite(sim90.state.economy.treasurySM), 'Treasury must remain finite after 90 days');
  assert.ok(Number.isFinite(sim90.state.economy.grainStoresT) && sim90.state.economy.grainStoresT >= 0, 'Grain stores must remain finite & non-negative');
  assert.ok(Array.isArray(sim90.state.livingRealm.causalEvents) && sim90.state.livingRealm.causalEvents.length <= 260, 'causalEvents must stay bounded over 90 days');
  const snap90 = sim90.exportSnapshot();
  const sim90Reload = new GameSimulation({ seed: 10703 });
  sim90Reload.importSnapshot(snap90);
  assert.equal(sim90Reload.state.meta.totalDaysElapsed, 90, '90-day snapshot must reload cleanly at day 90');
});

test('108. AI Credential Security, Memory-Only Session Key, Legacy Storage Scrubbing & Safe Settings HTML', async () => {
  const {
    getAIEngineSettings,
    saveAIEngineSettings,
    clearSessionAIApiKey,
    getGeminiBridgeStatus
  } = await import('../game/gemini-bridge.js');
  const { renderAISettingsModalHTML } = await import('../game/ui-modals.js');

  const prevWindow = globalThis.window;
  const store = new Map();
  globalThis.window = {
    location: { hostname: 'localhost' },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); }
    }
  };

  try {
    // 1) Legacy localStorage record containing an apiKey must be scrubbed on read
    store.set('bw_ai_engine_settings_v1', JSON.stringify({
      preset: 'openrouter',
      model: 'openrouter/free',
      apiKey: 'sk-or-legacy-leaked-token-999'
    }));
    clearSessionAIApiKey();
    const afterRead = getAIEngineSettings();
    assert.equal(afterRead.apiKey, '', 'Legacy persisted key must not load back into session automatically');
    assert.equal(afterRead.hasSessionApiKey, false);
    const scrubbedRaw = store.get('bw_ai_engine_settings_v1') || '';
    assert.ok(!scrubbedRaw.includes('sk-or-legacy-leaked-token-999'), 'Legacy apiKey must be scrubbed from localStorage immediately on read');
    assert.ok(!scrubbedRaw.includes('"apiKey"'), 'Persisted localStorage JSON must not contain an apiKey field');

    // 2) Saving settings with a session API key holds it in memory only, never writes it to localStorage
    const secret = 'sk-test-session-only-secret-xyz';
    const status = saveAIEngineSettings({
      preset: 'openrouter',
      model: 'openrouter/free',
      apiKey: secret
    });
    assert.equal(status.hasSessionApiKey, true);
    assert.equal(status.credentialStorage, 'memory_only');
    assert.ok(!JSON.stringify(status).includes(secret), 'Bridge status must never expose raw API key');

    const persistedRaw = store.get('bw_ai_engine_settings_v1') || '';
    assert.ok(!persistedRaw.includes(secret), 'saveAIEngineSettings must NEVER write raw apiKey to localStorage');
    assert.ok(!persistedRaw.includes('"apiKey"'), 'saveAIEngineSettings must NEVER persist an apiKey property');

    const current = getAIEngineSettings();
    assert.equal(current.apiKey, secret, 'Active session key should remain available in volatile memory during session');
    assert.equal(current.hasSessionApiKey, true);

    // 3) Saving unrelated preference updates without apiKey must preserve the active in-memory session key
    saveAIEngineSettings({ model: 'google/gemma-4-31b-it:free' });
    assert.equal(getAIEngineSettings().apiKey, secret, 'Updating model preference must not wipe active session key');

    // 4) Rendered AI Settings modal HTML must never embed raw API key in value attributes
    const modalHtml = renderAISettingsModalHTML(getGeminiBridgeStatus(), getAIEngineSettings());
    assert.ok(!modalHtml.includes(secret), 'Rendered AI Settings modal HTML must never contain raw API key');
    assert.ok(modalHtml.includes('Clear Session Key'), 'Settings modal should provide explicit Clear Session Key button when loaded');
    assert.ok(modalHtml.includes('memory only'), 'Settings modal should transparently communicate memory-only key policy');

    // 5) Clearing session key wipes volatile memory cleanly
    const clearedStatus = clearSessionAIApiKey();
    assert.equal(clearedStatus.hasSessionApiKey, false);
    assert.equal(getAIEngineSettings().apiKey, '');
  } finally {
    clearSessionAIApiKey();
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('109. End-to-End Player Action Lifecycle: Authoritative Grain Preview Parity, Structured Previews, Stale Drift Invalidation & Duplicate Guard', async () => {
  const { previewGrainImportOrder, orderGrainImport } = await import('../game/economy.js');
  const { evaluateProposedAIActions, confirmProposedAIAction } = await import('../game/ai-action-validator.js');

  const sim = new GameSimulation({ seed: 10901 });
  const startTreasury = sim.state.economy.treasurySM;

  // 1) Open-corridor preview parity between previewGrainImportOrder, AI action validator, and orderGrainImport
  const openPreview = previewGrainImportOrder(sim.state.economy, 300, sim.state);
  const openEval = evaluateProposedAIActions(
    sim,
    [{ command: 'ORDER_GRAIN_IMPORT', params: { tonnes: 300 } }],
    { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' }
  );
  const openProp = openEval.proposals[0];
  assert.equal(openProp.status, 'pending_confirmation');
  assert.equal(openProp.costSM, openPreview.costSM, 'AI validator grain cost must match authoritative previewGrainImportOrder');
  assert.equal(openProp.effectiveTonnes, openPreview.effectiveTonnes, 'AI validator grain tonnage must match previewGrainImportOrder');
  assert.ok(openProp.executingActor && Array.isArray(openProp.resourcesRequired) && openProp.resourcesRequired.length > 0);
  assert.ok(Array.isArray(openProp.prerequisites) && openProp.prerequisites.length > 0);
  assert.ok(Array.isArray(openProp.directEffects) && openProp.directEffects.length > 0);
  assert.ok(Array.isArray(openProp.strategicRisks) && openProp.strategicRisks.length > 0);
  assert.ok(Array.isArray(openProp.secondaryConsequences) && openProp.secondaryConsequences.length > 0);
  assert.ok(Array.isArray(openProp.failureModes) && openProp.failureModes.length > 0);
  assert.equal(openProp.reversible, false);

  // 2) Stale proposal drift detection: blockade all grain corridors AFTER preview, BEFORE confirmation
  for (const r of (sim.state.livingRealm?.tradeRoutes || [])) {
    if (r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate')))) {
      r.status = 'blockaded';
      r.currentFlowRatio = 0.05;
    }
  }
  const staleRes = confirmProposedAIAction(sim, openProp, { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' });
  assert.equal(staleRes.ok, false, 'Stale grain order must NOT silently execute after blockade changes tonnage & tariff');
  assert.equal(staleRes.status, 'invalidated');
  assert.equal(staleRes.stale, true);
  assert.equal(openProp.status, 'invalidated');
  assert.equal(sim.state.economy.treasurySM, startTreasury, 'Invalidated stale proposal must spend zero Silver Marks');
  assert.ok(staleRes.refreshedProposal && staleRes.refreshedProposal.blockaded === true, 'Invalidated result must supply refreshed blockade preview');

  // 3) Blockaded preview parity: refreshed proposal matches previewGrainImportOrder (120 t cap + 1.65x tariff)
  const blockadedPreview = previewGrainImportOrder(sim.state.economy, 300, sim.state);
  assert.equal(blockadedPreview.allBlockaded, true);
  assert.equal(blockadedPreview.effectiveTonnes, 120);
  assert.equal(staleRes.refreshedProposal.effectiveTonnes, 120);
  assert.equal(staleRes.refreshedProposal.costSM, blockadedPreview.costSM);

  // 4) Confirming the refreshed proposal executes authoritatively with stateDelta & affectedEntities
  const refreshedCopy = { ...staleRes.refreshedProposal };
  const execRes = confirmProposedAIAction(sim, staleRes.refreshedProposal, { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' });
  assert.equal(execRes.ok, true);
  assert.equal(execRes.status, 'executed');
  assert.equal(sim.state.economy.treasurySM, startTreasury - blockadedPreview.costSM);
  assert.equal(sim.state.economy.pendingGrainImportsT, 120);
  assert.equal(execRes.stateDelta.treasurySM, -blockadedPreview.costSM);
  assert.equal(execRes.stateDelta.pendingGrainImportsT, 120);
  assert.ok(Array.isArray(execRes.affectedEntities) && execRes.affectedEntities.includes('garamov_domain'));

  // 5) Duplicate replay guard stops BOTH original proposal and cloned copy carrying the same proposalId
  const dupOrig = confirmProposedAIAction(sim, staleRes.refreshedProposal, { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' });
  assert.equal(dupOrig.ok, false);
  assert.equal(dupOrig.duplicate, true);
  assert.equal(dupOrig.status, 'duplicate');

  const dupClone = confirmProposedAIAction(sim, refreshedCopy, { actorId: 'eldar_garamov', actorPolityId: 'garamov_domain' });
  assert.equal(dupClone.ok, false, 'Cloned proposal sharing an already-executed proposalId must be rejected as duplicate');
  assert.equal(dupClone.duplicate, true);
  assert.equal(sim.state.economy.pendingGrainImportsT, 120, 'Duplicate replay must never double-add grain');

  // 6) Direct orderGrainImport executes identical cost & capped tonnage under blockade
  const simDirect = new GameSimulation({ seed: 10901 });
  for (const r of (simDirect.state.livingRealm?.tradeRoutes || [])) {
    if (r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate')))) {
      r.status = 'blockaded';
      r.currentFlowRatio = 0.05;
    }
  }
  const directRes = orderGrainImport(simDirect.state.economy, 300, simDirect.state);
  assert.equal(directRes.ok, true);
  assert.equal(directRes.tonnes, blockadedPreview.effectiveTonnes);
  assert.equal(directRes.costSM, blockadedPreview.costSM);
});

test('110. Explicit-Zero NPC Relations, Promise Lifecycle (Active -> Overdue -> Fulfilled/Broken) & Honest Offline Dialogue', async () => {
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');
  const { buildCognitivePromptPacket, synthesizeOfflineDialogue } = await import('../game/gemini-bridge.js');
  const { getDirectedRelationship } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 11001 });
  const brain = new CognitiveNPCBrain(sim.state);

  // 1) Explicit zero respect / fear in adjustRelations must NOT be replaced by standing*0.5 or deterrence*0.6
  const edgeBefore = getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov');
  const respectBefore = edgeBefore.respect;
  const fearBefore = edgeBefore.fear;
  brain.adjustRelations('rovan_iii', { standing: 12, respect: 0, deterrence: 10, fear: 0 }, 'Formal Border Protocol');
  const edgeAfterZero = getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov');
  assert.equal(edgeAfterZero.respect, respectBefore, 'Explicit respect: 0 must not be overwritten by Math.round(standing * 0.5)');
  assert.equal(edgeAfterZero.fear, fearBefore, 'Explicit fear: 0 must not be overwritten by Math.round(deterrence * 0.6)');

  // Omitting respect/fear still derives them cleanly for backwards compatibility
  brain.adjustRelations('rovan_iii', { standing: 10, deterrence: 10 }, 'Derived Test');
  const edgeAfterDerived = getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov');
  assert.equal(edgeAfterDerived.respect, respectBefore + 5, 'Omitted respect should still derive Math.round(standing * 0.5)');
  assert.equal(edgeAfterDerived.fear, fearBefore + 6, 'Omitted fear should still derive Math.round(deterrence * 0.6)');

  // 2) Promise lifecycle: active -> overdue -> broken & fulfilled
  const prom1 = brain.recordPromise('rovan_iii', {
    id: 'prom_grain_escort',
    summary: 'Escort northern grain wagons safely through Frostgate before Day 6',
    dueDay: 6,
    day: 1,
    category: 'trade'
  });
  assert.ok(prom1 && prom1.promiseId === 'prom_grain_escort');

  const ledgerDay3 = brain.getPromiseLedger('rovan_iii', 3);
  assert.equal(ledgerDay3.active.length, 1);
  assert.equal(ledgerDay3.overdue.length, 0);

  // Advance past dueDay (Day 9 > Day 6) -> transitions to overdue & prioritized in relevant memories
  sim.state.meta.totalDaysElapsed = 8; // currentDay = 9
  const ledgerDay9 = brain.getPromiseLedger('rovan_iii');
  assert.equal(ledgerDay9.overdue.length, 1);
  assert.equal(ledgerDay9.active.length, 0);
  const memoriesDay9 = brain.getRelevantMemories('rovan_iii', 'grain escort', 5);
  assert.ok(memoriesDay9.some(line => line.includes('Overdue Promise (due Day 6)')), 'Overdue promise must surface prominently in memory recall');

  // 3) Prompt packet preserves explicit zero world metrics and surfaces promiseLedger + epistemicUncertainty
  sim.state.economy.treasurySM = 0;
  sim.state.economy.grainStoresT = 0;
  sim.state.logistics.blackBanner.mobilizedStrength = 0;
  const charRovan = brain.getCharacter('rovan_iii');
  const packetOverdue = buildCognitivePromptPacket({
    character: charRovan,
    record: brain.getRecord('rovan_iii'),
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Let us speak of our border terms.'
  });
  assert.equal(packetOverdue.worldContext.treasurySM, 0, 'Explicit 0 treasurySM must not be masked by || 38500');
  assert.equal(packetOverdue.worldContext.grainStoresT, 0, 'Explicit 0 grainStoresT must not be masked by || 1900');
  assert.equal(packetOverdue.worldContext.blackBannerReady, 0, 'Explicit 0 blackBannerReady must not be masked by || 200');
  assert.equal(packetOverdue.relation.promiseLedger.overdue.length, 1);

  const offlineOverdue = synthesizeOfflineDialogue(packetOverdue);
  assert.equal(offlineOverdue.mode, 'OFFLINE_FALLBACK');
  assert.equal(offlineOverdue.isLiveLLM, false);
  assert.equal(offlineOverdue.isOfflineDeterministic, true);
  assert.ok(offlineOverdue.reply_text.includes('overdue past Day 6'), 'Offline dialogue must reference overdue promises explicitly');

  // 4) Epistemic uncertainty (rumor-only context) reflected honestly in offline dialogue
  const rumorPacket = {
    ...packetOverdue,
    epistemicContext: {
      ...packetOverdue.epistemicContext,
      verifiedFacts: [],
      unverifiedRumors: [{ summary: 'A masked courier rode south from Frostgate before dawn' }],
      epistemicUncertainty: { verifiedFactCount: 0, rumorCount: 1, claimCount: 0, rumorOnly: true }
    }
  };
  const offlineRumor = synthesizeOfflineDialogue(rumorPacket);
  assert.ok(offlineRumor.reply_text.includes('unverified rumour'), 'Offline dialogue must distinguish unverified rumor from confirmed fact');

  // 5) Resolving a promise as broken records broken_oath semantic belief + trust penalty + betrayalMemory
  const trustBeforeBreak = getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov').trust;
  const breakRes = brain.resolvePromise('rovan_iii', 'prom_grain_escort', 'broken', 9);
  assert.equal(breakRes.ok, true);
  assert.equal(brain.getPromiseLedger('rovan_iii').broken.length, 1);
  assert.ok(getDirectedRelationship(sim.state, 'rovan_iii', 'eldar_garamov').trust < trustBeforeBreak);
  assert.ok(brain.getRecord('rovan_iii').semanticMemories.some(sm => sm.beliefType === 'broken_oath' && sm.contradicted === true));

  // 6) Resolving a promise as fulfilled records fulfilled_oath semantic belief + trust gain
  brain.recordPromise('aliya_jamiyeva', {
    id: 'prom_winter_ledger',
    summary: 'Inspect Frostgate Exchange granary ledgers before snowfall',
    dueDay: 14,
    day: 9
  });
  const trustBeforeFulfill = getDirectedRelationship(sim.state, 'aliya_jamiyeva', 'eldar_garamov').trust;
  const fulfillRes = brain.resolvePromise('aliya_jamiyeva', 'prom_winter_ledger', 'fulfilled', 10);
  assert.equal(fulfillRes.ok, true);
  assert.equal(brain.getPromiseLedger('aliya_jamiyeva').fulfilled.length, 1);
  assert.ok(getDirectedRelationship(sim.state, 'aliya_jamiyeva', 'eldar_garamov').trust >= trustBeforeFulfill);
});

test('111. 365-Day Full-Year Campaign Stability, Bounded Buffers & Save/Reload Continuity', async () => {
  const { validateSimulationInvariants } = await import('../game/living-realm.js');

  const sim365 = new GameSimulation({ seed: 11101 });
  const observedSeasons = new Set([sim365.state.weather.season]);
  for (let month = 0; month < 12; month++) {
    sim365.stepDay(30);
    observedSeasons.add(sim365.state.weather.season);
  }
  sim365.stepDay(5); // Total = 365 days elapsed -> Campaign Day 366
  observedSeasons.add(sim365.state.weather.season);

  assert.equal(sim365.state.meta.totalDaysElapsed, 365);
  assert.ok(observedSeasons.size >= 4, `Full 365-day year must cycle through all 4 seasons (observed: ${[...observedSeasons].join(', ')})`);

  const inv365 = validateSimulationInvariants(sim365.state, sim365.graph);
  assert.equal(inv365.ok, true, `365-day simulation invariants must hold cleanly: ${JSON.stringify(inv365.violations || [])}`);
  assert.ok(Number.isFinite(sim365.state.economy.treasurySM), 'Treasury must remain finite after 365 days');
  assert.ok(Number.isFinite(sim365.state.economy.debtSM) && sim365.state.economy.debtSM >= 0, 'Debt must remain finite and non-negative');
  assert.ok(Number.isFinite(sim365.state.economy.grainStoresT) && sim365.state.economy.grainStoresT >= 0, 'Grain stores must remain finite and non-negative');
  assert.ok((sim365.state.livingRealm.causalEvents || []).length <= 260, 'causalEvents must stay bounded over a full year');
  assert.ok((sim365.state.chronicle || []).length <= 400, 'chronicle log must stay bounded over a full year');

  // Verify clean save/reload round-trip after 365 days
  const snap365 = sim365.exportSnapshot();
  const reloaded = new GameSimulation({ seed: 11101 });
  reloaded.importSnapshot(snap365);
  assert.equal(reloaded.state.meta.totalDaysElapsed, 365);
  assert.equal(reloaded.state.economy.treasurySM, sim365.state.economy.treasurySM);
  assert.equal(reloaded.state.economy.grainStoresT, sim365.state.economy.grainStoresT);
});

test('112. Authoritative Tactical Battle-to-Campaign Aftermath Contract: Zero Fabricated Counts, Defeat Rules, Field Triage Resource Bounds & Atomic Validation', async () => {
  const { normalizeBattleAftermathResult } = await import('../game/tactical-battle.js');

  // 1) Atomic rejection of invalid or incomplete battle payloads BEFORE any state mutation
  const simInvalid = new GameSimulation({ seed: 11201 });
  const seqBefore = simInvalid.state.meta.battleSequence || 0;
  const treasuryBeforeInvalid = simInvalid.state.economy.treasurySM;
  const strengthBeforeInvalid = simInvalid.state.logistics.blackBanner.mobilizedStrength;

  assert.equal(simInvalid.applyBattleAftermath(null).ok, false);
  assert.equal(simInvalid.applyBattleAftermath({ outcome: 'unknown_outcome', playerLosses: 5 }).ok, false);
  assert.equal(simInvalid.applyBattleAftermath({ outcome: 'victory' }).ok, false, 'Stub payload with zero combat metrics must be rejected');
  assert.equal(simInvalid.applyBattleAftermath({ outcome: 'victory', playerLosses: -4, enemyLosses: 10 }).ok, false, 'Negative casualty count must be rejected');
  assert.equal(simInvalid.applyBattleAftermath({ outcome: 'victory', playerLosses: 5, fatalities: 4, woundedRecoverable: 4 }).ok, false, 'Inconsistent fatalities+wounded > playerLosses must be rejected');
  assert.equal(simInvalid.state.meta.battleSequence || 0, seqBefore, 'Rejected payloads must never increment battleSequence');
  assert.equal((simInvalid.state.meta.appliedBattleIds || []).length, 0, 'Rejected payloads must never mutate appliedBattleIds');
  assert.equal(simInvalid.state.economy.treasurySM, treasuryBeforeInvalid);
  assert.equal(simInvalid.state.logistics.blackBanner.mobilizedStrength, strengthBeforeInvalid);

  // 2) Real TacticalBattleEngine victory with casualties, wounded, prisoners, noble captives, and ransom
  const simRealWin = new GameSimulation({ seed: 11202 });
  const engWin = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', locationId: 'frostgate', battleSequence: 1 });
  // Inflict deterministic casualties on player & enemy units (leaving surviving enemy elite units so prisoners & nobles are captured)
  engWin.units.find(u => u.id === 'p_1').men = Math.max(0, engWin.units.find(u => u.id === 'p_1').maxMen - 12);
  engWin.units.find(u => u.id === 'e_1').men = 10;
  engWin.units.find(u => u.id === 'e_2').men = 24; // surviving heavy infantry
  engWin.units.find(u => u.id === 'e_3').men = 18; // surviving cavalry
  engWin.units.find(u => u.id === 'e_4').men = 0;
  engWin.finishBattle('victory');

  assert.equal(engWin.aftermath.playerLosses, 12);
  assert.ok(engWin.aftermath.prisonersTaken > 0 && engWin.aftermath.prisonersTaken <= engWin.aftermath.enemyRemaining, 'Prisoners taken must never exceed surviving enemy troops');
  assert.ok(engWin.aftermath.nobleCaptives > 0 && engWin.aftermath.nobleCaptives <= engWin.aftermath.prisonersTaken);
  const resRealWin = simRealWin.applyBattleAftermath(engWin.aftermath);
  assert.equal(resRealWin.ok, true);
  assert.equal(simRealWin.state.politics.pendingBattleAftermath.enemyLosses, engWin.aftermath.enemyLosses);
  assert.equal(simRealWin.state.politics.pendingBattleAftermath.prisonersCaptured, engWin.aftermath.prisonersTaken);
  assert.equal(simRealWin.state.politics.pendingBattleAftermath.nobleCaptives, engWin.aftermath.nobleCaptives);

  // 3) Victory with explicit ZERO enemy losses, ZERO prisoners, ZERO player casualties, and ZERO wounded
  const simZero = new GameSimulation({ seed: 11203 });
  const resZero = simZero.applyBattleAftermath({
    outcome: 'victory',
    scenarioId: 'blackfen_bridge',
    title: 'Bloodless Stand at Blackfen',
    playerLosses: 0,
    woundedRecoverable: 0,
    fatalities: 0,
    enemyLosses: 0,
    enemyRemaining: 0,
    prisonersTaken: 0,
    nobleCaptives: 0,
    ransomValueSM: 0
  });
  assert.equal(resZero.ok, true);
  const pendZero = simZero.state.politics.pendingBattleAftermath;
  assert.equal(pendZero.enemyLosses, 0, 'Explicit 0 enemyLosses must remain 0 (never fallback to 120)');
  assert.equal(pendZero.prisonersCaptured, 0, 'Explicit 0 prisoners must remain 0 (never fallback to 16)');
  assert.equal(pendZero.nobleCaptives, 0, 'Explicit 0 nobleCaptives must remain 0 (never fallback to 2)');
  assert.equal(pendZero.triageSaveCount, 0, 'Zero wounded must result in 0 triageSaveCount');
  const zeroChoiceIds = pendZero.choices.map(c => c.id);
  assert.equal(zeroChoiceIds.includes('field_triage'), false, 'Field Triage must not be offered when 0 soldiers are wounded');
  assert.equal(zeroChoiceIds.includes('ransom_captives'), false, 'Ransom must not be offered when 0 noble captives exist');
  assert.equal(zeroChoiceIds.includes('parole_levies'), false, 'Parole must not be offered when 0 prisoners were taken');
  assert.equal(zeroChoiceIds.includes('execute_oathbreakers'), false, 'Execution must not be offered when 0 prisoners were taken');
  assert.equal(zeroChoiceIds.includes('consolidate_ranks'), true, 'Consolidate ranks option must be available when no captives/wounded exist');

  // 4) Victory with common prisoners only (no noble captives fabricated from percentage!)
  const simCommonOnly = new GameSimulation({ seed: 11204 });
  simCommonOnly.applyBattleAftermath({
    outcome: 'victory',
    title: 'Skirmish of Common Footmen',
    playerLosses: 0,
    enemyLosses: 40,
    prisonersTaken: 12,
    nobleCaptives: 0,
    ransomValueSM: 0
  });
  const pendCommon = simCommonOnly.state.politics.pendingBattleAftermath;
  assert.equal(pendCommon.prisonersCaptured, 12);
  assert.equal(pendCommon.nobleCaptives, 0, 'Common prisoners without noble data must have 0 nobleCaptives');
  const commonChoices = pendCommon.choices.map(c => c.id);
  assert.equal(commonChoices.includes('ransom_captives'), false, 'ransom_captives must be omitted when nobleCaptives === 0');
  assert.equal(commonChoices.includes('parole_levies'), true);
  assert.equal(commonChoices.includes('execute_oathbreakers'), true);

  // 5) Real TacticalBattleEngine defeat: zero prisoners, zero noble captives, zero ransom credit
  const simDefeat = new GameSimulation({ seed: 11205 });
  const treasBeforeDefeat = simDefeat.state.economy.treasurySM;
  const engDefeat = new TacticalBattleEngine({ scenarioId: 'frostgate_pass', locationId: 'frostgate', battleSequence: 2 });
  for (const u of engDefeat.units.filter(x => x.side === 'player')) {
    u.men = Math.max(0, u.maxMen - 5);
  }
  engDefeat.finishBattle('defeat');
  assert.equal(engDefeat.aftermath.prisonersTaken, 0, 'Defeat must produce 0 prisonersTaken');
  assert.equal(engDefeat.aftermath.nobleCaptives, 0, 'Defeat must produce 0 nobleCaptives');
  assert.equal(engDefeat.aftermath.ransomValueSM, 0, 'Defeat must produce 0 ransomValueSM');
  simDefeat.applyBattleAftermath(engDefeat.aftermath);
  const pendDefeat = simDefeat.state.politics.pendingBattleAftermath;
  assert.equal(pendDefeat.outcome, 'defeat');
  assert.equal(pendDefeat.prisonersCaptured, 0);
  assert.equal(pendDefeat.nobleCaptives, 0);
  assert.equal(simDefeat.state.economy.treasurySM, treasBeforeDefeat, 'Defeat must never credit ransom silver');
  assert.equal(pendDefeat.choices.some(c => c.id === 'ransom_captives' || c.id === 'parole_levies' || c.id === 'execute_oathbreakers'), false, 'Defeat must offer zero prisoner disposition options');

  // 6) Partial wounded recovery (2 wounded -> 1 chest / 120 SM / recovers exactly 2, never 4)
  const simPartialTriage = new GameSimulation({ seed: 11206 });
  simPartialTriage.applyBattleAftermath({
    outcome: 'victory',
    title: 'Outpost Patrol Clash',
    playerLosses: 3,
    woundedRecoverable: 2,
    fatalities: 1,
    enemyLosses: 15,
    prisonersTaken: 0
  });
  const pendPartial = simPartialTriage.state.politics.pendingBattleAftermath;
  assert.equal(pendPartial.currentWounded, 2);
  assert.equal(pendPartial.triageSaveCount, 1, 'Half of 2 wounded rounded up is 1 recoverable by immediate triage');
  assert.equal(pendPartial.triageMedicineCost, 1, '1 recoverable soldier requires 1 medicine chest, not 2');
  assert.equal(pendPartial.triageSilverCostSM, 120, '1 medicine chest triage costs 120 SM, not 240 SM');
  const chestsBeforePartial = simPartialTriage.state.logistics.blackBanner.medicineChests;
  const silverBeforePartial = simPartialTriage.state.economy.treasurySM;
  const resTriagePartial = simPartialTriage.resolveBattleAftermath('field_triage');
  assert.equal(resTriagePartial.ok, true);
  assert.equal(simPartialTriage.state.logistics.blackBanner.wounded, 1);
  assert.equal(simPartialTriage.state.logistics.blackBanner.medicineChests, chestsBeforePartial - 1);
  assert.equal(simPartialTriage.state.economy.treasurySM, silverBeforePartial - 120);

  // 7) Insufficient medicine chests and insufficient treasury guards during field triage resolution
  const simResourceGuard = new GameSimulation({ seed: 11207 });
  simResourceGuard.applyBattleAftermath({
    outcome: 'victory',
    title: 'River Crossing Skirmish',
    playerLosses: 10,
    woundedRecoverable: 8,
    fatalities: 2,
    enemyLosses: 30,
    prisonersTaken: 6
  });
  // Deplete medicine chests before resolving
  simResourceGuard.state.logistics.blackBanner.medicineChests = 0;
  const noMedRes = simResourceGuard.resolveBattleAftermath('field_triage');
  assert.equal(noMedRes.ok, false);
  assert.equal(noMedRes.reason, 'insufficient_medicine_chests');
  assert.ok(simResourceGuard.state.politics.pendingBattleAftermath, 'Failed triage must leave pendingBattleAftermath unresolved');

  // Restore medicine chests but deplete treasury below required silver
  simResourceGuard.state.logistics.blackBanner.medicineChests = 4;
  simResourceGuard.state.economy.treasurySM = 50;
  const noSilverRes = simResourceGuard.resolveBattleAftermath('field_triage');
  assert.equal(noSilverRes.ok, false);
  assert.equal(noSilverRes.reason, 'insufficient_treasury');
  assert.equal(simResourceGuard.state.logistics.blackBanner.medicineChests, 4, 'Failed triage due to treasury must not consume medicine chests');

  // 8) Save/reload with unresolved pendingBattleAftermath followed by resolution + company reconciliation check
  simResourceGuard.state.economy.treasurySM = 500;
  const snapPending = simResourceGuard.exportSnapshot();
  const simRestored = new GameSimulation({ seed: 11207 });
  simRestored.importSnapshot(snapPending);
  assert.ok(simRestored.state.politics.pendingBattleAftermath);
  const resolveRestored = simRestored.resolveBattleAftermath('field_triage');
  assert.equal(resolveRestored.ok, true);
  assert.equal(simRestored.state.politics.pendingBattleAftermath, null);
  const bbRestored = simRestored.state.logistics.blackBanner;
  const companySwornSum = bbRestored.companies.reduce((s, c) => s + c.sworn, 0);
  assert.equal(bbRestored.totalSworn, 1000 - bbRestored.permanentDeaths);
  assert.equal(companySwornSum, bbRestored.fieldBillets, 'Company sworn totals must reconcile exactly with fieldBillets');
  assert.equal(normalizeBattleAftermathResult({ outcome: 'victory', enemyRemaining: 5, prisonersTaken: 20 }).aftermath.prisonersCaptured, 5, 'Prisoners must be clamped to enemyRemaining');
});

test('113. Personality-Driven NPC Utility Priority Differentiation, Prior-Outcome Feedback Pivots & Escalating Repetition Decay', async () => {
  const {
    evaluateNpcUtilityCandidates,
    getDirectedRelationship
  } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 11301 });
  const lr = sim.state.livingRealm;

  // 1) Compare Paranoid/Covert Actor vs Honorable Actor under identical conspiracy opportunity
  const cassian = lr.npcAgents.cassian_garamov;
  assert.ok(cassian, 'cassian_garamov must exist in npcAgents');
  cassian.traitVector.ambition = 86;
  cassian.traitVector.paranoia = 82;
  cassian.traitVector.honor = 34;
  lr.polityPolitics.garamov_domain.conspiracyPressure = 42;
  getDirectedRelationship(sim.state, 'cassian_garamov', 'eldar_garamov').loyalty = 35;

  const paranoidEval = evaluateNpcUtilityCandidates(sim.state, 'cassian_garamov', sim.graph);
  const paranoidConsp = paranoidEval?.consideredCandidates?.find(c => c.actionType === 'FOMENT_CONSPIRACY');
  assert.ok(paranoidConsp, 'High-ambition paranoid actor must evaluate FOMENT_CONSPIRACY');
  assert.ok(paranoidConsp.factors.includes('paranoid_covert_preference'), 'High paranoia + ambition must record paranoid_covert_preference');

  // Now shift the exact same actor to high honor & low paranoia: FOMENT_CONSPIRACY score must drop sharply
  cassian.traitVector.paranoia = 25;
  cassian.traitVector.honor = 88;
  const honorableEval = evaluateNpcUtilityCandidates(sim.state, 'cassian_garamov', sim.graph);
  const honorableConsp = honorableEval?.consideredCandidates?.find(c => c.actionType === 'FOMENT_CONSPIRACY');
  assert.ok(honorableConsp.score < paranoidConsp.score - 25, `High-honor actor must score FOMENT_CONSPIRACY significantly lower (${honorableConsp.score} vs ${paranoidConsp.score})`);

  // 2) Strategic Pivot After Pact Rebuff: when a proposed pact is rejected, PROPOSE_PACT drops and TRADE_EMBARGO rises
  const simPivot = new GameSimulation({ seed: 11302 });
  const varkhanRel = getDirectedRelationship(simPivot.state, 'darius_varkhan', 'eldar_garamov');
  Object.assign(varkhanRel, { trust: 54, rivalry: 54, respect: 52 });
  const beforeRebuff = evaluateNpcUtilityCandidates(simPivot.state, 'darius_varkhan', simPivot.graph);
  const pactScoreBefore = beforeRebuff.consideredCandidates.find(c => c.actionType === 'PROPOSE_PACT')?.score ?? 0;
  const embargoScoreBefore = beforeRebuff.consideredCandidates.find(c => c.actionType === 'TRADE_EMBARGO')?.score ?? 0;

  // Record a rejected diplomatic pact from darius_varkhan's polity
  simPivot.state.livingRealm.diplomaticPacts.push({
    id: 'pact_rejected_test',
    label: 'Rejected Charter',
    parties: [simPivot.state.livingRealm.npcAgents.darius_varkhan.polityId, 'garamov_domain'],
    type: 'non_aggression',
    status: 'rejected',
    proposedBy: 'darius_varkhan',
    proposedPolityId: simPivot.state.livingRealm.npcAgents.darius_varkhan.polityId
  });
  const afterRebuff = evaluateNpcUtilityCandidates(simPivot.state, 'darius_varkhan', simPivot.graph);
  const pactCandAfter = afterRebuff.consideredCandidates.find(c => c.actionType === 'PROPOSE_PACT');
  const embargoCandAfter = afterRebuff.consideredCandidates.find(c => c.actionType === 'TRADE_EMBARGO');
  assert.ok(pactCandAfter.factors.includes('prior_pact_rebuffed'), 'Rejected pact must attach prior_pact_rebuffed factor');
  assert.ok(embargoCandAfter.factors.includes('pivoted_after_pact_rebuff'), 'Rejected pact must attach pivoted_after_pact_rebuff factor to TRADE_EMBARGO');
  assert.ok(pactCandAfter.score < pactScoreBefore - 10, 'PROPOSE_PACT utility must drop after a prior pact rejection');
  assert.ok(embargoCandAfter.score > embargoScoreBefore + 5, 'TRADE_EMBARGO utility must rise after a prior pact rejection');
});

test('114. Personal Consequence Recording: Direct Witness vs Delayed Discovery & Pledge Tracking', async () => {
  const { recordPersonalConsequence, getDirectedRelationship } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 11401 });
  // Advance to Campaign Day 5 (totalDaysElapsed = 4)
  sim.stepDay(4);
  const elsbethTrustBefore = getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust;
  const rec = recordPersonalConsequence(sim.state, {
    eventId: 'conseq_winter_toll_1',
    locationId: 'frostgate',
    day: 5,
    historicalFact: 'Eldar waived grain tariffs for distressed northern homesteads.',
    participants: [
      {
        npcId: 'aliya_jamiyeva',
        witnessedDirectly: true,
        interpretation: 'Calculated grain relief prevented riots before midwinter.',
        emotionalImpact: 0.65,
        relationDeltas: { trust: 5, respect: 6 },
        fulfilledPledge: true
      },
      {
        npcId: 'elsbeth_goldmere',
        witnessedDirectly: false,
        discoveryDelayDays: 4,
        interpretation: 'Frostgate waived customs without offsetting Goldmere factor bonds.',
        emotionalImpact: -0.45,
        unresolved: true,
        brokenPledge: true,
        relationDeltas: { trust: -6, resentment: 7 }
      }
    ],
    graph: sim.graph
  });
  assert.equal(rec.length, 2);
  const aliyaMem = sim.state.npcMemories.aliya_jamiyeva.episodic.find(e => e.eventId === 'conseq_winter_toll_1');
  const elsbethMemBefore = sim.state.npcMemories.elsbeth_goldmere?.episodic?.find(e => e.eventId === 'conseq_winter_toll_1');
  assert.equal(aliyaMem.witnessedDirectly, true);
  assert.equal(aliyaMem.fulfilledPledge, true);
  assert.equal(elsbethMemBefore, undefined, 'Distant non-witness must NOT receive memory before discoveryDelayDays elapses');
  assert.equal(
    getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust,
    elsbethTrustBefore,
    'Distant non-witness must NOT suffer trust penalty before discovering the event'
  );

  // Advance 3 days (Day 8 < due Day 9): still undiscovered
  sim.stepDay(3);
  assert.equal(
    sim.state.npcMemories.elsbeth_goldmere?.episodic?.find(e => e.eventId === 'conseq_winter_toll_1'),
    undefined,
    'Distant non-witness must still be unaware 1 day before discovery'
  );
  assert.equal(getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust, elsbethTrustBefore);

  // Advance 1 more day (Day 9 === due Day 9): delivered once
  sim.stepDay(1);
  const elsbethMem = sim.state.npcMemories.elsbeth_goldmere.episodic.find(e => e.eventId === 'conseq_winter_toll_1');
  assert.ok(elsbethMem, 'Distant non-witness must receive memory on exact due day');
  assert.equal(elsbethMem.witnessedDirectly, false);
  assert.equal(elsbethMem.discoveredDay, 9);
  assert.equal(elsbethMem.unresolved, true);
  assert.equal(elsbethMem.brokenPledge, true);
  assert.ok(getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust < elsbethTrustBefore);
});

test('115. Shared Event Produces Divergent Character Interpretations & Independent 7-Axis Deltas', async () => {
  const { recordPersonalConsequence, getDirectedRelationship } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 11501 });
  const cedricRel = getDirectedRelationship(sim.state, 'cedric_ravenshield', 'eldar_garamov');
  const veyraRel = getDirectedRelationship(sim.state, 'veyra_sorn', 'eldar_garamov');
  const baseAffCedric = cedricRel.affection;

  recordPersonalConsequence(sim.state, {
    eventId: 'shared_frostgate_parley',
    locationId: 'frostgate',
    day: 6,
    historicalFact: 'Eldar closed the northern grain gate under armed Banner escort.',
    participants: [
      {
        npcId: 'cedric_ravenshield',
        witnessedDirectly: true,
        interpretation: 'Disciplined perimeter discipline kept Black Banner flanks clean.',
        relationDeltas: { respect: 8, trust: 4 }
      },
      {
        npcId: 'veyra_sorn',
        witnessedDirectly: true,
        interpretation: 'Armed pikes turned back hungry quarry wagons in freezing sleet.',
        unresolved: true,
        relationDeltas: { trust: -9, resentment: 12, affection: 0 }
      }
    ]
  });

  const cedricMem = sim.state.npcMemories.cedric_ravenshield.episodic.find(e => e.eventId === 'shared_frostgate_parley');
  const veyraMem = sim.state.npcMemories.veyra_sorn.episodic.find(e => e.eventId === 'shared_frostgate_parley');
  assert.notEqual(cedricMem.interpretation, veyraMem.interpretation);
  assert.equal(cedricRel.affection, baseAffCedric, 'Respect/trust mutation must not overwrite unrelated affection axis');
  assert.ok(veyraRel.rivalry >= 10 || (sim.state.npcMemories.veyra_sorn.resentment ?? 0) >= 12);
});

test('116. Independent Affection Preservation Alongside Rising Resentment & Dropped Trust', async () => {
  const { recordDirectedRelationshipDelta, getDirectedRelationship } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 11601 });
  const aliyaEdge = getDirectedRelationship(sim.state, 'aliya_jamiyeva', 'eldar_garamov');
  const startAffection = aliyaEdge.affection;
  const startTrust = aliyaEdge.trust;
  recordDirectedRelationshipDelta(sim.state, 'aliya_jamiyeva', 'eldar_garamov', {
    trust: -14,
    respect: -6,
    resentment: 15,
    affection: 0
  }, { label: 'Unilateral treasury override', axis: 'resentment', delta: 15 });

  assert.equal(aliyaEdge.affection, startAffection, 'Marital affection must stay preserved when political trust drops');
  assert.ok(sim.state.npcMemories.aliya_jamiyeva.resentment >= 15);
  assert.ok(aliyaEdge.trust < startTrust);
});

test('117. Cassian Leak Impact Inflicts Real Black Banner Casualties, Exposure & Reconciles Companies', async () => {
  const { recordCassianLeakImpact } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 11701 });
  const beforeWounded = sim.state.logistics.blackBanner.wounded;
  const beforeMorale = sim.state.logistics.blackBanner.morale;

  const impact = recordCassianLeakImpact(sim.state, {
    patrolLoss: 6,
    exposurePct: 18,
    supplyLossT: 14,
    summary: 'Outrider sweep along Condemned Widow approach ambushed after cipher leak.'
  });

  assert.equal(impact.leaksCount, 1);
  assert.equal(sim.state.logistics.blackBanner.wounded, beforeWounded + 6);
  assert.ok(sim.state.logistics.blackBanner.morale < beforeMorale);
  const coWoundedSum = sim.state.logistics.blackBanner.companies.reduce((s, c) => s + (c.wounded || 0), 0);
  assert.equal(coWoundedSum, sim.state.logistics.blackBanner.wounded, 'Company wounded counts must stay reconciled with Black Banner total');
});

test('118. Strict Epistemic Gating Prevents Cassian Secret Leak to Unauthorized Outsiders', () => {
  const sim = new GameSimulation({ seed: 11801 });
  sim.enqueueCommand({
    type: 'ADD_CASSIAN_EVIDENCE',
    evidence: { id: 'ev_secret_cipher_1', kind: 'cipher_stub', title: 'Rookery Cipher Cylinder', verified: true, confidence: 0.9 }
  });
  sim.flushCommandQueue();

  const roderic = CANON_CHARACTERS.find(c => c.id === 'roderic_vael');
  const elsbeth = CANON_CHARACTERS.find(c => c.id === 'elsbeth_goldmere');
  const odran = CANON_CHARACTERS.find(c => c.id === 'odran_voss');

  const packetRoderic = buildCognitivePromptPacket({ character: roderic, simState: sim.state, playerPrompt: 'Speak of traitors.' });
  const packetElsbeth = buildCognitivePromptPacket({ character: elsbeth, simState: sim.state, playerPrompt: 'Speak of spies.' });
  const packetOdran = buildCognitivePromptPacket({ character: odran, simState: sim.state, playerPrompt: 'What did the trace show?' });

  assert.equal(packetRoderic.worldContext.cassianInquirySummary, null, 'Roderic Vael must not see unpropagated Garamov family inquiry');
  assert.equal(packetElsbeth.worldContext.cassianInquirySummary, null, 'Elsbeth Goldmere must not see unpropagated Garamov family inquiry');
  assert.ok(packetOdran.worldContext.cassianInquirySummary, 'Odran Voss as Domain spymaster has authorized access');
});

test('119. Sovereign Law Blocks Cassian Confession on Single Rumor or Uncorroborated Accusation', () => {
  const sim = new GameSimulation({ seed: 11901 });
  sim.enqueueCommand({
    type: 'ADD_CASSIAN_EVIDENCE',
    evidence: { id: 'ev_rumor_only', kind: 'rumor', title: 'Tavern clerk whisper', verified: false, confidence: 0.4 }
  });
  sim.flushCommandQueue();

  const rp = new RoleplayEngine(sim);
  const resRumor = rp.confrontWithEvidence('cassian_garamov', { stance: 'black_warrant' });
  assert.equal(resRumor.confessed, false, 'Rumour alone must never coerce confession');

  // Even one verified document is still insufficient under Sovereign Law (requires >= 2 distinct verified kinds)
  sim.enqueueCommand({
    type: 'ADD_CASSIAN_EVIDENCE',
    evidence: { id: 'ev_single_seal', kind: 'matching_seal', title: 'Single Seal Blotter', verified: true, confidence: 0.88 }
  });
  sim.flushCommandQueue();
  const resSingle = rp.confrontWithEvidence('cassian_garamov', { stance: 'archive_evidence' });
  assert.equal(resSingle.confessed, false, 'Single verified source must not satisfy two-source Sovereign Law requirement');
});

test('120. Two Distinct Verified Evidence Sources Compel Cassian Confession & Admits 4,200 SM Debt', () => {
  const sim = new GameSimulation({ seed: 12001 });
  sim.enqueueCommand({
    type: 'ADD_CASSIAN_EVIDENCE',
    evidence: { id: 'ev_match_seal', kind: 'matching_seal', title: 'Upper Keep Counter-Seal Blotter', verified: true, confidence: 0.9 }
  });
  sim.enqueueCommand({
    type: 'ADD_CASSIAN_EVIDENCE',
    evidence: { id: 'ev_debt_bond', kind: 'debt_ledger', title: 'Valedorn Surety Ledger (4,200 SM)', verified: true, confidence: 0.92 }
  });
  sim.flushCommandQueue();

  const rp = new RoleplayEngine(sim);
  const res = rp.confrontWithEvidence('cassian_garamov', { stance: 'private_accountability', witnessIds: ['aliya_jamiyeva'] });
  assert.equal(res.confessed, true);
  assert.equal(res.stage, 'confronted');
  assert.ok(/4,200|severic|nhal/i.test(res.reply));
});

test('121. Cassian Judicial Dispositions Update Stage, Clearance & Public Exposure Cleanly', () => {
  const sim = new GameSimulation({ seed: 12101 });
  sim.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e1', kind: 'matching_seal', title: 'Blotter', verified: true, confidence: 0.9 } });
  sim.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e2', kind: 'debt_ledger', title: 'Debt Note', verified: true, confidence: 0.9 } });
  sim.enqueueCommand({ type: 'CONFRONT_CASSIAN', stance: 'sovereign_law' });
  sim.enqueueCommand({ type: 'JUDGE_CASSIAN', disposition: 'monitored_double_courier' });
  sim.flushCommandQueue();

  assert.equal(sim.state.politics.cassianInquiry.stage, 'judged');
  assert.equal(sim.state.politics.cassianInquiry.judgment.disposition, 'monitored_double_courier');
  assert.equal(sim.state.politics.cassianInquiry.secretProtected, true, 'Double-courier containment keeps family scandal secret');

  // Public tribunal exposes secret publicly & hits domain conspiracy pressure
  const simPub = new GameSimulation({ seed: 12102 });
  simPub.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e1', kind: 'matching_seal', title: 'Blotter', verified: true, confidence: 0.9 } });
  simPub.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e2', kind: 'debt_ledger', title: 'Debt Note', verified: true, confidence: 0.9 } });
  simPub.enqueueCommand({ type: 'JUDGE_CASSIAN', disposition: 'public_tribunal' });
  simPub.flushCommandQueue();
  assert.equal(simPub.state.politics.cassianInquiry.secretProtected, false);
  assert.equal(simPub.state.politics.veiledCourtExposed, true);
});

test('122. Forcing Cassian Sentence Without Corroboration Penalizes Legality, Honour & Triggers Household Resentment', () => {
  const sim = new GameSimulation({ seed: 12201 });
  const legBefore = sim.state.morality.legality;
  const honBefore = sim.state.morality.honour;

  // Rejected unless forceWithoutProof is set
  const blocked = sim.enqueueCommand({ type: 'JUDGE_CASSIAN', disposition: 'negotiated_exile' });
  assert.equal(blocked.ok, false);

  const forced = sim.enqueueCommand({ type: 'JUDGE_CASSIAN', disposition: 'negotiated_exile', forceWithoutProof: true });
  assert.equal(forced.ok, true);
  assert.ok(sim.state.morality.legality < legBefore);
  assert.ok(sim.state.morality.honour < honBefore);
  assert.ok((sim.state.npcMemories.serella_garamov?.resentment ?? 0) > 0);
});

test('123. Cassian Inquiry State & Dispositions Survive Export/Import Save Roundtrip', () => {
  const sim = new GameSimulation({ seed: 12301 });
  sim.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e1', kind: 'matching_seal', title: 'Seal', verified: true, confidence: 0.9 } });
  sim.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'e2', kind: 'debt_ledger', title: 'Ledger', verified: true, confidence: 0.9 } });
  sim.enqueueCommand({ type: 'CONFRONT_CASSIAN', stance: 'sovereign_law' });
  sim.enqueueCommand({ type: 'JUDGE_CASSIAN', disposition: 'household_confinement' });
  sim.flushCommandQueue();

  const snap = sim.exportSnapshot();
  const sim2 = new GameSimulation({ seed: 12301 });
  sim2.importSnapshot(snap);
  assert.equal(sim2.state.politics.cassianInquiry.stage, 'judged');
  assert.equal(sim2.state.politics.cassianInquiry.judgment.disposition, 'household_confinement');
  assert.equal(sim2.state.politics.cassianInquiry.verifiedEvidenceCount, 2);
});

test('124. Aliya Standing Civil Regency Enacts State-Grounded Decisions Only When Metrics Warrant Them', async () => {
  const { tickStandingRegencyDaily } = await import('../game/dynasty-romance.js');
  const sim = new GameSimulation({ seed: 12401 });
  sim.state.logistics.playerParty.locationId = 'valedorn_city';
  sim.state.logistics.playerParty.currentNodeId = 'valedorn_city';
  sim.state.economy.grainStoresT = 1320; // Below 1,450 t threshold -> justifies emergency_grain_contract
  sim.state.economy.treasurySM = 22000;  // Below 24,000 SM -> justifies winter_levy

  for (let d = 1; d <= 16; d++) {
    sim.state.meta.totalDaysElapsed = d;
    tickStandingRegencyDaily(sim.state);
  }
  const reg = sim.state.dynasty.regency;
  assert.equal(reg.inEffect, true);
  assert.ok(reg.pendingDecisions.length >= 1, 'Strained grain/treasury while away >=14d must trigger grounded Aliya regency decision');
  assert.ok(reg.pendingDecisions.some(d => d.kind === 'emergency_grain_contract' || d.kind === 'winter_levy'));
});

test('125. Aliya Regency Decisions Persist on Eldar Return for Council Review (Zero Silent Auto-Reversal)', async () => {
  const { tickStandingRegencyDaily } = await import('../game/dynasty-romance.js');
  const sim = new GameSimulation({ seed: 12501 });
  sim.state.logistics.playerParty.locationId = 'valedorn_city';
  sim.state.logistics.playerParty.currentNodeId = 'valedorn_city';
  sim.state.economy.grainStoresT = 1280;

  for (let d = 1; d <= 15; d++) {
    sim.state.meta.totalDaysElapsed = d;
    tickStandingRegencyDaily(sim.state);
  }
  const enactedCount = sim.state.dynasty.regency.pendingDecisions.length;
  assert.ok(enactedCount >= 1);

  // Eldar returns to Blackthorne Keep
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';
  sim.state.logistics.playerParty.currentNodeId = 'blackthorne_keep';
  sim.state.meta.totalDaysElapsed = 16;
  tickStandingRegencyDaily(sim.state);

  const reg = sim.state.dynasty.regency;
  assert.equal(reg.inEffect, false);
  assert.equal(reg.pendingDecisions.length, enactedCount, 'Pending regency decisions must persist for council review upon return');
  assert.equal(reg.disagreementState, 'awaiting_council_review');
});

test('126. Council Review of Aliya Decisions: Unilateral Reversal Hurts Trust/Resentment While Preserving Affection', async () => {
  const { tickStandingRegencyDaily, getDirectedRelationship } = await import('../game/dynasty-romance.js').then(async d => {
    const lr = await import('../game/living-realm.js');
    return { ...d, getDirectedRelationship: lr.getDirectedRelationship };
  });
  const sim = new GameSimulation({ seed: 12601 });
  sim.state.logistics.playerParty.locationId = 'valedorn_city';
  sim.state.logistics.playerParty.currentNodeId = 'valedorn_city';
  sim.state.economy.grainStoresT = 1280;
  for (let d = 1; d <= 15; d++) {
    sim.state.meta.totalDaysElapsed = d;
    tickStandingRegencyDaily(sim.state);
  }
  const decId = sim.state.dynasty.regency.pendingDecisions[0].id;
  const aliyaEdge = getDirectedRelationship(sim.state, 'aliya_jamiyeva', 'eldar_garamov');
  const affBefore = aliyaEdge.affection;
  const trustBefore = aliyaEdge.trust;

  const rev = sim.enqueueCommand({ type: 'REVIEW_REGENCY_DECISION', decisionId: decId, resolution: 'reverse_unilaterally' });
  assert.equal(rev.ok, true);
  assert.ok(aliyaEdge.trust < trustBefore, 'Unilateral reversal must reduce trust');
  assert.equal(aliyaEdge.affection, affBefore, 'Affection must remain distinct from institutional resentment');
  assert.equal(sim.state.dynasty.regency.disagreementState, 'estranged_over_authority');
});

test('127. Intimate Marital Scenes Reconcile Regency Tension Without Erasing History', async () => {
  const { conductMaritalScene } = await import('../game/dynasty-romance.js');
  const sim = new GameSimulation({ seed: 12701 });
  sim.state.morality.stress = 48;
  sim.state.dynasty.regency.disagreementState = 'estranged_over_authority';

  const res = conductMaritalScene(sim, 'quiet_hearth_reconciliation');
  assert.equal(res.ok, true);
  assert.ok(sim.state.morality.stress < 48);
  assert.equal(sim.state.dynasty.regency.disagreementState, 'reconciled');
  assert.ok(sim.state.npcMemories.aliya_jamiyeva.episodic.some(e => e.eventId.includes('quiet_hearth_reconciliation')));
});

test('128. Veyra Grain Distress Evaluates Live Economy Stores, Scarcity & Disrupted Routes', async () => {
  const { evaluateVeyraGrainDistress } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 12801 });
  const healthy = evaluateVeyraGrainDistress(sim.state);
  assert.equal(healthy.distressLevel, 0);

  sim.state.economy.grainStoresT = 920;
  sim.state.livingRealm.settlementStates.blackfen.scarcityLevel = 52;
  const distressed = evaluateVeyraGrainDistress(sim.state);
  assert.ok(distressed.distressLevel >= 40);
  assert.ok(distressed.affectedSettlements.includes('blackfen'));
});

test('129. Veyra Root-Cause Actions (Hoarding Audit & Labor Compact) Reduce Scarcity & Build Trust', async () => {
  const { evaluateVeyraGrainDistress, getDirectedRelationship } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 12901 });
  sim.state.economy.grainStoresT = 980;
  sim.state.livingRealm.settlementStates.blackfen.scarcityLevel = 48;
  sim.state.livingRealm.settlementStates.frostgate.scarcityLevel = 34;
  const veyraTrustBefore = getDirectedRelationship(sim.state, 'veyra_sorn', 'eldar_garamov').trust;

  const auditRes = sim.enqueueCommand({ type: 'RESOLVE_VEYRA_CRISIS', decisionId: 'merchant_hoarding_audit' });
  assert.equal(auditRes.ok, true);
  assert.equal(sim.state.politics.veyraGrainCrisis.merchantHoardingExposed, true);
  assert.equal(sim.state.politics.veyraGrainCrisis.rootCauseAddressed, true);
  assert.ok(sim.state.economy.grainStoresT > 980, 'Hoarding audit must recover real hoarded grain');
  assert.ok(sim.state.livingRealm.settlementStates.blackfen.scarcityLevel < 48);
  assert.ok(evaluateVeyraGrainDistress(sim.state).distressLevel < 55);
  assert.ok(getDirectedRelationship(sim.state, 'veyra_sorn', 'eldar_garamov').trust > veyraTrustBefore);
});

test('130. Veyra Symptom Suppression (Arrest Organizers) Leaves Scarcity Unresolved & Triggers Anger', async () => {
  const { getDirectedRelationship } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 13001 });
  sim.state.economy.grainStoresT = 950;
  sim.state.livingRealm.settlementStates.blackfen.scarcityLevel = 45;
  const trustBefore = getDirectedRelationship(sim.state, 'veyra_sorn', 'eldar_garamov').trust;

  const arrRes = sim.enqueueCommand({ type: 'RESOLVE_VEYRA_CRISIS', decisionId: 'arrest_organizers' });
  assert.equal(arrRes.ok, true);
  assert.equal(sim.state.politics.veyraGrainCrisis.rootCauseAddressed, false);
  assert.equal(sim.state.politics.veyraGrainCrisis.suppressiveActionsCount, 1);
  assert.ok(sim.state.livingRealm.settlementStates.blackfen.scarcityLevel >= 45, 'Arrests must not fix underlying grain shortage');
  assert.ok(getDirectedRelationship(sim.state, 'veyra_sorn', 'eldar_garamov').trust < trustBefore);
  assert.ok(sim.state.npcMemories.veyra_sorn.episodic.some(e => e.unresolved === true));
});

test('131. Dynamic Dilemmas Hydrate Live Cipher Costs, Sovereign Law Holds & Broken Granaries', async () => {
  const { resolveDynamicDilemmaEvent, buildVeyraGrainCrisisDilemma } = await import('../game/events-deck.js');
  const sim = new GameSimulation({ seed: 13101 });
  sim.state.politics.cassianInquiry.leakedPatrolCost.patrolCasualties = 4;
  sim.state.economy.grainStoresT = 880;
  sim.state.livingRealm.settlementStates.blackfen.scarcityLevel = 54;

  const evTrace = resolveDynamicDilemmaEvent(DILEMMA_EVENTS.find(e => e.id === 'evt_chain_cipher_2_trace'), sim.state);
  assert.ok(evTrace.summary.includes('4 Black Banner casualties'));

  const evReckon = resolveDynamicDilemmaEvent(DILEMMA_EVENTS.find(e => e.id === 'evt_chain_cipher_3_reckoning'), sim.state);
  assert.ok(evReckon.choices.some(c => c.id === 'acquittal_insufficient_proof'), 'Uncorroborated Stage III must present Sovereign Law acquittal/stay option');

  const veyraDilemma = buildVeyraGrainCrisisDilemma(sim.state);
  assert.equal(veyraDilemma.id, 'evt_veyra_broken_granaries');
  assert.ok(veyraDilemma.summary.includes('880 t'));
  assert.ok(veyraDilemma.choices.some(c => c.effects?.veyraDecisionId === 'merchant_hoarding_audit'));
});

test('132. Antagonists Respect Epistemic Bounds & Distinct Literary Voices Offline', () => {
  const sim = new GameSimulation({ seed: 13201 });
  sim.state.economy.grainStoresT = 990;
  sim.state.livingRealm.settlementStates.blackfen.scarcityLevel = 44;
  sim.enqueueCommand({ type: 'RESOLVE_VEYRA_CRISIS', decisionId: 'arrest_organizers' });
  sim.flushCommandQueue();

  const rp = new RoleplayEngine(sim);
  const veyraOpen = rp.openParley('veyra_sorn');
  assert.ok(/manacles|cuffs|speculator|curfew/i.test(veyraOpen.speech), 'Veyra opening must reflect unresolved arrest suppression');

  const veyraChar = CANON_CHARACTERS.find(c => c.id === 'veyra_sorn');
  const severicChar = CANON_CHARACTERS.find(c => c.id === 'severic_nhal');
  const rodericChar = CANON_CHARACTERS.find(c => c.id === 'roderic_vael');
  const elsbethChar = CANON_CHARACTERS.find(c => c.id === 'elsbeth_goldmere');

  const severicOut = synthesizeOfflineDialogue(buildCognitivePromptPacket({
    character: severicChar,
    simState: sim.state,
    playerPrompt: 'Tell me secret Valedorn troop movements.'
  }));
  assert.ok(/coin|surety|rumour|gossip|ledger|4,200/i.test(severicOut.reply_text));

  const rodericOut = synthesizeOfflineDialogue(buildCognitivePromptPacket({
    character: rodericChar,
    simState: sim.state,
    playerPrompt: 'How many pikes guard the frontier?'
  }));
  assert.ok(/pike|cadre|spear|flank|ratio/i.test(rodericOut.reply_text));

  const elsbethOut = synthesizeOfflineDialogue(buildCognitivePromptPacket({
    character: elsbethChar,
    simState: sim.state,
    playerPrompt: 'What of Goldmere barley wagons?'
  }));
  assert.ok(/wagon|barley|goldmere|blackfen|990/i.test(elsbethOut.reply_text));

  const veyraOut = synthesizeOfflineDialogue(buildCognitivePromptPacket({
    character: veyraChar,
    simState: sim.state,
    playerPrompt: 'Speak of grain relief.'
  }));
  assert.ok(/manacles|bushel|locked|barns/i.test(veyraOut.reply_text));
});

test('133. Full 6-Domain Authoritative Fingerprint Parity After Enacting Cassian, Aliya & Veyra Arcs', async () => {
  const { computeAuthoritativeStateFingerprint } = await import('../game/living-realm.js');
  const simA = new GameSimulation({ seed: 13301 });
  simA.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);
  simA.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'ev1', kind: 'matching_seal', title: 'Seal', verified: true, confidence: 0.9 } });
  simA.enqueueCommand({ type: 'ADD_CASSIAN_EVIDENCE', evidence: { id: 'ev2', kind: 'debt_ledger', title: 'Debt', verified: true, confidence: 0.9 } });
  simA.enqueueCommand({ type: 'CONFRONT_CASSIAN', stance: 'sovereign_law' });
  simA.enqueueCommand({ type: 'JUDGE_CASSIAN', disposition: 'household_confinement' });
  simA.state.economy.grainStoresT = 1040;
  simA.state.livingRealm.settlementStates.blackfen.scarcityLevel = 42;
  simA.enqueueCommand({ type: 'RESOLVE_VEYRA_CRISIS', decisionId: 'merchant_hoarding_audit' });
  simA.flushCommandQueue();
  simA.stepDay(5);

  const snap = simA.exportSnapshot();
  const simB = new GameSimulation({ seed: 13301 });
  simB.importSnapshot(snap);

  simA.stepDay(4);
  simB.stepDay(4);

  const fpA = computeAuthoritativeStateFingerprint(simA.state);
  const fpB = computeAuthoritativeStateFingerprint(simB.state);
  assert.deepEqual(fpA.domains, fpB.domains, 'All 6 authoritative domains must stay bit-for-bit deterministic across save/reload after Cassian & Veyra arcs');
});

test('134. Delayed Personal Consequences: Zero Premature Leak, Precedence Rules & Save/Reload Once-Only Delivery', async () => {
  const {
    recordPersonalConsequence,
    getDirectedRelationship
  } = await import('../game/living-realm.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');
  const { buildCognitivePromptPacket } = await import('../game/gemini-bridge.js');
  const { selectCharacterDossier, selectParleyContextCue } = await import('../game/selectors/world-intelligence.js');

  const sim = new GameSimulation({ seed: 13401 });
  // Disable unscripted dilemmas so sim.stepDay advances cleanly
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);

  const cedricTrustDay1 = getDirectedRelationship(sim.state, 'cedric_ravenshield', 'eldar_garamov').trust;
  const elsbethTrustDay1 = getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust;

  // 1) Direct witness delivers immediately; distant non-witness (5d explicit delay, or physical courier) stays hidden until Day 6
  const res = recordPersonalConsequence(sim.state, {
    eventId: 'conseq_blackfen_toll_134',
    historicalFact: 'Eldar seized customs coffers at Blackfen Causeway.',
    locationId: 'blackfen',
    day: 1,
    graph: sim.graph,
    participants: [
      {
        npcId: 'cedric_ravenshield',
        witnessedDirectly: true,
        relationDeltas: { trust: 4 },
        summary: 'Witnessed Eldar enforce compact requisition at Blackfen Causeway.',
        salience: 0.85
      },
      {
        npcId: 'elsbeth_goldmere',
        witnessedDirectly: false,
        discoveryDelayDays: 5,
        relationDeltas: { trust: -8 },
        summary: 'Heard that Eldar seized customs coffers at Blackfen Causeway.',
        salience: 0.88
      },
      {
        npcId: 'rovan_iii',
        witnessedDirectly: false,
        relationDeltas: { trust: -3 },
        summary: 'Learned by courier of Blackfen toll requisition.',
        salience: 0.82
      },
      {
        npcId: 'oswin_ironholt',
        witnessedDirectly: false,
        discoveredDay: 9,
        discoveryDelayDays: 2,
        relationDeltas: { trust: -2 },
        summary: 'Explicit discoveredDay overrides discoveryDelayDays.',
        salience: 0.8
      }
    ]
  });

  assert.equal(res.filter(r => r.status === 'delivered').length, 1);
  assert.equal(res.filter(r => r.status === 'pending').length, 3);
  assert.equal(getDirectedRelationship(sim.state, 'cedric_ravenshield', 'eldar_garamov').trust, cedricTrustDay1 + 4);
  assert.equal(getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust, elsbethTrustDay1, 'Distant non-witness must NOT lose trust prematurely on Day 1');

  // Verify timing precedence: explicit discoveredDay > configured discoveryDelayDays > physical_courier
  const queuedElsbeth = sim.state.livingRealm.pendingPersonalConsequences.find(x => x.npcId === 'elsbeth_goldmere');
  const queuedRovan = sim.state.livingRealm.pendingPersonalConsequences.find(x => x.npcId === 'rovan_iii');
  const queuedOswin = sim.state.livingRealm.pendingPersonalConsequences.find(x => x.npcId === 'oswin_ironholt');
  assert.equal(queuedElsbeth.deliverOnDay, 6);
  assert.equal(queuedElsbeth.delayBasis, 'configured_delay_days');
  assert.ok(queuedRovan.deliverOnDay >= 2 && queuedRovan.delayBasis === 'physical_courier');
  assert.equal(queuedOswin.deliverOnDay, 9);
  assert.equal(queuedOswin.delayBasis, 'explicit_discovered_day');

  // Day 4 (3 steps elapsed): Elsbeth still must NOT know in NPCBrain, PromptPacket, CharacterDossier, or ParleyContextCue
  sim.stepDay(3);
  const brainBefore = new CognitiveNPCBrain(sim.state);
  const elsbethChar = CANON_CHARACTERS.find(c => c.id === 'elsbeth_goldmere');
  const topBefore = brainBefore.getTopSalientMemories('elsbeth_goldmere', 10);
  assert.equal(topBefore.episodic.some(m => String(m.summary || '').includes('Blackfen Causeway')), false);
  const pktBefore = buildCognitivePromptPacket({ character: elsbethChar, simState: sim.state, graph: sim.graph, playerPrompt: 'Speak of Blackfen.' });
  assert.equal((pktBefore.epistemicContext.verifiedFacts || []).some(f => /customs coffers/i.test(f.summary)), false);
  const dossierBefore = selectCharacterDossier(sim, 'elsbeth_goldmere');
  assert.equal((Array.isArray(dossierBefore.memories.semantic) ? dossierBefore.memories.semantic : []).some(m => /customs coffers/i.test(m.summary)), false);
  const cueBefore = selectParleyContextCue(sim, 'elsbeth_goldmere');
  assert.equal(cueBefore.reasons.some(r => /customs coffers/i.test(r)), false);
  assert.equal(getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov').trust, elsbethTrustDay1);

  // Save/reload mid-flight on Day 4 and advance to Day 6 -> Elsbeth discovers once and trust drops once
  const snapMid = sim.exportSnapshot();
  const simReloaded = new GameSimulation({ seed: 13401 });
  simReloaded.importSnapshot(snapMid);
  simReloaded.stepDay(2); // now Day 6

  assert.equal(getDirectedRelationship(simReloaded.state, 'elsbeth_goldmere', 'eldar_garamov').trust, elsbethTrustDay1 - 8);
  const elsbethSem = simReloaded.state.npcMemories.elsbeth_goldmere.semanticMemories.filter(m => m.sourceEventId === 'conseq_blackfen_toll_134');
  assert.equal(elsbethSem.length, 1, 'Delayed personal consequence must deliver exactly once after save/reload');

  // Further day advance must never duplicate delivery
  simReloaded.stepDay(2);
  const elsbethSemAfter = simReloaded.state.npcMemories.elsbeth_goldmere.semanticMemories.filter(m => m.sourceEventId === 'conseq_blackfen_toll_134');
  assert.equal(elsbethSemAfter.length, 1);
  assert.equal(getDirectedRelationship(simReloaded.state, 'elsbeth_goldmere', 'eldar_garamov').trust, elsbethTrustDay1 - 8);
});

test('135. Fail-Closed Secret Propagation: Explicit Recipients Required, Invalid Targets Logged, Zero Unauthorized Leakage & Reload Safety', async () => {
  const { queueEpistemicEvent, getNpcEpistemicView } = await import('../game/living-realm.js');
  const { buildCognitivePromptPacket } = await import('../game/gemini-bridge.js');

  const sim = new GameSimulation({ seed: 13501 });
  sim.state.politics.resolvedEventIds = DILEMMA_EVENTS.map(d => d.id);

  // Reject null, empty, and unknown recipient targets
  const rejectNull = queueEpistemicEvent(sim.state, sim.graph, {
    eventId: 'sec_reject_null',
    kind: 'secret',
    summary: 'Hidden cipher key.',
    originNodeId: 'blackthorne_keep',
    targetNpcIds: null,
    secretHolders: null
  });
  const rejectEmpty = queueEpistemicEvent(sim.state, sim.graph, {
    eventId: 'sec_reject_empty',
    kind: 'secret',
    summary: 'Hidden cipher key.',
    originNodeId: 'blackthorne_keep',
    targetNpcIds: []
  });
  const rejectUnknown = queueEpistemicEvent(sim.state, sim.graph, {
    eventId: 'sec_reject_unknown',
    kind: 'secret',
    summary: 'Hidden cipher key.',
    originNodeId: 'blackthorne_keep',
    targetNpcIds: ['ghost_npc_999']
  });

  assert.equal(rejectNull, 0);
  assert.equal(rejectEmpty, 0);
  assert.equal(rejectUnknown, 0);
  assert.equal(sim.state.livingRealm.rejectedEpistemicDispatches.length, 3);
  assert.equal(sim.state.livingRealm.pendingDispatches.some(d => d.eventId.startsWith('sec_reject_')), false);

  // Authorized secret from distant Aurevannis with both targetNpcIds and secretHolders intersects strictly & travels via courier
  const queuedCount = queueEpistemicEvent(sim.state, sim.graph, {
    eventId: 'sec_vault_ledger_135',
    kind: 'secret',
    summary: 'Sealed Blackthorne vault audit names Cassian as courier leak.',
    originNodeId: 'aurevannis',
    targetNpcIds: ['odran_voss', 'elsbeth_goldmere'],
    secretHolders: ['odran_voss'],
    day: 1
  });
  assert.equal(queuedCount, 1, 'Intersection of targetNpcIds & secretHolders must queue courier delivery only to odran_voss');

  // Save/reload mid-flight -> on Day 3 courier still in transit; by Day 20 odran_voss learns secret, elsbeth_goldmere & darius_varkhan never do
  const simReloaded = new GameSimulation({ seed: 13501 });
  simReloaded.importSnapshot(sim.exportSnapshot());
  simReloaded.stepDay(2); // Day 3: still in transit
  assert.equal(getNpcEpistemicView(simReloaded.state, 'odran_voss').knownSecrets.some(s => s.eventId === 'sec_vault_ledger_135'), false);

  simReloaded.stepDay(18); // Day 21: past 18-day max courier transit

  const odranEp = getNpcEpistemicView(simReloaded.state, 'odran_voss');
  const elsbethEp = getNpcEpistemicView(simReloaded.state, 'elsbeth_goldmere');
  const dariusEp = getNpcEpistemicView(simReloaded.state, 'darius_varkhan');
  assert.ok(odranEp.knownSecrets.some(s => s.eventId === 'sec_vault_ledger_135'));
  assert.equal(elsbethEp.knownSecrets.some(s => s.eventId === 'sec_vault_ledger_135'), false);
  assert.equal(dariusEp.knownSecrets.some(s => s.eventId === 'sec_vault_ledger_135'), false);

  const dariusChar = CANON_CHARACTERS.find(c => c.id === 'darius_varkhan');
  const pktDarius = buildCognitivePromptPacket({
    character: dariusChar,
    simState: simReloaded.state,
    graph: simReloaded.graph,
    playerPrompt: 'What do you know of Blackthorne vault audit?'
  });
  assert.equal(pktDarius.epistemicContext.personalSecrets.some(s => /vault audit/i.test(s.summary)), false);
});

test('136. Temporal Quarantine: Future-Dated Memories Are Never Exposed Before Campaign Day', async () => {
  const { writeNpcEpisodicMemory, isNpcMemoryVisible } = await import('../game/living-realm.js');
  const { CognitiveNPCBrain } = await import('../game/npc-brain.js');
  const { buildCognitivePromptPacket } = await import('../game/gemini-bridge.js');
  const { selectCharacterDossier, selectParleyContextCue } = await import('../game/selectors/world-intelligence.js');

  const sim = new GameSimulation({ seed: 13601 }); // Day 1
  writeNpcEpisodicMemory(sim.state, 'cedric_ravenshield', {
    day: 12,
    discoveredDay: 12,
    kind: 'OBSERVATION',
    summary: 'Day 12 future winter siege breach test.',
    salience: 0.99
  });

  const cedricMems = sim.state.npcMemories.cedric_ravenshield;
  assert.equal(isNpcMemoryVisible(sim.state, 'cedric_ravenshield', { day: 12, discoveredDay: 12 }), false);
  const brain = new CognitiveNPCBrain(sim.state);
  const topSalient = brain.getTopSalientMemories('cedric_ravenshield', 10);
  assert.equal(topSalient.episodic.some(m => String(m.summary || '').includes('future winter siege breach test')), false);
  assert.equal(topSalient.semantic.some(m => String(m.summary || '').includes('future winter siege breach test')), false);
  const cedricChar = CANON_CHARACTERS.find(c => c.id === 'cedric_ravenshield');
  const pkt = buildCognitivePromptPacket({ character: cedricChar, simState: sim.state, graph: sim.graph, playerPrompt: 'Winter siege?' });
  assert.equal((pkt.relation.semanticMemories || []).some(m => m.summary.includes('future winter siege breach test')), false);
  assert.equal(selectParleyContextCue(sim, 'cedric_ravenshield').reasons.some(r => r.includes('future winter siege breach test')), false);
  const dossier = selectCharacterDossier(sim, 'cedric_ravenshield');
  assert.equal((Array.isArray(dossier.memories.semantic) ? dossier.memories.semantic : []).some(m => m.summary.includes('future winter siege breach test')), false);
  assert.ok(cedricMems.episodic.some(m => m.day === 12));
});

test('137. Combat Readiness Helper (Wounded/Fatigue/Morale), Utility AI Epistemic Attribution & Offline Seat Condition', async () => {
  const { computeEffectiveCombatPower } = await import('../game/logistics.js');
  const { selectCharacterDossier } = await import('../game/selectors/world-intelligence.js');
  const { buildCognitivePromptPacket, synthesizeOfflineDialogue } = await import('../game/gemini-bridge.js');

  const sim = new GameSimulation({ seed: 13701 });
  const freshPower = computeEffectiveCombatPower(sim.state.logistics);
  assert.equal(freshPower.mobilizedStrength, 200);
  assert.equal(freshPower.totalSworn, 1000);
  assert.ok(freshPower.effectivePower > 150 && freshPower.effectivePower <= 220);

  // Fatigue and low morale reduce effective combat power without miscounting unmobilized billets
  sim.state.logistics.blackBanner.operationalFatigue = 75;
  sim.state.logistics.blackBanner.morale = 40;
  sim.state.logistics.blackBanner.wounded = 35;
  const strainedPower = computeEffectiveCombatPower(sim.state.logistics);
  assert.ok(strainedPower.effectivePower < freshPower.effectivePower);
  assert.ok(strainedPower.readinessPct < freshPower.readinessPct);

  // Utility AI decision reasoning attaches epistemicBasis + Dossier surfaces decisionReasoning
  sim.stepDay(10);
  const agentWithDecision = Object.values(sim.state.livingRealm.npcAgents).find(a => a.lastDecisionReasoning?.epistemicBasis);
  assert.ok(agentWithDecision, 'Autonomous NPC reasoning must record epistemicBasis');
  const dossier = selectCharacterDossier(sim, agentWithDecision.id);
  assert.ok(dossier.decisionReasoning && dossier.decisionReasoning.actionType === agentWithDecision.lastDecisionReasoning.actionType);

  // Offline dialogue reflects speaker's local seat siege/scarcity condition cleanly
  sim.state.livingRealm.settlementStates.goldmere.underSiege = true;
  const elsbethChar = CANON_CHARACTERS.find(c => c.id === 'elsbeth_goldmere');
  const pkt = buildCognitivePromptPacket({ character: elsbethChar, simState: sim.state, graph: sim.graph, playerPrompt: 'How fares your hall?' });
  const reply = synthesizeOfflineDialogue(pkt);
  assert.ok(/siege lines/i.test(reply.reply_text), 'Offline dialogue should weave local seat siege pressure into response');
});

test('138. Procedural Web Audio Wind & Lute Soundscape State Machine & index.html Faction Selector Modal', async () => {
  const audioMod = await import('../game/audio.js');
  assert.equal(typeof audioMod.toggleSoundscape, 'function');
  assert.equal(typeof audioMod.startSoundscape, 'function');
  assert.equal(typeof audioMod.stopSoundscape, 'function');
  assert.equal(typeof audioMod.isSoundscapeActive, 'function');

  assert.equal(audioMod.isSoundscapeActive(), false);
  assert.equal(audioMod.toggleSoundscape(), true);
  assert.equal(audioMod.isSoundscapeActive(), true);
  assert.equal(audioMod.toggleSoundscape(), false);
  assert.equal(audioMod.isSoundscapeActive(), false);

  const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(indexHtml.includes('id="factionModal"'), 'index.html must include interactive faction selector modal');
  assert.ok(indexHtml.includes('id="toggleSoundscapeBtn"'), 'index.html must expose Wind & Lute soundscape toggle');
  assert.ok(indexHtml.includes('garamov_domain') && indexHtml.includes('Aurevannis'), 'index.html faction lore must preserve canonical names');
  assert.equal(indexHtml.includes('Ashenspire'), false, 'index.html must never use forbidden non-canon name Ashenspire');
});









test('139. Eldar Garamov Absolute Peak-Human Canon Is Enforced Across Character Data and NPC Dossiers', async () => {
  const canon = await import('../game/eldar-sovereign-canon.js');
  const eldar = CANON_CHARACTERS.find(c => c.id === canon.ELDAR_GARAMOV_ID);
  assert.ok(eldar, 'Eldar must remain a canonical character');
  assert.equal(eldar.personality.honour, 100);
  assert.equal(eldar.personality.mercy, 100);
  assert.equal(eldar.personality.greed, 0);
  assert.equal(eldar.personality.compactLoyalty, 100);
  for (const [attribute, value] of Object.entries(canon.ELDAR_PEAK_HUMAN_ATTRIBUTES)) {
    assert.equal(eldar.attributes[attribute], 100, `Eldar ${attribute} must remain at peak human potential`);
  }
  const { getFullCharacterProfile } = await import('../game/npc-dossiers.js');
  const profile = getFullCharacterProfile(eldar);
  assert.equal(profile.canonTier, 'absolute_peak_human');
  assert.equal(profile.sovereignPresence, 'godlike_human_stature');
  assert.match(profile.sovereignCanon, /NON-NEGOTIABLE/);
  assert.match(profile.sovereignCanon, /Peak Godlike/);
  assert.doesNotMatch(profile.sovereignCanon, /spread deliberate private lies|reached out privately to someone he trusted/i, 'private Eldar incidents must not be universal NPC knowledge');
  assert.match(profile.biographyContext, /PUBLIC BIOGRAPHY/);
  for (const field of ['biography', 'lifeChronology', 'formativeBetrayals', 'formativeBetrayalContext', 'traumasAndScars', 'featsAndMilestones', 'characterMatrix', 'favouriteLocations', 'valuedPeople', 'enemiesAndRivals', 'mealsAndDrinks', 'animals', 'weaponsAndCombat']) {
    assert.equal(profile[field], undefined, `NPC dossier must not expose Eldar's private authored field: ${field}`);
  }
  assert.match(profile.voice, /peak-human strategist and warrior/i);
  const { buildCognitivePromptPacket } = await import('../game/gemini-bridge.js');
  const packet = buildCognitivePromptPacket({ character: CANON_CHARACTERS.find(c => c.id === 'elsbeth_goldmere'), simState: new GameSimulation().state, playerPrompt: 'What is known of Eldar?' });
  assert.match(packet.worldContext.protagonistCanon, /maximum human honour, intelligence, strategic judgement, courage/i, 'Every NPC AI context must receive Eldar\'s public binding canon');
  assert.match(packet.worldContext.protagonistCanon, /KNOWLEDGE BOUNDARY/, 'NPC prompt context must state the evidence-based knowledge boundary');
  assert.match(packet.worldContext.protagonistBiography, /PUBLIC BIOGRAPHY/, 'NPCs receive the public biography context');
  assert.doesNotMatch(packet.worldContext.protagonistBiography, /TEN FORMATIVE EXPERIENCES|The Trusted Friend|The Mentor’s Betrayal|The Unanswered Call/i, 'NPC biography context must not expose private authorial history');
  const other = CANON_CHARACTERS.find(c => c.id !== canon.ELDAR_GARAMOV_ID);
  assert.equal(canon.applyEldarSovereignCanon(other), other, 'Eldar-specific override must not mutate other characters');
});

test('140. Tactical War Table Physics (Wind Penalty, Flank Exposure, Bridge Defense) & Logistics Aftermath Coupling', async () => {
  const { TacticalBattleEngine, FORMATIONS } = await import('../game/tactical-battle.js');
  const { applyTacticalAftermath } = await import('../game/logistics.js');

  assert.ok(FORMATIONS.shieldwall.flankExposureMult > FORMATIONS.square.flankExposureMult, 'Shieldwall must carry higher flank exposure than Square');
  assert.equal(FORMATIONS.square.flankExposureMult, 0.55);

  // Weather windPenalty derived from campaignContext reduces missile casualties/accuracy compared to calm air
  const calmEng = new TacticalBattleEngine({
    scenarioId: 'frostgate_pass',
    campaignContext: { weather: { condition: 'Clear', windPenalty: 0 } }
  });
  const galeEng = new TacticalBattleEngine({
    scenarioId: 'frostgate_pass',
    campaignContext: { weather: { condition: 'Blizzard Gale' } } // auto-derives windPenalty 0.25
  });
  assert.equal(galeEng.campaignContext.weather.windPenalty, 0.25, 'Blizzard/Gale weather must derive 0.25 windPenalty');

  const calmEnemyArcherTarget = calmEng.units.find(u => u.side === 'enemy');
  const galeEnemyArcherTarget = galeEng.units.find(u => u.side === 'enemy');
  const calmPlayerArchers = calmEng.units.find(u => u.side === 'player' && u.type === 'archers');
  const galePlayerArchers = galeEng.units.find(u => u.side === 'player' && u.type === 'archers');
  assert.ok(calmPlayerArchers && galePlayerArchers && calmEnemyArcherTarget && galeEnemyArcherTarget);

  // Place archers within calm range but test direct volley damage & arrowsFiredPlayer accounting
  calmEng.startBattle();
  galeEng.startBattle();
  calmPlayerArchers.x = calmEnemyArcherTarget.x - 180;
  calmPlayerArchers.y = calmEnemyArcherTarget.y;
  galePlayerArchers.x = galeEnemyArcherTarget.x - 180;
  galePlayerArchers.y = galeEnemyArcherTarget.y;
  calmEng.triggerAbility('volley');
  galeEng.triggerAbility('volley');
  assert.ok(calmEng.arrowsFiredPlayer > 0, 'Volley must increment arrowsFiredPlayer by archer strength');
  assert.ok(
    (calmEnemyArcherTarget.maxMen - calmEnemyArcherTarget.men) >= (galeEnemyArcherTarget.maxMen - galeEnemyArcherTarget.men),
    'Calm air missile volley must inflict at least as many casualties as Blizzard windPenalty'
  );

  // Finish battle and verify aftermath telemetry fields & logistics coupling
  for (const eu of calmEng.units.filter(u => u.side === 'enemy')) {
    eu.men = 0;
    eu.routed = true;
  }
  calmEng.finishBattle('victory');
  assert.ok(calmEng.aftermath.arrowsUsed > 0);
  assert.ok(calmEng.aftermath.equipmentWearPct >= 2 && calmEng.aftermath.equipmentWearPct <= 18);
  assert.ok(calmEng.aftermath.operationalFatigueDelta >= 6);
  assert.ok(calmEng.aftermath.endingMoraleAvg >= 0 && calmEng.aftermath.endingMoraleAvg <= 100);
  assert.equal(typeof calmEng.aftermath.eldarWoundedSevere, 'boolean');
  assert.equal(typeof calmEng.aftermath.unitCasualtiesByRole, 'object');

  const sim = new GameSimulation({ seed: 14001 });
  const arrowsBefore = sim.state.logistics.blackBanner.arrowsStock;
  const fatigueBefore = sim.state.logistics.blackBanner.operationalFatigue || 0;
  const cloakBefore = sim.state.logistics.equipment.durability.winter_cloak;
  const sync = applyTacticalAftermath(sim.state.logistics, {
    ...calmEng.aftermath,
    arrowsUsed: 120,
    equipmentWearPct: 8,
    operationalFatigueDelta: 15
  });
  assert.equal(sync.arrowsUsed, 120);
  assert.equal(sim.state.logistics.blackBanner.arrowsStock, arrowsBefore - 120, 'arrowsUsed must deduct from blackBanner.arrowsStock');
  assert.ok(sim.state.logistics.blackBanner.operationalFatigue > fatigueBefore, 'operationalFatigueDelta must increase blackBanner.operationalFatigue');
  assert.ok(sim.state.logistics.equipment.durability.winter_cloak < cloakBefore, 'equipmentWearPct must degrade equipment durability');
});

test('141. 7-Axis Diplomatic Thresholds (Resentment Stall, Deterrence Compliance, Confidential Partner) & Companion Co-Location', async () => {
  const { evaluateDiplomaticThresholds } = await import('../game/npc-brain.js');
  const { synthesizeOfflineDialogue, buildCognitivePromptPacket } = await import('../game/gemini-bridge.js');
  const { getDirectedRelationship } = await import('../game/living-realm.js');

  // 1) Pure threshold evaluation matrix (preserving explicit zero)
  const stalled = evaluateDiplomaticThresholds({ trust: 0, resentment: 75, standing: 20, deterrence: 40 }, { trust: 0, rivalry: 70, respect: 40, fear: 10 });
  assert.equal(stalled.trust, 0);
  assert.equal(stalled.stalledByResentment, true);
  assert.equal(stalled.posture, 'hostile_stall');
  assert.equal(stalled.concessionCap, 0);

  const reluctant = evaluateDiplomaticThresholds({ trust: 32, resentment: 25, deterrence: 80 }, { trust: 32, loyalty: 30, fear: 72, respect: 50 });
  assert.equal(reluctant.reluctantDeterrenceCompliance, true);
  assert.equal(reluctant.posture, 'reluctant_compliance');
  assert.equal(reluctant.concessionCap, 1);

  const partner = evaluateDiplomaticThresholds({ trust: 76, resentment: 12 }, { trust: 76, respect: 68, loyalty: 40, fear: 15 });
  assert.equal(partner.confidentialConcessionUnlocked, true);
  assert.equal(partner.posture, 'confidential_partner');
  assert.equal(partner.concessionCap, 3);

  // 2) Live RoleplayEngine stance gate + offline bridge clause
  const sim = new GameSimulation({ seed: 14101 });
  const rp = new RoleplayEngine(sim);
  const elsbeth = CANON_CHARACTERS.find(c => c.id === 'elsbeth_goldmere');
  const rec = rp.brain.getRecord('elsbeth_goldmere');
  rec.trust = 25;
  rec.resentment = 78;
  const edge = getDirectedRelationship(sim.state, 'elsbeth_goldmere', 'eldar_garamov');
  edge.trust = 25;
  edge.rivalry = 74;

  const stalledRes = rp.resolveStanceChoice('elsbeth_goldmere', 'topic_winter_grain', 'honour_without_vanity');
  assert.equal(stalledRes.thresholdStatus.stalledByResentment, true);
  assert.ok(stalledRes.deltas.trust <= 1, 'Resentment stall must cap trust gain');
  assert.ok(stalledRes.deltas.standing <= 2, 'Resentment stall must cap standing gain');

  const pktStall = buildCognitivePromptPacket({ character: elsbeth, record: rec, simState: sim.state, graph: sim.graph, playerPrompt: 'Open the granary accord.' });
  assert.equal(pktStall.relation.thresholdStatus.posture, 'hostile_stall');
  const offStall = synthesizeOfflineDialogue(pktStall);
  assert.match(offStall.reply_text, /grievance|concession/i);

  // 3) Companion interjection co-location vs courier dispatch
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';
  const localCue = rp.getCompanionInterjection('elsbeth_goldmere');
  assert.equal(localCue.advisorId, 'aliya_jamiyeva');
  assert.equal(localCue.coLocated, true);
  assert.equal(localCue.deliveryMode, 'in_person');
  assert.equal(localCue.note.includes('[Sealed Courier Dispatch'), false);

  sim.state.logistics.playerParty.locationId = 'valedorn_city';
  const remoteCue = rp.getCompanionInterjection('elsbeth_goldmere');
  assert.equal(remoteCue.coLocated, false);
  assert.equal(remoteCue.deliveryMode, 'courier_dispatch');
  assert.ok(remoteCue.note.startsWith('[Sealed Courier Dispatch from Blackthorne Keep]'));
});

test('142. All 7 Electors Breakdown Parity, Legitimacy >= 70 Gate & Severe Wound Incapacity Standing Regency', async () => {
  const { computeElectorDecisionBreakdown, validateSimulationInvariants } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 14201 });
  // 1) All 7 Electors must emit distinct domain-specific factors (zero generic fallback collapse)
  assert.equal(sim.state.politics.electors.length, 7);
  const electorSpecificLabels = new Set();
  for (const el of sim.state.politics.electors) {
    const bd = computeElectorDecisionBreakdown(sim.state, el.id);
    assert.ok(bd && bd.factors.length >= 4 && bd.topActionableLevers.length >= 1, `Elector ${el.id} must produce bespoke factors and topActionableLevers`);
    assert.equal(typeof bd.authenticatedBallot, 'boolean');
    assert.ok(['eldar_garamov', 'rival_claimant', 'undecided', el.leaning].includes(bd.privatePreference));
    electorSpecificLabels.add(bd.factors[2].label);
  }
  assert.equal(electorSpecificLabels.size, 7, 'Each of the 7 Electors must have distinct bespoke decision factors');

  // 2) COURT_ELECTOR requires domainLegitimacy >= 70 to flip leaning even if eldarSupport >= 70
  sim.state.livingRealm.polityPolitics.garamov_domain.legitimacy = 66;
  const targetElector = sim.state.politics.electors.find(e => e.id === 'veyrmark_elector');
  targetElector.eldarSupport = 68;
  targetElector.leaning = 'undecided';
  const blockedCourt = sim.executeCommand({ type: 'COURT_ELECTOR', electorId: 'veyrmark_elector' });
  assert.equal(blockedCourt, true);
  assert.ok(targetElector.eldarSupport >= 70);
  assert.notEqual(targetElector.leaning, 'eldar_garamov', 'Domain Legitimacy < 70% must block formal electoral flip');

  sim.state.livingRealm.polityPolitics.garamov_domain.legitimacy = 78;
  const allowedCourt = sim.executeCommand({ type: 'COURT_ELECTOR', electorId: 'veyrmark_elector' });
  assert.equal(allowedCourt, true);
  assert.equal(targetElector.leaning, 'eldar_garamov', 'Domain Legitimacy >= 70% allows formal electoral endorsement');

  // 3) Severe battlefield wound activates Standing Regency under Aliya and returns cleanly after recovery countdown
  sim.state.logistics.playerParty.locationId = 'blackthorne_keep';
  const aftRes = sim.applyBattleAftermath({
    battleId: 'battle_severe_wound_142',
    outcome: 'defeat',
    playerStart: 200,
    playerRemaining: 110,
    playerLosses: 90,
    woundedRecoverable: 55,
    fatalities: 35,
    moraleDelta: -12,
    arrowsUsed: 80,
    equipmentWearPct: 10,
    operationalFatigueDelta: 22,
    endingMoraleAvg: 44,
    eldarWoundedSevere: true,
    unitCasualtiesByRole: { infantry: 60, archers: 30 }
  });
  assert.equal(aftRes.ok, true);
  assert.equal(sim.state.dynasty.regency.inEffect, true, 'Severe battlefield wound must engage Standing Regency');
  assert.equal(sim.state.dynasty.regency.triggerReason, 'severe_incapacity');
  assert.ok(sim.state.dynasty.regency.incapacitatedDays >= 5);
  assert.equal(sim.state.politics.pendingBattleAftermath.eldarWoundedSevere, true);
  assert.ok(validateSimulationInvariants(sim.state, sim.graph).ok, 'Severe incapacity regency must satisfy simulation invariants');

  // Step through recovery days while at Blackthorne Keep -> regency closes cleanly after recovery
  sim.stepDay(5);
  assert.equal(sim.state.dynasty.regency.incapacitatedDays, 0);
  assert.equal(sim.state.dynasty.regency.inEffect, false, 'Standing Regency must return civil seals once medical incapacity reaches 0 at Blackthorne Keep');
  assert.ok(validateSimulationInvariants(sim.state, sim.graph).ok);
});

test('143. Real Ambience Audio, 40-Track Soundtrack Catalog, Biome Resolver & Mixer Modal HTML', async () => {
  const {
    SOUNDTRACK_16,
    SOUNDTRACK_EXTENDED,
    SOUNDTRACK_ALL,
    MultiChannelAudioEngine
  } = await import('../game/audio.js');
  const { renderAudioMixerModalHTML } = await import('../game/ui-modals.js');

  const manifest = JSON.parse(fs.readFileSync('assets/audio/manifest.json', 'utf8'));
  const entries = [
    ...Object.values(manifest.voices || {}),
    ...Object.values(manifest.ambience || {}),
    ...Object.values(manifest.sfx || {})
  ];
  assert.equal(entries.length, 20, 'Canonical audio manifest must retain exact 20 base entries');
  const ambEntries = Object.values(manifest.ambience || {});
  assert.equal(ambEntries.length, 3);
  for (const ae of ambEntries) {
    const fp = ae.path || ae.filePath;
    assert.ok(fs.existsSync(fp), `Missing ambience MP3: ${fp}`);
    const buf = fs.readFileSync(fp);
    assert.ok(buf.byteLength > 200000, `Ambience ${ae.id} must be full real audio (>200KB), got ${buf.byteLength}B`);
    assert.notEqual(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${ae.id} must not be raw RIFF WAV`);
  }

  assert.equal(SOUNDTRACK_16.length, 16);
  assert.equal(SOUNDTRACK_EXTENDED.length, 24);
  assert.equal(SOUNDTRACK_ALL.length, 40);
  for (const t of SOUNDTRACK_ALL) {
    const fp = String(t.path || t.file || '').replace(/^\.\//, '');
    assert.ok(fp && fs.existsSync(fp), `Missing soundtrack file: ${fp}`);
    assert.ok(fs.statSync(fp).size > 200000, `Soundtrack file ${fp} must be >= 200KB`);
  }

  const engine = new MultiChannelAudioEngine();
  assert.equal(engine.resolveBiomeAmbience({ locationId: 'frostgate' }), 'mountain_wind_snow');
  assert.equal(engine.resolveBiomeAmbience({ locationId: 'blackfen' }), 'marsh_rain_water');
  assert.equal(engine.resolveBiomeAmbience({ locationId: 'valedorn' }), 'great_hall_hearth_air');

  const mixerHtml = renderAudioMixerModalHTML(engine, 'all');
  assert.ok(mixerHtml.includes('data-testid="audio-mixer-modal"') && mixerHtml.includes('mixer-track-list'), 'Mixer modal must render track catalog and volume buses');
  assert.ok(mixerHtml.includes('Mountain Wind &amp; Snow') && mixerHtml.includes('5-Bus Gain Mixer'), 'Mixer modal must include real environmental atmosphere channels and 5-bus gain sliders');
});

test('144. Pure-2D Blender 5.3 Visual Assets Integrity (Relief Plates, 12 Miniatures, 11 Props, 4 Battlefields)', () => {
  const sprites = [
    'blackthorne-keep', 'imperial-capital', 'ancient-ruin', 'fortress-crossing',
    'walled-city', 'stone-bridge', 'harbor-port', 'steppe-ordu',
    'watchtower', 'boundary-pillar', 'army-banner', 'courier-rider'
  ];
  for (const s of sprites) {
    const p = `assets/sprites/architectural/${s}.png`;
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 4000, `Expected non-empty miniature PNG: ${p}`);
  }

  const props = [
    'pine-dense', 'pine-snow', 'oak-forest', 'alpine-crag', 'marsh-reeds',
    'farmland-plots', 'hamlet-village', 'mine-camp', 'trade-wagon', 'merchant-ship', 'river-barge'
  ];
  for (const pr of props) {
    const p = `assets/sprites/props/${pr}.png`;
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 3000, `Expected non-empty prop PNG: ${p}`);
  }

  for (const bf of ['frostgate-pass', 'blackfen-bridge', 'valedorn-field', 'walled-siege']) {
    const p = `assets/battlefields/${bf}.webp`;
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 20000, `Expected HD battlefield WebP: ${p}`);
  }

  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      assert.ok(fs.statSync(`assets/map-plates/relief-color-r${r}-c${c}.webp`).size > 4000);
      assert.ok(fs.statSync(`assets/map-plates/relief-shade-r${r}-c${c}.webp`).size > 2000);
    }
  }
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      assert.ok(fs.statSync(`assets/map-plates/hd/relief-color-r${r}-c${c}.webp`).size > 1500);
    }
  }
});

test('145. Tactical Battle Zero-GC Ambient Particles & Throttled Sound Foley Callbacks', async () => {
  const { TacticalBattleEngine } = await import('../game/tactical-battle.js');
  const foleyEvents = [];
  const eng = new TacticalBattleEngine({
    scenarioId: 'walled_siege',
    locationId: 'blackthorne_keep',
    onSoundEvent: (k) => foleyEvents.push(k)
  });
  eng.startBattle();
  for (let i = 0; i < 36; i++) eng.step(1 / 12);
  const ambientKinds = new Set(eng.particlePool.filter(p => p.active).map(p => p.kind));
  assert.ok(ambientKinds.has('ember') || ambientKinds.has('smoke'), 'Siege battlefield must spawn zero-GC ember/smoke particles');
  eng.triggerAbility('wedge');
  eng.emitBattleSound('charge');
  eng.emitBattleSound('charge'); // throttled duplicate
  assert.equal(foleyEvents.filter(k => k === 'charge').length, 1, 'Battle foley emitter must rate-limit back-to-back calls');

  const frostEng = new TacticalBattleEngine({ scenarioId: 'frostgate_pass' });
  frostEng.startBattle();
  for (let i = 0; i < 20; i++) frostEng.step(1 / 12);
  assert.ok(frostEng.particlePool.some(p => p.active && p.kind === 'snow'), 'Frostgate pass must emit snow drift');

  const fenEng = new TacticalBattleEngine({ scenarioId: 'blackfen_bridge' });
  fenEng.startBattle();
  for (let i = 0; i < 20; i++) fenEng.step(1 / 12);
  assert.ok(fenEng.particlePool.some(p => p.active && p.kind === 'mist'), 'Blackfen bridge must emit fen mist');
});

test('146. War Council Actionable Advisor Motion & Rich Chronicle Save Card Rendering', async () => {
  const { RoleplayEngine } = await import('../game/roleplay-engine.js');
  const { renderDrawerContent } = await import('../game/ui-drawers.js');
  const sim = new GameSimulation({ seed: 14601 });
  const roleplay = new RoleplayEngine(sim);

  const council = await roleplay.conveneWarCouncil(['aliya_jamiyeva', 'cedric_ravenshield'], 'Should we mobilize banner companies for Blackfen?');
  assert.ok(Array.isArray(council.responses) && council.responses.length >= 2);
  const withMotion = council.responses.find(r => r.motion && r.motion.command);
  assert.ok(withMotion, 'War Council advisors must emit actionable motion definitions');
  const sealed = roleplay.sealCouncilMotion(withMotion.motion);
  assert.ok(sealed && typeof sealed.status === 'string');

  const savesHtml = renderDrawerContent('saves', sim, [{
    slotId: 'slot_1',
    label: 'Blackthorne Dawn Watch',
    day: 4,
    season: 'Late Autumn',
    locationName: 'Blackthorne Keep',
    schemaVersion: 4,
    invariantOk: true,
    bannerMobilized: 420,
    bannerTotal: 1000,
    treasurySM: 38100,
    electorsBacked: 3,
    granaryStoredT: 1840,
    dailyChecksum: 'deadbeef1234',
    savedAt: '2026-12-11T19:00:00Z'
  }]);
  assert.ok(savesHtml.includes('data-testid="save-card"') && savesHtml.includes('420/1000') && savesHtml.includes('deadbeef'));
});

test('147. Streaming Checksum Parity, Determinism & Diff Invariant Compatibility', async () => {
  const { computeAuthoritativeStateFingerprint, diffAuthoritativeStates } = await import('../game/living-realm.js');
  const simA = new GameSimulation({ seed: 14701 });
  const simB = new GameSimulation({ seed: 14701 });
  simA.stepDay(4);
  simB.stepDay(4);
  const fpA = computeAuthoritativeStateFingerprint(simA.state);
  const fpB = computeAuthoritativeStateFingerprint(simB.state);
  assert.equal(fpA.fullHash, fpB.fullHash);
  assert.equal(fpA.checksum8, fpB.checksum8);
  assert.equal(diffAuthoritativeStates(simA.state, simB.state).identical, true);
  simB.state.economy.treasurySM += 50;
  const diff = diffAuthoritativeStates(simA.state, simB.state);
  assert.equal(diff.identical, false);
  assert.equal(diff.firstDivergentDomain, 'economy');
});

test('148. 8-Basket Rolling 30-Day Market Sparklines & Player Trade Convoy Settlement', async () => {
  const { renderDrawerContent } = await import('../game/ui-drawers.js');
  const sim = new GameSimulation({ seed: 14801 });
  sim.stepDay(5);
  const baskets = Object.values(sim.state.economy.marketBaskets || {});
  assert.equal(baskets.length, 8);
  for (const b of baskets) {
    assert.ok(Array.isArray(b.history) && b.history.length >= 2 && b.history.length <= 30, `Basket ${b.id} must record multi-day history`);
  }
  const prodHtml = renderDrawerContent('production', sim);
  assert.ok(prodHtml.includes('<svg') && prodHtml.includes('<polyline'), 'Production drawer must render SVG sparklines for 8 market baskets');

  const startCash = sim.state.economy.treasurySM;
  const ok = sim.executeCommand({ type: 'DISPATCH_TRADE_CONVOY', targetId: 'ironvale' });
  assert.equal(ok, true);
  const convoy = sim.state.parties.find(p => p.isPlayerConvoy);
  assert.ok(convoy && convoy.targetNodeId === 'ironvale' && convoy.rewardSM > 650);
  assert.equal(sim.state.economy.treasurySM, startCash - 650);
  // Advance simulation until convoy settles back into treasury
  sim.stepDay(22);
  assert.equal(convoy.convoySettled, true);
  assert.ok(sim.state.economy.treasurySM > startCash - 650, 'Settled player convoy must credit treasury proceeds');
});

test('149. Tactical Battle v2: Marquee Selection, Speed Multiplier & Flanking Cavalry AI', async () => {
  const { TacticalBattleEngine } = await import('../game/tactical-battle.js');
  const eng = new TacticalBattleEngine({
    scenarioId: 'walled_siege',
    locationId: 'blackthorne_keep',
    siegeContext: { wallIntegrityPct: 80, timberSiegeWorksPct: 65, defenderMoralePct: 75 }
  });
  assert.equal(eng.setBattleSpeed(2), 2);
  const picked = eng.selectUnitsInBox(250, 250, 480, 620);
  assert.ok(picked >= 3, 'Marquee box must select multiple Black Banner divisions cleanly');
  eng.startBattle();
  for (let i = 0; i < 5; i++) eng.step(0.1); // at 2x speed, executes 1.0s simulated time
  assert.ok(Math.abs(eng.elapsedSec - 1.0) <= 0.05, `Expected 2x speed elapsed ~1.0s, got ${eng.elapsedSec}`);
});

test('150. SSE Partial Reply Extraction & Companion Co-Located Whisper', async () => {
  const { extractPartialReplyText, generateCognitiveResponse } = await import('../game/gemini-bridge.js');
  const { RoleplayEngine } = await import('../game/roleplay-engine.js');

  assert.equal(extractPartialReplyText('{"reply_text":"Hold the northern pass, '), 'Hold the northern pass, ');
  assert.equal(extractPartialReplyText('{"reply_text":"Well said,\\nGrand Duke."'), 'Well said,\nGrand Duke.');

  const sim = new GameSimulation({ seed: 15001 });
  const rp = new RoleplayEngine(sim);
  const whisper = rp.askCoLocatedCompanionWhisper('rovan_iii', 'Frostgate tariff');
  assert.ok(whisper && whisper.speaker && whisper.note.includes('Frostgate'));
  assert.equal(typeof generateCognitiveResponse, 'function');
});

test('151. Universal Command Palette: 40 Soundtrack Track Search & Quick Actions', async () => {
  const { queryCommandPalette } = await import('../game/ui/command-palette.js');
  const sim = new GameSimulation({ seed: 15101 });
  const musicRes = queryCommandPalette(sim, '~skellig', { limit: 12 });
  assert.ok(musicRes.some(r => r.kind === 'music' && /skellig/i.test(r.label)), 'Music prefix ~ must find soundtrack tracks cleanly');
  const cmdRes = queryCommandPalette(sim, '>council', { limit: 10 });
  assert.ok(cmdRes.some(r => r.action === 'open-council'), 'Command search must surface War Council launcher');
});

test('152. Elector Recognition Path Forecast & Multiple Leverage Channels', async () => {
  const { renderDrawerContent } = await import('../game/ui-drawers.js');
  const sim = new GameSimulation({ seed: 15201 });
  const polHtml = renderDrawerContent('diplomacy', sim);
  assert.ok(polHtml.includes('data-testid="elector-path-forecast"') && polHtml.includes('data-lever="grain_charter"'));

  const target = sim.state.politics.electors.find(e => e.id === 'veyrmark_elector');
  const before = target.eldarSupport;
  const ok = sim.executeCommand({ type: 'COURT_ELECTOR', electorId: 'veyrmark_elector', lever: 'grain_charter' });
  assert.equal(ok, true);
  assert.ok(target.eldarSupport >= before + 6, 'Grain charter lever must raise Elector support');
});

test('153. Map-Wide 1,080-Node Geography & Hydrology Integrity: Zero Water Settlements & Zero Dry Ports', async () => {
  const { getDefaultExpandedWorld } = await import('../game/world-expansion.js');
  const { isLandCoordinate, MAJOR_RIVERS } = await import('../game/world-scale-manifest.js');
  const world = getDefaultExpandedWorld();
  assert.ok(world.allNavigableLocations.length >= 1080, 'Expected >= 1,080 expanded navigable locations');
  assert.ok(MAJOR_RIVERS.length >= 18, 'Expected >= 18 major continental rivers');

  const distSeg = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    if (l2 <= 1e-6) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };
  const nearestRiv = (x, y) => {
    let best = Infinity;
    for (const r of MAJOR_RIVERS) {
      for (let i = 0; i < r.points.length - 1; i++) {
        const p0x = r.points[i].x ?? r.points[i][0];
        const p0y = r.points[i].y ?? r.points[i][1];
        const p1x = r.points[i + 1].x ?? r.points[i + 1][0];
        const p1y = r.points[i + 1].y ?? r.points[i + 1][1];
        const d = distSeg(x, y, p0x, p0y, p1x, p1y);
        if (d < best) best = d;
      }
    }
    return best;
  };
  const nearestSea = (x, y) => {
    for (let rad = 8; rad <= 76; rad += 8) {
      for (let i = 0; i < 16; i++) {
        const th = (i / 16) * Math.PI * 2;
        if (!isLandCoordinate(x + Math.cos(th) * rad, y + Math.sin(th) * rad)) return rad;
      }
    }
    return Infinity;
  };

  for (const s of world.allNavigableLocations) {
    assert.ok(isLandCoordinate(s.x, s.y), `Settlement ${s.id} (${s.x},${s.y}) sits on open water`);
    const terr = String(s.terrain || '').toLowerCase();
    if (terr === 'river_port') {
      assert.ok(nearestRiv(s.x, s.y) <= 60, `River port ${s.id} missing river within 60px`);
    } else if (terr === 'coastal' || terr === 'port' || terr === 'harbor') {
      const sd = nearestSea(s.x, s.y);
      const rd = nearestRiv(s.x, s.y);
      assert.ok(sd <= 76 || rd <= 60, `Coastal harbor ${s.id} sits dry (coast=${sd}, riv=${rd})`);
    }
  }
});

test('154. 2,110-Route Curved Waypoint Clearance: Zero Land-Over-Sea & Sea-Over-Land', async () => {
  const { getDefaultExpandedWorld } = await import('../game/world-expansion.js');
  const { sampleEdgeCurve } = await import('../game/province-graph.js');
  const { sampleWorldElevation } = await import('../game/world-scale-manifest.js');
  const world = getDefaultExpandedWorld();
  assert.ok(world.allRoutes.length >= 2110, 'Expected >= 2,110 expanded routes');

  for (const e of world.allRoutes) {
    const a = world.navigableById.get(e.from);
    const b = world.navigableById.get(e.to);
    assert.ok(a && b, `Orphan route edge ${e.id}`);
    let seaPts = 0;
    let hiLandPts = 0;
    for (let i = 1; i <= 11; i++) {
      const pt = sampleEdgeCurve(a, b, e, i / 12);
      const elev = sampleWorldElevation(pt.x, pt.y);
      if (elev < -0.025) seaPts++;
      if (elev > 0.08) hiLandPts++;
    }
    if (e.terrain === 'sea' || e.terrain === 'maritime') {
      assert.ok(hiLandPts < 2, `Sea route ${a.id}->${b.id} cuts over inland highlands (${hiLandPts})`);
    } else if (e.isCanonical || e.terrain === 'road' || e.terrain === 'mountain_pass' || e.terrain === 'steppe' || e.terrain === 'river') {
      assert.ok(seaPts < 2, `Land route ${a.id}->${b.id} (${e.terrain}) crosses open sea (${seaPts})`);
    }
  }
});

test('155. Directional Harbor waterAngleDeg & Canon-to-Gazetteer Coordinate Sync', async () => {
  const { GAZETTEER_LOCATIONS } = await import('../game/world-gazetteer.js');
  const { CANON_SETTLEMENTS } = await import('../game/canon-data.js');
  const { isLandCoordinate } = await import('../game/world-scale-manifest.js');

  const krakensCanon = CANON_SETTLEMENTS.find(s => s.id === 'krakens_reach');
  const krakensGaz = GAZETTEER_LOCATIONS.find(s => s.id === 'krakens_reach');
  assert.equal(krakensCanon.x, krakensGaz.x);
  assert.equal(krakensCanon.y, krakensGaz.y);
  assert.ok(Number.isFinite(krakensGaz.waterAngleDeg), 'coastal ports must carry directional waterAngleDeg');

  for (const g of GAZETTEER_LOCATIONS.filter(s => Number.isFinite(s.waterAngleDeg))) {
    const rad = (g.waterAngleDeg * Math.PI) / 180;
    const reachesWater = [28, 44, 60, 76].some(dist => !isLandCoordinate(g.x + Math.cos(rad) * dist, g.y + Math.sin(rad) * dist));
    assert.ok(reachesWater, `waterAngleDeg for ${g.id} must point directly toward open water within 76px`);
  }
});

test('156. Expanded 17-Sprite Architectural Taxonomy & Coast/River/Pass Resolution', async () => {
  const fs = await import('node:fs');
  const { ARCH_SPRITE_PATHS } = await import('../game/terrain-baker.js');
  const { resolveSettlementSpriteKind } = await import('../game/map-renderer.js');

  assert.equal(Object.keys(ARCH_SPRITE_PATHS).length, 17, 'All 17 architectural sprites must be registered');
  for (const rel of Object.values(ARCH_SPRITE_PATHS)) {
    assert.ok(fs.existsSync(rel.replace(/^\.\//, '')), `Missing sprite on disk: ${rel}`);
  }
  assert.equal(resolveSettlementSpriteKind({ id: 'herrings_rest', terrain: 'sea_cliff_fort' }), 'coastal-fortress');
  assert.equal(resolveSettlementSpriteKind({ id: 'bargehaven', terrain: 'river_port', kind: 'River Port' }), 'river-port');
  assert.equal(resolveSettlementSpriteKind({ id: 'widows_notch', terrain: 'alpine_pass', kind: 'Mountain Pass Fort' }), 'alpine-pass-fort');
  assert.equal(resolveSettlementSpriteKind({ id: 'valedorn_city', tier: 'capital', terrain: 'fertile_plains' }), 'walled-citadel-sprawl');
  assert.equal(resolveSettlementSpriteKind({ id: 'whitebarrow', tier: 'village', terrain: 'fertile_plains' }), 'estate-village');
});

test('157. Multi-Waypoint traceEdgePath & Canon Edge Continuity', async () => {
  const { sampleEdgeCurve } = await import('../game/province-graph.js');
  const { GAZETTEER_ROUTES } = await import('../game/world-gazetteer.js');

  const edge130 = GAZETTEER_ROUTES.find(r => String(r.id || '').startsWith('edge_130'));
  assert.ok(Array.isArray(edge130?.waypoints) && edge130.waypoints.length >= 2, 'edge_130 coastal headland route must carry sea waypoints');
  const mid = sampleEdgeCurve({ x: 1000, y: 1000 }, { x: 2000, y: 1000 }, { terrain: 'sea', waypoints: [[1500, 1400]] }, 0.5);
  assert.ok(mid.y >= 1200, 'sampleEdgeCurve must route smoothly through custom waypoints');
});

test('158. CK3 Sovereign Portrait Medallion & Crimson Wax Seal Parchment Decrees', async () => {
  const fs = await import('node:fs');
  const { renderDilemmaModalHTML, renderFrontierInterceptionModalHTML } = await import('../game/ui-modals.js');
  const gameHtml = fs.readFileSync('game.html', 'utf8');
  assert.ok(gameHtml.includes('id="sovereignMedallion"') && gameHtml.includes('data-id="eldar_garamov"'), 'Sovereign Portrait Medallion must be mounted in game.html');

  const sim = new GameSimulation({ seed: 15801 });
  const dilHtml = renderDilemmaModalHTML({
    id: 'test_decree',
    title: 'Winter Grain Charter',
    category: 'Stewardship',
    summary: 'Grand Duchess Aliya presents the Goldmere barge contract for seal.'
  }, sim);
  assert.ok(dilHtml.includes('decree-letter-vellum') && dilHtml.includes('wax-seal-badge'), 'Dilemma modal must render Parchment Decree layout with Crimson Wax Seal SVG');

  const interceptHtml = renderFrontierInterceptionModalHTML({
    id: 'test_frontier',
    partyName: 'Valedorn Scouts',
    strength: 120,
    locationName: 'Frostgate'
  }, sim);
  assert.ok(interceptHtml.includes('wax-seal-badge'), 'Frontier interception modal must include sealed Black Warrant dispatch');
});

test('159. Subdivided Meandering Catmull-Rom Watersheds, Zero Wet Sites & DEM Alignment', async () => {
  const {
    MAJOR_RIVERS,
    getSubdividedMajorRivers,
    sampleWorldElevation
  } = await import('../game/world-scale-manifest.js');
  const { getDefaultExpandedWorld } = await import('../game/world-expansion.js');
  const subRivers = getSubdividedMajorRivers();
  assert.equal(subRivers.length, MAJOR_RIVERS.length, 'All 18 continental rivers must be subdivided');
  assert.ok(subRivers.length >= 18);
  for (let i = 0; i < subRivers.length; i++) {
    const r = subRivers[i];
    const orig = MAJOR_RIVERS[i];
    assert.ok(r.points.length >= 64 && r.points.length <= 96, `River ${r.id} point count ${r.points.length} must be in 64..96`);
    const firstOrig = orig.points[0];
    const lastOrig = orig.points[orig.points.length - 1];
    assert.ok(Math.hypot(r.points[0].x - (firstOrig.x ?? firstOrig[0]), r.points[0].y - (firstOrig.y ?? firstOrig[1])) < 1.5, `River ${r.id} headwater endpoint drifted`);
    const lastSub = r.points[r.points.length - 1];
    assert.ok(Math.hypot(lastSub.x - (lastOrig.x ?? lastOrig[0]), lastSub.y - (lastOrig.y ?? lastOrig[1])) < 1.5, `River ${r.id} mouth endpoint drifted`);
    assert.ok(Number.isFinite(r.points[0].tx) && Number.isFinite(r.points[0].ty), `River ${r.id} must expose unit tangents`);
    assert.ok(r.points[r.points.length - 1].w > r.points[0].w, `River ${r.id} must widen smoothly from headwater to estuary`);
  }
  const estuaryRivers = subRivers.filter(r => r.estuaryDelta && Array.isArray(r.estuaryDelta.sandbars) && r.estuaryDelta.sandbars.length === 3);
  assert.ok(estuaryRivers.length >= 8, `Expected at least 8 sea-draining rivers with 3-sandbar estuaryDelta metadata, got ${estuaryRivers.length}`);
  const expanded = getDefaultExpandedWorld();
  const wetSites = expanded.allNavigableLocations.filter(loc => sampleWorldElevation(loc.x, loc.y) < 0);
  assert.equal(wetSites.length, 0, `Expected 0 wet navigable locations after sea-loch refactor, got: ${wetSites.map(w => w.id).join(', ')}`);
  const demSrc = fs.readFileSync('scripts/export-world-dem.mjs', 'utf8');
  assert.ok(demSrc.includes('getSubdividedMajorRivers'), 'export-world-dem.mjs must carve watersheds from getSubdividedMajorRivers()');
});

test('160. 3-Tier Road Hierarchy Classification & Highland Mountain-Contour Deflection', async () => {
  const { classifyRoadHierarchyTier, computeCurvedEdgeControlPoints } = await import('../game/province-graph.js');
  const { getDefaultExpandedWorld } = await import('../game/world-expansion.js');
  assert.equal(classifyRoadHierarchyTier({ isCanonical: true, terrain: 'road' }), 'trunk');
  assert.equal(classifyRoadHierarchyTier({ isCanonical: false, roadHierarchy: 'regional' }), 'regional');
  assert.equal(classifyRoadHierarchyTier({ isCanonical: false, roadHierarchy: 'local' }), 'local');
  assert.equal(classifyRoadHierarchyTier({ isCanonical: false }, { tier: 'town' }, { tier: 'hamlet' }), 'regional');
  assert.equal(classifyRoadHierarchyTier({ isCanonical: false }, { tier: 'village' }, { tier: 'hamlet' }), 'local');

  const expanded = getDefaultExpandedWorld();
  const tierCounts = { trunk: 0, regional: 0, local: 0 };
  for (const e of expanded.allRoutes) {
    const a = expanded.navigableById.get(e.from);
    const b = expanded.navigableById.get(e.to);
    const tier = classifyRoadHierarchyTier(e, a, b);
    tierCounts[tier]++;
  }
  assert.equal(tierCounts.trunk, 190, 'Exactly 190 canonical routes should classify as Tier-1 trunk');
  assert.ok(tierCounts.regional > 0 && tierCounts.local > 0, `Expected both Tier-2 regional (${tierCounts.regional}) and Tier-3 local (${tierCounts.local}) feeder roads`);

  const cp = computeCurvedEdgeControlPoints({ x: 3800, y: 3900 }, { x: 4600, y: 4200 }, { terrain: 'mountain_pass', isCanonical: true });
  assert.ok(Number.isFinite(cp.cp1?.x) && Number.isFinite(cp.cp1?.y) && Number.isFinite(cp.cp2?.x) && Number.isFinite(cp.cp2?.y));
});

test('161. Live AI Sovereign Order Schema, Alias Normalizer, Zero False Blocks & Hard-Lock Security', async () => {
  const {
    ALLOWED_AI_COMMANDS,
    normalizeProposedAIActionIntent,
    evaluateProposedAIActions,
    validateAndExecuteAIActions
  } = await import('../game/ai-action-validator.js');
  const serverSrc = fs.readFileSync('server.mjs', 'utf8');
  const bridgeSrc = fs.readFileSync('game/gemini-bridge.js', 'utf8');

  assert.equal(ALLOWED_AI_COMMANDS.length, 10);
  for (const cmd of ALLOWED_AI_COMMANDS) {
    assert.ok(serverSrc.includes(cmd), `server.mjs prompt/schema must whitelist ${cmd}`);
    assert.ok(bridgeSrc.includes(cmd), `gemini-bridge.js must expose ${cmd}`);
  }
  assert.ok(serverSrc.includes('SERVER_ALLOWED_AI_COMMANDS'), 'server.mjs must enforce enum schema on proposed_actions.command');

  // Alias normalization & benign prose flavour filtering
  const sim = new GameSimulation({ seed: 16101 });
  sim.state.economy.treasurySM = 20000;
  const normCourt = normalizeProposedAIActionIntent({ command: 'LOBBY_ELECTOR', params: { elector: 'church_first_light' } });
  assert.equal(normCourt.action.command, 'COURT_ELECTOR');
  assert.equal(normCourt.action.params.electorId, 'church_first_light');

  const normConvoy = normalizeProposedAIActionIntent({ command: 'SEND_CONVOY', params: { destination: 'valedorn', goods: 'iron' } });
  assert.equal(normConvoy.action.command, 'DISPATCH_TRADE_CONVOY');

  const normAudit = normalizeProposedAIActionIntent({ command: 'VERIFY_CHARTER', params: { subject: 'Aldric III seal' } });
  assert.equal(normAudit.action.command, 'COMMISSION_CHANCERY_INQUIRY');

  const normFlavour = normalizeProposedAIActionIntent({ command: 'WAIT', params: {} });
  assert.equal(normFlavour.isNarrativeFlavour, true);

  // Benign prose actions must produce zero false BLOCKED cards, while forged-authority & widows_notch stay hard-blocked
  const evalMixed = evaluateProposedAIActions(sim, [
    { command: 'OBSERVE', params: {} },
    { command: 'VERIFY_CHARTER', params: { subject: 'Goldmere Grain Tally', costSM: 300 } },
    { command: 'SEND_CONVOY', params: { toId: 'goldmere', commodity: 'iron' } },
    { command: 'ISSUE_DIPLOMATIC_PERMIT', params: { party: 'garam', crossing: 'widows_notch' } },
    { command: 'GRANT_HIGH_THRONE', params: { target: 'eldar_garamov' } },
    { command: 'COURT_ELECTOR', actorId: 'eldar_garamov', params: { electorId: 'church_first_light' } }
  ], 'garamov_domain');
  assert.equal(evalMixed.pendingConfirmation.length, 2, 'Normalized audit + convoy should be pending confirmation cleanly');
  assert.equal(evalMixed.rejected.length, 3, 'Widows Notch + non-whitelist + forged-authority must remain strictly blocked (zero false block for OBSERVE)');
  assert.ok(evalMixed.rejected.some(r => r.reason.includes("Widow's Notch")));
  assert.ok(evalMixed.rejected.some(r => /whitelist/i.test(r.reason)));
  assert.ok(evalMixed.rejected.some(r => r.forgedAuthority === true && /Security violation/i.test(r.reason)));

  // Execute the 2 newly supported sovereign commands cleanly through EngineCore
  const treasuryBefore = sim.state.economy.treasurySM;
  const execRes = validateAndExecuteAIActions(sim, [
    { command: 'COMMISSION_CHANCERY_INQUIRY', params: { subject: 'Royal Charter Provenance', costSM: 450 } },
    { command: 'DISPATCH_TRADE_CONVOY', params: { toId: 'goldmere', commodity: 'iron' } }
  ]);
  assert.equal(execRes.accepted.length, 2);
  assert.equal(execRes.rejected.length, 0);
  assert.ok(sim.state.economy.treasurySM < treasuryBefore, 'COMMISSION_CHANCERY_INQUIRY must deduct treasurySM authoritatively');
  assert.ok(Array.isArray(sim.state.politics.chanceryInquiries) && sim.state.politics.chanceryInquiries.length >= 1);
});

test('162. 2K Tactical War-Table Scenario Separation, Hover Terrain Modifiers & Blender 2K Bake Spec', async () => {
  const { TacticalBattleEngine } = await import('../game/tactical-battle.js');

  // Explicit non-siege scenarioId must NEVER be hijacked into walled_siege even when siegeContext or walled locationId is passed
  const passBattle = new TacticalBattleEngine({
    scenarioId: 'frostgate_pass',
    locationId: 'frostgate',
    siegeContext: { wallIntegrity: 85, defenderCount: 300 }
  });
  assert.equal(passBattle.scenarioId, 'frostgate_pass', 'Explicit frostgate_pass scenarioId must be preserved');

  // Explicit walled_siege or omitted scenarioId with siegeContext resolves to walled_siege
  const siegeBattle = new TacticalBattleEngine({
    scenarioId: 'walled_siege',
    locationId: 'frostgate',
    siegeContext: { wallIntegrity: 75 }
  });
  assert.equal(siegeBattle.scenarioId, 'walled_siege');
  const implicitSiege = new TacticalBattleEngine({
    locationId: 'frostgate',
    siegeContext: { wallIntegrity: 75 }
  });
  assert.equal(implicitSiege.scenarioId, 'walled_siege');

  // Terrain hover modifiers & setHoverPoint
  assert.equal(typeof passBattle.setHoverPoint, 'function');
  assert.equal(typeof passBattle.getTerrainModifierAt, 'function');
  const ridges = passBattle.terrain?.ridges || [];
  if (ridges.length > 0) {
    const r0 = ridges[0];
    const mod = passBattle.getTerrainModifierAt(r0.x, r0.y);
    assert.ok(mod && /High Ground/i.test(mod.label), `Expected High Ground modifier over ridge, got: ${JSON.stringify(mod)}`);
  }
  const pySrc = fs.readFileSync('scripts/blender-bake-battlefields.py', 'utf8');
  assert.ok(pySrc.includes('2048') && pySrc.includes('1280'), 'blender-bake-battlefields.py must target 2048x1280 2K output');
});

test('163. Unified Reader Archive World Atlas: 120 Seats, 18 Rivers, Relief Plates, 1,025 Cards & Campaign Deep-Link', () => {
  const wmSrc = fs.readFileSync('world-map.js', 'utf8');
  const wmCss = fs.readFileSync('world-map.css', 'utf8');
  assert.ok(!wmSrc.includes('10 core + 548 extended'), 'world-map.js must not contain stale 548 card copy');
  assert.ok(wmSrc.includes('1,015 extended cards (1,025 total)'), 'world-map.js must display 1,025 total Story Cards');
  assert.ok(wmSrc.includes('relief-color-r0-c0.webp') && wmSrc.includes('relief-color-r1-c3.webp'), 'world-map.js must wire all 8 baked Blender relief tiles');
  assert.ok(wmSrc.includes('getSubdividedMajorRivers') && wmSrc.includes('GAZETTEER_LOCATIONS'), 'world-map.js must dynamically project 120 canonical settlements and 18 rivers');
  assert.ok(wmSrc.includes('Open Seat in Live Campaign') && wmSrc.includes('./game.html?focus='), 'world-map.js must expose Open Seat in Live Campaign deep-link CTA');
  for (const reqRegion of ['data-region="veyrmark"', 'data-region="lumenhold"', 'data-region="marcher-league"', 'data-region="garamov-domain"', 'data-region="hollow-crown-shore"']) {
    assert.ok(wmSrc.includes(reqRegion), `world-map.js must preserve ${reqRegion}`);
  }
  assert.ok(wmCss.includes('.wm-open-campaign') && wmCss.includes('.wm-relief-active'));
});

test('164. URL ?focus= Deep-Link, Collapsible Morning Ledger Pill, Obsidian-Brass Scrollbars & Mobile Non-Overlap', () => {
  const mainSrc = fs.readFileSync('game/main.js', 'utf8');
  const gameCss = fs.readFileSync('game/game.css', 'utf8');
  const toolsCss = fs.readFileSync('chronicle-tools.css', 'utf8');

  assert.ok(mainSrc.includes("params.get('focus')") && mainSrc.includes('focusSettlementById('), 'game/main.js must support ?focus=<settlementId> deep-linking');
  assert.ok(mainSrc.includes('tutorial-toggle-collapse') && mainSrc.includes('tutorialCollapsed'), 'game/main.js must support 1-click Morning Ledger minimize/expand pill');
  assert.ok(gameCss.includes('.tutorial-toast.is-collapsed') && gameCss.includes('scrollbar-color: #7c673f #0f141c'), 'game/game.css must style collapsible Morning Ledger pill and obsidian-brass scrollbars');
  assert.ok(toolsCss.includes('scrollbar-color:#7c673f #0f141c'), 'chronicle-tools.css must style obsidian-brass scrollbars');
  // Verify mobile .feedback-banner sits at top (not bottom: 72px overlapping #tutorialToast)
  const mobileFeedbackIdx = gameCss.lastIndexOf('.feedback-banner {');
  const mobileFeedbackBlock = gameCss.slice(mobileFeedbackIdx, mobileFeedbackIdx + 220);
  assert.ok(mobileFeedbackBlock.includes('top: 94px') && mobileFeedbackBlock.includes('bottom: auto'), 'Mobile .feedback-banner must anchor top: 94px; bottom: auto to clear both the wrapped mobile top bar and #tutorialToast');
});

test('165. Landing Page Header Sigil Golden Pulse, Realm Hover Scaling & Canonical Lore Index / Glossary Drawer', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.includes('@keyframes sigilGoldenPulse'), 'index.html must define sigilGoldenPulse keyframe for header sigil');
  assert.match(html, /animation:\s*sigilGoldenPulse/, 'index.html .sigil must apply subtle golden pulse animation');
  assert.ok(html.includes('.realm:hover') && html.includes('scale('), 'index.html .realm buttons must include smooth hover scaling transitions');
  assert.match(html, /prefers-reduced-motion:\s*reduce/, 'index.html must respect prefers-reduced-motion');
  assert.ok(html.includes('id="loreGlossaryDrawer"') && html.includes('id="loreGlossarySearch"') && html.includes('id="toggleLoreDrawerBtn"'), 'index.html modal must include the integrated searchable Lore Index & Glossary drawer');
  assert.ok(html.includes('STORY_CARDS') && html.includes('CANON_CHARACTERS') && html.includes('CANON_SETTLEMENTS') && html.includes('SEVEN_ELECTORS'), 'index.html lore glossary must import real canonical exports from ./game/canon-data.js');
  assert.ok(!html.includes('window.alert(') && !html.includes('window.open('), 'index.html must never use window.alert or window.open');
});

test('166. Unified 1,080 Strategic Map Registry, Architectural Sprite Coverage, LOD Visibility & Hit-Test Parity', async () => {
  const { WorldMapRenderer, resolveSettlementSpriteKind } = await import('../game/map-renderer.js');
  const { ARCH_SPRITE_PATHS } = await import('../game/terrain-baker.js');
  const { getDefaultExpandedWorld } = await import('../game/world-expansion.js');
  const { selectLocationDossier } = await import('../game/selectors/world-intelligence.js');
  const { renderLocationDossierPanelHTML } = await import('../game/ui/atlas-overlays.js');

  const expanded = getDefaultExpandedWorld();
  const sim = new GameSimulation({ seed: 8420914 });
  const fakeCanvas = {
    clientWidth: 1440,
    clientHeight: 900,
    getBoundingClientRect: () => ({ width: 1440, height: 900, left: 0, top: 0 }),
    getContext: () => ({})
  };
  const worldStub = {
    allNavigableLocations: expanded.allNavigableLocations,
    generatedLocations: expanded.generatedLocations,
    regions: expanded.regions
  };
  const renderer = new WorldMapRenderer(fakeCanvas, worldStub, sim);

  // 1. All 1,080 strategic sites must be indexed in settlementChunks & strategicById
  let indexedCount = 0;
  for (const bucket of renderer.settlementChunks) indexedCount += bucket.length;
  assert.equal(indexedCount, expanded.allNavigableLocations.length, 'settlementChunks must index all 1,080 navigable strategic locations');
  assert.ok(indexedCount >= 1080, `Expected >= 1,080 chunk-indexed strategic locations, got ${indexedCount}`);

  // 2. Every canonical and generated location resolves to a real architectural sprite key in ARCH_SPRITE_PATHS
  const validSpriteKeys = new Set(Object.keys(ARCH_SPRITE_PATHS));
  const usedSprites = new Set();
  for (const loc of expanded.allNavigableLocations) {
    const kind = resolveSettlementSpriteKind(loc);
    assert.ok(validSpriteKeys.has(kind), `Location ${loc.id} resolved to unknown sprite "${kind}"`);
    usedSprites.add(kind);
  }
  assert.ok(usedSprites.size >= 8, `Expected rich architectural sprite variety (>=8 distinct kinds), got ${usedSprites.size}`);

  // 3. LOD visibility & chunked findSettlementNear hit-test parity
  const sampleVillage = expanded.generatedLocations.find(g => g.tier === 'village');
  const sampleTown = expanded.generatedLocations.find(g => g.tier === 'town');
  assert.ok(sampleVillage && sampleTown, 'Must have generated village and town samples');

  // At L1 Continental, unselected generated village is hidden and not hit-tested
  renderer.scale = 0.14;
  assert.equal(renderer.isLocationVisibleAtTier(sampleVillage, 1), false, 'Unselected generated village hidden at L1');
  assert.equal(renderer.findSettlementNear(sampleVillage.x, sampleVillage.y)?.id === sampleVillage.id, false, 'Hidden L1 generated village must not steal hit-test clicks');

  // At L2 Regional, generated towns are visible & clickable; villages wait for L3
  renderer.scale = 0.55;
  assert.equal(renderer.isLocationVisibleAtTier(sampleTown, 2), true, 'Generated town visible at L2');
  assert.equal(renderer.isLocationVisibleAtTier(sampleVillage, 2), false, 'Generated village deferred until L3');

  // At L3 Local, generated village is visible AND clickable via chunked findSettlementNear
  renderer.scale = 1.45;
  assert.equal(renderer.isLocationVisibleAtTier(sampleVillage, 3), true, 'Generated village visible at L3');
  const hit = renderer.findSettlementNear(sampleVillage.x, sampleVillage.y);
  assert.equal(hit?.id, sampleVillage.id, 'Chunked findSettlementNear must return exact generated holding at L3');

  // 4. Generated location dossier exposes resources & explicit supported/unavailable actions
  const dossier = selectLocationDossier(sim, sampleTown.id);
  assert.equal(dossier.available, true);
  assert.equal(dossier.isCanonical, false);
  assert.ok(Array.isArray(dossier.resources) && dossier.resources.length > 0, 'Generated holding dossier must expose local resources');
  assert.ok(dossier.availableActions.some(a => a.id === 'march-to-settlement'), 'Generated holding must support marching');
  assert.ok(dossier.unavailableActions.some(a => a.id === 'open-settlement-hub'), 'Generated holding must clearly mark Sovereign Court unavailable');
  const html = renderLocationDossierPanelHTML(sim, sampleTown.id);
  assert.ok(html.includes('loc-generated-scope-note') && html.includes('Local Resources'), 'Dossier HTML must display holding scope note and local resources');
});

test('167. Geographic Integrity, Fixed Bridge/Ford/Crossing Classifier (Positive + Negative) & Hydrology Alignment', async () => {
  const { getDefaultExpandedWorld, validateStrategicLocationGeography } = await import('../game/world-expansion.js');
  const expanded = getDefaultExpandedWorld();

  // 1. Positive gate: ALL 1,080 canonical & generated strategic sites must pass full geographic, footprint & hydrology checks
  const failures = [];
  let riverPortCount = 0;
  let generatedCrossingCount = 0;
  for (const s of expanded.allNavigableLocations) {
    const res = validateStrategicLocationGeography(s);
    if (!res.valid) failures.push(`${s.id}: ${res.errors.join('; ')}`);
    if (s.terrain === 'river_port') {
      riverPortCount++;
      assert.ok(Number.isFinite(s.waterAngleDeg), `River port ${s.id} must have a finite directional waterAngleDeg`);
    }
    if (s.isCanonical === false && s.tier === 'crossing') generatedCrossingCount++;
  }
  assert.equal(failures.length, 0, `Expected 0 geographic/hydrologic violations across 1,080 sites, got:\n${failures.slice(0, 10).join('\n')}`);
  assert.ok(riverPortCount >= 5 && generatedCrossingCount >= 5, `Expected river ports (${riverPortCount}) and generated river crossings (${generatedCrossingCount})`);

  // 2. Negative gate: synthetic riverless ford / crossing far from any river MUST be rejected (verifying old L523 bug is permanently fixed)
  const fakeCanonFord = {
    id: 'synthetic_dry_ford',
    name: 'Dryridge Ford',
    x: 11200,
    y: 4200,
    terrain: 'fertile_plains',
    tier: 'town',
    isCanonical: true
  };
  const fakeCanonRes = validateStrategicLocationGeography(fakeCanonFord);
  assert.equal(fakeCanonRes.valid, false, 'Synthetic canonical ford far from any major river must fail validation');
  assert.ok(fakeCanonRes.errors.some(e => /missing major river/i.test(e)), `Expected missing major river error, got: ${fakeCanonRes.errors.join(', ')}`);

  const fakeGenCrossing = {
    id: 'gen_test_crossing_999',
    name: 'Dustplain Crossing',
    x: 11200,
    y: 4200,
    terrain: 'open_steppe',
    tier: 'crossing',
    isCanonical: false
  };
  const fakeGenRes = validateStrategicLocationGeography(fakeGenCrossing);
  assert.equal(fakeGenRes.valid, false, 'Synthetic generated crossing far from any major river must fail validation');
});

test('168. Autonomous 13-Polity Strategic Utility AI: Real State-Driven Decisions, Resource Consumption & Determinism', async () => {
  const { POLITY_STRATEGIC_DOCTRINES, evaluatePolityStrategicDecision, tickDailyFactionAI } = await import('../game/ai-director.js');

  // 1. All 13 polities have explicit strategic doctrine profiles
  assert.equal(Object.keys(POLITY_STRATEGIC_DOCTRINES).length, POLITIES.length, 'All 13 polities must have explicit strategic doctrine profiles');
  for (const pol of POLITIES) {
    assert.ok(POLITY_STRATEGIC_DOCTRINES[pol.id]?.actions?.length >= 3, `Polity ${pol.id} must define >=3 distinct strategic actions`);
  }

  // 2. Same seed produces byte-identical strategic decisions and polityActionLog
  const simA = new GameSimulation({ seed: 8420914 });
  const simB = new GameSimulation({ seed: 8420914 });
  for (let d = 0; d < 12; d++) {
    simA.stepDay(1);
    simB.stepDay(1);
  }
  assert.deepEqual(
    simA.state.politics.polityActionLog.map(e => ({ day: e.day, polityId: e.polityId, actionId: e.actionId, spent: e.resourcesConsumed.treasurySM })),
    simB.state.politics.polityActionLog.map(e => ({ day: e.day, polityId: e.polityId, actionId: e.actionId, spent: e.resourcesConsumed.treasurySM })),
    '13-polity Utility AI must be 100% deterministic under identical seed'
  );

  // 3. Every single one of the 12 autonomous non-player polities executed at least one real structured action (player garamov_domain is never AI-mutated)
  const aiPolities = POLITIES.filter(p => p.id !== 'garamov_domain');
  const actedPolities = new Set(simA.state.politics.polityActionLog.map(e => e.polityId));
  assert.equal(actedPolities.size, aiPolities.length, `Expected all ${aiPolities.length} autonomous AI polities to execute strategic actions, got ${actedPolities.size}`);
  assert.equal(actedPolities.has('garamov_domain'), false, 'Player polity garamov_domain must never be autonomously mutated by AI director');
  for (const pol of aiPolities) {
    const p = simA.state.politics.factionPostures[pol.id];
    assert.ok(p && p.actionCount >= 1 && p.activeActionId, `Polity ${pol.id} must have activeActionId and actionCount >= 1`);
  }

  // 4. Context sensitivity: Winter grain crisis drives Garam to prioritize Sledge-Ramp Grain Requisition; Siege drives Ashen to Foundry Mobilization
  const garamWinterCrisis = evaluatePolityStrategicDecision('garam', { treasuryReserve: 30000, actionCooldowns: {} }, {
    day: 20, isWinter: true, isDeepWinter: true, grainWeeks: 7, treasuryReserve: 30000, readiness: 0.72, avgStability: 70, avgMarket: 68, tradeDisruption: 0, hasSiege: false, legitimacy: 75
  });
  assert.equal(garamWinterCrisis.selected.id, 'garam_sledge_ramp_requisition', 'Garam must prioritize grain requisition under winter grain crisis');

  const ashenSiegeCrisis = evaluatePolityStrategicDecision('ashen', { treasuryReserve: 40000, actionCooldowns: {} }, {
    day: 20, isWinter: false, isDeepWinter: false, grainWeeks: 18, treasuryReserve: 40000, readiness: 0.65, avgStability: 70, avgMarket: 72, tradeDisruption: 0, hasSiege: true, legitimacy: 78
  });
  assert.equal(ashenSiegeCrisis.selected.id, 'ashen_foundry_mobilization', 'Ashen must prioritize foundry mobilization when besieged');

  // 5. Resource preconditions: zero treasury forces zero-cost austerity fallback
  const brokeDecision = evaluatePolityStrategicDecision('skeld', { treasuryReserve: 0, actionCooldowns: {} }, {
    day: 20, isWinter: false, isDeepWinter: false, grainWeeks: 16, treasuryReserve: 0, readiness: 0.7, avgStability: 70, avgMarket: 68, tradeDisruption: 0, hasSiege: false, legitimacy: 72
  });
  assert.equal(brokeDecision.fallback, true, 'Polity with 0 treasury must fall back to zero-cost consolidation');
  assert.equal(brokeDecision.selected.treasuryCost, 0);
});

test('169. Living-World Causal/Epistemic Propagation from Great-Power AI, Generated Site Loop & Save/Load Round-Trip', () => {
  const sim = new GameSimulation({ seed: 8420914 });
  for (let d = 0; d < 8; d++) sim.stepDay(1);

  // 1. Significant polity strategic actions propagate into Living Realm causal DAG & epistemic layer without leaking secrets
  const causalPolityEvents = (sim.state.livingRealm?.causalEvents || []).filter(e => e.type === 'POLITY_STRATEGIC_ACTION');
  assert.ok(causalPolityEvents.length >= 3, `Expected >=3 POLITY_STRATEGIC_ACTION causal events, got ${causalPolityEvents.length}`);
  const loggedWithCausal = sim.state.politics.polityActionLog.filter(e => Boolean(e.causalEventId));
  assert.ok(loggedWithCausal.length >= 3, 'Polity action log entries must link to emitted causalEventId');
  assert.equal((sim.state.livingRealm?.rejectedEpistemicDispatches || []).length, 0, 'Great-power epistemic broadcasts must never trigger secret-leak rejections');

  // 2. Regional 68-region metrics remain bounded and coupled after daily ticks
  const stabVals = Object.values(sim.state.worldExpansion.regionalStability || {});
  assert.equal(stabVals.length, 68, 'All 68 administrative regions must track live stability');
  assert.ok(stabVals.every(v => Number.isFinite(v) && v >= 15 && v <= 100), 'All 68 regional stability values must stay finite and bounded');

  // 3. Save/Load round-trip preserves factionPostures & polityActionLog + backward compatibility with legacy save lacking polityActionLog
  const serialized = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 8420914 });
  restored.loadFromSnapshot(serialized);
  assert.equal(restored.state.politics.polityActionLog.length, sim.state.politics.polityActionLog.length, 'Save/load must preserve polityActionLog');
  assert.equal(restored.state.politics.factionPostures.ashen.activeActionId, sim.state.politics.factionPostures.ashen.activeActionId, 'Save/load must preserve factionPostures');

  const legacyObj = JSON.parse(serialized);
  delete legacyObj.politics.polityActionLog;
  delete legacyObj.politics.factionPostures;
  const legacySim = new GameSimulation({ seed: 8420914 });
  legacySim.loadFromSnapshot(JSON.stringify(legacyObj));
  assert.ok(Array.isArray(legacySim.state.politics.polityActionLog), 'Legacy saves missing polityActionLog must hydrate cleanly');
  legacySim.stepDay(1);
  assert.ok(legacySim.state.politics.polityActionLog.length >= 1, 'Legacy save resumes autonomous 13-polity Utility AI cleanly on next day');

  // 4. Eldar Garamov Absolute Peak-Human Canon remains intact throughout
  const eldar = CANON_CHARACTERS.find(c => c.id === 'eldar_garamov');
  assert.equal(eldar.attributes.honour, 100);
  assert.equal(eldar.attributes.intelligence, 100);
  assert.equal(eldar.attributes.combatMastery, 100);
  assert.equal(eldar.personality.honour, 100);
});





test('Eldar biography, chronology, continuity and dossier canon are globally integrated', () => {
  const eldar = CANON_CHARACTERS.find(character => character.id === 'eldar_garamov');
  assert.ok(eldar?.biography, 'shared biography is attached to the canonical live character');
  assert.equal(eldar.biography.ageAtCampaignStart, 32);
  assert.equal(eldar.biography.birthDate, null, 'no calendar birth date is invented');
  assert.equal(eldar.lifeChronology.length, ELDAR_GARAMOV_BIOGRAPHY.chronology.length);
  assert.ok(eldar.biography.summary.includes('not yet received physical confirmation'));
  assert.ok(eldar.biography.chronology.some(item => item.age === '18' && item.title === 'Frostgate Relief'));
  assert.ok(eldar.biography.chronology.some(item => item.age === '32 · Campaign Day 1'));
  assert.ok(ELDAR_GARAMOV_BIOGRAPHY_CONTEXT.includes('The Unforgiven Mistake'));
  assert.ok(ELDAR_GARAMOV_COMPLETE_LIFE_CONTEXT.includes('TEN REGISTERED FEATS AND MILESTONES'));
  for (const record of [...ELDAR_FORMATIVE_BETRAYALS, ...ELDAR_TRAUMAS_AND_SCARS]) assert.ok(ELDAR_GARAMOV_COMPLETE_LIFE_CONTEXT.includes(record.title), record.title);
  for (const record of ELDAR_FEATS_AND_MILESTONES) assert.ok(ELDAR_GARAMOV_COMPLETE_LIFE_CONTEXT.includes(record.title), record.title);
  assert.equal(ELDAR_ANIMALS.find(item => item.id === 'vargan').species, 'Northern Wolf');
  assert.match(ELDAR_ANIMALS.find(item => item.id === 'vargan').summary, /black highland wolf/i);
  assert.match(ELDAR_TRAUMAS_AND_SCARS.find(item => item.id === 'widows_notch_aftermath').record, /right shoulder/i);
  assert.match(ELDAR_CHARACTER_MATRIX.scars, /Right shoulder/i);
  assert.match(ELDAR_SOVEREIGN_AI_CONTEXT, /VERIFIED ELDAR GARAMOV BIOGRAPHY AND PRE-CAMPAIGN CHRONOLOGY/);
  assert.ok(ELDAR_SOVEREIGN_PUBLIC_AI_CONTEXT.includes('Peak Godlike'));
  assert.ok(ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT.includes('Frostgate Relief'));
  assert.match(ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT, /Darian Garamov, age thirteen.*acknowledged natural son/i);
  assert.match(ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT, /Serella remains the established House heir/i);
  assert.doesNotMatch(ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT, /No direct child or descendant exists/);
  assert.ok(!ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT.includes('The Unanswered Call'), 'private call must not enter universal NPC knowledge');
  assert.ok(!ELDAR_GARAMOV_PUBLIC_BIOGRAPHY_CONTEXT.includes('The Trusted Friend'), 'private betrayal must not enter universal NPC knowledge');
});

test('Eldar commander presence supports the Black Banner without bypassing attrition', () => {
  const baseline = new TacticalBattleEngine({ scenarioId: 'blackfen_bridge', playerStrength: 420 });
  const sovereign = new TacticalBattleEngine({
    scenarioId: 'blackfen_bridge',
    playerStrength: 420,
    commanderAttributes: ELDAR_PEAK_HUMAN_ATTRIBUTES
  });
  const baselineFirst = baseline.spawnInitialForces().find(unit => unit.side === 'player');
  const sovereignFirst = sovereign.spawnInitialForces().find(unit => unit.side === 'player');
  assert.equal(sovereignFirst.morale, Math.min(100, baselineFirst.morale + 3));
  const undersupplied = new TacticalBattleEngine({
    scenarioId: 'blackfen_bridge',
    playerStrength: 420,
    commanderAttributes: ELDAR_PEAK_HUMAN_ATTRIBUTES,
    campaignContext: { daysWithoutSupply: 2 }
  }).spawnInitialForces().find(unit => unit.side === 'player');
  assert.ok(undersupplied.morale < sovereignFirst.morale, 'supply penalties still overpower the small command aura');
});


test('Eldar Garamov expanded chronology preserves age anchors and unresolved periods', () => {
  assert.ok(Array.isArray(ELDAR_BIOGRAPHICAL_CHRONOLOGY));
  const byId = new Map(ELDAR_BIOGRAPHICAL_CHRONOLOGY.map(event => [event.id, event]));
  assert.equal(byId.get('frostgate_watershed_lesson')?.age, 12);
  assert.deepEqual(byId.get('trusted_friend')?.ageRange, [15, 16]);
  assert.equal(byId.get('frostgate_relief')?.age, 18);
  assert.equal(byId.get('roderan_execution')?.age, 15);
  assert.equal(byId.get('blackthorne_recovery')?.age, 20);
  assert.equal(byId.get('widows_notch')?.age, 24);
  assert.equal(byId.get('unforgiven_mistake')?.age, 26);
  assert.equal(byId.get('elira_death')?.age, 27);
  assert.equal(byId.get('greybridge')?.age, 28);
  assert.equal(byId.get('marriage_aliya')?.age, 31);
  assert.equal(byId.get('campaign_opening')?.age, 32);
  assert.equal(byId.get('campaign_opening')?.chronologyStatus, 'campaign_opening');
  assert.match(byId.get('campaign_opening')?.summary ?? '', /Blackthorne Keep/);
  assert.match(byId.get('campaign_opening')?.summary ?? '', /Great Gathering has not convened/);
  assert.equal(byId.get('birth_and_ancestry')?.age, null);
  assert.equal(byId.get('siege_of_frostwall')?.chronologyStatus, 'relative_period_only');
  assert.equal(byId.get('culling_first_cadre')?.chronologyStatus, 'chronology_unplaced');
  assert.equal(new Set(ELDAR_BIOGRAPHICAL_CHRONOLOGY.map(event => event.id)).size, ELDAR_BIOGRAPHICAL_CHRONOLOGY.length);
  const eldar = CANON_CHARACTERS.find(character => character.id === 'eldar_garamov');
  assert.equal(eldar.biographicalChronology.length, ELDAR_BIOGRAPHICAL_CHRONOLOGY.length);
});

test('170. Archetype-Distinct Cognitive Identity, Anti-Flattery Earned Trust, Multi-Turn Promise Recall & Epistemic Privacy', async () => {
  const sim = new GameSimulation({ seed: 42170 });
  const rp = new RoleplayEngine(sim);
  configureGeminiBridge({ mode: 'offline_local', endpointUrl: '' });

  // 1. Distinct archetypes expose different negotiation styles & reaction triggers
  const elsbeth = rp.brain.getCharacter('elsbeth_goldmere'); // mercantile
  const severic = rp.brain.getCharacter('severic_nhal'); // spymaster
  const roderic = rp.brain.getCharacter('roderic_vael'); // martial / sovereign
  const aliya = rp.brain.getCharacter('aliya_jamiyeva'); // steward

  assert.equal(elsbeth.cognitiveIdentity.archetype, 'mercantile');
  assert.equal(elsbeth.cognitiveIdentity.negotiationStyle, 'ledger_and_collateral');
  assert.equal(severic.cognitiveIdentity.archetype, 'spymaster');
  assert.equal(severic.cognitiveIdentity.negotiationStyle, 'leverage_and_deniability');
  assert.equal(aliya.cognitiveIdentity.archetype, 'steward');
  assert.ok(elsbeth.cognitiveIdentity.skepticalOfFlattery);
  assert.ok(severic.cognitiveIdentity.skepticalOfFlattery);
  assert.ok(Array.isArray(elsbeth.cognitiveIdentity.moralBoundaries) && elsbeth.cognitiveIdentity.moralBoundaries.length >= 1);
  assert.ok(Array.isArray(elsbeth.cognitiveIdentity.persuasionHooks) && elsbeth.cognitiveIdentity.persuasionHooks.length >= 3);

  // 2. Anti-flattery guard: hollow compliments cannot farm trust from skeptical mercantile/spymaster characters
  const trustBeforeFlattery = rp.brain.getRecord('severic_nhal').trust;
  const flat1 = await rp.submitPlayerMessage('severic_nhal', 'You are truly wonderful and magnificent, my dear friend.', [], 'honour_without_vanity', { allowOfflineFallback: true });
  assert.equal(flat1.mode, 'OFFLINE_FALLBACK');
  assert.equal(flat1.flatteryRejected, true);
  assert.equal(flat1.xpAwarded, 0);
  assert.ok(rp.brain.getRecord('severic_nhal').trust <= trustBeforeFlattery, 'Hollow flattery must not increase trust on skeptical spymaster');

  // 3. Explicit spoken promise is automatically logged into the Promise Ledger and recalled on follow-up turns
  const pledgeRes = await rp.submitPlayerMessage('elsbeth_goldmere', 'I promise to keep Blackfen Causeway tolls clean and escort your grain wagons by Day 9.', [], 'sovereign_law', { allowOfflineFallback: true });
  assert.ok(pledgeRes.recordedPromise, 'Explicit player promise should be logged into NPC episodic ledger');
  assert.equal(pledgeRes.recordedPromise.dueDay, 9);
  const ledger = rp.brain.getPromiseLedger('elsbeth_goldmere');
  assert.ok(ledger.active.length >= 1);

  // 4. Multi-turn continuity + conditional counteroffer + disrespect grievance consolidation
  const followUp = await rp.submitPlayerMessage('elsbeth_goldmere', 'What barley tonnage can Goldmere ship this winter?', [], 'sovereign_law', { allowOfflineFallback: true });
  assert.ok(followUp.reply.includes('Following your earlier point') || followUp.reply.includes('open pledge') || followUp.reply.includes('Bearing in mind'), 'Follow-up turn should reference prior turn or active pledge');
  assert.ok(followUp.conditionalOffer, 'Mercantile grain discussion should produce a conditional counteroffer');

  const insultRes = await rp.submitPlayerMessage('roderic_vael', 'You are a weak fool and incompetent coward.', [], 'sovereign_law', { allowOfflineFallback: true });
  assert.equal(insultRes.reactionIntent, 'disrespect');
  assert.ok(insultRes.deltas.trust < 0 && insultRes.deltas.resentment > 0, 'Disrespect must reduce trust and raise resentment');
  const rodericCommitments = rp.brain.getActiveCommitmentsAndGrievances('roderic_vael');
  assert.ok(rodericCommitments.activeGrievances.length >= 1, 'Disrespect must be retained as an active grievance');

  // 5. Duplicate memory suppression: repeating same episodic write within 2 days does not spam duplicates
  const epCountBefore = rp.brain.getRecord('roderic_vael').episodic.length;
  rp.brain.recordExchange('roderic_vael', {
    playerText: 'Testing dedupe',
    npcReply: 'Noted.',
    day: 1,
    episodicWrites: [
      { kind: 'GRIEVANCE', summary: 'Repeated grievance check for deduplication verification', salience: 0.85 },
      { kind: 'GRIEVANCE', summary: 'Repeated grievance check for deduplication verification', salience: 0.85 }
    ]
  });
  const epCountAfter = rp.brain.getRecord('roderic_vael').episodic.length;
  assert.equal(epCountAfter - epCountBefore, 1, 'Duplicate episodic writes on the same day must be deduplicated');

  // 6. Strict Epistemic Privacy: private Eldar biographical records NEVER leak into NPC prompt packets
  const packet = buildCognitivePromptPacket({
    character: severic,
    record: rp.brain.getRecord('severic_nhal'),
    simState: sim.state,
    graph: sim.graph,
    playerPrompt: 'Tell me about Eldar Garamov.'
  });
  const serializedPacket = JSON.stringify(packet);
  assert.ok(!serializedPacket.includes('The Unanswered Call'), 'Private Eldar record must not leak into NPC prompt packet');
  assert.ok(!serializedPacket.includes('The Trusted Friend'), 'Private Eldar betrayal must not leak into NPC prompt packet');
  assert.equal(synthesizeOfflineDialogue(packet).isLiveLLM, false, 'Offline synthesis must honestly identify as non-LLM deterministic engine');
});

test('171. Autonomous Character Agency & 13-Polity Strategic Provenance with Cross-System Causality', () => {
  const sim = new GameSimulation({ seed: 42171 });
  // Advance 14 days so both 13-polity utility AI and staggered 5-day autonomous NPC passes execute
  sim.stepDay(14);

  const actionLog = sim.state.politics.polityActionLog || [];
  assert.ok(actionLog.length >= 13, `Expected >= 13 polity strategic actions over 14 days, got ${actionLog.length}`);

  // Verify structured provenance on every polity action log entry
  const sampleLog = actionLog[0];
  assert.ok(sampleLog.provenance, 'Polity action log entry must carry structured provenance');
  assert.ok(sampleLog.provenance.actorId && sampleLog.provenance.polityId && sampleLog.provenance.decisionId);
  assert.ok(Array.isArray(sampleLog.provenance.motivatingConditions) && sampleLog.provenance.motivatingConditions.length >= 1);
  assert.ok(Array.isArray(sampleLog.provenance.stateAffected));
  assert.ok(Number.isFinite(sampleLog.provenance.executedDay) && sampleLog.provenance.executedDay >= 1);

  // Verify significant polity decisions propagated to Causal DAG & Epistemic Courier Layer
  const significantWithCausal = actionLog.filter(a => a.causalEventId && a.provenance?.epistemicDelivery === 'courier_queued');
  assert.ok(significantWithCausal.length >= 1, 'Significant polity actions must emit causal events and courier dispatches');
  const linkedCausal = sim.state.livingRealm.causalEvents.find(ev => ev.id === significantWithCausal[0].causalEventId);
  assert.ok(linkedCausal, 'polityActionLog.causalEventId must resolve in livingRealm.causalEvents');

  // Verify autonomous NPC agents attach structured provenance to executed decisions
  const actedAgents = Object.values(sim.state.livingRealm.npcAgents).filter(a => a.lastDecisionReasoning?.provenance);
  assert.ok(actedAgents.length >= 1, 'At least one autonomous NPC should have executed a decision with structured provenance');
  const prov = actedAgents[0].lastDecisionReasoning.provenance;
  assert.equal(prov.actorId, actedAgents[0].id);
  assert.ok(prov.causalEventId && prov.epistemicDelivery === 'courier_queued');

  // Verify cross-system regional stability / market access remains bounded and updated
  const stabVals = Object.values(sim.state.worldExpansion.regionalStability || {});
  assert.ok(stabVals.length > 0 && stabVals.every(v => v >= 15 && v <= 98), 'Regional stability must stay strictly bounded [15, 98]');
});

test('172. Schema v4 Full Campaign Persistence Round-Trip, Continuation Determinism & Corrupt/Future Save Rejection', async () => {
  const { saveGameSlot, loadGameSlot } = await import('../game/storage.js');
  const memStoreMap = new Map();
  const mockStorage = {
    getItem: (k) => (memStoreMap.has(k) ? memStoreMap.get(k) : null),
    setItem: (k, v) => { memStoreMap.set(k, String(v)); },
    removeItem: (k) => { memStoreMap.delete(k); }
  };

  const simA = new GameSimulation({ seed: 42172 });
  const rpA = new RoleplayEngine(simA);
  configureGeminiBridge({ mode: 'offline_local', endpointUrl: '' });

  // Progress world, log spoken promise, disrespect grievance, and advance 8 days
  await rpA.submitPlayerMessage('elsbeth_goldmere', 'I promise to escort Goldmere grain convoys through Frostgate by Day 14.', [], 'sovereign_law', { allowOfflineFallback: true });
  await rpA.submitPlayerMessage('roderic_vael', 'You are a weak fool to doubt Blackthorne.', [], 'sovereign_law', { allowOfflineFallback: true });
  simA.stepDay(8);

  const snapshotJson = simA.exportSnapshot();
  assert.equal(typeof snapshotJson, 'string');
  assert.ok(!snapshotJson.includes('sk-or-'), 'Save snapshot must never serialize API key patterns');
  assert.ok(!snapshotJson.includes('AIza'), 'Save snapshot must never serialize Google API keys');

  // Exercise real saveGameSlot + loadGameSlot persistence wrapper
  const saveRes = await saveGameSlot('slot_test_172', 'Round-Trip Check', snapshotJson, mockStorage);
  assert.equal(saveRes.ok, true);
  const loadedSlot = await loadGameSlot('slot_test_172', mockStorage);
  assert.equal(loadedSlot.ok, true);
  assert.equal(loadedSlot.state.meta.schemaVersion, SAVE_SCHEMA_VERSION);

  // Reload into a brand-new simulation instance and compare full state
  const simB = new GameSimulation({ seed: 99999 });
  simB.loadFromSnapshot(loadedSlot.data);
  assert.equal(simB.state.meta.totalDaysElapsed, simA.state.meta.totalDaysElapsed);
  assert.equal(simB.state.politics.polityActionLog.length, simA.state.politics.polityActionLog.length);
  assert.deepEqual(
    simB.state.npcMemories.elsbeth_goldmere.conversationThread,
    simA.state.npcMemories.elsbeth_goldmere.conversationThread
  );
  const rpB = new RoleplayEngine(simB);
  assert.equal(
    rpB.brain.getPromiseLedger('elsbeth_goldmere').active.length,
    rpA.brain.getPromiseLedger('elsbeth_goldmere').active.length
  );
  assert.equal(
    rpB.brain.getActiveCommitmentsAndGrievances('roderic_vael').activeGrievances.length,
    rpA.brain.getActiveCommitmentsAndGrievances('roderic_vael').activeGrievances.length
  );

  // Continue both simulations 4 more days and verify deterministic progression after reload
  simA.stepDay(4);
  simB.stepDay(4);
  assert.equal(simB.state.meta.totalDaysElapsed, simA.state.meta.totalDaysElapsed);
  assert.equal(simB.state.economy.treasurySM, simA.state.economy.treasurySM);
  assert.equal(simB.state.politics.polityActionLog[0]?.actionId, simA.state.politics.polityActionLog[0]?.actionId);

  // Corrupt & unsupported future schema (> v4) saves must be rejected truthfully
  mockStorage.setItem('bw_save_corrupt_172', '{not valid json');
  const corruptCheck = await loadGameSlot('corrupt_172', mockStorage);
  assert.equal(corruptCheck.ok, false);
  assert.equal(corruptCheck.corrupt, true);

  const parsedPayload = JSON.parse(snapshotJson);
  mockStorage.setItem('bw_save_future_172', JSON.stringify({
    slotId: 'future_172',
    stateJson: JSON.stringify({ ...parsedPayload, meta: { ...parsedPayload.meta, schemaVersion: 99 } })
  }));
  const futureCheck = await loadGameSlot('future_172', mockStorage);
  assert.equal(futureCheck.ok, false);
  assert.equal(futureCheck.corrupt, false);
  assert.equal(futureCheck.unsupportedSchema, true);
  assert.match(futureCheck.error, /Unsupported.*save schema version/i);
});

test('173. Character Dossier & Parley UI Clarity: Cognitive Identity, Commitments & Decision Provenance', async () => {
  const { selectCharacterDossier } = await import('../game/selectors/world-intelligence.js');
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');
  const { renderDialogueStageHTML } = await import('../game/ui-modals.js');

  const sim = new GameSimulation({ seed: 42173 });
  const rp = new RoleplayEngine(sim);
  configureGeminiBridge({ mode: 'offline_local', endpointUrl: '' });

  await rp.submitPlayerMessage('elsbeth_goldmere', 'I promise to keep Blackfen tolls fair by Day 12.', [], 'sovereign_law', { allowOfflineFallback: true });
  sim.stepDay(6);

  const dossier = selectCharacterDossier(sim, 'elsbeth_goldmere');
  assert.equal(dossier.available, true);
  assert.equal(dossier.cognitiveIdentity.archetype, 'mercantile');
  assert.ok(dossier.commitments.activePromises.length >= 1, 'Dossier selector should surface active promises');

  const dossierHtml = renderCharacterDossierModalHTML(sim, 'elsbeth_goldmere');
  assert.ok(dossierHtml.includes('dossier-cognitive-identity'), 'Dossier modal must render cognitive identity block');
  assert.ok(dossierHtml.includes('Negotiation &amp; Cognitive Profile'));
  assert.ok(dossierHtml.includes('Active Pledge'));
  assert.ok(dossierHtml.includes('Established Facts') && dossierHtml.includes('Rumors / Unverified Intelligence'));

  // Ruler dossier should surface polity strategy provenance
  const rovanDossierHtml = renderCharacterDossierModalHTML(sim, 'rovan_iii');
  assert.ok(rovanDossierHtml.includes('dossier-recent-decisions'));
  assert.ok(rovanDossierHtml.includes('Polity Strategy') || rovanDossierHtml.includes('Autonomous Decision'));

  // Parley stage renders negotiation profile without breaking layout
  const parleyData = rp.openParley('elsbeth_goldmere');
  const parleyHtml = renderDialogueStageHTML(parleyData, 'sovereign_law', [], null, { mode: 'OFFLINE_FALLBACK' });
  assert.ok(parleyHtml.includes('parley-cognitive-profile'), 'Parley stage must render Negotiation Profile block');
  assert.ok(parleyHtml.includes('ledger and collateral'));
});

test('174. Landing Faction Roster Heraldic SVG Crests & Lore Reader Formatted .txt Export', async () => {
  const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(indexHtml.includes('HERALDIC_CREST_CHARGES'), 'index.html must define distinct heraldic crest charges');
  assert.ok(indexHtml.includes('renderPolityCrestSvg'), 'index.html must render SVG heraldic crests next to polity names');
  for (const pid of ['garamov_domain', 'garam', 'ashen', 'steppe', 'avarran', 'ordel', 'skeld', 'thornwald', 'valedorn']) {
    assert.ok(indexHtml.includes(`${pid}:`), `Heraldic crest charge missing for selectable polity ${pid}`);
  }
  assert.ok(indexHtml.includes('id="downloadLoreEntryBtn"'), 'Lore reader pane must expose Download Entry (.txt) button');
  assert.ok(indexHtml.includes('formatLoreEntryAsText') && indexHtml.includes('downloadLoreEntryTxt'), 'Lore reader must export selected canonical entry as formatted .txt');
});

test('175. Living World II: Full-Cast 138-Character Life Tiers, Individualized Schedules & Crisis Interruptions', async () => {
  const { ALL_COGNITIVE_NPCS, getFullCharacterProfile } = await import('../game/npc-dossiers.js');
  const { evaluateDynamicScheduleForCharacter } = await import('../game/living-realm.js');

  const sim = new GameSimulation({ seed: 20261212 });
  const lives = sim.state.livingRealm.characterLives;
  assert.ok(lives && typeof lives === 'object', 'characterLives must initialize on campaign creation');
  assert.equal(Object.keys(lives).length, ALL_COGNITIVE_NPCS.length, 'All 138 registered characters must have a life record');

  // Strict tier accounting: 1 player_sovereign (Eldar), 2 historical_record (deceased), 64 strategic_actor, 71 independent_character
  const tierCounts = { player_sovereign: 0, historical_record: 0, strategic_actor: 0, independent_character: 0 };
  for (const life of Object.values(lives)) {
    tierCounts[life.tier] = (tierCounts[life.tier] || 0) + 1;
    assert.ok(sim.graph.getNode(life.locationId), `Character ${life.id} must resolve to a valid graph node (${life.locationId})`);
  }
  assert.equal(tierCounts.player_sovereign, 1);
  assert.equal(lives.eldar_garamov.tier, 'player_sovereign');
  assert.equal(lives.eldar_garamov.autonomouslyControlled, false, 'Eldar Garamov must never be autonomously operated');
  assert.equal(tierCounts.historical_record, 2, 'Deceased historical monarchs must remain archived');
  assert.equal(lives.aldric_iii.availability, 'deceased_historical');
  assert.equal(tierCounts.strategic_actor, 64);
  assert.equal(tierCounts.independent_character, 72);

  // Schedule differentiation: roles must NOT share universal generic boilerplate
  const elsbethProfile = getFullCharacterProfile(ALL_COGNITIVE_NPCS.find(c => c.id === 'elsbeth_goldmere'), sim.state);
  const cedricProfile = getFullCharacterProfile(ALL_COGNITIVE_NPCS.find(c => c.id === 'cedric_ravenshield'), sim.state);
  const aurelianProfile = getFullCharacterProfile(ALL_COGNITIVE_NPCS.find(c => c.id === 'aurelian_ix'), sim.state);
  assert.notEqual(elsbethProfile.districtSchedule.dawn, cedricProfile.districtSchedule.dawn);
  assert.notEqual(aurelianProfile.districtSchedule.dawn, cedricProfile.districtSchedule.dawn);
  assert.notEqual(elsbethProfile.districtSchedule.dawn, 'Council / Garrison Inspection');
  assert.equal(elsbethProfile.dailySchedule.length, 4);

  // Dynamic schedule interruption: regency & trade disruption shift real character routines
  sim.state.politics.regencyActive = true;
  evaluateDynamicScheduleForCharacter(sim.state, lives.aliya_jamiyeva, 9);
  assert.equal(lives.aliya_jamiyeva.interruptedBy?.trigger, 'regency_duty');
  assert.ok(lives.aliya_jamiyeva.currentActivity.includes('Civil Regent'));

  const grainRoute = sim.state.livingRealm.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  grainRoute.status = 'disrupted';
  evaluateDynamicScheduleForCharacter(sim.state, lives.elsbeth_goldmere, 10);
  assert.equal(lives.elsbeth_goldmere.interruptedBy?.trigger, 'trade_disruption');
  assert.ok(lives.elsbeth_goldmere.currentActivity.includes('Convoy Rerouting'));
});

test('176. Living World II: Route-Valid Physical Travel, Closed-Frontier Respect & Zero Teleportation', async () => {
  const { initiateCharacterTravel, advanceCharacterTravelDaily } = await import('../game/living-realm.js');
  const sim = new GameSimulation({ seed: 20261213 });

  // Refuse to autonomously travel Eldar or deceased monarchs
  assert.equal(initiateCharacterTravel(sim.state, sim.graph, 'eldar_garamov', 'valedorn_city').ok, false);
  assert.equal(initiateCharacterTravel(sim.state, sim.graph, 'aldric_iii', 'goldmere').ok, false);

  // Closed-Frontier enforcement: foreign NPC without permit cannot lawfully enter blackthorne_keep
  const unlawful = initiateCharacterTravel(sim.state, sim.graph, 'rovan_iii', 'blackthorne_keep', { hasDomainPermit: false });
  assert.equal(unlawful.ok, false, 'Foreign ruler without Domain permit must be blocked by Closed-Frontier Law');

  // Lawful route-valid travel for Elsbeth Goldmere from goldmere -> valedorn_city
  const travelRes = initiateCharacterTravel(sim.state, sim.graph, 'elsbeth_goldmere', 'valedorn_city', {
    purpose: 'Electoral grain compact summit',
    stayDays: 2
  });
  assert.equal(travelRes.ok, true, 'Lawful road travel along ProvinceGraph must succeed');
  assert.ok(travelRes.route.length >= 2);
  const elsbethLife = sim.state.livingRealm.characterLives.elsbeth_goldmere;
  assert.equal(elsbethLife.travelStatus, 'traveling');
  assert.equal(elsbethLife.availability, 'unavailable_travel');
  assert.equal(elsbethLife.locationId, 'goldmere', 'Character must not teleport immediately upon departure');

  // Step travel day-by-day until arrival
  let days = 0;
  while (elsbethLife.travelStatus === 'traveling' && days < 30) {
    sim.state.meta.totalDaysElapsed += 1;
    advanceCharacterTravelDaily(sim.state, sim.graph, elsbethLife);
    days++;
  }
  assert.equal(elsbethLife.locationId, 'valedorn_city');
  assert.equal(sim.state.livingRealm.npcAgents.elsbeth_goldmere.locationId, 'valedorn_city', 'Strategic actor location must stay synced');
  assert.equal(elsbethLife.travelStatus, 'visiting');
  assert.ok(elsbethLife.personalHistory.some(h => h.category === 'travel_arrival'));
});

test('177. Living World II: Authentic NPC-to-NPC Social Intelligence, Epistemic Isolation & Dialogue Continuity', async () => {
  const { buildCognitivePromptPacket, synthesizeOfflineDialogue } = await import('../game/gemini-bridge.js');
  const { ALL_COGNITIVE_NPCS } = await import('../game/npc-dossiers.js');

  const sim = new GameSimulation({ seed: 20261214 });
  for (let d = 0; d < 6; d++) sim.stepDay(1);

  const encLog = sim.state.livingRealm.socialEncounterLog || [];
  assert.ok(encLog.length >= 6, 'Multi-day simulation must produce authentic co-located NPC-to-NPC social encounters');
  const sampleEnc = encLog[0];
  assert.equal(sampleEnc.channel, 'co_located_meeting');
  assert.equal(sampleEnc.participantIds.length, 2);
  assert.ok(!sampleEnc.participantIds.includes('eldar_garamov'), 'Player sovereign must not be autonomously simulated in NPC-to-NPC pass');
  assert.ok(!sampleEnc.participantIds.includes('aldric_iii'), 'Deceased monarchs must not attend live meetings');

  // Epistemic isolation: participants receive direct_experience history while a distant unrelated character does not
  const [pA, pB] = sampleEnc.participantIds;
  assert.ok(sim.state.livingRealm.characterLives[pA].personalHistory.some(h => h.id.includes(sampleEnc.id)));
  assert.ok(sim.state.livingRealm.characterLives[pB].personalHistory.some(h => h.id.includes(sampleEnc.id)));
  const distantId = Object.values(sim.state.livingRealm.characterLives)
    .find(l => l.autonomouslyControlled && l.locationId !== sampleEnc.locationId && !sampleEnc.participantIds.includes(l.id))?.id;
  assert.ok(distantId);
  assert.equal(
    sim.state.livingRealm.characterLives[distantId].personalHistory.some(h => h.id.includes(sampleEnc.id)),
    false,
    'Distant non-participant must not gain direct_experience memory of another settlement meeting'
  );

  // Dialogue packet & offline synthesis reflect live characterLife context
  const elsbeth = ALL_COGNITIVE_NPCS.find(c => c.id === 'elsbeth_goldmere');
  const grainRoute = sim.state.livingRealm.tradeRoutes.find(r => r.id === 'route_goldmere_frostgate');
  grainRoute.status = 'disrupted';
  sim.stepDay(1);
  const packet = buildCognitivePromptPacket({
    character: elsbeth,
    simState: sim.state,
    playerPrompt: 'Continue',
    rpMode: 'say'
  });
  assert.ok(packet.speaker.characterLife, 'Cognitive prompt packet must include live characterLife context');
  assert.ok(packet.speaker.characterLife.currentActivity.length > 5);
  const offline = synthesizeOfflineDialogue(packet);
  assert.equal(offline.isLiveLLM, false);
  assert.equal(offline.mode, 'OFFLINE_FALLBACK');
  assert.ok(offline.text.length > 30);
});

test('178. Living World II: 40-Day Determinism, 90-Day Bounded Soak, Persistence Round-Trip, Dossier & Map Presence', async () => {
  const { diffAuthoritativeStates } = await import('../game/living-realm.js');
  const { selectCharacterDossier, selectCharacterMapPresence } = await import('../game/selectors/world-intelligence.js');
  const { renderCharacterDossierModalHTML } = await import('../game/ui/character-dossier.js');

  // 40-day deterministic parity across two identical seeds
  const simA = new GameSimulation({ seed: 919191 });
  const simB = new GameSimulation({ seed: 919191 });
  const tStart = performance.now();
  for (let d = 0; d < 40; d++) {
    simA.stepDay(1);
    simB.stepDay(1);
  }
  const avgDailyMs = (performance.now() - tStart) / 80;
  assert.ok(avgDailyMs < 180, `Average daily step must remain well below 180ms budget (measured ${avgDailyMs.toFixed(2)}ms)`);

  const diff40 = diffAuthoritativeStates(simA.state, simB.state);
  assert.equal(diff40.identical, true, `40-day soak must stay bit-for-bit identical: ${diff40.summary}`);

  // Save/load round-trip preserves characterLives & socialEncounterLog cleanly
  const snapshotJson = simA.exportSnapshot();
  const restored = new GameSimulation({ seed: 111111 });
  restored.loadFromSnapshot(snapshotJson);
  const diffRestored = diffAuthoritativeStates(simA.state, restored.state);
  assert.equal(diffRestored.identical, true, `Save/load round-trip must preserve 6-domain parity: ${diffRestored.summary}`);

  // Continue to 90 days on simA and verify bounded storage caps
  for (let d = 40; d < 90; d++) {
    simA.stepDay(1);
  }
  assert.ok(simA.state.livingRealm.socialEncounterLog.length <= 48, 'socialEncounterLog must stay bounded <= 48');
  for (const life of Object.values(simA.state.livingRealm.characterLives)) {
    assert.ok((life.personalHistory || []).length <= 12, `personalHistory bounded <= 12 for ${life.id}`);
    assert.ok((life.socialEncounters || []).length <= 8, `socialEncounters bounded <= 8 for ${life.id}`);
    assert.ok((life.recentActivities || []).length <= 8, `recentActivities bounded <= 8 for ${life.id}`);
    assert.ok((life.personalCommitments || []).length <= 6, `personalCommitments bounded <= 6 for ${life.id}`);
  }

  // Dossier UI & Map Presence selectors reflect real state
  const dossier = selectCharacterDossier(simA, 'elsbeth_goldmere');
  assert.equal(dossier.characterLife.available, true);
  assert.equal(dossier.characterLife.dailySchedule.length, 4);
  const html = renderCharacterDossierModalHTML(simA, 'elsbeth_goldmere');
  assert.ok(html.includes('dossier-character-life'), 'Dossier HTML must render Current Life & Daily Routine');
  assert.ok(html.includes('dossier-personal-history'), 'Dossier HTML must render Personal History & Social Encounters');

  const presence = selectCharacterMapPresence(simA, 'strategic');
  assert.equal(presence.available, true);
  assert.ok(presence.groups.length >= 8 && presence.totalVisible >= 30);
});

test('179. Governed Living Continent I: 120 Canonical Seats, ~960 Generated Holdings, 420 Counties & Canon Hard-Locks', async () => {
  const { resolveLocationGovernanceProfile } = await import('../game/governed-continent.js');
  const { CANON_SETTLEMENTS } = await import('../game/canon-data.js');

  const sim = new GameSimulation({ seed: 30179 });
  const gc = sim.state.livingRealm.governedContinent;
  assert.ok(gc && typeof gc === 'object', 'governedContinent must initialize on campaign start');
  assert.equal(Object.keys(gc.settlementGovernance).length, CANON_SETTLEMENTS.length, 'All 120 canonical settlements must have governance state');
  assert.equal(Object.keys(gc.countyLedger).length, 420, 'All 420 counties must be tracked in countyLedger');

  // Verify Blackfen & Valedorn baseline crises and institutions
  const blackfenProf = resolveLocationGovernanceProfile(sim.state, sim.graph, 'blackfen');
  assert.equal(blackfenProf.isCanonical, true);
  assert.ok(blackfenProf.institutions.length >= 3);
  assert.ok(blackfenProf.activeCrises.some(c => c.type === 'bridge_work_strain'), 'Blackfen Causeway opens with bridge_work_strain');

  const valedornProf = resolveLocationGovernanceProfile(sim.state, sim.graph, 'valedorn_city');
  assert.ok(valedornProf.activeCrises.some(c => c.type === 'unrest_petition'), 'Valedorn City opens with succession petition crisis');

  // Generated holding (~960 sites) resolves deterministically from county ledger + sparse override
  const sampleGen = sim.graph.expandedWorld.generatedLocations[0];
  const genProf = resolveLocationGovernanceProfile(sim.state, sim.graph, sampleGen.id);
  assert.equal(genProf.isCanonical, false);
  assert.ok(genProf.countyId && genProf.countyName);
  assert.ok(genProf.institutions.length >= 2);
  assert.ok(genProf.actions.length === 5);

  // Canon hard-lock: Widow's Notch permanently sealed & condemned
  const notchProf = resolveLocationGovernanceProfile(sim.state, sim.graph, 'widows_notch');
  const charterAct = notchProf.actions.find(a => a.id === 'charter_institution');
  const reliefAct = notchProf.actions.find(a => a.id === 'grant_civic_relief');
  assert.equal(charterAct.available, false);
  assert.match(charterAct.blockedReason, /sealed and condemned/i);
  assert.equal(reliefAct.available, false);
});

test('180. Governed Living Continent II: Autonomous NPC Institutional Influence, County Coupling & Governor Deputization', async () => {
  const { applyNpcCivicDecision, resolveLocationGovernanceProfile } = await import('../game/governed-continent.js');

  const sim = new GameSimulation({ seed: 30180 });
  const elsbethAgent = sim.state.livingRealm.npcAgents.elsbeth_goldmere;
  assert.ok(elsbethAgent);

  // Move Elsbeth temporarily to blackfen in characterLives and verify deputization + civic repair
  const blackfenGov = sim.state.livingRealm.governedContinent.settlementGovernance.blackfen;
  const beforeRoad = blackfenGov.infrastructure.roadRepairPct;
  sim.state.livingRealm.characterLives.elsbeth_goldmere.locationId = 'blackfen';
  sim.state.livingRealm.characterLives.elsbeth_goldmere.travelStatus = 'visiting';
  const goldmereProfWhileAway = resolveLocationGovernanceProfile(sim.state, sim.graph, 'goldmere');
  assert.equal(goldmereProfWhileAway.authority.governorStatus, 'deputized', 'Absent governor should mark Goldmere authority as deputized');

  const repairRes = applyNpcCivicDecision(sim.state, sim.graph, elsbethAgent, 'REPAIR_LOCAL_WORKS');
  assert.ok(repairRes && repairRes.targetCanonId === 'blackfen');
  assert.ok(blackfenGov.infrastructure.roadRepairPct > beforeRoad, 'REPAIR_LOCAL_WORKS must lift local roadRepairPct');
  assert.ok(sim.state.livingRealm.governedContinent.civicActionLog.length >= 1);

  // Refusal on condemned Widow's Notch
  sim.state.livingRealm.characterLives.elsbeth_goldmere.locationId = 'widows_notch';
  assert.equal(applyNpcCivicDecision(sim.state, sim.graph, elsbethAgent, 'CIVIC_RELIEF_GRANT'), null);

  // Multi-day simulation propagates into countyLedger and emits NPC civic interventions
  for (let d = 0; d < 12; d++) sim.stepDay(1);
  const blackfenCounty = sim.state.livingRealm.governedContinent.countyLedger[blackfenGov.countyId];
  assert.ok(blackfenCounty && blackfenCounty.lastUpdatedDay >= 10);
});

test('181. Governed Living Continent III: Eldar Sovereign Orders, Jurisdiction Gating, Resource Deduction & AI Firewall', async () => {
  const { resolveLocationGovernanceProfile } = await import('../game/governed-continent.js');
  const { evaluateProposedAIActions } = await import('../game/ai-action-validator.js');

  const sim = new GameSimulation({ seed: 30181 });
  const startTreasury = sim.state.economy.treasurySM;
  const startGrain = sim.state.economy.grainStoresT;
  const startIron = sim.state.logistics.equipment.ironRepairStockT;

  // Domain sovereign audit + relief at Blackthorne Keep succeeds and deducts real treasury/grain
  const auditOk = sim.executeCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId: 'blackthorne_keep', actionId: 'inspect_audit' });
  assert.equal(auditOk, true);
  assert.equal(sim.state.economy.treasurySM, startTreasury - 180);

  const reliefOk = sim.executeCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId: 'blackthorne_keep', actionId: 'grant_civic_relief' });
  assert.equal(reliefOk, true);
  assert.equal(sim.state.economy.grainStoresT, startGrain - 35);

  const repairOk = sim.executeCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId: 'frostgate', actionId: 'repair_infrastructure' });
  assert.equal(repairOk, true);
  assert.ok(sim.state.logistics.equipment.ironRepairStockT < startIron);

  // Natural-language civic decree parses and applies to named settlement
  const decreeMsg = sim.parseAndExecuteDecree('Repair roads at Frostgate');
  assert.equal(sim._lastDecreeOk, true, `Civic decree should succeed: ${decreeMsg}`);

  // Foreign site without Eldar present or active treaty/permit is rejected cleanly
  const foreignBlocked = sim.executeCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId: 'valedorn_city', actionId: 'resolve_local_crisis' });
  assert.equal(foreignBlocked, false, 'Must block intervention at Valedorn City without treaty or presence');

  // Grant trade treaty -> Eldar can lawfully repair Blackfen Causeway & resolve crisis
  sim.state.livingRealm.diplomaticPacts.push({
    id: 'pact_test_valedorn_181',
    label: 'Blackfen Roadway Accord',
    type: 'trade_treaty',
    status: 'active',
    parties: ['garamov_domain', 'valedorn'],
    proposedDay: 1,
    signedDay: 1,
    expiresDay: 60
  });
  const blackfenResolve = sim.executeCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId: 'blackfen', actionId: 'resolve_local_crisis' });
  assert.equal(blackfenResolve, true, 'Active treaty enables resolving Blackfen crisis');
  assert.equal(resolveLocationGovernanceProfile(sim.state, sim.graph, 'blackfen').activeCrises.length, 0);

  // Generated holding sparse override & county propagation
  const genSite = sim.graph.expandedWorld.generatedLocations.find(l => l.polityId === 'garamov_domain') || sim.graph.expandedWorld.generatedLocations[0];
  if (genSite.polityId !== 'garamov_domain') {
    sim.state.politics.domainPermits.push(genSite.polityId);
  }
  const genAudit = sim.executeCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId: genSite.id, actionId: 'charter_institution' });
  assert.equal(genAudit, true, 'Eldar can endow generated strategic holdings inside permitted jurisdiction');
  assert.ok(sim.state.livingRealm.governedContinent.generatedOverrides[genSite.id]);

  // AI Validator checks: sovereign permitted, Widow's Notch blocked, foreign ruler blocked
  const aiAllowed = evaluateProposedAIActions(sim, [{ command: 'REPAIR_INFRASTRUCTURE', params: { locationId: 'blackthorne_keep' } }], 'eldar_garamov', { requirePlayerConfirmation: true });
  assert.equal(aiAllowed.pendingConfirmation.length, 1);
  assert.equal(aiAllowed.pendingConfirmation[0].authorized, true);

  const aiNotch = evaluateProposedAIActions(sim, [{ command: 'GOVERN_SETTLEMENT_ACTION', params: { locationId: 'widows_notch', actionId: 'charter_institution' } }], 'eldar_garamov', { requirePlayerConfirmation: true });
  assert.equal(aiNotch.rejected.length, 1);

  const aiForeign = evaluateProposedAIActions(sim, [{ command: 'GOVERN_SETTLEMENT_ACTION', params: { locationId: 'blackthorne_keep', actionId: 'inspect_audit' } }], 'rovan_iii', { requirePlayerConfirmation: true });
  assert.equal(aiForeign.rejected.length, 1);
  assert.equal(aiForeign.rejected[0].authorized, false);
});

test('182. Governed Living Continent IV: 40-Day Determinism, 90-Day Bounded Soak & Legacy Save Migration Parity', async () => {
  const { diffAuthoritativeStates, migrateSaveStateToV4, validateSimulationInvariants } = await import('../game/living-realm.js');
  const { GOVERNED_LOG_MAX, GOVERNED_GENERATED_OVERRIDES_MAX } = await import('../game/governed-continent.js');

  const simA = new GameSimulation({ seed: 77182 });
  const simB = new GameSimulation({ seed: 77182 });
  const t0 = performance.now();
  for (let d = 0; d < 40; d++) {
    simA.stepDay(1);
    simB.stepDay(1);
  }
  const avgMs = (performance.now() - t0) / 80;
  assert.ok(avgMs < 180, `40-day step latency budget exceeded: ${avgMs.toFixed(2)}ms`);

  const diff = diffAuthoritativeStates(simA.state, simB.state);
  assert.equal(diff.identical, true, `Governed continent 40-day run must be deterministic: ${diff.summary}`);

  // Legacy save migration (strip governedContinent -> migrateSaveStateToV4 rehydrates cleanly)
  const legacyPayload = JSON.parse(simA.exportSnapshot());
  delete legacyPayload.livingRealm.governedContinent;
  const migrated = migrateSaveStateToV4(legacyPayload);
  assert.ok(migrated.livingRealm.governedContinent, 'migrateSaveStateToV4 must hydrate governedContinent when absent');
  assert.equal(Object.keys(migrated.livingRealm.governedContinent.settlementGovernance).length, 120);
  assert.equal(Object.keys(migrated.livingRealm.governedContinent.countyLedger).length, 420);

  // 90-day soak & strict invariant check
  for (let d = 40; d < 90; d++) simA.stepDay(1);
  const gc = simA.state.livingRealm.governedContinent;
  assert.ok(gc.civicActionLog.length <= GOVERNED_LOG_MAX);
  assert.ok(Object.keys(gc.generatedOverrides).length <= GOVERNED_GENERATED_OVERRIDES_MAX);
  const inv = validateSimulationInvariants(simA.state, simA.graph);
  assert.equal(inv.ok, true, `90-day simulation invariants failed: ${inv.errors.join('; ')}`);
});

test('183. Governed Living Continent V: Selectors, Location Dossier, Settlement Hub, Court Dashboard & AI Dialogue Integration', async () => {
  const { selectLocationDossier, selectGovernedContinentSummary, selectWildernessCellInspection } = await import('../game/selectors/world-intelligence.js');
  const { renderLocationDossierPanelHTML, renderWildernessCellPanelHTML } = await import('../game/ui/atlas-overlays.js');
  const { renderSettlementHubHTML } = await import('../game/ui-modals.js');
  const { renderRoyalCourtDashboardHTML } = await import('../game/ui/court-dashboard.js');
  const { buildCognitivePromptPacket, synthesizeOfflineDialogue } = await import('../game/gemini-bridge.js');
  const { CANON_SETTLEMENTS } = await import('../game/canon-data.js');
  const { ALL_COGNITIVE_NPCS } = await import('../game/npc-dossiers.js');

  const sim = new GameSimulation({ seed: 30183 });
  const blackfenDossier = selectLocationDossier(sim, 'blackfen');
  assert.ok(blackfenDossier.governance, 'selectLocationDossier must include live governance');
  assert.ok(blackfenDossier.governance.activeCrises.some(c => c.type === 'bridge_work_strain'));

  const dossierHtml = renderLocationDossierPanelHTML(sim, 'blackfen');
  assert.ok(dossierHtml.includes('data-testid="loc-governance-panel"'));
  assert.ok(dossierHtml.includes('data-action="govern-settlement-action"'));
  assert.ok(dossierHtml.includes('data-testid="loc-active-crises"'));

  const btCanon = CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
  const hubHtml = renderSettlementHubHTML(btCanon, 'lords_hall', sim);
  assert.ok(hubHtml.includes('data-testid="settlement-hub-governance"'));
  assert.ok(hubHtml.includes('data-action="govern-settlement-action"'));

  const govSummary = selectGovernedContinentSummary(sim);
  assert.equal(govSummary.available, true);
  assert.equal(govSummary.totalCanonicalSeats, 120);
  assert.equal(govSummary.totalCounties, 420);
  const courtHtml = renderRoyalCourtDashboardHTML(sim, { courtTab: 'realm_intel' });
  assert.ok(courtHtml.includes('data-testid="court-governed-continent"'));

  // Wilderness cell surfaces county governance health
  const manifest = generateWorldScaleManifest();
  let wildId = -1;
  for (let i = 1080; i < TOTAL_LOCATIONS; i++) {
    if (!manifest.strategicByLocId.has(i)) { wildId = i; break; }
  }
  const sampleCell = selectWildernessCellInspection(manifest, wildId, sim);
  assert.ok(sampleCell.available);
  if (sampleCell.countyId) {
    assert.ok(sampleCell.countyGovernance);
    const wildHtml = renderWildernessCellPanelHTML(manifest, wildId, sim);
    assert.ok(wildHtml.includes('County Infrastructure / Output'));
  }

  // AI Parley reflects speaker's local governance & active civic crisis
  const roderic = ALL_COGNITIVE_NPCS.find(c => c.id === 'roderic_vael');
  const packet = buildCognitivePromptPacket({
    character: roderic,
    simState: sim.state,
    playerPrompt: 'How do local courts and granaries fare in your seat?',
    rpMode: 'say'
  });
  assert.ok(packet.speaker.localGovernance, 'Cognitive packet must include speaker.localGovernance');
  assert.ok(packet.worldContext.availableCommandsContext.allowedCommands.includes('GOVERN_SETTLEMENT_ACTION'));
  const offlineReply = synthesizeOfflineDialogue(packet);
  assert.ok(offlineReply.text.length > 30);
});

test('184. Interactive Crest Tooltips (Troop Composition & Dynastic History) & Quick-Save Controls', async () => {
  const fs = await import('node:fs');
  const indexHtml = fs.readFileSync('index.html', 'utf8');
  const gameHtml = fs.readFileSync('game.html', 'utf8');
  const mainJs = fs.readFileSync('game/main.js', 'utf8');

  assert.ok(indexHtml.includes('id="crestTooltip"'), 'Landing page must define #crestTooltip');
  assert.ok(indexHtml.includes('id="quickSaveBtn"'), 'Landing page must define #quickSaveBtn');
  assert.ok(indexHtml.includes('id="quickSaveStatus"'), 'Landing page must define #quickSaveStatus');
  assert.ok(indexHtml.includes('troopComposition') && indexHtml.includes('dynasticHistory'), 'Polity crest metadata must include troopComposition and dynasticHistory');
  for (const pid of ['garamov_domain', 'garam', 'ashen', 'steppe', 'avarran', 'ordel', 'skeld', 'thornwald', 'valedorn']) {
    assert.ok(indexHtml.includes(`${pid}:`), `Missing crest tooltip metadata entry for polity ${pid}`);
  }
  assert.ok(gameHtml.includes('id="btnQuickSave"'), 'Campaign HUD must expose #btnQuickSave button');
  assert.ok(mainJs.includes('async quickSave()'), 'GameApp must implement async quickSave()');
});

test('185. Continental World Integrity: Strict Coastal/River Placement & 0-Land-Hit Sea Routes across 1,080 Nodes & 2,110+ Routes', async () => {
  const { buildExpandedWorldRegistry, validateStrategicLocationGeography } = await import('../game/world-expansion.js');
  const { sampleEdgeCurve } = await import('../game/province-graph.js');
  const { sampleWorldElevation } = await import('../game/world-scale-manifest.js');
  const { CANON_SETTLEMENTS } = await import('../game/canon-data.js');
  const { GAZETTEER_LOCATIONS } = await import('../game/world-gazetteer.js');

  const world = buildExpandedWorldRegistry();
  assert.equal(world.allNavigableLocations.length, 1080);
  assert.ok(world.allRoutes.length >= 2110);

  for (const s of world.allNavigableLocations) {
    const res = validateStrategicLocationGeography(s);
    assert.equal(res.valid, true, `Geographic check failed for ${s.id}: ${res.errors.join('; ')}`);
  }

  for (const e of world.allRoutes) {
    const a = world.navigableById.get(e.from);
    const b = world.navigableById.get(e.to);
    const tier = e.tier || e.terrain || 'road';
    const isSea = tier === 'sea' || tier === 'maritime' || e.terrain === 'sea' || e.terrain === 'maritime';
    let seaPts = 0;
    for (let i = 1; i <= 31; i++) {
      const pt = sampleEdgeCurve(a, b, e, i / 32);
      if (Math.hypot(pt.x - a.x, pt.y - a.y) < 34 || Math.hypot(pt.x - b.x, pt.y - b.y) < 34) continue;
      const elev = sampleWorldElevation(pt.x, pt.y);
      if (isSea) {
        assert.ok(elev < 0.015, `Sea route ${e.id || a.id + '->' + b.id} cuts dry land (${elev.toFixed(3)}) at (${Math.round(pt.x)},${Math.round(pt.y)})`);
      } else if (elev < -0.025) {
        seaPts++;
      }
    }
    assert.ok(seaPts < 2, `Land route ${e.id || a.id + '->' + b.id} (${tier}) crosses open sea (${seaPts} samples)`);
  }

  // Canonical shore sync checks
  const krakens = CANON_SETTLEMENTS.find(s => s.id === 'krakens_reach');
  const krakensGaz = GAZETTEER_LOCATIONS.find(s => s.id === 'krakens_reach');
  assert.equal(krakens.x, krakensGaz.x);
  assert.equal(krakens.y, krakensGaz.y);
  const willow = GAZETTEER_LOCATIONS.find(s => s.id === 'willowbend');
  assert.ok(validateStrategicLocationGeography(willow).valid, 'Willowbend river_port must sit cleanly on river bank');
});





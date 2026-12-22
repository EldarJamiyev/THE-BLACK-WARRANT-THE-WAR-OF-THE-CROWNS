import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANON_CHARACTERS,
  CANON_SETTLEMENTS,
  CANON_SOCIAL_GROUPS,
  resolveCharacterIllustratedArt
} from '../game/canon-data.js';
import { existsSync } from 'node:fs';
import {
  ALL_COGNITIVE_NPCS,
  CHARACTER_BY_ID_MAP,
  CHARACTER_CAPABILITY_REGISTRY,
  SUPPLEMENTAL_CHARACTER_BY_ID_MAP,
  getAuthoritativeCharacter,
  getCharacterCapabilities,
  getFullCharacterProfile
} from '../game/npc-dossiers.js';
import {
  AUTONOMOUS_AGENT_PROFILES,
  INITIAL_DIRECTED_EDGES
} from '../game/living-realm.js';
import {
  CHARACTER_LITERARY_PROFILE_IDS
} from '../game/character-literary-canon.js';
import {
  EXPANDED_CHARACTER_JOURNEY_IDS
} from '../game/character-journey-weave.js';
import {
  BLACKTHORNE_COURT_CHARACTERS,
  EVELYNE_MARCELL_STORYCARD_ONLY,
  BLACKTHORNE_KEEP_SOCIAL_GROUPS
} from '../game/blackthorne-court-cast.js';
import {
  GAZETTEER_LOCATION_FEATURES,
  GAZETTEER_ROUTE_NETWORKS,
  GAZETTEER_LOCATIONS,
  GAZETTEER_ROUTES
} from '../game/world-gazetteer.js';
import { buildExpandedWorldRegistry } from '../game/world-expansion.js';
import { L5_SETTLEMENT_LAYOUTS } from '../game/l5-settlement-renderer.js';
import { GameSimulation } from '../game/engine-core.js';
import { selectSettlementPresence, selectLocationDossier, selectLocationsBrowser } from '../game/selectors/world-intelligence.js';
import { GARAMOV_DAY_ONE_PHASE_ONE_ROSTER, GARAMOV_DAY_ONE_PHASE_TWO_ROSTER, GARAMOV_SECOND_FOUNDING_TIMELINE, GARAMOV_RECKONING_LEDGER, getGaramovEventsForEldarAge } from '../game/garamov-second-founding-canon.js';
import { VANE_GARAMOV_CHARACTER } from '../game/persistent-npc-memory.js';
import { renderSettlementHubHTML } from '../game/ui-modals.js';
import { renderLocationDossierPanelHTML } from '../game/ui/atlas-overlays.js';
import { StoryCardBridge } from '../game/story-card-bridge.js';
import { POLITICAL_ARCHIVE_CARDS } from '../game/political-registry.js';
import { classifyCourtFigure } from '../game/court-presentation.js';

const EXPECTED_IDS = Object.freeze([
  'eveline_rosenthal',
  'malcolm_greymark',
  'hugh_fenmere',
  'alistair_penrose',
  'roland_ashcombe',
  'benedict_crownhall',
  'corvin_steelwright',
  'garrick_morn',
  'oswin_fletcher',
  'edric_stoneward',
  'roderic_vale',
  'gareth_blackthorn',
  'halric_voss',
  'brynn_calder',
  'torren_reed',
  'beatrice_fenwick',
  'nella_reed',
  'ysoria_vale'
]);

const PORTRAIT_ART_BY_ID = Object.freeze({
  "eveline_rosenthal": "assets/art/characters/LADY EVELINE ROSENTHAL — “THE SILVER ENVOY · PRINCIPAL ENVOY OF HOUSE GARAMOV”.jpg",
  "malcolm_greymark": "assets/art/characters/SER MALCOLM GREYMARK — “THE HOUSE MARSHAL · MARSHAL OF HOUSE GARAMOV”.jpg",
  "hugh_fenmere": "assets/art/characters/LORD HUGH FENMERE — “WARDEN OF THE LANDS · ESTATE AND RURAL WARDEN”.jpg",
  "alistair_penrose": "assets/art/characters/LORD ALISTAIR PENROSE — “KEEPER OF THE SEAL · CHANCELLOR OF HOUSE GARAMOV”.jpg",
  "roland_ashcombe": "assets/art/characters/SER ROLAND ASHCOMBE — “THE SHIELD AT THE DOOR · CAPTAIN OF THE HOUSEHOLD GUARD”.jpg",
  "benedict_crownhall": "assets/art/characters/MASTER BENEDICT CROWNHALL — “KEEPER OF THE PURSE · BLACK BANNER PAYMASTER”.jpg",
  "corvin_steelwright": "assets/art/characters/MASTER CORVIN STEELWRIGHT — “THE STEEL KEEPER · BANNER ARMOURY CUSTODIAN”.jpg",
  "garrick_morn": "assets/art/characters/LORD GARRICK MORN — “THE BLACK GAVEL · PROVOST MARSHAL OF THE BLACK BANNER”.jpg",
  "oswin_fletcher": "assets/art/characters/SER OSWIN FLETCHER — “THE RAVEN'S REACH · COMMANDER OF THE BANNER ARCHERS”.jpg",
  "edric_stoneward": "assets/art/characters/MASTER EDRIC STONEWARD — “THE STONEBREAKER · BANNER MASTER OF ENGINEERS”.jpg",
  "roderic_vale": "assets/art/characters/LORD RODERIC VALE — “THE BLACK SPUR · COMMANDER OF THE BANNER CAVALRY”.jpg",
  "gareth_blackthorn": "assets/art/characters/SER GARETH BLACKTHORN — “THE IRON HAND · MASTER OF ARMS”.jpg",
  "halric_voss": "assets/art/characters/COMMANDER HALRIC VOSS — “THE RELUCTANT VETERAN · SENIOR BANNER OFFICER”.jpg",
  "brynn_calder": "assets/art/characters/SER BRYNN CALDER — “THE STANDARD-BEARER · KEEPER OF THE CROWNED RAVEN”.jpg",
  "torren_reed": "assets/art/characters/CAPTAIN TORREN REED — “MASTER OF SCOUTS · BLACK BANNER RECONNAISSANCE CAPTAIN”.jpg",
  "beatrice_fenwick": "assets/art/characters/LADY BEATRICE FENWICK — “THE HOUSEHOLD'S COURTESY · SENIOR LADY OF THE INNER HOUSEHOLD”.jpg",
  "nella_reed": "assets/art/characters/MISTRESS NELLA REED — “THE QUIET ROUTINE · SENIOR HOUSEHOLD ATTENDANT”.jpg",
  "ysoria_vale": "assets/art/characters/LADY YSORIA VALE — “THE LITERATE COMPANION · LADY OF THE INNER HOUSEHOLD”.jpg",
  "evelyne_marcell": "assets/art/characters/LADY EVELYNE MARCELL — “THE VELVET ROSE · COURTLY CONFIDANTE”.jpg",
  "tristan_valehart": "assets/art/characters/SER TRISTAN VALEHART — “KEEPER OF THE STABLES”.jpg",
  "isolde_fenwick": "assets/art/characters/MISTRESS ISOLDE FENWICK — “THE QUIET HEALER”.jpg",
  "mathias_wrenford": "assets/art/characters/LORD MATHIAS WRENFORD — “THE STEADY HAND”.jpg"
});

const STORYCARD_ONLY_ID = 'evelyne_marcell';

const RESERVED_IDS = Object.freeze([
  'mathias_wrenford',
  'isolde_fenwick',
  'tristan_valehart'
]);

test('the 18 approved Blackthorne main characters are canonical, cognitive, autonomous and individually profiled', () => {
  const moduleIds = BLACKTHORNE_COURT_CHARACTERS.map(character => character.id);
  assert.equal(moduleIds.length, 18);
  assert.equal(new Set(moduleIds).size, 18);
  assert.deepEqual([...moduleIds].sort(), [...EXPECTED_IDS].sort());
  for (const id of RESERVED_IDS) {
    assert.ok(!moduleIds.includes(id), `reserved manual character was added to the court module: ${id}`);
  }

  const canonicalIds = new Set([...CANON_CHARACTERS.map(character => character.id), VANE_GARAMOV_CHARACTER.id, EVELYNE_MARCELL_STORYCARD_ONLY.id]);
  const cognitiveIds = new Set(ALL_COGNITIVE_NPCS.map(character => character.id));
  const keep = CANON_SETTLEMENTS.find(location => location.id === 'blackthorne_keep');
  assert.ok(keep);

  for (const id of EXPECTED_IDS) {
    const character = CHARACTER_BY_ID_MAP.get(id);
    assert.ok(character, `missing authoritative character record: ${id}`);
    assert.ok(canonicalIds.has(id), `not in canonical cast: ${id}`);
    assert.ok(cognitiveIds.has(id), `not in cognitive cast: ${id}`);
    assert.equal(CHARACTER_CAPABILITY_REGISTRY[id]?.searchable, true, `not searchable: ${id}`);
    assert.equal(character.locationId, 'blackthorne_keep', `wrong home location: ${id}`);
    const expectedPortrait = PORTRAIT_ART_BY_ID[id];
    assert.ok(expectedPortrait, `missing expected portrait mapping: ${id}`);
    assert.equal(character.art, expectedPortrait, `wrong dedicated portrait path: ${id}`);
    assert.equal(resolveCharacterIllustratedArt(character), expectedPortrait, `portrait resolver did not use the new image: ${id}`);
    assert.ok(existsSync(new URL(`../${expectedPortrait}`, import.meta.url)), `portrait file is missing from the repository: ${expectedPortrait}`);
    assert.ok(keep.presentCharacters.includes(id), `not in Blackthorne presence registry: ${id}`);
    assert.ok(AUTONOMOUS_AGENT_PROFILES.some(profile => profile.id === id), `missing Living Realm agent: ${id}`);

    const profile = getFullCharacterProfile(character);
    assert.ok(profile?.cognitiveIdentity, `missing cognitive identity: ${id}`);
    assert.ok(profile.voice?.length > 30, `missing voice: ${id}`);
    assert.equal(profile.dailySchedule.length, 4, `expected four daily blocks: ${id}`);
    assert.deepEqual(profile.dailySchedule.map(block => block.timeBlock), ['dawn', 'midday', 'dusk', 'night']);
    assert.ok(profile.literaryProfile?.expandedJourney, `missing literary journey: ${id}`);
    assert.ok(profile.literaryProfile.sceneSeeds?.length >= 3, `missing scene seeds: ${id}`);
    assert.ok(profile.literaryProfile.arcStages?.length >= 4, `missing four-stage narrative arc: ${id}`);
    assert.ok(character.officeBoundaries?.length > 30, `missing office boundaries: ${id}`);
    if (id === 'roland_ashcombe') assert.match(character.officeBoundaries, /Toğrul Garamov retains the separate Household Champion remit/i);
    if (id === 'corvin_steelwright') assert.match(character.officeBoundaries, /Hadrik remains House Garamov’s Master Armorer and Master Smith/i);
    if (id === 'roderic_vale') assert.match(character.officeBoundaries, /Seraphine Ashford retains direct command/i);
  }

  assert.equal(CANON_CHARACTERS.length, 126);
  assert.equal(ALL_COGNITIVE_NPCS.length, 138);
  assert.equal(AUTONOMOUS_AGENT_PROFILES.length, 64);
  assert.equal(CHARACTER_LITERARY_PROFILE_IDS.length, 140);
  assert.equal(EXPANDED_CHARACTER_JOURNEY_IDS.length, 140);
  assert.equal(new Set(EXPANDED_CHARACTER_JOURNEY_IDS).size, 140);
});

test('Lady Evelyne Marcell remains separately searchable and story-card-only', () => {
  const figure = EVELYNE_MARCELL_STORYCARD_ONLY;
  assert.equal(figure.id, STORYCARD_ONLY_ID);
  assert.equal(figure.storyCardOnly, true);
  assert.equal(figure.art, PORTRAIT_ART_BY_ID[STORYCARD_ONLY_ID]);
  assert.equal(resolveCharacterIllustratedArt(figure), PORTRAIT_ART_BY_ID[STORYCARD_ONLY_ID]);
  assert.ok(existsSync(new URL(`../${figure.art}`, import.meta.url)));
  assert.equal(figure.age, 18);
  assert.equal(figure.locationId, 'blackthorne_keep');
  assert.ok(!CANON_CHARACTERS.some(character => character.id === STORYCARD_ONLY_ID));
  assert.ok(!ALL_COGNITIVE_NPCS.some(character => character.id === STORYCARD_ONLY_ID));
  assert.ok(!AUTONOMOUS_AGENT_PROFILES.some(profile => profile.id === STORYCARD_ONLY_ID));
  assert.equal(SUPPLEMENTAL_CHARACTER_BY_ID_MAP.get(STORYCARD_ONLY_ID), figure);
  assert.equal(getAuthoritativeCharacter(STORYCARD_ONLY_ID), figure);
  const capability = getCharacterCapabilities(STORYCARD_ONLY_ID);
  assert.equal(capability.registryTier, 'supplemental_storycard');
  assert.equal(capability.isCanonical, false);
  assert.equal(capability.hasCognitiveProfile, false);
  assert.equal(capability.canFullParley, false);
  assert.equal(capability.searchable, true);
  assert.ok(!INITIAL_DIRECTED_EDGES.some(edge => edge.fromId === STORYCARD_ONLY_ID || edge.toId === STORYCARD_ONLY_ID), 'story-card-only figure must not create live NPC relationship edges');
  assert.ok(getFullCharacterProfile(figure)?.voice?.length > 30);
  assert.ok(getFullCharacterProfile(figure)?.literaryProfile?.expandedJourney);
  assert.ok(POLITICAL_ARCHIVE_CARDS.some(card => card.id === 'pol_evelyne_marcell'));
  const archiveMatches = new StoryCardBridge().getCardsForEntity('Lady Evelyne Marcell', 6);
  assert.ok(archiveMatches.some(card => card.id === 'pol_evelyne_marcell'));
});

test('the three user-reserved household professionals remain the existing distinct main-canon records', () => {
  const expected = {
    mathias_wrenford: 'household_seneschal',
    isolde_fenwick: 'household_physician',
    tristan_valehart: 'household_stablemaster'
  };
  for (const [id, role] of Object.entries(expected)) {
    const record = CANON_CHARACTERS.find(character => character.id === id);
    assert.ok(record, `existing reserved record disappeared: ${id}`);
    assert.equal(record.role, role);
    assert.equal(record.locationId, 'blackthorne_keep');
    assert.equal(record.art, PORTRAIT_ART_BY_ID[id], `wrong household portrait path: ${id}`);
    assert.equal(resolveCharacterIllustratedArt(record), PORTRAIT_ART_BY_ID[id]);
    assert.ok(existsSync(new URL(`../${record.art}`, import.meta.url)), `household portrait file is missing: ${record.art}`);
  }
  assert.ok(!BLACKTHORNE_COURT_CHARACTERS.some(character => RESERVED_IDS.includes(character.id)));
});

test('Officers, Counsel & Wardens displays all new figures and the Ladies remain a distinct social group', () => {
  const keep = CANON_SETTLEMENTS.find(location => location.id === 'blackthorne_keep');
  assert.ok(keep);
  const sim = new GameSimulation({ seed: 20261220 });
  const presence = selectSettlementPresence(sim, 'blackthorne_keep');
  const officerIds = new Set(presence.officersAndCourt.map(character => character.id));

  for (const id of [...EXPECTED_IDS, STORYCARD_ONLY_ID]) {
    assert.ok(officerIds.has(id), `${id} is missing from Officers, Counsel & Wardens`);
  }
  assert.equal(presence.officersAndCourt.find(character => character.id === STORYCARD_ONLY_ID)?.storyCardOnly, true);
  assert.equal(presence.socialGroups.length, 1);
  assert.equal(presence.socialGroups[0].id, 'blackthorne_keep_ladies');
  assert.deepEqual(presence.socialGroups[0].memberIds, ['beatrice_fenwick', 'nella_reed', 'ysoria_vale']);
  assert.equal(CANON_SOCIAL_GROUPS.length, 1);
  assert.equal(BLACKTHORNE_KEEP_SOCIAL_GROUPS.length, 1);
  assert.equal(presence.totalPresentCount, 40);

  const html = renderSettlementHubHTML(keep, 'lords_hall', sim);
  const socialGroupStart = html.indexOf('<section class="artisan-court-social-group" data-social-group-id="blackthorne_keep_ladies">');
  assert.notEqual(socialGroupStart, -1, 'the Ladies must render inside their own social-circle section');
  const socialGroupEnd = html.indexOf('</section>', socialGroupStart);
  assert.ok(socialGroupEnd > socialGroupStart, 'the social-circle section must close cleanly');
  const socialGroup = html.slice(socialGroupStart, socialGroupEnd);
  for (const id of ['beatrice_fenwick', 'nella_reed', 'ysoria_vale']) {
    assert.match(socialGroup, new RegExp('data-character-id="' + id + '"'), id + ' must have an individual card in the group');
    assert.match(socialGroup, new RegExp('data-action="open-dossier" data-id="' + id + '"'), id + ' must retain an individual dossier action');
  }
  assert.doesNotMatch(socialGroup, /data-character-id="eveline_rosenthal"/, 'unrelated officers must not be absorbed into the Ladies circle');
  assert.doesNotMatch(socialGroup, new RegExp('data-character-id="' + STORYCARD_ONLY_ID + '"'), 'Evelyne remains separate from the Ladies social group');
  const storyCardIndex = html.indexOf('data-character-id="' + STORYCARD_ONLY_ID + '"');
  const storyCardEnd = html.indexOf('</article>', storyCardIndex);
  assert.ok(storyCardIndex >= 0 && storyCardEnd > storyCardIndex, 'Evelyne must have a visible court story-card entry');
  const storyCardMarkup = html.slice(storyCardIndex, storyCardEnd);
  assert.match(storyCardMarkup, /Story Card/);
  assert.match(storyCardMarkup, /data-storycard-only="true"/);
  assert.doesNotMatch(storyCardMarkup, /data-action="open-parley"/, 'story-card-only figure must not offer autonomous parley');
});

test('new directed relationships preserve sovereign and existing institutional authority', () => {
  const edges = new Set(INITIAL_DIRECTED_EDGES.map(edge => edge.fromId + '->' + edge.toId));
  for (const id of EXPECTED_IDS) {
    assert.ok(edges.has(id + '->eldar_garamov'), `missing directed relationship ${id} -> Eldar`);
    assert.ok(edges.has('eldar_garamov->' + id), `missing directed relationship Eldar -> ${id}`);
  }
  for (const pair of [
    ['malcolm_greymark', 'garran_holt'],
    ['benedict_crownhall', 'ysabet_marlowe'],
    ['oswin_fletcher', 'aldwin_crowe'],
    ['torren_reed', 'odran_voss'],
    ['roland_ashcombe', 'togrul_garamov'],
    ['corvin_steelwright', 'hadrik_stonehand'],
    ['roderic_vale', 'seraphine_ashford']
  ]) {
    assert.ok(edges.has(pair[0] + '->' + pair[1]));
  }
});

test('Vault and Private Chambers are restricted L5 interior features, not invented settlement pins', () => {
  const keep = CANON_SETTLEMENTS.find(location => location.id === 'blackthorne_keep');
  const districts = new Set(L5_SETTLEMENT_LAYOUTS.blackthorne_keep.districts.map(district => district.id));
  assert.ok(districts.has('family_vault'));
  assert.ok(districts.has('private_chambers'));
  const districtRecords = L5_SETTLEMENT_LAYOUTS.blackthorne_keep.districts;
  const bounds = district => ({
    left: district.x - district.w / 2,
    right: district.x + district.w / 2,
    top: district.y - district.h / 2,
    bottom: district.y + district.h / 2
  });
  for (const id of ['family_vault', 'private_chambers']) {
    const current = districtRecords.find(district => district.id === id);
    const a = bounds(current);
    for (const other of districtRecords.filter(district => district.id !== id)) {
      const b = bounds(other);
      const separated = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
      assert.ok(separated, `${id} footprint must not overlap ${other.id}`);
    }
  }

  for (const [id, districtId] of [
    ['garamov_family_vault', 'family_vault'],
    ['eldar_aliya_private_chambers', 'private_chambers']
  ]) {
    const feature = GAZETTEER_LOCATION_FEATURES.find(entry => entry.id === id);
    assert.ok(feature, `missing feature record: ${id}`);
    assert.equal(feature.parentLocationId, keep.id);
    assert.equal(feature.districtId, districtId);
    assert.equal(feature.x, undefined);
    assert.equal(feature.y, undefined);
    assert.match(feature.accessRule, /permission|authorized|invitation/i);
  }

  const sim = new GameSimulation({ seed: 20261220 });
  const dossier = selectLocationDossier(sim, 'blackthorne_keep');
  assert.deepEqual(new Set(dossier.locationFeatures.map(feature => feature.id)), new Set([
    'garamov_family_vault',
    'eldar_aliya_private_chambers'
  ]));
});


test('every canonical location opens a complete site narrative and every attached archive record', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  assert.equal(CANON_SETTLEMENTS.length, 120);
  const escaped = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

  for (const settlement of CANON_SETTLEMENTS) {
    const dossier = selectLocationDossier(sim, settlement.id);
    assert.equal(dossier.available, true, 'missing selected location dossier: ' + settlement.id);
    const html = renderLocationDossierPanelHTML(sim, settlement.id);
    assert.match(html, /data-testid="loc-full-narrative"/, 'missing compiled narrative: ' + settlement.id);

    for (const feature of dossier.locationFeatures || []) {
      assert.ok(html.includes(feature.name), 'missing named feature ' + feature.id + ' at ' + settlement.id);
      if (feature.description) assert.ok(html.includes(escaped(feature.description)), 'missing full feature description ' + feature.id);
      if (feature.accessRule) assert.ok(html.includes(escaped(feature.accessRule)), 'missing feature access rule ' + feature.id);
    }
    for (const network of dossier.routeNetworks || []) {
      assert.ok(html.includes(network.name), 'missing route network ' + network.id + ' at ' + settlement.id);
      if (network.accessAndUse) assert.ok(html.includes(escaped(network.accessAndUse)), 'missing route-use record ' + network.id);
      if (network.operationalLimits) assert.ok(html.includes(escaped(network.operationalLimits)), 'missing route limits ' + network.id);
    }
    for (const connection of dossier.connections || []) {
      assert.ok(html.includes(escaped(connection.name)), 'missing surveyed connection ' + connection.nodeId + ' at ' + settlement.id);
    }
    for (const event of dossier.linkedEvents || []) {
      if (event.title) assert.ok(html.includes(escaped(event.title)), 'missing linked chronicle event ' + event.id);
    }
    for (const group of dossier.socialGroups || []) {
      assert.ok(html.includes(group.name), 'missing local social group ' + group.id);
      assert.ok(html.includes(escaped(group.description)), 'missing full social-group description ' + group.id);
    }
  }
});


test('generated holdings open detailed dossiers without invented canonical history', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const browser = selectLocationsBrowser(sim, { scope: 'generated' });
  assert.equal(browser.available, true);
  assert.equal(browser.generatedCount, 960);
  assert.equal(browser.locations.length, 960);
  const samples = [browser.locations[0], browser.locations[Math.floor(browser.locations.length / 2)], browser.locations.at(-1)];
  const ids = new Set();
  for (const site of samples) {
    if (!site || ids.has(site.id)) continue;
    ids.add(site.id);
    const dossier = selectLocationDossier(sim, site.id);
    assert.equal(dossier.available, true, 'missing generated holding dossier: ' + site.id);
    assert.equal(dossier.isCanonical, false);
    const html = renderLocationDossierPanelHTML(sim, site.id);
    assert.match(html, /data-testid="loc-full-narrative"/);
    assert.match(html, /Regional Holding Scope/);
    assert.match(html, /generated regional holding rather than a separate canonical seat/);
    assert.match(html, /No archived Story Cards are linked directly to this canonical site yet|No separate historical chronicle or noble dynasty is recorded for this regional holding/);
  }
  assert.ok(ids.size >= 2, 'expected more than one generated-location sample');
});

test('Salt Road, Skeld maritime and Ordel river networks bind to existing surveyed geography', () => {
  const routeIds = new Set(GAZETTEER_ROUTES.map(route => route.id));
  const locationIds = new Set(GAZETTEER_LOCATIONS.map(location => location.id));
  const salt = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'salt_road');
  const maritime = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'skeld_maritime_lanes');
  const ordel = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'ordel_river_ferry_gauge');
  const minor = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'borderland_minor_paths');

  assert.ok(salt && maritime && ordel && minor);
  assert.equal(GAZETTEER_LOCATIONS.length, 120);
  assert.ok(salt.routeIds.length >= 7);
  for (const network of [salt, maritime, ordel]) {
    assert.ok(network.routeIds.length > 0);
    assert.ok(network.routeIds.every(id => routeIds.has(id)), `network has an unregistered route: ${network.id}`);
    assert.ok(network.anchorLocationIds.every(id => locationIds.has(id)), `network has an unregistered location: ${network.id}`);
  }
  assert.equal(minor.routeHierarchy, 'local');
  assert.equal(minor.corridorType, 'local_parish');

  const ferry = GAZETTEER_LOCATION_FEATURES.find(feature => feature.id === 'ordel_ferry_ledger_gauge');
  assert.ok(ferry);
  assert.equal(ferry.parentLocationId, 'tiravel');
  assert.ok(ferry.linkedRouteIds.every(id => routeIds.has(id)));
  assert.match(ferry.description, /gauge is an observation, not a flood prediction/i);

  const saltRoute = GAZETTEER_ROUTES.find(route => route.id === salt.routeIds[0]);
  assert.ok(saltRoute.routeNetworkIds.includes('salt_road'));

  const sim = new GameSimulation({ seed: 20261220 });
  const tiravelDossier = selectLocationDossier(sim, 'tiravel');
  assert.ok(tiravelDossier.locationFeatures.some(feature => feature.id === 'ordel_ferry_ledger_gauge'));
  assert.ok(tiravelDossier.routeNetworks.some(network => network.id === 'ordel_river_ferry_gauge'));
  const saltStationDossier = selectLocationDossier(sim, 'saltpan_station');
  assert.ok(saltStationDossier.routeNetworks.some(network => network.id === 'salt_road'));
});

test('deterministically generated local parish tracks enter the Borderland Minor Paths network', () => {
  const expanded = buildExpandedWorldRegistry(20261220);
  const localPaths = expanded.allRoutes.filter(route =>
    route.roadHierarchy === 'local'
    && route.routeNetworkIds?.includes('borderland_minor_paths')
  );
  assert.ok(localPaths.length > 0);
  assert.ok(localPaths.every(route => route.corridorType === 'local_parish'));
  assert.ok(localPaths.every(route => route.distanceKm > 0));
});


test('opening Blackthorne presence is grouped by institution with no duplicate character cards', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const presence = selectSettlementPresence(sim,'blackthorne_keep');
  assert.equal(presence.totalPresentCount,40);
  assert.ok(Array.isArray(presence.courtSections));
  const people = presence.courtSections.flatMap(section => section.subgroups.flatMap(group => group.people));
  const ids = people.map(person => person.id);
  const expectedIds = [...presence.present,...presence.localAuthorities].map(person => person.id);
  for (const id of expectedIds) assert.ok(ids.includes(id),'missing displayed figure: '+id);
  assert.equal(new Set(ids).size,ids.length,'court sections must not duplicate a figure');
  const sectionOf = id => people.find(person => person.id === id)?.courtSectionId;
  assert.equal(sectionOf('eldar_garamov'),'sovereign-seat');
  assert.equal(sectionOf('aliya_jamiyeva'),'grand-ducal-house');
  assert.equal(sectionOf('togrul_garamov'),'grand-ducal-house');
  assert.equal(sectionOf('halric_sorne'),'garamov-high-court');
  assert.equal(sectionOf('tavian_rusk'),'black-banner');
  assert.equal(sectionOf('cedric_ravenshield'),'black-banner');
  assert.equal(sectionOf('mathias_wrenford'),'state-offices-counsel');
  assert.equal(sectionOf('tristan_valehart'),'keep-service-inner-household');
  assert.equal(sectionOf('evelyne_marcell'),'visiting-supplemental');
  assert.equal(people.find(person => person.id === 'evelyne_marcell')?.storyCardOnly,true);
  assert.equal(people.find(person => person.id === 'tavian_rusk')?.courtSubsectionId,'high-command');
  const bySection = id => presence.courtSections.find(section => section.id === id);
  const byGroup = (sectionId,groupId) => bySection(sectionId)?.subgroups.find(group => group.id === groupId)?.people.length || 0;
  assert.equal(bySection('grand-ducal-house')?.count,5);
  assert.equal(byGroup('state-offices-counsel','great-offices'),6);
  assert.equal(byGroup('state-offices-counsel','sovereign-council'),3);
  assert.equal(bySection('garamov-high-court')?.count,1);
  assert.equal(byGroup('black-banner','high-command'),4);
  assert.equal(byGroup('black-banner','specialist-command'),5);
  assert.equal(byGroup('black-banner','senior-discipline'),4);
  assert.equal(byGroup('black-banner','military-administration'),2);
  assert.equal(byGroup('keep-service-inner-household','keep-service'),4);
  assert.equal(byGroup('keep-service-inner-household','inner-household-circle'),3);
});


test('every canonical settlement and Deep Reach share the same unique court-presence projection', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  for (const settlement of CANON_SETTLEMENTS) {
    const presence = selectSettlementPresence(sim,settlement.id);
    assert.ok(Array.isArray(presence.courtSections),settlement.id + ' must expose courtSections');
    const displayed = presence.courtSections.flatMap(section => section.subgroups.flatMap(group => group.people));
    const displayedIds = displayed.map(person => person.id).sort();
    const expectedIds = [...new Set([
      ...(presence.present || []),
      ...(presence.localAuthorities || []),
      ...(presence.inTransit || []),
      ...(presence.memorials || [])
    ].map(person => person.id))].sort();
    assert.deepEqual(displayedIds,expectedIds,settlement.id + ' must display every live presence record exactly once');
    assert.equal(new Set(displayedIds).size,displayedIds.length,settlement.id + ' must not duplicate a person across institutions');
  }
  const deepReach = selectSettlementPresence(sim,'deep_reach');
  const deepPeople = deepReach.courtSections.flatMap(section => section.subgroups.flatMap(group => group.people));
  assert.equal(deepReach.totalPresentCount,1);
  assert.deepEqual(deepPeople.map(person => person.id),['korvin_varga']);
  assert.equal(deepPeople[0]?.courtSectionId,'state-offices-counsel');
  assert.equal(deepPeople[0]?.courtSubsectionId,'deep-reach-administration');
});

test('court sections respond to live location and presence without changing canonical office data', () => {
  const visitingCastellan = classifyCourtFigure({
    id:'garran_holt',name:'Master Garran Holt',title:'Castellan of Blackthorne Keep',
    role:'officer',polityId:'garamov_domain',homeLocationId:'blackthorne_keep',
    locationId:'frostgate',isVisiting:true,presenceStatus:'visiting'
  },{settlementId:'frostgate',polityId:'garamov_domain'});
  assert.equal(visitingCastellan.courtSectionId,'visiting-supplemental');
  const absentBannerOfficer = classifyCourtFigure({
    id:'tavian_rusk',name:'Tavian Rusk',title:'Sergeant-Major of the Black Banner',
    role:'banner_sergeant_major',polityId:'garamov_domain',homeLocationId:'blackthorne_keep',
    locationId:'frostgate',presenceStatus:'in_transit'
  },{settlementId:'blackthorne_keep',polityId:'garamov_domain'});
  assert.equal(absentBannerOfficer.courtSectionId,'away-in-transit-memorials');
  const localRuler = classifyCourtFigure({
    id:'rovan_iii',name:'King Rovan III',title:'King of Garam',role:'monarch',
    polityId:'garam',homeLocationId:'rimegard',locationId:'rimegard',presenceStatus:'present'
  },{settlementId:'rimegard',polityId:'garam'});
  assert.equal(localRuler.courtSectionId,'sovereign-seat');
});


test('Day-1 Blackthorne Keep presence is exactly forty while Harlan and Korvin remain off-roster', () => {
  const phaseOne = GARAMOV_DAY_ONE_PHASE_ONE_ROSTER;
  const phaseTwo = GARAMOV_DAY_ONE_PHASE_TWO_ROSTER;
  const expected = [...phaseOne, ...phaseTwo];
  const keep = CANON_SETTLEMENTS.find(location => location.id === 'blackthorne_keep');
  assert.ok(keep);
  assert.equal(phaseOne.length,17);
  assert.equal(phaseTwo.length,23);
  assert.equal(expected.length,40);
  assert.equal(new Set(expected).size,40);
  assert.equal(keep.presentCharacters.length,40);
  assert.equal(new Set(keep.presentCharacters).size,40);
  assert.deepEqual([...keep.presentCharacters].sort(),[...expected].sort());
  const canonicalIds = new Set([...CANON_CHARACTERS.map(character => character.id), VANE_GARAMOV_CHARACTER.id, EVELYNE_MARCELL_STORYCARD_ONLY.id]);
  for (const id of expected) assert.ok(canonicalIds.has(id),id+' must be an existing canonical cognitive character');
  assert.ok(!expected.includes('harlan_wycliffe'));
  assert.ok(!expected.includes('korvin_varga'));
  const harlan = CANON_CHARACTERS.find(character => character.id === 'harlan_wycliffe');
  assert.equal(harlan?.locationId,'frostgate_outer_hall');
  const outerHall = GAZETTEER_LOCATIONS.find(location => location.id === 'frostgate_outer_hall');
  assert.equal(outerHall?.isOutsideBoundary,true);
  assert.equal(outerHall?.isDomainInterior,false);
  const sim = new GameSimulation({seed:20261222});
  const idsAt = id => {
    const presence = selectSettlementPresence(sim,id);
    return [...(presence.present||[]),...(presence.localAuthorities||[]),...(presence.inTransit||[]),...(presence.memorials||[])].map(person=>person.id);
  };
  assert.ok(idsAt('frostgate_outer_hall').includes('harlan_wycliffe'));
  assert.ok(!idsAt('ironvein').includes('harlan_wycliffe'));
  assert.ok(!idsAt('blackthorne_keep').includes('harlan_wycliffe'));
  const deepReach = selectSettlementPresence(sim,'deep_reach');
  const deepPeople = deepReach.courtSections.flatMap(section => section.subgroups.flatMap(group => group.people));
  assert.deepEqual(deepPeople.map(person=>person.id),['korvin_varga']);
});


test('Second Founding occupation outcomes and Aliya-family rescue are canonically bounded', () => {
  assert.equal(GARAMOV_SECOND_FOUNDING_TIMELINE.length,11);
  const execution = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === 'roderan_execution_elira_capture');
  assert.ok(execution);
  assert.match(execution.summary,/King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct/i);
  assert.match(execution.summary,/ordered Roderan’s public execution/);
  assert.match(execution.summary,/truce flag/i);
  assert.match(execution.summary,/Frostgate Outer Hall/);
  assert.match(execution.summary,/flagstones/i);
  assert.match(execution.summary,/Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan’s public execution/i);
  const eliraDeath = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === 'elira_death_in_custody');
  assert.ok(eliraDeath);
  assert.match(eliraDeath.summary,/remaining Arveth loyalists.*transfer ordered by Bastian Harrow.*resistance agents came close to locating her/i);
  const recovery = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === 'blackthorne_recovery');
  assert.ok(recovery);
  const recoveryFacts = recovery.facts.join(' ');
  assert.match(recoveryFacts,/Othric Marrowe/);
  assert.match(recoveryFacts,/single combat in the inner bailey/);
  assert.match(recoveryFacts,/unpaid conscripts.*lawful quarter/i);
  assert.match(recoveryFacts,/Serad Veyl/);
  assert.match(recoveryFacts,/captured alive/);
  assert.match(recoveryFacts,/tried him publicly and lawfully executed him under the First Compact/);
  assert.match(recoveryFacts,/no secret tunnel/i);

  const othric = GARAMOV_RECKONING_LEDGER.deadBeforeCampaign.find(item => item.name === 'Commander Othric Marrowe');
  const serad = GARAMOV_RECKONING_LEDGER.deadBeforeCampaign.find(item => item.name === 'Provost Serad Veyl');
  assert.match(othric.status,/age 20.*single combat.*inner bailey/i);
  assert.match(serad.status,/age 20.*captured alive.*tried publicly.*lawfully executed under the First Compact/i);
  assert.equal(GARAMOV_RECKONING_LEDGER.totals.dead,3);
  assert.equal(GARAMOV_RECKONING_LEDGER.totals.alive,2);

  const rescue = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === 'aliya_father_rescue');
  assert.ok(rescue);
  assert.equal(rescue.age,null);
  assert.deepEqual(rescue.ageRange,{from:27,to:29});
  assert.match(rescue.summary,/two existing Black Banner companies/);
  assert.match(rescue.summary,/thirty-six-hour forced march/);
  assert.match(rescue.summary,/neither ransom nor political tribute/);
  assert.match(rescue.facts.join(' '),/Aliya’s father’s name.*first meeting.*remain unresolved/i);
  for (const age of [27,28,29]) assert.ok(getGaramovEventsForEldarAge(age).some(item => item.id === 'aliya_father_rescue'));
  assert.ok(!getGaramovEventsForEldarAge(26).some(item => item.id === 'aliya_father_rescue'));
  assert.ok(!getGaramovEventsForEldarAge(30).some(item => item.id === 'aliya_father_rescue'));

  const captivity = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === 'elira_field_names_captivity');
  assert.equal(captivity?.age,'15–27');
  for (const age of [15,16,20,26,27]) assert.ok(getGaramovEventsForEldarAge(age).some(item => item.id === 'elira_field_names_captivity'));
  for (const age of [14,28]) assert.ok(!getGaramovEventsForEldarAge(age).some(item => item.id === 'elira_field_names_captivity'));
});

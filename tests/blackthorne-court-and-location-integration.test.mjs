import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANON_CHARACTERS,
  CANON_SETTLEMENTS,
  CANON_SOCIAL_GROUPS
} from '../game/canon-data.js';
import {
  ALL_COGNITIVE_NPCS,
  CHARACTER_BY_ID_MAP,
  CHARACTER_CAPABILITY_REGISTRY,
  getFullCharacterProfile
} from '../game/npc-dossiers.js';
import { INITIAL_DIRECTED_EDGES, AUTONOMOUS_AGENT_PROFILES } from '../game/living-realm.js';
import { selectSettlementPresence } from '../game/selectors/world-intelligence.js';
import {
  BLACKTHORNE_COURT_CHARACTERS,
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

const EXPECTED_IDS = [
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
  'evelyne_marcell',
  'beatrice_fenwick',
  'nella_reed',
  'ysoria_vale'
];

const RESERVED_IDS = ['mathias_wrenford', 'isolde_fenwick', 'tristan_valehart'];

test('approved Blackthorne court cast is canonical, cognitive, searchable and separately scheduled', () => {
  const castIds = BLACKTHORNE_COURT_CHARACTERS.map(character => character.id);
  assert.equal(castIds.length, 19);
  assert.equal(new Set(castIds).size, castIds.length);
  assert.deepEqual([...castIds].sort(), [...EXPECTED_IDS].sort());

  for (const reservedId of RESERVED_IDS) {
    assert.ok(!castIds.includes(reservedId), `reserved manual character was added: ${reservedId}`);
  }

  const canonicalIds = new Set(CANON_CHARACTERS.map(character => character.id));
  const cognitiveIds = new Set(ALL_COGNITIVE_NPCS.map(character => character.id));
  const keep = CANON_SETTLEMENTS.find(location => location.id === 'blackthorne_keep');
  assert.ok(keep);
  for (const id of EXPECTED_IDS) {
    const character = CHARACTER_BY_ID_MAP.get(id);
    assert.ok(character, `missing authoritative character record: ${id}`);
    assert.ok(canonicalIds.has(id), `not in canonical cast: ${id}`);
    assert.ok(cognitiveIds.has(id), `not in cognitive cast: ${id}`);
    assert.ok(AUTONOMOUS_AGENT_PROFILES.some(profile => profile.id === id), `missing autonomous agent: ${id}`);
    assert.equal(CHARACTER_CAPABILITY_REGISTRY[id].searchable, true);
    assert.equal(character.locationId, 'blackthorne_keep');
    assert.ok(keep.presentCharacters.includes(id), `not in Blackthorne live presence list: ${id}`);

    const profile = getFullCharacterProfile(character);
    assert.ok(profile.cognitiveIdentity);
    assert.ok(profile.voice.length > 20);
    assert.equal(profile.dailySchedule.length, 4);
    assert.deepEqual(profile.dailySchedule.map(block => block.timeBlock), ['dawn', 'midday', 'dusk', 'night']);
    assert.ok(profile.dailySchedule.every(block => block.locationId === 'blackthorne_keep'));
    assert.ok(profile.literaryProfile);
    assert.ok(profile.literaryProfile.expandedJourney);
    assert.ok(character.officeBoundaries?.length > 30, `missing authority boundaries: ${id}`);
  }

  assert.equal(CANON_CHARACTERS.length, 126);
  assert.equal(ALL_COGNITIVE_NPCS.length, 138);
  assert.equal(AUTONOMOUS_AGENT_PROFILES.filter(profile => EXPECTED_IDS.includes(profile.id)).length, 19);
});

test('the new household and officer cast appears in Officers, Counsel & Wardens at Blackthorne Keep', () => {
  const sim = {
    state: {
      meta: { totalDaysElapsed: 0, hourOfDay: 8 },
      livingRealm: { characterLives: {} },
      logistics: { playerParty: { locationId: 'blackthorne_keep', route: [] } },
      parties: [],
      wars: []
    },
    graph: {
      getNode(id) {
        return CANON_SETTLEMENTS.find(location => location.id === id) || null;
      }
    }
  };

  const presence = selectSettlementPresence(sim, 'blackthorne_keep');
  const officers = new Set(presence.officersAndCourt.map(character => character.id));
  for (const id of EXPECTED_IDS) {
    assert.ok(officers.has(id), `${id} is not in Officers, Counsel & Wardens`);
  }

  assert.equal(presence.socialGroups.length, 1);
  assert.equal(presence.socialGroups[0].id, 'blackthorne_keep_ladies');
  assert.deepEqual(presence.socialGroups[0].memberIds, ['beatrice_fenwick', 'nella_reed', 'ysoria_vale']);
});

test('the Ladies of Blackthorne Keep are three distinct, individually playable household NPCs', () => {
  const group = BLACKTHORNE_KEEP_SOCIAL_GROUPS.find(entry => entry.id === 'blackthorne_keep_ladies');
  assert.ok(group);
  assert.deepEqual(group.memberIds, ['beatrice_fenwick', 'nella_reed', 'ysoria_vale']);
  for (const id of group.memberIds) {
    const member = CHARACTER_BY_ID_MAP.get(id);
    assert.ok(member);
    assert.equal(member.socialGroupId, group.id);
    assert.ok(member.officeBoundaries);
  }

  const nella = CHARACTER_BY_ID_MAP.get('nella_reed');
  assert.equal(nella.role, 'senior_household_attendant');
  assert.equal(nella.title, 'The Quiet Routine · Senior Household Attendant');
  assert.match(nella.officeBoundaries, /Garran Holt's authority as Castellan and Chief Steward/i);

  const evelyne = CHARACTER_BY_ID_MAP.get('evelyne_marcell');
  assert.equal(evelyne.age, 18);
  assert.match(evelyne.officeBoundaries, /not an automatic romantic partner/i);
  assert.match(evelyne.officeBoundaries, /Aliya is Eldar’s established wife/i);
  assert.ok(!evelyne.officeBoundaries.includes('automatic affair'));
});

test('initial directed relationships include the new officers without transferring command', () => {
  const edges = new Set(INITIAL_DIRECTED_EDGES.map(edge => edge.fromId + '->' + edge.toId));
  for (const id of EXPECTED_IDS) {
    assert.ok(edges.has(id + '->eldar_garamov'), `missing ${id} -> Eldar`);
    assert.ok(edges.has('eldar_garamov->' + id), `missing Eldar -> ${id}`);
  }
  assert.ok(edges.has('malcolm_greymark->garran_holt'));
  assert.ok(edges.has('benedict_crownhall->ysabet_marlowe'));
  assert.ok(edges.has('oswin_fletcher->aldwin_crowe'));
  assert.ok(edges.has('torren_reed->odran_voss'));
});

test('Blackthorne Vault and Private Chambers are integrated as restricted interior districts, not fake map pins', () => {
  const keep = CANON_SETTLEMENTS.find(location => location.id === 'blackthorne_keep');
  const districts = new Set(L5_SETTLEMENT_LAYOUTS.blackthorne_keep.districts.map(district => district.id));
  assert.ok(districts.has('family_vault'));
  assert.ok(districts.has('private_chambers'));

  const vault = GAZETTEER_LOCATION_FEATURES.find(feature => feature.id === 'garamov_family_vault');
  const chambers = GAZETTEER_LOCATION_FEATURES.find(feature => feature.id === 'eldar_aliya_private_chambers');
  assert.ok(vault);
  assert.ok(chambers);
  assert.equal(vault.parentLocationId, keep.id);
  assert.equal(chambers.parentLocationId, keep.id);
  assert.equal(vault.districtId, 'family_vault');
  assert.equal(chambers.districtId, 'private_chambers');
  for (const feature of [vault, chambers]) {
    assert.equal(feature.x, undefined);
    assert.equal(feature.y, undefined);
    assert.match(feature.accessRule, /permission|authorized|invitation/i);
  }
});

test('Salt Road and Ordel ferry/gauge systems reference only existing route and location records', () => {
  const routeIds = new Set(GAZETTEER_ROUTES.map(route => route.id));
  const locationIds = new Set(GAZETTEER_LOCATIONS.map(location => location.id));
  const saltRoad = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'salt_road');
  const borderPaths = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'borderland_minor_paths');
  const ordel = GAZETTEER_ROUTE_NETWORKS.find(network => network.id === 'ordel_river_ferry_gauge');

  assert.ok(saltRoad);
  assert.ok(borderPaths);
  assert.ok(ordel);
  assert.ok(saltRoad.routeIds.length >= 5);
  assert.ok(saltRoad.routeIds.every(id => routeIds.has(id)));
  assert.equal(borderPaths.routeHierarchy, 'local');
  assert.equal(borderPaths.corridorType, 'local_parish');
  assert.ok(ordel.routeIds.every(id => routeIds.has(id)));
  assert.ok(ordel.anchorLocationIds.every(id => locationIds.has(id)));

  const saltRoute = GAZETTEER_ROUTES.find(route => route.id === saltRoad.routeIds[0]);
  assert.ok(saltRoute.routeNetworkIds.includes('salt_road'));
  const ferryFeature = GAZETTEER_LOCATION_FEATURES.find(feature => feature.id === 'ordel_ferry_ledger_gauge');
  assert.ok(ferryFeature);
  assert.equal(ferryFeature.parentLocationId, 'tiravel');
  assert.ok(ferryFeature.linkedRouteIds.every(id => routeIds.has(id)));
  assert.match(ferryFeature.description, /gauge is an observation, not a flood prediction/i);
});

test('deterministically generated local parish tracks join the Borderland Minor Paths network', () => {
  const expanded = buildExpandedWorldRegistry(20261220);
  const generatedLocal = expanded.allRoutes.filter(route =>
    route.roadHierarchy === 'local'
    && route.routeNetworkIds?.includes('borderland_minor_paths')
  );
  assert.ok(generatedLocal.length > 0, 'expected generated local routes to be tagged');
  assert.ok(generatedLocal.every(route => route.corridorType === 'local_parish'));
  assert.ok(generatedLocal.every(route => route.distanceKm > 0));
});

import test from 'node:test';
import assert from 'node:assert/strict';

import { GameSimulation } from '../game/engine-core.js';
import { GAZETTEER_LOCATIONS, GAZETTEER_ROUTES } from '../game/world-gazetteer.js';
import { CANON_CHARACTERS } from '../game/canon-data.js';
import { VOICE_PROFILES } from '../game/npc-dossiers.js';
import {
  MARTIAL_REGISTER_DOCUMENT,
  MARTIAL_REGISTER_DOCUMENT_ID,
  getMartialRegisterDeliverySummary
} from '../game/martial-register.js';
import { tickPartiesHourly } from '../game/ai-director.js';
import { selectLocationDossier } from '../game/selectors/world-intelligence.js';
import { renderLocationDossierPanelHTML } from '../game/ui/atlas-overlays.js';
import { renderWorldChronicleDrawerHTML } from '../game/ui/world-chronicle.js';

test('the Valedorn first edition is legally registered, Kerran-authenticated and canon-bounded', () => {
  assert.equal(MARTIAL_REGISTER_DOCUMENT.title, 'The Greatest 11 Duelists in the World');
  assert.equal(MARTIAL_REGISTER_DOCUMENT.publicationLocationId, 'valedorn_city');
  assert.equal(MARTIAL_REGISTER_DOCUMENT.publicationLocationName, 'Valedorn');
  assert.equal(MARTIAL_REGISTER_DOCUMENT.registrarId, 'kerran_vale');
  assert.equal(MARTIAL_REGISTER_DOCUMENT.registrarTitle, 'The Iron Writ · Chief Registrar and Custody Examiner');
  assert.equal(MARTIAL_REGISTER_DOCUMENT.legalConfirmerId, 'edwyn_marr');
  assert.equal(MARTIAL_REGISTER_DOCUMENT.highLawConfirmation.locationId, 'valedorn_city');
  assert.match(MARTIAL_REGISTER_DOCUMENT.highLawConfirmation.scope, /lawful registration, public issuance and the recorded custody/i);
  assert.equal(MARTIAL_REGISTER_DOCUMENT.ranking.length, 11);
  assert.deepEqual(MARTIAL_REGISTER_DOCUMENT.ranking.map(item => item.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(MARTIAL_REGISTER_DOCUMENT.ranking.slice(0, 4).map(item => item.id), [
    'eldar_garamov', 'togrul_garamov', 'kael_draven', 'mahir_qadren'
  ]);
  assert.match(MARTIAL_REGISTER_DOCUMENT.ranking[2].basis, /91\/100.*twelve/i);
  assert.match(MARTIAL_REGISTER_DOCUMENT.ranking[2].basis, /does not prove superiority/i);
  assert.match(MARTIAL_REGISTER_DOCUMENT.ranking[1].basis, /not a formal duel/i);
  assert.match(MARTIAL_REGISTER_DOCUMENT.registrarDeclaration, /does not make me the judge/i);
  assert.match(MARTIAL_REGISTER_DOCUMENT.distribution, /Frostgate Outer Hall/i);
  assert.match(MARTIAL_REGISTER_DOCUMENT.distribution, /Pinefall.*Widow's Notch.*permanently sealed/i);
  const kerran = CANON_CHARACTERS.find(character => character.id === 'kerran_vale');
  assert.equal(kerran.title, 'The Iron Writ · Chief Registrar and Custody Examiner');
  assert.match(kerran.publicStance, /authenticates the custody and publication/i);
  assert.doesNotMatch(kerran.biography.currentSituation, /The Greatest 11 Duelists in the World/);
  assert.ok(kerran.lifeChronology.every(entry => !String(entry.event || '').includes('The Greatest 11 Duelists in the World')));
  assert.match(VOICE_PROFILES.kerran_vale.openerLine, /does not make me the judge of a duel/i);
  assert.match(VOICE_PROFILES.kerran_vale.redLines, /adjudicate a duel/i);
});

test('new campaigns register the document at Valedorn and dispatch physical couriers without violating the Closed Frontier', () => {
  const sim = new GameSimulation({ seed: 20261220 });
  const register = sim.state.martialRegister;
  assert.equal(register.documentId, MARTIAL_REGISTER_DOCUMENT_ID);
  assert.equal(register.status, 'published');
  assert.equal(register.issueLocationId, 'valedorn_city');
  assert.equal(register.legalConfirmation.status, 'confirmed');
  assert.equal(register.legalConfirmation.authorityId, 'edwyn_marr');
  assert.equal(Object.keys(register.deliveries).length, GAZETTEER_LOCATIONS.length);
  assert.equal(register.targetCount, GAZETTEER_LOCATIONS.length);
  assert.equal(register.deliveries.valedorn_city.status, 'delivered');
  assert.equal(register.deliveries.blackthorne_keep.status, 'awaiting_outer_hall_handoff');
  assert.equal(register.deliveries.widows_notch.status, 'prohibited_by_sealed_route');
  assert.equal(register.deliveries.widows_notch.approachLocationId, 'pinefall');
  assert.equal(GAZETTEER_ROUTES.find(route => route.id === register.deliveries.widows_notch.sealedRouteId)?.sealed, true);
  assert.ok(!sim.state.parties.some(party => party.missionDocumentId === MARTIAL_REGISTER_DOCUMENT_ID && party.targetNodeId === 'widows_notch'));
  const sealedDossier = selectLocationDossier(sim, 'widows_notch');
  assert.equal(sealedDossier.officialNotices[0].deliveryProhibited, true);
  assert.match(renderLocationDossierPanelHTML(sim, 'widows_notch'), /Official document delivery prohibited by sealed route/);
  assert.ok(!sim.state.chronicleLog.some(entry => String(entry.text || '').includes(MARTIAL_REGISTER_DOCUMENT.title)), 'publication contents must not be globally announced before Eldar receives a courier copy');

  const registerCouriers = sim.state.parties.filter(party => party.missionDocumentId === MARTIAL_REGISTER_DOCUMENT_ID);
  assert.ok(registerCouriers.length > 0);
  assert.ok(registerCouriers.every(party => {
    const target = GAZETTEER_LOCATIONS.find(location => location.id === party.targetNodeId);
    const targetNode = sim.graph.getNode(party.targetNodeId);
    return target && !target.isDomainInterior && !targetNode?.isDomainInterior;
  }), 'foreign Valedorn couriers must not be routed into the Garamov Domain');

  const valedornDossier = selectLocationDossier(sim, 'valedorn_city');
  assert.equal(valedornDossier.officialNotices[0].delivered, true);
  assert.equal(valedornDossier.officialNotices[0].playerCanRead, false);
  assert.equal(valedornDossier.officialNotices[0].title, null);
  const blackthorneDossier = selectLocationDossier(sim, 'blackthorne_keep');
  assert.equal(blackthorneDossier.officialNotices[0].playerCanRead, false);

  const valedornHTML = renderLocationDossierPanelHTML(sim, 'valedorn_city');
  assert.doesNotMatch(valedornHTML, /The Greatest 11 Duelists in the World/);
  assert.match(valedornHTML, /Sealed official correspondence/);
  const chronicleHTML = renderWorldChronicleDrawerHTML(sim);
  assert.doesNotMatch(chronicleHTML, /data-testid="official-martial-register"/);

  const outerHallCourier = registerCouriers.find(party => party.payload?.kind === 'martial_register_domain_handoff');
  assert.ok(outerHallCourier, 'a courier must carry the packet to Frostgate Outer Hall');
  outerHallCourier.currentNodeId = 'frostgate_outer_hall';
  outerHallCourier.locationId = 'frostgate_outer_hall';
  outerHallCourier.route = ['frostgate_outer_hall'];
  outerHallCourier.routeIndex = 0;
  outerHallCourier.payloadDelivered = false;

  const handoffNotes = tickPartiesHourly(sim.state.parties, sim.graph, false, sim.state);
  assert.equal(register.deliveries.frostgate_outer_hall.status, 'delivered');
  assert.equal(register.domainHandoff.status, 'local_relays_dispatched');
  assert.ok(handoffNotes.some(note => note.id === 'martial_register_outer_hall_handoff'));
  const domainRelays = sim.state.parties.filter(party =>
    party.missionDocumentId === MARTIAL_REGISTER_DOCUMENT_ID
    && party.payload?.kind === 'martial_register_location_delivery'
    && party.polityId === 'garamov_domain'
  );
  assert.ok(domainRelays.length > 0, 'the Outer Hall handover must launch local Domain messengers');
  assert.ok(domainRelays.some(party => party.targetNodeId === 'pinefall'), 'the lawful external approach at Pinefall receives a local copy for the sealed Sealfort record');
  assert.ok(Object.values(register.deliveries).every(item => item.status !== 'awaiting_outer_hall_handoff' || domainRelays.some(party => party.targetNodeId === item.locationId)), 'every location awaiting local handover must receive a Domain courier dispatch');
  assert.ok(domainRelays.every(party => party.startNodeId === 'frostgate_outer_hall' && party.hasDomainPermit));
  assert.ok(domainRelays.every(party => {
    const target = GAZETTEER_LOCATIONS.find(location => location.id === party.targetNodeId);
    return target?.isDomainInterior || sim.graph.getNode(party.targetNodeId)?.isDomainInterior;
  }));

  const directCourier = registerCouriers.find(party => party.payload?.kind === 'martial_register_location_delivery' && party.targetNodeId === 'blackfen');
  if (directCourier) {
    directCourier.currentNodeId = 'blackfen';
    directCourier.locationId = 'blackfen';
    directCourier.route = ['blackfen'];
    directCourier.routeIndex = 0;
    directCourier.payloadDelivered = false;
    sim.stepHour();
    assert.equal(register.deliveries.blackfen.status, 'delivered');
    assert.ok(!sim.state.alerts.some(note => String(note.id || '').startsWith('martial_register_delivered_blackfen')));
    assert.ok(!sim.state.chronicleLog.some(entry => String(entry.text || '').includes(MARTIAL_REGISTER_DOCUMENT.title)), 'remote courier delivery must not reveal the document to Eldar at Blackthorne');
    assert.equal(selectLocationDossier(sim, 'blackfen').officialNotices[0].playerCanRead, false);
    assert.doesNotMatch(renderLocationDossierPanelHTML(sim, 'blackfen'), /The Greatest 11 Duelists in the World/);
  }

  const blackthorneRelay = domainRelays.find(party => party.targetNodeId === 'blackthorne_keep');
  assert.ok(blackthorneRelay, 'a local courier must carry the notice from Frostgate Outer Hall to Blackthorne Keep');
  blackthorneRelay.currentNodeId = 'blackthorne_keep';
  blackthorneRelay.locationId = 'blackthorne_keep';
  blackthorneRelay.route = ['blackthorne_keep'];
  blackthorneRelay.routeIndex = 0;
  blackthorneRelay.payloadDelivered = false;
  sim.stepHour();
  assert.equal(register.deliveries.blackthorne_keep.status, 'delivered');
  assert.ok(sim.state.alerts.some(note => String(note.id || '').startsWith('martial_register_delivered_blackthorne')));
  assert.ok(sim.state.chronicleLog.some(entry => String(entry.text || '').includes(MARTIAL_REGISTER_DOCUMENT.title)));
  assert.equal(selectLocationDossier(sim, 'blackthorne_keep').officialNotices[0].playerCanRead, true);
  assert.match(renderLocationDossierPanelHTML(sim, 'blackthorne_keep'), /Read the official document, ranking and signatures/);
  assert.match(renderWorldChronicleDrawerHTML(sim), /data-testid="official-martial-register"/);

  if (directCourier) {
    sim.state.logistics.playerParty.locationId = 'blackfen';
    assert.equal(selectLocationDossier(sim, 'blackfen').officialNotices[0].playerCanRead, true);
    assert.match(renderLocationDossierPanelHTML(sim, 'blackfen'), /Read the official document, ranking and signatures/);
  }

  const summary = getMartialRegisterDeliverySummary(register);
  assert.equal(summary.total, GAZETTEER_LOCATIONS.length);
  assert.ok(summary.delivered >= 2);
  assert.ok(summary.inTransit > 0);
  assert.equal(
    summary.routeUnavailable,
    0,
    `Every surveyed location must have a courier route or lawful Domain relay. Unreachable: ${Object.values(register.deliveries).filter(item => item.status === 'route_unavailable').map(item => item.locationId).join(', ')}`
  );
  assert.equal(summary.deliveryProhibited, 1, 'Widow\'s Notch remains barred while its only mapped approach is sealed');
  assert.equal(register.deliveries.widows_notch.status, 'prohibited_by_sealed_route');

});

test('the martial register and its courier ledger survive save/load and old-save migration', () => {
  const sim = new GameSimulation({ seed: 20261221 });
  const directCourier = sim.state.parties.find(party =>
    party.missionDocumentId === MARTIAL_REGISTER_DOCUMENT_ID
    && party.payload?.kind === 'martial_register_location_delivery'
    && party.targetNodeId === 'blackfen'
  );
  if (directCourier) {
    directCourier.currentNodeId = 'blackfen';
    directCourier.locationId = 'blackfen';
    directCourier.route = ['blackfen'];
    directCourier.routeIndex = 0;
    directCourier.payloadDelivered = false;
    tickPartiesHourly(sim.state.parties, sim.graph, false, sim.state);
  }

  const snapshot = sim.exportSnapshot();
  const restored = new GameSimulation({ seed: 20261221 });
  restored.importSnapshot(snapshot);
  assert.equal(restored.state.martialRegister.documentId, MARTIAL_REGISTER_DOCUMENT_ID);
  assert.equal(restored.state.martialRegister.legalConfirmation.status, 'confirmed');
  if (directCourier) assert.equal(restored.state.martialRegister.deliveries.blackfen.status, 'delivered');

  const legacy = sim.toJSON();
  delete legacy.martialRegister;
  legacy.parties = (legacy.parties || []).filter(party => party?.missionDocumentId !== MARTIAL_REGISTER_DOCUMENT_ID);
  legacy.chronicleLog = (legacy.chronicleLog || []).filter(entry => entry?.title !== MARTIAL_REGISTER_DOCUMENT.title && !String(entry?.text || '').includes(MARTIAL_REGISTER_DOCUMENT.title));
  const migrated = new GameSimulation({ seed: 20261221 });
  migrated.importSnapshot(legacy);
  assert.equal(migrated.state.martialRegister.documentId, MARTIAL_REGISTER_DOCUMENT_ID);
  assert.equal(migrated.state.martialRegister.legalConfirmation.status, 'confirmed');
  assert.equal(migrated.state.martialRegister.deliveries.widows_notch.status, 'prohibited_by_sealed_route');
  assert.ok(migrated.state.parties.some(party => party.missionDocumentId === MARTIAL_REGISTER_DOCUMENT_ID));
  assert.equal(migrated.state.chronicleLog.filter(entry => entry?.title === MARTIAL_REGISTER_DOCUMENT.title || String(entry?.text || '').includes(MARTIAL_REGISTER_DOCUMENT.title)).length, 0);
});

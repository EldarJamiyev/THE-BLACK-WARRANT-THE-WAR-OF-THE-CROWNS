/**
 * The Greatest 11 Duelists in the World — Valedorn official martial register.
 *
 * The document is an authored, published assessment, not a generator of new
 * combat feats. Kerran Vale authenticates custody and publication; the
 * independent martial panel owns the comparative ordering. Courier delivery
 * is saved campaign state and respects the Garamov Closed Frontier.
 */
import { GAZETTEER_LOCATIONS, GAZETTEER_ROUTES } from './world-gazetteer.js';

export const MARTIAL_REGISTER_DOCUMENT_ID = 'the-greatest-11-duelists-in-the-world';

export const MARTIAL_REGISTER_DOCUMENT = Object.freeze({
  id: MARTIAL_REGISTER_DOCUMENT_ID,
  title: 'The Greatest 11 Duelists in the World',
  subtitle: 'Official First Edition · One-on-One Foot Combat Register',
  institution: 'Independent Commission of Martial Records',
  publicationLocationId: 'valedorn_city',
  publicationLocationName: 'Valedorn',
  publicationSeat: 'High Capital · Seat of the High Throne of All Crowns',
  registrarId: 'kerran_vale',
  registrarName: 'Kerran Vale',
  registrarTitle: 'The Iron Writ · Chief Registrar and Custody Examiner',
  technicalAssessorId: 'edran_thalen',
  technicalAssessorName: 'Master Edran Thalen',
  legalConfirmerId: 'edwyn_marr',
  legalConfirmerName: 'High Justiciar Edwyn Marr',
  category: 'one_on_one_foot_combat',
  edition: 'First Public Edition',
  issueWatch: 'Dawn Watch',
  ranking: Object.freeze([
    Object.freeze({ rank: 1, id: 'eldar_garamov', name: 'Eldar Garamov', epithet: 'The Black Warrant', affiliation: 'Garamov Domain', basis: 'The established Frostgate record confirms seven successive victories over Northern Raider champions in single combat. His binding canon establishes peak-human martial mastery.' }),
    Object.freeze({ rank: 2, id: 'togrul_garamov', name: 'Toğrul Garamov', epithet: 'The Black Thorn', affiliation: 'House Garamov · Household Champion', basis: 'Exceptional close-combat, polehammer, poleaxe, grappling and weapon-control profile; the Rill Ford disarm of Kharven Sorn is recorded as battlefield close combat, not a formal duel.' }),
    Object.freeze({ rank: 3, id: 'kael_draven', name: 'Ser Kael Draven', epithet: '', affiliation: 'The Black Banner · Assault Commander', basis: 'Experienced assault commander and close-combat specialist. As a sworn Bannerman he meets the Academy floor of 91/100 in each of twelve disciplines; that threshold alone does not prove superiority over another named fighter.' }),
    Object.freeze({ rank: 4, id: 'mahir_qadren', name: 'Mahir Qadren', epithet: 'The Sword That Reads', affiliation: 'Ashen Empire · Imperial Champion', basis: 'Specialist sword-duelist profile emphasizing footwork, distance, timing, precision, counter-strokes and analytical reading of an opponent.' }),
    Object.freeze({ rank: 5, id: 'garrick_vane', name: 'Ser Garrick Vane', epithet: 'The Unbent Lion', affiliation: 'Valedorn · Crownlands Champion', basis: 'Established sword-fighting profile, discipline and restraint. His position is a comparative panel judgment, not a claim of an undocumented tournament result.' }),
    Object.freeze({ rank: 6, id: 'torvan_keld', name: 'Torvan Keld', epithet: 'The Wolf at the Gate', affiliation: 'Garam Empire · Imperial Champion', basis: 'Battle-axe specialist with documented northern winter endurance and a martial champion profile.' }),
    Object.freeze({ rank: 7, id: 'caelia_varden', name: 'Dame Caelia Varden', epithet: 'The Falcon’s Last Wall', affiliation: 'Avarran High Empire · Imperial Champion', basis: 'Knightly shield-captain with exceptional defensive and mountain-fortress combat profile.' }),
    Object.freeze({ rank: 8, id: 'garran_veld', name: 'Garran Veld', epithet: 'The Thunder Stag', affiliation: 'Thornwald Empire · Imperial Champion', basis: 'Heavy-infantry champion with forest-warfare experience and an established formal-duel tradition.' }),
    Object.freeze({ rank: 9, id: 'haakon_greywake', name: 'Haakon Greywake', epithet: 'The Storm’s Debt', affiliation: 'Skeld Maritime Empire · Imperial Champion', basis: 'Maritime boarding-axe specialist, especially dangerous in confined shipboard engagements.' }),
    Object.freeze({ rank: 10, id: 'khasar_tegin', name: 'Khasar Tegin', epithet: 'The Spear of the Open Sky', affiliation: 'Eastern Steppe Empire · Imperial Champion', basis: 'Mounted lancer and bow specialist. This foot-combat register does not mistake mounted expertise for a direct on-foot result.' }),
    Object.freeze({ rank: 11, id: 'dain_orrow', name: 'Dain Orrow', epithet: 'The Bridge That Held', affiliation: 'Ordel River Empire · Imperial Champion', basis: 'Pike specialist with defensive river-crossing experience; the panel weighs his individual capacity separately from formation command.' })
  ]),
  assessment: Object.freeze({
    basis: 'Authenticated combat records, documented martial profiles, technical discipline, adaptability, defensive ability, pressure performance and endurance.',
    limitation: 'The ordering is the Commission’s official comparative assessment for this first edition. It is not a record of eleven head-to-head matches; undocumented victories, opponents, weapons, dates or outcomes are not asserted.',
    bannerStandard: 'The Black Banner requirement of 91/100 or higher in each of twelve skills is a qualification floor for every sworn member, not a numerical duel ranking and not proof that Kael or any other Bannerman automatically outranks an external champion.',
    nonEffects: 'Publication does not alter character attributes, command, military totals, sovereignty, enlistment, legal rights or any player-controlled outcome.'
  }),
  highLawConfirmation: Object.freeze({
    authorityId: 'edwyn_marr',
    authorityName: 'High Justiciar Edwyn Marr',
    authorityTitle: 'High Justiciar of Valedorn',
    locationId: 'valedorn_city',
    scope: 'Confirms lawful registration, public issuance and the recorded custody of this instrument under the High Law of Valedorn. It does not adjudicate the technical ranking, certify every underlying claim as a direct duel result, compel anyone to fight or alter any realm’s military command.'
  }),
  registrarDeclaration: 'I, Kerran Vale, The Iron Writ, Chief Registrar and Custody Examiner, confirm that this edition has been entered into the public record at Valedorn, that its publication and copies are registered for custody, and that the distinctions between verified feats, professional profiles and comparative assessment are preserved. My seal authenticates the record and its chain of custody; it does not make me the judge of a duel.',
  technicalDeclaration: 'Master Edran Thalen provides technical martial review within his existing instructional and assessment expertise. His Academy office grants no command over the Black Banner. The Independent Commission’s assessment panel retains responsibility for the comparative ordering.',
  distribution: 'Valedorn couriers carry the sealed notice to the surveyed continental locations. For the Garamov Domain, foreign couriers stop at Frostgate Outer Hall; Domain messengers receive the packet there and carry it inward under local authority. No foreign courier is granted entry by this publication. One sealed-route exception applies: the Pinefall–Widow\'s Notch Sealfort Corridor is permanently sealed. A local copy reaches Pinefall, the lawful external approach; no courier enters the Sealfort or reopens the condemned track, and Widow\'s Notch is recorded as delivery-prohibited.'
});

const LOCATION_BY_ID = new Map(GAZETTEER_LOCATIONS.map(location => [location.id, location]));

function getSealedApproach(locationId) {
  const route = GAZETTEER_ROUTES.find(item =>
    item.sealed && (item.from === locationId || item.to === locationId)
  );
  if (!route) return null;
  const approachLocationId = route.from === locationId ? route.to : route.from;
  const approachLocation = LOCATION_BY_ID.get(approachLocationId);
  return {
    routeId: route.id,
    routeName: route.roadName || route.id,
    approachLocationId,
    approachLocationName: approachLocation?.name || approachLocationId
  };
}

function sealedDeliveryReason(approach) {
  return approach
    ? `Delivery into this location is prohibited because the ${approach.routeName} is canonically sealed. The register is retained at the lawful approach in ${approach.approachLocationName}; no courier enters or reopens the route.`
    : 'Delivery into this location is prohibited by its existing sealed-route status. No courier is permitted to enter.';
}

function isDomainInteriorLocation(graph, location) {
  return Boolean(location?.isDomainInterior || graph?.getNode?.(location?.id)?.isDomainInterior);
}

function buildCourierParty(graph, {
  locationId,
  originLocationId = 'valedorn_city',
  polityId = 'valedorn',
  hasDomainPermit = false,
  speedKmDay = 55,
  dispatchedDay = 1,
  relay = false
} = {}) {
  const target = LOCATION_BY_ID.get(locationId);
  const start = graph?.getNode?.(originLocationId);
  const destination = graph?.getNode?.(locationId);
  if (!target || !start || !destination || originLocationId === locationId) return null;

  const plan = graph.findPath(originLocationId, locationId, {
    polityId,
    hasDomainPermit,
    partyArchetype: 'courier'
  });
  if (!plan?.path?.length || plan.path.length < 2) return null;

  const id = `courier_martial_register_${locationId}`;
  const isDomainHandoff = locationId === 'frostgate_outer_hall' && !relay;
  return {
    id,
    name: `${relay ? 'Domain Sealed' : 'Valedorn Sealed'} Courier — ${target.name}`,
    archetype: 'courier',
    polityId,
    color: '#d8c18d',
    strength: 1,
    speedKmDay,
    startNodeId: originLocationId,
    targetNodeId: locationId,
    hasDomainPermit,
    mission: 'deliver_official_document',
    missionDocumentId: MARTIAL_REGISTER_DOCUMENT_ID,
    route: plan.path,
    routeIndex: 0,
    edgeProgressKm: 0,
    currentNodeId: originLocationId,
    locationId: originLocationId,
    x: start.x,
    y: start.y,
    inSupply: true,
    alertRaised: false,
    payload: {
      type: 'martial_register_notice',
      kind: isDomainHandoff ? 'martial_register_domain_handoff' : 'martial_register_location_delivery',
      documentId: MARTIAL_REGISTER_DOCUMENT_ID,
      locationId,
      locationName: target.name,
      dispatchedDay,
      summary: isDomainHandoff
        ? `A sealed copy of “${MARTIAL_REGISTER_DOCUMENT.title}” has reached Frostgate Outer Hall for lawful handover to Domain messengers. The frontier remains closed to foreign riders.`
        : `A sealed Valedorn courier has delivered “${MARTIAL_REGISTER_DOCUMENT.title}” to ${target.name}.`
    }
  };
}

export function createInitialMartialRegisterState({ issuedDay = 1, issuedWatch = 'Dawn Watch' } = {}) {
  const deliveries = {};
  for (const location of GAZETTEER_LOCATIONS) {
    const isIssueSeat = location.id === MARTIAL_REGISTER_DOCUMENT.publicationLocationId;
    const sealedApproach = location.sealed ? getSealedApproach(location.id) : null;
    const deliveryProhibited = Boolean(location.sealed);
    deliveries[location.id] = {
      locationId: location.id,
      locationName: location.name,
      status: isIssueSeat ? 'delivered' : (deliveryProhibited ? 'prohibited_by_sealed_route' : (location.isDomainInterior ? 'awaiting_outer_hall_handoff' : 'awaiting_courier')),
      originLocationId: deliveryProhibited ? (sealedApproach?.approachLocationId || null) : (location.isDomainInterior ? 'frostgate_outer_hall' : 'valedorn_city'),
      approachLocationId: sealedApproach?.approachLocationId || null,
      approachLocationName: sealedApproach?.approachLocationName || null,
      sealedRouteId: sealedApproach?.routeId || null,
      sealedRouteName: sealedApproach?.routeName || null,
      deliveryReason: deliveryProhibited ? sealedDeliveryReason(sealedApproach) : null,
      courierId: null,
      dispatchedDay: isIssueSeat ? issuedDay : null,
      arrivalDay: isIssueSeat ? issuedDay : null,
      routeStage: isIssueSeat ? 'published_at_source' : (deliveryProhibited ? 'sealed_frontier_hold' : (location.isDomainInterior ? 'local_domain_relay' : 'continental_courier'))
    };
  }

  return {
    documentId: MARTIAL_REGISTER_DOCUMENT_ID,
    deliveryRevision: 0,
    status: 'published',
    issuedDay,
    issuedWatch,
    issueLocationId: MARTIAL_REGISTER_DOCUMENT.publicationLocationId,
    registrarId: MARTIAL_REGISTER_DOCUMENT.registrarId,
    legalConfirmation: {
      ...MARTIAL_REGISTER_DOCUMENT.highLawConfirmation,
      status: 'confirmed',
      confirmedDay: issuedDay
    },
    domainHandoff: {
      status: 'awaiting_outer_hall_courier',
      locationId: 'frostgate_outer_hall',
      arrivedDay: null,
      relayDispatchedDay: null
    },
    targetCount: GAZETTEER_LOCATIONS.length,
    deliveries
  };
}

export function ensureMartialRegisterState(existing, options = {}) {
  if (!existing || existing.documentId !== MARTIAL_REGISTER_DOCUMENT_ID) {
    return createInitialMartialRegisterState(options);
  }
  const fresh = createInitialMartialRegisterState({
    issuedDay: Number(existing.issuedDay || options.issuedDay || 1),
    issuedWatch: existing.issuedWatch || options.issuedWatch || 'Dawn Watch'
  });
  const deliveries = { ...fresh.deliveries };
  for (const [id, prior] of Object.entries(existing.deliveries || {})) {
    if (deliveries[id]) deliveries[id] = { ...deliveries[id], ...prior };
  }
  // A sealed approach is a canon restriction, not a broken route; it overrides legacy pending states.
  for (const location of GAZETTEER_LOCATIONS.filter(item => item.sealed)) {
    const approach = getSealedApproach(location.id);
    deliveries[location.id] = {
      ...deliveries[location.id],
      status: 'prohibited_by_sealed_route',
      originLocationId: approach?.approachLocationId || null,
      approachLocationId: approach?.approachLocationId || null,
      approachLocationName: approach?.approachLocationName || null,
      sealedRouteId: approach?.routeId || null,
      sealedRouteName: approach?.routeName || null,
      deliveryReason: sealedDeliveryReason(approach),
      courierId: null,
      arrivalDay: null,
      routeStage: 'sealed_frontier_hold'
    };
  }
  return {
    ...fresh,
    ...existing,
    legalConfirmation: { ...fresh.legalConfirmation, ...(existing.legalConfirmation || {}) },
    domainHandoff: { ...fresh.domainHandoff, ...(existing.domainHandoff || {}) },
    targetCount: GAZETTEER_LOCATIONS.length,
    deliveries
  };
}

export function createInitialMartialRegisterCourierParties(graph, registerState, { speedKmDay = 55 } = {}) {
  const register = registerState?.documentId === MARTIAL_REGISTER_DOCUMENT_ID ? registerState : createInitialMartialRegisterState();
  const parties = [];
  for (const location of GAZETTEER_LOCATIONS) {
    if (location.id === MARTIAL_REGISTER_DOCUMENT.publicationLocationId) continue;
    const delivery = register.deliveries[location.id];
    if (delivery?.status === 'prohibited_by_sealed_route' || location.sealed || graph?.getNode?.(location.id)?.sealed) continue;
    if (isDomainInteriorLocation(graph, location)) {
      const delivery = register.deliveries[location.id];
      delivery.status = 'awaiting_outer_hall_handoff';
      delivery.originLocationId = 'frostgate_outer_hall';
      delivery.routeStage = 'local_domain_relay';
      continue;
    }
    const party = buildCourierParty(graph, {
      locationId: location.id,
      originLocationId: 'valedorn_city',
      polityId: 'valedorn',
      hasDomainPermit: false,
      speedKmDay,
      dispatchedDay: register.issuedDay
    });
    if (party) {
      delivery.status = 'in_transit';
      delivery.courierId = party.id;
      delivery.dispatchedDay = register.issuedDay;
      parties.push(party);
    } else {
      delivery.status = 'awaiting_outer_hall_handoff';
      delivery.originLocationId = 'frostgate_outer_hall';
      delivery.routeStage = 'local_domain_relay';
      delivery.handoffReason = 'No lawful foreign courier path; dispatch is deferred to Domain messengers at Frostgate Outer Hall.';
    }
  }
  return parties;
}

export function createMartialRegisterDomainRelayCouriers(graph, registerState, { speedKmDay = 55, dispatchedDay = 1 } = {}) {
  const register = registerState?.documentId === MARTIAL_REGISTER_DOCUMENT_ID ? registerState : createInitialMartialRegisterState();
  const parties = [];
  for (const location of GAZETTEER_LOCATIONS) {
    const delivery = register.deliveries[location.id];
    if (delivery?.status === 'prohibited_by_sealed_route' || location.sealed || graph?.getNode?.(location.id)?.sealed) continue;
    const requiresDomainRelay = isDomainInteriorLocation(graph, location)
      || delivery?.status === 'awaiting_outer_hall_handoff';
    if (!requiresDomainRelay) continue;
    if (delivery?.status === 'delivered' || delivery?.status === 'in_transit') continue;
    const party = buildCourierParty(graph, {
      locationId: location.id,
      originLocationId: 'frostgate_outer_hall',
      polityId: 'garamov_domain',
      hasDomainPermit: true,
      speedKmDay,
      dispatchedDay,
      relay: true
    });
    if (party) {
      delivery.status = 'in_transit';
      delivery.courierId = party.id;
      delivery.originLocationId = 'frostgate_outer_hall';
      delivery.dispatchedDay = dispatchedDay;
      delivery.routeStage = 'local_domain_relay';
      parties.push(party);
    } else {
      delivery.status = 'route_unavailable';
    }
  }
  register.domainHandoff.status = parties.length ? 'local_relays_dispatched' : 'relay_routes_unavailable';
  register.deliveryRevision = Number(register.deliveryRevision || 0) + 1;
  register.domainHandoff.relayDispatchedDay = dispatchedDay;
  return parties;
}

export function markMartialRegisterDelivered(registerState, locationId, arrivalDay = 1) {
  if (!registerState || registerState.documentId !== MARTIAL_REGISTER_DOCUMENT_ID) return false;
  const delivery = registerState.deliveries?.[locationId];
  if (!delivery || delivery.status === 'delivered' || delivery.status === 'prohibited_by_sealed_route') return false;
  delivery.status = 'delivered';
  delivery.arrivalDay = arrivalDay;
  registerState.deliveryRevision = Number(registerState.deliveryRevision || 0) + 1;
  if (locationId === 'frostgate_outer_hall') {
    registerState.domainHandoff.status = 'delivered_to_outer_hall';
    registerState.domainHandoff.arrivedDay = arrivalDay;
  }
  return true;
}

export function getMartialRegisterDeliverySummary(registerState) {
  const deliveries = Object.values(registerState?.deliveries || {});
  return {
    total: GAZETTEER_LOCATIONS.length,
    delivered: deliveries.filter(item => item.status === 'delivered').length,
    inTransit: deliveries.filter(item => item.status === 'in_transit').length,
    awaitingHandoff: deliveries.filter(item => item.status === 'awaiting_outer_hall_handoff').length,
    routeUnavailable: deliveries.filter(item => item.status === 'route_unavailable').length,
    deliveryProhibited: deliveries.filter(item => item.status === 'prohibited_by_sealed_route').length
  };
}

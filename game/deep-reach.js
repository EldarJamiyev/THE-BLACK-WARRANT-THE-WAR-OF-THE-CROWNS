/**
 * The Deep Reach — Fivefold Subterranean Network
 *
 * This is a separate underground simulation. It is deliberately not a polity,
 * surface settlement, province, or edge in the continental route graph.
 * Its 91,200 km² figure is the cumulative network-equivalent across five
 * strata, not a new surface territory or a continuous open cavern.
 */
export const DEEP_REACH_AREA_EQUIVALENT_KM2 = 91_200;
export const DEEP_REACH_MAPPED_ARTERIAL_KM = 3_400;
export const DEEP_REACH_SURFACE_ENTRANCES_INSIDE_DOMAIN = 0;

/**
 * Map-only locator for the underground gameplay layer.
 * Its x/y pair is a cartographic label anchor, not a surface entrance,
 * settlement, province, or overland route node.
 */
export const DEEP_REACH_MAP_LOCATION = Object.freeze({
  id: 'deep_reach',
  name: 'The Deep Reach',
  subtitle: 'Subsurface Network · Garamov Domain',
  polityId: 'garamov_domain',
  x: 5850,
  y: 2850,
  mapLayer: 'subsurface',
  mapAnchorOnly: true,
  isSurfaceSettlement: false,
  isNavigableSurfaceLocation: false,
  description: 'A map-layer locator for the subterranean network beneath and beyond the northern mountain system. This marker is not a surface entrance.'
});

export function isDeepReachMapLocationHit(worldX, worldY, scale = 1) {
  const safeScale = Math.max(0.16, Number(scale) || 1);
  if (!Number.isFinite(worldX) || !Number.isFinite(worldY)) return false;
  const dx = worldX - DEEP_REACH_MAP_LOCATION.x;
  const dy = worldY - DEEP_REACH_MAP_LOCATION.y;
  const markerRadius = Math.min(120, Math.max(34, 18 / safeScale));
  if (Math.hypot(dx, dy) <= markerRadius) return true;

  // At regional and closer zoom levels, the visible nameplate is part of the clickable target.
  if (safeScale > 0.28) {
    const labelLeft = 16 / safeScale;
    const labelRight = 145 / safeScale;
    const labelHalfHeight = 18 / safeScale;
    return dx >= labelLeft && dx <= labelRight && Math.abs(dy) <= labelHalfHeight;
  }
  return false;
}

export const DEEP_REACH_LAYERS = Object.freeze([
  { id: 'broken_crown', name: 'The Broken Crown', order: 1, areaEquivalentKm2: 18_240, depthBand: 'Upper works', purpose: 'First Empire service galleries, drainage, archives and controlled transfer chambers.', condition: 'Mixed; surveyed sectors coexist with collapsed and sealed works.' },
  { id: 'black_flumes', name: 'The Black Flumes', order: 2, areaEquivalentKm2: 18_240, depthBand: 'Waterworks', purpose: 'Subterranean rivers, reservoirs, drainage and limited freight waterways.', condition: 'Operational only where water, air and structural inspections remain current.' },
  { id: 'sunken_veins', name: 'The Sunken Veins', order: 3, areaEquivalentKm2: 18_240, depthBand: 'Mineral works', purpose: 'Finite gemstone and industrial-mineral extraction, sorting and storage.', condition: 'Active extraction is limited by surveyed reserves, labor and transport.' },
  { id: 'iron_veins', name: 'The Iron Veins', order: 4, areaEquivalentKm2: 18_240, depthBand: 'Industrial works', purpose: 'Repair shops, water-driven machinery, managed foundries and secure workshops.', condition: 'Dependent on imported fuel, timber, medicines and specialist materials.' },
  { id: 'crownless_deep', name: 'The Crownless Deep', order: 5, areaEquivalentKm2: 18_240, depthBand: 'Restricted lower works', purpose: 'Flooded, sealed, collapsed or unverified First Empire installations.', condition: 'Mostly inaccessible; no complete map or guaranteed route exists.' }
]);

export const DEEP_REACH_NODES = Object.freeze([
  { id: 'broken_crown_archive', name: 'Broken Crown Archive', layerId: 'broken_crown', kind: 'archive', initialStatus: 'discovered', description: 'A controlled records chamber containing recovered survey fragments and authenticated copies.' },
  { id: 'black_flumes_transfer', name: 'Black Flumes Transfer', layerId: 'black_flumes', kind: 'waterway_station', initialStatus: 'discovered', description: 'A monitored transfer chamber serving a limited navigable waterway.' },
  { id: 'sunken_veins_mine_7', name: 'Sunken Veins — Mine Seven', layerId: 'sunken_veins', kind: 'mine', initialStatus: 'discovered', description: 'A working gemstone extraction sector with finite surveyed reserves and unresolved older workings.' },
  { id: 'iron_veins_foundry', name: 'Iron Veins Foundry', layerId: 'iron_veins', kind: 'workshop', initialStatus: 'discovered', description: 'A managed repair and metalworking complex; production depends on fuel and imported inputs.' },
  { id: 'canary_ward', name: 'Canary Ward', layerId: 'broken_crown', kind: 'environment_station', initialStatus: 'rumoured', description: 'A specialist monitoring station whose records are incomplete.' },
  { id: 'survey_wardens_station', name: 'Survey Wardens Station', layerId: 'iron_veins', kind: 'restricted_technical_station', initialStatus: 'restricted', description: 'A controlled station for route-safety inspection records, equipment custody and worksite training.' },
  { id: 'last_ledger', name: 'The Last Ledger', layerId: 'crownless_deep', kind: 'restricted_archive', initialStatus: 'restricted', description: 'Korvin’s most sensitive operational archive. It is not a complete map of the network.' },
  { id: 'crownless_lower_works', name: 'Crownless Lower Works', layerId: 'crownless_deep', kind: 'sealed_ruins', initialStatus: 'sealed', description: 'An unverified complex beyond damaged and flooded First Empire bulkheads.' },
  { id: 'north_river_gate_approach', name: 'Northern River-Gate Approach', layerId: 'black_flumes', kind: 'external_approach', initialStatus: 'restricted', description: 'A recorded external approach outside the surveyed Domain perimeter; no surface map coordinate or continental route is assigned.' },
  { id: 'western_river_gate_approach', name: 'Western River-Gate Approach', layerId: 'black_flumes', kind: 'external_approach', initialStatus: 'restricted', description: 'A second recorded external approach beyond the Domain survey; its exact location remains compartmentalized.' }
]);

export const DEEP_REACH_ROUTES = Object.freeze([
  { id: 'route_archive_flumes', from: 'broken_crown_archive', to: 'black_flumes_transfer', distanceKm: 14, status: 'confirmed' },
  { id: 'route_flumes_mine7', from: 'black_flumes_transfer', to: 'sunken_veins_mine_7', distanceKm: 21, status: 'confirmed' },
  { id: 'route_mine_foundry', from: 'sunken_veins_mine_7', to: 'iron_veins_foundry', distanceKm: 17, status: 'confirmed' },
  { id: 'route_foundry_canary', from: 'iron_veins_foundry', to: 'canary_ward', distanceKm: 11, status: 'unverified' },
  { id: 'route_flumes_north_gate', from: 'black_flumes_transfer', to: 'north_river_gate_approach', distanceKm: 38, status: 'restricted' },
  { id: 'route_flumes_west_gate', from: 'black_flumes_transfer', to: 'western_river_gate_approach', distanceKm: 52, status: 'restricted' },
  { id: 'route_foundry_last_ledger', from: 'iron_veins_foundry', to: 'last_ledger', distanceKm: 44, status: 'restricted' },
  { id: 'route_ledger_crownless', from: 'last_ledger', to: 'crownless_lower_works', distanceKm: 9, status: 'sealed' }
]);

export const DEEP_REACH_FIVE_MEASURES = Object.freeze([
  { id: 'first_measure', title: 'The First Measure', remit: 'Administration, personnel rolls, sector accounts, contracts and internal adjudication.' },
  { id: 'second_measure', title: 'The Second Measure', remit: 'Mining, mineral reserves, workshops, production quality and material accounting.' },
  { id: 'third_measure', title: 'The Third Measure', remit: 'Navigation, freight schedules, waterways, drainage and infrastructure maintenance.' },
  { id: 'fourth_measure', title: 'The Fourth Measure', remit: 'Intelligence validation, counterintelligence, source protection and information custody.' },
  { id: 'fifth_measure', title: 'The Fifth Measure', remit: 'Site safety, lawful facility access, emergency response and reviewable protection procedures.' }
]);

export const DEEP_REACH_WORK_ORGANIZATIONS = Object.freeze([
  { id: 'ledgerhouse', name: 'The Ledgerhouse', function: 'Financial records, verified obligations, cargo accounts and institutional archives.' },
  { id: 'hooded_pilots', name: 'The Hooded Pilots', function: 'Compartmentalized navigators; each holds only the routes required for their assigned sector.' },
  { id: 'canary_companies', name: 'The Canary Companies', function: 'Environmental monitors trained to identify dangerous changes in air, water and structural conditions.' },
  { id: 'black_flume_crews', name: 'The Black Flume Crews', function: 'Waterway maintenance, freight handling and controlled underground transport.' },
  { id: 'deepwrights', name: 'The Deepwrights', function: 'Engineers, miners, surveyors, repair crews and industrial specialists.' },
  { id: 'survey_wardens', name: 'The Survey Wardens', function: 'Trained route inspectors who verify passage condition, maintain restricted worksite access and record safety closures under Korvin’s delegated authority.' },
  { id: 'iron_hands', name: 'The Iron Hands', function: 'Lawful facility protection, safety enforcement and emergency access control under Korvin’s delegated operating orders.' },
  { id: 'wage_crews', name: 'The Contract Crews', function: 'Skilled and general work teams engaged under recorded terms, transparent compensation, safe-work requirements and reviewable grievance procedures.' }
]);

// Backward-compatible export alias; these records are work organizations, not castes.
export const DEEP_REACH_CASTES = DEEP_REACH_WORK_ORGANIZATIONS;

export const DEEP_REACH_COMMODITIES = Object.freeze([
  { id: 'uncut_rubies', name: 'Uncut Rubies', source: 'corundum', unit: 'kg', reserveKg: 2_400, dailyOutputKg: 0.32, priceSMPerKg: 190 },
  { id: 'uncut_sapphires', name: 'Uncut Sapphires', source: 'corundum', unit: 'kg', reserveKg: 3_100, dailyOutputKg: 0.42, priceSMPerKg: 150 },
  { id: 'deep_emeralds', name: 'Deep Emeralds', source: 'beryl', unit: 'kg', reserveKg: 880, dailyOutputKg: 0.12, priceSMPerKg: 310 },
  { id: 'deep_amethyst', name: 'Deep Amethyst', source: 'quartz', unit: 'kg', reserveKg: 5_200, dailyOutputKg: 0.72, priceSMPerKg: 48 },
  { id: 'unrefined_beryl', name: 'Unrefined Beryl', source: 'beryl', unit: 'kg', reserveKg: 2_650, dailyOutputKg: 0.30, priceSMPerKg: 76 },
  { id: 'imported_skeld_pearls', name: 'Imported Skeld Pearls', source: 'imported_pearl', unit: 'kg', reserveKg: 0, dailyOutputKg: 0, priceSMPerKg: 225 }
]);

export const DEEP_REACH_TACTICAL_RULES = Object.freeze({
  theatre: 'subterranean',
  unitSize: 'small_infantry_detachments',
  recommendedDetachmentMin: 6,
  recommendedDetachmentMax: 36,
  cavalryAllowed: false,
  artilleryAllowed: false,
  shieldwallAllowed: false,
  squareAllowed: false,
  heavyFormationAllowed: false,
  visibilityBasePct: 28,
  supplyModel: 'carried_consumables_and_controlled_resupply',
  trackedSupplies: ['lamp oil', 'water', 'medical dressings', 'rope', 'food'],
  hazardModel: ['air-quality', 'water-level', 'structural-stability', 'fire-smoke', 'route-integrity'],
  rule: 'Subsurface work and emergency operations are not a normal surface battlefield. Resolve small-party movement, visibility, fatigue, supply and physical hazards; do not grant automatic victories or remove Black Banner capability.'
});

export const DEEP_REACH_CAMPAIGN_ARCS = Object.freeze([
  { id: 'ledger_without_owner', title: 'A Ledger Without an Owner', stage: 'available', summary: 'Unreconciled mineral accounts expose gaps between separate work teams, contracts and recorded deliveries.' },
  { id: 'dead_gallery', title: 'The Dead Gallery', stage: 'locked', summary: 'A newly examined First Empire passage raises questions about access, ownership and structural safety.' },
  { id: 'mine_seven', title: 'Mine Seven', stage: 'available', summary: 'A worksite incident tests the quality of maintenance records, labor protections and Korvin’s command.' },
  { id: 'frost_ledger', title: 'The Frost-Ledger', stage: 'available', summary: 'Korvin’s authority and relationship with Eldar are established through evidence, negotiation and accountability.' },
  { id: 'black_flume_manifest', title: 'The Black Flume Manifest', stage: 'locked', summary: 'Cargo discrepancies test manifest custody, transfer capacity and the limits of the inspected freight network.' },
  { id: 'the_uncounted', title: 'The Uncounted', stage: 'locked', summary: 'A workforce audit reconciles incomplete rosters, disputed pay entries, contractor terms and worksite safety claims.' },
  { id: 'seven_locks_below', title: 'The Seven Locks Below', stage: 'locked', summary: 'Historical records are tested against the physical remains of post-Elyrath containment works.' },
  { id: 'underground_war', title: 'The Underground War', stage: 'locked', summary: 'An external power begins investigating evidence of a concealed subterranean infrastructure.' },
  { id: 'siege_beneath_siege', title: 'The Siege Beneath the Siege', stage: 'locked', summary: 'A surface war tests underground stores, limited evacuation capacity and water-system resilience.' },
  { id: 'fate_of_deep_reach', title: 'The Fate of the Deep Reach', stage: 'locked', summary: 'Eldar decides the institution’s future, carrying consequences for trust, intelligence, wealth and security.' }
]);

export const KORVIN_VARGA_CHARACTER = Object.freeze({
  id: 'korvin_varga',
  name: 'Korvin Varga',
  title: 'The Frost-Ledger · Steward of the Deep Reach',
  role: 'subsurface_steward',
  polityId: 'garamov_domain',
  locationId: 'deep_reach',
  ageAtCampaignStart: 49,
  gender: 'male',
  personality: Object.freeze({
    honour: 52, ambition: 63, cynicism: 94, paranoia: 78, mercy: 24,
    greed: 46, pragmatism: 100, compactLoyalty: 95, patience: 98,
    analyticalIntelligence: 99, administrativeCompetence: 99
  }),
  publicStance: 'Administers the Deep Reach under Eldar Garamov’s express sovereign authority. He controls operations, not the Domain’s constitutional or military command.',
  hiddenThought: 'A kingdom can afford a liar. It cannot afford an unbalanced ledger. The sovereign is the only man whose authority I cannot price, and the only one I will not attempt to.',
  biography: 'Korvin Varga, known as the Frost-Ledger, was formerly a Chief Sub-Surface Cartographer in Ironvale. His work on abandoned mine surveys, water systems and First Empire infrastructure led him to the fragmented northern underworks. Over seventeen years he brought independent surveyors, miners, repair crews, waterway operators and specialist contractors into a compartmentalized service with recorded duties and accountable work terms. He did not excavate the whole system or recover a complete map. His authority is operational and subordinate to Eldar Garamov, who retains ultimate sovereign command.',
  formativeHistory: [
    'Former Ironvale Chief Sub-Surface Cartographer; exact appointment dates remain unspecified.',
    'Discovered contradictions between surviving mine surveys and the physical condition of selected abandoned workings.',
    'Spent seventeen years reclaiming, surveying and administering viable fragments of the old underworks.',
    'Built a documented subsurface service by bringing separate engineering, extraction, survey and waterway teams under accountable operating agreements rather than claiming to have created every tunnel.'
  ],
  initialRelation: Object.freeze({ trust: 82, standing: 96, deterrence: 96, respect: 99, loyalty: 95, affection: 22, resentment: 7, fear: 18 }),
  publicKnowledge: 'The Deep Reach exists beneath and beyond the northern mountain system; its complete topology and every access point are not public knowledge.',
  hiddenKnowledge: 'Korvin holds the most complete modern operational survey, but the Crownless Deep remains beyond his reliable knowledge.',
  knownTopics: ['deep_reach_authority', 'subterranean_cartography', 'mineral_accounts', 'black_flumes', 'underground_security', 'labor_audit', 'war_support'],
  dialogueRules: ['Quiet, exact and financially literate; never theatrical.', 'Distinguishes a verified route from an inherited map, rumor or paid assertion.', 'Respects Eldar’s final authority without becoming sentimental or omniscient.', 'Can argue against a proposal using evidence and costs, but cannot issue sovereign orders.'],
  boundaries: ['Never command the Black Banner or Garamov Domain troops.', 'Never become sovereign of an eighth empire or an independent polity.', 'Never claim a complete map of the Deep Reach.', 'Never reveal another character’s private knowledge without an in-world evidence path.', 'His authority remains accountable to Eldar Garamov.']
});

export function createInitialDeepReachState() {
  const knownNodeIds = DEEP_REACH_NODES.filter(node => node.initialStatus === 'discovered').map(node => node.id);
  const nodeStates = Object.fromEntries(DEEP_REACH_NODES.map(node => [node.id, {
    status: node.initialStatus,
    discoveredDay: node.initialStatus === 'discovered' ? 1 : null,
    confidencePct: node.initialStatus === 'discovered' ? 92 : node.initialStatus === 'rumoured' ? 28 : 0
  }]));
  const reserves = Object.fromEntries(DEEP_REACH_COMMODITIES.map(item => [item.id, item.reserveKg]));
  const inventory = Object.fromEntries(DEEP_REACH_COMMODITIES.map(item => [item.id, item.id === 'imported_skeld_pearls' ? 3 : 0]));
  return {
    version: 1,
    status: 'operational',
    sovereignId: 'eldar_garamov',
    operationalRulerId: 'korvin_varga',
    areaEquivalentKm2: DEEP_REACH_AREA_EQUIVALENT_KM2,
    mappedArterialKm: DEEP_REACH_MAPPED_ARTERIAL_KM,
    mapCompletenessPct: 34,
    layers: DEEP_REACH_LAYERS.map(layer => ({ ...layer, surveyPct: layer.order <= 2 ? 58 : layer.order === 3 ? 42 : layer.order === 4 ? 31 : 4 })),
    nodes: nodeStates,
    knownNodeIds,
    survey: { nextSectorIndex: 0, completedSectors: [], auditsCompleted: 0, lastSurveyDay: 0 },
    surfaceAccess: {
      domainEntrances: 0,
      externalApproachCount: 2,
      externalApproachCoordinatesKnown: false,
      widowNotchReopened: false,
      surfaceSettlementCountAdded: 0,
      surfaceProvinceCountAdded: 0
    },
    workforce: {
      estimatedAssignedWorkforce: 12_400,
      minersAndSorters: 6_200,
      engineersAndDeepwrights: 760,
      flumeAndTransportCrews: 1_450,
      internalSecurity: 820,
      administrationAndLedgerhouse: 340,
      contractorsAndOtherWorkCrews: 2_830,
      civilianPopulationAddedToDomainCensus: 0
    },
    economy: {
      liquidReserveSM: 168_000,
      assetReserveValuationSM: 1_300_000,
      maintenanceCostSMPerDay: 115,
      stockKg: inventory,
      geologicalReserveKg: reserves,
      importedPearlsKg: 3,
      repairMaterialsUnits: 12,
      emergencyRationsT: 18,
      totalSalesSM: 0,
      totalMaintenancePaidSM: 0,
      unpaidMaintenanceSM: 0
    },
    infrastructure: { structuralIntegrityPct: 91, waterControlPct: 83, airQualityPct: 86, routeIntegrityPct: 88 },
    operations: { extractionActive: true, freightActive: true, lastDailyDay: 0, lastReliefDay: -30, lastOrderDay: 0 },
    security: { alertLevel: 'controlled', confirmedExternalBreaches: 0, unresolvedInternalCases: 0 },
    intelligence: { reports: [], lastValidatedReportDay: null },
    auditTrail: [],
    campaignArcs: DEEP_REACH_CAMPAIGN_ARCS.map(arc => ({ ...arc })),
    lastEvents: []
  };
}

export function ensureDeepReachState(state) {
  if (!state || typeof state !== 'object') return createInitialDeepReachState();
  const initial = createInitialDeepReachState();
  for (const [key, value] of Object.entries(initial)) {
    if (state[key] === undefined || state[key] === null) {
      state[key] = value;
    }
  }
  if (!state.economy || typeof state.economy !== 'object') state.economy = initial.economy;
  if (!state.nodes || typeof state.nodes !== 'object') state.nodes = initial.nodes;
  if (!Array.isArray(state.knownNodeIds)) state.knownNodeIds = initial.knownNodeIds;
  // Migrate legacy labels without changing the saved map, stock quantities or route permissions.
  if (state.nodes?.quiet_knives_chambers && !state.nodes.survey_wardens_station) {
    state.nodes.survey_wardens_station = state.nodes.quiet_knives_chambers;
    delete state.nodes.quiet_knives_chambers;
  }
  if (Array.isArray(state.knownNodeIds)) {
    state.knownNodeIds = state.knownNodeIds.map(id => id === 'quiet_knives_chambers' ? 'survey_wardens_station' : id);
  }
  if (state.economy?.stockKg && state.economy.stockKg.laundered_skeld_pearls !== undefined) {
    if (state.economy.stockKg.imported_skeld_pearls === undefined) state.economy.stockKg.imported_skeld_pearls = state.economy.stockKg.laundered_skeld_pearls;
    delete state.economy.stockKg.laundered_skeld_pearls;
  }
  if (state.economy?.geologicalReserveKg && state.economy.geologicalReserveKg.laundered_skeld_pearls !== undefined) {
    if (state.economy.geologicalReserveKg.imported_skeld_pearls === undefined) state.economy.geologicalReserveKg.imported_skeld_pearls = state.economy.geologicalReserveKg.laundered_skeld_pearls;
    delete state.economy.geologicalReserveKg.laundered_skeld_pearls;
  }
  return state;
}

export function validateDeepReachState(state) {
  const errors = [];
  if (!state || typeof state !== 'object') return { valid: false, errors: ['Missing Deep Reach state.'] };
  if (state.areaEquivalentKm2 !== DEEP_REACH_AREA_EQUIVALENT_KM2) errors.push('Deep Reach network-equivalent area must remain 91,200 km².');
  if (!Array.isArray(state.layers) || state.layers.length !== 5) errors.push('Deep Reach must retain exactly five strata.');
  const areaSum = (state.layers || []).reduce((sum, layer) => sum + Number(layer.areaEquivalentKm2 || 0), 0);
  if (areaSum !== 91_200) errors.push('Five stratum equivalents must sum to 91,200 km².');
  if (Number(state.surfaceAccess?.domainEntrances) !== 0) errors.push('No surface entrance may be placed inside the surveyed Garamov Domain.');
  if (state.surfaceAccess?.widowNotchReopened !== false) errors.push('Widow’s Notch must remain sealed.');
  if (Number(state.surfaceAccess?.surfaceSettlementCountAdded) !== 0) errors.push('The Deep Reach must not add surface settlements.');
  if (Number(state.surfaceAccess?.surfaceProvinceCountAdded) !== 0) errors.push('The Deep Reach must not add surface provinces.');
  if (Number(state.workforce?.civilianPopulationAddedToDomainCensus) !== 0) errors.push('Subsurface workforce must not inflate the Domain census.');
  if (state.sovereignId !== 'eldar_garamov' || state.operationalRulerId !== 'korvin_varga') errors.push('Sovereign and operational command chain is invalid.');
  return { valid: errors.length === 0, errors, areaSum };
}

export function findDeepReachRoute(startId, destinationId, { knownNodeIds = [], includeRestricted = false } = {}) {
  const known = new Set(knownNodeIds);
  if (!known.has(startId) || !known.has(destinationId)) return null;
  const queue = [{ id: startId, distanceKm: 0, path: [startId] }];
  const visited = new Set([startId]);
  while (queue.length) {
    const current = queue.shift();
    if (current.id === destinationId) return { path: current.path, distanceKm: current.distanceKm };
    for (const edge of DEEP_REACH_ROUTES) {
      const nextId = edge.from === current.id ? edge.to : edge.to === current.id ? edge.from : null;
      if (!nextId) continue;
      if (edge.status === 'sealed' || (edge.status !== 'confirmed' && !includeRestricted)) continue;
      if (!known.has(nextId) || visited.has(nextId)) continue;
      visited.add(nextId);
      queue.push({ id: nextId, distanceKm: current.distanceKm + edge.distanceKm, path: [...current.path, nextId] });
    }
  }
  return null;
}

export function getDeepReachWarSupport(state, { daysWithoutSupply = 0 } = {}) {
  const s = ensureDeepReachState(state);
  const condition = s.status === 'operational'
    && s.infrastructure.structuralIntegrityPct >= 55
    && s.infrastructure.waterControlPct >= 50
    && s.economy.emergencyRationsT >= 2.5;
  const intelligence = s.intelligence.reports.filter(report => report.status === 'verified').length;
  return {
    available: Boolean(condition),
    emergencyRationTonnes: condition ? Math.min(2.5, s.economy.emergencyRationsT) : 0,
    infrastructureReadinessPct: Math.round((s.infrastructure.structuralIntegrityPct + s.infrastructure.waterControlPct + s.infrastructure.airQualityPct) / 3),
    verifiedIntelligenceReports: intelligence,
    daysWithoutSupply: Math.max(0, Number(daysWithoutSupply) || 0),
    limitations: ['No surface province or settlement changes.', 'No automatic victory, occupation, garrison or Black Banner strength increase.', 'Emergency support is limited by verified access, finite stocks and transport capacity.']
  };
}

export function tickDeepReachDaily(state, { day = 1, season = 'Late Autumn', isWinter = false } = {}) {
  const s = ensureDeepReachState(state);
  const numericDay = Math.max(1, Math.floor(Number(day) || 1));
  if (s.operations.lastDailyDay >= numericDay) return [];
  s.operations.lastDailyDay = numericDay;
  const events = [];
  const maintenance = Math.min(Number(s.economy.liquidReserveSM || 0), Number(s.economy.maintenanceCostSMPerDay || 115));
  s.economy.liquidReserveSM -= maintenance;
  s.economy.totalMaintenancePaidSM += maintenance;
  if (maintenance < s.economy.maintenanceCostSMPerDay) {
    s.economy.unpaidMaintenanceSM += s.economy.maintenanceCostSMPerDay - maintenance;
    s.infrastructure.structuralIntegrityPct = Math.max(0, s.infrastructure.structuralIntegrityPct - 0.08);
    events.push('The Deep Reach could not fully fund its scheduled maintenance; structural inspections have been reduced.');
  }
  const seasonalFactor = isWinter || /winter/i.test(season) ? 0.82 : 1;
  if (s.status === 'operational' && s.operations.extractionActive) {
    let grossRevenue = 0;
    for (const item of DEEP_REACH_COMMODITIES) {
      if (item.dailyOutputKg <= 0) continue;
      const remaining = Math.max(0, Number(s.economy.geologicalReserveKg[item.id] || 0));
      const mined = Math.min(remaining, item.dailyOutputKg * seasonalFactor);
      s.economy.geologicalReserveKg[item.id] = Math.max(0, remaining - mined);
      s.economy.stockKg[item.id] = Math.max(0, Number(s.economy.stockKg[item.id] || 0) + mined);
      const sold = Math.min(Number(s.economy.stockKg[item.id] || 0), mined * 0.55);
      s.economy.stockKg[item.id] = Math.max(0, s.economy.stockKg[item.id] - sold);
      grossRevenue += sold * item.priceSMPerKg;
    }
    const revenue = Math.round(grossRevenue);
    s.economy.liquidReserveSM += revenue;
    s.economy.totalSalesSM += revenue;
    if (revenue > 0 && numericDay % 7 === 0) events.push('The underground mineral ledger records ' + revenue.toLocaleString() + ' SM in gross internal sales this day; no public Domain revenue has been credited.');
  }
  if (isWinter && numericDay % 7 === 0) {
    s.infrastructure.waterControlPct = Math.max(0, s.infrastructure.waterControlPct - 0.12);
  }
  if (s.infrastructure.structuralIntegrityPct < 65 && numericDay % 3 === 0) {
    events.push('Structural warning: a surveyed Deep Reach sector requires inspection before additional extraction or movement.');
  }
  if (s.infrastructure.waterControlPct < 60 && numericDay % 3 === 0) {
    events.push('Waterworks warning: drainage capacity has fallen below the internal readiness threshold.');
  }
  s.lastEvents = events.slice(-8);
  return events;
}

export function applyDeepReachOrder(state, order, { playerCharacterId = null, day = 1, logistics = null } = {}) {
  const s = ensureDeepReachState(state);
  if (playerCharacterId !== 'eldar_garamov') {
    return { ok: false, message: 'Only Eldar Garamov may issue a sovereign Deep Reach order.' };
  }
  const numericDay = Math.max(1, Math.floor(Number(day) || 1));
  const spend = amount => {
    if (s.economy.liquidReserveSM < amount) return false;
    s.economy.liquidReserveSM -= amount;
    return true;
  };
  let message = '';
  switch (String(order || '')) {
    case 'audit_ledgers': {
      if (!spend(1_500)) return { ok: false, message: 'The internal liquid reserve cannot fund a full Ledgerhouse audit.' };
      s.survey.auditsCompleted++;
      message = 'Sovereign audit commissioned. Korvin must preserve the source records, disputed entries and outstanding objections; no guilt finding is automatic.';
      break;
    }
    case 'survey_next_sector': {
      const nextLayer = s.layers.find(layer =>
        !s.survey.completedSectors.includes(layer.id)
        || DEEP_REACH_NODES.some(node => node.layerId === layer.id && node.initialStatus !== 'sealed' && !s.knownNodeIds.includes(node.id))
      );
      if (!nextLayer) return { ok: false, message: 'All five principal strata and accessible nodes have been surveyed. The Crownless Deep remains incomplete and inaccessible where sealed.' };
      if (!spend(2_800)) return { ok: false, message: 'Insufficient internal reserve for a new sector survey.' };
      nextLayer.surveyPct = Math.min(100, nextLayer.surveyPct + 18);
      s.survey.lastSurveyDay = numericDay;
      s.mapCompletenessPct = Math.min(92, s.mapCompletenessPct + 7);
      const newlyKnown = DEEP_REACH_NODES.find(node => !s.knownNodeIds.includes(node.id) && node.layerId === nextLayer.id && node.initialStatus !== 'sealed');
      if (newlyKnown) {
        s.knownNodeIds.push(newlyKnown.id);
        s.nodes[newlyKnown.id] = { status: 'discovered', discoveredDay: numericDay, confidencePct: 65 };
      }
      const remainingInLayer = DEEP_REACH_NODES.some(node => node.layerId === nextLayer.id && node.initialStatus !== 'sealed' && !s.knownNodeIds.includes(node.id));
      if (!remainingInLayer && !s.survey.completedSectors.includes(nextLayer.id)) {
        s.survey.completedSectors.push(nextLayer.id);
      }
      message = 'Sector survey completed for ' + nextLayer.name + (newlyKnown ? ` (mapped ${newlyKnown.name})` : '') + '. The map remains partial; unverified branches and sealed lower works are not revealed.';
      break;
    }
    case 'repair_waterworks': {
      if (s.economy.repairMaterialsUnits < 1 || !spend(2_200)) return { ok: false, message: 'Waterworks repair requires one repair-material unit and 2,200 internal SM.' };
      s.economy.repairMaterialsUnits--;
      s.infrastructure.waterControlPct = Math.min(100, s.infrastructure.waterControlPct + 8);
      s.infrastructure.structuralIntegrityPct = Math.min(100, s.infrastructure.structuralIntegrityPct + 4);
      s.infrastructure.airQualityPct = Math.min(100, s.infrastructure.airQualityPct + 2);
      message = 'Waterworks crews completed a bounded repair. Drainage, structural confidence and air circulation improve; no sealed route has been reopened.';
      break;
    }
    case 'suspend_extraction': {
      if (!s.operations.extractionActive) return { ok: false, message: 'Extraction is already suspended.' };
      s.operations.extractionActive = false;
      message = 'Extraction suspended. Finite reserves are preserved while maintenance and security remain active.';
      break;
    }
    case 'resume_extraction': {
      if (s.operations.extractionActive) return { ok: false, message: 'Extraction is already active.' };
      if (s.infrastructure.structuralIntegrityPct < 65 || s.infrastructure.waterControlPct < 60 || s.infrastructure.airQualityPct < 60) {
        return { ok: false, message: 'Extraction cannot safely resume until structural, water and air conditions meet minimum thresholds.' };
      }
      s.operations.extractionActive = true;
      message = 'Extraction resumed under the current surveyed limits. Daily output remains finite and reserve-bound.';
      break;
    }
    case 'authorize_relief': {
      const party = logistics?.playerParty;
      const banner = logistics?.blackBanner;
      if (Number(s.infrastructure?.structuralIntegrityPct || 0) < 40 || Number(s.infrastructure?.waterControlPct || 0) < 35) {
        return { ok: false, message: 'Deep Reach support conduits are below safe structural or drainage thresholds; repair waterworks before dispatching relief.' };
      }
      const unsupplied = Boolean(party && (party.inSupply === false || Number(party.daysWithoutSupply || 0) > 0));
      if (!unsupplied) return { ok: false, message: 'Emergency Deep Reach provisions are reserved for a field party confirmed out of supply.' };
      if (numericDay - Number(s.operations.lastReliefDay || 0) < 30) return { ok: false, message: 'The emergency relief channel is on a thirty-day dispatch interval.' };
      if (!banner || Number(s.economy.emergencyRationsT || 0) < 2.5) return { ok: false, message: 'No verified Black Banner ration transfer is available.' };
      const carried = Number(banner.carriedGrainT || 0);
      if (carried >= 24) return { ok: false, message: 'The field party cannot carry additional grain above its 24-tonne load limit.' };
      const delivered = Math.min(2.5, 24 - carried, s.economy.emergencyRationsT);
      banner.carriedGrainT = Number((carried + delivered).toFixed(2));
      s.economy.emergencyRationsT = Number((s.economy.emergencyRationsT - delivered).toFixed(2));
      s.operations.lastReliefDay = numericDay;
      message = 'A limited ' + delivered.toFixed(1) + ' t emergency ration transfer has been authorized through a verified support channel. It does not alter public Domain granaries.';
      break;
    }
    case 'commission_intelligence': {
      if (!spend(3_500)) return { ok: false, message: 'Insufficient internal reserve to commission a protected intelligence review.' };
      const report = {
        id: 'deep_report_d' + numericDay + '_' + (s.intelligence.reports.length + 1),
        day: numericDay,
        subject: 'External procurement and freight irregularities',
        status: 'unverified',
        confidencePct: 35,
        note: 'A lead for corroboration, not a confirmed enemy plan or omniscient intelligence result.'
      };
      s.intelligence.reports.unshift(report);
      if (s.intelligence.reports.length > 20) s.intelligence.reports.length = 20;
      message = 'Korvin has commissioned an intelligence review. The initial report is unverified and requires independent corroboration.';
      break;
    }
    case 'verify_intelligence': {
      const targetReport = s.intelligence.reports.find(r => r && r.status === 'unverified');
      if (!targetReport) return { ok: false, message: 'No unverified Deep Reach intelligence leads await corroboration.' };
      if (!spend(1_200)) return { ok: false, message: 'Insufficient internal reserve (1,200 SM) to corroborate the pending lead.' };
      targetReport.status = 'corroborated';
      targetReport.confidencePct = Math.min(92, Math.max(72, Number(targetReport.confidencePct || 35) + 40));
      targetReport.verifiedDay = numericDay;
      targetReport.note = 'Cross-checked against Frostgate weighbills and carrier manifests; remains bounded to observable freight records.';
      message = `Korvin corroborated Deep Reach report "${targetReport.subject}" (confidence ${targetReport.confidencePct}%).`;
      break;
    }
    default:
      return { ok: false, message: 'Unknown Deep Reach order.' };
  }
  s.operations.lastOrderDay = numericDay;
  s.auditTrail.unshift({ day: numericDay, order: String(order), actorId: 'eldar_garamov', result: 'authorized' });
  if (s.auditTrail.length > 40) s.auditTrail.length = 40;
  return { ok: true, message, state: s };
}

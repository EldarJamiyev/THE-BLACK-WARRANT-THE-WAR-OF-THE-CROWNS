/**
 * Civic occupations and local services for The Black Warrant.
 *
 * This is an occupational/institutional directory, not a second population
 * simulation. Every role is attached to an existing POP stratum, settlement,
 * guild, office or medical institution. It deliberately creates no people,
 * headcounts, settlements, army billets or additional census population.
 */

export const CIVIC_OCCUPATION_CATALOG = Object.freeze([
  {
    id: 'market_weights_clerk',
    title: 'Market Weights Clerk',
    sector: 'administration',
    workforceGroups: ['laborers', 'merchants'],
    siteNames: ['Redmill Market'],
    existingCharacterIds: ['mara_venn'],
    status: 'established',
    scope: 'Keeps declared, received and independently weighed grain quantities separate; records discrepancies without inventing a culprit or mandate.'
  },
  {
    id: 'charter_bailiff',
    title: 'Charter-Bailiff',
    sector: 'administration',
    workforceGroups: ['scholars', 'soldiers'],
    siteNames: ['Redmill Market', 'Chartered Cities'],
    existingCharacterIds: ['aldric_bell'],
    status: 'established',
    scope: 'Protects market charters, bread-price procedures and commercial bills. This is a market office, not the Domain rural sheriff.'
  },
  {
    id: 'outer_hall_clerk',
    title: 'Outer-Hall Clerk',
    sector: 'administration',
    workforceGroups: ['scholars'],
    siteNames: ['Frostgate Outer Hall'],
    existingCharacterIds: ['maren_coldwell'],
    status: 'established',
    scope: 'Checks seals, cargo manifests and envoy writs at the lawful exterior threshold of the Closed Frontier.'
  },
  {
    id: 'pass_chancellor',
    title: 'Imperial Chancellor',
    sector: 'administration',
    workforceGroups: ['scholars'],
    siteNames: ['Falcrest'],
    existingCharacterIds: ['mira_solen'],
    status: 'established',
    scope: 'Preserves Mira Solen’s Avarran Pass Council and chancery responsibilities; it does not transfer her office to House Garamov.'
  },
  {
    id: 'village_reeve',
    title: 'Village Reeve',
    sector: 'agriculture',
    workforceGroups: ['farmers', 'freeholders'],
    siteNames: ['Eighteen Chartered Villages'],
    existingCharacterIds: [],
    status: 'integrated_office',
    scope: 'Coordinates seasonal field work, shared obligations, crop and livestock returns, village rolls and local petitions. Reeves remain locally nominated and confirmed by House officers for fixed terms.'
  },
  {
    id: 'estate_steward',
    title: 'Estate Steward',
    sector: 'agriculture',
    workforceGroups: ['freeholders', 'nobility', 'scholars'],
    siteNames: ['Garamov Domain Estates'],
    existingCharacterIds: [],
    status: 'integrated_office',
    scope: 'Maintains estate leases, rents, stores, labour obligations and yield accounts under the Domain’s protected landholding and customary-rights rules.'
  },
  {
    id: 'village_miller',
    title: 'Miller and Millwright',
    sector: 'agriculture',
    workforceGroups: ['farmers', 'laborers', 'artisans'],
    siteNames: ['Thornwell', 'Ravenbrook', 'Grimwater'],
    existingCharacterIds: [],
    status: 'integrated_occupation',
    scope: 'Operates shared and estate mills, schedules grinding, maintains waterworks and mill machinery, records tolls and protects measured grain from substitution.'
  },
  {
    id: 'rural_sheriff',
    title: 'Rural Sheriff',
    sector: 'administration',
    workforceGroups: ['soldiers', 'scholars'],
    siteNames: ['Garamov Domain District Circuits'],
    existingCharacterIds: [],
    status: 'integrated_office',
    scope: 'Executes lawful district-court orders, serves warrants, escorts tax assessors and coordinates local security. Appointment and jurisdiction must be recorded; a sheriff cannot override the Compact, customary rights or the High Court.'
  },
  {
    id: 'blacksmith_foundry_master',
    title: 'Blacksmith and Foundry Master',
    sector: 'craft',
    workforceGroups: ['artisans', 'miners'],
    siteNames: ['Ironvein', 'Redstone', 'Cinderforge'],
    existingCharacterIds: ['varek_ironlung'],
    status: 'established',
    scope: 'Represents local ironworking and repair shops. Varek Ironlung remains the Cinderforge foundry master in the Ashen Empire, not a newly appointed Garamov officer.'
  },
  {
    id: 'weaponsmith',
    title: 'Weaponsmith',
    sector: 'craft',
    workforceGroups: ['artisans', 'miners'],
    siteNames: ['Ironvein', 'Redstone', 'Cinderforge'],
    existingCharacterIds: [],
    relatedCharacterIds: ['varek_ironlung'],
    status: 'integrated_occupation',
    scope: 'Specialises in blades, spearheads, arrowheads, polearms and weapon repair; works through existing foundry and smithing networks rather than creating a separate army.'
  },
  {
    id: 'armourer_repairer',
    title: 'Armourer and Equipment Repairer',
    sector: 'craft',
    workforceGroups: ['artisans'],
    siteNames: ['Blackthorne Keep', 'Black Banner Armoury'],
    existingCharacterIds: [],
    status: 'established',
    scope: 'Uses the Black Banner’s existing 40 armourer and repair billets. These specialists are already included in the sworn 1,000 and must never be counted again.'
  },
  {
    id: 'carpenter_cartwright',
    title: 'Carpenter and Cartwright',
    sector: 'craft',
    workforceGroups: ['artisans', 'laborers'],
    siteNames: ['Hammer’s End', 'Pinefall', 'Greybridge'],
    existingCharacterIds: [],
    status: 'integrated_occupation',
    scope: 'Builds and repairs carts, doors, roofs, bridge timbers, wagons, tools and siege-work timber through existing road, timber and repair crews.'
  },
  {
    id: 'mason_master_builder',
    title: 'Mason and Master Builder',
    sector: 'craft',
    workforceGroups: ['artisans', 'laborers'],
    siteNames: ['Slateford', 'Greybridge', 'Blackthorne Keep'],
    existingCharacterIds: [],
    status: 'integrated_occupation',
    scope: 'Maintains stone buildings, bridges, gateworks, retaining walls and fortifications; major works remain subject to existing engineering, material and treasury constraints.'
  },
  {
    id: 'weaver',
    title: 'Weaver',
    sector: 'textiles',
    workforceGroups: ['artisans', 'farmers'],
    siteNames: ['Sablewick', 'High Shepherds'],
    existingCharacterIds: [],
    status: 'integrated_occupation',
    scope: 'Turns locally produced wool and traded flax into serviceable cloth, household textiles, sailcloth and military garments.'
  },
  {
    id: 'fuller_dyer',
    title: 'Fuller and Dyer',
    sector: 'textiles',
    workforceGroups: ['artisans', 'laborers'],
    siteNames: ['Sablewick', 'Garamov Domain Market Towns'],
    existingCharacterIds: [],
    status: 'integrated_occupation',
    scope: 'Fulls, cleans, thickens, finishes and dyes woven cloth; uses water, fuel, dyestuffs and lawful workshop access and does not imply an already-built separate factory.'
  },
  {
    id: 'barber_surgeon',
    title: 'Barber-Surgeon',
    sector: 'medicine',
    workforceGroups: ['clergy', 'laborers'],
    siteNames: ['Blackthorne Ward', 'Frostgate', 'Garamov Domain Villages', 'Field Medical Posts'],
    existingCharacterIds: [],
    status: 'integrated_occupation',
    scope: 'Provides practical civilian and campaign-side care such as wound cleaning, dressing, splinting, basic fracture support and tooth extraction within the limits of period practice and available supplies.'
  },
  {
    id: 'independent_apothecary',
    title: 'Independent Apothecary',
    sector: 'medicine',
    workforceGroups: ['clergy', 'merchants', 'farmers'],
    siteNames: ['Blackthorne Ward', 'Mossvein', 'Frostgate', 'Garamov Domain Market Towns'],
    existingCharacterIds: [],
    status: 'integrated_occupation',
    scope: 'Prepares and sells documented herbal preparations, salves, dressings and medicines. Apothecaries remain independent practitioners and suppliers, not a monopoly controlled by a royal physician.'
  },
  {
    id: 'royal_physician',
    title: 'Royal Physician',
    sector: 'medicine',
    workforceGroups: ['scholars', 'clergy'],
    siteNames: ['Valedorn Royal Court'],
    existingCharacterIds: ['corvin_hale'],
    status: 'established',
    scope: 'Master Corvin Hale remains King Aldric III’s Last Physician. His royal appointment and evidence limits are preserved; it gives him no automatic command over independent Domain apothecaries or barber-surgeons.'
  },
  {
    id: 'parish_priest',
    title: 'Parish Priest and Cleric',
    sector: 'faith',
    workforceGroups: ['clergy', 'scholars'],
    siteNames: ['Ordel River Parishes', 'Lumenhold Ecclesiastical Seats'],
    existingCharacterIds: [],
    status: 'established_institution',
    scope: 'Serves the existing religious hierarchies, parish records, charity and local pastoral obligations without creating a new universal church jurisdiction over the Garamov Domain.'
  },
  {
    id: 'long_distance_merchant',
    title: 'Long-Distance Merchant and Merchant Factor',
    sector: 'commerce',
    workforceGroups: ['merchants', 'laborers'],
    siteNames: ['Troutmarket', 'Five-Mouths', 'Frostgate Exchange Yard', 'Redmill Market'],
    existingCharacterIds: ['mina_pell', 'verena_bargewell'],
    relatedCharacterIds: ['rellan_quist'],
    status: 'integrated_trade_network',
    scope: 'Coordinates cargo, credit, carriers, warehouses, manifests, insurance, river and overland passage, tariffs and delivery risk. Mina Pell and Verena Bargewell remain established merchant-network authorities; Rellan Quist remains an independent freight broker, not a tollmaster or faction agent.'
  },
  {
    id: 'castellan',
    title: 'Castellan',
    sector: 'military_security',
    workforceGroups: ['soldiers', 'laborers'],
    siteNames: ['Wolfhaven'],
    existingCharacterIds: ['boren_kael'],
    status: 'established',
    scope: 'Boren Kael remains Castellan and logistics officer at Wolfhaven, responsible for the established sledge-ramp and its supply risks.'
  },
  {
    id: 'free_company_commander',
    title: 'Mercenary Captain and Free-Company Commander',
    sector: 'military_security',
    workforceGroups: [],
    siteNames: ['Thornwall Keep'],
    existingCharacterIds: ['berric_kest'],
    status: 'established',
    scope: 'Berric Kest retains final command and contract/deployment authority over Grey Pennon Company.'
  },
  {
    id: 'free_company_muster_steward',
    title: 'Mercenary Muster Steward',
    sector: 'military_security',
    workforceGroups: [],
    siteNames: ['Thornwall Keep'],
    existingCharacterIds: ['deren_kaust'],
    status: 'established',
    scope: 'Deren Kaust verifies musters, equipment, provisions, wages and contract terms; he does not accept a contract or deploy Grey Pennon in Berric Kest’s place.'
  }
]);

const ROLE_IDS = new Set(CIVIC_OCCUPATION_CATALOG.map(role => role.id));

function normalizeSiteName(value) {
  return String(value || '').trim().toLocaleLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
}

export function getCivicOccupation(occupationId) {
  return CIVIC_OCCUPATION_CATALOG.find(role => role.id === occupationId) || null;
}

export function getCivicOccupationsAtSite(siteName) {
  const needle = normalizeSiteName(siteName);
  if (!needle) return [];
  return CIVIC_OCCUPATION_CATALOG.filter(role =>
    (role.siteNames || []).some(site => normalizeSiteName(site) === needle)
  );
}

export function createInitialCivicOccupationState() {
  const roleAssignments = {};
  for (const role of CIVIC_OCCUPATION_CATALOG) {
    roleAssignments[role.id] = {
      status: role.status,
      headcount: null,
      existingCharacterIds: [...(role.existingCharacterIds || [])]
    };
  }

  return {
    schemaVersion: 1,
    populationAccounting: {
      source: 'economy.pops',
      totalResidents: 31600,
      existingStrataCount: 10,
      additionalResidents: 0,
      additionalWorkers: 0,
      headcountsEnumerated: false
    },
    roleAssignments,
    localAdministration: {
      reeves: {
        appointment: 'Locally nominated and confirmed by House officers',
        term: 'Fixed term',
        jurisdictions: ['Eighteen chartered villages'],
        appealPath: ['District Circuit Court', 'Hall of Petitions', 'High Court']
      },
      estateStewards: {
        remit: ['Leases', 'Rents', 'Crop and livestock returns', 'Stores', 'Estate accounts'],
        rightsBoundary: 'Existing landholding, lease, inheritance and customary pasture rights remain protected.'
      },
      ruralSheriffs: {
        remit: ['Serve lawful court orders', 'Execute warrants', 'Coordinate local security', 'Escort authorised assessors'],
        authorityBoundary: 'No power to override the Garamov Compact, customary rights, the High Court or the Closed-Frontier permit system.',
        appointmentRegister: []
      }
    },
    serviceNetworks: {
      milling: {
        occupationIds: ['village_miller'],
        sites: ['Thornwell', 'Ravenbrook', 'Grimwater'],
        links: ['Shared mills', 'Grain tithe and delivery records', 'Water management']
      },
      crafts: {
        occupationIds: ['blacksmith_foundry_master', 'weaponsmith', 'armourer_repairer', 'carpenter_cartwright', 'mason_master_builder'],
        links: ['Ironvein and Redstone workshops', 'Existing armoury and repair billets', 'Road, bridge and fortification crews']
      },
      textiles: {
        occupationIds: ['weaver', 'fuller_dyer'],
        sites: ['Sablewick', 'High Shepherds'],
        links: ['Wool supply', 'Weaving', 'Fulling and dyeing', 'Market and merchant distribution']
      },
      medicine: {
        occupationIds: ['barber_surgeon', 'independent_apothecary', 'royal_physician'],
        independentApothecaries: true,
        separateMilitaryMedicalBillets: true,
        links: ['Blackthorn Infirmary', 'Existing Black Banner medical cadre', 'Herb and root gathering', 'Independent medicine sellers']
      },
      longDistanceTrade: {
        occupationIds: ['long_distance_merchant'],
        existingCharacterIds: ['mina_pell', 'verena_bargewell'],
        relatedBrokerIds: ['rellan_quist'],
        links: ['Troutmarket River Exchange', 'Five-Mouths Delta Syndicate', 'Frostgate Exchange Yard', 'Declared cargo and tariff ledgers']
      }
    },
    records: {
      lastRegisterDay: 0,
      activity: []
    }
  };
}

/**
 * Attach or repair the occupational register on an economy object.
 * Legacy saves receive the new directory without changing their census or POPs.
 */
export function ensureCivicOccupationState(economy) {
  if (!economy || typeof economy !== 'object') return null;
  const defaults = createInitialCivicOccupationState();
  const current = economy.civicOccupations && typeof economy.civicOccupations === 'object'
    ? economy.civicOccupations
    : {};
  const currentAssignments = current.roleAssignments && typeof current.roleAssignments === 'object'
    ? current.roleAssignments
    : {};

  const roleAssignments = {};
  for (const role of CIVIC_OCCUPATION_CATALOG) {
    const saved = currentAssignments[role.id] || {};
    roleAssignments[role.id] = {
      ...defaults.roleAssignments[role.id],
      ...saved,
      // Occupation records are not a second headcount or POP stratum.
      headcount: null,
      existingCharacterIds: [...(role.existingCharacterIds || [])]
    };
  }

  economy.civicOccupations = {
    ...defaults,
    ...current,
    schemaVersion: 1,
    populationAccounting: {
      ...defaults.populationAccounting,
      ...(current.populationAccounting || {}),
      additionalResidents: 0,
      additionalWorkers: 0,
      headcountsEnumerated: false
    },
    roleAssignments,
    localAdministration: {
      ...defaults.localAdministration,
      ...(current.localAdministration || {}),
      reeves: { ...defaults.localAdministration.reeves, ...(current.localAdministration?.reeves || {}) },
      estateStewards: { ...defaults.localAdministration.estateStewards, ...(current.localAdministration?.estateStewards || {}) },
      ruralSheriffs: { ...defaults.localAdministration.ruralSheriffs, ...(current.localAdministration?.ruralSheriffs || {}) }
    },
    serviceNetworks: {
      ...defaults.serviceNetworks,
      ...(current.serviceNetworks || {}),
      milling: { ...defaults.serviceNetworks.milling, ...(current.serviceNetworks?.milling || {}) },
      crafts: { ...defaults.serviceNetworks.crafts, ...(current.serviceNetworks?.crafts || {}) },
      textiles: { ...defaults.serviceNetworks.textiles, ...(current.serviceNetworks?.textiles || {}) },
      medicine: { ...defaults.serviceNetworks.medicine, ...(current.serviceNetworks?.medicine || {}) },
      longDistanceTrade: { ...defaults.serviceNetworks.longDistanceTrade, ...(current.serviceNetworks?.longDistanceTrade || {}) }
    },
    records: {
      ...defaults.records,
      ...(current.records || {}),
      activity: Array.isArray(current.records?.activity) ? current.records.activity : []
    }
  };
  return economy.civicOccupations;
}

export function validateCivicOccupationState(state) {
  const errors = [];
  if (!state || typeof state !== 'object') {
    return { valid: false, ok: false, errors: ['Civic occupation state is missing.'] };
  }
  if (state.schemaVersion !== 1) errors.push('Unsupported civic occupation schema version.');
  if (state.populationAccounting?.additionalResidents !== 0) errors.push('Civic occupations must not add residents to the Domain census.');
  if (state.populationAccounting?.additionalWorkers !== 0) errors.push('Civic occupations must not add workers outside the existing POP strata.');
  if (state.populationAccounting?.headcountsEnumerated !== false) errors.push('Civic occupation records must not invent occupational headcounts.');
  for (const id of ROLE_IDS) {
    if (!state.roleAssignments?.[id]) errors.push(`Missing occupational register entry: ${id}.`);
    else if (state.roleAssignments[id].headcount !== null) errors.push(`Occupational headcount must remain unenumerated: ${id}.`);
  }
  return { valid: errors.length === 0, ok: errors.length === 0, errors };
}

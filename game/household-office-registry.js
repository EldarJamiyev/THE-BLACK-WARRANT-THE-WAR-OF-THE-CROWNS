/**
 * Canonical household and citadel duty map for House Garamov.
 *
 * This module consolidates occupations into the existing named household and
 * Domain institutions. It does not create character profiles, extra soldiers,
 * a new court faction, or new resource pools.
 *
 * Story Card identities remain authoritative for named officers whose dossiers
 * are not part of the compact runtime character roster.
 */

export const HOUSEHOLD_OFFICE_ASSIGNMENTS = Object.freeze([
  {
    id: 'sovereign',
    department: 'Sovereignty & Regency',
    office: 'Grand Duke · Sovereign of the Garamov Domain',
    holderId: 'eldar_garamov',
    holderName: 'Eldar Garamov',
    scope: 'Final sovereign authority under the Garamov Compact; final authority over House appointments, Domain policy and the Black Banner.',
    additionalDuties: ['Final authorization of extraordinary expenditure, charters and external treaties.'],
    boundaries: ['Does not rule the whole Garam Empire.', 'The Black Banner remains separately sworn to Eldar; it is not the Domain household guard.']
  },
  {
    id: 'civil_regent',
    department: 'Sovereignty & Regency',
    office: 'Grand Duchess · Standing Civil Regent',
    holderId: 'aliya_jamiyeva',
    holderName: 'Aliya Jamiyeva',
    scope: 'Civil administration under the Standing Regency Writ, including household and civic continuity, winter-granary stewardship, fiscal choices and rationing.',
    additionalDuties: ['Directs her own private household and its attendants.', 'Receives household petitions and oversees court hospitality with the Seneschal.'],
    boundaries: ['The Writ activates under its existing 14-day absence or severe-incapacity rules.', 'Civil regency does not transfer command of the Black Banner, the Domain garrison or field forces.']
  },
  {
    id: 'dynastic_register',
    department: 'Sovereignty & Regency',
    office: 'Heir Apparent · Keeper of the Dynastic Register',
    holderId: 'serella_garamov',
    holderName: 'Serella Garamov',
    scope: 'Established House heir, dynastic records, authenticated lineage documents, succession law and House counsel.',
    additionalDuties: ['Reviews the documentary basis of proposed dynastic agreements and family wards.'],
    boundaries: ['Serella remains the established heir; do not invent a son or change succession order.', 'Her position does not make her a military commander or an automatic marriage asset.']
  },
  {
    id: 'seneschal',
    department: 'Household & Domestic Administration',
    office: 'Seneschal · Master of the Household',
    holderId: null,
    holderCardTitle: 'Lord Mathias Wrenford — The Steady Hand',
    holderName: 'Lord Mathias Wrenford',
    scope: 'Household administration, servants, domestic schedules, kitchens, household stores, procurement coordination, routine maintenance schedules and administrative reporting.',
    additionalDuties: ['Coordinates cellar and pantry staff, salt-meat and root-store inventories, table provisioning and routine issue records.', 'Performs the functional chamberlain work: audience schedules, household precedence, guest accommodation and retainer assignments.', 'Coordinates ladies-in-waiting and chamber attendants as an existing unnamed household staff group, respecting Aliya and Serella’s personal authority.'],
    boundaries: ['Does not replace Ysabet’s treasury authority, Harlan’s field quartermaster role or Garran’s fortress-security command.', 'No separate named pantler, cellarer or chamberlain is created.']
  },
  {
    id: 'castellan',
    department: 'Citadel Security & Works',
    office: 'Castellan · Chief Steward of the Keep',
    holderId: 'garran_holt',
    holderName: 'Master Garran Holt',
    scope: 'Blackthorne Keep gates, keys, watch rotations, restricted rooms, garrison routines, visitor security, siege readiness and physical maintenance coordination.',
    additionalDuties: ['Coordinates existing unnamed masons, carpenters, roofers and repair crews for frost damage, walls, stairs, bridges, roofs and defensive timberwork.', 'Controls physical access to the armory, cellar entrances, cisterns and secured stores in coordination with their custodians.'],
    boundaries: ['His “Chief Steward” title is restricted to fortress operations and works; Mathias remains House Seneschal.', 'Does not command the Black Banner’s field army or replace Ser Malcolm’s House-force remit.']
  },
  {
    id: 'house_marshal',
    department: 'Household Military & Protection',
    office: 'House Marshal',
    holderId: null,
    holderCardTitle: 'Ser Malcolm Greymark — The House Marshal',
    holderName: 'Ser Malcolm Greymark',
    scope: 'Household soldiers, estate garrisons and House retainers when separately mustered under House authority.',
    additionalDuties: ['Coordinates House-force readiness with Garran’s keep security and with the Black Banner only when Eldar authorizes a unified operation.'],
    boundaries: ['Does not command the Black Banner, Garam Imperial Army or all 700 Domain permanent security personnel by virtue of this office.']
  },
  {
    id: 'chancellor',
    department: 'Law, Seals & Diplomacy',
    office: 'Chancellor · Keeper of the Seal',
    holderId: null,
    holderCardTitle: 'Lord Alistair Penrose — Keeper of the Seal',
    holderName: 'Lord Alistair Penrose',
    scope: 'Official correspondence, charters, decrees, treaties, contracts, legal records, seals and formal delegations.',
    additionalDuties: ['Maintains the legal instruments governing the Regency Writ, succession and House judgments with Serella.'],
    boundaries: ['A draft, courier report or unsealed copy is not binding merely because it has been prepared.', 'Does not assume a clerical office or independent power to alter the Compact.']
  },
  {
    id: 'treasurer',
    department: 'Treasury & Provisioning',
    office: 'Lord Treasurer',
    holderId: 'ysabet_marlowe',
    holderName: 'Mistress Ysabet Marlowe',
    scope: 'House and Domain accounts, receipts, payroll, minting, debts, supplier contracts, budget oversight and financial audit.',
    additionalDuties: ['Audits household cellar and pantry valuations, spoilage write-offs and procurement costs with Mathias.', 'Reviews stable, repair and household service expenditure without assuming technical command of those departments.'],
    boundaries: ['Money recorded in the ledger is not the same as food, fuel, tack or materials physically available.']
  },
  {
    id: 'quartermaster',
    department: 'Treasury & Provisioning',
    office: 'Lord Quartermaster',
    holderId: 'harlan_wycliffe',
    holderName: 'Harlan Wycliffe',
    scope: 'Black Banner campaign supply, ammunition, wagons, pack animals, military stores, field rations and transport plans.',
    additionalDuties: ['Advises on pack-train capacity, fodder availability and campaign remount requirements with Tristan Valehart.'],
    boundaries: ['Military field stores remain distinct from Mathias’s domestic pantry and cellar accounts.', 'Does not take command of household stable staff or the House Marshal’s retainers.']
  },
  {
    id: 'lands_warden',
    department: 'Treasury & Provisioning',
    office: 'Warden of the Lands',
    holderId: null,
    holderCardTitle: 'Lord Hugh Fenmere — Warden of the Lands',
    holderName: 'Lord Hugh Fenmere',
    scope: 'Rural estates, tenant farms, village harvests, rents, agricultural conditions, land disputes and local granary reporting.',
    additionalDuties: ['Coordinates harvest forecasts and rural replenishment with Mathias and audited valuations with Ysabet.'],
    boundaries: ['Does not personally control the Keep’s sealed master stores or authorize expenditure outside delegated limits.']
  },
  {
    id: 'stablemaster',
    department: 'Stables, Craft & Health',
    office: 'Keeper of the Stables',
    holderId: null,
    holderCardTitle: 'Ser Tristan Valehart — Keeper of the Stables',
    holderName: 'Ser Tristan Valehart',
    scope: 'Private household stables, family and messenger mounts, breeding stock, grooms, saddlery, animal care and mounted travel preparation.',
    additionalDuties: ['The existing stable staff include unnamed farriers, grooms and tack repairers; Tristan schedules their work and certifies mounts as fit for household travel.', 'Coordinates with Harlan when household animals are considered for campaign transport.'],
    boundaries: ['Private household and breeding records remain separate from the Black Banner campaign horse pool.', 'No new named farrier or Master of Horse is introduced.']
  },
  {
    id: 'armorer',
    department: 'Stables, Craft & Health',
    office: 'Master Smith & Armorer',
    holderId: 'hadrik_stonehand',
    holderName: 'Master Hadrik Stonehand',
    scope: 'House forge, weapons, armor, Nightfall, Black Warrant armor and selected equipment maintenance.',
    additionalDuties: ['Coordinates existing unnamed forge assistants and repair hands; supplies and fits ironwork needed by the Keep’s maintenance crews.'],
    boundaries: ['Hadrik is a craft master, not the Castellan, stablemaster or commander of the Banner’s armourer roster.']
  },
  {
    id: 'chief_physician',
    department: 'Stables, Craft & Health',
    office: 'Chief Physician · Keeper of Life',
    holderId: 'mistress_elowen',
    holderName: 'Mistress Elowen',
    scope: 'Clinical leadership for Blackthorn Infirmary, triage, medicine stores, care standards and medical coordination for the Domain’s residents and service personnel.',
    additionalDuties: ['Coordinates medical supplies and referrals with the household physician.'],
    boundaries: ['Does not command military units; medical authority is professional and clinical.']
  },
  {
    id: 'household_physician',
    department: 'Stables, Craft & Health',
    office: 'Resident Household Physician',
    holderId: null,
    holderCardTitle: 'Mistress Isolde Fenwick — The Quiet Healer',
    holderName: 'Mistress Isolde Fenwick',
    scope: 'Private medical care for Eldar, Serella, household members and castle servants, including preventive care, recuperation and continuity of treatment.',
    additionalDuties: ['Consults Mistress Elowen when a case requires infirmary capacity or specialist support.'],
    boundaries: ['This narrows the existing overlap: Elowen leads the infirmary and Domain clinical service; Isolde leads private household care.']
  },
  {
    id: 'personal_guard',
    department: 'Household Military & Protection',
    office: 'Commander of the Personal Guard',
    holderId: null,
    holderCardTitle: 'Ser Roland Ashcombe — The Shield at the Door',
    holderName: 'Ser Roland Ashcombe',
    scope: 'Personal protection details for Eldar, Serella and the immediate household, including escorts and audience security.',
    additionalDuties: ['Coordinates protective posts and visitor movement with Garran.'],
    boundaries: ['Personal guard assignments are not the Keep garrison or Black Banner field command.']
  },
  {
    id: 'forest_estates',
    department: 'Estates & Seasonal Services',
    office: 'Houndsgate Lodge · Licensed Hunting & Forest Service',
    holderId: null,
    holderName: 'Existing Houndsgate Lodge staff',
    scope: 'Existing foresters and licensed huntsmen support lawful hunting, woodland records, forest patrols and seasonal game supply under the estate’s charter.',
    additionalDuties: ['Falconry may be used only as an optional household pastime if separately supported by established content; it is not a required permanent office.'],
    boundaries: ['No named huntsman or falconer is added.', 'Hunting rights do not override forest, tenant, safety or conservation obligations.']
  }
]);

export const HOUSEHOLD_STAFFING_POLICY = Object.freeze({
  namedCharacterCreation: 'prohibited_for_ordinary_household_occupations',
  unnamedServiceGroups: Object.freeze([
    'cellarers_and_pantry_workers',
    'kitchen_staff',
    'chamber_attendants_and_ladies_in_waiting',
    'masons_carpenters_roofers_and_general_repair_crews',
    'farriers_grooms_and_tack_repairers',
    'forge_assistants_and_repair_hands',
    'licensed_foresters_and_huntsmen'
  ]),
  consolidatedDuties: Object.freeze({
    chamberlain: 'seneschal',
    cellarer: 'seneschal_under_custodian_ledgers',
    pantler: 'seneschal_under_household_provisioning',
    farrier: 'stablemaster_existing_staff',
    master_mason_and_carpenter: 'castellan_existing_repair_crews',
    falconer: 'optional_not_a_standing_office',
    chaplain: 'no_permanent_office_under_current_compact_conscience_toleration'
  }),
  wardPolicy: 'Evelia Rosethorne remains an existing non-romantic noble ward; wardship is not silently converted into hostage custody.',
  consortPolicy: 'Aliya Jamiyeva retains independent identity, civil authority and personal household; Serella Garamov remains the established heir.'
});

export function createInitialHouseholdAdministrationState() {
  return {
    version: 1,
    appointments: Object.fromEntries(
      HOUSEHOLD_OFFICE_ASSIGNMENTS.map(office => [office.id,
        office.holderId
          ? { source: 'runtime_character', key: office.holderId }
          : (office.holderCardTitle ? { source: 'story_card', key: office.holderCardTitle } : null)
      ])
    ),
    lastReviewedDay: null,
    reviewHistory: []
  };
}

export function ensureHouseholdAdministrationState(dynastyState) {
  if (!dynastyState || typeof dynastyState !== 'object') return null;
  let state = dynastyState.householdAdministration;
  if (!state || typeof state !== 'object' || state.version !== 1) {
    state = dynastyState.householdAdministration = createInitialHouseholdAdministrationState();
  }
  if (!state.appointments || typeof state.appointments !== 'object') state.appointments = {};
  for (const office of HOUSEHOLD_OFFICE_ASSIGNMENTS) {
    if (!Object.hasOwn(state.appointments, office.id)) {
      state.appointments[office.id] = office.holderId
        ? { source: 'runtime_character', key: office.holderId }
        : (office.holderCardTitle ? { source: 'story_card', key: office.holderCardTitle } : null);
    }
  }
  if (!Number.isFinite(Number(state.lastReviewedDay))) state.lastReviewedDay = null;
  if (!Array.isArray(state.reviewHistory)) state.reviewHistory = [];
  if (state.reviewHistory.length > 30) state.reviewHistory.length = 30;
  return state;
}

export function getHouseholdOfficeById(officeId) {
  return HOUSEHOLD_OFFICE_ASSIGNMENTS.find(office => office.id === officeId) || null;
}

export function getHouseholdOfficeAssignments(dynastyState = null) {
  const state = dynastyState ? ensureHouseholdAdministrationState(dynastyState) : null;
  return HOUSEHOLD_OFFICE_ASSIGNMENTS.map(office => {
    const appointment = state ? state.appointments[office.id] : null;
    return {
      ...office,
      assignedHolderId: appointment?.source === 'runtime_character'
        ? appointment.key
        : office.holderId,
      assignedHolderCardTitle: appointment?.source === 'story_card'
        ? appointment.key
        : office.holderCardTitle || null
    };
  });
}

/**
 * Canonical household and citadel duty map for House Garamov.
 * Responsibilities are consolidated into existing offices and institutions.
 * Ordinary staff remain unnamed service groups; no NPCs, soldiers, buildings
 * or resource pools are created here.
 */

export const HOUSEHOLD_OFFICE_ASSIGNMENTS = Object.freeze([
  { id:'sovereign', department:'Sovereignty & House', office:'Grand Duke · Sovereign of the Garamov Domain', holderId:'eldar_garamov', holderName:'Eldar Garamov', scope:'Final sovereign authority under the Garamov Compact and direct command of the Black Banner.', additionalDuties:['Approves extraordinary House appointments, external treaties and major obligations within the Compact.'], boundaries:['Does not rule the whole Garam Empire.','The Black Banner remains its own sworn military institution, not domestic staff or the Keep watch.'] },
  { id:'civil_regent', department:'Sovereignty & House', office:'Grand Duchess · Standing Civil Regent', holderId:'aliya_jamiyeva', holderName:'Aliya Jamiyeva', scope:'Civil continuity under the Standing Regency Writ, household petitions, winter-granary policy and public welfare within her lawful remit.', additionalDuties:['Directs her own personal attendants and private household.','Shares responsibility for court hospitality, family observances and household culture without surrendering her independent judgement.'], boundaries:['The Writ retains its existing legal trigger and limits.','Civil regency does not transfer command of the Black Banner, Domain security or field forces.'] },
  { id:'dynastic_register', department:'Sovereignty & House', office:'Keeper of the Dynastic Register · House Adviser', holderId:'serella_garamov', holderName:'Serella Garamov', scope:'The established House heir; authenticated lineage, succession records, family instruments and constitutional memory.', additionalDuties:['Reviews provenance and legal status of dynastic records, family correspondence and proposed succession instruments.'], boundaries:['Serella remains the established heir at Campaign Day 1.','Do not invent a child, change the succession order or turn her into a marriage asset.'] },
  { id:'chief_steward', department:'Household & Citadel Administration', office:'Castellan · Chief Steward of Blackthorne Keep', holderId:'garran_holt', holderName:'Master Garran Holt', scope:'The Keep’s physical administration, keys, gates, watch routines, restricted rooms, domestic service coordination, guest accommodation and maintenance scheduling.', additionalDuties:['Carries the functional chamberlain duties within his existing Chief Steward office: household schedules, audience arrangements, precedence, guest rooms and service rosters.','Coordinates unnamed housekeepers, valets, chamber attendants, kitchen workers, cellarers, pantry staff, laundry workers, hall servants, grooms and farriers.','Coordinates existing unnamed masons, carpenters, roofers, glaziers and general repair crews for the Keep and its immediate works.','Arranges household stables and animal-care schedules; Harlan Wycliffe remains responsible for military transport and campaign supply.'], boundaries:['This expands related duties within Garran’s existing title; it does not create a separate Seneschal, Lord Chamberlain or Master of Horse.','Aliya and Serella retain personal authority over their own attendants.','Ysabet Marlowe audits expenditure; Garran does not acquire the treasury.','Garran does not command the Black Banner’s field army.'] },
  { id:'treasurer', department:'Treasury & Provisioning', office:'Lord Treasurer', holderId:'ysabet_marlowe', holderName:'Mistress Ysabet Marlowe', scope:'Domain and House receipts, accounts, payroll, minting, debts, supplier agreements and financial audit.', additionalDuties:['Audits household provisioning costs, wages, spoilage and repair contracts with Garran and the relevant custodians.'], boundaries:['Financial authorization remains distinct from physical custody, completed delivery and technical control of a service.'] },
  { id:'quartermaster', department:'Military Logistics', office:'Lord Quartermaster · Great Survey Keeper', holderId:'harlan_wycliffe', holderName:'Harlan Wycliffe', scope:'Black Banner campaign provisions, survey custody, wagons, pack animals, field rations, transport plans and military stores.', additionalDuties:['Coordinates campaign remounts and military fodder requirements with the household stable staff when a campaign requires them.'], boundaries:['Field stores remain separate from the domestic pantry, cellar and family provisions.','Does not take command of the Keep’s grooms or domestic staff.'] },
  { id:'intelligence', department:'Information & Security', office:'Master of Intelligence & Informant Network', holderId:'odran_voss', holderName:'Master Odran Voss', scope:'Cipher rings, informant handling, border reports, courier verification and corroborated threat intelligence.', additionalDuties:['Advises Garran on information relevant to guest screening, access risk and protection planning.'], boundaries:['Intelligence does not itself confer command over guards, household staff or the Black Banner.','Rumour and suspicion are not proof.'] },
  { id:'household_champion', department:'Information & Security', office:'Household Champion · The Black Thorn', holderId:'togrul_garamov', holderName:'Toğrul Garamov', scope:'Eldar’s personal household champion and immediate physical protector when present.', additionalDuties:['May accompany Eldar during household movement, private audiences or travel when assigned by Eldar.'], boundaries:['Toğrul has no independent guard command or general security authority.','He remains outside the 1,000 sworn Black Banner and the 700 permanent Domain security personnel.'] },
  { id:'armorer', department:'Craft & Health', office:'Master Armorer · Master Smith', holderId:'hadrik_stonehand', holderName:'Master Hadrik Stonehand', scope:'Weapons, armour, Nightfall, the Black Warrant armour, forge standards and specialist metalwork.', additionalDuties:['Coordinates existing unnamed forge assistants and repair hands; supplies appropriate ironwork for Garran’s repair crews.'], boundaries:['Hadrik’s craft authority does not make him Castellan, stablemaster or commander of the Black Banner.'] },
  { id:'chief_physician', department:'Craft & Health', office:'Chief Physician · Keeper of Life', holderId:'mistress_elowen', holderName:'Mistress Elowen', scope:'Blackthorne Infirmary, clinical standards, triage, medical stores, recovery and medical coordination for household members, servants and Domain personnel.', additionalDuties:['Uses existing unnamed nurses, attendants, apothecary workers and surgical assistants as clinical capacity requires.'], boundaries:['There is no separate named private physician in this expansion.','Clinical authority is independent of military command, treasury audit and household discipline.'] },
  { id:'strategic_counsel', department:'Law, Records & Diplomacy', office:'Master of Strategic & Political Counsel', holderId:'lucien_veyne', holderName:'Lord Lucien Veyne', scope:'Continental diplomacy, political analysis, treaty strategy and counsel to the sovereign.', additionalDuties:['Coordinates the policy substance of formal audiences with Eldar and Aliya; Serella preserves the House documentary record.'], boundaries:['Does not acquire the High Court’s judicial authority, Serella’s dynastic custody or Odran’s protected intelligence-source authority.'] },
  { id:'independent_justice', department:'Law, Records & Diplomacy', office:'First Justiciar of the Garamov High Court', holderId:'halric_sorne', holderName:'Halric Sorne', scope:'Independent adjudication under the Garamov Compact and the Court’s established procedure.', additionalDuties:['Receives properly submitted household, land, employment and charter disputes where the Court has jurisdiction.'], boundaries:['The sovereign and household officers cannot dictate judicial findings or bypass lawful process.'] }
]);

export const HOUSEHOLD_SERVICE_GROUPS = Object.freeze([
  { id:'domestic_retinue', department:'Household & Domestic Service', name:'Private and Domestic Retinue', coordinatorIds:['garran_holt','aliya_jamiyeva','serella_garamov'], occupations:['housekeeper','personal valet','chamber attendants','ladies-in-waiting','laundry and wardrobe workers','kitchen staff','bakers','cellarers','pantry workers','hall and table servants'], description:'Existing unnamed household employees carry daily domestic work. Garran coordinates staffing and service; Aliya and Serella direct their own attendants and retain private authority.', boundaries:['No separate named butler, housekeeper, valet, pantler, cellarer or chamberlain is created.','Household provisioning is not the Black Banner field ration account.'] },
  { id:'inner_household_watch', department:'Citadel Security', name:'Inner Household Watch', coordinatorIds:['garran_holt','odran_voss','togrul_garamov'], occupations:['door and passage watches','guest identification','key custody','night watch rotations','courier verification','audience access control'], description:'Garran controls physical access and watch routines; Odran provides corroborated intelligence and courier checks; Toğrul is Eldar’s personal champion, not a watch commander.', boundaries:['Any guards assigned to inner posts are drawn from existing Domain security personnel and counted within the existing 700, never added on top.','Toğrul is not included in either the 700 Domain security or the 1,000 sworn Black Banner.'] },
  { id:'stables_and_mounts', department:'Stables & Transport', name:'Household Stables and Animal Care', coordinatorIds:['garran_holt','harlan_wycliffe'], occupations:['grooms','farriers','saddlers','stable hands','feed and bedding attendants','messenger-mount handlers'], description:'Existing stable staff care for household horses and tack under the Chief Steward’s administration. Harlan becomes involved only when campaign transport, pack capacity or military remount requirements apply.', boundaries:['No separate named stablemaster, farrier or veterinary officer is created.','Private household mounts remain distinct from the Black Banner campaign horse pool.'] },
  { id:'medical_service', department:'Health & Recovery', name:'Household and Infirmary Care', coordinatorIds:['mistress_elowen'], occupations:['nurses','infirmary attendants','apothecary workers','surgical assistants','linen and sanitation workers'], description:'Mistress Elowen retains clinical leadership and may direct existing support staff across household and infirmary care according to capacity and need.', boundaries:['No second named physician is introduced and clinical decisions are not transferred to domestic staff.'] },
  { id:'craft_and_works', department:'Craft, Estates & Infrastructure', name:'Repair, Forge and Estate Work', coordinatorIds:['garran_holt','hadrik_stonehand'], occupations:['masons','carpenters','roofers','glaziers','smith assistants','stonecutters','millwrights','road and bridge repair crews'], description:'Garran schedules and inspects Keep works; Hadrik handles specialist metalwork and armour; established guilds and local workshops provide skilled labour and materials.', boundaries:['Dorrik Vask retains his Ironvein guild authority; this map does not transfer guild command to the Keep.','No new named master mason, carpenter, engineer or foreman is created.'] },
  { id:'provisions_and_lands', department:'Civil Provisioning', name:'Food, Market and Rural Reporting', coordinatorIds:['aliya_jamiyeva','ysabet_marlowe'], occupations:['village reeves','farm stewards','millers','market clerks','weighers','bakers','cart crews','wood and fuel workers'], description:'Aliya’s civil remit, Ysabet’s financial audit and existing local offices connect household needs to rural production, market measurement, lawful purchase and actual delivery.', boundaries:['Mara Venn retains her market and grain-measure authority; she is not reassigned as House steward or estate warden.','Do not invent extra grain, treasury reserves, farms, labour totals or delivery capacity.'] },
  { id:'records_and_diplomacy', department:'Records, Law & Diplomacy', name:'House Records and Formal Audiences', coordinatorIds:['serella_garamov','lucien_veyne','odran_voss'], occupations:['scribes','copyists','record custodians','interpreters','couriers','audience attendants'], description:'Existing officers preserve distinct jurisdictions: Serella holds dynastic records, Lucien provides political counsel, the independent High Court adjudicates, and Odran protects intelligence sources and verifies sensitive messages.', boundaries:['No separate named Chancellor, Master of Seals, royal scribe or spymaster is created.','A household copy, a diplomatic proposal and a judicial finding are different kinds of record.'] },
  { id:'culture_and_observance', department:'Culture & Household Observance', name:'Court Culture, Music and Religious Observance', coordinatorIds:['aliya_jamiyeva','garran_holt'], occupations:['commissioned musicians','poets and reciters','storytellers','feast and festival workers','visiting scholars','visiting clergy'], description:'Aliya and Garran coordinate hospitality and ceremonial arrangements. Performers and scholars may be engaged as groups or invited for particular occasions; religious observance remains within the setting’s established faith institutions.', boundaries:['No named jester, court musician, permanent chaplain or new chapel location is created by this registry.','Faith and ritual remain human cultural practice; no supernatural abilities or events are introduced.'] }
]);

export const HOUSEHOLD_STAFFING_POLICY = Object.freeze({
  namedCharacterCreation: 'prohibited_for_ordinary_household_occupations',
  unnamedServiceGroups: Object.freeze([
    'housekeepers_valets_and_chamber_attendants','laundry_wardrobe_and_hall_service','kitchen_cellar_and_pantry_workers',
    'grooms_farriers_saddlers_and_stable_hands','inner_household_watch_from_existing_domain_security',
    'nurses_infirmary_attendants_and_apothecary_workers','masons_carpenters_roofers_glaziers_and_repair_crews',
    'forge_assistants_and_local_guild_workers','village_reeves_farm_stewards_millers_and_market_workers',
    'scribes_copyists_interpreters_and_couriers','commissioned_musicians_poets_storytellers_and_visiting_clergy'
  ]),
  consolidatedDuties: Object.freeze({
    chamberlain:'garran_holt_existing_castellan_and_chief_steward',
    household_provisioning:'garran_holt_with_aliya_jamiyeva_and_ysabet_marlowe_within_their_distinct_remits',
    stable_administration:'garran_holt_existing_chief_steward_with_harlan_wycliffe_campaign_interface',
    personal_protection:'garran_holt_physical_access_odran_voss_intelligence_togrul_garamov_personal_champion',
    domestic_medicine:'mistress_elowen_existing_chief_physician',
    forge_and_maintenance:'hadrik_stonehand_specialist_metalwork_garran_holt_keep_works',
    court_culture:'aliya_jamiyeva_and_garran_holt_with_commissioned_unnamed_performers',
    spiritual_observance:'existing_faith_institutions_and_visiting_clergy_no_new_named_office'
  }),
  familyCanon: Object.freeze({
    spouseId:'aliya_jamiyeva', marriageAge:31, campaignOpeningAge:32, directChildrenAtCampaignOpening:0,
    establishedHouseHeirId:'serella_garamov',
    policy:'No second wife, affair, concubine, bastard, pregnancy or child is invented by this household expansion. Any future child must arise from a separately authored and chronologically valid campaign event.'
  })
});

export function createInitialHouseholdAdministrationState() {
  return {
    version: 1,
    appointments: Object.fromEntries(HOUSEHOLD_OFFICE_ASSIGNMENTS.map(office => [
      office.id,
      { source:'runtime_character', key:office.holderId }
    ])),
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
  const activeIds = new Set(HOUSEHOLD_OFFICE_ASSIGNMENTS.map(office => office.id));
  for (const id of Object.keys(state.appointments)) {
    if (!activeIds.has(id)) delete state.appointments[id];
  }
  for (const office of HOUSEHOLD_OFFICE_ASSIGNMENTS) {
    const appointment = state.appointments[office.id];
    if (!appointment || appointment.source !== 'runtime_character' || typeof appointment.key !== 'string') {
      state.appointments[office.id] = { source:'runtime_character', key:office.holderId };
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
    return { ...office, assignedHolderId: appointment?.source === 'runtime_character' ? appointment.key : office.holderId };
  });
}

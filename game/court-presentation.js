/**
 * Dynamic court classification shared by every settlement and Deep Reach presence view.
 * Presentation-only: canonical titles, offices, authority boundaries and game state stay authoritative.
 */
const SECTIONS = Object.freeze([
  {id:'sovereign-seat',title:'THE SOVEREIGN SEAT',category:'state-law',variant:'hero',open:true},
  {id:'grand-ducal-house',title:'THE RULING HOUSE & DYNASTY',garamovTitle:'THE GRAND DUCAL HOUSE',category:'dynasty',variant:'standard',open:true},
  {id:'state-offices-counsel',title:'STATE OFFICES, COUNSEL & INSTITUTIONS',category:'state-law',variant:'standard',open:true},
  {id:'garamov-high-court',title:'THE GARAMOV HIGH COURT',category:'state-law',variant:'compact',open:true},
  {id:'black-banner',title:'THE BLACK BANNER',category:'black-banner',variant:'standard',open:true},
  {id:'keep-service-inner-household',title:'KEEP SERVICE & INNER HOUSEHOLD',category:'household',variant:'standard',open:false},
  {id:'visiting-supplemental',title:'VISITING DIGNITARIES & SUPPLEMENTAL FIGURES',category:'visiting',variant:'standard',open:false},
  {id:'away-in-transit-memorials',title:'AWAY, IN TRANSIT & MEMORIALS',category:'presence',variant:'presence',open:false}
]);
const HOUSE_IDS = new Set(['aliya_jamiyeva','vane_garamov','serella_garamov','cassian_garamov','togrul_garamov']);
const BANNER_COMMAND = new Set(['cedric_ravenshield','aldwin_crowe','kael_draven','tavian_rusk']);
const BANNER_SPECIALIST = new Set(['roderic_vale','seraphine_ashford','oswin_fletcher','edric_stoneward','torren_reed']);
const BANNER_SENIOR = new Set(['garrick_morn','gareth_blackthorn','halric_voss','brynn_calder']);
const BANNER_ADMIN = new Set(['benedict_crownhall','corvin_steelwright']);
const HOUSEHOLD_SERVICE = new Set(['roland_ashcombe','tristan_valehart','isolde_fenwick','mistress_elowen','beatrice_fenwick','nella_reed','ysoria_vale']);
const HOUSEHOLD_CIRCLE = new Set(['beatrice_fenwick','nella_reed','ysoria_vale']);
const STATE_GROUP = Object.freeze({
  alistair_penrose:'great-offices',ysabet_marlowe:'great-offices',garran_holt:'great-offices',
  mathias_wrenford:'great-offices',malcolm_greymark:'great-offices',hugh_fenmere:'great-offices',
  harlan_wycliffe:'domain-logistics',hadrik_stonehand:'domain-wardens-frontier',
  lucien_veyne:'sovereign-council',odran_voss:'sovereign-council',eveline_rosenthal:'sovereign-council',
  aveline_dorr:'civic-guild-institutions',dorrik_vask:'civic-guild-institutions',
  mara_venn:'civic-guild-institutions',arven_talm:'civic-guild-institutions',
  rellan_quist:'independent-contract-figures',deren_kaust:'independent-contract-figures',
  savin_merrow:'records-witnesses',kerran_vale:'records-witnesses',
  edran_thalen:'academy-professional-orders',korvin_varga:'deep-reach-administration'
});
const STATE_GROUPS = Object.freeze([
  {id:'great-offices',title:'The Great Offices'},
  {id:'sovereign-council',title:"The Sovereign's Council & Intelligence"},
  {id:'domain-logistics',title:'Domain Logistics & Quartermaster Service'},
  {id:'domain-wardens-frontier',title:'Frontier Wardens & Domain Security'},
  {id:'civic-guild-institutions',title:'Civic, Guild & Regional Institutions'},
  {id:'academy-professional-orders',title:'Academy & Professional Orders'},
  {id:'independent-contract-figures',title:'Independent Companies, Trade & Contracts'},
  {id:'records-witnesses',title:'Records, Witnesses & Public Voices'},
  {id:'deep-reach-administration',title:'Deep Reach Administration'},
  {id:'local-government',title:'Local Government & Garrison Offices'},
  {id:'other-institutions',title:'Other Local Institutions'}
]);
const BANNER_GROUPS = Object.freeze([
  {id:'high-command',title:'High Command'},
  {id:'specialist-command',title:'Specialist Command'},
  {id:'senior-discipline',title:'Senior Officers & Discipline'},
  {id:'military-administration',title:'Military Administration'},
  {id:'other-banner-officers',title:'Other Sworn Banner Offices'}
]);
const HOUSEHOLD_GROUPS = Object.freeze([
  {id:'keep-service',title:'Household Guard, Stables & Medical Service'},
  {id:'inner-household-circle',title:'The Inner Household Circle'},
  {id:'other-household-service',title:'Household & Domestic Service'}
]);
const VISITING_GROUPS = Object.freeze([
  {id:'visiting-dignitaries',title:'Visiting Nobles, Rulers & Envoys'},
  {id:'independent-external-figures',title:'Independent External Figures'},\n  {id:'collateral-nobility',title:'Collateral Nobility & Private Petitioners'},
  {id:'supplemental-figures',title:'Supplemental Court Figures'}
]);
const AWAY_GROUPS = Object.freeze([
  {id:'away-in-transit',title:'Away, En Route & On Duty Elsewhere'},
  {id:'historical-memorials',title:'Historical Memorials'}
]);
const STATE_ROLES = new Set([
  'officer','chancellor','steward','jurist','official','banker','guildmaster','engineer',
  'physician','elector','regional_leader','regional_lord','clan_lord','admiral','merchant',
  'diplomat','cleric','marshal','regional_officer','regional_authority',
  'independent_company_officer','market_clerk','witness_collector','records_clerk'
]);
const ORDER = Object.freeze({
  eldar_garamov:1,rovan_iii:2,aliya_jamiyeva:10,vane_garamov:20,serella_garamov:30,
  cassian_garamov:40,togrul_garamov:50,
  alistair_penrose:10,ysabet_marlowe:20,garran_holt:30,mathias_wrenford:40,malcolm_greymark:50,hugh_fenmere:60,
  lucien_veyne:10,odran_voss:20,eveline_rosenthal:30,
  cedric_ravenshield:10,aldwin_crowe:20,kael_draven:30,tavian_rusk:40,
  roderic_vale:10,seraphine_ashford:20,oswin_fletcher:30,edric_stoneward:40,torren_reed:50,
  garrick_morn:10,gareth_blackthorn:20,halric_voss:30,brynn_calder:40,
  benedict_crownhall:10,corvin_steelwright:20,
  roland_ashcombe:10,mistress_elowen:20,isolde_fenwick:30,tristan_valehart:40,
  beatrice_fenwick:10,ysoria_vale:20,nella_reed:30
});

function groupIdFor(person,sectionId) {
  const id = String(person.id || '');
  const role = String(person.role || '').toLowerCase();
  if (sectionId === 'sovereign-seat') return 'ruling-seat';
  if (sectionId === 'grand-ducal-house') return 'dynasty';
  if (sectionId === 'garamov-high-court') return 'independent-judicial-authority';
  if (sectionId === 'black-banner') {
    if (BANNER_COMMAND.has(id)) return 'high-command';
    if (BANNER_SPECIALIST.has(id)) return 'specialist-command';
    if (BANNER_SENIOR.has(id)) return 'senior-discipline';
    if (BANNER_ADMIN.has(id)) return 'military-administration';
    return 'other-banner-officers';
  }
  if (sectionId === 'keep-service-inner-household') return HOUSEHOLD_CIRCLE.has(id) ? 'inner-household-circle' : 'keep-service';
  if (sectionId === 'visiting-supplemental') {
    if (person.storyCardOnly) return 'supplemental-figures';
    if (role === 'independent_frontier_reaver') return 'independent-external-figures';\n    if (role === 'collateral_noble') return 'collateral-nobility';
    return 'visiting-dignitaries';
  }
  if (sectionId === 'away-in-transit-memorials') return person.presenceStatus === 'memorial' ? 'historical-memorials' : 'away-in-transit';
  if (sectionId === 'state-offices-counsel') {
    if (STATE_GROUP[id]) return STATE_GROUP[id];
    if (person.presenceStatus === 'local_authority') return 'local-government';
    return STATE_ROLES.has(role) ? 'civic-guild-institutions' : 'other-institutions';
  }
  return 'other-institutions';
}

export function classifyCourtFigure(person = {},context = {}) {
  const id = String(person.id || '');
  const role = String(person.role || '').toLowerCase();
  const locationId = context.settlementId || person.locationId || '';
  const polityId = context.polityId || null;
  const samePolity = Boolean(polityId && person.polityId === polityId);
  const homeId = person.homeLocationId || person.locationId || '';
  const away = person.presenceStatus === 'in_transit' || context.forceAway === true;
  const visiting = Boolean(person.isVisiting || person.presenceStatus === 'visiting'
    || (homeId && homeId !== locationId && id !== 'eldar_garamov' && !person.storyCardOnly));
  const title = String(person.title || person.name || '');
  const titleSuggestsRuler = /\b(king|queen|emperor|empress|grand duke|grand duchess|sovereign)\b/i.test(title);
  let sectionId;
  if (away || person.presenceStatus === 'memorial') sectionId = 'away-in-transit-memorials';
  else if (person.storyCardOnly) sectionId = 'visiting-supplemental';
  else if (id === 'eldar_garamov') sectionId = 'sovereign-seat';
  else if (visiting || role === 'independent_frontier_reaver' || role === 'collateral_noble') sectionId = 'visiting-supplemental';
  else if (HOUSE_IDS.has(id) || role === 'house_elder' || role === 'personal_champion'
    || ['companion_spouse','companion_advisor','companion_intrigue'].includes(role)) sectionId = 'grand-ducal-house';
  else if (samePolity && (['ruler','monarch','sovereign','emperor','king'].includes(role) || titleSuggestsRuler)) sectionId = 'sovereign-seat';
  else if (id === 'halric_sorne' && (samePolity || person.polityId === 'garamov_domain')) sectionId = 'garamov-high-court';
  else if (BANNER_COMMAND.has(id) || BANNER_SPECIALIST.has(id) || BANNER_SENIOR.has(id) || BANNER_ADMIN.has(id) || role.startsWith('banner_')) sectionId = 'black-banner';
  else if (STATE_GROUP[id]) sectionId = 'state-offices-counsel';
  else if (HOUSEHOLD_SERVICE.has(id) || role.startsWith('household_')
    || ['household_guard_captain','senior_household_attendant','household_companion'].includes(role)
    || /chief physician|resident physician|medical service/i.test(title)) sectionId = 'keep-service-inner-household';
  else if (STATE_ROLES.has(role) || person.presenceStatus === 'local_authority') sectionId = 'state-offices-counsel';
  else if (['royal_court','royal_heir','claimant'].includes(role)) sectionId = 'grand-ducal-house';
  else sectionId = 'state-offices-counsel';

  const section = SECTIONS.find(item => item.id === sectionId) || SECTIONS[2];
  const groupId = groupIdFor(person,sectionId);
  const allGroups = STATE_GROUPS.concat(BANNER_GROUPS,HOUSEHOLD_GROUPS,VISITING_GROUPS,AWAY_GROUPS,[
    {id:'ruling-seat',title:'Ruling Sovereign & Host Authority'},
    {id:'dynasty',title:'Dynasty & Household Champion'},
    {id:'independent-judicial-authority',title:'Independent Judicial Authority'}
  ]);
  const group = allGroups.find(item => item.id === groupId);
  return {
    courtSectionId:sectionId,
    courtSectionTitle:sectionId === 'grand-ducal-house' && polityId === 'garamov_domain' ? section.garamovTitle : section.title,
    courtSubsectionId:groupId,
    courtSubsectionTitle:group ? group.title : 'Local Figures',
    courtFilterCategory:section.category,
    courtPrecedence:SECTIONS.findIndex(item => item.id === sectionId) * 1000 + (ORDER[id] || 500),
    courtInstitutionLabel:group ? group.title : section.title,
    courtIsHero:section.variant === 'hero',
    courtIsCompact:section.variant === 'compact'
  };
}

export function buildCourtPresentationGroups(options = {}) {
  const buckets = new Map(SECTIONS.map(section => [section.id,new Map()]));
  const seen = new Set();
  const add = (person,forceAway = false) => {
    if (!person || !person.id || seen.has(person.id)) return;
    seen.add(person.id);
    const meta = classifyCourtFigure(person,{settlementId:options.settlementId,polityId:options.polityId,forceAway});
    const map = buckets.get(meta.courtSectionId);
    const group = map.get(meta.courtSubsectionId) || {id:meta.courtSubsectionId,title:meta.courtSubsectionTitle,people:[]};
    group.people.push({...person,...meta});
    map.set(meta.courtSubsectionId,group);
  };
  (options.present || []).forEach(person => add(person));
  (options.localAuthorities || []).forEach(person => add(person));
  (options.inTransit || []).forEach(person => add(person,true));
  (options.memorials || []).forEach(person => add(person,true));
  return SECTIONS.map(section => {
    const groups = buckets.get(section.id);
    const order = section.id === 'state-offices-counsel' ? STATE_GROUPS
      : section.id === 'black-banner' ? BANNER_GROUPS
      : section.id === 'keep-service-inner-household' ? HOUSEHOLD_GROUPS
      : section.id === 'visiting-supplemental' ? VISITING_GROUPS
      : section.id === 'away-in-transit-memorials' ? AWAY_GROUPS : null;
    const subgroups = order ? order.filter(item => groups.has(item.id)).map(item => groups.get(item.id)) : Array.from(groups.values());
    subgroups.forEach(group => group.people.sort((a,b) => a.courtPrecedence - b.courtPrecedence || String(a.name || '').localeCompare(String(b.name || ''))));
    return {
      id:section.id,
      title:section.id === 'grand-ducal-house' && options.polityId === 'garamov_domain' ? section.garamovTitle : section.title,
      category:section.category,variant:section.variant,defaultOpen:section.open,subgroups,
      count:subgroups.reduce((sum,group) => sum + group.people.length,0)
    };
  }).filter(section => section.count > 0);
}

export function attachCourtPresentation(presence = {},polityId = null) {
  const courtSections = buildCourtPresentationGroups({
    settlementId:presence.settlementId || '',polityId,
    present:presence.present || [],localAuthorities:presence.localAuthorities || [],
    inTransit:presence.inTransit || [],memorials:presence.memorials || []
  });
  const byId = new Map();
  courtSections.forEach(section => section.subgroups.forEach(group => group.people.forEach(person => byId.set(person.id,person))));
  const decorate = list => (list || []).map(person => ({...person,...(byId.get(person.id) || {})}));
  return {
    ...presence,
    present:decorate(presence.present),innerCircle:decorate(presence.innerCircle),
    officersAndCourt:decorate(presence.officersAndCourt),visiting:decorate(presence.visiting),
    localAuthorities:decorate(presence.localAuthorities),inTransit:decorate(presence.inTransit),
    memorials:decorate(presence.memorials),courtSections
  };
}

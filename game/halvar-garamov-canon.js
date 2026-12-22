/**
 * Halvar Garamov — The Ash-Reaver.
 *
 * Supplemental external NPC: deliberately excluded from CANON_CHARACTERS,
 * the Blackthorne Keep roster, the Black Banner and Domain security counts.
 * His party reuses existing Garam locations and never receives Domain entry.
 */
export const HALVAR_GARAMOV_ID = 'halvar_garamov';

export const HALVAR_DAY_ONE_RELATIONSHIP = Object.freeze({
  targetId: 'eldar_garamov',
  direction: 'halvar_garamov_to_eldar_garamov',
  trust: 64,
  standing: 15,
  deterrence: 95,
  respect: 92,
  loyalty: 78,
  affection: 74,
  resentment: 58
});

export const HALVAR_GARAMOV_OPERATIONAL_LEDGER = Object.freeze([
  { id: 'sunken_ridge_whiteout', title: 'White-Out Reconnaissance of Sunken Ridge', eldarAge: 11, halvarAge: 33, outcome: 'win', kind: 'reconnaissance', result: 'Guided a blinded Frost-Vanguard supply column through a four-day whiteout; the column and its pack animals reached shelter.', consequence: 'Earned an unofficial wolf-tooth scout clasp.' },
  { id: 'pine_gorge_outrider_ambush', title: 'Pine-Gorge Outrider Ambush', eldarAge: 13, halvarAge: 35, outcome: 'win', kind: 'field_action', result: 'Led twenty light scouts against winter raiders threatening outer Garam timber camps, killed the raiding vanguard leader and recovered stolen winter salt.', consequence: 'Established his reputation as a capable scout-captain.' },
  { id: 'frostgate_escape', title: 'Frostgate Outer Hall Escape', eldarAge: 15, halvarAge: 37, outcome: 'catastrophic_failure', kind: 'family_rupture', result: 'Tried to reach Roderan during the violated-truce execution, fought through two royal pikemen and escaped with a hooked-halberd scar across the left brow and cheek.', consequence: 'Could not save Roderan or prevent Elira’s seizure.' },
  { id: 'ashen_hearth', title: 'The Ashen Hearth', eldarAge: 15, halvarAge: 37, outcome: 'catastrophic_personal_failure', kind: 'family_massacre', result: 'Weeks after Roderan’s execution, an Arveth-era punitive detachment acting under Bastian Harrow’s authority destroyed Halvar’s isolated Outer Garam homestead while he was away. His wife Ragna and their children Tovin and Eydis were killed.', consequence: 'Halvar returned too late. Smoke inhalation and the collapsed-house recovery left permanent respiratory damage. The homestead is an unregistered historical property, not a new settlement.' },
  { id: 'dead_pine_truce_banner', title: 'Truce-Banner Pyre at Dead-Pine Cut', eldarAge: 16, halvarAge: 38, outcome: 'tactical_win_strategic_failure', kind: 'ambush', result: 'Attacked an Arveth-era parley and payroll column of eleven soldiers and three royal clerks, burned the captured wagons and seized the silver payroll.', consequence: 'Bought winter equipment for the band but helped harden garrisons against future parley and quarter.' },
  { id: 'bitterglass_magistrate_purge', title: 'The Bitterglass Magistrate Purge', eldarAge: 17, halvarAge: 39, outcome: 'partial_win_strategic_disaster', kind: 'reprisal', result: 'Tracked four Outer Garam magistrates and confiscation scribes associated with the family writs; their armed retainers were defeated and local provisions and records were destroyed.', consequence: 'Disrupted occupation administration while harming households beyond the named officials and alienating potential allies.' },
  { id: 'bitterglass_outer_sluice', title: 'Failed Rescue at Bitterglass Outer Sluice', eldarAge: 18, halvarAge: 40, outcome: 'defeat', kind: 'rescue_attempt', result: 'Led fourteen of the fifteen original Unpardoned on an attempt to reach Elira’s custody location. Harrow’s guards repelled the intrusion; five of the fourteen were killed and Halvar escaped with a serious left-leg wound.', consequence: 'The remaining band was reduced to ten including one original member not deployed. Frostbite during the retreat cost Halvar the ring and little fingers of his left hand. Elira remained in custody.' },
  { id: 'black_rill_ford', title: 'Frost-March Column Break at Black-Rill Ford', eldarAge: 19, halvarAge: 41, outcome: 'tactical_win_moral_collapse', kind: 'supply_interdiction', result: 'Disrupted a forty-person Arveth-era supply column, killing twelve armed outriders. He stripped twenty-two surrendered conscripts of winter clothing and abandoned them on the exposed route; six escaped and the other outcomes remain unverified.', consequence: 'Crippled the shipment but made Halvar feared by people who might otherwise have supported the resistance.' },
  { id: 'northern_diversion', title: 'The Northern Diversion', eldarAge: 20, halvarAge: 42, outcome: 'operational_success', kind: 'decoy_raids', result: 'Three decoy raids against occupation courier stations drew royal patrols toward the northern corridor during the period of Eldar’s recovery of Blackthorne Keep.', consequence: 'Indirectly eased resistance movement. Halvar did not command, plan or receive credit for Eldar and the mountain communities’ successful Keep operation.' },
  { id: 'sewn_manifest_courier', title: 'The Sewn-Manifest Courier', eldarAge: 26, halvarAge: 48, outcome: 'strategic_failure', kind: 'intelligence_reprisals', result: 'Used an intercepted dispatch rider and a Bitterglass transfer manifest as a deliberately brutal message intended to intimidate Harrow.', consequence: 'Harrow tightened custody information and access. Halvar believes his action made the search for Elira harder, but no source proves it caused her later death.' },
  { id: 'rime_hollow_gulch', title: 'The Rime-Hollow Gulch Engagement', eldarAge: 29, halvarAge: 51, outcome: 'defeat_withdrawal', kind: 'crown_patrol_engagement', result: 'A sixty-rider Garam patrol detachment cornered the band on the Rimegard trade road. Halvar escaped through fog and difficult ground.', consequence: 'Four Unpardoned were killed, remounts were abandoned and Halvar suffered a rib wound. The patrol was a routine Crown security operation, not a personal order from Rovan III.' },
  { id: 'rimegard_shadow_watch', title: 'The Rimegard Shadow-Watch', eldarAge: 27, halvarAge: 49, outcome: 'ongoing_limited_success', kind: 'surveillance', result: 'Maintained intermittent winter observation of Harrow’s movements and the public approaches to Rimegard using rotating watchers and fallible reports.', consequence: 'Five years of gathered fragments, not omniscient surveillance. Harrow and the unnamed Bitterglass Custody Warden remain alive in Rimegard on Campaign Day 1.' }
]);

export const HALVAR_GARAMOV_CHARACTER = Object.freeze({
  id: HALVAR_GARAMOV_ID,
  name: 'Halvar Garamov',
  title: 'The Ash-Reaver',
  gender: 'male',
  age: 54,
  ageAtCampaignStart: 54,
  minorLocked: false,
  polityId: 'garam',
  locationId: 'wolfhaven',
  role: 'independent_frontier_reaver',
  occupation: 'Former Frost-Vanguard scout-captain; independent leader of the Unpardoned',
  art: null,
  portraitStatus: 'pending_source_asset',
  personality: {
    honour: 18, mercy: 5, cruelty: 88, cynicism: 95, greed: 10, ambition: 0,
    courage: 88, pragmatism: 95, paranoia: 73, composure: 87, restraint: 28,
    sadism: 45, fieldcraft: 94, tacticalAmbush: 90, combatMastery: 84, endurance: 78
  },
  attributes: {
    heightCm: 186, weightKg: 88, combatMastery: 84, fieldcraft: 94,
    tracking: 94, tacticalAmbush: 90, endurance: 78, openFieldCommand: 55,
    restraint: 28, strategicBreadth: 48
  },
  voice: 'Low, dry and measured; clipped northern phrasing. Never slurred, theatrical or mindlessly furious.',
  vocabulary: 'wind-scoured tracks, snow shelf, sledge-rut, watch change, remount, false trail, outer road, cold trail, Harrow',
  publicStance: 'A sober, disciplined and wanted former Frost-Vanguard scout-captain operating independently in Outer Garam. Leads fifteen members of the Unpardoned, nicknamed the Frost-Hounds. His band is not a Crown unit, Marcher League force, Black Banner company or Domain security formation.',
  hiddenThought: 'Roderan’s children are the family I have left. I will keep them beyond the reach of another truce. I will not pretend that what I became is what Roderan wanted.',
  biography: 'Younger son of Vane Garamov and younger brother of Roderan. At thirty-seven, weeks after Roderan’s public execution at Eldar’s age fifteen, Halvar’s wife Ragna and children Tovin and Eydis were killed by an Arveth-era punitive detachment acting under Bastian Harrow’s authority. Halvar’s vengeance campaigns produced tactical successes and serious collateral harm. At fifty-four he remains outside the Garamov Domain, sober and operationally alert, pursuing evidence and opportunity against Harrow without having killed him.',
  physicalDescription: 'Lean, thick-shouldered and weathered; 186 cm, 88 kg; swept-back iron-grey hair, pale grey eyes, long forked grey-and-rust beard and a jagged left brow-to-cheek scar. Missing the ring and little fingers of his left hand. Chronic smoke-damaged cough and a lasting left-leg injury; cold aggravates his joints and lungs.',
  attire: 'Weather-beaten black wolf-pelt mantle with blackened iron clasps over salt-stained boiled leather, mail and layered dark wool. Practical winter concealment, not court dress.',
  weapons: ['Short curved northern hunting bow', 'Bearded axe', 'Broad-bladed seax'],
  combatDoctrine: 'Asymmetric winter fieldcraft: observation, route denial, decoys, terrain selection and withdrawal before regular formations can exploit their numbers. Dangerous in a chosen ambush; vulnerable in prolonged open battle, heavy armour, sustained pursuit and fortified assaults.',
  temperament: 'Stone-sober, patient, watchful, dry-voiced and unsentimental. Checks wind, exits, tracks and sightlines. Anger rarely changes his breathing or timing. His flaw is obsessive vengeance and moral tunnel vision, not drunkenness or stupidity.',
  redLines: 'Will not enter the surveyed Garamov Domain without Eldar’s express written permission; will not claim command over Eldar’s forces; will not knowingly abandon a member of the Unpardoned when a viable withdrawal remains. These boundaries do not erase his established past atrocities.',
  officeBoundaries: 'No sovereign office, ducal title, succession claim, Domain command, Black Banner membership, Crown commission or Marcher League command. Blood relationship does not create authority over Eldar.',
  family: {
    fatherId: 'vane_garamov',
    brotherId: 'roderan_garamov',
    niecesAndNephews: ['serella_garamov', 'eldar_garamov', 'togrul_garamov'],
    wife: { id: 'ragna_halvar', name: 'Ragna', status: 'deceased', cause: 'Killed in the Ashen Hearth purge' },
    children: [
      { id: 'tovin_halvar', name: 'Tovin', status: 'deceased', cause: 'Killed in the Ashen Hearth purge' },
      { id: 'eydis_halvar', name: 'Eydis', status: 'deceased', cause: 'Killed in the Ashen Hearth purge' }
    ]
  },
  relationshipToEldar: HALVAR_DAY_ONE_RELATIONSHIP,
  operationalLedger: HALVAR_GARAMOV_OPERATIONAL_LEDGER,
  initialRelation: {
    trust: 64, standing: 15, deterrence: 95, respect: 92,
    loyalty: 78, affection: 74, resentment: 58, fear: 18
  }
});

export const HALVAR_UNPARDONED_PARTY = Object.freeze({
  id: 'halvar_unpardoned',
  name: 'The Unpardoned (Frost-Hounds)',
  archetype: 'scout',
  polityId: 'garam',
  color: '#8b7768',
  strength: 15,
  speedKmDay: 24,
  startNodeId: 'wolfhaven',
  targetNodeId: 'rimegard',
  loopTargets: ['wolfhaven', 'rimegard'],
  hasDomainPermit: false,
  keepAfterArrival: true,
  leaderId: HALVAR_GARAMOV_ID,
  independent: true,
  mission: 'shadow_watch_harrow',
  rosterLedger: 'halvar_unpardoned',
  excludedFromOfficialForceTotals: true,
  description: 'Fifteen independent northern watchers and reavers. This is a story party, not a standing Garam Imperial Army unit or a Domain military establishment.'
});

export const HALVAR_CANON_INVARIANTS = Object.freeze({
  campaignAge: 54,
  eldarAgeAtRoderanExecution: 15,
  halvarAgeAtRoderanExecution: 37,
  halvarAgeAtEldarAgeTen: 32,
  dayOnePolity: 'garam',
  dayOneLocation: 'wolfhaven',
  dayOnePartyStrength: 15,
  originalMembers: 15,
  bitterglassDeaths: 5,
  bitterglassRecruits: 5,
  rimeHollowDeaths: 4,
  rimeHollowRecruits: 4,
  distinctHistoricalMembers: 24,
  blackBannerDelta: 0,
  domainSecurityDelta: 0,
  keepRosterDelta: 0,
  newPolityDelta: 0,
  newSettlementDelta: 0,
  rovanResponsibility: false,
  harrowAliveOnDayOne: true,
  bitterglassWardenAliveOnDayOne: true,
  eliraDeathCausedByHalvar: false
});

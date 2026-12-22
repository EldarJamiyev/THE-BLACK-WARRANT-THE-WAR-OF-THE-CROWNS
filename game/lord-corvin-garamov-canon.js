/** Supplemental runtime record for Lord Corvin Garamov. */
export const CORVIN_GARAMOV_ID = 'corvin_garamov';
export const CORVIN_GARAMOV_PORTRAIT = 'assets/art/characters/Lord Corvin Garamov, a collateral noble of House Garamov and private political petitioner who holds no formal office, epithet, or military command..jpg';

export const CORVIN_GARAMOV_CHARACTER = Object.freeze({
  id: CORVIN_GARAMOV_ID,
  name: 'Lord Corvin Garamov',
  title: 'Collateral Noble of House Garamov',
  gender: 'male',
  polityId: 'garam',
  locationId: 'rimegard',
  role: 'collateral_noble',
  occupation: 'Independent collateral noble; private petitioner in Rimegard',
  art: CORVIN_GARAMOV_PORTRAIT,
  portraitStatus: 'supplemental_svg_fallback',
  personality: Object.freeze({
    honour: 50, ambition: 73, cynicism: 66, paranoia: 44, mercy: 40, greed: 54,
    courage: 58, pragmatism: 76, composure: 82, restraint: 52, compactLoyalty: 43,
    statusSensitivity: 88
  }),
  attributes: Object.freeze({
    socialNegotiation: 78, courtlyDiplomacy: 74, politicalPragmatism: 72,
    evidenceDiscipline: 48, militaryCommand: 0
  }),
  voice: 'Cultured, controlled and quietly self-protective; uses courteous qualifications and indirect challenges rather than raised volume.',
  vocabulary: 'standing, family, accommodation, assurance, precedent, private understanding, access, favour, practical necessity',
  publicStance: 'A collateral noble of House Garamov residing in Rimegard on private business. He is not an accredited royal envoy, Domain officer or authorised frontier negotiator.',
  hiddenThought: 'Eldar gave up something important for me. He has never demanded gratitude, and I have persuaded myself that family duty made the sacrifice ordinary. I still want the standing that comes with our name.',
  openerAction: 'smooths one cuff and inclines his head with carefully measured courtesy',
  openerLine: 'Your Grace, I ask only that we distinguish a closed frontier from a closed conversation.',
  redLines: 'Will not claim command over the Black Banner, Domain Wardens or High Court; cannot bind the Crown or the Grand Duke; has no automatic right of entry into the surveyed Domain; the details of his age-twenty-two private crisis remain undisclosed.',
  fears: 'Public humiliation, loss of family standing, dependence on a favour he cannot repay, and becoming politically irrelevant.',
  rivalries: 'No established personal feud. His political approach conflicts with Eldar’s insistence that private understandings cannot replace Compact law.',
  politicalGoal: 'Recover meaningful family standing and external court influence through lawful audiences and practical diplomatic proposals, without holding sovereign office.',
  biography: 'A collateral cousin in the wider House Garamov family. When Eldar was twenty-two, Eldar set aside a significant personal ambition and advancement opportunity to support Corvin through a serious private crisis. Corvin later dismissed that sacrifice as an ordinary family obligation. The crisis itself remains private and unspecified. Corvin was associated with a private proposal to trade frontier transit rights for a ten-year verbal truce; Eldar rejected the proposal, relieved Corvin of frontier negotiations, and preserved his pension and public dignity. Corvin holds no established military command or sovereign office.',
  physicalDescription: 'Appearance and age are not established in binding canon. The supplemental portrait uses a restrained generic courtly design and must not be treated as a fixed physical description.',
  attire: 'Proposed presentation: restrained northern court clothing in charcoal and muted burgundy with discreet silver family detailing; no sovereign regalia or military insignia.',
  knownTopics: Object.freeze(['house_garamov_family_standing','frontier_transit_policy','external_diplomacy','private_audiences','family_obligation']),
  hardKnowledgeBoundaries: Object.freeze(['age_22_crisis_details_unrecorded','third_party_private_family_history','veiled_court_private_operations','sealed_dynastic_register_entries','undelivered_distant_dispatches']),
  initialRelation: Object.freeze({ trust: 58, standing: 42, deterrence: 86, respect: 65, loyalty: 52, affection: 38, resentment: 64 })
});

export const CORVIN_GARAMOV_CANON_INVARIANTS = Object.freeze([
  'Collateral cousin of the wider House Garamov family; precise parents and family branch remain unresolved.',
  'Eldar supported Corvin through a serious private crisis at Eldar age twenty-two; the crisis remains unspecified.',
  'Corvin later dismissed Eldar’s sacrifice as an ordinary family obligation.',
  'Corvin was associated with a private proposal involving frontier transit rights and a ten-year verbal truce; Eldar rejected it and removed him from frontier negotiations.',
  'Eldar preserved Corvin’s pension and public dignity.',
  'Corvin has no established command, sovereign office, or automatic Domain entry right.',
  'Do not conflate Corvin with Corvin Hale, Corvin Steelwright, or Korvin Varga.'
]);

#!/usr/bin/env node
/**
 * Standalone Canonical Vault & Eldar Garamov 99/100 Peak-Human Validator
 * Validates black_warrant_godot/data/*.json, world/*.png, and every referenced asset path.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'black_warrant_godot', 'data');
const WORLD_DIR = path.join(ROOT, 'black_warrant_godot', 'world');

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function readJson(rel) {
  const full = path.join(DATA_DIR, rel);
  if (!fs.existsSync(full)) fail(`Missing Godot Vault file: ${rel}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

const charsDoc = readJson('characters.json');
const narrativeProfilesDoc = readJson('character_narrative_profiles.json');
const locsDoc = readJson('locations.json');
const cardsDoc = readJson('story_cards.json');
const songsDoc = readJson('songs.json');
const almanacDoc = readJson('realm_almanac.json');
const civilizationDoc = readJson('civilization_atlas.json');
const companionsDoc = readJson('family_companions.json');
const historicalBiographiesDoc = readJson('historical_biographies.json');
const northernArchipelagoDoc = readJson('northern_archipelago.json');

const chars = Array.isArray(charsDoc.characters) ? charsDoc.characters : [];
const settlements = Array.isArray(locsDoc.settlements) ? locsDoc.settlements : [];
const polities = Array.isArray(locsDoc.polities) ? locsDoc.polities : [];
const cards = Array.isArray(cardsDoc.cards) ? cardsDoc.cards : [];

const northernCharacters = Array.isArray(northernArchipelagoDoc.characters) ? northernArchipelagoDoc.characters : [];
const northernCards = Array.isArray(northernArchipelagoDoc.cards) ? northernArchipelagoDoc.cards : [];
if (northernArchipelagoDoc.schemaVersion !== 1) fail('Northern Archipelago supplement must use schema v1.');
if (northernCharacters.length !== 5) fail(`Expected five authored Aeskar characters, found ${northernCharacters.length}`);
if (northernCards.length !== 6) fail(`Expected one regional and five character Archive records, found ${northernCards.length}`);
const northernIds = new Set(chars.map((character) => character.id));
for (const character of northernCharacters) {
  if (!character?.id || northernIds.has(character.id)) fail(`Northern Archipelago character ID is missing or collides: ${character?.id}`);
  northernIds.add(character.id);
  if (!character.name || !character.summary || !character.biography || !character.primaryArchiveRecordId
    || !Array.isArray(character.specialisms) || !character.dossierStats || !character.dossierStatsRationales) {
    fail(`Northern Archipelago dossier is incomplete: ${character.id}`);
  }
  const northernAptitudeKeys = ['honour', 'command', 'martial', 'intelligence', 'diplomacy', 'intrigue', 'stewardship', 'resolve'];
  if (character.dossierStatsReassessmentVersion !== 3
    || Object.keys(character.dossierStats).length !== northernAptitudeKeys.length
    || Object.keys(character.dossierStatsRationales).length !== northernAptitudeKeys.length
    || (character.stats && Object.prototype.hasOwnProperty.call(character.stats, 'intelligence'))) {
    fail(`Northern character ${character.id} must follow the current eight-aptitude dossier schema; Intelligence stays outside runtime stats.`);
  }
  for (const key of northernAptitudeKeys) {
    const value = Number(character.dossierStats[key]);
    const rationale = String(character.dossierStatsRationales[key] || '');
    if (!Number.isInteger(value) || value < 0 || value > 99) fail(`Northern character ${character.id} has an invalid ${key} aptitude score.`);
    if (rationale.length < 150 || !rationale.startsWith(`${value}/100`)) fail(`Northern character ${character.id} needs a score-matched ${key} rationale.`);
    for (const marker of ['Subject:', 'Measure:', 'Evidence:', 'Why:', 'Confidence:']) {
      if (!rationale.includes(marker)) fail(`Northern character ${character.id} has an incomplete ${key} rationale (missing ${marker}).`);
    }
    if (!rationale.includes(`Subject: ${character.name}.`)) fail(`Northern character ${character.id} has a non-specific ${key} rationale.`);
  }
  if (character.atBlackthorneDay1 !== false || character.locationId || character.polityId) {
    fail(`Northern contact character must not be placed in a Day-1 settlement or polity: ${character.id}`);
  }
  if (!northernCards.some((card) => card.id === character.primaryArchiveRecordId && (card.entityIds || []).includes(character.id))) {
    fail(`Northern character has no matching public Archive record: ${character.id}`);
  }
}
const cardIds = new Set(cards.map((card) => card.id));
for (const card of northernCards) {
  if (!card?.id || cardIds.has(card.id)) fail(`Northern Archive record ID is missing or collides: ${card?.id}`);
  cardIds.add(card.id);
  if (card.visibility !== 'public' || !card.recordKind || card.stages || card.choices || card.dispatch) {
    fail(`Northern Archive record must remain public/read-only: ${card.id}`);
  }
  for (const entityId of card.entityIds || []) if (!northernIds.has(entityId)) fail(`Northern Archive record ${card.id} references unknown character ${entityId}`);
  for (const locationId of card.locationIds || []) if (!settlements.some((settlement) => settlement.id === locationId)) fail(`Northern Archive record ${card.id} references unknown location ${locationId}`);
}
if (!Array.isArray(northernArchipelagoDoc.mootCircles) || northernArchipelagoDoc.mootCircles.length !== 9) fail('The Aeskar Great Moot must define its nine witness circles.');
const northernArc = northernArchipelagoDoc.storyArc || {};
if (northernArc.id !== 'the_iron_debt' || Number(northernArc.firstOfferDay) !== 24 || (northernArc.stages || []).length !== 5) {
  fail('Northern Frontier campaign arc must retain its five post-opening stages beginning Day 24.');
}
const northernRegion = northernArchipelagoDoc.region || {};
if (northernRegion.id !== 'northern_archipelago' || !String(northernRegion.mapPolicy || '').includes('No coordinates')) {
  fail('Northern Archipelago must remain unmapped until surveyed.');
}
for (const forbiddenCollection of ['settlements', 'routes', 'polities']) {
  if (Array.isArray(northernArchipelagoDoc[forbiddenCollection]) && northernArchipelagoDoc[forbiddenCollection].length > 0) {
    fail(`Northern Archipelago supplement must not silently create ${forbiddenCollection}.`);
  }
}
const tracks = Array.isArray(songsDoc.songs) ? songsDoc.songs : (Array.isArray(songsDoc.tracks) ? songsDoc.tracks : []);
const realms = Array.isArray(almanacDoc.realms) ? almanacDoc.realms : [];
const cultureRealms = Array.isArray(civilizationDoc.realms) ? civilizationDoc.realms : [];
const geographicFeatures = Array.isArray(civilizationDoc.geographicFeatures) ? civilizationDoc.geographicFeatures : [];
const familyOwners = Array.isArray(companionsDoc.owners) ? companionsDoc.owners : [];

if (chars.length !== 143) fail(`Expected exactly 143 base characters after the House Garamov expansion, found ${chars.length}`);
if (settlements.length < 120) fail(`Expected >= 120 settlements, found ${settlements.length}`);
if (polities.length < 13) fail(`Expected >= 13 polities, found ${polities.length}`);
if (cards.length !== 1148) fail(`Expected exactly 1,148 base Story Cards after the House Garamov expansion, found ${cards.length}`);
if (Number(cardsDoc.total) !== cards.length) fail(`Story Card total ${cardsDoc.total} does not match loaded records ${cards.length}`);
if (tracks.length < 40) fail(`Expected >= 40 MP3 tracks, found ${tracks.length}`);

if (almanacDoc.schemaVersion !== 1 || realms.length !== 13) {
  fail(`Expected schema v1 realm almanac with exactly 13 canonical polities, found schema ${almanacDoc.schemaVersion} / ${realms.length} records`);
}
const realmIds = new Set();
for (const realm of realms) {
  if (!realm || typeof realm.id !== 'string' || !realm.id.trim()) fail('Realm almanac contains an entry without a stable id');
  if (realmIds.has(realm.id)) fail(`Duplicate realm almanac id: ${realm.id}`);
  realmIds.add(realm.id);
  for (const field of ['name', 'politicalStatus', 'capital', 'regionalCharacter', 'civicCustoms', 'faithInstitutions']) {
    if (typeof realm[field] !== 'string' || !realm[field].trim()) fail(`Realm almanac ${realm.id} is missing ${field}`);
  }
  if (!Array.isArray(realm.sources) || realm.sources.length === 0) fail(`Realm almanac ${realm.id} has no source provenance`);
}
for (const id of ['garam', 'ashen', 'steppe', 'avarran', 'ordel', 'skeld', 'thornwald', 'valedorn', 'garamov_domain', 'lumenhold']) {
  if (!realmIds.has(id)) fail(`Realm almanac missing required polity: ${id}`);
}
const valedorn = realms.find((realm) => realm.id === 'valedorn');
if (!/kingdom/i.test(valedorn.politicalStatus) || /one of the seven living empires/i.test(valedorn.politicalStatus)) {
  fail('Valedorn must remain a kingdom and High Capital, not one of the seven living empires.');
}
const domain = realms.find((realm) => realm.id === 'garamov_domain');
if (!/not an eighth empire/i.test(domain.politicalStatus)) fail('Garamov Domain must remain a protected jurisdiction inside Garam, not an eighth empire.');


// Validate the expanded civilization atlas without promoting its regional gazetteer
// names into surveyed geometry, new routes, settlements or political entities.
if (civilizationDoc.schemaVersion !== 1) fail(`Expected civilization atlas schema v1, found ${civilizationDoc.schemaVersion}`);
const calendar = civilizationDoc.calendar || {};
const monthNames = Array.isArray(calendar.months) ? calendar.months : [];
const monthLengths = Array.isArray(calendar.monthLengths) ? calendar.monthLengths.map(Number) : [];
const namedMonthDays = monthLengths.reduce((total, length) => total + length, 0);
if (Number(calendar.daysPerYear) !== 365 || Number(calendar.daysPerSeason) !== 91 || monthNames.length !== 12) {
  fail('Campaign Reckoning must follow the 365-day DynastyManager year and four 91-day seasons.');
}
if (new Set(monthNames).size !== 12 || monthLengths.length !== 12 || monthLengths.some((length) => !Number.isInteger(length) || length <= 0)) {
  fail('Campaign Reckoning must have twelve unique, positively sized named months.');
}
if (namedMonthDays !== 364 || calendar.intercalaryDay !== 'Crownrest') {
  fail('Campaign Reckoning must include 364 named-month days and one intercalary Crownrest day.');
}
if (Number(calendar.openingDate?.year) !== 1 || Number(calendar.openingDate?.month) !== 0 || Number(calendar.openingDate?.day) !== 1) {
  fail('Campaign Reckoning CR 1 Redleaf 1 must align with Campaign Day 1.');
}
if (cultureRealms.length !== 13) fail(`Expected 13 source-bounded civilization entries, found ${cultureRealms.length}`);
const cultureIds = new Set();
for (const realm of cultureRealms) {
  if (!realm || typeof realm.id !== 'string' || !realm.id.trim()) fail('Civilization atlas has a realm without an id.');
  if (cultureIds.has(realm.id)) fail(`Duplicate civilization atlas realm id: ${realm.id}`);
  cultureIds.add(realm.id);
  if (!realm.name || !realm.language || !realm.religiousTradition || !realm.rites || !realm.lawAndKinship || !realm.sourceStatus) {
    fail(`Civilization atlas realm ${realm.id} is missing cultural or source-boundary detail.`);
  }
}
for (const polity of polities) {
  if (!cultureIds.has(polity.id)) fail(`Civilization atlas missing registered polity: ${polity.id}`);
}
const featureIds = new Set();
for (const feature of geographicFeatures) {
  if (!feature || typeof feature.id !== 'string' || !feature.name || !feature.geometryStatus) {
    fail('Geographic gazetteer entry is missing a stable id, name or geometry status.');
  }
  if (featureIds.has(feature.id)) fail(`Duplicate geographic gazetteer id: ${feature.id}`);
  featureIds.add(feature.id);
}
const riverCount = geographicFeatures.filter((feature) => feature.type === 'river_system').length;
if (riverCount < 18) fail(`Expected at least 18 named river-system gazetteer entries, found ${riverCount}`);
const languages = Array.isArray(civilizationDoc.languages) ? civilizationDoc.languages : [];
if (languages.length < 11) fail(`Expected at least 11 distinct language/register seeds, found ${languages.length}`);
for (const language of languages) {
  if (!language.id || !language.name || !language.status || !language.note) fail('Language register contains an incomplete entry.');
}
for (const [key, fields] of Object.entries({
  smallfolkAndCivicLife: ['occupations', 'pressureChannels', 'rule'],
  maritimeDoctrine: ['vesselTypes', 'combatFactors', 'legalDistinctions', 'rule'],
  bankingAndCredit: ['institutions', 'instruments', 'gameplayRules', 'guardrails'],
  intelligenceAndEvidence: ['sources', 'rules', 'gameplayUse', 'guardrails'],
  publicHealthAndRecovery: ['carePrinciples', 'outbreakRules', 'gameplayUse', 'guardrails'],
  warAndOccupation: ['stages', 'principles', 'gameplayUse', 'guardrails'],
  legitimacyAndPublicConfidence: ['distinctMeasures', 'rules', 'guardrails'],
  historicalMemory: ['traditions', 'editorialRules', 'gameplayUse', 'guardrails'],
  governanceAndSocialControl: ['dimensions', 'mechanisms', 'profiles', 'localAuthorities', 'politicalClaimants', 'gameplayRules', 'guardrails']
})) {
  const section = civilizationDoc[key];
  if (!section || fields.some((field) => section[field] == null)) fail(`Civilization atlas section ${key} is incomplete.`);
}

const governance = civilizationDoc.governanceAndSocialControl || {};
const governanceDimensions = Array.isArray(governance.dimensions) ? governance.dimensions : [];
const expectedGovernanceDimensions = [
  'lawful_authority', 'consent_and_trust', 'coercive_capacity', 'administrative_performance',
  'elite_cohesion', 'fiscal_resilience', 'information_integrity', 'social_grievance'
];
const dimensionIds = governanceDimensions.map((dimension) => dimension?.id);
if (governanceDimensions.length !== 8 || new Set(dimensionIds).size !== 8
  || expectedGovernanceDimensions.some((id) => !dimensionIds.includes(id))) {
  fail('Governance register must contain eight distinct qualitative dimensions.');
}
const governanceProfiles = Array.isArray(governance.profiles) ? governance.profiles : [];
if (governanceProfiles.length !== 13) fail(`Expected exactly 13 governance profiles, found ${governanceProfiles.length}`);
const governanceByPolity = new Map();
for (const profile of governanceProfiles) {
  if (!profile?.polityId || !profile?.rulerId || governanceByPolity.has(profile.polityId)) {
    fail('Governance profiles need unique polity IDs and ruler IDs.');
  }
  governanceByPolity.set(profile.polityId, profile);
  const polity = polities.find((entry) => entry.id === profile.polityId);
  const ruler = chars.find((entry) => entry.id === profile.rulerId);
  if (!polity || !ruler || polity.rulerId !== profile.rulerId) {
    fail(`Governance profile ${profile.polityId} does not match the current polity/ruler register.`);
  }
  if (!Array.isArray(profile.sourceReferences) || profile.sourceReferences.length === 0) {
    fail(`Governance profile ${profile.polityId} has no source provenance.`);
  }
  if (profile.evidenceStatus === 'unconfirmed') {
    if (profile.polityId !== 'hollow_crown' || (profile.methods || []).length
      || (profile.constituencyLenses || []).length) {
      fail('Unconfirmed Hollow Crown material must not receive invented government or social-control claims.');
    }
  } else if (!profile.authorityForm || !profile.legitimacyBasis || !profile.abuseBoundary || !profile.gameplayImplications) {
    fail(`Governance profile ${profile.polityId} is missing authority, limits or gameplay boundaries.`);
  }
  for (const key of ['fearScore', 'popularityScore', 'legitimacyScore', 'publicOpinionScore', 'loyaltyScore']) {
    if (Object.prototype.hasOwnProperty.call(profile, key)) {
      fail(`Governance profile ${profile.polityId} must not create numeric ${key}.`);
    }
  }
}
for (const polity of polities) {
  if (!governanceByPolity.has(polity.id)) fail(`Governance register missing polity ${polity.id}`);
}

const characterIds = new Set(chars.map((character) => character.id));
const settlementIds = new Set(settlements.map((settlement) => settlement.id));
const governanceCard = cards.find((card) => String(card.id) === 'ext_1130');
const expectedGovernanceEntities = [
  'eldar_garamov', 'rovan_iii', 'isolde_valemont', 'darius_varkhan', 'arslan_temur',
  'yseld_avarenne', 'talia_ordel', 'ysra_hald', 'maelin_thornhart', 'othmar_veyrmark',
  'aurelian_ix', 'cedric_ashbourne', 'vhalzareth', 'haldor_skarn', 'dragomir_vukovic',
  'edric_aldricson', 'roderic_vael', 'maerwynn_solmere', 'tomas_veyr'
];
if (!governanceCard || governanceCard.recordKind !== 'historical-biography'
  || governanceCard.visibility !== 'public'
  || JSON.stringify(governanceCard.entityIds) !== JSON.stringify(expectedGovernanceEntities)
  || governanceCard.stages || governanceCard.choices || governanceCard.dispatch) {
  fail('Volume LXXXIV must be one public, read-only historical Archive record linked to the existing cast.');
}
for (const entityId of expectedGovernanceEntities) {
  const character = chars.find((entry) => entry.id === entityId);
  if (!character || !(character.archiveRecordIds || []).includes('ext_1130')) {
    fail(`Volume LXXXIV dossier link missing or unknown: ${entityId}`);
  }
}
const polityIds = new Set(polities.map((polity) => polity.id));
const newAtlasCards = cards.filter((card) => /^ext_11(1[1-9]|2[0-9])$/.test(String(card.id)));
if (newAtlasCards.length !== 19) fail(`Expected 19 Living Atlas Archive records, found ${newAtlasCards.length}`);
for (const card of newAtlasCards) {
  for (const entityId of card.entityIds || []) {
    if (!characterIds.has(entityId)) fail(`Living Atlas Archive record ${card.id} references unknown character ${entityId}`);
  }
  for (const locationId of card.locationIds || []) {
    if (!settlementIds.has(locationId) && !polityIds.has(locationId)) {
      fail(`Living Atlas Archive record ${card.id} references unknown location or polity ${locationId}`);
    }
  }
}

 
// Architectural Atlas: existing locations only, with explicit physical boundaries.
const architecturalAtlas = civilizationDoc.architecturalAtlas || {};
const architecturalEntries = Array.isArray(architecturalAtlas.entries) ? architecturalAtlas.entries : [];
if (architecturalAtlas.schemaVersion !== 1 || architecturalEntries.length < 27) {
  fail(`Expected expanded schema-v1 Architectural Atlas with at least 27 profiles, found ${architecturalEntries.length}`);
}
const architecturalIds = new Set();
for (const profile of architecturalEntries) {
  if (!profile?.id || !profile?.name || !profile?.architecturalThesis || !profile?.visualIdentity) {
    fail('Architectural Atlas profile is missing its identity, thesis or visual language.');
  }
  if (architecturalIds.has(profile.id)) fail(`Duplicate architectural profile id: ${profile.id}`);
  architecturalIds.add(profile.id);
  if (!Array.isArray(profile.historicalLayers) || !profile.historicalLayers.length
    || !Array.isArray(profile.architecture) || !profile.architecture.length
    || !Array.isArray(profile.sourceReferences) || !profile.sourceReferences.length) {
    fail(`Architectural Atlas profile ${profile.id} lacks historical, structural or source detail.`);
  }
  if (profile.settlementId) {
    if (!settlementIds.has(profile.settlementId)) fail(`Architectural profile ${profile.id} references missing settlement ${profile.settlementId}`);
    const settlement = settlements.find((entry) => entry.id === profile.settlementId);
    if (settlement.architecturalProfileId !== profile.id) fail(`Settlement ${profile.settlementId} is not linked back to architectural profile ${profile.id}`);
  }
  for (const linkedId of profile.linkedSettlementIds || []) {
    if (!settlementIds.has(linkedId)) fail(`Architectural profile ${profile.id} links unknown settlement ${linkedId}`);
  }
}
for (const settlement of settlements) {
  if (settlement.architecturalProfileId && !architecturalIds.has(settlement.architecturalProfileId)) {
    fail(`Settlement ${settlement.id} references unknown architecture profile ${settlement.architecturalProfileId}`);
  }
}
const monolithProfile = architecturalEntries.find((entry) => entry.id === 'the_monolith');
const monolithSettlement = settlements.find((entry) => entry.id === 'the_monolith');
if (!monolithProfile || Number(monolithProfile.wallHeightFeet) !== 1000
  || Number(monolithProfile.defensiveLineMiles) !== 300
  || monolithProfile.wallBodyIsSolidIce !== true
  || monolithProfile.masonryCore !== false
  || !/solid glacial ice/i.test(String(monolithProfile.wallMaterial || ''))
  || !/1000-foot|1,000-foot|1,000 feet/i.test(String(monolithProfile.heightQualification || ''))) {
  fail('Monolith must be a 1,000-foot principal escarpment of solid glacial ice across the existing 300-mile defence line, without a masonry core.');
}
if (!monolithSettlement || !/1,000-foot|1000-foot/i.test(String(monolithSettlement.description || ''))
  || !/solid glacial ice/i.test(String(monolithSettlement.summary || ''))) {
  fail('Monolith settlement description is not synchronized with its solid-ice design.');
}

const landmarkProgramIds = [
  'blackthorne_keep', 'greybridge_bastion', 'hollow_crown_citadel', 'ordu_tengir',
  'silvercross', 'valedorn_city', 'falcrest', 'goldmere', 'krakens_reach',
  'the_monolith', 'lumenhold', 'quillspire', 'ironvale', 'rimegard',
  'island_of_exiles', 'iron_tide', 'solis_vane', 'saints_rest_abbey',
  'altai_bazar', 'aurevannis', 'thornhall', 'stags_leap',
];
if (landmarkProgramIds.length !== 22) fail('Expected 22 ten-axis flagship landmark charters.');
for (const profileId of landmarkProgramIds) {
  const profile = architecturalEntries.find((entry) => entry.id === profileId);
  const program = profile?.landmarkProgram;
  const decisions = program?.designDecisions || {};
  if (!program || program.schemaVersion !== 1 || program.status !== 'DESIGN_BLUEPRINT_READ_ONLY'
    || !program.signatureVisual || !program.historicalMeaning
    || !Array.isArray(program.qualityAxes) || program.qualityAxes.length !== 10
    || !String(program.implementationBoundary || '').includes('no save migration')) {
    fail(`Landmark profile ${profileId} is missing its read-only ten-axis design charter.`);
  }
  for (const key of ['ADD', 'DEEPEN', 'ADAPT', 'REJECT']) {
    if (!Array.isArray(decisions[key]) || !decisions[key].length) {
      fail(`Landmark profile ${profileId} must define non-empty ${key} decisions.`);
    }
  }
  if (!Array.isArray(program.existingGameplayHooks) || !program.existingGameplayHooks.length
    || !Array.isArray(program.canonGuardrails) || !program.canonGuardrails.length) {
    fail(`Landmark profile ${profileId} lacks existing gameplay hooks or canon guardrails.`);
  }
}
const linkedArchitecturalProfiles = architecturalEntries.filter((entry) => Boolean(entry.settlementId));
if (linkedArchitecturalProfiles.length !== 25) {
  fail(`Expected 25 settlement-linked architectural profiles, found ${linkedArchitecturalProfiles.length}`);
}
const greybridgeSettlement = settlements.find((entry) => entry.id === 'greybridge');
const greybridgeProfile = architecturalEntries.find((entry) => entry.id === 'greybridge_bastion');
if (!greybridgeSettlement || greybridgeSettlement.architecturalProfileId !== 'greybridge_bastion'
  || greybridgeProfile?.settlementId !== 'greybridge') {
  fail('Greybridge architectural folio must link to the existing Greybridge settlement.');
}
const monolithLandmarkProgram = architecturalEntries.find((entry) => entry.id === 'the_monolith')?.landmarkProgram;
const frontierResearch = monolithLandmarkProgram?.frontierResearch;
const frontierStatus = String(frontierResearch?.status || '');
const frontierContactStatus = String(frontierResearch?.contactStatus || '');
const frontierEcologicalStatus = String(frontierResearch?.ecologicalStatus || '');
const frontierDiscovery = frontierResearch?.campaignDiscovery || {};
const frontierStatusAllowed = [
  'UNVERIFIED_RESEARCH_DOSSIER',
  'DAY_1_UNVERIFIED_CAMPAIGN_DISCOVERY_ENABLED'
].includes(frontierStatus);
const frontierContactBounded = /no authenticated Aeskar contact is held in the Day-1 court record/i.test(frontierContactStatus)
  && /post-opening campaign may authenticate/i.test(frontierContactStatus);
const frontierEcologyBounded = /witnessed sightings and physical traces/i.test(frontierEcologicalStatus)
  && /not retroactively known to Day-1 characters/i.test(frontierEcologicalStatus);
const frontierCampaignBounded = frontierDiscovery.firstOfferDay === 24
  && frontierDiscovery.module === 'res://src/core/campaign_modules/story_northern_frontier.gd'
  && frontierDiscovery.data === 'res://data/northern_archipelago.json'
  && frontierDiscovery.saveField === 'northern_frontier'
  && /no new settlement, route, polity or pre-Day-1 character knowledge/i.test(String(frontierDiscovery.rule || ''));
if (!frontierResearch || !frontierStatusAllowed || !frontierContactBounded
  || !frontierEcologyBounded || !Array.isArray(frontierResearch.evidenceGates)
  || !frontierResearch.evidenceGates.length || !frontierCampaignBounded) {
  fail('Monolith northern research must remain Day-1 unverified, evidence-gated and restricted to the post-opening campaign.');
}

const bitterglassProfile = architecturalEntries.find((entry) => entry.id === 'bitterglass_custody_gallery');
if (!bitterglassProfile || bitterglassProfile.settlementId || (bitterglassProfile.linkedSettlementIds || []).length) {
  fail('Bitterglass Custody Gallery must remain an unmapped historical subsite inside the existing flooded mine.');
}
const corridorProfile = architecturalEntries.find((entry) => entry.id === 'northern_crown_corridor');
if (!corridorProfile || corridorProfile.settlementId || (corridorProfile.linkedSettlementIds || []).length < 5) {
  fail('Northern Crown Corridor must remain a schematic transport network linked only to existing settlement IDs.');
}

// Volume XCI retrospective biographies: public-safe dossier summaries, no runtime cast expansion.
const historicalBiographies = historicalBiographiesDoc || {};
const historicalDossiers = Array.isArray(historicalBiographies.dossiers) ? historicalBiographies.dossiers : [];
const historicalCollections = Array.isArray(historicalBiographies.collections) ? historicalBiographies.collections : [];
const historicalIds = new Set();
if (historicalBiographies.schemaVersion !== 1 || historicalDossiers.length !== 44 || historicalCollections.length !== 11
  || !String(historicalBiographies.timelineBoundary || '').includes('Campaign Day 1')) {
  fail('Volume XCI must contain 44 existing-character dossier summaries, 11 retrospective collections and a Day-1 cutoff.');
}
for (const collection of historicalCollections) {
  if (!collection?.id || !collection?.title || historicalIds.has(collection.id)) fail('Historical biography collection IDs must be present and unique.');
  historicalIds.add(collection.id);
  for (const characterId of collection.characterIds || []) {
    if (!characterIds.has(characterId)) fail(`Historical collection ${collection.id} references unknown character ${characterId}`);
  }
  for (const locationId of collection.locationIds || []) {
    if (!settlementIds.has(locationId)) fail(`Historical collection ${collection.id} references unknown settlement ${locationId}`);
  }
}
const historicalDossierIds = new Set();
for (const dossier of historicalDossiers) {
  if (!dossier?.characterId || !characterIds.has(dossier.characterId) || historicalDossierIds.has(dossier.characterId)) {
    fail(`Historical dossier references an unknown or duplicate character: ${dossier?.characterId}`);
  }
  historicalDossierIds.add(dossier.characterId);
  if (!String(dossier.publicBiography || '').trim() || !String(dossier.archiveRecordId || '').trim()) {
    fail(`Historical dossier ${dossier.characterId} is missing its public biography or Archive link.`);
  }
  if (!Array.isArray(dossier.collectionIds) || !dossier.collectionIds.length
    || dossier.collectionIds.some((collectionId) => !historicalIds.has(collectionId))) {
    fail(`Historical dossier ${dossier.characterId} is not linked to a known past-history collection.`);
  }
  const character = chars.find((entry) => entry.id === dossier.characterId);
  if (!(character.archiveRecordIds || []).includes('ext_1137')) {
    fail(`Volume XCI Archive link missing from existing dossier: ${dossier.characterId}`);
  }
}
const architectureBiographyCard = cards.find((card) => String(card.id) === 'ext_1137');
const expectedBiographyEntities = [...historicalDossierIds];
if (!architectureBiographyCard || architectureBiographyCard.recordKind !== 'historical-biography'
  || architectureBiographyCard.visibility !== 'public'
  || JSON.stringify(architectureBiographyCard.entityIds) !== JSON.stringify(expectedBiographyEntities)
  || architectureBiographyCard.stages || architectureBiographyCard.choices || architectureBiographyCard.dispatch) {
  fail('Volume XCI must be one public, read-only Archive record linked to exactly the 44 existing dossier characters.');
}
for (const locationId of architectureBiographyCard.locationIds || []) {
  if (!settlementIds.has(locationId)) fail(`Volume XCI Archive record references unknown mapped location ${locationId}`);
}
const requiredCompanionOwners = ['eldar_garamov', 'serella_garamov', 'togrul_garamov', 'darian_garamov'];
const companionOwnerIds = new Set();
const companionIds = new Set();
for (const owner of familyOwners) {
  if (!characterIds.has(owner.characterId)) fail(`Family companion owner is not a registered character: ${owner.characterId}`);
  if (companionOwnerIds.has(owner.characterId)) fail(`Duplicate family companion owner: ${owner.characterId}`);
  companionOwnerIds.add(owner.characterId);
  for (const companion of owner.companions || []) {
    if (!companion.id || !companion.name || !companion.species || !companion.care) fail(`Incomplete animal companion record for ${owner.characterId}`);
    if (companionIds.has(companion.id)) fail(`Duplicate family companion id: ${companion.id}`);
    companionIds.add(companion.id);
  }
}
for (const ownerId of requiredCompanionOwners) {
  if (!companionOwnerIds.has(ownerId)) fail(`Family companion register missing required House Garamov member: ${ownerId}`);
}
if (!companionIds.has('vargan') || !companionIds.has('mortuus')) fail('Eldar companion invariants Mortuus and Vargan must remain registered.');

const garamovSiblings = [
  ['serella_garamov', 1, 36], ['eldar_garamov', 2, 32], ['banu_garamov', 3, 31],
  ['gunay_garamov', 4, 30], ['damir_garamov', 5, 29], ['togrul_garamov', 6, 28],
  ['zarifa_garamov', 7, 27], ['rashad_garamov', 8, 26], ['nargiz_garamov', 9, 25],
  ['shabnam_garamov', 10, 24], ['farid_garamov', 11, 23], ['gamar_garamov', 12, 22]
];
const expectedFamilyIds = new Set(garamovSiblings.map(([id]) => id));
const familyArchive = cards.find((card) => card.id === 'ext_1153');
if (Number(charsDoc.count) !== 143 || !familyArchive || familyArchive.recordKind !== 'curated-family-record'
  || familyArchive.visibility !== 'public' || JSON.stringify(familyArchive.entityIds) !== JSON.stringify(garamovSiblings.map(([id]) => id))) {
  fail('House Garamov must register exactly twelve children and one public family Archive record ext_1153.');
}
for (const [id, order, age] of garamovSiblings) {
  const character = chars.find((entry) => entry.id === id);
  if (!character || character.familyId !== 'roderan_elira_children' || Number(character.familyOrder) !== order
    || Number(character.age) !== age || JSON.stringify(character.familyParents) !== JSON.stringify(['Roderan Garamov', 'Elira Garamov'])) {
    fail(`House Garamov sibling order, age or parent register is inconsistent: ${id}`);
  }
  if (!character.name || typeof character.biography !== 'string' || !character.biography.trim()) {
    fail(`House Garamov sibling dossier identity is incomplete: ${id}`);
  }
  if (!['serella_garamov', 'eldar_garamov', 'togrul_garamov'].includes(id) && (typeof character.summary !== 'string' || !character.summary.trim()
    || !Array.isArray(character.traits) || !character.traits.length)) {
    fail(`New House Garamov sibling dossier summary or traits are incomplete: ${id}`);
  }
  const location = settlements.find((entry) => entry.id === character.locationId);
  if (!location || !(location.presentCharacters || []).includes(id)) {
    fail(`House Garamov sibling ${id} is not present in its Day-1 location register.`);
  }
  const personalCard = cards.find((card) => card.id === character.primaryArchiveRecordId);
  if (!personalCard || !(personalCard.entityIds || []).includes(id) || !(character.archiveRecordIds || []).includes('ext_1153')) {
    fail(`House Garamov sibling ${id} lacks its individual and family Archive links.`);
  }
}
const profileById = new Map((narrativeProfilesDoc.profiles || []).map((profile) => [profile.characterId, profile]));
for (const id of expectedFamilyIds) {
  const profile = profileById.get(id);
  if (!profile || !profile.publicMandate || !profile.independentPriority || !profile.visiblePressure || !profile.decisionApproach) {
    fail(`House Garamov sibling ${id} lacks a complete public narrative profile.`);
  }
}
if (Number(narrativeProfilesDoc.profileCount) !== (narrativeProfilesDoc.profiles || []).length
  || (narrativeProfilesDoc.profiles || []).length !== 86) {
  fail('Character narrative profile count must be synchronized at 86.');
}
const gunay = chars.find((entry) => entry.id === 'gunay_garamov');
if (!/permanent paralysis/i.test(String(gunay?.biography || '')) || /miracle|supernatural/i.test(String(gunay?.biography || ''))) {
  fail('Gunay must retain her grounded Frostgate spinal injury and self-directed mobility canon.');
}
if (chars.find((entry) => entry.id === 'togrul_garamov')?.stats?.peakHuman === true) {
  fail("Toğrul cannot inherit Eldar's singular peak-human marker.");
}

// Verify every Eldar-facing stat uses the 99/100 human ceiling
const eldar = chars.find((c) => c.id === 'eldar_garamov' || /eldar garamov/i.test(c.name || ''));
if (!eldar) fail('Eldar Garamov missing from characters.json');
const expectedStatKeys = ['honour', 'command', 'diplomacy', 'intrigue', 'stewardship', 'martial', 'resolve'];
const expectedPeakCanonKeys = [
  'honour', 'intelligence', 'strategicIntelligence', 'courage', 'strength', 'speed',
  'endurance', 'combatMastery', 'tacticalJudgement', 'memory', 'composure', 'willpower',
  'discipline', 'leadership', 'charisma', 'authority', 'resolve', 'reputation'
];

if (eldar.stats?.peakHuman !== true) fail('Eldar Garamov stats.peakHuman must remain true.');

function assertEldarNinetyNine(groupName, keys) {
  const values = eldar[groupName] || {};
  for (const key of keys) {
    if (Number(values[key]) !== 99) {
      fail(`Eldar Garamov canon violation: ${groupName}.${key} = ${values[key]} (must be 99)`);
    }
  }
}

assertEldarNinetyNine('stats', expectedStatKeys);
assertEldarNinetyNine('peakCanon', expectedPeakCanonKeys);
assertEldarNinetyNine('dossierStats', [...expectedStatKeys, 'intelligence']);

// Evidence-calibrated editorial aptitude data: complete, bounded, and kept out of campaign simulation.
const aptitudeKeys = ['honour', 'command', 'martial', 'intelligence', 'diplomacy', 'intrigue', 'stewardship', 'resolve'];
const aptitudeMethod = charsDoc.dossierStatMethodology;
if (!aptitudeMethod?.attributes?.intelligence?.measures || !/reasoning/.test(aptitudeMethod.attributes.intelligence.measures)) fail('Character dossier methodology must define Intelligence as a cognitive aptitude.');
if (aptitudeMethod?.schemaVersion !== 3 || Number(aptitudeMethod.assessmentVersion) !== 3 || !String(aptitudeMethod.status || '').includes('not campaign-simulation inputs')) {
  fail('Character dossier aptitude methodology must be versioned and explicitly non-simulation.');
}
for (const character of chars) {
  if (character.dossierStatsReassessmentVersion !== 3) fail(`Character ${character.id} was not included in the full v3 eight-aptitude reassessment.`);
  if (!character.dossierStats || !character.dossierStatsRationales) fail(`Character ${character.id} is missing its aptitude profile or explanations.`);
  if (character.stats && Object.prototype.hasOwnProperty.call(character.stats, 'intelligence')) fail(`Character ${character.id} must keep Intelligence in dossierStats only, not campaign runtime stats.`);
  if (Object.keys(character.dossierStats).length !== aptitudeKeys.length || Object.keys(character.dossierStatsRationales).length !== aptitudeKeys.length) fail(`Character ${character.id} must have exactly eight aptitude scores and explanations.`);
  if (!['source-backed', 'authored-development', 'identity-and-office-only'].includes(character.dossierStatsEvidenceClass)) {
    fail(`Character ${character.id} has no valid aptitude evidence class.`);
  }
  for (const key of aptitudeKeys) {
    const value = Number(character.dossierStats[key]);
    const rationale = String(character.dossierStatsRationales[key] || '');
    if (!Number.isInteger(value) || value < 0 || value > 99) fail(`Character ${character.id} has an invalid ${key} aptitude score: ${character.dossierStats[key]}.`);
    if (rationale.length < 150 || !rationale.startsWith(`${value}/100`)) fail(`Character ${character.id} needs a score-matched ${key} explanation.`);
    for (const marker of ['Subject:', 'Measure:', 'Evidence:', 'Why:', 'Confidence:']) {
      if (!rationale.includes(marker)) fail(`Character ${character.id} has an incomplete ${key} evidence explanation (missing ${marker}).`);
    }
    if (!rationale.includes(`Subject: ${character.name}.`)) fail(`Character ${character.id} has a non-specific ${key} explanation.`);
    if (character.dossierStatsEvidenceClass === 'identity-and-office-only' && (value !== 50 || !rationale.includes('unassessed baseline'))) {
      fail(`Identity-and-office-only character ${character.id} must retain a transparent unassessed 50/100 baseline.`);
    }
  }
}



if (!String(charsDoc.eldarCanon || '').includes('99/100')) {
  fail('characters.json eldarCanon must describe Eldar at 99/100.');
}

// Verify world raster maps exist
for (const mapFile of ['heightmap.png', 'polity_map.png', 'river_map.png']) {
  const full = path.join(WORLD_DIR, mapFile);
  if (!fs.existsSync(full) || fs.statSync(full).size < 1024) {
    fail(`Missing or empty world raster: black_warrant_godot/world/${mapFile}`);
  }
}

// Audit every asset path referenced across all 4 JSON files
const missing = [];
const browserLegacyRefs = [];
for (const fileName of ['characters.json', 'locations.json', 'story_cards.json', 'songs.json']) {
  const raw = fs.readFileSync(path.join(DATA_DIR, fileName), 'utf8');
  for (const m of raw.matchAll(/"(assets\/[^"]+)"/g)) {
    const rel = m[1];
    if (/^assets\/(showcase|map-plates|sprites)\//.test(rel)) {
      browserLegacyRefs.push(`${fileName}:${rel}`);
    }
    if (!fs.existsSync(path.join(ROOT, rel))) {
      missing.push(`${fileName}:${rel}`);
    }
  }
}

if (missing.length > 0) {
  fail(`Missing ${missing.length} asset(s) referenced by Godot Vault: ${missing.slice(0, 8).join(', ')}`);
}
if (browserLegacyRefs.length > 0) {
  console.warn(`! Note: ${browserLegacyRefs.length} Vault reference(s) point to browser-legacy asset dirs: ${browserLegacyRefs.slice(0, 8).join(', ')}`);
}

// Protect 240 canonical JPG artworks (recursive walk inside assets/art/)
function countJpgs(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) total += countJpgs(p);
    else if (/\.(jpe?g)$/i.test(ent.name)) total += 1;
  }
  return total;
}
const jpgCount = countJpgs(path.join(ROOT, 'assets', 'art'));
if (jpgCount < 240) {
  fail(`Canonical artwork protection breach: found ${jpgCount} JPGs in assets/art/ (expected >= 240)`);
}

console.log(
  `✓ Godot Vault verified: ${chars.length + northernCharacters.length} runtime chars (${chars.length} base + ${northernCharacters.length} northern), ${settlements.length} settlements, ${polities.length} polities, ${cards.length + northernCards.length} runtime Archive records (${cards.length} base + ${northernCards.length} northern), ${tracks.length} MP3s, ${realms.length} realm almanac entries, ${cultureRealms.length} civilization entries, ${riverCount} named river systems, ${companionIds.size} family animals, ${jpgCount} canonical JPGs.`
);

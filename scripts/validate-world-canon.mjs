import crypto from "node:crypto";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { STORY_CARDS, POLITIES, CANON_CHARACTERS, CANON_SETTLEMENTS, CANON_EXTENDED_STORY_CARD_COUNT, CANON_TOTAL_STORY_CARD_COUNT } from "../game/canon-data.js";
import { DYNASTIES_AND_HOUSES, POLITICAL_ARCHIVE_CARDS } from "../game/political-registry.js";
import { EVELYNE_MARCELL_STORYCARD_ONLY } from "../game/blackthorne-court-cast.js";
import { ALL_COGNITIVE_NPCS } from "../game/npc-dossiers.js";
import { getAuthoritativeCharacter, SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY } from "../game/npc-dossiers.js";
import { DEEP_REACH_LAYERS, DEEP_REACH_WORK_ORGANIZATIONS, DEEP_REACH_CAMPAIGN_ARCS, KORVIN_VARGA_CHARACTER, createInitialDeepReachState, validateDeepReachState } from "../game/deep-reach.js";
import { AUTONOMOUS_AGENT_PROFILES } from "../game/living-realm.js";
import { INDEPENDENT_CAST_4 } from "../game/independent-cast.js";
import { GREY_PENNON_COMPANY } from "../game/independent-companies.js";
import { GAZETTEER_LOCATIONS, GAZETTEER_ROUTES } from "../game/world-gazetteer.js";
import { getDefaultExpandedWorld, validateStrategicLocationGeography } from "../game/world-expansion.js";
import { HISTORICAL_CAMPAIGN_REGISTER } from "../game/war-campaigns.js";
import { GARAMOV_SECOND_FOUNDING_CANON, GARAMOV_SECOND_FOUNDING_TIMELINE, GARAMOV_SECOND_FOUNDING_AI_CONTEXT, GARAMOV_DAY_ONE_PHASE_ONE_ROSTER, GARAMOV_DAY_ONE_PHASE_TWO_ROSTER, GARAMOV_RECKONING_LEDGER, GARAMOV_NAME_DISAMBIGUATION } from "../game/garamov-second-founding-canon.js";
import { CAMPAIGN_EVENT_TEMPLATES } from "../game/campaign-event-engine.js";
import { VANE_GARAMOV_CHARACTER } from "../game/persistent-npc-memory.js";
import { sampleEdgeCurve } from "../game/province-graph.js";
import { ALDRIC_III_CANON } from "../game/aldric-iii-canon.js";
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  MAJOR_RIVERS,
  sampleWorldElevation,
  isLandCoordinate,
  resolveOuterPolityIdAt,
  resolvePolityIdAt,
  getCalibratedPolityVisualPoles
} from "../game/world-scale-manifest.js";

const read = p => fs.readFileSync(p, "utf8");
const fail = m => { console.error("CANON VALIDATION FAILED: " + m); process.exit(1); };
const pass = m => console.log("✓ " + m);

const aldricRecord = CANON_CHARACTERS.find(item => item.id === "aldric_iii");
if (!aldricRecord || aldricRecord.deceased !== true) fail("Aldric III must remain the deceased historical monarch.");
if (ALDRIC_III_CANON.chronology.ageAtAccession !== 25 || ALDRIC_III_CANON.chronology.ageAtDeath !== 55 || ALDRIC_III_CANON.reign.durationYears !== 30) fail("Aldric III's thirty-year reign must remain age 25–55.");
if (ALDRIC_III_CANON.reign.recognitionThreshold !== 4 || ALDRIC_III_CANON.reign.electorCount !== 7) fail("Aldric III's reign record must preserve the four-of-seven recognition rule.");
if (ALDRIC_III_CANON.reign.phases.length !== 5 || ALDRIC_III_CANON.reign.phases[0].regnalYearStart !== 1 || ALDRIC_III_CANON.reign.phases.at(-1).regnalYearEnd !== 30) fail("Aldric III's reign phases must cover regnal years 1–30.");
if (aldricRecord.biography !== ALDRIC_III_CANON.biography || aldricRecord.reignRecord !== ALDRIC_III_CANON.reign || aldricRecord.historicalRelationships !== ALDRIC_III_CANON.relationships) fail("Aldric III's structured biography must be attached to the canonical game character record.");
if (ALDRIC_III_CANON.campaignIntegration.historicalMemoryOnly !== true || ALDRIC_III_CANON.campaignIntegration.activeCampaignNpc !== false) fail("Aldric III must remain a memory-only deceased historical character.");
if (!ALDRIC_III_CANON.chronology.openingBoundary.includes("has not received physical confirmation")) fail("Aldric III's death must retain the Day 1 courier knowledge boundary.");
if (ALDRIC_III_CANON.documentaryMysteries.find(item => item.id === "crimson_letter")?.status !== "sealed_unrevealed") fail("The Crimson-Sealed Letter contents must remain undisclosed.");
const aldricEldarRelation = ALDRIC_III_CANON.relationships.find(item => item.id === "eldar_garamov");
if (!aldricEldarRelation || !/No personal meeting/i.test(aldricEldarRelation.dynamic)) fail("Aldric–Eldar personal meeting must remain unestablished.");
const aldricVoiceSource = read("game/npc-dossiers.js");
if (!aldricVoiceSource.includes("Memory of the Last Lion") || !aldricVoiceSource.includes("Deceased historical monarch; never a living campaign participant.")) fail("Aldric III's historical voice must remain explicitly memory-only.");
const aldricArchiveSource = read("archive-experience.js");
if (!aldricArchiveSource.includes("record.biography?.summary") || !aldricArchiveSource.includes("record.reignRecord")) fail("The archive dossier must expose Aldric III's biography and reign record.");
const aldricServiceWorker = read("sw.js");
if (!aldricServiceWorker.includes("bw-artisan-v6.24.1") || !aldricServiceWorker.includes("./game/aldric-iii-canon.js")) fail("The service worker must precache the Aldric canon module under a refreshed cache version.");
pass("Aldric III thirty-year lifetime, memory-only game integration, courier boundary and sealed-letter invariants verified.");

const redThawRecord = HISTORICAL_CAMPAIGN_REGISTER.find(item => item.id === "historical_red_thaw_frostgate");
if (!redThawRecord || redThawRecord.status !== "completed_pre_campaign") fail("Red Thaw must remain a completed pre-campaign historical record");
const redThawOutcome = redThawRecord.outcome;
if (redThawOutcome.enemyInitialStrength !== 14000 || redThawOutcome.enemyKilled + redThawOutcome.enemySurrendered !== redThawOutcome.enemyInitialStrength) fail("Red Thaw enemy return must reconcile to the 14,000-person coalition");
if (redThawOutcome.blackBannerMobilized !== 650 || redThawOutcome.blackBannerKilled + redThawOutcome.blackBannerWounded + redThawOutcome.blackBannerNoKilledOrWoundedEntry !== 650) fail("Red Thaw Banner casualty return must reconcile to 650 mobilized Bannermen");
if (redThawOutcome.domainDefendersMobilized !== 400 || redThawOutcome.domainDefendersKilled + redThawOutcome.domainDefendersNotRecordedKilled !== 400) fail("Red Thaw Domain-defender return must reconcile to 400 deployed defenders");
if (redThawRecord.domainDefenderComposition.total !== 400 || redThawRecord.domainDefenderComposition.wardensAndBoundaryPatrols !== 270 || redThawRecord.domainDefenderComposition.fortGarrison !== 130) fail("Red Thaw Domain-defender composition must remain 270 Wardens/boundary + 130 fort garrison");
if (redThawRecord.casualtyAccounting?.status !== "provisional_estimate" || redThawOutcome.domainWounded !== null || redThawOutcome.civilianCasualties !== null) fail("Red Thaw casualty estimates must remain provisional and unknown totals must remain null");
if (redThawRecord.deepReachOperation?.name !== "Frost-Ledger Closure" || redThawRecord.deepReachOperation.commander !== "Korvin Varga" || !/External Deep Reach/.test(redThawRecord.deepReachOperation.scope)) fail("Korvin Varga's external Frost-Ledger Closure operation is missing or over-scoped");
const redThawCorpus = [
  read("manuscript/eldar-garamov/red-thaw-of-frostgate.md"),
  read("manuscript/eldar-garamov/the-making-of-the-unconquered.md"),
  read("ELDAR_GARAMOV_CANON.md"),
  read("WORLD_ATLAS_SEVEN_EMPIRES.md"),
  read("docs/ELDAR_GARAMOV_HISTORICAL_BIOGRAPHY.md"),
  read("docs/ELDAR_GARAMOV_NAMED_ADVERSARIES.md"),
  read("docs/ELDAR_GARAMOV_POLITICAL_LEGACY.md"),
  read("game/chronicle-book.js"),
  read("game/eldar-sovereign-canon.js"),
  read("game/political-registry.js"),
  read("game/world-gazetteer.js"),
  read("game/ui/world-chronicle.js")
].join("\n");
if (redThawCorpus.includes("King Orsovan") || redThawCorpus.includes("Orsovan") || redThawCorpus.includes("king_orsovan")) fail("Superseded Orsovan antagonist remains in the Red Thaw canon");
if (!redThawCorpus.includes("Arveth II") || !redThawCorpus.includes("King Rovan III")) fail("Red Thaw must distinguish deposed King Arveth II from reigning King Rovan III");
if (!redThawCorpus.includes("Frost-Ledger Closure") || !redThawCorpus.includes("Korvin Varga")) fail("Red Thaw's Korvin Varga / Frost-Ledger Closure narrative is missing");
if (!redThawCorpus.includes("no registered entrance inside the surveyed Domain")) fail("Deep Reach must retain its no-registered-Domain-entrance constraint");
if (!redThawCorpus.includes("King Rovan III") || !redThawCorpus.includes("Campaign Day 1")) fail("Rovan III's established royal title or campaign-opening chronology has been altered");
pass("Age-25 Arveth II Red Thaw, Second Compact, external Deep Reach operation and provisional force/casualty reconciliations are enforced");
if (GARAMOV_SECOND_FOUNDING_TIMELINE.length !== 11) fail("Second Founding timeline must contain eleven binding historical events");
const roderanExecutionRecord = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === "roderan_execution_elira_capture");
const roderanExecutionText = [roderanExecutionRecord?.summary || "", ...(roderanExecutionRecord?.facts || [])].join(" ");
if (!roderanExecutionText.includes("King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan’s public execution") || !roderanExecutionText.includes("Frostgate Outer Hall") || !roderanExecutionText.includes("flagstones")) fail("Roderan’s age-15 execution must preserve the joint Arveth II / Bastian Harrow truce-flag betrayal at Frostgate Outer Hall");
const eliraDeathRecord = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === "elira_death_in_custody");
if (!eliraDeathRecord || !/remaining Arveth loyalists/.test(eliraDeathRecord.summary) || !/transfer ordered by Bastian Harrow/.test(eliraDeathRecord.summary) || !/resistance agents came close to locating her/.test(eliraDeathRecord.summary)) fail("Elira’s age-27 killing must preserve Harrow’s transfer order, the loyalist perpetrators and the approach of resistance agents");
if (!GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("King Arveth II and Lord Marshal Bastian Harrow jointly betrayed safe conduct under a truce flag and ordered Roderan’s public execution") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("unnamed Bitterglass Custody Warden") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("directly tied to Elira’s prison death at age 27") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("potential witness/target linking Harrow to the murder")) fail("Runtime AI context must preserve joint Roderan execution responsibility and the unnamed Warden’s plan-defined link to Elira’s prison death");
const roderanExecutionDocuments = [read("ELDAR_GARAMOV_CANON.md"), read("docs/GARAMOV_SECOND_FOUNDING_CANON.md"), read("WORLD_ATLAS_SEVEN_EMPIRES.md"), read("game/chronicle-book.js")].join(" ");
if (!/King Arveth II/.test(roderanExecutionDocuments) || !/Lord Marshal Bastian Harrow/.test(roderanExecutionDocuments) || !/jointly betrayed safe conduct under a truce flag/.test(roderanExecutionDocuments) || !/Frostgate Outer Hall/.test(roderanExecutionDocuments) || !/flagstones/i.test(roderanExecutionDocuments)) fail("Core canon, atlas and chronicle must preserve the joint Arveth II / Bastian Harrow truce-flag execution at Frostgate Outer Hall");
const keepRecoveryRecord = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === "blackthorne_recovery");
const aliyaFatherRescueRecord = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === "aliya_father_rescue");
if (!keepRecoveryRecord || !/Othric Marrowe/.test(keepRecoveryRecord.facts.join(" ")) || !/Serad Veyl/.test(keepRecoveryRecord.facts.join(" ")) || !/inner bailey/.test(keepRecoveryRecord.facts.join(" ")) || !/lawfully executed(?: him)? under the First Compact/.test(keepRecoveryRecord.facts.join(" "))) fail("Age-20 Blackthorne occupation outcomes and lawful restoration sequence are incomplete");
if (!aliyaFatherRescueRecord || aliyaFatherRescueRecord.age !== null || aliyaFatherRescueRecord.ageRange?.from !== 27 || aliyaFatherRescueRecord.ageRange?.to !== 29 || !/thirty-six-hour/.test(aliyaFatherRescueRecord.summary) || !/two existing Black Banner companies/.test(aliyaFatherRescueRecord.summary) || !/neither ransom nor political tribute/.test(aliyaFatherRescueRecord.summary)) fail("Aliya's father's rescue must preserve the 27–29 age range, two existing companies and no-ransom/no-tribute condition");
if (GARAMOV_SECOND_FOUNDING_CANON.timeline.execution !== 15 || GARAMOV_SECOND_FOUNDING_CANON.timeline.frostgateRelief !== 18 || GARAMOV_SECOND_FOUNDING_CANON.timeline.blackthorneRecovery !== 20 || GARAMOV_SECOND_FOUNDING_CANON.timeline.blackBannerFounding !== 21 || GARAMOV_SECOND_FOUNDING_CANON.timeline.redThawAndSecondCompact !== 25 || GARAMOV_SECOND_FOUNDING_CANON.timeline.eliraDeath !== 27 || GARAMOV_SECOND_FOUNDING_CANON.timeline.campaignStart !== 32) fail("Second Founding chronology anchors are inconsistent");
if (GARAMOV_SECOND_FOUNDING_CANON.eldar.age20 !== "Retook Blackthorne Keep and began de facto provisional administration as Provisional Warden.") fail("Eldar age-20 authority must be provisional and non-hereditary");
const othricReckoning = GARAMOV_RECKONING_LEDGER.deadBeforeCampaign.find(item => item.name === "Commander Othric Marrowe");
const seradReckoning = GARAMOV_RECKONING_LEDGER.deadBeforeCampaign.find(item => item.name === "Provost Serad Veyl");
if (!/age 20/.test(othricReckoning?.status || "") || !/single combat/.test(othricReckoning?.status || "") || !/inner bailey/.test(othricReckoning?.status || "")) fail("Othric Marrowe's age-20 single-combat outcome is missing");
if (!/age 20/.test(seradReckoning?.status || "") || !/captured alive/.test(seradReckoning?.status || "") || !/tried publicly/.test(seradReckoning?.status || "") || !/lawfully executed under the First Compact/.test(seradReckoning?.status || "")) fail("Serad Veyl's age-20 public trial and lawful execution are missing");
if (!GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("two existing Banner companies") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("thirty-six-hour") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("neither ransom nor political tribute") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("unnamed Bitterglass Custody Warden") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("directly tied to Elira’s prison death at age 27") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("potential witness/target linking Harrow to the murder") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("specific acts, knowledge and testimony remain unresolved")) fail("Aliya rescue and the unnamed Warden’s plan-defined link to Elira’s prison death must reach runtime AI without inventing guilt or identity");
if (!GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("Roderan") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("Field Names Ledger") || !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("Second Garamov Compact")) fail("Second Founding AI context is incomplete");

if (GARAMOV_SECOND_FOUNDING_CANON.togrulAges?.roderanExecution !== 11 ||
    GARAMOV_SECOND_FOUNDING_CANON.togrulAges?.blackthorneRecovery !== 16 ||
    GARAMOV_SECOND_FOUNDING_CANON.togrulAges?.widowNotch !== 20 ||
    GARAMOV_SECOND_FOUNDING_CANON.togrulAges?.redThaw !== 21 ||
    GARAMOV_SECOND_FOUNDING_CANON.togrulAges?.eliraDeath !== 23 ||
    GARAMOV_SECOND_FOUNDING_CANON.togrulAges?.campaignStart !== 28) fail("Toğrul's six Second Founding age anchors are inconsistent");
if (GARAMOV_RECKONING_LEDGER.totals.dead !== 3 || GARAMOV_RECKONING_LEDGER.deadBeforeCampaign.length !== 3 ||
    GARAMOV_RECKONING_LEDGER.totals.alive !== 2 || GARAMOV_RECKONING_LEDGER.aliveAtRimegardOnCampaignDay1.length !== 2) fail("Cold, Absolute Dominance reckoning must remain exactly three dead and two alive in Rimegard");
if (!GARAMOV_RECKONING_LEDGER.deadBeforeCampaign.some(item => item.name === "King Arveth II") ||
    !GARAMOV_RECKONING_LEDGER.aliveAtRimegardOnCampaignDay1.some(item => item.name === "Lord Marshal Bastian Harrow") ||
    !GARAMOV_RECKONING_LEDGER.aliveAtRimegardOnCampaignDay1.some(item => item.name === "The Bitterglass Custody Warden" && /concealed within Bastian Harrow’s Rimegard retinue/.test(item.status) && /directly tied to Elira’s prison death at age 27/.test(item.status) && /potential witness\/target linking Harrow to the murder/.test(item.status))) fail("Reckoning ledger identities, unnamed Warden’s direct link or Day-1 survivors are missing");
if (!GARAMOV_RECKONING_LEDGER.rules.some(rule => rule.includes("Kingslayer")) ||
    !GARAMOV_SECOND_FOUNDING_AI_CONTEXT.includes("Kingslayer is hostile propaganda")) fail("Kingslayer must remain hostile propaganda, not an official identity");
if (GARAMOV_NAME_DISAMBIGUATION.length < 3 || !GARAMOV_NAME_DISAMBIGUATION.some(item => item.first === "Master Odran Voss" && item.second === "Lord Chancellor Odran Vaust") ||
    !GARAMOV_NAME_DISAMBIGUATION.some(item => item.first === "Halric Sorne" && item.second === "Commander Halric Voss") ||
    !GARAMOV_NAME_DISAMBIGUATION.some(item => item.first === "Korvin Varga" && item.second === "Master Corvin Steelwright")) fail("Required name-disambiguation ledger is incomplete");
const eliraCustodyRecord = GARAMOV_SECOND_FOUNDING_TIMELINE.find(item => item.id === "elira_field_names_captivity");
const eliraCustodyCorpus = [eliraCustodyRecord?.summary, ...(eliraCustodyRecord?.facts || []), GARAMOV_SECOND_FOUNDING_AI_CONTEXT].join(" ");
if (!eliraCustodyCorpus.includes("Bitterglass House of Custody") || !eliraCustodyCorpus.includes("walled-off upper stone gallery") || !eliraCustodyCorpus.includes("Bitterglass Mine") || !eliraCustodyCorpus.includes("copies of erased Compact clauses") || !eliraCustodyCorpus.includes("not a separate settlement, map pin")) fail("Elira's Bitterglass custody geography and physical document-transfer chain must remain canonical without creating a mapped settlement or entrance");
const requiredKeepRoster = [...GARAMOV_DAY_ONE_PHASE_ONE_ROSTER, ...GARAMOV_DAY_ONE_PHASE_TWO_ROSTER];
const keepRoster = CANON_SETTLEMENTS.find(item => item.id === "blackthorne_keep")?.presentCharacters || [];
if (GARAMOV_DAY_ONE_PHASE_ONE_ROSTER.length !== 17 || GARAMOV_DAY_ONE_PHASE_TWO_ROSTER.length !== 23 ||
    requiredKeepRoster.length !== 40 || new Set(requiredKeepRoster).size !== 40 ||
    keepRoster.length !== 40 || new Set(keepRoster).size !== 40 ||
    requiredKeepRoster.some(id => !keepRoster.includes(id)) || keepRoster.some(id => !requiredKeepRoster.includes(id))) fail("Day-1 Blackthorne Keep roster must be exactly 17 Phase 1 + 23 Phase 2 = 40 unique canonical people");
const canonicalCharacterIds = new Set([...CANON_CHARACTERS.map(person => person.id), VANE_GARAMOV_CHARACTER.id, EVELYNE_MARCELL_STORYCARD_ONLY.id]);
if (requiredKeepRoster.some(id => !canonicalCharacterIds.has(id))) fail("Day-1 Keep roster contains a non-canonical character record");
if (keepRoster.includes("harlan_wycliffe") || keepRoster.includes("korvin_varga")) fail("Harlan Wycliffe and Korvin Varga must remain off the 40-person Keep roster");
const harlanWycliffe = CANON_CHARACTERS.find(person => person.id === "harlan_wycliffe");
const exchangeYard = GAZETTEER_LOCATIONS.find(location => location.id === "frostgate_outer_hall");
if (harlanWycliffe?.locationId !== "frostgate_outer_hall" || !exchangeYard?.isOutsideBoundary || exchangeYard?.isDomainInterior) fail("Harlan Wycliffe must be stationed at the existing external Frostgate Exchange Yard");
const locationBaselines = {
  frostgate_outer_hall:[280,40], ironvein:[2900,90], grimwater:[2200,60],
  pinefall:[920,20], wolfcross:[740,20], whitebarrow:[1080,25]
};
for (const [id,baseline] of Object.entries(locationBaselines)) {
  const location = GAZETTEER_LOCATIONS.find(item => item.id === id);
  if (!location || location.population !== baseline[0] || location.garrison !== baseline[1]) fail("Second Founding site population/garrison baseline changed: " + id);
}
if (GAZETTEER_LOCATIONS.some(item => item.id === "longdark" || item.id === "gatewatch")) fail("Longdark and Gatewatch are localities/watch landmarks, not additional settlements or map pins");
const requiredLocationEventKeys = [
  "garamov_ironvein_coldflame","garamov_grimwater_sluice","garamov_crowglass_smugglers_blaze",
  "garamov_frostgate_embargo_gambit","garamov_whitebarrow_restitution_envoy"
];
if (requiredLocationEventKeys.some(key => !CAMPAIGN_EVENT_TEMPLATES.some(template => template.key === key))) fail("One or more of the five elevated Domain location dilemmas is missing from the live event engine");
pass("Second Founding chronology, Toğrul ages, the 3/2 reckoning, name ledger, 40-person roster, external Harlan posting, unchanged location baselines and all five location dilemmas are enforced");


const cards = STORY_CARDS;
if (STORY_CARDS.length !== 10 || CANON_EXTENDED_STORY_CARD_COUNT !== 1015 || CANON_TOTAL_STORY_CARD_COUNT !== 1025) fail("Story Card architecture/counts must remain 10 Core + 1,015 Extended = 1,025 total");
const eldar = (await import('../game/canon-data.js')).CANON_CHARACTERS.find(c => c.id === 'eldar_garamov');
if (!eldar) fail('Missing canonical Eldar Garamov character');
for (const [key, value] of Object.entries(ELDAR_PEAK_HUMAN_ATTRIBUTES)) if (eldar.attributes?.[key] !== value) fail(`Eldar peak-human attribute regression: ${key}`);
for (const [key, value] of Object.entries(ELDAR_CANON_PERSONALITY)) if (eldar.personality?.[key] !== value) fail(`Eldar sovereign personality regression: ${key}`);
if (ELDAR_FORMATIVE_BETRAYALS.length !== 10) fail('Eldar must have exactly ten canonical formative betrayals');
if (new Set(ELDAR_FORMATIVE_BETRAYALS.map(item => item.id)).size !== 10) fail('Eldar formative betrayal IDs must be unique');
for (const required of ['The Trusted Friend', "The Abandoned Promise", 'The Stolen Achievement', 'The Family Disappointment', "The Mentor's Betrayal", 'The Loyalty Test', 'The Unanswered Call', 'The False Accusation', 'The Lost Brotherhood', 'The Unforgiven Mistake']) {
  if (!ELDAR_FORMATIVE_BETRAYAL_CONTEXT.includes(required)) fail('Missing canonical formative betrayal: ' + required);
}
if (!eldar.formativeBetrayals || eldar.formativeBetrayals.length !== 10) fail('Live Eldar character must receive all ten formative-betrayal records');
if (ELDAR_CANON_PERSONALITY.paranoia !== 0 || ELDAR_CANON_PERSONALITY.cynicism !== 0 || ELDAR_CANON_PERSONALITY.honour !== 100) fail('Formative betrayals must not downgrade Eldar moral/personality canon');
if (!eldar.biography || eldar.biography.ageAtCampaignStart !== 32) fail('Eldar live record is missing the verified age-32 campaign biography');
if (!eldar.lifeChronology?.some(item => item.age === '32 · Campaign Day 1')) fail('Eldar chronology must anchor Campaign Day 1 at age 32');
if (!ELDAR_GARAMOV_BIOGRAPHY_CONTEXT.includes('not yet received physical confirmation of King Aldric III')) fail('Eldar biography context contradicts or omits the canon opening');
if (ELDAR_ANIMALS.find(item => item.id === 'vargan')?.species !== 'Northern Wolf') fail('Vargan must remain the canonical black highland wolf');
if (!/right shoulder/i.test(ELDAR_TRAUMAS_AND_SCARS.find(item => item.id === 'widows_notch_aftermath')?.record || '')) fail('Widow\'s Notch must use Eldar\'s canonical right-shoulder injury');
pass('Eldar peak-human attributes, biography chronology, companions and formative-betrayal records are enforced');

if (Object.keys(PEAK_WORLD_PRESENCE_PROFILES).length !== 25) fail("Expected the complete 25-entry peak-presence register");
for (const profile of Object.values(PEAK_WORLD_PRESENCE_PROFILES)) {
  if (profile.descriptors.length !== 5 || profile.descriptors.some(d => !d.startsWith("Peak "))) fail("Invalid peak-presence descriptor set: " + profile.id);
  if (!profile.groundedExpression) fail("Missing grounded interpretation: " + profile.id);
}
if (!ELDAR_SOVEREIGN_AI_CONTEXT.includes("THE WORLD IS STRICTLY NON-SUPERNATURAL")) fail("AI prompt is missing the non-supernatural world invariant");
if (!ELDAR_SOVEREIGN_AI_CONTEXT.includes("GLOBAL PEAK PRESENCE REGISTER")) fail("AI prompt is missing the complete presence register");
const domainPresence = POLITIES.find(p => p.id === "garamov_domain");
if (!domainPresence?.presenceDescriptors?.includes("Peak Majestic")) fail("Live Garamov polity lacks the domain presence profile");
const eldarPresence = eldar;
if (!eldarPresence?.presenceDescriptors?.includes("Peak Godlike")) fail("Live Eldar character lacks the peak-human presence profile");
for (const locationId of ["blackthorne_keep", "blackthorne_ward", "frostgate", "frostgate_outer_hall", "widows_notch", "greybridge"]) {
  const location = GAZETTEER_LOCATIONS.find(item => item.id === locationId);
  if (!location?.presenceDescriptors?.length) fail("Mapped location lacks canonical presence metadata: " + locationId);
}
pass("25 grounded peak-presence profiles, live entity metadata and non-supernatural AI invariant are enforced");

const html = read("black_warrant_fandom_ultimate.html");
const map = read("world-map.js");
const index = read("index.html");
const readme = read("README.md");
const atlas = read("WORLD_ATLAS_SEVEN_EMPIRES.md");
const svg = read("assets/maps/garamov-domain-survey.svg");
const workflow = read(".github/workflows/validate-world-canon.yml");
const archiveExperience = read("archive-experience.js");

import { storyCardBridge } from "../game/story-card-bridge.js";
import { ELDAR_PEAK_HUMAN_ATTRIBUTES, ELDAR_CANON_PERSONALITY, ELDAR_FORMATIVE_BETRAYALS, ELDAR_FORMATIVE_BETRAYAL_CONTEXT, PEAK_WORLD_PRESENCE_PROFILES, ELDAR_SOVEREIGN_AI_CONTEXT, ELDAR_GARAMOV_BIOGRAPHY, ELDAR_GARAMOV_BIOGRAPHY_CONTEXT, ELDAR_ANIMALS, ELDAR_TRAUMAS_AND_SCARS, getPeakWorldPresence } from "../game/eldar-sovereign-canon.js";

if (cards.length !== 10) fail("Expected exactly 10 Core Story Cards in game/canon-data.js; found " + cards.length);
for (const c of cards) {
  if (!c.title || !c.text || c.text.length > 1000) {
    fail("Invalid or overlength core card: " + c.title + " (" + (c.text || "").length + ")");
  }
}
if (new Set(cards.map(c => c.title)).size !== 10) fail("Core Story Card titles must be unique");

const m = html.match(/const CARDS = (\[[^\n]*\]);/);
if (!m) fail("Embedded archive missing in black_warrant_fandom_ultimate.html");
const archive = JSON.parse(m[1]);
if (archive.length !== 10 || archive.some((c, i) => c.n !== i + 1 || c.title !== cards[i].title)) {
  fail("Website archive does not match 10-card Core Story Cards");
}
if (!html.includes("10 Core Story Cards") || !html.includes('id="navCardCount">10') || !html.includes('id="statCards">10')) {
  fail("Website index or counters are stale");
}

const openRefs = [...html.matchAll(/data-open-card="(\d+)"/g)].map(x => +x[1]);
if (openRefs.length < 10 || openRefs.some(n => n < 1 || n > 10)) fail("Website contains invalid direct-open Story Card targets");

const indexStart = html.indexOf('<div class="gd-card-index-groups">');
const indexEnd = html.indexOf('</div></div><p class="gd-card-index-note">', indexStart);
if (indexStart < 0 || indexEnd < 0 || (html.slice(indexStart, indexEnd).match(/class="gd-card-row"/g) || []).length !== 10) {
  fail("Static retrieval index must contain exactly 10 rows");
}

const refs = [...map.matchAll(/\bcard:\s*(\d+)/g)].map(x => +x[1]);
if (!refs.length || refs.some(n => n < 1 || n > 10)) fail("World map contains invalid Story Card targets");

const anchors = [...atlas.matchAll(/#card-(\d+)/g)].map(x => +x[1]);
if (anchors.some(n => n < 1 || n > 10)) fail("Atlas contains invalid card anchors");

if (!readme.includes("game/canon-data.js") || !readme.includes("10 Story Cards") || !index.includes("10 Story Cards")) {
  fail("README or landing page is stale");
}
if (!workflow.includes("adventure-USN2mtkSgpdm-story-cards-548.json")) {
  fail("CI workflow does not watch the extended Story Card JSON");
}
if (!svg.includes("10 CORE STORY CARDS")) fail("Survey plate count is stale");

for (const p of ["18,240 km²", "31,600 residents", "565.0 km", "121 pillars", "387 cairns", "1,000 sworn", "Four of Seven Elector", "Darius Varkhan", "Blackthorne Keep", "not automatically at Valedorn"]) {
  if (!cards.some(c => (c.title + " " + c.summary + " " + c.text).toLowerCase().includes(p.toLowerCase()))) {
    fail("Missing core canon anchor: " + p);
  }
}

const combined = html + map + index + readme + atlas;
for (const stale of [
  "scenario-HR_uSFV2w1N8-story-cards-15.json",
  "scenario-HR_uSFV2w1N8-story-cards-64.json",
  "15 Core Story Cards",
  "15 core cards",
  "20 Core Story Cards",
  "20 core Story Cards",
  "20 core cards",
  "1,020 Story Cards",
  "1020 Story Cards",
  "242 Story cards indexed",
  "Eldar Garamov is seated among the rulers",
  "The Great Gathering is in Valedorn"
]) {
  if (combined.includes(stale)) fail("Stale reference: " + stale);
}
// Do not mistake the valid "1,015 Story Cards" total for the obsolete standalone "15 Story Cards" count.
if (/(^|[^0-9,])15 Story Cards($|[^a-zA-Z])/.test(combined)) {
  fail("Stale reference: 15 Story Cards");
}

if (POLITIES.length !== 13) fail("Expected unified 13-entry POLITIES registry; found " + POLITIES.length);
for (const reqPolity of ["garamov_domain", "garam", "valedorn", "ashen", "steppe", "avarran", "ordel", "skeld", "thornwald", "veyrmark", "lumenhold", "marcher", "hollow_crown"]) {
  if (!POLITIES.some(p => p.id === reqPolity)) fail("Missing authoritative polity in POLITIES: " + reqPolity);
}

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]).filter(x => x.trim());
for (let i = 0; i < scripts.length; i++) {
  const r = spawnSync(process.execPath, ["--check"], { input: scripts[i], encoding: "utf8" });
  if (r.status !== 0) fail("Inline JavaScript syntax error " + (i + 1) + ": " + (r.stderr || r.stdout));
}
for (const [name, source] of [["world-map.js", map], ["archive-experience.js", archiveExperience]]) {
  const r = spawnSync(process.execPath, ["--check"], { input: source, encoding: "utf8" });
  if (r.status !== 0) fail(name + " syntax error: " + (r.stderr || r.stdout));
}
{
  const r = spawnSync(process.execPath, ["--check", "server.mjs"], { encoding: "utf8" });
  if (r.status !== 0) fail("server.mjs syntax error: " + (r.stderr || r.stdout));
}

const artManifest = JSON.parse(read("assets/art/manifest.json"));
const charEntries = Object.values(artManifest.characters || {});
const locEntries = Object.values(artManifest.locations || {});
const facEntries = Object.values(artManifest.factions || {});
const artEntries = [...charEntries, ...locEntries, ...facEntries];
if (charEntries.length < 108 || locEntries.length !== 123 || facEntries.length !== 9 || artEntries.length < 240) {
  fail(`Expected at least 240 original artworks (>=108 char + 123 loc + 9 fac) in assets/art/manifest.json; found ${charEntries.length}/${locEntries.length}/${facEntries.length}`);
}
let webpCount = 0;
const manifestPaths = new Set();
for (const a of artEntries) {
  if (!fs.existsSync(a.path)) fail("Missing organized artwork file: " + a.path);
  manifestPaths.add(a.path);
  for (const alternatePath of (Array.isArray(a.alternatePaths) ? a.alternatePaths : [])) {
    if (!fs.existsSync(alternatePath)) fail("Missing alternate artwork file: " + alternatePath);
    manifestPaths.add(alternatePath);
  }
  if (a.webp) {
    if (!fs.existsSync(a.webp)) fail("Missing compressed WebP artwork variant: " + a.webp);
    webpCount++;
  }
}
if (webpCount !== 77) {
  fail(`Expected 77 derived WebP artwork variants in assets/art/manifest.json; found ${webpCount}`);
}
const supplementalCharacterPortraits = Object.values(artManifest.supplementalCharacterPortraits || {});
if (supplementalCharacterPortraits.length !== 13) {
  fail(`Expected 13 separately catalogued supplemental character JPG portraits; found ${supplementalCharacterPortraits.length}`);
}
const additionalCharacterPortraits = Object.values(artManifest.additionalCharacterPortraits || {});
if (additionalCharacterPortraits.length !== (artManifest.totals?.additionalCharacterPortraits || 0)) {
  fail('Additional character portrait count does not match the artwork manifest totals.');
}
for (const portrait of [...supplementalCharacterPortraits, ...additionalCharacterPortraits]) {
  if (!portrait.title || !/\.jpe?g$/i.test(portrait.path || "")) {
    fail("Invalid supplemental character profile portrait entry: " + JSON.stringify(portrait));
  }
  if (!fs.existsSync(portrait.path)) fail("Missing supplemental character profile portrait: " + portrait.path);
  if (manifestPaths.has(portrait.path)) fail("Duplicate supplemental character profile portrait: " + portrait.path);
  manifestPaths.add(portrait.path);
}
for (const dir of ["assets/art/characters", "assets/art/locations", "assets/art/factions"]) {
  for (const f of fs.readdirSync(dir)) {
    if (!/\.(jpe?g)$/i.test(f)) continue;
    const rel = `${dir}/${f}`;
    if (!manifestPaths.has(rel)) fail("Unmanifested original artwork on disk: " + rel);
  }
}

// Check rich character SVG portraits & synchronized Evelia naming
for (let id = 1; id <= 95; id++) {
  const svgPath = `assets/character-portraits/${id}.svg`;
  if (!fs.existsSync(svgPath)) fail("Missing character SVG portrait: " + svgPath);
  if (fs.statSync(svgPath).size < 4000) fail("Character SVG portrait is an undersized placeholder: " + svgPath);
}
if (!fs.existsSync("assets/character-portraits/evelia_rosethorne.svg")) {
  fail("Missing assets/character-portraits/evelia_rosethorne.svg");
}
if (read("assets/character-portraits/28.svg") !== read("assets/character-portraits/evelia_rosethorne.svg")) {
  fail("28.svg and evelia_rosethorne.svg must stay synchronized");
}

// Check audio manifest & MP3 container integrity (zero RIFF WAV stubs, zero duplicate tracks)
const audioManifest = JSON.parse(read("assets/audio/manifest.json"));
const audioEntries = [
  ...Object.values(audioManifest.voices || {}),
  ...Object.values(audioManifest.ambience || {}),
  ...Object.values(audioManifest.sfx || {})
];
if (audioEntries.length !== 20) fail("Expected 20 baked audio files in assets/audio/manifest.json; found " + audioEntries.length);
const audioHashes = new Set();
const audioSizes = new Set();
for (const item of audioEntries) {
  if (!fs.existsSync(item.path)) fail("Missing audio asset: " + item.path);
  const buf = fs.readFileSync(item.path);
  if (buf.subarray(0, 4).toString("ascii") === "RIFF") fail("RIFF WAV stub disguised as MP3: " + item.path);
  const hash = crypto.createHash("sha256").update(buf).digest("hex");
  if (audioHashes.has(hash)) fail("Duplicate audio SHA-256 detected: " + item.path);
  if (audioSizes.has(buf.length)) fail("Duplicate audio file size detected: " + item.path);
  audioHashes.add(hash);
  audioSizes.add(buf.length);
}

const gameHtml = read("game.html");
if (!gameHtml.includes("./game/main.js") || !index.includes("./game.html")) fail("game.html or index.html campaign entry link missing");
if (gameHtml.includes("Ashenspire") || gameHtml.includes("842 AC")) fail("game.html contains non-canon Ashenspire or 842 AC");
for (const gf of fs.readdirSync("game").filter(f => f.endsWith(".js"))) {
  const r = spawnSync(process.execPath, ["--check", "game/" + gf], { encoding: "utf8" });
  if (r.status !== 0) fail("game/" + gf + " syntax error: " + (r.stderr || r.stdout));
  const src = read("game/" + gf);
  if (src.includes("Ashenspire") || src.includes("842 AC")) fail("game/" + gf + " contains non-canon Ashenspire or 842 AC");
}

const ext548 = JSON.parse(read("adventure-USN2mtkSgpdm-story-cards-548.json"));
if (!Array.isArray(ext548) || ext548.length !== 1015) fail("Expected 1,015 extended Story Cards in adventure-USN2mtkSgpdm-story-cards-548.json; found " + ext548?.length);
if (CANON_EXTENDED_STORY_CARD_COUNT !== 1015 || CANON_TOTAL_STORY_CARD_COUNT !== 1025) fail("Canonical Story Card count constants must be 1,015 extended and 1,025 total.");
const secondFoundingEldarCard = ext548.find(card => card.keys === "Eldar Garamov — The Black Warrant, Grand Duke of Garamov");
if (!secondFoundingEldarCard || !secondFoundingEldarCard.value?.includes("unnamed Bitterglass Custody Warden") || /Kellen Draust/.test(secondFoundingEldarCard.value)) fail("Eldar’s extended Story Card must preserve the unnamed Day-1 Bitterglass Custody Warden identity.");
const eldarEpicRegister = read("docs/ELDAR_GARAMOV_BIOGRAPHICAL_EPIC_REGISTER.md");
const eldarChapterThree = read("manuscript/character-development/chapters/03-eldar-the-weight-of-the-black-stone.md");
const eldarVoiceAgencyCard = ext548.find(card => card.keys === "Eldar Garamov — The Black Warrant, Grand Duke of Garamov — Voice, Agency and Scene Behaviour");
if (!eldarVoiceAgencyCard) fail("Eldar's Voice, Agency and Scene Behaviour Story Card is missing.");
const supersededFamilyHistory = [eldarEpicRegister, eldarChapterThree, eldarVoiceAgencyCard.value || ""].join("\n");
const supersededFamilyHistoryPhrases = [
  "Grand Duke Roderan Garamov",
  "Roderan's final illness",
  "winter illness/lung-fever",
  "Roderan dies at 20",
  "Elira's five-week final illness",
  "Elira's final fever",
  "Elira's final counsel",
  "Duchess Elira's Final Fever",
  "Elira's cause remains prolonged fever/lung sickness"
];
if (supersededFamilyHistoryPhrases.some(phrase => supersededFamilyHistory.includes(phrase))) fail("The epic register, Eldar Chapter III and roleplay Story Card must not restore superseded Roderan illness/ducal or Elira fever/bedside canon.");
if (!/Roderan's execution/.test(eldarEpicRegister) || !/Elira's death in custody/.test(eldarEpicRegister) || !/The Keeper of the Field Names/.test(eldarEpicRegister) || !eldarChapterThree.includes("public execution at Frostgate Outer Hall") || !eldarChapterThree.includes("Bitterglass custody transfer ordered by Bastian Harrow") || !eldarVoiceAgencyCard.value.includes("final search for Elira at twenty-seven")) fail("Eldar's epic register, manuscript chronology and Voice/Agency Story Card must align with the Second Founding family history.");
const deepReachInitial = createInitialDeepReachState();
const deepReachCheck = validateDeepReachState(deepReachInitial);
if (DEEP_REACH_LAYERS.length !== 5 || DEEP_REACH_LAYERS.reduce((sum, layer) => sum + layer.areaEquivalentKm2, 0) !== 91200) fail("Deep Reach must retain five strata totaling exactly 91,200 km² network-equivalent.");
if (!deepReachCheck.valid) fail("Deep Reach opening-state invariants failed: " + deepReachCheck.errors.join("; "));
if (KORVIN_VARGA_CHARACTER.id !== "korvin_varga" || KORVIN_VARGA_CHARACTER.name !== "Korvin Varga" || KORVIN_VARGA_CHARACTER.title !== "The Frost-Ledger · Steward of the Deep Reach") fail("Korvin Varga's canonical identity or title is inconsistent.");
if (getAuthoritativeCharacter("korvin_varga")?.name !== "Korvin Varga") fail("Korvin Varga must resolve through the authoritative character lookup.");
if (!SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY.korvin_varga?.hasCognitiveProfile) fail("Korvin Varga's supplemental cognitive capability is missing.");
if (KORVIN_VARGA_CHARACTER.role !== "subsurface_steward") fail("Korvin must retain his bounded subsurface-steward role.");
const deepReachForbiddenTerms = /criminal|smuggl|assassin|contract-violence|quiet knives|debt crews|underworld/i;
const deepReachDefinitions = JSON.stringify({
  layers: DEEP_REACH_LAYERS,
  workOrganizations: DEEP_REACH_WORK_ORGANIZATIONS,
  campaignArcs: DEEP_REACH_CAMPAIGN_ARCS,
  steward: KORVIN_VARGA_CHARACTER
});
if (deepReachForbiddenTerms.test(deepReachDefinitions)) fail("Deep Reach runtime definitions must describe a lawful subsurface service, not criminal/underworld activity.");
const deepReachArchive = POLITICAL_ARCHIVE_CARDS.filter(card => card.id.startsWith("pol_deep_reach_") || card.id === "pol_korvin_varga");
if (deepReachArchive.length < 15 || deepReachForbiddenTerms.test(JSON.stringify(deepReachArchive))) fail("Deep Reach political archive is incomplete or retains criminal-underworld descriptions.");
if (!DEEP_REACH_WORK_ORGANIZATIONS.some(item => item.id === "survey_wardens") || !DEEP_REACH_WORK_ORGANIZATIONS.some(item => item.id === "wage_crews")) fail("Deep Reach must retain lawful survey and contract work organizations.");
if (ALL_COGNITIVE_NPCS.some(character => character.id === "korvin_varga")) fail("Korvin must remain supplemental and must not inflate the canonical cognitive roster.");
if (EVELYNE_MARCELL_STORYCARD_ONLY.id !== "evelyne_marcell" || EVELYNE_MARCELL_STORYCARD_ONLY.storyCardOnly !== true) fail("Lady Evelyne Marcell must remain the separate story-card-only court figure.");
if (CANON_CHARACTERS.some(character => character.id === "evelyne_marcell") || ALL_COGNITIVE_NPCS.some(character => character.id === "evelyne_marcell") || AUTONOMOUS_AGENT_PROFILES.some(profile => profile.id === "evelyne_marcell")) fail("Lady Evelyne Marcell must not inflate the main, cognitive or autonomous character rosters.");
if (getAuthoritativeCharacter("evelyne_marcell")?.storyCardOnly !== true) fail("Lady Evelyne Marcell must resolve through the supplemental story-card lookup.");
const evelyneCapabilities = SUPPLEMENTAL_CHARACTER_CAPABILITY_REGISTRY.evelyne_marcell;
if (evelyneCapabilities?.isCanonical !== false || evelyneCapabilities?.hasCognitiveProfile !== false || evelyneCapabilities?.canFullParley !== false || evelyneCapabilities?.searchable !== true) fail("Lady Evelyne Marcell's story-card-only capability boundaries are inconsistent.");
if (!POLITICAL_ARCHIVE_CARDS.some(card => card.id === "pol_evelyne_marcell")) fail("Lady Evelyne Marcell's supplemental archive card is missing.");

if (CANON_CHARACTERS.length !== 127 || ALL_COGNITIVE_NPCS.length !== 139) fail("Expected 127 canonical characters and 139 unified cognitive profiles.");
const darianCanon = CANON_CHARACTERS.find(character => character.id === "darian_garamov");
if (!darianCanon || darianCanon.age !== 13 || darianCanon.minorLocked !== true) fail("Darian must remain a thirteen-year-old protected family youth at Campaign Day 1.");
if (!ALL_COGNITIVE_NPCS.some(character => character.id === "darian_garamov")) fail("Darian's cognitive dossier is missing.");
if (!ALL_COGNITIVE_NPCS.some(character => character.id === "eveline_rosenthal" && character.age === 31)) fail("Eveline Rosenthal's Day 1 age and adult profile must be synchronized.");

if (new Set(ALL_COGNITIVE_NPCS.map(character => character.id)).size !== 139) fail("Unified cognitive character IDs must be unique.");
if (AUTONOMOUS_AGENT_PROFILES.length !== 64 || new Set(AUTONOMOUS_AGENT_PROFILES.map(profile => profile.id)).size !== 64) fail("Expected 64 unique autonomous Living Realm profiles.");
if (INDEPENDENT_CAST_4.length !== 6 || new Set(INDEPENDENT_CAST_4.map(character => character.id)).size !== 6) fail("Expected six unique approved independent cast entries (legacy export name retained).");
if (GREY_PENNON_COMPANY.commanderId !== "berric_kest" || GREY_PENNON_COMPANY.contractMusterOfficerId !== "deren_kaust" || GREY_PENNON_COMPANY.hasFixedStandingStrength !== false) fail("Grey Pennon command and no-fixed-strength canon must remain under Berric Kest.");
if (Object.hasOwn(GREY_PENNON_COMPANY, "enrolledPersonnel")) fail("Grey Pennon must not receive an invented permanent headcount.");
if (!CANON_CHARACTERS.some(character => character.id === "berric_kest")) fail("Existing Grey Pennon commander Berric Kest must remain canonical.");
for (const id of ["mara_venn", "rellan_quist", "savin_merrow", "deren_kaust", "tavian_rusk", "arven_talm", "kerran_vale", "aveline_dorr", "halric_sorne", "dorrik_vask"]) {
  if (!CANON_CHARACTERS.some(character => character.id === id)) fail("Missing approved canonical character: " + id);
  if (!AUTONOMOUS_AGENT_PROFILES.some(profile => profile.id === id)) fail("Missing approved autonomous profile: " + id);
}
for (const id of ["aveline_dorr", "halric_sorne", "dorrik_vask", "tavian_rusk"]) {
  const character = CANON_CHARACTERS.find(entry => entry.id === id);
  if (!character) fail("Missing approved Garamov character: " + id);
  if (!ALL_COGNITIVE_NPCS.some(entry => entry.id === id)) fail("Missing cognitive dossier for Garamov character: " + id);
  if (!AUTONOMOUS_AGENT_PROFILES.some(entry => entry.id === id)) fail("Missing autonomous agent for Garamov character: " + id);
  const settlement = CANON_SETTLEMENTS.find(entry => entry.id === character.locationId);
  if (!settlement?.presentCharacters?.includes(id)) fail("Garamov character is not present at their canonical seat: " + id);
}

for (const [id, role] of [
  ["mathias_wrenford", "household_seneschal"],
  ["isolde_fenwick", "household_physician"],
  ["tristan_valehart", "household_stablemaster"]
]) {
  const character = CANON_CHARACTERS.find(entry => entry.id === id);
  if (!character || character.role !== role || character.locationId !== "blackthorne_keep") {
    fail("Missing or incorrectly assigned Blackthorne household professional: " + id);
  }
  if (!ALL_COGNITIVE_NPCS.some(entry => entry.id === id)) fail("Household professional is not in the cognitive NPC roster: " + id);
  if (AUTONOMOUS_AGENT_PROFILES.some(entry => entry.id === id)) fail("Civilian household professional must not become a strategic command agent: " + id);
  const keep = CANON_SETTLEMENTS.find(entry => entry.id === "blackthorne_keep");
  if (!keep?.presentCharacters?.includes(id)) fail("Household professional is missing from Blackthorne Keep's static presence list: " + id);
  if (!character.art || !fs.existsSync(character.art)) fail("Household professional portrait asset is missing: " + id);
}
const tavian = CANON_CHARACTERS.find(entry => entry.id === "tavian_rusk");
if (tavian.role !== "banner_sergeant_major" || !tavian.specialistDoctrine?.name?.includes("Returning Line")) fail("Tavian Rusk must retain his unique senior NCO Returning Line identity.");
if (!tavian.officeBoundaries?.includes("Cedric remains operational second-in-command")) fail("Tavian must not displace Cedric’s operational command.");
const blackBanner = DYNASTIES_AND_HOUSES.find(entry => entry.id === "black_banner_brotherhood");
if (!blackBanner?.members?.includes("tavian_rusk") || !blackBanner.militaryStrength.includes("1,000 sworn veterans")) fail("Tavian must be on the existing Banner roster without increasing its sworn strength.");

const eldarExtendedCard = ext548[547];
if (!eldarExtendedCard?.value?.includes("At age thirty-two on Campaign Day 1, Eldar is at Blackthorne Keep")) fail("Eldar Extended Story Card must preserve the Day 1 Blackthorne Keep opening");
if (eldarExtendedCard.value.includes("also identified in the character record as Eldar Jamiyev") || eldarExtendedCard.value.includes("At the current age of thirty-two, Eldar attends the Great Gathering at Valedorn")) fail("Eldar Extended Story Card contains an unsupported alternate-identity assertion or premature Great Gathering placement");
if (!eldarExtendedCard.value.includes("its meaning and relationship to Eldar Garamov have not been established")) fail("Eldar Extended Story Card must preserve the unresolved archive-name note without treating it as a confirmed alias");

for (const [index, profileId] of [[0, "garamov_domain"], [309, "the_black_banner"], [547, "eldar_garamov"], [967, "nights_crown"], [982, "the_black_banner"]]) {
  if (!String(ext548[index]?.value || "").includes("[PEAK PRESENCE: " + profileId + "]")) fail("Missing canonical peak-presence block on extended story card index " + index);
}

const typeSet = new Set();
const lowerTypeSet = new Set();
for (const card of ext548) {
  const t = String(card.type || "").trim();
  if (!t || t.includes("_")) fail(`Unnormalized snake_case or empty type on "${card.title}": "${t}"`);
  typeSet.add(t);
  lowerTypeSet.add(t.toLowerCase());
}
if (typeSet.size !== lowerTypeSet.size) {
  fail("Case-colliding Story Card types detected in adventure-USN2mtkSgpdm-story-cards-548.json");
}
storyCardBridge.loadExtendedCards(ext548);
if (storyCardBridge.coreCount !== 10 || storyCardBridge.extendedCount !== 1015 || storyCardBridge.totalCount !== 1025) {
  fail(`storyCardBridge counts mismatch: expected 10/1015/1025, got ${storyCardBridge.coreCount}/${storyCardBridge.extendedCount}/${storyCardBridge.totalCount}`);
}
if (!storyCardBridge.getCardById("SC-001") || !storyCardBridge.getCardById("SC-1015")) {
  fail("storyCardBridge failed to resolve SC-001 or SC-1015");
}

// Check World Map Territorial Scale, Geometric Partition & Canon Consistency
const manifestSrc = read("game/world-scale-manifest.js");
if (/\bnearestPolityIdx\b|return\s+10;\s*\/\/\s*hollow_crown|\bpolityIdx\s*===/.test(manifestSrc)) {
  fail("game/world-scale-manifest.js still contains fragile hardcoded numeric polity index logic");
}
for (const reqSvgRegion of ['data-region="veyrmark"', 'data-region="lumenhold"', 'data-region="marcher-league"', 'data-region="garamov-domain"', 'data-region="hollow-crown-shore"']) {
  if (!map.includes(reqSvgRegion)) {
    fail("world-map.js missing schematic territorial polygon: " + reqSvgRegion);
  }
}

// 1. Sample 200x120 land grid for actual measured areas, nested Garamov Domain containment, and adjacency graph
const GRID_C = 200;
const GRID_R = 120;
const outerCounts = Object.create(null);
const finalCounts = Object.create(null);
const adjacency = Object.create(null);
const gridOuter = new Array(GRID_C * GRID_R).fill(null);
const gridFinal = new Array(GRID_C * GRID_R).fill(null);
let totalLandSamples = 0;

for (let r = 0; r < GRID_R; r++) {
  const y = ((r + 0.5) / GRID_R) * WORLD_HEIGHT;
  for (let c = 0; c < GRID_C; c++) {
    const x = ((c + 0.5) / GRID_C) * WORLD_WIDTH;
    if (sampleWorldElevation(x, y) < 0) continue;
    totalLandSamples++;
    const outerId = resolveOuterPolityIdAt(x, y);
    const finalId = resolvePolityIdAt(x, y);
    if (finalId === "garamov_domain" && outerId !== "garam") {
      fail(`Garamov Domain sample at (${Math.round(x)}, ${Math.round(y)}) was not nested inside Garam (outer=${outerId})`);
    }
    gridOuter[r * GRID_C + c] = outerId;
    gridFinal[r * GRID_C + c] = finalId;
    outerCounts[outerId] = (outerCounts[outerId] || 0) + 1;
    finalCounts[finalId] = (finalCounts[finalId] || 0) + 1;
  }
}

for (let r = 0; r < GRID_R; r++) {
  for (let c = 0; c < GRID_C; c++) {
    const a = gridOuter[r * GRID_C + c];
    if (!a) continue;
    const right = c + 1 < GRID_C ? gridOuter[r * GRID_C + (c + 1)] : null;
    const down = r + 1 < GRID_R ? gridOuter[(r + 1) * GRID_C + c] : null;
    for (const b of [right, down]) {
      if (b && b !== a) {
        (adjacency[a] ||= new Set()).add(b);
        (adjacency[b] ||= new Set()).add(a);
      }
    }
  }
}

function measureMainComponentShare(grid, polityId) {
  const vis = new Uint8Array(GRID_C * GRID_R);
  let total = 0;
  let largest = 0;
  let comps = 0;
  for (let i = 0; i < GRID_C * GRID_R; i++) {
    if (grid[i] !== polityId || vis[i]) continue;
    comps++;
    const q = [i];
    vis[i] = 1;
    let sz = 0;
    for (let h = 0; h < q.length; h++) {
      const u = q[h];
      sz++;
      const r = Math.floor(u / GRID_C);
      const c = u % GRID_C;
      const nbrs = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
      for (let k = 0; k < 4; k++) {
        const nr = nbrs[k][0];
        const nc = nbrs[k][1];
        if (nr < 0 || nr >= GRID_R || nc < 0 || nc >= GRID_C) continue;
        const v = nr * GRID_C + nc;
        if (!vis[v] && grid[v] === polityId) {
          vis[v] = 1;
          q.push(v);
        }
      }
    }
    total += sz;
    if (sz > largest) largest = sz;
  }
  return { comps, largest, total, share: total > 0 ? largest / total : 0 };
}

const TOTAL_CANON_KM2 = POLITIES
  .filter(p => p.id !== "garamov_domain")
  .reduce((acc, p) => acc + (p.areaKm2 || 0), 0);

console.log("\n=== MEASURED WORLD PARTITION AREA TABLE (200x120 Land Grid) ===");
console.log("Polity ID        | Samples | Land Share | Est. Area (km²) | Canon Area (km²) | Note");
console.log("-----------------|---------|------------|-----------------|------------------|------------------------");
for (const p of POLITIES) {
  const isNested = p.id === "garamov_domain";
  const samples = isNested ? (finalCounts[p.id] || 0) : (outerCounts[p.id] || 0);
  const sharePct = ((samples / totalLandSamples) * 100).toFixed(2);
  const estKm2 = Math.round((samples / totalLandSamples) * TOTAL_CANON_KM2);
  const note = isNested
    ? "Nested inside Garam"
    : p.id === "garam"
      ? "Incl. Garamov Domain"
      : p.id === "skeld"
        ? "Maritime / Island-Only"
        : p.id === "veyrmark"
          ? "Provisional / Schematic"
          : "";
  console.log(
    `${p.id.padEnd(16)} | ${String(samples).padStart(7)} | ${sharePct.padStart(9)}% | ${estKm2.toLocaleString("en-US").padStart(15)} | ${(p.areaKm2 || 0).toLocaleString("en-US").padStart(16)} | ${note}`
  );
}
console.log("");

// 2. Assert canonical mainland empire area ranking, Garam > Veyrmark margin, and zero-blister contiguity
const empireRankOrder = ["steppe", "ashen", "garam", "ordel", "thornwald", "avarran"];
for (let i = 0; i < empireRankOrder.length - 1; i++) {
  const hi = empireRankOrder[i];
  const lo = empireRankOrder[i + 1];
  if (!((outerCounts[hi] || 0) > (outerCounts[lo] || 0))) {
    fail(`Territorial scale hierarchy violated: expected ${hi} (${outerCounts[hi] || 0}) > ${lo} (${outerCounts[lo] || 0})`);
  }
}
if (!((outerCounts.garam || 0) > (outerCounts.veyrmark || 0) * 3)) {
  fail(`Garam (${outerCounts.garam}) must exceed Veyrmark (${outerCounts.veyrmark}) by a wide margin (>3x)`);
}
if ((finalCounts.garamov_domain || 0) <= 0 || (finalCounts.garamov_domain || 0) >= (outerCounts.garam || 0)) {
  fail("Garamov Domain must occupy a non-empty strict subset of Garam");
}
for (const pid of ["steppe", "ashen", "garam", "ordel", "thornwald", "avarran", "valedorn", "veyrmark", "lumenhold"]) {
  const cc = measureMainComponentShare(gridOuter, pid);
  if (cc.share < 0.98) {
    fail(`Polity ${pid} is fragmented (main component share ${(cc.share * 100).toFixed(1)}%, comps=${cc.comps}); borders must remain contiguous without circular blisters`);
  }
}
{
  const gCc = measureMainComponentShare(gridFinal, "garamov_domain");
  if (gCc.comps !== 1) {
    fail(`Garamov Domain must form 1 contiguous enclave inside Garam; found ${gCc.comps} components`);
  }
}

// 3. Assert 100% Settlement Containment across all 120 settlements
const settlementMismatches = [];
for (const s of GAZETTEER_LOCATIONS) {
  const resolved = resolvePolityIdAt(s.x, s.y);
  if (resolved !== s.polityId) {
    settlementMismatches.push(`${s.id} (${s.name}) expected=${s.polityId} got=${resolved} at (${s.x},${s.y})`);
  }
}
if (settlementMismatches.length > 0) {
  fail("Settlement containment failures:\n  - " + settlementMismatches.join("\n  - "));
}
if (resolvePolityIdAt(14950, 6540) !== "hollow_crown" || resolvePolityIdAt(13310, 5560) !== "hollow_crown") {
  fail("Hollow Crown Citadel / Elyrath Ruins must resolve to hollow_crown (never lumenhold)");
}

// 4. Assert Mainland Political Adjacency Register (12 pairs + Skeld = 0 mainland land borders)
const requiredLandAdjacencies = [
  ["garam", "avarran"],
  ["garam", "valedorn"],
  ["garam", "steppe"],
  ["avarran", "valedorn"],
  ["avarran", "ashen"],
  ["valedorn", "ashen"],
  ["valedorn", "steppe"],
  ["valedorn", "ordel"],
  ["valedorn", "thornwald"],
  ["ashen", "thornwald"],
  ["steppe", "ordel"],
  ["ordel", "thornwald"]
];
for (const [a, b] of requiredLandAdjacencies) {
  if (!adjacency[a]?.has(b)) {
    fail(`Missing required mainland land border: ${a} <-> ${b}`);
  }
}
const skeldNeighbors = [...(adjacency.skeld || [])];
if (skeldNeighbors.length > 0) {
  fail("Skeld Maritime Empire must have 0 mainland land borders; found: " + skeldNeighbors.join(", "));
}

// 5. Assert calibrated visual poles sit on solid land inside their own polity
const visualPoles = getCalibratedPolityVisualPoles();
for (const p of POLITIES) {
  const pole = visualPoles[p.id];
  if (!pole) fail("Missing visual label pole for polity: " + p.id);
  if (sampleWorldElevation(pole.x, pole.y) < 0) {
    fail(`Visual pole for ${p.id} at (${pole.x},${pole.y}) sits in open water`);
  }
  const polePolity = resolvePolityIdAt(pole.x, pole.y);
  if (polePolity !== p.id) {
    fail(`Visual pole for ${p.id} at (${pole.x},${pole.y}) resolved to ${polePolity}`);
  }
}

// 6. Permanent Geographic, Hydrologic, Architectural Footprint & Route Integrity Gate
const expandedWorld = getDefaultExpandedWorld();
const allLocations1080 = expandedWorld.allNavigableLocations || [];
const allRoutes2110 = expandedWorld.allRoutes || [];
if (allLocations1080.length < 1080) fail(`Expected >= 1,080 expanded navigable locations; got ${allLocations1080.length}`);
if (allRoutes2110.length < 2110) fail(`Expected >= 2,110 validated routes; got ${allRoutes2110.length}`);
if (MAJOR_RIVERS.length < 18) fail(`Expected >= 18 continental major rivers; got ${MAJOR_RIVERS.length}`);

const locByIdMap = expandedWorld.navigableById || new Map(allLocations1080.map(l => [l.id, l]));
const geoFailures = [];
for (const s of allLocations1080) {
  const res = validateStrategicLocationGeography(s);
  if (!res.valid) {
    geoFailures.push(`${s.id} [${s.isCanonical !== false ? 'CANON' : 'GEN'} · ${s.terrain}]: ${res.errors.join('; ')}`);
  }
}
if (geoFailures.length > 0) {
  fail(`Geographic / hydrologic / architectural footprint violations (${geoFailures.length}):\n  - ` + geoFailures.slice(0, 20).join("\n  - "));
}

const badLandEdges = [];
const badSeaEdges = [];
const domainLawViolations = [];
let widowsNotchSealed = false;
for (const e of allRoutes2110) {
  const a = locByIdMap.get(e.from);
  const b = locByIdMap.get(e.to);
  if (!a || !b) fail(`Orphan route ${e.id || e.from + "->" + e.to}`);
  if ((a.id === "widows_notch" || b.id === "widows_notch") && e.sealed) {
    widowsNotchSealed = true;
  }
  if (e.isCanonical === false && (a.isDomainInterior || b.isDomainInterior)) {
    domainLawViolations.push(`${a.id}->${b.id} violates Closed-Frontier Law`);
  }
  const edgeTier = e.tier || e.terrain || 'road';
  const isSeaEdge = edgeTier === 'sea' || edgeTier === 'maritime' || e.terrain === 'sea' || e.terrain === 'maritime';
  let seaPts = 0;
  let landPts = 0;
  for (let i = 1; i <= 31; i++) {
    const pt = sampleEdgeCurve(a, b, e, i / 32);
    const da = Math.hypot(pt.x - a.x, pt.y - a.y);
    const db = Math.hypot(pt.x - b.x, pt.y - b.y);
    if (da < 34 || db < 34) continue;
    const elev = sampleWorldElevation(pt.x, pt.y);
    if (elev < -0.025) seaPts++;
    if (elev >= 0.015) landPts++;
  }
  if (isSeaEdge) {
    if (landPts >= 1) badSeaEdges.push(`${a.id}->${b.id} (${edgeTier}, landPts=${landPts})`);
  } else {
    if (seaPts >= 2) badLandEdges.push(`${a.id}->${b.id} (${edgeTier}, seaPts=${seaPts})`);
  }
}
if (!widowsNotchSealed) fail("Widow's Notch must retain its canonical sealed route status");
if (domainLawViolations.length > 0) fail("Closed-Frontier Law violations:\n  - " + domainLawViolations.slice(0, 12).join("\n  - "));
if (badLandEdges.length > 0) fail("Land routes crossing open sea:\n  - " + badLandEdges.slice(0, 12).join("\n  - "));
if (badSeaEdges.length > 0) fail("Sea routes crossing inland highlands:\n  - " + badSeaEdges.slice(0, 12).join("\n  - "));

const reqArchSprites = [
  "blackthorne-keep", "imperial-capital", "ancient-ruin", "fortress-crossing", "walled-city",
  "stone-bridge", "harbor-port", "steppe-ordu", "watchtower", "boundary-pillar",
  "army-banner", "courier-rider", "river-port", "coastal-fortress", "alpine-pass-fort",
  "walled-citadel-sprawl", "estate-village"
];
for (const sp of reqArchSprites) {
  if (!fs.existsSync(`assets/sprites/architectural/${sp}.png`)) {
    fail(`Missing architectural 2D sprite PNG: assets/sprites/architectural/${sp}.png`);
  }
}
for (let r = 0; r < 4; r++) {
  for (let c = 0; c < 8; c++) {
    const tp = `assets/map-plates/hd/relief-color-r${r}-c${c}.webp`;
    if (!fs.existsSync(tp)) fail(`Missing 8K HD relief plate: ${tp}`);
  }
}

// Wave 0 Zero-Defect Cross-Source Canon Single-Truth & Anti-Orphan Gate
const familyTreeSrc = read("game/family-tree.js");
if (!familyTreeSrc.includes("Age 36") || familyTreeSrc.includes("Serella Garamov") && /Serella Garamov[\s\S]{0,220}Age 31/.test(familyTreeSrc)) {
  fail("game/family-tree.js must keep Serella Garamov at canonical Age 36 (never Age 31).");
}
if (/Black Banner Breach Champion/.test(familyTreeSrc)) {
  fail("game/family-tree.js must not enroll Toğrul Garamov into the Black Banner.");
}
const allGameSources = fs.readdirSync("game").filter(f => f.endsWith(".js")).map(f => read(`game/${f}`)).join("\n");
for (const canonFile of fs.readdirSync("game").filter(f => f.endsWith("-canon.js"))) {
  if (!allGameSources.includes(canonFile)) {
    fail(`Orphaned canon module detected (0 runtime imports in game/*.js): game/${canonFile}`);
  }
}
const bindingTogrulCanon = read("ELDAR_GARAMOV_CANON.md");
const runtimeTogrulCanon = read("game/togrul-garamov-canon.js");
if (!bindingTogrulCanon.includes("## Toğrul Garamov — binding family and character canon") || !runtimeTogrulCanon.includes("Toğrul Garamov — The Black Thorn")) {
  fail("ELDAR_GARAMOV_CANON.md and game/togrul-garamov-canon.js must preserve Toğrul Garamov binding canon entry.");
}
// Authoritative Blackthorne Academy positive canon guard (Master Edran Thalen, 7 Measures, 91+ floor across 12 skills)
if (!fs.existsSync("docs/BLACKTHORNE_ACADEMY_CANON.md") || !fs.existsSync("game/blackthorne-academy.js")) {
  fail("Authoritative Blackthorne Academy canon doc and runtime module must remain present.");
}
const academyModuleSrc = read("game/blackthorne-academy.js");
if (!academyModuleSrc.includes("edran_thalen") || !/BLACK_BANNER_QUALIFICATION_FLOOR\s*=\s*91\b/.test(academyModuleSrc)) {
  fail("game/blackthorne-academy.js must preserve Master Edran Thalen (edran_thalen) and 91+ qualification floor.");
}
const fandomLoreDataSrc = read("fandom-lore-data.js");
if (!fandomLoreDataSrc.includes("black-banner-academy") || !fandomLoreDataSrc.includes("Edran Thalen")) {
  fail("fandom-lore-data.js must preserve the authoritative Blackthorne Academy & Master Edran Thalen dossier.");
}
pass("Cross-source canon single-truth & anti-orphan module gate verified.");

pass("Exactly 10 Core Story Cards (game/canon-data.js) + 1,015 Extended Story Cards = 1,025 verified cards (normalized types, SC-001..SC-1015 indexed).");
pass("Unified 13-Polity registry, website open links, retrieval index, map, Atlas anchors, README, landing page, survey plate and CI are synchronized.");
pass("240 original JPG/JPEG artworks (108 char + 123 loc + 9 fac) + 77 derived WebP variants, 95+ rich SVG portraits, 20 unique MPEG Layer III MP3s, and all pure-2D modules passed.");
pass(`World partition verified: Steppe > Ashen > Garam > Ordel > Thornwald > Avarran, 12/12 required adjacencies, 0 Skeld mainland borders, ${GAZETTEER_LOCATIONS.length}/${GAZETTEER_LOCATIONS.length} settlements contained.`);
pass(`Geographic & Blender plate CI gate passed: 0 open-water settlements, 0 dry ports, 0 riverless bridges, 0 invalid land/sea routes across ${allLocations1080.length} nodes & ${allRoutes2110.length} routes, ${MAJOR_RIVERS.length} rivers, 17 sprites, 32 HD plates.`);

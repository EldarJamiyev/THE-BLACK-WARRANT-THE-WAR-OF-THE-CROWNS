/**
 * Fandom-facing lore index for The Black Warrant.
 *
 * This module is an editorial presentation layer only. Canonical facts, chronology,
 * counts, Academy rules, Deep Reach structures and Book I content are imported from
 * their authoritative registries. The prose below adds navigational context; it does
 * not create campaign state, new offices, settlements, routes or historical outcomes.
 */
import {
  GARAMOV_SECOND_FOUNDING_CANON,
  GARAMOV_SECOND_FOUNDING_TIMELINE
} from './game/garamov-second-founding-canon.js';
import {
  BLACKTHORNE_ACADEMY,
  ACADEMY_HEADMASTER,
  DARIAN_GARAMOV_TRAINING_PROFILE,
  ACADEMY_FACILITIES,
  ACADEMY_COMBAT_SKILLS,
  BLACK_BANNER_QUALIFICATION_FLOOR,
  ACADEMY_MEASURES
} from './game/blackthorne-academy.js';
import {
  DEEP_REACH_AREA_EQUIVALENT_KM2,
  DEEP_REACH_MAPPED_ARTERIAL_KM,
  DEEP_REACH_SURFACE_ENTRANCES_INSIDE_DOMAIN,
  DEEP_REACH_LAYERS,
  DEEP_REACH_FIVE_MEASURES,
  DEEP_REACH_WORK_ORGANIZATIONS,
  DEEP_REACH_CAMPAIGN_ARCS,
  KORVIN_VARGA_CHARACTER
} from './game/deep-reach.js';
import {
  GAZETTEER_LOCATIONS,
  GAZETTEER_ROUTES
} from './game/world-gazetteer.js';
import { CANON_CORE_STORY_CARD_COUNT, CANON_EXTENDED_STORY_CARD_COUNT, CANON_TOTAL_STORY_CARD_COUNT } from './game/canon-data.js';
import {
  CHRONICLE_BOOK_META,
  CHRONICLE_BOOK_PARTS,
  CHRONICLE_BOOK_CHAPTERS,
  CHRONICLE_DRAMATIS_PERSONAE,
  CHRONICLE_CONTINENTAL_GAZETTEER,
  CHRONICLE_SURVEY_SECTORS,
  HISTORICAL_MILESTONES_CODEX,
  DOMAIN_AND_CONTINENTAL_LANDMARKS,
  getChronicleBookStats
} from './game/chronicle-book.js';

export const FANDOM_ARCHIVE_META = Object.freeze({
  title: 'The Garamov Codex',
  subtitle: 'Founding, restoration, family, institutions and the lived geography of the Domain',
  status: 'Repository-linked editorial archive',
  rule: 'Canonical data is imported from the repository. Editorial exposition never overrides a source register.',
  storyCardTotal: CANON_TOTAL_STORY_CARD_COUNT,
  coreStoryCards: CANON_CORE_STORY_CARD_COUNT,
  extendedStoryCards: CANON_EXTENDED_STORY_CARD_COUNT,
  surfaceLocations: GAZETTEER_LOCATIONS.length,
  surfaceRoutes: GAZETTEER_ROUTES.length,
  chronicle: getChronicleBookStats()
});

export const FANDOM_SOURCE_LINKS = Object.freeze([
  { title: 'Binding Eldar Garamov canon', path: 'ELDAR_GARAMOV_CANON.md', purpose: 'Character identity, family chronology, restored sovereignty and protected canon.' },
  { title: 'Second Founding — binding historical canon', path: 'docs/GARAMOV_SECOND_FOUNDING_CANON.md', purpose: 'The First Compact, Crown occupation, age-anchored family history, Red Thaw and Second Compact.' },
  { title: 'Founding and restoration history', path: 'docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md', purpose: 'Maelor, the Three Hands, the two Compact instruments and the limits of the historical record.' },
  { title: 'The Three Hands of the First Compact', path: 'docs/THREE_HANDS_OF_THE_FIRST_COMPACT.md', purpose: 'Maelor Garamov, Ysara Venn and Lord Chancellor Odran Vaust.' },
  { title: 'First generations of House Garamov', path: 'docs/FIRST_GENERATIONS_HOUSE_GARAMOV.md', purpose: 'The First Vacancy, unproven genealogy and the survival of the family name.' },
  { title: 'Garamov Domain priority audit', path: 'docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md', purpose: 'Institutional roles, high-value locations and canon-bounded story opportunities.' },
  { title: 'Garamov household administration', path: 'docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md', purpose: 'Existing named office-holders, service groups and protected jurisdiction boundaries.' },
  { title: 'Blackthorne Academy canon', path: 'docs/BLACKTHORNE_ACADEMY_CANON.md', purpose: 'The Academy, Edran Thalen, Seven Measures and the Black Banner qualification floor.' },
  { title: 'Deep Reach expansion register', path: 'docs/DEEP_REACH_EXPANSION.md', purpose: 'Korvin Varga, five strata, operational authority, work organizations and safety.' },
  { title: 'Toğrul–Kael shared-history register', path: 'docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md', purpose: 'First meeting, shared operations, sacrifices and relationship boundaries.' },
  { title: 'Seven Empires world atlas', path: 'WORLD_ATLAS_SEVEN_EMPIRES.md', purpose: 'Continental geography, capital register, political order and Domain survey.' },
  { title: 'Manuscript master index', path: 'manuscript/INDEX.md', purpose: 'The two distinct narrative tracks and their companion materials.' },
  { title: 'Eldar lifetime manuscript', path: 'manuscript/eldar-garamov/README.md', purpose: 'Eldar’s lifetime narrative and the age-anchored companion histories.' },
  { title: 'Completed character chapters', path: 'manuscript/character-development/chapters/README.md', purpose: 'Saved full-length viewpoints, controlling POVs and completion status.' },
  { title: 'Expanded character journeys', path: 'manuscript/character-development/expanded-journeys/README.md', purpose: 'Supplementary histories, journey paths and connected story cycles.' }
]);

export const FANDOM_HISTORY_STORIES = Object.freeze([
  {
    id: 'first-founding',
    era: 'First Founding · exact date unresolved',
    title: 'Maelor Garamov and the First Compact',
    deck: 'A jurisdiction is made by obligations, not by a victor’s claim to ownership.',
    status: 'Established history; exact chronology unresolved',
    paragraphs: [
      'The mountain country that later became the Garamov Domain was a connected landscape of valleys, mines, pasture communities, headwaters, roads and defensible passes. Before the First Compact, local custom governed many disputes, while rival claimants imposed irregular tolls, forced levies and requisitions. Roads were claimed by armed households without any single authority accepting the full cost of winter repair or responsibility for travellers stranded by a closure.',
      'Maelor Garamov began as a bonded mountain labourer assigned to dangerous quarry, road and pass works. During the War of the Broken Passes he organized fellow labourers, miners, road crews and valley households into a defensive rising against forced labour, arbitrary seizure and the treatment of mountain communities as expendable military stores. The rising was not a campaign for the Garam throne. Popular memory calls him the Chain-Breaker; constitutional records also remember him as the Measure-Keeper, a name associated with measured stores, recorded obligations and accountable public authority.',
      'The First Garamov Compact emerged from three distinct mandates. Maelor carried the founding House mandate; First Speaker Ysara Venn carried the assent of the Seven Hearths; Crown plenipotentiary Lord Chancellor Odran Vaust authenticated the Crown’s undertaking. None of the three was merely ornamental. The Compact established a bounded, reciprocal jurisdiction with protected customary rights, courts, lawful passage, common defence and limits on requisition. It was not a personal royal gift and did not make Maelor king of Garam.',
      'Its constitutional significance rests on the fact that power was bounded by duties. House Garamov accepted stewardship alongside obligations to defend the valleys, maintain public works and respect community rights. The Seven Hearths retained a mandate of representation and appeal. The Crown bound itself to the settlement. The exact date, casualty list, full belligerent roster, Maelor’s lifespan and his later genealogy remain unassigned; the modern Domain’s survey figures must not be projected backwards into his era.'
    ],
    facts: [
      'The First Compact had three institutional assents: House Garamov, the Seven Hearths and the Crown of Garam.',
      'The Three Hands were Maelor Garamov, First Speaker Ysara Venn and Lord Chancellor Odran Vaust.',
      'The full genealogy from Maelor to Vane Garamov remains unproven.',
      'The modern 18,240 km² survey is not an ancient boundary record.'
    ],
    sources: ['docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md', 'docs/THREE_HANDS_OF_THE_FIRST_COMPACT.md', 'docs/FIRST_GENERATIONS_HOUSE_GARAMOV.md'],
    related: ['Maelor Garamov', 'Ysara Venn', 'Odran Vaust', 'Seven Hearths', 'First Garamov Compact']
  },
  {
    id: 'crown-occupation',
    era: 'Later generations · sequence unresolved',
    title: 'The Occupation and the First Vacancy',
    deck: 'The Domain’s self-government was suppressed in practice; the First Compact was not lawfully repealed.',
    status: 'Established constitutional fact; details intentionally unresolved',
    paragraphs: [
      'In later generations the Crown imposed military occupation and dissolved the Domain’s self-government in practice. The founding settlement was breached; the records do not establish a lawful repeal of the First Compact. This distinction matters. The physical mountain country continued to exist, as did its settlements, mines, passes, workshops and watersheds, but the existence of those places does not prove that the old sovereign administration survived intact.',
      'The First Compact Scroll remained a contested legal relic. Its complete custody chain through the occupation is incomplete, and the surviving evidence does not provide a full list of royal governors, a definitive occupation campaign or a precise date for the loss of autonomy. The First Vacancy is similarly unresolved: the successor’s identity, kinship, date and proceedings are not established. No civil war, regnal list or direct line of descent should be invented to fill those gaps.',
      'The family name endured as memory of the First Compact rather than as proof of continuous sovereign possession. Later Garamovs could preserve a name, recollection and claim to the old settlement without holding a hereditary ducal office or controlling Blackthorne Keep. The eventual restoration therefore required public mandate and a renewed constitutional settlement; it could not be explained as an automatic inheritance.'
    ],
    facts: [
      'Occupation dissolved self-government in practice and breached the Compact; it did not lawfully repeal it.',
      'The occupation’s exact monarch, date, campaign and administrative sequence remain unresolved.',
      'The First Vacancy and the genealogy from Maelor to Vane are not filled by speculation.',
      'The First Compact Scroll’s custody chain is incomplete.'
    ],
    sources: ['docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md', 'docs/FIRST_GENERATIONS_HOUSE_GARAMOV.md', 'docs/GARAMOV_SECOND_FOUNDING_CANON.md'],
    related: ['First Garamov Compact', 'First Vacancy', 'Crown of Garam', 'House Garamov']
  },
  {
    id: 'roderan-elira',
    era: 'Eldar’s childhood · age 15 turning point',
    title: 'Roderan and Elira — The Common-Born Garamov Family',
    deck: 'Their authority came from work, service and the people who trusted them—not inherited sovereignty.',
    status: 'Binding family history',
    paragraphs: [
      'By Eldar’s generation the Garamovs were common-born in social standing. The family retained its name and the memory of the old Compact, but did not possess an uninterrupted hereditary sovereign title. Roderan Garamov entered Garam’s military through service and rose to become Lord Marshal of the Frost-Vanguard, an elite imperial field formation. His rank was earned. He was not Grand Duke, Warden-Lord or sovereign of the Domain.',
      'Roderan defended unpaid veterans, opposed uncompensated requisition from mountain households and refused punitive orders against communities whose obligations had been met. King Arveth II treated that refusal as treason. When Eldar was fifteen, Arveth ordered Roderan tried and publicly executed. Eldar witnessed the execution. This was not a battlefield death, illness or a death in an inherited ducal office.',
      'Elira Garamov was also common-born. Her work had been in field medical support, supply accounting and casualty records. At the time of Roderan’s execution Arveth’s custody command seized her as a hostage under the authority of Lord Marshal Bastian Harrow. She was not a Duchess and was not a ceremonial consort; the surviving record describes a working woman whose professional habits later became a form of resistance.',
      'During captivity Elira secretly preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and Crown orders. These papers became known as the Field Names Ledger. Bitterglass is the name of the administrative custody network, not a mapped town. The surviving ledger material is fragmentary and requires provenance review. Its force comes from the possibility of corroboration, not from a claim that every page is complete or self-authenticating.'
    ],
    facts: [
      'Roderan was a common-born career soldier and Lord Marshal of the Frost-Vanguard.',
      'Elira was a common-born field medical and supply-records worker.',
      'Roderan was executed by order of Arveth II when Eldar was 15; Elira was seized as a hostage.',
      'The Field Names Ledger is fragmentary; Bitterglass is a custody network, not a settlement.'
    ],
    sources: ['docs/GARAMOV_SECOND_FOUNDING_CANON.md', 'ELDAR_GARAMOV_CANON.md', 'docs/ELDAR_GARAMOV_BIOGRAPHY_CANON_LEDGER.md'],
    related: ['Roderan Garamov', 'Elira Garamov', 'Eldar Garamov', 'Serella Garamov', 'Toğrul Garamov', 'Bastian Harrow', 'Field Names Ledger']
  },
  {
    id: 'resistance-years',
    era: 'Eldar’s ages 15–20',
    title: 'The Mountain Resistance and Frostgate Relief',
    deck: 'The years between the family rupture and Blackthorne’s recovery were years of survival, local trust and earned command.',
    status: 'Established pre-campaign history',
    paragraphs: [
      'After the execution and seizure, Eldar, Serella and eleven-year-old Toğrul escaped the purge and entered the mountain resistance. Eldar was not an heir waiting for an inherited restoration. He was a common-born young man whose standing had to be earned among communities facing occupation, disrupted supply and the danger of being treated as military stores rather than people with rights.',
      'At eighteen, Eldar independently led Frostgate Relief. Thirty mounted escorts and pack-mules went into the storm-damaged Rimegate gorge. All forty-two trapped Ironvein miners and winter travellers were brought out alive after a fourteen-hour return operation. Two escorts died and seven were wounded. The operation was not commissioned by Roderan, who had already been executed, and it was not carried out by a Black Banner that had not yet been founded.',
      'The number forty-two appears in another Domain story: the later Collapse of Shaft Nine trapped forty-two miners. These are two separate incidents. Frostgate Relief is a rescue of miners and travellers in the Rimegate gorge; Shaft Nine is an industrial disaster at a different site. The shared number is not permission to merge their casualties, locations or witnesses.',
      'The resistance years should be read through the surviving local accounts, route records, household histories and later testimony. They establish a period of dangerous work and developing command, but they do not authorize the invention of a complete resistance roster, a hidden army or unrecorded battles to fill each year.'
    ],
    facts: [
      'Frostgate Relief occurred at Eldar’s age 18.',
      'Thirty mounted escorts; all 42 trapped miners and travellers rescued; fourteen-hour return; two escorts killed and seven wounded.',
      'Frostgate Relief and the Collapse of Shaft Nine are separate events.',
      'The Black Banner was founded later, at Eldar’s age 21.'
    ],
    sources: ['docs/GARAMOV_SECOND_FOUNDING_CANON.md', 'manuscript/eldar-garamov/README.md', 'WORLD_ATLAS_SEVEN_EMPIRES.md'],
    related: ['Eldar Garamov', 'Frostgate Relief', 'Rimegate Road', 'Ironvein', 'Toğrul Garamov', 'Serella Garamov']
  },
  {
    id: 'recovery-and-provisional-government',
    era: 'Eldar age 20',
    title: 'The Recovery of Blackthorne Keep',
    deck: 'The restoration began with a public mandate and provisional government, not a bloodline claim.',
    status: 'Established pre-campaign history',
    paragraphs: [
      'At twenty, after five years of resistance, Eldar and allied mountain communities retook Blackthorne Keep, then a Crown-held garrison. The recovery depended on local organizers, route control, stores, authenticated reports and the Seven Hearths. The event restored a physical seat; it did not by itself settle every question of constitutional recognition.',
      'Eldar became Provisional Warden and military protector by public mandate. With the Seven Hearths he established a provisional administration, beginning twelve years of de facto restored government before the Campaign Day 1 opening. He did not inherit Roderan’s military office or receive an automatic throne from Maelor’s blood. His later Grand Dukedom was formally recognized through the Second Garamov Compact at age twenty-five.',
      'King Rovan III was already reigning by the time of Eldar’s age-twenty meeting at Frostgate Outer Hall. Rovan did not order Roderan’s execution and did not lead the Red Thaw invasion. King Arveth II is the former ruler responsible for the execution and later claimant who returned to lead the invasion. The two kings must never be conflated.',
      'The present-day survey was remeasured, reconciled and authenticated during the restoration. Its 18,240 km² area, 565 km frontier and named survey markers describe the modern Domain, not the exact land measurements of Maelor’s lifetime.'
    ],
    facts: [
      'Blackthorne Keep was recovered at Eldar’s age 20.',
      'Eldar became Provisional Warden and military protector by public mandate.',
      'Rovan III was already reigning at the age-twenty meeting.',
      'The modern Great Garamov Survey belongs to the restoration era.'
    ],
    sources: ['docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md', 'docs/GARAMOV_SECOND_FOUNDING_CANON.md', 'WORLD_ATLAS_SEVEN_EMPIRES.md'],
    related: ['Blackthorne Keep', 'Blackthorne Ward', 'Seven Hearths', 'Eldar Garamov', 'King Rovan III']
  },
  {
    id: 'black-banner-founding',
    era: 'Eldar age 21 onward',
    title: 'The Black Banner — From Founding Oath to the Academy',
    deck: 'The Brotherhood is built through qualification, discipline and finite human service.',
    status: 'Established institution; later development remains campaign-dependent',
    paragraphs: [
      'At twenty-one, Eldar and the founding circle established the Black Banner as a separate voluntary, oath-bound brotherhood. Its earliest founding body comprised about six hundred experienced volunteers. It was not the mountain resistance under another name and was not the Lost Brotherhood. Over the following decade it grew to the established Campaign Day 1 total of one thousand sworn members: eight hundred field billets and a two-hundred-person central cadre.',
      'The Blackthorne Academy of Arms and Service, commonly called the Black Banner Academy, is the Domain’s principal military school and the exclusive official qualification institution for sworn Bannermen. It also teaches Domain military and security personnel—Wardens, engineers, signals staff, military surgeons, scouts and logistics specialists—without merging those establishments. Attendance at the same campus does not make a Domain security student a Bannerman.',
      'Master Edran Thalen, age fifty-six at Campaign Day 1, is the Academy’s headmaster and First Preceptor. His gift is diagnosis and instruction: he identifies the technical, physical or judgment fault holding a student back, then shapes instruction around that student. His story is not one of effortless superiority. He began as an unsuccessful student and built his method through observation, recorded errors and deliberate correction.',
      'The qualification floor is exacting: every candidate must achieve at least 91/100 in each of the twelve recognized combat skills. There is no average, offset or honorary exception. The opening thousand are established graduates, but the archive must not fabricate individual historical examinations or graduation dates. New graduates may fill a documented vacancy; the Academy does not create troops simply by graduating a class.'
    ],
    facts: [
      'The Black Banner was founded at Eldar’s age 21, initially with about 600 volunteers.',
      'Campaign Day 1 establishment: 1,000 sworn; 800 field billets; 200 central cadre.',
      'The Domain’s 700 permanent security personnel remain separate.',
      'All twelve combat skills must individually meet the 91/100 qualification floor.'
    ],
    sources: ['docs/BLACKTHORNE_ACADEMY_CANON.md', 'game/blackthorne-academy.js', 'ELDAR_GARAMOV_CANON.md', 'docs/GARAMOV_SECOND_FOUNDING_CANON.md'],
    related: ['Black Banner', 'Blackthorne Academy', 'Edran Thalen', 'Eldar Garamov', 'Cedric Ravenshield', 'Toğrul Garamov']
  },
  {
    id: 'red-thaw-second-compact',
    era: 'Eldar age 25',
    title: 'The Red Thaw and the Second Garamov Compact',
    deck: 'A defeated claimant’s invasion ends in a renewed constitutional settlement.',
    status: 'Completed pre-campaign event; casualty return remains provisional',
    paragraphs: [
      'At twenty-five, King Arveth II—deposed after Roderan’s execution and later acting as a claimant—returned at the head of a fourteen-thousand-person coalition of allied Lesser Crown contingents and contracted formations. The coalition comprised 4,500 vanguard, 5,500 supporting host and 4,000 rear and logistics personnel. It was not Garam’s Imperial Army and did not create a new polity or border.',
      'The existing Domain forces were deployed, not expanded for the sake of the story. Eldar mobilized 650 Bannermen from the already established 1,000-sworn Brotherhood. Four hundred Domain defenders came from the existing 700-person security establishment: 270 Wardens and boundary personnel, plus 130 fort garrison personnel. Toğrul remained Eldar’s household champion and was excluded from both military totals. Torren Reed supplied reconnaissance; Harlan Wycliffe managed stores and movement. Korvin Varga directed the external Frost-Ledger Closure against verified passages beyond the closed frontier; the Deep Reach supplied no troops and opened no entrance inside the surveyed Domain.',
      'The provisional return records 5,200 enemy dead and 8,800 surrendered. Of the 650 Bannermen mobilized, 34 are provisionally recorded killed and 71 wounded. Of the 400 Domain defenders, 48 are provisionally recorded killed; the Domain wounded total remains unverified. Unlisted remainder does not mean every person was unwounded. These are provisional records, not final named-roll adjudications. No exact civilian death total is established.',
      'Arveth died armed and actively resisting after refusing surrender; Eldar did not execute a prisoner. After the victory, Eldar, the Seven Hearths and King Rovan III sealed the Second Garamov Compact. The instrument renewed the principles of the First Compact and restored formal recognition of the bounded Domain. Eldar received the Grand Dukedom through this constitutional settlement, not inheritance. The Second Compact restored recognition; it did not make the earlier occupation lawful or erase its harms.'
    ],
    facts: [
      'Arveth II, not Rovan III, led the invasion and died while actively resisting.',
      'All force figures are drawn from existing establishments; no new troop pools are created.',
      'The listed casualty values remain provisional; civilian totals remain unknown.',
      'The Second Compact was sealed by Eldar, the Seven Hearths and Rovan III.'
    ],
    sources: ['docs/GARAMOV_SECOND_FOUNDING_CANON.md', 'docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md', 'docs/GARAMOV_WARS_AND_CAMPAIGNS_REGISTER.md', 'ELDAR_GARAMOV_CANON.md'],
    related: ['Red Thaw of Frostgate', 'War of the Broken Compact', 'King Arveth II', 'King Rovan III', 'Second Garamov Compact', 'Korvin Varga', 'Seven Hearths']
  },
  {
    id: 'field-names-ledger',
    era: 'Eldar ages 15–27 · recovery and adjudication remain evidence-bound',
    title: 'The Field Names Ledger',
    deck: 'A fragmentary record becomes a chain of questions that must be tested, not a ready-made verdict.',
    status: 'Established existence; contents and provenance remain incomplete',
    paragraphs: [
      'Elira’s work in field medical support, supply accounting and casualty records gave her a discipline of recording the individual behind an aggregate. During captivity in the Bitterglass network she secretly preserved names, last verified locations, custody transfers, missing soldiers, confiscated holdings and related Crown orders. The surviving resistance record calls the compilation the Field Names Ledger.',
      'The ledger is not a complete archive and it does not authenticate itself. Each fragment requires provenance: who kept it, when it was copied, whether the handwriting or seal is reliable, what its original context was, and whether an independent record supports it. A recorded absence can be meaningful without proving why a person disappeared. A missing signature is a question, not automatic evidence of a named culprit.',
      'The surviving history establishes that Elira was killed by loyalists in custody at Eldar’s age twenty-seven during a transfer within the Bitterglass network. The exact day, transfer site, witness list, body-recovery details and final disposition of every record remain unestablished. Bastian Harrow was stripped of command after the Red Thaw and remained alive under Rimegard protection at Campaign Day 1. The archive must not write him as already tried, dead, or free to command.',
      'Its strongest narrative use is institutional: family grief meets the demands of evidence, a public claim must survive scrutiny, and the people charged with preserving records must resist the temptation to force every fragment into one satisfying conclusion.'
    ],
    facts: [
      'Elira was killed in loyalist custody at Eldar’s age 27, not by natural illness.',
      'The surviving Field Names Ledger is fragmentary and requires authentication.',
      'Bitterglass is a custody network, not a settlement.',
      'Bastian Harrow was alive in Rimegard under protection at Campaign Day 1.'
    ],
    sources: ['docs/GARAMOV_SECOND_FOUNDING_CANON.md', 'docs/ELDAR_GARAMOV_BIOGRAPHY_CANON_LEDGER.md', 'docs/ELDAR_GARAMOV_HISTORICAL_TESTIMONY_CHRONOLOGY_PROVENANCE_MATRIX.md'],
    related: ['Elira Garamov', 'Field Names Ledger', 'Bitterglass', 'Bastian Harrow', 'Eldar Garamov', 'Serella Garamov']
  }
]);

export const FANDOM_DOMAIN_LOCATION_STORIES = Object.freeze([
  {
    id: 'blackthorne-ward',
    title: 'Blackthorne Ward — The Town Beneath the Keep',
    role: 'Civic and institutional seat',
    paragraph: 'Blackthorne Ward is the seat-town below Blackthorne Keep, not another name for the fortress. Its recorded population is 4,400 and its garrison is 180. Its civic life contains the Garamov Mint and Weighhouse, Blackthorn Infirmary and Herb House, Hall of Petitions and High Court, Winter Reserve Granaries and Blackthorne Academy. These are Ward institutions; they are not duplicated as additional facilities inside the Keep. Their stories concern the difference between an account, a physical store, a court finding, a medical treatment and an authorized military order.',
    tension: 'A ledger can record an allocation without proving delivery; a petition can raise an issue without establishing a finding; a training place does not confer military enlistment.',
    people: ['Aliya Jamiyeva', 'Ysabet Marlowe', 'Halric Sorne', 'Aveline Dorr', 'Mistress Elowen', 'Edran Thalen', 'Harlan Wycliffe'],
    sources: ['docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md', 'docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md', 'docs/BLACKTHORNE_ACADEMY_CANON.md'],
    mapQuery: 'Blackthorne Ward'
  },
  {
    id: 'blackthorne-keep',
    title: 'Blackthorne Keep — The Recovered Sovereign Seat',
    role: 'Ancestral fortress and sovereign seat',
    paragraph: 'Blackthorne Keep is the ancestral fortress above the Ward. Its recorded population is 650 and its garrison is 420. Its established mapped infrastructure includes the Sovereign Seat, Great Survey Archive and Black Banner Bastion; its named spaces include the Garamov Family Vault, Training Yard and Armoury, Upper Library and Map-Vault, High Battlements and Aliya’s Rose Garden. The fourteen Great Survey district sheets and 121 principal-pillar records belong to the Survey Archive. Serella’s Dynastic Register is a separate institutional record, and Vane Garamov’s family recollection cannot authenticate a document by age or surname alone.',
    tension: 'The Keep recovered at Eldar’s age 20 became the seat of provisional restored government. Its fortress population and garrison must remain distinct from the Ward below it and from Domain-wide military establishments.',
    people: ['Eldar Garamov', 'Aliya Jamiyeva', 'Serella Garamov', 'Toğrul Garamov', 'Vane Garamov', 'Harlan Wycliffe', 'Halric Sorne'],
    sources: ['docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md', 'docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md', 'WORLD_ATLAS_SEVEN_EMPIRES.md'],
    mapQuery: 'Blackthorne Keep'
  },
  {
    id: 'frostgate-system',
    title: 'Frostgate — The Threshold of Law',
    role: 'External meeting place, exchange yard and controlled mountain entrance',
    paragraph: 'The physical and procedural chain is Frostgate Outer Hall, Frostgate Exchange Yard, Frostgate Gateworks, then Frostgate Citadel. The Outer Hall is outside the surveyed boundary and is the place where authorized envoys can meet without entering the Domain. The Exchange Yard is the commercial transfer point; the Gateworks control the physical threshold and inspection procedure; Frostgate Citadel is the principal authorized mountain entrance inside the Domain. An audience at the Outer Hall is not entry into the Domain. The Rimegate Road measures 112 kilometres between Frostgate and Blackthorne Ward. Its signal chain includes the High Beacon and Outer Signal; a relay copy is not the same thing as a direct sighting.',
    tension: 'A delayed signal, mismatched beacon book or incomplete customs receipt can create a serious institutional problem without automatically proving an invasion or sabotage. Torren Reed, Odran Voss and Harlan Wycliffe test different parts of the evidence chain.',
    people: ['Torren Reed', 'Odran Voss', 'Harlan Wycliffe', 'Haldor Greystone', 'Sorenna Mintward', 'Eldar Garamov'],
    sources: ['docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md', 'WORLD_ATLAS_SEVEN_EMPIRES.md'],
    mapQuery: 'Frostgate'
  },
  {
    id: 'greybridge',
    title: 'Greybridge — Stone, Road and Winter Grain',
    role: 'Strategic bridge and supply corridor',
    paragraph: 'Greybridge Bastion and Greybridge Stone Bridge protect a western movement and supply connection. The Greybridge Road measures 61 kilometres. The Domain’s estimated annual staple need is 5,800–6,800 tonnes; a normal local harvest supplies about 55–65 percent, leaving 35–45 percent to imports. Principal winter stores are normally planned within 1,700–2,100 tonnes, and the Campaign Day 1 store register opens at 1,900 tonnes. That 1,900-tonne figure is a physical store at the opening, not annual need and not proof that a dispatched import has arrived. Dispatch, bridge crossing, accepted receipt, payment and stock-on-hand are separate events.',
    tension: 'A convoy can be dispatched but delayed; a bridge can be passable but overloaded; an invoice can be paid while a delivery remains disputed. Harlan Wycliffe records movement and delivery; Ysabet Marlowe controls accounts and payment; Aveline Dorr carries local household concerns; Aliya retains her civil remit under the Writ.',
    people: ['Harlan Wycliffe', 'Ysabet Marlowe', 'Aveline Dorr', 'Aliya Jamiyeva', 'Eldar Garamov'],
    sources: ['docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md', 'WORLD_ATLAS_SEVEN_EMPIRES.md'],
    mapQuery: 'Greybridge'
  },
  {
    id: 'widows-notch',
    title: 'Widow’s Notch — The Sealed Track and the Records of the Wall',
    role: 'Sealfort, boundary defences and a protected historical record',
    paragraph: 'The established assets are Widow’s Notch Sealfort, Widow’s Wall Tower, Widow’s Shelf Post and Stone Widow Notch, P-116. The Widow’s Notch Track is 19 kilometres long, condemned and sealed. It is not a lawful route and a historical battle does not authorize its reopening. At Eldar’s age 24, the nine-hour defence rescued fourteen Domain Wardens; eleven sworn Bannermen died and twenty-two were wounded. Eldar was wounded through the right shoulder-lames. Toğrul, age 20, was in Eldar’s separate household detail, not a Banner field company; the operation was also Toğrul’s first meeting with Ser Kael Draven, then 27. The later 48-hour Night Watch of Widow’s Wall was a different operation and must not be folded into the nine-hour defence.',
    tension: 'The story is about watch records, witness protection, the boundary and the cost of holding a sealed line. The hostile field leaders are recorded only as “Veyr” and “Salk”; their legal identities, affiliation and sponsor remain unconfirmed.',
    people: ['Eldar Garamov', 'Toğrul Garamov', 'Ser Kael Draven', 'Torren Reed', 'Odran Voss'],
    sources: ['docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md', 'docs/TOGRUL_KAEL_SHARED_HISTORY_REGISTER.md', 'ELDAR_GARAMOV_CANON.md'],
    mapQuery: "Widow's Notch"
  },
  {
    id: 'ironvein',
    title: 'Ironvein — The Hearth That Never Cools',
    role: 'Industrial town, foundry and mining district',
    paragraph: 'Ironvein began as a seasonal clan smelting camp during the War of the Broken Passes. Under Maelor, the Ironvein Smelter Charter made the works a permanent industrial town and standardized weapon-iron and coin-blank purity. During Arveth II’s occupation, provosts tried to strip the master-smiths’ charter; the guild banked the great bloomeries cold for forty days, demonstrating that coercion could not replace skilled labour. Hadrik Stonehand keeps the temper-ledgers. Bramwell and Maren Cinderwright tend Forge Row’s furnace craft. Darek Halverson, disabled in a pre-Banner cave-in at Redvein Mine, now inspects Deep Crown supports and shift safety. The Collapse of Shaft Nine trapped forty-two miners; it is not the age-eighteen Frostgate Relief.',
    tension: 'The Coldflame Seam Dilemma weighs forced winter-steel output and its treasury/armoury benefit against gas and collapse risk, or a timber-shoring rota that slows output for sixty days while improving safety and preserving guild trust. No extra miners, mine, production baseline or military reserve is created.',
    people: ['Hadrik Stonehand', 'Dorrik Vask', 'Darek Halverson', 'Bramwell Cinderwright', 'Maren Cinderwright'],
    sources: ['WORLD_ATLAS_SEVEN_EMPIRES.md', 'docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md'],
    mapQuery: 'Ironvein'
  },
  {
    id: 'grimwater',
    title: 'Grimwater — The Ledger of the Falling River',
    role: 'Millworks, water rights and communal grain-and-timber trust',
    paragraph: 'Grimwater grew around a basalt gorge where glacial meltwater drops through the basin. The First Garamov Compact converted contested toll-weir rights into a communal grain-and-timber trust. Guildmistress Tamsin Brookwright measures flour yield precisely and refuses to grind uninspected grain; Master Sawyer Corin Vance manages water-driven saws whose beams supply bridge repairs, including Greybridge. The Bell of the Sluice marks the working day. The Sluice-Gate Rationing Crisis forces a choice between emergency flour milling for civilian rations in Blackthorne Ward and preserving tannery and timber-saw capacity for military leather and siege-timber repair. The choice changes existing settlement and institutional ledgers; it does not create grain from nothing.',
    tension: 'A water allocation has downstream consequences. A choice that protects civilian flour can delay materials; a choice that protects saw and tannery work can tighten immediate food processing. The archive should show who is affected rather than reducing the town to a resource icon.',
    people: ['Tamsin Brookwright', 'Corin Vance', 'Aliya Jamiyeva', 'Aveline Dorr', 'Harlan Wycliffe'],
    sources: ['WORLD_ATLAS_SEVEN_EMPIRES.md', 'docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md'],
    mapQuery: 'Grimwater'
  },
  {
    id: 'crowglass',
    title: 'Crowglass Forest — The Lantern Law',
    role: 'Western forest screen and local guide network',
    paragraph: 'Crowglass Forest remains dense conifer country with recurring valley fog known locally as the Blind Fog. During Eldar’s resistance between ages fifteen and twenty, tracks around Wolfcross, Pinefall and Longdark sheltered scouts, couriers and early volunteers while Crown troops held the stone keeps. Longdark is a forest locality and trail, not a separate settlement or map pin. Matriarch Brenna Wolfwalker is Wolfcross’s senior tracker; she taught Eldar to read wind-scoured snow, broken twig and animal sign and keeps a carved tally of scouts who did not return. Lantern-Law requires a traveller leaving a blazed pine trail after dusk to carry a horn-lantern and sworn guide. The forest is not haunted; its danger comes from terrain, weather, poor visibility and human choices.',
    tension: 'The Vanished Patrol of Crowglass Track remains unresolved. Rusted belt-buckles were later found stacked beside a boundary cairn, but no bodies or explanation were recorded. The Smugglers’ Blaze concerns unlicensed blazes bypassing Frostgate Exchange Yard; a response must balance tariff control, reconnaissance and village trust.',
    people: ['Brenna Wolfwalker', 'Hobb Kettlefold', 'Odran Voss', 'Torren Reed'],
    sources: ['WORLD_ATLAS_SEVEN_EMPIRES.md', 'docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md'],
    mapQuery: 'Crowglass Forest'
  },
  {
    id: 'whitebarrow',
    title: 'Whitebarrow and Gatewatch — The Scarred Granary',
    role: 'Historical atrocity, rebuilt granary and restitution record',
    paragraph: 'During the Red Thaw at Eldar’s age twenty-five, Arveth II’s vanguard destroyed Whitebarrow’s communal winter granary and committed atrocities at Whitebarrow and Gatewatch. No exact civilian death total is established. Reeve Aldous Barrowman survived, helped rebuild the stone grain terraces and later supplied evidence for restitution against the surviving administrations of participating Lesser Crown contingents. Gatewatch remains an existing watch-post landmark, not a new village. The rebuilt granary preserves the Ash-Grain Cellar, a scorched foundation stone set into the doorway as a material reminder of the destruction and the obligation to store food before winter.',
    tension: 'The Whitebarrow Restitution Envoy dilemma asks whether Eldar accepts discounted silver marks for the treasury while public restitution remains unfinished, or refuses the bargain and demands full grain restitution for affected families. Restitution is not charged to Rovan III’s Garam treasury and does not absolve an unrecorded party.',
    people: ['Aldous Barrowman', 'Elspeth of Gatewatch', 'Eldar Garamov', 'King Arveth II'],
    sources: ['WORLD_ATLAS_SEVEN_EMPIRES.md', 'docs/GARAMOV_SECOND_FOUNDING_CANON.md', 'docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md'],
    mapQuery: 'Whitebarrow'
  }
]);

export const FANDOM_DOMAIN_INSTITUTIONAL_STORIES = Object.freeze([
  {
    id: 'compact-and-courts',
    title: 'The Compact, Seven Hearths and High Court',
    paragraph: 'The Domain’s constitutional identity rests on more than the sovereign’s command. The Compact defines the bounded jurisdiction; the Seven Hearths provide community representation and a mandate for petitions; the High Court provides independent judicial review, evidence discipline, appeals and remedies. A petition is not a verdict, the Speaker is not a judge, and the sovereign’s authority does not convert disputed evidence into a finding.',
    people: ['Eldar Garamov', 'Aveline Dorr', 'Halric Sorne', 'Serella Garamov'],
    sources: ['docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md', 'docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md', 'docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md']
  },
  {
    id: 'household-and-ledgers',
    title: 'The Household — Separate Hands, Separate Accounts',
    paragraph: 'House Garamov is a working sovereign household, not a checklist of invented named servants. Existing named office-holders retain their jurisdictions while unnamed domestic, craft, medical, stable, estate, records and service groups perform the everyday work. Aliya’s civil Writ, Serella’s dynastic register, Ysabet’s treasury audit, Harlan’s quartermaster and survey duties, Halric’s judicial authority and Eldar’s sovereign command are not interchangeable. The archive must distinguish authority to approve, custody of an object, verification of a record, payment and physical delivery.',
    people: ['Eldar Garamov', 'Aliya Jamiyeva', 'Serella Garamov', 'Ysabet Marlowe', 'Harlan Wycliffe', 'Halric Sorne'],
    sources: ['docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md', 'docs/GARAMOV_DOMAIN_PRIORITY_AUDIT.md', 'ELDAR_GARAMOV_CANON.md']
  },
  {
    id: 'black-banner-ledger',
    title: 'The Banner and Domain Security — Two Establishments',
    paragraph: 'The Black Banner is Eldar’s oath-bound brotherhood; Domain permanent security is a separate establishment. The Banner’s 1,000 sworn members comprise 800 field billets and a 200-person central cadre. Domain permanent security totals 700. The Academy is the Banner’s exclusive official qualification route, but also teaches Domain military and security staff without merging their rolls. Toğrul remains Eldar’s household champion outside Banner and security totals. Any story about a muster, casualty, relief, vacancy or replacement must reconcile to the correct establishment.',
    people: ['Eldar Garamov', 'Cedric Ravenshield', 'Toğrul Garamov', 'Edran Thalen'],
    sources: ['docs/BLACKTHORNE_ACADEMY_CANON.md', 'docs/GARAMOV_HOUSEHOLD_ADMINISTRATION.md', 'ELDAR_GARAMOV_CANON.md']
  }
]);

export const FANDOM_CANONICAL_TIMELINE = Object.freeze([
  { age: null, label: 'First founding', title: 'Maelor and the First Garamov Compact', summary: 'The Chain-Breaker, the Three Hands and the reciprocal founding settlement. Exact date and later genealogy remain unassigned.' },
  { age: null, label: 'Later generations', title: 'Crown occupation and the First Vacancy', summary: 'The Domain’s self-government is suppressed in practice; the First Compact is breached, not lawfully repealed. The succession chain remains incomplete.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.execution, label: 'Eldar 15', title: 'Roderan’s execution and Elira’s seizure', summary: 'Arveth II orders Roderan publicly executed; Elira is seized by the Bitterglass custody command. Toğrul is 11.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.frostgateRelief, label: 'Eldar 18', title: 'Frostgate Relief', summary: 'Thirty mounted escorts and pack-mules bring all 42 trapped miners and travellers out; two escorts die and seven are wounded.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.blackthorneRecovery, label: 'Eldar 20', title: 'Blackthorne Keep recovered', summary: 'Eldar and allied mountain communities retake the Keep; Eldar is chosen as Provisional Warden by public mandate.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.blackBannerFounding, label: 'Eldar 21', title: 'The Black Banner founded', summary: 'A separate oath-bound brotherhood begins with about 600 experienced volunteers; it is not the resistance or Lost Brotherhood.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.widowNotch, label: 'Eldar 24', title: 'Widow’s Notch', summary: 'The nine-hour defence and the separate household detail are recorded; Toğrul first meets Ser Kael Draven.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.redThawAndSecondCompact, label: 'Eldar 25', title: 'Red Thaw and Second Compact', summary: 'Arveth II’s claimant coalition is defeated; Eldar, the Seven Hearths and Rovan III seal the Second Compact.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.unforgivenMistake, label: 'Eldar 26', title: 'The Unforgiven Mistake', summary: 'A fixed later biography anchor; do not invent an exact day or rewrite its established consequences.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.eliraDeath, label: 'Eldar 27', title: 'Elira dies in custody', summary: 'Loyalists kill Elira during a Bitterglass transfer; the Field Names Ledger remains fragmentary.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.greybridge, label: 'Eldar 28', title: 'Greybridge', summary: 'The established Greybridge history follows; preserve its recorded sequence and consequences.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.aliyaMarriage, label: 'Eldar 31', title: 'Eldar and Aliya marry', summary: 'Their established marriage precedes Campaign Day 1; do not imply that later proposals altered its status.' },
  { age: GARAMOV_SECOND_FOUNDING_CANON.timeline.campaignStart, label: 'Campaign Day 1', title: 'Late Autumn · 06:00 · Dawn Watch', summary: 'The chronicle opens at Blackthorne Keep before Eldar receives physical confirmation of Aldric III’s death.' }
]);

export const FANDOM_MANUSCRIPT_TRACKS = Object.freeze([
  {
    title: 'Part I — The Straight Road Through Bone',
    kind: 'Ancient-era chronology',
    path: 'manuscript/part-i/README.md',
    description: 'The ancient-era Valedorn sequence. It remains separate from Eldar’s lifetime; the master index and chapter register govern its source installments, legacy identifiers and editorial status.'
  },
  {
    title: 'Eldar Garamov — Complete Life',
    kind: 'Lifetime narrative',
    path: 'manuscript/eldar-garamov/README.md',
    description: 'The age-anchored life narrative, including childhood, family, resistance, Blackthorne’s recovery, the Black Banner and the established pre-campaign years.'
  },
  {
    title: 'Completed Character Viewpoints',
    kind: 'Registered full-length chapters',
    path: 'manuscript/character-development/chapters/README.md',
    description: 'The saved-file completion register identifies controlling viewpoint, verified word count, chronology and completion status. Supplementary scenes are not mislabeled as completed full-length chapters.'
  },
  {
    title: 'Expanded Character Journeys',
    kind: 'Supplementary histories and story cycles',
    path: 'manuscript/character-development/expanded-journeys/README.md',
    description: 'Scene-ready histories, connected ensemble arcs, relationship and memory guidance, and authorial story cycles. A development target is not automatically an event in campaign memory.'
  },
  {
    title: 'Manuscript Master Index',
    kind: 'Navigation and editorial contract',
    path: 'manuscript/INDEX.md',
    description: 'The authoritative index separating the ancient-era track, Eldar’s lifetime, full-length viewpoints and supplementary materials.'
  }
]);

export const FANDOM_BOOK_REFERENCE = Object.freeze({
  meta: CHRONICLE_BOOK_META,
  parts: CHRONICLE_BOOK_PARTS,
  chapters: CHRONICLE_BOOK_CHAPTERS,
  dramatisPersonae: CHRONICLE_DRAMATIS_PERSONAE,
  gazetteer: CHRONICLE_CONTINENTAL_GAZETTEER,
  surveySectors: CHRONICLE_SURVEY_SECTORS,
  milestones: HISTORICAL_MILESTONES_CODEX,
  landmarks: DOMAIN_AND_CONTINENTAL_LANDMARKS,
  stats: getChronicleBookStats()
});

export const FANDOM_ARCHIVE_REGISTRIES = Object.freeze({
  founding: GARAMOV_SECOND_FOUNDING_CANON,
  foundingTimeline: GARAMOV_SECOND_FOUNDING_TIMELINE,
  academy: Object.freeze({
    institution: BLACKTHORNE_ACADEMY,
    headmaster: Object.freeze({
      id: ACADEMY_HEADMASTER.id,
      name: ACADEMY_HEADMASTER.name,
      ageAtCampaignStart: ACADEMY_HEADMASTER.ageAtCampaignStart,
      title: ACADEMY_HEADMASTER.title,
      role: ACADEMY_HEADMASTER.role,
      biography: ACADEMY_HEADMASTER.biography,
      philosophy: ACADEMY_HEADMASTER.philosophy,
      commandAuthority: ACADEMY_HEADMASTER.commandAuthority
    }),
    darian: Object.freeze({
      id: DARIAN_GARAMOV_TRAINING_PROFILE.id,
      ageAtCampaignStart: DARIAN_GARAMOV_TRAINING_PROFILE.ageAtCampaignStart,
      personalInstructorId: DARIAN_GARAMOV_TRAINING_PROFILE.personalInstructorId,
      supervision: DARIAN_GARAMOV_TRAINING_PROFILE.supervision,
      academyRecruit: DARIAN_GARAMOV_TRAINING_PROFILE.academyRecruit,
      blackBannerCandidate: DARIAN_GARAMOV_TRAINING_PROFILE.blackBannerCandidate,
      blackBannerMember: DARIAN_GARAMOV_TRAINING_PROFILE.blackBannerMember,
      commandAuthority: DARIAN_GARAMOV_TRAINING_PROFILE.commandAuthority,
      currentAbility: DARIAN_GARAMOV_TRAINING_PROFILE.currentAbility,
      potential: DARIAN_GARAMOV_TRAINING_PROFILE.potential,
      rogueryBoundary: DARIAN_GARAMOV_TRAINING_PROFILE.rogueryBoundary,
      comparativeBoundary: DARIAN_GARAMOV_TRAINING_PROFILE.comparativeBoundary,
      sparringRecord: DARIAN_GARAMOV_TRAINING_PROFILE.sparringRecord
    }),
    facilities: ACADEMY_FACILITIES,
    skills: ACADEMY_COMBAT_SKILLS,
    qualificationFloor: BLACK_BANNER_QUALIFICATION_FLOOR,
    measures: ACADEMY_MEASURES
  }),
  deepReach: Object.freeze({
    origin: Object.freeze({
      attribution: 'Forgotten First Empire · Elyrathi Office of Deep Works',
      originalFunctions: Object.freeze(['Drainage and water management','Protected mineral transfer','Selected emergency storage','Limited military logistics']),
      postCollapse: 'After Elyrath fell, successor authorities sealed, flooded or divided access to the surviving works. The Seven Seals are historical and legal safeguards, not supernatural mechanisms.',
      modernRecovery: 'Korvin Varga, formerly an Ironvale Chief Sub-Surface Cartographer, spent seventeen years reclaiming viable fragments and organizing independent surveyors, miners, repair crews, waterway operators and specialist contractors under recorded work agreements.',
      surveyLimit: 'The modern operational survey is the most complete current account, not a complete map. Confirmed, restricted, unverified, collapsed and sealed works remain distinct.'
    }),
    areaEquivalentKm2: DEEP_REACH_AREA_EQUIVALENT_KM2,
    mappedArterialKm: DEEP_REACH_MAPPED_ARTERIAL_KM,
    surfaceEntrancesInsideDomain: DEEP_REACH_SURFACE_ENTRANCES_INSIDE_DOMAIN,
    layers: DEEP_REACH_LAYERS,
    measures: DEEP_REACH_FIVE_MEASURES,
    organizations: DEEP_REACH_WORK_ORGANIZATIONS,
    campaignArcs: DEEP_REACH_CAMPAIGN_ARCS,
    steward: Object.freeze({
      id: KORVIN_VARGA_CHARACTER.id,
      name: KORVIN_VARGA_CHARACTER.name,
      title: KORVIN_VARGA_CHARACTER.title,
      ageAtCampaignStart: KORVIN_VARGA_CHARACTER.ageAtCampaignStart,
      biography: KORVIN_VARGA_CHARACTER.biography,
      publicStance: KORVIN_VARGA_CHARACTER.publicStance,
      publicKnowledge: KORVIN_VARGA_CHARACTER.publicKnowledge,
      formativeHistory: Object.freeze([...KORVIN_VARGA_CHARACTER.formativeHistory])
    })
  }),
  surface: Object.freeze({
    locations: GAZETTEER_LOCATIONS,
    routes: GAZETTEER_ROUTES
  })
});

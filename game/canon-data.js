/**
 * Module 1 & Stage 0: Verified Canon Data Bridge
 * Reconciles the 10 Constitutional Core Story Cards (+ 1,015 Extended Story Cards = 1,025 total),
 * the expanded continental World Atlas, 52+ organized canonical JPG artworks (plus extended location/character plates),
 * and deterministic heraldic SVG fallback portraits.
 * Strictly zero external dependencies — pure ES6 module for browser & Node.
 */

import { GAZETTEER_LOCATIONS } from './world-gazetteer.js';
import { CHARACTER_LINEAGE_MAP } from './political-registry.js';
import { TOGRUL_GARAMOV_PORTRAIT, TOGRUL_GARAMOV_CANON } from './togrul-garamov-canon.js';
import { ALDRIC_III_CANON } from './aldric-iii-canon.js';
import { HALVAR_GARAMOV_PORTRAIT } from './halvar-garamov-canon.js';
import { CORVIN_GARAMOV_PORTRAIT } from './lord-corvin-garamov-canon.js';
import { PEAK_SIX_CHARACTERS } from './peak-six-character-canon.js';
import { INDEPENDENT_CAST_4 } from './independent-cast.js';
import { GARAMOV_FOUR_CHARACTERS } from './garamov-four-character-canon.js';
import { BLACKTHORNE_HOUSEHOLD_CHARACTERS } from './blackthorne-household-canon.js';
import { BLACKTHORNE_COURT_CHARACTERS, BLACKTHORNE_KEEP_SOCIAL_GROUPS as BLACKTHORNE_KEEP_SOCIAL_GROUPS_DATA } from './blackthorne-court-cast.js';
import { GARAMOV_FAMILY_CHARACTERS } from './garamov-family-canon.js';
export { TOGRUL_GARAMOV_CANON } from './togrul-garamov-canon.js';

export const ART_ASSETS = {
  characters: {
    eldar: 'assets/art/characters/His Sovereign Highness, Eldar Garamov, Grand Duke of House Garamov, Sovereign Ruler of the Garamov Domain, Commander and Sole Authority of the Black Banner, the Black Warrant, the Crown of Steel, and Principal Claim.jpg',
    maelor: 'assets/art/characters/Maelor Garamov, the legendary founder of the Garamov Domain known as The Chain-Breaker and The Measure-Keeper, a rugged, broad-shouldered former bonded mountain labourer turned founding leader.jpg',
    roderan: 'assets/art/characters/Roderan Garamov, the common-born decorated veteran and Lord Marshal of the Frost-Vanguard—who rose through frontier service rather than inherited ducal title—is the late father of Serella, El.jpg',
    elira: 'assets/art/characters/Elira Garamov, a composed, resilient common-born northern woman in her late thirties and field medical and supply-records keeper known as The Keeper of the Field Names.jpg',
    togrul: TOGRUL_GARAMOV_PORTRAIT,
    aliya: 'assets/art/characters/aliya-jamiyeva.jpg',
    cedric: 'assets/art/characters/cedric-ravenshield.jpg',
    eldarAliya: 'assets/art/characters/eldar-and-aliya.jpg',
    rovan: 'assets/art/characters/king-rovan-iii.jpg',
    isolde: 'assets/art/characters/queen-isolde-valemont.jpg',
    serellaCassian: 'assets/art/characters/serella-and-cassian.jpg',
    darius: 'assets/art/characters/darius-varkhan.jpg',
    arslan: 'assets/art/characters/arslan-temur.jpg',
    yseld: 'assets/art/characters/yseld-avarenne.jpg',
    talia: 'assets/art/characters/talia-ordel.jpg',
    ysra: 'assets/art/characters/ysra-hald.jpg',
    maelin: 'assets/art/characters/maelin-thornhart.jpg',
    torvan: 'assets/art/characters/torvan-keld.jpg',
    mahir: 'assets/art/characters/mahir-qadren.jpg',
    khasar: 'assets/art/characters/khasar-tegin.jpg',
    caelia: 'assets/art/characters/caelia-varden.jpg',
    dain: 'assets/art/characters/dain-orrow.jpg',
    haakon: 'assets/art/characters/haakon-greywake.jpg',
    garranVeld: 'assets/art/characters/garran-veld.jpg',
    serella: 'assets/art/characters/serella-garamov.jpg',
    cassian: 'assets/art/characters/cassian-garamov.jpg',
    garranHolt: 'assets/art/characters/garran-holt.jpg',
    hadrik: 'assets/art/characters/hadrik-stonehand.jpg',
    harlan: 'assets/art/characters/harlan-wycliffe.jpg',
    ysabet: 'assets/art/characters/ysabet-marlowe.jpg',
    elowen: 'assets/art/characters/mistress-elowen.jpg',
    lucien: 'assets/art/characters/lucien-veyne.jpg',
    odran: 'assets/art/characters/odran-voss.jpg',
    kael: 'assets/art/characters/kael-draven.jpg',
    aldwin: 'assets/art/characters/aldwin-crowe.jpg',
    seraphine: 'assets/art/characters/seraphine-ashford.jpg',
    hadran: 'assets/art/characters/hadran-keld.jpg',
    garrick: 'assets/art/characters/garrick-vane.jpg',
    tavianRusk: 'assets/art/characters/TAVIAN RUSK — “THE IRON THREAD”.jpg',
    arvenTalm: 'assets/art/characters/ARVEN TALM — “THE HEARTH VOICE”.jpg',
    kerranVale: 'assets/art/characters/KERRAN VALE — “THE IRON WRIT”.jpg',
    halvarGaramov: HALVAR_GARAMOV_PORTRAIT,
    corvinGaramov: CORVIN_GARAMOV_PORTRAIT
  },
  locations: {
    blackthorneKeep: 'assets/art/locations/blackthorne-keep.jpg',
    garamovDomain: 'assets/art/locations/garamov-domain.jpg',
    rimegard: 'assets/art/locations/rimegard.jpg',
    valedorn: 'assets/art/locations/valedorn.jpg',
    blackfen: 'assets/art/locations/blackfen.jpg',
    goldmere: 'assets/art/locations/goldmere.jpg',
    hollowCrown: 'assets/art/locations/hollow-crown-citadel.jpg',
    theMonolith: 'assets/art/locations/the-monolith.jpg',
    sunDialCitadel: 'assets/art/locations/sun-dial-citadel-ordu-tengir.jpg',
    brokenArchTiravel: 'assets/art/locations/broken-arch-tiravel.jpg',
    seaWallKrakensReach: 'assets/art/locations/sea-wall-krakens-reach.jpg'
  },
  factions: {
    blackBanner: 'assets/art/factions/black-banner.jpg',
    oathOfCrowns: 'assets/art/factions/oath-of-the-crowns.jpg',
    otherClaimants: 'assets/art/factions/other-claimants.jpg',
    sevenChallengers: 'assets/art/factions/seven-challengers.jpg',
    warCouncil: 'assets/art/factions/black-banner-war-council.jpg',
    householdKeep: 'assets/art/factions/household-blackthorne-keep.jpg',
    sevenElectors: 'assets/art/factions/seven-electors.jpg'
  }
};

// Non-enumerable convenience aliases so Object.values(ART_ASSETS.*) stays exact while legacy keys resolve cleanly
Object.defineProperties(ART_ASSETS.locations, {
  frostgate: { value: 'assets/art/locations/rimegard.jpg', enumerable: false },
  hollowCrownCitadel: { value: 'assets/art/locations/hollow-crown-citadel.jpg', enumerable: false }
});
Object.defineProperties(ART_ASSETS.factions, {
  worldPremise: { value: 'assets/art/locations/garamov-domain.jpg', enumerable: false },
  oathOfTheCrowns: { value: 'assets/art/factions/oath-of-the-crowns.jpg', enumerable: false }
});

export const CANON_ANCHORS = Object.freeze({
  openingLocationId: 'blackthorne_keep',
  openingDate: { year: 1, month: 9, day: 1, hour: 6 }, // Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch)
  domainAreaKm2: 18240,
  domainFrontierKm: 565.0,
  domainSectors: 7,
  principalPillars: 121,
  subsidiaryCairns: 387,
  districtSheets: 14,
  authenticatedRegisters: 3,
  domainResidents: 31600,
  nightsCrownMeters: 5460,
  urbanCentres: 5,
  charteredVillages: 18,
  hamlets: 12,
  estates: 7,
  mines: 9,
  quarries: 2,
  activeRoads: 8,
  activeRoadsKm: 488,
  condemnedTrackKm: 19,
  controlledCrossings: 5,
  majorForts: 7,
  watchStations: 31,
  signalTowers: 11,
  seasonalPosts: 20,
  blackBannerSworn: 1000,
  blackBannerCompanies: 5,
  blackBannerCompanySize: 160,
  blackBannerFieldBillets: 800,
  blackBannerCentralCadre: 200,
  blackBannerReadiness24h: 420,
  blackBannerReadiness72h: 650,
  blackBannerReadiness7d: 800,
  domainPermanentSecurity: 700,
  domainReservistsMin: 1200,
  domainReservistsMax: 1800,
  garamStandingMin: 26000,
  garamStandingMax: 32000,
  garamTheatreMax: 25000,
  annualReceiptsSM: 137000,
  annualSpendingSM: 132000,
  annualSurplusSM: 5000,
  startingCashReserveSM: 38500,
  annualGrainNeedMinT: 5800,
  annualGrainNeedMaxT: 6800,
  startingGrainStoresT: 1900,
  startingFodderStoresT: 2300,
  openSeasonCartsMin: 100,
  openSeasonCartsMax: 150,
  electorRecognitionThreshold: 4,
  electorTotal: 7
});

export const STORY_CARDS = Object.freeze([
  {
    id: 1,
    slug: 'eldar-house-story',
    title: 'Eldar Garamov — The Black Warrant, House and Current Story',
    type: 'Main Character, House and Regency',
    evidenceTag: 'Sovereign Standing & Regency Writ',
    art: ART_ASSETS.characters.eldar,
        summary: 'Eldar is the common-born second founder. At fifteen, Arveth II and Bastian Harrow betrayed safe conduct under a truce flag and ordered Roderan’s public execution at Frostgate Outer Hall. Harrow directed Bitterglass custody and ordered Elira’s fatal transfer. Eldar restored Blackthorne at 20, founded the Banner at 21 and won formal recognition at 25; Day 1 opens at age 32.',
                text: "Eldar is common-born; no inherited title. At fifteen, Arveth II and Bastian Harrow betrayed truce safe-conduct and publicly executed Roderan at Frostgate Outer Hall. Eldar witnessed. Harrow’s Crown custody command seized Elira. Held at Bitterglass House of Custody and a walled-off gallery in flooded Bitterglass Mine, she smuggled copied Compact clauses and payrolls to Odran Voss before loyalists killed her at 27. Eldar led Frostgate Relief at 18, retook Blackthorne Keep by public mandate at 20 and founded the separate Banner at 21. At 25 he defeated Arveth’s 14,000 coalition; reigning Rovan III recognized the Domain under the Second Compact and ordered neither crime. Day 1: Eldar is 32 (12 years de facto; 7 formally recognized), not automatically at Valedorn. Toğrul (28) is his 100/100-loyal household champion, neither commander nor Bannerman. Aliya is wife/civil regent; Serella heir; Cassian cousin; Darian has no automatic claim. Eldar is wholly human, the peak-human standard.",
  },
  {
    id: 2,
    slug: 'garamov-domain-survey',
    title: 'Garamov Domain — Sovereignty, Survey and Administration',
    type: 'Sovereign Domain and Survey Register',
    evidenceTag: 'Great Garamov Survey & Closed-Frontier Compact',
    art: ART_ASSETS.locations.garamovDomain,
    summary: '18,240 km², 565.0 km closed frontier (121 pillars, 387 cairns), 31,600 residents. No outsider—including King Rovan III—may lawfully enter without Eldar\'s express permission.',
    text: 'The Garamov Domain is self-governing within Garam\'s borders under the ancient Compact—not an eighth empire or ordinary fief. Its 565.0 km frontier is closed: outsiders, officials and Garam troops need Eldar\'s express permission; royal rank grants no entry. Envoys meet at Frostgate Outer Hall; trade occurs at Frostgate Exchange Yard. Domain: 18,240 km², 31,600 residents; 5 urban centres, 18 chartered villages, 12 hamlets, 7 estates, 9 mines, 2 quarries. Night\'s Crown rises 5,460 m; 8 active roads span 488 km; 7 major forts and 31 watch stations guard the frontier. Annual grain need is 5,800–6,800 t; stores hold 1,700–2,100 t. Peak presence: Peak Majestic • Peak Mountainous • Peak Sovereign • Peak Impregnable • Peak Prosperous; its defences are powerful, physical and maintained, never absolute. Blackfrost Watch models regional weather, eight active roads, five crossings, seven forts and 31 watch stations; severe conditions affect travel, reporting, maintenance and relief.'
  },
  {
    id: 3,
    slug: 'black-banner-oath',
    title: 'The Black Banner — Oath, Strength and Command',
    type: 'Independent Military Brotherhood',
    evidenceTag: 'Founding Oath & Command Continuity Charter',
    art: ART_ASSETS.factions.blackBanner,
    summary: '1,000 sworn members (five 160-person field companies + 200 central cadre). Readiness: 420 in 24h, 650 in 72h, 800 in 7d. Sworn exclusively to Eldar.',
    text: 'The Black Banner is sworn exclusively to Eldar and answers to no crown, elector or foreign commander. It holds 1,000 sworn members: 800 field billets in five mixed companies of 160, plus a 200-person central cadre. Ordinary readiness: 420 within 24 hours, 650 within 72 hours, up to 800 within seven days. Eldar commands; Cedric Ravenshield is second. Its Founding Oath demands honour without vanity, strength without arrogance and loyalty without blindness. Ser Kael Draven is the founding assault commander; his vanguard authority remains under Eldar\'s supreme command and Cedric\'s Captain-General continuity. Unmatched in collective mastery, yet mortal and bound by time, supply and intelligence. Peak presence: Peak Elite • Peak Peerless • Peak Disciplined • Peak Loyal • Peak Legendary; peerless means unmatched human martial mastery, not supernatural victory.'
  },
  {
    id: 4,
    slug: 'seven-empires-succession',
    title: 'The Seven Empires — High Throne, Succession and Electors',
    type: 'Continental Succession and Electors',
    evidenceTag: 'Law of the Seven Electors & Succession Records',
    art: ART_ASSETS.locations.valedorn,
    summary: 'Valedorn is the High Capital, not an eighth empire. Five principal claimants contest the Lion Crown; 4 of 7 Elector votes confer formal Recognition.',
    text: 'Valedorn is the High Capital and direct Crownlands, seat of the High Throne. Seven living empires retain rulers and armies: Garam (Rovan III, Rimegard), Ashen (Darius Varkhan, Aurevannis), Eastern Steppe (Arslan Temur, Ordu-Tengir), Avarran (Yseld Avarenne, Falcrest), Ordel (Talia Ordel, Tiravel), Skeld (Ysra Hald, Kraken\'s Reach), Thornwald (Maelin Thornhart, Thornhall). Five claims: Isolde Valemont, Edric Aldricson, Roderic Vael, Maerwynn Solmere, Eldar Garamov. Four of Seven Elector votes confer formal Recognition.'
  },
  {
    id: 5,
    slug: 'other-powers-leverage',
    title: 'The Other Powers — Factions and Regional Leverage',
    type: 'Political Powers and Factions',
    evidenceTag: 'Regional Charters & Granary/Foundry Ledgers',
    art: ART_ASSETS.locations.goldmere,
    summary: 'Veyrmark (Othmar), Lumenhold (Aurelian IX), Goldmere grain (Elsbeth), Ironvale foundries (Oswin Ironholt), People\'s Rising (Veyra Sorn), Veiled Court.',
    text: 'Veyrmark is a sovereign crown-state under Grand Duke Othmar at Silvercross; Lumenhold is the theocratic seat of Pontiff-King Aurelian IX. Countess Elsbeth controls Goldmere\'s grain leverage; Lord Oswin Ironholt oversees Ironvale\'s mines and foundries; Cedric Ashbourne leads Western Houses; Dragomir Vuković governs River Marches; Valric Thornwall watches Northern Marches; Veyra Sorn leads elements of the People\'s Rising; Severic Nhal and Cassian Garamov link to the Veiled Court.'
  },
  {
    id: 6,
    slug: 'principal-cast-challengers',
    title: 'The Principal Cast and the Seven Imperial Champions',
    type: 'Character Register',
    evidenceTag: 'Imperial Heraldic & Champion Rolls',
    art: ART_ASSETS.factions.sevenChallengers,
    summary: 'The Seven Challengers: Torvan Keld, Mahir Qadren, Khasar Tegin, Dame Caelia Varden, Dain Orrow, Haakon Greywake, Garran Veld — plus court figures, Toğrul Garamov, Eldar’s feared household champion, and his chosen brotherhood with Ser Kael Draven.',
    text: 'The Seven Challengers: Torvan Keld (Garam), Mahir Qadren (Ashen), Khasar Tegin (Steppe), Dame Caelia Varden (Avarran), Dain Orrow (Ordel), Haakon Greywake (Skeld), Garran Veld (Thornwald). Court figures include Isolde Valemont, Edric Aldricson, Roderic Vael, Maerwynn Solmere, Hadran Keld, Seraphine Varkhan, Nadir Varkhan, Vaelora Varkhan, Ser Garrick Vane, and Edwyn Marr. Toğrul Garamov is the Black Thorn: Eldar’s younger full brother and household front-line champion. His loyalty is 100/100 to Eldar alone; other characters begin with high fear of his violent reputation, but fear can change through witnessed conduct. Toğrul is not a Black Banner member, officer, challenger or commander. Ser Kael Draven, the Black Banner assault commander, is his established chosen brother: they are neither blood-related nor adoptive kin. Their bond does not transfer Kael’s command to Toğrul or enroll Toğrul in the Banner. First met at Widow’s Notch (Eldar 24, Toğrul 20, Kael 27).'
  },
  {
    id: 7,
    slug: 'laws-treaties-customs',
    title: 'Laws, Treaties and Regional Customs',
    type: 'Legal Framework',
    evidenceTag: 'Continental Compact & Safe Conduct Statutes',
    art: ART_ASSETS.factions.oathOfCrowns,
    summary: 'Continental Compact, Law of the Seven Electors, First Coronation Charter, Interregnum Protocol, Oath of Safe Conduct, and regional customs.',
    text: 'The legal order spans the Continental Compact, Law of the Seven Electors, First Coronation Charter, Interregnum Protocol, Act of Continuing Offices, Covenant of Vassalage, Oath of Safe Conduct, Veyrmark Neutrality Statute, and Law of Occupation. Treaties require lawful ratification, funding and enforcement; a road grants no automatic entry, and victory does not erase legal liability.'
  },
  {
    id: 8,
    slug: 'grand-atlas-routes',
    title: 'The Grand Atlas — Routes, Strongholds and Strategic Works',
    type: 'World Atlas and Infrastructure Register',
    evidenceTag: 'Corridor Surveys & Toll Waybills',
    art: ART_ASSETS.locations.blackfen,
    summary: 'Northern Crown Corridor, Ashen Southern Supply Road, Blackfen Causeway, Avarran Passchain, The Monolith, Ordel Sluice-Gates, Sea-Wall of Kraken\'s Reach.',
    text: 'Major corridors: Northern Crown Corridor (Rimegard–Goldmere via Valedorn), Ashen Southern Supply Road (Aurevannis–Ironvale–Blackfen–Goldmere), Skeld sea lanes, Avarran Passchain, Blackfen Causeway. Strategic works: The Monolith (300-mile defence zone), Sun-Dial Citadel, Broken Arch of Tiravel, Kraken\'s Reach Iron Boom, Ordel Sluice-Gates, Falcrest Scaffold Citadel, Charcoal Trenches, Ironvale Furnace Sluice, Moat Ashcombe Twin Watchtowers, Rimegard Timber Sledge-Ramp.'
  },
  {
    id: 9,
    slug: 'ancient-history-vhalzareth',
    title: 'Ancient History — First Empire, Host and Chronicle',
    type: 'Ancient History and Historical Chronicle',
    evidenceTag: 'Elyrath Survey & Seven Seals Dossier',
    art: ART_ASSETS.locations.hollowCrown,
    summary: 'Vhalzareth\'s Hollow Crown Citadel and the Severed Legions (Elyrath) are strictly separate from Darius Varkhan\'s modern Ashen Empire. The Seven Seals are evidence-driven.',
    text: 'The Forgotten First Empire (capital Elyrath) and its Severed Legions are strictly separate from Darius Varkhan\'s modern Ashen Empire. Vhalzareth, the Pale Marshal and Hollow Crown Citadel appear in conflicting accounts. The Seven Seals remain unresolved physical, legal, or logistical evidence with no confirmed magic. Reconstruct events through corroborated records, patrol logs and supply traces.'
  },
  {
    id: 10,
    slug: 'story-continuity-realism',
    title: 'Story Continuity — Logistics, Intelligence and Player Agency',
    type: 'World Simulation and Narrative Rules',
    evidenceTag: 'Intelligence Verification Protocol',
    art: ART_ASSETS.characters.eldarAliya,
    summary: 'Eldar begins at Blackthorne Keep; news arrives via physical couriers. Food, fodder, pay, weather, medicine and corroborated evidence constrain every campaign.',
    text: 'The campaign opens with Eldar at Blackthorne Keep after Aldric III\'s death; news travels with physical delay. The player alone controls Eldar\'s speech, actions and choices. Physical limits—food, fodder, pay, morale, medicine, weather, carts, crossings and intelligence—govern every march. No plot armour, effortless victories, or supernatural shortcuts; consequences persist.'
  }
]);

export const CANON_CORE_STORY_CARD_COUNT = 10;
export const CANON_EXTENDED_STORY_CARD_COUNT = 1015;
export const CANON_TOTAL_STORY_CARD_COUNT = CANON_CORE_STORY_CARD_COUNT + CANON_EXTENDED_STORY_CARD_COUNT;

export const POLITIES = [
  {
    id: 'garamov_domain',
    name: 'Garamov Domain',
    shortName: 'Garamov',
    kind: 'Sovereign Compact Domain',
    rulerId: 'eldar_garamov',
    rulerName: 'Grand Duke Eldar Garamov',
    capitalId: 'blackthorne_keep',
    capitalName: 'Blackthorne Keep',
    emblem: 'Black Warrant & Iron Crown',
    motto: 'Honour without vanity. Strength without arrogance.',
    color: '#c8a258',
    tint: 'rgba(200, 162, 88, 0.36)',
    border: '#ebd294',
    population: 31600,
    areaKm2: 18240,
    standingArmy: 1700, // 1,000 Black Banner + 700 Domain Permanent Security
    treasurySM: 38500,
    art: ART_ASSETS.locations.garamovDomain,
    center: { x: 5650, y: 3100 }
  },
  {
    id: 'garam',
    name: 'Garam Empire',
    shortName: 'Garam',
    kind: 'Constituent Empire (1 of 7)',
    rulerId: 'rovan_iii',
    rulerName: 'King Rovan III',
    capitalId: 'rimegard',
    capitalName: 'Rimegard',
    emblem: 'The Direwolf',
    motto: 'Winter takes the unprepared. Honour judges the survivors.',
    color: '#5c7c92',
    tint: 'rgba(92, 124, 146, 0.30)',
    border: '#9cc0d6',
    population: 3500000,
    areaKm2: 420000,
    standingArmy: 29000,
    treasurySM: 420000,
    art: ART_ASSETS.locations.rimegard,
    center: { x: 4800, y: 2100 }
  },
  {
    id: 'valedorn',
    name: 'Valedorn Crownlands',
    shortName: 'Valedorn',
    kind: 'High Capital & Direct Crownlands',
    rulerId: 'isolde_valemont',
    rulerName: 'Queen Isolde Valemont (Contested)',
    capitalId: 'valedorn_city',
    capitalName: 'Valedorn',
    emblem: 'The Lion Crown',
    motto: 'One High Throne, Seven Crowns Beneath.',
    color: '#a8474b',
    tint: 'rgba(168, 71, 75, 0.30)',
    border: '#df8c8f',
    population: 1500000,
    areaKm2: 52000,
    standingArmy: 12000,
    treasurySM: 510000,
    art: ART_ASSETS.locations.valedorn,
    center: { x: 7150, y: 4050 }
  },
  {
    id: 'ashen',
    name: 'Ashen Empire',
    shortName: 'Ashen',
    kind: 'Constituent Empire (2 of 7)',
    rulerId: 'darius_varkhan',
    rulerName: 'Emperor Darius Varkhan',
    capital: 'Aurevannis',
    capitalId: 'aurevannis',
    capitalName: 'Aurevannis',
    emblem: 'Phoenix & Quill',
    motto: 'Knowledge builds what the sword takes.',
    color: '#9b5c43',
    tint: 'rgba(155, 92, 67, 0.30)',
    border: '#d6977d',
    population: 5600000,
    areaKm2: 500000,
    standingArmy: 46000,
    treasurySM: 680000,
    art: 'assets/art/factions/Aurevannis — Modern Ashen Empire · The Imperial Seat of Darius Varkhan.jpg',
    center: { x: 4550, y: 5500 }
  },
  {
    id: 'steppe',
    name: 'Eastern Steppe Empire',
    shortName: 'Steppe',
    kind: 'Constituent Empire (3 of 7)',
    rulerId: 'arslan_temur',
    rulerName: 'Great Khan Arslan Temur',
    capitalId: 'ordu_tengir',
    capitalName: 'Ordu-Tengir',
    emblem: 'Sun & Spear',
    motto: 'The horizon belongs to those who can reach it.',
    color: '#b48b48',
    tint: 'rgba(180, 139, 72, 0.28)',
    border: '#e5c683',
    population: 2950000,
    areaKm2: 650000,
    standingArmy: 19000,
    treasurySM: 310000,
    art: ART_ASSETS.factions.sevenChallengers,
    center: { x: 11200, y: 2350 }
  },
  {
    id: 'avarran',
    name: 'Avarran High Empire',
    shortName: 'Avarra',
    kind: 'Constituent Empire (4 of 7)',
    rulerId: 'yseld_avarenne',
    rulerName: 'Empress Yseld Avarenne',
    capitalId: 'falcrest',
    capitalName: 'Falcrest',
    emblem: 'The Falcon',
    motto: 'The heights are held by those who keep their watch.',
    color: '#5a7396',
    tint: 'rgba(90, 115, 150, 0.30)',
    border: '#a5bddf',
    population: 2200000,
    areaKm2: 240000,
    standingArmy: 21000,
    treasurySM: 340000,
    art: ART_ASSETS.factions.sevenChallengers,
    center: { x: 3750, y: 4000 }
  },
  {
    id: 'ordel',
    name: 'Ordel River Empire',
    shortName: 'Ordel',
    kind: 'Constituent Empire (5 of 7)',
    rulerId: 'talia_ordel',
    rulerName: 'Empress Talia Ordel',
    capitalId: 'tiravel',
    capitalName: 'Tiravel',
    emblem: 'The Trout',
    motto: 'The river remembers every wall built across it.',
    color: '#467c79',
    tint: 'rgba(70, 124, 121, 0.30)',
    border: '#8ec4be',
    population: 4800000,
    areaKm2: 310000,
    standingArmy: 24000,
    treasurySM: 560000,
    art: ART_ASSETS.factions.sevenChallengers,
    center: { x: 11250, y: 4700 }
  },
  {
    id: 'skeld',
    name: 'Skeld Maritime Empire',
    shortName: 'Skeld',
    kind: 'Constituent Empire (6 of 7)',
    rulerId: 'ysra_hald',
    rulerName: 'Sea-Empress Ysra Hald',
    capitalId: 'krakens_reach',
    capitalName: "Kraken's Reach",
    emblem: 'The Kraken',
    motto: 'The horizon belongs to whoever dares to cross it.',
    color: '#3f6c78',
    tint: 'rgba(63, 108, 120, 0.32)',
    border: '#84b7c4',
    population: 2400000,
    areaKm2: 180000,
    standingArmy: 19000,
    treasurySM: 390000,
    art: ART_ASSETS.factions.sevenChallengers,
    center: { x: 1950, y: 3100 }
  },
  {
    id: 'thornwald',
    name: 'Thornwald Empire',
    shortName: 'Thornwald',
    kind: 'Constituent Empire (7 of 7)',
    rulerId: 'maelin_thornhart',
    rulerName: 'Empress Maelin Thornhart',
    capitalId: 'thornhall',
    capitalName: 'Thornhall',
    emblem: 'The Stag',
    motto: 'An insult ignored becomes a threat remembered.',
    color: '#506f49',
    tint: 'rgba(80, 111, 73, 0.30)',
    border: '#98ba8e',
    population: 3500000,
    areaKm2: 270000,
    standingArmy: 27000,
    treasurySM: 370000,
    art: ART_ASSETS.factions.sevenChallengers,
    center: { x: 8650, y: 6000 }
  },
  {
    id: 'veyrmark',
    name: 'Principality of Veyrmark',
    shortName: 'Veyrmark',
    kind: 'Autonomous Constituent Crown',
    rulerId: 'othmar_veyrmark',
    rulerName: 'Grand Duke Othmar',
    capitalId: 'silvercross',
    capitalName: 'Silvercross',
    emblem: 'Silver Cross',
    motto: 'Neutral ground keeps its own scales.',
    color: '#6d28d9',
    tint: 'rgba(109, 40, 217, 0.28)',
    border: '#bbb5d1',
    population: 650000,
    areaKm2: 45000,
    standingArmy: 6500,
    treasurySM: 180000,
    art: ART_ASSETS.factions.otherClaimants,
    center: { x: 10196, y: 3870 }
  },
  {
    id: 'lumenhold',
    name: 'Theocracy of Lumenhold',
    shortName: 'Lumenhold',
    kind: 'Theocratic Crown-State',
    rulerId: 'aurelian_ix',
    rulerName: 'Pontiff-King Aurelian IX',
    capitalId: 'lumenhold',
    capitalName: 'Lumenhold',
    emblem: 'Golden Lantern',
    motto: 'Recognition belongs to lawful conscience, never fear.',
    color: '#ca8a04',
    tint: 'rgba(202, 138, 4, 0.28)',
    border: '#fde68a',
    population: 360000,
    areaKm2: 16000,
    standingArmy: 3000,
    treasurySM: 260000,
    art: ART_ASSETS.factions.otherClaimants,
    center: { x: 9138, y: 4133 }
  },
  {
    id: 'marcher',
    name: 'The Marcher League',
    shortName: 'Marcher League',
    kind: 'Frontier Confederation',
    rulerId: 'cedric_ashbourne',
    rulerName: 'Thornwall / Vuković / Ashbourne',
    capitalId: 'thornwall_keep',
    capitalName: 'Thornwall Keep',
    emblem: 'Green Watch',
    motto: 'No empire crosses the passes without paying the march.',
    color: '#4d7c0f',
    tint: 'rgba(77, 124, 15, 0.28)',
    border: '#bef264',
    population: 520000,
    areaKm2: 64000,
    standingArmy: 6500,
    treasurySM: 145000,
    art: ART_ASSETS.factions.otherClaimants,
    center: { x: 7440, y: 3180 }
  },
  {
    id: 'hollow_crown',
    name: 'Hollow Crown Citadel',
    shortName: 'Hollow Crown',
    kind: 'Ancient Hostile Stronghold (Not an Empire)',
    rulerId: 'vhalzareth',
    rulerName: 'Vhalzareth / Pale Marshal (Unconfirmed)',
    capitalId: 'hollow_crown_citadel',
    capitalName: 'Hollow Crown Citadel',
    emblem: 'Fractured Hollow Crown',
    motto: 'What the records buried still holds the gate.',
    color: '#593d4a',
    tint: 'rgba(89, 61, 74, 0.36)',
    border: '#ad8496',
    population: 18000,
    areaKm2: 14000,
    standingArmy: 4500,
    treasurySM: 95000,
    art: ART_ASSETS.locations.hollowCrown,
    center: { x: 14250, y: 6150 }
  }
];

export const EXTENDED_ART_ASSETS = Object.freeze({
  elsbeth: 'assets/art/characters/countess-elsbeth-of-goldmere.jpg',
  rodericVael: 'assets/art/characters/duke-roderic-vael.jpg',
  eiraHald: 'assets/art/characters/eira-hald.jpg',
  seraphineVarkhan: 'assets/art/characters/empress-seraphine-varkhan.jpg',
  othmar: 'assets/art/characters/grand-duke-othmar-of-veyrmark.jpg',
  aurelianIX: 'assets/art/characters/his-holiness-aurelian-ix.jpg',
  aldricIII: 'assets/art/characters/king-aldric-iii.jpg',
  maerwynn: 'assets/art/characters/lady-maerwynn-solmere.jpg',
  oswinIronholt: 'assets/art/characters/lord-oswin-ironholt.jpg',
  cedricAshbourne: 'assets/art/characters/lord-paramount-cedric-ashbourne.jpg',
  severanKorr: 'assets/art/characters/marshal-severan-korr.jpg',
  edric: 'assets/art/characters/prince-edric-aldricson.jpg',
  nadirVarkhan: 'assets/art/characters/prince-nadir-varkhan.jpg',
  orrenThornhart: 'assets/art/characters/prince-orren-thornhart.jpg',
  tomasVeyr: 'assets/art/characters/prince-tomas-veyr.jpg',
  amaraGaram: 'assets/art/characters/princess-amara-garam.jpg',
  elenora: 'assets/art/characters/queen-dowager-elenora-of-valedorn.jpg',
  marielle: 'assets/art/characters/queen-marielle-valemont.jpg',
  saranTemur: 'assets/art/characters/saran-temur.jpg',
  greatGathering: 'assets/art/factions/the-great-gathering-of-crowns.jpg',
  paleMarshal: 'assets/art/characters/the-pale-marshal.jpg',
  vaeloraVarkhan: 'assets/art/characters/vaelora-varkhan.jpg',
  veyraSorn: 'assets/art/characters/veyra-sorn.jpg',
  vhalzareth: 'assets/art/characters/vhalzareth.jpg',
  mirelleAshcombe: 'assets/art/characters/baroness-mirelle-ashcombe.jpg',
  edrinVale: 'assets/art/characters/Edrin Vale — Master of Heralds · Keeper of Noble Charters.jpg',
  corvinHale: "assets/art/characters/Master Corvin Hale — The King's Last Physician · Senior Scholar-Practitioner.jpg",
  maeronDusk: 'assets/art/characters/Captain Maeron Dusk — Commander of the Crown Guard · Royal Palace Defence.jpg',
  mirenaVaust: "assets/art/characters/Lady Mirena Vaust — The Queen's Master of Whispers · Royal Intelligence Chief.jpg",
  edwynMarr: 'assets/art/characters/Edwyn Marr — The High Justiciar · Senior Jurist of the High Throne.jpg',
  marenColdwell: 'assets/art/characters/Stewardess Maren Coldwell — The Outer-Hall Clerk · Frostgate Exterior Threshold.jpg',
  tumarBek: 'assets/art/characters/Tumar Bek — The Unbowed Clan Lord · Eastern Steppe Grazing League.jpg',
  minaPell: "assets/art/characters/Mina Pell — The Merchant's Ledger · Heir of Ordel Transport Guilds.jpg",
  jorinVass: 'assets/art/characters/Jorin Vass — The River Marshal · Commander of Ordel Flotillas.jpg',
  selaFen: "assets/art/characters/Sela Fen — The Field Surgeon's Oath · Thornwald Triage Surgeon.jpg",
  rennaVale: 'assets/art/characters/Renna Vale — The Engineer Who Opened the Pass · Imperial Roadwright.jpg',
  lysaQuill: 'assets/art/characters/MAGISTER LYSA QUILL ; Voice of the Chartered Cities · Elector of Valedorn.jpg',
  valricThornwall: 'assets/art/characters/MARQUESS VALRIC THORNWALL ; Warden of the North.jpg',
  dragomirVukovic: 'assets/art/characters/VOIVODE DRAGOMIR VUKOVIĆ ; The Warden of the River Marches.jpg',
  nightfallArmor: 'assets/art/characters/NIGHTFALL AND THE BLACK WARRANT ARMOR ; The Weapons and Armour of the Black Warrant.jpg',
  evelineRosenthal: 'assets/art/characters/Lady Eveline Rosenthal — The Silver Envoy.jpg',
  lyraVayne: 'assets/art/characters/Lady Lyra Vayne of High Crag — The Lady of the Mountain Crest.jpg',
  eveliaRosethorne: 'assets/art/characters/Lady Evelia Rosethorne — The Rose of Blackthorne.jpg',
  severicNhal: "assets/art/characters/Master Severic Nhal — The Veiled Court's Hand · Discreet Intermediary.jpg",
  othricPell: 'assets/art/characters/Lord Chamberlain Othric Pell — Master of the Valedorn Household.jpg'
});

export const NEW_20_CHARACTER_ARTWORKS = Object.freeze([
  EXTENDED_ART_ASSETS.edrinVale,
  EXTENDED_ART_ASSETS.corvinHale,
  EXTENDED_ART_ASSETS.maeronDusk,
  EXTENDED_ART_ASSETS.mirenaVaust,
  EXTENDED_ART_ASSETS.edwynMarr,
  EXTENDED_ART_ASSETS.marenColdwell,
  EXTENDED_ART_ASSETS.tumarBek,
  EXTENDED_ART_ASSETS.minaPell,
  EXTENDED_ART_ASSETS.jorinVass,
  EXTENDED_ART_ASSETS.selaFen,
  EXTENDED_ART_ASSETS.rennaVale,
  EXTENDED_ART_ASSETS.lysaQuill,
  EXTENDED_ART_ASSETS.valricThornwall,
  EXTENDED_ART_ASSETS.dragomirVukovic,
  EXTENDED_ART_ASSETS.nightfallArmor,
  EXTENDED_ART_ASSETS.evelineRosenthal,
  EXTENDED_ART_ASSETS.lyraVayne,
  EXTENDED_ART_ASSETS.eveliaRosethorne,
  EXTENDED_ART_ASSETS.severicNhal,
  EXTENDED_ART_ASSETS.othricPell
]);

export const FACTION_NEW_ART_ASSETS = Object.freeze({
  aurevannisModern: 'assets/art/factions/Aurevannis — Modern Ashen Empire · The Imperial Seat of Darius Varkhan.jpg'
});

export const CHARACTER_28_ART_ASSETS = Object.freeze({
  // 11 Regional Leaders (marenColdwell already in EXTENDED_ART_ASSETS)
  boren_kael: 'assets/art/characters/Castellan Boren Kael.jpg',
  qadir_al_senn: 'assets/art/characters/Archivist Qadir al-Senn.jpg',
  varek_ironlung: 'assets/art/characters/Foreman Varek Ironlung.jpg',
  aga_baysal: 'assets/art/characters/Aga Baysal of the Wells.jpg',
  davin_cragborn: 'assets/art/characters/Pass-Lord Davin Cragborn.jpg',
  hesper_vane: 'assets/art/characters/Lock-Master Hesper Vane.jpg',
  torbjorn_saltbeard: 'assets/art/characters/Harbormaster Torbjorn Saltbeard.jpg',
  astrid_kelp_eye: 'assets/art/characters/Captain Astrid Kelp-Eye — Mist-Pilot · Reefwatch Shoal Lighthouse.jpg',
  brenna_moss: 'assets/art/characters/Wardeness Brenna Moss — Keeper of the Hearth-Oath · Thornwald Guest Wayhouse.jpg',
  aldric_bell: 'assets/art/characters/Provost Aldric Bell.jpg',
  sorin_blackwater: 'assets/art/characters/Commander Sorin Blackwater.jpg',
  // 15 Expanded Political Cast
  corin_avarenne: 'assets/art/characters/Prince Corin Avarenne — Highland Heir of Falcrest · Warden of the Pass-Guard.jpg',
  mira_solen: 'assets/art/characters/Chancellor Lady Mira Solen — Imperial Chancellor of Avarra · Chair of the Pass Council.jpg',
  cassander_ordel: 'assets/art/characters/High Steward Cassander Ordel — Imperial High Steward · Brother to Empress Talia Ordel.jpeg',
  verena_bargewell: 'assets/art/characters/Guildmistress Verena Bargewell — Chair of the Five-Mouths Delta Syndicate.jpg',
  hakon_strom: 'assets/art/characters/High Admiral Hakon Strom — Commander of the Iron-Boom Fleet · Skeld Admiralty.jpg',
  freya_skarsdottir: 'assets/art/characters/Shipwright-Matron Freya Skarsdottir — Master of the Saltspire Slipways · Skeld Hull Guild.jpg',
  helena_veyrmark: 'assets/art/characters/Duchess-Consort Helena of Veyrmark — Mistress of the Neutrality Chancery · Silvercross.jpeg',
  albrecht_silvermint: 'assets/art/characters/Master Banker Albrecht Silvermint — Senior Assayist of the Silvercross Banking Guild.jpg',
  arch_prelate_solon: 'assets/art/characters/Arch-Prelate Solon Vane — Senior Canonist of the Orthodox Lantern Wing · Lumenhold.jpg',
  sister_celeste_morn: 'assets/art/characters/Abbess Celeste Morn.jpg',
  brennan_oakhart: 'assets/art/characters/Lord Brennan Oakhart.jpg',
  rowena_briar: 'assets/art/characters/Mistress Rowena Briar — Factor-General of the Thornwald Timber & Charcoal Guild.jpg',
  gideon_marches: 'assets/art/characters/Provost Gideon of the River Ford — Speaker of the Marcher Free Towns · League Assembly.jpg',
  torsten_frostmane: 'assets/art/characters/Jarl Torsten Frostmane.jpg',
  zahra_khalid: 'assets/art/characters/Vizier Zahra al-Khalid — Grand Vizier of the Aurevannis Chancery · Ashen Treasury.jpeg',
  // 2 Companion Animals
  mortuus: 'assets/art/characters/Mortuus.jpg',
  vargan: 'assets/art/characters/Vargan.jpg'
});

export const COMPANION_ANIMALS = Object.freeze([
  {
    id: 'mortuus',
    name: 'Mortuus',
    title: 'Imperial War-Charger of Grand Duke Eldar Garamov',
    companionTo: 'eldar_garamov',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    species: 'Destrier Warhorse',
    role: 'companion_mount',
    art: CHARACTER_28_ART_ASSETS.mortuus,
    summary: 'Towering black northern destrier barded in cold slate steel; trained to endure lance impacts, mountain blizzards, and Black Banner cavalry charges alongside Nightfall.'
  },
  {
    id: 'vargan',
    name: 'Vargan',
    title: 'Scarred Alpine Hound-Wolf of House Garamov',
    companionTo: 'eldar_garamov',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    species: 'Northern Wolf',
    role: 'companion_hound',
    art: CHARACTER_28_ART_ASSETS.vargan,
    summary: 'Battle-scarred black highland wolf bound solely to Eldar Garamov; shadows Blackthorne patrols and shares his name with the frontier village of Vargan\'s Hollow.'
  }
]);

export function formatArtUrl(relPath) {
  if (!relPath) return '';
  const clean = String(relPath).replace(/^\.\//, '');
  try {
    return './' + encodeURI(decodeURI(clean));
  } catch {
    return './' + encodeURI(clean);
  }
}

export const LOCATION_50_ART_ASSETS = Object.freeze({
  altai_bazar: 'assets/art/locations/Altai-Bazar — Eastern Steppe · The Great Caravan and Horse Market.jpeg',
  ashbourne_hold: 'assets/art/locations/Ashbourne Hold — The Western Frontier Seat.jpeg',
  ashen_stair: 'assets/art/locations/Ashen Stair Fort — Seasonal High-Pass Defence · Keeper of the Black Stair Road.jpeg',
  briarwatch: 'assets/art/locations/Briarwatch Fort — The Thornwood Sentinel.jpeg',
  charcoal_line: 'assets/art/locations/Charcoal Line — The Woodland Defensive Belt.jpeg',
  cinderforge: 'assets/art/locations/Cinderforge — Ashen Empire · The Great Foundry Settlement.jpeg',
  cloudbridge_city: 'assets/art/locations/Cloudbridge — Avarran High Empire · The City Above the Ravine.jpeg',
  direwatch_city: 'assets/art/locations/Direwatch — Garam Empire · The Northern Sentinel City.jpeg',
  dustgate_fort: 'assets/art/locations/Dustgate Fort — The Fortified Frontier Road.jpeg',
  eagle_roost: 'assets/art/locations/Eagle-Roost Beacon — The Mountain Signal Tower.jpeg',
  eastwind_beacon: 'assets/art/locations/Eastwind Ridge — The Exposed Steppe Signal Position.jpeg',
  emberwatch: 'assets/art/locations/Emberwatch Citadel — The Furnace-Ridge Defence.jpeg',
  falcons_nest: "assets/art/locations/Falcon's Nest — The High-Eyrie Fortress.jpeg",
  falcrest: 'assets/art/locations/Falcrest — Avarran High Empire · The Fortress Capital of the Mountain Passes.jpeg',
  five_mouths: 'assets/art/locations/Five-Mouths Port — Ordel Empire · The Great Estuary and River Junction.jpeg',
  floodgate_keep: 'assets/art/locations/Floodgate Keep — The Guardian of the River Gates.jpeg',
  frostgate: 'assets/art/locations/Frostgate Citadel — The Main Authorized Entrance · Mountain-Pass Inspection Fortress.jpeg',
  frostspire_bastion: 'assets/art/locations/Frostspire Bastion — The Frozen Mountain Stronghold.jpeg',
  grey_pass_bastion: 'assets/art/locations/Grey Pass Bastion — The Stone Gate of the High Mountains.jpeg',
  greybridge: 'assets/art/locations/Greybridge Bastion — Western River Defence · Guardian of the Crossing.jpeg',
  greysea_rampart: 'assets/art/locations/Greysea Watch — The Northern Coastal Sentinel.jpeg',
  iron_tide: 'assets/art/locations/Iron-Tide Fortress — The Iron Coast Defence.jpeg',
  ironcrag_hold: 'assets/art/locations/Ironcrag — Garam Empire · The Mountain Stronghold of the Iron Ridges.jpeg',
  ironvale: 'assets/art/locations/Ironvale — Elector Territory under the High Throne · The Mining and Foundry Centre.jpeg',
  ironvein: 'assets/art/locations/Ironvein Redoubt — Garamov Domain · Mining and Industrial Junction.jpeg',
  krakens_reach: "assets/art/locations/Kraken's Reach — Skeld Maritime Empire · The Great Northern Harbour Capital.jpeg",
  lumenhold: 'assets/art/locations/Lumenhold — The Theocratic Crown-State · Seat of the Pontiff-King.jpeg',
  moat_ashcombe: 'assets/art/locations/Moat Ashcombe — The Twin Basalt Watchtowers · Blackfen Marsh Causeway.jpeg',
  ordu_tengir: 'assets/art/locations/Ordu-Tengir — Eastern Steppe Imperial Assembly Seat · The City That Moves with the Seasons.jpeg',
  qara_tash: 'assets/art/locations/Qara-Tash — The Black Stone Stronghold.jpeg',
  quillspire: 'assets/art/locations/Quillspire — Ashen Empire · The City of Scholars and Imperial Records.jpeg',
  rainshadow: 'assets/art/locations/Rainshadow — Thornwald Empire · The Sheltered Forest City.jpeg',
  rimewatch_fort: 'assets/art/locations/Rimewatch Fort — Northern Observation and Emergency Shelter.jpeg',
  saltspire: 'assets/art/locations/Saltspire Port — Skeld Empire · The Great Salt and Maritime Trading Port.jpeg',
  silvercross: "assets/art/locations/Silvercross — Sovereign Crown of Veyrmark · The Grand Duke's Seat.jpeg",
  silverford: 'assets/art/locations/Silverford — The Guarded River Crossing.jpeg',
  crown_sluice: 'assets/art/locations/Sluicehaven — Ordel Empire · The Great Waterworks City.jpeg',
  solis_vane: 'assets/art/locations/Solis-Vane — Ashen Empire · The Sunward City of the High Plateau.jpeg',
  southwatch_keep: 'assets/art/locations/Southwatch Keep — The Southern Royal Approach.jpeg',
  stags_leap: "assets/art/locations/Stag's Leap Keep — Thornwald Empire · The Forest Cliff Stronghold.jpeg",
  stormkeel: 'assets/art/locations/Stormkeel — Skeld Empire · The Northern Shipbuilding City.jpeg',
  temurs_stand: "assets/art/locations/Temur's Stand — The Fortified Steppe Encampment.jpeg",
  island_of_exiles: 'assets/art/locations/The Island of Exiles — Remote Penal Island and Guarded Landing.jpeg',
  thornhall: 'assets/art/locations/Thornhall — Thornwald Empire · The Capital Beneath the Ancient Forest.jpeg',
  thornwall_keep: 'assets/art/locations/Thornwall Keep — The Frontier Council Stronghold.jpeg',
  tiravel: 'assets/art/locations/Tiravel — Ordel River Empire · The Great River Capital.jpeg',
  troutmarket: 'assets/art/locations/Troutmarket — Ordel Empire · The River Fisheries and Grain Exchange.jpeg',
  valedorn_city: 'assets/art/locations/Valedorn — The High Capital · Exterior Panorama of the High Throne.jpeg',
  vukovic_watch: "assets/art/locations/Vuković Riverwatch — The River Marches' Fortified Crossing.jpeg",
  widows_notch: "assets/art/locations/Widow's Notch Sealfort — The Closed Frontier and Condemned Track.jpeg"
});

export const NEW_50_LOCATION_ARTWORKS = Object.freeze(Object.values(LOCATION_50_ART_ASSETS));
export const LOCATION_50_IDS = Object.freeze(Object.keys(LOCATION_50_ART_ASSETS));

export const LOCATION_62_ART_ASSETS = Object.freeze({
  ashmarket: 'assets/art/locations/Ashmarket — The Brass Scales.jpeg',
  ashpine_vale: "assets/art/locations/Ashpine Vale — The Woodcutters' Ring.jpeg",
  bargehaven: 'assets/art/locations/Bargehaven — The Rope-Yards.jpeg',
  belltower_vale: 'assets/art/locations/Bell-Tower Vale — The Tithe-Grange.jpeg',
  blackhull_docks: 'assets/art/locations/Black-Hull Yards — The Tar-Pits.jpeg',
  blackthorne_ward: 'assets/art/locations/Blackthorne Ward — The Seat-Town Below.jpeg',
  cliffhaven: 'assets/art/locations/Cliffhaven — The Cold Anchorage.jpeg',
  coldbrook_gorge: 'assets/art/locations/Coldbrook Gorge — The Iron Span.jpeg',
  copper_bay: 'assets/art/locations/Copperhaven — The Burnt-Copper Port.jpeg',
  crownbridge: 'assets/art/locations/Crownbridge — The Royal Span.jpeg',
  deepwood_camp: 'assets/art/locations/Deepwood Mill — The Great Felling.jpeg',
  driftwood_isle: 'assets/art/locations/Driftwood Bay — The Salvage Market.jpeg',
  elyrath_ruins: 'assets/art/locations/Elyrath Ruins — Sunken First Seat.jpeg',
  frostgate_outer_hall: 'assets/art/locations/Frostgate Outer Hall — The Uncrossed Threshold.jpeg',
  golden_stirrup: "assets/art/locations/Golden Stirrup — The Horse-Breeders' Vale.jpeg",
  grainlock_depot: 'assets/art/locations/Grainlock — The Dry Silos.jpeg',
  greywake_haven: "assets/art/locations/Greywake Haven — Haakon's Anchorage.jpeg",
  grimwater: 'assets/art/locations/Grimwater Basin — The Mill-Sluice.jpeg',
  hearth_oath: 'assets/art/locations/Hearth-Oath Wayhouse — The Guest-Sanctuary.jpeg',
  herrings_rest: "assets/art/locations/Herring's Rest — The Smokehouse Isle.jpeg",
  highwind_inn: 'assets/art/locations/High-Wind Wayhouse — The Sheltered Turn.jpeg',
  highmeadow: "assets/art/locations/Highmeadow — The King's Pasture.jpeg",
  huntsmans_rest: "assets/art/locations/Huntsman's Rest — The Antler Shrine.jpeg",
  iron_arch_town: "assets/art/locations/Iron-Arch — The Passwrights' Town.jpeg",
  iron_hoof_ford: 'assets/art/locations/Iron-Hoof Ford — The Ordel Approach.jpeg',
  ironbark_hollow: 'assets/art/locations/Ironbark Hollow — The Charcoal Vale.jpeg',
  kara_kuduk: 'assets/art/locations/Kara-Kuduk — The Seven Deep Cisterns.jpeg',
  kelds_ford: "assets/art/locations/Keld's Ford — The Wolf's Crossing.jpeg",
  kings_reach_port: "assets/art/locations/King's Reach — The Lion's Pier.jpeg",
  lions_rest_abbey: "assets/art/locations/Lion's Rest — The Old Testament Cloister.jpeg",
  markstone: 'assets/art/locations/Markstone — The Estate-Hold.jpeg',
  millreach: 'assets/art/locations/Millreach — The Hundred Wheels.jpeg',
  mossbridge: 'assets/art/locations/Mossbridge — The Green Span.jpeg',
  northmark_depot: 'assets/art/locations/Northmark Depot — The Frozen Pantry.jpeg',
  oarsmans_rest: "assets/art/locations/Oarsman's Rest — The Reed-Hamlet.jpeg",
  othmars_ford: "assets/art/locations/Othmar's Ford — The Old Charter Span.jpeg",
  outer_sounding: 'assets/art/locations/Outer Sounding — The Chart-Rock.jpeg',
  palehorn_crossing: 'assets/art/locations/Palehorn Crossing — Gate of the South.jpeg',
  pilgrims_crossing: "assets/art/locations/Pilgrim's Crossing — The Sanctuary Ford.jpeg",
  pinefall: 'assets/art/locations/Pinefall — The Resin Stand.jpeg',
  red_grass_camp: "assets/art/locations/Red-Grass Encampment — Tumar Bek's Pasture.jpeg",
  redbank_tolls: 'assets/art/locations/Redbank — The Clay-Dyke.jpeg',
  redmill_market: 'assets/art/locations/Redmill Market — The Charter Crossroads.jpeg',
  redstone_quarry: "assets/art/locations/Redstone — The Builders' Pit.jpeg",
  reefwatch_light: 'assets/art/locations/Reefwatch — The Sounding-Lantern.jpeg',
  saltpan_station: 'assets/art/locations/Saltpan Waystation — The White Wells.jpeg',
  scholars_ford: "assets/art/locations/Scholars' Ford — The Ink-Bridge.jpeg",
  seawolf_cove: "assets/art/locations/Sea-Wolf Cove — The Reavers' Shelf.jpeg",
  slatepeak_mines: 'assets/art/locations/Slatepeak — The Silver Vein.jpeg',
  snowveil_abbey: 'assets/art/locations/Snowveil Abbey — Hospice of the Cold.jpeg',
  southcape_port: 'assets/art/locations/Southcape Beacon — The Southern Lantern.jpeg',
  stoneherd_village: 'assets/art/locations/Stoneherd — The Goat-Terraces.jpeg',
  stormcoast_cove: 'assets/art/locations/Stormcoast Cove — The Timber-Slip.jpeg',
  sunwell_village: 'assets/art/locations/Sunwell — The Cistern-Hamlet.jpeg',
  thornwell: 'assets/art/locations/Thornwell — Vale of Barley.jpeg',
  varkhans_crossing: "assets/art/locations/Varkhan's Crossing — The Paved Ford.jpeg",
  whitebarrow: 'assets/art/locations/Whitebarrow — Terrace of Seed.jpeg',
  whitebridge: 'assets/art/locations/Whitebridge — The Quarry Crossing.jpeg',
  willowbend: 'assets/art/locations/Willowbend Ferries — The Broad Crossing.jpeg',
  windhorse_crossing: 'assets/art/locations/Windhorse Ford — The Dust-Gate.jpeg',
  wolfcross: "assets/art/locations/Wolfcross — Trackers' Oath.jpeg",
  wolfhaven: 'assets/art/locations/Wolfhaven — The Sledge-Town.jpeg'
});

export const NEW_62_LOCATION_ARTWORKS = Object.freeze(Object.values(LOCATION_62_ART_ASSETS));
export const LOCATION_62_IDS = Object.freeze(Object.keys(LOCATION_62_ART_ASSETS));
export const LOCATION_112_ART_ASSETS = Object.freeze({ ...LOCATION_50_ART_ASSETS, ...LOCATION_62_ART_ASSETS });

/**
 * Bidirectional Canonical ID Alias Bridge:
 * Guarantees 100% compatibility between legacy simulation/save IDs and canonical gazetteer masterId records.
 */
export const POLITY_ID_ALIASES = Object.freeze({
  GARAM_DOMAIN: 'garamov_domain',
  GARAM: 'garam',
  VALEDORN: 'valedorn',
  ASHEN: 'ashen',
  STEPPE: 'steppe',
  AVARRAN: 'avarran',
  ORDEL: 'ordel',
  SKELD: 'skeld',
  THORNWALD: 'thornwald',
  VEYRMARK: 'veyrmark',
  LUMENHOLD: 'lumenhold',
  MARCHER: 'marcher',
  HOLLOW: 'hollow_crown',
  hollow: 'hollow_crown',
  garamov: 'garamov_domain',
  garam_empire: 'garam'
});

export const LOCATION_ID_ALIASES = Object.freeze({
  loc_blackthorne_keep: 'blackthorne_keep',
  loc_blackthorne_ward: 'blackthorne_ward',
  loc_frostgate_citadel: 'frostgate',
  loc_frostgate_outer_hall: 'frostgate_outer_hall',
  loc_ironvein: 'ironvein',
  loc_grimwater: 'grimwater',
  loc_greybridge: 'greybridge',
  loc_rimewatch: 'rimewatch_fort',
  loc_widows_notch: 'widows_notch',
  loc_ashen_stair: 'ashen_stair',
  loc_rimegard: 'rimegard',
  loc_the_monolith: 'the_monolith',
  loc_valedorn: 'valedorn_city',
  loc_blackfen: 'blackfen',
  loc_moat_ashcombe: 'moat_ashcombe',
  loc_goldmere: 'goldmere',
  loc_ironvale: 'ironvale',
  loc_falcrest: 'falcrest',
  loc_aurevannis: 'aurevannis',
  loc_ordu_tengir: 'ordu_tengir',
  loc_tiravel: 'tiravel',
  loc_thornhall: 'thornhall',
  loc_krakens_reach: 'krakens_reach',
  loc_silvercross: 'silvercross',
  loc_lumenhold: 'lumenhold',
  loc_hollow_crown: 'hollow_crown_citadel',
  loc_elyrath_ruins: 'elyrath_ruins',
  loc_thornwall_keep: 'thornwall_keep',
  loc_vukovic_watch: 'vukovic_watch',
  loc_ashbourne_hold: 'ashbourne_hold',
  frostgate_citadel: 'frostgate',
  ironvein_redoubt: 'ironvein',
  sluicehaven: 'crown_sluice',
  greysea_watch: 'greysea_rampart',
  eastwind_ridge: 'eastwind_beacon',
  valedorn: 'valedorn_city',
  hollow_crown: 'hollow_crown_citadel',
  the_island_of_exiles: 'island_of_exiles',
  vukovic_riverwatch: 'vukovic_watch'
});

export function resolvePolityId(rawId) {
  if (!rawId) return 'garamov_domain';
  const str = String(rawId).trim();
  if (POLITY_ID_ALIASES[str]) return POLITY_ID_ALIASES[str];
  const upper = str.toUpperCase();
  if (POLITY_ID_ALIASES[upper]) return POLITY_ID_ALIASES[upper];
  return str.toLowerCase();
}

export function resolveLocationId(rawId) {
  if (!rawId) return 'blackthorne_keep';
  const str = String(rawId).trim();
  if (LOCATION_ID_ALIASES[str]) return LOCATION_ID_ALIASES[str];
  const lower = str.toLowerCase();
  if (LOCATION_ID_ALIASES[lower]) return LOCATION_ID_ALIASES[lower];
  if (lower.startsWith('loc_')) return lower.slice(4);
  return lower;
}

/**
 * Tier A Canonical Anchor Settlements & Strategic Landmarks on the 16,384 × 8,192 world grid.
 * Includes the complete surveyed Garamov Domain core + all 7 Imperial Capitals + Valedorn + Strategic Works.
 */
export const CANON_SETTLEMENTS = [
  // === GARAMOV DOMAIN (Self-Governing Surveyed Sovereignty) ===
  {
    id: 'blackthorne_keep',
    name: 'Blackthorne Keep',
    subtitle: 'Ancestral Seat of House Garamov & Blackthorne Ward',
    polityId: 'garamov_domain',
    tier: 'capital',
    kind: 'Sovereign Fortress & Seat-Town',
    x: 5680, y: 3120,
    population: 4400,
    garrison: 240,
    keepPopulation: 650,
    keepGarrison: 420,
    wardPopulation: 4400,
    wardGarrison: 180,
    fortLevel: 5,
    terrain: 'mountain_keep',
    isDomainInterior: true,
    isOutsideBoundary: false,
    closedFrontier: true,
    sealed: false,
    storyCardId: 1,
    art: ART_ASSETS.locations.blackthorneKeep,
    hasIllustratedPlate: true,
    resources: ['iron_ore', 'silver', 'slate', 'timber'],
    presentCharacters: ['eldar_garamov', 'aliya_jamiyeva', 'vane_garamov', 'cedric_ravenshield', 'serella_garamov', 'cassian_garamov', 'garran_holt', 'lucien_veyne', 'odran_voss', 'kael_draven', 'aldwin_crowe', 'ysabet_marlowe', 'mistress_elowen', 'seraphine_ashford', 'mathias_wrenford', 'isolde_fenwick', 'tristan_valehart', 'eveline_rosenthal', 'darian_garamov', 'malcolm_greymark', 'hugh_fenmere', 'alistair_penrose', 'roland_ashcombe', 'benedict_crownhall', 'corvin_steelwright', 'garrick_morn', 'oswin_fletcher', 'edric_stoneward', 'roderic_vale', 'gareth_blackthorn', 'halric_voss', 'brynn_calder', 'torren_reed', 'evelyne_marcell', 'beatrice_fenwick', 'nella_reed', 'ysoria_vale', 'togrul_garamov', 'tavian_rusk', 'halric_sorne'],
    description: 'Eldar Garamov\'s ancestral fortress built of Graveglass Quarry stone and Slate Widow roofing above Blackthorne Ward (4,400 residents), housing the Great Survey Archive, Garamov Mint, Garamov Family Vault, Winter Reserve Granaries, Blackthorne Infirmary, Black Banner Bastion, and Aliya\'s Rose Garden.'
  },
  {
    id: 'frostgate',
    name: 'Frostgate Citadel & Outer Hall',
    subtitle: 'Principal Authorized Crossing & Trade Exchange Yard',
    polityId: 'garamov_domain',
    tier: 'city',
    kind: 'Controlled Frontier Gate-Town',
    x: 5890, y: 3540,
    population: 3600,
    garrison: 180,
    fortLevel: 4,
    terrain: 'mountain_pass',
    isDomainInterior: true,
    isCrossing: true,
    closedFrontier: true,
    storyCardId: 2,
    art: LOCATION_50_ART_ASSETS.frostgate,
    hasIllustratedPlate: true,
    resources: ['grain', 'fodder', 'salt'],
    presentCharacters: ['hadrik_stonehand'],
    description: 'Southern gate-town guarding Frostgate Watershed (3,600 residents) along the climbing Rimegate Road and Gatewatch. Site of Eldar\'s 14-hour Frostgate Relief rescue at age 18; envoys meet strictly at the Outer Hall while caravans trade at the external Exchange Yard.'
  },
  {
    id: 'ironvein',
    name: 'Ironvein & Redoubt',
    subtitle: 'Mining District & Deep Crown Ironworks',
    polityId: 'garamov_domain',
    tier: 'town',
    kind: 'Mining & Foundry Centre',
    x: 5380, y: 3340,
    population: 2900,
    garrison: 110,
    fortLevel: 3,
    terrain: 'highland_mines',
    isDomainInterior: true,
    closedFrontier: true,
    storyCardId: 2,
    art: LOCATION_50_ART_ASSETS.ironvein,
    hasIllustratedPlate: true,
    resources: ['iron_ore', 'coal', 'copper', 'silver'],
    presentCharacters: [],
    description: 'Industrial heart of the Domain (2,900 residents), tied to Deep Crown Mine, Redvein Mine, Moonless Vault, and Coldflame Drift.'
  },
  {
    id: 'grimwater',
    name: 'Grimwater Basin',
    subtitle: 'Millworks, Timber & River Granaries',
    polityId: 'garamov_domain',
    tier: 'town',
    kind: 'Mill & River Trade Town',
    x: 5980, y: 3180,
    population: 2200,
    garrison: 80,
    fortLevel: 2,
    terrain: 'valley_river',
    isDomainInterior: true,
    closedFrontier: true,
    storyCardId: 2,
    art: ART_ASSETS.locations.garamovDomain,
    resources: ['timber', 'grain', 'fodder', 'wool'],
    presentCharacters: [],
    description: 'Valley mills, sawmills, tanneries, and winter fodder terraces along the Grimwater Causeway (2,200 residents).'
  },
  {
    id: 'greybridge',
    name: 'Greybridge Bastion',
    subtitle: 'Western Controlled Stone Crossing',
    polityId: 'garamov_domain',
    tier: 'town',
    kind: 'Western Frontier Crossing',
    x: 5220, y: 3060,
    population: 1350,
    garrison: 90,
    fortLevel: 3,
    terrain: 'bridge_crossing',
    isDomainInterior: true,
    isCrossing: true,
    closedFrontier: true,
    storyCardId: 2,
    art: LOCATION_50_ART_ASSETS.greybridge,
    hasIllustratedPlate: true,
    resources: ['stone', 'timber', 'fish'],
    presentCharacters: [],
    description: 'Western stone bridge and bastion controlling Crowglass Forest timber routes and western entry permits (1,350 residents). Site of the four-day Greybridge Supply Operation (Eldar age 28), prompting Marshal Severan Korr\'s note: "He chose the bridge over the glory."'
  },
  {
    id: 'rimewatch_fort',
    name: 'Rimewatch Fort & Night\'s Crown',
    subtitle: 'Northern Survey Datum (5,460 m) & Glacier Watch',
    polityId: 'garamov_domain',
    tier: 'fort',
    kind: 'Alpine Observation Fort',
    x: 5620, y: 2740,
    population: 480,
    garrison: 95,
    fortLevel: 4,
    terrain: 'glacier_peak',
    isDomainInterior: true,
    closedFrontier: true,
    storyCardId: 2,
    art: LOCATION_50_ART_ASSETS.rimewatch_fort,
    hasIllustratedPlate: true,
    resources: ['stone', 'fur'],
    presentCharacters: [],
    description: 'High observation shelter beneath Night\'s Crown (5,460 m) coordinating the 11 permanent signal towers and 20 seasonal watch posts across the 565.0 km perimeter.'
  },
  {
    id: 'widows_notch',
    name: "Widow's Notch Sealfort",
    subtitle: 'Condemned 19 km Track · Sealed Frontier',
    polityId: 'garamov_domain',
    tier: 'fort',
    kind: 'Sealed Frontier Fort',
    x: 5310, y: 2820,
    population: 220,
    garrison: 75,
    fortLevel: 4,
    terrain: 'cliff_pass',
    isDomainInterior: true,
    isCrossing: true,
    sealed: true,
    closedFrontier: true,
    storyCardId: 2,
    art: LOCATION_50_ART_ASSETS.widows_notch,
    hasIllustratedPlate: true,
    resources: ['stone'],
    presentCharacters: [],
    description: 'Guards Pillar P-116 and the condemned 19 km Widow\'s Notch Track—permanently barred to lawful traffic under Domain law. Site of the brutal 9-hour night defence (Eldar age 24) memorialized in the Chronicle of Fallen Names.'
  },

  // === GARAM EMPIRE ===
  {
    id: 'rimegard',
    name: 'Rimegard',
    subtitle: 'Imperial Capital of Garam · Seat of King Rovan III',
    polityId: 'garam',
    tier: 'capital',
    kind: 'Imperial Capital',
    x: 4400, y: 2180,
    population: 118000,
    garrison: 4800,
    fortLevel: 5,
    terrain: 'winter_city',
    storyCardId: 4,
    art: ART_ASSETS.locations.rimegard,
    hasIllustratedPlate: true,
    resources: ['timber', 'fur', 'iron_ore', 'salt'],
    presentCharacters: ['rovan_iii', 'amara_garam', 'hadran_keld', 'torvan_keld'],
    description: 'Fortified winter capital of the Garam Empire and seat of King Rovan III, Princess Amara Garam, and Grand Constable Hadran Keld. Anchored by the Grand Timber Sledge-Ramp, Storehouse Oath granaries, and the third authenticated copy of the Great Garamov Survey.'
  },
  {
    id: 'the_monolith',
    name: 'The Monolith (Great Northern Rampart)',
    subtitle: '300-Mile Frontier Defence Zone',
    polityId: 'garam',
    tier: 'fort',
    kind: 'Frontier Defence Network',
    x: 6100, y: 1220,
    population: 14000,
    garrison: 3200,
    fortLevel: 5,
    terrain: 'winter_fort',
    storyCardId: 8,
    art: ART_ASSETS.locations.theMonolith,
    hasIllustratedPlate: true,
    resources: ['stone', 'timber'],
    presentCharacters: ['valric_thornwall', 'leif_halvorsson'],
    description: 'Layered northern rampart sections, earthworks, and watch-forts guarding Garam\'s northern reach.'
  },

  // === VALEDORN CROWNLANDS & CONTESTED KEY CENTRES ===
  {
    id: 'valedorn_city',
    name: 'Valedorn',
    subtitle: 'High Capital · Seat of the High Throne of All Crowns',
    polityId: 'valedorn',
    tier: 'capital',
    kind: 'High Capital',
    x: 7040, y: 4050,
    population: 240000,
    garrison: 5200,
    fortLevel: 5,
    terrain: 'walled_city',
    storyCardId: 4,
    art: LOCATION_50_ART_ASSETS.valedorn_city,
    hasIllustratedPlate: true,
    resources: ['silver', 'paper_ink', 'wool', 'grain'],
    presentCharacters: ['isolde_valemont', 'edric_aldricson', 'roderic_vael', 'maerwynn_solmere', 'tomas_veyr', 'elenora_valemont', 'cedric_ashbourne', 'garrick_vane', 'lysa_quill', 'edwyn_marr', 'corvin_hale', 'mirena_vaust', 'maeron_dusk', 'othric_pell', 'edrin_vale', 'severic_nhal', 'evelia_rosethorne', 'kerran_vale'],
    description: 'High Capital of the known world—framing Lion Square, Redmill Market, the Cathedral of the First Light, and High Justiciar Edwyn Marr\'s Court of Heralds. Upon King Aldric III\'s death at Dawn Watch, five claimants contest the Lion Crown while the Seven Electors weigh Recognition.'
  },
  {
    id: 'blackfen',
    name: 'Blackfen',
    subtitle: 'Fortified Marsh Crossing & Moat Ashcombe Watchtowers',
    polityId: 'valedorn',
    tier: 'city',
    kind: 'Strategic Causeway Barony',
    x: 7600, y: 4620,
    population: 28500,
    garrison: 1850,
    fortLevel: 4,
    terrain: 'blackfen_bridge',
    storyCardId: 5,
    art: ART_ASSETS.locations.blackfen,
    hasIllustratedPlate: true,
    resources: ['fish', 'clay', 'hemp', 'timber'],
    presentCharacters: ['mirelle_ashcombe', 'veyra_sorn'],
    description: 'Marshland barony controlling the fortified stone bridge, causeway toll bar, Twin Basalt Watchtowers, and Grand Sounding-Post between Valedorn, Goldmere, and Ironvale.'
  },
  {
    id: 'goldmere',
    name: 'Goldmere',
    subtitle: 'Granary of Power · Electoral Grain Heartland',
    polityId: 'valedorn',
    tier: 'city',
    kind: 'Granary & Market Seat',
    x: 8720, y: 5150,
    population: 74000,
    garrison: 2200,
    fortLevel: 3,
    terrain: 'fertile_plains',
    storyCardId: 5,
    art: ART_ASSETS.locations.goldmere,
    hasIllustratedPlate: true,
    resources: ['grain', 'fodder', 'wool', 'draft_oxen'],
    presentCharacters: ['elsbeth_goldmere'],
    description: 'Fertile agricultural breadbasket under Countess Elsbeth—whose weighhouses and grain convoys sustain cities and winter realms across the continent.'
  },
  {
    id: 'ironvale',
    name: 'Ironvale',
    subtitle: 'Foundry Sluice & Electoral Industrial Seat',
    polityId: 'valedorn',
    tier: 'city',
    kind: 'Foundry & Mining Seat',
    x: 5820, y: 5050,
    population: 52000,
    garrison: 2100,
    fortLevel: 3,
    terrain: 'highland_mines',
    storyCardId: 5,
    art: LOCATION_50_ART_ASSETS.ironvale,
    hasIllustratedPlate: true,
    resources: ['iron_ore', 'coal', 'copper', 'smelted_steel'],
    presentCharacters: ['oswin_ironholt'],
    description: 'Water-powered bellows and trip-hammers of Lord Oswin Ironholt—primary source of smelted iron, plate harness repairs, and siege hardware.'
  },
  {
    id: 'lumenhold',
    name: 'Lumenhold',
    subtitle: 'Theocratic Seat of Pontiff-King Aurelian IX',
    polityId: 'lumenhold',
    tier: 'capital',
    kind: 'Ecclesiastical Capital',
    x: 9040, y: 4120,
    population: 68000,
    garrison: 2600,
    fortLevel: 4,
    terrain: 'walled_city',
    storyCardId: 5,
    art: LOCATION_50_ART_ASSETS.lumenhold,
    hasIllustratedPlate: true,
    resources: ['herbs', 'paper_ink', 'silver'],
    presentCharacters: ['aurelian_ix'],
    description: 'Seat of the Church of First Light, holding one of the Seven Elector votes and authenticating coronation oaths.'
  },

  // === OTHER LIVING EMPIRES & AUTONOMOUS CROWNS ===
  {
    id: 'aurevannis',
    name: 'Aurevannis',
    subtitle: 'Imperial Capital of the Modern Ashen Empire',
    polityId: 'ashen',
    tier: 'capital',
    kind: 'Imperial Capital',
    x: 4410, y: 5490,
    population: 215000,
    garrison: 6200,
    fortLevel: 5,
    terrain: 'walled_city',
    storyCardId: 4,
    art: FACTION_NEW_ART_ASSETS.aurevannisModern,
    hasIllustratedPlate: true,
    resources: ['copper', 'stone', 'paper_ink', 'siege_engines'],
    presentCharacters: ['darius_varkhan', 'seraphine_varkhan', 'nadir_varkhan', 'severan_korr', 'vaelora_varkhan', 'mahir_qadren'],
    description: 'Capital of Emperor Darius Varkhan, Empress Seraphine Varkhan, Prince Nadir, and Marshal Severan Korr—ivory stone, copper-lit avenues, medical academy, and paved supply depots, wholly distinct from Vhalzareth\'s Severed Legions.'
  },
  {
    id: 'ordu_tengir',
    name: 'Ordu-Tengir',
    subtitle: 'Sun-Dial Citadel · Eastern Steppe Assembly Seat',
    polityId: 'steppe',
    tier: 'capital',
    kind: 'Seasonal Imperial Seat',
    x: 11120, y: 2400,
    population: 64000,
    garrison: 3800,
    fortLevel: 3,
    terrain: 'steppe_plains',
    storyCardId: 4,
    art: LOCATION_50_ART_ASSETS.ordu_tengir,
    hasIllustratedPlate: true,
    resources: ['warhorses', 'hides', 'wool', 'salt'],
    presentCharacters: ['arslan_temur', 'saran_temur', 'khasar_tegin', 'tumar_bek'],
    description: 'Recognized seasonal assembly ground of Great Khan Arslan Temur, built around the Sun-Dial Citadel and steppe caravan wells.'
  },
  {
    id: 'falcrest',
    name: 'Falcrest',
    subtitle: 'Great Scaffold Citadel · Avarran High Seat',
    polityId: 'avarran',
    tier: 'capital',
    kind: 'Mountain Imperial Capital',
    x: 3770, y: 4050,
    population: 82000,
    garrison: 3900,
    fortLevel: 5,
    terrain: 'cliff_pass',
    storyCardId: 4,
    art: LOCATION_50_ART_ASSETS.falcrest,
    hasIllustratedPlate: true,
    resources: ['stone', 'iron_ore', 'wool', 'warhorses'],
    presentCharacters: ['yseld_avarenne', 'caelia_varden', 'renna_vale'],
    description: 'Terraced cliffside fortress of Empress Yseld Avarenne guarding the Avarran Passchain.'
  },
  {
    id: 'tiravel',
    name: 'Tiravel',
    subtitle: 'Ordel River Capital & Broken Arch Crossing',
    polityId: 'ordel',
    tier: 'capital',
    kind: 'River Imperial Capital',
    x: 11160, y: 4690,
    population: 165000,
    garrison: 4200,
    fortLevel: 4,
    terrain: 'valley_river',
    storyCardId: 4,
    art: LOCATION_50_ART_ASSETS.tiravel,
    hasIllustratedPlate: true,
    resources: ['grain', 'fish', 'timber', 'barges'],
    presentCharacters: ['talia_ordel', 'dain_orrow', 'jorin_vass', 'mina_pell'],
    description: 'River capital of Empress Talia Ordel, guarded by the Broken Arch aqueduct-gate and Crown Sluice-Gates.'
  },
  {
    id: 'krakens_reach',
    name: "Kraken's Reach",
    subtitle: 'Sea-Wall & Iron Boom · Skeld Maritime Capital',
    polityId: 'skeld',
    tier: 'capital',
    kind: 'Maritime Capital',
    x: 1786, y: 2871,
    waterAngleDeg: 230,
    population: 92000,
    garrison: 3400,
    fortLevel: 4,
    terrain: 'harbour_coast',
    storyCardId: 4,
    art: LOCATION_50_ART_ASSETS.krakens_reach,
    hasIllustratedPlate: true,
    resources: ['fish', 'salt', 'timber', 'hemp'],
    presentCharacters: ['ysra_hald', 'eira_hald', 'haakon_greywake'],
    description: 'Safe harbour of Sea-Empress Ysra Hald protected by a stone breakwater and mechanically raised Iron Boom.'
  },
  {
    id: 'thornhall',
    name: 'Thornhall',
    subtitle: 'Thornwald Imperial Seat & Charcoal Trenches',
    polityId: 'thornwald',
    tier: 'capital',
    kind: 'Forest Imperial Capital',
    x: 8410, y: 5940,
    population: 105000,
    garrison: 4100,
    fortLevel: 4,
    terrain: 'deep_forest',
    storyCardId: 4,
    art: LOCATION_50_ART_ASSETS.thornhall,
    hasIllustratedPlate: true,
    resources: ['timber', 'coal', 'hides', 'herbs'],
    presentCharacters: ['maelin_thornhart', 'orren_thornhart', 'garran_veld', 'sela_fen'],
    description: 'Ancient oak-and-stone seat of Empress Maelin Thornhart, Prince Orren Thornhart, and field surgeon Sela Fen, shielded by the flooded ditches and timber obstacles of the Charcoal Trenches and sacred Guest-Right law.'
  },
  {
    id: 'silvercross',
    name: 'Silvercross',
    subtitle: 'Capital of Autonomous Veyrmark · Electoral Seat',
    polityId: 'veyrmark',
    tier: 'capital',
    kind: 'Autonomous Principality',
    x: 10290, y: 3850,
    population: 76000,
    garrison: 2500,
    fortLevel: 4,
    terrain: 'fertile_plains',
    storyCardId: 5,
    art: LOCATION_50_ART_ASSETS.silvercross,
    hasIllustratedPlate: true,
    resources: ['silver', 'grain', 'wool'],
    presentCharacters: ['othmar_veyrmark'],
    description: 'Neutral crown-state of Grand Duke Othmar under the Veyrmark Neutrality Statute, holding one of the Seven Elector votes.'
  },
  {
    id: 'elyrath_ruins',
    name: 'Elyrath (Ruined First Capital)',
    subtitle: 'Historical Ruin of the Forgotten First Empire',
    polityId: 'hollow_crown',
    tier: 'ruin',
    kind: 'Ancient Archaeological Site',
    x: 13310, y: 5560,
    population: 340,
    garrison: 180,
    fortLevel: 2,
    terrain: 'ruined_steppe',
    storyCardId: 9,
    art: ART_ASSETS.locations.hollowCrown,
    resources: ['stone'],
    presentCharacters: [],
    description: 'Shattered terraced capital of Vhalzareth\'s Forgotten First Empire, broken after eleven winters of coalition attrition led in part by river-captain Orren of the Low Fords—primary evidence source for the unresolved Seven Seals.'
  },
  {
    id: 'hollow_crown_citadel',
    name: 'Hollow Crown Citadel',
    subtitle: "Vhalzareth's Ancient Stronghold (Separate from Modern Ashen)",
    polityId: 'hollow_crown',
    tier: 'fort',
    kind: 'Ancient Hostile Stronghold',
    x: 14950, y: 6540,
    population: 4200,
    garrison: 3100,
    fortLevel: 5,
    terrain: 'cliff_pass',
    storyCardId: 9,
    art: ART_ASSETS.locations.hollowCrown,
    hasIllustratedPlate: true,
    resources: ['iron_ore', 'stone'],
    presentCharacters: ['vhalzareth', 'pale_marshal'],
    description: 'Remote fortress tied to Vhalzareth, the Pale Marshal, and disputed records of the Severed Legions. Finite garrison and routes; not an eighth living empire.'
  }
];

// Merge all 120 canonical locations from world-gazetteer.js onto the 23 rich anchor records (0 duplicates)
{
  const existingById = new Map(CANON_SETTLEMENTS.map(s => [s.id, s]));
  for (const g of GAZETTEER_LOCATIONS) {
    const plate112 = LOCATION_112_ART_ASSETS[g.id];
    if (plate112) {
      g.art = plate112;
      g.hasIllustratedPlate = true;
      if (!g.plateTitle) {
        g.plateTitle = plate112.replace(/^assets\/art\/locations\//, '').replace(/\.jpeg$/i, '');
      }
    }
    const mappedArt = plate112 || g.art || null;
    if (existingById.has(g.id)) {
      const anchor = existingById.get(g.id);
      if (!anchor.masterId) anchor.masterId = g.masterId;
      if (!anchor.region) anchor.region = g.region;
      if (!anchor.infrastructure) anchor.infrastructure = g.infrastructure;
      anchor.x = g.x;
      anchor.y = g.y;
      anchor.isDomainInterior = Boolean(g.isDomainInterior);
      anchor.isOutsideBoundary = Boolean(g.isOutsideBoundary);
      anchor.closedFrontier = Boolean(g.closedFrontier);
      anchor.sealed = Boolean(g.sealed);
      anchor.gazetteerPopulation = g.population;
      anchor.gazetteerGarrison = g.garrison;
      if (['river_port', 'alpine_pass', 'coastal', 'port', 'harbor'].includes(g.terrain) || !anchor.terrain) {
        anchor.terrain = g.terrain;
      }
      if (g.waterAngleDeg != null) anchor.waterAngleDeg = g.waterAngleDeg;
      if (g.plateTitle && !anchor.plateTitle) anchor.plateTitle = g.plateTitle;
      if (plate112) {
        anchor.art = plate112;
        anchor.hasIllustratedPlate = true;
      } else if (anchor.hasIllustratedPlate == null && g.hasIllustratedPlate) {
        anchor.hasIllustratedPlate = true;
      }
      continue;
    }
    const pol = POLITIES.find(p => p.id === g.polityId);
    const extraPresence = {
      vukovic_watch: ['dragomir_vukovic', 'sorin_blackwater'],
      wolfhaven: ['boren_kael'],
      frostgate_outer_hall: ['maren_coldwell'],
      quillspire: ['qadir_al_senn'],
      cinderforge: ['varek_ironlung'],
      kara_kuduk: ['aga_baysal'],
      grey_pass_bastion: ['davin_cragborn'],
      crown_sluice: ['hesper_vane'],
      saltspire: ['torbjorn_saltbeard'],
      reefwatch_light: ['astrid_kelp_eye'],
      hearth_oath: ['brenna_moss'],
      redmill_market: ['aldric_bell']
    };
    CANON_SETTLEMENTS.push({
      ...g,
      storyCardId: g.polityId === 'garamov_domain' ? 2 : (g.polityId === 'hollow_crown' ? 9 : 8),
      art: mappedArt || pol?.art || ART_ASSETS.locations.garamovDomain,
      hasIllustratedPlate: Boolean(plate112 || g.hasIllustratedPlate),
      presentCharacters: extraPresence[g.id] || []
    });
  }
}

/**
 * Full Surveyed Garamov Domain Registry (from World Atlas lines 83-204):
 * 7 sectors, 18 chartered villages, 12 hamlets, 7 estates, 9 mines, 2 quarries,
 * 8 active roads + 1 condemned track, 31 watch stations (11 signal towers + 20 seasonal posts).
 */
export const DOMAIN_SURVEY_REGISTRY = Object.freeze({
  sectors: [
    { id: 'crown_of_night', name: 'Crown of Night', lengthKm: 126.4, pillars: 27, cairns: 86, terrain: 'Glaciers & ice cliffs' },
    { id: 'graveglass_wall', name: 'Graveglass Wall', lengthKm: 81.6, pillars: 18, cairns: 58, terrain: 'Black rock & frozen ravines' },
    { id: 'frostwall', name: 'Frostwall', lengthKm: 105.2, pillars: 22, cairns: 77, terrain: 'Escarpments & mountain saddles' },
    { id: 'frostgate_watershed', name: 'Frostgate Watershed', lengthKm: 62.8, pillars: 13, cairns: 42, terrain: 'Principal controlled pass' },
    { id: 'blackfang_ridge', name: 'Blackfang Ridge', lengthKm: 74.3, pillars: 16, cairns: 51, terrain: 'Wind-scoured peaks' },
    { id: 'wolfs_teeth', name: "Wolf's Teeth", lengthKm: 53.6, pillars: 11, cairns: 36, terrain: 'Forested gorges & ridges' },
    { id: 'widows_wall', name: "Widow's Wall", lengthKm: 61.1, pillars: 14, cairns: 37, terrain: 'Near-vertical cliffs' }
  ],
  villages: [
    'Thornwell', "Vargan's Hollow", 'Coldmere', 'Bellwether',
    'Orestead', 'Emberfall', 'Redstone', "Hammer's End",
    'Ravenbrook', 'Slateford', 'Wraithfield',
    'Whitebarrow', 'Gatewatch', 'Snowmere', 'High Shepherds',
    'Pinefall', 'Wolfcross', 'Ashenstead'
  ],
  hamlets: [
    'Kettlefold', 'Mossvein', 'Hearthsward', 'Longdark', 'Flintrest', 'Coldbarrow',
    'Nine Pines', 'Sablewick', 'Hushwater', 'Little Cairn', 'Fellside', 'Lantern End'
  ],
  estates: [
    'Blackthorn Demesne', 'High Barrow', 'Frostmeadow', 'Alderbreak',
    'Redwake Hall', 'Stonevein Grange', 'Houndsgate Lodge'
  ],
  mines: [
    { name: 'Deep Crown Mine', output: 'iron_ore', status: 'Active' },
    { name: 'Redvein Mine', output: 'iron_ore', status: 'Active (weather-exposed)' },
    { name: 'Crowbone Mine', output: 'iron_ore', status: 'Seasonal' },
    { name: 'Moonless Vault', output: 'silver', status: 'Active (audited)' },
    { name: "Widow's Coin Mine", output: 'silver', status: 'Active' },
    { name: 'Red Copper Mine', output: 'copper', status: 'Active' },
    { name: 'Black Salt Hollow', output: 'salt', status: 'Active' },
    { name: 'Coldflame Drift', output: 'coal', status: 'Hazardous' },
    { name: 'Bitterglass Mine', output: 'lead', status: 'Mostly Flooded' }
  ],
  quarries: [
    { name: 'Slate Widow Quarry', output: 'slate' },
    { name: 'Graveglass Quarry', output: 'stone' }
  ],
  roads: [
    { name: 'Rimegate Road', lengthKm: 112, active: true, route: 'Frostgate ↔ Blackthorne Ward' },
    { name: 'Iron Road', lengthKm: 74, active: true, route: 'Blackthorne Ward ↔ Ironvein' },
    { name: 'Grimwater Causeway', lengthKm: 49, active: true, route: 'Blackthorne Ward ↔ Grimwater' },
    { name: 'Greybridge Road', lengthKm: 61, active: true, route: 'Blackthorne Ward ↔ Greybridge' },
    { name: 'Crowglass Track', lengthKm: 83, active: true, route: 'Western seasonal forest route' },
    { name: "High Shepherd's Way", lengthKm: 37, active: true, route: 'High pastures (winter-prone)' },
    { name: 'Black Stair Military Road', lengthKm: 28, active: true, route: 'Ashen Stair Fort & reserve stores' },
    { name: 'Chain of Lanterns Road', lengthKm: 44, active: true, route: 'Roadside hamlets & signal relays' },
    { name: "Widow's Notch Track", lengthKm: 19, active: false, route: 'CONDEMNED & SEALED' }
  ],
  watchStations: {
    signalTowers: [
      'Crownwatch Tower', 'Crowfather Signal Tower', 'Rimeglass Beacon', 'Frostwall Crown Tower',
      'Frostgate High Beacon', 'Frostgate Outer Signal', 'Blackfang Signal Tower', "Wolf's Teeth Tower",
      "Widow's Wall Tower", 'Graveglass Lookout Tower', 'East Sable Signal Tower'
    ],
    seasonalPosts: [
      'Snowblind Post', 'Three Cairns Shelter', 'Pale Antler Watch', 'Ashglass Lean-to',
      'The Split Boulder', 'White Needle Post', 'Icefall Shelter', 'Grey Wolf Station',
      'Sable Notch Post', 'Coldwater Watch', 'Lantern Spur Post', 'Scree Rim Shelter',
      'Bitter Wind Post', 'Rime Crest Shelter', 'Pine Gap Watch', 'Moss Ridge Post',
      'North Datum Shelter', 'Glass Shelf Post', 'Fell Gate Shelter', 'Red Ridge Post'
    ]
  }
});

/**
 * Principal Characters & Cognitive Seeds (wired directly to organized JPG portraits + SVG fallbacks).
 */
import { ELDAR_PEAK_HUMAN_ATTRIBUTES, ELDAR_CANON_PERSONALITY, ELDAR_FORMATIVE_BETRAYALS, ELDAR_FORMATIVE_BETRAYAL_CONTEXT, ELDAR_BIOGRAPHICAL_CHRONOLOGY, getPeakWorldPresence, applyPeakWorldPresence, applyEldarSovereignCanon } from './eldar-sovereign-canon.js';

export const CORE_CHARACTERS_72 = [
  {
    id: 'eldar_garamov',
    name: 'Eldar Garamov',
    title: 'Grand Duke of House Garamov · The Black Warrant',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'protagonist',
    art: ART_ASSETS.characters.eldar,
    playableStart: true,
    startSummary: 'Begin at Blackthorne Keep on Day 1. Command the 1,000-strong Black Banner, enforce the 565 km Closed Frontier, secure winter grain, and weigh your claim to the contested Lion Crown.',
    personality: { ...ELDAR_CANON_PERSONALITY },
    attributes: { ...ELDAR_PEAK_HUMAN_ATTRIBUTES },
    formativeBetrayals: ELDAR_FORMATIVE_BETRAYALS,
    formativeBetrayalContext: ELDAR_FORMATIVE_BETRAYAL_CONTEXT,
    biographicalChronology: ELDAR_BIOGRAPHICAL_CHRONOLOGY,
    canonTier: 'absolute_peak_human',
    sovereignPresence: 'godlike_human_stature',
    presenceProfileId: 'eldar_garamov',
    presenceDescriptors: getPeakWorldPresence('eldar_garamov').descriptors,
    presenceSummary: getPeakWorldPresence('eldar_garamov').groundedExpression,
    publicStance: 'Sovereign under the Garamov Compact; awaits corroborated evidence from Valedorn.',
    hiddenThought: 'No crown is worth breaking the people who feed Blackthorne through eight months of snow.'
  },
  {
    id: 'aliya_jamiyeva',
    name: 'Aliya Jamiyeva',
    title: 'Grand Duchess of House Garamov · First Civil Regent',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'companion_spouse',
    art: ART_ASSETS.characters.aliya,
    personality: { honour: 86, ambition: 46, cynicism: 42, paranoia: 35, mercy: 78, greed: 15, compactLoyalty: 94 },
    publicStance: 'Steward of the civil ledgers, winter granary contracts, and the Standing Regency Writ.',
    hiddenThought: 'If winter seals Frostgate before Goldmere grain clears the yard, no speech in Valedorn will feed our valleys.',
    initialRelation: { trust: 84, standing: 82, deterrence: 52 }
  },
  {
    id: 'cedric_ravenshield',
    name: 'Cedric Ravenshield',
    title: 'Second of the Black Banner',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'companion_marshal',
    art: ART_ASSETS.characters.cedric,
    personality: { honour: 92, ambition: 22, cynicism: 54, paranoia: 58, mercy: 48, greed: 5, compactLoyalty: 95 },
    publicStance: 'Guards the Founding Oath, readiness rosters (420/650/800), and the 60-day Command Continuity Charter.',
    hiddenThought: 'Four hundred twenty can ride in twenty-four hours—provided our fodder carts are not bled dry on fool errands.',
    initialRelation: { trust: 86, standing: 88, deterrence: 76 }
  },
  {
    id: 'serella_garamov',
    name: 'Serella Garamov',
    title: 'Keeper of the Dynastic Register & House Adviser',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'companion_advisor',
    art: ART_ASSETS.characters.serella,
    personality: { honour: 72, ambition: 62, cynicism: 70, paranoia: 64, mercy: 44, greed: 24, compactLoyalty: 88 },
    publicStance: 'Maintains the Dynastic Register, authenticated Compact copies, and Regency Council chair.',
    hiddenThought: 'Cassian talks too often to couriers from the south; I must verify every wax seal before it reaches Eldar.',
    initialRelation: { trust: 68, standing: 76, deterrence: 60 }
  },
  {
    id: 'cassian_garamov',
    name: 'Cassian Garamov',
    title: 'Cousin of House Garamov · Envoy with Veiled Court Ties',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'companion_intrigue',
    art: ART_ASSETS.characters.cassian,
    personality: { honour: 40, ambition: 78, cynicism: 84, paranoia: 68, mercy: 36, greed: 52, compactLoyalty: 54 },
    publicStance: 'Offers quiet intelligence on Valedorn claimants, Elector price-tags, and Veiled Court whispers.',
    hiddenThought: 'Honour keeps a mountain pass, cousin, but leverage buys four Electors before a single arrow flies.',
    initialRelation: { trust: 46, standing: 58, deterrence: 64 }
  },
  {
    id: 'rovan_iii',
    name: 'King Rovan III',
    title: 'King of Garam · The Direwolf King',
    polityId: 'garam',
    locationId: 'rimegard',
    role: 'ruler',
    art: ART_ASSETS.characters.rovan,
    playableStart: true,
    startSummary: 'Command Garam\'s 29,000-man conventional Imperial Army from Rimegard under winter scarcity while honoring—or testing—the Garamov Compact.',
    personality: { honour: 91, ambition: 52, cynicism: 46, paranoia: 44, mercy: 52, greed: 18, compactLoyalty: 80 },
    publicStance: 'Respects Eldar as an equal sovereign under the Compact, yet demands clarity on northern defence.',
    hiddenThought: 'If Valedorn splinters, Garam cannot survive a winter blockade—I need Eldar at my flank, not behind closed gates.',
    initialRelation: { trust: 58, standing: 68, deterrence: 74 }
  },
  {
    id: 'isolde_valemont',
    name: 'Queen Isolde Valemont',
    title: 'Contested Lion Queen of Valedorn (Incumbent Claimant)',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'claimant',
    art: ART_ASSETS.characters.isolde,
    playableStart: true,
    startSummary: 'Hold Valedorn\'s High Capital and Royal Host against four rival claimants while courting four of the Seven Electors for Recognition.',
    personality: { honour: 58, ambition: 88, cynicism: 76, paranoia: 72, mercy: 42, greed: 46, compactLoyalty: 62 },
    publicStance: 'Invokes incumbency and stability at Valedorn while summoning the Great Gathering of Crowns.',
    hiddenThought: 'If Eldar Garamov marches south with the Black Banner, half the Electors will reconsider every oath they swore me.',
    initialRelation: { trust: 34, standing: 52, deterrence: 66 }
  },
  {
    id: 'darius_varkhan',
    cardId: 'darius_varkhan',
    portraitSvgId: 'darius_varkhan',
    name: 'Emperor Darius Varkhan',
    title: 'Emperor of the Modern Ashen Empire',
    polityId: 'ashen',
    locationId: 'aurevannis',
    role: 'ruler',
    art: ART_ASSETS.characters.darius,
    playableStart: true,
    startSummary: 'Direct the 46,000-strong modern Ashen professional army, siege engineers, and southern supply depots from Aurevannis.',
    personality: { honour: 62, ambition: 90, cynicism: 74, paranoia: 56, mercy: 40, greed: 58, compactLoyalty: 66 },
    publicStance: 'Champions administrative order, infrastructure, and engineering across the southern supply roads.',
    hiddenThought: 'Fools confuse my Aurevannis legions with Vhalzareth\'s ancient legends. Let them; fear saves siege powder.',
    initialRelation: { trust: 38, standing: 54, deterrence: 72 }
  },
  {
    id: 'arslan_temur',
    name: 'Great Khan Arslan Temur',
    title: 'Great Khan of the Eastern Steppe Empire',
    polityId: 'steppe',
    locationId: 'ordu_tengir',
    role: 'ruler',
    art: ART_ASSETS.characters.arslan,
    personality: { honour: 80, ambition: 72, cynicism: 50, paranoia: 42, mercy: 46, greed: 28, compactLoyalty: 68 },
    publicStance: 'Rules from the Sun-Dial Citadel of Ordu-Tengir; values horse-relays and open steppe compacts.',
    hiddenThought: 'Lowland kings count walls; we count wells and remounts.',
    initialRelation: { trust: 50, standing: 56, deterrence: 72 }
  },
  {
    id: 'yseld_avarenne',
    name: 'Empress Yseld Avarenne',
    title: 'Empress of the Avarran High Empire',
    polityId: 'avarran',
    locationId: 'falcrest',
    role: 'ruler',
    art: ART_ASSETS.characters.yseld,
    personality: { honour: 84, ambition: 60, cynicism: 56, paranoia: 50, mercy: 52, greed: 22, compactLoyalty: 82 },
    publicStance: 'Holds the Great Scaffold Citadel at Falcrest and respects House Garamov\'s mountain jurisdiction.',
    hiddenThought: 'Two mountain sovereigns understand pass law better than all the lowlands combined.',
    initialRelation: { trust: 60, standing: 66, deterrence: 68 }
  },
  {
    id: 'talia_ordel',
    name: 'Empress Talia Ordel',
    title: 'Empress of the Ordel River Empire',
    polityId: 'ordel',
    locationId: 'tiravel',
    role: 'ruler',
    art: ART_ASSETS.characters.talia,
    personality: { honour: 74, ambition: 66, cynicism: 62, paranoia: 52, mercy: 60, greed: 42, compactLoyalty: 76 },
    publicStance: 'Controls the Broken Arch of Tiravel and the river barge convoys feeding the interior.',
    hiddenThought: 'Sluice-gates and grain barges decide campaigns faster than cavalry charges.',
    initialRelation: { trust: 54, standing: 60, deterrence: 62 }
  },
  {
    id: 'ysra_hald',
    name: 'Sea-Empress Ysra Hald',
    title: 'Sea-Empress of the Skeld Maritime Empire',
    polityId: 'skeld',
    locationId: 'krakens_reach',
    role: 'ruler',
    art: ART_ASSETS.characters.ysra,
    personality: { honour: 68, ambition: 74, cynicism: 66, paranoia: 54, mercy: 42, greed: 46, compactLoyalty: 62 },
    publicStance: 'Commands the Iron Boom of Kraken\'s Reach and the 35-island western archipelago.',
    hiddenThought: 'No coastal convoy sails without paying tribute to the Kraken\'s chain.',
    initialRelation: { trust: 46, standing: 54, deterrence: 70 }
  },
  {
    id: 'maelin_thornhart',
    name: 'Empress Maelin Thornhart',
    title: 'Empress of the Thornwald Empire',
    polityId: 'thornwald',
    locationId: 'thornhall',
    role: 'ruler',
    art: ART_ASSETS.characters.maelin,
    personality: { honour: 82, ambition: 56, cynicism: 58, paranoia: 54, mercy: 54, greed: 20, compactLoyalty: 78 },
    publicStance: 'Enforces ancient Guest Right and defends the Charcoal Trenches of Thornhall.',
    hiddenThought: 'The forest remembers every broken treaty.',
    initialRelation: { trust: 54, standing: 62, deterrence: 68 }
  },
  {
    id: 'edric_aldricson',
    cardId: 9,
    portraitSvgId: 9,
    name: 'Prince Edric Aldricson',
    title: 'Direct Hereditary Claimant to the Lion Crown',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'claimant',
    art: EXTENDED_ART_ASSETS.edric,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 74, ambition: 78, cynicism: 48, paranoia: 52, mercy: 60, greed: 32, compactLoyalty: 70 },
    publicStance: 'Asserts direct blood descent from King Aldric III and seeks authentication of the Last Testament.',
    hiddenThought: 'Isolde holds the city gates, but blood and the Church of First Light can still unseat her.',
    initialRelation: { trust: 48, standing: 56, deterrence: 58 }
  },
  {
    id: 'roderic_vael',
    cardId: 10,
    portraitSvgId: 10,
    name: 'Duke Roderic Vael',
    title: 'The Iron Duke · Claimant of Order',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'claimant',
    art: EXTENDED_ART_ASSETS.rodericVael,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 54, ambition: 84, cynicism: 80, paranoia: 62, mercy: 25, greed: 44, compactLoyalty: 48 },
    publicStance: 'Argues only decisive military command can prevent continental fracture.',
    hiddenThought: 'The Black Banner is the only brotherhood that can break my pike squares on open ground.',
    initialRelation: { trust: 30, standing: 44, deterrence: 78 }
  },
  {
    id: 'maerwynn_solmere',
    cardId: 11,
    portraitSvgId: 11,
    name: 'Lady Maerwynn Solmere',
    title: 'Claimant of the Disputed Elder Line',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'claimant',
    art: EXTENDED_ART_ASSETS.maerwynn,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 66, ambition: 74, cynicism: 64, paranoia: 58, mercy: 56, greed: 38, compactLoyalty: 72 },
    publicStance: 'Presents older archival charters challenging both Isolde\'s incumbency and Edric\'s line.',
    hiddenThought: 'House Garamov\'s archive discipline could validate my charter—or expose its weakest seal.',
    initialRelation: { trust: 44, standing: 50, deterrence: 52 }
  },
  {
    id: 'elsbeth_goldmere',
    cardId: 12,
    portraitSvgId: 12,
    name: 'Countess Elsbeth of Goldmere',
    title: 'Elector of Goldmere · Mistress of the Granaries',
    polityId: 'valedorn',
    locationId: 'goldmere',
    role: 'elector',
    art: EXTENDED_ART_ASSETS.elsbeth,
    bannerArt: ART_ASSETS.locations.goldmere,
    personality: { honour: 68, ambition: 62, cynicism: 66, paranoia: 48, mercy: 64, greed: 62, compactLoyalty: 74 },
    publicStance: 'Controls continental grain exports and holds one of the Seven Elector votes.',
    hiddenThought: 'Whoever guarantees safe convoys through Blackfen earns my granaries—and my vote.',
    initialRelation: { trust: 52, standing: 60, deterrence: 56 }
  },
  {
    id: 'oswin_ironholt',
    cardId: 13,
    portraitSvgId: 13,
    name: 'Lord Oswin Ironholt',
    title: 'Elector of Ironvale · Master of Foundries',
    polityId: 'valedorn',
    locationId: 'ironvale',
    role: 'elector',
    art: EXTENDED_ART_ASSETS.oswinIronholt,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 70, ambition: 56, cynicism: 60, paranoia: 50, mercy: 48, greed: 64, compactLoyalty: 76 },
    publicStance: 'Oversees Ironvale\'s water-powered furnaces, iron road tolls, and Elector seat.',
    hiddenThought: 'Garamov ore and Ironvale bellows could dictate steel prices from Rimegard to Aurevannis.',
    initialRelation: { trust: 54, standing: 62, deterrence: 60 }
  },
  {
    id: 'mirelle_ashcombe',
    cardId: 14,
    portraitSvgId: 14,
    name: 'Lady Mirelle Ashcombe',
    title: 'Baroness of Blackfen Causeway & Moat Ashcombe',
    polityId: 'valedorn',
    locationId: 'blackfen',
    role: 'regional_lord',
    art: EXTENDED_ART_ASSETS.mirelleAshcombe,
    bannerArt: ART_ASSETS.locations.blackfen,
    personality: { honour: 64, ambition: 68, cynicism: 72, paranoia: 66, mercy: 46, greed: 58, compactLoyalty: 66 },
    publicStance: 'Maintains the Blackfen stone bridge, toll ledgers, and Twin Basalt Watchtowers.',
    hiddenThought: 'Every army marching to Goldmere must pay my bridge toll—or drown in the black peat.',
    initialRelation: { trust: 46, standing: 54, deterrence: 64 }
  },
  {
    id: 'hadrik_stonehand',
    cardId: 15,
    portraitSvgId: 15,
    name: 'Master Hadrik Stonehand',
    title: 'Master Armorer & Warden Commander of Frostgate',
    polityId: 'garamov_domain',
    locationId: 'frostgate',
    role: 'officer',
    art: ART_ASSETS.characters.hadrik,
    personality: { honour: 86, ambition: 24, cynicism: 52, paranoia: 62, mercy: 50, greed: 10, compactLoyalty: 96 },
    publicStance: 'Enforces Closed-Frontier entry writs at Frostgate Pass and maintains Nightfall\'s edge.',
    hiddenThought: 'Not a single royal messenger steps past the outer pillar without Eldar\'s waxed writ.',
    initialRelation: { trust: 80, standing: 84, deterrence: 72 }
  },
  {
    id: 'garran_holt',
    cardId: 16,
    portraitSvgId: 16,
    name: 'Master Garran Holt',
    title: 'Castellan of Blackthorne Keep & Chief Steward',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.garranHolt,
    personality: { honour: 82, ambition: 28, cynicism: 56, paranoia: 48, mercy: 58, greed: 12, compactLoyalty: 94 },
    publicStance: 'Balances the 137,000 SM annual Domain receipts against 132,000 SM obligations.',
    hiddenThought: 'Thirty days of calling up reservists from the mines will cut our silver minting in half.',
    initialRelation: { trust: 78, standing: 82, deterrence: 60 }
  },
  {
    id: 'harlan_wycliffe',
    cardId: 17,
    portraitSvgId: 17,
    name: 'Harlan Wycliffe',
    title: 'The Lord Quartermaster & Great Survey Keeper',
    polityId: 'garamov_domain',
    locationId: 'frostgate_outer_hall',
    role: 'officer',
    art: ART_ASSETS.characters.harlan,
    personality: { honour: 84, ambition: 20, cynicism: 48, paranoia: 52, mercy: 64, greed: 8, compactLoyalty: 92 },
    publicStance: 'Off-roster quartermaster stationed at the Frostgate Exchange Yard outside the surveyed boundary; audits military grain, fodder and iron consignments separately from civil trade and does not add to any force establishment.',
    hiddenThought: 'Forged chronicles win cheap applause; verified seals and stocked wagons win wars.',
    initialRelation: { trust: 76, standing: 80, deterrence: 54 }
  },
  {
    id: 'ysabet_marlowe',
    name: 'Mistress Ysabet Marlowe',
    title: 'The Lord Treasurer of Blackthorne Keep',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.ysabet,
    personality: { honour: 84, ambition: 32, cynicism: 54, paranoia: 48, mercy: 52, greed: 10, compactLoyalty: 95 },
    publicStance: 'Audits treasury revenues, silver minting, payroll, and family compact accounts.',
    hiddenThought: 'Every Silver Mark is a brick in our mountain wall.',
    initialRelation: { trust: 82, standing: 84, deterrence: 58 }
  },
  {
    id: 'mistress_elowen',
    name: 'Mistress Elowen',
    title: 'The Keeper of Life · Chief Physician',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.elowen,
    personality: { honour: 90, ambition: 18, cynicism: 36, paranoia: 32, mercy: 94, greed: 4, compactLoyalty: 90 },
    publicStance: 'Oversees Blackthorne infirmaries, field surgery chests, and wounded Banner recovery.',
    hiddenThought: 'Every veteran saved from infection is a family spared a widow\'s pension.',
    initialRelation: { trust: 86, standing: 82, deterrence: 48 }
  },
  {
    id: 'lucien_veyne',
    name: 'Lord Lucien Veyne',
    title: 'Master of Strategic & Political Counsel',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.lucien,
    personality: { honour: 76, ambition: 52, cynicism: 68, paranoia: 62, mercy: 48, greed: 18, compactLoyalty: 90 },
    publicStance: 'Advises Eldar\'s inner circle on continental treaties and Electoral coalitions.',
    hiddenThought: 'Let the five claimants exhaust their treasuries before Blackthorne tips the scale.',
    initialRelation: { trust: 78, standing: 82, deterrence: 64 }
  },
  {
    id: 'odran_voss',
    name: 'Master Odran Voss',
    title: 'Master of Intelligence & Informant Network',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.odran,
    personality: { honour: 62, ambition: 44, cynicism: 82, paranoia: 86, mercy: 38, greed: 16, compactLoyalty: 92 },
    publicStance: 'Directs Blackthorne\'s cipher rings, border watchers, and courier verification.',
    hiddenThought: 'Trust a wax seal only after you know whose candle melted it.',
    initialRelation: { trust: 76, standing: 74, deterrence: 76 }
  },
  {
    id: 'kael_draven',
    name: 'Ser Kael Draven',
    title: 'The Edge of the Black Banner · Assault Commander',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.kael,
    personality: { honour: 84, ambition: 48, cynicism: 46, paranoia: 42, mercy: 40, greed: 8, compactLoyalty: 96 },
    affectProfile: Object.freeze({
      presentation: 'Emotionally flat and difficult to read, but distinct from Toğrul: Kael uses deliberate verbal needling and calm provocation instead of silence as his primary social expression.',
      emotionalExpression: 'He never smiles, laughs, grins, or performs visible amusement. His delivery stays cold, dry, measured, and controlled, even when teasing someone he trusts.',
      provocation: 'He deliberately tests patience with precise, dry remarks, especially Toğrul, whose blank response never unsettles him. This is not cheerful banter or comic relief.',
      boundary: 'Do not change Kael’s existing personality values, combat profile, portrait, title, office, or command responsibilities.'
    }),
    publicStance: 'Leads decisive vanguard breaches and shock assaults under Eldar and Cedric.',
    hiddenThought: 'When the Black Warrant draws Nightfall, the front rank never hesitates.',
    initialRelation: { trust: 88, standing: 84, deterrence: 82 }
  },
  {
    id: 'aldwin_crowe',
    name: 'Ser Aldwin Crowe',
    title: 'Master of Field Deployments, Readiness & Drill',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.aldwin,
    personality: { honour: 88, ambition: 26, cynicism: 44, paranoia: 48, mercy: 52, greed: 6, compactLoyalty: 96 },
    publicStance: 'Maintains the five 160-man company rosters and 200-man central cadre readiness.',
    hiddenThought: 'Discipline in the courtyard prevents panic at the bridge.',
    initialRelation: { trust: 86, standing: 84, deterrence: 74 }
  },
  {
    id: 'seraphine_ashford',
    name: 'Dame Seraphine Ashford',
    title: 'The Lady of the Elite Knights · Black Banner Cavalry',
    polityId: 'garamov_domain',
    locationId: 'blackthorne_keep',
    role: 'officer',
    art: ART_ASSETS.characters.seraphine,
    personality: { honour: 90, ambition: 40, cynicism: 42, paranoia: 38, mercy: 58, greed: 8, compactLoyalty: 95 },
    publicStance: 'Commands the Black Banner heavy lancers and mounted escort.',
    hiddenThought: 'Honour without vanity—our lances ride for the Compact, never for courtly applause.',
    initialRelation: { trust: 86, standing: 86, deterrence: 78 }
  },
  {
    id: 'hadran_keld',
    name: 'Hadran Keld',
    title: 'Grand Constable of Garam · Imperial Army Commander',
    polityId: 'garam',
    locationId: 'rimegard',
    role: 'officer',
    art: ART_ASSETS.characters.hadran,
    personality: { honour: 84, ambition: 48, cynicism: 54, paranoia: 52, mercy: 48, greed: 14, compactLoyalty: 78 },
    publicStance: 'Commands Garam\'s 29,000-strong Imperial Army (strictly separate from the Black Banner).',
    hiddenThought: 'My brother Torvan admires Eldar\'s brotherhood, and I know better than to test Frostgate\'s walls.',
    initialRelation: { trust: 56, standing: 64, deterrence: 74 }
  },
  {
    id: 'garrick_vane',
    name: 'Ser Garrick Vane',
    title: 'The Unbent Lion · Champion of Valedorn',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'officer',
    art: ART_ASSETS.characters.garrick,
    personality: { honour: 88, ambition: 34, cynicism: 48, paranoia: 44, mercy: 56, greed: 10, compactLoyalty: 80 },
    publicStance: 'Captain of the High Throne household guard; awaits a lawfully recognised sovereign.',
    hiddenThought: 'Five claimants shout in the streets, yet only one keeps his word in winter.',
    initialRelation: { trust: 58, standing: 66, deterrence: 70 }
  },
  {
    id: 'torvan_keld',
    cardId: 18,
    portraitSvgId: 18,
    challengerOrder: 1,
    name: 'Torvan Keld',
    title: 'The Wolf at the Gate · Champion of Garam',
    polityId: 'garam',
    locationId: 'rimegard',
    role: 'challenger',
    art: ART_ASSETS.characters.torvan,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 90, ambition: 42, cynicism: 38, paranoia: 35, mercy: 62, greed: 10, compactLoyalty: 76 },
    publicStance: 'Inspires Garam\'s winter infantry; respects Eldar\'s martial discipline.',
    hiddenThought: 'Endurance kept our villages alive, yet I wonder when stubbornness stops being virtue.',
    initialRelation: { trust: 60, standing: 64, deterrence: 68 }
  },
  {
    id: 'mahir_qadren',
    cardId: 22,
    portraitSvgId: 22,
    challengerOrder: 2,
    name: 'Mahir Qadren',
    title: 'The Sword That Reads · Champion of the Ashen Empire',
    polityId: 'ashen',
    locationId: 'aurevannis',
    role: 'challenger',
    art: ART_ASSETS.characters.mahir,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 78, ambition: 56, cynicism: 62, paranoia: 45, mercy: 52, greed: 18, compactLoyalty: 70 },
    publicStance: 'Studies every duelist\'s footwork before drawing steel for Aurevannis.',
    hiddenThought: 'Eldar Garamov fights without wasted gesture—a mirror I must test cleanly.',
    initialRelation: { trust: 50, standing: 58, deterrence: 70 }
  },
  {
    id: 'khasar_tegin',
    cardId: 23,
    portraitSvgId: 23,
    challengerOrder: 3,
    name: 'Khasar Tegin',
    title: 'The Spear of the Open Sky · Champion of the Eastern Steppe',
    polityId: 'steppe',
    locationId: 'ordu_tengir',
    role: 'challenger',
    art: ART_ASSETS.characters.khasar,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 82, ambition: 54, cynicism: 44, paranoia: 36, mercy: 48, greed: 20, compactLoyalty: 66 },
    publicStance: 'Leads Ordu-Tengir\'s vanguard lancers across open steppe horizons.',
    hiddenThought: 'Only mountain men who break horses in snow can read our feints.',
    initialRelation: { trust: 52, standing: 54, deterrence: 72 }
  },
  {
    id: 'caelia_varden',
    cardId: 24,
    portraitSvgId: 24,
    challengerOrder: 4,
    name: 'Dame Caelia Varden',
    title: 'The Falcon\'s Last Wall · Champion of Avarra',
    polityId: 'avarran',
    locationId: 'falcrest',
    role: 'challenger',
    art: ART_ASSETS.characters.caelia,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 88, ambition: 40, cynicism: 50, paranoia: 42, mercy: 56, greed: 10, compactLoyalty: 82 },
    publicStance: 'Holds the Avarran Passchain and Falcrest high approaches.',
    hiddenThought: 'If the mountain realms stand together, lowland armies bleed out on our slopes.',
    initialRelation: { trust: 58, standing: 64, deterrence: 66 }
  },
  {
    id: 'dain_orrow',
    cardId: 25,
    portraitSvgId: 25,
    challengerOrder: 5,
    name: 'Dain Orrow',
    title: 'The Bridge That Held · Champion of Ordel',
    polityId: 'ordel',
    locationId: 'tiravel',
    role: 'challenger',
    art: ART_ASSETS.characters.dain,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 84, ambition: 38, cynicism: 48, paranoia: 40, mercy: 64, greed: 14, compactLoyalty: 78 },
    publicStance: 'Defends the Broken Arch of Tiravel and Ordel\'s river crossings.',
    hiddenThought: 'A bridge kept open for grain feeds more people than ten glorious charges.',
    initialRelation: { trust: 62, standing: 64, deterrence: 62 }
  },
  {
    id: 'haakon_greywake',
    cardId: 26,
    portraitSvgId: 26,
    challengerOrder: 6,
    name: 'Haakon Greywake',
    title: 'The Storm\'s Debt · Champion of Skeld',
    polityId: 'skeld',
    locationId: 'krakens_reach',
    role: 'challenger',
    art: ART_ASSETS.characters.haakon,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 72, ambition: 60, cynicism: 58, paranoia: 44, mercy: 44, greed: 36, compactLoyalty: 62 },
    publicStance: 'Commands Kraken\'s Reach iron-boom raiders and western sea lanes.',
    hiddenThought: 'Landlocked crowns think winter ends at the shore; our keels decide who starves.',
    initialRelation: { trust: 48, standing: 52, deterrence: 68 }
  },
  {
    id: 'garran_veld',
    cardId: 27,
    portraitSvgId: 27,
    challengerOrder: 7,
    name: 'Garran Veld',
    title: 'The Thunder Stag · Champion of Thornwald',
    polityId: 'thornwald',
    locationId: 'thornhall',
    role: 'challenger',
    art: ART_ASSETS.characters.garranVeld,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 80, ambition: 46, cynicism: 52, paranoia: 48, mercy: 54, greed: 16, compactLoyalty: 74 },
    publicStance: 'Guards Thornhall\'s forest trenches and enforces Guest Right law.',
    hiddenThought: 'An oath broken beneath our oaks is repaid with cold iron.',
    initialRelation: { trust: 54, standing: 60, deterrence: 66 }
  },
  {
    id: 'othmar_veyrmark',
    cardId: 19,
    portraitSvgId: 19,
    name: 'Grand Duke Othmar',
    title: 'Ruler & Elector of Autonomous Veyrmark',
    polityId: 'veyrmark',
    locationId: 'silvercross',
    role: 'elector',
    art: EXTENDED_ART_ASSETS.othmar,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 72, ambition: 48, cynicism: 68, paranoia: 56, mercy: 58, greed: 46, compactLoyalty: 84 },
    publicStance: 'Upholds the Veyrmark Neutrality Statute and mediates trade tariffs.',
    hiddenThought: 'Eldar Garamov understands compact law better than any claimant in Valedorn.',
    initialRelation: { trust: 56, standing: 64, deterrence: 58 }
  },
  {
    id: 'aurelian_ix',
    cardId: 20,
    portraitSvgId: 20,
    name: 'Pontiff-King Aurelian IX',
    title: 'Elector of the Church of First Light · Ruler of Lumenhold',
    polityId: 'lumenhold',
    locationId: 'lumenhold',
    role: 'elector',
    art: EXTENDED_ART_ASSETS.aurelianIX,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 76, ambition: 66, cynicism: 54, paranoia: 58, mercy: 62, greed: 30, compactLoyalty: 72 },
    publicStance: 'Requires solemn Coronation Charter compliance before granting ecclesiastical Recognition.',
    hiddenThought: 'A sovereign who obeys written law without claiming divinity is rarer than gold.',
    initialRelation: { trust: 48, standing: 58, deterrence: 54 }
  },
  {
    id: 'evelia_rosethorne',
    cardId: 28,
    portraitSvgId: 28,
    name: 'Lady Evelia Rosethorne',
    age: 14,
    minorLocked: true,
    title: 'Noble Ward & Young Admirer of the Black Banner (Non-Romantic)',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'ward',
    art: EXTENDED_ART_ASSETS.eveliaRosethorne,
    personality: { honour: 80, ambition: 35, cynicism: 20, paranoia: 25, mercy: 78, greed: 8, compactLoyalty: 74 },
    publicStance: 'Studies heraldry and the chronicles of the Black Banner from the galleries of Valedorn.',
    hiddenThought: 'I want to learn how laws protect ordinary villages when great crowns quarrel.',
    initialRelation: { trust: 66, standing: 60, deterrence: 40 }
  },
  {
    id: 'vhalzareth',
    cardId: 21,
    portraitSvgId: 21,
    name: 'Vhalzareth (Unconfirmed)',
    title: 'Castellan of the Hollow Crown Citadel',
    polityId: 'hollow_crown',
    locationId: 'hollow_crown_citadel',
    role: 'ancient_threat',
    art: EXTENDED_ART_ASSETS.vhalzareth,
    bannerArt: ART_ASSETS.locations.hollowCrown,
    personality: { honour: 30, ambition: 86, cynicism: 94, paranoia: 88, mercy: 10, greed: 20, compactLoyalty: 12 },
    publicStance: 'Concealed behind fractured records, damaged watch signals, and remote eastern passes.',
    hiddenThought: 'Divided crowns spend their grain fighting each other while forgetting who mapped the old roads.',
    initialRelation: { trust: 10, standing: 20, deterrence: 65 }
  },
  {
    id: 'cedric_ashbourne',
    cardId: 22,
    portraitSvgId: 38,
    name: 'Lord Paramount Cedric Ashbourne',
    title: 'Elector · Master of the Western Houses',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'elector',
    art: EXTENDED_ART_ASSETS.cedricAshbourne,
    bannerArt: EXTENDED_ART_ASSETS.greatGathering,
    personality: { honour: 70, ambition: 64, cynicism: 68, paranoia: 54, mercy: 48, greed: 42, compactLoyalty: 72 },
    publicStance: 'Arbitrates western vassal obligations and holds one of the Seven Elector seats at Valedorn.',
    hiddenThought: 'If Lion Square splits between Isolde and Edric, western shields will back law backed by Black Banner discipline.',
    initialRelation: { trust: 48, standing: 58, deterrence: 62 }
  },
  {
    id: 'tomas_veyr',
    cardId: 23,
    portraitSvgId: 39,
    name: 'Prince Tomas Veyr',
    title: 'The People\'s Prince · Guild & Town Claimant',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'claimant',
    art: EXTENDED_ART_ASSETS.tomasVeyr,
    bannerArt: EXTENDED_ART_ASSETS.greatGathering,
    personality: { honour: 72, ambition: 74, cynicism: 52, paranoia: 44, mercy: 76, greed: 20, compactLoyalty: 66 },
    publicStance: 'Champions chartered townsfolk, war veterans, and municipal tax relief at Valedorn.',
    hiddenThought: 'Merchants fill coin chests faster than lords; yet without armies, charters burn cleanly.',
    initialRelation: { trust: 52, standing: 54, deterrence: 46 }
  },
  {
    id: 'elenora_valemont',
    cardId: 24,
    portraitSvgId: 40,
    name: 'Queen Dowager Elenora of Valedorn',
    title: 'Widow of King Aldric III · Mother of Prince Edric',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'royal_court',
    art: EXTENDED_ART_ASSETS.elenora,
    bannerArt: EXTENDED_ART_ASSETS.greatGathering,
    personality: { honour: 76, ambition: 70, cynicism: 64, paranoia: 62, mercy: 56, greed: 26, compactLoyalty: 74 },
    publicStance: 'Guards her son Prince Edric\'s hereditary birthright within Valedorn\'s inner galleries.',
    hiddenThought: 'Isolde wears the regency veil while plotting to cut Aldric\'s own son from the Lion Seat.',
    initialRelation: { trust: 50, standing: 60, deterrence: 52 }
  },
  {
    id: 'seraphine_varkhan',
    cardId: 25,
    portraitSvgId: 41,
    name: 'Empress Seraphine Varkhan',
    title: 'Empress Behind the Ashen Throne',
    polityId: 'ashen',
    locationId: 'aurevannis',
    role: 'royal_court',
    art: EXTENDED_ART_ASSETS.seraphineVarkhan,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 60, ambition: 80, cynicism: 76, paranoia: 66, mercy: 42, greed: 44, compactLoyalty: 62 },
    publicStance: 'Guides Aurevannis court patronage, appointments, and high imperial marriage diplomacy.',
    hiddenThought: 'Steel opens provinces, yet quiet appointments keep crowns loyal when winter freezes road wagons.',
    initialRelation: { trust: 42, standing: 54, deterrence: 64 }
  },
  {
    id: 'nadir_varkhan',
    cardId: 26,
    portraitSvgId: 42,
    name: 'Prince Nadir Varkhan',
    title: 'The Heir Who Counts the Cost · Ashen Treasury Heir',
    polityId: 'ashen',
    locationId: 'aurevannis',
    role: 'royal_heir',
    art: EXTENDED_ART_ASSETS.nadirVarkhan,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 78, ambition: 62, cynicism: 70, paranoia: 48, mercy: 60, greed: 18, compactLoyalty: 78 },
    publicStance: 'Audits Aurevannis provincial supply budgets, bridge tolls, and troop attrition costs.',
    hiddenThought: 'Father builds imperial roads faster than winter tax chests refill; Garamov shows how restraint wins survival.',
    initialRelation: { trust: 52, standing: 58, deterrence: 56 }
  },
  {
    id: 'severan_korr',
    cardId: 27,
    portraitSvgId: 43,
    name: 'Marshal Severan Korr',
    title: 'Imperial Marshal of the Ashen Legions',
    polityId: 'ashen',
    locationId: 'aurevannis',
    role: 'marshal',
    art: EXTENDED_ART_ASSETS.severanKorr,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 82, ambition: 48, cynicism: 68, paranoia: 52, mercy: 44, greed: 14, compactLoyalty: 76 },
    publicStance: 'Commands Ashen field discipline, siege trains, and methodical winter marches.',
    hiddenThought: 'A marshal who wins at Blackfen only to starve past Frostgate loses twice.',
    initialRelation: { trust: 46, standing: 60, deterrence: 76 }
  },
  {
    id: 'vaelora_varkhan',
    cardId: 29,
    portraitSvgId: 29,
    name: 'Vaelora Varkhan',
    title: 'The Empress Dowager · Aurevannis Matriarch',
    polityId: 'ashen',
    locationId: 'aurevannis',
    role: 'royal_court',
    art: EXTENDED_ART_ASSETS.vaeloraVarkhan,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 68, ambition: 72, cynicism: 82, paranoia: 70, mercy: 40, greed: 32, compactLoyalty: 66 },
    publicStance: 'Preserves old Ashen dynastic protocols and remembers the court before Darius\'s conquests.',
    hiddenThought: 'Every emperor believes his edicts are eternal until a frostbitten winter cuts the courier roads.',
    initialRelation: { trust: 44, standing: 54, deterrence: 62 }
  },
  {
    id: 'amara_garam',
    cardId: 30,
    portraitSvgId: 30,
    name: 'Princess Amara Garam',
    title: 'The Winter Reformer · Heir of Rimegard',
    polityId: 'garam',
    locationId: 'rimegard',
    role: 'royal_heir',
    art: EXTENDED_ART_ASSETS.amaraGaram,
    bannerArt: ART_ASSETS.locations.rimegard,
    personality: { honour: 84, ambition: 56, cynicism: 48, paranoia: 44, mercy: 78, greed: 10, compactLoyalty: 82 },
    publicStance: 'Audits northern winter grain stores, sledge roads, and remote mountain justice in Garam.',
    hiddenThought: 'Brother-kings argue over Valedorn\'s Lion Seat while Garam\'s alpine villages count sacks of barley.',
    initialRelation: { trust: 62, standing: 66, deterrence: 52 }
  },
  {
    id: 'orren_thornhart',
    cardId: 31,
    portraitSvgId: 31,
    name: 'Prince Orren Thornhart',
    title: 'The Funeral Singer · Heir of Thornwald',
    polityId: 'thornwald',
    locationId: 'thornhall',
    role: 'royal_heir',
    art: EXTENDED_ART_ASSETS.orrenThornhart,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 86, ambition: 50, cynicism: 54, paranoia: 46, mercy: 62, greed: 12, compactLoyalty: 76 },
    publicStance: 'Leads heavy Thornwald vanguard columns beneath deep oaks while remembering every fallen oath.',
    hiddenThought: 'No glory in song justifies breaking Guest Right or starving an allied garrison.',
    initialRelation: { trust: 54, standing: 60, deterrence: 64 }
  },
  {
    id: 'saran_temur',
    cardId: 32,
    portraitSvgId: 32,
    name: 'Saran Temur',
    title: 'The Keeper of the Clans · Ordu-Tengir Heir',
    polityId: 'steppe',
    locationId: 'ordu_tengir',
    role: 'royal_heir',
    art: EXTENDED_ART_ASSETS.saranTemur,
    bannerArt: ART_ASSETS.locations.sunDialCitadel,
    personality: { honour: 78, ambition: 60, cynicism: 58, paranoia: 52, mercy: 58, greed: 24, compactLoyalty: 74 },
    publicStance: 'Coordinates Steppe remounts, well-shares, and inter-clan obligations across Ordu-Tengir.',
    hiddenThought: 'Pasture water wins steppe confederations far more reliably than boastful banners.',
    initialRelation: { trust: 50, standing: 56, deterrence: 60 }
  },
  {
    id: 'eira_hald',
    cardId: 33,
    portraitSvgId: 33,
    name: 'Eira Hald',
    title: 'Navigator Beyond the Chart · Heir of Skeld',
    polityId: 'skeld',
    locationId: 'krakens_reach',
    role: 'royal_heir',
    art: EXTENDED_ART_ASSETS.eiraHald,
    bannerArt: ART_ASSETS.locations.seaWallKrakensReach,
    personality: { honour: 74, ambition: 58, cynicism: 50, paranoia: 48, mercy: 64, greed: 28, compactLoyalty: 70 },
    publicStance: 'Charts northern shoals, foreign languages, and winter sea-lanes beyond old admiralty maps.',
    hiddenThought: 'Sailors and port keepers know more of continental harvests than admirals locked inside forts.',
    initialRelation: { trust: 54, standing: 58, deterrence: 52 }
  },
  {
    id: 'veyra_sorn',
    cardId: 34,
    portraitSvgId: 34,
    name: 'Veyra Sorn',
    title: 'The Ashen Voice · Leader of the People\'s Rising',
    polityId: 'valedorn',
    locationId: 'blackfen',
    role: 'revolutionary',
    art: EXTENDED_ART_ASSETS.veyraSorn,
    bannerArt: ART_ASSETS.locations.blackfen,
    personality: { honour: 62, ambition: 80, cynicism: 74, paranoia: 72, mercy: 48, greed: 12, compactLoyalty: 34 },
    publicStance: 'Rallies displaced villagers and desperate debtors against grain speculation and noble levies.',
    hiddenThought: 'Whether a claimant wears iron or velvet, empty bowls make our ranks grow every watch.',
    initialRelation: { trust: 34, standing: 42, deterrence: 62 }
  },
  {
    id: 'pale_marshal',
    cardId: 35,
    portraitSvgId: 35,
    name: 'The Pale Marshal',
    title: 'Commander of the Severed Legions',
    polityId: 'hollow_crown',
    locationId: 'hollow_crown_citadel',
    role: 'ancient_threat',
    art: EXTENDED_ART_ASSETS.paleMarshal,
    bannerArt: ART_ASSETS.locations.hollowCrown,
    personality: { honour: 40, ambition: 76, cynicism: 92, paranoia: 84, mercy: 8, greed: 10, compactLoyalty: 14 },
    publicStance: 'Disciplined field strategist tied by scattered reports to Vhalzareth\'s remote eastern passes.',
    hiddenThought: 'Let southern crowns bleed on Blackfen mud before testing the mountain passes.',
    initialRelation: { trust: 14, standing: 24, deterrence: 78 }
  },
  {
    id: 'aldric_iii',
    cardId: 36,
    portraitSvgId: 36,
    name: 'King Aldric III (Deceased)',
    title: 'The King Whose Death Broke the Crown',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'historical_monarch',
    historical: true,
    deceased: true,
    art: EXTENDED_ART_ASSETS.aldricIII,
    bannerArt: ART_ASSETS.factions.oathOfCrowns,
    personality: { honour: 72, ambition: 66, cynicism: 62, paranoia: 58, mercy: 54, greed: 30, compactLoyalty: 74 },
    publicStance: 'Balanced rivals for decades; his death triggered the disputed Lion Crown succession.',
    hiddenThought: 'Written seals outlive mortal kings—unless the realm tears its own compacts to pieces.',
    initialRelation: { trust: 58, standing: 68, deterrence: 64 }
  },
  {
    id: 'marielle_valemont',
    cardId: 37,
    portraitSvgId: 37,
    name: 'Queen Marielle Valemont (Deceased)',
    title: 'The First Queen · Mother of Queen Isolde',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'historical_monarch',
    historical: true,
    deceased: true,
    art: EXTENDED_ART_ASSETS.marielle,
    bannerArt: ART_ASSETS.locations.valedorn,
    personality: { honour: 80, ambition: 60, cynicism: 54, paranoia: 50, mercy: 66, greed: 22, compactLoyalty: 78 },
    publicStance: 'Remembered across Valedorn for court dignity and the high Valemont tradition inherited by Queen Isolde.',
    hiddenThought: 'True statecraft endures through institutions long after the crown leaves one brow.',
    initialRelation: { trust: 60, standing: 66, deterrence: 50 }
  },
  {
    id: 'valric_thornwall',
    portraitSvgId: 44,
    name: 'Marquess Valric Thornwall',
    title: 'Warden of the North · Elector of the Northern Marches',
    polityId: 'garam',
    locationId: 'the_monolith',
    role: 'elector',
    art: EXTENDED_ART_ASSETS.valricThornwall,
    bannerArt: ART_ASSETS.locations.theMonolith,
    personality: { honour: 82, ambition: 46, cynicism: 58, paranoia: 54, mercy: 56, greed: 14, compactLoyalty: 84 },
    publicStance: 'Controls northern patrol roads and refugee corridors from Thornwall Keep; co-founder of the Marcher League.',
    hiddenThought: 'The North remembers who guards the frostpasses when southern crowns trade empty parchment.',
    initialRelation: { trust: 62, standing: 68, deterrence: 64 }
  },
  {
    id: 'lysa_quill',
    portraitSvgId: 45,
    name: 'Magister Lysa Quill',
    title: 'Voice of the Chartered Cities · Elector of Valedorn',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'elector',
    art: EXTENDED_ART_ASSETS.lysaQuill,
    bannerArt: ART_ASSETS.locations.valedorn,
    personality: { honour: 74, ambition: 54, cynicism: 66, paranoia: 50, mercy: 60, greed: 28, compactLoyalty: 80 },
    publicStance: 'Wields the Chartered Cities Elector vote on negotiated municipal mandates, guild tolls, and safe caravan roads.',
    hiddenThought: 'Cities pay the crown\'s bills; whichever claimant keeps Redmill loaves cheap and roads unburned earns our seal.',
    initialRelation: { trust: 50, standing: 62, deterrence: 52 }
  },
  {
    id: 'edwyn_marr',
    portraitSvgId: 46,
    name: 'High Justiciar Edwyn Marr',
    title: 'High Justiciar of Valedorn · Senior Jurist of the High Throne',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'jurist',
    art: EXTENDED_ART_ASSETS.edwynMarr,
    bannerArt: ART_ASSETS.factions.oathOfCrowns,
    personality: { honour: 88, ambition: 28, cynicism: 62, paranoia: 48, mercy: 54, greed: 8, compactLoyalty: 94 },
    publicStance: 'Examines royal testaments, treason indictments, and succession claims strictly by written seal and statute.',
    hiddenThought: 'Every claimant begs for a ruling without evidence; only corroborated parchment binds the Seven Crowns.',
    initialRelation: { trust: 54, standing: 72, deterrence: 60 }
  },
  {
    id: 'corvin_hale',
    portraitSvgId: 47,
    name: 'Master Corvin Hale',
    title: 'The King\'s Last Physician · Senior Scholar-Practitioner',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'physician',
    art: EXTENDED_ART_ASSETS.corvinHale,
    bannerArt: ART_ASSETS.locations.valedorn,
    personality: { honour: 84, ambition: 22, cynicism: 58, paranoia: 64, mercy: 74, greed: 10, compactLoyalty: 78 },
    publicStance: 'Attended King Aldric III\'s final watch; records fever symptoms, visitor logs, and apothecary limits faithfully.',
    hiddenThought: 'I cannot swear poison killed the King without an assay—yet those who rushed the funeral watch lied about the hour.',
    initialRelation: { trust: 56, standing: 60, deterrence: 42 }
  },
  {
    id: 'mirena_vaust',
    portraitSvgId: 48,
    name: 'Lady Mirena Vaust',
    title: 'The Queen\'s Master of Whispers · Royal Intelligence Chief',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'intelligence',
    art: EXTENDED_ART_ASSETS.mirenaVaust,
    bannerArt: ART_ASSETS.locations.valedorn,
    personality: { honour: 56, ambition: 64, cynicism: 86, paranoia: 78, mercy: 42, greed: 24, compactLoyalty: 70 },
    publicStance: 'Directs Queen Isolde\'s palace informants, cipher couriers, and counter-espionage networks independently.',
    hiddenThought: 'Lucien Veyne and Odran Voss run cleaner northern lines than my own clerks admit; trade truths only drop by drop.',
    initialRelation: { trust: 42, standing: 54, deterrence: 68 }
  },
  {
    id: 'maeron_dusk',
    portraitSvgId: 49,
    name: 'Captain Maeron Dusk',
    title: 'Commander of the Crown Guard · Royal Palace Defence',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'officer',
    art: EXTENDED_ART_ASSETS.maeronDusk,
    bannerArt: ART_ASSETS.locations.valedorn,
    personality: { honour: 82, ambition: 34, cynicism: 54, paranoia: 62, mercy: 50, greed: 12, compactLoyalty: 84 },
    publicStance: 'Commands Valedorn\'s palace gate rotations, royal escorts, and immediate ward security.',
    hiddenThought: 'My oath shields the Lion Palace stone and living household—not street mobs or claimants buying captains at midnight.',
    initialRelation: { trust: 50, standing: 60, deterrence: 70 }
  },
  {
    id: 'othric_pell',
    portraitSvgId: 50,
    name: 'Lord Chamberlain Othric Pell',
    title: 'Lord Chamberlain · Master of the Valedorn Household',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'official',
    art: EXTENDED_ART_ASSETS.othricPell,
    bannerArt: ART_ASSETS.factions.greatGathering,
    personality: { honour: 68, ambition: 46, cynicism: 72, paranoia: 56, mercy: 48, greed: 30, compactLoyalty: 76 },
    publicStance: 'Controls palace precedence, audience schedules, sealing wax inventories, and diplomatic housing at Valedorn.',
    hiddenThought: 'An empty seat at Lion Square shouts louder than ten spears if protocol omits the right duke\'s title.',
    initialRelation: { trust: 48, standing: 60, deterrence: 48 }
  },
  {
    id: 'edrin_vale',
    portraitSvgId: 51,
    name: 'Edrin Vale',
    title: 'Master of Heralds · Keeper of Noble Charters',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'official',
    art: EXTENDED_ART_ASSETS.edrinVale,
    bannerArt: ART_ASSETS.factions.oathOfCrowns,
    personality: { honour: 84, ambition: 30, cynicism: 50, paranoia: 44, mercy: 56, greed: 12, compactLoyalty: 88 },
    publicStance: 'Maintains official lineage rolls, coats of arms, dynastic marriage instruments, and precedence tables.',
    hiddenThought: 'Three pages of Aldric\'s earlier marriage roll went missing ten years ago—and someone forged fresh vellum to hide it.',
    initialRelation: { trust: 54, standing: 66, deterrence: 46 }
  },
  {
    id: 'severic_nhal',
    portraitSvgId: 52,
    name: 'Master Severic Nhal',
    title: 'The Veiled Court\'s Hand · Discreet Intermediary',
    polityId: 'valedorn',
    locationId: 'valedorn_city',
    role: 'operative',
    art: EXTENDED_ART_ASSETS.severicNhal,
    bannerArt: ART_ASSETS.locations.hollowCrown,
    personality: { honour: 28, ambition: 72, cynicism: 92, paranoia: 86, mercy: 22, greed: 38, compactLoyalty: 24 },
    publicStance: 'Moves unseen between commercial syndics, desperate debtors, and compartmentalized whisper cells.',
    hiddenThought: 'A proud cousin\'s debt is sharper than poison—let Cassian think he holds the reins while our ledgers tighten.',
    initialRelation: { trust: 22, standing: 36, deterrence: 64 }
  },
  {
    id: 'dragomir_vukovic',
    portraitSvgId: 53,
    name: 'Voivode Dragomir Vuković',
    title: 'Voivode of the River Marches · League Co-Founder',
    polityId: 'marcher',
    locationId: 'vukovic_watch',
    role: 'regional_leader',
    art: EXTENDED_ART_ASSETS.dragomirVukovic,
    bannerArt: ART_ASSETS.factions.otherClaimants,
    personality: { honour: 78, ambition: 48, cynicism: 64, paranoia: 58, mercy: 60, greed: 20, compactLoyalty: 82 },
    publicStance: 'Guards contested river crossings and Marcher League frontier towns after leading the 18-day flood rescue.',
    hiddenThought: 'Every emperor demands river taxes in good years and vanishes behind stone walls when autumn floods break the dikes.',
    initialRelation: { trust: 58, standing: 62, deterrence: 66 }
  },
  {
    id: 'tumar_bek',
    portraitSvgId: 54,
    name: 'Tumar Bek',
    title: 'The Unbowed Clan Lord · Eastern Steppe Grazing League',
    polityId: 'steppe',
    locationId: 'ordu_tengir',
    role: 'clan_lord',
    art: EXTENDED_ART_ASSETS.tumarBek,
    bannerArt: ART_ASSETS.locations.sunDialCitadel,
    personality: { honour: 80, ambition: 56, cynicism: 60, paranoia: 62, mercy: 52, greed: 18, compactLoyalty: 66 },
    publicStance: 'Defends smaller Steppe clans\' winter cisterns and grazing rights against settled border encroachment.',
    hiddenThought: 'Arslan\'s court treaties never feed my herds when southern wells turn bitter—show me grass and safe conduct, not silk.',
    initialRelation: { trust: 44, standing: 50, deterrence: 70 }
  },
  {
    id: 'renna_vale',
    portraitSvgId: 55,
    name: 'Renna Vale',
    title: 'The Engineer Who Opened the Pass · Imperial Roadwright',
    polityId: 'avarran',
    locationId: 'falcrest',
    role: 'engineer',
    art: EXTENDED_ART_ASSETS.rennaVale,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 82, ambition: 52, cynicism: 48, paranoia: 40, mercy: 68, greed: 14, compactLoyalty: 76 },
    publicStance: 'Designs avalanche galleries, retaining arches, and safer switchbacks across the Avarran high passes.',
    hiddenThought: 'Pass lords cling to narrow chokepoint tolls while winter snow buries honest caravans; strong stonework saves lives.',
    initialRelation: { trust: 56, standing: 60, deterrence: 50 }
  },
  {
    id: 'jorin_vass',
    portraitSvgId: 56,
    name: 'Jorin Vass',
    title: 'The River Marshal · Commander of Ordel Flotillas',
    polityId: 'ordel',
    locationId: 'tiravel',
    role: 'marshal',
    art: EXTENDED_ART_ASSETS.jorinVass,
    bannerArt: ART_ASSETS.locations.brokenArchTiravel,
    personality: { honour: 80, ambition: 42, cynicism: 58, paranoia: 48, mercy: 60, greed: 14, compactLoyalty: 82 },
    publicStance: 'Calculates Ordel river currents, barge drafts, pontoon bridge loads, and flood-gate timings for Talia Ordel.',
    hiddenThought: 'Dry-land kings stare at maps of roads while forgetting three hundred tonnes of grain ride deeper on one river keel.',
    initialRelation: { trust: 54, standing: 62, deterrence: 64 }
  },
  {
    id: 'mina_pell',
    portraitSvgId: 57,
    name: 'Mina Pell',
    title: 'The Merchant\'s Ledger · Heir of Ordel Transport Guilds',
    polityId: 'ordel',
    locationId: 'tiravel',
    role: 'merchant',
    art: EXTENDED_ART_ASSETS.minaPell,
    bannerArt: ART_ASSETS.locations.brokenArchTiravel,
    personality: { honour: 68, ambition: 62, cynicism: 68, paranoia: 50, mercy: 62, greed: 54, compactLoyalty: 72 },
    publicStance: 'Manages Ordel barge charters, river toll insurance, grain freight rates, and winter harbour credit.',
    hiddenThought: 'Charity feeds twenty orphans today; keeping barge insurers solvent feeds twenty thousand next frost.',
    initialRelation: { trust: 50, standing: 58, deterrence: 46 }
  },
  {
    id: 'sela_fen',
    portraitSvgId: 58,
    name: 'Sela Fen',
    title: 'The Field Surgeon\'s Oath · Thornwald Triage Surgeon',
    polityId: 'thornwald',
    locationId: 'thornhall',
    role: 'physician',
    art: EXTENDED_ART_ASSETS.selaFen,
    bannerArt: ART_ASSETS.factions.sevenChallengers,
    personality: { honour: 90, ambition: 24, cynicism: 44, paranoia: 40, mercy: 94, greed: 6, compactLoyalty: 76 },
    publicStance: 'Treats wounded soldiers regardless of crown banner under sacred field triage and clean-linen discipline.',
    hiddenThought: 'Marshals talk of crimson glory; I spend my nights counting boiling water, bone saws, and boys who never asked for crowns.',
    initialRelation: { trust: 64, standing: 62, deterrence: 42 }
  }
];

/**
 * 15 Consequential Institutional & Regional Figures balancing underrepresented realms
 * (Avarra, Ordel, Skeld, Veyrmark, Lumenhold, Thornwald, Marcher League, Garam, Ashen).
 * Wired directly to dedicated portrait artwork in CHARACTER_28_ART_ASSETS.
 */
export const EXPANDED_POLITICAL_CAST_15 = [
  {
    id: 'corin_avarenne',
    name: 'Prince Corin Avarenne',
    title: 'Highland Heir of Falcrest · Warden of the Pass-Guard',
    polityId: 'avarran',
    locationId: 'falcrest',
    role: 'royal_heir',
    art: CHARACTER_28_ART_ASSETS.corin_avarenne,
    personality: { honour: 78, ambition: 66, cynicism: 52, paranoia: 48, mercy: 56, greed: 20, compactLoyalty: 76 },
    publicStance: 'Inspects Falcrest\'s high switchbacks and presses the Pass Council to fund stone avalanche galleries.',
    hiddenThought: 'If Avarra clings to medieval mule-tolls while Ashen paves highways, Falcrest will wake up isolated.',
    initialRelation: { trust: 52, standing: 58, deterrence: 62 }
  },
  {
    id: 'mira_solen',
    name: 'Chancellor Lady Mira Solen',
    title: 'Imperial Chancellor of Avarra · Chair of the Pass Council',
    polityId: 'avarran',
    locationId: 'falcrest',
    role: 'chancellor',
    art: CHARACTER_28_ART_ASSETS.mira_solen,
    personality: { honour: 74, ambition: 64, cynicism: 66, paranoia: 54, mercy: 58, greed: 26, compactLoyalty: 82 },
    publicStance: 'Mediates between Empress Yseld, Roadwright Renna Vale, and conservative Pass-Lords over customs revenue.',
    hiddenThought: 'House Garamov\'s mountain discipline mirrors our own—an alpine pact would make Darius Varkhan think twice.',
    initialRelation: { trust: 56, standing: 62, deterrence: 58 }
  },
  {
    id: 'cassander_ordel',
    name: 'High Steward Cassander Ordel',
    title: 'Imperial High Steward · Brother to Empress Talia Ordel',
    polityId: 'ordel',
    locationId: 'tiravel',
    role: 'steward',
    art: CHARACTER_28_ART_ASSETS.cassander_ordel,
    personality: { honour: 68, ambition: 62, cynicism: 70, paranoia: 56, mercy: 50, greed: 42, compactLoyalty: 72 },
    publicStance: 'Administers Tiravel\'s water-toll chancery and balances imperial barge requisitions.',
    hiddenThought: 'Talia trusts the sluice-gates too much; if the Five-Mouths guild pulls its hulls, our treasury dries up in a fortnight.',
    initialRelation: { trust: 48, standing: 56, deterrence: 54 }
  },
  {
    id: 'verena_bargewell',
    name: 'Guildmistress Verena Bargewell',
    title: 'Chair of the Five-Mouths Delta Syndicate',
    polityId: 'ordel',
    locationId: 'five_mouths',
    role: 'guildmaster',
    art: CHARACTER_28_ART_ASSETS.verena_bargewell,
    personality: { honour: 66, ambition: 72, cynicism: 74, paranoia: 54, mercy: 52, greed: 62, compactLoyalty: 70 },
    publicStance: 'Sets grain-barge freight rates and river convoy insurance across the five Ordel estuary channels.',
    hiddenThought: 'Crowns argue over heraldry while my ledgers decide whether Valedorn eats bread or sawdust.',
    initialRelation: { trust: 50, standing: 58, deterrence: 56 }
  },
  {
    id: 'hakon_strom',
    name: 'High Admiral Hakon Strom',
    title: 'Commander of the Iron-Boom Fleet · Skeld Admiralty',
    polityId: 'skeld',
    locationId: 'krakens_reach',
    role: 'admiral',
    art: CHARACTER_28_ART_ASSETS.hakon_strom,
    personality: { honour: 70, ambition: 76, cynicism: 68, paranoia: 60, mercy: 36, greed: 46, compactLoyalty: 62 },
    publicStance: 'Enforces Skeld maritime tariffs across the Grey Sea and argues for aggressive coastal reprisals.',
    hiddenThought: 'Sea-Empress Ysra hesitates while mainland empires grow fat; one winter blockade would remind them who owns the salt lanes.',
    initialRelation: { trust: 40, standing: 48, deterrence: 74 }
  },
  {
    id: 'freya_skarsdottir',
    name: 'Shipwright-Matron Freya Skarsdottir',
    title: 'Master of the Saltspire Slipways · Skeld Hull Guild',
    polityId: 'skeld',
    locationId: 'saltspire',
    role: 'guildmaster',
    art: CHARACTER_28_ART_ASSETS.freya_skarsdottir,
    personality: { honour: 80, ambition: 52, cynicism: 58, paranoia: 46, mercy: 60, greed: 34, compactLoyalty: 76 },
    publicStance: 'Oversees Saltspire drydocks and protects timber supply contracts with Thornwald and northern ports.',
    hiddenThought: 'Hakon Strom wants to burn mainland piers with hulls built from mainland oak—someone has to keep the keelwrights sane.',
    initialRelation: { trust: 54, standing: 58, deterrence: 54 }
  },
  {
    id: 'helena_veyrmark',
    name: 'Duchess-Consort Helena of Veyrmark',
    title: 'Mistress of the Neutrality Chancery · Silvercross',
    polityId: 'veyrmark',
    locationId: 'silvercross',
    role: 'diplomat',
    art: CHARACTER_28_ART_ASSETS.helena_veyrmark,
    personality: { honour: 78, ambition: 58, cynicism: 64, paranoia: 52, mercy: 64, greed: 32, compactLoyalty: 86 },
    publicStance: 'Hosts envoys of all seven empires under Silvercross safe-conduct and drafts neutrality protocols alongside Othmar.',
    hiddenThought: 'Neutrality is not timidity—it is knowing every crown\'s secrets before their couriers reach the bridge.',
    initialRelation: { trust: 60, standing: 64, deterrence: 54 }
  },
  {
    id: 'albrecht_silvermint',
    name: 'Master Banker Albrecht Silvermint',
    title: 'Senior Assayist of the Silvercross Banking Guild',
    polityId: 'veyrmark',
    locationId: 'silvercross',
    role: 'banker',
    art: CHARACTER_28_ART_ASSETS.albrecht_silvermint,
    personality: { honour: 72, ambition: 60, cynicism: 80, paranoia: 62, mercy: 44, greed: 64, compactLoyalty: 80 },
    publicStance: 'Assays sovereign coinage, underwrites continental bills of exchange, and monitors claimant war-debt defaults.',
    hiddenThought: 'House Garamov\'s 38,500 Silver Mark reserve is the cleanest balance sheet north of Tiravel; Isolde\'s notes trade at a discount.',
    initialRelation: { trust: 56, standing: 64, deterrence: 52 }
  },
  {
    id: 'arch_prelate_solon',
    name: 'Arch-Prelate Solon Vane',
    title: 'Senior Canonist of the Orthodox Lantern Wing · Lumenhold',
    polityId: 'lumenhold',
    locationId: 'lumenhold',
    role: 'cleric',
    art: CHARACTER_28_ART_ASSETS.arch_prelate_solon,
    personality: { honour: 76, ambition: 74, cynicism: 68, paranoia: 66, mercy: 38, greed: 24, compactLoyalty: 78 },
    publicStance: 'Insists the Coronation Oil may anoint only an authenticated bloodline heir sworn to Church jurisdiction.',
    hiddenThought: 'Pontiff-King Aurelian temporizes too softly; without rigid canon law, secular dukes will treat Lumenhold as a mere chapel.',
    initialRelation: { trust: 38, standing: 48, deterrence: 58 }
  },
  {
    id: 'sister_celeste_morn',
    name: 'Abbess Celeste Morn',
    title: 'Head of the Merciful Lantern Almoners · Saint\'s Rest Abbey',
    polityId: 'lumenhold',
    locationId: 'saints_rest',
    role: 'cleric',
    art: CHARACTER_28_ART_ASSETS.sister_celeste_morn,
    personality: { honour: 92, ambition: 34, cynicism: 38, paranoia: 36, mercy: 94, greed: 6, compactLoyalty: 84 },
    publicStance: 'Directs abbey infirmaries, winter grain almonries, and sanctuary shelters for displaced war refugees.',
    hiddenThought: 'Arch-Prelate Solon debates seals while mothers freeze at Pilgrim\'s Crossing; conscience belongs to the hungry first.',
    initialRelation: { trust: 64, standing: 66, deterrence: 46 }
  },
  {
    id: 'brennan_oakhart',
    name: 'Lord Brennan Oakhart',
    title: 'Senior Forest Vassal of Stag\'s Leap · Thornwald Moot',
    polityId: 'thornwald',
    locationId: 'stags_leap',
    role: 'regional_lord',
    art: CHARACTER_28_ART_ASSETS.brennan_oakhart,
    personality: { honour: 78, ambition: 58, cynicism: 62, paranoia: 60, mercy: 46, greed: 30, compactLoyalty: 74 },
    publicStance: 'Guards Thornwald\'s western woodland approaches and challenges any foreign timber concession.',
    hiddenThought: 'Empress Maelin listens too closely to guild brokers; every felled oak opens a road for Ashen siege carts.',
    initialRelation: { trust: 48, standing: 54, deterrence: 64 }
  },
  {
    id: 'rowena_briar',
    name: 'Mistress Rowena Briar',
    title: 'Factor-General of the Thornwald Timber & Charcoal Guild',
    polityId: 'thornwald',
    locationId: 'thornhall',
    role: 'guildmaster',
    art: CHARACTER_28_ART_ASSETS.rowena_briar,
    personality: { honour: 72, ambition: 62, cynicism: 66, paranoia: 48, mercy: 56, greed: 52, compactLoyalty: 76 },
    publicStance: 'Brokers seasoned hull-oak to Skeld shipwrights and smelting charcoal to Ironvale under Thornhall charters.',
    hiddenThought: 'A quiet winter embargo on Cinderforge charcoal hurts Darius Varkhan faster than ten thousand arrows.',
    initialRelation: { trust: 56, standing: 60, deterrence: 52 }
  },
  {
    id: 'gideon_marches',
    name: 'Provost Gideon of the River Ford',
    title: 'Speaker of the Marcher Free Towns · League Assembly',
    polityId: 'marcher',
    locationId: 'thornwall_keep',
    role: 'official',
    art: CHARACTER_28_ART_ASSETS.gideon_marches,
    personality: { honour: 80, ambition: 46, cynicism: 64, paranoia: 54, mercy: 64, greed: 22, compactLoyalty: 82 },
    publicStance: 'Represents frontier town charters within the Marcher League alongside Valric Thornwall and Dragomir Vuković.',
    hiddenThought: 'Lord Ashbourne leans too warmly toward Valedorn\'s palace; our free towns refuse to pay Isolde\'s war taxes.',
    initialRelation: { trust: 58, standing: 62, deterrence: 54 }
  },
  {
    id: 'torsten_frostmane',
    name: 'Jarl Torsten Frostmane',
    title: 'Jarl of Frostspire Bastion · Northern Assembly Spokesman',
    polityId: 'garam',
    locationId: 'frostspire_bastion',
    role: 'regional_lord',
    art: CHARACTER_28_ART_ASSETS.torsten_frostmane,
    personality: { honour: 80, ambition: 60, cynicism: 66, paranoia: 58, mercy: 48, greed: 26, compactLoyalty: 70 },
    publicStance: 'Leads northern fjord jarls questioning Rimegard\'s costly military posture along the southern marches.',
    hiddenThought: 'King Rovan forgets who hauled iron through the Wolfhaven drifts; Eldar Garamov keeps cleaner ledgers than Rimegard.',
    initialRelation: { trust: 58, standing: 60, deterrence: 68 }
  },
  {
    id: 'zahra_khalid',
    name: 'Vizier Zahra al-Khalid',
    title: 'Grand Vizier of the Aurevannis Chancery · Ashen Treasury',
    polityId: 'ashen',
    locationId: 'aurevannis',
    role: 'chancellor',
    art: CHARACTER_28_ART_ASSETS.zahra_khalid,
    personality: { honour: 72, ambition: 74, cynicism: 78, paranoia: 62, mercy: 52, greed: 38, compactLoyalty: 76 },
    publicStance: 'Directs Aurevannis\'s imperial tax rolls, Quillspire archives, and diplomatic chancery beneath Emperor Darius.',
    hiddenThought: 'Marshal Severan Korr dreams of marching north through mud; my nine ledgers say trade leverage buys Valedorn cheaper.',
    initialRelation: { trust: 46, standing: 58, deterrence: 64 }
  }
];

export const BLACKTHORNE_ACADEMY_HEADMASTER = {
  id: 'edran_thalen',
  name: 'Master Edran Thalen',
  title: 'The Last Measure · First Preceptor · Keeper of the Seven Courts',
  polityId: 'garamov_domain',
  locationId: 'blackthorne_ward',
  role: 'academy_headmaster',
  personality: { honour: 94, ambition: 12, cynicism: 18, paranoia: 12, mercy: 82, greed: 0, compactLoyalty: 88 },
  publicStance: 'Heads the Blackthorne Academy of Arms and Service. He assesses every candidate individually, teaches the Seven Measures and certifies combat mastery without holding field command.',
  biography: {
    ageAtCampaignStart: 56,
    professionalHistory: 'Born in Blackthorne Ward without noble rank or a celebrated martial tradition, Edran began as a weak student with poor coordination, modest endurance and awkward weapon handling. He rebuilt his own technique through observation, recorded practice and deliberate correction. His defining gift became a precise ability to diagnose why a particular learner fails and adapt instruction to that person. He became First Preceptor of the Blackthorne Academy as the institution developed alongside the Black Banner.',
    personalHistory: 'Patient, composed and exacting. He refuses to humiliate students for honest failure, but is uncompromising about falsified examinations, concealed mistakes and reckless endangerment. His legacy is measured by the people he teaches to exceed their starting ability.',
    authorityBoundary: 'Academic instruction, assessment, examination and certification only. No field command, sovereign authority or independent command over sworn Bannermen.'
  },
  hiddenThought: 'A student’s first score is evidence of where to begin, never a verdict on what they can become.',
  initialRelation: { trust: 78, standing: 86, deterrence: 28 }
};
export const TOGRUL_GARAMOV_CHARACTER = { ...TOGRUL_GARAMOV_CANON };
export const CANON_SOCIAL_GROUPS = [...BLACKTHORNE_KEEP_SOCIAL_GROUPS_DATA];

export const CANON_CHARACTERS = [...CORE_CHARACTERS_72, TOGRUL_GARAMOV_CHARACTER, ...EXPANDED_POLITICAL_CAST_15, ...PEAK_SIX_CHARACTERS, ...INDEPENDENT_CAST_4, ...GARAMOV_FOUR_CHARACTERS, ...BLACKTHORNE_HOUSEHOLD_CHARACTERS, ...BLACKTHORNE_COURT_CHARACTERS, ...GARAMOV_FAMILY_CHARACTERS, BLACKTHORNE_ACADEMY_HEADMASTER];

// Attach the immutable historical Aldric III record to the existing deceased character.
// This creates no living agent and preserves the sealed-letter boundary.
const aldricHistoricalRecord = CANON_CHARACTERS.find(character => character.id === 'aldric_iii');
if (aldricHistoricalRecord) {
  aldricHistoricalRecord.biography = ALDRIC_III_CANON.biography;
  aldricHistoricalRecord.reignRecord = ALDRIC_III_CANON.reign;
  aldricHistoricalRecord.historicalRelationships = ALDRIC_III_CANON.relationships;
  aldricHistoricalRecord.legacyThreads = ALDRIC_III_CANON.documentaryMysteries;
}

// Attach canonical house/family/institution metadata onto every character record
for (const c of CANON_CHARACTERS) {
  const lin = CHARACTER_LINEAGE_MAP[c.id];
  if (lin) {
    c.houseId = lin.houseId;
    c.familyId = lin.familyId;
    c.institutionId = lin.institutionId;
    c.lineageStatus = lin.lineageStatus;
  }
}

// Sync expanded cast presence onto their canonical seat settlements in CANON_SETTLEMENTS
for (const c of EXPANDED_POLITICAL_CAST_15) {
  const seat = CANON_SETTLEMENTS.find(s => s.id === c.locationId);
  if (seat && Array.isArray(seat.presentCharacters) && !seat.presentCharacters.includes(c.id)) {
    seat.presentCharacters.push(c.id);
  }
}

for (const c of PEAK_SIX_CHARACTERS) {
  const seat = CANON_SETTLEMENTS.find(s => s.id === c.locationId);
  if (seat && Array.isArray(seat.presentCharacters) && !seat.presentCharacters.includes(c.id)) {
    seat.presentCharacters.push(c.id);
  }
}

for (const c of INDEPENDENT_CAST_4) {
  const seat = CANON_SETTLEMENTS.find(s => s.id === c.locationId);
  if (seat && Array.isArray(seat.presentCharacters) && !seat.presentCharacters.includes(c.id)) {
    seat.presentCharacters.push(c.id);
  }
}

for (const c of GARAMOV_FOUR_CHARACTERS) {
  const seat = CANON_SETTLEMENTS.find(s => s.id === c.locationId);
  if (seat && Array.isArray(seat.presentCharacters) && !seat.presentCharacters.includes(c.id)) {
    seat.presentCharacters.push(c.id);
  }
}

for (const c of BLACKTHORNE_HOUSEHOLD_CHARACTERS) {
  const seat = CANON_SETTLEMENTS.find(s => s.id === c.locationId);
  if (seat && Array.isArray(seat.presentCharacters) && !seat.presentCharacters.includes(c.id)) {
    seat.presentCharacters.push(c.id);
  }
}

export const SEVEN_ELECTORS = [
  { id: 'church_first_light', name: 'Church of First Light', holder: 'Pontiff-King Aurelian IX', characterId: 'aurelian_ix', seatId: 'lumenhold', leaning: 'edric_aldricson', eldarSupport: 42 },
  { id: 'western_houses', name: 'Lord Paramount of Western Houses', holder: 'Lord Cedric Ashbourne', characterId: 'cedric_ashbourne', seatId: 'valedorn_city', leaning: 'isolde_valemont', eldarSupport: 36 },
  { id: 'northern_marches', name: 'Marquess of Northern Marches', holder: 'Marquess Valric Thornwall', characterId: 'valric_thornwall', seatId: 'the_monolith', leaning: 'eldar_garamov', eldarSupport: 64 },
  { id: 'goldmere_elector', name: 'Countess of Goldmere', holder: 'Countess Elsbeth', characterId: 'elsbeth_goldmere', seatId: 'goldmere', leaning: 'undecided', eldarSupport: 52 },
  { id: 'veyrmark_elector', name: 'Grand Duke of Veyrmark', holder: 'Grand Duke Othmar', characterId: 'othmar_veyrmark', seatId: 'silvercross', leaning: 'undecided', eldarSupport: 56 },
  { id: 'ironvale_elector', name: 'Lord of Ironvale', holder: 'Lord Oswin Ironholt', characterId: 'oswin_ironholt', seatId: 'ironvale', leaning: 'undecided', eldarSupport: 54 },
  { id: 'chartered_cities', name: "Valedorn's Chartered Cities", holder: 'Magister Lysa Quill (Chartered Cities)', characterId: 'lysa_quill', seatId: 'valedorn_city', leaning: 'isolde_valemont', eldarSupport: 38 }
];

export const COMMODITIES = {
  raw: [
    { id: 'grain', name: 'Grain', basePrice: 18, unit: 't' },
    { id: 'fodder', name: 'Fodder & Hay', basePrice: 9, unit: 't' },
    { id: 'iron_ore', name: 'Iron Ore', basePrice: 24, unit: 't' },
    { id: 'coal', name: 'Anthracite Coal', basePrice: 16, unit: 't' },
    { id: 'timber', name: 'Timber', basePrice: 12, unit: 't' },
    { id: 'stone', name: 'Graveglass Stone', basePrice: 10, unit: 't' },
    { id: 'salt', name: 'Rock Salt', basePrice: 28, unit: 't' },
    { id: 'wool', name: 'Highland Wool', basePrice: 20, unit: 't' },
    { id: 'hides', name: 'Hides & Leather', basePrice: 22, unit: 't' },
    { id: 'hemp', name: 'Hemp & Cordage', basePrice: 15, unit: 't' },
    { id: 'copper', name: 'Refined Copper', basePrice: 36, unit: 't' },
    { id: 'silver', name: 'Silver Bullion', basePrice: 140, unit: 'kg' },
    { id: 'herbs', name: 'Medicinal Herbs', basePrice: 34, unit: 'crates' },
    { id: 'fish', name: 'Salted Fish', basePrice: 14, unit: 't' },
    { id: 'warhorses', name: 'Campaign Horses', basePrice: 95, unit: 'head' },
    { id: 'draft_oxen', name: 'Draft Oxen', basePrice: 48, unit: 'head' },
    { id: 'fur', name: 'Winter Furs', basePrice: 32, unit: 'bales' },
    { id: 'clay', name: 'Kiln Clay & Slate', basePrice: 11, unit: 't' }
  ],
  crafted: [
    { id: 'smelted_steel', name: 'Smelted Steel', basePrice: 68, unit: 't', inputs: ['iron_ore', 'coal'] },
    { id: 'plate_armor', name: 'Black Warrant Plate', basePrice: 210, unit: 'sets', inputs: ['smelted_steel', 'hides'] },
    { id: 'halberds', name: 'Polearms & Blades', basePrice: 72, unit: 'crates', inputs: ['smelted_steel', 'timber'] },
    { id: 'crossbows', name: 'Service Bows & Bolts', basePrice: 64, unit: 'crates', inputs: ['timber', 'hemp', 'smelted_steel'] },
    { id: 'siege_engines', name: 'Siege Timber & Engines', basePrice: 320, unit: 'units', inputs: ['timber', 'smelted_steel', 'hemp'] },
    { id: 'preserved_rations', name: 'Preserved Winter Rations', basePrice: 34, unit: 't', inputs: ['grain', 'salt'] },
    { id: 'medicine', name: 'Field Medicine & Poultices', basePrice: 78, unit: 'chests', inputs: ['herbs', 'salt'] },
    { id: 'paper_ink', name: 'Vellum & Seal Wax', basePrice: 44, unit: 'reams', inputs: ['hides', 'clay'] },
    { id: 'carts', name: 'Reinforced Baggage Carts', basePrice: 85, unit: 'carts', inputs: ['timber', 'smelted_steel'] },
    { id: 'barges', name: 'River Supply Barges', basePrice: 240, unit: 'hulls', inputs: ['timber', 'hemp'] },
    { id: 'winter_cloaks', name: 'Frontier Winter Cloaks', basePrice: 54, unit: 'bundles', inputs: ['wool', 'fur'] },
    { id: 'court_regalia', name: 'Heraldic Court Regalia', basePrice: 180, unit: 'sets', inputs: ['wool', 'silver'] },
    { id: 'bridles', name: 'Cavalry Tack & Saddles', basePrice: 58, unit: 'sets', inputs: ['hides', 'copper'] },
    { id: 'lantern_oil', name: 'Signal Lantern Stores', basePrice: 38, unit: 'casks', inputs: ['clay', 'coal'] },
    { id: 'masonry_kits', name: 'Fortification Masonry', basePrice: 46, unit: 'loads', inputs: ['stone', 'clay'] },
    { id: 'tools', name: 'Mining & Road Tools', basePrice: 52, unit: 'crates', inputs: ['smelted_steel', 'timber'] },
    { id: 'minted_marks', name: 'Garamov Silver Marks', basePrice: 165, unit: 'chests', inputs: ['silver', 'copper'] },
    { id: 'charcoal_fuel', name: 'Smelting Charcoal', basePrice: 22, unit: 't', inputs: ['timber'] }
  ]
};

/**
 * Deterministic inline heraldic SVG portrait generator (Tier 3 fallback)
 * for characters without dedicated JPG art or for procedural nobles/officers.
 */
export function generateHeraldicPortraitSVG(characterOrName, polityId = 'garamov_domain', role = 'officer') {
  const isObj = characterOrName && typeof characterOrName === 'object';
  const name = isObj ? (characterOrName.name || 'Envoy') : String(characterOrName || 'Envoy');
  const polId = isObj ? (characterOrName.polityId || polityId) : polityId;
  const charRole = isObj ? (characterOrName.role || role) : role;

  const polity = POLITIES.find(p => p.id === polId) || POLITIES[0];
  let h = 2166136261;
  const s = `${name}|${polId}|${charRole}`;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  const n = h >>> 0;
  const skins = ['#dfba9d', '#caa082', '#edd0b6', '#b78569', '#d5a78a'];
  const hairs = ['#1f1a18', '#35261e', '#594635', '#877867', '#b4afa8', '#15181e'];
  const skin = skins[n % skins.length];
  const hair = hairs[(n >>> 4) % hairs.length];
  const accent = polity.border || '#d4b36e';
  const cloak = polity.color || '#385b69';
  const isRoyal = /king|queen|emperor|empress|duke|duchess|prince|lady|pontiff/i.test(name + ' ' + charRole);
  const isMartial = /captain|marshal|warden|champion|knight|banner|general|officer/i.test(name + ' ' + charRole);
  const crest = isRoyal
    ? `<path d="M58 38 L66 20 L78 32 L90 15 L102 32 L114 20 L122 38 Z" fill="${accent}" stroke="#0d1016" stroke-width="1.5"/>`
    : isMartial
      ? `<path d="M54 50 Q90 22 126 50 L118 62 Q90 46 62 62 Z" fill="#232a35" stroke="${accent}" stroke-width="2"/>`
      : '';
  const initials = String(name || 'GW').split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
  return `<svg viewBox="0 0 180 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Heraldic portrait of ${name.replace(/"/g, '')}">
    <rect width="180" height="210" fill="#12161e"/>
    <circle cx="90" cy="84" r="64" fill="${cloak}" opacity="0.24"/>
    <rect x="8" y="8" width="164" height="194" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>
    <path d="M26 210 L36 156 Q62 138 90 146 Q118 138 144 156 L154 210 Z" fill="${cloak}" stroke="${accent}" stroke-width="1.8"/>
    <path d="M68 144 L90 172 L112 144 M90 172 V210" fill="none" stroke="${accent}" stroke-opacity="0.7" stroke-width="1.6"/>
    <rect x="76" y="122" width="28" height="28" rx="8" fill="${skin}"/>
    <ellipse cx="90" cy="88" rx="34" ry="42" fill="${skin}" stroke="#0d1016" stroke-opacity="0.35" stroke-width="1.4"/>
    <path d="M54 84 Q52 40 90 38 Q128 40 126 84 Q112 58 90 58 Q68 58 54 84 Z" fill="${hair}"/>
    <circle cx="76" cy="88" r="3.2" fill="#1b1918"/><circle cx="104" cy="88" r="3.2" fill="#1b1918"/>
    <path d="M88 92 L85 104 L93 105" fill="none" stroke="#8a604c" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M78 114 Q90 118 102 114" fill="none" stroke="#6c3e3a" stroke-width="2" stroke-linecap="round"/>
    ${crest}
    <text x="90" y="196" text-anchor="middle" fill="#e6dcc5" font-family="Georgia,serif" font-size="11" letter-spacing="2.2">${initials}</text>
  </svg>`;
}

export function svgToDataUri(svgMarkup) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`;
}

export const EXTENDED_CHARACTER_PORTRAITS = Object.freeze({
  korvin_varga: 'assets/art/characters/KORVIN VARGA — “THE FROST-LEDGER”.jpg',
  mathias_wrenford: 'assets/art/extended/mathias-wrenford-steady-hand.webp',
  isolde_fenwick: 'assets/art/extended/isolde-fenwick-quiet-healer.webp',
  tristan_valehart: 'assets/art/extended/tristan-valehart-keeper-of-the-stables.webp',
  deren_kaust: 'assets/art/characters/DEREN KAUST — “THE MUSTER STEWARD”.jpg',
  kerran_vale: 'assets/art/characters/KERRAN VALE — “THE IRON WRIT”.jpg',
  arven_talm: 'assets/art/characters/ARVEN TALM — “THE HEARTH VOICE”.jpg',
  mara_venn: 'assets/art/characters/MARA VENN — “THE GRAIN MEASURE”.jpg',
  aveline_dorr: 'assets/art/characters/AVELINE DORR — “THE HEARTHS’ UNQUIET VOICE”.jpg',
  tavian_rusk: 'assets/art/characters/TAVIAN RUSK — “THE IRON THREAD”.jpg',
  dorrik_vask: 'assets/art/characters/DORRIK VASK — THE IRONVEIN MASTER.jpg',
  halric_sorne: 'assets/art/characters/HALRIC SORNE — FIRST JUSTICIAR OF THE GARAMOV HIGH COURT.jpg',
  rellan_quist: 'assets/art/characters/RELLAN QUIST — “THE LANTERN BROKER”.jpg',
  savin_merrow: 'assets/art/characters/SAVIN MERROW — “THE ROADSIDE ANNALIST”.jpg',
  vane_garamov: 'assets/art/characters/VANE GARAMOV — Senior Patriarch of House Garamov, Grandfather of Eldar Garamov..jpg',
  torren_blackbanner: 'assets/art/extended/captain-torren.jpg',
  captain_torren: 'assets/art/extended/captain-torren.jpg',
  ilyan_serat: 'assets/art/characters/Master Banker Albrecht Silvermint — Senior Assayist of the Silvercross Banking Guild.jpg',
  haldor_skarn: 'assets/art/extended/steward-skeld.jpg',
  rhela_taryn: 'assets/art/extended/steward-ordel.jpg',
  berric_kest: 'assets/art/extended/steward-marcher.jpg',
  tavren_sarven: 'assets/art/characters/TAVREN SARVEN — THE KEEPER OF THE HOUSEHOLD.jpg',
  edran_sarven: 'assets/art/characters/EDRAN SARVEN — “THE HEIR OF TWO FIRES”.jpg',
  eveline_rosenthal: 'assets/art/extended/eveline-rosenthal-silver-envoy.webp',
  darian_garamov: 'assets/art/characters/Darian Garamov — The Acknowledged Son of House Garamov.jpg',
  malcolm_greymark: 'assets/art/extended/malcolm-greymark-house-marshal.webp',
  hugh_fenmere: 'assets/art/extended/hugh-fenmere-warden-of-lands.svg',
  alistair_penrose: 'assets/art/extended/alistair-penrose-keeper-of-seal.svg',
  roland_ashcombe: 'assets/art/extended/roland-ashcombe-shield-at-door.svg',
  benedict_crownhall: 'assets/art/extended/benedict-crownhall-keeper-of-purse.svg',
  corvin_steelwright: 'assets/art/extended/corvin-steelwright-steel-keeper.webp',
  garrick_morn: 'assets/art/extended/garrick-morn-black-gavel.svg',
  oswin_fletcher: 'assets/art/extended/oswin-fletcher-ravens-reach.svg',
  edric_stoneward: 'assets/art/extended/edric-stoneward-stonebreaker.svg',
  roderic_vale: 'assets/art/extended/roderic-vale-black-spur.svg',
  gareth_blackthorn: 'assets/art/extended/gareth-blackthorn-iron-hand.svg',
  halric_voss: 'assets/art/extended/halric-voss-reluctant-veteran.svg',
  brynn_calder: 'assets/art/extended/brynn-calder-standard-bearer.svg',
  torren_reed: 'assets/art/extended/torren-reed-master-of-scouts.svg',
  evelyne_marcell: 'assets/art/extended/evelyne-marcell-velvet-rose.svg',
  beatrice_fenwick: 'assets/art/extended/beatrice-fenwick-household-courtesy.svg',
  nella_reed: 'assets/art/extended/nella-reed-senior-attendant.svg',
  ysoria_vale: 'assets/art/extended/ysoria-vale-literate-companion.svg',
  edran_thalen: 'assets/art/extended/edran-thalen.webp'
});

for (const c of CANON_CHARACTERS) {
  if (!c.art && EXTENDED_CHARACTER_PORTRAITS[c.id]) {
    c.art = EXTENDED_CHARACTER_PORTRAITS[c.id];
  }
}

export const POLITY_STEWARD_PORTRAITS = Object.freeze({
  garamov_domain: 'assets/art/extended/steward-garamov-domain.jpg',
  valedorn: 'assets/art/extended/steward-valedorn.jpg',
  garam: 'assets/art/extended/steward-garam.jpg',
  avarran: 'assets/art/extended/steward-avarran.jpg',
  ashen: 'assets/art/extended/steward-ashen.jpg',
  steppe: 'assets/art/extended/steward-steppe.jpg',
  ordel: 'assets/art/extended/steward-ordel.jpg',
  thornwald: 'assets/art/extended/steward-thornwald.jpg',
  skeld: 'assets/art/extended/steward-skeld.jpg',
  veyrmark: 'assets/art/characters/Master Banker Albrecht Silvermint — Senior Assayist of the Silvercross Banking Guild.jpg',
  lumenhold: 'assets/art/extended/steward-lumenhold.jpg',
  hollow_crown: 'assets/art/extended/steward-hollow-crown.jpg',
  marcher: 'assets/art/extended/steward-marcher.jpg'
});

export function resolveCharacterIllustratedArt(character) {
  if (!character || typeof character !== 'object') return null;
  if (
    typeof character.art === 'string' &&
    (character.art.startsWith('assets/art/characters/') || character.art.startsWith('assets/art/extended/')) &&
    /\.(jpe?g|webp|png|svg)$/i.test(character.art)
  ) {
    return character.art;
  }
  const cid = String(character.id || '').trim();
  if (cid && EXTENDED_CHARACTER_PORTRAITS[cid]) {
    return EXTENDED_CHARACTER_PORTRAITS[cid];
  }
  if (cid && cid.startsWith('steward_')) {
    const sid = cid.slice('steward_'.length);
    const st = CANON_SETTLEMENTS.find(s => s.id === sid);
    const pid = character.polityId || st?.polityId || 'valedorn';
    return POLITY_STEWARD_PORTRAITS[pid] || POLITY_STEWARD_PORTRAITS.valedorn;
  }
  if (character.isLocalAuthority) {
    const pid = character.polityId || 'valedorn';
    return POLITY_STEWARD_PORTRAITS[pid] || POLITY_STEWARD_PORTRAITS.valedorn;
  }
  if (cid || character.cardId != null || character.portraitSvgId != null || character.name) {
    const match = CANON_CHARACTERS.find(c =>
      (cid && c.id === cid) ||
      (character.cardId != null && c.cardId === character.cardId) ||
      (character.portraitSvgId != null && c.portraitSvgId === character.portraitSvgId) ||
      (character.name && c.name === character.name)
    );
    if (match?.art && (match.art.startsWith('assets/art/characters/') || match.art.startsWith('assets/art/extended/'))) {
      return match.art;
    }
  }
  return null;
}

export function getPortraitTier(character) {
  if (resolveCharacterIllustratedArt(character)) {
    return 1;
  }
  return 3;
}

/**
 * Illustrated Portrait Resolution Chain (Zero Legacy `assets/character-portraits/*.svg` in Gameplay):
 *   Tier 1: Illustrated artwork in `assets/art/characters/*` or `assets/art/extended/*`
 *           (auto-resolving partial stubs, Vane Garamov, Captain Torren, and all 13 polity civic stewards)
 *   Tier 3: Inline deterministic heraldic shield SVG only for unknown synthetic test objects
 */
// These canonical portraits have no derived thumbs in extended-manifest.json.
// Use the original JPG directly in small gameplay slots instead of requesting missing WebP files.
const CHARACTER_PORTRAITS_WITHOUT_DERIVED_THUMBS = new Set([
  EXTENDED_CHARACTER_PORTRAITS.kerran_vale,
  EXTENDED_CHARACTER_PORTRAITS.arven_talm,
  EXTENDED_CHARACTER_PORTRAITS.mara_venn,
  EXTENDED_CHARACTER_PORTRAITS.aveline_dorr,
  EXTENDED_CHARACTER_PORTRAITS.tavian_rusk,
  EXTENDED_CHARACTER_PORTRAITS.dorrik_vask,
  EXTENDED_CHARACTER_PORTRAITS.halric_sorne,
  EXTENDED_CHARACTER_PORTRAITS.rellan_quist,
  EXTENDED_CHARACTER_PORTRAITS.savin_merrow,
  EXTENDED_CHARACTER_PORTRAITS.tavren_sarven,
  EXTENDED_CHARACTER_PORTRAITS.edran_sarven,
  EXTENDED_CHARACTER_PORTRAITS.korvin_varga,
  EXTENDED_CHARACTER_PORTRAITS.deren_kaust,
  EXTENDED_CHARACTER_PORTRAITS.darian_garamov,
  TOGRUL_GARAMOV_PORTRAIT,
  HALVAR_GARAMOV_PORTRAIT
]);

export function getCharacterPortraitMarkup(character, cssClass = 'portrait-img') {
  const escAttr = (v) => String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeName = escAttr(character?.name || 'Envoy');
  const resolvedArt = resolveCharacterIllustratedArt(character);
  if (resolvedArt) {
    const isSmallThumb = cssClass.includes('thumb') || cssClass.includes('chip');
    const isEldarOfficialPortrait = resolvedArt === ART_ASSETS.characters.eldar;
    const baseFile = resolvedArt.replace('assets/art/characters/', '');
    const hasLegacyWebpThumb = /^[a-z0-9-]+\.jpg$/.test(baseFile);
    const fullArtUrl = formatArtUrl(resolvedArt);
    let thumbSrc = fullArtUrl;
    let usesDerivedThumb = false;
    if (isSmallThumb && !isEldarOfficialPortrait && !CHARACTER_PORTRAITS_WITHOUT_DERIVED_THUMBS.has(resolvedArt) && resolvedArt.startsWith('assets/art/characters/')) {
      if (hasLegacyWebpThumb) {
        thumbSrc = formatArtUrl(resolvedArt.replace('assets/art/characters/', 'assets/art/thumbs/').replace(/\.jpg$/i, '.webp'));
        usesDerivedThumb = true;
      } else {
        const extSlug = baseFile.replace(/\.(?:jpg|jpeg)$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (extSlug) {
          thumbSrc = formatArtUrl(`assets/art/thumbs-extended/${extSlug}.webp`);
          usesDerivedThumb = true;
        }
      }
    }
    const decoding = isSmallThumb ? 'sync' : 'async';
    const safeFullArtAttr = escAttr(fullArtUrl.replace(/'/g, '%27'));
    const onErr = usesDerivedThumb ? ` onerror="this.onerror=null;this.src='${safeFullArtAttr}'"` : '';
    return `<img class="${escAttr(cssClass)}" data-portrait-tier="1" data-full-art="${escAttr(fullArtUrl)}" src="${escAttr(thumbSrc)}" alt="${safeName}" referrerPolicy="no-referrer" decoding="${decoding}"${onErr}>`;
  }
  return generateHeraldicPortraitSVG(character);
}


/**
 * Enrich live game entities with shared peak-presence canon. Descriptive metadata only:
 * all existing statistics, geography, budgets, garrisons, routes and simulation rules remain unchanged.
 */
{
  const garamov = POLITIES.find(polity => polity.id === "garamov_domain");
  if (garamov) Object.assign(garamov, applyPeakWorldPresence(garamov, "garamov_domain", [
    "house_garamov", "garamov_frontier", "domain_countryside",
    "garamov_fortifications", "garamov_military", "garamov_household", "garamov_treasury"
  ]));
  const eldar = CANON_CHARACTERS.find(character => character.id === "eldar_garamov");
  if (eldar) Object.assign(eldar, applyEldarSovereignCanon(eldar));
  const sectorProfiles = {
    crown_of_night: ["crown_of_night", ["nights_crown"]],
    graveglass_wall: ["graveglass_wall", []],
    frostwall: ["frostwall", []],
    frostgate_watershed: ["frostgate_watershed", []],
    blackfang_ridge: ["blackfang_ridge", []],
    wolfs_teeth: ["wolfs_teeth", []],
    widows_wall: ["widows_wall", []]
  };
  for (const sector of DOMAIN_SURVEY_REGISTRY.sectors) {
    const mapping = sectorProfiles[sector.id];
    if (mapping) Object.assign(sector, applyPeakWorldPresence(sector, mapping[0], mapping[1]));
  }

  const settlementProfiles = {
    blackthorne_keep: ["blackthorne_keep", ["house_garamov", "garamov_fortifications"]],
    blackthorne_ward: ["blackthorne_ward", ["domain_countryside", "garamov_household"]],
    frostgate: ["frostgate_citadel", ["garamov_frontier", "garamov_fortifications"]],
    frostgate_outer_hall: ["frostgate_outer_hall", ["frostgate_exchange_yard", "garamov_frontier"]],
    widows_notch: ["widows_notch_sealfort", ["widows_wall", "garamov_fortifications"]],
    greybridge: ["greybridge", ["garamov_frontier", "garamov_fortifications"]]
  };
  for (const settlement of CANON_SETTLEMENTS) {
    const mapping = settlementProfiles[settlement.id];
    if (mapping) Object.assign(settlement, applyPeakWorldPresence(settlement, mapping[0], mapping[1]));
    else if (settlement.polityId === "garamov_domain" && (settlement.fortLevel || String(settlement.kind || "").toLowerCase().includes("fort"))) {
      Object.assign(settlement, applyPeakWorldPresence(settlement, "garamov_fortifications"));
    }
  }
  const coreCardProfiles = [
    ["eldar_garamov", ["house_garamov", "the_black_banner"]],
    ["garamov_domain", ["garamov_frontier", "domain_countryside", "garamov_treasury", "garamov_fortifications"]],
    ["the_black_banner", ["garamov_military"]]
  ];
  coreCardProfiles.forEach(([profileId, relatedIds], index) => {
    const card = STORY_CARDS[index];
    const primary = getPeakWorldPresence(profileId);
    if (!card || !primary) return;
    Object.assign(card, {
      presenceProfileId: primary.id,
      presenceDescriptors: [...primary.descriptors],
      presenceSummary: primary.groundedExpression,
      relatedPresenceProfiles: relatedIds.map(getPeakWorldPresence).filter(Boolean)
    });
  });
}

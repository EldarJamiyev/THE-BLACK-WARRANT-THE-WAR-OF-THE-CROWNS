/**
 * UI Drawers: 13 Paradox Statecraft Drawers, 1,000-Node Mastery Matrix,
 * 1,015-Card Survey Encyclopedia, and complete 240-Artwork Canon Codex.
 */

import {
  ART_ASSETS,
  EXTENDED_ART_ASSETS,
  EXTENDED_CHARACTER_PORTRAITS,
  CHARACTER_28_ART_ASSETS,
  COMPANION_ANIMALS,
  FACTION_NEW_ART_ASSETS,
  LOCATION_50_ART_ASSETS,
  LOCATION_62_ART_ASSETS,
  CANON_ANCHORS,
  CANON_CHARACTERS,
  EXPANDED_POLITICAL_CAST_15,
  CANON_SETTLEMENTS,
  DOMAIN_SURVEY_REGISTRY,
  POLITIES,
  STORY_CARDS,
  COMMODITIES,
  formatArtUrl,
  getCharacterPortraitMarkup
} from './canon-data.js';
import { REGIONAL_LEADERS_12 } from './npc-dossiers.js';
import { OUTFITS } from './logistics.js';
import { BUILDING_CATALOG, CONVOY_CHARTER_TARGETS, previewTradeConvoy, getTotalDomainPopulation, compute30DayForecast, computeReservistLaborPenalty, computeSupplyWarningTier } from './economy.js';
import { computeAllElectorBreakdowns } from './political-registry.js';
import { validateWarDeclaration, CASUS_BELLI_CATALOG, computeTerritorialFiscalImpact, isRebelOccupation } from './territorial-engine.js';
import { t } from './i18n.js';

function renderBasketSparklineSVG(history = [], strokeCol = '#d4b36e') {
  const pts = Array.isArray(history) && history.length ? history : [1];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = Math.max(1, max - min);
  const w = 62;
  const h = 16;
  const coords = pts.length === 1
    ? `0,${h * 0.5} ${w},${h * 0.5}`
    : pts.map((v, idx) => {
        const x = ((idx / Math.max(1, pts.length - 1)) * w).toFixed(1);
        const y = (h - 2 - ((v - min) / span) * (h - 4)).toFixed(1);
        return `${x},${y}`;
      }).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="display:block;flex-shrink:0"><polyline fill="none" stroke="${strokeCol}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" points="${coords}"/></svg>`;
}
import { computeElectorDecisionBreakdown } from './living-realm.js';
import { SCENARIOS, mapLocationToTacticalSpec } from './tactical-battle.js';
import { storyCardBridge, STORY_CARD_CATEGORY_LABELS, getCardExcerpt } from './story-card-bridge.js';
import {
  DISCIPLINE_BLUEPRINTS,
  MASTERY_MATRIX_1000,
  EARNED_TRAITS_220,
  COMPANY_VETERAN_HONOURS,
  searchMasteryNodes,
  computeActiveSkillModifiers
} from './skill-matrix.js';
import { COURTSHIP_CANDIDATES } from './dynasty-romance.js';
import {
  DARIAN_GARAMOV_TRAINING_PROFILE,
  ACADEMY_COMBAT_SKILLS,
  ACADEMY_FACILITIES,
  ACADEMY_MEASURES,
  BLACK_BANNER_QUALIFICATION_FLOOR
} from './blackthorne-academy.js';
import { getGeminiBridgeStatus } from './gemini-bridge.js';
import { esc } from './ui-chrome.js';
import { renderRoyalCourtDashboardHTML } from './ui/court-dashboard.js';
import { renderWorldChronicleDrawerHTML } from './ui/world-chronicle.js';
import { renderDeepReachDrawerHTML } from './ui/deep-reach-drawer.js';
import { renderBlackfrostDrawerHTML } from './ui/blackfrost-drawer.js';
import { ensureDeepReachState } from './deep-reach.js';
import { selectLocationsBrowser, selectContinentalHousesAndInstitutions } from './selectors/world-intelligence.js';
import { buildDecisionForecastPreview, renderDecisionForecastHTML } from './ui/tooltip-engine.js';
import {
  ALL_14_HERALDIC_BANNERS,
  renderHeraldicBannerHTML
} from './heraldry.js';

/**
 * Complete registry of all local canonical JPG artworks (Core + Extended portraits/landmarks)
 * showcased in-game across drawers, settlement hubs, and the Illustrated Codex.
 */
export const ALL_18_CANON_JPG_CODEX = [
  // 34 Character & Sovereign Portraits
  { id: 'eldar', path: ART_ASSETS.characters.eldar, title: 'Eldar Garamov — The Black Warrant', category: 'Characters', caption: 'Grand Duke of the Garamov Domain, Commander of the 1,000 sworn Black Banner, and Claim-Holder to the Lion Crown.' },
  { id: 'eldarAliya', path: ART_ASSETS.characters.eldarAliya, title: 'Eldar & Aliya — The Sovereign House', category: 'Characters', caption: 'The joint sovereign pillars of Blackthorne Keep: field command and high civil statecraft.' },
  { id: 'aliya', path: ART_ASSETS.characters.aliya, title: 'Aliya Jamiyeva — The Grand Duchess', category: 'Characters', caption: 'First Civil Regent, Keeper of the Great Seal, Treasury & Winter Granaries.' },
  { id: 'cedric', path: ART_ASSETS.characters.cedric, title: 'Cedric Ravenshield — Second of the Black Banner', category: 'Characters', caption: 'Sworn Second-in-Command and 60-day Defensive Charter Custodian.' },
  { id: 'serellaCassian', path: ART_ASSETS.characters.serellaCassian, title: 'Serella & Cassian Garamov — Blood, Legacy & Intrigue', category: 'Characters', caption: 'Lady Envoy Serella and Lord Castellan Cassian of House Garamov.' },
  { id: 'rovan', path: ART_ASSETS.characters.rovan, title: 'King Rovan III — The Direwolf King', category: 'Characters', caption: 'Monarch of the Garam Empire at Rimegard; cousin to Eldar who covetously eyes the mountain sovereignty.' },
  { id: 'isolde', path: ART_ASSETS.characters.isolde, title: 'Queen Isolde Valemont — The Contested Lion Queen', category: 'Characters', caption: 'Dowager Regent holding the capital gates of Valedorn after King Aldric III’s death.' },
  { id: 'darius', path: ART_ASSETS.characters.darius, title: 'Emperor Darius Varkhan — The Iron Sun', category: 'Characters', caption: 'Autocrat of the Ashen Empire ruling from the volcanic citadel of Aurevannis.' },
  { id: 'arslan', path: ART_ASSETS.characters.arslan, title: 'Khagan Arslan Temur — The Sky-Wolf', category: 'Characters', caption: 'Great Khagan of the Eastern Steppe at Ordu-Tengir.' },
  { id: 'yseld', path: ART_ASSETS.characters.yseld, title: 'Empress Yseld Avarenne — The White Alder', category: 'Characters', caption: 'Sovereign of the Avarran High Empire at Falcrest.' },
  { id: 'talia', path: ART_ASSETS.characters.talia, title: 'Empress Talia Ordel — The Emerald Ledger', category: 'Characters', caption: 'River-Empress of Ordel presiding over the Broken Arch of Tiravel.' },
  { id: 'ysra', path: ART_ASSETS.characters.ysra, title: 'Sea-Empress Ysra Hald — The Iron Kraken', category: 'Characters', caption: 'Maritime sovereign holding the breakwater and iron boom of Kraken’s Reach.' },
  { id: 'maelin', path: ART_ASSETS.characters.maelin, title: 'Empress Maelin Thornhart — The Silver Stag', category: 'Characters', caption: 'Sovereign of Thornwald seated beneath the ancient oaks of Thornhall.' },
  { id: 'torvan', path: ART_ASSETS.characters.torvan, title: 'Torvan Keld — The Wolf at the Gate', category: 'Characters', caption: 'Champion #1 of the Empires: heroic winter defender of Garam at Rimegard.' },
  { id: 'mahir', path: ART_ASSETS.characters.mahir, title: 'Mahir Qadren — The Sword That Reads', category: 'Characters', caption: 'Champion #2 of the Empires: Imperial Champion of the Ashen Empire.' },
  { id: 'khasar', path: ART_ASSETS.characters.khasar, title: 'Khasar Tegin — The Spear of the Open Sky', category: 'Characters', caption: 'Champion #3 of the Empires: vanguard lancer of the Eastern Steppe.' },
  { id: 'caelia', path: ART_ASSETS.characters.caelia, title: 'Dame Caelia Varden — The Falcon’s Last Wall', category: 'Characters', caption: 'Champion #4 of the Empires: guardian of the Avarran Passchain.' },
  { id: 'dain', path: ART_ASSETS.characters.dain, title: 'Dain Orrow — The Bridge That Held', category: 'Characters', caption: 'Champion #5 of the Empires: river champion of Ordel at Tiravel.' },
  { id: 'haakon', path: ART_ASSETS.characters.haakon, title: 'Haakon Greywake — The Storm’s Debt', category: 'Characters', caption: 'Champion #6 of the Empires: iron-boom champion of Skeld.' },
  { id: 'garranVeld', path: ART_ASSETS.characters.garranVeld, title: 'Garran Veld — The Thunder Stag', category: 'Characters', caption: 'Champion #7 of the Empires: forest champion of Thornwald.' },
  { id: 'serella', path: ART_ASSETS.characters.serella, title: 'Lady Serella Garamov — The Velvet Signet', category: 'Characters', caption: 'Keeper of the Dynastic Register and Chief Diplomatic Envoy of House Garamov.' },
  { id: 'cassian', path: ART_ASSETS.characters.cassian, title: 'Lord Cassian Garamov — Master of the Upper Keep', category: 'Characters', caption: 'Cousin of House Garamov and envoy shadowed by Veiled Court entanglements.' },
  { id: 'garranHolt', path: ART_ASSETS.characters.garranHolt, title: 'Master Garran Holt — Castellan of Blackthorne Keep', category: 'Characters', caption: 'Chief Steward guarding Blackthorne Keep’s daily domestic order.' },
  { id: 'hadrik', path: ART_ASSETS.characters.hadrik, title: 'Master Hadrik Stonehand — Warden of Frostgate', category: 'Characters', caption: 'Master Armorer and Warden Commander of the Frostgate Crossing.' },
  { id: 'harlan', path: ART_ASSETS.characters.harlan, title: 'Harlan Wycliffe — The Lord Quartermaster', category: 'Characters', caption: 'Great Survey Keeper and Master of Ironvein and Domain Supply.' },
  { id: 'ysabet', path: ART_ASSETS.characters.ysabet, title: 'Mistress Ysabet Marlowe — The Lord Treasurer', category: 'Characters', caption: 'Custodian of the Garamov Mint, Weighbills, and Reserve Coin.' },
  { id: 'elowen', path: ART_ASSETS.characters.elowen, title: 'Mistress Elowen — The Keeper of Life', category: 'Characters', caption: 'Chief Physician of the Blackthorne Infirmary and Alpine Apothecary.' },
  { id: 'lucien', path: ART_ASSETS.characters.lucien, title: 'Lord Lucien Veyne — Master of Strategic Counsel', category: 'Characters', caption: 'Chief Political Counsellor of House Garamov.' },
  { id: 'odran', path: ART_ASSETS.characters.odran, title: 'Master Odran Voss — Master of Intelligence', category: 'Characters', caption: 'Director of the Blackthorne Cipher Ring and Frontier Informants.' },
  { id: 'kael', path: ART_ASSETS.characters.kael, title: 'Ser Kael Draven — The Edge of the Black Banner', category: 'Characters', caption: 'Assault Commander of the Black Banner Vanguard.' },
  { id: 'aldwin', path: ART_ASSETS.characters.aldwin, title: 'Ser Aldwin Crowe — Master of Field Readiness', category: 'Characters', caption: 'Commander of Field Deployments, Readiness & Drill.' },
  { id: 'seraphine', path: ART_ASSETS.characters.seraphine, title: 'Dame Seraphine Ashford — Lady of the Elite Knights', category: 'Characters', caption: 'Commander of the Black Banner Heavy Cavalry.' },
  { id: 'hadran', path: ART_ASSETS.characters.hadran, title: 'Hadran Keld — Grand Constable of Garam', category: 'Characters', caption: 'Commander of Garam’s 29,000-strong Imperial Army.' },
  { id: 'garrick', path: ART_ASSETS.characters.garrick, title: 'Ser Garrick Vane — The Unbent Lion', category: 'Characters', caption: 'Captain of the High Throne household guard at Valedorn.' },

  // 11 Canonical Location & Landmark Plates
  { id: 'blackthorneKeep', path: ART_ASSETS.locations.blackthorneKeep, title: 'Blackthorne Keep — Seat of House Garamov', category: 'Locations', caption: 'High mountain citadel beneath Night’s Crown and heart of the 18,240 km² Domain.' },
  { id: 'garamovDomain', path: ART_ASSETS.locations.garamovDomain, title: "The Garamov Domain — Night's Crown & Mountain Sovereignty", category: 'Locations', caption: '565.0 km closed perimeter marked by 121 principal pillars and 387 subsidiary cairns.' },
  { id: 'rimegard', path: ART_ASSETS.locations.rimegard, title: 'Rimegard & Frostgate Frontier', category: 'Locations', caption: 'Northern imperial architecture and the double-curtain gateway enforcing the closed frontier.' },
  { id: 'valedorn', path: ART_ASSETS.locations.valedorn, title: 'Valedorn — The High Throne of All Crowns', category: 'Locations', caption: 'Seat of the contested Lion Crown and the Seven Electors.' },
  { id: 'blackfen', path: ART_ASSETS.locations.blackfen, title: 'Blackfen — The Fortified Marsh Crossing', category: 'Locations', caption: 'Twin basalt watchtowers guarding the southern flagstone causeway.' },
  { id: 'goldmere', path: ART_ASSETS.locations.goldmere, title: 'Goldmere — The Granary of Power', category: 'Locations', caption: 'River market city whose grain barges feed the winter reserves of the North.' },
  { id: 'hollowCrown', path: ART_ASSETS.locations.hollowCrown, title: "Vhalzareth's Hollow Crown Citadel — The Ancient Threat", category: 'Locations', caption: 'Pre-imperial obsidian ruin beyond the Whispering Wastes (Card #9).' },
  { id: 'theMonolith', path: ART_ASSETS.locations.theMonolith, title: 'The Monolith of the First Compact', category: 'Locations', caption: '300-mile northern defensive barrier and ancient frontier watchworks.' },
  { id: 'sunDialCitadel', path: ART_ASSETS.locations.sunDialCitadel, title: 'The Sun-Dial Citadel of Ordu-Tengir', category: 'Locations', caption: 'Bronze-domed steppe capital of Great Khan Arslan Temur.' },
  { id: 'brokenArchTiravel', path: ART_ASSETS.locations.brokenArchTiravel, title: 'The Broken Arch of Tiravel', category: 'Locations', caption: 'Ancient river crossing and sluice threshold at the heart of Ordel.' },
  { id: 'seaWallKrakensReach', path: ART_ASSETS.locations.seaWallKrakensReach, title: "The Sea-Wall of Kraken's Reach", category: 'Locations', caption: 'Storm-lashed iron harbours of Sea-Empress Ysra Hald in Skeld.' },

  // 7 Faction & Constitutional Plates
  { id: 'blackBanner', path: ART_ASSETS.factions.blackBanner, title: 'The Black Banner — Brotherhood of the Black Warrant', category: 'Factions', caption: '1,000 sworn veterans answerable solely to Eldar Garamov: 800 field billets and 200 central cadre.' },
  { id: 'oathOfCrowns', path: ART_ASSETS.factions.oathOfCrowns, title: 'The Black Warrant — The Oath of the Crowns', category: 'Factions', caption: 'The constitutional compact binding the High Throne and the autonomous Garamov sovereignty.' },
  { id: 'otherClaimants', path: ART_ASSETS.factions.otherClaimants, title: 'The Other Claimants — Five Claims, One Throne', category: 'Factions', caption: 'The rival imperial claimants contending for the Lion Crown of Valedorn.' },
  { id: 'sevenChallengers', path: ART_ASSETS.factions.sevenChallengers, title: 'The Seven Challengers — Champions of the Empires', category: 'Factions', caption: 'Martial champions of the seven rival realms: Torvan, Mahir Qadren, Khasar Tegin, Caelia Varden, Dain Orrow, Haakon Greywake, and Garran Veld.' },
  { id: 'warCouncil', path: ART_ASSETS.factions.warCouncil, title: 'The Black Banner War Council', category: 'Factions', caption: 'Eldar Garamov, Cedric Ravenshield, and the five Company Captains around the Blackthorne slate table.' },
  { id: 'householdKeep', path: ART_ASSETS.factions.householdKeep, title: 'The Sovereign Household of Blackthorne Keep', category: 'Factions', caption: 'The inner court, archivists, engineers, and sworn officers of House Garamov.' },
  { id: 'sevenElectors', path: ART_ASSETS.factions.sevenElectors, title: 'The Seven Electors of the High Throne', category: 'Factions', caption: 'The constitutional college at Valedorn whose four-vote majority confers lawful Recognition.' }
];

export const ALL_CANON_JPG_CODEX = ALL_18_CANON_JPG_CODEX;

export const EXTENDED_JPG_CODEX = [
  { id: 'edric', path: EXTENDED_ART_ASSETS.edric, title: 'Prince Edric Aldricson — The Blood Heir', category: 'Characters', caption: 'Direct hereditary claimant to the Lion Crown asserting King Aldric III\'s Last Testament.' },
  { id: 'rodericVael', path: EXTENDED_ART_ASSETS.rodericVael, title: 'Duke Roderic Vael — The Iron Duke', category: 'Characters', caption: 'Claimant of Order commanding southern pike squares and Valedorn military factions.' },
  { id: 'maerwynn', path: EXTENDED_ART_ASSETS.maerwynn, title: 'Lady Maerwynn Solmere — The Forgotten Bloodline', category: 'Characters', caption: 'Claimant of the Disputed Elder Line wielding older Solmere archival charters.' },
  { id: 'tomasVeyr', path: EXTENDED_ART_ASSETS.tomasVeyr, title: 'Prince Tomas Veyr — The People\'s Prince', category: 'Characters', caption: 'Secondary claimant backed by chartered guilds, merchants, and town councils.' },
  { id: 'elsbeth', path: EXTENDED_ART_ASSETS.elsbeth, title: 'Countess Elsbeth of Goldmere — Keeper of the Harvest', category: 'Characters', caption: 'One of the Seven Electors; controls continental grain convoys from Goldmere.' },
  { id: 'oswinIronholt', path: EXTENDED_ART_ASSETS.oswinIronholt, title: 'Lord Oswin Ironholt — Lord of Ironvale', category: 'Characters', caption: 'Elector of Ironvale overseeing smelters, foundry bellows, and iron tolls.' },
  { id: 'cedricAshbourne', path: EXTENDED_ART_ASSETS.cedricAshbourne, title: 'Lord Paramount Cedric Ashbourne — Western Houses', category: 'Characters', caption: 'Senior Elector of the Western Houses at Lion Square.' },
  { id: 'othmar', path: EXTENDED_ART_ASSETS.othmar, title: 'Grand Duke Othmar — Guardian of Veyrmark', category: 'Characters', caption: 'Elector and sovereign of neutral Veyrmark seated at Silvercross.' },
  { id: 'aurelianIX', path: EXTENDED_ART_ASSETS.aurelianIX, title: 'Pontiff-King Aurelian IX — Church of First Light', category: 'Characters', caption: 'Ecclesiastical Elector seated at Lumenhold presiding over Coronation Charters.' },
  { id: 'mirelleAshcombe', path: EXTENDED_ART_ASSETS.mirelleAshcombe, title: 'Baroness Mirelle Ashcombe — Lady of Blackfen', category: 'Characters', caption: 'Custodian of the Blackfen Causeway toll gates and Twin Basalt Watchtowers.' },
  { id: 'seraphineVarkhan', path: EXTENDED_ART_ASSETS.seraphineVarkhan, title: 'Empress Seraphine Varkhan — Ashen Court', category: 'Characters', caption: 'Patroness and political architect behind the Aurevannis imperial court.' },
  { id: 'nadirVarkhan', path: EXTENDED_ART_ASSETS.nadirVarkhan, title: 'Prince Nadir Varkhan — The Heir Who Counts the Cost', category: 'Characters', caption: 'Ashen heir balancing road construction budgets against winter survival.' },
  { id: 'severanKorr', path: EXTENDED_ART_ASSETS.severanKorr, title: 'Marshal Severan Korr — Imperial Marshal', category: 'Characters', caption: 'Senior commander of the Ashen Empire\'s field legions.' },
  { id: 'vaeloraVarkhan', path: EXTENDED_ART_ASSETS.vaeloraVarkhan, title: 'Empress Dowager Vaelora Varkhan', category: 'Characters', caption: 'Senior matriarch of House Varkhan in Aurevannis.' },
  { id: 'amaraGaram', path: EXTENDED_ART_ASSETS.amaraGaram, title: 'Princess Amara Garam — The Winter Reformer', category: 'Characters', caption: 'Heir to King Rovan III championing northern granaries and sledge justice.' },
  { id: 'orrenThornhart', path: EXTENDED_ART_ASSETS.orrenThornhart, title: 'Prince Orren Thornhart — The Funeral Singer', category: 'Characters', caption: 'Thornwald royal heir and vanguard warrior.' },
  { id: 'saranTemur', path: EXTENDED_ART_ASSETS.saranTemur, title: 'Saran Temur — Keeper of the Clans', category: 'Characters', caption: 'Steppe organizer and heir-apparent at Ordu-Tengir.' },
  { id: 'eiraHald', path: EXTENDED_ART_ASSETS.eiraHald, title: 'Eira Hald — Navigator Beyond the Chart', category: 'Characters', caption: 'Skeld heir and tide-scholar charting northern sea lanes.' },
  { id: 'elenora', path: EXTENDED_ART_ASSETS.elenora, title: 'Queen Dowager Elenora of Valedorn', category: 'Characters', caption: 'Widow of King Aldric III and defender of Prince Edric\'s claim.' },
  { id: 'veyraSorn', path: EXTENDED_ART_ASSETS.veyraSorn, title: 'Veyra Sorn — The Ashen Voice', category: 'Characters', caption: 'Leader of the People\'s Rising across food-scarce Valedorn marches.' },
  { id: 'vhalzareth', path: EXTENDED_ART_ASSETS.vhalzareth, title: 'Vhalzareth — Castellan of Hollow Crown Citadel', category: 'Characters', caption: 'Masked master of the eastern wastes and pre-imperial pass ruins.' },
  { id: 'paleMarshal', path: EXTENDED_ART_ASSETS.paleMarshal, title: 'The Pale Marshal — Commander of the Severed Legions', category: 'Characters', caption: 'Disputed commander of the Severed Legions.' },
  { id: 'aldricIII', path: EXTENDED_ART_ASSETS.aldricIII, title: 'King Aldric III — The Late Lion King', category: 'Characters', caption: 'Deceased monarch of Valedorn whose death sparked the War of the Crowns.' },
  { id: 'marielle', path: EXTENDED_ART_ASSETS.marielle, title: 'Queen Marielle Valemont — The First Queen', category: 'Characters', caption: 'Late mother of Queen Isolde Valemont and emblem of older Valedorn dignity.' },
  { id: 'greatGathering', path: EXTENDED_ART_ASSETS.greatGathering, title: 'The Great Gathering of Crowns — Valedorn Conclave', category: 'Factions', caption: 'Imperial delegates, Electors, and claimants assembled beneath Valedorn\'s Lion Banners.' }
];

export const ALL_77_CANON_JPG_CODEX = [...ALL_18_CANON_JPG_CODEX, ...EXTENDED_JPG_CODEX];

export const NEW_20_CHARACTER_ART_CODEX = [
  { id: 'edrinVale', path: EXTENDED_ART_ASSETS.edrinVale, title: 'Edrin Vale — Master of Heralds · Keeper of Noble Charters', category: 'Characters', caption: 'Master of Heralds at Valedorn overseeing genealogy rolls and the Great Conclave ballot registry.' },
  { id: 'corvinHale', path: EXTENDED_ART_ASSETS.corvinHale, title: "Master Corvin Hale — The King's Last Physician", category: 'Characters', caption: 'Senior Scholar-Practitioner who attended King Aldric III during his final night at Dawn Watch.' },
  { id: 'maeronDusk', path: EXTENDED_ART_ASSETS.maeronDusk, title: 'Captain Maeron Dusk — Commander of the Crown Guard', category: 'Characters', caption: 'Commander of Royal Palace Defence guarding the inner gates of Valedorn.' },
  { id: 'mirenaVaust', path: EXTENDED_ART_ASSETS.mirenaVaust, title: "Lady Mirena Vaust — The Queen's Master of Whispers", category: 'Characters', caption: 'Royal Intelligence Chief operating Queen Isolde Valemont’s cipher chambers.' },
  { id: 'edwynMarr', path: EXTENDED_ART_ASSETS.edwynMarr, title: 'Edwyn Marr — The High Justiciar', category: 'Characters', caption: 'Senior Jurist of the High Throne and custodian of constitutional succession law.' },
  { id: 'marenColdwell', path: EXTENDED_ART_ASSETS.marenColdwell, title: 'Stewardess Maren Coldwell — The Outer-Hall Clerk', category: 'Characters', caption: 'Frostgate Exterior Threshold magistrate enforcing the Closed-Frontier seal inspection.' },
  { id: 'tumarBek', path: EXTENDED_ART_ASSETS.tumarBek, title: 'Tumar Bek — The Unbowed Clan Lord', category: 'Characters', caption: 'Warlord of the Eastern Steppe Grazing League challenging water and pasture charters.' },
  { id: 'minaPell', path: EXTENDED_ART_ASSETS.minaPell, title: "Mina Pell — The Merchant's Ledger", category: 'Characters', caption: 'Heir of the Ordel Transport Guilds coordinating river grain and barge freight.' },
  { id: 'jorinVass', path: EXTENDED_ART_ASSETS.jorinVass, title: 'Jorin Vass — The River Marshal', category: 'Characters', caption: 'Commander of the Ordel Flotillas guarding the Tiravel river locks and grain corridors.' },
  { id: 'selaFen', path: EXTENDED_ART_ASSETS.selaFen, title: "Sela Fen — The Field Surgeon's Oath", category: 'Characters', caption: 'Thornwald Triage Surgeon renowned for winter campaign medicine under the forest canopy.' },
  { id: 'rennaVale', path: EXTENDED_ART_ASSETS.rennaVale, title: 'Renna Vale — The Engineer Who Opened the Pass', category: 'Characters', caption: 'Imperial Roadwright who engineered the high Avarran switchbacks and mountain bridges.' },
  { id: 'lysaQuill', path: EXTENDED_ART_ASSETS.lysaQuill, title: 'Magister Lysa Quill — Voice of the Chartered Cities', category: 'Characters', caption: 'Elector of the Chartered Cities representing free municipal leagues and guild benches.' },
  { id: 'valricThornwall', path: EXTENDED_ART_ASSETS.valricThornwall, title: 'Marquess Valric Thornwall — Warden of the North', category: 'Characters', caption: 'Elector of the Northern March holding the fortified borderlands south of the Domain.' },
  { id: 'dragomirVukovic', path: EXTENDED_ART_ASSETS.dragomirVukovic, title: 'Voivode Dragomir Vuković — The Warden of the River Marches', category: 'Characters', caption: 'Autonomous Lord of the River Marches commanding fortified river crossings and toll bridges.' },
  { id: 'nightfallArmor', path: EXTENDED_ART_ASSETS.nightfallArmor, title: 'Nightfall & The Black Warrant Armor', category: 'Artifacts', caption: 'Ancestral greatsword Nightfall and the blackened plate harness of the Grand Duke of House Garamov.' },
  { id: 'evelineRosenthal', path: EXTENDED_ART_ASSETS.evelineRosenthal, title: 'Lady Eveline Rosenthal — The Silver Envoy', category: 'Characters', caption: 'Noble envoy of Silvercross and Veyrmark trade arbitrator.' },
  { id: 'lyraVayne', path: EXTENDED_ART_ASSETS.lyraVayne, title: 'Lady Lyra Vayne of High Crag — The Lady of the Mountain Crest', category: 'Characters', caption: 'High Crag noble heiress and custodian of the upper granite quarries.' },
  { id: 'eveliaRosethorne', path: EXTENDED_ART_ASSETS.eveliaRosethorne, title: 'Lady Evelia Rosethorne — The Rose of Blackthorne', category: 'Characters', caption: 'Young noble ward under House Garamov’s non-romantic chivalric protection.' },
  { id: 'severicNhal', path: EXTENDED_ART_ASSETS.severicNhal, title: "Master Severic Nhal — The Veiled Court's Hand", category: 'Characters', caption: 'Discreet intermediary operating in the shadows of the Valedorn succession crisis.' },
  { id: 'othricPell', path: EXTENDED_ART_ASSETS.othricPell, title: 'Lord Chamberlain Othric Pell — Master of the Valedorn Household', category: 'Characters', caption: 'Lord Chamberlain controlling audience schedules, keys, and household protocol at Valedorn.' }
];

export const ALL_97_CANON_JPG_CODEX = [...ALL_77_CANON_JPG_CODEX, ...NEW_20_CHARACTER_ART_CODEX];

export const NEW_50_LOCATION_ART_CODEX = Object.entries(LOCATION_50_ART_ASSETS).map(([settlementId, path]) => {
  const s = CANON_SETTLEMENTS.find(loc => loc.id === settlementId);
  const pol = POLITIES.find(p => p.id === s?.polityId);
  const cleanFile = path.replace(/^assets\/art\/locations\//, '').replace(/\.jpeg$/i, '');
  return {
    id: `loc50_${settlementId}`,
    settlementId,
    polityId: s?.polityId || 'garamov_domain',
    path,
    title: s?.plateTitle || cleanFile,
    category: 'Locations',
    caption: `${pol?.name || 'Continental Seat'} · ${s?.kind || 'Landmark'} · ${s?.description || cleanFile}`
  };
});

export const ALL_147_CANON_JPG_CODEX = [...ALL_97_CANON_JPG_CODEX, ...NEW_50_LOCATION_ART_CODEX];

export const NEW_28_CHARACTER_ART_CODEX = [
  ...REGIONAL_LEADERS_12.filter(c => c.id !== 'maren_coldwell').map(c => ({
    id: `reg_${c.id}`,
    characterId: c.id,
    path: c.art,
    title: `${c.name} — ${c.title}`,
    category: 'Characters',
    caption: c.publicStance || c.title
  })),
  ...EXPANDED_POLITICAL_CAST_15.map(c => ({
    id: `exp_${c.id}`,
    characterId: c.id,
    path: c.art,
    title: `${c.name} — ${c.title}`,
    category: 'Characters',
    caption: c.summary || c.title
  })),
  ...COMPANION_ANIMALS.map(a => ({
    id: `comp_${a.id}`,
    characterId: a.companionTo,
    path: a.art,
    title: `${a.name} — ${a.title}`,
    category: 'Characters',
    caption: a.summary
  }))
];

export const NEW_1_FACTION_ART_CODEX = [
  {
    id: 'aurevannisModern',
    settlementId: 'aurevannis',
    path: FACTION_NEW_ART_ASSETS.aurevannisModern,
    title: 'Aurevannis — Modern Ashen Empire · Seat of Darius Varkhan',
    category: 'Factions',
    caption: 'Imperial obsidian capital of the Ashen Empire beneath basalt spires and military highways.'
  }
];

export const NEW_62_LOCATION_ART_CODEX = Object.entries(LOCATION_62_ART_ASSETS).map(([settlementId, path]) => {
  const s = CANON_SETTLEMENTS.find(loc => loc.id === settlementId);
  const pol = POLITIES.find(p => p.id === s?.polityId);
  const cleanFile = path.replace(/^assets\/art\/locations\//, '').replace(/\.jpeg$/i, '');
  return {
    id: `loc62_${settlementId}`,
    settlementId,
    polityId: s?.polityId || 'garamov_domain',
    path,
    title: s?.plateTitle || cleanFile,
    category: 'Locations',
    caption: `${pol?.name || 'Continental Seat'} · ${s?.kind || 'Landmark'} · ${s?.description || cleanFile}`
  };
});

export const ALL_238_CANON_JPG_CODEX = [
  ...ALL_147_CANON_JPG_CODEX,
  ...NEW_28_CHARACTER_ART_CODEX,
  ...NEW_1_FACTION_ART_CODEX,
  ...NEW_62_LOCATION_ART_CODEX
];

export const TOGRUL_GARAMOV_ART_CODEX = Object.freeze([{
  id: 'togrul_garamov_black_thorn',
  characterId: 'togrul_garamov',
  path: ART_ASSETS.characters.togrul,
  title: 'Toğrul Garamov — The Black Thorn · House Garamov Household Champion',
  category: 'Characters',
  caption: 'Eldar’s younger full brother and personal front-line household champion; exclusive 100/100 loyalty to Eldar, outside Black Banner command and strength accounting.'
}]);

// Preserve the legacy 238-item export for callers that explicitly need the former catalogue;
// the live codex uses this complete set with Toğrul’s official repository portrait.
export const ALL_239_CANON_JPG_CODEX = [...ALL_238_CANON_JPG_CODEX, ...TOGRUL_GARAMOV_ART_CODEX];
export const ALL_240_CANON_JPG_CODEX = Object.freeze([
  ...ALL_239_CANON_JPG_CODEX,
  Object.freeze({
    id: 'vane_garamov_senior_patriarch',
    characterId: 'vane_garamov',
    path: EXTENDED_CHARACTER_PORTRAITS.vane_garamov,
    title: 'Vane Garamov — Senior Patriarch of House Garamov',
    category: 'Characters',
    caption: 'Eldar Garamov’s grandfather; senior family patriarch and historical household mentor.'
  })
]);

/**
 * Render content for any of the 12 Paradox Statecraft Drawers + Bannerlord RPG Drawers.
 */
export function renderDrawerContent(drawerId, sim, saveList = [], uiFilters = {}) {
  const s = sim.state;
  const eco = s.economy;
  const log = s.logistics;
  const bb = log.blackBanner;
  const guidanceLevel = s.meta?.guidanceLevel || 'standard';

  if (drawerId === 'frontier') {
    return renderBlackfrostDrawerHTML(sim);
  }

  if (drawerId === 'court') {
    return renderRoyalCourtDashboardHTML(sim, uiFilters);
  }

  if (drawerId === 'underworld') {
    s.deepReach = ensureDeepReachState(s.deepReach);
    return renderDeepReachDrawerHTML(sim);
  }

  if (drawerId === 'realm') {
    const expandedCounts = sim.graph?.expandedWorld?.counts || null;
    return `
      <div class="artisan-realm-subtabs" role="navigation" aria-label="Realm sections">
        <a href="#realmSurveySec" class="artisan-realm-tab active">Realm</a>
        <a href="#realmPermitsSec" class="artisan-realm-tab">Laws &amp; Permits</a>
        <a href="#realmEstatesSec" class="artisan-realm-tab">High Court &amp; Estates</a>
      </div>
      <div class="drawer-hero-banner artisan-realm-hero" id="realmSurveySec">
        <img src="${esc(formatArtUrl(ART_ASSETS.factions.worldPremise))}" alt="The Garamov Domain — Night's Crown" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>The Surveyed Garamov Domain</strong>
          <small>18,240 km² · 565.0 km Closed Perimeter · 121 Principal Pillars · 387 Cairns</small>
        </div>
      </div>
      <div class="drawer-section artisan-enclave-callout">
        <div class="heraldry-header-strip" data-testid="realm-domain-heraldry">
          ${renderHeraldicBannerHTML('garamov_domain', { size: 'lg' })}
          <div style="min-width:0;flex:1">
            <h3 style="margin:0 0 4px">GARAMOV DOMAIN — SOVEREIGN ENCLAVE</h3>
            <p style="margin:0;font-size:12px;color:var(--ink-muted)">Autonomous northern sovereignty of House Garamov, legally distinct from both the Garam Empire and the independent Black Banner brotherhood.</p>
          </div>
        </div>
      </div>
      <div class="drawer-section artisan-survey-ledger">
        <h3>Great Survey Canon Anchors${expandedCounts ? ` (${expandedCounts.totalNavigableLocations.toLocaleString()} Sites)` : ''}</h3>
        <div class="kv-row"><span>Surveyed Area</span><strong>${CANON_ANCHORS.domainAreaKm2.toLocaleString()} km²</strong></div>
        <div class="kv-row"><span>Closed Frontier Perimeter</span><strong>${CANON_ANCHORS.domainFrontierKm.toFixed(1)} km (7 sectors)</strong></div>
        <div class="kv-row"><span>Boundary Markers</span><strong>${CANON_ANCHORS.principalPillars} Pillars (P-001–P-121) · ${CANON_ANCHORS.subsidiaryCairns} Cairns</strong></div>
        <div class="kv-row"><span>Highest Summit</span><strong>Night's Crown (${CANON_ANCHORS.nightsCrownMeters.toLocaleString()} m)</strong></div>
        <div class="kv-row"><span>Settlements</span><strong>5 Towns · 18 Villages · 12 Hamlets</strong></div>
        <div class="kv-row"><span>Defences</span><strong>7 Forts · 31 Watch Stations · 14 Gateways (G-01–G-14)</strong></div>
        <div class="kv-row"><span>Active Roads / Condemned</span><strong>8 Roads (488 km) · Widow's Notch Sealed</strong></div>
      </div>
      <div class="drawer-section" id="realmPermitsSec">
        <h3>Closed-Frontier Entry Permits</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">No outsider—including King Rovan III—may lawfully cross Frostgate or Greybridge without Eldar's signed writ.</p>
        <div class="action-row">
          ${['garam', 'valedorn', 'ashen', 'veyrmark'].map(pid => {
            const pol = POLITIES.find(p => p.id === pid);
            const active = s.politics.domainPermits.includes(pid);
            return `<button type="button" class="cmd-btn ${active ? 'gold' : ''}" data-action="toggle-permit" data-id="${pid}">
              ${esc(pol.shortName)}: ${active ? 'Permit Granted' : 'Border Closed'}
            </button>`;
          }).join('')}
        </div>
      </div>
      <div class="drawer-section" id="realmEstatesSec">
        <h3>Domain High Court Docket (Illuminated Vellum Rulings)</h3>
        ${s.politics.highCourtCases.map(k => `
          <div class="${k.resolved ? 'vellum-inlay' : ''}" style="${k.resolved ? 'margin-bottom:8px' : 'padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:8px'}">
            <strong style="display:block;color:${k.resolved ? '#231b13' : 'var(--gold-bright)'};font-size:13px">${esc(k.title)}</strong>
            <p style="margin:4px 0 8px;font-size:12px;color:${k.resolved ? '#4a3b2c' : 'var(--ink-muted)'}">${esc(k.summary)}</p>
            ${k.resolved
              ? `<small style="color:#781f27;font-weight:700">Sealed High Court Writ: ${esc(k.ruling)}</small>`
              : `<div class="action-row">${k.choices.map(ch => `
                  <button type="button" class="cmd-btn" data-action="resolve-case" data-case="${k.id}" data-choice="${ch.id}">${esc(ch.label)}</button>
                `).join('')}</div>`
            }
          </div>
        `).join('')}
      </div>
      <div class="drawer-section" data-testid="continental-heraldry-roll">
        <h3>Continental Heraldic Roll (13 Sovereign Polities &amp; Independent Black Banner)</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Every sovereign empire, realm, and the independent Black Banner brotherhood carries its own heraldic standard across continental diplomacy and war.</p>
        <div class="heraldry-roll-grid">
          ${ALL_14_HERALDIC_BANNERS.map(entry => {
            const pol = POLITIES.find(p => p.id === entry.id);
            return `
              <div class="heraldry-roll-card" data-banner-id="${esc(entry.id)}">
                ${renderHeraldicBannerHTML(entry.id, { size: 'md' })}
                <div class="heraldry-roll-meta">
                  <strong>${esc(entry.displayName)}</strong>
                  <small>${esc(entry.isSovereignPolity ? (pol?.tier?.replace(/_/g, ' ') || 'Polity') : 'Independent Military Brotherhood')}</small>
                  ${entry.isSovereignPolity
                    ? `<button type="button" class="intel-link" style="font-size:11px;margin-top:2px" data-action="focus-polity" data-id="${esc(entry.id)}">Focus Atlas →</button>`
                    : '<button type="button" class="intel-link" style="font-size:11px;margin-top:2px" data-action="open-drawer" data-drawer="military">Banner Command →</button>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (drawerId === 'dynasty') {
    const dyn = s.dynasty || {};
    const articles = dyn.articlesOfTwoHearths || {
      status: 'proposed',
      stateNecessity: { submitted: false, established: false, evidence: null },
      consent: {
        aliya_jamiyeva: { status: 'pending' },
        mirelle_ashcombe: { status: 'pending' }
      },
      highCourt: { status: 'pending', docketId: null }
    };
    const marriageContracts = dyn.marriageContracts || dyn.activeContracts || [];
    const mirelleContract = marriageContracts.find(contract => contract.candidateId === 'mirelle_ashcombe');
    const articleStatus = String(articles.status || 'proposed').replace(/_/g, ' ').toUpperCase();
    const darianTraining = dyn.darianTraining || {};
    const darianSkill = key => Number(darianTraining[key] ?? DARIAN_GARAMOV_TRAINING_PROFILE.currentAbility[key] ?? 0);
    const currentCampaignDay = Number(s.meta?.totalDaysElapsed || 0);
    const lastDarianSessionDay = darianTraining.lastSessionDay ?? darianTraining.trainingSessions?.[0]?.day;
    const darianTrainedToday = lastDarianSessionDay !== undefined && Number(lastDarianSessionDay) === currentCampaignDay;
    const darianIsBannerEnrolled = Boolean(darianTraining.blackBannerCandidate || darianTraining.blackBannerMember);
    const articlesLocked = ['ratified', 'solemnized', 'declined'].includes(articles.status);
    const necessityMarkup = articles.stateNecessity?.submitted
      ? `<div style="padding:7px 8px;background:#16100b;border:1px solid var(--border-hairline);border-radius:4px;margin-bottom:7px"><strong style="font-size:10px;color:var(--gold);text-transform:uppercase">${articles.stateNecessity.established ? 'Accepted by Domain High Court' : 'Submitted for High Court Review'}</strong><div style="font-size:11px;color:var(--ink-muted);margin-top:3px">${esc(articles.stateNecessity.evidence || '')}</div></div>`
      : `<label for="twoHearthsNecessityEvidence" style="display:block;font-size:11px;color:var(--ink-muted);margin-bottom:4px">Document the specific public necessity (not personal desire)</label><textarea id="twoHearthsNecessityEvidence" rows="3" maxlength="700" placeholder="Describe a verifiable security, grain-corridor or constitutional necessity..." style="width:100%;box-sizing:border-box;background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;padding:7px;font:inherit;font-size:11px" ${articlesLocked ? 'disabled' : ''}></textarea><button type="button" class="cmd-btn" data-action="record-two-hearths-necessity" style="margin-top:5px" ${articlesLocked ? 'disabled' : ''}>Record Public Necessity</button>`;
    return `
      <div class="drawer-hero-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.characters.eldarAliya))}" alt="Eldar and Aliya of House Garamov" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>House Garamov — Sovereign House & Regency</strong>
          <small>Grand Duke Eldar Garamov & Grand Duchess Aliya Jamiyeva</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Marital Partnership & Standing Regency Writ</h3>
        <div class="kv-row"><span>Grand Duke</span><strong>Eldar Garamov</strong></div>
        <div class="kv-row"><span>Grand Duchess & First Civil Regent</span><strong>Aliya Jamiyeva (Bond ${s.politics.aliyaBond}/100)</strong></div>
        <div class="kv-row"><span>Standing Regency Status</span><strong style="color:${dyn.regency?.inEffect ? 'var(--gold-bright)' : 'var(--emerald)'}">${dyn.regency?.inEffect ? `ACTIVE (Day ${dyn.regency.activatedOnDay} · ${dyn.regency.triggerReason === 'severe_incapacity' ? `Medical Incapacity (${dyn.regency.incapacitatedDays || 0}d left)` : '14d Absence'} · Aliya Holds Civil Seals)` : `Standby (${dyn.regency?.daysAwayFromDomain || 0} / ${dyn.regencyTriggerDaysUnreachable || 14}d away)`}</strong></div>
        <div class="kv-row"><span>Banner Defensive Custody</span><strong>Cedric Ravenshield (60-Day Charter)</strong></div>
        <div class="kv-row"><span>Dynastic Legitimacy / Cohesion</span><strong>${dyn.dynasticLegitimacy || 84}% · ${dyn.familyCohesion || 82}%</strong></div>
        ${(dyn.regency?.stewardshipActionsLog || []).length ? `
          <div style="margin:6px 0;padding:6px 8px;background:#16100b;border:1px solid rgba(212,179,110,0.22);border-radius:4px;font-size:11px">
            <strong style="display:block;color:var(--gold);font-size:10px;text-transform:uppercase;margin-bottom:3px">Recent Regency Stewardship Ledger</strong>
            ${dyn.regency.stewardshipActionsLog.slice(0, 3).map(lg => `<div style="color:var(--ink-muted)">• Day ${lg.day}: ${esc(lg.text)}</div>`).join('')}
          </div>
        ` : ''}
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="open-family-tree" data-testid="btn-open-family-tree">Family Tree &amp; Succession Line</button>
          <button type="button" class="cmd-btn gold" data-action="visit-rose-garden">Walk in Aliya's Rose Garden (-18 Stress)</button>
          <button type="button" class="cmd-btn" data-action="send-campaign-letter">Send 55 km/day Sealed Letter (-8 Stress)</button>
          <button type="button" class="cmd-btn" data-action="open-parley" data-id="aliya_jamiyeva">Parley with Aliya</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>House Garamov Bloodline & Consenting-Adult Dynastic Pacts</h3>
        <img class="drawer-section-banner" src="${esc(formatArtUrl(ART_ASSETS.characters.serellaCassian))}" alt="Serella and Cassian Garamov" referrerPolicy="no-referrer">
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Negotiate consenting-adult diplomatic marriage contracts or inspect canonical kin/ward protections.</p>
        <div style="display:flex;flex-direction:column;gap:7px">
          ${COURTSHIP_CANDIDATES.map(cand => {
            const existingContract = marriageContracts.find(ct => ct.candidateId === cand.id);
            const isCurrentSpouse = Boolean(cand.alreadySpouse || (dyn.spouseIds || []).includes(cand.id));
            const isKinOrMinorLocked = !cand.romanceEligible || cand.kinLocked || cand.minorLocked || cand.age < 18;
            const charObj = CANON_CHARACTERS.find(c => c.id === cand.id) || { id: cand.id, name: cand.name, polityId: cand.polityId, role: 'noble', art: cand.art || null };
            return `
              <div style="padding:8px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
                <div style="display:flex;align-items:center;gap:9px;margin-bottom:5px">
                  <div class="portrait-list-thumb">
                    ${getCharacterPortraitMarkup(charObj, 'portrait-thumb')}
                  </div>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <strong style="font-size:12px;color:var(--gold-bright)">${esc(cand.name)} (Age ${cand.age})</strong>
                      <span style="font-size:11px;color:${isKinOrMinorLocked ? '#d98a6c' : 'var(--emerald)'}">
                        ${cand.minorLocked ? 'Minor Ward (Protected · Non-Romantic)' : cand.kinLocked ? 'House Garamov Kin (Non-Romantic)' : isCurrentSpouse ? 'Sovereign Spouse' : 'Consenting Adult Alliance'}
                      </span>
                    </div>
                  </div>
                </div>
                <small style="display:block;color:var(--ink-muted);margin:2px 0 6px">${esc(cand.summary)}</small>
                ${(!isKinOrMinorLocked && !isCurrentSpouse)
                  ? existingContract
                    ? `<small style="color:var(--gold-bright)">${existingContract.status === 'drafted' ? 'Draft Contract · Signatures Pending' : '✓ Sealed Contract'} (${esc(existingContract.termsSummary)})</small>`
                    : `<button type="button" class="cmd-btn gold" data-action="draft-marriage-contract" data-id="${cand.id}" ${cand.id === "mirelle_ashcombe" && articles.status !== "ratified" ? "disabled title=\"Requires ratified Articles of the Two Hearths\"" : ""}>${cand.id === "mirelle_ashcombe" ? "Draft Mirelle Contract · No Transfer" : "Draft Alliance Contract"}</button>`
                  : ''
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
      <div class="drawer-section" data-testid="two-hearths-articles-panel">
        <h3>Articles of the Two Hearths — Proposed Second Marriage</h3>
        <div class="kv-row"><span>Legal Status</span><strong style="color:${articles.status === 'solemnized' ? 'var(--emerald)' : articles.status === 'declined' ? '#d98a6c' : 'var(--gold-bright)'}">${esc(articleStatus)}</strong></div>
        <p style="margin:4px 0 8px;font-size:11px;color:var(--ink-muted)">Mirelle remains Warden of Blackfen. This route cannot reduce Aliya’s Standing Regency Writ, change Serella’s heir status, or transfer Blackfen jurisdiction. Each woman must answer privately in her own Parley; the player cannot record consent on her behalf.</p>
        ${necessityMarkup}
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">
          ${[
            { id: 'aliya_jamiyeva', label: 'Grand Duchess Aliya — Existing First Wife & Civil Regent' },
            { id: 'mirelle_ashcombe', label: 'Lady Mirelle Ashcombe — Warden of Blackfen' }
          ].map(person => {
            const consent = articles.consent?.[person.id] || { status: 'pending' };
            const locked = ['declined','ratified','solemnized'].includes(articles.status);
            const canRespond = articles.stateNecessity?.submitted && consent.status === 'pending' && !locked;
            const responseButtons = canRespond
              ? '<button type="button" class="cmd-btn gold" data-action="ask-two-hearths-consent" data-person="' + person.id + '">Ask in Private Parley</button>'
              : '';
            return '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:6px 8px;background:#16100b;border:1px solid var(--border-hairline);border-radius:4px"><span style="flex:1;min-width:180px;font-size:11px">' + esc(person.label) + '</span><strong style="font-size:10px;color:' + (consent.status === 'granted' ? 'var(--emerald)' : consent.status === 'declined' ? '#d98a6c' : 'var(--gold-bright)') + '">' + esc(String(consent.status || 'pending').toUpperCase()) + '</strong>' + responseButtons + '</div>';
          }).join('')}
        </div>
        ${articles.status === 'awaiting_high_court' && articles.highCourt?.status !== 'submitted'
          ? '<div style="margin-top:8px;padding:8px;background:#16100b;border:1px solid var(--border-hairline);border-radius:4px"><label for="twoHearthsDocketId" style="display:block;font-size:11px;color:var(--ink-muted);margin-bottom:4px">High Court docket reference</label><input id="twoHearthsDocketId" type="text" maxlength="80" placeholder="e.g. HC-GAR-0001" style="width:100%;box-sizing:border-box;background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;padding:6px;font:inherit;font-size:11px"><button type="button" class="cmd-btn gold" data-action="register-two-hearths-articles" style="margin-top:5px">File Petition for High Court Review</button></div>'
          : articles.highCourt?.status === 'submitted'
            ? '<small style="display:block;color:var(--gold-bright);margin-top:6px">Petition filed under docket ' + esc(articles.highCourt.docketId) + '. Await the Court’s recorded ruling in the Realm → Domain High Court Docket.</small>'
            : articles.highCourt?.docketId
              ? '<small style="display:block;color:var(--emerald);margin-top:6px">High Court docket: ' + esc(articles.highCourt.docketId) + ' · ' + esc(articles.highCourt.decision || '') + '</small>'
              : ''
        }
        ${mirelleContract
          ? '<div style="margin-top:8px;padding:8px;background:#16100b;border:1px solid var(--border-hairline);border-radius:4px" data-testid="two-hearths-contract"><strong style="display:block;color:var(--gold-bright);font-size:11px">Mirelle Marriage Contract · ' + esc(String(mirelleContract.status || 'unknown').toUpperCase()) + '</strong><small style="display:block;color:var(--ink-muted);margin-top:3px">' + esc(mirelleContract.termsSummary || 'No terms recorded') + '</small>' +
            (mirelleContract.status === 'drafted'
              ? '<p style="font-size:11px;color:var(--ink-muted);margin:6px 0">Final terms require three separate affirmative signatures. This draft transfers no coin, grain, title or jurisdiction.</p><div style="display:flex;flex-direction:column;gap:4px;font-size:11px"><label><input type="checkbox" id="twoHearthsSignEldar"> Eldar Garamov — final acceptance</label><label><input type="checkbox" id="twoHearthsSignAliya"> Grand Duchess Aliya — final acceptance</label><label><input type="checkbox" id="twoHearthsSignMirelle"> Lady Mirelle — final acceptance</label></div><button type="button" class="cmd-btn gold" data-action="ratify-two-hearths-contract" data-contract-id="' + esc(mirelleContract.id) + '" style="margin-top:6px">Ratify Three-Signature Contract</button>'
              : mirelleContract.status === 'ratified'
                ? '<p style="font-size:11px;color:var(--emerald);margin:5px 0">Final contract signatures recorded. The wedding remains a separate action.</p>' + (articles.status === 'ratified'
                  ? (['recognized', 'not_recognized', 'no_jurisdiction'].includes(articles.churchRecognition?.status)
                    ? '<small style="display:block;color:var(--emerald);margin:6px 0">Church ruling recorded: ' + esc(String(articles.churchRecognition.status).replace(/_/g, ' ')) + ' · Pontiff-King Aurelian IX</small><button type="button" class="cmd-btn gold" data-action="solemnize-two-hearths-marriage">Solemnize Second Marriage</button>'
                    : '<small style="display:block;color:var(--gold-bright);margin-top:6px">Church recognition remains unresolved. Seek a formal decision from Pontiff-King Aurelian IX; the wedding remains locked until the Church records its outcome.</small><button type="button" class="cmd-btn gold" data-action="ask-two-hearths-church-recognition">Request formal Church ruling from Pontiff-King Aurelian IX</button>')
                  : '')
                : ''
            ) + '</div>'
          : articles.status === 'ratified'
            ? '<small style="display:block;color:var(--ink-muted);margin-top:6px">Draft the non-binding contract from Mirelle’s candidate card above.</small>'
            : ''
        }
        ${articles.status === 'solemnized'
          ? '<strong style="display:block;color:var(--emerald);margin-top:8px">Second marriage recorded; Aliya remains first wife and Standing Civil Regent.</strong>'
          : articles.status === 'declined'
            ? '<strong style="display:block;color:#d98a6c;margin-top:8px">The proposal was declined and cannot proceed.</strong>'
            : ''
        }
      </div>
      <div class="drawer-section" data-testid="darian-training-panel">
        <h3>Darian Garamov — The Quick Measure</h3>
        <div class="kv-row"><span>Age / Status</span><strong>13 · Acknowledged natural son · Not a House heir</strong></div>
        <div class="kv-row"><span>Personal Instructor</span><strong>Master Edran Thalen</strong></div>
        <div class="kv-row"><span>Loyalty / Parental Obedience</span><strong>100 / 100</strong></div>
        <div class="kv-row"><span>Potential</span><strong>${DARIAN_GARAMOV_TRAINING_PROFILE.potential.overall}/100 · Martial ${DARIAN_GARAMOV_TRAINING_PROFILE.potential.martial} · Intelligence ${DARIAN_GARAMOV_TRAINING_PROFILE.potential.intelligence}</strong></div>
        <div class="kv-row"><span>Blade / Footwork / Horsemanship</span><strong>${darianSkill('bladeTechnique')} / ${darianSkill('footwork')} / ${darianSkill('horsemanship')}</strong></div>
        <div class="kv-row"><span>Roguery Knowledge / Practical Roguery</span><strong>${darianSkill('rogueryKnowledge')} / ${darianSkill('practicalRoguery')}</strong></div>
        <div class="kv-row"><span>Black Banner</span><strong>Not a candidate · Not a member</strong></div>
        <p style="margin:5px 0 7px;font-size:11px;color:var(--ink-muted)">His supervised 3–2 points exhibition against Ser Garrick Vane was a narrow technical training win, not battlefield superiority. Roguery is studied as theory and defensive recognition, not practiced as crime or intelligence operations.</p>
        ${darianTrainedToday
          ? '<small style="display:block;color:var(--gold-bright);margin-bottom:5px">Today’s supervised lesson is complete. Darian needs time to recover before another session.</small>'
          : darianIsBannerEnrolled
            ? '<small style="display:block;color:#d98a6c;margin-bottom:5px">Family training is suspended while formal Banner status is active.</small>'
            : '<small style="display:block;color:var(--ink-muted);margin-bottom:5px">One supervised lesson may be recorded per campaign day.</small>'
        }
        <div class="action-row" style="flex-wrap:wrap">
          ${[
            ['blade_foundations','Blade Foundations'],
            ['horsemanship','Horsemanship'],
            ['tactical_reading','Maps & Tactics'],
            ['rhetoric','Rhetoric'],
            ['roguery_knowledge','Roguery Theory']
          ].map(([drill,label]) => '<button type="button" class="cmd-btn" data-action="train-darian" data-drill="' + drill + '"' + (darianTrainedToday || darianIsBannerEnrolled ? ' disabled' : '') + '>' + label + '</button>').join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>2D Royal Wedding & State Banquet (200-Man Cadre Security Check)</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Host a state banquet or wedding celebration at Blackthorne Keep. Requires ≥200 Black Banner central cadre on duty to prevent hostile infiltration.</p>
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="host-wedding" data-tier="modest">Keep Vigil Feast (900 SM)</button>
          <button type="button" class="cmd-btn gold" data-action="host-wedding" data-tier="standard">High Hall Banquet (2,400 SM)</button>
          <button type="button" class="cmd-btn" data-action="host-wedding" data-tier="grand">Grand Sovereign Feast (5,200 SM)</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Municipal Tavern & Bathhouse Ordinances</h3>
        <div class="action-row">
          <button type="button" class="cmd-btn ${(dyn.municipalOrdinance?.mode || 'regulated') === 'regulated' ? 'gold' : ''}" data-action="set-ordinance" data-policy="regulated">
            Regulated Licensing (+1,450 SM/yr)
          </button>
          <button type="button" class="cmd-btn ${dyn.municipalOrdinance?.mode === 'prohibition' ? 'gold' : ''}" data-action="set-ordinance" data-policy="prohibition">
            Strict Frontier Prohibition (+6 Legality)
          </button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Canonical Succession Order</h3>
        <ol style="margin:0;padding-left:18px;font-size:13px;color:var(--ink-muted)">
          ${s.politics.successionOrder.map(line => `<li style="margin:4px 0"><span style="color:var(--ink)">${esc(line)}</span></li>`).join('')}
        </ol>
      </div>
      ${(() => {
        const cont = selectContinentalHousesAndInstitutions(sim);
        if (!cont.available) return '';
        return `
          <div class="drawer-section" data-testid="dynasty-continental-houses">
            <h3>Continental Houses, Clans, Guilds &amp; Institutions (${cont.totalHouses})</h3>
            <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Structured noble houses, steppe clans, Skeld sea-clans, Ordel river guilds, Church of First Light orders, and regional institutions across all 13 realms. Select any figure to open their full Character Dossier.</p>
            <div style="display:flex;flex-direction:column;gap:7px">
              ${cont.realms.map(r => `
                <details class="intel-collapsible" ${r.polityId === 'lumenhold' || r.polityId === 'avarran' || r.polityId === 'ordel' || r.polityId === 'skeld' || r.polityId === 'veyrmark' ? 'open' : ''}>
                  <summary>
                    <span>${esc(r.polityName)}</span>
                    <span class="intel-meta-inline tabular">${r.houses.length} Houses · ${r.areaKm2.toLocaleString()} km²</span>
                  </summary>
                  <div class="intel-collapsible-body">
                    ${r.institution ? `<div class="intel-row-sub" style="margin-bottom:6px;color:var(--ink)"><strong>${esc(r.institution.governanceModel)}</strong> — ${esc(r.institution.council)}</div>` : ''}
                    ${r.houses.map(h => `
                      <div class="intel-row-item">
                        <div class="intel-row-title">
                          <strong>${esc(h.name)}</strong>
                          <span class="intel-meta-inline">${esc(h.category)}</span>
                        </div>
                        <div class="intel-row-sub">Heraldry: ${esc(h.heraldry)} · Seat: <button type="button" class="intel-link" data-action="focus-location" data-id="${esc(h.seatId)}">${esc(h.seatName)}</button></div>
                        <div class="intel-row-sub">${esc(h.charterNote)}</div>
                        <div class="intel-entity-strip" style="margin-top:4px">
                          ${h.resolvedMembers.map(m => `
                            <button type="button" class="intel-entity-btn" data-action="open-dossier" data-id="${esc(m.id)}">${esc(m.name)}</button>
                          `).join('')}
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </details>
              `).join('')}
            </div>
          </div>
        `;
      })()}
    `;
  }

  if (drawerId === 'pops') {
    const total = getTotalDomainPopulation(eco);
    return `
      <div class="drawer-section">
        <h3>Garamov Domain Census (${total.toLocaleString()} Residents · 10 POP Strata)</h3>
        ${eco.pops.map(p => `
          <div class="kv-row">
            <span>${esc(p.name)}</span>
            <strong>${p.count.toLocaleString()} · Sat ${p.satisfaction}%</strong>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'budget') {
    const annualNet = eco.annualReceiptsSM - eco.annualSpendingSM;
    const laborPenaltyPct = Number(eco.activeLaborPenaltyPct || 0);
    const weeklyLaborLossSM = Number(eco.weeklyLaborLossSM || 0);
    const reservistsCalled = Number(log.domainForces.reservistsCalled || 0);
    const domainPol = s.livingRealm?.polityPolitics?.garamov_domain || null;
    const tradeFlowPct = Math.round((eco.tradeFlowMultiplier ?? 1) * 100);
    const terrFiscal = computeTerritorialFiscalImpact(s, 'garamov_domain');
    const forecast = compute30DayForecast(eco, log, Boolean(s.weather?.isWinter), terrFiscal, s.academy);
    const adv = forecast.adverseScenario;
    const hasTerrFiscal = (terrFiscal.occupiedHoldings || 0) > 0 || (terrFiscal.extraCededOwned || 0) > 0 || (terrFiscal.lostCoreHoldings || 0) > 0;
    return `
      <div class="drawer-section" data-testid="budget-30d-forecast">
        <h3>30-Day Treasury &amp; Winter Grain Runway Forecast</h3>
        <div class="kv-row"><span>30-Day Projected Treasury</span><strong style="color:${forecast.projectedTreasury30d >= 0 ? 'var(--gold-bright)' : '#e27b7e'}">${forecast.projectedTreasury30d.toLocaleString()} SM (${forecast.dailyCashDeltaSM >= 0 ? '+' : ''}${forecast.dailyCashDeltaSM} SM/day)</strong></div>
        ${hasTerrFiscal ? `<div class="kv-row" data-testid="budget-territorial-fiscal"><span>Conquest &amp; Occupation Daily Impact</span><strong style="color:${terrFiscal.dailyNetTerritorialSM >= 0 ? 'var(--emerald)' : '#e27b7e'}">${terrFiscal.dailyNetTerritorialSM >= 0 ? '+' : ''}${terrFiscal.dailyNetTerritorialSM} SM/d · -${terrFiscal.dailyOccupationGrainT.toFixed(2)} t/d (${terrFiscal.extraCededOwned} ceded · ${terrFiscal.occupiedHoldings} occupied)</strong></div>` : ''}
        <div class="kv-row"><span>Baseline 30-Day Granary</span><strong style="color:${forecast.projectedGrain30d < 500 ? '#e27b7e' : 'var(--emerald)'}">${forecast.projectedGrain30d.toLocaleString()} t (${forecast.netDailyGrainT >= 0 ? '+' : ''}${forecast.netDailyGrainT} t/day)</strong></div>
        ${adv ? `<div class="kv-row" data-testid="budget-adverse-scenario"><span>Adverse Shock (Deep Winter + 45% Flow)</span><strong style="color:${adv.projectedGrain30d < 500 ? '#e27b7e' : 'var(--gold)'}">${adv.projectedGrain30d.toLocaleString()} t (${adv.daysUntilGrainDeficit === null ? 'Holds 30d+' : `${adv.daysUntilGrainDeficit}d runway`})</strong></div>` : ''}
        <div class="kv-row"><span>Domain Granary Burn / Harvest</span><strong>${forecast.daysUntilGrainDeficit === null ? 'Self-Sustaining' : `${forecast.daysUntilGrainDeficit} days left`} (Burn ${forecast.grossDailyGrainBurnT} t/d · Harvest ${forecast.localDailyHarvestT} t/d)</strong></div>
        <div class="kv-row" data-testid="budget-military-accounting"><span>Military Rations Boundary</span><strong>Carried ${forecast.fieldMilitaryBurnDailyT ?? 0} t/d (${forecast.carriedMilitaryGrainT ?? 0} t pack) · Depot ${forecast.depotMilitaryResupplyT ?? 0} t/d</strong></div>
        ${forecast.assumptions?.note ? `<p style="margin:6px 0 0;font-size:11px;line-height:1.45;color:var(--ink-muted)" data-testid="budget-forecast-assumptions">${guidanceLevel === 'guided' ? '<strong>How to read this:</strong> ' : ''}${esc(forecast.assumptions.note)}${guidanceLevel === 'guided' ? ' Compare Baseline against Adverse Shock before winter snows shut the passes.' : ''}</p>` : ''}
      </div>
      <div class="drawer-section">
        <h3>Garamov Silver Mark (SM) Treasury</h3>
        <div class="kv-row"><span>Cash Reserve</span><strong style="color:var(--gold-bright)">${Math.round(eco.treasurySM).toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Representative Annual Receipts</span><strong>${eco.annualReceiptsSM.toLocaleString()} SM (${(eco.weeklyReceiptsSM || Math.round(eco.annualReceiptsSM / 52)).toLocaleString()} SM/wk)</strong></div>
        <div class="kv-row"><span>Trade Corridor Revenue Integrity</span><strong style="color:${tradeFlowPct < 80 ? '#e27b7e' : 'var(--emerald)'}">${tradeFlowPct}%${domainPol ? ` · Solvency ${domainPol.treasurySolvency}%` : ''}</strong></div>
        <div class="kv-row"><span>Reservist Workforce Penalty</span><strong style="color:${laborPenaltyPct > 0 ? '#e27b7e' : 'var(--emerald)'}">${laborPenaltyPct > 0 ? `-${laborPenaltyPct.toFixed(1)}% Mine/Quarry/Mill Output (-${weeklyLaborLossSM.toLocaleString()} SM/wk · ${reservistsCalled.toLocaleString()} mobilized)` : '0.0% (Full Mine, Quarry & Mill Workforce)'}</strong></div>
        <div class="kv-row"><span>Representative Annual Spending</span><strong>${eco.annualSpendingSM.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Annual Balance</span><strong style="color:${annualNet >= 0 ? 'var(--emerald)' : '#e27b7e'}">${annualNet >= 0 ? '+' : ''}${annualNet.toLocaleString()} SM/yr</strong></div>
        <div class="kv-row"><span>Hearth & Land Assessment</span><strong>${eco.taxRatePct}% (Standard 8–12%)</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="set-tax" data-rate="8">Low Tax (8%)</button>
          <button type="button" class="cmd-btn gold" data-action="set-tax" data-rate="10">Compact Standard (10%)</button>
          <button type="button" class="cmd-btn" data-action="set-tax" data-rate="12">High Levy (12%)</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Annual Expenditure Ledger</h3>
        <div class="kv-row"><span>Black Banner Pay & Family Compact (includes Academy campus upkeep)</span><strong>${eco.spendingBreakdown.blackBanner.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Blackthorne Academy candidate instruction</span><strong>${Number(eco.annualAcademyTrainingSM || 0).toLocaleString()} SM / yr (${Number(eco.academyTrainingWeeklySM || 0).toLocaleString()} SM / wk)</strong></div>
        <div class="kv-row"><span>Domain Wardens & 7 Fort Garrisons</span><strong>${eco.spendingBreakdown.domainForces.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Roads, Bridges & 9 Mines</span><strong>${eco.spendingBreakdown.roadsMines.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Grain Imports & Winter Reserves</span><strong>${eco.spendingBreakdown.importsReserves.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Civil Courts, Relief & Archives</span><strong>${(eco.spendingBreakdown.civilCourts + eco.spendingBreakdown.archivesDiplomacy).toLocaleString()} SM</strong></div>
      </div>
    `;
  }

  if (drawerId === 'production') {
    return `
      <div class="drawer-hero-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.locations.blackthorneKeep))}" alt="Blackthorne Keep Mines & Works" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>9 Surveyed Mines, 2 Quarries & 36 Grounded Commodities</strong>
          <small>Ironvale Steelworks · Deepvein Silver · High Crag Granite</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>9 Mines & 2 Quarries (Surveyed Assets)</h3>
        ${DOMAIN_SURVEY_REGISTRY.mines.map(m => `
          <div class="kv-row"><span>${esc(m.name)} (${esc(m.output)})</span><strong>${esc(m.status)}</strong></div>
        `).join('')}
      </div>
      <div class="drawer-section" data-testid="production-market-baskets">
        <h3>8 Actively Simulated Regional Market Baskets</h3>
        ${eco.marketBaskets ? `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;font-size:11.5px">
            ${Object.values(eco.marketBaskets).map(b => {
              const primaryDriver = Array.isArray(b.drivers) && b.drivers.length ? b.drivers[0] : 'Balanced seasonal supply';
              const sparkCol = b.changePct > 10 ? '#e27b7e' : b.changePct < -3 ? '#5ab884' : '#d4b36e';
              return `
              <div style="padding:6px 7px;background:#1b140e;border:1px solid rgba(212,179,110,0.22);border-radius:4px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><strong>${esc(b.label)}</strong><span class="tabular" style="color:var(--gold-bright)">${b.spotPrice} SM</span></div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:2px">
                  <small style="color:${b.changePct > 10 ? '#e27b7e' : 'var(--ink-muted)'}">Δ ${b.changePct >= 0 ? '+' : ''}${b.changePct}% · Sup ${b.supplyIndex}%</small>
                  ${renderBasketSparklineSVG(b.history, sparkCol)}
                </div>
                <small style="display:block;margin-top:2px;font-size:10.5px;color:var(--ink-muted);opacity:0.9">${esc(primaryDriver)}</small>
              </div>
              `;
            }).join('')}
          </div>
        ` : ''}
        <h3>36 Grounded Commodities (Live Market Prices)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px">
          ${[...COMMODITIES.raw.slice(0, 10), ...COMMODITIES.crafted.slice(0, 10)].map(c => `
            <div style="padding:5px 7px;background:#1b140e;border:1px solid rgba(255,255,255,0.06);border-radius:4px;display:flex;justify-content:space-between">
              <span>${esc(c.name)}</span>
              <strong class="tabular">${eco.prices[c.id]} SM</strong>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  if (drawerId === 'trade') {
    const routes = s.livingRealm?.tradeRoutes || [];
    const strainedSettlements = Object.values(s.livingRealm?.settlementStates || {})
      .filter(st => st.scarcityLevel >= 25 || st.unrest >= 30)
      .sort((a, b) => (b.scarcityLevel + b.unrest) - (a.scarcityLevel + a.unrest))
      .slice(0, 5);
    return `
      <div class="drawer-hero-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.locations.goldmere))}" alt="Goldmere — The Granary of Power" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>Goldmere Grain Exchange & Frostgate Yard</strong>
          <small>Annual Domain Grain Need: 5,800 – 6,800 t · Open-Season Capacity: ${eco.roadCartCapacityDay} carts/day</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Winter Granary & Frostgate Exchange Yard</h3>
        ${(() => {
          const fc = compute30DayForecast(eco, log, Boolean(s.weather?.isWinter), computeTerritorialFiscalImpact(s, 'garamov_domain'), s.academy);
          const warn = computeSupplyWarningTier(eco, log, Boolean(s.weather?.isWinter));
          const warnColors = {
            nominal: { border: 'rgba(87,178,120,0.38)', bg: '#0c1614', text: '#8ed3a8', label: 'NOMINAL SUPPLY RUNWAY' },
            advisory_14d: { border: 'rgba(212,179,110,0.65)', bg: '#18140c', text: '#f0cf88', label: '14-DAY SUPPLY ADVISORY' },
            alert_5d: { border: 'rgba(214,95,95,0.75)', bg: '#1d1012', text: '#f09496', label: '5-DAY CRITICAL SUPPLY ALERT' },
            attrition_0d: { border: '#e25a5e', bg: '#261013', text: '#ff9fa2', label: '0-DAY GRANARY EXHAUSTION — ACTIVE ATTRITION' }
          };
          const wc = warnColors[warn.tier] || warnColors.nominal;
          const roadOk = fc.corridorFlowPct >= 65;
          const spaceLeft = Math.max(0, Math.round(eco.grainCapacityT - eco.grainStoresT));
          const pendingT = Math.round(eco.pendingGrainImportsT || 0);
          const grainRoutes = routes.filter(r => r.criticalForDomain || (Array.isArray(r.nodes) && (r.nodes.includes('goldmere') || r.nodes.includes('frostgate'))));
          const allGrainBlocked = grainRoutes.length > 0 && grainRoutes.every(r => r.status === 'blockaded' || (r.currentFlowRatio ?? 1) <= 0.15);
          const est350Cost = Math.round((allGrainBlocked ? 120 : 350) * eco.marketHistory.goldmereGrainPrice * (allGrainBlocked ? 1.65 : 1));
          return `
            <div style="padding:8px 9px;margin-bottom:8px;background:${wc.bg};border:1px solid ${wc.border};border-radius:5px;font-size:11.5px" data-testid="supply-warning-banner" data-tier="${esc(warn.tier)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                <strong style="color:${wc.text};font-size:10.5px;text-transform:uppercase;letter-spacing:0.04em">${esc(wc.label)}</strong>
                <span class="tabular" style="font-size:11px;color:${wc.text}">Fodder ${warn.fodderDaysRemaining}d · Flow ${warn.corridorFlowPct}%</span>
              </div>
              ${warn.reasons.length
                ? `<ul style="margin:0 0 6px;padding-left:15px;color:#e8dfc8;font-size:11px">${warn.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`
                : `<div style="font-size:11px;color:var(--ink-muted);margin-bottom:6px">Granaries, fodder, baggage carts, and Frostgate corridors operating within safe winter margins.</div>`
              }
              <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
                <button type="button" class="cmd-btn gold" style="font-size:11px;padding:4px 8px" data-action="emergency-grain" data-mode="frostgate_exchange">Frostgate Exchange Charter (+240 t)</button>
                <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 8px" data-action="emergency-grain" data-mode="elsbeth_barge">Elsbeth River Barge (+450 t)</button>
                <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 8px" data-action="emergency-grain" data-mode="winter_herd_culling">Winter Herd Culling (+160 t)</button>
              </div>
            </div>
            <div style="padding:7px 8px;margin-bottom:8px;background:#16100b;border:1px solid ${allGrainBlocked ? '#a14348' : 'rgba(212,179,110,0.28)'};border-radius:4px;font-size:11px" data-testid="supply-chain-custody">
              <strong style="display:block;color:var(--gold);font-size:10px;text-transform:uppercase;margin-bottom:3px">Supply Chain-of-Custody</strong>
              Treasury ${(eco.treasurySM || 0) >= 6000 ? '✓' : '⚠'} → Carts ${fc.effectiveCartsDay}/day → Corridors ${fc.corridorFlowPct}% ${roadOk ? '✓' : '⚠ Strained'} → Granary Space ${spaceLeft.toLocaleString()} t free${pendingT > 0 ? ` · <strong>${pendingT.toLocaleString()} t in transit</strong>` : ''}
              ${allGrainBlocked ? `<div style="margin-top:4px;color:#e27b7e"><strong>Blockade Tariff Active:</strong> All critical grain corridors are disrupted; convoys are capped at 120 t/order at 1.65× smuggler tariff.</div>` : ''}
            </div>
            <div class="kv-row"><span>Domain Granary Stores / Capacity</span><strong>${Math.round(eco.grainStoresT).toLocaleString()} / ${eco.grainCapacityT.toLocaleString()} t</strong></div>
            <div class="kv-row"><span>Pending Grain Convoys in Transit</span><strong style="color:${pendingT > 0 ? 'var(--gold-bright)' : 'var(--ink-muted)'}">${pendingT.toLocaleString()} t</strong></div>
            <div class="kv-row"><span>Black Banner Carried Field Pack</span><strong>${Number(bb.carriedGrainT || 0).toFixed(1)} t (separate from Domain granary)</strong></div>
            <div class="kv-row"><span>Annual Domain Grain Need</span><strong>5,800 – 6,800 t</strong></div>
            <div class="kv-row"><span>Fodder Stores (Herds & Mounts)</span><strong>${Math.round(eco.fodderStoresT).toLocaleString()} t</strong></div>
            <div class="kv-row"><span>Goldmere Grain Spot Price</span><strong>${eco.marketHistory.goldmereGrainPrice} SM / t</strong></div>
            <div class="kv-row"><span>Ironvale Smelted Steel Price</span><strong>${eco.marketHistory.ironvaleSteelPrice} SM / t</strong></div>
            <div class="kv-row"><span>Open-Season Road Throughput</span><strong>${eco.roadCartCapacityDay} carts/day (${fc.effectiveCartsDay} effective today)</strong></div>
            <div class="action-row">
              <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">${allGrainBlocked ? `Smuggle 120 t Grain (${est350Cost.toLocaleString()} SM)` : `Import 350 t Grain (${est350Cost.toLocaleString()} SM)`}</button>
              <button type="button" class="cmd-btn" data-action="import-grain" data-tonnes="700">${allGrainBlocked ? 'Emergency 120 t Bypass' : 'Emergency 700 t Convoy'}</button>
            </div>
            <div style="margin-top:6px">
              ${renderDecisionForecastHTML(buildDecisionForecastPreview({
                title: 'Grain Convoy Projected Consequence',
                costSM: est350Cost,
                distanceKm: 220,
                affectedActors: ['Goldmere Granary Exchange', 'Frostgate Weighbridge', 'Domain Winter Reserves'],
                delayedRisk: allGrainBlocked
                  ? 'Corridor blockade forces 1.65× smuggler tariff and reduced 120 t cap until roads clear.'
                  : 'Convoys travel physically across Frostgate roads; winter snow reduces cart capacity.'
              }, sim))}
            </div>
            <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border-hairline)" data-testid="convoy-charter-desk">
              <strong style="display:block;font-size:11px;color:var(--gold);margin-bottom:6px">Dispatch Domain Merchant Convoys (Live ProvinceGraph Profit)</strong>
              <div class="action-row" style="margin:0;gap:6px;flex-wrap:wrap">
                ${Object.values(CONVOY_CHARTER_TARGETS).map(ct => {
                  const cp = previewTradeConvoy(eco, ct.id, s, null);
                  return `<button type="button" class="cmd-btn" style="font-size:11px;padding:4px 8px" data-action="dispatch-convoy" data-target="${esc(ct.id)}" ${cp.ok ? '' : 'disabled'} title="${esc(cp.reason || `Escort ${ct.bondSM} SM -> ~${cp.rewardSM} SM`)}">${esc(ct.name.split(' ')[0])} Convoy (${ct.bondSM} → ~${cp.ok ? cp.rewardSM : ct.baseYieldSM} SM)</button>`;
                }).join('')}
              </div>
            </div>
          `;
        })()}
      </div>
      ${routes.length ? `
        <div class="drawer-section">
          <h3>Continental Trade Corridors (ProvinceGraph Flow)</h3>
          ${routes.map(r => `
            <div style="padding:7px 8px;background:#1b140e;border:1px solid ${r.status === 'blockaded' || r.status === 'disrupted' ? '#a14348' : 'var(--border-hairline)'};border-radius:4px;margin-bottom:6px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="font-size:12px;color:var(--gold-bright)">${esc(r.name)}</strong>
                <span class="tabular" style="font-size:11px;color:${r.status === 'open' ? 'var(--emerald)' : r.status === 'strained' ? 'var(--gold)' : '#e27b7e'}">${esc(r.status.toUpperCase())} · ${Math.round(r.currentFlowRatio * 100)}%</span>
              </div>
              <small style="display:block;color:var(--ink-muted);margin-top:2px">${r.disruptionReason ? esc(r.disruptionReason) : 'Clear caravan relays'}${r.pricePressurePct > 0 ? ` · +${r.pricePressurePct}% price pressure` : ''}</small>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${strainedSettlements.length ? `
        <div class="drawer-section">
          <h3>Regional Scarcity &amp; Unrest Hotspots</h3>
          ${strainedSettlements.map(st => `
            <div class="kv-row">
              <span>${esc(st.name)}${st.underSiege ? ' (BESIEGED)' : ''}</span>
              <strong style="color:${st.unrest >= 45 || st.scarcityLevel >= 40 ? '#e27b7e' : 'var(--gold)'}">Scarcity ${st.scarcityLevel}% · Unrest ${st.unrest}%</strong>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;
  }

  if (drawerId === 'construction') {
    return `
      <div class="drawer-section">
        <h3>Active Construction Queue (${eco.constructionQueue.length})</h3>
        ${eco.constructionQueue.length
          ? eco.constructionQueue.map(q => `<div class="kv-row"><span>${esc(q.name)}</span><strong>${q.daysRemaining}d left</strong></div>`).join('')
          : '<p style="margin:0;font-size:12px;color:var(--ink-muted)">No active charters under construction.</p>'}
      </div>
      <div class="drawer-section" data-testid="frontier-engineering-works">
        <h3>Frontier Engineering &amp; Surveyed Watchworks</h3>
        <div class="kv-row"><span>Greybridge Western Arch Crossing</span><strong style="color:${s.politics?.greybridgeRepaired ? 'var(--emerald)' : 'var(--gold)'}">${s.politics?.greybridgeRepaired ? 'Reinforced (+8% Trade Flow)' : 'Needs Oak & Stone Reinforcement'}</strong></div>
        <div class="kv-row"><span>Fortified Watch Stations (7 Surveyed Sectors)</span><strong>${Number(s.politics?.watchStationsFortified || 0)} / 31 Stations</strong></div>
        <div class="action-row" style="margin-top:6px;gap:6px;flex-wrap:wrap">
          <button type="button" class="cmd-btn gold" data-action="repair-greybridge" ${s.politics?.greybridgeRepaired ? 'disabled' : ''}>${s.politics?.greybridgeRepaired ? 'Greybridge Reinforced ✓' : 'Repair Greybridge (1,400 SM)'}</button>
          <button type="button" class="cmd-btn" data-action="fortify-watch-station">Fortify Watch Station (850 SM)</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Domain Works & Charter Projects</h3>
        ${BUILDING_CATALOG.map(b => {
          const done = eco.buildingsCompleted.includes(b.name);
          const queued = eco.constructionQueue.some(q => q.id === b.id);
          return `
            <div style="padding:9px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:7px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <strong style="font-size:13px;color:var(--gold-bright)">${esc(b.name)}</strong>
                <span class="tabular" style="font-size:12px">${b.costSM.toLocaleString()} SM · ${b.buildDays}d</span>
              </div>
              <small style="display:block;color:var(--ink-muted);margin:3px 0 7px">${esc(b.effect)}</small>
              ${done
                ? '<small style="color:var(--emerald)">Completed & Operational</small>'
                : queued
                  ? '<small style="color:var(--gold)">Under Construction</small>'
                  : `<button type="button" class="cmd-btn gold" data-action="queue-building" data-id="${b.id}">Commission Work</button>`
              }
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  if (drawerId === 'diplomacy') {
    const votes = sim.getElectorSupportCount();
    const challengers = CANON_CHARACTERS.filter(c => c.challengerOrder).sort((a, b) => a.challengerOrder - b.challengerOrder);
    const claimantsAndPeers = [
      'edric_aldricson', 'roderic_vael', 'maerwynn_solmere', 'tomas_veyr', 'elenora_valemont',
      'edwyn_marr', 'corvin_hale', 'mirena_vaust', 'maeron_dusk', 'othric_pell', 'edrin_vale', 'severic_nhal',
      'dragomir_vukovic', 'tumar_bek', 'renna_vale', 'jorin_vass', 'mina_pell', 'sela_fen',
      'amara_garam', 'nadir_varkhan', 'seraphine_varkhan', 'severan_korr', 'vaelora_varkhan',
      'orren_thornhart', 'saran_temur', 'eira_hald', 'mirelle_ashcombe', 'veyra_sorn',
      'vhalzareth', 'pale_marshal'
    ].map(id => CANON_CHARACTERS.find(c => c.id === id)).filter(Boolean);

    const domainPol = s.livingRealm?.polityPolitics?.garamov_domain || null;
    const valedornPol = s.livingRealm?.polityPolitics?.valedorn || null;
    const activePacts = (s.livingRealm?.diplomaticPacts || []).filter(p => p.status === 'active').slice(0, 6);

    return `
      <div class="drawer-hero-banner">
        <img src="${esc(formatArtUrl(EXTENDED_ART_ASSETS.greatGathering))}" alt="The Great Gathering of Crowns" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>The High Throne of Valedorn (${votes} / 4 Electors)</strong>
          <small>Four of Seven Elector Votes Confer Constitutional Recognition</small>
        </div>
      </div>
      <div class="drawer-section" data-testid="diplomacy-high-throne-banner">
        <div class="heraldry-header-strip">
          ${renderHeraldicBannerHTML('valedorn', { size: 'lg' })}
          <div style="min-width:0;flex:1">
            <h3 style="margin:0 0 4px">Valedorn Crownlands — The High Throne</h3>
            <p style="margin:0;font-size:12px;color:var(--ink-muted)">Continental seat of the Seven Electors. Four of seven elector votes confer formal High Throne recognition.</p>
          </div>
        </div>
      </div>
      <div class="drawer-section" data-testid="diplomacy-polities-banners">
        <h3>Continental Powers &amp; Diplomatic Standing (13 Polities)</h3>
        <div class="heraldry-polity-strip">
          ${POLITIES.map(pol => {
            const rel = s.livingRealm?.polityPolitics?.[pol.id];
            return `
              <button type="button" class="heraldry-polity-tile" data-action="focus-polity" data-id="${esc(pol.id)}" title="${esc(pol.name)}">
                ${renderHeraldicBannerHTML(pol.id, { size: 'sm' })}
                <span class="heraldry-polity-tile-meta">
                  <strong>${esc(pol.shortName)}</strong>
                  <small>${rel ? `Legit ${rel.legitimacy}%` : esc(pol.tier.replace(/_/g, ' '))}</small>
                </span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div class="drawer-section" data-testid="diplomacy-wars-and-peace">
        <h3>Active Wars, Courier Peace Offers &amp; Truces</h3>
        ${(() => {
          const activeWars = s.livingRealm?.activeWars || [];
          const pendingOffers = (s.livingRealm?.pendingPeaceOffers || []).filter(o => o.status === 'pending');
          const activeTruces = (s.livingRealm?.activeTruces || []).filter(t => t.status === 'active');
          const foreignPolities = POLITIES.filter(p => p.id !== 'garamov_domain');
          const alliedPolityIds = [...new Set(
            (s.livingRealm?.diplomaticPacts || [])
              .filter(p => p.status === 'active' && ['alliance', 'defensive_pact', 'mutual_mountain_defence'].includes(p.type) && Array.isArray(p.parties) && p.parties.includes('garamov_domain'))
              .flatMap(p => p.parties)
              .filter(pid => pid !== 'garamov_domain')
          )];
          return `
            ${pendingOffers.length ? pendingOffers.map(of => `
              <div style="padding:9px 10px;background:#22190e;border:1px solid var(--gold);border-radius:5px;margin-bottom:7px" data-testid="ai-peace-offer-card" data-offer-id="${esc(of.id)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <strong style="color:var(--gold-bright);font-size:12px">✉ Sealed Peace Offer — ${esc(of.offeringPolityName)}</strong>
                  <span style="font-size:10.5px;color:var(--ink-muted)">Arrived Day ${of.arrivedDay}</span>
                </div>
                <p style="margin:4px 0 7px;font-size:11.5px;color:var(--ink)">${esc(of.summary)}</p>
                <div class="action-row" style="gap:6px;flex-wrap:wrap">
                  <button type="button" class="cmd-btn gold" style="font-size:11px;padding:4px 9px" data-action="accept-peace-offer" data-offer-id="${esc(of.id)}">Accept Terms</button>
                  <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 9px" data-action="open-peace-conference" data-war-id="${esc(of.warId)}">Counter-Offer</button>
                  <button type="button" class="cmd-btn danger" style="font-size:11px;padding:4px 9px" data-action="reject-peace-offer" data-offer-id="${esc(of.id)}">Decline</button>
                </div>
              </div>
            `).join('') : ''}
            ${activeWars.length ? activeWars.map(w => {
              const callableAllies = alliedPolityIds.filter(aid => !w.attackers.includes(aid) && !w.defenders.includes(aid));
              return `
                <div style="padding:8px 10px;background:#1e1312;border:1px solid rgba(214,95,95,0.55);border-radius:5px;margin-bottom:6px" data-testid="active-war-card" data-war-id="${esc(w.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                    <strong style="color:#f4b098;font-size:12px">⚔ ${esc(w.name)}</strong>
                    <span class="tabular" style="font-size:11px;color:var(--gold-bright)">War Score ${w.warScore >= 0 ? '+' : ''}${w.warScore}%</span>
                  </div>
                  <small style="display:block;color:var(--ink-muted);margin:3px 0 6px">Casus Belli: ${esc(w.casusBelliLabel)} · Occupied Holdings: ${(w.occupiedHoldings || []).length} · Started Day ${w.startedDay}</small>
                  <div class="action-row" style="gap:6px;flex-wrap:wrap">
                    <button type="button" class="cmd-btn gold" style="font-size:11px;padding:4px 9px" data-action="open-peace-conference" data-war-id="${esc(w.id)}">Open Peace Conference</button>
                    ${callableAllies.map(aid => {
                      const ap = POLITIES.find(x => x.id === aid);
                      return `<button type="button" class="cmd-btn" style="font-size:11px;padding:4px 9px" data-action="call-ally-to-war" data-war-id="${esc(w.id)}" data-ally-id="${esc(aid)}">Call ${esc(ap?.shortName || aid)} to Arms</button>`;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('') : '<p style="margin:0 0 8px;font-size:11.5px;color:var(--ink-muted)">No active declared wars. Issue a lawful written Casus Belli below or from any foreign stronghold dossier.</p>'}
            ${activeTruces.length ? `
              <div style="margin-bottom:8px">
                ${activeTruces.map(tr => `<div class="kv-row" style="font-size:11px"><span>Sworn Truce (${esc(tr.parties.join(' ↔ '))})</span><strong class="tabular">Holds until Day ${tr.expiresDay}</strong></div>`).join('')}
              </div>
            ` : ''}
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:7px 8px;background:#150f0a;border:1px solid var(--border-hairline);border-radius:5px">
              <select id="declareWarPolitySelect" aria-label="Target polity for war declaration" style="background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;padding:4px 6px;font-size:11px;flex:1;min-width:130px">
                ${foreignPolities.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
              </select>
              <select id="declareWarCbSelect" aria-label="Casus Belli" style="background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;padding:4px 6px;font-size:11px;flex:1;min-width:140px">
                ${(() => {
                  const firstTargetId = foreignPolities[0]?.id || 'garam';
                  const validCbs = Object.values(CASUS_BELLI_CATALOG).filter(cb =>
                    firstTargetId === 'hollow_crown' ? true : cb.id !== 'hollow_crown_suppression'
                  );
                  const defaultCbId = firstTargetId === 'hollow_crown' ? 'hollow_crown_suppression' : 'border_claim';
                  return validCbs.map(cb => `<option value="${esc(cb.id)}"${cb.id === defaultCbId ? ' selected' : ''}>${esc(cb.label)}</option>`).join('');
                })()}
              </select>
              <button type="button" class="cmd-btn danger" style="font-size:11px;padding:4px 9px" data-action="declare-war-form" data-testid="btn-declare-war-form">Declare Formal War</button>
            </div>
          `;
        })()}
      </div>
      <div class="drawer-section" data-testid="diplomacy-feudal-succession">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <h3 style="margin:0">Feudal Hierarchy &amp; Sovereign Succession Ledger</h3>
          <button type="button" class="cmd-btn gold" style="font-size:10.5px;padding:3px 8px" data-action="confirm-regency-writ" data-testid="btn-confirm-regency-writ">Seal Regency Writ (Aliya)</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${POLITIES.map(pol => {
            const pp = s.livingRealm?.polityPolitics?.[pol.id];
            const heirChar = pp?.heirId ? CANON_CHARACTERS.find(c => c.id === pp.heirId) : null;
            const liegePol = pp?.liegePolityId ? POLITIES.find(x => x.id === pp.liegePolityId) : null;
            const canSponsor = pol.id !== 'garamov_domain' && (pp?.successionRisk === 'elevated' || pp?.successionRisk === 'critical');
            const isPlayerVassal = pp?.liegePolityId === 'garamov_domain';
            const tributeTier = pp?.vassalCharter?.tributeTier || 'standard';
            return `
              <div class="kv-row" style="font-size:11px;padding:4px 6px;background:#16100a;border-radius:4px;gap:6px;align-items:center;flex-wrap:wrap">
                <span><strong>${esc(pol.shortName)}</strong> · ${esc(pp?.rulerName || pol.name)}</span>
                <span style="display:inline-flex;align-items:center;gap:6px;color:var(--ink-muted);flex-wrap:wrap">
                  <span>Heir: ${esc(heirChar?.name || 'Succession Council')} · ${liegePol ? `<strong style="color:var(--gold-bright)">Vassal of ${esc(liegePol.shortName)}</strong>` : 'Independent'}</span>
                  ${isPlayerVassal ? `
                    <span data-testid="vassal-charter-controls" style="display:inline-flex;gap:3px">
                      <button type="button" class="cmd-btn ${tributeTier === 'low' ? 'gold' : ''}" style="font-size:9.5px;padding:1px 5px" data-action="update-vassal-charter" data-polity-id="${esc(pol.id)}" data-tier="low" title="Low Tribute (35 SM/day · +Loyalty)">Low</button>
                      <button type="button" class="cmd-btn ${tributeTier === 'standard' ? 'gold' : ''}" style="font-size:9.5px;padding:1px 5px" data-action="update-vassal-charter" data-polity-id="${esc(pol.id)}" data-tier="standard" title="Standard Tribute (65 SM/day)">Std</button>
                      <button type="button" class="cmd-btn ${tributeTier === 'high' ? 'gold' : ''}" style="font-size:9.5px;padding:1px 5px" data-action="update-vassal-charter" data-polity-id="${esc(pol.id)}" data-tier="high" title="Heavy Tribute (95 SM/day · -Loyalty)">High</button>
                    </span>
                  ` : ''}
                  ${canSponsor ? `<button type="button" class="cmd-btn" style="font-size:10px;padding:2px 6px" data-action="sponsor-succession-claimant" data-polity-id="${esc(pol.id)}" title="Spend 600 SM to back a lawful succession settlement in ${esc(pol.shortName)}">Sponsor Claimant (600 SM)</button>` : ''}
                </span>
              </div>
            `;
          }).join('')}
        </div>
        ${(() => {
          const lrSeats = s.livingRealm?.settlementStates || {};
          const rebelTargets = Object.entries(lrSeats)
            .filter(([, st]) => st && (isRebelOccupation(st.occupation) || (st.ownerPolityId === 'garamov_domain' && (st.unrest ?? 0) >= 45)))
            .slice(0, 4);
          const foreignClaimTargets = CANON_SETTLEMENTS.filter(c => {
            const st = lrSeats[c.id];
            const owner = st?.ownerPolityId || c.polityId;
            return owner !== 'garamov_domain' && !(st?.claims || []).includes('garamov_domain');
          }).slice(0, 18);
          return `
            ${rebelTargets.length ? `
              <div style="margin-top:8px;padding:7px 8px;background:#201112;border:1px solid rgba(214,95,95,0.45);border-radius:5px" data-testid="diplomacy-rebellion-suppression">
                <strong style="display:block;font-size:11px;color:#f4b098;margin-bottom:4px">! Active Insurrection &amp; Frontier Unrest Suppression</strong>
                ${rebelTargets.map(([sid, st]) => {
                  const sObj = CANON_SETTLEMENTS.find(x => x.id === sid);
                  const isSeized = isRebelOccupation(st.occupation);
                  const rebelLabel = st.occupation?.rebelName || (st.occupation?.occupierPolityId === 'hollow_crown' ? 'Hollow Crown Rebels' : 'Insurgents');
                  return `
                    <div class="kv-row" style="font-size:11px;margin:3px 0;align-items:center">
                      <span><strong>${esc(sObj?.name || sid)}</strong> · ${isSeized ? `Seized by ${esc(rebelLabel)}` : `Unrest ${Math.round(st.unrest ?? 0)}%`}</span>
                      <button type="button" class="cmd-btn danger" style="font-size:10px;padding:2px 7px" data-action="suppress-rebellion" data-location="${esc(sid)}">Suppress (260 SM)</button>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : ''}
            ${foreignClaimTargets.length ? `
              <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px;background:#150f0a;border:1px solid var(--border-hairline);border-radius:5px" data-testid="diplomacy-claim-form">
                <select id="registerClaimSettlementSelect" aria-label="Holding for Chancery claim" style="background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;padding:4px 6px;font-size:11px;flex:1;min-width:160px">
                  ${foreignClaimTargets.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(POLITIES.find(p => p.id === (lrSeats[c.id]?.ownerPolityId || c.polityId))?.shortName || c.polityId)})</option>`).join('')}
                </select>
                <button type="button" class="cmd-btn gold" style="font-size:10.5px;padding:4px 8px" data-action="register-claim-form">Register Claim (350 SM)</button>
              </div>
            ` : ''}
          `;
        })()}
      </div>
      ${domainPol ? `
        <div class="drawer-section">
          <h3>Sovereign Legitimacy, Conspiracy &amp; Active Diplomatic Pacts</h3>
          <div class="kv-row"><span>Domain Legitimacy / Vassal Loyalty</span><strong style="color:${domainPol.legitimacy >= 70 ? 'var(--emerald)' : '#e27b7e'}">${domainPol.legitimacy}% · ${domainPol.vassalLoyaltyAvg}%</strong></div>
          <div class="kv-row"><span>Domain Conspiracy Pressure / Risk</span><strong style="color:${domainPol.successionRisk === 'critical' ? '#e27b7e' : domainPol.successionRisk === 'elevated' ? 'var(--gold)' : 'var(--emerald)'}">${domainPol.conspiracyPressure}% (${esc(domainPol.successionRisk.toUpperCase())})</strong></div>
          ${valedornPol ? `<div class="kv-row"><span>Valedorn Interregnum Stability</span><strong style="color:${valedornPol.successionRisk === 'low' ? 'var(--ink)' : '#e27b7e'}">Legitimacy ${valedornPol.legitimacy}% · Conspiracy ${valedornPol.conspiracyPressure}% (${esc(valedornPol.successionRisk.toUpperCase())})</strong></div>` : ''}
          ${activePacts.length ? `
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:5px">
              ${activePacts.map(p => `
                <div style="padding:6px 8px;background:#1b140e;border:1px solid ${p.type === 'war' || p.type === 'trade_embargo' || p.type === 'secret_conspiracy' ? '#a14348' : 'var(--border-hairline)'};border-radius:4px">
                  <div style="display:flex;justify-content:space-between;font-size:11px">
                    <strong style="color:var(--gold-bright)">${esc(p.type.replace(/_/g, ' ').toUpperCase())}</strong>
                    <span style="color:var(--ink-muted)">${esc(p.parties.join(' ↔ '))}</span>
                  </div>
                  <small style="display:block;color:var(--ink-muted);margin-top:2px">${esc(p.terms)}</small>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      ` : ''}
      <div class="drawer-section">
        <h3>The Seven Electors of the High Throne (${votes} / 4 Needed)</h3>
        <img class="drawer-section-banner" src="${esc(formatArtUrl(ART_ASSETS.factions.sevenElectors))}" alt="The Seven Electors of the High Throne" referrerPolicy="no-referrer">
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Four of Seven Elector votes confer formal Recognition at Valedorn. Electors are distinct from the seven imperial rulers.</p>
        <div style="padding:7px 9px;margin-bottom:8px;background:#150f0a;border:1px solid rgba(212,179,110,0.28);border-radius:5px;font-size:11.5px" data-testid="elector-path-forecast">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <strong style="color:var(--gold)">Path to 4/7 High Throne Recognition</strong>
            <span class="tabular" style="color:${votes >= 4 ? 'var(--emerald)' : 'var(--gold-bright)'}">${votes} / 4 Authenticated · Domain Legitimacy ${Math.round(s.livingRealm?.polityPolitics?.garamov_domain?.legitimacy ?? 84)}%</span>
          </div>
          <small style="color:var(--ink-muted)">Requires Elector Support ≥ 70% AND Domain Legitimacy ≥ 70%. Convoys, Grain Charters &amp; Embassies swing hesitant seats.</small>
          <div class="action-row" style="margin-top:6px;gap:6px;flex-wrap:wrap">
            <button type="button" class="cmd-btn gold" style="font-size:11px;padding:4px 9px" data-action="open-great-gathering">${esc(t('ui.summit.convene', null, 'Convene Great Gathering Roll-Call (7 Electors)'))}</button>
            <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 9px" data-action="open-treaty-drafter">${esc(t('ui.treaty.draft', null, 'Draft Multi-Clause Treaty'))}</button>
          </div>
        </div>
        ${(() => {
          const institutionalQuorum = computeAllElectorBreakdowns(s);
          const instById = new Map(institutionalQuorum.electors.map(item => [item.id, item]));
          return s.politics.electors.map(e => {
          const electorChar = CANON_CHARACTERS.find(c => c.id === e.characterId);
          const electorPolityId = electorChar?.polityId || 'valedorn';
          const breakdown = computeElectorDecisionBreakdown(s, e.id);
          const inst = instById.get(e.id);
          const supportPct = Math.max(0, Math.min(100, Math.round(inst?.support ?? e.eldarSupport ?? 0)));
          const legitOk = (inst?.domainLegitimacy ?? 75) >= (inst?.legitimacyGate ?? 70);
          const recLever = inst?.topBlockers?.length
            ? (e.id === 'goldmere_elector' || e.id === 'ironvale_elector' ? 'grain_charter' : (e.id === 'northern_marches' || e.id === 'western_houses' ? 'pact' : 'embassy'))
            : 'embassy';
          return `
          <div style="padding:8px;background:#1b140e;border:1px solid ${inst?.isPledged ? 'rgba(87,178,120,0.45)' : 'var(--border-hairline)'};border-radius:5px;margin-bottom:6px" data-testid="elector-institutional-card" data-elector-id="${esc(e.id)}">
            <div style="display:flex;align-items:center;gap:9px;margin-bottom:6px">
              ${electorChar ? `<div class="portrait-list-thumb">${getCharacterPortraitMarkup(electorChar, 'portrait-thumb')}</div>` : ''}
              <div style="flex:1;min-width:0">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <strong style="font-size:12px;color:var(--gold-bright)">${esc(e.name)}</strong>
                  <span class="tabular" style="font-size:11px;color:${e.leaning === 'eldar_garamov' ? 'var(--emerald)' : 'var(--ink-muted)'}">
                    ${breakdown ? esc(breakdown.currentLeaning) : esc(e.leaning.replace(/_/g, ' '))} (${supportPct}%${breakdown && breakdown.pointsToFlip > 0 ? ` · needs +${breakdown.pointsToFlip}%` : ''})
                  </span>
                </div>
                <small style="display:block;color:var(--ink-muted)">${esc(e.holder)}</small>
                ${inst ? `<span style="display:inline-block;margin-top:3px;padding:1px 6px;border-radius:3px;background:rgba(212,179,110,0.12);border:1px solid rgba(212,179,110,0.28);color:var(--gold-bright);font-size:10px">${esc(inst.priorityDomain)}</span>` : ''}
              </div>
              ${renderHeraldicBannerHTML(electorPolityId, { size: 'sm' })}
            </div>
            ${inst ? `
              <div style="margin-bottom:6px;padding:5px 7px;background:#140f0a;border:1px solid rgba(255,255,255,0.06);border-radius:4px;font-size:10.5px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
                  <span style="color:var(--ink-muted)">Seal Support Threshold</span>
                  <strong class="tabular" style="color:${supportPct >= 70 ? 'var(--emerald)' : 'var(--gold-bright)'}">${supportPct} / 70 · Legitimacy ${legitOk ? '✓' : '🔒 <70'}</strong>
                </div>
                <div style="height:5px;background:#2a2016;border-radius:3px;overflow:hidden;margin-bottom:5px">
                  <div style="height:100%;width:${Math.min(100, Math.round((supportPct / 70) * 100))}%;background:${supportPct >= 70 ? '#57b278' : '#d4b36e'}"></div>
                </div>
                ${inst.topBlockers.length
                  ? `<div style="color:#e69b8a;line-height:1.35"><strong>Why Not Pledged:</strong> ${inst.topBlockers.map(b => esc(b)).join(' · ')}</div>`
                  : `<div style="color:#8ed3a8"><strong>Authenticated Alignment:</strong> Seal criteria satisfied for the Great Gathering roll call.</div>`
                }
              </div>
            ` : ''}
            ${breakdown ? `
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 8px;font-size:10.5px;color:var(--ink-muted);padding:5px 6px;margin-bottom:6px;background:#150f0a;border-radius:4px">
                ${breakdown.factors.map(f => `<div style="display:flex;justify-content:space-between"><span>${esc(f.label)}</span><strong class="tabular" style="color:var(--ink)">${f.score}/${f.max}</strong></div>`).join('')}
                <div style="grid-column:1/-1;display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.06);padding-top:3px;margin-top:2px">
                  <span>Private Leaning: ${esc(String(breakdown.privatePreference || 'undecided').replace(/_/g, ' '))}</span>
                  <strong style="color:${breakdown.authenticatedBallot ? 'var(--emerald)' : 'var(--gold)'}">${breakdown.authenticatedBallot ? 'Authenticated Ballot Ready' : breakdown.formalCommitment ? 'Pledged (Needs >=70% Legitimacy)' : 'Unauthenticated'}</strong>
                </div>
              </div>
            ` : ''}
            <div class="action-row" style="margin-top:0;gap:5px;flex-wrap:wrap">
              <button type="button" class="cmd-btn ${recLever === 'embassy' ? 'gold' : ''}" data-action="court-elector" data-id="${e.id}" data-lever="embassy">Embassy (1,200 SM · +10)</button>
              <button type="button" class="cmd-btn ${recLever === 'grain_charter' ? 'gold' : ''}" data-action="court-elector" data-id="${e.id}" data-lever="grain_charter">Grain Charter (-80 t · +6)</button>
              <button type="button" class="cmd-btn ${recLever === 'pact' ? 'gold' : ''}" data-action="court-elector" data-id="${e.id}" data-lever="pact">Security Pact (850 SM · +7)</button>
              <button type="button" class="cmd-btn gold" data-action="open-parley" data-id="${e.characterId}">Parley</button>
            </div>
          </div>`;
        }).join('');
        })()}
      </div>
      <div class="drawer-section">
        <h3>Valedorn Court, Claimants &amp; Continental Figures</h3>
        <img class="drawer-section-banner" src="${esc(formatArtUrl(ART_ASSETS.factions.otherClaimants))}" alt="Five Claims, One Throne" referrerPolicy="no-referrer">
        <div style="display:flex;flex-direction:column;gap:6px;max-height:300px;overflow-y:auto;padding-right:2px">
          ${claimantsAndPeers.map(ch => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:4px">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <div class="portrait-list-thumb">
                  ${getCharacterPortraitMarkup(ch, 'portrait-thumb')}
                </div>
                <div style="min-width:0">
                  <strong style="display:block;font-size:12px;color:var(--gold-bright)">${esc(ch.name)}</strong>
                  <small style="display:block;font-size:10px;color:var(--ink-muted)">${esc(ch.title)}</small>
                </div>
              </div>
              <button type="button" class="cmd-btn" data-action="open-parley" data-id="${ch.id}">Parley</button>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>The Seven Challengers of the Empires (Card #6)</h3>
        <img class="drawer-section-banner" src="${esc(formatArtUrl(ART_ASSETS.factions.sevenChallengers))}" alt="The Seven Challengers" referrerPolicy="no-referrer">
        <div style="display:flex;flex-direction:column;gap:6px">
          ${challengers.map(ch => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:4px">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <div class="portrait-list-thumb">
                  ${getCharacterPortraitMarkup(ch, 'portrait-thumb')}
                </div>
                <div style="min-width:0">
                  <strong style="display:block;font-size:12px;color:var(--gold-bright)">#${ch.challengerOrder}. ${esc(ch.name)}</strong>
                  <small style="display:block;font-size:10px;color:var(--ink-muted)">${esc(ch.title)}</small>
                </div>
              </div>
              <button type="button" class="cmd-btn" data-action="open-parley" data-id="${ch.id}">Parley</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  if (drawerId === 'intrigue') {
    return `
      <div class="drawer-hero-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.locations.hollowCrown))}" alt="Vhalzareth's Hollow Crown Citadel" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>Espionage, Ciphers & Whispering Wastes Watch</strong>
          <small>Blackthorne Cipher Ring & Pre-Imperial Surveillance</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Espionage, Ciphers & Leverage Hooks</h3>
        ${s.roguery.spyNetworks.map(n => `
          <div style="padding:8px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:7px">
            <div class="kv-row"><span>${esc(n.name)}</span><strong>${n.strength}%</strong></div>
            <button type="button" class="cmd-btn" data-action="spy-op" data-id="${n.targetId}">Expand Cipher Ring (800 SM)</button>
          </div>
        `).join('')}
      </div>
      <div class="drawer-section" data-testid="intrigue-odran-anomalies">
        <h3>Odran Voss Counter-Intelligence &amp; Cipher Anomalies</h3>
        ${(() => {
          const anomalies = (s.intelligence?.anomalies || []).filter(a => a.detectedByOdran && a.status !== 'resolved');
          if (!anomalies.length) {
            return `<p style="margin:0;font-size:12px;color:var(--ink-muted)">Odran Voss's Upper Keep watch reports no unsealed cipher anomalies currently pending intervention.</p>`;
          }
          return anomalies.map(a => `
            <div style="padding:8px;background:#1b140e;border:1px solid #a14348;border-radius:5px;margin-bottom:7px">
              <div class="kv-row"><span>${esc(a.cipherHash)} · Day ${a.day}</span><strong style="color:#e27b7e">${esc(a.routeHint)}</strong></div>
              <small style="display:block;color:var(--ink-muted);margin:4px 0 7px">${esc(a.summary)}</small>
              <div class="action-row" style="margin-top:0">
                <button type="button" class="cmd-btn gold" data-action="resolve-anomaly" data-id="${esc(a.id)}" data-decision="confront_privately">Confront Cassian</button>
                <button type="button" class="cmd-btn" data-action="resolve-anomaly" data-id="${esc(a.id)}" data-decision="turn_disinfo">Turn Channel (+18 Intel)</button>
                <button type="button" class="cmd-btn" data-action="resolve-anomaly" data-id="${esc(a.id)}" data-decision="seal_archives">Seal Keep Vault</button>
              </div>
            </div>
          `).join('');
        })()}
      </div>
      <div class="drawer-section" data-testid="odran-counter-intel-desk">
        <h3>Odran Voss Reconnaissance, Counter-Intelligence &amp; Hooks</h3>
        <div class="action-row" style="margin-top:0;margin-bottom:8px;flex-wrap:wrap;gap:6px">
          <button type="button" class="cmd-btn gold" data-action="run-cipher-sweep">Cipher Sweep (450 SM · -6 Conspiracy)</button>
          <button type="button" class="cmd-btn" data-action="dispatch-scout-recon" data-target="valedorn_city">Scout Recon: Valedorn (180 SM)</button>
          <button type="button" class="cmd-btn" data-action="plant-false-intel" data-polity="valedorn">Plant Deceptive Dispatch (280 SM)</button>
        </div>
        ${Object.values(s.intelligence?.verifiedRecon || {}).slice(0, 3).map(rc => `
          <div class="timer-item"><strong>✓ CONFIRMED RECON: ${esc(rc.locationName)} (Day ${rc.verifiedDay})</strong><small>${esc(rc.doctrineNote)} · Est. Garrison ${Number(rc.garrisonEstimate || 0).toLocaleString()}</small></div>
        `).join('')}
        ${(s.intelligence?.deceptionOps || []).slice(0, 2).map(op => `
          <div class="timer-item"><strong>🎭 DECEPTION OP (Day ${op.day}): ${esc(op.label)}</strong><small>Canary channel active · Corroborates Case Board leak evidence.</small></div>
        `).join('')}
        ${s.roguery.hooks.map(h => `
          <div class="timer-item"><strong>${esc(h.target)} (${esc(h.strength)} Hook)</strong><small>${esc(h.detail)}</small></div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'academy') {
    const academy = s.academy || {};
    const candidates = Array.isArray(academy.candidates) ? academy.candidates : [];
    const activeCount = candidates.filter(c => ['training', 'ready_for_exam'].includes(c.status)).length;
    const trainedCount = candidates.filter(c => c.status === 'training').length;
    const bbState = log.blackBanner || {};
    const vacancyCount = Math.max(0, Number(bbState.permanentDeaths || 0));
    const weeklyCost = Number(academy.recruitment?.weeklyMaintenanceSM ?? 45)
      + trainedCount * Number(academy.recruitment?.weeklyCostPerCandidateSM ?? 2);
    const candidateStatus = status => ({
      training: 'IN TRAINING',
      suspended: 'TRAINING PAUSED',
      ready_for_exam: 'READY FOR EXAMINATION',
      qualified: 'QUALIFIED · OATH PENDING',
      oath_sworn: 'OATH SWORN · AWAITING VACANCY',
      sworn: 'SWORN BLACK BANNER',
      withdrawn: 'WITHDRAWN'
    }[status] || String(status || 'UNKNOWN').toUpperCase());
    return `
      <div class="drawer-hero-banner" data-testid="blackthorne-academy-hero">
        <div class="drawer-hero-caption">
          <strong>THE BLACKTHORNE ACADEMY OF ARMS AND SERVICE</strong>
          <small>Blackthorne Ward · The Black Banner Academy · The Garamov Domain’s principal military school</small>
        </div>
      </div>
      <div class="drawer-section" data-testid="academy-headmaster">
        <div class="heraldry-header-strip">
          <div style="width:42px;height:42px;display:grid;place-items:center;border:1px solid var(--gold);border-radius:50%;color:var(--gold-bright);font-size:24px;flex-shrink:0">⚒</div>
          <div style="min-width:0;flex:1">
            <h3 style="margin:0 0 4px">Master Edran Thalen — The Last Measure</h3>
            <p style="margin:0;font-size:12px;color:var(--ink-muted)">Age 56 · First Preceptor · Keeper of the Seven Courts · Principal martial instructor</p>
          </div>
        </div>
        <p style="margin:9px 0 6px;font-size:13px;line-height:1.55">A patient, exacting teacher who began with poor coordination, modest endurance and awkward weapon handling. He rebuilt his own technique through observation and deliberate correction, then developed an individual method for diagnosing what prevents each student from improving. He commands no Banner company and cannot override the established military chain.</p>
        <blockquote style="margin:8px 0 0;padding:9px 12px;border-left:3px solid var(--gold);background:rgba(184,145,74,.08);font-family:var(--font-serif);font-style:italic">“A weak beginning is a fact. Remaining weak because nobody taught you properly is a failure of instruction.”</blockquote>
      </div>
      <div class="drawer-section" data-testid="academy-strength-and-qualification">
        <h3>The Black Standard — Qualification and Establishment</h3>
        <div class="kv-row"><span>Opening certified graduates</span><strong>1,000 sworn · already qualified at Campaign Day 1</strong></div>
        <div class="kv-row"><span>Current sworn strength</span><strong>${Number(bbState.totalSworn || 1000).toLocaleString()} / 1,000</strong></div>
        <div class="kv-row"><span>Permanent vacancies</span><strong style="color:${vacancyCount ? '#e27b7e' : 'var(--emerald)'}">${vacancyCount}</strong></div>
        <div class="kv-row"><span>Qualification threshold</span><strong style="color:var(--gold-bright)">Every combat skill ≥ ${BLACK_BANNER_QUALIFICATION_FLOOR}/100</strong></div>
        <div class="kv-row"><span>Current candidates</span><strong>${activeCount} / ${Number(academy.recruitment?.maxConcurrentCandidates || 80)} supervised places</strong></div>
        <div class="kv-row"><span>Instructor establishment</span><strong>10 senior court · 20 assistant · 4 specialist</strong></div>
        <small style="display:block;color:var(--ink-muted);font-size:11px;margin-top:4px">Edran directs the method and final standards. Unnamed faculty posts provide individual instruction at a ratio of 1 senior mentor per 8 candidates and 1 assistant instructor per 4; no additional named commander is created.</small>
        <p style="margin:8px 0 0;font-size:11px;color:var(--ink-muted)">No averaging, honorary admission or temporary modifier. Passing the combat floor is separate from conduct review, the voluntary Founding Oath and induction into a verified vacancy. The Brotherhood remains 1,000 sworn maximum: 800 field billets and 200 central cadre. The 700 Domain security personnel are separate.</p>
      </div>
      <div class="drawer-section" data-testid="academy-enrolment">
        <h3>Enrol a Domain Volunteer</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Enrolment is available from the sovereign seat. Edran records a true initial assessment; starting ability never blocks an opportunity to train. Instruction advances on the weekly simulation pulse and requires funding.</p>
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">
          <input id="academyRecruitName" type="text" maxlength="64" autocomplete="off" placeholder="Recruit’s full name" aria-label="Recruit full name" style="flex:1;min-width:160px;padding:9px 10px;background:#17110c;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px">
          <button type="button" class="cmd-btn gold" data-action="academy-enroll">Enrol Candidate</button>
        </div>
        <div class="kv-row" style="margin-top:8px"><span>Total weekly operating cost at current load</span><strong>${weeklyCost.toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>New treasury charge for candidate instruction</span><strong>${(trainedCount * Number(academy.recruitment?.weeklyCostPerCandidateSM ?? 2)).toLocaleString()} SM / week</strong></div>
        <div class="kv-row"><span>Academy training expenditure to date</span><strong>${Number(academy.totalTrainingExpenditureSM || 0).toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Total Academy operating cost recorded</span><strong>${Number(academy.totalOperatingExpenditureSM || 0).toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Available treasury</span><strong>${Number(eco.treasurySM || 0).toLocaleString()} SM</strong></div>
        <small style="display:block;color:var(--ink-muted);font-size:11px;margin-top:5px">The ${Number(academy.recruitment?.weeklyMaintenanceSM ?? 45)} SM campus upkeep is included in the existing Black Banner operating allocation and is not deducted twice. Each actively training candidate adds ${Number(academy.recruitment?.weeklyCostPerCandidateSM ?? 2)} SM per week to the Domain budget. Underfunded instruction pauses without progress.</small>
      </div>
      <div class="drawer-section" data-testid="academy-seven-measures">
        <h3>The Seven Measures</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
          ${ACADEMY_MEASURES.map(measure => `
            <div style="padding:8px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:4px">
              <strong style="font-size:11px;color:var(--gold-bright)">${esc(measure.name)}</strong>
              <small style="display:block;margin-top:4px;color:var(--ink-muted);line-height:1.4">${esc(measure.purpose)}</small>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="drawer-section" data-testid="academy-facilities">
        <h3>The Academy Campus — Blackthorne Ward</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
          ${ACADEMY_FACILITIES.map(facility => `
            <div style="padding:8px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:4px">
              <div style="display:flex;justify-content:space-between;gap:5px"><strong style="font-size:11px;color:var(--gold-bright)">${esc(facility.name)}</strong><small style="color:var(--emerald)">Operational</small></div>
              <small style="display:block;margin-top:4px;color:var(--ink-muted);line-height:1.4">${esc(facility.purpose)}</small>
            </div>
          `).join('')}
        </div>
        <small style="display:block;margin-top:7px;color:var(--ink-muted)">These facilities are parts of Blackthorne Ward, not new settlements or additional fortifications on the Domain survey.</small>
      </div>
      <div class="drawer-section" data-testid="academy-candidate-register">
        <h3>Candidate Register (${candidates.length})</h3>
        ${candidates.length ? candidates.map(candidate => {
          const measure = ACADEMY_MEASURES[Number(candidate.measureIndex || 0)];
          const skillEntries = ACADEMY_COMBAT_SKILLS.map(skill => ({
            ...skill,
            score: Math.max(0, Math.min(100, Number(candidate.skills?.[skill.id] || 0)))
          }));
          const passedCount = skillEntries.filter(skill => skill.score >= BLACK_BANNER_QUALIFICATION_FLOOR).length;
          const progress = Math.round((passedCount / ACADEMY_COMBAT_SKILLS.length) * 100);
          const actions = candidate.status === 'training'
            ? `<button type="button" class="cmd-btn" data-action="academy-training-toggle" data-id="${esc(candidate.id)}" data-active="false">Pause Training</button>`
            : candidate.status === 'suspended'
              ? `<button type="button" class="cmd-btn" data-action="academy-training-toggle" data-id="${esc(candidate.id)}" data-active="true">Resume Training</button>`
              : candidate.status === 'ready_for_exam'
                ? candidate.conductRecord?.reviewed !== true
                  ? `<button type="button" class="cmd-btn gold" data-action="academy-conduct-review" data-id="${esc(candidate.id)}">Conduct Integrity &amp; Judgment Review</button>`
                  : candidate.conductRecord?.reviewStatus === 'passed'
                    ? `<button type="button" class="cmd-btn gold" data-action="academy-examine" data-id="${esc(candidate.id)}">Conduct Black Standard Examination</button>`
                    : '<small style="color:#e27b7e">Conduct review not cleared. The candidate is ineligible for the Founding Oath.</small>'
                : candidate.status === 'qualified'
                  ? `<button type="button" class="cmd-btn gold" data-action="academy-swear" data-id="${esc(candidate.id)}">Swear Founding Oath</button>`
                  : candidate.status === 'oath_sworn'
                    ? `<button type="button" class="cmd-btn gold" data-action="academy-induct" data-id="${esc(candidate.id)}" ${vacancyCount < 1 ? 'disabled title="No permanent vacancy is available"' : ''}>Induct into Sworn Roll</button>`
                    : '';
          return `
            <div style="padding:11px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:9px" data-candidate-id="${esc(candidate.id)}">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:start">
                <div><strong style="color:var(--gold-bright);font-size:13px">${esc(candidate.name)}</strong><small style="display:block;color:var(--ink-muted);font-size:10px">${esc(candidate.id)} · ${esc(candidate.origin || 'Garamov Domain volunteer')}</small></div>
                <span style="font-size:10px;color:${candidate.status === 'sworn' ? 'var(--emerald)' : 'var(--gold)'};text-align:right">${esc(candidateStatus(candidate.status))}</span>
              </div>
              <div class="kv-row" style="margin-top:7px"><span>Current Measure</span><strong>${esc(measure?.name || (candidate.status === 'sworn' ? 'Graduate' : 'Black Standard Examination'))}</strong></div>
              <div class="kv-row"><span>Weeks of instruction</span><strong>${Number(candidate.trainingWeeks || 0)} · ${passedCount}/12 skills at 91+</strong></div>
              <div style="height:7px;background:#090705;border-radius:8px;overflow:hidden;margin:7px 0"><div style="height:100%;width:${progress}%;background:${progress === 100 ? 'var(--emerald)' : 'var(--gold)'}"></div></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 10px">
                ${skillEntries.map(skill => `
                  <div style="display:flex;justify-content:space-between;gap:5px;font-size:10px;border-bottom:1px solid rgba(255,255,255,.05);padding:3px 0">
                    <span style="color:var(--ink-muted)">${esc(skill.name)}</span>
                    <strong class="tabular" style="color:${skill.score >= BLACK_BANNER_QUALIFICATION_FLOOR ? 'var(--emerald)' : 'var(--ink)'}">${skill.score.toFixed(1)}</strong>
                  </div>
                `).join('')}
              </div>
              <div class="action-row" style="margin-top:9px">${actions}</div>
              ${candidate.examination?.passed ? '<small style="display:block;color:var(--emerald);margin-top:5px">Independent examination passed · conduct review cleared.</small>' : ''}
              ${candidate.conductRecord?.reviewed ? `<small style="display:block;color:${candidate.conductRecord.reviewStatus === 'passed' ? 'var(--emerald)' : '#e27b7e'};margin-top:5px">Independent conduct review: ${esc(candidate.conductRecord.reviewStatus)} · Day ${Number(candidate.conductRecord.reviewDay || 0)} · Edran Thalen + Independent Standards Examiner.</small>` : ''}
              ${candidate.oathAccepted ? '<small style="display:block;color:var(--gold-bright);margin-top:5px">Founding Oath accepted voluntarily.</small>' : ''}
            </div>
          `;
        }).join('') : '<p style="margin:0;color:var(--ink-muted);font-size:12px">No new candidates are enrolled. The 1,000 sworn members at Campaign Day 1 remain recorded as previously certified Academy graduates.</p>'}
      </div>
      <div class="drawer-section" data-testid="academy-graduate-roll">
        <h3>Hall of the Black Standard — Graduate Register</h3>
        <div class="kv-row"><span>Historical opening graduates</span><strong>1,000 (individual names not reconstructed)</strong></div>
        <div class="kv-row"><span>Newly inducted graduates</span><strong>${(academy.graduates || []).length}</strong></div>
        ${(academy.graduates || []).slice(0, 12).map(graduate => `<div class="timer-item"><strong>${esc(graduate.name)}</strong><small>Inducted Day ${Number(graduate.day || 0)} · twelve disciplines ≥ 91 · oath recorded</small></div>`).join('')}
      </div>
    `;
  }

  if (drawerId === 'military') {
    const laborPenaltyPct = Number(eco.activeLaborPenaltyPct || 0);
    const weeklyLaborLossSM = Number(eco.weeklyLaborLossSM || 0);
    const maxSafeDays = s.weather?.isWinter ? 18 : 30;
    const fieldDays = Math.max(log.playerParty.continuousFieldDays || 0, log.playerParty.daysWithoutSupply || 0);
    const cedricLev = s.livingRealm?.polityPolitics?.garamov_domain?.commanderLeverage?.cedric_ravenshield ?? 46;
    const btManpower = s.livingRealm?.settlementStates?.blackthorne_keep?.manpowerPool ?? 1900;
    const supplyIntact = log.playerParty.supplyLineIntact !== false;
    return `
      <div class="drawer-hero-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.factions.blackBanner))}" alt="The Black Banner" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>The Black Banner (1,000 Sworn Brotherhood)</strong>
          <small>200 Central Cadre Ready Day 1 · 800 Field Billets via Timed Muster</small>
        </div>
      </div>
      <div class="drawer-section" data-testid="military-black-banner-heraldry">
        <div class="heraldry-header-strip">
          ${renderHeraldicBannerHTML('black_banner', { size: 'lg' })}
          <div style="min-width:0;flex:1">
            <h3 style="margin:0 0 4px">Standard of the Black Banner</h3>
            <p style="margin:0;font-size:12px;color:var(--ink-muted)">Independent sworn military brotherhood under Grand Duke Eldar Garamov (5×160 field billets + 200 central cadre). Distinct from the Garam Empire and Domain permanent wardens.</p>
          </div>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Black Banner Mobilization, Supply Line &amp; Command Leverage</h3>
        <div class="kv-row"><span>Active Mobilized Strength</span><strong style="color:var(--gold-bright)">${bb.mobilizedStrength} / ${bb.totalSworn} (200 central cadre · ${bb.fieldBillets} field)</strong></div>
        <div class="kv-row"><span>Readiness Status</span><strong>${bb.musterHoursRemaining > 0 ? `${bb.musterStage} (${bb.musterHoursRemaining}h left → ${bb.targetMuster})` : bb.musterStage}</strong></div>
        <div class="kv-row"><span>Supply Line Reachability</span><strong style="color:${supplyIntact ? 'var(--emerald)' : '#e27b7e'}">${supplyIntact ? 'INTACT (Connected to Domain Depot)' : 'SEVERED (Attrition & Morale Risk)'}</strong></div>
        <div class="kv-row"><span>Second-in-Command Leverage (Cedric)</span><strong style="color:${cedricLev >= 64 ? 'var(--gold-bright)' : 'var(--ink)'}">${cedricLev}% Political Leverage · Reserve Pool ${btManpower.toLocaleString()}</strong></div>
        <div class="kv-row"><span>Campaign Mounts / Carts</span><strong>${bb.mounts} horses · ${bb.baggageCarts} carts</strong></div>
        <div class="kv-row"><span>Field Rations / Fodder</span><strong>${bb.carriedGrainT.toFixed(1)} t · ${bb.carriedFodderT.toFixed(1)} t</strong></div>
        <div class="kv-row"><span>Morale / Infirmary Wounded</span><strong>${bb.morale}% · ${bb.wounded} wounded</strong></div>
        <div class="kv-row"><span>Permanent Vacancies / Academy Inductions</span><strong style="color:${(bb.permanentDeaths || 0) > 0 ? '#e27b7e' : 'var(--emerald)'}">${bb.permanentDeaths || 0} open · ${bb.replacementsInductedTotal || 0} inducted</strong></div>
        <small style="display:block;color:var(--ink-muted);font-size:11px;margin:-2px 0 8px">A vacancy is restored only by an Academy graduate who passes all twelve independent 91/100 combat thresholds, the conduct review and the Founding Oath. No automatic replacement timer exists.</small>
        <div class="kv-row"><span>Continuous Field March (Without Depot)</span><strong style="color:${fieldDays > maxSafeDays ? '#e27b7e' : 'var(--ink)'}">${fieldDays} / ${maxSafeDays} safe days${fieldDays > maxSafeDays ? ' (Attrition Active!)' : ''}</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="open-academy">Open Blackthorne Academy · 91+ Qualification</button>
        </div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="muster-banner" data-tier="24h">24h Vanguard (420)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="72h">72h Force (650)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="7d">7d Full Field (800)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="stand_down">Stand Down (200 Cadre)</button>
          <button type="button" class="cmd-btn" data-action="interdict-supply" data-target="valedorn_city" title="Dispatch Black Banner outriders to sever hostile supply corridors (-220 SM)">Interdict Supply Corridor (220 SM)</button>
        </div>
        <div style="margin-top:8px">
          ${renderDecisionForecastHTML(buildDecisionForecastPreview({
            title: 'Black Banner Muster Forecast',
            requirements: `Sworn Cadre (${bb.mobilizedStrength} / ${bb.totalSworn}) · Supply Line ${supplyIntact ? 'Intact' : 'Severed'}`,
            affectedActors: ['Black Banner Brotherhood', 'Domain Mines & Mills', 'Frontier Deterrence'],
            etaDays: 1,
            delayedRisk: laborPenaltyPct > 0
              ? `Current reservist call-up reduces weekly mine/mill output by ${laborPenaltyPct}% (-${weeklyLaborLossSM.toLocaleString()} SM/wk) and raises winter grain draw.`
              : 'Raising 420–800 arms increases grain burn and pulls sworn reservists off Domain mines until stand-down.'
          }, sim))}
        </div>
        ${(() => {
          const activeSiegeList = Object.values(log.activeSieges || {}).filter(sg => sg && sg.active);
          const captivesHeld = Number(log.captivesHeld || 0);
          return `
            ${activeSiegeList.length ? `
              <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border-hairline)" data-testid="operational-siege-theatre">
                <strong style="display:block;font-size:11px;color:var(--gold);margin-bottom:6px">Operational Siege Theatre (${activeSiegeList.length} Active)</strong>
                ${activeSiegeList.map(sg => `
                  <div class="timer-item" style="margin-bottom:6px">
                    <strong>${esc(sg.settlementName)} — Day ${sg.daysElapsed} · Walls ${sg.wallIntegrityPct}% · Granary ${sg.defenderGranaryDays}d · Morale ${sg.defenderMoralePct}%</strong>
                    <div class="action-row" style="margin:6px 0 0;gap:5px;flex-wrap:wrap">
                      <button type="button" class="cmd-btn" style="font-size:10.5px;padding:3px 7px" data-action="siege-op" data-id="${esc(sg.settlementId)}" data-op="tighten_investment">Tighten Investment (250 SM)</button>
                      <button type="button" class="cmd-btn" style="font-size:10.5px;padding:3px 7px" data-action="siege-op" data-id="${esc(sg.settlementId)}" data-op="intercept_relief">Intercept Relief (320 SM)</button>
                      <button type="button" class="cmd-btn gold" style="font-size:10.5px;padding:3px 7px" data-action="siege-op" data-id="${esc(sg.settlementId)}" data-op="negotiate_surrender">Offer Surrender Terms</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            ${captivesHeld > 0 ? `
              <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border-hairline)" data-testid="captive-jurisprudence-desk">
                <strong style="display:block;font-size:11px;color:var(--gold-bright);margin-bottom:6px">Captive Jurisprudence Tribunal (${captivesHeld} Prisoner${captivesHeld === 1 ? '' : 's'} Held)</strong>
                <div style="margin-bottom:6px">
                  ${renderDecisionForecastHTML(buildDecisionForecastPreview({
                    title: 'Captive Jurisprudence Forecast',
                    requirements: `Eldar Garamov Sovereign Seal · ${captivesHeld} Detained Combatant${captivesHeld === 1 ? '' : 's'}`,
                    affectedActors: ['Rival Polity Courts', 'Electoral Houses', 'Black Banner Discipline'],
                    etaDays: 0,
                    delayedRisk: 'Parole strengthens honourable standing (+Legitimacy/Trust), Ransom replenishes Silver Marks, while Sovereign Law Trial deters raiders but hardens rival vendettas.'
                  }, sim))}
                </div>
                <div class="action-row" style="margin:0;gap:5px;flex-wrap:wrap">
                  <button type="button" class="cmd-btn gold" style="font-size:10.5px;padding:4px 8px" data-action="adjudicate-captives" data-ruling="parole_under_oath">Parole Under Oath (+Honour)</button>
                  <button type="button" class="cmd-btn" style="font-size:10.5px;padding:4px 8px" data-action="adjudicate-captives" data-ruling="ransom">Ransom Under Seal (+SM)</button>
                  <button type="button" class="cmd-btn danger" style="font-size:10.5px;padding:4px 8px" data-action="adjudicate-captives" data-ruling="sovereign_law_trial">Trial Under Sovereign Law</button>
                </div>
              </div>
            ` : ''}
          `;
        })()}
      </div>
      ${(() => {
        const playerPol = s.meta?.playerPolityId || 'garamov_domain';
        const polName = (pid) => POLITIES.find(p => p.id === pid)?.name || String(pid || 'Independent').replace(/_/g, ' ');
        const allSets = [
          ...Object.values(s.livingRealm?.settlementStates || {}),
          ...Object.values(s.livingRealm?.generatedTerritorialOverrides || {})
        ];
        const tempOccupied = allSets.filter(st => st?.occupation && (st.occupation.occupierPolityId === playerPol || st.ownerPolityId === playerPol));
        const annexedHoldings = allSets.filter(st => {
          if (!st || st.ownerPolityId !== playerPol) return false;
          const canon = CANON_SETTLEMENTS.find(c => c.id === st.id);
          return canon ? canon.polityId !== playerPol : Boolean(st.annexedDay || st.cededByTreatyId);
        });
        const watchedIds = new Set(allSets.filter(st => st && (st.ownerPolityId === playerPol || st.controllerPolityId === playerPol || st.occupation?.occupierPolityId === playerPol)).map(st => st.id));
        const activeWarRivals = new Set(
          (s.livingRealm?.activeWars || [])
            .filter(w => w.status === 'active' && ((w.attackers || []).includes(playerPol) || (w.defenders || []).includes(playerPol)))
            .flatMap(w => [...(w.attackers || []), ...(w.defenders || [])])
            .filter(pid => pid !== playerPol)
        );
        const incomingHostiles = (s.parties || []).filter(p =>
          p && p.alive !== false && (p.kind === 'army' || p.kind === 'raider' || p.kind === 'patrol') &&
          p.polityId !== playerPol &&
          (activeWarRivals.has(p.polityId) || p.mission === 'recapture_holding' || p.mission === 'siege_march' || p.mission === 'raid') &&
          watchedIds.has(p.targetNodeId || p.destinationId)
        );
        return `
          <div class="drawer-section" data-testid="frontline-occupation-ledger">
            <h3>Frontline &amp; Occupation Ledger</h3>
            <div class="kv-row"><span>Temporarily Occupied (Pending Peace)</span><strong style="color:${tempOccupied.length ? 'var(--gold-bright)' : 'var(--ink-muted)'}">${tempOccupied.length} holding${tempOccupied.length === 1 ? '' : 's'}</strong></div>
            ${tempOccupied.length ? tempOccupied.map(st => {
              const isHeldByPlayer = st.occupation.occupierPolityId === playerPol;
              const garrison = Math.round(st.occupation.garrisonStrength ?? st.garrisonStrength ?? 0);
              const dailyGrain = (garrison * 0.0045).toFixed(2);
              const unrest = Math.round(st.unrest ?? st.occupation.resistance ?? 18);
              const locName = sim.graph?.getNode(st.id)?.name || st.name || st.id;
              return `
                <div class="timer-item" style="margin:6px 0;padding:6px 8px;border-left:2px solid ${isHeldByPlayer ? 'var(--gold)' : '#d96b6b'}">
                  <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
                    <strong>${esc(locName)} · ${isHeldByPlayer ? 'Held by Garamov' : `Occupied by ${esc(polName(st.occupation.occupierPolityId))}`}</strong>
                    <span class="tabular" style="font-size:11px;color:var(--ink-muted)">Garrison ${garrison} · Unrest ${unrest}% · ${dailyGrain} t/d grain</span>
                  </div>
                  <div class="action-row" style="margin:5px 0 0;gap:5px;flex-wrap:wrap">
                    <button type="button" class="cmd-btn" style="font-size:10.5px;padding:3px 7px" data-action="focus-node" data-id="${esc(st.id)}">Focus on Atlas</button>
                    ${st.occupation.warId ? `<button type="button" class="cmd-btn gold" style="font-size:10.5px;padding:3px 7px" data-action="open-peace-conference" data-war-id="${esc(st.occupation.warId)}">Peace Conference</button>` : ''}
                  </div>
                </div>
              `;
            }).join('') : '<small style="display:block;color:var(--ink-muted);margin:2px 0 8px">No holdings are currently under temporary wartime military occupation.</small>'}
            <div class="kv-row" style="margin-top:6px"><span>Legally Annexed / Ceded Frontier Seats</span><strong style="color:var(--emerald)">${annexedHoldings.length}</strong></div>
            ${annexedHoldings.length ? `
              <div style="font-size:11.5px;color:#d6e7d4;margin:4px 0 6px">
                ${annexedHoldings.map(st => esc(sim.graph?.getNode(st.id)?.name || st.name || st.id)).join(' · ')}
              </div>
            ` : '<small style="display:block;color:var(--ink-muted);margin:2px 0 6px">All current holdings remain within Day 1 De-Jure Garamov Domain boundaries.</small>'}
            <div class="kv-row" style="margin-top:6px"><span>Spotted Hostile Relief / Raid Columns</span><strong style="color:${incomingHostiles.length ? '#e27b7e' : 'var(--emerald)'}">${incomingHostiles.length}</strong></div>
            ${incomingHostiles.length ? incomingHostiles.slice(0, 5).map(p => {
              const targetName = sim.graph?.getNode(p.targetNodeId || p.destinationId)?.name || p.targetNodeId || 'Frontier';
              return `<div class="kv-row" style="font-size:11.5px"><span>${esc(p.name || polName(p.polityId))} → ${esc(targetName)}</span><strong class="tabular" style="color:#f4b098">${Math.round(p.troops || p.strength || 0)} troops</strong></div>`;
            }).join('') : '<small style="display:block;color:var(--ink-muted);margin-top:2px">Frontier watch stations report no hostile columns marching on Domain or occupied holdings.</small>'}
          </div>
        `;
      })()}
      <div class="drawer-section">
        <h3>Domain Permanent Security (Separate from Banner & Garam)</h3>
        <div class="kv-row"><span>Permanent Wardens & Fort Garrisons</span><strong>${log.domainForces.permanentSecurity}</strong></div>
        <div class="kv-row"><span>Emergency Reservists Called</span><strong>${log.domainForces.reservistsCalled} / ${log.domainForces.reservistsMax} (${log.domainForces.reservistDaysActive}d)</strong></div>
        <div class="kv-row"><span>Active Mine / Quarry / Mill Labor Penalty</span><strong style="color:${laborPenaltyPct > 0 ? '#e27b7e' : 'var(--emerald)'}">${laborPenaltyPct > 0 ? `-${laborPenaltyPct.toFixed(1)}% (-${weeklyLaborLossSM.toLocaleString()} SM/wk)` : '0.0% (No Labor Penalty)'}</strong></div>
        <small style="display:block;color:var(--ink-muted);margin:4px 0 6px">Pre-Action Cost Preview: 1,200 reservists ≈ -14.7% output (-151 SM/wk, +5.4 t/d grain) · 1,800 max ≈ -22.0% output (-226 SM/wk, +8.1 t/d grain).</small>
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="call-reservists" data-count="1200">Call 1,200 Reservists (-14.7%)</button>
          <button type="button" class="cmd-btn" data-action="call-reservists" data-count="1800">Call 1,800 Full Reserve (-22.0%)</button>
          <button type="button" class="cmd-btn" data-action="call-reservists" data-count="0">Dismiss Reservists</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Painted Pure-2D Tactical War-Table (1600 × 1000)</h3>
        <img class="drawer-section-banner" src="${esc(formatArtUrl(ART_ASSETS.factions.warCouncil))}" alt="The Black Banner War Council" referrerPolicy="no-referrer">
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Command organic 2D battlefields shaped by your current node's terrain, with micro-soldier ranks, parabolic volleys, Heraldic/NATO counters, and F1–F9 orders.</p>
        <div class="action-row" style="margin-bottom:6px">
          <button type="button" class="cmd-btn gold" data-action="launch-battle" data-location="${esc(log.playerParty.locationId || 'blackthorne_keep')}">Engage at Current Location (${esc(mapLocationToTacticalSpec(log.playerParty.locationId || 'blackthorne_keep').settlementName)})</button>
        </div>
        <div class="action-row">
          ${Object.values(SCENARIOS).map(sc => `
            <button type="button" class="cmd-btn" data-action="launch-battle" data-scenario="${sc.id}">${esc(sc.title.split('—')[0].trim())}</button>
          `).join('')}
        </div>
        <div class="action-row" style="margin-top:6px">
          <button type="button" class="cmd-btn gold" data-action="open-battle-replay" data-testid="btn-open-battle-replay">Post-Battle Tactical Replay on Map</button>
          <button type="button" class="cmd-btn" data-action="export-battle-log-txt" data-testid="btn-export-battle-log-txt">Export Battle Log (.txt)</button>
        </div>
      </div>
    `;
  }

  if (drawerId === 'character') {
    const m = s.morality;
    const unlockedSet = new Set(s.skills.unlockedNodes || []);
    const activeMods = computeActiveSkillModifiers(unlockedSet);
    const skillQuery = uiFilters.skillQuery || '';
    const skillDisc = uiFilters.skillDiscipline || 'all';
    const onlyCapstones = Boolean(uiFilters.onlyCapstones);
    const matchingNodes = searchMasteryNodes({
      query: skillQuery,
      disciplineId: skillDisc,
      onlyCapstones,
      unlockedSet
    }).slice(0, 40);

    return `
      <div class="drawer-section">
        <h3>Eldar Garamov — 4-Axis Morality & Sovereign Stress</h3>
        <div class="kv-row"><span>Public Epithet</span><strong style="color:var(--gold-bright)">${esc(sim.getPublicEpithet())}</strong></div>
        <div class="kv-row"><span>Honour / Chivalry</span><strong>${m.honour > 0 ? '+' : ''}${m.honour}</strong></div>
        <div class="kv-row"><span>Compact Legality</span><strong>${m.legality > 0 ? '+' : ''}${m.legality}</strong></div>
        <div class="kv-row"><span>Dread / Deterrence</span><strong>${m.dread > 0 ? '+' : ''}${m.dread}</strong></div>
        <div class="kv-row"><span>Mercy / Severity</span><strong>${m.mercy > 0 ? '+' : ''}${m.mercy}</strong></div>
        <div class="kv-row"><span>Campaign Stress</span><strong>${m.stress} / 100</strong></div>
        <div class="kv-row"><span>Available Mastery Points</span><strong style="color:var(--emerald)">${s.skills.skillPoints ?? 3} pts (${unlockedSet.size} / ${MASTERY_MATRIX_1000.length} Nodes Unlocked)</strong></div>
      </div>
      <div class="drawer-section">
        <h3>1,000-Node Grounded Mastery Matrix (10 × 10 × 10)</h3>
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <input id="skillSearchInput" type="search" value="${esc(skillQuery)}" placeholder="Search 1,000 skill nodes (e.g., shieldwall, frostgate, grain)…" aria-label="Search 1,000 mastery nodes" style="flex:1;padding:6px 8px;background:#150f0b;border:1px solid var(--border-hairline);border-radius:4px;font-size:12px">
          <button type="button" class="cmd-btn ${onlyCapstones ? 'gold' : ''}" data-action="toggle-skill-capstones">Capstones Only</button>
        </div>
        <div class="action-row" style="margin-top:0;margin-bottom:8px">
          <button type="button" class="cmd-btn ${skillDisc === 'all' ? 'gold' : ''}" data-action="filter-skills-disc" data-disc="all">All (1,000)</button>
          ${DISCIPLINE_BLUEPRINTS.map(d => `
            <button type="button" class="cmd-btn ${skillDisc === d.id ? 'gold' : ''}" data-action="filter-skills-disc" data-disc="${d.id}">${esc(d.name.split(' ')[0])}</button>
          `).join('')}
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto;padding-right:2px">
          ${matchingNodes.map(node => {
            const isUnlocked = unlockedSet.has(node.id);
            return `
              <div style="padding:7px 9px;background:#1b140e;border:1px solid ${isUnlocked ? 'var(--gold-bright)' : 'var(--border-hairline)'};border-radius:5px;display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div style="min-width:0">
                  <strong style="display:block;font-size:12px;color:${node.isCapstone ? 'var(--gold-bright)' : 'var(--ink)'}">
                    ${node.isCapstone ? '★ ' : ''}${esc(node.title)} <span class="tabular" style="font-size:10px;color:var(--ink-muted)">[${esc(node.id)}]</span>
                  </strong>
                  <small style="display:block;font-size:11px;color:var(--ink-muted)">${esc(node.disciplineName)} · ${esc(node.branchName)} · ${esc(node.effectLabel)}</small>
                </div>
                ${isUnlocked
                  ? '<span style="font-size:11px;color:var(--emerald);font-weight:700;flex-shrink:0">Unlocked</span>'
                  : `<button type="button" class="cmd-btn gold" data-action="unlock-skill-node" data-node="${node.id}">Unlock</button>`
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>Active Mastery Modifiers & 220 Action-Earned Traits</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:8px;font-size:11px">
          ${Object.entries(activeMods).slice(0, 6).map(([k, v]) => `
            <div style="padding:4px 6px;background:#1b140e;border:1px solid rgba(255,255,255,0.06);border-radius:4px;display:flex;justify-content:space-between">
              <span>${esc(k.replace(/_/g, ' '))}</span>
              <strong class="tabular" style="color:var(--gold-bright)">+${Number(v).toFixed(1)}</strong>
            </div>
          `).join('')}
        </div>
        ${s.skills.earnedTraits.map(t => `
          <div class="timer-item" style="margin-bottom:5px"><strong>${esc(t.name)} (Rank ${t.rank})</strong><small>${esc(t.effect)}</small></div>
        `).join('')}
        <small style="display:block;color:var(--ink-muted);font-size:11px;margin-top:4px">${EARNED_TRAITS_220.length} Rank I–V Earned Traits & ${COMPANY_VETERAN_HONOURS.length} Black Banner Company Honours tracked.</small>
      </div>
    `;
  }

  if (drawerId === 'inventory') {
    const activeId = log.equipment.activeOutfit;
    return `
      <div class="drawer-hero-banner">
        <img src="${esc(formatArtUrl(EXTENDED_ART_ASSETS.nightfallArmor))}" alt="Nightfall and the Black Warrant Armor" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>Nightfall &amp; The Black Warrant Armory</strong>
          <small>The Weapons and Armour of Grand Duke Eldar Garamov</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>3-Outfit Sovereign Paper-Doll Loadout</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Switch outfits for combat, royal courts (+15% Elector standing), or Night's Crown winter marches (-50% cold attrition).</p>
        ${Object.values(OUTFITS).map(o => `
          <div style="padding:10px;background:#1b140e;border:1px solid ${activeId === o.id ? 'var(--gold-bright)' : 'var(--border-hairline)'};border-radius:5px;margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="color:var(--gold-bright);font-size:13px">${esc(o.name)}</strong>
              <span class="tabular" style="font-size:12px">Condition ${Math.round(log.equipment.durability[o.id])}%</span>
            </div>
            <small style="display:block;color:var(--ink-muted);margin:4px 0 8px">${esc(o.description)}</small>
            <button type="button" class="cmd-btn ${activeId === o.id ? 'gold' : ''}" data-action="switch-outfit" data-id="${o.id}">
              ${activeId === o.id ? 'Currently Equipped' : 'Equip ' + esc(o.shortName)}
            </button>
          </div>
        `).join('')}
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;margin-bottom:8px;background:#16100b;border:1px solid rgba(255,255,255,0.08);border-radius:4px;font-size:12px">
          <span>Smelted Iron Repair Stock</span>
          <strong class="tabular" style="color:${(log.equipment.ironRepairStockT || 0) < 2 ? '#e27b7e' : 'var(--gold-bright)'}">${Number(log.equipment.ironRepairStockT || 0).toFixed(1)} t</strong>
        </div>
        <div class="action-row" style="margin-top:0">
          <button type="button" class="cmd-btn" data-action="repair-equipment">Repair Active Outfit at Ironvale Forge</button>
          <button type="button" class="cmd-btn" data-action="buy-iron-stock" data-tonnes="5">Buy +5 t Repair Iron</button>
        </div>
      </div>
    `;
  }

  if (drawerId === 'encyclopedia') {
    const cardQuery = uiFilters.cardQuery || '';
    const cardCat = uiFilters.cardCategory || 'all';
    const counts = storyCardBridge.getCategoryCounts();
    const matchedExtended = storyCardBridge.searchCards({
      query: cardQuery,
      category: cardCat,
      includeCore: false,
      limit: 55
    });
    const locQuery = uiFilters.encLocationQuery || '';
    const locPolity = uiFilters.encLocationPolity || 'all';
    const locScopeIllustrated = uiFilters.encLocationIllustratedOnly !== false;
    const locBrowser = selectLocationsBrowser(sim, {
      query: locQuery,
      polityId: locPolity,
      illustratedOnly: locScopeIllustrated
    });

    return `
      <div class="drawer-section" style="border-color:var(--gold);background:rgba(212,179,110,0.08)">
        <h3 style="color:var(--gold-bright)">Book I: The Valedorn Chronicle (Pre-War Epic Novel)</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">6 Parts · 18 Numbered Chapters + 1 Historical Interlude (Elyrath &amp; the Seven Seals to Dawn Watch) · Appendix I Dramatis Personae · Appendix II Gazetteer &amp; 7-Sector Survey.</p>
        <div class="action-row" style="margin-top:0">
          <button type="button" class="cmd-btn gold" data-action="open-chronicle-book" data-book-tab="novel">Read Book I (18 Chapters + Interlude)</button>
          <button type="button" class="cmd-btn" data-action="open-chronicle-book" data-book-tab="dramatis">Dramatis Personae</button>
          <button type="button" class="cmd-btn" data-action="open-chronicle-book" data-book-tab="gazetteer">Gazetteer &amp; Survey</button>
        </div>
      </div>
      <div class="drawer-section" data-testid="encyclopedia-locations-browser">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <h3 style="margin:0">Illustrated Continental Gazetteer (${locBrowser.matchedCount} / ${locScopeIllustrated ? locBrowser.illustratedCount : locBrowser.totalCanonCount})</h3>
          <button type="button" class="cmd-btn ${locScopeIllustrated ? 'gold' : ''}" style="padding:3px 8px;font-size:11px" data-action="toggle-enc-location-scope">
            ${locScopeIllustrated ? `${locBrowser.illustratedCount} Illustrated` : `All ${locBrowser.totalCanonCount} Nodes`}
          </button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px">
          <input id="encyclopediaLocationSearch" type="search" value="${esc(locQuery)}" placeholder="Search ${locBrowser.illustratedCount} illustrated locations…" aria-label="Search illustrated locations" style="padding:6px 8px;background:#150f0b;border:1px solid var(--border-strong);border-radius:4px;font-size:12px">
          <select id="encyclopediaLocationPolity" aria-label="Filter illustrated locations by empire" style="padding:6px 8px;background:#150f0b;border:1px solid var(--border-hairline);border-radius:4px;font-size:12px;color:var(--ink)">
            <option value="all" ${locPolity === 'all' ? 'selected' : ''}>All Empires &amp; Realms</option>
            ${locBrowser.polities.map(p => `<option value="${esc(p.id)}" ${locPolity === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="enc-loc-grid">
          ${locBrowser.locations.map(loc => `
            <article class="enc-loc-card">
              ${loc.art ? `<img src="${esc(formatArtUrl(loc.art))}" alt="${esc(loc.name)}" referrerPolicy="no-referrer" loading="lazy">` : ''}
              <div class="enc-loc-body">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:4px">
                  <strong>${esc(loc.name)}</strong>
                  <span style="font-size:10px;color:var(--gold)">${esc(loc.polityShortName)}</span>
                </div>
                <small style="display:block;color:var(--ink-muted);font-size:10.5px">${esc(loc.kind)} · ${esc(loc.region)}</small>
                <p style="margin:4px 0 6px;font-size:11px;color:#cfc7b8;line-height:1.35">${esc(loc.description)}</p>
                <div class="action-row" style="margin-top:0">
                  <button type="button" class="cmd-btn" style="padding:3px 7px;font-size:10.5px" data-action="focus-location" data-id="${esc(loc.id)}">Locate on Map</button>
                  <button type="button" class="cmd-btn gold" style="padding:3px 7px;font-size:10.5px" data-action="open-settlement-hub" data-id="${esc(loc.id)}">Enter Seat</button>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>1,015 Extended Story Cards + 10 Constitutional Core Cards</h3>
        <div class="kv-row"><span>Constitutional Core</span><strong>10 Cards (Precedence Tier 1)</strong></div>
        <div class="kv-row"><span>Extended Survey Archive</span><strong style="color:var(--gold-bright)">${storyCardBridge.extendedCount || 1015} Cards Indexed</strong></div>
        <div style="margin:8px 0">
          <input id="cardSearchInput" type="search" value="${esc(cardQuery)}" placeholder="Search 1,025 Story Cards (e.g., P-001, G-01, Rovan, Blackfen, Pillar)…" aria-label="Search 1,025 story cards" style="width:100%;padding:7px 9px;background:#150f0b;border:1px solid var(--border-strong);border-radius:4px;font-size:12px">
        </div>
        <div class="action-row" style="margin-top:0;margin-bottom:8px">
          ${Object.entries(STORY_CARD_CATEGORY_LABELS).map(([catId, label]) => `
            <button type="button" class="cmd-btn ${cardCat === catId ? 'gold' : ''}" data-action="filter-cards-cat" data-cat="${catId}">
              ${esc(label)} (${counts[catId] ?? 0})
            </button>
          `).join('')}
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;max-height:270px;overflow-y:auto;padding-right:2px">
          ${matchedExtended.map(card => {
            const excerpt = getCardExcerpt(card, cardQuery, 240);
            const readSnippet = getCardExcerpt(card, cardQuery, 700);
            return `
            <div class="vellum-inlay">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong style="font-size:12px;color:#231b13">${esc(card.title)}</strong>
                <div style="display:flex;align-items:center;gap:5px">
                  <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${esc(card.title)}" data-read-text="${esc(`${card.title}. ${readSnippet}`)}" aria-label="Read dossier aloud">🔊 Read</button>
                  <span class="tabular" style="font-size:10px;color:#781f27;font-weight:700">${esc(card.surveyCode || card.category.toUpperCase())}${card.isOversized ? ` · ${card.chunks.length} parts` : ''}</span>
                </div>
              </div>
              <p style="margin:4px 0 0;font-size:11.5px;color:#3d3024;line-height:1.42">${esc(excerpt)}</p>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>10 Verified Constitutional Core Story Cards</h3>
        ${STORY_CARDS.map(c => `
          <div style="padding:8px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:6px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="color:var(--gold-bright);font-size:12px">#${c.id}. ${esc(c.title)}</strong>
              <button type="button" class="rp-mini-btn" data-action="read-text" data-label="Story Card #${c.id}" data-read-text="${esc(`${c.title}. ${c.evidenceTag}. ${c.summary}`)}" aria-label="Read core card aloud">🔊 Read</button>
            </div>
            <small style="display:block;color:var(--gold);font-size:11px;margin:2px 0">${esc(c.evidenceTag)}</small>
            <p style="margin:3px 0 0;font-size:11.5px;color:var(--ink-muted)">${esc(c.summary)}</p>
          </div>
        `).join('')}
      </div>
      <div class="drawer-section">
        <h3>Complete ${ALL_240_CANON_JPG_CODEX.length}-Artwork Illustrated Canon Codex</h3>
        <p style="margin:0 0 8px;font-size:11.5px;color:var(--ink-muted)">97-Artwork Illustrated Canon Codex + 28 Regional/Political/Companion Plates, 1 Imperial Faction Seat &amp; 112 Continental Location Plates.</p>
        <div class="codex-art-grid">
          ${ALL_240_CANON_JPG_CODEX.map(art => {
            const frameClass = (art.category === 'Characters' || art.category === 'Artifacts') ? 'is-portrait' : 'is-location';
            return `
            <figure class="codex-art-card ${frameClass}">
              <img src="${esc(formatArtUrl(art.path))}" alt="${esc(art.title)}" referrerPolicy="no-referrer" loading="lazy">
              <figcaption>
                <strong>${esc(art.title)}</strong>
                <small>${esc(art.caption)}</small>
                ${art.settlementId ? `<button type="button" class="cmd-btn" style="margin-top:5px;padding:2px 7px;font-size:10px" data-action="focus-location" data-id="${esc(art.settlementId)}">Locate on Map →</button>` : ''}
              </figcaption>
            </figure>
          `;
          }).join('')}
        </div>
        <a href="./black_warrant_fandom_ultimate.html" class="cmd-btn" style="display:inline-block;text-decoration:none;margin-top:8px">Open Full Lore Archive ↗</a>
      </div>
    `;
  }

  if (drawerId === 'saves') {
    return `
      <div class="drawer-section">
        <h3>Offline IndexedDB Saves (5 Manual Slots + Autosave)</h3>
        <div class="action-row" style="margin-bottom:10px">
          ${['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'].map((slot, i) => `
            <button type="button" class="cmd-btn gold" data-action="save-slot" data-slot="${slot}">Save Slot ${i + 1}</button>
          `).join('')}
        </div>
        <div class="action-row" style="flex-wrap:wrap">
          <button type="button" class="cmd-btn" data-action="export-save">Export JSON File</button>
          <button type="button" class="cmd-btn gold" data-action="open-battle-replay">Post-Battle Tactical Replay</button>
          <button type="button" class="cmd-btn" data-action="export-battle-log-txt" data-testid="btn-export-battle-log-txt">Export Battle Log (.txt)</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-md">Export War Record (.md)</button>
          <button type="button" class="cmd-btn gold" data-action="export-war-record-pdf">Export War Record (.pdf)</button>
          <label class="cmd-btn" style="cursor:pointer">
            Import JSON File
            <input type="file" id="importSaveInput" accept=".json" style="display:none">
          </label>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Saved Chronicles (${saveList.length})</h3>
        ${saveList.length
          ? saveList.map(rec => `
              <div data-testid="save-card" data-slot-id="${esc(rec.slotId)}" style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:6px;margin-bottom:8px;display:flex;flex-direction:column;gap:6px">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                  <div>
                    <strong style="display:block;font-size:12.5px;color:var(--gold-bright)">${esc(rec.label || rec.slotId)}</strong>
                    <small style="font-size:11px;color:var(--ink-muted)">Day ${rec.day || 1} · ${esc(rec.season || 'Late Autumn')} · ${esc(rec.locationName || 'Blackthorne Keep')}</small>
                  </div>
                  <span class="tabular" style="font-size:10px;padding:2px 6px;border-radius:3px;border:1px solid ${rec.invariantOk !== false ? 'rgba(77,163,114,0.55)' : 'rgba(226,123,126,0.55)'};color:${rec.invariantOk !== false ? '#8ee5ae' : '#f3a4a7'}">
                    v${rec.schemaVersion || 4} · ${rec.invariantOk !== false ? 'Verified ✓' : 'Check Needed'}
                  </span>
                </div>
                <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 10px;font-size:11px;color:#d6ceb8">
                  <span>Banner: <strong class="tabular">${rec.bannerMobilized || 200}/${rec.bannerTotal || 1000}</strong></span>
                  <span>Treasury: <strong class="tabular">${Math.round(rec.treasurySM || 0).toLocaleString()} SM</strong></span>
                  <span>Electors: <strong class="tabular">${rec.electorsBacked ?? 1} / 7</strong></span>
                  <span>${rec.granaryStoredT != null ? `Granary: <strong class="tabular">${Math.round(rec.granaryStoredT).toLocaleString()} t</strong>` : `Checksum: <strong class="tabular">${esc(String(rec.dailyChecksum || 'Active').slice(0, 8))}</strong>`}</span>
                </div>
                ${rec.endingTitle ? `<div style="font-size:11px;color:var(--gold-bright);background:rgba(212,179,110,0.12);padding:3px 7px;border-radius:3px">Climax Unlocked: ${esc(rec.endingTitle)}</div>` : ''}
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding-top:4px;border-top:1px solid rgba(255,255,255,0.06)">
                  <small style="font-size:10px;color:var(--ink-muted)">${esc((rec.savedAt || rec.timestamp || '').slice(0, 19).replace('T', ' '))}${rec.dailyChecksum ? ` · #${esc(String(rec.dailyChecksum).slice(0, 8))}` : ''}</small>
                  <div class="action-row" style="margin:0;gap:4px">
                    <button type="button" class="cmd-btn gold" style="padding:3px 8px;font-size:11px" data-action="load-slot" data-slot="${esc(rec.slotId)}">Load</button>
                    <button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="duplicate-slot" data-slot="${esc(rec.slotId)}">Duplicate</button>
                    <button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="export-slot" data-slot="${esc(rec.slotId)}">Export</button>
                    <button type="button" class="cmd-btn danger" style="padding:3px 8px;font-size:11px" data-action="delete-slot" data-slot="${esc(rec.slotId)}">Delete</button>
                  </div>
                </div>
              </div>
            `).join('')
          : '<p style="margin:0;font-size:12px;color:var(--ink-muted)">No saved slots yet. Press F5 or click Save Slot 1 above.</p>'}
      </div>
    `;
  }

  // Default: Searchable & Filterable World Chronicle Ledger (Sprint 5)
  return renderWorldChronicleDrawerHTML(sim, uiFilters);
}

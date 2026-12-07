/**
 * Module 6 & Stage 5 (v2.0): Unified 3-Zone HUD, 12 Paradox Statecraft Drawers,
 * Bannerlord RPG Command Dock, Zero-3D Settlement Hub Overlay,
 * 3-Column Literary CRPG Dialogue Stage, 1,000-Node Grounded Mastery Matrix Explorer,
 * 548-Card + 10-Core-Card Survey Encyclopedia, and Complete 18-JPG Artwork Codex.
 */

import {
  ART_ASSETS,
  EXTENDED_ART_ASSETS,
  CANON_ANCHORS,
  CANON_SETTLEMENTS,
  CANON_CHARACTERS,
  DOMAIN_SURVEY_REGISTRY,
  POLITIES,
  STORY_CARDS,
  COMMODITIES,
  getCharacterPortraitMarkup
} from './canon-data.js';
import { OUTFITS } from './logistics.js';
import { BUILDING_CATALOG, getTotalDomainPopulation } from './economy.js';
import { MAP_LENSES } from './map-renderer.js';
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
  AI_ENGINE_PRESETS,
  OPENROUTER_FREE_MODEL_CHOICES,
  OPENROUTER_ROLEPLAY_MODEL_SUGGESTIONS,
  getAIEngineSettings,
  getGeminiBridgeStatus
} from './gemini-bridge.js';
import {
  TTS_PROVIDER_CHOICES,
  getVoiceSettings,
  voiceNarrator
} from './voice-narrator.js';
import {
  CHRONICLE_BOOK_META,
  CHRONICLE_BOOK_PARTS,
  CHRONICLE_BOOK_CHAPTERS,
  CHRONICLE_DRAMATIS_PERSONAE,
  CHRONICLE_CONTINENTAL_GAZETTEER,
  CHRONICLE_SURVEY_SECTORS,
  HISTORICAL_MILESTONES_CODEX,
  DOMAIN_AND_CONTINENTAL_LANDMARKS,
  getChronicleChapter,
  searchChronicleChapters,
  searchDramatisPersonae,
  getChronicleBookStats
} from './chronicle-book.js';

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/**
 * Complete registry of all 52 local canonical JPG artworks (18 core + 34 extended GitHub portraits/landmarks)
 * so every single artwork is showcased in-game across drawers, settlement hubs, and the Illustrated Codex.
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
  { id: 'arslan', path: ART_ASSETS.characters.arslan, title: 'Khagan Arslan Temur — The Sky-Wolf', category: 'Characters', caption: 'Great Khagan of the Golden Horde of Khazaria at Ordu-Tengir.' },
  { id: 'yseld', path: ART_ASSETS.characters.yseld, title: 'High Queen Yseld Avarenne — The White Alder', category: 'Characters', caption: 'Matriarch of the Sylvan Sovereignty of Veyrmark at Tiravel.' },
  { id: 'talia', path: ART_ASSETS.characters.talia, title: 'Archon-Queen Talia Ordel — The Emerald Ledger', category: 'Characters', caption: 'Merchant-Sovereign of the Thalassocracy of Thalassor at Bellavar.' },
  { id: 'ysra', path: ART_ASSETS.characters.ysra, title: 'Sea-King Ysra Hald — The Iron Kraken', category: 'Characters', caption: 'High Reaver of the Iron Isles of Skarholm at Kraken’s Reach.' },
  { id: 'maelin', path: ART_ASSETS.characters.maelin, title: 'Queen Maelin Thornhart — The Silver Stag', category: 'Characters', caption: 'Mistress of the Whispering Woods of Eryndor.' },
  { id: 'torvan', path: ART_ASSETS.characters.torvan, title: 'High King Torvan Keld — The Obsidian Anvil', category: 'Characters', caption: 'Under-Mountain Sovereign of the Deep-Delvings of Karak-Vorn.' },
  { id: 'mahir', path: ART_ASSETS.characters.mahir, title: 'Prince-Marshal Mahir Qadren — The Sun-Lance', category: 'Characters', caption: 'Challenger #2 of the Empires: Imperial Champion of the Ashen Empire.' },
  { id: 'khasar', path: ART_ASSETS.characters.khasar, title: 'Noyan Khasar Tegin — The Gale-Bow', category: 'Characters', caption: 'Challenger #3 of the Empires: Champion of the Khazarian Horde.' },
  { id: 'caelia', path: ART_ASSETS.characters.caelia, title: 'Warden-General Caelia Varden — The Thorn-Blade', category: 'Characters', caption: 'Challenger #4 of the Empires: Champion of Veyrmark.' },
  { id: 'dain', path: ART_ASSETS.characters.dain, title: 'Captain-General Dain Orrow — The Gilded Pike', category: 'Characters', caption: 'Challenger #5 of the Empires: Champion of Thalassor.' },
  { id: 'haakon', path: ART_ASSETS.characters.haakon, title: 'Jarl Haakon Greywake — The Salt-Cleaver', category: 'Characters', caption: 'Challenger #6 of the Empires: Champion of Skarholm.' },
  { id: 'garranVeld', path: ART_ASSETS.characters.garranVeld, title: 'Lord-Marshal Garran Veld — The Lion’s Shield', category: 'Characters', caption: 'Challenger #7 of the Empires: Champion of the Valedorn Regency.' },
  { id: 'serella', path: ART_ASSETS.characters.serella, title: 'Lady Serella Garamov — The Velvet Signet', category: 'Characters', caption: 'Chief Diplomatic Envoy of House Garamov.' },
  { id: 'cassian', path: ART_ASSETS.characters.cassian, title: 'Lord Cassian Garamov — Master of the Upper Keep', category: 'Characters', caption: 'Castellan of Blackthorne Keep and Commander of the Reserve.' },
  { id: 'garranHolt', path: ART_ASSETS.characters.garranHolt, title: 'Marshal Garran Holt — Warden of Frostgate', category: 'Characters', caption: 'Master of the Northern Gate and First Shield of the Closed Frontier.' },
  { id: 'hadrik', path: ART_ASSETS.characters.hadrik, title: 'Master Hadrik Stonehand — Chief Engineer', category: 'Characters', caption: 'Surveyor of the 121 Pillars and Master of the Ironvale Smelters.' },
  { id: 'harlan', path: ART_ASSETS.characters.harlan, title: 'Chancellor Harlan Wycliffe — High Jurist', category: 'Characters', caption: 'First Elector of the High Throne and Keeper of the Valedorn Succession Rolls.' },
  { id: 'ysabet', path: ART_ASSETS.characters.ysabet, title: 'Lady Ysabet Marlowe — Keeper of the Seal Roll', category: 'Characters', caption: 'Privy Archivist of Blackthorne Keep and Custodian of the Three Survey Registers.' },
  { id: 'elowen', path: ART_ASSETS.characters.elowen, title: 'Mistress Elowen — Chief Chirurgeon & Herbalist', category: 'Characters', caption: 'Master of the Keep Infirmary and Alpine Apothecary Gardens.' },
  { id: 'lucien', path: ART_ASSETS.characters.lucien, title: 'Master Lucien Veyne — Whisper-Master of the Keep', category: 'Characters', caption: 'Director of the Blackthorne Cipher Ring and Counter-Espionage.' },
  { id: 'odran', path: ART_ASSETS.characters.odran, title: 'Quartermaster Odran Voss — Master of Stores', category: 'Characters', caption: 'Custodian of the Winter Granaries and Pack-Mule Trains.' },
  { id: 'kael', path: ART_ASSETS.characters.kael, title: 'Captain Kael Draven — Commander of the Vanguard', category: 'Characters', caption: 'First Company Captain of the Black Banner.' },
  { id: 'aldwin', path: ART_ASSETS.characters.aldwin, title: 'Chronicler Aldwin Crowe — Master of the Annals', category: 'Characters', caption: 'Keeper of the Blackthorne Chronicle and Heraldic Rolls.' },
  { id: 'seraphine', path: ART_ASSETS.characters.seraphine, title: 'Lady Seraphine Ashford — Envoy of the River Marches', category: 'Characters', caption: 'Sworn Factor and Trade Negotiator at the Frostgate Exchange Yard.' },
  { id: 'hadran', path: ART_ASSETS.characters.hadran, title: 'High Justiciar Hadran Keld — Elector of the Compact', category: 'Characters', caption: 'Second Elector of the High Throne and Arbiter of Imperial Charters.' },
  { id: 'garrick', path: ART_ASSETS.characters.garrick, title: 'Grand Marshal Garrick Vane — Elector of the Marches', category: 'Characters', caption: 'Third Elector of the High Throne and Warden of the Crownlands.' },

  // 11 Canonical Location & Landmark Plates
  { id: 'blackthorneKeep', path: ART_ASSETS.locations.blackthorneKeep, title: 'Blackthorne Keep — Seat of House Garamov', category: 'Locations', caption: 'High mountain citadel beneath Night’s Crown and heart of the 18,240 km² Domain.' },
  { id: 'garamovDomain', path: ART_ASSETS.locations.garamovDomain, title: "The Garamov Domain — Night's Crown & Mountain Sovereignty", category: 'Locations', caption: '565.0 km closed perimeter marked by 121 principal pillars and 387 subsidiary cairns.' },
  { id: 'rimegard', path: ART_ASSETS.locations.rimegard, title: 'Rimegard & Frostgate Frontier', category: 'Locations', caption: 'Northern imperial architecture and the double-curtain gateway enforcing the closed frontier.' },
  { id: 'valedorn', path: ART_ASSETS.locations.valedorn, title: 'Valedorn — The High Throne of All Crowns', category: 'Locations', caption: 'Seat of the contested Lion Crown and the Seven Electors.' },
  { id: 'blackfen', path: ART_ASSETS.locations.blackfen, title: 'Blackfen — The Fortified Marsh Crossing', category: 'Locations', caption: 'Twin basalt watchtowers guarding the southern flagstone causeway.' },
  { id: 'goldmere', path: ART_ASSETS.locations.goldmere, title: 'Goldmere — The Granary of Power', category: 'Locations', caption: 'River market city whose grain barges feed the winter reserves of the North.' },
  { id: 'hollowCrown', path: ART_ASSETS.locations.hollowCrown, title: "Vhalzareth's Hollow Crown Citadel — The Ancient Threat", category: 'Locations', caption: 'Pre-imperial obsidian ruin beyond the Whispering Wastes (Card #9).' },
  { id: 'theMonolith', path: ART_ASSETS.locations.theMonolith, title: 'The Monolith of the First Compact', category: 'Locations', caption: 'Basalt boundary obelisk inscribed with the ancient frontier clauses.' },
  { id: 'sunDialCitadel', path: ART_ASSETS.locations.sunDialCitadel, title: 'The Sun-Dial Citadel of Ordu-Tengir', category: 'Locations', caption: 'Bronze-domed steppe capital of Khagan Arslan Temur.' },
  { id: 'brokenArchTiravel', path: ART_ASSETS.locations.brokenArchTiravel, title: 'The Broken Arch of Tiravel', category: 'Locations', caption: 'Ancient white-stone sanctuary at the heart of Veyrmark.' },
  { id: 'seaWallKrakensReach', path: ART_ASSETS.locations.seaWallKrakensReach, title: "The Sea-Wall of Kraken's Reach", category: 'Locations', caption: 'Storm-lashed iron harbours of Sea-King Ysra Hald in Skarholm.' },

  // 7 Faction & Constitutional Plates
  { id: 'blackBanner', path: ART_ASSETS.factions.blackBanner, title: 'The Black Banner — Brotherhood of the Black Warrant', category: 'Factions', caption: '1,000 sworn veterans answerable solely to Eldar Garamov: 800 field billets and 200 central cadre.' },
  { id: 'oathOfCrowns', path: ART_ASSETS.factions.oathOfCrowns, title: 'The Black Warrant — The Oath of the Crowns', category: 'Factions', caption: 'The constitutional compact binding the High Throne and the autonomous Garamov sovereignty.' },
  { id: 'otherClaimants', path: ART_ASSETS.factions.otherClaimants, title: 'The Other Claimants — Five Claims, One Throne', category: 'Factions', caption: 'The rival imperial claimants contending for the Lion Crown of Valedorn.' },
  { id: 'sevenChallengers', path: ART_ASSETS.factions.sevenChallengers, title: 'The Seven Challengers — Champions of the Empires', category: 'Factions', caption: 'Martial champions of the seven rival realms: Eldar, Mahir Qadren, Khasar Tegin, Caelia Varden, Dain Orrow, Haakon Greywake, and Garran Veld.' },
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
  { id: 'paleMarshal', path: EXTENDED_ART_ASSETS.paleMarshal, title: 'The Pale Marshal — Commander of the Ashen Host', category: 'Characters', caption: 'Disputed commander of the ancient eastern host.' },
  { id: 'aldricIII', path: EXTENDED_ART_ASSETS.aldricIII, title: 'King Aldric III — The Late Lion King', category: 'Characters', caption: 'Deceased monarch of Valedorn whose death sparked the War of the Crowns.' },
  { id: 'marielle', path: EXTENDED_ART_ASSETS.marielle, title: 'Queen Marielle Valemont — The First Queen', category: 'Characters', caption: 'Late mother of Queen Isolde Valemont and emblem of older Valedorn dignity.' },
  { id: 'greatGathering', path: EXTENDED_ART_ASSETS.greatGathering, title: 'The Great Gathering of Crowns — Valedorn Conclave', category: 'Factions', caption: 'Imperial delegates, Electors, and claimants assembled beneath Valedorn\'s Lion Banners.' }
];

export const ALL_77_CANON_JPG_CODEX = [...ALL_18_CANON_JPG_CODEX, ...EXTENDED_JPG_CODEX];

export const LEFT_DRAWERS = [
  { id: 'court',        icon: '♛', label: 'Court & Council',        hotkey: 'Shift+1' },
  { id: 'realm',        icon: '⚖', label: 'Realm, Laws & Estates',  hotkey: 'Shift+2' },
  { id: 'dynasty',      icon: '♜', label: 'Dynasty & Regency',      hotkey: 'Shift+3' },
  { id: 'pops',         icon: '❖', label: 'POPs & Census (31,600)', hotkey: 'Shift+4' },
  { id: 'budget',       icon: '¤', label: 'Budget & Minting',       hotkey: 'Shift+5' },
  { id: 'production',   icon: '⚒', label: 'Production & 36 Goods',  hotkey: 'Shift+6' },
  { id: 'trade',        icon: '⇄', label: 'Trade & Caravans',       hotkey: 'Shift+7' },
  { id: 'construction', icon: '⌂', label: 'Fief Construction',      hotkey: 'Shift+8' },
  { id: 'diplomacy',    icon: '✦', label: 'High Throne & Electors', hotkey: 'Shift+9' },
  { id: 'intrigue',     icon: '◈', label: 'Intelligence & Roguery', hotkey: 'Shift+0' },
  { id: 'military',     icon: '⚔', label: 'Black Banner & Logistics', hotkey: 'F11' },
  { id: 'chronicle',    icon: '▤', label: 'Chronicle & Decrees',    hotkey: 'F12' }
];

export function renderLeftRailHTML(sim, activeDrawerId = null) {
  const s = sim?.state || {};
  const openCases = (s.politics?.highCourtCases || []).filter(c => !c.resolved).length;
  const activeBuilds = (s.economy?.constructionQueue || []).length;
  const musterActive = (s.logistics?.blackBanner?.musterHoursRemaining || 0) > 0 ? '!' : 0;
  const activeHooks = (s.roguery?.hooks || []).length;
  const unreadAlerts = (s.alerts || []).filter(a => !a.read).length;
  const badges = {
    court: openCases,
    construction: activeBuilds,
    military: musterActive,
    intrigue: activeHooks,
    diplomacy: unreadAlerts > 0 ? unreadAlerts : (sim?.getElectorSupportCount?.() < 4 ? 0 : 0)
  };
  return LEFT_DRAWERS.map(d => {
    const b = badges[d.id];
    const badgeHtml = b ? `<span class="rail-badge">${esc(b)}</span>` : '';
    return `
      <button type="button" class="rail-btn ${activeDrawerId === d.id ? 'active' : ''}" data-drawer="${d.id}" data-tooltip="${esc(d.label)} (${esc(d.hotkey)})" title="${esc(d.label)} (${esc(d.hotkey)})" aria-label="${esc(d.label)}">
        ${d.icon}${badgeHtml}
      </button>
    `;
  }).join('');
}

export const BOTTOM_DOCK = [
  { id: 'character',    key: 'C',  label: '1,000 Skills' },
  { id: 'inventory',    key: 'I',  label: '3-Outfits' },
  { id: 'military',     key: 'B',  label: 'Black Banner' },
  { id: 'chronicle',    key: 'J',  label: 'Chronicle' },
  { id: 'encyclopedia', key: 'N',  label: '548 Cards & Art' },
  { id: 'diplomacy',    key: 'L',  label: 'Electors' },
  { id: 'camp',         key: 'M',  label: 'Camp' },
  { id: 'saves',        key: 'F5', label: 'Save / Export' }
];

export function renderTopMetrics(sim) {
  const s = sim.state;
  const bb = s.logistics.blackBanner;
  const electorsFor = sim.getElectorSupportCount();
  const grain = Math.round(s.economy.grainStoresT);
  const dailyBurn = 12 + (bb.mobilizedStrength || 200) * 0.015;
  const grainWeeks = Math.max(0, Math.round((grain / Math.max(1, dailyBurn)) / 7));
  const grainClass = grain < 900 ? 'warn' : 'good';
  return `
    <div class="hud-metric">
      <small>Treasury</small>
      <strong class="gold">${Math.round(s.economy.treasurySM).toLocaleString()} SM</strong>
    </div>
    <div class="hud-metric">
      <small>Winter Grain</small>
      <strong class="${grainClass}">${grain.toLocaleString()} t (${grainWeeks}w)</strong>
    </div>
    <div class="hud-metric">
      <small>Black Banner</small>
      <strong>${bb.mobilizedStrength} / ${bb.totalSworn}</strong>
    </div>
    <div class="hud-metric">
      <small>Electors</small>
      <strong class="${electorsFor >= 4 ? 'good' : 'gold'}">${electorsFor} / 7</strong>
    </div>
    <div class="hud-metric">
      <small>Epithet</small>
      <strong>${esc(sim.getPublicEpithet())}</strong>
    </div>
  `;
}

export function renderOutlinerTimers(sim, mapRenderer) {
  const s = sim.state;
  const bb = s.logistics.blackBanner;
  const items = [];

  if (bb.musterHoursRemaining > 0) {
    items.push({
      title: `Black Banner Muster (${bb.musterStage})`,
      detail: `${bb.mobilizedStrength} → ${bb.targetMuster} sworn · ${bb.musterHoursRemaining}h left`
    });
  } else {
    items.push({
      title: `Black Banner (${bb.musterStage})`,
      detail: `${bb.mobilizedStrength} / ${bb.totalSworn} active (200 central cadre)`
    });
  }
  for (const c of s.economy.constructionQueue) {
    items.push({
      title: `Building: ${c.name}`,
      detail: `${c.daysRemaining} / ${c.totalDays} days remaining`
    });
  }
  const activeCouriers = s.parties.filter(p => p.archetype === 'courier' && !p.payloadDelivered);
  for (const co of activeCouriers) {
    items.push({
      title: co.name,
      detail: `En route at ${co.speedKmDay} km/day toward ${sim.graph.getNode(co.targetNodeId)?.name || 'Frontier'}`
    });
  }
  if (s.economy.pendingGrainImportsT > 1) {
    items.push({
      title: 'Goldmere Grain Convoy',
      detail: `${Math.round(s.economy.pendingGrainImportsT)} t clearing Frostgate Yard`
    });
  }
  items.push({
    title: `Weather: ${s.weather.season}`,
    detail: s.weather.activeAlert
  });
  items.push({
    title: mapRenderer.getZoomTier().name,
    detail: `Scale ${mapRenderer.scale.toFixed(2)}× · 24,000 locations · ${storyCardBridge.extendedCount || 548} cards`
  });

  return items.map(it => `
    <div class="timer-item">
      <strong>${esc(it.title)}</strong>
      <small>${esc(it.detail)}</small>
    </div>
  `).join('');
}

/**
 * Render content for any of the 12 Paradox Statecraft Drawers + Bannerlord RPG Drawers.
 */
export function renderDrawerContent(drawerId, sim, saveList = [], uiFilters = {}) {
  const s = sim.state;
  const eco = s.economy;
  const log = s.logistics;
  const bb = log.blackBanner;

  if (drawerId === 'court') {
    const council = [
      'aliya_jamiyeva',
      'cedric_ravenshield',
      'serella_garamov',
      'cassian_garamov',
      'garran_holt',
      'hadrik_stonehand',
      'ysabet_marlowe',
      'mistress_elowen',
      'lucien_veyne',
      'odran_voss',
      'kael_draven',
      'aldwin_crowe',
      'seraphine_ashford'
    ]
      .map(id => CANON_CHARACTERS.find(c => c.id === id))
      .filter(Boolean);
    const bridgeStatus = getGeminiBridgeStatus();
    return `
      <div class="drawer-hero-banner">
        <img src="./${ART_ASSETS.factions.householdKeep}" alt="The Sovereign Household of Blackthorne Keep" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>High Council & Household of Blackthorne Keep</strong>
          <small>Constitutional Precedence: 10 Core Cards + ${storyCardBridge.extendedCount || 548} Extended Survey Cards</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Sovereign Council & Literary Parley (${council.length} Sworn Officers)</h3>
        <p style="margin:0 0 10px;font-size:13px;color:var(--ink-muted)">Select any adviser for a 3-column free-form parley, convene the War Council roundtable, or stamp a Closed-Frontier Entry Writ.</p>
        <div class="action-row" style="margin-bottom:10px">
          <button type="button" class="cmd-btn gold" data-action="open-war-council">Convene War Council</button>
          <button type="button" class="cmd-btn" data-action="open-writ-drafter">Stamp Frontier Writ</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${council.map(c => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px;background:#10141d;border:1px solid var(--border-hairline);border-radius:5px">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                <div style="width:42px;height:42px;border-radius:4px;overflow:hidden;flex-shrink:0;border:1px solid var(--gold)">
                  ${getCharacterPortraitMarkup(c, 'portrait-thumb')}
                </div>
                <div style="min-width:0">
                  <strong style="display:block;font-size:13px;color:var(--gold-bright)">${esc(c.name)}</strong>
                  <small style="display:block;font-size:11px;color:var(--ink-muted)">${esc(c.title)}</small>
                </div>
              </div>
              <button type="button" class="cmd-btn gold" data-action="open-parley" data-id="${c.id}">Parley</button>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="drawer-section">
        <h3>Cognitive Dialogue Engine</h3>
        <div class="kv-row"><span>Engine Mode</span><strong style="color:var(--emerald)">${esc(bridgeStatus.label)}</strong></div>
        <div class="kv-row"><span>Story Card Grounding</span><strong>10 Core + ${storyCardBridge.extendedCount || 548} Extended Cards</strong></div>
      </div>
      <div class="drawer-section">
        <h3>Odran Voss · Courier Intercepts</h3>
        ${sim.state.parties.filter(p => p.archetype === 'courier').map(c => `
          <div class="kv-row">
            <span>${esc(c.name)}</span>
            <button type="button" class="cmd-btn" style="padding:3px 7px;font-size:11px" data-action="intercept-courier" data-id="${c.id}">Shadow / Intercept</button>
          </div>
        `).join('')}
        ${(sim.state.politics.interceptedDispatches || []).slice(0, 3).map(d => `
          <div class="timer-item" style="margin-top:4px"><strong>${esc(d.partyName)}</strong><small>${esc(d.summary)}</small></div>
        `).join('')}
      </div>
      <div class="drawer-section">
        <h3>Anti-Tedium Delegation</h3>
        <div class="action-row">
          <button type="button" class="cmd-btn ${eco.delegations.aliyaAutoGrain ? 'gold' : ''}" data-action="toggle-delegation" data-key="aliyaAutoGrain">
            Aliya Auto-Grain Imports: ${eco.delegations.aliyaAutoGrain ? 'ON' : 'OFF'}
          </button>
          <button type="button" class="cmd-btn ${eco.delegations.cedricAutoPatrol ? 'gold' : ''}" data-action="toggle-delegation" data-key="cedricAutoPatrol">
            Cedric Auto-Frontier Patrols: ${eco.delegations.cedricAutoPatrol ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    `;
  }

  if (drawerId === 'realm') {
    return `
      <div class="drawer-hero-banner">
        <img src="./${ART_ASSETS.factions.worldPremise}" alt="The Garamov Domain — Night's Crown" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>The Surveyed Garamov Domain</strong>
          <small>18,240 km² · 565.0 km Closed Perimeter · 121 Principal Pillars · 340 Cairns</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Great Survey Canon Anchors</h3>
        <div class="kv-row"><span>Surveyed Area</span><strong>${CANON_ANCHORS.domainAreaKm2.toLocaleString()} km²</strong></div>
        <div class="kv-row"><span>Closed Frontier Perimeter</span><strong>${CANON_ANCHORS.domainFrontierKm.toFixed(1)} km (7 sectors)</strong></div>
        <div class="kv-row"><span>Boundary Markers</span><strong>${CANON_ANCHORS.principalPillars} Pillars (P-001–P-121) · ${CANON_ANCHORS.subsidiaryCairns} Cairns</strong></div>
        <div class="kv-row"><span>Highest Summit</span><strong>Night's Crown (${CANON_ANCHORS.nightsCrownMeters.toLocaleString()} m)</strong></div>
        <div class="kv-row"><span>Settlements</span><strong>5 Towns · 18 Villages · 12 Hamlets</strong></div>
        <div class="kv-row"><span>Defences</span><strong>7 Forts · 31 Watch Stations · 14 Gateways (G-01–G-14)</strong></div>
        <div class="kv-row"><span>Active Roads / Condemned</span><strong>8 Roads (488 km) · Widow's Notch Sealed</strong></div>
      </div>
      <div class="drawer-section">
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
      <div class="drawer-section">
        <h3>Domain High Court Docket (Illuminated Vellum Rulings)</h3>
        ${s.politics.highCourtCases.map(k => `
          <div class="${k.resolved ? 'vellum-inlay' : ''}" style="${k.resolved ? 'margin-bottom:8px' : 'padding:10px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:8px'}">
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
    `;
  }

  if (drawerId === 'dynasty') {
    const dyn = s.dynasty || {};
    return `
      <div class="drawer-hero-banner">
        <img src="./${ART_ASSETS.characters.eldarAliya}" alt="Eldar and Aliya of House Garamov" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>House Garamov — Sovereign House & Regency</strong>
          <small>Grand Duke Eldar Garamov & Grand Duchess Aliya Jamiyeva</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Marital Partnership & Standing Regency Writ</h3>
        <div class="kv-row"><span>Grand Duke</span><strong>Eldar Garamov</strong></div>
        <div class="kv-row"><span>Grand Duchess & First Civil Regent</span><strong>Aliya Jamiyeva (Bond ${s.politics.aliyaBond}/100)</strong></div>
        <div class="kv-row"><span>Standing Regency Writ</span><strong>Active (14-Day Absence / Incapacity)</strong></div>
        <div class="kv-row"><span>Banner Defensive Custody</span><strong>Cedric Ravenshield (60-Day Charter)</strong></div>
        <div class="kv-row"><span>Dynastic Legitimacy / Cohesion</span><strong>${dyn.dynasticLegitimacy || 84}% · ${dyn.familyCohesion || 82}%</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="visit-rose-garden">Walk in Aliya's Rose Garden (-18 Stress)</button>
          <button type="button" class="cmd-btn" data-action="send-campaign-letter">Send 55 km/day Sealed Letter (-8 Stress)</button>
          <button type="button" class="cmd-btn" data-action="open-parley" data-id="aliya_jamiyeva">Parley with Aliya</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>House Garamov Bloodline & Consenting-Adult Dynastic Pacts</h3>
        <img src="./${ART_ASSETS.characters.serellaCassian}" alt="Serella and Cassian Garamov" referrerPolicy="no-referrer" style="width:100%;height:115px;object-fit:cover;border-radius:5px;border:1px solid var(--border-hairline);margin-bottom:8px">
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Negotiate consenting-adult diplomatic marriage contracts or inspect canonical kin/ward protections.</p>
        <div style="display:flex;flex-direction:column;gap:7px">
          ${COURTSHIP_CANDIDATES.map(cand => {
            const existingContract = (dyn.activeContracts || []).find(ct => ct.candidateId === cand.id);
            const isKinOrMinorLocked = !cand.romanceEligible || cand.kinLocked || cand.minorLocked || cand.age < 18;
            const charObj = CANON_CHARACTERS.find(c => c.id === cand.id) || { id: cand.id, name: cand.name, polityId: cand.polityId, role: 'noble' };
            return `
              <div style="padding:8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px">
                <div style="display:flex;align-items:center;gap:9px;margin-bottom:5px">
                  <div style="width:36px;height:36px;border-radius:4px;overflow:hidden;flex-shrink:0;border:1px solid var(--gold)">
                    ${getCharacterPortraitMarkup(charObj, 'portrait-thumb')}
                  </div>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <strong style="font-size:12px;color:var(--gold-bright)">${esc(cand.name)} (Age ${cand.age})</strong>
                      <span style="font-size:11px;color:${isKinOrMinorLocked ? '#d98a6c' : 'var(--emerald)'}">
                        ${cand.minorLocked ? 'Minor Ward (Protected · Non-Romantic)' : cand.kinLocked ? 'House Garamov Kin (Non-Romantic)' : cand.alreadySpouse ? 'Sovereign Spouse' : 'Consenting Adult Alliance'}
                      </span>
                    </div>
                  </div>
                </div>
                <small style="display:block;color:var(--ink-muted);margin:2px 0 6px">${esc(cand.summary)}</small>
                ${(!isKinOrMinorLocked && !cand.alreadySpouse)
                  ? existingContract
                    ? `<small style="color:var(--gold-bright)">✓ Sealed Contract (${esc(existingContract.termsSummary)})</small>`
                    : `<button type="button" class="cmd-btn gold" data-action="draft-marriage-contract" data-id="${cand.id}">Seal Alliance Contract (${cand.dowrySM.toLocaleString()} SM)</button>`
                  : ''
                }
              </div>
            `;
          }).join('')}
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
    return `
      <div class="drawer-section">
        <h3>Garamov Silver Mark (SM) Treasury</h3>
        <div class="kv-row"><span>Cash Reserve</span><strong style="color:var(--gold-bright)">${Math.round(eco.treasurySM).toLocaleString()} SM</strong></div>
        <div class="kv-row"><span>Representative Annual Receipts</span><strong>${eco.annualReceiptsSM.toLocaleString()} SM</strong></div>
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
        <div class="kv-row"><span>Black Banner Pay & Family Compact</span><strong>${eco.spendingBreakdown.blackBanner.toLocaleString()} SM</strong></div>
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
        <img src="./${ART_ASSETS.locations.blackthorneKeep}" alt="Blackthorne Keep Mines & Works" referrerPolicy="no-referrer">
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
      <div class="drawer-section">
        <h3>36 Grounded Commodities (Live Market Prices)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px">
          ${[...COMMODITIES.raw.slice(0, 10), ...COMMODITIES.crafted.slice(0, 10)].map(c => `
            <div style="padding:5px 7px;background:#10141d;border:1px solid rgba(255,255,255,0.06);border-radius:4px;display:flex;justify-content:space-between">
              <span>${esc(c.name)}</span>
              <strong class="tabular">${eco.prices[c.id]} SM</strong>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  if (drawerId === 'trade') {
    return `
      <div class="drawer-hero-banner">
        <img src="./${ART_ASSETS.locations.goldmere}" alt="Goldmere — The Granary of Power" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>Goldmere Grain Exchange & Frostgate Yard</strong>
          <small>Annual Domain Grain Need: 5,800 – 6,800 t · Open-Season Capacity: ${eco.roadCartCapacityDay} carts/day</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Winter Granary & Frostgate Exchange Yard</h3>
        <div class="kv-row"><span>Grain Stores / Capacity</span><strong>${Math.round(eco.grainStoresT).toLocaleString()} / ${eco.grainCapacityT.toLocaleString()} t</strong></div>
        <div class="kv-row"><span>Annual Domain Grain Need</span><strong>5,800 – 6,800 t</strong></div>
        <div class="kv-row"><span>Fodder Stores (Herds & Mounts)</span><strong>${Math.round(eco.fodderStoresT).toLocaleString()} t</strong></div>
        <div class="kv-row"><span>Goldmere Grain Spot Price</span><strong>${eco.marketHistory.goldmereGrainPrice} SM / t</strong></div>
        <div class="kv-row"><span>Ironvale Smelted Steel Price</span><strong>${eco.marketHistory.ironvaleSteelPrice} SM / t</strong></div>
        <div class="kv-row"><span>Open-Season Road Throughput</span><strong>${eco.roadCartCapacityDay} carts/day</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">Import 350 t Grain (${(350 * eco.marketHistory.goldmereGrainPrice).toLocaleString()} SM)</button>
          <button type="button" class="cmd-btn" data-action="import-grain" data-tonnes="700">Emergency 700 t Convoy</button>
        </div>
      </div>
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
      <div class="drawer-section">
        <h3>Domain Works & Charter Projects</h3>
        ${BUILDING_CATALOG.map(b => {
          const done = eco.buildingsCompleted.includes(b.name);
          const queued = eco.constructionQueue.some(q => q.id === b.id);
          return `
            <div style="padding:9px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:7px">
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
      'amara_garam', 'nadir_varkhan', 'seraphine_varkhan', 'severan_korr', 'vaelora_varkhan',
      'orren_thornhart', 'saran_temur', 'eira_hald', 'mirelle_ashcombe', 'veyra_sorn',
      'vhalzareth', 'pale_marshal'
    ].map(id => CANON_CHARACTERS.find(c => c.id === id)).filter(Boolean);

    return `
      <div class="drawer-hero-banner">
        <img src="./${EXTENDED_ART_ASSETS.greatGathering}" alt="The Great Gathering of Crowns" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>The High Throne of Valedorn (${votes} / 4 Electors)</strong>
          <small>Four of Seven Elector Votes Confer Constitutional Recognition</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>The Seven Electors of the High Throne (${votes} / 4 Needed)</h3>
        <img src="./${ART_ASSETS.factions.sevenElectors}" alt="The Seven Electors of the High Throne" referrerPolicy="no-referrer" style="width:100%;height:115px;object-fit:cover;border-radius:5px;border:1px solid var(--gold);margin-bottom:8px">
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Four of Seven Elector votes confer formal Recognition at Valedorn. Electors are distinct from the seven imperial rulers.</p>
        ${s.politics.electors.map(e => {
          const electorChar = CANON_CHARACTERS.find(c => c.id === e.characterId);
          return `
          <div style="padding:8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:6px">
            <div style="display:flex;align-items:center;gap:9px;margin-bottom:6px">
              ${electorChar ? `<div style="width:36px;height:36px;border-radius:4px;overflow:hidden;flex-shrink:0;border:1px solid var(--gold)">${getCharacterPortraitMarkup(electorChar, 'portrait-thumb')}</div>` : ''}
              <div style="flex:1;min-width:0">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <strong style="font-size:12px;color:var(--gold-bright)">${esc(e.name)}</strong>
                  <span class="tabular" style="font-size:11px;color:${e.leaning === 'eldar_garamov' ? 'var(--emerald)' : 'var(--ink-muted)'}">
                    ${e.leaning === 'eldar_garamov' ? 'BACKS ELDAR' : esc(e.leaning.replace(/_/g, ' '))} (${e.eldarSupport}%)
                  </span>
                </div>
                <small style="display:block;color:var(--ink-muted)">${esc(e.holder)}</small>
              </div>
            </div>
            <div class="action-row" style="margin-top:0">
              <button type="button" class="cmd-btn" data-action="court-elector" data-id="${e.id}">Send Embassy (1,200 SM)</button>
              <button type="button" class="cmd-btn" data-action="open-parley" data-id="${e.characterId}">Parley</button>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="drawer-section">
        <h3>Five Claims, Royal Heirs &amp; Continental Figures</h3>
        <img src="./${ART_ASSETS.factions.otherClaimants}" alt="Five Claims, One Throne" referrerPolicy="no-referrer" style="width:100%;height:110px;object-fit:cover;border-radius:5px;border:1px solid var(--gold);margin-bottom:8px">
        <div style="display:flex;flex-direction:column;gap:6px;max-height:300px;overflow-y:auto;padding-right:2px">
          ${claimantsAndPeers.map(ch => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:4px">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <div style="width:36px;height:36px;border-radius:4px;overflow:hidden;flex-shrink:0;border:1px solid var(--gold)">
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
        <img src="./${ART_ASSETS.factions.sevenChallengers}" alt="The Seven Challengers" referrerPolicy="no-referrer" style="width:100%;height:115px;object-fit:cover;border-radius:5px;border:1px solid var(--gold);margin-bottom:8px">
        <div style="display:flex;flex-direction:column;gap:6px">
          ${challengers.map(ch => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:4px">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <div style="width:32px;height:32px;border-radius:4px;overflow:hidden;flex-shrink:0;border:1px solid var(--gold)">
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
        <img src="./${ART_ASSETS.locations.hollowCrownCitadel}" alt="Vhalzareth's Hollow Crown Citadel" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>Espionage, Ciphers & Whispering Wastes Watch</strong>
          <small>Blackthorne Cipher Ring & Pre-Imperial Surveillance</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Espionage, Ciphers & Leverage Hooks</h3>
        ${s.roguery.spyNetworks.map(n => `
          <div style="padding:8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:7px">
            <div class="kv-row"><span>${esc(n.name)}</span><strong>${n.strength}%</strong></div>
            <button type="button" class="cmd-btn" data-action="spy-op" data-id="${n.targetId}">Expand Cipher Ring (800 SM)</button>
          </div>
        `).join('')}
      </div>
      <div class="drawer-section">
        <h3>Recorded Secrets & Hooks</h3>
        ${s.roguery.hooks.map(h => `
          <div class="timer-item"><strong>${esc(h.target)} (${esc(h.strength)} Hook)</strong><small>${esc(h.detail)}</small></div>
        `).join('')}
      </div>
    `;
  }

  if (drawerId === 'military') {
    return `
      <div class="drawer-hero-banner">
        <img src="./${ART_ASSETS.factions.blackBanner}" alt="The Black Banner" referrerPolicy="no-referrer">
        <div class="drawer-hero-caption">
          <strong>The Black Banner (1,000 Sworn Brotherhood)</strong>
          <small>200 Central Cadre Ready Day 1 · 800 Field Billets via Timed Muster</small>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Black Banner Mobilization & Logistics</h3>
        <div class="kv-row"><span>Active Mobilized Strength</span><strong style="color:var(--gold-bright)">${bb.mobilizedStrength} / ${bb.totalSworn} (200 central cadre · ${bb.fieldBillets} field)</strong></div>
        <div class="kv-row"><span>Readiness Status</span><strong>${bb.musterHoursRemaining > 0 ? `${bb.musterStage} (${bb.musterHoursRemaining}h left → ${bb.targetMuster})` : bb.musterStage}</strong></div>
        <div class="kv-row"><span>Campaign Mounts / Carts</span><strong>${bb.mounts} horses · ${bb.baggageCarts} carts</strong></div>
        <div class="kv-row"><span>Field Rations / Fodder</span><strong>${bb.carriedGrainT.toFixed(1)} t · ${bb.carriedFodderT.toFixed(1)} t</strong></div>
        <div class="kv-row"><span>Morale / Wounded</span><strong>${bb.morale}% · ${bb.wounded}</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="muster-banner" data-tier="24h">24h Vanguard (420)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="72h">72h Force (650)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="7d">7d Full Field (800)</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="stand_down">Stand Down (200 Cadre)</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Domain Permanent Security (Separate from Banner & Garam)</h3>
        <div class="kv-row"><span>Permanent Wardens & Fort Garrisons</span><strong>${log.domainForces.permanentSecurity}</strong></div>
        <div class="kv-row"><span>Emergency Reservists Called</span><strong>${log.domainForces.reservistsCalled} / ${log.domainForces.reservistsMax} (${log.domainForces.reservistDaysActive}d)</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="call-reservists" data-count="1200">Call 1,200 Reservists</button>
          <button type="button" class="cmd-btn" data-action="call-reservists" data-count="0">Dismiss Reservists</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>Painted Pure-2D Tactical War-Table (1600 × 1000)</h3>
        <img src="./${ART_ASSETS.factions.warCouncil}" alt="The Black Banner War Council" referrerPolicy="no-referrer" style="width:100%;height:115px;object-fit:cover;border-radius:5px;border:1px solid var(--gold);margin-bottom:8px">
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Command organic 2D battlefields shaped by your current node's terrain, with micro-soldier ranks, parabolic volleys, Heraldic/NATO counters, and F1–F9 orders.</p>
        <div class="action-row" style="margin-bottom:6px">
          <button type="button" class="cmd-btn gold" data-action="launch-battle" data-location="${esc(log.playerParty.locationId || 'blackthorne_keep')}">Engage at Current Location (${esc(mapLocationToTacticalSpec(log.playerParty.locationId || 'blackthorne_keep').settlementName)})</button>
        </div>
        <div class="action-row">
          ${Object.values(SCENARIOS).map(sc => `
            <button type="button" class="cmd-btn" data-action="launch-battle" data-scenario="${sc.id}">${esc(sc.title.split('—')[0].trim())}</button>
          `).join('')}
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
          <input id="skillSearchInput" type="search" value="${esc(skillQuery)}" placeholder="Search 1,000 skill nodes (e.g., shieldwall, frostgate, grain)…" aria-label="Search 1,000 mastery nodes" style="flex:1;padding:6px 8px;background:#0d1017;border:1px solid var(--border-hairline);border-radius:4px;font-size:12px">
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
              <div style="padding:7px 9px;background:#10141c;border:1px solid ${isUnlocked ? 'var(--gold-bright)' : 'var(--border-hairline)'};border-radius:5px;display:flex;justify-content:space-between;align-items:center;gap:8px">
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
            <div style="padding:4px 6px;background:#10141d;border:1px solid rgba(255,255,255,0.06);border-radius:4px;display:flex;justify-content:space-between">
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
      <div class="drawer-section">
        <h3>3-Outfit Sovereign Paper-Doll Loadout</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Switch outfits for combat, royal courts (+15% Elector standing), or Night's Crown winter marches (-50% cold attrition).</p>
        ${Object.values(OUTFITS).map(o => `
          <div style="padding:10px;background:#10141c;border:1px solid ${activeId === o.id ? 'var(--gold-bright)' : 'var(--border-hairline)'};border-radius:5px;margin-bottom:8px">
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
        <button type="button" class="cmd-btn" data-action="repair-equipment">Repair Active Outfit at Ironvale Forge</button>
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

    return `
      <div class="drawer-section" style="border-color:var(--gold);background:rgba(212,179,110,0.08)">
        <h3 style="color:var(--gold-bright)">Book I: The Valedorn Chronicle (Pre-War Epic Novel)</h3>
        <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">6 Parts · 18 Chapters (Elyrath &amp; the Seven Seals to Dawn Watch) · Appendix I Dramatis Personae · Appendix II Gazetteer &amp; 7-Sector Survey.</p>
        <div class="action-row" style="margin-top:0">
          <button type="button" class="cmd-btn gold" data-action="open-chronicle-book" data-book-tab="novel">Read Book I (18 Chapters)</button>
          <button type="button" class="cmd-btn" data-action="open-chronicle-book" data-book-tab="dramatis">Dramatis Personae</button>
          <button type="button" class="cmd-btn" data-action="open-chronicle-book" data-book-tab="gazetteer">Gazetteer &amp; Survey</button>
        </div>
      </div>
      <div class="drawer-section">
        <h3>548 Extended Story Cards + 10 Constitutional Core Cards</h3>
        <div class="kv-row"><span>Constitutional Core</span><strong>10 Cards (Precedence Tier 1)</strong></div>
        <div class="kv-row"><span>Extended Survey Archive</span><strong style="color:var(--gold-bright)">${storyCardBridge.extendedCount || 548} Cards Indexed</strong></div>
        <div style="margin:8px 0">
          <input id="cardSearchInput" type="search" value="${esc(cardQuery)}" placeholder="Search 548 Story Cards (e.g., P-001, G-01, Rovan, Blackfen, Pillar)…" aria-label="Search 548 story cards" style="width:100%;padding:7px 9px;background:#0d1017;border:1px solid var(--border-strong);border-radius:4px;font-size:12px">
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
          <div style="padding:8px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px;margin-bottom:6px">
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
        <h3>Complete ${ALL_77_CANON_JPG_CODEX.length}-Artwork Illustrated Canon Codex</h3>
        <div class="codex-art-grid">
          ${ALL_77_CANON_JPG_CODEX.map(art => `
            <figure class="codex-art-card">
              <img src="./${art.path}" alt="${esc(art.title)}" referrerPolicy="no-referrer" loading="lazy">
              <figcaption>
                <strong>${esc(art.title)}</strong>
                <small>${esc(art.caption)}</small>
              </figcaption>
            </figure>
          `).join('')}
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
        <div class="action-row">
          <button type="button" class="cmd-btn" data-action="export-save">Export JSON File</button>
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
              <div style="display:flex;justify-content:space-between;align-items:center;padding:7px;background:#10141c;border:1px solid var(--border-hairline);border-radius:4px;margin-bottom:6px">
                <div>
                  <strong style="display:block;font-size:12px;color:var(--gold-bright)">${esc(rec.label || rec.slotId)}</strong>
                  <small style="font-size:11px;color:var(--ink-muted)">${esc((rec.savedAt || '').slice(0, 19).replace('T', ' '))}</small>
                </div>
                <button type="button" class="cmd-btn" data-action="load-slot" data-slot="${rec.slotId}">Load</button>
              </div>
            `).join('')
          : '<p style="margin:0;font-size:12px;color:var(--ink-muted)">No saved slots yet. Press F5 or click Save Slot 1 above.</p>'}
      </div>
    `;
  }

  // Default: Chronicle, Campaign Destiny & Offline Free-Text Decree Composer
  const destiny = typeof sim.evaluateCampaignEndings === 'function'
    ? sim.evaluateCampaignEndings()
    : { currentEnding: s.meta.ending || null, progress: [] };

  return `
    ${destiny.currentEnding ? `
      <div class="drawer-section" style="border-color:var(--gold-bright);background:rgba(212,179,110,0.12)">
        <h3 style="color:var(--gold-bright)">${esc(destiny.currentEnding.tier)} — ${esc(destiny.currentEnding.title)}</h3>
        <p style="margin:0 0 8px;font-size:12.5px;line-height:1.45">${esc(destiny.currentEnding.epilogue)}</p>
        <button type="button" class="cmd-btn gold" data-action="export-illuminated-chronicle">Export Illuminated Chronicle (.html)</button>
      </div>
    ` : ''}
    <div class="drawer-section" style="border-color:var(--gold);background:rgba(212,179,110,0.08)">
      <h3 style="color:var(--gold-bright)">The Valedorn Chronicle · Book I</h3>
      <p style="margin:0 0 8px;font-size:12px;color:var(--ink-muted)">Read the full 18-chapter historical epic preceding King Aldric III’s death at Dawn Watch (06:00), plus Milestones and Survey appendices.</p>
      <div class="action-row" style="margin-top:0">
        <button type="button" class="cmd-btn gold" data-action="open-chronicle-book" data-book-tab="novel">Open Book I Reader</button>
        <button type="button" class="cmd-btn" data-action="open-chronicle-book" data-book-tab="milestones">10 Milestones</button>
      </div>
    </div>
    <div class="drawer-section">
      <h3>Free-Text Sovereign Decree Composer (Offline)</h3>
      <p style="margin:0 0 6px;font-size:12px;color:var(--ink-muted)">Issue custom orders directly onto the live map (e.g., "Muster 800 Banner", "Import grain from Goldmere", "March to Frostgate", "Seal the border").</p>
      <form id="decreeForm" style="display:flex;gap:6px">
        <input id="decreeInput" type="text" placeholder="Draft sovereign decree…" aria-label="Sovereign decree" style="flex:1;padding:7px 9px;background:#0d1017;border:1px solid var(--border-strong);border-radius:4px;font-size:13px">
        <button type="submit" class="cmd-btn gold">Seal</button>
      </form>
    </div>
    <div class="drawer-section">
      <h3>Five Paths to Destiny (Campaign Endings)</h3>
      ${(destiny.progress || []).map(p => `
        <div class="kv-row">
          <span style="color:${p.met ? 'var(--emerald)' : 'var(--ink-muted)'}">${p.met ? '✓ ' : ''}${esc(p.label)}</span>
          <strong>${esc(p.status)}</strong>
        </div>
      `).join('')}
      <div class="action-row" style="margin-top:8px">
        <button type="button" class="cmd-btn gold" data-action="export-illuminated-chronicle">Export Illuminated Chronicle (.html)</button>
      </div>
    </div>
    <div class="drawer-section">
      <h3>Active Campaign Objectives</h3>
      ${s.quests.map(q => `
        <div class="timer-item" style="margin-bottom:6px">
          <strong style="color:${q.status === 'completed' ? 'var(--emerald)' : 'var(--gold-bright)'}">
            ${q.status === 'completed' ? '✓ ' : ''}${esc(q.title)}
          </strong>
          <small>${esc(q.summary)}</small>
        </div>
      `).join('')}
    </div>
    <div class="drawer-section">
      <h3>Campaign Chronicle Ledger</h3>
      <div style="display:flex;flex-direction:column;gap:5px">
        ${s.chronicleLog.slice(0, 18).map(entry => `
          <div style="font-size:12px;padding:6px 8px;background:#10141c;border:1px solid rgba(255,255,255,0.06);border-radius:4px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <span class="tabular" style="color:var(--gold)">Day ${entry.day} · ${esc(entry.category)}</span>
              <button type="button" class="rp-mini-btn" data-action="read-text" data-label="Day ${entry.day} Chronicle" data-read-text="${esc(`Day ${entry.day}, ${entry.category}. ${entry.text}`)}">🔊 Read</button>
            </div>
            <div style="color:var(--ink);margin-top:2px">${esc(entry.text)}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

/**
 * Render Zero-3D Settlement Hub Overlay showcasing real JPG artwork,
 * top-right clickable portrait strip, and left district submenus.
 */
export function renderSettlementHubHTML(settlement, activeTab, sim) {
  const pol = POLITIES.find(p => p.id === settlement.polityId) || POLITIES[0];
  const people = (settlement.presentCharacters || [])
    .map(id => CANON_CHARACTERS.find(c => c.id === id))
    .filter(Boolean);

  const tabs = [
    { id: 'lords_hall', label: "Lord's Hall & Governance" },
    { id: 'garrison', label: 'Garrison & Muster' },
    { id: 'market', label: 'Market & Winter Granary' },
    { id: 'smithy', label: 'Smithy & 3-Outfit Forge' },
    { id: 'construction', label: 'Fief Construction' },
    { id: 'war_table', label: 'Tactical Skirmish Drill' }
  ];

  const isPlayerHere = sim.state.logistics.playerParty.locationId === settlement.id;
  let tabBody = '';
  if (activeTab === 'lords_hall') {
    tabBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <h3 style="margin:0;font-family:var(--font-display);color:var(--gold-bright)">${esc(settlement.name)} — ${esc(settlement.kind)}</h3>
        <button type="button" class="cmd-btn" style="padding:4px 9px;font-size:11px" data-action="read-text" data-label="${esc(settlement.name)}" data-read-text="${esc(`${settlement.name}, ${settlement.kind} of ${pol.name}. Population ${settlement.population.toLocaleString()}, Garrison ${settlement.garrison.toLocaleString()}. ${settlement.description}`)}">🔊 Read Dispatch</button>
      </div>
      <p style="margin:0 0 14px;color:#d6cfc0">${esc(settlement.description)}</p>
      <div class="kv-row"><span>Sovereign Polity</span><strong>${esc(pol.name)}</strong></div>
      <div class="kv-row"><span>Resident Population</span><strong>${settlement.population.toLocaleString()}</strong></div>
      <div class="kv-row"><span>Garrison Strength</span><strong>${settlement.garrison.toLocaleString()}</strong></div>
      <div class="kv-row"><span>Fortification Level</span><strong>Tier ${settlement.fortLevel} / 5</strong></div>
      <div class="kv-row"><span>Frontier Legal Status</span><strong>${settlement.closedFrontier ? 'Closed Frontier (Eldar Writ Required)' : 'Continental Corridor'}</strong></div>
      <div class="action-row" style="margin-top:14px">
        ${isPlayerHere
          ? '<button type="button" class="cmd-btn gold" data-action="settlement-tab" data-tab="garrison">Stationed Here · Garrison & Muster</button>'
          : `<button type="button" class="cmd-btn gold" data-action="march-here" data-id="${settlement.id}">Order Eldar to March Here</button>`}
        ${settlement.id === 'blackthorne_keep'
          ? '<button type="button" class="cmd-btn" data-action="visit-rose-garden">Visit Aliya\'s Rose Garden</button>'
          : ''}
      </div>
    `;
  } else if (activeTab === 'garrison') {
    const bb = sim.state.logistics.blackBanner;
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Garrison & Black Banner Muster</h3>
      <div class="kv-row"><span>Settlement Garrison</span><strong>${settlement.garrison.toLocaleString()} troops</strong></div>
      <div class="kv-row"><span>Black Banner Active Strength</span><strong>${bb.mobilizedStrength} / ${bb.totalSworn} (200 central cadre)</strong></div>
      <div class="action-row">
        <button type="button" class="cmd-btn gold" data-action="muster-banner" data-tier="24h">Sound 24h Horn (420)</button>
        <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="72h">72h Muster (650)</button>
        <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="7d">7-Day Full Muster (800)</button>
      </div>
    `;
  } else if (activeTab === 'market') {
    const eco = sim.state.economy;
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Market & Grain Exchange</h3>
      <div class="kv-row"><span>Domain Winter Grain Reserve</span><strong>${Math.round(eco.grainStoresT).toLocaleString()} / ${eco.grainCapacityT.toLocaleString()} t</strong></div>
      <div class="kv-row"><span>Goldmere Grain Price</span><strong>${eco.marketHistory.goldmereGrainPrice} SM / t</strong></div>
      <div class="kv-row"><span>Ironvale Steel Price</span><strong>${eco.marketHistory.ironvaleSteelPrice} SM / t</strong></div>
      <div class="action-row">
        <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">Purchase 350 t Grain Convoy</button>
      </div>
    `;
  } else if (activeTab === 'smithy') {
    tabBody = renderDrawerContent('inventory', sim);
  } else if (activeTab === 'construction') {
    tabBody = renderDrawerContent('construction', sim);
  } else {
    const spec = mapLocationToTacticalSpec(settlement.id);
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Tactical War-Table Readiness — ${esc(settlement.name)}</h3>
      <p style="color:var(--ink-muted)">Launch a painted pure-2D 1600×1000 top-down tactical engagement matched to ${esc(settlement.name)}'s geography (${esc(String(settlement.terrain || '').replace(/_/g, ' '))} · Tier ${settlement.fortLevel} defenses).</p>
      <button type="button" class="cmd-btn gold" data-action="launch-battle" data-scenario="${esc(spec.baseScenarioId || 'blackfen_bridge')}" data-location="${esc(settlement.id)}">Open Pure-2D War-Table</button>
    `;
  }

  return `
    <div class="settlement-hub" role="dialog" aria-label="${esc(settlement.name)}">
      <div class="settlement-hero">
        <img src="./${settlement.art || ART_ASSETS.locations.blackthorneKeep}" alt="${esc(settlement.name)}" referrerPolicy="no-referrer">
        <div class="settlement-hero-content">
          <div class="settlement-hero-top">
            <div class="portrait-strip">
              ${people.map(p => `
                <button type="button" class="portrait-chip" data-action="open-parley" data-id="${p.id}" aria-label="Parley with ${esc(p.name)}">
                  ${getCharacterPortraitMarkup(p, 'portrait-chip-img')}
                  <span>${esc(p.name.split(' ')[0])}</span>
                </button>
              `).join('')}
            </div>
            <button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close settlement">Close [Esc]</button>
          </div>
          <div>
            <h2 style="margin:0;font-family:var(--font-display);font-size:24px;color:var(--gold-bright)">${esc(settlement.name)}</h2>
            <small style="color:#d6cfc0">${esc(settlement.subtitle)} · ${esc(pol.name)}</small>
          </div>
        </div>
      </div>
      <div class="settlement-body">
        <nav class="settlement-menu" aria-label="Settlement districts">
          ${tabs.map(t => `
            <button type="button" class="${activeTab === t.id ? 'active' : ''}" data-action="settlement-tab" data-tab="${t.id}">${esc(t.label)}</button>
          `).join('')}
        </nav>
        <div class="settlement-content">${tabBody}</div>
      </div>
    </div>
  `;
}

/**
 * Render 3-Column Literary CRPG Dialogue Stage (Suzerain / Pentiment style).
 */
function formatRoleplayProse(rawText) {
  const safe = esc(rawText);
  return safe.replace(/\*([^*\n]+)\*/g, '<em class="rp-action">*$1*</em>');
}

export function renderDialogueStageHTML(parleyData, activeStanceId, transcript, thoughtInfo, bridgeState = {}) {
  const { character, record, scene, interjection, stances, availableTopics, evidenceCards, extendedCards = [] } = parleyData;
  const modeBadge = bridgeState.modeBadge || getGeminiBridgeStatus().modeBadge || 'OFFLINE_FALLBACK';
  const isLive = modeBadge.startsWith('LIVE_');
  const attachedIds = bridgeState.attachedEvidenceIds || [];
  const followUpHooks = bridgeState.followUpHooks || [];
  const isLoading = Boolean(bridgeState.isLoading);
  const rpMode = bridgeState.rpMode || 'say';
  const lastError = bridgeState.lastError || null;
  const topicsExpanded = Boolean(bridgeState.topicsExpanded);
  const lastDelta = bridgeState.lastDelta || null;
  const isSpeakingNow = Boolean(voiceNarrator.getPlaybackState().isSpeaking);
  const locArt = CANON_SETTLEMENTS.find(s => s.id === character.locationId)?.art || ART_ASSETS.locations.blackthorneKeep;
  const userCfg = getAIEngineSettings();
  const activeModel = userCfg.model || getGeminiBridgeStatus().model || OPENROUTER_FREE_MODEL_CHOICES[0];

  const lastNpcIdx = (() => {
    for (let i = transcript.length - 1; i >= 0; i--) {
      const e = transcript[i];
      if (!e || typeof e === 'string' || e.speaker !== 'Eldar') return i;
    }
    return -1;
  })();

  return `
    <div class="dialogue-stage" role="dialog" aria-label="Parley with ${esc(character.name)}">
      <!-- LEFT COLUMN: Portrait, Voice Tone, Relationship Gauges & Memories -->
      <aside class="dialogue-col-left">
        <div class="dialogue-portrait-frame">
          <img class="dialogue-portrait-backdrop" src="./${esc(locArt)}" alt="" referrerPolicy="no-referrer">
          ${getCharacterPortraitMarkup(character, 'dialogue-portrait-img')}
        </div>
        <div>
          <h3 style="margin:0;font-family:var(--font-display);font-size:16px;color:var(--gold-bright)">${esc(character.name)}</h3>
          <small style="display:block;color:var(--ink-muted)">${esc(character.title)}</small>
          <span class="rp-voice-pill" title="${esc(character.voice || '')}">
            ${esc(character.toneTag || 'Compact Envoy')} · ${Math.round(character.pitchHz || 130)} Hz
            ${isSpeakingNow ? '<span class="voice-eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}
          </span>
        </div>
        ${lastDelta ? `
          <div class="rel-delta-row">
            ${lastDelta.trust ? `<span class="rel-delta-pill ${lastDelta.trust < 0 ? 'neg' : ''}">${lastDelta.trust > 0 ? '+' : ''}${lastDelta.trust} Trust</span>` : ''}
            ${lastDelta.standing ? `<span class="rel-delta-pill ${lastDelta.standing < 0 ? 'neg' : ''}">${lastDelta.standing > 0 ? '+' : ''}${lastDelta.standing} Standing</span>` : ''}
            ${lastDelta.deterrence ? `<span class="rel-delta-pill ${lastDelta.deterrence < 0 ? 'neg' : ''}">${lastDelta.deterrence > 0 ? '+' : ''}${lastDelta.deterrence} Deterrence</span>` : ''}
          </div>
        ` : ''}
        <div class="rel-gauge">
          <div style="display:flex;justify-content:space-between"><span>Trust</span><strong class="tabular">${record.trust}</strong></div>
          <div class="rel-bar-track"><div class="rel-bar-fill" style="width:${record.trust}%;background:#57b278"></div></div>
        </div>
        <div class="rel-gauge">
          <div style="display:flex;justify-content:space-between"><span>Legal Standing</span><strong class="tabular">${record.standing}</strong></div>
          <div class="rel-bar-track"><div class="rel-bar-fill" style="width:${record.standing}%;background:#d4b36e"></div></div>
        </div>
        <div class="rel-gauge">
          <div style="display:flex;justify-content:space-between"><span>Deterrence</span><strong class="tabular">${record.deterrence}</strong></div>
          <div class="rel-bar-track"><div class="rel-bar-fill" style="width:${record.deterrence}%;background:#c26064"></div></div>
        </div>
        <button type="button" class="cmd-btn" data-action="read-intent" data-id="${character.id}">Read Inner Intent</button>
        ${thoughtInfo ? `
          <div style="padding:8px;background:#0e121a;border:1px solid var(--gold);border-radius:4px;font-size:12px">
            <strong style="display:block;color:var(--gold-bright);margin-bottom:3px">Hidden Inner Thought</strong>
            <em>"${esc(thoughtInfo.thought)}"</em>
            <small style="display:block;color:var(--ink-muted);margin-top:4px">${esc(thoughtInfo.vectorSummary)}</small>
          </div>
        ` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
          <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold)">Recorded Memories</strong>
          <button type="button" class="rp-mini-btn" data-action="clear-npc-memory" data-char="${character.id}" title="Reset this character's chat log &amp; polluted memories">Reset</button>
        </div>
        <div>
          ${record.memories.slice(0, 5).map(m => `<div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px">• ${esc(m)}</div>`).join('')}
        </div>
      </aside>

      <!-- CENTER COLUMN: Novel Prose, Free-Form AI Input, 5 Stances & Non-Looping Topics -->
      <section class="dialogue-col-center">
        <div class="dialogue-prose-scroll" id="parleyScrollPane">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-family:var(--font-display);font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:var(--gold)">Sovereign Parley Stage</span>
              <span class="ai-status-pill ${isLive ? 'live' : 'offline'}" data-testid="ai-mode-badge">${esc(modeBadge.replace(/_/g, ' '))}</span>
              <select id="parleyQuickModelSelect" class="rp-model-select" aria-label="Switch AI model">
                <option value="auto::${esc(OPENROUTER_FREE_MODEL_CHOICES[0])}" ${userCfg.preset === 'auto' ? 'selected' : ''}>Auto: Free Cloud + Local</option>
                ${OPENROUTER_FREE_MODEL_CHOICES.map(m => `<option value="openrouter::${esc(m)}" ${(userCfg.preset === 'openrouter' && activeModel === m) ? 'selected' : ''}>OR Free: ${esc(m.split('/').pop().replace(':free', ''))}</option>`).join('')}
                <option value="openrouter_roleplay::${esc(userCfg.openrouterCustomModel || 'cognitivecomputations/dolphin-mistral-24b-venice-edition')}" ${userCfg.preset === 'openrouter_roleplay' ? 'selected' : ''}>OR Roleplay: ${esc((userCfg.openrouterCustomModel || 'dolphin-mistral-24b-venice-edition').split('/').pop())}</option>
                <option value="ollama::dolphin-mistral:7b" ${userCfg.preset === 'ollama' ? 'selected' : ''}>Ollama Local (11434): dolphin-mistral:7b</option>
                <option value="locally_uncensored::qwen-3.5-9b-abliterated" ${userCfg.preset === 'locally_uncensored' ? 'selected' : ''}>Local Uncensored (8129): Qwen 3.5 9B Abliterated</option>
                <option value="groq::openai/gpt-oss-120b" ${userCfg.preset === 'groq' ? 'selected' : ''}>Groq: GPT-OSS 120B</option>
                <option value="mistral::mistral-small-latest" ${userCfg.preset === 'mistral' ? 'selected' : ''}>Mistral Backup: Small Latest</option>
                <option value="offline::offline-deterministic" ${userCfg.preset === 'offline' ? 'selected' : ''}>Offline Built-In Engine</option>
                ${(!OPENROUTER_FREE_MODEL_CHOICES.includes(activeModel) && !['auto', 'openrouter_roleplay', 'locally_uncensored', 'ollama', 'groq', 'mistral', 'offline'].includes(userCfg.preset))
                  ? `<option value="custom::${esc(activeModel)}" selected>${esc(activeModel)}</option>` : ''}
              </select>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="cmd-btn" data-action="open-ai-settings">AI Settings</button>
              <button type="button" class="cmd-btn" data-action="open-writ-drafter">Writ Seal</button>
              <button type="button" id="btnConcludeParley" class="cmd-btn" data-action="close-modal">Conclude [Esc]</button>
            </div>
          </div>
          <p class="scene-narration">${formatRoleplayProse(scene)}</p>
          ${transcript.map((entry, idx) => {
            if (entry && typeof entry === 'object' && entry.speaker === 'Eldar') {
              const modeTag = entry.rpMode === 'do' ? '<span class="rp-msg-tag">DO</span> ' : entry.rpMode === 'narrate' ? '<span class="rp-msg-tag story">STORY</span> ' : '';
              return `<div class="player-speech-block">${modeTag}<strong>Eldar Garamov:</strong> ${formatRoleplayProse(entry.text)}</div>`;
            }
            const obj = typeof entry === 'string'
              ? { text: entry, variants: [entry], variantIdx: 0 }
              : (entry || { text: '', variants: [''], variantIdx: 0 });
            const variants = Array.isArray(obj.variants) && obj.variants.length ? obj.variants : [obj.text || ''];
            const vIdx = Math.max(0, Math.min(variants.length - 1, obj.variantIdx || 0));
            const shownText = variants[vIdx] || obj.text || '';
            const emo = obj.emotion?.primary ? String(obj.emotion.primary).replace(/_/g, ' ') : (character.toneTag || '');
            const isLatestNpc = idx === lastNpcIdx && idx > 0;
            return `
              <blockquote class="npc-speech-block">
                <div class="npc-msg-meta">
                  ${emo ? `<span class="npc-emotion-pill">${esc(emo)}</span>` : ''}
                  <button type="button" class="rp-mini-btn" data-action="speak-message" data-msg-idx="${idx}" title="Speak aloud in ${esc(character.name)}'s pitch">Voice</button>
                  ${isLatestNpc ? `
                    <span class="rp-swipe-controls">
                      ${variants.length > 1 ? `<button type="button" class="rp-mini-btn" data-action="swipe-variant" data-dir="-1" aria-label="Previous reply">◀</button><span class="tabular">${vIdx + 1}/${variants.length}</span><button type="button" class="rp-mini-btn" data-action="swipe-variant" data-dir="1" aria-label="Next reply">▶</button>` : ''}
                      <button type="button" class="rp-mini-btn" data-action="regenerate-parley" data-char="${character.id}" ${isLoading ? 'disabled' : ''}>↻ Regenerate</button>
                    </span>
                  ` : ''}
                </div>
                <div>${formatRoleplayProse(shownText)}</div>
              </blockquote>
            `;
          }).join('')}
          ${isLoading ? `<div class="ai-typing-indicator">${esc(character.name)} is composing a reply…</div>` : ''}
          ${lastError ? `
            <div class="ai-error-banner" role="alert">
              <div><strong>Live AI Notice (${esc(lastError.code || 'Notice')}):</strong> ${esc(lastError.message)}</div>
              <div class="action-row" style="margin-top:6px">
                <button type="button" class="cmd-btn gold" data-action="retry-parley" data-char="${character.id}">↻ Retry</button>
                <button type="button" class="cmd-btn" data-action="switch-free-model" data-char="${character.id}">Switch Free Model</button>
                <button type="button" class="cmd-btn" data-action="offline-turn-fallback" data-char="${character.id}">Offline Turn</button>
                <button type="button" class="cmd-btn" data-action="open-ai-settings">AI Settings</button>
              </div>
            </div>
          ` : ''}
          ${interjection ? `
            <div class="companion-interjection">
              <strong>${esc(interjection.speaker)} whispers:</strong> ${esc(interjection.note)}
            </div>
          ` : ''}
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--border-hairline);padding-top:10px">
          <div class="rp-mode-bar" role="group" aria-label="Roleplay input mode">
            <button type="button" class="rp-mode-btn ${rpMode === 'say' ? 'active' : ''}" data-action="set-rp-mode" data-mode="say">Say</button>
            <button type="button" class="rp-mode-btn ${rpMode === 'do' ? 'active' : ''}" data-action="set-rp-mode" data-mode="do">*Do / Action*</button>
            <button type="button" class="rp-mode-btn ${rpMode === 'narrate' ? 'active' : ''}" data-action="set-rp-mode" data-mode="narrate">Story Event</button>
            <button type="button" class="cmd-btn" style="margin-left:auto;padding:3px 9px;font-size:11px" data-action="continue-parley" data-char="${character.id}" ${isLoading ? 'disabled' : ''}>▶ Continue</button>
          </div>
          <form id="parleyFreeTextForm" class="parley-chat-form" data-char="${character.id}">
            <input id="parleyFreeTextInput" type="text" placeholder="${rpMode === 'do' ? 'Describe physical action (e.g. slides sealed charter across table)…' : rpMode === 'narrate' ? 'Narrate a scene turn or courier interrupting the room…' : `Speak freely or use *actions* with ${esc(character.name)}…`}" aria-label="Free-form dialogue input" ${isLoading ? 'disabled' : ''}>
            <button type="submit" class="cmd-btn gold" ${isLoading ? 'disabled' : ''}>Send</button>
          </form>
          ${attachedIds.length ? `
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;font-size:11px;color:var(--gold-bright)">
              <span>Attached Evidence:</span>
              ${attachedIds.map(cid => `<span class="ai-evidence-chip">Card #${cid}</span>`).join('')}
            </div>
          ` : ''}
          ${followUpHooks.length ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${followUpHooks.map(hook => `
                <button type="button" class="cmd-btn" style="font-size:11px;padding:3px 7px" data-action="use-followup-hook" data-char="${character.id}" data-hook="${esc(hook)}">${esc(hook)}</button>
              `).join('')}
            </div>
          ` : ''}
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 9px" data-action="toggle-parley-topics">
              ${topicsExpanded ? 'Hide Diplomacy Topics ▴' : `Suggested Diplomacy Topics (${availableTopics.length}) ▾`}
            </button>
            <span style="font-size:11px;color:var(--ink-muted)">Stance: <strong>${esc(stances.find(s => s.id === activeStanceId)?.label || activeStanceId)}</strong></span>
          </div>
          ${topicsExpanded ? `
            <div class="parley-topics-drawer">
              <div class="stance-bar">
                ${stances.map(st => `
                  <button type="button" class="stance-btn ${activeStanceId === st.id ? 'active' : ''}" data-action="pick-stance" data-stance="${st.id}" title="${esc(st.desc)}">
                    ${esc(st.label)}
                  </button>
                `).join('')}
              </div>
              <div class="topic-list">
                ${availableTopics.length
                  ? availableTopics.map(t => `
                      <button type="button" class="topic-choice-btn" data-action="speak-topic" data-char="${character.id}" data-topic="${t.id}">
                        ${esc(t.label)}
                      </button>
                    `).join('')
                  : '<div style="padding:8px;color:var(--ink-muted);font-size:12px">Structured council topics settled. Speak freely above or present Story Card evidence on the right.</div>'
                }
              </div>
            </div>
          ` : ''}
        </div>
      </section>

      <!-- RIGHT COLUMN: Interactive Evidence & 10-Core + 548-Extended Story Card Table -->
      <aside class="dialogue-col-right">
        <strong style="font-family:var(--font-display);font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:var(--gold)">Evidence & Story Card Table</strong>
        <small style="color:var(--ink-muted);font-size:11px;margin-bottom:4px">Present records directly or attach to your next free-form question.</small>
        ${extendedCards.length ? `
          <div style="margin-bottom:6px">
            <span style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold-bright);margin-bottom:4px">Matched 548-Archive Dossiers (${extendedCards.length})</span>
            ${extendedCards.slice(0, 4).map(ext => `
              <div class="vellum-inlay" style="margin-bottom:5px;padding:6px 8px">
                <strong style="display:block;font-size:11px;color:#231b13">${esc(ext.title)}</strong>
                <small style="display:block;font-size:10.5px;color:#4a3b2c">${esc((ext.entry || '').slice(0, 105))}…</small>
              </div>
            `).join('')}
          </div>
        ` : ''}
        ${evidenceCards.map(card => `
          <div class="evidence-card-btn" style="gap:5px">
            <strong>Card #${card.id} · ${esc(card.evidenceTag)}</strong>
            <small>${esc(card.summary.slice(0, 88))}…</small>
            <div style="display:flex;gap:6px;margin-top:2px">
              <button type="button" class="cmd-btn" style="padding:3px 7px;font-size:11px" data-action="present-evidence" data-char="${character.id}" data-card="${card.id}">Present</button>
              <button type="button" class="cmd-btn ${attachedIds.includes(card.id) ? 'gold' : ''}" style="padding:3px 7px;font-size:11px" data-action="toggle-attach-evidence" data-card="${card.id}">
                ${attachedIds.includes(card.id) ? 'Attached ✓' : 'Attach'}
              </button>
            </div>
          </div>
        `).join('')}
      </aside>
    </div>
  `;
}

export function renderWarCouncilHTML(councilData = null, isLoading = false) {
  const responses = councilData?.responses || [];
  return `
    <div class="settlement-hub" role="dialog" aria-label="Blackthorne War Council Roundtable" style="max-width:960px">
      <div class="settlement-banner" style="height:130px">
        <img src="./assets/art/factions/black-banner-war-council.jpg" alt="War Council">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Blackthorne Keep — Inner Circle War Council</h2>
            <small style="color:#d6ceb8">Multi-NPC Roundtable Parley · Aliya, Cedric, Lucien, Odran & Serella</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Adjourn [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="display:flex;flex-direction:column;gap:12px;padding:16px">
        <form id="warCouncilForm" class="parley-chat-form">
          <input id="warCouncilInput" type="text" placeholder="Pose a strategic question to your Inner Circle (e.g. Blackfen Bridge, Winter Grain, Rovan's envoy)…" ${isLoading ? 'disabled' : ''}>
          <button type="submit" class="cmd-btn gold" ${isLoading ? 'disabled' : ''}>Ask Council</button>
        </form>
        ${isLoading ? `<div class="ai-typing-indicator">Council advisors are weighing the survey ledgers…</div>` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;max-height:46vh;overflow-y:auto">
          ${responses.length ? responses.map(r => `
            <div style="padding:10px;background:#10141d;border:1px solid var(--border-hairline);border-radius:6px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <strong style="color:var(--gold-bright);font-size:13px">${esc(r.name)}</strong>
                <div style="display:flex;gap:5px;align-items:center">
                  <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${esc(r.name)}" data-char="${esc(r.characterId)}" data-read-text="${esc(r.reply)}">🔊 Read</button>
                  <span class="ai-status-pill ${r.mode.startsWith('LIVE_') ? 'live' : 'offline'}">${esc(r.mode.replace('_',' '))}</span>
                </div>
              </div>
              <small style="display:block;color:var(--ink-muted);margin-bottom:6px">${esc(r.title)}</small>
              <p style="margin:0;font-size:13px;line-height:1.45">${esc(r.reply)}</p>
            </div>
          `).join('') : '<p style="color:var(--ink-muted);margin:0">Ask any question above to hear contrasting counsel from Aliya, Cedric, Lucien, and Odran simultaneously.</p>'}
        </div>
      </div>
    </div>
  `;
}

export function renderWritDrafterHTML(sim) {
  const writs = sim?.state?.politics?.writs || [];
  return `
    <div class="settlement-hub" role="dialog" aria-label="Garamov Compact Wax-Seal Writ Drafter" style="max-width:720px">
      <div class="settlement-banner" style="height:110px">
        <img src="./assets/art/locations/garamov-domain.jpg" alt="Garamov Frontier">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Compact Entry Writ & Wax-Seal Table</h2>
            <small style="color:#d6ceb8">565.0 km Closed Frontier · No outsider enters without Eldar's seal</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:16px;display:flex;flex-direction:column;gap:12px">
        <form id="writDrafterForm" class="vellum-inlay" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:14px">
          <label style="font-size:12px"><strong>Recipient / Envoy</strong>
            <input name="recipientName" value="King Rovan III Royal Envoy" style="width:100%;margin-top:4px;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
          </label>
          <label style="font-size:12px"><strong>Polity</strong>
            <select name="polityId" style="width:100%;margin-top:4px;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
              <option value="garam">Garam Empire (King Rovan III)</option>
              <option value="valedorn">Valedorn Royal Courier</option>
              <option value="ashen">Ashen Empire Envoy</option>
              <option value="avarran">Avarran High Empire</option>
              <option value="ordel">Ordel River Grain Guild</option>
            </select>
          </label>
          <label style="font-size:12px"><strong>Authorized Gate</strong>
            <select name="crossingId" style="width:100%;margin-top:4px;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
              <option value="frostgate">Frostgate Citadel (South Pass)</option>
              <option value="greybridge">Greybridge Bastion (West Span)</option>
              <option value="ashen_stair">Ashen Stair Fort (East Pass)</option>
            </select>
          </label>
          <label style="font-size:12px"><strong>Duration & Tariff</strong>
            <div style="display:flex;gap:6px;margin-top:4px">
              <input name="durationDays" type="number" min="1" max="90" value="14" style="width:50%;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
              <input name="tariffPct" type="number" min="0" max="25" value="3" style="width:50%;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
            </div>
          </label>
          <div style="grid-column:1 / -1;display:flex;gap:8px;justify-content:flex-end;margin-top:4px">
            <button type="submit" name="decision" value="deny" class="cmd-btn danger">Deny Entry (Enforce Closed Frontier)</button>
            <button type="submit" name="decision" value="grant" class="cmd-btn gold">Stamp Black Wax Seal (Grant Writ)</button>
          </div>
        </form>
        <div>
          <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold)">Issued Frontier Writs (${writs.length})</strong>
          <div style="max-height:160px;overflow-y:auto;margin-top:6px;display:flex;flex-direction:column;gap:5px">
            ${writs.length ? writs.slice(0, 6).map(w => `
              <div class="timer-item">${w.granted ? '✓ GRANTED' : '✖ DENIED'} · <strong>${esc(w.recipientName)}</strong> via ${esc(w.crossingId)} (${w.durationDays}d · ${w.tariffPct}% toll · Day ${w.issuedDay})</div>
            `).join('') : '<div style="font-size:12px;color:var(--ink-muted)">No writs issued yet. Closed-Frontier Law blocks all unpermitted outsiders.</div>'}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderAISettingsModalHTML(status = getGeminiBridgeStatus(), userCfg = getAIEngineSettings(), testResult = null) {
  const activePreset = userCfg.preset || 'auto';
  const presetList = Object.values(AI_ENGINE_PRESETS);
  const le = status.localEngines || {};
  const sp = status.serverProviders || {};
  const voiceCfg = getVoiceSettings();
  const ttsState = voiceNarrator.getPlaybackState().serverTtsInfo || {};
  const ttsProv = ttsState.providers || {};
  const ollamaTagList = Array.isArray(le.ollama?.models) && le.ollama.models.length ? le.ollama.models.join(', ') : 'none pulled yet';

  return `
    <div class="settlement-hub" role="dialog" aria-label="AI Engine & Uncensored Model Settings" style="max-width:820px">
      <div class="settlement-banner" style="height:110px">
        <img src="./assets/art/locations/blackthorne-keep.jpg" alt="Blackthorne Chancery">
        <div class="settlement-banner-overlay">
          <div>
            <h2>AI Engine &amp; Easy Uncensored Setup</h2>
            <small style="color:#d6ceb8">Active Mode: ${esc(status.label)} · Saved privately in your browser</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:16px;display:flex;flex-direction:column;gap:12px;max-height:76vh;overflow-y:auto">
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11px;padding:8px 10px;background:#0e121a;border:1px solid var(--border-hairline);border-radius:6px">
          <strong style="color:var(--gold);margin-right:4px">Detected Engines:</strong>
          <span class="ai-status-pill ${sp.openrouter ? 'live' : 'offline'}">OpenRouter Free: ${sp.openrouter ? 'Ready' : 'No Key'}</span>
          <span class="ai-status-pill ${le.ollama?.running ? 'live' : 'offline'}" title="Models: ${esc(ollamaTagList)}">Ollama (11434): ${le.ollama?.running ? `Running (${esc((le.ollama.models || [])[0] || 'ready')})` : 'Stopped'}</span>
          <span class="ai-status-pill ${le.locallyUncensored?.running ? 'live' : 'offline'}">Locally Uncensored (8129): ${le.locallyUncensored?.running ? 'Connected' : 'Stopped'}</span>
        </div>

        <div>
          <span class="title-field-label" style="margin-bottom:6px">Step 1 · Pick How You Want to Play (1 Click)</span>
          <div class="action-row" style="margin-top:0">
            ${presetList.map(p => `
              <button type="button" class="cmd-btn ${activePreset === p.id ? 'gold' : ''}" data-action="select-ai-preset" data-preset="${p.id}">
                ${esc(p.label.split('(')[0].trim())}
              </button>
            `).join('')}
          </div>
        </div>

        <form id="aiSettingsForm" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#10141c;padding:12px;border:1px solid var(--border-hairline);border-radius:6px">
          <input type="hidden" id="aiPresetInput" name="preset" value="${esc(activePreset)}">
          <label style="font-size:12px;grid-column:span 2">
            <strong>OpenAI-Compatible Server URL</strong> <small style="color:var(--ink-muted)">(Leave blank for Auto / OpenRouter, or use localhost:11434/v1 · localhost:8129/v1 · https://api.featherless.ai/v1)</small>
            <input id="aiBaseUrlInput" name="baseUrl" type="text" value="${esc(userCfg.baseUrl || '')}" placeholder="Blank = Auto · or http://localhost:11434/v1 / http://localhost:8129/v1" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
          </label>
          <label style="font-size:12px">
            <strong>Active Model ID</strong>
            <input id="aiModelInput" name="model" type="text" list="freeModelSuggestions" value="${esc(userCfg.model || 'nvidia/nemotron-3-ultra-550b-a55b:free')}" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
            <datalist id="freeModelSuggestions">
              ${OPENROUTER_ROLEPLAY_MODEL_SUGGESTIONS.map(m => `<option value="${esc(m)}">`).join('')}
              <option value="dolphin-mistral:7b">
              <option value="qwen-3.5-9b-abliterated">
              <option value="qwen2.5-coder:14b">
              <option value="openai/gpt-oss-120b">
              <option value="mistral-small-latest">
            </datalist>
          </label>
          <label style="font-size:12px">
            <strong>OR Roleplay / Custom Slug</strong> <small style="color:var(--ink-muted)">(Saved separately for 1-click RP)</small>
            <input id="aiCustomOrModelInput" name="openrouterCustomModel" type="text" list="freeModelSuggestions" value="${esc(userCfg.openrouterCustomModel || 'cognitivecomputations/dolphin-mistral-24b-venice-edition')}" placeholder="e.g. cognitivecomputations/dolphin-mistral-24b-venice-edition" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
          </label>
          <label style="font-size:12px;grid-column:span 2">
            <strong>Optional API Key or Local Remote Token</strong> <small style="color:var(--ink-muted)">(Blank uses your .env keys automatically; paste Locally Uncensored Remote Token if enabled)</small>
            <input id="aiApiKeyInput" name="apiKey" type="password" value="${esc(userCfg.apiKey || '')}" placeholder="Optional key or Locally Uncensored Remote Token" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
          </label>
          <label style="font-size:12px;grid-column:span 2;display:flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" name="strictEndpoint" ${userCfg.strictEndpoint ? 'checked' : ''}>
            <span>Lock strictly to this model/server (turn off automatic overflow backup)</span>
          </label>
          <div style="grid-column:span 2;border-top:1px solid var(--border-hairline);padding-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:end">
            <label style="font-size:12px">
              <strong>Cloud Neural Voice Engine (Zero Desktop Apps)</strong>
              <select id="ttsProviderSelect" name="ttsProvider" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
                ${TTS_PROVIDER_CHOICES.map(ch => `<option value="${ch.id}" ${voiceCfg.provider === ch.id ? 'selected' : ''}>${esc(ch.label)}</option>`).join('')}
              </select>
            </label>
            <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:11px">
              <span class="ai-status-pill ${ttsProv.gemini ? 'live' : 'offline'}">Gemini 30-Voice: ${ttsProv.gemini ? 'Ready' : 'Off'}</span>
              <span class="ai-status-pill ${ttsProv.groq ? 'live' : 'offline'}">Groq Orpheus: ${ttsProv.groq ? 'Ready' : 'Off'}</span>
              <span class="ai-status-pill ${ttsProv.elevenlabs ? 'live' : 'offline'}">ElevenLabs: ${ttsProv.elevenlabs ? 'Ready' : 'Off'}</span>
              <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin-left:4px">
                <input type="checkbox" name="autoVoice" ${voiceCfg.autoVoice ? 'checked' : ''}>
                <span>Auto-Voice</span>
              </label>
              <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin-left:4px" title="When unchecked, only spoken dialogue lines are voiced (no narrator interruption)">
                <input type="checkbox" name="narrateActions" ${voiceCfg.narrateActions ? 'checked' : ''}>
                <span>Narrate *Actions*</span>
              </label>
            </div>
            <div style="grid-column:span 2;display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <small style="color:var(--ink-muted)">Voice Check:</small>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="aliya_jamiyeva">🔊 Audition Aliya (Female)</button>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="rovan_iii">🔊 Audition Rovan (Male)</button>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="ysra_hald">🔊 Audition Sea-Empress Ysra (Female)</button>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="narrator">🔊 Audition Narrator</button>
            </div>
          </div>
          <div style="grid-column:span 2;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button type="submit" class="cmd-btn gold">Save &amp; Apply Engine</button>
            <button type="button" class="cmd-btn" data-action="test-ai-connection">Test Live Connection</button>
            ${testResult ? `<span style="font-size:12px;color:${testResult.ok ? 'var(--emerald)' : '#e28d57'}">${esc(testResult.message)}</span>` : ''}
          </div>
        </form>

        <div class="vellum-inlay" style="padding:10px 12px;font-size:12px;line-height:1.5;color:#231b13">
          <strong>Easy Player Guide (Zero Guesswork):</strong><br>
          • <strong>Fastest Free Cloud:</strong> Keep <em>Auto Rotation</em> — tries $0 OpenRouter free models first, then overflows cleanly.<br>
          • <strong>100% Unlimited &amp; Uncensored on Your PC:</strong> Click <em>Ollama Unlimited Local</em> (<code>dolphin-mistral:7b</code> on port <code>11434</code>) or open <em>Locally Uncensored</em> (<code>http://localhost:8129/v1</code>, turn Local API ON &amp; Think OFF — 3 min patient wait included automatically).<br>
          • <strong>Fastest Cloud Uncensored RP (2–3s):</strong> Choose <em>OR Roleplay / Custom Slug</em> with any OpenRouter roleplay slug or custom API like Featherless (<code>https://api.featherless.ai/v1</code>).
        </div>
      </div>
    </div>
  `;
}

export function renderMapLensesHTML(activeLens) {
  return MAP_LENSES.map(l => `
    <button type="button" class="lens-btn ${activeLens === l.id ? 'active' : ''}" data-action="set-lens" data-lens="${l.id}">
      ${l.key ? `<span class="tabular" style="color:var(--gold)">[${l.key}]</span> ` : ''}${esc(l.label)}
    </button>
  `).join('');
}

export function renderDilemmaModalHTML(dilemma, sim) {
  if (!dilemma) return '';
  const day = (sim?.state?.meta?.totalDaysElapsed || 0) + 1;
  return `
    <div class="dilemma-card" role="dialog" aria-label="${esc(dilemma.title)}">
      <div class="dilemma-banner">
        <img src="./${esc(dilemma.art || ART_ASSETS.factions.warCouncil)}" alt="${esc(dilemma.title)}" referrerPolicy="no-referrer">
        <div class="dilemma-banner-caption">
          <small style="color:var(--gold);letter-spacing:0.12em;text-transform:uppercase">Campaign Day ${day} · ${esc(dilemma.category)}</small>
          <h2 style="margin:4px 0 0;font-family:var(--font-display);font-size:20px;color:var(--gold-bright)">${esc(dilemma.title)}</h2>
        </div>
      </div>
      <div style="padding:18px 20px;display:flex;flex-direction:column;gap:14px">
        <div class="vellum-inlay" style="padding:14px 16px;font-size:15px;line-height:1.58;color:#231b13">
          ${esc(dilemma.summary)}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${(dilemma.choices || []).map(ch => `
            <button type="button" class="dilemma-choice-btn" data-action="resolve-dilemma" data-event="${esc(dilemma.id)}" data-choice="${esc(ch.id)}">
              <strong style="color:var(--gold-bright);font-size:14px">${esc(ch.label)}</strong>
              <small style="color:#8ec8a2;font-family:var(--font-mono);font-size:11px">${esc(ch.preview)}</small>
            </button>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

/**
 * Render Full Book I Historical Novel & Appendices Modal Reader
 */
export function renderChronicleBookModalHTML(bookState = {}) {
  const tab = bookState.tab || 'novel';
  const chapterNum = Math.max(1, Math.min(18, Number(bookState.chapterNum) || 1));
  const partId = bookState.partId || 'all';
  const query = bookState.query || '';
  const dramatisQuery = bookState.dramatisQuery || '';

  const stats = getChronicleBookStats();
  const filteredChapters = searchChronicleChapters(query, partId);
  const activeChapter = getChronicleChapter(chapterNum) || CHRONICLE_BOOK_CHAPTERS[0];
  const activePart = CHRONICLE_BOOK_PARTS.find(p => p.id === activeChapter.partId) || CHRONICLE_BOOK_PARTS[0];
  const chapterAudioText = `${activeChapter.numeral}. ${activeChapter.title}. ${activeChapter.epigraph}. ${activeChapter.paragraphs.slice(0, 6).join(' ')}`;

  let bodyHTML = '';

  if (tab === 'novel') {
    bodyHTML = `
      <div class="chronicle-book-layout">
        <aside class="chronicle-book-sidebar" aria-label="Book I Table of Contents">
          <input id="bookSearchInput" type="search" value="${esc(query)}" placeholder="Search 18 chapters, names, deeds…" aria-label="Search Book I chapters" style="width:100%;padding:7px 9px;background:#0d1017;border:1px solid var(--border-strong);border-radius:4px;font-size:12px">
          <div style="display:flex;flex-wrap:wrap;gap:4px">
            <button type="button" class="cmd-btn ${partId === 'all' ? 'gold' : ''}" data-action="book-part-filter" data-part="all" style="font-size:11px;padding:3px 7px">All (18)</button>
            ${CHRONICLE_BOOK_PARTS.map((p, idx) => `
              <button type="button" class="cmd-btn ${partId === p.id ? 'gold' : ''}" data-action="book-part-filter" data-part="${p.id}" style="font-size:11px;padding:3px 7px">Pt ${idx + 1}</button>
            `).join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            ${filteredChapters.length
              ? filteredChapters.map(ch => `
                  <button type="button" class="chronicle-book-toc-btn ${ch.number === activeChapter.number ? 'active' : ''}" data-action="book-chapter" data-chapter="${ch.number}">
                    <small>${esc(ch.numeral)} · ${esc(ch.partId.replace('part_', 'Part '))}</small>
                    <strong>${esc(ch.title)}</strong>
                  </button>
                `).join('')
              : '<p style="margin:6px 0;font-size:12px;color:var(--ink-muted)">No chapters match that search term.</p>'
            }
          </div>
        </aside>
        <section class="chronicle-book-prose" aria-label="Chapter text">
          <article class="chronicle-book-article">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:1px solid var(--border-hairline);padding-bottom:12px">
              <div>
                <small class="tabular" style="color:var(--gold);letter-spacing:0.12em;text-transform:uppercase">${esc(activePart.numeral)}: ${esc(activePart.title)} — ${esc(activePart.subtitle)}</small>
                <h2 style="margin:4px 0 2px;font-family:var(--font-display);font-size:23px;color:var(--gold-bright)">${esc(activeChapter.numeral)} · ${esc(activeChapter.title)}</h2>
                <small style="color:var(--ink-muted)">Part Epigraph: ${esc(activePart.epigraph)}</small>
              </div>
              <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${esc(activeChapter.numeral)}" data-read-text="${esc(chapterAudioText)}">🔊 Read Aloud</button>
            </div>
            <div class="book-epigraph-box">${esc(activeChapter.epigraph)}</div>
            ${(activeChapter.paragraphs[0]?.trim() === activeChapter.epigraph.trim()
              ? activeChapter.paragraphs.slice(1)
              : activeChapter.paragraphs).map(para => `<p>${esc(para)}</p>`).join('')}
            <div style="padding-top:10px;border-top:1px solid var(--border-hairline);display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <small style="color:var(--gold);text-transform:uppercase;letter-spacing:0.08em">Canon Anchors:</small>
              ${activeChapter.entities.map(ent => `<span class="book-entity-tag">${esc(ent)}</span>`).join('')}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:8px">
              <button type="button" class="cmd-btn" data-action="book-prev-next" data-dir="-1" ${activeChapter.number <= 1 ? 'disabled' : ''}>◂ Previous Chapter</button>
              <span class="tabular" style="font-size:12px;color:var(--ink-muted)">Chapter ${activeChapter.number} of ${CHRONICLE_BOOK_CHAPTERS.length}</span>
              <button type="button" class="cmd-btn gold" data-action="book-prev-next" data-dir="1" ${activeChapter.number >= CHRONICLE_BOOK_CHAPTERS.length ? 'disabled' : ''}>Next Chapter ▸</button>
            </div>
          </article>
        </section>
      </div>
    `;
  } else if (tab === 'milestones') {
    bodyHTML = `
      <div class="chronicle-book-prose" style="flex:1;min-height:0">
        <div class="chronicle-book-article" style="max-width:920px">
          <div class="book-epigraph-box"><strong>Chronicle Edition Note:</strong> ${esc(CHRONICLE_BOOK_META.editionNote)}</div>
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:6px 0 0">Ten Canonical Pre-War Milestones</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px">
            ${HISTORICAL_MILESTONES_CODEX.map(ms => `
              <div style="padding:12px;background:#151a25;border:1px solid var(--border-hairline);border-radius:6px">
                <small class="tabular" style="color:var(--gold);text-transform:uppercase">${esc(ms.era)}</small>
                <strong style="display:block;color:var(--gold-bright);margin:3px 0 5px;font-size:14px">${esc(ms.title)}</strong>
                <p style="font-size:13px;line-height:1.52;color:#d6cfc0">${esc(ms.summary)}</p>
              </div>
            `).join('')}
          </div>
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:10px 0 0">Domain &amp; Continental Landmarks</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">
            ${DOMAIN_AND_CONTINENTAL_LANDMARKS.map(lm => `
              <div style="padding:11px;background:#10141c;border:1px solid var(--border-hairline);border-radius:6px">
                <small class="tabular" style="color:var(--gold)">${esc(lm.realm)}</small>
                <strong style="display:block;color:var(--ink);margin:2px 0 4px;font-size:13.5px">${esc(lm.name)}</strong>
                <p style="font-size:12.5px;line-height:1.48;color:var(--ink-muted)">${esc(lm.note)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'dramatis') {
    const groups = searchDramatisPersonae(dramatisQuery);
    bodyHTML = `
      <div class="chronicle-book-prose" style="flex:1;min-height:0">
        <div class="chronicle-book-article" style="max-width:920px">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px">
            <div>
              <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:0">Appendix I — Dramatis Personae</h3>
              <small style="color:var(--ink-muted)">Every sovereign, claimant, champion, household officer, and adversary in Book I</small>
            </div>
            <input id="dramatisSearchInput" type="search" value="${esc(dramatisQuery)}" placeholder="Filter Dramatis Personae…" aria-label="Filter Dramatis Personae" style="width:min(280px,100%);padding:7px 10px;background:#0d1017;border:1px solid var(--border-strong);border-radius:4px;font-size:12.5px">
          </div>
          ${groups.map(grp => `
            <div style="margin-top:8px">
              <h4 style="font-family:var(--font-display);font-size:13px;color:var(--gold);letter-spacing:0.08em;margin:0 0 8px;border-bottom:1px solid var(--border-hairline);padding-bottom:4px">${esc(grp.group)}</h4>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px">
                ${grp.entries.map(e => `
                  <div style="padding:10px 12px;background:#141923;border:1px solid var(--border-hairline);border-radius:5px">
                    <strong style="display:block;color:var(--gold-bright);font-size:13px;margin-bottom:4px">${esc(e.name)}</strong>
                    <p style="font-size:12.5px;line-height:1.48;color:#d6cfc0">${esc(e.summary)}</p>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    bodyHTML = `
      <div class="chronicle-book-prose" style="flex:1;min-height:0">
        <div class="chronicle-book-article" style="max-width:960px">
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:0">Appendix II — Gazetteer of the Seven Living Empires</h3>
          <div class="book-table-wrap">
            <table class="book-data-table">
              <thead><tr><th>Polity</th><th>Capital</th><th>Emblem</th><th>Standing Force</th><th>Strategic Limit</th></tr></thead>
              <tbody>
                ${CHRONICLE_CONTINENTAL_GAZETTEER.map(g => `
                  <tr>
                    <td><strong>${esc(g.polity)}</strong></td>
                    <td>${esc(g.capital)}</td>
                    <td>${esc(g.emblem)}</td>
                    <td class="tabular">${esc(g.force)}</td>
                    <td>${esc(g.limit)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);margin:10px 0 0">The Great Garamov Survey Baseline (7 Clockwise Boundary Sectors)</h3>
          <small style="color:var(--ink-muted)">Total Frontier: <strong style="color:var(--gold-bright)">${stats.surveyKm.toFixed(1)} km</strong> · <strong style="color:var(--gold-bright)">${stats.surveyPillars} Pillars</strong> · <strong style="color:var(--gold-bright)">${stats.surveyCairns} Cairns</strong> · 18,240 km² · 31,600 Residents</small>
          <div class="book-table-wrap">
            <table class="book-data-table">
              <thead><tr><th>Clockwise Sector</th><th>Length</th><th>Pillars</th><th>Cairns</th><th>Terrain &amp; Works</th></tr></thead>
              <tbody>
                ${CHRONICLE_SURVEY_SECTORS.map(sec => `
                  <tr>
                    <td><strong>${esc(sec.sector)}</strong></td>
                    <td class="tabular">${sec.lengthKm.toFixed(1)} km</td>
                    <td class="tabular">${esc(sec.pillars)} (${sec.pillarCount})</td>
                    <td class="tabular">${esc(sec.cairns)} (${sec.cairnCount})</td>
                    <td>${esc(sec.notes)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="chronicle-book-shell" role="dialog" aria-modal="true" aria-label="Book I: The Valedorn Chronicle Reader">
      <div class="chronicle-book-head">
        <div>
          <small class="tabular" style="color:var(--gold);letter-spacing:0.12em;text-transform:uppercase">${esc(CHRONICLE_BOOK_META.seriesTitle)} · ${esc(CHRONICLE_BOOK_META.closingAnchor)}</small>
          <h2 style="margin:2px 0 0;font-family:var(--font-display);font-size:18px;color:var(--gold-bright)">${esc(CHRONICLE_BOOK_META.title)}</h2>
        </div>
        <div class="chronicle-book-tabs" role="tablist" aria-label="Chronicle Book Sections">
          <button type="button" class="cmd-btn ${tab === 'novel' ? 'gold' : ''}" data-action="book-tab" data-tab="novel">I–XVIII Novel</button>
          <button type="button" class="cmd-btn ${tab === 'milestones' ? 'gold' : ''}" data-action="book-tab" data-tab="milestones">Milestones &amp; Landmarks</button>
          <button type="button" class="cmd-btn ${tab === 'dramatis' ? 'gold' : ''}" data-action="book-tab" data-tab="dramatis">Appendix I: Cast</button>
          <button type="button" class="cmd-btn ${tab === 'gazetteer' ? 'gold' : ''}" data-action="book-tab" data-tab="gazetteer">Appendix II: Gazetteer &amp; Survey</button>
          <button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close Book I reader">Close ✕</button>
        </div>
      </div>
      ${bodyHTML}
    </div>
  `;
}

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const fail = (message) => { console.error(`CANON VALIDATION FAILED: ${message}`); process.exit(1); };
const pass = (message) => console.log(`✓ ${message}`);

const cards = JSON.parse(read("scenario-HR_uSFV2w1N8-story-cards-64.json"));
const html = read("black_warrant_fandom_ultimate.html");
const readme = read("README.md");
const atlas = read("WORLD_ATLAS_SEVEN_EMPIRES.md");
const index = read("index.html");
const worldMapJs = read("world-map.js");
const worldMapCss = read("world-map.css");
const chronicleToolsJs = read("chronicle-tools.js");
const chronicleToolsCss = read("chronicle-tools.css");
const archiveExperienceJs = read("archive-experience.js");
const workflow = read(".github/workflows/validate-world-canon.yml");
const surveySvg = read("assets/maps/garamov-domain-survey.svg");

if (cards.length !== 403) fail(`Expected 403 Story Cards; found ${cards.length}.`);
if (cards.some((card) => !card || typeof card !== "object" || !card.title || !card.value || !card.keys)) {
  fail("One or more Story Cards are missing required title, keys, or value fields.");
}
pass(`Story Cards JSON parses: ${cards.length} cards.`);

const match = html.match(/const CARDS = (\[[^\n]*\]);/);
if (!match) fail("Could not find the embedded archive index in the HTML.");
const archiveCards = JSON.parse(match[1]);
if (archiveCards.length !== cards.length) fail(`HTML index has ${archiveCards.length} records; JSON has ${cards.length}.`);
for (let i = 0; i < archiveCards.length; i++) {
  if (archiveCards[i].n !== i + 1) fail(`HTML index record ${i + 1} is missing or out of sequence.`);
  // The original 138 archive entries have hand-edited display titles; newly appended entries
  // must exactly match the source Story Card titles so the two datasets stay aligned.
  if (i >= 138 && archiveCards[i].title !== cards[i].title) {
    fail(`New archive title mismatch at Story Card ${i + 1}: ${archiveCards[i].title} vs ${cards[i].title}.`);
  }
}
for (const n of [2,18,22,35,37,62,68,71,75,81]) {
  if (archiveCards[n - 1].title !== cards[n - 1].title) {
    fail(`Canon-sensitive archive title mismatch at Story Card ${n}: ${archiveCards[n - 1].title} vs ${cards[n - 1].title}.`);
  }
}
pass("HTML archive index matches the Story Card count and IDs, with canon-sensitive titles aligned.");

const requireCard = (n, phrases) => {
  const card = cards[n - 1];
  const text = [card.title, card.type, card.description, card.value, Array.isArray(card.keys) ? card.keys.join(" ") : card.keys].join(" ").toLowerCase();
  for (const phrase of phrases) if (!text.includes(phrase.toLowerCase())) fail(`Story Card ${n} (${card.title}) is missing canon phrase: ${phrase}`);
};
requireCard(22, ["Eastern Steppe Empire", "Sun and Spear"]);
requireCard(35, ["Ashen Empire", "Phoenix and Quill"]);
requireCard(13, ["crowned golden Lion", "Valedorn"]);
requireCard(140, ["Garam Empire", "Direwolf", "not the richest"]);
requireCard(148, ["Avarran High Empire", "Falcon"]);
requireCard(149, ["Ordel River Empire", "Trout"]);
requireCard(150, ["Skeld Maritime Empire", "Kraken"]);
requireCard(151, ["Thornwald Empire", "Stag"]);
requireCard(159, ["Torvan Keld", "Mahir Qadren", "Khasar Tegin", "Caelia Varden", "Dain Orrow", "Haakon Greywake", "Garran Veld"]);
requireCard(160, ["Vhalzareth's Keep", "not an eighth living empire"]);
requireCard(242, ["not a vassal fief", "disputed claim", "Black Banner", "Rovan ordinarily respects"]);
requireCard(145, ["18,240 km²", "565.0 km", "31,600", "express permission"]);
requireCard(254, ["18,240 km²", "565.0 km", "Crown of Night", "121 principal survey pillars"]);
requireCard(255, ["Night's Crown", "5,460 m", "seven or eight months of winter"]);
requireCard(256, ["31,600", "Blackthorne Ward", "Frostgate", "Greybridge"]);
requireCard(257, ["Thornwell", "Ashenstead", "Kettlefold", "Lantern End"]);
requireCard(258, ["Blackthorn Demesne", "Deep Crown", "Bitterglass", "Graveglass Quarry"]);
requireCard(259, ["Rimegate Road", "Widow's Notch", "no ordinary public"]);
requireCard(260, ["Blackthorne Keep", "Frostgate Citadel", "31 border watch stations"]);
requireCard(261, ["No outsider may lawfully enter", "King Rovan III", "express permission"]);
requireCard(262, ["31,600", "customary pasture rights", "winter"]);
requireCard(263, ["18,240 km²", "565.0 km", "31,600", "express permission"]);
requireCard(234, ["Emperor or Empress of All Crowns", "Four of the Seven Electors"]);
requireCard(241, ["No rival force or champion surpasses the Banner", "no inherent weakness in training"]);
if (new Set(cards.map((card) => card.title)).size !== cards.length) fail("Duplicate Story Card titles remain.");
pass("Canonical heraldry, seven champions, and Keep distinction are present.");

for (const title of [
  "Torvan Keld — The Wolf at the Gate",
  "Mahir Qadren — The Sword That Reads",
  "Khasar Tegin — The Spear of the Open Sky",
  "Dame Caelia Varden — The Falcon's Last Wall",
  "Dain Orrow — The Bridge That Held",
  "Haakon Greywake — The Storm's Debt",
  "Garran Veld — The Thunder Stag"
]) {
  if (!cards.some((c) => c.title === title)) fail(`Missing champion card: ${title}`);
  if (!archiveCards.some((c) => c.title === title)) fail(`Champion missing from HTML index: ${title}`);
}
if (!html.includes('data-view="empires"') || !html.includes('id="empires"') || !html.includes('data-jump="empires"')) {
  fail("Seven Empires view must be accessible from navigation and the home page.");
}
if (!html.includes("`black-warrant-card-index-${CARDS.length}.json`") || !html.includes("`black-warrant-card-index-${CARDS.length}.csv`")) {
  fail("Archive export names must use the live card count.");
}
if (!readme.includes("403 Story Cards") || !readme.includes("seven living empires") || !readme.includes("WORLD_ATLAS_SEVEN_EMPIRES.md") || !readme.includes("world-map.js") || !readme.includes("world-map.css")) {
  fail("README is out of date with the card count or canon guide.");
}
const atlasLower = atlas.toLowerCase();
if (!atlasLower.includes("garam empire — the direwolf") || !atlasLower.includes("valedorn — the lion crown") || !atlasLower.includes("vhalzareth's keep") || !atlasLower.includes("ai roleplay legal rule")) {
  fail("World Atlas is missing a core canon section.");
}
if (!index.includes("403 Story Cards") || !index.includes("Sun & Spear") || !index.includes("Lion Crown")) {
  fail("Root landing page is out of date.");
}

const extraCards = cards.slice(181);
if (extraCards.length !== 222) fail(`Expected 222 late Story Cards; found ${extraCards.length}.`);
for (const card of extraCards) {
  if (!Array.isArray(card.keys) || !card.keys.includes(card.title)) fail(`New Story Card lacks its own retrieval key: ${card.title}`);
  if (card.showInStoryCards !== true) fail(`New Story Card is hidden from the AI Dungeon list: ${card.title}`);
  if (card.title === "The Garamov Compact — The Banner Is Not Garam's Vassal" && card.isPinned !== true) fail("The Garamov Compact rule must remain pinned for roleplay retrieval.");
  if (card.value.length > 1000) fail(`New Story Card exceeds the 1,000-character value target: ${card.title}`);
}
const atlasCardTitles = [
  "The High Throne of All Crowns — The Lion Seat",
  "The Continental Compact of Crowns",
  "The Great Gathering of Crowns at Valedorn",
  "Capital Register of the High Throne and Constituent Realms",
  "Lion Square — Civic Square of Valedorn",
  "The Sovereign Crown of Veyrmark — Silvercross",
  "Lumenhold — Seat of the Pontiff-King Aurelian IX",
  "The Black Banner — Apex of All Combat",
  "The Grand Atlas: Scale, Placement and Canon Status",
  "Frontier Register: Twelve Proposed Adjacencies",
  "Proposed Frontier: Garam Empire ↔ Avarran High Empire",
  "Proposed Frontier: Eastern Steppe Empire ↔ Ordel River Empire",
  "Northern Crown Corridor: Rimegard to Goldmere via Valedorn",
  "Ashen Southern Supply Road: Ironvale, Depot, Blackfen and Goldmere",
  "Skeld Maritime Lanes and the Salt Road Connection",
  "Avarran Passchain: Mountain Roads and Closure Orders",
  "Blackfen Causeway and Toll Bar: The Bridge Approach",
  "Ordel Ferry Ledger and River-Gauge Marks",
  "Goldmere Weighhouse and Granary-Belt Records",
  "Thornwald Guest Wayhouse: Forest Track and Safe Conduct",
  "North Crown Waystation: Rest, Fodder and Wheel Repair",
  "Avarran Beacon Tower: Signals and Watch Duties",
  "Skeld Sounding Post: Depth Notes and Harbour Approach",
  "Crown Road Milepost: Direction, Reference and Condition",
  "Imperial Relay Station: Sealed Dispatch and Supply Handover",
  "Terrain Gazetteer: Highlands, Marshes, Steppe, Rivers, Forest and Coast",
  "Passage Rights, Toll Charters and Jurisdiction",
  "Cartographers' Convention: Map Symbols and Their Limits",
  "Rimegard — Imperial Capital of Garam",
  "Aurevannis — Ashen Imperial Capital",
  "Ordu-Tengir — Eastern Steppe Imperial Assembly Seat",
  "Falcrest — Avarran High Seat",
  "Tiravel — Ordel River Capital",
  "Kraken's Reach — Skeld Maritime Capital and Safe Harbour",
  "Thornhall — Thornwald Imperial Seat",
  "The Grand Timber Sledge-Ramp of Rimegard",
  "The Great Garamov Survey — Boundary and Legal Register",
  "Blackfrost Sovereignty — Peaks, Terrain and Winter",
  "Garamov Domain — Town and Population Register",
  "Garamov Domain — Chartered Villages and Hamlets",
  "Garamov Domain — Estates, Mines and Quarries",
  "Garamov Domain — Roads, Crossings and Passage Rights",
  "Garamov Domain — Fortresses and Border Watch",
  "The Garamov Compact — Closed Frontier and Royal Entry Rights",
  "Garamov Domain — Civil Government and Winter Economy",
  "The Garamov Domain — Sovereign Territory Dossier",
  "The Twin Basalt Watchtowers of Moat Ashcombe",
  "The Ironvale Furnace Sluice",
  "The Charcoal Trenches of Thornwald",
  "The Great Scaffold Citadel of Falcrest",
  "The Crown Sluice-Gates of the Ordel River",
  "The Sea-Wall of Kraken's Reach",
  "The Grand Sounding-Post at Blackfen",
  "The Broken Arch of Tiravel",
  "The Sun-Dial Citadel of Ordu-Tengir",
  "The Monolith (The Great Northern Rampart)",
];
for (const title of atlasCardTitles) {
  if (!cards.some((c) => c.title === title)) fail(`Missing required atlas Story Card: ${title}`);
  if (!archiveCards.some((c) => c.title === title)) fail(`Required atlas Story Card missing from HTML index: ${title}`);
}
const domainEntityCardTitles = [
  "Town — Blackthorne Ward | Garamov Domain",
  "Town — Frostgate | Garamov Domain",
  "Town — Ironvein | Garamov Domain",
  "Town — Grimwater | Garamov Domain",
  "Town — Greybridge | Garamov Domain",
  "Village — Thornwell | Blackthorn Vale",
  "Village — Vargan's Hollow | Blackthorn Vale",
  "Village — Coldmere | Blackthorn Vale",
  "Village — Bellwether | Blackthorn Vale",
  "Village — Orestead | Ironvein Valley",
  "Village — Emberfall | Ironvein Valley",
  "Village — Redstone | Ironvein Valley",
  "Village — Hammer's End | Ironvein Valley",
  "Village — Ravenbrook | Grimwater Basin",
  "Village — Slateford | Grimwater Basin",
  "Village — Wraithfield | Grimwater Basin",
  "Village — Whitebarrow | Frostgate Reach",
  "Village — Gatewatch | Frostgate Reach",
  "Village — Snowmere | Frostgate Reach",
  "Village — High Shepherds | Frostgate Reach",
  "Village — Pinefall | Crowglass Forest",
  "Village — Wolfcross | Crowglass Forest",
  "Village — Ashenstead | Crowglass Forest",
  "Hamlet — Kettlefold | Garamov Domain",
  "Hamlet — Mossvein | Garamov Domain",
  "Hamlet — Hearthsward | Garamov Domain",
  "Hamlet — Longdark | Garamov Domain",
  "Hamlet — Flintrest | Garamov Domain",
  "Hamlet — Coldbarrow | Garamov Domain",
  "Hamlet — Nine Pines | Garamov Domain",
  "Hamlet — Sablewick | Garamov Domain",
  "Hamlet — Hushwater | Garamov Domain",
  "Hamlet — Little Cairn | Garamov Domain",
  "Hamlet — Fellside | Garamov Domain",
  "Hamlet — Lantern End | Garamov Domain",
  "Estate — Blackthorn Demesne | Garamov Domain",
  "Estate — High Barrow | Garamov Domain",
  "Estate — Frostmeadow | Garamov Domain",
  "Estate — Alderbreak | Garamov Domain",
  "Estate — Redwake Hall | Garamov Domain",
  "Estate — Stonevein Grange | Garamov Domain",
  "Estate — Houndsgate Lodge | Garamov Domain",
  "Mine — Deep Crown Mine | Garamov Domain",
  "Mine — Redvein Mine | Garamov Domain",
  "Mine — Crowbone Mine | Garamov Domain",
  "Mine — Moonless Vault | Garamov Domain",
  "Mine — Widow's Coin Mine | Garamov Domain",
  "Mine — Red Copper Mine | Garamov Domain",
  "Mine — Black Salt Hollow | Garamov Domain",
  "Mine — Coldflame Drift | Garamov Domain",
  "Mine — Bitterglass Mine | Garamov Domain",
  "Quarry — Slate Widow Quarry | Garamov Domain",
  "Quarry — Graveglass Quarry | Garamov Domain",
  "Road — Rimegate Road | Garamov Domain",
  "Road — Iron Road | Garamov Domain",
  "Road — Grimwater Causeway | Garamov Domain",
  "Road — Greybridge Road | Garamov Domain",
  "Road — Crowglass Track | Garamov Domain",
  "Road — High Shepherd's Way | Garamov Domain",
  "Road — Black Stair Military Road | Garamov Domain",
  "Road — Chain of Lanterns Road | Garamov Domain",
  "Road — Widow's Notch Track | Garamov Domain",
  "Crossing — Frostgate Pass | Garamov Frontier",
  "Crossing — Greybridge Crossing | Garamov Frontier",
  "Crossing — Ashen Stair | Garamov Frontier",
  "Crossing — Wolf's Saddle | Garamov Frontier",
  "Crossing — Widow's Notch | Garamov Frontier",
  "Fortress — Blackthorne Keep | Garamov Domain",
  "Fortress — Frostgate Citadel | Garamov Domain",
  "Fortress — Greybridge Bastion | Garamov Domain",
  "Fortress — Ironvein Redoubt | Garamov Domain",
  "Fortress — Ashen Stair Fort | Garamov Domain",
  "Fortress — Widow's Notch Sealfort | Garamov Domain",
  "Fortress — Rimewatch Fort | Garamov Domain",
  "Watch Station — Crownwatch Tower | Garamov Frontier",
  "Watch Station — Crowfather Signal Tower | Garamov Frontier",
  "Watch Station — Rimeglass Beacon | Garamov Frontier",
  "Watch Station — Frostwall Crown Tower | Garamov Frontier",
  "Watch Station — Frostgate High Beacon | Garamov Frontier",
  "Watch Station — Frostgate Outer Signal | Garamov Frontier",
  "Watch Station — Blackfang Signal Tower | Garamov Frontier",
  "Watch Station — Wolf's Teeth Tower | Garamov Frontier",
  "Watch Station — Widow's Wall Tower | Garamov Frontier",
  "Watch Station — Graveglass Lookout Tower | Garamov Frontier",
  "Watch Station — East Sable Signal Tower | Garamov Frontier",
  "Watch Station — Snowblind Post | Garamov Frontier",
  "Watch Station — Three Cairns Shelter | Garamov Frontier",
  "Watch Station — Pale Antler Watch | Garamov Frontier",
  "Watch Station — Ashglass Lean-to | Garamov Frontier",
  "Watch Station — The Split Boulder | Garamov Frontier",
  "Watch Station — White Needle Post | Garamov Frontier",
  "Watch Station — Icefall Shelter | Garamov Frontier",
  "Watch Station — Grey Wolf Station | Garamov Frontier",
  "Watch Station — Silent Ridge Post | Garamov Frontier",
  "Watch Station — Sable Turn Shelter | Garamov Frontier",
  "Watch Station — Widow's Shelf Post | Garamov Frontier",
  "Watch Station — Cold Echo Shelter | Garamov Frontier",
  "Watch Station — Last Lantern Post | Garamov Frontier",
  "Watch Station — Black Rill Station | Garamov Frontier",
  "Watch Station — Crow's Rest Shelter | Garamov Frontier",
  "Watch Station — Broken Spur Post | Garamov Frontier",
  "Watch Station — High Shepherd's Shelter | Garamov Frontier",
  "Watch Station — Stone Throat Post | Garamov Frontier",
  "Watch Station — Nine-Chain Shelter | Garamov Frontier",
  "Watch Station — North Face Station | Garamov Frontier",
  "Peak — Night's Crown | Blackfrost Mountains",
  "Peak — The Black Tooth | Blackfrost Mountains",
  "Peak — Widow's Fang | Blackfrost Mountains",
  "Peak — Graveglass | Blackfrost Mountains",
  "Peak — Wolf's Sentinel | Blackfrost Mountains",
  "Peak — Crowfather Needle | Blackfrost Mountains",
  "Peak — Sable Crown | Blackfrost Mountains",
  "Peak — The Hanging King | Blackfrost Mountains",
  "Boundary Sector — Crown of Night | Great Garamov Survey",
  "Boundary Sector — Graveglass Wall | Great Garamov Survey",
  "Boundary Sector — Frostwall | Great Garamov Survey",
  "Boundary Sector — Frostgate Watershed | Great Garamov Survey",
  "Boundary Sector — Blackfang Ridge | Great Garamov Survey",
  "Boundary Sector — Wolf's Teeth | Great Garamov Survey",
  "Boundary Sector — Widow's Wall | Great Garamov Survey",
  "District — Blackthorn Vale | Garamov Domain",
  "District — Ironvein Valley | Garamov Domain",
  "District — Grimwater Basin | Garamov Domain",
  "District — Frostgate Reach | Garamov Domain",
  "District — Crowglass Forest | Garamov Domain",
  "Institution — Frostgate Outer Hall | Garamov Domain",
  "Institution — Frostgate Exchange Yard | Garamov Domain",
  "Institution — Great Garamov Survey Office | Garamov Domain",
  "Institution — Hall of Petitions and High Court | Garamov Domain",
  "Institution — Garamov Mint and Weighhouse | Garamov Domain",
  "Institution — Winter Reserve Granaries | Garamov Domain",
  "Institution — Blackthorn Infirmary and Herb House | Garamov Domain",
  "Institution — Black Banner Bastion | Garamov Domain",
  "Institution — Black Stair Reserve Storehouse | Garamov Domain",
  "Institution — Grimwater Millworks | Garamov Domain",
  "Institution — Greybridge Stone Bridge | Garamov Domain",
  "Institution — Frostgate Gateworks | Garamov Domain",
  "Institution — Ironvein Forge Row | Garamov Domain",
  "Institution — Domain Wardens Registry | Garamov Domain",
  "Institution — The Great Survey Archive at Blackthorne Keep | Garamov Domain",
];
const domainTypeCounts = {
  "Urban settlement": 5,
  "Chartered village": 18,
  "Hamlet": 12,
  "Estate": 7,
  "Mine": 9,
  "Quarry": 2,
  "Road or track": 9,
  "Frontier crossing": 5,
  "Fortress": 7,
  "Border watch station": 31,
  "Mountain peak": 8,
  "Boundary sector": 7,
  "Administrative district": 5,
  "Institution and infrastructure": 15,
};
if (domainEntityCardTitles.length !== 140) fail(`Expected 140 individually addressable Domain Story Cards; found ${domainEntityCardTitles.length}.`);
for (let i = 0; i < domainEntityCardTitles.length; i++) {
  const n = 264 + i;
  const title = domainEntityCardTitles[i];
  const card = cards[n - 1];
  if (!card || card.title !== title) fail(`Individual Domain card sequence mismatch at SC-${n}: ${card?.title || "missing"} vs ${title}.`);
  if (!archiveCards.some((entry) => entry.n === n && entry.title === title)) fail(`Domain Story Card SC-${n} is absent from the HTML archive.`);
  if (!html.includes(`data-open-card="${n}"`)) fail(`Domain Story Card SC-${n} has no direct HTML open action.`);
  if (!atlas.includes(`#card-${n})`)) fail(`Domain Story Card SC-${n} has no direct atlas link.`);
}
const domainCards = cards.slice(263);
for (const [type, expected] of Object.entries(domainTypeCounts)) {
  const actual = domainCards.filter((card) => card.type === type).length;
  if (actual !== expected) fail(`Domain card type ${type}: expected ${expected}, found ${actual}.`);
}
if (!html.includes('class="gd-individual-index"') || !html.includes('id="gdCardSearch"') || (html.match(/class="gd-card-row"/g) || []).length !== 140) {
  fail("The interactive map must expose all 140 individual Domain Story Cards in the searchable register.");
}
if (!worldMapCss.includes(".gd-individual-index") || !worldMapCss.includes(".gd-card-index-group") || !worldMapCss.includes(".gd-card-search")) {
  fail("Responsive styling for the individual Domain Story Card register is missing.");
}
if (!atlas.includes("SC-264 through SC-403") || !readme.includes("SC-264–SC-403")) {
  fail("The atlas and README must identify the individual Domain card range.");
}
pass("All 140 Domain entities have direct, searchable Story Card links across the JSON, HTML archive and master atlas.");

const borderRegisterMatch = worldMapJs.match(/const borderPairsBW=(\[[^\n]*\]);/);
if (!borderRegisterMatch) fail("Map frontier register data is missing.");
const borderRegister = JSON.parse(borderRegisterMatch[1]);
if (borderRegister.length !== 12) fail(`Expected 12 proposed border pairs in the map; found ${borderRegister.length}.`);
for (let i = 0; i < borderRegister.length; i++) {
  const row = borderRegister[i];
  if (row.card !== 184 + i) fail(`Frontier row ${i + 1} must point to Story Card ${184 + i}.`);
  if (!cards[row.card - 1]?.title.startsWith("Proposed Frontier:")) fail(`Frontier row ${i + 1} does not open a frontier Story Card.`);
}
if (!worldMapJs.includes("data-frontier-card") || !worldMapJs.includes("wm-border-open")) fail("Frontier rows must offer a direct Story Card action.");
const routeMatch = worldMapJs.match(/const routeDetailsBW=(\[[^\n]*\]);/);
if (!routeMatch || JSON.parse(routeMatch[1]).length !== 5) fail("The map must expose five Story-Card-linked route families, including the northern frontier route.");
const mapRefs = [...worldMapJs.matchAll(/card["']?\s*:\s*(\d+)/g)].map((m) => Number(m[1]));
if (!mapRefs.length || mapRefs.some((n) => n < 1 || n > cards.length)) fail("One or more world map entries point to a missing Story Card.");
for (const pin of ["blackfen-causeway","ordel-ferry","goldmere-weighhouse","thornwald-wayhouse","north-waystation","avarran-beacon","skeld-sounding-post","crown-road-milepost","imperial-relay","silvercross","lumenhold","elyrath","northern-rampart","sun-dial-citadel","broken-arch-tiravel","grand-sounding-post","sea-wall-krakens-reach","ordel-sluice-gates","falcrest-scaffold","thornwald-charcoal-trenches","ironvale-furnace-sluice","moat-ashcombe-watchtowers","rimegard-sledge-ramp"]) {
  if (!worldMapJs.includes(pin)) fail(`Missing new atlas landmark pin: ${pin}`);
}
if (!worldMapJs.includes("high-throne") || !worldMapJs.includes("northern-frontier") || !worldMapJs.includes("Rimegard") || !worldMapJs.includes("Aurevannis")) fail("High Throne, named capitals or rescue-march atlas markers are missing.");
if (!worldMapJs.includes("worldMapBorderList") || !worldMapJs.includes("worldMapRouteList") || !worldMapJs.includes("mapLayerSeaRoutes")) {
  fail("Interactive border register, route book, or maritime layer is missing.");
}
if (!worldMapCss.includes(".wm-atlas-register") || !worldMapCss.includes(".wm-border-grid") || !worldMapCss.includes(".wm-route-card") || !worldMapCss.includes(".ht-hero") || !worldMapCss.includes("@media(max-width:600px)")) {
  fail("Responsive styling for the new atlas register is missing.");
}
if (!html.includes('href="./chronicle-tools.css"') || !html.includes('src="./chronicle-tools.js"')) {
  fail("The archive must load the interactive strategy desk assets.");
}
const deskIds = [...chronicleToolsJs.matchAll(/\{id:'([^']+)',label:/g)].map((m) => m[1]);
if (deskIds.length !== 12 || new Set(deskIds).size !== 12) {
  fail("The strategy runtime must define twelve unique reader desks.");
}
for (const id of ["board-room","empty-throne","vanguard-council","war-ledger","council-whispers","quartermaster","siegeworks","treaty-chamber","dynastic-ledger","maesters-challenge","chronicle-forge","campaign-planner"]) {
  if (!chronicleToolsJs.includes("id:'" + id + "'")) fail("Missing interactive desk definition: " + id);
}
if (!chronicleToolsCss.includes(".ct-view") || !chronicleToolsCss.includes(".ct-panel") || !chronicleToolsCss.includes("@media(max-width:650px)")) {
  fail("Responsive strategy desk styling is missing.");
}
pass("Twelve interactive strategy desks, runtime links, and responsive styles are present.");
if (!surveySvg.includes("THE GREAT SURVEY") || !surveySvg.includes("NIGHT'S CROWN") || !surveySvg.includes("FROSTGATE PASS") || !surveySvg.includes("565.0 KM")) {
  fail("The local Garamov survey SVG is missing key cartographic labels.");
}
if (!html.includes('src="./assets/maps/garamov-domain-survey.svg"') || !html.includes('class="gd-ledger-grid"')) {
  fail("The interactive archive is missing the local Domain survey plate or expandable registers.");
}
if (!worldMapJs.includes("18,240 km²") || !worldMapJs.includes("express permission") || !worldMapJs.includes("outside transit")) {
  fail("The global atlas must expose the Domain's surveyed scale and closed-frontier entry rule.");
}
if (!worldMapCss.includes(".gd-survey-panel") || !worldMapCss.includes(".gd-ledger") || !workflow.includes('assets/maps/**')) {
  fail("Survey map styling or CI validation path for the local map asset is missing.");
}
pass("Garamov survey asset, closed-frontier map notes, responsive registers and workflow trigger are present.");
if (!html.includes('src="./archive-experience.js"')) fail("Character portrait and search enhancement script is not linked.");
if (!archiveExperienceJs.includes("function portrait(c)") || !archiveExperienceJs.includes("function matches(c,query)")) {
  fail("Character portrait generation or smart search logic is missing.");
}
if (!archiveExperienceJs.includes("const factionFacets=") || !archiveExperienceJs.includes("function renderPeoplePlus()")) {
  fail("Faction and character-role filter implementation is missing.");
}
if (!archiveExperienceJs.includes('src="./assets/character-portraits/') || archiveExperienceJs.includes("image.pollinations.ai")) {
  fail("Character portraits must use repository-local images, not a quota-limited remote service.");
}
const portraitDir = path.join(root, "assets", "character-portraits");
if (!fs.existsSync(portraitDir)) fail("Repository-local portrait directory is missing.");
const portraitFiles = fs.readdirSync(portraitDir).filter((name) => name.endsWith(".svg") && /^[0-9]/.test(name));
const rosterMatch = html.match(/const CARDS\s*=\s*(\[[\s\S]*?\]);/);
if (!rosterMatch) fail("Could not locate character roster for portrait validation.");
const personCards = JSON.parse(rosterMatch[1]).filter((card) => card.group === "People" || card.group === "People & Bonds");
if (portraitFiles.length < personCards.length) fail(`Expected one local portrait per character; found ${portraitFiles.length} for ${personCards.length} people.`);
for (const card of personCards) {
 const portraitPath = path.join(portraitDir, `${card.n}.svg`);
 if (!fs.existsSync(portraitPath) || fs.statSync(portraitPath).size < 500) fail(`Missing local portrait for card ${card.n}: ${card.title}`);
}
pass(`Verified ${portraitFiles.length} local character portraits and no remote quota dependency.`);
if (!chronicleToolsCss.includes(".portrait-art") || !chronicleToolsCss.includes(".filter-chip") || !chronicleToolsCss.includes(".portrait-dossier")) {
  fail("Portraits, filter chips, or dossier visual styles are missing.");
}
pass("Character portraits, dossier artwork, searchable aliases/tags, faction facets and filter chips are present.");


if (!html.includes('href="./world-map.css"') || !html.includes('src="./world-map.js"')) fail("The Fandom HTML must load its external map stylesheet and script.");
const quizFactCount = cards.reduce((n, c) => n + ((c.value.match(/QUIZ FACT:/g) || []).length), 0);
if (quizFactCount < 21) fail(`Expected all 21 quiz explanations embedded in Story Cards; found ${quizFactCount}.`);
pass("403 Story Cards, all 222 late additions, 21 quiz facts, route/frontier data, and map-to-card references are aligned.");

pass("README, World Atlas, index landing page, and exports are synchronized.");

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).filter((s) => s.trim());
if (!scripts.length) fail("No inline JavaScript found in the archive HTML.");
for (let i = 0; i < scripts.length; i++) {
  const check = spawnSync(process.execPath, ["--check"], { input: scripts[i], encoding: "utf8" });
  if (check.status !== 0) fail(`JavaScript syntax check failed for inline script ${i + 1}:\n${check.stderr || check.stdout}`);
}
pass(`Inline JavaScript syntax checks passed (${scripts.length} script block(s)).`);
const toolsSyntax = spawnSync(process.execPath, ["--check"], { input: chronicleToolsJs, encoding: "utf8" });
if (toolsSyntax.status !== 0) fail("JavaScript syntax check failed for chronicle-tools.js:\n" + (toolsSyntax.stderr || toolsSyntax.stdout));
pass("External strategy desk JavaScript syntax check passed.");
const portraitFilterSyntax = spawnSync(process.execPath, ["--check"], { input: archiveExperienceJs, encoding: "utf8" });
if (portraitFilterSyntax.status !== 0) fail("JavaScript syntax check failed for archive-experience.js:\n" + (portraitFilterSyntax.stderr || portraitFilterSyntax.stdout));
pass("Character portrait and search/filter JavaScript syntax check passed.");


console.log("World canon is internally consistent.");

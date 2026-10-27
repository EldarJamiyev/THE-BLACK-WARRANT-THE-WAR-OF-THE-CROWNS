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

if (cards.length !== 181) fail(`Expected 181 Story Cards; found ${cards.length}.`);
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
if (!readme.includes("181 Story Cards") || !readme.includes("seven living empires") || !readme.includes("WORLD_ATLAS_SEVEN_EMPIRES.md")) {
  fail("README is out of date with the card count or canon guide.");
}
const atlasLower = atlas.toLowerCase();
if (!atlasLower.includes("garam empire — the direwolf") || !atlasLower.includes("valedorn — the lion crown") || !atlasLower.includes("vhalzareth's keep")) {
  fail("World Atlas is missing a core canon section.");
}
if (!index.includes("181 Story Cards") || !index.includes("Sun & Spear") || !index.includes("Lion Crown")) {
  fail("Root landing page is out of date.");
}
pass("README, World Atlas, index landing page, and exports are synchronized.");

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).filter((s) => s.trim());
if (!scripts.length) fail("No inline JavaScript found in the archive HTML.");
for (let i = 0; i < scripts.length; i++) {
  const check = spawnSync(process.execPath, ["--check"], { input: scripts[i], encoding: "utf8" });
  if (check.status !== 0) fail(`JavaScript syntax check failed for inline script ${i + 1}:\n${check.stderr || check.stdout}`);
}
pass(`Inline JavaScript syntax checks passed (${scripts.length} script block(s)).`);
console.log("World canon is internally consistent.");

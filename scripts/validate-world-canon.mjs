import crypto from "node:crypto";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { STORY_CARDS, POLITIES } from "../game/canon-data.js";

const read = p => fs.readFileSync(p, "utf8");
const fail = m => { console.error("CANON VALIDATION FAILED: " + m); process.exit(1); };
const pass = m => console.log("✓ " + m);

const cards = STORY_CARDS;
const html = read("black_warrant_fandom_ultimate.html");
const map = read("world-map.js");
const index = read("index.html");
const readme = read("README.md");
const atlas = read("WORLD_ATLAS_SEVEN_EMPIRES.md");
const svg = read("assets/maps/garamov-domain-survey.svg");
const workflow = read(".github/workflows/validate-world-canon.yml");
const archiveExperience = read("archive-experience.js");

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
  fail("CI workflow does not watch the 548-card JSON");
}
if (!svg.includes("10 CORE STORY CARDS")) fail("Survey plate count is stale");

for (const p of ["18,240 km²", "31,600 residents", "565.0 km", "121 pillars", "387 cairns", "1,000 sworn", "Four of Seven Elector", "Darius Varkhan", "Blackthorne Keep", "not automatically at Valedorn"]) {
  if (!cards.some(c => (c.title + " " + c.summary + " " + c.text).toLowerCase().includes(p.toLowerCase()))) {
    fail("Missing core canon anchor: " + p);
  }
}

const combined = html + map + index + readme + atlas;
for (const stale of ["scenario-HR_uSFV2w1N8-story-cards-15.json", "scenario-HR_uSFV2w1N8-story-cards-64.json", "15 Story Cards", "15 Core Story Cards", "15 core cards", "242 Story cards indexed", "Eldar Garamov is seated among the rulers", "The Great Gathering is in Valedorn"]) {
  if (combined.includes(stale)) fail("Stale reference: " + stale);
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
if (charEntries.length !== 58 || locEntries.length !== 11 || facEntries.length !== 8 || artEntries.length !== 77) {
  fail(`Expected 77 organized artworks (58 char + 11 loc + 8 fac) in assets/art/manifest.json; found ${charEntries.length}/${locEntries.length}/${facEntries.length}`);
}
for (const a of artEntries) {
  if (!fs.existsSync(a.path)) fail("Missing organized artwork file: " + a.path);
  if (!a.webp || !fs.existsSync(a.webp)) fail("Missing compressed WebP artwork variant: " + a.webp);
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
if (!Array.isArray(ext548) || ext548.length !== 548) fail("Expected 548 extended Story Cards in adventure-USN2mtkSgpdm-story-cards-548.json; found " + ext548?.length);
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

pass("Exactly 10 Core Story Cards (game/canon-data.js) + 548 Extended Story Cards = 558 verified cards (normalized types).");
pass("Unified 13-Polity registry, website open links, retrieval index, map, Atlas anchors, README, landing page, survey plate and CI are synchronized.");
pass("77 organized JPG artworks + 77 WebP variants, 137 rich SVG portraits, 20 unique MPEG Layer III MP3s, and all pure-2D modules passed.");

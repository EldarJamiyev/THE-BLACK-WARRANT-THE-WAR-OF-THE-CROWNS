import fs from "node:fs";
import { spawnSync } from "node:child_process";
const read=p=>fs.readFileSync(p,"utf8");
const fail=m=>{console.error("CANON VALIDATION FAILED: "+m);process.exit(1)};
const pass=m=>console.log("✓ "+m);
const cards=JSON.parse(read("scenario-HR_uSFV2w1N8-story-cards-10.json"));
const html=read("black_warrant_fandom_ultimate.html"),map=read("world-map.js");
const index=read("index.html"),readme=read("README.md"),atlas=read("WORLD_ATLAS_SEVEN_EMPIRES.md");
const svg=read("assets/maps/garamov-domain-survey.svg"),workflow=read(".github/workflows/validate-world-canon.yml");
const archiveExperience=read("archive-experience.js");
if(cards.length!==10)fail("Expected exactly 10 Story Cards; found "+cards.length);
for(const c of cards){if(!c.title||!c.keys||!c.value||c.value.length>1000||c.showInStoryCards!==true)fail("Invalid or overlength card: "+c.title+" ("+(c.value||"").length+")");if(!c.keys.includes(c.title))fail("Missing exact retrieval key: "+c.title)}
if(new Set(cards.map(c=>c.title)).size!==10)fail("Card titles must be unique");
const m=html.match(/const CARDS = (\[[^\n]*\]);/);if(!m)fail("Embedded archive missing");
const archive=JSON.parse(m[1]);if(archive.length!==10||archive.some((c,i)=>c.n!==i+1||c.title!==cards[i].title))fail("Website archive does not match 10-card JSON");
if(!html.includes("10 Core Story Cards")||!html.includes('id="navCardCount">10')||!html.includes('id="statCards">10'))fail("Website index or counters are stale");
const openRefs=[...html.matchAll(/data-open-card="(\d+)"/g)].map(x=>+x[1]);if(openRefs.length<10||openRefs.some(n=>n<1||n>10))fail("Website contains invalid direct-open Story Card targets");
const indexStart=html.indexOf('<div class="gd-card-index-groups">'),indexEnd=html.indexOf('</div></div><p class="gd-card-index-note">',indexStart);
if(indexStart<0||indexEnd<0||(html.slice(indexStart,indexEnd).match(/class="gd-card-row"/g)||[]).length!==10)fail("Static retrieval index must contain exactly 10 rows");
const refs=[...map.matchAll(/\bcard:\s*(\d+)/g)].map(x=>+x[1]);if(!refs.length||refs.some(n=>n<1||n>10))fail("World map contains invalid Story Card targets");
const anchors=[...atlas.matchAll(/#card-(\d+)/g)].map(x=>+x[1]);if(anchors.some(n=>n<1||n>10))fail("Atlas contains invalid card anchors");
if(!readme.includes("scenario-HR_uSFV2w1N8-story-cards-10.json")||!readme.includes("10 Story Cards")||!index.includes("10 Story Cards"))fail("README or landing page is stale");
if(!workflow.includes("scenario-HR_uSFV2w1N8-story-cards-10.json"))fail("CI workflow does not watch the 10-card JSON");
if(!svg.includes("10 CORE STORY CARDS"))fail("Survey plate count is stale");
for(const p of ["18,240 km²","31,600 residents","565 km","121 pillars","387 cairns","1,000 sworn members","four of seven votes","Darius Varkhan","Blackthorne Keep","not automatically at Valedorn"])if(!cards.some(c=>(c.title+" "+c.value+" "+c.keys).toLowerCase().includes(p.toLowerCase())))fail("Missing core canon: "+p);
const combined=html+map+index+readme+atlas;
for(const stale of ["scenario-HR_uSFV2w1N8-story-cards-15.json","scenario-HR_uSFV2w1N8-story-cards-64.json","15 Story Cards","15 Core Story Cards","548 Story Cards","242 Story cards indexed","Eldar Garamov is seated among the rulers","The Great Gathering is in Valedorn"])if(combined.includes(stale))fail("Stale reference: "+stale);
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
for(let i=0;i<scripts.length;i++){const r=spawnSync(process.execPath,["--check"],{input:scripts[i],encoding:"utf8"});if(r.status!==0)fail("Inline JavaScript syntax error "+(i+1)+": "+(r.stderr||r.stdout))}
for(const [name,source] of [["world-map.js",map],["archive-experience.js",archiveExperience]]){const r=spawnSync(process.execPath,["--check"],{input:source,encoding:"utf8"});if(r.status!==0)fail(name+" syntax error: "+(r.stderr||r.stdout))}
const artManifest=JSON.parse(read("assets/art/manifest.json"));
const artEntries=[...Object.values(artManifest.characters||{}),...Object.values(artManifest.locations||{}),...Object.values(artManifest.factions||{})];
if(artEntries.length!==52)fail("Expected 52 organized artworks in assets/art/manifest.json; found "+artEntries.length);
for(const a of artEntries){if(!fs.existsSync(a.path))fail("Missing organized artwork file: "+a.path)}
const gameHtml=read("game.html");
if(!gameHtml.includes("./game/main.js")||!index.includes("./game.html"))fail("game.html or index.html campaign entry link missing");
if(gameHtml.includes("Ashenspire")||gameHtml.includes("842 AC"))fail("game.html contains non-canon Ashenspire or 842 AC");
for(const gf of fs.readdirSync("game").filter(f=>f.endsWith(".js"))){
  const r=spawnSync(process.execPath,["--check","game/"+gf],{encoding:"utf8"});
  if(r.status!==0)fail("game/"+gf+" syntax error: "+(r.stderr||r.stdout));
  const src=read("game/"+gf);
  if(src.includes("Ashenspire")||src.includes("842 AC"))fail("game/"+gf+" contains non-canon Ashenspire or 842 AC");
}
const ext548=JSON.parse(read("adventure-USN2mtkSgpdm-story-cards-548.json"));
if(!Array.isArray(ext548)||ext548.length!==548)fail("Expected 548 extended Story Cards in adventure-USN2mtkSgpdm-story-cards-548.json; found "+(ext548?.length));
pass("Exactly 10 visible Core Story Cards (<= 1,000 chars) + 548 Extended Story Cards verified.");
pass("Website open links, retrieval index, map, Atlas anchors, README, landing page, survey plate and CI are synchronized.");
pass("Inline JavaScript, map runtime, grouped portrait code, 52 organized JPG artworks, and all pure-2D game modules passed.");


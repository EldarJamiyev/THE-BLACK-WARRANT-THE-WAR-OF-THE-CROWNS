import fs from "node:fs";
import { spawnSync } from "node:child_process";
const read=p=>fs.readFileSync(p,"utf8");
const fail=m=>{console.error("CANON VALIDATION FAILED: "+m);process.exit(1)};
const pass=m=>console.log("✓ "+m);
const cards=JSON.parse(read("scenario-HR_uSFV2w1N8-story-cards-15.json"));
const html=read("black_warrant_fandom_ultimate.html"),map=read("world-map.js");
const index=read("index.html"),readme=read("README.md"),atlas=read("WORLD_ATLAS_SEVEN_EMPIRES.md");
const svg=read("assets/maps/garamov-domain-survey.svg"),workflow=read(".github/workflows/validate-world-canon.yml");
const archiveExperience=read("archive-experience.js");
if(cards.length!==15)fail("Expected exactly 15 Story Cards; found "+cards.length);
for(const c of cards){if(!c.title||!c.keys||!c.value||c.value.length>1000||c.showInStoryCards!==true)fail("Invalid or overlength card: "+c.title+" ("+(c.value||"").length+")");if(!c.keys.includes(c.title))fail("Missing exact retrieval key: "+c.title)}
if(new Set(cards.map(c=>c.title)).size!==15)fail("Card titles must be unique");
const m=html.match(/const CARDS = (\[[^\n]*\]);/);if(!m)fail("Embedded archive missing");
const archive=JSON.parse(m[1]);if(archive.length!==15||archive.some((c,i)=>c.n!==i+1||c.title!==cards[i].title))fail("Website archive does not match 15-card JSON");
if(!html.includes("15 Core Story Cards")||!html.includes('id="navCardCount">15')||!html.includes('id="statCards">15'))fail("Website index or counters are stale");
const refs=[...map.matchAll(/\bcard:\s*(\d+)/g)].map(x=>+x[1]);if(!refs.length||refs.some(n=>n<1||n>15))fail("World map contains invalid Story Card targets");
const anchors=[...atlas.matchAll(/#card-(\d+)/g)].map(x=>+x[1]);if(anchors.some(n=>n<1||n>15))fail("Atlas contains invalid card anchors");
if(!readme.includes("scenario-HR_uSFV2w1N8-story-cards-15.json")||!readme.includes("15 Story Cards")||!index.includes("15 Story Cards"))fail("README or landing page is stale");
if(!workflow.includes("scenario-HR_uSFV2w1N8-story-cards-15.json"))fail("CI workflow does not watch the 15-card JSON");
if(!svg.includes("15 CORE STORY CARDS"))fail("Survey plate count is stale");
for(const p of ["18,240 km²","31,600 residents","565 km","121 principal pillars","387 keyed cairns","1,000 sworn members","four votes","Darius Varkhan","Blackthorne Keep","no forced Great Gathering"])if(!cards.some(c=>(c.title+" "+c.value+" "+c.keys).toLowerCase().includes(p.toLowerCase())))fail("Missing core canon: "+p);
const combined=html+map+index+readme+atlas;
for(const stale of ["50 Story Cards","50-card","50 consolidated Story Cards","scenario-HR_uSFV2w1N8-story-cards-50.json","285 Domain and survey Story Cards","SC-264–SC-548"])if(combined.includes(stale))fail("Stale 50-card reference: "+stale);
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
for(let i=0;i<scripts.length;i++){const r=spawnSync(process.execPath,["--check"],{input:scripts[i],encoding:"utf8"});if(r.status!==0)fail("Inline JavaScript syntax error "+(i+1)+": "+(r.stderr||r.stdout))}
for(const [name,source] of [["world-map.js",map],["archive-experience.js",archiveExperience]]){const r=spawnSync(process.execPath,["--check"],{input:source,encoding:"utf8"});if(r.status!==0)fail(name+" syntax error: "+(r.stderr||r.stdout))}
pass("Exactly 15 visible Story Cards; every value is at most 1,000 characters.");
pass("Website archive, map, Atlas anchors, README, landing page, survey graphic and CI are synchronized.");
pass("Inline JavaScript, map runtime and grouped portrait code syntax checks passed.");

import fs from "node:fs";
import { spawnSync } from "node:child_process";
const read=p=>fs.readFileSync(p,"utf8");
const fail=m=>{console.error("CANON VALIDATION FAILED: "+m);process.exit(1)};
const pass=m=>console.log("✓ "+m);
const cards=JSON.parse(read("scenario-HR_uSFV2w1N8-story-cards-50.json"));
const html=read("black_warrant_fandom_ultimate.html"), map=read("world-map.js");
const index=read("index.html"), readme=read("README.md"), atlas=read("WORLD_ATLAS_SEVEN_EMPIRES.md");
const workflow=read(".github/workflows/validate-world-canon.yml"), svg=read("assets/maps/garamov-domain-survey.svg");
if(cards.length!==50)fail("Expected exactly 50 Story Cards; found "+cards.length);
for(const c of cards){if(!c.title||!c.keys||!c.value||c.value.length>1000||c.showInStoryCards!==true)fail("Invalid or overlength card: "+c.title);if(!c.keys.includes(c.title))fail("Missing exact retrieval key: "+c.title)}
if(new Set(cards.map(c=>c.title)).size!==50)fail("Story Card titles are not unique");
const m=html.match(/const CARDS = (\[[^\n]*\]);/);if(!m)fail("Embedded archive missing");
const rows=JSON.parse(m[1]);if(rows.length!==50||rows.some((c,i)=>c.n!==i+1||c.title!==cards[i].title))fail("Website archive is not synchronized");
if(!html.includes("50 Consolidated Story Cards")||!html.includes('id="navCardCount">50')||!html.includes('id="statCards">50'))fail("Website counters/index are stale");
const refs=[...map.matchAll(/card:\s*(\d+)/g)].map(x=>+x[1]);if(!refs.length||refs.some(n=>n<1||n>50))fail("Map references outside 1–50");
if(!workflow.includes("scenario-HR_uSFV2w1N8-story-cards-50.json"))fail("CI workflow does not watch the new export");
if(!readme.includes("scenario-HR_uSFV2w1N8-story-cards-50.json")||!index.includes("50 Story Cards")||!/50 Story Cards|50-card/.test(atlas))fail("Landing page, README or Atlas is stale");
if(svg.includes("SC-264")||!svg.includes("50 CONSOLIDATED CARDS"))fail("Survey graphic count is stale");
for(const p of ["18,240 km²","31,600 residents","565 km","121 principal pillars","387 keyed subsidiary cairns","1,000 sworn members","four affirmative votes","Darius Varkhan"])if(!cards.some(c=>(c.title+" "+c.value+" "+c.keys).toLowerCase().includes(p.toLowerCase())))fail("Missing core canon: "+p);
for(const stale of ["548 Story Cards","548-card","285 Domain and survey Story Cards","SC-264–SC-548"])if((html+map+index+readme+atlas).includes(stale))fail("Stale reference: "+stale);
const blocks=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).filter(x=>x.trim());
for(let i=0;i<blocks.length;i++){const r=spawnSync(process.execPath,["--check"],{input:blocks[i],encoding:"utf8"});if(r.status!==0)fail("Inline JavaScript syntax: "+(r.stderr||r.stdout))}
const r=spawnSync(process.execPath,["--check"],{input:map,encoding:"utf8"});if(r.status!==0)fail("world-map.js syntax: "+(r.stderr||r.stdout));
pass("Exactly 50 visible Story Cards; every value is at most 1,000 characters.");
pass("HTML archive, map links, landing page, README, Atlas, survey graphic and CI workflow are synchronized.");
pass("Inline and external map JavaScript syntax checks passed.");

/* Runtime for the custom SVG World Atlas. It intentionally uses no external map API. */
(function(){
 const NS='http://www.w3.org/2000/svg';
 const places=[
 {id:'garam-capital',title:'Rimegard — Imperial Capital of Garam',type:'Imperial capital beneath the High Throne',empire:'Garam Empire · Constituent Crown',layer:'cities',x:430,y:238,dx:18,dy:-13,card:4,desc:'The fortified capital and seat of King Rovan III. Garam keeps its internal crown, army and law beneath the High Throne seated in Valedorn.'},
 {id:'garam-domain',title:'Sovereign Domain of House Garamov',type:'Sovereign territory',empire:'Garam Empire · House Garamov',layer:'strongholds',x:550,y:340,dx:19,dy:-6,card:2,campaignId:'blackthorne_keep',desc:'Eldar Garamov’s surveyed 18,240 km² sovereign domain inside Garam. Its 565.0 km frontier is closed to outsiders: King Rovan III, royal officials and the Imperial Army require Eldar’s express permission. The local map and adjacent index expose 10 core + 1,015 extended cards (1,025 total), including grouped references to all 121 principal pillars, 387 subsidiary cairns and authenticated survey sheets.'},
 {id:'blackthorne',title:'Blackthorne Keep',type:'Ancestral keep · Sovereign seat',empire:'House Garamov',layer:'strongholds',x:568,y:392,dx:19,dy:-5,card:1,desc:'Eldar’s ancestral seat, sovereign residence and military headquarters; see the individual Fortress — Blackthorne Keep Story Card for the full location dossier.'},
 {id:'family-vault',title:'Garamov Family Vault',type:'Family archive and crypt',empire:'House Garamov',layer:'sites',x:593,y:414,dx:15,dy:14,card:1,desc:'The family vault preserves ancestral remains and records connected to House Garamov.'},
 {id:'rose-garden',title:'Aliya’s Rose Garden',type:'Private garden',empire:'Blackthorne Keep',layer:'sites',x:586,y:429,dx:16,dy:19,card:1,desc:'A private garden at Blackthorne Keep, associated with Eldar and his wife Aliya’s life away from councils and war.'},
 {id:'valedorn-city',title:'Valedorn — High Capital of All Crowns',type:'High Capital · Seat of the High Throne',empire:'High Throne · Valedorn Crownlands',layer:'cities',x:687,y:445,dx:18,dy:-8,card:4,desc:'The capital city where the High Throne of All Crowns stands. Valedorn is not the whole continent; its surrounding Crownlands are the direct royal territory.'},
 {id:'royal-archives',title:'Royal Archives of Valedorn',type:'High Throne legal archive',empire:'High Throne · Valedorn Crownlands',layer:'sites',x:711,y:448,dx:18,dy:19,card:4,desc:'A repository of royal records, the Coronation Charter, succession documents and evidence that may influence claims to the High Throne.'},
 {id:'blackfen',title:'Blackfen',type:'Fortified crossing and marshland barony',empire:'Valedorn Crownlands · Constituent Barony',layer:'cities',x:742,y:505,dx:18,dy:19,card:5,desc:'A marshland barony under the High Throne, where a fortified bridge, causeway tolls and intersecting roads control regional movement.'},
 {id:'ironvale',title:'Ironvale',type:'Mining and foundry town',empire:'Northern industrial interests',layer:'cities',x:568,y:555,dx:-11,dy:24,card:5,desc:'A mining and foundry centre whose output, labour, and transport affect armour, weapons, and regional finances.'},
 {id:'goldmere',title:'Goldmere',type:'Granary and market district',empire:'Valedorn’s grain economy',layer:'cities',x:850,y:566,dx:17,dy:-7,card:5,desc:'A fertile district and grain-producing power whose harvests can sustain towns and armies or become political leverage.'},
 {id:'veyrmark',title:'Veyrmark',type:'Autonomous principality',empire:'Veyrmark · Constituent Crown',layer:'cities',x:951,y:397,dx:18,dy:-10,card:5,desc:'An autonomous principality beneath the High Throne with its own ruler, institutions and trade privileges; not one of the seven great empires.'},
 {id:'island-exiles',title:'Island of Exiles',type:'Prison settlement',empire:'Offshore territory',layer:'strongholds',x:153,y:431,dx:15,dy:7,card:5,desc:'An isolated prison settlement surrounded by difficult waters; transport, supply and communication are consequential.'},
 {id:'ashen-capital',title:'Aurevannis — Ashen Imperial Capital',type:'Imperial capital beneath the High Throne',empire:'Ashen Empire · Constituent Crown',layer:'cities',x:430,y:603,dx:16,dy:18,card:4,desc:'Seat of Emperor Darius Varkhan and the modern Ashen imperial administration. It is distinct from Vhalzareth’s Severed Legions.'},
 {id:'steppe-seat',title:'Ordu-Tengir — Eastern Steppe Assembly Seat',type:'Seasonal imperial assembly seat',empire:'Eastern Steppe Empire · Constituent Crown',layer:'cities',x:1086,y:264,dx:-18,dy:-18,card:4,desc:'The recognized seasonal assembly ground of Great Khan Arslan Temur; his court remains mobile with pasture, water, clan and seasonal needs.'},
 {id:'avarran-seat',title:'Falcrest — Avarran High Seat',type:'Mountain imperial capital',empire:'Avarran High Empire · Constituent Crown',layer:'cities',x:368,y:445,dx:-14,dy:-14,card:4,desc:'Fortified seat of Empress Yseld Avarenne, tied to cliff forts, watchtowers, engineers and guarded mountain passes.'},
 {id:'ordel-seat',title:'Tiravel — Ordel River Capital',type:'River imperial capital',empire:'Ordel River Empire · Constituent Crown',layer:'cities',x:1090,y:515,dx:18,dy:20,card:4,desc:'Political capital of Empress Talia Ordel, shaped by river trade, grain markets, mills, ferries, docks and bridge administration.'},
 {id:'skeld-harbour',title:'Kraken’s Reach — Skeld Maritime Capital',type:'Maritime capital and safe harbour',empire:'Skeld Maritime Empire · Constituent Crown',layer:'strongholds',x:194,y:334,dx:17,dy:-14,card:4,desc:'Seat of Sea-Empress Ysra Hald and principal maritime harbour, with shipyards, salt works, stores and naval administration.'},
 {id:'thornwald-seat',title:'Thornhall — Thornwald Imperial Seat',type:'Forest imperial capital',empire:'Thornwald Empire · Constituent Crown',layer:'cities',x:821,y:652,dx:16,dy:17,card:4,desc:'Political capital of Empress Maelin Thornhart, tied to ancient forests, noble estates, guest-right and timber routes.'},
 {id:'hollow-crown',title:'Hollow Crown Citadel',type:'Ancient hostile stronghold',empire:'Vhalzareth’s historical legacy',layer:'strongholds',x:1460,y:718,dx:-18,dy:-23,card:9,desc:'A remote ancient fortress tied to Vhalzareth and disputed histories of the Severed Legions. It is not an eighth living empire and does not establish supernatural events.'},
 {id:'imperial-depot',title:'Imperial Depot and Road Network',type:'Supply route and depot',empire:'Trade and military logistics',layer:'sites',x:681,y:484,dx:18,dy:20,card:2,desc:'Supply infrastructure on which campaigns, trade, garrisons, and civilian survival depend.'}
,
 {id:"blackfen-causeway",title:"Blackfen Causeway and Toll Bar",type:"Proposed bridge approach",empire:"Blackfen · Valedorn routes",layer:"sites",x:760,y:523,dx:17,dy:19,card:5,desc:"Proposed causeway approach, toll ledger and repair stock at Blackfen crossing."},
 {id:"ordel-ferry",title:"Ordel Ferry Ledger",type:"Proposed ferry and river gauge",empire:"Ordel River Empire",layer:"sites",x:1020,y:510,dx:17,dy:20,card:4,desc:"Proposed ferry manifest, landing maintenance and water-level records."},
 {id:"goldmere-weighhouse",title:"Goldmere Weighhouse",type:"Proposed market weighhouse",empire:"Goldmere",layer:"sites",x:875,y:590,dx:15,dy:22,card:5,desc:"Proposed cargo weights, grain quality and delivery tallies."},
 {id:"thornwald-wayhouse",title:"Thornwald Guest Wayhouse",type:"Proposed guest-right post",empire:"Thornwald Empire",layer:"sites",x:930,y:690,dx:16,dy:16,card:4,desc:"Proposed forest stop for safe conduct, fodder and local guidance."},
 {id:"north-waystation",title:"North Crown Waystation",type:"Proposed roadside waystation",empire:"Northern Crown Corridor",layer:"sites",x:510,y:294,dx:16,dy:-9,card:2,desc:"Proposed rest stop with water, fodder and wheel repairs; not an established town."},
 {id:"avarran-beacon",title:"Avarran Beacon Tower",type:"Proposed mountain beacon",empire:"Avarran High Empire",layer:"strongholds",x:337,y:475,dx:-16,dy:15,card:2,desc:"Proposed Passchain watchpost; signals depend on visibility and trained watchers."},
 {id:"skeld-sounding-post",title:"Skeld Sounding Post",type:"Proposed maritime marker",empire:"Skeld Maritime Empire",layer:"sites",x:236,y:382,dx:18,dy:12,card:2,desc:"Schematic sounding reference; no exact depth or tide is established."},
 {id:"crown-road-milepost",title:"Crown Road Milepost",type:"Proposed road marker",empire:"Northern Crown Corridor",layer:"sites",x:634,y:412,dx:-14,dy:20,card:2,desc:"Proposed road reference; exact mileage is unspecified."},
 {id:"imperial-relay",title:"Imperial Relay Station",type:"Proposed courier relay",empire:"Ashen Imperial Depot Network",layer:"sites",x:705,y:496,dx:18,dy:15,card:2,desc:"Proposed courier handover point in the modern Ashen supply network."},
 {id:'high-throne',title:'The High Throne of All Crowns',type:'Supreme continental seat',empire:'High Throne · Valedorn',layer:'sites',x:697,y:414,dx:16,dy:-14,card:4,desc:'One supreme throne governs the continental order. Four of seven Electors must recognize the High Sovereign.'},
 {id:'great-gathering',title:'The Great Gathering of Crowns',type:'Continental summit · circular council',empire:'All seven empires and other crowns',layer:'sites',x:737,y:426,dx:18,dy:18,card:10,desc:'The seven rulers and Valedorn’s principal claimants gather in Valedorn. Isolde presides from an elevated throne behind the circular council table, and Eldar is seated among the rulers.'},
 {id:'lion-square',title:'Lion Square — Civic Square of Valedorn',type:'Civic and ceremonial square',empire:'Valedorn Crownlands · High Capital',layer:'sites',x:711,y:471,dx:16,dy:20,card:4,desc:'Central square used for proclamations, public petitions, processions and gatherings.'},
 {id:'northern-rampart',title:'The Monolith — Great Northern Rampart',type:'Frontier defence network',empire:'Garam northern frontier · Grave-Watch',layer:'strongholds',x:595,y:125,dx:18,dy:-15,card:8,desc:'Schematic frontier system of rampart sections, earthworks, watch-forts and natural barriers.'},
 {id:'silvercross',title:'Silvercross — Capital of Veyrmark',type:'Constituent crown capital',empire:'Veyrmark · Constituent Crown',layer:'cities',x:1005,y:423,dx:16,dy:-10,card:5,desc:'Capital of Veyrmark, a constituent principality retaining its local ruler and privileges under the High Throne. The Grand Duke of Veyrmark holds one of the Seven Elector offices.'},
 {id:'lumenhold',title:'Lumenhold — Pontiff-King’s Capital',type:'Theocratic capital and ecclesiastical seat',empire:'Pontiff-King’s Constituent State',layer:'cities',x:882,y:452,dx:16,dy:18,card:5,desc:'Capital seat of the Pontiff-King’s theocratic constituent state, with a distinct ecclesiastical ruler within the continental order.'},
 {id:'elyrath',title:'Elyrath — Ruined Capital of the Forgotten First Empire',type:'Ruined historical capital',empire:'Forgotten First Empire · Historical',layer:'sites',x:1300,y:610,dx:-18,dy:-18,card:4,desc:'Ruined capital attributed to the Forgotten First Empire. It is historical, not a living imperial seat, and is distinct from Vhalzareth’s Hollow Crown Citadel.'},
 {id:'sun-dial-citadel',title:'Sun-Dial Citadel of Ordu-Tengir',type:'Steppe watch and assembly landmark',empire:'Eastern Steppe Empire',layer:'strongholds',x:1098,y:260,dx:18,dy:-12,card:4,desc:'Seasonal assembly precinct, gnomon tower, wells and caravan records.'},
 {id:'broken-arch-tiravel',title:'Broken Arch of Tiravel',type:'Fortified bridge-gate',empire:'Ordel River Empire',layer:'strongholds',x:1050,y:505,dx:18,dy:18,card:4,desc:'Ruined aqueduct arch and guarded crossing on a difficult approach to Tiravel.'},
 {id:'grand-sounding-post',title:'Grand Sounding-Post at Blackfen',type:'Fog-signal and watch tower',empire:'Blackfen · Northern Crown Corridor',layer:'sites',x:735,y:552,dx:18,dy:18,card:5,desc:'A signal horn and lookout that coordinates the marsh causeway posts.'},
 {id:'sea-wall-krakens-reach',title:'Sea-Wall of Kraken’s Reach',type:'Breakwater and harbour defence',empire:'Skeld Maritime Empire',layer:'strongholds',x:190,y:330,dx:-18,dy:-16,card:4,desc:'Stone breakwater and Iron Boom protect Skeld’s principal safe harbour.'},
 {id:'blackthorne-ward',title:'Blackthorne Ward — Garamov Seat-Town',type:'Seat-town below Blackthorne Keep',empire:'House Garamov · Sovereign Enclave',layer:'cities',x:574,y:404,dx:18,dy:16,card:2,desc:'Distinct civilian seat-town below Blackthorne Keep (4,400 residents), housing the Garamov Mint, Hall of Petitions, Infirmary, and Winter Reserve Granaries.'},
 {id:'frostgate-outer-hall',title:'Frostgate Outer Hall & Exchange Yard',type:'Uncrossed Diplomatic Threshold (Outside Closed Frontier)',empire:'Garamov Domain Exterior',layer:'sites',x:604,y:434,dx:18,dy:18,card:2,desc:'Diplomatic reception hall and trade exchange yard strictly OUTSIDE the 565.0 km closed frontier so foreign envoys and caravans operate without breaching the Compact.'},
 {id:'marcher-thornwall',title:'Thornwall Keep — The Marcher League',type:'Frontier Confederation Seat',empire:'The Marcher League',layer:'strongholds',x:678,y:322,dx:18,dy:-12,card:5,desc:'Rotating frontier confederation seat of Marquess Valric Thornwall, Lord Paramount Cedric Ashbourne, and Voivode Dragomir Vuković.'},
 {id:'ordel-sluice-gates',title:'Crown Sluice-Gates of the Ordel River',type:'River locks and flood-control works',empire:'Ordel River Empire',layer:'sites',x:990,y:525,dx:18,dy:18,card:4,desc:'Regulates barge navigation, mill power and seasonal river levels.'},
 {id:'falcrest-scaffold',title:'Great Scaffold Citadel of Falcrest',type:'Cliffside fortress',empire:'Avarran High Empire',layer:'strongholds',x:337,y:455,dx:-18,dy:-14,card:4,desc:'Terraced cliff fortress above a key Avarran pass.'},
 {id:'thornwald-charcoal-trenches',title:'Charcoal Trenches of Thornwald',type:'Forest defensive belt',empire:'Thornwald Empire',layer:'sites',x:1010,y:685,dx:18,dy:18,card:4,desc:'Prepared ditches, felled-timber obstacles, observation posts and firebreaks.'},
 {id:'ironvale-furnace-sluice',title:'Ironvale Furnace Sluice',type:'Water-powered foundry complex',empire:'Ironvale · Ashen Southern Supply Road',layer:'sites',x:660,y:565,dx:18,dy:18,card:5,desc:'Water-powered bellows and trip-hammers support Ironvale’s metalwork.'},
 {id:'moat-ashcombe-watchtowers',title:'Twin Basalt Watchtowers of Moat Ashcombe',type:'Marsh causeway fortification',empire:'Blackfen · House Ashcombe',layer:'strongholds',x:760,y:505,dx:-18,dy:-16,card:5,desc:'Twin towers and a toll gate control a dependable crossing through Blackfen.'},
 {id:'rimegard-sledge-ramp',title:'Grand Timber Sledge-Ramp of Rimegard',type:'Mechanical freight incline',empire:'Garam Empire · Rimegard',layer:'sites',x:480,y:277,dx:-18,dy:16,card:8,desc:'A maintained cargo incline connects upper storehouses with a lower mountain road.'}
 ];
 const regions=[
 {id:'garam',title:'Garam Empire',x:470,y:205,card:4,layer:'empires',type:'Constituent empire beneath the High Throne',desc:'King Rovan III governs Garam’s ordinary provinces and army. House Garamov’s domain remains internally self-governing under an ancient compact.'},
 {id:'steppe',title:'Eastern Steppe Empire',x:1080,y:235,card:4,layer:'empires',type:'Living empire',desc:'A confederated empire whose power depends on mobility, horses, water, pasture, clan bargains and mounted warfare.'},
 {id:'avarra',title:'Avarran High Empire',x:365,y:420,card:4,layer:'empires',type:'Living empire',desc:'A highland Empire shaped by cliff fortresses, narrow passes, watchtowers, engineers and elite knights.'},
 {id:'valedorn',title:'Valedorn — High Capital & Crownlands',x:688,y:385,card:4,layer:'empires',type:'High Capital and direct Crownlands',desc:'Valedorn is the capital city and seat of the supreme High Throne. The surrounding Crownlands are its direct territory; four of seven Electors must recognize a High Sovereign.'},
 {id:'ashen',title:'Ashen Empire',x:440,y:585,card:4,layer:'empires',type:'Living empire',desc:'The modern Empire of Darius Varkhan, whose strength includes scholarship, administration, engineering, roads and organised campaigns.'},
 {id:'thornwald',title:'Thornwald Empire',x:830,y:652,card:4,layer:'empires',type:'Living empire',desc:'A forest and storm-coast empire known for heavy infantry, forest defence, guest-right and local obligations.'},
 {id:'ordel',title:'Ordel River Empire',x:1110,y:467,card:4,layer:'empires',type:'Living empire',desc:'A river empire where grain, timber, iron, barges, bridges, mills and toll rights shape wealth and warfare.'},
 {id:'skeld',title:'Skeld Maritime Empire',x:192,y:360,card:4,layer:'empires',type:'Living empire',desc:'A maritime power with shipyards, salt works, longships, coastal trade, exploration and a complicated reaving legacy.'},
 {id:'veyrmark-region',title:'Veyrmark',x:951,y:397,card:5,campaignId:'silvercross',layer:'empires',type:'Autonomous constituent principality',desc:'Veyrmark retains its ruler and local privileges under the High Throne; it is not counted among the seven great empires.'},
 {id:'veyrmark',title:'Veyrmark — Autonomous Principality',x:951,y:397,card:5,campaignId:'silvercross',layer:'empires',type:'Autonomous constituent principality',desc:'Veyrmark retains its ruler and local privileges under the High Throne; its capital is Silvercross.'},
 {id:'lumenhold',title:'Lumenhold — Pontiff-King’s State',x:882,y:452,card:5,campaignId:'lumenhold',layer:'empires',type:'Ecclesiastical constituent state',desc:'The Pontiff-King’s theocratic constituent state seated at Lumenhold beneath the High Throne.'},
 {id:'marcher-league',title:'The Marcher League',x:678,y:322,card:5,campaignId:'thornwall_keep',layer:'empires',type:'Frontier Confederation',desc:'Rotating frontier confederation seated at Thornwall Keep between Garam, Valedorn, and the Eastern Steppe.'},
 {id:'garamov-domain',title:'Sovereign Domain of House Garamov',x:555,y:343,card:2,campaignId:'blackthorne_keep',layer:'strongholds',type:'Sovereign Enclave (18,240 km²)',desc:'Eldar Garamov’s closed-frontier sovereign domain (565.0 km perimeter, 31,600 residents, 121 pillars, 387 cairns, 31 watch stations) inside Garam.'},
 {id:'hollow-crown-shore',title:'Hollow Crown Eastern Shore & Elyrath',x:1296,y:611,card:9,campaignId:'elyrath_ruins',layer:'strongholds',type:'Ruined Eastern Frontier',desc:'Ruined shore of Elyrath and the eastern approaches to Hollow Crown Citadel.'},
 {id:'hollow-crown-region',title:'Hollow Crown Citadel',x:1460,y:718,card:9,campaignId:'hollow_crown_citadel',layer:'strongholds',type:'Ancient stronghold',desc:'A separate ancient fortress in the Vhalzareth storyline, not a living empire.'}
 ];
 const borderPairsBW=[{"a":"garam","b":"avarra","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":184},{"a":"garam","b":"valedorn","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":185},{"a":"garam","b":"steppe","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":186},{"a":"avarra","b":"valedorn","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":187},{"a":"avarra","b":"ashen","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":188},{"a":"valedorn","b":"ashen","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":189},{"a":"valedorn","b":"steppe","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":190},{"a":"valedorn","b":"ordel","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":191},{"a":"valedorn","b":"thornwald","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":192},{"a":"ashen","b":"thornwald","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":193},{"a":"thornwald","b":"ordel","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":194},{"a":"steppe","b":"ordel","basis":"Proposed frontier between constituent realms beneath the High Throne of All Crowns. Exact boundary points, passage rights and local jurisdictions remain unresolved.","card":195}];
 const routeDetailsBW=[{"id":"north-crown","title":"Northern Crown Corridor","kind":"Overland · royal and regional traffic","sequence":"Rimegard → Frostgate Outer Hall (outside the Domain) → Blackthorne Keep only by Eldar's writ → authorised exit → Valedorn, the High Capital → Blackfen → Goldmere","detail":"Not a public through-road. The Domain is closed to outside transit; entry at Frostgate requires Eldar's express permission, and the route itself grants no right of passage. Mileage and other continental borders remain schematic.","x":650,"y":430,"card":203,"path":"wmRouteNorth"},{"id":"south-supply","title":"Ashen Southern Supply Road","kind":"Logistics · industrial and grain supply","sequence":"Aurevannis → Ironvale → Imperial Depot → Blackfen → Goldmere","detail":"Proposed supply corridor; cargo, permissions, road quality and crossings constrain movement.","x":660,"y":548,"card":204,"path":"wmRouteSouth"},{"id":"skeld-sea","title":"Skeld Maritime Approaches","kind":"Sea lane · navigation and harbour support","sequence":"Kraken’s Reach → coastal approaches → overseas trading lanes","detail":"Conceptual sea links, not measured nautical routes.","x":190,"y":355,"card":205,"path":"wmRouteSea"},{"id":"passchain","title":"Avarran Passchain","kind":"Highland track · watch and beacon network","sequence":"Falcrest → guarded mountain approaches → beacon network","detail":"Conceptual mountain routes; a track open to scouts may not suit loaded wagons.","x":354,"y":470,"card":206,"path":"wmRoutePass"},{"id":"northern-frontier","title":"Monolith and Northern Crown Frontier","kind":"Frontier defence · fortification network","sequence":"Rimegard → northern garrisons → Monolith rampart sections → Northern Reach","detail":"Schematic defensive zone of rampart sections, earthworks and watch-forts; it is not an unbroken invulnerable wall.","x":595,"y":155,"card":243,"path":"wmRouteFrontier"}];
 const mapHTML=[
 '<div class="wm-workspace"><div class="wm-map-panel">',
 '<div class="wm-map-toolbar"><div class="wm-search"><span>⌕</span><input id="worldMapSearch" type="search" placeholder="Find a city, empire, keep, road…" autocomplete="off" aria-label="Search map locations"><button id="worldMapFind" type="button">Find</button></div><div class="wm-map-actions"><button id="worldMapZoomOut" type="button" aria-label="Zoom out">−</button><span id="worldMapZoomLabel">100%</span><button id="worldMapZoomIn" type="button" aria-label="Zoom in">+</button><button id="worldMapReset" type="button">Reset view</button><button id="worldMapFullscreen" type="button">Focus</button></div></div>',
 '<div class="wm-search-results" id="worldMapSearchResults" hidden></div><div class="wm-map-shell" id="worldMapShell">',
 '<svg id="worldMapSvg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Illustrated interactive atlas of the Seven Empires and Valedorn; schematic, not to scale">',
 '<defs><linearGradient id="wmOcean" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#15272c"/><stop offset=".5" stop-color="#1b3437"/><stop offset="1" stop-color="#101f28"/></linearGradient><linearGradient id="wmLand" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#92917a"/><stop offset="1" stop-color="#61715e"/></linearGradient><pattern id="wmSeaGrid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" stroke="#bad0c9" stroke-opacity=".08"/><circle r="1.5" fill="#d6e1d8" fill-opacity=".13"/></pattern><pattern id="wmGrain" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M2 6l5-2m9 16 7-3M19 4l3 1" fill="none" stroke="#f0e8c8" stroke-opacity=".12"/></pattern><clipPath id="wmLandClip"><path d="M235 250 C260 190 330 175 390 145 C445 110 515 130 565 105 C625 82 690 120 745 135 C800 150 845 105 900 125 C960 140 1020 120 1080 150 C1155 165 1220 165 1280 205 C1340 235 1380 290 1365 345 C1400 393 1380 435 1350 470 C1380 520 1345 570 1310 610 C1285 650 1260 695 1190 710 C1130 740 1070 715 1015 740 C960 765 900 745 855 725 C795 745 755 715 710 700 C650 690 600 705 555 680 C500 665 450 680 405 645 C355 615 320 585 310 535 C275 500 265 450 240 425 C220 395 228 360 218 330 C210 300 220 275 235 250Z"/></clipPath></defs>',
 '<rect width="1600" height="900" fill="url(#wmOcean)"/><rect width="1600" height="900" fill="url(#wmSeaGrid)"/><g fill="none" stroke="#90b8b0" stroke-opacity=".13" stroke-width="1.3"><path d="M0 130C180 85 240 180 390 145S650 120 780 170 1050 80 1210 140 1440 110 1600 160"/><path d="M0 680C180 635 240 730 390 695S650 670 780 720 1050 630 1210 690 1440 660 1600 710"/><path d="M0 170C200 130 250 215 410 180S650 155 790 200 1040 120 1230 176 1460 150 1600 188"/><path d="M0 740C180 695 245 777 405 750S650 718 790 765 1050 680 1220 742 1440 715 1600 750"/></g>',
 '<rect x="13" y="13" width="1574" height="874" rx="8" fill="none" stroke="#cbb982" stroke-opacity=".58" stroke-width="1.5"/><rect x="19" y="19" width="1562" height="862" rx="6" fill="none" stroke="#b4c5b4" stroke-opacity=".14" stroke-width="1"/>',
 '<g transform="translate(42 47)" pointer-events="none"><rect width="333" height="94" rx="5" fill="#101a1c" fill-opacity=".89" stroke="#d8c18d" stroke-opacity=".74"/><path d="M14 14H319M14 80H319" stroke="#d8c18d" stroke-opacity=".38"/><text x="17" y="34" fill="#cfb87d" font-size="8" letter-spacing="2.8">THE VALEDORN CHRONICLE</text><text x="17" y="59" fill="#f1e3c4" font-family="Georgia,serif" font-size="20" letter-spacing="1.6">THE GRAND ATLAS</text><text x="17" y="73" fill="#a7b8ad" font-size="8" letter-spacing="2.2">SEVEN EMPIRES · ONE HIGH THRONE</text></g>',
 '<g id="worldMapCanvas">',
 '<g id="mapLayerRelief" class="wm-relief-backdrop" pointer-events="none"><image href="./assets/map-plates/relief-color-r0-c0.webp" x="0" y="0" width="400" height="450" preserveAspectRatio="none"/><image href="./assets/map-plates/relief-color-r0-c1.webp" x="400" y="0" width="400" height="450" preserveAspectRatio="none"/><image href="./assets/map-plates/relief-color-r0-c2.webp" x="800" y="0" width="400" height="450" preserveAspectRatio="none"/><image href="./assets/map-plates/relief-color-r0-c3.webp" x="1200" y="0" width="400" height="450" preserveAspectRatio="none"/><image href="./assets/map-plates/relief-color-r1-c0.webp" x="0" y="450" width="400" height="450" preserveAspectRatio="none"/><image href="./assets/map-plates/relief-color-r1-c1.webp" x="400" y="450" width="400" height="450" preserveAspectRatio="none"/><image href="./assets/map-plates/relief-color-r1-c2.webp" x="800" y="450" width="400" height="450" preserveAspectRatio="none"/><image href="./assets/map-plates/relief-color-r1-c3.webp" x="1200" y="450" width="400" height="450" preserveAspectRatio="none"/><rect x="0" y="0" width="1600" height="900" fill="#0d181c" fill-opacity=".18"/></g>',
 '<path class="wm-land-base" d="M235 250 C260 190 330 175 390 145 C445 110 515 130 565 105 C625 82 690 120 745 135 C800 150 845 105 900 125 C960 140 1020 120 1080 150 C1155 165 1220 165 1280 205 C1340 235 1380 290 1365 345 C1400 393 1380 435 1350 470 C1380 520 1345 570 1310 610 C1285 650 1260 695 1190 710 C1130 740 1070 715 1015 740 C960 765 900 745 855 725 C795 745 755 715 710 700 C650 690 600 705 555 680 C500 665 450 680 405 645 C355 615 320 585 310 535 C275 500 265 450 240 425 C220 395 228 360 218 330 C210 300 220 275 235 250Z" fill="url(#wmLand)" stroke="#d7c99f" stroke-width="6"/>',
 '<g clip-path="url(#wmLandClip)"><rect x="200" y="80" width="1200" height="690" fill="url(#wmGrain)"><\/rect>',
 '<g id="mapLayerRegions"><path d="M220 210C330 140 500 108 625 118 705 130 765 162 815 215L770 295 660 358 615 412 525 398 445 352 315 365 240 315Z" fill="#60777f" fill-opacity=".9" stroke="#c1d2d6" stroke-width="2.5"/>',
 '<path d="M815 215L765 130 1030 135 1270 190 1375 280 1390 365 1265 405 1135 370 1035 385 935 360 830 368 770 295Z" fill="#9a8759" stroke="#ddc287" stroke-width="2.5"/>',
 '<path d="M235 315L315 365 445 352 525 398 545 458 485 502 405 512 315 482 255 415Z" fill="#607a8b" stroke="#b6c9dc" stroke-width="2.5"/>',
 '<path d="M545 458L615 412 660 358 770 345 845 368 898 422 925 482 872 562 740 562 665 588 565 552 545 495Z" fill="#a58b5b" stroke="#e5c88c" stroke-width="3"/>',
 '<path d="M255 415L315 482 405 512 485 502 545 458 545 495 565 552 665 588 645 695 545 708 430 678 355 622 302 565 268 490Z" fill="#865b52" stroke="#cda08b" stroke-width="2.5"/>',
 '<path d="M645 695L665 588 740 562 872 562 938 522 1030 582 1055 668 995 735 900 745 815 735 720 715Z" fill="#556b48" stroke="#a8b99a" stroke-width="2.5"/>',
 '<path d="M925 482L960 442 1055 425 1135 370 1265 405 1375 365 1385 455 1355 545 1295 620 1215 690 1055 668 1030 582 938 522Z" fill="#4d7772" stroke="#91bcb1" stroke-width="2.5"/>',
 '<path data-region="garamov-domain" d="M515 338Q560 315 602 346Q616 385 592 414Q550 422 522 396Q502 368 515 338Z" fill="#c8a258" fill-opacity=".42" stroke="#ebd294" stroke-width="2.2" stroke-dasharray="6 4"/>',
 '<path data-region="marcher-league" d="M648 310Q685 294 726 314Q724 346 682 352Q645 340 648 310Z" fill="#4d7c0f" fill-opacity=".55" stroke="#bef264" stroke-width="1.8" stroke-dasharray="5 4"/>',
 '<path data-region="lumenhold" d="M852 432Q885 418 914 438Q918 468 886 476Q852 470 852 432Z" fill="#ca8a04" fill-opacity=".58" stroke="#fde68a" stroke-width="1.8"/>',
 '<path data-region="veyrmark" d="M930 375Q985 358 1042 385Q1058 425 1018 446Q960 448 928 415Z" fill="#6d28d9" fill-opacity=".58" stroke="#bbb5d1" stroke-width="2" stroke-dasharray="5 4"/>',
 '<path data-region="hollow-crown-shore" d="M1262 588Q1302 574 1326 604Q1320 634 1286 636Q1256 622 1262 588Z" fill="#593d4a" fill-opacity=".68" stroke="#ad8496" stroke-width="1.8" stroke-dasharray="4 4"/></g>',
 '<g id="mapLayerBorders" fill="none" stroke="#e0c58b" stroke-width="2.4" stroke-dasharray="8 7" stroke-opacity=".72"><path d="M315 365L445 352L525 398L545 458L545 495L565 552L665 588"/><path d="M615 412L660 358L770 345L845 368L898 422L925 482L872 562"/><path d="M255 415L315 482L405 512L485 502L545 458"/><path d="M665 588L740 562L872 562L938 522L1030 582L1055 668"/><path d="M770 295L830 368L935 360L1035 385L1135 370L1265 405L1375 365"/></g>',
 '<g id="mapLayerTerrain" fill="none" stroke="#e3dfc3" stroke-opacity=".42" stroke-width="1.5"><path d="M285 236Q355 184 438 206T580 185T701 213M300 256Q365 207 438 229T580 208T696 236M320 276Q385 230 450 251T585 232T675 256M320 420Q370 390 414 425T495 440M340 440Q382 415 420 448T486 460M680 605Q740 580 800 612T910 625T1005 615M700 626Q760 600 820 633T912 645T1015 635M1060 224Q1110 200 1175 229T1280 253"/></g>',
 '<g id="mapLayerTerrainDetails" pointer-events="none"><g fill="#c7c2a3" fill-opacity=".23" stroke="#f0e7cb" stroke-opacity=".48" stroke-width="1.5" stroke-linejoin="round"><path d="M280 444l24-45 24 45-10-8-14-18-14 18Z"/><path d="M315 463l29-57 29 57-11-9-18-25-18 25Z"/><path d="M355 452l20-39 20 39-8-7-12-17-12 17Z"/><path d="M398 464l28-54 28 54-11-8-17-24-17 24Z"/><path d="M447 448l20-38 20 38-8-7-12-17-12 17Z"/></g><g fill="none" stroke="#8fc1c4" stroke-linecap="round" stroke-linejoin="round"><path d="M1018 407C990 438 1033 455 1004 483S1027 520 1008 546 1034 574 1052 602 1084 629 1065 657" stroke-width="8" stroke-opacity=".18"/><path d="M1018 407C990 438 1033 455 1004 483S1027 520 1008 546 1034 574 1052 602 1084 629 1065 657" stroke-width="3.2" stroke-opacity=".65"/></g><g fill="#2e493d" fill-opacity=".35" stroke="#b6c6a0" stroke-opacity=".48" stroke-width="1"><path d="M760 632l9-19 9 19zM776 648l10-22 10 22zM798 631l9-19 9 19zM818 657l11-24 11 24zM841 640l9-20 9 20zM861 662l10-22 10 22zM883 644l9-19 9 19zM902 662l10-23 10 23zM922 645l9-20 9 20zM944 660l10-22 10 22zM965 642l9-20 9 20zM985 659l10-21 10 21z"/></g><g fill="none" stroke="#8a9e73" stroke-opacity=".52" stroke-width="1.4"><path d="M718 524q16-12 32 0t32 0t32 0t32 0M711 538q16-12 32 0t32 0t32 0t32 0M824 548q15-10 30 0t30 0t30 0"/></g><g fill="#d9c994" fill-opacity=".14"><circle cx="1122" cy="287" r="3"/><circle cx="1150" cy="310" r="2.5"/><circle cx="1184" cy="275" r="2.5"/><circle cx="1215" cy="300" r="3"/><circle cx="1240" cy="324" r="2"/><circle cx="1170" cy="340" r="2.5"/></g></g>',
 '<g id="mapLayerRoads" fill="none" stroke-linecap="round" stroke-linejoin="round"><path id="wmRouteNorth" class="wm-route wm-route-north" d="M430 238 C478 270 505 306 550 340 S580 371 568 392 S638 417 685 445 S712 477 742 505 S802 540 850 566"/><path id="wmRouteSouth" class="wm-route wm-route-south" d="M430 603 C480 586 522 571 568 555 S633 529 680 485 S711 470 741 504 S822 532 849 570"/><path id="wmRoutePass" class="wm-route wm-route-pass" d="M368 445 C360 456 349 466 337 475 S360 497 398 517"/><path id="wmTrackMarket" class="wm-route-minor" d="M568 555 Q602 582 630 610 T710 700 M875 590 Q902 612 930 650"/><path id="wmRouteFrontier" class="wm-route wm-route-north" d="M495 268 C520 220 558 170 595 125"/></g>',
 '<\/g>',
 '<g id="mapLayerRivers" fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"></g>',
 '<g id="mapLayerCanonicalRoads" fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"></g>',
 "<g id=\"mapLayerRegionLabels\">\n <g class=\"wm-region\" data-region=\"skeld\" tabindex=\"0\" role=\"button\" aria-label=\"Skeld Maritime Empire\">\n  <rect class=\"wm-region-plaque\" x=\"88\" y=\"235\" width=\"205\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M99 243H282\"/>\n  <text x=\"101\" y=\"257\" class=\"wm-region-sub\">THE KRAKEN · SEA POWER</text><text x=\"101\" y=\"274\" class=\"wm-region-title\">SKELD MARITIME EMPIRE</text>\n </g>\n <g class=\"wm-region\" data-region=\"garam\" tabindex=\"0\" role=\"button\" aria-label=\"Garam Empire\">\n  <rect class=\"wm-region-plaque\" x=\"357\" y=\"164\" width=\"210\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M368 172H556\"/>\n  <text x=\"370\" y=\"186\" class=\"wm-region-sub\">THE DIREWOLF · WINTER CROWN</text><text x=\"370\" y=\"203\" class=\"wm-region-title\">GARAM EMPIRE</text>\n </g>\n <g class=\"wm-region\" data-region=\"steppe\" tabindex=\"0\" role=\"button\" aria-label=\"Eastern Steppe Empire\">\n  <rect class=\"wm-region-plaque\" x=\"1041\" y=\"150\" width=\"230\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M1052 158H1260\"/>\n  <text x=\"1054\" y=\"172\" class=\"wm-region-sub\">SUN · SPEAR · CLAN CONFEDERATION</text><text x=\"1054\" y=\"189\" class=\"wm-region-title\">EASTERN STEPPE</text>\n </g>\n <g class=\"wm-region\" data-region=\"avarra\" tabindex=\"0\" role=\"button\" aria-label=\"Avarran High Empire\">\n  <rect class=\"wm-region-plaque\" x=\"274\" y=\"348\" width=\"210\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M285 356H473\"/>\n  <text x=\"287\" y=\"370\" class=\"wm-region-sub\">THE FALCON · HIGH PASSES</text><text x=\"287\" y=\"387\" class=\"wm-region-title\">AVARRAN HIGHLANDS</text>\n </g>\n <g class=\"wm-region\" data-region=\"valedorn\" tabindex=\"0\" role=\"button\" aria-label=\"Valedorn High Capital and direct Crownlands\">\n  <rect class=\"wm-region-plaque wm-region-kingdom\" x=\"620\" y=\"348\" width=\"195\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M631 356H804\"/>\n  <text x=\"633\" y=\"370\" class=\"wm-region-sub\">HIGH THRONE · ALL CROWNS</text><text x=\"633\" y=\"387\" class=\"wm-region-title\">VALEDORN</text>\n </g>\n <g class=\"wm-region\" data-region=\"ashen\" tabindex=\"0\" role=\"button\" aria-label=\"Ashen Empire\">\n  <rect class=\"wm-region-plaque\" x=\"357\" y=\"512\" width=\"200\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M368 520H546\"/>\n  <text x=\"370\" y=\"534\" class=\"wm-region-sub\">PHOENIX · QUILL · ENGINEERING</text><text x=\"370\" y=\"551\" class=\"wm-region-title\">ASHEN EMPIRE</text>\n </g>\n <g class=\"wm-region\" data-region=\"thornwald\" tabindex=\"0\" role=\"button\" aria-label=\"Thornwald Empire\">\n  <rect class=\"wm-region-plaque\" x=\"875\" y=\"581\" width=\"190\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M886 589H1054\"/>\n  <text x=\"888\" y=\"603\" class=\"wm-region-sub\">THE STAG · FOREST LAW</text><text x=\"888\" y=\"620\" class=\"wm-region-title\">THORNWALD</text>\n </g>\n <g class=\"wm-region\" data-region=\"ordel\" tabindex=\"0\" role=\"button\" aria-label=\"Ordel River Empire\">\n  <rect class=\"wm-region-plaque\" x=\"1070\" y=\"424\" width=\"195\" height=\"48\" rx=\"5\"/><path class=\"wm-region-rule\" d=\"M1081 432H1254\"/>\n  <text x=\"1083\" y=\"446\" class=\"wm-region-sub\">THE TROUT · RIVER TRADE</text><text x=\"1083\" y=\"463\" class=\"wm-region-title\">ORDEL RIVER EMPIRE</text>\n </g>\n </g>",
 '<g id="mapLayerIslands" fill="#627d77" stroke="#c1d0bf" stroke-width="3"><path d="M165 295C185 272 213 278 224 302 239 321 232 343 247 360 250 380 233 402 209 394 190 405 168 389 169 371 152 354 148 322 165 295Z"/><path d="M118 417C132 398 153 405 163 421 178 435 169 454 153 464 137 469 122 452 118 417Z"/><path d="M1420 680C1445 658 1485 670 1498 700 1514 728 1498 754 1471 761 1440 767 1417 739 1420 680Z" fill="#593d4a" stroke="#ad8496"/></g>',
 '<g id="mapLayerSeaRoutes" fill="none" stroke-linecap="round"><path id="wmRouteSea" class="wm-route" d="M194 334 C160 315 120 330 76 390 S74 500 135 560 S190 650 205 740" stroke="#92c5cc" stroke-width="3.5" stroke-dasharray="4 8" stroke-opacity=".92"/><path d="M194 334 C222 305 250 285 285 270" stroke="#92c5cc" stroke-width="2" stroke-dasharray="2 7" stroke-opacity=".7"/><text x="82" y="485" fill="#b7d4d0" stroke="#193035" stroke-width="3" paint-order="stroke" font-size="11" letter-spacing="2" transform="rotate(65 82 485)">SKELD SEA LANE</text></g>',
 '<g fill="#d8d1ba" fill-opacity=".7" font-family="Georgia,serif" font-size="13" letter-spacing="4"><text x="210" y="540" transform="rotate(-14 210 540)">THE GREY SEA</text><text x="1070" y="810">SOUTHERN OCEAN</text><text x="850" y="100">THE NORTHERN REACH</text></g><g id="worldMapMarkers"></g>',
 '<g transform="translate(1490 115)" pointer-events="none"><circle r="38" fill="#11191b" fill-opacity=".78" stroke="#d9c69a" stroke-opacity=".7"/><circle r="30" fill="none" stroke="#d9c69a" stroke-opacity=".23"/><path d="M0-29L6-3 0 3-6-3Z" fill="#e4d09a"/><path d="M0 29L6 3 0-3-6 3Z" fill="#78958c"/><path d="M-29 0L-3-5 0 0-3 5Z" fill="#9cae9e"/><path d="M29 0L3-5 0 0 3 5Z" fill="#9cae9e"/><circle r="3" fill="#ead8ab"/><text x="0" y="-46" text-anchor="middle" class="wm-compass-label">N</text><text x="0" y="51" text-anchor="middle" class="wm-compass-label">S</text><text x="-48" y="4" text-anchor="middle" class="wm-compass-label">W</text><text x="48" y="4" text-anchor="middle" class="wm-compass-label">E</text></g><g transform="translate(80 820)" class="wm-scale"><path d="M0 0H130M0 -6V6M65 -4V4M130 -6V6" stroke="#d9c69a" stroke-width="2"/><text x="65" y="22" text-anchor="middle">16,384 × 8,192 · 120 CANONICAL SEATS</text></g>',
 '</g></svg><div class="wm-map-overlay wm-map-overlay-top"><span><i></i> UNIFIED WORLD ATLAS · 120 CANONICAL SEATS</span><span id="worldMapCanonMeta">18 WATERSHEDS · 1,015 EXTENDED CARDS · 1,025 STORY CARDS</span></div><div class="wm-map-overlay wm-map-overlay-bottom"><span>DRAG TO PAN · SCROLL TO ZOOM · CLICK ANY SEAT TO LAUNCH CAMPAIGN</span><span>BLENDER RELIEF + CANONICAL GAZETTEER</span></div></div>',
 '<div class="wm-layerbar"><strong>Layers</strong><button data-layer="relief" class="active" type="button">Relief Plates</button><button data-layer="empires" class="active" type="button">Empires</button><button data-layer="borders" class="active" type="button">Borders</button><button data-layer="rivers" class="active" type="button">Watersheds</button><button data-layer="cities" class="active" type="button">Cities</button><button data-layer="strongholds" class="active" type="button">Strongholds</button><button data-layer="sites" class="active" type="button">Sites</button><button data-layer="roads" class="active" type="button">Roads & routes</button><button data-layer="terrain" class="active" type="button">Terrain</button></div>',
 '<div class="wm-map-footer"><span><i class="wm-dot city"></i>Settlement / seat</span><span><i class="wm-dot fort"></i>Fortress / sovereign holding</span><span><i class="wm-dot site"></i>Archive / landmark</span><span><i class="wm-line"></i>Major route</span><span><i class="wm-border-key"></i>Proposed frontier</span><span><i class="wm-terrain-key"></i>Blender relief & watersheds</span></div>',
"<section class=\"wm-atlas-register\"><header class=\"wm-register-head\"><div><div class=\"eyebrow\">FIELD GAZETTEER · POLITICS & TRAVEL</div><h3>Borders, roads and the small places between</h3><p>The High Throne governs the continental order. These lines show proposed constituent-realm frontiers—not proof of independent foreign sovereignty. A road never grants passage rights by itself.</p></div><div class=\"wm-register-seal\"><strong>12</strong><small>proposed frontiers</small></div></header><div class=\"wm-register-section\"><div class=\"wm-register-title\"><h4>Who borders whom?</h4><span>SCHEMATIC · NOT A TREATY MAP</span></div><div id=\"worldMapBorderList\" class=\"wm-border-grid\"></div><div class=\"wm-border-specials\"><article><b>Skeld Maritime Empire</b><p>No land frontier is assigned in this draft; its connections are maritime.</p></article><article><b>Veyrmark · autonomous constituent crown</b><p>It retains its ruler and local privileges under the High Throne; its exact adjoining frontiers remain unresolved.</p></article><article><b>Hollow Crown Citadel</b><p>An ancient hostile stronghold, not an eighth living empire.</p></article></div></div><div class=\"wm-register-section\"><div class=\"wm-register-title\"><h4>Major corridors</h4><span>DISTANCES NOT SURVEYED</span></div><div id=\"worldMapRouteList\" class=\"wm-route-grid\"><article class=\"wm-route-card\"><small>OVERLAND · ROYAL TRAFFIC</small><h5>Northern Crown Corridor</h5><p>Rimegard → Garamov Domain → Blackthorne Keep → Valedorn High Capital → Blackfen → Goldmere</p><button type=\"button\" data-route=\"north-crown\">Focus route ↗</button></article><article class=\"wm-route-card\"><small>LOGISTICS · DEPOT SUPPLY</small><h5>Ashen Southern Supply Road</h5><p>Aurevannis → Ironvale → Imperial Depot → Blackfen → Goldmere</p><button type=\"button\" data-route=\"south-supply\">Focus route ↗</button></article><article class=\"wm-route-card\"><small>HIGHLAND · BEACON NETWORK</small><h5>Avarran Passchain</h5><p>Falcrest → guarded approaches → beacon network</p><button type=\"button\" data-route=\"passchain\">Focus route ↗</button></article><article class=\"wm-route-card\"><small>MARITIME · NAVIGATION</small><h5>Skeld Maritime Approaches</h5><p>Kraken’s Reach → coastal approaches → overseas trading lanes</p><button type=\"button\" data-route=\"skeld-sea\">Focus route ↗</button></article><article class=\"wm-route-card wm-route-card-banner\"><small>NORTHERN FRONTIER · DEFENCE NETWORK</small><h5>Monolith and Northern Crown Frontier</h5><p>Rimegard → northern garrisons → Monolith rampart sections → Northern Reach. The route is schematic and does not imply surveyed distances.</p><button type=\"button\" data-route=\"northern-frontier\">Focus frontier ↗</button><button type=\"button\" data-open-card=\"241\">Open combat doctrine ↗</button></article></div><p class=\"wm-register-note\">The map is not to scale. Lines establish neither mileage nor universal transit rights.</p></div><div class=\"wm-register-section\"><div class=\"wm-register-title\"><h4>Tiny details with real consequences</h4><span>FIELD NOTES</span></div><div class=\"wm-field-grid\"><article><b>Mileposts and waykeepers</b><p>Direction marks, damaged signs, blocked drains, broken bridge boards and repair rolls.</p></article><article><b>Ore carts and foundries</b><p>Load limits, axles, fuel, tools, skilled labour and the difference between ore and delivered equipment.</p></article><article><b>Market and granary records</b><p>Weights, spoilage, seed reserves, delivery receipts and contested measures.</p></article><article><b>Ferries and soundings</b><p>Water levels, ferry manifests, safe landings, depth notes and delayed departures.</p></article></div></div><aside class=\"wm-atlas-caveat\"><b>Cartographer’s note</b><span>Valedorn is the High Capital, not the whole continent. The High Throne is supreme; the seven empires and other crowns retain internal government under the Continental Compact. Proposed frontiers and routes are schematic, and a border line never creates a right of passage.</span></aside></section>",
 '</div>',
 '<aside class="wm-map-sidebar"><div class="wm-side-head"><div><div class="eyebrow">Map register</div><h3>Selected location</h3></div><span class="wm-cross">✦</span></div>',
 '<div id="worldMapSelection" class="wm-selection"><div class="wm-empty-mark">⌖</div><h4>Choose a place on the map</h4><p>Select a city, keep, territory, or empire label to inspect its role in the chronicle.</p></div><div class="wm-side-divider"></div><div class="eyebrow">Quick destinations</div>',
 "<div class=\"wm-quick-list\"><button data-quick=\"blackthorne\" type=\"button\"><span>♜</span><b>Blackthorne Keep</b><small>House Garamov · Eldar’s seat</small></button><button data-quick=\"garam-domain\" type=\"button\"><span>◈</span><b>Sovereign Domain</b><small>18,240 km² · permission-only frontier</small></button><button data-quick=\"valedorn-city\" type=\"button\"><span>♛</span><b>Royal City of Valedorn</b><small>The Lion Crown · succession crisis</small></button><button data-quick=\"blackfen\" type=\"button\"><span>⌁</span><b>Blackfen</b><small>Bridge and toll control</small></button><button data-quick=\"ironvale\" type=\"button\"><span>⚒</span><b>Ironvale</b><small>Ore road and foundries</small></button><button data-quick=\"goldmere\" type=\"button\"><span>⚖</span><b>Goldmere</b><small>Granaries and grain ledgers</small></button><button data-quick=\"avarran-beacon\" type=\"button\"><span>⌁</span><b>Avarran Beacon Tower</b><small>Passchain warnings</small></button><button data-quick=\"ordel-ferry\" type=\"button\"><span>≈</span><b>Ordel Ferry Ledger</b><small>Crossing and flood records</small></button><button data-quick=\"skeld-sounding-post\" type=\"button\"><span>⚓</span><b>Skeld Sounding Post</b><small>Harbour approach</small></button><button data-quick=\"thornwald-wayhouse\" type=\"button\"><span>✧</span><b>Thornwald Guest Wayhouse</b><small>Forest track and guest-right</small></button><button data-quick=\"north-waystation\" type=\"button\"><span>⌖</span><b>North Crown Waystation</b><small>Rest, fodder and wheel repair</small></button><button data-quick=\"crown-road-milepost\" type=\"button\"><span>⟷</span><b>Crown Road Milepost</b><small>Proposed route reference</small></button><button data-quick=\"imperial-relay\" type=\"button\"><span>✉</span><b>Imperial Relay Station</b><small>Sealed dispatch handover</small></button><button data-quick=\"hollow-crown\" type=\"button\"><span>✦</span><b>Hollow Crown Citadel</b><small>Separate ancient stronghold</small></button><button data-quick=\"family-vault\" type=\"button\"><span>▤</span><b>Garamov Family Vault</b><small>Ancestral records</small></button><button data-quick=\"veyrmark\" type=\"button\"><span>◇</span><b>Veyrmark</b><small>Independent buffer polity</small></button><button data-quick=\"skeld-harbour\" type=\"button\"><span>⚓</span><b>Skeld Safe Harbour</b><small>Maritime logistics</small></button><button data-quick=\"royal-archives\" type=\"button\"><span>▤</span><b>Royal Archives of Valedorn</b><small>Evidence and legitimacy</small></button></div>",
 '<div class="wm-map-note"><strong>Cartographer’s note</strong><p>Place positions, routes, and border lines are schematic. The map does not override the Story Cards. Locations whose proper names are not established in canon are labeled by role, not invented as facts.</p></div></aside></div>'
 ].join('');
 const INITIAL_SCALE=1.12,MAX_SCALE=4.2;
 const WORLD_W_CANON=16384,WORLD_H_CANON=8192;
 const LEGACY_TO_CAMPAIGN_ID={
  'garam-capital':'rimegard','garam-domain':'blackthorne_keep','blackthorne':'blackthorne_keep',
  'family-vault':'blackthorne_keep','rose-garden':'blackthorne_keep','valedorn-city':'valedorn_city',
  'royal-archives':'valedorn_city','blackfen':'blackfen','ironvale':'ironvale','goldmere':'goldmere',
  'veyrmark':'silvercross','island-exiles':'island_of_exiles','ashen-capital':'aurevannis',
  'steppe-seat':'ordu_tengir','avarran-seat':'falcrest','ordel-seat':'tiravel',
  'skeld-harbour':'krakens_reach','thornwald-seat':'thornhall','hollow-crown':'hollow_crown_citadel',
  'imperial-depot':'northmark_depot','blackfen-causeway':'blackfen','ordel-ferry':'crown_sluice',
  'goldmere-weighhouse':'goldmere','thornwald-wayhouse':'hearth_oath','north-waystation':'northmark_depot',
  'avarran-beacon':'eagle_roost','skeld-sounding-post':'outer_sounding','crown-road-milepost':'valedorn_city',
  'imperial-relay':'blackfen','high-throne':'valedorn_city','great-gathering':'valedorn_city',
  'lion-square':'valedorn_city','northern-rampart':'the_monolith','silvercross':'silvercross',
  'lumenhold':'lumenhold','elyrath':'elyrath_ruins','sun-dial-citadel':'ordu_tengir',
  'broken-arch-tiravel':'tiravel','grand-sounding-post':'blackfen','sea-wall-krakens-reach':'krakens_reach',
  'blackthorne-ward':'blackthorne_ward','frostgate-outer-hall':'frostgate_outer_hall',
  'marcher-thornwall':'thornwall_keep','ordel-sluice-gates':'crown_sluice',
  'falcrest-scaffold':'falcrest','thornwald-charcoal-trenches':'thornhall',
  'ironvale-furnace-sluice':'ironvale','moat-ashcombe-watchtowers':'moat_ashcombe',
  'rimegard-sledge-ramp':'rimegard'
 };
 const REGION_TO_CAMPAIGN_ID={
  'garam':'rimegard','steppe':'ordu_tengir','avarra':'falcrest','valedorn':'valedorn_city',
  'ashen':'aurevannis','thornwald':'thornhall','ordel':'tiravel','skeld':'krakens_reach',
  'veyrmark-region':'silvercross','veyrmark':'silvercross','lumenhold':'lumenhold',
  'marcher-league':'thornwall_keep','garamov-domain':'blackthorne_keep',
  'hollow-crown-region':'hollow_crown_citadel','hollow-crown-shore':'elyrath_ruins'
 };
 const POLITY_DISPLAY_NAMES={
  garamov_domain:'House Garamov · Sovereign Enclave',garam:'Garam Empire · Constituent Crown',
  valedorn:'High Throne · Valedorn Crownlands',ashen:'Ashen Empire · Constituent Crown',
  steppe:'Eastern Steppe Empire · Constituent Crown',avarran:'Avarran High Empire · Constituent Crown',
  ordel:'Ordel River Empire · Constituent Crown',skeld:'Skeld Maritime Empire · Constituent Crown',
  thornwald:'Thornwald Empire · Constituent Crown',veyrmark:'Veyrmark · Autonomous Principality',
  lumenhold:'Lumenhold · Pontiff-King’s State',marcher:'The Marcher League',
  hollow_crown:'Hollow Crown · Ancient Frontier'
 };
 const POLITY_DEFAULT_CARD={
  garamov_domain:2,garam:4,valedorn:4,ashen:4,steppe:4,avarran:4,ordel:4,skeld:4,thornwald:4,
  veyrmark:5,lumenhold:5,marcher:5,hollow_crown:9
 };
 function projX(wx){return Math.round((wx/WORLD_W_CANON)*16000)/10}
 function projY(wy){return Math.round((wy/WORLD_H_CANON)*9000)/10}
 function resolveCampaignFocusId(item,isRegion){
  if(!item)return 'blackthorne_keep';
  if(item.campaignId)return item.campaignId;
  if(isRegion)return REGION_TO_CAMPAIGN_ID[item.id]||'valedorn_city';
  return LEGACY_TO_CAMPAIGN_ID[item.id]||item.id||'blackthorne_keep';
 }
 let scale=INITIAL_SCALE,tx=800-800*INITIAL_SCALE,ty=450-450*INITIAL_SCALE,drag=null,focusMode=false,selectedId=null;
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function svg(tag,attrs){const el=document.createElementNS(NS,tag);Object.entries(attrs||{}).forEach(function(pair){el.setAttribute(pair[0],String(pair[1]))});return el}
 function point(e){const r=document.getElementById('worldMapSvg').getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*1600,y:(e.clientY-r.top)/r.height*900}}
 function apply(){const g=document.getElementById('worldMapCanvas');if(g)g.setAttribute('transform','translate('+tx+' '+ty+') scale('+scale+')');const l=document.getElementById('worldMapZoomLabel');if(l)l.textContent=Math.round(scale*100)+'%'}
 function zoom(next,x,y){x=x==null?800:x;y=y==null?450:y;next=Math.max(.62,Math.min(MAX_SCALE,next));const ratio=next/scale;tx=x-(x-tx)*ratio;ty=y-(y-ty)*ratio;scale=next;apply()}
 function center(p){tx=800-p.x*scale;ty=450-p.y*scale;apply()}
 function getItem(id,isRegion){return (isRegion?regions:places).find(function(p){return p.id===id})}
 function select(id,isRegion){
  const p=getItem(id,isRegion);if(!p)return;selectedId=id;center(p);
  document.querySelectorAll('#worldMapMarkers .wm-marker').forEach(function(m){m.classList.toggle('is-selected',m.dataset.place===id)});
  const focusId=resolveCampaignFocusId(p,isRegion);
  const campaignHref='./game.html?focus='+encodeURIComponent(focusId);
  const popMeta=p.population?'<span>Pop '+Number(p.population).toLocaleString('en-US')+'</span>':'';
  const garMeta=p.garrison?'<span>Garrison '+Number(p.garrison).toLocaleString('en-US')+'</span>':'';
  const panel=document.getElementById('worldMapSelection');
  panel.innerHTML='<div class="wm-meta"><span>'+esc(p.type||'Region')+'</span><span>'+esc(p.empire||'')+'</span>'+popMeta+garMeta+'</div><h4>'+esc(p.title)+'</h4><p>'+esc(p.desc)+'</p><div class="wm-selection-actions"><a class="wm-open-campaign" id="worldMapOpenCampaign" href="'+esc(campaignHref)+'">Open Seat in Live Campaign →</a><button type="button" class="wm-open-dossier" id="worldMapOpenDossier">Open canon dossier ↗</button></div>';
  document.getElementById('worldMapOpenDossier').addEventListener('click',function(){if(typeof openDossier==='function')openDossier(p.card||4)});
 }
 function makeMarkers(){
  const holder=document.getElementById('worldMapMarkers');
  holder.replaceChildren();

  // Major places receive deliberate cartographic plaques. Minor sites remain
  // discoverable through search, hover, keyboard focus and the location register.
  const plaques={
   'island-exiles':{x:20,y:440,w:124,kicker:'OFFSHORE HOLDING',lines:['Island of Exiles']},
   'avarran-seat':{x:205,y:461,w:164,kicker:'AVARRAN · CONSTITUENT CROWN',lines:['Falcrest','High Seat']},
   'skeld-harbour':{x:210,y:306,w:172,kicker:'SKELD · CONSTITUENT CROWN',lines:['Kraken’s Reach','Maritime Capital']},
   'garam-capital':{x:440,y:242,w:174,kicker:'GARAM · CONSTITUENT CROWN',lines:['Rimegard','Imperial Capital']},
   'garam-domain':{x:345,y:287,w:185,kicker:'SOVEREIGN JURISDICTION',lines:['Garamov Domain','18,240 km²']},
   'blackthorne':{x:592,y:365,w:163,kicker:'HOUSE GARAMOV',lines:['Blackthorne Keep']},
   'valedorn-city':{x:707,y:411,w:183,kicker:'HIGH CAPITAL · LION THRONE',lines:['Valedorn — High','Capital']},
   'blackfen':{x:764,y:476,w:150,kicker:'STRATEGIC CROSSING',lines:['Blackfen']},
   'ironvale':{x:430,y:571,w:128,kicker:'MINES & FOUNDRIES',lines:['Ironvale']},
   'goldmere':{x:864,y:522,w:142,kicker:'GRAIN & MARKETS',lines:['Goldmere']},
   'veyrmark':{x:970,y:354,w:160,kicker:'CONSTITUENT CROWN',lines:['Veyrmark']},
   'ashen-capital':{x:443,y:618,w:174,kicker:'ASHEN · CONSTITUENT CROWN',lines:['Aurevannis','Imperial Capital']},
   'steppe-seat':{x:1108,y:233,w:192,kicker:'STEPPE · SEASONAL ASSEMBLY',lines:['Ordu-Tengir','Assembly Seat']},
   'ordel-seat':{x:1108,y:514,w:168,kicker:'ORDEL · CONSTITUENT CROWN',lines:['Tiravel','River Capital']},
   'thornwald-seat':{x:840,y:659,w:170,kicker:'THORNWALD · CONSTITUENT CROWN',lines:['Thornhall','Imperial Seat']},
   'hollow-crown':{x:1260,y:680,w:154,kicker:'ANCIENT STRONGHOLD',lines:['Hollow Crown','Citadel']},
   'silvercross':{x:1030,y:371,w:178,kicker:'VEYRMARK · CONSTITUENT CROWN',lines:['Silvercross','Veyrmark Capital']},
   'lumenhold':{x:895,y:460,w:188,kicker:'PONTIFF-KING · THEOCRACY',lines:['Lumenhold','Ecclesiastical Seat']},
   'elyrath':{x:1265,y:536,w:202,kicker:'FORGOTTEN FIRST EMPIRE',lines:['Elyrath','Ruined Capital']},
   'high-throne':{x:615,y:263,w:244,kicker:'SUPREME CONTINENTAL AUTHORITY',lines:['High Throne of All Crowns','Seat: Valedorn']},
   'great-gathering':{x:850,y:304,w:218,kicker:'CIRCULAR COUNCIL · INTERREGNUM',lines:['Great Gathering of Crowns','Isolde presides']}
  };

  places.forEach(function(p){
   const capital=/capital|seat/i.test(p.type)||p.tier==='capital';
   const isCanonicalExtra=!!p.isCanonicalExtra;
   const klass='wm-marker '+(p.layer==='strongholds'?'wm-fort':p.layer==='sites'?'wm-site':'wm-city')+(capital?' wm-capital':'')+(plaques[p.id]?' wm-has-plaque':' wm-minor-label')+(isCanonicalExtra?' wm-canon-extra':'');
   const focusId=resolveCampaignFocusId(p,false);
   const g=svg('g',{class:klass,tabindex:'0',role:'button','aria-label':p.title+' — '+p.type,'data-place':p.id,'data-campaign-id':focusId,'data-layer':p.layer});
   const tip=svg('title',{});tip.textContent=p.title+' — '+p.type+'. Click to inspect or open in live campaign.';
   g.append(tip);

   const c=plaques[p.id];
   if(c){
    const h=25+c.lines.length*13;
    const edgeX=Math.max(c.x,Math.min(p.x,c.x+c.w));
    const edgeY=Math.max(c.y,Math.min(p.y,c.y+h));
    const leader=svg('path',{class:'wm-pin-leader',d:'M'+p.x+' '+p.y+' L'+edgeX+' '+edgeY});
    const card=svg('g',{class:'wm-pin-plaque'});
    card.append(
     svg('rect',{class:'wm-pin-card-bg',x:c.x,y:c.y,width:c.w,height:h,rx:4}),
     svg('path',{class:'wm-pin-card-accent',d:'M'+(c.x+4)+' '+(c.y+6)+' V'+(c.y+h-6)}),
     svg('text',{class:'wm-pin-kicker',x:c.x+11,y:c.y+12}),
     svg('text',{class:'wm-pin-card-title',x:c.x+11,y:c.y+26})
    );
    card.querySelectorAll('text')[0].textContent=c.kicker;
    const title=card.querySelectorAll('text')[1];
    c.lines.forEach(function(line,i){const t=svg('tspan',{x:c.x+11,dy:i===0?'0':'13'});t.textContent=line;title.append(t)});
    g.append(leader,card);
   }else{
    const hint=svg('text',{class:'wm-pin-hover-label',x:p.x+(p.x>1320?-10:10),y:p.y-9,'text-anchor':p.x>1320?'end':'start'});
    hint.textContent=p.title;
    g.append(hint);
   }

   const ringR=capital?9.5:(isCanonicalExtra?4.4:6.6);
   const coreR=capital?4.0:(isCanonicalExtra?2.0:2.9);
   g.append(
    svg('circle',{class:'wm-marker-ring',cx:p.x,cy:p.y,r:ringR}),
    svg('circle',{class:'wm-marker-core',cx:p.x,cy:p.y,r:coreR})
   );
   g.addEventListener('pointerdown',function(e){e.stopPropagation()});
   g.addEventListener('click',function(e){e.stopPropagation();select(p.id,false)});
   g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();select(p.id,false)}});
   holder.appendChild(g);
  });
 }

 function syncCanonicalAtlasLayers(){
  return Promise.all([
   import('./game/world-gazetteer.js'),
   import('./game/world-scale-manifest.js')
  ]).then(function(mods){
   const gaz=mods[0],manifest=mods[1];
   const locations=Array.isArray(gaz.GAZETTEER_LOCATIONS)?gaz.GAZETTEER_LOCATIONS:[];
   const routes=Array.isArray(gaz.GAZETTEER_ROUTES)?gaz.GAZETTEER_ROUTES:[];
   const rivers=typeof manifest.getSubdividedMajorRivers==='function'?manifest.getSubdividedMajorRivers():[];
   const locById=new Map(locations.map(function(l){return [l.id,l]}));

   // 1. Render 18 smooth Catmull-Rom continental rivers
   const riverLayer=document.getElementById('mapLayerRivers');
   if(riverLayer&&rivers.length){
    riverLayer.replaceChildren();
    rivers.forEach(function(rv){
     const pts=rv.points||[];
     if(pts.length<2)return;
     const d=pts.map(function(pt,idx){
      const sx=projX(pt.x),sy=projY(pt.y);
      return (idx===0?'M':'L')+sx+' '+sy;
     }).join(' ');
     const wBase=Math.max(1.2,Math.min(3.4,(rv.width||16)/7.5));
     riverLayer.appendChild(svg('path',{class:'wm-river-halo',d:d,'stroke-width':(wBase*2.4).toFixed(2)}));
     riverLayer.appendChild(svg('path',{class:'wm-river-stream',d:d,'stroke-width':wBase.toFixed(2),'data-river':rv.id||''}));
    });
   }

   // 2. Render canonical 190 trunk routes across the 120 settlements
   const canonRoadLayer=document.getElementById('mapLayerCanonicalRoads');
   if(canonRoadLayer&&routes.length){
    canonRoadLayer.replaceChildren();
    routes.forEach(function(rt){
     const a=locById.get(rt.from),b=locById.get(rt.to);
     if(!a||!b)return;
     const isSea=rt.terrain==='sea'||rt.terrain==='maritime';
     const ax=projX(a.x),ay=projY(a.y),bx=projX(b.x),by=projY(b.y);
     const mx=(ax+bx)*0.5,my=(ay+by)*0.5;
     const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;
     const bend=(isSea?0.12:0.06)*Math.min(28,len*0.25)*((((a.x+b.y)%2)===0)?1:-1);
     const cx=Math.round((mx+(-dy/len)*bend)*10)/10,cy=Math.round((my+(dx/len)*bend)*10)/10;
     canonRoadLayer.appendChild(svg('path',{
      class:isSea?'wm-canon-sea-route':'wm-canon-road-route',
      d:'M'+ax+' '+ay+' Q'+cx+' '+cy+' '+bx+' '+by
     }));
    });
   }

   // 3. Synchronize existing curated places & append all remaining 120 canonical settlements
   const representedCampaignIds=new Set();
   places.forEach(function(p){
    const cid=resolveCampaignFocusId(p,false);
    p.campaignId=cid;
    const loc=locById.get(cid);
    if(loc){
     representedCampaignIds.add(loc.id);
     if(!p.population&&loc.population)p.population=loc.population;
     if(!p.garrison&&loc.garrison)p.garrison=loc.garrison;
     if(p.id===loc.id||p.id==='blackthorne'||p.id==='valedorn-city'||p.id==='garam-capital'||p.id==='ashen-capital'||p.id==='steppe-seat'||p.id==='avarran-seat'||p.id==='ordel-seat'||p.id==='skeld-harbour'||p.id==='thornwald-seat'||p.id==='hollow-crown'||p.id==='silvercross'||p.id==='lumenhold'||p.id==='elyrath'){
      p.x=projX(loc.x);
      p.y=projY(loc.y);
     }
    }
   });
   locations.forEach(function(loc){
    if(representedCampaignIds.has(loc.id))return;
    const isFort=/fort|keep|citadel|watch|gate|tower|wall|beacon|monolith|stronghold/i.test((loc.kind||'')+' '+(loc.tier||'')+' '+loc.name);
    const isSite=/abbey|ruin|wayhouse|depot|station|sluice|harbor|port|sounding|vault|hall/i.test((loc.kind||'')+' '+loc.name);
    const layer=isFort?'strongholds':isSite?'sites':'cities';
    places.push({
     id:loc.id,
     campaignId:loc.id,
     title:loc.subtitle?loc.name+' — '+loc.subtitle:loc.name,
     type:loc.kind||loc.tier||'Canonical Settlement',
     tier:loc.tier||'town',
     empire:POLITY_DISPLAY_NAMES[loc.polityId]||loc.polityId||'Continental Seat',
     layer:layer,
     x:projX(loc.x),
     y:projY(loc.y),
     population:loc.population||0,
     garrison:loc.garrison||0,
     card:POLITY_DEFAULT_CARD[loc.polityId]||4,
     isCanonicalExtra:true,
     desc:loc.description||(loc.name+' in '+(loc.region||'the continent')+'. '+(loc.infrastructure||''))
    });
    representedCampaignIds.add(loc.id);
   });
   makeMarkers();
   const meta=document.getElementById('worldMapCanonMeta');
   if(meta)meta.textContent=locations.length+' SEATS · '+rivers.length+' WATERSHEDS · '+routes.length+' ROUTES · 1,015 EXTENDED CARDS · 1,025 STORY CARDS';
   window.__worldAtlasUnified={
    totalPlaces:places.length,
    canonicalLocationsCount:locations.length,
    riverCount:rivers.length,
    routeCount:routes.length,
    reliefPlatesCount:8
   };
  }).catch(function(err){
   if(typeof console!=='undefined'&&console.warn)console.warn('Unified atlas dynamic sync fallback:',err);
  });
 }

 function renderBordersBW(){
  const target=document.getElementById('worldMapBorderList');if(!target)return;target.replaceChildren();
  borderPairsBW.forEach(function(pair){
   const a=getItem(pair.a,true),b=getItem(pair.b,true);if(!a||!b)return;
   const el=document.createElement('article');el.className='wm-border-card';
   el.innerHTML='<div class="wm-border-pair"><button type="button" data-border="'+esc(a.id)+'">'+esc(a.title)+'</button><span>↔</span><button type="button" data-border="'+esc(b.id)+'">'+esc(b.title)+'</button></div><small>PROPOSED FRONTIER</small><p>'+esc(pair.basis)+'</p><button type="button" class="wm-border-open" data-frontier-card="'+pair.card+'">Open frontier Story Card ↗</button>';
   el.querySelectorAll('[data-border]').forEach(function(btn){btn.addEventListener('click',function(){select(btn.dataset.border,true)})});
   const dossier=el.querySelector('[data-frontier-card]');if(dossier)dossier.addEventListener('click',function(){if(typeof openDossier==='function')openDossier(Number(dossier.getAttribute('data-frontier-card')))});
   target.appendChild(el);
  });
 }
 function focusRouteBW(id){const route=routeDetailsBW.find(function(r){return r.id===id});if(!route)return;document.querySelectorAll('#worldMapSvg .wm-route').forEach(function(p){p.classList.toggle('wm-route-selected',p.id===route.path)});scale=Math.max(scale,1.13);center({x:route.x,y:route.y});apply();document.querySelectorAll('#worldMapRouteList [data-route]').forEach(function(b){b.classList.toggle('is-selected',b.dataset.route===id)});const panel=document.getElementById('worldMapSelection');if(panel)panel.innerHTML='<div class="wm-meta"><span>'+esc(route.kind)+'</span><span>Working atlas route</span></div><h4>'+esc(route.title)+'</h4><p>'+esc(route.sequence)+'</p><p>'+esc(route.detail)+'</p><button type="button" id="wmRouteOpenDossier">Open route Story Card ↗</button>';const open=document.getElementById('wmRouteOpenDossier');if(open)open.addEventListener('click',function(){if(typeof openDossier==='function')openDossier(route.card)})}
function results(q){
  const box=document.getElementById('worldMapSearchResults');q=String(q||'').trim().toLowerCase();
  if(!q){box.hidden=true;box.replaceChildren();return}
  const found=places.filter(function(p){return (p.title+' '+p.type+' '+p.empire+' '+p.desc).toLowerCase().includes(q)}).map(function(p){return Object.assign({isRegion:false,isRoute:false},p)}).concat(regions.filter(function(p){return (p.title+' '+p.desc).toLowerCase().includes(q)}).map(function(p){return Object.assign({isRegion:true,isRoute:false},p)})).concat(routeDetailsBW.filter(function(p){return (p.title+' '+p.kind+' '+p.sequence+' '+p.detail).toLowerCase().includes(q)}).map(function(p){return Object.assign({isRegion:false,isRoute:true,type:p.kind,empire:'Working atlas route',desc:p.detail},p)})).slice(0,10);
  box.replaceChildren();box.hidden=false;
  if(!found.length){const el=document.createElement('div');el.textContent='No matching locations in the current atlas.';el.style.cssText='padding:10px;color:#a8a79e;font-size:11px';box.append(el);return}
  found.forEach(function(p){const b=document.createElement('button');b.type='button';b.innerHTML='<span>'+esc(p.title)+'</span><small>'+esc(p.type)+' · '+esc(p.empire||'')+'</small>';b.addEventListener('click',function(){document.getElementById('worldMapSearch').value=p.title;box.hidden=true;if(p.isRoute)focusRouteBW(p.id);else select(p.id,p.isRegion)});box.append(b)});
 }
 function setLayer(layer,on){
  const ids=layer==='relief'?['mapLayerRelief']:layer==='rivers'?['mapLayerRivers']:layer==='empires'?['mapLayerRegions','mapLayerRegionLabels']:layer==='borders'?['mapLayerBorders']:layer==='terrain'?['mapLayerTerrain','mapLayerTerrainDetails']:layer==='roads'?['mapLayerRoads','mapLayerCanonicalRoads','mapLayerSeaRoutes']:[];
  ids.forEach(function(id){const el=document.getElementById(id);if(el)el.classList.toggle('wm-layer-hidden',!on)});
  if(layer==='relief'){const svgEl=document.getElementById('worldMapSvg');if(svgEl)svgEl.classList.toggle('wm-relief-active',on)}
  document.querySelectorAll('#worldMapMarkers [data-layer="'+layer+'"]').forEach(function(el){el.classList.toggle('wm-layer-hidden',!on)});
  document.querySelectorAll('#worldmap .wm-layerbar [data-layer="'+layer+'"]').forEach(function(b){b.classList.toggle('active',on)});
 }
 window.initWorldMap=function(){
  const mount=document.getElementById('worldMapMount');if(!mount||mount.dataset.ready)return;mount.dataset.ready='1';mount.innerHTML=mapHTML;
  const svgEl=document.getElementById('worldMapSvg');if(svgEl)svgEl.classList.add('wm-relief-active');
  const roadLayer=document.getElementById('mapLayerRoads');if(roadLayer&&!document.getElementById('wmRouteBanner')){const march=svg('path',{id:'wmRouteBanner',class:'wm-route wm-route-banner',d:'M568 392 Q607 387 637 399 T681 433 Q704 450 711 471'});roadLayer.appendChild(march);}makeMarkers();renderBordersBW();apply();syncCanonicalAtlasLayers();
  document.getElementById('worldMapZoomIn').addEventListener('click',function(){zoom(scale*1.2)});document.getElementById('worldMapZoomOut').addEventListener('click',function(){zoom(scale/1.2)});
  document.getElementById('worldMapReset').addEventListener('click',function(){scale=INITIAL_SCALE;tx=800-800*INITIAL_SCALE;ty=450-450*INITIAL_SCALE;selectedId=null;apply();document.querySelectorAll('#worldMapMarkers .wm-marker').forEach(function(m){m.classList.remove('is-selected')});document.querySelectorAll('#worldMapSvg .wm-route').forEach(function(el){el.classList.remove('wm-route-selected')});document.querySelectorAll('#worldMapRouteList [data-route]').forEach(function(b){b.classList.remove('is-selected')});});
  document.getElementById('worldMapFind').addEventListener('click',function(){const q=document.getElementById('worldMapSearch').value.trim().toLowerCase();if(!q)return;const p=places.find(function(x){return (x.title+' '+x.empire+' '+x.type).toLowerCase().includes(q)});const r=regions.find(function(x){return (x.title+' '+x.desc).toLowerCase().includes(q)});const rt=routeDetailsBW.find(function(x){return (x.title+' '+x.kind+' '+x.sequence).toLowerCase().includes(q)});if(p)select(p.id,false);else if(r)select(r.id,true);else if(rt)focusRouteBW(rt.id);else results(q)});
  document.getElementById('worldMapSearch').addEventListener('input',function(e){results(e.target.value)});document.getElementById('worldMapSearch').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();document.getElementById('worldMapFind').click()}if(e.key==='Escape')document.getElementById('worldMapSearchResults').hidden=true});
  document.getElementById('worldMapSvg').addEventListener('wheel',function(e){e.preventDefault();const p=point(e);zoom(scale*(e.deltaY<0?1.12:.89),p.x,p.y)},{passive:false});
  const shell=document.getElementById('worldMapShell');
  shell.addEventListener('pointerdown',function(e){if(e.target.closest('.wm-marker,.wm-region'))return;const p=point(e);drag={x:p.x,y:p.y,tx:tx,ty:ty};shell.classList.add('is-dragging');if(shell.setPointerCapture)shell.setPointerCapture(e.pointerId)});
  shell.addEventListener('pointermove',function(e){if(!drag)return;const p=point(e);tx=drag.tx+p.x-drag.x;ty=drag.ty+p.y-drag.y;apply()});
  const end=function(){drag=null;shell.classList.remove('is-dragging')};shell.addEventListener('pointerup',end);shell.addEventListener('pointercancel',end);shell.addEventListener('lostpointercapture',end);
  document.querySelectorAll('#worldmap .wm-layerbar [data-layer]').forEach(function(b){b.addEventListener('click',function(){setLayer(b.dataset.layer,!b.classList.contains('active'))})});
  document.querySelectorAll('#worldmap [data-quick]').forEach(function(b){b.addEventListener('click',function(){select(b.dataset.quick,false)})});
  document.querySelectorAll('#worldMapRouteList [data-route]').forEach(function(b){b.addEventListener('click',function(){focusRouteBW(b.dataset.route)})});
  document.querySelectorAll('#worldMapSvg [data-region]').forEach(function(g){g.addEventListener('click',function(){select(g.dataset.region,true)});g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();select(g.dataset.region,true)}})});
  document.getElementById('worldMapFullscreen').addEventListener('click',function(){focusMode=!focusMode;document.getElementById('worldmap').classList.toggle('is-focus-mode',focusMode);document.getElementById('worldMapFullscreen').textContent=focusMode?'Exit focus':'Focus';document.body.style.overflow=focusMode?'hidden':''});
  window.addEventListener('keydown',function(e){if(e.key==='Escape'&&focusMode){focusMode=false;document.getElementById('worldmap').classList.remove('is-focus-mode');document.getElementById('worldMapFullscreen').textContent='Focus';document.body.style.overflow=''}});
 };
})();
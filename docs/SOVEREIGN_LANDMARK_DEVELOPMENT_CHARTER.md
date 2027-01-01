# The Sovereign Landmark Development Charter

**Status:** Existing landmark blueprints remain in the Architecture & Landmarks folio; the Northern Archipelago now has a separate post-opening campaign-discovery implementation.  
**Scope:** Existing locations, architecture profiles, the Northern Archipelago regional supplement, five campaign-only characters, six Archive records and their in-game presentation.  
**Canon boundary:** No new settlement, route, polity, mapped coastline, troop establishment or permanent office is created. The five Aeskar characters are absent from the Day-1 court and first become authenticated through the Campaign Day 24 contact event. Save compatibility remains version 7.

## Objective

Make the Black Warrant's principal landmarks more recognisable, historically layered, materially coherent and playable than the benchmark locations that informed the design discussion. "Ten times better" is treated as a ten-axis quality ambition, not a literal quantitative claim or permission to enlarge every structure.

The ten axes are:

1. Distant silhouette and immediate recognition.
2. Monumentality grounded in real structure and scale.
3. Documented historical layers and provenance.
4. Distinctive cultural and political symbolism.
5. Material identity and construction logic.
6. Human use, work and everyday life.
7. Institutional and jurisdictional meaning.
8. Environmental exposure, deterioration and maintenance.
9. Connection to existing playable systems.
10. Memorable cinematic composition without copying another setting.

## Decisions

- **ADD:** A useful new design layer, historical interpretation, visual element or evidence-gated narrative opportunity.
- **DEEPEN:** A feature already present in canon, the location registry or existing gameplay receives greater depth.
- **ADAPT:** A useful architectural or narrative function is translated into an original, historically grounded Black Warrant equivalent.
- **REJECT:** A copied, supernatural, unsupported or unnecessary feature is excluded.

## Benchmark and design register

| Black Warrant location / structure | GoT benchmark | Decision | Original design objective |
|---|---|---|---|
| Blackthorne Keep and Family Vault | Winterfell and the crypts | DEEPEN / ADD / ADAPT | A dark mountain sovereign seat whose architecture records the Three Hands, the Compacts and authenticated Garamov memory. Five proposed memorial chambers remain internal subareas. |
| Greybridge Bastion | Highgarden and the Twins | ADD / DEEPEN / ADAPT | A single monumental bridge-fortress with differentiated bridgeheads, inspection sequence, timber-route obligations and restrained river terraces. |
| Hollow Crown Citadel | Harrenhal | DEEPEN / ADD / ADAPT | A ruined fortress whose construction phases, reused masonry, finite stores and disputed records can be read archaeologically. |
| Ordu-Tengir | Vaes Dothrak | DEEPEN / ADD / ADAPT | A permanent Sun-Dial Citadel and a changing seasonal assembly footprint, preserving the mobile court and diverse clan customs. |
| Silvercross | Braavos and the Iron Bank | DEEPEN / ADD / ADAPT | A chartered neutral city where secure custody, records, bridge passage and safe conduct are visible in the architecture. No banking monopoly. |
| Valedorn | King's Landing | DEEPEN / ADD / ADAPT | An original crimson-roofed river capital, with Crownward, municipal life, Seven Electors and the four-of-seven recognition system. |
| Crownward and Lion Throne | Red Keep and Iron Throne | DEEPEN / ADD / ADAPT | A distinct royal precinct and high-backed lion-mane throne in dark stone and hammered bronze, symbolising duty and recognition rather than conquest. |
| Cathedral of the First Light | Great Sept of Baelor | DEEPEN / ADD | A city-defining basilica with monumental processional approach, carved doors, cloisters and bell architecture. |
| Lumenhold Great Scriptorium | Citadel at Oldtown | DEEPEN / ADD / ADAPT | A rigorous preservation and scholarly institution, separate from secular adjudication and from Blackthorne's Survey Archive. |
| Quillspire Great Library | Citadel at Oldtown | ADD / DEEPEN / ADAPT | An imperial research and records city anchored by its existing Great Library, Chancery and Relay Hub. |
| Goldmere and the Gardens of the Golden Measure | Highgarden and the Water Gardens | ADD / DEEPEN / ADAPT | Formal gardens, orchard avenues and water-rill terraces integrated with productive land, water accounting and grain logistics. |
| Kraken's Reach, Iron Boom and Iron Lighthouse | Pyke, Lordsport, Blackwater chain and Hightower | DEEPEN / ADD / ADAPT | A basalt harbour city with natural sea-stack architecture, maintainable mechanical barrier and monumental iron-clad lighthouse. No prewritten naval battle. |
| The Monolith and Northern Archipelago research horizon | The Wall, Castle Black, Shadow Tower and Eastwatch | DEEPEN / ADD / ADAPT | Preserve the 300-mile, 1,000-foot principal solid-ice escarpment; add an evidence-led unknown northern world, not magical threats or a monster catalogue. |
| Island of Exiles | Dragonstone | ADAPT | Existing sea-cliff exile fortress and anchorage; no dragons, volcanic myth or copied dynasty. |
| Iron-Tide Fortress | Storm's End | ADAPT | Existing strait checkpoint becomes a distinctive storm-exposed coastal fortress, with resilience earned through siting and maintenance. |
| Solis-Vane | Sunspear | ADAPT | Existing southern granary becomes a warm-climate city of shaded courts and irrigation, with water use constrained by agriculture. |
| Crownward Inner Precinct | Maegor's Holdfast | DEEPEN / ADAPT | Controlled-access royal subarea within the existing Crownward, not a new building node. |
| Valedorn's Sootward, Tanners' Hollow and working wards | Flea Bottom | DEEPEN / ADAPT | Lived neighbourhoods, labour, housing, workshops, markets and sanitation; poverty is not decorative scenery. |
| Saint's Rest Abbey | House of Black and White | ADAPT / REJECT | Quiet memorial, hospice, library and lawful custodial practices; no Faceless Men, supernatural identity exchange or ritual murder. |
| Altai-Bazar | Qarth | DEEPEN / ADAPT | Existing permanent caravan city becomes a distinctive trade gateway with clan exchange yards and diplomatic market courts. |
| Aurevannis | Meereen | DEEPEN / ADAPT | Existing ivory-stone imperial capital gains public-works identity without copied pyramids, slavery or harpy imagery. |
| Cinderforge / Astapor | Astapor | REJECT | Do not create a slave-soldier production city. Preserve Cinderforge's established foundry and armory identity. |
| Dragonpit / dragon lore | Dragonpit | REJECT | No dragon enclosure, surviving dragons or supernatural bestiary. |
| The Dreadfort | The Dreadfort | REJECT | Do not create a torture-centred fortress identity merely to reproduce a villainous castle. |

## In-game implementation

The existing Foreign Crowns / Cultures & Faiths screen's Architecture & Landmarks tab now renders:

- Existing settlement artwork where a registered `artPath` is available.
- Existing population, garrison and polity data.
- The ten-axis landmark design standard.
- Separate ADD, DEEPEN, ADAPT and REJECT decision lists.
- Existing gameplay hooks and canon guardrails.
- Northern frontier research status and evidence gates for the Monolith.
- Existing Locate actions focused on the existing strategic-map settlement.
- Native strategic-map landmark silhouettes built by `black_warrant_godot/src/overworld/landmark_silhouette_builder.gd` and mounted by `black_warrant_godot/scripts/world_3d.gd` for 37 existing settlement IDs. Each location groups repeated primitive geometry into at most five MultiMesh/material draw groups.
- Existing bespoke Blackthorne Keep, Frostgate, Greybridge and Widow's Notch GLB models remain intact. Cloudbridge and Ironcrag receive correctly scaled city/fortress bases instead of generic hamlet markers.

### Live in-game context

The Architecture & Landmarks folio reads current values from the existing campaign and world registries rather than treating a design blueprint as completed construction. Each mapped profile presents:

- Current campaign clock, player position and selected strategic-map location.
- The number of existing route edges touching the profile's settlement or linked settlements.
- Current polity standing, stance and treaty count from the existing diplomacy ledger.
- Current active-march destination, segment progress and queued route hops for the Northern Crown Corridor.
- Blackthorne's current treasury, winter grain, Black Banner and Domain Warden counts, plus the existing five-stratum Deep Reach survey percentages.
- Valedorn's current Electoral recognition and Goldmere's existing Elector standing.
- The Monolith's current watch-readiness percentage alongside its registered garrison and settlement population.
- Existing Greybridge crossing and Kraken's Reach harbour-ledger summaries where present in the current save.

These are read-only views of existing data. They do not advance time, move the player, alter a route, issue an order, change a relationship, modify a resource or create a new campaign field. Location actions continue to use the existing Locate signal and strategic-map focus. The eleven Volume XCI collections and 44 public-safe biographies remain retrospective; no authored post-Day-1 story chain is activated.

The detailed programme remains explicitly `DESIGN_BLUEPRINT_READ_ONLY`: the strategic-map silhouettes are location-scale visual identifiers, not claims that full walkable city interiors or every proposed building have been completed. They create no settlement, route, collision-driven gameplay system, construction queue or campaign state.

## Story integration

Volume XCI's eleven retrospective collections are retained. A supplemental landmark section deepens the history and design meaning of Blackthorne Keep, Greybridge, Valedorn, Lumenhold, Quillspire, Silvercross, Kraken's Reach, Goldmere and the Monolith. It does not create a new historical event, battle, character, route or post-opening campaign scene. The public read-only Archive record `ext_1137` remains linked to the same 44 existing dossier characters and now indexes the additional existing locations.

## Northern frontier evidence policy

The Monolith's 300-mile defensive line and principal 1,000-foot solid-glacial-ice escarpment remain unchanged. Its masonry core remains explicitly absent. Ice creep, fractures, thermal exposure, meltwater, avalanche load, supply and maintenance continue to constrain the wall.

The Northern Archipelago remains an unmapped frontier beyond the existing Monolith and is distinct from Skeld's known 35-island Western Archipelago. Its coastline, islands, routes and settlement sites are not assigned coordinates or map nodes. The human Aeskar confederacy is introduced through a five-stage live campaign beginning on Campaign Day 24, not as retroactive Day-1 court knowledge. The Aeskar contain five cultural groupings, use Aeskar Speech, preserve oral law through witness and carved records, and elect a temporary Storm-Speaker through the Great Moot. The Korr are tall-bodied human communities, not a non-human species. They create no eighth empire or additional polity.

The runtime supplement adds five named people (Runa Aeskar, Hadrun Korr, Ivara Korr, Sella Ashwake and Torr Vask) and six public Archive entries. Their dossiers have no Day-1 location or polity assignment. The campaign's decisions affect saved Moot standing, herd protection, field evidence, iron accountability, war pressure, grain, treasury and existing watch readiness. The optional `northern_frontier` field is included in the existing version-7 save; no version migration is required.

The regional fauna is deliberately selective and ecologically grounded: limited relict Whiteback mammoth herds, rare wild Whitehorn woolly rhinoceroses, Ridge-Ox working animals, polar bears, musk oxen, wolves and a cold-coast marine food web. Mammoths are social animals, not cavalry; woolly rhinoceroses are not domesticated. The setting rejects surviving Neanderthal populations, dinosaurs, pterosaurs, prehistoric marine reptiles, megalodon and unrelated tropical megafauna. Field reports must distinguish witnesses, physical traces, repeatable observations, habitat and population evidence. The Day-1 court has no authenticated northern contact; the campaign records when and how that knowledge changes.

## Protected invariants and acceptance criteria

- Exactly 120 settlement records and 190 route edges remain.
- The architecture atlas contains 27 profiles, with 25 links to existing settlement IDs.
- Existing populations, garrisons, polity identities, 120 settlements and 190 routes remain unchanged; the separate supplement adds five non-Day-1 Aeskar dossiers and six Archive entries to the runtime Vault.
- Valedorn remains a kingdom and High Capital; Garamov Domain remains inside Garam.
- The Monolith remains solid glacial ice without a masonry core; its principal escarpment remains 1,000 feet within the 300-mile line.
- Black Banner and Domain security establishments remain unchanged and separate.
- The historical timeline still ends at Campaign Day 1 · Late Autumn · 06:00; the five-stage Northern Frontier story is a new post-opening playable arc.
- One optional, validated `northern_frontier` campaign-state field is added to existing v7 saves; no NPC-memory injection, mission engine, construction queue or save-version migration is added.
- Node validation and Godot GUT coverage check all design decisions, profile links, existing world counts and the northern evidence boundary.

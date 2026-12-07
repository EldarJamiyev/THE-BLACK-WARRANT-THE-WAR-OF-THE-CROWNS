<div align="center">

# ♜ THE BLACK WARRANT

### THE WAR OF THE CROWNS

**The Valedorn Chronicle · A grounded medieval political saga**

*Honour without vanity. Loyalty without blindness. Victory without forgetting its cost.*

[![Story Cards](https://img.shields.io/badge/STORY_CARDS-10_+_548-D4B36E?style=for-the-badge&labelColor=111619)](./game/canon-data.js)
[![Living Empires](https://img.shields.io/badge/LIVING_EMPIRES-7-8CA89C?style=for-the-badge&labelColor=111619)](#the-seven-living-empires)
[![Atlas](https://img.shields.io/badge/WORLD_ATLAS-INTERACTIVE-88AFC1?style=for-the-badge&labelColor=111619)](./black_warrant_fandom_ultimate.html#worldmap)
[![Offline archive](https://img.shields.io/badge/ARCHIVE-OFFLINE_READY-7A9C82?style=for-the-badge&labelColor=111619)](#run-the-archive)
[![No build](https://img.shields.io/badge/BUILD-NOT_REQUIRED-BB9771?style=for-the-badge&labelColor=111619)](#run-the-archive)

[**ENTER THE ARCHIVE ↗**](./black_warrant_fandom_ultimate.html) · [**EXPLORE THE WORLD ATLAS**](./black_warrant_fandom_ultimate.html#worldmap)

[Core Story Cards](./game/canon-data.js) · [Extended 548 Cards](./adventure-USN2mtkSgpdm-story-cards-548.json) · [Atlas reference](./WORLD_ATLAS_SEVEN_EMPIRES.md) · [Domain survey map](./assets/maps/garamov-domain-survey.svg) · [Map runtime](./world-map.js) · [Character portraits & search](./archive-experience.js) · [Strategy tools runtime](./chronicle-tools.js) · [Strategy tools styles](./chronicle-tools.css) · [Validation](./scripts/validate-world-canon.mjs)

## Character portrait rendering

Every character in the directory has a separate repository-hosted portrait at `assets/character-portraits/{card-id}.svg`. Artwork varies by character identity, role, and faction palette; every portrait is an individual static file. The site makes no third-party runtime image requests, so portraits do not depend on a free quota or remote service. An inline illustration remains as a fallback if a local file is missing. Portraits are original illustrated interpretations, not canonical reference photographs.

</div>

---

> [!IMPORTANT]
> **The source of truth for the chronicle is the Story Card JSON.** This repository contains **10 Story Cards** that preserve the setting's core knowledge. The website, README, and map help readers navigate the setting, while the Story Cards keep key facts consistent. The JSON contains **10 high-density cards**; the map links locations, routes and proposed frontiers to their dedicated entries.

## High Throne canon

The **High Throne of All Crowns** sits in **Valedorn, the High Capital**. Its holder is formally styled the **Emperor or Empress of All Crowns**, supreme ruler of the known world's constituent realms under the Continental Compact. Seven constituent empires retain their own rulers, armies and internal laws under the Continental Compact. Their formal seats are **Rimegard, Aurevannis, Ordu-Tengir, Falcrest, Tiravel, Kraken’s Reach and Thornhall**. Four of the Seven Electors formally recognize a High Sovereign. The current story opens at Blackthorne Keep after Aldric III's death. Eldar remains at his sovereign seat; he is not automatically attending a Great Gathering in Valedorn, and the High Throne remains disputed.

[Open the High Throne and Crowns page](./black_warrant_fandom_ultimate.html#highthrone) · [High Throne dossier](./black_warrant_fandom_ultimate.html#card-4) · [Black Banner combat doctrine](./black_warrant_fandom_ultimate.html#card-3)

## The chronicle at a glance

<table>
<tr>
<td width="33%" valign="top">

### ♛ The Crown

**King Aldric III is dead.** Five principal claims reach for Valedorn's Lion Crown. Four of the Seven Electors are required for formal recognition—but recognition alone cannot force loyalty or end a war.

</td>
<td width="34%" valign="top">

### ⚔ The Warrant

**Two separate chains of command.** King Rovan III commands Garam's conventional Imperial Army. Eldar Garamov commands the elite Black Banner, which answers directly to him.

</td>
<td width="33%" valign="top">

### 🗺 The Atlas

**Geography has consequences.** A high pass, flooded causeway, broken bridge, disputed toll, empty granary or late courier can matter as much as a battle plan.

</td>
</tr>
</table>

## Enter the world

| Destination | Open it for |
|---|---|
| **[Interactive Archive](./black_warrant_fandom_ultimate.html)** | Searchable dossiers, characters, institutions, sites, laws, historical records, rankings, comparisons, relationship navigation, timeline, quiz, notes and export tools. |
| **[The World Atlas](./black_warrant_fandom_ultimate.html#worldmap)** | The illustrated map, clickable places, empire layers, search, route focus, frontier register, field gazetteer and location dossiers. |
| **[Interactive Strategy Desks](./black_warrant_fandom_ultimate.html)** | Twelve reader tools: faction war simulator, Valedorn succession tracker, archive-based roster builder, turn-by-turn campaign ledger, intelligence evidence board, logistics calculator, siege planner, treaty drafter, dynastic register, lore challenge, scenario forge and operational planner. Reader scenario state is saved locally in the browser. |
| **[Core Story Cards](./game/canon-data.js)** | The runtime memory source: **10 Story Cards** in `game/canon-data.js` reconciled with **548 Extended Story Cards** in [`adventure-USN2mtkSgpdm-story-cards-548.json`](./adventure-USN2mtkSgpdm-story-cards-548.json) (`558` total). |
| **[Canon Atlas Reference](./WORLD_ATLAS_SEVEN_EMPIRES.md)** | The text-first geographic and political reference, including explicit notes on unresolved borders and schematic routes. |
| **[Validation Script](./scripts/validate-world-canon.mjs)** | Cross-checks the Story Cards, archive index, atlas links and map references. |

## The Garamov Domain — surveyed sovereign territory

Eldar's **Garamov Domain** is specified as an **18,240 km²** mountain sovereignty within Garam, with a **565.0 km surveyed frontier**, a census of **31,600**, and Night's Crown at **5,460 m**. The local boundary is a fixed survey; the wider continental overview remains schematic where canon says borders are unresolved.

The runtime is now **10 Story Cards**. Domain settlement, infrastructure and survey details are grouped in the Domain card; routes and strategic works are grouped in the Atlas card. The World Atlas and interactive map retain detailed reader-facing reference material.

The register covers **5 urban centres, 18 chartered villages, 12 hamlets, 7 estates, 9 mines, 2 quarries, 8 active principal roads plus 1 condemned track, 5 named crossings, 7 major fortifications and 31 border watch stations**. Entry by anyone from outside—including King Rovan III and Garam's army—requires Eldar's express permission under the ancient Compact. Residents retain lawful holdings and customary rights; territorial sovereignty is not the same thing as Eldar personally owning every home and field.

[**Open the interactive survey map**](./black_warrant_fandom_ultimate.html#worldmap) · [Survey map SVG](./assets/maps/garamov-domain-survey.svg) · [Master Domain Story Card](./black_warrant_fandom_ultimate.html#card-2) · [Closed-frontier law](./black_warrant_fandom_ultimate.html#card-2)

## The seven living empires

The world has **seven living empires**. Valedorn is a kingdom, while Veyrmark is an independent polity. Vhalzareth's Hollow Crown Citadel is an ancient stronghold—not an eighth empire.

<table>
<tr>
<th width="19%">Realm</th>
<th width="23%">Heraldry</th>
<th width="33%">Strategic identity</th>
<th>What limits it</th>
</tr>
<tr>
<td><strong>Garam Empire</strong></td>
<td>🐺 Direwolf · ice, midnight blue, weathered iron</td>
<td>Winter endurance, disciplined defence, duty and hard-won resilience.</td>
<td>Severe climate, costly transport and limited agricultural surplus.</td>
</tr>
<tr>
<td><strong>Avarran High Empire</strong></td>
<td>🦅 Falcon · sky blue, white, steel</td>
<td>Cliff fortresses, guarded passes, engineers and elite knights.</td>
<td>Narrow approaches and difficult terrain slow defenders and invaders alike.</td>
</tr>
<tr>
<td><strong>Eastern Steppe Empire</strong></td>
<td>☀ Sun & Spear · gold, rust red, dark leather</td>
<td>Mounted mobility, reconnaissance, clan networks and open-country warfare.</td>
<td>Horses need water, pasture, rest and seasonal planning.</td>
</tr>
<tr>
<td><strong>Ashen Empire</strong></td>
<td>🔥 Phoenix & Quill · ivory, charcoal, burnt copper</td>
<td>Scholarship, administration, engineering, roads and organised campaigns.</td>
<td>Infrastructure and bureaucracy cannot automatically produce consent or loyalty.</td>
</tr>
<tr>
<td><strong>Ordel River Empire</strong></td>
<td>🐟 Trout · river blue, red, silver</td>
<td>Grain, timber, iron, barges, mills, bridges and trade.</td>
<td>Floods, damaged crossings and blockades can interrupt supply.</td>
</tr>
<tr>
<td><strong>Skeld Maritime Empire</strong></td>
<td>🐙 Kraken · sea green, iron grey, salt white</td>
<td>Shipyards, salt works, sea lanes, coastal trade and exploration.</td>
<td>Ships consume materials, provisions, maintenance and skilled labour.</td>
</tr>
<tr>
<td><strong>Thornwald Empire</strong></td>
<td>🦌 Stag · forest green, storm silver, antler gold</td>
<td>Heavy infantry, forest defence, local guides and guest-right.</td>
<td>Forest roads constrain movement; rival houses can weaken unity.</td>
</tr>
</table>

### Quantified force and state baseline

The strategic ranges are recorded in the [World Atlas](./WORLD_ATLAS_SEVEN_EMPIRES.md#strategic-population-territory-and-force-baselines), while the Domain's annual budget, food reserve, resource output and civil appeal process are detailed in its operating baseline. The core figures are deliberate ranges for consistent roleplay, not newly surveyed facts.

- **Black Banner:** 1,000 sworn members in five mixed 160-person field companies plus a 200-person central cadre. About 420 can deploy in 24 hours, 650 in 72 hours and up to 800 within seven days in ordinary conditions. The 800 field billets and 200 central billets reconcile with the primary-duty allocation; specialist attachments are not extra troops. It remains the greatest combat brotherhood, but finite manpower and supply prevent simultaneous deployment everywhere.
- **Garamov Domain:** 31,600 residents, 18,240 km² and a 565.0 km surveyed frontier. Its 700 permanent territorial/security personnel and 1,200–1,800 reservists are separate from the Banner and Garam's Imperial Army; reservists are drawn from the existing workforce, not added to it. A representative normal-year ledger balances 137,000 SM receipts against 132,000 SM spending, leaving a 5,000 SM surplus. Grain stores hold 1,700–2,100 tonnes; normal imports are 2,000–3,100 tonnes/year, rising to 2,900–4,100 tonnes after a poor harvest. Fodder stores hold 2,000–2,600 tonnes, while open-season road capacity is planned at 100–150 loaded cart movements/day.
- **Garam Imperial Army:** 26,000–32,000 standing personnel and 45,000–60,000 in a major muster, but usually only 18,000–25,000 can be sustained in a single northern theatre.
- **House succession:** Eldar's eligible descendants precede Serella and her descendants, then Cassian and his descendants, then an eligible adult Garamov dynast confirmed by the Domain High Court. Aliya is first civil Regent under the Standing Regency Writ; military continuity under Cedric is a separate, temporary defensive custody.

Runtime Story Card audit: all **548 existing cards** retain their original titles and order; each card's exact canonical title is now included among its retrieval keys. This adds no duplicate cards and helps exact-name references activate the correct existing card.

These figures do not resolve Valedorn's still-contested High Throne succession, turn Vhalzareth's ancient Ashen Host into the modern Ashen Empire, or alter the Domain's fixed survey and closed-frontier law.

### Valedorn · the Lion Crown

Valedorn is the kingdom at the centre of the succession crisis—not an eighth empire. The five principal claims are **Queen Isolde Valemont**, **Prince Edric Aldricson**, **Duke Roderic Vael**, **Lady Maerwynn Solmere**, and **Eldar Garamov**. The crowned golden Lion represents the Crown as an institution, not a claimant's private emblem. Four of the Seven Electors are required for formal recognition.

### The ancient threat

Vhalzareth's Hollow Crown Citadel is a remote ancient hostile stronghold. The Forgotten First Empire belongs to the past. The ancient Ashen Host associated with Vhalzareth is distinct from the modern Ashen Empire ruled by Emperor Darius Varkhan. The Seven Seals are an evidence-driven historical mystery; conflicting records, witnesses, inscriptions and old agreements must be examined rather than treated as automatic proof of a supernatural answer.

## Eldar Garamov · sovereignty, law and command

**His Sovereign Highness, Eldar Garamov, Grand Duke of House Garamov**, rules a self-governing sovereign domain *inside the formal borders of the Garam Empire*. An ancient compact recognises the domain's internal courts, laws, revenue, coinage, administration and security. Eldar is not King of Garam and does not command its regular Imperial Army.

<table>
<tr>
<th>Formation</th>
<th>Chain of command</th>
<th>Role</th>
</tr>
<tr>
<td><strong>Garam Imperial Army</strong></td>
<td>King Rovan III, through Grand Constable Hadran Keld</td>
<td>The conventional force: professional soldiers and provincial levies, normally deployed first in ordinary wars.</td>
</tr>
<tr>
<td><strong>The Black Banner</strong></td>
<td>Eldar Garamov directly</td>
<td>A separate elite standing force for existential threats, difficult sieges, decisive breakthroughs and severe defensive crises.</td>
</tr>
</table>

King Rovan III is stoic, honourable, dutiful and principled. He and Eldar maintain mutual respect and an armed peace; neither is automatically subordinate to the other. When Eldar invokes the Black Warrant, he personally leads the Banner's operation. The setting does not grant any army limitless supplies, effortless victories or freedom from consequences.

## The World Atlas · a map built for stories

The map is an illustrated, interactive atlas—not a modern street map or a surveyed geographical instrument. The new wide-layout design gives realm names, location plaques and routes separate visual roles so readers can scan the geography before opening individual dossiers.

### Atlas features

<table>
<tr>
<td width="50%" valign="top">

**⌖ Readable place labels**

Major seats and strongholds use dedicated nameplates. Smaller landmarks stay selectable and reveal their names on hover or keyboard focus, rather than filling the map with overlapping text.

**⌁ Layered geography**

Toggle empires, frontiers, cities, strongholds, sites, roads and terrain. Use the search field to jump to a named place or route.

</td>
<td width="50%" valign="top">

**⟷ Route register**

Follow the Northern Crown Corridor, Ashen Southern Supply Road, Avarran Passchain and Skeld Maritime Approaches. Route focus highlights the line and links to its Story Card.

**▤ Frontier register**

Twelve proposed adjacency pairs link to their dedicated frontier cards. Each row distinguishes a working cartographic proposal from a measured border or a guaranteed right of passage.

</td>
</tr>
</table>

### Map legend

| Symbol / treatment | Meaning |
|---|---|
| **Gold settlement pin** | City, seat or settlement |
| **Red-centred pin** | Fortress, keep or sovereign holding |
| **Sea-green pin** | Archive, landmark or secondary site |
| **Gold dashed line** | Major overland route |
| **Pale dashed line** | Mountain pass or minor track |
| **Blue-green dashed line** | Conceptual maritime connection |
| **Gold dashed frontier** | Proposed adjacency; not a surveyed treaty border |
| **Realm nameplate** | Clickable political region; Valedorn is explicitly labelled as a kingdom |

### Frontier register · proposed, not surveyed

These relationships are the atlas's current working arrangement. The adjacency is a navigational proposal, **not proof of a precise boundary course, treaty wording, ownership of every crossing, or permission for an army to pass**.

| Realm | Proposed land neighbours |
|---|---|
| **Garam Empire** | Avarran High Empire · Kingdom of Valedorn · Eastern Steppe Empire |
| **Avarran High Empire** | Garam Empire · Kingdom of Valedorn · Ashen Empire |
| **Kingdom of Valedorn** | Garam · Avarran · Ashen · Eastern Steppe · Ordel River · Thornwald |
| **Ashen Empire** | Avarran · Valedorn · Thornwald |
| **Eastern Steppe Empire** | Garam · Valedorn · Ordel River |
| **Ordel River Empire** | Valedorn · Eastern Steppe · Thornwald |
| **Thornwald Empire** | Ashen · Valedorn · Ordel River |
| **Skeld Maritime Empire** | No land frontier assigned in this working map; maritime connections instead |
| **Veyrmark** | Sovereign independent polity; exact contiguous neighbours unresolved |
| **Hollow Crown Citadel** | Ancient stronghold, not an empire or separate frontier state |

### Route book

| Route | Working itinerary | Why it matters |
|---|---|---|
| **Northern Crown Corridor** | Garam Imperial Capital → Sovereign Domain → Blackthorne Keep → Royal City of Valedorn → Blackfen → Goldmere | Links imperial authority, House Garamov, the Lion Crown, the marsh crossing and grain markets. |
| **Ashen Southern Supply Road** | Ashen Imperial Capital → Ironvale → Imperial Depot → Blackfen → Goldmere | Connects industrial output, stores, the crossing and food supply. |
| **Avarran Passchain** | Avarran High Seat → guarded mountain approaches → beacon/watchpost network | Passes, weather, rockfall, garrisons and wagon limits determine access. |
| **Skeld Maritime Approaches** | Skeld Safe Harbour → coastal approaches → overseas trading lanes | Navigation, anchorage, harbour repair, customs and cargo handling shape maritime power. |

These routes are schematic. Their displayed sequence does not establish a surveyed road, exact mileage, travel time or automatic transit rights. Weather, road damage, ferry capacity, fodder, permissions, cargo weight and local law all affect movement.

### Places that change the outcome

- **Blackthorne Keep** — House Garamov's ancestral seat, sovereign residence and military headquarters.
- **Blackfen** — marshland and fortified crossing associated with Baroness Mirelle Ashcombe; its bridge and intersecting roads shape movement and tolls.
- **Ironvale** — mining and foundry town; ore, fuel, skilled labour, tools and transport constrain production.
- **Goldmere** — grain-producing district and market centre; harvest, storage, spoilage, seed reserves and requisition all matter.
- **Royal Archives of Valedorn** — legal and historical records relevant to claims to the Crown.
- **Garamov Family Vault** and **Aliya's Rose Garden** — private and family sites at the House Garamov seat.
- **Island of Exiles** — isolated prison settlement where transport, provisioning and communication are consequential.
- **Skeld Safe Harbour** — a schematic maritime stronghold whose shipyards, provisions, repairs and customs give it strategic value.
- **Hollow Crown Citadel** — a remote ancient stronghold tied to the disputed history of Vhalzareth and the Ashen Host.
- **Atlas supplements** — proposed causeways, waystations, mileposts, beacons, ferry ledgers, weighhouses, sounding posts and relay stations add practical travel detail without being silently promoted to established towns.

<details>
<summary><strong>Cartographer's notes · what the map does not claim</strong></summary>

- Map coordinates are drawing positions, not latitude, acreage or measured distance.
- Veyrmark's exact adjoining borders are not fixed here.
- Several imperial seat labels are descriptive; their proper city names remain unestablished.
- The Grey Sea, Southern Ocean and Northern Reach are schematic water labels, not surveyed nautical regions.
- A road does not grant an automatic right of passage. Sovereignty, ownership, occupation, jurisdiction, custom, tolls and safe conduct are different matters.
- Terrain constrains movement but does not by itself settle a political border.
- Proposed waystations, beacons and minor landmarks become established setting facts only when supported by canon evidence.
- The map and archive are reader-facing aids. Canonical facts and continuity rules are recorded in Story Cards.

</details>

## Rules that keep the story grounded

<table>
<tr>
<td width="50%" valign="top">

### Player agency

- The player controls Eldar's actions, words, decisions, thoughts and emotions.
- Other characters retain their own objectives, loyalties, doubts and agency.
- Respect, allegiance, romance or praise must emerge from established characterisation and events.

</td>
<td width="50%" valign="top">

### Logistics have weight

- Armies need food, water, rest, pay, medicine, equipment, routes and time.
- A crossing can fail; a message can arrive late; a storehouse can be empty.
- Civilian safety, law and local custom are part of the conflict, not decoration.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Evidence over convenient certainty

- Rumour, intelligence, witness testimony, documents and proven events are different kinds of evidence.
- Historical records can conflict. An unresolved name, border or treaty remains unresolved until established.
- The mystery must earn its answer.

</td>
<td width="50%" valign="top">

### Power has limits

- Each empire has strengths, liabilities and competing interests.
- The Black Banner is elite but not limitless; the regular army remains a separate institution.
- Victory has material, political and human costs.

</td>
</tr>
</table>

## Play the 2D Strategy RPG (Quick Start — Node.js 20+, 0 Build Steps)

### Option A: 1-Click Play (`PLAY_THE_GAME.bat` on Windows / `./play-the-game.sh` on Linux & macOS)
1. Download or clone this repository (`git clone https://github.com/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS.git`).
2. Requires **Node.js 20+** (or Python 3 static fallback). On Windows double-click **`PLAY_THE_GAME.bat`**; on Linux/macOS run **`./play-the-game.sh`** (auto-creates `.env` if absent, binds `server.mjs` strictly to `127.0.0.1:3000`, and opens `http://127.0.0.1:3000/game.html`). Set `ALLOW_LAN=1` only if intentionally hosting over a local network, and `ALLOW_LOCAL_LLM=1` when using localhost Ollama / Local LLM endpoints.
3. Click **AI** in the top bar (or **AI Settings** inside Parley) to choose your AI mode with zero `.env` editing:
   - **Recommended Auto (`$0` Free Cloud + Automatic Local Failover)**: Runs fast OpenRouter `:free` models (`nvidia/nemotron-3-ultra-550b-a55b:free`, `nvidia/nemotron-3.5-super-vl:free`, `google/gemma-4-31b-it:free`, `recursive/flint-v1.1:free`, `openrouter/free`), overflowing automatically if cloud quotas cap.
   - **Ollama Unlimited Local (`http://localhost:11434/v1`)**: Run `ollama pull dolphin-mistral:7b` once and launch with `ALLOW_LOCAL_LLM=1` for **100% unlimited, zero-filter, offline roleplay**.
   - **Locally Uncensored (`http://localhost:8129/v1`)**: 1-click preset (requires `ALLOW_LOCAL_LLM=1`; auto-waits up to 3 min & disables slow thinking tokens for `Qwen 3.5 9B Abliterated`).
   - **OR Roleplay / Custom Slug**: Paste any OpenRouter uncensored slug (`cognitivecomputations/dolphin-mistral-24b-venice-edition`, `thedrummer/cydonia-24b-v4.1`) or allowlisted HTTPS endpoint (`https://api.featherless.ai/v1`).
   - **100% Offline Built-In Engine**: Works on GitHub Pages or air-gapped PCs with zero external servers or keys.

### Option B: Manual Terminal Start (Node.js 20+)
```bash
npm start   # opens on http://127.0.0.1:3000/game.html
```

## Run the archive

### Open locally

1. Download `black_warrant_fandom_ultimate.html`, `world-map.js` and `world-map.css`.
2. Keep all three files in the same directory.
3. Open the HTML file in a modern browser and choose **The World Atlas**.

No package installation or build step is required. The map uses a custom SVG and does not rely on a third-party map API.

### Publish with GitHub Pages

1. Open **Settings → Pages** for the repository.
2. Select **Deploy from a branch**.
3. Choose `main` and `/(root)`, then save.
4. Open the Pages URL once deployment completes.

### Validate canon and map links

Requires Node.js 20 or later. From the repository root:

```bash
node scripts/validate-world-canon.mjs
```

The validator checks Story Card JSON and archive-index alignment, core canon distinctions, new atlas-card coverage, frontier/route links, map references and JavaScript syntax. GitHub Actions runs the repository checks on relevant changes.

## Repository file guide

| File | Role |
|---|---|
| [`game/canon-data.js`](./game/canon-data.js) + [`adventure-USN2mtkSgpdm-story-cards-548.json`](./adventure-USN2mtkSgpdm-story-cards-548.json) | **Core + Extended reference source** · 10 core + 548 extended Story Cards (`558` total) |
| [`black_warrant_fandom_ultimate.html`](./black_warrant_fandom_ultimate.html) | Searchable character and lore archive; hosts the World Atlas |
| [`world-map.js`](./world-map.js) | Interactive SVG map, place registry, label plaques, layers, route focus and card links |
| [`world-map.css`](./world-map.css) | Atlas art direction, responsive map canvas, label plaques and registers |
| [`WORLD_ATLAS_SEVEN_EMPIRES.md`](./WORLD_ATLAS_SEVEN_EMPIRES.md) | Text-first political and geographic reference |
| [`scripts/validate-world-canon.mjs`](./scripts/validate-world-canon.mjs) | Canon and cross-file consistency checks |
| [`.github/workflows/validate-world-canon.yml`](./.github/workflows/validate-world-canon.yml) | Automated validation |
| [`index.html`](./index.html) | Root entry point to the archive |

## Expanding the world without breaking canon

When adding a location, route, institution, law or custom:

1. **Add the Story Card first.** Give it a distinct title, retrieval keys, clear ownership or jurisdiction, purpose, limits and a canon-status note.
2. **Link the map to the card.** A marker or route should open the corresponding dossier instead of creating a separate, unremembered fact.
3. **Label uncertainty honestly.** Proposed geography is marked as proposed; do not invent formal city names, exact distances or passage rights to fill visual gaps.
4. **Validate before committing.** Keep the JSON, HTML index, map references and documentation aligned.

---

<div align="center">

### ♜ HONOUR WITHOUT VANITY · LOYALTY WITHOUT BLINDNESS

*The question is not merely who deserves the Crown. It is what kind of world will remain when the war is over.*

<sub>THE BLACK WARRANT · THE WAR OF THE CROWNS · 548 STORY CARDS · SEVEN LIVING EMPIRES</sub>

</div>

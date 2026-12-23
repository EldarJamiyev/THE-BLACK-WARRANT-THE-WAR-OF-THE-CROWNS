# Maelor Garamov — Story and Gameplay Integration

**Status:** Implemented historical companion and present-day legacy systems. Read with `AGENTS.md`, `ELDAR_GARAMOV_CANON.md`, `docs/GARAMOV_SECOND_FOUNDING_CANON.md`, `docs/GARAMOV_DOMAIN_FOUNDING_HISTORY.md`, `docs/THREE_HANDS_OF_THE_FIRST_COMPACT.md` and `docs/FIRST_GENERATIONS_HOUSE_GARAMOV.md`.

## 1. Purpose

Give Maelor a psychologically legible historical identity and make the First Compact’s practical obligations visible in current play. Maelor remains a historical founder, not a live Campaign Day 1 NPC. His exact dates, lifespan, death, spouse, children and genealogy to Vane remain unresolved.

The two epithets are complementary:
- **The Chain-Breaker:** popular memory of resistance to bonded labour, arbitrary seizure and the treatment of mountain households as expendable military stores.
- **The Measure-Keeper:** constitutional memory of recorded stores, measured obligations and accountable public authority.

## 2. Canon precedence

### Binding facts
1. Maelor was a bonded mountain labourer assigned to dangerous quarry, road and pass works.
2. During the War of the Broken Passes he organized fellow labourers, miners, road crews and valley households into a defensive rising. It did not seek the Garam throne.
3. The First Garamov Compact was reciprocal among House Garamov, the Seven Hearths and the Crown of Garam.
4. Maelor negotiated for House Garamov; First Speaker Ysara Venn carried the community assembly’s assent; Lord Chancellor Odran Vaust authenticated the Crown undertaking.
5. The Compact protected bounded self-government, customary rights, lawful passage, courts, common defence and limits on requisition. It was not a personal royal grant or unlimited personal authority.
6. Maelor commissioned the original Great Garamov Survey: 18,240 km², 121 principal pillars and 387 subsidiary cairns.
7. Later Crown occupation breached the First Compact and dissolved self-government in practice; it did not lawfully repeal the Compact.
8. Eldar’s restoration later remeasured, reconciled and reauthenticated surviving records and physical markers.

### Interpretive character model (not a recovered private biography)
Maelor’s central contradiction is that a man who opposed arbitrary power had to help build authority strong enough to protect communities, yet limited enough not to reproduce the system he resisted.

His proposed flaw is over-reliance on accurate measurement and written obligation as protection against manipulation. He learns that records do not enforce themselves; people control evidence, interpretation, access and remedy.

Seven behavioral axes guide scene design:
- **Justice over revenge:** resist collective punishment even when personal injury makes vengeance emotionally understandable.
- **Control versus uncertainty:** rely on records while admitting that delayed reports, damaged documents and missing testimony are not certainty.
- **Trust versus suspicion:** value demonstrated competence and permit disagreement; do not make every ally a concealed traitor.
- **Pride versus humility:** accept responsibility without claiming to embody the whole movement.
- **Courage versus fear:** distinguish necessary risk from a wasteful refusal to retreat.
- **Compassion versus severity:** protect households while acknowledging that scarcity forces painful priorities.
- **Patience versus urgency:** understand both the cost of premature resistance and the cost of waiting.

### Unspoken debt and status ledger
- **Labourers:** Maelor owes them protection and a real voice in the settlement; they do not owe him permanent obedience.
- **Valley households:** their carts, food, animals, shelter and labour are finite contributions, not an inexhaustible resource.
- **Ysara Venn:** she conveys the assembly’s mandate; her disagreement is a constitutional safeguard, not disloyalty.
- **Odran Vaust:** he must authenticate the Crown’s actual undertaking; private goodwill cannot substitute for a binding obligation.
- **House Garamov:** stewardship carries duties and limits; it does not mean ownership of the inhabitants.
- **Those harmed during the rising:** their losses are not decorative casualty statistics. Names, totals and specific outcomes require evidence.

Maelor’s status rises from bonded worker to organizer, defensive leader and principal constitutional negotiator; each increase in responsibility adds obligations and scrutiny rather than making him infallible. The House’s later prestige must not retroactively transform him into a hereditary sovereign.

His voice is practical, economical and observant. He asks who recorded an obligation, who bears its cost, which authority can enforce it, and what happens when a road closes. Use short syntax during danger, qualified exchanges during negotiation and restrained, sometimes unfinished dialogue in private moments. Do not give him modern political vocabulary or speeches that explain every theme.

## 3. Adversarial story stress tests
1. **Blocked pass:** choosing a civilian rescue may leave another route under-protected; choosing the route may leave households isolated.
2. **Crew refusal:** the organizer must investigate the obligation already demanded before treating refusal as disloyalty; the consequence may be lost work time and political friction.
3. **Household grain shortage:** identical quotas can be unfair where households have unequal stores, animals and prior contributions.
4. **Falsified tally:** investigate evidence without converting a single discrepancy into proof of a whole-network conspiracy.
5. **Divided defence:** finite labour and tools cannot secure every pass, road and settlement simultaneously.
6. **Compact negotiation:** accepting a bounded imperfect settlement may preserve lives but leave unresolved implementation disputes; continuing resistance also carries material cost.
7. **Survey challenge:** the House must accept that evidence can contradict its preferred boundary interpretation; markers and copies require inspection and adjudication.

Every major decision must have a plausible cost. A correct principle does not guarantee a painless outcome, and an understandable mistake may become the reason a later safeguard is written.

## 4. Story integration

Primary companion: `manuscript/maelor-garamov/the-chain-and-the-measure.md`.

Seven movements:
1. **The Weight of an Unrecorded Load:** small discrepancies expose how unaccountable measurement can become extraction.
2. **The Road That Took More Than It Carried:** roads require tools, labour, drainage, food, maintenance and safe working conditions.
3. **No Two Valleys Owed the Same Thing:** communities do not have identical stores, labour capacity or prior contributions.
4. **A Pass Can Be Held, Not Commanded:** finite people, time, tools and information force defensible priorities.
5. **The Three Hands:** Maelor, Ysara and Odran retain distinct mandates; none is a passive subordinate.
6. **The Measure of the Domain:** the original Great Survey makes the agreed outline physically and documentarily legible.
7. **The Instrument Does Not Belong to One Hand:** the Compact must be judged by enforcement and later stewardship, not founder worship.

The prose is a historical dramatization. Unrecorded dialogue, sensory detail and immediate scene mechanics are illustrative and do not add documentary dates, characters, casualty totals or genealogy.

## 4. Gameplay integration

The three one-shot templates in `game/maelor-garamov-legacy.js` are registered in `CAMPAIGN_EVENT_TEMPLATES` and use the existing campaign-event engine, durable one-shot story flags, existing choice effects and bounded project lifecycle.

| Event | Live trigger | Player decision | Actual consequences |
|---|---|---|---|
| **The Measure Without a Chain** | A settlement’s scarcity reaches 34/100 or higher, from Day 2 onward. | Fund a measured grain import if affordable; publish a ration and appeal register; or impose an unverified quota. | Import order spends real treasury and increases pending imports without pretending grain has arrived. Alternatives affect legality, honour, mercy, dread, unrest and trade integrity. |
| **The Petition That Cannot Be Weighed Away** | A settlement’s unrest reaches 46/100 or higher, from Day 3 onward. | Fund an open hearing if the treasury can afford 80 SM; otherwise schedule it with existing clerks and delay other circuit work; or issue an unreviewed order. | The hearing spends silver when funded and improves legal/social state. An unreviewed order worsens legality, mercy and unrest while increasing dread. |
| **A Road Cannot Be Commanded Open** | A closed, disrupted or blockaded trade route, or route flow below 70%, with a related settlement present in live state. | Fund a 240-SM, 45-day repair project or publish a safe closure and defer work. | Funded repairs reduce local commercial activity during construction and restore it on completion, while improving trade integrity and reducing unrest. Deferral preserves silver but extends the local economic cost. |

All event conditions are derived from current authoritative state. No free grain, silver, labour, route, map marker, settlement, building, army or NPC is invented. Unaffordable options are not offered. Each template is one-shot and has a durable `second_founding:<key>` lock consistent with existing campaign-event lifecycle. Event history and project state remain within existing bounded containers.

## 5. Systems coupling

- **Households and labour:** labour diverted to roads, mines, defence or courts cannot simultaneously serve harvest and household work.
- **Food and treasury:** an import order consumes silver and adds pending imports; arrival remains distinct from payment.
- **Roads and trade:** closures constrain movement and commercial activity; repair work temporarily removes capacity before restoring it.
- **Courts and legitimacy:** open hearing costs resources or administrative time; bypassing review creates a political and social cost.
- **Information fog:** household returns, route status and petition testimony are evidence with limits, not omniscient truth.
- **Survey and law:** 121 original pillars and 387 cairns belong to the founding survey; they are not an unbroken wall and are not new map pins.
- **Historical memory:** the Chain-Breaker label and Measure-Keeper record remain distinct cultural/constitutional recollections.

## 6. Strict invariants

Never:
- create a live Maelor NPC, present-day portrait identity, campaign party, office or location presence;
- invent exact dates, age, lifespan, spouse, descendants, genealogy or death;
- claim Maelor sought the Garam throne;
- convert the First Compact into a personal royal grant or Maelor’s unlimited authority;
- reduce Ysara Venn or Odran Vaust to passive witnesses;
- equate the 565 km current frontier, 31,600 current residents or 31 current watch stations with Maelor-era values;
- create additional survey pillars, cairns, border sectors, settlements, entrances, troops or resources;
- imply uninterrupted sovereign administration through the later Crown occupation;
- turn a proposed psychology or dramatized dialogue into documentary evidence;
- add supernatural explanations, destiny or plot armour;
- determine any post-Day-1 campaign outcome.

## 7. Verification

The integration tests verify:
- binding Maelor identity and survey invariants;
- distinct epithets and three institutional assents;
- deliberate unresolved chronology and genealogy;
- all three templates’ live predicates and valid choice payloads;
- real affordability gates for silver commitments;
- persistent one-shot resolution flags;
- temporary and completion effects of the 45-day road project;
- the event catalog count and existing engine compatibility.

Run `npm run build` and `npm run lint`. No runtime dependencies are added. The 10 Core + 1,015 Extended Story Card counts remain unchanged.

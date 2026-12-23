# Lord Corvin Garamov — Runtime Canon

## Identity
- **Character ID:** `corvin_garamov`
- **House:** House Garamov
- **Status:** Confirmed collateral cousin in the wider family; precise parentage and branch unresolved.
- **Campaign Day 1 placement:** Rimegard as a private petitioner (a runtime integration choice, not newly established historical fact).
- **Office and command:** No established sovereign office, military command, High Court authority or Domain negotiating commission.
- **Age, spouse, children and exact household:** Unresolved; do not invent.

## Established history
At Eldar's age twenty-two, Eldar set aside a significant personal ambition and advancement opportunity to support Lord Corvin through a serious private crisis. Corvin later dismissed the sacrifice as an ordinary family obligation requiring no acknowledgement. **The crisis remains private and unspecified.** Do not invent a crime, debt, illness, scandal, participants, location or additional misconduct.

Corvin was associated with a private back-channel proposal to trade away frontier transit rights for a ten-year verbal truce. Eldar rejected the proposal and relieved Corvin of frontier negotiations. Eldar preserved Corvin's pension and public dignity rather than staging a vindictive purge.

Corvin must not be conflated with Master Corvin Hale, Master Corvin Steelwright or Korvin Varga. Cassian's Veiled Court compromise is not Corvin's story.

## Runtime interpretation
Corvin is a status-conscious but socially controlled collateral noble. He seeks family recognition, external court access and political accommodation. He believes the House name should create opportunities but is reluctant to acknowledge the obligations attached to the family. His political disagreement with Eldar concerns the boundary between informal convenience and Compact sovereignty.

The seven-axis relationship values in `game/lord-corvin-garamov-canon.js` are proposed runtime starting values, not independent historical facts. His Rimegard appearance is an integration placement. The SVG in `assets/art/characters/Lord Corvin Garamov, a collateral noble of House Garamov and private political petitioner who holds no formal office, epithet, or military command..jpg` is his single canonical portrait source and must be reused for every portrait size, dossier, family-tree and other character-image surface. Do not generate or substitute alternate portraits.

## Knowledge boundaries
- Corvin remembers the support Eldar gave him and his own subsequent dismissal of it.
- The private crisis details remain unrecorded. NPC dialogue must not invent them.
- Other NPCs do not automatically know the private crisis or Eldar's sacrifice. They require a credible information path.
- Corvin is not a Veiled Court operative by default and has no unestablished criminal or conspiratorial conduct.

## State invariants
- Do not add Corvin to the forty-person Campaign Day 1 Blackthorne Keep court-facing roster.
- Do not change the Black Banner, Domain security, garrison, army, treasury, population, survey area or frontier totals.
- Do not give him sovereign, military or judicial authority.
- Do not give him automatic entry through the Closed Frontier. Any entry requires an appropriately scoped writ.
- Do not add him to the succession line or assign a numeric rank. His exact parentage/branch remains unresolved.
- Do not add a fabricated parentage edge to the family tree; his collateral node is intentionally detached.
- Do not predetermine his later political alignment or campaign outcome.


## Independent character and playable development

The integrated literary direction gives Corvin an independent political identity without assigning him an unsupported office or technical profession. He is a status-conscious, socially controlled collateral noble who understands that access is made from permissions and obligations, not lines on a map. He can reason about the distribution of costs and benefits; he cannot certify surveys, command works, issue writs, collect tolls, or negotiate for the Domain.

### Seven behavioral dimensions

- **Public mask:** courteous, controlled, exact, and inclined to indirect challenge.
- **Primary desire:** recover meaningful family standing and external court access without depending entirely on Eldar's favour.
- **Private fear:** public irrelevance and the humiliation of acknowledged dependence.
- **Status logic:** the House name may justify a conversation, never automatic entry, command, office, or sovereign authority.
- **Debt logic:** he remembers Eldar's sacrifice but rationalized it as ordinary family duty; the private crisis remains undisclosed.
- **Pressure response:** narrows arguments to terms, permissions, costs, and responsibility; he can be wrong, evasive, or out-argued.
- **Moral boundary:** cannot bind the Crown, Grand Duke, Compact, Black Banner, High Court, or Domain frontier.

These are literary and dialogue guidance, not new historical biography or immutable numeric statistics.

### Unspoken status and debt ledger

Eldar's age-twenty-two sacrifice remains a fact without an explanation of the private crisis. Corvin's later dismissal remains a fact without an invented motive or cure. Neither a future apology nor a permanent feud is guaranteed. Other characters receive no automatic knowledge of the sacrifice.

### Material and legal hinge

Any future transit proposal must be examined through verified land rights, local consent, road or crossing condition, seasonal capacity, labor, maintenance, security, toll distribution, time, total cost, and competent written authority. A verbal assurance, petition, map line, or audience cannot grant passage or construct infrastructure. No new route, map feature, settlement, frontier permission, treasury cost, garrison, or territorial state is established by the Corvin event chain.

### Playable integration

The three-stage chain `corvin_measure_of_access` is registered in `game/events-deck.js` and appears only when the player is physically at the existing Rimegard location:

1. `evt_corvin_measure_1_audience` — hear Corvin privately, require a written petition, or decline the audience.
2. `evt_corvin_measure_2_verbal_truce` — reaffirm Compact law, receive a non-binding written case, or refer the legal principle for review.
3. `evt_corvin_measure_3_cost_and_authority` — close the matter, allow only a future non-binding and fully costed review, or reject further consideration.

Each branch records a story flag, a Chronicle entry, and a directed relationship delta for Corvin. No option restores his negotiating commission or changes map, route, treasury, frontier, or permit state. A later physical project would require its own evidence, cost, authorization, and implementation.

The pre-campaign Corvin-POV companion scene is `manuscript/character-development/expanded-journeys/39-the-measure-of-access.md`; it revisits only the established age-twenty-two proposal and does not add a post-Aldric manuscript event. The separate Rimegard game encounter is campaign-contingent, not an automatic NPC memory or a predetermined outcome.

# Civic Occupations, Local Services and Trade Networks

## Purpose

This register integrates the missing medieval civilian occupations into institutions and settlements already present in **The Black Warrant: The War of the Crowns**. It is an occupational directory and institutional layer, not a new population system.

It creates no new named characters, residents, workforce totals, settlements, military units or additional census strata. Occupations draw on the existing Garamov Domain population groups and on institutions already established in the world.

## Accounting and legal boundaries

- The Garamov Domain remains at **31,600 residents across the existing ten POP strata**. The directory does not add workers on top of those figures.
- Farmers, herders and chartered freeholders remain the established agricultural population. The Domain’s protected landholding, lease, inheritance and customary pasture rights remain in force. This integration does **not** introduce serfdom into the Domain.
- Reeves are locally nominated and confirmed by House officers for fixed terms. Village judgments retain the existing appeal path through district circuit courts, the Hall of Petitions and the High Court.
- Rural sheriffs are district-level officers for executing lawful orders and coordinating local security. They are not an unlimited royal police force and cannot override the Compact, customary rights or the High Court.
- **Aldric Bell remains the Charter-Bailiff of Redmill Market.** His market jurisdiction is not silently expanded into the Domain’s rural sheriff office.
- Existing military and specialist headcounts are not duplicated. In particular, the Black Banner’s 40 armourer/repair billets and 50 medical billets remain included in its existing 1,000 sworn members.

## Agriculture and estate management

**Village reeves** coordinate seasonal field work, crop and livestock returns, communal obligations and local registers across the existing chartered villages. **Estate stewards** maintain leases, rents, stores, labour obligations and estate accounts.

**Millers and millwrights** operate and maintain the existing milling network, including Thornwell’s shared mill and the mills and water-management functions already recorded at Ravenbrook and Grimwater. They record grinding, tolls and grain handling; they do not create extra grain or bypass the existing harvest, spoilage, import and storage rules.

## Crafts and textiles

The existing Ironvein and Redstone smithing, tool and repair activity supports specialised **weaponsmiths** alongside general blacksmiths. Varek Ironlung remains the Cinderforge Foundry Master in the Ashen Empire; he is a continental industrial counterpart, not a newly appointed Domain officer.

**Carpenters and cartwrights** support the existing timber, cart, road and bridge crews. **Masons and master builders** maintain stonework, bridges, gates and fortifications within the existing material, labour and treasury limits.

Sablewick’s established wool and weaving function is expanded to include **fullers and dyers**. This adds the finishing stage between woven cloth and sale or use; it does not assert that a separate industrial fullery has already been constructed.

## Medicine and faith

**Barber-surgeons** are integrated as practical civilian and campaign-side practitioners for wound care, dressings, splinting, basic fracture support and tooth extraction, subject to period knowledge and available supplies. Their role is distinct from the Black Banner’s already-counted medical cadre.

**Independent apothecaries** prepare and sell herbal preparations, salves, dressings and medicines using recorded ingredients, dosage and stock. They remain independent practitioners and suppliers; no exclusive medical monopoly is created.

**Master Corvin Hale remains King Aldric III’s Last Physician in Valedorn.** His royal role, testimony and evidentiary limits are preserved. He is not converted into the commander of Domain apothecaries or village barber-surgeons. Existing parish priests and religious hierarchies are also preserved without creating a new universal religious jurisdiction inside the Garamov Domain.

## Rural enforcement and existing offices

The new rural sheriff office is institutionally separate from:

- Mara Venn’s market weights and grain-measure work.
- Aldric Bell’s Redmill Charter-Bailiff office.
- Maren Coldwell’s Frostgate Outer-Hall clerkship.
- Mira Solen’s Avarran chancellery.
- The Domain’s existing Wardens, garrisons and household guards.

Appointments and warrants must be attributable to a lawful district authority. A sheriff cannot invent a levy, seize property without lawful process or make a village judgment immune from appeal.

## Long-distance merchants and freight

The long-distance merchant profession is integrated into existing river and overland trade institutions. Merchants and factors handle cargo, credit, carriers, warehouses, manifests, insurance, passage, tariffs and delivery risk through established nodes including Troutmarket, Five-Mouths, the Frostgate Exchange Yard and Redmill Market.

The existing characters retain their exact positions:

- **Mina Pell** remains associated with the Merchant Guildhall and River Exchange.
- **Verena Bargewell** remains Guildmistress of the Five-Mouths Delta Syndicate.
- **Rellan Quist — The Lantern Broker** remains an independent freight intermediary. He coordinates carriers and warehouses but does not own routes, control local tolls or become a Veiled Court agent.
- **Mara Venn** remains a market weights clerk; her measured records do not automatically establish the cause of a discrepancy.

Trade is constrained by lawful route access, cargo declarations, road and river conditions, weather, convoy security and payment. Merchants do not gain automatic control of a port, road, toll or settlement by appearing in this register.

## Existing named characters preserved

| Character | Preserved office or identity |
|---|---|
| Mara Venn | Redmill Market weights clerk and grain-measure authority |
| Aldric Bell | Charter-Bailiff of Redmill Market |
| Maren Coldwell | Frostgate Outer-Hall Clerk |
| Mira Solen | Avarran Pass Chancellor |
| Varek Ironlung | Cinderforge Foundry Master |
| Boren Kael | Castellan and Wolfhaven logistics officer |
| Berric Kest | Grey Pennon Company commander with final contract authority |
| Deren Kaust | Grey Pennon Muster Steward; verifies and recommends |
| Corvin Hale | King Aldric III’s Last Physician |
| Mina Pell | Merchant Guildhall and River Exchange figure |
| Verena Bargewell | Five-Mouths Delta Guildmistress |
| Rellan Quist | Independent freight broker, not a tollmaster |

## Runtime integration

The occupational catalogue is stored under `economy.civicOccupations`, so it travels with the existing economy state and save/load path. Legacy saves receive the directory when the economy is initialized or advanced. The validation function enforces that it cannot add residents, workers or invented occupational headcounts.

Source module: `game/civic-occupations.js`.


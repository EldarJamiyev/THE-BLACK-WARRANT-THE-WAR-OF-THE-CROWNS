# House Garamov Household, Court and Citadel Administration

**Status:** Canon-preserving institutional integration  
**Authority:** `game/household-office-registry.js`, existing Story Cards, `game/dynasty-romance.js`, and the binding Garamov canon

## Governing rule

House Garamov is a sovereign household and governing institution, not a collection of one-character-per-occupation slots. Ordinary service work is assigned to established officers and unnamed staff groups. Do not create a new named character merely to fill a cellar, pantry, stable, workshop, chamber or hunting position.

The office registry is an assignment and jurisdiction map over existing canon. It creates no characters, soldiers, buildings, resources or independent command structures.

## Existing office holders

| Existing character | Principal office | Integrated related responsibilities |
|---|---|---|
| Eldar Garamov | Sovereign Grand Duke | Final sovereign authorization and direct Black Banner command |
| Aliya Jamiyeva | Grand Duchess and Standing Civil Regent | Civil continuity, winter-granary stewardship, household petitions, her own attendants and court hospitality |
| Serella Garamov | Established House heir and Keeper of the Dynastic Register | Succession records, authenticated lineage documents and dynastic counsel |
| Lord Mathias Wrenford | Seneschal and Master of the Household | Domestic staff, kitchens, cellars, pantry, household provisions, service schedules, audience arrangements and chamberlain functions |
| Master Garran Holt | Castellan and Chief Steward of the Keep | Gates, keys, garrison routines, visitor security, siege readiness and coordination of unnamed masons, carpenters, roofers and repair crews |
| Ser Malcolm Greymark | House Marshal | House retainers, separately mustered household soldiers and estate garrisons |
| Lord Alistair Penrose | Chancellor and Keeper of the Seal | Charters, correspondence, legal instruments, treaties, seals and recorded delegations |
| Mistress Ysabet Marlowe | Lord Treasurer | Receipts, payroll, minting, debts, supplier contracts and audit of household provisioning costs |
| Harlan Wycliffe | Lord Quartermaster | Black Banner campaign supply, field rations, wagons, pack animals and military transport |
| Lord Hugh Fenmere | Warden of the Lands | Rural estates, harvests, tenant farms, rents, village granaries and land disputes |
| Ser Tristan Valehart | Keeper of the Stables | Private household horses, breeding stock, grooms, saddlery and existing farriers |
| Master Hadrik Stonehand | Master Smith and Armorer | House forge, weapons, armour, Nightfall, the Black Warrant armour and existing repair hands |
| Mistress Elowen | Chief Physician and Keeper of Life | Blackthorn Infirmary, clinical standards, triage and Domain medical coordination |
| Mistress Isolde Fenwick | Resident Household Physician | Private family, household and castle-servant health; consults Elowen when infirmary capacity is needed |
| Ser Roland Ashcombe | Commander of the Personal Guard | Personal protection for Eldar, Serella and the immediate household |

These characters retain their established biographies, identities, relationships and Story Card records. Being listed here does not silently invent a runtime dossier or alter the character registry.

## Consolidated service groups

The following occupations are staffed by unnamed servants, artisans or existing guild/estate workers. They are not separate named character requirements:

- Cellarers, pantry workers and kitchen staff report through Mathias Wrenford's household administration; physical access and security coordinate with Garran Holt; rural supply comes from Hugh Fenmere; Ysabet Marlowe audits cost and loss.
- Chamber attendants and ladies-in-waiting remain part of the existing household retinue. Aliya and Serella retain personal judgement over their own attendants. Mathias coordinates schedules, pay and supplies; Roland and Garran control security.
- Masons, carpenters, roofers and repair crews remain existing craft labour. Garran coordinates work on the fortress; the Seneschal coordinates household scheduling and funding; local workshops provide skilled labour.
- Farriers, grooms and tack repairers are existing stable staff under Tristan Valehart. Harlan Wycliffe coordinates only when household animals are required for a campaign transport plan.
- Forge assistants and repair hands remain part of Hadrik Stonehand's existing craft operation.
- Licensed foresters and huntsmen operate through the existing Houndsgate Lodge estate charter. Falconry is optional and does not justify a permanent named office.
- No permanent court chaplain is added under the Domain's current Compact and conscience-toleration arrangements.

## Jurisdiction boundaries

1. **Aliya's authority is civil.** The Standing Regency Writ retains its existing trigger and limits. It does not transfer command of the Black Banner, Domain garrisons or field forces.
2. **Serella remains the established heir.** Do not invent an eldest son, reorder House succession or turn Serella into a marriage asset.
3. **Garran's “Chief Steward” title concerns the Keep.** Mathias remains the Seneschal for the wider household and domestic administration. Ysabet remains the financial authority.
4. **Ser Malcolm commands House forces only within his established remit.** He does not command the Black Banner, the Garam Imperial Army or all Domain permanent security personnel.
5. **Harlan's quartermaster service is military logistics.** It is separate from the household pantry, cellar and domestic service accounts.
6. **Tristan's stable is the private household stable.** The Black Banner campaign horse pool remains separate.
7. **Elowen and Isolde have distinct medical scopes.** Elowen leads the infirmary and Domain clinical service; Isolde handles private household care.
8. **Mara Venn, Aldric Bell, Maren Coldwell, Mira Solen and Deren Kaust are not House Garamov household officers.** Their established Redmill, Frostgate Outer Hall, Avarran and Grey Pennon jurisdictions remain untouched.
9. **Wardship is not hostage custody by default.** Evelia Rosethorne remains an existing non-romantic young noble ward. Do not silently recast her as a political hostage or romantic candidate.

## Runtime and save integration

- `game/household-office-registry.js` is the canonical office and service-group map.
- `game/dynasty-romance.js` attaches appointments to dynasty state and safely supplies the map to older saves.
- `game/ui/household-administration-panel.js` and the Royal Court Council view expose the assignments and their boundaries.
- `tests/garamov-household-integration.test.mjs` protects the no-duplicate-character rule, office jurisdictions, save persistence and UI rendering.

Any future change must extend the existing holder's responsibilities or use an unnamed service group before considering a new named character. A new named character requires an independent narrative need, canon approval, and integration into the established Story Card, archive, relationship and runtime systems.

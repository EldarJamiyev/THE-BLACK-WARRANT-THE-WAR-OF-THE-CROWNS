# The Blackfrost Defence and Environmental System

**Status:** Implemented gameplay and narrative system; canonical geography preserved.  
**Scope:** Regional climate, road conditions, crossings, watch readiness, fortification support, campaign incidents and player orders for the Garamov Domain.

## Design principle

The Garamov Domain is made difficult to invade by the combined cost of elevation, terrain, severe weather, restricted routes, communications delay, maintenance and finite supply. It is not a magical barrier and cannot be made physically unconquerable. The First Garamov Compact remains a constitutional settlement, not an environmental weapon or a licence for arbitrary closure.

## Canonical geography — unchanged

The implementation retains the 18,240 km² territory, 565.0 km frontier, 31,600 residents, Night's Crown at 5,460 m, seven sectors, eight active roads totalling 488 km, Widow's Notch Track at 19 km (condemned and sealed), five named crossings, seven major fortified complexes, 11 permanent signal towers, 20 seasonal posts, 121 principal survey pillars and 387 subsidiary cairns.

The seven sectors remain Crown of Night (126.4 km), Graveglass Wall (81.6 km), Frostwall (105.2 km), Frostgate Watershed (62.8 km), Blackfang Ridge (74.3 km), Wolf's Teeth (53.6 km) and Widow's Wall (61.1 km). No new settlement, fort, road, crossing or coordinate is introduced.

The active road register remains Rimegate Road (112 km), Iron Road (74 km), Grimwater Causeway (49 km), Greybridge Road (61 km), Crowglass Track (83 km), High Shepherd's Way (37 km), Black Stair Military Road (28 km) and Chain of Lanterns Road (44 km). The separately recorded Widow's Notch Track is never included in the 488 km active-road total.

## Weather simulation

The daily Blackfrost pulse runs through the authoritative campaign clock and uses the campaign's seeded random generator. It maintains a regional pressure value and derives sector-specific severity, temperature, wind, visibility, precipitation, snow depth and communications quality. Each sector has different exposure and elevation characteristics. The old macro weather fields remain populated for compatibility with existing winter logistics, battle atmosphere and interface systems.

Weather severity is regional rather than uniform. Compound Blackfrost is raised only when the domain-wide severity and multiple sector thresholds are simultaneously high. A storm easing below its activation threshold does not restore damaged roads or erase delayed reports. The event is an extreme, natural compound weather emergency.

## Roads and crossings

The nine-line condition register tracks serviceability, snow, ice risk, hazard, inspection day, closure reason and repair work. Its eight active roads can become seasonal, convoy-only, ice-restricted, closed or passable according to conditions. The condemned Widow's Notch Track remains sealed in every state. The five crossings preserve their existing legal categories: Frostgate Pass, Greybridge Crossing, Ashen Stair, Wolf's Saddle and Widow's Notch.

Severe regional weather reduces movement speed on Domain mountain routes. Existing seasonal logistics multipliers receive a bounded additional road-attrition and campaign-supply burden. The system does not claim that every named road is physically adjacent to a particular frontier sector; road exposure is modelled from the established route character and terrain description rather than invented map coordinates.

## Watch, forts and player orders

The watch network always remains 11 permanent towers and 20 seasonal posts or shelters. Weather can reduce the number of reports received and lower readiness; relief restores reporting capacity and supply days but does not create stations or personnel.

Player orders are recorded against the campaign treasury and state:
- Dispatch roadwrights to one existing active road: 180 SM, with serviceability improvements; a storm can still keep the route closed.
- Send measured watch-network relief: 220 SM, improving readiness, reporting and funded relief-supply days.
- Order a seven-fort readiness review: 260 SM, improving existing garrison-readiness records only where present; no troops or billets are created.
- Inspect and publish the road register: no cost; a review is not a guarantee of reopening.

## Story and campaign integration

Weather thresholds produce Chronicle entries, world-event reports and alerts when road status changes, a compound emergency begins or it eases. The campaign dilemma engine can present a Blackfrost Assessment when the live state is severe. Its choices have treasury, roadwork and watch-relief consequences. Harlan Wycliffe's supply and road records are treated as an institutional report, not omniscient knowledge; messages from isolated sectors can be delayed or unconfirmed. The player must distinguish observed conditions from missing information.

This supports stories about civil continuity, public works, relief, local hardship and accountable sovereign decisions. It does not invent new casualties, family deaths, military units, a supernatural explanation or a predetermined campaign outcome.

## Persistence and validation

Blackfrost state is plain serializable campaign data. Older saves hydrate a default state when the new field is absent; no schema-version bump is needed. State validation checks all seven sectors, all nine road records, immutable road lengths, the two Widow's Notch seals and the 11/20/31 watch counts. Campaign history is bounded. The subsystem runs in the daily simulation pulse, not as a detached visual timer.

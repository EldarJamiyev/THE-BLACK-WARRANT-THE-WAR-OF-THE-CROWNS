/**
 * Track D: Illustrated CK3-Style Royal Court & Frontier Dilemma Engine (game/events-deck.js)
 *
 * Provides 16 canon-grounded campaign dilemmas triggered by days elapsed, winter/autumn shifts,
 * frontier security, elector diplomacy, and espionage hooks. Every choice's `effects` object
 * is the single source of truth that deterministically generates its UI `preview` string.
 */
import { ART_ASSETS, EXTENDED_ART_ASSETS } from './canon-data.js';

const SPY_TARGET_LABELS = {
  valedorn_city: 'Valedorn',
  blackfen: 'Blackfen',
  hollow_crown_citadel: 'Hollow Crown',
  rimegard: 'Rimegard'
};

const ELECTOR_SHORT_LABELS = {
  church_first_light: 'Church of First Light',
  western_houses: 'Western Houses',
  northern_marches: 'Northern Marches',
  goldmere_elector: 'Goldmere',
  veyrmark_elector: 'Veyrmark',
  ironvale_elector: 'Ironvale',
  chartered_cities: 'Chartered Cities',
  aurelian_ix: 'Church of First Light'
};

const NPC_SHORT_LABELS = {
  rovan_iii: 'Rovan III',
  cassian_garamov: 'Cassian',
  elsbeth_goldmere: 'Elsbeth',
  harlan_wycliffe: 'Harlan',
  isolde_valemont: 'Isolde',
  darius_varkhan: 'Darius',
  aurelian_ix: 'Aurelian IX',
  ysra_hald: 'Ysra Hald',
  edric_aldricson: 'Edric',
  arslan_temur: 'Arslan',
  talia_ordel: 'Talia',
  mahir_qadren: 'Mahir'
};

function fmtSigned(n, unit = '') {
  const sign = n > 0 ? '+' : '';
  return `${sign}${n}${unit}`;
}

/**
 * Single source of truth: deterministically derives choice preview copy directly from `effects`.
 */
export function formatChoiceEffectsPreview(effects = {}) {
  const parts = [];
  if (effects.treasurySM) {
    const sign = effects.treasurySM > 0 ? '+' : '';
    parts.push(`${sign}${effects.treasurySM.toLocaleString()} SM`);
  }
  if (effects.grainStoresT) parts.push(`${fmtSigned(effects.grainStoresT, ' t')} Grain`);
  if (effects.pendingGrainImportsT) parts.push(`${fmtSigned(effects.pendingGrainImportsT, ' t')} Grain Delivery`);
  if (effects.honour) parts.push(`${fmtSigned(effects.honour)} Honour`);
  if (effects.legality) parts.push(`${fmtSigned(effects.legality)} Legality`);
  if (effects.dread) parts.push(`${fmtSigned(effects.dread)} Dread`);
  if (effects.mercy) parts.push(`${fmtSigned(effects.mercy)} Mercy`);
  if (effects.bannerMorale) parts.push(`${fmtSigned(effects.bannerMorale)} Banner Morale`);
  if (effects.skillPoints) parts.push(`${fmtSigned(effects.skillPoints)} Skill ${Math.abs(effects.skillPoints) === 1 ? 'Pt' : 'Pts'}`);
  if (effects.aliyaBond) parts.push(`${fmtSigned(effects.aliyaBond)} Aliya Bond`);
  if (effects.exposeVeiledLead) parts.push('Expose Veiled Lead');
  if (effects.spyBoost && effects.spyBoost.amount) {
    const label = SPY_TARGET_LABELS[effects.spyBoost.targetId] || effects.spyBoost.targetId;
    parts.push(`+${effects.spyBoost.amount}% ${label} Spy`);
  }
  if (effects.delayParty && effects.delayParty.hours) {
    parts.push(`Delay Envoy ${effects.delayParty.hours}h`);
  }
  if (effects.boostElectorId) {
    const elName = ELECTOR_SHORT_LABELS[effects.boostElectorId] || effects.boostElectorId;
    parts.push(`+1 Elector (${elName})`);
  }
  if (effects.npcDelta) {
    const nd = effects.npcDelta;
    const sub = [];
    if (nd.trust) sub.push(`${fmtSigned(nd.trust)} Trust`);
    if (nd.standing) sub.push(`${fmtSigned(nd.standing)} Standing`);
    if (nd.deterrence) sub.push(`${fmtSigned(nd.deterrence)} Deterrence`);
    if (sub.length) {
      const who = NPC_SHORT_LABELS[nd.id] || nd.id;
      parts.push(`${who}: ${sub.join(', ')}`);
    }
  }
  return parts.length ? parts.join(' · ') : 'Hold Current Position';
}

const RAW_DILEMMA_EVENTS = [
  {
    id: 'evt_rovan_winter_ultimatum',
    title: 'King Rovan III’s Sealed Winter Dispatch',
    category: 'Northern Compact & Sovereignty',
    art: ART_ASSETS.locations.rimegard,
    minDay: 2,
    summary: 'Two Direwolf outriders wait beyond Frostgate Outer Hall bearing Rovan III’s crimson scroll: Garam offers 160 tonnes of winter salt-provisions & grain at the Goldmere 18 SM/t benchmark via Frostgate Exchange Yard, or asks Eldar to open the 565 km perimeter to two northern royal legions "for winter exercise."',
    choices: [
      {
        id: 'cite_compact',
        label: 'Cite the Ancient Garamov Compact (Refuse Passage)',
        effects: {
          legality: 8,
          honour: 4,
          npcDelta: { id: 'rovan_iii', trust: -6, standing: 6, deterrence: 8 },
          chronicle: 'Eldar refused Rovan III’s passage request under the closed-frontier articles of the ancient Garamov Compact.'
        }
      },
      {
        id: 'exchange_levy',
        label: 'Buy 160 t Provisions at Goldmere Market Rate (18 SM/t, Sealed Yard Relay)',
        effects: {
          treasurySM: -2880,
          pendingGrainImportsT: 160,
          honour: 4,
          legality: 3,
          chronicle: 'Contracted 160 tonnes of winter provisions strictly at Frostgate Exchange Yard without foreign entry (2,880 SM at 18 SM/t benchmark).'
        }
      },
      {
        id: 'secret_counter',
        label: 'Delay Envoys & Disperse Counter-Ciphers in Rimegard',
        effects: {
          dread: 6,
          legality: -2,
          spyBoost: { targetId: 'rimegard', amount: 12 },
          delayParty: { partyId: 'courier_rovan_envoy', hours: 48 },
          skillPoints: 2,
          chronicle: 'Detained Rovan III’s envoy at Frostgate Outer Hall for 48 hours while seeding Blackthorne counter-ciphers into Rimegard.'
        }
      }
    ]
  },
  {
    id: 'evt_veiled_court_cipher',
    title: 'Intercepted Seal in the Blackthorne Archives',
    category: 'Household Intrigue',
    art: ART_ASSETS.factions.householdKeep,
    minDay: 3,
    summary: 'Lady Ysabet Marlowe and Lucien Veyne bring a scorched ledger leaf pulled from the hearth flue: unsigned ciphers routing southern silver through Ironvale toward the Veiled Court.',
    choices: [
      {
        id: 'quiet_audit',
        label: 'Audit the Smelters Quietly & Question Cassian Alone',
        effects: {
          legality: 6,
          treasurySM: 500,
          exposeVeiledLead: true,
          npcDelta: { id: 'cassian_garamov', trust: -10, standing: 4, deterrence: 6 },
          chronicle: 'Audited Ironvale ciphers privately, cornering the Veiled Court ring.'
        }
      },
      {
        id: 'public_purge',
        label: 'Seize Suspects Before the Morning Assembly',
        effects: {
          dread: 10,
          mercy: -4,
          treasurySM: 1100,
          bannerMorale: 3,
          chronicle: 'Publicly purged suspect factors before Blackthorne’s assembled banner.'
        }
      },
      {
        id: 'feed_disinfo',
        label: 'Let Master Lucien Feed False Routes Southward',
        effects: {
          treasurySM: -300,
          spyBoost: { targetId: 'valedorn_city', amount: 18 },
          skillPoints: 1,
          chronicle: 'Seeded fabricated muster numbers into southern cipher channels.'
        }
      }
    ]
  },
  {
    id: 'evt_goldmere_grain_convoy',
    title: 'Blocked Grain Barges Below Blackfen Bridge',
    category: 'Logistics & Winter Stores',
    art: ART_ASSETS.locations.goldmere,
    minDay: 4,
    summary: 'Countess Elsbeth’s grain barges from Goldmere stalled outside the Twin Basalt Watchtowers under rising Ordel marsh mist while mercenary toll-collectors demand Crown tribute.',
    choices: [
      {
        id: 'escort_vanguard',
        label: 'Send Black Banner Riders to Clear the Flagstone Span',
        effects: {
          grainStoresT: 220,
          treasurySM: -400,
          honour: 6,
          npcDelta: { id: 'elsbeth_goldmere', trust: 10, standing: 8, deterrence: 4 },
          chronicle: 'Escorted Goldmere’s grain barges safely over Blackfen Bridge.'
        }
      },
      {
        id: 'buy_charter',
        label: 'Pay Out the River Toll & Secure Priority Barge Writs',
        effects: {
          treasurySM: -1800,
          grainStoresT: 280,
          legality: 5,
          chronicle: 'Secured uninterrupted winter grain charters at Goldmere.'
        }
      },
      {
        id: 'confiscate_toll',
        label: 'Arrest Toll Collectors & Levy Wagons for Blackthorne',
        effects: {
          grainStoresT: 180,
          treasurySM: 650,
          dread: 8,
          mercy: -5,
          chronicle: 'Cleared Blackfen toll gangs with iron confiscation.'
        }
      }
    ]
  },
  {
    id: 'evt_elector_harlan_missive',
    title: 'Great Survey Keeper Harlan Wycliffe’s Constitutional Query',
    category: 'High Throne & Electors',
    art: ART_ASSETS.factions.sevenElectors,
    minDay: 5,
    summary: 'Lord Quartermaster Harlan Wycliffe delivers sealed briefs from Valedorn’s Western Houses: will House Garamov recognize Queen Isolde’s temporary regency lock on the Lion Gates, or demand a lawful Four-of-Seven Elector Conclave?',
    choices: [
      {
        id: 'demand_conclave',
        label: 'Demand Full Seven-Elector Verification Under Law',
        effects: {
          legality: 10,
          honour: 4,
          npcDelta: { id: 'harlan_wycliffe', trust: 8, standing: 10, deterrence: 4 },
          boostElectorId: 'western_houses',
          chronicle: 'Demanded strict Seven-Elector quorum at Valedorn under Compact Law, winning Western Houses support.'
        }
      },
      {
        id: 'caution_isolde',
        label: 'Issue Neutrality Until Four Claims Are Examined',
        effects: {
          honour: 6,
          mercy: 4,
          npcDelta: { id: 'isolde_valemont', trust: 6, standing: 4 },
          chronicle: 'Held neutral sovereign arbitration while Valedorn’s succession stalled.'
        }
      },
      {
        id: 'intimidate_valedorn',
        label: 'Publish the 1,000-Man Black Banner Muster Ledger',
        effects: {
          dread: 8,
          npcDelta: { id: 'isolde_valemont', trust: -6, standing: 2, deterrence: 10 },
          bannerMorale: 5,
          chronicle: 'Reminded Valedorn’s Regency Council that 1,000 veterans guard Night’s Crown.'
        }
      }
    ]
  },
  {
    id: 'evt_nights_crown_avalanche',
    title: 'Rockslide Above Pillar P-048 on Night’s Crown',
    category: 'Domain Frontier',
    art: ART_ASSETS.locations.garamovDomain,
    minDay: 6,
    summary: 'Master Hadrik Stonehand reports frost-heave cracked the upper retaining buttresses near Pillar P-048 above the Western Timber Sledge-Ramp.',
    choices: [
      {
        id: 'full_corvee',
        label: 'Dispatch Mason Crews & Reserve Silver Immediately',
        effects: {
          treasurySM: -950,
          mercy: 6,
          honour: 4,
          skillPoints: 1,
          chronicle: 'Repaired Pillar P-048 alpine retaining wall before blizzard lock.'
        }
      },
      {
        id: 'cadre_labor',
        label: 'Order Black Banner Cadre & Garrison Pioneers Up Slope',
        effects: {
          treasurySM: -200,
          bannerMorale: 5,
          honour: 5,
          chronicle: 'Eldar’s central cadre cleared Pillar P-048 beside Domain engineers.'
        }
      },
      {
        id: 'seal_sledge',
        label: 'Divert Timber Train & Harden Seasonal Watch Post',
        effects: {
          treasurySM: 400,
          legality: 4,
          mercy: -2,
          chronicle: 'Rerouted high-pass traffic and saved winter repair silver.'
        }
      }
    ]
  },
  {
    id: 'evt_black_banner_vet_dispute',
    title: 'Oath Challenge at the Black Banner Muster Grounds',
    category: 'Black Banner Discipline',
    art: ART_ASSETS.factions.blackBanner,
    minDay: 7,
    summary: 'Two squad leaders from Ser Kael Draven’s Vanguard nearly drew steel over double-ration billets during freezing dawn drill in Blackthorne Ward.',
    choices: [
      {
        id: 'eldar_spar',
        label: 'Step Into the Ring Yourself With Wooden Practice Blades',
        effects: {
          bannerMorale: 10,
          honour: 8,
          skillPoints: 1,
          chronicle: 'Settled the Vanguard billet dispute personally on Blackthorne’s frost yard.'
        }
      },
      {
        id: 'quartermaster_audit',
        label: 'Order Quartermaster Harlan’s Scale Check on Every Ration',
        effects: {
          legality: 8,
          grainStoresT: 120,
          bannerMorale: 4,
          chronicle: 'Audited Blackthorne winter granary scales, recovering 120 tonnes of misweighed oats and ending billet grievances.'
        }
      },
      {
        id: 'double_watch',
        label: 'Assign Both Companies Extra Signal-Tower Watches',
        effects: {
          dread: 6,
          legality: 6,
          chronicle: 'Turned barracks rivalry into doubled alpine frontier patrols.'
        }
      }
    ]
  },
  {
    id: 'evt_aliya_seal_council',
    title: 'Aliya’s Winter Mint & Tax Assize Proposal',
    category: 'Domain Governance',
    art: ART_ASSETS.characters.eldarAliya,
    minDay: 8,
    summary: 'Grand Duchess Aliya lays three inked parchment schedules across the oak table: mountain mining levies at Ironvale vs Frostgate merchant tariffs.',
    choices: [
      {
        id: 'tax_merchants',
        label: 'Raise Foreign Merchant Tariffs at Frostgate Yard (8%)',
        effects: {
          treasurySM: 2400,
          legality: 6,
          chronicle: 'Enacted an 8% winter customs tariff on external caravans at Frostgate.'
        }
      },
      {
        id: 'tax_relief',
        label: 'Cut Peasant Hearth-Tax Across Mountain Hamlets',
        effects: {
          treasurySM: -900,
          mercy: 12,
          honour: 6,
          aliyaBond: 5,
          chronicle: 'Granted winter hearth-tax relief across the 18 chartered villages.'
        }
      },
      {
        id: 'smelter_share',
        label: 'Jointly Charter Ironvein Steel & Armour Billets',
        effects: {
          treasurySM: -600,
          bannerMorale: 8,
          skillPoints: 1,
          aliyaBond: 4,
          chronicle: 'Co-signed Aliya’s Ironvein Steel Charter for the Black Banner.'
        }
      }
    ]
  },
  {
    id: 'evt_hollow_crown_omen',
    title: 'Ashen-Skinned Scouts Past the Monolith',
    category: 'Ancient Threat (Card #9)',
    art: ART_ASSETS.locations.hollowCrown,
    minDay: 10,
    summary: 'Riders returning from the eastern marches report blackened obsidian cairns rebuilt overnight—silent patrols loyal neither to Aurevannis nor Valedorn, bearing Vhalzareth’s broken-crown sigil.',
    choices: [
      {
        id: 'dispatch_outriders',
        label: 'Dispatch Fast Outriders to Map Every Ruined Spur',
        effects: {
          treasurySM: -500,
          spyBoost: { targetId: 'hollow_crown_citadel', amount: 15 },
          honour: 5,
          chronicle: 'Mapped Hollow Crown Citadel approaches without committing main banners.'
        }
      },
      {
        id: 'warn_darius',
        label: 'Transmit Sealed Survey Warning to Aurevannis',
        effects: {
          honour: 8,
          legality: 4,
          npcDelta: { id: 'darius_varkhan', trust: 8, standing: 8, deterrence: 4 },
          chronicle: 'Warned Emperor Darius Varkhan of Vhalzareth’s distinct movements east.'
        }
      },
      {
        id: 'harden_eastern_gate',
        label: 'Reinforce Ashen Stair Fort With Iron Caldera Beacons',
        effects: {
          treasurySM: -1100,
          bannerMorale: 4,
          dread: 6,
          chronicle: 'Double-garrisoned Ashen Stair Fort against eastern encroachments.'
        }
      }
    ]
  },
  {
    id: 'evt_lumenhold_relic_loan',
    title: 'Lumenhold Pontiff-King’s Coronation Loan Request',
    category: 'Ecclesiastical Politics',
    art: EXTENDED_ART_ASSETS.aurelianIX,
    minDay: 11,
    summary: 'Emissaries of Pontiff-King Aurelian IX quietly ask whether House Garamov would underwrite sacred cathedral lamp-oil & silver vestments prior to the Valedorn Conclave.',
    choices: [
      {
        id: 'fund_lantern',
        label: 'Commit 2,200 SM With Signed Recognition Pledge',
        effects: {
          treasurySM: -2200,
          npcDelta: { id: 'aurelian_ix', trust: 10, standing: 12 },
          boostElectorId: 'church_first_light',
          chronicle: 'Underwrote Lumenhold cathedral stores in exchange for Church of First Light Elector goodwill.'
        }
      },
      {
        id: 'polite_refusal',
        label: 'Respond That Alpine Granaries Claim Every Crown Piece',
        effects: {
          legality: 5,
          honour: 4,
          chronicle: 'Declined Lumenhold’s loan cleanly citing winter grain obligations.'
        }
      },
      {
        id: 'request_scriptorium',
        label: 'Trade Archive Authentication Instead of Gold',
        effects: {
          skillPoints: 1,
          npcDelta: { id: 'aurelian_ix', trust: 5, standing: 6, deterrence: 2 },
          chronicle: 'Exchanged Three-Survey legal seals with Lumenhold’s scriptorium.'
        }
      }
    ]
  },
  {
    id: 'evt_ironvale_forge_breakthrough',
    title: 'Crossbow Torsion-Lathe Discovery at Ironvale',
    category: 'Military Foundry',
    art: ART_ASSETS.factions.warCouncil,
    minDay: 12,
    summary: 'Master Hadrik presents an improved winter-greased steel stirrup prod that resists cold snap fracture even below -20°C at Night’s Crown.',
    choices: [
      {
        id: 'rearm_rangers',
        label: 'Refit 4th Frostbow Archers & Frontier Stations',
        effects: {
          treasurySM: -1200,
          bannerMorale: 10,
          skillPoints: 1,
          chronicle: 'Issued cold-forged torsion crossbows across Blackthorne’s 4th Company.'
        }
      },
      {
        id: 'sell_surplus',
        label: 'Auction Non-Military Smelting Ingots at Frostgate',
        effects: {
          treasurySM: 1900,
          legality: 4,
          chronicle: 'Sold surplus Ironvale steel billets to chartered guildsmiths.'
        }
      },
      {
        id: 'hold_monopoly',
        label: 'Seal Foundry Specifications Inside the Keep Vault',
        effects: {
          legality: 6,
          dread: 4,
          chronicle: 'Restricted cold-tempered prod tooling strictly under Black Banner lock.'
        }
      }
    ]
  },
  {
    id: 'evt_skeld_sea_contraband',
    title: 'Skeld Longship Anchored Below Greybridge Fjord',
    category: 'Western Frontier',
    art: ART_ASSETS.locations.seaWallKrakensReach,
    minDay: 14,
    summary: 'Captain Greywake’s ice-prowed galley dropped anchor in western coastal waters carrying salted herring, ambergris, and a veiled demand for safe fjord timber.',
    choices: [
      {
        id: 'barter_salt_fish',
        label: 'Barter Timber Offcuts for Salted Herring Stocks',
        effects: {
          treasurySM: -300,
          grainStoresT: 240,
          npcDelta: { id: 'ysra_hald', trust: 8, standing: 6, deterrence: 2 },
          chronicle: 'Bartered deadfall timber for 240 tonnes of Skeld salted fish.'
        }
      },
      {
        id: 'fire_warning_ballista',
        label: 'Signal Warning Shots Under Coastal Perimeter Clause',
        effects: {
          dread: 8,
          legality: 5,
          npcDelta: { id: 'ysra_hald', trust: -5, standing: 2, deterrence: 10 },
          chronicle: 'Held western coastal cliffs shut against unchartered Skeld landings.'
        }
      },
      {
        id: 'parley_captain',
        label: 'Invite Skeld Helmsman to Frostgate Neutral Hall',
        effects: {
          honour: 4,
          grainStoresT: 140,
          spyBoost: { targetId: 'valedorn_city', amount: 8 },
          chronicle: 'Learned southern fleet movements from Skeld winter sailors.'
        }
      }
    ]
  },
  {
    id: 'evt_edric_forged_seal_rumor',
    title: 'Pamphlets Alleging a Forged Royal Testament',
    category: 'Succession Crisis',
    art: ART_ASSETS.factions.otherClaimants,
    minDay: 16,
    summary: 'Broadsheets circulating at Lion Square accuse Prince Edric’s retinue of fabricating King Aldric III’s codicil—while Duke Roderic Vael’s pikemen march closer to the gates.',
    choices: [
      {
        id: 'publish_seal_check',
        label: 'Dispatch Blackthorne Archivist Roll to Authenticate Ink',
        effects: {
          legality: 8,
          honour: 6,
          treasurySM: -400,
          chronicle: 'Sent Blackthorne wax-impression benchmarks to Valedorn’s Conclave.'
        }
      },
      {
        id: 'back_edric_quietly',
        label: 'Send Secret Assurance to Prince Edric’s Camp',
        effects: {
          npcDelta: { id: 'edric_aldricson', trust: 12, standing: 6, deterrence: 2 },
          chronicle: 'Signaled conditional House Garamov legal backing to Prince Edric.'
        }
      },
      {
        id: 'watch_vael',
        label: 'Keep Valedorn Claims Divided & Muster Gold Reserves',
        effects: {
          treasurySM: 1500,
          dread: 6,
          chronicle: 'Profited from southern trade instability while holding northern neutrality.'
        }
      }
    ]
  },
  {
    id: 'evt_steppe_pony_remounts',
    title: 'Khazarian Remount Train at Ordu-Tengir Pass',
    category: 'Cavalry Remounts',
    art: ART_ASSETS.locations.sunDialCitadel,
    minDay: 18,
    summary: 'Steppe horse-breeders drive 180 hardy steppe ponies near the eastern exchange valley—unmatched for carrying lancers through freezing alpine slush.',
    choices: [
      {
        id: 'buy_chargers',
        label: 'Purchase Full Remount Herd for 3rd Lancers',
        effects: {
          treasurySM: -1600,
          bannerMorale: 12,
          skillPoints: 1,
          chronicle: 'Mounted Ravenshield Lancers on winter-hardy steppe remounts.'
        }
      },
      {
        id: 'trade_iron_ingots',
        label: 'Barter Ironvale Ingots for Saddle-Stock & Wool',
        effects: {
          treasurySM: -400,
          bannerMorale: 6,
          npcDelta: { id: 'arslan_temur', trust: 6, standing: 8, deterrence: 2 },
          chronicle: 'Completed silver-free iron barter with Khazarian drovers.'
        }
      },
      {
        id: 'inspect_and_tax',
        label: 'Levy Exchange Quarantine Fee Only',
        effects: {
          treasurySM: 900,
          legality: 4,
          chronicle: 'Collected customs levy on eastern horse-traders cleanly.'
        }
      }
    ]
  },
  {
    id: 'evt_elowen_herb_blight',
    title: 'Mistress Elowen’s Winter Fever Triage',
    category: 'Infirmary & Domain POPs',
    art: ART_ASSETS.characters.elowen,
    minDay: 20,
    summary: 'Frostbite and barracks lung-cough strike twelve timber-haulers in Thornwell Valley; Mistress Elowen needs boiled elderberry wine and wool blankets from keep stores.',
    choices: [
      {
        id: 'open_keep_cellars',
        label: 'Open Sovereign Cellars & Double Infirmary Ration',
        effects: {
          treasurySM: -600,
          grainStoresT: -80,
          mercy: 14,
          honour: 8,
          chronicle: 'Opened Blackthorne’s royal stores to cure winter cough across Thornwell.'
        }
      },
      {
        id: 'requisition_taverns',
        label: 'Requisition Merchant Brandy Casks at Cost',
        effects: {
          treasurySM: -200,
          mercy: 6,
          legality: 4,
          chronicle: 'Requisitioned medicinal spirits fairly for Elowen’s infirmary.'
        }
      },
      {
        id: 'strict_quarantine',
        label: 'Enforce Strict Snow-Line Quarantine Between Wards',
        effects: {
          legality: 6,
          dread: 4,
          mercy: -6,
          chronicle: 'Prevented ward contagion via iron cordon around Thornwell.'
        }
      }
    ]
  },
  {
    id: 'evt_broken_arch_ambassadors',
    title: 'Thalassocracy Toll Treaty at Tiravel',
    category: 'River Trade',
    art: ART_ASSETS.locations.brokenArchTiravel,
    minDay: 22,
    summary: 'Archon-Queen Talia Ordel’s guild clerks offer mutual duty immunity for Blackthorne furs and Ironvale iron down the Ordel Estuary.',
    choices: [
      {
        id: 'sign_river_accord',
        label: 'Ratify Balanced River-Mountain Tariff Accord',
        effects: {
          treasurySM: 1800,
          honour: 4,
          npcDelta: { id: 'talia_ordel', trust: 8, standing: 10 },
          chronicle: 'Ratified northern fur-and-iron trade schedules with Tiravel.'
        }
      },
      {
        id: 'demand_grain_quote',
        label: 'Insist Half Payment Arrive as Barged Wheat',
        effects: {
          grainStoresT: 260,
          treasurySM: 800,
          legality: 4,
          chronicle: 'Secured 260 tonnes of Ordel wheat via river tariff barter.'
        }
      },
      {
        id: 'retain_sovereign_duties',
        label: 'Keep Full Frostgate Tolls & Decline Reciprocity',
        effects: {
          legality: 8,
          treasurySM: 600,
          chronicle: 'Preserved unilateral Blackthorne customs supremacy at Frostgate.'
        }
      }
    ]
  },
  {
    id: 'evt_seven_challengers_echo',
    title: 'Echoes of the Seven Champions of the Empires',
    category: 'Martial Legend (Card #6)',
    art: ART_ASSETS.factions.sevenChallengers,
    minDay: 25,
    summary: 'Rumours arrive from Rimegard and Aurevannis: champions of all seven realms—Mahir Qadren, Khasar Tegin, Dame Caelia, Haakon Greywake—measure House Garamov’s northern drills.',
    choices: [
      {
        id: 'invite_tourney_drill',
        label: 'Hold Formal Martial Exhibition Before Foreign Observers',
        effects: {
          treasurySM: -700,
          bannerMorale: 10,
          honour: 6,
          npcDelta: { id: 'mahir_qadren', trust: 6, standing: 8, deterrence: 10 },
          chronicle: 'Displayed Black Banner pike-and-blade discipline before foreign observers.'
        }
      },
      {
        id: 'nightfall_meditation',
        label: 'Keep Nightfall Sheathed & Inspect Passes Quietly',
        effects: {
          legality: 8,
          skillPoints: 1,
          chronicle: 'Chose quiet readiness over pageantry beneath Night’s Crown.'
        }
      },
      {
        id: 'issue_challenge_writ',
        label: 'Send Sealed Duelling Gauntlet Pledge for High Compact',
        effects: {
          honour: 8,
          dread: 8,
          bannerMorale: 6,
          chronicle: 'Let every rival champion know House Garamov answers challenges in steel.'
        }
      }
    ]
  }
];

export const DILEMMA_EVENTS = Object.freeze(
  RAW_DILEMMA_EVENTS.map(ev => Object.freeze({
    ...ev,
    choices: Object.freeze(
      ev.choices.map(ch => Object.freeze({
        ...ch,
        preview: formatChoiceEffectsPreview(ch.effects)
      }))
    )
  }))
);

export function pickNextTriggeredDilemma(simState) {
  const days = (simState?.meta?.totalDaysElapsed || 0) + 1;
  const seen = new Set(simState?.politics?.resolvedEventIds || []);
  const lastDay = simState?.politics?.lastEventDay || 0;
  // Never spam player: space organic events by >= 2 days, unless triggered cleanly
  if (days - lastDay < 2 && lastDay > 0) return null;
  for (const ev of DILEMMA_EVENTS) {
    if (!seen.has(ev.id) && days >= ev.minDay) {
      return ev;
    }
  }
  return null;
}

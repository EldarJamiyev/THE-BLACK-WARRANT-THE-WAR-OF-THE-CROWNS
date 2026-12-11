/**
 * Module 4 & Stage 2: Autonomous World Parties, Utility AI, Physical Couriers & Closed-Frontier Enforcement
 * Implements 5 autonomous map party archetypes:
 *   1. Imperial Army Column (Garam, Ashen, Valedorn, Steppe, etc.)
 *   2. Trade Caravan (Goldmere grain & Ironvale steel to Frostgate Exchange Yard)
 *   3. Diplomatic Courier (55 km/day carrying news of Aldric III's death & Great Gathering writs)
 *   4. Domain Border Patrol (Cedric's Wardens patrolling the 565 km perimeter)
 *   5. Frontier Scout / Raider (probing passes or Hollow Crown whispers)
 */

import { CANON_SETTLEMENTS, POLITIES, resolveLocationId } from './canon-data.js';
import { MARCH_RATES_KM_DAY } from './logistics.js';
import { computeHostileBlockedNodesForPolity, resolvePartyLocation } from './living-realm.js';

export function createInitialAutonomousParties(graph) {
  const byId = id => graph.getNode(id);

  const mkParty = (cfg) => {
    const start = byId(cfg.startNodeId);
    const plan = graph.findPath(cfg.startNodeId, cfg.targetNodeId, {
      polityId: cfg.polityId,
      hasDomainPermit: !!cfg.hasDomainPermit,
      forceViolation: !!cfg.forceViolation
    });
    return {
      ...cfg,
      x: start.x,
      y: start.y,
      currentNodeId: cfg.startNodeId,
      locationId: cfg.startNodeId,
      route: plan ? plan.path : [cfg.startNodeId],
      routeIndex: 0,
      edgeProgressKm: 0,
      inSupply: true,
      alertRaised: false
    };
  };

  return [
    // Physical Courier #1: Valedorn Royal Herald carrying news of King Aldric III's death & Great Gathering invitation (travels at 55 km/day!)
    mkParty({
      id: 'courier_valedorn_gathering',
      name: 'Valedorn Royal Courier',
      archetype: 'courier',
      polityId: 'valedorn',
      color: '#df8c8f',
      strength: 12,
      speedKmDay: MARCH_RATES_KM_DAY.courier,
      startNodeId: 'valedorn_city',
      targetNodeId: 'frostgate',
      hasDomainPermit: true, // Authorized to reach Frostgate Outer Hall ONLY
      payload: {
        type: 'great_gathering_summons',
        title: 'Sealed Dispatch at Frostgate Outer Hall: Death of King Aldric III',
        summary: 'A weary courier bearing the Lion Seal reached Frostgate Outer Hall—waiting outside the frontier per Compact law—with news of King Aldric III\'s death and Queen Isolde\'s summons to the Great Gathering.'
      }
    }),
    // Physical Courier #2: King Rovan III's northern envoy from Rimegard
    mkParty({
      id: 'courier_rovan_envoy',
      name: 'Direwolf Royal Envoy',
      archetype: 'courier',
      polityId: 'garam',
      color: '#9cc0d6',
      strength: 24,
      speedKmDay: MARCH_RATES_KM_DAY.courier,
      startNodeId: 'rimegard',
      targetNodeId: 'greybridge',
      hasDomainPermit: true,
      payload: {
        type: 'rovan_envoy',
        title: 'Envoy from King Rovan III Requesting Parley',
        summary: 'King Rovan III\'s herald requests formal permission to speak with Grand Duke Eldar regarding winter granaries, the Monolith watch, and Valedorn\'s succession.'
      }
    }),
    // Trade Caravan: Goldmere Grain Convoy -> Blackfen -> Frostgate Exchange Yard
    mkParty({
      id: 'caravan_goldmere_grain',
      name: 'Goldmere Grain Convoy',
      archetype: 'caravan',
      polityId: 'valedorn',
      color: '#e5c683',
      strength: 45,
      cargo: '320 t Grain',
      speedKmDay: MARCH_RATES_KM_DAY.caravan,
      startNodeId: 'goldmere',
      targetNodeId: 'frostgate',
      hasDomainPermit: true,
      loopTargets: ['goldmere', 'blackfen', 'frostgate']
    }),
    // Trade Caravan: Ironvale Steel & Foundry Carts -> Blackfen -> Valedorn
    mkParty({
      id: 'caravan_ironvale_steel',
      name: 'Ironvale Foundry Train',
      archetype: 'caravan',
      polityId: 'ashen',
      color: '#d6977d',
      strength: 60,
      cargo: 'Smelted Iron & Plate',
      speedKmDay: MARCH_RATES_KM_DAY.caravan,
      startNodeId: 'ironvale',
      targetNodeId: 'valedorn_city',
      loopTargets: ['ironvale', 'blackfen', 'valedorn_city']
    }),
    // Autonomous Imperial Army: Garam Northern Host (separate from Black Banner!)
    mkParty({
      id: 'army_garam_constable',
      name: 'Garam Imperial Host (Hadran Keld)',
      archetype: 'army',
      polityId: 'garam',
      color: '#5c7c92',
      strength: 18500,
      speedKmDay: MARCH_RATES_KM_DAY.imperial_column,
      startNodeId: 'rimegard',
      targetNodeId: 'the_monolith',
      loopTargets: ['rimegard', 'the_monolith']
    }),
    // Autonomous Imperial Army: Ashen Legion on Southern Supply Road
    mkParty({
      id: 'army_ashen_vanguard',
      name: 'Ashen Third Legion (Darius Varkhan)',
      archetype: 'army',
      polityId: 'ashen',
      color: '#9b5c43',
      strength: 24000,
      speedKmDay: MARCH_RATES_KM_DAY.imperial_column,
      startNodeId: 'aurevannis',
      targetNodeId: 'ironvale',
      loopTargets: ['aurevannis', 'ironvale', 'blackfen']
    }),
    // Domain Border Patrol: Cedric's Wardens cycling Blackthorne -> Frostgate -> Grimwater -> Greybridge
    mkParty({
      id: 'patrol_domain_wardens',
      name: 'Domain Frontier Wardens',
      archetype: 'patrol',
      polityId: 'garamov_domain',
      color: '#ebd294',
      strength: 140,
      speedKmDay: 34,
      startNodeId: 'frostgate',
      targetNodeId: 'greybridge',
      loopTargets: ['frostgate', 'grimwater', 'blackthorne_keep', 'ironvein', 'greybridge']
    }),
    // Frontier Scout / Probe: Unidentified Blackfen/Eastern Watch Rider
    mkParty({
      id: 'scout_eastern_probe',
      name: 'Eastern Wastes Outriders',
      archetype: 'raider',
      polityId: 'hollow_crown',
      color: '#ad8496',
      strength: 180,
      speedKmDay: 38,
      startNodeId: 'elyrath_ruins',
      targetNodeId: 'tiravel',
      loopTargets: ['elyrath_ruins', 'tiravel', 'hollow_crown_citadel']
    })
  ];
}

/**
 * Advance all autonomous AI parties by 1 hour along their route graph edges.
 */
export function tickPartiesHourly(parties, graph, isWinter, state) {
  const notifications = [];

  for (const p of parties) {
    // Keep currentNodeId and locationId unified
    const resolvedNode = resolveLocationId(p.currentNodeId || p.locationId || p.startNodeId);
    if (resolvedNode) {
      p.currentNodeId = resolvedNode;
      p.locationId = resolvedNode;
    }

    if ((p.delayedHours || 0) > 0) {
      p.delayedHours--;
      continue;
    }
    if (!p.route || p.route.length < 2 || p.routeIndex >= p.route.length - 1) {
      // Handle arrival payload (couriers & player trade convoys!) or pick next loop waypoint
      if (p.isPlayerConvoy && !p.convoySettled) {
        p.convoySettled = true;
        notifications.push({
          kind: 'trade',
          id: 'convoy_arrived',
          title: `Trade Convoy Settled: ${p.name}`,
          summary: `Merchant train safely reached ${p.targetNodeId}, settling ${Math.round(p.rewardSM || 960).toLocaleString('en-US')} SM gross trade proceeds.`,
          senderPolity: 'garamov_domain',
          rewardSM: p.rewardSM || 960,
          electorId: p.electorId || null,
          targetNodeId: p.targetNodeId
        });
        continue;
      }
      if (p.payload && !p.payloadDelivered) {
        p.payloadDelivered = true;
        notifications.push({
          kind: 'courier',
          id: p.payload.type,
          title: p.payload.title,
          summary: p.payload.summary,
          senderPolity: p.polityId
        });
      }
      if (p.loopTargets && p.loopTargets.length > 1) {
        const currIdx = p.loopTargets.indexOf(p.currentNodeId);
        const nextTarget = p.loopTargets[(currIdx + 1) % p.loopTargets.length];
        const plan = graph.findPath(p.currentNodeId, nextTarget, {
          polityId: p.polityId,
          hasDomainPermit: !!p.hasDomainPermit || Boolean(state?.politics?.domainPermits?.includes(p.polityId)),
          isWinter
        });
        if (plan && plan.path.length > 1) {
          p.route = plan.path;
          p.routeIndex = 0;
          p.edgeProgressKm = 0;
          p.targetNodeId = nextTarget;
        }
      }
      continue;
    }

    const fromId = p.route[p.routeIndex];
    const toId = p.route[p.routeIndex + 1];
    const fromNode = graph.getNode(fromId);
    const toNode = graph.getNode(toId);
    const edge = graph.getNeighbors(fromId).find(e => e.target === toId);
    if (!fromNode || !toNode || !edge) continue;

    // Closed-Frontier Enforcement check!
    if (!fromNode.isDomainInterior && toNode.isDomainInterior && p.polityId !== 'garamov_domain') {
      const permitted = state.politics.domainPermits.includes(p.polityId) || !!p.hasDomainPermit;
      if (!permitted && !p.alertRaised) {
        p.alertRaised = true;
        notifications.push({
          kind: 'frontier_alert',
          title: `Closed-Frontier Alert: ${p.name} at ${toNode.name}`,
          summary: `Watchtowers report ${p.name} (${p.strength} strong) approaching ${toNode.name} without Eldar's written entry warrant.`
        });
        // Hold outside the crossing unless hostile incursion
        if (p.archetype !== 'raider') continue;
      }
    }

    const winterFactor = isWinter ? (1 / (edge.winterPenalty || 1.3)) : 1.0;
    const stepKm = (p.speedKmDay / 24) * winterFactor;
    p.edgeProgressKm += stepKm;

    if (p.edgeProgressKm >= edge.distanceKm) {
      p.routeIndex++;
      p.edgeProgressKm = 0;
      p.currentNodeId = toId;
      p.locationId = toId;
      p.x = toNode.x;
      p.y = toNode.y;
    } else {
      const t = Math.min(1, p.edgeProgressKm / Math.max(1, edge.distanceKm));
      p.x = fromNode.x + (toNode.x - fromNode.x) * t;
      p.y = fromNode.y + (toNode.y - fromNode.y) * t;
    }
  }

  return notifications;
}

/**
 * Tier B — Daily 13-Polity Strategic Utility AI (0 LLM calls).
 * Updates faction posture, grain/monolith ledgers, sluice/pass states, and Elector campaigning.
 */
export function tickDailyFactionAI(state, graph, rng) {
  if (!state.politics.factionPostures) {
    state.politics.factionPostures = {};
  }
  const events = [];
  const isWinter = Boolean(state.weather?.isWinter);

  for (const pol of POLITIES) {
    const prev = state.politics.factionPostures[pol.id] || {
      doctrine: pol.kind,
      readiness: 0.65,
      grainWeeks: 18,
      lastAction: 'Observing interregnum'
    };

    if (pol.id === 'garam') {
      prev.grainWeeks = Math.max(4, prev.grainWeeks - (isWinter ? 0.14 : 0.05));
      prev.lastAction = prev.grainWeeks < 12 ? 'Winter Ledger audit & Monolith rationing' : 'Garam northern patrol rotation';
    } else if (pol.id === 'ashen') {
      prev.readiness = Math.min(1, prev.readiness + 0.01);
      prev.lastAction = 'Southern Supply Road paving & Aurevannis chancery dispatch';
    } else if (pol.id === 'steppe') {
      prev.lastAction = isWinter ? 'Consolidating winter corrals around Kara-Kuduk wells' : 'Rotating Ordu-Tengir cavalry pastures';
    } else if (pol.id === 'avarran') {
      prev.lastAction = isWinter ? 'Sealing high switchbacks & lighting Passchain beacons' : 'Escorting Falcrest silver caravans';
    } else if (pol.id === 'ordel') {
      prev.lastAction = 'Balancing Crown Sluice-Gates & dispatch of grain barges';
    } else if (pol.id === 'skeld') {
      prev.lastAction = 'Patrolling Salt Road sea-lanes & Iron Boom readiness';
    } else if (pol.id === 'thornwald') {
      prev.lastAction = 'Maintaining Charcoal Trenches & Guest Right wayhouses';
    } else if (pol.id === 'valedorn') {
      prev.lastAction = 'Claimants lobbying Seven Electors in Lion Square';
    } else if (pol.id === 'lumenhold') {
      prev.lastAction = 'Pontiff-King auditing Coronation Charter petitions';
    } else if (pol.id === 'veyrmark') {
      prev.lastAction = 'Enforcing Veyrmark Neutrality Statute at Silvercross tolls';
    } else if (pol.id === 'marcher') {
      prev.lastAction = 'Scouting Ordel & Steppe river crossings';
    } else if (pol.id === 'hollow_crown') {
      prev.lastAction = 'Unconfirmed movement near Elyrath ruins';
    } else {
      prev.lastAction = 'Enforcing 565 km Garamov Closed Frontier';
    }

    state.politics.factionPostures[pol.id] = prev;
  }

  // Occasional world event generated for courier Fog-of-War propagation
  if (rng() < 0.18) {
    const sampleEvents = [
      { title: 'Rimegard Sledge-Ramp Dispatch', summary: 'King Rovan III ordered fresh winter grain tallies for the Monolith.', originNodeId: 'rimegard', reliability: 'VERIFIED_DOCUMENT' },
      { title: 'Ashen Supply Road Decree', summary: 'Emperor Darius Varkhan reinforced Aurevannis customs depots.', originNodeId: 'aurevannis', reliability: 'VERIFIED_DOCUMENT' },
      { title: 'Ordel Sluice-Gate Gauge Report', summary: 'Empress Talia Ordel cleared 40 grain barges through Sluicehaven.', originNodeId: 'tiravel', reliability: 'VERIFIED_DOCUMENT' },
      { title: 'Rumour from Kara-Kuduk Wells', summary: 'Steppe riders report Tumar Bek probing western pastures.', originNodeId: 'kara_kuduk', reliability: 'RUMOR' }
    ];
    const picked = sampleEvents[Math.floor(rng() * sampleEvents.length)];
    if (!state.worldEvents) state.worldEvents = [];
    state.worldEvents.unshift({
      id: `wev_${state.meta.totalHoursElapsed}_${state.worldEvents.length}`,
      ...picked,
      timestampHour: state.meta.totalHoursElapsed || 0
    });
    if (state.worldEvents.length > 30) state.worldEvents.length = 30;
    events.push(picked.title);
  }

  return events;
}

/**
 * Intercept or shadow a courier party via Master Odran Voss's intelligence network.
 * Uses a deterministic campaign-scoped sequence (never Date.now()).
 */
export function interceptCourierParty(state, partyId) {
  const party = (state.parties || []).find(p => p.id === partyId);
  if (!party) return null;
  if (!state.politics.interceptedDispatches) state.politics.interceptedDispatches = [];
  if (!state.meta) state.meta = {};

  const currentDay = (state.meta.totalDaysElapsed || 0) + 1;
  const loc = resolvePartyLocation(party);
  const interceptKey = `${party.id}_d${currentDay}_${loc.nodeId || 'route'}`;
  if (state.politics.interceptedDispatches.some(d => d.interceptKey === interceptKey)) {
    return null;
  }

  state.meta.interceptSequence = (state.meta.interceptSequence || 0) + 1;
  const seq = state.meta.interceptSequence;
  const doc = {
    id: `intel_d${currentDay}_s${seq}_${party.id}`,
    interceptKey,
    sequence: seq,
    partyId: party.id,
    partyName: party.name,
    polityId: party.polityId,
    locationId: loc.nodeId,
    day: currentDay,
    reliability: 'VERIFIED_DOCUMENT',
    summary: party.payload?.summary || `Intercepted sealed waybill from ${party.name} carrying ${party.cargo || 'diplomatic dispatches'}.`
  };
  state.politics.interceptedDispatches.unshift(doc);
  if (state.politics.interceptedDispatches.length > 16) state.politics.interceptedDispatches.length = 16;
  return doc;
}

/**
 * Weekly Utility-AI Grand Strategy Evaluation:
 * Scores Elector influence shifts, rival military movements, and checks supply encirclements
 * using real world-state-derived hostile nodes, active sieges, and Closed-Frontier rules.
 */
export function tickUtilityAIWeekly(state, graph, rng) {
  const events = [];
  const isWinter = Boolean(state.weather?.isWinter);
  const domainPermits = state.politics?.domainPermits || [];

  // Check supply connections for armies using real world-state-derived obstacles
  for (const p of (state.parties || [])) {
    if (p.archetype === 'army' || p.archetype === 'raider') {
      const loc = resolvePartyLocation(p);
      const nodeId = loc.nodeId || p.currentNodeId || p.locationId;
      const polity = POLITIES.find(x => x.id === p.polityId);
      const supplySources = polity && polity.capitalId ? [polity.capitalId] : ['valedorn_city'];
      const hostileNodes = computeHostileBlockedNodesForPolity(state, graph, p.polityId, nodeId);
      const hasPermit = p.polityId === 'garamov_domain' || Boolean(p.hasDomainPermit) || domainPermits.includes(p.polityId);

      let connected = false;
      for (const srcId of supplySources) {
        if (srcId === nodeId && !hostileNodes.has(nodeId)) {
          connected = true;
          break;
        }
        if (hostileNodes.has(srcId)) continue;
        const plan = graph.findPath(nodeId, srcId, {
          polityId: p.polityId,
          hasDomainPermit: hasPermit,
          isWinter,
          blockedNodes: hostileNodes
        });
        if (plan && Array.isArray(plan.path) && plan.path.length > 0) {
          const blockedIntermediate = plan.path.some(nid => nid !== nodeId && hostileNodes.has(nid));
          if (!blockedIntermediate) {
            connected = true;
            break;
          }
        }
      }
      p.inSupply = connected;
    }
  }

  // Slight organic political drift among undecided Electors (capped at 68 — passive drift never auto-grants formal endorsement)
  for (const elector of state.politics.electors) {
    if (elector.leaning === 'undecided') {
      const drift = Math.round((rng() - 0.48) * 3);
      elector.eldarSupport = Math.max(10, Math.min(68, elector.eldarSupport + drift));
    }
  }

  // Periodic frontier report if Cedric's auto-patrol is active
  if (state.economy.delegations.cedricAutoPatrol && rng() < 0.25) {
    const stations = ['Frostgate High Beacon', 'Crownwatch Tower', "Wolf's Teeth Tower", 'Rimeglass Beacon'];
    const st = stations[Math.floor(rng() * stations.length)];
    events.push(`Signal report from ${st}: 565 km perimeter intact; all survey pillars accounted for.`);
  }

  return events;
}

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
import {
  appendCausalEvent,
  computeHostileBlockedNodesForPolity,
  findEligibleCausalParent,
  getDirectedRelationship,
  queueEpistemicEvent,
  recordTerritorialCausalEvent,
  resolvePartyLocation
} from './living-realm.js';
import {
  selectTerritorialStatus,
  liberateOrRecaptureHolding,
  establishMilitaryOccupation,
  arePolitiesAtWar,
  validateSiegePreconditions,
  initiateOverlandSiege,
  ratifyPeaceSettlement
} from './territorial-engine.js';
import { HALVAR_UNPARDONED_PARTY } from './halvar-garamov-canon.js';
import {
  createInitialMartialRegisterCourierParties,
  createMartialRegisterDomainRelayCouriers,
  markMartialRegisterDelivered,
  MARTIAL_REGISTER_DOCUMENT
} from './martial-register.js';

export function createInitialAutonomousParties(graph, martialRegisterState = null) {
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

  const parties = [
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
      keepAfterArrival: true,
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
    }),
    // Halvar's independent fifteen-person scout party: remains on existing Outer Garam nodes only.
    mkParty(HALVAR_UNPARDONED_PARTY)
  ];
  return [
    ...parties,
    ...(martialRegisterState ? createInitialMartialRegisterCourierParties(graph, martialRegisterState, { speedKmDay: MARCH_RATES_KM_DAY.courier }) : [])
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
      if (p.mission === 'recapture_holding' && p.missionTargetId && p.currentNodeId === p.missionTargetId && !p.missionResolved && state) {
        p.missionResolved = true;
        const targetId = p.missionTargetId;
        const playerHere = state.logistics?.playerParty?.locationId === targetId;
        const terr = selectTerritorialStatus(state, targetId, graph);
        if (playerHere && terr && (terr.isOccupied || terr.underSiege) && arePolitiesAtWar(state, 'garamov_domain', p.polityId)) {
          const day = (state.meta?.totalDaysElapsed || 0) + 1;
          if (!state.logistics.pendingFieldEngagement || state.logistics.pendingFieldEngagement.resolved) {
            state.logistics.pendingFieldEngagement = {
              id: `relief_clash_${p.id}_${targetId}_d${day}`,
              kind: 'relief_clash',
              locationId: targetId,
              locationName: terr.name || targetId,
              enemyPartyId: p.id,
              enemyPartyName: p.name,
              enemyPolityId: p.polityId,
              enemyStrength: Math.max(120, Math.round(p.strength || 280)),
              playerStrength: Math.max(40, Math.round(state.logistics?.blackBanner?.mobilizedStrength || 200)),
              day,
              resolved: false
            };
          }
          notifications.push({
            kind: 'field_engagement',
            id: `relief_clash_${targetId}`,
            title: `Relief Army Clash at ${terr.name}: ${p.name}`,
            summary: `${p.name} (${p.strength || 280} troops) has arrived at ${terr.name} to break your hold. Command a Pure-2D relief battle, defend the ramparts, or order a tactical withdrawal.`,
            senderPolity: p.polityId,
            locationId: targetId
          });
        } else if (!playerHere && terr && (terr.isOccupied || terr.underSiege) && terr.legalOwnerId === p.polityId) {
          const targetNode = graph?.getNode?.(targetId) || null;
          const occGarrison = Number(terr.garrisonStrength ?? terr.occupation?.garrisonStrength ?? 0);
          const fortLvl = Number(targetNode?.fortLevel ?? 1);
          const isFortifiedHold = Boolean(terr.isOccupied && !terr.underSiege && (occGarrison >= 80 || fortLvl >= 2));
          if (isFortifiedHold) {
            const csRes = initiateOverlandSiege(state, graph, targetId, p.polityId, {
              attackerStrength: Math.max(120, Math.round(p.strength || 280))
            });
            if (csRes?.ok) {
              recordTerritorialCausalEvent(state, graph, {
                type: 'COUNTER_SIEGE_STARTED',
                title: `${p.name} Besieged ${terr.name}`,
                summary: `${p.name} could not storm the fortified garrison (${occGarrison}) at ${terr.name} outright and dug counter-siege lines.`,
                originNodeId: targetId,
                affectedEntities: [terr.controllerId || 'garamov_domain', p.polityId, targetId],
                stateMutations: [`activeSieges.${targetId}.attackerPolityId=${p.polityId}`]
              });
              notifications.push({
                kind: 'military',
                id: `ai_counter_siege_${targetId}`,
                title: `Counter-Siege at ${terr.name}: ${p.name}`,
                summary: `${p.name} laid formal counter-siege to your garrison at ${terr.name}. March to relieve the fortress before stores run dry.`,
                senderPolity: p.polityId,
                locationId: targetId
              });
            }
          } else {
            const libRes = liberateOrRecaptureHolding(state, graph, targetId, p.polityId, { method: 'ai_recapture' });
            if (libRes.ok) {
              recordTerritorialCausalEvent(state, graph, {
                type: 'HOLDING_LIBERATED',
                title: `${terr.name} Recaptured by ${p.name}`,
                summary: libRes.message,
                originNodeId: targetId,
                affectedEntities: ['garamov_domain', p.polityId, targetId],
                stateMutations: [`settlementStates.${targetId}.controllerPolityId=${p.polityId}`]
              });
              notifications.push({
                kind: 'military',
                id: `ai_recapture_${targetId}`,
                title: `${p.name} Recaptured ${terr.name}`,
                summary: libRes.message,
                senderPolity: p.polityId
              });
            }
          }
        }
        continue;
      }
      if (p.mission === 'offensive_siege' && p.missionTargetId && p.currentNodeId === p.missionTargetId && !p.missionResolved && state) {
        p.missionResolved = true;
        const targetId = p.missionTargetId;
        const playerHere = state.logistics?.playerParty?.locationId === targetId;
        const terr = selectTerritorialStatus(state, targetId, graph);
        const targetCtrl = terr?.controllerId || terr?.legalOwnerId;
        if (terr && targetCtrl && arePolitiesAtWar(state, p.polityId, targetCtrl)) {
          if (playerHere && targetCtrl === 'garamov_domain') {
            const day = (state.meta?.totalDaysElapsed || 0) + 1;
            if (!state.logistics.pendingFieldEngagement || state.logistics.pendingFieldEngagement.resolved) {
              state.logistics.pendingFieldEngagement = {
                id: `off_clash_${p.id}_${targetId}_d${day}`,
                kind: 'relief_clash',
                locationId: targetId,
                locationName: terr.name || targetId,
                enemyPartyId: p.id,
                enemyPartyName: p.name,
                enemyPolityId: p.polityId,
                enemyStrength: Math.max(120, Math.round(p.strength || 320)),
                playerStrength: Math.max(40, Math.round(state.logistics?.blackBanner?.mobilizedStrength || 200)),
                day,
                resolved: false
              };
            }
            notifications.push({
              kind: 'field_engagement',
              id: `ai_off_clash_${targetId}`,
              title: `Hostile Advance on ${terr.name}: ${p.name}`,
              summary: `${p.name} (${p.strength || 320} troops) arrived before ${terr.name} while Eldar holds the walls.`,
              senderPolity: p.polityId,
              locationId: targetId
            });
          } else {
            const siegeInit = initiateOverlandSiege(state, graph, targetId, p.polityId, {
              attackerStrength: p.strength || 320,
              defenderGranaryDays: Math.max(14, Math.min(45, (graph.getNode(targetId)?.fortLevel || 2) * 8))
            });
            if (siegeInit.ok) {
              notifications.push({
                kind: 'military',
                id: `ai_siege_${targetId}`,
                title: `${p.name} Besieges ${terr.name}`,
                summary: `${p.name} (${p.strength || 320} troops) invested ${terr.name} in an active overland siege.`,
                senderPolity: p.polityId,
                locationId: targetId
              });
            } else if ((graph.getNode(targetId)?.fortLevel ?? 1) < 2) {
              const occ = establishMilitaryOccupation(state, graph, targetId, p.polityId, { method: 'unfortified_capture' });
              if (occ.ok) {
                notifications.push({
                  kind: 'military',
                  id: `ai_occ_${targetId}`,
                  title: `${p.name} Occupied ${terr.name}`,
                  summary: occ.message,
                  senderPolity: p.polityId,
                  locationId: targetId
                });
              }
            }
          }
        }
        continue;
      }
      if (p.archetype === 'rebel_band' && state) {
        const curId = p.currentNodeId || p.locationId;
        const lrSeats = state.livingRealm?.settlementStates || {};
        const curSeat = lrSeats[curId];
        const day = (state.meta?.totalDaysElapsed || 0) + 1;
        if (curSeat && curSeat.ownerPolityId === p.originPolityId && (p.lastRaidDay || 0) < day) {
          p.lastRaidDay = day;
          curSeat.unrest = Math.min(100, Math.round((curSeat.unrest || 25) + 12));
          curSeat.tradeIntegrity = Math.max(25, Math.round((curSeat.tradeIntegrity ?? 85) - 10));
          curSeat.garrisonStrength = Math.max(20, Math.round((curSeat.garrisonStrength ?? 120) - Math.min(35, Math.round((p.strength || 180) * 0.14))));
          if (curSeat.garrisonStrength <= 60 && curSeat.unrest >= 85 && !curSeat.occupation && curId !== 'blackthorne_keep') {
            const rebelPol = p.polityId || 'hollow_crown';
            const occ = establishMilitaryOccupation(state, graph, curId, rebelPol, {
              method: 'rebel_seizure',
              isRebel: true,
              rebelName: p.name,
              rebelOriginPolityId: p.originPolityId || curSeat.ownerPolityId
            });
            if (occ.ok) {
              notifications.push({
                kind: 'military',
                id: `rebel_occ_${curId}_d${day}`,
                title: `Insurgents Seize ${curSeat.name || curId}`,
                summary: `${p.name} overwhelmed the weakened garrison at ${curSeat.name || curId}.`,
                senderPolity: rebelPol,
                locationId: curId
              });
            }
          }
        }
        // Pick next vulnerable holding in originPolityId so rebels actively roam and disrupt
        const candidates = Object.values(lrSeats)
          .filter(st => st && st.ownerPolityId === p.originPolityId && st.id !== curId && st.id !== 'blackthorne_keep')
          .sort((a, b) => (b.unrest || 0) - (a.unrest || 0));
        const nextSeat = candidates[0];
        if (nextSeat && graph?.findPath) {
          const plan = graph.findPath(curId, nextSeat.id, { polityId: p.polityId || 'hollow_crown', forceViolation: true });
          if (plan?.path?.length > 1) {
            p.targetNodeId = nextSeat.id;
            p.route = plan.path;
            p.routeIndex = 0;
            p.edgeProgressKm = 0;
          }
        }
        continue;
      }
      if (p.payload && !p.payloadDelivered) {
        p.payloadDelivered = true;
        if (p.payload.kind === 'ai_peace_offer' && state?.livingRealm) {
          if (!Array.isArray(state.livingRealm.pendingPeaceOffers)) state.livingRealm.pendingPeaceOffers = [];
          const exists = state.livingRealm.pendingPeaceOffers.some(o => o.warId === p.payload.warId && o.status === 'pending');
          if (!exists) {
            state.livingRealm.pendingPeaceOffers.push({
              id: p.payload.offerId || `offer_${p.payload.warId}_d${(state.meta?.totalDaysElapsed || 0) + 1}`,
              warId: p.payload.warId,
              offeringPolityId: p.payload.offeringPolityId,
              offeringPolityName: p.payload.offeringPolityName,
              rulerName: p.payload.rulerName,
              peaceType: p.payload.peaceType || 'negotiated',
              cedeHoldings: p.payload.cedeHoldings || [],
              warReparationsSM: p.payload.warReparationsSM || 0,
              truceDays: p.payload.truceDays || 360,
              arrivedDay: (state.meta?.totalDaysElapsed || 0) + 1,
              status: 'pending',
              summary: p.payload.summary
            });
          }
        }
        if (p.payload.kind === 'martial_register_domain_handoff' && state?.martialRegister) {
          markMartialRegisterDelivered(state.martialRegister, p.payload.locationId, (state.meta?.totalDaysElapsed || 0) + 1);
          const relayCouriers = createMartialRegisterDomainRelayCouriers(graph, state.martialRegister, {
            speedKmDay: MARCH_RATES_KM_DAY.courier,
            dispatchedDay: (state.meta?.totalDaysElapsed || 0) + 1
          });
          if (relayCouriers.length) parties.push(...relayCouriers);
          notifications.push({
            kind: 'courier',
            id: 'martial_register_outer_hall_handoff',
            title: `Valedorn Register Reaches ${p.payload.locationName}`,
            summary: `${MARTIAL_REGISTER_DOCUMENT.title} has been handed to local Domain messengers. ${relayCouriers.length} internal courier dispatches now carry the register to surveyed Domain locations; no foreign rider crossed the frontier.`,
            senderPolity: p.polityId,
            locationId: p.payload.locationId,
            documentId: p.payload.documentId
          });
        } else if (p.payload.kind === 'martial_register_location_delivery' && state?.martialRegister) {
          const recorded = markMartialRegisterDelivered(state.martialRegister, p.payload.locationId, (state.meta?.totalDaysElapsed || 0) + 1);
          if (recorded) {
            notifications.push({
              kind: 'courier',
              id: `martial_register_delivered_${p.payload.locationId}`,
              title: `Official Register Delivered — ${p.payload.locationName}`,
              summary: `${MARTIAL_REGISTER_DOCUMENT.title} has been entered into the public document record at ${p.payload.locationName}.`,
              senderPolity: p.polityId,
              locationId: p.payload.locationId,
              documentId: p.payload.documentId
            });
          }
        } else {
          notifications.push({
            kind: 'courier',
            id: p.payload.type,
            title: p.payload.title,
            summary: p.payload.summary,
            senderPolity: p.polityId
          });
        }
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
      if (!permitted) {
        if (!p.alertRaised) {
          p.alertRaised = true;
          notifications.push({
            kind: 'frontier_alert',
            title: `Closed-Frontier Alert: ${p.name} at ${toNode.name}`,
            summary: `Watchtowers report ${p.name} (${p.strength} strong) approaching ${toNode.name} without Eldar's written entry warrant.`
          });
        }
        // Hold outside the crossing every hour while unpermitted unless hostile raider incursion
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

  // Prune completed one-shot couriers/dispatches to prevent O(T) unbounded party accumulation in multi-year runs
  if (parties.length > 24) {
    for (let i = parties.length - 1; i >= 0; i--) {
      const p = parties[i];
      if (!p) {
        parties.splice(i, 1);
        continue;
      }
      const routeDone = !p.route || p.routeIndex >= p.route.length - 1;
      const nonLooping = !p.loopTargets || p.loopTargets.length <= 1;
      const isCompletedCourier = p.payloadDelivered === true && routeDone && nonLooping && !p.keepAfterArrival;
      const isDeadParty = (Number.isFinite(p.strength) && p.strength <= 0 && !p.isPlayer);
      if (isCompletedCourier || isDeadParty) {
        parties.splice(i, 1);
      }
    }
  }

  return notifications;
}

/**
 * Canonical 13-Polity Strategic Doctrine Profiles (Zero LLM Calls · Seeded Deterministic Utility AI)
 * Every polity responds autonomously to winter weather, grain reserves, treasury solvency,
 * trade disruptions, active sieges, regional stability, and High Throne interregnum politics.
 */
export const POLITY_STRATEGIC_DOCTRINES = Object.freeze({
  garam: {
    doctrineLabel: 'Boreal Winter Ledger & Monolith Watch',
    baseTreasury: 42000,
    baseGrainWeeks: 17,
    baseReadiness: 0.72,
    capitalNodeId: 'rimegard',
    actions: [
      {
        id: 'garam_sledge_ramp_requisition',
        label: 'Sledge-Ramp Grain Requisition & Monolith Rationing',
        category: 'logistics',
        targetNodeId: 'rimegard',
        cooldownDays: 4,
        treasuryCost: 1400,
        grainDelta: 3.4,
        readinessDelta: 0.02,
        stabilityDelta: 3,
        marketBoost: 4,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.grainWeeks < 12 ? 94 : 38) + (c.isWinter ? 28 : 0) + (c.isDeepWinter ? 18 : 0)
      },
      {
        id: 'garam_monolith_garrison_rotation',
        label: 'Northern Watch & Monolith Garrison Rotation',
        category: 'military',
        targetNodeId: 'the_monolith',
        cooldownDays: 5,
        treasuryCost: 1800,
        grainDelta: -0.6,
        readinessDelta: 0.07,
        stabilityDelta: 2,
        marketBoost: 0,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 92 : 52) + (c.readiness < 0.72 ? 26 : 6) + (c.isWinter ? 10 : 0)
      },
      {
        id: 'garam_boreal_corridor_escort',
        label: 'Direwolf Escort Along Frostmarch Grain Roads',
        category: 'economic',
        targetNodeId: 'frostgate',
        cooldownDays: 4,
        treasuryCost: 1100,
        grainDelta: 1.5,
        readinessDelta: 0.01,
        stabilityDelta: 2,
        marketBoost: 9,
        legitimacyDelta: 0,
        significant: false,
        score: (c) => 36 + c.tradeDisruption * 2.4 + (c.avgMarket < 65 ? 24 : 0)
      },
      {
        id: 'garam_electoral_winter_audit',
        label: 'Crown Winter Audit & Northern Vassal Writs',
        category: 'diplomatic',
        targetNodeId: 'rimegard',
        cooldownDays: 6,
        treasuryCost: 900,
        grainDelta: 0.4,
        readinessDelta: 0.01,
        stabilityDelta: 4,
        marketBoost: 3,
        legitimacyDelta: 2,
        diplomaticDelta: 4,
        significant: false,
        score: (c) => 34 + (c.avgStability < 68 ? 28 : 8) + (c.legitimacy < 72 ? 18 : 0)
      }
    ]
  },
  ashen: {
    doctrineLabel: 'Foundry Logistics & Imperial Supply Road Supremacy',
    baseTreasury: 58000,
    baseGrainWeeks: 19,
    baseReadiness: 0.78,
    capitalNodeId: 'aurevannis',
    actions: [
      {
        id: 'ashen_foundry_mobilization',
        label: 'Aurevannis Foundry Surge & Legion Drilling',
        category: 'military',
        targetNodeId: 'aurevannis',
        cooldownDays: 5,
        treasuryCost: 2600,
        grainDelta: -0.7,
        readinessDelta: 0.08,
        stabilityDelta: 1,
        marketBoost: 2,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 96 : 56) + (c.readiness < 0.80 ? 28 : 6)
      },
      {
        id: 'ashen_supply_road_paving',
        label: 'Southern Supply Road Paving & Ironvale Customs Depot',
        category: 'economic',
        targetNodeId: 'ironvale',
        cooldownDays: 4,
        treasuryCost: 1900,
        grainDelta: 1.2,
        readinessDelta: 0.02,
        stabilityDelta: 2,
        marketBoost: 11,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => 46 + c.tradeDisruption * 2.5 + (c.avgMarket < 70 ? 22 : 6)
      },
      {
        id: 'ashen_granary_requisition',
        label: 'Cindervale Cistern & Granary Requisition',
        category: 'logistics',
        targetNodeId: 'aurevannis',
        cooldownDays: 4,
        treasuryCost: 1200,
        grainDelta: 3.1,
        readinessDelta: 0.0,
        stabilityDelta: 3,
        marketBoost: 4,
        legitimacyDelta: 0,
        significant: false,
        score: (c) => (c.grainWeeks < 13 ? 88 : 28) + (c.isWinter ? 18 : 0)
      },
      {
        id: 'ashen_chancery_embassy',
        label: 'Imperial Chancery Dispatch to Valedorn Electors',
        category: 'diplomatic',
        targetNodeId: 'valedorn_city',
        cooldownDays: 6,
        treasuryCost: 1500,
        grainDelta: 0,
        readinessDelta: 0,
        stabilityDelta: 2,
        marketBoost: 2,
        legitimacyDelta: 2,
        diplomaticDelta: 5,
        significant: true,
        score: (c) => 44 + (c.readiness >= 0.78 ? 16 : 0) + (c.avgStability >= 66 ? 10 : 0)
      }
    ]
  },
  steppe: {
    doctrineLabel: 'Ordu Mobility & Seasonal Pasture Consolidation',
    baseTreasury: 29000,
    baseGrainWeeks: 16,
    baseReadiness: 0.74,
    capitalNodeId: 'ordu_tengir',
    actions: [
      {
        id: 'steppe_winter_corrals',
        label: 'Consolidating Winter Corrals Around Kara-Kuduk Wells',
        category: 'logistics',
        targetNodeId: 'kara_kuduk',
        cooldownDays: 4,
        treasuryCost: 750,
        grainDelta: 3.0,
        readinessDelta: 0.02,
        stabilityDelta: 3,
        marketBoost: 3,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.isWinter ? 78 : 24) + (c.grainWeeks < 12 ? 32 : 0)
      },
      {
        id: 'steppe_outrider_screening',
        label: 'Ordu-Tengir Tumen Outrider Screening & Remount Levy',
        category: 'military',
        targetNodeId: 'ordu_tengir',
        cooldownDays: 5,
        treasuryCost: 1200,
        grainDelta: -0.5,
        readinessDelta: 0.07,
        stabilityDelta: 2,
        marketBoost: 0,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 90 : 54) + (c.isWinter ? -12 : 14) + (c.readiness < 0.76 ? 20 : 4)
      },
      {
        id: 'steppe_caravan_waystations',
        label: 'Escorting Eastern Silk & Horse-Trade Waystations',
        category: 'economic',
        targetNodeId: 'ordu_tengir',
        cooldownDays: 4,
        treasuryCost: 700,
        grainDelta: 1.1,
        readinessDelta: 0.01,
        stabilityDelta: 2,
        marketBoost: 10,
        legitimacyDelta: 0,
        significant: false,
        score: (c) => 38 + c.tradeDisruption * 2.2 + (c.avgMarket < 62 ? 22 : 4)
      },
      {
        id: 'steppe_kurultai_council',
        label: 'Khaganate Clan Kurultai & Pasture Tribute Audit',
        category: 'diplomatic',
        targetNodeId: 'ordu_tengir',
        cooldownDays: 6,
        treasuryCost: 600,
        grainDelta: 0.6,
        readinessDelta: 0.02,
        stabilityDelta: 5,
        marketBoost: 2,
        legitimacyDelta: 2,
        diplomaticDelta: 4,
        significant: false,
        score: (c) => 32 + (c.avgStability < 68 ? 28 : 8)
      }
    ]
  },
  avarran: {
    doctrineLabel: 'Passchain Fortifications & Highland Silver Vaults',
    baseTreasury: 44000,
    baseGrainWeeks: 18,
    baseReadiness: 0.70,
    capitalNodeId: 'falcrest',
    actions: [
      {
        id: 'avarran_passchain_beacons',
        label: 'Sealing High Switchbacks & Lighting Passchain Beacons',
        category: 'military',
        targetNodeId: 'falcrest',
        cooldownDays: 5,
        treasuryCost: 1300,
        grainDelta: -0.3,
        readinessDelta: 0.07,
        stabilityDelta: 3,
        marketBoost: 1,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.isWinter ? 64 : 40) + (c.hasSiege ? 35 : 0) + (c.readiness < 0.72 ? 22 : 4)
      },
      {
        id: 'avarran_silver_caravans',
        label: 'Escorting Falcrest & Cloudbridge Silver Caravans',
        category: 'economic',
        targetNodeId: 'cloudbridge_city',
        cooldownDays: 4,
        treasuryCost: 950,
        grainDelta: 1.0,
        readinessDelta: 0.01,
        stabilityDelta: 2,
        marketBoost: 10,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => 46 + c.tradeDisruption * 2.4 + (c.avgMarket < 68 ? 22 : 8)
      },
      {
        id: 'avarran_terrace_granaries',
        label: 'Stocking Highland Terrace Granaries Against Snowfall',
        category: 'logistics',
        targetNodeId: 'falcrest',
        cooldownDays: 4,
        treasuryCost: 1100,
        grainDelta: 3.2,
        readinessDelta: 0,
        stabilityDelta: 3,
        marketBoost: 3,
        legitimacyDelta: 0,
        significant: false,
        score: (c) => (c.grainWeeks < 13 ? 86 : 26) + (c.isWinter ? 20 : 0)
      },
      {
        id: 'avarran_engineering_guild_charter',
        label: 'Cloudbridge Viaduct Charter & Diplomatic Envoy',
        category: 'diplomatic',
        targetNodeId: 'cloudbridge_city',
        cooldownDays: 6,
        treasuryCost: 1000,
        grainDelta: 0,
        readinessDelta: 0.01,
        stabilityDelta: 4,
        marketBoost: 5,
        legitimacyDelta: 2,
        diplomaticDelta: 4,
        significant: false,
        score: (c) => 36 + (c.avgStability < 70 ? 24 : 6)
      }
    ]
  },
  ordel: {
    doctrineLabel: 'Crown Sluice-Gates & River Barge Hegemony',
    baseTreasury: 48000,
    baseGrainWeeks: 22,
    baseReadiness: 0.66,
    capitalNodeId: 'tiravel',
    actions: [
      {
        id: 'ordel_sluice_barge_relief',
        label: 'Balancing Crown Sluice-Gates & Dispatching Grain Barges',
        category: 'economic',
        targetNodeId: 'tiravel',
        cooldownDays: 4,
        treasuryCost: 1200,
        grainDelta: 2.6,
        readinessDelta: 0.01,
        stabilityDelta: 3,
        marketBoost: 12,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => 52 + c.tradeDisruption * 2.5 + (c.avgMarket < 72 ? 20 : 8)
      },
      {
        id: 'ordel_river_flotilla_patrol',
        label: 'Arming Delta River Flotillas & Weir Fortifications',
        category: 'military',
        targetNodeId: 'tiravel',
        cooldownDays: 5,
        treasuryCost: 1500,
        grainDelta: -0.4,
        readinessDelta: 0.07,
        stabilityDelta: 2,
        marketBoost: 2,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 92 : 44) + (c.readiness < 0.70 ? 24 : 6)
      },
      {
        id: 'ordel_delta_dike_reserve',
        label: 'Delta Flood-Control & Emergency Granary Release',
        category: 'logistics',
        targetNodeId: 'tiravel',
        cooldownDays: 4,
        treasuryCost: 900,
        grainDelta: 3.4,
        readinessDelta: 0,
        stabilityDelta: 4,
        marketBoost: 4,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => (c.grainWeeks < 14 ? 85 : 24) + (c.isWinter ? 16 : 0)
      },
      {
        id: 'ordel_barge_compact_diplomacy',
        label: 'Empress Talia River-Tariff Compact & Envoy Exchange',
        category: 'diplomatic',
        targetNodeId: 'tiravel',
        cooldownDays: 6,
        treasuryCost: 1100,
        grainDelta: 0.4,
        readinessDelta: 0,
        stabilityDelta: 3,
        marketBoost: 5,
        legitimacyDelta: 2,
        diplomaticDelta: 5,
        significant: false,
        score: (c) => 38 + (c.legitimacy < 74 ? 22 : 6)
      }
    ]
  },
  skeld: {
    doctrineLabel: 'Salt Road Sea-Lanes & Iron Boom Maritime Watch',
    baseTreasury: 46000,
    baseGrainWeeks: 15,
    baseReadiness: 0.76,
    capitalNodeId: 'krakens_reach',
    actions: [
      {
        id: 'skeld_salt_road_patrol',
        label: 'Patrolling Salt Road Sea-Lanes & Iron Boom Readiness',
        category: 'military',
        targetNodeId: 'krakens_reach',
        cooldownDays: 4,
        treasuryCost: 1500,
        grainDelta: -0.3,
        readinessDelta: 0.07,
        stabilityDelta: 2,
        marketBoost: 6,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 92 : 54) + c.tradeDisruption * 1.8 + (c.readiness < 0.78 ? 18 : 4)
      },
      {
        id: 'skeld_grain_freight_charter',
        label: 'Chartering Archipelago Grain & Salt-Fish Hulks',
        category: 'logistics',
        targetNodeId: 'krakens_reach',
        cooldownDays: 4,
        treasuryCost: 1300,
        grainDelta: 3.3,
        readinessDelta: 0,
        stabilityDelta: 3,
        marketBoost: 9,
        legitimacyDelta: 0,
        significant: true,
        score: (c) => (c.grainWeeks < 13 ? 90 : 34) + (c.isWinter ? 20 : 0) + (c.avgMarket < 68 ? 16 : 0)
      },
      {
        id: 'skeld_harbor_customs_audit',
        label: 'Archipelago Dockyard Refit & Maritime Tariff Audit',
        category: 'economic',
        targetNodeId: 'krakens_reach',
        cooldownDays: 5,
        treasuryCost: 900,
        grainDelta: 0.8,
        readinessDelta: 0.02,
        stabilityDelta: 2,
        marketBoost: 10,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => 42 + c.tradeDisruption * 2.1 + (c.treasuryReserve < 28000 ? 24 : 0)
      },
      {
        id: 'skeld_admiralty_council',
        label: 'Sea-Captains Admiralty Conclave & Island Treaties',
        category: 'diplomatic',
        targetNodeId: 'krakens_reach',
        cooldownDays: 6,
        treasuryCost: 850,
        grainDelta: 0,
        readinessDelta: 0.01,
        stabilityDelta: 4,
        marketBoost: 3,
        legitimacyDelta: 2,
        diplomaticDelta: 4,
        significant: false,
        score: (c) => 34 + (c.avgStability < 68 ? 26 : 6)
      }
    ]
  },
  thornwald: {
    doctrineLabel: 'Charcoal Trenches, Timber Wardens & Guest Right',
    baseTreasury: 34000,
    baseGrainWeeks: 18,
    baseReadiness: 0.69,
    capitalNodeId: 'thornhall',
    actions: [
      {
        id: 'thornwald_charcoal_trenches',
        label: 'Maintaining Charcoal Trenches & Deepwood Watchfires',
        category: 'military',
        targetNodeId: 'thornhall',
        cooldownDays: 5,
        treasuryCost: 1100,
        grainDelta: -0.3,
        readinessDelta: 0.06,
        stabilityDelta: 3,
        marketBoost: 1,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 90 : 48) + (c.readiness < 0.72 ? 22 : 6) + (c.isWinter ? 10 : 0)
      },
      {
        id: 'thornwald_guest_right_wayhouses',
        label: 'Stocking Guest Right Wayhouses & Timber Rafts',
        category: 'economic',
        targetNodeId: 'thornhall',
        cooldownDays: 4,
        treasuryCost: 900,
        grainDelta: 1.8,
        readinessDelta: 0.01,
        stabilityDelta: 4,
        marketBoost: 9,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => 44 + c.tradeDisruption * 2.0 + (c.avgMarket < 66 ? 20 : 6)
      },
      {
        id: 'thornwald_hearth_levy_granary',
        label: 'Forest Hearth-Levy & Acorn/Grain Winter Stores',
        category: 'logistics',
        targetNodeId: 'thornhall',
        cooldownDays: 4,
        treasuryCost: 850,
        grainDelta: 3.1,
        readinessDelta: 0.01,
        stabilityDelta: 3,
        marketBoost: 3,
        legitimacyDelta: 0,
        significant: true,
        score: (c) => (c.grainWeeks < 13 ? 86 : 28) + (c.isWinter ? 22 : 0)
      },
      {
        id: 'thornwald_stag_court_writ',
        label: 'Thornhall Forest Barons Conclave & Border Compact',
        category: 'diplomatic',
        targetNodeId: 'thornhall',
        cooldownDays: 6,
        treasuryCost: 800,
        grainDelta: 0,
        readinessDelta: 0,
        stabilityDelta: 4,
        marketBoost: 2,
        legitimacyDelta: 2,
        diplomaticDelta: 4,
        significant: false,
        score: (c) => 36 + (c.avgStability < 70 ? 24 : 6)
      }
    ]
  },
  valedorn: {
    doctrineLabel: 'Interregnum Regency & Seven Electors Statecraft',
    baseTreasury: 52000,
    baseGrainWeeks: 19,
    baseReadiness: 0.68,
    capitalNodeId: 'valedorn_city',
    actions: [
      {
        id: 'valedorn_elector_canvassing',
        label: 'Regency Canvassing of the Seven Electors in Lion Square',
        category: 'diplomatic',
        targetNodeId: 'valedorn_city',
        cooldownDays: 4,
        treasuryCost: 1600,
        grainDelta: 0,
        readinessDelta: 0.01,
        stabilityDelta: 3,
        marketBoost: 3,
        legitimacyDelta: 2,
        diplomaticDelta: 6,
        significant: true,
        score: (c) => 56 + (c.legitimacy < 72 ? 26 : 10) + (c.avgStability < 66 ? 12 : 0)
      },
      {
        id: 'valedorn_goldmere_grain_release',
        label: 'Goldmere Granary Exchange & Crown Road Relief',
        category: 'logistics',
        targetNodeId: 'goldmere',
        cooldownDays: 4,
        treasuryCost: 1400,
        grainDelta: 3.5,
        readinessDelta: 0,
        stabilityDelta: 4,
        marketBoost: 11,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.grainWeeks < 14 ? 88 : 38) + c.tradeDisruption * 2.3 + (c.isWinter ? 16 : 0)
      },
      {
        id: 'valedorn_crown_guard_muster',
        label: 'Reinforcing Crownbridge & Valedorn City Guard',
        category: 'military',
        targetNodeId: 'crownbridge',
        cooldownDays: 5,
        treasuryCost: 1900,
        grainDelta: -0.5,
        readinessDelta: 0.07,
        stabilityDelta: 3,
        marketBoost: 0,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 96 : 46) + (c.readiness < 0.70 ? 24 : 6)
      },
      {
        id: 'valedorn_blackfen_toll_audit',
        label: 'Auditing Blackfen Span Tolls & Royal Post Couriers',
        category: 'economic',
        targetNodeId: 'blackfen',
        cooldownDays: 5,
        treasuryCost: 900,
        grainDelta: 0.8,
        readinessDelta: 0,
        stabilityDelta: 2,
        marketBoost: 9,
        legitimacyDelta: 0,
        significant: false,
        score: (c) => 40 + c.tradeDisruption * 2.0 + (c.avgMarket < 68 ? 18 : 4)
      }
    ]
  },
  lumenhold: {
    doctrineLabel: 'Coronation Charter Jurisprudence & Sanctuary Relief',
    baseTreasury: 26000,
    baseGrainWeeks: 18,
    baseReadiness: 0.58,
    capitalNodeId: 'lumenhold',
    actions: [
      {
        id: 'lumenhold_charter_audit',
        label: 'Pontiff-King Auditing Coronation Charter Petitions',
        category: 'diplomatic',
        targetNodeId: 'lumenhold',
        cooldownDays: 5,
        treasuryCost: 650,
        grainDelta: 0,
        readinessDelta: 0,
        stabilityDelta: 4,
        marketBoost: 3,
        legitimacyDelta: 3,
        diplomaticDelta: 6,
        significant: true,
        score: (c) => 56 + (c.legitimacy < 78 ? 20 : 8)
      },
      {
        id: 'lumenhold_sanctuary_almonry',
        label: 'Opening Sanctuary Granaries & Winter Pilgrimage Almonry',
        category: 'logistics',
        targetNodeId: 'lumenhold',
        cooldownDays: 4,
        treasuryCost: 700,
        grainDelta: 2.8,
        readinessDelta: 0,
        stabilityDelta: 5,
        marketBoost: 5,
        legitimacyDelta: 2,
        significant: false,
        score: (c) => (c.grainWeeks < 14 ? 86 : 32) + (c.isWinter ? 22 : 0) + (c.avgStability < 70 ? 16 : 0)
      },
      {
        id: 'lumenhold_abbey_wardens',
        label: 'Deploying Sanctuary Wardens Along Pilgrimage Roads',
        category: 'military',
        targetNodeId: 'lumenhold',
        cooldownDays: 5,
        treasuryCost: 850,
        grainDelta: -0.2,
        readinessDelta: 0.06,
        stabilityDelta: 2,
        marketBoost: 4,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => (c.hasSiege ? 92 : 36) + (c.readiness < 0.62 ? 22 : 4) + c.tradeDisruption * 1.4
      }
    ]
  },
  veyrmark: {
    doctrineLabel: 'Neutrality Statute & Silvercross Banking Arbitration',
    baseTreasury: 39000,
    baseGrainWeeks: 17,
    baseReadiness: 0.64,
    capitalNodeId: 'silvercross',
    actions: [
      {
        id: 'veyrmark_neutrality_tolls',
        label: 'Enforcing Veyrmark Neutrality Statute at Silvercross Tolls',
        category: 'economic',
        targetNodeId: 'silvercross',
        cooldownDays: 4,
        treasuryCost: 800,
        grainDelta: 1.0,
        readinessDelta: 0.01,
        stabilityDelta: 3,
        marketBoost: 11,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => 52 + c.tradeDisruption * 2.4 + (c.avgMarket < 72 ? 20 : 8)
      },
      {
        id: 'veyrmark_credit_clearing',
        label: 'Clearing Inter-Imperial Bills of Exchange & Grain Credits',
        category: 'diplomatic',
        targetNodeId: 'silvercross',
        cooldownDays: 5,
        treasuryCost: 700,
        grainDelta: 2.2,
        readinessDelta: 0,
        stabilityDelta: 3,
        marketBoost: 8,
        legitimacyDelta: 1,
        diplomaticDelta: 5,
        significant: false,
        score: (c) => (c.grainWeeks < 14 ? 82 : 42) + (c.isWinter ? 12 : 0)
      },
      {
        id: 'veyrmark_bridge_pikes',
        label: 'Contracting Silvercross Bridge-Pike Neutrality Guard',
        category: 'military',
        targetNodeId: 'silvercross',
        cooldownDays: 5,
        treasuryCost: 1100,
        grainDelta: -0.2,
        readinessDelta: 0.06,
        stabilityDelta: 2,
        marketBoost: 2,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => (c.hasSiege ? 94 : 38) + (c.readiness < 0.66 ? 24 : 4)
      }
    ]
  },
  marcher: {
    doctrineLabel: 'Marcher League Frontier Watch & River-Crossing Tolls',
    baseTreasury: 24000,
    baseGrainWeeks: 15,
    baseReadiness: 0.74,
    capitalNodeId: 'marchhold',
    actions: [
      {
        id: 'marcher_crossing_scouts',
        label: 'Scouting Ordel & Steppe River Crossings in Force',
        category: 'military',
        targetNodeId: 'marchhold',
        cooldownDays: 4,
        treasuryCost: 900,
        grainDelta: -0.4,
        readinessDelta: 0.07,
        stabilityDelta: 3,
        marketBoost: 2,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 94 : 56) + (c.readiness < 0.76 ? 22 : 6)
      },
      {
        id: 'marcher_frontier_granaries',
        label: 'Fortifying Marcher Border Depots & Winter Fodder',
        category: 'logistics',
        targetNodeId: 'marchhold',
        cooldownDays: 4,
        treasuryCost: 750,
        grainDelta: 3.0,
        readinessDelta: 0.01,
        stabilityDelta: 3,
        marketBoost: 4,
        legitimacyDelta: 0,
        significant: false,
        score: (c) => (c.grainWeeks < 12 ? 90 : 30) + (c.isWinter ? 22 : 0)
      },
      {
        id: 'marcher_league_assembly',
        label: 'Convening Marcher Captains Mutual-Defence Charter',
        category: 'diplomatic',
        targetNodeId: 'marchhold',
        cooldownDays: 6,
        treasuryCost: 650,
        grainDelta: 0.5,
        readinessDelta: 0.02,
        stabilityDelta: 4,
        marketBoost: 6,
        legitimacyDelta: 2,
        diplomaticDelta: 4,
        significant: false,
        score: (c) => 36 + c.tradeDisruption * 1.8 + (c.avgStability < 68 ? 22 : 6)
      }
    ]
  },
  hollow_crown: {
    doctrineLabel: 'Elyrath Ruins Vigil & Frontier Incursion Screening',
    baseTreasury: 16000,
    baseGrainWeeks: 13,
    baseReadiness: 0.71,
    capitalNodeId: 'hollow_crown_citadel',
    actions: [
      {
        id: 'hollow_crown_elyrath_recon',
        label: 'Unconfirmed Outrider Probing Near Elyrath Ruins',
        category: 'military',
        targetNodeId: 'elyrath_ruins',
        cooldownDays: 5,
        treasuryCost: 500,
        grainDelta: -0.4,
        readinessDelta: 0.07,
        stabilityDelta: 1,
        marketBoost: 0,
        legitimacyDelta: 1,
        significant: true,
        score: (c) => (c.hasSiege ? 90 : 54) + (c.readiness < 0.74 ? 22 : 8)
      },
      {
        id: 'hollow_crown_ash_caches',
        label: 'Replenishing Ruin-Vault Dry-Ration Caches',
        category: 'logistics',
        targetNodeId: 'hollow_crown_citadel',
        cooldownDays: 4,
        treasuryCost: 400,
        grainDelta: 2.8,
        readinessDelta: 0,
        stabilityDelta: 3,
        marketBoost: 2,
        legitimacyDelta: 0,
        significant: false,
        score: (c) => (c.grainWeeks < 11 ? 92 : 28) + (c.isWinter ? 20 : 0)
      },
      {
        id: 'hollow_crown_cipher_whispers',
        label: 'Dispatching Sealed Smuggler Whispers Across the Wastes',
        category: 'diplomatic',
        targetNodeId: 'hollow_crown_citadel',
        cooldownDays: 6,
        treasuryCost: 450,
        grainDelta: 0.4,
        readinessDelta: 0.01,
        stabilityDelta: 2,
        marketBoost: 4,
        legitimacyDelta: 1,
        diplomaticDelta: 3,
        significant: false,
        score: (c) => 38 + c.tradeDisruption * 1.5
      }
    ]
  },
  garamov_domain: {
    doctrineLabel: 'Closed-Frontier Compact & 565 km Boundary Pillar Watch',
    baseTreasury: 31000,
    baseGrainWeeks: 20,
    baseReadiness: 0.88,
    capitalNodeId: 'blackthorne_keep',
    actions: [
      {
        id: 'domain_frontier_watch',
        label: 'Enforcing 565 km Garamov Closed Frontier & 31 Watch Stations',
        category: 'military',
        targetNodeId: 'frostgate',
        cooldownDays: 4,
        treasuryCost: 0, // Domain treasury is strictly player-authoritative; never silently drain player SM here
        grainDelta: 0,
        readinessDelta: 0.03,
        stabilityDelta: 3,
        marketBoost: 2,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => (c.hasSiege ? 96 : 58) + (c.isWinter ? 12 : 6)
      },
      {
        id: 'domain_frostgate_exchange_audit',
        label: 'Auditing Frostgate Exchange Yard & Granary Measures',
        category: 'economic',
        targetNodeId: 'frostgate',
        cooldownDays: 4,
        treasuryCost: 0,
        grainDelta: 0,
        readinessDelta: 0.01,
        stabilityDelta: 2,
        marketBoost: 8,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => 42 + c.tradeDisruption * 2.2 + (c.avgMarket < 70 ? 22 : 4)
      },
      {
        id: 'domain_winter_pillar_inspection',
        label: 'Inspecting 121 Boundary Pillars & 387 Cairns Against Snowdrift',
        category: 'logistics',
        targetNodeId: 'blackthorne_keep',
        cooldownDays: 5,
        treasuryCost: 0,
        grainDelta: 0,
        readinessDelta: 0.02,
        stabilityDelta: 4,
        marketBoost: 3,
        legitimacyDelta: 1,
        significant: false,
        score: (c) => (c.isWinter ? 70 : 30) + (c.avgStability < 80 ? 20 : 0)
      }
    ]
  }
});

/**
 * Pure deterministic Utility-AI scorer for a single polity given live world context.
 * Enforces preconditions (treasury reserve), per-action cooldowns, and hysteresis.
 */
export function evaluatePolityStrategicDecision(polityId, posture, ctx, rng = () => 0.5) {
  const profile = POLITY_STRATEGIC_DOCTRINES[polityId] || POLITY_STRATEGIC_DOCTRINES.valedorn;
  const cooldowns = posture?.actionCooldowns || {};
  const day = ctx.day || 1;
  const candidates = [];

  for (const act of profile.actions) {
    const readyDay = cooldowns[act.id] || 0;
    const onCooldown = day < readyDay;
    const canAfford = (posture?.treasuryReserve ?? profile.baseTreasury) >= (act.treasuryCost || 0);
    const preconditionsMet = !onCooldown && canAfford;
    let utility = act.score(ctx);
    // Hysteresis: discourage repeating the exact same action consecutively unless in acute crisis
    if (posture?.activeActionId === act.id && !ctx.hasSiege && ctx.grainWeeks >= 10) {
      utility -= 14;
    }
    // Small seeded deterministic tie-breaker (<= 0.45 so real simulation state dominates)
    const tieBreak = (typeof rng === 'function' ? rng() : 0.5) * 0.45;
    candidates.push({
      action: act,
      utility: Math.round((utility + tieBreak) * 100) / 100,
      preconditionsMet,
      blockedReason: !canAfford ? 'insufficient_treasury' : (onCooldown ? 'on_cooldown' : null)
    });
  }

  candidates.sort((a, b) => b.utility - a.utility || a.action.id.localeCompare(b.action.id));
  const bestLegal = candidates.find(c => c.preconditionsMet) || null;
  if (bestLegal) {
    return { selected: bestLegal.action, utility: bestLegal.utility, fallback: false, candidates };
  }

  // Zero-cost austerity / consolidation fallback when treasury is exhausted or all actions cooling down
  return {
    selected: {
      id: `${polityId}_fiscal_consolidation`,
      label: `Treasury Consolidation & Garrison Hold (${profile.doctrineLabel})`,
      category: 'logistics',
      targetNodeId: profile.capitalNodeId,
      cooldownDays: 2,
      treasuryCost: 0,
      grainDelta: 0.6,
      readinessDelta: 0.01,
      stabilityDelta: 1,
      marketBoost: 1,
      legitimacyDelta: 0,
      significant: false
    },
    utility: 12,
    fallback: true,
    candidates
  };
}

/**
 * Tier B — Daily 13-Polity Strategic Utility AI (0 LLM calls · Fully Deterministic).
 * Every polity evaluates real winter, grain, treasury, trade disruption, siege, stability,
 * and diplomatic signals, executes authoritative state changes, logs structured action
 * records (`state.politics.polityActionLog`), and propagates significant great-power moves
 * into the Living Realm causal DAG & epistemic courier layer.
 */
export function tickDailyFactionAI(state, graph, rng) {
  if (!state.politics) state.politics = {};
  if (!state.politics.factionPostures) state.politics.factionPostures = {};
  if (!Array.isArray(state.politics.polityActionLog)) state.politics.polityActionLog = [];

  const events = [];
  const currentDay = (state.meta?.totalDaysElapsed || 0) + 1;
  const isWinter = Boolean(state.weather?.isWinter);
  const isDeepWinter = state.weather?.season === 'Deep Winter';
  const tradeRoutes = state.livingRealm?.tradeRoutes || [];
  const activeSieges = state.logistics?.activeSieges || {};
  const we = state.worldExpansion;
  const expanded = graph?.expandedWorld || null;

  // 1. Pre-aggregate live trade disruptions, sieges, and regional metrics per polity
  const tradeDisruptionByPolity = {};
  for (const r of tradeRoutes) {
    if (r.status === 'open' && (r.currentFlowRatio ?? 1) >= 0.92) continue;
    const pen = r.status === 'blockaded' ? 16 : r.status === 'disrupted' ? 10 : 4;
    const touched = new Set();
    for (const nid of (r.nodes || [])) {
      const node = graph?.getNode?.(nid);
      if (node?.polityId) touched.add(node.polityId);
    }
    for (const pid of touched) {
      tradeDisruptionByPolity[pid] = Math.min(30, (tradeDisruptionByPolity[pid] || 0) + pen);
    }
  }

  const siegePolities = new Set();
  for (const sid of Object.keys(activeSieges)) {
    const terr = selectTerritorialStatus(state, sid, graph);
    const livePol = terr?.controllerId || graph?.getNode?.(sid)?.polityId;
    if (livePol) siegePolities.add(livePol);
  }

  // 1B. AI Relief & Recapture Dispatch: non-player polities dispatch real field armies along ProvinceGraph
  // to relieve besieged fortresses or recapture occupied holdings.
  const lrStates = state.livingRealm?.settlementStates || {};
  if (graph && Array.isArray(state.parties)) {
    for (const st of Object.values(lrStates)) {
      if (!st?.occupation || !st.ownerPolityId || st.ownerPolityId === 'garamov_domain') continue;
      const ownerPolId = st.ownerPolityId;
      const existingMission = state.parties.find(pt =>
        pt && pt.polityId === ownerPolId && pt.mission === 'recapture_holding' && pt.missionTargetId === st.id && !pt.missionResolved
      );
      if (existingMission) continue;
      const ownerPol = POLITIES.find(p => p.id === ownerPolId);
      const startId = (ownerPol?.capitalId && ownerPol.capitalId !== st.id && !lrStates[ownerPol.capitalId]?.occupation)
        ? ownerPol.capitalId
        : Object.values(lrStates).find(x => x.ownerPolityId === ownerPolId && !x.occupation && x.id !== st.id)?.id;
      if (!startId) continue;
      const plan = graph.findPath(startId, st.id, {
        polityId: ownerPolId,
        hasDomainPermit: Boolean(state.politics?.domainPermits?.includes(ownerPolId)),
        isWinter
      });
      if (plan && Array.isArray(plan.path) && plan.path.length > 1) {
        const startNode = graph.getNode(startId);
        state.parties.push({
          id: `ai_relief_${ownerPolId}_${st.id}_d${(state.meta?.totalDaysElapsed || 0) + 1}`,
          name: `${ownerPol?.name || ownerPolId} Relief Column`,
          archetype: 'army',
          polityId: ownerPolId,
          color: ownerPol?.color || '#8c3b3b',
          strength: 280,
          speedKmDay: MARCH_RATES_KM_DAY.army || 32,
          startNodeId: startId,
          homeNodeId: startId,
          currentNodeId: startId,
          locationId: startId,
          targetNodeId: st.id,
          route: plan.path,
          routeIndex: 0,
          edgeProgressKm: 0,
          x: startNode?.x || 5600,
          y: startNode?.y || 3200,
          mission: 'recapture_holding',
          missionTargetId: st.id,
          missionResolved: false,
          stance: 'hostile'
        });
        events.push(`${ownerPol?.name || ownerPolId} dispatched a relief column from ${startNode?.name || startId} to recapture ${st.name}.`);
      }
    }

    // 1C. Offensive AI War Columns & Courier-Delivered AI Peace Offers
    const activeWars = state.livingRealm?.activeWars || [];
    for (const war of activeWars) {
      if (!war || war.status !== 'active') continue;
      // Evaluate courier-delivered AI Peace Offer when opposing AI belligerent is losing or exhausted
      const playerIsAttacker = war.attackers.includes('garamov_domain');
      const playerIsDefender = war.defenders.includes('garamov_domain');
      if (playerIsAttacker || playerIsDefender) {
        const enemyId = playerIsAttacker ? war.primaryDefender : war.primaryAttacker;
        const playerAdvantage = playerIsAttacker ? (war.warScore || 0) : -(war.warScore || 0);
        const enemyPol = POLITIES.find(p => p.id === enemyId);
        const enemyPolit = state.livingRealm?.polityPolitics?.[enemyId];
        const enemyExhaustion = Number(enemyPolit?.warExhaustion || 10);
        const cooldownOk = !war.lastAiPeaceOfferDay || (currentDay - war.lastAiPeaceOfferDay) >= 30;
        const alreadyPending = (state.livingRealm.pendingPeaceOffers || []).some(o => o.warId === war.id && o.status === 'pending')
          || state.parties.some(pt => pt.payload?.kind === 'ai_peace_offer' && pt.payload?.warId === war.id && !pt.payloadDelivered);
        if (enemyId && enemyId !== 'hollow_crown' && cooldownOk && !alreadyPending && (playerAdvantage >= 35 || enemyExhaustion >= 65)) {
          const occByPlayer = Object.values(lrStates)
            .filter(x => x.occupation?.occupierPolityId === 'garamov_domain' && x.occupation?.warId === war.id && x.ownerPolityId === enemyId)
            .map(x => x.id);
          const offerCede = occByPlayer.slice(0, 2);
          const startId = enemyPol?.capitalId || 'valedorn_city';
          const destId = state.logistics?.playerParty?.locationId || 'blackthorne_keep';
          const plan = graph.findPath(startId, destId, { polityId: enemyId, hasDomainPermit: true, isWinter });
          if (plan && Array.isArray(plan.path) && plan.path.length > 1) {
            const startNode = graph.getNode(startId);
            const offerRuler = enemyPolit?.rulerName || enemyPol?.name || enemyId;
            const summary = offerCede.length
              ? `${offerRuler} of ${enemyPol?.name || enemyId} dispatches sealed peace terms offering to cede ${offerCede.map(id => lrStates[id]?.name || id).join(', ')} plus 400 SM reparations for a 360-day sworn truce.`
              : `${offerRuler} of ${enemyPol?.name || enemyId} proposes an honorable White Peace and 360-day sworn truce.`;
            war.lastAiPeaceOfferDay = currentDay;
            state.parties.push({
              id: `courier_peace_${war.id}_d${currentDay}`,
              name: `${enemyPol?.shortName || enemyId} Peace Envoy`,
              archetype: 'courier',
              polityId: enemyId,
              color: '#d9bc7a',
              strength: 12,
              speedKmDay: MARCH_RATES_KM_DAY.courier || 55,
              startNodeId: startId,
              homeNodeId: startId,
              currentNodeId: startId,
              locationId: startId,
              targetNodeId: destId,
              route: plan.path,
              routeIndex: 0,
              edgeProgressKm: 0,
              x: startNode?.x || 5600,
              y: startNode?.y || 3200,
              payloadDelivered: false,
              payload: {
                kind: 'ai_peace_offer',
                id: `ai_peace_offer_${war.id}`,
                offerId: `offer_${war.id}_d${currentDay}`,
                warId: war.id,
                offeringPolityId: enemyId,
                offeringPolityName: enemyPol?.name || enemyId,
                rulerName: offerRuler,
                peaceType: offerCede.length ? 'negotiated' : 'white_peace',
                cedeHoldings: offerCede,
                warReparationsSM: offerCede.length ? 400 : 0,
                truceDays: 360,
                title: `Sealed Peace Offer from ${enemyPol?.name || enemyId}`,
                summary,
                senderPolity: enemyId
              }
            });
            events.push(`${enemyPol?.name || enemyId} dispatched a sealed peace envoy to Eldar (ETA ~${Math.max(1, Math.ceil((plan.totalKm || 300) / 55))}d).`);
          }
        }

        // Offensive AI war column against an undefended enemy border holding when exhaustion is low
        const enemyColumnExists = state.parties.some(pt =>
          pt && pt.polityId === enemyId && (pt.mission === 'offensive_siege' || pt.mission === 'recapture_holding') && !pt.missionResolved
        );
        if (enemyId && !enemyColumnExists && enemyExhaustion < 60 && (currentDay - (war.startedDay || 1)) >= 6 && currentDay % 7 === 0) {
          const enemyStart = enemyPol?.capitalId;
          const borderTarget = Object.values(lrStates).find(x =>
            x.controllerPolityId === 'garamov_domain' && !x.underSiege && x.id !== 'blackthorne_keep'
            && (x.id === 'frostgate' || x.id === 'greybridge' || x.id === 'rimegard' || x.ownerPolityId === enemyId)
          );
          if (enemyStart && borderTarget && enemyStart !== borderTarget.id) {
            const offPlan = graph.findPath(enemyStart, borderTarget.id, { polityId: enemyId, hasDomainPermit: true, isWinter });
            if (offPlan && offPlan.path.length > 1) {
              const sNode = graph.getNode(enemyStart);
              state.parties.push({
                id: `ai_off_${enemyId}_${borderTarget.id}_d${currentDay}`,
                name: `${enemyPol?.name || enemyId} Vanguard`,
                archetype: 'army',
                polityId: enemyId,
                color: enemyPol?.color || '#8c3b3b',
                strength: 320,
                speedKmDay: MARCH_RATES_KM_DAY.army || 32,
                startNodeId: enemyStart,
                homeNodeId: enemyStart,
                currentNodeId: enemyStart,
                locationId: enemyStart,
                targetNodeId: borderTarget.id,
                route: offPlan.path,
                routeIndex: 0,
                edgeProgressKm: 0,
                x: sNode?.x || 5600,
                y: sNode?.y || 3200,
                mission: 'offensive_siege',
                missionTargetId: borderTarget.id,
                missionResolved: false,
                stance: 'hostile'
              });
              events.push(`${enemyPol?.name || enemyId} marched an offensive column toward ${borderTarget.name}.`);
            }
          }
        }
      } else {
        // Bounded AI-vs-AI continental war campaigning & exhaustion peace resolution
        const attId = war.primaryAttacker || war.attackers?.[0];
        const defId = war.primaryDefender || war.defenders?.[0];
        const warAge = Math.max(0, currentDay - (war.startedDay || 1));
        if (attId && defId && attId !== defId) {
          const attPol = POLITIES.find(p => p.id === attId);
          const defPol = POLITIES.find(p => p.id === defId);
          const attExh = Number(state.livingRealm?.polityPolitics?.[attId]?.warExhaustion || 10);
          const defExh = Number(state.livingRealm?.polityPolitics?.[defId]?.warExhaustion || 10);

          // Dispatch 1 bounded offensive column per AI-vs-AI war every 10 days
          const activeAiWarCol = state.parties.some(pt =>
            pt && (pt.polityId === attId || pt.polityId === defId) && pt.mission === 'offensive_siege' && !pt.missionResolved
          );
          if (!activeAiWarCol && warAge >= 4 && currentDay % 10 === 0 && Math.min(attExh, defExh) < 65) {
            const moverId = (currentDay % 20 === 0) ? defId : attId;
            const targetPolId = moverId === attId ? defId : attId;
            const moverPol = moverId === attId ? attPol : defPol;
            const startId = moverPol?.capitalId;
            const targetSeat = Object.values(lrStates).find(x =>
              x && x.ownerPolityId === targetPolId && (!x.occupation || x.occupation.occupierPolityId !== moverId) && !x.underSiege
            );
            if (startId && targetSeat && startId !== targetSeat.id) {
              const aiPlan = graph.findPath(startId, targetSeat.id, { polityId: moverId, hasDomainPermit: false, isWinter });
              if (aiPlan?.path?.length > 1) {
                const sNode = graph.getNode(startId);
                state.parties.push({
                  id: `ai_war_${moverId}_${targetSeat.id}_d${currentDay}`,
                  name: `${moverPol?.shortName || moverId} Field Column`,
                  archetype: 'army',
                  polityId: moverId,
                  color: moverPol?.color || '#8c3b3b',
                  strength: 300,
                  speedKmDay: MARCH_RATES_KM_DAY.army || 32,
                  startNodeId: startId,
                  homeNodeId: startId,
                  currentNodeId: startId,
                  locationId: startId,
                  targetNodeId: targetSeat.id,
                  route: aiPlan.path,
                  routeIndex: 0,
                  edgeProgressKm: 0,
                  x: sNode?.x || 5600,
                  y: sNode?.y || 3200,
                  mission: 'offensive_siege',
                  missionTargetId: targetSeat.id,
                  missionResolved: false,
                  stance: 'hostile'
                });
                events.push(`${moverPol?.name || moverId} marched a field column against ${targetSeat.name} in ${war.name}.`);
              }
            }
          }

          // Exhaustion / decisive warscore AI-vs-AI peace ratification
          const absScore = Math.abs(Number(war.warScore || 0));
          if (warAge >= 45 && (absScore >= 35 || Math.max(attExh, defExh) >= 65)) {
            const winnerId = (war.warScore || 0) >= 0 ? attId : defId;
            const loserId = winnerId === attId ? defId : attId;
            const occupiedByWinner = Object.values(lrStates)
              .filter(x => x && x.ownerPolityId === loserId && x.occupation?.occupierPolityId === winnerId)
              .map(x => x.id)
              .slice(0, 1);
            const peaceRes = ratifyPeaceSettlement(state, graph, war.id, {
              proposerPolityId: winnerId,
              peaceType: occupiedByWinner.length ? 'negotiated' : 'white_peace',
              cedeHoldings: occupiedByWinner,
              truceDays: 360,
              forceAccept: true
            });
            if (peaceRes?.ok) {
              events.push(`Continental Peace: ${peaceRes.message}`);
              recordTerritorialCausalEvent(state, graph, {
                type: 'CONTINENTAL_PEACE_RATIFIED',
                title: `Continental Peace: ${war.name}`,
                summary: peaceRes.message,
                originNodeId: attPol?.capitalId || defPol?.capitalId || 'valedorn_city',
                affectedEntities: [winnerId, loserId, ...(occupiedByWinner || [])],
                stateMutations: [`concludedWars.${war.id}=ratified`]
              });
              const heraldOrigin = attPol?.capitalId || defPol?.capitalId;
              const playerTarget = state.logistics?.playerParty?.locationId || 'blackthorne_keep';
              if (heraldOrigin && heraldOrigin !== playerTarget && state.parties.length < 32) {
                const hPlan = graph.findPath(heraldOrigin, playerTarget, { polityId: winnerId, hasDomainPermit: true, isWinter });
                if (hPlan?.path?.length > 1) {
                  const hStart = graph.getNode(heraldOrigin);
                  state.parties.push({
                    id: `herald_peace_${war.id}_d${currentDay}`,
                    name: `${(winnerId === attId ? attPol : defPol)?.shortName || winnerId} Treaty Herald`,
                    archetype: 'courier',
                    polityId: winnerId,
                    color: '#d4b36e',
                    strength: 6,
                    speedKmDay: MARCH_RATES_KM_DAY.courier || 55,
                    startNodeId: heraldOrigin,
                    homeNodeId: heraldOrigin,
                    currentNodeId: heraldOrigin,
                    locationId: heraldOrigin,
                    targetNodeId: playerTarget,
                    route: hPlan.path,
                    routeIndex: 0,
                    edgeProgressKm: 0,
                    x: hStart?.x || 5600,
                    y: hStart?.y || 3200,
                    isCourier: true,
                    payloadDelivered: false,
                    payload: {
                      kind: 'diplomatic',
                      id: `peace_herald_${war.id}`,
                      title: `Treaty Herald: ${war.name} Concluded`,
                      summary: peaceRes.message,
                      senderPolity: winnerId
                    }
                  });
                }
              }
            }
          }
        }
      }
    }
  }

  const regionMetricsByPolity = {};
  const regionIdsByPolity = {};
  if (expanded && Array.isArray(expanded.regions)) {
    for (const reg of expanded.regions) {
      if (!regionMetricsByPolity[reg.polityId]) {
        regionMetricsByPolity[reg.polityId] = { stabSum: 0, mktSum: 0, count: 0 };
        regionIdsByPolity[reg.polityId] = [];
      }
      const bucket = regionMetricsByPolity[reg.polityId];
      bucket.stabSum += Number(we?.regionalStability?.[reg.id] ?? 72);
      bucket.mktSum += Number(we?.regionalMarketAccess?.[reg.id] ?? 68);
      bucket.count++;
      regionIdsByPolity[reg.polityId].push(reg.id);
    }
  }

  // 2. Evaluate and execute strategic decisions for all 13 polities
  for (const pol of POLITIES) {
    const profile = POLITY_STRATEGIC_DOCTRINES[pol.id] || POLITY_STRATEGIC_DOCTRINES.valedorn;
    const polPolit = state.livingRealm?.polityPolitics?.[pol.id] || null;
    const regAgg = regionMetricsByPolity[pol.id];
    const avgStability = regAgg && regAgg.count > 0 ? regAgg.stabSum / regAgg.count : (polPolit?.legitimacy ?? 72);
    const avgMarket = regAgg && regAgg.count > 0 ? regAgg.mktSum / regAgg.count : 68;
    const tradeDisruption = tradeDisruptionByPolity[pol.id] || 0;
    const hasSiege = siegePolities.has(pol.id);

    const existing = state.politics.factionPostures[pol.id] || {};
    const posture = {
      doctrine: existing.doctrine || profile.doctrineLabel || pol.kind,
      readiness: Number.isFinite(existing.readiness) ? existing.readiness : profile.baseReadiness,
      grainWeeks: Number.isFinite(existing.grainWeeks) ? existing.grainWeeks : profile.baseGrainWeeks,
      treasuryReserve: Number.isFinite(existing.treasuryReserve) ? existing.treasuryReserve : profile.baseTreasury,
      stability: Number.isFinite(existing.stability) ? existing.stability : Math.round(avgStability),
      diplomaticLeverage: Number.isFinite(existing.diplomaticLeverage) ? existing.diplomaticLeverage : 50,
      marketModifier: Number.isFinite(existing.marketModifier) ? existing.marketModifier : 0,
      stabilityModifier: Number.isFinite(existing.stabilityModifier) ? existing.stabilityModifier : 0,
      activeActionId: existing.activeActionId || null,
      cooldownUntilDay: existing.cooldownUntilDay || 0,
      lastActionDay: existing.lastActionDay || 0,
      lastAction: existing.lastAction || 'Observing interregnum',
      lastActionTarget: existing.lastActionTarget || profile.capitalNodeId,
      lastOutcome: existing.lastOutcome || 'Standing posture',
      actionCount: existing.actionCount || 0,
      actionCooldowns: existing.actionCooldowns && typeof existing.actionCooldowns === 'object'
        ? { ...existing.actionCooldowns }
        : {}
    };

    // Daily baseline burn / replenishment & modifier decay
    if (pol.id === 'garamov_domain') {
      // Mirror live Domain stores ONLY; never execute autonomous AI polity mutations on the player's own realm
      const eco = state.economy || {};
      posture.treasuryReserve = Math.round(eco.treasurySM || profile.baseTreasury);
      posture.grainWeeks = Math.max(2, Math.round(((eco.grainStoresT || 1800) / 115) * 10) / 10);
      posture.stability = Math.round(avgStability);
      state.politics.factionPostures[pol.id] = posture;
      continue;
    } else {
      const dailyGrainBurn = (isDeepWinter ? 0.34 : isWinter ? 0.22 : 0.09) + (hasSiege ? 0.18 : 0);
      const dailyTaxIncome = Math.round(Math.max(120, (profile.baseTreasury * 0.011) * (1 - tradeDisruption * 0.015) * (isWinter ? 0.85 : 1.0)));
      posture.grainWeeks = Math.round(Math.max(3, Math.min(30, posture.grainWeeks - dailyGrainBurn)) * 100) / 100;
      posture.treasuryReserve = Math.max(0, Math.min(180000, posture.treasuryReserve + dailyTaxIncome));
      if (hasSiege) {
        posture.readiness = Math.max(0.25, Math.round((posture.readiness - 0.025) * 1000) / 1000);
      }
    }
    posture.marketModifier = Math.round(posture.marketModifier * 0.82 * 100) / 100;
    posture.stabilityModifier = Math.round(posture.stabilityModifier * 0.84 * 100) / 100;

    // Decision hysteresis: act when cooldown expires OR when acute winter/grain/siege crisis triggers override
    const acuteCrisis = hasSiege || posture.grainWeeks < 9 || tradeDisruption >= 14;
    const shouldAct = currentDay >= (posture.cooldownUntilDay || 0) || acuteCrisis;

    if (shouldAct) {
      const rulerRel = pol.rulerId && pol.id !== 'garamov_domain' && state.livingRealm
        ? getDirectedRelationship(state, pol.rulerId, 'eldar_garamov')
        : null;
      const eldarTrust = rulerRel ? Math.round(rulerRel.trust ?? 50) : 50;
      const eldarRivalry = rulerRel ? Math.round(rulerRel.rivalry ?? 15) : 15;
      const betrayedByEldar = Boolean(rulerRel?.betrayalMemory?.count > 0);

      const ctx = {
        day: currentDay,
        isWinter,
        isDeepWinter,
        grainWeeks: posture.grainWeeks,
        treasuryReserve: posture.treasuryReserve,
        readiness: posture.readiness,
        avgStability,
        avgMarket,
        tradeDisruption,
        hasSiege,
        legitimacy: polPolit?.legitimacy ?? 72,
        warExhaustion: polPolit?.warExhaustion ?? 15,
        eldarTrust,
        eldarRivalry,
        betrayedByEldar
      };
      const decision = evaluatePolityStrategicDecision(pol.id, posture, ctx, rng);
      const act = decision.selected;
      const targetId = act.targetNodeId || profile.capitalNodeId;
      const spentSM = pol.id === 'garamov_domain' ? 0 : Math.min(posture.treasuryReserve, act.treasuryCost || 0);
      const stateAffected = [];

      // Apply authoritative state mutations
      if (pol.id !== 'garamov_domain') {
        posture.treasuryReserve = Math.max(0, posture.treasuryReserve - spentSM);
        if (spentSM > 0) stateAffected.push(`polity(${pol.id}).treasuryReserve:-${spentSM}SM`);
        if (act.grainDelta) {
          posture.grainWeeks = Math.round(Math.max(3, Math.min(30, posture.grainWeeks + act.grainDelta)) * 100) / 100;
          stateAffected.push(`polity(${pol.id}).grainWeeks:${act.grainDelta > 0 ? '+' : ''}${act.grainDelta}`);
        }
      }
      if (act.readinessDelta) {
        posture.readiness = Math.round(Math.max(0.20, Math.min(1.0, posture.readiness + act.readinessDelta)) * 1000) / 1000;
        stateAffected.push(`polity(${pol.id}).readiness:${act.readinessDelta > 0 ? '+' : ''}${act.readinessDelta}`);
      }
      if (act.marketBoost) {
        posture.marketModifier = Math.round(Math.max(-12, Math.min(14, posture.marketModifier + act.marketBoost * 0.55)) * 100) / 100;
        stateAffected.push(`polity(${pol.id}).marketModifier:${posture.marketModifier}`);
      }
      if (act.stabilityDelta) {
        posture.stabilityModifier = Math.round(Math.max(-10, Math.min(12, posture.stabilityModifier + act.stabilityDelta * 0.5)) * 100) / 100;
        posture.stability = Math.max(18, Math.min(98, Math.round(avgStability + posture.stabilityModifier)));
        stateAffected.push(`polity(${pol.id}).stability:${posture.stability}`);
      }
      if (act.diplomaticDelta) {
        posture.diplomaticLeverage = Math.max(15, Math.min(95, Math.round(posture.diplomaticLeverage + act.diplomaticDelta)));
        stateAffected.push(`polity(${pol.id}).diplomaticLeverage:${posture.diplomaticLeverage}`);
      }
      if (polPolit && act.legitimacyDelta) {
        polPolit.legitimacy = Math.max(20, Math.min(96, Math.round((polPolit.legitimacy ?? 72) + act.legitimacyDelta)));
        stateAffected.push(`polityPolitics(${pol.id}).legitimacy:${polPolit.legitimacy}`);
      }

      // Cross-system regional propagation: bounded stability & market access adjustments in the acting polity's regions
      const ownedRegionIds = regionIdsByPolity[pol.id] || [];
      if (we && ownedRegionIds.length > 0 && (act.stabilityDelta || act.marketBoost)) {
        const regStabStep = act.stabilityDelta ? Math.max(-3, Math.min(3, Math.round(act.stabilityDelta * 0.4))) : 0;
        const regMktStep = act.marketBoost ? Math.max(-3, Math.min(4, Math.round(act.marketBoost * 0.35))) : 0;
        for (let ri = 0; ri < ownedRegionIds.length; ri++) {
          const rid = ownedRegionIds[ri];
          if (regStabStep && we.regionalStability && Number.isFinite(we.regionalStability[rid])) {
            we.regionalStability[rid] = Math.max(15, Math.min(98, Math.round(we.regionalStability[rid] + regStabStep)));
          }
          if (regMktStep && we.regionalMarketAccess && Number.isFinite(we.regionalMarketAccess[rid])) {
            we.regionalMarketAccess[rid] = Math.max(15, Math.min(98, Math.round(we.regionalMarketAccess[rid] + regMktStep)));
          }
        }
        if (regStabStep) stateAffected.push(`worldExpansion.regionalStability(${pol.id}):${regStabStep > 0 ? '+' : ''}${regStabStep}`);
        if (regMktStep) stateAffected.push(`worldExpansion.regionalMarketAccess(${pol.id}):${regMktStep > 0 ? '+' : ''}${regMktStep}`);
      }

      // Phase 7.4: Reactive Grand-Strategy War Mobilization & Recapture Targeting
      const lrWars = Array.isArray(state.livingRealm?.activeWars) ? state.livingRealm.activeWars : [];
      const combinedWars = lrWars.length > 0 ? lrWars : (state.wars || []);
      const activeWarsForPol = combinedWars.filter(w => {
        if (!w || (w.status && w.status !== 'active')) return false;
        if (Array.isArray(w.attackers) && Array.isArray(w.defenders)) {
          return w.attackers.includes(pol.id) || w.defenders.includes(pol.id);
        }
        return w.attackerPolityId === pol.id || w.defenderPolityId === pol.id;
      });
      if (activeWarsForPol.length > 0 && pol.id !== 'garamov_domain') {
        posture.readiness = Math.min(1.0, Math.round((posture.readiness + 0.04) * 1000) / 1000);
        const enemyPolityIds = new Set();
        for (const w of activeWarsForPol) {
          if (Array.isArray(w.attackers) && Array.isArray(w.defenders)) {
            const enemies = w.attackers.includes(pol.id) ? w.defenders : w.attackers;
            for (const eid of enemies) enemyPolityIds.add(eid);
          } else {
            const eid = w.attackerPolityId === pol.id ? w.defenderPolityId : w.attackerPolityId;
            if (eid) enemyPolityIds.add(eid);
          }
        }
        const lrSeats = state.livingRealm?.settlementStates;
        const useLrSeats = lrSeats && Object.keys(lrSeats).length > 0;
        const seatEntries = useLrSeats
          ? Object.entries(lrSeats).map(([id, r]) => ({
              id,
              ownerId: r?.ownerPolityId,
              occupierId: r?.occupation?.occupierPolityId || null
            }))
          : Object.values(state.territorialControl?.settlements || {}).map(r => ({
              id: r?.id,
              ownerId: r?.sovereignPolityId,
              occupierId: r?.occupierPolityId || null
            }));
        // Prioritize recapturing own occupied settlements first, then contesting enemy frontier holdings
        const recaptureSeat = seatEntries.find(r => r && r.ownerId === pol.id && r.occupierId && enemyPolityIds.has(r.occupierId));
        const enemyTargetSeat = recaptureSeat || seatEntries.find(r => r && enemyPolityIds.has(r.ownerId) && !r.occupierId);
        if (enemyTargetSeat) {
          const army = (state.parties || []).find(pt => pt.polityId === pol.id && pt.archetype === 'army');
          const targetSeatId = enemyTargetSeat.id;
          if (army && targetSeatId && army.targetNodeId !== targetSeatId) {
            const plan = graph?.findPath?.(army.currentNodeId || army.locationId, targetSeatId, {
              polityId: pol.id,
              forceViolation: true
            });
            if (plan?.path?.length) {
              army.targetNodeId = targetSeatId;
              army.route = plan.path;
              army.routeIndex = 0;
              army.edgeProgressKm = 0;
              stateAffected.push(`warMobilization(${pol.id})->${targetSeatId}`);
            }
          }
        }
      }

      // Phase 7.4: Regional Unrest >= 85 (Stability <= 15) spawns bounded regional insurgent band (cap 3 active)
      if (avgStability <= 15 && Array.isArray(state.parties)) {
        const activeRebels = state.parties.filter(pt => pt.archetype === 'rebel_band');
        const hasPolRebel = activeRebels.some(pt => pt.originPolityId === pol.id);
        if (!hasPolRebel && activeRebels.length < 3) {
          const capNode = graph?.getNode?.(profile.capitalNodeId);
          if (capNode) {
            const lrSeats = state.livingRealm?.settlementStates || {};
            const targetSeat = Object.values(lrSeats)
              .filter(st => st && st.ownerPolityId === pol.id && st.id !== capNode.id && st.id !== 'blackthorne_keep')
              .sort((a, b) => (b.unrest || 0) - (a.unrest || 0))[0];
            const rebelPlan = (targetSeat && graph?.findPath)
              ? graph.findPath(capNode.id, targetSeat.id, { polityId: 'hollow_crown', forceViolation: true })
              : null;
            const rebelRoute = rebelPlan?.path?.length > 1 ? rebelPlan.path : [capNode.id];
            state.parties.push({
              id: `rebel_${pol.id}_d${currentDay}`,
              name: `${pol.shortName || pol.name} Tax Insurgents`,
              archetype: 'rebel_band',
              polityId: 'hollow_crown',
              originPolityId: pol.id,
              color: '#cf4e4e',
              strength: 180 + Math.round((20 - avgStability) * 14),
              speedKmDay: 22,
              x: capNode.x + 28,
              y: capNode.y - 20,
              currentNodeId: capNode.id,
              locationId: capNode.id,
              targetNodeId: rebelRoute[rebelRoute.length - 1],
              route: rebelRoute,
              routeIndex: 0,
              edgeProgressKm: 0,
              inSupply: true,
              alertRaised: false
            });
            stateAffected.push(`rebellionSpawned(${pol.id})`);
          }
        }
      }

      const cdDays = Math.max(2, act.cooldownDays || 4);
      posture.activeActionId = act.id;
      posture.lastAction = act.label;
      posture.lastActionDay = currentDay;
      posture.lastActionTarget = targetId;
      posture.cooldownUntilDay = currentDay + (acuteCrisis ? Math.min(2, cdDays) : cdDays);
      posture.actionCooldowns[act.id] = currentDay + cdDays;
      posture.actionCount = (posture.actionCount || 0) + 1;

      const stateChanges = {
        grainWeeks: posture.grainWeeks,
        readiness: posture.readiness,
        treasuryReserve: posture.treasuryReserve,
        marketModifier: posture.marketModifier,
        stabilityModifier: posture.stabilityModifier
      };
      const motivatingConditions = [
        isDeepWinter ? 'deep_winter_pressure' : (isWinter ? 'winter_season' : 'autumn_preparation'),
        ctx.grainWeeks < 12 ? `low_grain_reserves:${ctx.grainWeeks}w` : null,
        tradeDisruption > 0 ? `trade_disruption:${tradeDisruption}` : null,
        hasSiege ? 'active_siege_emergency' : null,
        avgStability < 65 ? `low_regional_stability:${Math.round(avgStability)}` : null,
        betrayedByEldar ? 'eldar_oath_breach_strain' : (eldarRivalry >= 55 ? `high_rivalry_eldar:${eldarRivalry}` : null)
      ].filter(Boolean);

      const outcomeSummary = `${pol.shortName || pol.name} executed ${act.label} (readiness ${Math.round(posture.readiness * 100)}%, grain ${posture.grainWeeks}w).`;
      posture.lastOutcome = outcomeSummary;

      // Workstream D: Propagate significant great-power decisions into Causal DAG & Epistemic Courier Layer
      let causalEventId = null;
      let epistemicQueued = false;
      if (act.significant && state.livingRealm && !decision.fallback) {
        const targetNode = graph?.getNode?.(targetId);
        const targetLabel = targetNode?.name || targetId;
        const parentEv = findEligibleCausalParent(state, {
          entities: [pol.id, targetId, pol.rulerId].filter(Boolean),
          maxAgeDays: 30
        });
        const ev = appendCausalEvent(state, graph, {
          type: 'POLITY_STRATEGIC_ACTION',
          title: `${pol.shortName || pol.name}: ${act.label}`,
          summary: `${pol.name} committed ${spentSM.toLocaleString('en-US')} SM at ${targetLabel} (${act.category}). Grain reserve ${posture.grainWeeks}w; readiness ${Math.round(posture.readiness * 100)}%.`,
          causeEventId: parentEv?.id || null,
          primaryEntityId: pol.id,
          affectedEntities: [pol.id, targetId, ...(pol.rulerId ? [pol.rulerId] : [])],
          affectedDomains: ['politics', act.category === 'military' ? 'military' : 'economy'],
          stateMutations: stateAffected.slice(0, 6),
          cooldownKey: `polity_act_${pol.id}_${act.id}`
        });
        if (ev?.id) {
          causalEventId = ev.id;
          queueEpistemicEvent(state, graph, {
            eventId: ev.id,
            summary: `${pol.name} enacted "${act.label}" around ${targetLabel}.`,
            originNodeId: targetId,
            source: `${pol.shortName || pol.name} Chancery Dispatch`,
            kind: 'fact',
            confidence: 0.88,
            tags: ['geopolitics', pol.id, act.category]
          });
          epistemicQueued = true;
          if (!state.worldEvents) state.worldEvents = [];
          state.worldEvents.unshift({
            id: `wev_d${currentDay}_${pol.id}_${posture.actionCount}`,
            title: ev.title,
            summary: ev.summary,
            originNodeId: targetId,
            polityId: pol.id,
            actionId: act.id,
            reliability: 'VERIFIED_DOCUMENT',
            timestampHour: state.meta?.totalHoursElapsed || 0
          });
          if (state.worldEvents.length > 40) state.worldEvents.length = 40;
          events.push(ev.title);
        }
      }

      const provenance = {
        actorId: pol.rulerId || pol.id,
        polityId: pol.id,
        decisionId: act.id,
        label: act.label,
        category: act.category,
        motivatingConditions,
        resourcesConsumed: { treasurySM: spentSM },
        stateAffected,
        consequences: outcomeSummary,
        executedDay: currentDay,
        executedHour: state.meta?.totalHoursElapsed || 0,
        causalEventId,
        epistemicDelivery: epistemicQueued ? 'courier_queued' : 'local_only'
      };
      posture.lastProvenance = provenance;

      state.politics.polityActionLog.unshift({
        id: `pact_d${currentDay}_${pol.id}_${posture.actionCount}`,
        day: currentDay,
        polityId: pol.id,
        actorId: pol.rulerId || pol.id,
        actionId: act.id,
        label: act.label,
        category: act.category,
        targetId,
        utilityScore: decision.utility,
        preconditions: {
          isWinter,
          grainWeeksBefore: ctx.grainWeeks,
          tradeDisruption,
          hasSiege,
          eldarTrust,
          eldarRivalry,
          fallback: decision.fallback
        },
        motivatingConditions,
        resourcesConsumed: { treasurySM: spentSM },
        stateAffected,
        stateChanges,
        causalEventId,
        provenance,
        outcome: outcomeSummary
      });
      if (state.politics.polityActionLog.length > 90) {
        state.politics.polityActionLog.length = 90;
      }
    }

    state.politics.factionPostures[pol.id] = posture;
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

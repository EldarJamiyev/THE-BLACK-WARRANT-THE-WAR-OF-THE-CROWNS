/**
 * Stage B (v3.0): Weighted Route Graph, Cubic Bezier Road/River Geometry & A* Pathfinding
 *
 * Models all canonical corridors (Northern Crown Corridor, Ashen Southern Supply Road,
 * Avarran Passchain, Skeld Sea Lanes, Blackfen Causeway, and the 8 active Domain roads +
 * sealed Widow's Notch Track) with curved cubic Bezier waypoints so roads, rivers,
 * caravans, and 55 km/day couriers never move along ruler-straight lines.
 * Enforces Closed-Frontier Law (outsiders require Eldar's express permit to cross Frostgate
 * or Greybridge) and seasonal winter/mud movement weights.
 */

import { CANON_SETTLEMENTS, resolveLocationId } from './canon-data.js';
import { GAZETTEER_ROUTES } from './world-gazetteer.js';

export const ROUTE_EDGES = GAZETTEER_ROUTES;

/**
 * Compute organic cubic Bezier control points (cp1, cp2) between two settlement nodes
 * so roads, mountain passes, sea lanes, and river barge corridors follow terrain contours.
 */
export function computeCurvedEdgeControlPoints(a, b, edge = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const bend = edge.curveBend ?? 0.18;
  const offset = len * bend;

  // S-curve / natural contour inflections
  const cp1 = {
    x: a.x + dx * 0.33 + nx * offset,
    y: a.y + dy * 0.33 + ny * offset
  };
  const cp2 = {
    x: a.x + dx * 0.67 + nx * offset * 0.55,
    y: a.y + dy * 0.67 + ny * offset * 0.55
  };
  return { cp1, cp2 };
}

/**
 * Sample a point along the curved cubic Bezier route edge at parameter t in [0..1].
 */
export function sampleEdgeCurve(a, b, edge, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const { cp1, cp2 } = computeCurvedEdgeControlPoints(a, b, edge);
  const u = 1 - clamped;
  const tt = clamped * clamped;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * clamped;

  return {
    x: uuu * a.x + 3 * uu * clamped * cp1.x + 3 * u * tt * cp2.x + ttt * b.x,
    y: uuu * a.y + 3 * uu * clamped * cp1.y + 3 * u * tt * cp2.y + ttt * b.y
  };
}

export class ProvinceGraph {
  constructor() {
    this.nodes = new Map();
    this.adj = new Map();
    for (const s of CANON_SETTLEMENTS) {
      this.nodes.set(s.id, s);
      this.adj.set(s.id, []);
    }
    for (const e of ROUTE_EDGES) {
      if (!this.adj.has(e.from) || !this.adj.has(e.to)) continue;
      this.adj.get(e.from).push({ ...e, target: e.to });
      this.adj.get(e.to).push({
        ...e,
        from: e.to,
        to: e.from,
        target: e.from,
        curveBend: -(e.curveBend ?? 0.18)
      });
    }
  }

  getNode(id) {
    const rid = resolveLocationId(id);
    return this.nodes.get(rid) || null;
  }

  getNeighbors(id) {
    const rid = resolveLocationId(id);
    return this.adj.get(rid) || [];
  }

  getCurvedControlPoints(fromId, toId) {
    const a = this.getNode(fromId);
    const b = this.getNode(toId);
    if (!a || !b) return null;
    const edge = this.getNeighbors(a.id).find(e => e.target === b.id) || {};
    return computeCurvedEdgeControlPoints(a, b, edge);
  }

  sampleRoutePosition(fromId, toId, t) {
    const a = this.getNode(fromId);
    const b = this.getNode(toId);
    if (!a || !b) return { x: 0, y: 0 };
    const edge = this.getNeighbors(a.id).find(e => e.target === b.id) || {};
    return sampleEdgeCurve(a, b, edge, t);
  }

  /**
   * Weighted A* pathfinding across the continental route graph.
   * Respects Closed-Frontier Law unless the party is House Garamov, holds a valid Entry Permit,
   * or explicitly chooses unlawful incursion (`forceViolation: true`).
   */
  findPath(rawStartId, rawGoalId, options = {}) {
    const startId = resolveLocationId(rawStartId);
    const goalId = resolveLocationId(rawGoalId);
    const {
      polityId = 'garamov_domain',
      hasDomainPermit = false,
      forceViolation = false,
      isWinter = false,
      blockedNodes = new Set()
    } = options;

    if (!this.nodes.has(startId) || !this.nodes.has(goalId)) return null;
    if (startId === goalId) return { path: [startId], totalKm: 0, effectiveCost: 0, violatesClosedFrontier: false };

    const canEnterDomain = polityId === 'garamov_domain' || hasDomainPermit || forceViolation;
    const goal = this.nodes.get(goalId);

    const open = new Set([startId]);
    const cameFrom = new Map();
    const gScore = new Map([[startId, 0]]);
    const kmScore = new Map([[startId, 0]]);
    const fScore = new Map([[startId, this.heuristic(this.nodes.get(startId), goal)]]);
    const violatedMap = new Map([[startId, false]]);

    while (open.size > 0) {
      let current = null;
      let lowest = Infinity;
      for (const id of open) {
        const f = fScore.get(id) ?? Infinity;
        if (f < lowest) {
          lowest = f;
          current = id;
        }
      }
      if (!current) break;
      if (current === goalId) {
        const path = [];
        let cursor = current;
        while (cursor) {
          path.unshift(cursor);
          cursor = cameFrom.get(cursor);
        }
        return {
          path,
          totalKm: kmScore.get(goalId),
          effectiveCost: gScore.get(goalId),
          violatesClosedFrontier: !!violatedMap.get(goalId)
        };
      }

      open.delete(current);
      const currNode = this.nodes.get(current);

      for (const edge of this.getNeighbors(current)) {
        const nextId = edge.target;
        if (edge.sealed) continue; // Condemned Widow's Notch Track is permanently sealed
        if (blockedNodes.has(nextId) && nextId !== goalId) continue;

        const nextNode = this.nodes.get(nextId);
        const crossingIntoDomain = !currNode.isDomainInterior && !!nextNode.isDomainInterior;

        if (crossingIntoDomain && !canEnterDomain) {
          continue; // Closed-Frontier Law blocks unauthorized transit!
        }

        const unlawfulStep = crossingIntoDomain && polityId !== 'garamov_domain' && !hasDomainPermit;
        const seasonMult = isWinter ? (edge.winterPenalty || 1.4) : 1.0;
        const tierMult = edge.tier === 'imperial' ? 0.9 : edge.tier === 'mountain' ? 1.35 : 1.0;
        const stepCost = edge.distanceKm * seasonMult * tierMult + (unlawfulStep ? 250 : 0);

        const tentativeG = (gScore.get(current) ?? Infinity) + stepCost;
        if (tentativeG < (gScore.get(nextId) ?? Infinity)) {
          cameFrom.set(nextId, current);
          gScore.set(nextId, tentativeG);
          kmScore.set(nextId, (kmScore.get(current) ?? 0) + edge.distanceKm);
          violatedMap.set(nextId, Boolean(violatedMap.get(current) || unlawfulStep));
          fScore.set(nextId, tentativeG + this.heuristic(nextNode, goal));
          open.add(nextId);
        }
      }
    }

    return null;
  }

  heuristic(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y) * 0.14;
  }

  /**
   * Encirclement check: determines whether a settlement or army node retains an unblocked
   * supply line back to a friendly supply depot/capital on the overland route graph.
   */
  hasSupplyConnection(nodeId, supplySources, hostileOccupiedNodes = new Set()) {
    if (supplySources.includes(nodeId)) return true;
    const visited = new Set([nodeId]);
    const queue = [nodeId];
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const edge of this.getNeighbors(curr)) {
        if (edge.sealed) continue;
        const next = edge.target;
        if (visited.has(next)) continue;
        if (hostileOccupiedNodes.has(next)) continue;
        if (supplySources.includes(next)) return true;
        visited.add(next);
        queue.push(next);
      }
    }
    return false;
  }
}

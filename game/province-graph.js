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

import { CANON_SETTLEMENTS } from './canon-data.js';

export const ROUTE_EDGES = [
  // Garamov Domain internal surveyed network (8 active roads = 488 km + 1 condemned 19 km track)
  { from: 'blackthorne_keep', to: 'frostgate', distanceKm: 112, roadName: 'Rimegate Road', tier: 'paved', domainCrossing: false, winterPenalty: 1.45, curveBend: 0.18 },
  { from: 'blackthorne_keep', to: 'ironvein', distanceKm: 74, roadName: 'Iron Road', tier: 'paved', domainCrossing: false, winterPenalty: 1.55, curveBend: -0.22 },
  { from: 'blackthorne_keep', to: 'grimwater', distanceKm: 49, roadName: 'Grimwater Causeway', tier: 'paved', domainCrossing: false, winterPenalty: 1.35, curveBend: 0.16 },
  { from: 'blackthorne_keep', to: 'greybridge', distanceKm: 61, roadName: 'Greybridge Road', tier: 'paved', domainCrossing: false, winterPenalty: 1.45, curveBend: -0.19 },
  { from: 'blackthorne_keep', to: 'rimewatch_fort', distanceKm: 65, roadName: "High Shepherd's Way & Black Stair", tier: 'mountain', domainCrossing: false, winterPenalty: 2.6, curveBend: 0.28 },
  { from: 'greybridge', to: 'ironvein', distanceKm: 83, roadName: 'Crowglass Track', tier: 'track', domainCrossing: false, winterPenalty: 1.75, curveBend: -0.24 },
  { from: 'grimwater', to: 'frostgate', distanceKm: 44, roadName: 'Chain of Lanterns Road', tier: 'road', domainCrossing: false, winterPenalty: 1.4, curveBend: 0.2 },
  { from: 'rimewatch_fort', to: 'widows_notch', distanceKm: 19, roadName: "Widow's Notch Track (Condemned)", tier: 'condemned', sealed: true, winterPenalty: 4.0, curveBend: -0.3 },

  // Controlled Frontier Crossings (Closed-Frontier Law applies!)
  { from: 'rimegard', to: 'rimewatch_fort', distanceKm: 168, roadName: 'Northern Rim Approach', tier: 'mountain', domainCrossing: true, winterPenalty: 2.3, curveBend: 0.22 },
  { from: 'rimegard', to: 'greybridge', distanceKm: 148, roadName: 'Western Garam Approach', tier: 'road', domainCrossing: true, winterPenalty: 1.6, curveBend: -0.18 },
  { from: 'frostgate', to: 'valedorn_city', distanceKm: 210, roadName: 'Northern Crown Corridor', tier: 'imperial', domainCrossing: true, winterPenalty: 1.25, curveBend: 0.16 },
  { from: 'frostgate', to: 'ironvale', distanceKm: 195, roadName: 'Southern Ore Road', tier: 'road', domainCrossing: true, winterPenalty: 1.35, curveBend: -0.21 },

  // Northern Crown Corridor & Valedorn Crownlands
  { from: 'rimegard', to: 'the_monolith', distanceKm: 260, roadName: 'Northern Crown Frontier Road', tier: 'road', winterPenalty: 2.1, curveBend: -0.17 },
  { from: 'rimegard', to: 'falcrest', distanceKm: 295, roadName: 'Garam–Avarran Highland Road', tier: 'mountain', winterPenalty: 2.0, curveBend: 0.24 },
  { from: 'valedorn_city', to: 'blackfen', distanceKm: 120, roadName: 'Northern Crown Corridor', tier: 'imperial', winterPenalty: 1.2, curveBend: -0.15 },
  { from: 'blackfen', to: 'goldmere', distanceKm: 155, roadName: 'Blackfen Causeway & Granary Road', tier: 'imperial', tollOwner: 'blackfen', winterPenalty: 1.25, curveBend: 0.19 },
  { from: 'valedorn_city', to: 'lumenhold', distanceKm: 245, roadName: 'Pilgrim Highway', tier: 'imperial', winterPenalty: 1.1, curveBend: 0.14 },
  { from: 'valedorn_city', to: 'ironvale', distanceKm: 185, roadName: 'Foundry Post Road', tier: 'road', winterPenalty: 1.25, curveBend: -0.18 },
  { from: 'valedorn_city', to: 'silvercross', distanceKm: 330, roadName: 'Veyrmark Charter Road', tier: 'imperial', winterPenalty: 1.15, curveBend: 0.17 },

  // Ashen Southern Supply Road (Aurevannis capital)
  { from: 'aurevannis', to: 'ironvale', distanceKm: 215, roadName: 'Ashen Southern Supply Road', tier: 'imperial', winterPenalty: 1.15, curveBend: 0.18 },
  { from: 'ironvale', to: 'blackfen', distanceKm: 190, roadName: 'Ashen Southern Supply Road', tier: 'imperial', tollOwner: 'blackfen', winterPenalty: 1.25, curveBend: -0.16 },
  { from: 'aurevannis', to: 'falcrest', distanceKm: 230, roadName: 'Avarran Passchain South', tier: 'mountain', winterPenalty: 1.9, curveBend: -0.25 },
  { from: 'aurevannis', to: 'thornhall', distanceKm: 410, roadName: 'Southern Border Track', tier: 'road', winterPenalty: 1.2, curveBend: 0.21 },

  // Avarran Passchain & Skeld Sea Lanes
  { from: 'falcrest', to: 'valedorn_city', distanceKm: 340, roadName: 'Avarran Passchain', tier: 'mountain', winterPenalty: 2.1, curveBend: 0.23 },
  { from: 'falcrest', to: 'krakens_reach', distanceKm: 240, roadName: 'Salt Road & Harbour Approach', tier: 'sea', winterPenalty: 1.5, curveBend: -0.28 },
  { from: 'rimegard', to: 'krakens_reach', distanceKm: 310, roadName: 'Grey Sea Coastal Lane', tier: 'sea', winterPenalty: 1.7, curveBend: 0.32 },

  // Eastern Steppe, Ordel River, Thornwald & Ancient East
  { from: 'the_monolith', to: 'ordu_tengir', distanceKm: 520, roadName: 'Steppe Northern Caravan Track', tier: 'steppe', winterPenalty: 1.6, curveBend: -0.19 },
  { from: 'silvercross', to: 'ordu_tengir', distanceKm: 295, roadName: 'Sun-Dial Caravan Road', tier: 'steppe', winterPenalty: 1.35, curveBend: 0.17 },
  { from: 'lumenhold', to: 'silvercross', distanceKm: 165, roadName: 'Silvercross Way', tier: 'road', winterPenalty: 1.15, curveBend: -0.14 },
  { from: 'silvercross', to: 'tiravel', distanceKm: 185, roadName: 'Ordel River Road', tier: 'imperial', winterPenalty: 1.1, curveBend: 0.16 },
  { from: 'goldmere', to: 'tiravel', distanceKm: 270, roadName: 'Ordel Grain Barge Corridor', tier: 'river', winterPenalty: 1.15, curveBend: -0.22 },
  { from: 'goldmere', to: 'thornhall', distanceKm: 165, roadName: 'Thornwald Guest Way', tier: 'forest', winterPenalty: 1.3, curveBend: 0.18 },
  { from: 'blackfen', to: 'thornhall', distanceKm: 225, roadName: 'Blackfen–Thornwald Road', tier: 'forest', winterPenalty: 1.35, curveBend: -0.2 },
  { from: 'tiravel', to: 'thornhall', distanceKm: 310, roadName: 'Eastern Timber Road', tier: 'forest', winterPenalty: 1.3, curveBend: 0.19 },
  { from: 'tiravel', to: 'elyrath_ruins', distanceKm: 280, roadName: 'Old First-Empire Causeway', tier: 'track', winterPenalty: 1.5, curveBend: -0.18 },
  { from: 'elyrath_ruins', to: 'hollow_crown_citadel', distanceKm: 235, roadName: 'Ashen Wastes Approach', tier: 'mountain', winterPenalty: 1.85, curveBend: 0.25 }
];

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
    return this.nodes.get(id) || null;
  }

  getNeighbors(id) {
    return this.adj.get(id) || [];
  }

  getCurvedControlPoints(fromId, toId) {
    const a = this.getNode(fromId);
    const b = this.getNode(toId);
    if (!a || !b) return null;
    const edge = this.getNeighbors(fromId).find(e => e.target === toId) || {};
    return computeCurvedEdgeControlPoints(a, b, edge);
  }

  sampleRoutePosition(fromId, toId, t) {
    const a = this.getNode(fromId);
    const b = this.getNode(toId);
    if (!a || !b) return { x: 0, y: 0 };
    const edge = this.getNeighbors(fromId).find(e => e.target === toId) || {};
    return sampleEdgeCurve(a, b, edge, t);
  }

  /**
   * Weighted A* pathfinding across the continental route graph.
   * Respects Closed-Frontier Law unless the party is House Garamov, holds a valid Entry Permit,
   * or explicitly chooses unlawful incursion (`forceViolation: true`).
   */
  findPath(startId, goalId, options = {}) {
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

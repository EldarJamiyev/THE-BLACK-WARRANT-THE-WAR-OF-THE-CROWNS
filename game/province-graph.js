/**
 * Stage B (v3.5): Expanded Continental Route Graph, Binary Min-Heap A* & Realistic Movement
 *
 * Indexes all ~1,080 navigable strategic locations (120 Canonical Settlements + ~960 Deterministic
 * Generated Strategic Sites) and ~1,800+ validated road, mountain, river, and maritime corridors.
 *
 * Key guarantees:
 *   - Binary Min-Heap A* priority queue (O((V + E) log V)) — no linear open-set scan
 *   - Index-head BFS cursor in `hasSupplyConnection()` — no O(n) `Array.shift()`
 *   - Mathematically calibrated admissible & consistent heuristic derived from edge km/px ratios
 *   - Enforces Closed-Frontier Law (outsiders require Eldar's express permit or explicit unlawful incursion)
 *   - Supports winter/mud/blizzard conditions, road damage, congestion, blockades, and party archetypes
 */

import { CANON_SETTLEMENTS, resolveLocationId } from './canon-data.js';
import { GAZETTEER_ROUTES, GAZETTEER_LOCATION_FEATURES, GAZETTEER_ROUTE_NETWORKS } from './world-gazetteer.js';
import { getDefaultExpandedWorld, buildExpandedWorldRegistry } from './world-expansion.js';
import { sampleWorldElevation } from './world-scale-manifest.js';

export const ROUTE_EDGES = GAZETTEER_ROUTES;

export const PARTY_MARCH_PROFILES = Object.freeze({
  courier: {
    id: 'courier',
    label: 'Mounted Courier',
    baseKmPerDay: 55,
    winterMult: 1.25,
    mudMult: 1.12,
    mountainMult: 1.22,
    seaMult: 0.85,
    riverMult: 0.95
  },
  vanguard_420: {
    id: 'vanguard_420',
    label: '420-Person Vanguard',
    baseKmPerDay: 30,
    winterMult: 1.38,
    mudMult: 1.24,
    mountainMult: 1.35,
    seaMult: 0.95,
    riverMult: 1.0
  },
  field_800: {
    id: 'field_800',
    label: '800-Person Field Force',
    baseKmPerDay: 22,
    winterMult: 1.48,
    mudMult: 1.32,
    mountainMult: 1.45,
    seaMult: 1.0,
    riverMult: 1.05
  },
  imperial_column: {
    id: 'imperial_column',
    label: 'Imperial Column',
    baseKmPerDay: 14,
    winterMult: 1.65,
    mudMult: 1.45,
    mountainMult: 1.60,
    seaMult: 1.05,
    riverMult: 1.05
  },
  caravan: {
    id: 'caravan',
    label: 'Supply Caravan',
    baseKmPerDay: 18,
    winterMult: 1.55,
    mudMult: 1.38,
    mountainMult: 1.50,
    seaMult: 0.78,
    riverMult: 0.72
  }
});

/**
 * Lightweight Binary Min-Heap keyed by numeric priority (`f` score) for O(log V) A* extraction.
 */
class MinHeap {
  constructor() {
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  push(id, priority) {
    const node = { id, priority };
    this.items.push(node);
    this._siftUp(this.items.length - 1);
  }

  pop() {
    const arr = this.items;
    if (arr.length === 0) return null;
    const top = arr[0];
    const last = arr.pop();
    if (arr.length > 0) {
      arr[0] = last;
      this._siftDown(0);
    }
    return top;
  }

  _siftUp(idx) {
    const arr = this.items;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (arr[idx].priority >= arr[parent].priority) break;
      const tmp = arr[idx];
      arr[idx] = arr[parent];
      arr[parent] = tmp;
      idx = parent;
    }
  }

  _siftDown(idx) {
    const arr = this.items;
    const len = arr.length;
    while (true) {
      let smallest = idx;
      const left = (idx << 1) + 1;
      const right = left + 1;
      if (left < len && arr[left].priority < arr[smallest].priority) smallest = left;
      if (right < len && arr[right].priority < arr[smallest].priority) smallest = right;
      if (smallest === idx) break;
      const tmp = arr[idx];
      arr[idx] = arr[smallest];
      arr[smallest] = tmp;
      idx = smallest;
    }
  }
}

/**
 * Classify any route edge into the 3-tier EU5 progressive road hierarchy:
 *   - 'trunk'    (Tier 1): 190 Canonical Trunk Roads / Imperial Highways / Maritime Corridors (L1–L4)
 *   - 'regional' (Tier 2): Regional County Roads connecting canonical anchors or major towns/forts/ports (L2.5–L4)
 *   - 'local'    (Tier 3): Local Parish Tracks between minor villages, mines, outposts, and depots (L3.5–L4)
 */
export function classifyRoadHierarchyTier(edge = {}, nodeA = null, nodeB = null) {
  if (edge.roadHierarchy === 'trunk' || edge.roadHierarchy === 'regional' || edge.roadHierarchy === 'local') {
    return edge.roadHierarchy;
  }
  if (edge.isCanonical !== false && !String(edge.id || '').startsWith('gen_edge_')) {
    return 'trunk';
  }
  const majorSiteTiers = new Set(['town', 'fort', 'port', 'depot', 'capital', 'city', 'stronghold']);
  if (
    nodeA?.isCanonical || nodeB?.isCanonical ||
    majorSiteTiers.has(nodeA?.tier) || majorSiteTiers.has(nodeB?.tier) ||
    edge.tier === 'sea' || edge.tier === 'river'
  ) {
    return 'regional';
  }
  return 'local';
}

/**
 * Compute organic cubic Bezier control points (cp1, cp2) between two settlement nodes
 * with highland mountain-contour deflection so alpine roads wind through lower saddles
 * instead of cutting ruler-straight across mountain peaks.
 */
export function computeCurvedEdgeControlPoints(a, b, edge = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const isWater = edge?.tier === 'sea' || edge?.tier === 'river';
  // Phase 4.5 Bezier Clamp: strictly bound land-road perpendicular offset <= 0.14 * chordLength so dense roads never overshoot or loop,
  // while preserving explicit coastal-clearance bends on sea/river routes.
  const maxPerp = isWater ? len * 0.45 : len * 0.14;
  const rawBend = Number.isFinite(Number(edge.curveBend)) ? Number(edge.curveBend) : (isWater ? 0.18 : 0.11);
  const bend = isWater ? rawBend : Math.max(-0.14, Math.min(0.14, rawBend));
  const offset = Math.max(-maxPerp, Math.min(maxPerp, len * bend));

  const cp1 = {
    x: a.x + dx * 0.33 + nx * offset,
    y: a.y + dy * 0.33 + ny * offset
  };
  const cp2 = {
    x: a.x + dx * 0.67 + nx * offset * 0.55,
    y: a.y + dy * 0.67 + ny * offset * 0.55
  };

  // Highland / Mountain Contour Deflection for land roads: nudge control points down-gradient toward saddles
  if (!isWater && len >= 90) {
    const probeStep = Math.min(90, Math.max(28, len * 0.12));
    const maxShift = Math.min(80, maxPerp * 0.65);
    const deflectTowardSaddle = (pt, tFrac) => {
      const eCenter = sampleWorldElevation(pt.x, pt.y);
      if (eCenter < 0.32) return;
      const ePos = sampleWorldElevation(pt.x + nx * probeStep, pt.y + ny * probeStep);
      const eNeg = sampleWorldElevation(pt.x - nx * probeStep, pt.y - ny * probeStep);
      // Never deflect a land road into open ocean
      const canPos = ePos >= 0.025 && ePos < eCenter;
      const canNeg = eNeg >= 0.025 && eNeg < eCenter;
      if (!canPos && !canNeg) return;
      let dir = 0;
      let drop = 0;
      if (canPos && (!canNeg || ePos <= eNeg)) {
        dir = 1;
        drop = eCenter - ePos;
      } else if (canNeg) {
        dir = -1;
        drop = eCenter - eNeg;
      }
      if (dir !== 0 && drop > 0.015) {
        const shift = Math.min(maxShift, probeStep * (0.45 + Math.min(1.0, drop * 3.4)));
        const baseX = a.x + dx * tFrac;
        const baseY = a.y + dy * tFrac;
        const curPerp = (pt.x - baseX) * nx + (pt.y - baseY) * ny;
        const clampedPerp = Math.max(-maxPerp, Math.min(maxPerp, curPerp + dir * shift));
        const candX = baseX + nx * clampedPerp;
        const candY = baseY + ny * clampedPerp;
        if (sampleWorldElevation(candX, candY) >= 0.02) {
          pt.x = candX;
          pt.y = candY;
        }
      }
    };
    deflectTowardSaddle(cp1, 0.33);
    deflectTowardSaddle(cp2, 0.67);
  }

  return { cp1, cp2 };
}

/**
 * Trace an edge path (either smoothed waypoint polyline or cubic Bezier curve) onto a Canvas2D context or Path2D.
 */
export function traceEdgePath(target, a, b, edge = {}) {
  const wps = edge?.waypoints;
  if (Array.isArray(wps) && wps.length > 0) {
    target.moveTo(a.x, a.y);
    if (wps.length === 1) {
      target.quadraticCurveTo(wps[0][0], wps[0][1], b.x, b.y);
      return;
    }
    for (let i = 0; i < wps.length; i++) {
      const curr = wps[i];
      const next = i < wps.length - 1 ? wps[i + 1] : [b.x, b.y];
      if (i < wps.length - 1) {
        const mx = (curr[0] + next[0]) * 0.5;
        const my = (curr[1] + next[1]) * 0.5;
        target.quadraticCurveTo(curr[0], curr[1], mx, my);
      } else {
        target.quadraticCurveTo(curr[0], curr[1], b.x, b.y);
      }
    }
    return;
  }
  const { cp1, cp2 } = computeCurvedEdgeControlPoints(a, b, edge);
  target.moveTo(a.x, a.y);
  target.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, b.x, b.y);
}

/**
 * Sample a point along the curved route edge (or waypoint spline) at parameter t in [0..1].
 */
export function sampleEdgeCurve(a, b, edge, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const wps = edge?.waypoints;
  if (Array.isArray(wps) && wps.length > 0) {
    // Evaluate quadratic chains matching traceEdgePath(target, a, b, edge)
    const segs = [];
    let sx = a.x;
    let sy = a.y;
    for (let i = 0; i < wps.length; i++) {
      const curr = wps[i];
      const next = i < wps.length - 1 ? wps[i + 1] : [b.x, b.y];
      const ex = i < wps.length - 1 ? (curr[0] + next[0]) * 0.5 : b.x;
      const ey = i < wps.length - 1 ? (curr[1] + next[1]) * 0.5 : b.y;
      segs.push({ sx, sy, cx: curr[0], cy: curr[1], ex, ey });
      sx = ex;
      sy = ey;
    }
    const scaled = clamped * segs.length;
    const idx = Math.min(segs.length - 1, Math.floor(scaled));
    const lt = Math.max(0, Math.min(1, scaled - idx));
    const s = segs[idx];
    const it = 1 - lt;
    return {
      x: it * it * s.sx + 2 * it * lt * s.cx + lt * lt * s.ex,
      y: it * it * s.sy + 2 * it * lt * s.cy + lt * lt * s.ey
    };
  }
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

export function edgeKey(a, b) {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export class ProvinceGraph {
  constructor(options = {}) {
    const seed = options.seed ?? null;
    const expanded = options.expandedWorld
      || (seed != null ? buildExpandedWorldRegistry(seed) : getDefaultExpandedWorld());

    this.expandedWorld = expanded;
    this.locationFeatures = GAZETTEER_LOCATION_FEATURES;
    this.routeNetworks = GAZETTEER_ROUTE_NETWORKS;
    this.nodes = new Map();
    this.adj = new Map();
    this.edges = [];
    this.canonicalEdgeCount = 0;
    this.generatedEdgeCount = 0;
    this.dailyPathCache = new Map();
    this._staticDistanceMaps = new Map();

    // 1. Register all 120 Canonical Settlements + ~960 Generated Navigable Strategic Locations
    const navList = expanded?.allNavigableLocations || CANON_SETTLEMENTS;
    for (const s of navList) {
      this.nodes.set(s.id, s);
      this.adj.set(s.id, []);
    }

    // 2. Register all Canonical Corridors + Validated Generated Local/Regional/Maritime Corridors
    const allEdges = expanded?.allRoutes || ROUTE_EDGES;
    let minEffectiveCostPerPx = Infinity;

    for (const e of allEdges) {
      if (!this.adj.has(e.from) || !this.adj.has(e.to)) continue;
      const nodeA = this.nodes.get(e.from);
      const nodeB = this.nodes.get(e.to);
      const isCanon = e.isCanonical !== false;
      const enrichedEdge = {
        ...e,
        isCanonical: isCanon,
        roadCondition: e.roadCondition ?? 100
      };
      this.edges.push(enrichedEdge);
      if (isCanon) this.canonicalEdgeCount++;
      else this.generatedEdgeCount++;

      this.adj.get(e.from).push({ ...enrichedEdge, target: e.to });
      this.adj.get(e.to).push({
        ...enrichedEdge,
        from: e.to,
        to: e.from,
        target: e.from,
        curveBend: -(e.curveBend ?? 0.18),
        waypoints: Array.isArray(e.waypoints) ? [...e.waypoints].reverse() : undefined
      });

      // Calibrate strict lower bound for admissible A* heuristic (never overestimates minimum step cost)
      if (!e.sealed && nodeA && nodeB) {
        const pxDist = Math.hypot(nodeA.x - nodeB.x, nodeA.y - nodeB.y);
        if (pxDist > 1) {
          const minTierMult = e.tier === 'imperial' ? 0.9 : e.tier === 'river' ? 0.92 : e.tier === 'sea' ? 0.92 : 1.0;
          const minCost = e.distanceKm * minTierMult;
          const ratio = minCost / pxDist;
          if (ratio < minEffectiveCostPerPx) {
            minEffectiveCostPerPx = ratio;
          }
        }
      }
    }

    // Admissible & consistent heuristic factor: strictly <= minimum achievable cost per world pixel
    this.admissibleHeuristicFactor = Number.isFinite(minEffectiveCostPerPx)
      ? Math.max(0.01, Math.min(0.14, minEffectiveCostPerPx * 0.95))
      : 0.08;
  }

  getNode(id) {
    if (!id) return null;
    if (this.nodes.has(id)) return this.nodes.get(id);
    const rid = resolveLocationId(id);
    return this.nodes.get(rid) || null;
  }

  getNeighbors(id) {
    if (!id) return [];
    if (this.adj.has(id)) return this.adj.get(id);
    const rid = resolveLocationId(id);
    return this.adj.get(rid) || [];
  }

  getEdge(fromId, toId) {
    const a = this.getNode(fromId);
    const b = this.getNode(toId);
    if (!a || !b) return null;
    return this.getNeighbors(a.id).find(e => e.target === b.id) || null;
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
   * Compute dynamic step cost for traversing `edge` under current season, weather,
   * road damage, congestion, and party archetype.
   */
  computeEdgeStepCost(edge, options = {}) {
    const {
      isWinter = false,
      season = '',
      isBlizzard = false,
      isMudOrFlood = false,
      roadConditions = null,
      congestionMap = null,
      partyArchetype = null
    } = options;

    const winterActive = isWinter || season === 'Winter' || isBlizzard;
    const seasonMult = winterActive
      ? (edge.winterPenalty || 1.4) * (isBlizzard ? 1.25 : 1.0)
      : (isMudOrFlood || season === 'Spring')
        ? (edge.tier === 'river' ? 1.18 : edge.tier === 'imperial' ? 1.06 : 1.16)
        : 1.0;

    const tierMult = edge.tier === 'imperial'
      ? 0.9
      : edge.tier === 'mountain'
        ? 1.35
        : edge.tier === 'river'
          ? 0.92
          : edge.tier === 'sea'
            ? 0.92
            : 1.0;

    // Road condition penalty (100 = pristine, 20 = heavily damaged -> up to 1.65x cost)
    const ek = edgeKey(edge.from, edge.target || edge.to);
    const storedRoadCondition = roadConditions && typeof roadConditions[ek] === 'number'
      ? roadConditions[ek]
      : (edge.roadCondition ?? 100);
    // World expansion stores sparse wear as a 0.65–1.0 fraction; static edge data
    // and older saves may use a 15–100 percentage. Normalize both to one scale.
    const roadConditionPct = storedRoadCondition >= 0 && storedRoadCondition <= 1
      ? storedRoadCondition * 100
      : storedRoadCondition;
    const cond = Number.isFinite(roadConditionPct)
      ? Math.max(15, Math.min(100, roadConditionPct))
      : 100;
    const damageMult = 1.0 + ((100 - cond) / 100) * 0.65;

    // Route congestion penalty if multiple forces crowd a narrow pass/road
    const traffic = congestionMap && typeof congestionMap[ek] === 'number' ? congestionMap[ek] : 0;
    const cap = Math.max(40, edge.supplyCapacityCartsPerDay || 120);
    const congestionMult = traffic > cap ? 1.0 + Math.min(0.6, ((traffic - cap) / cap) * 0.5) : 1.0;

    // Optional party-archetype terrain affinity (always >= 1.0 so heuristic remains admissible)
    let archMult = 1.0;
    const prof = partyArchetype ? PARTY_MARCH_PROFILES[partyArchetype] : null;
    if (prof) {
      if (edge.tier === 'mountain') archMult = Math.max(1.0, prof.mountainMult * 0.85);
      else if (winterActive) archMult = Math.max(1.0, prof.winterMult * 0.88);
    }

    return edge.distanceKm * seasonMult * tierMult * damageMult * congestionMult * archMult;
  }

  /**
   * Weighted Binary Min-Heap A* pathfinding across the expanded ~1,080-node route graph.
   * Respects Closed-Frontier Law unless the party is House Garamov, holds a valid Entry Permit,
   * or explicitly chooses unlawful incursion (`forceViolation: true`).
   */
  findPath(rawStartId, rawGoalId, options = {}) {
    const startId = this.nodes.has(rawStartId) ? rawStartId : resolveLocationId(rawStartId);
    const goalId = this.nodes.has(rawGoalId) ? rawGoalId : resolveLocationId(rawGoalId);
    const {
      polityId = 'garamov_domain',
      hasDomainPermit = false,
      forceViolation = false,
      isWinter = false,
      season = '',
      isBlizzard = false,
      isMudOrFlood = false,
      blockedNodes = new Set(),
      blockedEdges = null,
      blockadedPorts = null,
      roadConditions = null,
      congestionMap = null,
      corridorDamage = null,
      partyArchetype = null,
      allowMountainPassesInBlizzard = true
    } = options;

    if (!this.nodes.has(startId) || !this.nodes.has(goalId)) return null;
    if (startId === goalId) {
      return { path: [startId], totalKm: 0, effectiveCost: 0, estimatedHours: 0, violatesClosedFrontier: false };
    }

    const canEnterDomain = polityId === 'garamov_domain' || hasDomainPermit || forceViolation;
    const goal = this.nodes.get(goalId);
    const startNode = this.nodes.get(startId);

    const hasCorridorDmg = Boolean(corridorDamage && Object.keys(corridorDamage).length > 0);
    const canUseDailyCache = !blockedEdges && !blockadedPorts && !roadConditions && !congestionMap && !hasCorridorDmg && !partyArchetype;
    let cacheKey = '';
    if (canUseDailyCache && this.dailyPathCache) {
      const bSig = blockedNodes && blockedNodes.size
        ? [...blockedNodes].sort().join(',')
        : '';
      cacheKey = `${startId}>${goalId}|${polityId}|${hasDomainPermit ? 1 : 0}|${forceViolation ? 1 : 0}|${isWinter ? 1 : 0}|${season}|${isBlizzard ? 1 : 0}|${isMudOrFlood ? 1 : 0}|${allowMountainPassesInBlizzard ? 1 : 0}|${bSig}`;
      if (this.dailyPathCache.has(cacheKey)) {
        const cached = this.dailyPathCache.get(cacheKey);
        return cached ? { ...cached, path: [...cached.path] } : null;
      }
    }

    const openHeap = new MinHeap();
    const closed = new Set();
    const cameFrom = new Map();
    const gScore = new Map([[startId, 0]]);
    const kmScore = new Map([[startId, 0]]);
    const violatedMap = new Map([[startId, false]]);

    openHeap.push(startId, this.heuristic(startNode, goal));

    while (openHeap.size > 0) {
      const top = openHeap.pop();
      const current = top.id;
      if (closed.has(current)) continue;

      if (current === goalId) {
        const path = [];
        let cursor = current;
        while (cursor) {
          path.push(cursor);
          cursor = cameFrom.get(cursor);
        }
        path.reverse();
        const totalKm = kmScore.get(goalId);
        const effectiveCost = gScore.get(goalId);
        const prof = PARTY_MARCH_PROFILES[partyArchetype] || PARTY_MARCH_PROFILES.vanguard_420;
        const estimatedHours = Math.max(1, Math.round((effectiveCost / Math.max(8, prof.baseKmPerDay)) * 24));
        const result = {
          path,
          totalKm,
          effectiveCost,
          estimatedHours,
          violatesClosedFrontier: !!violatedMap.get(goalId)
        };
        if (cacheKey && this.dailyPathCache) {
          if (this.dailyPathCache.size > 512) this.dailyPathCache.clear();
          this.dailyPathCache.set(cacheKey, { ...result, path: [...path] });
        }
        return result;
      }

      closed.add(current);
      const currNode = this.nodes.get(current);
      const currG = gScore.get(current);
      const currKm = kmScore.get(current);
      const currViolated = !!violatedMap.get(current);
      const neighbors = this.adj.get(current) || [];

      for (let i = 0; i < neighbors.length; i++) {
        const edge = neighbors[i];
        const nextId = edge.target;
        if (closed.has(nextId)) continue;
        if (edge.sealed) continue; // Condemned Widow's Notch Track is permanently sealed
        if (blockedNodes && blockedNodes.has(nextId) && nextId !== goalId) continue;

        if (blockedEdges) {
          const ek = edgeKey(current, nextId);
          if (blockedEdges instanceof Set ? blockedEdges.has(ek) : Boolean(blockedEdges[ek])) continue;
        }
        if (edge.tier === 'sea' && blockadedPorts) {
          const blockedHere = blockadedPorts instanceof Set
            ? (blockadedPorts.has(current) || blockadedPorts.has(nextId))
            : Boolean(blockadedPorts[current] || blockadedPorts[nextId]);
          if (blockedHere) continue;
        }
        if (isBlizzard && !allowMountainPassesInBlizzard && edge.tier === 'mountain') continue;

        const nextNode = this.nodes.get(nextId);
        const crossingIntoDomain = !currNode.isDomainInterior && !!nextNode.isDomainInterior;

        if (crossingIntoDomain && !canEnterDomain) {
          continue; // Closed-Frontier Law blocks unauthorized transit!
        }

        const unlawfulStep = crossingIntoDomain && polityId !== 'garamov_domain' && !hasDomainPermit;
        const nodeDmgSeverity = hasCorridorDmg
          ? Math.max(Number(corridorDamage[current]?.severity || 0), Number(corridorDamage[nextId]?.severity || 0))
          : 0;
        const bridgeDelayCost = nodeDmgSeverity > 0 ? Math.round((nodeDmgSeverity / 100) * edge.distanceKm * 0.9) : 0;
        const stepCost = this.computeEdgeStepCost(edge, {
          isWinter,
          season,
          isBlizzard,
          isMudOrFlood,
          roadConditions,
          congestionMap,
          partyArchetype
        }) + bridgeDelayCost + (unlawfulStep ? 250 : 0);

        const tentativeG = currG + stepCost;
        const prevBestG = gScore.get(nextId);
        if (prevBestG === undefined || tentativeG < prevBestG) {
          cameFrom.set(nextId, current);
          gScore.set(nextId, tentativeG);
          kmScore.set(nextId, currKm + edge.distanceKm);
          violatedMap.set(nextId, Boolean(currViolated || unlawfulStep));
          openHeap.push(nextId, tentativeG + this.heuristic(nextNode, goal));
        }
      }
    }

    if (cacheKey && this.dailyPathCache) {
      if (this.dailyPathCache.size > 512) this.dailyPathCache.clear();
      this.dailyPathCache.set(cacheKey, null);
    }
    return null;
  }

  /**
   * Single-source Dijkstra cached static distance (km) along the exact same
   * minimum-effective-cost route as `findPath(start, goal, { hasDomainPermit: true, forceViolation: true })`.
   * Eliminates repeated per-NPC A* queries during epistemic dispatch broadcasts.
   */
  getStaticDistanceKm(rawStartId, rawGoalId) {
    const startId = this.nodes.has(rawStartId) ? rawStartId : resolveLocationId(rawStartId);
    const goalId = this.nodes.has(rawGoalId) ? rawGoalId : resolveLocationId(rawGoalId);
    if (!this.nodes.has(startId) || !this.nodes.has(goalId)) return null;
    if (startId === goalId) return 0;

    let kmMap = this._staticDistanceMaps.get(startId);
    if (!kmMap) {
      const openHeap = new MinHeap();
      const closed = new Set();
      const gScore = new Map([[startId, 0]]);
      kmMap = new Map([[startId, 0]]);
      openHeap.push(startId, 0);

      while (openHeap.size > 0) {
        const top = openHeap.pop();
        const current = top.id;
        if (closed.has(current)) continue;
        closed.add(current);

        const currG = gScore.get(current);
        const currKm = kmMap.get(current);
        const neighbors = this.adj.get(current) || [];
        for (let i = 0; i < neighbors.length; i++) {
          const edge = neighbors[i];
          if (edge.sealed) continue;
          const nextId = edge.target;
          if (closed.has(nextId)) continue;
          const stepCost = this.computeEdgeStepCost(edge, {});
          const tentativeG = currG + stepCost;
          const prevBestG = gScore.get(nextId);
          if (prevBestG === undefined || tentativeG < prevBestG) {
            gScore.set(nextId, tentativeG);
            kmMap.set(nextId, currKm + edge.distanceKm);
            openHeap.push(nextId, tentativeG);
          }
        }
      }

      if (this._staticDistanceMaps.size >= 128) {
        const oldestKey = this._staticDistanceMaps.keys().next().value;
        this._staticDistanceMaps.delete(oldestKey);
      }
      this._staticDistanceMaps.set(startId, kmMap);
    }

    const totalKm = kmMap.get(goalId);
    return Number.isFinite(totalKm) ? totalKm : null;
  }

  /**
   * Calibrated admissible & consistent Euclidean heuristic.
   * Guaranteed <= minimum achievable effective step cost between `a` and `b`.
   */
  heuristic(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y) * this.admissibleHeuristicFactor;
  }

  /**
   * Encirclement & Supply Reachability Check (O(V + E) index-head BFS — zero Array.shift()).
   * Determines whether a settlement or army node retains an unblocked supply line
   * back to a friendly supply depot/capital on the expanded overland/maritime route graph.
   */
  hasSupplyConnection(rawNodeId, supplySources, hostileOrOptions = new Set(), extraOptions = {}) {
    const nodeId = this.nodes.has(rawNodeId) ? rawNodeId : resolveLocationId(rawNodeId);
    const sourceSet = supplySources instanceof Set
      ? supplySources
      : typeof supplySources === 'string'
        ? new Set([supplySources])
        : new Set(supplySources || []);
    if (sourceSet.has(nodeId)) return true;

    const isSetLike = hostileOrOptions instanceof Set || Array.isArray(hostileOrOptions);
    const options = isSetLike ? (extraOptions || {}) : (hostileOrOptions || {});
    const rawHostiles = isSetLike ? hostileOrOptions : (options.hostileOccupiedNodes || null);
    const hostileOccupiedNodes = rawHostiles instanceof Set
      ? rawHostiles
      : Array.isArray(rawHostiles)
        ? new Set(rawHostiles)
        : null;

    const blockedEdges = options.blockedEdges || null;
    const blockadedPorts = options.blockadedPorts || null;

    const visited = new Set([nodeId]);
    const queue = [nodeId];
    let head = 0;

    while (head < queue.length) {
      const curr = queue[head++];
      const neighbors = this.adj.get(curr) || [];
      for (let i = 0; i < neighbors.length; i++) {
        const edge = neighbors[i];
        if (edge.sealed) continue;
        const next = edge.target;
        if (visited.has(next)) continue;
        if (hostileOccupiedNodes && hostileOccupiedNodes.has(next)) continue;
        if (blockedEdges) {
          const ek = edgeKey(curr, next);
          if (blockedEdges instanceof Set ? blockedEdges.has(ek) : Boolean(blockedEdges[ek])) continue;
        }
        if (edge.tier === 'sea' && blockadedPorts) {
          const b = blockadedPorts instanceof Set
            ? (blockadedPorts.has(curr) || blockadedPorts.has(next))
            : Boolean(blockadedPorts[curr] || blockadedPorts[next]);
          if (b) continue;
        }
        if (sourceSet.has(next)) return true;
        visited.add(next);
        queue.push(next);
      }
    }
    return false;
  }

  clearDailyPathCache() {
    if (this.dailyPathCache) this.dailyPathCache.clear();
  }

  /**
   * Single-pass multi-source BFS returning the Set of all graph nodes with an
   * unblocked supply line to any node in `supplySources` under the given polity/permit rules.
   */
  computeSupplyReachableSet(supplySources, options = {}) {
    const {
      polityId = 'garamov_domain',
      hasDomainPermit = false,
      blockedNodes = null
    } = options;
    const canEnterDomain = polityId === 'garamov_domain' || hasDomainPermit;
    const reachable = new Set();
    const queue = [];

    for (const rawSrc of (supplySources || [])) {
      const src = this.nodes.has(rawSrc) ? rawSrc : resolveLocationId(rawSrc);
      if (!this.nodes.has(src)) continue;
      if (blockedNodes && blockedNodes.has(src)) continue;
      if (!reachable.has(src)) {
        reachable.add(src);
        queue.push(src);
      }
    }

    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      const neighbors = this.adj.get(curr) || [];
      for (let i = 0; i < neighbors.length; i++) {
        const edge = neighbors[i];
        if (edge.sealed) continue;
        const next = edge.target;
        if (reachable.has(next)) continue;
        const nextNode = this.nodes.get(next);
        if (!nextNode) continue;
        const liveSeat = options?.settlementStates?.[next] || options?.state?.livingRealm?.settlementStates?.[next];
        const liveCtrl = liveSeat
          ? (liveSeat.occupation?.occupierPolityId || liveSeat.controllerPolityId || liveSeat.ownerPolityId)
          : nextNode.polityId;
        if (!canEnterDomain && liveCtrl === 'garamov_domain' && nextNode.closedFrontier) continue;
        if (blockedNodes && blockedNodes.has(next)) continue;
        reachable.add(next);
        queue.push(next);
      }
    }
    return reachable;
  }
}

/**
 * Computes an interactive A* march preview from Eldar's active node to a hovered target node.
 */
export function computeHoveredRoutePreview(sim, targetNodeId) {
  if (!sim?.graph || !sim?.state || !targetNodeId) return null;
  const party = sim.state.logistics?.playerParty || {};
  const fromId = party.locationId || party.currentNodeId || 'blackthorne_keep';
  if (fromId === targetNodeId) return null;
  const targetNode = sim.graph.getNode(targetNodeId);
  if (!targetNode) return null;

  const isWinter = /winter|blizzard|freeze/i.test(sim.state.weather?.season || '') || sim.state.weather?.winterActive;
  const res = sim.graph.findPath(fromId, targetNodeId, {
    polityId: 'garamov_domain',
    hasDomainPermit: true,
    isWinter,
    season: sim.state.weather?.season || 'Late Autumn',
    isBlizzard: /blizzard/i.test(sim.state.weather?.activeAlert || ''),
    roadConditions: sim.state.worldExpansion?.roadConditions || sim.state.livingRealm?.roadConditions || null,
    partyArchetype: (sim.state.logistics?.blackBanner?.mobilizedStrength || 200) >= 420 ? 'army' : 'banner'
  });
  if (!res || !Array.isArray(res.path) || res.path.length < 2) return null;

  const estDays = Math.max(0.2, +(res.estimatedHours / 24).toFixed(1));
  const dailyBurn = 8 + ((sim.state.logistics?.blackBanner?.mobilizedStrength || 200) * 0.015);
  const grainCostT = Math.max(1, Math.round(estDays * dailyBurn));
  const bridgeWarning = res.path.some(id => id === 'blackfen' || id === 'greybridge')
    ? 'River chokepoint on route'
    : '';
  const liveSeat = sim.state.livingRealm?.settlementStates?.[targetNodeId]
    || sim.state.livingRealm?.generatedTerritorialOverrides?.[targetNodeId]
    || null;
  const liveControllerId = liveSeat
    ? (liveSeat.occupation?.occupierPolityId || liveSeat.controllerPolityId || liveSeat.ownerPolityId)
    : targetNode.polityId;
  const legalWarning = liveControllerId && liveControllerId !== 'garamov_domain' && !sim.state.politics?.domainPermits?.includes(liveControllerId)
    ? 'Foreign soil transit'
    : '';

  return {
    fromId,
    targetId: targetNodeId,
    path: res.path,
    totalKm: Math.round(res.totalKm || 0),
    estimatedHours: res.estimatedHours,
    estimatedDays: estDays,
    grainCostT,
    bridgeWarning,
    legalWarning
  };
}

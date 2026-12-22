/**
 * Blackfrost: deterministic, persistent environmental and frontier-readiness simulation.
 * All locations, route lengths, sectors, crossings and forts are existing Garamov canon.
 * This module adds conditions and operations; it does not create geography or forces.
 */
export const BLACKFROST_SECTORS = Object.freeze([
  { id:'crown_of_night', name:'Crown of Night', lengthKm:126.4, terrain:'Glaciers, knife-edge summits and sheer ice cliffs', exposure:1.24, altitude:1.00 },
  { id:'graveglass_wall', name:'Graveglass Wall', lengthKm:81.6, terrain:'Black rock, frozen ravines and unstable scree', exposure:1.12, altitude:0.82 },
  { id:'frostwall', name:'Frostwall', lengthKm:105.2, terrain:'Long escarpments and narrow mountain saddles', exposure:1.20, altitude:0.90 },
  { id:'frostgate_watershed', name:'Frostgate Watershed', lengthKm:62.8, terrain:'Alpine headwaters, the principal controlled pass and defensive ridges', exposure:0.94, altitude:0.58 },
  { id:'blackfang_ridge', name:'Blackfang Ridge', lengthKm:74.3, terrain:'Wind-scoured peaks and exposed approaches', exposure:1.16, altitude:0.86 },
  { id:'wolfs_teeth', name:"Wolf's Teeth", lengthKm:53.6, terrain:'Broken ridges, forested gorges and steep paths', exposure:0.88, altitude:0.54 },
  { id:'widows_wall', name:"Widow's Wall", lengthKm:61.1, terrain:'Near-vertical cliffs and Crowglass uplands', exposure:1.02, altitude:0.72 }
]);

export const BLACKFROST_ROADS = Object.freeze([
  { id:'rimegate_road', name:'Rimegate Road', lengthKm:112, exposure:1.05, terrain:'Principal mountain ascent', route:'Frostgate ↔ Blackthorne Ward' },
  { id:'iron_road', name:'Iron Road', lengthKm:74, exposure:0.94, terrain:'Industrial mountain route', route:'Blackthorne Ward ↔ Ironvein' },
  { id:'grimwater_causeway', name:'Grimwater Causeway', lengthKm:49, exposure:1.12, terrain:'River and causeway works', route:'Blackthorne Ward ↔ Grimwater' },
  { id:'greybridge_road', name:'Greybridge Road', lengthKm:61, exposure:0.98, terrain:'Western river crossing', route:'Blackthorne Ward ↔ Greybridge' },
  { id:'crowglass_track', name:'Crowglass Track', lengthKm:83, exposure:1.08, terrain:'Seasonal forest route', route:'Western seasonal forest route' },
  { id:'high_shepherds_way', name:"High Shepherd's Way", lengthKm:37, exposure:1.18, terrain:'Exposed high pasture', route:'High pastures (winter-prone)' },
  { id:'black_stair_military_road', name:'Black Stair Military Road', lengthKm:28, exposure:1.22, terrain:'Steep military road; avalanche exposure', route:'Ashen Stair Fort & reserve stores' },
  { id:'chain_of_lanterns_road', name:'Chain of Lanterns Road', lengthKm:44, exposure:0.82, terrain:'Settlement and signal-post route', route:'Roadside hamlets & signal relays' },
  { id:'widows_notch_track', name:"Widow's Notch Track", lengthKm:19, exposure:1.10, terrain:'Condemned and permanently sealed', route:'CONDEMNED & SEALED' }
]);

export const BLACKFROST_CROSSINGS = Object.freeze([
  { id:'frostgate_pass', name:'Frostgate Pass', legalStatus:'Principal authorised gate', sectorId:'frostgate_watershed' },
  { id:'greybridge_crossing', name:'Greybridge Crossing', legalStatus:'Controlled crossing' },
  { id:'ashen_stair', name:'Ashen Stair', legalStatus:'Restricted seasonal passage' },
  { id:'wolfs_saddle', name:"Wolf's Saddle", legalStatus:'Approved pack traffic only' },
  { id:'widows_notch', name:"Widow's Notch", legalStatus:'Permanently sealed' }
]);

export const BLACKFROST_FORTS = Object.freeze([
  { id:'blackthorne_keep', name:'Blackthorne Keep', role:'Sovereign seat, House seat, archive and strategic stores' },
  { id:'frostgate', name:'Frostgate Citadel', role:'Main authorised entrance' },
  { id:'greybridge', name:'Greybridge Bastion', role:'Western river bridge and crossing' },
  { id:'ironvein', name:'Ironvein Redoubt', role:'Mining district and industrial junction' },
  { id:'ashen_stair_fort', name:'Ashen Stair Fort', role:'Seasonal high-pass defence' },
  { id:'widows_notch', name:"Widow's Notch Sealfort", role:'Guarded, closed frontier' },
  { id:'rimewatch_fort', name:'Rimewatch Fort', role:'Northern observation and emergency shelter' }
]);

const clamp = (n, min, max) => Math.max(min, Math.min(max, Number(n) || 0));
const round1 = n => Math.round(Number(n) * 10) / 10;
const dayOf = state => Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed) || 0) + 1);
const statusFor = severity => severity >= 90 ? 'Blackfrost' : severity >= 75 ? 'Extreme' : severity >= 60 ? 'Hostile' : severity >= 45 ? 'Severe' : severity >= 25 ? 'Watch' : 'Calm';

function initialRoad(road) {
  const permanentSeal = road.id === 'widows_notch_track';
  const baselineStatus = road.id === 'high_shepherds_way' ? 'seasonal_closed'
    : road.id === 'crowglass_track' || road.id === 'black_stair_military_road' ? 'seasonal'
      : 'open';
  return {
    id:road.id, name:road.name, lengthKm:road.lengthKm, status:permanentSeal ? 'sealed' : baselineStatus,
    serviceabilityPct:100, hazardIndex:0, snowDepthCm:0, iceRisk:0,
    closureReason:permanentSeal ? 'Condemned and permanently sealed under existing Domain canon.' : baselineStatus === 'seasonal_closed' ? 'High-pasture route; often seasonally closed.' : null,
    manualClosure:false, lastInspectedDay:1, repairWork:0
  };
}

function initialSector(sector) {
  return {
    id:sector.id, pressure:0.22, severityIndex:18, condition:'Calm',
    temperatureC:-2, windKph:18, visibilityKm:12, snowDepthCm:8,
    precipitation:'light snow', communication:'clear', lastObservedDay:1
  };
}

export function createInitialBlackfrostState() {
  return {
    version:1,
    lastProcessedDay:0,
    lastCouncilDay:0,
    overallSeverity:18,
    condition:'Calm',
    worstSectorId:'crown_of_night',
    activeBlackfrost:false,
    blackfrostSinceDay:null,
    sectors:Object.fromEntries(BLACKFROST_SECTORS.map(item => [item.id, initialSector(item)])),
    roads:Object.fromEntries(BLACKFROST_ROADS.map(item => [item.id, initialRoad(item)])),
    crossings:Object.fromEntries(BLACKFROST_CROSSINGS.map(item => [item.id, {
      id:item.id, status:item.id === 'widows_notch' ? 'sealed'
        : item.id === 'wolfs_saddle' ? 'pack_only'
          : item.id === 'ashen_stair' ? 'seasonal_restricted' : 'open',
      legalStatus:item.legalStatus, hazardIndex:0, lastReviewedDay:1
    }])),
    watchNetwork:{
      permanentTowers:11, seasonalPosts:20, totalStations:31,
      reportingStations:31, readinessPct:92, signalQuality:'clear',
      reliefSupplyDays:2, lastNetworkReviewDay:1
    },
    history:[],
    totals:{ closures:0, reopenings:0, roadOrders:0, watchReliefs:0, compoundStorms:0 }
  };
}

export function ensureBlackfrostState(value) {
  const base = createInitialBlackfrostState();
  const state = value && typeof value === 'object' ? value : base;
  state.version = 1;
  state.lastProcessedDay = Math.max(0, Math.floor(Number(state.lastProcessedDay) || 0));
  state.lastCouncilDay = Math.max(0, Math.floor(Number(state.lastCouncilDay) || 0));
  state.sectors = state.sectors && typeof state.sectors === 'object' ? state.sectors : {};
  state.roads = state.roads && typeof state.roads === 'object' ? state.roads : {};
  state.crossings = state.crossings && typeof state.crossings === 'object' ? state.crossings : {};
  for (const item of BLACKFROST_SECTORS) {
    const old = state.sectors[item.id] || {};
    state.sectors[item.id] = { ...initialSector(item), ...old, id:item.id };
  }
  for (const item of BLACKFROST_ROADS) {
    const old = state.roads[item.id] || {};
    state.roads[item.id] = { ...initialRoad(item), ...old, id:item.id, name:item.name, lengthKm:item.lengthKm };
  }
  for (const item of BLACKFROST_CROSSINGS) {
    const old = state.crossings[item.id] || {};
    state.crossings[item.id] = { id:item.id, status:item.id === 'widows_notch' ? 'sealed'
      : item.id === 'wolfs_saddle' ? 'pack_only' : item.id === 'ashen_stair' ? 'seasonal_restricted' : 'open',
      legalStatus:item.legalStatus, hazardIndex:0, lastReviewedDay:1, ...old, id:item.id, legalStatus:item.legalStatus };
  }
  state.watchNetwork = {
    permanentTowers:11, seasonalPosts:20, totalStations:31, reportingStations:31,
    readinessPct:92, signalQuality:'clear', reliefSupplyDays:2, lastNetworkReviewDay:1,
    ...(state.watchNetwork || {})
  };
  // Widow's Notch is an immutable sealed-route invariant, including on legacy-save hydration.
  state.roads.widows_notch_track.status = 'sealed';
  state.roads.widows_notch_track.closureReason = 'Condemned and permanently sealed under existing Domain canon.';
  state.crossings.widows_notch.status = 'sealed';
  state.history = Array.isArray(state.history) ? state.history.slice(0,100) : [];
  state.totals = {
    closures:0,reopenings:0,roadOrders:0,watchReliefs:0,compoundStorms:0,
    ...(state.totals || {})
  };
  state.overallSeverity = clamp(state.overallSeverity ?? 18,0,100);
  state.activeBlackfrost = Boolean(state.activeBlackfrost);
  state.condition = state.activeBlackfrost ? 'Blackfrost' : statusFor(state.overallSeverity);
  return state;
}

function seasonalPressure(month, isWinter) {
  if (month === 12 || month === 1 || month === 2) return isWinter ? 0.68 : 0.58;
  if (month === 10 || month === 11) return isWinter ? 0.62 : 0.56;
  if (month === 3 || month === 4) return 0.48;
  if (month === 5) return 0.30;
  if (month === 6 || month === 7) return 0.10;
  if (month === 8) return 0.15;
  return 0.27;
}

function roadStatus(road, hazard, month, manualClosure) {
  if (road.id === 'widows_notch_track') return 'sealed';
  if (manualClosure) return 'closed';
  if (hazard >= 88) return 'closed';
  if (road.id === 'high_shepherds_way' && (month >= 9 || month <= 4) && hazard >= 38) return 'seasonal_closed';
  if (hazard >= 74) return 'ice_restricted';
  if (road.id === 'crowglass_track' && hazard >= 57) return 'pack_only';
  if (hazard >= 58) return 'convoy_only';
  if (road.id === 'crowglass_track' || road.id === 'black_stair_military_road') return 'seasonal';
  return 'open';
}

function appendHistory(state, entry) {
  state.history.unshift({ day:entry.day, type:entry.type, id:entry.id, title:entry.title, text:entry.text });
  if (state.history.length > 100) state.history.length = 100;
}

function emitCampaignAlert(root, entry) {
  if (!Array.isArray(root.alerts)) root.alerts = [];
  root.alerts.unshift({ id:entry.id, kind:'weather', title:entry.title, summary:entry.text, read:false, day:entry.day });
  if (root.alerts.length > 24) root.alerts.length = 24;
  if (!Array.isArray(root.worldEvents)) root.worldEvents = [];
  root.worldEvents.unshift({ id:entry.id, day:entry.day, type:'campaign_incident', category:'blackfrost', title:entry.title, text:entry.text, evidence:{ severity:root.blackfrost?.overallSeverity, sectorId:root.blackfrost?.worstSectorId } });
  if (root.worldEvents.length > 240) root.worldEvents.length = 240;
}

function stableClimateNoise(seed, day, sectorId, channel) {
  let hash = (2166136261 ^ (Number(seed) || 0) ^ Math.imul(day, 0x9e3779b1)) >>> 0;
  const input = sectorId + ':' + channel;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d) >>> 0;
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b) >>> 0;
  hash ^= hash >>> 16;
  return (hash >>> 0) / 4294967296;
}

export function tickBlackfrostDaily(root, rng = null) {
  if (!root || typeof root !== 'object') return [];
  const state = root.blackfrost = ensureBlackfrostState(root.blackfrost);
  const day = dayOf(root);
  if (state.lastProcessedDay === day) return [];
  state.lastProcessedDay = day;
  const month = clamp(root.clock?.month || 9,1,12);
  const winter = Boolean(root.weather?.isWinter);
  const baseline = seasonalPressure(month, winter);
  // Climate uses an isolated per-day/per-sector stream. It never consumes the campaign RNG.
  const noise = (sectorId, channel) => typeof rng === 'function'
    ? clamp(Number(rng()) || 0,0,0.999999)
    : stableClimateNoise(root.meta?.seed, day, sectorId, channel);
  let severityTotal = 0;
  let worst = null;
  const reports = [];

  for (const meta of BLACKFROST_SECTORS) {
    const sector = state.sectors[meta.id];
    const localNoise = (noise(meta.id,'pressure') - 0.5) * 0.18;
    const target = clamp(baseline * meta.exposure + localNoise,0.02,0.99);
    const nextPressure = clamp(Number(sector.pressure || 0.18) * 0.76 + target * 0.24,0.01,0.99);
    sector.pressure = Math.round(nextPressure * 1000) / 1000;
    const severity = Math.round(clamp(sector.pressure * 100,0,100));
    const snowfall = sector.pressure > 0.30 && (winter || month >= 9 || month <= 4);
    const temperature = 17 - meta.altitude * 25 - sector.pressure * 15 + (noise(meta.id,'temperature') - 0.5) * 2.4;
    const wind = 12 + sector.pressure * 62 * meta.exposure + noise(meta.id,'wind') * 8;
    const visibility = clamp(16 - sector.pressure * 15 - wind * 0.035,0.3,16);
    sector.severityIndex = severity;
    sector.condition = statusFor(severity);
    sector.temperatureC = round1(temperature);
    sector.windKph = round1(wind);
    sector.visibilityKm = round1(visibility);
    sector.precipitation = snowfall ? (severity >= 76 ? 'driving snow' : 'snow') : sector.pressure >= 0.55 ? 'freezing rain / sleet' : 'dry or intermittent cloud';
    sector.snowDepthCm = round1(clamp((Number(sector.snowDepthCm) || 0) + (snowfall ? 0.8 + sector.pressure * 2.1 : temperature > 4 ? -1.6 : -0.2),0,420));
    sector.communication = severity >= 88 ? 'unconfirmed' : severity >= 70 ? 'delayed' : 'clear';
    sector.lastObservedDay = day;
    severityTotal += severity;
    if (!worst || severity > worst.severityIndex) worst = { id:meta.id, name:meta.name, severityIndex:severity };
  }

  state.overallSeverity = Math.round(severityTotal / BLACKFROST_SECTORS.length);
  state.worstSectorId = worst?.id || 'crown_of_night';
  const previousRoadStatus = Object.fromEntries(BLACKFROST_ROADS.map(road => [road.id,state.roads[road.id].status]));
  for (const meta of BLACKFROST_ROADS) {
    const road = state.roads[meta.id];
    const hazard = Math.round(clamp(state.overallSeverity * meta.exposure,0,100));
    road.hazardIndex = hazard;
    const stormSector = state.sectors[state.worstSectorId] || state.sectors.crown_of_night;
    road.snowDepthCm = round1(clamp(stormSector.snowDepthCm * meta.exposure,0,450));
    road.iceRisk = Math.round(clamp((hazard - 18) * 1.08,0,100));
    const next = roadStatus(meta,hazard,month,Boolean(road.manualClosure));
    road.status = next;
    if (next === 'closed' || next === 'seasonal_closed') {
      road.closureReason = road.manualClosure ? 'Closed by a recorded road-safety order.' : 'Weather and surface risk exceed the current safe operating threshold.';
    } else if (next === 'sealed') {
      road.closureReason = 'Condemned and permanently sealed under existing Domain canon.';
    } else {
      road.closureReason = null;
    }
    if (hazard >= 76) {
      road.wearAccum = Number(((road.wearAccum || 0) + 0.25).toFixed(2));
      if (road.wearAccum >= 1) {
        const drop = Math.floor(road.wearAccum);
        road.wearAccum = Number((road.wearAccum - drop).toFixed(2));
        road.serviceabilityPct = Math.max(55, Math.round(road.serviceabilityPct - drop));
      }
    } else if (hazard <= 38 && road.repairWork > 0) {
      road.wearAccum = 0;
      road.serviceabilityPct = Math.min(100, road.serviceabilityPct + 1);
      road.repairWork = Math.max(0, road.repairWork - 1);
    }
    if (previousRoadStatus[meta.id] !== next && meta.id !== 'widows_notch_track') {
      if (next === 'closed' || next === 'seasonal_closed') {
        state.totals.closures++;
        reports.push({ id:'road_closed_' + meta.id + '_d' + day, day, type:'road_closure', title:meta.name + ' — Closure Notice', text:meta.name + ' is now ' + next.replace(/_/g,' ') + '. ' + road.closureReason });
      } else if (previousRoadStatus[meta.id] === 'closed' || previousRoadStatus[meta.id] === 'seasonal_closed') {
        state.totals.reopenings++;
        reports.push({ id:'road_reopened_' + meta.id + '_d' + day, day, type:'road_reopening', title:meta.name + ' — Reopening Inspection', text:meta.name + ' has passed a renewed weather and surface review and is now listed as ' + next.replace(/_/g,' ') + '. The route remains subject to local inspection.' });
      }
    }
  }

  state.overallSeverity = Math.round(severityTotal / BLACKFROST_SECTORS.length);
  state.condition = statusFor(state.overallSeverity);
  state.worstSectorId = worst?.id || 'crown_of_night';
  const compound = state.overallSeverity >= 72 && BLACKFROST_SECTORS.filter(meta => state.sectors[meta.id].severityIndex >= 86).length >= 2;
  if (compound && !state.activeBlackfrost) {
    state.activeBlackfrost = true;
    state.blackfrostSinceDay = day;
    state.totals.compoundStorms++;
    reports.push({
      id:'blackfrost_compound_d' + day, day, type:'compound_storm',
      title:'The Blackfrost — Compound Mountain Emergency',
      text:'Independent reports from multiple sectors now confirm simultaneous extreme cold, wind-driven precipitation and serious visibility loss. This is a severe weather emergency, not a supernatural event; routes, watch relief and civilian services require direct review.'
    });
  } else if (!compound && state.activeBlackfrost) {
    state.activeBlackfrost = false;
    reports.push({
      id:'blackfrost_easing_d' + day, day, type:'storm_easing',
      title:'Blackfrost Conditions Begin to Ease',
      text:'The compound emergency has eased below its activation threshold. Snow accumulation, damaged surfaces, delayed messages and incomplete inspections remain; the end of the storm does not automatically restore the roads.'
    });
  }
  state.condition = state.activeBlackfrost ? 'Blackfrost' : statusFor(state.overallSeverity);

  for (const meta of BLACKFROST_CROSSINGS) {
    const cross = state.crossings[meta.id];
    const sectorSeverity = meta.sectorId ? (state.sectors[meta.sectorId]?.severityIndex || 0) : state.overallSeverity;
    cross.hazardIndex = sectorSeverity;
    if (meta.id === 'widows_notch') cross.status = 'sealed';
    else if (meta.id === 'wolfs_saddle') cross.status = sectorSeverity >= 76 ? 'closed' : 'pack_only';
    else if (meta.id === 'ashen_stair') cross.status = sectorSeverity >= 76 ? 'closed' : 'seasonal_restricted';
    else cross.status = sectorSeverity >= 88 ? 'closed' : sectorSeverity >= 68 ? 'restricted' : 'open';
    cross.lastReviewedDay = day;
  }

  const baselineReportingStations = state.overallSeverity >= 90 ? 12 : state.overallSeverity >= 82 ? 18 : state.overallSeverity >= 70 ? 24 : state.overallSeverity >= 55 ? 28 : 31;
  const reliefReportingBonus = state.watchNetwork.reliefSupplyDays > 0 ? 3 : 0;
  state.watchNetwork.reportingStations = Math.min(31,baselineReportingStations + reliefReportingBonus);
  state.watchNetwork.signalQuality = state.overallSeverity >= 82 ? 'intermittent' : state.overallSeverity >= 65 ? 'delayed' : 'clear';
  state.watchNetwork.readinessPct = Math.round(clamp(94 - Math.max(0,state.overallSeverity - 42) * 0.38 + (state.watchNetwork.reliefSupplyDays > 0 ? 2 : -8),42,98));
  state.watchNetwork.lastNetworkReviewDay = day;
  if (state.watchNetwork.reliefSupplyDays > 0) state.watchNetwork.reliefSupplyDays = Math.max(0,round1(state.watchNetwork.reliefSupplyDays - 1));

  // Keep the existing macro-weather fields authoritative for older systems and UI.
  if (root.weather) {
    root.weather.northSnowFront = round1(clamp((state.sectors.crown_of_night.snowDepthCm / 180) + state.sectors.crown_of_night.pressure * 0.25,0,1));
    const sectorName = worst?.name || 'Crown of Night';
    root.weather.activeAlert = state.activeBlackfrost
      ? 'BLACKFROST: compound mountain emergency. Multiple reports delayed; inspect roads and frontier relief.'
      : state.overallSeverity >= 72
        ? 'Extreme alpine conditions in ' + sectorName + '; road and watch reports require confirmation.'
        : state.overallSeverity >= 46
          ? 'Severe mountain weather in ' + sectorName + '; travel and road inspections are restricted.'
          : 'Weather watch: ' + sectorName + ' is under routine alpine observation.';
  }

  const changed = reports.slice(0,6);
  for (const report of changed) {
    appendHistory(state,report);
    emitCampaignAlert(root,report);
  }
  return changed;
}

function orderCost(order) {
  return order === 'dispatch_road_crews' ? 180
    : order === 'relieve_watch_network' ? 220
      : order === 'heighten_frontier_readiness' ? 260
        : order === 'inspect_and_publish' ? 0 : Infinity;
}

export function applyBlackfrostOrder(root, order, options = {}) {
  if (!root || typeof root !== 'object') return { ok:false, message:'No campaign state is available.' };
  const state = root.blackfrost = ensureBlackfrostState(root.blackfrost);
  const cost = options.skipCost ? 0 : orderCost(order);
  if (!Number.isFinite(cost)) return { ok:false, message:'Unknown Blackfrost order.' };
  const treasury = Number(root.economy?.treasurySM || 0);
  if (cost > 0 && treasury < cost) return { ok:false, message:'Insufficient treasury: ' + cost + ' SM required.' };
  const day = dayOf(root);
  const roadId = String(options.roadId || 'rimegate_road');
  const road = state.roads[roadId];

  if (order === 'dispatch_road_crews') {
    if (!road || roadId === 'widows_notch_track') return { ok:false, message:'No lawful road-repair order can be issued for that route.' };
    if (!options.skipCost) root.economy.treasurySM = Math.round((treasury - cost) * 100) / 100;
    road.repairWork = Math.min(30,road.repairWork + 14);
    road.serviceabilityPct = Math.min(100,road.serviceabilityPct + 14);
    road.manualClosure = false;
    road.lastInspectedDay = day;
    state.totals.roadOrders++;
    const message = 'Roadwright crews dispatched to ' + road.name + (road.status === 'closed' ? '; the work order does not reopen the route until a safe inspection threshold is met.' : '; serviceability improved, subject to weather.');
    appendHistory(state,{ day,type:'road_order',id:'roadwork_' + roadId + '_d' + day,title:'Roadwright Order — ' + road.name,text:message });
    return { ok:true, costSM:cost, message };
  }

  if (order === 'relieve_watch_network') {
    if (!options.skipCost) root.economy.treasurySM = Math.round((treasury - cost) * 100) / 100;
    state.watchNetwork.reliefSupplyDays = Math.min(14,state.watchNetwork.reliefSupplyDays + 5);
    state.watchNetwork.readinessPct = Math.min(100,state.watchNetwork.readinessPct + 8);
    state.watchNetwork.reportingStations = Math.min(31,state.watchNetwork.reportingStations + 3);
    state.totals.watchReliefs++;
    const message = 'A measured relief allocation has been dispatched to the frontier watch network. Reporting capacity and station provisions improve; the 11 permanent towers and 20 seasonal posts remain unchanged.';
    appendHistory(state,{ day,type:'watch_relief',id:'watch_relief_d' + day,title:'Frontier Watch Relief',text:message });
    return { ok:true, costSM:cost, message };
  }

  if (order === 'heighten_frontier_readiness') {
    if (!options.skipCost) root.economy.treasurySM = Math.round((treasury - cost) * 100) / 100;
    const settlementStates = root.livingRealm?.settlementStates || {};
    let reviewed = 0;
    for (const fort of BLACKFROST_FORTS) {
      const settlement = settlementStates[fort.id];
      if (settlement && Number.isFinite(Number(settlement.garrisonReadiness))) {
        settlement.garrisonReadiness = Math.min(100,Number(settlement.garrisonReadiness) + 5);
        reviewed++;
      }
    }
    state.watchNetwork.readinessPct = Math.min(100,state.watchNetwork.readinessPct + 5);
    const message = 'Frontier readiness reviews are recorded at the seven existing fortified complexes. ' + reviewed + ' local garrison ledger(s) were updated; no troops or billets were created.';
    appendHistory(state,{ day,type:'readiness',id:'readiness_d' + day,title:'Seven-Fort Readiness Review',text:message });
    return { ok:true, costSM:cost, message };
  }

  if (order === 'inspect_and_publish') {
    const examined = BLACKFROST_ROADS.filter(item => item.id !== 'widows_notch_track').length;
    for (const item of BLACKFROST_ROADS) {
      const itemState = state.roads[item.id];
      itemState.lastInspectedDay = day;
      if (itemState.manualClosure && itemState.hazardIndex < 68) itemState.manualClosure = false;
    }
    const message = 'Roadwardens have reconciled the eight active road registers. Widow\'s Notch remains sealed. ' + examined + ' lawful route records were inspected; any reopening remains conditional on safe weather and surface conditions.';
    appendHistory(state,{ day,type:'inspection',id:'inspection_d' + day,title:'Great Survey Road Inspection',text:message });
    return { ok:true, costSM:0, message };
  }
  return { ok:false, message:'Order was not applied.' };
}

export function applyBlackfrostStoryAction(root, action) {
  if (!action || typeof action !== 'object') return { ok:false, message:'No Blackfrost action was supplied.' };
  const result = applyBlackfrostOrder(root, action.order, { roadId:action.roadId, skipCost:true });
  if (result.ok && root.blackfrost) root.blackfrost.lastCouncilDay = dayOf(root);
  return result;
}

export function getBlackfrostMarchMultiplier(state, fromNode, toNode) {
  if (fromNode?.polityId !== 'garamov_domain' && toNode?.polityId !== 'garamov_domain') return 1;
  const blackfrost = state?.blackfrost;
  if (!blackfrost) return 1;
  const severity = clamp(blackfrost.overallSeverity,0,100);
  const activeRoads = BLACKFROST_ROADS.filter(road => road.id !== 'widows_notch_track');
  const roadStates = activeRoads.map(meta => blackfrost.roads?.[meta.id] || { status:'open', serviceabilityPct:100 });
  const closed = roadStates.filter(road => road.status === 'closed' || road.status === 'seasonal_closed').length;
  const restricted = roadStates.filter(road => ['ice_restricted','convoy_only','pack_only','seasonal'].includes(road.status)).length;
  const averageServiceability = roadStates.reduce((sum,road)=>sum+clamp(road.serviceabilityPct ?? 100,0,100),0) / Math.max(1,roadStates.length);
  const serviceabilityPenalty = (100 - averageServiceability) / 100 * 0.08;
  const routePenalty = Math.min(0.20,closed * 0.025 + restricted * 0.009 + serviceabilityPenalty);
  const terrain = String(toNode?.terrain || fromNode?.terrain || '');
  const terrainFactor = /mountain|glacier|cliff|pass/i.test(terrain) ? 1.12 : 1;
  return round1(clamp((1 - severity / 100 * 0.29 - routePenalty) / terrainFactor,0.45,1));
}


/** Named, physical mountain phenomena derived only from the live sector conditions. */
export function getBlackfrostPhenomena(value) {
  const state = ensureBlackfrostState(value);
  const s = state.sectors;
  const active = [];
  if (s.crown_of_night.visibilityKm <= 2.8 && s.crown_of_night.severityIndex >= 65) {
    active.push({ id:'white_silence', name:'The White Silence', sector:'Crown of Night', description:'A high-altitude whiteout has reduced visibility and separated visual reports between exposed posts.' });
  }
  if (s.graveglass_wall.temperatureC >= -9.5 && s.graveglass_wall.temperatureC <= 1 && s.graveglass_wall.snowDepthCm >= 35) {
    active.push({ id:'black_thaw', name:'The Black Thaw', sector:'Graveglass Wall', description:'Snow and ice are moving through a freeze-thaw interval; exposed rock and ravine surfaces require fresh inspection.' });
  }
  if (s.frostwall.snowDepthCm >= 45 && s.frostwall.windKph >= 40) {
    active.push({ id:'hanging_snow', name:'The Hanging Snow', sector:'Frostwall', description:'Wind-loaded snow and unstable ridge cornices raise the risk of slope failure and pass closure.' });
  }
  if (s.crown_of_night.temperatureC <= -9 && s.frostgate_watershed.temperatureC >= -5) {
    active.push({ id:'divided_seasons', name:'The Divided Seasons', sector:'Crown of Night / Frostgate Watershed', description:'The high crown and lower watershed are experiencing sharply different thermal conditions; thaw, ice and access reports must be assessed separately.' });
  }
  if (s.blackfang_ridge.windKph >= 50) {
    active.push({ id:'black_wind', name:'The Black Wind', sector:'Blackfang Ridge', description:'Strong ridge winds are driving snow across exposed shoulders and reducing safe movement windows.' });
  }
  if (s.wolfs_teeth.snowDepthCm >= 35 && s.wolfs_teeth.visibilityKm <= 6) {
    active.push({ id:'forest_without_tracks', name:'The Forest Without Tracks', sector:"Wolf's Teeth", description:'Snow and restricted visibility are concealing ordinary tracks through forested gorges; guides and fresh observations are essential.' });
  }
  if (s.widows_wall.visibilityKm <= 6.5 && s.widows_wall.windKph < 68) {
    active.push({ id:'blind_fog', name:'The Blind Fog', sector:"Widow's Wall", description:'Low visibility is obscuring the Crowglass uplands and cliff shelves; watch reports should distinguish fog from a missing patrol.' });
  }
  return active;
}

export function validateBlackfrostState(value) {
  const errors = [];
  if (!value || typeof value !== 'object') return { valid:false, errors:['Blackfrost state is missing.'] };
  if (value.version !== 1) errors.push('Blackfrost state version must be 1.');
  if (!Number.isFinite(Number(value.overallSeverity)) || value.overallSeverity < 0 || value.overallSeverity > 100) errors.push('Blackfrost overall severity is outside 0–100.');
  for (const sector of BLACKFROST_SECTORS) {
    const entry = value.sectors?.[sector.id];
    if (!entry || !Number.isFinite(Number(entry.severityIndex)) || entry.severityIndex < 0 || entry.severityIndex > 100) errors.push('Invalid sector weather: ' + sector.name + '.');
  }
  for (const road of BLACKFROST_ROADS) {
    const entry = value.roads?.[road.id];
    if (!entry || entry.lengthKm !== road.lengthKm) errors.push('Missing or altered canonical road: ' + road.name + '.');
  }
  if (value.roads?.widows_notch_track?.status !== 'sealed') errors.push("Widow's Notch Track must remain sealed.");
  if (value.crossings?.widows_notch?.status !== 'sealed') errors.push("Widow's Notch crossing must remain sealed.");
  if (value.watchNetwork?.permanentTowers !== 11 || value.watchNetwork?.seasonalPosts !== 20 || value.watchNetwork?.totalStations !== 31) errors.push('Frontier watch-network canon counts changed.');
  return { valid:errors.length === 0, errors };
}

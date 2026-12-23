/**
 * CK3-Style Nested Hover-Lock Tooltip Engine
 * Explains live economy, grain supply, Black Banner readiness, Electors, and Canon terms inline
 * without pulling the player away from the Canvas2D campaign map.
 */

import { STORY_CARDS, POLITIES, CANON_SETTLEMENTS } from '../canon-data.js';
import { selectTerritorialStatus, computeTerritorialFiscalImpact } from '../territorial-engine.js';
import { compute30DayForecast, computeReservistLaborPenalty, computeSupplyWarningTier } from '../economy.js';
import { computeAllElectorBreakdowns } from '../political-registry.js';
import { formatCanonicalNumber, t } from '../i18n.js';
import { storyCardBridge } from '../story-card-bridge.js';
import { esc } from '../ui-chrome.js';

const CANON_TERM_DEFINITIONS = {
  garamov_compact: {
    title: 'Garamov Sovereign Compact',
    tag: 'Constitutional Law · Story Card #1',
    summary: 'House Garamov governs an autonomous, surveyed sanctuary of 18,240 km² behind a 565.0 km Closed Frontier. Imperial collectors and outlanders require an explicit writ from Eldar.',
    cardQuery: 'Garamov Compact',
    targetDrawer: 'realm'
  },
  closed_frontier_rule: {
    title: 'Closed-Frontier Rule (565.0 km)',
    tag: 'Survey Law · 121 Pillars · 31 Watch Stations',
    summary: 'No foreign patrol, envoy, or tax bailiff may cross the 121 granite boundary pillars without stamped authorization. Unauthorized entry triggers frontier interception.',
    cardQuery: 'Closed-Frontier',
    targetDrawer: 'diplomacy'
  },
  seven_electors: {
    title: 'Law of the Seven Electors',
    tag: 'High Throne Succession · 4 of 7 Quorum',
    summary: 'At least four of the seven Electors of Valedorn must pledge their Seal in lawful quorum for a High Sovereign to be crowned without civil war.',
    cardQuery: 'Seven Electors',
    targetDrawer: 'diplomacy'
  },
  black_banner: {
    title: 'The Black Banner (1,000 Sworn)',
    tag: 'Cadre Doctrine · 200 Active / 420 / 650 / 800',
    summary: 'Distinct from the 700 permanent Domain security garrison. Only 200 central cadre hold readiness at Blackthorne Keep on Day 1; deeper call-ups stage over 24h, 72h, and 7d.',
    cardQuery: 'Black Banner',
    targetDrawer: 'military'
  },
  honour_without_vanity: {
    title: 'Honour Without Vanity',
    tag: 'House Garamov Motto',
    summary: 'Strength measured in stewardship, iron endurance, and lawful oaths rather than southern court pageantry in Aurevannis or Valedorn.',
    cardQuery: 'Honour without vanity',
    targetDrawer: 'chronicle'
  },
  standing_regency: {
    title: 'Standing Regency Writ (14-Day Threshold)',
    tag: 'Dynastic Law · Grand Duchess Aliya Jamiyeva',
    summary: 'If Eldar marches beyond reach of the Garamov Domain for 14 consecutive days, full civil regency and granary protection pass lawfully to Grand Duchess Aliya.',
    cardQuery: 'Aliya',
    targetDrawer: 'dynasty'
  }
};

export function buildDecisionForecastPreview(actionSpec = {}, sim = null) {
  const s = sim?.state || {};
  const isWinter = Boolean(s.weather?.isWinter);
  const courierSpeed = isWinter ? 38 : 55;
  const distKm = Number(actionSpec.distanceKm || 0);
  const courierEtaDays = distKm > 0 ? Math.max(1, Math.ceil(distKm / courierSpeed)) : (Number(actionSpec.etaDays) || 0);
  const costSM = Number(actionSpec.costSM || 0);
  const grainCostT = Number(actionSpec.grainCostT || 0);
  const treasury = Number(s.economy?.treasurySM ?? 0);
  const granary = Number(s.economy?.grainStoresT ?? 0);
  const affordable = (!costSM || treasury >= costSM) && (!grainCostT || granary >= grainCostT);

  return {
    title: actionSpec.title || 'Projected Consequence Preview',
    affordable,
    courierEtaLabel: courierEtaDays > 0 ? t('ui.tooltip.courier_eta', { hours: courierEtaDays * 24, km: Math.round(distKm) }) : '',
    requirements: actionSpec.requirements || (affordable ? 'All treasury & supply prerequisites met' : 'Insufficient treasury or granary reserve'),
    immediateCost: [
      costSM > 0 ? `${costSM.toLocaleString()} SM` : null,
      grainCostT > 0 ? `${grainCostT.toLocaleString()} t grain` : null
    ].filter(Boolean).join(' · ') || 'No immediate treasury outlay',
    affectedActors: Array.isArray(actionSpec.affectedActors) && actionSpec.affectedActors.length
      ? actionSpec.affectedActors
      : ['House Garamov Chancery'],
    courierEtaLabel: courierEtaDays > 0
      ? `${courierEtaDays} day${courierEtaDays === 1 ? '' : 's'} (~${courierSpeed} km/day${isWinter ? ', winter drag' : ''})`
      : 'Immediate at current station',
    delayedRisk: actionSpec.delayedRisk || 'Recorded permanently in the Causal Chronicle and remembered by affected factions.'
  };
}

export function renderDecisionForecastHTML(preview) {
  if (!preview) return '';
  return `
    <div class="decision-forecast-card ${preview.affordable ? 'is-affordable' : 'is-unaffordable'}" data-testid="decision-forecast-preview" style="padding:8px 10px;background:#16100b;color:#f3e8d2;border:1px solid ${preview.affordable ? 'rgba(198,159,88,0.6)' : 'rgba(214,95,95,0.82)'};border-radius:6px;font-size:11.5px;line-height:1.45">
      <strong style="display:block;color:#f1dfb2;margin-bottom:4px">${esc(preview.title)}</strong>
      <div style="color:#f3e8d2"><strong style="color:#e2c27d">Requirements:</strong> ${esc(preview.requirements)}</div>
      <div style="color:#f3e8d2"><strong style="color:#e2c27d">Immediate Cost:</strong> ${esc(preview.immediateCost)}</div>
      <div style="color:#f3e8d2"><strong style="color:#e2c27d">Affected Parties:</strong> ${esc((preview.affectedActors || []).join(', '))}</div>
      <div style="color:#f3e8d2"><strong style="color:#e2c27d">Courier / Execution ETA:</strong> ${esc(preview.courierEtaLabel)}</div>
      <div style="color:#f0c38e;margin-top:2px"><strong style="color:#f1dfb2">Delayed Risk:</strong> ${esc(preview.delayedRisk)}</div>
    </div>
  `;
}

export function buildTooltipDataForTarget(sim, spec = {}) {
  if (!sim?.state) return null;
  const s = sim.state;
  const bb = s.logistics?.blackBanner || {};
  const eco = s.economy || {};
  const metric = spec.metric || '';
  const canonTerm = spec.canonTerm || '';

  const isWinter = /winter|freeze/i.test(s.weather?.season || '') || Boolean(s.weather?.winterActive);

  if (metric === 'treasury') {
    const terrFiscal = computeTerritorialFiscalImpact(s, 'garamov_domain');
    const forecast = compute30DayForecast(s.economy, s.logistics, isWinter, terrFiscal);
    const projectedNet30d = Math.round((forecast.dailyCashDeltaSM || 0) * 30);
    const resPenalty = computeReservistLaborPenalty(s.logistics);
    const activeRes = resPenalty.called;
    const laborPenalty = eco.weeklyLaborLossSM || 0;
    const netCls = projectedNet30d >= 0 ? 'good' : 'warn';
    const hasTerrImpact = (terrFiscal.occupiedHoldings || 0) > 0 || (terrFiscal.extraCededOwned || 0) > 0 || (terrFiscal.lostCoreHoldings || 0) > 0;
    return {
      title: 'Sovereign Treasury & Receipts',
      badge: `${formatCanonicalNumber(Math.round(eco.treasurySM || 0))} SM`,
      rows: [
        { label: 'Annual Baseline', value: `${formatCanonicalNumber(eco.annualReceiptsSM || 137000)} in / ${formatCanonicalNumber(eco.annualSpendingSM || 132000)} out` },
        ...(hasTerrImpact ? [{
          label: 'Conquest & Occupation Net',
          value: `${terrFiscal.dailyNetTerritorialSM >= 0 ? '+' : ''}${terrFiscal.dailyNetTerritorialSM} SM/d (${terrFiscal.extraCededOwned} ceded · ${terrFiscal.occupiedHoldings} occupied)`,
          cls: terrFiscal.dailyNetTerritorialSM >= 0 ? 'good' : 'warn'
        }] : []),
        { label: '30-Day Net Forecast', value: `${projectedNet30d >= 0 ? '+' : ''}${formatCanonicalNumber(projectedNet30d)} SM`, cls: netCls },
        { label: '30-Day Projected Balance', value: `${formatCanonicalNumber(Math.round(forecast.projectedTreasury30d || 0))} SM` },
        { label: 'Reservist Labor Trade-off', value: activeRes > 0 ? `-${formatCanonicalNumber(Math.round(laborPenalty))} SM/wk (${formatCanonicalNumber(activeRes)} called · -${resPenalty.penaltyPct.toFixed(1)}% mines/farms)` : '0 called (mines & farms full staff)', cls: activeRes > 0 ? 'warn' : 'good' }
      ],
      links: [
        { label: 'Garamov Compact', canonTerm: 'garamov_compact' }
      ],
      action: { label: 'Open Budget & Forecast', action: 'open-drawer', target: 'budget' }
    };
  }

  if (metric === 'grain') {
    const terrFiscal = computeTerritorialFiscalImpact(s, 'garamov_domain');
    const forecast = compute30DayForecast(s.economy, s.logistics, isWinter, terrFiscal);
    const supplyWarn = computeSupplyWarningTier(s.economy, s.logistics, isWinter);
    const stores = Math.round(eco.grainStoresT || 0);
    const dailyBurn = forecast.grossDailyGrainBurnT || (12 + (bb.mobilizedStrength || 200) * 0.015);
    const daysLeft = forecast.daysUntilGrainDeficit ?? Math.round(stores / Math.max(1, dailyBurn));
    const route = s.livingRealm?.tradeRoutes?.find(r => r.id === 'route_goldmere_frostgate');
    const ratio = Math.round((route?.currentFlowRatio ?? 1) * 100);
    return {
      title: 'Winter Granary & Supply Chain',
      badge: `${formatCanonicalNumber(stores)} t`,
      rows: [
        { label: 'Supply Warning Tier', value: supplyWarn.tier === 'nominal' ? 'Nominal' : supplyWarn.tier.replace(/_/g, ' ').toUpperCase(), cls: supplyWarn.tier === 'nominal' ? 'good' : 'warn' },
        { label: 'Daily Domain & Banner Burn', value: `${dailyBurn.toFixed(1)} t / day (~${daysLeft} days)` },
        ...(terrFiscal.dailyOccupationGrainT > 0 ? [{ label: 'Occupation Garrison Rations', value: `-${terrFiscal.dailyOccupationGrainT.toFixed(2)} t / day (${terrFiscal.occupiedHoldings} occupied)`, cls: 'warn' }] : []),
        { label: t('ui.tooltip.days_to_shortage', { days: forecast.daysUntilGrainDeficit ?? '∞' }, '30-Day Projected Stores'), value: `${formatCanonicalNumber(Math.round(forecast.projectedGrain30d || 0))} t`, cls: (forecast.projectedGrain30d || 0) < 800 ? 'warn' : 'good' },
        { label: t('ui.tooltip.daily_net', { value: `${formatCanonicalNumber(Math.round(eco.pendingGrainImportsT || 0))} t` }, 'Pending Goldmere Convoy'), value: `${formatCanonicalNumber(Math.round(eco.pendingGrainImportsT || 0))} t clearing Frostgate` },
        { label: 'Goldmere Corridor & Fodder', value: `${ratio}% flow (${forecast.effectiveCartsDay} carts/d) · ${supplyWarn.fodderDaysRemaining}d fodder`, cls: ratio < 70 ? 'warn' : 'good' }
      ],
      links: [
        { label: 'Closed-Frontier Rule', canonTerm: 'closed_frontier_rule' }
      ],
      action: { label: 'Open Trade & Caravans', action: 'open-drawer', target: 'trade' }
    };
  }

  if (metric === 'banner') {
    const eq = s.logistics?.equipment || {};
    return {
      title: 'Black Banner Operational Readiness',
      badge: `${bb.mobilizedStrength || 200} / ${bb.totalSworn || 1000}`,
      rows: [
        { label: 'Muster Horizon', value: bb.musterHoursRemaining > 0 ? `${bb.musterStage} (${bb.mobilizedStrength} → ${bb.targetMuster}, ${bb.musterHoursRemaining}h)` : `${bb.musterStage} (Steady)` },
        { label: 'Domain Security (Separate)', value: `${s.logistics?.domainForces?.permanentSecurity || 700} permanent watch · ${s.logistics?.domainForces?.reservistsCalled || 0} reservists` },
        { label: 'Field Fatigue & Gear', value: `${Math.round(s.logistics?.playerParty?.fatigue || 0)}% fatigue · ${Math.round(eq.durabilityPct ?? 100)}% gear` },
        { label: 'Ironvale Repair Stock', value: `${(eq.ironRepairStockT ?? 12).toFixed(1)} t wrought iron` }
      ],
      links: [
        { label: 'Black Banner Doctrine', canonTerm: 'black_banner' },
        { label: 'Standing Regency', canonTerm: 'standing_regency' }
      ],
      action: { label: 'Manage Banner & Logistics', action: 'open-drawer', target: 'military' }
    };
  }

  if (metric === 'electors') {
    const breakdown = computeAllElectorBreakdowns(s);
    const pledged = breakdown.electors.filter(e => e.isPledged);
    const nextTarget = breakdown.electors
      .filter(e => !e.isPledged)
      .sort((a, b) => a.supportGap - b.supportGap)[0];
    return {
      title: t('ui.tooltip.elector_quorum', { count: breakdown.pledgedCount }, 'Seven Electors Quorum'),
      badge: `${breakdown.pledgedCount} / 7 Pledged`,
      rows: [
        { label: 'Coronation Quorum', value: breakdown.quorumMet ? 'Quorum Met (4+ of 7)' : `4 of 7 Required (${breakdown.votesNeeded} more needed)`, cls: breakdown.quorumMet ? 'good' : 'gold' },
        { label: 'Pledged to House Garamov', value: pledged.length ? pledged.map(e => e.name).join(', ') : 'None yet' },
        { label: 'Closest Swing Elector', value: nextTarget ? `${nextTarget.holder} (${nextTarget.support}/70 · ${nextTarget.priorityDomain})` : 'All Electors aligned' },
        ...(nextTarget?.topBlockers?.[0] ? [{ label: 'Primary Blocker', value: nextTarget.topBlockers[0], cls: 'warn' }] : [])
      ],
      links: [
        { label: 'Law of the Seven Electors', canonTerm: 'seven_electors' }
      ],
      action: { label: 'Inspect Elector Breakdowns', action: 'open-drawer', target: 'diplomacy' }
    };
  }

  if (metric === 'epithet') {
    const m = s.morality || {};
    return {
      title: `Sovereign Bearing: ${sim.getPublicEpithet()}`,
      badge: `${Math.round(m.honour || 0)} Honour`,
      rows: [
        { label: 'Honour / Law / Dread', value: `${Math.round(m.honour || 0)} Honour · ${Math.round(m.legality || 0)} Legality · ${Math.round(m.dread || 0)} Dread` },
        { label: 'Dynastic Regency', value: s.dynasty?.regency?.inEffect ? 'Aliya Active Regency' : `Eldar Personal Rule (${s.dynasty?.regency?.daysAwayFromDomain || 0}/14d away)` }
      ],
      links: [
        { label: 'Honour Without Vanity', canonTerm: 'honour_without_vanity' },
        { label: 'Standing Regency', canonTerm: 'standing_regency' }
      ],
      action: { label: 'Open Chronicle & Decrees', action: 'open-drawer', target: 'chronicle' }
    };
  }

  if (metric === 'map_holding' && spec.locationId) {
    const terr = selectTerritorialStatus(s, spec.locationId, sim.graph);
    if (terr) {
      const activeLens = String(spec.lens || 'political');
      const node = sim.graph?.getNode?.(spec.locationId) || CANON_SETTLEMENTS.find(x => x.id === spec.locationId);
      const st = s.livingRealm?.settlementStates?.[spec.locationId];
      const sightings = s.intelligence?.lastKnownSightings || {};
      const ppLoc = s.logistics?.playerParty?.locationId;
      const isDirectSight = terr.legalOwnerId === 'garamov_domain' || terr.controllerId === 'garamov_domain' || ppLoc === spec.locationId;
      const intelTag = isDirectSight
        ? 'Direct Observation (Today)'
        : (sightings[spec.locationId]?.day ? `Last Scout Report (Day ${sightings[spec.locationId].day})` : 'Dated Gazetteer Estimate');
      const garrisonLabel = isDirectSight
        ? `${terr.garrisonStrength.toLocaleString()} troops`
        : `~${terr.garrisonStrength.toLocaleString()} est. (${intelTag})`;

      // Lens-adaptive primary telemetry row across all 16 MAP_LENSES
      let lensRow = null;
      if (activeLens === 'electors') {
        const electors = s.politics?.electors || [];
        const matchEl = electors.find(e => (e.seatId || e.seat) === spec.locationId || e.polityId === terr.legalOwnerId);
        lensRow = matchEl
          ? { label: 'Elector Seat Alignment', value: `${matchEl.name || matchEl.id} · ${Math.round(matchEl.eldarSupport ?? 50)}% Eldar Support (${matchEl.leaning || 'undecided'})`, cls: Number(matchEl.eldarSupport ?? 50) >= 65 ? 'good' : 'warn', isLensHighlight: true }
          : { label: 'Elector Jurisdiction', value: terr.legalOwnerId === 'garamov_domain' ? 'Garamov Sovereign Electorate Base' : 'Non-Electoral Holding', isLensHighlight: true };
      } else if (activeLens === 'claims_dejure') {
        const claimNames = terr.claims.map(cid => POLITIES.find(p => p.id === cid)?.name || cid);
        lensRow = { label: 'De-Jure & Claims', value: claimNames.length ? `Active Claims: ${claimNames.join(', ')}` : `Uncontested De-Jure Seat of ${terr.legalOwnerName}`, cls: claimNames.includes('Garamov Domain') ? 'good' : (claimNames.length ? 'warn' : ''), isLensHighlight: true };
      } else if (activeLens === 'trade') {
        const routes = (s.livingRealm?.tradeRoutes || []).filter(r => Array.isArray(r.nodes) && r.nodes.includes(spec.locationId));
        lensRow = routes.length
          ? { label: 'Trade Corridor Flow', value: routes.map(r => `${r.name || r.id} (${String(r.status || 'open').toUpperCase()} · ${Math.round(r.flowPct ?? 100)}%)`).join(' · '), cls: routes.some(r => r.status === 'blockaded' || r.status === 'disrupted') ? 'warn' : 'good', isLensHighlight: true }
          : { label: 'Trade Access', value: `Local Market Integrity ${Math.round(st?.tradeIntegrity ?? 82)}%`, isLensHighlight: true };
      } else if (activeLens === 'supply') {
        const foodT = Math.round(st?.foodBalanceT ?? 160);
        const depotCap = Math.round(node?.depotCapacityT ?? 220);
        lensRow = { label: 'Supply & Depot Stock', value: `${foodT} t balance · ${depotCap} t depot cap${terr.underSiege ? ' (SEVERED BY SIEGE)' : ''}`, cls: (terr.underSiege || foodT < 110) ? 'warn' : 'good', isLensHighlight: true };
      } else if (activeLens === 'economy_wealth') {
        const prosp = Math.round(st?.prosperityPct ?? (node?.tier === 'capital' ? 82 : 62));
        const dev = Math.round(st?.devastation ?? st?.devastationPct ?? 0);
        lensRow = { label: 'Wealth & Prosperity', value: `${prosp}% Prosperity${dev > 0 ? ` · ${dev}% War Devastation` : ' · Intact Tax Base'}`, cls: dev >= 20 ? 'warn' : (prosp >= 75 ? 'good' : ''), isLensHighlight: true };
      } else if (activeLens === 'military_garrison') {
        const readiness = Math.round(st?.garrisonReadiness ?? 84);
        lensRow = { label: 'Fortress & Garrison', value: `Tier ${node?.fortLevel ?? 1}/5 Walls · ${garrisonLabel} · ${readiness}% Readiness`, cls: terr.underSiege ? 'warn' : 'good', isLensHighlight: true };
      } else if (activeLens === 'pops_unrest') {
        const unrest = Math.round(st?.unrest ?? 12);
        const scarcity = Math.round(st?.scarcityLevel ?? 10);
        lensRow = { label: 'POPs & Unrest Risk', value: `${(node?.population || 0).toLocaleString()} souls · ${unrest}% Unrest · ${scarcity}% Scarcity${unrest >= 70 ? ' (REVOLT RISK)' : ''}`, cls: unrest >= 45 ? 'warn' : 'good', isLensHighlight: true };
      } else if (activeLens === 'weather') {
        const isWin = Boolean(s.weather?.isWinter);
        const elev = Math.round(node?.elevationM ?? 280);
        const snowZone = isWin || elev >= 1400;
        lensRow = { label: 'Weather & March Impact', value: `${s.weather?.season || 'Late Autumn'} · ${snowZone ? 'Snowfront (-25% march speed)' : 'Clear Roads (100% march speed)'} · ${elev} m`, cls: snowZone ? 'warn' : 'good', isLensHighlight: true };
      } else if (activeLens === 'diplomacy') {
        const focal = spec.focalPolityId || 'garamov_domain';
        const polRel = terr.legalOwnerId === focal ? 'Focal Sovereign Realm' : (terr.activeWarId ? 'Active Belligerent (At War)' : 'Diplomatic Relation Active');
        lensRow = { label: 'Diplomatic Posture', value: `${polRel} · Ruler: ${terr.rulerName}`, cls: terr.activeWarId ? 'warn' : '', isLensHighlight: true };
      } else if (activeLens === 'wars_occupation') {
        lensRow = { label: 'Theater Status', value: terr.underSiege ? `Under Active Siege (Day ${terr.activeSiege?.daysElapsed ?? 0})` : (terr.isOccupied ? `Military Occupation by ${terr.occupierName}` : (terr.activeWarId ? 'Active Belligerent Territory' : 'At Peace')), cls: (terr.underSiege || terr.isOccupied || terr.activeWarId) ? 'warn' : 'good', isLensHighlight: true };
      } else if (activeLens === 'frontier_writs') {
        const permitted = (s.politics?.domainPermits || []).includes(terr.legalOwnerId);
        lensRow = { label: 'Frontier Writ Status', value: node?.closedFrontier ? '565 km Closed Domain Frontier (Eldar Writ Required)' : (permitted ? 'Active Domain Transit Permit Granted' : 'Open External Corridor'), cls: node?.closedFrontier ? 'good' : '', isLensHighlight: true };
      } else if (activeLens === 'terrain') {
        lensRow = { label: 'Terrain & Elevation', value: `${String(node?.terrain || 'highlands').replace(/_/g, ' ')} · ${Math.round(node?.elevationM ?? 260)} m · Def Bonus +${Math.min(45, (node?.fortLevel || 1) * 8)}%`, isLensHighlight: true };
      } else if (activeLens === 'fog_of_war') {
        lensRow = { label: 'Epistemic Intelligence', value: intelTag, cls: isDirectSight ? 'good' : 'warn', isLensHighlight: true };
      } else if (activeLens === 'locations_24k') {
        lensRow = { label: 'Survey Registry', value: `${node?.isCanonical !== false ? 'Canonical Seat' : 'Expanded Survey Site'} · ${terr.legalOwnerName}`, isLensHighlight: true };
      } else if (activeLens === 'parchment_atlas') {
        lensRow = { label: 'Imperial Cartography', value: `${terr.legalOwnerName} · ${node?.region || 'Continental Atlas'}`, isLensHighlight: true };
      } else {
        lensRow = { label: 'Realm Sovereignty', value: `${terr.legalOwnerName} · ${terr.rulerName} · ${String(node?.kind || 'Holding')}`, cls: terr.isOccupied ? 'warn' : '', isLensHighlight: true };
      }

      const rows = [
        ...(lensRow ? [lensRow] : []),
        { label: 'Legal Owner', value: `${terr.legalOwnerName} (${terr.rulerName})` },
        ...(terr.isOccupied ? [{ label: 'Military Occupier', value: `${terr.occupierName} (Temporary Occupation — War ${terr.activeWarId || 'Active'})`, cls: 'warn' }] : []),
        ...(terr.underSiege ? [{ label: 'Active Siege', value: `Day ${terr.activeSiege?.daysElapsed ?? 0} · Walls ${terr.activeSiege?.wallIntegrityPct ?? 90}% · Granary ${terr.activeSiege?.defenderGranaryDays ?? 21}d`, cls: 'warn' }] : []),
        { label: 'Garrison', value: garrisonLabel },
        { label: 'Fortification / Terrain', value: `Tier ${node?.fortLevel ?? 1}/5 · ${String(node?.terrain || 'highlands').replace(/_/g, ' ')}` },
        ...(st ? [{ label: 'Unrest / Scarcity', value: `${Math.round(st.unrest ?? 0)}% unrest · ${Math.round(st.scarcityLevel ?? 0)}% scarcity`, cls: (st.unrest >= 45 || st.scarcityLevel >= 40) ? 'warn' : 'good' }] : []),
        ...(terr.claims.length ? [{ label: 'Registered Claims', value: terr.claims.map(cid => POLITIES.find(p => p.id === cid)?.name || cid).join(', ') }] : []),
        { label: 'Intelligence Confidence', value: intelTag }
      ];
      return {
        title: terr.name,
        lens: activeLens,
        badge: terr.isOccupied ? `OCCUPIED · ${terr.occupierName}` : terr.underSiege ? 'UNDER SIEGE' : terr.legalOwnerName,
        rows
      };
    }
  }

  if (canonTerm) {
    const known = CANON_TERM_DEFINITIONS[canonTerm];
    if (known) {
      return {
        title: known.title,
        badge: known.tag,
        summary: known.summary,
        action: { label: 'Search Story Card Archive', action: 'open-canon-search', query: known.cardQuery }
      };
    }
    const card = STORY_CARDS.find(c => c.id === canonTerm) ||
      storyCardBridge.searchCards(canonTerm, { limit: 1 })[0];
    if (card) {
      return {
        title: card.title,
        badge: card.type || 'Canon Story Card',
        summary: String(card.entry || '').slice(0, 220) + (String(card.entry || '').length > 220 ? '…' : ''),
        action: { label: 'Open in Story Card Archive', action: 'open-canon-search', query: card.title }
      };
    }
    const polity = Array.isArray(POLITIES) ? POLITIES.find(p => p.id === canonTerm) : POLITIES?.[canonTerm];
    if (polity) {
      return {
        title: polity.name,
        badge: 'Continental Polity',
        summary: polity.summary || `${polity.name} — active realm among the Thirteen Polities.`
      };
    }
  }

  return null;
}

export function renderTooltipHTML(data) {
  if (!data) return '';
  return `
    <div class="ck-tt-head">
      <strong>${esc(data.title)}</strong>
      ${data.badge ? `<span class="ck-tt-badge">${esc(data.badge)}</span>` : ''}
    </div>
    ${data.summary ? `<p class="ck-tt-summary">${esc(data.summary)}</p>` : ''}
    ${Array.isArray(data.rows) && data.rows.length ? `
      <div class="ck-tt-rows">
        ${data.rows.map(r => `
          <div class="ck-tt-row">
            <span>${esc(r.label)}</span>
            <strong class="${r.cls || ''}">${esc(r.value)}</strong>
          </div>
        `).join('')}
      </div>
    ` : ''}
    ${Array.isArray(data.links) && data.links.length ? `
      <div class="ck-tt-links">
        <span>Canon:</span>
        ${data.links.map(l => `<button type="button" class="ck-tt-link" data-canon-term="${esc(l.canonTerm)}">${esc(l.label)}</button>`).join('')}
      </div>
    ` : ''}
    ${data.action ? `
      <div class="ck-tt-footer">
        <button type="button" class="ck-tt-action" data-tt-action="${esc(data.action.action)}" data-tt-target="${esc(data.action.target || '')}" data-tt-query="${esc(data.action.query || '')}">
          ${esc(data.action.label)} →
        </button>
        <small class="ck-tt-hint">Hold 0.35s to lock</small>
      </div>
    ` : ''}
  `;
}

export function initTooltipEngine(getApp) {
  if (typeof document === 'undefined') {
    return { show() {}, hide() {}, destroy() {} };
  }

  let box = document.getElementById('ckTooltipContainer');
  if (!box) {
    box = document.createElement('div');
    box.id = 'ckTooltipContainer';
    box.className = 'ck-tooltip';
    box.setAttribute('role', 'tooltip');
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
  }

  let currentTrigger = null;
  let hoverTimer = null;
  let lockTimer = null;
  let locked = false;

  const clearTimers = () => {
    if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
    if (lockTimer) { clearTimeout(lockTimer); lockTimer = null; }
  };

  const hide = (force = false) => {
    if (locked && !force) return;
    clearTimers();
    locked = false;
    currentTrigger = null;
    box.classList.remove('visible', 'locked');
    box.setAttribute('aria-hidden', 'true');
  };

  const positionNear = (rect) => {
    const pad = 10;
    const bw = Math.min(340, window.innerWidth - 20);
    let left = Math.max(pad, Math.min(rect.left, window.innerWidth - bw - pad));
    let top = rect.bottom + 8;
    const estH = box.offsetHeight || 190;
    if (top + estH > window.innerHeight - 16) {
      top = Math.max(pad, rect.top - estH - 8);
    }
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  };

  const showForElement = (triggerEl) => {
    const app = getApp?.();
    const sim = app?.sim;
    if (!sim || !triggerEl) return;
    const data = buildTooltipDataForTarget(sim, {
      metric: triggerEl.dataset.tooltipMetric || '',
      canonTerm: triggerEl.dataset.canonTerm || ''
    });
    if (!data) return;

    currentTrigger = triggerEl;
    box.innerHTML = renderTooltipHTML(data);
    box.classList.add('visible');
    box.setAttribute('aria-hidden', 'false');
    positionNear(triggerEl.getBoundingClientRect());

    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => {
      if (currentTrigger === triggerEl) {
        locked = true;
        box.classList.add('locked');
      }
    }, 350);
  };

  const onPointerOver = (e) => {
    const inBox = e.target.closest?.('#ckTooltipContainer');
    if (inBox) return;
    const trigger = e.target.closest?.('[data-tooltip-metric], [data-canon-term]');
    if (!trigger) return;
    if (trigger === currentTrigger) return;
    clearTimers();
    locked = false;
    box.classList.remove('locked');
    hoverTimer = setTimeout(() => showForElement(trigger), 110);
  };

  const onPointerOut = (e) => {
    const related = e.relatedTarget;
    if (related && (related.closest?.('#ckTooltipContainer') || related.closest?.('[data-tooltip-metric], [data-canon-term]') === currentTrigger)) {
      return;
    }
    if (!locked) {
      clearTimers();
      setTimeout(() => {
        if (!box.matches(':hover') && !locked) hide(true);
      }, 90);
    }
  };

  const onBoxClick = (e) => {
    const canonLink = e.target.closest?.('[data-canon-term]');
    if (canonLink && box.contains(canonLink)) {
      e.preventDefault();
      e.stopPropagation();
      const app = getApp?.();
      const data = buildTooltipDataForTarget(app?.sim, { canonTerm: canonLink.dataset.canonTerm });
      if (data) {
        locked = true;
        box.innerHTML = renderTooltipHTML(data);
        box.classList.add('visible', 'locked');
      }
      return;
    }
    const actionBtn = e.target.closest?.('[data-tt-action]');
    if (!actionBtn) return;
    e.preventDefault();
    const app = getApp?.();
    const act = actionBtn.dataset.ttAction;
    const target = actionBtn.dataset.ttTarget;
    const query = actionBtn.dataset.ttQuery;
    hide(true);
    if (!app) return;
    if (act === 'open-drawer' && target) {
      app.openDrawer(target);
    } else if (act === 'open-canon-search') {
      if (app.uiFilters) app.uiFilters.cardQuery = query || '';
      app.openDrawer('encyclopedia');
    }
  };

  const onDocClick = (e) => {
    const inBox = e.target.closest?.('#ckTooltipContainer');
    if (inBox) return;
    const trigger = e.target.closest?.('[data-tooltip-metric], [data-canon-term]');
    if (trigger) {
      if (trigger === currentTrigger && box.classList.contains('visible')) {
        locked = true;
        box.classList.add('locked');
      } else {
        clearTimers();
        showForElement(trigger);
        locked = true;
        box.classList.add('locked');
      }
      return;
    }
    hide(true);
  };

  const onFocusIn = (e) => {
    const trigger = e.target.closest?.('[data-tooltip-metric], [data-canon-term]');
    if (!trigger) return;
    clearTimers();
    showForElement(trigger);
  };

  const onFocusOut = (e) => {
    const related = e.relatedTarget;
    if (related && (related.closest?.('#ckTooltipContainer') || related.closest?.('[data-tooltip-metric], [data-canon-term]') === currentTrigger)) {
      return;
    }
    if (!locked) {
      hide(true);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && box.classList.contains('visible')) {
      hide(true);
    }
  };

  document.addEventListener('mouseover', onPointerOver);
  document.addEventListener('mouseout', onPointerOut);
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('focusout', onFocusOut);
  document.addEventListener('keydown', onKeyDown);
  box.addEventListener('click', onBoxClick);
  document.addEventListener('pointerdown', onDocClick);

  return {
    show: showForElement,
    hide,
    destroy() {
      clearTimers();
      document.removeEventListener('mouseover', onPointerOver);
      document.removeEventListener('mouseout', onPointerOut);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown);
      box.removeEventListener('click', onBoxClick);
      document.removeEventListener('pointerdown', onDocClick);
    }
  };
}

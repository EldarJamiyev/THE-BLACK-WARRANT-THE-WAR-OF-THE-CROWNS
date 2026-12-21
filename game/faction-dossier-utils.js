/**
 * Pure helpers for Imperial Faction Military Quick-Filtering and Formatted Text Dossier Export.
 * Zero runtime dependencies; shared by index.html and unit tests.
 */

export const MILITARY_STRENGTH_FILTERS = Object.freeze([
  { id: 'all', label: 'All Realms', minTroops: 0, maxTroops: Infinity, description: 'Show all nine canonical realms and autonomous domains.' },
  { id: 'major', label: 'Major (≥25k)', minTroops: 25000, maxTroops: Infinity, description: 'Major continental powers fielding 25,000 or more standing troops.' },
  { id: 'regional', label: 'Regional (10k–24k)', minTroops: 10000, maxTroops: 24999, description: 'Crown and regional hosts between 10,000 and 24,999 standing troops.' },
  { id: 'cadre', label: 'Elite / Cadre (<10k)', minTroops: 0, maxTroops: 9999, description: 'Compact sovereign enclaves and elite professional cadres under 10,000 troops.' }
]);

const FILTER_MAP = new Map(MILITARY_STRENGTH_FILTERS.map((f) => [f.id, f]));

/**
 * Parse a numeric standing-troop figure from a polity record and optional lore override.
 * Preserves canonical Garamov Domain standing totals (1,700 = 1,000 Black Banner + 700 Domain Wardens)
 * and parses range labels (e.g. "26,000–32,000 Men" -> 29,000) deterministically.
 */
export function resolveStandingTroopCount(polity, lore = null) {
  if (!polity) return 0;
  const rawNumeric = Number(polity.standingArmy);
  if (Number.isFinite(rawNumeric) && rawNumeric > 0) {
    return Math.round(rawNumeric);
  }
  const label = String(lore?.strengthLabel || '');
  const nums = label.match(/\d[\d,]*/g)?.map((s) => Number(s.replace(/,/g, ''))).filter((n) => Number.isFinite(n)) || [];
  if (nums.length >= 2) return Math.round((nums[0] + nums[1]) / 2);
  if (nums.length === 1) return Math.round(nums[0]);
  return 0;
}

/**
 * Classify a polity's military strength tier from its standing troop count.
 */
export function classifyMilitaryStrength(troops) {
  const count = Math.max(0, Math.round(Number(troops) || 0));
  if (count >= 25000) {
    return { tier: 'major', tierLabel: 'Major Imperial Power', shortBadge: 'Major' };
  }
  if (count >= 10000) {
    return { tier: 'regional', tierLabel: 'Crown / Regional Host', shortBadge: 'Regional' };
  }
  return { tier: 'cadre', tierLabel: 'Sovereign Elite Cadre', shortBadge: 'Elite Cadre' };
}

/**
 * Filter and optionally sort realms by military strength tier, standing troop size threshold, and sort order.
 */
export function filterAndSortFactions(factions = [], options = {}, loreMap = {}) {
  const {
    strengthTier = 'all',
    minTroops = 0,
    sortByStrength = false
  } = options || {};

  const tierSpec = FILTER_MAP.get(strengthTier) || MILITARY_STRENGTH_FILTERS[0];
  const minThreshold = Math.max(0, Number(minTroops) || 0);

  const enriched = factions.map((polity, index) => {
    const lore = loreMap?.[polity.id] || null;
    const standingTroops = resolveStandingTroopCount(polity, lore);
    const classification = classifyMilitaryStrength(standingTroops);
    return {
      polity,
      index,
      standingTroops,
      strengthLabel: lore?.strengthLabel || `${standingTroops.toLocaleString('en-US')} Troops`,
      ...classification
    };
  });

  const filtered = enriched.filter((item) => {
    if (tierSpec.id !== 'all') {
      if (item.standingTroops < tierSpec.minTroops || item.standingTroops > tierSpec.maxTroops) {
        return false;
      }
    }
    if (item.standingTroops < minThreshold) return false;
    return true;
  });

  if (sortByStrength) {
    filtered.sort((a, b) => (b.standingTroops - a.standingTroops) || (a.index - b.index));
  } else {
    filtered.sort((a, b) => a.index - b.index);
  }

  return filtered;
}

/**
 * Build a deterministic, filesystem-safe filename for a faction dossier text export.
 */
export function buildFactionDossierFilename(polity) {
  const raw = String(polity?.id || polity?.name || 'imperial-faction')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'imperial-faction';
  return `black-warrant-faction-dossier-${raw}.txt`;
}

/**
 * Format an imperial faction's full dossier and military statistics as a clean plain-text archive summary.
 */
export function formatFactionDossierText(polity, context = {}) {
  if (!polity) return '';
  const {
    lore = null,
    crest = null,
    settlements = [],
    characters = [],
    timelineEvents = []
  } = context;

  const standingTroops = resolveStandingTroopCount(polity, lore);
  const { tierLabel } = classifyMilitaryStrength(standingTroops);
  const liveStates = context.settlementStates || context.state?.livingRealm?.settlementStates || null;
  const politySettlements = settlements
    .filter((s) => (liveStates?.[s.id]?.ownerPolityId || s.polityId) === polity.id)
    .map((s) => {
      const liveSt = liveStates?.[s.id];
      return liveSt && Number.isFinite(Number(liveSt.garrisonStrength))
        ? { ...s, garrison: Math.round(Number(liveSt.garrisonStrength)) }
        : s;
    });
  const totalGarrison = politySettlements.reduce((sum, s) => sum + (Number(s.garrison) || 0), 0);
  const totalSurveyedPop = politySettlements.reduce((sum, s) => sum + (Number(s.population) || 0), 0);
  const topHoldings = [...politySettlements]
    .sort((a, b) => (Number(b.garrison) || 0) - (Number(a.garrison) || 0) || (Number(b.population) || 0) - (Number(a.population) || 0))
    .slice(0, 6);
  const polityChars = characters
    .filter((c) => c.polityId === polity.id || c.polity === polity.id)
    .slice(0, 8);
  const relevantEvents = timelineEvents.filter((ev) => Array.isArray(ev.polityIds) && ev.polityIds.includes(polity.id));

  const lines = [
    '========================================================================',
    'THE BLACK WARRANT: THE WAR OF THE CROWNS — IMPERIAL FACTION DOSSIER',
    '========================================================================',
    '',
    `REALM / POLITY    : ${polity.name}`,
    `CLASSIFICATION    : ${polity.kind || 'Imperial Polity'}`,
    `HERALDIC EMBLEM   : ${polity.emblem || crest?.label || 'Unrecorded'}`,
    `MOTTO             : "${polity.motto || ''}"`,
    `SOVEREIGN RULER   : ${polity.rulerName || 'Disputed / Interregnum'}`,
    `CAPITAL SEAT      : ${polity.capitalName || 'Unknown'}`,
    `POPULATION        : ${Number(polity.population || totalSurveyedPop || 0).toLocaleString('en-US')}`,
    '',
    'MILITARY STRENGTH & STANDING FORCES',
    '------------------------------------------------------------------------',
    `MILITARY TIER     : ${tierLabel}`,
    `STANDING FORCE    : ${lore?.strengthLabel || `${standingTroops.toLocaleString('en-US')} Troops`}`,
    `NUMERIC ESTIMATE  : ${standingTroops.toLocaleString('en-US')} standing troops`,
    `SURVEYED GARRISONS: ${totalGarrison.toLocaleString('en-US')} across ${politySettlements.length} surveyed seat(s)`
  ];

  if (crest?.troopComposition) {
    lines.push(`TROOP COMPOSITION : ${crest.troopComposition}`);
  }

  if (polity.id === 'garamov_domain') {
    lines.push(
      'DOMAIN BENCHMARKS : 18,240 km² · 565.0 km Closed Frontier · 121 Pillars · 387 Cairns · 31 Watch Stations',
      'READINESS CADENCE : 200 active cadre (Day 1) · 420 in 24h · 650 in 72h · 800 in 7d · 1,000 total Black Banner + 700 Domain Wardens'
    );
  }

  if (Array.isArray(lore?.bonuses) && lore.bonuses.length) {
    lines.push('', 'UNIQUE MILITARY & STRATEGIC BONUSES', '------------------------------------------------------------------------');
    for (const bonus of lore.bonuses) {
      lines.push(`- ${bonus.title}: ${bonus.detail}`);
    }
  }

  if (topHoldings.length) {
    lines.push('', 'KEY FORTIFIED SEATS & GARRISONS', '------------------------------------------------------------------------');
    for (const seat of topHoldings) {
      lines.push(
        `- ${seat.name} (${seat.kind || seat.tier || 'Seat'} · Fort Tier ${seat.fortLevel ?? 1}) — Garrison: ${Number(seat.garrison || 0).toLocaleString('en-US')} | Pop: ${Number(seat.population || 0).toLocaleString('en-US')}`
      );
    }
  }

  if (polityChars.length) {
    lines.push('', 'PRINCIPAL COMMANDERS & COURT FIGURES', '------------------------------------------------------------------------');
    for (const ch of polityChars) {
      lines.push(`- ${ch.name}${ch.role || ch.title ? ` — ${ch.role || ch.title}` : ''}`);
    }
  }

  if (lore?.history || crest?.dynasticHistory) {
    lines.push('', 'HISTORICAL & DYNASTIC BACKGROUND', '------------------------------------------------------------------------');
    if (lore?.history) lines.push(lore.history);
    if (crest?.dynasticHistory && crest.dynasticHistory !== lore?.history) {
      lines.push('', `Dynastic Note: ${crest.dynasticHistory}`);
    }
  }

  if (relevantEvents.length) {
    lines.push('', 'CONTINENTAL COMPACT & SUCCESSION MILESTONES', '------------------------------------------------------------------------');
    for (const ev of relevantEvents) {
      lines.push(`- [${ev.era}] ${ev.title}`);
      if (ev.significance) lines.push(`  Bearing: ${ev.significance}`);
    }
  }

  lines.push(
    '',
    '------------------------------------------------------------------------',
    'Campaign Anchor: Campaign Day 1 · Late Autumn · 06:00 (Dawn Watch) · 4 of 7 Electors required',
    'Exported from The Black Warrant: The War of the Crowns (Pure-2D Archive)',
    '========================================================================'
  );

  return lines.join('\n');
}

const FISCAL_REVENUE_PROFILES = Object.freeze({
  garamov_domain: { annualRate: 0.42, sourceLabel: 'Frostgate Customs & Ironvale Charters' },
  garam: { annualRate: 0.44, sourceLabel: 'Rimegard Timber-Sledge Tolls & Northern Tribute' },
  valedorn: { annualRate: 0.56, sourceLabel: 'Lion Crown Customs Houses & Imperial Mints' },
  ashen: { annualRate: 0.52, sourceLabel: 'Quillspire Excise Ledgers & Foundry Tariffs' },
  steppe: { annualRate: 0.36, sourceLabel: 'Ordu-Tengir Remount Levies & Caravan Escort Dues' },
  avarran: { annualRate: 0.46, sourceLabel: 'Grey Pass Customs Galleries & Alpine Tariffs' },
  ordel: { annualRate: 0.58, sourceLabel: 'Tiravel River Locks & Grain-Credit Syndicates' },
  skeld: { annualRate: 0.50, sourceLabel: 'Kraken Reach Maritime Duties & Salt Convoys' },
  thornwald: { annualRate: 0.40, sourceLabel: 'Thornhall Timber Charters & Woodland Tolls' }
});

/**
 * Resolve canonical surveyed geographic area in km² for a polity.
 */
export function resolveGeographicAreaKm2(polity) {
  if (!polity) return 0;
  const raw = Number(polity.areaKm2);
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
}

/**
 * Derive deterministic treasury reserve and estimated annual/monthly revenue (in Silver Marks)
 * grounded directly in each polity's canonical treasurySM and fiscal profile.
 */
export function resolveTreasuryRevenue(polity) {
  if (!polity) {
    return {
      treasurySM: 0,
      annualRevenueSM: 0,
      monthlyRevenueSM: 0,
      sourceLabel: 'Imperial Treasury'
    };
  }
  const treasurySM = Math.max(0, Math.round(Number(polity.treasurySM) || 0));
  const profile = FISCAL_REVENUE_PROFILES[polity.id] || {
    annualRate: 0.44,
    sourceLabel: 'Provincial Customs & Crown Levies'
  };
  const annualRevenueSM = Math.round(treasurySM * profile.annualRate);
  const monthlyRevenueSM = Math.round(annualRevenueSM / 12);
  return {
    treasurySM,
    annualRevenueSM,
    monthlyRevenueSM,
    sourceLabel: profile.sourceLabel
  };
}

function buildComparisonMetric(id, label, unit, leftValue, rightValue, meta = {}) {
  const lv = Math.max(0, Number(leftValue) || 0);
  const rv = Math.max(0, Number(rightValue) || 0);
  const maxVal = Math.max(lv, rv, 1);
  const delta = lv - rv;
  const absDelta = Math.abs(delta);
  const leader = delta > 0 ? 'left' : delta < 0 ? 'right' : 'tie';
  const smaller = Math.min(lv, rv);
  const ratio = smaller > 0 ? Number((maxVal / smaller).toFixed(2)) : (maxVal > 0 ? Infinity : 1);
  return {
    id,
    label,
    unit,
    leftValue: lv,
    rightValue: rv,
    leftPct: Math.round((lv / maxVal) * 100),
    rightPct: Math.round((rv / maxVal) * 100),
    delta,
    absDelta,
    leader,
    ratio,
    ...meta
  };
}

/**
 * Compare standing troops, treasury revenue, and geographic area across any two polities/empires.
 */
export function compareRealms(leftPolity, rightPolity, loreMap = {}) {
  if (!leftPolity || !rightPolity) return null;

  const leftLore = loreMap?.[leftPolity.id] || null;
  const rightLore = loreMap?.[rightPolity.id] || null;

  const leftTroops = resolveStandingTroopCount(leftPolity, leftLore);
  const rightTroops = resolveStandingTroopCount(rightPolity, rightLore);
  const leftClass = classifyMilitaryStrength(leftTroops);
  const rightClass = classifyMilitaryStrength(rightTroops);

  const leftFiscal = resolveTreasuryRevenue(leftPolity);
  const rightFiscal = resolveTreasuryRevenue(rightPolity);

  const leftArea = resolveGeographicAreaKm2(leftPolity);
  const rightArea = resolveGeographicAreaKm2(rightPolity);

  const leftPop = Math.max(0, Math.round(Number(leftPolity.population) || 0));
  const rightPop = Math.max(0, Math.round(Number(rightPolity.population) || 0));

  const metrics = [
    buildComparisonMetric('standing_troops', 'Standing Troops', 'troops', leftTroops, rightTroops, {
      leftDisplay: `${leftTroops.toLocaleString('en-US')} troops`,
      rightDisplay: `${rightTroops.toLocaleString('en-US')} troops`,
      leftSub: leftLore?.strengthLabel || leftClass.tierLabel,
      rightSub: rightLore?.strengthLabel || rightClass.tierLabel
    }),
    buildComparisonMetric('treasury_revenue', 'Treasury Revenue', 'SM/yr', leftFiscal.annualRevenueSM, rightFiscal.annualRevenueSM, {
      leftDisplay: `${leftFiscal.annualRevenueSM.toLocaleString('en-US')} SM / yr`,
      rightDisplay: `${rightFiscal.annualRevenueSM.toLocaleString('en-US')} SM / yr`,
      leftSub: `${leftFiscal.monthlyRevenueSM.toLocaleString('en-US')} SM/mo · ${leftFiscal.treasurySM.toLocaleString('en-US')} SM reserve`,
      rightSub: `${rightFiscal.monthlyRevenueSM.toLocaleString('en-US')} SM/mo · ${rightFiscal.treasurySM.toLocaleString('en-US')} SM reserve`,
      leftReserveSM: leftFiscal.treasurySM,
      rightReserveSM: rightFiscal.treasurySM,
      leftMonthlySM: leftFiscal.monthlyRevenueSM,
      rightMonthlySM: rightFiscal.monthlyRevenueSM,
      leftSource: leftFiscal.sourceLabel,
      rightSource: rightFiscal.sourceLabel
    }),
    buildComparisonMetric('geographic_area', 'Geographic Area', 'km²', leftArea, rightArea, {
      leftDisplay: `${leftArea.toLocaleString('en-US')} km²`,
      rightDisplay: `${rightArea.toLocaleString('en-US')} km²`,
      leftSub: `${leftPop.toLocaleString('en-US')} residents · ${leftArea > 0 ? Math.round((leftTroops / leftArea) * 1000).toLocaleString('en-US') : 0} troops / 1,000 km²`,
      rightSub: `${rightPop.toLocaleString('en-US')} residents · ${rightArea > 0 ? Math.round((rightTroops / rightArea) * 1000).toLocaleString('en-US') : 0} troops / 1,000 km²`
    })
  ];

  const leftLeads = metrics.filter((m) => m.leader === 'left').map((m) => m.label);
  const rightLeads = metrics.filter((m) => m.leader === 'right').map((m) => m.label);

  return {
    sameRealm: leftPolity.id === rightPolity.id,
    left: {
      polity: leftPolity,
      standingTroops: leftTroops,
      strengthLabel: leftLore?.strengthLabel || `${leftTroops.toLocaleString('en-US')} Troops`,
      tierLabel: leftClass.tierLabel,
      ...leftFiscal,
      areaKm2: leftArea,
      population: leftPop
    },
    right: {
      polity: rightPolity,
      standingTroops: rightTroops,
      strengthLabel: rightLore?.strengthLabel || `${rightTroops.toLocaleString('en-US')} Troops`,
      tierLabel: rightClass.tierLabel,
      ...rightFiscal,
      areaKm2: rightArea,
      population: rightPop
    },
    metrics,
    leftLeads,
    rightLeads
  };
}


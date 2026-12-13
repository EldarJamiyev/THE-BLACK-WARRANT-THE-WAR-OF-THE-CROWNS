/**
 * Phase 4.7 — Illustrated Sovereign Annals Book Exporter + Shareable Campaign Seeds & Rulesets
 * (game/annals-exporter.js)
 *
 * Features:
 *   1. Deterministic 8-char shareable campaign seed codes (e.g. `BW-424242`, `BW-919191`).
 *   2. Custom Campaign Rulesets (Harsh Winter Logistics, Ironman Single-Slot) + bespoke Day 1
 *      opening briefings for all 5 playable sovereign starts (always preserving Eldar's 100/100 canon!).
 *   3. Self-contained printable HTML & Markdown Sovereign Annals Book exporters covering opening
 *      state, decrees, treaties, battles, 12-principal provenance memories, and Elector roll call.
 */

import { formatCanonicalNumber } from './i18n.js';
import { computeAllElectorBreakdowns } from './political-registry.js';
import { PERSISTENT_PRINCIPAL_IDS, getVisibleProvenanceLedger } from './persistent-npc-memory.js';

export const DEFAULT_CUSTOM_RULESET = Object.freeze({
  harshWinter: false,
  ironmanSingleSlot: false
});

export const SOVEREIGN_START_BRIEFINGS = Object.freeze({
  eldar_garamov: {
    id: 'eldar_garamov',
    name: 'Grand Duke Eldar Garamov',
    seat: 'Blackthorne Keep (Garamov Domain)',
    summary: 'Campaign Day 1 · 06:00 Dawn Watch. Hold 18,240 km² and 565 km of closed mountain frontier with 200 active Black Banner central cadre (1,000 sworn) and 1,900 t winter grain while couriers carry word north from Valedorn.'
  },
  rovan_iii: {
    id: 'rovan_iii',
    name: 'King Rovan III of Garam',
    seat: 'Rimegard (Garam Empire)',
    summary: 'Command the 26,000–32,000 Garam Imperial Army across the snowy northern crownlands while respecting House Garamov’s First Compact autonomy and Eldar Garamov’s unmatched stature.'
  },
  isolde_valemont: {
    id: 'isolde_valemont',
    name: 'Queen Isolde Valemont',
    seat: 'Valedorn (High Throne Capital)',
    summary: 'Assemble four of seven Electors in the turbulent Valedorn Interregnum against rival claimants while weighing whether to seek Eldar Garamov’s lawful recognition.'
  },
  elsbeth_goldmere: {
    id: 'elsbeth_goldmere',
    name: 'Countess Elsbeth of Goldmere',
    seat: 'Goldmere (Granary of the Crownlands)',
    summary: 'Wield river-barge grain contracts and harvest leverage across the Seven Electors as late autumn frost closes northern passes.'
  },
  othmar_veyrmark: {
    id: 'othmar_veyrmark',
    name: 'Grand Duke Othmar of Veyrmark',
    seat: 'Silvercross (Independent Crown-State)',
    summary: 'Safeguard Veyrmark neutrality and Silvercross clearinghouse solvency while conditioning your Electoral seal on constitutional restraint.'
  }
});

/**
 * Format a numeric campaign seed into a shareable 9-char code (`BW-XXXXXX`).
 */
export function formatCampaignSeedCode(seedInt) {
  const clean = Math.abs(Math.floor(Number(seedInt) || 424242)) % 1000000;
  return `BW-${String(clean).padStart(6, '0')}`;
}

/**
 * Parse a shareable campaign seed code (`BW-424242`, `424242`, or arbitrary string)
 * deterministically into a positive integer seed.
 */
export function parseCampaignSeedCode(rawCode) {
  const s = String(rawCode || '').trim().toUpperCase();
  const numMatch = s.match(/^(?:BW-)?(\d{1,9})$/);
  if (numMatch) {
    return Math.max(1, parseInt(numMatch[1], 10));
  }
  if (!s) return 424242;
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.max(1, (hash >>> 0) % 999999);
}

function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/**
 * Build a clean, self-contained Markdown Chronicle Book of the player's campaign.
 */
export function buildSovereignAnnalsMarkdown(state) {
  if (!state) return '# The Sovereign Annals — Unavailable\n';
  const day = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const seedCode = formatCampaignSeedCode(state.meta?.seed || 424242);
  const sovereignId = state.meta?.playerCharacterId || 'eldar_garamov';
  const briefing = SOVEREIGN_START_BRIEFINGS[sovereignId] || SOVEREIGN_START_BRIEFINGS.eldar_garamov;
  const eco = state.economy || {};
  const bb = state.logistics?.blackBanner || {};
  const quorum = computeAllElectorBreakdowns(state);
  const treaties = state.politics?.activeTreaties || [];
  const chronicle = (state.chronicleLog || []).slice(0, 40);
  const ruleset = state.meta?.ruleset || DEFAULT_CUSTOM_RULESET;

  const lines = [
    '# THE BLACK WARRANT: THE WAR OF THE CROWNS',
    `## Sovereign Annals Book — Day ${day} (${state.weather?.season || 'Late Autumn'})`,
    '',
    `- **Sovereign:** ${briefing.name} (${briefing.seat})`,
    `- **Campaign Seed:** \`${seedCode}\``,
    `- **Ruleset:** Harsh Winter = ${ruleset.harshWinter ? 'ON' : 'OFF'} · Ironman Single-Slot = ${ruleset.ironmanSingleSlot ? 'ON' : 'OFF'}`,
    `- **Treasury / Debt:** ${formatCanonicalNumber(eco.treasurySM || 0)} SM / ${formatCanonicalNumber(eco.debtSM || 0)} SM`,
    `- **Winter Granary:** ${formatCanonicalNumber(eco.grainStoresT || 0)} t / ${formatCanonicalNumber(eco.grainCapacityT || 2600)} t`,
    `- **Black Banner:** ${formatCanonicalNumber(bb.mobilizedStrength || 200)} active / ${formatCanonicalNumber(bb.totalSworn || 1000)} sworn (Morale ${Math.round(bb.morale ?? 92)}%)`,
    `- **High Throne Elector Quorum:** ${quorum.pledgedCount} / 7 pledged (${quorum.quorumMet ? '4-of-7 Quorum Met' : `${quorum.votesNeeded} more needed`})`,
    '',
    '## Opening Mandate',
    briefing.summary,
    '',
    '## The Seven Electors Roll Call',
    ...quorum.electors.map(e => `- **${e.name}** (${e.holder}): ${e.support}% support · ${e.isPledged ? 'Pledged' : 'Unpledged'} · Priority: ${e.priorityDomain}`),
    '',
    `## Ratified Bilateral Treaties (${treaties.length})`,
    ...(treaties.length
      ? treaties.map(t => `- **${t.targetPolityName}** [${t.status.toUpperCase()}] (Day ${t.signedDay}–${t.expiresDay}): ${(t.clauses || []).map(c => c.label).join(', ')}`)
      : ['- No bilateral multi-clause treaties sealed yet.']),
    '',
    '## Inner-Circle & Principal Provenance Memories',
    ...PERSISTENT_PRINCIPAL_IDS.flatMap(pid => {
      const ledger = getVisibleProvenanceLedger(state, pid);
      if (!ledger || !ledger.campaignMemories.length) return [];
      return [
        `### ${pid.replace(/_/g, ' ')}`,
        ...ledger.campaignMemories.slice(0, 4).map(m => `- [Day ${m.campaignDay} · ${m.provenance}] ${m.summary}`)
      ];
    }),
    '',
    `## Recent Sovereign Chronicle (${chronicle.length} entries)`,
    ...chronicle.map(c => `- **Day ${c.day || 1} (${c.category || 'Record'}):** ${c.text || ''}`),
    ''
  ];

  return lines.join('\n');
}

/**
 * Build an illuminated, self-contained printable HTML Sovereign Annals Book.
 */
export function buildSovereignAnnalsHTML(state) {
  const md = buildSovereignAnnalsMarkdown(state);
  const day = Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
  const seedCode = formatCampaignSeedCode(state?.meta?.seed || 424242);
  const quorum = computeAllElectorBreakdowns(state || {});
  const eco = state?.economy || {};
  const bb = state?.logistics?.blackBanner || {};
  const treaties = state?.politics?.activeTreaties || [];
  const chronicle = (state?.chronicleLog || []).slice(0, 35);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>The Black Warrant — Sovereign Annals (Day ${day} · ${escapeHtml(seedCode)})</title>
  <style>
    body { margin: 0; padding: 32px; background: #0e1118; color: #ece4d0; font-family: Georgia, "Times New Roman", serif; line-height: 1.55; }
    .book { max-width: 860px; margin: 0 auto; background: #141924; border: 1px solid rgba(212,179,110,0.45); border-radius: 8px; padding: 32px 38px; box-shadow: 0 20px 50px rgba(0,0,0,0.6); }
    h1 { margin: 0 0 4px; color: #e5c67e; letter-spacing: 0.08em; font-size: 26px; }
    h2 { margin: 22px 0 10px; color: #d4b36e; border-bottom: 1px solid rgba(212,179,110,0.28); padding-bottom: 4px; font-size: 16px; text-transform: uppercase; letter-spacing: 0.05em; }
    .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; margin: 16px 0 20px; }
    .tile { background: #0d1119; border: 1px solid rgba(255,255,255,0.08); border-radius: 5px; padding: 10px 12px; }
    .tile small { display: block; color: #a79e89; font-size: 11px; text-transform: uppercase; }
    .tile strong { color: #f2e8cf; font-size: 15px; }
    ul { padding-left: 20px; }
    li { margin-bottom: 5px; font-size: 14px; }
    @media print { body { background: #fff; color: #111; } .book { background: #fff; border-color: #999; box-shadow: none; } h1, h2 { color: #222; } .tile { background: #f6f4ef; } .tile strong { color: #111; } }
  </style>
</head>
<body>
  <article class="book" data-annals-seed="${escapeHtml(seedCode)}" data-annals-day="${day}">
    <h1>THE BLACK WARRANT: THE WAR OF THE CROWNS</h1>
    <div style="color:#b8ad94;font-size:13px">Illuminated Sovereign Annals · Campaign Day ${day} · Seed ${escapeHtml(seedCode)}</div>
    <div class="meta-grid">
      <div class="tile"><small>Treasury</small><strong>${escapeHtml(formatCanonicalNumber(eco.treasurySM || 0))} SM</strong></div>
      <div class="tile"><small>Winter Granary</small><strong>${escapeHtml(formatCanonicalNumber(eco.grainStoresT || 0))} t</strong></div>
      <div class="tile"><small>Black Banner</small><strong>${escapeHtml(formatCanonicalNumber(bb.mobilizedStrength || 200))} / 1,000</strong></div>
      <div class="tile"><small>Elector Quorum</small><strong>${quorum.pledgedCount} / 7 (${quorum.quorumMet ? 'Met' : 'Pending'})</strong></div>
    </div>
    <h2>Seven Electors of the High Throne</h2>
    <ul>
      ${quorum.electors.map(e => `<li><strong>${escapeHtml(e.name)}</strong> (${escapeHtml(e.holder)}) — ${e.support}% · ${e.isPledged ? 'Pledged' : 'Unpledged'}</li>`).join('')}
    </ul>
    <h2>Ratified Treaties (${treaties.length})</h2>
    <ul>
      ${treaties.length ? treaties.map(t => `<li><strong>${escapeHtml(t.targetPolityName)}</strong> (${escapeHtml(t.status)}): ${escapeHtml((t.clauses || []).map(c => c.label).join(', '))}</li>`).join('') : '<li>No bilateral multi-clause treaties sealed yet.</li>'}
    </ul>
    <h2>Sovereign Chronicle (${chronicle.length} Entries)</h2>
    <ul>
      ${chronicle.map(c => `<li><strong>Day ${escapeHtml(c.day || 1)} (${escapeHtml(c.category || 'Record')}):</strong> ${escapeHtml(c.text || '')}</li>`).join('')}
    </ul>
    <details style="margin-top:20px;font-size:12px;color:#9b927e">
      <summary>Plain Markdown Source</summary>
      <pre style="white-space:pre-wrap;background:#0b0e14;padding:12px;border-radius:5px;color:#d6ceb8">${escapeHtml(md)}</pre>
    </details>
  </article>
</body>
</html>`;
}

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
import { getConcludedWarCededHoldings } from './territorial-engine.js';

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
    ...(() => {
      const seenActive = new Set();
      const activeWars = [...(state.livingRealm?.activeWars || []), ...(state.wars || [])]
        .filter(w => w && (!w.status || w.status === 'active') && !seenActive.has(w.id) && (seenActive.add(w.id), true));
      const seenConcluded = new Set();
      const concludedWars = [...(state.livingRealm?.concludedWars || []), ...(state.warHistory || [])]
        .filter(w => w && !seenConcluded.has(w.id) && (seenConcluded.add(w.id), true));
      const warRows = [
        ...activeWars.map(w => {
          const ws = Number.isFinite(w.warScore) ? Math.round(w.warScore) : Math.round(w.warscore || 0);
          return `- **[ACTIVE] ${w.name || w.id}** (Day ${w.startedDay || 1} · Warscore ${ws >= 0 ? '+' : ''}${ws}%)`;
        }),
        ...concludedWars.map(w => {
          const ceded = getConcludedWarCededHoldings(w);
          const cededNames = ceded.map(c => c.holdingName || c.holdingId);
          return `- **[PEACE] ${w.name || w.id}** (Day ${w.startedDay || 1}–${w.endedDay || '?'} · ${cededNames.length ? `Ceded: ${cededNames.join(', ')}` : 'White Peace'})`;
        })
      ];
      return [
        `## Active & Concluded Wars (${activeWars.length + concludedWars.length})`,
        ...(warRows.length ? warRows : ['- No formal wars declared yet.'])
      ];
    })(),
    '',
    ...(() => {
      const battles = collectCampaignBattles(state);
      return [
        `## Recorded Field Battles (${battles.length})`,
        ...(battles.length
          ? battles.slice(-16).map(b => `- **Day ${b.day} · ${b.locationName} (${b.outcome}):** ${b.summary}`)
          : ['- No field battles recorded yet.'])
      ];
    })(),
    '',
    ...(() => {
      const transfers = [];
      for (const [sid, st] of Object.entries(state.livingRealm?.settlementStates || {})) {
        if (st?.occupation?.occupierPolityId && st.occupation.occupierPolityId !== st.ownerPolityId) {
          transfers.push(`- **Day ${st.occupation.occupiedDay ?? st.occupation.startedDay ?? 1} · ${sid}** [OCCUPIED]: ${st.ownerPolityId} → ${st.occupation.occupierPolityId} (Military Occupation${st.interimSteward ? ` · Steward: ${st.interimSteward.name}` : ''})`);
        }
      }
      for (const cw of (state.livingRealm?.concludedWars || [])) {
        const ceded = getConcludedWarCededHoldings(cw);
        for (const item of ceded) {
          transfers.push(`- **Day ${cw.endedDay || cw.outcome?.signedDay || '?'} · ${item.holdingName || item.holdingId}** [CEDED]: ${item.previousOwnerId || 'former sovereign'} → ${item.newOwnerId || 'victor'} (Sealed via ${cw.name || cw.id})`);
        }
      }
      for (const tr of (state.territorialControl?.territorialTransfers || []).slice(-16)) {
        transfers.push(`- **Day ${tr.day} · ${tr.settlementName}** [${String(tr.type).toUpperCase()}]: ${tr.fromPolityId} → ${tr.toPolityId} (${tr.method})`);
      }
      return [
        `## Territorial Occupations & Peace Cessions (${transfers.length})`,
        ...(transfers.length ? transfers.slice(-20) : ['- Continental borders remain at Day 1 Compact baseline.'])
      ];
    })(),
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

function sanitizePdfAscii(text) {
  return String(text == null ? '' : text)
    .replace(/[—–]/g, '-')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[·•◆]/g, '*')
    .replace(/²/g, '^2')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function escapePdfString(text) {
  return sanitizePdfAscii(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapPdfLines(text, maxChars = 88) {
  const clean = sanitizePdfAscii(text).replace(/\n+/g, ' ');
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      line = word.length > maxChars ? word.slice(0, maxChars) : word;
      if (word.length > maxChars) {
        let rest = word.slice(maxChars);
        while (rest.length > 0) {
          lines.push(line);
          line = rest.slice(0, maxChars);
          rest = rest.slice(maxChars);
        }
      }
      continue;
    }
    if (line.length + 1 + word.length <= maxChars) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Build a strictly ascending chronological war record list across Day 1 opening,
 * chronicle events, battle aftermaths, bilateral treaties, and campaign ending.
 */
export function buildChronologicalWarRecordEntries(state) {
  if (!state) return [];
  const sovereignId = state.meta?.playerCharacterId || 'eldar_garamov';
  const briefing = SOVEREIGN_START_BRIEFINGS[sovereignId] || SOVEREIGN_START_BRIEFINGS.eldar_garamov;
  const currentDay = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const raw = [];
  let seq = 0;

  raw.push({
    day: 1,
    hour: 6,
    category: 'Campaign Mandate',
    title: `Dawn Watch Opening — ${briefing.seat}`,
    text: briefing.summary,
    _seq: seq++
  });

  for (const c of (state.chronicleLog || [])) {
    const day = Math.max(1, Math.floor(Number(c?.day || 1)));
    const hour = Math.max(0, Math.min(23, Math.floor(Number(c?.hour ?? 8))));
    const category = String(c?.category || 'Chronicle');
    const title = String(c?.title || `${category} Dispatch`);
    const text = String(c?.text || c?.summary || '').trim();
    if (!text && !c?.title) continue;
    raw.push({ day, hour, category, title, text, _seq: seq++ });
  }

  for (const b of (state.battleAftermaths || [])) {
    const day = Math.max(1, Math.floor(Number(b?.day || 1)));
    const hour = Math.max(0, Math.min(23, Math.floor(Number(b?.hour ?? 15))));
    const loc = b?.locationName || b?.locationId || 'Frontier Engagement';
    const outcome = b?.outcome || 'Battle Concluded';
    const pLoss = Number.isFinite(Number(b?.playerLosses)) ? Number(b.playerLosses) : 0;
    const eLoss = Number.isFinite(Number(b?.enemyLosses)) ? Number(b.enemyLosses) : 0;
    const summary = String(b?.summary || '').trim();
    raw.push({
      day,
      hour,
      category: 'Military Battle',
      title: `${loc} — ${outcome}`,
      text: `Losses: Friendly ${pLoss}, Enemy ${eLoss}.${summary ? ` ${summary}` : ''}`,
      _seq: seq++
    });
  }

  for (const t of (state.politics?.activeTreaties || [])) {
    const day = Math.max(1, Math.floor(Number(t?.signedDay || 1)));
    const clauses = (t?.clauses || []).map(cl => cl.label || cl.id).filter(Boolean).join(', ');
    raw.push({
      day,
      hour: 12,
      category: 'Treaty',
      title: `Treaty Ratified — ${t?.targetPolityName || t?.targetPolityId || 'Foreign Realm'}`,
      text: `Status: ${String(t?.status || 'active').toUpperCase()} (Day ${day}-${t?.expiresDay || day + 30}).${clauses ? ` Clauses: ${clauses}.` : ''}`,
      _seq: seq++
    });
  }

  if (state.meta?.ending) {
    const end = state.meta.ending;
    raw.push({
      day: Math.max(1, Math.floor(Number(end.day || currentDay))),
      hour: 23,
      category: 'Campaign Epilogue',
      title: `${end.tier || 'Climax'} — ${end.title || 'Resolution'}`,
      text: String(end.epilogue || '').trim(),
      _seq: seq++
    });
  }

  raw.sort((a, b) => (a.day - b.day) || (a.hour - b.hour) || (a._seq - b._seq));
  return raw.map(({ _seq, ...entry }) => entry);
}

/**
 * Build a structured chronological Markdown War Record report.
 */
export function buildChronologicalWarRecordMarkdown(state) {
  if (!state) return '# THE BLACK WARRANT: THE WAR OF THE CROWNS\n\nChronological War Record unavailable.\n';
  const day = Math.max(1, Math.floor(Number(state.meta?.totalDaysElapsed || 0)) + 1);
  const seedCode = formatCampaignSeedCode(state.meta?.seed || 424242);
  const sovereignId = state.meta?.playerCharacterId || 'eldar_garamov';
  const briefing = SOVEREIGN_START_BRIEFINGS[sovereignId] || SOVEREIGN_START_BRIEFINGS.eldar_garamov;
  const eco = state.economy || {};
  const bb = state.logistics?.blackBanner || {};
  const quorum = computeAllElectorBreakdowns(state);
  const treaties = state.politics?.activeTreaties || [];
  const battles = state.battleAftermaths || [];
  const entries = buildChronologicalWarRecordEntries(state);
  const ending = state.meta?.ending || null;
  const ruleset = state.meta?.ruleset || DEFAULT_CUSTOM_RULESET;

  const lines = [
    '# THE BLACK WARRANT: THE WAR OF THE CROWNS',
    `## Chronological War Record — Campaign Day ${day}`,
    '',
    `- **Sovereign:** ${briefing.name} (${briefing.seat})`,
    ...(sovereignId === 'eldar_garamov'
      ? ['- **Canonical Rating:** 100 / 100 (Uncompromised Peak-Human Standard) — Honour 100/100 · Strategic Command 100/100 · Martial Mastery 100/100']
      : []),
    `- **Campaign Seed:** \`${seedCode}\``,
    `- **Season & Ruleset:** ${state.weather?.season || 'Late Autumn'} · Harsh Winter = ${ruleset.harshWinter ? 'ON' : 'OFF'} · Ironman = ${ruleset.ironmanSingleSlot ? 'ON' : 'OFF'}`,
    '',
    '## Strategic Campaign Summary',
    `- **Treasury / Debt:** ${formatCanonicalNumber(eco.treasurySM || 0)} SM / ${formatCanonicalNumber(eco.debtSM || 0)} SM`,
    `- **Winter Granary:** ${formatCanonicalNumber(eco.grainStoresT || 0)} t / ${formatCanonicalNumber(eco.grainCapacityT || 2600)} t`,
    `- **Black Banner Readiness:** ${formatCanonicalNumber(bb.mobilizedStrength || 200)} active / ${formatCanonicalNumber(bb.totalSworn || 1000)} sworn (Morale ${Math.round(bb.morale ?? 92)}%)`,
    `- **Engagements Logged:** ${battles.length} recorded field actions · **Ratified Treaties:** ${treaties.length}`,
    `- **Electoral Standing:** ${quorum.pledgedCount} / 7 Electors pledged (${quorum.quorumMet ? 'Quorum Met' : `${quorum.votesNeeded} more required for 4-of-7 recognition`})`,
    '',
    '## Campaign Conclusion & Epilogue',
    ending
      ? `- **${ending.tier || 'Outcome'} — ${ending.title || 'Resolved'} (Day ${ending.day || day}):** ${ending.epilogue || ''}`
      : `- Campaign ongoing as of Day ${day}. Final High Throne succession and northern frontier settlement remain contested.`,
    '',
    '## The Seven Electors Roll Call',
    ...quorum.electors.map(e => `- **${e.name}** (${e.holder}): ${e.support}% support · ${e.isPledged ? 'Pledged' : 'Unpledged'} · Priority: ${e.priorityDomain}`),
    '',
    '## Full Chronological War Record',
    ...entries.flatMap(entry => [
      `### Campaign Day ${entry.day} · ${String(entry.hour).padStart(2, '0')}:00 — ${entry.title}`,
      `- **Category:** ${entry.category}`,
      `- **Dispatch:** ${entry.text}`,
      ''
    ])
  ];

  return lines.join('\n');
}

/**
 * Build a multi-page binary PDF 1.4 War Record report (zero dependencies, pure ASCII/Latin-1 PDF).
 */
export function buildChronologicalWarRecordPDF(state) {
  const safeState = state || {};
  const day = Math.max(1, Math.floor(Number(safeState.meta?.totalDaysElapsed || 0)) + 1);
  const seedCode = formatCampaignSeedCode(safeState.meta?.seed || 424242);
  const sovereignId = safeState.meta?.playerCharacterId || 'eldar_garamov';
  const briefing = SOVEREIGN_START_BRIEFINGS[sovereignId] || SOVEREIGN_START_BRIEFINGS.eldar_garamov;
  const eco = safeState.economy || {};
  const bb = safeState.logistics?.blackBanner || {};
  const quorum = computeAllElectorBreakdowns(safeState);
  const entries = buildChronologicalWarRecordEntries(safeState);
  const ending = safeState.meta?.ending || null;

  // Build logical styled lines: { text, font: 'F1'|'F2', size, lead }
  const docLines = [
    { text: 'THE BLACK WARRANT: THE WAR OF THE CROWNS', font: 'F2', size: 14, lead: 20 },
    { text: `Chronological War Record - Campaign Day ${day} (Seed ${seedCode})`, font: 'F2', size: 11, lead: 16 },
    { text: `Sovereign: ${briefing.name} (${briefing.seat})`, font: 'F1', size: 10, lead: 14 }
  ];

  if (sovereignId === 'eldar_garamov') {
    docLines.push({
      text: 'Canonical Rating: 100 / 100 (Uncompromised Peak-Human Standard)',
      font: 'F1',
      size: 10,
      lead: 14
    });
  }

  docLines.push({ text: '', font: 'F1', size: 10, lead: 8 });
  docLines.push({ text: 'STRATEGIC CAMPAIGN SUMMARY', font: 'F2', size: 11, lead: 16 });
  docLines.push({
    text: `Treasury: ${formatCanonicalNumber(eco.treasurySM || 0)} SM | Debt: ${formatCanonicalNumber(eco.debtSM || 0)} SM | Granary: ${formatCanonicalNumber(eco.grainStoresT || 0)} t / ${formatCanonicalNumber(eco.grainCapacityT || 2600)} t`,
    font: 'F1',
    size: 9.5,
    lead: 13
  });
  docLines.push({
    text: `Black Banner: ${formatCanonicalNumber(bb.mobilizedStrength || 200)} active / ${formatCanonicalNumber(bb.totalSworn || 1000)} sworn | Morale: ${Math.round(bb.morale ?? 92)}% | Elector Quorum: ${quorum.pledgedCount} / 7`,
    font: 'F1',
    size: 9.5,
    lead: 13
  });

  docLines.push({ text: '', font: 'F1', size: 10, lead: 8 });
  docLines.push({ text: 'CAMPAIGN CONCLUSION & EPILOGUE', font: 'F2', size: 11, lead: 16 });
  const epilogueText = ending
    ? `${ending.tier || 'Outcome'} - ${ending.title || 'Resolved'} (Day ${ending.day || day}): ${ending.epilogue || ''}`
    : `Campaign active on Day ${day}. High Throne quorum and northern frontier dispositions remain in progress.`;
  for (const wrapped of wrapPdfLines(epilogueText, 88)) {
    docLines.push({ text: wrapped, font: 'F1', size: 9.5, lead: 13 });
  }

  docLines.push({ text: '', font: 'F1', size: 10, lead: 8 });
  docLines.push({ text: 'THE SEVEN ELECTORS ROLL CALL', font: 'F2', size: 11, lead: 16 });
  for (const e of quorum.electors) {
    const line = `${e.name} (${e.holder}): ${e.support}% support - ${e.isPledged ? 'Pledged' : 'Unpledged'} [Priority: ${e.priorityDomain}]`;
    for (const wrapped of wrapPdfLines(line, 88)) {
      docLines.push({ text: wrapped, font: 'F1', size: 9.5, lead: 13 });
    }
  }

  docLines.push({ text: '', font: 'F1', size: 10, lead: 8 });
  docLines.push({ text: `FULL CHRONOLOGICAL WAR RECORD (${entries.length} ENTRIES)`, font: 'F2', size: 11, lead: 16 });

  for (const entry of entries) {
    const header = `Campaign Day ${entry.day} * ${String(entry.hour).padStart(2, '0')}:00 [${entry.category}] - ${entry.title}`;
    for (const wrapped of wrapPdfLines(header, 84)) {
      docLines.push({ text: wrapped, font: 'F2', size: 9.5, lead: 13 });
    }
    if (entry.text) {
      for (const wrapped of wrapPdfLines(entry.text, 88)) {
        docLines.push({ text: wrapped, font: 'F1', size: 9.5, lead: 13 });
      }
    }
    docLines.push({ text: '', font: 'F1', size: 9.5, lead: 5 });
  }

  // Paginate onto US Letter 612 x 792 pt pages (top y=744, footer y=36, min body y=62)
  const pages = [];
  let current = [];
  let y = 744;
  for (const item of docLines) {
    if (y - item.lead < 62 && current.length > 0) {
      pages.push(current);
      current = [];
      y = 744;
    }
    current.push({ ...item, y });
    y -= item.lead;
  }
  if (current.length > 0 || pages.length === 0) pages.push(current);

  const totalPages = pages.length;
  const objects = [];
  const pageObjIds = [];

  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold
  const kidsPlaceholderIdx = 1; // object id 2
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(''); // placeholder for object 2
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  for (let i = 0; i < totalPages; i++) {
    const pageObjId = objects.length + 1;
    const streamObjId = pageObjId + 1;
    pageObjIds.push(pageObjId);

    const ops = ['BT'];
    for (const row of pages[i]) {
      if (!row.text) continue;
      ops.push(`/${row.font} ${row.size} Tf`);
      ops.push(`1 0 0 1 54 ${row.y} Tm`);
      ops.push(`(${escapePdfString(row.text)}) Tj`);
    }
    const footerStr = `The Black Warrant * War Record (Day ${day}) - Page ${i + 1} of ${totalPages}`;
    ops.push('/F1 8.5 Tf');
    ops.push('1 0 0 1 54 34 Tm');
    ops.push(`(${escapePdfString(footerStr)}) Tj`);
    ops.push('ET');

    const streamContent = `${ops.join('\n')}\n`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamObjId} 0 R >>`
    );
    objects.push(
      `<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream`
    );
  }

  objects[kidsPlaceholderIdx] = `<< /Type /Pages /Kids [${pageObjIds.map(id => `${id} 0 R`).join(' ')}] /Count ${totalPages} >>`;

  // Assemble exact pure-ASCII PDF string and byte offsets
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let id = 1; id <= objects.length; id++) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

/**
 * Unify and deduplicate all recorded campaign military engagements across
 * authoritative `battleAftermaths`, `campaignBattleHistory`, and legacy `battleHistory` stores.
 */
export function collectCampaignBattles(state = {}) {
  const raw = [];
  const aftermaths = Array.isArray(state?.battleAftermaths) ? state.battleAftermaths : [];
  const campaignHist = Array.isArray(state?.campaignBattleHistory) ? state.campaignBattleHistory : [];
  const legacyHist = Array.isArray(state?.battleHistory)
    ? state.battleHistory
    : (Array.isArray(state?.chronicle?.battleHistory) ? state.chronicle.battleHistory : []);

  for (const b of aftermaths) {
    if (!b || typeof b !== 'object') continue;
    raw.push({
      id: b.id || `aftermath_${b.day || 1}_${b.settlementId || b.locationId || b.title || 'field'}`,
      day: Math.max(1, Math.floor(Number(b.day || 1))),
      season: b.season || state?.weather?.season || 'Late Autumn',
      title: b.title || b.scenarioTitle || `Engagement at ${b.settlementName || b.locationName || b.settlementId || 'the Frontier'}`,
      locationName: b.settlementName || b.locationName || b.settlementId || 'Frontier Field',
      belligerents: b.belligerents || `${b.attackerName || 'House Garamov (Black Banner)'} vs. ${b.defenderName || b.enemyFaction || 'Hostile Force'}`,
      commander: b.commander || 'Grand Duke Eldar Garamov',
      enemyCommander: b.enemyCommander || b.opponentCommander || 'Hostile Field Commander',
      outcome: b.outcome || (b.victory === true ? 'Victory' : b.victory === false ? 'Defeat' : 'Contested'),
      friendlyCasualties: Number(b.playerCasualties ?? b.friendlyCasualties ?? b.bannerDeaths ?? 0),
      friendlyWounded: Number(b.playerWounded ?? b.friendlyWounded ?? 0),
      enemyCasualties: Number(b.enemyCasualties ?? b.opponentCasualties ?? 0),
      captives: Array.isArray(b.captives) ? b.captives.length : Number(b.captivesTaken ?? 0),
      lootSM: Number(b.lootSM ?? b.ransomSM ?? 0),
      warScoreDelta: Number(b.warScoreDelta ?? 0),
      summary: b.summary || b.narrative || `${b.outcome || 'Engagement'} recorded at ${b.settlementName || b.locationName || 'the frontier'}.`
    });
  }

  for (const b of [...campaignHist, ...legacyHist]) {
    if (!b || typeof b !== 'object') continue;
    raw.push({
      id: b.id || `battle_${b.day || 1}_${b.settlementId || b.settlementName || b.title || 'field'}`,
      day: Math.max(1, Math.floor(Number(b.day || 1))),
      season: b.season || state?.weather?.season || 'Late Autumn',
      title: b.title || `Field Battle at ${b.settlementName || b.locationName || 'the Frontier'}`,
      locationName: b.settlementName || b.locationName || b.settlementId || 'Frontier Field',
      belligerents: b.belligerents || `${b.attackerPolity || 'House Garamov'} vs. ${b.defenderPolity || b.enemyPolity || 'Hostile Force'}`,
      commander: b.commander || 'Grand Duke Eldar Garamov',
      enemyCommander: b.enemyCommander || 'Opposing Commander',
      outcome: b.outcome || (b.victor === 'garamov_domain' || b.victory === true ? 'Victory' : b.victory === false ? 'Defeat' : 'Recorded'),
      friendlyCasualties: Number(b.friendlyCasualties ?? b.attackerCasualties ?? b.playerCasualties ?? 0),
      friendlyWounded: Number(b.friendlyWounded ?? 0),
      enemyCasualties: Number(b.enemyCasualties ?? b.defenderCasualties ?? 0),
      captives: Array.isArray(b.captives) ? b.captives.length : Number(b.captivesTaken ?? 0),
      lootSM: Number(b.lootSM ?? b.reparationsSM ?? 0),
      warScoreDelta: Number(b.warScoreDelta ?? 0),
      summary: b.summary || `${b.outcome || 'Battle'} at ${b.settlementName || b.locationName || 'the frontier'}.`
    });
  }

  const seen = new Set();
  const deduped = [];
  for (const item of raw) {
    const key = `${item.id}|${item.day}|${String(item.locationName).toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }
  deduped.sort((a, b) => a.day - b.day);
  return deduped;
}

/**
 * Build a safe, deterministic filename for plain-text Battle Log exports.
 */
export function buildBattleLogFilename(state = {}) {
  const day = Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
  const seedCode = formatCampaignSeedCode(state?.meta?.seed || 424242)
    .replace(/[^A-Za-z0-9_-]/g, '-');
  return `black-warrant-battle-log-${seedCode}-day-${day}.txt`;
}

/**
 * Export the campaign Battle Log and Military Engagement History as a formatted plain-text (.txt) file.
 */
export function buildBattleLogText(state = {}) {
  const day = Math.max(1, Math.floor(Number(state?.meta?.totalDaysElapsed || 0)) + 1);
  const season = state?.weather?.season || 'Late Autumn';
  const seedCode = formatCampaignSeedCode(state?.meta?.seed || 424242);
  const bb = state?.logistics?.blackBanner || {};
  const dom = state?.logistics?.domainForces || {};
  const battles = collectCampaignBattles(state);

  const seenWars = new Set();
  const activeWars = [...(state?.livingRealm?.activeWars || []), ...(state?.wars || [])]
    .filter(w => w && (!w.status || w.status === 'active') && !seenWars.has(w.id) && (seenWars.add(w.id), true));
  const seenConcluded = new Set();
  const concludedWars = [...(state?.livingRealm?.concludedWars || []), ...(state?.warHistory || [])]
    .filter(w => w && !seenConcluded.has(w.id) && (seenConcluded.add(w.id), true));

  const totalFriendlyDead = battles.reduce((acc, b) => acc + (Number(b.friendlyCasualties) || 0), 0);
  const totalEnemyDead = battles.reduce((acc, b) => acc + (Number(b.enemyCasualties) || 0), 0);
  const totalCaptives = battles.reduce((acc, b) => acc + (Number(b.captives) || 0), 0);
  const victories = battles.filter(b => /victor|won|triumph|decisive/i.test(String(b.outcome))).length;

  const hr = '='.repeat(76);
  const subHr = '-'.repeat(76);
  const lines = [
    hr,
    'THE BLACK WARRANT: THE WAR OF THE CROWNS — CAMPAIGN BATTLE LOG',
    hr,
    `Commander:       Grand Duke Eldar Garamov (Sovereign of Blackthorne Keep)`,
    `Campaign Date:   Campaign Day ${day} · ${season}`,
    `Campaign Seed:   ${seedCode}`,
    `Black Banner:    ${formatCanonicalNumber(bb.mobilizedStrength ?? 200)} active / ${formatCanonicalNumber(bb.totalSworn ?? 1000)} sworn`,
    `Domain Watch:    ${formatCanonicalNumber(dom.permanentSecurity ?? 450)} permanent garrisons · ${formatCanonicalNumber(dom.reservistsCalled ?? 0)} reservists mobilized`,
    '',
    'ENGAGEMENT SUMMARY',
    subHr,
    `Total Battles Recorded:    ${battles.length}`,
    `Recorded Victories:        ${victories}`,
    `Active Declared Wars:      ${activeWars.length}`,
    `Concluded Wars / Treaties: ${concludedWars.length}`,
    `Friendly Casualties:       ${formatCanonicalNumber(totalFriendlyDead)}`,
    `Opposing Casualties:       ${formatCanonicalNumber(totalEnemyDead)}`,
    `Captives Taken:            ${formatCanonicalNumber(totalCaptives)}`,
    ''
  ];

  lines.push('ACTIVE & CONCLUDED WARS', subHr);
  if (activeWars.length === 0 && concludedWars.length === 0) {
    lines.push('No formal continental wars declared on record yet.');
  } else {
    for (const w of activeWars) {
      const ws = Number.isFinite(w.warScore) ? Math.round(w.warScore) : Math.round(w.warscore || 0);
      lines.push(`[ACTIVE]    ${w.name || w.id} | Started Day ${w.startedDay || 1} | War Score: ${ws >= 0 ? '+' : ''}${ws}%`);
    }
    for (const w of concludedWars) {
      const ceded = w.peaceTerms?.cededNames || w.peaceTerms?.cededSettlementIds || w.cededSettlementIds || [];
      lines.push(`[CONCLUDED] ${w.name || w.id} | Days ${w.startedDay || 1}-${w.endedDay || '?'} | ${ceded.length ? `Ceded: ${ceded.join(', ')}` : 'White Peace'}`);
    }
  }
  lines.push('');

  lines.push('CHRONOLOGICAL MILITARY ENGAGEMENT HISTORY', subHr);
  if (battles.length === 0) {
    lines.push('No field battles or tactical engagements have been fought yet.');
    lines.push('The Black Banner stands at Dawn Watch readiness inside the 565.0 km Closed Frontier.');
  } else {
    battles.forEach((b, idx) => {
      lines.push(`${idx + 1}. [Day ${b.day} · ${b.season}] ${b.title}`);
      lines.push(`   Location:     ${b.locationName}`);
      lines.push(`   Belligerents: ${b.belligerents}`);
      lines.push(`   Commanders:   ${b.commander} vs. ${b.enemyCommander}`);
      lines.push(`   Outcome:      ${b.outcome}${b.warScoreDelta ? ` (War Score ${b.warScoreDelta >= 0 ? '+' : ''}${b.warScoreDelta}%)` : ''}`);
      lines.push(`   Casualties:   Friendly ${formatCanonicalNumber(b.friendlyCasualties)}${b.friendlyWounded ? ` (${formatCanonicalNumber(b.friendlyWounded)} wounded)` : ''} | Enemy ${formatCanonicalNumber(b.enemyCasualties)} | Captives ${formatCanonicalNumber(b.captives)}`);
      if (b.lootSM > 0) {
        lines.push(`   Spoils/Ransom: ${formatCanonicalNumber(b.lootSM)} SM`);
      }
      lines.push(`   Record:       ${b.summary}`);
      lines.push('');
    });
  }

  lines.push(hr);
  lines.push('Authenticated by the Blackthorne Chancery · House Garamov Sovereign Archive');
  lines.push(hr);
  return lines.join('\n');
}



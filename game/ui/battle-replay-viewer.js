/**
 * Dedicated Pure-2D UI Component: Post-Battle Tactical Replay Viewer Dock
 *
 * Floats cleanly beside the live Campaign Map canvas so the player watches unit
 * movements, advance vectors, flank arcs, and clash rings play directly on the
 * strategic map while inspecting real-time per-division casualty breakdowns.
 */

import { esc } from '../ui-chrome.js';
import { sampleReplayAtTime } from '../battle-replay.js';

function formatSec(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, '0');
  return mins > 0 ? `${mins}:${rem}` : `${s.toFixed(1)}s`;
}

function renderDivisionRow(u) {
  const pct = Math.max(0, Math.min(100, Math.round((u.men / Math.max(1, u.maxMen)) * 100)));
  const statusLabel = u.men <= 0 ? 'Destroyed' : (u.routed ? 'Routed' : (u.engaged ? 'Engaged' : 'Holding'));
  const statusClass = u.men <= 0 || u.routed ? 'status-warn' : (u.engaged ? 'status-active' : 'status-ok');
  return `
    <div class="btr-div-row" data-unit-id="${esc(u.id)}">
      <div class="btr-div-head">
        <span class="btr-div-name">${esc(u.name)}</span>
        <span class="btr-div-role">${esc(u.roleLabel)}</span>
      </div>
      <div class="btr-div-bar-track" aria-hidden="true">
        <div class="btr-div-bar-fill ${u.side === 'player' ? 'is-player' : 'is-enemy'}" style="width:${pct}%"></div>
      </div>
      <div class="btr-div-metrics tabular">
        <span><strong>${u.men}</strong> / ${u.maxMen}</span>
        <span class="btr-loss-num">-${u.lossesSoFar} (${u.lossPct}%)</span>
        <span>Morale ${u.morale}%</span>
        <span class="btr-div-status ${statusClass}">${statusLabel}</span>
      </div>
    </div>
  `;
}

/**
 * Render the complete Post-Battle Tactical Replay Viewer Dock HTML.
 */
export function renderBattleReplayDockHTML(replays = [], activeReplay = null, overlayState = {}) {
  const list = Array.isArray(replays) ? replays : [];
  const replay = activeReplay || list[0] || null;
  if (!replay) {
    return `
      <aside class="btr-dock" role="region" aria-label="Post-Battle Tactical Replay Viewer" data-testid="battle-replay-dock">
        <div class="btr-head">
          <div>
            <h2>Post-Battle Tactical Replay</h2>
            <p class="btr-sub">No engagements recorded yet.</p>
          </div>
          <button type="button" class="cmd-btn" data-action="close-battle-replay" aria-label="Close Tactical Replay Viewer">Close [Esc]</button>
        </div>
      </aside>
    `;
  }

  const timeSec = Number(overlayState.timeSec ?? replay.durationSec ?? 0);
  const playing = Boolean(overlayState.playing);
  const speed = Number(overlayState.speed || 1);
  const showTrails = overlayState.showTrails !== false;
  const showVectors = overlayState.showVectors !== false;
  const showCasualtyMarkers = overlayState.showCasualtyMarkers !== false;
  const sample = sampleReplayAtTime(replay, timeSec);
  const duration = Math.max(1, Number(replay.durationSec || 1));
  const summary = replay.summary || {};

  const playerUnits = sample.units.filter(u => u.side === 'player');
  const enemyUnits = sample.units.filter(u => u.side === 'enemy');
  const isVictory = replay.outcome === 'victory';
  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, sample.t / duration)) : 1;
  const estFatalities = Math.min(sample.playerLossesSoFar, Math.round((summary.fatalities || 0) * progressRatio));
  const estWounded = Math.max(0, sample.playerLossesSoFar - estFatalities);

  return `
    <aside class="btr-dock" role="region" aria-label="Post-Battle Tactical Replay Viewer" data-testid="battle-replay-dock">
      <header class="btr-head">
        <div class="btr-head-copy">
          <div class="btr-kicker">
            <span>${replay.isReference ? 'Archival Staff Study' : `Campaign Day ${replay.day}`}</span>
            <span aria-hidden="true">·</span>
            <span>${esc(replay.locationName)}</span>
            <span aria-hidden="true">·</span>
            <span class="${isVictory ? 'btr-outcome-win' : 'btr-outcome-loss'}">${isVictory ? 'Tactical Victory' : 'Orderly Withdrawal'}</span>
          </div>
          <h2>${esc(replay.title)}</h2>
        </div>
        <button type="button" class="cmd-btn" data-action="close-battle-replay" aria-label="Close Tactical Replay Viewer">Close [Esc]</button>
      </header>

      <div class="btr-selector-row">
        <label for="battleReplaySelect" class="sr-only">Select Recorded Engagement</label>
        <select id="battleReplaySelect" class="btr-select" aria-label="Select Recorded Engagement">
          ${list.map(r => `
            <option value="${esc(r.id)}" ${r.id === replay.id ? 'selected' : ''}>
              ${r.isReference ? '[Reference] ' : `Day ${r.day} · `}${esc(r.title)} (${r.outcome === 'victory' ? 'Victory' : 'Withdrawal'})
            </option>
          `).join('')}
        </select>
        <button type="button" class="cmd-btn" data-action="replay-center-map" title="Center Campaign Map on Battle Theatre">Center Theatre</button>
      </div>

      <div class="btr-transport">
        <div class="btr-transport-buttons">
          <button type="button" id="btrPlayBtn" class="cmd-btn gold" data-action="replay-toggle-play" aria-label="${playing ? 'Pause tactical replay' : 'Play tactical replay'}">
            ${playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" class="cmd-btn" data-action="replay-step" data-delta="-4" aria-label="Step back 4 seconds">-4s</button>
          <button type="button" class="cmd-btn" data-action="replay-step" data-delta="4" aria-label="Step forward 4 seconds">+4s</button>
          <div class="btr-speed-group" role="group" aria-label="Replay playback speed">
            ${[0.5, 1, 2, 4].map(sp => `
              <button type="button" class="cmd-btn ${speed === sp ? 'gold' : ''}" data-action="replay-speed" data-speed="${sp}">${sp}×</button>
            `).join('')}
          </div>
        </div>
        <div class="btr-scrubber-row">
          <label for="battleReplayScrubber" class="sr-only">Tactical replay timeline</label>
          <input id="battleReplayScrubber" type="range" min="0" max="${duration.toFixed(1)}" step="0.2" value="${sample.t.toFixed(1)}" aria-label="Tactical replay timeline">
          <span id="btrTimeReadout" class="btr-time tabular">${formatSec(sample.t)} / ${formatSec(duration)}</span>
        </div>
        <div class="btr-overlay-toggles" role="group" aria-label="Map overlay display toggles">
          <button type="button" class="cmd-btn ${showTrails ? 'gold' : ''}" data-action="replay-toggle-layer" data-layer="showTrails" aria-pressed="${showTrails}">Movement Trails</button>
          <button type="button" class="cmd-btn ${showVectors ? 'gold' : ''}" data-action="replay-toggle-layer" data-layer="showVectors" aria-pressed="${showVectors}">Advance Arrows</button>
          <button type="button" class="cmd-btn ${showCasualtyMarkers ? 'gold' : ''}" data-action="replay-toggle-layer" data-layer="showCasualtyMarkers" aria-pressed="${showCasualtyMarkers}">Casualty Labels</button>
        </div>
      </div>

      <div id="btrLiveBody" class="btr-scroll-body">
        <div class="btr-kpi-grid" data-testid="battle-replay-casualties">
          <div class="btr-kpi">
            <span class="btr-kpi-label">Black Banner Active</span>
            <strong class="tabular btr-kpi-val" id="btrPlayerActive">${sample.playerCurrent} / ${sample.playerStart}</strong>
            <span class="btr-kpi-meta tabular" id="btrPlayerBreakdown">-${sample.playerLossesSoFar} total · ${estFatalities} slain · ${estWounded} wounded</span>
          </div>
          <div class="btr-kpi">
            <span class="btr-kpi-label">${esc(replay.enemyName || 'Opposing Force')}</span>
            <strong class="tabular btr-kpi-val is-enemy" id="btrEnemyActive">${sample.enemyCurrent} / ${sample.enemyStart}</strong>
            <span class="btr-kpi-meta tabular" id="btrEnemyBreakdown">-${sample.enemyLossesSoFar} casualties · ${summary.prisonersCaptured || 0} captives</span>
          </div>
        </div>

        <div class="btr-event-callout" id="btrLatestEvent">
          <strong>Field Timeline</strong>
          <span>${esc(sample.latestEvent?.label || `Engagement at ${replay.locationName}`)}</span>
        </div>

        <section class="btr-section">
          <h3>House Garamov · Black Banner Divisions</h3>
          <div id="btrPlayerRoster" class="btr-roster-list">
            ${playerUnits.map(renderDivisionRow).join('')}
          </div>
        </section>

        <section class="btr-section">
          <h3>Opposing Divisions · ${esc(replay.enemyCommanderName || 'Field Command')}</h3>
          <div id="btrEnemyRoster" class="btr-roster-list">
            ${enemyUnits.map(renderDivisionRow).join('')}
          </div>
        </section>

        <section class="btr-section">
          <h3>Phase Log (${sample.activeEvents.length} / ${(replay.events || []).length})</h3>
          <ol id="btrEventLog" class="btr-event-log">
            ${(replay.events || []).map(ev => {
              const reached = (Number(ev.t) || 0) <= sample.t + 0.05;
              return `
                <li class="${reached ? 'is-reached' : 'is-future'}">
                  <button type="button" class="btr-event-jump" data-action="replay-jump-time" data-time="${Number(ev.t) || 0}">
                    <span class="tabular btr-ev-time">${formatSec(ev.t)}</span>
                    <span>${esc(ev.label)}</span>
                  </button>
                </li>
              `;
            }).join('')}
          </ol>
        </section>
      </div>
    </aside>
  `;
}

/**
 * Lightweight in-place DOM telemetry update while playback or scrubbing runs,
 * avoiding full re-renders so focus and scrubber drag remain silky smooth.
 */
export function updateBattleReplayDockTelemetry(hostEl, replay, timeSec) {
  if (!hostEl || !replay) return;
  const sample = sampleReplayAtTime(replay, timeSec);
  const duration = Math.max(1, Number(replay.durationSec || 1));
  const summary = replay.summary || {};
  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, sample.t / duration)) : 1;
  const estFatalities = Math.min(sample.playerLossesSoFar, Math.round((summary.fatalities || 0) * progressRatio));
  const estWounded = Math.max(0, sample.playerLossesSoFar - estFatalities);

  const scrubber = hostEl.querySelector('#battleReplayScrubber');
  if (scrubber && document.activeElement !== scrubber) {
    scrubber.value = sample.t.toFixed(1);
  }
  const timeEl = hostEl.querySelector('#btrTimeReadout');
  if (timeEl) timeEl.textContent = `${formatSec(sample.t)} / ${formatSec(duration)}`;

  const pActive = hostEl.querySelector('#btrPlayerActive');
  if (pActive) pActive.textContent = `${sample.playerCurrent} / ${sample.playerStart}`;
  const pBreak = hostEl.querySelector('#btrPlayerBreakdown');
  if (pBreak) pBreak.textContent = `-${sample.playerLossesSoFar} total · ${estFatalities} slain · ${estWounded} wounded`;

  const eActive = hostEl.querySelector('#btrEnemyActive');
  if (eActive) eActive.textContent = `${sample.enemyCurrent} / ${sample.enemyStart}`;
  const eBreak = hostEl.querySelector('#btrEnemyBreakdown');
  if (eBreak) eBreak.textContent = `-${sample.enemyLossesSoFar} casualties · ${summary.prisonersCaptured || 0} captives`;

  const latestEl = hostEl.querySelector('#btrLatestEvent span');
  if (latestEl) latestEl.textContent = sample.latestEvent?.label || `Engagement at ${replay.locationName}`;

  const pRosterEl = hostEl.querySelector('#btrPlayerRoster');
  if (pRosterEl) {
    pRosterEl.innerHTML = sample.units.filter(u => u.side === 'player').map(renderDivisionRow).join('');
  }
  const eRosterEl = hostEl.querySelector('#btrEnemyRoster');
  if (eRosterEl) {
    eRosterEl.innerHTML = sample.units.filter(u => u.side === 'enemy').map(renderDivisionRow).join('');
  }

  const logItems = hostEl.querySelectorAll('#btrEventLog li');
  (replay.events || []).forEach((ev, idx) => {
    const li = logItems[idx];
    if (!li) return;
    const reached = (Number(ev.t) || 0) <= sample.t + 0.05;
    li.classList.toggle('is-reached', reached);
    li.classList.toggle('is-future', !reached);
  });
}

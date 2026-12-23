/**
 * UI Modals: Settlement Hub, 3-Column Literary Parley Stage,
 * War Council Roundtable, Writ Seal Drafter, AI Engine Settings, and Dilemma Modal.
 */

import {
  ART_ASSETS,
  CANON_SETTLEMENTS,
  POLITIES,
  formatArtUrl,
  getCharacterPortraitMarkup
} from './canon-data.js';
import { ALL_COGNITIVE_NPCS } from './npc-dossiers.js';
import { mapLocationToTacticalSpec } from './tactical-battle.js';
import {
  AI_ENGINE_PRESETS,
  OPENROUTER_FREE_MODEL_CHOICES,
  OPENROUTER_ROLEPLAY_MODEL_SUGGESTIONS,
  getAIEngineSettings,
  getGeminiBridgeStatus
} from './gemini-bridge.js';
import {
  TTS_PROVIDER_CHOICES,
  getVoiceSettings,
  voiceNarrator
} from './voice-narrator.js';
import { esc } from './ui-chrome.js';
import { t } from './i18n.js';

const PARLEY_STANCE_I18N_KEYS = Object.freeze({
  sovereign_law: 'ui.parley.stance_sovereign',
  black_warrant: 'ui.parley.stance_warrant',
  honour_without_vanity: 'ui.parley.stance_honour',
  archive_evidence: 'ui.parley.stance_archive',
  private_candor: 'ui.parley.stance_candor'
});
import { renderEntityChronicleHistoryHTML } from './ui/chronicle-history.js';
import { renderDrawerContent } from './ui-drawers.js';
import { renderCourtPresenceHTML } from './ui/court-presence.js';
import { selectLocationDossier, selectParleyContextCue, selectSettlementPresence, selectSettlementCondition } from './selectors/world-intelligence.js';
import { buildDecisionForecastPreview, renderDecisionForecastHTML } from './ui/tooltip-engine.js';
import { telemetry } from './telemetry.js';
import { renderHeraldicBannerHTML, getCharacterOrganizationBanner } from './heraldry.js';
import {
  DEFAULT_AUDIO_VOLUMES,
  ENVIRONMENTAL_ATMOSPHERES,
  SOUNDTRACK_ALL,
  SOUNDSCAPE_PRESETS,
  SOUNDSCAPE_LAYER_SPECS
} from './audio.js';
import { COUNCIL_STANCES, buildWarCouncilCommandView } from './war-council-engine.js';
import { TREATY_CLAUSE_CATALOG, evaluateTreatyAcceptance } from './treaty-engine.js';
import {
  selectTerritorialStatus,
  findActiveWarBetween,
  validateSiegePreconditions,
  evaluatePeaceSettlement
} from './territorial-engine.js';
import { computeL5LogisticsMetrics } from './l5-settlement-renderer.js';

export function renderSettlementHubHTML(settlement, activeTab, sim, options = {}) {
  const isSovereignSeatView = options?.viewMode === 'sovereign_seat' && settlement.id === 'blackthorne_keep';
  const supportsL5Grounds = settlement.id === 'blackthorne_keep' || settlement.id === 'frostgate';
  const supportsLandmark3D = !isSovereignSeatView && ['frostgate', 'greybridge', 'widows_notch'].includes(settlement.id);
  const territorialStatus = selectTerritorialStatus(sim, settlement.id);
  const pol = POLITIES.find(p => p.id === (territorialStatus?.legalOwnerId || settlement.polityId)) || POLITIES[0];
  const presence = selectSettlementPresence(sim, settlement.id);
  const people = [...presence.innerCircle, ...presence.officersAndCourt, ...presence.visiting, ...presence.localAuthorities];

  const locDossier = selectLocationDossier(sim, settlement.id);
  const condition = selectSettlementCondition(sim, settlement.id);
  const tabs = [
    { id: 'lords_hall', icon: '🏛', label: "Lord's Hall & Governance" },
    ...(isSovereignSeatView ? [
      { id: 'command_chamber', icon: '🔭', label: 'Command Chamber [E]' },
      { id: 'diorama_3d', icon: '🏰', label: '3D Keep Diorama [8K]' }
    ] : []),
    ...(supportsLandmark3D ? [{ id: 'diorama_3d', icon: '⛰', label: '3D Landmark Diorama [8K]' }] : []),
    ...(supportsL5Grounds ? [{ id: 'living_grounds', icon: '🧭', label: settlement.id === 'blackthorne_keep' ? 'Keep Grounds [L5]' : 'Frostgate Yard [L5]' }] : []),
    { id: 'history', icon: '📖', label: 'History & Chronicle' },
    { id: 'garrison', icon: '🛡', label: 'Garrison & Muster' },
    { id: 'market', icon: '🌾', label: 'Market & Winter Granary' },
    { id: 'smithy', icon: '⚒', label: 'Smithy & 3-Outfit Forge' },
    { id: 'construction', icon: '🏰', label: 'Fief Construction' },
    { id: 'war_table', icon: '⚔', label: 'Tactical Skirmish Drill' }
  ];

  const playerLocId = sim.state.logistics.playerParty.locationId || 'blackthorne_keep';
  const isPlayerHere = playerLocId === settlement.id;
  const playerLocNode = sim.graph?.getNode?.(playerLocId) || CANON_SETTLEMENTS.find(s => s.id === playerLocId);
  const courierDistKm = (!isPlayerHere && playerLocNode && settlement)
    ? Math.max(25, Math.round(Math.hypot((playerLocNode.x || 0) - (settlement.x || 0), (playerLocNode.y || 0) - (settlement.y || 0)) * 0.22))
    : 0;
  const courierSpeed = sim.state.weather?.isWinter ? 42 : 55;
  const courierEtaDays = courierDistKm > 0 ? Math.max(1, Math.ceil(courierDistKm / courierSpeed)) : 0;
  const eco = sim.state.economy || {};
  const bb = sim.state.logistics?.blackBanner || {};
  const electorsCount = sim.getElectorSupportCount?.() ?? 1;
  const dayNum = (sim.state.meta?.totalDaysElapsed || 0) + 1;
  const seasonName = sim.state.weather?.season || 'Late Autumn';
  const specBattle = mapLocationToTacticalSpec(settlement.id);

  let tabBody = '';
  if (activeTab === 'command_chamber' && isSovereignSeatView) {
    const watchBeaconsLit = sim.state?.livingRealm?.watchBeaconsLit !== false;
    const hour = Number(sim.state?.meta?.hourOfDay ?? 6);
    const dialAngle = Math.round(((hour % 24) / 24) * 360 - 180);
    const watchLabel = hour < 6 ? 'Deep Watch' : hour < 12 ? 'Dawn Watch' : hour < 18 ? 'High Day' : 'Dusk Watch';
    const party = sim.state?.logistics?.playerParty || {};
    const targetNode = party.targetNodeId ? sim.graph?.getNode?.(party.targetNodeId) : null;
    const originNode = playerLocNode || settlement;
    let bearingDeg = 0;
    let bearingTarget = 'Northern March';
    if (targetNode && originNode && (targetNode.x !== originNode.x || targetNode.y !== originNode.y)) {
      const rad = Math.atan2(targetNode.x - originNode.x, -(targetNode.y - originNode.y));
      bearingDeg = Math.round(((rad * 180 / Math.PI) % 360 + 360) % 360);
      bearingTarget = targetNode.name || targetNode.id;
    }
    const cardinal = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(bearingDeg / 45) % 8];
    const bearingStr = `${String(bearingDeg).padStart(3, '0')}° ${cardinal}`;
    const backdropImg = watchBeaconsLit ? './assets/showcase/blackthorne-hero-lit.webp' : './assets/showcase/blackthorne-hero-unlit.webp';
    tabBody = `
      <div class="command-chamber-shell" data-testid="command-chamber-cockpit" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <strong style="color:var(--gold-bright);font-family:var(--font-display);font-size:15px;">Great Hall Sovereign War-Table — Command Chamber [E]</strong>
            <small style="display:block;color:var(--ink-muted);font-size:11.5px;">Live instruments bound directly to Campaign Day ${dayNum} · ${esc(seasonName)} · 31 Highland Watch Stations · 565 km Frontier</small>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a href="./showcase.html" class="cmd-btn" style="text-decoration:none;">✦ Full Cinematic Showcase</a>
            <button type="button" class="cmd-btn gold" data-action="settlement-tab" data-tab="lords_hall">Return to Lord&rsquo;s Hall [E]</button>
          </div>
        </div>
        <div style="position:relative;border-radius:10px;overflow:hidden;border:1px solid rgba(212,179,110,0.45);background:#070a10;aspect-ratio:16/9;max-height:420px;box-shadow:0 18px 40px rgba(0,0,0,0.65);">
          <img src="${backdropImg}" alt="Night's Crown outlook from Blackthorne Great Hall" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:${watchBeaconsLit ? 'brightness(0.95) saturate(1.06)' : 'brightness(0.45) saturate(0.75)'};transition:filter 400ms ease;">
          <img src="./assets/showcase/great-hall-cockpit-frame.png" alt="Blackthorne Great Hall Gothic lancet window frame and oak war-table" style="position:relative;z-index:2;width:100%;height:100%;object-fit:cover;pointer-events:none;">
          <div style="position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:4;display:flex;gap:16px;flex-wrap:wrap;justify-content:center;width:min(94%,740px);">
            <div style="background:rgba(12,14,19,0.92);border:1px solid rgba(212,179,110,0.48);border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:12px;min-width:190px;">
              <svg viewBox="0 0 80 80" width="54" height="54" aria-hidden="true">
                <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(212,179,110,0.5)" stroke-width="1.5"/>
                <g style="transform-origin:40px 40px;transform:rotate(${dialAngle}deg)">
                  <polygon points="40,12 43,42 40,46 37,42" fill="#e28d3b"/>
                  <circle cx="40" cy="40" r="4" fill="#ebd8a8"/>
                </g>
              </svg>
              <div>
                <div style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#a49f94;">Campaign Watch</div>
                <strong style="color:#f3e2b7;font-size:13px;">Day ${dayNum} · ${String(hour).padStart(2, '0')}:00</strong>
                <div style="font-size:11px;color:#cbb98c;">${esc(watchLabel)} · ${esc(seasonName)}</div>
              </div>
            </div>
            <div style="background:rgba(12,14,19,0.92);border:1px solid rgba(212,179,110,0.48);border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:12px;min-width:195px;">
              <svg viewBox="0 0 80 80" width="54" height="54" aria-hidden="true">
                <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(212,179,110,0.5)" stroke-width="1.5"/>
                <text x="40" y="16" text-anchor="middle" fill="#ebd8a8" font-size="8">N</text>
                <g style="transform-origin:40px 40px;transform:rotate(${bearingDeg}deg)">
                  <polygon points="40,17 44,40 40,36 36,40" fill="#e28d3b"/>
                  <polygon points="40,63 44,40 40,44 36,40" fill="#7c8798"/>
                </g>
              </svg>
              <div>
                <div style="font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#a49f94;">Host Bearing</div>
                <strong style="color:#f3e2b7;font-size:13px;">${esc(bearingStr)}</strong>
                <div style="font-size:11px;color:#cbb98c;">${esc(bearingTarget)}</div>
              </div>
            </div>
            <button type="button" class="cmd-btn ${watchBeaconsLit ? 'gold' : ''}" data-action="toggle-watch-beacons" data-testid="btn-seat-watch-beacons" aria-pressed="${watchBeaconsLit ? 'true' : 'false'}" style="min-width:190px;padding:10px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:10px;">
              <span style="font-size:16px;">${watchBeaconsLit ? '🔥 Beacons Lit' : '🌑 Beacons Dark'}</span>
              <span style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.85;">31 Highland Watch Braziers</span>
            </button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;font-size:12px;">
          <div class="stat-pill"><span>Black Banner Active</span><strong>${bb.mobilizedStrength || 200} / 1,000 Sworn</strong></div>
          <div class="stat-pill"><span>Highland Watch Network</span><strong>31 Stations · 121 Pillars · 387 Cairns</strong></div>
          <div class="stat-pill"><span>Elector Recognition</span><strong>${electorsCount} / 7 Electors (4 Needed)</strong></div>
        </div>
      </div>
    `;
  } else if (activeTab === 'diorama_3d' && (isSovereignSeatView || supportsLandmark3D)) {
    const watchBeaconsLit = sim.state?.livingRealm?.watchBeaconsLit !== false;
    const isKeepSeat = isSovereignSeatView;
    const dioramaTitle = isKeepSeat
      ? 'Blackthorne Keep — Real-Time 3D Diorama (8K Blender 5.3 Master)'
      : `${settlement.name} — Real-Time 3D Frontier Diorama (8K Blender 5.3 Master)`;
    tabBody = `
      <div class="diorama-3d-shell" data-testid="${isKeepSeat ? 'seat-diorama-3d-shell' : 'landmark-diorama-3d-shell'}" data-landmark-id="${esc(settlement.id)}" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <strong style="color:var(--gold-bright);font-family:var(--font-display);font-size:15px;">${esc(dioramaTitle)}</strong>
            <small id="seatDiorama3dStatus" style="display:block;color:var(--ink-muted);font-size:11.5px;">Initializing WebGL2 Draco GLB viewport…</small>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="cmd-btn ${watchBeaconsLit ? 'gold' : ''}" data-action="toggle-watch-beacons" data-testid="btn-diorama-beacons">${watchBeaconsLit ? '🔥 Beacons Lit' : '🌑 Beacons Dark'}</button>
            <a href="./showcase.html" class="cmd-btn" style="text-decoration:none;">✦ Full 3D Frontier Showcase</a>
            <button type="button" class="cmd-btn" data-action="settlement-tab" data-tab="lords_hall">Lord&rsquo;s Hall</button>
          </div>
        </div>
        <div style="position:relative;border-radius:10px;overflow:hidden;border:1px solid rgba(212,179,110,0.45);background:#070a10;height:420px;box-shadow:0 18px 40px rgba(0,0,0,0.65);">
          <canvas id="seatDiorama3dCanvas" data-testid="seat-diorama-3d-canvas" data-landmark-id="${esc(settlement.id)}" style="width:100%;height:100%;display:block;" aria-label="Interactive 3D ${esc(settlement.name)} Diorama"></canvas>
        </div>
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--ink-muted);">
          <span><strong>Controls:</strong> Drag to Orbit 360° · Scroll to Zoom · Live Weather: ${esc(seasonName)}</span>
          <span><strong>Master Pipeline:</strong> 8192×8192 Cycles PBR → 4K WebP + Draco GLB</span>
          <span>Surface materials: <a href="https://polyhaven.com/license" target="_blank" rel="noopener noreferrer" style="color:var(--gold-bright);">Poly Haven CC0</a></span>
          <span>Keep geometry: <a href="https://sketchfab.com/3d-models/burg-breuberg-odenwald-hesse-898e963b9a4d4962927211c9c6b11f96" target="_blank" rel="noopener noreferrer" style="color:var(--gold-bright);">Burg Breuberg by Dok11 · CC BY 4.0</a></span>
          <span>Notch geometry: <a href="https://sketchfab.com/3d-models/ruined-stone-bridge-broken-arch-57fa861b90ff4793bccf7930a43c8bd0" target="_blank" rel="noopener noreferrer" style="color:var(--gold-bright);">Stone Bridge by Pigcraft · CC BY 4.0</a></span>
        </div>
      </div>
    `;
  } else if (activeTab === 'living_grounds' && supportsL5Grounds) {
    const l5Metrics = computeL5LogisticsMetrics(sim, settlement.id);
    tabBody = `
      <div class="l5-grounds-shell" data-testid="l5-living-settlement-shell" data-l5-settlement="${esc(settlement.id)}">
        <div class="l5-grounds-toolbar">
          <div>
            <strong style="color:var(--gold-bright);font-family:var(--font-display);font-size:14px">${esc(settlement.name)} — L5 Living Grounds (Pure-2D)</strong>
            <small style="display:block;color:var(--ink-muted);font-size:11px">Real scheduled figures (${presence.totalPresentCount} present) · ${esc(l5Metrics.toolbarSummary)} · Click NPC to Parley · Click +N ward badge to inspect full ward</small>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="l5-fps-pill tabular" id="l5PerfBadge">Pure-2D Living Grounds</span>
            <button type="button" class="cmd-btn" id="btnL5CrowdMode" data-action="l5-toggle-crowd-mode" title="Toggle between decluttered key figures per ward and all court figures">Ward View: Focused</button>
            <button type="button" class="cmd-btn" data-action="l5-center-eldar" title="Center camera on Eldar">Center</button>
            <button type="button" class="cmd-btn" data-action="l5-toggle-paths" title="Toggle organic foot-traffic desire path overlay">Desire Paths: ON</button>
            <button type="button" class="cmd-btn gold" data-action="settlement-tab" data-tab="lords_hall">Hall View</button>
          </div>
        </div>
        <div class="l5-canvas-wrap">
          <canvas id="l5SettlementCanvas" data-testid="l5-settlement-canvas" data-settlement-id="${esc(settlement.id)}" width="1280" height="800" aria-label="Pure-2D Living Settlement Grounds for ${esc(settlement.name)}"></canvas>
          <div id="l5HoverHud" class="l5-hover-hud" aria-live="polite"></div>
        </div>
        <div class="l5-legend-strip">
          <span><strong>Live Logistics:</strong> ${esc(l5Metrics.logisticsLabel)} · Condition: ${esc(condition?.label || l5Metrics.conditionLabel)}</span>
          <span><strong>Controls:</strong> Click NPC → ${l5Metrics.isPlayerHere ? 'Parley' : 'Send Dispatch'} · ${l5Metrics.isPlayerHere ? 'Double-Click District → Open Tab · WASD / Click Ground → Walk Eldar' : 'Click District → Open Tab (Regency Observation)'}</span>
        </div>
      </div>
    `;
  } else if (activeTab === 'lords_hall') {
    tabBody = `
      <div class="artisan-seat-showcase">
        <div class="artisan-seat-plate-frame">
          <img src="${esc(formatArtUrl(settlement.art || ART_ASSETS.locations.blackthorneKeep))}" alt="${esc(settlement.name)}" referrerPolicy="no-referrer">
          <div class="artisan-seat-nameplate">
            <strong>${esc(settlement.name.toUpperCase())}</strong>
            <small>${esc(settlement.subtitle || settlement.kind)} · ${esc(pol.name)}</small>
          </div>
        </div>
        <div class="artisan-vellum-sheet artisan-seat-scroll">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
            <p style="margin:0;font-size:13px;line-height:1.5">${esc(settlement.description)}</p>
            <button type="button" class="cmd-btn" style="padding:4px 8px;font-size:11px;flex-shrink:0" data-action="read-text" data-label="${esc(settlement.name)}" data-read-text="${esc(`${settlement.name}, ${settlement.kind} of ${pol.name}. Population ${settlement.population.toLocaleString()}, Garrison ${(territorialStatus?.garrisonStrength ?? settlement.garrison).toLocaleString()}. ${settlement.description}`)}">🔊 Read</button>
          </div>
        </div>
        ${(() => {
          const tStatus = selectTerritorialStatus(sim, settlement.id);
          const lrSeat = sim.state.livingRealm?.settlementStates?.[settlement.id]
            || sim.state.livingRealm?.generatedTerritorialOverrides?.[settlement.id]
            || null;
          const liveOwnerId = tStatus?.legalOwnerId || lrSeat?.ownerPolityId || settlement.polityId;
          const liveOccupierId = tStatus?.isOccupied
            ? tStatus.occupierId
            : (lrSeat?.occupation?.occupierPolityId && lrSeat.occupation.occupierPolityId !== liveOwnerId ? lrSeat.occupation.occupierPolityId : null);
          const livePol = POLITIES.find(p => p.id === liveOwnerId) || pol;
          const occPol = liveOccupierId ? POLITIES.find(p => p.id === liveOccupierId) : null;
          const playerPolId = sim.state.player?.polityId || 'garamov_domain';
          const isPlayerOwned = liveOwnerId === playerPolId;
          const isPlayerOccupied = liveOccupierId === playerPolId;
          const activeWar = findActiveWarBetween(sim.state, playerPolId, liveOwnerId)
            || (liveOccupierId ? findActiveWarBetween(sim.state, playerPolId, liveOccupierId) : null)
            || null;
          const warScoreVal = activeWar
            ? (Number.isFinite(activeWar.warScore) ? Math.round(activeWar.warScore) : Math.round(activeWar.warscore || 0))
            : 0;
          const liveGarrison = tStatus?.garrisonStrength != null
            ? tStatus.garrisonStrength
            : (lrSeat?.garrisonStrength != null ? lrSeat.garrisonStrength : settlement.garrison);
          const devPct = Math.round(lrSeat?.devastationPct ?? lrSeat?.devastation ?? 0);
          const resistPct = Math.round(tStatus?.occupation?.resistancePct ?? lrSeat?.occupation?.resistancePct ?? 0);
          const interimSteward = lrSeat?.interimSteward || null;
          return `
            <div class="artisan-seat-specs-grid">
              <div class="artisan-spec-cell"><small>Sovereign Polity</small><strong>${esc(livePol.name)}</strong></div>
              <div class="artisan-spec-cell"><small>Military Control</small><strong>${occPol ? `Occupied by ${esc(occPol.shortName || occPol.name)}${resistPct > 0 ? ` (${resistPct}% Res.)` : ''}` : 'Unoccupied Sovereign Hold'}</strong></div>
              <div class="artisan-spec-cell"><small>Canon Region</small><strong>${esc(settlement.region || livePol.shortName)}</strong></div>
              <div class="artisan-spec-cell"><small>Resident Population</small><strong class="tabular">${settlement.population.toLocaleString()} Souls</strong></div>
              <div class="artisan-spec-cell"><small>Garrison Strength</small><strong class="tabular">${liveGarrison.toLocaleString()} Wardens</strong></div>
              <div class="artisan-spec-cell"><small>Fortification / Devastation</small><strong>Tier ${settlement.fortLevel} / 5${devPct > 0 ? ` · ${devPct}% Devastated` : ''}</strong></div>
              ${interimSteward ? `<div class="artisan-spec-cell" style="grid-column:1/-1"><small>Appointed Steward</small><strong>${esc(interimSteward.name)} (Day ${interimSteward.appointedDay})</strong></div>` : ''}
              ${(locDossier?.keyWorks || settlement.keyWorks || settlement.keyFeature || settlement.subtitle) ? `<div class="artisan-spec-cell" style="grid-column:1/-1"><small>Surveyed Works</small><strong>${esc(locDossier?.keyWorks || settlement.keyWorks || settlement.keyFeature || settlement.subtitle)}</strong></div>` : ''}
              ${(locDossier?.locationFeatures || []).length ? `<div class="artisan-spec-cell" style="grid-column:1/-1"><small>Interior &amp; Site Features</small><strong>${locDossier.locationFeatures.map(feature => esc(feature.name)).join(' · ')}</strong><small>${locDossier.locationFeatures.map(feature => esc(feature.accessRule || feature.description)).join(' ')}</small></div>` : ''}
              ${(locDossier?.routeNetworks || []).length ? `<div class="artisan-spec-cell" style="grid-column:1/-1"><small>Connected Route Networks</small><strong>${locDossier.routeNetworks.map(network => esc(network.name)).join(' · ')}</strong><small>${locDossier.routeNetworks.map(network => esc(network.operationalLimits || network.topologyNote || network.accessAndUse || '')).join(' ')}</small></div>` : ''}
              <div class="artisan-spec-cell" style="grid-column:1/-1"><small>Jurisdiction &amp; Diplomatic Status</small><strong>${isPlayerOwned ? 'Sovereign Garamov Domain' : (isPlayerOccupied ? 'Under Black Banner Military Occupation' : (activeWar ? `Active War (Warscore ${warScoreVal >= 0 ? '+' : ''}${warScoreVal}%)` : (settlement.closedFrontier ? 'Closed Frontier (Eldar Writ Required)' : 'Foreign Sovereign Territory')))}</strong></div>
            </div>
            ${!isPlayerOwned ? `
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 4px;padding:8px 10px;background:rgba(20,16,14,0.82);border:1px solid rgba(212,179,110,0.28);border-radius:4px;align-items:center;justify-content:space-between">
                <span style="font-size:11.5px;color:#dfd4be">
                  ${isPlayerOccupied
                    ? `Occupied holding of ${esc(livePol.shortName || livePol.name)} — demand formal cession in a Peace Treaty or appoint an interim military steward (120 SM).`
                    : activeWar
                      ? `At war with ${esc(livePol.name)} — march to besiege or negotiate terms (Warscore ${warScoreVal >= 0 ? '+' : ''}${warScoreVal}%).`
                      : `Foreign sovereign seat of ${esc(livePol.name)} — direct domestic governance requires conquest or Compact charter.`}
                </span>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${!activeWar
                    ? `<button type="button" class="cmd-btn" style="border-color:#c95858;color:#f4a8a8" data-action="declare-war" data-polity="${esc(liveOwnerId)}" data-settlement="${esc(settlement.id)}">⚔ Declare War</button>`
                    : `<button type="button" class="cmd-btn gold" data-action="open-peace-conference" data-war-id="${esc(activeWar.id)}" data-settlement="${esc(settlement.id)}">⚖ Seal Peace Terms</button>`}
                  ${isPlayerOccupied
                    ? `<button type="button" class="cmd-btn" data-action="appoint-steward" data-settlement="${esc(settlement.id)}">♜ ${interimSteward ? 'Reinforce Steward' : 'Appoint Steward'}</button>`
                    : ''}
                </div>
              </div>
            ` : ''}
          `;
        })()}
        ${condition ? `
          <div class="artisan-gov-panel" data-testid="settlement-dynamic-condition" data-condition-state="${esc(condition.stateKey)}" style="margin-top:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px">
              <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:var(--${esc(condition.tone)})">Live Settlement State · ${esc(condition.label)}</strong>
              <span class="tabular" style="font-size:10.5px;color:var(--ink-muted)">Stock ${Math.round(condition.merchantStockMult * 100)}% · Recruits ${condition.recruitReadinessPct}% · Prices ${condition.priceIndexPct}%</span>
            </div>
            <div style="font-size:11.5px;color:#e4dac6;margin-bottom:5px">${esc(condition.summary)}</div>
            <div class="kv-row"><span>Watershed &amp; Trade</span><strong>${esc(condition.watershed)} · ${esc(condition.signatureTrade)}</strong></div>
            <div class="kv-row"><span>Regional Law &amp; Custom</span><strong>${esc(condition.localLaw)}</strong></div>
            ${condition.localCrises?.length ? `<div class="kv-row"><span>Persistent Local Crises</span><strong>${esc(condition.localCrises.join(' · '))}</strong></div>` : ''}
            ${condition.corridorFriction ? `<div class="kv-row"><span>Wilderness &amp; Courier Friction</span><strong>${esc(condition.corridorFriction)}</strong></div>` : ''}
          </div>
        ` : ''}
      </div>
      ${locDossier?.governance ? (() => {
        const gov = locDossier.governance;
        return `
          <div class="artisan-gov-panel" data-testid="settlement-hub-governance">
            <strong style="display:block;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold);margin-bottom:8px">Civic Authority, Institutions &amp; Works (${esc(gov.authority.title)})</strong>
            <div class="kv-row"><span>Steward / Status</span><strong>${esc(gov.authority.governorName)} (${gov.authority.governorStatus === 'deputized' ? `Deputized: ${esc(gov.authority.actingDeputy)}` : 'On Station'})</strong></div>
            <div class="kv-row"><span>Roads / Granaries / Output</span><strong class="tabular">${Math.round(gov.infrastructure.roadRepairPct)}% · ${Math.round(gov.infrastructure.granaryConditionPct)}% · ${gov.localEconomy.outputEfficiencyPct}%</strong></div>
            ${gov.institutions.map(i => `
              <div class="kv-row"><span>${esc(i.name)}</span><strong class="tabular" style="color:${i.pressureState === 'steady' ? 'var(--emerald)' : i.pressureState === 'strained' ? 'var(--gold)' : 'var(--crimson)'}">${i.healthPct}% (${esc(i.pressureState)})</strong></div>
            `).join('')}
            ${gov.activeCrises.length ? `
              <div style="margin-top:6px;padding:6px 8px;border-left:2px solid var(--crimson);background:rgba(192,57,43,0.1)">
                ${gov.activeCrises.map(c => `<div style="font-size:12px"><strong style="color:var(--crimson)">${esc(c.title)}</strong> (Sev ${c.severity}% · ${c.daysActive}d) — ${esc(c.source)}</div>`).join('')}
              </div>
            ` : ''}
            <div class="action-row" style="margin-top:8px;flex-wrap:wrap">
              ${gov.actions.map(act => `<button type="button" class="cmd-btn ${act.available && act.id === 'resolve_local_crisis' ? 'gold' : ''}" data-action="govern-settlement-action" data-id="${esc(settlement.id)}" data-gov-action="${esc(act.id)}" ${act.available ? '' : 'disabled'} title="${esc(act.available ? act.summary : act.blockedReason)}">${esc(act.label)} (${act.costSM} SM)</button>`).join('')}
            </div>
          </div>
        `;
      })() : ''}
      <div class="action-row" style="margin-top:10px;flex-wrap:wrap;gap:6px">
        ${isPlayerHere
          ? '<button type="button" class="cmd-btn gold" data-action="settlement-tab" data-tab="garrison">Stationed Here · Garrison & Muster</button>'
          : `<button type="button" class="cmd-btn gold" data-action="march-here" data-id="${settlement.id}">Order Eldar to March Here</button>`}
        <button type="button" class="cmd-btn" data-action="settlement-tab" data-tab="history">History &amp; Story Cards (${locDossier?.matchedCards?.length || 0})</button>
        ${settlement.id === 'blackthorne_keep'
          ? `<button type="button" class="cmd-btn" data-action="visit-rose-garden" ${isPlayerHere ? '' : 'disabled'} title="${isPlayerHere ? 'Walk the winter conservatory with Lady Aliya' : "Requires Eldar's physical presence at Blackthorne Keep"}">${isPlayerHere ? "Visit Aliya's Rose Garden" : "Rose Garden (Physical Presence Required)"}</button><button type="button" class="cmd-btn" data-action="open-parley" data-id="vane_garamov" data-bw-id="btn-visit-vane">${isPlayerHere ? 'Counsel with Grandfather Vane Garamov' : 'Send Sealed Letter to Vane Garamov'}</button>`
          : ''}
      </div>
    `;
  } else if (activeTab === 'history') {
    const hist = locDossier?.storySections?.history || {};
    const houses = locDossier?.seatedHouses || [];
    const insts = locDossier?.localInstitutions || [];
    const events = locDossier?.linkedEvents || [];
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">${esc(settlement.name)} — History, Origins &amp; Chronicle</h3>
      <p style="margin:0 0 12px;color:#d6cfc0">${esc(settlement.description || 'Surveyed settlement of the continent.')}</p>
      <div style="margin-bottom:12px">
        <strong style="display:block;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold);margin-bottom:6px">Canonical History &amp; Archive (${(hist.matchedCards || []).length} verified records)</strong>
        ${renderEntityChronicleHistoryHTML({
          entityName: settlement.name,
          aliases: [settlement.plateTitle, settlement.subtitle].filter(Boolean),
          cards: hist.matchedCards || [],
          emptyMessage: hist.emptyMessage || 'No archived Story Cards are linked directly to this site yet.'
        })}
      </div>
      ${(houses.length || insts.length) ? `
        <div style="margin-bottom:12px">
          <strong style="display:block;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold);margin-bottom:6px">Houses &amp; Institutions</strong>
          ${houses.map(h => `<div class="kv-row"><span>${esc(h.name)}</span><strong>${h.headName ? esc(h.headName) : esc(h.category)}</strong></div>`).join('')}
          ${insts.map(i => `<div class="kv-row"><span>${esc(i.name)}</span><strong>${esc(i.role)}</strong></div>`).join('')}
        </div>
      ` : ''}
      <div>
        <strong style="display:block;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold);margin-bottom:6px">Live Campaign Chronicle (${events.length})</strong>
        ${events.length
          ? events.map(ev => `
              <article class="chronicle-history-event">
                <div class="intel-row-title">
                  <strong><button type="button" class="intel-link" data-action="open-chronicle-event" data-id="${esc(ev.id)}">${esc(ev.title)}</button></strong>
                  <span class="intel-meta-inline tabular">${esc(ev.dateLabel || `Day ${ev.day || 1}`)} · ${esc(ev.category || "Event")}</span>
                </div>
                ${ev.text || ev.summary ? `<p>${esc(ev.text || ev.summary)}</p>` : ""}
                ${Array.isArray(ev.rootCauses) && ev.rootCauses.length ? `<div class="chronicle-event-causes">Causal record: ${esc(ev.rootCauses.join(" → "))}</div>` : ""}
              </article>
            `).join("")
          : '<div class="intel-unavailable">No live campaign chronicle events have been logged at this location yet.</div>'}
      </div>
    `;
  } else if (activeTab === 'garrison') {
    const bb = sim.state.logistics.blackBanner;
    const terr = selectTerritorialStatus(sim.state, settlement.id, sim.graph);
    const isDomainControlled = terr?.controllerId === 'garamov_domain';
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Garrison &amp; ${isDomainControlled ? 'Black Banner Muster' : 'Fortress Watch'}</h3>
      <div class="kv-row"><span>Legal Owner / Controller</span><strong>${esc(terr?.legalOwnerName || settlement.polityId)}${terr?.isOccupied ? ` (Occupied by ${esc(terr.occupierName)})` : ''}</strong></div>
      <div class="kv-row"><span>Live Settlement Garrison</span><strong>${(terr?.garrisonStrength ?? settlement.garrison ?? 0).toLocaleString()} / ${(terr?.garrisonMax ?? settlement.garrison ?? 0).toLocaleString()} troops</strong></div>
      ${isDomainControlled ? `
        <div class="kv-row"><span>Black Banner Active Strength</span><strong>${bb.mobilizedStrength} / ${bb.totalSworn} (200 central cadre)</strong></div>
        ${!isPlayerHere && settlement.id === 'blackthorne_keep' ? `<p style="font-size:11.5px;color:var(--gold);margin:4px 0 8px">Eldar is on campaign (${esc(playerLocNode?.name || playerLocId)}) — muster horns dispatch via ${courierSpeed} km/day Regency Courier (~${courierEtaDays}d ETA).</p>` : ''}
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="muster-banner" data-tier="24h">Sound 24h Horn (420)${!isPlayerHere && settlement.id === 'blackthorne_keep' ? ' · Courier' : ''}</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="72h">72h Muster (650)${!isPlayerHere && settlement.id === 'blackthorne_keep' ? ' · Courier' : ''}</button>
          <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="7d">7-Day Full Muster (800)${!isPlayerHere && settlement.id === 'blackthorne_keep' ? ' · Courier' : ''}</button>
        </div>
      ` : `
        <p style="font-size:12px;color:var(--ink-muted)">Black Banner mustering is restricted to settlements under Garamov Domain control. This fortress answers to <strong>${esc(terr?.controllerName || 'foreign command')}</strong>.</p>
      `}
    `;
  } else if (activeTab === 'market') {
    const eco = sim.state.economy;
    const terr = selectTerritorialStatus(sim.state, settlement.id, sim.graph);
    const isDomainControlled = terr?.controllerId === 'garamov_domain';
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Market &amp; Grain Exchange — ${esc(settlement.name)}</h3>
      <div class="kv-row"><span>Jurisdiction</span><strong>${esc(terr?.isOccupied ? `Military Occupation (${terr.occupierName})` : (terr?.legalOwnerName || 'Regional Market'))}</strong></div>
      <div class="kv-row"><span>Goldmere Grain Price</span><strong>${eco.marketHistory.goldmereGrainPrice} SM / t</strong></div>
      <div class="kv-row"><span>Ironvale Steel Price</span><strong>${eco.marketHistory.ironvaleSteelPrice} SM / t</strong></div>
      ${isDomainControlled ? `
        <div class="kv-row"><span>Domain Winter Grain Reserve</span><strong>${Math.round(eco.grainStoresT).toLocaleString()} / ${eco.grainCapacityT.toLocaleString()} t</strong></div>
        <div class="action-row">
          <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">Purchase 350 t Grain Convoy</button>
        </div>
      ` : `
        <p style="font-size:12px;color:var(--ink-muted)">Direct Domain granary procurement operates from Domain-controlled yards (Blackthorne Keep &amp; Frostgate) or ratified bilateral grain treaties.</p>
      `}
    `;
  } else if (activeTab === 'smithy') {
    tabBody = renderDrawerContent('inventory', sim);
  } else if (activeTab === 'construction') {
    tabBody = renderDrawerContent('construction', sim);
  } else {
    const spec = mapLocationToTacticalSpec(settlement.id);
    const siege = sim.state.logistics.activeSieges?.[settlement.id] || null;
    const terr = selectTerritorialStatus(sim.state, settlement.id, sim.graph);
    const siegeCheck = validateSiegePreconditions(sim.state, sim.graph, settlement.id, 'garamov_domain');
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Tactical War-Table &amp; Overland Fortress Siege — ${esc(settlement.name)}</h3>
      <p style="color:var(--ink-muted)">Launch a painted pure-2D 1600×1000 top-down tactical engagement matched to ${esc(settlement.name)}'s geography (${esc(String(settlement.terrain || '').replace(/_/g, ' '))} · Tier ${settlement.fortLevel} defenses), or conduct an Overland Fortress Siege when Eldar's field army invests a hostile stronghold.</p>
      ${terr?.isOccupied ? `
        <div style="padding:8px 10px;margin-bottom:10px;background:rgba(130,36,36,0.22);border:1px solid rgba(214,95,95,0.45);border-radius:5px;font-size:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
            <span><strong style="color:#f4b098">⚔ Temporarily Occupied by ${esc(terr.occupierName)}</strong> — Legal Owner remains ${esc(terr.legalOwnerName)} · Garrison ${terr.garrisonStrength} troops.</span>
            <span style="display:flex;gap:5px;flex-wrap:wrap">
              ${terr.occupierId === 'garamov_domain' ? `
                <button type="button" class="cmd-btn" style="padding:3px 7px;font-size:11px" data-action="adjust-occupation-garrison" data-location="${esc(settlement.id)}" data-delta="50">Reinforce (+50)</button>
                <button type="button" class="cmd-btn" style="padding:3px 7px;font-size:11px" data-action="adjust-occupation-garrison" data-location="${esc(settlement.id)}" data-delta="-50">Recall (-50)</button>
              ` : ''}
              ${terr.activeWarId ? `<button type="button" class="cmd-btn gold" style="padding:3px 8px;font-size:11px" data-action="open-peace-conference" data-war-id="${esc(terr.activeWarId)}">Open Peace Conference</button>` : ''}
            </span>
          </div>
        </div>
      ` : ''}
      <div class="action-row" style="margin-bottom:14px">
        <button type="button" class="cmd-btn gold" data-action="launch-battle" data-scenario="${esc(spec.baseScenarioId || 'blackfen_bridge')}" data-location="${esc(settlement.id)}">Open Pure-2D War-Table</button>
        <button type="button" class="cmd-btn" data-action="open-siege-modal" data-location="${esc(settlement.id)}">Open Overland Siege Command</button>
      </div>
      <div style="padding:12px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:6px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="color:var(--gold-bright);font-size:13px">Overland Fortress Siege Status (${esc(settlement.name)})</strong>
          <span style="font-size:11px;color:${siege ? (siege.assaultReady ? 'var(--emerald)' : 'var(--gold)') : 'var(--ink-muted)'}">
            ${siege ? (siege.assaultReady ? 'BREACH ASSAULT READY' : `ENCIRCLED · DAY ${siege.daysElapsed}`) : (terr?.isOccupied ? `OCCUPIED BY ${String(terr.occupierName || '').toUpperCase()}` : 'NOT UNDER SIEGE')}
          </span>
        </div>
        ${siege ? `
          <div class="kv-row"><span>Defender Granary Days Remaining</span><strong class="tabular">${siege.defenderGranaryDays} days</strong></div>
          <div class="kv-row"><span>Timber Siege-Works Progress</span><strong class="tabular">${siege.timberSiegeWorksPct}% (${siege.timberSpentT || 12} t timber)</strong></div>
          <div class="kv-row"><span>Curtain Wall Integrity / Defender Morale</span><strong class="tabular">${siege.wallIntegrityPct}% walls · ${siege.defenderMoralePct}% morale</strong></div>
          <div class="action-row" style="margin-top:10px;flex-wrap:wrap">
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="timber_engines">Advance Timber Siege-Works (300 SM)</button>
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="heavy_trebuchets">Erect Counterweight Trebuchets (600 SM)</button>
            <button type="button" class="cmd-btn ${siege.assaultReady ? 'gold' : ''}" data-action="launch-battle" data-scenario="walled_siege" data-location="${esc(settlement.id)}" ${siege.assaultReady ? '' : 'disabled'} title="${siege.assaultReady ? 'Walls or defender morale weakened — launch 2D Walled Siege assault!' : 'Weaken walls (<=65%) or defender morale (<=55%) or reach 50% siege-works first'}">
              ${siege.assaultReady ? 'Launch 2D Walled Siege Assault' : '2D Walled Siege (Awaiting Breach / Morale Drop)'}
            </button>
            <button type="button" class="cmd-btn" data-action="siege-op" data-id="${esc(settlement.id)}" data-op="tighten_investment">Tighten Investment (250 SM)</button>
            <button type="button" class="cmd-btn" data-action="siege-op" data-id="${esc(settlement.id)}" data-op="intercept_relief">Intercept Relief (320 SM)</button>
            <button type="button" class="cmd-btn gold" data-action="siege-op" data-id="${esc(settlement.id)}" data-op="negotiate_surrender">Offer Surrender Terms</button>
            <button type="button" class="cmd-btn danger" data-action="lift-siege" data-location="${esc(settlement.id)}">Lift Siege</button>
          </div>
        ` : `
          <p style="margin:0 0 10px;font-size:12px;color:var(--ink-muted)">${siegeCheck.ok ? 'Your Black Banner stands ready outside hostile fortifications to establish circumvallation lines.' : esc(siegeCheck.reason)}</p>
          <div class="action-row" style="margin-top:0">
            <button type="button" class="cmd-btn ${siegeCheck.ok ? 'gold' : ''}" data-action="start-siege" data-location="${esc(settlement.id)}" ${siegeCheck.ok ? '' : 'disabled'} title="${esc(siegeCheck.ok ? 'Initiate lawful overland fortress siege' : siegeCheck.reason)}">Initiate Overland Fortress Siege</button>
          </div>
        `}
      </div>
    `;
  }

  return `
    <div class="settlement-hub artisan-settlement-hub artisan-oak-frame ${isSovereignSeatView ? 'is-sovereign-seat-fullscreen' : ''}" role="${isSovereignSeatView ? 'region' : 'dialog'}" aria-label="${esc(settlement.name)}" data-testid="${isSovereignSeatView ? 'sovereign-seat-shell' : 'artisan-settlement-hub'}">
      ${isSovereignSeatView && !isPlayerHere ? (() => {
        const pendingCouriers = Array.isArray(sim.state?.logistics?.regencyCourierQueue)
          ? sim.state.logistics.regencyCourierQueue
          : [];
        return `
        <div class="seat-remote-regency-banner" data-testid="seat-remote-regency-banner">
          <div>
            <strong>Permanent Sovereign Seat · Civil Regency Active</strong> — Eldar's company is physically stationed at <em>${esc(playerLocNode?.name || playerLocId)}</em> (Courier ETA: ~${courierEtaDays}d at ${courierSpeed} km/day). Personal Keep actions require Eldar's return; muster, reserve, iron, and construction orders dispatch by sealed rider.
            ${pendingCouriers.length ? `
              <div class="seat-courier-queue-list" data-testid="seat-courier-queue-list" style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                <span style="font-size:11px;color:var(--gold-bright);text-transform:uppercase;letter-spacing:0.06em">Riders En Route (${pendingCouriers.length}):</span>
                ${pendingCouriers.map(item => `
                  <span style="display:inline-flex;align-items:center;gap:5px;padding:2px 7px;background:rgba(18,14,10,0.85);border:1px solid rgba(212,179,110,0.38);border-radius:4px;font-size:11px">
                    <span>✉ ${esc(item.label)} · ${Math.max(1, Math.ceil((item.remainingHours || 1) / 24))}d (${item.remainingHours}h)</span>
                    <button type="button" class="cmd-btn" style="padding:1px 5px;font-size:10px" data-action="cancel-regency-courier" data-id="${esc(item.id)}" title="Recall courier before arrival">✕</button>
                  </span>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div class="seat-remote-regency-actions">
            <button type="button" class="cmd-btn gold" style="padding:4px 10px;font-size:11.5px" data-action="march-to-node" data-node="blackthorne_keep" data-testid="btn-seat-march-home">⚑ Order March Home</button>
          </div>
        </div>
        `;
      })() : ''}
      <div class="artisan-hub-topbar">
        <div class="artisan-hub-stats">
          <span><small>DAY ${dayNum}</small><strong>${esc(seasonName)}</strong></span>
          <span><small>TREASURY</small><strong class="tabular">${Math.round(eco.treasurySM || 0).toLocaleString()} SM</strong></span>
          <span><small>GRAIN STORES</small><strong class="tabular">${Math.round(eco.grainStoresT || 0).toLocaleString()} t</strong></span>
          <span><small>BLACK BANNER</small><strong class="tabular">${bb.mobilizedStrength || 200} / ${bb.totalSworn || 1000}</strong></span>
        </div>
        <div class="artisan-hub-brand">
          ${renderHeraldicBannerHTML(pol.id, { size: 'sm' })}
          <div>
            <h2>${esc(settlement.name.toUpperCase())}${isSovereignSeatView ? ' · SOVEREIGN SEAT' : ''}</h2>
            <small>${esc(pol.name)}${territorialStatus?.isOccupied ? ` · Occupied by ${esc(territorialStatus.occupierName)}` : ''}${isSovereignSeatView ? ' · Permanent Home Seat' : ''}</small>
          </div>
        </div>
        <div class="artisan-hub-stats right">
          <span><small>GARRISON</small><strong class="tabular" data-testid="hub-topbar-garrison">${Math.round(territorialStatus?.garrisonStrength ?? settlement.garrison ?? 0).toLocaleString()}</strong></span>
          <span><small>ELECTORS</small><strong class="tabular">${electorsCount} / 7</strong></span>
          ${isSovereignSeatView
            ? `<span><small>PRESENCE</small><strong>${isPlayerHere ? 'Eldar in Residence' : 'Regency Active'}</strong></span>`
            : '<button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close settlement">Return [Esc]</button>'}
        </div>
      </div>

      <div class="artisan-hub-3col">
        <nav class="artisan-hub-rail" aria-label="Settlement districts">
          ${tabs.map(t => {
            const isAct = activeTab === t.id;
            return `
              <button type="button" class="artisan-hub-tab ${isAct ? 'active' : ''}" data-action="settlement-tab" data-tab="${t.id}">
                <span class="artisan-hub-tab-icon" aria-hidden="true">${t.icon}</span>
                <span class="artisan-hub-tab-lbl">${esc(t.label)}</span>
                ${isAct ? '<span class="artisan-wax-seal" aria-hidden="true">✦</span>' : ''}
              </button>
            `;
          }).join('')}
        </nav>

        <div class="artisan-hub-center">${tabBody}</div>

        <aside class="artisan-hub-court" aria-label="Court and figures present" data-testid="settlement-hub-presence">
          <div class="artisan-hub-court-head">
            <strong>COURT &amp; FIGURES PRESENT</strong>
            <small>${presence.totalPresentCount} Figure${presence.totalPresentCount === 1 ? '' : 's'} at ${esc(settlement.name)}${presence.inTransit.length ? ` · ${presence.inTransit.length} In Transit` : ''}</small>
          </div>
          ${renderCourtPresenceHTML(presence, { variant: 'settlement-hub', locationName: settlement.name })}
        </aside>
      </div>

      <footer class="artisan-hub-footer">
        <div class="artisan-hub-footer-actions">
          <button type="button" class="cmd-btn gold" data-action="open-war-council">${esc(t('ui.parley.war_council', null, 'War Council'))}</button>
          <button type="button" class="cmd-btn" data-action="settlement-tab" data-tab="history">Read Dispatches</button>
          <button type="button" class="cmd-btn" data-action="open-writ-drafter">Issue Sovereign Decree</button>
          ${supportsL5Grounds && activeTab !== 'living_grounds' ? `<button type="button" class="cmd-btn" data-action="settlement-tab" data-tab="living_grounds">🧭 Walk ${settlement.id === 'blackthorne_keep' ? 'Keep Grounds' : 'Frostgate Yard'} [L5]</button>` : ''}
          <button type="button" class="cmd-btn" data-action="launch-battle" data-scenario="${esc(specBattle.baseScenarioId || 'blackfen_bridge')}" data-location="${esc(settlement.id)}">Enter Tactical War Table</button>
        </div>
        ${isSovereignSeatView
          ? '<button type="button" class="cmd-btn gold" data-action="exit-sovereign-seat">◫ Return to World Atlas [Home / Shift+H]</button>'
          : '<button type="button" class="cmd-btn" data-action="close-modal">Return to World Map (Esc)</button>'}
      </footer>
    </div>
  `;
}

function formatRoleplayProse(rawText) {
  const safe = esc(rawText);
  return safe.replace(/\*([^*\n]+)\*/g, '<em class="rp-action">*$1*</em>');
}

export function summarizeRelationshipForHumans(axes = {}) {
  const trust = Math.round(Number(axes.trust ?? 50));
  const respect = Math.round(Number(axes.respect ?? 50));
  const loyalty = Math.round(Number(axes.loyalty ?? 50));
  const resentment = Math.round(Number(axes.resentment ?? axes.rivalry ?? 10));
  const deterrence = Math.round(Number(axes.deterrence ?? axes.fear ?? 50));

  const tierWord = (val, highWord = 'High', midWord = 'Moderate', lowWord = 'Guarded') =>
    val >= 72 ? highWord : (val >= 45 ? midWord : lowWord);

  const trustLabel = tierWord(trust, 'Trusted', 'Cautious', 'Guarded');
  const respectLabel = tierWord(respect, 'High', 'Measured', 'Low');
  const loyaltyLabel = tierWord(loyalty, 'Strong', 'Conditional', 'Wary');
  const resentmentLabel = resentment >= 55 ? 'High' : (resentment >= 30 ? 'Simmering' : 'Low');

  const headline = `Trust: ${trustLabel} · Respect: ${respectLabel} · Loyalty: ${loyaltyLabel} · Resentment: ${resentmentLabel}`;
  let guidance = 'Receptive to reasoned Compact diplomacy and verifiable assurances.';
  if (resentment >= 55 || trust < 35) {
    guidance = 'Wary of coercion; cite written evidence or offer concrete reciprocal terms before demanding concessions.';
  } else if (trust >= 70 && loyalty >= 70) {
    guidance = 'Steadfast ally; ready to back joint initiatives or candid inner-circle counsel.';
  } else if (deterrence >= 70 && trust < 55) {
    guidance = 'Complies out of military deterrence rather than affection; watch for long-term resentment.';
  }
  return {
    headline,
    guidance,
    trustLabel,
    respectLabel,
    loyaltyLabel,
    resentmentLabel
  };
}

export function renderDialogueStageHTML(parleyData, activeStanceId, transcript, thoughtInfo, bridgeState = {}) {
  const {
    character,
    record,
    directedRelation = null,
    agentProfile = null,
    characterLife = null,
    epistemicView = null,
    salientMemories = null,
    scene,
    interjection,
    stances,
    availableTopics,
    evidenceCards,
    extendedCards = []
  } = parleyData;
  const modeBadge = bridgeState.modeBadge || getGeminiBridgeStatus().modeBadge || 'OFFLINE_FALLBACK';
  const isLive = modeBadge.startsWith('LIVE_');
  const attachedIds = bridgeState.attachedEvidenceIds || [];
  const followUpHooks = bridgeState.followUpHooks || [];
  const isLoading = Boolean(bridgeState.isLoading);
  const rpMode = bridgeState.rpMode || 'say';
  const lastError = bridgeState.lastError || null;
  const topicsExpanded = Boolean(bridgeState.topicsExpanded);
  const lastDelta = bridgeState.lastDelta || null;
  const evaluatedProposals = Array.isArray(bridgeState.evaluatedProposals) ? bridgeState.evaluatedProposals : [];
  const isSpeakingNow = Boolean(voiceNarrator.getPlaybackState().isSpeaking);
  const locArt = CANON_SETTLEMENTS.find(s => s.id === character.locationId)?.art || ART_ASSETS.locations.blackthorneKeep;
  const userCfg = getAIEngineSettings();
  const activeModel = userCfg.model || getGeminiBridgeStatus().model || OPENROUTER_FREE_MODEL_CHOICES[0];  const quickModelChoices = [
    { preset: 'auto', model: AI_ENGINE_PRESETS.auto.model, label: 'Smart Auto · provider failover' },
    ...OPENROUTER_FREE_MODEL_CHOICES.map(model => ({ preset: 'openrouter', model, label: 'Free · ' + model })),
    ...OPENROUTER_ROLEPLAY_MODEL_SUGGESTIONS.filter(model => !OPENROUTER_FREE_MODEL_CHOICES.includes(model)).map(model => ({ preset: 'openrouter_roleplay', model, label: 'Roleplay · ' + model }))
  ];
  const activePreset = userCfg.preset || 'auto';
  const activeQuickModelKey = activePreset + '::' + activeModel;
  const hasActiveQuickChoice = quickModelChoices.some(choice => choice.preset + '::' + choice.model === activeQuickModelKey);

  const lastNpcIdx = (() => {
    for (let i = transcript.length - 1; i >= 0; i--) {
      const e = transcript[i];
      if (!e || typeof e === 'string' || e.speaker !== 'Eldar') return i;
    }
    return -1;
  })();

  const relTrust = Math.round(directedRelation?.trust ?? record.trust ?? 50);
  const relStanding = Math.round(record.standing ?? 50);
  const relDeterrence = Math.round(record.deterrence ?? 50);
  const relRespect = Math.round(directedRelation?.respect ?? record.respect ?? 50);
  const relLoyalty = Math.round(directedRelation?.loyalty ?? record.loyalty ?? 50);
  const relAffection = Math.round(directedRelation?.affection ?? record.affection ?? 45);
  const relResentment = Math.round(directedRelation?.rivalry ?? record.resentment ?? 10);
  const sevenAxes = [
    { key: 'trust', label: 'Trust', val: relTrust, color: '#57b278' },
    { key: 'standing', label: 'Legal Standing', val: relStanding, color: '#d4b36e' },
    { key: 'deterrence', label: 'Deterrence', val: relDeterrence, color: '#c26064' },
    { key: 'respect', label: 'Respect', val: relRespect, color: '#7ba4d9' },
    { key: 'loyalty', label: 'Loyalty', val: relLoyalty, color: '#6bbfa0' },
    { key: 'affection', label: 'Affection', val: relAffection, color: '#d68ba8' },
    { key: 'resentment', label: 'Resentment', val: relResentment, color: relResentment >= 45 ? '#e27b7e' : '#9c6368', warn: relResentment >= 45 }
  ];
  const activeMods = (directedRelation?.activeModifiers || []).slice(0, 3);
  const topGoals = (agentProfile?.goalStack || []).slice(0, 2);
  const knownFactsCount = epistemicView?.knownFacts?.length || 0;
  const knownRumorsCount = epistemicView?.knownRumors?.length || 0;
  const semanticList = (salientMemories?.semantic || record.semanticMemories || []).slice(0, 3);
  const contextCue = bridgeState.sim ? selectParleyContextCue(bridgeState.sim, character.id, bridgeState) : null;
  const orgBanner = getCharacterOrganizationBanner(character.id);
  const mobileParleyTab = bridgeState.mobileTab || 'chat';

  const humanRelSummary = summarizeRelationshipForHumans({
    trust: relTrust,
    respect: relRespect,
    loyalty: relLoyalty,
    resentment: relResentment,
    deterrence: relDeterrence,
    standing: relStanding,
    affection: relAffection
  });

  return `
    <div class="dialogue-stage artisan-parley-stage artisan-oak-frame" data-mobile-tab="${esc(mobileParleyTab)}" role="dialog" aria-modal="true" aria-label="Parley with ${esc(character.name)}">
      <div class="parley-mobile-tabs" role="tablist" aria-label="Parley panes">
        <button type="button" class="cmd-btn ${mobileParleyTab === 'chat' ? 'gold' : ''}" data-action="parley-mobile-tab" data-tab="chat">Dialogue</button>
        <button type="button" class="cmd-btn ${mobileParleyTab === 'dossier' ? 'gold' : ''}" data-action="parley-mobile-tab" data-tab="dossier">7-Axis Dossier</button>
        <button type="button" class="cmd-btn ${mobileParleyTab === 'evidence' ? 'gold' : ''}" data-action="parley-mobile-tab" data-tab="evidence">1,025 Evidence (${attachedIds.length})</button>
      </div>
      <aside class="dialogue-col-left">
        <div class="dialogue-portrait-frame">
          <img class="dialogue-portrait-backdrop" src="${esc(formatArtUrl(locArt))}" alt="" referrerPolicy="no-referrer">
          ${getCharacterPortraitMarkup(character, 'dialogue-portrait-img')}
        </div>
        <div style="display:flex;align-items:flex-start;gap:10px">
          <div style="display:flex;gap:4px;flex-shrink:0;padding-top:2px">
            ${character.polityId ? renderHeraldicBannerHTML(character.polityId, { size: 'sm' }) : ''}
            ${orgBanner ? renderHeraldicBannerHTML(orgBanner.id, { size: 'sm' }) : ''}
          </div>
          <div style="min-width:0;flex:1">
            <h3 style="margin:0;font-family:var(--font-display);font-size:16px;color:var(--gold-bright)">${esc(character.name)}</h3>
            <small style="display:block;color:var(--ink-muted)">${esc(character.title)}</small>
            <span class="rp-voice-pill" title="${esc(character.voice || '')}">
              ${esc(character.toneTag || 'Compact Envoy')} · ${Math.round(character.pitchHz || 130)} Hz
              ${isSpeakingNow ? '<span class="voice-eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}
            </span>
            <span class="artisan-ai-mode-badge" data-testid="ai-mode-badge" title="Current Parley AI mode" aria-label="Parley AI mode: ${esc(modeBadge.replace('_', ' '))}">${esc(modeBadge.replace('_', ' '))}</span>
            <label class="parley-quick-model-switcher" data-testid="parley-quick-model-switcher" style="display:flex;align-items:center;gap:5px;margin-top:6px;font-size:10px;color:var(--ink-muted)">
              <span>Quick model</span>
              <select id="parleyQuickModelSelect" aria-label="Quick Parley AI model" title="Switch the Parley model without opening AI settings" style="max-width:min(100%,260px);min-width:150px;padding:4px 7px;border:1px solid rgba(212,179,110,0.35);border-radius:4px;background:#17130f;color:var(--ink);font:inherit">
                ${!hasActiveQuickChoice ? `<option value="${esc(activeQuickModelKey)}" selected>Current · ${esc(activeModel)}</option>` : ''}
                ${quickModelChoices.map(choice => `<option value="${esc(choice.preset + '::' + choice.model)}" ${choice.preset === activePreset && choice.model === activeModel ? 'selected' : ''}>${esc(choice.label)}</option>`).join('')}
              </select>
            </label>
          </div>
        </div>
        <div>
          <div style="margin-top:4px;padding:4px 7px;border-radius:4px;font-size:10.5px;border:1px solid ${bridgeState.isRemoteParley ? 'rgba(136,178,214,0.4)' : 'rgba(87,178,120,0.4)'};background:${bridgeState.isRemoteParley ? 'rgba(26,42,58,0.55)' : 'rgba(22,48,34,0.45)'};color:${bridgeState.isRemoteParley ? '#c8e0f4' : '#c6ebd2'}">
            ${bridgeState.isRemoteParley
              ? `✉ Sealed Courier Dispatch · ${esc(bridgeState.remoteDistanceNote || 'Cross-border envoy correspondence')}`
              : '🏛 In-Person Sovereign Audience (Same Seat)'}
          </div>
          <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">
            <button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="open-dossier" data-id="${esc(character.id)}">Full Dossier</button>
            ${character.locationId ? `<button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="focus-location" data-id="${esc(character.locationId)}">Locate Seat</button>` : ''}
          </div>
        </div>
        <div class="rel-human-summary" data-testid="parley-human-relationship-summary" style="padding:6px 8px;background:#16100b;border:1px solid rgba(212,179,110,0.28);border-radius:4px;font-size:11px;line-height:1.38">
          <strong style="display:block;color:var(--gold-bright);margin-bottom:2px">${esc(humanRelSummary.headline)}</strong>
          <small style="display:block;color:var(--ink-muted);font-size:10.5px">${esc(humanRelSummary.guidance)}</small>
        </div>
        ${(() => {
          const witnessedChips = [
            ...activeMods.map(m => ({ tag: 'WITNESSED', text: `${m.label || m.reason || 'Standing'} (${Number(m.value) >= 0 ? '+' : ''}${Math.round(Number(m.value || 0))})` })),
            ...(epistemicView?.knownFacts || []).slice(0, 2).map(f => ({ tag: 'WITNESSED', text: String(f.summary || f.title || '').slice(0, 80) })),
            ...semanticList.slice(0, 2).map(sm => ({ tag: 'WITNESSED', text: String(sm.summary || sm.belief || sm).slice(0, 80) }))
          ].filter(c => c.text).slice(0, 3);
          const hearsayChips = (epistemicView?.knownRumors || []).slice(0, 2).map(r => ({
            tag: 'HEARSAY',
            text: `${String(r.summary || '').slice(0, 74)} (${Math.round((r.confidence ?? 0.55) * 100)}%)`
          })).filter(c => c.text);
          const allChips = [...witnessedChips, ...hearsayChips];
          if (!allChips.length && Array.isArray(record.memories) && record.memories.length) {
            allChips.push({ tag: 'WITNESSED', text: String(record.memories[0]).slice(0, 80) });
          }
          if (!allChips.length) return '';
          return `
            <div data-testid="parley-negotiation-memory-tags" style="margin-top:6px;padding:6px 8px;background:#130e0a;border:1px solid rgba(196,155,78,0.22);border-radius:4px;font-size:10.5px">
              <strong style="display:block;font-size:9.5px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold);margin-bottom:4px">Negotiation Memory &amp; Epistemic Basis</strong>
              <div style="display:flex;flex-direction:column;gap:3px">
                ${allChips.map(ch => `
                  <div style="display:flex;align-items:flex-start;gap:5px;line-height:1.3">
                    <span class="intel-rel-tag ${ch.tag === 'WITNESSED' ? 'intel-rel-confirmed' : 'intel-rel-rumor'}" style="flex-shrink:0;font-size:8.5px;padding:1px 4px">${ch.tag}</span>
                    <span style="color:#ded3bd">${esc(ch.text)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        })()}
        ${lastDelta ? `
          <div class="rel-delta-row" title="Latest conversation shifts">
            ${sevenAxes.map(ax => {
              const d = lastDelta[ax.key];
              if (!d) return '';
              const isNeg = ax.key === 'resentment' ? d > 0 : d < 0;
              return `<span class="rel-delta-pill ${isNeg ? 'neg' : ''}">${d > 0 ? '+' : ''}${d} ${esc(ax.label.split(' ').pop())}</span>`;
            }).join('')}
          </div>
        ` : ''}
        <details class="rel-progressive-details" open>
          <summary style="cursor:pointer;font-size:10.5px;color:var(--gold);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">7-Axis Standing Breakdown (${knownFactsCount} Facts · ${knownRumorsCount} Rumors)</summary>
          <div class="rel-axes-stack" data-testid="parley-7-axis-gauges">
            ${sevenAxes.map(ax => `
              <div class="rel-gauge">
                <div style="display:flex;justify-content:space-between;font-size:11px">
                  <span style="${ax.warn ? 'color:#e27b7e;font-weight:600' : ''}">${esc(ax.label)}</span>
                  <strong class="tabular">${ax.val}/100</strong>
                </div>
                <div class="rel-bar-track"><div class="rel-bar-fill" style="width:${Math.max(0, Math.min(100, ax.val))}%;background:${ax.color}"></div></div>
              </div>
            `).join('')}
            <div style="font-size:10px;color:var(--ink-muted);margin-top:2px;display:flex;justify-content:space-between">
              <span>Epistemic Visibility</span>
              <strong class="tabular" style="color:var(--gold-bright)">${knownFactsCount} Facts · ${knownRumorsCount} Rumors</strong>
            </div>
          </div>
        </details>
        ${topGoals.length ? `
          <div style="padding:6px 7px;background:#16100b;border:1px solid rgba(212,179,110,0.22);border-radius:4px;margin-bottom:6px;font-size:11px">
            <strong style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold);margin-bottom:3px">Active Ambitions${agentProfile?.leverageScore ? ` · Lev ${agentProfile.leverageScore}` : ''}</strong>
            ${topGoals.map(g => `<div style="color:var(--ink);margin-bottom:2px">▸ ${esc(g.label)}</div>`).join('')}
            ${agentProfile?.traitVector ? `<div style="color:var(--ink-muted);font-size:10px;margin-top:3px">Hon ${agentProfile.traitVector.honor} · Amb ${agentProfile.traitVector.ambition} · Prag ${agentProfile.traitVector.pragmatism} · Mar ${agentProfile.traitVector.martial}</div>` : ''}
          </div>
        ` : ''}
        ${(() => {
          const cLife = characterLife;
          if (!cLife) return '';
          const locLabel = String(cLife.locationId || character.locationId || '')
            .replace(/_/g, ' ')
            .replace(/\b\w/g, m => m.toUpperCase());
          const availLabel = ({
            available: 'Available',
            busy_council: 'In Council',
            busy_duty: 'On Duty',
            unavailable_travel: 'In Transit',
            unavailable_war: 'On Campaign',
            deceased_historical: 'Historical'
          }[cLife.availability]) || String(cLife.availability || 'Available').replace(/_/g, ' ');
          return `
            <div data-testid="parley-character-life" style="padding:6px 7px;background:#16100b;border:1px solid rgba(212,179,110,0.2);border-radius:4px;margin-bottom:6px;font-size:10.5px;line-height:1.38">
              <strong style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold);margin-bottom:3px">Live Presence · ${esc(cLife.travelStatus === 'traveling' ? 'In Transit' : availLabel)}</strong>
              <div style="color:var(--ink);margin-bottom:2px">At <strong>${esc(locLabel)}</strong> · ${esc(cLife.currentActivity || 'Stewardship')}</div>
              ${cLife.interruptedBy?.reason ? `<div style="color:#e5a96e;font-size:10px">Interrupted: ${esc(cLife.interruptedBy.reason.slice(0, 88))}</div>` : ''}
            </div>
          `;
        })()}
        ${character.cognitiveIdentity ? `
          <div data-testid="parley-cognitive-profile" style="padding:6px 7px;background:#16100b;border:1px solid rgba(212,179,110,0.2);border-radius:4px;margin-bottom:6px;font-size:10.5px;line-height:1.38">
            <strong style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold);margin-bottom:3px">Negotiation Profile · ${esc(character.cognitiveIdentity.archetype)}</strong>
            <div style="color:var(--ink);margin-bottom:2px">Style: <strong>${esc(String(character.cognitiveIdentity.negotiationStyle || '').replace(/_/g, ' '))}</strong>${character.cognitiveIdentity.skepticalOfFlattery ? ' · Skeptical of flattery' : ''}</div>
            ${character.cognitiveIdentity.moralBoundaries?.[0] ? `<div style="color:var(--ink-muted);font-size:10px">Red-line: ${esc(character.cognitiveIdentity.moralBoundaries[0].slice(0, 96))}</div>` : ''}
            ${record?.conversationThread?.openCounteroffer?.condition ? `<div style="color:var(--gold-bright);font-size:10px;margin-top:2px">Open Condition: ${esc(record.conversationThread.openCounteroffer.condition.slice(0, 90))}</div>` : ''}
          </div>
        ` : ''}
        ${activeMods.length ? `
          <div style="padding:6px 7px;background:#16100b;border:1px solid rgba(255,255,255,0.07);border-radius:4px;margin-bottom:6px;font-size:10.5px">
            <strong style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold);margin-bottom:3px">Why They Judge You</strong>
            ${activeMods.map(mod => `<div style="display:flex;justify-content:space-between;gap:4px;color:var(--ink-muted);margin-bottom:2px"><span>${esc(mod.label)}</span><strong class="tabular" style="color:${mod.delta >= 0 ? 'var(--emerald)' : '#e27b7e'}">${mod.delta >= 0 ? '+' : ''}${mod.delta}</strong></div>`).join('')}
          </div>
        ` : ''}
        <button type="button" class="cmd-btn" data-action="read-intent" data-id="${character.id}">Read Inner Intent</button>
        ${thoughtInfo ? `
          <div style="padding:8px;background:#16100b;border:1px solid var(--gold);border-radius:4px;font-size:12px">
            <strong style="display:block;color:var(--gold-bright);margin-bottom:3px">Hidden Inner Thought</strong>
            <em>"${esc(thoughtInfo.thought)}"</em>
            <small style="display:block;color:var(--ink-muted);margin-top:4px">${esc(thoughtInfo.vectorSummary)}</small>
          </div>
        ` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
          <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold)">Salient Memories</strong>
          <button type="button" class="rp-mini-btn" data-action="clear-npc-memory" data-char="${character.id}" title="Reset this character's chat log &amp; polluted memories">Reset</button>
        </div>
        <div>
          ${semanticList.map(sm => `<div style="font-size:11px;color:var(--gold-bright);margin-bottom:4px">◆ ${esc(sm.summary)}</div>`).join('')}
          ${record.memories.slice(0, 4).map(m => `<div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px">• ${esc(m)}</div>`).join('')}
        </div>
      </aside>

      <section class="dialogue-col-center">
        <img class="artisan-parley-chamber-img" src="${esc(formatArtUrl(locArt))}" alt="" aria-hidden="true" loading="lazy" referrerpolicy="no-referrer">
        <div class="dialogue-prose-scroll" id="parleyScrollPane">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-family:var(--font-display);font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:var(--gold)">Sovereign Parley Stage</span>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="cmd-btn" data-action="open-ai-settings">AI Settings</button>
              <button type="button" class="cmd-btn" data-action="open-writ-drafter">Writ Seal</button>
              <button type="button" id="btnConcludeParley" class="cmd-btn bw-btn-close-crimson" data-action="close-modal">✕ Conclude (Esc)</button>
            </div>
          </div>
          ${contextCue && contextCue.available ? `
            <div class="parley-context-strip" data-testid="parley-context-strip">
              <div class="parley-context-top">
                <span class="parley-posture ${esc(contextCue.postureTone)}">Standing: ${esc(contextCue.posture)}</span>
                <span class="intel-meta-inline">${esc(contextCue.contextTags.join(' · '))}</span>
              </div>

            </div>
          ` : ''}
          <p class="scene-narration">${formatRoleplayProse(scene)}</p>
          ${transcript.map((entry, idx) => {
            if (entry && typeof entry === 'object' && entry.speaker === 'Eldar') {
              const modeTag = entry.rpMode === 'do' ? '<span class="rp-msg-tag">DO</span> ' : entry.rpMode === 'narrate' ? '<span class="rp-msg-tag story">STORY</span> ' : '';
              return `<div class="player-speech-block">${modeTag}<strong>Eldar Garamov:</strong> ${formatRoleplayProse(entry.text)}</div>`;
            }
            const obj = typeof entry === 'string'
              ? { text: entry, variants: [entry], variantIdx: 0 }
              : (entry || { text: '', variants: [''], variantIdx: 0 });
            const variants = Array.isArray(obj.variants) && obj.variants.length ? obj.variants : [obj.text || ''];
            const vIdx = Math.max(0, Math.min(variants.length - 1, obj.variantIdx || 0));
            const shownText = variants[vIdx] || obj.text || '';
            const emo = obj.emotion?.primary ? String(obj.emotion.primary).replace(/_/g, ' ') : (character.toneTag || '');
            const isLatestNpc = idx === lastNpcIdx && idx > 0;
            return `
              <blockquote class="npc-speech-block">
                <div class="npc-msg-meta">
                  <button type="button" class="rp-mini-btn" data-action="speak-message" data-msg-idx="${idx}" title="Speak aloud in ${esc(character.name)}'s pitch">Voice</button>
                  ${isLatestNpc ? `
                    <span class="rp-swipe-controls">
                      ${variants.length > 1 ? `<button type="button" class="rp-mini-btn" data-action="swipe-variant" data-dir="-1" aria-label="Previous reply">◀</button><span class="tabular">${vIdx + 1}/${variants.length}</span><button type="button" class="rp-mini-btn" data-action="swipe-variant" data-dir="1" aria-label="Next reply">▶</button>` : ''}
                      <button type="button" class="rp-mini-btn" data-action="regenerate-parley" data-char="${character.id}" ${isLoading ? 'disabled' : ''}>↻ Regenerate</button>
                      <button type="button" class="rp-mini-btn" data-action="open-ai-settings">Change model</button>
                    </span>
                  ` : ''}
                </div>
                <div>${formatRoleplayProse(shownText)}</div>
                ${obj.preview && isLatestNpc ? `<div class="parley-wording-preview"><strong>Alternative wording</strong><div>${formatRoleplayProse(obj.preview)}</div><small>Existing game outcomes remain unchanged.</small><div><button type="button" class="rp-mini-btn" data-action="resolve-parley-preview" data-char="${character.id}" data-apply="true">Use wording</button> <button type="button" class="rp-mini-btn" data-action="resolve-parley-preview" data-char="${character.id}" data-apply="false">Discard</button></div></div>` : ''}
              </blockquote>
            `;
          }).join('')}
          ${isLoading ? `<div class="ai-typing-indicator" id="parleyStreamingIndicator">${esc(character.name)} is composing a reply…<div id="parleyStreamingText" style="margin-top:4px;color:var(--ink);font-style:italic"></div></div>` : ''}
          ${lastError ? `
            <div class="ai-error-banner" role="alert">
              <div><strong>Live AI Notice (${esc(lastError.code || 'Notice')}):</strong> ${esc(lastError.message)}</div>
              <div class="action-row" style="margin-top:6px">
                <button type="button" class="cmd-btn gold" data-action="retry-parley" data-char="${character.id}">↻ Retry</button>
                <button type="button" class="cmd-btn" data-action="switch-free-model" data-char="${character.id}">Switch Free Model</button>
                <button type="button" class="cmd-btn" data-action="offline-turn-fallback" data-char="${character.id}">Offline Turn</button>
                <button type="button" class="cmd-btn" data-action="open-ai-settings">AI Settings</button>
              </div>
            </div>
          ` : ''}
          ${evaluatedProposals.length ? `
            <div class="parley-proposals-box" data-testid="parley-proposals" style="display:flex;flex-direction:column;gap:8px;margin-top:8px;padding:10px;background:#101520;border:1px solid rgba(212,179,110,0.32);border-radius:6px">
              <div style="font-family:var(--font-display);font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:var(--gold-bright)">
                Proposed Sovereign Orders · Explicit Confirmation Required
              </div>
              ${evaluatedProposals.map((prop, pIdx) => {
                const statusLabel = prop.status === 'executed'
                  ? 'Executed'
                  : prop.status === 'pending_confirmation'
                    ? 'Pending Confirmation'
                    : prop.status === 'recommendation'
                      ? 'Recommendation'
                      : prop.status === 'invalidated'
                        ? 'Invalidated (Terms Changed)'
                        : prop.status === 'duplicate'
                          ? 'Duplicate'
                          : prop.status === 'declined'
                            ? 'Declined'
                            : 'Blocked';
                const statusColor = prop.status === 'executed'
                  ? '#57b278'
                  : prop.status === 'pending_confirmation'
                    ? '#e2c07a'
                    : prop.status === 'recommendation'
                      ? '#7cb5e8'
                      : prop.status === 'invalidated'
                        ? '#e6a055'
                        : prop.status === 'declined'
                          ? '#9ea7b8'
                          : '#d6686c';
                const hasDetails = Boolean(
                  (prop.prerequisites && prop.prerequisites.length)
                  || (prop.directEffects && prop.directEffects.length)
                  || (prop.strategicRisks && prop.strategicRisks.length)
                  || (prop.secondaryConsequences && prop.secondaryConsequences.length)
                  || prop.reversibilityNote
                );
                return `
                  <div class="parley-proposal-card" data-proposal-status="${esc(prop.status)}" style="padding:8px 10px;background:#151b28;border:1px solid rgba(255,255,255,0.08);border-radius:5px;font-size:12px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                      <strong>${esc(prop.title || prop.command)}</strong>
                      <span style="font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${statusColor}">${esc(statusLabel)}</span>
                    </div>
                    ${prop.effectsSummary ? `<div style="margin-top:4px;color:var(--ink-muted)">${esc(prop.effectsSummary)}</div>` : ''}
                    <div style="margin-top:4px;display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--ink-muted)">
                      ${prop.executingActor ? `<span>Authority: <strong style="color:var(--ink)">${esc(prop.executingActor)}</strong></span>` : ''}
                      ${prop.targetLabel ? `<span>Target: <strong style="color:var(--ink)">${esc(prop.targetLabel)}</strong></span>` : ''}
                      ${prop.costSM ? `<span>Cost: <strong style="color:var(--gold-bright)">${Number(prop.costSM).toLocaleString()} SM</strong></span>` : ''}
                      ${typeof prop.reversible === 'boolean' ? `<span>${prop.reversible ? 'Reversible' : 'Binding'}</span>` : ''}
                    </div>
                    ${hasDetails ? `
                      <details style="margin-top:5px;font-size:11px;color:var(--ink-muted)">
                        <summary style="cursor:pointer;color:var(--gold)">Inspect Requirements, Risks &amp; Consequences</summary>
                        <div style="margin-top:5px;padding:6px 8px;background:#16100b;border-radius:4px;display:flex;flex-direction:column;gap:4px">
                          ${prop.resourcesRequired?.length ? `<div><strong style="color:var(--ink)">Resources:</strong> ${esc(prop.resourcesRequired.join(' · '))}</div>` : ''}
                          ${prop.prerequisites?.length ? `<div><strong style="color:var(--ink)">Prerequisites:</strong> ${esc(prop.prerequisites.join('; '))}</div>` : ''}
                          ${prop.directEffects?.length ? `<div><strong style="color:#78c892">Direct Effects:</strong> ${esc(prop.directEffects.join('; '))}</div>` : ''}
                          ${prop.strategicRisks?.length ? `<div><strong style="color:#e6a055">Strategic Risks:</strong> ${esc(prop.strategicRisks.join('; '))}</div>` : ''}
                          ${prop.secondaryConsequences?.length ? `<div><strong style="color:#8fbfe8">Downstream Ripple:</strong> ${esc(prop.secondaryConsequences.join('; '))}</div>` : ''}
                          ${prop.reversibilityNote ? `<div><strong style="color:var(--ink)">Reversibility:</strong> ${esc(prop.reversibilityNote)}</div>` : ''}
                        </div>
                      </details>
                    ` : ''}
                    ${prop.restrictions && !hasDetails ? `<div style="margin-top:3px;font-size:11px;color:var(--ink-muted)">Restrictions: ${esc(prop.restrictions)}</div>` : ''}
                    ${prop.reason ? `<div style="margin-top:4px;font-size:11px;color:${prop.status === 'invalidated' ? '#e6a055' : (prop.status === 'rejected' ? '#e27b7e' : '#8fbfe8')}">${esc(prop.reason)}</div>` : ''}
                    ${prop.executionMessage ? `<div style="margin-top:4px;font-size:11px;color:#57b278">${esc(prop.executionMessage)}</div>` : ''}
                    ${prop.canPlayerConfirm && (prop.status === 'pending_confirmation' || prop.status === 'recommendation') ? `
                      <div style="display:flex;gap:6px;margin-top:6px">
                        <button type="button" class="cmd-btn gold" style="font-size:11px;padding:3px 9px" data-action="confirm-ai-proposal" data-proposal-idx="${pIdx}">Confirm &amp; Seal Order</button>
                        <button type="button" class="cmd-btn" style="font-size:11px;padding:3px 9px" data-action="dismiss-ai-proposal" data-proposal-idx="${pIdx}">Decline</button>
                      </div>
                    ` : ''}
                    ${prop.status === 'invalidated' && prop.refreshedProposal && prop.refreshedProposal.canPlayerConfirm ? `
                      <div style="display:flex;gap:6px;margin-top:6px">
                        <button type="button" class="cmd-btn gold" style="font-size:11px;padding:3px 9px" data-action="refresh-ai-proposal" data-proposal-idx="${pIdx}">Review Updated Order (${Number(prop.refreshedProposal.costSM || 0).toLocaleString()} SM)</button>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
          ${interjection ? `
            <div class="companion-interjection">
              <strong>${interjection.deliveryMode === 'courier_dispatch' ? 'Courier dispatch from ' : ''}${esc(interjection.speaker)}${interjection.deliveryMode === 'courier_dispatch' ? ':' : ' whispers:'}</strong> ${esc(interjection.note)}
            </div>
          ` : ''}
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--border-hairline);padding-top:10px">
          <div class="rp-mode-bar" role="group" aria-label="Roleplay input mode">
            <button type="button" class="rp-mode-btn ${rpMode === 'say' ? 'active' : ''}" data-action="set-rp-mode" data-mode="say">Say</button>
            <button type="button" class="rp-mode-btn ${rpMode === 'do' ? 'active' : ''}" data-action="set-rp-mode" data-mode="do">*Do / Action*</button>
            <button type="button" class="rp-mode-btn ${rpMode === 'narrate' ? 'active' : ''}" data-action="set-rp-mode" data-mode="narrate">Story Event</button>
            <button type="button" class="cmd-btn" style="margin-left:auto;padding:3px 9px;font-size:11px" data-action="continue-parley" data-char="${character.id}" ${isLoading ? 'disabled' : ''}>▶ Continue</button>
          </div>
          <form id="parleyFreeTextForm" class="parley-chat-form" data-char="${character.id}">
            <input id="parleyFreeTextInput" type="text" placeholder="${rpMode === 'do' ? 'Describe physical action (e.g. slides sealed charter across table)…' : rpMode === 'narrate' ? 'Narrate a scene turn or courier interrupting the room…' : `Speak freely or use *actions* with ${esc(character.name)}…`}" aria-label="Free-form dialogue input" ${isLoading ? 'disabled' : ''}>
            <button type="submit" class="cmd-btn gold" ${isLoading ? 'disabled' : ''}>${esc(t('ui.parley.send', null, 'Speak'))}</button>
          </form>
          ${attachedIds.length ? `
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;font-size:11px;color:var(--gold-bright)">
              <span>${esc(t('ui.parley.evidence_table', null, 'Evidence Table'))}:</span>
              ${attachedIds.map(cid => `<span class="ai-evidence-chip">Card #${cid}</span>`).join('')}
            </div>
          ` : ''}
          ${followUpHooks.length ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${followUpHooks.map(hook => `
                <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 8px;white-space:normal;text-align:left;max-width:100%;line-height:1.3" data-action="use-followup-hook" data-char="${character.id}" data-hook="${esc(hook)}">${esc(hook)}</button>
              `).join('')}
            </div>
          ` : ''}
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 9px" data-action="toggle-parley-topics">
              ${topicsExpanded ? 'Hide Diplomacy Topics ▴' : `Suggested Diplomacy Topics (${availableTopics.length}) ▾`}
            </button>
            <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 9px" data-action="ask-companion-whisper" data-char="${character.id}">Companion Counsel</button>
            <span style="font-size:11px;color:var(--ink-muted)">Stance: <strong>${esc(t(PARLEY_STANCE_I18N_KEYS[activeStanceId] || '', null, stances.find(s => s.id === activeStanceId)?.label || activeStanceId))}</strong></span>
          </div>
          ${topicsExpanded ? `
            <div class="parley-topics-drawer">
              <div class="stance-bar">
                ${stances.map(st => `
                  <button type="button" class="stance-btn ${activeStanceId === st.id ? 'active' : ''}" data-action="pick-stance" data-stance="${st.id}" title="${esc(st.desc)}">
                    ${esc(t(PARLEY_STANCE_I18N_KEYS[st.id] || '', null, st.label))}
                  </button>
                `).join('')}
              </div>
              <div class="topic-list">
                ${availableTopics.length
                  ? availableTopics.map(t => `
                      <button type="button" class="topic-choice-btn" data-action="speak-topic" data-char="${character.id}" data-topic="${t.id}">
                        ${esc(t.label)}
                      </button>
                    `).join('')
                  : '<div style="padding:8px;color:var(--ink-muted);font-size:12px">Structured council topics settled. Speak freely above or present Story Card evidence on the right.</div>'
                }
              </div>
            </div>
          ` : ''}
        </div>
      </section>

      <aside class="dialogue-col-right">
        <strong style="font-family:var(--font-display);font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:var(--gold)">Evidence & Story Card Table</strong>
        <small style="color:var(--ink-muted);font-size:11px;margin-bottom:4px">Present records directly or attach to your next free-form question.</small>
        ${extendedCards.length ? `
          <div style="margin-bottom:6px">
            <span style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold-bright);margin-bottom:4px">Matched 1,000-Archive Dossiers (${extendedCards.length})</span>
            ${extendedCards.slice(0, 4).map(ext => `
              <div class="vellum-inlay" style="margin-bottom:5px;padding:6px 8px">
                <strong style="display:block;font-size:11px;color:#231b13">${esc(ext.title)}</strong>
                <small style="display:block;font-size:10.5px;color:#4a3b2c">${esc((ext.entry || '').slice(0, 105))}…</small>
              </div>
            `).join('')}
          </div>
        ` : ''}
        ${evidenceCards.map(card => `
          <div class="evidence-card-btn artisan-evidence-card artisan-vellum-sheet" style="gap:5px">
            <span class="artisan-wax-seal artisan-evidence-seal" aria-hidden="true">#${card.id}</span>
            <strong class="artisan-evidence-title">Card #${card.id} · ${esc(card.evidenceTag)}</strong>
            <small class="artisan-evidence-summary">${esc(card.summary.slice(0, 88))}…</small>
            <div style="display:flex;gap:6px;margin-top:4px">
              <button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="present-evidence" data-char="${character.id}" data-card="${card.id}">Present</button>
              <button type="button" class="cmd-btn ${attachedIds.includes(card.id) ? 'gold' : ''}" style="padding:3px 8px;font-size:11px" data-action="toggle-attach-evidence" data-card="${card.id}">
                ${attachedIds.includes(card.id) ? 'Attached ✓' : 'Attach'}
              </button>
            </div>
          </div>
        `).join('')}
      </aside>
    </div>
  `;
}

export function renderWarCouncilHTML(councilData = null, isLoading = false, sim = null) {
  const responses = councilData?.responses || [];
  const rebuttals = councilData?.rebuttals || [];
  const arbitration = councilData?.arbitration || null;
  const cmdView = sim?.state ? buildWarCouncilCommandView(sim.state) : null;
  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Blackthorne War Council Roundtable" style="max-width:1040px" data-testid="war-council-modal">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.factions.warCouncil))}" alt="War Council">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Blackthorne Keep — War Council &amp; Command Deck</h2>
            <small style="color:#d6ceb8">Summon Allied Vassal Commanders · Issue Strategic Directives · 3-Round Roundtable</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Adjourn [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="display:flex;flex-direction:column;gap:12px;padding:16px">
        ${cmdView ? `
          <section class="wc-command-deck" data-testid="war-council-command-deck" aria-label="Allied Vassal Commanders and Strategic Military Directives">
            <div class="wc-deck-summary">
              <div class="wc-summary-chips">
                <span class="wc-summary-chip">Present Commanders: <strong>${cmdView.presentCommanders.length}</strong></span>
                <span class="wc-summary-chip">En Route: <strong>${cmdView.enRouteCommanders.length}</strong></span>
                <span class="wc-summary-chip">Active Directives: <strong>${cmdView.activeDirectives.length}</strong></span>
                <span class="wc-summary-chip">Allied Troops Mustered: <strong>${cmdView.totalSummonedTroops.toLocaleString()}</strong></span>
                <span class="wc-summary-chip">Treasury: <strong class="tabular">${Math.round(cmdView.treasurySM).toLocaleString()} SM</strong></span>
              </div>
              <small style="color:var(--ink-muted)">Day ${cmdView.currentDay} · Blackthorne Keep Command Authority</small>
            </div>
            <div class="wc-deck-columns">
              <div class="wc-deck-panel">
                <div class="wc-panel-head">
                  <strong>Allied Vassal Commanders</strong>
                  <small>Summon banner marshals &amp; compact allies</small>
                </div>
                <div class="wc-card-grid">
                  ${cmdView.commanders.map(cmdr => {
                    const statusLabel = cmdr.status === 'present'
                      ? 'Seated in Council'
                      : (cmdr.status === 'en_route' ? `En Route (${cmdr.etaRemainingDays}d)` : (cmdr.etaDays === 0 ? 'Immediate' : `${cmdr.etaDays}d Ride`));
                    return `
                      <div class="wc-cmd-card is-${esc(cmdr.status)}" data-commander-card="${esc(cmdr.id)}">
                        <div class="wc-card-top">
                          <strong>${esc(cmdr.name)}</strong>
                          <span class="wc-status-badge status-${esc(cmdr.status)}">${esc(statusLabel)}</span>
                        </div>
                        <small class="wc-card-meta">${esc(cmdr.rank)} · ${esc(cmdr.polityName)} (${esc(cmdr.seatName)})</small>
                        <div class="wc-card-stats">
                          <span>⚔ ${cmdr.troops.toLocaleString()} Troops</span>
                          <span>${cmdr.summonCostSM > 0 ? `${cmdr.summonCostSM} SM` : 'No Billet Cost'}</span>
                        </div>
                        <small class="wc-card-bonus">${esc(cmdr.doctrineBonus)}</small>
                        <button type="button"
                          class="cmd-btn ${cmdr.canSummon ? 'gold' : ''}"
                          data-action="summon-vassal-commander"
                          data-commander-id="${esc(cmdr.id)}"
                          data-testid="summon-commander-${esc(cmdr.id)}"
                          ${cmdr.canSummon ? '' : 'disabled'}>
                          ${cmdr.status === 'present'
                            ? '✓ Seated in War Council'
                            : (cmdr.status === 'en_route'
                              ? `Courier Dispatched (${cmdr.etaRemainingDays}d)`
                              : (cmdr.atWarWithPolity ? `Blocked: ${esc(cmdr.blockedReason)}` : `Summon Commander${cmdr.summonCostSM > 0 ? ` (${cmdr.summonCostSM} SM)` : ''}`))}
                        </button>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
              <div class="wc-deck-panel">
                <div class="wc-panel-head">
                  <strong>Strategic Military Directives</strong>
                  <small>Execute theatre orders &amp; winter logistics</small>
                </div>
                <div class="wc-card-grid">
                  ${cmdView.directives.map(dir => `
                    <div class="wc-dir-card ${dir.active ? 'is-active' : ''}" data-directive-card="${esc(dir.id)}">
                      <div class="wc-card-top">
                        <strong>${esc(dir.name)}</strong>
                        <span class="wc-status-badge ${dir.active ? 'status-present' : 'status-available'}">${dir.active ? `Active (${dir.remainingDays}d)` : `${dir.durationDays}d Term`}</span>
                      </div>
                      <small class="wc-card-meta">${esc(dir.category)} · ${dir.costSM} SM</small>
                      <small class="wc-card-bonus">${esc(dir.effectLabel)}</small>
                      <p class="wc-card-summary">${esc(dir.summary)}</p>
                      <button type="button"
                        class="cmd-btn ${dir.canIssue ? 'gold' : ''}"
                        data-action="issue-military-directive"
                        data-directive-id="${esc(dir.id)}"
                        data-testid="issue-directive-${esc(dir.id)}"
                        ${dir.canIssue ? '' : 'disabled'}>
                        ${dir.active ? `✓ Active (${dir.remainingDays}d left)` : `Issue Directive (${dir.costSM} SM)`}
                      </button>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </section>
        ` : ''}
        <form id="warCouncilForm" class="parley-chat-form">
          <input id="warCouncilInput" type="text" placeholder="Pose a strategic question to your Inner Circle (e.g. Blackfen Bridge, Winter Grain, Rovan's envoy)…" ${isLoading ? 'disabled' : ''}>
          <button type="submit" class="cmd-btn gold" ${isLoading ? 'disabled' : ''}>Convene Round 1</button>
        </form>
        ${isLoading ? `<div class="ai-typing-indicator">Council advisors are weighing the survey ledgers…</div>` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;max-height:36vh;overflow-y:auto">
          ${responses.length ? responses.map((r, idx) => `
            <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:6px;display:flex;flex-direction:column;gap:6px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="color:var(--gold-bright);font-size:13px">${esc(r.name)}</strong>
                <div style="display:flex;gap:5px;align-items:center">
                  <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${esc(r.name)}" data-char="${esc(r.characterId)}" data-read-text="${esc(r.reply)}">🔊 Read</button>
                  <span class="ai-status-pill ${r.mode.startsWith('LIVE_') ? 'live' : 'offline'}">${esc(r.mode.replace('_',' '))}</span>
                </div>
              </div>
              <small style="display:block;color:var(--ink-muted)">${esc(r.title)}</small>
              <p style="margin:0;font-size:12.5px;line-height:1.45">${esc(r.reply)}</p>
              ${r.motion ? `
                <div style="margin-top:auto;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);display:flex;flex-direction:column;gap:5px">
                  <small style="color:#d6ceb8;font-size:11px;line-height:1.35"><strong>Motion:</strong> ${esc(r.motion.label)}${r.motion.costSM > 0 ? ` · ${r.motion.costSM.toLocaleString()} SM` : ''}</small>
                  ${r.motion.strategicProblem ? `<small style="color:var(--ink-muted);font-size:10.5px;line-height:1.3">${esc(r.motion.strategicProblem)}</small>` : ''}
                  ${Array.isArray(r.motion.supportingFacts) && r.motion.supportingFacts.length ? `
                    <div style="font-size:10px;color:#b8b09c;line-height:1.3">
                      ${r.motion.supportingFacts.slice(0, 2).map(f => `<div>• ${esc(f)}</div>`).join('')}
                    </div>
                  ` : ''}
                  ${r.motion.blockedReason && r.motion.executable === false ? `
                    <small style="color:#e58e73;font-size:10.5px;line-height:1.3"><strong>Precondition Blocked:</strong> ${esc(r.motion.blockedReason)}</small>
                  ` : ''}
                  ${r.motion.lastExecutionMessage ? `
                    <small style="color:${r.motion.lastExecutionStatus === 'applied' || r.motion.lastExecutionStatus === 'executed' || r.motion.lastExecutionStatus === 'queued' ? 'var(--emerald)' : '#e58e73'};font-size:10.5px;line-height:1.3">
                      <strong>${esc(String(r.motion.lastExecutionStatus || '').toUpperCase())}:</strong> ${esc(r.motion.lastExecutionMessage)}
                    </small>
                  ` : ''}
                  <button type="button" class="cmd-btn ${r.motion.executable === false ? '' : 'gold'}" style="font-size:11.5px;padding:5px 9px" data-action="seal-council-motion" data-motion-idx="${idx}" data-testid="seal-council-motion-${idx}">
                    ${r.motion.lastExecutionStatus === 'applied' || r.motion.lastExecutionStatus === 'executed' ? 'Motion Sealed' : (r.motion.executable === false ? 'Attempt / Revalidate Motion' : "Seal Advisor's Motion")}
                  </button>
                </div>
              ` : ''}
            </div>
          `).join('') : '<p style="color:var(--ink-muted);margin:0">Ask any question above to hear contrasting counsel from Aliya, Cedric, Lucien, and Odran simultaneously, followed by Round 2 cross-rebuttals and your Round 3 Sovereign Arbitration.</p>'}
        </div>
        ${rebuttals.length ? `
          <div style="padding:10px 12px;background:#15100b;border:1px solid rgba(212,179,110,0.32);border-radius:6px" data-testid="war-council-rebuttals">
            <strong style="display:block;font-size:11.5px;color:var(--gold-bright);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px">Round 2 — Adviser Cross-Rebuttals (${rebuttals.length})</strong>
            <div style="display:flex;flex-direction:column;gap:7px">
              ${rebuttals.map(rb => `
                <div style="padding:7px 9px;background:#1e1610;border-left:2px solid var(--gold);border-radius:4px;font-size:12px">
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:2px">
                    <strong style="color:var(--gold-bright)">${esc(rb.speakerName)} → ${esc(rb.targetName)}</strong>
                    <span style="font-size:10.5px;color:var(--ink-muted)">${esc(rb.tension)}</span>
                  </div>
                  <p style="margin:0;color:var(--ink);line-height:1.4">${esc(rb.text)}</p>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        ${responses.length ? `
          <form id="warCouncilArbitrationForm" style="padding:10px 12px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:6px;display:flex;flex-direction:column;gap:8px" data-testid="war-council-arbitration">
            <strong style="font-size:11.5px;color:var(--gold-bright);text-transform:uppercase;letter-spacing:0.05em">Round 3 — Sovereign Arbitration (Eldar's Binding Decree)</strong>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <select id="councilStanceSelect" style="padding:6px 8px;background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;font-size:12px">
                ${COUNCIL_STANCES.map(st => `<option value="${esc(st.id)}">${esc(st.label)}</option>`).join('')}
              </select>
              <input id="councilDecreeInput" type="text" placeholder="Record your binding Sovereign Decree for all present advisers to witness…" style="flex:1;min-width:220px;padding:6px 8px;background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;font-size:12px">
              <button type="submit" class="cmd-btn gold">Seal Sovereign Decree</button>
            </div>
            ${arbitration ? `<div style="font-size:11.5px;color:var(--emerald)">✓ ${esc(arbitration.chronicleLine)} (${arbitration.memoryWrites.length} persistent council memories recorded)</div>` : ''}
          </form>
        ` : ''}
      </div>
    </div>
  `;
}

export function renderGreatGatheringSummitHTML(summitState, rollCallResult = null) {
  if (!summitState) return '';
  const el = summitState.eligibility;
  const pct = Math.min(100, Math.round((summitState.authenticatedVotes / summitState.quorumRequired) * 100));
  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="The Great Gathering of Crowns — 7-Elector Summit" style="max-width:980px" data-testid="great-gathering-summit">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.factions.sevenElectors))}" alt="The Great Gathering of Crowns">
        <div class="settlement-banner-overlay">
          <div>
            <h2>The Great Gathering of Crowns — 7-Elector Quorum Chamber</h2>
            <small style="color:#d6ceb8">Strict Constitutional Rule: 4 of 7 Authenticated Electoral Seals Confer High Throne Recognition</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Leave Chamber [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="display:flex;flex-direction:column;gap:12px;padding:16px">
        <div style="padding:10px 12px;background:#16100b;border:1px solid ${summitState.quorumMet ? 'rgba(87,178,120,0.55)' : 'rgba(212,179,110,0.35)'};border-radius:6px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px">
            <strong style="color:${summitState.quorumMet ? 'var(--emerald)' : 'var(--gold-bright)'}">Authenticated High Throne Quorum: ${summitState.authenticatedVotes} / 4 Needed (${summitState.pledgedCount} / 7 Pledged)</strong>
            <span class="tabular" style="font-size:11.5px;color:var(--ink-muted)">Day ${el.day} · ${el.atValedorn ? 'In Person at Valedorn' : 'Proxy Seal Chamber'}</span>
          </div>
          <div style="height:7px;background:#2a2016;border-radius:4px;overflow:hidden;margin-bottom:6px">
            <div style="height:100%;width:${pct}%;background:${summitState.quorumMet ? '#57b278' : '#d4b36e'}"></div>
          </div>
          <small style="color:var(--ink-muted);display:block">${esc(el.statusNote)}</small>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(265px,1fr));gap:9px;max-height:42vh;overflow-y:auto">
          ${summitState.seats.map(seat => `
            <div style="padding:9px 10px;background:#1b140e;border:1px solid ${seat.authenticated ? 'rgba(87,178,120,0.5)' : 'var(--border-hairline)'};border-radius:5px" data-testid="summit-elector-seat">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px">
                <strong style="font-size:12px;color:var(--gold-bright)">${esc(seat.name)}</strong>
                <span class="tabular" style="font-size:11px;color:${seat.authenticated ? 'var(--emerald)' : 'var(--gold)'}">${seat.authenticated ? '✓ SEAL AUTHENTICATED' : `${seat.support} / 70`}</span>
              </div>
              <small style="display:block;color:var(--ink-muted);margin-bottom:4px">${esc(seat.holder)} · <em>${esc(seat.priorityDomain)}</em></small>
              <div style="font-size:11px;color:#d6ceb8;margin-bottom:4px"><strong>Rival Offer (${esc(seat.rivalClaimant)}):</strong> ${esc(seat.rivalCounterOffer)}</div>
              ${seat.topBlockers.length
                ? `<div style="font-size:10.5px;color:#e69b8a"><strong>Objection:</strong> ${esc(seat.topBlockers[0])}</div>`
                : `<div style="font-size:10.5px;color:#8ed3a8"><strong>Conclave Ready:</strong> No constitutional objections remaining.</div>`
              }
            </div>
          `).join('')}
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding-top:8px;border-top:1px solid var(--border-hairline)">
          <select id="summitStanceSelect" style="padding:6px 8px;background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px;font-size:12px">
            ${COUNCIL_STANCES.map(st => `<option value="${esc(st.id)}">${esc(st.label)}</option>`).join('')}
          </select>
          <button type="button" class="cmd-btn gold" data-action="cast-summit-roll-call" ${el.canConveneFormalRollCall ? '' : 'disabled'} title="${esc(el.statusNote)}">
            ${el.canConveneFormalRollCall ? 'Call Formal 7-Elector Roll Call' : 'Awaiting Physical Interregnum Summons (Day 3+)'}
          </button>
        </div>
        ${rollCallResult ? `
          <div style="padding:8px 10px;background:#0d1613;border:1px solid ${rollCallResult.recognized ? 'var(--emerald)' : 'var(--gold)'};border-radius:5px;font-size:12px" data-testid="summit-roll-call-result">
            <strong>${rollCallResult.recognized ? 'HIGH THRONE QUORUM ACHIEVED (4/7+)' : `ROLL CALL RECORDED (${rollCallResult.summit.authenticatedVotes}/7 — ${rollCallResult.summit.votesNeeded} MORE NEEDED)`}</strong>
            ${rollCallResult.shifts?.length ? `<div style="margin-top:4px;color:var(--ink-muted)">Electoral shifts: ${rollCallResult.shifts.map(sh => `${esc(sh.name)} (${sh.delta > 0 ? '+' : ''}${sh.delta} → ${sh.newSupport}%)`).join(' · ')}</div>` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

export function renderTreatyDrafterHTML(sim, draft = {}) {
  const targetPolityId = draft.targetPolityId || 'valedorn';
  const selectedClauses = Array.isArray(draft.clauses) && draft.clauses.length ? draft.clauses : ['grain_import_quota', 'customs_toll_schedule'];
  const sweetenerSM = Math.max(0, Math.round(Number(draft.sweetenerSM || 0)));
  const evalRes = evaluateTreatyAcceptance(sim?.state, targetPolityId, selectedClauses, { sweetenerSM });
  const foreignPolities = POLITIES.filter(p => p.id !== 'garamov_domain');
  const activeTreaties = (sim?.state?.politics?.activeTreaties || []).filter(t => t.status === 'active');

  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Multi-Clause Bilateral Treaty Drafter" style="max-width:920px" data-testid="treaty-drafter-modal">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.factions.sevenElectors))}" alt="Treaty & Compact Drafter">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Sovereign Chancery — Multi-Clause Treaty &amp; Compact Drafter</h2>
            <small style="color:#d6ceb8">Combine economic, frontier, fiscal &amp; electoral clauses with transparent acceptance math</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="display:flex;flex-direction:column;gap:12px;padding:16px">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <label style="font-size:12px;color:var(--ink-muted)">Counterparty Polity:
            <select id="treatyPolitySelect" style="margin-left:6px;padding:5px 8px;background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px">
              ${foreignPolities.map(p => `<option value="${esc(p.id)}" ${p.id === targetPolityId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
            </select>
          </label>
          <label style="font-size:12px;color:var(--ink-muted)">Silver Charter Gift:
            <select id="treatySweetenerSelect" style="margin-left:6px;padding:5px 8px;background:#140f0a;color:var(--ink);border:1px solid var(--border-hairline);border-radius:4px">
              ${[0, 500, 1250, 2500, 4000].map(v => `<option value="${v}" ${v === sweetenerSM ? 'selected' : ''}>${v === 0 ? 'None (0 SM)' : `${v.toLocaleString()} SM`}</option>`).join('')}
            </select>
          </label>
        </div>

        <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:12px">
          <div style="display:flex;flex-direction:column;gap:6px">
            <strong style="font-size:11.5px;color:var(--gold-bright);text-transform:uppercase">Select Combinable Clauses (${selectedClauses.length})</strong>
            ${Object.values(TREATY_CLAUSE_CATALOG).map(cl => {
              const checked = selectedClauses.includes(cl.id);
              return `
                <button type="button" class="cmd-btn ${checked ? 'gold' : ''}" style="text-align:left;padding:7px 9px;display:flex;flex-direction:column;gap:2px" data-action="toggle-treaty-clause" data-clause="${esc(cl.id)}">
                  <div style="display:flex;justify-content:space-between;width:100%">
                    <strong>${checked ? '☑' : '☐'} ${esc(cl.label)}</strong>
                    <span class="tabular" style="font-size:11px">${cl.baseAcceptance >= 0 ? '+' : ''}${cl.baseAcceptance}</span>
                  </div>
                  <small style="color:var(--ink-muted);font-weight:400">${esc(cl.summary)}</small>
                </button>
              `;
            }).join('')}
          </div>

          <div style="padding:10px 12px;background:#16100b;border:1px solid ${evalRes.willAccept ? 'rgba(87,178,120,0.5)' : 'rgba(214,95,95,0.45)'};border-radius:6px;display:flex;flex-direction:column;gap:8px" data-testid="treaty-acceptance-breakdown">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="color:${evalRes.willAccept ? 'var(--emerald)' : '#e69b8a'}">${evalRes.willAccept ? 'WILL ACCEPT' : 'WILL DECLINE'}</strong>
              <span class="tabular" style="font-size:13px;font-weight:700;color:${evalRes.willAccept ? 'var(--emerald)' : '#e69b8a'}">${evalRes.totalScore >= 0 ? '+' : ''}${evalRes.totalScore} / +10</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;font-size:11.5px">
              ${evalRes.factors.map(f => `
                <div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
                  <span style="color:var(--ink-muted)">${esc(f.label)}</span>
                  <strong class="tabular" style="color:${f.delta >= 0 ? 'var(--emerald)' : '#e69b8a'}">${f.delta >= 0 ? '+' : ''}${f.delta}</strong>
                </div>
              `).join('')}
            </div>
            <small style="color:var(--ink-muted);line-height:1.35">${esc(evalRes.summary)}</small>
            <button type="button" class="cmd-btn gold" data-action="seal-treaty-draft" ${evalRes.willAccept ? '' : 'disabled'}>Affix Black Warrant Seal &amp; Ratify</button>
            ${activeTreaties.length ? `
              <div style="margin-top:6px;padding-top:8px;border-top:1px solid var(--border-hairline)">
                <strong style="display:block;font-size:11px;color:var(--gold);margin-bottom:4px">Active Ratified Treaties (${activeTreaties.length})</strong>
                ${activeTreaties.slice(-3).map(t => `<div style="font-size:11px;color:var(--ink-muted);margin-bottom:3px">• ${esc(t.targetPolityName)} (${t.clauses.length} clauses · expires Day ${t.expiresDay})</div>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderTimelapseModalHTML(timelapseState) {
  const frames = timelapseState?.keyframes || [];
  const maxIdx = Math.max(0, frames.length - 1);
  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Historical Campaign Map Timelapse" style="max-width:920px" data-testid="timelapse-modal">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.locations.garamovDomain))}" alt="Historical Map Timelapse">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Historical Campaign Map Timelapse</h2>
            <small style="color:#d6ceb8">${frames.length} Recorded Chronicle Keyframes · Pure-2D Canvas Replay</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="display:flex;flex-direction:column;gap:10px;padding:14px">
        <canvas id="timelapseCanvas" width="840" height="420" style="width:100%;height:auto;border-radius:6px;border:1px solid var(--border-hairline);background:#15100b"></canvas>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <button type="button" id="timelapsePlayBtn" class="cmd-btn gold" data-action="timelapse-toggle-play">▶ Play</button>
          <button type="button" class="cmd-btn" data-action="timelapse-speed" data-speed="1">1×</button>
          <button type="button" class="cmd-btn" data-action="timelapse-speed" data-speed="4">4×</button>
          <button type="button" class="cmd-btn" data-action="timelapse-speed" data-speed="10">10×</button>
          <input id="timelapseSlider" type="range" min="0" max="${maxIdx}" value="${maxIdx}" style="flex:1;min-width:160px">
          <span id="timelapseFrameLabel" class="tabular" style="font-size:12px;color:var(--ink-muted)">${maxIdx + 1} / ${Math.max(1, frames.length)}</span>
        </div>
      </div>
    </div>
  `;
}

export function renderWritDrafterHTML(sim) {
  const writs = sim?.state?.politics?.writs || [];
  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Garamov Compact Wax-Seal Writ Drafter" style="max-width:720px">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.locations.garamovDomain))}" alt="Garamov Frontier">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Compact Entry Writ & Wax-Seal Table</h2>
            <small style="color:#d6ceb8">565.0 km Closed Frontier · No outsider enters without Eldar's seal</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:16px;display:flex;flex-direction:column;gap:12px">
        <form id="writDrafterForm" class="vellum-inlay" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:14px">
          <label style="font-size:12px"><strong>Recipient / Envoy</strong>
            <input name="recipientName" value="King Rovan III Royal Envoy" style="width:100%;margin-top:4px;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
          </label>
          <label style="font-size:12px"><strong>Polity</strong>
            <select name="polityId" style="width:100%;margin-top:4px;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
              <option value="garam">Garam Empire (King Rovan III)</option>
              <option value="valedorn">Valedorn Royal Courier</option>
              <option value="ashen">Ashen Empire Envoy</option>
              <option value="avarran">Avarran High Empire</option>
              <option value="ordel">Ordel River Grain Guild</option>
            </select>
          </label>
          <label style="font-size:12px"><strong>Authorized Gate</strong>
            <select name="crossingId" style="width:100%;margin-top:4px;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
              <option value="frostgate">Frostgate Citadel (South Pass)</option>
              <option value="greybridge">Greybridge Bastion (West Span)</option>
              <option value="ashen_stair">Ashen Stair Fort (East Pass)</option>
            </select>
          </label>
          <label style="font-size:12px"><strong>Duration & Tariff</strong>
            <div style="display:flex;gap:6px;margin-top:4px">
              <input name="durationDays" type="number" min="1" max="90" value="14" style="width:50%;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
              <input name="tariffPct" type="number" min="0" max="25" value="3" style="width:50%;padding:6px;background:#f8f3e6;color:#1c1610;border:1px solid #8c6d2f">
            </div>
          </label>
          <div style="grid-column:1 / -1">
            ${renderDecisionForecastHTML(buildDecisionForecastPreview({
              title: 'Projected Frontier Writ Consequence',
              requirements: 'Eldar Garamov Sovereign Seal · 565.0 km Closed Frontier Law',
              affectedActors: ['Frontier Watch Stations', 'Recipient Polity', 'Black Banner Patrols'],
              distanceKm: 110,
              delayedRisk: 'Granting foreign passage eases diplomatic tension but exposes Domain corridors to unauthorized scouts; denial preserves closed-frontier security at minor standing cost.'
            }, sim))}
          </div>
          <div style="grid-column:1 / -1;display:flex;gap:8px;justify-content:flex-end;margin-top:4px">
            <button type="submit" name="decision" value="deny" class="cmd-btn danger">Deny Entry (Enforce Closed Frontier)</button>
            <button type="submit" name="decision" value="grant" class="cmd-btn gold">Stamp Black Wax Seal (Grant Writ)</button>
          </div>
        </form>
        <div>
          <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold)">Issued Frontier Writs (${writs.length})</strong>
          <div style="max-height:160px;overflow-y:auto;margin-top:6px;display:flex;flex-direction:column;gap:5px">
            ${writs.length ? writs.slice(0, 6).map(w => `
              <div class="timer-item">${w.granted ? '✓ GRANTED' : '✖ DENIED'} · <strong>${esc(w.recipientName)}</strong> via ${esc(w.crossingId)} (${w.durationDays}d · ${w.tariffPct}% toll · Day ${w.issuedDay})</div>
            `).join('') : '<div style="font-size:12px;color:var(--ink-muted)">No writs issued yet. Closed-Frontier Law blocks all unpermitted outsiders.</div>'}
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderAISettingsModalHTML(status = getGeminiBridgeStatus(), userCfg = getAIEngineSettings(), testResult = null) {
  const activePreset = userCfg.preset || 'auto';
  const presetList = Object.values(AI_ENGINE_PRESETS);
  const le = status.localEngines || {};
  const sp = status.serverProviders || {};
  const voiceCfg = getVoiceSettings();
  const ttsState = voiceNarrator.getPlaybackState().serverTtsInfo || {};
  const ttsProv = ttsState.providers || {};
  const ollamaTagList = Array.isArray(le.ollama?.models) && le.ollama.models.length ? le.ollama.models.join(', ') : 'none pulled yet';

  const presetMeta = {
    auto: { icon: '⚡', sub: 'Free Cloud + Local Auto-Failover' },
    openrouter: { icon: '☁', sub: '$0 Free OpenRouter Pool' },
    openrouter_roleplay: { icon: '✒', sub: 'Uncensored Roleplay Custom Slug' },
    ollama: { icon: '🖥', sub: 'Unlimited PC Local (Port 11434)' },
    locally_uncensored: { icon: '🛡', sub: 'Local Abliterated (Port 8129)' },
    koboldcpp: { icon: '⚙', sub: 'Local GGML / KoboldCpp' },
    groq: { icon: '⚔', sub: 'High-Speed Open Weights' },
    mistral: { icon: '✦', sub: 'Mistral AI Cloud Backup' },
    gemini: { icon: '❖', sub: 'Google Gemini Fallback' },
    custom_openai: { icon: '🔌', sub: 'Custom OpenAI-Compatible API' },
    offline: { icon: '📜', sub: '100% Built-In Offline Engine' }
  };

  return `
    <div class="settlement-hub artisan-ai-modal artisan-oak-frame" role="dialog" aria-modal="true" aria-label="AI Engine & Uncensored Model Settings" style="max-width:860px">
      <div class="settlement-banner artisan-ai-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.locations.blackthorneKeep))}" alt="Blackthorne Chancery">
        <div class="settlement-banner-overlay artisan-ai-banner-overlay">
          <div>
            <span class="artisan-ai-kicker">THE BLACK WARRANT · CHANCERY COGNITION &amp; VOICE</span>
            <h2>COGNITIVE ENGINE &amp; NEURAL PORTAL HUB</h2>
            <small class="artisan-ai-sub">
              <span class="artisan-ai-mode-badge">${esc(status.label)}</span>
              Preferences saved locally; API keys stay in session memory only
            </small>
          </div>
          <div class="artisan-ai-header-actions">
            <button type="button" class="cmd-btn gold" data-action="test-ai-connection">Test All Connections</button>
            <button type="button" class="cmd-btn bw-btn-close-crimson" data-action="close-modal">✕ Close (Esc)</button>
          </div>
        </div>
      </div>

      <div class="settlement-content artisan-ai-body">
        <section class="artisan-ai-section">
          <span class="artisan-ai-section-title">DETECTED ENGINES &amp; CORE STATUS</span>
          <div class="artisan-engine-grid">
            <div class="artisan-engine-card">
              <span class="artisan-engine-icon" aria-hidden="true">📜</span>
              <div class="artisan-engine-meta">
                <strong>Offline Local Engine</strong>
                <span class="ai-status-pill live">READY (BUILT-IN)</span>
              </div>
            </div>
            <div class="artisan-engine-card" title="Models: ${esc(ollamaTagList)}">
              <span class="artisan-engine-icon" aria-hidden="true">🖥</span>
              <div class="artisan-engine-meta">
                <strong>Ollama (Port 11434)</strong>
                <span class="ai-status-pill ${le.ollama?.running ? 'live' : 'offline'}">${le.ollama?.running ? `RUNNING (${esc((le.ollama.models || [])[0] || 'ready')})` : 'STOPPED'}</span>
              </div>
            </div>
            <div class="artisan-engine-card">
              <span class="artisan-engine-icon" aria-hidden="true">🛡</span>
              <div class="artisan-engine-meta">
                <strong>Locally Uncensored (8129)</strong>
                <span class="ai-status-pill ${le.locallyUncensored?.running ? 'live' : 'offline'}">${le.locallyUncensored?.running ? 'CONNECTED' : 'STOPPED'}</span>
              </div>
            </div>
            <div class="artisan-engine-card">
              <span class="artisan-engine-icon" aria-hidden="true">☁</span>
              <div class="artisan-engine-meta">
                <strong>OpenRouter API</strong>
                <span class="ai-status-pill ${sp.openrouter ? 'live' : 'offline'}">${sp.openrouter ? 'READY (.ENV)' : 'NO SERVER KEY'}</span>
              </div>
            </div>
            <div class="artisan-engine-card" title="Session keys are held in volatile browser memory only and cleared on reload.">
              <span class="artisan-engine-icon" aria-hidden="true">🗝</span>
              <div class="artisan-engine-meta">
                <strong>Session Keys</strong>
                <span class="ai-status-pill ${userCfg.hasSessionApiKey ? 'live' : 'offline'}">${userCfg.hasSessionApiKey ? 'LOADED (MEMORY ONLY)' : 'NONE (PREFER .ENV)'}</span>
              </div>
            </div>
          </div>
        </section>

        <section class="artisan-ai-section">
          <span class="artisan-ai-section-title">STEP 1 — CHOOSE COGNITIVE ARCHITECTURE (1-CLICK SETUP)</span>
          <div class="artisan-arch-grid">
            ${presetList.map(p => {
              const isSelected = activePreset === p.id;
              const pm = presetMeta[p.id] || {};
              const titleText = p.label.split('(')[0].trim();
              const subText = pm.sub || (p.label.match(/\(([^)]+)\)/)?.[1] || 'Neural Engine Profile');
              return `
                <button type="button" class="artisan-arch-card ${isSelected ? 'active' : ''}" data-action="select-ai-preset" data-preset="${p.id}">
                  <span class="artisan-selected-ribbon">SELECTED</span>
                  <span class="artisan-arch-icon" aria-hidden="true">${pm.icon || '⚙'}</span>
                  <span class="artisan-arch-copy">
                    <strong>${esc(titleText)}</strong>
                    <small>${esc(subText)}</small>
                  </span>
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <form id="aiSettingsForm" class="artisan-ai-form">
          <input type="hidden" id="aiPresetInput" name="preset" value="${esc(activePreset)}">
          <div class="artisan-ai-form-head">
            <span class="artisan-ai-section-title" style="margin:0">STEP 2 — ENDPOINT &amp; MODEL CONFIGURATION</span>
          </div>
          <label style="font-size:12px;grid-column:span 2">
            <strong>OpenAI-Compatible Server URL</strong> <small style="color:var(--ink-muted)">(Leave blank for Auto / OpenRouter, or use localhost:11434/v1 · localhost:8129/v1 · https://api.featherless.ai/v1)</small>
            <input id="aiBaseUrlInput" name="baseUrl" type="text" value="${esc(userCfg.baseUrl || '')}" placeholder="Blank = Auto · or http://localhost:11434/v1 / http://localhost:8129/v1" class="artisan-ai-input">
          </label>
          <label style="font-size:12px">
            <strong>Active Model ID</strong>
            <input id="aiModelInput" name="model" type="text" list="freeModelSuggestions" value="${esc(userCfg.model || 'nvidia/nemotron-3-ultra-550b-a55b:free')}" class="artisan-ai-input">
            <datalist id="freeModelSuggestions">
              ${OPENROUTER_ROLEPLAY_MODEL_SUGGESTIONS.map(m => `<option value="${esc(m)}">`).join('')}
              <option value="dolphin-mistral:7b">
              <option value="qwen-3.5-9b-abliterated">
              <option value="qwen2.5-coder:14b">
              <option value="openai/gpt-oss-120b">
              <option value="mistral-small-latest">
            </datalist>
          </label>
          <label style="font-size:12px">
            <strong>OR Roleplay / Custom Slug</strong> <small style="color:var(--ink-muted)">(Saved separately for 1-click RP)</small>
            <input id="aiCustomOrModelInput" name="openrouterCustomModel" type="text" list="freeModelSuggestions" value="${esc(userCfg.openrouterCustomModel || 'cognitivecomputations/dolphin-mistral-24b-venice-edition')}" placeholder="e.g. cognitivecomputations/dolphin-mistral-24b-venice-edition" class="artisan-ai-input">
          </label>
          <label style="font-size:12px;grid-column:span 2">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span><strong>Optional Session API Key / Local Token</strong> <small style="color:var(--ink-muted)">(Held in memory only for this session; never saved to localStorage — prefer server .env)</small></span>
              ${userCfg.hasSessionApiKey ? `<button type="button" class="rp-mini-btn" data-action="clear-ai-session-key">Clear Session Key</button>` : ''}
            </div>
            <input id="aiApiKeyInput" name="apiKey" type="password" value="" autocomplete="off" spellcheck="false" placeholder="${userCfg.hasSessionApiKey ? 'Session key active in memory (leave blank to keep, or enter new key)' : 'Leave blank to use server .env keys automatically'}" class="artisan-ai-input">
          </label>
          <label style="font-size:12px;grid-column:span 2;display:flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" name="matureDialogue" ${userCfg.matureDialogue !== false ? 'checked' : ''}> Allow mature adult consensual dialogue
          </label>
          <label style="font-size:12px;grid-column:span 2;display:flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" name="strictEndpoint" ${userCfg.strictEndpoint ? 'checked' : ''}>
            <span>Lock strictly to this model/server (turn off automatic overflow backup)</span>
          </label>

          <div class="artisan-ai-voice-block">
            <label style="font-size:12px">
              <strong>Cloud Neural Voice Engine (Zero Desktop Apps)</strong>
              <select id="ttsProviderSelect" name="ttsProvider" class="artisan-ai-input">
                ${TTS_PROVIDER_CHOICES.map(ch => `<option value="${ch.id}" ${voiceCfg.provider === ch.id ? 'selected' : ''}>${esc(ch.label)}</option>`).join('')}
              </select>
            </label>
            <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:11px">
              <span class="ai-status-pill ${ttsProv.gemini ? 'live' : 'offline'}">Gemini 30-Voice: ${ttsProv.gemini ? 'Ready' : 'Off'}</span>
              <span class="ai-status-pill ${ttsProv.groq ? 'live' : 'offline'}">Groq Orpheus: ${ttsProv.groq ? 'Ready' : 'Off'}</span>
              <span class="ai-status-pill ${ttsProv.elevenlabs ? 'live' : 'offline'}">ElevenLabs: ${ttsProv.elevenlabs ? 'Ready' : 'Off'}</span>
              <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin-left:4px">
                <input type="checkbox" name="autoVoice" ${voiceCfg.autoVoice ? 'checked' : ''}>
                <span>Auto-Voice</span>
              </label>
              <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;margin-left:4px" title="When unchecked, only spoken dialogue lines are voiced (no narrator interruption)">
                <input type="checkbox" name="narrateActions" ${voiceCfg.narrateActions ? 'checked' : ''}>
                <span>Narrate *Actions*</span>
              </label>
            </div>
            <div style="grid-column:span 2;display:flex;flex-wrap:wrap;gap:6px;align-items:center">
              <small style="color:var(--ink-muted)">Voice Check:</small>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="aliya_jamiyeva">🔊 Audition Aliya (Female)</button>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="rovan_iii">🔊 Audition Rovan (Male)</button>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="ysra_hald">🔊 Audition Sea-Empress Ysra (Female)</button>
              <button type="button" class="rp-mini-btn" data-action="audition-voice" data-char="narrator">🔊 Audition Narrator</button>
            </div>
          </div>

          <div style="grid-column:span 2;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button type="submit" class="cmd-btn gold">Save &amp; Apply Engine</button>
            <button type="button" class="cmd-btn" data-action="test-ai-connection">Test Live AI &amp; Voice Connection</button>
            <button type="button" class="cmd-btn" data-action="export-playtest-telemetry" data-testid="btn-export-playtest-telemetry">Export Playtest Friction Bundle (.json)</button>
          </div>
          ${(() => {
            const fr = telemetry.computePlaytestFrictionReport();
            return `
              <div style="grid-column:span 2;padding:7px 9px;background:#16100b;border:1px solid rgba(196,155,78,0.28);border-radius:4px;font-size:11px;display:flex;flex-wrap:wrap;gap:12px;color:var(--ink-muted)" data-testid="playtest-friction-readout">
                <span>Onboarding: <strong style="color:var(--gold-bright)">${fr.onboardingCompletionPct}%</strong></span>
                <span>1st Decision: <strong style="color:var(--ink)">${fr.timeToFirstDecisionMs !== null ? `${Math.round(fr.timeToFirstDecisionMs / 1000)}s` : 'Pending'}</strong></span>
                <span>Drawer Abandon: <strong style="color:var(--ink)">${fr.drawerAbandonmentPct}%</strong></span>
                <span>Presence Opens: <strong style="color:var(--ink)">${fr.presenceClicks}</strong></span>
              </div>
            `;
          })()}
          ${testResult ? `
            <div data-testid="ai-diagnostic-readout" class="artisan-ai-diagnostics" style="border-color:${testResult.ok ? 'var(--emerald)' : '#e28d57'}">
              <strong style="display:block;color:${testResult.ok ? 'var(--emerald)' : '#e28d57'};margin-bottom:4px">${esc(testResult.message)}</strong>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:6px;font-family:var(--font-mono);font-size:11px;color:var(--ink-muted)">
                <span>HTTP: <strong style="color:var(--ink)">${testResult.httpStatus ?? 0}</strong></span>
                <span>Model: <strong style="color:var(--ink)">${esc(testResult.model || 'none')}</strong></span>
                <span>Latency: <strong style="color:var(--ink)">${testResult.latencyMs ?? 0} ms</strong></span>
                <span>Schema: <strong style="color:${testResult.schemaValid ? 'var(--emerald)' : '#e27b7e'}">${testResult.schemaValid ? 'VALID' : 'INVALID'}</strong></span>
                <span>TTS: <strong style="color:${testResult.ttsReady ? 'var(--emerald)' : 'var(--gold)'}">${esc(testResult.ttsSummary || (testResult.ttsReady ? 'Ready' : 'Fallback'))}</strong></span>
              </div>
            </div>
          ` : ''}
        </form>

        <div class="vellum-inlay artisan-vellum-sheet" style="padding:10px 12px;font-size:12px;line-height:1.5">
          <strong>Easy Player Guide (Zero Guesswork):</strong><br>
          • <strong>Fastest Free Cloud:</strong> Keep <em>Auto Rotation</em> — tries $0 OpenRouter free models first, then overflows cleanly.<br>
          • <strong>100% Unlimited &amp; Uncensored on Your PC:</strong> Click <em>Ollama Unlimited Local</em> (<code>dolphin-mistral:7b</code> on port <code>11434</code>) or open <em>Locally Uncensored</em> (<code>http://localhost:8129/v1</code>, turn Local API ON &amp; Think OFF — 3 min patient wait included automatically).<br>
          • <strong>Fastest Cloud Uncensored RP (2–3s):</strong> Choose <em>OR Roleplay / Custom Slug</em> with any OpenRouter roleplay slug or custom API like Featherless (<code>https://api.featherless.ai/v1</code>).
        </div>
      </div>
    </div>
  `;
}

function renderCrimsonWaxSealSVG(inscription = 'GARAMOV · SEAL') {
  const safeText = esc(String(inscription || 'GARAMOV').slice(0, 18));
  return `
    <span class="wax-seal-badge" aria-hidden="true" title="${safeText}">
      <svg viewBox="0 0 64 64" width="44" height="44" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="waxGrad" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#c83842"/>
            <stop offset="58%" stop-color="#8b1b24"/>
            <stop offset="100%" stop-color="#4e0c12"/>
          </radialGradient>
        </defs>
        <path d="M32 3 L38 7 L45 5 L49 11 L56 12 L57 19 L61 25 L59 32 L61 39 L57 45 L55 52 L48 54 L43 59 L36 58 L32 61 L26 58 L19 59 L14 54 L8 51 L7 44 L3 38 L5 32 L3 25 L7 19 L9 12 L16 11 L20 5 L27 7 Z" fill="url(#waxGrad)" stroke="#38080c" stroke-width="1.5"/>
        <circle cx="32" cy="32" r="20" fill="none" stroke="#e49a9e" stroke-opacity="0.45" stroke-width="1.4"/>
        <circle cx="32" cy="32" r="16" fill="#6d121a" stroke="#c8656c" stroke-opacity="0.38" stroke-width="1"/>
        <path d="M32 19 L36 27 L44 26 L38 33 L41 42 L32 37 L23 42 L26 33 L20 26 L28 27 Z" fill="#e9c894" fill-opacity="0.88"/>
      </svg>
    </span>
  `;
}

export function renderDilemmaModalHTML(dilemma, sim) {
  if (!dilemma) return '';
  const day = (sim?.state?.meta?.totalDaysElapsed || 0) + 1;
  const txt = `${dilemma.title || ''} ${dilemma.summary || ''}`.toLowerCase();
  const dilemmaPolity = dilemma.polityId
    || (txt.includes('rovan') || txt.includes('rimegard') ? 'garam'
      : txt.includes('valedorn') || txt.includes('isolde') || txt.includes('elector') ? 'valedorn'
      : txt.includes('aurevannis') || txt.includes('varkhan') ? 'ashen'
      : txt.includes('skeld') ? 'skeld'
      : txt.includes('ordel') ? 'ordel'
      : 'garamov_domain');
  const sealedBy = dilemma.category ? `${dilemma.category.toUpperCase()} · DAY ${day}` : `DECREE · DAY ${day}`;
  return `
    <div class="dilemma-card" role="dialog" aria-modal="true" aria-label="${esc(dilemma.title)}">
      <div class="dilemma-banner">
        <img src="${esc(formatArtUrl(dilemma.art || ART_ASSETS.factions.warCouncil))}" alt="${esc(dilemma.title)}" referrerPolicy="no-referrer">
        <div class="dilemma-banner-caption" style="display:flex;align-items:center;gap:12px">
          ${renderHeraldicBannerHTML(dilemmaPolity, { size: 'sm' })}
          <div>
            <small style="color:var(--gold);letter-spacing:0.12em;text-transform:uppercase">Campaign Day ${day} · ${esc(dilemma.category)}</small>
            <h2 style="margin:4px 0 0;font-family:var(--font-display);font-size:20px;color:var(--gold-bright)">${esc(dilemma.title)}</h2>
          </div>
        </div>
      </div>
      <div style="padding:18px 20px;display:flex;flex-direction:column;gap:14px">
        <div class="vellum-inlay decree-letter-vellum" style="padding:14px 16px;font-size:15px;line-height:1.58;color:#231b13">
          <div class="decree-letter-head">
            <span>By Sovereign &amp; Chancery Ledger</span>
            <span>${esc(sealedBy)}</span>
          </div>
          <p class="decree-letter-body">${esc(dilemma.summary)}</p>
          <div class="decree-letter-foot">
            <span>Witnessed under High Law · 1,025 Canon Annals</span>
            ${renderCrimsonWaxSealSVG(sealedBy)}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${(dilemma.choices || []).map(ch => `
            <button type="button" class="dilemma-choice-btn" data-action="resolve-dilemma" data-event="${esc(dilemma.id)}" data-choice="${esc(ch.id)}">
              <strong style="color:var(--gold-bright);font-size:14px">${esc(ch.label)}</strong>
              <small style="color:#8ec8a2;font-family:var(--font-mono);font-size:11px">${esc(ch.preview)}</small>
            </button>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderBattleAftermathModalHTML(aftermathOrSim, maybeSim) {
  const isFirstSim = Boolean(aftermathOrSim && aftermathOrSim.state);
  const sim = isFirstSim ? aftermathOrSim : maybeSim;
  const aftermath = isFirstSim ? aftermathOrSim.state?.politics?.pendingBattleAftermath : aftermathOrSim;
  if (!aftermath) return '';
  const day = (sim?.state?.meta?.totalDaysElapsed || 0) + 1;
  const bb = sim?.state?.logistics?.blackBanner || {};
  const isVictory = aftermath.outcome === 'victory';
  const locPolity = aftermath.locationId
    ? (CANON_SETTLEMENTS.find(s => s.id === aftermath.locationId)?.polityId || 'valedorn')
    : 'valedorn';
  const foePolity = locPolity === 'garamov_domain' ? 'garam' : locPolity;
  const rawTitle = String(aftermath.title || aftermath.scenarioId || 'Engagement');
  const displayTitle = rawTitle.includes(' ') ? rawTitle : rawTitle.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return `
    <div class="dilemma-card" role="dialog" aria-modal="true" aria-label="Post-Battle Aftermath — ${esc(displayTitle)}" style="max-width:760px">
      <div class="dilemma-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.factions.blackBanner))}" alt="Post-Battle Aftermath" referrerPolicy="no-referrer">
        <div class="dilemma-banner-caption" style="display:flex;align-items:center;gap:12px">
          ${renderHeraldicBannerHTML('black_banner', { size: 'sm' })}
          <div style="flex:1">
            <small style="color:var(--gold);letter-spacing:0.12em;text-transform:uppercase">Campaign Day ${day} · Post-Battle Aftermath · ${isVictory ? 'TACTICAL VICTORY' : 'HARD-FOUGHT WITHDRAWAL'}</small>
            <h2 style="margin:4px 0 0;font-family:var(--font-display);font-size:20px;color:var(--gold-bright)">${esc(displayTitle)} — Field Reckoning</h2>
          </div>
          ${renderHeraldicBannerHTML(foePolity, { size: 'sm' })}
        </div>
      </div>
      <div style="padding:18px 20px;display:flex;flex-direction:column;gap:14px">
        <div class="aftermath-stat-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px">
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Fallen Veterans (Permanent)</small>
            <strong class="tabular" style="font-size:16px;color:#e27b7e">${aftermath.fatalities} slain</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${bb.permanentDeaths || aftermath.fatalities} in ${bb.replacementPoolYear || 28}/yr pipeline</small>
          </div>
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Infirmary Wounded</small>
            <strong class="tabular" style="font-size:16px;color:var(--gold-bright)">+${aftermath.woundedAdded} wounded</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${bb.wounded ?? aftermath.currentWounded} total in infirmary</small>
          </div>
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Enemy Prisoners Captured</small>
            <strong class="tabular" style="font-size:16px;color:var(--emerald)">${aftermath.prisonersCaptured} captives</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${aftermath.nobleCaptives} noble bannerets · ${aftermath.enemyLosses} enemy casualties</small>
          </div>
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Field Spoils &amp; Medicine</small>
            <strong class="tabular" style="font-size:16px;color:var(--gold-bright)">+${(aftermath.baseRansomCollectedSM || 0).toLocaleString()} SM</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${bb.medicineChests ?? 18} Medicine Chests ready</small>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;background:#16100b;border:1px solid rgba(212,179,110,0.22);border-radius:5px;font-size:11.5px;color:var(--ink-muted)">
          <div style="display:flex;flex-wrap:wrap;gap:10px">
            <span>Arrows Expended: <strong class="tabular" style="color:var(--ink)">${(aftermath.arrowsUsed || 0).toLocaleString()}</strong></span>
            <span>Equipment Wear: <strong class="tabular" style="color:#e2a77b">-${aftermath.equipmentWearPct || 0}%</strong></span>
            <span>Op. Fatigue Added: <strong class="tabular" style="color:#e2a77b">+${aftermath.operationalFatigueDelta || 0}%</strong></span>
            ${aftermath.endingMoraleAvg != null ? `<span>Ending Banner Morale: <strong class="tabular" style="color:var(--emerald)">${aftermath.endingMoraleAvg}%</strong></span>` : ''}
          </div>
          <button type="button" class="cmd-btn gold" data-action="open-battle-replay" data-replay-id="${esc(aftermath.replayId || aftermath.battleId || aftermath.id || '')}" data-testid="btn-aftermath-tactical-replay">Inspect Tactical Replay on Map</button>
        </div>
        ${aftermath.eldarWoundedSevere ? `
          <div style="padding:9px 12px;background:rgba(161,67,72,0.18);border:1px solid rgba(226,123,126,0.45);border-radius:5px;font-size:12px;color:#f3c5c6">
            <strong>Standing Regency Engaged:</strong> Eldar sustained a severe battlefield wound; Grand Duchess Aliya holds temporary civil seals during surgeon confinement while Cedric Ravenshield holds Banner defensive custody.
          </div>
        ` : ''}
        <div class="vellum-inlay" style="padding:12px 14px;font-size:13.5px;line-height:1.5;color:#231b13">
          <strong>Cedric Ravenshield &amp; Mistress Elowen await your field disposition:</strong> Permanent Black Banner fatalities enter the slow probationary oath pipeline (${bb.replacementPoolYear || 28} sworn/year), while wounded veterans and captured enemy levies depend on your immediate command.
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${(aftermath.choices || []).map(ch => `
            <button type="button" class="dilemma-choice-btn" data-action="resolve-battle-aftermath" data-choice="${esc(ch.id)}">
              <strong style="color:var(--gold-bright);font-size:14px">${esc(ch.label)}</strong>
              <span style="display:block;font-size:12px;color:var(--ink-muted);margin:2px 0">${esc(ch.description || '')}</span>
              <small style="color:#8ec8a2;font-family:var(--font-mono);font-size:11px">${esc(ch.preview)}</small>
            </button>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderOverlandSiegeModalHTML(siegeOrSim, simOrLocationId) {
  const isFirstSim = Boolean(siegeOrSim && siegeOrSim.state);
  const sim = isFirstSim ? siegeOrSim : simOrLocationId;
  const explicitObj = (!isFirstSim && siegeOrSim && typeof siegeOrSim === 'object') ? siegeOrSim : null;
  const explicitSiege = (explicitObj && (typeof explicitObj.daysElapsed === 'number' || typeof explicitObj.wallIntegrityPct === 'number' || explicitObj.status))
    ? explicitObj
    : null;
  const explicitLocationId = isFirstSim
    ? (typeof simOrLocationId === 'string' ? simOrLocationId : null)
    : (typeof siegeOrSim === 'string' ? siegeOrSim : (explicitObj?.settlementId || null));
  const targetId = explicitLocationId || explicitSiege?.settlementId || sim?.state?.logistics?.playerParty?.locationId || 'frostgate';
  const activeSiege = explicitSiege || sim?.state?.logistics?.activeSieges?.[targetId] || (sim?.state?.logistics?.activeSiege?.settlementId === targetId ? sim.state.logistics.activeSiege : null) || null;
  const settlement = CANON_SETTLEMENTS.find(s => s.id === (activeSiege?.settlementId || targetId)) || CANON_SETTLEMENTS[0];
  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Overland Fortress Siege — ${esc(settlement.name)}" style="max-width:760px">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(settlement.art || ART_ASSETS.locations.rimegard))}" alt="${esc(settlement.name)}" referrerPolicy="no-referrer">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Overland Fortress Siege — ${esc(settlement.name)}</h2>
            <small style="color:#d6ceb8">5th Sappers &amp; Banner Guard Circumvallation · Tier ${settlement.fortLevel} Fortifications</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:18px;display:flex;flex-direction:column;gap:12px">
        ${activeSiege ? `
          <div class="kv-row"><span>Siege Duration</span><strong class="tabular">Day ${activeSiege.daysElapsed} of Encirclement</strong></div>
          <div class="kv-row"><span>Defender Granary Days Remaining</span><strong class="tabular" style="color:${activeSiege.defenderGranaryDays <= 7 ? 'var(--emerald)' : 'var(--gold-bright)'}">${activeSiege.defenderGranaryDays} days of grain</strong></div>
          <div class="kv-row"><span>Timber Siege-Works Progress</span><strong class="tabular">${activeSiege.timberSiegeWorksPct}% (${activeSiege.timberSpentT || 12} t timber deployed)</strong></div>
          <div class="kv-row"><span>Fortress Curtain Wall Integrity</span><strong class="tabular" style="color:${activeSiege.wallIntegrityPct <= 65 ? '#e27b7e' : 'var(--ink)'}">${activeSiege.wallIntegrityPct}%</strong></div>
          <div class="kv-row"><span>Defender Garrison Morale</span><strong class="tabular" style="color:${activeSiege.defenderMoralePct <= 55 ? '#e27b7e' : 'var(--ink)'}">${activeSiege.defenderMoralePct}%</strong></div>
          <div class="kv-row"><span>2D Walled Siege Assault Readiness</span><strong style="color:${activeSiege.assaultReady ? 'var(--emerald)' : 'var(--gold)'}">${activeSiege.assaultReady ? 'READY FOR BREACH ASSAULT' : 'Awaiting Wall Breach (<=65%) or Siege-Works (>=50%)'}</strong></div>
          <div class="action-row" style="margin-top:8px;flex-wrap:wrap">
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="timber_engines">Advance Timber Mantlets &amp; Rams (300 SM)</button>
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="heavy_trebuchets">Construct Counterweight Trebuchets (600 SM)</button>
            <button type="button" class="cmd-btn ${activeSiege.assaultReady ? 'gold' : ''}" data-action="launch-battle" data-scenario="walled_siege" data-location="${esc(settlement.id)}" ${activeSiege.assaultReady ? '' : 'disabled'}>
              ${activeSiege.assaultReady ? 'Launch 2D Walled Siege Tactical Battle' : '2D Walled Siege (Weakening Defenses…)'}
            </button>
            <button type="button" class="cmd-btn" data-action="siege-op" data-id="${esc(settlement.id)}" data-op="tighten_investment">Tighten Investment (250 SM)</button>
            <button type="button" class="cmd-btn" data-action="siege-op" data-id="${esc(settlement.id)}" data-op="intercept_relief">Intercept Relief (320 SM)</button>
            <button type="button" class="cmd-btn gold" data-action="siege-op" data-id="${esc(settlement.id)}" data-op="negotiate_surrender">Offer Surrender Terms</button>
            <button type="button" class="cmd-btn danger" data-action="lift-siege" data-location="${esc(settlement.id)}">Lift Siege</button>
          </div>
        ` : (() => {
          const siegeCheck = validateSiegePreconditions(sim.state, sim.graph, settlement.id, 'garamov_domain');
          return `
            <p style="margin:0;color:var(--ink-muted)">${siegeCheck.ok ? `No active siege lines around ${esc(settlement.name)} yet. Order the 5th Sappers & Banner Guard to encircle the fortress.` : esc(siegeCheck.reason)}</p>
            <div class="action-row">
              <button type="button" class="cmd-btn ${siegeCheck.ok ? 'gold' : ''}" data-action="start-siege" data-location="${esc(settlement.id)}" ${siegeCheck.ok ? '' : 'disabled'} title="${esc(siegeCheck.ok ? 'Initiate lawful overland fortress siege' : siegeCheck.reason)}">Initiate Overland Fortress Siege</button>
            </div>
          `;
        })()}
      </div>
    </div>
  `;
}

/**
 * War & Peace Conference Modal (Age of History 3 / CK2 explicit territorial settlement drafter)
 */
export function renderPeaceConferenceModalHTML(sim, warId, draft = {}) {
  const s = sim?.state;
  const wars = s?.livingRealm?.activeWars || [];
  const war = wars.find(w => w.id === warId) || wars[0] || null;
  if (!war) {
    return `
      <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Peace Conference" style="max-width:680px" data-testid="peace-conference-modal">
        <div style="padding:18px">
          <h2 style="margin-top:0;color:var(--gold-bright)">War &amp; Peace Conference</h2>
          <p style="color:var(--ink-muted)">No active declared wars currently require peace negotiation.</p>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
    `;
  }
  const peaceType = draft.peaceType || 'negotiated';
  const cedeHoldings = Array.isArray(draft.cedeHoldings) ? draft.cedeHoldings : [];
  const concedeHoldings = Array.isArray(draft.concedeHoldings) ? draft.concedeHoldings : [];
  const warReparationsSM = Number(draft.warReparationsSM || 0);
  const releaseCaptives = Boolean(draft.releaseCaptives);
  const demandVassalage = Boolean(draft.demandVassalage) && peaceType !== 'white_peace';
  const truceDays = Number(draft.truceDays || 360);

  const proposerSide = new Set(war.attackers.includes('garamov_domain') ? war.attackers : war.defenders);
  const enemySide = new Set(war.attackers.includes('garamov_domain') ? war.defenders : war.attackers);
  const canonicalEntries = Object.values(s.livingRealm?.settlementStates || {}).map(st => ({
    id: st.id,
    name: st.name || st.id,
    ownerPolityId: st.ownerPolityId,
    occupierPolityId: st.occupation?.occupierPolityId || null,
    claims: st.claims || [],
    isRegional: false
  }));
  const seenPeaceIds = new Set(canonicalEntries.map(x => x.id));
  const generatedEntries = Object.entries(s.livingRealm?.generatedTerritorialOverrides || {})
    .filter(([gid]) => !seenPeaceIds.has(gid))
    .map(([gid, ov]) => {
      const node = sim?.graph?.getNode?.(gid);
      return {
        id: gid,
        name: node?.name || gid,
        ownerPolityId: ov?.ownerPolityId || node?.polityId || '',
        occupierPolityId: ov?.occupation?.occupierPolityId || null,
        claims: ov?.claims || [],
        isRegional: true
      };
    });
  const allHoldingEntries = [...canonicalEntries, ...generatedEntries];
  const eligibleHoldings = allHoldingEntries.filter(st =>
    enemySide.has(st.ownerPolityId)
    && (proposerSide.has(st.occupierPolityId) || st.claims.some(cid => proposerSide.has(cid)))
  );
  const eligibleConcessions = allHoldingEntries.filter(st =>
    proposerSide.has(st.ownerPolityId)
    && (enemySide.has(st.occupierPolityId) || st.claims.some(cid => enemySide.has(cid)))
  );

  const evalRes = evaluatePeaceSettlement(s, war.id, {
    proposerPolityId: 'garamov_domain',
    peaceType,
    cedeHoldings,
    concedeHoldings,
    warReparationsSM,
    releaseCaptives,
    demandVassalage,
    truceDays
  });
  const netHoldingsDelta = peaceType === 'white_peace' ? 0 : (cedeHoldings.length - concedeHoldings.length);

  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="War & Peace Conference" style="max-width:900px" data-testid="peace-conference-modal" data-war-id="${esc(war.id)}">
      <div class="settlement-banner" style="height:150px">
        <img src="./assets/plates/peace-conference-table.jpg" alt="War & Peace Conference" referrerPolicy="no-referrer">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Peace Conference — ${esc(war.name)}</h2>
            <small style="color:#d6ceb8">Casus Belli: ${esc(war.casusBelliLabel)} · War Score: ${evalRes.proposerWarScore >= 0 ? '+' : ''}${evalRes.proposerWarScore}% · Truce ${truceDays}d</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:16px;display:grid;grid-template-columns:1.25fr 1fr;gap:14px">
        <div>
          <h3 style="margin:0 0 8px;color:var(--gold-bright);font-size:13px">1. Settlement Type &amp; Territorial Terms</h3>
          <div class="action-row" style="margin-top:0;margin-bottom:10px">
            <button type="button" class="cmd-btn ${peaceType === 'negotiated' ? 'gold' : ''}" data-action="set-peace-type" data-peace-type="negotiated">Negotiated Peace</button>
            <button type="button" class="cmd-btn ${peaceType === 'white_peace' ? 'gold' : ''}" data-action="set-peace-type" data-peace-type="white_peace">White Peace (Status Quo)</button>
          </div>
          ${peaceType === 'negotiated' ? `
            <div style="font-size:11.5px;color:var(--ink-muted);margin-bottom:6px">Only holdings explicitly checked below transfer legal ownership; all other occupied holdings return to their legal sovereign upon ratification.</div>
            <div style="display:flex;flex-direction:column;gap:5px;max-height:175px;overflow-y:auto;margin-bottom:8px">
              ${eligibleHoldings.length ? eligibleHoldings.map(st => {
                const checked = cedeHoldings.includes(st.id);
                const occTag = st.occupierPolityId === 'garamov_domain'
                  ? 'OCCUPIED'
                  : (proposerSide.has(st.occupierPolityId) ? 'ALLY OCC.' : 'CLAIMED');
                const scopeTag = st.isRegional ? ' · REGIONAL' : '';
                return `
                  <button type="button" class="cmd-btn ${checked ? 'gold' : ''}" style="text-align:left;justify-content:space-between;display:flex" data-action="toggle-peace-holding" data-holding-id="${esc(st.id)}">
                    <span>${checked ? '☑' : '☐'} Cede ${esc(st.name)}</span>
                    <small style="opacity:0.85">${occTag}${scopeTag}</small>
                  </button>
                `;
              }).join('') : '<div class="intel-empty">Occupy an enemy fortress (with your forces or allies) or press a registered claim to demand territorial cession.</div>'}
            </div>
            ${eligibleConcessions.length ? `
              <div style="margin-bottom:8px" data-testid="peace-concessions-section">
                <div style="font-size:11px;color:#f4b098;margin-bottom:4px;font-weight:600">Offer Territorial Concessions ${evalRes.proposerWarScore < 0 ? '(Recommended to end losing war)' : '(Compromise terms)'}</div>
                <div style="display:flex;flex-direction:column;gap:4px;max-height:120px;overflow-y:auto">
                  ${eligibleConcessions.map(st => {
                    const checked = concedeHoldings.includes(st.id);
                    const tag = enemySide.has(st.occupierPolityId) ? 'ENEMY OCC.' : 'ENEMY CLAIM';
                    return `
                      <button type="button" class="cmd-btn ${checked ? 'danger' : ''}" style="text-align:left;justify-content:space-between;display:flex" data-action="toggle-peace-concession" data-holding-id="${esc(st.id)}">
                        <span>${checked ? '☑' : '☐'} Concede ${esc(st.name)}</span>
                        <small style="opacity:0.85">${tag}${st.isRegional ? ' · REGIONAL' : ''}</small>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}
            <div class="kv-row">
              <span>War Reparations</span>
              <div style="display:flex;gap:4px">
                ${[0, 500, 1500, 3000].map(amt => `<button type="button" class="cmd-btn ${warReparationsSM === amt ? 'gold' : ''}" style="padding:2px 7px;font-size:11px" data-action="set-peace-reparations" data-amount="${amt}">${amt === 0 ? 'None' : `${amt} SM`}</button>`).join('')}
              </div>
            </div>
            <div class="action-row" style="margin-top:8px">
              <button type="button" class="cmd-btn ${demandVassalage ? 'gold' : ''}" data-action="toggle-peace-vassalage" data-testid="btn-toggle-peace-vassalage">${demandVassalage ? '☑' : '☐'} Demand Feudal Vassalage (${esc(evalRes.counterpartyName)} · ≥ +65% War Score)</button>
            </div>
          ` : '<p style="font-size:12px;color:var(--ink-muted)">White Peace ends hostilities immediately, restores all temporarily occupied holdings to their legal owners, and establishes a binding truce.</p>'}
          <div class="action-row" style="margin-top:8px">
            <button type="button" class="cmd-btn ${releaseCaptives ? 'gold' : ''}" data-action="toggle-peace-captives">${releaseCaptives ? '☑' : '☐'} Parole &amp; Exchange Captives (+10 Acceptance)</button>
          </div>
        </div>
        <div style="padding:10px 12px;background:#16100b;border:1px solid ${evalRes.willAccept ? 'rgba(87,178,120,0.5)' : 'rgba(214,95,95,0.45)'};border-radius:6px;display:flex;flex-direction:column;gap:8px" data-testid="peace-acceptance-breakdown">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="color:var(--gold-bright)">Counterparty Response</strong>
            <strong class="tabular" style="color:${evalRes.willAccept ? 'var(--emerald)' : '#e27b7e'}">${evalRes.totalScore >= 0 ? `+${evalRes.totalScore}` : evalRes.totalScore} (${evalRes.willAccept ? 'WILL RATIFY' : 'REJECTS'})</strong>
          </div>
          <div class="kv-row" data-testid="peace-preview-delta" style="margin:0;padding:4px 6px;background:rgba(202,169,98,0.08);border:1px solid rgba(202,169,98,0.22);border-radius:4px;font-size:11px">
            <span>Projected Settlement Delta</span>
            <strong class="tabular" style="color:${netHoldingsDelta > 0 ? 'var(--emerald)' : (netHoldingsDelta < 0 ? '#e27b7e' : 'var(--ink)')}">${netHoldingsDelta >= 0 ? `+${netHoldingsDelta}` : netHoldingsDelta} holdings${warReparationsSM > 0 && peaceType !== 'white_peace' ? ` · +${warReparationsSM.toLocaleString()} SM` : ''}</strong>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;font-size:11.5px">
            ${(evalRes.factors || []).map(f => `
              <div class="kv-row" style="margin:0"><span>${esc(f.label)}</span><strong class="tabular" style="color:${f.delta >= 0 ? 'var(--emerald)' : '#e27b7e'}">${f.delta >= 0 ? `+${f.delta}` : f.delta}</strong></div>
            `).join('')}
          </div>
          <p style="margin:4px 0;font-size:11.5px;color:var(--ink-muted)">${esc(evalRes.summary)}</p>
          <button type="button" class="cmd-btn gold" data-action="ratify-peace-settlement" data-war-id="${esc(war.id)}" ${evalRes.willAccept ? '' : 'disabled'}>Seal &amp; Ratify Peace Settlement</button>
        </div>
      </div>
    </div>
  `;
}

const ENDING_ART_MAP = {
  crown_recognition: () => ART_ASSETS.locations.valedorn || ART_ASSETS.locations.aurevannis || ART_ASSETS.locations.blackthorneKeep,
  northern_bastion: () => ART_ASSETS.locations.blackthorneKeep,
  shadow_reckoning: () => ART_ASSETS.locations.frostgate || ART_ASSETS.locations.blackthorneKeep,
  velden_compact: () => ART_ASSETS.locations.goldmere || ART_ASSETS.locations.valedorn || ART_ASSETS.locations.blackthorneKeep,
  kingmaker_compact: () => ART_ASSETS.locations.valedorn || ART_ASSETS.locations.silvercross || ART_ASSETS.locations.blackthorneKeep,
  eastern_vanguard: () => ART_ASSETS.locations.rimegard || ART_ASSETS.locations.blackthorneKeep,
  winter_famine_collapse: () => ART_ASSETS.locations.rimegard || ART_ASSETS.locations.blackthorneKeep
};

export function renderCampaignEndingModalHTML(sim, ending = null) {
  const s = sim?.state || {};
  const end = ending || s.meta?.ending || {
    id: 'crown_recognition',
    title: 'Campaign Climax Reached',
    epilogue: 'The Chronicle of the Black Warrant turns to a new age.'
  };
  const electorsBacked = typeof sim?.getElectorSupportCount === 'function'
    ? sim.getElectorSupportCount()
    : (s.politics?.electors || []).filter(e => e.leaning === 'eldar_garamov' || e.backing === 'eldar' || Number(e.eldarSupport || 0) >= 70).length;
  const totalDays = (s.meta?.totalDaysElapsed || 0) + 1;
  const bb = s.logistics?.blackBanner || {};
  const artFn = ENDING_ART_MAP[end.id] || ENDING_ART_MAP.crown_recognition;
  const artUrl = formatArtUrl(artFn() || ART_ASSETS.locations.blackthorneKeep);
  const isCollapse = end.id === 'winter_famine_collapse';
  const sealLabel = isCollapse ? 'CHRONICLE OF FALL' : 'IMPERIAL SEAL OF COMPLETION';
  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Campaign Ending — ${esc(end.title)}" data-testid="campaign-ending-modal" data-ending-id="${esc(end.id)}" style="max-width:780px">
      <div class="settlement-banner" style="height:220px">
        <img src="${esc(artUrl)}" alt="${esc(end.title)}" referrerPolicy="no-referrer">
        <div class="settlement-banner-overlay">
          <div>
            <small style="color:var(--gold-bright);letter-spacing:0.14em;text-transform:uppercase">${sealLabel} · DAY ${totalDays}</small>
            <h2 style="margin-top:4px">${esc(end.title)}</h2>
            <small style="color:#d6ceb8">${esc(s.weather?.season || 'Late Autumn')} · Sovereign ${esc(s.meta?.startCharacterId === 'aliya_garamov' ? 'Grand Duchess Aliya Garamov' : 'Grand Duke Eldar Garamov')}</small>
          </div>
          <button type="button" class="cmd-btn" data-action="ending-continue-sandbox">Continue Sandbox [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:18px;display:flex;flex-direction:column;gap:14px">
        <div class="vellum-inlay" style="padding:14px 16px;font-size:14px;line-height:1.6;color:#231b13">
          ${esc(end.epilogue || end.summary || 'The War of the Crowns has reached a decisive historical settlement.')}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Campaign Length</small>
            <strong class="tabular" style="font-size:16px;color:var(--gold-bright)">Day ${totalDays}</strong>
          </div>
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Elector Recognition</small>
            <strong class="tabular" style="font-size:16px;color:var(--emerald)">${electorsBacked} / 7 Electors</strong>
          </div>
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Black Banner Arms</small>
            <strong class="tabular" style="font-size:16px;color:var(--ink)">${bb.mobilizedStrength || 200} / ${bb.totalSworn || 1000}</strong>
          </div>
          <div style="padding:10px;background:#1b140e;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Sovereign Treasury</small>
            <strong class="tabular" style="font-size:16px;color:var(--gold-bright)">${Math.round(s.economy?.treasurySM || 0).toLocaleString()} SM</strong>
          </div>
        </div>
        <div class="action-row" style="justify-content:flex-end;gap:10px;margin-top:4px;flex-wrap:wrap">
          <button type="button" class="cmd-btn" data-action="ending-export-chronicle">Export Illuminated Chronicle</button>
          <button type="button" class="cmd-btn" data-action="export-battle-log-txt">Export Battle Log (.txt)</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-md">Export War Record (.md)</button>
          <button type="button" class="cmd-btn" data-action="export-war-record-pdf">Export War Record (.pdf)</button>
          <button type="button" class="cmd-btn" data-action="ending-new-campaign">Begin New Campaign</button>
          <button type="button" class="cmd-btn gold" data-action="ending-continue-sandbox">Continue Sandbox Campaign</button>
        </div>
      </div>
    </div>
  `;
}

export function renderFrontierInterceptionModalHTML(interception, sim = null) {
  const rec = interception || {};
  const frostgateArt = formatArtUrl(ART_ASSETS.locations.frostgate || ART_ASSETS.locations.blackthorne_keep);
  const choices = Array.isArray(rec.choices) && rec.choices.length
    ? rec.choices
    : [
        { id: 'escort_frostgate', label: 'Escort Back to Frostgate Outer Hall', preview: 'Upholds the Closed-Frontier Writ cleanly · +4 Legality · +2 Honour' },
        { id: 'issue_temp_writ', label: 'Issue 7-Day Temporary Domain Permit (+750 SM Tariff)', preview: '+750 SM Treasury · 15% border tariff · Grants 7-day transit permit' },
        { id: 'enforce_black_warrant', label: 'Enforce the Black Warrant by Steel (Launch Interception Battle)', preview: 'Opens 2D Tactical Frontier Ambush · +6 Dread · +3 Legality' }
      ];
  return `
    <div class="settlement-hub" role="dialog" aria-modal="true" aria-label="Frontier Interception Warrant" data-testid="frontier-interception-modal" style="max-width:740px">
      <div class="settlement-banner" style="height:175px">
        <img src="${esc(frostgateArt)}" alt="Frostgate Frontier" referrerPolicy="no-referrer">
        <div class="settlement-banner-overlay">
          <div>
            <small style="color:#e69b75;letter-spacing:0.12em;text-transform:uppercase">CLOSED-FRONTIER WARRANT · 565 KM PERIMETER</small>
            <h2 style="margin-top:4px">Unpermitted Column Intercepted</h2>
            <small style="color:#d6ceb8">${esc(rec.partyName || 'Foreign Column')} · ${rec.strength || 180} arms near ${esc(rec.locationName || 'Frostgate')}</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Defer [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:18px;display:flex;flex-direction:column;gap:12px">
        <div class="vellum-inlay decree-letter-vellum" style="padding:12px 14px;font-size:13.5px;line-height:1.5;color:#231b13">
          <div class="decree-letter-head">
            <span>565 km Frontier Watch Dispatch</span>
            <span>${esc(rec.locationName || 'Frostgate')}</span>
          </div>
          <p class="decree-letter-body">${esc(rec.summary || 'Watch-station beacons along the 121 border pillars report a foreign column crossing into the Garamov Domain without a sealed Sovereign Permit.')}</p>
          <div class="decree-letter-foot">
            <span>Closed-Frontier Rule · House Garamov</span>
            ${renderCrimsonWaxSealSVG('BLACK WARRANT')}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${choices.map(ch => `
            <button type="button" class="dilemma-choice-btn" data-action="resolve-frontier-interception" data-interception-id="${esc(rec.id || '')}" data-decision="${esc(ch.id)}">
              <strong style="color:var(--gold-bright);font-size:14px">${esc(ch.label)}</strong>
              <small style="display:block;color:#8ec8a2;font-family:var(--font-mono);font-size:11px;margin-top:3px">${esc(ch.preview || '')}</small>
            </button>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

export function renderAudioMixerModalHTML(audioEngine, activeMoodFilter = 'all') {
  const snap = audioEngine?.getStatusSnapshot ? audioEngine.getStatusSnapshot() : {
    muted: false,
    playing: false,
    paused: true,
    activeSoundtrackCount: 0,
    activeMusicalAmbienceCount: 0,
    shuffleEnabled: false,
    repeatMode: 'all',
    contextualMusicEnabled: false,
    queuedTrackId: null,
    atmosphereEnabled: false,
    atmosphereId: null,
    soundscapeActive: false,
    soundscapePreset: 'wind-and-lute',
    soundscapePresetLabel: 'Wind & Lute',
    activeAmbienceId: null,
    activeTrack: SOUNDTRACK_ALL[0],
    volumes: { ...DEFAULT_AUDIO_VOLUMES }
  };
  const tracks = SOUNDTRACK_ALL.filter(t => activeMoodFilter === 'all' || t.mood === activeMoodFilter);
  const vols = snap.volumes || DEFAULT_AUDIO_VOLUMES;
  const busList = [
    { key: 'master', label: 'Master Bus' },
    { key: 'music', label: 'Orchestral Music' },
    { key: 'ambience', label: 'Environmental Air' },
    { key: 'voice', label: 'Dialogue Voice' },
    { key: 'sfx', label: 'Tactical & Seal SFX' }
  ];
  const envArtMap = {
    rimegard: ART_ASSETS.locations.rimegard,
    blackfen: ART_ASSETS.locations.blackfen,
    blackthorneKeep: ART_ASSETS.factions.householdKeep || ART_ASSETS.locations.blackthorneKeep,
    ordu_tengir: ART_ASSETS.locations.ordu_tengir || ART_ASSETS.locations.valedorn || ART_ASSETS.locations.rimegard
  };
  const ambList = ENVIRONMENTAL_ATMOSPHERES.map(env => ({
    ...env,
    art: envArtMap[env.artKey] || ART_ASSETS.locations.blackthorneKeep
  }));
  const repeatMode = String(snap.repeatMode || 'all').toUpperCase();
  const moodFilters = [
    { id: 'all', label: `All (${SOUNDTRACK_ALL.length})` },
    { id: 'world', label: 'World' },
    { id: 'court', label: 'Court' },
    { id: 'parley', label: 'Parley' },
    { id: 'battle', label: 'Battle & Siege' },
    { id: 'mourning', label: 'Elegy' },
    { id: 'coronation', label: 'Coronation' }
  ];

  return `
    <div class="settlement-hub mixer-modal artisan-mixer-modal artisan-oak-frame" role="dialog" aria-modal="true" aria-label="Sovereign Sound & Audio Mixer" data-testid="audio-mixer-modal">
      <div class="drawer-header artisan-mixer-header">
        <div>
          <h2 class="artisan-mixer-title">Sovereign Audio Mixer &amp; 40-Track Chronicle</h2>
          <small class="artisan-mixer-sub">Single-Soundtrack Guarantee · -8 dB Voice Ducking · Non-Musical Environmental Air</small>
        </div>
        <button type="button" class="cmd-btn bw-btn-close-crimson" data-action="close-modal">✕ Close (Esc)</button>
      </div>

      <div class="settlement-content artisan-mixer-body">
        <div class="artisan-mixer-grid">
          <div class="artisan-mixer-col-left">
            <div class="mixer-now-playing artisan-mixer-now-playing artisan-vellum-sheet">
              <div class="artisan-now-playing-top">
                <span class="artisan-now-playing-crest" aria-hidden="true">
                  <img src="./assets/banners/thumb/garamov_domain.webp" alt="" onerror="this.style.display='none'">
                </span>
                <div style="min-width:0;flex:1">
                  <small class="artisan-np-kicker">Now Playing · ${snap.activeSoundtrackCount ? '1 Active Soundtrack' : 'Idle'}</small>
                  <h3 class="artisan-np-title">${esc(snap.activeTrack?.title || 'None Selected')}</h3>
                  <small class="artisan-np-meta">${esc(snap.activeTrack?.artist || '')} · ${esc(snap.activeTrack?.theme || '')}${snap.queuedTrackId ? ` · Next Queued: ${esc(snap.queuedTrackId)}` : ''}</small>
                </div>
              </div>
              <div class="artisan-np-controls" style="flex-wrap:wrap">
                <button type="button" class="cmd-btn" data-action="mixer-prev-track">◀ Prev</button>
                <button type="button" class="cmd-btn gold" data-action="mixer-toggle-play">${snap.paused ? '▶ Play' : '❚❚ Pause'}</button>
                <button type="button" class="cmd-btn" data-action="mixer-next-track">Next ▶</button>
                <button type="button" class="cmd-btn ${snap.shuffleEnabled ? 'gold' : ''}" data-action="mixer-toggle-shuffle">Shuffle: ${snap.shuffleEnabled ? 'ON' : 'OFF'}</button>
                <button type="button" class="cmd-btn ${snap.repeatMode !== 'off' ? 'gold' : ''}" data-action="mixer-cycle-repeat">Repeat: ${repeatMode}</button>
                <button type="button" class="cmd-btn ${snap.contextualMusicEnabled ? 'gold' : ''}" data-action="mixer-toggle-contextual">Scene Queue: ${snap.contextualMusicEnabled ? 'ON' : 'OFF'}</button>
              </div>
            </div>

            <div class="mixer-card artisan-mixer-library">
              <div class="artisan-mixer-card-head">
                <h4>Soundtrack Library (${tracks.length} Tracks)</h4>
              </div>
              <div class="mixer-track-search-row">
                <input type="search" id="mixerTrackSearchInput" class="mixer-track-search-input" data-mixer-track-filter="true" placeholder="Filter 40 tracks by title, composer, or mood…" aria-label="Filter soundtrack library">
              </div>
              <div class="artisan-mood-pills">
                ${moodFilters.map(f => `
                  <button type="button" class="rp-mini-btn ${activeMoodFilter === f.id ? 'gold' : ''}" data-action="mixer-filter-mood" data-mood="${f.id}">${esc(f.label)}</button>
                `).join('')}
              </div>
              <div class="mixer-track-list artisan-vellum-sheet">
                ${tracks.map((t, idx) => {
                  const isCur = snap.activeTrack?.id === t.id;
                  return `
                    <button type="button" class="mixer-track-row artisan-track-row ${isCur ? 'active' : ''}" data-action="mixer-play-track" data-track-id="${esc(t.id)}">
                      <div style="min-width:0;text-align:left">
                        <strong>${isCur ? '▶ ' : `${String(idx + 1).padStart(2, '0')}. `}${esc(t.title)}</strong>
                        <small>${esc(t.artist)} · ${esc(t.theme)}</small>
                      </div>
                      <span class="mixer-mood-pill">${isCur ? '● ' : ''}${esc(t.mood)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="artisan-mixer-col-center">
            <div class="mixer-card artisan-mixer-panel">
              <div class="artisan-mixer-card-head">
                <h4>Tactile Acoustic Console · 5-Bus Gain Mixer</h4>
              </div>
              ${busList.map(b => `
                <label class="mixer-slider-row artisan-slider-row">
                  <span>${esc(b.label)}</span>
                  <input class="artisan-brass-slider" type="range" min="0" max="100" value="${Math.round((vols[b.key] ?? 0.8) * 100)}" data-action="mixer-volume" data-channel="${b.key}">
                  <strong class="tabular">${Math.round((vols[b.key] ?? 0.8) * 100)}%</strong>
                </label>
              `).join('')}
            </div>

            <div class="mixer-card artisan-mixer-panel" data-testid="mixer-soundscape-layers">
              <div class="artisan-mixer-card-head">
                <h4>Soundscape Layer Tuning (Volume &amp; Frequency)</h4>
                <button type="button" class="rp-mini-btn" data-action="mixer-soundscape-reset">Reset Preset Mix</button>
              </div>
              <div class="mixer-layer-grid artisan-layer-grid">
                ${SOUNDSCAPE_LAYER_SPECS.map(spec => {
                  const cfg = snap.soundscapeLayers?.[spec.id] || { volume: 0.5, frequency: spec.defaultFreq };
                  const volPct = Math.round((cfg.volume ?? 0) * 100);
                  const freqHz = Math.round(cfg.frequency ?? spec.defaultFreq);
                  return `
                    <div class="mixer-layer-box artisan-layer-box">
                      <div class="mixer-layer-title">${esc(spec.label)}</div>
                      <label class="mixer-layer-slider-row">
                        <span>Level</span>
                        <input class="artisan-brass-slider" type="range" min="0" max="100" step="1" value="${volPct}" data-action="mixer-soundscape-layer-vol" data-layer="${esc(spec.id)}" aria-label="${esc(spec.label)} volume">
                        <strong class="tabular">${volPct}%</strong>
                      </label>
                      <label class="mixer-layer-slider-row">
                        <span>Freq</span>
                        <input class="artisan-brass-slider" type="range" min="${spec.minFreq}" max="${spec.maxFreq}" step="${spec.stepFreq}" value="${freqHz}" data-action="mixer-soundscape-layer-freq" data-layer="${esc(spec.id)}" aria-label="${esc(spec.label)} frequency">
                        <strong class="tabular">${freqHz} ${esc(spec.unit)}</strong>
                      </label>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="artisan-mixer-col-right">
            <div class="mixer-card artisan-mixer-panel">
              <div class="artisan-mixer-card-head">
                <h4>Environmental Atmospheres (Non-Musical)</h4>
              </div>
              <div class="artisan-biome-stack">
                ${ambList.map(a => {
                  const isActive = Boolean(snap.atmosphereEnabled && (snap.atmosphereId === a.id || snap.activeAmbienceId === a.id));
                  return `
                    <button type="button" class="artisan-biome-card ${isActive ? 'active' : ''}" data-action="mixer-set-ambience" data-ambience="${esc(a.id)}">
                      <img class="artisan-biome-bg" src="${esc(formatArtUrl(a.art))}" alt="${esc(a.label)}" loading="lazy" referrerpolicy="no-referrer">
                      <span class="artisan-biome-scrim"></span>
                      <span class="artisan-biome-copy">
                        <strong>${esc(a.label)}</strong>
                        <small>${esc(a.sub)}</small>
                      </span>
                      ${isActive ? '<span class="artisan-wax-seal artisan-biome-seal" aria-hidden="true">●</span>' : ''}
                    </button>
                  `;
                }).join('')}
              </div>

              <label class="mixer-preset-row artisan-preset-box">
                <span>Soundscape Preset</span>
                <select class="mixer-select" data-action="mixer-soundscape-preset" aria-label="Procedural soundscape preset">
                  ${Object.values(SOUNDSCAPE_PRESETS).map(preset => `
                    <option value="${esc(preset.id)}" ${snap.soundscapePreset === preset.id ? 'selected' : ''}>${esc(preset.label)}</option>
                  `).join('')}
                </select>
              </label>

              <div style="display:flex;gap:6px;margin-top:8px">
                <button type="button" class="cmd-btn ${snap.soundscapeActive ? 'gold' : ''}" style="flex:1" data-action="mixer-toggle-synth">Procedural: ${esc(snap.soundscapePresetLabel || 'Wind & Lute')}</button>
                <button type="button" class="cmd-btn" data-action="mixer-set-ambience" data-ambience="off">Stop Atmosphere</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="artisan-book-footer">
        <span>HOUSE GARAMOV AUDIO CHRONICLE · ROYAL COUNCIL ACOUSTIC LEDGER</span>
        <span style="color:var(--ink-muted)">40 Curated Tracks · 5-Bus Engine</span>
      </div>
    </div>
  `;
}

export function renderFieldEngagementModalHTML(sim) {
  const eng = sim?.state?.logistics?.pendingFieldEngagement;
  if (!eng || eng.resolved) return '';
  const isRelief = eng.kind === 'relief_clash';
  const spec = mapLocationToTacticalSpec(eng.locationId);
  return `
    <div class="modal-card" style="max-width:640px;padding:18px 20px" data-testid="field-engagement-modal">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-gold);padding-bottom:8px;margin-bottom:12px">
        <h3 style="margin:0;font-family:var(--font-display);color:var(--gold-bright)">⚔ ${isRelief ? 'Hostile Relief Column Clash' : 'Hostile Army Road Interception'} — ${esc(eng.locationName)}</h3>
        <span style="font-size:11px;color:#f4b098">Day ${eng.day}</span>
      </div>
      <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:var(--ink)">
        <strong>${esc(eng.enemyPartyName)}</strong> (${eng.enemyStrength} troops) has engaged Grand Duke Eldar's Black Banner (${eng.playerStrength} mobilized) at <strong>${esc(eng.locationName)}</strong>.
      </p>
      <div class="kv-row"><span>Your Command</span><strong>Grand Duke Eldar Garamov · ${eng.playerStrength} Black Banner</strong></div>
      <div class="kv-row"><span>Opposing Column</span><strong style="color:#f4b098">${esc(eng.enemyPartyName)} · ${eng.enemyStrength} troops</strong></div>
      <div class="kv-row"><span>Battlefield Theatre</span><strong>${esc(spec.title)}</strong></div>
      <div class="action-row" style="margin-top:16px;gap:8px;flex-wrap:wrap">
        <button type="button" class="cmd-btn gold" data-action="engagement-tactical" data-location="${esc(eng.locationId)}" data-scenario="${esc(spec.baseScenarioId || 'blackfen_bridge')}">Command Pure-2D Tactical Battle</button>
        <button type="button" class="cmd-btn" data-action="engagement-defend">${isRelief ? 'Hold Fortress Ramparts (Command Resolution)' : 'Stand Ground & Repel Column'}</button>
        <button type="button" class="cmd-btn danger" data-action="engagement-withdraw">Ordered Tactical Withdrawal</button>
      </div>
    </div>
  `;
}



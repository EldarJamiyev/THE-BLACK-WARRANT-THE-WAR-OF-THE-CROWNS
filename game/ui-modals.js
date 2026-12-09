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
import { renderDrawerContent } from './ui-drawers.js';
import { selectParleyContextCue } from './selectors/world-intelligence.js';
import { renderHeraldicBannerHTML, getCharacterOrganizationBanner } from './heraldry.js';

export function renderSettlementHubHTML(settlement, activeTab, sim) {
  const pol = POLITIES.find(p => p.id === settlement.polityId) || POLITIES[0];
  const people = (settlement.presentCharacters || [])
    .map(id => ALL_COGNITIVE_NPCS.find(c => c.id === id))
    .filter(Boolean);

  const tabs = [
    { id: 'lords_hall', label: "Lord's Hall & Governance" },
    { id: 'garrison', label: 'Garrison & Muster' },
    { id: 'market', label: 'Market & Winter Granary' },
    { id: 'smithy', label: 'Smithy & 3-Outfit Forge' },
    { id: 'construction', label: 'Fief Construction' },
    { id: 'war_table', label: 'Tactical Skirmish Drill' }
  ];

  const isPlayerHere = sim.state.logistics.playerParty.locationId === settlement.id;
  let tabBody = '';
  if (activeTab === 'lords_hall') {
    tabBody = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <h3 style="margin:0;font-family:var(--font-display);color:var(--gold-bright)">${esc(settlement.name)} — ${esc(settlement.kind)}</h3>
        <button type="button" class="cmd-btn" style="padding:4px 9px;font-size:11px" data-action="read-text" data-label="${esc(settlement.name)}" data-read-text="${esc(`${settlement.name}, ${settlement.kind} of ${pol.name}. Population ${settlement.population.toLocaleString()}, Garrison ${settlement.garrison.toLocaleString()}. ${settlement.description}`)}">🔊 Read Dispatch</button>
      </div>
      <p style="margin:0 0 14px;color:#d6cfc0">${esc(settlement.description)}</p>
      <div class="kv-row"><span>Sovereign Polity</span><strong>${esc(pol.name)}</strong></div>
      ${settlement.region ? `<div class="kv-row"><span>Canon Region</span><strong>${esc(settlement.region)}</strong></div>` : ''}
      ${settlement.infrastructure ? `<div class="kv-row"><span>Surveyed Works</span><strong>${esc(settlement.infrastructure)}</strong></div>` : ''}
      <div class="kv-row"><span>Resident Population</span><strong>${settlement.population.toLocaleString()}</strong></div>
      <div class="kv-row"><span>Garrison Strength</span><strong>${settlement.garrison.toLocaleString()}</strong></div>
      <div class="kv-row"><span>Fortification Level</span><strong>Tier ${settlement.fortLevel} / 5</strong></div>
      <div class="kv-row"><span>Frontier Legal Status</span><strong>${settlement.closedFrontier ? 'Closed Frontier (Eldar Writ Required)' : 'Continental Corridor'}</strong></div>
      <div class="action-row" style="margin-top:14px">
        ${isPlayerHere
          ? '<button type="button" class="cmd-btn gold" data-action="settlement-tab" data-tab="garrison">Stationed Here · Garrison & Muster</button>'
          : `<button type="button" class="cmd-btn gold" data-action="march-here" data-id="${settlement.id}">Order Eldar to March Here</button>`}
        ${settlement.id === 'blackthorne_keep'
          ? '<button type="button" class="cmd-btn" data-action="visit-rose-garden">Visit Aliya\'s Rose Garden</button>'
          : ''}
      </div>
    `;
  } else if (activeTab === 'garrison') {
    const bb = sim.state.logistics.blackBanner;
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Garrison & Black Banner Muster</h3>
      <div class="kv-row"><span>Settlement Garrison</span><strong>${settlement.garrison.toLocaleString()} troops</strong></div>
      <div class="kv-row"><span>Black Banner Active Strength</span><strong>${bb.mobilizedStrength} / ${bb.totalSworn} (200 central cadre)</strong></div>
      <div class="action-row">
        <button type="button" class="cmd-btn gold" data-action="muster-banner" data-tier="24h">Sound 24h Horn (420)</button>
        <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="72h">72h Muster (650)</button>
        <button type="button" class="cmd-btn" data-action="muster-banner" data-tier="7d">7-Day Full Muster (800)</button>
      </div>
    `;
  } else if (activeTab === 'market') {
    const eco = sim.state.economy;
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Market & Grain Exchange</h3>
      <div class="kv-row"><span>Domain Winter Grain Reserve</span><strong>${Math.round(eco.grainStoresT).toLocaleString()} / ${eco.grainCapacityT.toLocaleString()} t</strong></div>
      <div class="kv-row"><span>Goldmere Grain Price</span><strong>${eco.marketHistory.goldmereGrainPrice} SM / t</strong></div>
      <div class="kv-row"><span>Ironvale Steel Price</span><strong>${eco.marketHistory.ironvaleSteelPrice} SM / t</strong></div>
      <div class="action-row">
        <button type="button" class="cmd-btn gold" data-action="import-grain" data-tonnes="350">Purchase 350 t Grain Convoy</button>
      </div>
    `;
  } else if (activeTab === 'smithy') {
    tabBody = renderDrawerContent('inventory', sim);
  } else if (activeTab === 'construction') {
    tabBody = renderDrawerContent('construction', sim);
  } else {
    const spec = mapLocationToTacticalSpec(settlement.id);
    const siege = sim.state.logistics.activeSieges?.[settlement.id] || null;
    tabBody = `
      <h3 style="margin-top:0;font-family:var(--font-display);color:var(--gold-bright)">Tactical War-Table &amp; Overland Fortress Siege — ${esc(settlement.name)}</h3>
      <p style="color:var(--ink-muted)">Launch a painted pure-2D 1600×1000 top-down tactical engagement matched to ${esc(settlement.name)}'s geography (${esc(String(settlement.terrain || '').replace(/_/g, ' '))} · Tier ${settlement.fortLevel} defenses), or conduct an Overland Fortress Siege to sap curtain walls and starve defender granaries.</p>
      <div class="action-row" style="margin-bottom:14px">
        <button type="button" class="cmd-btn gold" data-action="launch-battle" data-scenario="${esc(spec.baseScenarioId || 'blackfen_bridge')}" data-location="${esc(settlement.id)}">Open Pure-2D War-Table</button>
        <button type="button" class="cmd-btn" data-action="open-siege-modal" data-location="${esc(settlement.id)}">Open Overland Siege Command</button>
      </div>
      <div style="padding:12px;background:#10141d;border:1px solid var(--border-hairline);border-radius:6px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="color:var(--gold-bright);font-size:13px">Overland Fortress Siege Status (${esc(settlement.name)})</strong>
          <span style="font-size:11px;color:${siege ? (siege.assaultReady ? 'var(--emerald)' : 'var(--gold)') : 'var(--ink-muted)'}">
            ${siege ? (siege.assaultReady ? 'BREACH ASSAULT READY' : `ENCIRCLED · DAY ${siege.daysElapsed}`) : 'NOT UNDER SIEGE'}
          </span>
        </div>
        ${siege ? `
          <div class="kv-row"><span>Defender Granary Days Remaining</span><strong class="tabular">${siege.defenderGranaryDays} days</strong></div>
          <div class="kv-row"><span>Timber Siege-Works Progress</span><strong class="tabular">${siege.timberSiegeWorksPct}% (${siege.timberSpentT || 12} t timber)</strong></div>
          <div class="kv-row"><span>Curtain Wall Integrity / Defender Morale</span><strong class="tabular">${siege.wallIntegrityPct}% walls · ${siege.defenderMoralePct}% morale</strong></div>
          <div class="action-row" style="margin-top:10px">
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="timber_engines">Advance Timber Siege-Works (300 SM)</button>
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="heavy_trebuchets">Erect Counterweight Trebuchets (600 SM)</button>
            <button type="button" class="cmd-btn ${siege.assaultReady ? 'gold' : ''}" data-action="launch-battle" data-scenario="walled_siege" data-location="${esc(settlement.id)}" ${siege.assaultReady ? '' : 'disabled'} title="${siege.assaultReady ? 'Walls or defender morale weakened — launch 2D Walled Siege assault!' : 'Weaken walls (<=65%) or defender morale (<=55%) or reach 50% siege-works first'}">
              ${siege.assaultReady ? 'Launch 2D Walled Siege Assault' : '2D Walled Siege (Awaiting Breach / Morale Drop)'}
            </button>
            <button type="button" class="cmd-btn danger" data-action="lift-siege" data-location="${esc(settlement.id)}">Lift Siege</button>
          </div>
        ` : `
          <p style="margin:0 0 10px;font-size:12px;color:var(--ink-muted)">Establish circumvallation lines with the 5th Sappers &amp; Banner Guard to track defender granary days, build timber siege engines, and weaken fortress walls prior to launching the 2D Walled Siege assault.</p>
          <div class="action-row" style="margin-top:0">
            <button type="button" class="cmd-btn gold" data-action="start-siege" data-location="${esc(settlement.id)}">Initiate Overland Fortress Siege</button>
          </div>
        `}
      </div>
    `;
  }

  return `
    <div class="settlement-hub" role="dialog" aria-label="${esc(settlement.name)}">
      <div class="settlement-hero">
        <img src="${esc(formatArtUrl(settlement.art || ART_ASSETS.locations.blackthorneKeep))}" alt="${esc(settlement.name)}" referrerPolicy="no-referrer">
        <div class="settlement-hero-content">
          <div class="settlement-hero-top">
            <div class="portrait-strip">
              ${people.map(p => `
                <button type="button" class="portrait-chip" data-action="open-parley" data-id="${p.id}" aria-label="Parley with ${esc(p.name)}">
                  ${getCharacterPortraitMarkup(p, 'portrait-chip-img')}
                  <span>${esc(p.name.split(' ')[0])}</span>
                </button>
              `).join('')}
            </div>
            <button type="button" class="cmd-btn" data-action="close-modal" aria-label="Close settlement">Close [Esc]</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            ${renderHeraldicBannerHTML(pol.id, { size: 'md', className: 'settlement-hero-banner' })}
            <div>
              <h2 style="margin:0;font-family:var(--font-display);font-size:24px;color:var(--gold-bright)">${esc(settlement.name)}</h2>
              <small style="color:#d6cfc0">${esc(settlement.subtitle)} · ${esc(pol.name)}</small>
            </div>
          </div>
        </div>
      </div>
      <div class="settlement-body">
        <nav class="settlement-menu" aria-label="Settlement districts">
          ${tabs.map(t => `
            <button type="button" class="${activeTab === t.id ? 'active' : ''}" data-action="settlement-tab" data-tab="${t.id}">${esc(t.label)}</button>
          `).join('')}
        </nav>
        <div class="settlement-content">${tabBody}</div>
      </div>
    </div>
  `;
}

function formatRoleplayProse(rawText) {
  const safe = esc(rawText);
  return safe.replace(/\*([^*\n]+)\*/g, '<em class="rp-action">*$1*</em>');
}

export function renderDialogueStageHTML(parleyData, activeStanceId, transcript, thoughtInfo, bridgeState = {}) {
  const {
    character,
    record,
    directedRelation = null,
    agentProfile = null,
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
  const activeModel = userCfg.model || getGeminiBridgeStatus().model || OPENROUTER_FREE_MODEL_CHOICES[0];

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

  return `
    <div class="dialogue-stage" data-mobile-tab="${esc(mobileParleyTab)}" role="dialog" aria-label="Parley with ${esc(character.name)}">
      <div class="parley-mobile-tabs" role="tablist" aria-label="Parley panes">
        <button type="button" class="cmd-btn ${mobileParleyTab === 'chat' ? 'gold' : ''}" data-action="parley-mobile-tab" data-tab="chat">Dialogue</button>
        <button type="button" class="cmd-btn ${mobileParleyTab === 'dossier' ? 'gold' : ''}" data-action="parley-mobile-tab" data-tab="dossier">7-Axis Dossier</button>
        <button type="button" class="cmd-btn ${mobileParleyTab === 'evidence' ? 'gold' : ''}" data-action="parley-mobile-tab" data-tab="evidence">558 Evidence (${attachedIds.length})</button>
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
          </div>
        </div>
        <div>
          <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">
            <button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="open-dossier" data-id="${esc(character.id)}">Full Dossier</button>
            ${character.locationId ? `<button type="button" class="cmd-btn" style="padding:3px 8px;font-size:11px" data-action="focus-location" data-id="${esc(character.locationId)}">Locate Seat</button>` : ''}
          </div>
        </div>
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
        ${topGoals.length ? `
          <div style="padding:6px 7px;background:#0e121a;border:1px solid rgba(212,179,110,0.22);border-radius:4px;margin-bottom:6px;font-size:11px">
            <strong style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold);margin-bottom:3px">Active Ambitions${agentProfile?.leverageScore ? ` · Lev ${agentProfile.leverageScore}` : ''}</strong>
            ${topGoals.map(g => `<div style="color:var(--ink);margin-bottom:2px">▸ ${esc(g.label)}</div>`).join('')}
            ${agentProfile?.traitVector ? `<div style="color:var(--ink-muted);font-size:10px;margin-top:3px">Hon ${agentProfile.traitVector.honor} · Amb ${agentProfile.traitVector.ambition} · Prag ${agentProfile.traitVector.pragmatism} · Mar ${agentProfile.traitVector.martial}</div>` : ''}
          </div>
        ` : ''}
        ${activeMods.length ? `
          <div style="padding:6px 7px;background:#0e121a;border:1px solid rgba(255,255,255,0.07);border-radius:4px;margin-bottom:6px;font-size:10.5px">
            <strong style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--gold);margin-bottom:3px">Why They Judge You</strong>
            ${activeMods.map(mod => `<div style="display:flex;justify-content:space-between;gap:4px;color:var(--ink-muted);margin-bottom:2px"><span>${esc(mod.label)}</span><strong class="tabular" style="color:${mod.delta >= 0 ? 'var(--emerald)' : '#e27b7e'}">${mod.delta >= 0 ? '+' : ''}${mod.delta}</strong></div>`).join('')}
          </div>
        ` : ''}
        <button type="button" class="cmd-btn" data-action="read-intent" data-id="${character.id}">Read Inner Intent</button>
        ${thoughtInfo ? `
          <div style="padding:8px;background:#0e121a;border:1px solid var(--gold);border-radius:4px;font-size:12px">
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
        <div class="dialogue-prose-scroll" id="parleyScrollPane">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-family:var(--font-display);font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:var(--gold)">Sovereign Parley Stage</span>
              <span class="ai-status-pill ${isLive ? 'live' : 'offline'}" data-testid="ai-mode-badge">${esc(modeBadge.replace(/_/g, ' '))}</span>
              <select id="parleyQuickModelSelect" class="rp-model-select" aria-label="Switch AI model">
                <option value="auto::${esc(OPENROUTER_FREE_MODEL_CHOICES[0])}" ${userCfg.preset === 'auto' ? 'selected' : ''}>Auto: Free Cloud + Local</option>
                ${OPENROUTER_FREE_MODEL_CHOICES.map(m => `<option value="openrouter::${esc(m)}" ${(userCfg.preset === 'openrouter' && activeModel === m) ? 'selected' : ''}>OR Free: ${esc(m.split('/').pop().replace(':free', ''))}</option>`).join('')}
                <option value="openrouter_roleplay::${esc(userCfg.openrouterCustomModel || 'cognitivecomputations/dolphin-mistral-24b-venice-edition')}" ${userCfg.preset === 'openrouter_roleplay' ? 'selected' : ''}>OR Roleplay: ${esc((userCfg.openrouterCustomModel || 'dolphin-mistral-24b-venice-edition').split('/').pop())}</option>
                <option value="ollama::dolphin-mistral:7b" ${userCfg.preset === 'ollama' ? 'selected' : ''}>Ollama Local (11434): dolphin-mistral:7b</option>
                <option value="locally_uncensored::qwen-3.5-9b-abliterated" ${userCfg.preset === 'locally_uncensored' ? 'selected' : ''}>Local Uncensored (8129): Qwen 3.5 9B Abliterated</option>
                <option value="groq::openai/gpt-oss-120b" ${userCfg.preset === 'groq' ? 'selected' : ''}>Groq: GPT-OSS 120B</option>
                <option value="mistral::mistral-small-latest" ${userCfg.preset === 'mistral' ? 'selected' : ''}>Mistral Backup: Small Latest</option>
                <option value="offline::offline-deterministic" ${userCfg.preset === 'offline' ? 'selected' : ''}>Offline Built-In Engine</option>
                ${(!OPENROUTER_FREE_MODEL_CHOICES.includes(activeModel) && !['auto', 'openrouter_roleplay', 'locally_uncensored', 'ollama', 'groq', 'mistral', 'offline'].includes(userCfg.preset))
                  ? `<option value="custom::${esc(activeModel)}" selected>${esc(activeModel)}</option>` : ''}
              </select>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap">
              <button type="button" class="cmd-btn" data-action="open-ai-settings">AI Settings</button>
              <button type="button" class="cmd-btn" data-action="open-writ-drafter">Writ Seal</button>
              <button type="button" id="btnConcludeParley" class="cmd-btn" data-action="close-modal">Conclude [Esc]</button>
            </div>
          </div>
          ${contextCue && contextCue.available ? `
            <div class="parley-context-strip" data-testid="parley-context-strip">
              <div class="parley-context-top">
                <span class="parley-posture ${esc(contextCue.postureTone)}">Standing: ${esc(contextCue.posture)}</span>
                <span class="intel-meta-inline">${esc(contextCue.contextTags.join(' · '))}</span>
              </div>
              <div class="parley-context-why">
                ${esc(contextCue.reasons.slice(0, 2).join(' · '))}
              </div>
              <div class="parley-provider-line">
                <span>${contextCue.providerStatus.isOffline
                  ? 'Engine: Built-In Offline Cognitive Engine (deterministic, zero network required)'
                  : `Engine: ${esc(contextCue.providerStatus.label)}`}</span>
                ${contextCue.providerStatus.hasError
                  ? `<span style="color:var(--crimson)"> · Live provider error active (fallback available below)</span>`
                  : ''}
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
                  ${emo ? `<span class="npc-emotion-pill">${esc(emo)}</span>` : ''}
                  <button type="button" class="rp-mini-btn" data-action="speak-message" data-msg-idx="${idx}" title="Speak aloud in ${esc(character.name)}'s pitch">Voice</button>
                  ${isLatestNpc ? `
                    <span class="rp-swipe-controls">
                      ${variants.length > 1 ? `<button type="button" class="rp-mini-btn" data-action="swipe-variant" data-dir="-1" aria-label="Previous reply">◀</button><span class="tabular">${vIdx + 1}/${variants.length}</span><button type="button" class="rp-mini-btn" data-action="swipe-variant" data-dir="1" aria-label="Next reply">▶</button>` : ''}
                      <button type="button" class="rp-mini-btn" data-action="regenerate-parley" data-char="${character.id}" ${isLoading ? 'disabled' : ''}>↻ Regenerate</button>
                    </span>
                  ` : ''}
                </div>
                <div>${formatRoleplayProse(shownText)}</div>
              </blockquote>
            `;
          }).join('')}
          ${isLoading ? `<div class="ai-typing-indicator">${esc(character.name)} is composing a reply…</div>` : ''}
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
                      : 'Rejected';
                const statusColor = prop.status === 'executed'
                  ? '#57b278'
                  : prop.status === 'pending_confirmation'
                    ? '#e2c07a'
                    : prop.status === 'recommendation'
                      ? '#7cb5e8'
                      : '#d6686c';
                return `
                  <div class="parley-proposal-card" data-proposal-status="${esc(prop.status)}" style="padding:8px 10px;background:#151b28;border:1px solid rgba(255,255,255,0.08);border-radius:5px;font-size:12px">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                      <strong>${esc(prop.title || prop.command)}</strong>
                      <span style="font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${statusColor}">${esc(statusLabel)}</span>
                    </div>
                    ${prop.effectsSummary ? `<div style="margin-top:4px;color:var(--ink-muted)">${esc(prop.effectsSummary)}</div>` : ''}
                    <div style="margin-top:4px;display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--ink-muted)">
                      ${prop.targetLabel ? `<span>Target: <strong style="color:var(--ink)">${esc(prop.targetLabel)}</strong></span>` : ''}
                      ${prop.costSM ? `<span>Cost: <strong style="color:var(--gold-bright)">${Number(prop.costSM).toLocaleString()} SM</strong></span>` : ''}
                    </div>
                    ${prop.restrictions ? `<div style="margin-top:3px;font-size:11px;color:var(--ink-muted)">Restrictions: ${esc(prop.restrictions)}</div>` : ''}
                    ${prop.reason ? `<div style="margin-top:4px;font-size:11px;color:${prop.status === 'rejected' ? '#e27b7e' : '#8fbfe8'}">${esc(prop.reason)}</div>` : ''}
                    ${prop.executionMessage ? `<div style="margin-top:4px;font-size:11px;color:#57b278">${esc(prop.executionMessage)}</div>` : ''}
                    ${prop.canPlayerConfirm && (prop.status === 'pending_confirmation' || prop.status === 'recommendation') ? `
                      <div style="display:flex;gap:6px;margin-top:6px">
                        <button type="button" class="cmd-btn gold" style="font-size:11px;padding:3px 9px" data-action="confirm-ai-proposal" data-proposal-idx="${pIdx}">Confirm &amp; Seal Order</button>
                        <button type="button" class="cmd-btn" style="font-size:11px;padding:3px 9px" data-action="dismiss-ai-proposal" data-proposal-idx="${pIdx}">Decline</button>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
          ${interjection ? `
            <div class="companion-interjection">
              <strong>${esc(interjection.speaker)} whispers:</strong> ${esc(interjection.note)}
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
            <button type="submit" class="cmd-btn gold" ${isLoading ? 'disabled' : ''}>Send</button>
          </form>
          ${attachedIds.length ? `
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;font-size:11px;color:var(--gold-bright)">
              <span>Attached Evidence:</span>
              ${attachedIds.map(cid => `<span class="ai-evidence-chip">Card #${cid}</span>`).join('')}
            </div>
          ` : ''}
          ${followUpHooks.length ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${followUpHooks.map(hook => `
                <button type="button" class="cmd-btn" style="font-size:11px;padding:3px 7px" data-action="use-followup-hook" data-char="${character.id}" data-hook="${esc(hook)}">${esc(hook)}</button>
              `).join('')}
            </div>
          ` : ''}
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <button type="button" class="cmd-btn" style="font-size:11px;padding:4px 9px" data-action="toggle-parley-topics">
              ${topicsExpanded ? 'Hide Diplomacy Topics ▴' : `Suggested Diplomacy Topics (${availableTopics.length}) ▾`}
            </button>
            <span style="font-size:11px;color:var(--ink-muted)">Stance: <strong>${esc(stances.find(s => s.id === activeStanceId)?.label || activeStanceId)}</strong></span>
          </div>
          ${topicsExpanded ? `
            <div class="parley-topics-drawer">
              <div class="stance-bar">
                ${stances.map(st => `
                  <button type="button" class="stance-btn ${activeStanceId === st.id ? 'active' : ''}" data-action="pick-stance" data-stance="${st.id}" title="${esc(st.desc)}">
                    ${esc(st.label)}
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
            <span style="display:block;font-size:10px;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold-bright);margin-bottom:4px">Matched 548-Archive Dossiers (${extendedCards.length})</span>
            ${extendedCards.slice(0, 4).map(ext => `
              <div class="vellum-inlay" style="margin-bottom:5px;padding:6px 8px">
                <strong style="display:block;font-size:11px;color:#231b13">${esc(ext.title)}</strong>
                <small style="display:block;font-size:10.5px;color:#4a3b2c">${esc((ext.entry || '').slice(0, 105))}…</small>
              </div>
            `).join('')}
          </div>
        ` : ''}
        ${evidenceCards.map(card => `
          <div class="evidence-card-btn" style="gap:5px">
            <strong>Card #${card.id} · ${esc(card.evidenceTag)}</strong>
            <small>${esc(card.summary.slice(0, 88))}…</small>
            <div style="display:flex;gap:6px;margin-top:2px">
              <button type="button" class="cmd-btn" style="padding:3px 7px;font-size:11px" data-action="present-evidence" data-char="${character.id}" data-card="${card.id}">Present</button>
              <button type="button" class="cmd-btn ${attachedIds.includes(card.id) ? 'gold' : ''}" style="padding:3px 7px;font-size:11px" data-action="toggle-attach-evidence" data-card="${card.id}">
                ${attachedIds.includes(card.id) ? 'Attached ✓' : 'Attach'}
              </button>
            </div>
          </div>
        `).join('')}
      </aside>
    </div>
  `;
}

export function renderWarCouncilHTML(councilData = null, isLoading = false) {
  const responses = councilData?.responses || [];
  return `
    <div class="settlement-hub" role="dialog" aria-label="Blackthorne War Council Roundtable" style="max-width:960px">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.factions.warCouncil))}" alt="War Council">
        <div class="settlement-banner-overlay">
          <div>
            <h2>Blackthorne Keep — Inner Circle War Council</h2>
            <small style="color:#d6ceb8">Multi-NPC Roundtable Parley · Aliya, Cedric, Lucien, Odran & Serella</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Adjourn [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="display:flex;flex-direction:column;gap:12px;padding:16px">
        <form id="warCouncilForm" class="parley-chat-form">
          <input id="warCouncilInput" type="text" placeholder="Pose a strategic question to your Inner Circle (e.g. Blackfen Bridge, Winter Grain, Rovan's envoy)…" ${isLoading ? 'disabled' : ''}>
          <button type="submit" class="cmd-btn gold" ${isLoading ? 'disabled' : ''}>Ask Council</button>
        </form>
        ${isLoading ? `<div class="ai-typing-indicator">Council advisors are weighing the survey ledgers…</div>` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;max-height:46vh;overflow-y:auto">
          ${responses.length ? responses.map(r => `
            <div style="padding:10px;background:#10141d;border:1px solid var(--border-hairline);border-radius:6px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                <strong style="color:var(--gold-bright);font-size:13px">${esc(r.name)}</strong>
                <div style="display:flex;gap:5px;align-items:center">
                  <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${esc(r.name)}" data-char="${esc(r.characterId)}" data-read-text="${esc(r.reply)}">🔊 Read</button>
                  <span class="ai-status-pill ${r.mode.startsWith('LIVE_') ? 'live' : 'offline'}">${esc(r.mode.replace('_',' '))}</span>
                </div>
              </div>
              <small style="display:block;color:var(--ink-muted);margin-bottom:6px">${esc(r.title)}</small>
              <p style="margin:0;font-size:13px;line-height:1.45">${esc(r.reply)}</p>
            </div>
          `).join('') : '<p style="color:var(--ink-muted);margin:0">Ask any question above to hear contrasting counsel from Aliya, Cedric, Lucien, and Odran simultaneously.</p>'}
        </div>
      </div>
    </div>
  `;
}

export function renderWritDrafterHTML(sim) {
  const writs = sim?.state?.politics?.writs || [];
  return `
    <div class="settlement-hub" role="dialog" aria-label="Garamov Compact Wax-Seal Writ Drafter" style="max-width:720px">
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

  return `
    <div class="settlement-hub" role="dialog" aria-label="AI Engine & Uncensored Model Settings" style="max-width:820px">
      <div class="settlement-banner">
        <img src="${esc(formatArtUrl(ART_ASSETS.locations.blackthorneKeep))}" alt="Blackthorne Chancery">
        <div class="settlement-banner-overlay">
          <div>
            <h2>AI Engine &amp; Easy Uncensored Setup</h2>
            <small style="color:#d6ceb8">Active Mode: ${esc(status.label)} · Saved privately in your browser</small>
          </div>
          <button type="button" class="cmd-btn" data-action="close-modal">Close [Esc]</button>
        </div>
      </div>
      <div class="settlement-content" style="padding:16px;display:flex;flex-direction:column;gap:12px;max-height:76vh;overflow-y:auto">
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11px;padding:8px 10px;background:#0e121a;border:1px solid var(--border-hairline);border-radius:6px">
          <strong style="color:var(--gold);margin-right:4px">Detected Engines:</strong>
          <span class="ai-status-pill ${sp.openrouter ? 'live' : 'offline'}">OpenRouter Free: ${sp.openrouter ? 'Ready' : 'No Key'}</span>
          <span class="ai-status-pill ${le.ollama?.running ? 'live' : 'offline'}" title="Models: ${esc(ollamaTagList)}">Ollama (11434): ${le.ollama?.running ? `Running (${esc((le.ollama.models || [])[0] || 'ready')})` : 'Stopped'}</span>
          <span class="ai-status-pill ${le.locallyUncensored?.running ? 'live' : 'offline'}">Locally Uncensored (8129): ${le.locallyUncensored?.running ? 'Connected' : 'Stopped'}</span>
        </div>

        <div>
          <span class="title-field-label" style="margin-bottom:6px">Step 1 · Pick How You Want to Play (1 Click)</span>
          <div class="action-row" style="margin-top:0">
            ${presetList.map(p => `
              <button type="button" class="cmd-btn ${activePreset === p.id ? 'gold' : ''}" data-action="select-ai-preset" data-preset="${p.id}">
                ${esc(p.label.split('(')[0].trim())}
              </button>
            `).join('')}
          </div>
        </div>

        <form id="aiSettingsForm" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#10141c;padding:12px;border:1px solid var(--border-hairline);border-radius:6px">
          <input type="hidden" id="aiPresetInput" name="preset" value="${esc(activePreset)}">
          <label style="font-size:12px;grid-column:span 2">
            <strong>OpenAI-Compatible Server URL</strong> <small style="color:var(--ink-muted)">(Leave blank for Auto / OpenRouter, or use localhost:11434/v1 · localhost:8129/v1 · https://api.featherless.ai/v1)</small>
            <input id="aiBaseUrlInput" name="baseUrl" type="text" value="${esc(userCfg.baseUrl || '')}" placeholder="Blank = Auto · or http://localhost:11434/v1 / http://localhost:8129/v1" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
          </label>
          <label style="font-size:12px">
            <strong>Active Model ID</strong>
            <input id="aiModelInput" name="model" type="text" list="freeModelSuggestions" value="${esc(userCfg.model || 'nvidia/nemotron-3-ultra-550b-a55b:free')}" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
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
            <input id="aiCustomOrModelInput" name="openrouterCustomModel" type="text" list="freeModelSuggestions" value="${esc(userCfg.openrouterCustomModel || 'cognitivecomputations/dolphin-mistral-24b-venice-edition')}" placeholder="e.g. cognitivecomputations/dolphin-mistral-24b-venice-edition" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
          </label>
          <label style="font-size:12px;grid-column:span 2">
            <strong>Optional API Key or Local Remote Token</strong> <small style="color:var(--ink-muted)">(Blank uses your .env keys automatically; paste Locally Uncensored Remote Token if enabled)</small>
            <input id="aiApiKeyInput" name="apiKey" type="password" value="${esc(userCfg.apiKey || '')}" placeholder="Optional key or Locally Uncensored Remote Token" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
          </label>
          <label style="font-size:12px;grid-column:span 2;display:flex;align-items:center;gap:8px;cursor:pointer">
            <input type="checkbox" name="strictEndpoint" ${userCfg.strictEndpoint ? 'checked' : ''}>
            <span>Lock strictly to this model/server (turn off automatic overflow backup)</span>
          </label>
          <div style="grid-column:span 2;border-top:1px solid var(--border-hairline);padding-top:10px;display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:end">
            <label style="font-size:12px">
              <strong>Cloud Neural Voice Engine (Zero Desktop Apps)</strong>
              <select id="ttsProviderSelect" name="ttsProvider" style="width:100%;margin-top:4px;padding:7px;background:#090c12;color:var(--ink);border:1px solid var(--border-strong);border-radius:4px">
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
          </div>
          ${testResult ? `
            <div data-testid="ai-diagnostic-readout" style="grid-column:span 2;padding:10px 12px;background:#0d1118;border:1px solid ${testResult.ok ? 'var(--emerald)' : '#e28d57'};border-radius:5px;font-size:12px;line-height:1.45">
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

        <div class="vellum-inlay" style="padding:10px 12px;font-size:12px;line-height:1.5;color:#231b13">
          <strong>Easy Player Guide (Zero Guesswork):</strong><br>
          • <strong>Fastest Free Cloud:</strong> Keep <em>Auto Rotation</em> — tries $0 OpenRouter free models first, then overflows cleanly.<br>
          • <strong>100% Unlimited &amp; Uncensored on Your PC:</strong> Click <em>Ollama Unlimited Local</em> (<code>dolphin-mistral:7b</code> on port <code>11434</code>) or open <em>Locally Uncensored</em> (<code>http://localhost:8129/v1</code>, turn Local API ON &amp; Think OFF — 3 min patient wait included automatically).<br>
          • <strong>Fastest Cloud Uncensored RP (2–3s):</strong> Choose <em>OR Roleplay / Custom Slug</em> with any OpenRouter roleplay slug or custom API like Featherless (<code>https://api.featherless.ai/v1</code>).
        </div>
      </div>
    </div>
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
  return `
    <div class="dilemma-card" role="dialog" aria-label="${esc(dilemma.title)}">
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
        <div class="vellum-inlay" style="padding:14px 16px;font-size:15px;line-height:1.58;color:#231b13">
          ${esc(dilemma.summary)}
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
    <div class="dilemma-card" role="dialog" aria-label="Post-Battle Aftermath — ${esc(displayTitle)}" style="max-width:760px">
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
          <div style="padding:10px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Fallen Veterans (Permanent)</small>
            <strong class="tabular" style="font-size:16px;color:#e27b7e">${aftermath.fatalities} slain</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${bb.permanentDeaths || aftermath.fatalities} in ${bb.replacementPoolYear || 28}/yr pipeline</small>
          </div>
          <div style="padding:10px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Infirmary Wounded</small>
            <strong class="tabular" style="font-size:16px;color:var(--gold-bright)">+${aftermath.woundedAdded} wounded</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${bb.wounded ?? aftermath.currentWounded} total in infirmary</small>
          </div>
          <div style="padding:10px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Enemy Prisoners Captured</small>
            <strong class="tabular" style="font-size:16px;color:var(--emerald)">${aftermath.prisonersCaptured} captives</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${aftermath.nobleCaptives} noble bannerets · ${aftermath.enemyLosses} enemy casualties</small>
          </div>
          <div style="padding:10px;background:#10141c;border:1px solid var(--border-hairline);border-radius:5px">
            <small style="display:block;color:var(--ink-muted);font-size:11px">Field Spoils &amp; Medicine</small>
            <strong class="tabular" style="font-size:16px;color:var(--gold-bright)">+${(aftermath.baseRansomCollectedSM || 0).toLocaleString()} SM</strong>
            <small style="display:block;color:var(--ink-muted);font-size:10px">${bb.medicineChests ?? 18} Medicine Chests ready</small>
          </div>
        </div>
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
  const explicitSiege = isFirstSim ? null : (typeof siegeOrSim === 'object' ? siegeOrSim : null);
  const explicitLocationId = isFirstSim
    ? (typeof simOrLocationId === 'string' ? simOrLocationId : null)
    : (typeof siegeOrSim === 'string' ? siegeOrSim : null);
  const targetId = explicitLocationId || explicitSiege?.settlementId || sim?.state?.logistics?.playerParty?.locationId || 'frostgate';
  const activeSiege = explicitSiege || sim?.state?.logistics?.activeSieges?.[targetId] || sim?.state?.logistics?.activeSiege || null;
  const settlement = CANON_SETTLEMENTS.find(s => s.id === (activeSiege?.settlementId || targetId)) || CANON_SETTLEMENTS[0];
  return `
    <div class="settlement-hub" role="dialog" aria-label="Overland Fortress Siege — ${esc(settlement.name)}" style="max-width:760px">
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
          <div class="action-row" style="margin-top:8px">
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="timber_engines">Advance Timber Mantlets &amp; Rams (300 SM)</button>
            <button type="button" class="cmd-btn" data-action="advance-siege-works" data-location="${esc(settlement.id)}" data-work="heavy_trebuchets">Construct Counterweight Trebuchets (600 SM)</button>
            <button type="button" class="cmd-btn ${activeSiege.assaultReady ? 'gold' : ''}" data-action="launch-battle" data-scenario="walled_siege" data-location="${esc(settlement.id)}" ${activeSiege.assaultReady ? '' : 'disabled'}>
              ${activeSiege.assaultReady ? 'Launch 2D Walled Siege Tactical Battle' : '2D Walled Siege (Weakening Defenses…)'}
            </button>
            <button type="button" class="cmd-btn danger" data-action="lift-siege" data-location="${esc(settlement.id)}">Lift Siege</button>
          </div>
        ` : `
          <p style="margin:0;color:var(--ink-muted)">No active siege lines around ${esc(settlement.name)} yet. Order the 5th Sappers &amp; Banner Guard to encircle the fortress and begin timber siege-works.</p>
          <div class="action-row">
            <button type="button" class="cmd-btn gold" data-action="start-siege" data-location="${esc(settlement.id)}">Initiate Overland Fortress Siege</button>
          </div>
        `}
      </div>
    </div>
  `;
}

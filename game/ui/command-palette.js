/**
 * Universal Search & Sovereign Command Palette (Zero Runtime Dependencies)
 * Triggered via Ctrl+Shift+K, '/', or Topbar Search button.
 * Preserves Ctrl+K strictly for Mastery Matrix and Space strictly for Campaign Clock.
 */

import { CANON_SETTLEMENTS, POLITIES } from '../canon-data.js';
import { ALL_COGNITIVE_NPCS, SUPPLEMENTAL_COGNITIVE_NPCS } from '../npc-dossiers.js';
import { MASTERY_MATRIX_1000 } from '../skill-matrix.js';
import { storyCardBridge } from '../story-card-bridge.js';
import { SOUNDTRACK_ALL, audio } from '../audio.js';
import { esc } from '../ui-chrome.js';
import { selectTerritorialStatus } from '../territorial-engine.js';

const SOVEREIGN_COMMANDS = [
  { id: 'cmd_center_eldar', label: 'Center Map on Eldar & Keep', meta: 'Camera · Blackthorne Keep / Party', action: 'center-capital' },
  { id: 'cmd_settlement', label: 'Open Current Settlement Hub', meta: 'Enter Keep / Garrison / Market', action: 'open-settlement' },
  { id: 'cmd_war_council', label: 'Convene Blackthorne War Council', meta: 'Roundtable · Aliya, Cedric, Lucien, Odran', action: 'open-council' },
  { id: 'cmd_muster_24h', label: 'Sound 24h Black Banner Muster (420 Arms)', meta: 'Military · Instant Frontier Readiness', action: 'muster-24h' },
  { id: 'cmd_tavian_siege_attack', label: 'Assign Tavian Rusk to Attacking Siege Works', meta: 'Military · 240 SM · Four-load inspection; ready next day', action: 'assign-siege-engineer', target: 'attacker' },
  { id: 'cmd_tavian_siege_defend', label: 'Assign Tavian Rusk to Defending Siege Works', meta: 'Military · 240 SM · Four-load inspection; ready next day', action: 'assign-siege-engineer', target: 'defender' },
  { id: 'cmd_mixer', label: 'Open 5-Bus Audio Mixer & 40-Track Chronicle', meta: 'Sound · Real Ambience & Soundtrack', action: 'open-mixer' },
  { id: 'cmd_quicksave', label: 'Quick Save Chronicle [F5]', meta: 'Local Storage · Autosave Slot', action: 'quick-save' },
  { id: 'cmd_quickload', label: 'Quick Load Latest Autosave [F9]', meta: 'Local Storage · Instant Restore', action: 'quick-load' },
  { id: 'cmd_budget', label: 'Treasury & 30-Day Fiscal Forecast', meta: 'Drawer · Budget & Minting', action: 'open-drawer', target: 'budget' },
  { id: 'cmd_trade', label: 'Grain Supply Chain & Ironvale Exchange', meta: 'Drawer · Trade & Caravans', action: 'open-drawer', target: 'trade' },
  { id: 'cmd_military', label: 'Black Banner Muster & Iron Repair', meta: 'Drawer · Black Banner & Logistics', action: 'open-drawer', target: 'military' },
  { id: 'cmd_diplomacy', label: 'Seven Electors Breakdown & Quorum', meta: 'Drawer · High Throne & Electors', action: 'open-drawer', target: 'diplomacy' },
  { id: 'cmd_intrigue', label: 'Odran Voss Counter-Watch & Cipher Leads', meta: 'Drawer · Intelligence & Roguery', action: 'open-drawer', target: 'intrigue' },
  { id: 'cmd_dynasty', label: 'Dynasty & Standing Regency Status', meta: 'Drawer · Dynasty & Regency', action: 'open-drawer', target: 'dynasty' },
  { id: 'cmd_family_tree', label: 'Interactive Family Tree & Succession Line', meta: 'Dynasty · Marriage Pacts & Claim Legitimacy', action: 'open-family-tree' },
  { id: 'cmd_battle_replay', label: 'Post-Battle Tactical Replay Viewer on Map', meta: 'Military · Unit Movements & Casualty Breakdowns', action: 'open-battle-replay' },
  { id: 'cmd_mastery', label: 'Open 1,000-Node Mastery Matrix [Ctrl+K]', meta: 'Dock · Character & Skills', action: 'open-dock', target: 'character' },
  { id: 'cmd_chronicle_book', label: 'Read Book I Chronicle', meta: 'Chronicle · 18 Chapters + Survey', action: 'open-book' },
  { id: 'cmd_parchment', label: 'Switch Lens: Illuminated Parchment Atlas [O]', meta: 'Cartographic Lens', action: 'set-lens', target: 'parchment_atlas' },
  { id: 'cmd_political', label: 'Switch Lens: Dark Prestige Political [Q]', meta: 'Cartographic Lens', action: 'set-lens', target: 'political' },
  { id: 'cmd_omniscient', label: 'Toggle Epistemic Omniscient Map Debug', meta: 'Diagnostics · Fog-of-War Override', action: 'toggle-omniscient' }
];

export function queryCommandPalette(sim, rawQuery = '', { limit = 14 } = {}) {
  const trimmed = String(rawQuery || '').trim();
  let mode = 'all';
  let term = trimmed;
  if (trimmed.startsWith('@')) { mode = 'npc'; term = trimmed.slice(1).trim(); }
  else if (trimmed.startsWith('#')) { mode = 'card'; term = trimmed.slice(1).trim(); }
  else if (trimmed.startsWith('>')) { mode = 'cmd'; term = trimmed.slice(1).trim(); }
  else if (trimmed.startsWith('♪') || trimmed.startsWith('~')) { mode = 'music'; term = trimmed.slice(1).trim(); }
  const getPolityName = (pid) => {
    if (!pid) return 'Domain';
    if (Array.isArray(POLITIES)) return POLITIES.find(p => p.id === pid)?.name || pid;
    return POLITIES?.[pid]?.name || pid;
  };

  const q = term.toLowerCase();
  const results = [];

  if (mode === 'all' || mode === 'cmd') {
    for (const c of SOVEREIGN_COMMANDS) {
      if (!q || c.label.toLowerCase().includes(q) || c.meta.toLowerCase().includes(q)) {
        results.push({ kind: 'command', kindLabel: 'Command', ...c });
      }
    }
  }

  if (mode === 'all') {
    const rawNodes = sim?.graph?.nodes;
    const locations = rawNodes instanceof Map ? rawNodes.values() : (rawNodes || CANON_SETTLEMENTS || []);
    let locHits = 0;
    for (const n of locations) {
      if (!n?.name) continue;
      const isGen = n.isCanonical === false || Boolean(n.isGenerated);
      if (!q && isGen) continue;
      const terr = sim?.state ? selectTerritorialStatus(sim.state, n.id, sim.graph) : null;
      const pid = terr?.legalOwnerId || n.polityId || n.polity || '';
      const occId = terr?.isOccupied ? terr.occupierId : null;
      const polityName = terr?.legalOwnerName || getPolityName(pid);
      const occName = occId ? (terr?.occupierName || getPolityName(occId)) : '';
      const hay = `${n.name} ${n.id} ${pid} ${polityName} ${occId || ''} ${occName}`.toLowerCase();
      if (!q || hay.includes(q)) {
        const occTag = occName ? ` · Occupied by ${occName}` : '';
        results.push({
          kind: 'location',
          kindLabel: isGen ? 'Region Site' : 'Settlement',
          id: `loc_${n.id}`,
          label: n.name,
          meta: `${polityName}${occTag} · ${n.tier || n.kind || 'Holding'}`,
          action: 'focus-location',
          target: n.id
        });
        locHits++;
        if (locHits >= (q ? 6 : 4)) break;
      }
    }
  }

  if (mode === 'all' || mode === 'npc') {
    let npcHits = 0;
    for (const p of [...(ALL_COGNITIVE_NPCS || []), ...(SUPPLEMENTAL_COGNITIVE_NPCS || [])]) {
      const id = p.id;
      const name = p.name || id;
      const hay = `${name} ${p.title || ''} ${p.role || ''} ${p.polityId || ''} ${id}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          kind: 'npc',
          kindLabel: 'Parley / Character',
          id: `npc_${id}`,
          label: name,
          meta: `${p.title || p.role || 'Noble'} · ${getPolityName(p.polityId || p.polity)}`,
          action: 'open-parley',
          target: id
        });
        npcHits++;
        if (npcHits >= (mode === 'npc' ? 10 : 4)) break;
      }
    }
  }

  if (mode === 'all' || mode === 'card') {
    const cards = storyCardBridge.searchCards(q || 'Garamov', {
      limit: mode === 'card' ? 10 : 4,
      clearance: 'restricted_secret'
    });
    for (const card of cards) {
      results.push({
        kind: 'card',
        kindLabel: 'Story Card',
        id: `card_${card.id}`,
        label: card.title,
        meta: `${card.type || 'Lore'} · ${String(card.entry || '').slice(0, 72)}…`,
        action: 'open-card',
        target: card.title
      });
    }
  }

  if (mode === 'all' && q.length >= 2) {
    let skillHits = 0;
    for (const node of MASTERY_MATRIX_1000 || []) {
      const nodeTitle = String(node.title || node.name || '');
      const discName = String(node.disciplineName || node.discipline || '');
      if (nodeTitle.toLowerCase().includes(q) || discName.toLowerCase().includes(q)) {
        results.push({
          kind: 'skill',
          kindLabel: 'Mastery',
          id: `skill_${node.id}`,
          label: nodeTitle,
          meta: `${discName} · Req Rank ${node.requiredDisciplineRank ?? 0} · ${node.effectLabel || ''}`,
          action: 'open-dock',
          target: 'character'
        });
        skillHits++;
        if (skillHits >= 3) break;
      }
    }
  }

  if (mode === 'music' || (mode === 'all' && q.length >= 2)) {
    let musicHits = 0;
    for (const tr of SOUNDTRACK_ALL || []) {
      const hay = `${tr.title || ''} ${tr.artist || ''} ${tr.mood || ''} ${tr.theme || ''}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          kind: 'music',
          kindLabel: 'Soundtrack',
          id: `track_${tr.id}`,
          label: tr.title,
          meta: `${tr.artist} · ${tr.mood} · ${tr.theme}`,
          action: 'play-track',
          target: tr.id
        });
        musicHits++;
        if (musicHits >= (mode === 'music' ? 12 : 3)) break;
      }
    }
  }

  return results.slice(0, limit);
}

export function createCommandPaletteController(getApp) {
  let backdrop = null;
  let inputEl = null;
  let listEl = null;
  let currentItems = [];
  let selectedIdx = 0;

  const ensureDom = () => {
    if (backdrop) return;
    backdrop = document.createElement('div');
    backdrop.id = 'commandPaletteBackdrop';
    backdrop.className = 'cmd-palette-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.innerHTML = `
      <div class="cmd-palette-modal" role="dialog" aria-modal="true" aria-label="Universal Search and Sovereign Commands">
        <div class="cmd-palette-head">
          <input id="commandPaletteInput" type="search" autocomplete="off" placeholder="Search 1,080 sites, @characters, #1,025 Story Cards, 1,000 skills, or >commands…" aria-label="Universal command search">
          <button type="button" id="closeCommandPaletteBtn" class="cmd-btn" style="padding:4px 8px">Esc</button>
        </div>
        <div class="cmd-palette-prefixes">
          <button type="button" class="rp-mini-btn" data-prefix="">All</button>
          <button type="button" class="rp-mini-btn" data-prefix="@">@ Characters</button>
          <button type="button" class="rp-mini-btn" data-prefix="#"># Story Cards</button>
          <button type="button" class="rp-mini-btn" data-prefix="~">~ 40 Tracks</button>
          <button type="button" class="rp-mini-btn" data-prefix=">">&gt; Commands</button>
        </div>
        <div id="commandPaletteResults" class="cmd-palette-results" role="listbox"></div>
      </div>
    `;
    document.body.appendChild(backdrop);
    inputEl = backdrop.querySelector('#commandPaletteInput');
    listEl = backdrop.querySelector('#commandPaletteResults');

    backdrop.querySelector('#closeCommandPaletteBtn').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelectorAll('[data-prefix]').forEach(btn => {
      btn.addEventListener('click', () => {
        inputEl.value = btn.dataset.prefix;
        inputEl.focus();
        refresh();
      });
    });
    inputEl.addEventListener('input', () => {
      selectedIdx = 0;
      refresh();
    });
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIdx = Math.min(Math.max(0, currentItems.length - 1), selectedIdx + 1);
        renderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIdx = Math.max(0, selectedIdx - 1);
        renderList();
      } else if (e.key === 'Enter' && currentItems[selectedIdx]) {
        e.preventDefault();
        executeItem(currentItems[selectedIdx]);
      }
    });
    listEl.addEventListener('click', (e) => {
      const row = e.target.closest?.('[data-cp-index]');
      if (!row) return;
      const idx = Number(row.dataset.cpIndex);
      if (currentItems[idx]) executeItem(currentItems[idx]);
    });
  };

  const renderList = () => {
    if (!listEl) return;
    if (!currentItems.length) {
      listEl.innerHTML = `<div class="cmd-palette-empty">No matching holdings, NPCs, Story Cards, or commands.</div>`;
      return;
    }
    listEl.innerHTML = currentItems.map((it, idx) => `
      <button type="button" class="cmd-palette-item ${idx === selectedIdx ? 'selected' : ''}" data-cp-index="${idx}" role="option" aria-selected="${idx === selectedIdx}">
        <span class="cmd-palette-kind">${esc(it.kindLabel)}</span>
        <span class="cmd-palette-text">
          <strong>${esc(it.label)}</strong>
          <small>${esc(it.meta || '')}</small>
        </span>
      </button>
    `).join('');
  };

  const refresh = () => {
    const app = getApp?.();
    currentItems = queryCommandPalette(app?.sim, inputEl?.value || '');
    if (selectedIdx >= currentItems.length) selectedIdx = 0;
    renderList();
  };

  const executeItem = (item) => {
    const app = getApp?.();
    close();
    if (!app || !item) return;
    if (item.action === 'focus-location') {
      app.focusLocationOnAtlas(item.target, { openLocationDossier: true });
    } else if (item.action === 'open-parley') {
      app.openParleyStage(item.target);
    } else if (item.action === 'open-card') {
      if (app.uiFilters) app.uiFilters.cardQuery = item.target || '';
      app.openDrawer('encyclopedia');
    } else if (item.action === 'open-drawer') {
      app.openDrawer(item.target);
    } else if (item.action === 'open-dock') {
      app.openDrawer(item.target);
    } else if (item.action === 'open-settlement') {
      const node = app.sim.graph.getNode(app.sim.state.logistics.playerParty.locationId || 'blackthorne_keep');
      if (node) app.openSettlementHub(node);
    } else if (item.action === 'center-capital') {
      const pid = app.sim.state.logistics.playerParty.locationId || 'blackthorne_keep';
      app.focusLocationOnAtlas(pid, { openLocationDossier: true });
    } else if (item.action === 'open-book') {
      app.openChronicleBookModal();
    } else if (item.action === 'set-lens') {
      app.setLens(item.target);
    } else if (item.action === 'open-council') {
      app.openWarCouncilModal?.();
    } else if (item.action === 'open-family-tree') {
      app.openFamilyTreeModal?.();
    } else if (item.action === 'open-battle-replay') {
      app.openBattleReplayViewer?.();
    } else if (item.action === 'open-mixer') {
      app.openAudioMixerModal?.();
    } else if (item.action === 'assign-siege-engineer') {
      const settlementId = app.sim?.state?.logistics?.activeSiege?.settlementId || app.sim?.state?.logistics?.playerParty?.locationId;
      const result = app.sim?.enqueueCommand({ type: 'ASSIGN_SIEGE_ENGINEER', settlementId, engineerId: 'tavian_rusk', side: item.target || 'attacker' });
      app.refreshHUD?.();
      if (result?.message) app.showFeedback?.(result.message, result.ok ? 'gold' : 'red');
    } else if (item.action === 'muster-24h') {
      app.sim?.enqueueCommand({ type: 'MUSTER_BANNER', tier: '24h', targetTier: '24h' });
      app.refreshHUD?.();
    } else if (item.action === 'quick-save') {
      app.quickSave?.();
    } else if (item.action === 'quick-load') {
      app.quickLoad?.();
    } else if (item.action === 'play-track') {
      if (item.target) audio.setMusicTrack(item.target);
      app.showFeedback?.(`Playing track: ${item.label}`, 'gold');
    } else if (item.action === 'toggle-omniscient') {
      app.sim.state.intelligence.omniscientMapDebug = !app.sim.state.intelligence.omniscientMapDebug;
      app.showFeedback(
        app.sim.state.intelligence.omniscientMapDebug
          ? 'Omniscient Observer ON: all continental party tracks revealed.'
          : 'Epistemic Fog-of-War active: foreign movements beyond couriers/watchtowers masked.',
        'gold'
      );
      app.markMapDirty?.();
      app.refreshHUD();
    }
  };

  function open(initialPrefix = '') {
    ensureDom();
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    inputEl.value = initialPrefix;
    selectedIdx = 0;
    refresh();
    requestAnimationFrame(() => inputEl.focus());
  }

  function close() {
    if (!backdrop) return;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
  }

  function isOpen() {
    return Boolean(backdrop?.classList.contains('open'));
  }

  return { open, close, isOpen, refresh };
}

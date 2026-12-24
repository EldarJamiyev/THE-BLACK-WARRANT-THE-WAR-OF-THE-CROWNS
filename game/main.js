/**
 * Main Bootstrap & Pure-2D Loop Controller for The Black Warrant: The War of the Crowns (v2.0)
 * Wires:
 *   - Title Screen -> ?autostart=1 / Enter / Space / Start CTA handshake
 *   - Static boot-time ingestion of all 1,015 Extended Story Cards (1,025 Total) from ./adventure-USN2mtkSgpdm-story-cards-548.json
 *   - 60 FPS decoupled Canvas2D WorldMapRenderer + discrete tick accumulator
 *   - Unified Input Hub (drag pan, wheel zoom, click settlement, war-room pen, all hotkeys including Tab & Ctrl+K)
 *   - Hybrid 2D/3D Settlement Hub (Pure-2D + authorized WebGL2 3D Diorama fallback), 3-Column CRPG Parley Stage, Pure-2D Tactical War-Table, Pause Modal
 *   - 1,000-Node Mastery Matrix search/unlock, 1,025-Card search/filter, Dynasty Marriage Contracts & Royal Weddings
 *   - IndexedDB rolling autosaves (schema v5) & JSON save export/import
 */

import { ART_ASSETS, CANON_CHARACTERS, CANON_SETTLEMENTS, POLITIES, formatArtUrl, resolveLocationId } from './canon-data.js';
import { generateWorldScaleManifest } from './world-scale-manifest.js';
import { getDirectedRelationship } from './living-realm.js';
import { selectTerritorialStatus, CASUS_BELLI_CATALOG } from './territorial-engine.js';
import { buildTooltipDataForTarget } from './ui/tooltip-engine.js';
import { initTitleHeraldryAndCodex } from './ui/title-heraldry-codex.js';
import { computeHoveredRoutePreview } from './province-graph.js';
import {
  GameSimulation,
  DIRTY_CLOCK,
  DIRTY_ECONOMY,
  DIRTY_LOGISTICS,
  DIRTY_POLITICS,
  DIRTY_DYNASTY,
  DIRTY_NPC,
  DIRTY_CHRONICLE,
  DIRTY_ALERTS,
  DIRTY_MAP,
  DIRTY_SELECTION,
  DIRTY_ALL
} from './engine-core.js';
import { WorldMapRenderer } from './map-renderer.js';
import { L5LivingSettlementController, L5_SUPPORTED_SETTLEMENTS } from './l5-settlement-renderer.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './world-scale-manifest.js';
import { TacticalBattleEngine, BATTLE_W, BATTLE_H, resolveTogrulBattlePresence } from './tactical-battle.js';
import { RoleplayEngine } from './roleplay-engine.js';
import { storyCardBridge } from './story-card-bridge.js';
import { CHRONICLE_BOOK_CHAPTERS } from './chronicle-book.js';
import {
  LEFT_DRAWERS,
  BOTTOM_DOCK,
  renderLeftRailHTML,
  renderTopMetrics,
  renderTopAlertRibbon,
  renderSelectedForceStripHTML,
  renderOutlinerTimers,
  renderDrawerContent,
  renderSettlementHubHTML,
  renderDialogueStageHTML,
  renderWarCouncilHTML,
  renderGreatGatheringSummitHTML,
  renderTreatyDrafterHTML,
  renderTimelapseModalHTML,
  renderWritDrafterHTML,
  renderAISettingsModalHTML,
  renderMapLensesHTML,
  renderDilemmaModalHTML,
  renderBattleAftermathModalHTML,
  renderOverlandSiegeModalHTML,
  renderPeaceConferenceModalHTML,
  renderFieldEngagementModalHTML,
  renderCampaignEndingModalHTML,
  renderFrontierInterceptionModalHTML,
  renderAudioMixerModalHTML,
  renderChronicleBookModalHTML,
  renderCharacterDossierModalHTML,
  renderAtlasOverlayControlsHTML,
  renderMapLegendHTML,
  renderLocationDossierPanelHTML,
  renderWildernessCellPanelHTML,
  renderLocationBrowserPanelHTML,
  EntityNavigator,
  initTooltipEngine,
  createCommandPaletteController
} from './ui-hud.js';
import { isAllowedDossierManuscriptPath, renderDossierManuscriptReaderHTML } from './ui/dossier-manuscript-reader.js';
import {
  AI_ENGINE_PRESETS,
  OPENROUTER_FREE_MODEL_CHOICES,
  getAIEngineSettings,
  saveAIEngineSettings,
  clearSessionAIApiKey,
  probeLiveCognitiveProxy,
  getGeminiBridgeStatus,
  generateCognitiveResponse,
  testLiveAiAndVoiceConnection
} from './gemini-bridge.js';
import { saveGameSlot, loadGameSlot, loadLatestAutosave, listSaveSlots, deleteGameSlot, duplicateGameSlot, triggerJsonExport } from './storage.js';
import { audio } from './audio.js';
import { voiceNarrator, getVoiceSettings, saveVoiceSettings } from './voice-narrator.js';
import { initLocaleFromEnvironment, setLocale, getLocale, getTextDirection, t } from './i18n.js';
import { telemetry, TELEMETRY_EVENTS } from './telemetry.js';
import { installAutomationBridge } from './automation-bridge.js';
import { OnboardingFunnelController, DAWN_WATCH_BEATS } from './onboarding.js';

function updateCourtPresenceFilter(root) {
  if (!root) return;
  const category = root.dataset.activeCourtFilter || 'all';
  const query = String(root.querySelector('[data-court-search]')?.value || '').trim().toLocaleLowerCase();
  let visible = 0;
  for (const card of root.querySelectorAll('[data-court-person]')) {
    const matchCategory = category === 'all' || card.dataset.courtCategory === category;
    const text = String(card.dataset.courtSearchText || card.textContent || '').toLocaleLowerCase();
    card.hidden = !(matchCategory && (!query || text.includes(query)));
    if (!card.hidden) visible++;
  }
  for (const group of root.querySelectorAll('[data-court-subgroup]')) {
    group.hidden = !group.querySelector('[data-court-person]:not([hidden])');
  }
  for (const section of root.querySelectorAll('[data-court-section]')) {
    const hasVisible = Boolean(section.querySelector('[data-court-person]:not([hidden])'));
    section.hidden = !hasVisible;
    if (hasVisible && query) section.open = true;
  }
  const empty = root.querySelector('[data-court-empty]');
  if (empty) empty.hidden = visible > 0;
  for (const button of root.querySelectorAll('[data-court-filter]')) {
    const active = button.dataset.courtFilter === category;
    button.classList.toggle('is-active',active);
    button.setAttribute('aria-pressed',active ? 'true' : 'false');
  }
}

const DRAWER_DIRTY_MASK = Object.freeze({
  court:        DIRTY_POLITICS | DIRTY_ALERTS | DIRTY_NPC,
  realm:        DIRTY_POLITICS | DIRTY_ECONOMY,
  dynasty:      DIRTY_DYNASTY | DIRTY_POLITICS,
  pops:         DIRTY_ECONOMY,
  budget:       DIRTY_ECONOMY | DIRTY_LOGISTICS,
  production:   DIRTY_ECONOMY,
  trade:        DIRTY_ECONOMY | DIRTY_POLITICS,
  construction: DIRTY_ECONOMY,
  diplomacy:    DIRTY_POLITICS | DIRTY_NPC | DIRTY_ALERTS,
  intrigue:     DIRTY_POLITICS | DIRTY_ALERTS | DIRTY_NPC,
  academy:      DIRTY_LOGISTICS | DIRTY_ECONOMY | DIRTY_CHRONICLE,
  military:     DIRTY_LOGISTICS | DIRTY_ECONOMY | DIRTY_MAP,
  chronicle:    DIRTY_CHRONICLE | DIRTY_POLITICS,
  underworld:   DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_NPC | DIRTY_CHRONICLE,
  character:    DIRTY_POLITICS | DIRTY_ECONOMY | DIRTY_LOGISTICS,
  inventory:    DIRTY_LOGISTICS | DIRTY_ECONOMY,
  encyclopedia: 0,
  saves:        0
});
import {
  arbitrateWarCouncilDecree,
  buildGreatGatheringSummitState,
  castGreatGatheringRollCall
} from './war-council-engine.js';
import { renderTimelapseCanvasFrame, ensureTimelapseState } from './timelapse.js';
import { getAvailableBattleReplays } from './battle-replay.js';
import { renderBattleReplayDockHTML, updateBattleReplayDockTelemetry } from './ui/battle-replay-viewer.js';
import { buildFamilyTreeModel } from './family-tree.js';
import { renderFamilyTreeModalHTML } from './ui/family-tree-modal.js';
import {
  buildSovereignAnnalsHTML,
  buildSovereignAnnalsMarkdown,
  buildChronologicalWarRecordMarkdown,
  buildChronologicalWarRecordPDF,
  buildBattleLogText,
  buildBattleLogFilename,
  formatCampaignSeedCode,
  parseCampaignSeedCode
} from './annals-exporter.js';

export const TUTORIAL_STEPS = [
  {
    title: 'Morning Ledger (1/3) — Sovereign Domain & Aliya’s Regency',
    text: 'Day 1 · 06:00 at Blackthorne Keep (200 / 1,000 Black Banner cadre on duty). Under the Standing Regency Writ, departing the 565 km Domain for >14 days transfers civil governance to Grand Duchess Aliya.',
    whatIsThis: 'Your sovereign mountain enclave (18,240 km², 31,600 residents) governed under the Garamov Compact.',
    whyItMatters: 'You control internal courts, taxes, and the 565.0 km Closed Frontier, while Grand Duchess Aliya guards the granary ledger.',
    whatCanIDo: 'Open the Royal Court Briefing or click Blackthorne Keep to review your winter granary and regency settings.',
    whatMightHappen: 'If you march beyond the Domain for 14+ days, Aliya lawfully assumes civil regency until your return.',
    showMeDrawer: 'court'
  },
  {
    title: 'Morning Ledger (2/3) — Stage Cedric Ravenshield’s 24h Banner Muster',
    text: 'Cedric Ravenshield can muster 420 Black Banner arms within 24h (and 650 within 72h). Open Black Banner [P] or press Space to advance the watch cycle and receive couriers halting at Frostgate Outer Hall.',
    whatIsThis: 'The Black Banner (1,000 sworn total) is your independent military brotherhood, distinct from the 700 Domain Wardens.',
    whyItMatters: 'Keeping 200 central cadre on duty conserves winter grain; calling 420 or 650 arms raises deterrence and field strength.',
    whatCanIDo: 'Open Black Banner & Logistics to stage a 24h muster or inspect armoury repair iron.',
    whatMightHappen: 'Larger musters increase daily field grain draw and take 24h–7d to assemble.',
    showMeDrawer: 'military'
  },
  {
    title: 'Morning Ledger (3/3) — Frostgate Outer Hall, Electors & Search [ / ]',
    text: 'Hover any settlement to preview an A* march corridor with grain cost, press / or Ctrl+Shift+K for Universal Search (1,080 sites, 109 NPCs, 1,019 Story Cards), Ctrl+K for 1,000 Skills, or Q–Y / O for Map Lenses.',
    whatIsThis: 'High Throne recognition requires 4 of 7 Electors; outside envoys must halt at Frostgate Outer Hall unless you grant a writ.',
    whyItMatters: 'Occupying a throne or winning a battle does not confer lawful recognition without 4 Elector seals and winter grain security.',
    whatCanIDo: 'Open Diplomacy & Electors to parley with envoys or press / to search all 1,019 Story Cards.',
    whatMightHappen: 'Every treaty, writ, or embargo propagates through the causal chronicle and NPC memory.',
    showMeDrawer: 'diplomacy'
  }
];

class BlackWarrantApp {
  constructor() {
    this.world = generateWorldScaleManifest(8420914);
    this.selectedStartChar = 'eldar_garamov';
    this.selectedToneMode = 'canon_grounded';
    this.sim = new GameSimulation({ startCharacterId: this.selectedStartChar, toneMode: this.selectedToneMode });
    this.roleplay = new RoleplayEngine(this.sim);

    this.canvas = document.getElementById('worldCanvas');
    this.mapRenderer = new WorldMapRenderer(this.canvas, this.world, this.sim);
    this.mapRenderer.onAssetLoad = () => this.markMapDirty();

    this.activeDrawerId = null;
    this.activeSettlement = null;
    this.activeSettlementTab = 'lords_hall';
    this.activeParley = null;
    this.activeStance = 'sovereign_law';
    this.parleyTranscript = [];
    this.parleyThought = null;
    this.parleyBridgeState = {
      modeBadge: 'OFFLINE_FALLBACK',
      attachedEvidenceIds: [],
      followUpHooks: [],
      evaluatedProposals: [],
      isLoading: false
    };
    this.activeBattle = null;
    this.saveListCache = [];
    probeLiveCognitiveProxy().then(st => {
      this.parleyBridgeState.modeBadge = st.modeBadge;
    }).catch(() => {});

    this.uiFilters = {
      cardQuery: '',
      cardCategory: 'all',
      skillQuery: '',
      skillDiscipline: 'all',
      onlyCapstones: false,
      courtTab: 'briefing',
      chronicleQuery: '',
      chroniclePolity: 'all',
      chronicleCharacter: 'all',
      chronicleLocation: 'all',
      chronicleCategory: 'all',
      chronicleVerification: 'all',
      highlightEventId: null,
      locBrowserQuery: '',
      locBrowserPolity: 'all',
      locBrowserIllustratedOnly: true,
      locBrowserScope: 'illustrated',
      encLocationQuery: '',
      encLocationPolity: 'all',
      encLocationIllustratedOnly: true
    };
    this.activeDossierCharId = null;
    this.selectedLocationDossierId = 'blackthorne_keep';
    this.selectedWildernessLocId = null;
    this.entityNav = new EntityNavigator({
      onOpenCharacterDossier: (charId, navMeta) => this.openCharacterDossierModal(charId, navMeta),
      onOpenParley: (charId) => this.openParleyStage(charId),
      onFocusLocation: (locId, opts) => this.focusLocationOnAtlas(locId, opts),
      onFocusPolity: (polityId) => this.focusPolityOnAtlas(polityId),
      onOpenChronicle: (filters, opts) => this.openWorldChronicleFiltered(filters, opts),
      onOpenCourtDashboard: (section) => {
        this.uiFilters.courtTab = section || 'briefing';
        this.closeModal();
        this.openDrawer('court');
      }
    });
    this.bookReaderState = {
      tab: 'novel',
      chapterNum: 1,
      partId: 'all',
      query: '',
      dramatisQuery: ''
    };

    this.dragState = null;
    this._activePointers = new Map();
    this._pinchPrevDist = null;
    this._longPressTimer = null;
    this.onboarding = new OnboardingFunnelController({ telemetry });
    this.mapDirty = true;
    this.battleDirty = true;
    this.mapWarmupUntil = performance.now() + 1200;
    this.lastFrameTime = performance.now();
    this.lastTelemetryFlushAt = performance.now();
    this.graphicsProfile = (() => {
      try {
        return localStorage.getItem('bw_graphics_profile') || 'balanced';
      } catch {
        return 'balanced';
      }
    })();
    initLocaleFromEnvironment();
    telemetry.setContextProvider(() => ({
      locale: getLocale(),
      viewportClass: window.innerWidth <= 768 ? 'mobile' : window.innerWidth <= 1100 ? 'tablet' : 'desktop',
      graphicsProfile: this.graphicsProfile,
      campaignDay: (this.sim?.state?.meta?.totalDaysElapsed || 0) + 1
    }));
    telemetry.trackEvent(TELEMETRY_EVENTS.SESSION_START, {
      autostart: new URLSearchParams(window.location.search).get('autostart') === '1'
    });
    this.tickAccumulator = 0;
    this.feedbackTimer = null;
    this._routePreviewCache = new Map();
    this.commandPalette = createCommandPaletteController(() => this);
    this.tooltipEngine = initTooltipEngine(() => this);

    this.initTitleScreen();
    this.initStaticChrome();
    this.bindMapInteractions();
    this.bindGlobalDelegatedClicks();
    this.bindKeyboardShortcuts();

    // Load all 1,009 extended Story Cards cleanly and index asynchronously during idle time
    storyCardBridge.loadFromStaticJSON('./adventure-USN2mtkSgpdm-story-cards-548.json', { deferIndex: true }).then(() => {
      this.refreshHUD(DIRTY_ALL);
    });

    this.bindSimEvents();

    // Check URL ?autostart=1 or ?focus=<settlementId> for immediate entry into Day 1
    const params = new URLSearchParams(window.location.search);
    const focusFactionId = String(params.get('faction') || '').trim();
    const focusSeatId = String(params.get('focus') || '').trim();
    const wantsQuickLoad = params.get('quickload') === '1';
    this.tutorialCollapsed = false;
    if (wantsQuickLoad) {
      this.startCampaign();
      this.quickLoad();
    } else if (params.get('autostart') === '1' || focusSeatId) {
      this.startCampaign();
      if (focusSeatId) {
        this.focusSettlementById(focusSeatId);
      } else if (focusFactionId && focusFactionId !== 'garamov_domain') {
        const focusPol = POLITIES.find(p => p.id === focusFactionId);
        if (focusPol) {
          this.showFeedback(`Strategic Focus: ${focusPol.name} (${focusPol.capitalName}) — Blackthorne Keep holds Day 1 readiness.`);
        }
      }
    } else {
      document.body.dataset.state = 'title';
    }
    if (params.get('chronicle') === '1') {
      this.openChronicleBookModal({ tab: 'novel', chapterNum: Number(params.get('chapter')) || 1 });
    }

    this.refreshSaveList();
    this._installSemanticAutomation();
    requestAnimationFrame(t => this.loop(t));
  }

  setGraphicsProfile(profile) {
    const allowed = new Set(['auto', 'low', 'balanced', 'ultra']);
    const next = allowed.has(String(profile || '').toLowerCase()) ? String(profile).toLowerCase() : 'balanced';
    this.graphicsProfile = next;
    try { localStorage.setItem('bw_graphics_profile', next); } catch {}
    if (this.mapRenderer && typeof this.mapRenderer.setGraphicsProfile === 'function') {
      this.mapRenderer.setGraphicsProfile(next);
    }
    const sel = document.getElementById('selectGraphicsProfile');
    if (sel) sel.value = next;
    telemetry.trackEvent(TELEMETRY_EVENTS.GRAPHICS_PROFILE_CHANGED, { profile: next });
    this.markMapDirty();
    this.battleDirty = true;
    this.showFeedback(`Graphics profile set to ${next.toUpperCase()}.`);
    return next;
  }

  setInterfaceLocale(code) {
    const next = setLocale(code);
    try { localStorage.setItem('bw_locale', next); } catch {}
    const sel = document.getElementById('selectUiLocale');
    if (sel) sel.value = next;
    const dock = document.getElementById('bottomRpgDock');
    if (dock) {
      dock.innerHTML = BOTTOM_DOCK.map(b => {
        const lbl = t(b.i18nKey || `ui.dock.${b.id}`, null, b.label);
        return `<button type="button" class="dock-btn" data-dock="${b.id}" aria-label="${lbl}"><kbd>${b.key}</kbd><span>${lbl}</span></button>`;
      }).join('');
    }
    this.syncSeatToggleButton();
    telemetry.trackEvent(TELEMETRY_EVENTS.LOCALE_CHANGED, { locale: next, dir: getTextDirection(next) });
    this.refreshHUD(DIRTY_ALL);
    return next;
  }

  exportPlaytestTelemetry() {
    const bundle = telemetry.exportPlaytestBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `black-warrant-playtest-telemetry-day-${(this.sim?.state?.meta?.totalDaysElapsed || 0) + 1}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.showFeedback(`Exported anonymized playtest telemetry (${bundle.events.length} events).`);
    return bundle;
  }

  _installSemanticAutomation() {
    this.automationApi = installAutomationBridge({
      getSim: () => this.sim,
      getRenderer: () => this.mapRenderer,
      getTelemetry: () => telemetry,
      getLocaleInfo: () => ({ locale: getLocale(), dir: getTextDirection() }),
      getGraphicsProfile: () => this.graphicsProfile,
      getActiveUIState: () => ({
        activeDrawer: this.activeDrawerId,
        activeModal: this.activeParley ? 'parley' : this.activeSettlement ? 'settlement' : (document.getElementById('modalBackdrop')?.classList.contains('open') ? 'modal' : null),
        battleOpen: Boolean(this.activeBattle),
        onboardingStep: this.sim?.state?.tutorialStep ?? null
      }),
      dispatchSemanticAction: (actionId, payload = {}) => {
        switch (actionId) {
          case 'start_campaign':
            this.startCampaign();
            return { ok: true };
          case 'open_drawer':
            this.openDrawer(payload.drawerId || 'court');
            return { ok: true, drawerId: this.activeDrawerId };
          case 'close_drawer':
            this.closeDrawer();
            return { ok: true };
          case 'focus_settlement':
            this.focusSettlementById(payload.settlementId || 'blackthorne_keep');
            return { ok: true, settlementId: payload.settlementId || 'blackthorne_keep' };
          case 'select_lens':
            this.setLens(payload.lensId || 'political');
            return { ok: true, lensId: this.mapRenderer?.lens };
          case 'open_parley':
            this.openParleyStage(payload.characterId || 'aliya_jamiyeva');
            return { ok: true, characterId: payload.characterId || 'aliya_jamiyeva' };
          case 'start_tactical_scenario':
            this.openBattleTable(payload.scenarioId || 'blackfen_bridge', payload.locationId || null);
            return { ok: true, scenarioId: payload.scenarioId || 'blackfen_bridge' };
          case 'close_battle':
            this.closeBattleTable();
            return { ok: true };
          case 'set_graphics_profile':
            return { ok: true, profile: this.setGraphicsProfile(payload.profile || 'balanced') };
          case 'set_locale':
            return { ok: true, locale: this.setInterfaceLocale(payload.locale || 'en') };
          case 'advance_hours': {
            const hrs = Math.max(1, Math.min(720, Number(payload.hours || 24)));
            for (let i = 0; i < hrs; i++) this.sim.stepHour();
            this.refreshHUD(DIRTY_ALL);
            this.markMapDirty();
            return { ok: true, day: this.sim.state.meta.totalDaysElapsed + 1, hour: this.sim.state.meta.hour };
          }
          case 'resolve_dilemma': {
            const d = this.sim.state.politics?.activeDilemma;
            if (!d) return { ok: false, error: 'No active dilemma.' };
            const optIdx = Number(payload.optionIndex || 0);
            const opt = d.choices?.[optIdx] || d.options?.[optIdx];
            if (!opt) return { ok: false, error: `Invalid optionIndex ${optIdx}` };
            const res = this.sim.executeCommand({ type: 'RESOLVE_DILEMMA', dilemmaId: d.id, choiceId: opt.id });
            this.refreshHUD(DIRTY_ALL);
            return { ok: Boolean(res?.ok !== false), dilemmaId: d.id, choiceId: opt.id };
          }
          case 'trigger_quick_save':
            return this.quickSave();
          default:
            return { ok: false, error: `Unknown semantic action: ${actionId}` };
        }
      }
    });
  }

  initTitleScreen() {
    const playable = CANON_CHARACTERS.filter(c => c.playableStart);
    const grid = document.getElementById('startRulerGrid');
    const summaryEl = document.getElementById('startRulerSummary');

    const shortStartMeta = {
      eldar_garamov: {
        name: 'Eldar Garamov',
        sub: 'Blackthorne Keep · D...',
        cardName: 'ELDAR GARAMOV',
        subtitle: 'House Garamov · The Sovereign Enclave',
        quote: '“Honour without vanity. Strength without arrogance. Loyalty without blindness.”',
        status: 'Grand Duke of House Garamov · 32 Winters',
        forces: '1,000 Sworn Black Banner · 700 Domain Wardens',
        territory: '18,240 km² Sovereign Domain · 565 km Closed Frontier',
        base: "Blackthorne Keep, Night's Crown",
        event: 'Late Autumn Dawn Watch · Day 1, 06:00 · The King has fallen.'
      },
      rovan_iii: {
        name: 'King Rovan III',
        sub: 'Rimegard · Garam Em...',
        cardName: 'KING ROVAN III',
        subtitle: 'House Garam · Northern Crownlands',
        quote: '“The North remembers every oath—and every winter that tested it.”',
        status: 'King of Garam · Northern Crownlands Sovereign',
        forces: '26,000–32,000 Garam Imperial Army · Monolith Supply Trains',
        territory: 'Rimegard High Realm · Northern Passes & Timber Sledge-Ramps',
        base: 'Rimegard Citadel, Garam Empire',
        event: 'Winter Grain Ledger Crisis · Monolith Convoys & Frontier Compact.'
      },
      isolde_valemont: {
        name: 'Queen Isolde',
        sub: 'Valedorn · Lion Crown',
        cardName: 'QUEEN ISOLDE VALEMONT',
        subtitle: 'House Valemont · Central Crownlands',
        quote: '“A throne is not seized by steel alone; it is sealed by four electors’ ink.”',
        status: 'Queen Claimant of House Valemont · High Capital Regent',
        forces: '12,000 Valedorn Crown Guard · Electoral Chancery Writs',
        territory: 'Valedorn Capital · Lion Square & Crownlands Mint',
        base: 'Valedorn High Palace, Central Crownlands',
        event: 'Succession Interregnum · Assemble 4 of 7 Electors for Recognition.'
      },
      darius_varkhan: {
        name: 'Darius Varkhan',
        sub: 'Aurevannis · Ashen E...',
        cardName: 'EMPEROR DARIUS VARKHAN',
        subtitle: 'Ashen Empire · Sovereign of Aurevannis',
        quote: '“Order is forged in ash and ledger-iron, never in hesitation.”',
        status: 'Emperor of the Ashen Empire · Sovereign of Aurevannis',
        forces: '46,000 Standing Imperial Legion · Siege Foundry Cohorts',
        territory: 'Aurevannis Metropolis · Quillspire Registry & Southern Roads',
        base: 'Aurevannis Imperial Seat, Ashen Empire',
        event: 'Continental Expansion & Steel Ledger · Seven-Empire Reckoning.'
      }
    };

    const syncSelectedSovereignCard = (charObj) => {
      const meta = shortStartMeta[charObj?.id] || shortStartMeta.eldar_garamov;
      const setTxt = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      const portraitEl = document.getElementById('sovCardPortrait');
      if (portraitEl) {
        portraitEl.src = formatArtUrl(charObj?.art || ART_ASSETS.characters.eldar);
        portraitEl.alt = charObj?.name || 'Eldar Garamov';
      }
      setTxt('sovCardName', meta.cardName || charObj?.name?.toUpperCase() || 'ELDAR GARAMOV');
      setTxt('sovCardSubtitle', meta.subtitle || '');
      setTxt('sovCardQuote', meta.quote || '');
      setTxt('sovCardStatus', meta.status || charObj?.title || '');
      setTxt('sovCardForces', meta.forces || '');
      setTxt('sovCardTerritory', meta.territory || '');
      setTxt('sovCardBase', meta.base || '');
      setTxt('sovCardEvent', meta.event || '');
    };

    const renderRulers = () => {
      grid.innerHTML = playable.map(c => {
        const meta = shortStartMeta[c.id] || { name: c.name, sub: c.title.split('·')[0].trim() };
        const isActive = this.selectedStartChar === c.id;
        return `
        <button type="button" class="ruler-choice artisan-ruler-card ${isActive ? 'active' : ''}" data-start-char="${c.id}">
          <div class="artisan-ruler-portrait-wrap">
            <img src="${formatArtUrl(c.art || ART_ASSETS.characters.eldar)}" alt="${c.name}" referrerPolicy="no-referrer">
            ${isActive ? '<span class="artisan-ruler-active-ribbon">ACTIVE</span>' : ''}
          </div>
          <div class="artisan-ruler-meta">
            <strong>${meta.name}</strong>
            <small>${meta.sub}</small>
          </div>
        </button>
      `;
      }).join('');
      const chosen = playable.find(c => c.id === this.selectedStartChar) || playable[0];
      summaryEl.textContent = chosen.startSummary;
      syncSelectedSovereignCard(chosen);
    };

    renderRulers();

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-start-char]');
      if (!btn) return;
      audio.playClick();
      this.selectedStartChar = btn.dataset.startChar;
      renderRulers();
    });

    document.getElementById('toneSelector').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tone]');
      if (!btn) return;
      audio.playClick();
      this.selectedToneMode = btn.dataset.tone;
      document.querySelectorAll('#toneSelector .tone-btn').forEach(b => b.classList.toggle('active', b === btn));
    });

    const syncTitleAudioChip = () => {
      const btn = document.getElementById('titleAudioToggleBtn');
      if (!btn) return;
      btn.textContent = audio.muted ? 'AUDIO: OFF' : 'AUDIO: ON';
      btn.setAttribute('aria-pressed', audio.muted ? 'false' : 'true');
      const hudMute = document.getElementById('btnMuteAudio');
      if (hudMute) {
        hudMute.textContent = audio.muted ? 'Muted' : 'Audio';
        hudMute.classList.toggle('active', audio.muted);
      }
    };
    syncTitleAudioChip();

    document.getElementById('titleAudioToggleBtn')?.addEventListener('click', () => {
      const muted = audio.toggleMute();
      if (muted) {
        voiceNarrator.stop();
        if (audio.isSoundscapeActive()) {
          audio.stopSoundscape();
          this._syncSoundscapeHUD?.();
        }
      } else {
        audio.playClick();
      }
      syncTitleAudioChip();
    });

    document.getElementById('titleSettingsBtn')?.addEventListener('click', () => {
      audio.playClick();
      this.openAISettingsModal();
    });

    document.getElementById('titleVersionBtn')?.addEventListener('click', () => {
      audio.playClick();
      this.showFeedback('The Black Warrant v1.0.4 "VALEDORN" · Pure-2D Canvas2D · 1,019 Story Cards · 1,080 Navigable Locations (24,000 Spatial Records).');
    });

    document.getElementById('startCampaignBtn').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.startCampaign();
    });

    document.getElementById('launchCampaignBtn')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.startCampaign();
    });

    document.getElementById('customRulesBtn')?.addEventListener('click', () => {
      audio.playClick();
      this.openAISettingsModal();
    });

    document.getElementById('continueSaveBtn').addEventListener('click', async (e) => {
      e.currentTarget.blur();
      let rec = await loadGameSlot('autosave');
      if (!rec && this.saveListCache[0]?.slotId) {
        rec = await loadGameSlot(this.saveListCache[0].slotId);
      }
      if (!rec) {
        this.showFeedback('No saved chronicle found yet. Starting new Day 1 campaign.');
        this.startCampaign();
        return;
      }
      if (!rec.ok || !rec.data) {
        this.showFeedback(rec.error || 'Saved chronicle appears corrupted and could not be loaded.');
        return;
      }
      this.startCampaign();
      this.sim.importSnapshot(rec.data);
      this.mapRenderer?.invalidateChunks?.();
      this.mapRenderer?.terrainBaker?.invalidateChunks?.();
      this.refreshHUD(DIRTY_ALL);
      if (this.activeDrawerId) this.renderDrawer();
      this.markMapDirty();
      this.showFeedback(`Loaded chronicle: ${rec.label || rec.slotId}`);
    });

    const titleBookBtn = document.getElementById('openTitleBookBtn');
    if (titleBookBtn) {
      titleBookBtn.addEventListener('click', () => {
        audio.playClick();
        this.openChronicleBookModal({ tab: 'novel', chapterNum: 1 });
      });
    }
  }

  startCampaign() {
    audio.playSealStamp();
    const rawSeed = document.getElementById('titleSeedInput')?.value || 'BW-424242';
    const seed = parseCampaignSeedCode(rawSeed);
    const ruleset = {
      harshWinter: Boolean(document.getElementById('titleHarshWinterChk')?.checked),
      ironmanSingleSlot: Boolean(document.getElementById('titleIronmanChk')?.checked)
    };
    this.sim = new GameSimulation({
      seed,
      startCharacterId: this.selectedStartChar,
      toneMode: this.selectedToneMode,
      ruleset
    });
    this.roleplay = new RoleplayEngine(this.sim);
    this.mapRenderer.sim = this.sim;

    const startNode = this.sim.graph.getNode(this.sim.state.logistics.playerParty.locationId);
    const viewW = this.canvas?.clientWidth || window.innerWidth;
    if (viewW <= 768) {
      this.mapRenderer.fitEntireWorld(false);
    } else if (startNode) {
      this.mapRenderer.fitEntireWorld(false);
      this.mapRenderer.centerOn(startNode.x, startNode.y, Math.max(this.mapRenderer.fitScale * 1.45, 0.24), true);
      this.mapRenderer.selectedSettlementId = startNode.id;
    }

    this.bindSimEvents();

    document.body.dataset.state = 'playing';
    document.body.dataset.view = 'atlas';
    this.activeViewMode = 'atlas';
    this.atlasCameraSnapshot = null;
    this.sovereignSeatTab = 'lords_hall';
    this.destroyL5Grounds();
    const seatViewEl = document.getElementById('sovereignSeatView');
    if (seatViewEl) {
      seatViewEl.hidden = true;
      seatViewEl.innerHTML = '';
    }
    this.syncSeatToggleButton();
    this.togglePauseModal(false);
    const fbEl = document.getElementById('feedbackBanner');
    if (fbEl) fbEl.classList.remove('show');
    clearTimeout(this.feedbackTimer);
    this.activeDrawerId = null;
    this._returnToSettlement = null;
    this._seenSealEventIds = null;
    const sealEl = document.getElementById('sealReceiptToast');
    if (sealEl) sealEl.hidden = true;
    this.closeDrawer();
    this.closeModal();
    this.mapWarmupUntil = performance.now() + 900;
    this.markMapDirty();
    audio.ensureCampaignSoundtrack({ characterId: this.selectedStartChar, locationId: this.sim.state.logistics.playerParty.locationId });
    if (audio.atmosphereEnabled) {
      audio.startAmbience(audio.resolveBiomeAmbience({
        locationId: this.sim.state.logistics.playerParty.locationId,
        polityId: startNode?.polityId || 'garamov_domain',
        season: this.sim.state.weather?.season,
        isWinter: Boolean(this.sim.state.weather?.isWinter)
      }));
    }
    this.refreshHUD();
    this.syncZoomTierButtons(true);
    this.renderTutorial();
  }

  focusSettlementById(rawId) {
    const clean = String(rawId || '').trim();
    if (!clean || !this.sim?.graph) return null;
    const normalized = clean.toLowerCase().replace(/[\s-]+/g, '_');
    const resolvedId = resolveLocationId(normalized);
    let node = this.sim.graph.getNode(resolvedId) || this.sim.graph.getNode(clean) || this.sim.graph.getNode(normalized);
    if (!node && Array.isArray(this.sim.graph.nodes)) {
      node = this.sim.graph.nodes.find(n =>
        String(n.id || '').toLowerCase() === normalized ||
        String(n.name || '').toLowerCase() === clean.toLowerCase()
      ) || null;
    }
    if (!node) return null;
    const targetScale = Math.max(this.mapRenderer.fitScale * 2.2, 0.42);
    this.mapRenderer.centerOn(node.x, node.y, targetScale, true);
    this.mapRenderer.selectedSettlementId = node.id;
    this.selectedLocationDossierId = node.id;
    this.selectedWildernessLocId = null;
    this.markMapDirty();
    this.refreshOutlinerOnly(false, false);
    this.showFeedback(`Focused on ${node.name} (${node.kind || node.region || 'Canonical Seat'}).`);
    return node;
  }

  bindSimEvents() {
    this.sim.subscribe((type, payload, _state, dirtyMask = DIRTY_ALL) => {
      if (type !== 'tick' || (dirtyMask & DIRTY_MAP)) {
        this.markMapDirty();
      }
      if (type === 'feedback') this.showFeedback(payload.message);
      if (type === 'alert') {
        audio.playWarHorn();
        this.showFeedback(payload.title);
      }
      if (type === 'dilemma' && payload) {
        audio.playSealStamp();
        audio.requestContextualMusic({ eventId: 'dilemma' });
        this.openDilemmaModal(payload);
      }
      if (type === 'endingUnlocked' && payload) {
        audio.playSealStamp();
        this.sim.state.meta.paused = true;
        this.openCampaignEndingModal(payload);
      }
      if (type === 'frontierInterception' && payload) {
        audio.playWarHorn();
        this.sim.state.meta.paused = true;
        this.openFrontierInterceptionModal(payload);
      }
      if (type === 'launchFrontierBattle' && payload) {
        this.openBattleTable(payload.scenarioId || 'frostgate_ambush', payload.locationId || 'frostgate', payload);
      }
      if (type === 'stateChanged' || type === 'tick') {
        this.refreshHUD(dirtyMask || DIRTY_ALL);
        this.checkTerritorialSealReceipts();
      }
    });
  }

  markMapDirty() {
    this.mapDirty = true;
  }

  isModalCoveringMap() {
    const modalBackdrop = document.getElementById('modalBackdrop');
    const pauseModal = document.getElementById('pauseModal');
    const battleBackdrop = document.getElementById('battleModalBackdrop');
    return Boolean(
      this.activeSettlement ||
      this.activeParley ||
      this.activeBattle ||
      (modalBackdrop && modalBackdrop.classList.contains('open')) ||
      (pauseModal && pauseModal.classList.contains('open')) ||
      (battleBackdrop && battleBackdrop.classList.contains('open'))
    );
  }

  initStaticChrome() {
    // Left 12 Paradox Statecraft Rail with tooltips & live badges
    const rail = document.getElementById('leftStatecraftRail');
    rail.innerHTML = renderLeftRailHTML(this.sim, this.activeDrawerId);

    // Bottom Bannerlord RPG Command Dock
    const dock = document.getElementById('bottomRpgDock');
    dock.innerHTML = BOTTOM_DOCK.map(b => {
      const lbl = t(b.i18nKey || `ui.dock.${b.id}`, null, b.label);
      return `
      <button type="button" class="dock-btn" data-dock="${b.id}" aria-label="${lbl}">
        <kbd>${b.key}</kbd><span>${lbl}</span>
      </button>
    `;
    }).join('');

    // Map lenses
    document.getElementById('mapLensGrid').innerHTML = renderMapLensesHTML(this.mapRenderer.lens);
    this.syncMapLegendUI(this.mapRenderer.lens);

    // Topbar clock & speed buttons
    document.getElementById('btnPauseClock').addEventListener('click', (e) => { e.currentTarget.blur(); this.toggleClockPause(); });
    document.querySelectorAll('[data-speed]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.setClockSpeed(Number(btn.dataset.speed));
      });
    });

    document.getElementById('btnAISettings')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      audio.playClick();
      this.openAISettingsModal();
    });

    const syncVoiceHUD = (st = voiceNarrator.getPlaybackState()) => {
      const autoBtn = document.getElementById('btnAutoVoice');
      if (autoBtn) {
        autoBtn.textContent = 'Voice';
        autoBtn.setAttribute('aria-pressed', st.autoVoice ? 'true' : 'false');
        autoBtn.title = `Auto-Voice Neural Narration (${st.autoVoice ? 'ON' : 'OFF'})`;
        autoBtn.classList.toggle('voice-on', st.autoVoice);
      }
      const bar = document.getElementById('voicePlayerBar');
      const lbl = document.getElementById('voicePlayerLabel');
      const pauseBtn = document.getElementById('btnVoicePause');
      if (bar && lbl) {
        bar.classList.toggle('show', Boolean(st.isSpeaking));
        const actor = st.activeVoice ? ` · ${st.activeVoice}` : '';
        const prov = st.activeProvider ? ` (${st.activeProvider.replace('_tts', '').toUpperCase()})` : '';
        lbl.textContent = st.isPaused ? `Paused · ${st.activeLabel}` : `${st.activeLabel || 'Speaking…'}${actor}${prov}`;
      }
      if (pauseBtn) pauseBtn.textContent = st.isPaused ? 'Resume' : 'Pause';
    };
    voiceNarrator.subscribe(syncVoiceHUD);
    voiceNarrator.probeTtsStatus().then(() => syncVoiceHUD()).catch(() => {});
    syncVoiceHUD();

    document.getElementById('btnAutoVoice')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      audio.playClick();
      const on = voiceNarrator.toggleAutoVoice();
      this.showFeedback(`Auto-Voice Narration: ${on ? 'ON' : 'OFF'}`);
    });
    document.getElementById('btnVoicePause')?.addEventListener('click', () => {
      const st = voiceNarrator.getPlaybackState();
      if (st.isPaused) voiceNarrator.resume();
      else voiceNarrator.pause();
    });
    document.getElementById('btnVoiceSkip')?.addEventListener('click', () => voiceNarrator.skip());
    document.getElementById('btnVoiceStop')?.addEventListener('click', () => voiceNarrator.stop());

    const syncSoundscapeHUD = () => {
      const btn = document.getElementById('btnSoundscape');
      if (!btn) return;
      const on = audio.isSoundscapeActive();
      const meta = audio.getSoundscapePresetMeta ? audio.getSoundscapePresetMeta() : { label: 'Wind & Lute', shortLabel: 'Lute' };
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.classList.toggle('active', on);
      btn.textContent = `♪ ${meta.shortLabel || 'Lute'}`;
      btn.title = `Toggle procedural ${meta.label} soundscape (${on ? 'ON' : 'OFF'})`;
    };
    this._syncSoundscapeHUD = syncSoundscapeHUD;
    document.getElementById('btnSoundscape')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const on = audio.toggleSoundscape();
      syncSoundscapeHUD();
      const muteBtn = document.getElementById('btnMuteAudio');
      if (muteBtn && !audio.muted) {
        muteBtn.textContent = 'Audio';
        muteBtn.classList.remove('active');
      }
      const meta = audio.getSoundscapePresetMeta ? audio.getSoundscapePresetMeta() : { label: 'Wind & Lute' };
      this.showFeedback(`Medieval Soundscape (${meta.label}): ${on ? 'ON' : 'OFF'}`);
    });
    syncSoundscapeHUD();

    document.getElementById('btnAudioMixer')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      audio.playClick();
      this.openAudioMixerModal();
    });

    document.getElementById('btnMuteAudio').addEventListener('click', (e) => {
      e.currentTarget.blur();
      const muted = audio.toggleMute();
      if (muted) {
        voiceNarrator.stop();
        if (audio.isSoundscapeActive()) {
          audio.stopSoundscape();
          syncSoundscapeHUD();
        }
      }
      e.currentTarget.textContent = muted ? 'Muted' : 'Audio';
      e.currentTarget.classList.toggle('active', muted);
    });

    document.getElementById('btnQuickSave')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      audio.playClick();
      this.quickSave();
    });

    document.getElementById('btnQuickLoad')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      audio.playClick();
      this.quickLoad();
    });

    document.getElementById('btnMenuPause').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.togglePauseModal();
    });

    document.getElementById('btnCenterCapital').addEventListener('click', (e) => {
      e.currentTarget.blur();
      const node = this.sim.graph.getNode(this.sim.state.logistics.playerParty.locationId || 'blackthorne_keep');
      if (node) {
        this.mapRenderer.centerOn(node.x, node.y, 1.45);
        this.openSettlementHub(node);
      }
    });

    document.getElementById('closeDrawerBtn').addEventListener('click', () => this.closeDrawer());

    // Outliner collapse, mobile sheet & search & war-room pen & PNG snapshot
    document.getElementById('toggleOutlinerBtn').addEventListener('click', () => {
      document.getElementById('rightOutliner').classList.toggle('collapsed');
    });
    document.getElementById('btnCommandPalette')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      audio.playClick();
      this.commandPalette.open('');
    });
    document.getElementById('btnMobileAtlas')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      audio.playClick();
      document.getElementById('rightOutliner')?.classList.toggle('mobile-open');
    });
    document.getElementById('closeMobileAtlasBtn')?.addEventListener('click', () => {
      audio.playClick();
      document.getElementById('rightOutliner')?.classList.remove('mobile-open');
    });

    document.getElementById('mapSearchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = document.getElementById('mapSearchInput').value.trim();
      const q = raw.toLowerCase();
      if (!q) return;
      const aliasId = resolveLocationId(q.replace(/[\s-]+/g, '_'));
      const allNodes = this.sim?.graph?.nodes ? Array.from(this.sim.graph.nodes.values()) : CANON_SETTLEMENTS;
      const found = CANON_SETTLEMENTS.find(s => s.id === q || s.id === aliasId)
        || CANON_SETTLEMENTS.find(s => s.name.toLowerCase() === q)
        || allNodes.find(s => s.id === q || s.name.toLowerCase() === q)
        || CANON_SETTLEMENTS.find(s => {
          const liveOwner = selectTerritorialStatus(this.sim?.state, s.id, this.sim?.graph)?.legalOwnerId || s.polityId;
          return s.name.toLowerCase().includes(q) ||
            (s.plateTitle || '').toLowerCase().includes(q) ||
            (s.subtitle || '').toLowerCase().includes(q) ||
            (s.region || '').toLowerCase().includes(q) ||
            liveOwner.toLowerCase().includes(q);
        })
        || allNodes.find(s =>
          s.name.toLowerCase().includes(q) ||
          (s.regionName || s.region || '').toLowerCase().includes(q) ||
          (s.countyName || '').toLowerCase().includes(q)
        );
      if (found) {
        this.focusLocationOnAtlas(found.id, { openLocationDossier: true });
        this.updateHoverReadout(found, -1);
      } else {
        const reg = this.world?.regions?.find(r => r.name.toLowerCase().includes(q));
        if (reg) {
          this.mapRenderer.centerOn(reg.centroidX, reg.centroidY, Math.max(this.mapRenderer.scale, 0.55), true);
          this.markMapDirty();
          this.showFeedback(`Centered Atlas on Region: ${reg.name}.`);
        } else {
          this.showFeedback(`No navigable location or region matched "${raw}".`);
        }
      }
    });

    document.getElementById('btnWarRoomPen').addEventListener('click', (e) => {
      this.mapRenderer.penActive = !this.mapRenderer.penActive;
      e.currentTarget.classList.toggle('gold', this.mapRenderer.penActive);
      this.canvas.classList.toggle('pen-mode', this.mapRenderer.penActive);
      this.showFeedback(this.mapRenderer.penActive ? 'War-Room Battle Plan Pen active — drag on map to sketch arrows.' : 'War-Room Pen turned off.');
    });

    document.getElementById('btnClearPen').addEventListener('click', () => {
      this.mapRenderer.penStrokes = [];
      this.showFeedback('War-Room battle sketches cleared.');
    });

    document.getElementById('btnPngExport').addEventListener('click', () => {
      this.mapRenderer.exportPngSnapshot();
      this.showFeedback('Exported Border-Gore PNG map snapshot.');
    });

    // Responsive Fit-to-World, 4-Tier Zoom Pills & Survey Overlay
    document.getElementById('btnFitWorld')?.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.mapRenderer.fitEntireWorld(true);
      this.markMapDirty();
      this.syncZoomTierButtons();
    });

    document.querySelectorAll('[data-zoom-tier]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.mapRenderer.setZoomTier(Number(btn.dataset.zoomTier));
        this.markMapDirty();
        this.syncZoomTierButtons();
      });
    });

    document.getElementById('btnSurveyOverlay')?.addEventListener('click', (e) => {
      this.mapRenderer.showSurveyOverlay = !this.mapRenderer.showSurveyOverlay;
      e.currentTarget.classList.toggle('active', this.mapRenderer.showSurveyOverlay);
      this.markMapDirty();
      this.showFeedback(this.mapRenderer.showSurveyOverlay ? '565 km Garamov Survey overlay enabled.' : 'Survey overlay hidden.');
    });

    const minimap = document.getElementById('minimapCanvas');
    if (minimap) {
      let miniDragging = false;
      const jumpMinimap = (ev) => {
        const r = minimap.getBoundingClientRect();
        const wx = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * WORLD_WIDTH;
        const wy = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)) * WORLD_HEIGHT;
        this.mapRenderer.centerOn(wx, wy);
        this.markMapDirty();
      };
      minimap.addEventListener('pointerdown', (ev) => { miniDragging = true; jumpMinimap(ev); });
      window.addEventListener('pointermove', (ev) => { if (miniDragging) jumpMinimap(ev); });
      window.addEventListener('pointerup', () => { miniDragging = false; });
    }

    const syncHudOffsets = () => {
      const crown = document.querySelector('.artisan-crown-banner');
      const topbar = document.querySelector('.hud-topbar');
      const crownH = crown && getComputedStyle(crown).display !== 'none' ? Math.round(crown.getBoundingClientRect().height) : 0;
      const topbarH = topbar ? Math.round(topbar.getBoundingClientRect().height) : 52;
      document.documentElement.style.setProperty('--hud-crown-h', `${crownH}px`);
      document.documentElement.style.setProperty('--hud-topbar-h', `${Math.max(44, topbarH)}px`);
      document.documentElement.style.setProperty('--hud-top-offset', `${crownH + Math.max(44, topbarH)}px`);
    };
    this._syncHudOffsets = syncHudOffsets;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => syncHudOffsets());
      const topbarEl = document.querySelector('.hud-topbar');
      const crownEl = document.querySelector('.artisan-crown-banner');
      if (topbarEl) ro.observe(topbarEl);
      if (crownEl) ro.observe(crownEl);
    }
    requestAnimationFrame(syncHudOffsets);

    window.addEventListener('resize', () => {
      syncHudOffsets();
      if (window.innerWidth > 960) {
        document.getElementById('rightOutliner')?.classList.remove('mobile-open');
      }
      const rect = this.canvas?.getBoundingClientRect?.();
      if (rect && rect.width > 0 && rect.height > 0) {
        this.mapRenderer.updateResponsiveLimits(rect.width, rect.height);
      }
      this.markMapDirty();
      this.battleDirty = true;
    });

    // Pause Modal actions
    document.getElementById('btnResumeGame').addEventListener('click', () => this.togglePauseModal(false));
    document.getElementById('btnExportTelemetry')?.addEventListener('click', () => this.exportPlaytestTelemetry());
    const gfxSel = document.getElementById('selectGraphicsProfile');
    if (gfxSel) {
      gfxSel.value = this.graphicsProfile || 'balanced';
      gfxSel.addEventListener('change', () => this.setGraphicsProfile(gfxSel.value));
    }
    const locSel = document.getElementById('selectUiLocale');
    if (locSel) {
      locSel.value = getLocale();
      locSel.addEventListener('change', () => this.setInterfaceLocale(locSel.value));
    }
    document.getElementById('btnRestartGame').addEventListener('click', (e) => {
      if (!this.confirmDestructiveAction(e.currentTarget, 'restart-day1', 'Click Restart Day 1 again within 5s to discard unsaved progress and reset to Dawn Watch.')) {
        return;
      }
      this.startCampaign();
    });
    document.getElementById('btnReturnTitle').addEventListener('click', (e) => {
      if (!this.confirmDestructiveAction(e.currentTarget, 'return-title', 'Click Return to Title again within 5s to leave the active campaign (use Save first if needed).')) {
        return;
      }
      if (this.sim?.state?.meta) this.sim.state.meta.paused = true;
      this.destroySeatDiorama3D?.();
      this.destroyL5Grounds();
      this.activeViewMode = 'atlas';
      document.body.dataset.view = 'atlas';
      const seatViewEl = document.getElementById('sovereignSeatView');
      if (seatViewEl) seatViewEl.hidden = true;
      this.togglePauseModal(false);
      this.closeModal();
      this.closeDrawer();
      document.body.dataset.state = 'title';
    });
  }

  bindMapInteractions() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (document.body.dataset.state !== 'playing') return;
      this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._activePointers.size === 2) {
        clearTimeout(this._longPressTimer);
        this.dragState = null;
        const pts = Array.from(this._activePointers.values());
        this._pinchPrevDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        return;
      }
      const worldPt = this.mapRenderer.screenToWorld(e.clientX, e.clientY);
      if (this.mapRenderer.penActive) {
        this.mapRenderer.activeStroke = [worldPt];
        this.mapRenderer.penStrokes.push(this.mapRenderer.activeStroke);
        return;
      }
      if (e.pointerType === 'touch') {
        clearTimeout(this._longPressTimer);
        this._longPressTimer = setTimeout(() => {
          if (this.dragState && !this.dragState.moved) {
            const pt = this.mapRenderer.screenToWorld(e.clientX, e.clientY);
            const nearSet = this.mapRenderer.findSettlementNear(pt.x, pt.y);
            if (nearSet) {
              this.updateHoverReadout(nearSet, -1, e.clientX, e.clientY);
              this.showFeedback(`Inspecting ${nearSet.name} — tap again to enter seat.`);
            }
          }
        }, 450);
      }
      this.dragState = {
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: false
      };
    });

    window.addEventListener('pointermove', (e) => {
      if (document.body.dataset.state !== 'playing') return;
      if (this._activePointers.has(e.pointerId)) {
        this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (this._activePointers.size === 2 && this._pinchPrevDist) {
        const pts = Array.from(this._activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        if (dist > 10 && this._pinchPrevDist > 10 && typeof this.mapRenderer.zoomAt === 'function') {
          const factor = Math.max(0.85, Math.min(1.18, dist / this._pinchPrevDist));
          this.mapRenderer.zoomAt(factor, midX, midY);
          this.markMapDirty();
        }
        this._pinchPrevDist = dist;
        return;
      }
      if (this.mapRenderer.activeStroke) {
        const pt = this.mapRenderer.screenToWorld(e.clientX, e.clientY);
        this.mapRenderer.activeStroke.push(pt);
        return;
      }
      if (this.dragState) {
        const dx = e.clientX - this.dragState.lastX;
        const dy = e.clientY - this.dragState.lastY;
        if (Math.hypot(e.clientX - this.dragState.startX, e.clientY - this.dragState.startY) > 5) {
          this.dragState.moved = true;
          clearTimeout(this._longPressTimer);
        }
        this.mapRenderer.panBy(dx, dy);
        this.dragState.lastX = e.clientX;
        this.dragState.lastY = e.clientY;
        return;
      }

      // O(1) Hover Location Lookup across 24,000 locations!
      if (e.target === this.canvas) {
        const pt = this.mapRenderer.screenToWorld(e.clientX, e.clientY);
        const deepReachHit = this.mapRenderer.findDeepReachNear(pt.x, pt.y);
        const prevDeepReach = this.mapRenderer.hoveredDeepReach;
        this.mapRenderer.hoveredDeepReach = Boolean(deepReachHit);
        const nearSet = deepReachHit ? null : this.mapRenderer.findSettlementNear(pt.x, pt.y);
        const prevHoveredSet = this.mapRenderer.hoveredSettlementId;
        this.mapRenderer.hoveredSettlementId = nearSet ? nearSet.id : null;
        const locId = this.mapRenderer.lookupLocationIdO1(pt.x, pt.y);
        if (
          this.mapRenderer.hoveredSettlementId !== prevHoveredSet ||
          prevDeepReach !== this.mapRenderer.hoveredDeepReach ||
          this.mapRenderer.hoveredLocId !== locId
        ) {
          this.markMapDirty();
        }
        this.mapRenderer.hoveredLocId = locId;
        if (deepReachHit) {
          this.hideMapTooltip();
          this.setHoveredRoutePreview(null);
          const readout = document.getElementById('hoverLocationCard');
          if (readout) {
            readout.innerHTML = '<div class="hover-readout-flex"><div><strong>The Deep Reach</strong><span style="color:var(--ink-muted)">Subsurface network · Click to enter gameplay</span></div></div>';
          }
        } else {
          this.updateHoverReadout(nearSet, locId, e.clientX, e.clientY);
        }
      } else {
        this.hideMapTooltip();
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.mapRenderer.hoveredDeepReach = false;
      this.mapRenderer.hoveredSettlementId = null;
      this.mapRenderer.hoveredLocId = -1;
      this.markMapDirty();
      this.hideMapTooltip();
    });

    window.addEventListener('pointerup', (e) => {
      clearTimeout(this._longPressTimer);
      this._activePointers.delete(e.pointerId);
      if (this._activePointers.size < 2) this._pinchPrevDist = null;
      if (this.mapRenderer.activeStroke) {
        this.mapRenderer.activeStroke = null;
        this.markMapDirty();
        return;
      }
      if (!this.dragState) return;
      const wasClick = !this.dragState.moved;
      this.dragState = null;
      this.markMapDirty();

      if (wasClick && e.target === this.canvas) {
        const pt = this.mapRenderer.screenToWorld(e.clientX, e.clientY);
        const deepReachHit = this.mapRenderer.findDeepReachNear(pt.x, pt.y);
        if (deepReachHit) {
          audio.playClick();
          this.mapRenderer.selectedDeepReach = true;
          this.mapRenderer.hoveredDeepReach = false;
          this.mapRenderer.selectedSettlementId = null;
          this.selectedWildernessLocId = null;
          this.hideMapTooltip();
          this.openDrawer('underworld');
          this.showFeedback('Opened The Deep Reach — subsurface operations; no surface settlement, entrance, or march route has been added.');
          return;
        }
        this.mapRenderer.selectedDeepReach = false;
        const set = this.mapRenderer.findSettlementNear(pt.x, pt.y);
        if (set) {
          audio.playClick();
          this.selectedWildernessLocId = null;
          this.mapRenderer.selectedSettlementId = set.id;
          this.selectedLocationDossierId = set.id;
          if (this.mapRenderer.lens === 'diplomacy') {
            const terr = selectTerritorialStatus(this.sim.state, set.id, this.sim.graph);
            const clickedPol = terr?.legalOwnerId || set.polityId || 'garamov_domain';
            if (this.mapRenderer.selectedDiplomacyPolityId !== clickedPol) {
              this.mapRenderer.selectedDiplomacyPolityId = clickedPol;
              this.syncMapLegendUI('diplomacy');
              this.markMapDirty();
            }
          }
          const outliner = document.getElementById('rightOutliner');
          if (outliner && outliner.classList.contains('collapsed')) {
            outliner.classList.remove('collapsed');
          }
          this.refreshOutlinerOnly();
          if (set.isCanonical !== false) {
            this.openSettlementHub(set);
          } else {
            this.showFeedback(`Inspected generated site: ${set.name} (${set.kind}).`);
          }
        } else {
          const pickedLocId = this.mapRenderer.lookupLocationIdO1(pt.x, pt.y);
          const locId = pickedLocId >= 0 ? pickedLocId : this.world.findNearestLocation(pt.x, pt.y);
          if (locId >= 0) {
            audio.playClick();
            this.selectedWildernessLocId = locId;
            this.mapRenderer.selectedSettlementId = null;
            if (this.mapRenderer.lens === 'diplomacy' && this.mapRenderer.terrainBaker) {
              const dyn = this.mapRenderer.terrainBaker.resolveDynamicPolityForLoc(locId, this.sim);
              const polObj = POLITIES[dyn?.ownerIdx ?? 0];
              if (polObj && this.mapRenderer.selectedDiplomacyPolityId !== polObj.id) {
                this.mapRenderer.selectedDiplomacyPolityId = polObj.id;
                this.syncMapLegendUI('diplomacy');
                this.markMapDirty();
              }
            }
            const outliner = document.getElementById('rightOutliner');
            if (outliner && outliner.classList.contains('collapsed')) {
              outliner.classList.remove('collapsed');
            }
            this.updateHoverReadout(null, locId);
            this.refreshOutlinerOnly();
          }
        }
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.hideMapTooltip();
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      this.mapRenderer.smoothZoomAt(factor, e.clientX, e.clientY);
      this.markMapDirty();
      this.syncZoomTierButtons();
    }, { passive: false });

    // Mobile Two-Finger Pinch-to-Zoom
    let pinchDist = null;
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    }, { passive: true });
    this.canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchDist) {
        e.preventDefault();
        const nextDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const factor = Math.max(0.85, Math.min(1.18, nextDist / pinchDist));
        const cx = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        const cy = (e.touches[0].clientY + e.touches[1].clientY) * 0.5;
        this.mapRenderer.zoomAt(factor, cx, cy);
        this.markMapDirty();
        pinchDist = nextDist;
        this.syncZoomTierButtons();
      }
    }, { passive: false });
    this.canvas.addEventListener('touchend', () => { pinchDist = null; }, { passive: true });
  }

  syncZoomTierButtons(force = false) {
    const zt = this.mapRenderer.getZoomTier();
    const scaleStr = this.mapRenderer.scale.toFixed(2);
    const cardCount = ((storyCardBridge.coreCount || 10) + (storyCardBridge.extendedCount || 1000)).toLocaleString('en-US');
    const syncKey = `${zt.tier}:${scaleStr}:${cardCount}`;
    if (!force && this._lastZoomSyncKey === syncKey) return;
    this._lastZoomSyncKey = syncKey;

    if (this._lastSyncedZoomTier !== zt.tier || force) {
      this._lastSyncedZoomTier = zt.tier;
      document.querySelectorAll('[data-zoom-tier]').forEach(btn => {
        btn.classList.toggle('active', Number(btn.dataset.zoomTier) === zt.tier);
      });
      const lbl = document.getElementById('minimapTierLabel');
      if (lbl && lbl.textContent !== zt.name) lbl.textContent = zt.name;
    }
    const zoomCard = document.querySelector('[data-testid="outliner-zoom-readout"]');
    if (zoomCard) {
      const strong = zoomCard.querySelector('strong');
      const small = zoomCard.querySelector('small');
      if (strong && strong.textContent !== zt.name) strong.textContent = zt.name;
      const nextDetail = `Scale ${scaleStr}× · 1,080 navigable locations (24,000 records) · ${cardCount} cards`;
      if (small && small.textContent !== nextDetail) small.textContent = nextDetail;
    }
  }

  hideMapTooltip() {
    const tip = document.getElementById('mapHoverTooltip');
    if (tip) {
      tip.classList.remove('visible');
      tip.setAttribute('aria-hidden', 'true');
    }
  }

  getMemoizedRoutePreview(targetId) {
    if (!targetId) return null;
    const partyLoc = this.sim?.state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
    if (partyLoc === targetId) return null;
    const day = this.sim?.state?.meta?.totalDaysElapsed || 0;
    const season = this.sim?.state?.weather?.season || '';
    const permits = (this.sim?.state?.politics?.domainPermits || []).join(',');
    const terrRev = this.sim?.state?.livingRealm?.territorialRevision ?? 1;
    const warsCount = (this.sim?.state?.livingRealm?.activeWars || []).length;
    const key = `${partyLoc}->${targetId}:${day}:${season}:${permits}:tr${terrRev}:w${warsCount}`;
    if (this._routePreviewCache.has(key)) return this._routePreviewCache.get(key);
    const preview = computeHoveredRoutePreview(this.sim, targetId);
    if (this._routePreviewCache.size > 48) {
      const firstKey = this._routePreviewCache.keys().next().value;
      this._routePreviewCache.delete(firstKey);
    }
    this._routePreviewCache.set(key, preview);
    return preview;
  }

  setHoveredRoutePreview(preview) {
    const prevKey = this.mapRenderer.hoveredRoutePreview ? `${this.mapRenderer.hoveredRoutePreview.fromId}->${this.mapRenderer.hoveredRoutePreview.targetId}` : '';
    const nextKey = preview ? `${preview.fromId}->${preview.targetId}` : '';
    if (prevKey !== nextKey) {
      this.mapRenderer.hoveredRoutePreview = preview;
      this.markMapDirty();
    }
  }

  updateHoverReadout(settlement, locId, clientX = null, clientY = null) {
    const el = document.getElementById('hoverLocationCard');
    const tip = document.getElementById('mapHoverTooltip');
    const escAttr = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    if (settlement) {
      const route = !this.dragState ? this.getMemoizedRoutePreview(settlement.id) : null;
      this.setHoveredRoutePreview(route);
      const terr = this.sim?.state ? selectTerritorialStatus(this.sim.state, settlement.id, this.sim.graph) : null;
      const activeLens = this.mapRenderer?.lens || 'political';
      const tipModel = this.sim?.state
        ? buildTooltipDataForTarget(this.sim, {
            metric: 'map_holding',
            locationId: settlement.id,
            lens: activeLens,
            focalPolityId: this.mapRenderer?.selectedDiplomacyPolityId || 'garamov_domain'
          })
        : null;
      const lensHighlightRow = tipModel?.rows?.find(r => r.isLensHighlight) || null;
      const lensHighlightHtml = lensHighlightRow
        ? `<span class="mht-route ${lensHighlightRow.cls === 'warn' ? 'warn' : ''}" data-lens-row="${escAttr(activeLens)}"><strong>${escAttr(lensHighlightRow.label)}:</strong> ${escAttr(lensHighlightRow.value)}</span>`
        : '';
      const liveOwnerId = terr?.legalOwnerId || settlement.polityId || 'garamov_domain';
      const pol = POLITIES.find(p => p.id === liveOwnerId);
      const ownerName = terr?.legalOwnerName || pol?.name || liveOwnerId;
      const isCanon = settlement.isCanonical !== false;
      const artSrc = settlement.art ? formatArtUrl(settlement.art) : (isCanon && pol?.art ? formatArtUrl(pol.art) : '');
      const bannerSrc = `./assets/banners/thumb/${encodeURIComponent(liveOwnerId)}.webp`;
      const occBannerSrc = terr?.isOccupied && terr?.occupierId ? `./assets/banners/thumb/${encodeURIComponent(terr.occupierId)}.webp` : '';
      const tagLabel = isCanon ? '' : ' · Generated';
      const terrRaw = String(settlement.terrain || settlement.kind || '').toLowerCase();
      const hasWaterAngle = settlement.waterAngleDeg != null && Number.isFinite(Number(settlement.waterAngleDeg));
      const hydroTag = terrRaw.includes('river_port')
        ? 'River-Port Quay'
        : (terrRaw.includes('port') || terrRaw.includes('harbor') || terrRaw.includes('harbour') || terrRaw.includes('coastal') || hasWaterAngle)
          ? 'Coastal Harbor'
          : (terrRaw.includes('bridge') || terrRaw.includes('ford') || terrRaw.includes('crossing') || settlement.tier === 'crossing')
            ? 'River Crossing'
            : terrRaw.includes('pass')
              ? 'Alpine Pass'
              : (settlement.elevationM >= 1800 ? 'Highland Seat' : 'Inland Holding');
      const elevStr = settlement.elevationM != null ? ` · ${Math.round(settlement.elevationM)} m` : '';
      const statusPills = [
        terr?.underSiege ? `<span class="mht-badge warn">UNDER SIEGE (Day ${terr.activeSiege?.daysElapsed ?? 0})</span>` : '',
        terr?.isOccupied ? `<span class="mht-badge warn">OCCUPIED BY ${escAttr(terr.occupierName)}</span>` : ''
      ].filter(Boolean).join(' ');
      const garrisonRow = tipModel?.rows?.find(r => r.label === 'Garrison');
      const garrisonTxt = garrisonRow ? ` · Garrison ${garrisonRow.value}` : '';
      const disruptedRoute = (this.sim?.state?.livingRealm?.tradeRoutes || []).find(
        r => Array.isArray(r.nodes) && r.nodes.includes(settlement.id) && (r.status === 'blockaded' || r.status === 'disrupted')
      );
      const extraWarning = disruptedRoute
        ? `<span class="mht-route warn">Trade disrupted: ${escAttr(disruptedRoute.name || disruptedRoute.id)} (${escAttr(disruptedRoute.status)})</span>`
        : (this.sim?.state?.weather?.isWinter && (terrRaw.includes('pass') || (settlement.elevationM || 0) >= 1600)
          ? `<span class="mht-route warn">Winter snowfront: mountain march speed reduced</span>`
          : '');
      const readLine = `${settlement.name}, ${settlement.kind}, legal owner ${ownerName}${terr?.isOccupied ? `, currently occupied by ${terr.occupierName}` : ''}, population ${(settlement.population || 0).toLocaleString()}. ${settlement.description || ''}`;
      const routeNote = route
        ? `<span class="mht-route ${route.legalWarning || route.bridgeWarning ? 'warn' : ''}">March: ${route.totalKm} km · ~${route.estimatedDays}d · ${route.grainCostT}t grain${route.bridgeWarning ? ` · ${escAttr(route.bridgeWarning)}` : ''}${route.legalWarning ? ` · ${escAttr(route.legalWarning)}` : ''}</span>`
        : '';
      if (el) {
        el.innerHTML = `
          <div class="hover-readout-flex" data-legal-owner="${escAttr(liveOwnerId)}"${terr?.isOccupied ? ` data-occupier="${escAttr(terr.occupierId)}"` : ''}>
            ${artSrc ? `<img class="hover-readout-thumb" src="${escAttr(artSrc)}" alt="${escAttr(settlement.name)}" referrerPolicy="no-referrer">` : ''}
            <div style="flex:1;min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <strong>${escAttr(settlement.name)}</strong>
                <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${escAttr(settlement.name)}" data-read-text="${escAttr(readLine)}" title="Read location aloud">🔊</button>
              </div>
              <span style="color:var(--ink-muted)">${escAttr(pol?.shortName || ownerName)} · ${escAttr(hydroTag)}${tagLabel} · Pop ${(settlement.population || 0).toLocaleString()}${elevStr}</span>
              ${statusPills ? `<div style="margin-top:2px;display:flex;flex-wrap:wrap;gap:4px">${statusPills}</div>` : ''}
              ${lensHighlightHtml}
              ${routeNote}
              ${extraWarning}
            </div>
          </div>
        `;
      }
      if (tip && clientX != null && clientY != null && !this.dragState && !this.isModalCoveringMap()) {
        tip.innerHTML = `
          <div class="mht-row" data-legal-owner="${escAttr(liveOwnerId)}"${terr?.isOccupied ? ` data-occupier="${escAttr(terr.occupierId)}"` : ''}>
            <div style="display:flex;flex-direction:column;gap:2px;flex-shrink:0">
              <img class="mht-banner" src="${escAttr(bannerSrc)}" alt="${escAttr(ownerName)}" onerror="this.style.display='none'">
              ${occBannerSrc ? `<img class="mht-banner" style="width:18px;height:18px;border:1px solid #d94c4c" src="${escAttr(occBannerSrc)}" alt="${escAttr(terr.occupierName)}" onerror="this.style.display='none'">` : ''}
            </div>
            <div style="min-width:0">
              <strong>${escAttr(settlement.name)}</strong>
              <small>Legal Owner: ${escAttr(ownerName)} · ${escAttr(hydroTag)}</small>
              ${statusPills ? `<div style="margin:2px 0;display:flex;flex-wrap:wrap;gap:4px">${statusPills}</div>` : ''}
              <span class="mht-stats tabular">Pop ${(settlement.population || 0).toLocaleString()}${settlement.fortLevel ? ` · Fort Lvl ${settlement.fortLevel}` : ''}${escAttr(garrisonTxt)}${elevStr}</span>
              ${lensHighlightHtml}
              ${routeNote}
              ${extraWarning}
            </div>
          </div>
        `;
        const x = Math.min(window.innerWidth - 295, Math.max(66, clientX + 16));
        const y = Math.min(window.innerHeight - 148, Math.max(58, clientY + 14));
        tip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        tip.classList.add('visible');
        tip.setAttribute('aria-hidden', 'false');
      }
      return;
    }
    if (locId >= 0) {
      const info = this.world.describeLocation(locId);
      const route = (info?.isNavigable && info?.id && !this.dragState) ? this.getMemoizedRoutePreview(info.id) : null;
      this.setHoveredRoutePreview(route);
      if (info) {
        const dyn = this.mapRenderer?.terrainBaker?.resolveDynamicPolityForLoc?.(locId, this.sim) || null;
        const livePol = dyn ? POLITIES[dyn.ownerIdx] : null;
        const occPol = (dyn && dyn.occIdx >= 0 && dyn.occIdx !== dyn.ownerIdx) ? POLITIES[dyn.occIdx] : null;
        const liveOwnerId = livePol?.id || info.polityId || 'garamov_domain';
        const liveOwnerName = livePol?.name || info.polityName || liveOwnerId;
        const occNote = occPol ? ` · Occupied by ${occPol.name}` : '';
        const catTag = info.isNavigable ? (info.isCanonical ? 'Canon Seat' : 'Generated Site') : 'Wilderness';
        const readLine = `${info.name} in ${liveOwnerName}${occNote}. Terrain: ${info.terrain}.`;
        const routeNote = route
          ? `<span class="mht-route ${route.legalWarning || route.bridgeWarning ? 'warn' : ''}">March: ${route.totalKm} km · ~${route.estimatedDays}d · ${route.grainCostT}t grain</span>`
          : '';
        if (el) {
          el.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px" data-legal-owner="${escAttr(liveOwnerId)}">
              <strong>${escAttr(info.name)}</strong>
              <button type="button" class="rp-mini-btn" data-action="read-text" data-label="${escAttr(info.name)}" data-read-text="${escAttr(readLine)}" title="Read location aloud">🔊</button>
            </div>
            <span style="color:var(--ink-muted)">${escAttr(liveOwnerName)}${escAttr(occNote)} · ${escAttr(info.regionName || info.region)} · ${escAttr(info.terrain)} (${catTag})</span>
            ${routeNote}
          `;
        }
        if (tip && clientX != null && clientY != null && !this.dragState && !this.isModalCoveringMap() && info.terrain !== 'Coastal Sea') {
          const bannerSrc = `./assets/banners/thumb/${encodeURIComponent(liveOwnerId)}.webp`;
          tip.innerHTML = `
            <div class="mht-row" data-legal-owner="${escAttr(liveOwnerId)}">
              <img class="mht-banner" src="${escAttr(bannerSrc)}" alt="" onerror="this.style.display='none'">
              <div style="min-width:0">
                <strong>${escAttr(info.name)}</strong>
                <small>${escAttr(liveOwnerName)}${escAttr(occNote)} · ${escAttr(info.regionName || info.region)}</small>
                <span class="mht-stats">${escAttr(info.terrain)} · ${catTag}</span>
                ${routeNote}
              </div>
            </div>
          `;
          const x = Math.min(window.innerWidth - 285, Math.max(66, clientX + 16));
          const y = Math.min(window.innerHeight - 135, Math.max(58, clientY + 14));
          tip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          tip.classList.add('visible');
          tip.setAttribute('aria-hidden', 'false');
        } else {
          this.hideMapTooltip();
        }
      }
    } else {
      this.setHoveredRoutePreview(null);
      this.hideMapTooltip();
    }
  }

  bindGlobalDelegatedClicks() {
    document.addEventListener('click', async (e) => {
      const courtFilter = e.target.closest('[data-court-filter]');
      if (courtFilter) {
        const root = courtFilter.closest('[data-court-root]');
        if (root) {
          root.dataset.activeCourtFilter = courtFilter.dataset.courtFilter || 'all';
          updateCourtPresenceFilter(root);
          return;
        }
      }
      // Left rail drawer toggle
      const railBtn = e.target.closest('[data-drawer]');
      if (railBtn) {
        audio.playClick();
        const id = railBtn.dataset.drawer;
        if (this.activeDrawerId === id) this.closeDrawer();
        else this.openDrawer(id);
        return;
      }

      // Bottom RPG dock
      const dockBtn = e.target.closest('[data-dock]');
      if (dockBtn) {
        audio.playClick();
        const id = dockBtn.dataset.dock;
        if (id === 'camp') {
          this.sim.enqueueCommand({ type: 'MAKE_CAMP' });
        } else if (id === 'saves') {
          await this.quickSave();
          this.openDrawer('saves');
        } else if (this.activeDrawerId === id) {
          this.closeDrawer();
        } else {
          this.openDrawer(id);
        }
        return;
      }

      // Delegated UI actions
      const actEl = e.target.closest('[data-action]');
      if (!actEl) return;
      const action = actEl.dataset.action;

      if (action === 'blackfrost-order') {
        audio.playSealStamp();
        const result = this.sim.enqueueCommand({ type:'BLACKFROST_ORDER', order:actEl.dataset.order, roadId:actEl.dataset.roadId });
        if (result?.message) this.showFeedback(result.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
        return;
      }

      if (action === 'deep-reach-order') {
        audio.playSealStamp();
        const result = this.sim.enqueueCommand({ type: 'DEEP_REACH_ORDER', order: actEl.dataset.order });
        if (result?.message) this.showFeedback(result.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
        return;
      }

      if (action === 'read-dossier-manuscript') {
        audio.playClick();
        const sourcePath = String(actEl.dataset.path || '');
        const title = String(actEl.dataset.title || 'Archive Manuscript');
        const backdrop = document.getElementById('modalBackdrop');
        if (!backdrop || !isAllowedDossierManuscriptPath(sourcePath)) {
          this.showFeedback('This manuscript path is not available in the public archive.');
          return;
        }
        backdrop.querySelector('[data-testid="dossier-manuscript-reader"]')?.remove();
        backdrop.insertAdjacentHTML('beforeend', renderDossierManuscriptReaderHTML({
          title,
          sourcePath,
          markdown: '# Opening archive manuscript…'
        }));
        const reader = backdrop.querySelector('[data-testid="dossier-manuscript-reader"]');
        try {
          const response = await fetch('./' + sourcePath, { credentials: 'same-origin' });
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const markdown = await response.text();
          if (reader?.isConnected) {
            reader.outerHTML = renderDossierManuscriptReaderHTML({ title, sourcePath, markdown });
          }
        } catch (error) {
          if (reader?.isConnected) {
            reader.outerHTML = renderDossierManuscriptReaderHTML({
              title,
              sourcePath,
              error: 'The archive manuscript could not be loaded. ' + String(error?.message || error)
            });
          }
        }
        return;
      } else if (action === 'close-dossier-manuscript') {
        audio.playClick();
        actEl.closest('[data-testid="dossier-manuscript-reader"]')?.remove();
        return;
      } else if (action === 'close-modal') {
        audio.playClick();
        this.closeModal();
      } else if (action === 'toggle-seat-view') {
        audio.playClick();
        if (this.activeViewMode === 'seat') this.returnToRealmAtlas();
        else this.enterSovereignSeat();
      } else if (action === 'enter-sovereign-seat') {
        audio.playClick();
        this.enterSovereignSeat(actEl.dataset.tab || null);
      } else if (action === 'exit-sovereign-seat') {
        audio.playClick();
        this.returnToRealmAtlas();
      } else if (action === 'toggle-watch-beacons') {
        audio.playClick();
        if (!this.sim.state.livingRealm) this.sim.state.livingRealm = {};
        const nextVal = this.sim.state.livingRealm.watchBeaconsLit === false;
        this.sim.state.livingRealm.watchBeaconsLit = nextVal;
        this.showFeedback(nextVal
          ? '31 Highland Watch Braziers lit across Night’s Crown & the 565 km frontier.'
          : 'Highland Watch Braziers dimmed for night-march concealment.');
        if (this.activeViewMode === 'seat') this.renderSovereignSeatView();
      } else if (action === 'l5-center-eldar') {
        audio.playClick();
        this.l5Controller?.centerOnEldar();
      } else if (action === 'l5-toggle-paths') {
        audio.playClick();
        const enabled = this.l5Controller?.toggleDesirePaths();
        if (typeof enabled === 'boolean') {
          actEl.textContent = `Desire Paths: ${enabled ? 'ON' : 'OFF'}`;
          this.showFeedback(`Organic foot-traffic desire paths ${enabled ? 'enabled' : 'hidden'}.`);
        }
      } else if (action === 'l5-toggle-crowd-mode') {
        audio.playClick();
        const showAll = this.l5Controller?.toggleShowAllActors();
        if (typeof showAll === 'boolean') {
          actEl.textContent = showAll ? 'Ward View: All' : 'Ward View: Focused';
          this.showFeedback(showAll
            ? 'Showing all scheduled court figures across Blackthorne Keep wards.'
            : 'Focused Ward View active — showing key figures per ward (+N pills expand any ward).');
        }
      } else if (action === 'set-lens') {
        audio.playClick();
        this.setLens(actEl.dataset.lens);
      } else if (action === 'toggle-more-lenses') {
        audio.playClick();
        const extraBar = document.getElementById('moreLensBar');
        if (extraBar) {
          const nextOpen = extraBar.hidden;
          extraBar.hidden = !nextOpen;
          document.body.classList.toggle('more-lenses-open', nextOpen);
          actEl.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          actEl.classList.toggle('active', nextOpen);
        }
      } else if (action === 'settlement-tab') {
        audio.playClick();
        const nextTab = actEl.dataset.tab;
        if (this.activeViewMode === 'seat' && !document.getElementById('modalBackdrop')?.classList.contains('open')) {
          this.sovereignSeatTab = nextTab;
          this.renderSovereignSeatView();
        } else {
          this.activeSettlementTab = nextTab;
          this.renderActiveSettlementHub();
        }
      } else if (action === 'march-here' || action === 'march-to-node') {
        audio.playSealStamp();
        const destId = actEl.dataset.node || actEl.dataset.id;
        if (destId) {
          this.sim.enqueueCommand({ type: 'MARCH_TO', targetNodeId: destId });
          if (this.activeViewMode === 'seat') {
            this.returnToRealmAtlas();
          }
          this.closeModal();
        }
      } else if (action === 'cancel-regency-courier') {
        audio.playClick();
        const dispatchId = actEl.dataset.id;
        if (dispatchId) {
          this.sim.enqueueCommand({ type: 'CANCEL_REGENCY_COURIER', dispatchId });
          if (this.activeViewMode === 'seat') this.renderSovereignSeatView();
        }
      } else if (action === 'open-academy') {
        audio.playClick();
        this.openDrawer('academy');
      } else if (action === 'toggle-deep-reach-3d') {
        audio.playClick();
        this.toggleDeepReach3D();
      } else if (action === 'academy-enroll') {
        audio.playClick();
        const recruitName = document.getElementById('academyRecruitName')?.value?.trim() || '';
        if (!recruitName) {
          this.showFeedback('Enter the recruit’s full name before enrolment.');
          return;
        }
        const res = this.sim.enqueueCommand({ type: 'ENROLL_ACADEMY_CANDIDATE', name: recruitName });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'academy-training-toggle') {
        audio.playClick();
        const res = this.sim.enqueueCommand({
          type: 'SET_ACADEMY_TRAINING',
          candidateId: actEl.dataset.id,
          active: actEl.dataset.active === 'true'
        });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'academy-conduct-review') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({ type: 'REVIEW_ACADEMY_CONDUCT', candidateId: actEl.dataset.id });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'academy-examine') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({ type: 'EXAMINE_ACADEMY_CANDIDATE', candidateId: actEl.dataset.id });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'academy-swear') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({ type: 'SWEAR_ACADEMY_OATH', candidateId: actEl.dataset.id });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'academy-induct') {
        audio.playWarHorn();
        const res = this.sim.enqueueCommand({ type: 'INDUCT_ACADEMY_GRADUATE', candidateId: actEl.dataset.id });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'muster-banner') {
        audio.playWarHorn();
        this.sim.enqueueCommand({ type: 'MUSTER_BANNER', tier: actEl.dataset.tier });
        if (this.activeViewMode === 'seat') this.renderSovereignSeatView();
      } else if (action === 'call-reservists') {
        audio.playWarHorn();
        this.sim.enqueueCommand({ type: 'CALL_RESERVISTS', count: Number(actEl.dataset.count) });
      } else if (action === 'switch-outfit') {
        audio.playClick();
        this.sim.enqueueCommand({ type: 'SWITCH_OUTFIT', outfitId: actEl.dataset.id });
      } else if (action === 'repair-equipment') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'REPAIR_EQUIPMENT' });
      } else if (action === 'buy-iron-stock') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'BUY_IRON_STOCK', tonnes: Number(actEl.dataset.tonnes || 5) });
      } else if (action === 'queue-building') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'QUEUE_BUILDING', buildingId: actEl.dataset.id });
      } else if (action === 'import-grain') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'IMPORT_GRAIN', tonnes: Number(actEl.dataset.tonnes) });
      } else if (action === 'set-tax') {
        audio.playClick();
        this.sim.enqueueCommand({ type: 'SET_TAX_RATE', rate: Number(actEl.dataset.rate) });
      } else if (action === 'toggle-delegation') {
        audio.playClick();
        this.sim.enqueueCommand({ type: 'TOGGLE_DELEGATION', key: actEl.dataset.key });
      } else if (action === 'toggle-permit') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'TOGGLE_DOMAIN_PERMIT', polityId: actEl.dataset.id });
      } else if (action === 'court-elector') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'COURT_ELECTOR', electorId: actEl.dataset.id, lever: actEl.dataset.lever || 'embassy' });
        this.renderDrawer();
      } else if (action === 'dispatch-convoy') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'DISPATCH_TRADE_CONVOY', targetId: actEl.dataset.target });
        this.renderDrawer();
      } else if (action === 'resolve-case') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'RESOLVE_COURT_CASE', caseId: actEl.dataset.case, choiceId: actEl.dataset.choice });
      } else if (action === 'spy-op') {
        audio.playClick();
        this.sim.enqueueCommand({ type: 'SPY_OPERATION', targetId: actEl.dataset.id });
      } else if (action === 'visit-rose-garden') {
        audio.playClick();
        this.sim.enqueueCommand({ type: 'VISIT_ROSE_GARDEN', kind: 'rose_garden' });
      } else if (action === 'send-campaign-letter') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'VISIT_ROSE_GARDEN', kind: 'campaign_letter' });
      } else if (action === 'record-two-hearths-necessity') {
        audio.playSealStamp();
        const evidence = document.getElementById('twoHearthsNecessityEvidence')?.value?.trim() || '';
        const res = this.sim.enqueueCommand({ type: 'RECORD_TWO_HEARTHS_STATE_NECESSITY', evidence });
        if (res?.message) this.showFeedback(res.message);
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'ask-two-hearths-consent') {
        audio.playSealStamp();
        const participantId = actEl.dataset.person;
        const participantName = participantId === 'aliya_jamiyeva' ? 'Grand Duchess Aliya Jamiyeva' : participantId === 'mirelle_ashcombe' ? 'Lady Mirelle Ashcombe' : null;
        if (!participantName) {
          this.showFeedback('Unknown Two Hearths participant.');
          return;
        }
        this.openParleyStage(participantId);
        const question = [
          'Eldar asks you privately, without pressure, whether you personally consent to the proposed Articles of the Two Hearths.',
          'The proposal would preserve Aliya’s existing first-wife and Standing Civil Regent position, preserve Mirelle’s Blackfen title and jurisdiction, create no automatic dowry or property transfer, and remain subject to High Court review and a separate contract.',
          'Your answer is your own. A refusal or request for time changes none of your existing rights, titles, household position or protection.',
          'Begin your reply with exactly one first line: CONSENT DECISION: GRANTED, CONSENT DECISION: DECLINED, or CONSENT DECISION: UNDECIDED.',
          'Use GRANTED only if you freely and independently consent; use DECLINED if you refuse; use UNDECIDED if you need time, information or changed terms. Follow the first line with your reasons in your own voice. Do not claim consent on another person’s behalf.'
        ].join(' ');
        await this.handleFreeTextParley(participantId, question, { twoHearthsConsentRequest: true });
      } else if (action === 'ask-two-hearths-church-recognition') {
        audio.playSealStamp();
        this.openParleyStage('aurelian_ix');
        const question = [
          'Eldar respectfully requests the Church of the First Light’s formal recognition ruling on the Articles of the Two Hearths.',
          'The Domain High Court has ratified the Articles, and Eldar, Grand Duchess Aliya Jamiyeva and Lady Mirelle Ashcombe have separately signed the final civil contract.',
          'You are Pontiff-King Aurelian IX, the competent Church authority. State the Church’s own decision without changing the separate civil Court record, Aliya’s Regency Writ, Serella’s heir status, Mirelle’s Blackfen jurisdiction or any property.',
          'Begin your reply with exactly one first line: CHURCH RECOGNITION: RECOGNIZED, CHURCH RECOGNITION: NOT_RECOGNIZED, CHURCH RECOGNITION: NO_JURISDICTION, or CHURCH RECOGNITION: UNDECIDED.',
          'Choose only the outcome that reflects your independent ecclesiastical ruling. If you need further evidence or will not decide, use UNDECIDED. Follow the first line with your reasons and any conditions in your own voice.'
        ].join(' ');
        await this.handleFreeTextParley('aurelian_ix', question, { twoHearthsChurchRecognitionRequest: true });
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'register-two-hearths-articles') {
        audio.playSealStamp();
        const docketId = document.getElementById('twoHearthsDocketId')?.value?.trim() || '';
        const res = this.sim.enqueueCommand({ type: 'REGISTER_TWO_HEARTHS_ARTICLES', docketId });
        if (res?.message) this.showFeedback(res.message);
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'ratify-two-hearths-contract') {
        audio.playSealStamp();
        const signatures = {
          eldar_garamov: Boolean(document.getElementById('twoHearthsSignEldar')?.checked),
          aliya_jamiyeva: Boolean(document.getElementById('twoHearthsSignAliya')?.checked),
          mirelle_ashcombe: Boolean(document.getElementById('twoHearthsSignMirelle')?.checked)
        };
        const res = this.sim.enqueueCommand({
          type: 'RATIFY_TWO_HEARTHS_MARRIAGE_CONTRACT',
          contractId: actEl.dataset.contractId,
          signatures
        });
        if (res?.message) this.showFeedback(res.message);
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'solemnize-two-hearths-marriage') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({ type: 'SOLEMNIZE_TWO_HEARTHS_MARRIAGE', candidateId: 'mirelle_ashcombe' });
        if (res?.message) this.showFeedback(res.message);
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'train-darian') {
        audio.playClick();
        const res = this.sim.enqueueCommand({ type: 'RECORD_DARIAN_TRAINING_SESSION', drillId: actEl.dataset.drill });
        if (res?.message) this.showFeedback(res.message);
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'draft-marriage-contract') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({ type: 'DRAFT_MARRIAGE_CONTRACT', candidateId: actEl.dataset.id });
        if (res?.message) this.showFeedback(res.message);
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'host-wedding') {
        audio.playWarHorn();
        this.sim.enqueueCommand({ type: 'HOST_ROYAL_WEDDING', tier: actEl.dataset.tier });
      } else if (action === 'set-ordinance') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'SET_ORDINANCE', policy: actEl.dataset.policy });
      } else if (action === 'unlock-skill-node') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'UNLOCK_SKILL_NODE', nodeId: actEl.dataset.node });
      } else if (action === 'filter-skills-disc') {
        audio.playClick();
        this.uiFilters.skillDiscipline = actEl.dataset.disc;
        this.renderDrawer();
      } else if (action === 'toggle-skill-capstones') {
        audio.playClick();
        this.uiFilters.onlyCapstones = !this.uiFilters.onlyCapstones;
        this.renderDrawer();
      } else if (action === 'filter-cards-cat') {
        audio.playClick();
        this.uiFilters.cardCategory = actEl.dataset.cat;
        this.renderDrawer();
      } else if (action === 'open-parley') {
        audio.playClick();
        if (actEl.dataset.presenceSource === 'settlement-hub') {
          telemetry.trackEvent(TELEMETRY_EVENTS.PRESENCE_CHARACTER_OPENED, { characterId: actEl.dataset.id, mode: 'parley' });
        }
        this.entityNav.openParley(actEl.dataset.id);
      } else if (action === 'dossier-tab') {
        audio.playClick();
        const modal = actEl.closest('[data-testid="character-dossier-modal"]');
        if (modal && typeof modal._activateDossierTab === 'function') {
          const filterInput = modal.querySelector('#sdDossierFilterInput');
          if (filterInput && filterInput.value) {
            filterInput.value = '';
            filterInput.dispatchEvent(new Event('input'));
          }
          modal._activateDossierTab(actEl.dataset.tab, false);
        }
      } else if (action === 'dossier-toggle-narrative') {
        audio.playClick();
        const modal = actEl.closest('[data-testid="character-dossier-modal"]');
        const host = modal?.querySelector('#sdExpandedNarrativeHost');
        const bioProse = modal?.querySelector('.sd-bio-prose');
        if (host) {
          const isHidden = host.hasAttribute('hidden');
          if (isHidden) {
            host.removeAttribute('hidden');
            if (bioProse) bioProse.classList.add('is-expanded');
            actEl.setAttribute('aria-expanded', 'true');
            actEl.textContent = 'Collapse Full Narrative ▴';
          } else {
            host.setAttribute('hidden', 'until-found');
            if (bioProse) bioProse.classList.remove('is-expanded');
            actEl.setAttribute('aria-expanded', 'false');
            actEl.textContent = 'Expand Full Narrative ▾';
          }
        }
      } else if (action === 'open-dossier') {
        audio.playClick();
        if (actEl.dataset.presenceSource === 'settlement-hub') {
          telemetry.trackEvent(TELEMETRY_EVENTS.PRESENCE_CHARACTER_OPENED, { characterId: actEl.dataset.id, mode: 'dossier' });
        }
        this.entityNav.openCharacterDossier(actEl.dataset.id);
      } else if (action === 'dispatch-scout-recon') {
        audio.playClick();
        const res = this.sim.enqueueCommand({ type: 'DISPATCH_SCOUT_RECON', targetNodeId: actEl.dataset.target || 'valedorn_city' });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'plant-false-intel') {
        audio.playClick();
        const res = this.sim.enqueueCommand({ type: 'PLANT_FALSE_INTELLIGENCE', targetPolityId: actEl.dataset.polity || 'valedorn' });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'interdict-supply') {
        audio.playWarHorn();
        const res = this.sim.enqueueCommand({ type: 'INTERDICT_SUPPLY_CORRIDOR', targetNodeId: actEl.dataset.target || 'valedorn_city' });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'cross-reference-evidence') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({ type: 'CROSS_REFERENCE_EVIDENCE' });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'siege-op') {
        audio.playClick();
        const res = this.sim.enqueueCommand({ type: 'SIEGE_OPERATION', settlementId: actEl.dataset.id, operationType: actEl.dataset.op });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.markMapDirty();
        this.renderDrawer();
        if (this.activeSettlement) this.renderActiveSettlementHub();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
      } else if (action === 'declare-war' || action === 'declare-war-form' || action === 'declare-war-polity') {
        audio.playWarHorn();
        const targetPolityId = action === 'declare-war-form'
          ? (document.getElementById('declareWarPolitySelect')?.value || 'hollow_crown')
          : (actEl.dataset.polity || actEl.dataset.id);
        const cbId = action === 'declare-war-form'
          ? (document.getElementById('declareWarCbSelect')?.value || 'border_claim')
          : (targetPolityId === 'hollow_crown' ? 'hollow_crown_suppression' : 'border_claim');
        const warGoals = actEl.dataset.settlement ? [actEl.dataset.settlement] : undefined;
        const res = this.sim.enqueueCommand({ type: 'DECLARE_WAR', defenderPolityId: targetPolityId, casusBelli: cbId, warGoals });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        if (this.activeSettlement) this.renderActiveSettlementHub();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'open-peace-conference' || action === 'propose-peace-war') {
        audio.playClick();
        const warId = actEl.dataset.warId || this.sim.state.livingRealm?.activeWars?.[0]?.id;
        this.openPeaceConferenceModal(warId);
      } else if (action === 'appoint-steward') {
        audio.playClick();
        const res = this.sim.enqueueCommand({
          type: 'APPOINT_STEWARD',
          settlementId: actEl.dataset.settlement || actEl.dataset.id || this.activeSettlement?.id
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        if (this.activeSettlement) this.renderActiveSettlementHub();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'call-ally-to-war') {
        audio.playClick();
        const res = this.sim.enqueueCommand({
          type: 'CALL_ALLY_TO_WAR',
          warId: actEl.dataset.warId,
          allyPolityId: actEl.dataset.allyId
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'adjust-occupation-garrison') {
        audio.playClick();
        const res = this.sim.enqueueCommand({
          type: 'ADJUST_OCCUPATION_GARRISON',
          locationId: actEl.dataset.location,
          delta: Number(actEl.dataset.delta || 0)
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        if (this.activeSettlement) this.renderActiveSettlementHub();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'accept-peace-offer' || action === 'reject-peace-offer') {
        audio.playClick();
        const res = this.sim.enqueueCommand({
          type: 'RESPOND_PEACE_OFFER',
          offerId: actEl.dataset.offerId,
          decision: action === 'accept-peace-offer' ? 'accept' : 'reject'
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'engagement-tactical') {
        audio.playWarHorn();
        const locId = actEl.dataset.location || this.sim.state.logistics?.pendingFieldEngagement?.locationId || 'blackfen';
        const scenId = actEl.dataset.scenario || 'blackfen_bridge';
        this.sim.enqueueCommand({ type: 'RESOLVE_FIELD_ENGAGEMENT', mode: 'tactical_resolved' });
        this.closeModal();
        this.launchTacticalBattle(scenId, locId);
      } else if (action === 'engagement-defend' || action === 'engagement-withdraw') {
        audio.playClick();
        const res = this.sim.enqueueCommand({
          type: 'RESOLVE_FIELD_ENGAGEMENT',
          mode: action === 'engagement-defend' ? 'defend_ramparts' : 'withdraw'
        });
        this.closeModal();
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'set-peace-type') {
        audio.playClick();
        if (this.peaceDraft) {
          this.peaceDraft.peaceType = actEl.dataset.peaceType || 'negotiated';
          if (this.peaceDraft.peaceType === 'white_peace') {
            this.peaceDraft.cedeHoldings = [];
            this.peaceDraft.concedeHoldings = [];
            this.peaceDraft.warReparationsSM = 0;
          }
          this.renderPeaceConferenceModal();
        }
      } else if (action === 'toggle-peace-holding') {
        audio.playClick();
        const hid = actEl.dataset.holdingId;
        if (this.peaceDraft && hid) {
          const list = new Set(this.peaceDraft.cedeHoldings || []);
          if (list.has(hid)) list.delete(hid);
          else list.add(hid);
          this.peaceDraft.cedeHoldings = [...list];
          this.renderPeaceConferenceModal();
        }
      } else if (action === 'toggle-peace-concession') {
        audio.playClick();
        const hid = actEl.dataset.holdingId;
        if (this.peaceDraft && hid) {
          const list = new Set(this.peaceDraft.concedeHoldings || []);
          if (list.has(hid)) list.delete(hid);
          else list.add(hid);
          this.peaceDraft.concedeHoldings = [...list];
          this.renderPeaceConferenceModal();
        }
      } else if (action === 'set-peace-reparations') {
        audio.playClick();
        if (this.peaceDraft) {
          this.peaceDraft.warReparationsSM = Number(actEl.dataset.amount || 0);
          this.renderPeaceConferenceModal();
        }
      } else if (action === 'toggle-peace-captives') {
        audio.playClick();
        if (this.peaceDraft) {
          this.peaceDraft.releaseCaptives = !this.peaceDraft.releaseCaptives;
          this.renderPeaceConferenceModal();
        }
      } else if (action === 'toggle-peace-vassalage') {
        audio.playClick();
        if (this.peaceDraft) {
          this.peaceDraft.demandVassalage = !this.peaceDraft.demandVassalage;
          this.renderPeaceConferenceModal();
        }
      } else if (action === 'confirm-regency-writ') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({
          type: 'APPLY_SUCCESSION',
          polityId: 'garamov_domain',
          heirId: 'aliya_jamiyeva',
          reaffirmRegency: true
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'sponsor-succession-claimant') {
        audio.playSealStamp();
        const targetPolityId = actEl.dataset.polityId;
        const pp = this.sim.state.livingRealm?.polityPolitics?.[targetPolityId];
        const heirChar = pp?.heirId ? CANON_CHARACTERS.find(c => c.id === pp.heirId) : null;
        const res = this.sim.enqueueCommand({
          type: 'APPLY_SUCCESSION',
          polityId: targetPolityId,
          rulerId: heirChar?.id || `${targetPolityId}_regent_settlement`,
          rulerName: heirChar?.name || `Regency Compact of ${POLITIES.find(p => p.id === targetPolityId)?.shortName || targetPolityId}`,
          sponsorCostSM: 600,
          reason: 'Garamov-Brokered Lawful Succession Settlement'
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'register-claim') {
        audio.playSealStamp();
        const targetSettlementId = actEl.dataset.location || actEl.dataset.locationId || actEl.dataset.settlementId;
        const res = this.sim.enqueueCommand({
          type: 'REGISTER_CLAIM',
          claimantPolityId: 'garamov_domain',
          settlementId: targetSettlementId,
          costSM: 350
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'register-claim-form') {
        audio.playSealStamp();
        const sel = document.getElementById('registerClaimSettlementSelect') || document.getElementById('claimTargetSelect');
        const targetSettlementId = sel?.value;
        if (!targetSettlementId) {
          this.showFeedback('Select an eligible holding first.');
        } else {
          const res = this.sim.enqueueCommand({
            type: 'REGISTER_CLAIM',
            claimantPolityId: 'garamov_domain',
            settlementId: targetSettlementId,
            costSM: 350
          });
          if (res?.message) this.showFeedback(res.message);
          this.markMapDirty();
          this.renderDrawer();
          if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
          this.refreshHUD();
        }
      } else if (action === 'suppress-rebellion') {
        audio.playSealStamp();
        const targetSettlementId = actEl.dataset.location || actEl.dataset.locationId || actEl.dataset.settlementId;
        const res = this.sim.enqueueCommand({
          type: 'SUPPRESS_REBELLION',
          actorPolityId: 'garamov_domain',
          settlementId: targetSettlementId,
          costSM: 260
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'update-vassal-charter') {
        audio.playSealStamp();
        const vassalPolityId = actEl.dataset.polityId;
        const tributeTier = actEl.dataset.tier || actEl.dataset.obligation || 'standard';
        const res = this.sim.enqueueCommand({
          type: 'UPDATE_VASSAL_CHARTER',
          liegePolityId: 'garamov_domain',
          vassalPolityId,
          tributeTier
        });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        this.renderDrawer();
        this.refreshHUD();
      } else if (action === 'ratify-peace-settlement') {
        audio.playSealStamp();
        const warId = actEl.dataset.warId || this.peaceDraft?.warId;
        const res = this.sim.enqueueCommand({ type: 'PROPOSE_PEACE', warId, terms: { ...(this.peaceDraft || {}), proposerPolityId: 'garamov_domain' } });
        if (res?.message) this.showFeedback(res.message);
        if (res?.ok) {
          this.peaceDraft = null;
          this.closeModal();
          this.checkTerritorialSealReceipts();
        }
        this.markMapDirty();
        this.renderDrawer();
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
        this.refreshHUD();
      } else if (action === 'adjudicate-captives') {
        audio.playClick();
        const res = this.sim.enqueueCommand({ type: 'ADJUDICATE_CAPTIVES', ruling: actEl.dataset.ruling });
        if (res?.message) this.showFeedback(res.message);
        this._drawerActionTaken = true;
        this.renderDrawer();
      } else if (action === 'defer-audience') {
        audio.playClick();
        const audId = actEl.dataset.id;
        const lr = this.sim?.state?.livingRealm;
        if (lr && Array.isArray(lr.pendingAudiences)) {
          const target = lr.pendingAudiences.find(a => a.id === audId || a.characterId === audId);
          lr.pendingAudiences = lr.pendingAudiences.filter(a => a.id !== audId && a.characterId !== audId);
          if (target?.characterId && target.urgency >= 80 && this.sim?.state?.npcMemories?.[target.characterId]) {
            this.sim.state.npcMemories[target.characterId].resentment = Math.min(100, (this.sim.state.npcMemories[target.characterId].resentment || 10) + 3);
          }
          this.showFeedback(`Deferred audience with ${target?.characterName || 'petitioner'} for 3 days.`);
        }
        this.updateAudienceBellUI();
        this.renderDrawer();
      } else if (action === 'export-playtest-telemetry') {
        audio.playClick();
        const bundle = telemetry.exportPlaytestBundle();
        const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `black-warrant-playtest-telemetry-day${(this.sim?.state?.meta?.totalDaysElapsed || 0) + 1}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        this.showFeedback('Exported anonymized playtest friction & telemetry bundle (.json).');
      } else if (action === 'nav-back') {
        audio.playClick();
        this.entityNav.goBack();
      } else if (action === 'focus-location') {
        audio.playClick();
        this.entityNav.focusLocation(actEl.dataset.id, { openLocationDossier: true });
      } else if (action === 'open-settlement-hub') {
        audio.playClick();
        const loc = CANON_SETTLEMENTS.find(s => s.id === actEl.dataset.id);
        if (loc) this.openSettlementHub(loc);
      } else if (action === 'focus-polity') {
        audio.playClick();
        this.entityNav.focusPolity(actEl.dataset.id);
      } else if (action === 'open-chronicle-event') {
        audio.playClick();
        this.entityNav.openChronicle({}, { highlightEventId: actEl.dataset.id });
      } else if (action === 'open-chronicle-character') {
        audio.playClick();
        this.entityNav.openChronicle({ characterId: actEl.dataset.id });
      } else if (action === 'open-chronicle-all') {
        audio.playClick();
        this.entityNav.openChronicle({});
      } else if (action === 'set-court-tab') {
        audio.playClick();
        this.uiFilters.courtTab = actEl.dataset.tab || 'briefing';
        this.renderDrawer();
      } else if (action === 'toggle-atlas-overlay') {
        audio.playClick();
        const ov = actEl.dataset.overlay;
        if (ov && this.mapRenderer.overlayToggles) {
          this.mapRenderer.overlayToggles[ov] = !this.mapRenderer.overlayToggles[ov];
          this.markMapDirty();
          this.refreshOutlinerOnly();
        }
      } else if (action === 'toggle-location-browser-scope') {
        audio.playClick();
        const order = ['illustrated', 'canonical', 'generated', 'all_navigable'];
        const cur = this.uiFilters.locBrowserScope || (this.uiFilters.locBrowserIllustratedOnly ? 'illustrated' : 'canonical');
        const next = order[(order.indexOf(cur) + 1) % order.length];
        this.uiFilters.locBrowserScope = next;
        this.uiFilters.locBrowserIllustratedOnly = next === 'illustrated';
        this.refreshOutlinerOnly();
      } else if (action === 'toggle-enc-location-scope') {
        audio.playClick();
        this.uiFilters.encLocationIllustratedOnly = !this.uiFilters.encLocationIllustratedOnly;
        this.renderDrawer();
      } else if (action === 'reset-chronicle-filters') {
        audio.playClick();
        this.uiFilters.chronicleQuery = '';
        this.uiFilters.chroniclePolity = 'all';
        this.uiFilters.chronicleCharacter = 'all';
        this.uiFilters.chronicleLocation = 'all';
        this.uiFilters.chronicleCategory = 'all';
        this.uiFilters.chronicleVerification = 'all';
        this.uiFilters.highlightEventId = null;
        this.renderDrawer();
      } else if (action === 'open-war-council') {
        audio.playClick();
        this.openWarCouncilModal();
      } else if (action === 'open-writ-drafter') {
        audio.playClick();
        this.openWritDrafterModal();
      } else if (action === 'respond-dispatch') {
        audio.playClick();
        this.sim.enqueueCommand({
          type: 'RESPOND_TO_DISPATCH',
          dispatchId: actEl.dataset.dispatchId,
          responseType: actEl.dataset.response || 'acknowledge',
          title: actEl.dataset.title || actEl.dataset.dispatchId,
          senderId: actEl.dataset.sender || null
        });
        this.renderDrawer();
      } else if (action === 'resolve-anomaly') {
        audio.playSealStamp();
        this.sim.enqueueCommand({
          type: 'RESOLVE_ANOMALY',
          anomalyId: actEl.dataset.id,
          decision: actEl.dataset.decision || 'confront_privately'
        });
        this.renderDrawer();
      } else if (action === 'respond-pact') {
        audio.playSealStamp();
        this.sim.enqueueCommand({
          type: 'RESPOND_TO_PACT',
          pactId: actEl.dataset.pactId,
          decision: actEl.dataset.decision || 'accept'
        });
        this.renderDrawer();
      } else if (action === 'breach-pact') {
        if (!this.confirmDestructiveAction(actEl, `breach-pact:${actEl.dataset.pactId}`, 'Click Breach Pact again within 5s to confirm — breaking a sealed treaty carries severe continental standing penalties.')) {
          return;
        }
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({
          type: 'BREACH_PACT',
          pactId: actEl.dataset.pactId,
          polityId: 'garamov_domain'
        });
        if (res?.message) this.showFeedback(res.message);
        this.renderDrawer();
      } else if (action === 'open-drawer') {
        audio.playClick();
        const targetDrawer = actEl.dataset.drawer;
        if (targetDrawer) {
          this.closeModal();
          this.openDrawer(targetDrawer);
        }
      } else if (action === 'open-drawer-metric') {
        audio.playClick();
        const targetDrawer = actEl.dataset.drawerTarget;
        if (targetDrawer) {
          if (this.activeDrawerId === targetDrawer) this.closeDrawer();
          else this.openDrawer(targetDrawer);
        }
      } else if (action === 'enter-current-settlement') {
        audio.playClick();
        const curId = this.sim.state.logistics.playerParty.locationId || 'blackthorne_keep';
        if (curId === 'blackthorne_keep') {
          this.enterSovereignSeat();
        } else {
          const curNode = this.sim.graph.getNode(curId);
          if (curNode) this.openSettlementHub(curNode);
        }
      } else if (action === 'alert-jump') {
        audio.playClick();
        const kind = actEl.dataset.jumpKind;
        if (kind === 'focus-dilemma' && this.sim.state.politics.activeDilemma) {
          this.openDilemmaModal(this.sim.state.politics.activeDilemma);
        } else if (kind === 'open-drawer-metric' && actEl.dataset.drawerTarget) {
          this.openDrawer(actEl.dataset.drawerTarget);
        } else if (kind === 'focus-node' && actEl.dataset.nodeTarget) {
          this.focusLocationOnAtlas(actEl.dataset.nodeTarget, { openLocationDossier: true });
        } else if (kind === 'open-siege' && actEl.dataset.nodeTarget && typeof this.openOverlandSiegeModal === 'function') {
          this.openOverlandSiegeModal(actEl.dataset.nodeTarget);
        }
      } else if (action === 'outliner-tab') {
        audio.playClick();
        const tab = actEl.dataset.tab || 'all';
        const body = document.querySelector('#rightOutliner .outliner-body');
        if (body) body.dataset.activeTab = tab;
        document.querySelectorAll('.outliner-tab-btn').forEach(b => {
          const isAct = b.dataset.tab === tab;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });
      } else if (action === 'toggle-omniscient-debug') {
        audio.playClick();
        this.sim.state.intelligence.omniscientMapDebug = !this.sim.state.intelligence.omniscientMapDebug;
        this.showFeedback(
          this.sim.state.intelligence.omniscientMapDebug
            ? 'Omniscient Observer ON: hidden foreign armies visible.'
            : 'Epistemic Fog-of-War ON: movements masked outside courier/watchtower sightlines.'
        );
        this.markMapDirty();
        this.refreshOutlinerOnly();
      } else if (action === 'import-grain') {
        audio.playClick();
        this.sim.enqueueCommand({
          type: 'IMPORT_GRAIN',
          tonnes: Number(actEl.dataset.tonnes) || 350
        });
        this.renderDrawer();
      } else if (action === 'emergency-grain') {
        audio.playSealStamp();
        this.sim.enqueueCommand({
          type: 'EMERGENCY_GRAIN_PROCUREMENT',
          mode: actEl.dataset.mode || 'frostgate_exchange'
        });
        this.refreshHUD();
        this.renderDrawer();
      } else if (action === 'march-to-settlement') {
        audio.playClick();
        const targetId = actEl.dataset.id;
        if (targetId) {
          this.sim.enqueueCommand({ type: 'MARCH_TO', targetNodeId: targetId });
          this.markMapDirty();
          this.refreshOutlinerOnly();
        }
      } else if (action === 'govern-settlement-action') {
        audio.playClick();
        const locationId = actEl.dataset.id || this.activeSettlement?.id || this.selectedLocationDossierId;
        const actionId = actEl.dataset.govAction;
        if (locationId && actionId) {
          this.sim.enqueueCommand({ type: 'GOVERN_SETTLEMENT_ACTION', locationId, actionId });
          this.markMapDirty();
          if (this.activeSettlement) this.renderActiveSettlementHub();
          this.renderDrawer();
          this.refreshOutlinerOnly();
          this.refreshHUD();
        }
      } else if (action === 'open-siege-modal') {
        audio.playClick();
        const targetId = actEl.dataset.id || actEl.dataset.location || this.activeSettlement?.id;
        if (targetId && typeof this.openOverlandSiegeModal === 'function') {
          this.openOverlandSiegeModal(targetId);
        } else {
          this.openDrawer('military');
        }
      } else if (action === 'open-ai-settings') {
        audio.playClick();
        this.openAISettingsModal();
      } else if (action === 'select-ai-preset') {
        audio.playClick();
        const presetId = actEl.dataset.preset;
        const p = AI_ENGINE_PRESETS[presetId] || AI_ENGINE_PRESETS.auto;
        const form = document.getElementById('aiSettingsForm');
        if (form) {
          document.getElementById('aiPresetInput').value = p.id;
          document.getElementById('aiBaseUrlInput').value = p.baseUrl;
          const customOrVal = document.getElementById('aiCustomOrModelInput')?.value?.trim();
          document.getElementById('aiModelInput').value = (p.id === 'openrouter_roleplay' && customOrVal) ? customOrVal : p.model;
          document.querySelectorAll('[data-action="select-ai-preset"]').forEach(btn => {
            const isMatch = btn.dataset.preset === p.id;
            btn.classList.toggle('active', isMatch);
            btn.classList.toggle('gold', isMatch);
          });
        } else {
          saveAIEngineSettings({ preset: p.id, baseUrl: p.baseUrl, model: p.model });
          await this.openAISettingsModal();
        }
      } else if (action === 'clear-ai-session-key') {
        audio.playClick();
        clearSessionAIApiKey();
        document.getElementById('modalBackdrop').innerHTML = renderAISettingsModalHTML(getGeminiBridgeStatus(), getAIEngineSettings());
        this.showFeedback('Session API key cleared from browser memory.');
      } else if (action === 'test-ai-connection') {
        audio.playClick();
        const form = document.getElementById('aiSettingsForm');
        if (form) {
          const fd = new FormData(form);
          const typedKey = String(fd.get('apiKey') || '').trim();
          const payload = {
            preset: fd.get('preset'),
            baseUrl: String(fd.get('baseUrl') || '').trim(),
            model: String(fd.get('model') || '').trim(),
            openrouterCustomModel: String(fd.get('openrouterCustomModel') || '').trim(),
            matureDialogue: Boolean(fd.get('matureDialogue')),
          strictEndpoint: Boolean(fd.get('strictEndpoint'))
          };
          if (typedKey) payload.apiKey = typedKey;
          saveAIEngineSettings(payload);
        }
        const testRes = await testLiveAiAndVoiceConnection({
          simState: this.sim?.state || null
        });
        document.getElementById('modalBackdrop').innerHTML = renderAISettingsModalHTML(getGeminiBridgeStatus(), getAIEngineSettings(), testRes);
      } else if (action === 'clear-npc-memory') {
        const charId = actEl.dataset.char || this.activeParley?.character?.id;
        if (!this.confirmDestructiveAction(actEl, `clear-npc-memory:${charId}`, 'Click Clear Memory again within 5s to permanently wipe this character\'s parley log and memory record.')) {
          return;
        }
        audio.playClick();
        if (charId) {
          this.roleplay.resetParleyMemory(charId);
          this.openParleyStage(charId);
          this.showFeedback(`Cleared polluted memory & chat log for ${this.activeParley?.character?.name || charId}.`);
        }
      } else if (action === 'retry-parley') {
        if (actEl.dataset.char && this.parleyBridgeState.lastPlayerPrompt) {
          this.parleyBridgeState.lastError = null;
          await this.handleFreeTextParley(actEl.dataset.char, this.parleyBridgeState.lastPlayerPrompt.text, { isRetry: true });
        }
      } else if (action === 'switch-free-model') {
        const cur = getAIEngineSettings().model;
        const idx = OPENROUTER_FREE_MODEL_CHOICES.indexOf(cur);
        const nextModel = OPENROUTER_FREE_MODEL_CHOICES[(idx + 1) % OPENROUTER_FREE_MODEL_CHOICES.length];
        saveAIEngineSettings({ preset: 'openrouter', baseUrl: '', model: nextModel });
        this.parleyBridgeState.modeBadge = 'LIVE_OPENROUTER';
        this.parleyBridgeState.lastError = null;
        this.showFeedback(`Switched OpenRouter :free model -> ${nextModel}`);
        if (actEl.dataset.char && this.parleyBridgeState.lastPlayerPrompt) {
          await this.handleFreeTextParley(actEl.dataset.char, this.parleyBridgeState.lastPlayerPrompt.text, { isRetry: true });
        } else {
          this.renderActiveParley();
        }
      } else if (action === 'offline-turn-fallback') {
        if (actEl.dataset.char && this.parleyBridgeState.lastPlayerPrompt) {
          this.parleyBridgeState.lastError = null;
          await this.handleFreeTextParley(actEl.dataset.char, this.parleyBridgeState.lastPlayerPrompt.text, { isRetry: true, allowOfflineFallback: true });
        }
      } else if (action === 'intercept-courier') {
        audio.playClick();
        this.sim.enqueueCommand({ type: 'INTERCEPT_COURIER', partyId: actEl.dataset.id });
        this.renderDrawer();
      } else if (action === 'toggle-parley-topics') {
        audio.playClick();
        this.parleyBridgeState.topicsExpanded = !this.parleyBridgeState.topicsExpanded;
        this.renderActiveParley();
      } else if (action === 'confirm-ai-proposal') {
        const pIdx = Number(actEl.dataset.proposalIdx);
        const prop = this.parleyBridgeState.evaluatedProposals?.[pIdx];
        if (prop) {
          audio.playSealStamp();
          const res = this.roleplay.confirmProposedAction(prop);
          this.showFeedback(res.ok ? (res.message || `Order confirmed: ${prop.title}`) : (res.reason || 'Order rejected by EngineCore.'));
          if (this.activeParley?.character?.id) {
            this.activeParley = this.roleplay.openParley(this.activeParley.character.id);
          }
          this.renderActiveParley();
          this.refreshHUD();
        }
      } else if (action === 'dismiss-ai-proposal') {
        const pIdx = Number(actEl.dataset.proposalIdx);
        const prop = this.parleyBridgeState.evaluatedProposals?.[pIdx];
        if (prop) {
          audio.playClick();
          prop.status = 'declined';
          prop.canPlayerConfirm = false;
          prop.reason = 'Declined by Grand Duke Eldar Garamov.';
          this.renderActiveParley();
        }
      } else if (action === 'refresh-ai-proposal') {
        const pIdx = Number(actEl.dataset.proposalIdx);
        const prop = this.parleyBridgeState.evaluatedProposals?.[pIdx];
        if (prop?.refreshedProposal) {
          audio.playClick();
          this.parleyBridgeState.evaluatedProposals[pIdx] = { ...prop.refreshedProposal };
          this.showFeedback(`Updated order terms loaded: ${prop.refreshedProposal.title}`);
          this.renderActiveParley();
        }
      } else if (action === 'resolve-dilemma') {
        audio.playSealStamp();
        this.sim.enqueueCommand({
          type: 'RESOLVE_DILEMMA',
          eventId: actEl.dataset.event,
          choiceId: actEl.dataset.choice
        });
        if (!this.sim.state.politics.activeDilemma) {
          this.closeModal();
        }
        this.refreshHUD();
      } else if (action === 'resolve-battle-aftermath') {
        audio.playSealStamp();
        this.sim.enqueueCommand({
          type: 'RESOLVE_BATTLE_AFTERMATH',
          choiceId: actEl.dataset.choice
        });
        if (!this.sim.state.politics.pendingBattleAftermath) {
          this.closeModal();
        }
        this.refreshHUD();
      } else if (action === 'start-siege') {
        audio.playWarHorn();
        const locId = actEl.dataset.location || this.activeSettlement?.id || this.sim.state.logistics.playerParty.locationId;
        const res = this.sim.enqueueCommand({ type: 'START_SIEGE', settlementId: locId });
        if (res?.message) this.showFeedback(res.message);
        this.markMapDirty();
        if (this.activeSettlement) this.renderActiveSettlementHub();
        else if (res?.ok) this.openOverlandSiegeModal(locId);
        if (this.selectedLocationDossierId) this.refreshLocationDossierOnly();
      } else if (action === 'advance-siege-works') {
        audio.playSealStamp();
        const locId = actEl.dataset.location || this.activeSettlement?.id || this.sim.state.logistics.playerParty.locationId;
        this.sim.enqueueCommand({
          type: 'ADVANCE_SIEGE_WORKS',
          settlementId: locId,
          workType: actEl.dataset.work || 'timber_engines'
        });
        if (this.activeSettlement) this.renderActiveSettlementHub();
        else this.openOverlandSiegeModal(locId);
      } else if (action === 'lift-siege') {
        audio.playClick();
        const locId = actEl.dataset.location || this.activeSettlement?.id || this.sim.state.logistics.playerParty.locationId;
        this.sim.enqueueCommand({ type: 'LIFT_SIEGE', settlementId: locId });
        if (this.activeSettlement) this.renderActiveSettlementHub();
        else this.openOverlandSiegeModal(locId);
      } else if (action === 'pick-stance') {
        audio.playClick();
        this.activeStance = actEl.dataset.stance;
        this.renderActiveParley();
      } else if (action === 'toggle-attach-evidence') {
        audio.playClick();
        const cid = Number(actEl.dataset.card);
        const list = this.parleyBridgeState.attachedEvidenceIds;
        const idx = list.indexOf(cid);
        if (idx >= 0) list.splice(idx, 1);
        else if (list.length < 3) list.push(cid);
        this.renderActiveParley();
      } else if (action === 'use-followup-hook') {
        const hook = actEl.dataset.hook || '';
        if (hook && actEl.dataset.char) {
          await this.handleFreeTextParley(actEl.dataset.char, hook);
        }
      } else if (action === 'set-rp-mode') {
        audio.playClick();
        this.parleyBridgeState.rpMode = actEl.dataset.mode || 'say';
        this.renderActiveParley();
      } else if (action === 'parley-mobile-tab') {
        audio.playClick();
        this.parleyBridgeState.mobileTab = actEl.dataset.tab || 'chat';
        this.renderActiveParley();
      } else if (action === 'continue-parley') {
        if (actEl.dataset.char && !this.parleyBridgeState.isLoading) {
          await this.handleFreeTextParley(actEl.dataset.char, '', { allowEmptyContinue: true });
        }
      } else if (action === 'regenerate-parley') {
        if (actEl.dataset.char && !this.parleyBridgeState.isLoading) {
          await this.handleRegenerateParley(actEl.dataset.char);
        }
      } else if (action === 'resolve-parley-preview') {
        this.resolveParleyPreview(actEl.dataset.char, actEl.dataset.apply === 'true');
      } else if (action === 'swipe-variant') {
        const dir = Number(actEl.dataset.dir) || 1;
        this.swipeParleyVariant(dir);
      } else if (action === 'speak-message') {
        const idx = Number(actEl.dataset.msgIdx);
        const item = this.parleyTranscript[idx];
        const txt = typeof item === 'string' ? item : (item?.variants?.[item?.variantIdx || 0] || item?.text || '');
        if (txt && this.activeParley?.character) {
          voiceNarrator.speakParleyMessage(txt, this.activeParley.character);
        }
      } else if (action === 'audition-voice') {
        audio.playClick();
        const cid = actEl.dataset.char || 'narrator';
        const form = document.getElementById('aiSettingsForm');
        if (form) {
          saveVoiceSettings({
            provider: String(new FormData(form).get('ttsProvider') || 'auto'),
            narrateActions: Boolean(new FormData(form).get('narrateActions'))
          });
        }
        if (cid === 'narrator') {
          voiceNarrator.readText('The snows gather upon Blackthorne Keep, and the High Throne of Valedorn stands empty.', { label: 'Chronicle Narrator' });
        } else {
          const ch = this.roleplay.brain.getCharacter(cid);
          const sample = cid === 'aliya_jamiyeva'
            ? 'Our granaries hold nineteen hundred tonnes, Eldar. Stand close to the hearth while snow seals the pass.'
            : (cid === 'ysra_hald'
              ? 'Skeld warships hold the outer reef at dawn. Name your terms, Grand Duke.'
              : 'The Direwolf King keeps his own counsel, Garamov. Hold the frost line.');
          voiceNarrator.speakParleyMessage(sample, ch);
        }
      } else if (action === 'read-text') {
        const txt = actEl.dataset.readText || '';
        const lbl = actEl.dataset.label || 'Chronicle Narrator';
        const ch = actEl.dataset.char ? this.roleplay.brain.getCharacter(actEl.dataset.char) : null;
        if (txt) {
          voiceNarrator.readText(txt, { label: lbl, character: ch });
        }
      } else if (action === 'read-intent') {
        audio.playClick();
        this.parleyThought = this.roleplay.brain.readInnerThought(actEl.dataset.id);
        this.renderActiveParley();
      } else if (action === 'ask-companion-whisper') {
        audio.playClick();
        const cid = actEl.dataset.char || this.activeParley?.character?.id;
        if (cid && this.activeParley) {
          const hint = this.parleyBridgeState?.lastPlayerPrompt?.text || '';
          const whisper = this.roleplay.askCoLocatedCompanionWhisper(cid, hint);
          if (!whisper) { this.showFeedback("No relevant adviser dispatch is available."); return; }
          this.activeParley.interjection = whisper;
          this.renderActiveParley();
          const pane = document.getElementById('parleyScrollPane');
          if (pane) pane.scrollTop = pane.scrollHeight;
        }
      } else if (action === 'speak-topic') {
        audio.playSealStamp();
        const cid = actEl.dataset.char;
        const prev = this.sim.state.npcMemories?.[cid] || { trust: 50, standing: 50, deterrence: 50 };
        const res = this.roleplay.resolveStanceChoice(cid, actEl.dataset.topic, this.activeStance);
        const nextRec = this.sim.state.npcMemories?.[cid] || prev;
        this.parleyBridgeState.lastDelta = {
          trust: Math.round((nextRec.trust ?? 50) - (prev.trust ?? 50)),
          standing: Math.round((nextRec.standing ?? 50) - (prev.standing ?? 50)),
          deterrence: Math.round((nextRec.deterrence ?? 50) - (prev.deterrence ?? 50))
        };
        this.parleyTranscript.push(res.reply);
        this.activeParley = this.roleplay.openParley(cid);
        this.renderActiveParley();
        if (getVoiceSettings().autoVoice && res.reply) {
          voiceNarrator.speakParleyMessage(res.reply, this.activeParley?.character);
        }
      } else if (action === 'present-evidence') {
        audio.playSealStamp();
        const cid = actEl.dataset.char;
        const prev = this.sim.state.npcMemories?.[cid] || { trust: 50, standing: 50, deterrence: 50 };
        const res = this.roleplay.presentEvidenceCard(cid, actEl.dataset.card);
        if (res) {
          const nextRec = this.sim.state.npcMemories?.[cid] || prev;
          this.parleyBridgeState.lastDelta = {
            trust: Math.round((nextRec.trust ?? 50) - (prev.trust ?? 50)),
            standing: Math.round((nextRec.standing ?? 50) - (prev.standing ?? 50)),
            deterrence: Math.round((nextRec.deterrence ?? 50) - (prev.deterrence ?? 50))
          };
          this.parleyTranscript.push(res.reply);
          this.activeParley = this.roleplay.openParley(cid);
          this.renderActiveParley();
          if (getVoiceSettings().autoVoice && res.reply) {
            voiceNarrator.speakParleyMessage(res.reply, this.activeParley?.character);
          }
        }
      } else if (action === 'mixer-prev-track') {
        audio.playPrevTrack();
        this.openAudioMixerModal();
      } else if (action === 'mixer-next-track') {
        audio.playNextTrack(this.mixerMoodFilter || 'all');
        this.openAudioMixerModal();
      } else if (action === 'mixer-toggle-play') {
        audio.toggleMusicPlayback();
        this.openAudioMixerModal();
      } else if (action === 'mixer-toggle-shuffle') {
        audio.toggleShuffle();
        this.openAudioMixerModal();
      } else if (action === 'mixer-cycle-repeat') {
        audio.playClick();
        audio.cycleRepeatMode();
        this.openAudioMixerModal();
      } else if (action === 'mixer-toggle-contextual') {
        audio.playClick();
        audio.setContextualMusicEnabled(!audio.contextualMusicEnabled);
        this.openAudioMixerModal();
      } else if (action === 'mixer-set-ambience') {
        audio.playClick();
        const aid = actEl.dataset.ambience || 'off';
        if (aid === 'off') audio.stopAmbience();
        else audio.startAmbience(aid);
        this._syncSoundscapeHUD?.();
        this.openAudioMixerModal();
      } else if (action === 'mixer-toggle-synth') {
        audio.toggleSoundscape();
        this._syncSoundscapeHUD?.();
        this.openAudioMixerModal();
      } else if (action === 'mixer-soundscape-reset') {
        audio.resetSoundscapeLayers();
        this.openAudioMixerModal();
        this.showFeedback(`Reset ${audio.getSoundscapePresetMeta().label} layer mix`);
      } else if (action === 'mixer-filter-mood') {
        audio.playClick();
        this.mixerMoodFilter = actEl.dataset.mood || 'all';
        this.openAudioMixerModal();
      } else if (action === 'mixer-play-track') {
        const tid = actEl.dataset.trackId;
        if (tid) audio.setMusicTrack(tid);
        this.openAudioMixerModal();
      } else if (action === 'launch-battle') {
        audio.playWarHorn();
        this.openBattleTable(actEl.dataset.scenario, actEl.dataset.location || null);
      } else if (action === 'export-illuminated-chronicle') {
        audio.playSealStamp();
        const html = this.sim.buildIlluminatedChronicleExport();
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `blackthorne-chronicle-day-${this.sim.state.meta.totalDaysElapsed + 1}.html`;
        a.click();
        URL.revokeObjectURL(url);
        this.showFeedback('Exported Blackthorne Illuminated Chronicle (.html).');
      } else if (action === 'save-slot') {
        audio.playSealStamp();
        const slot = actEl.dataset.slot;
        const label = `${slot.toUpperCase()} · Day ${this.sim.state.meta.totalDaysElapsed + 1} (${this.sim.getFormattedDate().split('·')[0].trim()})`;
        const res = await saveGameSlot(slot, label, this.sim.exportSnapshot());
        await this.refreshSaveList();
        if (res?.ok) {
          this.showFeedback(`Saved chronicle to ${slot.toUpperCase()} (${res.backend}).`);
        } else {
          this.showFeedback(res?.error || `Failed to save chronicle to ${slot.toUpperCase()}.`);
        }
        if (this.activeDrawerId === 'saves') this.renderDrawer();
      } else if (action === 'load-slot') {
        audio.playSealStamp();
        const rec = await loadGameSlot(actEl.dataset.slot);
        if (rec?.ok && rec.data) {
          this.sim.importSnapshot(rec.data);
          if (this.mapRenderer?.terrainBaker) {
            this.mapRenderer.terrainBaker.polityOverlayKey = '';
            this.mapRenderer.terrainBaker.overviewKey = '';
            this.mapRenderer.terrainBaker.fogMaskKey = '';
          }
          this.markMapDirty();
          this.showFeedback(`Loaded chronicle: ${rec.label || rec.slotId}`);
          this.refreshHUD();
          this.refreshOutlinerOnly();
        } else {
          this.showFeedback(rec?.error || `Could not load chronicle slot ${actEl.dataset.slot}.`);
        }
      } else if (action === 'duplicate-slot') {
        audio.playSealStamp();
        const res = await duplicateGameSlot(actEl.dataset.slot);
        await this.refreshSaveList();
        this.showFeedback(res.ok ? `Duplicated chronicle into ${res.slotId}.` : (res.error || 'Could not duplicate save.'));
        if (this.activeDrawerId === 'saves') this.renderDrawer();
      } else if (action === 'export-slot') {
        audio.playClick();
        const rec = await loadGameSlot(actEl.dataset.slot);
        if (rec?.ok && rec.data) {
          triggerJsonExport(rec.data, `black-warrant-${actEl.dataset.slot}.json`);
          this.showFeedback(`Exported ${rec.label || actEl.dataset.slot} JSON file.`);
        } else {
          this.showFeedback(rec?.error || `Could not export chronicle slot ${actEl.dataset.slot}.`);
        }
      } else if (action === 'delete-slot') {
        if (!this.confirmDestructiveAction(actEl, `delete-slot:${actEl.dataset.slot}`, `Click Delete again within 5s to permanently erase chronicle slot "${actEl.dataset.slot}".`)) {
          return;
        }
        audio.playClick();
        const res = await deleteGameSlot(actEl.dataset.slot);
        await this.refreshSaveList();
        this.showFeedback(res.ok ? `Deleted chronicle slot ${actEl.dataset.slot}.` : (res.error || 'Could not delete save.'));
        if (this.activeDrawerId === 'saves') this.renderDrawer();
      } else if (action === 'export-save') {
        triggerJsonExport(this.sim.exportSnapshot(), `black-warrant-day-${this.sim.state.meta.totalDaysElapsed + 1}.json`);
        this.showFeedback('Exported portable JSON chronicle file.');
      } else if (action === 'open-timelapse') {
        audio.playClick();
        document.getElementById('pauseModal')?.classList.remove('open');
        this.openTimelapseModal();
      } else if (action === 'timelapse-toggle-play') {
        this._timelapsePlaying = !this._timelapsePlaying;
        const btn = document.getElementById('timelapsePlayBtn');
        if (btn) btn.textContent = this._timelapsePlaying ? '⏸ Pause' : '▶ Play';
        if (this._timelapsePlaying) this._stepTimelapsePlayback();
      } else if (action === 'timelapse-speed') {
        this._timelapseSpeed = Math.max(1, Number(actEl.dataset.speed) || 1);
        this.showFeedback(`Timelapse speed set to ${this._timelapseSpeed}×.`);
      } else if (action === 'open-battle-replay') {
        audio.playClick();
        this.closeModal();
        this.closeDrawer();
        this.openBattleReplayViewer(actEl.dataset.replayId || null);
      } else if (action === 'close-battle-replay') {
        audio.playClick();
        this.closeBattleReplayViewer();
      } else if (action === 'replay-toggle-play') {
        audio.playClick();
        if (this._battleReplayState?.active) {
          this._battleReplayState.playing = !this._battleReplayState.playing;
          if (this._battleReplayState.playing && this._battleReplayState.timeSec >= (this._battleReplayState.replay?.durationSec || 1) - 0.1) {
            this._battleReplayState.timeSec = 0;
          }
          const btn = document.getElementById('btrPlayBtn');
          if (btn) {
            btn.textContent = this._battleReplayState.playing ? 'Pause' : 'Play';
            btn.setAttribute('aria-label', this._battleReplayState.playing ? 'Pause tactical replay' : 'Play tactical replay');
          }
          if (this._battleReplayState.playing) this._startBattleReplayLoop();
          else this._stopBattleReplayLoop();
        }
      } else if (action === 'replay-speed') {
        audio.playClick();
        if (this._battleReplayState?.active) {
          this._battleReplayState.speed = Math.max(0.5, Number(actEl.dataset.speed) || 1);
          this._renderBattleReplayDock();
        }
      } else if (action === 'replay-step') {
        audio.playClick();
        if (this._battleReplayState?.active && this._battleReplayState.replay) {
          const delta = Number(actEl.dataset.delta) || 0;
          const dur = Math.max(1, Number(this._battleReplayState.replay.durationSec || 1));
          this._battleReplayState.playing = false;
          this._stopBattleReplayLoop();
          this._battleReplayState.timeSec = Math.max(0, Math.min(dur, (this._battleReplayState.timeSec || 0) + delta));
          this._syncBattleReplayFrame();
        }
      } else if (action === 'replay-jump-time') {
        audio.playClick();
        if (this._battleReplayState?.active && this._battleReplayState.replay) {
          const t = Number(actEl.dataset.time) || 0;
          const dur = Math.max(1, Number(this._battleReplayState.replay.durationSec || 1));
          this._battleReplayState.playing = false;
          this._stopBattleReplayLoop();
          this._battleReplayState.timeSec = Math.max(0, Math.min(dur, t));
          this._syncBattleReplayFrame();
        }
      } else if (action === 'replay-toggle-layer') {
        audio.playClick();
        const layer = actEl.dataset.layer;
        if (this._battleReplayState?.active && ['showTrails', 'showVectors', 'showCasualtyMarkers'].includes(layer)) {
          this._battleReplayState[layer] = !this._battleReplayState[layer];
          this._renderBattleReplayDock();
          this.markMapDirty();
        }
      } else if (action === 'replay-center-map') {
        audio.playClick();
        const r = this._battleReplayState?.replay;
        if (r && this.mapRenderer) {
          this.mapRenderer.centerOn(r.worldX, r.worldY, Math.max(0.95, this.mapRenderer.scale), true);
          this.markMapDirty();
        }
      } else if (action === 'open-family-tree') {
        audio.playClick();
        this.openFamilyTreeModal();
      } else if (action === 'family-select-node') {
        audio.playClick();
        this.openFamilyTreeModal({
          ...(this._familyTreeState || {}),
          selectedNodeId: actEl.dataset.nodeId
        });
      } else if (action === 'family-switch-tab') {
        audio.playClick();
        this.openFamilyTreeModal({
          ...(this._familyTreeState || {}),
          tab: actEl.dataset.tab || 'tree'
        });
      } else if (action === 'family-switch-lineage') {
        audio.playClick();
        const lineageId = actEl.dataset.lineage === 'valedorn' ? 'valedorn' : 'garamov';
        this.openFamilyTreeModal({
          ...(this._familyTreeState || {}),
          lineageId,
          selectedNodeId: lineageId === 'valedorn' ? 'eldar_throne_claim' : 'eldar_garamov'
        });
      } else if (action === 'family-open-dossier') {
        audio.playClick();
        const cid = actEl.dataset.id;
        if (cid) this.openCharacterDossierModal(cid);
      } else if (action === 'family-open-parley') {
        audio.playClick();
        const cid = actEl.dataset.id;
        if (cid) this.openParleyStage(cid);
      } else if (action === 'family-draft-pact') {
        audio.playSealStamp();
        const res = this.sim.enqueueCommand({ type: 'DRAFT_MARRIAGE_CONTRACT', candidateId: actEl.dataset.id });
        if (res?.message) this.showFeedback(res.message);
        this.refreshHUD();
        this.openFamilyTreeModal({ ...(this._familyTreeState || {}), tab: 'pacts' });
      } else if (action === 'family-rose-garden') {
        audio.playClick();
        const res = this.sim.enqueueCommand({ type: 'VISIT_ROSE_GARDEN', kind: 'rose_garden' });
        if (res?.message) this.showFeedback(res.message);
        this.refreshHUD();
        this.openFamilyTreeModal({ ...(this._familyTreeState || {}), tab: 'pacts' });
      } else if (action === 'family-open-dynasty-drawer') {
        audio.playClick();
        this.closeModal();
        this.openDrawer('dynasty');
      } else if (action === 'export-annals-html' || action === 'export-annals-md') {
        audio.playSealStamp();
        const isMd = action === 'export-annals-md';
        const content = isMd ? buildSovereignAnnalsMarkdown(this.sim.state) : buildSovereignAnnalsHTML(this.sim.state);
        const blob = new Blob([content], { type: isMd ? 'text/markdown;charset=utf-8' : 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const seedCode = formatCampaignSeedCode(this.sim.state.meta?.seed || 424242);
        a.download = `black-warrant-annals-${seedCode}-day-${(this.sim.state.meta.totalDaysElapsed || 0) + 1}.${isMd ? 'md' : 'html'}`;
        a.click();
        URL.revokeObjectURL(url);
        this.showFeedback(`Exported Sovereign Annals Book (${isMd ? '.md' : '.html'}).`);
      } else if (action === 'export-war-record-md') {
        audio.playSealStamp();
        const md = buildChronologicalWarRecordMarkdown(this.sim.state);
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const seedCode = formatCampaignSeedCode(this.sim.state.meta?.seed || 424242);
        a.download = `black-warrant-war-record-${seedCode}-day-${(this.sim.state.meta.totalDaysElapsed || 0) + 1}.md`;
        a.click();
        URL.revokeObjectURL(url);
        this.showFeedback('Exported Chronological War Record (.md).');
      } else if (action === 'export-battle-log-txt') {
        audio.playSealStamp();
        const txt = buildBattleLogText(this.sim.state);
        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = buildBattleLogFilename(this.sim.state);
        a.click();
        URL.revokeObjectURL(url);
        this.showFeedback('Exported Campaign Battle Log (.txt).');
      } else if (action === 'export-war-record-pdf') {
        audio.playSealStamp();
        const pdfBytes = buildChronologicalWarRecordPDF(this.sim.state);
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const seedCode = formatCampaignSeedCode(this.sim.state.meta?.seed || 424242);
        a.download = `black-warrant-war-record-${seedCode}-day-${(this.sim.state.meta.totalDaysElapsed || 0) + 1}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        this.showFeedback('Exported Chronological War Record (.pdf).');
      } else if (action === 'open-treaty-drafter') {
        audio.playClick();
        this.treatyDraftState = { targetPolityId: actEl.dataset.polity || 'valedorn', clauses: ['grain_import_quota', 'customs_toll_schedule'], sweetenerSM: 0 };
        this.openTreatyDrafterModal();
      } else if (action === 'toggle-treaty-clause') {
        audio.playClick();
        const cl = actEl.dataset.clause;
        if (!this.treatyDraftState) this.treatyDraftState = { targetPolityId: 'valedorn', clauses: [], sweetenerSM: 0 };
        const polSel = document.getElementById('treatyPolitySelect');
        const swSel = document.getElementById('treatySweetenerSelect');
        if (polSel) this.treatyDraftState.targetPolityId = polSel.value;
        if (swSel) this.treatyDraftState.sweetenerSM = Number(swSel.value) || 0;
        const idx = this.treatyDraftState.clauses.indexOf(cl);
        if (idx >= 0) this.treatyDraftState.clauses.splice(idx, 1);
        else this.treatyDraftState.clauses.push(cl);
        this.openTreatyDrafterModal();
      } else if (action === 'seal-treaty-draft') {
        audio.playSealStamp();
        const polSel = document.getElementById('treatyPolitySelect');
        const swSel = document.getElementById('treatySweetenerSelect');
        const draft = this.treatyDraftState || { targetPolityId: 'valedorn', clauses: ['grain_import_quota'], sweetenerSM: 0 };
        if (polSel) draft.targetPolityId = polSel.value;
        if (swSel) draft.sweetenerSM = Number(swSel.value) || 0;
        this.sim.enqueueCommand({
          type: 'SEAL_TREATY',
          targetPolityId: draft.targetPolityId,
          clauses: [...draft.clauses],
          sweetenerSM: draft.sweetenerSM
        });
        this.refreshHUD();
        this.openTreatyDrafterModal();
      } else if (action === 'repair-greybridge') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'REPAIR_GREYBRIDGE' });
        this.refreshHUD();
        this.renderDrawer();
      } else if (action === 'fortify-watch-station') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'FORTIFY_WATCH_STATION' });
        this.refreshHUD();
        this.renderDrawer();
      } else if (action === 'run-cipher-sweep') {
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'RUN_CIPHER_SWEEP' });
        this.refreshHUD();
        this.renderDrawer();
      } else if (action === 'open-great-gathering') {
        audio.playWarHorn();
        this.openGreatGatheringModal();
      } else if (action === 'open-war-council') {
        audio.playWarHorn();
        this.openWarCouncilModal();
      } else if (action === 'summon-vassal-commander') {
        const commanderId = actEl.dataset.commanderId;
        if (commanderId) {
          const res = this.sim.enqueueCommand({ type: 'SUMMON_VASSAL_COMMANDER', commanderId });
          if (res?.ok) audio.playSealStamp();
          const backdrop = document.getElementById('modalBackdrop');
          if (backdrop && backdrop.classList.contains('open')) {
            backdrop.innerHTML = renderWarCouncilHTML(this.lastWarCouncilResult, false, this.sim);
          }
          this.refreshHUD();
        }
      } else if (action === 'issue-military-directive') {
        const directiveId = actEl.dataset.directiveId;
        if (directiveId) {
          const res = this.sim.enqueueCommand({ type: 'ISSUE_MILITARY_DIRECTIVE', directiveId });
          if (res?.ok) audio.playSealStamp();
          const backdrop = document.getElementById('modalBackdrop');
          if (backdrop && backdrop.classList.contains('open')) {
            backdrop.innerHTML = renderWarCouncilHTML(this.lastWarCouncilResult, false, this.sim);
          }
          this.refreshHUD();
        }
      } else if (action === 'cast-summit-roll-call') {
        audio.playSealStamp();
        const stanceSel = document.getElementById('summitStanceSelect');
        const stanceId = stanceSel ? stanceSel.value : 'sovereign_law';
        const res = castGreatGatheringRollCall(this.sim, { stanceId });
        if (!res.ok) {
          this.showFeedback(res.reason || 'Great Gathering roll call blocked.');
        } else {
          this.showFeedback(res.recognized ? 'High Throne 4-of-7 Quorum Achieved!' : `Roll Call tallied: ${res.summit.authenticatedVotes}/7 authenticated seals.`);
          this.refreshHUD();
          if (this.activeDrawerId === 'diplomacy') this.renderDrawer();
          const backdrop = document.getElementById('modalBackdrop');
          if (backdrop) backdrop.innerHTML = renderGreatGatheringSummitHTML(res.summit, res);
        }
      } else if (action === 'tutorial-prev') {
        audio.playClick();
        this.onboarding?.previousBeat();
        this.sim.state.tutorialStep = this.onboarding ? this.onboarding.index : Math.max(0, (this.sim.state.tutorialStep || 0) - 1);
        this.renderTutorial();
      } else if (action === 'tutorial-next') {
        audio.playClick();
        const nextBeat = this.onboarding?.completeCurrentBeat('manual_next');
        this.sim.state.tutorialStep = nextBeat ? this.onboarding.index : -1;
        this.renderTutorial();
      } else if (action === 'tutorial-show-me' || action === 'onboarding-cta') {
        audio.playClick();
        const cta = actEl.dataset.cta || this.onboarding?.getCurrentBeat()?.ctaAction || '';
        if (cta === 'focus_frostgate') {
          this.entityNav?.focusLocation('frostgate', { openLocationDossier: true });
          this.notifyOnboardingAction('inspect_settlement_or_pan');
        } else if (cta === 'open_military') {
          this.openDrawer('military');
        } else if (cta === 'parley_vane') {
          this.openParleyStage('vane_garamov');
        } else if (cta === 'open_drill') {
          this.openBattleTable('greybridge_crossing', 'greybridge');
        } else if (cta === 'seal_save') {
          await this.quickSave();
          this.sim.state.meta.paused = false;
          this.refreshClockUI();
        } else {
          const beat = this.onboarding?.getCurrentBeat();
          if (beat?.drawerTarget) this.openDrawer(beat.drawerTarget);
        }
      } else if (action === 'tutorial-toggle-collapse') {
        audio.playClick();
        this.tutorialCollapsed = !this.tutorialCollapsed;
        this.renderTutorial();
      } else if (action === 'tutorial-dismiss') {
        audio.playClick();
        this.onboarding?.skip();
        this.sim.state.tutorialStep = -1;
        this.tutorialCollapsed = false;
        this.renderTutorial();
      } else if (action === 'tutorial-resume') {
        audio.playClick();
        this.sim.state.meta.paused = true;
        this.onboarding?.start();
        this.sim.state.tutorialStep = 0;
        this.refreshClockUI();
        this.renderTutorial();
      } else if (action === 'set-guidance-level') {
        audio.playClick();
        const level = actEl.dataset.level || 'standard';
        if (['guided', 'standard', 'expert'].includes(level)) {
          this.sim.state.meta.guidanceLevel = level;
          this.showFeedback(`Advisory guidance level set to ${level.charAt(0).toUpperCase() + level.slice(1)}.`);
          if (this.activeDrawerId) this.renderDrawer();
          this.renderTutorial();
        }
      } else if (action === 'open-chronicle-book') {
        audio.playClick();
        this.openChronicleBookModal({ tab: actEl.dataset.bookTab || 'novel' });
      } else if (action === 'open-chronicle-chapter') {
        audio.playClick();
        this.openChronicleBookModal({ tab: 'novel', chapterNum: Number(actEl.dataset.chapter) || 1 });
      } else if (action === 'book-tab') {
        audio.playClick();
        this.bookReaderState.tab = actEl.dataset.tab || 'novel';
        this.renderActiveBookReader();
      } else if (action === 'book-chapter') {
        audio.playClick();
        const requestedChapter = Number(actEl.dataset.chapter);
        if (CHRONICLE_BOOK_CHAPTERS.some(chapter => chapter.number === requestedChapter)) {
          this.bookReaderState.chapterNum = requestedChapter;
        }
        this.renderActiveBookReader();
      } else if (action === 'book-part-filter') {
        audio.playClick();
        this.bookReaderState.partId = actEl.dataset.part || 'all';
        this.renderActiveBookReader();
      } else if (action === 'book-prev-next') {
        audio.playClick();
        const dir = Number(actEl.dataset.dir) || 0;
        const currentIndex = Math.max(0, CHRONICLE_BOOK_CHAPTERS.findIndex(chapter => chapter.number === this.bookReaderState.chapterNum));
        const nextIndex = Math.max(0, Math.min(CHRONICLE_BOOK_CHAPTERS.length - 1, currentIndex + dir));
        this.bookReaderState.chapterNum = CHRONICLE_BOOK_CHAPTERS[nextIndex]?.number ?? 1;
        this.renderActiveBookReader();
      } else if (action === 'ending-continue-sandbox') {
        audio.playClick();
        this.closeModal();
        this.showFeedback('Sandbox chronicle continues under your sovereign command.');
      } else if (action === 'ending-export-chronicle') {
        audio.playSealStamp();
        if (typeof this.sim.buildIlluminatedChronicleExport === 'function') {
          const html = this.sim.buildIlluminatedChronicleExport();
          const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `blackthorne-chronicle-day-${this.sim.state.meta.totalDaysElapsed + 1}.html`;
          a.click();
          URL.revokeObjectURL(url);
          this.showFeedback('Exported Blackthorne Illuminated Chronicle (.html).');
        } else {
          triggerJsonExport(this.sim.exportSnapshot(), `black-warrant-chronicle-day-${this.sim.state.meta.totalDaysElapsed + 1}.json`);
          this.showFeedback('Exported Illuminated Campaign Chronicle JSON.');
        }
      } else if (action === 'ending-new-campaign') {
        audio.playSealStamp();
        this.closeModal();
        this.startNewCampaign();
      } else if (action === 'resolve-frontier-interception') {
        audio.playSealStamp();
        const interceptionId = actEl.dataset.interceptionId || '';
        const decision = actEl.dataset.decision || 'escort_frostgate';
        this.closeModal();
        this.sim.enqueueCommand({ type: 'RESOLVE_FRONTIER_INTERCEPTION', interceptionId, decision });
        this.refreshHUD();
      } else if (action === 'seal-council-motion') {
        const idx = Number(actEl.dataset.motionIdx);
        const motion = this.lastWarCouncilResult?.responses?.[idx]?.motion;
        if (motion && motion.command) {
          const execRes = this.roleplay.sealCouncilMotion(motion);
          if (execRes.status === 'open_parley' && execRes.characterId) {
            audio.playSealStamp();
            this.closeModal();
            this.openParley(execRes.characterId);
            return;
          }
          motion.lastExecutionStatus = execRes.status;
          motion.lastExecutionMessage = execRes.message;
          const backdrop = document.getElementById('modalBackdrop');
          if (backdrop && this.lastWarCouncilResult && backdrop.classList.contains('open')) {
            backdrop.innerHTML = renderWarCouncilHTML(this.lastWarCouncilResult, false, this.sim);
          }
          this.refreshHUD();
          if (execRes.status === 'applied' || execRes.status === 'executed') {
            audio.playSealStamp();
            this.showFeedback(`Sealed War Council Motion: ${motion.label} — ${execRes.message}`);
          } else if (execRes.status === 'queued') {
            audio.playSealStamp();
            this.showFeedback(`Queued War Council Motion: ${motion.label} (${execRes.message})`);
          } else if (execRes.status === 'duplicate') {
            this.showFeedback(`Motion Already Active: ${execRes.message}`);
          } else {
            this.showFeedback(`Motion Rejected: ${execRes.message}`);
          }
        }
      }
    });

    // Live search inputs inside Encyclopedia (1,019 Story Cards), Character (1,000 Skills) & Book I Reader
    document.addEventListener('input', (e) => {
      if (e.target && e.target.matches && e.target.matches('[data-court-search]')) {
        updateCourtPresenceFilter(e.target.closest('[data-court-root]'));
      } else if (e.target && e.target.id === 'cardSearchInput') {
        const pos = e.target.selectionStart;
        this.uiFilters.cardQuery = e.target.value;
        this.renderDrawer();
        const restored = document.getElementById('cardSearchInput');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      } else if (e.target && e.target.id === 'skillSearchInput') {
        const pos = e.target.selectionStart;
        this.uiFilters.skillQuery = e.target.value;
        this.renderDrawer();
        const restored = document.getElementById('skillSearchInput');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      } else if (e.target && e.target.id === 'bookSearchInput') {
        const pos = e.target.selectionStart;
        this.bookReaderState.query = e.target.value;
        this.renderActiveBookReader();
        const restored = document.getElementById('bookSearchInput');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      } else if (e.target && e.target.id === 'dramatisSearchInput') {
        const pos = e.target.selectionStart;
        this.bookReaderState.dramatisQuery = e.target.value;
        this.renderActiveBookReader();
        const restored = document.getElementById('dramatisSearchInput');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      } else if (e.target && e.target.id === 'chronicleSearchInput') {
        const pos = e.target.selectionStart;
        this.uiFilters.chronicleQuery = e.target.value;
        this.uiFilters.highlightEventId = null;
        this.renderDrawer();
        const restored = document.getElementById('chronicleSearchInput');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      } else if (e.target && e.target.id === 'locationBrowserSearch') {
        const pos = e.target.selectionStart;
        this.uiFilters.locBrowserQuery = e.target.value;
        this.refreshOutlinerOnly(true);
        const restored = document.getElementById('locationBrowserSearch');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      } else if (e.target && e.target.dataset?.action === 'mixer-volume') {
        const ch = e.target.dataset.channel;
        const val = Math.max(0, Math.min(1, Number(e.target.value) / 100));
        audio.setVolume(ch, val);
        const valEl = e.target.parentElement?.querySelector('strong');
        if (valEl) valEl.textContent = `${Math.round(val * 100)}%`;
      } else if (e.target && e.target.dataset?.action === 'mixer-soundscape-layer-vol') {
        const layer = e.target.dataset.layer;
        const val = Math.max(0, Math.min(1, Number(e.target.value) / 100));
        audio.setSoundscapeLayer(layer, { volume: val });
        const valEl = e.target.parentElement?.querySelector('strong');
        if (valEl) valEl.textContent = `${Math.round(val * 100)}%`;
      } else if (e.target && e.target.dataset?.action === 'mixer-soundscape-layer-freq') {
        const layer = e.target.dataset.layer;
        const hz = Number(e.target.value);
        const layers = audio.setSoundscapeLayer(layer, { frequency: hz });
        const valEl = e.target.parentElement?.querySelector('strong');
        if (valEl && layers?.[layer]) valEl.textContent = `${Math.round(layers[layer].frequency)} Hz`;
      } else if (e.target && e.target.id === 'encyclopediaLocationSearch') {
        const pos = e.target.selectionStart;
        this.uiFilters.encLocationQuery = e.target.value;
        this.renderDrawer();
        const restored = document.getElementById('encyclopediaLocationSearch');
        if (restored) {
          restored.focus();
          restored.setSelectionRange(pos, pos);
        }
      }
    });

    // Free-Text Decree, Parley Chat, War Council & Writ Drafter submit handlers
    document.addEventListener('submit', async (e) => {
      if (e.target && e.target.id === 'decreeForm') {
        e.preventDefault();
        const inp = document.getElementById('decreeInput');
        if (!inp || !inp.value.trim()) return;
        audio.playSealStamp();
        this.sim.enqueueCommand({ type: 'FREE_TEXT_DECREE', text: inp.value.trim() });
        inp.value = '';
        this.renderDrawer();
      } else if (e.target && e.target.id === 'parleyFreeTextForm') {
        e.preventDefault();
        const charId = e.target.dataset.char;
        const inp = document.getElementById('parleyFreeTextInput');
        if (!inp || !inp.value.trim() || !charId) return;
        const msg = inp.value.trim();
        inp.value = '';
        await this.handleFreeTextParley(charId, msg);
      } else if (e.target && e.target.id === 'warCouncilForm') {
        e.preventDefault();
        const inp = document.getElementById('warCouncilInput');
        const q = inp?.value?.trim();
        if (!q) return;
        const backdrop = document.getElementById('modalBackdrop');
        backdrop.innerHTML = renderWarCouncilHTML(null, true, this.sim);
        const councilRes = await this.roleplay.conveneWarCouncil(undefined, q, (_entry, partial) => {
          backdrop.innerHTML = renderWarCouncilHTML({ question: q, responses: partial, rebuttals: [] }, partial.length < 4, this.sim);
        });
        this.lastWarCouncilResult = councilRes;
        backdrop.innerHTML = renderWarCouncilHTML(councilRes, false, this.sim);
        if (getVoiceSettings().autoVoice && Array.isArray(councilRes?.responses) && councilRes.responses.length) {
          voiceNarrator.speakSegments(councilRes.responses.map(r => {
            const ch = this.roleplay.brain.getCharacter(r.characterId);
            return {
              text: r.reply,
              voiceRole: 'character',
              characterId: ch?.id || r.characterId,
              gender: ch?.gender || 'male',
              pitchHz: ch?.pitchHz || 130,
              voiceStyle: ch?.voiceStyle || '',
              label: ch?.name || r.name
            };
          }));
        }
      } else if (e.target && e.target.id === 'warCouncilArbitrationForm') {
        e.preventDefault();
        const stanceSel = document.getElementById('councilStanceSelect');
        const decreeInp = document.getElementById('councilDecreeInput');
        const res = arbitrateWarCouncilDecree(this.sim, this.lastWarCouncilResult, {
          stanceId: stanceSel ? stanceSel.value : 'sovereign_law',
          decreeText: decreeInp ? decreeInp.value : ''
        });
        if (!res.ok) {
          this.showFeedback(res.reason);
        } else {
          audio.playSealStamp();
          if (this.lastWarCouncilResult) this.lastWarCouncilResult.arbitration = res;
          const backdrop = document.getElementById('modalBackdrop');
          if (backdrop) backdrop.innerHTML = renderWarCouncilHTML(this.lastWarCouncilResult, false, this.sim);
          this.refreshHUD();
          this.showFeedback(`Sovereign Decree sealed (${res.memoryWrites.length} council memories logged).`);
        }
      } else if (e.target && e.target.id === 'writDrafterForm') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const grantAccess = e.submitter?.value !== 'deny';
        audio.playSealStamp();
        const writRes = this.roleplay.stampFrontierWrit({
          recipientName: fd.get('recipientName'),
          polityId: fd.get('polityId'),
          crossingId: fd.get('crossingId'),
          durationDays: Number(fd.get('durationDays')),
          tariffPct: Number(fd.get('tariffPct')),
          grantAccess
        });
        document.getElementById('modalBackdrop').innerHTML = renderWritDrafterHTML(this.sim);
        this.showFeedback(writRes?.ok === false
          ? (writRes.reason || 'Frontier writ rejected.')
          : (grantAccess ? 'Stamped Black Wax Seal Entry Writ.' : 'Enforced Closed-Frontier denial.'));
      } else if (e.target && e.target.id === 'aiSettingsForm') {
        e.preventDefault();
        const fd = new FormData(e.target);
        const typedKey = String(fd.get('apiKey') || '').trim();
        const payload = {
          preset: fd.get('preset'),
          baseUrl: String(fd.get('baseUrl') || '').trim(),
          model: String(fd.get('model') || '').trim(),
          openrouterCustomModel: String(fd.get('openrouterCustomModel') || '').trim(),
          matureDialogue: Boolean(fd.get('matureDialogue')),
          strictEndpoint: Boolean(fd.get('strictEndpoint'))
        };
        if (typedKey) payload.apiKey = typedKey;
        const status = saveAIEngineSettings(payload);
        saveVoiceSettings({
          provider: String(fd.get('ttsProvider') || 'auto'),
          autoVoice: Boolean(fd.get('autoVoice')),
          narrateActions: Boolean(fd.get('narrateActions'))
        });
        this.showFeedback(`AI Engine active: ${status.label}`);
        this.closeModal();
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'declareWarPolitySelect') {
        const targetId = String(e.target.value || '');
        const cbSel = document.getElementById('declareWarCbSelect');
        if (cbSel) {
          const validCbs = Object.values(CASUS_BELLI_CATALOG).filter(cb =>
            targetId === 'hollow_crown' ? true : cb.id !== 'hollow_crown_suppression'
          );
          const defaultCbId = targetId === 'hollow_crown' ? 'hollow_crown_suppression' : 'border_claim';
          cbSel.innerHTML = '';
          for (const cb of validCbs) {
            const opt = document.createElement('option');
            opt.value = cb.id;
            opt.textContent = cb.label;
            if (cb.id === defaultCbId) opt.selected = true;
            cbSel.appendChild(opt);
          }
        }
        return;
      }
      if (e.target && e.target.dataset?.action === 'mixer-soundscape-preset') {
        const presetId = audio.setSoundscapePreset(e.target.value, { autoStart: audio.isSoundscapeActive() });
        const meta = audio.getSoundscapePresetMeta(presetId);
        this._syncSoundscapeHUD?.();
        this.openAudioMixerModal();
        this.showFeedback(`Soundscape Preset: ${meta.label}`);
        return;
      }
      if (e.target && e.target.id === 'parleyQuickModelSelect') {
        const [preset, model] = String(e.target.value || '').split('::');
        const p = AI_ENGINE_PRESETS[preset] || AI_ENGINE_PRESETS.openrouter;
        saveAIEngineSettings({ preset: p.id, baseUrl: p.baseUrl, model: model || p.model });
        this.parleyBridgeState.modeBadge = getGeminiBridgeStatus().modeBadge;
        this.renderActiveParley();
        this.showFeedback(`Switched AI model -> ${model || p.label}`);
        return;
      }
      if (e.target && e.target.id === 'chronicleCategorySelect') {
        this.uiFilters.chronicleCategory = e.target.value;
        this.uiFilters.highlightEventId = null;
        this.renderDrawer();
        return;
      }
      if (e.target && e.target.id === 'chronicleVerificationSelect') {
        this.uiFilters.chronicleVerification = e.target.value;
        this.uiFilters.highlightEventId = null;
        this.renderDrawer();
        return;
      }
      if (e.target && e.target.id === 'chroniclePolitySelect') {
        this.uiFilters.chroniclePolity = e.target.value;
        this.uiFilters.highlightEventId = null;
        this.renderDrawer();
        return;
      }
      if (e.target && e.target.id === 'chronicleCharacterSelect') {
        this.uiFilters.chronicleCharacter = e.target.value;
        this.uiFilters.highlightEventId = null;
        this.renderDrawer();
        return;
      }
      if (e.target && e.target.id === 'chronicleLocationSelect') {
        this.uiFilters.chronicleLocation = e.target.value;
        this.uiFilters.highlightEventId = null;
        this.renderDrawer();
        return;
      }
      if (e.target && e.target.id === 'locationBrowserPolity') {
        this.uiFilters.locBrowserPolity = e.target.value;
        this.refreshOutlinerOnly(true);
        return;
      }
      if (e.target && e.target.id === 'encyclopediaLocationPolity') {
        this.uiFilters.encLocationPolity = e.target.value;
        this.renderDrawer();
        return;
      }
      if (e.target && e.target.id === 'importSaveInput' && e.target.files?.[0]) {
        const reader = new FileReader();
        reader.onload = () => {
          try {
            this.sim.importSnapshot(reader.result);
            this.mapRenderer?.invalidateChunks?.();
            this.mapRenderer?.terrainBaker?.invalidateChunks?.();
            this.showFeedback('Imported JSON chronicle successfully.');
            this.refreshHUD(DIRTY_ALL);
            if (this.activeDrawerId) this.renderDrawer();
            this.markMapDirty();
          } catch (err) {
            this.showFeedback(`Import failed: ${err.message}`);
          }
        };
        reader.readAsText(e.target.files[0]);
      }
    });
  }

  bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      // Ctrl+Shift+K, Ctrl+P, or '/' opens Universal Command Palette; Ctrl+K stays dedicated to 1,000-Node Mastery Matrix
      if ((e.ctrlKey || e.metaKey) && ((e.shiftKey && e.key.toLowerCase() === 'k') || e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        if (document.body.dataset.state === 'playing') {
          this.commandPalette.open('');
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (document.body.dataset.state === 'playing' && !this.isModalCoveringMap()) {
          this.openDrawer('character');
          const inp = document.getElementById('skillSearchInput');
          if (inp) inp.focus();
        }
        return;
      }

      if (e.key !== 'Escape' && e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if (e.key === '/' && document.body.dataset.state === 'playing' && !this.activeBattle && !this.isModalCoveringMap()) {
        e.preventDefault();
        this.commandPalette.open('');
        return;
      }

      // Title screen handshake: Enter / Space starts immediately (only when no modal covers title)
      if (document.body.dataset.state === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !document.getElementById('modalBackdrop')?.classList.contains('open')) {
          e.preventDefault();
          this.startCampaign();
        }
        return;
      }

      // Tactical Battle Controls (Mount & Blade F1–F9, 0–4, Space, Backspace, Esc)
      if (this.activeBattle) {
        if (e.key === ' ') { e.preventDefault(); this.activeBattle.paused = !this.activeBattle.paused; this.updateBattleToolbar(); return; }
        if (e.key === 'Backspace') { e.preventDefault(); this.activeBattle.showRadar = !this.activeBattle.showRadar; return; }
        if (e.key === 'Escape') { e.preventDefault(); this.closeBattleTable(); return; }
        if (['0', '1', '2', '3', '4'].includes(e.key)) {
          this.activeBattle.selectDivision(Number(e.key));
          this.updateBattleToolbar();
          return;
        }
        if (/^F[1-9]$/.test(e.key)) {
          e.preventDefault();
          audio.playWarHorn();
          const line = this.activeBattle.issueOrder(e.key);
          if (line) this.showFeedback(line);
          this.updateBattleToolbar();
          return;
        }
        const abMap = { q: 'rally', w: 'brace', e: 'volley', r: 'wedge', t: 'sapper_charge' };
        const abId = abMap[e.key.toLowerCase()];
        if (abId && this.activeBattle.phase === 'active') {
          if (this.activeBattle.triggerAbility(abId)) {
            audio.playWarHorn();
            this.updateBattleToolbar();
          }
          return;
        }
        const officerMap = {
          z: 'cedric_shieldwall_lock',
          x: 'kael_rally_horns',
          v: 'aldwin_flank_screen',
          g: 'torren_ordered_withdrawal'
        };
        const offId = officerMap[e.key.toLowerCase()];
        if (offId) {
          if (this.activeBattle.phase !== 'active') {
            this.showFeedback('Click Start Engagement before issuing Senior Officer Commands.');
          } else {
            const res = this.activeBattle.triggerOfficerCommand(offId);
            if (res?.ok) {
              audio.playWarHorn();
              this.showFeedback(`${res.command.officerName}: ${res.command.label} (${res.remainingUses} charge${res.remainingUses === 1 ? '' : 's'} left).`);
              this.battleDirty = true;
              this.updateBattleToolbar();
            } else if (res?.reason) {
              this.showFeedback(res.reason);
            }
          }
        }
        return;
      }

      // Shared WCAG AA keyboard focus trap for active aria-modal dialogs
      if (e.key === 'Tab') {
        const activeBackdrop = ['pauseModal', 'battleModalBackdrop', 'modalBackdrop']
          .map(id => document.getElementById(id))
          .find(el => el && el.classList.contains('open'));
        const dialog = activeBackdrop?.querySelector('[role="dialog"][aria-modal="true"]') || activeBackdrop;
        if (dialog) {
          const focusables = [...dialog.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )].filter(el => el.offsetParent !== null);
          if (focusables.length > 0) {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
              e.preventDefault();
              last.focus();
              return;
            }
            if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
              e.preventDefault();
              first.focus();
              return;
            }
          }
        }
      }

      // Escape closes commandPalette -> modal -> drawer -> Sovereign Seat -> Pause Menu
      if (e.key === 'Escape') {
        const manuscriptReader = document.querySelector('[data-testid="dossier-manuscript-reader"]');
        if (manuscriptReader) {
          manuscriptReader.remove();
          e.preventDefault();
          return;
        }
        if (document.getElementById('pauseModal')?.classList.contains('open')) {
          this.togglePauseModal(false);
          e.preventDefault();
          return;
        }
        if (this.commandPalette?.isOpen()) {
          this.commandPalette.close();
        } else if (document.getElementById('modalBackdrop').classList.contains('open')) {
          this.closeModal();
        } else if (this._battleReplayState?.active) {
          this.closeBattleReplayViewer();
        } else if (this.activeDrawerId) {
          this.closeDrawer();
        } else if (this.activeViewMode === 'seat') {
          this.returnToRealmAtlas();
        } else {
          this.togglePauseModal();
        }
        return;
      }

      if (document.body.dataset.state !== 'playing') return;

      // Guard map/clock/drawer hotkeys whenever a modal, pause overlay, or command palette is open
      const modalOpen = document.getElementById('modalBackdrop')?.classList.contains('open')
        || document.getElementById('pauseModal')?.classList.contains('open')
        || Boolean(this.commandPalette?.isOpen());
      if (modalOpen) return;

      const kLower = e.key.toLowerCase();
      // Persistent Realm Atlas <-> Sovereign Seat (Blackthorne Keep) toggle [Home] or [Shift+H]
      // Leaves plain [V] free for Economy & Wealth lens and [H] free for Terrain lens
      if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'Home' || (e.shiftKey && kLower === 'h'))) {
        e.preventDefault();
        if (this.activeViewMode === 'seat') this.returnToRealmAtlas();
        else this.enterSovereignSeat();
        return;
      }

      // Inside Sovereign Seat: [E] toggles Great Hall Command Chamber War-Table Cockpit
      if (!e.altKey && !e.ctrlKey && !e.metaKey && kLower === 'e' && this.activeViewMode === 'seat') {
        e.preventDefault();
        audio.playClick();
        this.sovereignSeatTab = this.sovereignSeatTab === 'command_chamber' ? 'lords_hall' : 'command_chamber';
        this.renderSovereignSeatView();
        return;
      }

      // While walking inside L5 Living Settlement Grounds, reserve WASD & Arrows exclusively for movement
      if (this.l5Controller?.running && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(kLower)) {
        return;
      }

      // Alt+1..0, Alt+-, Alt+= Left Statecraft Rail shortcuts (browser-safe, zero F11/F12 collisions)
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const railMap = {
          Digit1: 'court',
          Digit2: 'realm',
          Digit3: 'dynasty',
          Digit4: 'pops',
          Digit5: 'budget',
          Digit6: 'production',
          Digit7: 'trade',
          Digit8: 'construction',
          Digit9: 'diplomacy',
          Digit0: 'intrigue',
          KeyQ: 'academy',
          Minus: 'military',
          Equal: 'chronicle'
        };
        const targetDrawer = railMap[e.code];
        if (targetDrawer) {
          e.preventDefault();
          if (this.activeDrawerId === targetDrawer) this.closeDrawer();
          else this.openDrawer(targetDrawer);
          return;
        }
      }

      // Free Tab for WCAG 2.1 Level A keyboard focus traversal; use Backquote (`) or ] for Outliner toggle
      if (e.key === '`' || e.key === ']') {
        e.preventDefault();
        document.getElementById('rightOutliner')?.classList.toggle('collapsed');
        return;
      }
      if (e.key === ' ') { e.preventDefault(); this.toggleClockPause(); return; }
      if (e.key === '1' || e.key === '2' || e.key === '3') { this.setClockSpeed(Number(e.key)); return; }
      if (e.key === 'F5') { e.preventDefault(); this.quickSave(); return; }
      if (e.key === 'F9') { e.preventDefault(); this.quickLoad(); return; }

      const k = e.key.toLowerCase();
      // Map lenses Q W E R T Y O U H K F Z X G V D (all 16 lenses bound, zero RPG hotkey conflicts)
      const lensMap = {
        q: 'political',
        w: 'locations_24k',
        e: 'frontier_writs',
        r: 'trade',
        t: 'supply',
        y: 'pops_unrest',
        o: 'parchment_atlas',
        u: 'electors',
        h: 'terrain',
        k: 'weather',
        f: 'fog_of_war',
        z: 'wars_occupation',
        x: 'diplomacy',
        g: 'claims_dejure',
        v: 'economy_wealth',
        d: 'military_garrison'
      };
      if (!e.altKey && !e.ctrlKey && !e.metaKey && lensMap[k]) { this.setLens(lensMap[k]); return; }

      // Bannerlord RPG Hotkeys
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (k === 'c') this.openDrawer('character');
      else if (k === 'i') this.openDrawer('inventory');
      else if (k === 'p' || k === 'b') this.openDrawer('military');
      else if (k === 'j') this.openDrawer('chronicle');
      else if (k === 'n') this.openDrawer('encyclopedia');
      else if (k === 'l') this.openDrawer('diplomacy');
      else if (k === 'm') {
        audio.playClick();
        const res = this.sim.enqueueCommand({ type: 'MAKE_CAMP' });
        this.showFeedback(res?.message || 'Black Banner pitched campaign camp (recovering fatigue & tending mounts).');
      }
    });

    window.addEventListener('blur', () => {
      this.dragState = null;
      this._activePointers = new Map();
      this._pinchPrevDist = null;
      this._longPressTimer = null;
      this.mapRenderer.activeStroke = null;
    });
  }

  syncMapLegendUI(lensId) {
    const id = lensId || this.mapRenderer?.lens || 'political';
    const focalPolityId = this.mapRenderer?.selectedDiplomacyPolityId || 'garamov_domain';
    const focalPolityName = POLITIES.find(p => p.id === focalPolityId)?.name || focalPolityId;
    const opts = id === 'diplomacy' ? { focalPolityId, focalPolityName } : {};
    const hudBox = document.getElementById('mapLegendBox');
    if (hudBox) hudBox.innerHTML = renderMapLegendHTML(id, true, opts);
    const outBox = document.getElementById('outlinerLegendHost');
    if (outBox) outBox.innerHTML = renderMapLegendHTML(id, false, opts);
    document.querySelectorAll('#quickLensBar .quick-lens-btn[data-lens], #moreLensBar .quick-lens-btn[data-lens]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.lens === id);
    });
    const moreBtn = document.getElementById('btnMoreLenses');
    const extraBar = document.getElementById('moreLensBar');
    if (moreBtn && extraBar) {
      const isExtraActive = Boolean(extraBar.querySelector(`.quick-lens-btn[data-lens="${id}"]`));
      moreBtn.classList.toggle('active', !extraBar.hidden || isExtraActive);
    }
  }

  openPeaceConferenceModal(warId) {
    const wars = this.sim?.state?.livingRealm?.activeWars || [];
    const war = wars.find(w => w.id === warId) || wars[0] || null;
    if (!war) {
      this.showFeedback('No active declared war requires a Peace Conference.');
      return;
    }
    const occupied = Object.values(this.sim.state.livingRealm?.settlementStates || {})
      .filter(st => st.occupation?.occupierPolityId === 'garamov_domain' && st.occupation?.warId === war.id)
      .map(st => st.id);
    this.peaceDraft = {
      warId: war.id,
      peaceType: 'negotiated',
      cedeHoldings: occupied,
      concedeHoldings: [],
      warReparationsSM: 0,
      releaseCaptives: false,
      truceDays: 360
    };
    this.renderPeaceConferenceModal();
  }

  renderPeaceConferenceModal() {
    if (!this.peaceDraft) return;
    const modal = document.getElementById('modalBackdrop');
    if (!modal) return;
    modal.innerHTML = renderPeaceConferenceModalHTML(this.sim, this.peaceDraft.warId, this.peaceDraft);
    modal.classList.add('open');
  }

  openFieldEngagementModal() {
    const eng = this.sim?.state?.logistics?.pendingFieldEngagement;
    if (!eng || eng.resolved) return;
    const modal = document.getElementById('modalBackdrop');
    if (!modal || modal.classList.contains('open')) return;
    this.sim.state.meta.paused = true;
    this.refreshClockUI();
    modal.innerHTML = renderFieldEngagementModalHTML(this.sim);
    modal.classList.add('open');
  }

  setLens(lensId) {
    this.mapRenderer.lens = lensId;
    this.markMapDirty();
    const grid = document.getElementById('mapLensGrid');
    if (grid) grid.innerHTML = renderMapLensesHTML(lensId);
    this.syncMapLegendUI(lensId);
  }

  toggleClockPause() {
    this.sim.state.meta.paused = !this.sim.state.meta.paused;
    this.markMapDirty();
    this.refreshClockUI();
  }

  setClockSpeed(spd) {
    this.sim.state.meta.speed = spd;
    this.sim.state.meta.paused = false;
    this.markMapDirty();
    this.refreshClockUI();
  }

  togglePauseModal(forceState = null) {
    const modal = document.getElementById('pauseModal');
    const shouldOpen = forceState !== null ? forceState : !modal.classList.contains('open');
    if (shouldOpen) {
      this._lastFocusedBeforePause = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.sim.state.meta.paused = true;
      document.body.dataset.state = 'paused';
      document.getElementById('pauseDays').textContent = String(this.sim.state.meta.totalDaysElapsed + 1);
      document.getElementById('pauseTreasury').textContent = `${Math.round(this.sim.state.economy.treasurySM).toLocaleString()} SM`;
      document.getElementById('pauseElectors').textContent = `${this.sim.getElectorSupportCount()} / 7`;
      modal.classList.add('open');
      modal.querySelector('button, [tabindex]:not([tabindex="-1"])')?.focus?.();
    } else {
      modal.classList.remove('open');
      document.body.dataset.state = 'playing';
      if (this._lastFocusedBeforePause?.isConnected) {
        try { this._lastFocusedBeforePause.focus(); } catch {}
      }
      this._lastFocusedBeforePause = null;
      this.markMapDirty();
    }
    this.refreshClockUI();
  }

  openDrawer(id) {
    this.activeDrawerId = id;
    this._drawerOpenedAt = Date.now();
    this._drawerActionTaken = false;
    telemetry.trackEvent(TELEMETRY_EVENTS.DRAWER_OPENED, { drawer: id });
    document.body.classList.add('drawer-open');
    const drawer = document.getElementById('statecraftDrawer');
    drawer.classList.add('open');
    document.querySelectorAll('.rail-btn').forEach(b => b.classList.toggle('active', b.dataset.drawer === id));
    document.querySelectorAll('.dock-btn').forEach(b => b.classList.toggle('active', b.dataset.dock === id));
    audio.playContextualMusic({ eventId: id });
    this.renderDrawer();
    const drawerBody = document.getElementById('drawerBody');
    if (drawerBody) drawerBody.scrollTop = 0;
    if (id === 'military' || id === 'trade' || id === 'budget' || id === 'production') {
      this.notifyOnboardingAction('open_economy_or_military');
    }
  }

  closeDrawer() {
    this.destroyDeepReach3D();
    if (this.activeDrawerId && this._drawerOpenedAt && !this._drawerActionTaken && (Date.now() - this._drawerOpenedAt) < 4000) {
      telemetry.trackEvent(TELEMETRY_EVENTS.DRAWER_ABANDONED, { drawer: this.activeDrawerId });
    }
    this.activeDrawerId = null;
    this._drawerOpenedAt = null;
    document.body.classList.remove('drawer-open');
    document.getElementById('statecraftDrawer').classList.remove('open');
    document.querySelectorAll('.rail-btn, .dock-btn').forEach(b => b.classList.remove('active'));
    this.markMapDirty();
  }

  renderDrawer() {
    if (!this.activeDrawerId) return;
    this.destroyDeepReach3D();
    const def = LEFT_DRAWERS.find(d => d.id === this.activeDrawerId)
      || BOTTOM_DOCK.find(b => b.id === this.activeDrawerId)
      || { label: 'Chronicle' };
    document.getElementById('drawerTitle').textContent = def.label;
    const bodyEl = document.getElementById('drawerBody');
    if (!bodyEl) return;
    const prevScroll = bodyEl.scrollTop;
    const activeEl = document.activeElement;
    const activeInDrawer = activeEl && bodyEl.contains(activeEl) ? activeEl : null;
    const activeId = activeInDrawer?.id || null;
    const selStart = activeInDrawer && typeof activeInDrawer.selectionStart === 'number' ? activeInDrawer.selectionStart : null;
    const selEnd = activeInDrawer && typeof activeInDrawer.selectionEnd === 'number' ? activeInDrawer.selectionEnd : null;

    bodyEl.innerHTML = renderDrawerContent(
      this.activeDrawerId,
      this.sim,
      this.saveListCache,
      this.uiFilters
    );
    bodyEl.scrollTop = prevScroll;
    if (activeId) {
      const nextInput = document.getElementById(activeId);
      if (nextInput) {
        nextInput.focus({ preventScroll: true });
        if (selStart !== null && typeof nextInput.setSelectionRange === 'function') {
          try { nextInput.setSelectionRange(selStart, selEnd ?? selStart); } catch {}
        }
      }
    }
  }

  captureAtlasCameraSnapshot() {
    if (!this.mapRenderer) return null;
    const outlinerBody = document.querySelector('#rightOutliner .outliner-body');
    this.atlasCameraSnapshot = {
      camX: this.mapRenderer.camX,
      camY: this.mapRenderer.camY,
      targetCamX: this.mapRenderer.targetCamX ?? this.mapRenderer.camX,
      targetCamY: this.mapRenderer.targetCamY ?? this.mapRenderer.camY,
      scale: this.mapRenderer.scale,
      targetScale: this.mapRenderer.targetScale ?? this.mapRenderer.scale,
      lens: this.mapRenderer.lens,
      overlayToggles: this.mapRenderer.overlayToggles ? { ...this.mapRenderer.overlayToggles } : null,
      selectedSettlementId: this.mapRenderer.selectedSettlementId,
      selectedLocationDossierId: this.selectedLocationDossierId || this.mapRenderer.selectedSettlementId || null,
      selectedWildernessLocId: this.selectedWildernessLocId ?? null,
      activeOutlinerTab: outlinerBody?.dataset?.activeTab || 'all'
    };
    return this.atlasCameraSnapshot;
  }

  restoreAtlasCameraSnapshot() {
    const snap = this.atlasCameraSnapshot;
    if (!snap || !this.mapRenderer) return false;
    this.mapRenderer.camX = snap.camX;
    this.mapRenderer.camY = snap.camY;
    this.mapRenderer.targetCamX = snap.targetCamX;
    this.mapRenderer.targetCamY = snap.targetCamY;
    this.mapRenderer.scale = snap.scale;
    this.mapRenderer.targetScale = snap.targetScale;
    if (snap.lens) this.setLens(snap.lens);
    if (snap.overlayToggles && this.mapRenderer.overlayToggles) {
      this.mapRenderer.overlayToggles = { ...snap.overlayToggles };
    }
    this.mapRenderer.selectedSettlementId = snap.selectedSettlementId;
    this.selectedWildernessLocId = snap.selectedSettlementId ? null : (snap.selectedWildernessLocId ?? null);
    if (snap.selectedLocationDossierId) {
      this.selectedLocationDossierId = snap.selectedLocationDossierId;
      this.refreshLocationDossierOnly();
    }
    const outlinerBody = document.querySelector('#rightOutliner .outliner-body');
    if (outlinerBody && snap.activeOutlinerTab) {
      outlinerBody.dataset.activeTab = snap.activeOutlinerTab;
    }
    if (typeof this.mapRenderer.updateResponsiveLimits === 'function') {
      this.mapRenderer.updateResponsiveLimits();
    }
    if (typeof this.mapRenderer.clampCamera === 'function') {
      this.mapRenderer.clampCamera();
    }
    this.markMapDirty();
    return true;
  }

  syncSeatToggleButton() {
    const btn = document.getElementById('btnToggleSeatView');
    if (!btn) return;
    const isSeat = this.activeViewMode === 'seat';
    const atlasLabel = t('ui.seat.atlas_return', null, 'Realm Atlas');
    const seatLabel = t('ui.seat.command_chamber', null, 'Sovereign Seat');
    btn.textContent = isSeat ? `◫ ${atlasLabel}` : `♜ ${seatLabel}`;
    btn.classList.toggle('active', isSeat);
    btn.setAttribute('aria-pressed', isSeat ? 'true' : 'false');
    btn.setAttribute('aria-label', isSeat ? atlasLabel : seatLabel);
    btn.dataset.seatSubtabs = `${t('ui.seat.living_grounds', null, 'Living Grounds (L5)')} · ${t('ui.seat.diorama_3d', null, '3D Keep Diorama')}`;
    btn.title = isSeat
      ? 'Return to Realm Atlas preserving exact camera, zoom & selection [Home / Shift+H]'
      : 'Enter permanent Sovereign Seat — Blackthorne Keep [Home / Shift+H]';
  }

  enterSovereignSeat(tabId = null) {
    const blackthorne = this.sim?.graph?.getNode?.('blackthorne_keep')
      || CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
    if (!blackthorne) return;
    if (this.activeViewMode !== 'seat') {
      this.captureAtlasCameraSnapshot();
    }
    this.closeModal();
    this.closeDrawer();
    this.activeViewMode = 'seat';
    if (tabId) this.sovereignSeatTab = tabId;
    else if (!this.sovereignSeatTab) this.sovereignSeatTab = 'lords_hall';
    document.body.dataset.view = 'seat';
    this.syncSeatToggleButton();
    audio.setInteriorAcousticMode(true);
    audio.requestContextualMusic({ locationId: 'blackthorne_keep', polityId: 'garamov_domain' });
    if (audio.atmosphereEnabled) {
      audio.setRegionAmbience('garamov_domain', 'fortress', 'hub');
    }
    this.renderSovereignSeatView();
  }

  renderSovereignSeatView() {
    const seatViewEl = document.getElementById('sovereignSeatView');
    if (!seatViewEl || this.activeViewMode !== 'seat') return;
    const blackthorne = this.sim?.graph?.getNode?.('blackthorne_keep')
      || CANON_SETTLEMENTS.find(s => s.id === 'blackthorne_keep');
    if (!blackthorne) return;
    this.destroyL5Grounds();
    this.destroySeatDiorama3D();
    seatViewEl.hidden = false;
    seatViewEl.innerHTML = renderSettlementHubHTML(blackthorne, this.sovereignSeatTab || 'lords_hall', this.sim, { viewMode: 'sovereign_seat' });
    if (this.sovereignSeatTab === 'living_grounds') {
      this.mountActiveL5Grounds('blackthorne_keep');
    } else if (this.sovereignSeatTab === 'diorama_3d') {
      this.mountSeatDiorama3D();
    }
  }

  destroySeatDiorama3D() {
    this._dioramaMountToken = (this._dioramaMountToken || 0) + 1;
    if (this.seatDiorama3D) {
      try { this.seatDiorama3D.destroy(); } catch {}
      this.seatDiorama3D = null;
    }
  }

  destroyDeepReach3D() {
    this._deepReach3dMountToken = (this._deepReach3dMountToken || 0) + 1;
    if (this.deepReach3D) {
      try { this.deepReach3D.destroy(); } catch {}
      this.deepReach3D = null;
    }
  }

  async toggleDeepReach3D() {
    const wrap = document.getElementById('deepReach3dWrap');
    const canvas = document.getElementById('deepReach3dCanvas');
    const statusEl = document.getElementById('deepReach3dStatus');
    if (!wrap || !canvas) return;
    if (!wrap.hidden) {
      this.destroyDeepReach3D();
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    this.destroyDeepReach3D();
    const mountToken = this._deepReach3dMountToken;
    try {
      const mod = await import('./scene3d/frontier-landmark-diorama-3d.js');
      if (mountToken !== this._deepReach3dMountToken || wrap.hidden || this.activeDrawerId !== 'underworld') return;
      this.deepReach3D = new mod.DeepReachCrossSection3D(canvas, this.sim, (msg) => {
        if (statusEl) statusEl.textContent = msg;
      });
    } catch {
      if (mountToken === this._deepReach3dMountToken && statusEl) {
        statusEl.textContent = 'WebGL2 unavailable — Pure-2D Deep Reach five-stratum ledger remains active.';
      }
    }
  }

  async mountLandmarkDiorama3D(landmarkId) {
    this.destroySeatDiorama3D();
    const mountToken = this._dioramaMountToken;
    const canvas = document.getElementById('seatDiorama3dCanvas');
    const statusEl = document.getElementById('seatDiorama3dStatus');
    if (!canvas) return;
    try {
      const mod = await import('./scene3d/frontier-landmark-diorama-3d.js');
      if (mountToken !== this._dioramaMountToken || this.activeSettlementTab !== 'diorama_3d') return;
      this.seatDiorama3D = new mod.FrontierLandmarkDiorama3D(canvas, this.sim, landmarkId, (msg) => {
        if (statusEl) statusEl.textContent = msg;
      });
    } catch {
      if (mountToken === this._dioramaMountToken && statusEl) {
        statusEl.textContent = 'WebGL2 unavailable on this browser — Pure-2D Settlement View remains active.';
      }
    }
  }

  async mountSeatDiorama3D() {
    this.destroySeatDiorama3D();
    const mountToken = this._dioramaMountToken;
    const canvas = document.getElementById('seatDiorama3dCanvas');
    const statusEl = document.getElementById('seatDiorama3dStatus');
    if (!canvas) return;
    try {
      const mod = await import('./scene3d/sovereign-seat-diorama-3d.js');
      if (mountToken !== this._dioramaMountToken || this.activeViewMode !== 'seat' || this.sovereignSeatTab !== 'diorama_3d') return;
      this.seatDiorama3D = new mod.SovereignSeatDiorama3D(canvas, this.sim, (msg) => {
        if (statusEl) statusEl.textContent = msg;
      });
    } catch {
      if (mountToken === this._dioramaMountToken && statusEl) {
        statusEl.textContent = 'WebGL2 unavailable on this browser — use Command Chamber [E].';
      }
    }
  }

  returnToRealmAtlas() {
    if (this.activeViewMode !== 'seat') return;
    this.destroyL5Grounds();
    this.destroySeatDiorama3D();
    this.activeViewMode = 'atlas';
    document.body.dataset.view = 'atlas';
    const seatViewEl = document.getElementById('sovereignSeatView');
    if (seatViewEl) {
      seatViewEl.hidden = true;
      seatViewEl.innerHTML = '';
    }
    this.syncSeatToggleButton();
    this.restoreAtlasCameraSnapshot();
    audio.setInteriorAcousticMode(false);
    const partyLoc = this.sim?.state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
    audio.requestContextualMusic({ locationId: partyLoc, isWinter: this.sim?.state?.weather?.isWinter });
    if (audio.atmosphereEnabled) {
      audio.startAmbience(audio.resolveBiomeAmbience({ locationId: partyLoc, isWinter: this.sim?.state?.weather?.isWinter }));
    }
  }

  destroyL5Grounds() {
    if (this.l5Controller) {
      this.l5Controller.destroy();
      this.l5Controller = null;
    }
  }

  mountActiveL5Grounds(settlementId) {
    this.destroyL5Grounds();
    if (!L5_SUPPORTED_SETTLEMENTS.includes(settlementId)) return;
    const canvas = document.getElementById('l5SettlementCanvas');
    if (!canvas) return;
    this.l5Controller = new L5LivingSettlementController(canvas, this.sim, settlementId, {
      onOpenParley: (charId, districtLabel, opts = {}) => {
        audio.playClick();
        if (opts.remoteCourier) {
          const pLocId = this.sim?.state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
          const plan = this.sim?.graph?.findPath?.(pLocId, settlementId, { polityId: 'garamov_domain', hasDomainPermit: true });
          const etaDays = Math.max(1, Math.ceil((plan?.totalKm || 120) / 55));
          this.showFeedback(`Opened Sealed Courier Dispatch to ${charId.replace(/_/g, ' ')} at ${districtLabel} (Courier ETA ~${etaDays}d)…`);
          this.openParleyStage(charId, { remoteDispatch: true, courierEtaDays: etaDays, remoteSettlementId: settlementId });
        } else {
          this.showFeedback(`Approaching ${charId.replace(/_/g, ' ')} at ${districtLabel}…`);
          this.openParleyStage(charId);
        }
      },
      onOpenCouncil: () => {
        audio.playClick();
        this.openWarCouncilModal();
      },
      onSelectDistrictTab: (tabId) => {
        audio.playClick();
        if (this.activeViewMode === 'seat') {
          this.sovereignSeatTab = tabId;
          this.renderSovereignSeatView();
        } else if (this.activeSettlement) {
          this.activeSettlementTab = tabId;
          this.renderActiveSettlementHub();
        }
      }
    });
    this.l5Controller.start();
  }

  openSettlementHub(settlement) {
    if (settlement?.id === 'blackthorne_keep' && this.activeViewMode === 'seat') {
      this.renderSovereignSeatView();
      return;
    }
    this.activeSettlement = settlement;
    this.activeSettlementTab = 'lords_hall';
    this.activeParley = null;
    audio.requestContextualMusic({ locationId: settlement?.id, polityId: settlement?.polityId });
    if (audio.atmosphereEnabled) {
      audio.setRegionAmbience(this.activeSettlement?.polityId, this.activeSettlement?.terrain || this.activeSettlement?.kind, 'hub');
    }
    this.renderActiveSettlementHub();
  }

  renderActiveSettlementHub() {
    if (this.activeViewMode === 'seat' && !document.getElementById('modalBackdrop')?.classList.contains('open')) {
      this.renderSovereignSeatView();
      return;
    }
    if (!this.activeSettlement) return;
    this.destroyL5Grounds();
    this.destroySeatDiorama3D();
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderSettlementHubHTML(this.activeSettlement, this.activeSettlementTab, this.sim);
    backdrop.classList.add('open');
    if (this.activeSettlementTab === 'living_grounds' && L5_SUPPORTED_SETTLEMENTS.includes(this.activeSettlement.id)) {
      this.mountActiveL5Grounds(this.activeSettlement.id);
    } else if (this.activeSettlementTab === 'diorama_3d') {
      this.mountLandmarkDiorama3D(this.activeSettlement.id);
    }
  }

  openParleyStage(charId, opts = {}) {
    if (this.activeSettlement) {
      this._returnToSettlement = this.activeSettlement;
    }
    this.activeSettlement = null;
    this.activeParley = this.roleplay.openParley(charId);
    if (opts?.remoteDispatch && this.activeParley) {
      this.activeParley.remoteDispatch = true;
      this.activeParley.courierEtaDays = Math.max(1, Number(opts.courierEtaDays || 2));
      this.activeParley.remoteSettlementId = opts.remoteSettlementId || 'blackthorne_keep';
    }
    this.notifyOnboardingAction('open_parley');
    this.activeStance = 'sovereign_law';
    audio.requestContextualMusic({ characterId: charId, polityId: this.activeParley?.character?.polityId });
    if (audio.atmosphereEnabled) {
      audio.startAmbience('great_hall_hearth_air');
    }
    const openingSpeech = opts?.remoteDispatch
      ? `[Sealed Courier Dispatch · ~${Math.max(1, Number(opts.courierEtaDays || 2))}d transit] ${this.activeParley.speech}`
      : this.activeParley.speech;
    this.parleyTranscript = [{
      speaker: this.activeParley.character.name,
      text: openingSpeech,
      emotion: { primary: this.activeParley.character.toneTag || 'composed', intensity: 0.6 },
      variants: [openingSpeech],
      variantIdx: 0
    }];
    this.parleyThought = null;
    this.parleyBridgeState = {
      modeBadge: getGeminiBridgeStatus().modeBadge || 'OFFLINE_FALLBACK',
      attachedEvidenceIds: [],
      followUpHooks: [],
      evaluatedProposals: [],
      rpMode: 'say',
      lastPlayerPrompt: null,
      variationCount: 0,
      topicsExpanded: false,
      lastDelta: null,
      isLoading: false
    };
    this.renderActiveParley();
    if (getVoiceSettings().autoVoice) {
      const interj = (getVoiceSettings().narrateActions && this.activeParley.interjection)
        ? `${this.activeParley.interjection.speaker} whispers: ${this.activeParley.interjection.note}`
        : '';
      const openingText = getVoiceSettings().narrateActions
        ? `*${this.activeParley.scene}* ${this.activeParley.speech}`
        : this.activeParley.speech;
      voiceNarrator.speakParleyMessage(
        openingText,
        this.activeParley.character,
        interj
      );
    } else {
      audio.playCharacterGreeting(this.activeParley.character);
    }
  }

  async handleFreeTextParley(charId, playerText, extraOpts = {}) {
    const rpMode = this.parleyBridgeState.rpMode || 'say';
    const isContinue = Boolean(extraOpts.allowEmptyContinue);
    const isRetry = Boolean(extraOpts.isRetry);
    const trimmed = String(playerText || '').trim();
    if (!isContinue && !trimmed) return;

    if (!isRetry) {
      if (!isContinue) {
        this.parleyTranscript.push({ speaker: 'Eldar', text: trimmed, rpMode });
        this.parleyBridgeState.lastPlayerPrompt = { text: trimmed, rpMode };
        this.parleyBridgeState.variationCount = 0;
      } else {
        this.parleyBridgeState.lastPlayerPrompt = { text: '*waits quietly, watching their reaction*', rpMode: 'do' };
      }
    }
    this.parleyBridgeState.lastError = null;
    this.parleyBridgeState.isLoading = true;
    const prevRec = this.sim.state.npcMemories?.[charId] || { trust: 50, standing: 50, deterrence: 50, respect: 50, loyalty: 50, affection: 45, resentment: 10 };
    const prevDir = getDirectedRelationship(this.sim.state, charId, 'eldar_garamov') || {};
    const prevSnap = {
      trust: prevDir.trust ?? prevRec.trust ?? 50,
      standing: prevRec.standing ?? 50,
      deterrence: prevRec.deterrence ?? 50,
      respect: prevDir.respect ?? prevRec.respect ?? 50,
      loyalty: prevDir.loyalty ?? prevRec.loyalty ?? 50,
      affection: prevDir.affection ?? prevRec.affection ?? 45,
      resentment: prevDir.rivalry ?? prevRec.resentment ?? 10
    };
    this.renderActiveParley();
    let res = null;
    try {
      res = await this.roleplay.submitPlayerMessage(
        charId,
        isContinue ? '*waits quietly, watching how they continue*' : trimmed,
        this.parleyBridgeState.attachedEvidenceIds,
        this.activeStance,
        {
          rpMode: isContinue ? 'do' : rpMode,
          allowEmptyContinue: isContinue,
          allowOfflineFallback: Boolean(extraOpts.allowOfflineFallback),
          onStreamToken: (partial) => {
            const st = document.getElementById('parleyStreamingText');
            if (st) st.textContent = partial;
          }
        }
      );
    } catch (err) {
      res = { error: true, errorCode: 500, errorMessage: err?.message || 'Cognitive Parley invocation failed.' };
    } finally {
      this.parleyBridgeState.isLoading = false;
    }
    if (res?.error) {
      this.parleyBridgeState.lastError = { code: res.errorCode, message: res.errorMessage };
      if (extraOpts.twoHearthsConsentRequest) this.showFeedback('No consent was recorded because the private Parley response did not complete.');
      if (extraOpts.twoHearthsChurchRecognitionRequest) this.showFeedback('No Church ruling was recorded because Aurelian’s private Parley response did not complete.');
    } else if (res) {
      if (extraOpts.twoHearthsConsentRequest) {
        const firstLine = String(res.reply || '').split(/\r?\n/, 1)[0].trim();
        const decisionMatch = firstLine.match(/^\*{0,2}CONSENT\s+DECISION:\s*(GRANTED|DECLINED|UNDECIDED)\*{0,2}$/i);
        if (decisionMatch && decisionMatch[1].toUpperCase() !== 'UNDECIDED' && ['aliya_jamiyeva', 'mirelle_ashcombe'].includes(charId)) {
          const decision = decisionMatch[1].toUpperCase();
          const consentResult = this.sim.enqueueCommand({
            type: 'RECORD_TWO_HEARTHS_CONSENT',
            participantId: charId,
            granted: decision === 'GRANTED',
            note: res.reply,
            source: { type: 'private_parley', authority: 'roleplay_engine', participantId: charId, decision }
          });
          this.showFeedback(consentResult?.message || 'Her private Parley decision has been submitted to the dynastic record.');
        } else {
          this.showFeedback('No explicit consent or refusal was given. Her decision remains pending.');
        }
      }

      if (extraOpts.twoHearthsChurchRecognitionRequest) {
        const firstLine = String(res.reply || '').split(/\r?\n/, 1)[0].trim();
        const decisionMatch = firstLine.match(/^\*{0,2}CHURCH\s+RECOGNITION:\s*(RECOGNIZED|NOT_RECOGNIZED|NO_JURISDICTION|UNDECIDED)\*{0,2}$/i);
        if (decisionMatch && decisionMatch[1].toUpperCase() !== 'UNDECIDED' && charId === 'aurelian_ix') {
          const decision = decisionMatch[1].toUpperCase();
          const churchResult = this.sim.enqueueCommand({
            type: 'RECORD_TWO_HEARTHS_CHURCH_RECOGNITION',
            decision: decision.toLowerCase(),
            note: res.reply,
            source: { type: 'private_parley', authority: 'roleplay_engine', participantId: 'aurelian_ix', decision }
          });
          this.showFeedback(churchResult?.message || 'Pontiff-King Aurelian IX’s private ruling has been submitted to the dynastic record.');
        } else {
          this.showFeedback('No explicit Church ruling was given. Recognition remains unresolved.');
        }
      }
      const nextRec = this.sim.state.npcMemories?.[charId] || prevSnap;
      const nextDir = getDirectedRelationship(this.sim.state, charId, 'eldar_garamov') || {};
      const deltaObj = {
        trust: Math.round((nextDir.trust ?? nextRec.trust ?? 50) - prevSnap.trust),
        standing: Math.round((nextRec.standing ?? 50) - prevSnap.standing),
        deterrence: Math.round((nextRec.deterrence ?? 50) - prevSnap.deterrence),
        respect: Math.round((nextDir.respect ?? nextRec.respect ?? 50) - prevSnap.respect),
        loyalty: Math.round((nextDir.loyalty ?? nextRec.loyalty ?? 50) - prevSnap.loyalty),
        affection: Math.round((nextDir.affection ?? nextRec.affection ?? 45) - prevSnap.affection),
        resentment: Math.round((nextDir.rivalry ?? nextRec.resentment ?? 10) - prevSnap.resentment)
      };
      const hasAnyDelta = Object.values(deltaObj).some(v => v !== 0);
      this.parleyBridgeState.lastDelta = hasAnyDelta ? { ...deltaObj, stance: this.activeStance } : null;
      this.parleyTranscript.push({
        speaker: res.narration ? 'Narrator' : (this.activeParley?.character?.name || 'Envoy'),
        text: res.reply,
        emotion: res.emotionalState || { primary: res.toneTag || 'measured', intensity: 0.6 },
        variants: [res.reply],
        variantIdx: 0
      });
      this.parleyBridgeState.modeBadge = res.mode || 'OFFLINE_FALLBACK';
      this.parleyBridgeState.followUpHooks = res.followUpHooks || [];
      this.parleyBridgeState.evaluatedProposals = Array.isArray(res.evaluatedProposals) ? res.evaluatedProposals : [];
      this.parleyBridgeState.attachedEvidenceIds = [];
      this.activeParley = this.roleplay.openParley(charId);
    }
    this.renderActiveParley();
    const pane = document.getElementById('parleyScrollPane');
    if (pane) pane.scrollTop = pane.scrollHeight;
    if (res && !res.error && getVoiceSettings().autoVoice) {
      voiceNarrator.speakParleyMessage(res.reply, this.activeParley?.character);
    }
  }

  async handleRegenerateParley(charId) {
    const target = this.parleyTranscript.at(-1);
    if (!target || target.speaker === 'Eldar' || !this.parleyBridgeState.lastPlayerPrompt) return;
    const lastInput = this.parleyBridgeState.lastPlayerPrompt;
    this.parleyBridgeState.variationCount = (this.parleyBridgeState.variationCount || 0) + 1;
    this.parleyBridgeState.isLoading = true;
    this.renderActiveParley();
    try {
      const res = await this.roleplay.submitPlayerMessage(charId, lastInput.text, [], this.activeStance, {
        rpMode: lastInput.rpMode || 'say', variationSeed: this.parleyBridgeState.variationCount, previewOnly: true
      });
      if (res?.reply) target.preview = res.reply;
      else if (res?.error) this.showFeedback(res.errorMessage || 'Could not generate an alternative.');
    } catch (err) {
      this.showFeedback(err?.message || 'Could not generate an alternative.');
    } finally {
      this.parleyBridgeState.isLoading = false;
      this.renderActiveParley();
    }
  }

  resolveParleyPreview(charId, apply) {
    const target = this.parleyTranscript.at(-1);
    if (!target?.preview) return;
    if (apply && this.roleplay.acceptDialogueWording(charId, target.text, target.preview)) {
      target.text = target.preview;
      target.variants = [target.text];
      target.variantIdx = 0;
    }
    delete target.preview;
    this.renderActiveParley();
  }

  swipeParleyVariant(dir) {
    for (let i = this.parleyTranscript.length - 1; i > 0; i--) {
      const item = this.parleyTranscript[i];
      if (item && typeof item === 'object' && item.speaker !== 'Eldar' && Array.isArray(item.variants) && item.variants.length > 1) {
        const len = item.variants.length;
        item.variantIdx = ((item.variantIdx || 0) + dir + len) % len;
        item.text = item.variants[item.variantIdx];
        this.renderActiveParley();
        return;
      }
    }
  }

  openWarCouncilModal() {
    this.activeSettlement = null;
    this.activeParley = null;
    audio.requestContextualMusic({ eventId: 'war_council' });
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderWarCouncilHTML(this.lastWarCouncilResult || null, false, this.sim);
    backdrop.classList.add('open');
  }

  openGreatGatheringModal() {
    this.activeSettlement = null;
    this.activeParley = null;
    this.closeDrawer();
    audio.requestContextualMusic({ eventId: 'diplomacy' });
    const summit = buildGreatGatheringSummitState(this.sim.state);
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderGreatGatheringSummitHTML(summit, null);
    backdrop.classList.add('open');
  }

  openTreatyDrafterModal() {
    this.activeSettlement = null;
    this.activeParley = null;
    this.closeDrawer();
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderTreatyDrafterHTML(this.sim, this.treatyDraftState || {});
    backdrop.classList.add('open');
  }

  openTimelapseModal() {
    this.activeSettlement = null;
    this.activeParley = null;
    this.closeDrawer();
    const tl = ensureTimelapseState(this.sim.state);
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderTimelapseModalHTML(tl);
    backdrop.classList.add('open');
    this._timelapsePlaying = false;
    this._timelapseSpeed = 2;
    this._timelapseIndex = Math.max(0, (tl?.keyframes?.length || 1) - 1);
    const drawCur = () => {
      const cv = document.getElementById('timelapseCanvas');
      const frames = tl?.keyframes || [];
      if (cv) {
        const ctx = cv.getContext('2d');
        renderTimelapseCanvasFrame(ctx, cv.width, cv.height, frames, this._timelapseIndex);
      }
      const lbl = document.getElementById('timelapseFrameLabel');
      if (lbl) lbl.textContent = `${this._timelapseIndex + 1} / ${Math.max(1, frames.length)}`;
      const sl = document.getElementById('timelapseSlider');
      if (sl) sl.value = String(this._timelapseIndex);
    };
    drawCur();
    const slider = document.getElementById('timelapseSlider');
    slider?.addEventListener('input', () => {
      this._timelapsePlaying = false;
      this._timelapseIndex = Number(slider.value) || 0;
      drawCur();
    });
    this._drawTimelapseFrame = drawCur;
  }

  _stepTimelapsePlayback() {
    if (!this._timelapsePlaying) return;
    const frames = this.sim.state.timelapse?.keyframes || [];
    if (!frames.length || !document.getElementById('timelapseCanvas')) {
      this._timelapsePlaying = false;
      return;
    }
    this._timelapseIndex = (this._timelapseIndex + 1) % frames.length;
    if (typeof this._drawTimelapseFrame === 'function') this._drawTimelapseFrame();
    const delayMs = Math.max(80, Math.round(700 / (this._timelapseSpeed || 2)));
    setTimeout(() => this._stepTimelapsePlayback(), delayMs);
  }

  openBattleReplayViewer(replayId = null) {
    if (this.activeViewMode === 'seat') {
      this.returnToRealmAtlas();
    }
    const replays = getAvailableBattleReplays(this.sim.state, this.sim.graph);
    const chosen = (replayId && replays.find(r => r.id === replayId)) || replays[0];
    if (!chosen) {
      this.showFeedback('No tactical battle records available for replay.');
      return;
    }
    this._stopBattleReplayLoop();
    this._battleReplayList = replays;
    this._battleReplayState = {
      active: true,
      replay: chosen,
      timeSec: 0,
      playing: true,
      speed: 1,
      showTrails: true,
      showVectors: true,
      showCasualtyMarkers: true
    };
    document.body.classList.add('battle-replay-active');
    if (this.mapRenderer) {
      this.mapRenderer.battleReplayOverlay = this._battleReplayState;
      this.mapRenderer.centerOn(chosen.worldX, chosen.worldY, Math.max(0.84, Math.min(1.15, this.mapRenderer.scale || 0.92)), true);
      this.markMapDirty();
    }
    this._renderBattleReplayDock();
    this._startBattleReplayLoop();
  }

  closeBattleReplayViewer() {
    this._stopBattleReplayLoop();
    this._battleReplayState = null;
    document.body.classList.remove('battle-replay-active');
    if (this.mapRenderer) {
      this.mapRenderer.battleReplayOverlay = null;
      this.markMapDirty();
    }
    const host = document.getElementById('battleReplayHost');
    if (host) {
      host.innerHTML = '';
      host.classList.remove('open');
    }
  }

  _renderBattleReplayDock() {
    const host = document.getElementById('battleReplayHost');
    if (!host || !this._battleReplayState?.active) return;
    host.innerHTML = renderBattleReplayDockHTML(
      this._battleReplayList || [],
      this._battleReplayState.replay,
      this._battleReplayState
    );
    host.classList.add('open');

    const sel = host.querySelector('#battleReplaySelect');
    sel?.addEventListener('change', () => {
      const next = (this._battleReplayList || []).find(r => r.id === sel.value);
      if (!next || !this._battleReplayState) return;
      this._battleReplayState.replay = next;
      this._battleReplayState.timeSec = 0;
      this._battleReplayState.playing = true;
      if (this.mapRenderer) {
        this.mapRenderer.centerOn(next.worldX, next.worldY, Math.max(0.92, Math.min(1.35, this.mapRenderer.scale || 1.0)), true);
        this.markMapDirty();
      }
      this._renderBattleReplayDock();
      this._startBattleReplayLoop();
    });

    const scrubber = host.querySelector('#battleReplayScrubber');
    scrubber?.addEventListener('input', () => {
      if (!this._battleReplayState?.active) return;
      this._battleReplayState.playing = false;
      this._stopBattleReplayLoop();
      this._battleReplayState.timeSec = Number(scrubber.value) || 0;
      const playBtn = host.querySelector('#btrPlayBtn');
      if (playBtn) {
        playBtn.textContent = 'Play';
        playBtn.setAttribute('aria-label', 'Play tactical replay');
      }
      this._syncBattleReplayFrame();
    });
  }

  _syncBattleReplayFrame() {
    const host = document.getElementById('battleReplayHost');
    if (!host || !this._battleReplayState?.active || !this._battleReplayState.replay) return;
    updateBattleReplayDockTelemetry(host, this._battleReplayState.replay, this._battleReplayState.timeSec);
    const playBtn = host.querySelector('#btrPlayBtn');
    if (playBtn) {
      playBtn.textContent = this._battleReplayState.playing ? 'Pause' : 'Play';
    }
    this.markMapDirty();
  }

  _startBattleReplayLoop() {
    this._stopBattleReplayLoop();
    if (!this._battleReplayState?.active || !this._battleReplayState.playing) return;
    let lastTs = performance.now();
    this._battleReplayTimer = setInterval(() => {
      const st = this._battleReplayState;
      if (!st?.active || !st.playing || !st.replay) {
        this._stopBattleReplayLoop();
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0.016, (now - lastTs) / 1000));
      lastTs = now;
      const dur = Math.max(1, Number(st.replay.durationSec || 1));
      st.timeSec = Math.min(dur, (st.timeSec || 0) + dt * (st.speed || 1) * 3.5);
      if (st.timeSec >= dur) {
        st.playing = false;
        this._stopBattleReplayLoop();
      }
      this._syncBattleReplayFrame();
    }, 60);
  }

  _stopBattleReplayLoop() {
    if (this._battleReplayTimer) {
      clearInterval(this._battleReplayTimer);
      this._battleReplayTimer = null;
    }
  }

  openFamilyTreeModal(opts = {}) {
    this.activeSettlement = null;
    this.activeParley = null;
    this.closeDrawer();
    const prev = this._familyTreeState || { lineageId: 'garamov', tab: 'tree', selectedNodeId: 'eldar_garamov' };
    this._familyTreeState = {
      lineageId: opts.lineageId || prev.lineageId || 'garamov',
      tab: opts.tab || prev.tab || 'tree',
      selectedNodeId: opts.selectedNodeId || prev.selectedNodeId || 'eldar_garamov'
    };
    const model = buildFamilyTreeModel(this.sim);
    const backdrop = document.getElementById('modalBackdrop');
    if (!backdrop) return;
    backdrop.innerHTML = renderFamilyTreeModalHTML(model, this._familyTreeState);
    backdrop.classList.add('open');
  }

  openDilemmaModal(dilemma) {
    if (!dilemma) return;
    this.activeSettlement = null;
    this.activeParley = null;
    audio.requestContextualMusic({ eventId: 'dilemma' });
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderDilemmaModalHTML(dilemma, this.sim);
    backdrop.classList.add('open');
  }

  openBattleAftermathModal(aftermath = this.sim.state.politics.pendingBattleAftermath) {
    if (!aftermath) return;
    this.activeSettlement = null;
    this.activeParley = null;
    audio.requestContextualMusic({ eventId: 'battle_aftermath' });
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderBattleAftermathModalHTML(aftermath, this.sim);
    backdrop.classList.add('open');
  }

  openOverlandSiegeModal(settlementId = null) {
    const locId = settlementId || this.activeSettlement?.id || this.sim.state.logistics.playerParty.locationId || 'frostgate';
    const siege = this.sim.state.logistics.activeSieges?.[locId] || null;
    this.activeSettlement = null;
    this.activeParley = null;
    audio.requestContextualMusic({ eventId: 'overland_siege', locationId: locId });
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderOverlandSiegeModalHTML(siege || { settlementId: locId }, this.sim);
    backdrop.classList.add('open');
  }

  openCampaignEndingModal(ending) {
    this.activeSettlement = null;
    this.activeParley = null;
    this.activeDossierCharId = null;
    audio.requestContextualMusic({ eventId: ending?.id === 'winter_famine_collapse' ? 'tragic_ending' : 'coronation' });
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderCampaignEndingModalHTML(this.sim, ending);
    backdrop.classList.add('open');
  }

  openAudioMixerModal() {
    this.activeSettlement = null;
    this.activeParley = null;
    this.activeDossierCharId = null;
    const snap = audio.getStatusSnapshot?.();
    const mixBtn = document.getElementById('btnAudioMixer');
    if (mixBtn && snap?.activeTrack?.title) {
      mixBtn.title = `Audio Mixer · Now Playing: ${snap.activeTrack.title} (${snap.activeTrack.artist})`;
    }
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderAudioMixerModalHTML(audio, this.mixerMoodFilter || 'all');
    backdrop.classList.add('open');
    const searchInput = backdrop.querySelector('#mixerTrackSearchInput');
    if (searchInput) {
      if (this.mixerTrackSearchQuery) {
        searchInput.value = this.mixerTrackSearchQuery;
      }
      const applyFilter = () => {
        const q = String(searchInput.value || '').trim().toLowerCase();
        this.mixerTrackSearchQuery = searchInput.value || '';
        const rows = backdrop.querySelectorAll('.mixer-track-row');
        for (const row of rows) {
          const text = (row.textContent || '').toLowerCase();
          row.style.display = (!q || text.includes(q)) ? '' : 'none';
        }
      };
      searchInput.addEventListener('input', applyFilter);
      if (this.mixerTrackSearchQuery) applyFilter();
    }
  }

  openFrontierInterceptionModal(interception) {
    this.activeSettlement = null;
    this.activeParley = null;
    this.activeDossierCharId = null;
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderFrontierInterceptionModalHTML(interception, this.sim);
    backdrop.classList.add('open');
  }

  openWritDrafterModal() {
    this.activeSettlement = null;
    this.activeParley = null;
    audio.requestContextualMusic({ eventId: 'writ_drafter' });
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderWritDrafterHTML(this.sim);
    backdrop.classList.add('open');
  }

  async openAISettingsModal(testResult = null) {
    this.activeSettlement = null;
    this.activeParley = null;
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderAISettingsModalHTML(getGeminiBridgeStatus(), getAIEngineSettings(), testResult);
    backdrop.classList.add('open');
    await Promise.all([
      probeLiveCognitiveProxy().catch(() => {}),
      voiceNarrator.probeTtsStatus().catch(() => {})
    ]);
    if (backdrop.classList.contains('open') && backdrop.querySelector('[data-action="test-ai-connection"]')) {
      backdrop.innerHTML = renderAISettingsModalHTML(getGeminiBridgeStatus(), getAIEngineSettings(), testResult);
    }
  }

  openChronicleBookModal(opts = {}) {
    this.activeSettlement = null;
    this.activeParley = null;
    if (opts.tab) this.bookReaderState.tab = opts.tab;
    if (opts.chapterNum) {
      this.bookReaderState.chapterNum = Math.max(1, Math.min(18, Number(opts.chapterNum) || 1));
      this.bookReaderState.query = '';
      this.bookReaderState.partId = 'all';
    }
    audio.requestContextualMusic({ eventId: 'book_reader' });
    this.renderActiveBookReader();
  }

  renderActiveBookReader() {
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderChronicleBookModalHTML(this.bookReaderState);
    backdrop.classList.add('open');
  }

  openCharacterDossierModal(charId, navMeta = {}) {
    if (!charId) return;
    this.activeSettlement = null;
    this.activeParley = null;
    this.activeDossierCharId = charId;
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderCharacterDossierModalHTML(this.sim, charId, {
      canGoBack: Boolean(navMeta.canGoBack ?? this.entityNav.canGoBack())
    });
    backdrop.classList.add('open');
    this._bindDossierInteractions(backdrop);
  }

  _bindDossierInteractions(backdrop) {
    const modal = backdrop?.querySelector('[data-testid="character-dossier-modal"]');
    if (!modal) return;
    const tabs = [...modal.querySelectorAll('[role="tab"][data-action="dossier-tab"]')];
    const panels = [...modal.querySelectorAll('[role="tabpanel"][data-dossier-panel]')];
    const filterInput = modal.querySelector('#sdDossierFilterInput');
    const filterBanner = modal.querySelector('#sdFilterBanner');

    const activateTab = (tabId, focusTab = false) => {
      if (!tabId) return;
      modal.dataset.activeTab = tabId;
      for (const tab of tabs) {
        const sel = tab.dataset.tab === tabId;
        tab.classList.toggle('active', sel);
        tab.setAttribute('aria-selected', sel ? 'true' : 'false');
        tab.tabIndex = sel ? 0 : -1;
        if (sel && focusTab) tab.focus();
      }
      for (const panel of panels) {
        const show = panel.dataset.dossierPanel === tabId;
        if (show) {
          panel.removeAttribute('hidden');
          panel.tabIndex = 0;
        } else {
          panel.setAttribute('hidden', 'until-found');
          panel.removeAttribute('tabindex');
        }
      }
      const scroller = modal.querySelector('.sd-workspace-body');
      if (scroller) scroller.scrollTop = 0;
    };

    modal._activateDossierTab = activateTab;
    activateTab('overview', false);

    // WAI-ARIA arrow-key navigation across tabs + beforematch find-in-page sync
    const tablist = modal.querySelector('[role="tablist"]');
    tablist?.addEventListener('keydown', (ev) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      if (ev.key === 'ArrowRight') { ev.preventDefault(); activateTab(tabs[(idx + 1) % tabs.length].dataset.tab, true); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); activateTab(tabs[(idx - 1 + tabs.length) % tabs.length].dataset.tab, true); }
      else if (ev.key === 'Home') { ev.preventDefault(); activateTab(tabs[0].dataset.tab, true); }
      else if (ev.key === 'End') { ev.preventDefault(); activateTab(tabs[tabs.length - 1].dataset.tab, true); }
    });
    for (const panel of panels) {
      panel.addEventListener('beforematch', () => activateTab(panel.dataset.dossierPanel, false));
    }

    // Live cross-tab filter bar
    filterInput?.addEventListener('input', () => {
      const q = String(filterInput.value || '').trim().toLowerCase();
      const cards = [...modal.querySelectorAll('[data-sd-filterable]')];
      if (!q) {
        for (const c of cards) c.hidden = false;
        if (filterBanner) { filterBanner.hidden = true; filterBanner.textContent = ''; }
        activateTab(modal.dataset.activeTab || 'overview', false);
        return;
      }
      let matches = 0;
      let firstMatchPanel = null;
      for (const panel of panels) {
        let panelHas = false;
        for (const card of panel.querySelectorAll('[data-sd-filterable]')) {
          const hit = (card.textContent || '').toLowerCase().includes(q);
          card.hidden = !hit;
          if (hit) {
            matches++;
            panelHas = true;
          }
        }
        if (panelHas) {
          panel.removeAttribute('hidden');
          if (!firstMatchPanel) firstMatchPanel = panel.dataset.dossierPanel;
        } else {
          panel.setAttribute('hidden', 'until-found');
        }
      }
      if (filterBanner) {
        filterBanner.hidden = false;
        filterBanner.textContent = matches > 0
          ? `Showing ${matches} matching dossier section${matches === 1 ? '' : 's'} for “${filterInput.value.trim()}”`
          : `No dossier records match “${filterInput.value.trim()}”.`;
      }
    });
  }

  focusLocationOnAtlas(locationId, opts = {}) {
    const resolved = resolveLocationId(locationId);
    const loc = CANON_SETTLEMENTS.find(s => s.id === locationId || s.id === resolved)
      || this.sim?.graph?.getNode?.(locationId)
      || this.world?.expandedWorld?.getLocation?.(locationId);
    if (!loc) return;
    this.closeModal();
    this.selectedWildernessLocId = null;
    this.mapRenderer.selectedSettlementId = loc.id;
    this.selectedLocationDossierId = loc.id;
    const targetScale = loc.isCanonical === false
      ? Math.max(this.mapRenderer.scale, 1.35)
      : Math.max(this.mapRenderer.scale, 1.15);
    this.mapRenderer.centerOn(loc.x, loc.y, targetScale, true);
    this.markMapDirty();
    const outliner = document.getElementById('rightOutliner');
    if (outliner && outliner.classList.contains('collapsed')) {
      outliner.classList.remove('collapsed');
    }
    this.updateHoverReadout(loc, -1);
    this.refreshOutlinerOnly();
    if (audio.atmosphereEnabled) {
      audio.startAmbience(audio.resolveBiomeAmbience({
        locationId: loc.id,
        polityId: loc.polityId,
        season: this.sim.state.weather?.season,
        isWinter: Boolean(this.sim.state.weather?.isWinter)
      }));
    }
    this.showFeedback(`Focused Atlas on ${loc.name}.`);
    if (opts.openHub && loc.isCanonical !== false) this.openSettlementHub(loc);
  }

  focusPolityOnAtlas(polityId) {
    const pol = POLITIES.find(p => p.id === polityId);
    const origCapId = pol?.capitalId || (polityId === 'garamov_domain' ? 'blackthorne_keep' : null);
    let cap = null;
    if (origCapId) {
      const origStatus = selectTerritorialStatus(this.sim?.state, origCapId, this.sim?.graph);
      if (!origStatus || origStatus.legalOwnerId === polityId) {
        cap = CANON_SETTLEMENTS.find(s => s.id === origCapId) || null;
      }
    }
    if (!cap) {
      const tierRank = { capital: 4, fortress: 3, fort: 3, city: 2, town: 1 };
      let bestScore = -1;
      for (const s of CANON_SETTLEMENTS) {
        const st = selectTerritorialStatus(this.sim?.state, s.id, this.sim?.graph);
        const owner = st?.legalOwnerId || s.polityId;
        if (owner !== polityId) continue;
        const score = (tierRank[s.tier] || 0) * 10 + (s.fortLevel || 0);
        if (score > bestScore) {
          bestScore = score;
          cap = s;
        }
      }
    }
    if (cap) {
      this.focusLocationOnAtlas(cap.id, { openLocationDossier: true });
    } else {
      this.closeModal();
      this.openDrawer('diplomacy');
    }
  }

  openWorldChronicleFiltered(filters = {}, opts = {}) {
    this.closeModal();
    this.uiFilters.chronicleQuery = filters.query || '';
    this.uiFilters.chroniclePolity = filters.polityId || 'all';
    this.uiFilters.chronicleCharacter = filters.characterId || 'all';
    this.uiFilters.chronicleLocation = filters.locationId || 'all';
    this.uiFilters.chronicleCategory = filters.category || 'all';
    this.uiFilters.chronicleVerification = filters.verificationStatus || 'all';
    this.uiFilters.highlightEventId = opts.highlightEventId || null;
    this.openDrawer('chronicle');
    if (opts.highlightEventId) {
      const target = document.querySelector(`[data-event-id="${opts.highlightEventId}"]`);
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  renderActiveParley() {
    if (!this.activeParley) return;
    const backdrop = document.getElementById('modalBackdrop');
    backdrop.innerHTML = renderDialogueStageHTML(
      this.activeParley,
      this.activeStance,
      this.parleyTranscript,
      this.parleyThought,
      { ...this.parleyBridgeState, sim: this.sim }
    );
    backdrop.classList.add('open');
  }

  openBattleTable(scenarioId, locationId = null, battleOptions = {}) {
    this.closeModal();
    this.closeDrawer();
    this.sim.state.meta.paused = true;
    const resolvedBattleLoc = locationId ? resolveLocationId(locationId) : null;
    const activeSiege = resolvedBattleLoc ? (this.sim.state.logistics?.activeSieges?.[resolvedBattleLoc] || null) : null;
    audio.requestContextualMusic({ eventId: activeSiege ? 'siege_assault' : 'tactical_battle', locationId });
    if (audio.atmosphereEnabled) {
      audio.startAmbience(audio.resolveBiomeAmbience({
        locationId: locationId || scenarioId,
        polityId: this.sim.state.logistics?.playerParty?.polityId,
        season: this.sim.state.weather?.season,
        isWinter: Boolean(this.sim.state.weather?.isWinter)
      }));
    }
    const enemyPolity = battleOptions.enemyPolityId || (locationId
      ? (CANON_SETTLEMENTS.find(s => s.id === resolveLocationId(locationId))?.polityId || 'valedorn')
      : 'valedorn');
    const bb = this.sim.state.logistics.blackBanner;
    const eq = this.sim.state.logistics.equipment;
    const pp = this.sim.state.logistics.playerParty;
    const activeOutfit = eq?.activeOutfit || 'winter_cloak';
    const maxSafeDays = this.sim.state.weather?.isWinter ? 18 : 30;
    const togrulLife = this.sim.state.livingRealm?.characterLives?.togrul_garamov || null;
    const partyLocationId = pp?.locationId || pp?.currentNodeId || null;
    const partyInTransit = Array.isArray(pp?.route)
      && pp.route.length > 1
      && Number(pp.edgeProgressKm || 0) > 0;
    const togrulPresent = resolveTogrulBattlePresence({
      life: togrulLife,
      partyLocationId,
      partyInTransit,
      explicitlyPresent: typeof battleOptions.togrulPresent === 'boolean'
        ? battleOptions.togrulPresent
        : null
    });
    this.activeBattle = new TacticalBattleEngine({
      scenarioId,
      locationId,
      playerPolityId: 'black_banner',
      enemyPolityId: enemyPolity === 'garamov_domain' ? 'garam' : enemyPolity,
      enemyName: battleOptions.enemyName || null,
      enemyCommanderName: battleOptions.enemyCommanderName || null,
      enemyComposition: battleOptions.enemyComposition || null,
      battleTitle: battleOptions.battleTitle || null,
      battleSubtitle: battleOptions.battleSubtitle || null,
      battleId: battleOptions.battleId || null,
      campaignId: battleOptions.campaignId || null,
      campaignStage: battleOptions.campaignStage || null,
      campaignCaptureOnDefeat: Boolean(battleOptions.captureOnDefeat),
      campaignCaptureOnVictory: Boolean(battleOptions.captureOnVictory),
      enemyCountScale: battleOptions.enemyCountScale,
      togrulPresent,
      togrulReadiness: battleOptions.togrulReadiness
        || this.sim.state.npcMemories?.togrul_garamov?.combatReadiness
        || this.sim.state.characterReadiness?.togrul_garamov
        || null,
      playerStrength: Math.max(200, bb.mobilizedStrength),
      skillModifiers: this.sim.getActiveSkillModifiers(),
      commanderAttributes: this.sim.state.meta.playerCharacterId === 'eldar_garamov'
        ? (CANON_CHARACTERS.find(character => character.id === 'eldar_garamov')?.attributes || null)
        : null,
      siegeContext: activeSiege || battleOptions.siegeContext || null,
      campaignContext: {
        operationalFatigue: Math.round(bb.operationalFatigue ?? bb.fatigue ?? 0),
        equipmentDurability: Math.round(eq?.durability?.[activeOutfit] ?? 95),
        activeOutfit,
        daysWithoutSupply: Math.max(pp.daysWithoutSupply || 0, Math.max(0, (pp.continuousFieldDays || 0) - maxSafeDays)),
        carriedGrainT: Number(pp.carriedGrainT || bb.carriedGrainT || 22),
        arrowsStock: Number(bb.arrowsStock || 18000),
        weather: { ...this.sim.state.weather }
      },
      onBannerLoad: () => { this.battleDirty = true; },
      onSoundEvent: (kind, pan = 0) => {
        if (kind === 'volley') audio.playCrossbowVolley(pan);
        else if (kind === 'clash') audio.playSteelClash(pan);
        else if (kind === 'charge') audio.playMarchingHooves(pan);
        else if (kind === 'siege') audio.playSiegeImpact(pan);
      }
    });
    this.battleDirty = true;
    const plateKey = this.activeBattle.scenario.terrainType || this.activeBattle.scenario.baseScenarioId || scenarioId;
    const plateImg = this.mapRenderer?.terrainBaker?.getBattlefieldPlate?.(plateKey) || null;
    if (plateImg) this.activeBattle.setBackdropImage(plateImg);
    this.activeBattle.setUnitSpriteLookup(archId => this.mapRenderer?.terrainBaker?.getUnitSprite?.(archId) || null);
    this.notifyOnboardingAction('open_battle_or_advance');

    const backdrop = document.getElementById('battleModalBackdrop');
    backdrop.classList.add('open');
    document.getElementById('battleScenarioTitle').textContent = this.activeBattle.scenario.title;
    document.getElementById('battleScenarioSub').textContent = this.activeBattle.scenario.subtitle;
    this.bindBattleCanvasOnce();
    this.updateBattleToolbar();
  }

  bindBattleCanvasOnce() {
    const bCanvas = document.getElementById('battleCanvas');
    if (bCanvas.dataset.bound === '1') return;
    bCanvas.dataset.bound = '1';

    const toBattleCoords = (clientX, clientY) => {
      const rect = bCanvas.getBoundingClientRect();
      const scale = Math.min(rect.width / BATTLE_W, rect.height / BATTLE_H);
      const offX = (rect.width - BATTLE_W * scale) * 0.5;
      const offY = (rect.height - BATTLE_H * scale) * 0.5;
      return {
        wx: (clientX - rect.left - offX) / scale,
        wy: (clientY - rect.top - offY) / scale
      };
    };

    let dragBoxStart = null;
    let suppressNextClick = false;
    bCanvas.addEventListener('pointerdown', (e) => {
      if (!this.activeBattle || e.button !== 0) return;
      dragBoxStart = toBattleCoords(e.clientX, e.clientY);
      suppressNextClick = false;
    });
    bCanvas.addEventListener('pointermove', (e) => {
      if (!this.activeBattle) return;
      const cur = toBattleCoords(e.clientX, e.clientY);
      if (this.activeBattle.setHoverPoint?.(cur.wx, cur.wy)) {
        this.battleDirty = true;
      }
    });
    bCanvas.addEventListener('pointerleave', () => {
      if (this.activeBattle?.setHoverPoint?.(null, null)) {
        this.battleDirty = true;
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragBoxStart || !this.activeBattle) return;
      const cur = toBattleCoords(e.clientX, e.clientY);
      if (Math.hypot(cur.wx - dragBoxStart.wx, cur.wy - dragBoxStart.wy) > 14) {
        this.activeBattle.marqueeRect = { x0: dragBoxStart.wx, y0: dragBoxStart.wy, x1: cur.wx, y1: cur.wy };
        this.battleDirty = true;
      }
    });
    window.addEventListener('pointerup', (e) => {
      if (!dragBoxStart || !this.activeBattle) return;
      const cur = toBattleCoords(e.clientX, e.clientY);
      const mr = this.activeBattle.marqueeRect;
      dragBoxStart = null;
      this.activeBattle.marqueeRect = null;
      if (mr) {
        const picked = this.activeBattle.selectUnitsInBox(mr.x0, mr.y0, cur.wx, cur.wy);
        if (picked > 0) {
          audio.playClick();
          this.showFeedback(`Selected ${picked} division${picked > 1 ? 's' : ''} — click destination to reposition.`);
          this.updateBattleToolbar();
        }
        suppressNextClick = true;
        this.battleDirty = true;
      }
    });

    bCanvas.addEventListener('click', (e) => {
      if (!this.activeBattle) return;
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      const { wx, wy } = toBattleCoords(e.clientX, e.clientY);
      if (e.shiftKey || !this.activeBattle.trySelectUnitAt(wx, wy)) {
        this.activeBattle.moveSelectedTo(wx, wy);
      } else {
        this.updateBattleToolbar();
      }
      this.battleDirty = true;
      audio.playClick();
    });

    document.getElementById('btnBattleSpeed')?.addEventListener('click', (e) => {
      if (!this.activeBattle) return;
      audio.playClick();
      const order = [1, 2, 0.5];
      const next = order[(order.indexOf(this.activeBattle.speedMult || 1) + 1) % order.length];
      this.activeBattle.setBattleSpeed(next);
      e.currentTarget.textContent = t('ui.battle.speed', { speed: next }, `Speed: ${next}×`);
      e.currentTarget.classList.toggle('gold', next !== 1);
      this.battleDirty = true;
    });

    document.getElementById('btnBattleStart').addEventListener('click', () => {
      if (!this.activeBattle) return;
      audio.playWarHorn();
      this.activeBattle.startBattle();
      this.battleDirty = true;
      this.updateBattleToolbar();
    });

    document.getElementById('btnBattleNato').addEventListener('click', (e) => {
      if (!this.activeBattle) return;
      audio.playClick();
      this.activeBattle.useNatoSymbols = !this.activeBattle.useNatoSymbols;
      this.battleDirty = true;
      e.currentTarget.textContent = this.activeBattle.useNatoSymbols
        ? t('ui.battle.counters_nato', null, 'Counters: NATO')
        : t('ui.battle.counters_heraldic', null, 'Counters: Heraldic');
      e.currentTarget.classList.toggle('gold', this.activeBattle.useNatoSymbols);
    });

    document.getElementById('btnBattleRadar').addEventListener('click', (e) => {
      if (!this.activeBattle) return;
      audio.playClick();
      this.activeBattle.showRadar = !this.activeBattle.showRadar;
      this.battleDirty = true;
      e.currentTarget.classList.toggle('gold', this.activeBattle.showRadar);
    });

    document.getElementById('btnBattleExit').addEventListener('click', () => this.closeBattleTable());

    document.querySelectorAll('[data-battle-order]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.activeBattle) return;
        audio.playBattleOrderVoice(btn.dataset.battleOrder);
        const line = this.activeBattle.issueOrder(btn.dataset.battleOrder);
        if (line) this.showFeedback(line);
        this.battleDirty = true;
        this.updateBattleToolbar();
      });
    });

    document.querySelectorAll('[data-battle-div]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.activeBattle) return;
        audio.playClick();
        this.activeBattle.selectDivision(Number(btn.dataset.battleDiv));
        this.battleDirty = true;
        this.updateBattleToolbar();
      });
    });

    document.querySelectorAll('[data-battle-ability]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.activeBattle || this.activeBattle.phase !== 'active') {
          this.showFeedback('Click Start Engagement before triggering Commander Abilities.');
          return;
        }
        if (this.activeBattle.triggerAbility(btn.dataset.battleAbility)) {
          audio.playWarHorn();
          this.battleDirty = true;
          this.updateBattleToolbar();
        }
      });
    });

    document.querySelectorAll('[data-officer-cmd]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!this.activeBattle || this.activeBattle.phase !== 'active') {
          this.showFeedback('Click Start Engagement before issuing Senior Officer Commands.');
          return;
        }
        const res = this.activeBattle.triggerOfficerCommand(btn.dataset.officerCmd);
        if (res?.ok) {
          audio.playWarHorn();
          this.showFeedback(`${res.command.officerName}: ${res.command.label} (${res.remainingUses} charge${res.remainingUses === 1 ? '' : 's'} left).`);
          this.battleDirty = true;
          this.updateBattleToolbar();
        } else if (res?.reason) {
          this.showFeedback(res.reason);
        }
      });
    });

    document.getElementById('btnAudienceBell')?.addEventListener('click', () => {
      audio.playClick();
      this.uiFilters.courtTab = 'briefing';
      this.openDrawer('court');
    });
  }

  updateAudienceBellUI() {
    const btn = document.getElementById('btnAudienceBell');
    if (!btn) return;
    const list = Array.isArray(this.sim?.state?.livingRealm?.pendingAudiences)
      ? this.sim.state.livingRealm.pendingAudiences
      : [];
    if (list.length > 0) {
      btn.style.display = 'inline-flex';
      btn.textContent = `🔔 Audience (${list.length})`;
      btn.title = `${list[0].headline || 'Proactive Audience Request'}`;
    } else {
      btn.style.display = 'none';
    }
  }

  updateBattleToolbar() {
    if (!this.activeBattle) return;
    this.battleDirty = true;
    const b = this.activeBattle;
    const startBtn = document.getElementById('btnBattleStart');
    startBtn.style.display = b.phase === 'deployment' ? 'inline-flex' : 'none';
    document.querySelectorAll('[data-battle-div]').forEach(btn => {
      btn.classList.toggle('gold', Number(btn.dataset.battleDiv) === b.selectedDivision);
    });
    const states = b.getAbilityStates();
    document.querySelectorAll('[data-battle-ability]').forEach(btn => {
      const st = states.find(s => s.id === btn.dataset.battleAbility);
      if (!st) {
        if (btn.dataset.battleAbility === 'sapper_charge') btn.style.display = 'none';
        return;
      }
      if (btn.dataset.battleAbility === 'sapper_charge') btn.style.display = 'inline-flex';
      const isReady = b.phase === 'active' && st.ready;
      btn.classList.toggle('gold', isReady);
      btn.textContent = st.ready ? `[${st.key}] ${st.label}` : `[${st.key}] ${Math.ceil(st.cd)}s`;
    });
    document.querySelectorAll('[data-officer-cmd]').forEach(btn => {
      const cmdId = btn.dataset.officerCmd;
      const cd = Number(b.officerCommandCooldowns?.[cmdId] || 0);
      const used = Number(b.officerCommandUses?.[cmdId] || 0);
      const maxU = cmdId === 'torren_ordered_withdrawal' ? 1 : 2;
      const rem = Math.max(0, maxU - used);
      const ready = b.phase === 'active' && rem > 0 && cd <= 0.01;
      btn.disabled = b.phase === 'active' && !ready;
      btn.classList.toggle('gold', ready);
    });
    const statusEl = document.getElementById('battleLogLine');
    if (b.aftermath) {
      const a = b.aftermath;
      statusEl.textContent = `${a.outcome === 'victory' ? 'VICTORY' : 'DEFEAT'} · Banner Remaining: ${a.playerRemaining} (Recoverable Wounded: ${a.woundedRecoverable}) · Enemy Losses: ${a.enemyLosses} · Ransoms: ${a.ransomValueSM} SM`;
    } else {
      statusEl.textContent = b.battleLog[0] || '';
    }
  }

  closeBattleTable() {
    let concludedAftermath = null;
    if (this.activeBattle && this.activeBattle.aftermath) {
      const res = this.sim.applyBattleAftermath(this.activeBattle.aftermath);
      if (res?.message) this.showFeedback(res.message);
      concludedAftermath = this.sim.state.politics.pendingBattleAftermath || null;
      this.refreshHUD();
    }
    this.activeBattle = null;
    audio.requestContextualMusic({ locationId: this.sim.state.logistics.playerParty.locationId, isWinter: this.sim.state.weather?.isWinter });
    document.getElementById('battleModalBackdrop').classList.remove('open');
    this.markMapDirty();
    if (concludedAftermath) {
      this.openBattleAftermathModal(concludedAftermath);
    }
  }

  confirmDestructiveAction(el, key, promptMsg) {
    if (!this._armedConfirms) this._armedConfirms = new Map();
    const now = Date.now();
    const prev = this._armedConfirms.get(key);
    if (prev && prev.expiresAt > now) {
      this._armedConfirms.delete(key);
      if (el) el.classList.remove('is-confirm-armed');
      return true;
    }
    this._armedConfirms.set(key, { expiresAt: now + 5000 });
    if (el) {
      el.classList.add('is-confirm-armed');
      setTimeout(() => {
        const cur = this._armedConfirms?.get(key);
        if (!cur || cur.expiresAt <= Date.now()) {
          this._armedConfirms?.delete(key);
          el.classList.remove('is-confirm-armed');
        }
      }, 5100);
    }
    audio.playClick();
    this.showFeedback(promptMsg);
    return false;
  }

  closeModal() {
    const returnSeat = this.activeParley ? this._returnToSettlement : null;
    this._returnToSettlement = null;
    this.activeSettlement = null;
    this.activeParley = null;
    this.activeDossierCharId = null;
    if (this.activeViewMode === 'seat') {
      document.getElementById('modalBackdrop').classList.remove('open');
      this.renderSovereignSeatView();
      return;
    }
    this.destroyL5Grounds();
    this.destroySeatDiorama3D();
    if (returnSeat) {
      this.openSettlementHub(returnSeat);
      return;
    }
    const partyLoc = this.sim.state.logistics.playerParty.locationId;
    audio.requestContextualMusic({ locationId: partyLoc, isWinter: this.sim.state.weather?.isWinter });
    if (audio.atmosphereEnabled) {
      audio.startAmbience(audio.resolveBiomeAmbience({ locationId: partyLoc, isWinter: this.sim.state.weather?.isWinter }));
    }
    document.getElementById('modalBackdrop').classList.remove('open');
    this.markMapDirty();
  }

  async quickSave() {
    const label = `Autosave · Day ${this.sim.state.meta.totalDaysElapsed + 1}`;
    const res = await saveGameSlot('autosave', label, this.sim.exportSnapshot());
    await this.refreshSaveList();
    if (res?.ok) {
      telemetry.trackEvent(TELEMETRY_EVENTS.SAVE_COMPLETED, { slot: 'autosave', backend: res.backend });
      this.showFeedback(`Quick-saved chronicle (${res.backend}).`);
      this.notifyOnboardingAction('quick_save');
    } else {
      telemetry.trackEvent(TELEMETRY_EVENTS.SAVE_FAILED, { slot: 'autosave' });
      this.showFeedback(res?.error || 'Quick-save failed: storage backend unavailable.');
    }
    return res;
  }

  async quickLoad() {
    const rec = await loadLatestAutosave();
    if (!rec) {
      this.showFeedback('No campaign autosave found in local storage yet. Use Quick Save (F5) first.');
      return { ok: false, missing: true };
    }
    if (!rec.ok || !rec.data) {
      this.showFeedback(rec.error || 'Autosave data appears corrupted and could not be restored.');
      return { ok: false, error: rec.error || 'Corrupted autosave' };
    }
    try {
      if (document.body.dataset.state === 'title') {
        this.startCampaign();
      }
      this.sim.importSnapshot(rec.data);
      this.mapRenderer?.invalidateChunks?.();
      this.mapRenderer?.terrainBaker?.invalidateChunks?.();
      const day = (this.sim.state.meta?.totalDaysElapsed || 0) + 1;
      const locId = this.sim.state.logistics?.playerParty?.locationId || 'blackthorne_keep';
      const locNode = this.sim.graph?.getNode?.(locId);
      const locName = locNode?.name || this.sim.state.logistics?.playerParty?.locationName || 'Blackthorne Keep';
      this.refreshHUD(DIRTY_ALL);
      if (this.activeDrawerId) {
        this.renderDrawer();
      }
      document.getElementById('modalBackdrop')?.classList.remove('open');
      if (locNode && this.mapRenderer?.centerOn) {
        this.mapRenderer.centerOn(locNode.x, locNode.y, Math.max(this.mapRenderer.camZoom || 1.15, 1.15));
      }
      this.markMapDirty();
      audio.requestContextualMusic?.({ locationId: locId, isWinter: this.sim.state.weather?.isWinter });
      audio.playSealStamp?.();
      this.showFeedback(`Quick-loaded Day ${day} chronicle at ${locName} (${rec.backend || 'localStorage'}).`);
      return { ok: true, day, locationId: locId, locationName: locName, backend: rec.backend || 'localStorage' };
    } catch (err) {
      const message = err?.message || String(err);
      this.showFeedback(`Quick-load failed: ${message}`);
      return { ok: false, error: message };
    }
  }

  async refreshSaveList() {
    this.saveListCache = await listSaveSlots();
    const contBtn = document.getElementById('continueSaveBtn');
    if (contBtn) {
      contBtn.style.display = 'inline-flex';
      contBtn.classList.toggle('is-empty', this.saveListCache.length === 0);
      contBtn.title = this.saveListCache.length
        ? `Resume saved chronicle (${this.saveListCache[0]?.label || 'Autosave'})`
        : 'No saved chronicle yet — begins a new Day 1 campaign';
    }
    const quickLoadBtn = document.getElementById('btnQuickLoad');
    if (quickLoadBtn) {
      const autoSlot = this.saveListCache.find((s) => s.slotId === 'autosave');
      quickLoadBtn.title = autoSlot
        ? `Quick Load Latest Autosave: ${autoSlot.label || `Day ${autoSlot.day || 1}`} (F9)`
        : 'Quick Load Latest Autosave from Local Storage (F9)';
    }
  }

  showFeedback(msg) {
    const cleanMsg = String(msg || '').trim();
    if (cleanMsg) {
      if (!Array.isArray(this.notificationHistory)) this.notificationHistory = [];
      const lower = cleanMsg.toLowerCase();
      let category = 'Chronicle';
      let targetDrawer = 'court';
      if (/march|muster|banner|reservist|iron|armoury|siege|patrol/i.test(lower)) {
        category = 'Military';
        targetDrawer = 'military';
      } else if (/grain|granary|treasury|tax|sm\b|silver|trade|tariff|convoy|build/i.test(lower)) {
        category = 'Economic';
        targetDrawer = 'trade';
      } else if (/elector|permit|parley|embassy|pact|compact|treaty|frostgate/i.test(lower)) {
        category = 'Diplomatic';
        targetDrawer = 'diplomacy';
      } else if (/council|motion|anomaly|cipher/i.test(lower)) {
        category = 'Council';
        targetDrawer = 'court';
      } else if (/save|export|import|slot/i.test(lower)) {
        category = 'Archive';
        targetDrawer = 'saves';
      }
      const entry = {
        message: cleanMsg,
        category,
        targetDrawer,
        day: (this.sim?.state?.meta?.totalDaysElapsed || 0) + 1,
        timestamp: new Date().toISOString()
      };
      this.notificationHistory.unshift(entry);
      if (this.notificationHistory.length > 25) this.notificationHistory.length = 25;
      if (this.sim?.state) {
        if (!Array.isArray(this.sim.state.uiNotifications)) this.sim.state.uiNotifications = [];
        this.sim.state.uiNotifications.unshift(entry);
        if (this.sim.state.uiNotifications.length > 25) this.sim.state.uiNotifications.length = 25;
      }
    }
    const el = document.getElementById('feedbackBanner');
    if (!el) return;
    el.textContent = cleanMsg;
    el.classList.add('show');
    clearTimeout(this.feedbackTimer);
    this.feedbackTimer = setTimeout(() => el.classList.remove('show'), 4200);
  }

  checkTerritorialSealReceipts() {
    const events = this.sim?.state?.livingRealm?.causalEvents;
    if (!Array.isArray(events) || !events.length) {
      this._seenSealEventIds = this._seenSealEventIds || new Set();
      return;
    }
    if (!this._seenSealEventIds) {
      this._seenSealEventIds = new Set(events.map(e => e.id).filter(Boolean));
      return;
    }
    const receiptTypes = new Set([
      'SIEGE_LIFTED',
      'HOLDING_OCCUPIED',
      'OCCUPATION_ESTABLISHED',
      'HOLDING_LIBERATED',
      'PEACE_RATIFIED',
      'PEACE_TREATY_RATIFIED',
      'CONTINENTAL_PEACE_RATIFIED',
      'COUNTER_SIEGE_STARTED'
    ]);
    for (const ev of events) {
      if (!ev?.id || this._seenSealEventIds.has(ev.id)) continue;
      this._seenSealEventIds.add(ev.id);
      if (!receiptTypes.has(ev.type)) continue;
      const ripples = [];
      const siteId = ev.settlementId || ev.originNodeId || ev.primaryEntityId || null;
      if (siteId && this.sim.graph?.getNode(siteId)) {
        const nodeName = this.sim.graph.getNode(siteId).name || siteId;
        ripples.push(`Site updated: ${nodeName} borders, garrison & supply network recalculated.`);
      }
      if (Array.isArray(ev.cededHoldings) && ev.cededHoldings.length) {
        const names = ev.cededHoldings.map(id => this.sim.graph?.getNode(id)?.name || id).join(', ');
        ripples.push(`Legal sovereignty transferred: ${names}.`);
      }
      if (ev.type === 'SIEGE_LIFTED') {
        ripples.push('Hostile circumvallation cleared; defender walls & supply restored.');
      } else if (ev.type === 'HOLDING_OCCUPIED' || ev.type === 'OCCUPATION_ESTABLISHED') {
        ripples.push('Military occupation active (striped overlay); permanent transfer requires Peace Treaty.');
      } else if (ev.type === 'COUNTER_SIEGE_STARTED') {
        ripples.push('Fortified occupation garrison held — enemy relief column forced into siege.');
      }
      ripples.push('Recorded permanently in Sovereign Annals & NPC court memory.');
      this.showSealReceipt({
        title: ev.title || 'Sovereign Seal Consequence Recorded',
        subtitle: ev.summary || '',
        ripples
      });
      break;
    }
  }

  showSealReceipt({ title, subtitle = '', ripples = [] } = {}) {
    const box = document.getElementById('sealReceiptToast');
    if (!box) return;
    const escHtml = (v) => String(v || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    box.innerHTML = `
      <div class="seal-receipt-head">
        <strong>✦ ${escHtml(title || 'Sovereign Seal Recorded')}</strong>
        <button type="button" class="seal-receipt-close" aria-label="Dismiss receipt">×</button>
      </div>
      ${subtitle ? `<p class="seal-receipt-sub">${escHtml(subtitle)}</p>` : ''}
      ${ripples.length ? `<ul class="seal-receipt-list">${ripples.map(r => `<li>${escHtml(r)}</li>`).join('')}</ul>` : ''}
    `;
    box.querySelector('.seal-receipt-close')?.addEventListener('click', () => {
      box.hidden = true;
      clearTimeout(this._sealReceiptTimer);
    });
    box.hidden = false;
    clearTimeout(this._sealReceiptTimer);
    this._sealReceiptTimer = setTimeout(() => { box.hidden = true; }, 7500);
  }

  notifyOnboardingAction(actionName) {
    if (!this.onboarding || this.sim.state.tutorialStep < 0) return false;
    const advanced = this.onboarding.notifyPlayerAction(actionName);
    if (advanced) {
      const next = this.onboarding.getCurrentBeat();
      this.sim.state.tutorialStep = next ? this.onboarding.index : -1;
      this.renderTutorial();
    }
    return advanced;
  }

  renderTutorial() {
    const box = document.getElementById('tutorialToast');
    if (!box) return;
    const step = this.sim.state.tutorialStep;
    if (step < 0 || step >= DAWN_WATCH_BEATS.length || this.onboarding?.skipped || this.onboarding?.finished) {
      box.style.display = 'none';
      box.classList.remove('is-collapsed');
      return;
    }
    if (this.onboarding && this.onboarding.index !== step) {
      this.onboarding.index = Math.max(0, Math.min(DAWN_WATCH_BEATS.length - 1, step));
    }
    const beat = this.onboarding?.getCurrentBeat() || DAWN_WATCH_BEATS[step];
    if (!beat) {
      box.style.display = 'none';
      return;
    }
    const guidanceLevel = this.sim.state.meta?.guidanceLevel || 'standard';
    box.style.display = 'block';
    box.dataset.beatId = beat.id;
    box.classList.toggle('is-collapsed', Boolean(this.tutorialCollapsed));
    if (this.tutorialCollapsed) {
      box.innerHTML = `
        <div class="tutorial-pill-row">
          <button type="button" class="tutorial-pill-expand" data-action="tutorial-toggle-collapse" aria-expanded="false">
            <span class="tutorial-pill-sigil">✦</span>
            <span>Dawn Watch · Beat ${beat.step}/${DAWN_WATCH_BEATS.length}</span>
            <span class="tutorial-pill-cta">Expand ↗</span>
          </button>
          <button type="button" class="tutorial-pill-close" data-action="tutorial-dismiss" title="Dismiss guide" aria-label="Dismiss guide">×</button>
        </div>
      `;
      return;
    }
    const pipsHtml = DAWN_WATCH_BEATS.map((b, i) => {
      const cls = i < step ? 'done' : (i === step ? 'active' : 'pending');
      return `<span class="dawn-pip dawn-pip--${cls}" title="${b.title}"></span>`;
    }).join('');
    box.innerHTML = `
      <div class="tutorial-toast-head">
        <div>
          <h4>${beat.title}</h4>
          <div class="dawn-pip-row" aria-label="Dawn Watch progress ${beat.step} of ${DAWN_WATCH_BEATS.length}">${pipsHtml}</div>
        </div>
        <button type="button" class="tutorial-collapse-btn" data-action="tutorial-toggle-collapse" aria-expanded="true" title="Minimize into compact pill">− Minimize</button>
      </div>
      <p>${beat.summary}</p>
      ${guidanceLevel !== 'expert' ? `
        <div style="font-size:11px;color:#cfc5ad;margin:4px 0 8px;border-left:2px solid var(--gold);padding-left:8px">
          Adaptive trigger: completes automatically when you perform this watch duty, or press <strong>${beat.ctaLabel}</strong> below.
        </div>
      ` : ''}
      <div class="action-row" style="margin-top:0;flex-wrap:wrap;gap:6px">
        ${step > 0 ? `<button type="button" class="cmd-btn" data-action="tutorial-prev">← Back</button>` : ''}
        <button type="button" class="cmd-btn gold" data-action="onboarding-cta" data-cta="${beat.ctaAction}">${beat.ctaLabel}</button>
        <button type="button" class="cmd-btn" data-action="tutorial-next">${step === DAWN_WATCH_BEATS.length - 1 ? 'Finish Guide' : 'Next Beat →'}</button>
        <button type="button" class="cmd-btn" data-action="tutorial-dismiss">Skip Guide</button>
      </div>
    `;
  }

  refreshClockUI() {
    document.getElementById('clockReadout').textContent = this.sim.getFormattedDate();
    const pauseBtn = document.getElementById('btnPauseClock');
    pauseBtn.classList.toggle('active', this.sim.state.meta.paused);
    pauseBtn.textContent = this.sim.state.meta.paused ? 'Paused' : 'Live';
    document.querySelectorAll('[data-speed]').forEach(btn => {
      btn.classList.toggle('active', !this.sim.state.meta.paused && Number(btn.dataset.speed) === this.sim.state.meta.speed);
    });
    this.updateAudienceBellUI();
  }

  refreshLocationDossierOnly() {
    const locHost = document.getElementById('locationDossierHost');
    if (!locHost) return;
    if (this.selectedWildernessLocId !== null && this.selectedWildernessLocId >= 0) {
      locHost.innerHTML = renderWildernessCellPanelHTML(this.world, this.selectedWildernessLocId, this.sim);
    } else {
      const targetId = this.selectedLocationDossierId || this.mapRenderer?.selectedSettlementId || 'blackthorne_keep';
      locHost.innerHTML = renderLocationDossierPanelHTML(this.sim, targetId);
    }
  }

  refreshOutlinerOnly(browserOnly = false, includeBrowser = true) {
    if (!browserOnly) {
      const timersEl = document.getElementById('outlinerTimers');
      if (timersEl) timersEl.innerHTML = renderOutlinerTimers(this.sim, this.mapRenderer);
      const ovEl = document.getElementById('atlasOverlayGrid');
      if (ovEl) ovEl.innerHTML = renderAtlasOverlayControlsHTML(this.sim, this.mapRenderer.overlayToggles);
      const locHost = document.getElementById('locationDossierHost');
      if (locHost) {
        if (this.selectedWildernessLocId !== null && this.selectedWildernessLocId >= 0) {
          locHost.innerHTML = renderWildernessCellPanelHTML(this.world, this.selectedWildernessLocId, this.sim);
        } else {
          const targetId = this.selectedLocationDossierId || this.mapRenderer.selectedSettlementId || 'blackthorne_keep';
          locHost.innerHTML = renderLocationDossierPanelHTML(this.sim, targetId);
        }
      }
    }
    const browserHost = includeBrowser ? document.getElementById('locationBrowserHost') : null;
    if (browserHost) {
      const searchFocused = !browserOnly && document.activeElement?.id === 'locationBrowserSearch';
      if (!searchFocused) {
        browserHost.innerHTML = renderLocationBrowserPanelHTML(
          this.sim,
          {
            query: this.uiFilters.locBrowserQuery,
            polityId: this.uiFilters.locBrowserPolity,
            illustratedOnly: this.uiFilters.locBrowserIllustratedOnly,
            scope: this.uiFilters.locBrowserScope
          },
          this.selectedLocationDossierId || this.mapRenderer.selectedSettlementId || 'blackthorne_keep'
        );
      }
    }
  }

  refreshHUD(dirtyMask = DIRTY_ALL) {
    if (dirtyMask & DIRTY_CLOCK) {
      this.refreshClockUI();
    }
    if (dirtyMask & (DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_ALERTS)) {
      const metricsEl = document.getElementById('topMetricsStrip');
      if (metricsEl) metricsEl.innerHTML = renderTopMetrics(this.sim);
      const alertsEl = document.getElementById('topAlertRibbon');
      if (alertsEl) alertsEl.innerHTML = renderTopAlertRibbon(this.sim);
      const forceEl = document.getElementById('selectedForceStrip');
      if (forceEl) forceEl.innerHTML = renderSelectedForceStripHTML(this.sim);
      const medSub = document.getElementById('sovereignMedallionSub');
      if (medSub) {
        const bb = this.sim.state?.logistics?.blackBanner || {};
        const pLocId = this.sim.state?.logistics?.playerParty?.locationId || 'blackthorne_keep';
        const pLoc = CANON_SETTLEMENTS.find(s => s.id === pLocId)?.name || 'Blackthorne';
        const shortLoc = pLoc.replace(/ Keep| Citadel| Exchange Yard/g, '');
        const activeBanner = bb.active ?? 200;
        const maxBanner = bb.swornTotal ?? 1000;
        medSub.textContent = `${shortLoc} · ${activeBanner}/${maxBanner} Sworn`;
      }
    }
    if (dirtyMask & (DIRTY_POLITICS | DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_ALERTS)) {
      const rail = document.getElementById('leftStatecraftRail');
      if (rail) rail.innerHTML = renderLeftRailHTML(this.sim, this.activeDrawerId);
    }
    if (dirtyMask & (DIRTY_LOGISTICS | DIRTY_ALERTS | DIRTY_POLITICS | DIRTY_SELECTION)) {
      this.refreshOutlinerOnly(false, Boolean(dirtyMask & DIRTY_SELECTION));
    }
    if (this.activeDrawerId) {
      const subMask = DRAWER_DIRTY_MASK[this.activeDrawerId];
      if (subMask === undefined || (dirtyMask & subMask)) {
        this.renderDrawer();
      }
    }
    if (this.activeSettlement && (dirtyMask & (DIRTY_ECONOMY | DIRTY_LOGISTICS | DIRTY_POLITICS | DIRTY_SELECTION))) {
      this.renderActiveSettlementHub();
    }
    if (this.sim?.state?.logistics?.pendingFieldEngagement && !this.sim.state.logistics.pendingFieldEngagement.resolved) {
      this.openFieldEngagementModal();
    }
  }

  loop(now) {
    const rawDt = Math.max(0, (now - this.lastFrameTime) / 1000);
    const dt = Math.min(0.05, rawDt);
    this.lastFrameTime = now;

    if (document.body.dataset.state === 'playing') {
      if (this.activeBattle) {
        if (!this.activeBattle.paused) {
          this.activeBattle.step(dt);
          this.battleDirty = true;
        }
        if (this.battleDirty) {
          this.battleDirty = false;
          const bCanvas = document.getElementById('battleCanvas');
          const rect = bCanvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const bw = Math.max(1, Math.floor(rect.width));
          const bh = Math.max(1, Math.floor(rect.height));
          if (bCanvas.width !== Math.floor(bw * dpr) || bCanvas.height !== Math.floor(bh * dpr)) {
            bCanvas.width = Math.floor(bw * dpr);
            bCanvas.height = Math.floor(bh * dpr);
          }
          const bctx = bCanvas.getContext('2d', { alpha: false });
          bctx.save();
          bctx.scale(dpr, dpr);
          this.activeBattle.render(bctx, bw, bh);
          bctx.restore();
          if (this.activeBattle.aftermath) this.updateBattleToolbar();
        }
      } else {
        // Advance discrete simulation hours when unpaused and no modal overlay covers the screen
        const modalCovering = this.isModalCoveringMap();
        if (!this.sim.state.meta.paused && !modalCovering) {
          const hoursPerSec = this.sim.state.meta.speed === 3 ? 12 : this.sim.state.meta.speed === 2 ? 4 : 1.25;
          this.tickAccumulator += dt * hoursPerSec;
          let steps = 0;
          while (this.tickAccumulator >= 1 && steps < 4) {
            this.sim.stepHour();
            this.tickAccumulator -= 1;
            steps++;
          }
        }
        // Dirty-flag / active-motion map rendering: halt full-frame redraws when any modal covers the viewport or when paused & idle
        if (!modalCovering) {
          const needsRender =
            !this.sim.state.meta.paused ||
            Boolean(this.dragState) ||
            Boolean(this.mapRenderer.activeStroke) ||
            Boolean(this.mapRenderer.hoveredRoutePreview) ||
            Boolean(this.mapRenderer.cameraAnimating) ||
            Math.abs(this.mapRenderer.panVelX || 0) > 4 ||
            Math.abs(this.mapRenderer.panVelY || 0) > 4 ||
            Boolean(this.mapDirty) ||
            now < this.mapWarmupUntil;
          if (needsRender) {
            this.mapDirty = false;
            const drawStart = performance.now();
            this.mapRenderer.render(dt);
            if (!this._minimapCanvasEl) this._minimapCanvasEl = document.getElementById('minimapCanvas');
            this.mapRenderer.renderMinimap(this._minimapCanvasEl);
            const drawMs = performance.now() - drawStart;
            telemetry.recordFrameSample(drawMs);
            if (now - this.lastTelemetryFlushAt >= 60000) {
              this.lastTelemetryFlushAt = now;
              telemetry.flushFramePacingEvent(this.mapRenderer?.getZoomTier ? this.mapRenderer.getZoomTier() : 1);
            }
            this.syncZoomTierButtons();
          }
        }
      }
    }

    requestAnimationFrame(t => this.loop(t));
  }
}

window.__BLACK_WARRANT_APP__ = new BlackWarrantApp();
window.blackWarrantApp = window.__BLACK_WARRANT_APP__;
initTitleHeraldryAndCodex(window.__BLACK_WARRANT_APP__);

// Phase 5.0 Offline-First PWA Service Worker Registration (skipped cleanly in ?automation=1 / ?nosw=1)
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
  const sp = new URLSearchParams(window.location.search || '');
  if (sp.get('automation') !== '1' && sp.get('nosw') !== '1') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              window.__BLACK_WARRANT_APP__?.showFeedback?.('New Chronicle Build Available — Reload to update offline cache.');
            }
          });
        });
      }).catch(() => {});
    });
  }
}

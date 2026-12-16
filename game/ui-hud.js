/**
 * Thin Barrel Re-Export for Unified 3-Zone HUD & Modals
 * Preserves backward-compatible named imports for game/main.js and tests/game-simulation.test.mjs.
 */

export {
  LEFT_DRAWERS,
  BOTTOM_DOCK,
  renderLeftRailHTML,
  renderTopMetrics,
  renderTopAlertRibbon,
  renderSelectedForceStripHTML,
  renderOutlinerTimers,
  renderMapLensesHTML
} from './ui-chrome.js';

export {
  ALL_18_CANON_JPG_CODEX,
  ALL_CANON_JPG_CODEX,
  EXTENDED_JPG_CODEX,
  ALL_77_CANON_JPG_CODEX,
  NEW_20_CHARACTER_ART_CODEX,
  ALL_97_CANON_JPG_CODEX,
  NEW_50_LOCATION_ART_CODEX,
  ALL_147_CANON_JPG_CODEX,
  NEW_28_CHARACTER_ART_CODEX,
  NEW_1_FACTION_ART_CODEX,
  NEW_62_LOCATION_ART_CODEX,
  ALL_238_CANON_JPG_CODEX,
  ALL_239_CANON_JPG_CODEX,
  ALL_240_CANON_JPG_CODEX,
  renderDrawerContent
} from './ui-drawers.js';

export {
  renderSettlementHubHTML,
  renderDialogueStageHTML,
  renderWarCouncilHTML,
  renderGreatGatheringSummitHTML,
  renderTreatyDrafterHTML,
  renderTimelapseModalHTML,
  renderWritDrafterHTML,
  renderAISettingsModalHTML,
  renderDilemmaModalHTML,
  renderBattleAftermathModalHTML,
  renderOverlandSiegeModalHTML,
  renderPeaceConferenceModalHTML,
  renderFieldEngagementModalHTML,
  renderCampaignEndingModalHTML,
  renderFrontierInterceptionModalHTML,
  renderAudioMixerModalHTML
} from './ui-modals.js';

export { renderChronicleBookModalHTML } from './ui-book-reader.js';
export { renderRoyalCourtDashboardHTML } from './ui/court-dashboard.js';
export { renderCharacterDossierModalHTML } from './ui/character-dossier.js';
export {
  DEFAULT_ATLAS_OVERLAYS,
  renderAtlasOverlayControlsHTML,
  renderMapLegendHTML,
  renderLocationDossierPanelHTML,
  renderWildernessCellPanelHTML,
  renderLocationBrowserPanelHTML
} from './ui/atlas-overlays.js';
export { renderWorldChronicleDrawerHTML } from './ui/world-chronicle.js';
export { EntityNavigator } from './ui/entity-navigation.js';
export { buildTooltipDataForTarget, renderTooltipHTML, initTooltipEngine } from './ui/tooltip-engine.js';
export { queryCommandPalette, createCommandPaletteController } from './ui/command-palette.js';

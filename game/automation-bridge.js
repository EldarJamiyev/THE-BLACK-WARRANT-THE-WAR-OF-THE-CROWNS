/**
 * Guarded Semantic Game Automation Bridge (game/automation-bridge.js)
 *
 * Security & Determinism Rules:
 *   - Strictly inactive unless running on loopback (`127.0.0.1` / `localhost`)
 *     AND explicitly opted-in via `?automation=1` or `localStorage.bw_automation === '1'`.
 *   - Exposes `window.__BW_AUTOMATION__` for Playwright CDP / automated QA harnesses
 *     so tests query semantic game state, coordinates, accessibility, and frame metrics
 *     instead of fragile pixel guessing.
 */

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export function isAutomationEligible(win = (typeof window !== 'undefined' ? window : null)) {
  if (!win || !win.location) return false;
  const host = String(win.location.hostname || '').toLowerCase();
  if (!LOOPBACK_HOSTS.has(host)) return false;
  try {
    const params = new URLSearchParams(win.location.search || '');
    if (params.get('automation') === '1' || params.get('autostart') === '1') return true;
  } catch {
    // ignore URL errors
  }
  try {
    if (win.localStorage && win.localStorage.getItem('bw_automation') === '1') return true;
  } catch {
    // ignore storage errors
  }
  return false;
}

export function createAutomationApi(hooks = {}) {
  const {
    getSim,
    getRenderer,
    getTelemetry,
    getLocaleInfo,
    getGraphicsProfile,
    getActiveUIState,
    dispatchSemanticAction
  } = hooks;

  return Object.freeze({
    version: '1.0.0',

    getStateSummary() {
      const sim = typeof getSim === 'function' ? getSim() : null;
      const s = sim?.state || null;
      const renderer = typeof getRenderer === 'function' ? getRenderer() : null;
      const tel = typeof getTelemetry === 'function' ? getTelemetry() : null;
      const localeInfo = typeof getLocaleInfo === 'function' ? getLocaleInfo() : { locale: 'en', dir: 'ltr' };
      const ui = typeof getActiveUIState === 'function' ? getActiveUIState() : {};
      return {
        ready: Boolean(s),
        day: s ? (s.meta?.totalDaysElapsed || 0) + 1 : 0,
        hour: s?.meta?.hour ?? 0,
        season: s?.weather?.season ?? null,
        locationId: s?.logistics?.playerParty?.locationId ?? null,
        treasurySM: s ? Math.round(s.economy?.treasurySM ?? 0) : 0,
        grainStoresT: s ? Math.round(s.economy?.grainStoresT ?? 0) : 0,
        bannerMobilized: s?.logistics?.blackBanner?.mobilizedStrength ?? 0,
        bannerTotal: s?.logistics?.blackBanner?.totalSworn ?? 0,
        electorsSupported: sim && typeof sim.getElectorSupportCount === 'function' ? sim.getElectorSupportCount() : 0,
        activeDilemmaId: s?.politics?.activeDilemma?.id ?? null,
        schemaVersion: s?.meta?.schemaVersion ?? null,
        activeDrawer: ui.activeDrawer || null,
        activeModal: ui.activeModal || null,
        battleOpen: Boolean(ui.battleOpen),
        onboardingStep: ui.onboardingStep ?? null,
        mapLens: renderer?.activeLens || null,
        zoomTier: renderer?.getZoomTier ? renderer.getZoomTier() : (renderer?.zoomTier || 1),
        camera: renderer?.camera ? { x: Math.round(renderer.camera.x), y: Math.round(renderer.camera.y), zoom: Number((renderer.camera.zoom || 1).toFixed(4)) } : null,
        graphicsProfile: typeof getGraphicsProfile === 'function' ? getGraphicsProfile() : 'balanced',
        locale: localeInfo.locale || 'en',
        dir: localeInfo.dir || 'ltr',
        framePacing: tel && typeof tel.getFramePacingStats === 'function' ? tel.getFramePacingStats() : null
      };
    },

    dispatchSemanticAction(actionId, payload = {}) {
      if (typeof dispatchSemanticAction !== 'function') {
        return { ok: false, error: 'Semantic dispatcher not wired.' };
      }
      return dispatchSemanticAction(String(actionId || ''), payload || {});
    },

    worldToScreen(nodeId) {
      const sim = typeof getSim === 'function' ? getSim() : null;
      const renderer = typeof getRenderer === 'function' ? getRenderer() : null;
      if (!sim || !renderer || typeof renderer.worldToScreen !== 'function') {
        return { ok: false, error: 'Renderer or simulation unavailable.' };
      }
      const node = sim.settlementsById?.get?.(nodeId) || sim.world?.settlements?.find?.(st => st.id === nodeId);
      if (!node) return { ok: false, error: `Unknown nodeId: ${nodeId}` };
      const pt = renderer.worldToScreen(node.x, node.y);
      return { ok: true, nodeId: node.id, name: node.name, x: Math.round(pt.x), y: Math.round(pt.y) };
    },

    getVisibleInteractiveNodes(limit = 40) {
      const sim = typeof getSim === 'function' ? getSim() : null;
      const renderer = typeof getRenderer === 'function' ? getRenderer() : null;
      if (!sim || !renderer || typeof renderer.worldToScreen !== 'function') return [];
      const w = renderer.canvas?.clientWidth || 1280;
      const h = renderer.canvas?.clientHeight || 720;
      const out = [];
      const list = sim.world?.settlements || [];
      for (const node of list) {
        const pt = renderer.worldToScreen(node.x, node.y);
        if (pt.x >= 0 && pt.x <= w && pt.y >= 0 && pt.y <= h) {
          out.push({ id: node.id, name: node.name, x: Math.round(pt.x), y: Math.round(pt.y), tier: node.tier || 3 });
          if (out.length >= limit) break;
        }
      }
      return out;
    },

    getDOMAccessibilitySnapshot(doc = (typeof document !== 'undefined' ? document : null)) {
      if (!doc || !doc.documentElement) return { ok: false, error: 'No DOM document available.' };
      const vw = doc.documentElement.clientWidth || 0;
      const sw = doc.documentElement.scrollWidth || 0;
      const horizontalOverflowPx = Math.max(0, sw - vw);
      const interactive = Array.from(doc.querySelectorAll('button, a, input, select, [role="button"], [role="tab"]'))
        .filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
      const smallTouchTargets = [];
      const isCompact = vw > 0 && vw <= 768;
      if (isCompact) {
        for (const el of interactive) {
          const rect = el.getBoundingClientRect();
          if (rect.width < 40 || rect.height < 40) {
            smallTouchTargets.push({
              id: el.id || el.dataset?.bwId || el.dataset?.action || el.tagName,
              width: Math.round(rect.width),
              height: Math.round(rect.height)
            });
          }
        }
      }
      return {
        ok: horizontalOverflowPx <= 2,
        viewportWidth: vw,
        scrollWidth: sw,
        horizontalOverflowPx,
        visibleInteractiveCount: interactive.length,
        compactViewport: isCompact,
        smallTouchTargets: smallTouchTargets.slice(0, 20),
        locale: doc.documentElement.dataset?.locale || doc.documentElement.lang || 'en',
        dir: doc.documentElement.dir || 'ltr'
      };
    }
  });
}

export function installAutomationBridge(hooks = {}, win = (typeof window !== 'undefined' ? window : null)) {
  if (!isAutomationEligible(win)) return null;
  const api = createAutomationApi(hooks);
  win.__BW_AUTOMATION__ = api;
  return api;
}

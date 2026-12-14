/**
 * Failure-Safe, Privacy-Safe Local Game Analytics & Playtest Telemetry (game/telemetry.js)
 *
 * Design Guarantees:
 *   - Language-independent, versioned event taxonomy (`TELEMETRY_SCHEMA_VERSION = 1`).
 *   - Bounded ring buffer (`MAX_TELEMETRY_EVENTS = 1000`) persisted safely in localStorage/memory.
 *   - Zero PII, zero raw dialogue/prompt bodies, and active scrubbing of credential patterns.
 *   - Strictly failure-safe: no throw or storage quota error can ever interrupt gameplay.
 */

export const TELEMETRY_SCHEMA_VERSION = 1;
export const MAX_TELEMETRY_EVENTS = 1000;
const STORAGE_KEY = 'bw_telemetry_ring_v1';

export const TELEMETRY_EVENTS = Object.freeze({
  SESSION_START: 'session_start',
  CAMPAIGN_START: 'campaign_start',
  ONBOARDING_STEP_STARTED: 'onboarding_step_started',
  ONBOARDING_STEP_COMPLETED: 'onboarding_step_completed',
  ONBOARDING_SKIPPED: 'onboarding_skipped',
  DRAWER_OPENED: 'drawer_opened',
  DRAWER_ABANDONED: 'drawer_abandoned',
  PRESENCE_CHARACTER_OPENED: 'presence_character_opened',
  LENS_CHANGED: 'lens_changed',
  DILEMMA_PRESENTED: 'dilemma_presented',
  DILEMMA_RESOLVED: 'dilemma_resolved',
  PARLEY_OPENED: 'parley_opened',
  EVIDENCE_PRESENTED: 'evidence_presented',
  WAR_COUNCIL_CONVENED: 'war_council_convened',
  COURIER_INTERCEPTED: 'courier_intercepted',
  BATTLE_STARTED: 'battle_started',
  BATTLE_COMPLETED: 'battle_completed',
  ELECTOR_ALIGNMENT_CHANGED: 'elector_alignment_changed',
  ENDING_REACHED: 'ending_reached',
  SAVE_COMPLETED: 'save_completed',
  SAVE_FAILED: 'save_failed',
  FRAME_PACING_SAMPLE: 'frame_pacing_sample',
  GRAPHICS_PROFILE_CHANGED: 'graphics_profile_changed',
  LOCALE_CHANGED: 'locale_changed',
  ASSET_LOAD_TIMING: 'asset_load_timing',
  AI_PROVIDER_FALLBACK: 'ai_provider_fallback',
  AUDIO_DECODE_ERROR: 'audio_decode_error',
  SESSION_EXIT: 'session_exit'
});

const SECRET_OR_PII_RE = /(?:hf_[A-Za-z0-9]+|sk-[A-Za-z0-9_-]+|sk_[A-Za-z0-9_-]+|gsk_[A-Za-z0-9_-]+|fal_sk_[A-Za-z0-9_-]+|r8_[A-Za-z0-9_-]+|pixl_[A-Za-z0-9_-]+|AIza[0-9A-Za-z_-]+|AQ\.[A-Za-z0-9._-]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
const FORBIDDEN_KEYS = new Set(['prompt', 'message', 'text', 'dialogue', 'transcript', 'apikey', 'api_key', 'token', 'secret', 'password', 'email', 'authorization']);

function sanitizeValue(val, depth = 0) {
  if (depth > 3 || val == null) return val ?? null;
  if (typeof val === 'number') return Number.isFinite(val) ? Number(val.toFixed(4)) : 0;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    return val.replace(SECRET_OR_PII_RE, '[REDACTED]').slice(0, 120);
  }
  if (Array.isArray(val)) {
    return val.slice(0, 12).map(item => sanitizeValue(item, depth + 1));
  }
  if (typeof val === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (FORBIDDEN_KEYS.has(String(k).toLowerCase())) continue;
      clean[String(k).slice(0, 48)] = sanitizeValue(v, depth + 1);
    }
    return clean;
  }
  return null;
}

function percentile(sortedArr, p) {
  if (!sortedArr.length) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.max(0, Math.floor((p / 100) * sortedArr.length)));
  return Number(sortedArr[idx].toFixed(2));
}

export class TelemetryCollector {
  constructor(options = {}) {
    this.maxEvents = Math.max(50, Number(options.maxEvents || MAX_TELEMETRY_EVENTS));
    this.storage = options.storage !== undefined
      ? options.storage
      : (typeof localStorage !== 'undefined' ? localStorage : null);
    this.sessionId = `bw_${Date.now().toString(36)}_${Math.floor(Math.random() * 0xffff).toString(36)}`;
    this.events = [];
    this.frameSamplesMs = [];
    this.maxFrameSamples = 300;
    this.contextProvider = typeof options.contextProvider === 'function' ? options.contextProvider : null;
    this._loadPersisted();
  }

  setContextProvider(fn) {
    this.contextProvider = typeof fn === 'function' ? fn : null;
  }

  _loadPersisted() {
    try {
      if (!this.storage || typeof this.storage.getItem !== 'function') return;
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.events = parsed.slice(-this.maxEvents);
      }
    } catch {
      this.events = [];
    }
  }

  _persist() {
    try {
      if (!this.storage || typeof this.storage.setItem !== 'function') return;
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.events.slice(-this.maxEvents)));
    } catch {
      // Failure-safe: ignore QuotaExceededError or private-mode storage failures
    }
  }

  _getBaseContext() {
    try {
      const ctx = this.contextProvider ? (this.contextProvider() || {}) : {};
      return {
        schemaVersion: TELEMETRY_SCHEMA_VERSION,
        locale: sanitizeValue(ctx.locale || 'en'),
        viewportClass: sanitizeValue(ctx.viewportClass || 'desktop'),
        graphicsProfile: sanitizeValue(ctx.graphicsProfile || 'balanced'),
        campaignDay: Number.isFinite(Number(ctx.campaignDay)) ? Math.floor(Number(ctx.campaignDay)) : 1
      };
    } catch {
      return {
        schemaVersion: TELEMETRY_SCHEMA_VERSION,
        locale: 'en',
        viewportClass: 'desktop',
        graphicsProfile: 'balanced',
        campaignDay: 1
      };
    }
  }

  trackEvent(eventName, payload = {}) {
    try {
      const name = String(eventName || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 64);
      if (!name) return null;
      const entry = {
        v: TELEMETRY_SCHEMA_VERSION,
        ts: new Date().toISOString(),
        sid: this.sessionId,
        event: name,
        ctx: this._getBaseContext(),
        data: sanitizeValue(payload) || {}
      };
      this.events.push(entry);
      if (this.events.length > this.maxEvents) {
        this.events.splice(0, this.events.length - this.maxEvents);
      }
      this._persist();
      return entry;
    } catch {
      return null;
    }
  }

  recordFrameSample(drawMs) {
    const ms = Number(drawMs);
    if (!Number.isFinite(ms) || ms < 0 || ms > 5000) return;
    this.frameSamplesMs.push(ms);
    if (this.frameSamplesMs.length > this.maxFrameSamples) {
      this.frameSamplesMs.shift();
    }
  }

  getFramePacingStats() {
    if (!this.frameSamplesMs.length) {
      return { samples: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, avgMs: 0 };
    }
    const sorted = [...this.frameSamplesMs].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    return {
      samples: sorted.length,
      p50Ms: percentile(sorted, 50),
      p95Ms: percentile(sorted, 95),
      p99Ms: percentile(sorted, 99),
      avgMs: Number((sum / sorted.length).toFixed(2))
    };
  }

  flushFramePacingEvent(zoomTier = 1) {
    const stats = this.getFramePacingStats();
    if (!stats.samples) return null;
    return this.trackEvent(TELEMETRY_EVENTS.FRAME_PACING_SAMPLE, {
      ...stats,
      zoomTier: Number(zoomTier || 1)
    });
  }

  getSummary() {
    const counts = {};
    for (const e of this.events) {
      counts[e.event] = (counts[e.event] || 0) + 1;
    }
    return {
      schemaVersion: TELEMETRY_SCHEMA_VERSION,
      sessionId: this.sessionId,
      totalBufferedEvents: this.events.length,
      maxBufferedEvents: this.maxEvents,
      eventCounts: counts,
      framePacing: this.getFramePacingStats()
    };
  }

  computePlaytestFrictionReport() {
    const campaignStart = this.events.find(e => e.event === TELEMETRY_EVENTS.CAMPAIGN_START);
    const firstDecision = this.events.find(e =>
      [TELEMETRY_EVENTS.DILEMMA_RESOLVED, TELEMETRY_EVENTS.PARLEY_OPENED, TELEMETRY_EVENTS.WAR_COUNCIL_CONVENED, TELEMETRY_EVENTS.BATTLE_STARTED].includes(e.event)
    );
    const startMs = campaignStart ? Date.parse(campaignStart.ts) : NaN;
    const decMs = firstDecision ? Date.parse(firstDecision.ts) : NaN;
    const timeToFirstDecisionMs = (Number.isFinite(startMs) && Number.isFinite(decMs) && decMs >= startMs)
      ? Math.round(decMs - startMs)
      : null;

    const onboardingCompleted = new Set(
      this.events.filter(e => e.event === TELEMETRY_EVENTS.ONBOARDING_STEP_COMPLETED).map(e => e.data?.beatId).filter(Boolean)
    );
    const onboardingSkipped = this.events.some(e => e.event === TELEMETRY_EVENTS.ONBOARDING_SKIPPED);
    const drawerOpens = this.events.filter(e => e.event === TELEMETRY_EVENTS.DRAWER_OPENED).length;
    const drawerAbandons = this.events.filter(e => e.event === TELEMETRY_EVENTS.DRAWER_ABANDONED).length;
    const presenceClicks = this.events.filter(e => e.event === TELEMETRY_EVENTS.PRESENCE_CHARACTER_OPENED).length;

    return {
      timeToFirstDecisionMs,
      onboardingCompletedCount: onboardingCompleted.size,
      onboardingCompletionPct: Math.round((Math.min(5, onboardingCompleted.size) / 5) * 100),
      onboardingSkipped,
      drawerOpens,
      drawerAbandonmentPct: drawerOpens > 0 ? Math.round((drawerAbandons / drawerOpens) * 100) : 0,
      presenceClicks
    };
  }

  exportPlaytestBundle() {
    return {
      schemaVersion: TELEMETRY_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      privacyNotice: 'Anonymized local gameplay and performance telemetry; zero PII or dialogue text.',
      summary: this.getSummary(),
      frictionReport: this.computePlaytestFrictionReport(),
      events: [...this.events]
    };
  }

  clear() {
    this.events = [];
    this.frameSamplesMs = [];
    try {
      if (this.storage && typeof this.storage.removeItem === 'function') {
        this.storage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }
}

export const telemetry = new TelemetryCollector();

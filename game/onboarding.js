/**
 * Playable Dawn Watch Onboarding Funnel (game/onboarding.js)
 *
 * Replaces static explanation walls with 5 short, playable, adaptive, 1-click skippable
 * Campaign Day 1 beats that bring newcomers to an early narrative & strategic win
 * while instrumenting the onboarding funnel through game/telemetry.js.
 */

import { telemetry, TELEMETRY_EVENTS } from './telemetry.js';

export const DAWN_WATCH_BEATS = Object.freeze([
  {
    id: 'survey_frontier',
    step: 1,
    title: 'Beat 1/5 — Survey the Closed Frontier',
    summary: 'Day 1 · 06:00 at Blackthorne Keep (18,240 km², 565 km closed frontier, 121 pillars). Inspect your northern watch and the approaching couriers.',
    triggerAction: 'inspect_settlement_or_pan',
    ctaLabel: 'Focus Frostgate Pass',
    ctaAction: 'focus_frostgate',
    drawerTarget: 'court'
  },
  {
    id: 'audit_stores_muster',
    step: 2,
    title: 'Beat 2/5 — Audit Granaries & Black Banner Muster',
    summary: 'Main granaries hold 1,900 t against winter draw, and 200 of 1,000 sworn Black Banner cadre hold watch. Review stores or stage Cedric’s 24h muster (420 arms).',
    triggerAction: 'open_economy_or_military',
    ctaLabel: 'Open Banner & Logistics',
    ctaAction: 'open_military',
    drawerTarget: 'military'
  },
  {
    id: 'household_counsel',
    step: 3,
    title: 'Beat 3/5 — Household Counsel & Evidence Table',
    summary: 'Speak with Grandfather Vane Garamov or Grand Duchess Aliya at Blackthorne Keep. Test a Roleplay Stance or cite a Story Card on the Evidence Table.',
    triggerAction: 'open_parley',
    ctaLabel: 'Speak with Vane Garamov',
    ctaAction: 'parley_vane',
    drawerTarget: null
  },
  {
    id: 'crossing_drill',
    step: 4,
    title: 'Beat 4/5 — Hold the Crossing (Optional Skirmish Drill)',
    summary: 'Command the Pure-2D Tactical War-Table (F5 Shieldwall + Q Banner Rally) and review how battlefield casualties & gear write back to logistics.',
    triggerAction: 'open_battle_or_advance',
    ctaLabel: 'Run Greybridge Drill',
    ctaAction: 'open_drill',
    drawerTarget: null
  },
  {
    id: 'seal_chronicle',
    step: 5,
    title: 'Beat 5/5 — Seal the Dawn Watch Chronicle',
    summary: 'Save your opening position to protect early progress, then unpause the watch clock (Space) to guide House Garamov through the War of the Crowns.',
    triggerAction: 'quick_save',
    ctaLabel: 'Quick-Save & Begin Rule',
    ctaAction: 'seal_save',
    drawerTarget: null
  }
]);

export class OnboardingFunnelController {
  constructor(options = {}) {
    this.beats = DAWN_WATCH_BEATS;
    this.index = 0;
    this.completedIds = new Set();
    this.skipped = false;
    this.finished = false;
    this.telemetry = options.telemetry || telemetry;
  }

  start() {
    this.index = 0;
    this.skipped = false;
    this.finished = false;
    this.completedIds.clear();
    const beat = this.getCurrentBeat();
    if (beat) {
      this.telemetry.trackEvent(TELEMETRY_EVENTS.ONBOARDING_STEP_STARTED, {
        beatId: beat.id,
        step: beat.step
      });
    }
    return beat;
  }

  getCurrentBeat() {
    if (this.skipped || this.finished || this.index < 0 || this.index >= this.beats.length) return null;
    return this.beats[this.index];
  }

  completeCurrentBeat(reason = 'manual') {
    const cur = this.getCurrentBeat();
    if (!cur) return null;
    this.completedIds.add(cur.id);
    this.telemetry.trackEvent(TELEMETRY_EVENTS.ONBOARDING_STEP_COMPLETED, {
      beatId: cur.id,
      step: cur.step,
      reason
    });
    this.index++;
    if (this.index >= this.beats.length) {
      this.finished = true;
      return null;
    }
    const next = this.getCurrentBeat();
    if (next) {
      this.telemetry.trackEvent(TELEMETRY_EVENTS.ONBOARDING_STEP_STARTED, {
        beatId: next.id,
        step: next.step
      });
    }
    return next;
  }

  previousBeat() {
    if (this.skipped || this.finished) return null;
    this.index = Math.max(0, this.index - 1);
    return this.getCurrentBeat();
  }

  notifyPlayerAction(actionName) {
    const cur = this.getCurrentBeat();
    if (!cur) return false;
    if (cur.triggerAction === actionName) {
      this.completeCurrentBeat(`adaptive:${actionName}`);
      return true;
    }
    return false;
  }

  skip() {
    const cur = this.getCurrentBeat();
    this.skipped = true;
    this.telemetry.trackEvent(TELEMETRY_EVENTS.ONBOARDING_SKIPPED, {
      atBeatId: cur?.id || 'none',
      completedCount: this.completedIds.size
    });
  }

  getStatus() {
    return {
      index: this.index,
      total: this.beats.length,
      currentBeatId: this.getCurrentBeat()?.id || null,
      completedCount: this.completedIds.size,
      skipped: this.skipped,
      finished: this.finished
    };
  }
}

/**
 * Playable Dawn Watch Onboarding Funnel (game/onboarding.js)
 *
 * Replaces static explanation walls with 5 short, playable, adaptive, 1-click skippable
 * Campaign Day 1 beats that bring newcomers to an early narrative & strategic win
 * while instrumenting the onboarding funnel through game/telemetry.js.
 */

import { telemetry, TELEMETRY_EVENTS } from './telemetry.js';
import { t } from './i18n.js';

export const DAWN_WATCH_BEATS = Object.freeze([
  {
    id: 'survey_frontier',
    step: 1,
    titleKey: 'ui.onboarding.beat_1_title',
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
    titleKey: 'ui.onboarding.beat_2_title',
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
    titleKey: 'ui.onboarding.beat_3_title',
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
    titleKey: 'ui.onboarding.beat_4_title',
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
    titleKey: 'ui.onboarding.beat_5_title',
    title: 'Beat 5/5 — Seal the Dawn Watch Chronicle',
    summary: 'Save your opening position to protect early progress, then unpause the watch clock (Space) to guide House Garamov through the War of the Crowns.',
    triggerAction: 'quick_save',
    ctaLabel: 'Quick-Save & Begin Rule',
    ctaAction: 'seal_save',
    drawerTarget: null
  }
]);

export function getOnboardingI18nChrome(currentStep = 1, totalSteps = DAWN_WATCH_BEATS.length) {
  const beat = DAWN_WATCH_BEATS[Math.max(0, Math.min(DAWN_WATCH_BEATS.length - 1, currentStep - 1))];
  return {
    title: t('ui.onboarding.title'),
    skip: t('ui.onboarding.skip'),
    next: t('ui.onboarding.next'),
    stepCounter: t('ui.onboarding.step_counter', { current: currentStep, total: totalSteps }),
    beatTitle: beat?.titleKey ? t(beat.titleKey, null, beat.title) : (beat?.title || '')
  };
}

/**
 * Phase 6 — Diegetic First-Week Morning Briefings (Days 1–7 Guided Scenario).
 * Introduces lenses, courier delays, closed-frontier rules, Black Banner readiness,
 * grain logistics, and the Case Board one decision at a time without breaking immersion.
 */
export const GUIDED_FIRST_WEEK_BRIEFINGS = Object.freeze([
  { day: 1, advisorId: 'aliya_jamiyeva', advisorName: 'Grand Duchess Aliya Jamiyeva', lensHint: 'political', drawerHint: 'court', title: 'Day 1 — Dawn Watch & The Unconfirmed Crown', brief: 'King Aldric III is reported dead in Valedorn, yet no sealed writ has reached Blackthorne. Review the Crown Crisis Ledger and inspect your 14 figures present at the Keep.' },
  { day: 2, advisorId: 'cedric_ravenshield', advisorName: 'Cedric Ravenshield', lensHint: 'wars_occupation', drawerHint: 'military', title: 'Day 2 — The 565 km Closed Frontier & Staged Cadre', brief: 'Keep our 200 central cadre alert without draining mines prematurely. Check Frostgate Outer Hall and Greybridge Bastion along our western approach.' },
  { day: 3, advisorId: 'aliya_jamiyeva', advisorName: 'Grand Duchess Aliya Jamiyeva', lensHint: 'trade', drawerHint: 'trade', title: 'Day 3 — Winter Granary Math (1,900 t Reserve)', brief: 'Annual Domain demand is 5,800–6,800 t. Compare baseline vs. winter shock forecasts before mountain snows throttle Goldmere wagon convoys.' },
  { day: 4, advisorId: 'odran_voss', advisorName: 'Master Odran Voss', lensHint: 'fog_of_war', drawerHint: 'intrigue', title: 'Day 4 — Physical Couriers (~55 km/day) & Upper Keep Ciphers', brief: 'News travels no faster than horseflesh. Separate Witnessed facts from Hearsay rumors in the Raven & Courier Ledger and check the Investigation Case Board.' },
  { day: 5, advisorId: 'lucien_veyne', advisorName: 'Lord Lucien Veyne', lensHint: 'diplomacy', drawerHint: 'diplomacy', title: 'Day 5 — The Seven Electors & Lawful Quorum (4 of 7)', brief: 'High Throne recognition requires four authenticated Elector seals—and Eldar is never forced to claim it. Review each Elector’s concrete treaty demands before promising ink.' },
  { day: 6, advisorId: 'serella_garamov', advisorName: 'Lady Serella Garamov', lensHint: 'claims_dejure', drawerHint: 'dynasty', title: 'Day 6 — The Dynastic Register & Standing Regency', brief: 'Remember the 14-day Regency Writ: when you march abroad, civil stewardship and granary safety pass lawfully to Aliya while Cedric holds military continuity.' },
  { day: 7, advisorId: 'eldar_garamov', advisorName: 'Sovereign Summary — First Watch Complete', lensHint: 'political', drawerHint: 'chronicle', title: 'Day 7 — Your Doctrine, Your History', brief: 'The first week is recorded in the Causal Chronicle. Whether you pursue High Throne Recognition, Compact Kingmaker, or Unconquered Northern Neutrality, every decree now ripples across the continent.' }
]);

export function getGuidedFirstWeekBriefing(dayNumber = 1) {
  const d = Math.max(1, Math.min(7, Math.floor(Number(dayNumber) || 1)));
  return GUIDED_FIRST_WEEK_BRIEFINGS.find(b => b.day === d) || GUIDED_FIRST_WEEK_BRIEFINGS[0];
}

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

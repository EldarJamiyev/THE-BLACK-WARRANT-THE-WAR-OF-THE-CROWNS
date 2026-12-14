# 15-Player Blind Playtest Protocol — Cohorts A, B & C

**Game:** *The Black Warrant: The War of the Crowns* (`the-black-warrant-2d`)  
**Telemetry Export Path:** In-Game Top Bar → `AI` / Settings Modal → **`Export Playtest Friction Bundle (.json)`** (`black-warrant-playtest-telemetry-day*.json`)

---

## 1. Blind Testing Ground Rules (Zero Facilitator Coaching)

1. Testers receive **only** the launch URL (static GitHub Pages build or `PLAY_THE_GAME.bat` / `http://localhost:3000/game.html`) and their cohort session window.
2. Facilitators observe silently, log hesitation points and timestamps, and **never** explain drawers, lenses, or lore unless the tester explicitly declares a soft-lock.
3. At session end, every tester clicks **Export Playtest Friction Bundle (.json)** and submits the anonymized telemetry JSON alongside their 5-minute debrief notes.

---

## 2. Structured Cohort Design (15 Testers Total)

### Cohort A — Onboarding & First-Session Clarity (5 First-Time Players)
- **Window:** Campaign Days 1–30 (approx. 30–45 minutes unassisted).
- **Focus:** Title screen clarity, Dawn Watch 5-beat onboarding funnel, 7-day Guided Advisor Briefings, Context-Sensitive Action Bar, and Pre-Decision Forecast tooltips.
- **Success Thresholds:**
  - `onboardingCompletionPct >= 80%` across cohort (`>= 4/5` testers complete all 5 Dawn Watch beats without skipping in confusion).
  - Median `timeToFirstDecisionMs <= 180,000 ms` (`<= 3 minutes`).
  - `drawerAbandonmentPct <= 25%`.

### Cohort B — Living World, Presence & Investigations (5 Narrative RPG Players)
- **Window:** Full Year 1 (Campaign Days 1–90+).
- **Focus:** Blackthorne Keep's 14 live figures (including Grandfather Vane Garamov), inhabited regional settlements (e.g., Greybridge, Grimwater, Valedorn), Investigation Case Board evidence tokens, Proactive Audience Bell, offline Parley dialogue quality, and `WITNESSED` / `HEARSAY` negotiation tags.
- **Success Thresholds:**
  - `presenceClicks >= 6` per session (testers organically discover and interact with officers and local stewards).
  - Zero confusion over deceased historical memorials vs. living figures.
  - Testers can trace at least 1 sovereign decree through the Causal Domino Chains in the World Chronicle.

### Cohort C — Multi-Year Operational Warfare & Endgame Divergence (5 Grand-Strategy Veterans)
- **Window:** Multi-Year Campaign (Years 1–4, pursuing contrasting doctrines: High Throne Recognition, Kingmaker Compact, Unconquered Neutrality, or Northern Coalition).
- **Focus:** 36-commodity / winter granary pacing, Operational Siege Theatre (Tighten Investment, Intercept Relief, Negotiated Surrender), Odran Voss Scout Recon & Deceptive Dispatch Counter-Intelligence, Captive Sovereign Law Jurisprudence, 10 Pure-2D tactical battlefields + 4 Senior Officer Commands, and Save/Load round-trip stability across desktop & mobile viewports.
- **Success Thresholds:**
  - Zero winter soft-locks or permanent Electoral deadlocks.
  - Viable victory across diplomatic, economic, neutrality, and military doctrines.
  - Zero console errors or UI overlaps on `1280×720`, `2560×1080`, and `390×844`.

---

## 3. Friction Triage & Regression Conversion

Every reported UX stall, dead-end clue, unresponsive NPC interaction, or pacing spike is logged with:
1. Exact `campaignDay`, viewport resolution, and exported `frictionReport` metrics.
2. Root-cause file/symbol citation.
3. A targeted regression test added to `tests/peak-state-evolution.test.mjs` before marking the issue resolved.

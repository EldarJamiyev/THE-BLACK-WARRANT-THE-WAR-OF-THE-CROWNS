---
name: systematic-debugging-tdd
description: >
  Root-cause debugging, Red-Green-Refactor TDD, and evidence-gated verification adapted from obra/superpowers.
  Use for bug fixes, regressions, test authoring, and post-edit verification.
---

# Systematic Debugging & TDD

Adapted from `obra/superpowers` (`systematic-debugging`, `test-driven-development`, `verification-before-completion`).

## 1. Four-Phase Root-Cause Debugging (No Shotgun Patching)
1. **Trace Origin:** Follow the symptom backward to the exact state mutation, missing wiring, or data mismatch (`game/*.js`, `server.mjs`, `game.html`).
2. **Compare Working Pattern:** Inspect an adjacent working module/test in the repo before inventing new patterns.
3. **Single Hypothesis:** Test one causal fix at a time; never bundle unrelated speculative edits.
4. **Minimal Fix + Regression Test:** Write or update a `node --test` case in `tests/` that reproduces the failure before confirming the fix.

## 2. Red-Green-Refactor (Zero Runtime Dependencies)
- Use Node's native `node:test` and `node:assert/strict` (never install Jest/Vitest/Mocha).
- Watch the new/updated test fail for the expected reason when feasible, implement the smallest clean fix, then verify green.

## 3. Evidence-Gated Completion
Never claim completion without running after the final edit:
- `npm run lint` (`node scripts/lint-game.mjs`)
- `npm test` (and targeted `node --test tests/<file>.test.mjs`)
- `npm run build` whenever canon, HTML, Atlas, or Story Card files are touched.
Report exact pass/fail counts and any environment-specific failures honestly.

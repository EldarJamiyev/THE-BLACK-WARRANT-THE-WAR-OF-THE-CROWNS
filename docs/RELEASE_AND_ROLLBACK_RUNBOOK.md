# Safe Release & Rollback Runbook (`the-black-warrant-2d`)

## Mandatory Pre-Release Verification Gate
Run every command sequentially before tagging or publishing a release:
1. `npm run lint` — Zero ES6 syntax errors across all `game/`, `scripts/`, `tests/`, and `server.mjs`.
2. `npm run release:check` — Zero runtime deps, strictly Pure-2D check, secret-pattern hygiene, 238 original artworks, 120/120 settlements, 13 seats, 7 battlefields, 6 unit sheets, `< 350 KB` boot audio.
3. `npm run build` — Manuscript boundaries + `validate-world-canon.mjs` + full simulation & Phase 3.0–4.0 test suites.
4. `npm run test:multiyear` — 4-year (`1,460`-day) deterministic campaigns & 6 bit-for-bit save/load continuations.
5. `npm run verify:e2e` — Zero-dependency headless Chromium CDP verification across Desktop & Mobile (`0` console errors, `0` HTTP >= 400).

## Instant Rollback Protocol
If a production or GitHub Pages regression is discovered after pushing to `main`:
1. Identify the last green commit SHA via `git log -n 10 --oneline`.
2. Create a clean revert commit without rewriting shared history:
   ```bash
   git revert --no-edit <bad_commit_sha>
   npm run lint && npm run release:check && npm run build
   git push origin main
   ```
3. Player local saves remain protected by schema-v4 forward/backward validation and the atomic `bw_save_last_good` backup slot in `game/storage.js`.

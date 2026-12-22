---
name: autonomous-execution-loop
description: Autonomous end-to-end delivery: auto-route, repo-map, edit, verify/self-heal, secret-scan, and sync origin main.
---

# Autonomous Execution & GitHub Sync Loop

Execute automatically on every non-trivial task without waiting for user prompting:

1. **Auto-Route:** Select 1–3 skills via `.agents/skills/black-warrant-router/SKILL.md` (or `npm run route:skills -- --task "..."`) alongside passive `context-token-optimization` + `repo-map`.
2. **Map & Retrieve:** Locate exact symbols/lines with `npm run repo:map` and `AI_CONTEXT_INDEX.md`; read targeted ranges only.
3. **Implement:** Make minimal, additive ES6/Canvas2D/CSS edits preserving existing architecture and canon.
4. **Verify & Self-Heal:** Run `npm run lint` and `npm test` (plus `npm run build` for canon/HTML/Atlas/Story Cards, or `npm run release:check` for releases). If anything fails, trace root cause via `systematic-debugging-tdd` and fix cleanly.
5. **Pre-Commit Safety & GitHub Auto-Sync:**
   - Run `git status -s` and `git diff --stat`; verify `.env` is ignored and zero secret prefixes (`hf_`, `sk_`, `sk-or-`, `gsk_`, `fal_sk_`, `r8_`, `pixl_`, `AIza`, `AQ.`) appear in staged diffs.
   - Confirm none of the 240 original JPG/JPEG artworks in `assets/art/` were deleted or overwritten.
   - Commit with a Conventional Commit prefix (`feat:`, `fix:`, `chore:`, `docs:`, `art:`, `test:`) and push to `origin main`.

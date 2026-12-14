---
name: github-autonomous-workflow
description: >
  Safe Git/GitHub synchronization, secret scanning, and preflight release verification workflow
  adapted from obra/superpowers and AGENTS.md Auto-Sync standards.
---

# GitHub & Autonomous Release Workflow

## Pre-Commit Safety Checklist
1. **Inspect Changes:** Run `git status -s` and `git diff --stat`.
2. **Secrets Guard:** Verify `.env` is ignored and scan staged/working diffs for secret prefixes (`hf_`, `sk_`, `sk-or-`, `gsk_`, `fal_sk_`, `r8_`, `pixl_`, `AIza`, `AQ.`). Never commit `.env*` other than blank `.env.example`.
3. **Protected Assets Check:** Confirm none of the 238 original JPG/JPEG artworks in `assets/art/` were deleted or overwritten.
4. **Verification Gate:** Ensure `npm run lint` and `npm test` (plus `npm run build` for canon/HTML/Atlas/Story Card edits, or `npm run release:check` for release-level changes) ran after the final edit.
5. **Commit & Push:** Stage intended files, commit with a Conventional Commit prefix (`feat:`, `fix:`, `chore:`, `docs:`, `art:`, `test:`), and push to `origin main`.

---
name: git-auto-sync
description: Automatically verifies, secret-scans, commits locally, and pushes changes to https://github.com/EldarJamiyev/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS (origin/main) after work completes.
---

# Git Auto-Sync Workflow

Run after every verified change before concluding:
1. **Verify**: Run `npm run lint` and relevant tests (`npm test`).
2. **Check Ignored Secrets**: Confirm `.env`, `.env.*`, `.env.local` do NOT appear in `git status -s`.
3. **Secret Scan Diff**: Inspect `git diff` for accidental API keys (`hf_`, `sk_`, `sk-or-`, `gsk_`, `fal_sk_`, `r8_`, `pixl_`, `AQ.Ab`, `AIza`). Abort if any secret appears in tracked/staged files.
4. **Stage & Commit**:
   - `git add -A`
   - `git commit -m "<type>(<scope>): <concise summary>"` (use `caveman-commit` style).
5. **Push**:
   - `git push origin main`
   - If remote advanced, `git pull --rebase origin main` then `git push origin main`.

---
name: autonomous-execution-loop
description: >
  End-to-end autonomous task execution protocol: auto-route minimal skills, resolve context via AI_CONTEXT_INDEX.md,
  implement, verify, self-heal, and sync without repeated user prompting.
---

# Autonomous Execution Loop

Run this loop automatically on every non-trivial request without waiting for the user to ask for skills, routing, or tests:

1. **Auto-Route (Zero Bloat):** Classify the task (domain + file targets) using `.agents/skills/black-warrant-router/SKILL.md` (or `npm run route:skills -- --task "..."`) and select **at most 3** active skills alongside passive `context-token-optimization`.
2. **Targeted Retrieval:** Map domain -> minimal files in `AI_CONTEXT_INDEX.md`. Search exact symbols first; read targeted ranges only.
3. **Plan & Execute:** Keep edits localized, preserve architecture and canon, and reuse existing helpers/styles/registries.
4. **Verify & Self-Heal:** Run `npm run lint` + relevant `node --test` + `npm test` / `npm run build` as required. If a check fails, apply `systematic-debugging-tdd` to trace the root cause and fix once cleanly.
5. **Auto-Sync & Report:** Complete the `github-autonomous-workflow` secret check, commit, and push to `origin main`, then report exact files changed and observed verification output.

---
trigger: always_on
---

# Project Standards & Autonomous Skill-Routing Rules

1. Follow `AGENTS.md` invariants (Pure-2D, zero runtime dependencies, canon truth, artwork protection, secrets safety).
2. **Always-On Context & Token Discipline**: Automatically apply `.agents/skills/context-token-optimization/SKILL.md` (search symbols before reading, read targeted ranges `<= 150` lines, never dump `adventure-USN2mtkSgpdm-story-cards-548.json` or bulk `manuscript/`, mask verbose outputs, batch parallel reads).
3. **Autonomous Skill Routing**: Automatically route every non-trivial task via `.agents/skills/black-warrant-router/SKILL.md` (or `npm run route:skills -- --task "..."`) to load only the **1–3** most relevant skills and the minimal files from `AI_CONTEXT_INDEX.md`—never wait for the user to ask.
4. **Autonomous Execution & Verification**: Follow `.agents/skills/autonomous-execution-loop/SKILL.md` and `systematic-debugging-tdd` for fixes. Never expose or commit `.env` or API keys.
5. After completing verified edits, run `npm run lint` and `npm test` (plus `npm run build` for canon, HTML, Atlas, or Story Card changes), then auto-sync to `origin main`.

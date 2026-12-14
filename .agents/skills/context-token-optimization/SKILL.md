---
name: context-token-optimization
description: >
  Token-saving and context-engineering skill adapted from Agent-Skills-for-Context-Engineering.
  Enforces progressive disclosure, targeted line-range reads, observation masking, and cache-aligned searches.
---

# Context & Token Optimization (Black Warrant)

Adapted from `muratcankoylan/Agent-Skills-for-Context-Engineering` (`context-compression`, `filesystem-context`, `memory-systems`) and `agentskills.io` progressive disclosure.

## Non-Negotiable Rules
1. **Locate Before Reading:** Always search symbols/labels (`Select-String` / `rg -n`) first; read only targeted line ranges (`<= 150` lines), never whole files over ~200 lines unless explicitly required.
2. **Never Dump Large Data/Assets:** Never read `adventure-USN2mtkSgpdm-story-cards-548.json` (1,000 cards), bulk `manuscript/` chapters, or binary/SVG/WebP assets into context. Query specific IDs/keys via targeted scripts or line searches.
3. **Progressive Skill Loading:** Load only the 1–3 skills routed for the current task. Read `SKILL.md` frontmatter first; skip `references/` unless a specific gap requires it.
4. **Observation Masking:** Summarize verbose lint/test/build outputs to counts, failing assertions, and exact file:line citations instead of repeating logs.
5. **Batch & Cache-Align:** Batch independent read/search tool calls in parallel; avoid re-reading unmodified lines already in context.
6. **Filesystem Offloading:** For multi-step investigations or large generated artifacts, write structured intermediate notes to scratch/docs rather than keeping raw dumps in chat context.

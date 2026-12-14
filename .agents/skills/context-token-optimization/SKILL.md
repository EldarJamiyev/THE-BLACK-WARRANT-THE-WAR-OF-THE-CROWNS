---
name: context-token-optimization
description: Input/output token discipline: repo-map first, targeted line reads, observation masking, and Caveman Lite brevity.
---

# Context & Token Optimization (Black Warrant)

Combines `muratcankoylan/Agent-Skills-for-Context-Engineering`, `Tomatio13/repo-map-skill`, and `JuliusBrussee/caveman` (Lite tier).

## Input Token Rules
1. **Repo-Map First:** Run `npm run repo:map -- --symbol <Name>` or `Select-String` before reading files. Open only targeted line ranges (`<= 150` lines).
2. **Never Dump Large Files:** Never load `adventure-USN2mtkSgpdm-story-cards-548.json` (1,000 cards), bulk `manuscript/`, or binary assets. Query specific IDs/lines only.
3. **Progressive Skill Cap:** Load only the 1–3 active skills routed for the task; skip `references/` unless needed.
4. **Observation Masking:** Summarize verbose lint/test/build logs to pass/fail counts, failing assertions, and exact `file:line` citations.
5. **Batch & Cache-Align:** Batch independent read/search calls in parallel; never re-read unmodified lines already in context.

## Output Token Rules (Caveman Lite)
1. **Answer First, Zero Ceremony:** Skip greetings, hedging, restated prompts, and filler transitions.
2. **Preserve Exactness:** Keep file paths, symbols, commands, test counts, and canonical literary prose verbatim—never degrade clarity or omit verification evidence.
3. **Compact Reports:** Use tight bullets (`Changed`, `Verified`, `Blocked`) instead of repeating diff contents.

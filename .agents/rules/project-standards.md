---
trigger: always_on
---

# Project Standards & Auto-Sync Rules

1. Follow `AGENTS.md` invariants (Pure-2D, zero runtime dependencies, canon truth).
2. Minimize token waste: search before reading, read targeted ranges, keep responses concise, and avoid duplicating logic.
3. Never expose or commit `.env` or API keys.
4. After completing verified edits, run `npm run lint`, `npm test`, and `npm run build`.

---
trigger: always_on
---

# Project Standards & Auto-Sync Rules

1. Follow `AGENTS.md` and route tasks through `.agents/skills/black-warrant-router/SKILL.md`.
2. Minimize token waste: search before reading, read targeted ranges, keep responses concise, and avoid duplicating logic.
3. Never expose or commit `.env` or API keys.
4. After completing verified edits, automatically run `npm run lint`, check `git status` for secrets, commit locally, and `git push origin main`.

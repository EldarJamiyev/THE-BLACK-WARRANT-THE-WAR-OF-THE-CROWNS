# Internationalization & Localization Architecture

> **Implementation:** [game/i18n.js](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/game/i18n.js), [game/locales/en.js](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/game/locales/en.js), [game/locales/pseudo.js](file:///c:/Users/eldar/OneDrive/Documenti/THE-BLACK-WARRANT-THE-WAR-OF-THE-CROWNS-main/game/locales/pseudo.js)

## Architectural Rules
1. **Canonical Simulation Stability:** All simulation text, chronicle entries, and event summaries use `formatCanonicalNumber(n)` (pinned `en-US` grouping) so numeric assertions and deterministic save snapshots never vary across Windows/Linux host OS locales (e.g., preventing `1.700 SM` vs `1,700 SM` drift).
2. **Stable Domain-Prefixed UI Keys:** Player-facing chrome, HUD, menus, drawers, lenses, tactical commands, onboarding beats, and tooltips resolve through `t(key, vars, fallback)` with stable keys (`ui.topbar.*`, `ui.drawer.*`, `ui.dock.*`, `ui.battle.*`, `ui.parley.*`, `ui.onboarding.*`, `ui.graphics.*`, `ui.menu.*`).
3. **Built-In QA Pseudolocalization & RTL:** Activate `?locale=pseudo` (`+35%` accented string expansion preserving `{placeholder}` tokens) or `?locale=pseudo-rtl` (`dir="rtl"`) to audit layout clipping, overflow, and mirrored chrome without external libraries.
4. **Canon Boundary:** Literary Story Cards (`1,010` total) and Book I Manuscript remain canonical English prose with explicit fallback semantics until future translated literary editions are authored.

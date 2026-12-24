---
name: game-ui-ux
description: Pure-2D HUD, Artisan Oak-Brass-Vellum styling, drawers, responsive safe areas, and a11y.
---

# Game UI/UX — The Black Warrant (Artisan Oak-Brass-Vellum Edition)

All UI/UX work in this repository targets vanilla HTML5, CSS (`game/sovereign-tokens.css`, `game/game.css`, `game/artisan-theme.css`, `game/sovereign-redesign.css`, `game/showcase.css`), and Pure-2D Canvas overlays—zero external UI frameworks or external engines.

## Mandatory Stage-0 Pre-Gate: Nano Banana 3 Design-First
**NEVER touch HTML layout, CSS themes, HUD bars, drawers, or modals without FIRST designing with Nano Banana 3:**
1. Generate a target UI composition plate via Antigravity's built-in Nano Banana `image-generator` subagent (or optional quota-aware Gemini image API), saved under `assets/design-refs/ui/<feature>.png` and registered in `assets/design-refs/manifest.json`.
2. Visually inspect the generated plate via `read_file` to verify hierarchy, contrast, typography, and grounded northern medieval realism (dark oak, hammered brass, illuminated vellum, embossed crimson wax seals, slate, iron—zero neon/sci-fi/supernatural glow).
3. Implement HTML/CSS/JS strictly faithful to the inspected Nano Banana 3 reference plate.

## Architecture & Design Tokens
- **Single Token Source:** Reuse CSS custom properties in `game/sovereign-tokens.css` and Artisan surfaces in `game/artisan-theme.css` (`artisan-vellum-sheet`, `artisan-wax-seal`, dark-oak rails, brass hairline rules).
- **Event/Dirty-Flag Driven HUD:** Update DOM surfaces only when simulation dirty flags fire (`DIRTY_CLOCK`, `DIRTY_ECONOMY`, `DIRTY_POLITICS`, `DIRTY_ALERTS`, etc. in `game/main.js`)—never rebuild drawers per animation frame.
- **Responsive Safe Areas:** Verify zero clipping or horizontal overflow across Desktop (`1920×1080`), Tablet (`1024×768`), Mobile Portrait (`390×844`, auto-collapsed desktop rail below `1360px`), and Pseudolocale (`+35%` string expansion).
- **Internationalization (`game/i18n.js`):** Route visible strings through `data-i18n` / `t()` and keep `en.js`, `tr.js`, and `pseudo.js` synchronized (`auditMissingKeys().ok === true`).
- **Accessibility & Input:** Distinct `:focus-visible` brass rings, keyboard navigation (`Escape` closes top modal/drawer, `Space` pause, `1-3` speed, `Home` seat), ARIA `role="dialog"` / `aria-modal="true"` / `aria-live="polite"`, `>= 4.5:1` text contrast, and `prefers-reduced-motion` compliance.
- **Safe HTML Sinks:** Never interpolate untrusted/NPC/save strings directly into raw `innerHTML` without HTML escaping.

## Verification Gates
- `npm run lint` (syntax, relative imports, unsafe sink audit)
- `npm run release:check` (i18n completeness, PWA `sw.js` precache sync, `assets/design-refs/manifest.json`)
- `npm test && npm run build`
- Visual rubric capture & inspection across `S1–S11` (`scripts/capture-visual-rubric.mjs` / `docs/VISUAL_QUALITY_RUBRIC.md`) compared against the Nano Banana 3 reference plate.

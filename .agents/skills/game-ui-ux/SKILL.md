---
name: game-ui-ux
description: Native Godot 4.8 Northern Sovereign Interface — .tscn components, UITokens, SIL OFL fonts, antique-brass SVG icons, and 5 Anti-Clutter rules.
---
# Game UI/UX — The Northern Sovereign Interface (Godot 4.8 Native)

All UI/UX in this repository targets **native Godot 4.8 `Control` scenes (`.tscn`) + `Theme` (`black_warrant_theme.tres`) + `StyleBoxFlat` + SVG icons** under `black_warrant_godot/ui/` (zero HTML/CSS/browser UI).

## Mandatory Stage-0 Pre-Gate: Nano Banana 3 Design-First
Generate & visually inspect a Nano Banana 3 UI plate (`assets/design-refs/ui/<slug>.png`, registered in `assets/design-refs/manifest.json`) BEFORE creating or redesigning Godot screens or HUD layouts.

## Visual Language (65 / 20 / 10 / 5 Ratio)
- **65% Primary Structural Framing:** Iron & Oak `#211A15`, Black Iron `#171819`, Northern Slate `#34383A` (command bar, left rail, battle HUD, modal frames).
- **20% Scholarly Reading Surfaces:** Aged Vellum `#E8DEC8` + dark sepia ink `#1F1812` strictly for settlement dossiers, court biographies, chronicle & archive folios (never blanket the 3D map HUD).
- **10% Royal Craftsmanship:** Hammered Brass `#B49354` (double-hairline borders, active rail indicator bar, tabs, icons).
- **5% Authority & Alerts:** Wax Crimson `#792F32` (war orders, alerts, royal seals).

## Typography & Iconography (Zero OS Fallbacks, Zero Emoji)
- Packaged SIL OFL `.ttf` fonts in `res://assets/fonts/`: **Cinzel** (Display), **Source Sans 3** (Interface), **Source Serif 4** (Narrative prose), **JetBrains Mono** (Tabular numbers).
- Custom `28×28px` uniform-stroke antique-brass SVGs in `res://assets/icons/sovereign/`. Never use Unicode chess symbols or emoji in UI chrome.

## Modular Architecture & 5 Anti-Clutter Invariants
1. Keep `scripts/main_ui.gd` a thin coordinator (`< 350` lines); build reusable `.tscn` widgets in `ui/components/`, HUDs in `ui/hud/`, screens in `ui/screens/`, tokens in `ui/theme/ui_tokens.gd`.
2. **One Primary Focus:** Keep `85%+` of Campaign & Battle screens open to the live 3D world; hide `labels_layer` whenever outside the 3D Campaign Map.
3. **Progressive Disclosure:** Max 2–3 summary lines up front; full bios/chronicles open via tabs or reading panes.
4. **Clear Hierarchy:** One brass primary action + quiet iron secondary actions; keyboard (`Esc`, `Tab`, `Home`, `K`) + gamepad focus support.
5. **Multi-Resolution QA:** Verify `1920×1080`, `2560×1440`, and `1366×768` via `--capture-qa` + `read_file` with zero clipping or overlap.

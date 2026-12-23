/**
 * Canonical English UI Locale Catalog (game/locales/en.js)
 * Stable domain-prefixed translation keys for HUD, chrome, menus, tooltips,
 * tactical war-table, parley controls, onboarding, and graphics profiles.
 * Note: Literary Story Cards and manuscript text remain canonical English prose.
 */

export const EN_MESSAGES = Object.freeze({
  // Title Screen & Main Menu
  'ui.title.heading': 'THE BLACK WARRANT',
  'ui.title.subheading': 'THE WAR OF THE CROWNS',
  'ui.title.start_btn': 'Begin Day 1 Campaign',
  'ui.title.continue_btn': 'Continue Saved Chronicle',
  'ui.title.novel_btn': 'Book I: Pre-War Novel',
  'ui.title.archive_btn': 'Lore Archive ↗',
  'ui.title.select_sovereign': 'Select Sovereign Start',
  'ui.title.campaign_tone': 'Campaign Tone',

  // Top Sovereign Bar
  'ui.topbar.house_garamov': 'House Garamov',
  'ui.topbar.treasury': 'Treasury',
  'ui.topbar.winter_grain': 'Winter Grain',
  'ui.topbar.black_banner': 'Black Banner',
  'ui.topbar.electors': 'Electors',
  'ui.topbar.epithet': 'Epithet',
  'ui.topbar.paused': 'Paused',
  'ui.topbar.search': 'Search',
  'ui.topbar.atlas': 'Atlas',
  'ui.topbar.ai': 'AI',
  'ui.topbar.voice': 'Voice',
  'ui.topbar.lute': '♪ Lute',
  'ui.topbar.mixer': '♪ Mixer',
  'ui.topbar.audio': 'Audio',
  'ui.topbar.save': 'Save',
  'ui.topbar.load': 'Load',
  'ui.topbar.menu': 'Menu',

  // Left Statecraft Rail (12 Drawers)
  'ui.drawer.court': 'Court & Council',
  'ui.drawer.realm': 'Realm, Laws & Estates',
  'ui.drawer.dynasty': 'Dynasty & Regency',
  'ui.drawer.diplomacy': 'High Throne & Electors',
  'ui.drawer.pops': 'POPs & Census (31,600)',
  'ui.drawer.budget': 'Budget & Minting',
  'ui.drawer.production': 'Production & 36 Goods',
  'ui.drawer.trade': 'Trade & Caravans',
  'ui.drawer.construction': 'Fief Construction',
  'ui.drawer.intrigue': 'Intelligence & Roguery',
  'ui.drawer.academy': 'Blackthorne Academy',
  'ui.drawer.military': 'Black Banner & Logistics',
  'ui.drawer.chronicle': 'Chronicle & Decrees',
  'ui.drawer.underworld': 'The Deep Reach (5 Strata)',
  'ui.drawer.frontier': 'Blackfrost & Frontier',
  'ui.drawer.close': 'Close',

  // Bottom Command Dock
  'ui.dock.character': '1,000 Skills',
  'ui.dock.inventory': '3-Outfits',
  'ui.dock.military': 'Black Banner',
  'ui.dock.chronicle': 'Chronicle',
  'ui.dock.encyclopedia': '1,025 Cards & Art',
  'ui.dock.diplomacy': 'Electors',
  'ui.dock.camp': 'Camp',
  'ui.dock.saves': 'Save / Export',

  // Outliner & Map Lenses
  'ui.outliner.title': 'Atlas & Outliner',
  'ui.outliner.all': 'All',
  'ui.outliner.inspect': 'Inspect',
  'ui.outliner.lenses': 'Lenses',
  'ui.outliner.directory': 'Directory',
  'ui.outliner.timers': 'Live Timers & Couriers',
  'ui.lens.fit_world': 'Fit World',
  'ui.lens.survey': 'Survey',
  'ui.lens.war_room_pen': 'War-Room Pen',
  'ui.lens.clear_ink': 'Clear Ink',
  'ui.lens.png_snapshot': 'PNG Snapshot',

  // Tactical War-Table
  'ui.battle.start': 'Start Engagement',
  'ui.battle.speed': 'Speed: {speed}×',
  'ui.battle.counters_heraldic': 'Counters: Heraldic',
  'ui.battle.counters_nato': 'Counters: NATO',
  'ui.battle.radar': 'Radar [Backspace]',
  'ui.battle.exit': 'Return to Map [Esc]',
  'ui.battle.order_hold': 'F1 Hold',
  'ui.battle.order_follow': 'F2 Follow',
  'ui.battle.order_charge': 'F3 Charge',
  'ui.battle.order_fallback': 'F4 Fall Back',
  'ui.battle.order_shieldwall': 'F5 Shieldwall',
  'ui.battle.order_loose': 'F6 Loose',
  'ui.battle.order_square': 'F7 Square',
  'ui.battle.order_fire': 'F8 Fire',
  'ui.battle.order_holdfire': 'F9 Hold Fire',

  // Parley & War Council
  'ui.parley.evidence_table': 'Evidence Table',
  'ui.parley.war_council': 'War Council',
  'ui.parley.stance_sovereign': 'Sovereign Law',
  'ui.parley.stance_warrant': 'Black Warrant',
  'ui.parley.stance_honour': 'Honour Without Vanity',
  'ui.parley.stance_archive': 'Archive and Evidence',
  'ui.parley.stance_candor': 'Private Candor',
  'ui.parley.send': 'Speak',

  // Onboarding Funnel (Dawn Watch)
  'ui.onboarding.title': 'Dawn Watch — First Hour at Blackthorne',
  'ui.onboarding.skip': 'Skip Dawn Watch',
  'ui.onboarding.next': 'Continue',
  'ui.onboarding.step_counter': 'Step {current} of {total}',
  'ui.onboarding.beat_1_title': 'Survey the Closed Frontier',
  'ui.onboarding.beat_2_title': 'Audit Stores & Muster Readiness',
  'ui.onboarding.beat_3_title': 'Household Counsel & Evidence Table',
  'ui.onboarding.beat_4_title': 'Hold the Crossing (Skirmish Drill)',
  'ui.onboarding.beat_5_title': 'Seal the First Chronicle',

  // Graphics Profiles & Pause Menu
  'ui.graphics.profile': 'Graphics Profile',
  'ui.graphics.auto': 'Auto',
  'ui.graphics.low': 'Low (Mobile / Battery)',
  'ui.graphics.balanced': 'Balanced (Desktop)',
  'ui.graphics.ultra': 'Ultra (High-DPI Showcase)',
  'ui.menu.pause_title': 'Campaign Paused',
  'ui.menu.resume': 'Resume Campaign',
  'ui.menu.restart': 'Restart Day 1',
  'ui.menu.return_title': 'Return to Title Screen',
  'ui.menu.export_telemetry': 'Export Playtest Telemetry (JSON)',
  'ui.menu.locale_label': 'Interface Locale',

  // Phase 4.3-4.7 Strategic Systems
  'ui.summit.convene': 'Convene Great Gathering Roll-Call (7 Electors)',
  'ui.treaty.draft': 'Draft Multi-Clause Treaty',
  'ui.timelapse.open': 'Historical Map Timelapse',
  'ui.annals.export': 'Export Sovereign Annals Book',

  // Sovereign Seat, Diorama & Showcase
  'ui.seat.command_chamber': 'Sovereign Seat',
  'ui.seat.atlas_return': 'Realm Atlas',
  'ui.seat.living_grounds': 'Living Grounds (L5)',
  'ui.seat.diorama_3d': '3D Keep Diorama',
  'ui.showcase.enter': 'Enter Blackthorne',

  // Tooltips & Ledger Math
  'ui.tooltip.daily_net': 'Net Daily Flow: {value}',
  'ui.tooltip.days_to_shortage': 'Days to Granary Exhaustion: {days}d',
  'ui.tooltip.elector_quorum': 'High Throne Quorum: {count} of 7 (4 Required)',
  'ui.tooltip.courier_eta': 'Courier ETA: {hours}h ({km} km remaining)'
});

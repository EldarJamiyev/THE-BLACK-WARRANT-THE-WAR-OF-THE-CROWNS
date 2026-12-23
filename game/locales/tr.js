/**
 * Turkish (Türkçe) UI Locale Catalog (game/locales/tr.js)
 * Complete 100% key parity with EN_MESSAGES for HUD, chrome, menus, drawers,
 * tactical war-table, parley controls, onboarding, and system dialogs.
 */

export const TR_MESSAGES = Object.freeze({
  // Title Screen & Main Menu
  'ui.title.heading': 'KARA FERMAN',
  'ui.title.subheading': 'TAÇLAR SAVAŞI',
  'ui.title.start_btn': '1. Gün Seferine Başla',
  'ui.title.continue_btn': 'Kayıtlı Vekayinameye Devam Et',
  'ui.title.novel_btn': '1. Kitap: Savaş Öncesi Roman',
  'ui.title.archive_btn': 'Külliyat Arşivi ↗',
  'ui.title.select_sovereign': 'Hükümdar Başlangıcını Seç',
  'ui.title.campaign_tone': 'Sefer Tonu',

  // Top Sovereign Bar
  'ui.topbar.house_garamov': 'Garamov Hanedanı',
  'ui.topbar.treasury': 'Hazine',
  'ui.topbar.winter_grain': 'Kış Zahiresi',
  'ui.topbar.black_banner': 'Kara Sancak',
  'ui.topbar.electors': 'Seçmenler',
  'ui.topbar.epithet': 'Unvan',
  'ui.topbar.paused': 'Duraklatıldı',
  'ui.topbar.search': 'Ara',
  'ui.topbar.atlas': 'Atlas',
  'ui.topbar.ai': 'YZ',
  'ui.topbar.voice': 'Ses',
  'ui.topbar.lute': '♪ Ud',
  'ui.topbar.mixer': '♪ Mikser',
  'ui.topbar.audio': 'Sesler',
  'ui.topbar.save': 'Kaydet',
  'ui.topbar.load': 'Yükle',
  'ui.topbar.menu': 'Menü',

  // Left Statecraft Rail (12 Drawers)
  'ui.drawer.court': 'Divan ve Meclis',
  'ui.drawer.realm': 'Diyar, Yasalar ve Mülkler',
  'ui.drawer.dynasty': 'Hanedan ve Naiplik',
  'ui.drawer.diplomacy': 'Yüce Taht ve Seçmenler',
  'ui.drawer.pops': 'Nüfus ve Sayım (31,600)',
  'ui.drawer.budget': 'Bütçe ve Darphane',
  'ui.drawer.production': 'Üretim ve 36 Emtia',
  'ui.drawer.trade': 'Ticaret ve Kervanlar',
  'ui.drawer.construction': 'İmar ve Kale İnşası',
  'ui.drawer.intrigue': 'İstihbarat ve Şifreler',
  'ui.drawer.academy': 'Karadiken Akademisi',
  'ui.drawer.military': 'Kara Sancak ve İkmal',
  'ui.drawer.chronicle': 'Vekayiname ve Fermanlar',
  'ui.drawer.underworld': 'Derin Ulaşım (5 Katman)',
  'ui.drawer.frontier': 'Kara Ayaz ve Sınır',
  'ui.drawer.close': 'Kapat',

  // Bottom Command Dock
  'ui.dock.character': '1,000 Yetenek',
  'ui.dock.inventory': '3 Kıyafet',
  'ui.dock.military': 'Kara Sancak',
  'ui.dock.chronicle': 'Vekayiname',
  'ui.dock.encyclopedia': '1,025 Kart ve Sanat',
  'ui.dock.diplomacy': 'Seçmenler',
  'ui.dock.camp': 'Ordugâh',
  'ui.dock.saves': 'Kayıt / Dışa Aktar',

  // Outliner & Map Lenses
  'ui.outliner.title': 'Atlas ve Özet',
  'ui.outliner.all': 'Tümü',
  'ui.outliner.inspect': 'İncele',
  'ui.outliner.lenses': 'Katmanlar',
  'ui.outliner.directory': 'Dizin',
  'ui.outliner.timers': 'Canlı Sayaçlar ve Ulaklar',
  'ui.lens.fit_world': 'Haritayı Sığdır',
  'ui.lens.survey': 'Kadastro',
  'ui.lens.war_room_pen': 'Savaş Odası Kalemi',
  'ui.lens.clear_ink': 'Mürekkebi Sil',
  'ui.lens.png_snapshot': 'PNG Görüntü Al',

  // Tactical War-Table
  'ui.battle.start': 'Çarpışmayı Başlat',
  'ui.battle.speed': 'Hız: {speed}×',
  'ui.battle.counters_heraldic': 'Simgeler: Armalı',
  'ui.battle.counters_nato': 'Simgeler: NATO',
  'ui.battle.radar': 'Radar [Backspace]',
  'ui.battle.exit': 'Haritaya Dön [Esc]',
  'ui.battle.order_hold': 'F1 Tut',
  'ui.battle.order_follow': 'F2 Takip Et',
  'ui.battle.order_charge': 'F3 Hücum',
  'ui.battle.order_fallback': 'F4 Geri Çekil',
  'ui.battle.order_shieldwall': 'F5 Kalkan Duvarı',
  'ui.battle.order_loose': 'F6 Dağınık Düzen',
  'ui.battle.order_square': 'F7 Kare Düzen',
  'ui.battle.order_fire': 'F8 Atış Serbest',
  'ui.battle.order_holdfire': 'F9 Ateş Kes',

  // Parley & War Council
  'ui.parley.evidence_table': 'Kanıt Masası',
  'ui.parley.war_council': 'Savaş Meclisi',
  'ui.parley.stance_sovereign': 'Egemen Yasa',
  'ui.parley.stance_warrant': 'Kara Ferman',
  'ui.parley.stance_honour': 'Kibirsiz Onur',
  'ui.parley.stance_archive': 'Arşiv ve Kanıt',
  'ui.parley.stance_candor': 'Özel İçtenlik',
  'ui.parley.send': 'Konuş',

  // Onboarding Funnel (Dawn Watch)
  'ui.onboarding.title': 'Şafak Nöbeti — Karaçalı’da İlk Saat',
  'ui.onboarding.skip': 'Şafak Nöbetini Atla',
  'ui.onboarding.next': 'Devam Et',
  'ui.onboarding.step_counter': 'Adım {current} / {total}',
  'ui.onboarding.beat_1_title': 'Kapalı Sınırı Denetle',
  'ui.onboarding.beat_2_title': 'Ambarları ve Seferberliği İncele',
  'ui.onboarding.beat_3_title': 'Hane İstişaresi ve Kanıt Masası',
  'ui.onboarding.beat_4_title': 'Geçidi Tut (Çarpışma Tatbikatı)',
  'ui.onboarding.beat_5_title': 'İlk Vekayinameyi Mühürle',

  // Graphics Profiles & Pause Menu
  'ui.graphics.profile': 'Grafik Profili',
  'ui.graphics.auto': 'Otomatik',
  'ui.graphics.low': 'Düşük (Mobil / Pil)',
  'ui.graphics.balanced': 'Dengeli (Masaüstü)',
  'ui.graphics.ultra': 'Ultra (Yüksek Çözünürlük)',
  'ui.menu.pause_title': 'Sefer Duraklatıldı',
  'ui.menu.resume': 'Sefere Devam Et',
  'ui.menu.restart': '1. Günü Yeniden Başlat',
  'ui.menu.return_title': 'Ana Ekrana Dön',
  'ui.menu.export_telemetry': 'Oyun Telemetrisini Aktar (JSON)',
  'ui.menu.locale_label': 'Arayüz Dili',

  // Phase 4.3-4.7 Strategic Systems
  'ui.summit.convene': 'Büyük Taçlar Kurultayını Topla (7 Seçmen)',
  'ui.treaty.draft': 'Çok Maddeli Antlaşma Tasarla',
  'ui.timelapse.open': 'Tarihsel Harita Zaman Akışı',
  'ui.annals.export': 'Hükümdar Vekayinamesini Dışa Aktar',

  // Sovereign Seat, Diorama & Showcase
  'ui.seat.command_chamber': 'Hükümdar Makamı',
  'ui.seat.atlas_return': 'Diyar Atlası',
  'ui.seat.living_grounds': 'Kale Avlusu (L5)',
  'ui.seat.diorama_3d': '3B Kale Maketi',
  'ui.showcase.enter': 'Karaçalı’ya Gir',

  // Tooltips & Ledger Math
  'ui.tooltip.daily_net': 'Günlük Net Akış: {value}',
  'ui.tooltip.days_to_shortage': 'Ambar Tükenmesine Kalan: {days}g',
  'ui.tooltip.elector_quorum': 'Yüce Taht Çoğunluğu: {count} / 7 (4 Gerekli)',
  'ui.tooltip.courier_eta': 'Ulak Varışı: {hours}s ({km} km kaldı)'
});

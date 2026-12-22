/**
 * Stage A (v3.1) & Sprint 8: 5-Bus WebAudio Mixer, Voice Acting & Foley Engine
 *
 * Plays pre-baked static offline audio from assets/audio/{voices,sfx,ambience}/*.mp3
 * across five gain-routed buses (Master, Music, Ambience, Voice, SFX) with
 * automatic -8 dB music/ambience ducking under dialogue, dB gain curves,
 * pitch/gain randomization on repeated foley, and WebAudio procedural fallback.
 * Strictly zero runtime API calls — 100% static GitHub Pages compatible.
 */

export function dbToGain(db) {
  return Math.pow(10, Number(db || 0) / 20);
}

export const DEFAULT_AUDIO_VOLUMES = Object.freeze({
  master: 0.85,
  music: 0.42,
  ambience: 0.12,
  voice: 0.95,
  sfx: 0.80
});

export const ENVIRONMENTAL_ATMOSPHERES = Object.freeze([
  Object.freeze({
    id: 'mountain_wind_snow',
    label: 'Mountain Wind & Snow',
    sub: "Night's Crown High-Pass Gale (Non-Musical)",
    artKey: 'rimegard'
  }),
  Object.freeze({
    id: 'marsh_rain_water',
    label: 'Marsh Rain & Water',
    sub: 'Blackfen Reed Mist & Sluice Rain (Non-Musical)',
    artKey: 'blackfen'
  }),
  Object.freeze({
    id: 'great_hall_hearth_air',
    label: 'Great Hall Hearth Air',
    sub: 'Blackthorne Brazier Crackling & Draft (Non-Musical)',
    artKey: 'blackthorneKeep'
  }),
  Object.freeze({
    id: 'steppe_gale_dust',
    label: 'Steppe Gale & Dust',
    sub: 'Ordu-Tengir Dry Grass & Prairie Gusts (Non-Musical)',
    artKey: 'ordu_tengir'
  })
]);

const ENVIRONMENTAL_ATMOSPHERE_ALIAS_MAP = new Map([
  ['mountain_wind_snow', 'mountain_wind_snow'],
  ['mountain-blizzard', 'mountain_wind_snow'],
  ['mountain_blizzard', 'mountain_wind_snow'],
  ['blizzard', 'mountain_wind_snow'],
  ['marsh_rain_water', 'marsh_rain_water'],
  ['blackfen-marsh', 'marsh_rain_water'],
  ['blackfen_marsh', 'marsh_rain_water'],
  ['marsh', 'marsh_rain_water'],
  ['great_hall_hearth_air', 'great_hall_hearth_air'],
  ['great-hall-hearth', 'great_hall_hearth_air'],
  ['great_hall_hearth', 'great_hall_hearth_air'],
  ['hearth', 'great_hall_hearth_air'],
  ['steppe_gale_dust', 'steppe_gale_dust'],
  ['steppe-gale', 'steppe_gale_dust'],
  ['steppe_gale', 'steppe_gale_dust'],
  ['steppe', 'steppe_gale_dust']
]);

export function normalizeEnvironmentalAtmosphereId(id) {
  const clean = String(id || '').trim().toLowerCase();
  if (!clean || clean === 'off' || clean === 'none') return 'mountain_wind_snow';
  if (ENVIRONMENTAL_ATMOSPHERE_ALIAS_MAP.has(clean)) {
    return ENVIRONMENTAL_ATMOSPHERE_ALIAS_MAP.get(clean);
  }
  if (clean.includes('marsh') || clean.includes('blackfen') || clean.includes('rain')) return 'marsh_rain_water';
  if (clean.includes('hearth') || clean.includes('hall') || clean.includes('court')) return 'great_hall_hearth_air';
  if (clean.includes('steppe') || clean.includes('dust') || clean.includes('ordu')) return 'steppe_gale_dust';
  return 'mountain_wind_snow';
}

export const AUDIO_PACK = Object.freeze({
  voices: {
    'eldar-greeting': './assets/audio/voices/eldar-greeting.mp3',
    'aliya-greeting': './assets/audio/voices/aliya-greeting.mp3',
    'rovan-greeting': './assets/audio/voices/rovan-greeting.mp3',
    'isolde-greeting': './assets/audio/voices/isolde-greeting.mp3',
    'darius-greeting': './assets/audio/voices/darius-greeting.mp3',
    'cedric-greeting': './assets/audio/voices/cedric-greeting.mp3',
    'courier-frostgate': './assets/audio/voices/courier-frostgate.mp3',
    'order-shieldwall': './assets/audio/voices/order-shieldwall.mp3',
    'order-volley': './assets/audio/voices/order-volley.mp3',
    'order-charge': './assets/audio/voices/order-charge.mp3',
    'order-retreat': './assets/audio/voices/order-retreat.mp3'
  },
  ambience: {
    'mountain-blizzard': './assets/audio/ambience/mountain-blizzard.mp3',
    'blackfen-marsh': './assets/audio/ambience/blackfen-marsh.mp3',
    'great-hall-hearth': './assets/audio/ambience/great-hall-hearth.mp3'
  },
  sfx: {
    'wax-seal': './assets/audio/sfx/wax-seal.mp3',
    'parchment-unfold': './assets/audio/sfx/parchment-unfold.mp3',
    'war-horn': './assets/audio/sfx/war-horn.mp3',
    'marching-hooves': './assets/audio/sfx/marching-hooves.mp3',
    'crossbow-volley': './assets/audio/sfx/crossbow-volley.mp3',
    'shieldwall-clash': './assets/audio/sfx/shieldwall-clash.mp3'
  }
});

const CHARACTER_VOICE_MAP = {
  eldar_garamov: 'eldar-greeting',
  aliya_jamiyeva: 'aliya-greeting',
  rovan_iii: 'rovan-greeting',
  isolde_valemont: 'isolde-greeting',
  darius_varkhan: 'darius-greeting',
  cedric_ravenshield: 'cedric-greeting'
};

export const SOUNDTRACK_LICENSE_NOTICE =
  'Third-party soundtrack recordings in assets/songs/ (Adrian von Ziegler, Derek & Brandon Fiechter, Tartalo Music, Sharm, and dark-fantasy ballads) are local non-commercial preview assets; replace or obtain commercial licensing before public commercial distribution.';

export const SOUNDTRACK_16 = Object.freeze([
  {
    id: 'for_the_king',
    title: 'For the King',
    artist: 'Celtic Music',
    path: './assets/songs/Celtic Music - For the King(MP3_320K).mp3',
    mood: 'world',
    theme: 'Main Title · Campaign Dawn Watch · Valedorn High Throne & Succession Conclave',
    characters: ['aldric_iii', 'marielle_valemont', 'elenora_valemont', 'garrick_vane', 'othric_pell', 'edrin_vale', 'corvin_hale', 'maeron_dusk', 'cedric_ashbourne', 'oswin_ironholt', 'tomas_veyr', 'roderic_vael'],
    locations: ['valedorn', 'kings_reach', 'lumenhold', 'ironvale', 'redmill_market'],
    factions: ['valedorn'],
    events: ['title', 'dawn_watch', 'conclave', 'coronation']
  },
  {
    id: 'the_sealed_kingdom',
    title: 'The Sealed Kingdom',
    artist: 'Dark Music',
    path: './assets/songs/Dark Music - The Sealed Kingdom(MP3_320K).mp3',
    mood: 'world',
    theme: "The Garamov Domain · Blackthorne Keep · Night's Crown & 565 km Closed Frontier",
    characters: ['eldar_garamov', 'garran_holt', 'hadrik_stonehand', 'harlan_wycliffe', 'ysabet_marlowe', 'mistress_elowen', 'lucien_veyne'],
    locations: ['blackthorne_keep', 'frostgate', 'greybridge', 'high_crag', 'deepvein', 'widows_notch', 'monolith'],
    factions: ['garamov_domain'],
    events: ['world_default', 'closed_frontier', 'domain_watch', 'writ_drafter']
  },
  {
    id: 'lady_of_the_dawn',
    title: 'Lady of the Dawn (Extended)',
    artist: 'Norse / Viking Music',
    path: './assets/songs/Norse_Viking_Music_Lady_of_the_Dawn_extended_versionMP3_320K.mp3',
    mood: 'parley',
    theme: 'Grand Duchess Aliya Jamiyeva · Rose Garden Parleys · Standing Civil Regency & Sovereign Hearth',
    characters: ['aliya_jamiyeva', 'evelia_rosethorne', 'lyra_vayne', 'eveline_rosenthal'],
    locations: ['rose_garden', 'silvercross'],
    factions: ['house_garamov'],
    events: ['rose_garden', 'dynasty', 'regency', 'royal_wedding']
  },
  {
    id: 'folkvangr',
    title: 'Fólkvangr',
    artist: 'Nordic / Viking Music',
    path: './assets/songs/Nordic_Viking Music - Fólkvangr(MP3_320K).mp3',
    mood: 'world',
    theme: 'The Black Banner (1,000 Sworn Brotherhood) · Cedric Ravenshield · Vanguard Mobilization & War Council',
    characters: ['cedric_ravenshield', 'kael_draven', 'aldwin_crowe', 'seraphine_ashford'],
    locations: ['banner_camp', 'eastwatch_fort'],
    factions: ['black_banner'],
    events: ['war_council', 'muster', 'military', 'inventory']
  },
  {
    id: 'song_of_the_north',
    title: 'Song of the North',
    artist: 'Fantasy Medieval Music',
    path: './assets/songs/Fantasy Medieval Music - Song of the North(MP3_320K).mp3',
    mood: 'parley',
    theme: 'Garam Empire · Rimegard · King Rovan III · Princess Amara Garam & Torvan Keld',
    characters: ['rovan_iii', 'amara_garam', 'torvan_keld', 'hadran_keld', 'valric_thornwall'],
    locations: ['rimegard', 'northern_march'],
    factions: ['garam'],
    events: ['rovan_dispatch', 'northern_parley']
  },
  {
    id: 'winterwolf',
    title: 'Winterwolf',
    artist: 'Medieval Ballad',
    path: './assets/songs/Medieval Ballad - Winterwolf(MP3_320K).mp3',
    mood: 'world',
    theme: "Winter March & Night's Crown Blizzards · Frostgate Outer Hall · Stewardess Maren Coldwell & Boren Kael",
    characters: ['maren_coldwell', 'boren_kael'],
    locations: ['frostgate_outer_hall', 'wolfhaven'],
    factions: ['garam_frontier'],
    events: ['winter_march', 'sledge_convoy', 'field_attrition']
  },
  {
    id: 'salems_secret',
    title: "Salem's Secret",
    artist: 'Dark Magic Music',
    path: './assets/songs/Dark Magic Music -  Salem_s Secret(MP3_320K).mp3',
    mood: 'parley',
    theme: 'Ashen Empire · Aurevannis · Emperor Darius Varkhan · Marshal Severan Korr & Mahir Qadren',
    characters: ['darius_varkhan', 'mahir_qadren', 'severan_korr', 'nadir_varkhan', 'seraphine_varkhan', 'vaelora_varkhan', 'qadir_al_senn', 'varek_ironlung'],
    locations: ['aurevannis', 'cinderforge', 'quillspire'],
    factions: ['ashen'],
    events: ['ashen_legion', 'aurevannis_embassy']
  },
  {
    id: 'spirit_of_the_wild',
    title: 'Spirit of the Wild',
    artist: 'Fantasy Celtic Music',
    path: './assets/songs/Fantasy Celtic Music - Spirit of the Wild(MP3_320K).mp3',
    mood: 'parley',
    theme: 'Eastern Steppe · Ordu-Tengir Sun-Dial Citadel · Khagan Arslan Temur · Khasar Tegin & Tumar Bek',
    characters: ['arslan_temur', 'khasar_tegin', 'saran_temur', 'tumar_bek', 'aga_baysal'],
    locations: ['ordu_tengir', 'kara_kuduk'],
    factions: ['steppe'],
    events: ['steppe_parley', 'remount_compact']
  },
  {
    id: 'the_last_of_her_kind',
    title: 'The Last of Her Kind',
    artist: 'Magic Fantasy Music',
    path: './assets/songs/Magic_Fantasy_Music_The_Last_of_Her_Kind_Epic_Emotional_MP3_320K.mp3',
    mood: 'parley',
    theme: 'Avarran High Empire · Falcrest · Empress Yseld Avarenne · Dame Caelia Varden & Renna Vale',
    characters: ['yseld_avarenne', 'caelia_varden', 'renna_vale', 'davin_cragborn'],
    locations: ['falcrest', 'grey_pass_bastion'],
    factions: ['avarran'],
    events: ['grey_pass', 'avarran_embassy']
  },
  {
    id: 'golden_brown_court',
    title: 'Golden Brown (Slowed & Reverb Court Ballad)',
    artist: 'The Stranglers',
    path: './assets/songs/Golden Brown - The Stranglers (slowed   reverb)(MP3_320K).mp3',
    mood: 'world',
    theme: 'River Empire of Ordel & Goldmere Grain Exchange · Tiravel · Empress Talia Ordel · Elsbeth & Lysa Quill',
    characters: ['talia_ordel', 'dain_orrow', 'elsbeth_goldmere', 'lysa_quill', 'mina_pell', 'jorin_vass', 'hesper_vane', 'aldric_bell', 'othmar_veyrmark', 'mirelle_ashcombe'],
    locations: ['tiravel', 'goldmere', 'crown_sluice', 'blackfen'],
    factions: ['ordel', 'veyrmark'],
    events: ['trade', 'budget', 'production', 'grain_convoy', 'salt_road_chain']
  },
  {
    id: 'vampire_masquerade_waltz',
    title: 'The Vampire Masquerade Waltz',
    artist: 'Dark Vampire Music',
    path: './assets/songs/Dark_Vampire_Music_The_Vampire_Masquerade_Waltz_MusicMP3_320K.mp3',
    mood: 'parley',
    theme: "Skeld Maritime Empire & Velvet Court Intrigue · Kraken's Reach · Sea-Empress Ysra Hald & Voivode Dragomir Vuković",
    characters: ['ysra_hald', 'haakon_greywake', 'eira_hald', 'torbjorn_saltbeard', 'astrid_kelp_eye', 'dragomir_vukovic', 'sorin_blackwater'],
    locations: ['krakens_reach', 'saltspire', 'reefwatch_light', 'vukovic_watch'],
    factions: ['skeld', 'marcher'],
    events: ['maritime_parley', 'river_marches']
  },
  {
    id: 'wolf_blood',
    title: 'Wolf Blood',
    artist: 'Celtic Music',
    path: './assets/songs/Celtic Music - Wolf Blood(MP3_320K).mp3',
    mood: 'parley',
    theme: 'Thornwald Forest Realm · Thornhall · Empress Maelin Thornhart · Garran Veld · Orren Thornhart & Sela Fen',
    characters: ['maelin_thornhart', 'garran_veld', 'orren_thornhart', 'sela_fen', 'brenna_moss'],
    locations: ['thornhall', 'hearth_oath'],
    factions: ['thornwald'],
    events: ['thornwald_parley', 'guest_right']
  },
  {
    id: 'goetia_dark_magic',
    title: 'Goëtia (Dark Magic Music)',
    artist: 'Dark Magic Ensemble',
    path: './assets/songs/_Goëtia. _ Dark Magic Music(MP3_320K).mp3',
    mood: 'parley',
    theme: 'Vhalzareth & Hollow Crown Citadel · The Pale Marshal · Whispering Wastes · Veiled Court & Odran Voss',
    characters: ['vhalzareth', 'pale_marshal', 'odran_voss', 'cassian_garamov', 'severic_nhal', 'mirena_vaust'],
    locations: ['hollow_crown', 'whispering_wastes'],
    factions: ['veiled_court', 'ancient_threat'],
    events: ['intrigue', 'veiled_court_chain', 'hollow_crown_chain', 'cipher_intercept']
  },
  {
    id: 'realm_of_the_fallen_king',
    title: 'The Realm of the Fallen King (feat. Sharm)',
    artist: 'Fantasy Music feat. Sharm',
    path: './assets/songs/Fantasy_Music_The_Realm_of_The_Fallen_King_Feat_SharmMP3_320K.mp3',
    mood: 'parley',
    theme: 'Queen Isolde Valemont · Prince Edric Aldricson · Lady Maerwynn Solmere · Book I Chronicle & Battle Aftermath',
    characters: ['isolde_valemont', 'edric_aldricson', 'maerwynn_solmere', 'veyra_sorn'],
    locations: ['elyrath_ruins'],
    factions: ['lion_claimants'],
    events: ['book_reader', 'battle_aftermath', 'testament_crisis', 'mourning']
  },
  {
    id: 'prophecy',
    title: 'Prophecy',
    artist: 'Celtic Music',
    path: './assets/songs/Celtic Music - Prophecy(MP3_320K).mp3',
    mood: 'parley',
    theme: 'High Court Dilemmas · The Seven Electors · Pontiff-King Aurelian IX · High Justiciar Edwyn Marr & Serella Garamov',
    characters: ['serella_garamov', 'aurelian_ix', 'edwyn_marr'],
    locations: ['high_court'],
    factions: ['electoral_college'],
    events: ['dilemma', 'diplomacy', 'high_court', 'seven_seals']
  },
  {
    id: 'the_wolf_and_the_moon',
    title: 'The Wolf and the Moon',
    artist: 'BrunuhVille',
    path: './assets/songs/Most_Epic_Music_Ever_The_Wolf_And_The_Moon_BrunuhVilleMP3_320K.mp3',
    mood: 'battle',
    theme: 'Active 2D Tactical Battle (1600×1000 War-Table) · Overland Settlement Sieges · Breach Assaults & Sorties',
    characters: [],
    locations: ['battlefield'],
    factions: ['combat'],
    events: ['battle', 'tactical_battle', 'overland_siege', 'breach_assault', 'sortie']
  }
]);

export const SOUNDTRACK_EXTENDED = Object.freeze([
  {
    id: 'ck3_royal_court',
    title: 'Royal Court (Orchestral)',
    artist: 'Crusader Kings III OST',
    path: './assets/songs/ck3-royal-court.mp3',
    mood: 'court',
    theme: 'Sovereign Audience · High Throne Conclave · Coronation Protocol',
    characters: ['eldric_merrin', 'garret_holt'],
    locations: ['high_court', 'royal_archives'],
    factions: ['valedorn', 'electoral_college'],
    events: ['coronation', 'crown_recognition', 'high_court_session']
  },
  {
    id: 'bannerlord_main_theme',
    title: 'Bannerlord Main Theme',
    artist: 'Mount & Blade II OST',
    path: './assets/songs/bannerlord-main-theme.mp3',
    mood: 'world',
    theme: 'Continental March · Mounted Column Recon & Steppe Approach',
    characters: [],
    locations: ['steppe_gate'],
    factions: ['steppe'],
    events: ['march', 'field_campaign']
  },
  {
    id: 'skyrim_far_horizons',
    title: 'Far Horizons',
    artist: 'Jeremy Soule',
    path: './assets/songs/skyrim-far-horizons.mp3',
    mood: 'world',
    theme: 'Highland Patrol · Northern Valleys & Morning Watch',
    characters: [],
    locations: ['blackthorne_ward'],
    factions: ['garamov_domain'],
    events: ['world_explore', 'dawn_march']
  },
  {
    id: 'wardruna_lyfjaberg',
    title: 'Lyfjaberg (Healing-Mountain)',
    artist: 'Wardruna',
    path: './assets/songs/wardruna-lyfjaberg.mp3',
    mood: 'world',
    theme: 'Night’s Crown Passes · Endurance & Deep Frost Watches',
    characters: [],
    locations: ['widows_notch', 'monolith'],
    factions: ['garam'],
    events: ['winter_storm', 'northern_march']
  },
  {
    id: 'wardruna_helvegen',
    title: 'Helvegen',
    artist: 'Wardruna',
    path: './assets/songs/wardruna-helvegen.mp3',
    mood: 'mourning',
    theme: 'Fallen Sworn of the Black Banner · Family Vault Vigil',
    characters: [],
    locations: ['family_vault'],
    factions: ['house_garamov'],
    events: ['vault_vigil', 'mourning_northern']
  },
  {
    id: 'witcher3_ard_skellig',
    title: 'The Fields of Ard Skellig',
    artist: 'The Witcher 3 OST',
    path: './assets/songs/witcher3-ard-skellig.mp3',
    mood: 'world',
    theme: 'Skeld Archipelago & Wind-Swept Granite Cliffs',
    characters: [],
    locations: ['krakens_reach'],
    factions: ['skeld'],
    events: ['maritime_voyage', 'northern_sea']
  },
  {
    id: 'witcher3_silver_for_monsters',
    title: 'Silver for Monsters',
    artist: 'The Witcher 3 Remix',
    path: './assets/songs/witcher3-silver-for-monsters.mp3',
    mood: 'battle',
    theme: 'Skirmish & Frontier Ambush',
    characters: [],
    locations: [],
    factions: ['combat'],
    events: ['ambush', 'skirmish']
  },
  {
    id: 'witcher3_eredin_wild_hunt',
    title: 'Eredin, King of the Hunt',
    artist: 'The Witcher 3 OST',
    path: './assets/songs/witcher3-eredin-wild-hunt.mp3',
    mood: 'battle',
    theme: 'Hollow Crown & Unbroken Siege Assault',
    characters: [],
    locations: ['hollow_crown'],
    factions: ['ancient_threat'],
    events: ['hollow_assault', 'northern_bastion']
  },
  {
    id: 'witcher3_yes_i_do',
    title: 'Yes, I Do',
    artist: 'The Witcher 3 OST',
    path: './assets/songs/witcher3-yes-i-do.mp3',
    mood: 'parley',
    theme: 'Aliya & Eldar · Rose Garden & Royal Dynasty Bonds',
    characters: [],
    locations: ['rose_garden'],
    factions: ['house_garamov'],
    events: ['dynasty_wedding', 'courtship']
  },
  {
    id: 'got_light_of_the_seven',
    title: 'Light of the Seven',
    artist: 'Ramin Djawadi',
    path: './assets/songs/got-light-of-the-seven.mp3',
    mood: 'parley',
    theme: 'Seven Seals Inquiry · Silent Court Reckoning',
    characters: [],
    locations: ['high_court'],
    factions: ['electoral_college'],
    events: ['shadow_reckoning', 'seals_trial']
  },
  {
    id: 'got_rains_of_castamere',
    title: 'The Rains of Castamere',
    artist: 'Ramin Djawadi',
    path: './assets/songs/got-rains-of-castamere.mp3',
    mood: 'court',
    theme: 'Whispered Betrayal & Rival Bloodlines',
    characters: [],
    locations: [],
    factions: ['veiled_court'],
    events: ['cassian_confrontation', 'rival_pact']
  },
  {
    id: 'got_the_night_king',
    title: 'The Night King',
    artist: 'Ramin Djawadi',
    path: './assets/songs/got-the-night-king.mp3',
    mood: 'battle',
    theme: 'Winter Crisis & Frontier Desperation',
    characters: [],
    locations: [],
    factions: ['garam_frontier'],
    events: ['winter_famine_collapse', 'blizzard_siege']
  },
  {
    id: 'ds3_main_theme',
    title: 'Dark Souls III Main Theme',
    artist: 'Yuka Kitamura',
    path: './assets/songs/ds3-main-theme.mp3',
    mood: 'battle',
    theme: 'War-Table Finale · Clashing Imperial Hosts',
    characters: [],
    locations: [],
    factions: ['combat'],
    events: ['grand_battle']
  },
  {
    id: 'ds3_firelink_shrine',
    title: 'Firelink Shrine',
    artist: 'Yuka Kitamura',
    path: './assets/songs/ds3-firelink-shrine.mp3',
    mood: 'world',
    theme: 'Night Watch by the Brazier · Quiet Reflection',
    characters: [],
    locations: ['blackthorne_keep'],
    factions: ['garamov_domain'],
    events: ['night_watch', 'camp']
  },
  {
    id: 'ds3_gwyn_lord_of_cinder',
    title: 'Gwyn, Lord of Cinder',
    artist: 'Motoi Sakuraba',
    path: './assets/songs/ds3-gwyn-lord-of-cinder.mp3',
    mood: 'mourning',
    theme: 'End of an Era · Sovereign Burden',
    characters: [],
    locations: [],
    factions: [],
    events: ['aldric_memorial', 'tragic_ending']
  },
  {
    id: 'kcd_a_wise_ruler',
    title: 'A Wise Ruler',
    artist: 'Jan Valta (KCD OST)',
    path: './assets/songs/kcd-a-wise-ruler.mp3',
    mood: 'court',
    theme: 'Civil Governance · Estate Ledgers & Standing Regency',
    characters: [],
    locations: ['blackthorne_keep'],
    factions: ['garamov_domain'],
    events: ['velden_compact', 'governance']
  },
  {
    id: 'kcd_royal_counsel',
    title: 'Royal Counsel',
    artist: 'Jan Valta (KCD OST)',
    path: './assets/songs/kcd-royal-counsel.mp3',
    mood: 'court',
    theme: 'Privy Council & Elector Strategy',
    characters: [],
    locations: ['valedorn'],
    factions: ['valedorn'],
    events: ['court', 'council']
  },
  {
    id: 'kcd_sigismund_army',
    title: "Sigismund's Army at the Gates",
    artist: 'Jan Valta (KCD OST)',
    path: './assets/songs/kcd-sigismund-army-at-gates.mp3',
    mood: 'battle',
    theme: 'Closed-Frontier Trespass & Frontier Interception',
    characters: [],
    locations: ['frostgate'],
    factions: ['garam_frontier'],
    events: ['frontier_interception', 'border_clash']
  },
  {
    id: 'kcd_skalitz_is_dying',
    title: 'Skalitz Is Dying',
    artist: 'Jan Valta (KCD OST)',
    path: './assets/songs/kcd-skalitz-is-dying.mp3',
    mood: 'mourning',
    theme: 'Burned Villages & War Aftermath',
    characters: [],
    locations: [],
    factions: [],
    events: ['famine', 'unrest_crisis']
  },
  {
    id: 'kcd_people_of_the_land',
    title: 'People of the Land',
    artist: 'Jan Valta (KCD OST)',
    path: './assets/songs/kcd-people-of-the-land.mp3',
    mood: 'world',
    theme: 'Domain Census · Harvest & Rural Commons',
    characters: [],
    locations: ['goldmere'],
    factions: ['ordel'],
    events: ['pops', 'harvest']
  },
  {
    id: 'tsfh_victory',
    title: 'Victory',
    artist: 'Two Steps From Hell',
    path: './assets/songs/tsfh-victory.mp3',
    mood: 'coronation',
    theme: 'Triumph of the Black Banner · Coronation Fanfare',
    characters: [],
    locations: [],
    factions: ['black_banner'],
    events: ['ending', 'victory']
  },
  {
    id: 'tsfh_blackheart',
    title: 'Blackheart',
    artist: 'Two Steps From Hell',
    path: './assets/songs/tsfh-blackheart.mp3',
    mood: 'parley',
    theme: 'Noble Sacrifice & Heroic Charge',
    characters: [],
    locations: [],
    factions: ['avarran'],
    events: ['heroic_stand']
  },
  {
    id: 'audiomachine_guardians',
    title: 'Guardians at the Gate',
    artist: 'Audiomachine',
    path: './assets/songs/audiomachine-guardians-at-the-gate.mp3',
    mood: 'battle',
    theme: 'Breach Assault & Sapper Charge',
    characters: [],
    locations: [],
    factions: ['combat'],
    events: ['siege_assault', 'wall_breach']
  },
  {
    id: 'max_richter_daylight',
    title: 'On The Nature Of Daylight',
    artist: 'Max Richter',
    path: './assets/songs/max-richter-nature-of-daylight.mp3',
    mood: 'mourning',
    theme: 'Deep Winter Elegy & Reflective Epilogue',
    characters: [],
    locations: [],
    factions: [],
    events: ['elegy', 'deep_winter']
  }
]);

export const SOUNDTRACK_ALL = Object.freeze([...SOUNDTRACK_16, ...SOUNDTRACK_EXTENDED]);

export function resolveBiomeAmbience(context = {}) {
  const scene = String(context.scene || context.eventType || context.eventId || '').toLowerCase();
  const loc = String(context.locationId || '').toLowerCase();
  const pol = String(context.polityId || context.factionId || '').toLowerCase();
  const isWinter = Boolean(context.isWinter) || /winter|blizzard|freeze/i.test(String(context.season || ''));

  if (/parley|council|court|settlement|book_reader|dilemma|coronation/.test(scene) || /keep|ward|hall|rose_garden|valedorn|lumenhold/.test(loc)) {
    return 'great_hall_hearth_air';
  }
  if (/blackfen|ordel|thornwald|skeld|goldmere|sluice|marsh|swamp/.test(loc) || /ordel|thornwald|skeld|marcher/.test(pol)) {
    return 'marsh_rain_water';
  }
  if (/ordu|kara_kuduk|steppe|aurevannis|ashen/.test(loc) || /steppe|ashen/.test(pol)) {
    return 'steppe_gale_dust';
  }
  if (isWinter || /frostgate|rimegard|grey_pass|falcrest|monolith|widows_notch|hollow_crown|garam/.test(loc) || /garamov_domain|garam|avarran/.test(pol)) {
    return 'mountain_wind_snow';
  }
  return 'mountain_wind_snow';
}

export function resolveContextualMusicTrack(context = {}, recentIds = []) {
  const trackId = String(context.trackId || '').trim();
  if (trackId) {
    const exact = SOUNDTRACK_ALL.find(t => t.id === trackId);
    if (exact) return exact;
  }
  const eventId = String(context.eventId || context.eventType || context.scene || '').toLowerCase();
  const charId = String(context.characterId || '').toLowerCase();
  const locId = String(context.locationId || '').toLowerCase();
  const factionId = String(context.factionId || context.polityId || '').toLowerCase();
  const isWinter = Boolean(context.isWinter);

  if (eventId && (eventId.includes('battle_aftermath') || eventId === 'aftermath')) {
    return SOUNDTRACK_16.find(t => t.id === 'realm_of_the_fallen_king');
  }
  if (eventId && (eventId.includes('battle') || eventId.includes('siege'))) {
    if (eventId.includes('siege_assault') || eventId.includes('wall_breach')) {
      return SOUNDTRACK_ALL.find(t => t.id === 'audiomachine_guardians') || SOUNDTRACK_16.find(t => t.id === 'the_wolf_and_the_moon');
    }
    return SOUNDTRACK_16.find(t => t.id === 'the_wolf_and_the_moon');
  }
  if (charId) {
    const byChar = SOUNDTRACK_ALL.find(t => t.characters.includes(charId));
    if (byChar) return byChar;
  }
  if (eventId) {
    const byEvent = SOUNDTRACK_ALL.find(t => t.events.includes(eventId));
    if (byEvent) return byEvent;
  }
  if (locId) {
    const byLoc = SOUNDTRACK_ALL.find(t => t.locations.includes(locId));
    if (byLoc) return byLoc;
  }
  if (factionId) {
    const byFaction = SOUNDTRACK_ALL.find(t => t.factions.includes(factionId));
    if (byFaction) return byFaction;
  }
  if (isWinter) {
    return SOUNDTRACK_ALL.find(t => !recentIds.includes(t.id) && (t.id === 'winterwolf' || t.id === 'wardruna_lyfjaberg'))
      || SOUNDTRACK_16.find(t => t.id === 'winterwolf');
  }
  // Rotate cleanly through world exploration tracks across the 40-track library
  const worldPool = SOUNDTRACK_ALL.filter(t => t.mood === 'world' || t.mood === 'court');
  const unplayed = worldPool.filter(t => !recentIds.includes(t.id));
  return unplayed[0] || worldPool[0] || SOUNDTRACK_16[0];
}

export const SOUNDSCAPE_PRESETS = Object.freeze([
  { id: 'wind-and-lute', label: 'Wind & Lute', shortLabel: 'Lute' },
  { id: 'tavern', label: 'Tavern Ambience', shortLabel: 'Tavern' },
  { id: 'battle-drums', label: 'Distant Battle Drums', shortLabel: 'Drums' }
]);

export const SOUNDSCAPE_LAYER_SPECS = Object.freeze([
  Object.freeze({ id: 'wind', label: 'Wind', minFreq: 120, maxFreq: 900, stepFreq: 10, defaultFreq: 340, unit: 'Hz' }),
  Object.freeze({ id: 'lute', label: 'Lute', minFreq: 220, maxFreq: 660, stepFreq: 5, defaultFreq: 440, unit: 'Hz' }),
  Object.freeze({ id: 'chatter', label: 'Tavern Chatter', minFreq: 260, maxFreq: 1100, stepFreq: 10, defaultFreq: 560, unit: 'Hz' }),
  Object.freeze({ id: 'drums', label: 'Battle Drums', minFreq: 55, maxFreq: 180, stepFreq: 5, defaultFreq: 92, unit: 'Hz' })
]);

export const SOUNDSCAPE_PRESET_LAYERS = Object.freeze({
  'wind-and-lute': Object.freeze({
    wind: Object.freeze({ volume: 0.72, frequency: 340 }),
    lute: Object.freeze({ volume: 0.78, frequency: 440 }),
    chatter: Object.freeze({ volume: 0.0, frequency: 540 }),
    drums: Object.freeze({ volume: 0.0, frequency: 96 })
  }),
  tavern: Object.freeze({
    wind: Object.freeze({ volume: 0.36, frequency: 240 }),
    lute: Object.freeze({ volume: 0.68, frequency: 440 }),
    chatter: Object.freeze({ volume: 0.74, frequency: 560 }),
    drums: Object.freeze({ volume: 0.0, frequency: 96 })
  }),
  'battle-drums': Object.freeze({
    wind: Object.freeze({ volume: 0.56, frequency: 165 }),
    lute: Object.freeze({ volume: 0.0, frequency: 440 }),
    chatter: Object.freeze({ volume: 0.0, frequency: 540 }),
    drums: Object.freeze({ volume: 0.84, frequency: 92 })
  })
});

const SOUNDSCAPE_PRESET_MAP = new Map(SOUNDSCAPE_PRESETS.map(p => [p.id, p]));
const SOUNDSCAPE_LAYER_MAP = new Map(SOUNDSCAPE_LAYER_SPECS.map(l => [l.id, l]));

export function normalizeSoundscapePreset(presetId) {
  const clean = String(presetId || '').trim().toLowerCase();
  if (SOUNDSCAPE_PRESET_MAP.has(clean)) return clean;
  if (clean.includes('tavern') || clean.includes('hearth')) return 'tavern';
  if (clean.includes('drum') || clean.includes('battle')) return 'battle-drums';
  return 'wind-and-lute';
}

function clonePresetSoundscapeLayers(presetId = 'wind-and-lute') {
  const key = normalizeSoundscapePreset(presetId);
  const src = SOUNDSCAPE_PRESET_LAYERS[key] || SOUNDSCAPE_PRESET_LAYERS['wind-and-lute'];
  const out = {};
  for (const spec of SOUNDSCAPE_LAYER_SPECS) {
    const def = src[spec.id] || { volume: 0.5, frequency: spec.defaultFreq };
    out[spec.id] = {
      volume: Math.max(0, Math.min(1, Number(def.volume) || 0)),
      frequency: Math.max(spec.minFreq, Math.min(spec.maxFreq, Number(def.frequency) || spec.defaultFreq))
    };
  }
  return out;
}

export class MultiChannelAudioEngine {
  constructor() {
    this.ctx = null;
    this.buses = null;
    this.muted = false;
    this.isDucked = false;
    this._duckCount = 0;
    this.duckTimer = null;
    this.volumes = { ...DEFAULT_AUDIO_VOLUMES };
    this.soundscapePreset = 'wind-and-lute';
    this.soundscapeLayers = clonePresetSoundscapeLayers(this.soundscapePreset);
    this.shuffleEnabled = false;
    this.repeatMode = 'all'; // 'all' | 'one' | 'off'
    this.contextualMusicEnabled = false;
    this.queuedTrackId = null;
    this.atmosphereEnabled = false;
    this.atmosphereId = null;
    this.atmosphereNodes = null;
    this.atmosphereTimers = new Set();
    this.atmosphereCrackleTimer = null;
    this.atmosphereGen = 0;
    this.activeAmbienceId = null;
    this.activeAmbienceEl = null;
    this.ambiencePlaybackToken = 0;
    this.activeMusicTrackId = null;
    this.activeMusicTrack = null;
    this.activeMusicEl = null;
    this.recentMusicIds = [];
    this.activeVoiceEl = null;
    this.activeFormantVoices = new Set();
    this.externalVoiceOwners = new Map();
    this.externalVoiceVolumeSyncs = new Map();
    this.activeSfxElements = new Set();
    this.sfxLastPlayedAt = new Map();
    this.lastClickAt = 0;
    this.clipCache = new Map();
    this.musicMood = 'world';
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicPlaybackToken = 0;
    this.musicSynthVoices = new Set();
    this.soundscapeActive = false;
    this.soundscapeGeneration = 0;
    this.soundscapeWindNodes = null;
    this.soundscapeChatterNodes = null;
    this.soundscapeLuteTimer = null;
    this.soundscapeLuteStep = 0;
    this.soundscapeVoices = new Set();
    this.soundscapeTimers = new Set();
    this.loadMixerPreferences();
    if (this.atmosphereEnabled && this.atmosphereId) {
      this.activeAmbienceId = this.atmosphereId;
    }
  }

  hasUserActivation() {
    if (typeof window === 'undefined') return false;
    if (typeof navigator !== 'undefined' && navigator.userActivation) {
      return Boolean(navigator.userActivation.hasBeenActive);
    }
    return true;
  }

  ensureContext() {
    if (this.muted || !this.hasUserActivation()) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      const master = this.ctx.createGain();
      const music = this.ctx.createGain();
      const ambience = this.ctx.createGain();
      const ambienceFilter = this.ctx.createBiquadFilter();
      ambienceFilter.type = 'lowpass';
      ambienceFilter.frequency.value = this.interiorAcousticMode ? 420 : 18000;
      ambienceFilter.Q.value = 0.65;
      const voice = this.ctx.createGain();
      const sfx = this.ctx.createGain();
      music.connect(master);
      ambience.connect(ambienceFilter);
      ambienceFilter.connect(master);
      voice.connect(master);
      sfx.connect(master);
      master.connect(this.ctx.destination);
      this.buses = { master, music, ambience, ambienceFilter, voice, sfx };
      this.syncBusGains();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  syncBusGains() {
    const duckMult = this.isDucked ? dbToGain(-8) : 1.0;
    if (this.activeMusicEl) {
      this.activeMusicEl.muted = this.muted;
      this.activeMusicEl.volume = Math.max(0, Math.min(1, (this.muted ? 0 : this.volumes.master) * this.volumes.music * duckMult));
    }
    if (this.activeVoiceEl) {
      this.activeVoiceEl.muted = this.muted;
      this.activeVoiceEl.volume = Math.max(0, Math.min(1, (this.muted ? 0 : this.volumes.master) * this.volumes.voice));
    }
    if (this.activeAmbienceEl) {
      this.activeAmbienceEl.muted = this.muted;
      this.activeAmbienceEl.volume = Math.max(0, Math.min(1, (this.muted ? 0 : this.volumes.master) * this.volumes.ambience * duckMult));
    }
    if (this.activeSfxElements?.size > 0) {
      const sfxVol = Math.max(0, Math.min(1, (this.muted ? 0 : this.volumes.master) * this.volumes.sfx));
      for (const sfxEl of this.activeSfxElements) {
        try {
          sfxEl.muted = this.muted;
          sfxEl.volume = sfxVol;
        } catch {}
      }
    }
    if (this.externalVoiceVolumeSyncs?.size > 0) {
      const voiceVol = Math.max(0, Math.min(1, (this.muted ? 0 : this.volumes.master) * this.volumes.voice));
      for (const syncFn of this.externalVoiceVolumeSyncs.values()) {
        try { syncFn(voiceVol, this.muted); } catch {}
      }
    }
    if (!this.ctx || !this.buses) return;
    const now = this.ctx.currentTime;
    const rampTime = this.isDucked ? 0.14 : 0.35;
    this.buses.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, now, 0.04);
    this.buses.music.gain.setTargetAtTime(this.volumes.music * duckMult, now, rampTime);
    this.buses.ambience.gain.setTargetAtTime(this.volumes.ambience * duckMult, now, rampTime);
    if (this.buses.ambienceFilter) {
      this.buses.ambienceFilter.frequency.setTargetAtTime(this.interiorAcousticMode ? 420 : 18000, now, 0.25);
    }
    this.buses.voice.gain.setTargetAtTime(this.volumes.voice, now, 0.04);
    this.buses.sfx.gain.setTargetAtTime(this.volumes.sfx, now, 0.04);
  }

  /**
   * Smoothly crossfades exterior wind ambience between muffled Great Hall interior (420 Hz lowpass)
   * and open Northern March exterior (18 kHz full-range). Safe no-op if audio context is inactive.
   */
  setInteriorAcousticMode(isInterior) {
    this.interiorAcousticMode = Boolean(isInterior);
    if (!this.ctx || !this.buses?.ambienceFilter) return this.interiorAcousticMode;
    const now = this.ctx.currentTime;
    const targetFreq = this.interiorAcousticMode ? 420 : 18000;
    this.buses.ambienceFilter.frequency.cancelScheduledValues(now);
    this.buses.ambienceFilter.frequency.setTargetAtTime(targetFreq, now, 0.28);
    return this.interiorAcousticMode;
  }

  duckUnderVoice(active, autoReleaseMs = 4500, { forceReset = false } = {}) {
    if (this.duckTimer) {
      clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    if (forceReset) {
      this._duckCount = active ? 1 : 0;
    } else if (active) {
      this._duckCount = Math.max(0, this._duckCount) + 1;
    } else {
      this._duckCount = Math.max(0, this._duckCount - 1);
    }
    this.isDucked = this._duckCount > 0;
    this.syncBusGains();
    if (this.isDucked && autoReleaseMs > 0) {
      this.duckTimer = setTimeout(() => {
        this._duckCount = 0;
        this.isDucked = false;
        this.duckTimer = null;
        this.syncBusGains();
      }, autoReleaseMs);
    }
  }

  registerExternalVoice(token, stopFn, syncVolumeFn = null) {
    if (token && typeof stopFn === 'function') {
      this.externalVoiceOwners.set(token, stopFn);
      if (typeof syncVolumeFn === 'function') {
        this.externalVoiceVolumeSyncs.set(token, syncVolumeFn);
      }
    }
  }

  unregisterExternalVoice(token) {
    if (token) {
      this.externalVoiceOwners.delete(token);
      this.externalVoiceVolumeSyncs.delete(token);
    }
  }

  stopAllVoices({ resetDuck = false } = {}) {
    if (this.externalVoiceOwners.size > 0) {
      const owners = [...this.externalVoiceOwners.values()];
      this.externalVoiceOwners.clear();
      this.externalVoiceVolumeSyncs.clear();
      for (const stopFn of owners) {
        try { stopFn(); } catch {}
      }
    }
    if (this.activeVoiceEl) {
      try {
        this.activeVoiceEl.pause();
        this.activeVoiceEl.currentTime = 0;
      } catch {}
      this.activeVoiceEl = null;
    }
    if (this.ctx && this.activeFormantVoices.size > 0) {
      const now = this.ctx.currentTime;
      for (const fv of this.activeFormantVoices) {
        try {
          fv.gain.gain.cancelScheduledValues(now);
          fv.gain.gain.setTargetAtTime(0.0001, now, 0.015);
          fv.osc.stop(now + 0.04);
        } catch {}
      }
      this.activeFormantVoices.clear();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    if (resetDuck) {
      this.duckUnderVoice(false, 0, { forceReset: true });
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.activeMusicEl) {
      this.activeMusicEl.muted = this.muted;
    }
    if (this.muted) {
      this.stopAllVoices({ resetDuck: true });
      this._stopAtmosphereTexture(true);
    } else if (this.atmosphereEnabled && this.atmosphereId) {
      this._startAtmosphereTexture(this.atmosphereId);
    }
    this.syncBusGains();
    this.saveMixerPreferences();
    return this.muted;
  }

  loadMixerPreferences() {
    try {
      if (typeof localStorage === 'undefined') return;
      const rawV2 = localStorage.getItem('bw_audio_mixer_v2');
      const rawV1 = rawV2 ? null : localStorage.getItem('bw_audio_mixer_v1');
      const raw = rawV2 || rawV1;
      if (!raw) return;
      const parsed = JSON.parse(raw);
      for (const ch of ['master', 'music', 'ambience', 'sfx', 'voice']) {
        if (Number.isFinite(Number(parsed[ch]))) {
          this.volumes[ch] = Math.max(0, Math.min(1, Number(parsed[ch])));
        }
      }
      if (!rawV2 && Math.abs(this.volumes.ambience - 0.45) < 0.001) {
        this.volumes.ambience = DEFAULT_AUDIO_VOLUMES.ambience;
      }
      if (typeof parsed.muted === 'boolean') this.muted = parsed.muted;
      if (typeof parsed.shuffleEnabled === 'boolean') this.shuffleEnabled = parsed.shuffleEnabled;
      if (['all', 'one', 'off'].includes(parsed.repeatMode)) this.repeatMode = parsed.repeatMode;
      if (typeof parsed.contextualMusicEnabled === 'boolean') this.contextualMusicEnabled = parsed.contextualMusicEnabled;
      if (typeof parsed.atmosphereEnabled === 'boolean') this.atmosphereEnabled = parsed.atmosphereEnabled;
      if (typeof parsed.atmosphereId === 'string' && parsed.atmosphereId) {
        this.atmosphereId = normalizeEnvironmentalAtmosphereId(parsed.atmosphereId);
        if (this.atmosphereEnabled) this.activeAmbienceId = this.atmosphereId;
      }
      if (typeof parsed.soundscapePreset === 'string') {
        this.soundscapePreset = normalizeSoundscapePreset(parsed.soundscapePreset);
        this.soundscapeLayers = clonePresetSoundscapeLayers(this.soundscapePreset);
      }
      if (parsed.soundscapeLayers && typeof parsed.soundscapeLayers === 'object') {
        for (const spec of SOUNDSCAPE_LAYER_SPECS) {
          const saved = parsed.soundscapeLayers[spec.id];
          if (!saved || typeof saved !== 'object') continue;
          if (Number.isFinite(Number(saved.volume))) {
            this.soundscapeLayers[spec.id].volume = Math.max(0, Math.min(1, Number(saved.volume)));
          }
          if (Number.isFinite(Number(saved.frequency))) {
            this.soundscapeLayers[spec.id].frequency = Math.max(
              spec.minFreq,
              Math.min(spec.maxFreq, Number(saved.frequency))
            );
          }
        }
      }
      if (rawV1 && !rawV2) {
        this.saveMixerPreferences();
      }
    } catch {}
  }

  saveMixerPreferences() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem('bw_audio_mixer_v2', JSON.stringify({
        ...this.volumes,
        muted: Boolean(this.muted),
        shuffleEnabled: Boolean(this.shuffleEnabled),
        repeatMode: this.repeatMode || 'all',
        contextualMusicEnabled: Boolean(this.contextualMusicEnabled),
        atmosphereEnabled: Boolean(this.atmosphereEnabled),
        atmosphereId: this.atmosphereId || null,
        soundscapePreset: this.soundscapePreset,
        soundscapeLayers: this.getSoundscapeLayers()
      }));
    } catch {}
  }

  setVolume(channel, value) {
    if (channel in this.volumes) {
      this.volumes[channel] = Math.max(0, Math.min(1, Number(value) || 0));
      this.syncBusGains();
      this.saveMixerPreferences();
    }
    return { ...this.volumes };
  }

  resolveBiomeAmbience(context = {}) {
    return resolveBiomeAmbience(context);
  }

  getTrackCatalog() {
    return SOUNDTRACK_ALL;
  }

  getEnvironmentalAtmospheres() {
    return ENVIRONMENTAL_ATMOSPHERES;
  }

  getSoundscapePresets() {
    return SOUNDSCAPES_READONLY();
  }

  getSoundscapeLayerSpecs() {
    return SOUNDSCAPE_LAYER_SPECS;
  }

  getSoundscapeLayers() {
    const copy = {};
    for (const spec of SOUNDSCAPE_LAYER_SPECS) {
      const cur = this.soundscapeLayers?.[spec.id] || { volume: 0, frequency: spec.defaultFreq };
      copy[spec.id] = {
        volume: Math.max(0, Math.min(1, Number(cur.volume) || 0)),
        frequency: Math.max(spec.minFreq, Math.min(spec.maxFreq, Number(cur.frequency) || spec.defaultFreq))
      };
    }
    return copy;
  }

  setSoundscapeLayer(layerId, patch = {}) {
    const spec = SOUNDSCAPE_LAYER_MAP.get(String(layerId || '').trim().toLowerCase());
    if (!spec) return this.getSoundscapeLayers();
    if (!this.soundscapeLayers || !this.soundscapeLayers[spec.id]) {
      this.soundscapeLayers = clonePresetSoundscapeLayers(this.soundscapePreset);
    }
    const target = this.soundscapeLayers[spec.id];
    if (patch && Number.isFinite(Number(patch.volume))) {
      target.volume = Math.max(0, Math.min(1, Number(patch.volume)));
    }
    if (patch && Number.isFinite(Number(patch.frequency))) {
      target.frequency = Math.max(spec.minFreq, Math.min(spec.maxFreq, Math.round(Number(patch.frequency))));
    }
    this._applyLiveSoundscapeLayerParams();
    this.saveMixerPreferences();
    return this.getSoundscapeLayers();
  }

  resetSoundscapeLayers(presetId = this.soundscapePreset) {
    const next = normalizeSoundscapePreset(presetId);
    this.soundscapeLayers = clonePresetSoundscapeLayers(next);
    this._applyLiveSoundscapeLayerParams();
    this.saveMixerPreferences();
    return this.getSoundscapeLayers();
  }

  getSoundscapePreset() {
    return this.soundscapePreset || 'wind-and-lute';
  }

  getSoundscapePresetMeta(presetId = this.soundscapePreset) {
    const id = normalizeSoundscapePreset(presetId);
    return SOUNDSCAPE_PRESET_MAP.get(id) || SOUNDSCAPE_PRESETS[0];
  }

  setSoundscapePreset(presetId, { autoStart = false, resetLayers = true } = {}) {
    const next = normalizeSoundscapePreset(presetId);
    const changed = next !== this.soundscapePreset;
    this.soundscapePreset = next;
    if (resetLayers) {
      this.soundscapeLayers = clonePresetSoundscapeLayers(next);
    }
    this.saveMixerPreferences();
    if (this.soundscapeActive) {
      if (changed || !this.soundscapeLuteTimer) {
        this._teardownSoundscapeImmediate();
        this.startSoundscape(next);
      } else {
        this._applyLiveSoundscapeLayerParams();
      }
    } else if (autoStart) {
      this.startSoundscape(next);
    }
    return this.soundscapePreset;
  }

  toggleShuffle() {
    this.shuffleEnabled = !this.shuffleEnabled;
    this.saveMixerPreferences();
    return this.shuffleEnabled;
  }

  setRepeatMode(mode = 'all') {
    const clean = String(mode || '').trim().toLowerCase();
    this.repeatMode = ['all', 'one', 'off'].includes(clean) ? clean : 'all';
    this.saveMixerPreferences();
    return this.repeatMode;
  }

  cycleRepeatMode() {
    const order = ['all', 'one', 'off'];
    const next = order[(order.indexOf(this.repeatMode) + 1) % order.length];
    return this.setRepeatMode(next);
  }

  setContextualMusicEnabled(enabled) {
    this.contextualMusicEnabled = Boolean(enabled);
    if (!this.contextualMusicEnabled) {
      this.queuedTrackId = null;
    }
    this.saveMixerPreferences();
    return this.contextualMusicEnabled;
  }

  getStatusSnapshot() {
    const hasElPlaying = Boolean(this.activeMusicEl && !this.activeMusicEl.paused && !this.activeMusicEl.ended);
    const hasSynthMusic = Boolean(this.musicTimer);
    const playing = hasElPlaying || hasSynthMusic || Boolean(this.soundscapeActive);
    const activeSoundtrackCount = hasElPlaying || hasSynthMusic ? 1 : 0;
    return {
      muted: this.muted,
      playing,
      paused: !playing,
      activeSoundtrackCount,
      activeMusicalAmbienceCount: 0,
      shuffleEnabled: this.shuffleEnabled,
      repeatMode: this.repeatMode,
      contextualMusicEnabled: this.contextualMusicEnabled,
      queuedTrackId: this.queuedTrackId,
      atmosphereEnabled: Boolean(this.atmosphereEnabled),
      atmosphereId: this.atmosphereId || null,
      soundscapeActive: this.soundscapeActive,
      soundscapePreset: this.soundscapePreset,
      soundscapePresetLabel: this.getSoundscapePresetMeta(this.soundscapePreset).label,
      soundscapeLayers: this.getSoundscapeLayers(),
      activeAmbienceId: this.activeAmbienceId,
      activeTrack: this.activeMusicTrack || null,
      musicMood: this.musicMood,
      volumes: { ...this.volumes },
      trackCount: SOUNDTRACK_ALL.length
    };
  }

  playNextTrack(moodFilter = null) {
    const pool = moodFilter && moodFilter !== 'all'
      ? SOUNDTRACK_ALL.filter(t => t.mood === moodFilter)
      : SOUNDTRACK_ALL;
    const list = pool.length ? pool : SOUNDTRACK_ALL;
    if (this.shuffleEnabled) {
      const candidates = list.filter(t => t.id !== this.activeMusicTrackId);
      const pick = candidates[Math.floor(Math.random() * candidates.length)] || list[0];
      return this.setMusicTrack(pick.id);
    }
    const idx = list.findIndex(t => t.id === this.activeMusicTrackId);
    const next = list[(idx + 1) % list.length] || list[0];
    return this.setMusicTrack(next.id);
  }

  playPrevTrack() {
    const idx = SOUNDTRACK_ALL.findIndex(t => t.id === this.activeMusicTrackId);
    const prev = SOUNDTRACK_ALL[(idx - 1 + SOUNDTRACK_ALL.length) % SOUNDTRACK_ALL.length] || SOUNDTRACK_ALL[0];
    return this.setMusicTrack(prev.id);
  }

  toggleMusicPlayback() {
    if (this.activeMusicEl) {
      if (this.activeMusicEl.paused) {
        if (this.soundscapeActive) this.stopSoundscape();
        const p = this.activeMusicEl.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        return true;
      }
      this.activeMusicEl.pause();
      return false;
    }
    const tr = this.playContextualMusic({ eventId: 'world_default' });
    return Boolean(tr);
  }

  getVolumes() {
    return { ...this.volumes, muted: this.muted };
  }

  /**
   * Play a pre-baked static audio file with strict polyphony control and graceful synth fallback.
   */
  playBakedFile(url, channel = 'sfx', fallbackFn = null, varyPitch = false) {
    if (this.muted || !this.hasUserActivation() || typeof Audio === 'undefined') {
      return false;
    }
    const nowMs = Date.now();
    if (channel === 'sfx') {
      const prevAt = this.sfxLastPlayedAt.get(url) || 0;
      if (nowMs - prevAt < 55) return true;
      this.sfxLastPlayedAt.set(url, nowMs);
      while (this.activeSfxElements.size >= 4) {
        const oldest = this.activeSfxElements.values().next().value;
        this.activeSfxElements.delete(oldest);
        try { oldest.pause(); oldest.currentTime = 0; } catch {}
      }
    }

    try {
      let baseEl = this.clipCache.get(url);
      if (!baseEl) {
        baseEl = new Audio(url);
        baseEl.preload = 'auto';
        this.clipCache.set(url, baseEl);
      }
      const el = baseEl.cloneNode();
      const gainJitter = varyPitch ? (0.92 + Math.random() * 0.16) : 1.0;
      el.volume = Math.max(0, Math.min(1, this.volumes.master * (this.volumes[channel] ?? 0.8) * gainJitter));
      if (varyPitch && 'playbackRate' in el) {
        el.playbackRate = 0.96 + Math.random() * 0.08;
      }
      if (channel === 'voice') {
        this.stopAllVoices({ resetDuck: false });
        this.activeVoiceEl = el;
        this.duckUnderVoice(true, 4800);
        const clearVoice = () => {
          if (this.activeVoiceEl === el) this.activeVoiceEl = null;
          this.duckUnderVoice(false, 0);
        };
        el.addEventListener('ended', clearVoice, { once: true });
        el.addEventListener('error', clearVoice, { once: true });
      } else if (channel === 'sfx') {
        this.activeSfxElements.add(el);
        const clearSfx = () => this.activeSfxElements.delete(el);
        el.addEventListener('ended', clearSfx, { once: true });
        el.addEventListener('error', clearSfx, { once: true });
      }
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (channel === 'voice') {
            if (this.activeVoiceEl === el) this.activeVoiceEl = null;
            this.duckUnderVoice(false, 0);
          } else if (channel === 'sfx') {
            this.activeSfxElements.delete(el);
          }
          if (typeof fallbackFn === 'function') fallbackFn();
        });
      }
      return true;
    } catch {
      if (channel === 'voice') this.duckUnderVoice(false, 0);
      if (typeof fallbackFn === 'function') fallbackFn();
      return false;
    }
  }

  setAmbience(ambienceId) {
    return this.startAmbience(ambienceId);
  }

  /**
   * Generation II — Regional Soundscape Crossfade Resolver.
   * Maps any polity/settlement terrain & context ('hub' | 'map' | 'battle') to the
   * authentic non-musical Web Audio biome atmosphere, skipping redundant restarts.
   */
  resolveRegionAmbienceId(polityId = 'garamov_domain', terrainOrKind = '', context = 'hub') {
    const t = String(terrainOrKind || '').toLowerCase();
    const p = String(polityId || '').toLowerCase();
    if (context === 'hub' && /keep|citadel|capital|cathedral|hall|fortress/.test(t)) {
      return 'great_hall_hearth_air';
    }
    if (p === 'skeld' || p === 'ordel' || /harb|coast|sea|port|marsh|river|bridge|crossing|swamp/.test(t)) {
      return 'marsh_rain_water';
    }
    if (p === 'steppe' || p === 'ashen' || /steppe|plain|grass/.test(t)) {
      return 'steppe_gale_dust';
    }
    if (p === 'garamov_domain' || p === 'garam' || p === 'avarran' || /mount|alpine|pass|glacier|winter|frost/.test(t)) {
      return 'mountain_wind_snow';
    }
    return 'great_hall_hearth_air';
  }

  setRegionAmbience(polityId = 'garamov_domain', terrainOrKind = '', context = 'hub') {
    const targetId = this.resolveRegionAmbienceId(polityId, terrainOrKind, context);
    if (!this.atmosphereEnabled) return targetId;
    if (this.activeAmbienceId === targetId) return targetId;
    return this.startAmbience(targetId);
  }

  startAmbience(ambienceId) {
    if (!ambienceId || ambienceId === 'off' || ambienceId === 'none') {
      this.stopAmbience();
      return null;
    }
    const normId = normalizeEnvironmentalAtmosphereId(ambienceId);
    this.ambiencePlaybackToken += 1;
    this.atmosphereEnabled = true;
    this.atmosphereId = normId;
    this.activeAmbienceId = normId;
    // Strict non-musical WebAudio environmental bed: never instantiate MP3 Audio elements for ambience
    this.activeAmbienceEl = null;
    this._startAtmosphereTexture(normId);
    this.saveMixerPreferences();
    return normId;
  }

  stopAmbience() {
    this.ambiencePlaybackToken += 1;
    this.atmosphereEnabled = false;
    this.atmosphereId = null;
    this.activeAmbienceId = null;
    this.activeAmbienceEl = null;
    this._stopAtmosphereTexture(false);
    this.saveMixerPreferences();
  }

  _stopAtmosphereTexture(immediate = false) {
    this.atmosphereGen += 1;
    if (this.atmosphereCrackleTimer) {
      clearInterval(this.atmosphereCrackleTimer);
      this.atmosphereCrackleTimer = null;
    }
    for (const tid of this.atmosphereTimers) {
      clearTimeout(tid);
    }
    this.atmosphereTimers.clear();
    const nodes = this.atmosphereNodes;
    this.atmosphereNodes = null;
    if (!nodes) return;
    const teardown = () => {
      try { nodes.noiseSrc.stop(); } catch {}
      try { nodes.lfo.stop(); } catch {}
      try { nodes.noiseSrc.disconnect(); } catch {}
      try { nodes.gain.disconnect(); } catch {}
    };
    try {
      if (this.ctx && nodes.gain) {
        const now = this.ctx.currentTime;
        nodes.gain.gain.cancelScheduledValues(now);
        nodes.gain.gain.setTargetAtTime(0.0001, now, immediate ? 0.015 : 0.06);
      }
      if (immediate) {
        teardown();
      } else {
        const tid = setTimeout(() => {
          this.atmosphereTimers.delete(tid);
          teardown();
        }, 140);
        this.atmosphereTimers.add(tid);
      }
    } catch {
      teardown();
    }
  }

  _startAtmosphereTexture(atmosphereId) {
    this._stopAtmosphereTexture(true);
    if (typeof window === 'undefined' || this.muted || !this.hasUserActivation()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.buses?.ambience) return;

    const gen = this.atmosphereGen;
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * 3));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.032 * white) / 1.032;
        data[i] = Math.max(-1, Math.min(1, lastOut * 2.8));
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;

      const filter = ctx.createBiquadFilter();
      const lfo = ctx.createOscillator();
      const lfoDepth = ctx.createGain();
      const gain = ctx.createGain();

      let baseHz = 320;
      let qVal = 1.2;
      let lfoHz = 0.08;
      let gainPeak = 0.22;
      if (atmosphereId === 'marsh_rain_water') {
        filter.type = 'bandpass';
        baseHz = 950;
        qVal = 0.7;
        lfoHz = 0.14;
        gainPeak = 0.18;
      } else if (atmosphereId === 'great_hall_hearth_air') {
        filter.type = 'lowpass';
        baseHz = 260;
        qVal = 0.8;
        lfoHz = 0.18;
        gainPeak = 0.16;
      } else if (atmosphereId === 'steppe_gale_dust') {
        filter.type = 'bandpass';
        baseHz = 520;
        qVal = 1.5;
        lfoHz = 0.11;
        gainPeak = 0.20;
      } else {
        filter.type = 'bandpass';
        baseHz = 360;
        qVal = 1.6;
        lfoHz = 0.075;
        gainPeak = 0.22;
      }

      filter.frequency.setValueAtTime(baseHz, ctx.currentTime);
      filter.Q.setValueAtTime(qVal, ctx.currentTime);
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(lfoHz, ctx.currentTime);
      lfoDepth.gain.setValueAtTime(Math.max(25, baseHz * 0.25), ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(gainPeak, ctx.currentTime + 0.6);

      lfo.connect(lfoDepth);
      lfoDepth.connect(filter.frequency);
      noiseSrc.connect(filter);
      filter.connect(gain);
      gain.connect(this.buses.ambience);

      if (this.atmosphereGen !== gen) {
        try { noiseSrc.disconnect(); gain.disconnect(); } catch {}
        return;
      }

      noiseSrc.start(ctx.currentTime);
      lfo.start(ctx.currentTime);
      this.atmosphereNodes = { gen, noiseSrc, lfo, lfoDepth, filter, gain };

      if (atmosphereId === 'great_hall_hearth_air' || atmosphereId === 'marsh_rain_water') {
        this.atmosphereCrackleTimer = setInterval(() => {
          if (this.atmosphereGen !== gen || this.muted || !this.ctx || !this.buses?.ambience) return;
          if (Math.random() < 0.45) {
            const hz = atmosphereId === 'marsh_rain_water' ? 2100 : 1450;
            this._strikeHearthCrackle(this.ctx, this.ctx.currentTime, 0.55, hz);
          }
        }, 520);
      }
    } catch {}
  }

  playVoice(voiceClipId) {
    const url = AUDIO_PACK.voices[voiceClipId];
    if (!url) return false;
    return this.playBakedFile(url, 'voice', () => this.playClick());
  }

  playCharacterGreeting(charOrId) {
    const charId = typeof charOrId === 'string' ? charOrId : (charOrId?.id || 'eldar_garamov');
    const clipId = CHARACTER_VOICE_MAP[charId];
    if (clipId) {
      return this.playVoice(clipId);
    }
    return this.playCharacterFormantCue(charOrId);
  }

  /**
   * Deterministic multi-syllable WebAudio vocal formant signature unique to each of the 69 NPCs
   * so unbaked characters never share a cloned greeting voice or overlap previous lines.
   */
  playCharacterFormantCue(charOrId) {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.stopAllVoices({ resetDuck: false });
    const isObj = charOrId && typeof charOrId === 'object';
    const charId = isObj ? (charOrId.id || 'envoy') : String(charOrId || 'envoy');
    let h = 2166136261;
    for (let i = 0; i < charId.length; i++) h = Math.imul(h ^ charId.charCodeAt(i), 16777619);
    const seed = h >>> 0;
    const basePitch = isObj && Number.isFinite(charOrId.pitchHz)
      ? charOrId.pitchHz
      : (102 + (seed % 116));

    this.duckUnderVoice(true, 950);
    const now = ctx.currentTime;
    const syllables = 3 + (seed % 2);
    for (let s = 0; s < syllables; s++) {
      const t0 = now + s * 0.14;
      const dur = 0.11 + ((seed >> (s * 3)) % 4) * 0.015;
      const osc = ctx.createOscillator();
      const formant = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = basePitch < 145 ? 'sawtooth' : 'triangle';
      const stepFactor = [1.0, 1.08, 0.94, 1.03][(s + (seed % 3)) % 4];
      osc.frequency.setValueAtTime(basePitch * stepFactor, t0);
      osc.frequency.linearRampToValueAtTime(basePitch * stepFactor * (s === syllables - 1 ? 0.89 : 1.04), t0 + dur);

      formant.type = 'bandpass';
      formant.Q.setValueAtTime(3.2, t0);
      formant.frequency.setValueAtTime(basePitch * 3.4 + ((seed >> (s * 5)) % 480), t0);

      const amp = Math.max(0.001, 0.11 * this.volumes.master * this.volumes.voice);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(amp, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(this.buses?.voice || ctx.destination);
      const fv = { osc, gain };
      this.activeFormantVoices.add(fv);
      osc.addEventListener('ended', () => this.activeFormantVoices.delete(fv), { once: true });
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }
    return true;
  }

  speakLineWithTimbre(text, character = {}) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    try {
      const spoken = String(text || '').replace(/\*[^*]+\*/g, '').replace(/["“”]/g, '').trim();
      if (!spoken) return false;
      this.stopAllVoices({ resetDuck: false });
      const utt = new SpeechSynthesisUtterance(spoken);
      attachTimbreToUtterance(utt, character, window.speechSynthesis.getVoices() || []);
      utt.volume = Math.max(0, Math.min(1, this.volumes.master * this.volumes.voice));
      this.duckUnderVoice(true, Math.min(8000, Math.max(2000, spoken.length * 65)));
      utt.onend = () => this.duckUnderVoice(false, 0);
      utt.onerror = () => this.duckUnderVoice(false, 0);
      window.speechSynthesis.speak(utt);
      return true;
    } catch {
      return false;
    }
  }

  playBattleOrderVoice(orderCode) {
    const map = {
      F1: 'order-charge',
      F3: 'order-charge',
      F4: 'order-volley',
      F5: 'order-shieldwall',
      F7: 'order-shieldwall',
      F9: 'order-retreat'
    };
    const clipId = map[orderCode];
    if (clipId && this.playVoice(clipId)) {
      return;
    }
    this.playWarHorn();
  }

  playClick() {
    const nowMs = Date.now();
    if (nowMs - this.lastClickAt < 40) return;
    this.lastClickAt = nowMs;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = 0.055 * this.volumes.sfx;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + (Math.random() - 0.5) * 40, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(Math.max(0.001, vol), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.buses?.sfx || ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playParchmentUnfold() {
    this.playBakedFile(AUDIO_PACK.sfx['parchment-unfold'], 'sfx', () => this.playClick());
  }

  playSealStamp() {
    const synthFallback = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const vol = 0.14 * this.volumes.sfx;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
      gain.gain.setValueAtTime(Math.max(0.001, vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.buses?.sfx || ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    };
    if (!this.playBakedFile(AUDIO_PACK.sfx['wax-seal'], 'sfx', synthFallback)) {
      synthFallback();
    }
  }

  playWarHorn() {
    const synthFallback = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [130.81, 196.0].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const vol = (i === 0 ? 0.09 : 0.05) * this.volumes.sfx;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq * 0.96, now);
        osc.frequency.linearRampToValueAtTime(freq, now + 0.18);
        osc.frequency.linearRampToValueAtTime(freq * 0.99, now + 0.95);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(Math.max(0.001, vol), now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.buses?.sfx || ctx.destination);
        osc.start(now);
        osc.stop(now + 1.1);
      });
    };
    if (!this.playBakedFile(AUDIO_PACK.sfx['war-horn'], 'sfx', synthFallback)) {
      synthFallback();
    }
  }

  _connectSfxDestination(ctx, node, pan = 0) {
    const dest = this.buses?.sfx || ctx.destination;
    const clampedPan = Math.max(-0.85, Math.min(0.85, Number(pan) || 0));
    if (Math.abs(clampedPan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clampedPan, ctx.currentTime);
      node.connect(panner);
      panner.connect(dest);
      return panner;
    }
    node.connect(dest);
    return dest;
  }

  playSteelClash(pan = 0) {
    const synthFallback = () => {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const vol = 0.05 * (0.9 + Math.random() * 0.2) * this.volumes.sfx;
      osc.type = 'square';
      osc.frequency.setValueAtTime(1180 + Math.random() * 280, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.09);
      gain.gain.setValueAtTime(Math.max(0.001, vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      this._connectSfxDestination(ctx, gain, pan);
      osc.start(now);
      osc.stop(now + 0.11);
    };
    if (Math.abs(Number(pan) || 0) > 0.15) {
      synthFallback();
      return;
    }
    if (!this.playBakedFile(AUDIO_PACK.sfx['shieldwall-clash'], 'sfx', synthFallback, true)) {
      synthFallback();
    }
  }

  playCrossbowVolley(pan = 0) {
    if (Math.abs(Number(pan) || 0) > 0.15) {
      const ctx = this.ensureContext();
      if (ctx) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.12);
        gain.gain.setValueAtTime(Math.max(0.001, 0.045 * this.volumes.sfx), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        this._connectSfxDestination(ctx, gain, pan);
        osc.start(now);
        osc.stop(now + 0.14);
        return;
      }
    }
    this.playBakedFile(AUDIO_PACK.sfx['crossbow-volley'], 'sfx', () => this.playSteelClash(pan), true);
  }

  playMarchingHooves(pan = 0) {
    if (Math.abs(Number(pan) || 0) > 0.15) {
      this.playSnowHooves(pan);
      return;
    }
    this.playBakedFile(AUDIO_PACK.sfx['marching-hooves'], 'sfx', () => this.playClick(), true);
  }

  playGateChains(pan = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.07, 0.15].forEach((delay, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220 + idx * 55, now + delay);
      osc.frequency.exponentialRampToValueAtTime(120, now + delay + 0.09);
      gain.gain.setValueAtTime(Math.max(0.001, 0.035 * this.volumes.sfx), now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.1);
      osc.connect(gain);
      this._connectSfxDestination(ctx, gain, pan);
      osc.start(now + delay);
      osc.stop(now + delay + 0.11);
    });
  }

  playRavenCall(pan = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    gain.gain.setValueAtTime(Math.max(0.001, 0.028 * this.volumes.sfx), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    this._connectSfxDestination(ctx, gain, pan);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playSiegeImpact(pan = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    gain.gain.setValueAtTime(Math.max(0.001, 0.08 * this.volumes.sfx), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    this._connectSfxDestination(ctx, gain, pan);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playQuillScratch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.linearRampToValueAtTime(1120, now + 0.05);
    gain.gain.setValueAtTime(Math.max(0.001, 0.018 * this.volumes.sfx), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    this._connectSfxDestination(ctx, gain, 0);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playSnowHooves(pan = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.08, 0.19].forEach((d) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now + d);
      osc.frequency.exponentialRampToValueAtTime(62, now + d + 0.06);
      gain.gain.setValueAtTime(Math.max(0.001, 0.032 * this.volumes.sfx), now + d);
      gain.gain.exponentialRampToValueAtTime(0.001, now + d + 0.07);
      osc.connect(gain);
      this._connectSfxDestination(ctx, gain, pan);
      osc.start(now + d);
      osc.stop(now + d + 0.08);
    });
  }

  /**
   * Adaptive Contextual Soundtrack (40 MP3 tracks in assets/songs/) with
   * anti-repetition history, -8 dB automatic voice ducking, and WebAudio fallback.
   */
  playContextualMusic(context = {}) {
    const track = resolveContextualMusicTrack(context, this.recentMusicIds);
    if (!track) return null;
    this.setMusicTrack(track.id);
    return track;
  }

  requestContextualMusic(context = {}) {
    const hasPlaying = Boolean((this.activeMusicEl && !this.activeMusicEl.paused && !this.activeMusicEl.ended) || this.musicTimer || this.soundscapeActive);
    const nextTrack = resolveContextualMusicTrack(context, this.recentMusicIds);
    if (!nextTrack) return this.activeMusicTrack || null;
    if (!hasPlaying) {
      if (this._pendingTrackTimer) {
        clearTimeout(this._pendingTrackTimer);
        this._pendingTrackTimer = null;
      }
      const now = Date.now();
      if (this._lastTrackStartMs && (now - this._lastTrackStartMs) < 350) {
        this._pendingTrackTimer = setTimeout(() => {
          this._pendingTrackTimer = null;
          this._lastTrackStartMs = Date.now();
          this.setMusicTrack(nextTrack.id);
        }, 350);
      } else {
        this._lastTrackStartMs = now;
        this.setMusicTrack(nextTrack.id);
      }
      return nextTrack;
    }
    if (this.contextualMusicEnabled && nextTrack.id !== this.activeMusicTrackId) {
      this.queuedTrackId = nextTrack.id;
    } else if (!this.contextualMusicEnabled) {
      this.queuedTrackId = null;
    }
    return this.activeMusicTrack || nextTrack;
  }

  ensureCampaignSoundtrack(context = {}) {
    const hasPlaying = Boolean((this.activeMusicEl && !this.activeMusicEl.paused && !this.activeMusicEl.ended) || this.musicTimer || this.soundscapeActive);
    if (hasPlaying) return this.activeMusicTrack || null;
    return this.playContextualMusic(context);
  }

  setMusicTrack(trackId) {
    const track = SOUNDTRACK_ALL.find(t => t.id === trackId) || SOUNDTRACK_16[0];
    if (!track) return null;
    if (this.soundscapeActive) {
      this.stopSoundscape();
    }
    this.musicMood = track.mood || 'world';
    if (this.activeMusicTrackId === track.id && this.activeMusicEl && !this.activeMusicEl.paused && !this.activeMusicEl.ended) {
      return track;
    }

    const playbackToken = ++this.musicPlaybackToken;
    this.queuedTrackId = null;
    this.activeMusicTrackId = track.id;
    this.activeMusicTrack = track;
    this.recentMusicIds = [track.id, ...this.recentMusicIds.filter(id => id !== track.id)].slice(0, 5);

    const previousMusicEl = this.activeMusicEl;
    this.activeMusicEl = null;
    if (previousMusicEl) {
      try {
        previousMusicEl.pause();
        previousMusicEl.currentTime = 0;
      } catch {}
    }

    if (this.muted || !this.hasUserActivation()) return track;

    this.stopMusicScheduler();
    if (typeof Audio === 'undefined') {
      this.ensureMusicScheduler();
      return track;
    }

    try {
      const el = new Audio(encodeURI(track.path));
      el.preload = 'auto';
      el.loop = false;
      const duckMult = this.isDucked ? dbToGain(-8) : 1.0;
      el.volume = Math.max(0, Math.min(1, this.volumes.master * this.volumes.music * duckMult));
      this.activeMusicEl = el;

      const isCurrentPlayback = () =>
        this.musicPlaybackToken === playbackToken && this.activeMusicEl === el;

      el.addEventListener('playing', () => {
        if (!isCurrentPlayback()) {
          try { el.pause(); } catch {}
        }
      }, { once: true });

      el.addEventListener('ended', () => {
        if (!isCurrentPlayback()) return;
        this.activeMusicEl = null;
        if (this.queuedTrackId) {
          const nextQueued = this.queuedTrackId;
          this.queuedTrackId = null;
          this.setMusicTrack(nextQueued);
          return;
        }
        if (this.repeatMode === 'one') {
          this.setMusicTrack(track.id);
          return;
        }
        if (this.repeatMode === 'off') {
          this.stopMusicScheduler();
          return;
        }
        if (this.shuffleEnabled) {
          this.playNextTrack(null);
          return;
        }
        const nextPool = SOUNDTRACK_ALL.filter(t =>
          t.mood === this.musicMood && !this.recentMusicIds.includes(t.id)
        );
        const nextTrack = nextPool[0] || SOUNDTRACK_ALL.find(t => t.id !== track.id) || track;
        this.setMusicTrack(nextTrack.id);
      }, { once: true });

      el.addEventListener('error', () => {
        if (!isCurrentPlayback()) return;
        this.activeMusicEl = null;
        this.ensureMusicScheduler();
      }, { once: true });

      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (!isCurrentPlayback()) {
            try { el.pause(); } catch {}
            return;
          }
          this.activeMusicEl = null;
          this.ensureMusicScheduler();
        });
      }
    } catch {
      if (this.musicPlaybackToken === playbackToken) {
        this.activeMusicEl = null;
        this.ensureMusicScheduler();
      }
    }
    return track;
  }

  setMusicMood(mood = 'world') {
    const next = ['world', 'parley', 'battle'].includes(mood) ? mood : 'world';
    this.musicMood = next;
    if (next === 'battle') {
      this.requestContextualMusic({ eventId: 'battle' });
    } else if (next === 'parley' && (!this.activeMusicTrack || this.activeMusicTrack.mood === 'battle')) {
      this.requestContextualMusic({ eventId: 'diplomacy' });
    } else if (next === 'world' && (!this.activeMusicTrack || this.activeMusicTrack.mood !== 'world')) {
      this.requestContextualMusic({ eventId: 'world_default' });
    }
  }

  stopMusic() {
    this.musicPlaybackToken += 1;
    this.queuedTrackId = null;
    const currentMusicEl = this.activeMusicEl;
    this.activeMusicEl = null;
    if (currentMusicEl) {
      try {
        currentMusicEl.pause();
        currentMusicEl.currentTime = 0;
      } catch {}
    }
    this.stopMusicScheduler();
  }

  registerMusicSynthVoice(oscillator, gainNode) {
    const voice = { oscillator, gainNode };
    this.musicSynthVoices.add(voice);
    oscillator.addEventListener('ended', () => this.musicSynthVoices.delete(voice), { once: true });
  }

  stopMusicScheduler() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      for (const voice of this.musicSynthVoices) {
        try {
          voice.gainNode.gain.cancelScheduledValues(now);
          voice.gainNode.gain.setTargetAtTime(0.001, now, 0.015);
          voice.oscillator.stop(now + 0.08);
        } catch {}
      }
    }
    this.musicSynthVoices.clear();
  }

  ensureMusicScheduler() {
    if (typeof window === 'undefined' || this.musicTimer || this.activeMusicEl || this.soundscapeActive) return;
    const playStep = () => {
      if (this.muted || !this.hasUserActivation() || this.volumes.music <= 0.01 || this.activeMusicEl || this.soundscapeActive) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.buses?.music) return;

      const mood = this.musicMood || 'world';
      const step = this.musicStep++;
      const now = ctx.currentTime;

      const worldScale = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66];
      const parleyScale = [220.0, 246.94, 261.63, 329.63, 392.0, 440.0];
      const battleScale = [110.0, 146.83, 164.81, 220.0, 261.63];

      if (step % 4 === 0) {
        const droneFreq = mood === 'battle' ? 73.42 : (step % 8 === 0 ? 73.42 : 110.0);
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(droneFreq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(mood === 'battle' ? 320 : 210, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(mood === 'battle' ? 0.14 : 0.09, now + 0.65);
        g.gain.exponentialRampToValueAtTime(0.001, now + 4.4);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.buses.music);
        this.registerMusicSynthVoice(osc, g);
        osc.start(now);
        osc.stop(now + 4.5);
      }

      if (step % 2 === 0 || mood === 'battle') {
        const scale = mood === 'parley' ? parleyScale : mood === 'battle' ? battleScale : worldScale;
        const idx = (step * 5 + (mood === 'parley' ? 2 : 0)) % scale.length;
        const noteFreq = scale[idx];
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(noteFreq, now);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(mood === 'parley' ? 1100 : 850, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(mood === 'parley' ? 0.08 : 0.06, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.buses.music);
        this.registerMusicSynthVoice(osc, g);
        osc.start(now);
        osc.stop(now + 1.9);
      }

      if (mood === 'battle') {
        const kick = ctx.createOscillator();
        const kg = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(step % 2 === 0 ? 92 : 68, now);
        kick.frequency.exponentialRampToValueAtTime(34, now + 0.22);
        kg.gain.setValueAtTime(0.18, now);
        kg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        kick.connect(kg);
        kg.connect(this.buses.music);
        this.registerMusicSynthVoice(kick, kg);
        kick.start(now);
        kick.stop(now + 0.30);
      }
    };

    this.musicTimer = setInterval(playStep, 1150);
  }

  /**
   * Procedural HTML5 Web Audio API Atmospheric Medieval Soundscapes:
   * Supports switching cleanly between 'wind-and-lute', 'tavern', and 'battle-drums'
   * without overlapping prior soundscape beds, MP3 soundtrack tracks, or MP3 ambience.
   */
  isSoundscapeActive() {
    return Boolean(this.soundscapeActive);
  }

  _clearSoundscapeTimers() {
    for (const id of this.soundscapeTimers) {
      clearTimeout(id);
    }
    this.soundscapeTimers.clear();
  }

  _teardownSoundscapeImmediate() {
    this.soundscapeGeneration += 1;
    this._clearSoundscapeTimers();
    this._stopProceduralWind(true);
    this._stopProceduralChatter(true);
    this._stopProceduralLute(true);
    this.soundscapeLuteStep = 0;
  }

  _applyLiveSoundscapeLayerParams() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const layers = this.getSoundscapeLayers();
    if (this.soundscapeWindNodes) {
      const { windGain, bandpass, lowpass, freqLfoDepth, swellDepth } = this.soundscapeWindNodes;
      const targetWindGain = Math.max(0.0001, layers.wind.volume * 0.34);
      const targetWindHz = layers.wind.frequency;
      const targetWindLp = Math.min(2800, Math.max(320, targetWindHz * 2.25));
      try {
        bandpass.frequency.setTargetAtTime(targetWindHz, now, 0.06);
        lowpass.frequency.setTargetAtTime(targetWindLp, now, 0.06);
        windGain.gain.setTargetAtTime(targetWindGain, now, 0.06);
        if (freqLfoDepth) freqLfoDepth.gain.setTargetAtTime(Math.max(25, targetWindHz * 0.28), now, 0.08);
        if (swellDepth) swellDepth.gain.setTargetAtTime(layers.wind.volume * 0.08, now, 0.08);
      } catch {}
    }
    if (this.soundscapeChatterNodes) {
      const { chatterGain, formant1, formant2, lowpass, murmurDepth } = this.soundscapeChatterNodes;
      const targetChatterGain = Math.max(0.0001, layers.chatter.volume * 0.26);
      const baseHz = layers.chatter.frequency;
      try {
        formant1.frequency.setTargetAtTime(baseHz, now, 0.06);
        formant2.frequency.setTargetAtTime(Math.min(2400, baseHz * 1.65), now, 0.06);
        lowpass.frequency.setTargetAtTime(Math.min(3200, Math.max(600, baseHz * 2.4)), now, 0.06);
        chatterGain.gain.setTargetAtTime(targetChatterGain, now, 0.06);
        if (murmurDepth) murmurDepth.gain.setTargetAtTime(layers.chatter.volume * 0.07, now, 0.08);
      } catch {}
    }
  }

  startSoundscape(presetId = null) {
    const nextPreset = presetId ? normalizeSoundscapePreset(presetId) : this.soundscapePreset;
    if (this.soundscapeActive && nextPreset === this.soundscapePreset && this.soundscapeLuteTimer) {
      return true;
    }
    if (presetId && nextPreset !== this.soundscapePreset) {
      this.soundscapePreset = nextPreset;
      this.soundscapeLayers = clonePresetSoundscapeLayers(nextPreset);
      this.saveMixerPreferences();
    } else if (presetId) {
      this.soundscapePreset = nextPreset;
      this.saveMixerPreferences();
    }
    // Mutually exclude MP3 music/ambience/procedural scheduler so nothing plays twice or clashes
    this.stopMusic();
    this.stopAmbience();
    this._teardownSoundscapeImmediate();

    this.soundscapeActive = true;
    if (this.muted) {
      this.muted = false;
      this.syncBusGains();
    }
    this._startProceduralBed(this.soundscapePreset);
    this._startProceduralChatter();
    this._startProceduralPattern(this.soundscapePreset);
    return true;
  }

  stopSoundscape() {
    this.soundscapeActive = false;
    this._teardownSoundscapeImmediate();
    return false;
  }

  toggleSoundscape(presetId = null) {
    if (this.soundscapeActive && (!presetId || normalizeSoundscapePreset(presetId) === this.soundscapePreset)) {
      this.stopSoundscape();
      return false;
    }
    this.startSoundscape(presetId || this.soundscapePreset);
    return true;
  }

  _startProceduralWind() {
    return this._startProceduralBed(this.soundscapePreset);
  }

  _startProceduralBed(preset = 'wind-and-lute') {
    if (typeof window === 'undefined' || this.soundscapeWindNodes) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.buses?.ambience) return;

    const gen = this.soundscapeGeneration;
    const windCfg = this.getSoundscapeLayers().wind;
    try {
      const durationSec = 4;
      const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.035 * white) / 1.035;
        data[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      const windGain = ctx.createGain();
      const freqLfo = ctx.createOscillator();
      const freqLfoDepth = ctx.createGain();
      const swellLfo = ctx.createOscillator();
      const swellDepth = ctx.createGain();

      const targetHz = windCfg.frequency;
      const targetGain = Math.max(0.0001, windCfg.volume * 0.34);
      const targetLp = Math.min(2800, Math.max(320, targetHz * 2.25));

      bandpass.frequency.setValueAtTime(targetHz, ctx.currentTime);
      bandpass.Q.setValueAtTime(preset === 'tavern' ? 0.95 : preset === 'battle-drums' ? 1.15 : 1.4, ctx.currentTime);
      lowpass.frequency.setValueAtTime(targetLp, ctx.currentTime);
      windGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      windGain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.75);
      freqLfo.frequency.setValueAtTime(preset === 'tavern' ? 0.14 : preset === 'battle-drums' ? 0.06 : 0.085, ctx.currentTime);
      freqLfoDepth.gain.setValueAtTime(Math.max(25, targetHz * 0.28), ctx.currentTime);
      swellLfo.frequency.setValueAtTime(preset === 'tavern' ? 0.19 : preset === 'battle-drums' ? 0.09 : 0.055, ctx.currentTime);
      swellDepth.gain.setValueAtTime(windCfg.volume * 0.08, ctx.currentTime);

      freqLfo.type = 'sine';
      swellLfo.type = 'sine';
      freqLfo.connect(freqLfoDepth);
      freqLfoDepth.connect(bandpass.frequency);
      swellLfo.connect(swellDepth);
      swellDepth.connect(windGain.gain);

      noiseSrc.connect(bandpass);
      bandpass.connect(lowpass);
      lowpass.connect(windGain);
      windGain.connect(this.buses.ambience);

      if (this.soundscapeGeneration !== gen) {
        try { noiseSrc.disconnect(); windGain.disconnect(); } catch {}
        return;
      }

      noiseSrc.start(ctx.currentTime);
      freqLfo.start(ctx.currentTime);
      swellLfo.start(ctx.currentTime);

      this.soundscapeWindNodes = { gen, noiseSrc, freqLfo, swellLfo, windGain, bandpass, lowpass, freqLfoDepth, swellDepth };
    } catch {}
  }

  _startProceduralChatter() {
    if (typeof window === 'undefined' || this.soundscapeChatterNodes) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.buses?.ambience) return;

    const gen = this.soundscapeGeneration;
    const chatterCfg = this.getSoundscapeLayers().chatter;
    try {
      const durationSec = 5;
      const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        const syllabic = 0.65 + 0.35 * Math.sin(i * 0.00075) * Math.cos(i * 0.00029);
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 2.4 * syllabic));
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;

      const formant1 = ctx.createBiquadFilter();
      formant1.type = 'bandpass';
      formant1.Q.setValueAtTime(3.2, ctx.currentTime);
      formant1.frequency.setValueAtTime(chatterCfg.frequency, ctx.currentTime);

      const formant2 = ctx.createBiquadFilter();
      formant2.type = 'bandpass';
      formant2.Q.setValueAtTime(3.8, ctx.currentTime);
      formant2.frequency.setValueAtTime(Math.min(2400, chatterCfg.frequency * 1.65), ctx.currentTime);

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(Math.min(3200, Math.max(600, chatterCfg.frequency * 2.4)), ctx.currentTime);

      const chatterGain = ctx.createGain();
      const targetGain = Math.max(0.0001, chatterCfg.volume * 0.26);
      chatterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      chatterGain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.65);

      const murmurLfo = ctx.createOscillator();
      const murmurDepth = ctx.createGain();
      murmurLfo.type = 'sine';
      murmurLfo.frequency.setValueAtTime(0.42, ctx.currentTime);
      murmurDepth.gain.setValueAtTime(chatterCfg.volume * 0.07, ctx.currentTime);
      murmurLfo.connect(murmurDepth);
      murmurDepth.connect(chatterGain.gain);

      noiseSrc.connect(formant1);
      noiseSrc.connect(formant2);
      formant1.connect(lowpass);
      formant2.connect(lowpass);
      lowpass.connect(chatterGain);
      chatterGain.connect(this.buses.ambience);

      if (this.soundscapeGeneration !== gen) {
        try { noiseSrc.disconnect(); chatterGain.disconnect(); } catch {}
        return;
      }

      noiseSrc.start(ctx.currentTime);
      murmurLfo.start(ctx.currentTime);

      this.soundscapeChatterNodes = { gen, noiseSrc, murmurLfo, murmurDepth, formant1, formant2, lowpass, chatterGain };
    } catch {}
  }

  _stopProceduralChatter(immediate = false) {
    const nodes = this.soundscapeChatterNodes;
    this.soundscapeChatterNodes = null;
    if (!nodes) return;
    const stopNow = () => {
      try { nodes.noiseSrc.stop(); } catch {}
      try { nodes.murmurLfo.stop(); } catch {}
      try { nodes.noiseSrc.disconnect(); } catch {}
      try { nodes.chatterGain.disconnect(); } catch {}
    };
    try {
      const now = this.ctx ? this.ctx.currentTime : 0;
      if (this.ctx && nodes.chatterGain) {
        nodes.chatterGain.gain.cancelScheduledValues(now);
        nodes.chatterGain.gain.setTargetAtTime(0.0001, now, immediate ? 0.015 : 0.06);
      }
      if (immediate) {
        stopNow();
      } else {
        const tid = setTimeout(() => {
          this.soundscapeTimers.delete(tid);
          stopNow();
        }, 120);
        this.soundscapeTimers.add(tid);
      }
    } catch {
      stopNow();
    }
  }

  _stopProceduralWind(immediate = false) {
    const nodes = this.soundscapeWindNodes;
    this.soundscapeWindNodes = null;
    if (!nodes) return;
    const stopNow = () => {
      try { nodes.noiseSrc.stop(); } catch {}
      try { nodes.freqLfo.stop(); } catch {}
      try { nodes.swellLfo.stop(); } catch {}
      try { nodes.noiseSrc.disconnect(); } catch {}
      try { nodes.windGain.disconnect(); } catch {}
    };
    try {
      const now = this.ctx ? this.ctx.currentTime : 0;
      if (this.ctx && nodes.windGain) {
        nodes.windGain.gain.cancelScheduledValues(now);
        nodes.windGain.gain.setTargetAtTime(0.0001, now, immediate ? 0.015 : 0.06);
      }
      if (immediate) {
        stopNow();
      } else {
        const tid = setTimeout(() => {
          this.soundscapeTimers.delete(tid);
          stopNow();
        }, 120);
        this.soundscapeTimers.add(tid);
      }
    } catch {
      stopNow();
    }
  }

  _registerSoundscapeVoice(voice) {
    this.soundscapeVoices.add(voice);
    const primary = voice.oscFund || voice.osc;
    if (primary) {
      primary.addEventListener('ended', () => this.soundscapeVoices.delete(voice), { once: true });
    }
  }

  _pluckLuteNote(ctx, freq, now, gainLevel = 0.11, durationSec = 1.65) {
    if (!ctx || !this.buses?.music || gainLevel <= 0.0005) return;
    const oscFund = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const bodyFilter = ctx.createBiquadFilter();
    const ampGain = ctx.createGain();

    oscFund.type = 'triangle';
    oscFund.frequency.setValueAtTime(freq, now);

    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, now);
    harmGain.gain.setValueAtTime(0.24, now);

    bodyFilter.type = 'lowpass';
    bodyFilter.Q.setValueAtTime(1.1, now);
    bodyFilter.frequency.setValueAtTime(Math.min(3600, freq * 7.5), now);
    bodyFilter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.4), now + 0.52);

    ampGain.gain.setValueAtTime(0.001, now);
    ampGain.gain.linearRampToValueAtTime(gainLevel, now + 0.014);
    ampGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

    oscFund.connect(bodyFilter);
    oscHarm.connect(harmGain);
    harmGain.connect(bodyFilter);
    bodyFilter.connect(ampGain);
    ampGain.connect(this.buses.music);

    this._registerSoundscapeVoice({ oscFund, oscHarm, ampGain });

    oscFund.start(now);
    oscHarm.start(now);
    oscFund.stop(now + durationSec + 0.03);
    oscHarm.stop(now + durationSec + 0.03);
  }

  _strikeHearthCrackle(ctx, now, gainScale = 1, centerHz = 1750) {
    if (!ctx || !this.buses?.ambience || gainScale <= 0.01) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const ampGain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(Math.max(500, centerHz * 0.7) + Math.random() * 900, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.035);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.max(400, Math.min(3200, centerHz)), now);
    ampGain.gain.setValueAtTime(0.001, now);
    ampGain.gain.linearRampToValueAtTime(0.028 * gainScale, now + 0.004);
    ampGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);
    osc.connect(filter);
    filter.connect(ampGain);
    ampGain.connect(this.buses.ambience);
    this._registerSoundscapeVoice({ oscFund: osc, ampGain });
    osc.start(now);
    osc.stop(now + 0.05);
  }

  _strikeWarDrum(ctx, now, startHz = 96, gainLevel = 0.2, durSec = 0.42) {
    if (!ctx || !this.buses?.music || gainLevel <= 0.0005) return;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const ampGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(26, startHz * 0.42), now + durSec * 0.78);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(Math.max(160, startHz * 2.5), now);
    ampGain.gain.setValueAtTime(0.001, now);
    ampGain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    ampGain.gain.exponentialRampToValueAtTime(0.0008, now + durSec);
    osc.connect(filt);
    filt.connect(ampGain);
    ampGain.connect(this.buses.music);
    this._registerSoundscapeVoice({ oscFund: osc, ampGain });
    osc.start(now);
    osc.stop(now + durSec + 0.03);
  }

  _startProceduralLute() {
    return this._startProceduralPattern(this.soundscapePreset);
  }

  _startProceduralPattern(preset = 'wind-and-lute') {
    if (typeof window === 'undefined' || this.soundscapeLuteTimer) return;
    const activeGen = this.soundscapeGeneration;

    const triggerBar = () => {
      if (!this.soundscapeActive || this.soundscapeGeneration !== activeGen || this.muted || !this.hasUserActivation()) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.buses?.music) return;
      const now = ctx.currentTime;
      const stepIdx = this.soundscapeLuteStep;
      this.soundscapeLuteStep += 1;
      const layers = this.getSoundscapeLayers();

      // 1. Lute melodic/bass layer (independent volume & frequency tuning)
      if (layers.lute.volume > 0.005) {
        const pitchRatio = layers.lute.frequency / 440;
        const trebleGain = 0.145 * layers.lute.volume;
        const bassGain = 0.115 * layers.lute.volume;
        if (preset === 'tavern') {
          const melody = [196.0, 246.94, 293.66, 349.23, 392.0, 349.23, 293.66, 246.94, 220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 220.0, 196.0];
          const bass = [98.0, 0, 146.83, 0, 98.0, 0, 146.83, 0, 110.0, 0, 146.83, 0, 130.81, 0, 98.0, 0];
          const tf = melody[stepIdx % melody.length];
          if (tf) this._pluckLuteNote(ctx, tf * pitchRatio, now, trebleGain, 1.15);
          const bf = bass[stepIdx % bass.length];
          if (bf) this._pluckLuteNote(ctx, bf * pitchRatio, now + 0.015, bassGain, 1.45);
        } else {
          const motif = [146.83, 220.0, 293.66, 261.63, 220.0, 174.61, 196.0, 220.0, 293.66, 329.63, 349.23, 293.66, 220.0, 196.0, 174.61, 146.83];
          const bassPattern = [73.42, 0, 0, 0, 110.0, 0, 0, 0, 130.81, 0, 0, 0, 98.0, 0, 110.0, 0];
          const mIdx = stepIdx % motif.length;
          const trebleFreq = motif[mIdx];
          if (trebleFreq) this._pluckLuteNote(ctx, trebleFreq * pitchRatio, now, trebleGain, 1.55);
          const bassFreq = bassPattern[mIdx];
          if (bassFreq) this._pluckLuteNote(ctx, bassFreq * pitchRatio, now + 0.01, bassGain, 2.35);
        }
      }

      // 2. Tavern chatter & hearth cadence layer (independent volume & formant frequency)
      if (layers.chatter.volume > 0.04 && (stepIdx % 3 === 1 || Math.random() < 0.35)) {
        this._strikeHearthCrackle(
          ctx,
          now + 0.09 + Math.random() * 0.16,
          layers.chatter.volume,
          Math.max(850, layers.chatter.frequency * 2.4)
        );
      }

      // 3. Battle drums layer (independent volume & strike fundamental frequency)
      if (layers.drums.volume > 0.005) {
        const beat = stepIdx % 8;
        const baseDrumHz = layers.drums.frequency;
        const heavyGain = 0.25 * layers.drums.volume;
        const lightGain = 0.155 * layers.drums.volume;
        if (beat === 0 || beat === 4) {
          this._strikeWarDrum(ctx, now, baseDrumHz, heavyGain, 0.46);
        } else if (beat === 2 || beat === 6 || beat === 7) {
          const hitHz = beat === 7 ? Math.max(42, baseDrumHz * 0.8) : Math.min(240, baseDrumHz * 1.18);
          this._strikeWarDrum(ctx, now, hitHz, lightGain, 0.28);
        }
        if (preset === 'battle-drums' && beat === 0 && (stepIdx % 16 === 0)) {
          const osc = ctx.createOscillator();
          const filt = ctx.createBiquadFilter();
          const ampGain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(Math.max(65, baseDrumHz * 1.18), now);
          filt.type = 'lowpass';
          filt.frequency.setValueAtTime(Math.max(220, baseDrumHz * 3.6), now);
          ampGain.gain.setValueAtTime(0.001, now);
          ampGain.gain.linearRampToValueAtTime(0.062 * layers.drums.volume, now + 0.35);
          ampGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);
          osc.connect(filt);
          filt.connect(ampGain);
          ampGain.connect(this.buses.music);
          this._registerSoundscapeVoice({ oscFund: osc, ampGain });
          osc.start(now);
          osc.stop(now + 2.5);
        }
      }
    };

    const intervalMs = preset === 'tavern' ? 480 : preset === 'battle-drums' ? 420 : 640;
    triggerBar();
    this.soundscapeLuteTimer = setInterval(triggerBar, intervalMs);
  }

  _stopProceduralLute() {
    if (this.soundscapeLuteTimer) {
      clearInterval(this.soundscapeLuteTimer);
      this.soundscapeLuteTimer = null;
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      for (const voice of this.soundscapeVoices) {
        try {
          voice.ampGain.gain.cancelScheduledValues(now);
          voice.ampGain.gain.setTargetAtTime(0.0001, now, 0.015);
          if (voice.oscFund) voice.oscFund.stop(now + 0.05);
          if (voice.oscHarm) voice.oscHarm.stop(now + 0.05);
          if (voice.osc) voice.osc.stop(now + 0.05);
        } catch {}
      }
    }
    this.soundscapeVoices.clear();
  }
}

function SOUNDSCAPES_READONLY() {
  return SOUNDSCAPES_READONLY_LIST;
}
const SOUNDSCAPES_READONLY_LIST = SOUNDSCAPE_PRESETS;

export function selectBestBrowserVoice(voices = [], gender = 'male', characterId = '') {
  if (!Array.isArray(voices) || !voices.length) return null;
  const enVoices = voices.filter(v => !v.lang || /^en[-_]/i.test(v.lang));
  const pool = enVoices.length ? enVoices : voices;
  const wantFemale = gender === 'female' || /^f/i.test(String(gender || ''));
  const femaleRe = /\b(aria|sonia|libby|jenny|zira|hazel|susan|samantha|victoria|karen|moira|tessa|serena|fiona|kate|ava|emma|olivia|clara|female|woman)\b/i;
  const maleRe = /\b(ryan|george|guy|brian|andrew|christopher|eric|roger|steffan|mark|david|daniel|oliver|arthur|thomas|male|man)\b/i;
  const naturalRe = /\b(natural|online|neural|google|wavenet|studio)\b/i;

  const scored = pool.map(v => {
    const name = String(v.name || '');
    const isF = femaleRe.test(name);
    const isM = maleRe.test(name);
    let score = 0;
    if (wantFemale) {
      if (isF) score += 100;
      else if (isM) score -= 120;
    } else {
      if (isM) score += 100;
      else if (isF) score -= 120;
    }
    if (naturalRe.test(name)) score += 45;
    if (/uk|great britain|en-gb|en_gb/i.test(`${name} ${v.lang || ''}`)) score += 20;
    return { v, score };
  }).sort((a, b) => b.score - a.score);

  const topScore = scored[0]?.score ?? -999;
  const topCandidates = scored.filter(x => x.score >= topScore - 15).map(x => x.v);
  let h = 2166136261;
  const key = String(characterId || 'voice');
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return topCandidates[(h >>> 0) % topCandidates.length] || scored[0]?.v || null;
}

export function attachTimbreToUtterance(utt, character = {}, voices = []) {
  const gender = character?.gender || (Number(character?.pitchHz) >= 174 ? 'female' : 'male');
  const voice = selectBestBrowserVoice(voices, gender, character?.id || '');
  if (voice) utt.voice = voice;
  const baseHz = Number(character?.pitchHz) || (gender === 'female' ? 196 : 124);
  const refHz = gender === 'female' ? 198 : 124;
  utt.pitch = Math.max(0.92, Math.min(1.10, 1 + ((baseHz - refHz) / 420)));
  utt.rate = baseHz < 115 ? 0.93 : baseHz > 205 ? 1.01 : 0.97;
  return utt;
}

export const audio = new MultiChannelAudioEngine();

export const toggleSoundscape = (presetId = null) => audio.toggleSoundscape(presetId);
export const startSoundscape = (presetId = null) => audio.startSoundscape(presetId);
export const stopSoundscape = () => audio.stopSoundscape();
export const isSoundscapeActive = () => audio.isSoundscapeActive();
export const setSoundscapePreset = (presetId, opts) => audio.setSoundscapePreset(presetId, opts);
export const getSoundscapePreset = () => audio.getSoundscapePreset();
export const getSoundscapeLayers = () => audio.getSoundscapeLayers();
export const setSoundscapeLayer = (layerId, patch) => audio.setSoundscapeLayer(layerId, patch);
export const resetSoundscapeLayers = (presetId = null) => audio.resetSoundscapeLayers(presetId || audio.getSoundscapePreset());

